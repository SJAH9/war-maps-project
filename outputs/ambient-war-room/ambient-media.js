/* A station keeps its visible video and decoder when it moves between layouts. */
(() => {
  'use strict';
  const stations = window.WarRoomAmbientCatalog;
  const screens = ['f24', 'dw', 'rt'].map(id => stations.findIndex(station => station.id === id));
  const feeds = new Map();
  const hlsMime = 'application/vnd.apple.mpegurl';
  let open = false;
  let listening = null;
  let volume = 80;

  function clearAttempt(feed) {
    clearTimeout(feed.retry);
    feed.retry = null;
    feed.listeners?.abort();
    feed.hls?.destroy();
    feed.hls = null;
    feed.video.removeAttribute('src');
    feed.video.load();
  }

  function retry(feed, delayHint = 0, stalled = false) {
    if (feed.retry || !feeds.has(feed.station.index)) return;
    const wasPlaying = feed.status === 'Live';
    if (wasPlaying && performance.now() - feed.connectedAt >= 20000) feed.failures = 0;
    feed.failures++;
    const runs = Math.floor((feed.failures - 1) / feed.sources.length);
    const delay = Math.max(delayHint, Math.min(60000, 1700 * 2 ** Math.min(runs, 6)));
    feed.status = 'Reconnecting';
    feed.stallRetry = stalled;
    feed.retry = setTimeout(() => {
      feed.retry = null;
      feed.stallRetry = false;
      start(feed, (feed.source + 1) % feed.sources.length);
    }, delay);
  }

  function start(feed, source) {
    clearAttempt(feed);
    const { video, sources } = feed;
    feed.source = source;
    feed.status = feed.failures ? 'Reconnecting' : 'Connecting';
    feed.clock = null;
    feed.lastProgress = performance.now();
    const { url, native } = sources[source];
    const listeners = new AbortController();
    feed.listeners = listeners;
    const play = () => video.play().catch(() => {});
    video.addEventListener('loadedmetadata', play, { signal: listeners.signal });
    video.addEventListener('error', () => retry(feed), { signal: listeners.signal });
    if (native) {
      video.src = url;
      return;
    }

    const hls = new Hls({
      enableWorker: true,
      lowLatencyMode: false,
      liveSyncDurationCount: 4,
      liveMaxLatencyDurationCount: 10,
      maxBufferLength: 24,
      maxMaxBufferLength: 36,
      backBufferLength: 12
    });
    feed.hls = hls;
    hls.on(Hls.Events.MANIFEST_PARSED, play);
    let recovered = false;
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (feed.hls !== hls || !data.fatal || feed.retry) return;
      const status = Number(data.response?.code || data.networkDetails?.status);
      if (status === 429) {
        // Rate limiting is provider-wide. Do not immediately try its other URL.
        feed.source = (feed.source + sources.length - 1) % sources.length;
        retry(feed, 60000);
      } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
        recovered = true;
        hls.recoverMediaError();
      } else {
        retry(feed);
      }
    });
    hls.loadSource(url);
    hls.attachMedia(video);
  }

  function ensure(index) {
    if (feeds.has(index)) return feeds.get(index);
    const station = stations[index];
    const video = document.createElement('video');
    video.autoplay = video.playsInline = video.muted = video.defaultMuted = true;
    video.disablePictureInPicture = true;
    video.className = 'station-video';
    video.setAttribute('aria-hidden', 'true');
    const native = Boolean(video.canPlayType(hlsMime));
    const mse = Boolean(window.Hls?.isSupported());
    const sources = [
      ...station.hls.filter(() => mse).map(url => ({ url, native: false })),
      ...station.hls.filter(() => native).map(url => ({ url, native: true }))
    ];
    const feed = { station, video, sources, failures: 0, status: 'Unavailable' };
    feeds.set(index, feed);
    if (sources.length) start(feed, 0);
    return feed;
  }

  function release(index) {
    const feed = feeds.get(index);
    if (!feed) return;
    feeds.delete(index);
    clearAttempt(feed);
    feed.video.remove();
  }

  function reconcile() {
    const wanted = open ? stations.map(station => station.index) : screens;
    for (const index of feeds.keys()) if (!wanted.includes(index)) release(index);
    for (const index of wanted) ensure(index);
    listen(listening, volume);
  }

  function listen(index, desiredVolume) {
    listening = index;
    volume = desiredVolume;
    // Mute the previous feed before unmuting the new one.
    for (const [key, feed] of feeds) if (index !== key) feed.video.muted = true;
    if (feeds.has(index)) {
      const { video } = feeds.get(index);
      video.volume = volume / 100;
      video.muted = false;
    }
  }

  function mount(index, host) {
    const video = feeds.get(index)?.video;
    if (video && video.parentElement !== host) host.prepend(video);
  }

  function tune(slot, index) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= screens.length || !stations[index] || screens[slot] === index) return;
    const other = screens.indexOf(index);
    if (other !== -1) screens[other] = screens[slot];
    screens[slot] = index;
    reconcile();
  }

  function tick() {
    if (document.hidden) return;
    const now = performance.now();
    for (const feed of feeds.values()) {
      if (!feed.sources.length) continue;
      const { video } = feed;
      if (video.readyState >= 2 && feed.clock !== video.currentTime && video.currentTime > 0) {
        feed.clock = video.currentTime;
        feed.lastProgress = now;
        if (feed.stallRetry) {
          clearTimeout(feed.retry);
          feed.retry = null;
          feed.stallRetry = false;
        }
        if (!feed.retry) {
          if (feed.status !== 'Live') feed.connectedAt = now;
          feed.status = 'Live';
        }
      } else if (now - feed.lastProgress > (feed.clock === null ? 25000 : 18000)) {
        retry(feed, 0, true);
      }
    }
  }

  reconcile();
  const timer = setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) for (const feed of feeds.values()) feed.lastProgress = performance.now();
  });
  addEventListener('pagehide', event => {
    if (event.persisted) return;
    clearInterval(timer);
    for (const index of feeds.keys()) release(index);
  });
  window.warRoomPool = Object.freeze({
    channels: () => stations,
    snapshot: () => ({
      open, screens: [...screens],
      feeds: [...feeds].map(([index, feed]) => ({
        index, id: feed.station.id, status: feed.status, attempts: feed.failures
      }))
    }),
    mount, tune, listen,
    setOpen: value => { if (open !== value) { open = value; reconcile(); } },
    videoForChannel: index => feeds.get(index)?.video,
    videoForSlot: slot => feeds.get(screens[slot])?.video
  });
})();

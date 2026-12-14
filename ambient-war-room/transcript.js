/* One timed caption queue for the room, regardless of what is tuned. */
(() => {
  'use strict';
    const playoutDelay = 12000;
  const maxAge = 30000;
  const stations = window.WarRoomAmbientCatalog;
  const byId = new Map(stations.map(station => [station.id, station.label]));
  const pending = [];
  const played = [];
  const status = new Map();
  const events = new EventTarget();
  let lastPlayedAt = 0;

  function queue(rows) {
    const now = Date.now();
    for (const row of rows) {
      const playAt = row.startAt + playoutDelay;
      if (playAt < now - maxAge || playAt > now + maxAge) continue;
      const words = [...row.text.matchAll(/[\p{L}\p{M}\p{N}]+(?:[’'][\p{L}\p{M}\p{N}]+)*/gu)]
        .map(word => ({ text: word[0], startAt: row.startAt, endAt: row.endAt }));
      if (words.length) pending.push({ ...row, playAt: Math.max(playAt, lastPlayedAt), words });
    }
    pending.sort((a, b) => a.playAt - b.playAt || a.startAt - b.startAt || a.stationId.localeCompare(b.stationId));
  }

  function play() {
    const now = Date.now();
    while (pending.length && pending[0].playAt <= now) {
      const cue = pending.shift();
      if (cue.playAt < now - maxAge) continue;
      lastPlayedAt = cue.playAt;
      played.push(cue);
      if (played.length > 120) played.shift();
      events.dispatchEvent(new CustomEvent('cue', { detail: cue }));
    }
  }

  let worker;
  let timer;
  try {
    worker = new Worker('transcript-worker.js');
    worker.addEventListener('message', ({ data }) => {
      if (data.type === 'cues') queue(data.rows);
      if (data.type === 'status') status.set(data.stationId, data.status);
    });
    worker.addEventListener('error', () => {
      for (const station of stations) status.set(station.id, 'Caption reader unavailable');
    });
    worker.postMessage({ type: 'start', stations });
    timer = setInterval(play, 200);
  } catch {
    for (const station of stations) status.set(station.id, 'Caption reader unavailable');
  }

  addEventListener('pagehide', event => {
    if (event.persisted) return;
    clearInterval(timer);
    worker?.terminate();
  });

  window.WarRoomTranscript = Object.freeze({
    subscribe: listener => events.addEventListener('cue', event => listener(event.detail)),
    status: () => [...byId].map(([id, label]) => label + ' · ' + (status.get(id) || 'Checking caption feed')),
    recent: () => played.slice()
  });
})();

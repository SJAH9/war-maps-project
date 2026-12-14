/* Read broadcaster captions independently of the room's media elements. */
'use strict';
const CLOCK_WRAP = 2 ** 33;
const PROGRAM_SKEW_LIMIT = 90000;
const RETEST_NO_TRACK = 300000;
let started = false;

function publish(state, status) {
  if (state.status === status) return;
  state.status = status;
  postMessage({ type: 'status', stationId: state.id, status });
}

async function fetchFeed(url, binary = false) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 10000);
  try {
    const response = await fetch(url, { signal: abort.signal, credentials: 'omit' });
    if (!response.ok) throw Error('HTTP ' + response.status);
    return { url: response.url || url, data: await (binary ? response.arrayBuffer() : response.text()) };
  } finally {
    clearTimeout(timer);
  }
}

function attributes(line) {
  const attrs = {};
  for (const [, name, quoted, plain] of line.matchAll(/([A-Z0-9-]+)=(?:"([^"]*)"|([^,]+))/g)) {
    attrs[name] = quoted ?? plain;
  }
  return attrs;
}

function resolveURI(path, playlistURL) {
  const url = new URL(path, playlistURL);
  if (url.protocol !== 'https:') throw Error('Unsupported caption URL');
  return url.href;
}

function findTrack(body, url) {
  if (!body.startsWith('#EXTM3U')) throw Error('Invalid manifest');
  const lines = body.split(/\r?\n/);
  const media = lines.filter(line => line.startsWith('#EXT-X-MEDIA:'))
    .map(line => attributes(line.slice('#EXT-X-MEDIA:'.length)));
  const subtitles = media.filter(row => row.TYPE === 'SUBTITLES' && row.URI);
  const english = subtitles.find(row => /^en(?:g|[-_].+)?$/i.test(row.LANGUAGE || ''));
  const text = english || subtitles.find(row => row.DEFAULT === 'YES') || subtitles[0];
  if (text) return { format: 'vtt', url: resolveURI(text.URI, url), language: text.LANGUAGE || 'unknown' };

  const variants = [];
  for (const [index, line] of lines.entries()) {
    if (!line.startsWith('#EXT-X-STREAM-INF:')) continue;
    const attrs = attributes(line.slice('#EXT-X-STREAM-INF:'.length));
    if (!attrs.RESOLUTION || !attrs['CLOSED-CAPTIONS'] || !lines[index + 1]) continue;
    const caption = media.find(row => row.TYPE === 'CLOSED-CAPTIONS' && row['GROUP-ID'] === attrs['CLOSED-CAPTIONS']
      && row['INSTREAM-ID']);
    if (caption) variants.push({
      format: 'cea', url: resolveURI(lines[index + 1], url), id: caption['INSTREAM-ID'],
      language: caption.LANGUAGE || 'unknown', bitrate: Number(attrs.BANDWIDTH)
    });
  }
  // In-band captions require compressed video segments, but no video decoding.
  return variants.sort((a, b) => a.bitrate - b.bitrate)[0];
}

async function discover(state) {
  let successful = false;
  for (const url of state.hls) {
    try {
      const { data, url: resolved } = await fetchFeed(url);
      const track = findTrack(data, resolved);
      successful = true;
      if (track) return track;
    } catch {
      continue;
    }
  }
  if (!successful) throw Error('Manifest unavailable');
  return null;
}

function mediaSegments(body, url) {
  if (!body.startsWith('#EXTM3U')) throw Error('Invalid caption playlist');
  let sequence = 0, discontinuity = 0, duration = 0, mediaTime = NaN, target = 6, encrypted = false;
  const segments = [];
  for (const value of body.split(/\r?\n/)) {
    const line = value.trim();
    if (line.startsWith('#EXT-X-MEDIA-SEQUENCE:')) sequence = Number(line.split(':')[1]);
    else if (line.startsWith('#EXT-X-DISCONTINUITY-SEQUENCE:')) discontinuity = Number(line.split(':')[1]);
    else if (line === '#EXT-X-DISCONTINUITY') discontinuity++;
    else if (line.startsWith('#EXT-X-TARGETDURATION:')) target = Number(line.split(':')[1]) || 6;
    else if (line.startsWith('#EXT-X-PROGRAM-DATE-TIME:')) mediaTime = Date.parse(line.slice(25));
    else if (line.startsWith('#EXT-X-KEY:')) encrypted = attributes(line.slice(11)).METHOD !== 'NONE';
    else if (line.startsWith('#EXTINF:')) duration = Number(line.slice(8).split(',')[0]) * 1000;
    else if (line && !line.startsWith('#') && duration > 0) {
      segments.push({ sequence: sequence++, discontinuity, duration, sourceAt: mediaTime,
        url: resolveURI(line, url), encrypted });
      mediaTime += duration;
      duration = 0;
    }
  }
  for (let i = segments.length - 2; i >= 0; i--) {
    const first = segments[i], next = segments[i + 1];
    if (!Number.isFinite(first.sourceAt) && first.discontinuity === next.discontinuity) {
      first.sourceAt = next.sourceAt - first.duration;
    }
  }
  return { segments, interval: Math.min(10000, Math.max(2500, target * 500)) };
}

function assignTimes(state, segments, now) {
  const last = segments.at(-1);
  if (!last) return;
  const drift = now - (last.sourceAt + last.duration);
  if (Number.isFinite(drift)) {
    if (state.correction === undefined || Math.abs(drift - state.correction) > PROGRAM_SKEW_LIMIT) {
      state.correction = Math.abs(drift) <= PROGRAM_SKEW_LIMIT ? 0 : drift;
    }
  }
  const previous = state.edge;
  const contiguous = previous?.discontinuity === last.discontinuity && last.sequence >= previous.sequence;
  let time = contiguous && last.sequence === previous.sequence ? previous.at + previous.duration : now;
  for (let i = segments.length - 1; i >= 0; i--) {
    const segment = segments[i];
    time -= segment.duration;
    if (Number.isFinite(segment.sourceAt)) {
      segment.at = segment.sourceAt + (state.correction || 0);
      segment.timing = state.correction ? 'live-edge estimate' : 'program time';
    } else {
      segment.at = segment.sequence === previous?.sequence && contiguous ? previous.at : time;
      segment.timing = 'live-edge estimate';
    }
  }
  state.edge = last;
}

function clock(value) {
  return value.split(':').reduce((seconds, part) => seconds * 60 + Number(part), 0) * 1000;
}

function timestampDistance(value, origin) {
  return ((value - origin + CLOCK_WRAP * 1.5) % CLOCK_WRAP - CLOCK_WRAP / 2) / 90;
}

function readVTT(state, segment, raw) {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r/g, '');
  if (!text.startsWith('WEBVTT')) throw Error('Unsupported subtitle segment');
  let position = segment.at;
  let local = 0;
  const stamp = text.match(/^X-TIMESTAMP-MAP=(.+)$/m)?.[1];
  if (stamp) {
    const pts = Number(stamp.match(/MPEGTS:(\d+)/)?.[1]);
    const declared = stamp.match(/LOCAL:([\d:.]+)/)?.[1];
    if (declared) local = clock(declared);
    if (Number.isFinite(pts)) {
      if (state.vttAnchor?.discontinuity !== segment.discontinuity) {
        state.vttAnchor = { pts, at: segment.at, discontinuity: segment.discontinuity };
      }
      position = state.vttAnchor.at + timestampDistance(pts, state.vttAnchor.pts);
    }
  }
  const cues = [];
  for (const block of text.split(/\n[\t ]*\n/).slice(1)) {
    if (/^(NOTE|STYLE|REGION)(?:\s|$)/.test(block)) continue;
    const lines = block.split('\n');
    const stampIndex = lines.findIndex(line => /^[\d:.]+\s+-->\s+[\d:.]+/.test(line));
    if (stampIndex === -1) continue;
    const [, start, end] = lines[stampIndex].match(/^([\d:.]+)\s+-->\s+([\d:.]+)/);
    cues.push({ startAt: position + clock(start) - local, endAt: position + clock(end) - local,
      text: lines.slice(stampIndex + 1).join(' ') });
  }
  return cues;
}

function readCEA(state, segment, buffer) {
  const data = new Uint8Array(buffer);
  if (data[0] !== 0x47) throw Error('Unsupported in-band caption container');
  if (!self.muxjs) importScripts('vendor/mux-6.3.0.min.js');
  const previous = state.lastSegment;
  if (!state.cea || previous?.discontinuity !== segment.discontinuity || previous.sequence + 1 !== segment.sequence) {
    const { TransportPacketStream, TransportParseStream, ElementaryStream, TimestampRolloverStream, CaptionStream } = muxjs.mp2t;
    const packets = new TransportPacketStream();
    const h264 = new muxjs.codecs.h264.H264Stream();
    const captions = new CaptionStream();
    const decoder = { packets, pts: Infinity, cues: [] };
    h264.on('data', nal => { if (Number.isFinite(nal.pts)) decoder.pts = Math.min(decoder.pts, nal.pts); });
    const instream = state.track.id.replace(/^SERVICE(\d+)$/, 'cc708_$1');
    captions.on('data', cue => { if (cue.stream === instream) decoder.cues.push(cue); });
    packets.pipe(new TransportParseStream()).pipe(new ElementaryStream())
      .pipe(new TimestampRolloverStream()).pipe(h264).pipe(captions);
    state.cea = decoder;
  }
  const decoder = state.cea;
  decoder.pts = Infinity;
  decoder.cues = [];
  decoder.packets.push(data);
  decoder.packets.flush();
  return Number.isFinite(decoder.pts) ? decoder.cues.map(cue => ({
    startAt: segment.at + timestampDistance(cue.startPts, decoder.pts),
    endAt: segment.at + timestampDistance(cue.endPts, decoder.pts),
    text: cue.text
  })) : [];
}

function postCues(state, segment, cues) {
  const rows = [];
  for (const { startAt, endAt, text } of cues) {
    const clean = text.replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|apos|nbsp|lrm|rlm);/g,
      (_, entity) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', lrm: '', rlm: '' })[entity])
      .replace(/\s+/g, ' ').trim();
    if (!clean || !Number.isFinite(startAt) || !Number.isFinite(endAt) || endAt <= startAt) continue;
    const start = Math.round(startAt), end = Math.round(endAt);
    const key = [Math.round(start / 100), Math.round(end / 100), clean].join('|');
    if (state.cues.has(key)) continue;
    state.cues.add(key);
    rows.push({ stationId: state.id, startAt: start, endAt: end, text: clean, timing: segment.timing,
      broadcastAt: Number.isFinite(segment.sourceAt) ? Math.round(segment.sourceAt + startAt - segment.at) : null,
      language: state.track.language });
  }
  while (state.cues.size > 400) state.cues.delete(state.cues.values().next().value);
  if (rows.length) postMessage({ type: 'cues', rows });
  return rows.length;
}

async function poll(state) {
  let delay = 5000;
  try {
    if (!state.track) {
      state.track = await discover(state);
      if (!state.track) {
        publish(state, 'No separate or advertised in-band captions');
        setTimeout(() => poll(state), RETEST_NO_TRACK);
        return;
      }
      publish(state, state.track.format === 'vtt' ? 'Subtitles connected' : 'In-band captions connected');
    }
    const { data, url } = await fetchFeed(state.track.url);
    const { segments, interval } = mediaSegments(data, url);
    delay = interval;
    assignTimes(state, segments, Date.now());
    const previous = state.lastSegment;
    const upcoming = previous
      ? segments.filter(segment => segment.discontinuity > previous.discontinuity || segment.sequence > previous.sequence).slice(-5)
      : segments.slice(-3);
    for (const segment of upcoming) {
      if (segment.encrypted) throw Error('Encrypted caption track');
      const { data } = await fetchFeed(segment.url, state.track.format === 'cea');
      const cues = state.track.format === 'cea' ? readCEA(state, segment, data) : readVTT(state, segment, data);
      if (postCues(state, segment, cues)) state.lastCue = Date.now();
      state.lastSegment = segment;
    }
    const lastCueAge = Date.now() - (state.lastCue || 0);
    publish(state, lastCueAge < 45000 ? 'Receiving cues'
      : state.track.format === 'vtt' ? 'Subtitles connected · waiting for cues' : 'In-band captions connected · waiting for cues');
    state.errors = 0;
  } catch {
    state.errors++;
    delay = Math.min(60000, 5000 * 2 ** Math.min(state.errors - 1, 4));
    if (state.errors >= 3) {
      state.track = null;
      state.cea = null;
      state.vttAnchor = null;
      state.lastSegment = null;
      state.edge = null;
      state.correction = undefined;
    }
    publish(state, 'Caption feed reconnecting');
  }
  setTimeout(() => poll(state), delay);
}

self.addEventListener('message', ({ data }) => {
  if (started || data.type !== 'start') return;
  started = true;
  for (const station of data.stations) {
    const state = { ...station, cues: new Set(), errors: 0 };
    publish(state, 'Checking caption feed');
    poll(state);
  }
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../ambient-war-room/transcript-worker.js'), 'utf8');
const worker = vm.createContext({ self: { addEventListener() {} }, URL });
vm.runInContext(source, worker);
const run = expression => JSON.parse(JSON.stringify(vm.runInContext(expression, worker)));

test('selects an English sidecar or the smallest video rendition carrying in-band captions', () => {
  assert.deepEqual(run(`findTrack(` + JSON.stringify(
    '#EXTM3U\n#EXT-X-MEDIA:TYPE=SUBTITLES,LANGUAGE="fr",URI="fr.m3u8",DEFAULT=YES\n' +
    '#EXT-X-MEDIA:TYPE=SUBTITLES,LANGUAGE="ENG",URI="en.m3u8"'
  ) + `, 'https://station.test/live/master.m3u8')`), {
    format: 'vtt', url: 'https://station.test/live/en.m3u8', language: 'ENG'
  });
  const inBand = [
    '#EXTM3U', '#EXT-X-MEDIA:TYPE=CLOSED-CAPTIONS,GROUP-ID="text",INSTREAM-ID="CC1"',
    '#EXT-X-STREAM-INF:BANDWIDTH=2000000,RESOLUTION=1920x1080,CLOSED-CAPTIONS="text"', 'large.m3u8',
    '#EXT-X-STREAM-INF:BANDWIDTH=128000,CLOSED-CAPTIONS="text"', 'audio.m3u8',
    '#EXT-X-STREAM-INF:BANDWIDTH=440000,RESOLUTION=400x224,CLOSED-CAPTIONS="text"', 'small.m3u8'
  ].join('\n');
  assert.equal(run(`findTrack(${JSON.stringify(inBand)}, 'https://station.test/master.m3u8')`).url,
    'https://station.test/small.m3u8');
});

test('anchors sidecar cues to the broadcast clock or a labeled live edge estimate', () => {
  vm.runInContext(`var playlist = mediaSegments(` + JSON.stringify([
    '#EXTM3U', '#EXT-X-MEDIA-SEQUENCE:17', '#EXT-X-TARGETDURATION:6',
    '#EXT-X-PROGRAM-DATE-TIME:2026-12-13T17:00:00.000Z', '#EXTINF:6.000,', 'first.vtt',
    '#EXTINF:6.000,', 'second.vtt'
  ].join('\n')) + `, 'https://station.test/cc/index.m3u8');
  var live = {};
  assignTimes(live, playlist.segments, Date.parse('2026-12-13T17:00:13.000Z'));
  var first = readVTT(live, playlist.segments[0], 'WEBVTT\\nX-TIMESTAMP-MAP=MPEGTS:90000,LOCAL:00:00:00.000\\n\\n00:00:03.000 --> 00:00:04.000\\nFirst test line');
  var second = readVTT(live, playlist.segments[1], 'WEBVTT\\nX-TIMESTAMP-MAP=MPEGTS:630000,LOCAL:00:00:00.000\\n\\n00:00:01.000 --> 00:00:02.000\\nSecond test line');
  `, worker);
  assert.equal(run('first[0].startAt'), Date.parse('2026-12-13T17:00:03Z'));
  assert.equal(run('second[0].startAt'), Date.parse('2026-12-13T17:00:07Z'));
  assert.equal(run('playlist.segments[0].timing'), 'program time');
  assert.equal(run(`assignTimes({}, playlist.segments, Date.parse('2026-12-13T17:29:13Z')); playlist.segments[0].timing`),
    'live-edge estimate');
});

test('plays independent source batches in time and preserves a late cue’s original word interval', () => {
  const transcript = fs.readFileSync(path.join(__dirname, '../ambient-war-room/transcript.js'), 'utf8');
  let now = 60000;
  let play, reader;
  class FakeWorker extends EventTarget {
    constructor() { super(); reader = this; }
    postMessage() {}
  }
  const context = {
    window: { WarRoomAmbientCatalog: [{ id: 'dw', label: 'DW' }, { id: 'cbs', label: 'CBS' }] },
    location: { hostname: 'localhost' },
    Date: { now: () => now },
    Worker: FakeWorker, EventTarget, CustomEvent,
    setInterval: callback => { play = callback; },
    addEventListener() {}
  };
  vm.runInNewContext(transcript, context);
  function send(stationId, startAt) {
    reader.dispatchEvent(new MessageEvent('message', { data: {
      type: 'cues', rows: [{ stationId, startAt, endAt: startAt + 2000, text: 'Sample words' }]
    } }));
  }
  const output = [];
  context.window.WarRoomTranscript.subscribe(cue => output.push(cue));
  send('cbs', 65000);
  send('dw', 61000);
  now = 73000;
  play();
  assert.equal(output[0].stationId, 'dw');
  assert.equal(output.length, 1);
  now = 77000;
  play();
  assert.equal(output[1].stationId, 'cbs');
  send('dw', 62000);
  play();
  assert.equal(output[2].playAt, 77000);
  assert.equal(output[2].words[0].startAt, 62000);
  assert.equal(output[2].words[0].endAt, 64000);
});

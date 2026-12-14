const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../ambient-war-room/world-map-geometry.js'), 'utf8');
const context = { window: {}, document: { currentScript: { src: 'https://atlas.example/outputs/ambient-war-room/world-map-geometry.js' } }, URL };
vm.runInNewContext(source, context);
const geography = context.window.WarRoomWorldGeometry;
const ring = (west, east, south, north) => [[west, south], [east, south], [east, north], [west, north], [west, south]];

test('a country split by the antimeridian is framed around its short longitude interval', () => {
  const country = { geometry: { type: 'MultiPolygon', coordinates: [
    [ring(174, 180, 48, 52)], [ring(-180, -176, 49, 51)]
  ] } };
  const view = geography.extent(country);
  assert.equal(view.span, 10);
  assert.equal(view.height, 4);
  assert.equal(view.lon, 179);
  assert.equal(view.lat, 50);
});

test('the country fill includes separate territories and holes', () => {
  const country = { geometry: { type: 'MultiPolygon', coordinates: [
    [ring(10, 20, 10, 20), ring(12, 14, 12, 14)], [ring(22, 24, 11, 13)]
  ] } };
  const projection = { stream: sink => sink };
  const outline = geography.svgPath(country, projection);
  assert.equal((outline.match(/Z/g) || []).length, 3);
  assert.match(outline, /22\.0,11\.0/);
});

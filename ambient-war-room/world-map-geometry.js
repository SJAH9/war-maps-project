/* Shared Natural Earth boundaries for the world map and media table. */
(() => {
  'use strict';
  const asset = new URL('../web/assets/world.geojson', document.currentScript.src);
  let request;
  const normalize = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  const polygons = feature => feature.geometry.type === 'Polygon'
    ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  const longitude = value => ((value % 360) + 360) % 360;
  function load() {
    if (!request) request = fetch(asset).then(response => {
      if (!response.ok) throw Error('World boundaries unavailable');
      return response.json();
    }).then(world => {
      const countries = new Map();
      for (const feature of world.features) {
        if (!['Polygon', 'MultiPolygon'].includes(feature.geometry?.type)) continue;
        countries.set(normalize(feature.properties.ADMIN), feature);
      }
      return countries;
    }).catch(error => { request = null; throw error; });
    return request;
  }

  function extent(feature) {
    const rings = polygons(feature).flatMap(polygon => polygon);
    const positions = rings.flat();
    const longitudes = positions.map(([lon]) => longitude(lon)).sort((a, b) => a - b);
    let gap = -1;
    let west = longitudes[0];
    for (let index = 0; index < longitudes.length; index++) {
      const next = index + 1 < longitudes.length ? longitudes[index + 1] : longitudes[0] + 360;
      if (next - longitudes[index] > gap) { gap = next - longitudes[index]; west = next; }
    }
    const span = 360 - gap;
    const latitudes = positions.map(([, lat]) => lat);
    const south = Math.min(...latitudes), north = Math.max(...latitudes);
    return { lon: longitude(west + span / 2 + 180) - 180, lat: (south + north) / 2,
      span, height: north - south };
  }

  function svgPath(feature, projection) {
    let path = '', first = true;
    const sink = projection.stream({
      point(x, y) {
        path += (first ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
        first = false;
      },
      lineStart() { first = true; },
      lineEnd() { if (!first) path += 'Z'; },
      polygonStart() {},
      polygonEnd() {}
    });
    for (const polygon of polygons(feature)) {
      sink.polygonStart();
      for (const [index, ring] of polygon.entries()) {
        const signedArea = ring.slice(1).reduce((area, [x, y], offset) =>
          area + ring[offset][0] * y - x * ring[offset][1], 0);
        const oriented = (index === 0 ? signedArea > 0 : signedArea < 0) ? [...ring].reverse() : ring;
        sink.lineStart();
        for (const [x, y] of oriented.slice(0, -1)) sink.point(x, y);
        sink.lineEnd();
      }
      sink.polygonEnd();
    }
    return path;
  }

  window.WarRoomWorldGeometry = Object.freeze({ load, normalize, polygons, extent, svgPath });
})();

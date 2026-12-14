/* The IVM vector equilibrium has twelve vertices and fourteen faces. */
(() => {
  'use strict';
  const geometry = document.querySelector('#ivm');
  const menu = document.querySelector('#room-menu');
  const stage = document.querySelector('#room-stage');
  const back = document.querySelector('#room-back');
  const offline = document.querySelector('#room-offline');
  const links = new Map([...document.querySelectorAll('.room-facet')].map(link => [link.dataset.room, link]));
  const assignments = new Map([...links].map(([id, link]) => [link.dataset.facet, id]));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const svg = 'http://www.w3.org/2000/svg';
  if (window.parent !== window) document.documentElement.classList.add('embedded');

  const vertices = [];
  for (let axis = 0; axis < 3; axis++) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const point = [0, 0, 0];
      point[(axis + 1) % 3] = a;
      point[(axis + 2) % 3] = b;
      vertices.push(point);
    }
  }
  const dot = (a, b) => a.reduce((sum, value, axis) => sum + value * b[axis], 0);
  const midpoint = points => points[0].map((_, axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length);
  const shapes = [];
  function face(normal, distance) {
    const room = assignments.get(normal.join(','));
    const points = vertices.filter(point => dot(point, normal) === distance);
    const center = midpoint(points);
    const u = points[0].map((value, axis) => value - center[axis]);
    const [x, y, z] = normal;
    const v = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]];
    points.sort((a, b) => Math.atan2(dot(a, v), dot(a, u)) - Math.atan2(dot(b, v), dot(b, u)));
    const polygon = document.createElementNS(svg, 'polygon');
    if (room) {
      polygon.dataset.room = room;
      polygon.addEventListener('click', () => choose(room));
    }
    shapes.push({ points, center, room, polygon });
  }
  for (let axis = 0; axis < 3; axis++) {
    for (const sign of [-1, 1]) {
      const normal = [0, 0, 0];
      normal[axis] = sign;
      face(normal, 1);
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) face([x, y, z], 2);

  function project([x, y, z]) {
    const yaw = -0.76, pitch = 0.25;
    const horizontal = x * Math.cos(yaw) + z * Math.sin(yaw);
    const depth = z * Math.cos(yaw) - x * Math.sin(yaw);
    const vertical = y * Math.cos(pitch) - depth * Math.sin(pitch);
    const nearer = y * Math.sin(pitch) + depth * Math.cos(pitch);
    const scale = 140 * 6 / (6 - nearer);
    return [380 + horizontal * scale, 214 - vertical * scale, nearer];
  }

  const wall = [[92, 85, 272, 198], [290, 85, 470, 198], [488, 85, 668, 198]];
  function quad([left, top, right, bottom]) {
    return [[left, top], [right, top], [right, bottom], [left, bottom]];
  }
  const tabletop = [[195, 230], [565, 230], [685, 365], [75, 365]];
  const sorted = shapes.sort((a, b) => project(a.center)[2] - project(b.center)[2]);
  sorted.forEach((shape, index) => {
    shape.from = shape.points.map(project);
    shape.index = index;
    geometry.append(shape.polygon);
  });
  const squareFaces = sorted.filter(shape => shape.points.length === 4);
  const panels = squareFaces.slice(-4);
  function draw(mix = 0) {
    for (const shape of sorted) {
      const panel = panels.indexOf(shape);
      const to = panel >= 0 ? (panel === 0 ? tabletop : quad(wall[panel - 1])) : null;
      const points = shape.from.map(([x, y], index) => {
        const [tx, ty] = to?.[index] || [380, 224];
        return [x + mix * (tx - x), y + mix * (ty - y)].join(',');
      });
      shape.polygon.setAttribute('points', points.join(' '));
      shape.polygon.setAttribute('fill', shape.room ? '#76b6ed' : '#7599be');
      const alpha = shape.room ? .21 : .045 + shape.index * .003;
      shape.polygon.setAttribute('fill-opacity', to ? alpha + mix * .11 : alpha * (1 - mix));
      const stroke = .26 + shape.index * .043;
      shape.polygon.setAttribute('stroke-opacity', to ? stroke + (.87 - stroke) * mix : stroke * (1 - mix));
      if (shape.room) {
        const [x, y] = project(shape.center);
        const link = links.get(shape.room);
        link.style.left = (x / 760 * 100) + '%';
        link.style.top = (y / 440 * 100) + '%';
        shape.polygon.style.pointerEvents = mix ? 'none' : 'auto';
      }
    }
  }

  let active = null;
  let frame = null;
  let animation = 0;
  function show(room, animate) {
    cancelAnimationFrame(animation);
    active = room;
    frame?.remove();
    frame = null;
    stage.hidden = true;
    menu.hidden = false;
    menu.classList.toggle('morphing', Boolean(room));
    if (!room) {
      draw();
      return;
    }
    function enter() {
      menu.hidden = true;
      stage.hidden = false;
      frame = document.createElement('iframe');
      frame.title = links.get(room).querySelector('strong').textContent + ' War Room';
      frame.allow = 'autoplay; fullscreen; picture-in-picture';
      frame.allowFullscreen = true;
      frame.src = links.get(room).href;
      stage.append(frame);
      back.focus();
    }
    if (!animate || motion.matches) {
      enter();
      return;
    }
    const start = performance.now();
    function morph(now) {
      const t = Math.min(1, (now - start) / 650);
      draw(t * t * (3 - 2 * t));
      if (t === 1) enter();
      else animation = requestAnimationFrame(morph);
    }
    animation = requestAnimationFrame(morph);
  }

  function choose(room) {
    if (room === active || (room && offline && !navigator.onLine)) return;
    const url = new URL(location.href);
    if (room) url.searchParams.set('room', room);
    else url.searchParams.delete('room');
    history.pushState({}, '', url);
    const previous = active;
    show(room, true);
    if (!room) links.get(previous)?.focus();
  }
  function restore() {
    const room = new URLSearchParams(location.search).get('room');
    show(links.has(room) && (!offline || navigator.onLine) ? room : null, false);
  }
  for (const [room, link] of links) link.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    choose(room);
  });
  back.addEventListener('click', () => choose(null));
  addEventListener('popstate', restore);
  if (offline) {
    const update = () => { offline.hidden = navigator.onLine; };
    addEventListener('online', update);
    addEventListener('offline', update);
    update();
  }
  restore();
})();

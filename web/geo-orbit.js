/* Geographic bearing orbit adapted from the native War Room map table.
 * Rotate D3 projection geometry around the current focus within Plotly's fixed viewport. */
(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 36000;
  // Match the War Room table's perspective and viewing angle.
  const tableOrientation = 'perspective(1500px) rotateX(43deg)';
  function expandViewport(plot, geo, sub, layout = plot._fullLayout) {
    const size = layout._size, domain = geo.domain;
    const extent = [[size.l + size.w * domain.x[0], size.t + size.h * (1 - domain.y[1])],
      [size.l + size.w * domain.x[1], size.t + size.h * (1 - domain.y[0])]];
    const previous = sub.projection.clipExtent();
    const changed = !previous || extent.some((point, i) => point.some((n, j) => Math.abs(n - previous[i][j]) > .01));
    sub.bounds = extent;
    sub.projection.clipExtent(extent);
    return changed;
  }

  function setBearing(sub, angle, center) {
    const pr = sub.projection;
    pr.angle(angle);
    const point = pr(center), translation = pr.translate(), midpoint = sub.midPt;
    if (point && midpoint) pr.translate([translation[0] + midpoint[0] - point[0], translation[1] + midpoint[1] - point[1]]);
  }

  function coversViewport(sub) {
    const pr = sub.projection, b = sub.bounds;
    for (let i = 0; i <= 8; i++) {
      const x = b[0][0] + (b[1][0] - b[0][0]) * i / 8, y = b[0][1] + (b[1][1] - b[0][1]) * i / 8;
      for (const point of [[b[0][0]-2,y],[b[1][0]+2,y],[x,b[0][1]-2],[x,b[1][1]+2]]) {
        const ll = pr.invert(point), back = ll && pr(ll);
        if (!ll || !ll.every(Number.isFinite) || Math.abs(ll[1]) >= 90 || !back || Math.hypot(back[0]-point[0],back[1]-point[1]) > .1) return false;
      }
    }
    return true;
  }

  function fullTurnFits(sub, center) {
    const pr = sub.projection, angle = pr.angle(), translation = pr.translate();
    try {
      for (let n = 0; n < 360; n += 2) {
        setBearing(sub, angle + n, center);
        if (!coversViewport(sub)) return false;
      }
      return true;
    } finally { pr.angle(angle); pr.translate(translation); }
  }

  function attach(plot, {world = false} = {}) {
    if (!plot || document.body.dataset.roomView) return;
    const button = document.querySelector('#cuba-orbit') || document.createElement('button');
    button.type = 'button';
    button.classList.add('map-orbit-toggle');
    if (!button.isConnected) {
      const bar = document.createElement('div');
      bar.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;gap:.5rem;padding:.5rem 1rem';
      (world ? plot.closest('.map-workspace') : plot).before(bar);
      bar.append(button);
    }
    const status = document.createElement('span');
    status.setAttribute('role','status');
    status.style.marginInlineStart = '.6rem';
    button.after(status);
    let enabled = !motion.matches, ready = false, pointer = false, last = 0, resumeAt = 0, sub, center, safe = false;
    const update = () => {
      const orbiting = enabled && safe;
      plot.style.transform = orbiting ? tableOrientation : '';
      plot.style.transformOrigin = orbiting ? 'center bottom' : '';
      button.textContent = orbiting ? 'Pause orbit' : 'Start orbit';
      button.setAttribute('aria-pressed', String(orbiting));
      status.textContent = world && !safe ? 'Zoom in to orbit the map' : '';
    };
    function prepare() {
      const geo = plot._fullLayout?.geo, next = geo?._subplot;
      if (!next?.projection?.angle || !next._render || !next.midPt || !plot.clientHeight || !plot.clientWidth) return;
      sub = next;
      if (!sub._atlasOrbitViewport) {
        const nativeUpdate = sub.updateProjection;
        sub.updateProjection = function(data, layout) {
          const result = nativeUpdate.call(this, data, layout);
          if (this.bounds) expandViewport(plot, layout[this.id], this, layout);
          return result;
        };
        sub._atlasOrbitViewport = true;
      }
      if (expandViewport(plot, geo, sub)) {
        sub.updateDims(plot._fullLayout, geo);
        sub._render();
      }
      center = sub.projection.invert(sub.midPt);
      ready = !!center?.every(Number.isFinite);
      safe = ready && (!world || fullTurnFits(sub, center));
      last = 0;
      update();
    }

    function bind() {
      if (typeof plot.on !== 'function') { requestAnimationFrame(bind); return; }
      plot.on('plotly_afterplot', prepare);
      plot.on('plotly_relayout', prepare);
      prepare();
    }
    button.addEventListener('click', () => {
      if (!safe) { enabled = true; prepare(); return; }
      enabled = !enabled; last = 0; update();
    });
    motion.addEventListener('change', () => { enabled = !motion.matches; last = 0; update(); });
    plot.addEventListener('pointerdown', () => { pointer = true; last = 0; });
    const end = () => { if (!pointer) return; pointer = false; resumeAt = performance.now() + 1000; prepare(); };
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
    plot.addEventListener('wheel', () => { resumeAt = performance.now() + 800; last = 0; });
    function tick(time) {
      requestAnimationFrame(tick);
      if (!ready || !safe || !enabled || pointer || document.hidden || time < resumeAt || !plot.clientHeight || !plot.clientWidth) { last = 0; return; }
      if (last && time - last < 1000 / (world ? 12 : 20)) return;
      const delta = last ? Math.min(150, time - last) : 0;
      last = time;
      const pr = sub.projection, angle = pr.angle(), translation = pr.translate();
      setBearing(sub, (angle + delta * 360 / duration) % 360, center);
      if (world && !coversViewport(sub)) { pr.angle(angle); pr.translate(translation); safe = false; update(); return; }
      sub._render();
      plot.dataset.atlasOrbitAngle = String(pr.angle());
    }
    update();
    bind();
    requestAnimationFrame(tick);
  }
  window.WarMapsGeoOrbit = {attach};
})();

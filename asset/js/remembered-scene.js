(function (ns) {
  'use strict';
  ns.rememberedScene = function (ctx, canvas, articles, onPick, onZoom) {
    const { palette } = ctx;
    const brush = canvas.getContext('2d');
    const valid = articles.filter((a) => Number.isFinite(a.x) && Number.isFinite(a.y));
    const byId = new Map(valid.map((a) => [Number(a.id), a]));
    const extent = (key) => {
      const values = valid.map(a => a[key]).filter(Number.isFinite);
      return values.length ? [Math.min(...values), Math.max(...values)] : [0, 1];
    };
    const [minX, maxX] = extent('x');
    const [minY, maxY] = extent('y');
    const [minYear, maxYear] = extent('year');
    const normal = (v, min, max) => max === min ? 0 : (v - min) / (max - min) * 2 - 1;
    const points = valid.map((a) => ({
      article: a,
      x: normal(a.x, minX, maxX),
      y: normal(a.y, minY, maxY),
      z: Number.isFinite(a.year) ? normal(Number(a.year), minYear, maxYear) : 0,
    }));
    // Density is calculated once from the actual records, in the map's plane.
    const gridSize = 41;
    const density = Array.from({ length: gridSize }, () => Array(gridSize).fill(0));
    let densityMax = 0;
    for (let iy = 0; iy < gridSize; iy += 1) {
      for (let ix = 0; ix < gridSize; ix += 1) {
        const x = ix / (gridSize - 1) * 2 - 1;
        const y = iy / (gridSize - 1) * 2 - 1;
        let value = 0;
        points.forEach((p) => {
          const d = (p.x - x) ** 2 + (p.y - y) ** 2;
          value += Math.exp(-d / 0.026);
        });
        density[iy][ix] = value;
        densityMax = Math.max(densityMax, value);
      }
    }
    function elevation(x, y) {
      const gx = Math.max(0, Math.min(gridSize - 1.001, (x + 1) / 2 * (gridSize - 1)));
      const gy = Math.max(0, Math.min(gridSize - 1.001, (y + 1) / 2 * (gridSize - 1)));
      const ix = Math.floor(gx);
      const iy = Math.floor(gy);
      const fx = gx - ix;
      const fy = gy - iy;
      const top = density[iy][ix] * (1 - fx) + density[iy][ix + 1] * fx;
      const bottom = density[iy + 1][ix] * (1 - fx) + density[iy + 1][ix + 1] * fx;
      return densityMax ? Math.pow((top * (1 - fy) + bottom * fy) / densityMax, 0.72) * 0.82 : 0;
    }
    const mesh = Array.from({ length: gridSize }, (_, iy) => Array.from({ length: gridSize }, (_, ix) => {
      const x = ix / (gridSize - 1) * 2 - 1;
      const y = iy / (gridSize - 1) * 2 - 1;
      return { x, y, h: elevation(x, y) };
    }));
    const facets = [];
    const contours = [];
    for (let y = 0; y < gridSize - 1; y += 1) {
      for (let x = 0; x < gridSize - 1; x += 1) {
        const corners = [mesh[y][x], mesh[y][x + 1], mesh[y + 1][x + 1], mesh[y + 1][x]];
        const h = corners.reduce((sum, p) => sum + p.h, 0) / 4;
        const slope = (corners[0].h - corners[1].h + corners[0].h - corners[3].h) * 1.4;
        const t = Math.min(1, h / 0.62);
        const light = Math.max(-18, Math.min(18, slope * 110));
        const blend = (a, b) => Math.round(a + (b - a) * t + light);
        facets.push({ corners, colour: `rgb(${blend(31, 196)}, ${blend(71, 190)}, ${blend(77, 155)})` });
        for (let level = 0.08; level < 0.82; level += 0.08) {
          const crossings = [];
          corners.forEach((a, i) => {
            const b = corners[(i + 1) % 4];
            if ((a.h < level) === (b.h < level)) return;
            const f = (level - a.h) / (b.h - a.h);
            crossings.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, h: level });
          });
          for (let i = 0; i + 1 < crossings.length; i += 2) contours.push([crossings[i], crossings[i + 1]]);
        }
      }
    }
    const initialYaw = -0.36;
    const initialPitch = -0.55;
    let yaw = initialYaw;
    let pitch = initialPitch;
    let mode = 'relief';
    let selected = null;
    let highlighted = new Set();
    let centreSelection = false;
    let trail = [];
    let hovered = null;
    let width = 0;
    let height = 0;
    let projected = [];
    let frame = 0;
    let start = 0;
    let pointer = null;
    let moved = false;
    let zoom = 1;
    let panX = 0;
    let panY = 0;
    const touches = new Map();
    let gesture = null;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    function camera(x, y, z) {
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const rx = x * cy + z * sy;
      const rz = z * cy - x * sy;
      const ry = y * cp - rz * sp;
      const depth = y * sp + rz * cp;
      const perspective = 3.8 / (3.8 - depth * 0.48);
      return { x: rx * perspective, y: ry * perspective, depth, perspective };
    }

    // Fit the whole plate on every orientation, including its peaks and corners.
    let viewScale = 1;
    let centreX = 0;
    let centreY = 0;
    function project(x, y, z) {
      const p = camera(x, y, z);
      p.x = width / 2 + panX + (p.x - centreX) * viewScale * zoom;
      p.y = height / 2 + panY + (p.y - centreY) * viewScale * zoom;
      return p;
    }
    function toCamera(p) {
      if (mode === 'flat') return camera(p.x, p.y, 0);
      const height = mode === 'year' ? p.z * 0.47 : elevation(p.x, p.y);
      return camera(p.x, -height, p.y * 0.85);
    }
    function fit() {
      const extent = points.map(toCamera);
      if (mode === 'relief') {
        for (let y = -1; y <= 1; y += .25) {
          for (let x = -1; x <= 1; x += .25) extent.push(toCamera({ x, y }));
        }
      }
      const xs = extent.map(p => p.x);
      const ys = extent.map(p => p.y);
      const xmin = Math.min(...xs), xmax = Math.max(...xs);
      const ymin = Math.min(...ys), ymax = Math.max(...ys);
      centreX = (xmin + xmax) / 2;
      centreY = (ymin + ymax) / 2;
      viewScale = Math.min(width * .94 / (xmax - xmin), height * .91 / (ymax - ymin));
    }
    function curve(a, b, colour, lineWidth, lift) {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - lift;
      brush.beginPath();
      brush.moveTo(a.x, a.y);
      brush.quadraticCurveTo(mx, my, b.x, b.y);
      brush.strokeStyle = colour;
      brush.lineWidth = lineWidth;
      brush.stroke();
    }

    function draw(time) {
      frame = 0;
      if (canvas.hidden || !width || !height) return;
      brush.clearRect(0, 0, width, height);
      fit();
      if (centreSelection) {
        const point = points.find(p => p.article.id === selected);
        if (point) {
          const c = toCamera(point);
          panX = (centreX - c.x) * viewScale * zoom;
          panY = (centreY - c.y) * viewScale * zoom;
        }
        centreSelection = false;
      }
      const pulse = start && time - start < 850 && !reduced.matches ? 1 - (time - start) / 850 : 0;
      if (mode === 'relief') {
        // Facet colours and contour segments are cached from the density grid.
        const ordered = facets.map((facet) => ({ facet, vertices: facet.corners.map((p) => project(p.x, -p.h, p.y * 0.85)) }));
        ordered.sort((a, b) => a.vertices.reduce((s, p) => s + p.depth, 0) - b.vertices.reduce((s, p) => s + p.depth, 0));
        ordered.forEach(({ facet, vertices }) => {
          brush.beginPath();
          vertices.forEach((p, i) => { if (!i) brush.moveTo(p.x, p.y); else brush.lineTo(p.x, p.y); });
          brush.closePath();
          brush.fillStyle = facet.colour;
          brush.fill();
        });
        brush.strokeStyle = 'rgba(21, 52, 54, 0.48)';
        brush.lineWidth = 0.7;
        brush.beginPath();
        contours.forEach(([a, b]) => {
          const p = project(a.x, -a.h, a.y * 0.85);
          const q = project(b.x, -b.h, b.y * 0.85);
          brush.moveTo(p.x, p.y);
          brush.lineTo(q.x, q.y);
        });
        brush.stroke();
        for (let i = 0; i <= 8; i += 1) {
          const v = i / 4 - 1;
          const a = project(-1, 0.006, v * 0.85);
          const b = project(1, 0.006, v * 0.85);
          const c = project(v, 0.006, -0.85);
          const d = project(v, 0.006, 0.85);
          brush.beginPath();
          brush.moveTo(a.x, a.y); brush.lineTo(b.x, b.y); brush.moveTo(c.x, c.y); brush.lineTo(d.x, d.y);
          brush.strokeStyle = 'rgba(166, 208, 193, 0.09)';
          brush.lineWidth = 0.5;
          brush.stroke();
        }
      }
      projected = points.map(p => {
        const c = toCamera(p);
        return { article: p.article, x: width / 2 + panX + (c.x - centreX) * viewScale * zoom,
          y: height / 2 + panY + (c.y - centreY) * viewScale * zoom, depth: c.depth, perspective: c.perspective };
      });
      const active = projected.find((p) => Number(p.article.id) === selected);
      if (highlighted.size) {
        for (const point of projected) {
          if (!highlighted.has(point.article.id)) continue;
          brush.beginPath();
          brush.arc(point.x, point.y, 6, 0, Math.PI * 2);
          brush.strokeStyle = palette.ink;
          brush.lineWidth = 4;
          brush.stroke();
          brush.strokeStyle = palette.blue;
          brush.lineWidth = 2.4;
          brush.stroke();
        }
      }
      const projectedById = new Map(projected.map((p) => [Number(p.article.id), p]));
      for (let i = 1; i < trail.length; i += 1) {
        const a = projectedById.get(trail[i - 1]);
        const b = projectedById.get(trail[i]);
        if (a && b) curve(a, b, 'rgba(238, 153, 133, 0.8)', 1.2, 7);
      }
      const neighbourIds = new Set(active ? (active.article.neighbours || []).slice(0, 5).map(Number) : []);
      const neighbours = projected.filter((p) => neighbourIds.has(Number(p.article.id)));
      if (active) {
        neighbours.forEach((p) => {
          curve(active, p, 'rgba(16, 45, 50, 0.8)', 4, 15);
          curve(active, p, 'rgba(255, 216, 124, 0.98)', 1.5, 15);
        });
      }
      projected.sort((a, b) => a.depth - b.depth).forEach((p) => {
        const id = Number(p.article.id);
        const isActive = id === selected;
        const isNeighbour = neighbourIds.has(id);
        const isHover = id === hovered;
        const radius = (isActive ? 5.2 + pulse * 4 : isNeighbour ? 3.3 : isHover ? 3 : 1.5) * p.perspective;
        if (isActive || isNeighbour || isHover) {
          brush.beginPath();
          brush.arc(p.x, p.y, radius + (isActive ? 6 : 3), 0, Math.PI * 2);
          brush.fillStyle = isActive ? 'rgba(239, 192, 101, 0.15)' : 'rgba(221, 220, 178, 0.10)';
          brush.fill();
        }
        brush.beginPath();
        brush.arc(p.x, p.y, radius, 0, Math.PI * 2);
        if (mode === 'relief') {
          brush.strokeStyle = 'rgba(14, 49, 51, .65)';
          brush.lineWidth = 1.3;
          brush.stroke();
        }
        brush.fillStyle = isActive ? palette.gold : isNeighbour ? palette.gold : isHover ? palette.paper : `rgba(173, 225, 205, ${Math.max(0.25, Math.min(0.8, 0.48 + p.depth * 0.15))})`;
        brush.fill();
        if (isActive) {
          brush.beginPath();
          brush.moveTo(p.x, p.y - 18); brush.lineTo(p.x, p.y - 5);
          brush.strokeStyle = palette.gold; brush.lineWidth = 2; brush.stroke();
          brush.beginPath(); brush.arc(p.x, p.y - 20, 4, 0, Math.PI * 2);
          brush.fillStyle = palette.gold; brush.fill();
        }
      });
      const hoverPoint = projected.find(p => Number(p.article.id) === hovered);
      const labels = [hoverPoint, active, ...neighbours].filter(Boolean);
      const occupied = [];
      brush.font = '11px sans-serif';
      labels.forEach((p, index) => {
        if (labels.indexOf(p) !== index) return;
        if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) return;
        const maxLength = width < 450 ? 24 : 35;
        const title = p.article.title || '';
        const rank = active ? active.article.neighbours.indexOf(Number(p.article.id)) + 1 : 0;
        const shortTitle = title.length > maxLength ? `${title.slice(0, maxLength - 1)}…` : title;
        const number = String(rank).padStart(2, '0');
        const label = p === active || p === hoverPoint ? shortTitle : zoom >= 1.8 ? number + ' · ' + shortTitle : number;
        const w = brush.measureText(label).width + 10;
        let x = Math.max(3, Math.min(width - w - 3, p.x + 9));
        let y = Math.max(16, Math.min(height - 5, p.y - 8));
        for (let attempt = 0; attempt < 6; attempt += 1) {
          if (!occupied.some((box) => x < box.x + box.w && x + w > box.x && y - 13 < box.y && y > box.y - 13)) break;
          y = Math.min(height - 5, y + 15);
        }
        if (occupied.some((box) => x < box.x + box.w && x + w > box.x && y - 13 < box.y && y > box.y - 13)) return;
        occupied.push({ x, y, w });
        brush.beginPath();
        brush.moveTo(p.x, p.y);
        brush.lineTo(x - 3, y - 5);
        brush.strokeStyle = 'rgba(238, 221, 179, 0.65)';
        brush.lineWidth = 0.7;
        brush.stroke();
        brush.fillStyle = 'rgba(13, 35, 30, 0.85)';
        brush.fillRect(x - 4, y - 12, w, 16);
        brush.fillStyle = p === active ? palette.gold : palette.paper;
        brush.fillText(label, x, y);
      });
      if (pulse > 0) frame = requestAnimationFrame(draw); else start = 0;
    }

    function render(animate) {
      if (animate && !reduced.matches) start = performance.now();
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function changeZoom(factor, x, y) {
      const next = Math.max(0.65, Math.min(5, zoom * factor));
      const ratio = next / zoom;
      panX = x - width / 2 - (x - width / 2 - panX) * ratio;
      panY = y - height / 2 - (y - height / 2 - panY) * ratio;
      zoom = next;
      if (onZoom) onZoom(zoom);
      render(false);
    }
    function zoomCentre() {
      const p = projected.find((item) => Number(item.article.id) === selected);
      return p && p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height ? p : { x: width / 2, y: height / 2 };
    }
    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      brush.setTransform(ratio, 0, 0, ratio, 0, 0);
      render(false);
    }
    function hit(event) {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      let best = null;
      let distance = 14;
      projected.forEach((p) => {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < distance) { distance = d; best = Number(p.article.id); }
      });
      return best;
    }
    canvas.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch') {
        touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (touches.size === 2) {
          const [a, b] = [...touches.values()];
          gesture = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
        }
      }
      pointer = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY };
      moved = touches.size > 1;
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (touches.has(event.pointerId)) {
        touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (touches.size >= 2 && gesture) {
          const [a, b] = [...touches.values()];
          const x = (a.x + b.x) / 2;
          const y = (a.y + b.y) / 2;
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          panX += x - gesture.x;
          panY += y - gesture.y;
          const rect = canvas.getBoundingClientRect();
          if (gesture.distance > 0) changeZoom(distance / gesture.distance, x - rect.left, y - rect.top);
          gesture = { x, y, distance };
          moved = true;
          return;
        }
      }
      if (pointer) {
        const dx = event.clientX - pointer.x;
        const dy = event.clientY - pointer.y;
        if (Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) > 4) moved = true;
        if (moved) {
          if (event.shiftKey) { panX += dx; panY += dy; }
          else { yaw += dx * 0.008; pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * 0.008)); }
          render(false);
        }
        pointer.x = event.clientX;
        pointer.y = event.clientY;
      } else {
        const id = hit(event);
        if (id !== hovered) { hovered = id; canvas.style.cursor = id === null ? 'grab' : 'pointer'; render(false); }
      }
    });
    canvas.addEventListener('pointerup', (event) => {
      const wasGesture = Boolean(gesture);
      touches.delete(event.pointerId);
      if (touches.size < 2) gesture = null;
      if (pointer && !moved && !wasGesture) {
        const id = hit(event);
        if (id !== null) { selected = id; render(true); if (onPick) onPick(id); }
      }
      pointer = null;
    });
    canvas.addEventListener('pointercancel', (event) => { touches.delete(event.pointerId); gesture = null; pointer = null; });
    canvas.addEventListener('pointerleave', () => { if (!pointer && hovered !== null) { hovered = null; render(false); } });
    canvas.addEventListener('wheel', (event) => {
      if (document.activeElement !== canvas && !event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      changeZoom(Math.exp(-event.deltaY * 0.0015), event.clientX - rect.left, event.clientY - rect.top);
    }, { passive: false });
    canvas.addEventListener('keydown', (event) => {
      if (event.key === '+' || event.key === '=') { const p = zoomCentre(); changeZoom(1.25, p.x, p.y); }
      else if (event.key === '-') { const p = zoomCentre(); changeZoom(1 / 1.25, p.x, p.y); }
      else if (event.key === '0') { zoom = 1; panX = 0; panY = 0; if (onZoom) onZoom(zoom); render(false); }
      else if (event.key === 'ArrowLeft') { panX += 30; render(false); }
      else if (event.key === 'ArrowRight') { panX -= 30; render(false); }
      else if (event.key === 'ArrowUp') { panY += 30; render(false); }
      else if (event.key === 'ArrowDown') { panY -= 30; render(false); }
      else return;
      event.preventDefault();
    });
    new ResizeObserver(resize).observe(canvas);
    resize();
    if (onZoom) onZoom(zoom);
    return {
      select(id) {
        selected = byId.has(Number(id)) ? Number(id) : null;
        const next = projected.find(p => p.article.id === selected);
        centreSelection = next && (next.x < 10 || next.x > width - 10 || next.y < 15 || next.y > height - 10);
        render(true);
      },
      highlight(ids) { highlighted = new Set(ids); render(false); },
      rotate(direction) { yaw += direction === 'left' || Number(direction) < 0 ? -0.35 : 0.35; render(false); },
      reset() { yaw = initialYaw; pitch = initialPitch; mode = 'relief'; zoom = 1; panX = 0; panY = 0; if (onZoom) onZoom(zoom); render(false); },
      zoomBy(factor) { if (Number.isFinite(factor) && factor > 0) { const p = zoomCentre(); changeZoom(factor, p.x, p.y); } },
      focusSelected() {
        const p = projected.find((item) => Number(item.article.id) === selected);
        if (!p) return;
        changeZoom(Math.max(1, 2 / zoom), p.x, p.y);
        panX += width / 2 - p.x;
        panY += height / 2 - p.y;
        render(false);
      },
      setMode(value) {
        if (!['relief', 'year', 'flat'].includes(value)) return;
        if (mode !== value) {
          yaw = value === 'flat' ? 0 : initialYaw;
          pitch = value === 'flat' ? 0 : initialPitch;
        }
        mode = value;
        render(false);
      },
      setTrail(ids) { trail = ids.slice(-8).map(Number); render(false); },
    };
  };
})(window.RV);

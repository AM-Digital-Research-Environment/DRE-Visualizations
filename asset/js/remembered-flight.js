(function (ns) {
  'use strict';
  ns.rememberedFlight = function (ctx, articles, pick, report, interrupt, fallback) {
    const { palette } = ctx;
    const T = ctx.three;
    const { get, minYear, maxYear } = ctx;
    const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    const gold = palette.gold;
    const ink = palette.ink;
    const blue = palette.blue;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Use only catalogue attributes for the axes. Reciprocal top-eight links
    // give the overview its structure without inventing clusters or edges.
    const gl = get('flight');
    const canvas = get('flight-overlay');
    // The cloud stays on its canvas once it is on screen: Firefox prints a copy
    // of the page, and found nothing there to copy.
    const surface = { alpha: true, antialias: true, preserveDrawingBuffer: true };
    if (!T || !gl.getContext('webgl2', surface)) return null;
    const renderer = new T.WebGLRenderer({ canvas: gl, ...surface });
    const brush = canvas.getContext('2d');
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(42, 1, .2, 650);
    const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
    const epoch = a => a.year && maxYear > minYear ? (a.year-minYear)/(maxYear-minYear) : .5;
    const nodes = articles.map(a => ({
      a, year: epoch(a),
      pos: vec((a.x - .5) * 106, (epoch(a) - .5) * 36, (a.y - .5) * 69),
    }));
    const byId = new Map(nodes.map(n => [n.a.id, n]));
    const particles = [];
    const ages = [];
    const fibres = [];
    for (const n of nodes) {
      particles.push(...n.pos.toArray());
      ages.push(n.year);
      for (const id of n.a.neighbours) {
        const other = byId.get(id);
        if (id > n.a.id && other.a.neighbours.includes(n.a.id)) {
          fibres.push(...n.pos.toArray(), ...other.pos.toArray());
        }
      }
    }
    const geometry = data => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(data, 3));
      return g;
    };
    const stars = geometry(particles);
    stars.setAttribute('age', new T.Float32BufferAttribute(ages, 1));
    const scale = { value: 1 };
    const depth = { value: 1 };
    function material(points) {
      return new T.ShaderMaterial({
        uniforms: { scale, depth },
        depthWrite: false, transparent: true, blending: T.AdditiveBlending,
        vertexShader: `
          uniform float scale, depth;
          attribute float age;
          varying float ratio, epoch;
          void main(){
            vec4 p = modelViewMatrix * vec4(position,1.);
            epoch = age;
            ratio = depth / max(1.,-p.z);
            gl_Position = projectionMatrix * p;
            gl_PointSize = scale * clamp(22. * pow(ratio,.67), 9., 98.);
          }`,
        fragmentShader: `
          varying float ratio, epoch;
          void main(){
            float light = smoothstep(.22, 1.35, ratio);
            ${points ? `
            float r = length(gl_PointCoord - .5) * 2.;
            vec3 c = mix(vec3(.26,.82,.83),vec3(1.,.91,.69),smoothstep(.0,.54,epoch));
            c = mix(c, vec3(.70,.58,1.),smoothstep(.54,1.,epoch));
            float alpha = (1. - smoothstep(.125,.22,r)) + .52 * exp(-5.3*r) * (1.-r);
            gl_FragColor = vec4(c, alpha * (.26 + .74 * light));` : `
            gl_FragColor = vec4(.42,.84,.83,.045+.126*light);`}
          }`,
      });
    }
    scene.add(new T.LineSegments(geometry(fibres), material(false)));
    scene.add(new T.Points(stars, material(true)));

    let width, height, home, frame, enabled = false;
    let yaw = -.19, elevation = .54, zoom = 1;
    const target = vec();
    let motion, selected, hover, projected = [], labels = [];
    let trail = [], route = [], highlights = [];
    const reportZoom = () => report(motion?.zoom ?? zoom, 14);
    function invalidate() {
      if (enabled && !frame) frame = window.requestAnimationFrame(render);
    }
    function orient() {
      const distance = home / zoom;
      const radius = distance * Math.cos(elevation);
      camera.position.set(radius * Math.sin(yaw), distance * Math.sin(elevation), radius * Math.cos(yaw)).add(target);
      camera.lookAt(target);
      camera.updateMatrixWorld();
    }
    function resize() {
      if (!enabled) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      scale.value = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(scale.value);
      renderer.setSize(width, height, false);
      canvas.width = width * scale.value;
      canvas.height = height * scale.value;
      brush.setTransform(scale.value, 0, 0, scale.value, 0, 0);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      home = Math.max(85, 151 / camera.aspect);
      depth.value = home;
      invalidate();
    }
    new ResizeObserver(resize).observe(canvas);
    function project(n) {
      const p = n.pos.clone().project(camera);
      n.x = (1 + p.x) * width / 2;
      n.y = (1 - p.y) * height / 2;
      n.front = p.z < 1 && p.z > -1;
      return n.front && n.x > 0 && n.x < width && n.y > 0 && n.y < height;
    }
    function ring(n, colour, radius, stroke = 1.4) {
      if (!n?.front) return;
      brush.beginPath();
      brush.arc(n.x, n.y, radius, 0, Math.PI * 2);
      brush.strokeStyle = colour;
      brush.lineWidth = stroke;
      brush.stroke();
    }
    function arc(a, b, colour, weight, opacity) {
      if (!a?.front || !b?.front) return;
      const lift = Math.min(95, Math.hypot(a.x - b.x, a.y - b.y) * .2);
      brush.beginPath();
      brush.moveTo(a.x,a.y);
      brush.quadraticCurveTo((a.x + b.x)/2, (a.y+b.y)/2 - lift, b.x, b.y);
      brush.lineWidth = weight;
      brush.strokeStyle = colour;
      brush.globalAlpha = opacity;
      brush.stroke();
      brush.globalAlpha = 1;
    }
    function path(nodes, colour, weight) {
      nodes.forEach((n, i) => {
        if (i) arc(nodes[i-1], n, colour, weight, .93);
        ring(n, colour, 7);
      });
    }
    // Text stays in screen space while the perspective camera moves.
    // Reserve room for the selection first, then the best-ranked neighbours.
    function caption(n, text, colour, strong = false) {
      if (!n?.front || n.x < 0 || n.y < 0 || n.x > width || n.y > height) return;
      brush.font = (strong ? '600 13px ' : '12px ') + '"Segoe UI", sans-serif';
      const overview = strong && zoom < 1.45 && n === selected;
      const max = Math.min(strong ? 370 : 179, width - 32);
      let value = text;
      while (value.length > 4 && brush.measureText(value).width > max) {
        value = value.slice(0, -3).trimEnd() + '…';
      }
      const w = Math.ceil(brush.measureText(value).width) + 14;
      const h = 23;
      const positions = [[13,-h/2],[-13-w,-h/2],[-w/2,-h-15],[-w/2,15]];
      if (overview) {
        const y = n.y > height/2 ? height-h-8 : 8;
        positions.unshift([-w/2, y-n.y]);
      }
      for (const [dx,dy] of positions) {
        const x = clamp(n.x+dx,4,width-w-4);
        const y = clamp(n.y+dy,4,height-h-4);
        if (n.x > x-5 && n.x < x+w+5 && n.y > y-5 && n.y < y+h+5) continue;
        if (n !== selected && selected.x > x-12 && selected.x < x+w+12 &&
            selected.y > y-12 && selected.y < y+h+12) continue;
        if (labels.some(l => x < l.x+l.w+4 && x+w+4 > l.x && y < l.y+l.h+3 && y+h+3 > l.y)) continue;
        if (overview) {
          brush.beginPath();
          brush.moveTo(n.x, n.y);
          brush.lineTo(clamp(n.x, x+5, x+w-5), y+h/2);
          brush.strokeStyle = gold;
          brush.lineWidth = 1;
          brush.stroke();
        }
        labels.push({ x, y, w, h, n });
        brush.fillStyle = strong ? colour : 'rgba(5,24,33,.88)';
        brush.beginPath();
        brush.roundRect(x, y, w, h, 4);
        brush.fill();
        brush.fillStyle = strong ? ink : colour;
        brush.fillText(value, x + 7, y + 16);
        return;
      }
    }
    function overlay() {
      brush.clearRect(0,0,width,height);
      labels = [];
      projected = nodes.filter(project);
      if (!selected) return;
      const near = selected.a.neighbours.map(i => byId.get(i));
      highlights.forEach(n => ring(n, palette.blue, 9));
      for (const n of near) {
        arc(selected, n, gold, 1.5, .82);
        ring(n, gold, 5);
      }
      path(trail, palette.trail, 2);
      path(route, blue, 2.7);
      if (hover && hover !== selected) {
        hover.a.neighbours.forEach(i => arc(hover, byId.get(i), palette.blue, 1, .66));
        ring(hover, palette.blue, 9);
      }
      ring(selected, ink, 10, 4);
      ring(selected, gold, 10, 2);
      ring(selected, gold, 3, 5);
      caption(selected, ctx.label(selected.a), gold, true);
      if (hover && hover !== selected) caption(hover, ctx.label(hover.a), palette.blue, true);
      near.forEach((n,i) => {
        if (n === hover) return;
        const rank = '0' + (i+1);
        const before = labels.length;
        if (zoom >= 1.65) caption(n, rank + '  ' + n.a.title, gold);
        if (before === labels.length) caption(n, rank, gold);
      });
      if (zoom >= 2.4) {
        const closest = projected.filter(n => n !== selected && n !== hover && !near.includes(n))
          .sort((a,b) => a.pos.distanceToSquared(target) - b.pos.distanceToSquared(target));
        for (const n of closest.slice(0, Math.min(14, Math.floor(zoom*2)))) {
          caption(n, ctx.label(n.a), palette.paper);
        }
      }
    }
    function render(time) {
      frame = 0;
      if (!enabled || !height || !width) return;
      if (motion) {
        const m = motion;
        const t = reduced.matches ? 1 : clamp((time - m.start) / m.duration, 0, 1);
        const f = t*t*(3 - 2*t);
        target.lerpVectors(m.from, m.to, f);
        // Pull back across long hops so that the reader sees both ends of a link.
        zoom = 1 / ((1-f)/m.before + f/m.zoom + m.lift*4*f*(1-f));
        if (t === 1) motion = null;
        else invalidate();
      }
      orient();
      renderer.render(scene, camera);
      overlay();
    }
    function fly(to, level, duration = 960) {
      hover = null;
      const span = target.distanceTo(to);
      const lift = Math.max(0, span * 1.04 / home - .11);
      motion = { from: target.clone(), to: to.clone(), before: zoom, zoom: level, lift,
        duration, start: window.performance.now() };
      reportZoom();
      invalidate();
    }
    function cancel() {
      interrupt();
      motion = null;
      hover = null;
      reportZoom();
      invalidate();
    }
    function reset() {
      yaw = -.19;
      elevation = .54;
      fly(vec(), 1, 660);
    }
    function move(dx, dy) {
      const k = 2 * home / zoom * Math.tan(camera.fov * Math.PI / 360) / height;
      target.addScaledVector(vec(1,0,0).applyQuaternion(camera.quaternion), -dx*k);
      target.addScaledVector(vec(0,1,0).applyQuaternion(camera.quaternion), dy*k);
      target.clampScalar(-86, 86);
      invalidate();
    }
    function magnify(factor, x, y) {
      cancel();
      const before = zoom;
      zoom = clamp(zoom*factor, .65, 14);
      if (x != null) move((x-width/2)*(1-zoom/before), (y-height/2)*(1-zoom/before));
      else if (Math.abs(zoom-1) < .001) target.set(0,0,0);
      else if (zoom > before && selected) target.lerp(selected.pos, 1-(before/zoom)**2);
      else if (zoom < before && zoom < 3) target.multiplyScalar(clamp((zoom-1)/(before-1),0,1));
      if (zoom < 1) target.multiplyScalar(.76);
      reportZoom();
      invalidate();
    }
    const pointers = new Map();
    const local = e => {
      const b = canvas.getBoundingClientRect();
      return { x: e.clientX-b.left, y: e.clientY-b.top };
    };
    function hit(x,y) {
      const label = labels.find(l => x >= l.x && x <= l.x+l.w && y >= l.y && y <= l.y+l.h);
      if (label) return label.n;
      let best, radius = 13;
      for (const n of projected) {
        const d = Math.hypot(n.x-x, n.y-y);
        if (d < radius) { radius = d; best = n; }
      }
      return best;
    }
    function orbit(dx,dy) {
      yaw -= dx*.008;
      elevation = clamp(elevation + dy*.008, -1.32, 1.32);
      invalidate();
    }
    canvas.oncontextmenu = e => e.preventDefault();
    canvas.onpointerdown = e => {
      cancel();
      canvas.focus({preventScroll:true});
      canvas.setPointerCapture(e.pointerId);
      const p = local(e);
      pointers.set(e.pointerId, { ...p, moved: 0, choice: hit(p.x, p.y) });
      if (pointers.size > 1) pointers.forEach(p => { p.moved = Infinity; });
    };
    canvas.onpointermove = e => {
      const p = pointers.get(e.pointerId);
      const {x,y} = local(e);
      if (!p) {
        if (motion) return;
        const next = hit(x,y);
        if (next !== hover) {
          hover = next;
          canvas.style.cursor = next ? 'pointer' : 'grab';
          invalidate();
        }
        return;
      }
      const dx = x-p.x, dy = y-p.y;
      p.moved += Math.hypot(dx,dy);
      if (pointers.size === 2) {
        const q = [...pointers.values()].find(other => other !== p);
        const before = Math.hypot(p.x-q.x, p.y-q.y);
        if (before > 2) magnify(Math.hypot(x-q.x,y-q.y)/before,(x+q.x)/2,(y+q.y)/2);
        move(dx/2,dy/2);
      } else if (e.shiftKey || e.buttons === 2) move(dx,dy);
      else if (p.moved >= 5) orbit(dx,dy);
      p.x = x; p.y = y;
    };
    canvas.onpointerup = e => {
      if (pointers.get(e.pointerId)?.moved < 5 && e.button === 0) {
        const n = pointers.get(e.pointerId).choice;
        if (n) pick(n.a.id);
      }
      pointers.delete(e.pointerId);
    };
    canvas.onlostpointercapture = canvas.onpointercancel = e => pointers.delete(e.pointerId);
    canvas.onpointerleave = () => { hover = null; invalidate(); };
    canvas.addEventListener('wheel', e => {
      if (document.activeElement !== canvas) return;
      e.preventDefault();
      const p = local(e);
      magnify(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 22 : 1), -180,180)*.002), p.x, p.y);
    }, { passive: false });
    canvas.onkeydown = e => {
      if (e.key === '+' || e.key === '=') magnify(1.25);
      else if (e.key === '-') magnify(.8);
      else if (e.key === 'Enter') { interrupt(); fly(selected.pos, 3.6); }
      else if (e.key === '0') { interrupt(); reset(); }
      else if (e.key.startsWith('Arrow')) {
        cancel();
        move(({ ArrowLeft: 45, ArrowRight: -45 })[e.key] || 0, ({ ArrowDown: -45, ArrowUp: 45 })[e.key] || 0);
      } else return;
      e.preventDefault();
    };
    gl.addEventListener('webglcontextlost', fallback);
    return {
      activate(on) {
        enabled = on;
        canvas.hidden = gl.hidden = !on;
        if (on) { resize(); reportZoom(); }
        else { motion = null; hover = null; pointers.clear(); }
      },
      reset,
      zoomBy: factor => magnify(factor),
      rotate(dir) { cancel(); orbit(dir === 'left' ? 40 : -40, 0); },
      focusSelected() { interrupt(); fly(selected.pos, Math.max(3.6,zoom)); },
      select(id, travel) {
        selected = byId.get(id);
        if (enabled && travel) fly(selected.pos, clamp(zoom, 3.15, 7));
        invalidate();
      },
      highlight(ids) { highlights = ids.map(i => byId.get(i)); invalidate(); },
      setTrail(ids) { trail = ids.map(i => byId.get(i)); invalidate(); },
      setRoute(ids) { route = ids.map(i => byId.get(i)); invalidate(); },
    };
  };
})(window.RV);

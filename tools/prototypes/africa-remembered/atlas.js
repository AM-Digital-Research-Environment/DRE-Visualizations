/* global window, document */
(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const { articles, provenance } = window.BowAtlasData;
  const catalogue = new Map(articles.map(article => [article.id, article]));
  const seed = 29532;
  const trail = [];
  const search = get('find-article');
  const matches = get('matches');
  let selected;
  let expanded = false;
  let group = [];
  let showGroup = false;

  function button(label, action) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.addEventListener('click', action);
    return element;
  }
  function choose(id, onRoute = false) {
    // Point selections keep the reader's place on small screens.
    if (window.location.hash !== '#atlas-' + id) {
      window.history.pushState(null, '', '#atlas-' + id);
    }
    if (!onRoute && route.length) leave();
    show(id, true);
  }
  let route = [];
  let stop = 0;
  let timer;
  let playing = false;
  let flight;
  const panel = document.querySelector('.viewport');
  const room = get('flight-room');
  const expand = get('expand-flight');
  expand.onclick = () => {
    if (room.open) { room.close(); return; }
    room.append(panel);
    expand.textContent = 'Exit view';
    room.showModal();
    get('flight-overlay').focus({ preventScroll: true });
    updateRoute();
  };
  room.onclose = () => {
    document.querySelector('.instrument').prepend(panel);
    expand.textContent = 'Expand ↗';
    updateRoute();
    expand.focus({ preventScroll: true });
  };
  const flightButton = document.querySelector('[data-view="flight"]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function report(zoom, max = 5) {
    get('zoom-level').textContent = Math.round(zoom * 100) + '%';
    get('zoom-out').disabled = zoom <= .65;
    get('zoom-in').disabled = zoom >= max;
  }
  const plate = window.createBowScene(get('sky'), articles, choose, report);
  let scene = plate;
  function fallback() {
    if (room.open) room.close();
    setView('relief');
    flightButton.hidden = true;
    flight = null;
  }
  try {
    flight = window.createAtlasFlight(articles, choose, report, pause, fallback);
  } catch (error) {
    window.console.warn('Atlas flight unavailable', error);
  }
  flightButton.hidden = !flight;

  // Preserve rank order for outgoing edges. Incoming links also permit a
  // reader to reach texts absent from everyone else's eight nearest results.
  const adjacent = new Map(articles.map(a => [a.id, new Set(a.neighbours)]));
  for (const a of articles) for (const id of a.neighbours) adjacent.get(id).add(a.id);
  function shortest(from, to) {
    const parent = new Map([[from, null]]);
    const queue = [from];
    for (const id of queue) {
      if (id === to) break;
      for (const next of adjacent.get(id)) {
        if (parent.has(next)) continue;
        parent.set(next, id);
        queue.push(next);
      }
    }
    const path = [];
    if (parent.has(to)) {
      for (let id = to; id !== null; id = parent.get(id)) path.unshift(id);
    }
    return path;
  }
  function destination() {
    return selected?.id === 32036 ? seed : 32036;
  }
  function explainStep() {
    const a = catalogue.get(route[stop - 1]);
    const b = catalogue.get(route[stop]);
    if (!a) return 'Starting article';
    const rank = a.neighbours.indexOf(b.id) + 1;
    const back = b.neighbours.indexOf(a.id) + 1;
    if (!rank) return 'Reverse link · previous text ranks ' + back + ' here';
    return 'Neighbour ' + rank + ' of previous text' + (back ? ' · mutual' : '');
  }
  // This companion view stays fixed while the camera turns, retaining
  // the original two projection coordinates and omitting publication year.
  const locator = get('navigator');
  function mark(a) {
    return { x: 12 + a.x * (locator.clientWidth - 24), y: 10 + a.y * (locator.clientHeight - 20) };
  }
  function drawLocator() {
    if (!selected || !locator.clientWidth) return;
    const plan = route.length ? route : shortest(selected.id, destination());
    const ctx = locator.getContext('2d');
    const scale = Math.min(2, window.devicePixelRatio || 1);
    locator.width = locator.clientWidth * scale;
    locator.height = locator.clientHeight * scale;
    ctx.scale(scale, scale);
    const dot = (a, colour, radius) => {
      const {x,y} = mark(a);
      ctx.beginPath();
      ctx.arc(x,y,radius,0,Math.PI*2);
      ctx.fillStyle = colour;
      ctx.fill();
    };
    articles.forEach(a => dot(a, 'rgba(32,78,79,.45)', 1.24));
    ctx.beginPath();
    for (const id of plan) {
      const p = mark(catalogue.get(id));
      ctx.lineTo(p.x,p.y);
    }
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#294f9b';
    ctx.stroke();
    for (const id of plan) {
      const a = catalogue.get(id);
      dot(a, '#153768', 4);
      dot(a, '#c2daff', 2);
    }
    dot(selected, '#06232c', 6.3);
    dot(selected, '#ffcb5b', 4.5);
    get('route-length').textContent = (route.length ? 'Stop ' + (stop+1) + ' of ' : 'Preview · ') +
      plan.length + (route.length ? '' : ' stops');
    locator.setAttribute('aria-label', 'Route from ' + catalogue.get(plan[0]).title + ' to ' +
      catalogue.get(plan.at(-1)).title + ' across ' + plan.length + ' articles. Selected article: ' + selected.title);
  }
  new window.ResizeObserver(drawLocator).observe(locator);
  locator.onclick = e => {
    const rect = locator.getBoundingClientRect();
    let best, radius = 12;
    for (const a of articles) {
      const p = mark(a);
      const distance = Math.hypot(p.x - e.clientX + rect.left, p.y - e.clientY + rect.top);
      if (distance < radius) { radius = distance; best = a; }
    }
    if (best) {
      choose(best.id);
      if (window.innerWidth <= 660) get('atlas').scrollIntoView();
    }
  };
  function updateRoute() {
    drawLocator();
    const active = route.length > 0;
    const end = active ? route.at(-1) : destination();
    const a = catalogue.get(end);
    const target = end === 32036 ? 'Edmund “Ntemi” Piliso’s jazz interview' : a.title;
    get('route-to').textContent = 'To ' + target;
    get('route-to').title = a.title;
    get('route-step').textContent = active
      ? 'Stop ' + (stop + 1) + ' / ' + route.length + ' · ' + explainStep()
      : room.open ? 'Click a light to fly to an article.' : 'Choose Route in search to change the destination.';
    get('route-control').hidden = !active;
    get('back-stop').disabled = !stop;
    get('forward-stop').disabled = stop === route.length - 1;
    get('fly-route').textContent = !active ? 'Fly a route' : playing ? 'Pause' :
      stop === route.length - 1 ? 'Replay' : reduced.matches ? 'Next stop' : 'Resume';
  }
  function pause() {
    if (!playing) return;
    window.clearTimeout(timer);
    playing = false;
    updateRoute();
  }
  function leave() {
    route = [];
    stop = 0;
    flight?.setRoute(route);
    if (playing) pause();
    else updateRoute();
  }
  function visit(index) {
    window.clearTimeout(timer);
    stop = index;
    if (stop === route.length - 1 || reduced.matches) playing = false;
    choose(route[stop], true);
    if (playing) timer = window.setTimeout(() => visit(stop + 1), 4900);
  }
  function begin(end) {
    route = shortest(selected.id, end);
    if (route.length < 2) { leave(); return; }
    flight.setRoute(route);
    playing = !reduced.matches;
    visit(0);
  }
  get('fly-route').onclick = () => {
    if (!route.length) begin(destination());
    else if (playing) pause();
    else {
      playing = !reduced.matches;
      visit((stop + 1) % route.length);
    }
  };
  get('leave-route').onclick = () => { leave(); get('fly-route').focus(); };
  get('back-stop').onclick = () => { pause(); visit(stop - 1); };
  get('forward-stop').onclick = () => { pause(); visit(stop + 1); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  new window.IntersectionObserver(entries => {
    if (!room.open && !entries[0].isIntersecting && playing) pause();
  }).observe(get('atlas'));
  reduced.addEventListener('change', pause);
  get('zoom-in').addEventListener('click', () => scene.zoomBy(1.25));
  get('zoom-out').addEventListener('click', () => scene.zoomBy(1 / 1.25));
  get('focus-article').addEventListener('click', () => scene.focusSelected());
  function updateGroup() {
    get('route-atlas').hidden = !showGroup;
    scene.highlight(showGroup ? group : []);
    const position = group.indexOf(selected.id);
    get('matched-count').textContent = position < 0
      ? group.length + ' highlighted articles'
      : 'Article ' + (position + 1) + ' of ' + group.length;
  }
  function stepGroup(direction) {
    const position = group.indexOf(selected.id);
    const next = position < 0 ? (direction > 0 ? 0 : group.length - 1) : position + direction;
    choose(group[(next + group.length) % group.length]);
  }
  window.addEventListener('bow-results', event => {
    group = event.detail.ids;
    get('group-label').textContent = ' · ' + event.detail.label;
    showGroup = false;
    updateGroup();
  });
  function openGroup(event) {
    const link = event.target.closest('a[href^="#atlas-"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showGroup = true;
    choose(Number(link.hash.slice(7)));
    document.title = 'Resonance atlas · Africa Re:Membered';
    get('current-question').focus({ preventScroll: true });
    get('atlas').scrollIntoView();
  }
  get('show-group').addEventListener('click', openGroup);
  get('findings').addEventListener('click', openGroup);
  get('prev-result').onclick = () => stepGroup(-1);
  get('next-result').onclick = () => stepGroup(1);
  get('end-route').onclick = () => {
    showGroup = false;
    updateGroup();
    get(scene === flight ? 'flight-overlay' : 'sky').focus({ preventScroll: true });
  };
  function showNeighbours() {
    const neighbours = selected.neighbours.map(id => catalogue.get(id)).filter(Boolean);
    const visible = expanded ? neighbours : neighbours.slice(0, 3);
    get('neighbours').replaceChildren(...visible.map(article => {
      const row = document.createElement('li');
      row.append(button(article.title, () => {
        choose(article.id);
        get('record-title').focus({ preventScroll: true });
        if (scene === flight && window.innerWidth <= 660) get('atlas').scrollIntoView();
      }));
      return row;
    }));
    get('neighbours').scrollTop = 0;
    get('more-neighbours').hidden = neighbours.length <= 3;
    get('more-neighbours').textContent = expanded ? 'Show first three' : 'See all ' + neighbours.length + ' neighbours';
    get('more-neighbours').setAttribute('aria-expanded', expanded);
  }

  function show(id, travel = false) {
    selected = catalogue.get(id) || catalogue.get(seed);
    if (trail.at(-1) !== selected.id) trail.push(selected.id);
    scene.select(selected.id, travel);
    updateRoute();
    updateGroup();
    scene.setTrail(trail.slice(-8));
    get('record-year').textContent = 'African Music  /  ' + selected.year;
    get('record-title').textContent = selected.title;
    get('record-title').scrollTop = 0;
    get('expanded-title').textContent = selected.year + ' · ' + selected.title;
    get('record-url').href = selected.url;
    const story = { 29532: '#instrument-1', 31068: '#instrument-2' }[selected.id];
    get('story-link').hidden = !story;
    if (story) get('story-link').href = story;
    expanded = false;
    showNeighbours();
    const crumbs = [];
    trail.slice(-4).forEach((entry, i) => {
      const article = catalogue.get(entry);
      const index = Math.max(0, trail.length - 4) + i;
      const crumb = button(article.title, () => {
        trail.splice(index + 1);
        choose(entry);
      });
      crumb.title = article.title;
      if (index === trail.length - 1) crumb.setAttribute('aria-current', 'step');
      if (i > 0) crumbs.push(' › ');
      crumbs.push(crumb);
    });
    get('trail').replaceChildren(...crumbs);
    matches.hidden = true;
    search.value = '';
  }
  function normalise(value) {
    return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function showMatches() {
    const query = normalise(search.value.trim());
    if (!query) { matches.hidden = true; return; }
    const words = query.split(/\s+/);
    const found = articles.filter(a => {
      const title = normalise(a.title + ' ' + a.year);
      return words.every(word => title.includes(word));
    });
    const message = document.createElement('p');
    message.textContent = found.length ? found.length + (found.length === 1 ? ' matching article' : ' matching articles') : 'No matching article. Try another title or year.';
    matches.replaceChildren(message, ...found.map(article => {
      const row = document.createElement('div');
      row.append(button(article.year + ' · ' + article.title, () => {
        choose(article.id);
        get('record-title').focus({ preventScroll: true });
        if (scene === flight) get('atlas').scrollIntoView();
      }));
      if (scene === flight && article.id !== selected.id) {
        const to = button('Route', () => {
          begin(article.id);
          get('fly-route').focus({ preventScroll: true });
          get('atlas').scrollIntoView();
        });
        to.setAttribute('aria-label', 'Route to ' + article.title);
        row.append(to);
      }
      return row;
    }));
    matches.hidden = false;
    matches.scrollTop = 0;
  }
  search.addEventListener('focus', pause);
  search.addEventListener('input', showMatches);
  search.addEventListener('keydown', event => {
    const first = matches.querySelector('button');
    if (!matches.hidden && first && ['ArrowDown', 'Enter'].includes(event.key)) {
      event.preventDefault();
      if (event.key === 'Enter') first.click();
      else first.focus();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !matches.hidden) { matches.hidden = true; search.focus(); }
  });
  document.addEventListener('focusin', event => {
    if (event.target !== search && !matches.contains(event.target)) matches.hidden = true;
  });
  document.addEventListener('pointerdown', event => {
    if (event.target !== search && !matches.contains(event.target)) matches.hidden = true;
  });
  get('more-neighbours').addEventListener('click', () => { expanded = !expanded; showNeighbours(); });
  get('turn-left').addEventListener('click', () => scene.rotate('left'));
  get('turn-right').addEventListener('click', () => scene.rotate('right'));
  function setView(view) {
    leave();
    const flying = view === 'flight' && !!flight;
    scene = flying ? flight : plate;
    panel.classList.toggle('in-flight', flying);
    expand.hidden = !flying;
    document.querySelector('.flight-key').hidden = !flying;
    document.querySelector('.journey').hidden = !flying;
    document.querySelector('.locator').hidden = !flying;
    get('sky').hidden = flying;
    get('focus-article').textContent = flying ? 'Fly to article' : 'Zoom to article';
    flight?.activate(flying);
    if (!flying) { plate.reset(); plate.setMode(view); }
    if (selected) {
      scene.select(selected.id, false);
      scene.highlight(showGroup ? group : []);
      scene.setTrail(trail.slice(-8));
    }
    document.querySelectorAll('[data-view]').forEach(control => control.setAttribute('aria-pressed', control.dataset.view === view));
  }
  document.querySelectorAll('[data-view]').forEach(control => control.addEventListener('click', () => setView(control.dataset.view)));
  get('reset-view').addEventListener('click', () => { leave(); scene.reset(); if (scene === plate) setView('relief'); });
  function sync(scroll) {
    if (playing) pause();
    if (room.open && !window.location.hash.startsWith('#atlas')) room.close();
    const match = window.location.hash.match(/^#atlas(?:-(\d+))?$/);
    if (match) {
      leave();
      show(Number(match[1]) || selected?.id || seed, !!match[1]);
      if (scroll) get('atlas').scrollIntoView();
    } else if (!selected) show(seed);
    if (match) document.title = 'Resonance atlas · Africa Re:Membered';
  }
  get('record-title').tabIndex = -1;
  get('scope-count').textContent = articles.length + ' mapped articles';
  get('atlas-provenance').textContent = provenance;
  window.addEventListener('hashchange', () => sync(true));
  setView(flight ? 'flight' : 'relief');
  sync(true);
})();

(function (ns) {
  'use strict';
  ns.rememberedAtlas = function (ctx) {
    const { palette } = ctx;
    const { root, get, config, minYear, maxYear } = ctx;
    const { articles, kind } = config.atlas;
    const catalogue = new Map(articles.map(article => [article.id, article]));
    const seed = catalogue.has(config.first) ? config.first : articles[0].id;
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
      if (!onRoute && route.length) leave();
      show(id, true);
    }
    let route = [];
    let stop = 0;
    let timer;
    let playing = false;
    let flight;
    const panel = root.querySelector('.viewport');
    const room = get('flight-room');
    const expand = get('expand-flight');
    expand.onclick = () => {
      if (room.open) { room.close(); return; }
      room.append(panel);
      expand.textContent = ns.t('arExitView', 'Exit view');
      room.showModal();
      get('flight-overlay').focus({ preventScroll: true });
      updateRoute();
    };
    room.onclose = () => {
      root.querySelector('.instrument').prepend(panel);
      expand.textContent = ns.t('arExpand', 'Expand ↗');
      updateRoute();
      expand.focus({ preventScroll: true });
    };
    // Paper has no window to fill: the expanded panel prints in its place on the page.
    window.addEventListener('beforeprint', () => { if (room.open) root.querySelector('.instrument').prepend(panel); });
    window.addEventListener('afterprint', () => {
      if (!room.open) return;
      room.append(panel);
      get('flight-overlay').focus({ preventScroll: true });
    });
    const flightButton = root.querySelector('[data-view="flight"]');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    function report(zoom, max = 5) {
      get('zoom-level').textContent = Math.round(zoom * 100) + '%';
      get('zoom-out').disabled = zoom <= .65;
      get('zoom-in').disabled = zoom >= max;
    }
    const plate = ns.rememberedScene(ctx, get('sky'), articles, choose, report);
    let scene = plate;
    function fallback() {
      if (room.open) room.close();
      setView('relief');
      flightButton.hidden = true;
      flight = null;
    }
    try {
      flight = ns.rememberedFlight(ctx, articles, choose, report, pause, fallback);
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
      const cursor = selected?.id ?? seed;
      const preferred = config.destination === cursor ? seed : config.destination;
      if (preferred && preferred !== cursor && shortest(cursor, preferred).length) return preferred;
      // Use the last reachable vertex in breadth-first order. Sparse collections
      // can contain several components, including isolated records.
      const queue = [cursor];
      const seen = new Set(queue);
      for (const id of queue) {
        for (const next of adjacent.get(id)) {
          if (!seen.has(next)) { seen.add(next); queue.push(next); }
        }
      }
      return queue.at(-1);
    }
    function explainStep() {
      const a = catalogue.get(route[stop - 1]);
      const b = catalogue.get(route[stop]);
      if (!a) return ns.t('arStartingRecord', 'Starting record');
      const rank = a.neighbours.indexOf(b.id) + 1;
      const back = b.neighbours.indexOf(a.id) + 1;
      if (!rank) return ns.fill(ns.t('arReverse', 'Reverse link · previous record ranks {rank} here'), {rank: back});
      return ns.fill(ns.t('arRank', 'Neighbour {rank} of previous record'), {rank}) + (back ? ' · ' + ns.t('arMutual', 'Mutual') : '');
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
      ctx.strokeStyle = palette.accent;
      ctx.stroke();
      for (const id of plan) {
        const a = catalogue.get(id);
        dot(a, palette.ink, 4);
        dot(a, palette.blue, 2);
      }
      dot(selected, palette.ink, 6.3);
      dot(selected, palette.gold, 4.5);
      get('route-length').textContent = route.length
        ? ns.fill(ns.t('arStep', 'Stop {step} of {total}'), {step: stop + 1, total: plan.length})
        : ns.fill(ns.t('arPreview', 'Preview · {count} stops'), {count: plan.length});
      locator.setAttribute('aria-label', ns.fill(ns.t('arPathLabel', 'Route from {start} to {end}. Selected record: {record}'), {
        start: catalogue.get(plan[0]).title, end: catalogue.get(plan.at(-1)).title, record: selected.title,
      }));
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
      const target = a.title;
      get('fly-route').disabled = !active && selected?.id === end;
      if (get('fly-route').disabled) {
        get('route-to').textContent = ns.t('arNoLinkedRecordsInThisCollection', 'No linked records in this collection.');
        get('route-step').textContent = ns.t('arChooseAnotherRecordToStartA', 'Choose another record to start a route.');
        get('route-control').hidden = true;
        return;
      }
      get('route-to').textContent = ns.fill(ns.t('arTo', 'To {title}'), {title: target});
      get('route-to').title = a.title;
      get('route-step').textContent = active
        ? ns.fill(ns.t('arStep', 'Stop {step} of {total}'), {step: stop + 1, total: route.length}) + ' · ' + explainStep()
        : room.open ? ns.t('arClickALightToFlyTo', 'Click a light to fly to a record.') : ns.t('arChooseRouteInSearchToChange', 'Choose Route in search to change the destination.');
      get('route-control').hidden = !active;
      get('back-stop').disabled = !stop;
      get('forward-stop').disabled = stop === route.length - 1;
      get('fly-route').textContent = !active ? ns.t('arFlyARoute', 'Fly a route') : playing ? ns.t('arPause', 'Pause') :
        stop === route.length - 1 ? ns.t('arReplay', 'Replay') : reduced.matches ? ns.t('arNextStop', 'Next stop') : ns.t('arResume', 'Resume');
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
        ? ns.plural(group.length, 'arHighlighted', 'highlighted record', 'highlighted records', true)
        : ns.fill(ns.t('arPosition', 'Record {index} of {total}'), {index: position + 1, total: group.length});
    }
    function stepGroup(direction) {
      const position = group.indexOf(selected.id);
      const next = position < 0 ? (direction > 0 ? 0 : group.length - 1) : position + direction;
      choose(group[(next + group.length) % group.length]);
    }
    root.addEventListener('bow-results', event => {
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

      get('current-question').focus({ preventScroll: true });
      get('atlas').scrollIntoView();
    }
    get('show-group')?.addEventListener('click', openGroup);
    get('findings')?.addEventListener('click', openGroup);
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
        const name = button(article.title, () => {
          choose(article.id);
          get('record-title').focus({ preventScroll: true });
          if (scene === flight && window.innerWidth <= 660) get('atlas').scrollIntoView();
        });
        name.setAttribute('data-print', '');   // it names a number on the atlas: it prints
        row.append(name);
        return row;
      }));
      get('neighbours').scrollTop = 0;
      if (!neighbours.length) get('neighbours').textContent = ns.t('arNoNeighboursInThisCollection', 'No neighbours in this collection.');
      get('more-neighbours').hidden = neighbours.length <= 3;
      get('more-neighbours').textContent = expanded ? ns.t('arShowFirstThree', 'Show first three') : ns.fill(ns.t('arAllNeighbours', 'See all {count} neighbours'), {count: neighbours.length});
      get('more-neighbours').setAttribute('aria-expanded', expanded);
    }

    function show(id, travel = false) {
      selected = catalogue.get(id) || catalogue.get(seed);
      if (trail.at(-1) !== selected.id) trail.push(selected.id);
      scene.select(selected.id, travel);
      updateRoute();
      updateGroup();
      scene.setTrail(trail.slice(-8));
      get('record-year').textContent = selected.year || ns.t('arUndated', 'Undated');
      get('record-title').textContent = selected.title;
      get('record-title').scrollTop = 0;
      get('expanded-title').textContent = ctx.label(selected);
      get('record-url').href = ctx.url(selected.id);
      const story = config.ilam && get('start') && { 29532: '#instrument-1', 31068: '#instrument-2' }[selected.id];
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
        crumb.setAttribute('data-print', '');   // it names a stop on the trail: it prints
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
        const title = normalise(ctx.label(a));
        return words.every(word => title.includes(word));
      });
      const reachable = new Set([selected.id]);
      for (const id of reachable) adjacent.get(id).forEach(next => reachable.add(next));
      const message = document.createElement('p');
      message.textContent = found.length ? ns.plural(found.length, 'arMatches', 'matching record', 'matching records', true) : ns.t('arNoMatchingRecordTryAnotherTitle', 'No matching record. Try another title or year.');
      matches.replaceChildren(message, ...found.map(article => {
        const row = document.createElement('div');
        row.append(button(ctx.label(article), () => {
          choose(article.id);
          get('record-title').focus({ preventScroll: true });
          if (scene === flight) get('atlas').scrollIntoView();
        }));
        if (scene === flight && reachable.has(article.id) && article.id !== selected.id) {
          const to = button(ns.t('arRoute', 'Route'), () => {
            begin(article.id);
            get('fly-route').focus({ preventScroll: true });
            get('atlas').scrollIntoView();
          });
          to.setAttribute('aria-label', ns.fill(ns.t('arRouteTo', 'Route to {title}'), {title: article.title}));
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
    root.addEventListener('keydown', event => {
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
      root.querySelector('.flight-key').hidden = !flying;
      root.querySelector('.journey').hidden = !flying;
      root.querySelector('.locator').hidden = !flying;
      get('sky').hidden = flying;
      get('focus-article').textContent = flying ? ns.t('arFlyToRecord', 'Fly to record') : ns.t('arZoomToRecord', 'Zoom to record');
      flight?.activate(flying);
      if (!flying) { plate.reset(); plate.setMode(view); }
      if (selected) {
        scene.select(selected.id, false);
        scene.highlight(showGroup ? group : []);
        scene.setTrail(trail.slice(-8));
      }
      root.querySelectorAll('[data-view]').forEach(control => control.setAttribute('aria-pressed', control.dataset.view === view));
    }
    root.querySelectorAll('[data-view]').forEach(control => control.addEventListener('click', () => setView(control.dataset.view)));
    get('reset-view').addEventListener('click', () => { leave(); scene.reset(); if (scene === plate) setView('relief'); });
    get('record-title').tabIndex = -1;
    get('scope-count').textContent = ns.plural(articles.length, 'arMapped', 'mapped record', 'mapped records', true);
    get('atlas-provenance').textContent = kind === 'fulltext'
      ? ns.t('arSourceText', 'The map compares full texts. It only includes records from the current collection.')
      : ns.t('arSourceMetadata', 'The map compares catalogue metadata. Only links within this selection are shown.');
    get('min-date').textContent = minYear;
    get('max-date').textContent = maxYear;
    get('min-date').parentElement.hidden = minYear === maxYear;
    const yearButton = root.querySelector('[data-view="year"]');
    yearButton.hidden = minYear === maxYear;
    const view = config.view;
    setView((view === 'flight' && !flight) || (view === 'year' && yearButton.hidden) ? 'relief' : view);
    show(seed);
    ctx.gotoRecord = id => {
      if (!catalogue.has(id)) return;
      choose(id);
      get('atlas').scrollIntoView();
    };
  };
})(window.RV);

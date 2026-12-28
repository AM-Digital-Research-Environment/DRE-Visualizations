/* global document, window, ResizeObserver, performance */
(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const amira = 'https://data.africamultiple.uni-bayreuth.de/s/amira/item/';
  const stops = {
    start: {
      heading: 'Follow the bow.', folio: 'Salvador, Bahia / Photograph',
      narrative: byId('narrative').cloneNode(true), record: 10207,
      image: 'mestre-no.webp', alt: byId('scan').alt, plate: 'Collection photograph',
      caption: 'Mestre Nô tocando berimbau', number: 1,
    },
    'instrument-1': {
      heading: 'A player’s hands', folio: 'South-western Angola / Field notes, 1965',
      narrative: 'The photograph catches Mestre Nô’s hand in mid-gesture. What could a still image tell us about a change of pitch? In a written account from Munengole, Kubik describes how Chapinga shortened the vibrating string with his finger and thumb. Try changing the length in the diagram.',
      basis: 'We chose these records to compare two ways of documenting a gesture. The photograph belongs to Mestre Nô’s personal archive in Salvador. The field report concerns Chapinga in Angola. The sources leave the historical relationship between these practices open.',
      record: 29532, page: 'Kubik, pp. 99–101', pdf: 'https://journal.ru.ac.za/index.php/africanmusic/article/download/1618/754/756#page=2',
      plate: 'String study', caption: 'An ideal string at two lengths, with tension held constant.', number: 2,
      tag: 'Shorten the vibrating length', modes: ['Open string', 'Stopped string'],
      next: 'instrument-2', nextLabel: 'Follow the full-text connection', prev: 'start',
    },
    'instrument-2': {
      heading: 'Two sisters', folio: 'Zulu bow songs / African Music, 2007',
      narrative: 'Dargie credits Z. Nyandu on the umakhweyane and her sister U. E. Zulu singing with her on tracks 9 and 10. On track 11, U. E. Zulu plays the bow. Which of those roles would we miss if we labelled one sister the singer and the other the player?',
      basis: 'AMIRA ranks this article second among the full-text neighbours of Kubik’s study. The model compared the articles’ texts. We selected this neighbour because Dargie explains how a single string carries melody and identifies performers and their roles on page 81. The ranking supplied a lead. The recording list supplied the story.',
      record: 31068, page: 'Dargie, p. 81', pdf: 'https://journal.ru.ac.za/index.php/africanmusic/article/download/1712/829#page=22',
      plate: 'Overtone study', caption: 'Three vibration modes of an ideal string. The diagram is silent.', number: 3,
      tag: 'Explore a string’s modes', modes: ['Fundamental', '2nd harmonic', '3rd harmonic'],
      next: 'teacher-1', nextLabel: 'Explore the teacher’s path', prev: 'instrument-1',
    },
    'teacher-1': {
      heading: 'A letter to the students', folio: 'Salvador, Bahia / Correspondence',
      narrative: 'In his own archive, Mestre Nô appears as a correspondent as well as a performer. The catalogue identifies his students as the recipients of this letter. What can you learn about the relationship from the way he addresses them?',
      basis: 'The letter and photograph belong to the same personal archive. Both records name the same owner. The title identifies the letter’s recipients as students. Their identities and the occasion of the photograph remain open questions.',
      record: 10190, image: 'letter.webp', alt: 'Digitised letter addressed by Mestre Nô to his students.',
      plate: 'Collection document', caption: 'Carta do Mestre No enviada para os seus alunos', number: 4,
      next: 'teacher-2', nextLabel: 'Turn to the list from 1987', prev: 'start',
    },
    'teacher-2': {
      heading: 'A list from 1987', folio: 'Salvador, Bahia / Capoeira Angola',
      narrative: 'Mestre Nô’s archive also contains a list of children who took part in a capoeira Angola batizado in 1987. The letter and the list document different moments in teaching. Whose recollections would help us understand what that occasion meant to the participants?',
      basis: 'The list and letter share an owner and collection. The year 1987 comes from the list’s title. The catalogue leaves open whether any child on the list also received the letter.',
      record: 10193, image: 'list.webp', alt: 'Digitised list of children baptised into capoeira Angola by Mestre Nô in 1987.',
      plate: 'Collection document', caption: 'Lista de Crianças batizadas na capoeira Angola pelo Mestre No no ano de 1987', number: 5,
      next: 'instrument-1', nextLabel: 'Explore the instrument’s path', prev: 'teacher-1',
    },
  };

  const canvas = byId('waves');
  const context = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = 'start';
  let setting = 0;
  let frame = 0;

  // Stack successive phases in depth so the nodes remain visible in a still frame.
  function draw(phase = 0) {
    if (!context || !stops[active].modes || !canvas.clientWidth) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    const pixelWidth = Math.round(width * scale);
    const pixelHeight = Math.round(height * scale);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, width, height);
    const lengthStudy = active === 'instrument-1';
    const length = lengthStudy && setting === 1 ? .76 : 1;
    const harmonic = lengthStudy ? 1 : setting + 1;
    const span = width * .81;
    const startX = width * .1;
    const centreY = height * .54;
    const slope = height * .21;
    for (let row = 0; row <= 55; row++) {
      const depth = row / 55;
      const angle = depth * Math.PI * 2 + phase;
      context.beginPath();
      for (let i = 0; i <= 150; i++) {
        const u = i / 150;
        const signal = Math.sin(u * harmonic * Math.PI) * Math.sin(angle);
        const x = startX + span * u * length + (depth - .5) * width * .065;
        const y = centreY + slope * (.5 - u * length) + (depth - .5) * height * .25 - signal * height * .25;
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.lineWidth = row % 11 === 0 ? 1.5 : .85;
      context.strokeStyle = row % 11 === 0 ? '#f2c77d' : 'rgba(206,226,195,.65)';
      context.stroke();
    }
    context.strokeStyle = '#afbdac';
    context.setLineDash([2, 5]);
    context.beginPath();
    context.moveTo(startX, centreY + slope * .5);
    context.lineTo(startX + span, centreY - slope * .5);
    context.stroke();
    context.setLineDash([]);
    for (let node = 0; node <= harmonic; node++) {
      const u = node / harmonic * length;
      context.beginPath();
      context.arc(startX + span * u, centreY + slope * (.5 - u), 3.5, 0, Math.PI * 2);
      context.fillStyle = '#fff3d5';
      context.fill();
    }
  }

  function selectMode(index, animate) {
    setting = index;
    [...byId('modes').children].forEach((button, i) => button.setAttribute('aria-pressed', i === index));
    window.cancelAnimationFrame(frame);
    draw();
    if (!animate || reducedMotion.matches) return;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / 1200);
      draw(progress * Math.PI * 2);
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    }
    frame = window.requestAnimationFrame(tick);
  }

  function link(label, url) {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.textContent = label;
    return anchor;
  }

  function showStop(key, moveFocus) {
    const stop = stops[key];
    const isStart = key === 'start';
    active = key;
    window.cancelAnimationFrame(frame);
    byId('folio').textContent = stop.folio;
    byId('heading').textContent = stop.heading;
    if (isStart) byId('narrative').replaceChildren(...stop.narrative.cloneNode(true).childNodes);
    else byId('narrative').textContent = stop.narrative;
    byId('choices').hidden = !isStart;
    byId('evidence').hidden = isStart;
    byId('steps').hidden = isStart;
    byId('reason').open = false;
    byId('basis').textContent = stop.basis || '';
    byId('citations').replaceChildren(link('Read the AMIRA record', amira + stop.record));
    if (stop.pdf) byId('citations').append(link(stop.page, stop.pdf));
    if (stop.record === 29532) byId('citations').append(link('Explore Chapinga’s technique', '#bow'));
    if (stop.modes) byId('citations').append(link('Explore this article in the atlas', '#atlas-' + stop.record));
    if (!isStart) {
      byId('next').textContent = stop.nextLabel;
      byId('next').href = '#' + stop.next;
      byId('previous').textContent = stop.prev === 'start' ? 'Back to the photograph' : 'Previous stop';
      byId('previous').href = '#' + stop.prev;
    }
    byId('image-bed').hidden = !stop.image;
    byId('study').hidden = !stop.modes;
    byId('plate-label').textContent = stop.plate;
    byId('plate-number').textContent = 'Fig. ' + stop.number;
    byId('plate-tag').textContent = stop.tag || 'Acervo Pessoal de Mestre Nô';
    byId('caption').textContent = stop.caption;
    byId('caption').lang = stop.image ? 'pt' : 'en';
    byId('plate-source').href = amira + stop.record;
    if (stop.image) {
      byId('scan').src = stop.image;
      byId('scan').alt = stop.alt;
    } else {
      byId('modes').replaceChildren(...stop.modes.map((label, i) => {
        const button = document.createElement('button');
        button.textContent = label;
        button.addEventListener('click', () => selectMode(i, true));
        return button;
      }));
      selectMode(0, moveFocus);
    }
    document.querySelectorAll('.stop').forEach(anchor => {
      if (anchor.hash === '#' + key) anchor.setAttribute('aria-current', 'step');
      else anchor.removeAttribute('aria-current');
    });
    document.title = stop.heading + ' · Africa Re:Membered';
    if (moveFocus) {
      byId('heading').focus({ preventScroll: true });
      byId('start').scrollIntoView();
    }
  }

  function navigate(moveFocus) {
    const key = window.location.hash.slice(1);
    if (key === 'model-note') {
      byId('model-note').open = true;
      byId('model-note').scrollIntoView();
      return;
    }
    if (key.startsWith('atlas') || ['bow', 'listening', 'readings', 'gesture', 'authorship', 'resonance', 'pitch', ''].includes(key)) {
      if (key === 'bow') document.title = 'Chapinga’s bow · Africa Re:Membered';
      if (!key && moveFocus) { showStop('start', false); document.title = 'Chapinga’s bow · Africa Re:Membered'; }
      return;
    }
    if (key === 'sources') {
      byId('sources').open = true;
      byId('sources').querySelector('summary').focus();
      byId('sources').scrollIntoView();
      return;
    }
    showStop(Object.hasOwn(stops, key) ? key : 'start', moveFocus);
  }
  document.querySelector('.mast-link').addEventListener('click', () => { byId('sources').open = true; });
  document.querySelector('a[href="#model-note"]').addEventListener('click', () => { byId('model-note').open = true; });
  window.addEventListener('hashchange', () => navigate(true));
  new ResizeObserver(() => draw()).observe(canvas);
  navigate(false);
})();

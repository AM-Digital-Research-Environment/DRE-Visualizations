/* global document, window, ResizeObserver */
(() => {
  'use strict';
  // Sum the public ILAM word export by publication decade before normalising.
  // years[0] in that export is 1954 and the last covered year is 2023.
  const totals = [224293,313329,264153,260885,245868,163714,586608,200782];
  const counts = {
    bow: [92, 34, 240, 155, 61, 116, 190, 5],
    dance: [289, 374, 396, 375, 685, 310, 1053, 412],
    drum: [278, 249, 337, 263, 179, 207, 607, 227],
    flute: [86, 48, 27, 33, 30, 10, 30, 7],
    guitar: [39, 120, 21, 166, 154, 95, 239, 55],
    mbira: [47, 211, 314, 30, 316, 67, 282, 138],
    rhythm: [223, 201, 211, 125, 102, 139, 336, 108],
    singing: [218, 210, 158, 139, 189, 163, 343, 95],
    song: [581, 487, 541, 461, 417, 421, 1187, 186],
    voice: [81, 120, 96, 56, 64, 102, 224, 34],
    xylophone: [66, 319, 168, 86, 116, 18, 95, 26],
  };
  const get = id => document.getElementById(id);
  const selects = [get('term-a'), get('term-b')];
  const colours = ['#1c7262', '#a34e33'];
  const chart = get('score-chart');
  const brush = chart.getContext('2d');
  const play = get('play-score');
  const decade = index => 1950 + index * 10;
  const articles = totals.map((_, i) => window.BowAtlasData.articles.filter(a => Math.floor(a.year / 10) * 10 === decade(i)).length);
  let cursor = 0;
  let timer;
  let playing = false;
  let audio;
  let output;
  let session = 0;

  function rate(voice, index) {
    return 10000 * counts[selects[voice].value][index] / totals[index];
  }
  function ceiling() {
    const highest = Math.max(...totals.flatMap((_, i) => [rate(0, i), rate(1, i)]));
    return Math.max(5, Math.ceil(highest / 5) * 5);
  }
  function draw() {
    const width = chart.clientWidth;
    const height = chart.clientHeight;
    if (!width || !height || !brush) return;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    chart.width = Math.round(width * scale);
    chart.height = Math.round(height * scale);
    brush.setTransform(scale, 0, 0, scale, 0, 0);
    const x = i => (i + .5) * width / totals.length;
    const upper = ceiling();
    const y = value => height - 14 - (height - 35) * value / upper;
    brush.fillStyle = '#dbe1d1';
    brush.fillRect(x(cursor) - width / 18, 13, width / 9, height - 19);
    for (let line = 0; line <= 4; line++) {
      brush.beginPath();
      brush.moveTo(0, y(upper * line / 4));
      brush.lineTo(width, y(upper * line / 4));
      brush.strokeStyle = '#adb9a6';
      brush.lineWidth = .8;
      brush.stroke();
    }
    brush.font = '11px system-ui';
    brush.fillStyle = '#485d50';
    brush.fillText(String(upper), 1, 15);
    brush.fillText('0', 1, height - 2);
    colours.forEach((colour, voice) => {
      brush.beginPath();
      totals.forEach((_, i) => {
        if (i === 0) brush.moveTo(x(i), y(rate(voice, i)));
        else brush.lineTo(x(i), y(rate(voice, i)));
      });
      brush.strokeStyle = colour;
      brush.lineWidth = 2.4;
      brush.setLineDash(voice ? [6, 3] : []);
      brush.stroke();
      brush.setLineDash([]);
      totals.forEach((_, i) => {
        const cy = y(rate(voice, i));
        const r = i === cursor ? 5.3 : 3.4;
        brush.beginPath();
        if (voice) {
          brush.moveTo(x(i), cy-r); brush.lineTo(x(i)+r, cy);
          brush.lineTo(x(i), cy+r); brush.lineTo(x(i)-r, cy); brush.closePath();
        } else brush.arc(x(i), cy, r, 0, 2 * Math.PI);
        brush.fillStyle = colour;
        brush.fill();
      });
    });
  }
  function inspect(index) {
    cursor = index;
    [...get('decades').children].forEach((b,i) => b.setAttribute('aria-pressed', i === cursor));
    const pair = selects.map((s,i) => s.value + ' ' + rate(i,cursor).toFixed(1)).join(' · ');
    get('score-reading').textContent = decade(cursor) + 's · ' + pair + ' per 10,000 words · ' + articles[cursor] + ' articles';
    draw();
  }
  function stop() {
    ++session;
    playing = false;
    window.clearTimeout(timer);
    if (output) { output.disconnect(); output = null; }
    play.textContent = 'Play the duet';
    play.setAttribute('aria-pressed', 'false');
  }
  function tone(voice, index, when) {
    const value = rate(voice, index);
    if (value === 0) return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    // Both timbres span the same two octaves on the chart's shared scale.
    osc.frequency.value = 196 * Math.pow(4, value / ceiling());
    osc.type = voice ? 'triangle' : 'sine';
    gain.gain.setValueAtTime(.0001, when);
    gain.gain.exponentialRampToValueAtTime(.12, when + .022);
    gain.gain.exponentialRampToValueAtTime(.0001, when + .42);
    osc.connect(gain).connect(output);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(when);
    osc.stop(when + .45);
  }
  async function start() {
    if (playing) { stop(); return; }
    const token = ++session;
    playing = true;
    play.textContent = 'Stop the duet';
    play.setAttribute('aria-pressed', 'true');
    get('sound-status').textContent = '';
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!audio) audio = new Audio();
      await audio.resume();
      if (token !== session) return;
      output = audio.createGain();
      output.connect(audio.destination);
      function next(index) {
        if (index === totals.length) { stop(); return; }
        inspect(index);
        tone(0, index, audio.currentTime + .02);
        tone(1, index, audio.currentTime + .29);
        timer = window.setTimeout(() => next(index + 1), 790);
      }
      next(0);
    } catch {
      stop();
      get('sound-status').textContent = 'Audio is unavailable in this browser. Select a decade to read its values.';
    }
  }
  selects.forEach((s, i) => {
    Object.keys(counts).forEach(term => {
      const option = document.createElement('option');
      option.value = option.textContent = term;
      s.append(option);
    });
    s.value = i ? 'guitar' : 'mbira';
    s.addEventListener('change', () => { stop(); inspect(cursor); });
  });
  totals.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = decade(i) + 's';
    b.addEventListener('click', () => { stop(); inspect(i); });
    get('decades').append(b);
  });
  chart.addEventListener('click', e => {
    stop();
    const column = (e.clientX - chart.getBoundingClientRect().left) / chart.clientWidth;
    inspect(Math.max(0, Math.min(7, Math.floor(column * 8))));
  });
  play.addEventListener('click', start);
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  new ResizeObserver(draw).observe(chart);
  inspect(0);
})();

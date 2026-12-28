(function (ns) {
  'use strict';
  ns.rememberedScore = function (ctx, data) {
    const { palette } = ctx;
    const { get } = ctx;
    const decades = [...new Set(data.years.map(y => Math.floor(y / 10) * 10))];
    const decade = i => decades[i];
    const bins = data.years.map(y => decades.indexOf(Math.floor(y / 10) * 10));
    const totals = decades.map(() => 0);
    data.totals.forEach((v, i) => { totals[bins[i]] += v; });
    const counts = {};
    for (const word of ['bow','dance','drum','flute','guitar','mbira','rhythm','singing','song','voice','xylophone']) {
      const pairs = data.words[word];
      if (!pairs) continue;
      const series = totals.map(() => 0);
      for (let i = 0; i < pairs.length; i += 2) series[bins[pairs[i]]] += pairs[i+1];
      counts[word] = series;
    }
    if (!totals.length || Object.keys(counts).length < 2) throw new Error('Insufficient ILAM counts');
    const selects = [get('term-a'), get('term-b')];
    const colours = [palette.accent, palette.secondary];
    const chart = get('score-chart');
    const brush = chart.getContext('2d');
    const play = get('play-score');
    let cursor = 0;
    let timer;
    let playing = false;
    let audio;
    let output;
    let session = 0;

    function rate(voice, index) {
      return totals[index] ? 10000 * counts[selects[voice].value][index] / totals[index] : 0;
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
      brush.fillStyle = palette.muted;
      brush.fillRect(x(cursor) - width / (2 * totals.length), 13, width / totals.length, height - 19);
      for (let line = 0; line <= 4; line++) {
        brush.beginPath();
        brush.moveTo(0, y(upper * line / 4));
        brush.lineTo(width, y(upper * line / 4));
        brush.strokeStyle = palette.muted;
        brush.lineWidth = .8;
        brush.stroke();
      }
      brush.font = '11px system-ui';
      brush.fillStyle = palette.soft;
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
      get('score-reading').textContent = decade(cursor) + 's · ' + pair + ' ' + ns.t('arPer', 'per 10,000 words');
      draw();
    }
    function stop() {
      ++session;
      playing = false;
      window.clearTimeout(timer);
      if (output) { output.disconnect(); output = null; }
      play.textContent = ns.t('arPlayTheDuet', 'Play the duet');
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
      play.textContent = ns.t('arStopTheDuet', 'Stop the duet');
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
        get('sound-status').textContent = ns.t('arAudioIsUnavailableInThisBrowser', 'Audio is unavailable in this browser. Select a decade to read its values.');
      }
    }
    selects.forEach((s, i) => {
      Object.keys(counts).forEach(term => {
        const option = document.createElement('option');
        option.value = option.textContent = term;
        s.append(option);
      });
      const term = i ? 'guitar' : 'mbira';
      s.value = counts[term] ? term : Object.keys(counts)[i];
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
      inspect(Math.max(0, Math.min(totals.length-1, Math.floor(column * totals.length))));
    });
    play.addEventListener('click', start);
    window.addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
    new ResizeObserver(draw).observe(chart);
    inspect(0);
  };
})(window.RV);

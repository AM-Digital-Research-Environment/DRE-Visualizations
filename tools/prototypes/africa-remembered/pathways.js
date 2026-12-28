/* global document, window */
(() => {
  'use strict';

  // These comparisons are editorial. The atlas supplies a separate, ranked search
  // of article texts. A title hit alone cannot substantiate a comparison.
  const routes = {
    gesture: {
      question: 'How did Chapinga play?',
      note: 'Chapinga struck the longer section of the string with a short stick. In the same article, Kubik describes José Emanuel Virasanda in Mukondo alternating between singing and playing.',
      pages: 'pp. 99–101, 103–104', page: 2,
      terms: /\b(bows?|friction|drumming|rhythms?|xylophones?)\b/i,
      readings: [
        [29200, 'Who explains the rhythm?', 'Ladzekpo, Kobla and Pantaleoni, Hewitt', 'Kobla Ladzekpo draws on his experience in Anyako and supplies the musical examples. Hewitt Pantaleoni adds notation and analysis. How does sharing the work shape their account?'],
        [29895, 'How do players coordinate?', 'Tracey, Andrew', 'Tracey examines how Kambazithe Makolekole’s valimba group in Malawi produces repeated notes at speed. Follow the gestures of several players across one instrument.'],
        [29173, 'What changes when the string is rubbed?', 'Johnston, Thomas F.', 'The article takes the xizambi friction bow as its subject. Compare the action that starts a vibration with Chapinga’s use of a stick.'],
        [29528, 'How does a bow accompany a voice?', 'Rycroft, David K.', 'Princess Constance Magogo kaDinuzulu composed and performed songs, accompanying her singing on the ugubhu. What does naming the composer change about how we read a study of a bow?'],
      ],
    },
    resonance: {
      question: 'Which sounds come forward?',
      note: 'In Kubik’s account, Chapinga varied the gap between the calabash and his chest. In Kalova, a musician Kubik identifies as “Pequenino” shaped the sound of a sagaya with his mouth. Listen for changes in tone colour as you move the slider.',
      pages: 'pp. 100–102', page: 3,
      terms: /\b(overtones?|resonators?|resonance|sonic|singing|bows?|xylophones?)\b/i,
      readings: [
        [31068, 'Mouth or attached resonator?', 'Dargie, David', 'Dargie compares ways of bringing out overtones on musical bows. The article’s recording list also names the sisters Z. Nyandu and U. E. Zulu and describes their different roles.'],
        [29907, 'What can a voice do?', 'Dargie, David', 'Dargie describes forms of umngqokolo in the Lumko district. Here the question of which overtones become audible leads to a study of singing.'],
        [28615, 'What sits beneath a key?', 'Jones, A. M.', 'Jones describes hardwood keys mounted above resonators. Compare the relationship between the vibrating material and the air beneath it with the role of Chapinga’s calabash.'],
      ],
    },
    pitch: {
      question: 'Who decides the pitch?',
      note: 'Chapinga used a finger and thumb to shorten the vibrating string. Kubik measured the interval at about a whole tone. Compare the two model notes, then follow how other players and makers describe tuning.',
      pages: 'pp. 99–101', page: 3,
      terms: /\b(tunings?|tuned|pitch|scales?|reeds?|intervals?|intonation)\b/i,
      readings: [
        [29592, 'A musician’s own tuning terms', 'Kubik, Gerhard', 'Kubik observed Kufuna Kandonga tuning his likembe over six weeks in Angola. The article puts Kandonga’s musical vocabulary alongside measurements. Which questions can each answer?'],
        [29076, 'Tuning at the workbench', 'Tracey, Andrew', 'Tracey writes as a maker about tuning mbira reeds. Compare a change made during construction with one made by a player in the course of a performance.'],
        [32252, 'How much do tunings vary?', 'Tracey, Andrew', 'A study based on research in 1972 describes differences in the tuning and layout of Ndau mbiras. One tuning would tell only part of that story.'],
      ],
    },
    accounts: {
      question: 'Whose account do we hear?',
      note: 'We know this performance through Kubik’s description. On page 101 he hears implied words in Chapinga’s playing. How might Chapinga have explained it? The article gives us the researcher’s interpretation.',
      pages: 'p. 101', page: 4,
      terms: /\b(interviews?|conversations?|archives?|decolonising|teaching|scholarship|autobiography|fieldwork)\b/i,
      readings: [
        [32036, 'A musician tells his own story', 'Ballantine, Christopher', 'In this interview, Edmund “Ntemi” Piliso reflects on his work in South African jazz and the politics of his time. Compare an interview with the field notes that introduce Chapinga.'],
        [32324, 'Who gets to teach at a university?', 'Makwa, Dominic D. B.', 'Makwa examines workshops led by community musicians at Makerere University in Kampala from 2021 to 2023. He asks how universities recognise the expertise of those who teach.'],
        [32028, 'What does a single category hide?', 'Pooley, Thomas M.', 'Pooley examines how scholarship produced the idea of one continental musical identity. Which differences between the people and practices on this page would that label obscure?'],
        [29432, 'Whose name enters the catalogue?', 'van Oven, Cootje', 'The author discusses the names kangdi, kututen and bundoma used by different musicians in Sierra Leone. A search for the word in the article title alone would miss this discussion.'],
      ],
    },
  };
  const get = id => document.getElementById(id);
  const articles = window.BowAtlasData.articles;
  const byId = new Map(articles.map(a => [a.id, a]));
  const pdf = 'https://journal.ru.ac.za/index.php/africanmusic/article/download/1618/754/756#page=';
  let current;
  let mode = 'readings';
  let hits = [];
  let activeItems = [];

  function element(tag, label, className) {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    if (className) node.className = className;
    return node;
  }
  function link(text, href) {
    const a = element('a', text);
    a.href = href;
    return a;
  }
  function row(article, reading) {
    const li = element('li');
    const details = element('details');
    if (reading) details.name = 'selected-readings';
    const summary = element('summary');
    const label = element('span', reading ? reading[1] : article.title);
    summary.append(label, element('time', String(article.year)));
    details.append(summary);
    if (reading) {
      details.append(element('p', reading[3]), element('p', reading[2], 'credit'));
    }
    const source = link(reading ? article.title : 'Open AMIRA record', article.url);
    source.className = 'catalogue-link';
    const mapLink = link('Locate in atlas', '#atlas-' + article.id);
    mapLink.className = 'locate';
    details.append(source, mapLink);
    li.append(details);
    return li;
  }

  function render() {
    const route = routes[current];
    const editorial = mode === 'readings';
    const entries = editorial ? route.readings.map(r => [byId.get(r[0]), r]) : hits.map(a => [a]);
    activeItems = entries.map(([article]) => article.id);
    const list = get('findings');
    list.replaceChildren(...entries.map(([a, r]) => row(a, r)));
    list.classList.toggle('curated', editorial);
    if (editorial) list.firstElementChild.querySelector('details').open = true;
    list.scrollTop = 0;
    get('editorial').setAttribute('aria-pressed', editorial);
    get('matches-tab').setAttribute('aria-pressed', !editorial);
    get('query-caption').textContent = editorial
      ? 'Open a question to see why we chose the article.'
      : 'Title words found in the 657 mapped articles: ' + [...new Set(hits.flatMap(a => a.title.match(new RegExp(route.terms, 'gi'))).map(w => w.toLowerCase()))].sort().join(', ') + '.';
    get('show-group').textContent = 'Map these ' + entries.length + ' articles';
    get('show-group').href = '#atlas-' + activeItems[0];
    window.dispatchEvent(new window.CustomEvent('bow-results', { detail: { ids: activeItems, label: editorial ? 'Selected readings' : 'Title matches' } }));
  }

  // A shared link can start with a question about authorship or playing.
  // Keep sound, camera and the reader’s position local to this visit.
  function select(key, remember = true) {
    if (!Object.hasOwn(routes, key)) return;
    if (remember) {
      const hash = key === 'accounts' ? '#authorship' : '#' + key;
      if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
    }
    if (current === key) return;
    current = key;
    mode = 'readings';
    const route = routes[key];
    hits = articles.filter(a => route.terms.test(a.title)).sort((a,b) => b.year-a.year);
    document.querySelectorAll('[data-route]').forEach(node => node.setAttribute('aria-pressed', node.dataset.route === key));
    if (remember) document.title = route.question + ' · Africa Re:Membered';
    get('research-question').textContent = route.question;
    get('field-reading').textContent = route.note;
    get('field-page').textContent = 'Kubik (1975), ' + route.pages;
    get('field-page').href = pdf + route.page;
    get('editorial').textContent = 'Selected readings (' + route.readings.length + ')';
    get('matches-tab').textContent = 'Title matches (' + hits.length + ')';
    get('current-question').textContent = route.question;
    get('mobile-result').textContent = route.question + ' ↓';
    render();
  }
  for (const control of document.querySelectorAll('.route-keys [data-route]')) {
    control.addEventListener('click', () => select(control.dataset.route));
  }
  get('editorial').onclick = () => { mode = 'readings'; render(); };
  get('matches-tab').onclick = () => { mode = 'titles'; render(); };
  window.bowRoutes = { select };
  function followQuestion() {
    const hash = window.location.hash.slice(1);
    const key = hash === 'authorship' ? 'accounts' : hash;
    if (Object.hasOwn(routes, key)) {
      select(key, false);
      document.title = routes[key].question + ' · Africa Re:Membered';
      get('bow').scrollIntoView();
    } else if (!current) select('gesture', false);
  }
  window.addEventListener('hashchange', followQuestion);
  followQuestion();
})();

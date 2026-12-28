(function (ns) {
  'use strict';
  ns.rememberedReadings = function (ctx) {
    // These comparisons are editorial. The atlas supplies a separate, ranked search
    // of article texts. A title hit alone cannot substantiate a comparison.
    const routes = {
      gesture: {
        question: ns.t('arHowDidChapingaPlay', 'How did Chapinga play?'),
        note: ns.t('arChapingaStruckTheLongerSectionOf', 'Chapinga struck the longer section of the string with a short stick. In the same article, Kubik describes José Emanuel Virasanda in Mukondo alternating between singing and playing.'),
        pages: 'pp. 99–101, 103–104', page: 2,
        terms: /\b(bows?|friction|drumming|rhythms?|xylophones?)\b/i,
        readings: [
          [29200, ns.t('arWhoExplainsTheRhythm', 'Who explains the rhythm?'), ns.t('arLadzekpoKoblaAndPantaleoniHewitt', 'Ladzekpo, Kobla and Pantaleoni, Hewitt'), ns.t('arKoblaLadzekpoDrawsOnHisExperience', 'Kobla Ladzekpo draws on his experience in Anyako and supplies the musical examples. Hewitt Pantaleoni adds notation and analysis. How does sharing the work shape their account?')],
          [29895, ns.t('arHowDoPlayersCoordinate', 'How do players coordinate?'), 'Tracey, Andrew', ns.t('arTraceyExaminesHowKambazitheMakolekoleS', 'Tracey examines how Kambazithe Makolekole’s valimba group in Malawi produces repeated notes at speed. Follow the gestures of several players across one instrument.')],
          [29173, ns.t('arWhatChangesWhenTheStringIs', 'What changes when the string is rubbed?'), 'Johnston, Thomas F.', ns.t('arTheArticleTakesTheXizambiFriction', 'The article takes the xizambi friction bow as its subject. Compare the action that starts a vibration with Chapinga’s use of a stick.')],
          [29528, ns.t('arHowDoesABowAccompanyA', 'How does a bow accompany a voice?'), 'Rycroft, David K.', ns.t('arPrincessConstanceMagogoKadinuzuluComposedAnd', 'Princess Constance Magogo kaDinuzulu composed and performed songs, accompanying her singing on the ugubhu. What does naming the composer change about how we read a study of a bow?')],
        ],
      },
      resonance: {
        question: ns.t('arWhichSoundsComeForward', 'Which sounds come forward?'),
        note: ns.t('arInKubikSAccountChapingaVaried', 'In Kubik’s account, Chapinga varied the gap between the calabash and his chest. In Kalova, a musician Kubik identifies as “Pequenino” shaped the sound of a sagaya with his mouth. Listen for changes in tone colour as you move the slider.'),
        pages: 'pp. 100–102', page: 3,
        terms: /\b(overtones?|resonators?|resonance|sonic|singing|bows?|xylophones?)\b/i,
        readings: [
          [31068, ns.t('arMouthOrAttachedResonator', 'Mouth or attached resonator?'), 'Dargie, David', ns.t('arDargieComparesWaysOfBringingOut', 'Dargie compares ways of bringing out overtones on musical bows. The article’s recording list also names the sisters Z. Nyandu and U. E. Zulu and describes their different roles.')],
          [29907, ns.t('arWhatCanAVoiceDo', 'What can a voice do?'), 'Dargie, David', ns.t('arDargieDescribesFormsOfUmngqokoloIn', 'Dargie describes forms of umngqokolo in the Lumko district. Here the question of which overtones become audible leads to a study of singing.')],
          [28615, ns.t('arWhatSitsBeneathAKey', 'What sits beneath a key?'), 'Jones, A. M.', ns.t('arJonesDescribesHardwoodKeysMountedAbove', 'Jones describes hardwood keys mounted above resonators. Compare the relationship between the vibrating material and the air beneath it with the role of Chapinga’s calabash.')],
        ],
      },
      pitch: {
        question: ns.t('arWhoDecidesThePitch', 'Who decides the pitch?'),
        note: ns.t('arChapingaUsedAFingerAndThumb', 'Chapinga used a finger and thumb to shorten the vibrating string. Kubik measured the interval at about a whole tone. Compare the two model notes, then follow how other players and makers describe tuning.'),
        pages: 'pp. 99–101', page: 3,
        terms: /\b(tunings?|tuned|pitch|scales?|reeds?|intervals?|intonation)\b/i,
        readings: [
          [29592, ns.t('arAMusicianSOwnTuningTerms', 'A musician’s own tuning terms'), 'Kubik, Gerhard', ns.t('arKubikObservedKufunaKandongaTuningHis', 'Kubik observed Kufuna Kandonga tuning his likembe over six weeks in Angola. The article puts Kandonga’s musical vocabulary alongside measurements. Which questions can each answer?')],
          [29076, ns.t('arTuningAtTheWorkbench', 'Tuning at the workbench'), 'Tracey, Andrew', ns.t('arTraceyWritesAsAMakerAbout', 'Tracey writes as a maker about tuning mbira reeds. Compare a change made during construction with one made by a player in the course of a performance.')],
          [32252, ns.t('arHowMuchDoTuningsVary', 'How much do tunings vary?'), 'Tracey, Andrew', ns.t('arAStudyBasedOnResearchIn', 'A study based on research in 1972 describes differences in the tuning and layout of Ndau mbiras. One tuning would tell only part of that story.')],
        ],
      },
      accounts: {
        question: ns.t('arWhoseAccountDoWeHear', 'Whose account do we hear?'),
        note: ns.t('arWeKnowThisPerformanceThroughKubik', 'We know this performance through Kubik’s description. On page 101 he hears implied words in Chapinga’s playing. How might Chapinga have explained it? The article gives us the researcher’s interpretation.'),
        pages: 'p. 101', page: 4,
        terms: /\b(interviews?|conversations?|archives?|decolonising|teaching|scholarship|autobiography|fieldwork)\b/i,
        readings: [
          [32036, ns.t('arAMusicianTellsHisOwnStory', 'A musician tells his own story'), 'Ballantine, Christopher', ns.t('arInThisInterviewEdmundNtemiPiliso', 'In this interview, Edmund “Ntemi” Piliso reflects on his work in South African jazz and the politics of his time. Compare an interview with the field notes that introduce Chapinga.')],
          [32324, ns.t('arWhoGetsToTeachAtA', 'Who gets to teach at a university?'), 'Makwa, Dominic D. B.', ns.t('arMakwaExaminesWorkshopsLedByCommunity', 'Makwa examines workshops led by community musicians at Makerere University in Kampala from 2021 to 2023. He asks how universities recognise the expertise of those who teach.')],
          [32028, ns.t('arWhatDoesASingleCategoryHide', 'What does a single category hide?'), 'Pooley, Thomas M.', ns.t('arPooleyExaminesHowScholarshipProducedThe', 'Pooley examines how scholarship produced the idea of one continental musical identity. Which differences between the people and practices on this page would that label obscure?')],
          [29432, ns.t('arWhoseNameEntersTheCatalogue', 'Whose name enters the catalogue?'), 'van Oven, Cootje', ns.t('arTheAuthorDiscussesTheNamesKangdi', 'The author discusses the names kangdi, kututen and bundoma used by different musicians in Sierra Leone. A search for the word in the article title alone would miss this discussion.')],
        ],
      },
    };
    const { root, get, config } = ctx;
    const articles = config.ilam ? config.atlas.articles : config.readings;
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
      if (reading) details.name = get('bow-title').id + '-readings';
      const summary = element('summary');
      const label = element('span', reading ? reading[1] : article.title);
      summary.append(label, element('time', article.year ? String(article.year) : ns.t('arUndated', 'Undated')));
      details.append(summary);
      if (reading) {
        details.append(element('p', reading[3]), element('p', reading[2], 'credit'));
      }
      const source = link(reading ? article.title : ns.t('arOpenAmiraRecord', 'Open AMIRA record'), ctx.url(article.id));
      source.className = 'catalogue-link';
      const mapLink = link(ns.t('arLocateInAtlas', 'Locate in atlas'), '#atlas-' + article.id);
      mapLink.className = 'locate';
      details.append(source);
      if (config.ilam) details.append(mapLink);
      li.append(details);
      return li;
    }

    function render() {
      const route = routes[current];
      const editorial = mode === 'readings';
      const entries = editorial ? route.readings.filter(r => byId.has(r[0])).map(r => [byId.get(r[0]), r]) : hits.map(a => [a]);
      activeItems = entries.map(([article]) => article.id);
      const list = get('findings');
      list.replaceChildren(...entries.map(([a, r]) => row(a, r)));
      list.classList.toggle('curated', editorial);
      if (editorial && list.firstElementChild) list.firstElementChild.querySelector('details').open = true;
      list.scrollTop = 0;
      get('editorial').setAttribute('aria-pressed', editorial);
      get('matches-tab').setAttribute('aria-pressed', !editorial);
      get('query-caption').textContent = editorial
        ? ns.t('arOpenAQuestionToSeeWhy', 'Open a question to see why we chose the article.')
        : ns.t('arMatchingTitleWords', 'Matching title words') + ' · ' + [...new Set(hits.flatMap(a => a.title.match(new RegExp(route.terms, 'gi'))).map(w => w.toLowerCase()))].sort().join(', ') + '.';
      get('show-group').hidden = !config.ilam || !entries.length;
      if (!entries.length) get('query-caption').textContent = ns.t('arNoMatchingReadingsInThePublic', 'No matching readings in the public gallery.');
      if (!config.ilam) return;
      get('show-group').textContent = ns.fill(ns.t('arMapSelection', 'Map selection ({count})'), {count: entries.length});
      get('show-group').href = '#atlas-' + activeItems[0];
      root.dispatchEvent(new window.CustomEvent('bow-results', { detail: { ids: activeItems, label: editorial ? ns.t('arSelectedReadings', 'Selected readings') : ns.t('arTitleMatches', 'Title matches') } }));
    }

    function select(key) {
      if (!Object.hasOwn(routes,key)) return;
      if (current === key) return;
      current = key;
      mode = 'readings';
      const route = routes[key];
      hits = articles.filter(a => route.terms.test(a.title)).sort((a,b) => b.year-a.year);
      root.querySelectorAll('[data-route]').forEach(node => node.setAttribute('aria-pressed', node.dataset.route === key));
      get('research-question').textContent = route.question;
      get('field-reading').textContent = route.note;
      get('field-page').textContent = 'Kubik (1975), ' + route.pages;
      get('field-page').href = pdf + route.page;
      get('editorial').textContent = ns.t('arSelectedReadings', 'Selected readings') + ' (' + route.readings.filter(r => byId.has(r[0])).length + ')';
      get('matches-tab').textContent = ns.t('arTitleMatches', 'Title matches') + ' (' + hits.length + ')';
      if (config.ilam) get('current-question').textContent = route.question;
      get('mobile-result').textContent = route.question + ' ↓';
      render();
    }
    for (const control of root.querySelectorAll('.route-keys [data-route]')) {
      control.addEventListener('click', () => select(control.dataset.route));
    }
    get('editorial').onclick = () => { mode = 'readings'; render(); };
    get('matches-tab').onclick = () => { mode = 'titles'; render(); };
    ctx.question = select;
    select('gesture');
  };
})(window.RV);

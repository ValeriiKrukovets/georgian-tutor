(() => {
  'use strict';
  // Additional practice material, grouped into the existing dictionary categories.
  const additions = {
    greetings: [
      ['დილა მშვიდობისა','Доброе утро'], ['საღამო მშვიდობისა','Добрый вечер'],
      ['ღამე მშვიდობისა','Спокойной ночи'], ['კარგად იყავით','Всего доброго'],
      ['ბოდიშს გიხდით','Прошу прощения'], ['სასიამოვნოა','Очень приятно'],
      ['რა გქვიათ?','Как вас зовут?'], ['მე მქვია','Меня зовут']
    ],
    numbers: [
      ['თერთმეტი','Одиннадцать'], ['თორმეტი','Двенадцать'], ['ოცდაათი','Тридцать'],
      ['ნახევარი','Половина'], ['მეოთხედი','Четверть'], ['ახლა','Сейчас'],
      ['დილით','Утром'], ['საღამოს','Вечером']
    ],
    food: [
      ['ჩანგალი','Вилка'], ['დანა','Нож'], ['კოვზი','Ложка'], ['თეფში','Тарелка'],
      ['პური და ყველი','Хлеб и сыр'], ['ჩაის დავლევ','Я выпью чаю'],
      ['უგემრიელესია','Очень вкусно'], ['კიდევ წყალი','Ещё воды']
    ],
    city: [
      ['მეტრო','Метро'], ['მატარებელი','Поезд'], ['ბილეთი','Билет'],
      ['გაჩერება','Остановка'], ['ხიდი','Мост'], ['მოედანი','Площадь'],
      ['პირდაპირ','Прямо'], ['სად არის?','Где находится?']
    ],
    verbs: [
      ['ვკითხულობ','Я читаю'], ['ვწერ','Я пишу'], ['ვმუშაობ','Я работаю'],
      ['ვისვენებ','Я отдыхаю'], ['ვჭამ','Я ем'], ['ვსვამ','Я пью'],
      ['ვხედავ','Я вижу'], ['ველოდები','Я жду']
    ],
    intermediate: [
      ['გეგმა','План'], ['მიზანი','Цель'], ['გამოცდა','Экзамен'], ['გაკვეთილი','Урок'],
      ['განრიგი','Расписание'], ['შეთანხმება','Соглашение'], ['შედეგი','Результат'],
      ['გადაწყვეტილება მივიღეთ','Мы приняли решение']
    ],
    advanced: [
      ['ტრადიცია','Традиция'], ['მემკვიდრეობა','Наследие'], ['კულტურა','Культура'],
      ['გამოცდილების გაზიარება','Обмен опытом'], ['სიტყვა და საქმე','Слово и дело'],
      ['დროის განმავლობაში','Со временем'], ['ამასთანავე','Вместе с тем'],
      ['სხვა სიტყვებით','Другими словами']
    ]
  };
  const topics = [
    ['greetings','Знакомство и приветствия','Вежливые фразы на каждый день'],
    ['numbers','Числа и время','Счёт и календарь'],
    ['food','Еда и застолье','В ресторане и за столом'],
    ['city','Ориентирование в городе','Транспорт и направления'],
    ['verbs','Основные глаголы','Действия в повседневной жизни'],
    ['intermediate','Общение и работа','Планы, учёба и работа'],
    ['advanced','Культура и выражения','Связная речь и сложные понятия']
  ];
  for (const [cat, rows] of Object.entries(additions)) {
    rows.forEach(([geo, ru], i) => VOCABULARY_DATA.push({
      id: 'extra-' + cat + '-' + i, cat, geo, ru,
      trans: Array.from(geo, ch => ({
        ა:'а',ბ:'б',გ:'г',დ:'д',ე:'э',ვ:'в',ზ:'з',თ:'т',ი:'и',კ:'к’',ლ:'л',მ:'м',ნ:'н',ო:'о',
        პ:'п’',ჟ:'ж',რ:'р',ს:'с',ტ:'т’',უ:'у',ფ:'пх',ქ:'кх',ღ:'гх',ყ:'къ’',შ:'ш',ჩ:'ч',ც:'ц',
        ძ:'дз',წ:'ц’',ჭ:'ч’',ხ:'х',ჯ:'дж',ჰ:'х'
      })[ch] || ch).join(''), note: 'Дополнительная практика по теме.'
    }));
  }
  const lessons = topics.flatMap(([cat, title, extra]) => {
    const words = VOCABULARY_DATA.filter(w => w.cat === cat);
    return [
      { id: cat + '-base', title, words: words.filter(w => !w.id.startsWith('extra-')) },
      { id: cat + '-extra', title: extra, words: words.filter(w => w.id.startsWith('extra-')) }
    ];
  });
  let activeLesson = null;
  const learned = () => new Set(state.learnedIds || []);
  const letterKey = l => 'letter:' + l.char;
  const count = words => words.filter(w => learned().has(w.id)).length;
  const total = ALPHABET_DATA.length + VOCABULARY_DATA.length;
  const completed = () => ALPHABET_DATA.filter(l => learned().has(letterKey(l))).length + count(VOCABULARY_DATA);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const progressBar = (n, max) => '<div class="lp-track"><div style="width:' + (max ? Math.round(n / max * 100) : 0) + '%"></div></div>';
  const label = (n, max) => n === max ? 'Пройдено' : n ? 'В процессе' : 'Не начато';
  const style = document.createElement('style');
  style.textContent = `
    .lp-track{height:8px;background:#8883;border-radius:20px;overflow:hidden}
    .lp-track>div{height:100%;background:#32a078;border-radius:20px;transition:width .25s}
    .lp-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;opacity:.85}
    .lp-action{border:1px solid #a34a69;background:#852946;color:white;border-radius:12px;padding:8px 13px;font-weight:650;font-size:13px;cursor:pointer}
    .lp-action:focus-visible,#guest-study-tip button:focus-visible{outline:2px solid #42a982;outline-offset:3px}
    .lp-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    #lesson-context{margin:12px auto;max-width:48rem;padding:14px;border:1px solid #8791a655;border-radius:16px}
    #guest-study-tip{position:fixed;bottom:18px;right:18px;z-index:90;max-width:min(360px,calc(100vw - 32px));padding:16px;border:1px solid #687386;background:#242730;color:#f5f5f5;border-radius:16px;box-shadow:0 6px 24px #0005;font:14px/1.45 system-ui}
    #guest-study-tip button{cursor:pointer;border-radius:9px;padding:7px 10px;margin:6px 4px 0 0;border:1px solid #798399;color:white;background:#343947}
    #guest-study-tip button:first-of-type{background:#852946}
    #guest-study-tip[hidden],#lesson-context[hidden]{display:none}
  `;
  document.head.append(style);

  function updateContext() {
    const box = document.getElementById('lesson-context');
    if (!box) return;
    box.hidden = !activeLesson || !['cards','quiz'].includes(state.activeTab);
    if (!activeLesson) return;
    const n = count(activeLesson.words);
    box.innerHTML = '<strong>' + esc(activeLesson.title) + '</strong><div class="lp-meta"><span>Изучено ' + n + ' из ' + activeLesson.words.length +
      '</span><span>' + label(n, activeLesson.words.length) + '</span></div>' + progressBar(n, activeLesson.words.length) +
      '<div class="lp-row" style="margin-top:8px"><button class="lp-action" data-lp-action="practice">Проверить себя</button><button class="lp-action" data-lp-action="exit">Все уроки</button></div>';
  }
  window.renderRoadmap = function () {
    const container = document.getElementById('roadmap-stages-container');
    if (!container) return;
    const n = completed();
    const bar = document.getElementById('roadmap-main-bar');
    if (bar) { bar.style.width = Math.round(n / total * 100) + '%'; bar.parentElement.setAttribute('role','progressbar'); bar.parentElement.setAttribute('aria-valuenow', n); bar.parentElement.setAttribute('aria-valuemax', total); }
    const badge = document.getElementById('roadmap-current-badge');
    if (badge) badge.textContent = 'Прогресс ' + n + ' / ' + total;
    const cards = [{ id: 'alphabet', title: 'Грузинский алфавит', words: ALPHABET_DATA, alphabet: true }, ...lessons];
    container.innerHTML = cards.map((l, i) => {
      const max = l.words.length;
      const done = l.alphabet ? l.words.filter(x => learned().has(letterKey(x))).length : count(l.words);
      return '<article class="mac-surface bg-white p-5 rounded-3xl border border-black/[0.06] space-y-2">' +
        '<div class="lp-meta"><span>Урок ' + (i + 1) + '</span><span>' + label(done, max) + '</span></div>' +
        '<h3 class="text-base sm:text-lg font-bold text-stone-900">' + esc(l.title) + '</h3>' +
        '<div class="lp-meta"><span>' + (l.alphabet ? 'Буквы' : 'Карточки') + ': ' + done + ' / ' + max + '</span><span>' + Math.round(done / max * 100) + '%</span></div>' +
        progressBar(done, max) + '<button class="lp-action" data-lp-lesson="' + l.id + '">' + (done ? 'Продолжить' : 'Открыть урок') + ' →</button></article>';
    }).join('');
  };
  const originalDeck = window.reshuffleDeck;
  window.reshuffleDeck = function (showMsg) {
    if (!activeLesson || !activeLesson.words.length || state.activeCategory === 'repeat') return originalDeck(showMsg);
    let words = activeLesson.words.slice();
    if (document.getElementById('hide-learned-checkbox')?.checked) words = words.filter(w => !learned().has(w.id));
    currentDeck = words; currentCardIdx = 0; renderFlashcardDeck();
    if (showMsg) showToast('Карточки урока обновлены');
  };
  function markLetterButton() {
    const counter = document.getElementById('detail-counter');
    if (!counter || document.getElementById('lp-letter-mark')) return;
    const button = document.createElement('button');
    button.id = 'lp-letter-mark'; button.className = 'lp-action'; button.type = 'button';
    const refresh = () => {
      const l = ALPHABET_DATA[currentLetterIdx];
      button.textContent = learned().has(letterKey(l)) ? '✓ Буква изучена' : 'Отметить букву изученной';
    };
    button.onclick = () => {
      const key = letterKey(ALPHABET_DATA[currentLetterIdx]);
      if (!learned().has(key)) { state.learnedIds.push(key); saveState(); }
      refresh();
    };
    counter.parentElement.append(button);
    document.addEventListener('click', () => setTimeout(refresh, 0), true);
    refresh();
  }
  const originalSave = window.saveState;
  window.saveState = function () {
    originalSave();
    if (cloudUserId) tip.hidden = true;
    if (state.activeTab === 'roadmap') renderRoadmap();
    updateContext();
  };
  const context = document.createElement('aside');
  context.id = 'lesson-context'; context.hidden = true;
  const cards = document.getElementById('section-cards');
  const quiz = document.getElementById('section-quiz');
  if (cards) cards.prepend(context);
  const originalSwitch = window.switchTab;
  window.switchTab = function (tab) {
    if (context && (tab === 'cards' || tab === 'quiz')) (tab === 'cards' ? cards : quiz)?.prepend(context);
    originalSwitch(tab);
    updateContext();
    if (tab === 'roadmap') renderRoadmap();
  };
  document.addEventListener('click', event => {
    const btn = event.target.closest('button');
    if (!btn) return;
    if (['tab-btn-cards','tab-btn-quiz','tab-btn-roadmap'].includes(btn.id) ||
        btn.closest('#category-tabs') || (btn.getAttribute('onclick') || '').includes('startSmartPracticeLesson')) {
      activeLesson = null;
      updateContext();
    }
  }, true);
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const id = button.dataset.lpLesson;
    if (id === 'alphabet') { activeLesson = null; switchTab('alphabet'); markLetterButton(); }
    else if (id) {
      activeLesson = lessons.find(l => l.id === id);
      if (!activeLesson) return;
      state.activeCategory = activeLesson.words[0].cat;
      renderCategoryTabs(); switchTab('cards'); reshuffleDeck(false);
    } else if (button.dataset.lpAction === 'exit') {
      activeLesson = null; state.activeCategory = 'all'; switchTab('roadmap');
    } else if (button.dataset.lpAction === 'practice' && activeLesson) {
      switchTab('quiz'); setQuizMode('geo-to-ru');
    } else if (button.id === 'tab-btn-alphabet') markLetterButton();
    else if (button.id === 'tab-btn-cards' || button.id === 'tab-btn-quiz') { reshuffleDeck(false); updateContext(); }
  });
  // Quiz questions follow the selected lesson; other modes still use the full dictionary.
  window.getLessonQuizWords = () => activeLesson?.words?.length ? activeLesson.words : VOCABULARY_DATA;
  window.recordLessonAnswer = id => {
    if (activeLesson?.words.some(w => w.id === id) && !learned().has(id)) state.learnedIds.push(id);
  };

  const tip = document.createElement('aside');
  tip.id = 'guest-study-tip'; tip.hidden = true; tip.setAttribute('role','status');
  tip.innerHTML = '<strong>Сохраните прогресс в кабинете</strong><p>Создайте аккаунт, чтобы продолжить занятия на другом устройстве. Без входа прогресс хранится в этом браузере.</p><button type="button" data-guest-account>Создать кабинет</button><button type="button" data-guest-close>Позже</button>';
  document.body.append(tip);
  let shown = false;
  document.addEventListener('click', event => {
    const btn = event.target.closest('button');
    if (!btn) return;
    if (btn.hasAttribute('data-guest-close')) { tip.hidden = true; return; }
    if (btn.hasAttribute('data-guest-account')) {
      tip.hidden = true;
      document.getElementById('tutor-account-btn')?.click();
      document.getElementById('account-mode')?.click();
      return;
    }
    if (!shown && !cloudUserId && (btn.dataset.lpLesson || ['tab-btn-alphabet','tab-btn-cards','tab-btn-quiz'].includes(btn.id) ||
        (btn.getAttribute('onclick') || '').includes('startSmartPracticeLesson'))) {
      shown = true; tip.hidden = false;
    }
    if (cloudUserId) tip.hidden = true;
  });
  markLetterButton();
  renderRoadmap();
})();

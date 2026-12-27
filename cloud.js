// Supabase's publishable key is intended for browser use. RLS protects each row.
(() => {
  const projectUrl = 'https://dztekyogkzonnauejhta.supabase.co';
  const publishableKey = 'sb_publishable_rVQDlqoux1Ir7QRQj_sowg_Gtd9mRnN';
  const returnUrl = location.origin + location.pathname;
  const metaPrefix = 'georgian_tutor_cloud_meta_v1:';
  let client, user = null, meta = null, ready = false, applying = false;
  let timer, saving = false, serial = 0, conflict = false, recovery = false;
  let baseline = null, mode = 'login', activation = 0;

  const clone = value => JSON.parse(JSON.stringify(value));
  const fresh = () => clone(DEFAULT_TUTOR_STATE);
  const read = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  const metaKey = id => metaPrefix + id;
  const storeMeta = () => { if (user && meta) write(metaKey(user.id), meta); };
  function normalize(value) {
    const result = fresh();
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const key of [...Object.keys(result), 'lastSavedAt', 'activityHistory']) {
        if (Object.prototype.hasOwnProperty.call(value, key)) result[key] = value[key];
      }
    }
    for (const key of ['learnedIds', 'repeatIds', 'activityHistory']) {
      if (!Array.isArray(result[key])) result[key] = [];
    }
    result.activityHistory = result.activityHistory.slice(-200);
    for (const key of ['xp', 'dailyXp', 'hearts', 'streak', 'quizCorrect', 'quizWrong']) {
      if (!Number.isFinite(result[key]) || result[key] < 0) result[key] = fresh()[key];
    }
    if (!['dark', 'blue', 'light'].includes(result.theme)) result.theme = 'dark';
    if (!['wine', 'blue', 'green', 'amber'].includes(result.accent)) result.accent = 'wine';
    if (!['roadmap', 'alphabet', 'cards', 'quiz', 'keyboard'].includes(result.activeTab)) result.activeTab = 'roadmap';
    if (!['all', 'repeat', 'greetings', 'numbers', 'food', 'city', 'verbs', 'intermediate', 'advanced'].includes(result.activeCategory)) result.activeCategory = 'all';
    return result;
  }
  function snapshot() {
    return { xp: state.xp, learned: [...state.learnedIds], repeat: [...state.repeatIds],
      correct: state.quizCorrect, wrong: state.quizWrong };
  }
  window.resetTutorActivityBaseline = () => { baseline = snapshot(); };
  window.recordTutorActivity = () => {
    const next = snapshot();
    if (baseline && !applying) {
      const parts = [];
      if (next.xp > baseline.xp) parts.push('Получено ' + (next.xp - baseline.xp) + ' XP');
      const learned = next.learned.filter(id => !baseline.learned.includes(id)).length;
      const repeat = next.repeat.filter(id => !baseline.repeat.includes(id)).length;
      if (learned) parts.push('Изучено карточек: ' + learned);
      if (repeat) parts.push('Добавлено в повторение: ' + repeat);
      if (next.correct > baseline.correct) parts.push('Верных ответов: ' + (next.correct - baseline.correct));
      if (next.wrong > baseline.wrong) parts.push('Ошибок: ' + (next.wrong - baseline.wrong));
      if (parts.length) {
        if (!Array.isArray(state.activityHistory)) state.activityHistory = [];
        state.activityHistory.push({ at: new Date().toISOString(), text: parts.join(' · ') });
        state.activityHistory = state.activityHistory.slice(-200);
      }
    }
    baseline = next;
  };
  const style = document.createElement('style');
  style.textContent = `
    #tutor-account-btn{border:1px solid #8791a6;border-radius:12px;padding:7px 12px;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer}
    #tutor-account-dialog{color:#e8eaf0;background:#22242a;border:1px solid #535865;border-radius:20px;padding:22px;width:min(440px,calc(100% - 24px));max-height:85vh;overflow:auto;box-shadow:0 12px 50px #0006;font:15px system-ui}
    #tutor-account-dialog::backdrop{background:#0009}
    #tutor-account-dialog h2{font-size:22px;margin:0 0 12px;font-weight:700}
    #tutor-account-dialog input{display:block;width:100%;margin:7px 0 14px;padding:10px;border:1px solid #686d79;background:#17191e;color:#fff;border-radius:9px}
    #tutor-account-dialog button{background:#704055;color:white;border:1px solid #95627a;border-radius:9px;padding:8px 12px;margin:4px 4px 4px 0;cursor:pointer}
    #tutor-account-dialog button:disabled{opacity:.55;cursor:wait}
    #tutor-account-dialog p{margin:8px 0;line-height:1.45}
    #tutor-account-dialog .account-muted{color:#bcc4d3;font-size:13px}
    #tutor-account-dialog .account-message{min-height:1.4em;overflow-wrap:anywhere}
    #tutor-account-dialog ul{max-height:190px;overflow:auto;padding-left:20px;list-style:disc}
    @media(max-width:600px){#tutor-account-btn{padding:5px 8px;font-size:12px}}
  `;
  document.head.append(style);
  const accountButton = document.createElement('button');
  accountButton.id = 'tutor-account-btn';
  accountButton.type = 'button';
  accountButton.textContent = '👤 Войти';
  const anchor = document.querySelector('[title="Настройки и сброс прогресса"]') || document.getElementById('theme-toggle-btn');
  if (anchor) anchor.insertAdjacentElement('afterend', accountButton);
  else document.body.prepend(accountButton);
  const dialog = document.createElement('dialog');
  dialog.id = 'tutor-account-dialog';
  dialog.setAttribute('aria-labelledby', 'tutor-account-title');
  document.body.append(dialog);
  function message(text) {
    const el = dialog.querySelector('.account-message');
    if (el) el.textContent = text;
  }
  function status(text) {
    accountButton.textContent = user ? (conflict ? '⚠ Синхронизация' : '👤 Кабинет') : '👤 Войти';
    accountButton.title = text;
    const el = dialog.querySelector('#account-sync-status');
    if (el) el.textContent = text;
  }
  function renderDialog() {
    if (user && !recovery) {
      dialog.innerHTML = `<h2 id="tutor-account-title">Личный кабинет</h2>
        <p id="account-email"></p><p id="account-sync-status" class="account-muted"></p>
        <div id="account-conflict" hidden><p>На другом устройстве есть более новая версия. Выберите, какую сохранить.</p>
        <button type="button" id="account-cloud">Загрузить из облака</button>
        <button type="button" id="account-local">Сохранить эту версию</button></div>
        <button type="button" id="account-retry">Синхронизировать</button>
        <button type="button" id="account-logout">Выйти</button>
        <h3 style="margin-top:16px;font-weight:700">История занятий</h3><ul id="account-history"></ul>
        <p class="account-message" role="status"></p><button type="button" data-close>Закрыть</button>`;
      dialog.querySelector('#account-email').textContent = user.email || 'Ваш аккаунт';
      dialog.querySelector('#account-conflict').hidden = !conflict;
      const list = dialog.querySelector('#account-history');
      const history = (state.activityHistory || []).slice().reverse().slice(0, 30);
      if (!history.length) { const li = document.createElement('li'); li.textContent = 'Новые занятия появятся здесь.'; list.append(li); }
      for (const item of history) {
        const li = document.createElement('li');
        const date = new Date(item.at);
        li.textContent = (Number.isNaN(date.getTime()) ? '' : date.toLocaleString() + ' — ') + String(item.text || '');
        list.append(li);
      }
      dialog.querySelector('#account-retry').onclick = () => flush(true);
      dialog.querySelector('#account-logout').onclick = signOut;
      dialog.querySelector('#account-cloud').onclick = () => resolveConflict(false);
      dialog.querySelector('#account-local').onclick = () => resolveConflict(true);
      status(conflict ? 'Конфликт версий требует выбора.' : meta?.pending ? 'Есть несохранённые изменения.' : 'Синхронизировано с облаком.');
    } else {
      const reset = mode === 'newpass', forgot = mode === 'forgot', signup = mode === 'signup';
      dialog.innerHTML = `<h2 id="tutor-account-title">${reset ? 'Новый пароль' : forgot ? 'Восстановление пароля' : signup ? 'Регистрация' : 'Вход в кабинет'}</h2>
        <form id="account-form">
        ${reset ? '' : '<label>Email<input name="email" type="email" autocomplete="email" required></label>'}
        ${forgot ? '' : `<label>Пароль<input name="password" type="password" autocomplete="${signup || reset ? 'new-password' : 'current-password'}" minlength="8" required></label>`}
        <button type="submit">${reset ? 'Сохранить пароль' : forgot ? 'Отправить письмо' : signup ? 'Создать аккаунт' : 'Войти'}</button>
        </form>
        ${reset ? '' : `<button type="button" id="account-mode">${signup || forgot ? 'Ко входу' : 'Регистрация'}</button>`}
        ${!reset && !signup && !forgot ? '<button type="button" id="account-forgot">Забыли пароль?</button>' : ''}
        <p class="account-message" role="status"></p><button type="button" data-close>Закрыть</button>`;
      dialog.querySelector('#account-form').onsubmit = submit;
      const modeBtn = dialog.querySelector('#account-mode');
      if (modeBtn) modeBtn.onclick = () => { mode = signup || forgot ? 'login' : 'signup'; renderDialog(); };
      const forgotBtn = dialog.querySelector('#account-forgot');
      if (forgotBtn) forgotBtn.onclick = () => { mode = 'forgot'; renderDialog(); };
    }
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
  }
  accountButton.onclick = () => {
    if (!client) { renderDialog(); message('Сервис входа загружается. Проверьте подключение к интернету.'); }
    else { if (!recovery) mode = 'login'; renderDialog(); }
    if (!dialog.open) dialog.showModal();
  };
  async function submit(event) {
    event.preventDefault();
    if (!client) { message('Сервис входа недоступен. Попробуйте позже.'); return; }
    const form = event.currentTarget, data = new FormData(form);
    const email = String(data.get('email') || '').trim(), password = String(data.get('password') || '');
    const button = form.querySelector('button[type=submit]');
    button.disabled = true;
    try {
      let result;
      if (mode === 'newpass') result = await client.auth.updateUser({ password });
      else if (mode === 'forgot') result = await client.auth.resetPasswordForEmail(email, { redirectTo: returnUrl });
      else if (mode === 'signup') result = await client.auth.signUp({ email, password, options: { emailRedirectTo: returnUrl } });
      else result = await client.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (mode === 'newpass') { recovery = false; mode = 'login'; dialog.close(); if (user) renderDialog(); }
      else if (mode === 'forgot') message('Если аккаунт существует, письмо для восстановления отправлено.');
      else if (mode === 'signup' && !result.data.session) message('Проверьте почту и подтвердите регистрацию.');
      else { form.reset(); dialog.close(); }
    } catch (error) {
      const m = String(error.message || '');
      message(/invalid login/i.test(m) ? 'Неверный email или пароль.' :
        /already registered/i.test(m) ? 'Этот email уже зарегистрирован.' :
        /rate|too many/i.test(m) ? 'Слишком много попыток. Попробуйте позже.' :
        'Не удалось выполнить запрос. Проверьте данные и соединение.');
    } finally { button.disabled = false; }
  }
  function repaint(value) {
    applying = true;
    state = normalize(value);
    window.resetTutorActivityBaseline();
    try {
      applyThemeAndAccent(); updateHeaderStats(); selectLetter(0, false);
      generateMiniQuiz(); renderRoadmap(); renderCategoryTabs(); reshuffleDeck(false);
      switchTab(state.activeTab); renderVirtualKeyboard();
    } finally { applying = false; }
  }
  async function fetchRow(id) {
    const { data, error } = await client.from('tutor_progress').select('state,revision,updated_at').eq('user_id', id).maybeSingle();
    if (error) throw error;
    return data;
  }
  async function activate(nextUser) {
    if (user?.id === nextUser.id && ready) return;
    const ticket = ++activation;
    ready = false;
    try {
      const row = await fetchRow(nextUser.id);
      if (ticket !== activation) return;
      const cachedMeta = read(metaKey(nextUser.id));
      const cached = read(STORAGE_KEY + ':' + nextUser.id);
      const guest = read(STORAGE_KEY);
      user = nextUser; cloudUserId = nextUser.id;
      meta = cachedMeta || { revision: row?.revision ?? null, pending: false };
      conflict = false;
      let value;
      if (meta.pending && cached) {
        value = cached;
        conflict = (row?.revision ?? null) !== (meta.revision ?? null);
      } else if (row) {
        value = row.state; meta = { revision: row.revision, pending: false };
      } else {
        const hasGuest = guest && (guest.xp > 0 || guest.learnedIds?.length || guest.repeatIds?.length || guest.quizCorrect || guest.quizWrong);
        value = hasGuest && confirm('Перенести прогресс из этого браузера в ваш аккаунт?') ? guest : fresh();
        meta = { revision: null, pending: true };
      }
      ready = true; storeMeta(); repaint(value);
      if (conflict) { status('Конфликт версий. Откройте кабинет.'); renderDialog(); if (!dialog.open) dialog.showModal(); }
      else if (meta.pending) { window.queueCloudSave(); }
      else status('Синхронизировано с облаком.');
      if (recovery) { mode = 'newpass'; renderDialog(); if (!dialog.open) dialog.showModal(); }
      else if (dialog.open) renderDialog();
    } catch {
      status('Не удалось загрузить прогресс. Проверьте соединение и повторите вход.');
      message('Не удалось загрузить облачный прогресс. Локальные данные сохранены.');
    }
  }
  function guestMode() {
    if (user && meta && !meta.pending) {
      try {
        localStorage.removeItem(STORAGE_KEY + ':' + user.id);
        localStorage.removeItem(metaKey(user.id));
      } catch {}
    }
    ++activation; clearTimeout(timer);
    user = null; meta = null; ready = false; conflict = false; cloudUserId = null;
    applying = true;
    const guest = read(STORAGE_KEY);
    repaint(guest || fresh());
    applying = false; status('Гостевой режим. Прогресс хранится в браузере.');
    if (dialog.open && !recovery) { mode = 'login'; renderDialog(); }
  }
  window.queueCloudSave = () => {
    if (applying || !ready || !user || !meta) return;
    meta.pending = true; ++serial; storeMeta();
    if (conflict) return;
    status('Сохранено в браузере. Ожидается синхронизация.');
    clearTimeout(timer); timer = setTimeout(() => flush(false), 800);
  };
  async function flush(retry) {
    if (!ready || !user || !meta || conflict || saving || !meta.pending) {
      if (retry && user && !meta?.pending) message('Изменений для отправки нет.');
      return;
    }
    const id = user.id, stamp = serial, payload = clone(state), revision = meta.revision;
    saving = true;
    try {
      let result;
      if (revision == null) {
        result = await client.from('tutor_progress').insert({ user_id: id, state: payload }).select('revision').single();
      } else {
        result = await client.from('tutor_progress').update({ state: payload }).eq('user_id', id).eq('revision', revision).select('revision').maybeSingle();
      }
      if (user?.id !== id) return;
      if (result.error) {
        if (result.error.code === '23505') { conflict = true; }
        else throw result.error;
      } else if (!result.data) conflict = true;
      else {
        meta.revision = result.data.revision;
        meta.pending = serial !== stamp;
        storeMeta();
        status(meta.pending ? 'Ожидается синхронизация.' : 'Синхронизировано с облаком.');
        if (retry) message('Прогресс синхронизирован.');
      }
      if (conflict) { status('Конфликт версий. Откройте кабинет.'); renderDialog(); if (!dialog.open) dialog.showModal(); }
    } catch {
      status('Нет синхронизации. Прогресс сохранён в браузере.');
      if (retry) message('Не удалось отправить прогресс. Попробуйте позже.');
    } finally {
      saving = false;
      if (user?.id === id && meta?.pending && !conflict && serial !== stamp) {
        clearTimeout(timer); timer = setTimeout(() => flush(false), 800);
      }
    }
  }
  async function resolveConflict(keepLocal) {
    if (!user || !conflict) return;
    if (!confirm(keepLocal ? 'Заменить облачную версию текущей?' : 'Заменить текущую версию облачной?')) return;
    try {
      const row = await fetchRow(user.id);
      if (keepLocal) {
        meta.revision = row?.revision ?? null; meta.pending = true; conflict = false; storeMeta();
        await flush(true);
      } else {
        if (!row) throw new Error('No cloud row');
        meta = { revision: row.revision, pending: false }; conflict = false; storeMeta(); repaint(row.state);
      }
      renderDialog();
    } catch { message('Не удалось разрешить конфликт. Проверьте соединение.'); }
  }
  async function signOut() {
    if (meta?.pending) {
      await flush(false);
      if (meta?.pending && !confirm('Есть изменения, сохранённые только на этом устройстве. Всё равно выйти?')) return;
    }
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) { message('Не удалось выйти. Попробуйте снова.'); return; }
    dialog.close();
  }
  async function start() {
    try {
      if (!window.supabase?.createClient) throw new Error('SDK unavailable');
      client = window.supabase.createClient(projectUrl, publishableKey);
      client.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') { recovery = true; mode = 'newpass'; }
        if (event === 'SIGNED_OUT') { setTimeout(guestMode, 0); return; }
        if (session?.user && ['INITIAL_SESSION', 'SIGNED_IN', 'PASSWORD_RECOVERY'].includes(event)) {
          setTimeout(() => {
            if (event === 'PASSWORD_RECOVERY' && user?.id === session.user.id && ready) {
              mode = 'newpass'; renderDialog(); if (!dialog.open) dialog.showModal();
            } else activate(session.user);
          }, 0);
        }
      });
      status('Войдите, чтобы синхронизировать прогресс.');
    } catch { status('Вход недоступен. Прогресс сохраняется в браузере.'); }
  }
  window.addEventListener('online', () => { if (user && ready) flush(false); });
  window.addEventListener('beforeunload', event => {
    if (meta?.pending) { event.preventDefault(); event.returnValue = ''; }
  });
  const sdk = document.createElement('script');
  sdk.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.8';
  sdk.onload = () => {
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
  };
  sdk.onerror = () => status('Вход недоступен. Прогресс сохраняется в браузере.');
  document.head.append(sdk);
})();

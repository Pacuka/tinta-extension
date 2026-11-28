// Üzenetek (eugyintezes.e-kreta.hu/uzenetek), Tinta-felülettel: mappák, olvasó panel,
// műveletek (olvasott/olvasatlan, Kukába, visszaállítás) és új üzenet / válasz.
// Írás a KRÉTA-ba: a felhasználó döntése alapján (2026-11-28). Törlés és küldés előtt
// mindig rákérdezünk; a küldést csak akkor kínáljuk, ha az iskola engedi.
(function () {
  const T = globalThis.TintaExt;
  const BASE = '/api/v1/kommunikacio/postaladaelemek/';
  const HEADERS = { Accept: 'application/json', 'x-csrf': '1', 'x-uzenet-json-formatum': 'CamelCase' };
  const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const get = (path) => T.getKretaJson({ origin: location.origin, path, headers: HEADERS, cacheBust: false });
  const post = (path, body) => T.postKreta({ origin: location.origin, path, body, headers: { 'x-csrf': '1' } });

  const FOLDERS = [
    { id: 'beerkezett', label: 'Beérkezett' },
    { id: 'elkuldott', label: 'Elküldött' },
    { id: 'torolt', label: 'Törölt' },
  ];

  function when(m) {
    if (!m.date) return '';
    const today = T.isoDate(new Date());
    if (m.date === today) return m.time;
    return m.date.slice(0, 4) === today.slice(0, 4) ? T.shortDate(m.date) : `${m.date.slice(0, 4)}. ${T.shortDate(m.date)}`;
  }

  /** A feladó neve az e-Ügyintézés fejlécéből (a KRÉTA így várja a küldésnél). */
  function userName() {
    const re = /^[A-ZÁÉÍÓÖŐÚÜŰ][\p{L}.'-]+(?: [\p{L}.'-]+)+$/u;
    const el = [...document.querySelectorAll('.layout-topbar *')].find((e) => e.children.length === 0 && re.test(e.textContent.trim()));
    return el ? el.textContent.trim() : '';
  }

  // ---- Kis megerősítő / üzenő ablak (natív <dialog>) ----
  function ask({ title, text, ok = 'Rendben', cancel = 'Mégse', danger = false }) {
    return new Promise((resolve) => {
      const d = T.el('dialog', 'tinta-dialog tinta-confirm');
      d.setAttribute('aria-labelledby', 'tinta-confirm-title');
      const body = T.el('div', 'tinta-dialog-body');
      const h = T.el('h2', 'tinta-dialog-title', title);
      h.id = 'tinta-confirm-title';
      body.append(h);
      if (text) body.append(T.el('p', 'tinta-confirm-text', text));
      const row = T.el('div', 'tinta-confirm-actions');
      if (cancel) {
        const c = T.el('button', 'tinta-pill', cancel);
        c.type = 'button';
        c.addEventListener('click', () => d.close('cancel'));
        row.append(c);
      }
      const o = T.el('button', 'tinta-pill tinta-btn-primary' + (danger ? ' is-danger' : ''), ok);
      o.type = 'button';
      o.addEventListener('click', () => d.close('ok'));
      row.append(o);
      body.append(row);
      d.append(body);
      d.addEventListener('close', () => { resolve(d.returnValue === 'ok'); d.remove(); }, { once: true });
      (document.getElementById('tinta-app') || document.body).append(d);
      d.showModal();
      o.focus();
    });
  }
  const notice = (title, text) => ask({ title, text, ok: 'Rendben', cancel: '' });

  // ---- Új üzenet / válasz ----
  let recipientsCache = null;
  async function loadRecipients() {
    if (recipientsCache) return recipientsCache;
    const allowed = T.allowedRecipientCodes(await get('/api/v1/kommunikacio/cimezhetotipusok'));
    if (!allowed.length) return (recipientsCache = { allowed: false, list: [] });
    const [types, teachers, directorate] = await Promise.all([
      get('/api/v1/adatszotarak/cimzetttipusok'),
      allowed.includes('TANAR') ? get('/api/v1/kreta/alkalmazottak/tanar') : null,
      allowed.includes('IGAZGATOSAG') ? get('/api/v1/kreta/alkalmazottak/igazgatosag') : null,
    ]);
    const list = T.buildRecipients(types, allowed, teachers, directorate);
    return (recipientsCache = { allowed: list.length > 0, list });
  }

  async function compose({ to = '', subject = '', quote = '' } = {}, onSent) {
    const r = await loadRecipients();
    if (!r.allowed) {
      await notice('Nem küldhetsz üzenetet', 'Az iskolád nem engedi, hogy diákként üzenetet küldj a KRÉTA-ban. Ezt az iskola KRÉTA-adminisztrátora tudja megváltoztatni.');
      return;
    }
    const d = T.el('dialog', 'tinta-dialog tinta-compose');
    d.setAttribute('aria-labelledby', 'tinta-compose-title');
    const head = T.el('header', 'tinta-dialog-head');
    const titles = T.el('div', 'tinta-dialog-titles');
    const h = T.el('h2', 'tinta-dialog-title', to ? 'Válasz' : 'Új üzenet');
    h.id = 'tinta-compose-title';
    titles.append(h);
    const x = T.el('button', 'tinta-dialog-close', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'Bezárás');
    x.addEventListener('click', () => d.close());
    head.append(titles, x);

    const form = T.el('form', 'tinta-dialog-body tinta-compose-form');
    form.noValidate = true;
    const field = (label, control) => { const l = T.el('label', 'tinta-field'); l.append(T.el('span', 'tinta-field-label', label), control); return l; };
    const toInput = T.el('input', 'tinta-input');
    toInput.setAttribute('list', 'tinta-recipients');
    toInput.autocomplete = 'off';
    toInput.placeholder = 'Kezdd el gépelni a nevet…';
    toInput.value = to ? (r.list.find((p) => p.label.startsWith(to)) || {}).label || '' : '';
    const dl = T.el('datalist');
    dl.id = 'tinta-recipients';
    for (const p of r.list) { const o = T.el('option'); o.value = p.label; dl.append(o); }
    const subj = T.el('input', 'tinta-input');
    subj.value = subject;
    subj.maxLength = 200;
    const text = T.el('textarea', 'tinta-input tinta-textarea');
    text.rows = 8;
    text.value = quote ? `\n\n— Eredeti üzenet —\n${quote}` : '';
    const err = T.el('p', 'tinta-form-error');
    err.setAttribute('role', 'alert');
    const actions = T.el('div', 'tinta-confirm-actions');
    const cancel = T.el('button', 'tinta-pill', 'Mégse');
    cancel.type = 'button';
    cancel.addEventListener('click', () => d.close());
    const send = T.el('button', 'tinta-pill tinta-btn-primary', 'Küldés');
    send.type = 'submit';
    actions.append(cancel, send);
    form.append(field('Címzett', toInput), dl, field('Tárgy', subj), field('Üzenet', text), err, actions);
    [toInput, text].forEach((el) => el.addEventListener('input', () => { err.textContent = ''; }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.textContent = '';
      const rec = r.list.find((p) => p.label === toInput.value.trim());
      if (!rec) { err.textContent = 'Válassz címzettet a listából.'; toInput.focus(); return; }
      if (!text.value.trim()) { err.textContent = 'Írj valamit az üzenetbe.'; text.focus(); return; }
      d.close();
      const okToSend = await ask({ title: 'Elküldöd az üzenetet?', text: `Címzett: ${rec.label}\nTárgy: ${subj.value.trim() || 'Nincs tárgy'}`, ok: 'Küldés' });
      if (!okToSend) { d.showModal(); return; }
      send.disabled = true;
      const res = await post('/api/v1/kommunikacio/uzenetek', T.buildSendBody({ recipients: [rec], subject: subj.value, text: text.value, senderName: userName() }));
      send.disabled = false;
      if (res.ok) { d.remove(); await notice('Elküldve', 'Az üzenetedet elküldtük.'); if (onSent) onSent(); }
      else if (/UzenetKuldesEngedelyRule/.test(res.text)) await notice('Nem küldhetsz üzenetet', 'Az iskolád nem engedi az üzenetküldést ennek a címzettnek.');
      else { await notice('Nem sikerült elküldeni', 'Próbáld újra később. A szöveged megmaradt.'); d.showModal(); }
    });
    d.append(head, form);
    (document.getElementById('tinta-app') || document.body).append(d);
    d.showModal();
    (to ? text : toInput).focus();
  }

  // ---- Lista és olvasó ----
  async function openMessage(reader, m, row, state) {
    reader.replaceChildren(T.el('p', 'tinta-empty', 'Betöltés…'));
    const data = T.parseMessage(await get(BASE + encodeURIComponent(m.id)));
    if (!data) {
      reader.replaceChildren(T.el('p', 'tinta-empty', 'Nem sikerült megnyitni az üzenetet.'));
      return;
    }
    if (!m.read && state.folder === 'beerkezett') {
      const res = await post(BASE + 'olvasott', T.markReadBody([m.id], true));
      if (res.ok) { m.read = true; row.classList.remove('is-unread'); state.updateCounts(); }
    }
    reader.replaceChildren();
    const bar = T.el('div', 'tinta-msg-actions');
    const btn = (label, icon, fn, cls = '') => {
      const b = T.el('button', 'tinta-pill ' + cls, label);
      b.type = 'button';
      if (icon) b.prepend(T.icon(icon, 16));
      b.addEventListener('click', fn);
      bar.append(b);
      return b;
    };
    if (state.folder === 'beerkezett') {
      btn('Válasz', 'messages', () => compose({ to: data.sender.replace(/\s*\(.*\)$/, ''), subject: `Re: ${data.subject}`, quote: data.text }, state.refresh));
      btn(m.read ? 'Olvasatlannak jelöl' : 'Olvasottnak jelöl', null, async () => {
        const res = await post(BASE + 'olvasott', T.markReadBody([m.id], !m.read));
        if (!res.ok) { notice('Nem sikerült', 'Próbáld újra később.'); return; }
        m.read = !m.read;
        row.classList.toggle('is-unread', !m.read);
        state.updateCounts();
        openMessage(reader, m, row, state);
      });
    }
    if (state.folder === 'torolt') {
      btn('Visszaállítás', 'swap', async () => {
        const res = await post(BASE + 'kuka', T.trashBody([m.id], false));
        if (!res.ok) { notice('Nem sikerült', 'Próbáld újra később.'); return; }
        state.refresh();
      });
    } else if (state.folder === 'beerkezett') {
      btn('Kukába', null, async () => {
        if (!(await ask({ title: 'Kukába teszed az üzenetet?', text: `„${data.subject}”\nA Törölt mappából később visszaállíthatod.`, ok: 'Kukába', danger: true }))) return;
        const res = await post(BASE + 'kuka', T.trashBody([m.id], true));
        if (!res.ok) { notice('Nem sikerült', 'Próbáld újra később.'); return; }
        state.refresh();
      }, 'is-danger-soft');
    }
    reader.append(bar, T.el('h2', 'tinta-msg-title', data.subject));
    const meta = T.el('p', 'tinta-msg-meta');
    meta.append(T.el('strong', '', data.sender), ` · ${data.date ? T.longDate(fromIso(data.date)) : ''} ${data.time}`);
    reader.append(meta, T.el('div', 'tinta-msg-text', data.text || '(üres üzenet)'));
    if (data.attachments.length) renderAttachments(reader, data.attachments);
  }

  // Csatolmányok: a képek előnézetként megjelennek, és mindegyik letölthető (csak olvasás).
  async function loadAttachment(a) {
    const path = T.attachmentPath(a.id);
    if (!path) return null;
    try {
      // Firefoxban az oldal saját fetch-ét használjuk (content.fetch): a KRÉTA átirányít a
      // files.e-kreta.hu-ra, és a bővítmény saját kérését ott a CORS megállítja. A fájlszerver
      // 'Access-Control-Allow-Origin: *'-ot ad, ezért oda sütit nem küldhetünk (same-origin).
      const pageFetch = (typeof content !== 'undefined' && content.fetch) ? content.fetch.bind(content) : fetch;
      const res = await pageFetch(new URL(path, location.origin).href, { credentials: 'same-origin', headers: { 'x-csrf': '1' } });
      if (!res.ok) return null;
      return new Blob([await res.arrayBuffer()], { type: T.attachmentMime(a.name) });
    } catch (_) {
      return null;
    }
  }

  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function renderAttachments(reader, attachments) {
    const att = T.el('div', 'tinta-msg-att');
    att.append(T.el('span', 'tinta-stat-label', 'Csatolmányok:'));
    const previews = T.el('div', 'tinta-msg-previews');
    const cache = new Map();
    const once = (a) => { if (!cache.has(a.id)) cache.set(a.id, loadAttachment(a)); return cache.get(a.id); };
    for (const a of attachments) {
      const b = T.el('button', 'tinta-tag tinta-att-btn', a.name);
      b.type = 'button';
      b.title = 'Letöltés';
      b.prepend(T.icon('download', 14));
      if (!T.attachmentPath(a.id)) b.disabled = true;
      b.addEventListener('click', async () => {
        b.disabled = true;
        const blob = await once(a);
        b.disabled = false;
        if (blob) saveBlob(blob, a.name);
        else notice('Nem sikerült letölteni', 'Próbáld újra később, vagy nyisd meg az eredeti KRÉTA-ban.');
      });
      att.append(b);
      if (T.isImageAttachment(a.name) && T.attachmentPath(a.id)) {
        once(a).then((blob) => {
          if (!blob || !reader.isConnected) return;
          const img = T.el('img', 'tinta-msg-img');
          img.alt = a.name;
          img.title = a.name;
          // Az e-Ügyintézés CSP-je csak 'self' és data: képet enged, blob:-ot nem.
          const fr = new FileReader();
          fr.onload = () => { img.src = fr.result; previews.append(img); };
          fr.readAsDataURL(blob);
        });
      }
    }
    reader.append(att, previews);
  }

  function renderList(list, reader, items, state) {
    list.replaceChildren();
    if (!items.length) { list.append(T.el('p', 'tinta-empty', 'Nincs üzenet.')); return; }
    for (const m of items) {
      const row = T.el('button', 'tinta-msg-row' + (m.read || state.folder !== 'beerkezett' ? '' : ' is-unread'));
      row.type = 'button';
      const top = T.el('div', 'tinta-msg-row-top');
      top.append(T.el('span', 'tinta-msg-sender', m.sender), T.el('span', 'tinta-msg-date', when(m)));
      row.append(top, T.el('div', 'tinta-msg-subject', (m.hasAttachment ? '📎 ' : '') + m.subject));
      row.addEventListener('click', () => {
        list.querySelectorAll('.is-selected').forEach((x) => x.classList.remove('is-selected'));
        row.classList.add('is-selected');
        openMessage(reader, m, row, state);
      });
      list.append(row);
    }
  }

  // Első megnyitáskor az e-Ügyintézés még a háttérben léptet be (SSO), ezért újrapróbálunk.
  async function loadFolder(folder, tries = 1) {
    for (let i = 0; i < tries; i++) {
      const list = T.parseMessageList(await get(BASE + folder));
      if (list) return list;
      if (i < tries - 1) await new Promise((r) => setTimeout(r, 1500));
    }
    return null;
  }

  async function main() {
    const first = await loadFolder('beerkezett', 12); // friss belépés után Firefoxban 10 mp-nél is tovább tarthat
    if (!first) return T.releasePending();

    T.startShell({
      page: 'messages',
      title: 'Üzenetek',
      render(content) {
        const state = { folder: 'beerkezett', items: first, filter: 'all' };
        const bar = T.el('div', 'tinta-toolbar');
        const folderPills = FOLDERS.map((f) => {
          const b = T.el('button', 'tinta-pill' + (f.id === 'beerkezett' ? ' is-on' : ''), f.label);
          b.type = 'button';
          b.addEventListener('click', () => switchFolder(f.id));
          return b;
        });
        const unreadPill = T.el('button', 'tinta-pill', 'Olvasatlan');
        unreadPill.type = 'button';
        unreadPill.addEventListener('click', () => {
          state.filter = state.filter === 'unread' ? 'all' : 'unread';
          unreadPill.classList.toggle('is-on', state.filter === 'unread');
          draw();
        });
        const search = T.el('input', 'tinta-search');
        search.type = 'search';
        search.placeholder = 'Keresés feladóra vagy tárgyra…';
        search.setAttribute('aria-label', 'Keresés az üzenetek között');
        const newBtn = T.el('button', 'tinta-pill tinta-btn-primary', 'Új üzenet');
        newBtn.type = 'button';
        newBtn.prepend(T.icon('messages', 16));
        newBtn.addEventListener('click', () => compose({}, () => switchFolder('elkuldott')));
        bar.append(...folderPills, unreadPill, search, newBtn);

        const layout = T.el('div', 'tinta-msg-layout');
        const list = T.el('div', 'tinta-card tinta-msg-list');
        const reader = T.el('article', 'tinta-card tinta-msg-reader');
        const resetReader = () => reader.replaceChildren(T.el('p', 'tinta-empty', 'Válassz egy üzenetet a listából.'));
        resetReader();
        layout.append(list, reader);
        content.append(bar, layout);

        state.updateCounts = () => {
          const n = state.folder === 'beerkezett' ? state.items.filter((m) => !m.read).length : 0;
          unreadPill.textContent = n ? `Olvasatlan (${n})` : 'Olvasatlan';
          unreadPill.hidden = state.folder !== 'beerkezett';
        };
        const draw = () => {
          const q = search.value.trim().toLowerCase();
          renderList(list, reader, state.items.filter((m) => (state.filter === 'all' || !m.read)
            && (!q || (m.sender + ' ' + m.subject).toLowerCase().includes(q))), state);
          state.updateCounts();
        };
        async function switchFolder(id) {
          state.folder = id;
          state.filter = 'all';
          unreadPill.classList.remove('is-on');
          folderPills.forEach((p, i) => p.classList.toggle('is-on', FOLDERS[i].id === id));
          list.replaceChildren(T.el('p', 'tinta-empty', 'Betöltés…'));
          resetReader();
          state.items = (await loadFolder(id, 2)) || [];
          draw();
        }
        state.refresh = () => switchFolder(state.folder);
        search.addEventListener('input', draw);
        draw();
        return true;
      },
    });
  }

  // Friss belépés után az e-Ügyintézés a főoldalon tölt be, és csak utána vált át
  // (újratöltés nélkül) az /uzenetek címre; ezért minden e-Ügyintézés-oldalon itt vagyunk,
  // és akkor indulunk, amikor a cím az Üzenetek lesz (élő próba, Firefox, 2026-11-28).
  const onMessages = () => /^\/uzenetek/i.test(location.pathname);
  let started = false;
  const start = () => {
    if (started || !onMessages()) return;
    started = true;
    main().catch(() => T.releasePending());
  };
  start();
  if (!started) {
    const timer = setInterval(() => { start(); if (started) clearInterval(timer); }, 500);
  }
})();

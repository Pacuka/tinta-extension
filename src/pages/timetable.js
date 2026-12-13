// Órarend (Orarend/InformaciokOrarend), Tinta-felülettel: heti nézet napokra bontva.
(function () {
  const T = globalThis.TintaExt;
  const PATH = '/api/CalendarApi/GetTanuloOrarend';
  const DAY_NAMES = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];

  const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  async function loadWeek(range) {
    const json = await T.getKretaJson({
      origin: location.origin,
      path: PATH,
      params: {
        tanarId: -1, osztalyCsoportId: -1, tanuloId: -1, teremId: -1,
        kellCsengetesiRendMegjelenites: false, csakOrarendiOra: false,
        kellTanoranKivuliFoglalkozasok: false, kellTevekenysegek: false,
        kellTanevRendje: true, szuresTanevRendjeAlapjan: false, kellOraTemaTooltip: 'True',
        start: range.start, end: range.end,
      },
    });
    return Array.isArray(json) ? T.parseTimetable(json) : null;
  }

  function tag(text, cls = '') { return T.el('span', 'tinta-tag ' + cls, text); }
  const fromIsoDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

  // A bejelentett dolgozatok listája (egyszer töltjük le, lenyitáskor).
  let testsPromise = null;
  function loadTests() {
    testsPromise = testsPromise || T.getKretaJson({
      origin: location.origin,
      path: '/api/TanuloBejelentettSzamonkeresekApi/GetBejelentettSzamonkeresekGrid',
      params: { sort: 'SzamonkeresDatuma-asc~Oraszam-asc', page: 1, pageSize: 1000, group: '', filter: '', data: JSON.stringify({ RegiSzamonkeresekElrejtese: false }) },
    }).then((j) => (j && Array.isArray(j.Data) ? j.Data : []));
    return testsPromise;
  }

  // A mulasztások (a "Mulasztás" sorhoz), szintén egyszer, lenyitáskor.
  let absencesPromise = null;
  function loadAbsences() {
    absencesPromise = absencesPromise || T.getKretaJson({
      origin: location.origin,
      path: '/api/HianyzasokApi/GetHianyzasGrid',
      params: { sort: 'MulasztasDatum-desc', page: 1, pageSize: 500, group: '', filter: '', data: '{}' },
    }).then((j) => T.parseAbsences(j) || null);
    return absencesPromise;
  }

  /** Az óra házi feladata a KRÉTA saját órarendi füléből (HTML, csak szövegként olvassuk). */
  async function loadHomework(l) {
    const html = await T.getKretaJson({
      origin: location.origin,
      path: '/Orarend/InformaciokOrarend/GetHaziFeladat_Tab',
      params: { Id: l.id, EventType: 2, Date: T.kretaTabDate(l.date) },
      asText: true,
    });
    if (!html) return null;
    const doc = new DOMParser().parseFromString(html, 'text/html'); // inert: szkript nem fut
    const body = doc.querySelector('.panel-body');
    if (!body) return null;
    const foot = T.textOf(doc.querySelector('.panel-footer')).replace(/^Határidő:\s*/i, '');
    const files = [...doc.querySelectorAll('button[id^="csatolmany"]')].map((b) => T.textOf(b)).filter(Boolean);
    return { text: T.textOf(body), due: foot, files };
  }

  function infoRow(dl, label, value) {
    if (!value) return;
    const row = T.el('div', 'tinta-info-row');
    row.append(T.el('dt', '', label), T.el('dd', '', value));
    dl.append(row);
  }

  async function fillDetails(box, l, index) {
    const dl = T.el('dl', 'tinta-info');
    const room = /^\d+$/.test(l.room) ? `${l.room}. terem` : l.room;
    infoRow(dl, 'Óraszám', `${index}. óra`);
    infoRow(dl, l.substituted ? 'Helyettesítő tanár' : 'Tanár', l.teacher);
    infoRow(dl, 'Terem', room);
    infoRow(dl, 'Csoport', l.group && l.group !== l.subject ? l.group : '');
    infoRow(dl, 'Óra témája', l.topic);
    if (l.cancelled) infoRow(dl, 'Állapot', 'Az óra elmarad.');
    box.replaceChildren(dl);

    const extra = [];
    // Számonkérés: a sorrend a KRÉTA saját ablakáé (mód, téma).
    if (l.hasTest) {
      const testRow = T.el('div', 'tinta-info-row');
      testRow.append(T.el('dt', '', 'Számonkérés'), T.el('dd', '', 'Betöltés…'));
      dl.append(testRow);
      extra.push(loadTests().then((tests) => {
        const t = T.findTest(tests, l, index);
        testRow.lastChild.textContent = t ? [t.mode, t.name].filter(Boolean).join(' · ') || 'Bejelentett számonkérés' : 'Bejelentett számonkérés (részletek az eredeti KRÉTA-ban)';
      }));
    }
    if (l.date <= T.isoDate(new Date())) {
      const absRow = T.el('div', 'tinta-info-row');
      absRow.append(T.el('dt', '', 'Mulasztás'), T.el('dd', '', '…'));
      dl.append(absRow);
      extra.push(loadAbsences().then((abs) => {
        absRow.lastChild.textContent = abs ? T.absenceText(abs, l.date, index) : 'nem sikerült betölteni';
      }));
    }
    if (l.hasHomework && l.id) {
      const hw = T.el('div', 'tinta-info-hw');
      hw.append(T.el('span', 'tinta-info-label', 'Házi feladat'), T.el('p', 'tinta-empty', 'Betöltés…'));
      box.append(hw);
      extra.push(loadHomework(l).then((h) => {
        hw.lastChild.remove();
        if (!h) { hw.append(T.el('p', 'tinta-empty', 'Nem sikerült betölteni. Nézd meg a Házi feladatoknál.')); return; }
        hw.append(T.el('p', 'tinta-info-text', h.text || '(üres)'));
        const meta = [h.due ? `Határidő: ${h.due}` : '', h.files.length ? `Csatolmány: ${h.files.join(', ')}` : ''].filter(Boolean).join(' · ');
        if (meta) hw.append(T.el('p', 'tinta-info-meta', meta));
      }));
    }
    await Promise.all(extra);
  }

  // Egyetlen közös felugró ablak az óra adataihoz (natív <dialog>, mint a KRÉTA "Tanulói óra adatai").
  let dialog = null;
  function lessonDialog() {
    if (dialog && dialog.isConnected) return dialog;
    dialog = T.el('dialog', 'tinta-dialog');
    dialog.setAttribute('closedby', 'any'); // háttérre kattintás és Esc is bezárja
    dialog.setAttribute('aria-labelledby', 'tinta-dialog-title');
    // Tartalék a closedby-t még nem ismerő böngészőkhöz: kattintás a háttérre = bezárás.
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (e) => {
        if (e.target !== dialog) return;
        const r = dialog.getBoundingClientRect();
        const inside = r.top <= e.clientY && e.clientY <= r.bottom && r.left <= e.clientX && e.clientX <= r.right;
        if (!inside) dialog.close();
      });
    }
    (document.getElementById('tinta-app') || document.body).append(dialog);
    return dialog;
  }

  function openLesson(l, index, opener) {
    const dlg = lessonDialog();
    dlg.replaceChildren();
    const head = T.el('header', 'tinta-dialog-head');
    const titles = T.el('div', 'tinta-dialog-titles');
    const h = T.el('h2', 'tinta-dialog-title', l.subject);
    h.id = 'tinta-dialog-title';
    const sub = T.el('p', 'tinta-dialog-sub', `${T.longDate(fromIsoDate(l.date))} · ${l.start}–${l.end}`);
    titles.append(h, sub);
    const close = T.el('button', 'tinta-dialog-close');
    close.type = 'button';
    close.setAttribute('aria-label', 'Bezárás');
    close.textContent = '×';
    close.addEventListener('click', () => dlg.close());
    head.append(titles);
    if (l.room && l.room.length <= 5) head.append(T.el('span', 'tinta-room', l.room));
    head.append(close);
    const tags = T.el('div', 'tinta-lesson-tags');
    if (l.cancelled) tags.append(tag('Elmarad', 'is-bad'));
    if (l.substituted) tags.append(tag('Helyettesítés', 'is-warn'));
    if (l.hasTest) tags.append(tag('Dolgozat'));
    if (l.hasHomework) tags.append(tag('Házi'));
    const body = T.el('div', 'tinta-dialog-body');
    dlg.append(head);
    if (tags.childNodes.length) dlg.append(tags);
    dlg.append(body);
    dlg.addEventListener('close', () => opener && opener.focus(), { once: true });
    dlg.showModal();
    close.focus();
    fillDetails(body, l, index).catch(() => {});
  }

  function lessonCard(l, index, now) {
    // Mint az appban: bal oldalt sorszám + idő, jobbra a kártya. Kattintásra felugró ablak.
    const wrap = T.el('div', 'tinta-lesson-wrap');
    const left = T.el('div', 'tinta-lesson-left');
    left.append(T.el('span', 'tinta-lesson-index', `${index}.`), T.el('span', 'tinta-lesson-time', `${l.start}\n${l.end}`));

    const card = T.el('button', 'tinta-lesson' + (l.cancelled ? ' is-cancelled' : ''));
    card.type = 'button';
    card.setAttribute('aria-haspopup', 'dialog');
    const todayIso = T.isoDate(now);
    const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (l.date === todayIso && l.start <= hm && hm < l.end && !l.cancelled) { card.classList.add('is-now'); wrap.classList.add('is-now'); }

    const head = T.el('span', 'tinta-lesson-head');
    head.append(T.el('span', 'tinta-lesson-subject', l.subject));
    const shortRoom = l.room && l.room.length <= 5;
    if (shortRoom) head.append(T.el('span', 'tinta-room', l.room));
    const main = T.el('span', 'tinta-lesson-main');
    main.append(head);
    const subLine = [l.teacher, shortRoom ? '' : l.room].filter(Boolean).join(' · ');
    if (subLine) main.append(T.el('span', 'tinta-lesson-sub', subLine));
    if (l.topic && !l.cancelled) main.append(T.el('span', 'tinta-lesson-topic', l.topic));
    const tags = T.el('span', 'tinta-lesson-tags');
    if (l.cancelled) tags.append(tag('Elmarad', 'is-bad'));
    if (l.substituted) tags.append(tag('Helyettesítés', 'is-warn'));
    if (l.hasTest) tags.append(tag('Dolgozat'));
    if (l.hasHomework) tags.append(tag('Házi'));
    if (tags.childNodes.length) main.append(tags);
    card.append(main);
    card.addEventListener('click', () => openLesson(l, index, card));
    wrap.append(left, card);
    return wrap;
  }

  function renderWeek(box, range, lessons) {
    box.replaceChildren();
    const now = new Date();
    const mon = fromIso(range.start);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(mon, i);
      const iso = T.isoDate(d);
      const items = lessons.filter((l) => l.date === iso);
      if (i >= 5 && !items.length) continue; // hétvége csak ha van rajta valami
      days.push({ d, iso, items, name: DAY_NAMES[i] });
    }
    // Same lesson number = same row on every day (subgrid), so a taller card
    // (long title, Dolgozat tag) no longer pushes the later lessons down.
    const slotOf = (l, i) => l.lessonNo ?? i + 1;
    const nos = days.flatMap((day) => day.items.filter((l) => !l.allDay).map(slotOf));
    const first = nos.length ? Math.min(...nos) : 1;
    const rows = nos.length ? Math.max(...nos) - first + 1 : 1;
    const grid = T.el('div', 'tinta-week');
    grid.style.setProperty('--days', days.length);
    grid.style.setProperty('--rows', rows);
    for (const day of days) {
      const col = T.el('section', 'tinta-day' + (day.iso === T.isoDate(now) ? ' is-today' : ''));
      const head = T.el('header', 'tinta-day-head');
      head.append(T.el('span', 'tinta-day-name', day.name), T.el('span', 'tinta-day-date', String(day.d.getDate())));
      head.title = T.longDate(day.d);
      head.style.setProperty('--r', 1);
      col.append(head);
      const banners = T.el('div', 'tinta-day-banners');
      banners.style.setProperty('--r', 2);
      for (const s of day.items.filter((l) => l.allDay)) banners.append(T.el('div', 'tinta-day-banner', s.subject));
      col.append(banners);
      const lessonsOfDay = day.items.filter((l) => !l.allDay);
      if (!lessonsOfDay.length && !day.items.length) {
        const empty = T.el('p', 'tinta-empty', 'Nincs óra');
        empty.style.setProperty('--r', 3);
        col.append(empty);
      }
      // Two groups can have a lesson in the same period: they share one cell.
      const cells = new Map();
      lessonsOfDay.forEach((l, i) => {
        const no = slotOf(l, i);
        if (!cells.has(no)) {
          const cell = T.el('div', 'tinta-slot');
          cell.style.setProperty('--r', no - first + 3);
          cells.set(no, cell);
          col.append(cell);
        }
        cells.get(no).append(lessonCard(l, no, now));
      });
      grid.append(col);
    }
    box.append(grid);
  }

  function weekLabel(range) {
    return `${T.isoWeek(fromIso(range.start))}. hét`;
  }
  const weekDates = (range) => `${T.shortDate(range.start)} – ${T.shortDate(range.end)}`;

  async function main() {
    let range = T.weekRange(new Date());
    // Hétvégén a következő hetet mutatjuk.
    if ([0, 6].includes(new Date().getDay())) range = T.weekRange(addDays(new Date(), 2));
    const first = await loadWeek(range);
    if (!first) return T.releasePending();

    T.startShell({
      page: 'timetable',
      title: 'Órarend',
      render(content) {
        const bar = T.el('div', 'tinta-toolbar');
        const prev = T.el('button', 'tinta-week-btn');
        prev.type = 'button'; prev.setAttribute('aria-label', 'Előző hét'); prev.append(T.icon('chevron', 18));
        prev.firstChild.style.transform = 'rotate(180deg)';
        const next = T.el('button', 'tinta-week-btn');
        next.type = 'button'; next.setAttribute('aria-label', 'Következő hét'); next.append(T.icon('chevron', 18));
        const today = T.el('button', 'tinta-pill tinta-toolbar-end', 'Ez a hét');
        today.type = 'button';
        const label = T.el('span', 'tinta-week-label', weekLabel(range));
        const switcher = T.el('div', 'tinta-week-switch');
        switcher.setAttribute('role', 'group');
        switcher.setAttribute('aria-label', 'Hét választása');
        switcher.append(prev, label, next);
        const dates = T.el('span', 'tinta-week-dates', weekDates(range));
        bar.append(switcher, dates, today);
        const box = T.el('div', 'tinta-week-box');
        content.append(bar, box);
        renderWeek(box, range, first);

        let token = 0;
        async function go(newRange) {
          range = newRange;
          label.textContent = weekLabel(range);
          dates.textContent = weekDates(range);
          const my = ++token;
          box.classList.add('is-loading');
          const lessons = await loadWeek(range);
          if (my !== token) return;
          box.classList.remove('is-loading');
          if (lessons) renderWeek(box, range, lessons);
          else box.replaceChildren(T.el('p', 'tinta-empty', 'Nem sikerült betölteni ezt a hetet. Próbáld újra, vagy nézd meg az eredeti KRÉTA-ban.'));
        }
        prev.addEventListener('click', () => go(T.weekRange(addDays(fromIso(range.start), -7))));
        next.addEventListener('click', () => go(T.weekRange(addDays(fromIso(range.start), 7))));
        today.addEventListener('click', () => go(T.weekRange(new Date())));
        return true;
      },
    });
  }

  main().catch(() => T.releasePending());
})();

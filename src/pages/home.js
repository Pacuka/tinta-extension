// Kezdőlap (Intezmeny/Faliujsag): a KRÉTA szerveroldalon rendereli az adatokat,
// innen olvassuk ki őket, és Tinta-kártyákként jelenítjük meg.
(function () {
  const T = globalThis.TintaExt;

  const hrefOf = (tr) => {
    const m = (tr.getAttribute('onclick') || '').match(/location\s*=\s*'([^']+)'/);
    return m && m[1].startsWith('/') ? m[1] : null;
  };
  const isEmptyRow = (tr) => /^Nincsenek\b/i.test(T.textOf(tr));
  const lines = (node) => T.textOf(node).split('\n').map((s) => s.trim()).filter(Boolean);

  /** Kiolvasás az eredeti oldalból; null, ha ez nem a Faliújság. */
  function parseHome(doc) {
    const table = (id) => doc.getElementById(id);
    const ids = ['legutobbiErtekelesek', 'legutobbiFeljegyzesek', 'legutobbiMulasztasok', 'legutobbiBejelentettSzamonkeres'];
    if (!ids.some((id) => table(id)) && !doc.getElementById('faliujsagLista')) return null;

    const rows = (id) => {
      const t = table(id);
      return t ? [...t.querySelectorAll('tr')].filter((tr) => tr.querySelector('td') && !isEmptyRow(tr)) : [];
    };

    const grades = rows('legutobbiErtekelesek').map((tr) => {
      const spans = tr.querySelectorAll('td > span');
      const [subject = '', date = ''] = lines(spans[1]);
      return { value: T.textOf(spans[0]), subject, date, href: hrefOf(tr) };
    });
    const generic = (id) => rows(id).map((tr) => {
      const l = lines(tr.querySelector('td'));
      return { title: l[0] || '', sub: l.slice(1, -1).join(' · ') || l[1] || '', date: l.length > 2 ? l[l.length - 1] : '', href: hrefOf(tr) };
    });
    const news = [...doc.querySelectorAll('#faliujsagLista .nb-item')].map((it) => ({
      date: [it.querySelector('.month'), it.querySelector('.day')].map(T.textOf).join(' ').trim(),
      year: T.textOf(it.querySelector('.year')),
      title: T.textOf(it.querySelector('.subject')),
      text: T.textOf(it.querySelector('.content')),
      author: T.textOf(it.querySelector('.auth-name')),
    })).filter((n) => n.title || n.text);

    return {
      grades,
      notes: generic('legutobbiFeljegyzesek'),
      absences: generic('legutobbiMulasztasok'),
      exams: generic('legutobbiBejelentettSzamonkeres'),
      news,
    };
  }

  function row({ lead, title, sub, end, href }) {
    const r = T.el(href ? 'a' : 'div', 'tinta-row');
    if (href) r.href = href;
    const main = T.el('div', 'tinta-row-main');
    main.append(T.el('div', 'tinta-row-title', title));
    if (sub) main.append(T.el('div', 'tinta-row-sub', sub));
    r.append(lead, main);
    if (end) r.append(end instanceof Node ? end : T.el('span', 'tinta-row-end', end));
    return r;
  }
  const circle = (name) => { const c = T.el('span', 'tinta-icon-circle'); c.append(T.icon(name)); return c; };

  function section(title, items, emptyText) {
    const wrap = T.el('section');
    wrap.append(T.el('h2', 'tinta-section-title', title));
    const card = T.el('div', 'tinta-card');
    if (items.length) items.forEach((i) => card.append(i));
    else card.append(T.el('p', 'tinta-empty', emptyText));
    wrap.append(card);
    return wrap;
  }

  // ---- Adatok a "mai nap" részhez (csak GET) ----
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  async function loadWeek(range) {
    const json = await T.getKretaJson({
      origin: location.origin, path: '/api/CalendarApi/GetTanuloOrarend',
      params: { tanarId: -1, osztalyCsoportId: -1, tanuloId: -1, teremId: -1, kellCsengetesiRendMegjelenites: false,
        csakOrarendiOra: false, kellTanoranKivuliFoglalkozasok: false, kellTevekenysegek: false, kellTanevRendje: true,
        szuresTanevRendjeAlapjan: false, kellOraTemaTooltip: 'True', start: range.start, end: range.end },
    });
    return Array.isArray(json) ? T.parseTimetable(json) : [];
  }
  async function loadPlan() {
    const now = new Date();
    const [a, b] = await Promise.all([loadWeek(T.weekRange(now)), loadWeek(T.weekRange(addDays(now, 7)))]);
    return T.dayPlan([...a, ...b], now);
  }
  async function loadGrades() {
    // A kezdőlapon nincs tanulóazonosító: a Jegyek oldal HTML-jéből olvassuk ki (GET, csak szövegként).
    const html = await T.getKretaJson({ origin: location.origin, path: '/TanuloErtekeles/Osztalyzatok', asText: true, cacheBust: false });
    const tanuloId = T.readTanuloIdFromHtml(html);
    return tanuloId ? T.fetchGrades({ origin: location.origin, tanuloId, fetchFn: (...x) => globalThis.fetch(...x) }) : null;
  }

  const WHEN = { today: 'Mai óráid', tomorrow: 'Holnapi óráid' };
  const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const roomOf = (l) => (l.room && l.room.length <= 5 ? l.room : '');

  function nextLessonCard(box, plan) {
    box.replaceChildren();
    const l = plan && (plan.current || plan.next);
    if (!l) { box.append(T.el('p', 'tinta-empty', plan ? 'Mára nincs több órád. 🎉' : 'Nem sikerült betölteni az órarendet.')); return; }
    const label = plan.current ? 'Most zajlik' : plan.when === 'today' ? 'A következő órád' : plan.when === 'tomorrow' ? 'Holnap az első órád' : `${T.longDate(fromIso(plan.date))} – első órád`;
    box.append(T.el('span', 'tinta-next-label', label));
    const title = T.el('div', 'tinta-next-title');
    title.append(T.el('span', '', l.subject));
    if (roomOf(l)) title.append(T.el('span', 'tinta-room', roomOf(l)));
    box.append(title);
    const meta = T.el('p', 'tinta-next-meta');
    meta.append(T.icon('clock', 16), ` ${l.start}–${l.end}${l.lessonNo ? ` · ${l.lessonNo}. óra` : ''}`);
    box.append(meta, T.el('p', 'tinta-next-sub', [l.teacher, roomOf(l) ? '' : l.room].filter(Boolean).join(' · ')));
    if (l.topic) box.append(T.el('p', 'tinta-next-topic', l.topic));
    if (plan.current && plan.next) {
      box.append(T.el('p', 'tinta-next-after', `Utána: ${plan.next.subject} · ${plan.next.start}${roomOf(plan.next) ? ` · ${roomOf(plan.next)}` : ''}`));
    }
  }

  function todayList(box, head, plan) {
    box.replaceChildren();
    if (!plan) { head.textContent = 'Óráid'; box.append(T.el('p', 'tinta-empty', 'Nincs betölthető óra.')); return; }
    head.textContent = WHEN[plan.when] || `${T.longDate(fromIso(plan.date))} órái`;
    for (const l of plan.lessons) {
      const r = T.el('a', 'tinta-row tinta-today-row' + (l === plan.current ? ' is-now' : '') + (l.cancelled ? ' is-cancelled' : ''));
      r.href = '/Orarend/InformaciokOrarend';
      const no = T.el('span', 'tinta-today-no', l.lessonNo != null ? String(l.lessonNo) : '');
      const time = T.el('span', 'tinta-today-time', `${l.start}\n${l.end}`);
      const main = T.el('div', 'tinta-row-main');
      main.append(T.el('div', 'tinta-row-title', l.subject), T.el('div', 'tinta-row-sub', [l.teacher, roomOf(l) ? '' : l.room].filter(Boolean).join(' · ')));
      r.append(no, time, main);
      const tags = T.el('span', 'tinta-today-tags');
      if (l.cancelled) tags.append(T.el('span', 'tinta-tag is-bad', 'Elmarad'));
      if (l.substituted) tags.append(T.el('span', 'tinta-tag is-warn', 'Helyettesítés'));
      if (l.hasTest) tags.append(T.el('span', 'tinta-tag', 'Dolgozat'));
      if (l.hasHomework) tags.append(T.el('span', 'tinta-tag', 'Házi'));
      if (roomOf(l)) tags.append(T.el('span', 'tinta-room', roomOf(l)));
      r.append(tags);
      box.append(r);
    }
  }

  function averageCard(box, subjects) {
    box.replaceChildren();
    if (!subjects) { box.append(T.el('span', 'tinta-hero-label', 'Átlagod'), T.el('p', 'tinta-empty', 'Nem sikerült betölteni.')); return; }
    const all = subjects.flatMap((s) => s.grades);
    const mid = all.filter((g) => g.kind === 'midYear');
    const avg = T.average(all);
    box.append(T.el('span', 'tinta-hero-label', 'Átlagod'), T.el('span', 'tinta-hero-value', T.formatAverage(avg)));
    box.append(T.el('span', 'tinta-avg-meta', `${mid.length} jegy · ${subjects.length} tárgy`));
    const bar = T.el('span', 'tinta-avg-bar');
    const fill = T.el('span', 'tinta-avg-fill ' + T.gradeColorClass(Math.round(avg) || 1));
    fill.style.width = `${Math.max(0, Math.min(100, ((avg - 1) / 4) * 100))}%`;
    bar.append(fill);
    box.append(bar);
  }

  function recentGrades(card, subjects, fallback) {
    card.replaceChildren();
    let items = [];
    if (subjects) {
      items = subjects.flatMap((s) => s.grades.filter((g) => g.kind === 'midYear').map((g) => ({ g, s })))
        .sort((a, b) => (a.g.date < b.g.date ? 1 : a.g.date > b.g.date ? -1 : 0)).slice(0, 6)
        .map(({ g, s }) => row({
          lead: T.el('span', 'tinta-bubble ' + T.gradeColorClass(g.value), String(g.value)),
          title: s.name,
          sub: [g.topic || g.mode, g.weight !== 100 ? `${g.weight}%` : ''].filter(Boolean).join(' · '),
          end: T.shortDate(g.date),
          href: '/TanuloErtekeles/Osztalyzatok',
        }));
    } else {
      items = fallback.map((g) => row({ lead: T.el('span', 'tinta-bubble ' + T.gradeColorClass(g.value), g.value), title: g.subject, sub: '', end: g.date, href: g.href || '/TanuloErtekeles/Osztalyzatok' }));
    }
    if (items.length) items.forEach((i) => card.append(i));
    else card.append(T.el('p', 'tinta-empty', 'Még nincs jegy.'));
  }

  function render(content) {
    const d = parseHome(document);
    if (!d) return false;

    // 1. sor: következő óra + átlag
    const top = T.el('div', 'tinta-home-top');
    const next = T.el('section', 'tinta-card tinta-next');
    next.setAttribute('aria-label', 'Következő óra');
    next.append(T.el('p', 'tinta-empty', 'Betöltés…'));
    const avg = T.el('a', 'tinta-hero tinta-home-avg');
    avg.href = '/TanuloErtekeles/Osztalyzatok';
    avg.append(T.el('span', 'tinta-hero-label', 'Átlagod'), T.el('p', 'tinta-empty', 'Betöltés…'));
    top.append(next, avg);

    // 2. sor: bal: mai órák + faliújság; jobb: legutóbbi jegyek, dolgozatok, mulasztások, feljegyzések
    const cols = T.el('div', 'tinta-home');
    const left = T.el('div', 'tinta-home-col');
    const right = T.el('div', 'tinta-home-col');

    const todaySec = T.el('section');
    const todayHead = T.el('h2', 'tinta-section-title', 'Óráid');
    const todayCard = T.el('div', 'tinta-card tinta-today');
    todayCard.append(T.el('p', 'tinta-empty', 'Betöltés…'));
    const allLink = T.el('a', 'tinta-link-btn tinta-section-link', 'Teljes órarend →');
    allLink.href = '/Orarend/InformaciokOrarend';
    const todayHeadRow = T.el('div', 'tinta-section-head');
    todayHeadRow.append(todayHead, allLink);
    todaySec.append(todayHeadRow, todayCard);
    left.append(todaySec);

    const gradesSec = T.el('section');
    gradesSec.append(T.el('h2', 'tinta-section-title', 'Legutóbbi jegyek'));
    const gradesCard = T.el('div', 'tinta-card');
    recentGrades(gradesCard, null, d.grades);
    gradesSec.append(gradesCard);
    right.append(gradesSec);

    right.append(section('Bejelentett dolgozatok', d.exams.map((x) =>
      row({ lead: circle('exam'), title: x.title, sub: x.sub, end: x.date, href: x.href })), 'Nincs bejelentett dolgozat.'));
    right.append(section('Mulasztások', d.absences.map((x) =>
      row({ lead: circle('absence'), title: x.title, sub: x.sub, end: x.date, href: x.href })), 'Nincs mulasztás. 👍'));
    right.append(section('Feljegyzések', d.notes.map((x) =>
      row({ lead: circle('note'), title: x.title, sub: x.sub, end: x.date, href: x.href })), 'Nincs feljegyzés.'));
    const newsWrap = T.el('section');
    newsWrap.append(T.el('h2', 'tinta-section-title', 'Faliújság'));
    const newsList = T.el('div', 'tinta-news-list');
    newsWrap.append(newsList);
    let waited = false;
    const drawNews = () => {
      const news = (parseHome(document) || { news: [] }).news;
      newsList.replaceChildren();
      if (!news.length) {
        const empty = T.el('div', 'tinta-card');
        empty.append(T.el('p', 'tinta-empty', waited ? 'Nincs új hír.' : 'Hírek betöltése…'));
        newsList.append(empty);
      }
      for (const n of news) {
        const card = T.el('article', 'tinta-card tinta-news');
        const head = T.el('div', 'tinta-news-head');
        head.append(T.el('h3', 'tinta-news-title', n.title), T.el('span', 'tinta-tag', n.date));
        card.append(head);
        if (n.text) {
          const txt = T.el('p', 'tinta-news-text', n.text);
          card.append(txt);
          if (n.text.length > 420 || n.text.split('\n').length > 6) {
            txt.classList.add('is-clamped');
            const more = T.el('button', 'tinta-link-btn', 'Tovább');
            more.type = 'button';
            more.addEventListener('click', () => { more.textContent = txt.classList.toggle('is-clamped') ? 'Tovább' : 'Kevesebb'; });
            card.append(more);
          }
        }
        if (n.author) card.append(T.el('p', 'tinta-news-author', n.author));
        newsList.append(card);
      }
      // A KRÉTA "Tovább" gombja további híreket tölt be; mi azt nyomjuk meg.
      const more = document.getElementById('btnTovabb');
      if (news.length && more && !more.disabled && getComputedStyle(more).display !== 'none') {
        const btn = T.el('button', 'tinta-pill tinta-news-more', 'Korábbi hírek');
        btn.type = 'button';
        btn.addEventListener('click', () => more.click());
        newsList.append(btn);
      }
    };
    drawNews();
    setTimeout(() => { waited = true; drawNews(); }, 5000);
    const list = document.getElementById('faliujsagLista');
    if (list) {
      let pending = false;
      new MutationObserver(() => {
        if (pending) return;
        pending = true;
        setTimeout(() => { pending = false; drawNews(); }, 120);
      }).observe(list, { childList: true, subtree: true });
    }
    left.append(newsWrap);

    cols.append(left, right);
    content.append(top, cols);

    // A "mai nap" adatok a háttérben töltődnek, a Faliújság addig is látszik.
    loadPlan().then((plan) => { nextLessonCard(next, plan); todayList(todayCard, todayHead, plan); })
      .catch(() => { nextLessonCard(next, null); todayList(todayCard, todayHead, null); });
    loadGrades().then((subjects) => { averageCard(avg, subjects); if (subjects) recentGrades(gradesCard, subjects, d.grades); })
      .catch(() => averageCard(avg, null));
    return true;
  }

  Object.assign(T, { parseHome });
  T.startShell({ page: 'home', render });
})();

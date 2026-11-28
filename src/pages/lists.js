// A "Több" menü táblázatos oldalai Tinta-listaként: feljegyzések, tanórák, bejelentett
// számonkérések, igazolások, közösségi szolgálat (a KRÉTA belső hívásaiból, csak GET),
// valamint a NEP (a KRÉTA saját táblázatából olvasva, mert a hívása hibát ad).
(function () {
  const T = globalThis.TintaExt;
  if (!T || T.__listsStarted) return;
  T.__listsStarted = true;

  const grid = (sort, pageSize = 500, data = '{}') => ({ sort, page: 1, pageSize, group: '', filter: '', data });
  const PAGES = [
    { re: /^\/TanuloErtekeles\/InformaciokFeljegyzesek/i, kind: 'feljegyzesek', title: 'Feljegyzések', icon: 'note',
      path: '/api/FeljegyzesekApi/GetInformaciokFeljegyzesekGrid', params: grid('Datum-desc'), empty: 'Nincs feljegyzés.', search: true },
    { re: /^\/Orarend\/InformaciokTanorak/i, kind: 'tanorak', title: 'Tanórák', icon: 'timetable',
      path: '/api/InformaciokTanorakApi/GetTanitasiOraGrid', params: grid('Datum-desc', 2000), empty: 'Még nincs megtartott óra.', search: true },
    { re: /^\/Tanulo\/TanuloBejelentettSzamonkeresek/i, kind: 'szamonkeresek', title: 'Bejelentett számonkérések', icon: 'exam',
      path: '/api/TanuloBejelentettSzamonkeresekApi/GetBejelentettSzamonkeresekGrid',
      params: grid('SzamonkeresDatuma-asc~Oraszam-asc', 1000, JSON.stringify({ RegiSzamonkeresekElrejtese: false })),
      empty: 'Nincs bejelentett számonkérés.', split: true },
    { re: /^\/Hianyzas\/InformaciokIgazolasok/i, kind: 'igazolasok', title: 'Igazolások', icon: 'absence',
      path: '/api/InformaciokIgazolasokApi/GetIgazolasGrid', params: grid('Kezdete-desc'), empty: 'Nincs rögzített igazolás.' },
    { re: /^\/Feljegyzes\/TanuloKozossegiSzolgalatai/i, kind: 'kozossegi', title: 'Közösségi szolgálat', icon: 'homework',
      path: '/api/TanuloKozossegiSzolgalataiApi/GetTanuloKozossegiSzolgalataiGrid', params: grid(''), empty: 'Még nincs rögzített közösségi szolgálat.' },
    { re: /^\/NEPModul\/TanuloNEP/i, kind: 'dom', gridId: 'EloadasokGrid', title: 'Nemzeti Emlékezetpedagógia Program', icon: 'note',
      empty: 'Nincs NEP-program.' },
  ];
  const page = PAGES.find((p) => p.re.test(location.pathname));
  if (!page) return;

  const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

  /** A KRÉTA saját (Kendo) táblázatából: oszlopcímek + látható cellák. Megvárja a betöltést. */
  async function readDomGrid(id) {
    for (let i = 0; i < 40; i++) {
      const g = document.getElementById(id);
      const loading = g && g.querySelector('.k-loading-mask');
      if (g && !loading && (g.querySelector('tbody tr[role="row"], tbody tr[data-uid]') || g.querySelector('.k-grid-norecords, .kretaGridNoRecords') || i > 12)) {
        const ths = [...g.querySelectorAll('thead th')];
        return [...g.querySelectorAll('tbody tr[role="row"], tbody tr[data-uid]')].map((tr) => {
          const cells = [...tr.querySelectorAll('td')];
          const vals = ths.map((th, k) => ({ title: th.getAttribute('data-title') || '', hidden: th.style.display === 'none', v: T.textOf(cells[k]) }))
            .filter((c) => c.title && !c.hidden && c.v);
          return { date: T.kretaDate(vals[0] && vals[0].v), title: (vals[3] || vals[1] || {}).v || 'Elem',
            sub: vals.slice(1).filter((c, k) => k !== 2).map((c) => `${c.title}: ${c.v}`).join(' · '), text: '', tag: '', end: '' };
        });
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    return null;
  }

  function itemRow(it) {
    const r = T.el('article', 'tinta-list-item');
    const lead = T.el('span', 'tinta-icon-circle');
    lead.append(T.icon(page.icon, 18));
    const main = T.el('div', 'tinta-row-main');
    main.append(T.el('div', 'tinta-row-title', it.title));
    if (it.sub) main.append(T.el('div', 'tinta-list-sub', it.sub));
    if (it.text) {
      const p = T.el('p', 'tinta-list-text', it.text);
      main.append(p);
      if (it.text.length > 280 || it.text.split('\n').length > 4) {
        p.classList.add('is-clamped');
        const more = T.el('button', 'tinta-link-btn', 'Tovább');
        more.type = 'button';
        more.addEventListener('click', () => { more.textContent = p.classList.toggle('is-clamped') ? 'Tovább' : 'Kevesebb'; });
        main.append(more);
      }
    }
    const side = T.el('div', 'tinta-list-side');
    if (it.tag) side.append(T.el('span', 'tinta-tag', it.tag));
    if (it.end) side.append(T.el('span', page.kind === 'tanorak' && it.end.length <= 5 ? 'tinta-room' : 'tinta-row-end', it.end));
    r.append(lead, main, side);
    return r;
  }

  function renderGroups(box, items, emptyText) {
    box.replaceChildren();
    if (!items.length) {
      const c = T.el('div', 'tinta-card');
      c.append(T.el('p', 'tinta-empty', emptyText));
      box.append(c);
      return;
    }
    const groups = new Map();
    for (const it of items) {
      if (!groups.has(it.date)) groups.set(it.date, []);
      groups.get(it.date).push(it);
    }
    for (const [date, list] of groups) {
      box.append(T.el('h3', 'tinta-day-title', date ? T.longDate(fromIso(date)) : 'Dátum nélkül'));
      const card = T.el('div', 'tinta-card tinta-list-card');
      list.forEach((it) => card.append(itemRow(it)));
      box.append(card);
    }
  }

  async function load() {
    if (page.kind === 'dom') return readDomGrid(page.gridId);
    const json = await T.getKretaJson({ origin: location.origin, path: page.path, params: page.params });
    const rows = T.mapListRows(page.kind, json && json.Data);
    if (rows && page.kind === 'tanorak') {
      // Napok csökkenő, egy napon belül az órák növekvő sorrendben.
      const no = (i) => parseInt(i.tag, 10) || 0;
      rows.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : no(a) - no(b)));
    }
    return rows;
  }

  async function main() {
    const items = await load();
    if (!items) return T.releasePending();
    T.startShell({
      page: 'more',
      title: page.title,
      render(content) {
        const bar = T.el('div', 'tinta-toolbar');
        const box = T.el('div', 'tinta-list');
        let shown = items;
        if (page.split) {
          const today = T.isoDate(new Date());
          const upcoming = items.filter((i) => i.date >= today);
          const past = items.filter((i) => i.date < today).reverse();
          const views = [[`Közelgő (${upcoming.length})`, upcoming], [`Korábbi (${past.length})`, past]];
          views.forEach(([label, list], k) => {
            const b = T.el('button', 'tinta-pill' + (k === 0 ? ' is-on' : ''), label);
            b.type = 'button';
            b.setAttribute('aria-pressed', String(k === 0));
            b.addEventListener('click', () => {
              bar.querySelectorAll('.tinta-pill').forEach((x) => { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
              b.classList.add('is-on');
              b.setAttribute('aria-pressed', 'true');
              renderGroups(box, list, k === 0 ? 'Nincs közelgő számonkérés.' : 'Nincs korábbi számonkérés.');
            });
            bar.append(b);
          });
          shown = upcoming;
        } else {
          bar.append(T.el('span', 'tinta-list-count', `${items.length} elem`));
        }
        if (page.search) {
          const search = T.el('input', 'tinta-search');
          search.type = 'search';
          search.placeholder = 'Keresés…';
          search.setAttribute('aria-label', `Keresés: ${page.title}`);
          search.addEventListener('input', () => {
            const q = search.value.trim().toLowerCase();
            renderGroups(box, q ? items.filter((i) => `${i.title} ${i.sub} ${i.text}`.toLowerCase().includes(q)) : items, 'Nincs találat.');
          });
          bar.append(search);
        }
        content.append(bar, box);
        renderGroups(box, shown, page.split ? 'Nincs közelgő számonkérés.' : page.empty);
        return true;
      },
    });
  }

  main().catch(() => T.releasePending());
})();

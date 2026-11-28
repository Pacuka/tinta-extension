// Házi feladatok (Tanulo/TanuloHaziFeladat), Tinta-felülettel: határidő szerint csoportosítva.
(function () {
  const T = globalThis.TintaExt;
  const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

  function dueLabel(iso, todayIso) {
    if (!iso) return 'Határidő nélkül';
    const diff = Math.round((fromIso(iso) - fromIso(todayIso)) / 86400000);
    if (diff === 0) return 'Mára';
    if (diff === 1) return 'Holnapra';
    if (diff === -1) return 'Tegnapra volt';
    return T.longDate(fromIso(iso));
  }

  function hwCard(h) {
    const card = T.el('article', 'tinta-card tinta-hw');
    const head = T.el('div', 'tinta-hw-head');
    const circle = T.el('span', 'tinta-icon-circle');
    circle.append(T.icon('homework'));
    const names = T.el('div', 'tinta-row-main');
    names.append(T.el('div', 'tinta-row-title', h.subject), T.el('div', 'tinta-row-sub', h.teacher));
    head.append(circle, names);
    if (h.created) head.append(T.el('span', 'tinta-row-end', `kiadva: ${T.shortDate(h.created)}`));
    card.append(head);
    if (h.text) {
      const p = T.el('p', 'tinta-hw-text', h.text);
      card.append(p);
      if (h.text.length > 240) {
        p.classList.add('is-clamped');
        const more = T.el('button', 'tinta-link-btn', 'Tovább');
        more.type = 'button';
        more.addEventListener('click', () => {
          const open = p.classList.toggle('is-clamped');
          more.textContent = open ? 'Tovább' : 'Kevesebb';
        });
        card.append(more);
      }
    }
    return card;
  }

  function renderList(box, items, todayIso) {
    box.replaceChildren();
    if (!items.length) {
      const c = T.el('div', 'tinta-card');
      c.append(T.el('p', 'tinta-empty', 'Nincs házi feladat. 🎉'));
      box.append(c);
      return;
    }
    const groups = new Map();
    for (const h of items) {
      const k = h.due || '';
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(h);
    }
    for (const [due, list] of [...groups].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
      box.append(T.el('h3', 'tinta-day-title', dueLabel(due, todayIso)));
      const grid = T.el('div', 'tinta-grid');
      list.forEach((h) => grid.append(hwCard(h)));
      box.append(grid);
    }
  }

  async function main() {
    const json = await T.getKretaJson({
      origin: location.origin,
      path: '/api/TanuloHaziFeladatApi/GetTanulotHaziFeladatGrid',
      params: {
        sort: 'HaziFeladatHatarido-asc', page: 1, pageSize: 200, group: '', filter: '',
        data: JSON.stringify({ TanarNev: '', TantargyId: '', HaziFeladatHataridoKezdoDatum: '', HaziFeladatHatairdo: '', RegiHaziFeladatokElrejtese: 'false' }),
      },
    });
    const all = T.parseHomework(json);
    if (!all) return T.releasePending();
    const todayIso = T.isoDate(new Date());

    T.startShell({
      page: 'homework',
      title: 'Házi feladatok',
      render(content) {
        const upcoming = all.filter((h) => !h.due || h.due >= todayIso);
        const bar = T.el('div', 'tinta-toolbar');
        const box = T.el('div');
        const views = [[`Hátralévő (${upcoming.length})`, upcoming.slice().sort((a, b) => (a.due < b.due ? -1 : 1))],
          [`Összes (${all.length})`, all.slice().sort((a, b) => (a.due < b.due ? 1 : -1))]];
        views.forEach(([label, list], i) => {
          const b = T.el('button', 'tinta-pill' + (i === 0 ? ' is-on' : ''), label);
          b.type = 'button';
          b.setAttribute('aria-pressed', String(i === 0));
          b.addEventListener('click', () => {
            bar.querySelectorAll('.tinta-pill').forEach((x) => { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
            b.classList.add('is-on');
            b.setAttribute('aria-pressed', 'true');
            renderList(box, list, todayIso);
          });
          bar.append(b);
        });
        content.append(bar, box);
        renderList(box, views[0][1], todayIso);
        return true;
      },
    });
  }

  main().catch(() => T.releasePending());
})();

// Mulasztások (Hianyzas/Hianyzasok), Tinta-felülettel: összesítő + napokra bontott lista.
(function () {
  const T = globalThis.TintaExt;
  const STATUS = {
    justified: { label: 'Igazolt', cls: 'is-good' },
    unjustified: { label: 'Igazolatlan', cls: 'is-bad' },
    pending: { label: 'Igazolásra vár', cls: 'is-warn' },
  };
  const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

  function stat(label, value, cls = '') {
    const c = T.el('div', 'tinta-card tinta-stat ' + cls);
    c.append(T.el('span', 'tinta-stat-label', label), T.el('span', 'tinta-stat-value', String(value)));
    return c;
  }

  function renderList(box, items) {
    box.replaceChildren();
    if (!items.length) {
      const c = T.el('div', 'tinta-card');
      c.append(T.el('p', 'tinta-empty', 'Nincs ilyen mulasztás. 👍'));
      box.append(c);
      return;
    }
    const byDay = new Map();
    for (const a of items) {
      if (!byDay.has(a.date)) byDay.set(a.date, []);
      byDay.get(a.date).push(a);
    }
    for (const [date, list] of [...byDay].sort((x, y) => (x[0] < y[0] ? 1 : -1))) {
      box.append(T.el('h3', 'tinta-day-title', date ? T.longDate(fromIso(date)) : 'Ismeretlen nap'));
      const card = T.el('div', 'tinta-card');
      for (const a of list.sort((x, y) => Number(x.lesson) - Number(y.lesson))) {
        const r = T.el('div', 'tinta-row');
        const lead = T.el('span', 'tinta-icon-circle tinta-lesson-no', a.lesson || '–');
        lead.title = `${a.lesson}. óra`;
        const main = T.el('div', 'tinta-row-main');
        main.append(T.el('div', 'tinta-row-title', a.subject || a.typeName));
        const sub = [a.kind === 'late' ? `Késés${a.minutes ? ` (${a.minutes} perc)` : ''}` : a.typeName, a.topic, a.justification]
          .filter(Boolean).join(' · ');
        if (sub) main.append(T.el('div', 'tinta-row-sub', sub));
        const st = STATUS[a.status];
        r.append(lead, main, T.el('span', 'tinta-tag ' + st.cls, st.label));
        card.append(r);
      }
      box.append(card);
    }
  }

  async function main() {
    const json = await T.getKretaJson({
      origin: location.origin,
      path: '/api/HianyzasokApi/GetHianyzasGrid',
      params: { sort: 'MulasztasDatum-desc', page: 1, pageSize: 500, group: '', filter: '', data: '{}' },
    });
    const all = T.parseAbsences(json);
    if (!all) return T.releasePending();

    T.startShell({
      page: 'absences',
      title: 'Mulasztások',
      render(content) {
        const abs = all.filter((a) => a.kind === 'absence');
        const late = all.filter((a) => a.kind === 'late');
        const summary = T.el('div', 'tinta-summary tinta-summary-4');
        summary.append(
          stat('Igazolt', all.filter((a) => a.status === 'justified').length, 'is-good'),
          stat('Igazolatlan', all.filter((a) => a.status === 'unjustified').length, 'is-bad'),
          stat('Igazolásra vár', all.filter((a) => a.status === 'pending').length, 'is-warn'),
          stat('Késés', `${late.length} (${late.reduce((n, a) => n + a.minutes, 0)} perc)`),
        );
        content.append(summary);

        const filters = [
          ['Összes', () => true],
          [`Hiányzások (${abs.length})`, (a) => a.kind === 'absence'],
          [`Késések (${late.length})`, (a) => a.kind === 'late'],
          ['Igazolatlan', (a) => a.status === 'unjustified'],
          ['Igazolásra vár', (a) => a.status === 'pending'],
        ];
        const bar = T.el('div', 'tinta-toolbar');
        const box = T.el('div', 'tinta-absence-list');
        filters.forEach(([label, fn], i) => {
          const b = T.el('button', 'tinta-pill' + (i === 0 ? ' is-on' : ''), label);
          b.type = 'button';
          b.setAttribute('aria-pressed', String(i === 0));
          b.addEventListener('click', () => {
            bar.querySelectorAll('.tinta-pill').forEach((x) => { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
            b.classList.add('is-on');
            b.setAttribute('aria-pressed', 'true');
            renderList(box, all.filter(fn));
          });
          bar.append(b);
        });
        const igazolas = T.el('a', 'tinta-pill tinta-toolbar-end', 'Igazolások');
        igazolas.href = '/Hianyzas/InformaciokIgazolasok';
        bar.append(igazolas);
        content.append(bar, box);
        renderList(box, all);
        return true;
      },
    });
  }

  main().catch(() => T.releasePending());
})();

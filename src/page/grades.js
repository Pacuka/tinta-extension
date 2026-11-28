// Jegyoldal, régi mód (ha a Tinta-felület ki van kapcsolva): jegyhatás-címkék + "Cél" panel.
// Csak olvas. Ha bármi hiányzik, csendben kimarad, a KRÉTA oldala érintetlen.
(function () {
  const T = globalThis.TintaExt;

  const SPAN_SEL = 'span[data-tanuloertekelesid]';
  let byGradeId = new Map(); // grade id -> { subject, impact }
  let subjects = [];

  const el = T.el;

  function decorate() {
    const seenRows = new Set();
    for (const span of document.querySelectorAll(SPAN_SEL)) {
      const info = byGradeId.get(span.getAttribute('data-tanuloertekelesid'));
      if (!info) continue;
      if (info.impact && !span.hasAttribute('data-tinta')) {
        span.setAttribute('data-tinta', '1');
        const d = info.impact.delta;
        const chip = el('span', 'tinta-impact ' + (Math.abs(d) < 0.005 ? 'is-zero' : d > 0 ? 'is-up' : 'is-down'),
          T.formatImpact(d));
        chip.title = `Átlag előtte ${T.formatAverage(info.impact.before)}, utána ${T.formatAverage(info.impact.after)}`;
        span.after(chip);
      }
      const row = span.closest('tr');
      if (row && !seenRows.has(row) && !row.querySelector('.tinta-goal-btn') && T.average(info.subject.grades) > 0) {
        seenRows.add(row);
        // A tárgy nevét tartalmazó cella (élesben a sor elején egy keskeny
        // kibontó- és egy sorszám-oszlop is van); tartalék: az első cella.
        const cells = [...row.querySelectorAll(':scope > td')];
        const norm = (t) => t.replace(/\s+/g, ' ').trim();
        const cell = cells.find((td) => norm(td.textContent).includes(info.subject.name)) || cells[0];
        if (cell) {
          const btn = el('button', 'tinta-goal-btn', 'Cél');
          btn.type = 'button';
          btn.title = 'Célátlag-tervező (Tinta)';
          btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); T.openGoalPanel(info.subject, btn); });
          cell.append(btn);
        }
      }
    }
  }

  /** A régi mód: címkék és Cél gomb az eredeti KRÉTA-táblázatban. */
  function startChips(result) {
    if (!result || T.__chipsStarted) return;
    T.__chipsStarted = true;
    subjects = result;
    byGradeId = new Map();
    for (const s of subjects) {
      const impacts = T.gradeImpacts(s.grades);
      for (const g of s.grades) byGradeId.set(g.id, { subject: s, impact: impacts.get(g.id) || null });
    }
    decorate();
    // A KRÉTA rácsa később (és lapozáskor újra) rajzolódik ki.
    let pending = false;
    new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; decorate(); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  Object.assign(T, { startChips });
})();

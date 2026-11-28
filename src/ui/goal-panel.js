// Célátlag-tervező panel (a régi címkés módban és a Tinta-felületen is ezt használjuk).
(function () {
  const T = globalThis.TintaExt;
  const el = T.el;

  function closePanel() {
    const had = document.querySelector('.tinta-goal-panel');
    had?.remove();
    if (had) document.dispatchEvent(new CustomEvent('tinta-goal-closed'));
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('mousedown', onOutside, true);
  }
  const onKey = (e) => { if (e.key === 'Escape') closePanel(); };
  const onOutside = (e) => { if (!e.target.closest('.tinta-goal-panel')) closePanel(); };

  function renderPlans(box, subject, goal) {
    box.replaceChildren();
    const plans = T.planGoal(goal, subject.grades);
    const { recommended, others } = T.rankPlans(goal, plans);
    if (!recommended) { box.append(el('p', 'tinta-goal-msg', 'Ezt a célt már nem lehet elérni, vagy túl sok jegy kellene hozzá.')); return; }
    if (recommended.plan.length === 0) { box.append(el('p', 'tinta-goal-msg', 'Már elérted. 🎉')); return; }
    const row = (p, label) => {
      const r = el('div', 'tinta-goal-plan');
      if (label) r.append(el('span', 'tinta-goal-label', label));
      const g = el('span', 'tinta-goal-grades');
      for (const v of p.plan) g.append(el('span', 'tinta-bubble sm g' + v, String(v)));
      r.append(g, el('span', 'tinta-goal-count', `${p.plan.length} jegy`));
      return r;
    };
    box.append(row(recommended, 'Ajánlott'));
    for (const p of others.slice(0, 2)) box.append(row(p));
  }

  /**
   * host megadásakor a panel a host-ba kerül (a Tinta-felületen a kártyán belül),
   * különben lebegő ablak az anchor alatt (régi mód, eredeti KRÉTA-táblázat).
   */
  function openGoalPanel(subject, anchor, host) {
    closePanel();
    const panel = el('div', 'tinta-goal-panel' + (host ? ' is-inline' : ''));
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', `Célátlag: ${subject.name}`);
    const head = el('div', 'tinta-goal-head');
    head.append(el('strong', '', subject.name));
    const x = el('button', 'tinta-goal-close', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'Bezárás');
    x.addEventListener('click', closePanel);
    head.append(x);

    const now = T.average(subject.grades);
    const info = el('p', 'tinta-goal-now', `Most: ${T.formatAverage(now)}`);
    const label = el('label', 'tinta-goal-input');
    label.append('Célátlag: ');
    const input = el('input');
    input.inputMode = 'decimal';
    input.placeholder = '4,50';
    input.value = now >= 5 ? '5,00' : T.formatAverage(Math.min(5, Math.floor(now * 2 + 1) / 2) || 4);
    label.append(input);
    const box = el('div', 'tinta-goal-result');

    const update = () => {
      const v = parseFloat(input.value.replace(',', '.'));
      if (!Number.isFinite(v) || v < 1 || v > 5) {
        box.replaceChildren(el('p', 'tinta-goal-msg', 'Adj meg egy célt 1 és 5 között.'));
        return;
      }
      renderPlans(box, subject, v);
    };
    input.addEventListener('input', update);

    panel.append(head, info, label, box, el('p', 'tinta-goal-foot', 'Tinta · a számolás a gépeden történik'));
    if (host) {
      host.append(panel);
      update();
      input.focus();
      input.select();
      document.addEventListener('keydown', onKey, true);
      return panel;
    }
    document.body.append(panel);
    const r = anchor.getBoundingClientRect();
    panel.style.top = `${Math.min(window.scrollY + r.bottom + 6, window.scrollY + window.innerHeight - panel.offsetHeight - 8)}px`;
    panel.style.left = `${Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + window.innerWidth - panel.offsetWidth - 8))}px`;
    update();
    input.focus();
    input.select();
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('mousedown', onOutside, true);
    return panel;
  }

  Object.assign(T, { openGoalPanel, closeGoalPanel: closePanel });
})();

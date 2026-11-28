// Jegyek oldal (TanuloErtekeles/Osztalyzatok), Tinta-felülettel: tárgykártyák,
// jegykörök, jegyhatás és célátlag-tervező. Ha a Tinta-felület ki van kapcsolva
// vagy nem sikerül, a régi mód fut (címkék az eredeti táblázatban).
(function () {
  const T = globalThis.TintaExt;
  if (!T || T.__gradesPageStarted) return;
  T.__gradesPageStarted = true;

  const KIND_LABEL = { halfYear: 'Félévi', endYear: 'Év végi' };

  function impactChip(impact) {
    if (!impact || Math.abs(impact.delta) < 0.005) return null;
    const c = T.el('span', 'tinta-impact ' + (impact.delta > 0 ? 'is-up' : 'is-down'), T.formatImpact(impact.delta));
    c.title = `Átlag előtte ${T.formatAverage(impact.before)}, utána ${T.formatAverage(impact.after)}`;
    return c;
  }

  function gradeDot(g, impact) {
    const b = T.el('span', 'tinta-bubble sm ' + T.gradeColorClass(g.value) + (g.weight >= 200 ? ' is-heavy' : ''), g.value);
    const parts = [T.shortDate(g.date), g.mode, g.topic, g.weight !== 100 ? `súly: ${g.weight}%` : '']
      .filter(Boolean);
    if (impact && Math.abs(impact.delta) >= 0.005) parts.push(`hatás: ${T.formatImpact(impact.delta)}`);
    b.title = parts.join(' · ');
    return b;
  }

  /** Átlag-pirula, mint az appban: színes alap, a jegy színével írt szám. */
  function avgPill(avg) {
    return T.el('span', 'tinta-avg-pill ' + (avg ? T.gradeColorClass(Math.round(avg)) : 'gx'), T.formatAverage(avg));
  }

  /** Kis vonalgrafikon (SVG) az átlag alakulásáról. */
  function sparkline(points) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 300 60');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('class', 'tinta-spark');
    svg.setAttribute('aria-hidden', 'true');
    if (points.length < 2) return svg;
    const lo = Math.min(...points, 4) - 0.2, hi = Math.max(...points) + 0.2;
    const xy = points.map((v, i) => [(i / (points.length - 1)) * 300, 56 - ((v - lo) / (hi - lo || 1)) * 52]);
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2.5');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.append(path);
    return svg;
  }

  function subjectRow(s) {
    const impacts = T.gradeImpacts(s.grades);
    const avg = T.average(s.grades);
    const mid = s.grades.filter((g) => g.kind === 'midYear');
    const special = s.grades.filter((g) => g.kind !== 'midYear');

    // <details>: natív lenyitás (billentyűzet, Keresés), mint az órarendben.
    const row = T.el('details', 'tinta-subject');
    const sum = T.el('summary', 'tinta-subject-sum');
    const icon = T.el('span', 'tinta-icon-circle');
    icon.append(T.icon('grades', 18));
    const names = T.el('span', 'tinta-subject-names');
    names.append(T.el('span', 'tinta-subject-name', s.name));
    const meta = [`${mid.length} jegy`];
    if (s.classAverage) meta.push(`osztály: ${T.formatAverage(s.classAverage)}`);
    for (const g of special) meta.push(`${KIND_LABEL[g.kind].toLowerCase()}: ${g.value}`);
    names.append(T.el('span', 'tinta-subject-meta', meta.join(' · ')));
    const dots = T.el('span', 'tinta-dots');
    for (const g of [...mid].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))) {
      dots.append(gradeDot(g, impacts.get(g.id)));
    }
    sum.append(icon, names, dots, avgPill(avg));
    row.append(sum);

    const more = T.el('div', 'tinta-subject-more');
    const actions = T.el('div', 'tinta-subject-actions');
    const goalHost = T.el('div', 'tinta-goal-host');
    if (avg > 0) {
      const goal = T.el('button', 'tinta-pill tinta-goal-btn-shell', 'Célátlag');
      goal.type = 'button';
      goal.prepend(T.icon('target', 16));
      goal.setAttribute('aria-expanded', 'false');
      goal.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = goalHost.querySelector('.tinta-goal-panel');
        T.closeGoalPanel();
        if (open) return;
        T.openGoalPanel(s, goal, goalHost);
        goal.setAttribute('aria-expanded', 'true');
        goal.classList.add('is-on');
      });
      actions.append(goal);
    }
    const list = T.el('div', 'tinta-grade-list');
    for (const g of [...s.grades].sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : 0))) {
      const r = T.el('div', 'tinta-grade-row');
      r.append(T.el('span', 'tinta-bubble sm ' + T.gradeColorClass(g.value), g.value));
      const main = T.el('div', 'tinta-row-main');
      main.append(T.el('div', 'tinta-row-title', g.topic || g.mode || 'Jegy'));
      const sub = [g.topic && g.topic !== g.mode ? g.mode : '', KIND_LABEL[g.kind] || '', g.weight !== 100 ? `${g.weight}%` : ''].filter(Boolean).join(' · ');
      if (sub) main.append(T.el('div', 'tinta-row-sub', sub));
      r.append(main);
      const chip = impactChip(impacts.get(g.id));
      if (chip) r.append(chip);
      r.append(T.el('span', 'tinta-row-end', T.shortDate(g.date)));
      list.append(r);
    }
    more.append(actions, goalHost, list);
    row.append(more);
    return row;
  }

  function summary(subjects) {
    const all = subjects.flatMap((s) => s.grades);
    const overall = T.average(all);
    const avgs = subjects.map((s) => T.average(s.grades)).filter((a) => a > 0);
    const subjAvg = avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : 0;
    const mid = all.filter((g) => g.kind === 'midYear');
    const trend = T.averageTrend(all, 16);

    const wrap = T.el('div', 'tinta-grades-top');
    const hero = T.el('section', 'tinta-hero');
    hero.setAttribute('aria-label', 'Átlagod');
    const left = T.el('div', 'tinta-hero-main');
    left.append(T.el('span', 'tinta-hero-label', 'Átlagod'), T.el('span', 'tinta-hero-value', T.formatAverage(overall)));
    if (trend.length >= 2) {
      const d = trend[trend.length - 1] - trend[Math.max(0, trend.length - 4)];
      if (Math.abs(d) >= 0.005) left.append(T.el('span', 'tinta-hero-trend ' + (d > 0 ? 'is-up' : 'is-down'), `${d > 0 ? '▲' : '▼'} ${T.formatImpact(d).replace(/^[+−]/, '')}`));
    }
    const chips = T.el('div', 'tinta-hero-chips');
    const c1 = T.el('div', 'tinta-hero-chip');
    c1.append(T.el('strong', '', T.formatAverage(subjAvg)), T.el('span', '', 'tárgyak átl.'));
    const c2 = T.el('div', 'tinta-hero-chip');
    c2.append(T.el('strong', '', String(mid.length)), T.el('span', '', 'évközi jegy'));
    chips.append(c1, c2);
    hero.append(left, chips, sparkline(trend));

    const dist = [5, 4, 3, 2, 1].map((v) => ({ v, n: mid.filter((g) => g.value === v).length }));
    const d = T.el('section', 'tinta-card tinta-dist');
    d.setAttribute('aria-label', 'Jegyeloszlás');
    d.append(T.el('span', 'tinta-stat-label', 'Jegyeloszlás'));
    const bars = T.el('div', 'tinta-dist-bars');
    const max = Math.max(1, ...dist.map((x) => x.n));
    for (const x of dist) {
      const col = T.el('div', 'tinta-dist-col');
      const bar = T.el('span', 'tinta-dist-bar ' + T.gradeColorClass(x.v));
      bar.style.height = `${Math.max(4, Math.round((x.n / max) * 100))}%`;
      bar.title = `${x.v}: ${x.n} db`;
      col.append(T.el('span', 'tinta-dist-n', String(x.n)), bar, T.el('span', 'tinta-dist-v', String(x.v)));
      bars.append(col);
    }
    d.append(bars);
    wrap.append(hero, d);
    return wrap;
  }

  // Bármilyen módon zárul a célpanel (×, Esc, másik tárgy), a gombok kiemelése megszűnik.
  document.addEventListener('tinta-goal-closed', () => {
    document.querySelectorAll('.tinta-goal-btn-shell[aria-expanded="true"]').forEach((b) => {
      b.setAttribute('aria-expanded', 'false');
      b.classList.remove('is-on');
    });
  });

  async function main() {
    const tanuloId = T.readTanuloId(document);
    const subjects = await T.fetchGrades({ origin: location.origin, tanuloId, fetchFn: (...a) => globalThis.fetch(...a) });
    if (!subjects) return T.releasePending();
    const shown = await T.startShell({
      page: 'grades',
      title: 'Jegyek',
      render(content) {
        if (!subjects.length) {
          const empty = T.el('div', 'tinta-card');
          empty.append(T.el('p', 'tinta-empty', 'Ebben a tanévben még nincs jegy.'));
          content.append(empty);
          return true;
        }
        content.append(summary(subjects));
        content.append(T.el('h2', 'tinta-section-title', 'Tantárgyak'));
        const list = T.el('div', 'tinta-subject-list');
        for (const s of [...subjects].sort((a, b) => a.name.localeCompare(b.name, 'hu'))) list.append(subjectRow(s));
        content.append(list);
        return true;
      },
    });
    if (!shown) T.startChips(subjects);
  }

  main().catch(() => T.releasePending());
})();

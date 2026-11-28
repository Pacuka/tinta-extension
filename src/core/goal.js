// Célátlag-tervező: a Tinta folio_mobile_ui/.../goal_planner/goal_planner.dart
// egy az egyben átültetve (ugyanaz a keresés és ugyanazok a szűrők).
(function () {
  // A bemenet: [{value, w}] ahol w = súly/100.
  const weightSum = (gs) => gs.reduce((a, g) => a + g.w, 0);
  function averageEvals(gs) {
    const a = gs.reduce((s, g) => s + g.value * g.w, 0) / weightSum(gs);
    return Number.isNaN(a) ? 0 : a;
  }

  function howManyNeeded(grade, base, goal) {
    const avg = averageEvals(base);
    const wsum = weightSum(base);
    if (avg >= goal) return 0;
    if (grade === goal) return -1;
    const candidate = Math.floor((wsum * (avg - goal)) / (goal - grade));
    return (candidate * grade + avg * wsum) / (candidate + wsum) < goal
      ? candidate + 1
      : candidate;
  }

  /** Tervek: [{plan: number[], avg, sigma}]; [] ha a cél nem érhető el. */
  // Védőkorlátok, hogy a KRÉTA-fül ne fagyjon le (a Dartban nincsenek):
  const MAX_NEEDED = 60;     // ennél több ötös kellene -> reálisan nem érhető el
  const MAX_CALLS = 20000;   // a keresés lépésszáma
  const MAX_PLANS = 500;

  function planGoal(goal, grades) {
    goal = Math.round(goal * 100) / 100;
    const base = grades
      .filter((g) => g.kind === 'midYear' && g.weight > 0 && g.value >= 1 && g.value <= 5)
      .map((g) => ({ value: g.value, w: g.weight / 100 }));
    if (base.length === 0) return [];
    const needed5 = howManyNeeded(5, base, goal);
    if (needed5 < 0 || needed5 > MAX_NEEDED) return [];

    const plans = [];
    let calls = 0;
    const allowed = (grade) => grade > goal;

    function generate(gradeToAdd, max, cur, plan) {
      if (++calls > MAX_CALLS || plans.length >= MAX_PLANS) return;
      if (cur.avg >= goal) { plans.push(plan); return; }
      if (!allowed(gradeToAdd)) return;
      for (let i = max; i >= 0; i--) {
        const newPlan = plan.concat(Array(i).fill(gradeToAdd));
        const newAvg = { avg: (cur.avg * cur.n + gradeToAdd * i) / (cur.n + i), n: cur.n + i };
        const newN = howManyNeeded(
          gradeToAdd - 1,
          base.concat(newPlan.map((v) => ({ value: v, w: 1 }))),
          goal,
        );
        generate(gradeToAdd - 1, newN, newAvg, newPlan);
      }
    }

    generate(5, needed5, { avg: averageEvals(base), n: weightSum(base) }, []);

    let out = plans.map((plan) => {
      const sum = plan.reduce((a, b) => a + b, 0);
      const avg = plan.length ? sum / plan.length : 0;
      const sigma = plan.length
        ? Math.sqrt(plan.reduce((a, v) => a + (v - avg) ** 2, 0) / plan.length)
        : 0;
      return { plan, avg, sigma };
    });
    // Szűrők "agresszió nélkül", mint a Dartban.
    if (out.some((p) => p.plan.length < 30)) out = out.filter((p) => p.plan.length < 30);
    if (out.some((p) => p.sigma > 1)) out = out.filter((p) => p.sigma > 1);
    return out;
  }

  /**
   * Ajánlott terv, mint a Tinta goal_track_popup.dart-ban: rendezés a
   * (2*cél+5)/3 célponttól mért távolság szerint, az ajánlott az első
   * nem egyforma jegyes (sigma > 0) terv, ha van ilyen.
   */
  function rankPlans(goal, plans) {
    const target = (2 * goal + 5) / 3;
    const sorted = [...plans].sort((a, b) => Math.abs(a.avg - target) - Math.abs(b.avg - target));
    const single = sorted.every((p) => p.sigma === 0);
    const recommended = sorted.find((p) => single || p.sigma > 0) || null;
    return { recommended, others: sorted.filter((p) => p !== recommended) };
  }

  const api = { planGoal, rankPlans };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(globalThis.TintaExt, api);
})();

// Jegyhatás: a Tinta folio/lib/helpers/grade_insights.dart átültetése.
(function () {
  // Évközi, súly > 0, 1..5 – ugyanaz a halmaz, amiből az átlag számol.
  const counted = (grades) =>
    grades.filter((g) => g.kind === 'midYear' && g.weight > 0 && g.value >= 1 && g.value <= 5);

  function byDateThenId(a, b) {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  }

  /** Súlyozott évközi átlag; 0, ha nincs jegy. */
  function average(grades) {
    let sum = 0, w = 0;
    for (const g of counted(grades)) { sum += g.value * g.weight / 100; w += g.weight / 100; }
    return w === 0 ? 0 : sum / w;
  }

  /** Map<id, {before, after, delta}>; az első számolt jegy kimarad. */
  function gradeImpacts(grades) {
    const list = counted(grades).sort(byDateThenId);
    const out = new Map();
    let sum = 0, weights = 0;
    for (const g of list) {
      const w = g.weight / 100;
      const before = weights === 0 ? null : sum / weights;
      sum += g.value * w;
      weights += w;
      if (before !== null) {
        const after = sum / weights;
        out.set(g.id, { before, after, delta: after - before });
      }
    }
    return out;
  }

  /** Futó átlag minden jegy után (időrendben), maxPoints pontra mintavételezve (Dart: averageTrend). */
  function averageTrend(grades, maxPoints = 12) {
    const list = counted(grades).sort(byDateThenId);
    if (list.length < 2) return [];
    const running = [];
    let sum = 0, w = 0;
    for (const g of list) { sum += g.value * g.weight / 100; w += g.weight / 100; running.push(sum / w); }
    if (running.length <= maxPoints) return running;
    const n = running.length;
    return Array.from({ length: maxPoints }, (_, i) => running[Math.round((i * (n - 1)) / (maxPoints - 1))]);
  }

  const comma = (v) => v.toFixed(2).replace('.', ',');

  /** "+0,21", "−0,15" (igazi mínuszjel), "±0,00". */
  function formatImpact(delta) {
    if (Math.abs(delta) < 0.005) return '±0,00';
    return (delta > 0 ? '+' : '−') + comma(Math.abs(delta));
  }

  /** "4,33"; 0 (nincs jegy) -> "–". */
  const formatAverage = (v) => (v === 0 ? '–' : comma(v));

  const api = { gradeImpacts, formatImpact, formatAverage, average, averageTrend };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(globalThis.TintaExt, api);
})();

const test = require('node:test');
const assert = require('node:assert/strict');
const { gradeImpacts, formatImpact, formatAverage, average } = require('../src/core/impact.js');

const g = (id, value, weight = 100, date = '2026-09-01', kind = 'midYear') =>
  ({ id, value, weight, date, kind, mode: '', topic: '' });

test('második jegy hatása, az elsőnek nincs', () => {
  const m = gradeImpacts([g('a', 4, 100, '2026-09-01'), g('b', 2, 100, '2026-09-02')]);
  assert.equal(m.has('a'), false);
  const b = m.get('b');
  assert.equal(b.before, 4);
  assert.equal(b.after, 3);
  assert.equal(b.delta, -1);
});

test('200-as súly', () => {
  const m = gradeImpacts([g('a', 5, 100, '2026-09-01'), g('b', 1, 200, '2026-09-02')]);
  assert.ok(Math.abs(m.get('b').after - 7 / 3) < 1e-9);
});

test('0 súlyú és nem évközi jegy kimarad', () => {
  const m = gradeImpacts([
    g('a', 4, 100, '2026-09-01'), g('z', 1, 0, '2026-09-02'),
    g('f', 1, 100, '2026-09-03', 'halfYear'), g('b', 5, 100, '2026-09-04'),
  ]);
  assert.deepEqual([...m.keys()], ['b']);
  assert.equal(m.get('b').before, 4);
});

test('egyetlen jegynél nincs hatás (nincs NaN)', () => {
  assert.equal(gradeImpacts([g('a', 3)]).size, 0);
  assert.equal(gradeImpacts([]).size, 0);
});

test('rendezés dátum, majd id szerint', () => {
  const m = gradeImpacts([g('b', 2, 100, '2026-09-01'), g('a', 4, 100, '2026-09-01')]);
  assert.deepEqual([...m.keys()], ['b']);
  assert.equal(m.get('b').before, 4);
});

test('formatImpact', () => {
  assert.equal(formatImpact(0.004), '±0,00');
  assert.equal(formatImpact(-0.004), '±0,00');
  assert.equal(formatImpact(0.21), '+0,21');
  assert.equal(formatImpact(-0.15), '−0,15');
});

test('formatAverage és average', () => {
  assert.equal(formatAverage(0), '–');
  assert.equal(formatAverage(4.333), '4,33');
  assert.equal(average([g('a', 5), g('b', 2, 200), g('c', 1, 100, 'x', 'endYear')]), 3);
  assert.equal(average([]), 0);
});

const { averageTrend } = require('../src/core/impact.js');
test('averageTrend: futó átlag időrendben, legfeljebb maxPoints pont, az utolsó a mostani átlag', () => {
  assert.deepEqual(averageTrend([g('a', 5)]), []);
  assert.deepEqual(averageTrend([g('b', 3, 100, '2026-09-02'), g('a', 5, 100, '2026-09-01')]), [5, 4]);
  const many = Array.from({ length: 30 }, (_, i) => g(String(i), (i % 5) + 1, 100, `2026-09-${String(i + 1).padStart(2, '0')}`));
  const t = averageTrend(many, 12);
  assert.equal(t.length, 12);
  assert.equal(t[0], 1);
  assert.ok(Math.abs(t[11] - average(many)) < 1e-9);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { planGoal } = require('../src/core/goal.js');

const g = (value, weight = 100, kind = 'midYear') =>
  ({ id: String(Math.random()), value, weight, date: '2026-09-01', kind, mode: '', topic: '' });

const avgWith = (grades, plan) => {
  let s = 0, w = 0;
  for (const x of grades) if (x.kind === 'midYear') { s += x.value * x.weight / 100; w += x.weight / 100; }
  for (const p of plan) { s += p; w += 1; }
  return s / w;
};

test('már elérted', () => {
  assert.deepEqual(planGoal(4, [g(5)]).map((p) => p.plan), [[]]);
});

test('egy ötös kell', () => {
  assert.ok(planGoal(4, [g(3)]).some((p) => p.plan.join() === '5'));
});

test('elérhetetlen', () => {
  assert.deepEqual(planGoal(5, [g(4)]), []);
});

test('súlyozott', () => {
  const grades = [g(2, 200)];
  const plans = planGoal(3, grades);
  assert.ok(plans.length > 0);
  for (const p of plans) assert.ok(avgWith(grades, p.plan) >= 3 - 1e-9);
});

test('nem évközi jegy nem számít', () => {
  assert.deepEqual(planGoal(4, [g(5), g(1, 100, 'halfYear')]).map((p) => p.plan), [[]]);
});

test('jegy nélkül nem dob hibát', () => {
  assert.doesNotThrow(() => planGoal(4, []));
});

test('minden terv eléri a célt', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 20; k++) {
    const grades = Array.from({ length: 1 + Math.floor(rnd() * 8) },
      () => g(1 + Math.floor(rnd() * 5), [50, 100, 200][Math.floor(rnd() * 3)]));
    const goal = Math.round((2 + rnd() * 2.8) * 100) / 100;
    for (const p of planGoal(goal, grades)) {
      assert.ok(avgWith(grades, p.plan) >= goal - 1e-9, `goal ${goal} plan ${p.plan}`);
    }
  }
});

const { rankPlans } = require('../src/core/goal.js');

test('rankPlans: a (2*cél+5)/3-hoz legközelebbi, nem egyforma jegyes terv az ajánlott', () => {
  const plans = [
    { plan: [5, 5], avg: 5, sigma: 0 },
    { plan: [5, 3], avg: 4, sigma: 1 },
    { plan: [4, 4, 4], avg: 4, sigma: 0 },
    { plan: [5, 2], avg: 3.5, sigma: 1.5 },
  ];
  const r = rankPlans(3.5, plans); // célpont (7+5)/3 = 4
  assert.deepEqual(r.recommended.plan, [5, 3]);
  assert.equal(r.others.length, 3);
  assert.ok(!r.others.includes(r.recommended));
});

test('rankPlans: ha mind egyforma jegyes, az is lehet ajánlott; üresnél null', () => {
  assert.deepEqual(rankPlans(4, [{ plan: [5], avg: 5, sigma: 0 }]).recommended.plan, [5]);
  assert.equal(rankPlans(4, []).recommended, null);
});

test('nem fagy le: 30 darab 1-es, 4,999-es cél', () => {
  const ones = Array.from({ length: 30 }, () => g(1));
  const t = Date.now();
  const plans = planGoal(4.999, ones);
  assert.ok(Date.now() - t < 500, `${Date.now() - t} ms`);
  assert.deepEqual(plans, []);
});

test('nem fagy le: 30 darab 1-es, 1,99-es cél, és van terv', () => {
  const ones = Array.from({ length: 30 }, () => g(1));
  const t = Date.now();
  const plans = planGoal(1.99, ones);
  assert.ok(Date.now() - t < 500, `${Date.now() - t} ms`);
  assert.ok(plans.length > 0);
  for (const p of plans) assert.ok(avgWith(ones, p.plan) >= 1.99 - 1e-9);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { greeting, firstName, longDate, gradeColorClass } = require('../src/shell/util.js');

test('greeting napszak szerint', () => {
  assert.equal(greeting(6), 'Jó reggelt');
  assert.equal(greeting(12), 'Szép napot');
  assert.equal(greeting(19), 'Jó estét');
  assert.equal(greeting(23), 'Jó éjszakát');
  assert.equal(greeting(2), 'Jó éjszakát');
});

test('firstName: a magyar névsorrendben az utolsó tag', () => {
  assert.equal(firstName('Kiss Anna'), 'Anna');
  assert.equal(firstName('  Dr. Nagy  Péter Pál '), 'Pál');
  assert.equal(firstName(''), '');
  assert.equal(firstName(null), '');
});

test('longDate az app formájában', () => {
  assert.equal(longDate(new Date(2026, 10, 28)), 'Szombat, nov. 28.');
  assert.equal(longDate(new Date(2026, 9, 26)), 'Hétfő, okt. 26.');
  assert.equal(longDate(new Date(2027, 4, 3)), 'Hétfő, máj. 3.');
});

test('gradeColorClass', () => {
  assert.equal(gradeColorClass(5), 'g5');
  assert.equal(gradeColorClass('3'), 'g3');
  assert.equal(gradeColorClass(7), 'gx');
  assert.equal(gradeColorClass('A'), 'gx');
});

const { isoWeek } = require('../src/shell/util.js');
test('isoWeek (hétfőtől)', () => {
  assert.equal(isoWeek(new Date(2026, 10, 23)), 48);
  assert.equal(isoWeek(new Date(2026, 10, 29)), 48);
  assert.equal(isoWeek(new Date(2026, 10, 30)), 49);
  assert.equal(isoWeek(new Date(2027, 0, 1)), 53);
  assert.equal(isoWeek(new Date(2027, 0, 4)), 1);
});

test('firstName: zárójeles kiegészítés nélkül (szülői fiók)', () => {
  // A KRÉTA szülői fiókban: "Gyerek Neve (Szülő Neve)" – a bejelentkezett szülőt köszöntjük.
  assert.equal(firstName('Teszt Elek (Teszt Ilona)'), 'Ilona');
  assert.equal(firstName('Nagy Péter)'), 'Péter');
  assert.equal(firstName('Kiss Anna'), 'Anna');
});

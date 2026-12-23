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

const { splitMenu } = require('../src/shell/util.js');
const NOTES = { label: 'Feljegyzések', href: '/TanuloErtekeles/InformaciokFeljegyzesek' };
const TESTS = { label: 'Bejelentett számonkérések', href: '/Tanulo/TanuloBejelentettSzamonkeresek' };
const rare = (n) => Array.from({ length: n }, (_, i) => ({ label: `Ritka ${i}`, href: `/Ritka/${i}` }));

test('splitMenu: a gyakori oldalak kint vannak, a ritkák a Többben', () => {
  const m = splitMenu([...rare(4), NOTES, TESTS]);
  assert.deepEqual(m.main.map((x) => x.label), ['Számonkérések', 'Feljegyzések']);
  assert.deepEqual(m.main.map((x) => x.icon), ['exam', 'note']);
  assert.equal(m.more.length, 4);
});

test('splitMenu: pár ritka oldalért nincs külön Több menü', () => {
  const m = splitMenu([NOTES, ...rare(3)]);
  assert.equal(m.more.length, 0);
  assert.deepEqual(m.main.map((x) => x.label), ['Feljegyzések', 'Ritka 0', 'Ritka 1', 'Ritka 2']);
  assert.ok(m.main.every((x) => x.icon));
});

test('splitMenu: a cím kis- és nagybetűje nem számít, üres menü sem baj', () => {
  assert.equal(splitMenu([...rare(4), { label: 'X', href: '/tanuloertekeles/informaciokfeljegyzesek' }]).main.length, 1);
  assert.deepEqual(splitMenu([]), { main: [], more: [] });
});

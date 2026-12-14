const test = require('node:test');
const assert = require('node:assert/strict');
const { parseGradesResponse } = require('../src/core/parse.js');
const fake = require('./fixtures/grades-fake.json');

const subjects = parseGradesResponse(fake);
const math = subjects.find((s) => s.name === 'Matematika');
const music = subjects.find((s) => s.name.startsWith('Ének'));

test('kihagyja a Magatartás/Szorgalom sort', () => {
  assert.equal(subjects.length, 2);
  assert.ok(!subjects.some((s) => s.name.includes('Magatartás')));
});

test('"-" és "%" értéket nem vesz jegynek', () => {
  assert.deepEqual(music.grades.map((g) => g.id), ['7', '8']);
});

test('dekódolja az entitásokat', () => {
  assert.equal(music.name, 'Ének-zene <b>');
  assert.equal(math.grades.find((g) => g.id === '2').mode, 'Témazáró');
});

test('az I oszlop halfYear, a II endYear, a többi midYear', () => {
  assert.equal(math.grades.find((g) => g.id === '4').kind, 'halfYear');
  assert.equal(music.grades.find((g) => g.id === '8').kind, 'endYear');
  assert.equal(math.grades.find((g) => g.id === '1').kind, 'midYear');
});

test('a súlyt számmá alakítja', () => {
  const w = (id) => [...math.grades, ...music.grades].find((g) => g.id === id).weight;
  assert.equal(w('2'), 200);
  assert.equal(w('3'), 100);
  assert.equal(w('7'), 100);
});

test('a dátumot ISO-ra alakítja', () => {
  assert.equal(math.grades.find((g) => g.id === '1').date, '2026-09-15');
});

test('átlagok és téma', () => {
  assert.equal(math.krétaAverage, 3.67);
  assert.equal(music.classAverage, null);
  assert.equal(math.grades[0].topic, 'Gyakorlás');
  assert.equal(math.grades[0].value, 4);
});

test('null-t ad, ha nincs Data tömb', () => {
  assert.equal(parseGradesResponse({}), null);
  assert.equal(parseGradesResponse(null), null);
});

test('a "-" téma üresnek számít', () => {
  const j = { Data: [{ TantargyNev: 'X', Szeptember: "<span data-tanuloertekelesid='1' data-datum='2026.09.01.' data-suly='100%' data-tipusmod='Házi feladat' data-ertekelestema='Téma: -'>5</span>" }] };
  assert.equal(parseGradesResponse(j)[0].grades[0].topic, '');
});

test('valódi KRÉTA web formátum: "Súly: 200%", szóközös dátum, HTML-entitás', () => {
  const span = (id, v, w, mod) => `<span data-tanuloertekelesid='${id}' data-datum='2026. 11. 19.' data-modosithato='False' class='kendoTooltip tanuloErtekelesKendoTooltip' data-ertekelonyomtatasinev='Kital&#225;lt Tan&#225;r' data-ertekelestema='Téma: -' data-tipusmod='${mod}' data-suly='Súly: ${w}%' data-tanuloertekeles='${v}'>${v}</span>`;
  const j = { Data: [{ TantargyNev: 'Matematika', Atlag: 4,
    Szeptember: span('1', 3, 100, 'Gyakorlati feladat'),
    Oktober: span('2', 3, 100, '&#205;r&#225;sbeli dolgozat'),
    November: span('3', 5, 200, '&#205;r&#225;sbeli t&#233;maz&#225;r&#243; dolgozat') }] };
  const [s] = parseGradesResponse(j);
  assert.deepEqual(s.grades.map((g) => g.weight), [100, 100, 200]);
  assert.equal(s.grades[2].date, '2026-11-19');
  assert.equal(s.grades[2].mode, 'Írásbeli témazáró dolgozat');
  const { average } = require('../src/core/impact.js');
  assert.equal(average(s.grades), 4);
});

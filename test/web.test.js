const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../src/core/web-parse.js');

test('kretaDate: ISO és /Date(ms)/ is', () => {
  assert.equal(W.kretaDate('2026-11-30T00:00:00'), '2026-11-30');
  assert.equal(W.kretaDate('2026. 11. 30.'), '2026-11-30');
  const ms = new Date(2026, 10, 30, 8, 0).getTime();
  assert.equal(W.kretaDate(`/Date(${ms})/`), '2026-11-30');
  assert.equal(W.kretaDate(''), '');
  assert.equal(W.kretaDate(null), '');
});

test('parseTimetable: órák, elmaradt, helyettesítés, különleges nap', () => {
  const ev = [
    { start: '2026-11-23T08:00:00', end: '2026-11-23T08:45:00', oraType: 2, title: 'Matematika-10.A\nKiss Anna\n(32)', Tantargy: 'Matematika', hasHaziFeladat: true, Tema: 'Függvények' },
    { start: '2026-11-23T09:00:00', end: '2026-11-23T09:45:00', oraType: 6, title: 'Fizika\nNagy Béla\n(14)' },
    { start: '2026-11-24T10:00:00', end: '2026-11-24T10:45:00', oraType: 2, title: 'Kémia\nHelyettes Huba\n(7)', helyettesitoId: 5, hasBejelentettSzamonkeres: true, Tema: 'Témazáró' },
    { start: '2026-11-25T00:00:00', end: '2026-11-26T00:00:00', oraType: 5, title: 'Tanítás nélküli munkanap', allDay: true },
    { start: 'x', oraType: 99 },
  ];
  const l = W.parseTimetable(ev);
  assert.equal(l.length, 4);
  assert.deepEqual(
    { d: l[0].date, s: l[0].start, e: l[0].end, sub: l[0].subject, t: l[0].teacher, r: l[0].room, hw: l[0].hasHomework, topic: l[0].topic },
    { d: '2026-11-23', s: '08:00', e: '08:45', sub: 'Matematika', t: 'Kiss Anna', r: '32', hw: true, topic: 'Függvények' });
  assert.equal(l[1].cancelled, true);
  assert.equal(l[1].subject, 'Fizika');
  assert.equal(l[2].substituted, true);
  assert.equal(l[2].hasTest, true);
  assert.equal(l[3].allDay, true);
  assert.equal(l[3].subject, 'Tanítás nélküli munkanap');
});

test('parseTimetable: nem tömb -> []', () => {
  assert.deepEqual(W.parseTimetable(null), []);
  assert.deepEqual(W.parseTimetable({}), []);
});

test('parseAbsences', () => {
  const a = W.parseAbsences({ Data: [
    { MulasztasDatum: '2026-11-20T00:00:00', Oraszam: 3, Targy: 'Fizika', Tema: 'Mozgás', MulasztasTipus: 1500, MulasztasTipus_DNAME: 'Hiányzás', Igazolt_BOOL: true, IgazolasTipus_DNAME: 'Orvosi igazolás' },
    { MulasztasDatum: '2026-11-21T00:00:00', Oraszam: 1, Targy: 'Kémia', MulasztasTipus: 1499, MulasztasTipus_DNAME: 'Késés', Igazolt_BOOL: false, IgazolasTipus: 7, KesesPercben: 6 },
    { MulasztasDatum: '2026-11-22T00:00:00', Oraszam: 2, Targy: 'Angol', MulasztasTipus: 1500, Igazolt_BOOL: false, IgazolasTipus: null },
  ] });
  assert.equal(a.length, 3);
  assert.deepEqual([a[0].status, a[1].status, a[2].status], ['justified', 'unjustified', 'pending']);
  assert.deepEqual([a[0].kind, a[1].kind], ['absence', 'late']);
  assert.equal(a[1].minutes, 6);
  assert.equal(a[0].date, '2026-11-20');
  assert.equal(a[0].lesson, '3');
  assert.equal(W.parseAbsences({}), null);
});

test('parseHomework', () => {
  const h = W.parseHomework({ Data: [
    { TantargyNev: 'Magyar', TanarNeve: 'Minta Tanár', HaziFeladatSzoveg: 'Olvasd el&#58; <b>1–3.</b> fejezet<br>Jegyzet!', HaziFeladatTenylegesRogzitesDatuma: '2026-11-26T00:00:00', HaziFeladatHatarido: '2026-11-30T00:00:00' },
  ] });
  assert.equal(h.length, 1);
  assert.equal(h[0].subject, 'Magyar');
  assert.equal(h[0].teacher, 'Minta Tanár');
  assert.equal(h[0].due, '2026-11-30');
  assert.equal(h[0].created, '2026-11-26');
  assert.equal(h[0].text, 'Olvasd el: 1–3. fejezet\nJegyzet!');
  assert.equal(W.parseHomework(null), null);
});

test('weekRange: hétfőtől vasárnapig', () => {
  assert.deepEqual(W.weekRange(new Date(2026, 10, 28)), { start: '2026-11-23', end: '2026-11-29' });
  assert.deepEqual(W.weekRange(new Date(2026, 10, 23)), { start: '2026-11-23', end: '2026-11-29' });
  assert.deepEqual(W.weekRange(new Date(2026, 10, 29)), { start: '2026-11-23', end: '2026-11-29' });
});

test('parseMessageList', () => {
  const l = W.parseMessageList([
    { azonosito: 11, uzenetFeladoNev: 'Minta Tanár', uzenetKuldesDatum: '2026-11-24T17:30:00', uzenetTargy: 'Konzultáció', isElolvasva: false, hasCsatolmany: true },
    { azonosito: 12, uzenetFeladoNev: 'KRÉTA', uzenetKuldesDatum: '2026-11-25T08:05:00', uzenetTargy: '', isElolvasva: true },
  ]);
  assert.equal(l.length, 2);
  assert.deepEqual(l[0], { id: '12', sender: 'KRÉTA', date: '2026-11-25', time: '08:05', subject: '(nincs tárgy)', read: true, hasAttachment: false });
  assert.equal(l[1].read, false);
  assert.equal(l[1].hasAttachment, true);
  assert.equal(W.parseMessageList({}), null);
});

test('parseMessage', () => {
  const m = W.parseMessage({ uzenet: { feladoNev: 'Minta Tanár', feladoTitulus: 'tanár', kuldesDatum: '2026-11-24T17:30:00', targy: 'Konzultáció', szoveg: '<p>Szia!</p><p>Holnap <b>8-kor</b>.</p>', csatolmanyok: [{ azonosito: 5, fajlNev: 'tetelek.pdf' }, { nev: 'kep.png' }] } });
  assert.deepEqual(m, { sender: 'Minta Tanár (tanár)', date: '2026-11-24', time: '17:30', subject: 'Konzultáció', text: 'Szia!\nHolnap 8-kor.', attachments: [{ id: '5', name: 'tetelek.pdf' }, { id: '', name: 'kep.png' }] });
});

test('csatolmány: letöltési cím és fájltípus', () => {
  assert.equal(W.attachmentPath('97166307'), '/api/v1/dokumentumok/uzenetek/97166307');
  assert.equal(W.attachmentPath('../x'), null);
  assert.equal(W.attachmentPath(''), null);
  assert.equal(W.attachmentMime('gála meghívó.PNG'), 'image/png');
  assert.equal(W.attachmentMime('a.jpeg'), 'image/jpeg');
  assert.equal(W.attachmentMime('tetelek.pdf'), 'application/pdf');
  assert.equal(W.attachmentMime('valami.docx'), 'application/octet-stream');
  assert.equal(W.isImageAttachment('kep.webp'), true);
  assert.equal(W.isImageAttachment('kep.svg'), false);
  assert.equal(W.parseMessage(null), null);
});

test('parseTimetable: azonosítók a részletekhez', () => {
  const l = W.parseTimetable([
    { id: 9001, start: '2026-11-23T08:00:00', end: '2026-11-23T08:45:00', oraType: 2, title: 'Kémia-10.A\nKiss Anna\n(7)', hasBejelentettSzamonkeres: true, BejelentettSzamonkeresIdList: ['ab-1'] },
  ]);
  assert.equal(l[0].id, '9001');
  assert.deepEqual(l[0].testIds, ['ab-1']);
  assert.equal(l[0].group, 'Kémia-10.A');
});

test('kretaTabDate: a KRÉTA fülének dátumformája', () => {
  assert.equal(W.kretaTabDate('2026-11-23'), '2026. 11. 23. 0:00:00');
});

test('findTest: azonosító, vagy nap + óra + tárgy alapján', () => {
  const lesson = { date: '2026-11-25', subject: 'Szakmai angol', group: 'Szakmai angol-10.A Informatika 1', testIds: ['999'] };
  const items = [
    { Uid: '1', SzamonkeresDatuma: '2026-11-20T00:00:00', Oraszam: 3, TantargyNev: 'Szakmai angol', SzamonkeresMegnevezese: 'Rossz' },
    { Uid: '2', SzamonkeresDatuma: '2026-11-25T00:00:00', Oraszam: 3, TantargyNev: 'Szakmai angol', SzamonkeresMegnevezese: 'Mozgás és erők', SzamonkeresModja_DNAME: 'Írásbeli dolgozat' },
  ];
  assert.deepEqual(W.findTest(items, lesson, 3), { name: 'Mozgás és erők', mode: 'Írásbeli dolgozat' });
  assert.deepEqual(W.findTest([{ Uid: 999, SzamonkeresMegnevezese: 'Id szerint' }], lesson, 3), { name: 'Id szerint', mode: '' });
  assert.equal(W.findTest(items, { ...lesson, date: '2026-12-01' }, 3), null);
});

test('findAbsence: nap + óraszám', () => {
  const abs = [{ date: '2026-11-25', lesson: '3', typeName: 'Hiányzás', status: 'justified', kind: 'absence', minutes: 0 },
    { date: '2026-11-25', lesson: '4', typeName: 'Késés', status: 'pending', kind: 'late', minutes: 5 }];
  assert.equal(W.absenceText(abs, '2026-11-25', 3), 'Hiányzás · igazolt');
  assert.equal(W.absenceText(abs, '2026-11-25', 4), 'Késés (5 perc) · igazolásra vár');
  assert.equal(W.absenceText(abs, '2026-11-25', 1), '–');
});

test('élő KRÉTA-mezőnevek (2026-11-28): számonkérés és óraszám', () => {
  const items = [{ ID: '900002', SzamonkeresDatuma: '2026-11-23T00:00:00', Oraszam: 7, TargyNev: 'Állampolgári ismeret', ErtekelesModNev: 'Írásbeli dolgozat', SzamonkeresMegnevezes: 'Alkotmány' },
    { ID: '22577', SzamonkeresDatuma: '2026-10-06T00:00:00', Oraszam: 4, TargyNev: 'Matematika', ErtekelesModNev: 'Írásbeli dolgozat', SzamonkeresMegnevezes: null }];
  const [l] = W.parseTimetable([{ id: 900001, start: '2026-11-23T13:55:00', end: '2026-11-23T14:40:00', oraType: 2, hanyadikora: 7, title: 'Állampolgári ismeret-10.A\nPélda Tanárnő\n(32)', Tantargy: 'Állampolgári ismeret', Tema: 'Dolgozat', hasBejelentettSzamonkeres: true, BejelentettSzamonkeresIdList: [900002] }]);
  assert.equal(l.lessonNo, 7);
  assert.deepEqual(W.findTest(items, l, l.lessonNo), { name: 'Alkotmány', mode: 'Írásbeli dolgozat' });
  const math = { date: '2026-10-06', subject: 'Matematika', testIds: [] };
  assert.deepEqual(W.findTest(items, math, 4), { name: '', mode: 'Írásbeli dolgozat' });
});

test('dayPlan: ma, ha van még óra; különben a következő tanítási nap', () => {
  const L = (date, start, end, extra = {}) => ({ date, start, end, allDay: false, subject: 'X', cancelled: false, ...extra });
  const lessons = [L('2026-11-27', '08:00', '08:45'), L('2026-11-27', '13:00', '13:45'), L('2026-11-30', '08:00', '08:45'), L('2026-11-30', '09:00', '09:45')];
  const fri10 = new Date(2026, 10, 27, 10, 0);
  let p = W.dayPlan(lessons, fri10);
  assert.equal(p.date, '2026-11-27'); assert.equal(p.when, 'today');
  assert.equal(p.next.start, '13:00'); assert.equal(p.current, null);
  p = W.dayPlan(lessons, new Date(2026, 10, 27, 8, 10));
  assert.equal(p.current.start, '08:00'); assert.equal(p.next.start, '13:00');
  p = W.dayPlan(lessons, new Date(2026, 10, 27, 15, 0));
  assert.equal(p.date, '2026-11-30'); assert.equal(p.when, 'later'); assert.equal(p.next.start, '08:00');
  p = W.dayPlan(lessons, new Date(2026, 10, 29, 12, 0));
  assert.equal(p.date, '2026-11-30'); assert.equal(p.when, 'tomorrow');
  assert.equal(W.dayPlan([], fri10), null);
  p = W.dayPlan([L('2026-11-27', '13:00', '13:45', { cancelled: true }), L('2026-11-27', '14:00', '14:45')], fri10);
  assert.equal(p.next.start, '14:00');
});

test('readTanuloIdFromHtml', () => {
  assert.equal(W.readTanuloIdFromHtml('<input type="hidden" id="TanuloId" name="TanuloId" value="772481">'), '772481');
  assert.equal(W.readTanuloIdFromHtml("<input value='55' id='TanuloId'>"), '55');
  assert.equal(W.readTanuloIdFromHtml('<p>nincs</p>'), null);
});

test('mapListRows: feljegyzés, tanóra, számonkérés, igazolás, közösségi szolgálat', () => {
  const f = W.mapListRows('feljegyzesek', [{ Datum: '2026-11-24T00:00:00', Tipus_DNAME: 'Elektronikus üzenet', TanarElotagNelkul: 'Rendszerüzenet', Cim: 'Felmérés', Tartalom: 'Tisztelt Szülő!<br>Szöveg' }]);
  assert.deepEqual(f[0], { date: '2026-11-24', title: 'Felmérés', sub: 'Elektronikus üzenet · Rendszerüzenet', text: 'Tisztelt Szülő!\nSzöveg', tag: '', end: '' });
  const t = W.mapListRows('tanorak', [{ Datum: '2026-11-27T00:00:00', OraSorsz: 6, TargyNev: 'Szerverek', Tema: '', TanarNevElotagNelkul: 'Kitalált Tanár', HelyNev: '14' }]);
  assert.deepEqual(t[0], { date: '2026-11-27', title: 'Szerverek', sub: 'Kitalált Tanár', text: '', tag: '6. óra', end: '14' });
  const sz = W.mapListRows('szamonkeresek', [{ SzamonkeresDatuma: '2026-11-25T00:00:00', Oraszam: 3, TargyNev: 'Szakmai angol', TanarNev: 'K. A.', ErtekelesModNev: 'Írásbeli dolgozat', SzamonkeresMegnevezes: 'Szókincs' }]);
  assert.deepEqual(sz[0], { date: '2026-11-25', title: 'Szakmai angol', sub: 'Írásbeli dolgozat · Szókincs', text: '', tag: '3. óra', end: 'K. A.' });
  const ig = W.mapListRows('igazolasok', [{ Kezdete: '2026-11-02T00:00:00', Vege: '2026-11-03T00:00:00', IgazolasTipusa_DNAME: 'Orvosi', Megjegyzes: 'láz' }]);
  assert.equal(ig[0].title, 'Orvosi'); assert.equal(ig[0].end, '2026-11-02 – 2026-11-03'); assert.equal(ig[0].text, 'láz');
  const k = W.mapListRows('kozossegi', [{ IntervallumKezdete: '2026-10-01T00:00:00', IntervallumVege: '2026-10-02T00:00:00', TeljesitesiHelye: 'Könyvtár', Oraszam: 5, KozossegiSzolgalatTipusa_DNAME: 'Kulturális' }]);
  assert.equal(k[0].title, 'Könyvtár'); assert.equal(k[0].tag, '5 óra'); assert.equal(k[0].sub, 'Kulturális');
  assert.deepEqual(W.mapListRows('tanorak', null), null);
});

test('üzenetműveletek: jelölés, kuka, küldés, címzettek', () => {
  assert.deepEqual(W.markReadBody(['11', 12], true), { isOlvasott: true, postaladaElemAzonositoLista: [11, 12] });
  assert.deepEqual(W.trashBody(['7'], false), { isKuka: false, postaladaElemAzonositoLista: [7] });
  const types = [{ azonosito: 1, kod: 'TANAR', rovidNev: 'Tanár', nev: 'Tanár', leiras: 'Tanár' }, { azonosito: 2, kod: 'IGAZGATOSAG', rovidNev: 'Ig.', nev: 'Igazgatóság', leiras: 'Igazgatóság' }];
  assert.deepEqual(W.allowedRecipientCodes([]), []);
  assert.deepEqual(W.allowedRecipientCodes([{ kod: 'TANAR' }, { kod: 'X' }]), ['TANAR']);
  const rs = W.buildRecipients(types, ['TANAR', 'IGAZGATOSAG'], [{ kretaAzonosito: 5, nev: 'Kiss Anna' }], [{ kretaAzonosito: 9, nev: 'Igazgató Úr' }]);
  assert.deepEqual(rs.map((r) => r.label), ['Igazgató Úr (Igazgatóság)', 'Kiss Anna (Tanár)']);
  assert.deepEqual(rs[1].json, { azonosito: 5, kretaAzonosito: 5, nev: 'Kiss Anna', tipus: { azonosito: 1, kod: 'TANAR', leiras: 'Tanár', nev: 'Tanár', rovidNev: 'Tanár' } });
  assert.deepEqual(W.buildRecipients(types, ['TANAR'], null, null), []);
  const b = W.buildSendBody({ recipients: [rs[1]], subject: '', text: 'Szia!', senderName: 'Teszt Elek', now: new Date('2026-11-28T10:00:00Z'), id: 12345 });
  assert.deepEqual(b, { cimzettLista: [rs[1].json], csatolmanyok: [], azonosito: 12345, feladoNev: 'Teszt Elek', feladoTitulus: 'Diák', kuldesDatum: '2026-11-28T10:00:00.000Z', targy: 'Nincs tárgy', szoveg: 'Szia!' });
});

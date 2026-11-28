const test = require('node:test');
const assert = require('node:assert/strict');
const { fetchGrades, readTanuloId } = require('../src/core/fetch.js');
const fake = require('./fixtures/grades-fake.json');

const ok = (body) => ({ ok: true, status: 200, json: async () => body });
function recorder(responses) {
  const calls = [];
  const fetchFn = async (url, opts) => { calls.push({ url, opts }); return responses.shift(); };
  return { calls, fetchFn };
}
const dataOf = (url) => JSON.parse(new URL(url).searchParams.get('data'));

test('a térkép szerinti URL-t hívja', async () => {
  const { calls, fetchFn } = recorder([ok(fake)]);
  const r = await fetchGrades({ origin: 'https://iskola.e-kreta.hu', tanuloId: '42', fetchFn });
  assert.equal(r.length, 2);
  const u = new URL(calls[0].url);
  assert.equal(u.origin + u.pathname,
    'https://iskola.e-kreta.hu/api/TanuloErtekelesByTanuloApi/GetTanuloErtekelesByTanuloGridTanuloView');
  assert.deepEqual(dataOf(calls[0].url),
    { tanuloId: '42', oktatasiNevelesiFeladatId: '7895', isOsztalyAtlagMegjelenik: 'True' });
  assert.equal(calls[0].opts.method, 'GET');
  assert.equal(calls[0].opts.credentials, 'include');
  assert.equal(calls[0].opts.headers['X-Requested-With'], 'XMLHttpRequest');
  assert.equal(calls[0].opts.headers.Accept, 'application/json, text/javascript, */*; q=0.01');
});

test('ID:0 válasznál 1160-zal újrapróbál', async () => {
  const { calls, fetchFn } = recorder([ok({ Data: [{ ID: 0 }] }), ok(fake)]);
  const r = await fetchGrades({ origin: 'https://x.e-kreta.hu', tanuloId: '1', fetchFn });
  assert.equal(calls.length, 2);
  assert.equal(dataOf(calls[1].url).oktatasiNevelesiFeladatId, '1160');
  assert.equal(r.length, 2);
});

test('HTML-válasz (lejárt munkamenet) -> null', async () => {
  const { fetchFn } = recorder([{ ok: true, status: 200, json: async () => { throw new SyntaxError('<html'); } }]);
  assert.equal(await fetchGrades({ origin: 'https://x.e-kreta.hu', tanuloId: '1', fetchFn }), null);
});

test('nem 2xx -> null', async () => {
  const { fetchFn } = recorder([{ ok: false, status: 500, json: async () => ({}) }]);
  assert.equal(await fetchGrades({ origin: 'https://x.e-kreta.hu', tanuloId: '1', fetchFn }), null);
});

test('hálózati hiba -> null', async () => {
  const fetchFn = async () => { throw new TypeError('offline'); };
  assert.equal(await fetchGrades({ origin: 'https://x.e-kreta.hu', tanuloId: '1', fetchFn }), null);
});

test('nincs tanuloId -> null, és nincs hívás', async () => {
  const { calls, fetchFn } = recorder([]);
  assert.equal(await fetchGrades({ origin: 'https://x.e-kreta.hu', tanuloId: null, fetchFn }), null);
  assert.equal(calls.length, 0);
});

test('readTanuloId', () => {
  const doc = (v) => ({ querySelector: (s) => (s === '#TanuloId' && v !== undefined ? { value: v } : null) });
  assert.equal(readTanuloId(doc('772')), '772');
  assert.equal(readTanuloId(doc('  ')), null);
  assert.equal(readTanuloId(doc(undefined)), null);
});

const { getKretaJson } = require('../src/core/fetch.js');

test('getKretaJson: GET a paraméterekkel, hiba -> null', async () => {
  const { calls, fetchFn } = recorder([ok({ Data: [1] })]);
  const r = await getKretaJson({ origin: 'https://x.e-kreta.hu', path: '/api/HianyzasokApi/GetHianyzasGrid', params: { page: 1, data: '{}' }, fetchFn });
  assert.deepEqual(r, { Data: [1] });
  const u = new URL(calls[0].url);
  assert.equal(u.pathname, '/api/HianyzasokApi/GetHianyzasGrid');
  assert.equal(u.searchParams.get('page'), '1');
  assert.equal(u.searchParams.get('data'), '{}');
  assert.ok(u.searchParams.get('_'));
  assert.equal(calls[0].opts.method, 'GET');
  assert.equal(calls[0].opts.credentials, 'include');
  const bad = recorder([{ ok: true, json: async () => { throw new Error('html'); } }]);
  assert.equal(await getKretaJson({ origin: 'https://x.e-kreta.hu', path: '/api/a/b', params: {}, fetchFn: bad.fetchFn }), null);
  const nope = recorder([]);
  assert.equal(await getKretaJson({ origin: 'https://x.e-kreta.hu', path: 'https://evil.example/api', params: {}, fetchFn: nope.fetchFn }), null);
  assert.equal(nope.calls.length, 0);
});

const { postKreta } = require('../src/core/fetch.js');
test('postKreta: JSON POST azonos domainre; idegen címre nem küld', async () => {
  const { calls, fetchFn } = recorder([{ ok: true, status: 204, text: async () => '' }]);
  const r = await postKreta({ origin: 'https://eugyintezes.e-kreta.hu', path: '/api/v1/kommunikacio/postaladaelemek/kuka', body: { a: 1 }, headers: { 'x-csrf': '1' }, fetchFn });
  assert.deepEqual(r, { ok: true, status: 204, text: '' });
  assert.equal(calls[0].opts.method, 'POST');
  assert.equal(calls[0].opts.body, '{"a":1}');
  assert.equal(calls[0].opts.headers['Content-Type'], 'application/json');
  assert.equal(calls[0].opts.headers['x-csrf'], '1');
  const bad = recorder([]);
  assert.deepEqual(await postKreta({ origin: 'https://eugyintezes.e-kreta.hu', path: 'https://evil.example/x', body: {}, fetchFn: bad.fetchFn }), { ok: false, status: 0, text: '' });
  assert.equal(bad.calls.length, 0);
  const fail = recorder([{ ok: false, status: 400, text: async () => 'UzenetKuldesEngedelyRule' }]);
  assert.deepEqual(await postKreta({ origin: 'https://eugyintezes.e-kreta.hu', path: '/api/v1/kommunikacio/uzenetek', body: {}, fetchFn: fail.fetchFn }), { ok: false, status: 400, text: 'UzenetKuldesEngedelyRule' });
});

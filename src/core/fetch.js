// Jegyek lekérése a KRÉTA web saját belső hívásával (csak GET, a
// bejelentkezett sütikkel). Bármilyen hiba esetén null: a bővítmény kimarad.
(function () {
  const PATH = '/api/TanuloErtekelesByTanuloApi/GetTanuloErtekelesByTanuloGridTanuloView';
  // A Folio extension ezt a kettőt próbálja ebben a sorrendben (iskolatípustól függhet).
  const FELADAT_IDS = ['7895', '1160'];

  const parse = () =>
    typeof module !== 'undefined'
      ? require('./parse.js').parseGradesResponse
      : globalThis.TintaExt.parseGradesResponse;

  function readTanuloId(doc) {
    const el = doc && doc.querySelector('#TanuloId');
    const v = el && typeof el.value === 'string' ? el.value.trim() : '';
    return v || null;
  }

  const onlyIdZero = (j) =>
    j && Array.isArray(j.Data) && j.Data.length === 1 && j.Data[0] && j.Data[0].ID === 0;

  async function fetchGrades({ origin, tanuloId, fetchFn = globalThis.fetch }) {
    if (!tanuloId || !origin) return null;
    try {
      let json = null;
      for (const feladatId of FELADAT_IDS) {
        const data = JSON.stringify({
          tanuloId: String(tanuloId),
          oktatasiNevelesiFeladatId: feladatId,
          isOsztalyAtlagMegjelenik: 'True',
        });
        const url = `${origin}${PATH}?sort=&group=&filter=&data=${encodeURIComponent(data)}&_=${Date.now()}`;
        const res = await fetchFn(url, {
          method: 'GET',
          credentials: 'include',
          headers: {
            Accept: 'application/json, text/javascript, */*; q=0.01',
            'X-Requested-With': 'XMLHttpRequest',
          },
        });
        if (!res || !res.ok) return null;
        json = await res.json();
        if (!onlyIdZero(json)) break;
      }
      return onlyIdZero(json) ? null : parse()(json);
    } catch (_) {
      return null;
    }
  }

  /**
   * Általános GET a KRÉTA web belső hívásaihoz. Csak azonos domainre, csak
   * "/api/..." vagy "/..." útvonalra. Bármilyen hiba -> null.
   */
  async function getKretaJson({ origin, path, params = {}, headers = {}, cacheBust = true, asText = false, fetchFn = globalThis.fetch }) {
    if (!origin || typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return null;
    try {
      const u = new URL(path, origin);
      if (u.origin !== new URL(origin).origin) return null;
      for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
      if (cacheBust) u.searchParams.set('_', String(Date.now()));
      const res = await fetchFn(u.toString(), {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json, text/javascript, */*; q=0.01', 'X-Requested-With': 'XMLHttpRequest', ...headers },
      });
      if (!res || !res.ok) return null;
      return asText ? await res.text() : await res.json();
    } catch (_) {
      return null;
    }
  }

  /**
   * JSON POST a KRÉTA belső hívásaihoz (csak az Üzenetek műveleteihez, a felhasználó
   * döntése alapján, 2026-11-28). Csak azonos domainre. Visszaad: { ok, status, text }.
   */
  async function postKreta({ origin, path, body, headers = {}, fetchFn = globalThis.fetch }) {
    const fail = { ok: false, status: 0, text: '' };
    if (!origin || typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return fail;
    try {
      const u = new URL(path, origin);
      if (u.origin !== new URL(origin).origin) return fail;
      const res = await fetchFn(u.toString(), {
        method: 'POST',
        credentials: 'include',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body),
      });
      if (!res) return fail;
      const text = await res.text().catch(() => '');
      return { ok: Boolean(res.ok), status: res.status, text };
    } catch (_) {
      return fail;
    }
  }

  const api = { fetchGrades, readTanuloId, getKretaJson, postKreta };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(globalThis.TintaExt, api);
})();

// A KRÉTA web jegyválaszának kiolvasása (lásd kreta-dev térkép: kreta-web.md).
// Tiszta függvények, DOM nélkül, hogy Node-ban is tesztelhetők legyenek.
(function () {
  // Hónap-oszlopok időrendben; "I" = félévi, "II" = év végi oszlop.
  const COLUMNS = [
    'Szeptember', 'Oktober', 'November', 'December', 'JanuarI', 'I',
    'JanuarII', 'Februar', 'Marcius', 'Aprilis', 'Majus', 'Junius',
    'Julius', 'Augusztus', 'II',
  ];
  const SKIP_SUBJECTS = ['Magatartás/Szorgalom'];

  const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

  function decode(s) {
    if (!s) return '';
    return String(s)
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
      .replace(/&([a-z]+);/gi, (m, n) => (n.toLowerCase() in NAMED ? NAMED[n.toLowerCase()] : m));
  }

  function attr(tag, name) {
    const m = tag.match(new RegExp(name + `\\s*=\\s*(?:'([^']*)'|"([^"]*)")`, 'i'));
    return m ? decode(m[1] ?? m[2]) : '';
  }

  // A KRÉTA web így küldi: "Súly: 200%". Az első számot vesszük ki belőle.
  function toWeight(s) {
    const m = String(s ?? '').replace(',', '.').match(/\d+(?:\.\d+)?/);
    const n = m ? parseFloat(m[0]) : NaN;
    return Number.isFinite(n) ? n : 100;
  }

  // "2026.09.15." vagy "2026. 09. 15." -> "2026-09-15"; ISO-t meghagy.
  function toIsoDate(s) {
    const m = String(s).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    if (!m) return '';
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }

  function kindOf(column, mode, topic) {
    if (column === 'I') return 'halfYear';
    if (column === 'II') return 'endYear';
    const t = (mode + ' ' + topic).toLowerCase();
    if (t.includes('félévi')) return 'halfYear';
    if (t.includes('évvégi') || t.includes('év végi')) return 'endYear';
    return 'midYear';
  }

  function toNumberOrNull(v) {
    const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  const SPAN = /<span\b([^>]*\bdata-tanuloertekelesid\b[^>]*)>([^<]*)<\/span>/gi;

  function parseCell(html, column) {
    const out = [];
    if (!html || typeof html !== 'string') return out;
    for (const m of html.matchAll(SPAN)) {
      const tag = m[1];
      const text = decode(m[2]).trim();
      if (!/^[1-5]$/.test(text)) continue; // "-", "75%", szöveges értékelés: nem jegy
      const mode = attr(tag, 'data-tipusmod');
      const topic = attr(tag, 'data-ertekelestema').replace(/^Téma:\s*/, '').replace(/^[-–]\s*$/, '');
      out.push({
        id: attr(tag, 'data-tanuloertekelesid'),
        value: Number(text),
        weight: toWeight(attr(tag, 'data-suly')),
        date: toIsoDate(attr(tag, 'data-datum')),
        kind: kindOf(column, mode, topic),
        mode,
        topic,
      });
    }
    return out;
  }

  /** KRÉTA web jegyválasz -> Subject[]; null, ha nem értelmezhető. */
  function parseGradesResponse(json) {
    if (!json || !Array.isArray(json.Data)) return null;
    const subjects = [];
    for (const row of json.Data) {
      const name = decode(row && row.TantargyNev).trim();
      if (!name || SKIP_SUBJECTS.includes(name)) continue;
      const grades = COLUMNS.flatMap((c) => parseCell(row[c], c));
      if (grades.length === 0) continue;
      subjects.push({
        name,
        krétaAverage: toNumberOrNull(row.Atlag),
        classAverage: toNumberOrNull(row.OsztalyAtlag),
        grades,
      });
    }
    return subjects;
  }

  const api = { parseGradesResponse, decode };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(globalThis.TintaExt, api);
})();

// Apró, tiszta segédfüggvények a Tinta-felülethez (Node-ban tesztelhetők).
(function () {
  function greeting(hour) {
    if (hour >= 5 && hour < 9) return 'Jó reggelt';
    if (hour >= 9 && hour < 18) return 'Szép napot';
    if (hour >= 18 && hour < 22) return 'Jó estét';
    return 'Jó éjszakát';
  }

  /** Magyar névsorrend: a keresztnév az utolsó tag. */
  function firstName(full) {
    let s = String(full || '');
    // Szülői fiók: "Gyerek Neve (Szülő Neve)" – a zárójeles név a bejelentkezett felhasználóé.
    const inner = s.match(/\(([^()]+)\)\s*$/);
    if (inner) s = inner[1];
    s = s.replace(/[()]/g, ' ');
    const parts = s.trim().split(/\s+/).filter(Boolean);
    return parts.length ? parts[parts.length - 1] : '';
  }

  const DAYS = ['Vasárnap', 'Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat'];
  const MONTHS = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];

  /** "Szombat, nov. 28." */
  const longDate = (d) => `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}.`;

  /** "2026-09-15" -> "szept. 15." */
  function shortDate(iso) {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}.` : '';
  }

  /** ISO 8601 hétszám (a hét hétfőn kezdődik). */
  function isoWeek(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil(((t - y0) / 86400000 + 1) / 7);
  }

  const gradeColorClass = (v) => (/^[1-5]$/.test(String(v)) ? 'g' + v : 'gx');

  const api = { greeting, firstName, longDate, shortDate, gradeColorClass, isoWeek };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(globalThis.TintaExt, api);
})();

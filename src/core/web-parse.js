// A KRÉTA web belső hívásainak kiolvasása: órarend, mulasztások, házi feladatok.
// A mezőneveket a KRÉTA-térkép írja le (kreta-dev/kreta-api-terkep/tudnivalok/kreta-web.md).
(function () {
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  /** "2026-11-30T00:00:00", "/Date(ms)/" vagy "2026. 11. 30." -> "2026-11-30". */
  function kretaDate(v) {
    if (!v) return '';
    const s = String(v);
    const ms = s.match(/\/Date\((-?\d+)/);
    if (ms) return iso(new Date(Number(ms[1])));
    const m = s.match(/(\d{4})\D{1,2}(\d{1,2})\D{1,2}(\d{1,2})/);
    return m ? `${m[1]}-${pad(m[2])}-${pad(m[3])}` : '';
  }

  /** "2026-11-23T08:00:00" -> "08:00" (helyi idő szerint, ahogy a KRÉTA küldi). */
  function hhmm(v) {
    const m = String(v || '').match(/T(\d{2}):(\d{2})/);
    return m ? `${m[1]}:${m[2]}` : '';
  }

  const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  /** HTML-szövegből sima szöveg (DOM nélkül): <br> és bekezdés -> sortörés. */
  function htmlToText(s) {
    return String(s || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h\d)>/gi, '\n')
      .replace(/<[^>]*>/g, '')
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
      .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m)
      .replace(/[ \t ]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // oraType: 5 = különleges nap (egész napos), 6 = elmaradt óra, 1-4 = óra (a Folio extension térképe szerint).
  const LESSON_TYPES = new Set([1, 2, 3, 4, 6]);

  function parseTimetable(events) {
    if (!Array.isArray(events)) return [];
    const out = [];
    for (const e of events) {
      if (!e || typeof e !== 'object') continue;
      const date = kretaDate(e.start);
      if (!date) continue;
      const parts = String(e.title || '').split('\n').map((x) => x.trim());
      if (e.oraType === 5) {
        out.push({ date, allDay: true, subject: parts[0] || 'Különleges nap', topic: e.Tema || '' });
        continue;
      }
      if (!LESSON_TYPES.has(e.oraType)) continue;
      const cancelled = e.oraType === 6 || Boolean(e.isElmaradt || e.Elmaradt) || /elmarad/i.test(e.title || '');
      out.push({
        date,
        allDay: false,
        start: hhmm(e.start),
        end: hhmm(e.end),
        subject: e.Tantargy || (parts[0] || '').replace(/-\d+\.[A-Z].*$/, '') || 'Óra',
        group: parts[0] || '',
        teacher: parts[1] || '',
        room: (parts[2] || '').replace(/[()]/g, ''),
        topic: e.Tema || '',
        cancelled,
        substituted: Boolean(e.helyettesitoId),
        hasHomework: Boolean(e.hasHaziFeladat),
        hasTest: Boolean(e.hasBejelentettSzamonkeres),
        id: e.id != null ? String(e.id) : e.ID != null ? String(e.ID) : '',
        lessonNo: Number.isFinite(Number(e.hanyadikora)) && e.hanyadikora !== null ? Number(e.hanyadikora) : null,
        testIds: Array.isArray(e.BejelentettSzamonkeresIdList) ? e.BejelentettSzamonkeresIdList.map(String) : [],
      });
    }
    return out.sort((a, b) => (a.date + (a.start || '') < b.date + (b.start || '') ? -1 : 1));
  }

  function parseAbsences(json) {
    if (!json || !Array.isArray(json.Data)) return null;
    return json.Data.map((x) => ({
      date: kretaDate(x.MulasztasDatum),
      lesson: x.Oraszam != null ? String(x.Oraszam) : '',
      subject: x.Targy || '',
      topic: x.Tema || '',
      kind: x.MulasztasTipus === 1500 ? 'absence' : x.MulasztasTipus === 1499 ? 'late' : 'other',
      typeName: x.MulasztasTipus_DNAME || '',
      // Igazolt_BOOL true = igazolt; false + van igazolástípus = igazolatlan; különben függőben.
      status: x.Igazolt_BOOL === true ? 'justified' : x.Igazolt_BOOL === false && x.IgazolasTipus != null ? 'unjustified' : 'pending',
      justification: x.IgazolasTipus_DNAME || '',
      minutes: Number(x.KesesPercben) || 0,
    }));
  }

  function parseHomework(json) {
    if (!json || !Array.isArray(json.Data)) return null;
    return json.Data.map((x) => ({
      subject: x.TantargyNev || '',
      teacher: x.TanarNeve || '',
      text: htmlToText(x.HaziFeladatSzoveg),
      created: kretaDate(x.HaziFeladatTenylegesRogzitesDatuma),
      due: kretaDate(x.HaziFeladatHatarido),
    }));
  }

  // e-Ügyintézés üzenetek (eugyintezes.e-kreta.hu/api/v1/kommunikacio/...).
  function parseMessageList(json) {
    if (!Array.isArray(json)) return null;
    return json.map((x) => ({
      id: String(x.azonosito),
      sender: x.uzenetFeladoNev || '',
      date: kretaDate(x.uzenetKuldesDatum),
      time: hhmm(x.uzenetKuldesDatum),
      subject: x.uzenetTargy || '(nincs tárgy)',
      read: Boolean(x.isElolvasva),
      hasAttachment: Boolean(x.hasCsatolmany),
    })).sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1));
  }

  function parseMessage(json) {
    const u = json && json.uzenet;
    if (!u) return null;
    return {
      sender: (u.feladoNev || '') + (u.feladoTitulus ? ` (${u.feladoTitulus})` : ''),
      date: kretaDate(u.kuldesDatum),
      time: hhmm(u.kuldesDatum),
      subject: u.targy || '(nincs tárgy)',
      text: htmlToText(u.szoveg),
      attachments: (u.csatolmanyok || []).map((c) => ({
        id: c.azonosito == null ? '' : String(c.azonosito),
        name: c.fajlNev || c.nev || 'csatolmány',
      })),
    };
  }

  // Üzenet-csatolmány letöltése: GET /api/v1/dokumentumok/uzenetek/{azonosito} ('x-csrf: 1'
  // fejléccel), a KRÉTA application/octet-stream-ként adja (élő próba, 2026-11-28).
  function attachmentPath(id) {
    return /^\d+$/.test(String(id)) ? `/api/v1/dokumentumok/uzenetek/${id}` : null;
  }
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', pdf: 'application/pdf' };
  function attachmentMime(name) {
    const ext = String(name).toLowerCase().split('.').pop();
    return MIME[ext] || 'application/octet-stream';
  }
  const isImageAttachment = (name) => attachmentMime(name).startsWith('image/');

  /**
   * Bejelentett számonkérés egy órához: előbb azonosító szerint, aztán nap + óraszám
   * (+ ha van, tárgy) szerint, mert az azonosító formája nem mindig egyezik.
   */
  function findTest(items, lesson, index) {
    if (!Array.isArray(items)) return null;
    const ids = new Set((lesson.testIds || []).map(String));
    const dateOf = (x) => kretaDate(x.SzamonkeresDatuma || x.Datum || x.SzamonkeresDatum);
    const subjOf = (x) => String(x.TargyNev || x.TantargyNev || x.Tantargy || '').toLowerCase();
    const subj = String(lesson.subject || '').toLowerCase();
    let t = items.find((x) => ids.has(String(x.Uid)) || ids.has(String(x.ID)) || ids.has(String(x.Id)));
    if (!t) {
      const sameDay = items.filter((x) => dateOf(x) === lesson.date);
      t = sameDay.find((x) => Number(x.Oraszam) === Number(index) && (!subjOf(x) || subj.includes(subjOf(x)) || subjOf(x).includes(subj)))
        || sameDay.find((x) => subjOf(x) && (subj.includes(subjOf(x)) || subjOf(x).includes(subj)));
    }
    if (!t) return null;
    return {
      // Élesben (2026-11-28): SzamonkeresMegnevezes, ErtekelesModNev, TargyNev, ID (szövegként).
      name: t.SzamonkeresMegnevezes || t.SzamonkeresMegnevezese || t.Tema || '',
      mode: t.ErtekelesModNev || t.SzamonkeresModja_DNAME || t.ErtekelesMod_DNAME || '',
    };
  }

  const STATUS_TEXT = { justified: 'igazolt', unjustified: 'igazolatlan', pending: 'igazolásra vár' };
  /** A KRÉTA "Mulasztás" sora egy órához: "Hiányzás · igazolt", vagy "–". */
  function absenceText(absences, date, index) {
    const a = (absences || []).find((x) => x.date === date && Number(x.lesson) === Number(index));
    if (!a) return '–';
    const type = a.kind === 'late' ? `Késés${a.minutes ? ` (${a.minutes} perc)` : ''}` : (a.typeName || 'Hiányzás');
    return `${type} · ${STATUS_TEXT[a.status]}`;
  }

  /**
   * A kezdőlap "mai óráid" része: ma, ha van még hátra óra; különben a következő nap,
   * amelyen van óra. Visszaad: { date, when: 'today'|'tomorrow'|'later', lessons, current, next }.
   */
  function dayPlan(lessons, now) {
    const real = (lessons || []).filter((l) => !l.allDay).sort((a, b) => (a.date + a.start < b.date + b.start ? -1 : 1));
    if (!real.length) return null;
    const today = iso(now);
    const hm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const dates = [...new Set(real.map((l) => l.date))].filter((d) => d >= today);
    const date = dates.find((d) => d > today || real.some((l) => l.date === d && l.end > hm && !l.cancelled));
    if (!date) return null;
    const ofDay = real.filter((l) => l.date === date);
    const isToday = date === today;
    const tomorrow = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
    return {
      date,
      when: isToday ? 'today' : date === tomorrow ? 'tomorrow' : 'later',
      lessons: ofDay,
      current: isToday ? ofDay.find((l) => !l.cancelled && l.start <= hm && hm < l.end) || null : null,
      next: ofDay.find((l) => !l.cancelled && (!isToday || l.start > hm)) || null,
    };
  }

  /** A tanulóazonosító egy KRÉTA-oldal HTML-jéből (a Jegyek oldal rejtett mezője). */
  function readTanuloIdFromHtml(html) {
    const tag = String(html || '').match(/<input[^>]*\bid=["']TanuloId["'][^>]*>/i);
    const v = tag && tag[0].match(/\bvalue=["']([^"']*)["']/i);
    return v && v[1].trim() ? v[1].trim() : null;
  }

  /**
   * A "Több" menü táblázatos oldalainak sorai egységes formára: { date, title, sub, text, tag, end }.
   * A mezőneveket élesben néztük meg (2026-11-28).
   */
  const LIST_MAPPERS = {
    feljegyzesek: (x) => ({ date: kretaDate(x.Datum), title: x.Cim || x.Tipus_DNAME || 'Feljegyzés',
      sub: [x.Tipus_DNAME, x.Tanar || x.TanarElotagNelkul].filter(Boolean).join(' · '), text: htmlToText(x.TartalomWeb || x.Tartalom), tag: '', end: '' }),
    tanorak: (x) => ({ date: kretaDate(x.Datum), title: x.TargyNev || 'Óra', sub: [x.Tema, x.TanarNevElotagNelkul].filter(Boolean).join(' · '),
      text: '', tag: x.OraSorsz != null ? `${x.OraSorsz}. óra` : '', end: x.HelyNev || '' }),
    szamonkeresek: (x) => ({ date: kretaDate(x.SzamonkeresDatuma), title: x.TargyNev || 'Számonkérés',
      sub: [x.ErtekelesModNev, x.SzamonkeresMegnevezes].filter(Boolean).join(' · '), text: '', tag: x.Oraszam != null ? `${x.Oraszam}. óra` : '', end: x.TanarNev || '' }),
    igazolasok: (x) => ({ date: kretaDate(x.Kezdete), title: x.IgazolasTipusa_DNAME || 'Igazolás', sub: '',
      text: x.Megjegyzes || '', tag: '', end: [kretaDate(x.Kezdete), kretaDate(x.Vege)].filter(Boolean).join(' – ') }),
    kozossegi: (x) => ({ date: kretaDate(x.IntervallumKezdete), title: x.TeljesitesiHelye || 'Közösségi szolgálat',
      sub: [x.KozossegiSzolgalatTipusa_DNAME].filter(Boolean).join(' · '), text: x.Megjegyzes || '', tag: x.Oraszam != null ? `${x.Oraszam} óra` : '',
      end: [kretaDate(x.IntervallumKezdete), kretaDate(x.IntervallumVege)].filter(Boolean).join(' – ') }),
  };
  function mapListRows(kind, rows) {
    if (!Array.isArray(rows) || !LIST_MAPPERS[kind]) return null;
    return rows.map(LIST_MAPPERS[kind]);
  }

  /** "2026-11-23" -> "2026. 11. 23. 0:00:00" (a KRÉTA órarendi füleinek Date paramétere). */
  const kretaTabDate = (isoDate) => `${isoDate.replace(/-/g, '. ')}. 0:00:00`;

  // Üzenetműveletek (e-Ügyintézés; a mezőneveket a Folio extension és a Tinta app használja).
  const ids = (list) => list.map(Number).filter(Number.isFinite);
  const markReadBody = (list, isRead) => ({ isOlvasott: Boolean(isRead), postaladaElemAzonositoLista: ids(list) });
  const trashBody = (list, toTrash) => ({ isKuka: Boolean(toTrash), postaladaElemAzonositoLista: ids(list) });
  const RECIPIENT_CODES = ['TANAR', 'IGAZGATOSAG'];
  /** A "cimezhetotipusok" válaszából: kinek írhat a felhasználó (üres = az iskola nem engedi). */
  const allowedRecipientCodes = (cimezheto) => (Array.isArray(cimezheto) ? cimezheto.map((x) => x && x.kod).filter((k) => RECIPIENT_CODES.includes(k)) : []);
  function buildRecipients(types, allowed, teachers, directorate) {
    const typeOf = (kod) => (types || []).find((t) => t.kod === kod);
    const out = [];
    const add = (kod, list) => {
      const t = typeOf(kod);
      if (!t || !allowed.includes(kod) || !Array.isArray(list)) return;
      for (const p of list) {
        out.push({
          label: `${p.nev} (${t.nev})`,
          json: { azonosito: p.kretaAzonosito ?? 0, kretaAzonosito: p.kretaAzonosito ?? 0, nev: p.nev,
            tipus: { azonosito: t.azonosito, kod: t.kod, leiras: t.leiras, nev: t.nev, rovidNev: t.rovidNev } },
        });
      }
    };
    add('TANAR', teachers);
    add('IGAZGATOSAG', directorate);
    return out.sort((a, b) => a.label.localeCompare(b.label, 'hu'));
  }
  function buildSendBody({ recipients, subject, text, senderName, role = 'Diák', now = new Date(), id = 10000 + Math.floor(Math.random() * 10000) }) {
    return {
      cimzettLista: recipients.map((r) => r.json), csatolmanyok: [], azonosito: id,
      feladoNev: senderName || '', feladoTitulus: role, kuldesDatum: now.toISOString(),
      targy: subject && subject.trim() ? subject.trim() : 'Nincs tárgy', szoveg: text,
    };
  }

  /** Az adott nap hetének hétfője és vasárnapja. */
  function weekRange(d) {
    const day = (d.getDay() + 6) % 7; // hétfő = 0
    const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
    const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
    return { start: iso(mon), end: iso(sun) };
  }

  const api = { kretaDate, hhmm, htmlToText, parseTimetable, parseAbsences, parseHomework, weekRange, isoDate: iso, parseMessageList, parseMessage, kretaTabDate, findTest, absenceText, dayPlan, readTanuloIdFromHtml, mapListRows, markReadBody, trashBody, allowedRecipientCodes, buildRecipients, buildSendBody, attachmentPath, attachmentMime, isImageAttachment };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(globalThis.TintaExt, api);
})();

// Minden KRÉTA-oldalon, a lehető legkorábban: a választott téma rárakása a <html>-re.
// Beállítás csak a storage.local-ban; semmi nem megy ki a gépről.
(function () {
  const root = document.documentElement;
  // Csak HTML-oldalakon (az API-válaszok böngészőben megnyitva XML-dokumentumok, ott nincs dataset).
  if (!(root instanceof HTMLElement)) return;
  // A KRÉTA nyilvános tájékoztató oldalai (nyitóoldal, Tudásbázis) nem a diák KRÉTÁ-ja:
  // ezekhez nem nyúlunk (a téma ott olvashatatlanná tette a gombokat, élő próba 2026-11-28).
  if (/^(www\.)?e-kreta\.hu$|^tudasbazis\./.test(location.hostname)) return;
  const api = globalThis.chrome || globalThis.browser;
  const DEFAULTS = { theme: 'kobalt', mode: 'auto', ui: 'tinta' };
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let current = { ...DEFAULTS };

  function fonts() {
    if (document.getElementById('tinta-fonts') || !api?.runtime?.getURL) return;
    const faces = [['Regular', 400], ['Medium', 500], ['SemiBold', 600], ['Bold', 700]]
      .map(([n, w]) => `@font-face{font-family:'Outfit';font-weight:${w};font-display:swap;` +
        `src:url('${api.runtime.getURL(`fonts/Outfit-${n}.ttf`)}') format('truetype');}`)
      .join('');
    const style = document.createElement('style');
    style.id = 'tinta-fonts';
    style.textContent = faces;
    (document.head || root).append(style);
  }

  function apply() {
    const { theme, mode, ui } = current;
    // Eredeti KRÉTA = a KRÉTA érintetlenül (se téma, se betűcsere).
    if (theme === 'off' || ui !== 'tinta') {
      delete root.dataset.tintaTheme;
      delete root.dataset.tintaMode;
      return;
    }
    root.dataset.tintaTheme = ['sima', 'kobalt', 'uveg'].includes(theme) ? theme : DEFAULTS.theme;
    root.dataset.tintaMode = mode === 'light' || mode === 'dark' ? mode : dark.matches ? 'dark' : 'light';
    fonts();
  }

  // Az iskola KRÉTA-címét megjegyezzük, hogy az e-Ügyintézés oldalán is működjön a Tinta-menü.
  const NOT_SCHOOL = /^(idp|eugyintezes|intezmenykereso|dkttanulo|www|tudasbazis)\./;
  if (/\.e-kreta\.hu$/.test(location.hostname) && !NOT_SCHOOL.test(location.hostname)) {
    try { api.storage.local.set({ kretaOrigin: location.origin }); } catch (_) {}
  }

  // Azokon az oldalakon, amelyeknek van Tinta-felülete, már most elrejtjük az eredeti
  // oldalt (betöltőképernyő), hogy a KRÉTA saját kinézete ne villanjon fel. Ha a
  // Tinta-felület nem áll össze, a shell.js vagy a biztonsági időzítő visszaadja.
  const SHELL_PAGES = [
    /^\/Intezmeny\/Faliujsag/i, /^\/TanuloErtekeles\/Osztalyzatok/i, /^\/Orarend\/InformaciokOrarend/i,
    /^\/Hianyzas\/Hianyzasok/i, /^\/Tanulo\/TanuloHaziFeladat/i,
    /^\/TanuloErtekeles\/InformaciokFeljegyzesek/i, /^\/Orarend\/InformaciokTanorak/i, /^\/Tanulo\/TanuloBejelentettSzamonkeresek/i,
    /^\/Hianyzas\/InformaciokIgazolasok/i, /^\/Feljegyzes\/TanuloKozossegiSzolgalatai/i, /^\/NEPModul\/TanuloNEP/i,
  ];
  const isShellPage = location.hostname === 'eugyintezes.e-kreta.hu'
    ? /^\/uzenetek/i.test(location.pathname)
    : SHELL_PAGES.some((r) => r.test(location.pathname));
  let wantsOriginal = false;
  try { wantsOriginal = sessionStorage.getItem('tinta-eredeti') === '1'; } catch (_) {}
  const release = () => root.removeAttribute('data-tinta-pending');
  if (isShellPage && !wantsOriginal) {
    root.setAttribute('data-tinta-pending', '');
    // Az e-Ügyintézés friss belépés után lassan léptet be (SSO), ott tovább várunk.
    const wait = location.hostname === 'eugyintezes.e-kreta.hu' ? 22000 : 10000;
    setTimeout(() => { if (!root.hasAttribute('data-tinta-shell')) release(); }, wait);
  }

  // Keret mód: a többi iskolai oldalon (nem Tinta-oldal, nem a szerepválasztó) a KRÉTA
  // fejlécét/menüjét már most elrejtjük, a frame.js teszi be a Tinta-oldalsávot.
  const NO_FRAME = [/^\/Adminisztracio\/BelepesKezelo/i, /^\/Adminisztracio\/ElfelejtettJelszo/i, /^\/api\//i];
  const isSchool = /\.e-kreta\.hu$/.test(location.hostname) && !NOT_SCHOOL.test(location.hostname);
  if (isSchool && !isShellPage && !wantsOriginal && !NO_FRAME.some((r) => r.test(location.pathname))) {
    root.setAttribute('data-tinta-frame', 'on');
  }

  // Melyik KRÉTA-oldalon vagyunk (a belépő- és keresőoldal saját stílust kap).
  const site = location.hostname.split('.')[0];
  if (['idp', 'intezmenykereso', 'eugyintezes'].includes(site)) root.setAttribute('data-tinta-site', site);

  apply(); // azonnal az alapértelmezettel, hogy ne villanjon
  try {
    api.storage.local.get(DEFAULTS, (v) => {
      current = { ...DEFAULTS, ...v };
      if (v.ui !== 'tinta' || v.theme === 'off') { release(); root.removeAttribute('data-tinta-frame'); }
      apply();
    });
    api.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      // Felületváltás (Tinta <-> Eredeti KRÉTA): a megnyitott lap azonnal újratölt,
      // és az ezen a lapon korábban kért "eredeti" nézet is megszűnik.
      const off = (c) => c && (c.oldValue === 'off') !== (c.newValue === 'off');
      if (changes.ui || off(changes.theme)) {
        try { sessionStorage.removeItem('tinta-eredeti'); } catch (_) {}
        if (window === top) location.reload(); // a beágyazott keretek a lappal együtt töltődnek újra
        return;
      }
      for (const k of Object.keys(DEFAULTS)) if (changes[k]) current[k] = changes[k].newValue;
      apply();
    });
  } catch (_) { /* nincs storage (pl. tesztoldal): marad az alapértelmezett */ }
  dark.addEventListener('change', () => { if (current.mode === 'auto') apply(); });
})();

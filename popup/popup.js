// A beállítóablak: téma és megjelenés mentése a storage.local-ba.
(function () {
  const api = globalThis.chrome || globalThis.browser;
  const DEFAULTS = { theme: 'kobalt', mode: 'auto', ui: 'tinta' };
  const root = document.documentElement;
  const dark = matchMedia('(prefers-color-scheme: dark)');

  function paint(v) {
    root.dataset.tintaTheme = v.theme === 'uveg' ? 'uveg' : 'kobalt';
    root.dataset.tintaMode = v.mode === 'light' || v.mode === 'dark' ? v.mode : dark.matches ? 'dark' : 'light';
    for (const k of Object.keys(DEFAULTS)) {
      const input = document.querySelector(`input[name="${k}"][value="${v[k]}"]`);
      if (input) input.checked = true;
    }
  }

  let current = { ...DEFAULTS };
  const load = () => new Promise((res) => {
    try { api.storage.local.get(DEFAULTS, res); } catch (_) { res(DEFAULTS); }
  });
  load().then((v) => {
    current = { ...DEFAULTS, ...v };
    // Régi választások: a "Sima" a Tinta-felületen ugyanaz volt, mint a Kobalt;
    // a "Kikapcsolva" (érintetlen KRÉTA) most az Eredeti KRÉTA felület.
    const fix = {};
    if (current.theme === 'sima') fix.theme = 'kobalt';
    if (current.theme === 'off') { fix.theme = 'kobalt'; fix.ui = 'kreta'; }
    if (Object.keys(fix).length) {
      Object.assign(current, fix);
      try { api.storage.local.set(fix); } catch (_) {}
    }
    paint(current);
  });

  document.addEventListener('change', (e) => {
    const { name, value } = e.target;
    if (!(name in DEFAULTS)) return;
    current[name] = value;
    paint(current);
    try { api.storage.local.set({ [name]: value }); } catch (_) {}
  });
  dark.addEventListener('change', () => paint(current));
})();

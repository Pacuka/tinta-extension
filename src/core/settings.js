// A beállítások olvasása (csak storage.local). Hiba esetén az alapértékek.
(function () {
  const DEFAULTS = { theme: 'kobalt', mode: 'auto', ui: 'tinta', kretaOrigin: '' };
  function getSettings() {
    const api = globalThis.chrome || globalThis.browser;
    return new Promise((resolve) => {
      try { api.storage.local.get(DEFAULTS, (v) => resolve({ ...DEFAULTS, ...(v || {}) })); }
      catch (_) { resolve({ ...DEFAULTS }); }
    });
  }
  Object.assign(globalThis.TintaExt, { getSettings, SETTINGS_DEFAULTS: DEFAULTS });
})();

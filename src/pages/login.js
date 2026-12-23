// Belépőoldal és Intézménykereső: a KRÉTA-logó mellett a Tinta logója és neve, a fülön a
// Tinta ikonja. Az űrlaphoz, a mezőkhöz és a jelszóhoz ez a szkript nem nyúl.
(function () {
  const api = globalThis.chrome || globalThis.browser;
  function brand() {
    const logo = document.querySelector('header img.logo');
    if (!logo || document.querySelector('.tinta-login-brand')) return;
    const src = api.runtime.getURL('icons/tinta-128.png');
    const box = document.createElement('div');
    box.className = 'tinta-login-brand';
    const row = document.createElement('div');
    row.className = 'tinta-login-name';
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    const name = document.createElement('span');
    name.textContent = 'Tinta';
    const line = document.createElement('span');
    line.className = 'tinta-login-line';
    const kreta = logo.cloneNode(); // a KRÉTA logója is látszik: ez az ő belépőoldaluk
    row.append(img, name, line, kreta);
    box.append(row);
    if (location.hostname.startsWith('idp.')) {
      const sub = document.createElement('div');
      sub.className = 'tinta-login-sub';
      sub.textContent = 'Bejelentkezés a KRÉTA oldalán';
      box.append(sub);
    }
    logo.hidden = true;
    logo.style.setProperty('display', 'none', 'important');
    logo.after(box);
    for (const old of document.querySelectorAll('link[rel~="icon"]')) old.remove();
    const icon = document.createElement('link');
    icon.rel = 'icon';
    icon.type = 'image/png';
    icon.href = api.runtime.getURL('icons/tinta-32.png');
    document.head.append(icon);
  }
  // Eredeti KRÉTA módban minden marad a régiben.
  api.storage.local.get({ theme: 'kobalt', ui: 'tinta' }, (v) => {
    if (v.ui === 'tinta' && v.theme !== 'off') brand();
  });
})();

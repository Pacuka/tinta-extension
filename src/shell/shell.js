// A Tinta-felület közös kerete: bal oldali menü + fejléc.
// Az eredeti KRÉTA-oldalt NEM töröljük, csak elrejtjük (CSS), így a KRÉTA saját
// szkriptjei (pl. a munkamenet-időzítő) tovább működnek.
(function () {
  const T = globalThis.TintaExt;
  const ORIGINAL_KEY = 'tinta-eredeti';

  const NAV = [
    { id: 'home', label: 'Kezdőlap', icon: 'home', href: '/Intezmeny/Faliujsag' },
    { id: 'grades', label: 'Jegyek', icon: 'grades', href: '/TanuloErtekeles/Osztalyzatok' },
    { id: 'timetable', label: 'Órarend', icon: 'timetable', href: '/Orarend/InformaciokOrarend' },
    { id: 'absences', label: 'Mulasztások', icon: 'absence', href: '/Hianyzas/Hianyzasok' },
    { id: 'homework', label: 'Házi feladatok', icon: 'homework', href: '/Tanulo/TanuloHaziFeladat' },
    { id: 'messages', label: 'Üzenetek', icon: 'messages', href: '/Home/Uzenetek' },
  ];

  const wantsOriginal = () => {
    try { return sessionStorage.getItem(ORIGINAL_KEY) === '1'; } catch (_) { return false; }
  };
  const setOriginal = (on) => {
    try { on ? sessionStorage.setItem(ORIGINAL_KEY, '1') : sessionStorage.removeItem(ORIGINAL_KEY); } catch (_) {}
  };

  /** A KRÉTA fejlécéből kiolvasható adatok (mind opcionális). */
  function readKretaHeader() {
    const q = (s) => document.querySelector(s);
    const extra = [];
    const known = new Set(NAV.map((n) => n.href));
    for (const a of document.querySelectorAll('#Menu_Menu a[href]')) {
      const href = a.getAttribute('href') || '';
      let path = '';
      try { path = new URL(href, location.origin).pathname; } catch (_) { continue; }
      if (!path.startsWith('/') || href.startsWith('javascript') || known.has(path)) continue;
      const label = T.textOf(a);
      if (label && !extra.some((x) => x.href === path)) extra.push({ label, href: path });
    }
    if (!extra.some((x) => /\/Adminisztracio\/Profil/i.test(x.href))) extra.push({ label: 'Profilom', href: '/Adminisztracio/Profil' });
    return {
      userName: T.textOf(q('.headeruserNameSpan')),
      school: T.textOf(q('#layout_organizationName')),
      year: T.textOf(q('.selectTanev')),
      timer: q('#usermenu_timer'),
      logout: q('a[onclick*="LogOut"]'),
      extra,
    };
  }

  function backToTintaPill() {
    if (document.getElementById('tinta-back')) return;
    const b = T.el('button', 'tinta-back', 'Tinta-felület');
    b.id = 'tinta-back';
    b.type = 'button';
    b.prepend(T.icon('swap', 16));
    b.addEventListener('click', () => { setOriginal(false); location.reload(); });
    document.body.append(b);
  }

  function buildSidebar(active, header, base = '') {
    const side = T.el('nav', 'tinta-side');
    side.setAttribute('aria-label', 'Tinta menü');
    const brand = T.el('a', 'tinta-brand');
    brand.href = base + NAV[0].href;
    const logo = T.el('img');
    logo.alt = '';
    try { logo.src = (globalThis.chrome || globalThis.browser).runtime.getURL('icons/tinta-48.png'); }
    catch (_) { logo.src = '../../icons/tinta-48.png'; } // csak a helyi tesztoldalon
    brand.append(logo, T.el('span', '', 'Tinta'));
    side.append(brand);

    const list = T.el('ul', 'tinta-nav');
    for (const n of NAV) {
      const li = T.el('li');
      const a = T.el('a', 'tinta-nav-item' + (n.id === active ? ' is-active' : ''));
      a.href = n.id === 'messages' ? 'https://eugyintezes.e-kreta.hu/uzenetek' : base + n.href;
      if (n.id === active) a.setAttribute('aria-current', 'page');
      a.append(T.icon(n.icon), T.el('span', '', n.label));
      li.append(a);
      list.append(li);
    }
    if (header.extra.length) {
      const li = T.el('li');
      const det = T.el('details', 'tinta-more');
      const sum = T.el('summary', 'tinta-nav-item');
      sum.append(T.icon('more'), T.el('span', '', 'Több'));
      det.append(sum);
      const sub = T.el('ul', 'tinta-more-list');
      for (const x of header.extra) {
        const a = T.el('a', '', x.label);
        a.href = base + x.href;
        if (location.pathname.toLowerCase().startsWith(x.href.toLowerCase())) { a.setAttribute('aria-current', 'page'); det.open = true; }
        const sli = T.el('li');
        sli.append(a);
        sub.append(sli);
      }
      det.append(sub);
      li.append(det);
      list.append(li);
    }
    side.append(list);

    const foot = T.el('div', 'tinta-side-foot');
    // Az "Eredeti KRÉTA" váltó nincs az oldalsávban (minden oldal Tinta); végszükségre a
    // bővítmény beállítóablakában van ("Felület: Eredeti KRÉTA").
    side.append(foot);
    return side;
  }

  /**
   * A KRÉTA a nevet, az iskolát, az időzítőt és a kilépés gombot sablonból, utólag
   * rajzolja ki. Ez a függvény a meglévő Tinta-elemeket tölti fel, amint megjelennek.
   */
  function fillHeader(app, title) {
    const h = readKretaHeader();
    const h1 = app.querySelector('.tinta-title');
    const name = T.firstName(h.userName);
    if (!title && h1) h1.textContent = `${T.greeting(new Date().getHours())}${name ? ', ' + name : ''}!`;
    const right = app.querySelector('.tinta-top-right') || app.querySelector('.tinta-side-foot');
    if (h.school && right.classList.contains('tinta-top-right') && !right.querySelector('.tinta-school')) right.prepend(T.el('span', 'tinta-school', h.school));
    if (h.timer && !app.querySelector('.tinta-timer')) {
      const chip = T.el('span', 'tinta-timer');
      chip.title = 'Ennyi idő múlva léptet ki a KRÉTA';
      const timerText = () => h.timer.textContent.replace(/[()]/g, '').trim();
      chip.append(T.icon('clock', 16), T.el('span', '', timerText()));
      const sync = () => { chip.lastChild.textContent = timerText(); };
      new MutationObserver(sync).observe(h.timer, { childList: true, characterData: true, subtree: true });
      if (right.classList.contains('tinta-side-foot')) right.prepend(chip); else right.append(chip);
    }
    const foot = app.querySelector('.tinta-side-foot');
    if (h.logout && !foot.querySelector('.tinta-logout')) {
      const out = T.el('button', 'tinta-nav-item tinta-small tinta-logout', 'Kijelentkezés');
      out.type = 'button';
      out.prepend(T.icon('logout'));
      out.addEventListener('click', () => {
        const a = document.querySelector('a[onclick*="LogOut"]');
        if (a) a.click();
      });
      foot.append(out);
    }
    return Boolean(name && h.school && h.timer && h.logout);
  }

  /** Figyeli az eredeti oldalt, és meghívja a fn-t (legfeljebb ~20 mp-ig, vagy amíg true-t nem ad). */
  function watchOriginal(fn, { root = document.body, ms = 20000 } = {}) {
    if (fn()) return;
    let pending = false;
    const obs = new MutationObserver((records) => {
      if (records.every((r) => r.target.closest && r.target.closest('#tinta-app'))) return;
      if (pending) return;
      pending = true;
      setTimeout(() => { pending = false; if (fn()) obs.disconnect(); }, 150);
    });
    obs.observe(root, { childList: true, subtree: true });
    setTimeout(() => obs.disconnect(), ms);
  }

  function buildTopbar(title) {
    const top = T.el('header', 'tinta-top');
    const left = T.el('div', 'tinta-top-left');
    const now = new Date();
    left.append(
      T.el('h1', 'tinta-title', title || `${T.greeting(now.getHours())}!`),
      T.el('p', 'tinta-subtitle', T.longDate(now)),
    );
    top.append(left, T.el('div', 'tinta-top-right'));
    return top;
  }

  /**
   * Felépíti a keretet, és a render(main) függvénnyel kitölti. Csak akkor rejti el
   * az eredeti oldalt, ha a render true-val tér vissza. Visszatér: sikerült-e.
   */
  /** A betöltőképernyő levétele: ha nincs Tinta-felület, az eredeti oldal látszik. */
  const releasePending = () => document.documentElement.removeAttribute('data-tinta-pending');

  /**
   * A KRÉTA oldalain nincs viewport meta, ezért telefonon a böngésző 980 px-es asztali
   * oldalként rajzolja ki őket, és a Tinta keskeny elrendezése sosem kapcsolna be.
   * Csak a Tinta-felületen állítjuk be (az eredeti KRÉTA-oldalak maradnak, ahogy vannak).
   */
  function mobileViewport() {
    const want = 'width=device-width, initial-scale=1, viewport-fit=cover';
    let meta = document.querySelector('meta[name="viewport"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'viewport';
      (document.head || document.documentElement).append(meta);
    }
    if (meta.content !== want) meta.content = want;
  }

  async function startShell({ page, title, render }) {
    try {
      const ok = await mountShell({ page, title, render });
      if (!ok) releasePending();
      return ok;
    } catch (_) {
      releasePending();
      return false;
    }
  }

  async function mountShell({ page, title, render }) {
    try {
      const settings = await T.getSettings();
      if (settings.ui !== 'tinta' || settings.theme === 'off') return false;
      if (wantsOriginal()) { backToTintaPill(); return false; }
      if (!document.body || document.getElementById('tinta-app')) return false;

      const header = readKretaHeader();
      const app = T.el('div', 'tinta-app');
      app.id = 'tinta-app';
      const main = T.el('main', 'tinta-main');
      const content = T.el('div', 'tinta-content');
      main.append(buildTopbar(title), content);
      // Az iskola saját domainjén relatív linkek; máshol (pl. e-Ügyintézés) a megjegyzett iskolacím.
      const onSchool = !/^(eugyintezes|idp|intezmenykereso)\./.test(location.hostname);
      app.append(buildSidebar(page, header, onSchool ? '' : settings.kretaOrigin || ''), main);

      const ok = await render(content, header);
      if (!ok) return false;
      document.body.append(app);
      mobileViewport();
      document.documentElement.setAttribute('data-tinta-shell', 'on');
      releasePending();
      window.scrollTo(0, 0);
      watchOriginal(() => fillHeader(app, title));
      return true;
    } catch (e) {
      document.getElementById('tinta-app')?.remove();
      document.documentElement.removeAttribute('data-tinta-shell');
      return false;
    }
  }

  /**
   * Keret mód: azokon az iskolai KRÉTA-oldalakon, amelyeknek nincs saját Tinta-oldala
   * (pl. Profil, Kérdőívek, Értesítők), a KRÉTA fejléce/menüje helyett a Tinta-oldalsáv
   * látszik, a KRÉTA tartalma érintetlen marad (űrlapok, gombok működnek).
   */
  async function startFrame() {
    try {
      const settings = await T.getSettings();
      const root = document.documentElement;
      if (settings.ui !== 'tinta' || settings.theme === 'off' || wantsOriginal() || !document.querySelector('.page-wrapper')) {
        root.removeAttribute('data-tinta-frame');
        if (wantsOriginal()) backToTintaPill();
        return false;
      }
      if (document.getElementById('tinta-app')) return false;
      const header = readKretaHeader();
      const app = T.el('div', 'tinta-app tinta-frame');
      app.id = 'tinta-app';
      app.append(buildSidebar('more', header));
      document.body.append(app);
      mobileViewport();
      root.setAttribute('data-tinta-frame', 'on');
      watchOriginal(() => fillHeader(app, 'keret'));
      return true;
    } catch (_) {
      document.documentElement.removeAttribute('data-tinta-frame');
      return false;
    }
  }

  Object.assign(T, { startShell, startFrame, watchOriginal, releasePending });
})();

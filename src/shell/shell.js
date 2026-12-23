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

  /** A böngészőfülön is a Tinta ikonja legyen (data: cím, mert az e-Ügyintézés mást nem enged). */
  const FAVICON = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAIWUExURSRAyCRAyCRAyCRAyCRAyCRAyCRAyCRAyCRAyCRAyCRAyCRAyCM/yDtUzTVPzCI+yGp92Nfc8sXM7lRq0y9KyyI+xyE+x0Nbz9jd8vr6+vj5+eTo9cvS75ak4zpTzSE9xyNAyCZByGh72HqL3CpGyiA8x4qZ4Pb3+ff4+fn5+vj5+sDI7E9m0i1IykBYznGD2qOu5oiX3y5JyjBKy8rR7+rt9mN310Rcz1dt1NTZ8fX2+eHl9MfO7tzg8/T1+fr7+vP0+Gd62CVByGR4183T7+bp9ens9uzu94GR3pOh4u/x9yA9xyI/yNne8vn6+vHy+KKt5SZCyXKE2ujr9unr9lNp07K86fT1+MzS711x1TJMy05l0uLm9MjP7tPZ8b3F7DdQzDNNzIyb4Gl82I6d4SlEyYaV35Kg4nmK3CZCyPHz+ImY31Jo09Xa8fj4+Uxi0Ude0L7G7CxHyh87x36O3ePm9EZd0EVd0NPY8dbb8kRc0La/6uDk9H+P3bvE626A2YuZ4Iya4OTn9YOT3nuM3MbN7qCs5WZ5152p5N/j9Nvf836P3Uhg0DlSzZqn4+Dj9PDy+NLY8YCQ3R88x0Jaz11y1SdCybW+6lhu1E9l0jFLy5Si4svR76m056ey5+3v96Sw5ipFyVpv1Y2c4T9Yzpil49DW8IKS3v//+9HX8Ftw1Y2b4DZQzDROzHOF2rfB6m+B2ShDyfdq/WMAAAALdFJOUwANX7vt/mAorPfKA+Te6wAAAAd0SU1FB+oLHAkZOzPOMMEAAAAldEVYdGRhdGU6Y3JlYXRlADIwMjYtMTAtMjZUMTQ6NTc6NTUrMDA6MDBIQuMPAAAAJXRFWHRkYXRlOm1vZGlmeQAyMDI2LTEwLTI2VDE0OjU3OjU1KzAwOjAwOR9bswAAACh0RVh0ZGF0ZTp0aW1lc3RhbXAAMjAyNi0xMS0yOFQwOToyNTo1OSswMDowMKknIl0AAAIbSURBVDjLY2BgYGBkYmZh5UYDrCzMbIwMYMDOwcmNFXBysIPlubhxAi6gCkYObjyAg5GBCdl8Hh50W5gYmJH5vHz8aEqYGViQ9AsICgmLcKMoYWGA+E9UjJubX1xCUkpaRlZOnodfXgFqGysDmFJUUlYRU1WTUlfX0NTS1tHV0zcwNIKoACvgMTYxNTO3sAQqACqxsraxtbN3cJRHKOB2cnZxlXZTB8u7e3h6aQJpZW8kBT5yvn4aGkBpLU3/gECnoGANjZBQMSQFPEZhWiDt4RGekVE88tExGpqxIkhuAPkgDugAzfgEUaAXzGM11LVcEn2QFXDLJwGN0FRTBfrOO9kKaJhDSioPsgLVNKAJ4QK66RmZ3kFgx2ZlByIp8MnJzVPXcMsvcC8sKi7JA6mQKi3jhyvgL68A2iBVKeeRVMXPWw12sGaNOEKBfC1IzK+uviFVvDEO5AQN9abmTIQV8i1+fhrqea1t7R2deSC1Gl3dPYHI4dDbZ9NvpTFhoqsm2H519UmTRbmRvcnDbTQlzVQjTwMirT5hqqoYSkABlYhOm+4HCmxJUJR5zRCZOQslHEBpYrYkMCrnzLXM05J0zZk3f8FCsAJEhhBb1GQfvJiPe8lSy2XLeStXrEzkASUYpCTntGr1Kicebn6nNWu5ndat3+AETnLIiVZUXgyeuHk28kASLROObAVP9gQzDsGsRzjz4s7+TKDsDwDBun7mAD/YnAAAAABJRU5ErkJggg==';
  function setFavicon() {
    for (const old of document.querySelectorAll('link[rel~="icon"]')) old.remove();
    const l = document.createElement('link');
    l.rel = 'icon';
    l.type = 'image/png';
    l.href = FAVICON;
    document.head.append(l);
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
      a.setAttribute('aria-label', n.label); // telefonon csak az ikon látszik
      a.title = n.label;
      a.append(T.icon(n.icon), T.el('span', '', n.label));
      li.append(a);
      list.append(li);
    }
    const { main, more } = T.splitMenu(header.extra);
    const isHere = (href) => location.pathname.toLowerCase().startsWith(href.toLowerCase());
    const link = (x, cls) => {
      const a = T.el('a', cls);
      a.href = base + x.href;
      if (isHere(x.href)) { a.setAttribute('aria-current', 'page'); a.classList.add('is-active'); }
      return a;
    };
    for (const x of main) {
      const li = T.el('li', 'tinta-wide-only');
      const a = link(x, 'tinta-nav-item');
      a.append(T.icon(x.icon), T.el('span', '', x.label));
      li.append(a);
      list.append(li);
    }
    // Keskeny ablakban a menü csak ikonsor: ott a kint lévő oldalak is a "Több" alatt vannak.
    if (main.length + more.length) {
      const li = T.el('li', more.length ? '' : 'tinta-narrow-only');
      const det = T.el('details', 'tinta-more');
      const sum = T.el('summary', 'tinta-nav-item');
      sum.setAttribute('aria-label', 'Több');
      sum.append(T.icon('more'), T.el('span', '', 'Több'));
      det.append(sum);
      const sub = T.el('ul', 'tinta-more-list');
      for (const x of [...main, ...more]) {
        const a = link(x, '');
        a.textContent = x.label;
        if (isHere(x.href)) {
          sum.classList.add(more.includes(x) ? 'is-active' : 'is-active-narrow');
          // Telefonon a lista a tartalom fölé nyílna, ezért ott csukva marad.
          if (more.includes(x) && matchMedia('(min-width: 901px)').matches) det.open = true;
        }
        const sli = T.el('li', main.includes(x) ? 'tinta-narrow-only' : '');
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
      out.setAttribute('aria-label', 'Kijelentkezés');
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
      setFavicon();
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
      setFavicon();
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

// e-Ügyintézés: az oldalsáv fejlécében a KRÉTA-logó és -felirat helyett a Tinta (az Angular
// újrarajzolhatja, ezért figyeljük). Csak a fejlécet cseréljük, a link (vissza a főoldalra) marad.
(function () {
  const api = globalThis.chrome || globalThis.browser;
  let src = '';
  try { src = api.runtime.getURL('icons/tinta-48.png'); } catch (_) { return; }
  function brand() {
    const logo = document.querySelector('.layout-sidebar .sidebar-logo');
    if (!logo || !document.documentElement.hasAttribute('data-tinta-theme')) return;
    const img = logo.querySelector('img');
    if (img && !img.classList.contains('tinta-brand-logo')) {
      img.src = src;
      img.alt = 'Tinta';
      img.classList.add('tinta-brand-logo');
    }
    const walker = document.createTreeWalker(logo, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (/^\s*KRÉTA\s*$/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace('KRÉTA', 'Tinta');
    }
  }
  const obs = new MutationObserver(() => brand());
  const start = () => { brand(); obs.observe(document.body, { childList: true, subtree: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
})();

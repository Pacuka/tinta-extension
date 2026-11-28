// Keret mód indítása (lásd shell.js startFrame): minden olyan iskolai KRÉTA-oldalon,
// amelynek nincs saját Tinta-oldala.
(function () {
  const T = globalThis.TintaExt;
  if (!T || T.__frameStarted || document.documentElement.hasAttribute('data-tinta-pending')) return;
  T.__frameStarted = true;
  T.startFrame();
})();

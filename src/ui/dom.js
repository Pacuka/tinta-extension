// Kis DOM-segédek. KRÉTA-ból jövő szöveg CSAK textContent-tel kerülhet be.
(function () {
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }

  // Saját, egyszerű vonalas ikonok (24x24).
  const PATHS = {
    home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
    grades: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z',
    timetable: 'M4 5h16v15H4zM4 9h16M8 3v4M16 3v4',
    absence: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9l6 6M15 9l-6 6',
    homework: 'M5 4h11l3 3v13H5zM9 11h6M9 15h6',
    messages: 'M3 6h18v12H3zM3 7l9 6 9-6',
    more: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
    logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
    swap: 'M7 7h12l-3-3M17 17H5l3 3',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    note: 'M5 4h14v16H5zM9 9h6M9 13h6M9 17h3',
    exam: 'M14 3H6v18h12V7zM14 3v4h4M9 13l2 2 4-4',
    check: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.5l2.7 2.7L16 9.5',
    heart: 'M12 20s-8-5-8-11a4.4 4.4 0 0 1 8-2.5A4.4 4.4 0 0 1 20 9c0 6-8 11-8 11z',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0',
    page: 'M14 3H6v18h12V7zM14 3v4h4',
    chevron: 'M9 6l6 6-6 6',
    download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  };
  function icon(name, size = 20) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', PATHS[name] || '');
    svg.append(p);
    return svg;
  }

  /**
   * Szöveg a sortörésekkel együtt. Az elrejtett (display:none) eredeti oldalon az
   * innerText nem ad sortörést, ezért a blokkelemek és a <br> után magunk teszünk.
   */
  const BLOCK = /^(P|DIV|LI|UL|OL|H[1-6]|TR|TABLE|SECTION|ARTICLE|BLOCKQUOTE|PRE)$/;
  function textOf(node) {
    if (!node) return '';
    let out = '';
    (function walk(n) {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) out += c.nodeValue;
        else if (c.nodeType === 1) {
          if (c.tagName === 'BR') { out += '\n'; continue; }
          if (c.tagName === 'SCRIPT' || c.tagName === 'STYLE') continue;
          const block = BLOCK.test(c.tagName);
          if (block) out += '\n';
          walk(c);
          if (block) out += '\n';
        }
      }
    })(node);
    return out.replace(/[ \t\u00a0\r]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  Object.assign(globalThis.TintaExt, { el, icon, textOf });
})();

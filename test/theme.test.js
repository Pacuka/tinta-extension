const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '../src/theme/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const TOKENS = ['accent', 'on-accent', 'bg', 'surface', 'container', 'text', 'muted', 'border',
  'chip-bg', 'up', 'up-bg', 'down', 'down-bg'];

function blocks() {
  const out = {};
  for (const m of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const vars = {};
    for (const d of m[2].matchAll(/--tinta-([a-z-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].trim();
    for (const sel of m[1].split(',')) {
      const t = sel.match(/data-tinta-theme="(\w+)"\]\[data-tinta-mode="(\w+)"/);
      if (t) out[`${t[1]}/${t[2]}`] = vars;
    }
  }
  return out;
}

function rgba(s) {
  let m = s.match(/^#([0-9a-f]{6})$/i);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(1);
  m = s.match(/^rgba\(([^)]+)\)$/);
  if (m) return m[1].split(',').map(Number);
  throw new Error('szín? ' + s);
}
const over = (fg, bg) => [0, 1, 2].map((i) => fg[i] * fg[3] + bg[i] * (1 - fg[3])).concat(1);
const lum = (c) => {
  const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

const all = blocks();
const COMBOS = ['sima/light', 'sima/dark', 'kobalt/light', 'kobalt/dark', 'uveg/light', 'uveg/dark'];

test('minden téma minden tokent megad', () => {
  for (const k of COMBOS) {
    assert.ok(all[k], `hiányzik: ${k}`);
    for (const t of TOKENS) assert.ok(all[k][t], `${k}: --tinta-${t}`);
  }
});

test('olvasható kontrasztok (>= 4.5)', () => {
  for (const k of COMBOS) {
    const v = all[k];
    const bg = rgba(v.bg);
    const surface = over(rgba(v.surface), bg);
    const pairs = [
      ['text/bg', v.text, bg], ['text/surface', v.text, surface], ['muted/surface', v.muted, surface],
      ['accent/container', v.accent, rgba(v.container)], ['on-accent/accent', v['on-accent'], rgba(v.accent)],
      ['up/up-bg', v.up, rgba(v['up-bg'])], ['down/down-bg', v.down, rgba(v['down-bg'])],
      ['muted/chip', v.muted, over(rgba(v['chip-bg']), surface)],
    ];
    for (const [name, fg, b] of pairs) {
      const c = contrast(rgba(fg), b);
      assert.ok(c >= 4.5, `${k} ${name}: ${c.toFixed(2)}`);
    }
  }
});

test('a KRÉTA oldalát csak világos módban színezzük át (élő ellenőrzésig)', () => {
  const k = fs.readFileSync(path.join(__dirname, '../src/theme/kreta.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of k.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    if (!/(^|[\s;])(background|color|color-scheme)\s*:/.test(m[2])) continue;
    for (const sel of m[1].split(',')) {
      if (/data-tinta-theme="(kobalt|uveg)"/.test(sel)) {
        assert.ok(sel.includes('[data-tinta-mode="light"]'), 'sötétben is színez: ' + sel.trim());
      }
    }
  }
});

test('görgetősáv: a csúszka legalább 3:1 kontrasztú a háttérhez (WCAG 1.4.11)', () => {
  for (const k of COMBOS) {
    const v = all[k];
    assert.ok(v['scroll-thumb'], `${k}: --tinta-scroll-thumb`);
    const c = contrast(rgba(v['scroll-thumb']), rgba(v.bg));
    assert.ok(c >= 3, `${k} scroll-thumb/bg: ${c.toFixed(2)}`);
  }
});

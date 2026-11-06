// 從霞鶩文楷 TC Bold（fontsource 的分段 woff）讀出字的輪廓：每個輪廓一條 SVG 路徑與範圍（字型單位，y 向上）
const opentype = require('opentype.js');
const fs = require('fs'), path = require('path');
const DIR = require('path').resolve(__dirname, '../../desktop/node_modules/@fontsource/lxgw-wenkai-tc') + '/';
const css = fs.readFileSync(DIR + '700.css', 'utf8');
const faces = [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map((m) => ({ range: (m[1].match(/unicode-range:\s*([^;]*);/) || [])[1] || '', woff: (m[1].match(/url\(\.\/files\/([^)]*\.woff)\)/) || [])[1] }));
const inRange = (cp, r) => r.split(',').some((p) => { p = p.trim().replace('U+', ''); if (p.includes('-')) { const [a, b] = p.split('-').map((h) => parseInt(h, 16)); return cp >= a && cp <= b; } if (p.includes('?')) return cp >= parseInt(p.replace(/\?/g, '0'), 16) && cp <= parseInt(p.replace(/\?/g, 'f'), 16); return cp === parseInt(p, 16); });
const cache = {};
const fontFor = (ch) => { const f = faces.find((f) => f.woff && inRange(ch.codePointAt(0), f.range)); if (!f) return null; if (!cache[f.woff]) { const b = fs.readFileSync(DIR + 'files/' + f.woff); cache[f.woff] = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); } return cache[f.woff]; };
module.exports = (chars) => {
  const out = {};
  for (const ch of new Set([...chars])) {
    const font = fontFor(ch); if (!font) continue; const g = font.charToGlyph(ch); if (!g || !g.path.commands.length) continue;
    const cs = []; let cur = null; const r = (v) => Math.round(v * 10) / 10;
    for (const c of g.path.commands) {
      if (c.type === 'M') { cur = { d: '', pts: [], on: [] }; cs.push(cur); cur.d += `M${r(c.x)} ${r(c.y)}`; cur.pts.push([c.x, c.y]); cur.on.push([c.x, c.y]); }
      else if (c.type === 'L') { cur.d += `L${r(c.x)} ${r(c.y)}`; cur.pts.push([c.x, c.y]); cur.on.push([c.x, c.y]); }
      else if (c.type === 'Q') { cur.d += `Q${r(c.x1)} ${r(c.y1)} ${r(c.x)} ${r(c.y)}`; cur.pts.push([c.x, c.y], [c.x1, c.y1]); cur.on.push([c.x1, c.y1], [c.x, c.y]); }
      else if (c.type === 'C') { cur.d += `C${r(c.x1)} ${r(c.y1)} ${r(c.x2)} ${r(c.y2)} ${r(c.x)} ${r(c.y)}`; cur.pts.push([c.x, c.y], [c.x1, c.y1], [c.x2, c.y2]); cur.on.push([c.x1, c.y1], [c.x2, c.y2], [c.x, c.y]); }
      else if (c.type === 'Z') cur.d += 'Z';
    }
    out[ch] = { upm: font.unitsPerEm, contours: cs.map((c) => { const xs = c.pts.map((p) => p[0]), ys = c.pts.map((p) => p[1]); let A = 0; for (let i = 0; i < c.on.length; i++) { const [a0, b0] = c.on[i], [a1, b1] = c.on[(i + 1) % c.on.length]; A += a0 * b1 - a1 * b0; } return { d: c.d, area: A / 2, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; }) };
  }
  return out;
};

// 從直書字標排出橫版字標（v0.9.48，使用者定：起始頁用橫版，副題在下；InkWild 收回原字距）
//   NODE_PATH=$(npm root -g) node scripts/make-hlogo.mjs [--write]
// 讀 assets/brand/InkWild-Water-TC.svg（使用者交的直書字標：浪、直書「墨畫／蒼生」、InkWild、寫意印），零件一個不改、只挪位置：
//   浪不動（起始頁一筆一筆寫水的遮罩照原本的座標）；四個字照「墨畫蒼生」由左往右排成一行，字距 P；
//   InkWild 照原檔七個字母之間的距離等比放大 S 倍（不另拉開），置中在四個字底下；寫意印擱在四個字的左下、InkWild 左邊，底對齊 InkWild 的基線
//   （原檔的印也在浪與字之間的下方；擺在 InkWild 後面像落款也行，比過三種，見 docs/DAILY.md〈三十四〉）。
// 印出新的 viewBox 與每個零件的 transform；帶 --write 才寫 assets/brand/InkWild-Water-H.svg。
// 起始頁 index.html 的 #title-logo 用同一組數字（scripts 外另抄，因為那裡多了遮罩與動畫的 class）。
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(root, 'assets', 'brand', 'InkWild-Water-TC.svg'), OUT = path.join(root, 'assets', 'brand', 'InkWild-Water-H.svg');
export const H = { P: 86, X0: 284, YB: 140, S: 0.046, BASE: 196, SEAL: [262, 161.3] };   // 字距、第一字原點、字的基線、InkWild 倍數（原檔 0.03）與基線、印的位置
const src = fs.readFileSync(SRC, 'utf8');
const browser = await pw.chromium.launch(); const page = await browser.newPage();
await page.setContent(src.replace(/^<\?xml[^>]*>/, ''));
const res = await page.evaluate((H) => {
  const m = document.querySelector('svg'), inv = m.getScreenCTM().inverse();
  const bb = (el) => { const b = el.getBBox(), t = inv.multiply(el.getScreenCTM()); const ps = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => new DOMPoint(x, y).matrixTransform(t)); return { x0: Math.min(...ps.map(q => q.x)), y0: Math.min(...ps.map(q => q.y)), x1: Math.max(...ps.map(q => q.x)), y1: Math.max(...ps.map(q => q.y)) }; };
  const r2 = (v) => Math.round(v * 100) / 100, out = { chars: {}, ink: [] };
  ['墨', '畫', '蒼', '生'].forEach((c, i) => { const el = m.querySelector(`path[data-char="${c}"]`), t = `translate(${r2(H.X0 + i * H.P)} ${H.YB}) scale(0.083000 -0.083000)`; el.setAttribute('transform', t); out.chars[c] = t; });
  const L = bb(m.querySelector('path[data-char="墨"]')), R = bb(m.querySelector('path[data-char="生"]'));   // 量邊界都要在改 viewBox 之前（inv 是照原本的 viewBox 算的）
  const gs = [...m.children].filter(e => e.tagName === 'g'), ink = [...gs[3].querySelectorAll('path')];
  const k = H.S / 0.03;   // 原檔七個字母 0.03 倍，照原本的間距等比放大
  const xs = ink.map(el => +/translate\(([-\d.]+)/.exec(el.getAttribute('transform'))[1]), x0 = xs[0];
  ink.forEach((el, i) => el.setAttribute('transform', `translate(${x0 + (xs[i] - x0) * k} ${H.BASE}) scale(${H.S} ${-H.S})`));
  const ib = ink.map(bb), iw = Math.max(...ib.map(b => b.x1)) - Math.min(...ib.map(b => b.x0)), shift = (L.x0 + R.x1) / 2 - (Math.min(...ib.map(b => b.x0)) + iw / 2);
  ink.forEach((el, i) => { const t = `translate(${r2(x0 + (xs[i] - x0) * k + shift)} ${H.BASE}) scale(${H.S} ${-H.S})`; el.setAttribute('transform', t); out.ink.push(t); });
  const seal = gs[4]; out.seal = `translate(${H.SEAL[0]} ${H.SEAL[1]}) scale(0.620000)`; seal.setAttribute('transform', out.seal);
  out.box = { chars: [r2(L.x0), r2(R.x1)], ink: [r2(Math.min(...ink.map(bb).map(b => b.x0))), r2(Math.max(...ink.map(bb).map(b => b.x1)))], inkTop: r2(Math.min(...ink.map(bb).map(b => b.y0))), charsBottom: r2(Math.max(L.y1, R.y1)) };
  const all = gs.map(bb), X1 = Math.max(...all.map(b => b.x1)), Y0 = Math.min(...all.map(b => b.y0)), Y1 = Math.max(...all.map(b => b.y1));
  out.viewBox = `0 ${Math.floor(Y0) - 2} ${Math.ceil(X1) + 4} ${Math.ceil(Y1 - Y0) + 4}`; m.setAttribute('viewBox', out.viewBox); m.setAttribute('width', Math.ceil(X1) + 4); m.setAttribute('height', Math.ceil(Y1 - Y0) + 4);
  const t = m.querySelector('title'); if (t) t.textContent = '墨畫蒼生 · 水（橫版）';
  const d = m.querySelector('desc'); if (d) d.textContent = '巨浪環抱孤帆，蜃眼藏在浪頭，筆勢呼應水字。墨畫蒼生繁體橫書、InkWild 與寫意朱印（由直書字標的零件排成）。';
  out.svg = m.outerHTML; return out;
}, H);
await browser.close();
console.log(JSON.stringify({ viewBox: res.viewBox, box: res.box, chars: res.chars, ink: res.ink, seal: res.seal }, null, 1));
if (process.argv.includes('--write')) { fs.writeFileSync(OUT, "<?xml version='1.0' encoding='utf-8'?>\n" + res.svg + '\n'); console.log('寫好了 ' + path.relative(root, OUT)); }

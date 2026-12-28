// 試玩版（App 5995230）的商店圖：正式版的定稿圖上蓋一方朱紅的籤，寫 DEMO／試玩版／试玩版，其餘一點不動（2026-12-28）。
// 用法：NODE_PATH=$(npm root -g) node assets/steam/wordmark/demo-tag.mjs   → 寫進 assets/steam/demo/
// 字型同 render.mjs：desktop/ 的 Fontsource 套件（先在 desktop/ 跑 npm ci），或 FONTSOURCE 指到別處的 node_modules/@fontsource。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url)), STEAM = path.resolve(HERE, '..'), OUT = path.join(STEAM, 'demo');
const FONTS = path.resolve(process.env.FONTSOURCE || path.join(STEAM, '../../desktop/node_modules/@fontsource'));
if (!fs.existsSync(path.join(FONTS, 'lxgw-wenkai-tc', '700.css'))) { console.error('缺字型套件 @fontsource/lxgw-wenkai-tc：先在 desktop/ 跑 npm ci（或設 FONTSOURCE）'); process.exit(1); }
const T = { en: 'DEMO', zh: '試玩版', 'zh-Hans': '试玩版' };
// h 籤高；r、b 離右緣、下緣；x、y 給了就照左上角擺（標誌用）
const JOBS = [
  ...['en', 'zh', 'zh-Hans'].map(l => ({ src: 'store/header_capsule_920x430' + (l === 'en' ? '' : '_' + l) + '.png', l, h: 74, r: 26, b: 26 })),
  ...['en', 'zh', 'zh-Hans'].map(l => ({ src: 'store/main_capsule_1232x706' + (l === 'en' ? '' : '_' + l) + '.png', l, h: 104, r: 34, b: 34 })),
  { src: 'store/small_capsule_462x174.png', l: 'en', h: 50, r: 10, b: 8 },
  { src: 'store/vertical_capsule_748x896.png', l: 'en', h: 100, r: 30, b: 30 },
  { src: 'library/library_capsule_600x900.png', l: 'en', h: 88, r: 26, b: 26 },
  { src: 'library/library_logo_en_light_1280.png', l: 'en', h: 78, x: 1010, y: 236 },
  { src: 'library/library_logo_zh_light_1280.png', l: 'zh', h: 72, x: 1026, y: 367 },
  { src: 'library/library_logo_zh-Hans_light_1280.png', l: 'zh-Hans', h: 72, x: 1026, y: 367 },
];
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png' };
const browser = await chromium.launch(), page = await browser.newPage();
await page.route('http://art.local/**', (r) => { const p = decodeURIComponent(new URL(r.request().url()).pathname);
  if (p === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><link rel="stylesheet" href="/fonts/lxgw-wenkai-tc/700.css"><body>' });
  const f = p.startsWith('/fonts/') ? path.join(FONTS, p.slice(7)) : path.join(STEAM, p.slice(1)); return fs.existsSync(f) ? r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
await page.goto('http://art.local/');
for (const j of JOBS) {
  const res = await page.evaluate(async ({ j, text }) => {
    const im = new Image(); im.src = '/' + j.src; await im.decode(); const W = im.naturalWidth, H = im.naturalHeight, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
    const px = j.h * (j.l === 'en' ? 0.66 : 0.68), F = '700 ' + px + 'px "LXGW WenKai TC"'; await document.fonts.load(F, text); if (!document.fonts.check(F, text)) throw new Error('字型沒載到');
    c.font = F; const sp = px * (j.l === 'en' ? 0.1 : 0.06), ws = [...text].map(ch => c.measureText(ch).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (text.length - 1), pad = j.h * 0.3, w = tw + pad * 2, x = j.x != null ? j.x : W - j.r - w, y = j.y != null ? j.y : H - j.b - j.h;
    // 籤：朱底，四邊微微不齊（照固定的種子），右下一點影子
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647 - 0.5) * j.h * 0.035;
    const edge = (x0, y0, x1, y1, n) => { const a = []; for (let i = 0; i < n; i++) { const t = i / n; a.push([x0 + (x1 - x0) * t + rnd(), y0 + (y1 - y0) * t + rnd()]); } return a; };
    const pts = [...edge(x, y, x + w, y, 14), ...edge(x + w, y, x + w, y + j.h, 6), ...edge(x + w, y + j.h, x, y + j.h, 14), ...edge(x, y + j.h, x, y, 6)];
    c.save(); c.shadowColor = 'rgba(20,14,8,.42)'; c.shadowBlur = j.h * 0.14; c.shadowOffsetY = j.h * 0.05; c.fillStyle = '#b4392a'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.restore();
    c.fillStyle = '#fbf3e2'; c.textBaseline = 'alphabetic'; let asc = 0, desc = 0; for (const ch of text) { const m = c.measureText(ch); asc = Math.max(asc, m.actualBoundingBoxAscent); desc = Math.max(desc, m.actualBoundingBoxDescent); }
    let tx = x + pad; const ty = y + j.h / 2 + (asc - desc) / 2; [...text].forEach((ch, i) => { c.fillText(ch, tx, ty); tx += ws[i] + sp; });
    return { url: cv.toDataURL('image/png'), box: [x, y, w, j.h].map(Math.round), size: [W, H], out: x + w > W || y + j.h > H };
  }, { j, text: T[j.l] });
  const name = 'demo_' + path.basename(j.src); fs.writeFileSync(path.join(OUT, name), Buffer.from(res.url.split(',')[1], 'base64')); console.log(name, res.size.join('x'), 'tag', res.box.join(','), res.out ? 'OUT!' : '');
}
await browser.close();

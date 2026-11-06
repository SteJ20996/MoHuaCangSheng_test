// 成就的圖示與 Steamworks 後台要填的表（v0.9.54）
// NODE_PATH=$(npm root -g) node scripts/make-ach-icons.mjs
// 產出：
//   assets/achievements/<API名>.png        拿到的（朱紅印、紙色字，256×256；Valve 建議 256 的 PNG，最小 64）
//   assets/achievements/<API名>_locked.png 還沒拿到的（灰底、淡字；隱藏成就寫「？」）
//   docs/ACHIEVEMENTS.md                   每一條的 API 名、繁中、簡中、英文、隱藏與否、圖檔（照 src/ach.js 產生，不要手改）
// 字用桌面版帶的霞鶩文楷 TC Bold（desktop/node_modules/@fontsource/lxgw-wenkai-tc，先在 desktop/ 跑過 npm ci）；簡體照 src/i18n.js 轉
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fontCss = path.join(root, 'desktop/node_modules/@fontsource/lxgw-wenkai-tc/700.css');
if (!fs.existsSync(fontCss)) { console.error('找不到霞鶩文楷：先在 desktop/ 跑 npm ci'); process.exit(2); }
const outDir = path.join(root, 'assets/achievements'); fs.mkdirSync(outDir, { recursive: true });
const tmp = path.join(root, '.ach-icons.html');
fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${pathToFileURL(fontCss).href}">
<style>html,body{margin:0;background:transparent}</style><canvas id="c" width="256" height="256"></canvas>
<script src="${pathToFileURL(path.join(root, 'src/hans.js')).href}"></script>
<script src="${pathToFileURL(path.join(root, 'src/i18n.js')).href}"></script>
<script src="${pathToFileURL(path.join(root, 'src/ach.js')).href}"></script>`);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 256, height: 256 } });
await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
const chars = [...new Set((await page.evaluate(() => ACH.LIST.map(a => a.ch).join('') + '？')).split(''))].join('');
await page.evaluate(async (t) => { await document.fonts.load('700 200px "LXGW WenKai TC"', t); }, chars);
// 一張印：拿到的是朱紅底、內一圈紙色細框、紙色字，字邊帶一點墨的毛；沒拿到的是灰底淡字
const draw = async (ch, got) => page.evaluate(({ ch, got }) => {
  const c = document.getElementById('c'), x = c.getContext('2d'), S = 256;
  x.clearRect(0, 0, S, S);
  const rnd = (() => { let a = [...ch].reduce((h, s) => h * 31 + s.codePointAt(0), 7) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
  x.fillStyle = got ? '#b4392a' : '#4c4741'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { x.fillStyle = got ? `rgba(${rnd() < 0.5 ? '90,20,12' : '230,120,95'},${0.05 + rnd() * 0.08})` : `rgba(${rnd() < 0.5 ? '20,18,16' : '120,114,104'},${0.05 + rnd() * 0.08})`; x.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1 + rnd() * 3); }   // 印泥的顆粒
  x.strokeStyle = got ? 'rgba(246,238,220,.85)' : 'rgba(170,162,150,.55)'; x.lineWidth = 6; x.strokeRect(18, 18, S - 36, S - 36);
  // 字照墨跡的範圍置中（v0.9.58）：字型的上下留白不對稱，照 textBaseline 擺會平均偏下十二點、左右差五點
  const font = '700 168px "LXGW WenKai TC"', B = 400, o = document.createElement('canvas'); o.width = o.height = B;
  const ox = o.getContext('2d'); ox.font = font; ox.textAlign = 'center'; ox.textBaseline = 'middle'; ox.fillStyle = '#000'; ox.fillText(ch, B / 2, B / 2);
  const px = ox.getImageData(0, 0, B, B).data; let x0 = B, x1 = -1, y0 = B, y1 = -1;
  for (let yy = 0; yy < B; yy++) for (let xx = 0; xx < B; xx++) if (px[(yy * B + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
  const dx = x1 < 0 ? 0 : B / 2 - (x0 + x1 + 1) / 2, dy = y1 < 0 ? 0 : B / 2 - (y0 + y1 + 1) / 2;
  x.fillStyle = got ? '#f6eedc' : '#a39b8e'; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(ch, S / 2 + dx, S / 2 + dy);
  return c.toDataURL('image/png').split(',')[1];
}, { ch, got });
const list = await page.evaluate(() => ACH.LIST.map(a => Object.assign({}, a, { hans: I18N.toHans(a.name), hansDesc: I18N.toHans(a.desc) })));
for (const a of list) {
  fs.writeFileSync(path.join(outDir, a.id + '.png'), Buffer.from(await draw(a.ch, true), 'base64'));
  fs.writeFileSync(path.join(outDir, a.id + '_locked.png'), Buffer.from(await draw(a.hidden ? '？' : a.ch, false), 'base64'));
}
await browser.close(); fs.rmSync(tmp, { force: true });
const esc = (s) => String(s).replace(/\|/g, '\\|');
let md = '# 成就清單（Steamworks 後台照這張表填）\n\n由 `scripts/make-ach-icons.mjs` 從 `src/ach.js` 產生，不要手改；改了 `src/ach.js` 就重跑。API 名定了就別改（改了玩家已經拿到的會對不上）。\n\n'
  + '共 ' + list.length + ' 條（Valve 對還沒建立信任的新遊戲上限 100 條）。圖示在 `assets/achievements/`：`<API名>.png` 拿到的、`<API名>_locked.png` 還沒拿到的，都是 256×256 PNG。\n\n'
  + '| # | API 名 | 繁中 | 簡中 | 英文 | 隱藏 | 試玩拿得到 |\n|---|---|---|---|---|---|---|\n';
list.forEach((a, i) => { md += `| ${i + 1} | \`${a.id}\` | **${esc(a.name)}**：${esc(a.desc)} | **${esc(a.hans)}**：${esc(a.hansDesc)} | **${esc(a.en)}**: ${esc(a.enDesc)} | ${a.hidden ? '是' : ''} | ${a.demo ? '○' : ''} |\n`; });
fs.writeFileSync(path.join(root, 'docs/ACHIEVEMENTS.md'), md);
console.log('icons ' + list.length * 2 + ' → ' + path.relative(root, outDir) + '；docs/ACHIEVEMENTS.md');

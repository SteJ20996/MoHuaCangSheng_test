// 成就的圖示與 Steamworks 後台要填的表（v0.9.54；v0.9.58 起照 scripts/ach-art/art.js「字有其性」畫）
// NODE_PATH=$(npm root -g) node scripts/make-ach-icons.mjs
// 產出：
//   assets/achievements/<API名>.png        拿到的：紙上填墨的字，加這個字自己的樣子（火有火苗、旦是日出地平線……；256×256，Valve 建議 256 的 PNG，最小 64）
//   assets/achievements/<API名>_locked.png 還沒拿到的：只鉤出字的輪廓（雙鉤）；隱藏成就是「？」，旁邊一點小提示
//   docs/ACHIEVEMENTS.md                   每一條的 API 名、繁中、簡中、英文、隱藏與否（含提示）、圖檔（照 src/ach.js 產生，不要手改）
// 字的輪廓在 scripts/ach-art/glyphs.js（霞鶩文楷 TC Bold，改了 src/ach.js 的字要先跑 scripts/ach-art/make-glyphs.cjs）；
// 霞鶩文楷的網頁字型只當後備（desktop/node_modules/@fontsource/lxgw-wenkai-tc，先在 desktop/ 跑過 npm ci）；簡體照 src/i18n.js 轉
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fontCss = path.join(root, 'desktop/node_modules/@fontsource/lxgw-wenkai-tc/700.css');
const outDir = path.join(root, 'assets/achievements'); fs.mkdirSync(outDir, { recursive: true });
const tmp = path.join(root, '.ach-icons.html');
const src = (f) => pathToFileURL(path.join(root, f)).href;
fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8">${fs.existsSync(fontCss) ? `<link rel="stylesheet" href="${pathToFileURL(fontCss).href}">` : ''}
<style>html,body{margin:0;background:transparent}</style>
<script src="${src('src/hans.js')}"></script><script src="${src('src/i18n.js')}"></script><script src="${src('src/ach.js')}"></script>
<script src="${src('scripts/ach-art/glyphs.js')}"></script><script src="${src('scripts/ach-art/art.js')}"></script>`);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 256, height: 256 } });
await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
const missing = await page.evaluate(() => [...new Set(ACH.LIST.map(a => a.ch).join('') + '？！')].filter(c => !(window.GLYPHS || {})[c]).join(''));
if (missing) { console.error('scripts/ach-art/glyphs.js 少了這些字的輪廓：' + missing + '——先跑 node scripts/ach-art/make-glyphs.cjs'); await browser.close(); fs.rmSync(tmp, { force: true }); process.exit(2); }
const noArt = await page.evaluate(() => ACH.LIST.filter(a => !ACH_ART.ART[a.id]).map(a => a.id).join(' '));
if (noArt) console.warn('這幾條還沒有自己的畫法，只填墨：' + noArt);
const draw = async (id, got) => page.evaluate(({ id, got }) => {
  const a = ACH.LIST.find(q => q.id === id), c = document.createElement('canvas'); c.width = c.height = ACH_ART.S;
  ACH_ART.draw(c.getContext('2d'), a, got, 0);
  return c.toDataURL('image/png').split(',')[1];
}, { id, got });
const list = await page.evaluate(() => ACH.LIST.map(a => Object.assign({}, a, { hans: I18N.toHans(a.name), hansDesc: I18N.toHans(a.desc) })));
for (const a of list) {
  fs.writeFileSync(path.join(outDir, a.id + '.png'), Buffer.from(await draw(a.id, true), 'base64'));
  fs.writeFileSync(path.join(outDir, a.id + '_locked.png'), Buffer.from(await draw(a.id, false), 'base64'));
}
await browser.close(); fs.rmSync(tmp, { force: true });
const esc = (s) => String(s).replace(/\|/g, '\\|');
let md = '# 成就清單（Steamworks 後台照這張表填）\n\n由 `scripts/make-ach-icons.mjs` 從 `src/ach.js` 產生，不要手改；改了 `src/ach.js` 就重跑。API 名定了就別改（改了玩家已經拿到的會對不上）。\n\n'
  + '共 ' + list.length + ' 條（Valve 對還沒建立信任的新遊戲上限 100 條）。圖示在 `assets/achievements/`：`<API名>.png` 拿到的、`<API名>_locked.png` 還沒拿到的，都是 256×256 PNG。\n\n'
  + '| # | API 名 | 繁中 | 簡中 | 英文 | 隱藏 | 試玩拿得到 |\n|---|---|---|---|---|---|---|\n';
list.forEach((a, i) => { md += `| ${i + 1} | \`${a.id}\` | **${esc(a.name)}**：${esc(a.desc)} | **${esc(a.hans)}**：${esc(a.hansDesc)} | **${esc(a.en)}**: ${esc(a.enDesc)} | ${a.hidden ? '是' + (a.hint ? '（遊戲裡的提示：' + esc(a.hint) + '）' : '') : ''} | ${a.demo ? '○' : ''} |\n`; });
fs.writeFileSync(path.join(root, 'docs/ACHIEVEMENTS.md'), md);
console.log('icons ' + list.length * 2 + ' → ' + path.relative(root, outDir) + '；docs/ACHIEVEMENTS.md');

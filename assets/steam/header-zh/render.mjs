// 頁首圖中文版（2026-12-13）第二步：在 erase.py 擦好的底上寫中文字標，出四張候選到 assets/steam/store/。
//
// 用法（在庫的根目錄）：
//   python3 assets/steam/header-zh/erase.py
//   (cd desktop && npm ci)                       # 字型用桌面版釘好的 Fontsource 套件（霞鶩文楷 TC、思源宋體 TC／SC 5.3.1）
//   NODE_PATH=$(npm root -g) node assets/steam/header-zh/render.mjs [輸出資料夾]
// 不想裝整個 desktop/ 的話，另找地方裝那三個字型套件，FONTSOURCE 指到它的 node_modules/@fontsource。
// 不用開伺服器：頁面、底圖、品牌 SVG、字型都由這支程式從本機檔案直接供應。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'assets/steam/store'));
const FONTS = path.resolve(process.env.FONTSOURCE || path.join(ROOT, 'desktop/node_modules/@fontsource'));
const ERASED = path.join(HERE, 'erased.png');
for (const pkg of ['noto-serif-tc', 'noto-serif-sc', 'lxgw-wenkai-tc']) {
  if (!fs.existsSync(path.join(FONTS, pkg, '700.css'))) { console.error('缺字型套件 @fontsource/' + pkg + '：先在 desktop/ 跑 npm ci（或設 FONTSOURCE）'); process.exit(1); }
}
if (!fs.existsSync(ERASED)) { console.error('缺 ' + path.relative(ROOT, ERASED) + '：先跑 python3 assets/steam/header-zh/erase.py'); process.exit(1); }

// 四張候選：字標擺在英文版字標那一塊（左邊對齊英文版 InkWild 的左緣 152，上下置中在 193.5）。
// 甲：思源宋體粗（跟中文版輪播封面、中文遊戲庫標誌同一種字）；乙：霞鶩文楷粗（品牌字標的字）。
const COMMON = { cy: 193.5, left: 152, iwRatio: 0.66 };
const VARIANTS = [
  { name: 'header_capsule_920x430_zh', script: 'hant', style: 'ming', size: 62, track: 0.10, gap: 13 },
  { name: 'header_capsule_920x430_zh-Hans', script: 'hans', style: 'ming', size: 62, track: 0.10, gap: 13 },
  { name: 'header_capsule_920x430_zh_kai', script: 'hant', style: 'kai', size: 64, track: 0.08, gap: 12 },
  { name: 'header_capsule_920x430_zh-Hans_kai', script: 'hans', style: 'kai', size: 64, track: 0.08, gap: 12 },
];

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff' };
function local(url) {
  const p = decodeURIComponent(new URL(url).pathname);
  if (p === '/compose.html') return path.join(HERE, 'compose.html');
  if (p === '/erased.png') return ERASED;
  if (p === '/brand.svg') return path.join(ROOT, 'assets/brand/InkWild-Water-H.svg');
  if (p.startsWith('/fonts/')) {
    const f = path.resolve(FONTS, p.slice('/fonts/'.length));
    if (f.startsWith(FONTS + path.sep)) return f;
  }
  return null;
}

fs.mkdirSync(OUT, { recursive: true });
const written = [];
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 940, height: 450 } });
  await page.route('http://header.local/**', (route) => {
    const f = local(route.request().url());
    if (!f || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.goto('http://header.local/compose.html', { waitUntil: 'load' });
  for (const v of VARIANTS) {
    const r = await page.evaluate((o) => window.make(o), Object.assign({}, COMMON, v));
    const file = path.join(OUT, v.name + '.png');
    fs.writeFileSync(file, Buffer.from(r.url.split(',')[1], 'base64'));
    written.push(file);
    const b = r.box;
    console.log(path.relative(ROOT, file), '字標 x', Math.round(b.x0), '–', Math.round(b.x0 + b.tw), '、y', Math.round(b.top), '–', Math.round(b.top + b.blockH));
  }
} finally {
  await browser.close();
}
// 畫布只寫得出帶透明度的 PNG；整張不透明，照商店頁其他圖存成 RGB（不失真，檔小三成）
execFileSync('python3', ['-c', "import sys\nfrom PIL import Image\nfor f in sys.argv[1:]:\n  im = Image.open(f)\n  assert im.getextrema()[3][0] == 255, f\n  im.convert('RGB').save(f, optimize=True)", ...written], { stdio: 'inherit' });

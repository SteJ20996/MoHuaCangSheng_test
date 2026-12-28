// 商店圖換字標（2026-12-13 使用者選乙：中文字標一律用霞鶩文楷粗）第二步：在 erase.py 擦好的底上寫字，蓋回 assets/steam/ 的圖。
//
// 用法（在庫的根目錄）：
//   python3 assets/steam/wordmark/erase.py
//   (cd desktop && npm ci)                       # 字型用桌面版釘好的 Fontsource 套件（霞鶩文楷 TC 5.3.1）
//   NODE_PATH=$(npm root -g) node assets/steam/wordmark/render.mjs [輸出資料夾] [名,…]
// 輸出資料夾不給就直接寫回 assets/steam/（store/、library/ 底下）；名照下面 JOBS 的 out，不給就全做。
// 不想裝整個 desktop/ 的話，另找地方裝 @fontsource/lxgw-wenkai-tc@5.3.1，FONTSOURCE 指到它的 node_modules/@fontsource。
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
const STEAM = path.join(ROOT, 'assets/steam');
const OUT = path.resolve(process.argv[2] || STEAM);
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const FONTS = path.resolve(process.env.FONTSOURCE || path.join(ROOT, 'desktop/node_modules/@fontsource'));
if (!fs.existsSync(path.join(FONTS, 'lxgw-wenkai-tc', '700.css'))) { console.error('缺字型套件 @fontsource/lxgw-wenkai-tc：先在 desktop/ 跑 npm ci（或設 FONTSOURCE）'); process.exit(1); }

const INK = '#26231f', PAPER = '#efe5cf';          // 品牌的墨色、紙色
// base：erase.py 擦好的底（work/<base>.png）。量的數都是原圖上的點（連續座標：第 n 點的左緣是 n）。
const JOBS = [
  // 頁首圖：深色底，紙色的字；中文的墨左緣對齊英文版 InkWild 的左緣 152、寬 267，整塊上下置中在標誌的中線 193.5
  { out: 'store/header_capsule_920x430_zh.png', base: 'header', script: 'hant', color: PAPER, lockup: { cjk: { left: 152, width: 267, cy: 193.5 } } },
  { out: 'store/header_capsule_920x430_zh-Hans.png', base: 'header', script: 'hans', color: PAPER, lockup: { cjk: { left: 152, width: 267, cy: 193.5 } } },
  // 輪播封面、遊戲庫標誌的中文版：原本的 InkWild 不動（墨框左、上、右），中文照品牌字標擺回去
  { out: 'store/main_capsule_1232x706_zh.png', base: 'main_zh', script: 'hant', color: INK, lockup: { inkwild: [364, 192, 569] } },
  { out: 'store/main_capsule_1232x706_zh-Hans.png', base: 'main_zh', script: 'hans', color: INK, lockup: { inkwild: [364, 192, 569] } },
  { out: 'library/library_logo_zh_1280.png', base: 'logo_zh', script: 'hant', color: INK, lockup: { inkwild: [696, 264, 1163] } },
  { out: 'library/library_logo_zh-Hans_1280.png', base: 'logo_zh', script: 'hans', color: INK, lockup: { inkwild: [696, 264, 1163] } },
  // 英文版字標底下的小字：每個字的墨心對準原本那個字，整行墨的上下緣照原本的
  { out: 'store/small_capsule_462x174.png', base: 'small', script: 'hant', color: INK, subtitle: { centres: [178.5, 214, 250.5, 286.5], top: 103, bottom: 136 } },
  { out: 'store/vertical_capsule_748x896.png', base: 'vertical', script: 'hant', color: INK, subtitle: { centres: [293.5, 348.5, 403, 458], top: 180, bottom: 230 } },
  { out: 'library/library_capsule_600x900.png', base: 'libcap', script: 'hant', color: INK, subtitle: { centres: [233.5, 279, 324.5, 369.5], top: 170, bottom: 212 } },
  { out: 'library/library_logo_en_1280.png', base: 'logo_en', script: 'hant', color: INK, subtitle: { centres: [704, 785, 866, 946.5], top: 186, bottom: 260 } },
  // 定稿的英文版頁首與輪播封面（2026-12-13 使用者說小字也換）
  { out: 'store/header_capsule_920x430.png', base: 'header_en', script: 'hant', color: PAPER, subtitle: { centres: [254, 279, 305, 330], top: 208, bottom: 231 } },
  { out: 'store/main_capsule_1232x706.png', base: 'main_en', script: 'hant', color: INK, subtitle: { centres: [386, 424, 462, 499.5], top: 197, bottom: 232 } },
];

// 2026-12-28 大字標：後台上傳時要確認「標誌看得清楚、佔圖的三分之一以上」，原本頁首與輪播封面的字標只有兩成高。整個字標重排成直疊。
// 跑法：BIG=1 node …/render.mjs [輸出資料夾] [名,…]（先跑 erase.py header_big main_big vertical_big libcap_big）
const HEAD = { cx: 231, top: 34, emblem: 168 }, MAIN = { cx: 368, top: 26, emblem: 196 };
const EN = (a, b, g1, g2) => [{ k: 'iw', w: a, gap: g1 }, { k: 'cjk', w: b, gap: g2 }], ZH = (a, b, g1, g2) => [{ k: 'cjk', w: a, gap: g1 }, { k: 'iw', w: b, gap: g2 }];
const JOBS_BIG = [
  { out: 'store/header_capsule_920x430.png', base: 'header_big', script: 'hant', color: PAPER, stack: { ...HEAD, rows: EN(412, 262, 26, 24) } },
  { out: 'store/header_capsule_920x430_zh.png', base: 'header_big', script: 'hant', color: PAPER, stack: { ...HEAD, rows: ZH(408, 262, 22, 24) } },
  { out: 'store/header_capsule_920x430_zh-Hans.png', base: 'header_big', script: 'hans', color: PAPER, stack: { ...HEAD, rows: ZH(408, 262, 22, 24) } },
  { out: 'store/main_capsule_1232x706.png', base: 'main_big', script: 'hant', color: INK, stack: { ...MAIN, rows: EN(660, 420, 28, 28) } },
  { out: 'store/main_capsule_1232x706_zh.png', base: 'main_big', script: 'hant', color: INK, stack: { ...MAIN, rows: ZH(642, 420, 24, 26) } },
  { out: 'store/main_capsule_1232x706_zh-Hans.png', base: 'main_big', script: 'hans', color: INK, stack: { ...MAIN, rows: ZH(642, 420, 24, 26) } },
  { out: 'store/vertical_capsule_748x896.png', base: 'vertical_big', script: 'hant', color: INK, drop: { y: 250, by: 122 }, stack: { cx: 374, top: 22, emblem: 150, rows: EN(660, 330, 22, 22) } },
  { out: 'library/library_capsule_600x900.png', base: 'libcap_big', script: 'hant', color: INK, drop: { y: 245, by: 82 }, stack: { cx: 300, top: 26, emblem: 152, rows: EN(546, 300, 22, 20) } },
];

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff' };
function local(url) {
  const p = decodeURIComponent(new URL(url).pathname);
  if (p === '/compose.html') return path.join(HERE, 'compose.html');
  if (p === '/brand.svg') return path.join(ROOT, 'assets/brand/InkWild-Water-H.svg');
  if (/^\/work\/[\w-]+\.png$/.test(p)) return path.join(HERE, p);
  if (p.startsWith('/fonts/')) {
    const f = path.resolve(FONTS, p.slice('/fonts/'.length));
    if (f.startsWith(FONTS + path.sep)) return f;
  }
  return null;
}

const jobs = (process.env.BIG ? JOBS_BIG : JOBS).filter(j => !ONLY || ONLY.includes(j.out) || ONLY.includes(path.basename(j.out)));
for (const j of jobs) {
  if (!fs.existsSync(path.join(HERE, 'work', j.base + '.png'))) { console.error('缺 work/' + j.base + '.png：先跑 python3 assets/steam/wordmark/erase.py'); process.exit(1); }
}
const written = [];
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.route('http://steam.local/**', (route) => {
    const f = local(route.request().url());
    if (!f || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.goto('http://steam.local/compose.html', { waitUntil: 'load' });
  for (const j of jobs) {
    const r = await page.evaluate((o) => window.make(o), j);
    const file = path.join(OUT, j.out);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(r.url.split(',')[1], 'base64'));
    written.push(file);
    const i = r.info, f = (v) => Math.round(v);
    if (j.stack) { console.log(path.basename(file), '字標 x ' + f(i.box.x0) + '–' + f(i.box.x1) + '、y ' + f(i.box.y0) + '–' + f(i.box.y1) + '，佔全圖 ' + (i.share * 100).toFixed(1) + '%'); continue; }
    console.log(path.relative(ROOT, file), '字', f(i.em) + ' 點', i.cjk ? '中文墨框 x ' + f(i.cjk.x0) + '–' + f(i.cjk.x1) + '、y ' + f(i.cjk.y0) + '–' + f(i.cjk.y1) + '；InkWild x ' + f(i.inkwild.x0) + '–' + f(i.inkwild.x1) + '、y ' + f(i.inkwild.y0) + '–' + f(i.inkwild.y1) : '每個字 x ' + i.boxes.map(b => f(b[0]) + '–' + f(b[1])).join('、'));
  }
} finally {
  await browser.close();
}
// 畫布只寫得出帶透明度的 PNG：整張不透明的（商店圖）照其他圖存成 RGB（不失真，檔小三成）；遊戲庫標誌是透明底，照舊留透明度
execFileSync('python3', ['-c', "import sys\nfrom PIL import Image\nfor f in sys.argv[1:]:\n  im = Image.open(f)\n  (im.convert('RGB') if im.getextrema()[3][0] == 255 else im).save(f, optimize=True)", ...written], { stdio: 'inherit' });

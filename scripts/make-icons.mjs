// 從標誌原檔產生桌面版的圖示（v0.9.42，標誌 E「山鷹離峰」，使用者定）
//   NODE_PATH=$(npm root -g) node scripts/make-icons.mjs
// 讀 assets/brand/InkWild-E-Shan-Icon.svg（墨鷹自手寫「山」字中峰起飛），寫出：
//   desktop/icon.ico  Windows 執行檔的圖示（16／24／32／48／64／128／256，每一張都是 PNG）
//   desktop/icon.png  512，給視窗（Linux 的視窗與工作列）用
// 兩個決定（量過才定的，見 docs/DAILY.md〈二十八〉）：
//   1. 墊一塊紙色圓角方塊（#efe5cf，細褐邊）：墨色的鷹放在透明底上，Steam 與 Windows 深色工作列幾乎看不見
//   2. 小尺寸把筆畫描粗（32 以下 28、48 描 14，單位是原檔的座標；64 以上照原檔），縮小時翅膀與「山」不會糊掉
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(root, 'assets', 'brand', 'InkWild-E-Shan-Icon.svg'), 'utf8');
const VB = (/viewBox="([^"]+)"/.exec(src) || [])[1];
const paths = src.match(/<path\b[^>]*\/>/g) || [];
if (!VB || paths.length < 2) { console.error('讀不懂 InkWild-E-Shan-Icon.svg（要有 viewBox 與兩條 path）'); process.exit(1); }
const PAPER = '#efe5cf', EDGE = '#c9b48c', INK = '#26231f';
const thickFor = (s) => s <= 32 ? 28 : s <= 48 ? 14 : 0;
const svgAt = (size) => {
  const t = thickFor(size), pad = size * 0.1, s = size - 2 * pad, r = Math.round(size * 0.18);
  const body = paths.map(p => t ? p.replace(/\/>$/, ` stroke="${INK}" stroke-width="${t}" stroke-linejoin="round"/>`) : p).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">`
    + `<rect x="0.5" y="0.5" width="${size - 1}" height="${size - 1}" rx="${r}" fill="${PAPER}" stroke="${EDGE}" stroke-width="${Math.max(1, size / 128)}"/>`
    + `<svg x="${pad}" y="${pad}" width="${s}" height="${s}" viewBox="${VB}">${body}</svg></svg>`;
};
const browser = await pw.chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
const shot = async (size) => {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svgAt(size)}</body></html>`);
  return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
};
const SIZES = [16, 24, 32, 48, 64, 128, 256];
const pngs = [];
for (const s of SIZES) pngs.push(await shot(s));
const big = await shot(512);
await browser.close();
// ICO：6 位元組檔頭＋每張 16 位元組目錄＋各張 PNG（Windows Vista 起每個尺寸都認 PNG）
const head = Buffer.alloc(6 + 16 * SIZES.length);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(SIZES.length, 4);
let off = head.length;
SIZES.forEach((s, i) => {
  const e = 6 + 16 * i, n = pngs[i].length;
  head.writeUInt8(s >= 256 ? 0 : s, e); head.writeUInt8(s >= 256 ? 0 : s, e + 1);
  head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3);
  head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(n, e + 8); head.writeUInt32LE(off, e + 12);
  off += n;
});
fs.writeFileSync(path.join(root, 'desktop', 'icon.ico'), Buffer.concat([head, ...pngs]));
fs.writeFileSync(path.join(root, 'desktop', 'icon.png'), big);
console.log('desktop/icon.ico（' + SIZES.join('／') + '）、desktop/icon.png（512）寫好了');

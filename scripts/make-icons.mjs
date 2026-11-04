// 從標誌原檔產生桌面版的圖示（v0.9.42，標誌 E「山鷹離峰」，使用者定）
//   NODE_PATH=$(npm root -g) node scripts/make-icons.mjs
// 讀 assets/brand/InkWild-E-Shan-Icon.svg（墨鷹自手寫「山」字中峰起飛），寫出：
//   desktop/icon.ico  Windows 執行檔的圖示（16／24／32／48／64／128／256，每一張都是 PNG）
//   desktop/icon.png  512，給視窗（Linux 的視窗與工作列）用
// 兩個決定（量過才定的，見 docs/DAILY.md〈二十八〉）：
//   1. 墊一塊紙色圓角方塊（#efe5cf，細褐邊）：墨色的鷹放在透明底上，Steam 與 Windows 深色工作列幾乎看不見
//   2. 小尺寸把筆畫描粗（單位是原檔的座標），縮小時翅膀與「山」不會糊掉
// v0.9.43（使用者：16 點的小圖示看得清楚一點）：48 以下改成貼著鷹與山裁（不留原檔四周的空白）、邊距縮到一兩點，
//   24 以下連細褐邊也拿掉（一點寬的邊在 16 點裡佔掉八分之一）；描粗照尺寸：16 → 40、24 → 32、32 → 24、48 → 14。
//   64 以上照原檔的構圖。放大比較過四種做法，見 docs/DAILY.md〈二十九〉。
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
// 每個尺寸怎麼畫：stroke 描粗、tight 貼著圖裁、pad 邊距（點）、edge 細褐邊
const SMALL = { 16: { stroke: 40, tight: true, pad: 1, edge: false }, 24: { stroke: 32, tight: true, pad: 1, edge: false },
  32: { stroke: 24, tight: true, pad: 2, edge: true }, 48: { stroke: 14, tight: true, pad: 4, edge: true } };
const browser = await pw.chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
// 鷹與山合起來的邊界（原檔座標），小尺寸照它裁
await page.setContent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB}" width="1000" height="1000"><g id="g">${paths.join('')}</g></svg>`);
const BB = await page.evaluate(() => { const b = document.getElementById('g').getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
const svgAt = (size) => {
  const o = SMALL[size] || { stroke: 0, tight: false, pad: size * 0.1, edge: true };
  const t = o.stroke, pad = o.pad, s = size - 2 * pad, r = Math.round(size * 0.18);
  let vb = VB;
  if (o.tight) { const side = Math.max(BB.w, BB.h) + t, cx = BB.x + BB.w / 2, cy = BB.y + BB.h / 2; vb = `${cx - side / 2} ${cy - side / 2} ${side} ${side}`; }
  const body = paths.map(p => t ? p.replace(/\/>$/, ` stroke="${INK}" stroke-width="${t}" stroke-linejoin="round"/>`) : p).join('');
  const rect = o.edge ? `<rect x="0.5" y="0.5" width="${size - 1}" height="${size - 1}" rx="${r}" fill="${PAPER}" stroke="${EDGE}" stroke-width="${Math.max(1, size / 128)}"/>`
    : `<rect x="0" y="0" width="${size}" height="${size}" rx="${r}" fill="${PAPER}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${rect}`
    + `<svg x="${pad}" y="${pad}" width="${s}" height="${s}" viewBox="${vb}">${body}</svg></svg>`;
};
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

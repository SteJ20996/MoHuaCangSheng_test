// 成就圖示要用的字型輪廓（v0.9.58）：從霞鶩文楷 TC Bold 讀出 src/ach.js 裡每個印上的字（加上「？」「！」），寫成 glyphs.js
// 改了 src/ach.js 的字才要重跑；要 opentype.js：npm i --no-save opentype.js@1.3.4（或裝在全域，NODE_PATH=$(npm root -g)）
// node scripts/ach-art/make-glyphs.cjs
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..');
const src = fs.readFileSync(path.join(root, 'src/ach.js'), 'utf8');
const chars = [...new Set((src.match(/ch: '([^']+)'/g) || []).map((m) => m.slice(5, -1)).join('') + '？！')].join('');
const data = require('./glyphdata.cjs')(chars);
const miss = [...chars].filter((c) => !data[c]);
if (miss.length) { console.error('字型裡找不到：' + miss.join('')); process.exit(2); }
const licFile = path.join(root, 'desktop/node_modules/@fontsource/lxgw-wenkai-tc/LICENSE');   // v0.9.59：這個檔進了遊戲，授權全文跟著（先在 desktop/ 跑過 npm ci）
if (!fs.existsSync(licFile)) { console.error('找不到霞鶩文楷的授權全文：' + licFile + '——先在 desktop/ 跑 npm ci'); process.exit(2); }
const lic = fs.readFileSync(licFile, 'utf8').trim();
fs.writeFileSync(path.join(__dirname, '..', '..', 'src', 'ach-glyphs.js'), '// 由 make-glyphs.cjs 產生，不要手改（霞鶩文楷 TC Bold 的輪廓，SIL OFL 1.1）\n/* 字型輪廓取自霞鶩文楷 TC Bold（LXGW WenKai TC），照 SIL OFL 1.1 隨附授權全文（v0.9.59 起這個檔進了遊戲）：\n\n' + lic + '\n*/\nwindow.GLYPHS=' + JSON.stringify(data) + ';\n');
console.log('glyphs ' + Object.keys(data).length + ' 字 → src/ach-glyphs.js（v0.9.59 起遊戲裡也用）');
// v0.10.23 第二章（ch2/，DLC）的成就另寫一份 ch2/ach-glyphs.js：只放本體沒有的字，併進 window.GLYPHS
const src2 = path.join(root, 'ch2/ach.js');
if (fs.existsSync(src2)) {
  const have = new Set([...chars]), chars2 = [...new Set((fs.readFileSync(src2, 'utf8').match(/id: 'YD_[A-Z_]+', g: 'youdu', ch: '[^']+'/g) || []).map((m) => m.match(/ch: '([^']+)'/)[1]).join(''))].filter((c) => !have.has(c)).join('');
  const data2 = require('./glyphdata.cjs')(chars2), miss2 = [...chars2].filter((c) => !data2[c]);
  if (miss2.length) { console.error('字型裡找不到（第二章）：' + miss2.join('')); process.exit(2); }
  fs.writeFileSync(path.join(root, 'ch2', 'ach-glyphs.js'), '// 由 scripts/ach-art/make-glyphs.cjs 產生，不要手改：第二章成就印上的字（霞鶩文楷 TC Bold 的輪廓，SIL OFL 1.1，授權全文見 src/ach-glyphs.js 的檔頭）\nwindow.GLYPHS=Object.assign(window.GLYPHS||{},' + JSON.stringify(data2) + ');\n');
  console.log('glyphs ' + Object.keys(data2).length + ' 字 → ch2/ach-glyphs.js（第二章）');
}

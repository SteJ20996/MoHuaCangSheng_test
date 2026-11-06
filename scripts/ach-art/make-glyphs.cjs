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
fs.writeFileSync(path.join(__dirname, 'glyphs.js'), '// 由 make-glyphs.cjs 產生，不要手改（霞鶩文楷 TC Bold 的輪廓，SIL OFL 1.1）\nwindow.GLYPHS=' + JSON.stringify(data) + ';\n');
console.log('glyphs ' + Object.keys(data).length + ' 字 → scripts/ach-art/glyphs.js');

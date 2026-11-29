// 日文介面的進度與補字（v0.9.93，docs/DAILY.md〈八十〉）：
//   程式：src/*.js 與 ch2/*.js（v0.10.75 起；第二章的 T_() 當 tr() 算）裡的 tr(繁體, 英文[, 日文]) 有幾處、已經有第三參數（日文）的有幾處；
//   頁面：index.html 有 data-en／data-en-title／data-en-ph 的，旁邊有沒有 data-ja*。
// 用法：NODE_PATH=$(npm root -g) node scripts/ja-check.mjs [--dump 檔.json [檔名]] [--apply 檔.json [檔名]]
//   --dump：把還沒有日文的 tr() 照（中文, 英文）原文去重寫成 [{ zh, en, at: ['檔:行'] }]（只看某個檔就加檔名，例：game.js）
//   --apply：讀 [{ zh, en, ja }]（ja 是日文那一個參數的原始碼，可以是表達式），對上原文相同、還沒有日文的 tr() 補第三參數
// 只報進度、不擋（結束碼一律 0）。
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SKIP = new Set(['hans.js', 'stars.js', 'ach-glyphs.js', 'en.js', 'i18n.js', 'ja-data.js']);
const args = process.argv.slice(2), opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const dumpTo = opt('--dump'), applyFrom = opt('--apply'), only = (dumpTo || applyFrom) ? args[args.indexOf(dumpTo ? '--dump' : '--apply') + 2] : null;
const files = ['src', 'ch2'].flatMap(d => fs.existsSync(path.join(root, d)) ? fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.js') && !SKIP.has(f)).map(f => d === 'src' ? f : d + '/' + f) : []).filter(f => !only || f === only);   // v0.10.75 也掃 ch2/（寫成 ch2/檔名）
const fileOf = (f) => path.join(root, f.includes('/') ? '' : 'src', f);
const isTr = (n) => { const e = n.expression; return (ts.isIdentifier(e) && (e.text === 'tr' || e.text === 'T_')) || (ts.isPropertyAccessExpression(e) && e.name.text === 'tr' && e.expression.getText() === 'EN'); };
function calls(file) {
  const src = fs.readFileSync(file, 'utf8'), sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS), out = [];
  (function visit(n) { if (ts.isCallExpression(n) && n.arguments.length >= 2 && isTr(n)) out.push({ n, sf, line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, zh: n.arguments[0].getText(sf), en: n.arguments[1].getText(sf), ja: n.arguments[2] ? n.arguments[2].getText(sf) : null }); ts.forEachChild(n, visit); })(sf);
  return { src, out };
}
if (applyFrom) {
  const want = new Map(); for (const x of JSON.parse(fs.readFileSync(applyFrom, 'utf8'))) if (x.ja) want.set(x.zh + '\u0001' + x.en, x.ja);
  let total = 0; const used = new Set();
  for (const f of files) { const file = fileOf(f), { src, out } = calls(file), ins = [];
    for (const c of out) { const k = c.zh + '\u0001' + c.en; if (!c.ja && c.n.arguments.length === 2 && want.has(k)) { ins.push([c.n.arguments[1].end, ', ' + want.get(k)]); used.add(k); } }
    if (!ins.length) continue; let s = src; ins.sort((a, b) => b[0] - a[0]); for (const [p, t] of ins) s = s.slice(0, p) + t + s.slice(p); fs.writeFileSync(file, s); total += ins.length; console.log(f + '：補了 ' + ins.length + ' 處'); }
  console.log('共補 ' + total + ' 處；表上對不到的 ' + [...want.keys()].filter(k => !used.has(k)).length + ' 條');
  process.exit(0);
}
const pairs = new Map(); let all = 0, done = 0;
console.log('檔案                   tr()   有日文    比例');
for (const f of files) { const { out } = calls(fileOf(f)); if (!out.length) continue; const d = out.filter(c => c.ja).length; all += out.length; done += d;
  console.log(f.padEnd(20) + String(out.length).padStart(7) + String(d).padStart(8) + String(Math.round(100 * d / out.length) + '%').padStart(8));
  for (const c of out) if (!c.ja) { const k = c.zh + '\u0001' + c.en; if (!pairs.has(k)) pairs.set(k, { zh: c.zh, en: c.en, at: [] }); pairs.get(k).at.push(f + ':' + c.line); } }
console.log('合計'.padEnd(18) + String(all).padStart(7) + String(done).padStart(8) + String(Math.round(100 * done / Math.max(1, all)) + '%').padStart(8));
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const en = (html.match(/data-en(-title|-ph)?="/g) || []).length, ja = (html.match(/data-ja(-title|-ph)?="/g) || []).length;
console.log('index.html：有英文的 ' + en + ' 處，有日文的 ' + ja + ' 處（生存之道另寫 .ja-only 那一份）');
if (dumpTo) { fs.writeFileSync(dumpTo, JSON.stringify([...pairs.values()], null, 1)); console.log('還沒有日文的 ' + pairs.size + ' 條（去重）寫進 ' + dumpTo); }

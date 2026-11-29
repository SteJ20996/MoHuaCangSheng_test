// 英文介面的進度與缺口（v0.9.81，docs/DAILY.md〈六十六〉）：
//   程式：掃 src/*.js 與 ch2/*.js（v0.10.75 起；第二章的 T_() 當 tr() 算）裡帶漢字的字串（註解不算），分三類——
//     已翻：在 tr(繁體, 英文) 的第一個參數裡（第二個參數是英文，裡面可以有地上的字，不算）；資料表裡成對的也算——
//       物件的 K: '中文' 旁邊有 enK（name 旁邊有 en，例：desc／enDesc、flavor／enFlavor），或陣列裡中文後面緊跟一個英文字串（例：['ghost', '魄不再越來越快', 'wraiths stop getting faster']）；
//     名字代號：單純幾個漢字、沒有標點（字庫的鍵、物品名、比對用的字），由 tn() 或資料表的 en 欄翻，不算句子；
//     未翻：其餘給人看的句子。
//   頁面：掃 index.html 的文字與 title／placeholder，扣掉有 data-en、data-en-title、data-en-ph、.zh-only、data-han、script／style／svg 裡的。
// 用法：NODE_PATH=$(npm root -g) node scripts/en-check.mjs [--list 檔名|all] [--html]
//   不帶參數只印總表；--list game.js 列出那個檔還沒翻的句子（行號：字）；--html 列出頁面上還沒有英文的字。
// 這支只報進度、不擋（結束碼一律 0）；擋的是冒煙測試裡「英文時畫面上不該有漢字」那一段。
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HAN = /[㐀-鿿豈-﫿]/;
const KANA = /[\u3040-\u30ff]/;
const PUNCT = /[　-〿＀-￯，。、；：？！「」『』（）《》〈〉…—·\s0-9A-Za-z%+\-./]/;
const SKIP_FILES = new Set(['hans.js', 'stars.js', 'ach-glyphs.js', 'en.js', 'i18n.js', 'ja-data.js']);
const args = process.argv.slice(2), listOf = args.includes('--list') ? args[args.indexOf('--list') + 1] || 'all' : null, showHtml = args.includes('--html');

function calleeName(call) {
  const e = call.expression;
  if (ts.isIdentifier(e)) return e.text;
  if (ts.isPropertyAccessExpression(e)) return e.name.text;
  return '';
}
function scanFile(file) {
  const src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const out = { done: 0, ids: 0, todo: [] };
  const where = (node) => {   // 'zh'：tr 的中文那邊；'en'：tr 的英文那邊；'name'：tn() 裡；'key'：物件的鍵；''：都不是
    let n = node;
    while (n.parent) {
      const p = n.parent;
      if (ts.isCallExpression(p)) {
        const k = calleeName(p), i = p.arguments.indexOf(n);
        if ((k === 'tr' || k === 'T' || k === 'T_') && i === 0) return 'zh';
        if ((k === 'tr' || k === 'T' || k === 'T_') && i >= 1) return 'en';
        if (k === 'tn' || k === 'nm' && ts.isPropertyAccessExpression(p.expression)) return 'name';
      }
      if (ts.isPropertyAssignment(p) && p.name === n) return 'key';
      if (ts.isPropertyAssignment(p) && p.initializer === n && ts.isObjectLiteralExpression(p.parent)) {   // K: '中文' 旁邊有 enK
        const k = p.name && (p.name.text || ''), want = k === 'name' || k === 'zh' ? 'en' : 'en' + k.charAt(0).toUpperCase() + k.slice(1);   // v0.10.75 第二章常寫成 { zh, en, ja }
        if (p.parent.properties.some(q => q.name && q.name.text === want)) return 'zh';
      }
      if (ts.isArrayLiteralExpression(p)) {   // 陣列裡中文後面緊跟英文
        const i = p.elements.indexOf(n), nx = p.elements[i + 1];
        if (nx && (ts.isStringLiteral(nx) || ts.isNoSubstitutionTemplateLiteral(nx)) && !HAN.test(nx.text) && /[A-Za-z]/.test(nx.text)) return 'zh';
      }
      if (ts.isElementAccessExpression(p) && p.argumentExpression === n) return 'key';
      if (ts.isFunctionLike(p) || ts.isSourceFile(p)) return '';
      n = p;
    }
    return '';
  };
  const visit = (node) => {
    let text = null;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) text = node.text;
    else if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) text = node.text;
    if (text !== null && HAN.test(text) && !KANA.test(text)) {   // v0.10.75 帶假名的是日文那一份（ja、jaFlavor……），不算沒翻
      const w = where(node);
      if (w === 'zh' || w === 'name') out.done++;
      else if (w === 'en') { /* 英文那邊可以有地上的字 */ }
      else if (w === 'key') out.ids++;
      else {
        const t = text.trim(), bare = t.length <= 6 && ![...t].some(c => PUNCT.test(c));
        if (bare) out.ids++;
        else out.todo.push([sf.getLineAndCharacterOfPosition(node.getStart()).line + 1, t]);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

// 頁面：很小的 HTML 掃描器（只認元素的開關與屬性，夠用就好）
function scanHtml(file) {
  const s = fs.readFileSync(file, 'utf8');
  const VOID = new Set(['br', 'input', 'img', 'meta', 'link', 'hr', 'wbr', 'source', 'col', 'area', 'base', 'path', 'circle', 'rect', 'stop', 'use', 'feGaussianBlur']);
  const stack = [], todo = []; let i = 0, line = 1, done = 0;
  const skipping = () => stack.some(e => e.skip);
  const lineAt = (k) => { while (i < k) { if (s[i] === '\n') line++; i++; } return line; };
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g; let m, last = 0;
  const text = (a, b) => { const t = s.slice(a, b); if (HAN.test(t) && !skipping()) todo.push([lineAt(a), t.replace(/\s+/g, ' ').trim().slice(0, 80)]); else if (HAN.test(t)) done++; };
  while ((m = re.exec(s))) {
    text(last, m.index); last = re.lastIndex;
    if (m[0].startsWith('<!--')) continue;
    const tag = m[1], attrs = m[2] || '', closing = m[0][1] === '/';
    if (closing) { for (let k = stack.length - 1; k >= 0; k--) if (stack[k].tag === tag) { stack.length = k; break; } continue; }
    const has = (a) => new RegExp('(^|\\s)' + a + '(=|\\s|$)').test(attrs);
    const cls = (attrs.match(/class="([^"]*)"/) || [])[1] || '';
    for (const a of ['title', 'placeholder', 'aria-label']) {
      const v = (attrs.match(new RegExp('(?:^|\\s)' + a + '="([^"]*)"')) || [])[1];
      if (v && HAN.test(v)) { const en = a === 'title' ? has('data-en-title') : a === 'placeholder' ? has('data-en-ph') : true; if (en || skipping() || has('data-han')) done++; else todo.push([lineAt(m.index), a + '="' + v.slice(0, 60) + '"']); }
    }
    const skip = has('data-en') || has('data-han') || /\bzh-only\b/.test(cls) || /^(script|style|svg|textarea)$/i.test(tag);
    if (!VOID.has(tag) && !m[3]) stack.push({ tag, skip });
  }
  text(last, s.length);
  return { done, todo };
}

const files = ['src', 'ch2'].flatMap(d => fs.existsSync(path.join(root, d)) ? fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.js') && !SKIP_FILES.has(f)).sort().map(f => d === 'src' ? f : d + '/' + f) : []);   // v0.10.75 第二章的檔寫成 ch2/檔名
let T = { done: 0, ids: 0, todo: 0 }; const rows = [];
for (const f of files) {
  const r = scanFile(path.join(root, f.includes('/') ? '' : 'src', f));
  T.done += r.done; T.ids += r.ids; T.todo += r.todo.length;
  rows.push([f, r]);
}
const pct = (a, b) => (b ? Math.round(1000 * a / b) / 10 : 100) + '%';
console.log('檔案'.padEnd(16) + '已翻'.padStart(8) + '未翻'.padStart(8) + '名字代號'.padStart(8) + '進度'.padStart(8));
for (const [f, r] of rows) if (r.done || r.todo.length) console.log(f.padEnd(16) + String(r.done).padStart(8) + String(r.todo.length).padStart(8) + String(r.ids).padStart(10) + pct(r.done, r.done + r.todo.length).padStart(9));
console.log('合計'.padEnd(16) + String(T.done).padStart(8) + String(T.todo).padStart(8) + String(T.ids).padStart(10) + pct(T.done, T.done + T.todo).padStart(9));
const H = scanHtml(path.join(root, 'index.html'));
console.log('index.html：已有英文或不必翻 ' + H.done + ' 處，還沒有英文 ' + H.todo.length + ' 處（多半是生存之道，第二、三步另寫英文版）');
if (listOf) for (const [f, r] of rows) if (listOf === 'all' || f === listOf) for (const [ln, t] of r.todo) console.log(f + ':' + ln + '  ' + t.replace(/\s+/g, ' ').slice(0, 120));
if (showHtml) for (const [ln, t] of H.todo) console.log('index.html:' + ln + '  ' + t);

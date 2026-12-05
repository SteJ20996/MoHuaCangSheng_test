// 試玩單獨打包（v0.9.135，docs/DAILY.md〈一百六十九〉）：把 build-single.py --demo 產的單檔剪成只有試玩的東西。
//   node scripts/demo/build.mjs <輸入.html> <輸出.html>          # build-single.py --demo 會叫它
//   node scripts/demo/build.mjs --scan <檔.html>                   # 只掃黑名單（試玩冒煙測試也用）
// 只動字、不動程式：後面的名字換成同一個記號（私用區的字，程式照舊對得上）、講到後面的句子整句換成空字串、註解全拿掉；
// 生存之道照 cut.mjs 拿掉後面與試玩沒有的條目（三種語言一起、提要的序號跟著挪）。剪完掃一遍，名單上的字一個都不能剩，剩了就停下、不寫檔。
// 要 typescript（拿它的解析器找字串與註解的位置）：本機 npm i -g typescript（NODE_PATH=$(npm root -g)），CI 在 desktop/ 跑 npm ci。
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath, pathToFileURL } from 'url';
import * as CUT from './cut.mjs'; import { HELP_REWRITE } from './help.mjs'; import crypto from 'crypto';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..'), require = createRequire(import.meta.url);
function loadTs() {
  const tries = [path.join(root, 'desktop', 'node_modules', 'typescript'), 'typescript', ...(process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean).map(p => path.join(p, 'typescript'))];
  for (const t of tries) { try { return require(t); } catch (e) { /* 下一個 */ } }
  throw new Error('找不到 typescript：本機 npm i -g typescript 再帶 NODE_PATH=$(npm root -g)；CI 在 desktop/ 跑 npm ci');
}

// ---------- 名單 ----------
const CJK_PUNCT = /[，。、；：「」『』！？（）…—《》〈〉～·]/;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ZH = [...new Set(CUT.STRICT)].sort((a, b) => b.length - a.length), ZH_RE = new RegExp(ZH.map(esc).join('|'), 'g');
const EN_RE = new RegExp('\\b(?:' + [...new Set(CUT.STRICT_EN)].sort((a, b) => b.length - a.length).map(esc).join('|') + ')\\b', 'g');
const JA_RE = new RegExp([...new Set(CUT.STRICT_JA)].sort((a, b) => b.length - a.length).map(esc).join('|'), 'g');
const LATER = new Set(CUT.LATER_KEYS);
const EN_RQ = new RegExp(EN_RE.source + '(?:[?*+]|\\{\\d*,?\\d*\\})?', 'g');   // 正規式字面值裡的英文名，連後面的量詞
// 記號：每個名字一個私用區的字（U+E000 起）。照名單的順序配，每次打包都一樣
const TOK = new Map(); let tokN = 0xE000;
const tokOf = (w) => { if (!TOK.has(w)) TOK.set(w, String.fromCharCode(tokN++)); return TOK.get(w); };
for (const w of [...CUT.LATER_KEYS, ...CUT.STRICT]) tokOf(w);
const hitZh = (s) => { ZH_RE.lastIndex = 0; return ZH_RE.test(s); }, hitEn = (s) => { EN_RE.lastIndex = 0; return EN_RE.test(s); }, hitJa = (s) => { JA_RE.lastIndex = 0; return JA_RE.test(s); };
const hit = (s) => hitZh(s) || hitEn(s) || hitJa(s);
const hasCjk = (s) => /[぀-ヿ㐀-鿿]/.test(s);
const nameLike = (s) => !CJK_PUNCT.test(s) && !/[a-zA-Z]{2,}/.test(s);   // 沒有中文標點、沒有英文字：名字、字表、清單（只把名字換成記號，其餘照留，程式照舊對得上）；有標點的是句子，整句拿掉

// ---------- 字串怎麼換 ----------
const TEXT = new Map(CUT.TEXT.map(([a, b]) => [a, b])), textUsed = new Set();
const KEEP = new Set(CUT.KEEP_TEXT || []);
// v0.10.15：東西與地上的字的說明、料理的說明，執行時本來就會剪掉提到試玩沒有的子句（game.js 試玩那一段的 CUT、FIX、trim）。
// 打包先照同一套剪（CUT、FIX 直接從 game.js 讀，不另抄），剪完還碰到名單才整句拿掉——不然打包會把整段說明拿掉，跟 ?demo=1 看到的不一樣
let demoTrim = (t) => t;
function loadTrim(gameSrc) {   // CUT、FIX、trim() 三樣都從 game.js 試玩那一段讀，打包與執行時剪的一模一樣
  const cut = /\n\s*const CUT = (\/.*\/i);\n/.exec(gameSrc), fix = /\n\s*const FIX = (\[.*\]);\n/.exec(gameSrc), tr = /\n\s*const trim = (\(t\) => \{[\s\S]*?\n    \});\n/.exec(gameSrc);
  if (!cut || !fix || !tr) throw new Error('game.js 試玩那一段的 CUT、FIX、trim 找不到（改了寫法？要跟著改 scripts/demo/build.mjs 的 loadTrim）');
  const CUTR = new Function('return ' + cut[1])(), FIX = new Function('return ' + fix[1])();
  demoTrim = new Function('CUT', 'FIX', 'return ' + tr[1])(CUTR, FIX);
}
const TRIM_FIELDS = ['flavor', 'enFlavor', 'jaFlavor', 'demoFlavor', 'enDemoFlavor', 'jaDemoFlavor'], MEAL_FIELDS = ['text', 'enText', 'jaText'];
function scrubString(s, zone) {
  if (zone === 'drop') return '';   // v0.9.188：DROP_TABLES 整張表的字一個不留
  if (KEEP.has(s)) return s;
  if (TEXT.has(s)) { textUsed.add(s); return TEXT.get(s); }
  if (LATER.has(s)) return tokOf(s);
  if (hit(s)) {
    if (nameLike(s) && !hitEn(s)) { ZH_RE.lastIndex = 0; return s.replace(ZH_RE, (w) => tokOf(w)).replace(JA_RE, (w) => tokOf(w)); }
    return '';
  }
  if (zone && hasCjk(s) && !nameLike(s)) return '';   // 只屬後面內容的方法、資料表裡的句子
  if ((zone === 'all' || zone === 'allx') && /[A-Za-z]+\s+[A-Za-z]+\s+[A-Za-z]+/.test(s)) return '';
  if (zone === 'allx' && (/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(s) || (hasCjk(s) && [...s].length >= 4))) return '';   // 不是當鍵、當比較用的：兩個字的英文、四個字以上的中日文也拿掉   // BLANK_ALL 裡連英文句子也拿掉（三個字以上的才算句子，'title' 這類鍵照留）
  if (zone === 'sib' && (/[A-Za-z]{2,}/.test(s) || hasCjk(s))) return '';   // v0.10.15：tr() 的中文那句是後面的內容，英文、日文那句也拿掉（英文句子不一定帶名單上的字）
  if (zone === 'rec' && ((hasCjk(s) && !nameLike(s)) || /[A-Za-z]{2,}[^A-Za-z]+[A-Za-z]{2,}/.test(s))) return '';   // 物件裡成對的欄、鍵是後面名字的那一筆：句子與兩個字以上的英文拿掉，單字（代號）照留
  return s;
}
const quote = (s) => JSON.stringify(s).split(String.fromCharCode(0x2028)).join('\\u2028').split(String.fromCharCode(0x2029)).join('\\u2029');

// ---------- 一段 JS ----------
function scrubJs(ts, src, file) {
  if (CUT.KEEP_FILES.includes(file)) return stripComments(ts, src);
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true), edits = [];
  const sib = new Map(), achOff = new Set(), trimmed = new Map();   // trimmed：照執行時的剪法先剪過的字（節點 → 剪後的字）
  const findDecl = (n) => { for (let q = n.parent; q; q = q.parent) if (ts.isVariableDeclaration(q)) return q; return null; };
  { const go = (n) => {
      if (ts.isPropertyAssignment(n) && n.name && (ts.isIdentifier(n.name) || ts.isStringLiteral(n.name)) && ts.isStringLiteral(n.initializer)) {
        const k = n.name.text; let tbl = ''; for (let q = n.parent; q; q = q.parent) if (ts.isVariableDeclaration(q)) { tbl = q.name.getText(sf); break; }
        if (TRIM_FIELDS.includes(k) || (tbl === 'MEALS' && MEAL_FIELDS.includes(k)) || ((tbl === 'DB_JA' || tbl === 'ITEM_JA') && n.parent.parent === findDecl(n))) { const t = demoTrim(n.initializer.text); if (t !== n.initializer.text) trimmed.set(n.initializer, t); }   // ja-data.js 的 DB_JA／ITEM_JA：鍵是東西的名字、值就是 jaFlavor
      }
      ts.forEachChild(n, go); }; go(sf); }
  const textOf = (n) => trimmed.has(n) ? trimmed.get(n) : n.text;
  const pats = new Set();   // 〔原句, 換句〕表（game.js 的 FIX）的原句：剪了不能變成空字串（split('') 會把換句塞進每個字之間），換成一個永遠配不到的字
  { const go = (n) => { if (ts.isVariableDeclaration(n) && CUT.PATTERN_TABLES.includes(n.name.getText(sf)) && n.initializer && ts.isArrayLiteralExpression(n.initializer)) for (const e of n.initializer.elements) if (ts.isArrayLiteralExpression(e) && e.elements[0] && ts.isStringLiteral(e.elements[0])) pats.add(e.elements[0]); ts.forEachChild(n, go); }; go(sf); }   // v0.10.15：要跟著拿掉的同組兄弟（tr 的英文日文參數、物件裡成對的 en／ja 欄、鍵是後面的名字的那一筆）
  const isStr = (n) => ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n);
  const zoneOf = (node) => {
    for (let n = node; n; n = n.parent) if (ts.isVariableDeclaration(n) && (CUT.DROP_TABLES || []).includes(n.name.getText())) return 'drop';   // v0.9.188：比別的區先認（表裡成對的 zh／en／ja 欄不另算）
    for (let n = node; n; n = n.parent) {
      if (sib.has(n)) return sib.get(n);
      const nm = n.name && (ts.isMethodDeclaration(n) || ts.isFunctionDeclaration(n) || ts.isVariableDeclaration(n)) ? n.name.getText() : '';
      if (nm && CUT.BLANK_ALL.includes(nm)) return 'all';
      if ((ts.isMethodDeclaration(n) || ts.isFunctionDeclaration(n)) && nm && CUT.BLANK_FNS.includes(nm)) return 'all';   // v0.10.15：英文句子也一起拿掉
      if (ts.isVariableDeclaration(n) && nm && CUT.BLANK_TABLES.includes(nm)) return 'all';
    }
    return false;
  };
  const keep = (node) => { const p = node.parent; return p && ((ts.isCallExpression(p) && !/(?:^|\.)tr$/.test(p.expression.getText(sf)) && p.expression !== node) || ts.isElementAccessExpression(p) || (ts.isPropertyAssignment(p) && p.name === node) || ts.isBinaryExpression(p) && /^[=!]==?$/.test(p.operatorToken.getText(sf))); };   // 兄弟裡當鍵、當比較用的字照留（只在名單上才換）
  const lits = (node) => { const out = []; const go = (n) => { if (isStr(n)) out.push(n); ts.forEachChild(n, go); }; go(node); return out; };
  const litDead = (n) => { if (keep(n)) return false; const z = zoneOf(n); if (z === 'sib' || z === 'rec') return false; const t = textOf(n); return scrubString(t, z === 'all' ? 'allx' : z) !== t; };   // 這一句自己被剪了（只當鍵、當比較用的不算：bs['共工'] 這種判斷，句子照樣顯示）
  const allDead = (node) => { const ls = lits(node).filter(n => !keep(n) && hasCjk(n.text)); return ls.length > 0 && ls.every(litDead); };   // 中文那一邊的句子全被剪了
  const shape = (node) => { const out = []; const go = (n) => { out.push(isStr(n) ? '§' : ts.isIdentifier(n) ? n.text : n.kind); if (!isStr(n)) ts.forEachChild(n, go); }; go(node); return out.join(','); };
  const dead = (node) => lits(node).some(litDead);
  const partial = [];
  const keyText = (p) => p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : '';
  const base = (k) => k === 'en' || k === 'ja' || k === 'zh' ? 'name' : k.replace(/^(?:en|ja)(?=[A-Z])/, '').replace(/^./, (c) => c.toLowerCase());
  const pre = (node) => {
    if (ts.isCallExpression(node) && /(?:^|\.)tr$/.test(node.expression.getText(sf)) && node.arguments.length >= 2 && dead(node.arguments[0])) {   // v0.10.15：英文日文跟著中文剪
      const a0 = node.arguments[0], l0 = lits(a0), whole = allDead(a0), sh0 = shape(a0);
      for (const a of node.arguments.slice(1)) {
        if (whole) { sib.set(a, 'sib'); continue; }   // 中文那邊整句都是後面的：英日整個拿掉
        if (shape(a) === sh0) { const la = lits(a); l0.forEach((l, i) => { if (litDead(l)) sib.set(la[i], 'sib'); }); continue; }   // 寫法一樣：一句對一句，只剪對應的那一句
        partial.push(node);   // 只有一部分是後面的、寫法又對不上：不剪（印出來給人看，見 DEMO_AUDIT）
      }
    }
    if (ts.isObjectLiteralExpression(node)) {
      const groups = new Map(); for (const p of node.properties) if (ts.isPropertyAssignment(p) && keyText(p)) { const b = base(keyText(p)); if (!groups.has(b)) groups.set(b, []); groups.get(b).push(p); }
      for (const ps of groups.values()) if (ps.length > 1) {
        const zh = ps.find(p => !/^(?:en|ja)(?:[A-Z]|$)/.test(keyText(p))), others = ps.filter(p => p !== zh);
        if ((zh && (allDead(zh.initializer) || (!lits(zh.initializer).some(n => hasCjk(n.text)) && dead(zh.initializer)))) || others.some(p => dead(p.initializer))) for (const p of ps) sib.set(p.initializer, 'rec');
      }
    }
    if (ts.isPropertyAssignment(node) && ts.isStringLiteral(node.name) && (LATER.has(node.name.text) || hit(node.name.text))) sib.set(node.initializer, ts.isObjectLiteralExpression(node.initializer) ? 'rec' : 'sib');   // 鍵是後面的名字：那一筆的字全拿掉（是物件的只拿句子，代號照留）
    if (file === 'src/ach.js' && ts.isVariableDeclaration(node) && node.name.getText(sf) === 'LIST' && node.initializer && ts.isArrayLiteralExpression(node.initializer)) {   // 試玩沒有的成就：名字與說明都拿掉，id 照留（Steam 的 API 名）；日文那張表照 id 一起拿
      for (const o of node.initializer.elements) if (ts.isObjectLiteralExpression(o) && !o.properties.some(p => keyText(p) === 'demo')) {
        for (const p of o.properties) if (ts.isPropertyAssignment(p) && !['id', 'g'].includes(keyText(p))) sib.set(p.initializer, 'sib');
        const id = o.properties.find(p => keyText(p) === 'id'); if (id) achOff.add(id.initializer.text);
      }
    }
    if (file === 'src/ach.js' && ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && achOff.has(node.name.text) && ts.isVariableDeclaration(node.parent.parent) && node.parent.parent.name.getText(sf) === 'JA') sib.set(node.initializer, 'sib');
    ts.forEachChild(node, pre);
  };
  pre(sf); if (file === 'src/ach.js') { partial.length = 0; pre(sf); }   // 成就的日文表在 LIST 前面：再走一次才知道哪些 id 試玩沒有
  if (process.env.DEMO_AUDIT) for (const n of partial) console.error('[部分] ' + file + ' ' + (sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1) + ' ' + n.arguments[0].getText(sf).replace(/\s+/g, ' ').slice(0, 140));
  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const z0 = zoneOf(node), s = node.text; let t = scrubString(textOf(node), (z0 === 'sib' || z0 === 'rec') && keep(node) ? false : z0 === 'all' && !keep(node) ? 'allx' : z0);
      if (pats.has(node) && t !== s) t = '\uf8ff';
      if (t !== s) {
        // 物件的鍵（'共工': …）也照換；import 之類不會有
        edits.push([node.getStart(sf), node.getEnd(), ts.isNoSubstitutionTemplateLiteral(node) ? '`' + t.replace(/[`\\$]/g, (c) => '\\' + c) + '`' : quote(t)]);
      }
    } else if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      const s = node.text, t = scrubString(s, zoneOf(node));
      if (t !== s) {
        const a = node.getStart(sf), b = node.getEnd(), raw = src.slice(a, b), open = raw[0], close = ts.isTemplateTail(node) ? '`' : '${';
        edits.push([a, b, open + t.replace(/[`\\$]/g, (c) => '\\' + c) + close]);
      }
    } else if (node.kind === ts.SyntaxKind.RegularExpressionLiteral) {
      const raw = node.getText(sf);
      ZH_RE.lastIndex = 0; let t = raw.replace(ZH_RE, (w) => tokOf(w)); JA_RE.lastIndex = 0; t = t.replace(JA_RE, (w) => tokOf(w)); t = t.replace(EN_RQ, '[^\\s\\S]');   // v0.10.15 自查：英文名換成永遠配不到的 [^\s\S]，連後面的量詞一起拿掉（原本換成「Ꙭ」留下 arks? 的 ?，變成可以配空字串，CUT 碰到任何英文字都成立，試玩的英文說明全被剪空）
      if (t !== raw) edits.push([node.getStart(sf), node.getEnd(), t]);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  for (const r of commentRanges(ts, sf, src)) edits.push(r);
  return applyEdits(src, edits);
}
function commentRanges(ts, sf, src) {   // 所有註解（照語法樹找，正規式、字串裡的 // 不會被當成註解）
  const seen = new Set(), out = [];
  const take = (list) => { for (const c of list || []) { const k = c.pos + ':' + c.end; if (seen.has(k)) continue; seen.add(k); const body = src.slice(c.pos, c.end); out.push([c.pos, c.end, c.kind === ts.SyntaxKind.MultiLineCommentTrivia && /\n/.test(body) ? '\n' : ' ']); } };
  const visit = (node) => { take(ts.getLeadingCommentRanges(src, node.pos)); take(ts.getTrailingCommentRanges(src, node.end)); for (const c of node.getChildren(sf)) visit(c); };   // getChildren 連「{」這類記號都走到（它後面同一行的註解算它的）
  visit(sf); take(ts.getLeadingCommentRanges(src, sf.endOfFileToken.pos));
  return out;
}
function stripComments(ts, src) { const sf = ts.createSourceFile('x.js', src, ts.ScriptTarget.Latest, true); return applyEdits(src, commentRanges(ts, sf, src)); }
function applyEdits(src, edits) {
  edits.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const keep = []; let end = -1; for (const e of edits) { if (e[0] < end) continue; keep.push(e); end = e[1]; }   // 包在別的修改裡的不重複改
  let out = ''; let at = 0; for (const [a, b, t] of keep) { out += src.slice(at, a) + t; at = b; } return out + src.slice(at);
}

// ---------- HTML 的字 ----------
// v0.10.15：標籤照引號切（data-en 的值裡可以有 <kbd>，原本的 >…< 正規式會把屬性切壞）；同一個元素的中文、data-en、data-ja 是一組，一個碰到名單三個一起拿掉
const TAG_RE = /<(?:[^>"']|"[^"]*"|'[^']*')*>/g, ATTR_RE = /(\s(title|data-en|data-ja|data-en-title|data-ja-title|data-ja-ph|placeholder)=")([^"]*)(")/g;
const texty = (t) => hasCjk(t) || /[a-zA-Z]/.test(t);
function scrubHtml(part) {
  const toks = []; let at = 0, m; TAG_RE.lastIndex = 0;
  while ((m = TAG_RE.exec(part))) { if (m.index > at) toks.push({ text: true, s: part.slice(at, m.index) }); toks.push({ text: false, s: m[0] }); at = TAG_RE.lastIndex; }
  if (at < part.length) toks.push({ text: true, s: part.slice(at) });
  for (let i = 0; i < toks.length; i++) {
    const k = toks[i];
    if (k.text) { if (k.blank || (texty(k.s) && hit(k.s))) k.s = ''; continue; }
    const attrs = [...k.s.matchAll(ATTR_RE)], next = toks[i + 1] && toks[i + 1].text ? toks[i + 1] : null;
    const textGroup = attrs.filter(a => a[2] === 'data-en' || a[2] === 'data-ja'), titleGroup = attrs.filter(a => /title$/.test(a[2])), other = attrs.filter(a => a[2] === 'data-ja-ph' || a[2] === 'placeholder');
    const textDead = textGroup.length && (textGroup.some(a => hit(a[3])) || (next && texty(next.s) && hit(next.s)));
    const titleDead = titleGroup.some(a => hit(a[3])), otherDead = other.some(a => hit(a[3]));
    if (textDead && next) next.blank = true;
    k.s = k.s.replace(ATTR_RE, (all, a, name, t, b) => {
      const dead = (name === 'data-en' || name === 'data-ja') ? textDead : /title$/.test(name) ? titleDead : otherDead;
      return dead ? a + b : all;
    });
  }
  return toks.map(t => t.s).join('');
}

// ---------- 生存之道 ----------
// 三種語言各一份 .cols，條目（h3 後面的 p、ul 裡的 li）一條對一條；照中文那份定拿掉哪幾條，三份一起拿，提要（HELP_GIST）的序號照留下的重排
function helpEntries(col) {   // 回〔{ a, b, html, h3 }〕：每條在 col 裡的起訖
  const out = [], re = /<h3>([\s\S]*?)<\/h3>|<(p|li)(\s[^>]*)?>([\s\S]*?)<\/\2>/g; let m, h3 = null;
  while ((m = re.exec(col))) { if (m[1] !== undefined) { h3 = { a: m.index, b: re.lastIndex, title: m[1] }; continue; } out.push({ a: m.index, b: re.lastIndex, html: m[0], tag: m[2], h3 }); }
  return out;
}
const softDropped = [], softHit = (texts) => CUT.SOFT.zh.test(texts[0]) || CUT.SOFT.en.test(texts[1]) || CUT.SOFT.ja.test(texts[2]);
const textOf = (html) => html.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ');
const titleOf = (html) => { const m = /^<(?:p|li)[^>]*><b>([^<]*)<\/b>/.exec(html); return m ? m[1] : ''; };
const keyOf = (html) => titleOf(html) || '@' + textOf(html).trim().slice(0, 6);   // help.mjs 的鍵：標題，沒有標題的用內文開頭
const hashOf = (list) => crypto.createHash('sha1').update(list.join('\u0001')).digest('hex').slice(0, 10);
function scrubHelp(html, gistSrcRef) {
  const cols = []; const re = /<div class="cols (zh|en|ja)-only">([\s\S]*?)\n    <\/div>/g; let m;
  while ((m = re.exec(html))) cols.push({ lang: m[1], a: m.index, b: re.lastIndex, inner: m[2], head: m[0].slice(0, m[0].indexOf('>') + 1) });
  if (cols.length !== 3) throw new Error('生存之道要有中英日三份 .cols，找到 ' + cols.length);
  const E = cols.map(c => helpEntries(c.inner)), n = E[0].length;
  if (!E.every(e => e.length === n)) throw new Error('生存之道三份的條目數不一樣：' + E.map(e => e.length).join('／'));
  const drop = new Set(), rew = new Map(), stale = []; softDropped.length = 0;
  for (let i = 0; i < n; i++) {
    const k = keyOf(E[0][i].html), r = HELP_REWRITE[k];
    if (r) { const h = hashOf(E.map(e => e[i].html)); if (r.hash !== h) stale.push(k + ' → ' + h); rew.set(i, r.html); continue; }
    if (CUT.HELP_DROP.includes(titleOf(E[0][i].html)) || E.some(e => hit(textOf(e[i].html)))) drop.add(i);
    else if (softHit(E.map(e => textOf(e[i].html)))) { drop.add(i); softDropped.push(titleOf(E[0][i].html) || textOf(E[0][i].html).slice(0, 10)); }   // 試玩沒有的東西
  }
  if (stale.length && !process.env.DEMO_HELP_STALE_OK) throw new Error('生存之道原本的條目改過了，要回來對一下 scripts/demo/help.mjs 試玩那一份，對完把 hash 換成新的：\n  ' + stale.join('\n  '));
  for (const k of Object.keys(HELP_REWRITE)) if (!E[0].some(e => keyOf(e.html) === k)) throw new Error('scripts/demo/help.mjs 的「' + k + '」在生存之道裡找不到');
  for (const [k, c] of cols.entries()) {
    let s = c.inner; const list = E[k];
    for (let i = n - 1; i >= 0; i--) if (drop.has(i)) s = s.slice(0, list[i].a) + s.slice(list[i].b); else if (rew.has(i)) s = s.slice(0, list[i].a) + rew.get(i)[k] + s.slice(list[i].b);
    s = s.replace(/<ul[^>]*>\s*<\/ul>/g, '');
    s = s.replace(/<h3>[^<]*<\/h3>(?=\s*(?:<h3>|$))/g, '');   // 整段都拿掉了的標題
    s = s.replace(/\n\s*\n/g, '\n');
    c.out = c.head + s + '\n    </div>';
  }
  let out = html; for (const c of [...cols].reverse()) out = out.slice(0, c.a) + c.out + out.slice(c.b);
  const keepIdx = []; for (let i = 0; i < n; i++) if (!drop.has(i)) keepIdx.push(i);
  return { html: out, map: new Map(keepIdx.map((old, nw) => [old, nw])), rewritten: rew, dropped: [...drop].map(i => titleOf(E[0][i].html) || textOf(E[0][i].html).slice(0, 12)) };
}
function regist(ts, src, map, rew) {   // HELP_GIST 的鍵照留下的條目重排；拿掉的條目那一筆整筆拿掉；改寫過的條目，提要碰到名單也拿掉（照整條露出）
  const sf = ts.createSourceFile('g.js', src, ts.ScriptTarget.Latest, true), edits = [];
  const visit = (node) => {
    if (ts.isPropertyAssignment(node) && ts.isNumericLiteral(node.name) && ts.isObjectLiteralExpression(node.parent) && ts.isBinaryExpression(node.parent.parent)) {
      const k = +node.name.text, a = node.getFullStart(); let b = node.getEnd(); if (src[b] === ',') b++;
      const gt = node.initializer.getText(sf); if (!map.has(k) || (rew && rew.has(k) && (hit(gt) || CUT.SOFT.zh.test(gt) || CUT.SOFT.en.test(gt) || CUT.SOFT.ja.test(gt)))) edits.push([a, b, '']); else edits.push([node.name.getStart(sf), node.name.getEnd(), String(map.get(k))]);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf); return applyEdits(src, edits);
}

// ---------- 掃描 ----------
export const STRICT_RE = { ZH_RE, EN_RE, JA_RE };
export function scan(text) {
  const out = [], push = (kind, w, at) => out.push({ kind, w, ctx: text.slice(Math.max(0, at - 30), at + w.length + 30).replace(/\s+/g, ' ') });
  let t = text; for (const a of [...CUT.SCAN_ALLOW, ...(CUT.KEEP_TEXT || [])]) t = t.split(a).join('□'.repeat(a.length)); for (const re of CUT.SCAN_ALLOW_RE || []) t = t.replace(re, (w) => '□'.repeat(w.length));
  let m; ZH_RE.lastIndex = 0; while ((m = ZH_RE.exec(t))) push('zh', m[0], m.index);
  EN_RE.lastIndex = 0; while ((m = EN_RE.exec(t))) push('en', m[0], m.index);
  JA_RE.lastIndex = 0; while ((m = JA_RE.exec(t))) push('ja', m[0], m.index);
  return out;
}

// ---------- 主程式 ----------
const isMain = !!process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href, args = isMain ? process.argv.slice(2) : [];   // 被 smoke-demo.mjs 匯入時（拿 scan）不跑下面
if (args[0] === '--scan') {
  const hits = scan(fs.readFileSync(args[1], 'utf8'));
  for (const h of hits.slice(0, 80)) console.log(h.kind, h.w, '…' + h.ctx + '…');
  console.log(hits.length ? '掃到 ' + hits.length + ' 處' : '乾淨'); process.exit(hits.length ? 1 : 0);
}
if (args.length === 2 && !args[0].startsWith('--')) {
  const ts = loadTs(); let html = fs.readFileSync(args[0], 'utf8').replace(/\r\n/g, '\n');   // v0.9.135 上線時補：Windows 上 build-single.py 的 write_text 把換行寫成 CRLF，跨行的生存之道條目雜湊就對不上（正式庫的 Actions 抓到的）
  // 生存之道先剪（只動 HTML），拿到條目新舊序號的對照，提要（help-gist.js）照它重排
  const hp = scrubHelp(html); html = hp.html;
  { const m = /<script data-src="src\/game\.js">([\s\S]*?)<\/script>/.exec(html); if (!m) throw new Error('找不到 src/game.js 那一段'); loadTrim(m[1]); }
  // 每段 <script data-src="檔名"> 各自剪；其餘 HTML 的字照名單換掉（<style> 與 <script> 裡面不碰）
  const parts = html.split(/(<script(?: data-src="[^"]+")?>[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>)/);
  html = parts.map((part, i) => {
    if (i % 2) {
      if (part.startsWith('<style>')) return part.replace(/\/\*[\s\S]*?\*\//g, '');   // 樣式表的註解全拿掉
      const m = /^<script(?: data-src="([^"]+)")?>([\s\S]*?)<\/script>$/.exec(part); if (!m) throw new Error('看不懂的 script：' + part.slice(0, 60));
      let src = m[2]; const file = m[1] || 'inline';
      if (file === 'src/help-gist.js') src = regist(ts, src, hp.map, hp.rewritten);
      return '<script>' + scrubJs(ts, src, file) + '</script>';
    }
    return scrubHtml(part.replace(/<!--[\s\S]*?-->/g, ''));   // HTML 的註解拿掉，字照名單剪
  }).join('');
  if (/<script data-src=/.test(html)) throw new Error('有 <script data-src> 沒剪到');
  for (const [a] of CUT.TEXT) if (!textUsed.has(a)) throw new Error('cut.mjs 的換句找不到原句（原句改了？）：' + a.slice(0, 40));
  const hits = scan(html);
  if (hits.length) { for (const h of hits.slice(0, 60)) console.error(h.kind, h.w, '…' + h.ctx + '…'); console.error('試玩打包後還掃到 ' + hits.length + ' 處後面的內容，沒寫檔'); fs.writeFileSync(args[1] + '.leak', html); process.exit(1); }
  fs.writeFileSync(args[1], html);
  console.log('試玩剪好：拿掉生存之道 ' + hp.dropped.length + ' 條（' + hp.dropped.join('、') + '；其中試玩沒有的東西：' + softDropped.join('、') + '），記號 ' + TOK.size + ' 個，' + Buffer.byteLength(html) + ' 位元組，掃描乾淨');
}
if (args[0] === '--help-hash') {   // 印出 help.mjs 每條原本的雜湊（原本的條目改過、對完試玩那一份以後抄回 help.mjs）
  const html = fs.readFileSync(args[1] || path.join(root, 'index.html'), 'utf8').replace(/\r\n/g, '\n'); const cols = [];
  const re = /<div class="cols (zh|en|ja)-only">([\s\S]*?)\n    <\/div>/g; let m; while ((m = re.exec(html))) cols.push(helpEntries(m[2]));
  for (const k of Object.keys(HELP_REWRITE)) { const i = cols[0].findIndex(e => keyOf(e.html) === k); console.log(JSON.stringify(k), i < 0 ? '找不到' : hashOf(cols.map(c => c[i].html))); }
}

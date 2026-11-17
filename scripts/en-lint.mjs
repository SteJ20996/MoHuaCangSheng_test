// 英文校對（v0.9.88，第四步）：把所有英文句子連同對應的中文抽出來，跑機械檢查。
//   抽哪些：tr(中文, 英文)、EN.on ? 英文 : 中文、物件裡成對的欄（name／en、flavor／enFlavor……）、中文鍵對英文值的表（NAMES、DB_EN……）、
//           陣列裡中文後面跟著的英文（EV_TEXT、MENU……）、index.html 的 data-en／data-en-title、生存之道英文那一欄。
//   查哪些：用語（照〈六十六〉〈六十七〉的詞表）、英式美式混用、拼字（pyspellchecker，沒裝就跳過）、標點與空白、a／an、重複的字、
//           中文裡的阿拉伯數字英文有沒有。
// 用法：NODE_PATH=$(npm root -g) node scripts/en-lint.mjs [--dump 檔名.tsv] [--only 檢查名] [--all]
//   不帶參數印每一項的條數與前幾條；--all 全部列出；--dump 把抽出來的句子寫成 TSV（檔名、行號、中文、英文），分批讀句子時用。
// 只報、不擋（結束碼一律 0）。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HAN = /[㐀-鿿豈-﫿]/;
const SKIP_FILES = new Set(['hans.js', 'stars.js', 'ach-glyphs.js', 'i18n.js']);
const args = process.argv.slice(2), opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const dumpTo = opt('--dump'), only = opt('--only'), showAll = args.includes('--all');

// ---------- 抽句子 ----------
const pairs = [];   // { file, line, zh, en, kind }
const short = (n) => n.getText().replace(/\s+/g, ' ').slice(0, 40);
function flat(n) {   // 把字串拼接攤平成一行：字面照抄、變數寫成 ‹…›、三元寫成 {甲|乙}
  if (!n) return '';
  if (ts.isParenthesizedExpression(n)) return flat(n.expression);
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
  if (ts.isTemplateExpression(n)) { let s = n.head.text; for (const sp of n.templateSpans) s += '‹' + short(sp.expression) + '›' + sp.literal.text; return s; }
  if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) return flat(n.left) + flat(n.right);
  if (ts.isConditionalExpression(n)) return '{' + flat(n.whenTrue) + '|' + flat(n.whenFalse) + '}';
  return '‹' + short(n) + '›';
}
const isStr = (n) => n && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n));
const enCond = (n) => /\bEN\.on\b|\bEN_ON\(\)|\bthis\.lang === 'en'/.test(n.getText());
function scanJs(file) {
  const rel = path.relative(root, file), src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const at = (n) => sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
  const add = (n, zh, en, kind) => { if (/[A-Za-z]/.test(en)) pairs.push({ file: rel, line: at(n), zh, en, kind }); };
  const visit = (n) => {
    if (ts.isCallExpression(n)) {
      const e = n.expression, name = ts.isIdentifier(e) ? e.text : ts.isPropertyAccessExpression(e) ? e.name.text : '';
      if ((name === 'tr' || name === 'T') && n.arguments.length >= 2) add(n, flat(n.arguments[0]), flat(n.arguments[1]), 'tr');
    }
    if (ts.isConditionalExpression(n) && enCond(n.condition) && !HAN.test(flat(n.whenTrue)) && HAN.test(flat(n.whenFalse))) add(n, flat(n.whenFalse), flat(n.whenTrue), 'cond');
    if (ts.isObjectLiteralExpression(n)) {
      const props = new Map();
      for (const p of n.properties) if (ts.isPropertyAssignment(p) && p.name) props.set(p.name.text !== undefined ? p.name.text : p.name.getText(), p);
      for (const [k, p] of props) {
        if (/^en[A-Z]/.test(k) || k === 'en') {
          const zk = k === 'en' ? 'name' : k.charAt(2).toLowerCase() + k.slice(3), zp = props.get(zk);
          add(p, zp ? flat(zp.initializer) : '', flat(p.initializer), 'field');
        } else if (HAN.test(k) && !HAN.test(flat(p.initializer)) && (isStr(p.initializer) || ts.isBinaryExpression(p.initializer))) add(p, k, flat(p.initializer), 'map');
        else if (HAN.test(k) && ts.isArrayLiteralExpression(p.initializer) && p.initializer.elements.length && isStr(p.initializer.elements[0]) && !HAN.test(p.initializer.elements[0].text) && !p.initializer.elements.every((x) => isStr(x) && /^[a-z0-9_]+$/.test(x.text))) {   // 代號清單（配方 id）不算
          add(p, k, p.initializer.elements.map(flat).join(' ‖ '), 'map');   // 〔英文名, 說明〕
        }
      }
    }
    if (ts.isArrayLiteralExpression(n)) {
      const el = n.elements;
      for (let i = 0; i < el.length; i++) {
        if (!isStr(el[i]) && !ts.isBinaryExpression(el[i])) continue;
        const z = flat(el[i]); if (!HAN.test(z)) continue;
        const hanK = (t) => (t.replace(/<[^>]+>|‹[^›]*›/g, '').match(/[㐀-鿿]/g) || []).length / Math.max(1, t.replace(/<[^>]+>|‹[^›]*›/g, '').length);
        for (let j = i + 1; j < el.length; j++) { const t = flat(el[j]); if (hanK(t) > 0.3) break; if ((isStr(el[j]) || ts.isBinaryExpression(el[j])) && /[A-Za-z]{2}/.test(t) && !/^[A-Za-z]+$/.test(t) && hanK(t) < 0.12) { add(el[j], z, t, 'array'); break; } }   // 英文那一格漢字不到一成二（引文、括號裡的字）
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
}
for (const f of fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js') && !SKIP_FILES.has(f)).sort()) scanJs(path.join(root, 'src', f));
const PAD = path.join(root, 'src', 'pad.js'); if (!fs.existsSync(PAD)) { /* 沒有就算了 */ }

// index.html：data-en／data-en-title、生存之道英文那一欄
{
  const s = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), lineOf = (k) => s.slice(0, k).split('\n').length;
  const un = (t) => t.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const re = /<([a-zA-Z][\w-]*)([^>]*?)\sdata-en="([^"]*)"([^>]*)>([\s\S]*?)<\/\1>/g; let m;
  while ((m = re.exec(s))) pairs.push({ file: 'index.html', line: lineOf(m.index), zh: m[5].replace(/\s+/g, ' ').trim(), en: un(m[3]), kind: 'html' });
  const rt = /title="([^"]*)"[^>]*?data-en-title="([^"]*)"|data-en-title="([^"]*)"[^>]*?title="([^"]*)"/g;
  while ((m = rt.exec(s))) pairs.push({ file: 'index.html', line: lineOf(m.index), zh: m[1] || m[4], en: un(m[2] || m[3]), kind: 'title' });
  const rp = /data-en-ph="([^"]*)"/g; while ((m = rp.exec(s))) pairs.push({ file: 'index.html', line: lineOf(m.index), zh: '', en: un(m[1]), kind: 'ph' });
  const i0 = s.indexOf('<div class="cols en-only"'), i1 = i0 >= 0 ? s.indexOf('id="help-close"', i0) : -1;   // 生存之道英文那一欄到「合上」鈕為止
  if (i0 >= 0) {
    const block = s.slice(i0, i1 > i0 ? i1 : i0);
    const ri = /<(li|p|h3)\b[^>]*>([\s\S]*?)<\/\1>/g;
    while ((m = ri.exec(block))) pairs.push({ file: 'index.html', line: lineOf(i0 + m.index), zh: '', en: m[2].replace(/\s+/g, ' ').trim(), kind: 'help' });
  }
}

// ---------- 檢查 ----------
const plain = (t) => t.replace(/<span data-han>[\s\S]*?<\/span>/g, '◇').replace(/<\/?(td|th|tr|li|p|div|br|h\d|ul|ol|table|section|dt|dd)\b[^>]*>/gi, '¶').replace(/<[^>]+>/g, '').replace(/\s*¶[\s¶]*/g, ' ').replace(/‹[^›]*›/g, '◆').replace(/「[^」]*」|『[^』]*』/g, '◇').replace(/&nbsp;/g, ' ');
const branches = (t) => {   // 三元攤開成幾種寫法（只攤一層，夠用）
  const m = /\{([^{}|]*)\|([^{}]*)\}/.exec(t); if (!m) return [t];
  return [...branches(t.slice(0, m.index) + m[1] + t.slice(m.index + m[0].length)), ...branches(t.slice(0, m.index) + m[2] + t.slice(m.index + m[0].length))].slice(0, 8);
};
const found = {};   // 檢查名 → [{p, note}]
const hit = (k, p, note) => (found[k] = found[k] || []).push({ p, note });

// 1. 用語（左邊是不該出現的、右邊是該用的）
const TERMS = [
  [/\bghosts?\b/i, 'wraith（魄）'], [/\b(\d+(\.\d+)?|a|one|two|three|four|five|six|seven|eight|nine|ten|few|several|half a|per|every|each) breaths?\b(?! of)/i, 'second（息；v0.9.90 起不寫 breath）'], [/\bMount Buzhou\b/, 'Buzhou Mountain'], [/\bXuanzhou\b/, 'Xuan Isle'],
  [/\bcomfort\b/i, 'ease（愜意）'], [/\bbravery\b|\bguts\b/i, 'courage'], [/\bbosses?\b/i, 'great demon／lesser demon'],
  [/\bhalberds?\b/i, 'dagger-axe（戈）'], [/\bpickaxes?\b/i, 'pick（鎬）'], [/\bovens?\b/i, 'stove（灶）'], [/\bportals?\b|\bteleporters?\b/i, 'waypoint（傳送點）'],
  [/\bXuanwu\b|\bQinglong\b|\bBaihu\b|\bZhuque\b/, 'Black Tortoise／Azure Dragon／White Tiger／Vermilion Bird'], [/\bShen pearl\b/i, 'mirage pearl（蜃珠）'],
  [/\b(easy|normal|hard) (mode|difficulty)\b|\bon (easy|normal|hard)\b/i, 'Carefree／First Steps／Mortal Realm／Grandmaster'],
  [/\bGreat Demons?\b/, 'great demon（句中小寫）'], [/\bLesser Demons?\b/, 'lesser demon（句中小寫）'], [/\bsanity\b/i, 'ease'], [/\bhealth\b|\bHP\b/, 'life（命）'],
  [/\bhunger\b/i, 'food（飽）'], [/\benergy\b/i, 'stamina（力）'], [/\bspirit ring\b/i, 'soul ring（魂環）'], [/\bsutras?\b/i, 'scroll（經）'],
  [/\bscroll of\b/i, 'the 某某 Scroll'], [/\btrial of\b/i, 'trial'], [/\bcoke\b/i, 'refined coal（精煤）'], [/\bboat hold\b/i, 'hold'],
  [/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten) squares?\b/i, 'tile（格）'], [/\bcells?\b/i, 'tile／slot（格）'], [/\bmeter\b|\bmetre\b/i, 'tile'],
  [/\bdivine weapon\b(?! )/i, null], [/\bgod weapons?\b|\bgodly weapons?\b/i, 'divine weapon（神兵）'], [/\bthe Raiment\b(?! of)/, null],
];
// 2. 英式美式：兩種都有就報（遊戲裡大多是英式：armour、licence、centre）
const SPELL_PAIRS = [['armour', 'armor'], ['colour', 'color'], ['centre', 'center'], ['grey', 'gray'], ['favour', 'favor'], ['honour', 'honor'], ['defence', 'defense'],
  ['travelled', 'traveled'], ['plough', 'plow'], ['mould', 'mold'], ['metre', 'meter'], ['fulfil', 'fulfill'], ['catalogue', 'catalog'], ['realise', 'realize'],
  ['recognise', 'recognize'], ['organise', 'organize'], ['harbour', 'harbor'], ['labour', 'labor'], ['vapour', 'vapor'], ['rumour', 'rumor'], ['neighbour', 'neighbor'],
  ['jewellery', 'jewelry'], ['programme', 'program'], ['towards', 'toward'], ['whilst', 'while'], ['learnt', 'learned'], ['burnt', 'burned'], ['dreamt', 'dreamed'], ['spelt', 'spelled']];
const counts = {};
for (const p of pairs) {
  for (const t of branches(p.en)) {
    const s = plain(t);
    for (const [re, want] of TERMS) if (want && re.test(s)) hit('用語', p, (s.match(re) || [''])[0] + ' → ' + want);
    for (const [uk, us] of SPELL_PAIRS) for (const w of [uk, us]) { const r = new RegExp('\\b' + w + '(s|es|ed|ing)?\\b', 'i'), m = s.match(r); if (m && !(w === 'fulfill' && /^fulfill(ed|ing)$/i.test(m[0])) && !(w === 'toward' && /^towards$/i.test(m[0]))) (counts[w] = counts[w] || []).push(p); }   // fulfilled 英美都一樣
    // 3. 標點與空白
    if (/ {2,}/.test(s.replace(/^ +| +$/g, ''))) hit('兩個空白', p, s.match(/.{0,20} {2,}.{0,20}/)[0]);
    if (/[A-Za-z] [,.;:!?](?![.\d])/.test(s)) hit('標點前多空白', p, s.match(/.{0,20}[A-Za-z] [,.;:!?].{0,10}/)[0]);
    if (/[a-z][,;][A-Za-z]/.test(s)) hit('標點後少空白', p, s.match(/.{0,15}[a-z][,;][A-Za-z].{0,10}/)[0]);
    if (/[a-z]\.[A-Z][a-z]/.test(s) && !/\b(e\.g|i\.e|St|Mt|vs|etc)\.[A-Z]/.test(s)) hit('標點後少空白', p, s.match(/.{0,15}[a-z]\.[A-Z][a-z].{0,10}/)[0]);
    if (/\.\.(?!\.)|,\.|\.,|;;|,,/.test(s)) hit('重複標點', p, s.match(/.{0,20}(\.\.(?!\.)|,\.|\.,|;;|,,).{0,10}/)[0]);
    if (/[“”].*"|".*[“”]/.test(s)) hit('引號混用', p, s.slice(0, 80));
    if (/[A-Za-z]'[a-z]/.test(s)) hit('直撇號', p, s.match(/.{0,15}[A-Za-z]'[a-z].{0,10}/)[0]);
    if (/[，。；：！？、（）]/.test(s)) hit('英文裡的全形標點', p, s.match(/.{0,20}[，。；：！？、（）].{0,10}/)[0]);
    // 4. a／an、重複的字、句首小寫
    const AN_OK = /^(hour|honest|honou?r|heir)/i, A_OK = /^(one|once|uni|use|usu|usa|uti|eu|ewe|u-)/i;
    for (const m of s.matchAll(/\b(a|an|A|An) ([A-Za-z][\w-]*)/g)) {
      const w = m[2], vow = /^[aeiou]/i.test(w);
      if (/^an$/i.test(m[1]) && !vow && !AN_OK.test(w) && !/^[A-Z]{2,}/.test(w)) hit('a／an', p, m[0]);
      if (/^a$/i.test(m[1]) && vow && !A_OK.test(w) && !/^[A-Z]$/.test(w)) hit('a／an', p, m[0]);
    }
    for (const m of s.matchAll(/\b([A-Za-z]+) \1\b/gi)) if (!/^(had|that|is|very|far|so|bye|knock|tick|on|chop|pat|tap|hush|no|yoo)$/i.test(m[1])) hit('重複的字', p, m[0]);
    for (const m of s.matchAll(/[a-z]{2}[.!?] ([a-z]\w*)/g)) if (!/^(e\.g|i\.e)/.test(m[0])) hit('句首小寫', p, m[0]);
  }
  // 5. 中文裡的阿拉伯數字，英文要有（數字或英文數詞）
  if (p.zh) {
    const nz = (plain(p.zh).replace(/[（(]?v\d+(\.\d+)+[^）)]*[）)]?|v\d+(\.\d+)+/g, '').replace(/,(?=\d{3})/g, '').match(/\d+(\.\d+)?/g) || []).filter((x) => x !== '0');
    if (nz.length) {
      const W = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000, half: 0.5, twice: 2, once: 1, single: 1, double: 2, first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, quarter: 0.25, dozen: 12 };
      const e = plain(p.en).replace(/,(?=\d{3})/g, ''), have = new Set((e.match(/\d+(\.\d+)?/g) || []).map(Number));
      for (const w of e.toLowerCase().match(/[a-z]+/g) || []) if (W[w] !== undefined) have.add(W[w]);
      for (const m of e.matchAll(/(\d+)(st|nd|rd|th)\b/g)) have.add(+m[1]);
      const miss = nz.filter((x) => !have.has(Number(x)) && !have.has(Number(x) / 100) && !have.has(Number(x) * 100));
      if (miss.length) hit('數字對不上', p, miss.join(','));
    }
  }
}
for (const [uk, us] of SPELL_PAIRS) {
  const a = (counts[uk] || []).length, b = (counts[us] || []).length;
  if (a && b) for (const p of (a >= b ? counts[us] : counts[uk])) hit('英式美式混用', p, (a >= b ? us : uk) + '（多數用 ' + (a >= b ? uk : us) + '：' + Math.max(a, b) + ' 對 ' + Math.min(a, b) + '）');
}
// 6. 拼字：pyspellchecker（沒裝就跳過）；專名白名單
const ALLOW = new Set(('inkwild xieyi shen zaochi gudiao bifang fengxi xiushe dafeng gonggong kun peng jiaoren fusang ruomu jianmu dongting qingqiu buzhou zhulong ' +
  'huainanzi shanhaijing shuowen erya zhuangzi laozi chuci liji lüshi chunqiu shiji bowuzhi shuyi analects qi qin pinyin zi li yi heluo xixi ranyi chiru wenyao ' +
  'raiment wraith wraiths dagger-axe slingshot tungsten zhou isle isles cizhou yanzhou bozhou yangzhou xuan da dai zengzi boya wang huizhi huan wei yingwu ' +
  'chuzhou duguang taiqi di lu lingyang xiao jiao qiao wan ji li jing xiu zhong zhu bai').split(/\s+/));
const words = new Map(), lower = new Set();
for (const p of pairs) for (const w of plain(p.en).match(/[A-Za-zÀ-ÿ’'-]+/g) || []) {
  const k = w.replace(/[’']s$/, '').replace(/^[-’']+|[-’']+$/g, '').toLowerCase(); if (k.length < 3 || ALLOW.has(k) || /^[a-z]+-[a-z]+$/.test(k) && k.split('-').every((x) => ALLOW.has(x))) continue;
  if (!words.has(k)) words.set(k, []); words.get(k).push(p);
  if (/^[a-z]/.test(w.replace(/^[-’']+/, ''))) lower.add(k);   // 只在大寫出現的多半是專名，拼字不查
}
let unknown = [];
try {
  const out = execFileSync('python3', ['-c', 'import sys,json\nfrom spellchecker import SpellChecker\ns=SpellChecker(distance=1)\nws=json.load(sys.stdin)\nprint(json.dumps(sorted(w for w in s.unknown([x.replace("’","\'") for x in ws]) )))'], { input: JSON.stringify([...words.keys()].flatMap((w) => w.split('-'))), maxBuffer: 1 << 26 }).toString();
  unknown = JSON.parse(out).filter((w) => w.length >= 3 && !ALLOW.has(w) && (lower.has(w) || [...lower].some((k) => k.split('-').includes(w))));
  for (const w of unknown) { const ps = words.get(w) || [...words.entries()].find(([k]) => k.split('-').includes(w))?.[1] || []; if (ps[0]) hit('拼字', ps[0], w + (ps.length > 1 ? ' ×' + ps.length : '')); }
} catch (e) { console.log('（沒有 pyspellchecker，拼字跳過：pip install pyspellchecker）'); }

// ---------- 輸出 ----------
console.log('抽出英文 ' + pairs.length + ' 句（tr ' + pairs.filter((p) => p.kind === 'tr').length + '、EN.on 分支 ' + pairs.filter((p) => p.kind === 'cond').length + '、資料表 ' + pairs.filter((p) => p.kind === 'field' || p.kind === 'map' || p.kind === 'array').length + '、頁面 ' + pairs.filter((p) => ['html', 'title', 'ph', 'help'].includes(p.kind)).length + '）');
for (const k of Object.keys(found)) {
  if (only && k !== only) continue;
  const list = found[k]; console.log('\n## ' + k + '：' + list.length);
  for (const { p, note } of showAll ? list : list.slice(0, 12)) console.log('  ' + p.file + ':' + p.line + '  ' + note + (k === '數字對不上' ? '  ｜' + plain(p.zh).slice(0, 60) + ' ｜ ' + plain(p.en).slice(0, 80) : ''));
}
if (dumpTo) {
  const esc = (t) => String(t).replace(/[\t\n]/g, ' ');
  fs.writeFileSync(dumpTo, 'file\tline\tkind\tzh\ten\n' + pairs.map((p) => [p.file, p.line, p.kind, esc(p.zh), esc(p.en)].join('\t')).join('\n') + '\n');
  console.log('\n寫出 ' + pairs.length + ' 句 → ' + dumpTo);
}

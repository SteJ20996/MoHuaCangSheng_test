// v0.9.161 鍵位設定第二步：電腦改鍵（使用者：「范围缩小到每个按钮都能单独设置……并且系统要留五种不同键位设定，手机版和手柄版和电脑版都要有这个设定功能」；
// 選定三種各五套、改鍵＋介面位置、先手機再電腦再手柄；docs/DAILY.md〈二百一十七〉〈二百一十八〉〈二百二十〉）。
// 做法是「整顆鍵搬家」：遊戲本體照舊只認預設的鍵（ev.code），這裡在最前面（window 的 capture）接住真的按鍵，照目前這一套把
// 「你按的那顆」換成「它頂替的那顆預設的鍵」再送進去——所以面板、問答、行船、取名……每一種情境都跟著換，不必逐處改。
//   一套是一張對照：physical → 預設的鍵，永遠一對一（改一顆撞到別的就兩顆對調）。存在 xieyi.keys 電腦那五套（kb.sets[i].keys／lab），
//   跟「調整介面」的電腦五套是同一套；換套在這裡或調整介面都行。手柄、觸控送進來的是假的按鍵事件（不是 isTrusted），不換。
//   打字的地方（檢索框、種子、取名的輸入框）不換。改得動的只有字母與幾個標點；Esc、Enter、空白鍵、Tab、方向鍵、數字鍵、
//   Backspace、小鍵盤與 F1–F12 不改——Esc 永遠是回到設定的那條路，方向鍵照舊能走。
// 畫面上寫的鍵跟著換：<kbd>E</kbd> 整個換、句子裡的「按 E」「press E」「E で」換那個字母、title 裡的「（M）」也換；
//   MutationObserver 一出現就換（跟簡體那一層一樣），記住原文，對照一換就從原文重算；對照是原樣時什麼都不做。
// 鍵上印的字：按下去時記 ev.key（法文、德文鍵盤上 WASD 那幾顆印的字不一樣），沒按過的照瀏覽器給的鍵盤對照（Keyboard API，拿得到才用），
//   都沒有就照美式鍵盤。
// v0.9.162 鍵位設定第三步：手柄改鍵也在這個面板（上面切「電腦／手柄」）。手柄那邊的換法在 pad.js（read() 讀完實體鍵就照手柄那一套換）；
//   這裡只管列動作、截一顆鍵（PAD.capture）、對調、存進 xieyi.keys 手柄那五套（pad.sets[i].keys：換過的那顆 → 實體鍵）。
(function () {
  'use strict';
  const KEY = 'xieyi.keys';
  const T = (zh, en, ja) => (window.tr ? window.tr(zh, en, ja) : zh);
  const $ = (id) => document.getElementById(id);
  const PUNCT = { Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backquote: '`' };
  const SHIFTED = { Minus: '_', Equal: '+', BracketLeft: '{', BracketRight: '}', Backslash: '|', Semicolon: ':', Quote: '"', Comma: '<', Period: '>', Slash: '?', Backquote: '~' };
  const UNI = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => 'Key' + c).concat(Object.keys(PUNCT));   // 改得動的鍵
  const US = (c) => (/^Key[A-Z]$/.test(c) ? c.slice(3) : PUNCT[c] || c);
  const FROM = {}; for (const c of UNI) FROM[US(c)] = c; FROM['−'] = 'Minus';   // 字 → 預設的鍵（說明裡的減號有時寫全形的 −）
  const GROUPS = [['walk', '走', 'Walk', '歩く'], ['act', '動作', 'Actions', '動作'], ['arms', '兵器', 'Arms', '武具'], ['look', '看與查', 'Look and look up', '見る・調べる'], ['etc', '其他', 'Other', 'その他']];
  // 〔預設的鍵, 中, 英, 日, 組, 選項〕選項 late：試玩沒有（試玩裡不列）
  const ACTIONS = [
    ['KeyW', '往上走', 'Walk up', '上へ歩く', 'walk'], ['KeyA', '往左走', 'Walk left', '左へ歩く', 'walk'], ['KeyS', '往下走', 'Walk down', '下へ歩く', 'walk'], ['KeyD', '往右走', 'Walk right', '右へ歩く', 'walk'],
    ['KeyE', '取／打', 'Take / strike', '取る・打つ', 'act'], ['KeyF', '放／用', 'Place / use', '置く・使う', 'act'], ['KeyV', '吃', 'Eat', '食べる', 'act'], ['KeyC', '製作', 'Craft', '製作', 'act'],
    ['KeyR', '睡', 'Sleep', '眠る', 'act'], ['Equal', '捉（加 Shift 是放大）', 'Catch (with Shift: zoom in)', '捕まえる（Shift で拡大）', 'act'], ['KeyQ', '餵', 'Feed', '餌をやる', 'act'],
    ['KeyB', '船艙換一艘', 'Next boat in hold', '船倉の次の船', 'act'], ['KeyX', '寫生', 'Sketch', '写生', 'act'], ['KeyU', '扔掉（Delete 也行）', 'Discard (Delete too)', '捨てる（Delete でも）', 'act'],
    ['KeyP', '換武器', 'Next weapon', '武器を替える', 'arms'], ['KeyO', '換農具', 'Next farm tool', '農具を替える', 'arms'], ['Slash', '武器、農具互換', 'Swap weapon and tool', '武器と農具を入れ替え', 'arms'],
    ['KeyL', '神兵', 'Divine arms', '神兵', 'arms', { late: 1 }], ['KeyY', '彈弓', 'Slingshot', 'パチンコ', 'arms'],
    ['KeyT', '觀天', 'Look at the sky', '空を見る', 'look'], ['KeyM', '地圖', 'Map', '地図', 'look'], ['KeyG', '地圖裡指路', 'Guide (on the map)', '地図で道案内', 'look'], ['KeyJ', '見聞錄', 'Journal', '見聞録', 'look'],
    ['KeyK', '農書', 'Almanac', '農書', 'look'], ['KeyH', '生存之道', 'The Way to Survive', '生存の道', 'look'], ['KeyI', '下一步', 'Next step', '次の一歩', 'look'],
    ['KeyN', '靜音', 'Mute', '消音', 'etc'], ['KeyZ', '囊往後一格（Tab 也行）', 'Next bag slot (Tab too)', '袋の次のマス（Tab でも）', 'etc'], ['BracketLeft', '囊往前一格', 'Previous bag slot', '袋の前のマス', 'etc'],
    ['Minus', '畫面縮小', 'Zoom out', '画面を縮小', 'etc'], ['Backslash', '截圖', 'Screenshot', 'スクリーンショット', 'etc'],
  ];
  // v0.9.162 手柄能改的鍵：〔換過的那顆, 中, 英, 日, 組〕；＋（暫停）列出來但不給改
  const PGROUPS = [['face', '正面四顆', 'Face buttons', '正面の四つ'], ['shoulder', '肩上四顆', 'Shoulder buttons', '肩の四つ'], ['etc', '其他', 'Other', 'その他']];
  const PACTIONS = [
    ['a', '取／打（面板裡是按下）', 'Take / strike (in panels: press)', '取る・打つ（パネルでは決定）', 'face'], ['b', '指令盤；浮著提示時先收一張（面板裡是返回）', 'Command wheel; with a notice floating, dismiss it first (in panels: back)', 'コマンド。知らせが浮いていればまず消す（パネルでは戻る）', 'face'],
    ['x', '放／用', 'Place / use', '置く・使う', 'face'], ['y', '吃', 'Eat', '食べる', 'face'],
    ['l', '囊往前一格（長按：物品⇄吃的）', 'Previous bag slot (hold: items ⇄ food)', '袋の前のマス（長押し：物 ⇄ 食べ物）', 'shoulder'], ['r', '囊往後一格（長按：物品⇄吃的）', 'Next bag slot (hold: items ⇄ food)', '袋の次のマス（長押し：物 ⇄ 食べ物）', 'shoulder'],
    ['zl', '武器', 'Weapon', '武器', 'shoulder'], ['zr', '農具', 'Farm tool', '農具', 'shoulder'],
    ['minus', '地圖', 'Map', '地図', 'etc'], ['ls', '武器⇄農具（按下左搖桿）', 'Weapon ⇄ farm tool (left stick click)', '武器 ⇄ 農具（左スティック押し込み）', 'etc'],
    ['rs', '近處有敵是打，沒有是走路／選裝備（按下右搖桿）', 'Strike a foe nearby, else walk / choose gear (right stick click)', '近くに敵がいれば打つ、いなければ歩き／装備選び（右スティック押し込み）', 'etc'],
    ['plus', '暫停（不改）', 'Pause (fixed)', '一時停止（固定）', 'etc', { fixed: 1 }],
  ];
  const named = (c) => ACTIONS.find(a => a[0] === c);
  const S = { open: false, listen: null, note: '', swapped: [], layout: {}, from: null, kind: 'kb' };
  const PAD = () => window.PAD || null;
  const pnamed = (r) => PACTIONS.find(a => a[0] === r);
  const pname = (r) => { const a = pnamed(r); return a ? T(a[1], a[2], a[3]) : r; };
  const plab = (p) => { const P = PAD(); return P && P.physLabel ? P.physLabel(p) : p; };
  function pmap() { const P = PAD(), m = P && P.map ? P.map() : null, o = {}; for (const r of (P && P.ROLES) || []) o[r] = m && m[r] ? m[r] : r; return o; }   // 換過的那顆 → 實體鍵（整張）
  function bindPad(r, p) {   // 把「r 那個動作」搬到實體鍵 p；p 原本頂替的那顆搬到 r 原本的實體鍵（對調）
    const o = store(); if (!o) return; const set = o.pad.sets[o.pad.cur], M = pmap(), q = Object.keys(M).find(k => M[k] === p);
    if (!q) return;
    if (q === r) { S.note = T('「' + pname(r) + '」本來就在 ' + plab(p) + '。', '“' + pname(r) + '” is already on ' + plab(p) + '.', '「' + pname(r) + '」はもともと ' + plab(p) + '。'); S.swapped = [r]; return; }
    const old = M[r]; M[r] = p; M[q] = old;
    const keys = {}; for (const k in M) if (M[k] !== k) keys[k] = M[k];
    set.keys = keys; delete set.lab; saveStore(o); S.swapped = [r, q];
    S.note = T('「' + pname(r) + '」換到 ' + plab(p) + '；「' + pname(q) + '」換到 ' + plab(old) + '（兩顆對調）。', '“' + pname(r) + '” moved to ' + plab(p) + '; “' + pname(q) + '” moved to ' + plab(old) + ' (swapped).', '「' + pname(r) + '」を ' + plab(p) + ' に、「' + pname(q) + '」を ' + plab(old) + ' に（入れ替え）。');
  }
  function listenPad(r) {   // 等手柄上按一顆
    const P = PAD(); if (!P || !P.capture) return;
    P.capture((p) => {
      if (!S.open || S.listen !== r) return; S.listen = null;
      if (p === null) S.note = T('沒改。', 'Unchanged.', '変更なし。'); else bindPad(r, p);
      render();
    });
  }
  function stopListen() { const P = PAD(); if (S.kind === 'pad' && S.listen && P && P.cancel) P.cancel(); S.listen = null; }
  const demo = () => !!(window.SERVER && window.SERVER.demo);
  const LAY = () => window.XIEYI_LAYOUT || null;

  // ---------- 目前這一套：physical → 預設的鍵（perm）、預設的鍵 → physical（inv）、印的字（lab） ----------
  let rawC = undefined, curC = null;
  function cur() {
    let raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (raw === rawC && curC) return curC;
    rawC = raw; let o = null; try { o = JSON.parse(raw || 'null'); } catch (e) { o = null; }
    const b = o && o.v === 2 && o.kb, i = b ? Math.max(0, Math.min(4, b.cur | 0)) : 0, s = (b && Array.isArray(b.sets) && b.sets[i]) || {};
    const perm = {}, inv = {}, k = s.keys && typeof s.keys === 'object' ? s.keys : {};
    for (const c of UNI) perm[c] = c;
    for (const p in k) if (perm[p] !== undefined && UNI.indexOf(k[p]) >= 0) perm[p] = k[p];
    const seen = new Set(); let ok = true; for (const c of UNI) { if (seen.has(perm[c])) ok = false; seen.add(perm[c]); }
    if (!ok) for (const c of UNI) perm[c] = c;   // 壞了（不是一對一）就整套當原樣
    for (const c of UNI) inv[perm[c]] = c;
    const lab = {}; if (s.lab && typeof s.lab === 'object') for (const p in s.lab) if (UNI.indexOf(p) >= 0 && typeof s.lab[p] === 'string' && s.lab[p].length <= 2) lab[p] = s.lab[p];
    curC = { perm, inv, lab, idx: i, sig: '' }; curC.sig = UNI.map(c => perm[c] + ':' + label(c, curC)).join('|');
    return curC;
  }
  function label(p, c) { c = c || cur(); return c.lab[p] || S.layout[p] || US(p); }   // 這顆實體的鍵上印的字
  const shown = (d) => { const c = cur(); return label(c.inv[d] || d, c); };           // 預設的鍵 d 現在在哪一顆：那一顆印的字
  const changed = () => UNI.some(d => shown(d) !== US(d));
  const keyFor = (code, shift) => (/^Key[A-Z]$/.test(code) ? (shift ? code.slice(3) : code.slice(3).toLowerCase()) : (shift ? SHIFTED[code] : PUNCT[code]) || '');
  const printable = (k) => (typeof k === 'string' && k.length === 1 && k >= '!' && k <= '~' ? k.toUpperCase() : '');

  // ---------- 接住按鍵、換成預設的鍵再送 ----------
  const down = new Map();   // 按著的實體鍵 → 送出去的鍵（換了對照也照按下去時的放開）
  const editable = (t) => !!(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '')));
  function onKey(ev) {
    if (S.open && ev.type === 'keydown' && (ev.isTrusted || ev.code === 'Escape')) { panelKey(ev); return; }   // 面板開著：按下去的鍵歸面板（放開照常送，免得按著走的鍵卡住）
    if (!ev.isTrusted) return;
    const code = ev.code; let out;
    if (ev.type === 'keyup' && down.has(code)) { out = down.get(code); down.delete(code); }
    else {
      if (UNI.indexOf(code) < 0 || editable(ev.target) || ev.isComposing) return;
      out = cur().perm[code]; if (ev.type === 'keydown') down.set(code, out);
    }
    if (!out || out === code) return;
    ev.stopImmediatePropagation();
    const e2 = new KeyboardEvent(ev.type, { key: keyFor(out, ev.shiftKey), code: out, location: ev.location, ctrlKey: ev.ctrlKey, shiftKey: ev.shiftKey, altKey: ev.altKey, metaKey: ev.metaKey, repeat: ev.repeat, bubbles: true, cancelable: true, composed: true });
    if (!(ev.target || window).dispatchEvent(e2) || e2.defaultPrevented) ev.preventDefault();
  }
  window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
  window.addEventListener('blur', () => down.clear());

  // ---------- 畫面上寫的鍵 ----------
  const SKIP = 'script, style, textarea, input, select, [data-raw], kbd.pad, kbd.tp';
  const KT = '(WASD|[A-Z]|=|/|\\\\|\\[|\\]|−)(?![A-Za-z0-9])';
  const RE_ZH = new RegExp('(按住?|長按|按著|按着) ?' + KT, 'g'), RE_EN = new RegExp('\\b([Pp]ress|[Hh]old) ' + KT, 'g'), RE_JA = new RegExp('(?<![A-Za-z0-9>/])' + KT + ' ?(?=(?:キー)?(?:で|を押|を長押))', 'g');
  const RE_T = /（(WASD|[A-Z]|=|\/|\\|−)）|\((WASD|[A-Z]|=|\/|\\|−)\)/g;
  function tok(k) { if (k === 'WASD') return ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(shown).join(''); const d = FROM[k]; return d ? shown(d) : k; }
  function mapText(s) {
    if (!/[A-Z=/\\[\]−]/.test(s)) return s;
    return s.replace(RE_ZH, (m, pre, k) => m.slice(0, m.length - k.length) + tok(k)).replace(RE_EN, (m, pre, k) => m.slice(0, m.length - k.length) + tok(k)).replace(RE_JA, (m, k) => tok(k) + m.slice(k.length));
  }
  const kbdText = (s) => { const t = s.trim(); return t === s && (t === 'WASD' || FROM[t]) ? tok(t) : s; };
  const memoT = new WeakMap(), memoA = new WeakMap();
  let on = false;   // 對照不是原樣（或鍵盤印的字跟美式不同）才換
  // 記原文 o 與這裡寫上去的 c；簡體那一層會把 c 再轉成簡體（切回繁體時又還成 c），兩種都認得是自己寫的，從原文重算，不會換兩次。
  // 這裡的 MutationObserver 比 i18n.js 的早建（這個檔先載），所以新出現的字一律先在這裡換、再給簡體那一層轉，簡體那一層記的原文就是換過的繁體。
  const hansOf = (s) => (window.I18N && window.I18N.toHans ? window.I18N.toHans(s) : s);
  const mine = (v, m) => !!m && (v === m.c || v === hansOf(m.c));
  function doText(n) {
    const v = n.nodeValue; if (!v) return; const p = n.parentElement; if (!p || p.closest(SKIP)) return;
    const m = memoT.get(n);
    if (mine(v, m)) { if (on || m.c !== m.o) { const c = calc(m.o, p); if (c !== m.c) { m.c = c; n.nodeValue = c; } } return; }
    if (!on) { if (m) memoT.delete(n); return; }
    const c = calc(v, p); memoT.set(n, { o: v, c }); if (c !== v) n.nodeValue = c;
  }
  const calc = (o, p) => (!on ? o : (p.tagName === 'KBD' || p.classList.contains('kw')) && p.childNodes.length === 1 ? kbdText(o) : mapText(o));   // .kw：不框起來的鍵（按鍵列的 WASD）
  function doAttr(el) {
    const v = el.getAttribute && el.getAttribute('title'); if (!v || el.closest(SKIP)) return; const m = memoA.get(el);
    const own = mine(v, m), o = own ? m.o : v;
    const c = on ? o.replace(RE_T, (x, a, b) => x.replace(a || b, tok(a || b))) : o;
    if (own && c === m.c) return;   // 是這裡寫的（或簡體那一層轉過的）、結果沒變：不再寫，免得跟簡體那一層來回改
    memoA.set(el, { o, c }); if (c !== v) el.setAttribute('title', c);
  }
  function walk(root) {
    if (!root) return; if (root.nodeType === 3) { doText(root); return; } if (root.nodeType !== 1) return;
    if (root.matches && root.matches('script, style')) return; doAttr(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else if (n.hasAttribute && n.hasAttribute('title')) doAttr(n); }
  }
  let lastSig = null;
  function refresh() {   // 對照換了：整頁從原文重算一次
    const c = cur(), sig = c.sig + '|' + JSON.stringify(S.layout); if (sig === lastSig) return; lastSig = sig;
    const was = on; on = changed(); if (on || was) walk(document.body);
    if (S.open) render();
  }
  const obs = new MutationObserver((list) => {
    refresh(); if (!on) return;
    for (const r of list) {
      if (r.type === 'characterData') doText(r.target);
      else if (r.type === 'childList') r.addedNodes.forEach(walk);
      else if (r.type === 'attributes') doAttr(r.target);
    }
  });
  obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title'] });   // 載入時就建：比簡體那一層（i18n.js）早

  // ---------- 改鍵的面板 ----------
  function store() { const L = LAY(); return L && L.store ? L.store() : null; }
  function saveStore(o) { const L = LAY(); if (L && L.save) L.save(o); }
  function bind(d, p, lab) {   // 把預設的鍵 d 搬到實體鍵 p；p 原本頂替的那顆搬到 d 原本的位子（對調）
    const o = store(); if (!o) return; const set = o.kb.sets[o.kb.cur], c = cur(), perm = Object.assign({}, c.perm), old = c.inv[d];
    if (old === p) { S.note = T('「' + nameOf(d) + '」本來就在 ' + label(p) + '。', '“' + nameOf(d) + '” is already on ' + label(p) + '.', '「' + nameOf(d) + '」はもともと ' + label(p) + '。'); S.swapped = [d]; return; }
    const d2 = perm[p]; perm[p] = d; perm[old] = d2;
    const keys = {}; for (const x of UNI) if (perm[x] !== x) keys[x] = perm[x];
    const labs = Object.assign({}, c.lab); if (lab && lab !== US(p)) labs[p] = lab; else delete labs[p];
    for (const x in labs) if (!keys[x] && x !== p) delete labs[x];
    set.keys = keys; set.lab = labs; saveStore(o);
    S.swapped = [d, d2];
    const a2 = named(d2);
    S.note = a2 ? T('「' + nameOf(d) + '」換到 ' + label(p) + '；「' + nameOf(d2) + '」換到 ' + label(old) + '（兩顆對調）。', '“' + nameOf(d) + '” moved to ' + label(p) + '; “' + nameOf(d2) + '” moved to ' + label(old) + ' (swapped).', '「' + nameOf(d) + '」を ' + label(p) + ' に、「' + nameOf(d2) + '」を ' + label(old) + ' に（入れ替え）。')
      : T('「' + nameOf(d) + '」換到 ' + label(p) + '；' + label(old) + ' 現在不做事。', '“' + nameOf(d) + '” moved to ' + label(p) + '; ' + label(old) + ' now does nothing.', '「' + nameOf(d) + '」を ' + label(p) + ' に。' + label(old) + ' は今は何もしない。');
    refresh();
  }
  const nameOf = (d) => { const a = named(d); return a ? T(a[1], a[2], a[3]) : US(d); };
  function resetSet() { const o = store(); if (!o) return; stopListen(); const set = o[S.kind].sets[o[S.kind].cur]; set.keys = {}; set.lab = {}; saveStore(o); S.swapped = []; S.note = T('這一套的鍵都還原了。', 'This set’s keys are back to the defaults.', 'このセットのキーを元に戻した。'); refresh(); render(); }
  function pickSet(i) {
    const o = store(); if (!o) return; const b = o[S.kind];
    if (b.cur === i) { nameBox(true); return; }   // 點目前這一套：改名（v0.9.161 輸入框，不用瀏覽器的問答框）
    stopListen(); b.cur = i; saveStore(o); nameBox(false); S.swapped = []; S.note = ''; const L = LAY(); if (L && L.apply) L.apply(); refresh(); render();
  }
  function pickKind(k) {   // v0.9.162 電腦／手柄
    if (k !== 'kb' && k !== 'pad') return; if (k === S.kind) return;
    stopListen(); nameBox(false); S.kind = k; S.swapped = []; S.note = ''; render();
  }
  function nameBox(on) {
    const box = $('ks-namebox'), btn = $('ks-rename'), inp = $('ks-setname'); if (!box || !inp) return;
    box.classList.toggle('hidden', !on); if (btn) btn.classList.toggle('hidden', !!on);
    if (on) { const o = store(), L = LAY(); if (!o) return; stopListen(); const b = o[S.kind]; inp.value = b.sets[b.cur].name || ''; inp.placeholder = L && L.defName ? L.defName(b.cur) : ''; inp.focus(); inp.select(); render(); }
  }
  function nameOk() {
    const o = store(), L = LAY(); if (!o || !L || !L.renameSet) return; const i = o[S.kind].cur, nm = L.renameSet(S.kind, i, $('ks-setname').value);
    nameBox(false); S.note = nm ? T('這一套叫「' + nm + '」。', 'This set is now called “' + nm + '”.', 'このセットの名前は「' + nm + '」。') : T('名字拿掉了，回到「' + L.defName(i) + '」。', 'Name cleared; back to “' + L.defName(i) + '”.', '名前を消して「' + L.defName(i) + '」に戻した。'); render();
  }
  function panelKey(ev) {
    ev.stopImmediatePropagation();
    if (ev.target && ev.target.id === 'ks-setname') {   // 改名框裡打字：Enter 好、Esc 不改，其餘照常打字（不送進遊戲）
      if (ev.code === 'Enter' || ev.code === 'NumpadEnter') { ev.preventDefault(); nameOk(); } else if (ev.code === 'Escape') { ev.preventDefault(); nameBox(false); }
      return;
    }
    if (S.listen && S.kind === 'pad') {   // v0.9.162 等的是手柄上的鍵：鍵盤只認 Esc（不改）
      ev.preventDefault();
      if (ev.code === 'Escape') { stopListen(); S.note = T('沒改。', 'Unchanged.', '変更なし。'); render(); return; }
      S.note = T('要按手柄上的鍵。', 'Press a button on the gamepad.', 'ゲームパッドのボタンを押す。'); render(); return;
    }
    if (S.listen) {
      ev.preventDefault(); const d = S.listen;
      if (ev.code === 'Escape') { S.listen = null; S.note = T('沒改。', 'Unchanged.', '変更なし。'); render(); return; }
      if (/^(Shift|Control|Alt|Meta)/.test(ev.code)) return;   // v0.9.162（自查）先按下 Shift 這類鍵不算（等的是跟著按的那顆）
      if (UNI.indexOf(ev.code) < 0) { S.note = T('這顆不能用：Esc、Enter、空白鍵、Tab、方向鍵、數字鍵、F1–F12 留給遊戲本身。再按一顆，或按 Esc 不改。', 'That key can’t be used: Esc, Enter, Space, Tab, the arrows, the number keys and F1–F12 stay as they are. Press another, or Esc to leave it.', 'そのキーは使えない：Esc・Enter・スペース・Tab・矢印・数字・F1–F12 はそのまま。別のキーを押すか、Esc でやめる。'); render(); return; }
      S.listen = null; bind(d, ev.code, (!ev.shiftKey && !ev.altKey && printable(ev.key)) || S.layout[ev.code] || ''); render(); return;   // v0.9.162（自查）按著 Shift、AltGr 時印的不是那顆鍵本身的字（= 會記成 +），改照鍵盤對照
    }
    if (ev.code === 'Escape') { ev.preventDefault(); close(); return; }
    if (['Tab', 'Enter', 'NumpadEnter', 'Space'].indexOf(ev.code) < 0) ev.preventDefault();   // 其餘的鍵不送進遊戲（Tab、Enter、空白鍵照舊在鈕之間走、按鈕）
  }
  function render() {
    const box = $('ks-list'); if (!box) return; const o = store(); if (!o) return; const pad = S.kind === 'pad', b = o[S.kind];
    const kd = $('ks-kind'); if (kd) kd.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.kind === S.kind));   // v0.9.162 電腦／手柄
    { const hk = $('ks-how'), hp = $('ks-how-pad'); if (hk) hk.classList.toggle('hidden', pad); if (hp) hp.classList.toggle('hidden', !pad); const st = $('ks-steam'); if (st) st.classList.toggle('hidden', !(pad && window.XIEYI_STEAM)); }   // v0.9.164 桌面版（Steam）多一句：Steam 輸入也能改手柄的鍵，兩邊別一起改
    const L = LAY(), segs = $('ks-sets'); if (segs) segs.innerHTML = b.sets.map((s, i) => '<button type="button" data-i="' + i + '"' + (i === b.cur ? ' class="on"' : '') + '>' + (L && L.setHtml ? L.setHtml(s, i) : esc(s.name || String(i + 1))) + '</button>').join('');
    if (pad) {
      const M = pmap();
      box.innerHTML = PGROUPS.map(g => {
        const rows = PACTIONS.filter(a => a[4] === g[0]).map(a => {
          const r = a[0], fx = !!(a[5] && a[5].fixed), k = S.listen === r ? '…' : plab(fx ? r : M[r] || r), cls = 'ks-row' + (S.listen === r ? ' on' : '') + (!fx && M[r] && M[r] !== r ? ' moved' : '') + (S.swapped.indexOf(r) >= 0 ? ' swapped' : '') + (fx ? ' fixed' : '');
          return '<button type="button" class="' + cls + '" data-k="' + r + '"' + (fx ? ' disabled' : '') + '><span>' + esc(T(a[1], a[2], a[3])) + '</span><kbd data-raw>' + esc(k) + '</kbd></button>';
        }).join('');
        return '<div class="ks-group"><h3>' + esc(T(g[1], g[2], g[3])) + '</h3><div class="ks-grid">' + rows + '</div></div>';
      }).join('');
      const P = PAD(), none = !P || P.cur === null || P.cur === undefined;
      const note = $('ks-note'); if (note) note.textContent = S.listen ? (S.note ? S.note + ' ' : '') + T('在手柄上按新的那顆給「' + pname(S.listen) + '」（暫停那顆、鍵盤 Esc 不改）', 'Press the new gamepad button for “' + pname(S.listen) + '” (the pause button or Esc leaves it)', '「' + pname(S.listen) + '」の新しいボタンをゲームパッドで押す（一時停止のボタンかキーボードの Esc でやめる）')
        : (S.note || (none ? T('還沒讀到手柄：接上以後隨便按一顆，讓瀏覽器看到它。', 'No gamepad yet: plug one in and press any button so the browser can see it.', 'ゲームパッドがまだ見えない。つないでから、どれかボタンを押してブラウザに見せる。') : T('點一個動作，再在手柄上按新的那顆；撞到別的就兩顆對調。', 'Pick an action, then press its new gamepad button; if that button is taken, the two swap.', '動作を選んで、ゲームパッドで新しいボタンを押す。使われているボタンなら入れ替わる。')));
      return;
    }
    box.innerHTML = GROUPS.map(g => {
      const rows = ACTIONS.filter(a => a[4] === g[0] && !(a[5] && a[5].late && demo())).map(a => {
        const d = a[0], k = S.listen === d ? '…' : shown(d), cls = 'ks-row' + (S.listen === d ? ' on' : '') + (cur().inv[d] !== d ? ' moved' : '') + (S.swapped.indexOf(d) >= 0 ? ' swapped' : '');
        return '<button type="button" class="' + cls + '" data-k="' + d + '"><span>' + esc(T(a[1], a[2], a[3])) + '</span><kbd data-raw>' + esc(k) + '</kbd></button>';
      }).join('');
      return '<div class="ks-group"><h3>' + esc(T(g[1], g[2], g[3])) + '</h3><div class="ks-grid">' + rows + '</div></div>';
    }).join('');
    const note = $('ks-note'); if (note) note.textContent = S.listen ? (S.note ? S.note + ' ' : '') + T('按新的鍵給「' + nameOf(S.listen) + '」（Esc 不改）', 'Press the new key for “' + nameOf(S.listen) + '” (Esc to leave it)', '「' + nameOf(S.listen) + '」の新しいキーを押す（Esc でやめる）') : (S.note || T('點一個動作，再按新的鍵；撞到別的就兩顆對調。', 'Pick an action, then press its new key; if that key is taken, the two swap.', '動作を選んで新しいキーを押す。使われているキーなら入れ替わる。'));   // v0.9.162（自查）沒有別的話時寫一行怎麼用（手機上長說明收起來）
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function open() {
    const el = $('keyset'); if (!el) return; const g = window.XIEYI && window.XIEYI.game;
    if (g && g.paused && g.togglePause) g.togglePause();   // 從暫停面板來：先把暫停面板關掉（改鍵本身是面板，開著遊戲照樣停住）
    const P = PAD(); S.kind = P && P.last === 'pad' ? 'pad' : 'kb';   // v0.9.162 最後用的是手柄就先開手柄那邊
    S.open = true; S.listen = null; S.note = ''; S.swapped = []; down.clear(); el.classList.remove('hidden'); render();
  }
  function close() { const el = $('keyset'); if (!el) return; nameBox(false); stopListen(); S.open = false; el.classList.add('hidden'); }
  function readLayout() {   // 鍵盤上印的字（拿得到才用；Artifact 的框裡、Firefox、Safari 多半拿不到）
    try {
      if (!navigator.keyboard || !navigator.keyboard.getLayoutMap) return;
      navigator.keyboard.getLayoutMap().then((m) => { const out = {}; for (const c of UNI) { const k = printable(m.get(c)); if (k && k !== US(c)) out[c] = k; } S.layout = out; refresh(); }).catch(() => { /* 不給就照美式 */ });
    } catch (e) { /* ignore */ }
  }
  function init() {
    const el = $('keyset');
    if (el) {
      el.addEventListener('click', (ev) => {
        const r = ev.target.closest('.ks-row'); if (r) {
          nameBox(false); const k = r.dataset.k, again = S.listen === k; stopListen(); S.note = '';
          if (!again) { S.listen = k; if (S.kind === 'pad') listenPad(k); }
          render(); return;
        }
        const s = ev.target.closest('#ks-sets button'); if (s) { pickSet(+s.dataset.i); return; }
        const kb = ev.target.closest('#ks-kind button'); if (kb) { pickKind(kb.dataset.kind); return; }
      });
      const rb = $('ks-reset'); if (rb) rb.addEventListener('click', resetSet);
      { const a = $('ks-rename'), k = $('ks-name-ok'), n = $('ks-name-no'); if (a) a.addEventListener('click', () => nameBox(true)); if (k) k.addEventListener('click', nameOk); if (n) n.addEventListener('click', () => nameBox(false)); }
      const cb = $('ks-close'); if (cb) cb.addEventListener('click', close);
    }
    const pb = $('pause-keys'); if (pb) pb.addEventListener('click', open);
    refresh(); readLayout();
    window.addEventListener('storage', (ev) => { if (ev.key === KEY) refresh(); });
    setInterval(refresh, 1000);   // 調整介面那邊換了電腦那一套、匯入了整包：一息內跟上
    if (window.EN && window.EN.onChange) window.EN.onChange(() => { if (S.open) render(); });
  }
  try { refresh(); } catch (e) { /* 頁面還沒長好 */ }   // 頁面上已經有的字先換（簡體那一層的第一次轉在後面）
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.XIEYI_KEYS = { UNI, ACTIONS, PACTIONS, US, cur, shown, label, bind, bindPad, resetSet, pickSet, pickKind, mapText, refresh, open, close, isOpen: () => S.open, get kind() { return S.kind; }, get listen() { return S.listen; }, get on() { return on; } };
})();

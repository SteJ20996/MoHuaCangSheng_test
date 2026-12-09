// v0.9.158 使用者：「能不能做一個讓玩家自己設置各個地方按鍵的位置和大小這個功能？」「並還有玩家設置遊戲視角高低的功能」
// v0.9.159 使用者：「範圍縮小到每個按鈕都能單獨設置（放在哪、大小、或者可以考慮隱藏，以後需要了再加回去）」「並且系統要留五種不同鍵位設定，
//   手機版和手柄版和電腦版都要有這個設定功能」，選定：三種輸入各五套、什麼都能藏（回設定的那條路除外）、先手機（docs/DAILY.md〈二百一十七〉〈二百一十八〉）。
// 調整介面：暫停面板「觸控」那一行的「調整介面」打開 #layedit（算面板，PANELS 裡有它，開著遊戲停住、按鍵不送進遊戲）。
//   每一顆鈕、每一塊介面一個框：拖動移位置、選中按 −／＋ 調大小（50%–200%）、「藏」收進「收起來的」、在那裡點一下放回去；「還原這一顆」「全部還原」。
//   動過位置的那一顆改成自己定位（position: fixed），記離最近的左右邊、上下邊各幾點（中心點，畫面上看到的點數）——換了畫面大小也還在同一個角落；
//   沒動過的照原本的排法，情境鈕出現、消失時跟著排，動過的不跟著跑。在 zoom 過的塊裡把點數除回去；原本有 transform 的（下一步、訊息）把它的縮放折進 scale。
// 五套：三種輸入（手機＝觸控鈕開著、手柄＝最後用的是手柄、電腦）各五套，照現在用的輸入自動套那一種的「目前那一套」。存在 xieyi.keys（v0.9.158 的 xieyi.layout 不搬，讀到就刪）。
// 保險：觸控時「暫停」藏不掉（沒有鍵盤，那是回到設定的唯一的路）；鍵盤有 Esc、手柄有＋。藏五條、小地圖時多問一句。
// 視角：xieyi.view（低 1.25、標準 1、高 0.85、更高 0.7），render.js 的 resize() 把一格的大小乘上它——「高」看得遠、字小；「低」看得近、字大。三種輸入共用。
// v0.9.189 使用者：「視野高度增加 85% 的選項」——多一級「稍低」：鏡頭高度是標準的 85%（一格放大 1/0.85 ≈ 1.1765 倍，看到的範圍是標準的 85%），排在低（80%）與標準之間；
//   按鈕旁那一句寫著這一級的鏡頭高度。
// v0.9.205 使用者：「這種框也要可以拖拽邊框變寬變窄變長變矮，太窄就強制欄位換行，不光可以移動方位。」——會折行的幾塊（ITEMS 選項 sz：具欄、囊、按鍵列、
//   面前、狀態列；訊息 'w' 只拉寬窄）選中以後四邊四角有拉把：拉邊改寬窄高矮、對邊不動；記 w、h（畫面上看到的點數，未乘 s），套上去掛 .lay-sz（style.css），
//   裡面的格子、字照寬折行，再窄也留一格或一個字寬（min-content）。h 是「至少這麼高」：拉得比內容高就留白，拉得比內容矮停在內容的高（不捲、不切，格子都看得到）。
//   拉過邊的那一塊 p.y 記近的那條邊（上半畫面記上緣離頂、下半畫面記下緣離底；p.x 照舊記中心）：內容多了（囊多了格、字長了）往畫面裡長，不往畫面外長。
(function () {
  'use strict';
  const KEY = 'xieyi.keys', OLD = 'xieyi.layout', VKEY = 'xieyi.view', SETS = 5, SMIN = 0.5, SMAX = 2, STEP = 0.1;
  const T = (zh, en, ja) => (window.tr ? window.tr(zh, en, ja) : zh);
  const $ = (id) => document.getElementById(id);
  const KINDS = { touch: ['手機', 'Touch', 'タッチ'], pad: ['手柄', 'Gamepad', 'ゲームパッド'], kb: ['電腦', 'Keyboard', 'キーボード'] };
  const NUM = ['一', '二', '三', '四', '五'];
  // 〔代號, 選擇器, 中, 英, 日, 選項〕選項：only 只在那一種輸入、keep 觸控時藏不掉、ask 藏之前多問一句、sz 拉得動邊（v0.9.205）、em 字的那幾塊再窄也有幾個字寬（不拉成一字一行的直排）
  const MORE = [['KeyR', '睡', 'Sleep', '眠る'], ['Equal', '捉', 'Catch', '捕る'], ['KeyP', '武', 'Weapon', '武器'], ['KeyO', '農', 'Tool', '農具'], ['Slash', '換', 'Swap', '替え'], ['KeyL', '神', 'God', '神'], ['KeyY', '彈', 'Sling', 'パチンコ'], ['KeyT', '天', 'Sky', '空'], ['KeyB', '艙', 'Hold', '船倉'], ['KeyQ', '餵', 'Feed', '餌'], ['KeyU', '扔', 'Drop', '捨て']];   // v0.9.205 扔
  const ITEMS = [
    ['seal', '#seal', '印', 'Seal', '印'],
    ['vitals', '#vitals', '五條', 'Five bars', '五本の棒', { ask: 1 }],
    ['worn', '#wornwrap', '衣甲', 'Worn', '衣甲'],
    ['status', '#status', '狀態列', 'Status line', '状態', { sz: 'wh', em: 8 }],
    ['beads', '#jingbeads', '經珠', 'Beads', '経珠'],
    ['ring', '#soulring', '小地圖', 'Minimap', '小地図', { ask: 1 }],
    ['cour', '#courlabel', '膽氣', 'Courage', '胆気'],
    ['pause', '#btn-pause', '暫停', 'Pause', '一時停止', { keep: 'touch' }],
    ['map', '#btn-map', '放大地圖', 'Map', '地図'],
    ['nong', '#btn-nong', '農書', 'Almanac', '農書'],
    ['say', '#btn-say2', '吐槽', 'Feedback', '意見'],
    ['next', '#btn-next', '下一步', 'Next step', '次の一歩'],
    ['toasts', '#toasts', '訊息', 'Messages', 'お知らせ', { sz: 'w', em: 8 }],   // 訊息只拉寬窄：高矮跟著有幾則走，拉高了也只是一段空白
    ['msg', '#msg', '面前', 'In front', '目の前', { sz: 'wh', em: 8 }],
    ['tool', '#toolbar', '具欄', 'Tools', '道具', { sz: 'wh' }],
    ['bag', '#bagbar', '囊', 'Bag', '嚢', { sz: 'wh' }],
    ['keys', '#keys', '按鍵列', 'Key list', 'キー一覧', { only: 'kb', sz: 'wh', em: 8 }],
    ['stick', '#tp-stick', '搖桿', 'Stick', 'スティック', { only: 'touch' }],
    ['te', '#tp-btns .tp-e', '取', 'Take', '取る', { only: 'touch' }],
    ['tf', '#tp-btns .tp-f', '放', 'Use', '置く', { only: 'touch' }],
    ['tv', '#tp-btns .tp-v', '吃', 'Eat', '食べる', { only: 'touch' }],
    ['tc', '#tp-btns .tp-c', '造', 'Craft', '作る', { only: 'touch' }],
  ].concat(MORE.map(([k, zh, en, ja]) => ['m' + k, '#tp-more button[data-k="' + k + '"]', zh, en, ja, { only: 'touch' }]));
  const VIEWS = [[1.25, '低', 'Low', '低い', 80], [1.1765, '稍低', 'Lower', 'やや低い', 85], [1, '標準', 'Normal', '標準', 100], [0.85, '高', 'High', '高い', 118], [0.7, '更高', 'Higher', 'もっと高い', 143]];   // 〔一格乘幾倍, 中, 英, 日, 鏡頭高度（標準的百分之幾）〕
  const S = { open: false, sel: null, drag: null, tray: false, kind: '' };
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* 無痕 */ } };
  const r4 = (v) => Math.round(v * 10000) / 10000;
  const rot = () => document.documentElement.classList.contains('rot');
  const game = () => (window.XIEYI && window.XIEYI.game) || null;
  const name3 = (a) => T(a[0], a[1], a[2]);
  const itName = (it) => T(it[2], it[3], it[4]);
  function kind() { if (window.TOUCH && window.TOUCH.pref && window.TOUCH.pref()) return 'touch'; if (window.PAD && window.PAD.cur !== null && window.PAD.cur !== undefined) return 'pad'; return 'kb'; }   // 觸控鈕開著＝手機；最後用的是手柄＝手柄；其餘＝電腦
  const forKind = (it, k) => !(it[5] && it[5].only && it[5].only !== k);
  const viewSize = () => (window.XIEYI_ROT && window.XIEYI_ROT.size ? window.XIEYI_ROT.size() : [window.innerWidth, window.innerHeight]);

  // ---------- 存法：{ v: 2, touch: { cur, sets: [{ name, items: { 代號: { p: { h, x, v, y }, s, hide, w, h } } }] }, pad: …, kb: … }（w、h：v0.9.205 拉邊改的寬高） ----------
  function store() {
    let o = null; try { o = JSON.parse(get(KEY) || 'null'); } catch (e) { o = null; }
    if (!o || o.v !== 2) o = { v: 2 };
    for (const k of Object.keys(KINDS)) { const b = o[k] = o[k] || {}; b.cur = Math.max(0, Math.min(SETS - 1, b.cur | 0)); b.sets = Array.isArray(b.sets) ? b.sets.slice(0, SETS) : []; while (b.sets.length < SETS) b.sets.push({}); b.sets = b.sets.map(s => { const o2 = { name: s && typeof s.name === 'string' ? s.name.slice(0, 12) : '', items: s && s.items && typeof s.items === 'object' ? s.items : {} }; if (s && s.keys && typeof s.keys === 'object' && Object.keys(s.keys).length) { o2.keys = s.keys; if (s.lab && typeof s.lab === 'object') o2.lab = s.lab; } return o2; }); }   // v0.9.161 電腦那幾套另記改鍵（keys.js：keys 實體鍵 → 預設的鍵、lab 鍵上印的字）
    return o;
  }
  function save(o) {
    const empty = Object.keys(KINDS).every(k => o[k].cur === 0 && o[k].sets.every(s => !s.name && !Object.keys(s.items).length && !(s.keys && Object.keys(s.keys).length)));
    put(KEY, empty ? null : JSON.stringify(o));
  }
  const curSet = (o, k) => o[k || kind()].sets[o[k || kind()].cur];
  // v0.9.161 使用者：「支持改鍵位的總名稱，例如『第一套』可以讓玩家自行修改」——原本點目前那一套跳瀏覽器的問答框（prompt），
  // Claude 的 App 裡多半被擋；改成畫面上的輸入框（調整介面、改鍵兩處都有「改名」）。名字十二字以內，空的就回到「第一套」這樣的預設。
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const defName = (i) => T('第' + NUM[i] + '套', 'Set ' + (i + 1), '第' + (i + 1) + 'セット');
  const setLabel = (s, i) => (s && s.name ? s.name : defName(i));
  const setHtml = (s, i) => (s && s.name ? '<span data-noconv data-raw>' + esc(s.name) + '</span>' : esc(defName(i)));   // 玩家取的名字照打的字，不轉簡體
  function renameSet(k, i, nm) { const o = store(); o[k].sets[i].name = String(nm || '').replace(/\s+/g, ' ').trim().slice(0, 12); save(o); return o[k].sets[i].name; }
  function clean(v) { if (!v) return null; const out = {}; if (v.p) out.p = v.p; if (v.s && v.s !== 1) out.s = r4(v.s); if (v.w > 0) out.w = Math.round(v.w); if (v.h > 0) out.h = Math.round(v.h); if (v.hide) out.hide = 1; return Object.keys(out).length ? out : null; }
  function setItem(id, v) { const o = store(), set = curSet(o), c = clean(v); if (c) set.items[id] = c; else delete set.items[id]; save(o); return c; }

  // ---------- 套上去 ----------
  const nodes = (it) => [...document.querySelectorAll(it[1])];
  function zoomOf(e) { let z = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) z *= parseFloat(getComputedStyle(n).zoom) || 1; return z || 1; }
  function clear(e) {   // 拿掉這裡加的樣式，回到原本的排法
    if (!e.dataset.lay) return; for (const p of ['position', 'left', 'top', 'right', 'bottom', 'margin', 'transform', 'translate', 'scale', 'transform-origin', '--lay-w', '--lay-h']) e.style.removeProperty(p);
    e.classList.remove('lay-hide', 'lay-sz', 'lay-szh'); delete e.dataset.lay; delete e.dataset.lbs;
  }
  function baseScale(e) { const m = getComputedStyle(e).transform; if (!m || m === 'none') return 1; const a = /matrix\(([^)]+)\)/.exec(m); if (!a) return 1; const n = a[1].split(',').map(Number); return Math.hypot(n[0], n[1]) || 1; }   // 原本 transform 裡的縮放（平板上「下一步」是 .5）
  const sizable = (it) => (it && it[5] && it[5].sz) || '';   // 'wh' 寬高都拉得、'w' 只拉寬窄、'' 不拉（形狀固定的：印、小地圖、經珠、圓鈕、搖桿……）
  const bsOf = (e) => (e.dataset.lbs ? +e.dataset.lbs || 1 : baseScale(e));   // 原本 transform 裡的縮放（挪過的把它折進 scale、transform 換成 none，記在 data-lbs）
  const HANDLES = { wh: ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'], w: ['e', 'w'] };   // 拉把：四邊四角；只拉寬窄的只有左右兩邊
  function applyOne(it, v) {
    for (const e of nodes(it)) {
      clear(e); if (!v) continue; e.dataset.lay = '1';
      if (v.hide) { e.classList.add('lay-hide'); continue; }
      const s = v.s || 1, sz = sizable(it) && v.w > 0, [W, H] = viewSize(), bs = baseScale(e), z = zoomOf(e);
      let wv = 0;   // v0.9.205 拉過邊的：畫面上多寬（乘了 s；寬過畫面就收到畫面裡）
      if (sz) {
        wv = Math.min(v.w * s, W - 8); e.classList.add('lay-sz'); e.style.setProperty('--lay-w', r4(wv / (z * bs * s)) + 'px');
        if (v.h > 0 && sizable(it) === 'wh') { e.classList.add('lay-szh'); e.style.setProperty('--lay-h', r4(v.h / (z * bs)) + 'px'); }   // 至少這麼高（內容更高照內容）
      }
      if (v.p) {
        let cx = v.p.h === 'r' ? W - v.p.x : v.p.x; const cy = v.p.v === 'b' ? H - v.p.y : v.p.y;
        e.style.position = 'fixed'; e.style.right = 'auto'; e.style.bottom = 'auto'; e.style.margin = '0';
        e.style.transform = 'none'; e.style.scale = String(r4(bs * s)); e.dataset.lbs = String(r4(bs));
        if (sz) {   // 拉過邊的：左右照中心（寬是定的），上下釘住近的那條邊（cy 就是那條邊），內容多了往畫面裡長；縮放也照那條邊縮
          cx = Math.min(W - wv / 2 - 4, Math.max(wv / 2 + 4, cx));
          const bot = v.p.v === 'b'; e.style.translate = bot ? '-50% -100%' : '-50% 0'; e.style.transformOrigin = bot ? '50% 100%' : '50% 0';
        } else e.style.translate = '-50% -50%';
        e.style.left = r4(cx / z) + 'px'; e.style.top = r4(cy / z) + 'px';
      } else if (s !== 1) e.style.scale = String(r4(s));
    }
  }
  function apply() {
    const o = store(), k = kind(); S.kind = k; const set = curSet(o, k);
    for (const it of ITEMS) applyOne(it, forKind(it, k) ? set.items[it[0]] : null);
    if (get(OLD) !== null) put(OLD, null);   // v0.9.158 那一版只到「塊」，不搬
  }

  // ---------- 視角 ----------
  function viewK() { const v = parseFloat(get(VKEY)); return VIEWS.some(x => x[0] === v) ? v : 1; }
  function setView(k) { put(VKEY, k === 1 ? null : String(k)); const g = game(); if (g && g.renderer && g.renderer.resize) g.renderer.resize(); viewRows(); if (S.open) requestAnimationFrame(frames); }
  function viewRows() {   // 暫停面板與調整介面那一條，各一組「視角：低 標準 高 更高」
    for (const id of ['pause-view', 'lay-view']) {
      const box = $(id); if (!box) continue;
      if (!box.firstElementChild) for (const [k] of VIEWS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = String(k); b.addEventListener('click', () => setView(k)); box.appendChild(b); }
      const cur = viewK(); for (const b of box.children) { const d = VIEWS.find(x => String(x[0]) === b.dataset.v); if (!d) continue; b.textContent = T(d[1], d[2], d[3]); b.title = T('鏡頭高度 ' + d[4] + '%', 'Camera height ' + d[4] + '%', 'カメラの高さ ' + d[4] + '%'); b.classList.toggle('on', d[0] === cur); }
    }
    const note = $('pause-view-note'), d = VIEWS.find(x => x[0] === viewK());   // v0.9.189：說明那一句寫這一級的鏡頭高度（數字連著百分號不拆）
    if (note && d) note.innerHTML = T('鏡頭高度 <span class="nobr">' + d[4] + '%</span>：高的看得遠、字小；低的看得近、字大', 'Camera height <span class="nobr">' + d[4] + '%</span>: higher sees farther with smaller characters; lower sees closer with bigger ones', 'カメラの高さ <span class="nobr">' + d[4] + '%</span>：高いほど遠くまで見え字は小さく、低いほど近く字は大きい');
  }

  // ---------- 調整介面 ----------
  function vrect(e) {   // 畫面上的框 → 版面座標（直拿轉橫時把螢幕座標轉回去）
    const b = e.getBoundingClientRect(); if (!rot() || !window.XIEYI_ROT) return { l: b.left, t: b.top, w: b.width, h: b.height };
    const a = window.XIEYI_ROT.toView(b.left, b.top), c = window.XIEYI_ROT.toView(b.right, b.bottom);
    return { l: Math.min(a.x, c.x), t: Math.min(a.y, c.y), w: Math.abs(c.x - a.x), h: Math.abs(c.y - a.y) };
  }
  const view = (x, y) => (rot() && window.XIEYI_ROT ? window.XIEYI_ROT.toView(x, y) : { x, y });
  const seen = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const items = () => ITEMS.filter(it => forKind(it, S.kind));
  function frames() {
    const box = $('lay-frames'); if (!box || !S.open) return;
    const set = curSet(store(), S.kind), want = items().filter(it => !(set.items[it[0]] || {}).hide && seen(nodes(it)[0]));
    const sig = want.map(it => it[0]).join(); if (box.dataset.sig !== sig) { box.dataset.sig = sig; box.innerHTML = ''; for (const it of want) { const f = document.createElement('div'); f.className = 'lay-frame'; f.dataset.id = it[0]; f.innerHTML = '<span></span>' + (HANDLES[sizable(it)] || []).map(h => '<i class="lay-h" data-h="' + h + '"></i>').join(''); box.appendChild(f); } }   // v0.9.205 會折行的幾塊多八個拉把（選中才露出來）
    for (const f of box.children) {
      const it = ITEMS.find(x => x[0] === f.dataset.id), e = it && nodes(it)[0]; if (!e) continue; const r = vrect(e), v = set.items[it[0]];
      f.style.left = Math.round(r.l) + 'px'; f.style.top = Math.round(r.t) + 'px'; f.style.width = Math.max(14, Math.round(r.w)) + 'px'; f.style.height = Math.max(14, Math.round(r.h)) + 'px';
      f.firstChild.textContent = itName(it); f.classList.toggle('sel', S.sel === it[0]); f.classList.toggle('moved', !!(v && (v.p || v.s || v.w || v.h)));
    }
    bar();
  }
  function bar() {
    const o = store(), b = o[S.kind], set = b.sets[b.cur], it = ITEMS.find(x => x[0] === S.sel), v = (it && set.items[it[0]]) || {};
    const nm = $('lay-name'); if (nm) nm.textContent = it ? itName(it) + (sizable(it) === 'wh' ? T(' · 拉邊改寬高', ' · drag an edge to resize', ' · 縁を引いて大きさを変える') : sizable(it) === 'w' ? T(' · 拉左右兩邊改寬窄', ' · drag a side to change the width', ' · 左右の縁を引いて幅を変える') : '') : T('點一顆選中，拖動移位置', 'Tap a piece to pick it, drag to move it', 'ひとつ選んでドラッグで動かす');
    const pct = $('lay-size'); if (pct) pct.textContent = it ? Math.round((v.s || 1) * 100) + '%' : '';
    for (const id of ['lay-minus', 'lay-plus', 'lay-reset1', 'lay-hide']) { const x = $(id); if (x) x.disabled = !it; }
    const hb = $('lay-hide'); if (hb && it && it[5] && it[5].keep === S.kind) hb.disabled = true;   // 觸控時「暫停」藏不掉
    const kd = $('lay-kind'); if (kd) kd.textContent = T('調整的是：' + name3(KINDS[S.kind]), 'Adjusting: ' + name3(KINDS[S.kind]), '調整中：' + name3(KINDS[S.kind]));
    const sets = $('lay-sets');
    if (sets) {
      if (!sets.firstElementChild) for (let i = 0; i < SETS; i++) { const x = document.createElement('button'); x.type = 'button'; x.dataset.i = String(i); x.addEventListener('click', () => pickSet(i)); sets.appendChild(x); }
      for (const x of sets.children) { const i = +x.dataset.i, s = b.sets[i], h = setHtml(s, i); if (x.innerHTML !== h) x.innerHTML = h; x.classList.toggle('on', i === b.cur); }
    }
    const tray = $('lay-tray'), hidden = items().filter(x => (set.items[x[0]] || {}).hide);
    const tb = $('lay-traybtn'); if (tb) tb.textContent = T('收起來的（' + hidden.length + '）', 'Hidden (' + hidden.length + ')', '隠したもの（' + hidden.length + '）');
    if (tray) {
      tray.classList.toggle('hidden', !S.tray);
      tray.innerHTML = hidden.length ? '' : '<span class="dim">' + T('沒有收起來的。', 'Nothing hidden.', '隠したものはない。') + '</span>';
      for (const x of hidden) { const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ghost'; btn.dataset.id = x[0]; btn.textContent = T('放回「' + itName(x) + '」', 'Bring back: ' + itName(x), '戻す：' + itName(x)); btn.addEventListener('click', () => unhide(x[0])); tray.appendChild(btn); }
    }
    viewRows();
  }
  function sample(on) {   // 訊息那一塊平常是空的：調整時放一則樣本，看得到、拖得到
    const box = $('toasts'); if (!box) return; const old = box.querySelector('.lay-sample'); if (old) old.remove();
    if (on) { const el = document.createElement('div'); el.className = 'toast lay-sample'; el.innerHTML = '<b>' + T('訊息', 'Messages', 'お知らせ') + '</b><span>' + T('訊息會排在這裡。', 'Messages line up here.', 'お知らせはここに並ぶ。') + '</span>'; box.appendChild(el); }
  }
  // ---------- v0.9.205 拉邊改大小 ----------
  // 量的時候暫時把那一塊換成某個寬（css 點）、不設最矮，量完放回去：minWidth 再窄也折不下去的寬（一格、一個字、最寬的那艘船），contentH 照這個寬排下來多高（都是畫面上看到的點）
  function trial(e, wCss, fn) {
    const st = e.style, ow = st.getPropertyValue('--lay-w'), oh = st.getPropertyValue('--lay-h'), had = e.classList.contains('lay-sz');
    e.classList.add('lay-sz'); st.setProperty('--lay-w', wCss); st.setProperty('--lay-h', '0px');
    try { return fn(vrect(e)); } finally { if (!had) e.classList.remove('lay-sz'); if (ow) st.setProperty('--lay-w', ow); else st.removeProperty('--lay-w'); if (oh) st.setProperty('--lay-h', oh); else st.removeProperty('--lay-h'); }
  }
  const minWidth = (e, it, k) => Math.max(trial(e, 'min-content', (r) => Math.ceil(r.w)), it && it[5] && it[5].em ? Math.ceil(it[5].em * (parseFloat(getComputedStyle(e).fontSize) || 14) * k) : 0);   // 格子的：一格（或最寬的船）；字的：再加「幾個字寬」的底（k：css 點 → 畫面上的點）
  const contentH = (e, wCss) => trial(e, r4(wCss) + 'px', (r) => r.h);
  function placeAt(v, L, T, R, B, sz) {   // 畫面上的框 → p：左右記中心離近的那一邊；上下拉過邊的（sz）記近的那條邊、沒拉過的記中心
    const [W, H] = viewSize(), cx = (L + R) / 2, cy = (T + B) / 2, top = cy < H / 2;
    v.p = { h: cx < W / 2 ? 'l' : 'r', x: Math.round(cx < W / 2 ? cx : W - cx), v: top ? 't' : 'b', y: Math.round(sz ? (top ? T : H - B) : (top ? cy : H - cy)) };
  }
  function sizeTo(d, p) {   // 拉著拉把：對邊不動。左右不比 minWidth 窄、不出畫面；上下照這個寬排下來的高為底（拉得更矮停在那裡，不捲、不切）
    const it = ITEMS.find(x => x[0] === S.sel), e = it && nodes(it)[0]; if (!e) return;
    const [W, H] = viewSize(), v = Object.assign({}, curSet(store(), S.kind).items[S.sel] || {}), s = v.s || 1, k = zoomOf(e) * bsOf(e) * s, r = d.r, hd = d.edge, dx = p.x - d.x0, dy = p.y - d.y0, E = 4;
    let L = r.l, T = r.t, R = r.l + r.w, B = r.t + r.h; const minW = Math.min(d.minW || 24, W - 2 * E);   // E：離畫面邊四點（applyOne 收寬也照這個）
    if (hd.indexOf('e') >= 0) R = Math.min(W - E, Math.max(L + minW, R + dx));
    if (hd.indexOf('w') >= 0) L = Math.max(E, Math.min(R - minW, L + dx));
    v.w = (R - L) / s;
    const vert = sizable(it) === 'wh' && /[ns]/.test(hd);
    if (vert) {
      const hc = contentH(e, (R - L) / k);   // 這個寬排下來內容多高
      if (hd.indexOf('s') >= 0) B = Math.max(T + hc, Math.min(H - E, B + dy));
      if (hd.indexOf('n') >= 0) T = Math.min(B - hc, Math.max(E, T + dy));
      v.h = B - T > hc + 2 ? (B - T) / s : 0;   // 拉回內容那麼高（差兩點以內）就不記，照內容
    }
    placeAt(v, L, T, R, B, true);   // 只拉左右時 T、B 是原本的：近的那條邊不動，內容變高變矮往畫面裡長縮
    applyOne(it, setItem(S.sel, v)); frames();
  }
  function open() {
    const ed = $('layedit'); if (!ed) return; const g = game(); if (g && g.paused && g.togglePause) g.togglePause();   // 從暫停面板來：先把暫停面板關掉（調整介面本身是面板，開著遊戲照樣停住）
    S.open = true; S.sel = null; S.tray = false; S.kind = kind(); ed.classList.remove('hidden'); document.documentElement.classList.add('layedit'); sample(true);
    if (window.TOUCH) window.TOUCH.tick(); apply(); requestAnimationFrame(() => requestAnimationFrame(frames));
  }
  function close() { const ed = $('layedit'); if (!ed) return; nameBox(false); S.open = false; S.sel = null; S.drag = null; ed.classList.add('hidden'); document.documentElement.classList.remove('layedit'); sample(false); if (window.TOUCH) window.TOUCH.tick(); apply(); }
  function resize(d) { if (!S.sel) return; const it = ITEMS.find(x => x[0] === S.sel), v = Object.assign({}, curSet(store(), S.kind).items[S.sel] || {}); v.s = r4(Math.min(SMAX, Math.max(SMIN, Math.round(((v.s || 1) + d) * 10) / 10))); applyOne(it, setItem(S.sel, v)); frames(); }
  function hide() {
    const it = ITEMS.find(x => x[0] === S.sel); if (!it || (it[5] && it[5].keep === S.kind)) return;
    if (it[5] && it[5].ask && !window.confirm(T('藏起「' + itName(it) + '」？之後在「收起來的」裡放回來。', 'Hide the ' + itName(it) + '? You can bring it back from “Hidden”.', '「' + itName(it) + '」を隠す？「隠したもの」から戻せる。'))) return;
    const v = Object.assign({}, curSet(store(), S.kind).items[S.sel] || {}); v.hide = 1; applyOne(it, setItem(S.sel, v)); S.sel = null; frames();
  }
  function unhide(id) { const it = ITEMS.find(x => x[0] === id), v = Object.assign({}, curSet(store(), S.kind).items[id] || {}); delete v.hide; applyOne(it, setItem(id, v)); S.sel = id; requestAnimationFrame(frames); }
  function reset(one) {
    const o = store(), set = curSet(o, S.kind);
    if (one) { if (!S.sel) return; delete set.items[S.sel]; } else set.items = {};
    save(o); apply(); requestAnimationFrame(frames);
  }
  function pickSet(i) {
    const o = store(), b = o[S.kind];
    if (b.cur === i) { nameBox(true); return; }   // 點目前這一套：改名（v0.9.161 改成輸入框）
    b.cur = i; nameBox(false);
    save(o); S.sel = null; apply(); requestAnimationFrame(frames);
  }
  function nameBox(on) {   // 調整介面那一條上的改名框
    const box = $('lay-namebox'), btn = $('lay-rename'), inp = $('lay-setname'); if (!box || !inp) return;
    box.classList.toggle('hidden', !on); if (btn) btn.classList.toggle('hidden', !!on);
    if (on) { const o = store(), b = o[S.kind]; inp.value = b.sets[b.cur].name || ''; inp.placeholder = defName(b.cur); inp.focus(); inp.select(); }
  }
  function nameOk() { const o = store(), b = o[S.kind]; renameSet(S.kind, b.cur, $('lay-setname').value); nameBox(false); bar(); }
  function init() {
    const ed = $('layedit');
    if (ed) {
      const box = $('lay-frames');
      box.addEventListener('pointerdown', (ev) => {
        const f = ev.target.closest('.lay-frame'); if (!f) { S.sel = null; frames(); return; }
        ev.preventDefault(); try { f.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        const hd = ev.target.closest('.lay-h'), edge = hd && f.classList.contains('sel') ? hd.dataset.h : '';   // v0.9.205 按在選中那一塊的拉把上：拉邊改大小
        S.sel = f.dataset.id; const it = ITEMS.find(x => x[0] === S.sel), e = nodes(it)[0], r = vrect(e), p = view(ev.clientX, ev.clientY);
        S.drag = { id: ev.pointerId, x0: p.x, y0: p.y, cx: r.l + r.w / 2, cy: r.t + r.h / 2, r, edge, moved: false };
        if (edge) S.drag.minW = minWidth(e, it, zoomOf(e) * bsOf(e) * ((curSet(store(), S.kind).items[S.sel] || {}).s || 1)); frames();
      });
      box.addEventListener('pointermove', (ev) => {
        const d = S.drag; if (!d || ev.pointerId !== d.id || !S.sel) return; ev.preventDefault();
        const p = view(ev.clientX, ev.clientY); if (!d.moved && Math.hypot(p.x - d.x0, p.y - d.y0) < 3) return; d.moved = true;   // 點一下只是選中，不挪
        if (d.edge) { sizeTo(d, p); return; }
        const [W, H] = viewSize(), cx = Math.min(W - 8, Math.max(8, d.cx + p.x - d.x0)), cy = Math.min(H - 8, Math.max(8, d.cy + p.y - d.y0));   // 中心留在畫面內八點以上
        const it = ITEMS.find(x => x[0] === S.sel), v = Object.assign({}, curSet(store(), S.kind).items[S.sel] || {});
        if (sizable(it) && v.w > 0) { const ox = cx - d.cx, oy = cy - d.cy; placeAt(v, d.r.l + ox, d.r.t + oy, d.r.l + d.r.w + ox, d.r.t + d.r.h + oy, true); }   // 拉過邊的：照舊記近的那條邊
        else v.p = { h: cx < W / 2 ? 'l' : 'r', x: Math.round(cx < W / 2 ? cx : W - cx), v: cy < H / 2 ? 't' : 'b', y: Math.round(cy < H / 2 ? cy : H - cy) };
        applyOne(it, setItem(S.sel, v)); frames();
      });
      const up = (ev) => { const d = S.drag; if (!d || ev.pointerId !== d.id) return; S.drag = null; frames(); };
      box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
      $('lay-minus').addEventListener('click', () => resize(-STEP)); $('lay-plus').addEventListener('click', () => resize(STEP));
      $('lay-hide').addEventListener('click', hide);
      { const a = $('lay-rename'), k = $('lay-name-ok'), n = $('lay-name-no'); if (a) a.addEventListener('click', () => nameBox(true)); if (k) k.addEventListener('click', nameOk); if (n) n.addEventListener('click', () => nameBox(false)); } $('lay-traybtn').addEventListener('click', () => { S.tray = !S.tray; bar(); });
      $('lay-reset1').addEventListener('click', () => reset(true)); $('lay-reset').addEventListener('click', () => reset(false)); $('lay-done').addEventListener('click', close);
      $('lay-move').addEventListener('click', () => { const b = $('lay-bar'), at = b.classList.contains('pos-top') ? 'pos-bot' : b.classList.contains('pos-bot') ? '' : 'pos-top'; b.classList.remove('pos-top', 'pos-bot'); if (at) b.classList.add(at); });   // 這一條擋住後面的框時：正中 → 上 → 下 → 正中
      document.addEventListener('keydown', (ev) => { if (!S.open) return; if (ev.target && ev.target.id === 'lay-setname') { if (ev.code === 'Enter' || ev.code === 'NumpadEnter') { nameOk(); ev.preventDefault(); } else if (ev.code === 'Escape') { nameBox(false); ev.preventDefault(); } ev.stopImmediatePropagation(); return; }   // 改名框裡打字：Enter 好、Esc 不改，其餘照常打字
        if (ev.code === 'Escape' || ev.code === 'Enter') { close(); ev.preventDefault(); ev.stopImmediatePropagation(); } else ev.stopImmediatePropagation(); }, true);   // 調整時按鍵不送進遊戲
    }
    const pb = $('pause-layout'); if (pb) pb.addEventListener('click', open);
    viewRows(); apply();
    let rt = 0; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { apply(); if (S.open) frames(); }, 120); });
    if (window.EN && window.EN.onChange) window.EN.onChange(() => { viewRows(); if (S.open) frames(); });
    setTimeout(apply, 600);   // 觸控鈕、具欄這些是遊戲開起來才排好的：晚一點再套一次
    setInterval(() => { if (!S.open && kind() !== S.kind) apply(); }, 700);   // 換了輸入（接上手柄、開關觸控鈕）：換那一種的那一套
  }
  window.XIEYI_LAYOUT = { ITEMS, VIEWS, KINDS, KEY, VKEY, SETS, viewK, setView, apply, open, close, kind, store, save, defName, setLabel, setHtml, renameSet, isOpen: () => S.open, sel: (id) => { S.sel = id; frames(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

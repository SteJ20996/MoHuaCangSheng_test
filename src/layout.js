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
(function () {
  'use strict';
  const KEY = 'xieyi.keys', OLD = 'xieyi.layout', VKEY = 'xieyi.view', SETS = 5, SMIN = 0.5, SMAX = 2, STEP = 0.1;
  const T = (zh, en, ja) => (window.tr ? window.tr(zh, en, ja) : zh);
  const $ = (id) => document.getElementById(id);
  const KINDS = { touch: ['手機', 'Touch', 'タッチ'], pad: ['手柄', 'Gamepad', 'ゲームパッド'], kb: ['電腦', 'Keyboard', 'キーボード'] };
  const NUM = ['一', '二', '三', '四', '五'];
  // 〔代號, 選擇器, 中, 英, 日, 選項〕選項：only 只在那一種輸入、keep 觸控時藏不掉、ask 藏之前多問一句
  const MORE = [['KeyR', '睡', 'Sleep', '眠る'], ['Equal', '捉', 'Catch', '捕る'], ['KeyP', '武', 'Weapon', '武器'], ['KeyO', '農', 'Tool', '農具'], ['Slash', '換', 'Swap', '替え'], ['KeyL', '神', 'God', '神'], ['KeyY', '彈', 'Sling', 'パチンコ'], ['KeyT', '天', 'Sky', '空'], ['KeyB', '艙', 'Hold', '船倉'], ['KeyQ', '餵', 'Feed', '餌']];
  const ITEMS = [
    ['seal', '#seal', '印', 'Seal', '印'],
    ['vitals', '#vitals', '五條', 'Five bars', '五本の棒', { ask: 1 }],
    ['worn', '#wornwrap', '衣甲', 'Worn', '衣甲'],
    ['status', '#status', '狀態列', 'Status line', '状態'],
    ['beads', '#jingbeads', '經珠', 'Beads', '経珠'],
    ['ring', '#soulring', '小地圖', 'Minimap', '小地図', { ask: 1 }],
    ['cour', '#courlabel', '膽氣', 'Courage', '胆気'],
    ['pause', '#btn-pause', '暫停', 'Pause', '一時停止', { keep: 'touch' }],
    ['map', '#btn-map', '放大地圖', 'Map', '地図'],
    ['nong', '#btn-nong', '農書', 'Almanac', '農書'],
    ['say', '#btn-say2', '吐槽', 'Feedback', '意見'],
    ['next', '#btn-next', '下一步', 'Next step', '次の一歩'],
    ['toasts', '#toasts', '訊息', 'Messages', 'お知らせ'],
    ['msg', '#msg', '面前', 'In front', '目の前'],
    ['tool', '#toolbar', '具欄', 'Tools', '道具'],
    ['bag', '#bagbar', '囊', 'Bag', '嚢'],
    ['keys', '#keys', '按鍵列', 'Key list', 'キー一覧', { only: 'kb' }],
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

  // ---------- 存法：{ v: 2, touch: { cur, sets: [{ name, items: { 代號: { p: { h, x, v, y }, s, hide } } }] }, pad: …, kb: … } ----------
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
  function clean(v) { if (!v) return null; const out = {}; if (v.p) out.p = v.p; if (v.s && v.s !== 1) out.s = r4(v.s); if (v.hide) out.hide = 1; return Object.keys(out).length ? out : null; }
  function setItem(id, v) { const o = store(), set = curSet(o), c = clean(v); if (c) set.items[id] = c; else delete set.items[id]; save(o); return c; }

  // ---------- 套上去 ----------
  const nodes = (it) => [...document.querySelectorAll(it[1])];
  function zoomOf(e) { let z = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) z *= parseFloat(getComputedStyle(n).zoom) || 1; return z || 1; }
  function clear(e) {   // 拿掉這裡加的樣式，回到原本的排法
    if (!e.dataset.lay) return; for (const p of ['position', 'left', 'top', 'right', 'bottom', 'margin', 'transform', 'translate', 'scale']) e.style.removeProperty(p);
    e.classList.remove('lay-hide'); delete e.dataset.lay;
  }
  function baseScale(e) { const m = getComputedStyle(e).transform; if (!m || m === 'none') return 1; const a = /matrix\(([^)]+)\)/.exec(m); if (!a) return 1; const n = a[1].split(',').map(Number); return Math.hypot(n[0], n[1]) || 1; }   // 原本 transform 裡的縮放（平板上「下一步」是 .5）
  function applyOne(it, v) {
    for (const e of nodes(it)) {
      clear(e); if (!v) continue; e.dataset.lay = '1';
      if (v.hide) { e.classList.add('lay-hide'); continue; }
      const s = v.s || 1;
      if (v.p) {
        const [W, H] = viewSize(), cx = v.p.h === 'r' ? W - v.p.x : v.p.x, cy = v.p.v === 'b' ? H - v.p.y : v.p.y, bs = baseScale(e), z = zoomOf(e);
        e.style.position = 'fixed'; e.style.left = r4(cx / z) + 'px'; e.style.top = r4(cy / z) + 'px'; e.style.right = 'auto'; e.style.bottom = 'auto'; e.style.margin = '0';
        e.style.transform = 'none'; e.style.translate = '-50% -50%'; e.style.scale = String(r4(bs * s));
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
    const sig = want.map(it => it[0]).join(); if (box.dataset.sig !== sig) { box.dataset.sig = sig; box.innerHTML = ''; for (const it of want) { const f = document.createElement('div'); f.className = 'lay-frame'; f.dataset.id = it[0]; f.innerHTML = '<span></span>'; box.appendChild(f); } }
    for (const f of box.children) {
      const it = ITEMS.find(x => x[0] === f.dataset.id), e = it && nodes(it)[0]; if (!e) continue; const r = vrect(e);
      f.style.left = Math.round(r.l) + 'px'; f.style.top = Math.round(r.t) + 'px'; f.style.width = Math.max(14, Math.round(r.w)) + 'px'; f.style.height = Math.max(14, Math.round(r.h)) + 'px';
      f.firstChild.textContent = itName(it); f.classList.toggle('sel', S.sel === it[0]); f.classList.toggle('moved', !!(set.items[it[0]] && (set.items[it[0]].p || set.items[it[0]].s)));
    }
    bar();
  }
  function bar() {
    const o = store(), b = o[S.kind], set = b.sets[b.cur], it = ITEMS.find(x => x[0] === S.sel), v = (it && set.items[it[0]]) || {};
    const nm = $('lay-name'); if (nm) nm.textContent = it ? itName(it) : T('點一顆選中，拖動移位置', 'Tap a piece to pick it, drag to move it', 'ひとつ選んでドラッグで動かす');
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
        S.sel = f.dataset.id; const it = ITEMS.find(x => x[0] === S.sel), e = nodes(it)[0], r = vrect(e), p = view(ev.clientX, ev.clientY);
        S.drag = { id: ev.pointerId, x0: p.x, y0: p.y, cx: r.l + r.w / 2, cy: r.t + r.h / 2, moved: false }; frames();
      });
      box.addEventListener('pointermove', (ev) => {
        const d = S.drag; if (!d || ev.pointerId !== d.id || !S.sel) return; ev.preventDefault();
        const p = view(ev.clientX, ev.clientY); if (!d.moved && Math.hypot(p.x - d.x0, p.y - d.y0) < 3) return; d.moved = true;   // 點一下只是選中，不挪
        const [W, H] = viewSize(), cx = Math.min(W - 8, Math.max(8, d.cx + p.x - d.x0)), cy = Math.min(H - 8, Math.max(8, d.cy + p.y - d.y0));   // 中心留在畫面內八點以上
        const it = ITEMS.find(x => x[0] === S.sel), v = Object.assign({}, curSet(store(), S.kind).items[S.sel] || {});
        v.p = { h: cx < W / 2 ? 'l' : 'r', x: Math.round(cx < W / 2 ? cx : W - cx), v: cy < H / 2 ? 't' : 'b', y: Math.round(cy < H / 2 ? cy : H - cy) };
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

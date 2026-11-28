// v0.9.158 使用者：「能不能做一個讓玩家自己設置各個地方按鍵的位置和大小這個功能？」「並還有玩家設置遊戲視角高低的功能」
// 調整介面：暫停面板「觸控」那一行的「調整介面」打開 #layedit（算面板，開著遊戲停住，PANELS 裡有它）。
//   每一塊框起來：拖動移位置，點一下選中再按 −／＋ 調大小（50%–200%）；「還原這一塊」「全部還原」回預設；「完成」關起來。
//   存在 xieyi.layout，照畫面分三套：手機（高 500 以下或直拿轉橫）、平板與大手機（觸控、高 500 以上）、電腦——三種畫面預設的排法不一樣，各記各的。
//   記的是離預設位置幾點（畫面上看到的點數）與放大幾倍；套的時候用 CSS 的 translate、scale（不碰各塊原本的 transform、zoom），
//   在 zoom 過的塊裡把點數除回去。直拿轉橫時，拖動的方向照轉過去的畫面算（XIEYI_ROT.toView）。
// 視角：xieyi.view（低 1.25、標準 1、高 0.85、更高 0.7），render.js 的 resize() 把一格的大小乘上它——「高」看得遠、字小；「低」看得近、字大。
(function () {
  'use strict';
  const KEY = 'xieyi.layout', VKEY = 'xieyi.view', SMIN = 0.5, SMAX = 2, STEP = 0.1;
  const T = (zh, en, ja) => (window.tr ? window.tr(zh, en, ja) : zh);
  const $ = (id) => document.getElementById(id);
  const ITEMS = [   // 〔代號, 選擇器, 中, 英, 日〕
    ['seal', '#seal', '印', 'Seal', '印'],
    ['vitals', '#vitals', '五條', 'Five bars', '五本の棒'],
    ['worn', '#wornwrap', '衣甲', 'Worn', '衣甲'],
    ['status', '#status', '狀態列', 'Status line', '状態'],
    ['ring', '#soulring', '小地圖', 'Minimap', '小地図'],
    ['hud', '#topright .hudbtns', '右上的鈕', 'Top buttons', '右上のボタン'],
    ['next', '#btn-next', '下一步', 'Next step', '次の一歩'],
    ['toasts', '#toasts', '訊息', 'Messages', 'お知らせ'],
    ['bottom', '#bottom', '具欄與囊', 'Tools and bag', '道具と嚢'],
    ['stick', '#tp-stick', '搖桿', 'Stick', 'スティック'],
    ['btns', '#tp-btns', '四顆鈕', 'Four buttons', '四つのボタン'],
    ['more', '#tp-more', '小鈕', 'Small buttons', '小さいボタン'],
  ];
  const VIEWS = [[1.25, '低', 'Low', '低い'], [1, '標準', 'Normal', '標準'], [0.85, '高', 'High', '高い'], [0.7, '更高', 'Higher', 'もっと高い']];
  const S = { open: false, sel: null, drag: null };
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* 無痕 */ } };
  const r4 = (v) => Math.round(v * 10000) / 10000;
  const rot = () => document.documentElement.classList.contains('rot');
  const coarse = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const game = () => (window.XIEYI && window.XIEYI.game) || null;
  function profile() { if (rot() || window.innerHeight <= 500) return 'phone'; return coarse() && window.innerWidth > 560 ? 'tablet' : 'desk'; }
  function all() { try { const o = JSON.parse(get(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function mine() { return Object.assign({}, all()[profile()] || {}); }
  function saveMine(m) { const a = all(), p = profile(); for (const k of Object.keys(m)) { const v = m[k]; if (!v || (!v.x && !v.y && (!v.s || v.s === 1))) delete m[k]; } if (Object.keys(m).length) a[p] = m; else delete a[p]; put(KEY, Object.keys(a).length ? JSON.stringify(a) : null); }
  const node = (it) => document.querySelector(it[1]);
  function zoomOf(e) { let z = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) z *= parseFloat(getComputedStyle(n).zoom) || 1; return z || 1; }
  function applyOne(it, v) {
    const e = node(it); if (!e) return; v = v || {};
    const z = zoomOf(e); e.style.translate = (v.x || v.y) ? r4((v.x || 0) / z) + 'px ' + r4((v.y || 0) / z) + 'px' : '';
    e.style.scale = v.s && v.s !== 1 ? String(r4(v.s)) : '';
  }
  function apply() { const m = mine(); for (const it of ITEMS) applyOne(it, m[it[0]]); }

  // ---------- 視角 ----------
  function viewK() { const v = parseFloat(get(VKEY)); return VIEWS.some(x => x[0] === v) ? v : 1; }
  function setView(k) { put(VKEY, k === 1 ? null : String(k)); const g = game(); if (g && g.renderer && g.renderer.resize) g.renderer.resize(); viewRows(); if (S.open) requestAnimationFrame(frames); }
  function viewRows() {   // 暫停面板與調整介面那一條，各一組「視角：低 標準 高 更高」
    for (const id of ['pause-view', 'lay-view']) {
      const box = $(id); if (!box) continue;
      if (!box.firstElementChild) for (const [k] of VIEWS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = String(k); b.addEventListener('click', () => setView(k)); box.appendChild(b); }
      const cur = viewK(); for (const b of box.children) { const d = VIEWS.find(x => String(x[0]) === b.dataset.v); if (!d) continue; b.textContent = T(d[1], d[2], d[3]); b.classList.toggle('on', d[0] === cur); }
    }
  }

  // ---------- 調整介面 ----------
  function vrect(e) {   // 畫面上的框 → 版面座標（直拿轉橫時把螢幕座標轉回去）
    const b = e.getBoundingClientRect(); if (!rot() || !window.XIEYI_ROT) return { l: b.left, t: b.top, w: b.width, h: b.height };
    const a = window.XIEYI_ROT.toView(b.left, b.top), c = window.XIEYI_ROT.toView(b.right, b.bottom);
    return { l: Math.min(a.x, c.x), t: Math.min(a.y, c.y), w: Math.abs(c.x - a.x), h: Math.abs(c.y - a.y) };
  }
  const view = (x, y) => (rot() && window.XIEYI_ROT ? window.XIEYI_ROT.toView(x, y) : { x, y });
  const seen = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  function frames() {
    const box = $('lay-frames'); if (!box || !S.open) return;
    const want = ITEMS.filter(it => seen(node(it)));
    if (box.dataset.sig !== want.map(it => it[0]).join()) { box.dataset.sig = want.map(it => it[0]).join(); box.innerHTML = ''; for (const it of want) { const f = document.createElement('div'); f.className = 'lay-frame'; f.dataset.id = it[0]; f.innerHTML = '<span></span>'; box.appendChild(f); } }
    for (const f of box.children) {
      const it = ITEMS.find(x => x[0] === f.dataset.id), e = it && node(it); if (!e) continue; const r = vrect(e);
      f.style.left = Math.round(r.l) + 'px'; f.style.top = Math.round(r.t) + 'px'; f.style.width = Math.max(14, Math.round(r.w)) + 'px'; f.style.height = Math.max(14, Math.round(r.h)) + 'px';
      f.firstChild.textContent = T(it[2], it[3], it[4]); f.classList.toggle('sel', S.sel === it[0]);
    }
    bar();
  }
  function bar() {
    const it = ITEMS.find(x => x[0] === S.sel), v = (mine()[S.sel] || {}), s = v.s || 1;
    const name = $('lay-name'); if (name) name.textContent = it ? T(it[2], it[3], it[4]) : T('點一塊選中，拖動移位置', 'Tap a piece to pick it, drag to move it', 'ひとつ選んでドラッグで動かす');
    const pct = $('lay-size'); if (pct) pct.textContent = it ? Math.round(s * 100) + '%' : '';
    for (const id of ['lay-minus', 'lay-plus', 'lay-reset1']) { const b = $(id); if (b) b.disabled = !it; }
    viewRows();
  }
  function sample(on) {   // 訊息那一塊平常是空的：調整時放一則樣本，看得到、拖得到
    const box = $('toasts'); if (!box) return; const old = box.querySelector('.lay-sample'); if (old) old.remove();
    if (on) { const el = document.createElement('div'); el.className = 'toast lay-sample'; el.innerHTML = '<b>' + T('訊息', 'Messages', 'お知らせ') + '</b><span>' + T('訊息會排在這裡。', 'Messages line up here.', 'お知らせはここに並ぶ。') + '</span>'; box.appendChild(el); }
  }
  function open() {
    const ed = $('layedit'); if (!ed) return; const g = game(); if (g && g.paused && g.togglePause) g.togglePause();   // 從暫停面板來：先把暫停面板關掉（調整介面本身是面板，開著遊戲照樣停住）
    S.open = true; S.sel = null; ed.classList.remove('hidden'); document.documentElement.classList.add('layedit'); sample(true);
    if (window.TOUCH) window.TOUCH.tick(); requestAnimationFrame(() => requestAnimationFrame(frames));
  }
  function close() { const ed = $('layedit'); if (!ed) return; S.open = false; S.sel = null; S.drag = null; ed.classList.add('hidden'); document.documentElement.classList.remove('layedit'); sample(false); if (window.TOUCH) window.TOUCH.tick(); }
  function resize(d) { if (!S.sel) return; const m = mine(), v = Object.assign({}, m[S.sel] || {}); v.s = r4(Math.min(SMAX, Math.max(SMIN, Math.round(((v.s || 1) + d) * 10) / 10))); m[S.sel] = v; saveMine(m); applyOne(ITEMS.find(x => x[0] === S.sel), v); frames(); }
  function reset(one) { const m = one ? mine() : {}; if (one && S.sel) delete m[S.sel]; saveMine(m); apply(); frames(); }
  function init() {
    const ed = $('layedit');
    if (ed) {
      const box = $('lay-frames');
      box.addEventListener('pointerdown', (ev) => {
        const f = ev.target.closest('.lay-frame'); if (!f) { S.sel = null; frames(); return; }
        ev.preventDefault(); try { f.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        S.sel = f.dataset.id; const p = view(ev.clientX, ev.clientY), v = mine()[S.sel] || {}; S.drag = { id: ev.pointerId, x0: p.x, y0: p.y, vx: v.x || 0, vy: v.y || 0 }; frames();
      });
      box.addEventListener('pointermove', (ev) => {
        const d = S.drag; if (!d || ev.pointerId !== d.id || !S.sel) return; ev.preventDefault();
        const p = view(ev.clientX, ev.clientY), m = mine(), it = ITEMS.find(x => x[0] === S.sel), v = Object.assign({}, m[S.sel] || {}), e = node(it);
        let nx = Math.round(d.vx + p.x - d.x0), ny = Math.round(d.vy + p.y - d.y0);
        if (e) {   // 不讓整塊拖出畫面：中心留在畫面內八點以上
          const r = vrect(e), [W, H] = window.XIEYI_ROT && window.XIEYI_ROT.size ? window.XIEYI_ROT.size() : [window.innerWidth, window.innerHeight];
          const bx = r.l + r.w / 2 - (v.x || 0), by = r.t + r.h / 2 - (v.y || 0);   // 沒挪動時的中心
          nx = Math.round(Math.min(W - 8 - bx, Math.max(8 - bx, nx))); ny = Math.round(Math.min(H - 8 - by, Math.max(8 - by, ny)));
        }
        v.x = nx; v.y = ny; m[S.sel] = v;
        applyOne(it, v); S.dragM = m; frames();
      });
      const up = (ev) => { const d = S.drag; if (!d || ev.pointerId !== d.id) return; S.drag = null; if (S.dragM) { saveMine(S.dragM); S.dragM = null; } frames(); };
      box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
      $('lay-minus').addEventListener('click', () => resize(-STEP)); $('lay-plus').addEventListener('click', () => resize(STEP));
      $('lay-reset1').addEventListener('click', () => reset(true)); $('lay-reset').addEventListener('click', () => reset(false)); $('lay-done').addEventListener('click', close);
      $('lay-move').addEventListener('click', () => { const b = $('lay-bar'), at = b.classList.contains('pos-top') ? 'pos-bot' : b.classList.contains('pos-bot') ? '' : 'pos-top'; b.classList.remove('pos-top', 'pos-bot'); if (at) b.classList.add(at); });   // 這一條擋住後面的框時：正中 → 上 → 下 → 正中
      document.addEventListener('keydown', (ev) => { if (!S.open) return; if (ev.code === 'Escape' || ev.code === 'Enter') { close(); ev.preventDefault(); ev.stopImmediatePropagation(); } else ev.stopImmediatePropagation(); }, true);   // 調整時按鍵不送進遊戲
    }
    const pb = $('pause-layout'); if (pb) pb.addEventListener('click', open);
    viewRows(); apply();
    let rt = 0; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { apply(); if (S.open) frames(); }, 120); });
    if (window.EN && window.EN.onChange) window.EN.onChange(() => { viewRows(); if (S.open) frames(); });
    setTimeout(apply, 600);   // 觸控鈕、具欄這些是遊戲開起來才排好的：晚一點再套一次
  }
  window.XIEYI_LAYOUT = { ITEMS, VIEWS, KEY, VKEY, viewK, setView, apply, open, close, profile, mine, isOpen: () => S.open };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

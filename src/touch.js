// v0.9.132 使用者：「設置裡請增加一個選項，讓玩家可以選擇是否增加……左邊紅色位置走位虛擬旋鈕，右邊藍色位置放置幾個操作按鈕」
// 觸控搖桿與按鈕：左下一個搖桿（推八個方向＝按著 WASD，行船時是 1–4），右下四顆鈕（取 E、放 F、吃 V、造 C，按住就是按住）。
// 送的是跟鍵盤一樣的按鍵事件（照 pad.js 的 send），遊戲不必另寫一套；遊戲自己清掉的按鍵（開面板、被擊退）照樣再按回去。
// 暫停面板「觸控」那一行開關，記在 xieyi.touchpad（'1'／'0'）；沒選過時觸控的裝置（手機、平板）預設開、電腦預設關。
// 遊戲停著（開面板、暫停）、觀星、死了、在起始頁時收起來。手機直拿轉成橫向（html.rot）時，搖桿的方向照轉過去的畫面算（XIEYI_ROT）。
(function () {
  'use strict';
  const KEY = 'xieyi.touchpad', DEAD = 0.3, RESEND = 150;
  const BTNS = [['KeyE', '取', 'Take', '取る'], ['KeyF', '放', 'Use', '置く'], ['KeyV', '吃', 'Eat', '食べる'], ['KeyC', '造', 'Craft', '作る']];
  // v0.9.158 使用者：「手機版我覺得可以消除介面最下面的鍵位教程，從而可以多放幾個手機版按鈕」——四顆鈕左邊兩行小鈕（#tp-more）：
  // 睡、捉常駐；其餘照按鍵列的情境（game.js 的 keysCtx() 寫 g.keyFlags）：帶武器才有「武」、農具才有「農」、兩樣都有才有「換」、
  // 神兵、彈弓、船艙、附近有鷹才有「餵」；紙上（不在紙背）才有「天」。觀星時只留「天」（寫成「低頭」），點了回神。行船照舊推搖桿開船。
  const MORE = [['KeyR', '睡', 'Sleep', '眠る', ''], ['Equal', '捉', 'Catch', '捕る', ''], ['KeyP', '武', 'Weap', '武器', 'weap'], ['KeyO', '農', 'Tool', '農具', 'farm'], ['Slash', '換', 'Swap', '替え', 'swap'],
    ['KeyL', '神', 'God', '神', 'god'], ['KeyY', '彈', 'Sling', 'パチンコ', 'sling'], ['KeyT', '天', 'Sky', '空', 'sky'], ['KeyB', '艙', 'Hold', '船倉', 'hold'], ['KeyQ', '餵', 'Feed', '餌', 'pet']];
  const S = { held: new Set(), btn: new Map(), stick: null, shown: false, flags: '' };
  const $ = (id) => document.getElementById(id);
  const T = (zh, en, ja) => (window.tr ? window.tr(zh, en, ja) : zh);
  const coarse = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  function pref() { let v = null; try { v = localStorage.getItem(KEY); } catch (e) { v = null; } return v === '1' ? true : v === '0' ? false : coarse(); }
  function setPref(on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* ignore */ } label(); tick(); }
  function keyOf(code) { let m = /^Key([A-Z])$/.exec(code); if (m) return m[1].toLowerCase(); m = /^Digit([0-9])$/.exec(code); if (m) return m[1]; return code; }
  function send(type, code) { document.dispatchEvent(new KeyboardEvent(type, { code, key: keyOf(code), bubbles: true, cancelable: true })); }
  const game = () => (window.XIEYI && window.XIEYI.game) || null;
  function hold(codes) {   // 搖桿按著這幾顆：多的放開、少的按下
    for (const c of [...S.held]) if (codes.indexOf(c) < 0) { S.held.delete(c); send('keyup', c); }
    for (const c of codes) if (!S.held.has(c)) { S.held.add(c); send('keydown', c); }
  }
  function dirKeys(vx, vy) {   // 推的方向 → 八方 → 按鍵
    if (Math.hypot(vx, vy) < DEAD) return [];
    const o = Math.round(Math.atan2(vy, vx) / (Math.PI / 4)), dx = Math.round(Math.cos(o * Math.PI / 4)), dy = Math.round(Math.sin(o * Math.PI / 4)), g = game();
    if (g && g.player && g.player.sailing) return [dx < 0 ? 'Digit1' : dx > 0 ? 'Digit4' : '', dy < 0 ? 'Digit2' : dy > 0 ? 'Digit3' : ''].filter(Boolean);   // 行船：1 左 2 上 3 下 4 右
    return [dx < 0 ? 'KeyA' : dx > 0 ? 'KeyD' : '', dy < 0 ? 'KeyW' : dy > 0 ? 'KeyS' : ''].filter(Boolean);
  }
  const view = (x, y) => (window.XIEYI_ROT ? window.XIEYI_ROT.toView(x, y) : { x, y });
  function release() { hold([]); for (const [code, el] of S.btn) { send('keyup', code); el.classList.remove('on'); } S.btn.clear(); S.stick = null; const k = $('tp-knob'); if (k) k.style.transform = ''; }
  function label() {
    const b = $('pause-touch'); if (b) { const on = pref(); b.textContent = on ? T('搖桿與按鈕：開', 'Stick and buttons: on', 'スティックとボタン：オン') : T('搖桿與按鈕：關', 'Stick and buttons: off', 'スティックとボタン：オフ'); b.classList.toggle('on', on); }
    for (const el of document.querySelectorAll('#tp-btns button')) { const d = BTNS.find(x => x[0] === el.dataset.k); if (d) { el.textContent = T(d[1], d[2], d[3]); el.classList.toggle('word', !!(window.EN && window.EN.on)); } }
    const g = game(), gaze = !!(g && g.gaze);
    for (const el of document.querySelectorAll('#tp-more button')) { const d = MORE.find(x => x[0] === el.dataset.k); if (!d) continue; const C2 = g && g.ch2, under = !!(g && g.under && g.under()), lab = d[0] === 'KeyT' && gaze ? T('低頭', 'Down', '戻る') : d[0] === 'KeyT' && under ? (C2 && C2.look ? T('抬頭', 'Up', '顔を上げる') : T('紙', 'Paper', '紙')) : T(d[1], d[2], d[3]); el.textContent = lab; el.title = lab; el.classList.toggle('word', lab.length > 1); }   // v0.10.63（main）紙背的 T 是低頭看紙
  }
  function tick() {   // 要不要露出來；按著的鍵被遊戲清掉了就再按回去
    const g = game(), pad = $('touchpad'); if (!pad) return;
    const edit = document.documentElement.classList.contains('layedit');   // v0.9.158 調整介面時露出來（給人拖），不送鍵
    const show = pref() && !!g && (edit || (!g.paused && !(g.panelOpen && g.panelOpen()) && !(g.player && g.player.dead))) && $('start') && $('start').classList.contains('hidden');   // v0.9.148（審查⑤）面板開著時遊戲停著卻不算 paused：觸控鈕浮在面板上，按住「取」補送的 E 還會把剛打開的面板關掉
    if (show !== S.shown) { S.shown = show; pad.classList.toggle('hidden', !show); if (!show) release(); }
    if (show) {   // v0.9.158 情境鈕；觀星時只留「低頭」（原本觀星時整組收起，觸控沒有路回神）
      const gaze = !!g.gaze, f = g.keyFlags || {}, sig = (gaze ? 'gaze|' : '') + (g.ch2 && g.ch2.look ? 'look|' : '') + Object.keys(f).filter(n => f[n]).join() + '|' + ((window.EN && window.EN.lang) || '');
      if (sig !== S.flags) { if (gaze !== pad.classList.contains('gazing')) release(); S.flags = sig; pad.classList.toggle('gazing', gaze); for (const el of document.querySelectorAll('#tp-more button')) { const d = MORE.find(x => x[0] === el.dataset.k); el.classList.toggle('off', !!d && (gaze ? d[0] !== 'KeyT' : !!d[4] && !(f[d[4]] || (d[4] === 'sky' && f.under)))); } label(); }
    }
    if (edit) { release(); return; }
    if (show && g && g.keys) { for (const c of S.held) if (!g.keys.has(c)) send('keydown', c); for (const [c] of S.btn) if ((c === 'KeyE') && !g.keys.has(c)) send('keydown', c); }
  }
  function init() {
    const pad = $('touchpad'), st = $('tp-stick'), knob = $('tp-knob'); if (!pad || !st) return;
    const box = $('tp-btns'); for (const [code] of BTNS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = code; b.className = 'tp-' + code.slice(3).toLowerCase(); box.appendChild(b); }
    const more = $('tp-more'); if (more) for (const [code] of MORE) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = code; b.className = 'tp-m off'; more.appendChild(b); }
    const move = (ev) => {
      const s = S.stick; if (!s || ev.pointerId !== s.id) return;
      const p = view(ev.clientX, ev.clientY), dx = p.x - s.cx, dy = p.y - s.cy, len = Math.hypot(dx, dy) || 1, k = Math.min(len, s.r * 0.62);
      knob.style.transform = 'translate(' + (dx / len * k) + 'px,' + (dy / len * k) + 'px)';
      hold(dirKeys(dx / s.r, dy / s.r)); ev.preventDefault();
    };
    st.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); try { st.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      const r = st.getBoundingClientRect(), c = view(r.left + r.width / 2, r.top + r.height / 2);
      S.stick = { id: ev.pointerId, cx: c.x, cy: c.y, r: Math.max(r.width, r.height) / 2 || st.offsetWidth / 2 }; move(ev);   // v0.9.158 照畫面上的大小（玩家可以放大縮小搖桿）
    });
    st.addEventListener('pointermove', move);
    const up = (ev) => { if (S.stick && ev.pointerId === S.stick.id) { S.stick = null; hold([]); knob.style.transform = ''; } };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up); st.addEventListener('lostpointercapture', up);
    for (const bx of [box, more].filter(Boolean)) bx.addEventListener('pointerdown', (ev) => {
      const b = ev.target.closest('button'); if (!b) return; ev.preventDefault(); try { b.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      if (S.btn.has(b.dataset.k)) return; S.btn.set(b.dataset.k, b); b.classList.add('on'); b.dataset.pid = ev.pointerId; send('keydown', b.dataset.k);
    });
    const bup = (ev) => { const b = ev.target.closest && ev.target.closest('button'); if (!b || !S.btn.has(b.dataset.k) || String(ev.pointerId) !== b.dataset.pid) return; S.btn.delete(b.dataset.k); b.classList.remove('on'); send('keyup', b.dataset.k); };
    for (const bx of [box, more].filter(Boolean)) { bx.addEventListener('pointerup', bup); bx.addEventListener('pointercancel', bup); }
    pad.addEventListener('contextmenu', (ev) => ev.preventDefault());
    const pb = $('pause-touch'); if (pb) pb.addEventListener('click', () => setPref(!pref()));
    if (window.EN && window.EN.onChange) window.EN.onChange(label);
    label(); setInterval(tick, RESEND); tick();
  }
  window.TOUCH = { pref, setPref, tick, dirKeys, KEY };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

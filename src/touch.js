// v0.9.132 使用者：「設置裡請增加一個選項，讓玩家可以選擇是否增加……左邊紅色位置走位虛擬旋鈕，右邊藍色位置放置幾個操作按鈕」
// 觸控搖桿與按鈕：左下一個搖桿（推八個方向＝按著 WASD，行船時是 1–4），右下四顆鈕（取 E、放 F、吃 V、造 C，按住就是按住）。
// 送的是跟鍵盤一樣的按鍵事件（照 pad.js 的 send），遊戲不必另寫一套；遊戲自己清掉的按鍵（開面板、被擊退）照樣再按回去。
// 暫停面板「觸控」那一行開關，記在 xieyi.touchpad（'1'／'0'）；沒選過時觸控的裝置（手機、平板）預設開、電腦預設關。
// 遊戲停著（開面板、暫停）、觀星、死了、在起始頁時收起來。手機直拿轉成橫向（html.rot）時，搖桿的方向照轉過去的畫面算（XIEYI_ROT）。
(function () {
  'use strict';
  const KEY = 'xieyi.touchpad', DEAD = 0.3, RESEND = 150;
  const BTNS = [['KeyE', '取', 'Take', '取る'], ['KeyF', '放', 'Use', '置く'], ['KeyV', '吃', 'Eat', '食べる'], ['KeyC', '造', 'Craft', '作る']];
  const S = { held: new Set(), btn: new Map(), stick: null, shown: false };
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
  }
  function tick() {   // 要不要露出來；按著的鍵被遊戲清掉了就再按回去
    const g = game(), pad = $('touchpad'); if (!pad) return;
    const show = pref() && !!g && !g.paused && !(g.panelOpen && g.panelOpen()) && !g.gaze && !(g.player && g.player.dead) && $('start') && $('start').classList.contains('hidden');   // v0.9.148（審查⑤）面板開著時遊戲停著卻不算 paused：觸控鈕浮在面板上，按住「取」補送的 E 還會把剛打開的面板關掉
    if (show !== S.shown) { S.shown = show; pad.classList.toggle('hidden', !show); if (!show) release(); }
    if (show && g && g.keys) { for (const c of S.held) if (!g.keys.has(c)) send('keydown', c); for (const [c] of S.btn) if ((c === 'KeyE') && !g.keys.has(c)) send('keydown', c); }
  }
  function init() {
    const pad = $('touchpad'), st = $('tp-stick'), knob = $('tp-knob'); if (!pad || !st) return;
    const box = $('tp-btns'); for (const [code] of BTNS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = code; b.className = 'tp-' + code.slice(3).toLowerCase(); box.appendChild(b); }
    const move = (ev) => {
      const s = S.stick; if (!s || ev.pointerId !== s.id) return;
      const p = view(ev.clientX, ev.clientY), dx = p.x - s.cx, dy = p.y - s.cy, len = Math.hypot(dx, dy) || 1, k = Math.min(len, s.r * 0.62);
      knob.style.transform = 'translate(' + (dx / len * k) + 'px,' + (dy / len * k) + 'px)';
      hold(dirKeys(dx / s.r, dy / s.r)); ev.preventDefault();
    };
    st.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); try { st.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      const r = st.getBoundingClientRect(), c = view(r.left + r.width / 2, r.top + r.height / 2);
      S.stick = { id: ev.pointerId, cx: c.x, cy: c.y, r: st.offsetWidth / 2 }; move(ev);
    });
    st.addEventListener('pointermove', move);
    const up = (ev) => { if (S.stick && ev.pointerId === S.stick.id) { S.stick = null; hold([]); knob.style.transform = ''; } };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up); st.addEventListener('lostpointercapture', up);
    box.addEventListener('pointerdown', (ev) => {
      const b = ev.target.closest('button'); if (!b) return; ev.preventDefault(); try { b.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      if (S.btn.has(b.dataset.k)) return; S.btn.set(b.dataset.k, b); b.classList.add('on'); b.dataset.pid = ev.pointerId; send('keydown', b.dataset.k);
    });
    const bup = (ev) => { const b = ev.target.closest && ev.target.closest('button'); if (!b || !S.btn.has(b.dataset.k) || String(ev.pointerId) !== b.dataset.pid) return; S.btn.delete(b.dataset.k); b.classList.remove('on'); send('keyup', b.dataset.k); };
    box.addEventListener('pointerup', bup); box.addEventListener('pointercancel', bup);
    pad.addEventListener('contextmenu', (ev) => ev.preventDefault());
    const pb = $('pause-touch'); if (pb) pb.addEventListener('click', () => setPref(!pref()));
    if (window.EN && window.EN.onChange) window.EN.onChange(label);
    label(); setInterval(tick, RESEND); tick();
  }
  window.TOUCH = { pref, setPref, tick, dirKeys, KEY };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

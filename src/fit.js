// fit.js —— 照畫面排觸控鈕（v0.9.182）
// 使用者：「手機版字體大小很好，就是我們手機版能做到根據不同類型手機屏幕大小和型號（特別是 iphone duo 等短屏）而調整鍵位位置的能力」。
// 原本觸控鈕照幾個固定門檻排（高 500、330 以下算手機；觸控、高 500 以上算平板與大手機），量過二十六種畫面：長屏的手機開局都不相壓，
// 但情境小鈕一多（帶著武器、農具、神兵、彈弓……），兩行小鈕往左長，幾乎每支手機都蓋到「面前」那一行，16:9 的 iPhone SE、直拿轉橫的 iPhone
// 再蓋到具欄；折疊機的外螢幕（788×308）右上那排鈕壓到四顆鈕、搖桿壓到具欄。瀏覽器分不出手機的型號（iPhone 只報 iPhone），
// 所以不照型號，照量到的空間排——觸控鈕露出來、畫面大小或方向變了、情境鈕變了、換了語言、調整介面改了，就重排一次（check／schedule）：
//   一、搖桿、四顆鈕壓到別的東西：上下挪到最近的空處。大小一律不動。
//   二、情境小鈕（#tp-more）：試一到五行、貼四顆鈕左邊或上面、從四顆鈕的底一路抬到具欄、「面前」那一行之上，照「壓到多少 × 權重」挑。
//   三、「面前」那一行（#msg）限寬：寬度只到兩旁的鈕為止，字多就折行（往上長）；中間站不下就挪到空處置中。
//   四、挪過還壓到底下那排（具欄、囊）：那一排整排左右平移，讓到搖桿與鈕之間（站得下才挪；加左右留白會讓它折成兩行、整欄往上推，不用）。
// 怎麼算「好」（score）：鈕與鈕、鈕與介面壓到最重（W_HARD），再來是出畫面、蓋到人周圍兩格半；「面前」照一行 MSG_DESIGN 點寬估它折幾行、
// 往上長到哪裡，壓到東西一樣算；然後才是挪了多遠、折了幾行、改了幾行。排完照實際量到的再算一次，沒比原本的排法好就不排（原本就不相壓的畫面不動）。
// 玩家在「調整介面」挪過的那一顆照玩家的（layout.js 標 data-lay、行內樣式），只當障礙。結果記在 FIT.last（冒煙測試看）。
// 觀星（只剩「低頭」）、調整介面開著、觸控鈕收著時不排。
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const HTML = document.documentElement;
  const M = 1;          // 量壓到時把框各撐開幾點（貼著不算壓）
  const GAP = 6;        // 挪動時離障礙留幾點
  const EDGE = 4;       // 離畫面邊至少幾點
  const ZONE = 2.5;     // 人周圍幾格不該被鈕蓋住
  const MSG_MIN = 240, MSG_DESIGN = 300, MSG_FLOOR = 150;   // 「面前」那一行：限寬時至少留多寬才照原本的中心放；估折行時當它有多寬；最窄限到多寬
  const W_HARD = 10, W_ZONE = 3, W_OFF = 20, W_LINE = 40, W_SHIFT = 0.2, W_LIFT = 0.3, W_ROWS = 15, W_ABOVE = 30, W_MOVE = 0.5, W_REACH = 0.02;   // W_REACH：小鈕伸過畫面中線、往搖桿那邊去（右手拇指搆不到）每點²
  const HUD = ['#seal', '#worn', '#status', '#btn-next', '#jingbeads', '#soulring', '#courlabel', '#topright .hudbtns', '#companions', '#totemswitch', '#bars-top', '#debuffs', '#hold'];   // 鈕要讓開的介面；別處加的用 FIT.hud(選擇器) 登記
  const ROWS = ['#bars', '#toolbar', '#bagbar'];   // 底下那一欄（#bottom）裡硬的幾排；「面前」（#msg）另算
  const VARS = ['--fit-stick-b', '--fit-btns-b', '--fit-more-r', '--fit-more-b', '--fit-more-tr', '--fit-msg-w', '--fit-msg-dx', '--fit-row-dx'];
  const CLS = ['fit-stick', 'fit-btns', 'fit-more', 'fit-msg', 'fit-row'];
  const S = { pending: false, sig: '', last: null, botTry: null };

  const viewSize = () => (window.XIEYI_ROT && window.XIEYI_ROT.size ? window.XIEYI_ROT.size() : [window.innerWidth, window.innerHeight]);
  const vr = (el) => { const b = window.XIEYI_ROT && window.XIEYI_ROT.rect ? window.XIEYI_ROT.rect(el) : el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
  const seen = (el) => { if (!el || !el.getClientRects().length) return false; const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden'; };
  const placed = (el) => !!(el && el.dataset && el.dataset.lay && el.style.position === 'fixed');   // 玩家在調整介面挪過位置的
  const grow = (r, m) => [r[0] - m, r[1] - m, r[2] + m, r[3] + m];
  const area = (a, b) => { const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return w > 1 && h > 1 ? w * h : 0; };
  const union = (rs) => rs.reduce((u, b) => (u ? [Math.min(u[0], b[0]), Math.min(u[1], b[1]), Math.max(u[2], b[2]), Math.max(u[3], b[3])] : b.slice()), null);
  const shift = (r, dx, dy) => [r[0] + dx, r[1] + dy, r[2] + dx, r[3] + dy];
  const zoomOf = (e) => { let z = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) z *= parseFloat(getComputedStyle(n).zoom) || 1; return z || 1; };
  const r1 = (v) => Math.round(v * 10) / 10;
  const hardOn = (R, obs) => obs.reduce((s, o) => s + area(grow(R, M), o.r) * (o.w || 1), 0);
  const HEAVY = { '#topright .hudbtns': 3, '#btn-next': 2 };   // 右上那排（觸控時「暫停」是回到設定唯一的路）、「下一步」：蓋到加倍算
  const offOf = (R, W, H) => { const w = R[2] - R[0], h = R[3] - R[1]; const iw = Math.max(0, Math.min(R[2], W - EDGE) - Math.max(R[0], EDGE)), ih = Math.max(0, Math.min(R[3], H - EDGE) - Math.max(R[1], EDGE)); return Math.max(0, w * h - iw * ih); };

  function reset() { for (const c of CLS) HTML.classList.remove(c); for (const v of VARS) HTML.style.removeProperty(v); }
  function ready() { const pad = $('touchpad'); return !!pad && !pad.classList.contains('hidden') && !pad.classList.contains('gazing') && !HTML.classList.contains('layedit') && seen(pad); }
  function zoneOf(W, H) {   // 人周圍 ZONE 格（照 game.js placeBars() 的算法找人在版面上的哪裡）
    const g = window.XIEYI && window.XIEYI.game, R = g && g.renderer, v = R && R.view, p = g && g.player, cv = $('world');
    if (!v || !p || !cv) return [W / 2 - 60, H / 2 - 60, W / 2 + 60, H / 2 + 60];
    const c = vr(cv), k = (c[2] - c[0]) / (R.w || (c[2] - c[0]) || 1), T = v.T * k, px = c[0] + (v.ox + (p.rx + 0.5) * v.T) * k, py = c[1] + (v.oy + (p.ry + 0.5) * v.T) * k;
    return [px - ZONE * T, py - ZONE * T, px + ZONE * T, py + ZONE * T];
  }
  const rowsNow = () => ROWS.map(q => document.querySelector(q)).filter(e => seen(e) && !placed(e)).map(e => ({ k: '#' + e.id, r: vr(e) }));
  function controls() {   // 觸控鈕現在的框：搖桿、四顆鈕（沒挪過的那幾顆）、小鈕（沒挪過的那幾顆，照容器）
    const st = $('tp-stick'), o = {};
    o.stick = seen(st) && !placed(st) ? vr(st) : null;
    const bf = [...document.querySelectorAll('#tp-btns button')].filter(b => seen(b) && !placed(b)); o.btns = bf.length ? union(bf.map(vr)) : null;
    const mf = [...document.querySelectorAll('#tp-more button')].filter(b => seen(b) && !placed(b)); o.more = mf.length ? vr($('tp-more')) : null;
    return o;
  }
  function measure() {
    const [W, H] = viewSize(), m = { W, H, hud: [], fixed: [] };
    for (const sel of HUD) for (const el of document.querySelectorAll(sel)) if (seen(el) && !(el.closest && el.closest('#touchpad'))) m.hud.push({ k: sel, r: vr(el), w: HEAVY[sel] || 1 });
    { let u = null; document.querySelectorAll('#vitals, #vitals *').forEach(el => { if (seen(el)) { const b = vr(el); if (b[2] - b[0] > 1) u = union([u, b].filter(Boolean)); } }); if (u) m.hud.push({ k: '#vitals', r: u }); }
    m.rows = rowsNow();
    for (const sel of ROWS) { const el = document.querySelector(sel); if (seen(el) && placed(el)) m.fixed.push({ k: sel, r: vr(el) }); }
    const msg = $('msg'); m.msg = seen(msg) && !placed(msg) ? { r: vr(msg), z: zoomOf(msg) } : null;
    if (m.msg) {   // 一行多高、最寬多寬（照 MSG_DESIGN 估）、左右內距與框線（折行時字只排得進框裡面那一段）
      const r = m.msg.r, cs = getComputedStyle(msg), pad = (parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth)) * m.msg.z;
      m.msg.cx = (r[0] + r[2]) / 2; m.msg.h1 = r[3] - r[1]; m.msg.pad = pad || 0; m.msg.wm = Math.min(0.9 * W, Math.max(r[2] - r[0], MSG_DESIGN));
    }
    for (const el of document.querySelectorAll('#tp-stick, #tp-btns button, #tp-more button')) if (seen(el) && placed(el)) m.fixed.push({ k: 'placed', r: vr(el) });
    const c = controls(); m.c0 = c;
    m.btnsBox = seen($('tp-btns')) ? vr($('tp-btns')) : null;
    const mf = [...document.querySelectorAll('#tp-more button')].filter(b => seen(b) && !placed(b));
    if (mf.length) { const gs = getComputedStyle($('tp-more')), b0 = vr(mf[0]); m.more = { n: mf.length, b: Math.max(b0[2] - b0[0], b0[3] - b0[1]), g: parseFloat(gs.columnGap) || parseFloat(gs.gap) || 6, rows: (gs.gridTemplateRows || '').split(' ').filter(Boolean).length || 2 }; }
    m.zone = zoneOf(W, H);
    return m;
  }
  // 「面前」那一行在兩旁這幾塊之間站得下多寬：回 { w, dx }（版面上的點；整行 90vw 都站得下回 null）
  function msgFit(m, blocks) {
    if (!m.msg) return null;
    const r = m.msg.r, cx = m.msg.cx, band = [r[1] - 2, r[3] + 2], ivs = [];
    for (const b of blocks) if (b && Math.min(b[3], band[1]) > Math.max(b[1], band[0])) ivs.push([b[0], b[2]]);
    ivs.sort((a, b) => a[0] - b[0]);
    const free = []; let x = EDGE; for (const [a, b] of ivs) { if (a - GAP > x) free.push([x, a - GAP]); x = Math.max(x, b + GAP); } if (m.W - EDGE > x) free.push([x, m.W - EDGE]);
    if (!free.length) return { w: MSG_FLOOR, dx: 0 };
    const [L, R] = free.find(f => f[0] <= cx && cx <= f[1]) || free.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a));
    const full = 0.9 * m.W;
    if (cx - full / 2 >= L && cx + full / 2 <= R) return null;
    const half = Math.min(cx - L, R - cx);
    if (2 * half >= MSG_MIN) return { w: 2 * half, dx: 0 };
    const w = Math.max(MSG_FLOOR, R - L); return { w, dx: (L + R) / 2 - cx };
  }
  function msgRect(m, f) {   // 照一行 wm 點寬估：限寬以後折幾行、往上長到哪裡
    if (!m.msg) return null;
    const wm = m.msg.wm, pd = m.msg.pad, lines = f ? Math.ceil((wm - pd) / Math.max(1, f.w - pd) - 0.02) : 1, w = f ? Math.min(wm, f.w) : wm, cx = m.msg.cx + (f ? f.dx : 0), b = m.msg.r[3];
    return { r: [cx - w / 2, b - lines * m.msg.h1, cx + w / 2, b], lines };
  }
  // 一種排法的分數（越小越好）：L = { stick, btns, more, msg（限寬，null 是不限）, rows（底下那兩排的框）, pref（挪動的偏好分）}
  function score(m, L) {
    const { W, H } = m, hard = m.hud.concat(L.rows || m.rows).concat(m.fixed), ctrls = [L.stick, L.btns, L.more].filter(Boolean);
    let s = L.pref || 0;
    ctrls.forEach((r, i) => {
      s += hardOn(r, hard) * W_HARD;
      for (let j = i + 1; j < ctrls.length; j++) s += area(grow(r, M), ctrls[j]) * W_HARD;
      s += area(r, m.zone) * W_ZONE + offOf(r, W, H) * W_OFF;
    });
    const mr = msgRect(m, L.msg);
    if (mr) {
      s += hardOn(mr.r, m.hud.concat(m.fixed)) * W_HARD;
      for (const r of ctrls) s += area(grow(mr.r, M), r) * W_HARD;
      s += area(mr.r, m.zone) * W_ZONE + offOf(mr.r, W, H) * W_OFF + (mr.lines - 1) * W_LINE + (L.msg ? Math.abs(L.msg.dx) * W_SHIFT : 0);
    }
    return s;
  }
  // 上下挪一塊（搖桿或四顆鈕）：在畫面裡找壓得最少、離原處最近的位置；回挪了幾點（往下為正）
  function slide(r, obs, W, H) {
    const cost = (R) => hardOn(R, obs) * W_HARD + offOf(R, W, H) * W_OFF;
    const c0 = cost(r); if (c0 <= 0) return 0;
    let best = 0, bc = c0;
    const up = r[1] - EDGE, down = H - EDGE - r[3];
    for (let d = 1; d <= Math.max(up, down); d++) for (const dy of [d, -d]) {
      if ((dy > 0 && dy > down) || (dy < 0 && -dy > up)) continue;
      const c = cost(shift(r, 0, dy)) + Math.abs(dy) * W_MOVE;
      if (c < bc - 0.5) { bc = c; best = dy; }
    }
    return best;
  }
  function apply(m, P) {   // P = { stickDy, btnsDy, more: { R, rows } | null, msg, bot }
    reset();
    if (P.stickDy) { HTML.style.setProperty('--fit-stick-b', r1(m.H - m.c0.stick[3] - P.stickDy) + 'px'); HTML.classList.add('fit-stick'); }
    if (P.btnsDy && m.btnsBox) { HTML.style.setProperty('--fit-btns-b', r1(m.H - m.btnsBox[3] - P.btnsDy) + 'px'); HTML.classList.add('fit-btns'); }
    if (P.more && m.more) {
      HTML.style.setProperty('--fit-more-r', r1(m.W - P.more.R[2]) + 'px'); HTML.style.setProperty('--fit-more-b', r1(m.H - P.more.R[3]) + 'px');
      HTML.style.setProperty('--fit-more-tr', 'repeat(' + P.more.rows + ', ' + r1(m.more.b) + 'px)'); HTML.classList.add('fit-more');
    }
    if (P.msg && m.msg) { HTML.style.setProperty('--fit-msg-w', r1(P.msg.w / m.msg.z) + 'px'); HTML.style.setProperty('--fit-msg-dx', r1(P.msg.dx / m.msg.z) + 'px'); HTML.classList.add('fit-msg'); }
    if (P.row) { const rl = document.querySelector('#bottom > .rowline'); if (rl) { HTML.style.setProperty('--fit-row-dx', r1(P.row / zoomOf(rl)) + 'px'); HTML.classList.add('fit-row'); } }
    void HTML.offsetWidth;
  }
  function live(m, P) { const c = controls(); return { stick: c.stick, btns: c.btns, more: c.more, msg: P.msg, rows: rowsNow(), pref: P.pref || 0 }; }

  function run() {
    S.pending = false;
    if (!ready()) return;
    reset(); void HTML.offsetWidth;
    const m = measure(), { W, H } = m, c0 = m.c0;
    const baseL = { stick: c0.stick, btns: c0.btns, more: c0.more, msg: null };
    const base = score(m, baseL);
    // 原本的排法只限寬「面前」（中心不動）也算原本的
    const f0 = msgFit(m, [c0.stick, c0.btns, c0.more].concat(m.fixed.map(o => o.r)));
    const P0 = { msg: f0 && !f0.dx ? f0 : null }, s0 = score(m, Object.assign({}, baseL, { msg: P0.msg }));
    let bestP = P0, bestS = Math.min(base, s0), bestL = null;
    if (s0 > 0.5) {
      // 一、搖桿、四顆鈕：只讓硬的東西（介面、底下那兩排、玩家挪過的鈕）
      const hard = m.hud.concat(m.rows).concat(m.fixed);
      const stickDy = c0.stick ? slide(c0.stick, hard.concat(c0.btns ? [{ r: c0.btns }] : []), W, H) : 0, stickR = c0.stick ? shift(c0.stick, 0, stickDy) : null;
      const btnsDy = c0.btns ? slide(c0.btns, hard.concat(stickR ? [{ r: stickR }] : []), W, H) : 0, btnsR = c0.btns ? shift(c0.btns, 0, btnsDy) : null;
      const movePref = (Math.abs(stickDy) + Math.abs(btnsDy)) * W_MOVE;
      // 二、情境小鈕：候選排法（預設那一種跟著四顆鈕挪）
      const cands = [];
      if (c0.more) cands.push({ R: shift(c0.more, 0, btnsDy), rows: m.more.rows, pref: 0, def: true });
      if (m.more && btnsR) {
        const { n, b, g } = m.more, gap0 = Math.max(GAP, c0.btns[0] - c0.more[2]);
        for (let r = 1; r <= Math.min(5, n); r++) {
          const cols = Math.ceil(n / r), w = cols * b + (cols - 1) * g, h = r * b + (r - 1) * g, rp = Math.abs(r - m.more.rows) * W_ROWS;
          const xr = btnsR[0] - gap0, bots = new Set([btnsR[3]]);
          for (const o of m.rows.concat(m.msg ? [{ r: m.msg.r }] : [])) if (Math.min(o.r[2], xr) > Math.max(o.r[0], xr - w) && o.r[1] - GAP < btnsR[3]) bots.add(o.r[1] - GAP);
          for (const yb of bots) cands.push({ R: [xr - w, yb - h, xr, yb], rows: r, pref: rp + (btnsR[3] - yb) * W_LIFT, kind: 'L' });
          cands.push({ R: [btnsR[2] - w, btnsR[1] - gap0 - h, btnsR[2], btnsR[1] - gap0], rows: r, pref: rp + W_ABOVE, kind: 'A' });
        }
      }
      if (!cands.length) cands.push({ R: null, rows: 0, pref: 0, def: true });
      for (const cd of cands) {
        const f = msgFit(m, [stickR, btnsR, cd.R].concat(m.fixed.map(o => o.r)));
        const reach = cd.R ? Math.max(0, Math.min(cd.R[2], W / 2) - cd.R[0]) * (cd.R[3] - cd.R[1]) * W_REACH : 0;
        const L = { stick: stickR, btns: btnsR, more: cd.R, msg: f, pref: movePref + cd.pref + reach };
        const s = score(m, L);
        if (s < bestS - 0.5) { bestS = s; bestL = L; bestP = { stickDy, btnsDy, more: cd.def && !btnsDy ? null : (cd.R ? { R: cd.R, rows: cd.rows, kind: cd.kind || 'def' } : null), msg: f, pref: L.pref }; }
      }
    }
    apply(m, bestP);
    // 四、挪過還壓到底下那排（具欄、囊）：整排左右平移到搖桿與鈕之間；站不下或沒比較好就不挪
    if (bestL) {
      const rl = document.querySelector('#bottom > .rowline'), L1 = live(m, bestP), s1 = score(m, L1);
      if (rl && seen(rl) && !placed(rl)) {
        const rr = vr(rl), band = [rr[1], rr[3]], ctr = [L1.stick, L1.btns, L1.more].filter(Boolean).filter(b => Math.min(b[3], band[1]) > Math.max(b[1], band[0]) + 1);
        const hit = ctr.some(b => area(grow(rr, M), b));
        if (hit) {
          const cx = (rr[0] + rr[2]) / 2, lefts = ctr.filter(b => (b[0] + b[2]) / 2 < cx), rights = ctr.filter(b => (b[0] + b[2]) / 2 >= cx);
          const Lb = Math.max(EDGE, ...lefts.map(b => b[2] + GAP)), Rb = Math.min(W - EDGE, ...rights.map(b => b[0] - GAP));
          if (rr[2] - rr[0] <= Rb - Lb) {
            const dx = rr[0] < Lb ? Lb - rr[0] : rr[2] > Rb ? Rb - rr[2] : 0;
            if (dx) {
              const P2 = Object.assign({}, bestP, { row: dx }); apply(m, P2); const s2 = score(m, live(m, P2)); S.botTry = { s1: r1(s1), s2: r1(s2), dx: Math.round(dx) };
              if (s2 < s1 - 0.5) bestP = P2; else apply(m, bestP);
            }
          }
        }
      }
      // 排完照實際量到的再算一次：沒比原本好就回到原本的排法
      const sF = score(m, live(m, bestP));
      if (sF >= s0 - 0.5) { bestP = P0; apply(m, bestP); }
    }
    const fin = score(m, live(m, bestP));
    S.last = { W: Math.round(W), H: Math.round(H), base: r1(base), score: r1(fin), stick: bestP.stickDy || 0, btns: bestP.btnsDy || 0, more: bestP.more ? { kind: bestP.more.kind, rows: bestP.more.rows } : null,
      msg: bestP.msg ? { w: Math.round(bestP.msg.w), dx: Math.round(bestP.msg.dx) } : null, row: bestP.row ? Math.round(bestP.row) : 0 };
  }
  function schedule() { if (S.pending) return; S.pending = true; requestAnimationFrame(() => requestAnimationFrame(run)); }
  function sig() {   // 便宜的指紋：變了才重排（TOUCH.tick 每 0.15 息問一次）
    const [W, H] = viewSize(), pad = $('touchpad'), q = (s) => document.querySelectorAll(s).length, vis = (id) => (seen($(id)) ? 1 : 0);
    const lay = [...document.querySelectorAll('[data-lay]')].map(e => (e.id || e.dataset.k || e.className) + (e.style.position === 'fixed' ? '@' + e.style.left + ',' + e.style.top : '') + (e.style.scale || '')).join(',');
    return [Math.round(W), Math.round(H), HTML.classList.contains('rot') ? 1 : 0, (window.EN && window.EN.lang) || '', pad && pad.classList.contains('hidden') ? 0 : 1, pad && pad.classList.contains('gazing') ? 1 : 0,
      HTML.classList.contains('layedit') ? 1 : 0, [...document.querySelectorAll('#tp-more button:not(.off)')].map(b => b.dataset.k).join(','), q('#bagbar .slot'), q('#toolbar .slot'), vis('bars'), vis('bars-top'), vis('debuffs'), vis('hold'), q('#companions > *'),
      EXTRA.map(x => (seen(document.querySelector(x)) ? 1 : 0)).join(''), lay].join('|');
  }
  function check() { const s = sig(); if (s !== S.sig) { S.sig = s; schedule(); } }
  window.addEventListener('resize', schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  const EXTRA = [];
  function hud(sel) { if (sel && HUD.indexOf(sel) < 0) { HUD.push(sel); EXTRA.push(sel); S.sig = ''; } }   // 別的檔（例如第二章）加的介面也要讓開：登記選擇器，露出來、收起來都重排
  window.FIT = { run, schedule, check, reset, hud, get last() { return S.last; }, get botTry() { return S.botTry; } };
})();

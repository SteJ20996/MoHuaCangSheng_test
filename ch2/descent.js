// 第二章（v0.10.0）：順著地維下去／回來的過場（docs/DAILY.md〈一百三十五〉–〈一百四十一〉，使用者看過定了：第一版的漩渦、
// 落到紙上像水滴落水、第一道波浪把紙翻過來、擴完再一圈小餘波、往上浮；「天柱下」「幽都」每次都出現）。
// 由 scripts/mock/descent.html 搬來：漩渦裡的字與紙纖維、墜與浮的速度、人、水花照原樣（樣張的 1920×1080 座標，畫的時候整個縮到內部畫布）；
// 頭尾不用樣張畫的地上與紙背，直接拿遊戲畫面：先在地上（或紙背）的畫面上往地縫推近，換面以後在另一面的遊戲畫面上從縫裡退出來。
// 浪的逐點合成在 960×540 的內部畫布上算（樣張的原尺寸一格要多幾十毫秒），半徑、浪寬照比例縮。時間照樣張的時刻：遊戲從 2.85 息放到 9.3 息。
(function (root) {
  'use strict';
  const FONT = '"LXGW WenKai TC", "BiauKai", "Kaiti TC", "KaiTi", "Noto Serif TC", "Noto Serif CJK TC", serif', W = 1920, H = 1080, CW = 960, CH = 540, K = CW / W;
  let ctx = null, UP = false;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, eIn = (v) => { v = clamp(v); return v * v * v; }, eOut = (v) => { v = clamp(v); return 1 - Math.pow(1 - v, 3); };
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const hash = (x, y, k) => { let h = Math.imul(x * 374761393 + y * 668265263 + k * 2147483647, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return (h ^ (h >>> 16)) >>> 0; };
  const rnd = (x, y, k) => (hash(x, y, k) & 65535) / 65535;
  const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(k)).toString(16).padStart(2, '0')).join(''); };
  // ---------- 字形（照 render.js 的 glyph()：字下墊一層模糊的滲墨）----------
  const atlas = new Map();
  function glyph(ch, color, glow) {
    const key = ch + color + (glow || ''); let c = atlas.get(key); if (c) return c;
    const S = 160; c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    x.font = Math.round(128 * 0.72) + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (glow) { x.fillStyle = glow; x.filter = 'blur(9px)'; x.globalAlpha = 0.9; x.fillText(ch, S / 2, S / 2 + 4); x.fillText(ch, S / 2, S / 2 + 4); x.filter = 'blur(2px)'; x.globalAlpha = 0.6; x.fillText(ch, S / 2, S / 2 + 4); }
    else { x.fillStyle = color; x.filter = 'blur(3px)'; x.globalAlpha = 0.4; x.fillText(ch, S / 2, S / 2 + 4); }
    x.filter = 'none'; x.globalAlpha = 1; x.fillStyle = color; x.fillText(ch, S / 2, S / 2 + 4);
    atlas.set(key, c); return c;
  }
  function draw(ch, color, px, py, size, rot, alpha, glow) {
    if (alpha <= 0.004) return; ctx.save(); ctx.translate(px, py); if (rot) ctx.rotate(rot); ctx.globalAlpha = Math.min(1, alpha);
    const k = size * 1.3 * 160 / 128; ctx.drawImage(glyph(ch, color, glow), -k / 2, -k / 2, k, k); ctx.restore();
  }
  function bloom(px, py, r, col, a) { if (a <= 0) return; const g = ctx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); ctx.restore(); }
  const PARTS = Array.from({ length: 96 }, (_, i) => ({ a: rnd(i, 1, 51) * Math.PI * 2, z0: rnd(i, 2, 51), ch: '土石礫根泥水苔紙墨岩'[Math.floor(rnd(i, 3, 51) * 10)], sp: 0.55 + rnd(i, 4, 51) * 0.35, tilt: (rnd(i, 5, 51) - 0.5) * 0.3 }));
  const PARTS2 = Array.from({ length: 96 }, (_, i) => ({ a: rnd(i, 1, 53) * Math.PI * 2, z0: rnd(i, 2, 53), ch: '岩石礫根苔菌土泥紙墨'[Math.floor(rnd(i, 3, 53) * 10)], sp: 0.55 + rnd(i, 4, 53) * 0.35, tilt: (rnd(i, 5, 53) - 0.5) * 0.3 }));
  const FIB = Array.from({ length: 260 }, (_, i) => ({ a: rnd(i, 1, 52) * Math.PI * 2, z0: rnd(i, 2, 52), len: 0.15 + rnd(i, 3, 52) * 0.5 }));
  // 第五、六版：越墜越快，落到紙上那一下像水滴落水，一下子頓住；第一道波浪擴出去、紙翻過來；之後慢慢轉成往上浮
  const T0 = 3.55, HIT = 5.05, RING = [5.05, 7.05], AFTER = [6.4, 8.1];   // 第一道波浪兩息擴完；餘波在第一道擴到八成時從落點再起
  const speed = (t) => t < 4.9 ? lerp(0.45, 1.7, eIn(seg(t, T0, 4.9))) : t < HIT ? lerp(1.7, 0.5, eOut(seg(t, 4.9, HIT))) : t < 5.6 ? lerp(0.5, 0, eOut(seg(t, HIT, 5.6)))
    : t < 6.5 ? -0.45 * eIn(seg(t, 5.6, 6.5)) : t < 6.9 ? -lerp(0.45, 1.0, ease(seg(t, 6.5, 6.9))) : -lerp(1.0, 0.2, eOut(seg(t, 6.9, 8.0)));
  let FALL_B = false, FLOAT_B = true;   // 墜的時候在哪一面、浮的時候在哪一面（下去：正面墜、背面浮；回來反過來）
  const TRAVEL = (() => { const a = [0], dt = 1 / 240; for (let k = 1; k <= 13 * 240; k++) a.push(a[k - 1] + speed(T0 + k * dt) * dt); return a; })();
  const travel = (t) => TRAVEL[Math.max(0, Math.min(TRAVEL.length - 1, Math.round((t - T0) * 240)))];
  const frac = (v) => ((v % 1) + 1) % 1;
  function tunnelFace(t, back) {   // 畫紙裡的一面：back = false 是往下墜的那一面（米色、墨字），true 是翻過來的紙背（黑、白字）
    const CX = W / 2, CY = H / 2, tt = travel(t) * 0.9, sp = Math.abs(speed(t));
    const deep = back === FALL_B ? ease(seg(t, 3.6, 5.3)) : 0.2 * (1 - ease(seg(t, HIT + 0.3, 7.6)));   // 墜的那一面：深處另一面越來越大；浮的那一面：另一面越浮越遠
    if (!back) {
      const outer = mix('#d6cdbb', '#a79d8b', deep);   // 正面：深處是紙背的黑
      const g = ctx.createRadialGradient(CX, CY, 0, CX, CY, 1100); g.addColorStop(0, '#120f0d'); g.addColorStop(lerp(0.04, 0.42, deep), '#2a2420'); g.addColorStop(Math.min(0.95, lerp(0.16, 0.7, deep)), outer); g.addColorStop(1, outer);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else {
      const g = ctx.createRadialGradient(CX, CY, 0, CX, CY, 1100); g.addColorStop(0, '#f3ecda'); g.addColorStop(lerp(0.03, 0.4, deep), '#6b6152'); g.addColorStop(Math.min(0.95, lerp(0.14, 0.68, deep)), '#0c0b0a'); g.addColorStop(1, '#0c0b0a');   // 紙背：深處是正面的光
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    ctx.save(); ctx.translate(CX, CY);
    for (const f of FIB) { const z = 1 - frac(f.z0 + tt * 0.7), r0 = 40 / Math.max(0.04, z), r1 = 40 / Math.max(0.04, z - f.len * 0.25 * (0.4 + sp)); ctx.globalAlpha = clamp((1 - z) * 1.4) * (back ? 0.32 : 0.45); ctx.strokeStyle = back ? '#3a342c' : '#8d8372'; ctx.lineWidth = 1 + (1 - z) * 2; ctx.beginPath(); ctx.moveTo(Math.cos(f.a) * r0, Math.sin(f.a) * r0); ctx.lineTo(Math.cos(f.a) * r1, Math.sin(f.a) * r1); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // 乾坤：墜的那一面乾在上、坤在下；翻過來坤在上、乾在下
    for (const [ch, y] of back ? [['坤', -330], ['乾', 330]] : [['乾', -330], ['坤', 330]]) { ctx.save(); ctx.globalAlpha = back ? 0.13 : 0.17; ctx.translate(0, y); const k = 300 * 1.3 * 160 / 128; ctx.drawImage(glyph(ch, back ? '#e8dcc4' : '#2a2420'), -k / 2, -k / 2, k, k); ctx.restore(); }
    const list = (back ? PARTS2 : PARTS).map(p => ({ p, z: 1 - frac(p.z0 + tt * p.sp) })).sort((a, b) => b.z - a.z);
    const ink = back ? '#e8dcc4' : '#2a2420', halo = back ? '#8d7a5a' : null;
    // 字照第一版：順著漩渦斜著、擠在中心一圈（使用者挑的樣子）
    for (const { p, z } of list) { const r = 70 / Math.max(0.05, z), s = 34 / Math.max(0.12, z), a = clamp((1 - z) * 2.2) * clamp(z * 6) * clamp((r - 46) / 50); if (r > 1500 || a <= 0) continue;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(Math.cos(p.a) * r, Math.sin(p.a) * r); ctx.rotate(p.a + Math.PI / 2 + p.tilt * 0.3); const k = s * 1.3 * 160 / 128; ctx.drawImage(glyph(p.ch, ink, halo), -k / 2, -k / 2, k, k); ctx.restore(); }
    // 地維：墜的時候從頭頂（地上那邊）垂下來；翻過來以後拖在你腳下，是回去的路
    ctx.globalAlpha = 1; ctx.strokeStyle = back ? '#bfa98a' : '#7a5a35'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
    if (back) { ctx.moveTo(0, 34); ctx.lineTo(0, H); } else { ctx.moveTo(0, -H); ctx.lineTo(0, -30); } ctx.stroke();
    ctx.restore();
  }
  function drawPlayerT(t, back) {   // 紙裡的人：正面是墨字、紙背是白字帶暈；下去時火在落水那一下換淡金，回來時一直是淡金；落水一沉再彈回，浮的時候往上浮向你（大一點）
    const CX = W / 2, CY = H / 2, gold = UP ? 1 : ease(seg(t, HIT, HIT + 0.3)), flame = mix('#f6b84e', '#fff1bf', gold), halo = mix('#f0a848', '#f2d98a', gold), up = t >= HIT;
    const rot = up ? 0.06 * Math.sin(Math.PI * seg(t, 6.6, 7.3)) : 0, sc = (up ? lerp(1, 1.4, ease(seg(t, 6.7, 7.9))) : 1) * (1 - 0.22 * Math.exp(-Math.pow((t - HIT - 0.05) / 0.08, 2)));
    bloom(CX + 30 * Math.sin(rot), CY - 30 * Math.cos(rot) * sc, 60 * sc, halo, back ? 0.55 : 0.4);
    ctx.save(); ctx.translate(CX, CY + 8); ctx.rotate(rot); ctx.scale(sc, sc);
    if (!back) draw('人', '#2a2420', 0, 0, 52, 0, 1); else draw('人', '#ffffff', 0, 0, 52, 0, 1, halo);
    ctx.fillStyle = flame; ctx.beginPath(); ctx.ellipse(0, -30, 4, 8, 0, 0, 7); ctx.fill(); ctx.restore();
  }

  // ---------- 水面的波浪（照樣張的 wave／rippleComposite，換到內部畫布的像素座標） ----------
  const fa = document.createElement('canvas'), fb = document.createElement('canvas'); fa.width = fb.width = CW; fa.height = fb.height = CH;
  const faC = fa.getContext('2d', { willReadFrequently: true }), fbC = fb.getContext('2d', { willReadFrequently: true });
  const faceTo = (c2, t, back) => { const keep = ctx; ctx = c2; ctx.setTransform(K, 0, 0, K, 0, 0); tunnelFace(t, back); ctx = keep; };
  const easeR = (u) => 1 - Math.pow(1 - clamp(u), 1.5);
  const ringR = (t) => 1750 * easeR(seg(t, RING[0], RING[1])), afterR = (t) => 1000 * easeR(seg(t, AFTER[0], AFTER[1]));
  const LX = -0.45, LY = -0.89;
  const W1 = { sig: 36, bin: 320, bout: 90, trail: 0.6, lam: 26, dec: 190 }, W2 = { sig: 26, bin: 200, bout: 60, trail: 0.45, lam: 22, dec: 140 };
  const sc = (w) => ({ sig: w.sig * K, bin: w.bin * K, bout: w.bout * K, trail: w.trail, lam: w.lam * K, dec: w.dec * K }), W1K = sc(W1), W2K = sc(W2);
  function wave(o, inD, outD, R, amp, w, flip) {
    const cx = CW / 2, cy = CH / 2, rin = Math.max(0, R - w.bin), rout = R + w.bout, s2 = 2 * w.sig * w.sig;
    for (let y = 0; y < CH; y++) {
      const dy = y - cy, dy2 = dy * dy; if (rout * rout <= dy2) continue;
      const hxo = Math.sqrt(rout * rout - dy2), xo0 = Math.max(0, Math.floor(cx - hxo)), xo1 = Math.min(CW, Math.ceil(cx + hxo));
      let xi0 = CW, xi1 = 0; if (rin * rin > dy2) { const hx = Math.sqrt(rin * rin - dy2); xi0 = Math.ceil(cx - hx); xi1 = Math.floor(cx + hx); }
      for (let x = xo0; x < xo1; x++) {
        if (x >= xi0 && x < xi1) { x = xi1 - 1; continue; }
        const dx = x - cx, r = Math.sqrt(dx * dx + dy2), d = r - R; if (d > w.bout || d < -w.bin) continue;
        const g = Math.exp(-(d * d) / s2), e = d < 0 ? Math.exp(d / w.dec) : 0, ph = -d / w.lam;
        const slope = -d / (w.sig * w.sig) * g + (d < 0 ? w.trail * (-(1 / w.lam) * Math.cos(ph) * e + Math.sin(ph) * e / w.dec) : 0);
        const ux = r ? dx / r : 0, uy = r ? dy / r : 0, off = -slope * amp * w.sig, sx = Math.max(0, Math.min(CW - 1, Math.round(x + ux * off))), sy = Math.max(0, Math.min(CH - 1, Math.round(y + uy * off)));
        const src = flip && d >= 0 ? outD : inD, i = (sy * CW + sx) * 4, j = (y * CW + x) * 4, lit = slope * w.sig * (ux * LX + uy * LY), shade = 1 + 0.8 * lit, spec = lit > 0.25 ? (lit - 0.25) * 70 : 0;
        o[j] = Math.min(255, src[i] * shade + spec); o[j + 1] = Math.min(255, src[i + 1] * shade + spec * 0.95); o[j + 2] = Math.min(255, src[i + 2] * shade + spec * 0.85); o[j + 3] = 255;
      }
    }
  }
  const firstOn = (t) => t >= HIT && ringR(t) - W1.bin < 1110, afterOn = (t) => t >= AFTER[0] && t <= AFTER[1];
  function rippleComposite(t) {
    const R1 = ringR(t) * K, k1 = seg(t, RING[0], RING[1]), first = firstOn(t), cx = CW / 2, cy = CH / 2;
    faceTo(faC, t, FLOAT_B); const inD = faC.getImageData(0, 0, CW, CH).data, out = ctx.createImageData(CW, CH), o = out.data;
    if (first) {
      faceTo(fbC, t, FALL_B); const outD = fbC.getImageData(0, 0, CW, CH).data; o.set(outD);
      const rin = Math.max(0, R1 - W1K.bin); for (let y = 0; y < CH; y++) { const dy = y - cy; if (rin * rin <= dy * dy) continue; const hx = Math.sqrt(rin * rin - dy * dy), x0 = Math.max(0, Math.ceil(cx - hx)), x1 = Math.min(CW, Math.floor(cx + hx)); if (x1 > x0) o.set(inD.subarray((y * CW + x0) * 4, (y * CW + x1) * 4), (y * CW + x0) * 4); }
      wave(o, inD, outD, R1, 30 * K * (1 - 0.55 * k1), W1K, true);
    } else o.set(inD);
    if (afterOn(t)) { const k2 = seg(t, AFTER[0], AFTER[1]); wave(o, inD, inD, afterR(t) * K, 13 * K * (1 - k2), W2K, false); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(out, 0, 0);
    if (first) { const inner = FLOAT_B ? '#121010' : '#fbf6ea', outer = FLOAT_B ? '#fbf6ea' : '#121010'; ctx.save(); ctx.globalAlpha = 0.75 * (1 - 0.5 * k1); ctx.lineWidth = 1.5; ctx.strokeStyle = outer; ctx.beginPath(); ctx.arc(cx, cy, R1 + 1, 0, 7); ctx.stroke(); ctx.strokeStyle = inner; ctx.beginPath(); ctx.arc(cx, cy, Math.max(0.1, R1 - 1.5), 0, 7); ctx.stroke(); ctx.restore(); }
  }
  const SPLASH = Array.from({ length: 30 }, (_, i) => ({ a: rnd(i, 1, 58) * Math.PI * 2, v: 260 + rnd(i, 2, 58) * 520, s: 2 + rnd(i, 3, 58) * 4, up: 0.6 + rnd(i, 4, 58) * 0.8 }));
  function splash(t) {   // 落水濺起的一圈水花（往外飛、往上拋再落下、淡去）
    const u = t - HIT; if (u < 0 || u > 0.75) return;
    for (const p of SPLASH) { const r = p.v * u, lift = Math.max(0, p.up * 160 * u - 420 * u * u), x = W / 2 + Math.cos(p.a) * r, y = H / 2 + Math.sin(p.a) * r * 0.85 - lift; ctx.globalAlpha = (1 - u / 0.75) * 0.9; ctx.fillStyle = p.s > 4 ? (UP ? '#2a2420' : '#f2d98a') : (UP ? '#6b6152' : '#fbf6ea'); ctx.beginPath(); ctx.arc(x, y, p.s * (1 - u * 0.6), 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  function drawTunnel(t) {
    ctx.setTransform(K, 0, 0, K, 0, 0);
    if (t < HIT) { tunnelFace(t, FALL_B); drawPlayerT(t, FALL_B); }
    else if (firstOn(t) || afterOn(t)) { rippleComposite(t); ctx.setTransform(K, 0, 0, K, 0, 0); drawPlayerT(t, FLOAT_B); }
    else { tunnelFace(t, FLOAT_B); drawPlayerT(t, FLOAT_B); }
    splash(t);
    const burst = Math.exp(-Math.pow((t - HIT - 0.04) / 0.16, 2)); if (burst > 0.01) bloom(W / 2, H / 2 - 10, 50 + 320 * burst, UP ? '#fbf6ea' : '#f2d98a', 0.65 * burst);   // 落水那一閃（下去時燈帽在這一下換淡金）
  }

  // ---------- 放：疊在遊戲上的一張畫布；頭尾拿遊戲畫面推近、退出 ----------
  const START = 2.85, SWAP = 7.65, END = 10.1, PUSH = [2.85, 3.75], PULL = [7.65, 9.7];   // END 是樣張打出地名的那一刻（聲音的鑼／磬在這一下），遊戲在這裡交回、打出「幽都」「天柱下」
  const IC = document.createElement('canvas'); IC.width = CW; IC.height = CH; const icx = IC.getContext('2d');
  let S = null;
  function crackScreen(g) {   // 地縫正中在畫面上的位置（CSS 點）
    const R = g.renderer, c = g.ch2 && g.ch2.crack(), p = g.player; if (!R || !c) { const [W, H] = window.XIEYI_ROT ? XIEYI_ROT.size() : [innerWidth, innerHeight]; return [W / 2, H / 2]; }
    const T = R.tile, cx = R.camInit ? R.camX : p.rx + 0.5, cy = R.camInit ? R.camY : p.ry + 0.5;   // 剛換面、鏡頭還沒對上人時照人算（下一幀就跳過去）
    return [R.w / 2 + (c[0] + 1.5 - cx) * T, (R.cy0 ? R.cy0() : R.h / 2) + (c[1] + 0.9 - cy) * T];   // v0.10.6 手機矮畫面的中心往上挪（Renderer.cy0()，v0.9.132）
  }
  function live(dc, g, z, fx, fy, tx, ty, a) {   // 遊戲畫面照 z 倍放大、(fx, fy) 那一點畫在 (tx, ty)
    const wc = document.getElementById('world'), R = g.renderer; if (!wc || !R || a <= 0) return;
    const D = devicePixelRatio || 1, k = z * D;   // 遊戲畫面的一點（CSS）在這裡是 z 點
    dc.save(); dc.globalAlpha = a; dc.setTransform(1, 0, 0, 1, 0, 0); dc.imageSmoothingEnabled = true;
    dc.drawImage(wc, tx * D - fx * k, ty * D - fy * k, R.w * k, R.h * k); dc.restore();
  }
  function frame(now) {
    if (!S) return;
    const g = S.g, el = (now - S.t0) / 1000, t = START + el, dc = S.dc, D = devicePixelRatio || 1, [vw, vh] = window.XIEYI_ROT ? XIEYI_ROT.size() : [innerWidth, innerHeight];   // v0.10.5 手機直拿轉成橫向時寬高對調
    if (S.cv.width !== Math.round(vw * D) || S.cv.height !== Math.round(vh * D)) { S.cv.width = Math.round(vw * D); S.cv.height = Math.round(vh * D); }
    dc.setTransform(1, 0, 0, 1, 0, 0); dc.fillStyle = '#000'; dc.fillRect(0, 0, S.cv.width, S.cv.height);
    if (t >= SWAP && !S.swapped) { S.swapped = true; try { S.swap(); } catch (e) { console.error(e); } }
    let tun = 0;
    if (t < 3.75) {   // 往地縫推近：地縫那一點移到畫面正中、越推越近，縫裡越來越黑
      const e = ease(seg(t, PUSH[0], PUSH[1])), z = 1 + 8 * eIn(seg(t, PUSH[0], PUSH[1])), [fx, fy] = S.from;
      live(dc, g, z, fx, fy, lerp(fx, vw / 2, e), lerp(fy, vh / 2, e), 1);
      const gr = dc.createRadialGradient(vw * D / 2, vh * D / 2, 0, vw * D / 2, vh * D / 2, Math.max(vw, vh) * D * 0.6); gr.addColorStop(0, 'rgba(0,0,0,' + (0.85 * e) + ')'); gr.addColorStop(1, 'rgba(0,0,0,' + (0.3 * e) + ')'); dc.fillStyle = gr; dc.fillRect(0, 0, S.cv.width, S.cv.height);
      tun = ease(seg(t, 3.55, 3.75));
    } else if (t < SWAP) tun = 1;
    else tun = 1 - ease(seg(t, SWAP, SWAP + 0.35));
    if (t >= SWAP) {   // 從另一面的縫裡退出來
      const e = eOut(seg(t, PULL[0], PULL[1])), z = 1 + 4 * (1 - e), [fx, fy] = crackScreen(g);
      live(dc, g, z, fx, fy, lerp(vw / 2, fx, e), lerp(vh / 2, fy, e), 1);
    }
    if (tun > 0.003) {   // 紙裡：照樣張畫在內部畫布，蓋滿畫面（照 16:9 裁）
      ctx = icx; ctx.setTransform(1, 0, 0, 1, 0, 0); drawTunnel(Math.max(3.55, Math.min(t, SWAP + 0.4)));
      const s = Math.max(vw * D / CW, vh * D / CH), w = CW * s, h = CH * s; dc.save(); dc.globalAlpha = tun; dc.imageSmoothingEnabled = true; dc.drawImage(IC, (vw * D - w) / 2, (vh * D - h) / 2, w, h); dc.restore();
    }
    if (t >= END) { stop(false); return; }
    requestAnimationFrame(frame);
  }
  function stop(skip) {
    if (!S) return; const s = S; S = null;
    if (!s.swapped) { s.swapped = true; try { s.swap(); } catch (e) { console.error(e); } }
    if (s.src && skip) { try { s.gain.gain.setTargetAtTime(0, s.src.context.currentTime, 0.15); s.src.stop(s.src.context.currentTime + 0.8); } catch (e) { /* 已停 */ } }
    s.cv.remove(); window.removeEventListener('keydown', s.key, true); document.body.classList.remove('ch2cut');
    s.g.paused = s.wasPaused; s.g.keys.clear(); if (s.done) s.done();
  }
  function play(g, dir, swap, done) {
    if (S) return false;
    UP = dir === 'up'; FALL_B = UP; FLOAT_B = !UP;
    const cv = document.createElement('canvas'); cv.id = 'ch2cut'; cv.style.cssText = 'position:fixed;left:0;top:0;width:calc(100 * var(--vw, 1vw));height:calc(100 * var(--vh, 1vh));z-index:9000;background:#000';   // v0.10.5：照轉過去的寬高
    document.body.appendChild(cv); document.body.classList.add('ch2cut');
    S = { g, cv, dc: cv.getContext('2d'), t0: performance.now(), swap, done, swapped: false, from: crackScreen(g), wasPaused: !!g.paused };
    g.paused = true; g.keys.clear(); if (g.stopWalk) g.stopWalk();
    S.key = (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); if (!ev.repeat && (ev.code === 'Escape' || ev.code === 'Enter' || ev.code === 'Space')) stop(true); };   // 過場裡別的鍵都不給遊戲
    window.addEventListener('keydown', S.key, true);
    const SFX = root.SFX, A = root.CH2_AUDIO, me = S;
    if (SFX && SFX.ctx && !SFX.muted && A) A.get(UP).then((buf) => { if (S !== me) return; const c = SFX.ctx, src = c.createBufferSource(), gn = c.createGain(); src.buffer = buf; gn.gain.value = 1.4; src.connect(gn).connect(SFX.out || c.destination); src.start(0, START + (performance.now() - me.t0) / 1000); me.src = src; me.gain = gn; }).catch(() => {});
    requestAnimationFrame(frame);
    return true;
  }
  root.CH2_CUT = { play, stop: () => stop(true), get on() { return !!S; }, START, SWAP, END };
})(window);

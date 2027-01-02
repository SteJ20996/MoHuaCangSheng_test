// 墨圈（2027-01-01 使用者在四種按鈕畫法裡選「丁」）：一筆畫成的圓。全部是算出來的向量外框，不用濾鏡（手機上濾鏡每次重畫都慢），
// 開頁時寫進 :root 的 --ir-*，樣式在 style.css 最後「墨圈」那一段。起筆重、行筆勻、收筆飛白；每顆的種子不同，不會一模一樣
(() => {
  'use strict';
  const html = document.documentElement, TAU = Math.PI * 2;
  const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const f1 = (v) => v.toFixed(1);
  const uri = (w, h, body) => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' + body + '</svg>') + '")';
  // 平滑的起伏：n 個隨機值之間內插
  const wave = (R, n) => { const v = [...Array(n + 1)].map(() => R() * 2 - 1); return (t) => { const x = Math.max(0, Math.min(0.9999, t)) * n, i = Math.floor(x), k = x - i, s = k * k * (3 - 2 * k); return v[i] * (1 - s) + v[i + 1] * s; }; };
  // 一筆圈：W 是寬（高固定 100），pen 是筆寬，fill 是圈裡的紙
  function ring(seed, col, pen, o = {}) {
    const W = o.W || 100, R = rnd(seed * 7919 + 17), st = o.st !== undefined ? o.st : R() * TAU, sw = o.sweep || TAU * 0.965, m = pen * 0.62 + 2, rx = W / 2 - m, ry = 50 - m, N = 132, a1 = wave(R, 26), a2 = wave(R, 26), b1 = wave(R, 70), b2 = wave(R, 70), wob = wave(R, 5);
    const at = (t, off) => { const a = st + t * sw, k = 1 + wob(t) * 0.012; return f1(W / 2 + (rx * k + off) * Math.cos(a)) + ' ' + f1(50 + (ry * k + off) * Math.sin(a)); };
    const wd = (t) => pen * (t < 0.05 ? 0.62 + 7.6 * t : t < 0.5 ? 1 - 0.16 * (t - 0.05) / 0.45 : 0.84 - 0.56 * Math.pow((t - 0.5) / 0.5, 1.5));
    const out = [], inn = []; let body = '';
    for (let i = 0; i <= N; i++) { const t = i / N, q = wd(t), e = pen * (0.05 + 0.05 * t); out.push(at(t, q * 0.5 + a1(t) * e + b1(t) * e * 0.7)); inn.unshift(at(t, -q * 0.5 + a2(t) * e + b2(t) * e * 0.7)); }
    if (o.fill) { let d = ''; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; d += (i ? 'L' : 'M') + f1(W / 2 + (rx + pen * 0.1) * Math.cos(a)) + ' ' + f1(50 + (ry + pen * 0.1) * Math.sin(a)); } body += '<path d="' + d + 'Z" fill="' + o.fill + '"/>'; }
    body += '<path d="M' + out.concat(inn).join('L') + 'Z" fill="' + col + '"/>';
    // 飛白：收筆那一段，幾根散開的筆毛
    for (let j = 0; j < 5; j++) { const off = (j / 4 - 0.5) * pen * 0.95, t0 = 0.66 + R() * 0.1, t1 = 0.93 + R() * 0.09; let d = ''; for (let i = 0; i <= 16; i++) d += (i ? 'L' : 'M') + at(t0 + (t1 - t0) * i / 16, off); body += '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + f1(pen * 0.1) + '" stroke-linecap="round" stroke-dasharray="' + f1(9 + R() * 14) + ' ' + f1(0.8 + R() * 3) + '"/>'; }
    return uri(W, 100, body);
  }
  // 一團墨（按著的鈕、手上那把、搖桿的頭）
  function dab(seed, col, o = {}) { const R = rnd(seed * 104729 + 3), W = o.W || 100, H = o.H || 100, r = o.r || 3, a1 = wave(R, 9), b1 = wave(R, 40), N = 72; let d = ''; const a0 = a1(0), b0 = b1(0); for (let i = 0; i < N; i++) { const t = i / N, a = t * TAU, k = t > 0.9 ? (t - 0.9) / 0.1 : 0, q = (a1(t) * (1 - k) + a0 * k) * r + (b1(t) * (1 - k) + b0 * k) * r * 0.35, c = Math.cos(a), s = Math.sin(a), p = o.sq ? Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), -0.2) : 1; d += (i ? 'L' : 'M') + f1(W / 2 + (W / 2 - 1.6 * r + q) * c * p) + ' ' + f1(H / 2 + (H / 2 - 1.6 * r + q) * s * p); } return uri(W, H, '<path d="' + d + 'Z" fill="' + col + '"/>'); }
  // 一顆墨珠（溫的刻度上走的那顆）：一點墨落在紙上自己收圓的樣子——不是正圓、邊緣微微不齊，濃淡不勻（邊上積墨、中間透一點），亮處是一抹不是一個點；外面一圈紙色讓它從刻度上浮出來
  function pearl(seed, e = 1) {
    const R = rnd(seed * 613 + 7), p2 = R() * TAU, p3 = R() * TAU, p5 = R() * TAU, b = wave(R, 30), b0 = b(0), N = 72;
    const out = (k, cx, cy, ph, q) => { let d = ''; for (let i = 0; i < N; i++) { const t = i / N, g = t * TAU, r = k * (1 + e * (0.05 * Math.cos(2 * g + p2 + ph) + 0.032 * Math.cos(3 * g + p3 + ph) + 0.014 * Math.cos(5 * g + p5) + (b(t) * (1 - t) + b0 * t) * 0.014 * q)); d += (i ? 'L' : 'M') + f1(cx + r * Math.cos(g)) + ' ' + f1(cy + r * Math.sin(g)); } return d + 'Z'; };
    const d = out(38, 50, 50, 0, 1);
    return uri(100, 100, '<defs><radialGradient id="g" cx=".43" cy=".4" r=".62"><stop offset="0" stop-color="#5d5448"/><stop offset=".42" stop-color="#37302a"/><stop offset=".78" stop-color="#191511"/><stop offset="1" stop-color="#0d0b09"/></radialGradient></defs><path d="' + d + '" fill="#fbf6ea" stroke="#fbf6ea" stroke-width="13" stroke-linejoin="round"/><path d="' + d + '" fill="url(#g)"/>'
      + '<path d="' + out(13, 60, 63, 1.7, 2) + '" fill="#6b6152" opacity=".17"/><path d="' + out(9, 37, 62, 3.1, 2) + '" fill="#0b0907" opacity=".22"/>'
      + '<path d="M30 46C31 35 39 28 50 27C43 31 37 37 35 47C33 50 30 50 30 46Z" fill="#efe6d2" opacity=".72"/>');
  }
  // 耐久環：一圈筆畫包著整格（圓角的長方，從正上方順時針），名字與數字都在裡面
  function frame(seed, W, H, pen, rad) {
    const R = rnd(seed * 211 + 9), a = wave(R, 22), b = wave(R, 22), w = W / 2 - pen / 2 - 0.4, h = H / 2 - pen / 2 - 0.4, pts = [], seg = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, Math.sign(y1 - y0), -Math.sign(x1 - x0)]); }, arc = (cx, cy, s) => { for (let i = 0; i < 6; i++) { const g = s + Math.PI / 2 * i / 6; pts.push([cx + rad * Math.cos(g), cy + rad * Math.sin(g), Math.cos(g), Math.sin(g)]); } };
    seg(0, -h, w - rad, -h, 8); arc(w - rad, -h + rad, -Math.PI / 2); seg(w, -h + rad, w, h - rad, 14); arc(w - rad, h - rad, 0); seg(w - rad, h, -w + rad, h, 14); arc(-w + rad, h - rad, Math.PI / 2); seg(-w, h - rad, -w, -h + rad, 14); arc(-w + rad, -h + rad, Math.PI); seg(-w + rad, -h, 0, -h, 8); pts.push([0, -h, 0, -1]);
    const o = [], n = []; pts.forEach(([x, y, nx, ny], i) => { const t = i / (pts.length - 1), q = pen * 0.5 * (t < 0.04 ? 0.7 + 7.5 * t : 1 - 0.34 * Math.pow(t, 2)); o.push((W / 2 + x + nx * (q + a(t) * 0.22)).toFixed(2) + ' ' + (H / 2 + y + ny * (q + a(t) * 0.22)).toFixed(2)); n.unshift((W / 2 + x - nx * (q + b(t) * 0.3)).toFixed(2) + ' ' + (H / 2 + y - ny * (q + b(t) * 0.3)).toFixed(2)); });
    return uri(W, H, '<path d="M' + o.concat(n).join('L') + 'Z"/>');
  }
  // 一橫：紙籤的下緣
  function line(seed, col, H = 10) { const R = rnd(seed * 31 + 5), a = wave(R, 7), b = wave(R, 40), N = 80, up = [], dn = []; for (let i = 0; i <= N; i++) { const t = i / N, x = f1(t * 400), w = (t < 0.03 ? 0.5 + 16 * t : 1 - 0.55 * Math.pow(t, 2.2)) * H * 0.22, y = H / 2 + a(t) * H * 0.07; up.push(x + ' ' + (y - w + b(t) * H * 0.018).toFixed(2)); dn.unshift(x + ' ' + (y + w + b(1 - t) * H * 0.03).toFixed(2)); } return uri(400, H, '<path d="M' + up.concat(dn).join('L') + 'Z" fill="' + col + '"/>'); }
  // 魂環：三段各自一筆（缺口在正北、四點鐘、八點鐘，照 v0.8.22 定的）
  function arcs(seed) { let body = ''; const R = rnd(seed * 77 + 1); for (let k = 0; k < 3; k++) { const s = (-90 + k * 120 + 5.5) / 360 * TAU, e = (-90 + (k + 1) * 120 - 5.5) / 360 * TAU, a = wave(R, 12), b = wave(R, 12), o = [], n = []; for (let i = 0; i <= 48; i++) { const t = i / 48, g = s + (e - s) * t, w = 1.35 * (t < 0.1 ? 0.5 + 5 * t : 1 - 0.5 * Math.pow(t, 3)), r = 48.2; o.push(f1(50 + (r + w + a(t) * 0.2) * Math.cos(g)) + ' ' + f1(50 + (r + w + a(t) * 0.2) * Math.sin(g))); n.unshift(f1(50 + (r - w + b(t) * 0.2) * Math.cos(g)) + ' ' + f1(50 + (r - w + b(t) * 0.2) * Math.sin(g))); } body += '<path d="M' + o.concat(n).join('L') + 'Z"/>'; } return uri(100, 100, body); }
  const INK = '#1c1a17', INK2 = '#4a4238', RED = '#a8321f', PAPER = '#faf4e6', V = {};
  for (const i of [1, 2, 3, 4]) { V['b' + i] = ring(i * 3 + 1, INK, 10, { fill: PAPER }); V['s' + i] = ring(i * 5 + 2, INK2, 8.5, { fill: PAPER }); V['w' + i] = ring(i * 11 + 4, INK, 8, { W: 150, fill: PAPER }); }
  V.red = ring(5, RED, 12, { fill: PAPER }); V.stick = ring(8, INK, 6, { fill: 'rgba(250,244,230,.5)' }); V.sel = ring(6, RED, 7.5); V.selw = ring(9, RED, 7, { W: 190 });
  V.pearl = pearl(3, .62); V.on = dab(4, RED); V.onw = dab(6, RED, { W: 150 }); V.knob = dab(9, RED); V.tag = dab(12, '#2a2621', { sq: 1, r: 4 }); V.tagw = dab(14, '#2a2621', { sq: 1, r: 3.4, W: 170 });
  V.map = ring(13, '#000', 5.6, { st: -Math.PI / 2, sweep: TAU * 0.99 }); V.dur = frame(21, 47, 58, 3.4, 7); V.plate = dab(23, RED, { sq: 1, r: 1.6, W: 82, H: 104 }); V.soul = arcs(3); V.line = line(2, INK);
  V.boss = ring(67, '#000', 9, { st: -Math.PI / 2, sweep: TAU * 0.995 }); V.bossd = dab(71, PAPER, { r: 1.4 });   // 大魔王的血環（遮罩）與環裡那張紙
  for (const i of [1, 2, 3, 4, 5]) V['vt' + i] = ring(40 + i * 4, '#000', 10.5, { st: -Math.PI / 2, sweep: TAU * 0.995 });   // 電腦左上五個圈（只拿來當遮罩，顏色照五維）：從正上方起筆，剩多少畫多少
  // 珠：線、還沒挑戰的淡圈、拿著經的朱圈、朱與墨的實心珠
  V.string = uri(200, 36, '<g fill="none" stroke-linecap="round"><path d="M4 27 Q100 -1 196 27" stroke="#f6efdf" stroke-width="4.5"/><path d="M4 27 Q100 -1 196 27" stroke="#4a4238" stroke-width="1.5"/><path d="M4 27 l-2 7 M4 27 l1.6 7.4 M196 27 l2 7 M196 27 l-1.6 7.4" stroke="#a8321f" stroke-width="1.5"/></g>');
  V.bd0 = ring(31, '#b3a98f', 6, { fill: PAPER }); V.bd1 = ring(33, RED, 11, { fill: PAPER }); V.bdr = dab(35, RED, { r: 2 }); V.bdk = dab(37, INK, { r: 2 }); V.lined = line(7, RED);
  for (const k in V) html.style.setProperty('--ir-' + k, V[k]);
  html.classList.add('ir');
})();

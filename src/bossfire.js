// 血條上的火（2027-01-01 使用者：「打到半血之後血條冒小火，20%一下冒火」）：大魔王剩一半以下冒小火、兩成以下燒起來。
// 一根一根有尖的火苗，照舊畫裡的火焰紋：朱砂在外、赭橘在中、藤黃在芯，三層疊出來；高低與擺動是慢慢變的，不閃。只在燒的時候才畫，遊戲停著時也停
(() => {
  'use strict';
  const S = { cv: null, g: null, L: [], E: [], k: 0, want: 0, frac: 1, show: 1, t: 0, last: 0, raf: 0, seed: 1 }, TAU = Math.PI * 2;
  const rnd = () => (S.seed = (S.seed * 16807) % 2147483647) / 2147483647, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, q) => a + (b - a) * q;
  const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, noise = (x, s) => { const i = Math.floor(x), f = x - i, q = f * f * (3 - 2 * f); return mix(hash(i + s * 57), hash(i + 1 + s * 57), q); };
  const level = (f) => f <= 0 || f > 0.5 ? 0 : f > 0.2 ? 0.34 + (0.5 - f) / 0.3 * 0.16 : 1;
  const COL = [['#9c2c1a', 1, 1], ['#cf5322', 0.74, 0.76], ['#ec9a35', 0.5, 0.52], ['#fbdf93', 0.27, 0.3]];   // 顏色、這一層多高、多寬
  const bar = () => document.getElementById('bossbar');
  // 燒的那一條在哪裡：環（電腦）或橫條（手機、平板）；at(s)：照血剩多少（0–1）對到的點與往外的方向，點數是血條自己的
  function shape() {
    const b = bar(), t = b && b.querySelector('.bb-bar'); if (!t || !t.offsetWidth) return null; const ring = t.offsetHeight > 40, w = t.offsetWidth, h = t.offsetHeight, x = t.offsetLeft, y = t.offsetTop, u = parseFloat(getComputedStyle(b).getPropertyValue('--bfu')) || 1;
    if (ring) { const R = w / 2 - 3.5 * u, cx = x + w / 2, cy = y + h / 2; return { u, ring, x, y, w, h, cx, cy, R, len: TAU * R, at: (s) => { const a = -Math.PI / 2 + s * TAU, nx = Math.cos(a), ny = Math.sin(a); return [cx + nx * R, cy + ny * R, nx, ny]; } }; }
    return { u, ring, x, y, w, h, len: w, at: (s) => [x + s * w, y + h * 0.35, 0, -1] };
  }
  // 第 i 根火苗這一刻的樣子：底在哪裡、往哪裡長、多高多寬、尖往哪邊擺
  function tongue(G, i, n) {
    const u = G.u, s = (i + 0.5 + (hash(i) - 0.5) * 0.7) / n, k = S.k, big = clamp((k - 0.5) / 0.5, 0, 1), on = s <= S.show; if (!on && big < 0.05) return null;
    const t = S.t, patch = noise(s * G.len / u / 27 + t * 0.2, 1), life = noise(t * (1.15 + hash(i + 3) * 0.7) + i * 7.3, 2), lick = noise(t * 2.3 + i * 3.1, 3);
    let q = on ? mix(clamp((patch - 0.2) * 2.2, 0, 1), 0.74 + patch * 0.4, big) * (0.3 + 0.62 * life + 0.24 * lick) : big * Math.pow(clamp((patch - 0.34) * 2, 0, 1), 1.3) * (0.2 + 0.5 * life);   // 兩成以下：燒過的那一段只剩幾叢餘火
    if (on) q *= clamp((S.show - s) * G.len / u / 4 + 0.55, 0, 1);   // 血的尾端收小，看得出燒到哪裡
    const H = (G.ring ? mix(20, 34, big) : mix(15, 23, big)) * (k < 0.34 ? k / 0.34 : 1) * q * u; if (H < 2.4 * u) return null;
    const [x, y, nx, ny] = G.at(s); let ax = nx * 0.55, ay = ny * 0.55 - 0.85, h = H;
    if (G.ring && ny > 0) { const side = nx >= 0 ? 1 : -1, d = clamp(ny, 0, 1); ax = mix(ax, nx * 0.7 + side * (1 - Math.abs(nx)) * 0.35, d); ay = mix(ny * 0.3 - 0.85, ny * 0.75, d * d); h = H * mix(0.95, 0.55, d); }   // 底下那半圈：火往外長、短一點，不往環裡竄
    const al = Math.hypot(ax, ay) || 1, sway = (noise(t * 1.1 + s * G.len / u / 19, 4) - 0.5) * 1.5 + (noise(t * 2.6 + i * 1.9, 5) - 0.5) * 0.7, w = (3.5 + 1.4 * big + 1.9 * hash(i + 9)) * u * (0.6 + 0.5 * Math.min(1, q)), wd = Math.min(w, h * 0.4);   // 矮的火苗也要瘦，不然像一顆一顆的豆
    return { x: x - nx * 1.2 * u, y: y - ny * 1.2 * u, tx: G.ring ? -ny : 1, ty: G.ring ? nx : 0, ax: ax / al, ay: ay / al, h, w: wd, sway, on, hot: on ? 1 : 0.55 };
  }
  function flame(g, f, sh, sw) {   // 一根：底圓、肚子微鼓、往上收成一個尖，尖往旁邊勾
    const h = f.h * sh, w = f.w * sw, px = -f.ay, py = f.ax, b = f.sway * h * 0.5, X = (a, c) => f.x + f.ax * h * a + px * (w * c + b * a * a), Y = (a, c) => f.y + f.ay * h * a + py * (w * c + b * a * a), bx = f.tx * w, by = f.ty * w, flip = bx * px + by * py < 0 ? -1 : 1;
    g.moveTo(f.x + bx * flip, f.y + by * flip); g.bezierCurveTo(X(0.22, 1.28), Y(0.22, 1.28), X(0.58, 0.72), Y(0.58, 0.72), X(1, 0), Y(1, 0)); g.bezierCurveTo(X(0.66, -0.3), Y(0.66, -0.3), X(0.3, -1.3), Y(0.3, -1.3), f.x - bx * flip, f.y - by * flip); g.closePath();
  }
  function step(dt, G) {
    S.t += dt; S.k += (S.want - S.k) * (1 - Math.exp(-dt / 0.6)); if (S.want === 0 && S.k < 0.03) S.k = 0; S.show += (S.frac - S.show) * (1 - Math.exp(-dt / 0.12)); const u = G.u, big = clamp((S.k - 0.5) / 0.5, 0, 1);
    for (const [L, rate] of [[S.L, S.k * (1.2 + 5 * big)], [S.E, 0.5 * S.k + 7 * big]]) if (rnd() < dt * rate) { const [x, y, nx, ny] = G.at(rnd() * Math.max(0.1, S.show)); if (G.ring && ny > 0.35) continue; const H = (G.ring ? mix(11, 22, big) : mix(8, 12, big)) * u;
      L.push({ x: x + nx * H * 0.5, y: y + ny * H * 0.3 - H * 0.6, vx: (nx * 5 + (rnd() - 0.5) * 8) * u, vy: -(L === S.L ? 15 : 24) * (0.7 + 0.6 * rnd()) * u * (G.ring ? 1 : 0.7), t: 0, life: L === S.L ? 0.45 + rnd() * 0.3 : 0.7 + rnd() * 0.8, r: (L === S.L ? 1.5 + rnd() * 1.1 : 0.5 + rnd() * 0.5) * u, ph: rnd() * TAU }); }
    for (const p of S.L.concat(S.E)) { p.t += dt; p.x += (p.vx + Math.sin(S.t * 4 + p.ph) * 7 * u) * dt; p.y += p.vy * dt; } S.L = S.L.filter(p => p.t < p.life); S.E = S.E.filter(p => p.t < p.life);
  }
  function draw(G) {
    const b = bar(), u = G.u, pad = G.ring ? [22, 46, 22, 16] : [10, 22, 10, 0], X = G.x - pad[0] * u, Y = G.y - pad[1] * u, W = G.w + (pad[0] + pad[2]) * u, H = G.h + (pad[1] + pad[3]) * u;
    if (!S.cv || S.cv.parentNode !== b) { S.cv = document.createElement('canvas'); S.cv.className = 'bb-fire'; b.appendChild(S.cv); S.g = S.cv.getContext('2d'); }
    const r = b.getBoundingClientRect(), rot = document.documentElement.classList.contains('rot'), z = (rot ? r.height : r.width) / b.offsetWidth * Math.min(2, window.devicePixelRatio || 1), w = Math.round(W * z), h = Math.round(H * z), g = S.g;
    if (S.cv.width !== w || S.cv.height !== h) { S.cv.width = w; S.cv.height = h; } Object.assign(S.cv.style, { left: X + 'px', top: Y + 'px', width: W + 'px', height: H + 'px' });
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); if (S.k <= 0 && !S.L.length && !S.E.length) return; g.setTransform(z, 0, 0, z, -X * z, -Y * z); const big = clamp((S.k - 0.5) / 0.5, 0, 1);
    if (G.ring && big > 0) { const q = g.createRadialGradient(G.cx, G.cy, G.R - 2 * u, G.cx, G.cy, G.R + 20 * u), a = big * (0.26 + 0.06 * noise(S.t * 1.2, 6)); q.addColorStop(0, 'rgba(226,120,40,' + a.toFixed(3) + ')'); q.addColorStop(1, 'rgba(226,120,40,0)'); g.fillStyle = q; g.fillRect(X, Y, W, H); }
    const n = Math.max(8, Math.round(G.len / u / mix(6.6, 6.8, big))), F = []; for (let i = 0; i < n; i++) { const f = tongue(G, i, n); if (f) F.push(f); }
    COL.forEach(([c, sh, sw], j) => { g.fillStyle = c; g.globalAlpha = j ? 1 : 0.94; g.beginPath(); for (const f of F) { if (!f.on && j === 3) continue; if (j === 3 && f.h < 7 * u) continue; flame(g, f, sh * (f.on ? 1 : 0.94), sw); } g.fill('nonzero'); });
    g.globalAlpha = 1; for (const p of S.L) { const q = p.t / p.life, e = p.r * (1 - q * q); for (const [c, m] of [['#b23c1c', 1], ['#ea8a2e', 0.55]]) { g.fillStyle = c; g.beginPath(); flame(g, { x: p.x, y: p.y + e, tx: 1, ty: 0, ax: 0, ay: -1, h: e * 3.4, w: e, sway: Math.sin(S.t * 5 + p.ph) * 0.8 }, m, m); g.fill(); } }
    for (const p of S.E) { const q = p.t / p.life; g.globalAlpha = 1 - q * q; g.fillStyle = q < 0.45 ? '#ec9a35' : '#b23c1c'; g.beginPath(); g.arc(p.x, p.y, p.r * (1 - q * 0.4), 0, TAU); g.fill(); } g.globalAlpha = 1;
    if (G.ring) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(G.cx, G.cy, G.R - 2.6 * u, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; }   // 環裡是名字與時間，血的那一筆也要看得見：火只在外緣
  }
  function frame(now) {
    S.raf = 0; const b = bar(), G = b && !b.classList.contains('hidden') ? shape() : null; if (!G) { S.L = []; S.E = []; S.k = 0; S.last = 0; if (S.g) { S.g.setTransform(1, 0, 0, 1, 0, 0); S.g.clearRect(0, 0, S.cv.width, S.cv.height); } return; }
    const dt = Math.min(0.05, (now - (S.last || now)) / 1000); S.last = now; if (!document.body.classList.contains('halted')) { step(dt, G); draw(G); }
    if (S.want > 0 || S.k > 0 || S.L.length || S.E.length) S.raf = requestAnimationFrame(frame); else S.last = 0;
  }
  // 血剩幾成（0–1）；斃了、走出地界給 0 或 1，火自己熄
  function set(frac) { S.frac = clamp(frac, 0, 1); if (S.k === 0) S.show = S.frac; S.want = level(S.frac); if ((S.want > 0 || S.k > 0) && !S.raf) { S.last = 0; S.raf = requestAnimationFrame(frame); } }
  window.BOSSFIRE = { set, level, state: S };
})();

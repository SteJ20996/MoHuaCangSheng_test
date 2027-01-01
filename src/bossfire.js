// 血條上的火（2027-01-01 使用者：「打到半血之後血條冒小火，20%一下冒火」；看了短片：「不是这种冒火 可以是深红到品红到像发光的亮红」）：
// 大魔王剩一半以下冒一層薄薄的光焰、兩成以下燒起來。不是一根一根有邊的火苗，是會往上飄的光：外緣深紅、往裡品紅、貼著血的那一邊是發亮的紅。
// 每一點的濃淡從一張雜訊圖查來，慢慢往外升，不閃；只在燒的時候才畫，遊戲停著時也停
(() => {
  'use strict';
  const S = { cv: null, g: null, im: null, map: null, key: '', k: 0, want: 0, frac: 1, show: 1, t: 0, last: 0, raf: 0, flame: 1 }, TAU = Math.PI * 2, N = 256;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, q) => a + (b - a) * q, smooth = (a, b, v) => { const q = clamp((v - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
  const level = (f) => f <= 0 || f > 0.5 ? 0 : f > 0.2 ? 0.34 + (0.5 - f) / 0.3 * 0.16 : 1;
  const bar = () => document.getElementById('bossbar');
  // 雜訊圖：四邊接得起來的三層柔雜訊，第一次要燒的時候才算
  let TEX = null;
  function tex() {
    if (TEX) return TEX; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, T = new Float32Array(N * N); let lo = 9, hi = -9;
    for (const [p, a] of [[8, 1], [16, 0.55], [32, 0.26]]) { const L = new Float32Array(p * p).map(rnd), c = N / p; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = Math.floor(x / c), j = Math.floor(y / c), fx = x / c - i, fy = y / c - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), i1 = (i + 1) % p, j1 = (j + 1) % p; T[y * N + x] += a * mix(mix(L[j * p + i], L[j * p + i1], u), mix(L[j1 * p + i], L[j1 * p + i1], u), v); } }
    for (const v of T) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < T.length; i++) T[i] = (T[i] - lo) / (hi - lo); return TEX = T;
  }
  const at = (T, x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, a = (j & 255) * N, b = ((j + 1) & 255) * N, c = i & 255, d = (i + 1) & 255, p = T[a + c], q = T[b + c]; return p + (T[a + d] - p) * fx + (q + (T[b + d] - q) * fx - p - (T[a + d] - p) * fx) * fy; };
  // 顏色：熱度 0–1 → 深紅、品紅、發亮的紅、最裡面一點點近白的粉
  const RAMP = [[0, 118, 0, 20], [0.2, 146, 4, 34], [0.42, 196, 14, 96], [0.6, 232, 22, 104], [0.78, 255, 36, 62], [0.93, 255, 66, 66], [1, 255, 128, 116]], LUT = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) { const v = i / 255; let j = 0; while (j < RAMP.length - 2 && RAMP[j + 1][0] < v) j++; const a = RAMP[j], b = RAMP[j + 1], q = clamp((v - a[0]) / (b[0] - a[0]), 0, 1); for (let c = 0; c < 3; c++) LUT[i * 3 + c] = mix(a[c + 1], b[c + 1], q); }
  // 燒的那一條在哪裡：環（電腦）或橫條（手機、平板）；u 是血條自己的點數與畫面點數的比
  function shape() {
    const b = bar(), t = b && b.querySelector('.bb-bar'); if (!t || !t.offsetWidth) return null;
    return { u: parseFloat(getComputedStyle(b).getPropertyValue('--bfu')) || 1, ring: t.offsetHeight > 40, x: t.offsetLeft, y: t.offsetTop, w: t.offsetWidth, h: t.offsetHeight };
  }
  // 每一點先算好不會變的：離血的那一筆多遠、火根在哪裡、這裡的火能長多高
  function build(G) {
    const u = G.u, pad = G.ring ? [30, 46, 30, 26] : [14, 34, 14, 8], W = G.w / u + pad[0] + pad[2], H = G.h / u + pad[1] + pad[3], z = G.ring ? 1.15 : 1.5, w = Math.round(W * z), h = Math.round(H * z), M = { pad, W, H, w, h, n: 0, i: new Uint32Array(w * h), s: new Float32Array(w * h), d: new Float32Array(w * h), f: new Float32Array(w * h) };
    const R = G.w / u / 2, cx = pad[0] + R, cy = pad[1] + G.h / u / 2, bw = G.w / u, bh = G.h / u; M.len = G.ring ? TAU * (R - 4) : bw; M.m = G.ring ? 3 : Math.max(1, bw * 2.9 / N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = (x + 0.5) / z, py = (y + 0.5) / z; let s, d, f;
      if (G.ring) { const dx = px - cx, dy = py - cy, r = Math.hypot(dx, dy) || 1, up = -dy / r; d = r - (R - 1.5); if (d < -11) continue; let a = Math.atan2(dx, -dy); a += Math.max(0, d) / R * 0.95 * Math.sin(a); s = a / TAU; if (s < 0) s += 1; f = mix(0.5, 1, (1 + up) / 2); }   // 火往上偏：側邊的火根在下面一點
      else { const dx = px - pad[0], top = pad[1] + bh * 0.3; s = dx / bw; d = py <= top ? top - py : py <= pad[1] + bh ? -(py - top) : -99; if (d < -90) continue; f = 1; }
      const n = M.n++; M.i[n] = y * w + x; M.s[n] = s; M.d[n] = d; M.f[n] = f;
    }
    return M;
  }
  function draw(G) {
    const b = bar(), u = G.u, key = [G.ring, G.w, G.h, u].join(); if (S.key !== key) { S.key = key; S.map = build(G); } const M = S.map;
    if (!S.cv || S.cv.parentNode !== b) { S.cv = document.createElement('canvas'); S.cv.className = 'bb-fire'; b.appendChild(S.cv); S.g = S.cv.getContext('2d'); S.im = null; }
    if (S.cv.width !== M.w || S.cv.height !== M.h || !S.im) { S.cv.width = M.w; S.cv.height = M.h; S.im = S.g.createImageData(M.w, M.h); } Object.assign(S.cv.style, { left: G.x - M.pad[0] * u + 'px', top: G.y - M.pad[1] * u + 'px', width: M.W * u + 'px', height: M.H * u + 'px' });
    const D = S.im.data, T = tex(), k = S.k, t = S.t, big = clamp((k - 0.5) / 0.5, 0, 1), on = clamp(k / 0.34, 0, 1), sx = N * M.m, L = M.len, soft = 7 / L, breath = 0.5 + 0.5 * Math.sin(t * 1.5), ring = G.ring; D.fill(0);
    const Hi = (ring ? mix(17, 34, big) : mix(11, 16.5, big)), v = mix(17, 30, big), gw = mix(5, 11, big) * (ring ? 1 : 0.8), ga = mix(0.3, 0.52, big) * (0.86 + 0.14 * breath);
    for (let n = 0; n < M.n; n++) {
      const s = M.s[n], d = M.d[n], o = d > 0 ? d : 0; let lit = smooth(S.show + soft * 0.3, S.show - soft * 0.7, s), ends = 1;
      if (ring) { if (s > 0.965) lit = Math.max(lit, 0.55 * smooth(0.965, 1, s)); else if (s < 0.035) lit *= 0.55 + 0.45 * smooth(0, 0.035, s); } else { ends = smooth(-0.005, 0.025, s) * smooth(1.005, 0.975, s); lit *= ends; }
      const ash = ring ? big * (1 - lit) : 0; if (lit + ash < 0.01) continue; const X = s * sx, H = Hi * M.f[n]; let heat = 0, a = 0;
      if (S.flame && o < H * 1.4) {
        const up = o / H, wob = (at(T, X * 0.5 + 31, o * 1.3 - t * v * 0.5) - 0.5) * 30 * up, patch = at(T, X * 0.5 + 11, t * 3 + 60), ht = at(T, X * 1.5 + wob * 1.5, t * 7 + 20 - o * 0.35), n1 = at(T, X * 1.25 + wob, o * 1.5 - t * v), n2 = at(T, X * 2.5 - wob + 97, o * 2.6 - t * v * 1.6);   // patch 哪一叢燒、ht 每一處長多高（火尖）、n1 n2 往上升的紋
        const src = lit * mix(0.12 + 0.88 * smooth(0.3, 0.66, patch), 0.8 + 0.3 * patch, big), hh = (0.16 + 1.12 * (ring ? smooth(0.18, 0.86, ht) : Math.pow(smooth(0.2, 0.82, ht), 1.35))) * (0.35 + 0.65 * src), burn = src * Math.pow(Math.max(0, 1 - up / hh), 0.85) * (1.04 - 0.5 * (1 - n1) * Math.min(1, 0.25 + up * 1.6)) + (n2 - 0.5) * 0.3 * up * src * smooth(hh * 1.3, hh * 0.75, up);
        const cold = ash * smooth(0.52, 0.82, patch) * 0.44 * Math.pow(Math.max(0, 1 - up / (0.1 + 0.42 * ht)), 1.2);   // 燒過的那一段：只剩貼著邊的一點餘燼
        heat = clamp(Math.max(burn, cold), 0, 1) * on; a = smooth(0.02, 0.22, heat) * (0.74 + 0.24 * smooth(0.2, 0.6, heat));
      }
      const gl = (lit + ash * 0.42) * ga * on * Math.exp(-(o * o) / (gw * gw * 2)) * (S.flame ? 1 : 1.25);   // 一圈柔光，慢慢呼吸
      let core = 0; if (d < 1.5) { const q = ring ? smooth(-10.5, -7, d) : 1, run = at(T, X * 0.7 - t * 9, 40 + t * 4); core = lit * on * q * mix(0.16, 0.62, big) * smooth(0.3, 0.85, run) * (0.8 + 0.2 * breath); }   // 血的那一筆裡有一道亮光慢慢流過
      const d0 = d < 0 ? (ring ? smooth(-3.4, 0, d) : smooth(-G.h / u * 0.4, 0, d)) : 1, fa = a * d0, ha = gl * d0, j = M.i[n] * 4, A = 1 - (1 - fa) * (1 - ha) * (1 - core); if (A < 0.004) continue;
      const q = (Math.min(255, heat * 255) | 0) * 3, wf = fa, wh = ha * (1 - fa), wc = core, sum = wf + wh + wc || 1; D[j] = (LUT[q] * wf + 214 * wh + 255 * wc) / sum; D[j + 1] = (LUT[q + 1] * wf + 16 * wh + 74 * wc) / sum; D[j + 2] = (LUT[q + 2] * wf + 78 * wh + 84 * wc) / sum; D[j + 3] = A * 255;
    }
    S.g.putImageData(S.im, 0, 0);
  }
  function wipe() { if (S.g) S.g.clearRect(0, 0, S.cv.width, S.cv.height); }
  function frame(now) {
    S.raf = 0; const b = bar(), G = b && !b.classList.contains('hidden') ? shape() : null; if (!G) { S.k = 0; S.last = 0; wipe(); return; }
    const dt = Math.min(0.05, (now - (S.last || now)) / 1000); S.last = now;
    if (!document.body.classList.contains('halted')) { S.t += dt; S.k += (S.want - S.k) * (1 - Math.exp(-dt / 0.6)); if (S.want === 0 && S.k < 0.03) S.k = 0; S.show += (S.frac - S.show) * (1 - Math.exp(-dt / 0.12)); S.wait = (S.wait || 0) - dt; if (S.k <= 0) wipe(); else if (S.wait <= 0.004) { S.wait = 1 / 30; draw(G); } }   // 火一秒畫三十張就夠，省電
    if (S.want > 0 || S.k > 0) S.raf = requestAnimationFrame(frame); else S.last = 0;
  }
  // 血剩幾成（0–1）；斃了、走出地界給 0 或 1，火自己熄
  function set(frac) {
    S.frac = clamp(frac, 0, 1); if (S.k === 0) S.show = S.frac; S.want = level(S.frac); const b = bar(); if (b) { b.classList.toggle('hot1', S.want > 0 && S.want < 1); b.classList.toggle('hot2', S.want === 1); }
    if ((S.want > 0 || S.k > 0) && !S.raf) { S.last = 0; S.raf = requestAnimationFrame(frame); }
  }
  window.BOSSFIRE = { set, level, state: S };
})();

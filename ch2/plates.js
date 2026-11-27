// 第二章・紙背的三塊（v0.10.39；使用者定，docs/DAILY.md〈一百九十〉）
// 紙背拆成三塊，中間是「骨」的縫：三條縫從圓心照一、五、九點出發，往外各往逆時鐘彎三十度，到紙邊是十二、四、八點（風車形）；
// 「這一格算哪一塊」的座標用多層雜訊扭兩次（domain warp），交界自己長出大小不一、會分叉、會往回勾的齒（使用者：「犬牙交錯更自然一些，不是像人造拉鏈似的」）。
// 每一塊裡：空腔的半徑照對數常態（大小差很多），每個空腔接最近的兩三個（細地道）；要地（地縫、維、若木之根、老怪的窩、縫口、大廳）之間是寬道（坦）。
// 壁外（走不到、也看不見的實心）約占七成（使用者：「走不到的設置70%」「第一種」）。
// 座標是紙背自己的：從背面看，左右跟地上相反（bx = -地上的 x），上北下南、左東右西；鐘面 0° 是十二點、順時鐘。
// 這一份只管「哪一格是什麼形」（骨、囟、關、空、寬道、黑水），字由 back.js 的 backTile() 照它定。
// 原型與量法在 scratchpad 的 gen4.py（Python）；兩邊的數照同一套，種子不同出來的形不同。
(function (root) {
  'use strict';
  const G = root.G;
  const TWIST = 30, HUB = 46, STARTS = [30, 150, 270];   // 縫到紙邊往逆時鐘彎幾度；囟（圓心那一圈）多大；三條縫在圓心照一、五、九點出發
  const W1 = [[160, 30], [60, 34], [26, 22], [11, 6], [5, 1.5]], W2 = [[70, 30], [28, 20], [12, 5]];   // 兩次扭：〔尺度, 扭幾格〕；中小尺度扭得跟齒寬差不多，兩邊才咬得進去
  const CAVE_FRAC = 0.148;   // 空腔占一塊的幾成（不算地道與寬道）：壁外約七成
  const LOGN = { med: 6.5, sd: 0.85, min: 2.5, max: 75 };   // 空腔半徑：對數常態，中位數六點五、σ 零點八五
  const LAIR_R = 230, LAIR_HALL = 26, KEY_R = 9;   // 老怪的窩離圓心多遠、多大；要地挖多大
  const GATE_R = 245;   // 縫口（關）離圓心多遠：老怪的窩旁
  const TUN_MAX = 160, ROAD_MAX = 520;   // 細地道、寬道一段最長
  const ZONE_MID = [90, 210, 330];   // 三塊在圓心的中線（三、七、十一點）

  // ---------- 亂數與雜訊（照種子，同一張紙每次一樣） ----------
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash3(x, y, k) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 1103515245); return ((h ^ (h >>> 15)) >>> 0) / 4294967296 * 2 - 1; }
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const cr = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
  function vnoise(x, y, sc, k) {   // 值雜訊：格點 −1…1，三次（Catmull-Rom）內插——跟原型的樣條放大一樣平順，扭出來的縫不碎
    const X = x / sc, Y = y / sc, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0, row = [];
    for (let j = -1; j <= 2; j++) row.push(cr(hash3(x0 - 1, y0 + j, k), hash3(x0, y0 + j, k), hash3(x0 + 1, y0 + j, k), hash3(x0 + 2, y0 + j, k), fx));
    return cr(row[0], row[1], row[2], row[3], fy);
  }
  function normal(rnd) { let u = 0, v = 0; while (u < 1e-9) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  function build(seed, opt) {
    opt = opt || {};
    const R = (G && G.WORLD_R) || 1200, S = (seed | 0) || 1;
    const edgeR = (th) => { const t = th * Math.PI / 180, ax = Math.abs(Math.sin(t)), ay = Math.abs(Math.cos(t)); return Math.min(ax > 1e-6 ? R / ax : 1e9, ay > 1e-6 ? R / ay : 1e9); };
    // 扭：靠囟那一圈與紙邊不扭，三條縫在圓心乾淨地會合
    function warpedPlate(x, y) {
      const r0 = Math.hypot(x, y), d = Math.min(R - Math.abs(x), R - Math.abs(y));
      let f = Math.min(1, Math.max(0, (r0 - 70) / 160)); f *= f; f *= Math.min(1, Math.max(0, (d - 4) / 40));
      let qx = x, qy = y;
      if (f > 0) {
        let wx = 0, wy = 0; for (let i = 0; i < W1.length; i++) { wx += W1[i][1] * vnoise(x, y, W1[i][0], S * 31 + 5 + i * 2); wy += W1[i][1] * vnoise(x, y, W1[i][0], S * 31 + 6 + i * 2); }
        qx = x + wx * f; qy = y + wy * f;
        let vx = 0, vy = 0; for (let i = 0; i < W2.length; i++) { vx += W2[i][1] * vnoise(qx, qy, W2[i][0], S * 31 + 77 + i * 2); vy += W2[i][1] * vnoise(qx, qy, W2[i][0], S * 31 + 78 + i * 2); }
        qx += vx * f; qy += vy * f;
      }
      return basePlate(qx, qy);
    }
    function basePlate(x, y) {   // 沒扭以前：照風車形的縫看在哪一塊
      const th = ((Math.atan2(x, -y) * 180 / Math.PI) + 360) % 360, r = Math.hypot(x, y), t = Math.min(1, r / edgeR(th)), tw = TWIST * Math.pow(t, 1.4);
      for (let k = 0; k < 3; k++) { const a0 = (STARTS[k] - tw + 360) % 360, a1 = (STARTS[(k + 1) % 3] - tw + 360) % 360, span = (a1 - a0 + 360) % 360, rel = (th - a0 + 360) % 360; if (rel < span) return k; }
      return 2;
    }
    const NN = 2 * R + 8, plateMemo = new Int8Array(NN * NN).fill(-1), shapeMemo = new Int8Array(NN * NN).fill(-1);   // 一格一個位元組的快取（紙 2400×2400，各約六百萬位元組）
    const idx = (x, y) => (x + R + 4 < 0 || y + R + 4 < 0 || x + R + 4 >= NN || y + R + 4 >= NN) ? -1 : (y + R + 4) * NN + (x + R + 4);
    const plateAt = (x, y) => { const i = idx(x, y); if (i < 0) return warpedPlate(x, y); let v = plateMemo[i]; if (v < 0) plateMemo[i] = v = warpedPlate(x, y); return v; };
    const inPaper = (x, y) => Math.abs(x) < R - 2 && Math.abs(y) < R - 2;
    const isBone = (x, y) => {   // 縫：挨著另一塊（Chebyshev 一格，加上直的兩格）就是骨，約三格寬；囟外那一圈也是骨
      const r = Math.hypot(x, y); if (Math.abs(r - HUB) < 2) return true; if (r < HUB) return false;
      const k = plateAt(x, y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && plateAt(x + dx, y + dy) !== k) return true;
      return plateAt(x + 2, y) !== k || plateAt(x - 2, y) !== k || plateAt(x, y + 2) !== k || plateAt(x, y - 2) !== k;
    };

    // ---------- 空間索引：形（空腔、地道、寬道、黑水）照 32 格一桶放 ----------
    const B = 32, buckets = new Map();
    const bkey = (i, j) => i + ',' + j;
    function addShape(sh, x0, y0, x1, y1) { for (let j = Math.floor(y0 / B); j <= Math.floor(y1 / B); j++) for (let i = Math.floor(x0 / B); i <= Math.floor(x1 / B); i++) { const k = bkey(i, j); let a = buckets.get(k); if (!a) buckets.set(k, a = []); a.push(sh); } }
    function blobShape(x, y, r, el, rot, rough, rnd) { const h = []; for (let k = 2; k < 8; k++) h.push([k, (rnd() * 2 - 1) * rough / Math.pow(k, 0.8), rnd() * 6.283]); return { t: 'blob', x, y, r, el, c: Math.cos(rot), s: Math.sin(rot), h }; }
    function inBlob(sh, x, y) {
      const xs = x - sh.x, ys = y - sh.y; if (Math.abs(xs) > sh.r * 1.9 + 2 || Math.abs(ys) > sh.r * 1.9 + 2) return false;
      const u = (xs * sh.c + ys * sh.s) / sh.el, v = (-xs * sh.s + ys * sh.c) * sh.el, rr = Math.hypot(u, v); if (rr > sh.r * 1.7) return false;
      const a = Math.atan2(v, u); let hh = 0; for (const [k, am, ph] of sh.h) hh += am * Math.sin(k * a + ph);
      return rr < sh.r * (1 + hh);
    }
    function addBlob(sh) { const m = sh.r * 1.9 + 2; addShape(sh, sh.x - m, sh.y - m, sh.x + m, sh.y + m); }
    function wav(ax, ay, bx, by, mean, rnd) {   // 彎彎曲曲的線：兩頭不動，中間照兩道正弦擺
      const L = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.floor(L / 2)), nx = -(by - ay) / (L || 1), ny = (bx - ax) / (L || 1);
      const p1 = rnd() * 6.283, p2 = rnd() * 6.283, f1 = 18 + rnd() * 22, f2 = 7 + rnd() * 8, amp = Math.min(mean * L / 60, mean * 3), pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n, env = Math.sin(Math.PI * t), s = t * L, o = env * (amp * Math.sin(s / f1 + p1) + amp * 0.4 * Math.sin(s / f2 + p2)); pts.push([ax + (bx - ax) * t + nx * o, ay + (by - ay) * t + ny * o]); }
      return pts;
    }
    function addLine(pts, w, kind) { const h = w / 2 + 0.01; for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; addShape({ t: kind, x0, y0, x1, y1, h }, Math.min(x0, x1) - h - 1, Math.min(y0, y1) - h - 1, Math.max(x0, x1) + h + 1, Math.max(y0, y1) + h + 1); } }
    function segD(sh, x, y) { const vx = sh.x1 - sh.x0, vy = sh.y1 - sh.y0, L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - sh.x0) * vx + (y - sh.y0) * vy) / L2)); return Math.hypot(x - sh.x0 - vx * t, y - sh.y0 - vy * t); }

    // ---------- 要地（紙背座標） ----------
    const crack = opt.crack || null, roots = opt.roots || [], knots = opt.knots || {};
    const lairs = ZONE_MID.map(a => [Math.round(Math.sin(a * Math.PI / 180) * LAIR_R), Math.round(-Math.cos(a * Math.PI / 180) * LAIR_R)]);
    // v0.10.48 自查（第二章邏輯審查）：寬道畫過骨就被骨截斷（骨比寬道先算），扭出來的齒、骨圍住的飛地常把要地隔開——
    // 量了十六個種子，七個從地縫走不到關或結（只能靠根路）。改成：寬道不穿骨；接不上的要地在同一塊裡繞（A*）；關挑兩側都走得回大廳的那一處。
    const N4 = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
    function crossesBone(pts, skip, thin1) {   // 一條線（中線每半格取一點，連上下左右一格；thin1 只看中線）碰不碰到骨、囟或紙邊；skip：關那幾格不算
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
        for (let s2 = 0; s2 <= n; s2++) {
          const x = Math.round(x0 + (x1 - x0) * s2 / n), y = Math.round(y0 + (y1 - y0) * s2 / n);
          for (const [dx, dy] of thin1 ? N4.slice(0, 1) : N4) { const X = x + dx, Y = y + dy; if (skip && skip.has(X + ',' + Y)) continue; if (!inPaper(X, Y) || Math.hypot(X, Y) < HUB + 3 || isBone(X, Y)) return true; }
        }
      }
      return false;
    }
    function platePath(k, a, b, pad) {   // 第 k 塊裡、不碰骨，從 a 走到 b 的一串格子（八方向、斜走兩邊都要空）；走不到回 null
      pad = pad || 140;
      const ok = (x, y) => inPaper(x, y) && Math.hypot(x, y) > HUB + 3 && plateAt(x, y) === k && !isBone(x, y);
      const snap = (p) => { const x0 = Math.round(p[0]), y0 = Math.round(p[1]); for (let r = 0; r <= 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && ok(x0 + dx, y0 + dy)) return [x0 + dx, y0 + dy]; return null; };
      const A = snap(a), Z = snap(b); if (!A || !Z) return null;
      const bx0 = Math.max(-R + 3, Math.min(A[0], Z[0]) - pad), by0 = Math.max(-R + 3, Math.min(A[1], Z[1]) - pad), bx1 = Math.min(R - 3, Math.max(A[0], Z[0]) + pad), by1 = Math.min(R - 3, Math.max(A[1], Z[1]) + pad);
      const W = bx1 - bx0 + 1, H = by1 - by0 + 1, N = W * H, at = (x, y) => (y - by0) * W + (x - bx0);
      const gs = new Float32Array(N).fill(Infinity), par = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [];
      const hx = (x, y) => { const dx = Math.abs(x - Z[0]), dy = Math.abs(y - Z[1]); return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy); };
      const push = (f, i) => { heap.push([f, i]); let c = heap.length - 1; while (c > 0) { const q = (c - 1) >> 1; if (heap[q][0] <= heap[c][0]) break; const t = heap[q]; heap[q] = heap[c]; heap[c] = t; c = q; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = c * 2 + 1, r2 = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r2 < heap.length && heap[r2][0] < heap[m][0]) m = r2; if (m === c) break; const t = heap[m]; heap[m] = heap[c]; heap[c] = t; c = m; } } return top; };
      const s0 = at(A[0], A[1]); gs[s0] = 0; push(hx(A[0], A[1]), s0); let n = 0;
      while (heap.length && n < 400000) {
        const [, i] = pop(); if (done[i]) continue; done[i] = 1; n++;
        const x = (i % W) + bx0, y = ((i / W) | 0) + by0;
        if (x === Z[0] && y === Z[1]) { const out = []; for (let j = i; j >= 0; j = par[j]) out.push([(j % W) + bx0, ((j / W) | 0) + by0]); return out.reverse(); }
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < bx0 || Y < by0 || X > bx1 || Y > by1 || !ok(X, Y)) continue;
          if (dx && dy && (!ok(x + dx, y) || !ok(x, y + dy))) continue;
          const j = at(X, Y), ng = gs[i] + (dx && dy ? 1.4142 : 1); if (ng < gs[j]) { gs[j] = ng; par[j] = i; push(ng + hx(X, Y), j); }
        }
      }
      return null;
    }
    const thin = (path) => path.filter((q, i) => i % 3 === 0 || i === path.length - 1);   // 格子路每三格取一點畫寬道（寬五格蓋得住原本那串格子）
    function gateBetween(a, b) {   // 縫口：第 a 塊與第 b 塊之間、離圓心約 GATE_R 的那一處縫上
      const cands = [];
      for (const gr of [GATE_R, GATE_R - 15, GATE_R + 15, GATE_R - 30, GATE_R + 30, GATE_R - 50, GATE_R + 50]) {
        let last = -99;
        for (let i = 0; i < 1440; i++) {
          const t = i / 1440 * 2 * Math.PI, x = Math.round(Math.sin(t) * gr), y = Math.round(-Math.cos(t) * gr), x2 = Math.round(Math.sin(t + 0.0044) * gr), y2 = Math.round(-Math.cos(t + 0.0044) * gr);
          const p = plateAt(x, y), q = plateAt(x2, y2);
          if (((p === a && q === b) || (p === b && q === a)) && i - last > 8) { cands.push([x, y]); last = i; }
        }
      }
      for (const best of cands) {   // 原本只取第一處；v0.10.48 起第一處兩側走不回各自的大廳（飛地、被齒隔開）就試下一處
        const side = (k) => { for (let r = 6; r < 40; r += 2) for (let a2 = 0; a2 < 360; a2 += 15) { const x = Math.round(best[0] + r * Math.cos(a2 * Math.PI / 180)), y = Math.round(best[1] + r * Math.sin(a2 * Math.PI / 180)); if (plateAt(x, y) === k && !isBone(x, y)) return [x, y]; } return null; };
        const inA = side(a), inB = side(b); if (!inA || !inB) continue;
        const sq = new Set(); for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) sq.add((best[0] + dx) + ',' + (best[1] + dy));
        if (crossesBone([best, inA], sq, true) || crossesBone([best, inB], sq, true)) continue;
        if (!platePath(a, inA, lairs[a]) || !platePath(b, inB, lairs[b])) continue;
        return { a, b, x: best[0], y: best[1], inA, inB };
      }
      return null;
    }
    const gates = [gateBetween(0, 2), gateBetween(2, 1)].filter(Boolean);   // 一號（窮奇）打完開往第三塊、二號（檮杌）打完開往第二塊

    // ---------- 每一塊：空腔、細地道、寬道、黑水 ----------
    const zones = [0, 1, 2].map(k => ({ k, caves: [], keys: [] }));
    for (const z of zones) {
      const k = z.k, rnd = mulberry(S * 7919 + k * 104729 + 17);
      // 這一塊大約多大：照風車形算（扭來扭去互相抵掉，差不了多少）
      const area = 4 * R * R / 3;
      const radii = []; let acc = 0;
      while (acc < CAVE_FRAC * area) { const r = Math.min(LOGN.max, Math.max(LOGN.min, Math.exp(Math.log(LOGN.med) + LOGN.sd * normal(rnd)))); radii.push(r); acc += Math.PI * r * r; }
      radii.sort((a, b) => b - a);
      const grid = new Map(), CELL = 40, gk = (x, y) => Math.floor((x + R) / CELL) + ',' + Math.floor((y + R) / CELL);
      const free = (x, y, r) => { const gx = Math.floor((x + R) / CELL), gy = Math.floor((y + R) / CELL), kk = Math.ceil((r + 75) / CELL) + 1; for (let j = gy - kk; j <= gy + kk; j++) for (let i = gx - kk; i <= gx + kk; i++) { const a = grid.get(i + ',' + j); if (a) for (const o of a) if (Math.hypot(o.x - x, o.y - y) < (r + o.r) * 1.05 + 4) return false; } return true; };
      for (const r of radii) {
        for (let n = 0; n < 60; n++) {
          const x = (rnd() * 2 - 1) * (R - 4), y = (rnd() * 2 - 1) * (R - 4);
          if (Math.hypot(x, y) < HUB + r + 10 || plateAt(Math.round(x), Math.round(y)) !== k) continue;
          let ok = true; for (const [dx, dy] of [[r + 6, 0], [-r - 6, 0], [0, r + 6], [0, -r - 6]]) { const X = Math.round(x + dx), Y = Math.round(y + dy); if (!inPaper(X, Y) || plateAt(X, Y) !== k) { ok = false; break; } }
          if (!ok || !free(x, y, r)) continue;
          const cv = { x, y, r }; z.caves.push(cv); const g = gk(x, y); if (!grid.has(g)) grid.set(g, []); grid.get(g).push(cv);
          addBlob(cv.shape = blobShape(x, y, r, r > 6 ? 1 + rnd() * 0.9 : 1 + rnd() * 0.4, rnd() * 3.14, 0.3, rnd)); break;
        }
      }
      // 細地道：每個空腔接最近的三四個（一百六十格內）
      const C = z.caves, seen = new Set();
      for (let i = 0; i < C.length; i++) {
        const c = C[i], near = [];
        const gx = Math.floor((c.x + R) / CELL), gy = Math.floor((c.y + R) / CELL), kk = Math.ceil(TUN_MAX / CELL);
        for (let j = gy - kk; j <= gy + kk; j++) for (let ii = gx - kk; ii <= gx + kk; ii++) { const a = grid.get(ii + ',' + j); if (a) for (const o of a) if (o !== c) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < TUN_MAX) near.push([d, o]); } }
        near.sort((a, b) => a[0] - b[0]);
        for (const [, o] of near.slice(0, c.r < 10 ? 3 : 4)) { const key = c.x < o.x ? c.x + '|' + o.x : o.x + '|' + c.x; if (seen.has(key)) continue; seen.add(key); addLine(wav(c.x, c.y, o.x, o.y, 3, rnd), rnd() < 0.7 ? 2 : 3, 'tun'); }
      }
      // 要地：老怪的窩（大廳）、這一塊裡的維、若木之根、地縫、縫口兩側
      const keys = [lairs[k]];
      for (const id in knots) { const p = knots[id]; if (p && plateAt(Math.round(p[0]), Math.round(p[1])) === k) keys.push(p); }
      for (const p of roots) if (plateAt(Math.round(p[0]), Math.round(p[1])) === k && !isBone(Math.round(p[0]), Math.round(p[1]))) keys.push(p);
      if (crack && plateAt(crack[0], crack[1]) === k) keys.push(crack);
      for (const gt of gates) { const p = gt.a === k ? gt.inA : gt.b === k ? gt.inB : null; if (p) { keys.push(p); addLine([[gt.x, gt.y], p], 5, 'gate'); } }
      for (const p of keys) addBlob(blobShape(p[0], p[1], KEY_R, 1.2, rnd() * 3, 0.18, rnd));
      addBlob(blobShape(lairs[k][0], lairs[k][1], LAIR_HALL, 1.3, rnd() * 3, 0.22, rnd));
      z.keys = keys;
      // 寬道：要地與大廳（半徑二十以上）之間，最小生成樹再補兩成的環
      const P = keys.concat(C.filter(c => c.r >= 20).map(c => [c.x, c.y])), E = [], cand = new Set();
      for (let i = 0; i < P.length; i++) { const ds = []; for (let j = 0; j < P.length; j++) if (j !== i) ds.push([Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]), j]); ds.sort((a, b) => a[0] - b[0]); for (const [d, j] of ds.slice(0, 5)) if (d < ROAD_MAX) cand.add(Math.min(i, j) + ',' + Math.max(i, j)); }
      for (const c of cand) { const [i, j] = c.split(',').map(Number); E.push([Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]), i, j]); }   // 每點最近的五個當候選（近似 Delaunay），最小生成樹與補環都只從這裡挑
      E.sort((a, b) => a[0] - b[0]);
      const par = P.map((_, i) => i), find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
      const deg = P.map(() => 0);
      for (const [d, i, j] of E) {
        const ri = find(i), rj = find(j), tree = ri !== rj;
        if (!tree && (rnd() > 0.16 || deg[i] > 3 || deg[j] > 3)) continue;
        const mx = Math.round((P[i][0] + P[j][0]) / 2), my = Math.round((P[i][1] + P[j][1]) / 2); if (plateAt(mx, my) !== k) continue;
        const pts = wav(P[i][0], P[i][1], P[j][0], P[j][1], 7, rnd), wd = 5 + Math.floor(rnd() * 4);
        if (crossesBone(pts)) continue;   // v0.10.48：穿骨的不畫（畫了也被骨截斷）
        if (tree) par[ri] = rj; deg[i]++; deg[j]++;
        addLine(pts, wd, 'road');
      }
      for (let i = 1; i < keys.length; i++) {   // v0.10.48：要地（地縫、維、若木之根、縫口）還沒接上大廳的，在這一塊裡繞一條寬道過去
        if (find(i) === find(0)) continue;
        const main = P.map((q, j) => j).filter(j => find(j) === find(0)).sort((u, v) => Math.hypot(P[u][0] - P[i][0], P[u][1] - P[i][1]) - Math.hypot(P[v][0] - P[i][0], P[v][1] - P[i][1]));
        for (const j of main.slice(0, 3)) { const path = platePath(k, P[i], P[j]); if (path) { addLine(thin(path), 5, 'road'); const ri = find(i); for (let u = 0; u < P.length; u++) if (find(u) === ri) par[find(u)] = find(j); par[ri] = find(j); break; } }
      }
      // 黑水：一成多的中型空腔積水
      for (const c of C) if (c.r > 9 && c.r < 40 && rnd() < 0.13) { const ww = c.r * (0.35 + rnd() * 0.35); addShape({ t: 'water', x: c.x, y: c.y, w: ww }, c.x - ww - 1, c.y - ww - 1, c.x + ww + 1, c.y + ww + 1); }
    }

    // ---------- 一格是什麼形 ----------
    // 回傳：'out' 紙外、'hub' 囟、'bone' 骨、'gate' 關（縫口，封著）、'road' 寬道、'water' 黑水、'tun' 細地道、'open' 空腔、'rock' 實心
    const gateCells = new Set(); for (const gt of gates) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = gt.x + dx, y = gt.y + dy; gateCells.add(x + ',' + y); }
    const SHAPES = ['out', 'hub', 'bone', 'gate', 'road', 'water', 'tun', 'open', 'rock'];
    function shapeAt(x, y) { const i = idx(x, y); if (i < 0) return 'out'; let v = shapeMemo[i]; if (v < 0) shapeMemo[i] = v = SHAPES.indexOf(shapeRaw(x, y)); return SHAPES[v]; }
    function shapeRaw(x, y) {
      if (!inPaper(x, y)) return 'out';
      const r = Math.hypot(x, y); if (r < HUB - 2) return 'hub';
      const gk2 = x + ',' + y;
      if (isBone(x, y)) return gateCells.has(gk2) ? 'gate' : 'bone';
      const list = buckets.get(bkey(Math.floor(x / B), Math.floor(y / B))); if (!list) return 'rock';
      let open = false, road = false, water = false, tun = false;
      for (const sh of list) {
        if (sh.t === 'blob') { if (!open && inBlob(sh, x, y)) open = true; }
        else if (sh.t === 'water') { if (Math.hypot(x - sh.x, (y - sh.y) * 1.25) < sh.w) water = true; }
        else if (segD(sh, x, y) < sh.h) { if (sh.t === 'road') road = true; else if (sh.t === 'tun') tun = true; else open = true; }
      }
      if (road) return 'road';
      if (!open && !tun) return 'rock';
      if (water && open) return 'water';
      return open ? 'open' : 'tun';
    }
    return { R, HUB, plateAt, isBone, shapeAt, gates, lairs, zones, crack, knots, roots, stats: { caves: zones.map(z => z.caves.length) } };
  }

  root.CH2_PLATES = { build, TWIST, HUB, STARTS, CAVE_FRAC, LAIR_R, GATE_R, ZONE_MID };
})(typeof window !== 'undefined' ? window : globalThis);

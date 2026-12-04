// util.js —— 基礎工具：整數哈希、可復現隨機數、梯度噪聲 (fbm)
// 所有模塊都掛在全局對象上（瀏覽器是 window，Node 測試時是 globalThis），不需要打包器。
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const U = {};

  // 二維整數哈希 → 32 位無符號整數。世界的一切"隨機"都由 (x, y, seed) 決定，因此可以無限、可復現。
  U.hash2 = function (x, y, seed) {
    let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(seed | 0, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return (h ^ (h >>> 16)) >>> 0;
  };
  U.rand2 = (x, y, seed) => U.hash2(x, y, seed) / 4294967296; // [0, 1)

  // mulberry32：小而快的可播種隨機數發生器
  U.mulberry32 = function (a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  U.lerp = (a, b, t) => a + (b - a) * t;
  U.clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  U.smoothstep = (e0, e1, x) => { const t = U.clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  U.key = (x, y) => x + ',' + y;
  U.unkey = (k) => { const i = k.indexOf(','); return [parseInt(k.slice(0, i), 10), parseInt(k.slice(i + 1), 10)]; };
  U.cheb = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
  U.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  U.sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

  // 經典 Perlin 風格梯度噪聲，輸出約在 [-0.71, 0.71]
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  function grad(ix, iy, seed, dx, dy) {
    const a = (U.hash2(ix, iy, seed) & 0xffff) / 65536 * Math.PI * 2;
    return Math.cos(a) * dx + Math.sin(a) * dy;
  }
  U.noise2 = function (x, y, seed) {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = x - x0, fy = y - y0;
    const u = fade(fx), v = fade(fy);
    const n00 = grad(x0, y0, seed, fx, fy);
    const n10 = grad(x0 + 1, y0, seed, fx - 1, fy);
    const n01 = grad(x0, y0 + 1, seed, fx, fy - 1);
    const n11 = grad(x0 + 1, y0 + 1, seed, fx - 1, fy - 1);
    return U.lerp(U.lerp(n00, n10, u), U.lerp(n01, n11, u), v);
  };

  // 分形布朗運動：疊加多個八度，歸一化到 [0, 1]，中心約 0.5
  U.fbm = function (x, y, seed, octaves, lac, gain) {
    octaves = octaves || 4; lac = lac || 2.0; gain = gain || 0.5;
    let amp = 1, freq = 1, sum = 0, norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * U.noise2(x * freq + i * 17.3, y * freq - i * 11.7, seed + i * 101);
      norm += amp; amp *= gain; freq *= lac;
    }
    return U.clamp((sum / norm) / 0.62 * 0.5 + 0.5, 0, 1);
  };

  // 真隨機：不走種子（天氣、雨澆燈這類「天意」用它）；有 crypto 就用 crypto
  U.trueRand = function () {
    const c = root.crypto;
    if (c && c.getRandomValues) { const a = new Uint32Array(1); c.getRandomValues(a); return a[0] / 4294967296; }
    return Math.random();
  };
  // v0.6.2：所有數值的計算精確到小數點後四位，只有顯示到畫面上才四捨五入
  U.r4 = function (x) { return Math.round(x * 1e4) / 1e4; };
  // v0.9.141 輕封的雜湊（cyrb53 的寫法，兩個 32 位合成十六個十六進位字）：存檔、成就、龍虎榜共用（v0.9.142）；disk.js 先載入，另抄一份同樣的
  U.seal = (str) => { let h1 = 0xdeadbeef ^ 41, h2 = 0x41c6ce57 ^ 41; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'); };
  // 八方扇區（v0.9.109 手柄定的；v0.9.182 觸控搖桿共用，從 pad.js 搬來）：正四方各 ±card（預設 27°，一方 54°）、斜四方各 ±(45° − card)（36°）——
  // 拇指往上推偏個十五到二十度很常見，平均八等分時一直斜著走。prev 是上一個扇區（0 東、1 東南、2 南……，y 往下為正），
  // 換向要離 prev 的中心多過它自己的半寬再加 hyst（弧度），免得在兩向的邊界上抖；角度差先取 2π 的餘數（v0.9.109 修的病根）
  U.SEC_V = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  U.sector8 = function (a, card) {
    const C = card === undefined ? Math.PI * 27 / 180 : card, q = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), ci = Math.round(q / (Math.PI / 2)), c = ci % 4, off = q - ci * Math.PI / 2;
    if (Math.abs(off) <= C) return c * 2;
    return (c * 2 + (off > 0 ? 1 : -1) + 8) % 8;
  };
  U.dir8 = function (x, y, dz, prev, hyst, card) {   // 搖桿 → 八方的扇區（推得不到 dz 回 null）
    const mag = Math.hypot(x, y); if (mag < dz) return null;
    const C = card === undefined ? Math.PI * 27 / 180 : card, a = Math.atan2(y, x);
    if (prev !== null && prev !== undefined) { const c = prev * Math.PI / 4; let d = Math.abs(a - c) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; if (d < (prev % 2 ? Math.PI / 4 - C : C) + (hyst || 0)) return prev; }
    return U.sector8(a, C);
  };
  root.U = U;
})();

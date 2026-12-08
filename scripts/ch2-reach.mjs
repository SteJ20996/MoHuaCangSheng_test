// v0.10.48 自查：紙背三塊走不走得通（ch2/plates.js 動到生成時跑）
// 照 back.js 的 layout() 排要地（若木之根、三角的結；地縫照共工地界的鏡像取近似，差幾格），把兩道關都當開著，
// 從地縫灌水，查走不走得到：三個大廳、兩道關、東北／東南／西南的結、各塊的若木之根；v0.10.118 起另查每個結在同一塊紙上有一棵若木（不在骨裡、走得到）。
// 用法：node scripts/ch2-reach.mjs [幾個種子，預設 12] [從哪個種子起，預設 1]；有一個走不通就以 1 結束。
// 原本（v0.10.39–v0.10.47）寬道畫過骨就斷，十六個種子有七個從地縫走不到關或結。
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
globalThis.tr = (a) => a; globalThis.tn = (a) => a; globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.location = { search: '' };
for (const f of ['src/util.js', 'src/glyphs.js']) (0, eval)(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const G = globalThis.G; G.setGen(G.GEN_NEW);
new Function('window', 'globalThis', fs.readFileSync(path.join(ROOT, 'ch2/plates.js'), 'utf8'))(globalThis, globalThis);
const P = globalThis.CH2_PLATES, KNOT_IN = 0.92, KNOTS = { NE: [1, -1], SW: [-1, 1], SE: [1, 1] };   // 照 ch2/back.js 的 KNOTS、KNOT_IN
const n = +(process.argv[2] || 12), s0 = +(process.argv[3] || 1);
let bad = 0;
for (let seed = s0; seed < s0 + n; seed++) {
  const t0 = Date.now(), R0 = G.WORLD_R, zs = G.zones(seed), z = (zs.list || zs).find(o => o.id === '共工');
  const roots = G.gateNet(seed).list.filter(o => o.type === 'land' && !o.home).map(o => [-o.x, o.y]);
  const knots = {}; for (const id in KNOTS) knots[id] = [Math.round(-KNOTS[id][0] * R0 * KNOT_IN), Math.round(KNOTS[id][1] * R0 * KNOT_IN)];
  const crack = [-z.x - 3, z.y + 7];   // 地縫：地上那道的鏡像（照共工地界取近似）
  const B = P.build(seed, { crack, roots, knots }), R = B.R + 4, N = 2 * R + 1, id = (x, y) => (y + R) * N + (x + R);
  const ok = (x, y) => { const s = B.shapeAt(x, y); return s === 'road' || s === 'open' || s === 'tun' || s === 'water' || s === 'gate'; };
  const near = (p) => { for (let r = 0; r <= 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (ok(p[0] + dx, p[1] + dy)) return [p[0] + dx, p[1] + dy]; return null; };
  const seen = new Uint8Array(N * N), q = new Int32Array(N * N); let h = 0, t = 0;
  const st = near(crack); if (st) { q[t++] = id(st[0], st[1]); seen[q[0]] = 1; }
  while (h < t) {
    const i = q[h++], x = (i % N) - R, y = ((i / N) | 0) - R;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (Math.abs(X) >= R || Math.abs(Y) >= R || !ok(X, Y)) continue;
      if (dx && dy && !ok(x + dx, y) && !ok(x, y + dy)) continue;   // 斜走不切牆角（照遊戲）
      const j = id(X, Y); if (seen[j]) continue; seen[j] = 1; q[t++] = j;
    }
  }
  const reach = (p, rad) => { for (let r = 0; r <= rad; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = p[0] + dx, Y = p[1] + dy; if (Math.abs(X) < R && Math.abs(Y) < R && seen[id(X, Y)]) return true; } return false; };
  const out = { crack: !!st, lair0: reach(B.lairs[0], 6), lair2: reach(B.lairs[2], 6), lair1: reach(B.lairs[1], 6), gates: B.gates.length === 2 };
  for (const gt of B.gates) out['g' + gt.a + '-' + gt.b] = reach([gt.x, gt.y], 4);
  for (const k in knots) out[k] = reach(knots[k], 3);
  const rs = roots.filter(r => B.shapeAt(r[0], r[1]) !== 'bone'), rr = rs.filter(r => reach(r, 3)).length;
  const far = [];   // v0.10.118 結的那棵若木（back.js 的 layout()）：要在同一塊紙上、不在骨裡，而且走得到；3600 的紙上記下最遠的
  for (const k in knots) { const [x, y] = knots[k], pk = B.plateAt(x, y); let best = null, bd = Infinity; for (const r of roots) { if (B.plateAt(r[0], r[1]) !== pk || B.isBone(r[0], r[1])) continue; const d = Math.hypot(r[0] - x, r[1] - y); if (d < bd) { bd = d; best = r; } } out['root' + k] = !!best && reach(best, 3); if (best) far.push(k + ' ' + Math.round(bd)); }
  const good = Object.values(out).every(Boolean); if (!good) bad++;
  console.log((good ? 'ok  ' : 'BAD ') + seed, JSON.stringify(Object.fromEntries(Object.entries(out).filter(([, v]) => !v))), 'roots ' + rr + '/' + rs.length, 'knot→root ' + far.join(' '), (Date.now() - t0) + 'ms');
}
console.log(bad ? 'FAILED ' + bad + ' of ' + n : 'ALL ' + n + ' PASSED');
process.exit(bad ? 1 : 0);

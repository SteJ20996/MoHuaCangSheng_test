// 多種子生成檢查：每座島都要「玩得下去」——出生點走得到基本資源、八處地標都在且走得到、五塊碑漲潮也走得到（v0.8.9）、漠島有綠洲雪島有溫泉（v0.8.9）、
// 山裡有煤有鐵、燈塔只有退潮走得到；v0.7 起另查：原本的陸地一格不動、陸地平均多四成五、外島五種都有。
// v0.8.4 起另查四方地界：陸的島心方圓 r 格都走得上去、上得了岸；水的方圓 r 格都是水、洞庭開得進船；不周山方圓 solid 格（v0.8.5 起 102）都是陸地、盆地走得出缺口。
// v0.8.27 起三個生成版本都查（第三版是大陸與島：陸地三成五到四成五、傳送點網的間距與地界外圈、一千二百格以上的陸塊）。
// v0.8.26 起兩個生成版本都查（舊存檔第一版、新開的島第二版）：第二版另查孤嶼——每座的中心是陸地、不碰本島方框外島地界與戰場；本島兩版一格不差；印整張紙的陸地比例。
// 不用瀏覽器，直接在 Node 裡載入 util／glyphs／world。
// 用法：node scripts/gen-check.mjs [種子數=40] [起始種子=1] [生成版本=5；all 五版都查]
import vm from 'node:vm';
import fs from 'node:fs';
for (const f of ['util', 'glyphs', 'calendar', 'world']) vm.runInThisContext(fs.readFileSync(new URL('../src/' + f + '.js', import.meta.url), 'utf8'), { filename: f + '.js' });
const G = globalThis.G, World = globalThis.World, DB = G.DB, DAY = World.DAY;
// v0.9.5：舊存檔讀進來一律搬到第四版（1600×1600 的紙），遊戲裡只剩第四版；預設只查第四版，第四個參數給 all 四版都查、給數字只查那一版
// v0.9.91：正式版用第五版（2400×2400 的紙）、試玩照舊第四版；預設查這兩版，all 五版都查
const N = +process.argv[2] || 40, S0 = +process.argv[3] || 1, GENS = process.argv[4] === 'all' ? [1, 2, 3, 4, 5, 7, 8] : process.argv[4] ? [+process.argv[4]] : [8, 7, 5];   // v0.9.202：新開的局第八版（3600 的紙），第七版、第五版的存檔照舊   // v0.9.137：新開的局第七版、第五版的存檔照舊
// v0.4 起島的面積加倍：可達範圍與礦的下限跟著加倍
const NEED = { '木林森': 30, '草': 60, '石山磊': 20, '礫': 8, '棉': 6, '麻': 3, '果': 4 }, ORE = { '煤': 32, '鐵': 32 }, REACH = 3000;
let bad = 0, sumOld = 0, sumNew = 0, gen = 1;

function reach(w, sp, dig) {      // 從出生點能走到的格子（用遊戲自己的 walkable，所以潮汐算在內）；dig 時山石礦也算能過（有鎬）
  const seen = new Set([sp.x + ',' + sp.y]), q = [[sp.x, sp.y]], R = G.HOME_R + 10;   // v0.7 島擴了，照本島的範圍
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (seen.has(k) || Math.abs(nx) > R || Math.abs(ny) > R) continue;
      if (w.walkable(nx, ny) || (dig && '山磊煤鐵'.indexOf(w.get(nx, ny)) >= 0)) { seen.add(k); q.push([nx, ny]); }
    }
  }
  return seen;
}
function touches(set, x0, y0, w0, h0) {   // 可達集合是否貼著這塊地標
  for (let j = -1; j <= h0; j++) for (let i = -1; i <= w0; i++) if (set.has((x0 + i) + ',' + (y0 + j))) return true;
  return false;
}
// v0.8.4 四方地界
const DIRS = { '青龍': [1, 0], '修蛇': [1, 0], '白虎': [-1, 0], '封豨': [-1, 0], '朱雀': [0, 1], '大風': [0, 1], '玄武': [0, -1], '共工': [-1, -1] };
let zoneStat = { forced: 0, merged: 0 }, landStat = { share: 0, sk: 0 };
const homeRef = {};   // 第一版的本島（v0.8.26：第二版要一格不差）
const wet = (t) => DB[t].kind === 'water', walk = (t) => DB[t].walk > 0 && !wet(t);
function zoneProbs(seed, probs) {
  const zs = G.zones(seed);
  if (zs.length !== 8) probs.push('地界只有 ' + zs.length + ' 處');
  for (const z of zs) {
    const tag = '地界「' + z.name + '」', [ux, uy] = DIRS[z.id], T = (x, y) => G.baseTile(x, y, seed);
    if (z.forced) { zoneStat.forced++; probs.push(tag + '找不到外島碰不到的海，壓上去了'); }
    if (ux * z.x + uy * z.y < 0.6 * Math.hypot(z.x, z.y) * Math.hypot(ux, uy)) probs.push(tag + '不在' + (z.id === '共工' ? '西北' : '該在的方位') + '（' + z.x + ', ' + z.y + '）');
    if (Math.max(Math.abs(z.x), Math.abs(z.y)) + z.ext > G.WORLD_R || Math.max(Math.abs(z.x), Math.abs(z.y)) - z.ext < 170) probs.push(tag + '出了紙或碰到本島');
    for (const o of zs) if (o !== z && Math.hypot(z.x - o.x, z.y - o.y) < z.ext + o.ext) probs.push(tag + '和「' + o.name + '」疊在一起');
    const R = z.solid, reefKeys = new Set(z.type === 'deep' ? G.reefs(seed).flat().map(([x, y]) => x + ',' + y) : []); let bad = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > R * R) continue; const t = T(z.x + dx, z.y + dy);
      if (z.type === 'land' ? !walk(t) : z.type === 'peak' ? wet(t) : !wet(t) && !(z.type === 'deep' && reefKeys.has((z.x + dx) + ',' + (z.y + dy)))) bad++;   // 龍淵那一圈小礁（v0.8.24）不算
    }
    if (bad) probs.push(tag + '方圓 ' + R + ' 格裡有 ' + bad + ' 格不是' + (z.type === 'land' ? '走得上去的陸地' : z.type === 'peak' ? '陸地' : '水'));
    if (z.type === 'deep' && T(z.x, z.y) !== '淼') probs.push(tag + '中心不是深水');
    if (z.type === 'deep') {   // v0.8.24 龍淵的小礁：每個四到十格，都在十五到二十格那一圈，每個至少有一格放得了灶鼎；v0.8.25 起二到五個、彼此隔五格水
      const rs = G.reefs(seed); zoneStat.reefs = (zoneStat.reefs || 0) + rs.length;
      if (rs.length < G.REEF_MIN || rs.length > G.REEF_MAX) probs.push(tag + '小礁有 ' + rs.length + ' 個');
      rs.forEach((cells, i) => {
        if (cells.length < G.REEF_AREA[0] || cells.length > G.REEF_AREA[1]) probs.push(tag + '第 ' + (i + 1) + ' 個小礁 ' + cells.length + ' 格');
        if (cells.some(([x, y]) => { const d = Math.hypot(x - z.x, y - z.y); return d < G.REEF_RING[0] || d > G.REEF_RING[1]; })) probs.push(tag + '第 ' + (i + 1) + ' 個小礁出了那一圈');
        if (!cells.some(([x, y]) => { const k = G.DB[T(x, y)].kind; return k === 'ground' || k === 'plant'; })) probs.push(tag + '第 ' + (i + 1) + ' 個小礁沒有放得了灶鼎的地');
        rs.forEach((o, j) => { if (j > i && cells.some(([x, y]) => o.some(([u, v]) => Math.max(Math.abs(x - u), Math.abs(y - v)) <= G.REEF_GAP))) probs.push(tag + '第 ' + (i + 1) + '、' + (j + 1) + ' 個小礁隔不到五格水'); });
      });
    }
    // 走得通：陸的從島心走到岸邊（貼著水的格子）；洞庭從外海開方舟（三乘三都是水）進到湖心
    const ext = z.ext + 4, inside = (x, y) => (x - z.x) ** 2 + (y - z.y) ** 2 <= ext * ext;
    if (z.type === 'land' || z.type === 'peak') {
      const seen = new Set([z.x + ',' + z.y]), q = [[z.x, z.y]]; let shore = false;
      while (q.length && !shore) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (seen.has(k) || !inside(nx, ny)) continue; const t = T(nx, ny); if (wet(t) && t !== '湖' && t !== '池' && t !== '川') { shore = true; break; } if (walk(t)) { seen.add(k); q.push([nx, ny]); } } }
      if (!shore) probs.push(tag + '從島心走不到海邊');
      if (z.type === 'peak') { let m = 0; for (const isl of G.isles(seed)) if (Math.hypot(isl.cx - z.x, isl.cy - z.y) < z.ext + isl.R * 1.25) m++; zoneStat.merged += m; }
    }
    if (z.type === 'lake') {
      const open = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!wet(T(x + i, y + j))) return false; return true; };
      const sx = z.x + ext - 2, seen = new Set([sx + ',' + z.y]), q = [[sx, z.y]]; let core = false;
      if (!open(sx, z.y)) probs.push(tag + '外面不是開闊的海');
      while (q.length && !core) { const [x, y] = q.pop(); if (Math.hypot(x - z.x, y - z.y) < 10) { core = true; break; } for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (seen.has(k) || !inside(nx, ny)) continue; seen.add(k); if (open(nx, ny)) q.push([nx, ny]); } }
      if (!core) probs.push(tag + '方舟開不進湖心');
    }
  }
}
// v0.9.202 第八版（3600 的紙）：紙 3600；八處地界與不周山照 3600 的紙擺——同一個種子，每一處的座標是第七版的一倍半（照比例放大，差不到兩格）；
//   方位、不出紙、不碰本島、不相疊、不周山四周照舊由 zoneProbs 查。外圈（2400 那塊以外）陸上的地域至少十塊、四種以上
const zones7 = {}, ringStat = { n: 0 };
function gen8Probs(seed, probs) {
  if (gen !== 8) return;
  if (G.WORLD_R !== 1800) probs.push('第八版的紙半寬是 ' + G.WORLD_R + '（要 1800）');
  const k = G.WORLD_R / 1200, z7 = zones7[seed] || {};
  for (const z of G.zones(seed)) { const o = z7[z.id]; if (o && Math.max(Math.abs(z.x - o.x * k), Math.abs(z.y - o.y * k)) > 2) probs.push('地界「' + z.name + '」沒照 3600 的紙擺：(' + z.x + ', ' + z.y + ')，第七版 (' + o.x + ', ' + o.y + ')'); }
  const IN = Math.ceil(G.WORLD_R / G.ISLE_CELL), kinds = new Set(); let ring = 0;
  for (let cj = -IN; cj < IN; cj++) for (let ci = -IN; ci < IN; ci++) { const st = G.siteAt(ci, cj, seed); if (st.onLand && Math.max(Math.abs(st.cx), Math.abs(st.cy)) > 1200) { ring++; kinds.add(st.kind); } }
  ringStat.n += ring; ringStat.five = (ringStat.five || 0) + (kinds.size === 5 ? 1 : 0);   // 五種都有（整張紙的五種另由 siteFix 保證、底下「外島」那一項查）；外圈只有三十塊上下，缺一種火山（一成四）偶爾會有，不算錯
  if (ring < 10 || kinds.size < 4) probs.push('外圈陸上的地域只有 ' + ring + ' 塊、' + [...kinds].join('') + ' 幾種');
}
// v0.9.203 遁門（第八版）：陸上每個地域（中心在陸上的）一棵、走得出去（四十格或碰到外海）；岸邊的海津最多三十處、兩兩至少 GATE_SEA_MIN，
//   站的那一格是走得上去的陸地（不是灘）、面前的三乘三都是海（放得下船）、津就在站的那一格旁邊；名字照種子排好、都是古籍地名、不重複
const gateStat = { land: [], shore: [], ring: [], ringLand: [], ringStuck: 0, far: 0, named: [] };
function gate8Probs(seed, gs, probs) {
  const IN = Math.ceil(G.WORLD_R / G.ISLE_CELL), sites = [];
  for (let cj = -IN; cj < IN; cj++) for (let ci = -IN; ci < IN; ci++) { const st = G.siteAt(ci, cj, seed); if (st.onLand) sites.push(st); }
  const land = gs.filter(g => g.type === 'land' && !g.home && !g.ring), shore = gs.filter(g => g.type === 'shore'), ring = gs.filter(g => g.ring);
  gateStat.land.push(land.length); gateStat.shore.push(shore.length); gateStat.ring.push(ring.length); gateStat.named.push(G.massTop(seed).size);
  const ringLand = ring.filter(g => g.type === 'land'); gateStat.ringLand.push(ringLand.length); gateStat.far += (G.gateNet(seed).skip || {}).far || 0;
  const wk = (t) => DB[t] && DB[t].walk > 0 && DB[t].kind !== 'water';
  const outOk = (x0, y0) => { const seen = new Set([x0 + ',' + y0]), q = [[x0, y0]];   // 灌水：走得出四十格，或碰到外海（不是大陸、不是地界的水）
    for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (seen.has(k)) continue; seen.add(k); const t = G.baseTile(nx, ny, seed); if (wet(t) && !G.contLand(nx, ny, seed) && !G.zoneAt(nx, ny, seed)) return true; if (!wk(t)) continue; if (Math.hypot(nx - x0, ny - y0) >= 40) return true; q.push([nx, ny]); } }
    return false; };
  const ringOut = new Map(ringLand.map(g => [g.id, outOk(g.x + 1, g.y)])); for (const g of ringLand) if (!ringOut.get(g.id)) gateStat.ringStuck++;   // 地界外那一圈落在陸上的（照第七版以前的擺法），走不出去的只記數
  for (const st of sites) { const g = land.concat(ringLand.filter(o => ringOut.get(o.id))).find(o => G.regionAt(o.x, o.y, seed).id === st.id); if (!g) { probs.push('陸上的地域 ' + st.id + ' 沒有遁門'); continue; } }   // 地界外那一圈落在這個地域的陸上、走得出去，也算這個地域的那一棵
  for (const g of land) {
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; if (!wk(G.natTile(g.x + i, g.y + j, seed))) { probs.push('遁門 ' + g.id + ' 四周有走不上去的格子'); i = j = 2; } }
    if (!wk(G.natTile(g.x, g.y, seed))) probs.push('遁門 ' + g.id + ' 擺在「' + G.natTile(g.x, g.y, seed) + '」上');
    if (!outOk(g.x + 1, g.y)) probs.push('遁門 ' + g.id + ' 走不出去');
  }
  if (shore.length > G.GATE_SHORE_MAX) probs.push('海津有 ' + shore.length + ' 處（最多 ' + G.GATE_SHORE_MAX + '）');
  if (!shore.length) probs.push('沒有岸邊的海津');
  for (const g of shore) {
    const [sx, sy] = g.stand, [fx, fy] = g.face, ts = G.natTile(sx, sy, seed);
    if (Math.abs(fx) + Math.abs(fy) !== 1 || Math.max(Math.abs(sx - g.x), Math.abs(sy - g.y)) !== 1) probs.push('海津 ' + g.id + ' 站的地方或面向不對');
    if (!wk(ts) || ts === '灘') probs.push('海津 ' + g.id + ' 站的那一格是「' + ts + '」');
    if (!wk(G.natTile(g.x, g.y, seed)) || G.baseTile(g.x, g.y, seed) !== '津') probs.push('海津 ' + g.id + ' 不在岸上的陸地（' + G.natTile(g.x, g.y, seed) + '）');
    let wet9 = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const t = G.natTile(sx + 2 * fx + i, sy + 2 * fy + j, seed); if (t === '淼' || t === '水') wet9++; }
    if (wet9 < 9) probs.push('海津 ' + g.id + ' 面前三乘三只有 ' + wet9 + ' 格是海（放不下船）');
    if (!outOk(sx - fx, sy - fy) && !outOk(sx, sy)) probs.push('海津 ' + g.id + ' 從岸上走不出去');
    for (const o of shore) if (o !== g && o.id < g.id && Math.hypot(o.x - g.x, o.y - g.y) < G.GATE_SEA_MIN) probs.push('海津 ' + o.id + '、' + g.id + ' 太近');
  }
  if (gs.some(g => g.type === 'sea' && !g.ring)) probs.push('還有擺在海上的海津（地界外那一圈以外）');
  { const N = G.gateNames(seed), P = G.namePools(seed), vals = [];
    for (const g of gs) { if (g.home || g.ring) continue; const nm = N[g.id], pool = g.type === 'land' ? 'land' : 'sea'; if (!nm) { probs.push('遁門 ' + g.id + ' 沒排名字'); continue; } vals.push(nm); if (G.NAME_LIST[pool].indexOf(nm) < 0 || P[pool].indexOf(nm) < 0) probs.push('遁門 ' + g.id + ' 的名字「' + nm + '」不在' + pool + '那一池'); }
    if (new Set(vals).size !== vals.length) probs.push('遁門的名字有重複'); }
}
function gen3Probs(seed, probs) {   // v0.8.27 第三版：陸地比例（不連外海、二百格以下的小水算陸）、陸塊、傳送點網、地域
  const ST = 10, W = Math.ceil(2 * G.WORLD_R / ST), wt = new Uint8Array(W * W), lab = new Int32Array(W * W), q = new Int32Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) wt[j * W + i] = wet(G.natTile(-G.WORLD_R + i * ST, -G.WORLD_R + j * ST, seed)) ? 1 : 0;
  let sea = 0;
  for (let k0 = 0; k0 < W * W; k0++) { if (!wt[k0] || lab[k0]) continue; let qh = 0, qt = 0, edge = false; q[qt++] = k0; lab[k0] = 1;
    while (qh < qt) { const k = q[qh++], i = k % W, j = (k - i) / W; if (!i || !j || i === W - 1 || j === W - 1) edge = true; for (const nk of [i > 0 ? k - 1 : -1, i < W - 1 ? k + 1 : -1, j > 0 ? k - W : -1, j < W - 1 ? k + W : -1]) if (nk >= 0 && wt[nk] && !lab[nk]) { lab[nk] = 1; q[qt++] = nk; } }
    if (edge || qt * ST * ST > 200) sea += qt; }
  const share = 1 - sea / (W * W); landStat.share += share;
  const band = gen >= 7 ? [0.28, 0.30] : [0.35, 0.45];   // v0.9.202 第八版也是   // v0.9.137 使用者定：第七版整張紙的陸地兩成八到三成
  if (share < band[0] || share > band[1]) probs.push('陸地佔 ' + (share * 100).toFixed(1) + '%（要' + Math.round(band[0] * 100) + '%到' + Math.round(band[1] * 100) + '%）');
  const big = G.masses(seed).list.filter(m => m.area > G.MASS_MIN && !m.home && !m.zone); landStat.masses = (landStat.masses || 0) + big.length;
  if (big.length < 5) probs.push('' + G.MASS_MIN + ' 格以上的陸塊只有 ' + big.length + ' 塊');
  const gs = G.gateNet(seed).list; landStat.gates = (landStat.gates || 0) + gs.length;
  if (!gs.some(g => g.home)) probs.push('原點附近沒有傳送點');
  if (gen >= 8) gate8Probs(seed, gs, probs); else {   // v0.9.203 第八版的遁門另查（一個地域一棵、海津在岸邊）；第七版以前照舊查間距
  let pair = 0, far = 0;
  for (const a of gs) { let nd = Infinity; for (const b of gs) if (a !== b) { const d = Math.hypot(a.x - b.x, a.y - b.y); nd = Math.min(nd, d); if (a.id < b.id && d < (a.type === 'sea' && b.type === 'sea' ? G.GATE_SEA_MIN : G.GATE_LAND_MIN)) pair++; }
    if (nd > (a.type === 'sea' ? G.GATE_SEA_MAX : G.GATE_LAND_MAX)) far++;
    const t = G.natTile(a.x, a.y, seed); if (a.type === 'land' ? !walk(t) : t !== '淼' && t !== '水') probs.push('傳送點 ' + a.id + ' 擺在「' + t + '」上');
    if (a.type === 'land' && !a.home) { const m = G.massAt(a.x, a.y, seed); if (!m || m.area <= G.MASS_MIN) probs.push('傳送點 ' + a.id + ' 不在一千二百格以上的陸塊上'); } }
  if (pair) probs.push(pair + ' 對傳送點太近');
  if (far) probs.push(far + ' 個傳送點最近的一個太遠'); }
  for (const z of G.zones(seed)) { const T = G.zoneTerr(z), n = gs.filter(g => { const d = Math.hypot(g.x - z.x, g.y - z.y); return d >= T && d <= T + G.GATE_RING; }).length; if (n < 1 || n > G.GATE_RING_MAX) probs.push('「' + z.name + '」外圈有 ' + n + ' 個傳送點'); if (gs.some(g => Math.hypot(g.x - z.x, g.y - z.y) < T)) probs.push('「' + z.name + '」的地界裡有傳送點'); }
  { const P = G.namePools(seed), all = P.mass.concat(P.land, P.sea);   // v0.8.28 地名池：陸塊、陸上、海上各比這張紙上要取名的多，三池不重複
    for (const k of ['mass', 'land', 'sea']) if (P[k].length < P.counts[k] + 12) probs.push('地名池「' + k + '」' + P[k].length + ' 個，要取名的有 ' + P.counts[k] + ' 個');
    if (new Set(all).size !== all.length) probs.push('地名池有重複的名字');
    if (gen >= 8) { for (const k of ['mass', 'land', 'sea']) if (P[k].some(n => G.NAME_LIST[k].indexOf(n) < 0)) probs.push('地名池「' + k + '」有不是古籍地名的（字頭配字尾）');   // v0.9.203
      if (P.counts.mass !== G.massTop(seed).size || P.counts.mass > G.MASS_TOP) probs.push('要取名的陸塊 ' + P.counts.mass + ' 塊（只取最大的 ' + G.MASS_TOP + ' 塊）'); } }
  const rg = G.isles(seed); if (!rg.some(i => i.kind === '火')) probs.push('沒有火山的地域（畢方）'); if (!rg.some(i => i.cx < -300)) probs.push('西邊沒有陸上的地域（鑿齒）');
}
// v0.9.204 字民的村變三座（docs/DAILY.md〈二百八十〉）：外面兩座照種子挑（G.cunPair）——兩座都挑得到、一近一遠、方向至少差九十度、不在本島與地界那塊陸地、
//   整座村（七乘七連外圍兩格）都是大陸上走得上去的地、離地界與外一圈、遁門、綠洲溫泉、鄧林夠遠、從村心走得出去
const cunStat = { near: [], far: [], apart: [], same: 0, wideNear: 0, wideFar: 0 };
function cunProbs(seed, probs) {
  if (gen < 3 || gen === 6) return;
  const [a, b] = G.cunPair(seed), R = G.WORLD_R; if (!a || !b) { probs.push('外面的村只挑到 ' + [a, b].filter(Boolean).length + ' 座'); return; }
  const wk = (t) => { const d = G.DB[t]; return !!d && d.walk > 0 && d.kind !== 'water' && d.kind !== 'object' && d.kind !== 'place' && !d.bog && !d.spring; };
  for (const [c, nm, band] of [[a, '近的村', G.CUN_NEAR], [b, '遠的村', G.CUN_FAR]]) {
    const tag = nm + '（' + c.cx + ', ' + c.cy + '）', m = G.massAt(c.cx, c.cy, seed);
    if (c.d < band[0] * R || c.d > band[1] * R) { if (nm === '近的村') cunStat.wideNear++; else cunStat.wideFar++; }   // 那一圈裡挑不到、照序放寬（cunPair 的退路，小一點的紙上會有），記數不算錯
    if (!m || m.home || m.zone) probs.push(tag + '在本島或地界那塊陸地上');
    let bad = 0; const h = (G.CUN_FOOT >> 1) + G.CUN_PAD; for (let j = -h; j <= h; j++) for (let i = -h; i <= h; i++) { const x = c.cx + i, y = c.cy + j; if (!G.contLand(x, y, seed) || G.zoneAt(x, y, seed) || !wk(G.natTile(x, y, seed))) bad++; }
    if (bad) probs.push(tag + '的範圍有 ' + bad + ' 格不是大陸上走得上去的地');
    for (const z of G.zones(seed)) if (Math.hypot(c.cx - z.x, c.cy - z.y) <= Math.max(z.ext, z.ground || 0) + G.GATE_RING + G.CUN_ZONE) probs.push(tag + '離地界「' + z.name + '」太近');
    for (const g of G.gateNet(seed).list) if (Math.hypot(c.cx - g.x, c.cy - g.y) <= G.CUN_GATE) probs.push(tag + '離遁門 ' + g.id + ' 太近');
  }
  let ap = Math.abs(a.a - b.a); if (ap > Math.PI) ap = Math.PI * 2 - ap; ap = Math.round(ap * 180 / Math.PI);
  if (ap < 60) probs.push('外面兩座村的方向只差 ' + ap + ' 度');
  cunStat.near.push(Math.round(a.d)); cunStat.far.push(Math.round(b.d)); cunStat.apart.push(ap); if (a.mass === b.mass) cunStat.same++;
}
let dengStat = { n: 0, tang: 0, wells: 0, depth: 0 };
function dengProbs(seed, probs) {   // v0.9.201 大漠（第七版起）：每塊陸上的大漠地域都有鄧林——林子的中心是樹、從林子走得出去（四十格內灌水碰得到外圈）；保證有的那一處綠洲池邊一到三棵沙棠
  if (gen < 7) { if (G.dengs(seed).length) probs.push('第' + gen + '版不該有鄧林'); return; }
  const wk = (t) => DB[t] && DB[t].walk > 0 && DB[t].kind !== 'water';
  for (const { site, deng } of G.dengs(seed)) {
    dengStat.n++; const tag = '大漠地域 ' + site.id;
    if (!deng) { probs.push(tag + '沒有鄧林'); continue; }
    if ('林木'.indexOf(G.baseTile(deng.x, deng.y, seed)) < 0) probs.push(tag + '的鄧林中心是「' + G.baseTile(deng.x, deng.y, seed) + '」');
    { const R = 40, seen = new Set([deng.x + ',' + deng.y]), q = [[deng.x, deng.y]]; let out = false;   // 從林心灌水（樹也走得過），碰到四十格那一圈就算走得出去；v0.9.202 碰到外海（不是大陸、不是地界的水）也算——開船就到得了（照 dengOf 放寬的那一步）
      while (q.length && !out) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (seen.has(k)) continue; const t = G.baseTile(nx, ny, seed); if (wet(t) && !G.contLand(nx, ny, seed) && !G.zoneAt(nx, ny, seed)) { out = true; break; } if (!wk(t)) continue; if (Math.hypot(nx - deng.x, ny - deng.y) >= R) { out = true; break; } seen.add(k); q.push([nx, ny]); } }
      if (!out) probs.push(tag + '的鄧林走不出去（灌了 ' + seen.size + ' 格）'); }
    const wl = G.isleWell(site, seed);
    if (G.contLand(wl.x, wl.y, seed) && G.baseTile(wl.x, wl.y, seed) === '池') { dengStat.wells++; let n = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (G.baseTile(wl.x + dx, wl.y + dy, seed) === '棠') n++;
      if (n < 1 || n > 3) probs.push(tag + '的綠洲邊有 ' + n + ' 棵沙棠'); else dengStat.tang++; }
  }
}
function skerryProbs(seed, probs) {   // v0.8.26 孤嶼（只有第二版）
  const sk = G.skerries(seed), zs = G.zones(seed), isl = G.isles(seed); landStat.sk += sk.length;
  if (gen < 2) { if (sk.length) probs.push('第一版不該有孤嶼（有 ' + sk.length + ' 座）'); return; }
  if (sk.length < (gen >= 3 ? 100 : 1000)) probs.push('孤嶼只有 ' + sk.length + ' 座');
  let center = 0, home = 0, near = 0, zone = 0;
  for (const it of sk) {
    const t0 = G.baseTile(it.cx, it.cy, seed);   // 島心是陸地；泉嶼的島心是池，池邊一圈要有陸地
    if (it.kind === '泉' ? t0 !== '池' || ![[3, 0], [-3, 0], [0, 3], [0, -3]].some(([dx, dy]) => !wet(G.baseTile(it.cx + dx, it.cy + dy, seed))) : wet(t0)) center++;
    if (Math.max(Math.abs(it.cx), Math.abs(it.cy)) - it.r - G.SKERRY_SHOAL <= G.HOME_R + 10) home++;
    if (gen >= 3 ? [[0, 0], [it.r + 5, 0], [-it.r - 5, 0], [0, it.r + 5], [0, -it.r - 5]].some(([dx, dy]) => G.contLand(it.cx + dx, it.cy + dy, seed)) : isl.some(o => Math.hypot(it.cx - o.cx, it.cy - o.cy) < o.R * 1.25 + it.r + G.SKERRY_SHOAL)) near++;
    if (zs.some(z => Math.hypot(it.cx - z.x, it.cy - z.y) < Math.max(z.ext, z.ground || 0) + it.r + G.SKERRY_SHOAL)) zone++;
  }
  if (center) probs.push(center + ' 座孤嶼的島心是水（泉嶼是池邊沒有陸地）');
  if (home) probs.push(home + ' 座孤嶼碰到本島');
  if (near) probs.push(near + ' 座孤嶼貼進' + (gen >= 3 ? '大陸' : '外島的範圍'));
  if (zone) probs.push(zone + ' 座孤嶼進了地界或戰場');
}
if (GENS.indexOf(8) >= 0) { G.setGen(7); for (let seed = S0; seed < S0 + N; seed++) { zones7[seed] = {}; for (const z of G.zones(seed)) zones7[seed][z.id] = { x: z.x, y: z.y }; } }   // v0.9.202 第八版的地界照第七版放大一倍半
for (const g of GENS) {
const t0 = Date.now();
gen = G.setGen(g); sumOld = 0; sumNew = 0; zoneStat = { forced: 0, merged: 0 }; landStat = { share: 0, sk: 0 };
console.log('—— 第' + '一二三四五六七八'.charAt(gen - 1) + '版生成（' + ['舊存檔', 'v0.8.26 開的存檔', 'v0.8.27 開的存檔', '試玩（1600 的紙）', '第五版的存檔（2400 的紙）', '試玩（600 的紙）', '第七版的存檔（2400 的紙，陸地兩成八到三成）', '正式版新開的島（3600 的紙，地界照 3600 擺，陸地兩成八到三成）'][gen - 1] + '，紙 ' + G.WORLD_R * 2 + '）——');
for (let seed = S0; seed < S0 + N; seed++) {
  const w = new World(seed), sp = w.findSpawn(), probs = [];
  if (w.places.length !== 8) probs.push('地標只有 ' + w.places.length + ' 處');
  w.time = DAY * 0.5; const low = reach(w, sp);
  w.time = DAY * 0.83; const high = reach(w, sp);
  if (low.size < REACH) probs.push('退潮可達範圍只有 ' + low.size + ' 格');
  // 可達範圍裡的資源（看底稿加差異層，灘以退潮算）
  const cnt = {}; for (const k of low) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = w.raw(x + dx, y + dy); for (const g in NEED) if (g.indexOf(c) >= 0) cnt[g] = (cnt[g] || 0) + 1; } }
  for (const g in NEED) if ((cnt[g] || 0) < NEED[g]) probs.push('可達的「' + g + '」只有 ' + (cnt[g] || 0) + '（要 ' + NEED[g] + '）');
  w.time = DAY * 0.5; const dug = reach(w, sp, true); for (const k of dug) { const c = w.raw(...k.split(',').map(Number)); if (ORE[c] !== undefined) cnt[c] = (cnt[c] || 0) + 1; }
  for (const g in ORE) if ((cnt[g] || 0) < ORE[g]) probs.push('挖得到的「' + g + '」只有 ' + (cnt[g] || 0) + '（要 ' + ORE[g] + '）');
  for (const pl of w.places) {
    const ok = pl.id === 'deng' ? touches(low, pl.x, pl.y, pl.w, pl.h) && !touches(high, pl.x, pl.y, pl.w, pl.h) : touches(low, pl.x, pl.y, pl.w, pl.h);
    if (!ok) probs.push(pl.id === 'deng' ? '燈塔不是「只有退潮走得到」（退潮 ' + touches(low, pl.x, pl.y, pl.w, pl.h) + '，漲潮 ' + touches(high, pl.x, pl.y, pl.w, pl.h) + '）' : '地標「' + pl.name + '」走不到');
  }
  if (w.steles.size !== 5) probs.push('碑只有 ' + w.steles.size + ' 塊');
  // v0.8.9：五塊碑漲潮時也走得到（走不到的開了一條路）；每座漠島有綠洲的池、每座雪島有溫泉
  for (const st of w.steles.values()) if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => high.has((st.x + dx) + ',' + (st.y + dy)))) probs.push('碑（' + st.x + ', ' + st.y + '）漲潮時走不到');
  for (const isl of G.isles(seed)) if ((isl.kind === '漠' || isl.kind === '雪') && !G.zoneAt(isl.cx, isl.cy, seed)) { const wl = G.isleWell(isl, seed), t = G.natTile(wl.x, wl.y, seed); if (G.zoneAt(wl.x, wl.y, seed)) continue; if (gen >= 3 && (!G.contLand(wl.x, wl.y, seed) || G.regionAt(wl.x, wl.y, seed) !== isl)) continue; if (t !== (isl.kind === '漠' ? '池' : '湯')) probs.push((isl.kind === '漠' ? '漠島沒有綠洲' : '雪島沒有溫泉') + '（' + wl.x + ', ' + wl.y + ' 是「' + t + '」）'); }
  // v0.7：原本的陸地一格不動；擴出去的陸地；外島
  let oldLand = 0, newLand = 0, moved = 0;
  let homeDiff = 0; const ref = homeRef[seed] || (gen === GENS[0] ? (homeRef[seed] = []) : null);   // v0.9.91：拿清單裡第一版的本島當基準（預設第五版，比第四版＝試玩搬進正式版只擴邊界）
  for (let y = -140, i = 0; y <= 140; y++) for (let x = -140; x <= 140; x++, i++) { const a = G.oldTile(x, y, seed), b = G.natTile(x, y, seed); if (DB[a].kind !== 'water') { oldLand++; if (a !== b) moved++; } if (DB[b].kind !== 'water') newLand++; if (gen === GENS[0]) ref[i] = b; else if (ref && ref[i] !== b) homeDiff++; }
  if (moved) probs.push('原本的陸地有 ' + moved + ' 格變了');
  if (homeDiff) probs.push('本島跟第' + GENS[0] + '版有 ' + homeDiff + ' 格不同');
  if (gen < 3) { let n = 0, l = 0; for (let y = -G.WORLD_R; y < G.WORLD_R; y += 10) for (let x = -G.WORLD_R; x < G.WORLD_R; x += 10) { n++; if (!wet(G.baseTile(x, y, seed))) l++; } landStat.share += l / n; }
  else gen3Probs(seed, probs);
  skerryProbs(seed, probs);
  dengProbs(seed, probs); gen8Probs(seed, probs); cunProbs(seed, probs);
  if (newLand < oldLand * 1.15) probs.push('陸地只多了 ' + Math.round((newLand / oldLand - 1) * 100) + '%');
  sumOld += oldLand; sumNew += newLand;
  const kinds = new Set(G.isles(seed).map(i => i.kind)); if (kinds.size < 5) probs.push('外島只有 ' + [...kinds].join('') + ' 幾種');
  zoneProbs(seed, probs);
  if (probs.length) { bad++; console.log('種子 ' + seed + '：' + probs.join('；')); }
  else console.log('種子 ' + seed + '：好。可達 ' + low.size + ' 格，木 ' + cnt['木林森'] + ' 草 ' + cnt['草'] + ' 石 ' + cnt['石山磊'] + ' 棉 ' + cnt['棉'] + ' 麻 ' + cnt['麻'] + ' 果 ' + cnt['果'] + ' 煤 ' + cnt['煤'] + ' 鐵 ' + cnt['鐵']);
}
const ratio = sumNew / sumOld;
console.log('v0.7 本島陸地平均：' + Math.round(sumOld / N) + ' → ' + Math.round(sumNew / N) + ' 格（×' + ratio.toFixed(3) + '）');
if (Math.abs(ratio - 1.45) > 0.05) { bad++; console.log('陸地平均多了 ' + Math.round((ratio - 1) * 100) + '%，不是四成五上下'); }
console.log('v0.8.4 四方地界：壓到外島的 ' + zoneStat.forced + ' 處；不周山平均併進 ' + (zoneStat.merged / N).toFixed(2) + ' 座外島');
console.log('v0.8.25 龍淵小礁：平均 ' + ((zoneStat.reefs || 0) / N).toFixed(2) + ' 個');
if (gen === 8) console.log('v0.9.202 第八版：外圈（2400 那塊以外）陸上的地域平均 ' + (ringStat.n / N).toFixed(1) + ' 塊（五種都有的 ' + (ringStat.five || 0) + ' 張）；這一版一座平均 ' + ((Date.now() - t0) / N / 1000).toFixed(2) + ' 秒（含整座島的檢查）'); ringStat.n = 0; ringStat.five = 0;
if (gen === 8 && gateStat.land.length) { const rg = (a) => Math.min(...a) + '–' + Math.max(...a) + '（平均 ' + (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) + '）'; console.log('v0.9.203 遁門：陸上（一個地域一棵）' + rg(gateStat.land) + '、岸邊的海津 ' + rg(gateStat.shore) + '、地界外一圈 ' + rg(gateStat.ring) + '（落在陸上的 ' + rg(gateStat.ringLand) + '，其中走不出去的共 ' + gateStat.ringStuck + ' 處）；照稀疏的幾圈挑不到、一格一格找的地域共 ' + gateStat.far + ' 塊；要取名的陸塊 ' + rg(gateStat.named)); for (const k in gateStat) gateStat[k] = []; }
if (cunStat.near.length) { const rg = (a) => Math.min(...a) + '–' + Math.max(...a) + '（平均 ' + Math.round(a.reduce((x, y) => x + y, 0) / a.length) + '）'; console.log('v0.9.204 外面兩座村：近的離原點 ' + rg(cunStat.near) + ' 格、遠的 ' + rg(cunStat.far) + ' 格；方向差 ' + rg(cunStat.apart) + ' 度；同一塊陸地的 ' + cunStat.same + ' 張；那一圈裡挑不到、照序放寬的：近的 ' + cunStat.wideNear + ' 張、遠的 ' + cunStat.wideFar + ' 張'); cunStat.near = []; cunStat.far = []; cunStat.apart = []; cunStat.same = 0; cunStat.wideNear = 0; cunStat.wideFar = 0; }
if (gen >= 7) console.log('v0.9.201 大漠：陸上的大漠地域 ' + dengStat.n + ' 塊，都查了鄧林；保證有的綠洲 ' + dengStat.wells + ' 處，池邊有沙棠的 ' + dengStat.tang + ' 處'); dengStat = { n: 0, tang: 0, wells: 0, depth: 0 };
console.log('v0.8.26 整張紙的陸地：平均 ' + (landStat.share / N * 100).toFixed(1) + '%；孤嶼平均 ' + Math.round(landStat.sk / N) + ' 座' + (gen >= 3 ? '；v0.8.27 ' + G.MASS_MIN + ' 格以上的陸塊平均 ' + (landStat.masses / N).toFixed(1) + ' 塊、傳送點平均 ' + (landStat.gates / N).toFixed(1) + ' 個' : ''));
}
console.log(bad ? ('有 ' + bad + ' 座島有問題') : ('全部 ' + N + ' 座島都玩得下去'));
process.exit(bad ? 1 : 0);

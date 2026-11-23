// 第二章（v0.10.0 地維）：紙背——幽都。黑紙白字、極夜、同一個鐘（docs/DAILY.md〈一百三十〉–〈一百四十八〉）
// 這一份在 Steam 上是 DLC 的內容（ch2/ 整個資料夾就是那個 depot）；本體只經 window.CH2.attach(game) 接它，沒有就照舊只有地上。
// 紙背是另一張 World（BackWorld）：座標跟地上一一對應（若木正下方就是若華），走地維時 game.world、game.ents 整組換過去，時間照同一個鐘接著走。
(function (root) {
  'use strict';
  const U = root.U, G = root.G, DB = G.DB, World = root.World, Entities = root.Entities;
  const tr = root.tr, tn = root.tn || ((s) => s);
  const CH = World.CH;

  // ---------- 紙背的字（v0.10.0）：只在紙背出現；黑紙白字，顏色照 BACK_INK 重配（不是照反，〈一百三十四〉） ----------
  const TILES = {
    '壁': { s: 16, walk: 0, kind: 'rock', opaque: true, flavor: '紙背的石壁。地上的字化成泥、往低處流，一層一層壓成的。擋路也擋光。', enFlavor: 'A stone wall on the back of the paper, pressed layer upon layer from the words above that melted into mud and ran downward. It blocks your way and your light.', jaFlavor: '紙の裏の石壁。表の字が泥に溶けて低いほうへ流れ、幾重にも押し固められたもの。道も光もさえぎる。' },
    '苔': { s: 9, walk: 1, kind: 'ground', flavor: '苔。紙背潮，貼著石長；若華附近長得最密。', enFlavor: 'Moss. The back of the paper is damp; it grows close to the stone, thickest near the Ruo flowers.', jaFlavor: '苔。紙の裏は湿っていて、石に張りついて生える。若華のあたりがいちばん濃い。' },
    '菌': { s: 12, walk: 1, kind: 'ground', flavor: '菌。不見天日也長得出來的東西。', enFlavor: 'Fungus: something that grows without ever seeing the sky.', jaFlavor: '菌。日の目を見なくても育つもの。' },
    '淖': { s: 11, walk: 0.5, kind: 'ground', flavor: '淖：爛泥。共工從前在地裡游過，留下的地道底下都是這個；走得慢。', enFlavor: 'Sludge. Gonggong once swam through the earth, and the tunnels he left are floored with it. Slow going.', jaFlavor: '淖：ぬかるみ。共工がかつて地中を泳いだ跡の地道の底はみなこれ。歩きにくい。' },
    '泥': { s: 8, walk: 0.8, kind: 'ground', flavor: '泥：化掉的字。第一章被水泡開的字，墨往低處流，透到紙背就成了這個。', enFlavor: 'Mud: melted words. Words soaked loose by water above let their ink run down, and on the back of the paper this is what they become.', jaFlavor: '泥：溶けた字。表で水にふやけた字の墨が低いほうへ流れ、紙の裏に染みてこうなった。' },
    '根': { s: 10, walk: 0, kind: 'object', flavor: '若木的根，從頭頂垂下來。地上那棵若木就在正上方。', enFlavor: 'A root of the Ruomu tree hanging from above. The Ruomu tree on the surface stands right overhead.', jaFlavor: '若木の根が頭上から垂れ下がっている。表の若木がちょうど真上にある。' },
    '華': { s: 12, walk: 0, kind: 'object', light: 2.5, lightCol: [246, 220, 140], flavor: '若華：若木根梢的花，自己亮著。〈天問〉「羲和之未揚，若華何光？」太陽不來，它也亮。', enFlavor: 'A Ruo flower at the tip of a Ruomu root, glowing on its own. “Before Xihe has risen, how does the Ruo flower shine?” (Tianwen). The sun never comes here, and still it shines.', jaFlavor: '若華：若木の根の先に咲く花で、自ら光っている。〈天問〉「羲和の未だ揚がらざるに、若華何ぞ光る」。日は来ないが、それでも光る。' },
  };
  const TILE_EN = { '壁': 'stone wall', '苔': 'moss', '菌': 'fungus', '淖': 'sludge', '泥': 'mud', '根': 'Ruomu root', '華': 'Ruo flower' };
  const TILE_JA = { '壁': '石壁', '苔': '苔', '菌': '菌', '淖': 'ぬかるみ', '泥': '泥', '根': '若木の根', '華': '若華' };
  for (const ch in TILES) {
    const d = TILES[ch]; d.ch = ch; d.vis = d.vis || [0.95, 1]; if (d.flam === undefined) d.flam = 0; if (d.light === undefined) d.light = 0; d.ink = d.ink || '#1c1a17';
    d.en = TILE_EN[ch]; d.ja = TILE_JA[ch]; d.back = true; if (!DB[ch]) DB[ch] = d;
  }
  DB['壁'].vis = [0.9, 0.62]; DB['苔'].vis = [0.72, 0.62]; DB['菌'].vis = [0.7, 0.7]; DB['淖'].vis = [0.92, 0.72]; DB['泥'].vis = [0.86, 0.6]; DB['根'].vis = [0.92, 0.85]; DB['華'].vis = [0.9, 1];
  // 守地縫的兩隻黃獸（〈大荒西經〉「有山而不合，名曰不周，有兩黃獸守之」）：不動、會說話，像玄武
  if (!DB['黃獸']) DB['黃獸'] = { s: 30, kind: 'beast', ink: '#c9a227', hp: 9999, name: '黃獸', walk: 1, vis: [0.95, 1], flam: 0, light: 0, ch: '黃獸', en: 'Yellow Beast', ja: '黄獣', flavor: '守著不周山地縫的兩隻黃獸（〈大荒西經〉「有兩黃獸守之」），不動，會說話。', enFlavor: 'The two yellow beasts that guard the rift of Buzhou (“two yellow beasts guard it”, Great Wilderness West). They do not move, and they speak.', jaFlavor: '不周山の地の裂け目を守る二頭の黄獣（〈大荒西経〉「両黄獣有りて之を守る」）。動かず、口をきく。' };
  if (root.EN && root.EN.add) { root.EN.add(Object.assign({ '黃獸': 'Yellow Beast', '幽都': 'Youdu' }, TILE_EN)); if (root.EN.addJa) root.EN.addJa(Object.assign({ '黃獸': '黄獣' }, TILE_JA)); }

  // 紙背的顏色（照樣張〈一百三十四〉）：骨白的土、冷灰的壁、淡玉的苔、淡紫的菌、泥土褐的淖泥、淡琥珀的根、金的若華；人是淡金
  G.BACK_INK = { '壁': '#aeb0ad', '石': '#c4c0b6', '礫': '#bdb5a6', '土': '#cdbb98', '苔': '#a6c9ad', '菌': '#cdbfd8', '淖': '#9a8466', '泥': '#ab977a', '水': '#8fb0c9', '根': '#d6ae79', '華': '#fbe7a6', '罅': '#efe5cf', '人': '#f4ead2', '黃獸': '#e7c66a' };
  G.BACK_PAPER = '#0c0b0a';

  // ---------- 紙背的生成 ----------
  const hash = (x, y, k) => { let h = Math.imul(x * 374761393 + y * 668265263 + k * 2147483647, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return (h ^ (h >>> 16)) >>> 0; };
  const rnd = (x, y, k) => (hash(x, y, k) & 65535) / 65535;
  const smooth = (t) => t * t * (3 - 2 * t);
  function vnoise(x, y, k) { const x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0); const a = rnd(x0, y0, k), b = rnd(x0 + 1, y0, k), c = rnd(x0, y0 + 1, k), d = rnd(x0 + 1, y0 + 1, k); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
  function fbm(x, y, k) { return vnoise(x, y, k) * 0.55 + vnoise(x * 2.1, y * 2.1, k + 7) * 0.3 + vnoise(x * 4.3, y * 4.3, k + 13) * 0.15; }
  const CAVE_S = 21, CAVE_T = 0.6;   // 洞：一片片的空處（約兩成的地）
  const LAND_R = 7.2, ROOT_R = 4.6, TUN_R = 1.5, TUN_MUD = 0.75, TUN_LINK = 3;   // 落腳的洞、若木根下的洞、地道多寬、地道正中是淖泥、每棵若木接最近的幾棵
  function capsule(x, y, ax, ay, bx, by) { const vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / L2)); return [Math.hypot(x - ax - vx * t, y - ay - vy * t), t]; }
  // 共工鑽過的地道：從地縫接到最近的幾棵若木、若木再接最近的幾棵（〈一百三十〉「第一條路，就是他鑽過的地道」）；彎彎曲曲，正中是淖泥
  function tunnels(seed, anchor) {
    const gates = (G.GEN >= 3 && G.gateNet ? G.gateNet(seed).list : []).filter(g => g.type === 'land' && !g.home);
    const segs = [], seen = new Set(), link = (a, b) => { const k = a.id + '|' + b.id, k2 = b.id + '|' + a.id; if (seen.has(k) || seen.has(k2)) return; seen.add(k); segs.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, ph: rnd(a.x, b.y, 5) * 6.28, ph2: rnd(b.x, a.y, 6) * 6.28 }); };
    const near = (o, n) => gates.filter(g => g !== o).map(g => [g, Math.hypot(g.x - o.x, g.y - o.y)]).sort((a, b) => a[1] - b[1]).slice(0, n).map(a => a[0]);
    if (anchor) { const A = { id: 'crack', x: anchor[0] + 1, y: anchor[1] + 1 }; for (const g of near(A, TUN_LINK)) link(A, g); }
    for (const g of gates) for (const h of near(g, 2)) link(g, h);
    return { gates, segs };
  }
  function wiggle(sg, d, t) { const L = Math.hypot(sg.bx - sg.ax, sg.by - sg.ay), s = t * L, env = Math.min(1, t * L / 6, (1 - t) * L / 6); return env * (2.6 * Math.sin(s / 9 + sg.ph) + 1.4 * Math.sin(s / 4.3 + sg.ph2)); }

  class BackWorld extends World {
    constructor(seed, anchor) {
      super(seed);
      this.back = true; this.anchor = anchor ? [anchor[0] | 0, anchor[1] | 0] : null;
      this.steles = new Map(); this.stelePaths = []; this.places = []; this.placeTiles = new Map();   // 地上的碑、地標不到紙背
      this.rainUntil = 0; this.nextRainAt = Infinity; this.fogP = 0; this.fogPlan = []; this.galeP = 0; this.breezeP = 0; this.hailP = 0; this.snowP = 0; this.thunderP = 0;   // 不下雨、不起霧、不颳風
      const T = tunnels(seed, this.anchor); this.gates = T.gates; this.segs = T.segs;
    }
    rootAt(x, y) {   // 這一格在哪一棵若木的根下（給畫若華、低頭看紙用）
      for (const g of this.gates) if (Math.abs(g.x - x) <= 6 && Math.abs(g.y - y) <= 6) return g; return null;
    }
    openAt(x, y) {   // 這一格是不是空的（洞、地道、根下、落腳處）
      const a = this.anchor, w = (rnd(x, y, 7) - 0.5) * 1.2 + Math.sin(x * 0.7 + y * 0.3) * 0.5;
      if (a && Math.hypot((x - a[0] - 1) * 0.95, (y - a[1] - 1) * 1.15) < LAND_R + w) return true;
      for (const g of this.gates) if (Math.abs(g.x - x) <= 7 && Math.abs(g.y - y) <= 7 && Math.hypot(x - g.x, y - g.y) < ROOT_R + w * 0.6) return true;
      if (this.tunnelAt(x, y) < TUN_R + w * 0.3) return true;
      return fbm(x / CAVE_S, y / CAVE_S, this.seed & 1023) > CAVE_T;
    }
    tunnelAt(x, y) {   // 離最近的地道中線多遠
      let best = 99;
      for (const sg of this.segs) {
        if (x < Math.min(sg.ax, sg.bx) - 6 || x > Math.max(sg.ax, sg.bx) + 6 || y < Math.min(sg.ay, sg.by) - 6 || y > Math.max(sg.ay, sg.by) + 6) continue;
        const [d, t] = capsule(x, y, sg.ax, sg.ay, sg.bx, sg.by), L = Math.hypot(sg.bx - sg.ax, sg.by - sg.ay) || 1, nx = -(sg.by - sg.ay) / L, ny = (sg.bx - sg.ax) / L;
        const px = sg.ax + (sg.bx - sg.ax) * t + nx * wiggle(sg, d, t), py = sg.ay + (sg.by - sg.ay) * t + ny * wiggle(sg, d, t), dd = Math.hypot(x - px, y - py);
        if (dd < best) best = dd;
      }
      return best;
    }
    backTile(x, y) {
      const a = this.anchor;
      if (a && ((x === a[0] && y === a[1]) || (x === a[0] + 1 && y === a[1]) || (x === a[0] + 2 && y === a[1] + 1))) return '罅';   // 同一道地縫：紙背這面露出米色的正面
      for (const g of this.gates) if (Math.abs(g.x - x) <= 3 && Math.abs(g.y - y) <= 3) {   // 若木的根從頭頂垂下來，根梢開若華
        const dx = x - g.x, dy = y - g.y;
        if ((dx === -2 && dy <= -1 && dy >= -2) || (dx === 0 && dy <= -2 && dy >= -3) || (dx === 2 && dy <= -1 && dy >= -2)) return '根';
        if ((dx === -2 && dy === 0) || (dx === 0 && dy === -1) || (dx === 2 && dy === 0)) return '華';
      }
      if (!this.openAt(x, y)) return '壁';
      const tu = this.tunnelAt(x, y);
      if (tu < TUN_MUD) return rnd(x, y, 5) < 0.6 ? '淖' : '泥';
      let wall = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!this.openAt(x + dx, y + dy)) wall++;
      const r = rnd(x, y, 11), nearRoot = this.gates.some(g => Math.abs(g.x - x) <= 6 && Math.abs(g.y - y) <= 6);
      if (wall && r < 0.45) return '礫';
      if (nearRoot && r < 0.4) return '苔';
      if (r < 0.2) return '土'; if (r < 0.26) return '礫'; if (r < 0.31) return '苔'; if (r < 0.34) return '菌';
      return '白';
    }
    chunk(cx, cy) {
      const k = U.key(cx, cy); let c = this.chunks.get(k); if (c) return c;
      c = new Array(CH * CH); const ox = cx * CH, oy = cy * CH;
      for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) c[j * CH + i] = this.backTile(ox + i, oy + j);
      this.chunks.set(k, c); return c;
    }
    findSpawn() { const a = this.anchor || [0, 0]; return { x: a[0] + 1, y: a[1] + 2 }; }
  }

  // ---------- 接上本體 ----------
  const CRACK = (x, y) => [[x, y], [x + 1, y], [x + 2, y + 1]];   // 地縫三格：斜斜的一道，「罅」寫在東南頭
  const YELLOW = [[-2, 1], [4, 2]];   // 兩隻黃獸蹲在地縫兩頭（照第一格算）
  const T_ = (zh, en, ja) => tr(zh, en, ja);

  function attach(g) {
    const C = {
      g, back: null, backEnts: null, look: null,
      st() { const p = g.player; if (!p.ch2 || typeof p.ch2 !== 'object') p.ch2 = {}; return p.ch2; },
      crack() { const c = this.st().crack; return Array.isArray(c) && c.length === 2 ? c : null; },
      cells() { const c = this.crack(); return c ? CRACK(c[0], c[1]) : []; },
      onCrack(x, y) { return this.cells().some(([a, b]) => a === x && b === y); },
      // 地上：天柱下的碑旁撕開一道地縫（打完共工、身上有地維的）
      placeCrack() {
        const p = g.player, w = g.front, st = p.gongStele; if (!st || !p.key2) return null;
        const s = this.st();
        if (s.crack) { for (const [a, b] of this.cells()) if (w.get(a, b) !== '罅') w.set(a, b, '罅'); return s.crack; }
        const flat = (x, y) => { const d = DB[w.get(x, y)]; return d && d.walk > 0 && d.kind !== 'water' && d.kind !== 'object' && d.kind !== 'place' && d.kind !== 'fire' && !d.bog && !w.stele(x, y) && !(x === p.x && y === p.y) && !g.ents.at(x, y); };
        const cands = [];
        for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const r = Math.max(Math.abs(dx), Math.abs(dy)); if (r < 2) continue; cands.push([dx, dy, r + (dx >= 0 && dy >= 0 ? 0 : 0.5)]); }
        cands.sort((a, b) => a[2] - b[2]);
        for (const [dx, dy] of cands) {
          const x = st.x + dx, y = st.y + dy, cs = CRACK(x, y);
          if (!cs.every(([a, b]) => flat(a, b) && U.cheb(a, b, st.x, st.y) >= 2)) continue;
          let stand = 0; for (let b = y - 1; b <= y + 2; b++) for (let a = x - 1; a <= x + 3; a++) if (!cs.some(([u, v]) => u === a && v === b) && flat(a, b)) stand++;
          if (stand < 8) continue;
          s.crack = [x, y]; for (const [a, b] of cs) w.set(a, b, '罅'); return s.crack;
        }
        return null;
      },
      ensureBack() {
        if (this.back) return this.back;
        const c = this.crack(); if (!c) return null;
        this.back = new BackWorld(g.seed, c); this.back.time = g.world.time;
        this.backEnts = new Entities(this.back); this.backEnts.back = true; this.backEnts.bigHp = (b) => g.bigHp(b);
        this.back.playerLit = () => g.hasLight(); this.back.roomLimitFor = (type) => type === '魄' ? g.diff.ghostRoom : g.diff.room; this.back.oreBlocked = (x, y) => (g.player.x === x && g.player.y === y) || !!this.backEnts.at(x, y);
        return this.back;
      },
      // 換一面：world、ents 整組換過去；時間照同一個鐘
      switchTo(side, x, y) {
        const p = g.player, from = g.world, to = side === 'back' ? this.ensureBack() : g.front, toE = side === 'back' ? this.backEnts : g.frontEnts;
        if (!to) return false;
        to.time = from.time;
        const pets = g.ents.list.filter(e => e && e.tame && e.type === '鷹');   // 馴鷹跟著走（狸守田、留在地上）
        if (pets.length) { g.ents.list = g.ents.list.filter(e => pets.indexOf(e) < 0); for (const e of pets) { e.x = e.rx = x; e.y = e.ry = y; toE.list.push(e); } }
        g.world = to; g.ents = toE; this.st().side = side;
        p.x = p.rx = p.fromX = x; p.y = p.ry = p.fromY = y; p.moveT = 0; p.leg = null; p.sailing = false; p.swimming = false;
        g.fishing = null; if (g.gaze) g.gaze = null; document.body.classList.remove('gazing'); this.look = null;
        g.mud = new Map(); g.burns = []; g.bolts = []; g.waves = [];
        const R = g.renderer; if (R) { R.shapeCache.clear(); R.sightCache.clear(); R.camInit = false; R.wallOn = null; R.lastMobile = []; R.fogSeen && R.fogSeen.clear(); }
        if (g.stopWalk) g.stopWalk(); g.keys.clear(); g.action = null; g.barSig = ''; g.hudSig = '';
        if (pets.length) for (const e of pets) { const at = g.freeNear ? g.freeNear(x, y, false) : null; if (at) { e.x = e.rx = at[0]; e.y = e.ry = at[1]; } }
        return true;
      },
      landing(side) {   // 從地縫出來站哪：縫的南邊
        const c = this.crack(), w = side === 'back' ? this.ensureBack() : g.front; if (!c) return null;
        const ok = (x, y) => { const d = DB[w.get(x, y)]; return d && d.walk > 0 && d.kind !== 'water' && !this.onCrack(x, y) && !(side === 'back' ? this.backEnts : g.frontEnts).at(x, y); };
        for (const [x, y] of [[c[0] + 1, c[1] + 2], [c[0], c[1] + 1], [c[0] + 2, c[1] + 2], [c[0] + 1, c[1] - 1], [c[0] + 3, c[1] + 1]]) if (ok(x, y)) return [x, y];
        return g.nearestTile(c[0] + 1, c[1] + 2, ok, 10);
      },
      hatUpgrade() {   // 第一次順著地維下去：燈帽自己升級（〈一百三十三〉）：舊的數值整個換成新的，剩的蠟燭照新舊比例換算
        const s = this.st(); if (s.hat) return false;
        s.hat = g.day(); const k = 1000 / 500, cap = 1000, p = g.player;
        g.hatScale([p.worn && p.worn['帽']], k, cap); g.hatScale(p.bag, k, cap);
        for (const W of [g.front, this.back]) if (W) { for (const list of W.chests.values()) g.hatScale(list, k, cap); for (const list of W.bags.values()) g.hatScale(list, k, cap); }
        g.barSig = ''; if (g.buildBag) g.buildBag(); return true;
      },
      yellowCells() { const c = this.crack(); return c ? YELLOW.map(([dx, dy]) => [c[0] + dx, c[1] + dy]) : []; },
      tick(dt) {
        const p = g.player;
        if (!this.crack() && p.key2 && p.gongStele) { this.crackT = (this.crackT || 0) - dt; if (this.crackT <= 0) { this.crackT = 2; this.placeCrack(); } }   // 地縫找不到位置時兩息再找一次
        if (g.under()) {
          if (!this.backEnts.list.some(e => e.type === '黃獸')) for (const [x, y] of this.yellowCells()) if (U.cheb(x, y, p.x, p.y) <= 40) { const sp = this.back.get(x, y) === '罅' ? null : [x, y]; if (sp) this.backEnts.add('黃獸', sp[0], sp[1], { moveT: 2, fx: 0, fy: -1 }); }
          if (this.look) this.lookTick(dt);
        }
      },
      // E：地縫（兩面都是下去／上來）、黃獸
      gather(t, e) {
        const p = g.player, w = g.world;
        const yb = g.under() ? this.backEnts.list.find(o => o.type === '黃獸' && U.cheb(o.x, o.y, p.x, p.y) <= 2) : null;
        if (yb && (!e || e === yb)) { this.talkYellow(); return true; }
        if (w.get(t.x, t.y) === '罅' && this.onCrack(t.x, t.y)) { this.askCrack(); return true; }
        return false;
      },
      askCrack() {
        const p = g.player, down = !g.under();
        if (down && !p.key2) { g.message(T_('地縫往紙背去，可是沒有地維，下不去。', 'The rift leads to the back of the paper, but without the cord of the earth you cannot go down.', '地の裂け目は紙の裏へ通じているが、地維がなくては下りられない。')); return; }
        if (g.inBossFight && g.inBossFight()) { g.message(T_('正打著，顧不上地縫。', 'You’re in a fight; the rift will have to wait.', '戦っている最中に、裂け目どころではない。')); return; }
        const title = down ? T_('天柱下 · 地縫', 'Beneath the Pillar · the rift', '天柱の下 · 地の裂け目') : T_('幽都 · 地縫', 'Youdu · the rift', '幽都 · 地の裂け目');
        const say = down ? T_('柱腳裂開一道縫，往紙的背面去。把地維繫在這裡，順著下去？', 'The foot of the pillar has split open, leading to the back of the paper. Tie the cord of the earth here and climb down it?', '柱の根もとが裂けて、紙の裏へと続いている。地維をここに結んで、伝って下りるか？')
          : T_('縫裡漏著天光。順著地維爬回地上？', 'Daylight leaks through the rift. Climb the cord of the earth back up?', '裂け目から天の光が漏れている。地維を伝って表へ戻るか？');
        const arm = down ? T_('再按一次：身上的都帶著，房子、田照舊，順著地維爬上來就回到這裡。', 'Press again: you take everything you carry; your house and fields stay as they are; climb the cord back up and you return here.', 'もう一度押す：身につけたものはみな持っていく。家や田はそのまま。地維を伝って上れば、ここに戻る。')
          : T_('再按一次：身上的都帶著，紙背的東西照舊，順著地維下來就回到這裡。', 'Press again: you take everything you carry; what is on the back stays as it is; climb the cord back down and you return here.', 'もう一度押す：身につけたものはみな持っていく。紙の裏のものはそのまま。地維を伝って下りれば、ここに戻る。');
        const go = down ? T_('順著地維下去', 'Climb down the cord', '地維を伝って下りる') : T_('順著地維上去', 'Climb up the cord', '地維を伝って上る');
        const no = T_('先不', 'Not now', 'やめておく');
        if (root.CH2_AUDIO && root.SFX && root.SFX.ctx && !root.SFX.muted) root.CH2_AUDIO.get(!down).catch(() => {});   // 先把過場的聲音合好（約半息），按下去時就有
        g.talk(title, [say], [{ label: go, fn: () => g.talk(title, [say, '<b style="color:#b4392a">' + arm + '</b>'], [{ label: go, fn: () => this.cross(down ? 'back' : 'front') }, { label: no }]) }, { label: no }]);
      },
      cross(side) {   // 下去或上來：過場（ch2/descent.js）演到一半換面，演完才打出地名；沒有過場就直接換
        if (!this.landing(side)) { g.message(T_('縫的那一頭站不住人。', 'There is nowhere to stand on the other side of the rift.', '裂け目の向こうに立てる場所がない。')); return; }
        const first = side === 'back' && !this.st().been;
        const swap = () => {
          const at = this.landing(side) || [g.player.x, g.player.y];
          if (side === 'back') this.hatUpgrade();
          this.switchTo(side, at[0], at[1]);
          if (side === 'back') this.st().been = (this.st().been || 0) + 1;
        };
        const done = () => this.arrive(side, first);
        if (root.CH2_CUT && !this.noCut && root.CH2_CUT.play(g, side === 'back' ? 'down' : 'up', swap, done)) return;
        swap(); done();
      },
      arrive(side, first) {   // 「幽都」「天柱下」每次都出現（〈一百四十〉使用者定）
        if (side === 'back') {
          g.toast(T_('幽　都', 'Y o u d u', '幽　都'), T_('紙背。終日黑天，看得見的，只有你的燈照到的地方。' + (first ? '燈帽變了：火換成淡金色，照得更遠、燒得更久（一根蠟燭一千息）。地縫兩頭蹲著兩隻黃獸。' : ''), 'The back of the paper. Here it is always night: all you can see is what your lamp lights.' + (first ? ' Your lamp hat has changed: its flame is pale gold now, reaching further and burning longer (1000 seconds a candle). Two yellow beasts crouch at either end of the rift.' : ''), '紙の裏。一日中暗く、見えるのは自分の灯が照らすところだけ。' + (first ? '灯の帽子が変わった：火は淡い金色になり、より遠くを照らし、より長く燃える（蝋燭一本で千秒）。裂け目の両端に黄獣が二頭うずくまっている。' : '')), first ? 12000 : 6000);
        } else {
          g.toast(T_('天柱下', 'Beneath the Pillar of Heaven', '天柱の下'), T_('回到地上。地維還繫在縫邊，面向地縫按 E 就再下去。', 'Back above ground. The cord of the earth is still tied at the edge of the rift; face it and press E to go down again.', '表に戻った。地維はまだ裂け目の縁に結んである。裂け目に向かって E を押せば、また下りる。'), 6000);
        }
        if (g.save) g.save();
      },
      surface(why) {   // 不演過場直接回地上（死在紙背、讀檔時沒有紙背）
        const at = this.landing('front') || [g.spawn.x, g.spawn.y];
        if (g.under()) this.switchTo('front', at[0], at[1]);
        this.st().side = 'front';
      },
      talkYellow() {
        const s = this.st(), n = (s.yellow || 0);
        const lines = [
          [T_('「下來了。」左邊那隻說。「這裡叫幽都。王逸說：『地下幽冥，故稱幽都。』你們地上的人都這麼叫。」', '“So you came down,” says the one on the left. “This place is called Youdu. Wang Yi wrote: ‘Under the earth it is dark and deep, so it is called the Dark Capital.’ That is what you above-grounders call it.”', '「下りてきたか」と左の一頭が言う。「ここは幽都という。王逸は『地下は幽冥なり、故に幽都と称す』と書いた。表の者はみなそう呼ぶ」'),
            T_('「誰管這裡？后土。」右邊那隻說。「共工的兒子。你打死的那一位的兒子。」', '“Who rules here? Houtu,” says the one on the right. “Gonggong’s child. The child of the one you killed.”', '「ここを治めるのは誰か？后土だ」と右の一頭が言う。「共工の子。お前が倒したあの者の子だ」')],
          [T_('「地維斷了，紙背一直在塌。」左邊那隻說。「你手上那一截，是從上頭垂下來的那一頭。」', '“The cord of the earth is broken, and the back of the paper keeps caving in,” says the one on the left. “The length in your hand is the end that hangs from above.”', '「地維が断たれて、紙の裏はずっと崩れている」と左の一頭が言う。「お前の手のひと筋は、上から垂れているほうの端だ」'),
            T_('「要回去，順著地維爬上去就是。」右邊那隻說。「縫裡漏著天光，在這裡一眼就看得見。」', '“To go back, just climb the cord,” says the one on the right. “Daylight leaks through the rift; down here you can see it at a glance.”', '「戻るなら地維を伝って上ればよい」と右の一頭が言う。「裂け目から天の光が漏れている。ここでは一目でわかる」')],
          [T_('「先去找光。」左邊那隻說。「共工鑽過的地道通到若木的根下，根梢開著若華，自己亮著。你在地上點亮過的若木，正下方就是。」', '“First, go and find light,” says the one on the left. “The tunnels Gonggong bored lead under the Ruomu roots, and at the root tips the Ruo flowers glow on their own. Under every Ruomu you lit above, there they are.”', '「まず光を探せ」と左の一頭が言う。「共工が掘った地道は若木の根の下へ通じていて、根の先には若華が咲き、自ら光っている。お前が表で灯した若木の真下にある」'),
            T_('「地上的字都透到這一面來了。」右邊那隻說。「低頭看看紙（T），你的燈照得到的地方，看得見上頭的墨痕。」', '“Everything written above seeps through to this side,” says the one on the right. “Look down at the paper (T): wherever your lamp reaches, you can see the ink of what is above.”', '「表の字はみなこちら側へ染みてきている」と右の一頭が言う。「紙を見下ろしてみろ（T）。お前の灯が届くところなら、上の墨の跡が見える」')],
          [T_('「繩繫得越緊，紙就越……」左邊那隻沒說完，右邊那隻看了牠一眼。', '“The tighter the cord is tied, the more the paper…” The one on the left doesn’t finish; the one on the right gives it a look.', '「縄をきつく結ぶほど、紙は……」左の一頭は言い終えず、右の一頭がちらりとそちらを見た。')],
        ];
        const i = Math.min(n, lines.length - 1); s.yellow = n + 1;
        g.talk(T_('兩隻黃獸', 'The two yellow beasts', '二頭の黄獣'), lines[i], [{ label: T_('知道了', 'I see', 'わかった') }]);
      },
      // ---------- 低頭看紙（T）：地上的墨痕透過紙背，只在燈帽照得到的地方（〈一百四十三〉） ----------
      lookDown() {
        if (this.look) { this.look.dir = -1; return; }
        const why = g.gazeDanger ? g.gazeDanger(true) : ''; if (why) { g.message(why); return; }
        if (g.player.dead || g.player.knock > 0) return;
        this.look = { s: 0, dir: 1, hit: g.hitN || 0, scanT: 0, x: g.player.x, y: g.player.y };
        if (g.stopWalk) g.stopWalk(); g.keys.clear(); g.action = null;
        if (!this.st().lookTip) { this.st().lookTip = 1; g.toast(T_('低頭看紙', 'Looking down at the paper', '紙を見下ろす'), T_('翻過來以後，地上在腳下那張紙的另一面。地上的字吃進紙裡的墨從背面透出來：家、田、碑、若木，糊糊的一團一團，只在燈帽照得到的地方看得見。走動、T 或 Esc 抬頭；有東西逼近、挨了打，也會回過神來。', 'Since the paper turned over, the surface lies on the other side of the sheet beneath your feet. The ink soaked into the paper by the words above shows through from the back: your house, fields, steles and Ruomu trees, as blurred patches, visible only where your lamp hat reaches. Move, or press T or Esc, to look up; something closing in or a blow will also snap you out of it.', '裏返ってからは、表は足もとの紙の向こう側にある。表の字が紙に染みこませた墨が裏から透けて見える：家、田、碑、若木が、ぼんやりとしたしみになって、灯の帽子が届くところだけに見える。歩くか、T か Esc で顔を上げる。何かが迫ったり打たれたりしても我に返る。'), 12000); }
      },
      lookTick(dt) {
        const L = this.look, p = g.player; if (!L) return;
        L.s = Math.max(0, Math.min(1, L.s + L.dir * dt / (L.fast ? 0.4 : 0.8)));
        if (L.dir < 0 && L.s <= 0) { this.look = null; return; }
        if (L.dir > 0) {
          let why = '';
          if ((g.hitN || 0) !== L.hit) why = T_('挨了一下，回過神來。', 'A blow snaps you out of it.', '一撃くらって我に返った。');
          else if (p.x !== L.x || p.y !== L.y || p.dead) why = ' ';
          else { L.scanT -= dt; if (L.scanT <= 0) { L.scanT = 0.1; why = g.gazeDanger ? g.gazeDanger(false) : ''; } }
          if (why) { L.dir = -1; L.fast = true; if (why.trim()) g.message(why); }
        }
      },
      lookK() { return this.look ? U.smoothstep(0, 1, this.look.s) : 0; },
      // ---------- 存讀 ----------
      serialize() {
        if (!this.back) return g.backRaw || undefined;
        return { v: 1, anchor: this.back.anchor, world: this.back.serialize(), ents: this.backEnts.serialize() };
      },
      load(s) {
        const p = g.player, b = s && s.back;
        if (b && typeof b === 'object' && Array.isArray(b.anchor)) {
          const st = this.st(); if (!st.crack) st.crack = [b.anchor[0] | 0, b.anchor[1] | 0];
          this.ensureBack(); try { this.back.restore(b.world || {}, s.brief && s.brief.day); } catch (e) { console.error(e); }
          this.back.time = g.front.time; try { this.backEnts.restore(b.ents); } catch (e) { /* ignore */ }
        }
        if (p.key2 && p.gongStele) this.placeCrack();
        if (p.ch2 && p.ch2.side === 'back') {
          if (this.ensureBack()) { const x = p.x, y = p.y, ok = DB[this.back.get(x, y)] && DB[this.back.get(x, y)].walk > 0; const at = ok ? [x, y] : this.landing('back'); this.switchTo('back', at[0], at[1]); }
          else { p.ch2.side = 'front'; g.ch2Orphan && g.ch2Orphan(); }
        }
      },
      // ---------- 畫 ----------
      drawEnt(R, e, px, py, T, now) {   // 黃獸：一個淡金的大「獸」字，身下一圈暈
        if (e.type !== '黃獸') return false;
        const c = R.ctx; c.save(); c.globalAlpha = 0.25; const gr = c.createRadialGradient(px, py, 0, px, py, T * 0.9); gr.addColorStop(0, 'rgba(231,198,106,0.9)'); gr.addColorStop(1, 'rgba(231,198,106,0)'); c.fillStyle = gr; c.fillRect(px - T, py - T, T * 2, T * 2); c.restore();
        R.drawGlyph('獸', '#e7c66a', px, py + Math.sin(now * 1.2 + e.x) * 1.2, T * 1.08, 0, 1);
        return true;
      },
    };
    return C;
  }

  root.CH2 = { attach, BackWorld, TILES, CRACK };
})(window);

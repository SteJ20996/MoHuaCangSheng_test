// 測試服第七格的存檔：停在立冬之戰前（2026-11-29 使用者：「做一個停在立冬之戰前的測試存檔」）
// 從第六格那份的做法起（同一個種子、無經斃三隻大魔王、全套高階衣甲武器），再斃共工、順地維下到紙背，
// 然後照遊戲自己的函式把第二章擺到立冬前一晚：四條維繫齊、三凶都斃（關都開了）、四角長明株長成、交情二十六、名字自己讀出來了，
// 人站在天柱下地縫旁，地上是立冬前一天的傍晚——大約一分鐘後立冬，地維拉總繩，最後一戰自己開始。三種結局都打得到。
// 用法：NODE_PATH=$(npm root -g) node make-winter.cjs [種子] [輸出檔] [停在哪裡]（要先開 python3 -m http.server 8131；PORT=8151 換埠）
// v0.10.138 停在哪裡（給「願」的八場戲用）：winter（預設，立冬前一晚，第四場）、ne（東北剛繫好、已跟噎鳴說過兩回話，第二、三場）、tou（透的當天，在第一條若木的根下，第五到八場）、duan（斷的當天，在惜字亭旁）
// v0.10.147 tw：檮杌的門口（東北繫了、窮奇斃了，離大廳十四步；第七格、測試格不會死）
// v0.10.143 gong：剛斃了共工、還沒下去（給使用者從第二章開頭實際打一遍；不是測試格——會死、體力照掉、膽氣照常；要先開新鮮的一局，所以寫在第二格）
// 四份都先在第二百日許過願、斃了共工還了願（第一章那條線走完的人）
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const seed = +process.argv[2] || 386721, out = process.argv[3] || 'slot7-winter.json', MODE = process.argv[4] || 'winter', SLOT = MODE === 'gong' ? 2 : 7, PORT = process.env.PORT || 8131;
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('xieyi.tut')) localStorage.setItem('xieyi.tut', 'test'); localStorage.setItem('xieyi.mute', '1'); } catch (e) { /* */ } });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://127.0.0.1:' + PORT + '/index.html?autostart=1&over=1&slot=' + SLOT + '&diff=normal&seed=' + seed);
  await pg.waitForFunction(() => window.XIEYI && XIEYI.game && !XIEYI.game.paused && XIEYI.game.ch2, null, { timeout: 30000 });
  const sleep = (ms) => new Promise(r => setTimeout(r, ms)); await sleep(800);
  const step = async (label, fn, arg) => { const r = await pg.evaluate(fn, arg); console.log(label, JSON.stringify(r)); await sleep(300); return r; };

  // 〇、日子往前撥到第二百四十日的早上（不然一切都記在第一日，繫維、長株的日子會成負的）
  await step('wish', () => { const g = XIEYI.game, p = g.player, D = XIEYI.DAY; g.world.time = 199 * D + 0.3 * D; g.update(0.05); g.placePavilion(true); p.xuan = p.xuan || { day: g.day() }; g.makeWish(); return { day: g.day(), wish: p.wish, pav: p.pavilion }; });   // v0.10.138 第一章在惜字亭許願
  await step('clock', () => { const g = XIEYI.game, D = XIEYI.DAY; g.world.time = 239 * D + 0.3 * D; g.update(0.05); return { day: g.day() }; });
  // 一、三隻大魔王（照遊戲自己的流程：startFight 'none' → bossDown）
  for (const id of ['封豨', '修蛇', '大風']) await step('boss', ([id, gong]) => {
    const g = XIEYI.game, p = g.player, w = g.world, DB = G.DB, z = g.bossZone(id);
    const ok = (x, y) => { const d = DB[w.get(x, y)]; return d && d.kind !== 'water' && d.walk > 0; };
    const at = g.nearestTile(z.x, z.y, ok, 90) || [z.x, z.y]; g.jumpTo(at[0], at[1]);
    if (gong) { p.jingFor = id; }   // 取了經再去（一般人走的路；沒取經會留黑叉）
    p.inBoss[id] = true; g.startFight(id, gong ? 'jing' : 'none'); const e = g.bossEnt(); if (!e) return { id, err: 'no boss' };
    g.bossDown(e); return { id, rec: p.bosses[id], lv: g.level() };
  }, [id, MODE === 'gong']);

  // 二、走過的路、地界、傳送點；衣甲武器物品（跟第六格一樣）
  await step('tour+kit', (gong) => {
    const g = XIEYI.game, p = g.player, w = g.world, zs = G.zones(g.seed), Z = (id) => zs.find(z => z.id === id);
    const pts = [[0, 0], Z('封豨'), [0, 0], Z('修蛇'), Z('大風'), Z('共工')].map(o => Array.isArray(o) ? o : [o.x, o.y]);
    for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay); for (let s = 0; s <= L; s += 5) w.markSeen(Math.round(ax + (bx - ax) * s / L), Math.round(ay + (by - ay) * s / L), 11.7); }
    for (const id of ['封豨', '修蛇', '大風', '共工']) { const z = Z(id); if (!(p.zones || {})[id]) g.enterZone(z); w.markSeen(z.x, z.y, z.ext + 12); }
    for (const gt of G.gateNet(g.seed).list) if (gt.ring && ['封豨', '修蛇', '大風', '共工'].indexOf(gt.ring) >= 0 && !p.gates['n:' + gt.id]) g.lightGate(gt, false);
    const give = (n, c) => g.addItem(n, c || 1);
    if (gong) {   // 打得贏共工的人身上會有的：三件神兵（共工三相各要一件）、鎢鋼的刀劍農具一套、四個錦囊；吃的藥的只帶一趟的份，麻十束（繫一條維要六束，不夠自己上來採）
      p.pouches = 4; p.bag = p.bag.filter(s => s.n !== '肉' && s.n !== '蛇肉'); p.sel = 0; p.cour = Math.max(p.cour, g.levelAt(33));
      for (const n of ['燭龍焚溟', '九閽鳴雷', '青冥落羽', '鎢鋼劍', '鎢鋼刀', '彈弓', '鎢鋼鎬', '鎢鋼鋤', '鎢鋼斧']) give(n);
      for (const n of ['鮫綃', '布褲', '鎢鋼甲', '鎢鋼盔', '鎢鋼靴', '燈帽']) { give(n); const i = p.bag.findIndex(s => s.n === n); if (i >= 0) g.wearItem(i); }
      for (const [n, c] of [['藥', 6], ['丹', 3], ['烤肉', 8], ['烤大魚', 4], ['茶湯', 2], ['石子', 12], ['蠟燭', 6], ['木', 12], ['麻', 10], ['麻布', 4]]) give(n, c);
      g.barSig = ''; g.buildBag(); return { lv: g.level(), tools: p.tools.map(s => s.n), slots: g.slots(), bag: p.bag.map(s => s.n + (s.c || s.k || '')), worn: Object.values(p.worn).map(s => s && s.n) };
    }
    p.bag = p.bag.filter(s => s.n !== '肉' && s.n !== '蛇肉'); if (p.sel >= p.bag.length) p.sel = 0;
    for (const n of ['鎢鋼劍', '鎢鋼刀', '鎢鋼戈', '彈弓', '鎢鋼鎬', '鎢鋼鋤', '鎢鋼斧']) give(n);
    for (const n of ['鮫綃', '布褲', '鎢鋼甲', '鎢鋼盔', '鎢鋼靴', '燈帽']) { give(n); const i = p.bag.findIndex(s => s.n === n); if (i >= 0) g.wearItem(i); }
    for (const n of ['丹', '藥', '烤赤鱬', '烤何羅魚', '烤大魚', '烤肉', '黍酒', '茶湯', '石子', '蠟燭', '符紙', '麻']) give(n, 10);
    g.barSig = ''; g.buildBag();
    return { tools: p.tools.map(s => s.n), worn: Object.keys(p.worn).filter(k => p.worn[k]).length };
  }, MODE === 'gong');

  // 三、斃共工（照冒煙測試的做法：startFight → 打到一點命 → kill → gongTick）：給地維、立天柱下的碑
  await step('gong', (gong) => {
    const g = XIEYI.game, p = g.player, w = g.world, DB = G.DB, z = g.bossZone('共工');
    const ok = (x, y) => { const d = DB[w.get(x, y)]; return d && d.kind !== 'water' && d.walk > 0; };
    const at = g.nearestTile(z.x + 20, z.y, ok, 60) || [z.x + 20, z.y]; g.jumpTo(at[0], at[1]); p.inBoss['共工'] = true; if (gong) p.jingFor = '共工';
    g.startFight('共工', gong ? 'jing' : 'none'); const e = g.bossEnt(); if (!e) return { err: 'no gong' }; e.hp = 1; g.kill(e); g.gongTick(0.1);
    g.redeem(false); if (g.closeEnding) g.closeEnding();   // v0.10.138 還願
    document.querySelectorAll('.toast').forEach(t => t.remove()); g.talking = null; g.paused = false;
    return { redeemed: p.redeemed, slain: !!(p.bosses || {})['共工'], key2: !!p.key2, stele: p.gongStele || null };
  }, MODE === 'gong');

  // 三之二、停在這裡：人站在天柱旁、地縫邊（剛打完），早上，五維都好；地維的過場算演過了
  if (MODE === 'gong') await step('mode gong', () => {
    const g = XIEYI.game, p = g.player, C = g.ch2, D = XIEYI.DAY; if (!C.crack('front')) C.placeCrack(); const c = C.crack('front'); if (!c) return { err: 'no crack' };
    const t = (Math.floor(g.world.time / D) + 1) * D + 0.36 * D; for (const w of [g.world, g.front]) if (w) w.time = t;
    const at = g.nearestTile(c[0] + 2, c[1] + 3, (x, y) => { const d = G.DB[g.world.get(x, y)]; return d && d.kind !== 'water' && d.walk > 0; }, 20) || [c[0] + 1, c[1] + 2]; g.jumpTo(at[0], at[1]); p.fx = -1; p.fy = -1;
    g.ents.list = g.ents.list.filter(e => e.tame); Object.assign(p, { hp: p.maxHp || 100, food: 90, warm: 50, sta: 100, san: 90 }); g.weiWant = 0; if (p.wei) { delete p.wei.todo; p.wei.seen = p.wei.seen || g.day(); }
    for (let i = 0; i < 20; i++) g.update(0.05); document.querySelectorAll('.toast').forEach(t => t.remove()); g.talking = null; g.paused = false; if (p.worn['帽']) p.worn['帽'].fuel = g.hatMax();
    return { day: g.day(), cal: CAL.label(Math.floor(g.world.time / D)), lv: g.level(), under: g.under(), pos: [p.x, p.y], crack: c, bosses: p.bosses, gates: Object.keys(p.gates).length, next: g.nextSteps().slice(0, 4).map(o => o.t), hp: [p.hp, p.maxHp], test: g.test };
  });

  if (MODE !== 'gong') {   // 四到五之二：順地維下去以後
  // 四、地縫：到天柱下的地縫旁，順地維下去（不演過場）
  await step('down', () => {
    const g = XIEYI.game, p = g.player, C = g.ch2; if (!C.crack('front')) C.placeCrack();
    const c = C.crack('front'); if (!c) return { err: 'no crack' };
    g.jumpTo(c[0] + 1, c[1] + 2); C.noCut = true; C.cross('back'); C.noCut = false;
    for (let i = 0; i < 8 && g.talking; i++) g.talkPick(g.talking.choices.length - 1);
    return { under: g.under(), crack: c, hat: (p.worn['帽'] || {}).n };
  });

  // 五、第二章擺到立冬前一晚
  await pg.evaluate((v) => { window.__tw = v; }, MODE === 'tw');   // 檮杌還在：往大幽的關先不開
  const set = await step('ch2', () => {
    const g = XIEYI.game, p = g.player, C = g.ch2, B = C.back, DB = G.DB, st = C.st(), D = XIEYI.DAY;
    // 時間：今天的傍晚（一日的 0.86，離半夜還有六十來息）；地上紙背同一個鐘
    let di = Math.floor(g.world.time / D); while (!(CAL.term(di).name === '霜降' && CAL.term(di + 1).name === '立冬')) di++;   // 曆上的立冬前一天：半夜一過，曆上也正好是立冬
    const t = di * D + D * 0.86; for (const w of [g.world, g.front, C.back]) if (w) w.time = t;
    const day = g.day();
    st.been = st.been || day; st.houtu = Object.assign({ met: day, told: 1, gate: (B.gates.slice().sort((u, v) => Math.hypot(u.x - C.riftO().x, u.y - C.riftO().y) - Math.hypot(v.x - C.riftO().x, v.y - C.riftO().y))[0] || {}).id }   /* v0.10.138 離地縫最近的那一條根（原本是第一條，遠得很） */, st.houtu || {});
    // 三凶都斃，往下一塊的關都開了
    st.xiong = { qq: day - 9, tw: day - 6, tt: day - 3 }; C.openGate('0-2', false); if (!window.__tw) C.openGate('2-1', false);
    p.creatures = Array.from(new Set((p.creatures || []).concat(['土伯', '玄狐', '玄豹', '窮奇', '檮杌', '饕餮'])));
    // 四條維：西北最先，再東北、東南、西南
    st.nw = day - 12; st.knots = { NE: day - 10, SE: day - 7, SW: day - 4 }; C.applyKnots(); for (const K of B.knots) B.set(K.x, K.y, '結');
    // 四角的長明株：結（西北是地縫）五格內，找站得住的地
    const floor = (x, y) => { const ch = B.get(x, y), d = DB[ch]; return d && d.walk > 0 && d.kind !== 'water' && d.kind !== 'object' && ['結', '維', '罅', '株', '華'].indexOf(ch) < 0; };
    const anchor = { NW: C.riftO() }; for (const K of B.knots) anchor[K.id] = { x: K.x, y: K.y };
    st.trees = {}; const trees = {};
    for (const id of ['NW', 'NE', 'SE', 'SW']) {
      const a = anchor[id]; let best = null;
      for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const x = a.x + i, y = a.y + j, d = Math.hypot(i, j); if (d < 2.5 || d > 4.5 || !floor(x, y)) continue; const sp = C.treeSpot(x, y); if (!sp || sp.id !== id) continue; if (!best || Math.abs(d - 3) < best.k) best = { x, y, k: Math.abs(d - 3) }; }
      if (!best) { trees[id] = 'none'; continue; }
      B.set(best.x, best.y, '株'); st.trees[id] = { x: best.x, y: best.y, day: day - 6, grown: day - 3 }; trees[id] = [best.x, best.y];
    }
    // 交情、名字（自己從斷碑讀出來的）、噎鳴託的事做完
    st.trust = 26; st.named = 'read'; st.namedDay = day - 5; st.namedBy = 'pieced';
    st.yeming = Object.assign({}, st.yeming || {}, { met: st.yeming && st.yeming.met || day - 11, job: 4 });
    // 前面走過的：根路用過、黃獸與后土帶過路、網目用過（「下一步」不再從頭教）
    st.root1 = day - 11; st.rootN = Math.max(st.rootN || 0, 3); st.guide = { y: { st: 'done', at: day - 12, said: { end: 1 } }, h: { st: 'done', at: day - 11 } }; st.netUsed = 2;
    // 立冬倒數：明天立冬（今天是倒數的第三天）
    delete st.ttHeld; st.winter = { from: day - 2, said: 1 };
    // 人站在天柱下、地縫旁，面向地縫
    const o = C.riftO(); p.x = p.rx = o.x; p.y = p.ry = o.y + 2; p.fx = 0; p.fy = -1;
    if (p.worn['帽']) p.worn['帽'].fuel = g.hatMax();
    for (let i = 0; i < 20; i++) g.update(0.05);
    document.querySelectorAll('.toast').forEach(t => t.remove()); g.talking = null;
    return { day, cal: CAL.label(Math.floor(g.world.time / D)), calNext: CAL.term(Math.floor(g.world.time / D) + 1).name, time: +(g.world.time % D / D).toFixed(3), left: C.winterLeft(), canJoin: C.canJoin(), ttHold: C.ttHold(), trees, treeCount: C.treeCount(), trust: C.trust(), named: st.named, fight: g.fightKind(), flip: !!st.flip, under: g.under(), pos: [p.x, p.y], rift: [o.x, o.y], here: B.get(p.x, p.y), tools: p.tools.map(s => s.n) };
  });

  // 五之二、v0.10.138 停在別的地方
  if (MODE !== 'winter') await step('mode ' + MODE, (MODE) => {
    const g = XIEYI.game, p = g.player, C = g.ch2, B = C.back, st = C.st(), D = XIEYI.DAY, HU = CH2_HUNDUN, DB = G.DB;
    const pick = (n) => { for (let i = 0; i < (n || 12) && g.talking; i++) g.talkPick(0); }, noon = (d) => { const t = (Math.floor(g.world.time / D) + (d || 0)) * D + D * 0.42; for (const w of [g.world, g.front, B]) if (w) w.time = t; };
    const toRoot = () => { const gt = B.gates.find(o => o.id === st.houtu.gate), at = C.houtuSpot(gt); p.x = p.rx = at[0]; p.y = p.ry = at[1] + 3; for (let r = 0; r < 4 && !(DB[B.get(p.x, p.y)] || {}).walk; r++) p.y = p.ry = p.y - 1; };
    C.noCut = true;
    if (MODE === 'ne' || MODE === 'tw') {   // 回到只繫了西北、東北的時候：大玄、玄丘走過，檮杌還在
      delete st.winter; st.xiong = { qq: g.day() - 9 }; for (const z of ['2-1']) if (st.gates) delete st.gates[z];
      st.knots = { NE: g.day() - 1 }; C.applyKnots(); for (const K of B.knots) if (K.id !== 'NE') B.set(K.x, K.y, '維');
      for (const id of ['SE', 'SW']) { const t = st.trees[id]; if (t) { B.set(t.x, t.y, '坦'); delete st.trees[id]; } } st.houtu.trees = 2;
      st.named = undefined; delete st.named; delete st.namedDay; delete st.namedBy; st.trust = 9; st.houtu.heard = { NE: g.day() - 1 }; st.houtu.warm = 1; st.houtu.n = 0; st.houtu.met = st.houtu.met || 1; st.knotTip = 1; st.huaGift = 1;
      st.yeming = { met: g.day() - 8, job: 1, slip: g.day() - 6 }; st.yemTip = 1; delete st.vow; noon(0);
      if (MODE === 'tw') {   // v0.10.147 檮杌的門口：從大廳往外走十四步的地方，面向牠；刀、劍、戈排在最前面（同一樣兵器連打越打越頑，要換著打）
        const L = C.lairOf(2), gt = B.gates.slice().sort((a, b) => Math.hypot(a.x - L.x, a.y - L.y) - Math.hypot(b.x - L.x, b.y - L.y))[0], path = CH2_XIONG.route(B, [L.x, L.y], [gt.x, gt.y]) || [], q = path[Math.min(14, path.length - 1)] || [L.x, L.y + 8], at = Array.isArray(q) ? q : [q.x, q.y];
        p.x = p.rx = at[0]; p.y = p.ry = at[1]; const dx = L.x - at[0], dy = L.y - at[1]; if (Math.abs(dx) > Math.abs(dy)) { p.fx = Math.sign(dx); p.fy = 0; } else { p.fx = 0; p.fy = Math.sign(dy); }
        C.backEnts.list = C.backEnts.list.filter(e => e.type !== '檮杌'); delete st.twSeen; delete st.twWanTip; delete st.twShakeTip; p.creatures = p.creatures.filter(c => c !== '檮杌' && c !== '饕餮'); if (p.worn['帽']) p.worn['帽'].fuel = g.hatMax();
      }
    } else {
      delete st.winter; C.startFlip(); pick(); st.flip.waveT = 1e9;
      if (MODE === 'tou') { st.flip.p = 0.65; st.flip.stag = 5; C.flipTalkHoutu(); g.talkPick(g.talking.choices.findIndex(c => /讓光穿過去/.test(c.label))); pick(); HU.finish(C, g); HU.tick(C, g, 3); pick(); noon(1); toRoot(); for (let i = 0; i < 10; i++) g.update(0.05); }
      else { for (const k of ['NE', 'SE', 'SW', 'NW']) { if (st.flip) C.doCut(k); pick(); } noon(1); const pv = p.pavilion; g.jumpTo(pv.x, pv.y + 1); p.fx = 0; p.fy = -1; }
    }
    pick(); C.noCut = false; document.querySelectorAll('.toast').forEach(t => t.remove()); g.talking = null; g.paused = false;
    return { end: st.end, vow: st.vow, under: g.under(), pos: [p.x, p.y], knots: Object.keys(st.knots), day: g.day(), left: C.winterLeft(), next: g.nextSteps ? g.nextSteps().slice(0, 4).map(o => o.t) : null };
  }, MODE);
  }

  await step('wei', () => { const g = XIEYI.game, p = g.player; g.weiWant = 0; if (p.wei) { delete p.wei.todo; p.wei.seen = p.wei.seen || 240; } return p.wei || null; });   // v0.10.138 斃共工後的地維過場算演過了：不然一讀進來先演那一段
  // 六、存進第七格、匯出
  const res = await pg.evaluate((SLOT) => {
    const g = XIEYI.game; if (g.test) g.fillTest(); g.save(); if (g.slot !== SLOT) g.save(SLOT); const pack = XIEYI.Xfer.pack(SLOT);
    const s = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(SLOT)));
    return { name: pack && pack.name, text: pack && pack.text, test: s.test, ver: s.ver, seed: s.seed, diff: s.diff, brief: s.brief, side: s.player && s.player.ch2 && s.player.ch2.side };
  }, SLOT);
  fs.writeFileSync(out, res.text); delete res.text;
  console.log('saved', JSON.stringify(res));
  await pg.screenshot({ path: out.replace(/\.json$/, '.png') });
  console.log('errors', JSON.stringify(errs)); await b.close();
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });

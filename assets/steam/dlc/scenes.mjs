// 第二章 DLC 商店頁的截圖（v0.10.143，docs/DAILY.md〈二百九十八〉）：場景照 ../capture-shots.mjs 的寫法（1920×1080、一格 56 點、留著介面、不加宣傳字），從「剛斃共工」的存檔順地維下去再擺。
// 不劇透：不出現后土（識破前也不出現「土正」）、句龍、紙翻過來與三種結局，說話框也不入鏡。
// 用法：
//   python3 -m http.server 8131（專案根目錄）
//   NODE_PATH=$(npm root -g) node scripts/test-saves/make-winter.cjs 386721 存檔.json gong
//   SAVE=存檔.json SCENES=assets/steam/dlc/scenes.mjs GAME_URL=http://127.0.0.1:8131/index.html SHOT_LANG=en NODE_PATH=$(npm root -g) node assets/steam/capture-shots.mjs <輸出資料夾> [場景名,…]
// 頁面標題與格子照正式服（下面 routes 換掉 src/server.js；第二章全放）
import fs from 'node:fs';
const pack = JSON.parse(fs.readFileSync(process.env.SAVE || 'gong.json', 'utf8'));
const save = typeof pack.save === 'string' ? pack.save : JSON.stringify(pack.save || pack.data || pack);
export const url = '';
export const routes = [['**/src/server.js*', "window.XIEYI_SERVER = { name: '正式服', test: [], ch2: 'full' };"]];
export const init = { arg: save, fn: (s) => { try { localStorage.setItem('xieyi.save.v5.2', s); localStorage.setItem('xieyi.slot', '2'); localStorage.setItem('xieyi.resume', '2'); } catch (e) { /* ignore */ } } };
// 每個場景先跑：順地維下去（不演過場），關掉會自己走過來的（黃獸帶路、土伯、玄狐……），要的再擺
export const pre = () => {
  const g = XIEYI.game, p = g.player, C = g.ch2; if (!C.crack('front')) C.placeCrack(); const c = C.crack('front');
  g.jumpTo(c[0] + 1, c[1] + 2); C.noCut = true; C.cross('back'); for (let i = 0; i < 8 && g.talking; i++) g.talkPick(g.talking.choices.length - 1);
  const s = C.st(); s.guide = { y: { st: 'done', at: 1, said: { end: 1 } }, h: { st: 'done', at: 1 } }; s.lookTip = 1; s.root1 = g.day(); s.rootN = 2;
  const st = C.backEnts; st.list = [];
  window.__u = {
    C, B: C.back, st: s,
    to(x, y) { p.x = p.rx = p.fromX = x; p.y = p.ry = p.fromY = y; p.moveT = 0; g.renderer.camInit = false; },
    walk(x, y) { const d = G.DB[C.back.get(x, y)]; return !!d && d.walk > 0 && d.kind !== 'water'; },
    free(x, y, r) { for (let q = 0; q <= (r || 6); q++) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (Math.max(Math.abs(i), Math.abs(j)) === q && this.walk(x + i, y + j) && !(x + i === p.x && y + j === p.y) && !C.backEnts.at(x + i, y + j)) return [x + i, y + j]; return [x, y]; },
    only(keep) { C.backEnts.list = C.backEnts.list.filter(e => keep.indexOf(e) >= 0 || keep.indexOf(e.type) >= 0); },
    add(ty, x, y, o) { const at = this.free(x, y); return C.backEnts.add(ty, at[0], at[1], Object.assign({ moveT: 1e9 }, o)); },
  };
  // 身上的東西照走到紙背的人擺：不帶神兵（少一行小字）、沒用錦囊（囊一排就好）
  p.pouches = 0;
  window.__c.kit({ tools: ['鎢鋼劍', '鎢鋼刀', '彈弓', '鎢鋼鎬', '鎢鋼斧'], held: '鎢鋼劍', worn: ['鮫綃', '布褲', '鎢鋼甲', '鎢鋼盔', '鎢鋼靴', '燈帽'], bag: [['藥', 4], ['烤菌', 6], ['烤肉', 3], ['茶湯', 2], ['石子', 12], ['麻', 9], ['華', 2], ['土伯角', 2], ['螢囊', 1], ['拓片', 3], ['木', 8]], cour: 30 });
  if (p.worn['帽']) p.worn['帽'].fuel = g.hatMax();
  const day = g.day(), near = () => { const o = C.riftO(); return C.back.gates.slice().sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0]; };
  const far = () => { const o = C.riftO(); return C.back.gates.slice().sort((a, b) => Math.hypot(b.x - o.x, b.y - o.y) - Math.hypot(a.x - o.x, a.y - o.y))[0]; };   // 根下的人擱到最遠的那一處，不入鏡
  // 「下一步」照走到哪裡寫：root 見過后土、還沒繫；nw 西北繫了（去找窮奇）；ne、se 再往後。不停在「等土正」那一條上
  window.__u.at = (k) => { s.houtu = { met: day, told: 1, gate: far().id }; s.knotTip = 1; if (k !== 'root') s.nw = day; if (k === 'ne' || k === 'se') { s.xiong = { qq: day }; s.knots = { NE: day }; } if (k === 'se') { s.xiong.tw = day; s.knots.SE = day; } C.applyKnots(); };
  window.__u.near = near;
};
export default [
  { name: '01-rift', seed2: 1, warm: 1.5, vit: { food: 86, warm: 48, sta: 92, san: 82 },   // 剛下來：地上的光從縫裡漏下來，左右兩隻黃獸
    setup() { const u = window.__u, o = u.C.riftO(); delete u.st.root1; u.to(o.x + 1, o.y + 2); window.__c.face(0, -1); u.add('黃獸', o.x + 3, o.y + 1, { fx: -1, fy: 0 }); u.add('黃獸', o.x - 2, o.y + 2, { fx: 1, fy: 0 }); },
    frame() { window.__u.only(['黃獸']); }, frames: 20 },
  { name: '02-root', seed2: 2, warm: 1.5, vit: { food: 80, warm: 47, sta: 84, san: 78 },   // 若木的根下：根梢的若華自己亮著，螢繞著飛
    setup() { const u = window.__u, gt = u.near(); u.at('root'); u.to(gt.x, gt.y + 2); window.__c.face(0, -1); },
    frame() { window.__u.only([]); }, frames: 30 },
  { name: '03-camp', seed2: 9, warm: 1.5, vit: { food: 88, warm: 50, sta: 90, san: 86 },   // 根下的營地：砌磚、點灶、烤菌
    setup() { const u = window.__u, B = u.B, g = XIEYI.game, gt = u.near(); u.at('nw'); const cx = gt.x + 1, cy = gt.y + 5;
      for (let y = cy - 3; y <= cy + 4; y++) for (let x = cx - 7; x <= cx + 8; x++) if (['根', '華'].indexOf(B.get(x, y)) < 0) B.set(x, y, '坦');
      for (const [x, y, ch] of window.__c.house(cx, cy, 3, 2)) B.set(x, y, ch); B.set(cx - 2, cy - 1, '床'); B.set(cx + 2, cy - 1, '灶'); B.set(cx + 2, cy + 1, '櫃'); B.set(cx - 2, cy + 1, '燈');
      if (B.stoves) B.stoves.set ? 0 : 0; for (const [x, y] of [[-6, -1], [-5, 1], [-6, 2], [5, 0], [6, 2], [7, -1], [5, 3], [-4, 4], [2, 4]]) B.set(cx + x, cy + y, '菌'); for (const [x, y] of [[-5, -2], [6, -2], [-6, 3], [7, 1]]) B.set(cx + x, cy + y, '苔');
      B.set(cx - 5, cy + 3, '華'); u.to(cx, cy); window.__c.face(1, -1); },
    frame() { window.__u.only([]); }, frames: 30 },
  { name: '04-tubo', seed2: 7, warm: 0.3, vit: { food: 72, warm: 46, sta: 54, san: 58, hp: 0.8 },   // 土伯守著根門，九屈的身子追光而來
    setup() { const u = window.__u, g = XIEYI.game, gt = u.near(); g.player.creatures.push('土伯'); u.at('root'); u.to(gt.x + 3, gt.y + 3); window.__c.face(1, 0); u.e = u.C.spawnTubo(gt, ...u.free(gt.x - 6, gt.y + 1)); u.e.moveT = 0.2; },
    frame() { const u = window.__u, p = XIEYI.game.player; u.only([u.e]); if (Math.max(Math.abs(u.e.x - p.x), Math.abs(u.e.y - p.y)) <= 2) u.e.moveT = 1e9; }, frames: 50 },
  { name: '05-qiongqi', seed2: 3, warm: 0.3, vit: { food: 74, warm: 46, sta: 70, san: 66, hp: 0.72 },   // 窮奇：生翼的虎，專撲燈帽
    setup() { const u = window.__u, L = u.C.lairOf(0); u.at('nw'); Object.assign(u.st, { qqSeen: 1, clawTip: 1, qqLeapTip: 1, qqHeadTip: 1 }); const at = u.free(L.x, L.y + 1); u.to(at[0], at[1]);
      const e = u.e = u.add('窮奇', at[0] + 3, at[1] - 2, { hp: 1320, max: 1950, boss2: true, awake: true, home: [L.x, L.y], headCD: 99, leapCD: 99, fx: -1, fy: 0 }); window.__c.faceTo(e); e.leap = { t: 1.15, fromX: e.x, fromY: e.y }; },
    frame() { const u = window.__u; u.only([u.e]); }, frames: 22 },
  { name: '06-taowu', seed2: 4, warm: 0.3, vit: { food: 70, warm: 46, sta: 62, san: 64, hp: 0.64 },   // 檮杌一吼，手上的劍抖得握不住（v0.10.147）
    setup() { const u = window.__u, L = u.C.lairOf(2); u.at('ne'); Object.assign(u.st, { twSeen: 1, twWanTip: 1, twShakeTip: 1 }); const at = u.free(L.x, L.y + 1); u.to(at[0], at[1]);
      const e = u.e = u.add('檮杌', at[0] - 3, at[1] - 1, { hp: 1710, max: 2340, boss2: true, awake: true, home: [L.x, L.y], idle: 0, yinCD: 99, fx: 1, fy: 0 }); window.__c.faceTo(e); e.yin = { t: 0.9 }; },
    frame() { const u = window.__u; u.only([u.e]); }, frames: 60, until: () => !window.__u.e.yin, after: 12 },
  { name: '07-taotie', seed2: 5, warm: 0.2, vit: { food: 66, warm: 45, sta: 66, san: 60, hp: 0.58 },   // 饕餮：一顆卡在骨縫裡的頭，越餓咬得越遠（停在張口那一刻，不演怎麼破）
    setup() { const u = window.__u, L = u.C.lairOf(1); u.at('se'); Object.assign(u.st, { ttSeen: 1, ttSpitTip: 1, ttFoodTip: 1, ttHardTip: 1, ttHarm: 1 }); const at = u.free(L.x + 1, L.y + 2); u.to(at[0], at[1]);
      const e = u.e = u.add('饕餮', at[0] - 2, at[1] - 1, { hp: 1980, max: 3120, boss2: true, awake: true, home: [L.x, L.y], biteCD: 99, hu: 86, fx: 1, fy: 0 }); window.__c.faceTo(e); e.bite = { t: 1.3, r: 3 }; },
    frame() { const u = window.__u; u.only([u.e]); }, frames: 60, until: () => window.__u.e.bite && window.__u.e.bite.t < 0.2 },
  { name: '08-look', seed2: 6, warm: 0.4, vit: { food: 78, warm: 48, sta: 80, san: 76 },   // 低頭看紙：頭頂上是自己在地上的家，磚牆與田的墨透到這一面來
    setup() { const u = window.__u, g = XIEYI.game, F = g.front, gt = u.near(); u.at('nw'); const x0 = gt.x - 3, y0 = gt.y + 5; u.to(x0, y0); u.only([]);
      for (let y = -8; y <= 8; y++) for (let x = -10; x <= 10; x++) F.set(-(x0 + x), y0 + y, '草'); for (const [x, y, ch] of window.__c.house(0, -3, 4, 2)) F.set(-(x0 + x), y0 + y, ch);
      F.set(-(x0 - 2), y0 - 4, '床'); F.set(-(x0 + 3), y0 - 4, '灶'); for (let y = 2; y <= 4; y++) for (let x = -5; x <= 0; x++) F.set(-(x0 + x), y0 + y, '田'); for (const [x, y] of [[3, 2], [5, 1], [4, 4], [-6, -1], [-7, 1]]) F.set(-(x0 + x), y0 + y, '麻'); for (const [x, y] of [[6, -4], [7, -2], [6, 4], [-7, -5], [-6, 5], [2, 5]]) F.set(-(x0 + x), y0 + y, '木');
      u.C.lookDown(); },
    frame() { window.__u.only([]); }, frames: 45 },
  { name: '09-knot', seed2: 8, warm: 1, vit: { food: 72, warm: 46, sta: 88, san: 80 },   // 黑水裡的泥洲，把斷了的地維繫起來
    setup() { const u = window.__u, g = XIEYI.game, K = u.B.knots.find(k => k.id === 'SE'); u.at('ne'); u.st.xiong.tw = 1; const at = u.free(K.x + 1, K.y + 1, 3); u.to(at[0], at[1]); g.player.fx = Math.sign(K.x - at[0]); g.player.fy = Math.sign(K.y - at[1]); g.pressGather(); },
    frame() { window.__u.only([]); }, frames: 70 },
];

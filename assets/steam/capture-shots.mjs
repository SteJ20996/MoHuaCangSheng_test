// Steam 商店頁的九張截圖（2026-12-10 照 v0.9.207 重拍：v0.9.190 起介面換了畫風——左上五維圈環、印在左下；v0.9.207 暖改溫）。
// 遊戲引擎自己畫的實機畫面：1920×1080、一格 56 點（遊戲裡放大到底就是 56）、留著遊戲介面、不疊預告片的光影、不加宣傳字。
// 場面照 SteJoy 庫錄預告的辦法擺（tools/capture/shots.mjs、tools/fight/shots.mjs）：假時鐘停住、一步一步推，亂數定下來，同一張每次拍都一樣
// （燈火搖曳這類用的是不定的亂數，重拍會差幾百個像素，看不出來）。
//
// 用法（要在正式庫：測試服的頁面標題寫測試服、還帶測試格；桌面版的頁面字型是本機的）：
//   python3 scripts/build-single.py && (cd desktop && npm ci && node copy-game.mjs --steam)
//   python3 -m http.server 8125 --directory desktop/app
//   NODE_PATH=$(npm root -g) node assets/steam/capture-shots.mjs <輸出資料夾> [場景名,…]
// 每個場景寫一張 PNG（無損）；轉成上 Steam 的 JPG（品質 92、色度不抽樣）：
//   python3 -c "import sys,glob,os;from PIL import Image;[Image.open(f).convert('RGB').save(os.path.join(sys.argv[2],os.path.basename(f)[:-4]+'.jpg'),quality=92,subsampling=0,optimize=True) for f in glob.glob(sys.argv[1]+'/*.png')]" <輸出資料夾> assets/steam/screenshots
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }

const OUT = process.argv[2] || 'steam-shots';
const only = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3].split(',') : null;
const BASE = process.env.GAME_URL || 'http://127.0.0.1:8125/index.html';
const W = 1920, H = 1080, TILE = 56, STEP = 1000 / 30;
fs.mkdirSync(OUT, { recursive: true });

// 每個場景都先跑：關掉真隨機的事件、亂數定下來、人不會死、五維照場景給的數
const COMMON = ({ seed2, vit, lang }) => {
  const g = XIEYI.game, w = g.world, p = g.player;
  if (window.EN && EN.lang !== (lang === 'en' || lang === 'ja' ? lang : '')) EN.set(lang === 'en' || lang === 'ja' ? lang : '');
  if (window.I18N && !!I18N.hans !== (lang === 'hans')) I18N.set(lang === 'hans' ? 'hans' : 'hant');
  if (g.langChanged) g.langChanged();
  let s = (seed2 * 2654435761) >>> 0;   // mulberry32（跟第二支預告一樣）
  Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  { let t = (seed2 * 2246822519 + 3266489917) >>> 0; U.trueRand = () => { t = (t + 0x6D2B79F5) >>> 0; let r = t; r = Math.imul(r ^ (r >>> 15), r | 1); r ^= r + Math.imul(r ^ (r >>> 7), r | 61); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  // 冒煙測試開頭那一串：真隨機的天氣、霧、浪、魔物、提醒先全關（場景自己要的再開）
  g.ents.seaP = 0; g.ents.toothP = 0; g.ents.harpyP = 0; g.ents.birdP = 0; g.ents.snuffP = 0; g.ents.dashT = 1e9;
  w.fogP = 0; w.fogStep = 1e9; g.warnEnabled = false; g.visitsOn = false; g.douOn = false; w.hailP = 0; g.hatEveOn = false;
  g.swellP = 0; g.billowP = 0; g.waves = []; g.ambOn = false; g.sealOn = false; if (window.WEI) WEI.off = true;
  g.scoutOn = false; g.guOn = false; g.xuanOn = false; g.nextSayOn = false;   // 探路的魄、蠱、「先去見玄武」與「下一步換了」的紙籤（v0.9.223–v0.9.235）
  w.snowP = 0; w.thunderP = 0; w.galeP = 0; w.breezeP = 0; w.galeRuinP = 0; w.galeScareP = 0; g.galePushP = 0;
  w.rainUntil = 0; w.nextRainAt = 1e12;
  p.tut = Object.assign(p.tut || {}, { farm: 1, mouse: 1, pounce: 1, sparrowLocust: 1, roomFit: 1 });
  if (G.GEN >= 3) { p.masses = {}; for (const m of G.masses(g.seed).list) p.masses[m.id] = 1; }   // 登過的陸塊不跳取名框
  g.askName = () => {};
  g.renderer.tile = 56;
  // 初見的名籤：照舊記進見聞錄，名籤不擱（場景要哪一種的名籤寫在 meet）
  const saw0 = Object.getPrototypeOf(g).saw;
  g.saw = function (type, e) { if (window.__meet && window.__meet.indexOf(type) >= 0) return saw0.call(this, type, e); if (p.creatures.indexOf(type) < 0) p.creatures.push(type); };
  const V = Object.assign({ hp: 1, food: 82, warm: 51, sta: 90, san: 84 }, vit || {});
  setInterval(() => { p.hp = U.r4((p.maxHp || 100) * V.hp); p.san = V.san; p.food = V.food; p.warm = V.warm; p.sta = V.sta; p.insane = false; p.knock = 0; p.dead = false; }, 100);
  const DAY = XIEYI.DAY;
  window.__c = {
    DAY,
    at(day, frac) { w.time = DAY * day + DAY * frac; g.sunC = null; },
    dusk(day) { w.time = DAY * day; g.sunC = null; return g.duskT(); },
    dawn(day) { w.time = DAY * day; g.sunC = null; return g.sunDay().dawn; },
    key(code, down) { window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true })); },
    // 收掉紙籤、名籤、題字（連 #marks-svg 的牽線）、正上方的提示、成就小籤與狀態列底下那行字；keep 給要留的
    clean(keep) {
      keep = keep || {};
      for (const m of (g.marks || []).slice()) { if (keep.meet && m.k === 'meet' && m.e && keep.meet.indexOf(m.e.type) >= 0) continue; m.gone = true; if (m.el) m.el.remove(); }
      g.marks = (g.marks || []).filter(m => !m.gone);
      try { g.tickMarks(true, 0); } catch (e) { const svg = document.getElementById('marks-svg'); if (svg && !g.marks.length) svg.innerHTML = ''; }
      { const t = document.getElementById('toasts'); if (t) for (const el of [...t.children]) if (!(keep.toasts && keep.toasts.some(w => el.textContent.indexOf(w) >= 0))) el.remove(); }
      { const nt = document.getElementById('sd-next-t'); if (nt && g.nextPick) { const s = g.nextPick(); if (s && s[0]) nt.textContent = s[0].t || ''; } }
      const a = document.getElementById('achpops'); if (a) a.innerHTML = '';
      if (!keep.msg) { g.msgText = ''; g.msgUntil = 0; }
    },
    put(x, y) { p.x = p.rx = x; p.y = p.ry = y; g.renderer.camInit = false; },
    fill(x0, y0, x1, y1, ch) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) w.set(x, y, ch); },
    house(cx, cy, hw, hh) {   // 一間屋：外框是磚，下面中間一扇門，上面與左邊各有窗；照砌的順序排好的 [x, y, 字]
      const out = [];
      for (let x = cx - hw; x <= cx + hw; x++) out.push([x, cy - hh]);
      for (let y = cy - hh + 1; y <= cy + hh; y++) out.push([cx + hw, y]);
      for (let x = cx + hw - 1; x >= cx - hw; x--) out.push([x, cy + hh]);
      for (let y = cy + hh - 1; y > cy - hh; y--) out.push([cx - hw, y]);
      return out.map(([x, y]) => [x, y, (y === cy + hh && x === cx) ? '門' : (y === cy - hh && Math.abs(x - cx) === Math.ceil(hw / 2)) ? '窗' : (x === cx - hw && y === cy) ? '窗' : '磚']);
    },
    // 身上的東西：tools 具欄（held 拿在手上）、worn 衣甲、bag 囊 [名, 數]、cour 膽氣第幾重
    kit({ tools, held, worn, bag, cour }) {
      p.tools = []; p.tool = -1; p.bag = []; p.sel = 0;
      for (const k in p.worn) p.worn[k] = null;
      for (const n of tools || []) g.addItem(n, 1);
      if (held) { const i = p.tools.findIndex(t => t.n === held); if (i >= 0) p.tool = i; }
      for (const n of worn || []) { g.addItem(n, 1); const i = p.bag.findIndex(s => s.n === n); if (i >= 0) g.wearItem(i); }
      for (const [n, c] of bag || []) g.addItem(n, c);
      if (cour !== undefined) p.cour = g.levelAt(cour);
      g.prevTool = null; g.barSig = ''; if (g.buildBag) g.buildBag();
    },
    met() { p.xuan = { day: 20 }; p.xuanTold = 1; },   // 見過玄武（v0.9.235）：打大魔王的場面，正上方的「下一步」才不會還寫「先見玄武」
    hp(k) { const e = g.bossEnt(); if (e) e.hp = Math.round((e.max || G.DB[e.type].hp) * k); },   // 大魔王剩幾成血：五成以下環上冒文火、兩成以下旺火（v0.9.231）
    face(dx, dy) { p.fx = dx; p.fy = dy; },
    faceTo(e) { p.fx = Math.sign(e.x - p.x); p.fy = Math.sign(e.y - p.y); },
    near(x, y, type, r) { return g.nearestTile(x, y, (a, b) => g.ents.canStand(type || '人', a, b, true) && !g.ents.at(a, b), r || 20) || [x, y]; },
    only() { g.ents.list = g.ents.list.filter(e => e.tame || e.type === '魚'); },   // 清掉旁邊的獸
    noGhosts() { g.ents.list = g.ents.list.filter(e => e.type !== '魄'); },
    sea(x0, y0, re) {   // 找一片開闊的水：方圓三四格都是
      const wet = (x, y) => (re || /[淼水]/).test(w.base(x, y));
      const clear = (x, y) => { for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) if (!wet(x + i, y + j)) return false; return true; };
      for (let r = 0; r < 200; r += 3) for (let y = y0 - r; y <= y0 + r; y += 3) for (let x = x0 - r; x <= x0 + r; x += 3) if ((Math.abs(x - x0) === r || Math.abs(y - y0) === r) && clear(x, y)) return [x, y];
      return [x0, y0];
    },
    sail(x, y, kind) { p.x = p.rx = x; p.y = p.ry = y; p.sailing = true; p.ship = World.newShip(kind || '孤帆'); g.shipNow(); g.renderer.camInit = false; },
    // 開一場大魔王的仗：人放在地界中心偏 (dx, dy)，魔王挪到人旁邊 (bx, by)
    fight(id, dx, dy, bx, by, extra) {
      const z = g.bossZone(id), at = this.near(z.x + dx, z.y + dy);
      p.x = p.rx = at[0]; p.y = p.ry = at[1];
      g.startFight(id, 'none');
      const e = g.bossEnt();
      if (e && bx !== undefined) { const b = g.nearestTile(at[0] + bx, at[1] + by, (a, c) => (e.type === '共工' ? g.ents.gongFits(e, a, c, e.mode) : g.ents.canStand(e.type, a, c, true)) && !(a === p.x && c === p.y), 8) || [at[0] + bx, at[1] + by]; e.x = e.rx = b[0]; e.y = e.ry = b[1]; }
      if (e && extra) Object.assign(e, extra);
      g.renderer.camInit = false;
      return e;
    },
  };
};

// 晚期場景身上都帶著鎬與斧：少了哪一樣，正上方的「下一步」會建議開局的「磨幾件石器」
let SCENES = [
  {   // 一、夜裡點燈：元宵夜，屋裡點著燈、窗與門透出光；魄在光外的暗處徘徊
    name: '01-night-lamp', seed2: 1, warm: 2.5,
    vit: { food: 74, warm: 53, sta: 80, san: 71 },
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player, w = g.world; const d = c.dusk(14); c.at(14, Math.min(0.97, d + 0.1));
      const cx = p.x + 1, cy = p.y + 1; c.fill(cx - 11, cy - 7, cx + 11, cy + 8, '草');
      for (const [x, y, ch] of c.house(cx, cy, 3, 2)) w.set(x, y, ch);
      w.set(cx - 2, cy - 1, '床'); w.set(cx + 2, cy - 1, '灶'); w.set(cx + 2, cy + 1, '櫃'); w.set(cx - 2, cy + 1, '燈');
      w.set(cx + 1, cy + 3, '燈'); for (let i = -6; i <= -3; i++) { w.set(cx + i, cy + 4, '田'); w.set(cx + i, cy + 5, '田'); }
      for (const [x, y] of [[cx - 9, cy - 5], [cx - 8, cy - 6], [cx + 8, cy - 5], [cx + 9, cy + 4], [cx + 10, cy - 1], [cx - 10, cy + 2], [cx - 9, cy + 6], [cx + 10, cy + 6]]) w.set(x, y, '木');
      p.bed = { x: cx - 2, y: cy - 1 };
      c.put(cx - 1, cy); c.face(1, 0);
      c.kit({ tools: ['石刀', '石鎬', '石斧'], held: '石刀', worn: ['衣', '布褲', '布帽'], bag: [['木', 9], ['石子', 6], ['果', 5], ['烤魚', 2], ['麻', 4], ['蠟燭', 2]], cour: 3 });
      g.ents.dashT = 1e9; g.ents.list = g.ents.list.filter(e => e.tame || e.type === '魚');
      for (const [x, y] of [[cx + 7, cy - 4], [cx - 8, cy + 3], [cx + 6, cy + 6], [cx - 6, cy - 5]]) { const e = g.ents.add('魄', x, y, {}); e.moveT = 1e9; }   // 定在燈光外緣（燈三格內就煙滅）
    },
  },
  {   // 二、觀星：七夕夜晴，往東抬頭，織女與河鼓（牽牛）之間鵲搭起了橋
    name: '02-stargazing', seed2: 2, warm: 2, keep: { toasts: ['七夕', 'Qixi'] },
    setup() {
      const c = window.__c, g = XIEYI.game; const d = c.dusk(186); c.at(186, Math.min(0.98, d + 0.08));
      c.only(); c.face(1, 0);
      g.gazeCulture = 0; g.toggleGaze();
    },
    frame() { const g = XIEYI.game; window.__c.only(); if (!g.gaze) return; if (g.gaze.ink) g.gaze.ink.clear(); g.gaze.hit = g.hitN || 0; g.gaze.dir = 0; g.gaze.s = 1; g.gaze.az = 1.5; g.gaze.alt = 1.2; if (g.sky) g.sky.mwKey = null; },
    frames: 30,
    paint() { const g = XIEYI.game; g.renderer.draw(g, 0, g.animT || 0); if (g.gaze) g.gazeTick(0, false); },
  },
  {   // 三、種田：夏至前後一大片田，從苗、秀到熟，字一組一組長；田中間立著稻草人
    name: '03-farming', seed2: 3, warm: 1.5,
    vit: { food: 88, warm: 54, sta: 76, san: 90 },
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player, w = g.world; c.at(150, 0.42);
      const px = p.x, py = p.y; c.fill(px - 18, py - 8, px + 18, py + 8, '草');
      w.onCrop = null; w.catNear = () => true; w.scared = () => true;
      const rows = { '-3': '黍', '-2': '稷', '-1': '菽', '1': '稷', '2': '黍', '3': '菽' }, DAY = c.DAY, x0 = px - 11, x1 = px + 11;
      for (const j of Object.keys(rows)) for (let x = x0; x <= x1; x++) {
        const y = py + +j, kind = rows[j], grow = G.CROPS[kind].grow, t = (x - x0) / (x1 - x0); w.set(x, y, '田'); w.plant(x, y, kind);
        const age = t < 1 / 3 ? 1 + (0.55 * grow - 1.2) * t * 3 : t < 2 / 3 ? 0.55 * grow + 0.45 * grow * (t - 1 / 3) * 3 - 0.2 : grow + 6 * (t - 2 / 3) * 3;   // 越往東種得越早：苗、秀、熟各三分之一
        const r = w.crops.get(U.key(x, y)); r.pk = 0; r.ms = 0; r.t = U.r4(w.time - DAY * age);
      }
      w.cropDay = -1; w.cropTick();
      w.set(px + 6, py, '偶'); w.addScarecrow(px + 6, py);
      for (const [x, y] of [[px - 15, py - 5], [px - 14, py + 5], [px + 14, py - 5], [px + 15, py + 4], [px + 13, py + 6]]) w.set(x, y, '木');
      c.put(px, py); c.face(0, -1);
      c.kit({ tools: ['鋼刀', '鋼鋤', '鋼斧', '鋼鎬'], held: '鋼鋤', worn: ['衣', '布褲', '布帽', '布靴'], bag: [['稷', 8], ['黍', 6], ['菽', 5], ['木', 14], ['果', 3], ['黍糕', 2]], cour: 12 });
      if (window.EN && EN.lang === 'en') { for (const s of p.bag) if (g.aged(s.n)) s.ds = g.fruitDays(s).map(d => d - 60); g.barSig = ''; g.buildBag(); }   // v0.9.218 英文的「×8 new」折成兩行、格子裡切掉；放過兩個月的穀不標
      window.__c.only();
    },
    frame() { window.__c.only(); },   // 動物照亂數走，日文那張走進來一頭牛（2027-01-02）：這一張只拍田
  },
  {   // 四、雷雨：傍晚雷雨，雷劈在屋外，另一道正要落下
    name: '04-thunderstorm', seed2: 4, warm: 0,
    vit: { food: 70, warm: 46, sta: 85, san: 66 },
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player, w = g.world; const d = c.dusk(150); c.at(150, d + 0.012);
      const cx = p.x + 1, cy = p.y + 1; c.fill(cx - 11, cy - 7, cx + 11, cy + 8, '草');
      for (const [x, y, ch] of c.house(cx, cy, 3, 2)) w.set(x, y, ch);
      w.set(cx - 2, cy - 1, '床'); w.set(cx + 2, cy - 1, '灶'); w.set(cx + 2, cy + 1, '櫃'); w.set(cx - 2, cy + 1, '燈'); w.set(cx + 1, cy + 3, '燈');
      for (const [x, y] of [[cx - 9, cy - 5], [cx - 8, cy - 6], [cx + 8, cy - 5], [cx + 9, cy + 4], [cx + 10, cy - 1], [cx - 10, cy + 2], [cx - 9, cy + 6], [cx + 7, cy + 7]]) w.set(x, y, '木');
      p.bed = { x: cx - 2, y: cy - 1 };
      c.put(cx, cy); c.face(0, 1);
      c.kit({ tools: ['鋼刀', '彈弓', '鋼鎬', '鋼斧'], held: '鋼刀', worn: ['衣', '布褲', '鐵甲', '布帽', '布靴'], bag: [['木', 20], ['磚', 6], ['烤肉', 3], ['果', 4], ['麻', 6], ['蠟燭', 3]], cour: 14 });
      c.only();
      w.wx = 'thunder'; w.rainUntil = w.time + c.DAY;
      g.boltT = 1e9; window.__home = { cx, cy };
    },
    frame({ f }) {
      const g = XIEYI.game, h = window.__home; g.boltT = 1e9;
      if (f === 2) g.boltWarn(h.cx + 6, h.cy + 4);
      if (f === 26) g.boltWarn(h.cx - 7, h.cy - 3);
    },
    frames: 40,
  },
  {   // 五、海上遇蜃：孤帆在外海，蜃浮在船邊；北邊一組湧、南邊一道濤一起壓過來
    name: '05-sea-shen', seed2: 5, warm: 0,
    vit: { food: 66, warm: 44, sta: 72, san: 58 },
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player, w = g.world; c.at(95, 0.42);
      const open = (x, y) => { for (let i = -18; i <= 18; i += 6) for (let j = -12; j <= 12; j += 6) if (!w.openSea(x + i, y + j, 16)) return false; return true; };
      const cand = []; for (let y = -150; y <= 150; y += 6) for (let x = 150; x <= 480; x += 6) cand.push([x, y]); cand.sort((a, b) => Math.hypot(a[0] - 220, a[1]) - Math.hypot(b[0] - 220, b[1]));
      const at = cand.find(([x, y]) => open(x, y)) || [260, 0];
      c.sail(at[0], at[1], '孤帆'); c.face(1, 0);
      c.kit({ tools: ['鎢鋼劍', '燭龍焚溟', '彈弓', '鋼鎬', '鋼斧'], held: '鎢鋼劍', worn: ['內襯', '布褲', '鐵甲', '鐵盔', '鐵靴'], bag: [['烤魚', 6], ['淡水瓶', 2], ['木板', 4], ['石子', 12], ['藥', 2]], cour: 22 });
      c.only();
      window.__e = g.ents.add('蜃', at[0] + 3, at[1] + 1, { moveT: 1e9, atk: 1e9, fogT: 1e9 });
      window.__at = at;
    },
    frame({ f }) {
      const g = XIEYI.game, at = window.__at;
      if (f === 1) g.addWave('湧', at[0] + 2, at[1] - 5, [0, 1], { len: 18, rows: 3, run: 18, seed: 11 });
      if (f === 2) g.addWave('濤', at[0] - 1, at[1] + 4, [0, -1], { len: 26, run: 24, seed: 5 });
    },
    frames: 24,
  },
  {   // 六、封豨：桑林裡蓄力，要衝過來的那一條路先泛紅
    name: '06-fengxi-charge', seed2: 11, warm: 0,
    vit: { food: 72, warm: 50, sta: 64, san: 70, hp: 0.82 },
    setup() {
      const c = window.__c, g = XIEYI.game; c.at(33, 0.45);
      c.kit({ tools: ['九閽鳴雷', '鎢鋼劍', '彈弓', '鎢鋼鎬', '鎢鋼斧'], held: '九閽鳴雷', worn: ['內襯', '布褲', '鎢鋼甲', '鎢鋼盔', '鎢鋼靴'], bag: [['烤肉', 5], ['藥', 3], ['稷粥', 2], ['石子', 10]], cour: 31 });
      c.met(); const e = c.fight('封豨', 0, 0, -6, 0, { chargeCD: 0, quakeCD: 99, callCD: 99, eatCD: 99, moveT: 0.15 }); c.hp(0.42);   // 從左邊衝過來：英文「拿著神兵」那一行在右邊，會蓋到牠
      c.face(-1, 0); window.__e = e;
    },
    until: () => { const e = window.__e; return e && e.state === 'wind'; },
    after: 4,
    frames: 90,
  },
  {   // 七、修蛇：洞庭裡纏住船，人在船上找角度打頭
    name: '07-xiushe', seed2: 12, warm: 0, keep: { msg: true },
    vit: { food: 68, warm: 47, sta: 70, san: 62, hp: 0.74 },
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player; c.at(34, 0.5);
      c.met(); p.bosses = { '封豨': { day: 33 } };
      c.kit({ tools: ['鎢鋼劍', '燭龍焚溟', '彈弓', '鎢鋼鎬', '鎢鋼斧'], held: '鎢鋼劍', worn: ['內襯', '布褲', '鎢鋼甲', '鎢鋼盔', '鎢鋼靴'], bag: [['烤魚', 5], ['藥', 3], ['淡水瓶', 2], ['木板', 3]], cour: 32 });
      const z = g.bossZone('修蛇'), [x, y] = c.sea(z.x + 4, z.y + 2, /[湖]/); c.sail(x, y, '孤帆');
      g.startFight('修蛇', 'none');
      const e = g.bossEnt(); if (e) { const b = c.near(x + 9, y + 2, '修蛇', 6); e.x = e.rx = b[0]; e.y = e.ry = b[1]; e.tail = []; Object.assign(e, { diveCD: 99, gapeCD: 99, coilCD: 0, under: false, moveT: 0.1 }); } c.hp(0.63);
      c.face(1, 0); window.__e = e;
    },
    frames: 120,
    until: () => { const e = window.__e; return e && e.state === 'coilWind'; },
    after: 10,
  },
  {   // 八、共工：不周山，共工召下隕石，地上的「◎」一息半後砸下
    name: '08-gonggong', seed2: 15, warm: 0, keep: { msg: true },
    vit: { food: 76, warm: 50, sta: 68, san: 60, hp: 0.68 },
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player; c.at(60, 0.5);
      c.met(); p.bosses = { '修蛇': { day: 34 }, '封豨': { day: 33 }, '大風': { day: 41 } };
      c.kit({ tools: ['九閽鳴雷', '燭龍焚溟', '青冥落羽', '鎢鋼劍', '鎢鋼鎬', '鎢鋼斧'], held: '九閽鳴雷', worn: ['鮫綃', '布褲', '鎢鋼甲', '鎢鋼盔', '鎢鋼靴', '燈帽'], bag: [['烤肉', 6], ['藥', 4], ['稷粥', 3], ['淡水瓶', 2]], cour: 36 });
      const e = c.fight('共工', 0, -38, -4, 0, Object.assign(g.ents.gongFresh('land'), { modeT: 999, meteorCD: 0.6, buttCD: 9 })); c.hp(0.18);
      c.faceTo(e); window.__e = e;
    },
    frames: 42,
  },
  {   // 九、畢方：入夜，畢方叫一聲，身邊冒出圈、一息後燒起訛火
    name: '09-bifang', seed2: 9, warm: 0, keep: { meet: ['畢'] }, meet: ['畢'],
    vit: { food: 70, warm: 58, sta: 74, san: 68, hp: 0.86 },
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player, w = g.world; const d = c.dusk(44); c.at(44, d + 0.01);
      for (let y = p.y - 6; y <= p.y + 6; y++) for (let x = p.x - 9; x <= p.x + 9; x++) if (!/[木林森]/.test(w.get(x, y)) || Math.abs(x - p.x) < 6) w.set(x, y, '土');
      c.met(); p.bosses = { '封豨': { day: 33 }, '修蛇': { day: 34 }, '大風': { day: 41 } };
      c.kit({ tools: ['九閽鳴雷', '燭龍焚溟', '青冥落羽', '鎢鋼劍', '鋼鎬', '鋼斧'], held: '鎢鋼劍', worn: ['內襯', '布褲', '鐵甲', '鐵盔', '鐵靴'], bag: [['烤肉', 4], ['藥', 2], ['果', 6], ['木', 12]], cour: 26 });   // 三件神兵都帶著：少了的話「下一步」寫「還缺……」，英文日文太長會被截成「…」（2027-01-02）
      c.only();
      window.__e = g.ents.add('畢', p.x + 4, p.y + 1, { cryT: 99, moveT: 1e9 });
      for (const [dx, dy] of [[-2, -1], [-1, 1], [1, -2], [2, 2], [-3, 2], [3, -1], [0, 3]]) g.falseFire(p.x + dx, p.y + dy);   // 牠一路跳過來、落腳的地方都燒起了訛火
      c.face(1, 0);
    },
    frame() { window.__c.noGhosts(); },
    frames: 45,
  },
];

// v0.10.143 別組的場景（第二章 DLC 的在 dlc/scenes.mjs）：SCENES=檔案，那個檔另給 init（每一頁先跑的，存檔這類）、url（怎麼開）、routes（換掉哪幾個檔）
let EXT = null; if (process.env.SCENES) { EXT = await import(pathToFileURL(path.resolve(process.env.SCENES)).href); SCENES = EXT.default; }
const browser = await chromium.launch({ env: { ...process.env, LANG: 'C.UTF-8' } });
for (const sc of SCENES) {
  if (only && !only.includes(sc.name)) continue;
  const t0 = Date.now();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'zh-TW' });
  page.on('pageerror', e => console.log('  pageerror', sc.name, e.message));
  await page.addInitScript((lang) => { try { localStorage.setItem('xieyi.tut', 'test'); localStorage.setItem('xieyi.rushTold', '1'); if (lang) localStorage.setItem('xieyi.lang', lang); } catch (e) { /* ignore */ } }, process.env.SHOT_LANG || '');   // 語言先存好再開：開局後才換，頭目戰那幾個場景的難度存檔小籤來不及重畫，會留著中文
  if (EXT && EXT.init) await page.addInitScript(EXT.init.fn, EXT.init.arg);
  if (EXT && EXT.routes) for (const [u, body] of EXT.routes) await page.route(u, (r) => r.fulfill({ contentType: 'text/javascript; charset=utf-8', body }));
  await page.clock.install({ time: new Date('2026-11-04T10:00:00Z') });
  await page.clock.pauseAt(new Date('2026-11-04T10:00:00.500Z'));
  await page.goto(BASE + (EXT && EXT.url !== undefined ? EXT.url : '?autostart=1&over=1&seed=' + (sc.seed || 7)), { waitUntil: 'load' });
  for (let i = 0; i < 300; i++) { await page.clock.runFor(100); if (await page.evaluate(() => !!(window.XIEYI && XIEYI.game && XIEYI.game.player))) break; }
  await page.clock.runFor(1500);   // 開局的提示跳完
  await page.evaluate(COMMON, { seed2: sc.seed2 || 1, vit: sc.vit || null, lang: process.env.SHOT_LANG || '' });
  await page.evaluate((m) => { window.__meet = m || []; }, sc.meet || null);
  if (EXT && EXT.pre) await page.evaluate(EXT.pre);
  await page.evaluate(sc.setup);
  await page.evaluate(() => window.__c.clean());   // 穿衣甲、拿出工具那幾句提示
  if (sc.warm) await page.clock.runFor(sc.warm * 1000);
  const n = sc.frames || 1; let done = -1;
  for (let f = 0; f < n; f++) {
    if (sc.frame) await page.evaluate(sc.frame, { f, n });
    await page.clock.runFor(STEP);
    if (sc.until && done < 0 && await page.evaluate(sc.until)) { done = f; if (!sc.after) break; }
    if (done >= 0 && f >= done + (sc.after || 0)) break;
  }
  await page.evaluate((k) => window.__c.clean(k), sc.keep || null);
  await page.evaluate(() => { const g = XIEYI.game; g.statusAt = 0; g.msgAt = 0; });   // 狀態列、「面前」那行每 0.4 息才量一次寬；場景短的來不及量，英文會壓到五維
  await page.clock.runFor(STEP);   // 介面照收過的樣子再畫一幀
  if (sc.paint) await page.evaluate(sc.paint);
  const info = await page.evaluate(() => { const g = XIEYI.game, p = g.player, e = g.bossEnt && g.bossEnt(); return { day: Math.floor(g.world.time / XIEYI.DAY) + 1, x: p.x, y: p.y, tile: g.renderer.tile, boss: e ? [e.type, e.state, Math.round(e.hp)] : null, paused: g.paused, open: [...document.querySelectorAll('.overlay:not(.hidden), #talk:not(.hidden), #namebox:not(.hidden)')].map(el => el.id) }; });
  await page.screenshot({ path: path.join(OUT, sc.name + '.png') });
  console.log(sc.name, JSON.stringify(info), done >= 0 ? 'until@' + done : '', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  await page.close();
}
await browser.close();

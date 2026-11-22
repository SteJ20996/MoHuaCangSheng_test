// 冒煙測試：無頭瀏覽器裡跑一遍核心玩法（採集、製作、磨礪、放置、戰鬥、睡覺、發酵、魄夜、毒、稻草人、愜意、膽氣、瓶酒、櫃、船、地標、潮汐、存檔），截圖並檢查報錯。
// 用法：先 `python3 -m http.server 8123`，再 `NODE_PATH=$(npm root -g) node scripts/smoke.mjs [url] [outdir]`
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const url = process.argv[2] || 'http://127.0.0.1:8123/index.html?autostart=1&seed=7';
const out = process.argv[3] || 'shots';
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ env: { ...process.env, LANG: process.env.LANG || 'C.UTF-8' } });   // v0.9.3：沒設語系（C）時 Chromium 會把中文檔名換成「download」；玩家的電腦都是 UTF-8
{   // v0.9.86：非中文系統預設英文（en.js 的 AUTO）打開了；Playwright 不給 locale 時一律 en-US，這套檢查照中文寫，所以每一頁都當成繁中系統開（要看英文的另外帶 locale 或 xieyi.lang）
  const np = browser.newPage.bind(browser), nc = browser.newContext.bind(browser);
  browser.newPage = (o = {}) => np({ locale: 'zh-TW', ...o });
  browser.newContext = (o = {}) => nc({ locale: 'zh-TW', ...o });
}
// v0.9.86：SMOKE_HANLOG=檔名（配 SMOKE_LANG=en）：英文時畫面上冒出來的字（頁面上新加或改寫的、畫布上 I18N.t 過手的）還帶漢字的都記下來，跑完寫進那個檔——全本英文找漏網的用。
// 不算的：data-han、.zh-only、「」『』裡的引文；畫布上單一個字與字庫裡的字（地上的字照舊是漢字）
const HANLOG = process.env.SMOKE_HANLOG ? new Map() : null;
const hanInit = () => {
  const han = /[㐀-鿿]/, strip = (t) => String(t).replace(/「[^」]*」/g, '').replace(/『[^』]*』/g, ''), seen = new Set();
  // v0.9.98：配 SMOKE_LANG=ja 時改查日文的漏網——只有中文才用的字（這們還沒裡麼嗎呢說對經會與從）與退回英文的句子（四個字母以上的英文字；專名、按鍵名另算）
  const CN = /[這們還沒裡麼嗎呢說對經會與從]/, LATIN_OK = /hello@stejoy\.com|claude\.ai|InkWild|SteJoy|Steam|Xbox|PlayStation|Windows|Electron|LXGW|WenKai|Noto|Serif|Google|SIL Open Font License|Olaf Frohn|BSD-3-Clause|d3-celestial|MIT|APPDATA|xieyi-shanhai|import|json|done|Shift|Enter|Space|WASD|Ctrl|Mac|Esc|Tab|English|View|Menu|Create|Options|GAME_VER|v0\.\d+(\.\d+)*/g;
  const jaBad = (t) => { t = strip(t); return CN.test(t) || /[A-Za-z]{4,}/.test(t.replace(LATIN_OK, '')); };
  const bad = (t) => (window.EN && EN.ja ? jaBad(t) : han.test(strip(t)));
  const report = (kind, t) => { t = String(t).trim().replace(/\s+/g, ' '); if (!t || seen.has(kind + t)) return; seen.add(kind + t); console.log('HAN\t' + kind + '\t' + t.slice(0, 240)); };
  const odd = /\bundefined\b|\bNaN\b|\[object |\b1 (days|breaths|seconds|tiles|times|pieces|kinds|slots|nights|boats|seeds|fish)\b|\S {2,}\S|\ba [aeiou]\w|\s[,.;:](?![\d.])/;   // v0.9.88：英文拼起來的毛病（漏值、單複數、兩個空白、a apple、標點前空白）
  const skip = (el) => !el || !el.isConnected || !!el.closest('[data-han], .zh-only, script, style, svg, [data-noconv], .hidden') || !!(window.EN && EN.ja && el.closest('.en-only'));   // 已經換掉的、藏著的不算（藏著的等它亮出來再查）
  const where = (el) => { const h = el.closest('[id]'); return h ? '#' + h.id : el.tagName.toLowerCase(); };
  const check = (node) => {
    if (!window.EN || !EN.on) return;
    if (node.nodeType === 3) { const el = node.parentElement; if (node.isConnected && !skip(el) && bad(node.nodeValue)) report(where(el), node.nodeValue); if (node.isConnected && el && !el.closest('script, style, svg, textarea, pre') && odd.test(node.nodeValue)) report('odd ' + where(el), node.nodeValue); return; }
    if (node.nodeType !== 1 || skip(node)) return;
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const el = n.parentElement; if (!skip(el) && bad(n.nodeValue)) report(where(el), n.nodeValue); if (el && !el.closest('script, style, svg, textarea, pre, .hidden') && odd.test(n.nodeValue)) report('odd ' + where(el), n.nodeValue); }
    for (const e of [node, ...node.querySelectorAll('[title]')]) if (e.title && !skip(e) && bad(e.title)) report('title ' + where(e), e.title);
  };
  const start = () => new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') check(m.target); else if (m.type === 'attributes') { const e = m.target; if (m.attributeName === 'class') { if (!e.classList.contains('hidden')) check(e); } else if (window.EN && EN.on && e.title && !skip(e) && bad(e.title)) report('title ' + where(e), e.title); } else for (const n of m.addedNodes) check(n); } }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'class'] });
  if (document.documentElement) start(); else document.addEventListener('DOMContentLoaded', start);
  const hook = () => { if (!window.I18N) { setTimeout(hook, 100); return; } if (I18N.__han) return; I18N.__han = 1; const t = I18N.t.bind(I18N); I18N.t = (s) => { if (window.EN && EN.on && typeof s === 'string' && s.length > 1 && bad(s) && !(window.G && G.DB && G.DB[s]) && !(EN.ja && s.length < 2)) report('canvas', s); return t(s); }; };
  hook();
};
const hanWatch = async (pg) => { if (!HANLOG) return pg; await pg.addInitScript(hanInit); pg.on('console', (m) => { const t = m.text(); if (t.startsWith('HAN\t')) { const [, k, v] = t.split('\t'); const key = k + '\t' + v; HANLOG.set(key, (HANLOG.get(key) || 0) + 1); } }); return pg; };
const page = await hanWatch(await browser.newPage({ viewport: { width: 1280, height: 720 } }));
// v0.9.83：SMOKE_LANG=en 整套照英文跑一遍——只看 ERRORS（英文分支的執行錯誤），字串的檢查本來就照中文寫，會 FAIL；v0.9.95 起 SMOKE_LANG=ja 照日文跑
if (process.env.SMOKE_LANG === 'en' || process.env.SMOKE_LANG === 'ja') await page.addInitScript((l) => { try { localStorage.setItem('xieyi.lang', l); } catch (e) { /* ignore */ } }, process.env.SMOKE_LANG);   // v0.9.95：日文也行
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => window.XIEYI && !window.XIEYI.game.paused, null, { timeout: 15000 });
await page.waitForTimeout(2000);
await page.screenshot({ path: out + '/01-day.png' });

const result = await page.evaluate(async () => {
  const g = XIEYI.game, p = g.player, w = g.world, DAY = XIEYI.DAY, checks = [], r = {};
  const ok = (name, cond, info) => checks.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : ''));
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const press = (code, ms) => { window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); return sleep(ms || 30).then(() => window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }))); };
  const face = (dx, dy) => { p.fx = dx; p.fy = dy; };
  const T = () => ({ x: p.x + p.fx, y: p.y + p.fy });
  const hold = (n) => { if (g.isShip(n)) { p.holdSel = (p.hold || []).findIndex(s => s.n === n); g.holdSig = ''; return p.holdSel >= 0; }   // v0.8.19 船在船艙
    const ti = p.tools.findIndex(s => s.n === n); if (ti >= 0) { p.tool = ti; return true; } const i = p.bag.findIndex(s => s.n === n); p.sel = i < 0 ? 0 : i; return i >= 0; };
  const tool = (n) => p.tools.find(s => s.n === n);
  const unarm = () => { p.tool = -1; };
  const bag = () => p.bag.map(s => s.n + '×' + s.c + (s.dur !== undefined ? '(' + s.dur + ')' : '')).join(',');
  const clearBag = () => { p.bag = []; p.sel = 0; };
  const trim = (keep) => { p.bag = p.bag.filter(s => keep.indexOf(s.n) >= 0); p.sel = 0; g.barSig = ''; };
  const toasts = () => document.getElementById('toasts').textContent;
  const openSea = (x, y, r) => {   // v0.9.5 紙縮小了，本島外三百格常是陸地：從 (x, y) 往外找一處方圓 r 格底下都是深海的地方
    const all = (cx, cy) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (w.base(cx + i, cy + j) !== '淼') return false; return true; };
    for (let d = 0; d <= 300; d += 6) for (const [i, j] of [[0, 0], [-d, -d], [-d, 0], [0, -d], [d, -d], [-d, d], [d, 0], [0, d], [d, d]]) if (all(x + i, y + j)) return { x: x + i, y: y + j };
    return { x, y };
  };
  const hidden = (id) => document.getElementById(id).classList.contains('hidden');
  const U_cheb = (e, q) => Math.max(Math.abs(e.x - q.x), Math.abs(e.y - q.y)), U_r4 = (v) => Math.round(v * 1e4) / 1e4;   // v0.9.65
  const bagCells = () => [...document.querySelectorAll('#bagbar .slot')].reduce((a, e) => a + (+e.style.getPropertyValue('--span') || 1), 0);   // 船一艘一條寬格（v0.8.3），照寬算格數
  const takeYes = () => { if (!hidden('takeask')) document.getElementById('takeask-yes').click(); };   // 拆人造的東西會先問，測試裡直接答「拆」
  const calm = () => { p.san = 100; p.insane = false; p.ctrl = true; p.zeroSan = 0; p.hp = Math.max(p.hp, 60); p.knock = 0; setDay(0.53); g.ents.list = g.ents.list.filter(e => e.type !== '魄'); g.action = null; g.keys.clear(); };   // 測試裡真實時間會過，夜裡魄把愜意吸到零人就「手腳不聽使喚」；長等待之後先弄清醒
  const goNextTo = (x, y) => { w.set(x - 1, y, '草'); p.x = p.rx = x - 1; p.y = p.ry = y; face(1, 0); };
  const setDay = (frac) => { w.time = Math.floor(w.time / DAY) * DAY + DAY * frac; };
  const until = async (cond, ms) => { const t0 = performance.now(); while (!cond() && performance.now() - t0 < (ms || 8000)) await sleep(40); return cond(); };
  const gather = async (ch) => { face(0, 1); w.set(T().x, T().y, ch); g.action = null; g.pressGather(); await until(() => !g.action, 12000); };

  try {
  g.ents.seaP = 0;   // 蜃也是：專門的海上測試自己開
  if (G.GEN >= 3) { g.player.masses = {}; for (const m of G.masses(g.seed).list) g.player.masses[m.id] = 1; }   // v0.8.27：陸塊都記成登過，別的測試踩上去不跳取名框（取名的測試自己清掉）
  g.ents.toothP = 0; g.ents.harpyP = 0; g.ents.birdP = 0;   // 鑿齒（v0.8.5）、蠱雕（v0.8.6）、畢方（v0.8.25）也是：專門的測試自己開
  w.fogP = 0;   // 霧障是真隨機的，測試途中跳出彈窗會把遊戲停住；專門的霧障測試自己開
  g.warnEnabled = false; w.fogStep = 1e9;   // 數值提醒的彈窗與霧障的挪動也先關掉，各自的測試再開
  g.ents.snuffP = 0; g.ents.dashT = 1e9;   // 魄吹燈與撲燈也是真隨機、真時間：專門的測試自己開
  g.player.tut = { farm: 1, mouse: 1 }; g.visitsOn = false; w.hailP = 0; g.hatEveOn = false; g.swellP = 0; g.billowP = 0; g.boltWaterP = 1; g.ambOn = false;   // v0.9.91 浪也先關，專門的測試自己起   // v0.9.75：魄來前一天的燈帽提醒先關，專門的測試自己開
    // v0.9.19：第一次種地的教程、田鼠的提醒先當看過；獺、燕、雁來作客與冰雹是真隨機，專門的測試自己開
  w.snowP = 0; w.thunderP = 0; w.galeP = 0; w.breezeP = 0; w.galeRuinP = 0; w.galeScareP = 0; g.galePushP = 0;   // v0.9.15 天氣也是真隨機（雷會打人、風會推人）：專門的測試自己開
  // ============ A. 島與採集 ============
  ok('v0.7: the old island keeps radius 85; the paper is 2500×2500 (v0.9.5: a new island is on a 1600×1600 paper; v0.9.91: 2400×2400 in the full game) and the sea around the home island is deep', G.ISLAND_R === 85 && G.WORLD_R === 1200 && w.get(0, 160) === '淼' && w.get(-170, 0) === '淼' && w.get(0, 1300) === '淼', [G.WORLD_R, w.get(0, 160), w.get(-170, 0), w.get(0, 1300)]);
  ok('eight landmarks placed', w.places.length === 8, w.places.map(x => x.name).join(''));
  ok('five steles', w.steles.size === 5);
  const sp0 = [p.x, p.y]; await press('KeyD', 600); await sleep(300);
  ok('walked', p.x !== sp0[0] || p.y !== sp0[1]);
  clearBag();
  await gather('木');
  ok('gathering 木 gives 木 and leaves blank', g.count('木') === 1 && w.get(T().x, T().y) === '白', bag());
  await gather('棉');
  ok('gathering 棉 gives 棉×2, leaves 草', g.count('棉') === 2 && w.get(T().x, T().y) === '草', bag());
  await gather('礫');
  ok('gathering 礫 gives 石子×2, leaves 沙', g.count('石子') === 2 && w.get(T().x, T().y) === '沙', bag());
  await gather('石');
  ok('gathering 石 by hand takes 3 s', g.count('石') >= 1, bag());
  face(0, 1); w.set(T().x, T().y, '山'); g.pressGather(); await sleep(50);
  ok('山 needs a pickaxe', !g.action && w.get(T().x, T().y) === '山');
  await gather('果');
  const fruit = p.bag.find(s => s.n === '果');
  ok('gathering 果 stamps each piece with the day', fruit && fruit.c === 2 && Array.isArray(fruit.ds) && fruit.ds.length === 2 && fruit.ds.every(d => d === g.day()) && w.get(T().x, T().y) === '木', bag());
  p.food = 50; hold('果'); g.useItem();
  ok('fresh 果 is edible (+20)', Math.round(p.food) === 70 && g.count('果') === 1, [p.food, g.count('果')]);

  // ============ B. 製作與磨礪 ============
  clearBag(); g.addItem('土', 4); g.addItem('草', 6); g.addItem('木', 12); g.addItem('棉', 10); g.addItem('石', 12); g.addItem('石子', 8); g.addItem('竹', 12);
  p.sta = 100;
  g.craft('brick'); ok('brick recipe: 2 磚 for 2 土 1 草, 3 力', g.count('磚') === 2 && g.count('土') === 2 && g.count('草') === 5 && p.sta === 97, [bag(), p.sta]);
  g.craft('door'); g.craft('bed'); g.craft('stove'); g.craft('torch');
  g.removeItem('竹', 99); g.removeItem('棉', 99);   // 騰出格子
  g.craft('lamp');
  ok('door/bed/stove/torch(×4 from 石子1 草3 木2)/lamp crafted', g.count('門') === 1 && g.count('床') === 1 && g.count('灶') === 1 && g.count('火把') === 3 && g.count('燈') === 1, bag());
  g.removeItem('土', 99); g.removeItem('草', 99); g.removeItem('燈', 99); g.removeItem('火把', 99);   // 騰出格子，工具不疊
  g.craft('grind', '石劍'); g.craft('grind', '石鎬'); g.craft('grind', '石斧'); g.craft('grind', '石鋤');
  const sword = tool('石劍');
  ok('grinding makes tools with durability and they go to the tool bar', !!sword && sword.dur === 40 && tool('石鎬') && tool('石斧') && tool('石鋤') && p.tools.length === 4 && !p.bag.some(s => s.dur !== undefined), bag());
  const staBefore = p.sta; p.sta = 2; const bricks = g.count('磚'); g.craft('brick');
  ok('crafting needs stamina', g.count('磚') === bricks && p.sta === 2); p.sta = staBefore;
  sword.dur = 5; hold('石劍'); const pebbles = g.count('石子'); g.craft('regrind');
  ok('regrind restores durability for one 石子', sword.dur === 40 && g.count('石子') === pebbles - 1, [sword.dur, g.count('石子')]);
  await press('KeyC', 20); await sleep(30);
  ok('craft panel opens with C and lists recipes', !hidden('craft') && document.querySelectorAll('#craft-list .recipe').length === G.RECIPES.length);
  ok('sixteen bag slots', document.querySelectorAll('#bagbar .slot').length === 16);
  ok('craft panel has category buttons on the left, 全部 selected', document.querySelectorAll('#craft-cats button').length === G.CRAFT_CATS.length && document.querySelector('#craft-cats button.on').textContent.indexOf('全部') === 0);
  document.querySelectorAll('#craft-cats button')[G.CRAFT_CATS.indexOf('衣甲')].click();   // v0.9.84：照順序找，英文時也找得到 await sleep(30);
  ok('picking 衣甲 shows only armour recipes and digit keys follow the visible list', document.querySelectorAll('#craft-list .recipe').length === G.RECIPES.filter(r => r.cat === '衣甲').length && g.visibleRecipes()[0].id === 'lining' && [...document.querySelectorAll('#craft-list .recipe b')].every(b => b.textContent.indexOf('磚') < 0));
  ok('every recipe has a category', G.RECIPES.every(r => G.CRAFT_CATS.indexOf(r.cat) > 0));
  document.querySelectorAll('#craft-cats button')[0].click(); await sleep(30);
  ok('six tool slots', document.querySelectorAll('#toolbar .slot').length === 6 && document.querySelectorAll('#toolbar .slot.sel').length === 1);
  await press('KeyC', 20); await sleep(30); ok('craft panel closes', hidden('craft'));

  // ============ C. 放置、擋路、灶、鋤、鎬 ============
  face(1, 0); w.set(T().x, T().y, '白'); hold('磚'); g.pressPlace();
  ok('placed 磚 blocks beasts and ghosts', w.get(T().x, T().y) === '磚' && !g.ents.canStand('虎', T().x, T().y, true) && !g.ents.canStand('狼', T().x, T().y, true) && !g.pass(T().x, T().y), w.get(T().x, T().y));
  face(0, -1); w.set(T().x, T().y, '沙'); w.set(T().x, T().y, '木'); hold('門'); g.pressPlace();
  ok('cannot place on a tree before clearing it', w.get(T().x, T().y) === '木');
  w.set(T().x, T().y, '草'); const tr0 = U.trueRand; U.trueRand = () => 0.9; const grass0 = g.count('草'); g.pressPlace(); U.trueRand = tr0;
  ok('v0.6.2: a 門 goes straight onto grass; this time the grass is crushed', w.get(T().x, T().y) === '門' && g.count('草') === grass0 && g.msgText.indexOf('壓壞') >= 0, g.count('草'));
  ok('placed 門: player passes, ghosts do not', w.get(T().x, T().y) === '門' && g.pass(T().x, T().y) && !g.ents.canStand('狼', T().x, T().y, true) && !g.ents.canStand('虎', T().x, T().y, true));
  face(-1, 0); w.set(T().x, T().y, '花'); hold('床'); const fl0 = g.count('花'); U.trueRand = () => 0.1; g.pressPlace(); U.trueRand = tr0;
  const bed = T();
  ok('placed 床 sets home', w.get(bed.x, bed.y) === '床' && p.home && p.home.x === bed.x, p.home);
  ok('v0.6.2: a 床 on 花 — half the time the flower is picked up as it goes down', g.count('花') === fl0 + 1, [fl0, g.count('花')]);
  face(0, 1); w.set(T().x, T().y, '田'); hold('灶'); const stander = g.ents.add('鹿', T().x, T().y, { calm: 99, moveT: 99 }); g.pressPlace();
  ok('v0.6.2: nothing goes down on a tile a creature stands on', w.get(T().x, T().y) === '田' && g.count('灶') === 1 && g.msgText.indexOf('有生靈') >= 0);
  g.ents.list = g.ents.list.filter(e => e !== stander); w.set(T().x, T().y, '沙'); g.pressPlace();
  const stove = T();
  ok('placed 灶 is cold', w.get(stove.x, stove.y) === '灶' && !w.stoveLit(stove.x, stove.y));
  hold('木'); const wood0 = g.count('木'); g.pressPlace();
  ok('F facing a stove opens the stove panel and consumes nothing', !hidden('stove') && g.stoveAt === stove.x + ',' + stove.y && g.count('木') === wood0 && document.getElementById('stove-fire').textContent.indexOf('冷') >= 0);
  document.querySelector('#stove-fuel button[data-fuel="木"]').click();
  ok('wood fuels the stove from the panel', w.stoveLit(stove.x, stove.y) && g.count('木') === wood0 - 1 && document.getElementById('stove-fire').textContent.indexOf('火旺') >= 0, w.stoveFuel(stove.x, stove.y));
  g.addItem('魚', 1); g.buildStove(); document.querySelector('#stove-cook button[data-cook="魚"]').click();
  ok('魚 cooked in the stove panel becomes 烤魚', g.count('烤魚') === 1 && g.count('魚') === 0, bag());
  await press('KeyE', 30);
  ok('E closes the stove panel', hidden('stove') && !g.stoveAt);
  p.food = 50; hold('烤魚'); g.useItem();
  ok('eating 烤魚 +40', Math.round(p.food) === 90 && g.count('烤魚') === 0, p.food);
  w.set(stove.x, stove.y, '土'); hold('石鋤'); g.action = null; g.pressGather();
  ok('鋤 in hand turns 土 into 田 with E and wears', w.get(stove.x, stove.y) === '田' && tool('石鋤').dur === 39 && !g.action);
  w.set(stove.x, stove.y, '山'); hold('石鎬'); g.action = null; g.pressGather(); await until(() => !g.action, 12000);
  ok('鎬 mines 山 into 石 and yields 石×2', w.get(stove.x, stove.y) === '石' && g.count('石') >= 2, [w.get(stove.x, stove.y), g.count('石')]);
  w.set(stove.x, stove.y, '木'); hold('石斧'); g.action = null; g.pressGather();
  ok('斧 halves wood time', g.action && Math.abs(g.action.dur - 0.7) < 0.01, g.action && g.action.dur); g.action = null;

  // ============ D. 戰鬥 ============
  hold('石劍'); const sd0 = tool('石劍').dur;
  face(0, 1); w.set(T().x, T().y, '草'); g.ents.list = g.ents.list.filter(e => e.type !== '虎');
  const tiger = g.ents.add('虎', T().x, T().y, { calm: 9, moveT: 9 });
  g.pressGather(); ok('sword hits tiger for 34 (40, less the tiger’s 15% hide — v0.9.33; 300 hp)', tiger.hp === 266, tiger.hp);
  g.pressGather(); ok('attack has a cooldown', tiger.hp === 266);
  for (let i = 0; i < 8; i++) { p.atkT = 0; tiger.x = T().x; tiger.y = T().y; g.pressGather(); }
  ok('nine blows kill the tiger (v0.9.33: eight before its hide), 肉×3, sword wears 9', !g.ents.list.includes(tiger) && g.count('肉') === 3 && tool('石劍').dur === sd0 - 9, bag());
  const deer = g.ents.add('鹿', T().x, T().y, { calm: 9, moveT: 9 }); p.atkT = 0; g.pressGather();
  ok('one blow kills a deer, 肉×2', !g.ents.list.includes(deer) && g.count('肉') === 5, g.count('肉'));
  const deer2 = g.ents.add('鹿', T().x, T().y, { calm: 9, moveT: 9 }); hold('木'); unarm(); p.atkT = 0; g.pressGather();
  ok('bare hands cannot attack', g.ents.list.includes(deer2) && deer2.hp === 30); g.ents.remove(deer2);

  // ============ E. 睡覺、發酵、醉果 ============
  g.ents.list = g.ents.list.filter(e => e.type !== '魄');
  setDay(0.83); const dayBefore = g.day(); p.warm = 40; p.sta = 20; p.awake = 4.2; g.sleep(); await sleep(30);
  ok('sleeping in a bed skips to morning', g.day() === dayBefore + 1 && p.warm === 100 && p.sta === p.staMax && g.stats.nights === 1, [g.day(), p.warm]);
  ok('v0.9.59 不寐: one sleep wipes out the days awake (and the penalty with it)', p.awake === 0 && g.wakeK() === 0, p.awake);
  setDay(0.83); const ghost = g.ents.add('魄', p.x + 3, p.y, { moveT: 99 }); const t1 = w.time; g.sleep();
  ok('cannot sleep with a ghost nearby', w.time === t1, g.msgText); g.ents.remove(ghost);
  setDay(0.83); p.san = 50; g.sleep(); await sleep(30);
  ok('sleeping restores 20 sanity', Math.round(p.san) === 70, p.san);
  setDay(g.dawnT() + 0.02); const tN = w.time; g.sleep();
  ok('no napping after sunrise (v0.9.17: that day\'s sunrise)', w.time === tN, g.msgText);
  setDay(0.53); g.removeItem('果', 99); g.removeItem('肉', 99); g.removeItem('磚', 99);
  g.addItem('果', 2); g.addItem('果', 3, { d: g.day() - 15 });
  const fstacks = () => p.bag.filter(s => s.n === '果'), dNow = g.day();
  ok('fruit picked on different days shares one stack, oldest first inside', fstacks().length === 1 && fstacks()[0].c === 5 && fstacks()[0].ds.join() === [dNow - 15, dNow - 15, dNow - 15, dNow, dNow].join(), JSON.stringify(fstacks()));
  w.time += DAY; await until(() => g.count('醉果') === 3, 3000);
  ok('only the fruit older than 15 nights ferments, the rest stays', g.count('醉果') === 3 && g.count('果') === 2 && fstacks()[0].ds.every(d => d === g.day() - 1), bag());
  g.addItem('果', 1, { d: g.day() - 5 }); p.food = 50; hold('果'); g.useItem();
  ok('eating takes the oldest fruit first', g.count('果') === 2 && fstacks()[0].ds.every(d => d === g.day() - 1) && g.msgText.indexOf('5 夜') >= 0, g.msgText);
  g.removeItem('醉果', 99);
  // ============ F. 魄夜、毒、豹狼、稻草人 ============
  p.hp = 100; p.poisonT = 0; p.san = 100;
  w.time = DAY * 12 + DAY * 0.93;   // 第 13 日的夜 → 第十三夜
  ok('night thirteen is ghost night', g.day() === 13 && g.nightNo() === 13 && g.ghostNight() && g.ghostCap() === 2, [g.day(), g.nightNo(), g.ghostCap()]);
  w.time = DAY * 9 + DAY * 0.93; ok('no ghosts on night ten any more', !g.ghostNight());
  w.time = DAY * 12 + DAY * 0.93;
  // 手裡沒光：魄四格內蝕心耗力
  for (const [k] of w.stoves) w.stoves.set(k, 0);
  for (let dx = -10; dx <= 10; dx++) for (let dy = -10; dy <= 10; dy++) if (w.info(p.x + dx, p.y + dy).light) w.set(p.x + dx, p.y + dy, '白');
  g.ents.list = g.ents.list.filter(e => '魄龍'.indexOf(e.type) < 0);
  trim(['木', '石', '石子', '草', '土', '石劍', '石鎬', '磚']); hold('木');
  const gh = g.ents.add('魄', p.x + 3, p.y, { moveT: 99 }); const san0 = p.san; p.sta = 0.5; p.hp = 100; p.food = 90; p.warm = 90;
  await sleep(1200);
  ok('ghost drains sanity and stamina without light', p.san < san0 - 1 && p.sta === 0 && g.ents.list.includes(gh), [san0 - p.san, p.sta]);
  ok('zero stamina bleeds hp', p.hp < 100, p.hp); p.sta = 80;
  w.set(p.x + 5, p.y + 5, '磚');
  ok('ghost passes bricks, wolves do not', g.ents.canStand('魄', p.x + 5, p.y + 5, true) && !g.ents.canStand('狼', p.x + 5, p.y + 5, true));
  // 手持火把：只把魄逼到六格外，不再煙滅（v0.5）
  g.addItem('火把', 1); hold('火把'); gh.moveT = 0; await until(() => U.cheb(gh.x, gh.y, p.x, p.y) > 6, 5000);
  ok('a held torch drives the ghost back beyond six tiles; it does not dissipate', g.ents.list.includes(gh) && !(gh.fade < 1) && U.cheb(gh.x, gh.y, p.x, p.y) > 6 && g.hasLight(), U.cheb(gh.x, gh.y, p.x, p.y));
  g.ents.remove(gh);
  g.removeItem('火把', 9); hold('木'); g.addItem('燈帽', 1);
  ok('a lamp hat in the bag gives no light until worn', g.lightRadius() === 0);
  hold('燈帽'); g.pressPlace(); const hat = p.worn['帽'];
  ok('worn on the head (beside the helmet) it lights with its 500-second candle (v0.9.61: was 400)', hat && hat.fuel === 500 && g.lightRadius() === 2 && p.worn['盔'] === null, hat && hat.fuel);
  hat.fuel = 0.3; await until(() => hat.fuel <= 0, 3000);
  ok('when the candle burns out the hat goes dark', hat.fuel === 0 && g.lightRadius() === 0);
  g.addItem('蠟燭', 1); hold('蠟燭'); g.useItem();
  ok('a candle refills the hat (to 500)', hat.fuel === 500 && g.count('蠟燭') === 0 && g.lightRadius() === 2);
  hold('木'); hat.fuel = 300; w.set(p.x + 2, p.y + 2, '燈'); await sleep(400);
  ok('with another light within three tiles the hat candle does not burn', hat.fuel === 300, hat.fuel);
  w.set(p.x + 2, p.y + 2, '白'); await sleep(300);
  ok('away from other lights it burns again', hat.fuel < 300, hat.fuel);
  { hold('木'); p.worn['帽'].fuel = 320; g.save(); const svh = JSON.parse(localStorage.getItem('xieyi.live')), old = JSON.parse(JSON.stringify(svh)); old.ver = 'v0.9.60'; g.load(old); const h1 = p.worn['帽'] && p.worn['帽'].fuel; g.load(svh); const h2 = p.worn['帽'] && p.worn['帽'].fuel;
    ok('v0.9.61: a hat saved before v0.9.61 keeps a quarter more of its candle (320 → 400); one saved now is left as it is', h1 === 400 && h2 === 320, [h1, h2]); }
  { const svh = JSON.parse(localStorage.getItem('xieyi.live')), old = JSON.parse(JSON.stringify(svh)), sk = (p.x + 40) + ',' + (p.y + 40); old.ver = 'v0.9.60';
    old.player.bag.push({ n: '櫃', c: 1, store: [{ n: '燈帽', c: 1, fuel: 100 }, { n: '櫃', c: 1, store: [{ n: '燈帽', c: 1, fuel: 80 }] }] }); old.world.bags = Object.assign({}, old.world.bags || {}, { [sk]: [{ n: '燈帽', c: 1, fuel: 240 }] });
    g.load(old); const ch = p.bag.find(s => s.n === '櫃' && s.store), a = ch && ch.store.find(s => s.n === '燈帽'), inner = ch && ch.store.find(s => s.n === '櫃'), b = inner && inner.store && inner.store.find(s => s.n === '燈帽'), sack = w.bags.get(sk), c = sack && sack[0];
    const r = [a && a.fuel, b && b.fuel, c && c.fuel]; g.load(svh);
    ok('v0.9.62: the v0.9.61 hat bonus also reaches hats in a carried chest, a chest inside it, and a sack on the ground (they were skipped)', r[0] === 125 && r[1] === 100 && r[2] === 300, r); }
  g.takeOff('帽'); g.removeItem('燈帽', 1); hold('木');
  // 白天：林裡凍住，林外煙滅
  w.time = DAY * 13 + DAY * 0.48;
  const g1 = g.ents.add('魄', p.x + 20, p.y + 20, { moveT: 99 }); w.set(p.x + 20, p.y + 20, '林');
  const g2 = g.ents.add('魄', p.x + 22, p.y + 22, { moveT: 99 }); w.set(p.x + 22, p.y + 22, '草');
  await until(() => !g.ents.list.includes(g2), 4000);
  ok('by day a ghost in the woods freezes, one outside dissipates', g.ents.list.includes(g1) && g1.frozen && !g.ents.list.includes(g2));
  g.ents.remove(g1);
  // 毒蛇：咬一口中毒九秒、每秒一點五（v0.6.1 起，原本五秒每秒三）；連咬十五口必死
  hold('木'); w.time = DAY * 13 + DAY * 0.53;
  face(1, 0); w.set(T().x, T().y, '草'); const snake = g.ents.add('蛇', T().x, T().y, { moveT: 0, atk: 0 }); p.hp = 100; p.biteN = 0; p.biteLast = -99;
  await until(() => p.poisonT > 0, 3000);
  ok('snake bite poisons (1.5/s for 9 s)', p.poisonT > 5 && p.poisonT <= 9 && p.poisonPer === 1.5 && p.biteN === 1, [p.poisonT, p.poisonPer, p.biteN]);
  ok('hostile beasts bite every 2.67 s and maul every 1.6 s (a quarter slower)', Math.abs(snake.atk - 2.0 * 4 / 3) < 0.3 && snake.hp === 90, [snake.atk, snake.hp]);
  const hpP = p.hp; await sleep(1000);
  ok('poison drains hp and screen tints green', p.hp < hpP && g.vignette().green > 0, [hpP - p.hp]);
  g.addItem('藥', 1); hold('藥'); g.useItem();
  ok('藥 cures poison', p.poisonT === 0 && p.poisonPer === 0);
  g.ents.remove(snake);
  p.hp = 100; p.biteN = 14; p.biteLast = w.time; p.cour = 100; const swd = tool('石劍'); if (swd) swd.dur = 20; const snake2 = g.ents.add('蛇', T().x, T().y, { moveT: 0, atk: 0 });
  await until(() => p.dead, 3000);
  ok('fifteenth consecutive bite kills', p.dead, [p.hp, p.biteN]);
  g.ents.remove(snake2); await press('Enter', 20); await sleep(80);
  ok('respawn keeps half the courage on 人間 (100 → 50; v0.9.65 — it was four tenths on every difficulty)', !p.dead && p.cour === 50, p.cour);
  ok('durable things in the 荷包 are halved', [...w.bags.values()].some(v => v.some(s => s.n === '石劍' && s.dur === 10)), [...w.bags.values()].flat().filter(s => s.dur !== undefined).map(s => s.n + s.dur).join(','));
  ok('belongings drop as one 荷包', w.bags.size >= 1 && [...w.bags.keys()].every(k => { const [x, y] = k.split(',').map(Number); return w.get(x, y) === '包'; }) && [...w.bags.values()].some(v => v.some(s => s.n === '石劍')), w.bags.size);
  // 蜘蛛不惹不咬；除草十分之一出蜘蛛
  w.set(T().x, T().y, '草'); g.ents.list = g.ents.list.filter(e => e.type !== '蛛');
  const spider = g.ents.add('蛛', p.x + 1, p.y + 1, { moveT: 0, atk: 0, venom: false }); p.poisonT = 0; await sleep(700);
  ok('spider leaves you alone unless provoked', p.poisonT === 0 && !spider.angry && g.ents.list.includes(spider));
  spider.x = p.x + 1; spider.y = p.y + 1; spider.moveT = 99;
  g.addItem('石劍', 1); hold('石劍'); face(1, 1); p.atkT = 0; g.pressGather();
  ok('attacking a spider makes it angry (90 hp − 40)', spider.angry && spider.hp === 50, spider.hp);
  g.ents.remove(spider);
  const rnd2 = Math.random; Math.random = () => 0.05; const spiders0 = g.ents.count('蛛');
  face(0, 1); w.set(T().x, T().y, '草'); hold('木'); g.action = null; g.pressGather(); await until(() => !g.action, 4000); Math.random = rnd2;
  ok('cutting grass can startle a spider (1/10)', g.ents.count('蛛') === spiders0 + 1);
  g.ents.list = g.ents.list.filter(e => e.type !== '蛛');
  // 豹：一撲十滴血
  w.time = DAY * 13 + DAY * 0.53; hold('木'); face(1, 0); w.set(T().x, T().y, '林');
  for (const [k] of w.stoves) w.stoves.set(k, 0);
  for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) if (w.info(p.x + dx, p.y + dy).light) w.set(p.x + dx, p.y + dy, '白');
  const leo = g.ents.add('豹', T().x, T().y, { moveT: 0, atk: 0, calm: 0 }); p.hp = 100; await until(() => p.hp < 100, 3000);
  ok('leopard hits for 10', Math.round(p.hp) === 90, p.hp); g.ents.remove(leo);
  // 稻草人：十格內獸不能站
  w.set(T().x, T().y, '土'); g.addItem('偶', 2); hold('偶'); g.pressPlace();
  const sc = T();
  ok('scarecrow placed with 45 days (v0.6.10; was 30)', w.get(sc.x, sc.y) === '偶' && Math.round(w.scareDays(sc.x, sc.y)) === 45, w.scareDays(sc.x, sc.y));
  for (const dx of [7, 8, 9, 10]) w.set(sc.x + dx, sc.y, '草');
  ok('beasts cannot come within ten tiles of a fresh scarecrow', !g.ents.canStand('虎', sc.x + 9, sc.y, true) && !g.ents.canStand('蛇', sc.x + 10, sc.y, true) && g.ents.canStand('鹿', sc.x + 9, sc.y, true) && g.ents.canStand('魄', sc.x + 9, sc.y, true));
  g.pressPlace();
  ok('a second scarecrow extends to sixty days at most (v0.6.10; was 40)', Math.round(w.scareDays(sc.x, sc.y)) === 60, w.scareDays(sc.x, sc.y));
  w.scarecrows.set(sc.x + ',' + sc.y, w.time + 23 * DAY); const front = !g.ents.canStand('虎', sc.x + 10, sc.y, true);
  w.scarecrows.set(sc.x + ',' + sc.y, w.time + 22 * DAY);
  ok('v0.6.10: ten tiles while more than 22.5 days are left, seven after', front && !g.ents.canStand('虎', sc.x + 7, sc.y, true) && g.ents.canStand('虎', sc.x + 8, sc.y, true));
  w.scarecrows.set(sc.x + ',' + sc.y, w.time + 10 * DAY);
  ok('in the last fifteen days the radius is seven', !g.ents.canStand('虎', sc.x + 7, sc.y, true) && g.ents.canStand('虎', sc.x + 8, sc.y, true));
  w.scarecrows.delete(sc.x + ',' + sc.y);

  // ============ H. 愜意、膽氣、力、瓶與酒、櫃、昏迷、船 ============
  // 愜意：製作 +8；歸零失控；回到 10 解除
  trim(['木', '石', '石子', '草', '土', '石劍', '石鎬', '磚']);
  p.san = 50; p.cour = 0; g.addItem('土', 2); g.addItem('草', 1); p.sta = 50; g.craft('brick');
  ok('crafting adds 8 sanity and courage equal to its stamina ×1.25 (normal difficulty bonus, kept to four decimals: 3.75)', p.san === 58 && p.cour === 3.75, [p.san, p.cour]);
  g.addItem('土', 8); g.addItem('草', 4); p.sta = 100; const sg = [];
  for (let i = 0; i < 4; i++) { const s0 = p.san; g.craft('brick'); sg.push(Math.round((p.san - s0) * 100) / 100); }
  ok('repeating the same recipe within 60 s gives 4, 2, 1, 1 sanity', sg.join(',') === '4,2,1,1', sg);
  p.san = 0; await sleep(300);
  ok('zero sanity makes you insane with blue tint', p.insane && g.vignette().blue > 0.5);
  const ctrl0 = p.ctrl; p.ctrlT = 0; await sleep(200);
  ok('control alternates while insane', p.ctrl !== ctrl0);
  p.san = 12; await sleep(200);
  ok('sanity above ten restores control', !p.insane && p.ctrl);
  // 膽氣：每 20 點一重，回復倍率
  p.cour = 45; g.addCourage(0);
  ok('courage level 2 gives 1.2x recovery', g.level() === 2 && Math.abs(g.mult() - 1.2) < 1e-9);
  ok('level thresholds grow as 20×(1+0.1n)², kept to four decimals (v0.6.2)', g.levelCost(0) === 20 && g.levelCost(1) === 24.2 && g.levelCost(2) === 28.8 && g.levelCost(3) === 33.8 && g.levelCost(4) === 39.2 && g.levelAt(1) === 20 && g.levelAt(2) === 44.2 && g.levelAt(8) === 300 && g.levelAt(10) === 437 && g.levelAt(31) === 4371, [g.levelAt(8), g.levelAt(10), g.levelAt(31)]);
  ok('ship recipe locked below level 8', (() => { g.addItem('木板', 8); g.addItem('船槳', 1); g.addItem('船帆', 1); p.sta = 100; g.craft('ship'); return g.count('孤帆') === 0; })());
  p.cour = 300; g.craft('ship');
  ok('a 孤帆 is craftable at level 8 for 8 planks, an oar and a sail', g.count('孤帆') === 1 && g.level() === 8 && g.count('木板') === 0, [g.count('孤帆'), g.level()]);
  g.addItem('木板', 36); g.addItem('船槳', 4); g.addItem('船帆', 3); g.addItem('鐵', 8); g.addItem('麻布', 6); g.addItem('鎢鋼', 2); p.sta = 100; g.craft('ark');
  ok('a 方舟 costs far more: 36 planks, 4 oars, 3 sails, 8 iron, 6 cloth, 2 tungsten steel', g.count('方舟') === 1 && g.count('木板') === 0 && g.count('鐵') === 0 && g.count('鎢鋼') === 0, [g.count('方舟'), g.count('木板')]);
  // 衣甲與山海衣：五件穿齊、至少一件鎢鋼、十六重膽氣才有獸紋；脫下一件就是普通衣甲
  p.cour = g.levelAt(16); trim(['木', '石', '石子', '草', '土', '磚', '孤帆', '方舟']);
  g.addItem('內襯', 1); g.addItem('布褲', 1); g.addItem('布甲', 1); g.addItem('布帽', 1); g.addItem('布靴', 1); g.addItem('鎢鋼靴', 1);
  for (const n of ['內襯', '布褲', '布甲', '布帽']) { hold(n); g.pressPlace(); }
  ok('four cloth pieces worn: 9% less damage, no 山海衣 yet', Math.abs(g.armorRed() - 0.09) < 1e-9 && !g.totemOn() && g.wornList().length === 4 && g.dmgMult() === 1, g.armorRed());
  hold('布靴'); g.useItem();
  ok('five cloth pieces at level 16 are still plain clothes: a tungsten piece is required', !g.totemOn() && !g.totemReady() && g.wornList().length === 5 && Math.abs(g.armorRed() - 0.10) < 1e-9 && g.dmgMult() === 1, g.armorRed());
  hold('鎢鋼靴'); g.useItem();
  ok('swapping in 鎢鋼靴 wakes the 山海衣: attack ×1.15 (and the iron piece its 1/60), taken ×0.83 (17% armour)', g.totemOn() && Math.abs(g.armorRed() - 0.17) < 1e-9 && Math.abs(g.dmgMult() - 1.15 * (1 + 0.05 / 3)) < 1e-9 && Math.abs(g.takenMult() - 0.83) < 1e-9 && g.has('布靴'), [g.dmgMult(), g.takenMult()]);
  p.cour = g.levelAt(15); ok('at level 15 the same five pieces are plain clothes', !g.totemOn() && !g.totemReady() && Math.abs(g.dmgMult() - (1 + 0.05 / 3)) < 1e-9); p.cour = g.levelAt(16);
  document.getElementById('totemswitch').click();
  ok('the switch turns the 山海衣 off into plain clothes', p.totemOff && !g.totemOn() && g.totemReady() && Math.abs(g.dmgMult() - (1 + 0.05 / 3)) < 1e-9 && Math.abs(g.takenMult() - 0.83) < 1e-9);
  document.getElementById('totemswitch').click();
  ok('and back on', !p.totemOff && g.totemOn());
  p.cour = g.levelAt(22); ok('level 22 is still the first step', Math.abs(g.dmgMult() - 1.15 * (1 + 0.05 / 3)) < 1e-9 && Math.abs(g.takenMult() - 0.83) < 1e-9);
  p.cour = g.levelAt(23); ok('level 23: attack ×1.15², taken ÷1.15', Math.abs(g.dmgMult() - 1.15 * 1.15 * (1 + 0.05 / 3)) < 1e-9 && Math.abs(g.takenMult() - 0.83 / 1.15) < 1e-9);
  p.cour = g.levelAt(30); ok('level 30: attack ×1.15³, taken ÷1.15²', Math.abs(g.dmgMult() - Math.pow(1.15, 3) * (1 + 0.05 / 3)) < 1e-9 && Math.abs(g.takenMult() - 0.83 / 1.15 / 1.15) < 1e-9);
  p.cour = g.levelAt(16); p.hp = 100; p.hitWin = { start: -99, n: 0 }; g.hit({ type: '虎', x: p.x + 1, y: p.y }, 20);
  ok('near the 山海衣 beasts hit 5/3 harder; the armour still takes 17% off (20 × 5/3 × 0.83 = 27.6667)', Math.abs(p.hp - (100 - 27.6667)) < 1e-9, p.hp);
  for (let i = 1; i <= 3; i++) w.set(p.x + i, p.y, '草');   // 中間別擋著磚門墟：看不見人，虎白天只聞得到 2.8 格，不會撲（這項以前偶爾不過）
  const tt = g.ents.add('虎', p.x + 3, p.y, { moveT: 0, calm: 0, atk: 0 }); g.ents.update(0.01, g);
  ok('near the 山海衣 hostile beasts move at half speed', Math.abs(tt.moveT - 0.6) < 1e-6, tt.moveT); g.ents.remove(tt);
  g.takeOff('盔');
  ok('taking one piece off turns it back into plain clothes', !g.totemOn() && Math.abs(g.dmgMult() - (1 + 0.05 / 3)) < 1e-9 && Math.abs(g.takenMult() - 0.85) < 1e-9 && g.has('布帽'), g.takenMult());
  hold('布帽'); g.pressPlace();
  // 衣甲損耗：一百八十日；十五息內挨打加速且累加；五下碎
  const vest = p.worn['甲']; ok('armor lasts 180 days', Math.round(vest.dur / DAY) === 180 && vest.wm === 1, vest.dur / DAY);
  const d0 = vest.dur, tw0 = w.time; await sleep(400);
  ok('armor wears evenly while worn', vest.dur < d0 && Math.abs((d0 - vest.dur) - (w.time - tw0)) < 0.05, [d0 - vest.dur, w.time - tw0]);
  p.hitWin = { start: -99, n: 0 }; p.hp = 100;
  g.hit({ type: '狼', x: p.x + 1, y: p.y }, 1); g.hit({ type: '狼', x: p.x + 1, y: p.y }, 1);
  const d1 = vest.dur, tw1 = w.time; await sleep(400);
  ok('two hits within 15 s: armor wears ×1.12', p.hitWin.n === 2 && Math.abs((d1 - vest.dur) - 1.12 * (w.time - tw1)) < 0.05, [d1 - vest.dur, w.time - tw1]);
  w.time += 16; await sleep(80);
  ok('after 15 s the window closes and the speed-up sticks', p.hitWin.n === 0 && Math.abs(vest.wm - 1.12) < 1e-9, vest.wm);
  await sleep(60);
  ok('worn panel shows days left at the current wear rate', document.getElementById('worn1').textContent.indexOf(Math.ceil(vest.dur / 1.12 / DAY) + '日') >= 0, document.getElementById('worn1').textContent);
  for (let i = 0; i < 5; i++) g.hit({ type: '狼', x: p.x + 1, y: p.y }, 1);
  ok('five hits within 15 s shatter 甲, 襯 and 褲 but not 盔 and 靴', !p.worn['甲'] && !p.worn['襯'] && !p.worn['褲'] && p.worn['盔'] && p.worn['靴'] && !g.totemOn() && Math.abs(p.worn['盔'].wm - 1.12 * 1.5) < 1e-9, g.wornList().map(s => s.n + '@' + s.wm));
  p.worn['盔'].wm = 5; p.hitWin = { start: w.time, n: 4 }; w.time += 16; await sleep(80);
  ok('the wear multiplier caps at ×6', Math.abs(p.worn['盔'].wm - 6) < 1e-9 && p.hitWin.n === 0, p.worn['盔'].wm);
  g.addItem('麻布', 1); p.sta = 50; g.repairWorn('盔');
  ok('v0.7.1: a piece with more than half its life left cannot be patched yet', g.count('麻布') === 1 && p.sta === 50 && g.msgText.indexOf('用過一半才能修補') >= 0, g.msgText);
  p.worn['盔'].dur = g.lifeOf(p.worn['盔']) * 0.4; g.repairWorn('盔');
  ok('repairing with 麻布 restores 180 days and restarts wear at ×1.5', Math.round(p.worn['盔'].dur / DAY) === 180 && p.worn['盔'].wm === 1.5 && g.count('麻布') === 0 && p.sta === 46, [p.worn['盔'].wm, g.count('麻布')]);
  p.hp = 100; p.hurtT = 0; g.takeOff('盔'); g.takeOff('靴'); trim(['木', '石', '石子', '草', '土', '磚', '孤帆', '方舟']);
  // 拆回自己放的東西不長膽氣；稻草人拆得回來
  p.cour = 0; face(0, -1); w.set(T().x, T().y, '土'); g.addItem('磚', 1); hold('磚'); g.pressPlace(); g.addItem('石鎬', 1); hold('石鎬'); g.action = null; g.pressGather(); takeYes(); await until(() => !g.action, 12000);
  ok('taking back a placed brick gives no courage', g.count('磚') >= 1 && p.cour === 0 && w.get(T().x, T().y) === '白', [p.cour, w.get(T().x, T().y)]);
  w.set(T().x, T().y, '土'); g.addItem('偶', 1); hold('偶'); g.pressPlace(); const sck = T().x + ',' + T().y; g.action = null; g.pressGather(); takeYes(); await until(() => !g.action, 4000);
  ok('scarecrow can be taken down', w.get(T().x, T().y) === '白' && !w.scarecrows.has(sck) && g.count('偶') === 1 && p.cour === 0, [w.get(T().x, T().y), g.count('偶')]);
  g.removeItem('偶', 9); w.set(T().x, T().y, '土');
  // 鐵甲：減傷三成、毒不侵、慢四分之一、攻擊加半成、飢愜力掉得快八分
  g.addItem('內襯', 1); g.addItem('布褲', 1); g.addItem('鐵甲', 1); g.addItem('鐵盔', 1); g.addItem('鐵靴', 1);
  for (const n of ['內襯', '布褲', '鐵甲', '鐵盔', '鐵靴']) { hold(n); g.pressPlace(); }
  p.cour = 0; await sleep(80);
  ok('worn panel shows the four live numbers', (() => { const t = document.getElementById('wornstats').textContent; return t.indexOf('傷害獲取70%') >= 0 && t.indexOf('移動速度75%') >= 0 && t.indexOf('傷害輸出105%') >= 0 && t.indexOf('現今蟲獸傷害輸出100%') >= 0 && document.querySelectorAll('#worn1 .slot').length === 3 && document.querySelectorAll('#worn2 .slot').length === 3; })(), document.getElementById('wornstats').textContent);
  ok('full iron (甲盔靴 + cloth lining and trousers): 30% less damage, poison immune, 25% slower, +5% attack, +8% drain', Math.abs(g.armorRed() - 0.30) < 1e-9 && g.ironFull() && Math.abs(g.ironSpeed() - 0.75) < 1e-9 && Math.abs(g.dmgMult() - 1.05) < 1e-9 && Math.abs(g.ironDrain() - 1.08) < 1e-9 && Math.abs(g.takenMult() - 0.7) < 1e-9, [g.armorRed(), g.dmgMult(), g.takenMult()]);
  p.poisonT = 0; p.poisonPer = 0; g.bite({ type: '蛇', x: p.x + 1, y: p.y }, 3);
  ok('iron-clad, a snake bite does not poison', p.poisonT === 0 && p.poisonPer === 0);
  const wornDown = (k) => { p.worn[k].dur = g.lifeOf(p.worn[k]) * 0.4; };   // v0.7.1：用過一半才能修補
  p.worn['甲'].wm = 3; g.removeItem('鐵', 99); g.addItem('鐵', 1); p.sta = 50; wornDown('甲'); g.repairWorn('甲');
  ok('iron pieces are repaired with 鐵: one the first time', p.worn['甲'].wm === 1.5 && g.count('鐵') === 0 && p.worn['甲'].rg === 1);
  g.addItem('鐵', 1); p.sta = 50; wornDown('甲'); g.repairWorn('甲'); const ironShort = g.count('鐵') === 1 && p.worn['甲'].rg === 1 && g.msgText.indexOf('鐵 2') >= 0;
  const ic = []; g.addItem('鐵', 30); for (let i = 0; i < 4; i++) { const c0 = g.count('鐵'); p.sta = 50; wornDown('甲'); g.repairWorn('甲'); ic.push(c0 - g.count('鐵')); }
  ok('v0.6.3: the same iron piece costs 鐵 1, 2, 4, 8, then 8 again; one 鐵 is not enough the second time', ironShort && ic.join(',') === '2,4,8,8' && p.worn['甲'].rg === 5, ic);
  g.removeItem('鐵', 99);
  for (const k of ['襯', '甲', '褲', '盔', '靴']) g.takeOff(k); trim(['木', '石', '石子', '草', '土', '磚', '孤帆', '方舟']); p.hitWin = { start: -99, n: 0 };
  // 難度：魄幾夜起、受傷與攻擊倍率、夜裡獸量
  const tSave = w.time; p.cour = 0;
  g.diff = XIEYI.DIFF.hard; w.time = DAY * 8 + DAY * 0.93;
  ok('hard: ghosts from night 9, taken ×1.1, attack ×0.9, night beasts ×1.5', g.ghostNight() && Math.abs(g.takenMult() - 1.1) < 1e-9 && Math.abs(g.dmgMult() - 0.9) < 1e-9 && g.beastMult() === 1.5, [g.takenMult(), g.dmgMult()]);
  g.diff = XIEYI.DIFF.easy; w.time = DAY * 13 + DAY * 0.93; const e13 = g.ghostNight(); w.time = DAY * 14 + DAY * 0.93;
  ok('easy: no ghosts on night 14, ghosts from night 15 (v0.9.73; it was 21), taken ×0.9, attack ×1.1', !e13 && g.ghostNight() && Math.abs(g.takenMult() - 0.9) < 1e-9 && Math.abs(g.dmgMult() - 1.1) < 1e-9 && g.beastMult() === 1);
  g.diff = XIEYI.DIFF.normal; w.time = tSave;
  // 錦囊：囊多兩格、具欄多一格，最多八個（v0.6.10；v0.4.13–v0.6.9 六個、更早四個）
  g.addItem('錦囊', 1); hold('錦囊'); g.useItem(); await sleep(60);
  ok('a pouch adds two bag slots and one tool slot', p.pouches === 1 && g.slots() === 18 && g.toolSlots() === 7 && bagCells() === 18 && document.querySelectorAll('#toolbar .slot').length === 7);
  p.pouches = 8; g.addItem('錦囊', 1); hold('錦囊'); g.useItem();
  ok('no more than eight pouches: 32 bag slots and 14 tool slots', p.pouches === 8 && g.count('錦囊') === 1 && g.slots() === 32 && g.toolSlots() === 14);
  g.removeItem('錦囊', 1); p.pouches = 0; g.barSig = '';
  // 同一類衣甲只留一件：再造只翻新
  g.addItem('內襯', 1); const lin = p.bag.find(s => s.n === '內襯'); lin.dur = 1000; lin.wm = 3; g.addItem('棉', 4); g.addItem('麻', 2); p.sta = 50; g.buildCraft();
  const marked = document.getElementById('craft-list').textContent.indexOf('已有') >= 0; g.craft('lining');
  ok('a second 內襯 only renews the one you have (craft panel says 已有)', marked && g.count('內襯') === 1 && Math.round(lin.dur / DAY) === 180 && lin.wm === 1 && g.count('棉') === 0, [marked, g.count('內襯'), lin.wm]);
  g.removeItem('內襯', 1);
  // 囊分食與物兩段
  g.addItem('果', 1); g.addItem('烤魚', 1); await sleep(60);
  const order = p.bag.map(s => (G.item(s.n).food ? 1 : 0)).join('');
  ok('edible items are grouped first, non-edible after', order.indexOf('01') < 0 && document.querySelectorAll('#bagbar .rowlabel').length === 2, order);
  g.removeItem('果', 9); g.removeItem('烤魚', 9);
  // 九閽鳴雷：卅一重可造可掄，三格內同受，隨身二日一減、下限廿五重
  p.cour = g.levelAt(31); g.addItem('鐵', 12); g.addItem('煤', 6); g.addItem('石子', 9); g.addItem('麻布', 2); g.addItem('果酒', 1); p.sta = 100; g.craft('hammer');
  ok('九閽鳴雷 craftable at level 31, durability 199, goes to the tool bar', tool('九閽鳴雷') && tool('九閽鳴雷').dur === 199, bag());
  ok('carrying it on normal: courage decays every three days down to level 27', g.hasGod() && g.decayDays() === 3 && g.decayFloor() === 27);
  hold('九閽鳴雷'); face(1, 0); for (const [dx, dy] of [[1, 0], [3, 2], [4, 0]]) w.set(p.x + dx, p.y + dy, '草');
  const h1 = g.ents.add('虎', p.x + 1, p.y, { moveT: 99, calm: 99 }), h2 = g.ents.add('狼', p.x + 3, p.y + 2, { moveT: 99, calm: 99 }), h3 = g.ents.add('鹿', p.x + 4, p.y, { moveT: 99 });
  p.atkT = 0; p.sta = 50; g.pressGather();
  ok('one swing hits every beast within three tiles for 120 (v0.8.10: +4% on normal, 124.8; v0.9.33: 72 physical + 48 magic, the physical cut by hide — tiger 113.568, wolf 117.312), not the deer four away', g.godDmg('九閽鳴雷') === 124.8 && Math.abs(h1.hp - (300 - 113.568)) < 1e-6 && Math.abs(h2.hp - (160 - 117.312)) < 1e-6 && h3.hp === 30 && tool('九閽鳴雷').dur === 198, [h1.hp, h2.hp, h3.hp]);
  ok('v0.8.20: a god-weapon hit angers what it strikes (a comment had swallowed this since v0.8.16)', h1.angry === true && h2.angry === true && !h3.angry, [h1.angry, h2.angry, h3.angry]);
  p.cour = g.levelAt(30); p.atkT = 0; g.pressGather();
  ok('below level 31 it cannot be swung', Math.abs(h1.hp - (300 - 113.568)) < 1e-6);
  for (const e of [h1, h2, h3]) g.ents.remove(e);
  { const tm = g.ents.add('鷹', p.x + 1, p.y, { moveT: 99 }), dr = g.ents.add('鹿', p.x - 2, p.y, { moveT: 99 }); tm.tame = true; tm.sta = 100; const th = tm.hp; p.cour = g.levelAt(31); p.atkT = 0; p.sta = 50; g.pressGather();
    const swung = dr.hp < 30 || !g.ents.list.includes(dr); g.ents.remove(dr); hold('石劍'); p.atkT = 0; g.attack(tm);
    ok('v0.8.21: no weapon hits your own pet — the 九閽鳴雷 swing passes over your eagle, and E with a sword does nothing to it (it stays yours)', swung && tm.hp === th && tm.tame && /下不了手/.test(g.msgText), [swung, tm.hp, g.msgText]); g.ents.remove(tm); }
  p.tools = p.tools.filter(s => s.n !== '九閽鳴雷'); p.tool = -1; hold('石劍'); p.cour = 0; p.decayAt = 0; g.barSig = '';
  // 鷹：半友好；魚可馴，第一隻 35%、第二隻 25%、第三隻起 10%；馴了替你打獸、餵魚回力；右邊顯示
  g.ents.list = g.ents.list.filter(e => e.type !== '鷹' && e.type !== '虎');
  ok('taming odds fall with each eagle already following', g.tameChance() === 0.35 && (() => { const a = g.ents.add('鷹', p.x + 9, p.y + 9, { tame: true, moveT: 99 }); const c1 = g.tameChance(); const b = g.ents.add('鷹', p.x + 9, p.y + 8, { tame: true, moveT: 99 }); const c2 = g.tameChance(); const c = g.ents.add('鷹', p.x + 8, p.y + 9, { tame: true, moveT: 99 }); const c3 = g.tameChance(); for (const e of [a, b, c]) g.ents.remove(e); return c1 === 0.25 && c2 === 0.10 && c3 === 0.10; })());
  face(1, 0); w.set(T().x, T().y, '草'); const eg = g.ents.add('鷹', T().x, T().y, { moveT: 99 });
  hold('石劍'); p.atkT = 0; g.pressGather();
  ok('a wild eagle gets angry when attacked (60 hp − 40)', eg.angry && eg.hp === 20, eg.hp);
  eg.hp = 60; eg.moveT = 0; eg.atk = 0; p.hp = 100; p.hurtT = 0; await until(() => p.hp < 100, 3000);
  ok('an angry eagle pecks for 12', Math.round(p.hp) === 88, p.hp); eg.moveT = 99; eg.x = T().x; eg.y = T().y;
  g.addItem('魚', 3); hold('魚'); const rnd3 = Math.random; Math.random = () => 0.5; g.pressPlace();
  ok('a failed fish calms it but does not tame', !eg.tame && !eg.angry && g.count('魚') === 2);
  Math.random = () => 0.1; g.pressPlace(); Math.random = rnd3;
  ok('a lucky fish tames it', eg.tame && g.count('魚') === 1 && g.tameCount() === 1);
  eg.sta = 30; g.pressPlace();
  ok('feeding a tamed eagle restores 40 stamina', eg.sta === 70 && g.count('魚') === 0, eg.sta);
  await until(() => document.querySelectorAll('#companions .comp').length === 1, 2000);   // v0.8.26：等面板畫出來（原本固定等 80 毫秒，偶爾來不及）
  ok('companion panel shows the eagle with two vertical bars', document.querySelectorAll('#companions .comp').length === 1 && document.querySelectorAll('#companions .vbars i').length === 2);
  eg.x = p.x + 3; eg.y = p.y + 3; eg.moveT = 0; eg.atk = 0; w.set(p.x + 5, p.y, '草'); const prey = g.ents.add('虎', p.x + 5, p.y, { moveT: 99, calm: 99, atk: 0 });
  await until(() => prey.hp < 300, 6000);
  ok('a tamed eagle attacks a hostile beast near you and spends stamina', prey.hp < 300 && eg.sta < 70 && prey.foe === eg, [prey.hp, eg.sta]);
  prey.moveT = 0; prey.atk = 0; const eh = eg.hp; await until(() => eg.hp < eh, 4000);
  ok('the beast fights back at the eagle', eg.hp < eh, [eh, eg.hp]);
  g.ents.remove(prey); eg.sta = 100;
  ok('tamed eagles are saved with the world', JSON.stringify(g.ents.serialize()).indexOf('鷹') >= 0);
  g.ents.remove(eg); g.addCourage(0);
  // 鼎與丹：蟾蜍肉分有無毒；前三顆 8%／12%，之後 1%／2%；前五十顆每顆命上限 +3，之後 +0.5
  trim(['木', '石', '石子', '草', '土', '磚', '孤帆', '方舟']); g.addItem('鐵', 3); g.addItem('石', 4); g.addItem('鎢鋼', 1); g.addItem('精煤', 2); p.sta = 100; g.craft('cauldron');
  face(0, 1); w.set(T().x, T().y, '土'); hold('鼎'); g.pressPlace(); const ding = T();
  ok('a cauldron is crafted and placed, cold until fuelled', w.get(ding.x, ding.y) === '鼎' && !w.stoveLit(ding.x, ding.y));
  g.addItem('木', 1); hold('木'); g.pressPlace();
  ok('v0.8.14: F facing a 鼎 opens its panel like the stove — nothing is used up; cold, so the pills and the three brews are greyed out', !hidden('ding') && g.dingAt === ding.x + ',' + ding.y && g.count('木') === 1 && /冷/.test(document.getElementById('ding-fire').textContent) && document.querySelectorAll('#ding-pill button[disabled]').length === 2 && document.querySelectorAll('#ding-brew button').length === 3 && document.querySelectorAll('#ding-brew button[disabled]').length === 3, [hidden('ding'), g.dingAt, document.getElementById('ding-fire').textContent]);
  ok('v0.8.14: …the brew rows say what each needs (熬蜃珠、鑄虎符、煉朱羽, nine pieces, 83%)', ['熬蜃珠', '鑄虎符', '煉朱羽'].every(s => document.getElementById('ding-brew').textContent.indexOf(s) >= 0) && /蜃殘體 0\/9/.test(document.getElementById('ding-brew').textContent) && /83%/.test(document.getElementById('ding-brew').textContent), document.getElementById('ding-brew').textContent);
  document.querySelector('#ding-fuel button[data-fuel="木"]').click();
  ok('wood fuels the cauldron like a stove (clicked in the 鼎 panel)', w.stoveLit(ding.x, ding.y) && g.count('木') === 0 && /火旺/.test(document.getElementById('ding-fire').textContent));
  await press('KeyE', 30); ok('v0.8.14: E closes the 鼎 panel', hidden('ding') && !g.dingAt);
  g.ents.list = g.ents.list.filter(e => e.type !== '蟾'); face(1, 0); w.set(T().x, T().y, '草');
  const td = g.ents.add('蟾', T().x, T().y, { moveT: 99, venom: true }); hold('石劍'); for (let i = 0; i < 3; i++) { p.atkT = 0; g.pressGather(); }
  ok('a venomous toad drops 毒蟾肉', !g.ents.list.includes(td) && g.count('毒蟾肉') === 1, bag());
  g.addItem('蟾蜍肉', 5); p.pillsMade = 0; p.pillsEaten = 0; p.hpMax = 100;
  ok('pill odds: 8%/12% for the first three pills, then 1%/2%', g.pillChance('蟾蜍肉') === 0.08 && g.pillChance('毒蟾肉') === 0.12 && (() => { p.pillsMade = 3; const r = g.pillChance('蟾蜍肉') === 0.01 && g.pillChance('毒蟾肉') === 0.02; p.pillsMade = 0; return r; })());
  face(0, 1); hold('蟾蜍肉'); const rndP = Math.random; Math.random = () => 0.5; p.sta = 50; g.pressPlace(); g.dingMake('蟾蜍肉');
  ok('a failed refinement burns the meat', g.count('蟾蜍肉') === 4 && g.count('丹') === 0 && p.pillsMade === 0);
  await sleep(30); ok('v0.8.14: lit, with 蟾蜍肉 in the bag, the pill button is live and shows the odds', !document.querySelector('#ding-pill button[data-make="蟾蜍肉"]').disabled && /8%/.test(document.getElementById('ding-pill').textContent), document.getElementById('ding-pill').textContent);
  Math.random = () => 0.05; document.querySelector('#ding-pill button[data-make="蟾蜍肉"]').click(); Math.random = rndP; g.closeDing();
  ok('a successful refinement yields a 丹', g.count('丹') === 1 && p.pillsMade === 1 && g.count('蟾蜍肉') === 3);
  hold('丹'); g.useItem();
  ok('eating a pill raises max hp by 3 (first fifty)', p.hpMax === 103 && p.pillsEaten === 1, p.hpMax);
  p.pillsEaten = 50; p.hpMax = 250; g.addItem('丹', 2); hold('丹'); g.useItem(); const after51 = p.hpMax; hold('丹'); g.useItem();
  ok('from the fifty-first pill each adds half a point, not rounded (250.5, 251)', after51 === 250.5 && p.hpMax === 251 && p.pillsEaten === 52, [after51, p.hpMax]);
  p.hp = p.hpMax; await until(() => document.getElementById('hplabel').textContent.indexOf('251') >= 0, 2000);   // 等 HUD 畫過一輪（機器忙時六十毫秒不夠，v0.9.9）
  ok('hp bar and label follow the raised maximum', document.getElementById('hplabel').textContent.indexOf('251') >= 0, document.getElementById('hplabel').textContent);
  face(1, 0); p.cour = g.levelAt(16); g.addItem('內襯', 1); g.addItem('布褲', 1); g.addItem('布甲', 1); g.addItem('布帽', 1); g.addItem('鎢鋼靴', 1); for (const n of ['內襯', '布褲', '布甲', '布帽', '鎢鋼靴']) { hold(n); g.pressPlace(); }
  face(1, 0); w.set(T().x, T().y, '草'); const rt = g.ents.add('虎', T().x, T().y, { moveT: 99, calm: 99 }); hold('石劍'); p.atkT = 0; g.pressGather();
  ok('damage dealt keeps four decimals (40 × 1.15 × (1 + 0.05/3) × 0.85 tiger hide = 39.7517)', Math.abs(rt.hp - (300 - 39.7517)) < 1e-9, rt.hp);
  p.hp = 100; g.hit({ type: '虎', x: p.x + 1, y: p.y }, 20);
  ok('damage taken keeps four decimals (20 × 5/3 × 0.83 = 27.6667)', Math.abs(p.hp - (100 - 27.6667)) < 1e-9, p.hp);
  g.ents.remove(rt); for (const k of ['襯', '褲', '甲', '盔', '靴']) g.takeOff(k); trim(['木', '石', '石子', '草', '土', '磚', '孤帆', '方舟']); p.cour = 0; p.hp = 100; p.hurtT = 0;
  p.hpMax = 100; p.hp = 100; p.pillsEaten = 0; p.pillsMade = 0; g.removeItem('丹', 9); g.removeItem('蟾蜍肉', 9); g.removeItem('毒蟾肉', 9); w.set(ding.x, ding.y, '土');
  // 龜：少見不咬人，命二百五（v0.6）；龜甲卜之，吉則五日無魄
  face(1, 0); w.set(T().x, T().y, '草'); const tu = g.ents.add('龜', T().x, T().y, { moveT: 99 }); hold('石劍');
  for (let i = 0; i < 12; i++) { p.atkT = 0; g.pressGather(); }
  ok('a turtle takes thirteen sword blows (250 hp, its shell a 50% hide — v0.9.33): twelve leave it at 10', tu.hp === 10 && g.ents.list.includes(tu), tu.hp);
  p.san = 80; p.atkT = 0; g.pressGather();
  ok('a slain turtle leaves a 龜甲', !g.ents.list.includes(tu) && g.count('龜甲') === 1);
  ok('killing a turtle is ill-omened: 愜意 −30', Math.abs(p.san - 50) < 1, p.san);
  hold('龜甲'); Math.random = () => 0.9; g.useItem();
  ok('a bad omen wastes the shell', g.count('龜甲') === 0 && g.peaceDays() === 0);
  g.addItem('龜甲', 1); hold('龜甲'); Math.random = () => 0.1; g.useItem(); Math.random = rnd3;
  ok('a good omen: five days without ghosts', g.peaceDays() === 5 && (() => { const t0 = w.time; w.time = Math.floor((p.noGhostUntil - DAY) / DAY) * DAY + DAY * 0.93; const inside = !g.ghostNight(); w.time = Math.floor(p.noGhostUntil / DAY) * DAY + DAY * 1.93; const after = g.ghostNight(); w.time = t0; return inside && after; })(), [g.peaceDays()]);
  p.noGhostUntil = 0;
  // 漁網：棉麻草織小網，四小成中，四中或十三小成大（v0.5.1 起是撒網）
  trim(['木', '石', '石子', '草', '土', '磚', '孤帆', '方舟']); g.removeItem('草', 99); g.removeItem('魚', 99);
  g.addItem('棉', 26); g.addItem('麻', 26); g.addItem('草', 39);
  for (let i = 0; i < 13; i++) { p.sta = 100; g.craft('net'); }
  ok('thirteen small nets from cotton, hemp and grass', g.count('漁網') === 13 && g.count('棉') === 0 && g.count('麻') === 0 && g.count('草') === 0, bag());
  p.sta = 100; g.craft('bignet13');
  ok('thirteen small nets weave one big net', g.count('大漁網') === 1 && g.count('漁網') === 0);
  g.addItem('漁網', 16); for (let i = 0; i < 4; i++) { p.sta = 100; g.craft('midnet'); }
  ok('four small nets weave a medium net', g.count('中漁網') === 4 && g.count('漁網') === 0);
  p.sta = 100; g.craft('bignet');
  ok('four medium nets weave a big net', g.count('大漁網') === 2 && g.count('中漁網') === 0);
  // 撒網（v0.5.1）：拿著網走到水邊，水上浮出網影；F 瞬間撒出，網影裡的魚一網打盡；耐久照網到幾條扣：0 條 1、1 條 2、2 條 4、3 條以上 7
  {
    const PX = p.x, PY = p.y, area = [];
    for (let dx = -1; dx <= 4; dx++) for (let dy = -3; dy <= 3; dy++) { const x = PX + dx, y = PY + dy; area.push([x, y, w.raw(x, y)]); w.set(x, y, dx <= 0 ? '土' : '水'); }
    g.ents.list = g.ents.list.filter(e => e.type !== '魚'); p.cour = 0;
    const fishAt = (x, y) => g.ents.add('魚', x, y, { moveT: 99 }), shadow = () => { const cp = g.castPreview(); return cp ? cp.cells.map(c => (c[0] - PX) + ':' + (c[1] - PY)).sort().join(',') : ''; };
    face(-1, 0); hold('漁網'); g.addItem('漁網', 2); hold('漁網');
    ok('holding a small net by the water shows its shadow on the water, even facing inland', shadow() === '1:0', shadow());
    hold('木'); ok('holding anything else shows no shadow', g.castPreview() === null);
    face(1, 0); hold('大漁網');
    ok('the big net\'s shadow is three by three, out from the shore and centred, never over your feet', shadow() === '1:-1,1:0,1:1,2:-1,2:0,2:1,3:-1,3:0,3:1', shadow());
    const inside = [fishAt(PX + 1, PY), fishAt(PX + 2, PY + 1), fishAt(PX + 3, PY - 1)], outside = fishAt(PX + 4, PY), f0 = g.count('魚'), c0 = p.cour; g.msgText = '';
    g.pressPlace(); const big = g.held();
    ok('F casts the big net at once: the three fish in its shadow are caught, the one outside is not', g.count('魚') === f0 + 3 && inside.every(e => !g.ents.list.includes(e)) && g.ents.list.includes(outside) && g.msgText.indexOf('網到 3 條魚') >= 0, [g.count('魚') - f0, g.msgText]);
    ok('three or more fish cost 7 durability: one net is split off the pile and kept in hand (240 → 233)', big && big.n === '大漁網' && big.dur === 233 && big.c === 1 && g.count('大漁網') === 2 && g.durText(big) === '耐 233', [big && big.dur, bag()]);
    ok('each fish caught is a point of courage (3 × 1.25 = 3.75)', Math.abs(p.cour - c0 - 3.75) < 1e-9, p.cour - c0);
    g.pressPlace(); ok('an empty cast costs 1', big.dur === 232 && g.msgText.indexOf('空的') >= 0, [big.dur, g.msgText]);
    fishAt(PX + 2, PY); g.pressPlace(); ok('one fish costs 2', big.dur === 230, big.dur);
    fishAt(PX + 1, PY + 1); fishAt(PX + 3, PY); g.pressPlace(); ok('two fish cost 4', big.dur === 226, big.dur);
    for (let i = 0; i < 5; i++) fishAt(PX + 1 + (i % 3), PY - 1 + Math.floor(i / 3)); g.pressPlace(); ok('five fish still cost 7', big.dur === 219, big.dur);
    big.dur = 3; for (let i = 0; i < 3; i++) fishAt(PX + 1 + i, PY); g.msgText = ''; g.pressPlace();
    ok('a cast that costs more than is left tears the net (3 − 7 → 0), and the fish are still caught', big.dur === 0 && g.msgText.indexOf('網破了') >= 0, [big.dur, g.msgText]);
    const fT = g.count('魚'); fishAt(PX + 2, PY); g.msgText = ''; g.pressPlace();
    ok('a torn net cannot be cast', g.count('魚') === fT && g.msgText.indexOf('破了') >= 0 && g.castPreview().torn, g.msgText);
    g.msgText = ''; g.msgUntil = 0; g.updateHUD(); ok('the hint for a torn net in hand points to mending', document.getElementById('msg').textContent.indexOf('網破了') >= 0, document.getElementById('msg').textContent);
    g.ents.list = g.ents.list.filter(e => e.type !== '魚');
    // 加固：囊裡選中那張網在製作欄「加固」，同一張棉麻各 1、2、4、8、8
    g.removeItem('棉', 99); g.removeItem('麻', 99); g.addItem('棉', 30); g.addItem('麻', 30); p.sel = p.bag.indexOf(big);
    const mcost = []; for (let i = 0; i < 5; i++) { const c = g.count('棉'); big.dur = 1; p.sta = 50; g.craft('mendnet'); mcost.push(c - g.count('棉')); }
    ok('mending the same net from the craft panel costs 1, 2, 4, 8, 8 of each and fills it to 240', mcost.join(',') === '1,2,4,8,8' && big.dur === 240 && big.rf === 5 && g.count('麻') === 7, [mcost, big.dur, big.rf]);
    g.craftCat = '全部'; g.buildCraft(); const mrow = Array.from(document.querySelectorAll('#craft-list .recipe')).find(r => r.textContent.indexOf('加固') >= 0);
    ok('the craft row reads this net as its sixth mend at eight each', !!mrow && mrow.textContent.indexOf('第 6 次：棉麻各 8') >= 0, mrow && mrow.textContent);
    g.addItem('棉', 10); g.addItem('麻', 10); g.msgText = ''; g.craft('mendnet'); ok('a whole net is not mended', g.msgText.indexOf('不用加固') >= 0 && big.rf === 5, g.msgText);
    p.sel = p.bag.findIndex(x => x.n === '大漁網' && x.dur === undefined); g.msgText = ''; g.craft('mendnet'); ok('nor is a fresh one', g.msgText.indexOf('不用加固') >= 0, g.msgText);
    // 小網、灘、深水、朝北撒
    face(1, 0); hold('漁網'); fishAt(PX + 1, PY); const fS = g.count('魚'); g.pressPlace(); const small = g.held();
    ok('a small net catches the fish right in front: 30 − 2 = 28', g.count('魚') === fS + 1 && small.n === '漁網' && small.dur === 28, [g.count('魚') - fS, small && small.dur]);
    w.set(PX + 1, PY, '淼'); fishAt(PX + 1, PY); const fD = g.count('魚'); g.pressPlace();
    ok('v0.9.18: a net can be cast over deep water (淼) again — it only ever brings up the plain shallow-water fish', g.count('魚') === fD + 1, g.count('魚') - fD);
    w.set(PX + 1, PY, '灘'); setDay(0.83); ok('over the flats at high tide the shadow shows', shadow() === '1:0' && w.get(PX + 1, PY) === '水', shadow());
    setDay(0.53); ok('at low tide the flats are sand: no shadow, F says to find water', shadow() === '' && w.get(PX + 1, PY) === '沙' && (g.msgText = '', g.pressPlace(), g.msgText.indexOf('水邊') >= 0), [shadow(), g.msgText]);
    w.set(PX + 1, PY, '水'); w.set(PX, PY - 1, '水'); w.set(PX, PY - 2, '水'); face(0, -1); g.addItem('中漁網', 1); hold('中漁網');
    ok('a medium net facing north from the shore spreads north, not over your feet', shadow() === '0:-1,0:-2,1:-1,1:-2', shadow());
    g.ents.list = g.ents.list.filter(e => e.type !== '魚');
    // 舊存檔裡下在水上的網：照舊進魚、E 取魚，空網收回成撒網（帶著耐久）
    w.set(PX + 1, PY, '水'); face(1, 0); const old = w.addNet(PX + 1, PY, 1, w.time); const fL = g.count('魚'); w.time += 200; g.action = null; g.pressGather();
    ok('an old net left in the water still fills with fish (two in 200 s) and E takes them', w.get(PX + 1, PY) === '網' && g.count('魚') === fL + 2 && old.dur === 28, [g.count('魚') - fL, old.dur]);
    old.dur = 7; old.rf = 6; g.save(); const svn = JSON.parse(localStorage.getItem('xieyi.live')); const nrec = Object.values(svn.world.nets).find(v => v[1] === PX + 1 && v[2] === PY);
    ok('the save keeps an old net\'s durability and mends', !!nrec && nrec[6] === 7 && nrec[7] === 6, nrec);
    g.load(svn); const old2 = w.netAt(PX + 1, PY); ok('and loading brings them back', !!old2 && old2.dur === 7 && old2.rf === 6, old2);
    const shipsTmp = p.bag.filter(x => G.item(x.n) && G.item(x.n).span); p.bag = p.bag.filter(x => !shipsTmp.includes(x));   // 船佔的格先挪開，免得囊滿（v0.8.3 起孤帆兩格、方舟五格）
    g.pressGather(); takeYes(); p.bag.push(...shipsTmp); g.barSig = '';
    ok('taken back, the old net becomes a cast net in the bag with its durability', w.get(PX + 1, PY) === '水' && p.bag.some(x => x.n === '漁網' && x.dur === 7 && x.rf === 6), bag());
    for (const [x, y, c] of area) w.set(x, y, c); g.ents.list = g.ents.list.filter(e => e.type !== '魚');
    g.removeItem('棉', 99); g.removeItem('麻', 99); p.cour = 0;
  }
  g.removeItem('魚', 99); g.removeItem('大漁網', 9); g.removeItem('漁網', 9); g.removeItem('中漁網', 9);
  // 雪域與熱氣（v0.4.12）：離雪五格內待過五息暖才多掉、越待越快；烤的東西給九十息熱氣、累積一百五十；有熱氣時凍不傷命。雨裡燈的損壞率看難度
  ok('lamp ruin odds per difficulty: easy 1/4500, normal 1/2500, hard 1/800; the world carries the current one', XIEYI.DIFF.easy.lampP === 1 / 4500 && XIEYI.DIFF.normal.lampP === 1 / 2500 && XIEYI.DIFF.hard.lampP === 1 / 800 && w.rainLampP === 1 / 2500, w.rainLampP);
  {
    const sx = p.x + 5, sy = p.y, keep = w.raw(sx, sy), lining = p.worn['襯']; p.worn['襯'] = null; setDay(0.53); hold('石子'); p.heatT = 0;
    const dwAt = (sec) => { p.snowT = sec; p.warm = 50; g.updateStats(1); return p.warm - 50; };
    const base = dwAt(0); w.set(sx, sy, '雪');
    ok('a snow tile five away counts as the snow zone; under five seconds the warmth changes as usual', w.nearChar(p.x, p.y, '雪', 5) && Math.abs(dwAt(3) - base) < 1e-6 && Math.abs(p.snowT - 4) < 1e-9, [dwAt(3), base, p.snowT]);
    const d6 = dwAt(5), d20 = dwAt(19), d60 = dwAt(60);
    ok('past five seconds it drops 1.1 more a second, 2.5 more at twenty, and tops out at 4 more', Math.abs((base - d6) - 1.1) < 1e-6 && Math.abs((base - d20) - 2.5) < 1e-6 && Math.abs((base - d60) - 4) < 1e-6 && toasts().indexOf('寒氣逼人') >= 0, [base - d6, base - d20, base - d60]);
    w.set(sx, sy, '雪'); w.set(p.x + 6, p.y, '雪'); w.set(sx, sy, keep);
    ok('six away is outside the zone: the timer resets', Math.abs(dwAt(30) - base) < 1e-6 && p.snowT === 0, [dwAt(30), base]); w.set(p.x + 6, p.y, w.base(p.x + 6, p.y) === '雪' ? '土' : w.base(p.x + 6, p.y));
    g.addItem('烤肉', 2); hold('烤肉'); p.food = 10; g.msgText = ''; g.useItem();
    ok('roast meat gives ninety seconds of heat', Math.abs(p.heatT - 90) < 1e-9 && g.msgText.indexOf('熱氣 90 息') >= 0, [p.heatT, g.msgText]);
    hold('烤肉'); p.food = 10; g.useItem();
    ok('a second helping tops it up to the cap of 150', Math.abs(p.heatT - 150) < 1e-9, p.heatT);
    g.addItem('烤魚', 1); hold('烤魚'); p.food = 10; g.useItem(); ok('roast fish counts too (still capped)', Math.abs(p.heatT - 150) < 1e-9, p.heatT);
    await sleep(60); ok('the 暖 label shows the heat', document.getElementById('warmlabel').textContent.indexOf('熱') >= 0, document.getElementById('warmlabel').textContent);
    setDay(0.93); p.warm = 0; p.hp = 50; p.food = 100; p.sta = 100; p.san = 100; p.hurtT = 0; p.poisonT = 0; g.updateStats(1);
    ok('with heat in the belly freezing costs no hp', p.hp >= 50 && p.heatT > 148 && p.heatT < 150 && p.warm === 0, [p.hp, p.heatT, p.warm]);
    p.heatT = 0; p.hp = 50; g.updateStats(1);
    ok('without it the cold takes three a second', Math.abs(p.hp - 47) < 1e-6, p.hp);
    p.heatT = 42; g.save(); const svh = JSON.parse(localStorage.getItem('xieyi.live')); p.heatT = 0; g.load(svh);
    ok('heat survives a save and load', Math.abs(p.heatT - 42) < 1e-9, p.heatT);
    p.worn['襯'] = lining; setDay(0.53); p.warm = 100; p.hp = 100; p.heatT = 0; p.snowT = 0; g.removeItem('烤肉', 9); g.removeItem('烤魚', 9);
  }
  // v0.4.13：膽氣加成看難度；神兵減益看難度、兩件只算一重、宗師掉力；錦囊六個；跨過燈；櫃裡自動歸類；回血門檻七成五含暖；霧障八方飄、會換形
  {
    const l0 = p.cour; p.cour = 0;
    g.diff = XIEYI.DIFF.hard; g.addCourage(20, 'kill'); const ch = p.cour; p.cour = 0;
    g.diff = XIEYI.DIFF.easy; g.addCourage(20, 'kill'); const ce = p.cour; p.cour = 0;
    g.diff = XIEYI.DIFF.normal; const cn = g.addCourage(20, 'kill');
    ok('courage gains scale by difficulty: 20 becomes 23 on hard, 28 on easy, 25 on normal (and addCourage returns it)', ch === 23 && ce === 28 && cn === 25 && p.cour === 25, [ch, ce, cn]);
    p.cour = l0;
    g.addItem('燭龍焚溟', 1);
    ok('燭龍焚溟 alone counts as a god weapon: on normal courage decays every three days down to 27', g.hasGod() && g.decayDays() === 3 && g.decayFloor() === 27);
    g.addItem('九閽鳴雷', 1);
    ok('both together are still one debuff', g.hasGod() && g.decayDays() === 3 && g.decayFloor() === 27);
    g.diff = XIEYI.DIFF.hard; ok('hard: two days, floor 26', g.decayDays() === 2 && g.decayFloor() === 26 && g.godText() === '攜神兵：廿六重以上二日一減', g.godText());
    g.diff = XIEYI.DIFF.easy; ok('easy: four days, floor 28', g.decayDays() === 4 && g.decayFloor() === 28);
    g.diff = XIEYI.DIFF.hard; setDay(0.53); p.sta = 50; p.swimming = false; const m0 = g.mult(); g.xiuOn = false; g.updateStats(1);   // v0.9.70：出生點在林子裡，站著不動三息就寫成「休」、力回快一倍；這裡量的是神兵的耗，先把休關掉
    ok('on hard a god weapon on you drains 0.3 stamina a second (net of the usual regen)', Math.abs(p.sta - (50 + 0.5 * m0 - 0.3)) < 1e-6, [p.sta, m0]);
    g.diff = XIEYI.DIFF.normal; p.sta = 50; g.xiuOn = false; g.updateStats(1);
    ok('on normal it does not', Math.abs(p.sta - (50 + 0.5 * m0)) < 1e-6, p.sta);
    g.removeItem('燭龍焚溟', 9); g.removeItem('九閽鳴雷', 9); p.tools = p.tools.filter(s => s.n !== '燭龍焚溟' && s.n !== '九閽鳴雷'); if (p.tool >= p.tools.length) p.tool = p.tools.length - 1; g.barSig = '';
    ok('without them the plain rule is back: three days, floor 31', !g.hasGod() && g.decayDays() === 3 && g.decayFloor() === 31);
    const pch = p.pouches; p.pouches = 8; g.addItem('錦囊', 1); hold('錦囊'); g.msgText = ''; g.useItem();
    ok('eight pouches is the cap (v0.6.10): 32 bag slots, 14 tool slots, a ninth is refused', p.pouches === 8 && g.slots() === 32 && g.toolSlots() === 14 && g.count('錦囊') === 1 && g.msgText.indexOf('八個') >= 0, [g.slots(), g.toolSlots(), g.msgText]);
    g.removeItem('錦囊', 9); p.pouches = pch; g.barSig = '';
    face(1, 0); const lx = T().x, ly = T().y, keepL = w.raw(lx, ly); w.set(lx, ly, '燈');
    ok('a lamp blocks beasts but not you', g.pass(lx, ly) && !g.ents.canStand('狼', lx, ly, true) && !g.ents.canStand('虎', lx, ly, true), [g.pass(lx, ly)]);
    const px0 = p.x, py0 = p.y; p.moveT = 0; g.tryStep(1, 0);
    ok('stepping east onto the lamp works', p.x === px0 + 1 && w.get(p.x, p.y) === '燈', [p.x - px0, w.get(p.x, p.y)]);
    p.x = p.rx = px0; p.y = p.ry = py0; p.moveT = 0; w.set(lx, ly, keepL);
    {
      face(0, 1); const cx = T().x, cy = T().y, keepC = w.raw(cx, cy); w.set(cx, cy, '櫃'); g.openChest(T());
      const box = w.chests.get(g.chestAt); box.length = 0;
      box.push({ n: '木', c: 3 }, { n: '烤魚', c: 1 }, { n: '布帽', c: 1, dur: 100 }, { n: '石', c: 2 }, { n: '木', c: 5 }, { n: '磚', c: 2 }, { n: '石刀', c: 1, dur: 10 });
      g.sortChest(box);
      ok('the chest merges the two 木 stacks and sorts tools, wear, building, food, then materials by strokes', box.map(s => s.n + (s.c > 1 ? s.c : '')).join(',') === '石刀,布帽,磚2,烤魚,木8,石2', box.map(s => s.n + s.c).join(','));
      g.addItem('木', 2); const wi = p.bag.findIndex(s => s.n === '木'), mv = p.bag[wi].c; g.moveStack('bag', wi);
      ok('moving more 木 in lands in the same stack', box.filter(s => s.n === '木').length === 1 && box.find(s => s.n === '木').c === 8 + mv, box.map(s => s.n + s.c).join(','));
      g.closeChest(); box.length = 0; w.chests.delete(cx + ',' + cy); w.set(cx, cy, keepC);
    }
    setDay(0.53); p.hp = 50; p.hurtT = 0; p.food = 76; p.san = 76; p.sta = 76; p.warm = 70; p.heatT = 0; p.poisonT = 0; g.updateStats(0.5);
    ok('warmth below 75 blocks regeneration even with the other three above it', p.hp <= 50 + 1e-9, p.hp);
    p.warm = 76; p.hp = 50; g.updateStats(0.5);
    ok('with all four at 75 or more hp regenerates', p.hp > 50, p.hp);
    p.hp = 100; p.food = 100; p.san = 100; p.sta = 100; p.warm = 100;
    { for (const id of [...w.fogs.keys()]) w.removeFog(id); const X = p.x, Y = p.y + 3;
      for (let dx = -7; dx <= 7; dx++) for (let dy = 0; dy <= 10; dy++) w.set(X + dx, Y + dy, '草');
      unarm(); p.worn['帽'] = null; g.removeItem('火把', 99); g.removeItem('蠟燭', 99); p.sel = 0;
      const fog = w.addFog(null, w.time + DAY, false, window.World.newFogShape(18), [X + 1.5, Y + 5.5]);
      const rel = () => { const cs = [...fog.cells].map(k => k.split(',').map(Number)), mx = Math.min(...cs.map(c => c[0])), my = Math.min(...cs.map(c => c[1])); return cs.map(([x, y]) => (x - mx) + ':' + (y - my)).sort().join('|'); };
      const dirs = new Set(); let sizes = true, land = true, moves = 0, morphs = 0, last = rel();
      for (let i = 0; i < 40; i++) {
        const gx = fog.gx, gy = fog.gy; w.moveFog(fog, X, Y - 30);
        if (fog.gx !== gx || fog.gy !== gy) { moves++; dirs.add((Math.round(Math.atan2(fog.gy - gy, fog.gx - gx) / (Math.PI / 4)) + 8) % 8); }
        const cells = [...fog.cells].map(k => k.split(',').map(Number)); if (cells.length < 5 || cells.length > 30) sizes = false; if (!cells.every(([x, y]) => w.fogLand(x, y))) land = false;
        fog.age += 90; const sh = rel(); if (sh !== last) morphs++; last = sh;
      }
      ok('with no light a fog drifts in several directions, keeps 5–30 cells, never turns back, and keeps changing shape', dirs.size >= 3 && moves === 40 && sizes && morphs >= 10, [[...dirs], moves, sizes, morphs]);
      w.removeFog(fog.id); }
  }
  // v0.5：魄加強——身上的光只逼得退、地上的光三格內才煙滅；撲燈、吹熄手裡的光、燈帽燒三倍；夜越深越多越快、蝕心更狠；屋外有魄而屋裡沒燈愜意緩掉
  {
    const tKeep = w.time, X = p.x, Y = p.y; w.time = DAY * 12 + DAY * 0.98;
    for (const [k] of w.stoves) w.stoves.set(k, 0);
    for (let dx = -12; dx <= 12; dx++) for (let dy = -12; dy <= 12; dy++) if (w.info(X + dx, Y + dy).light) w.set(X + dx, Y + dy, '白');
    g.ents.list = g.ents.list.filter(e => '魄龍'.indexOf(e.type) < 0); if (p.worn['帽']) g.takeOff('帽'); p.snuffT = 0; p.san = 100; p.insane = false; p.ctrl = true;
    const cheb = (e) => U.cheb(e.x, e.y, p.x, p.y), tick = () => g.ents.update(0.01, g);
    g.ents.dashT = 99; g.addItem('火把', 2); hold('火把');
    const ga = g.ents.add('魄', X + 3, Y, { moveT: 0 }); tick();
    ok('a held torch no longer burns a 魄: it steps back instead', !(ga.fade < 1) && cheb(ga) === 4, [ga.fade, cheb(ga)]);
    for (let i = 0; i < 6; i++) { ga.moveT = 0; tick(); }
    ok('it backs off to the edge of the light, seven to nine tiles away', cheb(ga) >= 7 && cheb(ga) <= 9 && g.ents.list.includes(ga), cheb(ga));
    let band = true; for (let i = 0; i < 12; i++) { ga.moveT = 0; tick(); if (cheb(ga) < 7 || cheb(ga) > 9) band = false; }
    ok('while you hold the light it hovers in that band', band && g.ents.list.includes(ga), cheb(ga));
    const sx = Math.sign(ga.x - X) || 1, lx = ga.x + 3 * sx, ly = ga.y, keepL = w.raw(lx, ly);
    for (let d = -2; d <= 3; d++) for (let e2 = -1; e2 <= 1; e2++) w.set(ga.x + d * sx, ga.y + e2, '草');   // 魄飄到哪是隨機的：先把那一帶清空，免得前面測試留下的磚擋了光
    w.set(lx, ly, '燈');
    const gb = g.ents.add('魄', ga.x - sx, ga.y, { moveT: 99 }); tick();
    ok('a lamp burns a 魄 within three tiles, not four', ga.fade < 1 && !(gb.fade < 1), [ga.fade, gb.fade]);
    w.set(lx, ly, keepL); g.ents.remove(ga); g.ents.remove(gb);
    g.ents.snuffP = 1; const gc = g.ents.add('魄', X + 2, Y, { moveT: 99 }); g.msgText = ''; tick();
    ok('a 魄 within two tiles blows out the torch in your hand: no light for eight seconds', p.snuffT === 8 && !g.hasLight() && g.msgText.indexOf('吹熄') >= 0 && toasts().indexOf('吹燈') >= 0, [p.snuffT, g.hasLight(), g.msgText]);
    g.ents.snuffP = 0; p.burn['火把'] = 0; g.updateStats(1);
    ok('a blown-out torch does not burn down', (p.burn['火把'] || 0) === 0 && Math.abs(p.snuffT - 7) < 1e-9 && !g.hasLight(), [p.burn['火把'], p.snuffT]);
    g.ents.remove(gc); p.snuffT = 0.5; g.msgText = ''; g.updateStats(1);
    ok('after the eight seconds it lights again', p.snuffT === 0 && g.hasLight() && g.msgText.indexOf('又點著了') >= 0, [p.snuffT, g.msgText]);
    hold('木'); g.addItem('燈帽', 1); hold('燈帽'); g.wearItem(p.sel); hold('木'); const hat = p.worn['帽']; hat.fuel = 300; p.san = 100;   // 手裡要空著光，燈帽才燒
    const gd = g.ents.add('魄', X + 1, Y + 1, { moveT: 99 }); g.updateStats(1);
    ok('a 魄 within two tiles makes the hat candle burn three times as fast', !!hat && Math.abs(hat.fuel - 297) < 1e-9, hat && hat.fuel);
    g.ents.remove(gd); g.updateStats(1);
    ok('without it the candle burns at the usual rate', Math.abs(hat.fuel - 296) < 1e-9, hat.fuel);
    g.takeOff('帽'); g.removeItem('燈帽', 9);
    hold('火把'); g.ents.dashT = 0; const ge = g.ents.add('魄', X + 8, Y, { moveT: 99 }); tick();
    ok('every eight to fourteen seconds the nearest hovering 魄 dashes in at the light', ge.dash > 2 && cheb(ge) === 7 && g.ents.dashT >= 8 && g.ents.dashT <= 14, [ge.dash, cheb(ge), g.ents.dashT]);
    for (let i = 0; i < 8; i++) { ge.moveT = 0; tick(); }
    ok('the dash runs right up to you', cheb(ge) <= 1, cheb(ge));
    ge.dash = 0; ge.moveT = 0; tick();
    ok('when the dash is over it backs off again', cheb(ge) === 2, cheb(ge));
    g.ents.remove(ge); g.ents.dashT = 1e9;
    w.time = DAY * 12 + DAY * 0.98; const cap13 = g.ghostCap(); w.time = DAY * 32 + DAY * 0.98; const cap33 = g.ghostCap();
    g.diff = XIEYI.DIFF.hard; w.time = DAY * 39 + DAY * 0.98; const capH = g.ghostCap(); g.diff = XIEYI.DIFF.normal;
    ok('the deeper the nights the more 魄: two on night 13, up to eight (ten on hard)', cap13 === 2 && cap33 === 8 && capH === 10, [cap13, cap33, capH]);
    const spAt = (n) => { w.time = DAY * (n - 1) + DAY * 0.98; return g.ghostSpeed(); };
    ok('from night twenty they get a tenth faster every four nights, up to double', spAt(19) === 1 && Math.abs(spAt(20) - 1.1) < 1e-9 && Math.abs(spAt(23) - 1.1) < 1e-9 && Math.abs(spAt(24) - 1.2) < 1e-9 && spAt(200) === 2, [spAt(19), spAt(20), spAt(24), spAt(200)]);
    w.time = DAY * 23 + DAY * 0.98; hold('木'); const gf = g.ents.add('魄', X + 5, Y, { moveT: 0 }); tick();
    ok('on night twenty-four a chasing 魄 steps every 0.375 s (0.45 ÷ 1.2)', Math.abs(gf.moveT - 0.375) < 1e-9 && cheb(gf) === 4, [gf.moveT, cheb(gf)]);
    g.ents.remove(gf);
    w.time = DAY * 12 + DAY * 0.98; const gg = g.ents.add('魄', X + 3, Y, { moveT: 99 }); p.san = 80; p.sta = 80; g.updateStats(1); const dropN = 80 - p.san;
    g.diff = XIEYI.DIFF.hard; p.san = 80; g.updateStats(1); const dropH = 80 - p.san; g.diff = XIEYI.DIFF.normal;
    ok('a 魄 within four tiles eats four 愜意 a second (five on hard)', dropN > 4 && dropN < 4.2 && dropH > 5 && dropH < 5.2, [dropN, dropH]);
    const lk = w.raw(X - 2, Y); w.set(X - 2, Y, '燈'); p.san = 80; g.updateStats(1);
    ok('a lamp within three tiles of you counts as light: no drain', 80 - p.san < 0.1, 80 - p.san);
    w.set(X - 2, Y, lk); g.ents.remove(gg);
    const ring = []; for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) { const x = X + dx, y = Y + dy; ring.push([x, y, w.raw(x, y)]); w.set(x, y, Math.max(Math.abs(dx), Math.abs(dy)) === 2 ? '磚' : '草'); }
    const gh2 = g.ents.add('魄', X + 6, Y, { moveT: 99 }); p.san = 80; g.updateStats(1); const dIn = 80 - p.san;
    ok('indoors without a lamp, a 魄 circling within eight tiles makes 愜意 seep away (v0.9.100: 0.5 × 3/4 × 1.15 a second, about 0.43)', g.indoors() && dIn > 0.5 * g.sanFastK() && dIn < 0.5 * g.sanFastK() + 0.1 && toasts().indexOf('屋外有魄') >= 0, dIn);
    w.set(X + 1, Y + 1, '燈'); p.san = 80; g.updateStats(1);
    ok('a lamp in the room stops it', 80 - p.san < 0.1, 80 - p.san);
    w.set(X - 1, Y, '床'); const dBefore = g.day(); g.msgText = ''; g.sleep(); await sleep(30);
    ok('with a lamp within three tiles of the bed you can sleep even with a 魄 outside', g.day() === dBefore + 1, [g.day(), g.msgText]);
    for (const [x, y, c] of ring) w.set(x, y, c); g.ents.remove(gh2);
    g.removeItem('火把', 9); p.snuffT = 0; w.time = tKeep; calm();
  }
  // 煤與鐵：山裡有礦；礦二煤一入旺灶煉鐵；煤是好柴
  let coal = 0, iron = 0; for (let x = -60; x <= 60; x++) for (let y = -60; y <= 60; y++) { const b = w.base(x, y); if (b === '煤') coal++; else if (b === '鐵') iron++; }
  ok('coal seams and iron veins spawn in the mountains', coal >= 5 && iron >= 3, [coal, iron]);
  g.addItem('石鎬', 1); face(0, 1); w.set(T().x, T().y, '鐵'); hold('石鎬'); g.action = null; g.pressGather(); await until(() => !g.action, 12000);
  ok('mining an iron vein with a pickaxe gives 鐵礦×2 and leaves 石', g.count('鐵礦') === 2 && w.get(T().x, T().y) === '石', bag());
  w.set(T().x, T().y, '灶'); w.addFuel(T().x, T().y, 100); g.pressPlace(); g.stoveCook('鐵礦');
  ok('ore without coal does not smelt', !hidden('stove') && g.count('鐵') === 0 && g.count('鐵礦') === 2);
  g.addItem('煤', 2); g.buildStove();
  ok('the panel lists 鐵礦 with its extra coal and the 煉 verb', (document.querySelector('#stove-cook button[data-cook="鐵礦"]') || {}).textContent.indexOf('煉') >= 0 && !document.querySelector('#stove-cook button[data-cook="鐵礦"]').disabled);
  g.stoveCook('鐵礦');
  ok('two ore and one coal on a lit stove smelt one 鐵', g.count('鐵') === 1 && g.count('鐵礦') === 0 && g.count('煤') === 1, bag());
  const f0 = w.stoveFuel(T().x, T().y); g.stoveFuel('煤');
  ok('coal is strong fuel (+150)', Math.abs(w.stoveFuel(T().x, T().y) - f0 - 150) < 1 && g.count('煤') === 0, w.stoveFuel(T().x, T().y) - f0);
  g.closeStove();
  w.set(T().x, T().y, '土'); hold('石劍'); p.hurtT = 0;
  // 鋼具與鎢鋼具：鐵二木一煤一鍛鋼具（140%）；鐵礦脈 1/18 真隨機出鎢礦（v0.6.3）；八煤成精煤；鎢礦一鐵礦二精煤一煉鎢鋼；鎢鋼具 150%／耐久 200%
  trim(['木', '石', '石子', '草', '土', '磚', '孤帆', '方舟']); g.addItem('鐵', 2); g.addItem('木', 1); g.addItem('煤', 1); p.sta = 100; g.craft('forge', '鋼劍');
  ok('a steel sword: 56 damage and 56 durability (140% of stone)', !!tool('鋼劍') && tool('鋼劍').dur === 56 && G.ITEMS['鋼劍'].dmg === 56 && g.count('鐵') === 0, bag());
  { const sw = tool('鋼劍'); hold('鋼劍'); const peb0 = g.count('石子'), sc = []; g.addItem('鐵', 30);
    for (let i = 0; i < 5; i++) { const c0 = g.count('鐵'); sw.dur = 3; p.sta = 50; g.craft('regrind'); sc.push(c0 - g.count('鐵')); }
    ok('v0.6.3: a steel tool is mended with 鐵 1, 2, 4, 8, 8 — no pebbles', sc.join(',') === '1,2,4,8,8' && sw.dur === 56 && g.count('石子') === peb0, sc);
    g.removeItem('鐵', 99); }
  ok('v0.6.3: iron veins hide tungsten, by true randomness (v0.8.29: one time in twenty-five, was eighteen)', Math.abs(G.DB['鐵'].bonus['鎢礦'] - 1 / 25) < 1e-9 && G.DB['鐵'].trueBonus === true);
  const rndT = U.trueRand; U.trueRand = () => 0.9; face(0, 1); w.set(T().x, T().y, '鐵'); hold('石鎬'); g.action = null; g.pressGather(); await until(() => !g.action, 12000);
  const noLuck = g.count('鎢礦') === 0;
  U.trueRand = () => 0.03; w.set(T().x, T().y, '鐵'); g.action = null; g.pressGather(); await until(() => !g.action, 12000); U.trueRand = rndT;
  ok('a lucky swing (true random under 1/25) on an iron vein yields 鎢礦; an unlucky one does not', noLuck && g.count('鎢礦') === 1 && g.count('鐵礦') >= 4, bag());
  g.addItem('煤', 8); p.sta = 100; g.craft('coke');
  ok('eight coal make one refined coal', g.count('精煤') === 1 && g.count('煤') === 0);
  w.set(T().x, T().y, '灶'); w.addFuel(T().x, T().y, 100); g.removeItem('鎢礦', 9); g.removeItem('鐵礦', 9); g.addItem('鎢礦', 1); g.addItem('鐵礦', 2); g.pressPlace(); g.stoveCook('鎢礦'); g.closeStove();
  ok('tungsten ore + two iron ore + refined coal smelt one 鎢鋼', g.count('鎢鋼') === 1 && g.count('鎢礦') === 0 && g.count('鐵礦') === 0 && g.count('精煤') === 0, bag());
  g.addItem('鎢鋼', 1); g.addItem('木', 1); g.addItem('精煤', 1); p.sta = 100; p.food = 80; g.craft('forgew', '鎢鋼劍');
  ok('a tungsten-steel sword: 84 damage, 112 durability', !!tool('鎢鋼劍') && tool('鎢鋼劍').dur === 112 && G.ITEMS['鎢鋼劍'].dmg === 84, bag());
  tool('鎢鋼劍').dur = 5; hold('鎢鋼劍'); g.removeItem('鐵', 99); g.removeItem('鎢鋼', 99); g.addItem('鐵', 1); p.sta = 50; p.food = 50; g.craft('regrind');
  ok('regrinding tungsten steel costs 8 stamina and 10 food (and the first time 鐵 1)', tool('鎢鋼劍').dur === 112 && p.sta === 42 && Math.round(p.food) === 40 && g.count('鐵') === 0, [p.sta, p.food]);
  { const ws = tool('鎢鋼劍'), wc = []; g.addItem('鐵', 30); g.addItem('鎢鋼', 9);
    for (let i = 0; i < 4; i++) { const i0 = g.count('鐵'), t0 = g.count('鎢鋼'); ws.dur = 3; p.sta = 50; p.food = 50; g.craft('regrind'); wc.push((i0 - g.count('鐵')) + '+' + (t0 - g.count('鎢鋼'))); }
    ok('v0.6.3: a tungsten tool then costs 鐵 2; 鐵 3 + 鎢鋼 1; 鐵 6 + 鎢鋼 2; and 鐵 6 + 鎢鋼 2 from then on', wc.join(',') === '2+0,3+1,6+2,6+2' && ws.dur === 112, wc);
    g.removeItem('鐵', 99); g.removeItem('鎢鋼', 99); }
  w.set(T().x, T().y, '土');   // 面向灶按 F 是開灶，穿衣甲要先轉開
  g.addItem('鎢鋼甲', 1); hold('鎢鋼甲'); g.pressPlace(); const wv = p.worn['甲'];
  ok('tungsten armour: 22% (160% of iron, rounded) and 360 days', !!wv && Math.abs(G.ITEMS['鎢鋼甲'].red - 0.22) < 1e-9 && Math.round(wv.dur / DAY) === 360, wv && wv.dur / DAY);
  wv.wm = 3; wv.dur = 1000; g.addItem('鐵', 1); p.sta = 50; p.food = 50; g.repairWorn('甲');
  ok('repairing tungsten armour costs 12 stamina and 15 food; the first time 鐵 1', Math.round(wv.dur / DAY) === 360 && wv.wm === 1.5 && g.count('鐵') === 0 && p.sta === 38 && Math.round(p.food) === 35, [p.sta, p.food]);
  { const ac = []; g.addItem('鐵', 30); g.addItem('鎢鋼', 9);
    for (let i = 0; i < 4; i++) { const i0 = g.count('鐵'), t0 = g.count('鎢鋼'); wv.dur = 1000; p.sta = 50; p.food = 50; g.repairWorn('甲'); ac.push((i0 - g.count('鐵')) + '+' + (t0 - g.count('鎢鋼'))); }
    ok('v0.6.3: tungsten armour then costs 鐵 2; 鐵 3 + 鎢鋼 1; 鐵 6 + 鎢鋼 2; and so on', ac.join(',') === '2+0,3+1,6+2,6+2' && wv.rg === 5, ac);
    g.removeItem('鐵', 99); g.removeItem('鎢鋼', 99); }
  g.takeOff('甲'); g.removeItem('鎢鋼甲', 9); p.tools = p.tools.filter(s => s.n !== '鋼劍' && s.n !== '鎢鋼劍'); p.tool = -1; hold('石劍'); p.food = 80;
  w.set(T().x, T().y, '土');
  p.cour = g.levelAt(33) + 5; p.decayAt = 0; await sleep(150);
  ok('above level 31 a three-day decay timer starts', g.level() === 33 && p.decayAt > w.time && !hidden('courdecay'), [g.level(), p.decayAt - w.time]);
  w.time = p.decayAt + 0.5; await sleep(150);
  ok('three days later courage drops one level', g.level() === 32 && toasts().indexOf('膽氣衰減') >= 0, g.level());
  w.time = p.decayAt + 0.5; await sleep(150); await until(() => p.decayAt === 0 && hidden('courdecay'), 2000);   // v0.9.40：掉到卅一重後下一幀才清 decayAt、再下一幀才藏提示，機器慢時 150 毫秒不夠
  ok('but never below level 31', g.level() === 31 && p.decayAt === 0 && hidden('courdecay'), [g.level(), p.decayAt, hidden('courdecay')]);
  p.cour = 0; p.decayAt = 0;
  document.getElementById('btn-pause').click(); const tp = w.time; await sleep(150);
  ok('pause button stops the world', g.paused && !hidden('pause') && w.time === tp);
  await press('Escape', 20); await sleep(60);
  ok('Esc resumes', !g.paused && hidden('pause'));
  document.getElementById('btn-map').click(); await sleep(60); const mo = !hidden('map'); document.getElementById('map-close').click(); await sleep(30);
  ok('map button opens the big map', mo && hidden('map'));
  const tl0 = p.tool; await press('KeyP', 20); await sleep(30);
  ok('P cycles the tool in hand', p.tools.length > 0 && p.tool !== tl0, [tl0, p.tool]); hold('石劍');
  ok('vital bars keep the same margin top and bottom', document.getElementById('hpfill').style.getPropertyValue('--p') !== '' && getComputedStyle(document.getElementById('hpfill')).height !== '');
  // 力：取一次 −1，打一下 −1，力盡掉血
  p.cour = 0; p.sta = 50; hold('木'); face(0, 1); w.set(T().x, T().y, '草'); g.action = null; g.pressGather(); await until(() => !g.action, 4000);
  ok('gathering costs one stamina', p.sta < 49.9 && p.sta > 48, p.sta);
  p.sta = 90; p.food = 90; p.san = 90; p.warm = 90; p.hp = 50; p.hurtT = 0; p.cour = 0; await until(() => p.hp > 50.3, 3000);
  ok('hp regenerates when food, warmth, sanity and stamina are at 75 or more', p.hp > 50.3, p.hp);
  // 瓶與酒
  calm();   // 真時間裡夜裡的魄會把人吸到神志不清，手腳不聽使喚就取不了水
  g.addItem('沙', 3); face(0, 1); w.set(T().x, T().y, '灶'); w.addFuel(T().x, T().y, 300); g.pressPlace(); const stoveUp = !!g.stoveAt, tStove = w.time; await sleep(300); const frozen = w.time === tStove;
  document.querySelector('#stove-cook button[data-cook="沙"]').click(); g.closeStove(); await sleep(150); const goes = w.time > tStove;
  ok('three sand on a lit stove make two bottles (clicked in the stove panel; v0.8.30: the game stands still while the panel is open, and goes on when it closes)', stoveUp && frozen && goes && g.count('玻璃瓶') === 2 && g.count('沙') === 0, [stoveUp, frozen, goes, bag()]);
  face(1, 0); w.set(T().x, T().y, '水'); g.ents.list = g.ents.list.filter(e => !(e.x === T().x && e.y === T().y)); hold('玻璃瓶'); g.pressGather();   // 隨機刷出來的生靈若剛好站在面前，先挪開
  ok('empty bottle takes seawater', g.count('海水瓶') === 1 && g.count('玻璃瓶') === 1, [g.count('海水瓶'), g.count('玻璃瓶'), g.msgText, !!g.action, g.canAct(), (g.ents.at(T().x, T().y) || {}).type, w.get(T().x, T().y), g.held() && g.held().n]);
  face(0, 1); g.pressPlace(); g.stoveCook('海水瓶'); g.closeStove();
  ok('seawater distils on the stove', g.count('淡水瓶') === 1 && g.count('海水瓶') === 0);
  hold('玻璃瓶'); const quan = w.places.find(x => x.id === 'quan'); goNextTo(quan.x, quan.y); g.pressGather();
  ok('empty bottle at the spring takes fresh water', g.count('淡水瓶') === 2 && g.count('玻璃瓶') === 0);
  g.addItem('醉果', 2); p.sta = 50; g.craft('wine');
  ok('two drunk fruit and fresh water make wine', g.count('果酒') === 1 && g.count('醉果') === 0 && g.count('淡水瓶') === 1);
  p.food = 50; p.san = 50; hold('果酒'); g.useItem();
  ok('wine +12 food +20 sanity and returns the bottle', Math.round(p.food) === 62 && Math.round(p.san) === 70 && g.count('玻璃瓶') === 1, [p.food, p.san]);
  // 醉果：昏迷六十息、五倍速、周圍照常；醒來飽 +2 愜意 +1 力 −5
  g.addItem('醉果', 1); hold('醉果'); p.food = 50; p.san = 50; p.sta = 50; const t0k = w.time; g.useItem();
  ok('drunk fruit knocks you out', p.knock === 60 && !hidden('knock'));
  await sleep(1000);
  ok('knockout runs the world at the same pace as the countdown', p.knock < 59 && Math.abs((60 - p.knock) - (w.time - t0k)) < 0.3, [p.knock, w.time - t0k]);
  p.food = 50; p.san = 50; p.sta = 50; g.sanAcc = 0; p.knock = 0.1; await until(() => p.knock <= 0, 3000);   // 醒來前重設，免得快慢不同的畫格數影響判定（v0.9.68：每分鐘「鹿呦雀鳴海浪」的計時也歸零，免得剛好在這半息裡 +1）
  ok('waking gives +2 food +1 sanity −5 stamina', hidden('knock') && p.food > 51.7 && p.food <= 52.01 && p.san > 50.8 && p.san <= 51.01 && p.sta > 44.8 && p.sta < 45.6, [p.food, p.san, p.sta]);
  // 櫃
  face(0, -1); w.set(T().x, T().y, '土'); g.ents.list = g.ents.list.filter(e => U.cheb(e.x, e.y, T().x, T().y) > 1); g.addItem('櫃', 1); hold('櫃'); g.pressPlace();   // 先清掉面前那格旁邊的生靈：醉倒那一段世界照走，偶爾有獸晃到面前，放不下櫃（v0.9.35 起獸不站上人那格，晃到面前的機會略多）
  ok('placed a chest', w.get(T().x, T().y) === '櫃' && w.chests.has(T().x + ',' + T().y), [w.get(T().x, T().y), (g.ents.at(T().x, T().y) || {}).type, g.msgText, p.dead, p.knock, g.held() && g.held().n]);
  g.pressGather(); ok('chest opens', !hidden('chest') && g.chestAt);
  const nBag = p.bag.length; g.moveStack('bag', 0);
  ok('moving a stack into the chest', p.bag.length === nBag - 1 && w.chests.get(g.chestAt).length === 1);
  g.moveStack('chest', 0); ok('and back', p.bag.length === nBag && w.chests.get(g.chestAt).length === 0);
  g.removeItem('果', 99); g.addItem('果', 2, { d: g.day() - 7 }); g.moveStack('bag', p.bag.findIndex(s => s.n === '果')); const inChest = w.chests.get(g.chestAt)[0]; g.moveStack('chest', 0);
  ok('fruit keeps each piece\'s age through a chest', inChest.n === '果' && g.count('果') === 2 && p.bag.find(s => s.n === '果').ds.every(d => d === g.day() - 7), JSON.stringify(p.bag.find(s => s.n === '果')));
  g.removeItem('果', 99);
  g.addItem('石', 1); g.moveStack('bag', p.bag.findIndex(x => x.n === '石')); const ck2 = g.chestAt, inside2 = w.chests.get(ck2).length; document.getElementById('chest-take').click(); takeYes();
  const boxItem = p.bag.find(x => x.n === '櫃' && x.store);
  ok('a chest with things inside can be taken down and keeps them', hidden('chest') && !w.chests.has(ck2) && inside2 === 1 && !!boxItem && boxItem.store.length === 1 && boxItem.store[0].n === '石' && w.get(...ck2.split(',').map(Number)) === '白', boxItem && boxItem.store);
  g.addItem('櫃', 1); ok('a plain chest does not stack onto one that holds things', p.bag.filter(x => x.n === '櫃').length === 2 && boxItem.c === 1);
  p.sel = p.bag.indexOf(boxItem); face(0, -1); w.set(T().x, T().y, '土'); g.pressPlace();
  ok('placing it again puts the things back inside', w.get(T().x, T().y) === '櫃' && (w.chests.get(T().x + ',' + T().y) || []).length === 1 && w.chests.get(T().x + ',' + T().y)[0].n === '石' && !p.bag.includes(boxItem) && g.count('櫃') === 1);
  g.pressGather(); g.moveStack('chest', 0); document.getElementById('chest-take').click(); takeYes(); g.removeItem('石', 99);
  ok('an empty chest comes back as a plain chest', g.count('櫃') === 2 && !p.bag.some(x => x.n === '櫃' && x.store));
  // 船：放在淺水，上船，渡深水，到海邊渡海（先離開泉邊，免得面前是地標）
  p.x = p.rx = g.spawn.x; p.y = p.ry = g.spawn.y; g.closeRead();
  face(1, 0); for (let dy = -1; dy <= 2; dy++) for (let dx = 0; dx <= 2; dx++) w.set(T().x + dx, T().y + dy, '水');
  g.ents.list = g.ents.list.filter(e => e.tame || !g.ents.cellsOf(e).some(([x, y]) => U.cheb(x, y, T().x + 1, T().y) <= 3));   // 先清掉要放船那一片的生靈（偶爾有隻蛛站在那裡）
  { const td = g.ents.add('蟾', T().x, T().y); hold('孤帆'); g.msgText = ''; g.pressPlace(); const refused = !w.shipAt(T().x, T().y) && /先把牠趕開/.test(g.msgText); g.ents.remove(td);
    ok('v0.9.8: a boat is not launched on top of a creature standing in the shallows (a toad here); a fish under it would not matter', refused, [w.get(T().x, T().y), g.msgText]); }
  hold('孤帆'); g.pressPlace();
  ok('a 孤帆 placed facing east is one by two lying east–west, starting at the tile in front (v0.8.21)', w.get(T().x, T().y) === '舟' && w.get(T().x + 1, T().y) === '舟' && w.get(T().x + 1, T().y + 1) !== '舟' && w.shipAt(T().x, T().y).cells.length === 2 && w.shipAt(T().x + 1, T().y) === w.shipAt(T().x, T().y) && w.shipAt(T().x, T().y).kind === '孤帆' && w.shipAt(T().x, T().y).dir === 'h');
  p.cour = g.levelAt(31); const bdg = [g.paused, !!g.naming, g.stoveAt, g.purseAt, !!g.talking, w.get(T().x, T().y), g.canAct(), !!g.action, (g.ents.at(T().x, T().y) || {}).type]; g.pressGather(); await sleep(300); bdg.push(g.msgText, p.sailing);
  ok('boarded the ship: both tiles are water again and you stand on the tile you faced', p.sailing && w.get(p.x, p.y) === '水' && w.get(p.x + 1, p.y) === '水' && w.ships.size === 0 && p.ship && p.ship.kind === '孤帆' && g.onDeck(p.x, p.y) && g.onDeck(p.x + 1, p.y) && !g.onDeck(p.x + 1, p.y + 1) && g.shipCells().length === 2, bdg);
  { const bx = p.ship.x0 + 2, deep = w.get(bx, p.y); w.set(bx, p.y, '淼'); p.moveT = 0; const ok1 = g.shipStep(1, 0); p.moveT = 0;
    ok('sailing passes deep water (the ship moves one tile with you aboard)', ok1 && g.onDeck(bx, p.y)); g.shipStep(-1, 0); p.moveT = 0; w.set(bx, p.y, deep); }
  g.jumpTo(0, G.SEA_EDGE + 1); await sleep(200);
  ok('v0.7: the old sea edge (113) is open water now, not the end of the paper', !p.crossed && hidden('voyage'), [p.crossed]);
  g.jumpTo(0, G.WORLD_R); await sleep(200);
  ok('reaching the edge of the paper (2500×2500; v0.9.5: 1600×1600) triggers the voyage ending', p.crossed && !hidden('voyage'));
  document.getElementById('voyage-back').click(); await sleep(50);
  ok('can turn back', g.paused === false && hidden('voyage'));
  let coastY = G.SEA_EDGE; while (coastY > 0 && G.DB[w.base(0, coastY)].kind === 'water') coastY--;   // 沿 +y 找到海岸，在岸外八格死
  const seaY = coastY + 8;
  p.x = p.rx = 0; p.y = p.ry = seaY; p.sailing = true; p.ship = { kind: '孤帆', hp: 120, skulls: [], repairs: 0 }; p.crossed = false; g.addItem('木', 1); p.hp = 0; await until(() => p.dead, 3000);
  const landBag = [...w.bags.keys()].some(k => { const [x, y] = k.split(',').map(Number), was = (w.purses.get(k) || {}).was; return w.get(x, y) === '包' && w.purses.has(k) && U.dist(x, y, 0, 0) < 40 && !!was && G.DB[was].walk > 0 && G.DB[was].kind !== 'water'; });   // v0.8.27：荷包一律落在原點附近；看荷包蓋掉的那一格（原點四周底稿是林與鐵，荷包常落在砍掉、燒掉的地方，不能看底稿）
  const shipLeft = [...w.diff.entries()].some(([k, v]) => v === '舟' && (() => { const [x, y] = k.split(',').map(Number); return U.dist(x, y, 0, seaY) < 30 && w.base(x, y) === '水'; })());
  ok('dying at sea: the 荷包 goes to land near the origin (v0.8.27) and the ship is left on shallow water', p.dead && landBag && shipLeft, [p.dead, landBag, shipLeft, [...w.purses.keys()].map(k => k + ':' + w.get(...k.split(',').map(Number)) + ':' + w.base(...k.split(',').map(Number)))]);
  await press('Enter', 20); await until(() => !p.dead, 2000); await sleep(80);
  ok('respawn after a sea death is back on land', !p.dead && !p.sailing && w.info(p.x, p.y).walk > 0, [p.dead, p.sailing, p.x, p.y, w.get(p.x, p.y), JSON.stringify(p.home), JSON.stringify(g.spawn)]);
  // 漲潮困在灘上可以涉水走到別的灘
  let beach = null; for (let r = G.ISLAND_R; r <= Math.round(G.ISLAND_R * 1.25) && !beach; r++) for (let a = 0; a < 360 && !beach; a += 2) { const x = Math.round(Math.cos(a * Math.PI / 180) * r), y = Math.round(Math.sin(a * Math.PI / 180) * r); if (w.raw(x, y) === '灘' && w.raw(x + 1, y) === '灘') beach = [x, y]; }
  if (beach) { p.x = p.rx = beach[0]; p.y = p.ry = beach[1]; setDay(0.83); ok('caught by the tide on the causeway you can wade to the next shoal', w.get(beach[0], beach[1]) === '水' && g.pass(beach[0] + 1, beach[1]), beach); p.x = p.rx = g.spawn.x; p.y = p.ry = g.spawn.y; }
  else ok('caught by the tide on the causeway you can wade to the next shoal (no causeway found to test)', true);
  if (beach) {   // 漲潮時灘看起來是水，但船與魚梁不能停在灘上，否則退潮會堵住去燈塔的路；棧可以（v0.8.22 橋併進棧）
    setDay(0.83); p.x = p.rx = beach[0] - 1; p.y = p.ry = beach[1]; face(1, 0); g.addItem('漁', 1); hold('漁'); g.pressPlace();
    const parked = g.parkShip(beach[0], beach[1], true, 60); const pk = parked ? w.base(parked[0], parked[1]) : null; if (parked) w.set(parked[0], parked[1], w.base(parked[0], parked[1]));
    ok('no ship parks and no weir gets built on the causeway at high tide', w.raw(beach[0], beach[1]) === '灘' && g.count('漁') === 1 && parked && pk === '水', [w.raw(beach[0], beach[1]), g.count('漁'), JSON.stringify(parked), pk]);
    g.removeItem('漁', 9);
    g.addItem('棧', 1); hold('棧'); g.pressPlace();
    const bridged = w.get(beach[0], beach[1]) === '棧'; setDay(0.48); const lowWalk = w.walkable(beach[0], beach[1]); setDay(0.83);
    g.action = null; g.pressGather(); takeYes(); await until(() => !g.action, 4000);
    ok('a 棧 may be laid on the causeway (v0.8.22: 橋 and 棧 are one), walkable at both tides, and taking it back leaves the causeway', bridged && lowWalk && w.raw(beach[0], beach[1]) === '灘' && g.count('棧') === 1, [bridged, lowWalk, w.raw(beach[0], beach[1]), g.count('棧'), g.msgText]);
    g.removeItem('棧', 9); p.x = p.rx = g.spawn.x; p.y = p.ry = g.spawn.y;
  }
  p.x = p.rx = g.spawn.x; p.y = p.ry = g.spawn.y; p.sailing = false; p.crossed = false;
  // 草木長回來（計時器）
  face(0, 1); w.set(T().x, T().y, '草'); hold('木'); g.action = null; g.pressGather(); await until(() => !g.action, 4000);
  const tk = T().x + ',' + T().y;
  ok('cut grass is scheduled to regrow in 30 s', w.get(T().x, T().y) === '白' && w.timers.has(tk) && Math.round(w.timers.get(tk).at - w.time) === 30, [w.timers.get(tk), w.get(T().x, T().y), g.msgText, (g.ents.at(T().x, T().y) || {}).type, !!g.action, g.canAct(), p.sailing, p.swimming, g.heldTool && g.heldTool(), g.held() && g.held().n]);
  w.time += 31; w.step(p.x, p.y);
  ok('and it does regrow', w.get(T().x, T().y) === '草');

  // ============ 海：獸首骨、船的命、蜃、落水、燭龍焚溟 ============
  {
    p.x = p.rx = g.spawn.x; p.y = p.ry = g.spawn.y; p.sailing = false; p.swimming = false; p.ship = null;
    trim(['木', '石', '石子', '草', '土', '磚']); for (const t of [...p.tools]) if (t.n !== '石劍') p.tools.splice(p.tools.indexOf(t), 1); p.tool = -1;
    const skull0 = g.skullP; g.skullP = 1; let n0 = g.count('虎首骨'); g.kill(g.ents.add('虎', p.x + 4, p.y, {}));
    const tk = g.count('虎首骨') - n0;
    ok('a slain tiger can leave one or two tiger skulls', tk >= 1 && tk <= 2, tk);
    g.kill(g.ents.add('狼', p.x + 4, p.y, {})); ok('so can a wolf (wolf skulls)', g.count('狼首骨') >= 1);
    g.skullP = 0; g.kill(g.ents.add('豹', p.x + 4, p.y, {})); ok('and no skull when the odds say no', g.count('豹首骨') === 0);
    ok('by default a tiger, leopard or wolf drops a skull 16% of the time', skull0 === 0.16, skull0); g.skullP = skull0; g.removeItem('肉', 99);
    const X = p.x, Y = p.y;
    for (let dx = -3; dx <= 5; dx++) for (let dy = -2; dy <= 2; dy++) w.set(X + dx, Y + dy, dx >= 1 ? '水' : '草');
    const ships0 = w.ships.size;   // 海上死亡的那場已經停了一艘
    w.set(X + 2, Y + 1, '草'); g.addItem('方舟', 1); hold('方舟'); face(1, 0); g.pressPlace();
    ok('a 方舟 needs the 3×3 in front to be water: one grass tile in it and it will not go down', w.ships.size === ships0 && g.count('方舟') === 1 && /三乘三/.test(g.msgText), g.msgText);
    w.set(X + 2, Y + 1, '水'); g.pressPlace();
    const rec = w.shipAt(X + 2, Y + 1);
    ok('with room it takes six 舟 tiles — two by three, facing east it lies east–west (v0.8.21) — and has 420 hp and five skull slots', w.ships.size === ships0 + 1 && rec && rec.kind === '方舟' && rec.hp === 420 && rec.cells.length === 6 && w.get(X + 1, Y) === '舟' && w.get(X + 3, Y + 1) === '舟' && w.get(X + 1, Y - 1) !== '舟' && w.get(X + 4, Y) !== '舟' && G.SHIPS['方舟'].slots === 5, JSON.stringify(rec && rec.cells));
    hold('虎首骨'); g.pressPlace();
    ok('a tiger skull on the bow wards the ship for three days', rec.skulls.length === 1 && rec.skulls[0][0] === '虎首骨' && g.wardDaysOf(rec) === 3);
    hold('狼首骨'); g.pressPlace();
    ok('a second skull wards on its own clock: two skulls, the ship stays warded until the tiger skull weathers (3 days)', rec.skulls.length === 2 && g.wardDaysOf(rec) === 3 && Math.round((rec.skulls[1][1] - w.time) / DAY) === 1);
    g.removeItem('狼首骨', 99); g.addItem('狼首骨', 4);   // 殺狼時三成掉兩個，囊裡先歸成剛好四個
    hold('狼首骨'); g.pressPlace(); g.pressPlace(); g.pressPlace(); const n5 = rec.skulls.length; g.pressPlace();
    ok('a 方舟 holds five skulls, a sixth is refused', n5 === 5 && rec.skulls.length === 5 && g.count('狼首骨') === 1, [n5, rec.skulls.length, g.msgText]);
    g.removeItem('狼首骨', 9);
    g.removeItem('鐵', 99); rec.hp = 100; g.addItem('木板', 3); g.addItem('鐵', 2); hold('木板'); g.pressPlace();
    ok('v0.8.19: the first mend of a 方舟 (plank in hand, F on it) takes 3 planks and 2 iron and brings it to 85% (357)', rec.hp === 357 && rec.repairs === 1 && g.count('木板') === 0 && g.count('鐵') === 0, [rec.hp, g.msgText]);
    rec.hp = 100; g.addItem('木板', 6); hold('木板'); g.pressPlace(); const hp1 = rec.hp; g.addItem('鐵', 6); hold('木板'); g.pressPlace();
    ok('v0.8.19: the second takes 6 planks and 6 iron — without the iron it is refused', hp1 === 100 && rec.hp === 357 && rec.repairs === 2 && g.count('木板') === 0 && g.count('鐵') === 0, [hp1, rec.hp, g.msgText]);
    rec.hp = 175; p.cour = g.levelAt(8);
    g.pressGather(); await sleep(250);
    ok('below level 31 boarding first asks whether to put to sea, in the name of the fearless', !hidden('seaask') && g.paused && !p.sailing && document.querySelector('#seaask h2').textContent.indexOf('敬勇者之無畏') >= 0 && document.getElementById('seaask-text').textContent.indexOf('神兵') >= 0);
    await press('KeyN', 20); await sleep(50);
    ok('N turns back', hidden('seaask') && !g.paused && !p.sailing && w.ships.size === ships0 + 1);
    g.pressGather(); await sleep(100); await press('KeyY', 20); await sleep(250);
    ok('Y puts to sea: hull hp, skulls and repairs come along, the six tiles are water again', p.sailing && p.ship && p.ship.kind === '方舟' && p.ship.hp === 175 && p.ship.skulls.length === 5 && p.ship.repairs === 2 && g.shipWarded() && w.ships.size === ships0 && w.get(X + 2, Y + 1) === '水');
    p.cour = g.levelAt(31);
    p.moveT = 0; g.shipStep(1, 0); const arkStep = p.stepDur; p.moveT = 0; g.jumpTo(X + 1, Y);
    ok('a 方舟 sails at 60% of a 孤帆\'s speed (v0.9.6: both 2.5× as fast with no 蜃 about)', Math.abs(arkStep - 0.14 / 0.6 / 2.5) < 1e-6, arkStep);
    w.time += 1.1 * DAY; g.update(0.01);
    ok('after a day the four wolf skulls weather away with a message and the tiger skull still wards the ship', p.ship.skulls.length === 1 && p.ship.skulls[0][0] === '虎首骨' && g.msgText.indexOf('風化') >= 0 && g.shipWarded(), [p.ship.skulls.length, g.msgText]);
    w.time -= 1.1 * DAY;
    let m = g.ents.add('蜃', X + 4, Y, { moveT: 0, atk: 0, fogT: 999 }); await sleep(1500);
    ok('the 蜃 will not ram a ship with a skull on the bow', p.ship.hp === 175 && g.ents.list.includes(m), p.ship.hp);
    p.ship.skulls = []; m.x = m.rx = X + 3; m.y = m.ry = Y; m.moveT = 0; m.atk = 0;
    await until(() => p.ship && p.ship.hp < 175, 5000);
    ok('without a ward the 蜃 rams the hull for 25', p.ship && p.ship.hp === 150, p.ship && p.ship.hp);
    p.ship.hp = 10; m.x = m.rx = X + 2; m.y = m.ry = Y; m.moveT = 0; m.atk = 0;
    await until(() => p.swimming, 6000); g.ents.remove(m);
    ok('when the ship breaks you fall into the sea with sixty breaths to reach land', p.swimming && !p.sailing && !p.ship && p.swimT > 50 && p.swimT <= 60, [p.swimming, p.swimT]);
    p.swimming = false; const dm = g.dmgMult(), dr = g.ironDrain(); p.swimming = true;
    ok('swimming: weapons ×0.75, food, ease and stamina drain ×2', Math.abs(g.dmgMult() - dm * 0.75) < 1e-9 && Math.abs(g.ironDrain() - dr * 2) < 1e-9);
    const st0 = p.sta; g.updateStats(1);
    ok('swimming: stamina falls instead of recovering', p.sta < st0, [st0, p.sta]);
    g.ents.list = g.ents.list.filter(e => !(e.x === X && e.y === Y)); w.set(X, Y, '草'); p.moveT = 0; const stepped = g.tryStep(-1, 0);
    ok('reaching land ends the swim', stepped && !p.swimming && w.info(p.x, p.y).kind !== 'water', [stepped, p.x, p.y, w.get(p.x, p.y)]);
    const keep = JSON.parse(JSON.stringify({ bag: p.bag, tools: p.tools, cour: p.cour }));
    const hpDrown = [p.hp, p.food, p.warm, p.sta, p.poisonT, JSON.stringify(p.lastHit)]; p.x = p.rx = X + 2; p.y = p.ry = Y; p.swimming = true; p.swimT = 0.3; await until(() => p.dead, 4000);
    const dtx = document.getElementById('dead-text').textContent;
    ok('not reaching land in time drowns you', p.dead && dtx.indexOf('溺死') >= 0, [dtx.slice(0, 40), hpDrown]);
    await press('Enter', 20); await until(() => !p.dead, 3000);
    for (const [k] of [...w.bags]) { const [bx, by] = k.split(',').map(Number); w.set(bx, by, '白'); }
    p.bag = keep.bag; p.tools = keep.tools; p.tool = -1; p.cour = keep.cour; g.barSig = '';
    ok('after drowning you wake on land, no longer swimming', !p.swimming && !p.sailing && w.info(p.x, p.y).kind !== 'water');
    g.ents.seaP = 1; await sleep(1800); const onLand = g.ents.count('蜃');
    p.x = p.rx = 0; p.y = p.ry = G.SEA_EDGE - 8; p.sailing = true; p.ship = { hp: 200, ward: 0, skull: '' };
    await until(() => g.ents.count('蜃') > 0, 5000); const rose = g.ents.count('蜃');
    g.ents.seaP = 0; g.ents.list = g.ents.list.filter(e => e.type !== '蜃');
    ok('a 蜃 rises only when you are at sea', onLand === 0 && rose === 1, [onLand, rose, g.paused, p.sailing, p.dead, p.x, p.y, w.get(p.x, p.y), g.ents.spawnAcc, g.ents.seaP, [...document.querySelectorAll('.overlay:not(.hidden)')].map(o => o.id).join(',')]);
    const sf = w.spawnSeaFog(0, G.SEA_EDGE - 4, 0, G.SEA_EDGE - 12);
    ok('the 蜃 breathes fog onto open water only', sf && sf.sea && [...sf.cells].every(k => { const [x, y] = k.split(',').map(Number); return w.fogSea(x, y); }), sf && sf.cells.size);
    if (sf) w.removeFog(sf.id);
    p.sailing = false; p.ship = null; p.x = p.rx = X; p.y = p.ry = Y; await sleep(100);
    p.cour = g.levelAt(31); for (const [n, c] of [['鎢鋼', 4], ['精煤', 6], ['火把', 4], ['海水瓶', 3]]) g.addItem(n, c); p.sta = 100; g.craft('seagod');
    ok('燭龍焚溟 is made at level 31 with tungsten steel, refined coal, torches and sea water; 120 damage, 199 durability', !!tool('燭龍焚溟') && tool('燭龍焚溟').dur === 199 && G.ITEMS['燭龍焚溟'].dmg === 120 && g.count('海水瓶') === 0);
    hold('燭龍焚溟'); face(1, 0);
    const sm = g.ents.add('蜃', X + 2, Y, { moveT: 99, atk: 9, fogT: 999 }), tg = g.ents.add('虎', X - 2, Y, { moveT: 99, calm: 99 });
    p.atkT = 0; p.sta = 100; g.pressGather();
    const full = U.r4(g.godDmg('燭龍焚溟') * g.dmgMult()), half = U.r4(g.godDmg('燭龍焚溟') * g.dmgMult() * 0.5);
    ok('燭龍焚溟 burns the 蜃 for full damage and a tiger for half (v0.8.10: the 蜃 has 1100 on normal; god weapons +4%; v0.9.33: 36 physical + 84 magic — the 蜃 takes 0.88 of it (40% hide), the tiger 0.955 of the half)', Math.abs(sm.hp - (1100 - U.r4(full * 0.88))) < 1e-6 && Math.abs(tg.hp - (300 - U.r4(half * 0.955))) < 1e-6, [sm.hp, tg.hp, full, half]);
    p.sailing = true; p.ship = { kind: '孤帆', hp: 120, skulls: [], repairs: 0 }; p.atkT = 0; p.sta = 100; g.pressGather();
    ok('swung from the deck it scorches your own ship for a tenth', p.ship && Math.abs(p.ship.hp - (120 - U.r4(full * 0.1))) < 1e-6, p.ship && p.ship.hp);
    p.ship.hp = 5; p.atkT = 0; g.pressGather();
    ok('and can burn through your own hull', !p.sailing && p.swimming, [p.sailing, p.swimming]);
    p.swimming = false; p.swimT = 0;
    g.addItem('九閽鳴雷', 1); hold('九閽鳴雷'); p.atkT = 0; p.sta = 100; const s1 = sm.hp, t1 = tg.hp; g.pressGather();
    ok('九閽鳴雷 does only half to the 蜃 and full to the tiger (v0.9.33: 72 physical + 48 magic — the 蜃 0.76 of the half, the tiger 0.91)', Math.abs(s1 - sm.hp - U.r4(half * 0.76)) < 1e-6 && Math.abs(t1 - tg.hp - U.r4(full * 0.91)) < 1e-6, [s1 - sm.hp, t1 - tg.hp]);
    g.ents.remove(sm); g.ents.remove(tg);
    for (const n of ['燭龍焚溟', '九閽鳴雷']) { const i = p.tools.findIndex(s => s.n === n); if (i >= 0) p.tools.splice(i, 1); g.removeItem(n, 9); }
    p.tool = -1; p.cour = 0; p.decayAt = 0;
    g.save(); const sv2 = JSON.parse(localStorage.getItem('xieyi.live'));
    ok('ship records and swimming are saved', sv2.world.ships && 'ship' in sv2.player && sv2.player.swimming === false);
    // 沒解決的蜃：存檔裡有牠，讀檔後牠散了，膽氣減五重
    const mm = g.ents.add('蜃', X + 4, Y, { moveT: 99, fogT: 999 }); p.cour = g.levelAt(12) + 10; g.save(); const sv3 = JSON.parse(localStorage.getItem('xieyi.live')); g.ents.remove(mm);
    ok('an unresolved 蜃 is written into the save', sv3.ents.some(e => e.t === '蜃'));
    g.ents.list = g.ents.list.filter(e => e.type !== '龍' && !e.tame); g.load(sv3);
    ok('loading drops the 蜃 and five courage levels, keeping the progress within the level', g.ents.count('蜃') === 0 && g.level() === 7 && Math.abs(p.cour - (g.levelAt(7) + 10 / g.levelCost(12) * g.levelCost(7))) < 1e-4, [g.level(), p.cour]);
    { const dead3 = JSON.parse(JSON.stringify(sv3)); dead3.player.dead = true; dead3.player.deadText = '測試'; g.load(dead3); const c3 = p.cour; p.dead = false; p.deadText = '';
      ok('v0.9.14: a save made at death (not yet risen) with a 蜃 about does not lose the five levels on top — the death already costs', Math.abs(c3 - sv3.player.cour) < 1e-4 && g.ents.count('蜃') === 0, [c3, sv3.player.cour]); }
    ok('vital bars carry three scale marks and tools wear a durability ring', getComputedStyle(document.querySelector('.bar'), '::after').backgroundPosition.split(',').length === 3 && (() => { g.addItem('石刀', 1); g.barSig = ''; g.buildBag(); return !!document.querySelector('#toolbar .slot.ringed .ring'); })());
    p.cour = 0;
    p.x = p.rx = g.spawn.x; p.y = p.ry = g.spawn.y;
  }

  // ============ 霧障：每日兩擲；走進去問要不要用扇子；不用就五樣各掉一成，不致命 ============
  {
    for (const id of [...w.fogs.keys()]) w.removeFog(id);
    const near1 = (f) => [...f.cells].some(k => { const [x, y] = k.split(',').map(Number); return Math.abs(x - p.x) <= 1 && Math.abs(y - p.y) <= 1; });
    const connected = (f) => { const all = [...f.cells], seen = new Set([all[0]]), q = [all[0]]; while (q.length) { const [x, y] = q.shift().split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + dx) + ',' + (y + dy); if (f.cells.has(k) && !seen.has(k)) { seen.add(k); q.push(k); } } } return seen.size === f.cells.size; };
    w.fogP = 1; w.fogPlan = []; const d0 = Math.floor(w.time / DAY); w.fogDay = d0; w.time = (d0 + 1) * DAY + 1; w.step(p.x, p.y);
    const planned = w.fogPlan.length; w.time = (d0 + 2) * DAY - 0.001; w.step(p.x, p.y); w.fogP = 0;   // 到當日最後一刻：兩場都該起了
    const fs = [...w.fogs.values()];
    ok('a new day rolls twice for fog (odds forced to 1): two patches of 10–30 tiles (v0.6.4: about eighteen tiles of area) rising on land, none on the player', planned === 2 && fs.length === 2 && fs.every(f => f.cells.size >= 10 && f.cells.size <= 30 && f.shape.area >= 16 && f.shape.area <= 20 && !near1(f) && w.fogLand(Math.floor(f.x), Math.floor(f.y))), [planned, fs.map(f => f.cells.size), w.fogMiss, w.fogNoSeed, p.x, p.y, w.get(p.x, p.y)]);
    const shapes = new Set(); for (let i = 0; i < 10; i++) { const f = w.spawnFog(p.x, p.y); if (!f) continue; const cs = [...f.cells].map(k => k.split(',').map(Number)), mx = Math.min(...cs.map(c => c[0])), my = Math.min(...cs.map(c => c[1])); shapes.add(cs.map(([x, y]) => (x - mx) + ':' + (y - my)).sort().join(' ')); }
    ok('fog shapes vary', shapes.size >= 4, shapes.size);
    for (const id of [...w.fogs.keys()]) w.removeFog(id);
    // 自己擺一片霧在東邊兩格
    const X = p.x, Y = p.y; for (let dx = 1; dx <= 4; dx++) w.set(X + dx, Y, '草');
    const mk = () => w.addFog([(X + 1) + ',' + Y, (X + 2) + ',' + Y], w.time + DAY);
    const stand = (x) => { p.x = p.rx = x; p.y = p.ry = Y; };
    const snap = () => ({ hp: p.hp, food: p.food, warm: p.warm, sta: p.sta, san: p.san });
    const tolled = (a, b) => ['hp', 'food', 'warm', 'sta', 'san'].every(k => Math.abs(b[k] - (a[k] - U.r4(a[k] * 0.1))) < 1e-6);
    p.knock = 0; p.sailing = false; p.inFog = 0; g.removeItem('扇', 99); p.hp = 80; p.food = 50; p.warm = 60; p.sta = 40; p.san = 70;
    let f1 = mk(); stand(X + 1); await until(() => !hidden('fogask'), 3000);
    const noFanText = document.getElementById('fogask-text').textContent;
    ok('walking into fog pops the question and pauses the world; without a fan only "walk through" is offered', !hidden('fogask') && g.paused && noFanText.indexOf('沒有扇子') >= 0 && hidden('fogask-use'), noFanText);
    let s0 = snap(); document.getElementById('fogask-no').click(); const s1 = snap();
    ok('without a fan: hp, food, warmth, stamina and ease each lose a tenth (to four decimals)', tolled(s0, s1) && !g.paused && p.inFog === f1.id, [JSON.stringify(s0), JSON.stringify(s1)]);
    stand(X + 2); await sleep(200);
    ok('moving about inside the same fog does not ask again', hidden('fogask'));
    stand(X); await sleep(150); g.addItem('扇', 2); stand(X + 1); await until(() => !hidden('fogask'), 3000);
    ok('leaving and walking back in asks again, now offering the fan', !hidden('fogask') && !hidden('fogask-use') && document.getElementById('fogask-use').textContent.indexOf('2') >= 0);
    s0 = snap(); document.getElementById('fogask-use').click(); const s2 = snap();
    ok('using a fan blows the whole fog away, costs one fan and nothing else', g.count('扇') === 1 && !w.fogs.has(f1.id) && !w.fogAt(X + 2, Y) && ['hp', 'food', 'warm', 'sta', 'san'].every(k => s2[k] === s0[k]) && !g.paused);
    stand(X); await sleep(150); f1 = mk(); stand(X + 1); await until(() => !hidden('fogask'), 3000);
    s0 = snap(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyN', bubbles: true })); const s3 = snap(); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyN', bubbles: true }));
    ok('N refuses: the fan is kept and the toll is paid', hidden('fogask') && g.count('扇') === 1 && tolled(s0, s3) && w.fogs.has(f1.id), [JSON.stringify(s0), JSON.stringify(s3)]);
    w.removeFog(f1.id); stand(X); await sleep(150); p.hp = 1; f1 = mk(); stand(X + 1); await until(() => !hidden('fogask'), 3000); await press('KeyN', 20); await sleep(30);
    ok('the fog toll is never lethal', p.hp >= 1 && !p.dead, p.hp);
    w.removeFog(f1.id); stand(X); p.hp = 80; await sleep(100);
    const f2 = w.addFog([(X + 3) + ',' + Y, (X + 4) + ',' + Y], w.time + DAY); hold('扇'); g.useItem();
    ok('a fan in hand blows away fog within three tiles (V)', !w.fogs.has(f2.id) && g.count('扇') === 0);
    g.addItem('草', 4); g.addItem('木', 1); p.sta = 100; g.craft('fan');
    ok('a fan is four grass and one wood', g.count('扇') === 1);
    const f3 = w.addFog([(X + 3) + ',' + Y], w.time + DAY), f4 = w.addFog([(X + 4) + ',' + Y], w.time + 1);
    const w2 = new window.World(w.seed); w2.restore(w.serialize());
    ok('fogs are saved and restored', w2.fogs.size === w.fogs.size && !!w2.fogAt(X + 3, Y), w2.fogs.size);
    w.time += 2; w.step(p.x, p.y);
    ok('a fog left alone fades after its time', !w.fogs.has(f4.id) && w.fogs.has(f3.id));
    w.removeFog(f3.id); g.removeItem('扇', 9);
  }

  // ============ G. 地標、碑、問路、潮汐、存檔 ============
  calm();
  const by = (id) => w.places.find(x => x.id === id);
  const ta = by('ta'); goNextTo(ta.x, ta.y); g.pressGather(); await sleep(30); await press('KeyE', 20);
  ok('塔 reveals the island', w.places.every(x => x.seen) && p.places.ta === 2);
  const ch = by('chuan'); goNextTo(ch.x, ch.y); g.pressGather(); await sleep(30); await press('KeyE', 20);
  ok('船 gives a raft', g.count('竹筏') === 1);
  const mu = by('mu'); goNextTo(mu.x, mu.y); const b0 = g.count('磚'); g.pressGather(); await sleep(30); await press('KeyE', 20);
  ok('墓 gives bricks and pebbles', g.count('磚') === b0 + 6 && g.count('石子') >= 3);
  const dong = by('dong'); goNextTo(dong.x, dong.y); g.pressGather(); await sleep(30); await press('KeyE', 20);
  ok('v0.8: 洞 no longer releases a dragon — it leaves a 青鱗 pointing to the east sea', g.count('青鱗') === 1 && p.scaleTaken && !p.dragon && !p.azure && !g.ents.list.some(e => e.type === '龍') && /青鱗|東海/.test(toasts()));
  { const az = g.ents.add('青龍', p.x - 2, p.y, { moveT: 99 }); face(1, 0);
    g.pressGather(); await sleep(30);
    ok('v0.8: without a 蜃珠 the 青龍 sends you off to slay a 蜃 first', !p.azure && !p.dragon && g.count('青鱗') === 1 && /蜃珠/.test(toasts()));
    g.addItem('蜃珠', 1); g.pressGather(); await sleep(30);
    { const tx = document.getElementById('talk-text').textContent, bl = [...document.querySelectorAll('#talk-row button')].map(b => b.textContent).join('|');
      ok('v0.8.22: with a 蜃珠 the 青龍 asks first — what it teaches, the cross-star (not a must), a button each for 生存之道 and 成就', !!g.talking && !p.azure && g.count('蜃珠') === 1 && /十字星/.test(tx) && /只靠自己/.test(tx) && /水性/.test(tx) && /領取/.test(bl) && /看生存之道/.test(bl) && /看戰績/.test(bl), bl);
      g.talkPick(1); await sleep(30); const hp = document.getElementById('help'); const helpOpen = !hp.classList.contains('hidden'); hp.classList.add('hidden');
      g.pressGather(); await sleep(30); g.talkPick(2); await sleep(30); const jn = document.getElementById('journal');
      ok('v0.8.22: …生存之道 opens the help; 看成就 opens the journal at the achievements, with the line about relying on no one; the pearl is still yours', helpOpen && !jn.classList.contains('hidden') && !!document.getElementById('j-feats') && /誰都不靠、只靠自己/.test(document.getElementById('journal-body').textContent) && !p.azure && g.count('蜃珠') === 1);
      jn.classList.add('hidden'); g.pressGather(); await sleep(30); g.talkPick(3); const no = !p.azure && g.count('蜃珠') === 1; g.pressGather(); await sleep(30); g.talkPick(0); await sleep(30);
      ok('v0.8.22: 先不 keeps the pearl; 領取 takes it', no && p.azure); }
    ok('v0.8: with a 蜃珠 the 青龍 takes it (and the scale) and teaches ship mending', p.azure && g.count('蜃珠') === 0 && g.count('青鱗') === 0 && /求教青龍/.test(toasts()));
    await sleep(80);
    ok('v0.8.2: no small dragon follows (v0.8.22: the 龍魂 third stays uncoloured until 修蛇 falls, and a cross-star sits on it)', !p.dragon && !g.ents.list.some(e => e.type === '龍') && document.getElementById('soulring').classList.contains('sq') && !document.getElementById('soulring').classList.contains('q') && !document.getElementById('soulring').classList.contains('sb') && getComputedStyle(document.querySelector('#soulring .star.q')).display === 'block' && getComputedStyle(document.querySelector('#soulring .star.b')).display === 'none' && /^rgba\(28, ?26, ?23/.test(getComputedStyle(document.getElementById('soulring')).getPropertyValue('--q').trim()));   // v0.8.21：魂環是斃大魔王的戰利品，只求教過是淡色
    g.ents.remove(az); }
  { const dr = g.ents.add('龍', p.x + 2, p.y + 2, { moveT: 99 }); setDay(0.98);   // 龍的驅魄規則還留著（以後神獸護駕用得上），擺一條來測
    hold('木'); if (p.worn['帽']) g.takeOff('帽'); g.removeItem('燈帽', 9);
    const spot = [[6, 0], [-6, 0], [0, 6], [0, -6]].map(([dx, dy]) => [dr.x + dx, dr.y + dy]).find(([x, y]) => !w.lightNear(x, y, 7) && U.cheb(x, y, p.x, p.y) > 6);
    if (spot) {
      const dir = [Math.sign(spot[0] - dr.x), Math.sign(spot[1] - dr.y)];
      const gh5 = g.ents.add('魄', dr.x + dir[0] * 5, dr.y + dir[1] * 5, { moveT: 99 }), gh4 = g.ents.add('魄', dr.x + dir[0] * 4, dr.y + dir[1] * 4, { moveT: 99 }); dr.moveT = 99;
      await until(() => !g.ents.list.includes(gh4), 4000);
      ok('the dragon dispels 魄 within four tiles, not five', !g.ents.list.includes(gh4) && g.ents.list.includes(gh5), [g.ents.list.includes(gh4), g.ents.list.includes(gh5)]);
      g.ents.remove(gh5);
    } else ok('the dragon dispels 魄 within four tiles, not five (no dark spot to test here)', true);
    g.ents.remove(dr); }
  const cun = by('cun'); const gx = cun.x + 3, gy = cun.y;
  ok('the village is 7×7 with the well in the middle', cun.w === 7 && cun.h === 7 && w.get(cun.x + 3, cun.y + 3) === '井' && w.get(gx, gy) === '門'); w.set(gx, gy - 1, '草'); p.x = p.rx = gx; p.y = p.ry = gy - 1; face(0, 1);
  for (const pl of w.places) if (pl.id !== 'ta') p.places[pl.id] = 1;
  g.pressGather(); await sleep(30);
  { const tt = document.getElementById('talk-title').textContent, tx = document.getElementById('talk-text').textContent; g.talkPick('first');   // v0.9.73：村門是說話的視窗，頭一句就是門指的路
    ok('village gate gives directions', tt === '村門' && /門說：/.test(tx), { tt, tx: tx.slice(0, 60) }); }
  const st = [...w.steles.values()][0]; goNextTo(st.x, st.y); const sm = p.staMax; g.pressGather(); await sleep(30);
  ok('stele raises stamina cap', p.staMax === sm + 10, p.staMax);
  const reach = () => { const sp = g.spawn, d = by('deng'); const seen = new Set([sp.x + ',' + sp.y]); const q = [[sp.x, sp.y]]; while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (seen.has(k)) continue; if (Math.abs(nx - d.x) <= 1 && Math.abs(ny - d.y) <= 1) return true; if (w.walkable(nx, ny)) { seen.add(k); q.push([nx, ny]); } } } reach.last = { n: seen.size, sp: sp.x + ',' + sp.y + ' ' + w.get(sp.x, sp.y), around: [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => w.get(sp.x + dx, sp.y + dy)).join('') }; return false; };
  setDay(0.48); const lo = reach(); setDay(0.83); const hi = reach();
  ok('lighthouse reachable only at low tide', lo && !hi, [lo, hi, JSON.stringify(reach.last)]);
  await press('KeyM', 20); await sleep(50); const mapOpen = !hidden('map'); await press('KeyM', 20); await sleep(30);
  ok('island map toggles', mapOpen && hidden('map'));
  await press('KeyJ', 20); await sleep(30); const jt = document.getElementById('journal-body').textContent; await press('KeyJ', 20);
  ok('journal has places and creatures', jt.indexOf('塔') >= 0 && jt.indexOf('龍') >= 0, jt.slice(jt.indexOf('生靈'), jt.indexOf('生靈') + 30));
  // —— 雨：屋外的燈會被澆壞，屋裡的不怕
  { const cx = p.x + 12, cy = p.y + 12;
    for (let dx = -8; dx <= 8; dx++) for (let dy = -5; dy <= 5; dy++) w.set(cx + dx, cy + dy, '土');
    for (let d = -2; d <= 2; d++) { w.set(cx - 6 + d, cy - 2, '磚'); w.set(cx - 6 + d, cy + 2, '磚'); w.set(cx - 8, cy + d, '磚'); w.set(cx - 4, cy + d, '磚'); }
    w.set(cx - 6, cy + 2, '門'); w.set(cx - 6, cy, '燈'); w.set(cx + 3, cy, '燈');
    ok('lamp in a walled room is covered, lamp in the open is not', w.covered(cx - 6, cy) && !w.covered(cx + 3, cy));
    w.rainUntil = w.time + 120; w.rainAcc = 0; g.hudSig = ''; g.updateHUD();
    ok('rain shows in the status line', w.raining() && document.getElementById('status').textContent.indexOf('雨') >= 0);
    w.rainLampP = 1; w.tick(1.0, p.x, p.y); await sleep(50);
    ok('rain ruins the lamp outside and spares the one indoors', w.get(cx + 3, cy) !== '燈' && w.get(cx - 6, cy) === '燈' && !w.lamps.has((cx + 3) + ',' + cy));
    const sw = w.serialize();
    ok('true random helper and weather save fields exist', typeof U.trueRand() === 'number' && U.trueRand() < 1 && typeof sw.rainUntil === 'number' && typeof sw.nextRainAt === 'number');
    w.rainLampP = XIEYI.DIFF.normal.lampP; w.rainUntil = 0; }
  // ============ v0.4.4：神兵成類、小屋、霧障會動、數值燈與提醒 ============
  calm();
  ok('god weapons have their own craft category 神兵', G.CRAFT_CATS.indexOf('神兵') > 0 && G.RECIPES.find(r => r.id === 'hammer').cat === '神兵' && G.RECIPES.find(r => r.id === 'seagod').cat === '神兵' && !G.RECIPES.some(r => r.cat === '工具' && (r.id === 'hammer' || r.id === 'seagod')));
  // —— 小屋：牆與門圍起的小空間擋獸、擋魄，多小才算看難度（獸／魄）：初履 28／18、人間 18／8、宗師 10／擋不住
  { const cx = p.x + 20, cy = p.y + 20, d0 = g.diff;
    const box = (x0, y0, iw, ih) => { for (let dx = -1; dx <= iw; dx++) for (let dy = -1; dy <= ih; dy++) w.set(x0 + dx, y0 + dy, (dx < 0 || dy < 0 || dx === iw || dy === ih) ? '磚' : '土'); };
    const clear = (x0, y0, iw, ih) => { for (let dx = -1; dx <= iw; dx++) for (let dy = -1; dy <= ih; dy++) w.set(x0 + dx, y0 + dy, '草'); };
    ok('room thresholds per difficulty: easy 28/18, normal 18/8, hard 10/0', XIEYI.DIFF.easy.room === 28 && XIEYI.DIFF.easy.ghostRoom === 18 && XIEYI.DIFF.normal.room === 18 && XIEYI.DIFF.normal.ghostRoom === 8 && XIEYI.DIFF.hard.room === 10 && XIEYI.DIFF.hard.ghostRoom === 0);
    box(cx, cy, 2, 4); w.set(cx, cy + 4, '門');   // 2×4 ＝ 8 格，南牆開一扇門
    ok('an 8-cell room counts 8 from any cell inside; the door and the outside are no room', w.roomSize(cx, cy) === 8 && w.roomSize(cx + 1, cy + 3) === 8 && !isFinite(w.roomSize(cx, cy + 4)) && w.roomSize(cx, cy + 6) > 28);
    g.diff = XIEYI.DIFF.normal;
    ok('normal: 8 cells keep out beasts, eagles, the dragon and the 魄; nothing spawns inside', !g.ents.habitat('魄', cx, cy, true) && !g.ents.habitat('鹿', cx, cy, false) && !g.ents.canStand('狼', cx, cy, true) && !g.ents.canStand('鷹', cx, cy, true) && !g.ents.canStand('龍', cx, cy, true) && !g.ents.canStand('魄', cx, cy, true) && g.ents.canStand('魄', cx, cy + 6, true));
    const gh = g.ents.add('魄', cx, cy + 6, { moveT: 99 }); let inside = false; for (let i = 0; i < 12; i++) { g.ents.stepTo(gh, cx, cy, false, true); if (w.sheltered(gh.x, gh.y, '魄')) inside = true; } g.ents.remove(gh);
    ok('a 魄 chasing the player never gets into the room', !inside, [gh.x - cx, gh.y - cy]);
    ok('tamed companions and the dragon are placed outside the room', (() => { const at = g.freeNear(cx, cy, true); return !w.sheltered(at.x, at.y, '鷹'); })());
    w.set(cx + 2, cy, '土');
    ok('knock out a wall and the room opens (the cache is cleared on every change)', !w.sheltered(cx, cy, '狼') && w.roomSize(cx, cy) > 28);
    clear(cx, cy, 2, 4);
    // 八間屋：8、9、10、11、18、19、28、29 格
    const rooms = { 8: [cx, cy, 2, 4], 9: [cx + 6, cy, 3, 3], 10: [cx + 12, cy, 2, 5], 11: [cx + 18, cy, 1, 11], 18: [cx + 22, cy, 3, 6], 19: [cx + 28, cy, 1, 19], 28: [cx + 32, cy, 4, 7], 29: [cx + 38, cy, 1, 29] };
    for (const r of Object.values(rooms)) box(...r);
    const at = (n, type) => w.sheltered(rooms[n][0], rooms[n][1], type);
    ok('rooms of 8…29 cells are counted right', Object.keys(rooms).every(n => w.roomSize(rooms[n][0], rooms[n][1]) === +n), Object.keys(rooms).map(n => w.roomSize(rooms[n][0], rooms[n][1])));
    g.diff = XIEYI.DIFF.normal;
    ok('normal: beasts stop at 18 cells, not 19; the 魄 stops at 8, not 9', at(18, '狼') && !at(19, '狼') && at(8, '魄') && !at(9, '魄'));
    g.diff = XIEYI.DIFF.hard;
    ok('hard: beasts stop at 10 cells, not 11; nothing but light stops the 魄', at(10, '狼') && !at(11, '狼') && !at(8, '魄') && !at(9, '鷹') === false && !g.ents.canStand('虎', rooms[10][0], rooms[10][1], true) && g.ents.canStand('魄', rooms[8][0], rooms[8][1], true));
    g.diff = XIEYI.DIFF.easy;
    ok('easy: beasts stop at 28 cells, not 29; the 魄 stops at 18, not 19', at(28, '狼') && !at(29, '狼') && at(18, '魄') && !at(19, '魄'));
    g.diff = d0;
    for (const r of Object.values(rooms)) clear(...r); }
  // —— 廿二重起只靠斃敵長膽氣；斃敵白日八成、夜裡加半成
  { const t0 = w.time, c0 = p.cour; trim(['木', '石', '石子', '草', '土', '磚', '孤帆', '方舟']);
    p.cour = g.levelAt(21); g.addItem('土', 2); g.addItem('草', 1); p.sta = 50; g.craft('brick');
    ok('below level 22 crafting still gives courage (3 × 1.25 = 3.75)', Math.abs(p.cour - g.levelAt(21) - 3.75) < 1e-6, p.cour - g.levelAt(21));
    p.cour = g.levelAt(22); g.killOnlyHinted = false; g.addItem('土', 2); g.addItem('草', 1); p.sta = 50; g.craft('brick');
    ok('from level 22 crafting gives none (the brick is still made)', p.cour === g.levelAt(22) && g.count('磚') >= 2 && toasts().indexOf('膽氣不長了') >= 0);
    g.addCourage(5, 'other'); ok('nor do gathering, reading or fishing', p.cour === g.levelAt(22));
    setDay(0.53); face(1, 0); w.set(T().x, T().y, '草'); g.kill(g.ents.add('鹿', T().x, T().y, { moveT: 99 }));
    ok('a deer is not hostile: no courage at 22', p.cour === g.levelAt(22) && !g.isNight());
    g.kill(g.ents.add('虎', T().x, T().y, { moveT: 99 }));
    ok('a tiger by day: 30 × 0.8 × 1.25 = 30', p.cour === g.levelAt(22) + 30, p.cour - g.levelAt(22));
    setDay(0.93); p.cour = g.levelAt(22); g.kill(g.ents.add('虎', T().x, T().y, { moveT: 99 }));
    ok('a tiger by night: 30 × 1.05 × 1.25 = 39.375, kept to four decimals', g.isNight() && Math.abs(p.cour - (g.levelAt(22) + 39.375)) < 1e-6, p.cour - g.levelAt(22));
    p.cour = 0; g.kill(g.ents.add('狼', T().x, T().y, { moveT: 99 }));
    ok('the day/night factor applies at any level: a wolf by night gives 19.6875 (15 × 1.05 × 1.25)', p.cour === 19.6875, p.cour);
    setDay(0.53); p.cour = 0; g.kill(g.ents.add('鹿', T().x, T().y, { moveT: 99 }));
    ok('below 22 a deer still gives its 3 (×1.25 = 3.75), no day factor', p.cour === 3.75, p.cour);
    w.time = t0; p.cour = c0; for (const n of ['肉', '磚', '虎首骨', '狼首骨']) g.removeItem(n, 99); }
  // —— 霧障會動：慢慢挪，躲著光；沒光就亂飄
  { const X = p.x, Y = p.y; for (const id of [...w.fogs.keys()]) w.removeFog(id);
    for (let dx = -2; dx <= 18; dx++) for (let dy = -6; dy <= 6; dy++) w.set(X + dx, Y + dy, '草');
    unarm(); p.worn['帽'] = null; g.removeItem('火把', 99); g.removeItem('蠟燭', 99); p.sel = 0;   // 手裡頭上都沒光
    ok('a fresh world moves fog every six seconds', new window.World(3).fogStep === 6 && !g.hasLight());
    const fog = w.addFog(null, w.time + DAY, false, window.World.newFogShape(18), [X + 9.5, Y + 0.5]);
    w.set(X + 3, Y, '燈');
    const xa = fog.gx, moved1 = w.moveFog(fog, X, Y);
    ok('a lamp within ten tiles pushes the fog away: it moves about a tile east', moved1 && fog.gx > xa + 0.8, [xa, fog.gx]);
    w.set(X + 3, Y, '草'); p.x = p.rx = X + 15; p.y = p.ry = Y; g.addItem('火把', 1); hold('火把');
    const xb = fog.gx, moved2 = g.hasLight() && w.moveFog(fog, p.x, p.y);
    ok('a torch in the player\'s hand counts as light: the fog backs away west', moved2 && fog.gx < xb - 0.8, [xb, fog.gx]);
    unarm(); g.removeItem('火把', 9); p.sel = 0; p.x = p.rx = X; p.y = p.ry = Y;
    const before = [...fog.cells].join(';'); const moved3 = w.moveFog(fog, X, Y);
    ok('with no light around the fog still drifts', moved3 && [...fog.cells].join(';') !== before);
    fog.moveAt = w.time; w.fogStep = 1000; const ang0 = fog.ang; w.step(p.x, p.y);
    ok('the world tick turns fogs on the fog clock and winds it up again', fog.ang !== ang0 && fog.moveAt > w.time + 500 && fog.moveAt < w.time + 1500 && [...fog.cells].every(k => w.fogCells.get(k) === fog.id), fog.moveAt - w.time);
    w.fogStep = 6; fog.moveAt = w.time + 99; const fx0 = fog.x, fy0 = fog.y, gx0 = fog.gx; for (let i = 0; i < 10; i++) w.tick(0.2, p.x, p.y);
    const drift = Math.hypot(fog.x - fx0, fog.y - fy0);
    ok('v0.6.4: fog drifts continuously, a sixth of a tile per second, not a tile at a time', drift > 0.25 && drift < 0.42, drift);
    const w2 = new window.World(w.seed); w2.restore(w.serialize()); const f2 = [...w2.fogs.values()][0];
    ok('a restored fog gets a fresh move clock, and keeps its place and shape', !!f2 && f2.moveAt > w2.time && Math.abs(f2.x - fog.x) < 1e-3 && f2.shape.n === fog.shape.n && f2.cells.size === fog.cells.size, f2 && f2.moveAt - w2.time);
    w.fogStep = 1e9; w.removeFog(fog.id); }
  // —— 數值燈與提醒：不到五成亮燈，不到四分之一彈窗；宗師只亮燈
  { const bar = (k) => document.getElementById(k + 'fill').parentNode, title = () => document.getElementById('warn-title').textContent;
    g.warnEnabled = true; p.warnLow = {}; p.hp = p.hpMax; p.food = 100; p.warm = 100; p.sta = p.staMax; p.san = 100; g.hudSig = ''; g.updateHUD(); await sleep(80);
    ok('all five full: nothing flashes, no popup; the old lamp dots are gone', !bar('hp').classList.contains('warn') && !bar('san').classList.contains('warn') && hidden('warn') && document.querySelectorAll('.bar .lamp').length === 0 && getComputedStyle(bar('hp')).animationName === 'none');
    p.hp = p.hpMax * 0.4; g.hudSig = ''; g.updateHUD(); await sleep(120);
    ok('命 at 40%: the bar\'s outline flashes once every two seconds (yellow), no popup yet', bar('hp').classList.contains('warn') && !bar('hp').classList.contains('low') && hidden('warn') && getComputedStyle(bar('hp')).animationName === 'warn-flash' && getComputedStyle(bar('hp')).animationDuration === '2s');
    p.hp = p.hpMax * 0.2; g.hudSig = ''; g.updateHUD(); await until(() => !hidden('warn'), 2000);
    ok('命 at 20%: the outline flashes every second (red) and a popup pauses the game and names 命', bar('hp').classList.contains('low') && getComputedStyle(bar('hp')).animationName === 'low-flash' && getComputedStyle(bar('hp')).animationDuration === '1s' && !hidden('warn') && g.paused && g.warnOpen && title().indexOf('命') >= 0, title());
    await press('Enter', 20); await sleep(80);
    ok('Enter closes the popup and the game runs on', hidden('warn') && !g.paused && !g.warnOpen);
    p.hp = p.hpMax * 0.15; await sleep(200);
    ok('still low: no second popup until 命 climbs back above half', hidden('warn'));
    p.hp = p.hpMax * 0.6; await sleep(150); p.hp = p.hpMax * 0.1; await until(() => !hidden('warn'), 2000);
    ok('after recovering above half, dropping again warns again', !hidden('warn')); g.closeWarn();
    p.hp = p.hpMax; p.food = 20; p.san = 20; p.warnLow = {}; await until(() => !hidden('warn'), 2000);
    ok('two stats at once: one popup naming both', title().indexOf('飽') >= 0 && title().indexOf('愜意') >= 0, title()); g.closeWarn();
    p.food = 100; p.san = 100; p.warnLow = {}; const d0 = g.diff; g.diff = XIEYI.DIFF.hard; p.warm = 10; g.hudSig = ''; g.updateHUD(); await sleep(250);
    ok('hard mode: the outline flashes but there is no popup', bar('warm').classList.contains('low') && hidden('warn') && !g.paused && XIEYI.DIFF.hard.warn === false && XIEYI.DIFF.normal.warn === true);
    g.diff = d0; p.warm = 100; p.warnLow = {}; g.warnEnabled = false; g.hudSig = ''; g.updateHUD(); }
  // ============ 手柄（v0.9.74 試做）：灌假的 navigator.getGamepads；幫助從暫停面板開時在最上面 ============
  { const top = () => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return e && e.closest('.overlay') && e.closest('.overlay').id; };
    g.togglePause(); document.getElementById('pause-help').click(); await sleep(30);
    ok('the help opened from the pause panel is on top of it', g.userPaused && !hidden('help') && top() === 'help', top());
    document.getElementById('help').classList.add('hidden'); g.togglePause(); }
  { const pads = [null, null, null, null];
    Object.defineProperty(navigator, 'getGamepads', { value: () => pads, configurable: true });
    const mk = (i, id, mapping, nb, na, rest) => (pads[i] = { id, index: i, mapping, connected: true, timestamp: 0, buttons: Array.from({ length: nb }, () => ({ pressed: false, value: 0 })), axes: Array.from({ length: na }, (_, k) => (rest && rest[k] !== undefined ? rest[k] : 0)) });
    const bt = (i, k, d) => { const b = pads[i].buttons[k]; b.pressed = d; b.value = d ? 1 : 0; };
    const tapB = async (i, k) => { bt(i, k, true); await sleep(70); bt(i, k, false); await sleep(110); };
    const vis = (id) => !hidden(id), mode = () => PAD.mode, top_ = () => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return e && e.closest('.overlay') && e.closest('.overlay').id; };
    const ground = () => { calm(); g.ents.list = g.ents.list.filter(e => e.tame || U_cheb(e, p) > 14); for (let j = -3; j <= 3; j++) for (let i = -8; i <= 8; i++) w.set(p.x + i, p.y + j, '草'); g.keys.clear(); g.action = null; g.stopWalk(); };
    try { localStorage.removeItem('xieyi.pad2'); } catch (e) { /* 無痕 */ }
    ok('v0.9.74: pad.js is loaded with its panels; with no pad the hint bar is the keyboard one', typeof window.PAD === 'object' && PAD.cur === null && PAD.last === 'kb' && !!document.getElementById('pause-pad') && !!document.getElementById('padset') && !!document.getElementById('padmenu') && /WASD/.test(document.getElementById('keys').textContent));
    // 標準對應（Xbox、Steam 輸入模擬的那支）
    ground(); const X = mk(0, 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'standard', 17, 4);
    bt(0, 0, true); await sleep(90);
    ok('v0.9.74: the first press only wakes the pad (sends nothing); it is read as an Xbox layout and the hint bar switches to pad words', !!PAD.cur && PAD.last === 'pad' && !g.keys.has('KeyE') && PAD.family(X.id) === 'xbox' && /左搖桿/.test(document.getElementById('keys').textContent) && /A<\/kbd> 取／打|A 取／打/.test(document.getElementById('keys').innerHTML + document.getElementById('keys').textContent), document.getElementById('keys').textContent.slice(0, 60));
    bt(0, 0, false); await sleep(90);
    { // v0.9.99 使用者用手柄實測：最下面的按鍵說明看不清——字改 --ink-2、底近乎不透（背後的字不透出來，夜裡也不發灰）
      const ks = getComputedStyle(document.getElementById('keys')), bg = (ks.backgroundColor.match(/[\d.]+/g) || []).map(Number);
      ok('v0.9.99: the key hints at the bottom are dark ink on an almost opaque paper strip, readable over the map by day and night', ks.color === 'rgb(74, 66, 56)' && bg.length === 4 && bg[3] >= 0.9, { color: ks.color, bg: ks.backgroundColor }); }
    { // v0.9.99 使用者用手柄實測：搖桿拉滿一個方向後往回扳，原本要先走完這一格才回頭——走到一半往回按就當場折返；轉九十度照舊走完這一格
      ground(); g.keys.clear(); g.action = null; g.stopWalk(); p.moveT = 0;
      const x0 = p.x, y0 = p.y; g.keys.add('KeyD'); g.handleMove(0); const S1 = p.stepDur, started = p.x === x0 + 1; g.handleMove(S1 * 0.4); const rx1 = p.rx;
      g.keys.delete('KeyD'); g.keys.add('KeyA'); g.handleMove(0.0001);
      const back = { x: p.x - x0, from: p.fromX - x0, left: +(p.moveT / S1).toFixed(2), rx: +(p.rx - x0).toFixed(2), rx1: +(rx1 - x0).toFixed(2), fx: p.fx };
      g.keys.clear(); g.handleMove(S1); const home = p.x === x0 && p.rx === x0 && p.moveT <= 0;
      g.keys.add('KeyD'); g.handleMove(0); g.handleMove(S1 * 0.6); g.keys.clear(); g.keys.add('KeyW'); g.handleMove(0.0001); const perp = p.x === x0 + 1 && p.y === y0;   // v0.9.109：走過一半的九十度照舊走完這一格（不到一半的改向另有一項）
      g.keys.clear(); g.handleMove(S1); g.keys.add('KeyA'); g.handleMove(0); g.handleMove(S1 * 2); g.keys.clear(); g.handleMove(S1 * 2);
      const sw = p.swimming; p.swimming = true; p.moveT = 0; p.fromX = p.x - 1; p.fromY = p.y; p.moveT = 0.1; p.stepDur = 0.2; g.keys.add('KeyA'); const swimBack = g.turnBack(); g.keys.clear(); p.swimming = sw; p.moveT = 0; p.rx = p.x; p.ry = p.y;
      ok('v0.9.99: flicking the stick (or pressing the opposite key) halfway through a step turns back at once from where you stand — no finishing the tile first, no jump — while a 90° turn past the half-way point still finishes the tile; not while swimming', started && back.x === 0 && back.from === 1 && back.left === 0.4 && back.rx === 0.4 && back.rx1 === 0.4 && back.fx === -1 && home && perp && !swimBack, { back, home, perp, swimBack }); }
    { // v0.9.109 使用者用 PS5 手柄實測：有時換不了向、甚至一秒後才換得過來——一步走不到一半就換方向（九十度以內）從出發那一格改朝新方向走，畫面不跳；搖桿掃過斜角多出來的那一步斜格也改得回來
      ground(); p.moveT = 0; p.leg = null; const x0 = p.x, y0 = p.y;
      g.keys.add('KeyD'); g.handleMove(0); const S1 = p.stepDur; g.handleMove(S1 * 0.3); const rxA = p.rx;
      g.keys.clear(); g.keys.add('KeyW'); g.handleMove(0.0001);
      const turn = { x: p.x - x0, y: p.y - y0, from: [p.fromX - x0, p.fromY - y0], rx: +(p.rx - x0).toFixed(2), ry: +(p.ry - y0).toFixed(2), rxA: +(rxA - x0).toFixed(2), fy: p.fy, left: +(p.moveT / p.stepDur).toFixed(2) };
      g.keys.clear(); g.handleMove(p.moveT + 0.001); const arrived = p.x === x0 && p.y === y0 - 1 && p.rx === x0 && p.ry === y0 - 1 && p.moveT <= 0 && !p.leg;
      g.keys.clear(); g.handleMove(1); p.moveT = 0;
      // 搖桿從東掃到北：東這一步走完，剛好碰上東北，接著一步斜格才走 0.2 成，就推到北
      const x1 = p.x, y1 = p.y; g.keys.add('KeyD'); g.handleMove(0); const S2 = p.stepDur; g.handleMove(S2 * 0.98); g.keys.add('KeyW'); g.handleMove(S2 * 0.03);
      const diag = p.x === x1 + 2 && p.y === y1 - 1; const D = p.stepDur; g.handleMove(D * 0.2); g.keys.delete('KeyD'); g.handleMove(0.0001);
      const fix = { x: p.x - x1, y: p.y - y1 }; g.keys.clear(); g.handleMove(2);
      // 走過一半就不改：照舊走完，下一步才轉
      const x2 = p.x, y2 = p.y; g.keys.add('KeyD'); g.handleMove(0); const S3 = p.stepDur; g.handleMove(S3 * 0.55); g.keys.clear(); g.keys.add('KeyW'); g.handleMove(0.0001); const late = p.x === x2 + 1 && p.y === y2;
      g.keys.clear(); g.handleMove(2);
      // 新方向走不過去：照舊走完（不卡在原地）
      const x3 = p.x, y3 = p.y; w.set(x3, y3 - 1, '山'); g.keys.add('KeyD'); g.handleMove(0); g.handleMove(p.stepDur * 0.3); g.keys.clear(); g.keys.add('KeyW'); g.handleMove(0.0001); const blocked = p.x === x3 + 1 && p.y === y3; w.set(x3, y3 - 1, '草');
      g.keys.clear(); g.handleMove(2); p.moveT = 0; p.leg = null; p.rx = p.x; p.ry = p.y;
      ok('v0.9.109: changing direction (up to 90°) in the first half of a step re-aims it from the tile you set out from, picking up from where you are drawn (no jump); a diagonal step taken while the stick swept past the corner is re-aimed too; past half-way, or into a wall, the step finishes as before',
        turn.x === 0 && turn.y === -1 && turn.from[0] === 0 && turn.from[1] === 0 && turn.rx === turn.rxA && turn.ry === 0 && turn.fy === -1 && turn.left > 1 && turn.left < 1.1 && arrived && diag && fix.x === 1 && fix.y === -1 && late && blocked, { turn, arrived, diag, fix, late, blocked }); }
    { const x0 = p.x; X.axes[0] = 1; await sleep(650); const held = g.keys.has('KeyD'); X.axes[0] = 0; await sleep(120);
      ok('v0.9.74: left stick right holds D and walks east; letting go releases it', held && p.x > x0 && !g.keys.has('KeyD'), { dx: p.x - x0, held }); }
    { // v0.9.109：八方向偏向正方（正方各 60°、斜方各 30°），遲滯只 4°——從東北往上推，偏右二十度也算北，不再一直斜著走
      ground(); const ang = async (deg, ms) => { X.axes[0] = Math.cos(deg * Math.PI / 180); X.axes[1] = Math.sin(deg * Math.PI / 180); await sleep(ms); };
      await ang(-45, 160); const ne = g.keys.has('KeyW') && g.keys.has('KeyD');
      await ang(-70, 160); const n = g.keys.has('KeyW') && !g.keys.has('KeyD');
      await ang(-35, 160); const ne2 = g.keys.has('KeyW') && g.keys.has('KeyD');   // 從北推到偏右五十五度：過了正方的二十七度加四度遲滯，是東北
      await ang(-20, 160); const east = g.keys.has('KeyD') && !g.keys.has('KeyW');
      await ang(-90, 160); await ang(-178, 160); const west = g.keys.has('KeyA') && !g.keys.has('KeyW');   // 病根：往北走時往左扳到略高於水平——原本角度差沒繞回來，一直當成北
      await ang(-45, 160); await ang(-140, 160); const nw = g.keys.has('KeyA') && g.keys.has('KeyW') && !g.keys.has('KeyD');
      X.axes[0] = 0; X.axes[1] = 0; await sleep(140); g.keys.clear();
      ok('v0.9.109: the left stick turns wherever you push it — walking north and pushing left a little above level now walks west, north-east to north-west turns (the angle used to wrap wrong and keep the old direction); it also favours the four straight directions (20° right of up from north-east is north, 20° off east is east)', ne && n && ne2 && east && west && nw, { ne, n, ne2, east, west, nw }); }
    { // v0.9.79 使用者定：走路歸左搖桿，十字鍵另作他用（↑觀天 ↓睡 ←縮小 →放大）；按 160 毫秒，慢的機器也讀得到
      const tapL = async (k) => { bt(0, k, true); await sleep(160); bt(0, k, false); await sleep(140); };
      ground(); const at0 = { x: p.x, y: p.y }, tile0 = g.renderer.tile, sl = g.sleep; let slept = 0; g.sleep = function () { slept++; };
      bt(0, 13, true); await sleep(500); bt(0, 13, false); await sleep(140); g.sleep = sl;
      await tapL(15); const zin = g.renderer.tile; await tapL(14); const zout = g.renderer.tile; g.renderer.tile = tile0;
      const kt = document.getElementById('keys').textContent;
      ok('v0.9.79: on a pad whose left stick is read, the d-pad no longer walks: ↓ is 睡 (once per press, not repeated while held), → zooms in, ← zooms out; the hint bar says so', p.x === at0.x && p.y === at0.y && slept === 1 && zin === Math.min(56, tile0 + 4) && zout === tile0 && /十字鍵.*觀天.*睡/.test(kt), { at0, now: { x: p.x, y: p.y }, slept, tile0, zin, zout, kt: kt.slice(0, 80) });
      X.axes[1] = 1; await sleep(500); X.axes[1] = 0; await sleep(120); }   // 原本這一項是十字鍵往南走半息；改用左搖桿照走一段，後面的測試站在原本的位置
    { // v0.9.80 使用者提：右搖桿按下（RS，鍵 11）切換走路／選裝備；選裝備時人站著，← → 換囊格、↑ 換武器、↓ 換農具；按 160 毫秒
      const tapS = async (k) => { bt(0, k, true); await sleep(160); bt(0, k, false); await sleep(140); };
      ground(); const keep = { bag: p.bag, sel: p.sel, tools: p.tools, tool: p.tool };
      p.bag = [{ n: '木', c: 3 }, { n: '石', c: 2 }, { n: '草', c: 4 }, { n: '土', c: 1 }, { n: '彈弓', c: 1, dur: 80 }]; p.sel = 0; p.tools = [{ n: '石刀', c: 1, dur: 30 }, { n: '石鎬', c: 1, dur: 30 }]; p.tool = -1; g.barSig = ''; g.buildBag();
      const at0 = { x: p.x, y: p.y };
      await tapS(11);
      const on1 = PAD.equip && document.body.classList.contains('padequip') && /選裝備中/.test(document.getElementById('keys').textContent) && p.bag.some(x => x.n === '彈弓') && !p.tools.some(x => x.n === '彈弓');   // RS 原本是彈弓（Y）：不再拿出來
      await tapS(15); const s1 = p.sel; X.axes[0] = 1; await sleep(200); const walking = ['KeyA', 'KeyD', 'KeyW', 'KeyS'].some(k => g.keys.has(k)); X.axes[0] = 0; await sleep(140); const s2 = p.sel;
      await tapS(14); const s3 = p.sel;
      await tapS(12); const up = g.activeTool() && g.activeTool().n; await tapS(13); const down = g.activeTool() && g.activeTool().n;
      const stayed = p.x === at0.x && p.y === at0.y, rd = PAD.readout(), kt = document.getElementById('keys').textContent;
      ok('v0.9.80: RS (right stick press) switches to choosing gear: the bag and tool bars are outlined and the key line starts with 選裝備中, the d-pad → and the left stick → step the bag slot, ← steps back, ↑ takes a weapon (P), ↓ a farm tool (O), and nobody walks', on1 && s1 === 1 && s2 === 2 && s3 === 1 && up === '石刀' && down === '石鎬' && !walking && stayed && /右搖桿按下：現在是選裝備/.test(rd) && /走路／選裝備/.test(kt), { on1, s1, s2, s3, up, down, walking, stayed, keys: document.getElementById('keys').textContent.slice(0, 40) });
      await tapS(11); const x1 = p.x; X.axes[0] = 1; await sleep(600); X.axes[0] = 0; await sleep(140);
      ok('v0.9.80: RS again goes back to walking — the outline and the 選裝備中 line go away and the left stick walks', !PAD.equip && !document.body.classList.contains('padequip') && !/選裝備中/.test(document.getElementById('keys').textContent) && p.x > x1, { equip: PAD.equip, dx: p.x - x1 });
      { const menu = Array.from(document.querySelectorAll('#padmenu-grid button')).map(b => b.textContent).join(' ');
        ok('v0.9.80: the slingshot (once on RS) is reached from the B menu', /彈弓/.test(menu), menu.slice(0, 80)); }
      p.bag = keep.bag; p.sel = keep.sel; p.tools = keep.tools; p.tool = keep.tool; g.barSig = ''; g.buildBag(); g.msgUntil = 0; }   // 換武器農具的「手持……」會蓋住提示列 2.4 息，下一項要讀提示列
    { ground(); face(0, 1); w.set(T().x, T().y, '木'); g.lastMsg = null; await sleep(120); const m = document.getElementById('msg').innerHTML;
      ok('v0.9.74: the prompt line shows the pad\'s A instead of <kbd>E</kbd>', /<kbd class="pad">A<\/kbd>/.test(m) && m.indexOf('<kbd>E</kbd>') < 0, m.slice(0, 120));
      bt(0, 0, true); await sleep(90); const holdE = g.keys.has('KeyE'); bt(0, 0, false); await sleep(90);
      ok('v0.9.74: A holds E (gathering goes on while it is held) and letting go lets go of E', holdE && !g.keys.has('KeyE')); g.action = null; w.set(T().x, T().y, '草'); }
    { await tapB(0, 1);
      ok('v0.9.74: B opens the command menu (指令); the game stops; focus is on its first button', vis('padmenu') && mode() === 'panel:padmenu' && g.panelOpen() && !!PAD.focus && /製作/.test(PAD.focus.textContent), PAD.focus && PAD.focus.textContent);
      await tapB(0, 15); const f2 = PAD.focus && PAD.focus.textContent;
      ok('v0.9.74: the d-pad moves the red focus to the next button', /睡/.test(f2 || '') && PAD.focus.classList.contains('padfocus'), f2);
      await tapB(0, 14); await tapB(0, 0); await sleep(60);
      ok('v0.9.74: A on 製作 closes the menu and opens the craft panel', hidden('padmenu') && vis('craft') && mode() === 'panel:craft', mode());
      const c0 = g.craftCat; await tapB(0, 5);
      ok('v0.9.74: in a panel, R goes to the next tab (craft categories)', g.craftCat !== c0, [c0, g.craftCat]);
      await tapB(0, 1); ok('v0.9.74: B in a panel is Esc (closes the craft panel)', hidden('craft') && mode() === 'world', mode()); }
    { await tapB(0, 9); ok('v0.9.74: ＋／Menu pauses; the pause panel has a 手柄 button', g.userPaused && vis('pause') && !!document.getElementById('pause-pad'));
      document.getElementById('pause-pad').click(); await sleep(150);
      ok('v0.9.74: the 手柄 page opens over the pause panel and shows a readout (id, standard mapping, buttons and axes, what the game makes of it)', vis('padset') && top_() === 'padset' && /Xbox 360 Controller/.test(document.getElementById('padset-live').textContent) && /標準/.test(document.getElementById('padset-live').textContent) && /17 鍵 4 軸/.test(document.getElementById('padset-live').textContent) && /判定/.test(document.getElementById('padset-live').textContent), document.getElementById('padset-live').textContent.slice(0, 160));
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true })); await sleep(30);
      ok('v0.9.74: keys while the 手柄 page is open do not reach the game', g.userPaused && vis('padset') && !g.keys.has('KeyE'));
      await tapB(0, 1); ok('v0.9.74: B closes the 手柄 page back to the pause panel', hidden('padset') && vis('pause') && g.userPaused);
      await tapB(0, 9); ok('v0.9.74: ＋ again resumes', !g.userPaused && hidden('pause')); }
    { const mz0 = g.mapZoom, mp0 = g.mapPan; await tapB(0, 8); ok('v0.9.74: −／View opens the map', vis('map') && mode() === 'panel:map');
      await tapB(0, 5); await tapB(0, 5); const z = g.mapZoom; const pan0 = JSON.stringify(g.mapPan); X.axes[0] = 1; await sleep(500); X.axes[0] = 0; await sleep(80);
      ok('v0.9.74: on the map R zooms in and the left stick pans', z >= 1 && JSON.stringify(g.mapPan) !== pan0, { z, pan: g.mapPan });
      await tapB(0, 8); ok('v0.9.74: − again closes the map', hidden('map') && mode() === 'world'); g.mapZoom = mz0; g.mapPan = mp0; }   // 別的地圖測試照原本的縮放
    { X.axes[3] = -1; await sleep(90); X.axes[3] = 0; await sleep(110);
      ok('v0.9.74: flicking the right stick up opens the craft panel (C)', vis('craft')); await tapB(0, 1);
      X.axes[2] = 1; await sleep(90); X.axes[2] = 0; await sleep(110);
      ok('v0.9.74: flicking it right opens 農書 (K)', vis('nong')); await tapB(0, 1);
      X.axes[2] = -1; await sleep(90); X.axes[2] = 0; await sleep(110);
      ok('v0.9.74: flicking it left opens the journal (J); L／R switch its tabs', vis('journal')); const t0 = g.journalTab || 'see'; await tapB(0, 5); const t1 = g.journalTab; await tapB(0, 1);
      ok('v0.9.74: (journal) R went to the next tab and B closed it', t1 && t1 !== t0 && hidden('journal'), [t0, t1]); }
    { ground(); face(0, 1); w.set(T().x, T().y, '燈'); p.tool = -1; g.action = null; await sleep(60); await tapB(0, 0);
      ok('v0.9.74: A on a lamp asks 拆下？; focus sits on 拆下', vis('takeask') && mode() === 'panel:takeask' && !!PAD.focus && /拆/.test(PAD.focus.textContent), PAD.focus && PAD.focus.textContent);
      await tapB(0, 1); ok('v0.9.74: B answers no (the lamp stays)', hidden('takeask') && w.get(T().x, T().y) === '燈'); w.set(T().x, T().y, '草'); }
    { bt(0, 12, true); await sleep(160); bt(0, 12, false); await until(() => g.gaze && g.gaze.s >= 1, 3000);
      ok('v0.9.79: d-pad ↑ looks up at the sky (T)', !!g.gaze && mode() === 'gaze');
      const az0 = g.gaze && g.gaze.az; X.axes[0] = 1; await sleep(400); X.axes[0] = 0; await sleep(80);
      ok('v0.9.74: looking up at the sky, the left stick turns the head', mode() === 'gaze' && g.gaze && g.gaze.az !== az0, mode());
      bt(0, 13, true); await sleep(160); bt(0, 13, false); await until(() => !g.gaze, 3000); ok('v0.9.79: d-pad ↓ looks down again', !g.gaze);
      g.toggleGaze(); await until(() => g.gaze && g.gaze.s >= 1, 3000);
      await tapB(0, 1); await until(() => !g.gaze, 3000); ok('v0.9.74: B looks down again', !g.gaze); }
    { ground(); const keep = p.bag.slice(); g.addItem('琴', 1); hold('琴'); g.useItem(); await sleep(60); const n0 = g.qin ? g.qin.notes.length : -1;
      bt(0, 12, true); await sleep(80); bt(0, 12, false); await sleep(80); await tapB(0, 3);
      const n1 = g.qin ? g.qin.notes.length : -1;
      ok('v0.9.74: playing the qin, d-pad up and Y are notes (1 and 5)', n0 === 0 && n1 === 2 && mode() === 'qin', { n0, n1, m: mode() });
      await tapB(0, 1); ok('v0.9.74: B stops playing', !g.qin); p.bag = keep; p.sel = 0; g.barSig = ''; }
    { const sea = openSea(p.x + 120, p.y, 6), back = { x: p.x, y: p.y }; calm();
      p.sailing = true; p.swimming = false; p.ship = Object.assign(World.newShip('孤帆'), { dir: 'v', x0: sea.x, y0: sea.y }); p.x = p.rx = sea.x; p.y = p.ry = sea.y; p.fx = 0; p.fy = 1; p.moveT = 0; await sleep(120);
      const x0 = p.x; X.axes[0] = 1; await sleep(500); const sk = g.keys.has('Digit4'); X.axes[0] = 0; await sleep(120);
      ok('v0.9.74: on a ship the left stick sails (holds 4) and the right stick would walk the deck', mode() === 'sail' && sk && p.x > x0 && !g.keys.has('Digit4'), { m: mode(), sk, dx: p.x - x0 });
      p.sailing = false; p.ship = null; p.x = p.rx = back.x; p.y = p.ry = back.y; g.keys.clear(); await sleep(80); }
    { // v0.9.118（Steam Deck 認證要看的）：小框提示、說話視窗裡寫死的鍵也換成手柄的字；面板標題的按鍵說明換成手柄的說法；文字框用螢幕鍵盤打字
      const lastPad = PAD.last === 'pad';
      const zh = PAD.glyphs('選中床按 F 放下；按住 E 一直採'), en = PAD.glyphs('then press F to place it; hold E'), ja = PAD.glyphs('E で話す、F を押す'), keep = PAD.glyphs('按 A 全取');
      g.toast('試', '面向灶按 F 開灶'); const tb = Array.from(document.querySelectorAll('#toasts .toast')).pop(); const toastOk = !!tb && /<kbd class="pad">X<\/kbd> 開灶/.test(tb.innerHTML); if (tb) tb.remove();
      g.talk('試', ['按 E 說話'], [{ label: '好' }]); const talkOk = /<kbd class="pad">A<\/kbd> 說話/.test(document.getElementById('talk-text').innerHTML); g.talkPick(0);
      ok('v0.9.118: with the pad last used, keys written into sentences become pad buttons (按 F → X, press E → A, E で → A), in toasts and the talk window too; a key the pad has no button for (按 A 全取) stays', lastPad && /按 <kbd class="pad">X<\/kbd> 放下/.test(zh) && /按住 <kbd class="pad">A<\/kbd>/.test(zh) && /press <kbd class="pad">X<\/kbd>/.test(en) && /hold <kbd class="pad">A<\/kbd>/.test(en) && /<kbd class="pad">A<\/kbd> で話す/.test(ja) && /<kbd class="pad">X<\/kbd> を押す/.test(ja) && keep === '按 A 全取' && toastOk && talkOk, { zh, en, ja, keep, toastOk, talkOk });
      const sp = document.querySelector('#chest .maphead span.dim'), hint = sp && sp.nextElementSibling;
      ok('v0.9.118: panel headers swap their keyboard hint (E/Esc close) for the pad one (A press · B back) while the pad is in use', document.body.classList.contains('padlast') && !!sp && getComputedStyle(sp).display === 'none' && !!hint && hint.classList.contains('padhint') && getComputedStyle(hint).display !== 'none' && /A.*按下.*B.*返回/.test(hint.textContent), hint && hint.textContent);
      // 螢幕鍵盤：生存之道開著，手柄選到檢索框按 A
      const help = document.getElementById('help'); help.classList.remove('hidden'); const q = document.getElementById('help-q'); q.value = ''; q.dispatchEvent(new Event('input')); await sleep(150);
      PAD.focusOn(q); await tapB(0, 0); await sleep(60);
      const kbVis = vis('padkb'), stopped = g.panelOpen(), words = Array.from(document.querySelectorAll('#padkb-words button')).map(b => b.dataset.word), w0 = words[0];
      const chip = document.querySelector('#padkb-words button'); if (chip) chip.click(); await sleep(60);
      const picked = q.value === w0 && hidden('padkb') && help.classList.contains('searching') && PAD.focus === q;
      PAD.focusOn(q); await tapB(0, 0); await sleep(60); const v0 = q.value; await tapB(0, 2); const v1 = q.value; await tapB(0, 1); await sleep(60);
      ok('v0.9.118: A on the 生存之道 search box (a pad can now select it) opens an on-screen keyboard of the manual\'s entry names; picking one searches it and closes; X deletes a character; B closes the keyboard but leaves 生存之道 open', kbVis && stopped && words.length >= 20 && picked && v1 === Array.from(v0).slice(0, -1).join('') && hidden('padkb') && !help.classList.contains('hidden'), { kbVis, n: words.length, w0, picked, v0, v1 });
      q.value = ''; q.dispatchEvent(new Event('input')); help.classList.add('hidden'); await sleep(60);
      // 世界種子：數字與字母
      const seed = document.getElementById('seed'), sv = seed.value; seed.value = '12'; PAD.openKb(seed); await sleep(40);
      const keyN = document.querySelectorAll('#padkb-keys button').length; const k7 = document.querySelector('#padkb-keys button[data-ch="7"]'); if (k7) k7.click(); const typed = seed.value; PAD.closeKb(); seed.value = sv;
      ok('v0.9.118: the world seed gets a keyboard of digits and letters (36 keys) that types into it; on the web there is no Steam keyboard to call', keyN === 36 && typed === '127' && hidden('padkb') && PAD.steamKb === undefined, { keyN, typed, steamKb: PAD.steamKb }); }
    { // v0.9.119 使用者要的：生存之道右上角切換「檢索／專題」，專題是大類 → 細類 → 條目；三種語言的生存之道一一對應，專題照中文條目名定一次
      const H = XIEYI.Help, T = XIEYI.HELP_TOPICS, hp = document.getElementById('help'), kd = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
      try { localStorage.removeItem('xieyi.helpmode'); } catch (e) { /* 無痕 */ } H.setMode('search'); hp.classList.remove('hidden'); await sleep(60);
      const shape = ['zh', 'en', 'ja'].map(L => [...hp.querySelectorAll('.cols.' + L + '-only h3')].map(h => { let n = 0; for (let el = h.nextElementSibling; el && el.tagName !== 'H3'; el = el.nextElementSibling) for (const it of el.tagName === 'UL' ? el.children : [el]) if (it.tagName === 'P' || it.tagName === 'LI') n++; return n; }).join('/'));
      const bad = [], got = new Set(); for (const t of T) for (const x of t.subs) for (const k of x.k) { const ix = H.topicIdx([k]); if (!ix.length) bad.push(k); ix.forEach(i => got.add(i)); }
      const n = H.zhIdx().n, miss = []; for (let i = 0; i < n; i++) if (!got.has(i)) miss.push(i);
      ok('v0.9.119: the manual is the same shape in all three languages (sections and entries line up), every topic key finds its entry, and every entry sits in at least one topic', shape[0] === shape[1] && shape[1] === shape[2] && n === H.items.length && !bad.length && !miss.length && T.length >= 8, { shape, bad, miss, n, topics: T.length });
      const search0 = document.querySelector('#help-mode [data-mode="search"]').classList.contains('on') && !hp.classList.contains('topics');
      document.querySelector('#help-mode [data-mode="topics"]').click(); await sleep(40);
      const cards = hp.querySelectorAll('.tcard').length, colsHidden = [...hp.querySelectorAll('.cols')].every(c => !c.offsetParent), qHidden = !document.getElementById('help-q').offsetParent;
      hp.querySelector('.tcard[data-tp="2"]').click(); await sleep(40);
      const subs = hp.querySelectorAll('.tsubh').length, ents = hp.querySelectorAll('.tsub:nth-child(2) .tent').length;
      hp.querySelector('.tsubh[data-ts="1"]').click(); await sleep(40);
      const want = H.topicIdx(T[2].subs[1].k), shown = H.items.map((r, i) => (r.el.offsetParent ? i : -1)).filter(i => i >= 0);
      const lv2 = hp.classList.contains('tl2') && JSON.stringify(shown) === JSON.stringify([...want].sort((a, b) => a - b)) && /武器與戰鬥/.test(hp.querySelector('.tcrumbs').textContent);
      kd(); await sleep(30); const back1 = hp.classList.contains('tl1') && !hp.classList.contains('hidden'); kd(); await sleep(30); const back0 = hp.classList.contains('tl0') && !hp.classList.contains('hidden');
      hp.querySelector('.tcard[data-tp="5"]').click(); await sleep(30); const ent = hp.querySelector('.tent'); const ti = +ent.dataset.ti; ent.click(); await sleep(60);
      const jumped = hp.classList.contains('tl2') && !!H.items[ti].el.offsetParent && H.items[ti].el.classList.contains('flash');
      const remembered = (() => { try { return localStorage.getItem('xieyi.helpmode'); } catch (e) { return 'topics'; } })();
      document.querySelector('#help-mode [data-mode="search"]').click(); await sleep(30);
      const allBack = H.items.every(r => !r.el.classList.contains('nohit')) && !hp.classList.contains('topics') && H.find('船') > 0; H.find('');
      ok('v0.9.119: 專題 at the top right of the manual: ten topic cards → a topic\'s sub-topics with their entries → a sub-topic shows only its entries; Esc goes back one level at a time; picking an entry jumps to it; the choice is remembered; 檢索 brings the full manual and the search back', search0 && cards === T.length && colsHidden && qHidden && subs === T[2].subs.length && ents === H.topicIdx(T[2].subs[1].k).length && lv2 && back1 && back0 && jumped && remembered === 'topics' && allBack, { search0, cards, colsHidden, qHidden, subs, ents, lv2, shown, want, back1, back0, jumped, remembered, allBack });
      try { localStorage.removeItem('xieyi.helpmode'); } catch (e) { /* 無痕 */ } hp.classList.add('hidden'); await sleep(30); }
    { // v0.9.120 使用者：「整個生存之道的解釋和引導可能需要精煉一些，現在看來十分冗長，玩家會懶得讀」——每條一句提要、細節收起；版號拿掉
      const H = XIEYI.Help, G = window.HELP_GIST || {}, hp = document.getElementById('help'); H.setMode('search'); H.find(''); hp.classList.remove('hidden'); await sleep(60);
      const keys = Object.keys(G).map(Number), full = (r) => { const m = r.el.querySelector(':scope > .more'); return (r.title + '：' + (m ? m.textContent : '')).length; };
      const tri = keys.every(k => G[k].length === 3 && G[k].every(t => typeof t === 'string' && t.length >= 8 && t.length < 260));
      const has = H.items.filter(r => r.el.classList.contains('hasgist')).length, zt = H.zhIdx().title, anchor = { 製作: 2, 垂釣: 13, 存檔: 42, 海: 46, 共工: 54, 魄: 90, 船: 103 }, lenOk = Object.keys(anchor).filter(t => zt[H.norm(t)] !== anchor[t] || !G[anchor[t]]);   // v0.9.121：提要照序號掛，序號錯開時這幾條對不上（全文壓短後不再照長短判）
      const ctl = H.secs.slice(-2).flatMap(sec => sec.items), ctlGist = ctl.filter(r => r.el.classList.contains('hasgist')).length;   // 操作、字型不寫提要
      const vis = (el) => !!el && getComputedStyle(el).display !== 'none' && !!el.offsetParent, r0 = H.items[keys[0]];
      const shut = vis(r0.el.querySelector('.gist')) && !vis(r0.el.querySelector('.more')), colV = [...hp.querySelectorAll('.cols')].find(c => vis(c)), shortText = colV.innerText.length / colV.textContent.length;
      r0.el.querySelector('.moretog').click(); await sleep(20); const opened = vis(r0.el.querySelector('.more')) && !vis(r0.el.querySelector('.gist'));
      r0.el.querySelector('.moretog').click(); await sleep(20); const closed = !vis(r0.el.querySelector('.more')) && vis(r0.el.querySelector('.gist'));
      const hits = H.find('蜃'), qo = H.items.filter(r => !r.el.classList.contains('nohit') && r.el.classList.contains('hasgist')), qOpen = qo.length > 0 && qo.every(r => vis(r.el.querySelector('.more')) && r.el.classList.contains('qopen'));
      const btnWord = r0.el.querySelector('.moretog').textContent, btnHits = H.text(r0.el).indexOf(btnWord); H.find(''); await sleep(20);
      const cleared = !H.items.some(r => r.el.classList.contains('qopen'));
      const r1 = H.items[keys[5]]; H.go(r1.id); await sleep(20); const went = r1.el.classList.contains('open') && vis(r1.el.querySelector('.more')); r1.el.classList.remove('open');
      const tags = [...hp.querySelectorAll('.cols')].filter(c => /v0\.\d/.test(c.textContent)).length, kbd = hp.querySelectorAll('.gist kbd').length;
      ok('v0.9.120: every long manual entry shows a one-line gist (zh/en/ja) with the details folded under 細節; the controls and fonts stay whole; the gists sit on the right entries', tri && has === keys.length && keys.length >= 80 && !lenOk.length && !ctlGist && shut && kbd >= 20, { n: keys.length, has, lenOk, ctlGist, shut, kbd });
      ok('v0.9.120: 細節 opens an entry and 收起 folds it; a search opens the entries it finds (the 細節 button\'s own words are not searched); jumping to an entry from the contents opens it; no version tags are left in the manual', opened && closed && hits > 0 && qOpen && btnHits < 0 && cleared && went && !tags && shortText < 0.35, { opened, closed, hits, qOpen, btnWord, btnHits, cleared, went, tags, shortText });
      hp.classList.add('hidden'); await sleep(20); }
    // 非標準：上回使用者那支第三方的 Switch 類手柄（十六鍵十軸，軸 9 是帽子、閒置 1.2857）
    pads[0] = null; await sleep(120);
    ok('v0.9.74: when the pad goes away the hint bar goes back to the keyboard', PAD.cur === null && PAD.last === 'kb' && /WASD/.test(document.getElementById('keys').textContent));
    ground(); const N = mk(0, 'Wireless Gamepad (Vendor: 0e6f Product: 0193)', '', 16, 10, { 9: 1.2857 });
    await tapB(0, 1);
    ok('v0.9.74: a 0e6f「Wireless Gamepad」is read as a Nintendo layout (A on the right = button 1); its idle hat (1.2857) does not walk', PAD.family(N.id) === 'nintendo' && !g.keys.has('KeyD') && !g.keys.has('KeyW') && !g.keys.has('KeyS') && !g.keys.has('KeyA'));
    { const x0 = p.x; N.axes[9] = -0.4286; await sleep(600); N.axes[9] = 1.2857; await sleep(120);
      ok('v0.9.74: the hat axis (−0.43 = east) walks east — the thing the v0.15–v0.26 pad code missed', p.x > x0, p.x - x0);
      ground(); const y0 = p.y; N.axes[9] = 3.2857; await sleep(60); N.axes[9] = 0.1429; await sleep(500); N.axes[9] = 3.2857; await sleep(120);
      ok('v0.9.74: a hat that idles at 3.2857 works the same (0.14 = south)', p.y > y0, p.y - y0); N.axes[9] = 1.2857;
      ground(); face(0, 1); w.set(T().x, T().y, '木'); bt(0, 1, true); await sleep(90); const e1 = g.keys.has('KeyE'); bt(0, 1, false); await sleep(90); g.action = null; w.set(T().x, T().y, '草');
      ok('v0.9.74: on the Nintendo layout button 1 (A, on the right) is E', e1);
      // v0.9.79：這支的左搖桿（軸 0／1）還沒動過——十字鍵（帽子）照舊走路，提示列與讀數都說；一推軸 0，走路歸左搖桿，帽子改成另作他用
      const kt0 = document.getElementById('keys').textContent, rd0 = PAD.readout();
      ok('v0.9.79: until this pad\'s left stick is seen, the d-pad (hat) keeps walking and the hint bar and readout say why', /十字鍵 走/.test(kt0) && /左搖桿：還沒讀到/.test(rd0), { kt0: kt0.slice(0, 40), rd0: (rd0.match(/左搖桿：[^\n]*/) || [''])[0].slice(0, 40) });
      ground(); const sx = p.x; N.axes[0] = 1; await sleep(600); N.axes[0] = 0; await sleep(150);
      const tile0 = g.renderer.tile, hx = p.x; N.axes[9] = -0.4286; await sleep(400); N.axes[9] = 1.2857; await sleep(150); const zin = g.renderer.tile; g.renderer.tile = tile0;
      ok('v0.9.79: once axis 0 moves the left stick walks, and from then on the hat is the d-pad\'s other uses (east zooms in instead of stepping)', p.x > sx && p.x === hx && zin === Math.min(56, tile0 + 4) && /左搖桿：讀得到/.test(PAD.readout()) && /左搖桿 走/.test(document.getElementById('keys').textContent), { walked: p.x - sx, hx, now: p.x, tile0, zin }); }
      { // v0.9.80：使用者那支（十字鍵是帽子軸、RS 是鍵 11）：按 RS 換成選裝備，帽子往東換下一格、人不動；再按回到走路
        ground(); const keepB = p.bag, keepS = p.sel; p.bag = [{ n: '木', c: 1 }, { n: '石', c: 1 }, { n: '草', c: 1 }]; p.sel = 0; g.barSig = ''; g.buildBag();
        bt(0, 11, true); await sleep(160); bt(0, 11, false); await sleep(140); const x0 = p.x;
        N.axes[9] = -0.4286; await sleep(160); N.axes[9] = 1.2857; await sleep(140); const s1 = p.sel, eq = PAD.equip;
        bt(0, 11, true); await sleep(160); bt(0, 11, false); await sleep(140);
        ok('v0.9.80: on the third-party Switch 2 pad (hat d-pad, RS = button 11) RS switches to choosing gear and the hat east steps the bag slot without walking; RS again goes back', eq && s1 === 1 && p.x === x0 && !PAD.equip, { eq, s1, dx: p.x - x0 });
        p.bag = keepB; p.sel = keepS; g.barSig = ''; g.buildBag(); }
    { const V = mk(1, 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'standard', 17, 4), cur0 = PAD.cur;
      // 按住 160 毫秒、等到真的暫停／恢復再驗（v0.9.78：80 毫秒在每秒二十幾格時會漏讀，後面跟著連帶失敗）；兩支各算一下的話會暫停又恢復，等不到暫停
      bt(0, 9, true); bt(1, 9, true); await sleep(160); bt(0, 9, false); bt(1, 9, false); await until(() => g.userPaused, 1500); await sleep(120);
      const once = g.userPaused; bt(0, 9, true); bt(1, 9, true); await sleep(160); bt(0, 9, false); bt(1, 9, false); await until(() => !g.userPaused, 1500); await sleep(120);
      ok('v0.9.74: two pads that press together (Steam\'s virtual one and the real one) count once: ＋ pauses once, again resumes; it keeps reading the first', once && !g.userPaused && PAD.cur === cur0, { once, paused: g.userPaused, cur: PAD.cur });
      await tapB(1, 1); ok('v0.9.74: pressing only the other pad switches to it', PAD.cur === '1|' + V.id, PAD.cur); if (vis('padmenu')) PAD.closeMenu();
      pads[1] = null; await sleep(120); await tapB(0, 1); if (vis('padmenu')) PAD.closeMenu(); await sleep(60); }
    { PAD.openPadset(); await sleep(100); document.getElementById('padset-learn').click(); await sleep(400);
      const m1 = document.getElementById('padset-msg').textContent;
      N.axes[4] = 0.95; await sleep(520); N.axes[4] = 0; await sleep(420); N.axes[3] = 0.9; await sleep(520); N.axes[3] = 0; await sleep(420);
      for (const k of [2, 3, 0, 1]) { bt(0, k, true); await sleep(90); bt(0, k, false); await sleep(420); }
      const cfg = JSON.parse(localStorage.getItem('xieyi.pad2') || '{}'), m = cfg.pads && cfg.pads[N.id];
      ok('v0.9.74: 教一遍 (six steps) learns the stick axes (4 right, 3 down) and A B X Y (2 3 0 1), and stores them for that pad', /1／6/.test(m1) && !!m && JSON.stringify(m.lx) === '[4,1]' && JSON.stringify(m.ly) === '[3,1]' && m.a === 2 && m.b === 3 && m.x === 0 && m.y === 1, { m1, m });
      bt(0, 3, true); await sleep(90); bt(0, 3, false); await sleep(120);
      ok('v0.9.74: after learning, the learned B (button 3) closes the 手柄 page', hidden('padset'));
      ground(); const x0 = p.x; N.axes[4] = 0.95; await sleep(600); N.axes[4] = 0; await sleep(120);
      ok('v0.9.74: the learned stick axis walks', p.x > x0, p.x - x0);
      PAD.openPadset(); await sleep(60); document.getElementById('padset-reset').click(); PAD.closePadset();
      ok('v0.9.74: 改回預設 forgets what was learned', !(JSON.parse(localStorage.getItem('xieyi.pad2') || '{}').pads || {})[N.id]);
      PAD.openPadset(); await sleep(60); document.querySelector('#padset-layout [data-lay="xbox"]').click(); await sleep(60);
      ok('v0.9.74: the layout can be set by hand (Xbox: A at the bottom = button 0)', PAD.family(N.id) === 'xbox' && /Xbox 布局/.test(document.getElementById('padset-live').textContent));
      document.querySelector('#padset-layout [data-lay="auto"]').click(); PAD.closePadset(); }
    pads[0] = null; await sleep(150); g.keys.clear(); g.action = null; calm();
    ok('v0.9.74: with the pads gone nothing is left held, and the keyboard hint bar is back', PAD.cur === null && !g.keys.size && /WASD/.test(document.getElementById('keys').textContent) && hidden('padmenu') && hidden('padset'));
    try { localStorage.removeItem('xieyi.pad2'); } catch (e) { /* 無痕 */ } }
  // ============ 拆人造的東西先問一聲；烤肉烤蛇回血 ============
  calm(); g.ents.list = g.ents.list.filter(e => e.tame || U.cheb(e.x, e.y, p.x, p.y) > 12);   // v0.8.25：先把附近的獸請走，免得剛好有隻虎站在面前，E 成了打虎（測試曾因此連錯十幾項）
  { face(0, 1); w.set(T().x, T().y, '燈'); unarm(); g.action = null; const lampAt = T();
    g.keys.add('KeyE'); g.pressGather();
    ok('E on a placed lamp asks first: popup up, world paused, no gather started, held E dropped', !hidden('takeask') && g.paused && !!g.takeAsk && !g.action && !g.keys.has('KeyE') && document.getElementById('takeask-text').textContent.indexOf('燈') >= 0);
    await press('KeyN', 20);
    ok('N keeps it: popup closed, lamp still there, world running', hidden('takeask') && !g.paused && w.get(lampAt.x, lampAt.y) === '燈');
    g.pressGather(); await press('KeyY', 20); await until(() => !g.action, 4000);
    ok('Y takes it down', w.get(lampAt.x, lampAt.y) === '白' && g.count('燈') >= 1, [w.get(lampAt.x, lampAt.y), g.count('燈')]);
    w.set(T().x, T().y, '木'); g.action = null; g.pressGather();
    ok('a tree is not man-made: no question, gathering starts at once', hidden('takeask') && !!g.action); g.action = null; w.set(T().x, T().y, '草');
    w.set(T().x, T().y, '偶'); g.pressGather(); const sText = document.getElementById('takeask-text').textContent; document.getElementById('takeask-no').click();
    ok('the scarecrow question mentions losing its days; the button says no', sText.indexOf('重計') >= 0 && hidden('takeask') && w.get(T().x, T().y) === '偶'); w.set(T().x, T().y, '草');
    const hp0 = 50; p.hp = hp0; g.addItem('烤肉', 1); hold('烤肉'); g.useItem();
    ok('烤肉 heals 10', Math.round(p.hp) === hp0 + 10, p.hp);
    p.hp = hp0; g.addItem('烤蛇', 1); hold('烤蛇'); g.useItem();
    ok('烤蛇 heals 8', Math.round(p.hp) === hp0 + 8, p.hp);
    p.hp = p.hpMax - 3; g.addItem('烤肉', 1); hold('烤肉'); g.useItem();
    ok('healing never passes the max', Math.round(p.hp) === p.hpMax); p.hp = p.hpMax;
    // 錦囊用滿八個：製作欄標「已用完」、鈕灰掉、再造被拒
    const pch0 = p.pouches; p.pouches = 8; g.craftCat = '全部'; g.buildCraft();
    const prow = [...document.querySelectorAll('#craft-list .recipe')].find(r => r.textContent.indexOf('錦囊') >= 0);
    ok('with eight pouches used the craft row says 已用完 and its button is disabled', !!prow && prow.textContent.indexOf('已用完') >= 0 && prow.classList.contains('cant') && prow.querySelector('button').disabled, prow && prow.textContent.slice(0, 40));
    g.addItem('麻布', 3); g.addItem('棉', 2); p.sta = 100; const pc0 = g.count('錦囊'); g.craft('pouch');
    ok('crafting a ninth pouch is refused', g.count('錦囊') === pc0 && g.count('麻布') >= 3 && g.msgText.indexOf('都用了') >= 0);
    g.addItem('錦囊', 1); hold('錦囊'); g.msgText = ''; g.msgUntil = 0; g.hudSig = ''; g.updateHUD();   // 清掉剛才的回饋訊息，提示列才會寫面前與手上的東西
    ok('the hint for a pouch in hand says they are all used', document.getElementById('msg').textContent.indexOf('已用完八個') >= 0, document.getElementById('msg').textContent.slice(0, 80));
    p.pouches = 1; g.buildCraft(); const prow2 = [...document.querySelectorAll('#craft-list .recipe')].find(r => r.textContent.indexOf('錦囊') >= 0);
    ok('with fewer used the row is craftable again', !!prow2 && prow2.textContent.indexOf('已用完') < 0 && !prow2.querySelector('button').disabled);
    // v0.6.10：已用的加囊裡的湊滿八個就不給織；囊裡那幾個照樣用得掉
    g.removeItem('錦囊', 9); p.pouches = 5; g.addItem('錦囊', 3); g.addItem('麻布', 3); g.addItem('棉', 2); p.sta = 100; g.buildCraft();
    const prow3 = [...document.querySelectorAll('#craft-list .recipe')].find(r => r.textContent.indexOf('錦囊') >= 0); g.msgText = ''; g.craft('pouch');
    ok('v0.6.10: five used + three carried = eight: no more weaving (row says 已夠八個), the cloth stays', g.count('錦囊') === 3 && g.count('麻布') >= 3 && g.msgText.indexOf('湊滿八個') >= 0 && !!prow3 && prow3.textContent.indexOf('已夠八個') >= 0 && prow3.querySelector('button').disabled, [g.count('錦囊'), g.msgText]);
    hold('錦囊'); g.useItem(); hold('錦囊'); g.useItem(); hold('錦囊'); g.useItem();
    ok('v0.6.10: …and the three carried ones can all still be used, up to eight', p.pouches === 8 && g.count('錦囊') === 0 && g.slots() === 32 && g.toolSlots() === 14, p.pouches);
    g.removeItem('錦囊', 9); p.pouches = 6; g.buildCraft(); g.msgText = ''; g.craft('pouch');
    ok('v0.6.10: six used and none carried: a seventh can be woven now', g.count('錦囊') === 1, g.msgText);
    p.pouches = pch0; g.removeItem('錦囊', 9); g.removeItem('麻布', 9); g.removeItem('棉', 9); g.barSig = ''; g.buildBag();
    // 重磨遞增：同一把 1、2、4、8、8；換一把從 1 起
    g.addItem('石劍', 1); const rsw = tool('石劍'); rsw.rg = 0; hold('石劍'); g.removeItem('石子', 99); g.addItem('石子', 30); p.sta = 100; p.food = 100;
    const costs = []; for (let i = 0; i < 5; i++) { const c0 = g.count('石子'); rsw.dur = 3; g.craft('regrind'); costs.push(c0 - g.count('石子')); }
    ok('regrinding the same tool costs 1, 2, 4, 8, 8 pebbles', costs.join(',') === '1,2,4,8,8' && rsw.rg === 5 && rsw.dur === 40, costs);
    g.buildCraft(); const rrow = [...document.querySelectorAll('#craft-list .recipe')].find(r => r.textContent.indexOf('重磨') >= 0);
    ok('the craft row shows the next cost for the tool in hand (6th: 8)', !!rrow && rrow.textContent.indexOf('第 6 次：石子 8') >= 0 && rrow.textContent.indexOf('石子 7/8') >= 0, rrow && rrow.textContent.slice(0, 80));
    g.removeItem('石子', 99); g.addItem('石子', 7); rsw.dur = 3; g.craft('regrind');
    ok('seven pebbles are not enough for an eight-pebble regrind', rsw.dur === 3 && g.count('石子') === 7 && g.msgText.indexOf('材料未備') >= 0);
    g.addItem('石鎬', 1); const rpk = tool('石鎬'); rpk.rg = 0; hold('石鎬'); rpk.dur = 3; g.craft('regrind');
    ok('another tool starts at one pebble again', rpk.dur === 40 && g.count('石子') === 6 && rpk.rg === 1);
    g.save(); const svr = JSON.parse(localStorage.getItem('xieyi.live')); const savedSword = (svr.player.tools || []).concat(svr.player.bag || []).find(x => x.n === '石劍');
    ok('the regrind count is saved with the tool', !!savedSword && savedSword.rg === 5);
    g.removeItem('石子', 99); p.tools = p.tools.filter(x => x !== rsw && x !== rpk); p.tool = -1; g.barSig = ''; g.buildBag(); }
  // ============ 舊布當柴、舊鐵熔回鐵 ============
  calm();
  { face(0, 1); w.set(T().x, T().y, '灶'); for (const [k] of w.stoves) w.stoves.set(k, 0); const sx = T().x, sy = T().y;
    g.addItem('布甲', 1); g.addItem('鐵甲', 1); g.addItem('鎢鋼盔', 1); g.addItem('鋼劍', 1); g.addItem('石刀', 1); const iron0 = g.count('鐵'), w0 = g.count('鎢鋼');
    g.pressPlace();
    const fuelBtn = document.querySelector('#stove-fuel button[data-fuel="布甲"]');
    ok('an old cloth vest is listed as fuel worth 50 breaths', !!fuelBtn && fuelBtn.textContent.indexOf('+50 息') >= 0, fuelBtn && fuelBtn.textContent);
    const meltBefore = document.querySelector('#stove-cook button[data-melt="鐵甲"]');
    ok('iron armour is listed under 熔 but greyed while the stove is cold; a stone knife is not listed', !!meltBefore && meltBefore.disabled && !document.querySelector('#stove-cook button[data-melt="石刀"]'));
    fuelBtn.click();
    ok('burning the vest lights the stove for 50 breaths and the vest is gone', w.stoveLit(sx, sy) && Math.abs(w.stoveFuel(sx, sy) - 50) < 1.5 && g.count('布甲') === 0, w.stoveFuel(sx, sy));
    document.querySelector('#stove-cook button[data-melt="鐵甲"]').click();
    ok('melting 鐵甲 gives two iron (half of five, rounded down)', g.count('鐵') === iron0 + 2 && g.count('鐵甲') === 0);
    document.querySelector('#stove-cook button[data-melt="鋼劍"]').click();
    ok('a steel sword from the tool bar melts into one iron', g.count('鐵') === iron0 + 3 && !tool('鋼劍'));
    document.querySelector('#stove-cook button[data-melt="鎢鋼盔"]').click();
    ok('a tungsten helm melts into one tungsten steel', g.count('鎢鋼') === w0 + 1 && g.count('鎢鋼盔') === 0);
    ok('nothing left to melt: the 熔 buttons are gone, the knife stays', !document.querySelector('#stove-cook button[data-melt]') && !!tool('石刀'));
    g.closeStove(); w.set(sx, sy, '草'); g.removeItem('鐵', 99); g.removeItem('鎢鋼', 99); p.tools = p.tools.filter(x => x.n !== '石刀'); p.tool = -1; g.barSig = ''; g.buildBag(); }
  // ============ 新的燃料表、上限 999、灶的四格柴架（v0.5.1） ============
  calm();
  { face(0, 1); const sx = T().x, sy = T().y, key = sx + ',' + sy; w.set(sx, sy, '灶'); w.stoves.set(key, 0); w.shelves.delete(key);
    ok('fuel values: coal 150, grass 30, fruit 45, wood 105, cotton 75, refined coal 900; hemp 70, bamboo 60, old cloth 50; stone burns not', g.fuelOf('煤') === 150 && g.fuelOf('草') === 30 && g.fuelOf('果') === 45 && g.fuelOf('木') === 105 && g.fuelOf('棉') === 75 && g.fuelOf('精煤') === 900 && g.fuelOf('麻') === 70 && g.fuelOf('竹') === 60 && g.fuelOf('布甲') === 50 && g.fuelOf('石') === 0);
    g.removeItem('木', 999); g.removeItem('草', 999); g.removeItem('精煤', 99); g.removeItem('煤', 99); g.addItem('木', 70); g.addItem('草', 5); g.addItem('精煤', 2);
    g.pressPlace();
    ok('the stove panel shows four empty shelf slots', !hidden('stove') && document.querySelectorAll('#stove-shelf .shelfslot.empty').length === 4);
    const shelf = () => w.shelf(sx, sy).map(x => x.n + x.c).join(',');
    document.querySelector('#stove-fuel button[data-store="木"]').click();
    ok('「存」 moves the whole stack of wood onto the shelf: 64 in one slot, 6 in the next', shelf() === '木64,木6' && g.count('木') === 0, shelf());
    document.querySelector('#stove-fuel button[data-store="草"]').click(); document.querySelector('#stove-fuel button[data-store="精煤"]').click();
    ok('four slots filled: wood, wood, grass, refined coal', shelf() === '木64,木6,草5,精煤2' && document.querySelectorAll('#stove-shelf button.shelfslot').length === 4, shelf());
    g.addItem('煤', 3); g.buildStove(); g.msgText = ''; document.querySelector('#stove-fuel button[data-store="煤"]').click();
    ok('a fifth kind does not fit on the shelf', g.count('煤') === 3 && g.msgText.indexOf('滿了') >= 0, g.msgText);
    document.querySelector('#stove-shelf button[data-shelf="0"]').click();
    ok('clicking a shelf slot burns one: +105, 63 wood left', Math.abs(w.stoveFuel(sx, sy) - 105) < 0.5 && shelf() === '木63,木6,草5,精煤2', [w.stoveFuel(sx, sy), shelf()]);
    g.msgText = ''; document.querySelector('#stove-shelf button[data-shelf="3"]').click();
    ok('refined coal (+900) on top of 105 would pass the 999 cap: refused, nothing wasted', Math.abs(w.stoveFuel(sx, sy) - 105) < 0.5 && shelf().indexOf('精煤2') >= 0 && g.msgText.indexOf('999') >= 0, [w.stoveFuel(sx, sy), g.msgText]);
    w.stoves.set(key, 90); g.buildStove(); document.querySelector('#stove-shelf button[data-shelf="3"]').click();
    ok('with room for it, it burns: 90 + 900 = 990', Math.abs(w.stoveFuel(sx, sy) - 990) < 0.5 && shelf().indexOf('精煤1') >= 0, [w.stoveFuel(sx, sy), shelf()]);
    ok('coal from the bag is refused too when it would pass the cap', g.stoveFuel('煤') === false && g.count('煤') === 3);
    w.addFuel(sx, sy, 500); ok('the fire never stores more than 999', w.stoveFuel(sx, sy) === 999, w.stoveFuel(sx, sy));
    g.closeStove(); g.save(); const svs = JSON.parse(localStorage.getItem('xieyi.live'));
    ok('the save keeps the shelf', JSON.stringify(svs.world.shelves[key]) === JSON.stringify([['木', 63], ['木', 6], ['草', 5], ['精煤', 1]]), svs.world.shelves[key]);
    w.shelves.delete(key); g.load(svs); ok('and loading brings it back', shelf() === '木63,木6,草5,精煤1', shelf());
    hold('石鎬'); g.action = null; p.sta = 50; g.msgText = ''; g.pressGather();
    ok('dismantling asks first and says the shelf goes with the stove', !hidden('takeask') && document.getElementById('takeask-text').textContent.indexOf('柴架上 4 格') >= 0, document.getElementById('takeask-text').textContent);
    takeYes(); await until(() => !g.action, 4000);
    const carried = p.bag.find(x => x.n === '灶' && x.store);
    ok('the stove comes back carrying its shelf', w.get(sx, sy) !== '灶' && !!carried && carried.store.map(x => x.n + x.c).join(',') === '木63,木6,草5,精煤1' && !w.shelves.has(key), [w.get(sx, sy), carried && carried.store]);
    p.sel = p.bag.indexOf(carried); g.pressPlace();
    ok('placed again, the shelf is still there', w.get(sx, sy) === '灶' && shelf() === '木63,木6,草5,精煤1' && !p.bag.includes(carried), [w.get(sx, sy), shelf()]);
    w.set(sx, sy, '草'); ok('when the stove is gone the shelf goes with it', !w.shelves.has(key));
    g.removeItem('煤', 99); g.removeItem('木', 999); g.removeItem('灶', 9); }
  // ============ v0.8.15：鼎也有四格柴架；面前是灶、鼎，不管手上拿什麼，F 都先開它，轉開了才處理手上的東西 ============
  { calm(); face(0, 1); const sx = T().x, sy = T().y, key = sx + ',' + sy; w.set(sx, sy, '鼎'); w.stoves.set(key, 0); w.shelves.delete(key);
    const msg = () => document.getElementById('msg').textContent, shelf = () => w.shelf(sx, sy).map(x => x.n + x.c).join(',');
    g.removeItem('木', 999); g.removeItem('煤', 99); g.addItem('木', 10); g.addItem('布甲', 1); hold('布甲'); const worn0 = p.worn['甲'];
    g.msgUntil = 0; await until(() => /開鼎/.test(msg()), 1500);
    ok('v0.8.15: holding armour and facing a 鼎, the hint says F opens the 鼎, not 穿上', /開鼎/.test(msg()) && !/穿上/.test(msg()), msg());
    g.pressPlace();
    ok('v0.8.15: …and F opens the 鼎 panel; the armour stays in the bag; the 鼎 has four empty shelf slots', !hidden('ding') && g.count('布甲') === 1 && p.worn['甲'] === worn0 && document.querySelectorAll('#ding-shelf .shelfslot.empty').length === 4);
    document.querySelector('#ding-fuel button[data-store="木"]').click();
    ok('v0.8.15: 「存」 puts the whole stack of wood on the 鼎 shelf', shelf() === '木10' && g.count('木') === 0, shelf());
    document.querySelector('#ding-shelf button[data-shelf="0"]').click();
    ok('v0.8.15: clicking the 鼎 shelf burns one: +105, nine left', Math.abs(w.stoveFuel(sx, sy) - 105) < 0.5 && shelf() === '木9' && /鼎下的火/.test(g.msgText), [w.stoveFuel(sx, sy), shelf(), g.msgText]);
    g.closeDing(); g.save(); const svd = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
    ok('v0.8.15: the save keeps the 鼎 shelf', JSON.stringify(svd.world.shelves[key]) === JSON.stringify([['木', 9]]), svd.world.shelves[key]);
    hold('石鎬'); g.action = null; p.sta = 50; g.pressGather();
    ok('v0.8.15: taking the 鼎 down asks first and says its shelf goes with it', !hidden('takeask') && document.getElementById('takeask-text').textContent.indexOf('柴架上 1 格') >= 0, document.getElementById('takeask-text').textContent);
    takeYes(); await until(() => !g.action, 4000);
    const carried = p.bag.find(x => x.n === '鼎' && x.store);
    ok('v0.8.15: the 鼎 comes back carrying its shelf', w.get(sx, sy) !== '鼎' && !!carried && carried.store.map(x => x.n + x.c).join(',') === '木9' && !w.shelves.has(key), [w.get(sx, sy), carried && carried.store]);
    p.sel = p.bag.indexOf(carried); g.pressPlace();
    ok('v0.8.15: placed again, the 鼎 shelf is still there', w.get(sx, sy) === '鼎' && shelf() === '木9' && !p.bag.includes(carried), [w.get(sx, sy), shelf()]);
    w.set(sx, sy, '灶'); hold('布甲'); g.pressPlace();
    ok('v0.8.15: facing a 灶 with armour in hand, F opens the 灶 too', !hidden('stove') && g.count('布甲') === 1); g.closeStove();
    face(1, 0); w.set(T().x, T().y, '草'); hold('布甲'); g.pressPlace();
    ok('v0.8.15: turned away from it, F wears the armour', !!p.worn['甲'] && p.worn['甲'].n === '布甲' && hidden('ding') && hidden('stove'));
    g.takeOff('甲'); g.removeItem('布甲', 9); w.set(sx, sy, '草'); g.removeItem('鼎', 9); g.removeItem('木', 99); }
  // ============ v0.8.15 自查：裝著東西的櫃、灶、鼎不被當成空位、不在荷包小囊裡丟了內容；玄武鎖命時溺水，鎖照樣倒數 ============
  { calm(); const bag0 = p.bag, sel0 = p.sel; p.bag = [{ n: '鼎', c: 1, store: [{ n: '木', c: 9 }] }]; while (g.bagUsed() < g.slots()) p.bag.push({ n: '石', c: 64 });
    ok('v0.8.15 自查: a full bag whose only 鼎 carries its shelf has no room for another 鼎 (it used to count as a stack with room)', g.canAdd('鼎', 1) === false && g.canAdd('櫃', 1) === false);
    p.bag = []; const bk = U.key(p.x + 2, p.y + 2), bt = w.get(p.x + 2, p.y + 2); w.set(p.x + 2, p.y + 2, '包'); w.bags.set(bk, [{ n: '櫃', c: 1, store: [{ n: '石', c: 3 }] }, { n: '鼎', c: 1, store: [{ n: '煤', c: 2 }] }]);
    g.pickBag({ x: p.x + 2, y: p.y + 2 });
    const ch9 = p.bag.find(x => x.n === '櫃'), dg9 = p.bag.find(x => x.n === '鼎');
    ok('v0.8.15 自查: picking up a 荷包 gives back the 櫃 with its things and the 鼎 with its shelf', !!ch9 && !!ch9.store && ch9.store[0].n === '石' && !!dg9 && !!dg9.store && dg9.store[0].n === '煤', p.bag);
    const at9 = g.dropSack([{ n: '鼎', c: 1 }, { n: '鼎', c: 1, store: [{ n: '木', c: 4 }] }], true);
    const sk9 = [...w.bags.entries()].find(([k, v]) => v.some(x => x.n === '鼎' && x.store && x.store[0].c === 4));
    ok('v0.8.15 自查: a 小囊 does not fold a 鼎 that carries its shelf into a plain one', !!sk9 && sk9[1].filter(x => x.n === '鼎').length === 2, sk9 && sk9[1]);
    if (sk9) { const [sx9, sy9] = U.unkey(sk9[0]); w.set(sx9, sy9, '草'); }
    w.set(p.x + 2, p.y + 2, bt); p.bag = bag0; p.sel = sel0; g.barSig = '';
    const plank = g.count('木板'); g.removeItem('木板', 999); p.swimming = true; p.swimT = 0; p.trialLockT = 5; p.hp = 50; g.updateStats(1);
    ok('v0.8.15 自查: drowning while 玄武 holds your life — you live, and the lock still counts down', !p.dead && p.hp >= 1 && Math.abs(p.trialLockT - 4) < 0.01, [p.trialLockT, p.hp, p.dead]);
    p.swimming = false; p.swimT = 60; p.trialLockT = 0; p.hp = 100; if (plank) g.addItem('木板', plank); }
  // 飽暖力都九成以上：愜意慢慢回（v0.5.1）
  { calm(); const m = g.mult(); p.food = 95; p.warm = 95; p.sta = p.staMax; p.san = 50; g.sanAcc = 0; g.updateStats(1);
    ok('with food, warmth and stamina all at 90% or more, 愜意 creeps up (0.1 × the courage multiplier × 3/4 a second, v0.9.100)', g.content() && Math.abs(p.san - (50 + 0.1 * m * g.paceK())) < 0.01, [p.san, m]);
    p.food = 85; p.san = 50; g.sanAcc = 0; g.updateStats(1);
    ok('one of them below 90% and it drains as usual', !g.content() && p.san < 50, p.san);
    p.food = 100; p.warm = 100; p.san = 100; }
  // ============ 彈弓、台與階、囊滿時烤不吞（v0.5.2） ============
  { calm(); const X = p.x, Y = p.y, area = [];
    for (let dx = -2; dx <= 11; dx++) for (let dy = -3; dy <= 3; dy++) { const x = X + dx, y = Y + dy; area.push([x, y, w.raw(x, y)]); if (dx || dy) w.set(x, y, '土'); }
    g.ents.list = g.ents.list.filter(e => '鹿虎豹狼蛇蛛蟾鷹龜蜃魚'.indexOf(e.type) < 0); p.cour = 0;
    for (const k of ['襯', '褲', '甲', '盔', '靴', '帽']) if (p.worn[k]) g.takeOff(k);
    const tAt = (x, y) => { p.x = p.rx = x; p.y = p.ry = y; };
    g.removeItem('木', 999); g.removeItem('麻', 99); g.addItem('木', 2); g.addItem('麻', 3); p.sta = 100; g.craft('sling');
    const sl = tool('彈弓');
    ok('a slingshot is two wood and three hemp; it goes to the tool bar with 80 durability', !!sl && sl.dur === 80 && g.count('麻') === 0 && g.count('木') === 0);
    p.tool = p.tools.indexOf(sl); face(1, 0);
    const tg = g.ents.add('虎', X + 8, Y, { moveT: 99, calm: 99 });
    ok('aiming east, the tiger eight tiles away is the target', g.slingTarget() === tg);
    face(-1, 0); ok('facing west there is nothing to shoot', g.slingTarget() === null); face(1, 0);
    tg.x = tg.rx = X + 10; ok('ten tiles is out of range', g.slingTarget() === null);
    tg.x = tg.rx = X + 9; ok('nine is in range', g.slingTarget() === tg);
    tg.x = tg.rx = X + 8;
    g.removeItem('石子', 999); g.msgText = ''; p.atkT = 0; g.action = null; g.pressGather();
    ok('no pebbles, no shot', tg.hp === 300 && g.msgText.indexOf('石子') >= 0, g.msgText);
    g.addItem('石子', 5); p.atkT = 0; p.sta = 50; g.msgText = ''; g.pressGather();
    ok('E shoots a pebble: 6 damage (5.1 on a tiger’s hide, v0.9.33), one pebble and one durability spent, the tiger is provoked', Math.abs(tg.hp - 294.9) < 1e-9 && g.count('石子') === 4 && sl.dur === 79 && tg.provoked > 19 && p.sta < 50 && g.msgText.indexOf('七格內') >= 0, [tg.hp, g.count('石子'), sl.dur, tg.provoked, g.msgText]);
    p.atkT = 0.5; g.pressGather(); ok('the next shot waits 0.8 s', Math.abs(tg.hp - 294.9) < 1e-9 && g.count('石子') === 4);
    tg.moveT = 0; g.ents.update(0.01, g);
    ok('provoked but eight tiles away: it does not charge', tg.moveT >= 0.5, tg.moveT);
    tg.x = tg.rx = X + 6; tg.moveT = 0; const lk = w.raw(X + 6, Y + 1); w.set(X + 6, Y + 1, '燈'); g.ents.update(0.01, g);
    ok('within seven it charges straight at you, lamp or no lamp, by day', Math.abs(tg.moveT - 0.22) < 1e-6 && U.cheb(tg.x, tg.y, p.x, p.y) === 5, [tg.moveT, U.cheb(tg.x, tg.y, p.x, p.y)]);
    w.set(X + 6, Y + 1, lk);
    const quiet = g.ents.add('虎', X + 6, Y - 2, { moveT: 0, calm: 0 }); g.ents.update(0.01, g);
    ok('an unprovoked tiger six tiles off by day does not', quiet.moveT >= 0.5, quiet.moveT); g.ents.remove(quiet);
    tg.x = tg.rx = X + 8; tg.y = tg.ry = Y; w.set(X + 4, Y, '磚');
    ok('a brick wall in between blocks the shot', g.slingTarget() === null);
    // 台與階
    g.removeItem('磚', 999); g.removeItem('石', 999); g.addItem('磚', 8); g.addItem('石', 6); p.sta = 100; p.food = 5; g.msgText = ''; g.craft('platform');
    ok('a 台 costs food as well: too hungry, refused', g.count('台') === 0 && g.msgText.indexOf('太餓') >= 0, g.msgText);
    p.food = 50; g.craft('platform'); g.craft('steps');
    ok('台: six bricks, four stones, 12 stamina, 8 food; 階: two bricks, two stones, 6 stamina, 4 food', g.count('台') === 1 && g.count('階') === 1 && g.count('磚') === 0 && g.count('石') === 0 && Math.abs(p.food - 38) < 0.5 && p.sta === 82, [p.food, p.sta]);
    g.craftCat = '全部'; g.buildCraft(); const prow = [...document.querySelectorAll('#craft-list .recipe')].find(r => r.textContent.indexOf('台') === 0 || r.querySelector('b') && r.querySelector('b').textContent.indexOf('台') === 0);
    ok('the craft row shows the food cost', !!prow && prow.textContent.indexOf('飽 8') >= 0, prow && prow.textContent);
    face(1, 0); hold('階'); g.pressPlace(); w.set(X + 2, Y, '台');
    ok('the 階 is placed like any building', w.get(X + 1, Y) === '階' && g.count('階') === 0);
    ok('v0.6.8: beasts may stand on 階 and 台, but come onto the 台 only from a 階 or 台', g.ents.canStand('虎', X + 2, Y, true) && g.ents.canStand('狼', X + 1, Y, true) && !g.ents.climbOk({ x: X + 2, y: Y + 1 }, X + 2, Y) && g.ents.climbOk({ x: X + 1, y: Y }, X + 2, Y));
    { const wf = g.ents.add('牛', X + 1, Y, { moveT: 1, calm: 99 }); g.ents.update(0.3, g); const onStair = wf.moveT;
      ok('v0.6.8: a beast on the 階 steps half again as slowly (its move timer runs at two thirds)', Math.abs(onStair - (1 - 0.3 / 1.5)) < 1e-6, onStair); g.ents.remove(wf); }
    tAt(X + 2, Y + 1); ok('from the ground you cannot step onto the 台', !g.pass(X + 2, Y));
    tAt(X + 1, Y); ok('from the 階 you can', g.pass(X + 2, Y));
    p.moveT = 0; g.tryStep(1, 0); ok('and you walk up onto it', p.x === X + 2 && w.get(p.x, p.y) === '台', [p.x - X, w.get(p.x, p.y)]);
    ok('from the 台 you can jump down anywhere', g.pass(X + 2, Y + 1));
    face(1, 0); tg.x = tg.rx = X + 9; ok('on the 台 a pebble flies over the wall', g.slingTarget() === tg);
    tg.x = tg.rx = X + 3; tg.hp = 300; tg.slowT = 0; p.hp = 100; p.hurtT = 0; p.hitWin = { start: -99, n: 0 }; g.hit(tg, 20);
    ok('a beast pouncing at you on the 台 hits its edge: −30 (a tenth of 300) and slowed for 5 s', tg.hp === 270 && tg.slowT === 5 && p.hp < 100, [tg.hp, tg.slowT, p.hp]);
    tg.moveT = 1; tg.atk = 1; g.ents.update(0.2, g);
    ok('slowed: its move and pounce timers run at half speed', Math.abs(tg.moveT - 0.9) < 1e-6 && Math.abs(tg.atk - 0.9) < 1e-6, [tg.moveT, tg.atk]);
    const sn = g.ents.add('蛇', X + 2, Y + 1, { moveT: 99 }); g.bite(sn, 3); p.poisonT = 0; p.poisonPer = 0;
    ok('a snake biting you there loses 9 (a tenth of 90)', sn.hp === 81, sn.hp); g.ents.remove(sn);
    { const up = g.ents.add('狼', X + 1, Y, { moveT: 99, calm: 99 }); up.hp = 160; g.hit(up, 10);
      ok('v0.6.8: a beast that came up the 階 does not hit the platform edge', up.hp === 160, up.hp); g.ents.remove(up); p.hp = 100; }
    tAt(X, Y); tg.hp = 300; g.hit(tg, 20); ok('on the ground there is no such recoil', tg.hp === 300, tg.hp);
    g.ents.remove(tg); p.hp = 100;
    // 囊滿時：烤不了就不烤，肉不會少（v0.5.1 前烤好的會不見）；具欄裡的鋼劍熔了也要囊有地方放鐵
    face(0, 1); const sx = X, sy = Y + 1; w.set(sx, sy, '灶'); w.addFuel(sx, sy, 300);
    g.removeItem('烤肉', 99); g.removeItem('鐵', 99); g.addItem('肉', 3); g.addItem('鋼劍', 1);
    for (const n of ['土', '草', '沙', '花', '竹', '木', '石子', '棉', '麻', '鐵礦', '煤', '玻璃瓶', '麻布', '偶', '門', '床', '燈', '櫃', '扇', '蠟燭', '火把', '藥', '鎢鋼', '精煤', '龜甲', '磚', '石', '果']) { if (p.bag.length >= g.slots()) break; if (!g.has(n)) g.addItem(n, 1); }
    ok('(the bag is full)', p.bag.length === g.slots() && !!tool('鋼劍'), [p.bag.length, g.slots()]);
    g.pressPlace(); const m0 = g.count('肉'); g.msgText = ''; g.stoveCook('肉');
    ok('with a full bag the meat is not cooked away: refused, the meat is still there', g.count('肉') === m0 && g.count('烤肉') === 0 && g.msgText.indexOf('放不下') >= 0, [g.count('肉'), g.count('烤肉'), g.msgText]);
    g.msgText = ''; g.stoveMelt('鋼劍'); ok('nor is a steel sword in the tool bar melted into iron with nowhere to go', !!tool('鋼劍') && g.count('鐵') === 0 && g.msgText.indexOf('放不下') >= 0, g.msgText);
    const one = p.bag.find(x => x.c === 1 && x.n !== '肉'); g.removeItem(one.n, 1); g.stoveCook('肉');
    ok('with one slot free it cooks', g.count('烤肉') === 1 && g.count('肉') === m0 - 1);
    g.closeStove(); for (const [x, y, c] of area) w.set(x, y, c);
    trim(['木', '石', '石子', '草', '土', '磚', '孤帆', '方舟']); p.tools = p.tools.filter(x => x.n !== '彈弓' && x.n !== '鋼劍'); p.tool = p.tools.length ? 0 : -1; g.barSig = ''; g.buildBag(); tAt(X, Y); }
  // 一山不容二虎：兩隻虎相距至少十二格（v0.5.2）
  { calm(); setDay(0.93); const X = p.x + 20, Y = p.y, area = [];
    for (let dx = -2; dx <= 18; dx++) for (let dy = -3; dy <= 3; dy++) { const x = X + dx, y = Y + dy; area.push([x, y, w.raw(x, y)]); w.set(x, y, '草'); }
    g.ents.list = g.ents.list.filter(e => e.type !== '虎');
    const A = g.ents.add('虎', X, Y, { moveT: 99 }), B = g.ents.add('虎', X + 13, Y, { moveT: 99 });
    ok('no tiger may be born within twelve tiles of another', !g.ents.tigerRoom(X + 11, Y + 2) && !g.ents.tigerRoom(X + 6, Y) && g.ents.tigerRoom(X - 12, Y));   // X+6 離 A 六格、離 B 七格
    ok('a tiger thirteen away will not step to twelve-minus-one', !g.ents.tigerTooClose(B, X + 12, Y) && g.ents.tigerTooClose({ type: '虎', x: X + 12, y: Y }, X + 11, Y));
    B.x = B.rx = X + 12; for (let i = 0; i < 6; i++) { g.ents.stepTo(B, A.x, A.y, false, true); }
    ok('chasing toward the other tiger it stops at twelve', U.cheb(A.x, A.y, B.x, B.y) >= 12, U.cheb(A.x, A.y, B.x, B.y));
    B.x = B.rx = X + 5; B.y = B.ry = Y; B.moveT = 0; B.calm = 99; g.ents.update(0.01, g);
    ok('two tigers already too close: the idle one walks away', U.cheb(A.x, A.y, B.x, B.y) === 6, U.cheb(A.x, A.y, B.x, B.y));
    g.ents.remove(A); g.ents.remove(B); for (const [x, y, c] of area) w.set(x, y, c); calm(); }
  // ============ 神兵與彈弓各有專鍵（v0.5.7）：L 拿出／換神兵、P 收回；Y 拿出／收起彈弓 ============
  { calm(); const keepT = p.tools, keepB = p.bag, keepI = p.tool, keepSel = p.sel, held = () => g.activeTool() && g.activeTool().n;
    p.tools = [{ n: '石刀', c: 1, dur: 30 }, { n: '九閽鳴雷', c: 1, dur: 199 }]; p.bag = [{ n: '燭龍焚溟', c: 1, dur: 199 }, { n: '木', c: 3 }]; p.sel = 0; p.tool = 0; g.prevTool = null; g.barSig = ''; g.buildBag();
    await press('KeyL'); ok('L takes out the god weapon in the tool bar', held() === '九閽鳴雷' && g.msgText.indexOf('拿出「九閽鳴雷」') >= 0, g.msgText);
    await press('KeyL'); ok('L again switches to the other one, moving it from the bag into the tool bar', held() === '燭龍焚溟' && !p.bag.some(s => s.n === '燭龍焚溟') && p.tools.length === 3);
    await press('KeyL'); ok('and back again', held() === '九閽鳴雷');
    await press('KeyP'); ok('P puts the god weapon away: the stone knife held before is back in hand', held() === '石刀' && g.msgText.indexOf('收起「九閽鳴雷」') >= 0, g.msgText);
    await press('KeyP'); ok('v0.6.4: P with an ordinary weapon in hand cycles the weapons only (god weapons stay on L): the knife was the only one, so the hand is empty', !g.activeTool() && g.msgText.indexOf('空手') >= 0, g.msgText);
    p.tool = -1; await press('KeyL'); await press('KeyP'); ok('drawn from empty hands, P leaves them empty again', p.tool === -1 && g.msgText.indexOf('空手') >= 0, g.msgText);
    p.tool = 0; await press('KeyY'); ok('Y without a slingshot says how to make one and keeps the knife', held() === '石刀' && g.msgText.indexOf('沒有彈弓') >= 0, g.msgText);
    p.bag.push({ n: '彈弓', c: 1, dur: 80 }); g.barSig = ''; await press('KeyY'); ok('Y takes the slingshot from the bag into the hand', held() === '彈弓' && !p.bag.some(s => s.n === '彈弓'));
    await press('KeyL'); ok('L from the slingshot takes out a god weapon', held() === '九閽鳴雷');
    await press('KeyP'); ok('P puts it away back to the knife held before the slingshot', held() === '石刀');
    await press('KeyY'); const out = held(); await press('KeyY'); ok('Y twice: out, then put away back to the knife', out === '彈弓' && held() === '石刀' && g.msgText.indexOf('收起「彈弓」') >= 0, g.msgText);
    p.tools.length = 0; while (p.tools.length < g.toolSlots()) p.tools.push({ n: '石刀', c: 1, dur: 30 }); p.bag.push({ n: '彈弓', c: 1, dur: 80 }); p.tool = 0; g.barSig = '';
    await press('KeyY'); ok('with the tool bar full, Y says so and nothing changes', held() === '石刀' && p.bag.some(s => s.n === '彈弓') && g.msgText.indexOf('具欄滿了') >= 0, g.msgText);
    p.tools = keepT; p.bag = keepB; p.tool = keepI; p.sel = keepSel; g.prevTool = null; g.barSig = ''; g.buildBag(); }
  // ============ v0.6：毒蛛、龜、野豬、野牛、晝夜各半、磚擋光擋眼、窗、野牛撞磚、沼澤、製作欄的樹、各獸的聲音 ============
  { calm(); const E = g.ents, D = G.DB, X0 = p.x, Y0 = p.y, keepB = p.bag, keepT = p.tools, keepI = p.tool, mr = Math.random, tr = window.U.trueRand, area = [];
    for (const k of ['襯', '褲', '甲', '盔', '靴']) g.takeOff(k);
    const cx = 76, cy = 0, put = (x, y, c) => { area.push([x, y, w.get(x, y)]); w.set(x, y, c); };
    for (let dy = -9; dy <= 9; dy++) for (let dx = -13; dx <= 13; dx++) put(cx + dx, cy + dy, '草');
    E.list = []; p.x = cx; p.y = cy; p.rx = cx; p.ry = cy; p.bag = []; p.tools = []; p.tool = -1; p.sel = 0; g.barSig = ''; p.hp = 100;
    ok('v0.9.100: a day lasts 480 s on every difficulty (v0.6.10–v0.9.99: 420 / 360 / 300); game and world agree', DAY === 480 && ['story', 'easy', 'normal', 'hard'].every(k => XIEYI.DIFF[k].day === 480) && window.World.DAY === 480 && w.serialize().dayLen === 480, [DAY, window.World.DAY]);
    const night = (f) => { setDay(f); return g.isNight(); };
    const sd = Math.floor(w.time / DAY), sdn = window.CAL.dawn(sd), sdk = window.CAL.dusk(sd);
    ok('the day starts at midnight: night until sunrise, day until sunset, night again after (v0.9.17: sunrise and sunset follow the season at 32°N)', night(0.01) && night(sdn - 0.002) && !night(sdn + 0.002) && !night(sdk - 0.002) && night(sdk + 0.002) && night(0.99), [sd, sdn, sdk]);
    setDay(0.25); const hDawn = g.shichen(); setDay(0.75); const hDusk = g.shichen(); setDay(0.01); const hMid = g.shichen();
    ok('six o\'clock is 卯時, eighteen 酉時, the start of the day 子時 (the hours are the clock; sunrise moves with the season)', hDawn === '卯時' && hDusk === '酉時' && hMid === '子時', [hDawn, hDusk, hMid]);
    setDay(0.53);
    // 蜘蛛：十隻一隻毒蛛，見人就撲、毒是蛇的一半；其餘無毒，惹了才咬、不中毒
    Math.random = () => 0.05; const vs = E.add('蛛', cx + 1, cy, { moveT: 99 }); Math.random = () => 0.5; const hs = E.add('蛛', cx - 1, cy, { moveT: 99 }); Math.random = mr;
    const hsCalm = !E.isHostile(hs); hs.angry = true;
    ok('one spider in ten is venomous: it hunts on sight; a harmless one only once angered', vs.venom === true && hs.venom === false && E.isHostile(vs) && hsCalm && E.isHostile(hs));
    p.poisonT = 0; p.poisonPer = 0; p.biteN = 0; vs.atk = 0; E.bite(vs, g);
    ok('a venomous spider poisons at half the snake rate: 0.75 a second, for the same 9 s', p.poisonPer === 0.75 && p.poisonT === 9 && D['蛇'].bite === 1.5 && D['蛇'].venomT === 9, [p.poisonPer, p.poisonT]);
    p.poisonT = 0; p.poisonPer = 0; p.hp = 100; hs.atk = 0; E.bite(hs, g);
    ok('a harmless spider only nips for 2, no poison', p.hp === 98 && p.poisonT === 0, [p.hp, p.poisonT]);
    E.remove(vs); E.remove(hs); p.hp = 100;
    // 龜：命二百五、一步一息半；挨打往最近的海逃，快四成，下水就不見
    put(cx + 5, cy + 2, '水'); const tt = E.add('龜', cx + 2, cy + 2, { moveT: 99 });
    ok('turtles have 250 hp', tt.hp === 250 && D['龜'].hp === 250);
    hold('石劍'); g.addItem('石劍', 1); hold('石劍'); p.atkT = 0; g.attack(tt); E.update(0.01, g);
    ok('hit, the turtle heads for the nearest sea at 1.4× its pace (a step every 1.07 s)', tt.hp < 250 && tt.flee && tt.flee.x === cx + 5 && tt.flee.y === cy + 2 && Math.abs(tt.moveT - 1.5 / 1.4) < 1e-6 && tt.x === cx + 3, [tt.flee, tt.moveT, tt.x]);
    for (let i = 0; i < 60 && E.list.includes(tt); i++) E.update(0.1, g);
    ok('reaching the water it dives and is gone', !E.list.includes(tt));
    // 野豬：命二百、一撞七點五、五格內見人就衝，速度同豹
    const boar = E.add('豬', cx + 3, cy, { moveT: 0 }); E.update(0.01, g);
    ok('野豬: 200 hp, hits for 7.5, charges within five tiles at leopard speed', D['豬'].hp === 200 && D['豬'].atk === 7.5 && D['豬'].name === '野豬' && boar.x === cx + 2 && Math.abs(boar.moveT - 0.22) < 1e-6 && E.isHostile(boar), [boar.x, boar.moveT]);
    p.hp = 100; g.hit(boar, D['豬'].atk);
    ok('a boar hit takes exactly 7.5 (not rounded to 8)', Math.abs((100 - p.hp) - 7.5 * g.takenMult()) < 0.06, p.hp);
    E.remove(boar); p.hp = 100;
    // 野牛：命四百五、一頂五、不惹不動；惹了追著撞，擋路的人造磚三下就碎
    const lh0 = p.lastHit, bison = E.add('牛', cx + 3, cy, { moveT: 0 }); for (let i = 0; i < 5; i++) E.update(0.5, g);
    const bisonHit = p.lastHit !== lh0 && p.lastHit && p.lastHit.by === '野牛';
    ok('野牛: 450 hp, hits for 5, leaves you alone unprovoked', D['牛'].hp === 450 && D['牛'].atk === 5 && !E.isHostile(bison) && !bison.angry && !bisonHit, [bison.x - cx, bison.y - cy, p.lastHit]);   // v0.9.11：原本量離你兩格以上，閒逛約百分之一會走到身邊（不惹照樣不打），改看牠打不打你、惱不惱
    for (const dy of [-1, 0, 1]) put(cx + 1, cy + dy, '磚');
    bison.x = cx + 2; bison.y = cy; bison.angry = true; bison.angryAt = w.time; bison.atk = 0; bison.moveT = 0;
    let ruined = false, rams = 0; for (let i = 0; i < 160 && w.get(cx + 1, cy) !== '白'; i++) { const a0 = bison.atk; E.update(0.1, g); if (bison.atk > a0 + 0.5) rams++; if (w.get(cx + 1, cy) === '墟') ruined = true; }
    ok('v0.6.2: an angered bison rams the brick: at half its hidden strength it turns to 墟, and it breaks on the fourth ram', ruined && rams === 4 && w.get(cx + 1, cy) === '白' && E.isHostile(bison), [w.get(cx + 1, cy), rams]);
    put(cx + 1, cy, '窗'); bison.x = cx + 2; bison.y = cy; bison.atk = 0; let red = false; rams = 0;
    for (let i = 0; i < 120 && w.get(cx + 1, cy) === '窗'; i++) { const a0 = bison.atk; E.update(0.1, g); if (bison.atk > a0 + 0.5) rams++; if (w.wallHurt(cx + 1, cy)) red = true; }
    ok('v0.6.2: a window has half a brick\'s strength: it turns red after one ram and breaks on the second', red && rams === 2 && w.get(cx + 1, cy) === '白', [w.get(cx + 1, cy), rams]);
    E.remove(bison);
    // 磚擋光擋眼；窗不擋
    put(cx - 6, cy, '燈'); for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) put(cx - 6 + dx, cy + dy, '磚');
    ok('bricks block light: a lamp ringed with bricks is not seen two tiles outside', w.lightNear(cx - 6, cy - 2, 3) === false && w.lightNear(cx - 6, cy, 3) === true);
    put(cx - 6, cy - 1, '窗');
    ok('a window lets the light through', w.lightNear(cx - 6, cy - 2, 3) === true && !w.clear(cx - 6, cy + 2, cx - 6, cy) && w.clear(cx - 6, cy - 2, cx - 6, cy));
    const tg = E.add('虎', cx + 4, cy, { moveT: 99 }); put(cx + 2, cy, '磚'); const hid = E.sense(tg, p, 10); put(cx + 2, cy, '窗'); const seen = E.sense(tg, p, 10);
    ok('a beast that sees you senses you at full range; behind bricks only by smell, at 70%', Math.abs(hid - 7) < 1e-9 && seen === 10, [hid, seen]);
    E.remove(tg); put(cx + 2, cy, '草');
    // 窗多的屋子睡得舒坦：一格的小屋，北南西三面磚、東邊是床
    const rx = cx - 3, ry = cy + 6; put(rx, ry, '草'); put(rx + 1, ry, '床'); put(rx, ry - 1, '磚'); put(rx, ry + 1, '磚'); put(rx - 1, ry, '磚');
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(rx + dx, ry + dy, '磚');
    p.x = rx; p.y = ry; p.rx = rx; p.ry = ry; E.list = [];
    setDay(0.93); p.san = 10; g.sleep(); const plain = p.san - 10;
    put(rx - 1, ry, '窗'); setDay(0.93); p.san = 10; g.sleep(); const lit = p.san - 10, share = g.windowShare();
    ok('v0.6.2: sleeping where windows ÷ room area is over 1/5: 愜意 +24 (20 × 1.2) instead of +20', plain === 20 && share === 1 && lit === 24, [plain, share, lit]);
    ok('v0.6.2: window tiers — over 1/9 +5%, over 1/7 +12%, over 1/5 +20%; exactly 1/9 gives nothing', g.windowBonus(1 / 9) === 0 && g.windowBonus(0.12) === 0.05 && g.windowBonus(1 / 6) === 0.12 && g.windowBonus(0.21) === 0.2 && g.windowBonus(0) === 0);
    ok('v0.6.2: a bright room also speeds every 愜意 gain by 5% for a whole day', p.sanBoostUntil > w.time + DAY - 2 && g.sanUp(10) === 10.5, [p.sanBoostUntil - w.time, g.sanUp(10)]);
    w.time = p.sanBoostUntil + 1; ok('…and the day-long boost wears off', g.sanUp(10) === 10); p.sanBoostUntil = 0;
    p.x = cx; p.y = cy; p.rx = cx; p.ry = cy; setDay(0.53);
    // 沼澤：獸除了蟾都不進；站在裡面掉力；搭上棧（v0.8.22 橋與棧併成一樣）
    put(cx + 3, cy - 4, '沼');
    ok('swamp: beasts keep out of it except toads', !E.canStand('虎', cx + 3, cy - 4, true) && !E.canStand('豬', cx + 3, cy - 4, true) && !E.canStand('牛', cx + 3, cy - 4, true) && E.canStand('蟾', cx + 3, cy - 4, true));
    put(cx, cy, '沼'); p.sta = 50; await sleep(700);
    ok('standing in a swamp drains 力 instead of resting it', p.sta < 50, p.sta);
    put(cx, cy, '草'); put(cx + 1, cy, '沼'); p.fx = 1; p.fy = 0; g.addItem('棧', 1); hold('棧'); g.pressPlace();
    ok('v0.8.22: a 棧 laid on the swamp you walk on as on flat ground (the plank no longer lays one)', w.get(cx + 1, cy) === '棧' && D['棧'].walk === 1 && g.count('棧') === 0 && !D['橋'] && G.RECIPES.find(r => r.id === 'bridge').out === '棧');
    { const b0 = w.base(cx + 1, cy); w.base = ((orig) => (x, y) => x === cx + 1 && y === cy ? '沼' : orig.call(w, x, y))(w.base); g.action = null; p.fx = 1; p.fy = 0; g.pressGather(); takeYes(); await until(() => g.count('棧') === 1, 4000); await sleep(30); const back = w.get(cx + 1, cy); delete w.base; w.set(cx + 1, cy, '沼');   // 底稿借來當沼（真的沼很少見）；還原時要在借用期間看
      ok('v0.8.22: …taking it back gives the 棧 back and leaves the swamp', back === '沼' && g.count('棧') === 1, [back, g.count('棧'), b0]); g.removeItem('棧', 9); }
    put(cx + 1, cy, '川'); g.addItem('木板', 1); hold('木板'); g.pressPlace(); const plankNo = w.get(cx + 1, cy) === '川'; g.addItem('棧', 1); hold('棧'); g.pressPlace();
    ok('v0.8.22: a 棧 goes on a river too; a plank does not', plankNo && w.get(cx + 1, cy) === '棧' && g.count('木板') === 1, w.get(cx + 1, cy)); w.set(cx + 1, cy, '草'); g.removeItem('木板', 9); g.removeItem('棧', 9);
    g.addItem('磚', 1); hold('磚'); put(cx + 1, cy, '沼'); g.pressPlace();
    ok('nothing else can be set down on a swamp', w.get(cx + 1, cy) === '沼' && g.count('磚') === 1);
    // 油脂（v0.8.3）：斃野豬野牛 35% 得一份（真隨機），要裝在麻布包裡（一包八份，包不會用掉）；棉一油脂一做三根蠟燭
    p.bag = []; g.barSig = '';
    const b0 = E.add('豬', cx + 4, cy + 4, { moveT: 99 }); window.U.trueRand = () => 0.1; g.kill(b0); window.U.trueRand = tr;
    ok('v0.8.3: with no 麻布包 the boar\'s fat cannot be carried and is lost', g.count('油脂') === 0 && /沒有空的麻布包/.test(g.msgText), g.msgText);
    p.bag = []; g.addItem('麻布', 2); g.addItem('麻', 1); p.sta = p.staMax; g.craft('oilbag'); const ob = () => p.bag.find(s => s.n === '麻布包');
    ok('v0.8.3: 麻布二、麻一 sew an empty 麻布包; the bag slot reads 油 0/8', g.count('麻布包') === 1 && ob().oil === 0 && g.count('麻布') === 0 && (() => { g.barSig = ''; g.buildBag(); return /油 0\/8/.test(document.getElementById('bagbar').textContent); })(), bag());
    const b2 = E.add('豬', cx + 4, cy + 4, { moveT: 99 }); window.U.trueRand = () => 0.34; g.kill(b2);
    const b3 = E.add('牛', cx + 4, cy + 4, { moveT: 99 }); g.kill(b3);
    const b4 = E.add('牛', cx + 4, cy + 4, { moveT: 99 }); window.U.trueRand = () => 0.36; g.kill(b4); window.U.trueRand = tr;
    ok('v0.8.3: boar and bison each give one portion of fat 35% of the time, into the 麻布包', g.count('肉') === 11 && g.count('油脂') === 2 && ob().oil === 2, bag());
    g.addItem('棉', 1); p.sta = p.staMax; g.craft('candle2');
    ok('棉一油脂一 makes three candles — the fat comes out of the bag, the bag stays', g.count('蠟燭') === 3 && g.count('油脂') === 1 && ob().oil === 1 && g.count('麻布包') === 1, bag());
    ob().oil = 8; ok('v0.8.3: a full bag takes no more fat', !g.canAdd('油脂', 1) && g.addItem('油脂', 1) === 1);
    // 製作欄：v0.6.10 起照配方表一條一條列，不畫衍生樹
    g.craftCat = '燈火'; const vr = g.visibleRecipes().map(r => r.id), want = G.RECIPES.filter(r => r.cat === '燈火').map(r => r.id);
    ok('v0.6.10: craft panel 燈火 lists its recipes in table order, no parent/child levels', vr.join() === want.join() && typeof g.craftTree !== 'function' && typeof g.craftParents !== 'function', vr);
    g.craftCat = '全部'; ok('v0.6.10: 全部 lists every recipe once, in table order', g.visibleRecipes().map(r => r.id).join() === G.RECIPES.map(r => r.id).join());
    g.craftCat = '燈火'; g.toggleCraft(); await sleep(30);
    ok('v0.6.10: the craft panel draws no tree lines or indented rows', document.querySelectorAll('#craft-list .recipe').length === want.length && !document.querySelector('#craft-list .tree, #craft-list .recipe.child, #craft-list .recipe.parent, #craft-list .from'));
    g.toggleCraft(); g.craftCat = '全部';
    ok('each of 虎豹狼蛇蛛 (and 野豬、野牛) has its own call', typeof SFX.beast === 'function' && ['虎', '豹', '狼', '蛇', '蛛', '豬', '牛'].every(t => SFX.beastTypes.indexOf(t) >= 0));
    ok('the help says 磚, not 牆, for walls', document.getElementById('help').textContent.indexOf('穿牆') < 0 && document.getElementById('help').textContent.indexOf('砌牆') < 0);
    for (let i = area.length - 1; i >= 0; i--) w.set(area[i][0], area[i][1], area[i][2]);
    E.list = []; p.x = X0; p.y = Y0; p.rx = X0; p.ry = Y0; p.bag = keepB; p.tools = keepT; p.tool = keepI; p.sel = 0; g.barSig = ''; g.buildBag(); Math.random = mr; calm(); }
  // ============ 簡體中文（v0.5.4）：只在顯示那一層轉字，程式、存檔、字庫的鍵一律繁體 ============
  { calm();
    ok('the converter: 字裡行間 → 字里行间; 乾坤 and 著名 kept as words; 穿著 → 穿着; 九閽鳴雷 → 九阍鸣雷', I18N.toHans('字裡行間 · 一紙之島') === '字里行间 · 一纸之岛' && I18N.toHans('乾坤') === '乾坤' && I18N.toHans('著名') === '著名' && I18N.toHans('穿著') === '穿着' && I18N.toHans('九閽鳴雷') === '九阍鸣雷');
    ok('traditional by default; the pause panel offers 简体中文', !I18N.hans && document.documentElement.lang === 'zh-TW' && document.getElementById('pause-lang').textContent === '简体中文');
    const lore = document.querySelector('#start .lore'), lore0 = lore.textContent, help = document.getElementById('help'), help0 = help.textContent;
    I18N.set('hans'); await sleep(30);
    ok('choosing 简体 converts the page (start page, help) and remembers the choice', I18N.hans && document.documentElement.lang === 'zh-CN' && document.documentElement.classList.contains('hans') && lore.textContent.indexOf('鸟栖于山') >= 0 && help.textContent.indexOf('胆气') >= 0 && help.textContent.indexOf('膽氣') < 0 && localStorage.getItem('xieyi.lang') === 'hans', lore.textContent.slice(0, 20));
    ok('the language options themselves stay as they are written', document.querySelector('[data-lang="hant"]').textContent === '繁體' && document.getElementById('pause-lang').textContent === '繁體中文' && document.querySelector('[data-lang="hans"]').classList.contains('on'));
    g.toast('測試標題', '櫃裡的鐵與鳥'); g.message('灶火還能燒 99 息。'); g.lastMsg = ''; g.updateHUD(); await sleep(30);
    ok('toasts and messages the game writes afterwards come out simplified', toasts().indexOf('柜里的铁与鸟') >= 0 && document.getElementById('msg').textContent.indexOf('灶火还能烧 99 息') >= 0, [toasts().slice(-20), document.getElementById('msg').textContent]);
    g.addItem('鐵', 1); g.barSig = ''; g.buildBag(); await sleep(30);
    const ironSlot = [...document.querySelectorAll('#bagbar .slot')].find(el => el.textContent.indexOf('铁') >= 0);
    ok('the bag shows 铁 with a simplified tooltip, while the game still counts 鐵', !!ironSlot && ironSlot.title.indexOf('铁') >= 0 && document.getElementById('bagbar').textContent.indexOf('鐵') < 0 && g.count('鐵') >= 1, ironSlot && ironSlot.title.slice(0, 20));
    g.renderer.atlas.delete('鸟|#123456'); g.renderer.glyph('鳥', '#123456');
    ok('glyphs drawn on the canvas are simplified too', g.renderer.atlas.has('鸟|#123456') && !g.renderer.atlas.has('鳥|#123456'));
    g.save(); const svh = JSON.parse(localStorage.getItem('xieyi.live'));
    ok('the save stays in traditional keys', JSON.stringify(svh.player.bag).indexOf('鐵') >= 0 && JSON.stringify(svh.player.bag).indexOf('铁') < 0);
    I18N.set('hant'); await sleep(30);
    ok('back to 繁體: the original text is put back, including the toast written while simplified', !I18N.hans && document.documentElement.lang === 'zh-TW' && lore.textContent === lore0 && help.textContent === help0 && toasts().indexOf('櫃裡的鐵與鳥') >= 0 && localStorage.getItem('xieyi.lang') === 'hant', toasts().slice(-20));
    document.getElementById('pause-lang').click(); await sleep(20); const viaPause = I18N.hans; document.getElementById('pause-lang').click(); await sleep(20);
    ok('the pause-panel button switches back and forth', viaPause && !I18N.hans && document.getElementById('pause-lang').textContent === '简体中文');
    { const row = document.getElementById('pause-langs'), ids = row ? [...row.querySelectorAll('button')].map(b => b.id) : [], main = document.getElementById('pause-resume').parentElement;
      ok('v0.9.103 (user): the pause panel puts the language buttons on a row of their own, labelled 文字, below 繼續 / 生存之道 / 回到主頁', ids.join() === 'pause-lang,pause-en,pause-ja' && main !== row && !main.querySelector('#pause-lang, #pause-en, #pause-ja') && /文字/.test(row.querySelector('.lab').textContent) && main.nextElementSibling === row, ids);
      const gap = getComputedStyle(row).marginTop;
      ok('v0.9.103 (user): …with clear space between it and the row above (28 px)', gap === '28px', gap); }
    g.removeItem('鐵', 1); }
  // ============ v0.6.2：一日三百息從半夜起算、精確到四位、墟與補牆、草花田路上放東西、舊存檔 ============
  { ok('v0.6.2: a fresh island wakes in the early morning, just after dawn (v0.9.17: that day\'s sunrise, 立春 at 32°N)', new window.World(w.seed + 7).time === U.r4(DAY * (window.CAL.dawn(0) + 0.01)) && window.CAL.dawn(0) > 0.27);
    const old = window.World.loosen(JSON.parse(JSON.stringify(w.serialize()))); delete old.dayLen; old.time = 375 * 9 + 375 * 0.8; old.diff['3,3'] = '牆';
    old.scarecrows = { '0,0': old.time + 100 }; old.timers = { '1,1': ['苗', old.time + 50, '田'] };
    const w3 = new window.World(w.seed); w3.restore(old, 10);
    ok('v0.6.2: an old save keeps its day number and comes back at that day\'s early morning', w3.time === U.r4(DAY * 9 + DAY * (window.CAL.dawn(9) + 0.01)), w3.time / DAY);
    ok('…timers saved in it keep the same countdown, and its old 牆 reads 墟', Math.abs(w3.scarecrows.get('0,0') - (w3.time + 100)) < 1e-6 && Math.abs(w3.timers.get('1,1').at - (w3.time + 50)) < 1e-6 && w3.diff.get('3,3') === '墟');
    const w4 = new window.World(w.seed); w4.restore(w.serialize(), g.day());
    ok('v0.6.2: a save made now keeps its exact time', w4.time === U.r4(w.time) && w4.timeShift === 0, [w4.time, w.time]);
    ok('v0.6.2: 墟 replaces the village\'s broken walls (牆 is gone from the glyph table)', !!G.DB['墟'] && !G.DB['牆'] && G.DB['墟'].opaque && G.PLACES.find(q => q.id === 'cun').template.join('').indexOf('墟') >= 0 && G.PLACES.find(q => q.id === 'cun').template.join('').indexOf('牆') < 0);
    ok('v0.6.2: U.r4 keeps four decimals', U.r4(20 * 5 / 3 * 0.83) === 27.6667 && U.r4(1 / 3) === 0.3333 && U.r4(2.00004) === 2);
    face(1, 0); w.set(T().x, T().y, '磚'); const r1 = w.hitWall(T().x, T().y), r2 = w.hitWall(T().x, T().y);
    ok('v0.6.2: two hits on a brick: still 磚 after the first, 墟 after the second', r1 === 'hit' && r2 === 'ruined' && w.get(T().x, T().y) === '墟', [r1, r2]);
    g.addItem('磚', 1); hold('磚'); const b0 = g.count('磚'); g.pressPlace();
    ok('v0.6.2: a 磚 laid straight onto 墟 makes a whole brick again', w.get(T().x, T().y) === '磚' && !w.wallHp.has(U.key(T().x, T().y)) && g.count('磚') === b0 - 1);
    w.set(T().x, T().y, '墟'); const v1 = w.hitWall(T().x, T().y), v2 = w.hitWall(T().x, T().y);
    ok('v0.6.2: the village\'s own 墟 is weaker than a brick: two hits and it is gone', v1 === 'hit' && v2 === 'broken', [v1, v2]);
    w.set(T().x, T().y, '窗'); const c1 = w.hitWall(T().x, T().y);
    ok('v0.6.2: a window hit once is at half strength and turns red', c1 === 'cracked' && w.wallHurt(T().x, T().y));
    g.addItem('窗', 2); hold('窗'); const n0 = g.count('窗'); g.pressPlace();
    ok('v0.6.2: a 窗 put onto the red window replaces it', w.get(T().x, T().y) === '窗' && !w.wallHurt(T().x, T().y) && g.count('窗') === n0 - 1);
    g.pressPlace(); ok('…but a whole window is left alone', g.count('窗') === n0 - 1);
    g.removeItem('窗', 9); w.set(T().x, T().y, '草'); }
  // ============ v0.6.4：具欄分武器與農具、P 換武器 O 換農具、舊石器磨回石子、光照圖、雨裡的燈、霧順著飄 ============
  { const keepT = p.tools, keepI = p.tool; p.tools = []; p.tool = -1;
    for (const n of ['石鎬', '石劍', '石斧', '石刀']) p.tools.push({ n, c: 1, dur: 40 });
    g.barSig = ''; g.buildBag(); await sleep(30);
    const order = p.tools.map(s => s.n).join(''), labels = [...document.querySelectorAll('#toolbar .rowlabel')].map(l => l.textContent).join('');
    ok('v0.6.4: the tool bar has two parts — weapons first (武), then farm tools (農) — sharing the same six slots', order === '石劍石刀石鎬石斧' && labels === '武農' && document.querySelectorAll('#toolbar .slot').length === g.toolSlots(), [order, labels]);
    const seq = []; for (let i = 0; i < 3; i++) { await press('KeyP', 20); seq.push(g.activeTool() ? g.activeTool().n : '空'); }
    for (let i = 0; i < 3; i++) { await press('KeyO', 20); seq.push(g.activeTool() ? g.activeTool().n : '空'); }
    await press('KeyO', 20); await press('KeyP', 20); seq.push(g.activeTool() ? g.activeTool().n : '空');
    ok('v0.6.4: P goes through the weapons then empty hand; O through the farm tools; P from a farm tool picks the first weapon', seq.join(',') === '石劍,石刀,空,石鎬,石斧,空,石劍', seq);
    g.addItem('鋼鎬', 1); g.barSig = ''; g.buildBag();
    ok('v0.6.4: a new farm tool goes into the farm part, and the weapon in hand stays in hand', p.tools.map(s => s.n).join('') === '石劍石刀石鎬石斧鋼鎬' && g.activeTool().n === '石劍', p.tools.map(s => s.n));
    hold('石刀'); const peb0 = g.count('石子'); p.sta = 50; g.craft('crush');
    ok('v0.6.4: the stone knife in hand is ground back into two pebbles', !p.tools.some(s => s.n === '石刀') && g.count('石子') === peb0 + 2 && !g.activeTool());
    p.tools = p.tools.filter(s => s.n === '鋼鎬'); p.tool = 0; p.bag.push({ n: '石斧', c: 1, dur: 12 }); p.sta = 50; g.craft('crush');
    ok('v0.6.4: with no stone tool in hand, one from the bag is ground instead (the steel pick in hand is left alone)', g.count('石子') === peb0 + 4 && !p.bag.some(s => s.n === '石斧') && g.activeTool() && g.activeTool().n === '鋼鎬', bag());
    p.bag = p.bag.filter(s => ['石刀', '石鎬', '石鋤', '石劍', '石斧'].indexOf(s.n) < 0); p.tools = []; p.tool = -1; g.craft('crush');
    ok('v0.6.4: nothing to grind: a clear message and nothing taken', g.count('石子') === peb0 + 4 && g.msgText.indexOf('石器') >= 0);
    ok('v0.6.4: 研磨石器 sits in the 工具 recipes', G.RECIPES.find(r => r.id === 'crush').cat === '工具');
    p.tools = keepT; p.tool = keepI; g.barSig = ''; g.buildBag(); g.removeItem('石子', 4); }
  { const R = g.renderer, ax = p.x + 30, ay = p.y + 30;
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) w.set(ax + dx, ay + dy, '草');
    const open1 = R.sight(w, ax, ay, 4); w.set(ax + 2, ay, '磚'); const walled = R.sight(w, ax, ay, 4), again = R.sight(w, ax, ay, 4);
    const W = 9, at = (v, dx, dy) => v[(dy + 4) * W + dx + 4];
    ok('v0.6.4: light sight — nothing in the way means all lit; a brick hides what is behind it; the answer is cached until the ground changes', open1 === null && walled && at(walled, 2, 0) === 1 && at(walled, 3, 0) === 0 && at(walled, 0, 3) === 1 && again === walled, walled && [at(walled, 2, 0), at(walled, 3, 0)]);
    w.set(ax + 2, ay, '草'); ok('…and a changed ground invalidates it', R.sight(w, ax, ay, 4) === null);
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) w.set(ax + dx, ay + dy, w.base(ax + dx, ay + dy));
    const lx = p.x + 2, ly = p.y - 1, was = w.get(lx, ly); w.set(lx, ly, '燈'); setDay(0.5); w.rainUntil = w.time + DAY; await sleep(1900);
    const dayRain = R.lastLm; w.rainUntil = 0; const nr0 = w.nextRainAt; w.nextRainAt = w.time + DAY * 9; R.rainA = 0; await sleep(120); const dayDry = R.lastLm; w.nextRainAt = nr0;   // 天氣是真隨機：量乾天時先別讓雨自己下
    ok('v0.6.4: in daytime rain a lamp still glows faintly; on a dry day there is no light layer at all', !!dayRain && dayRain.glow && !dayDry, [!!dayRain, dayRain && dayRain.glow, !!dayDry]);
    setDay(0.9); await sleep(120); const nightLm = R.lastLm;
    ok('v0.6.4: at night the light map carries the darkness and the lamp\'s warm glow', !!nightLm && nightLm.glow && nightLm.cols > 0 && R.lmDark.width === nightLm.cols, nightLm && [nightLm.cols, nightLm.rows]);
    w.set(lx, ly, was); setDay(0.53); }
  { const fx = p.x - 16, fy = p.y; for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) w.set(fx + dx, fy + dy, '草');
    const ns = []; for (let i = 0; i < 40; i++) ns.push(window.World.newFogShape(18).n);
    ok('v0.6.4: fog shapes run from round (power near 2) to square (power near 6)', Math.min(...ns) < 2.8 && Math.max(...ns) > 5, [Math.min(...ns), Math.max(...ns)]);
    for (const id of [...w.fogs.keys()]) w.removeFog(id);
    // v0.9.30：形狀固定一個種子（隨機的形約三百回失手一回，取樣誤差偶爾超過 1.6；跟 v0.9.28 的霧繞小屋同一個辦法）
    const keepTR = U.trueRand; let fsd = 1000; U.trueRand = () => (fsd = (fsd * 16807) % 2147483647) / 2147483647; const fshape = window.World.newFogShape(18); U.trueRand = keepTR;
    const f = w.addFog(null, w.time + DAY, false, fshape, [fx + 0.5, fy + 0.5]), cov = w.fogCoverage(f, undefined, undefined, undefined, f.mul);
    const area = cov.reduce((a, e) => a + e.c, 0), counted = [...f.cells], byKey = new Map(cov.map(e => [e.k, e.c]));
    ok('v0.6.4: a fog covers about eighteen tiles of area; a tile counts once more than 5% of it is covered; at most thirty count', Math.abs(area - 18) < 1.6 && counted.length <= 30 && counted.length >= 18 && counted.every(k => byKey.get(k) > 0.05) && cov.filter(e => e.c > 0.05).length >= counted.length, [area, counted.length]);
    w.removeFog(f.id);
    const room = (half) => { for (let dy = -half - 1; dy <= half + 1; dy++) for (let dx = -half - 1; dx <= half + 1; dx++) w.set(fx + dx, fy + dy, Math.max(Math.abs(dx), Math.abs(dy)) === half + 1 ? '磚' : '草'); };
    room(2); const f5 = w.addFog(null, w.time + DAY, false, window.World.newFogShape(18), [fx + 0.5, fy + 0.5]);
    const inSmall = [...f5.cells].filter(k => { const [x, y] = k.split(',').map(Number); return Math.abs(x - fx) <= 2 && Math.abs(y - fy) <= 2; }).length;
    w.removeFog(f5.id); room(3); const f7 = w.addFog(null, w.time + DAY, false, window.World.newFogShape(18), [fx + 0.5, fy + 0.5]);
    const inBig = [...f7.cells].filter(k => { const [x, y] = k.split(',').map(Number); return Math.abs(x - fx) <= 3 && Math.abs(y - fy) <= 3; }).length;
    ok('v0.6.4: fog stays out of a walled room of 45 tiles or less (5×5 = 25), but drifts into a bigger one (7×7 = 49)', inSmall === 0 && inBig > 10, [inSmall, inBig]);
    w.removeFog(f7.id); room(4); for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) w.set(fx + dx, fy + dy, w.base(fx + dx, fy + dy));
    const fg = w.addFog(null, w.time + DAY, false, window.World.newFogShape(18), [p.x - 6.5, p.y + 0.5]);
    await sleep(100); const seen = g.renderer.fogSeen.has(fg.id) && (fg._cov || []).length > 0;
    w.removeFog(fg.id); await until(() => fg._fade < 1 || !g.renderer.fogSeen.has(fg.id), 1500); const fading = g.renderer.fogSeen.has(fg.id) && fg._fade < 1;   // 等到有一幀開始淡（慢的機器一幀可能超過八十毫秒）；淡完要一息
    ok('v0.6.4: the renderer draws the fog from its coverage, and a fog that is gone fades out instead of vanishing', seen && fading, [seen, fading]); }
  // ============ v0.6.5：霧障爬山渡海、繞著小屋走；魄煙滅長膽氣、燈帽少兩息；神兵修理是鎢鋼的兩倍 ============
  { const fx = p.x + 20, fy = p.y - 20, clear = (r, ch) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) w.set(fx + dx, fy + dy, ch); };
    clear(10, '草'); for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { w.set(fx + dx - 6, fy + dy, '水'); w.set(fx + dx + 6, fy + dy, '山'); }
    const fw = w.addFog(null, w.time + DAY, false, window.World.newFogShape(18), [fx - 5.5, fy + 0.5]), fm = w.addFog(null, w.time + DAY, false, window.World.newFogShape(18), [fx + 6.5, fy + 0.5]);
    const on = (f, ch) => [...f.cells].filter(k => { const [x, y] = k.split(',').map(Number); return w.get(x, y) === ch; }).length;
    ok('v0.6.5: fog goes over water and over mountains', on(fw, '水') >= 10 && on(fm, '山') >= 10, [on(fw, '水'), on(fm, '山')]);
    w.removeFog(fw.id); w.removeFog(fm.id); clear(10, '草');
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === 3) w.set(fx + dx, fy + dy, '磚');
    // v0.9.28：霧的形狀是真隨機，約兩百五十個形狀有一個繞過屋角時面積偏到 1.2–1.44 格（霧從不進屋）；這一項固定用一個形狀，免得偶爾失手
    const keepR = U.trueRand; let sd = 1000; U.trueRand = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const fixedShape = window.World.newFogShape(18); U.trueRand = keepR;
    const fh = w.addFog(null, w.time + DAY, false, fixedShape, [fx - 5.5, fy + 0.5]); fh.ang = 0; fh.gx = fh.x; fh.gy = fh.y;
    let wrapped = true, inside = 0; for (let i = 0; i < 12; i++) { w.placeFog(fh, fh.gx + Math.cos(fh.ang) * 0.5, fh.gy + Math.sin(fh.ang) * 0.5, fh.age); const cv = w.fogCover(fh); if (Math.abs(cv.area - fh.shape.area) > 1.2) wrapped = false; inside += [...fh.cells].filter(k => { const [x, y] = k.split(',').map(Number); return Math.abs(x - fx) <= 2 && Math.abs(y - fy) <= 2; }).length; }
    { const ix = fx - 8, iy = fy + 7; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) w.set(ix + dx, iy + dy, Math.max(Math.abs(dx), Math.abs(dy)) === 2 ? '水' : '草');
      ok('v0.6.7: a little pocket ringed by water alone is not a house — fog may drift in', !w.fogRoom(ix, iy));
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) w.set(ix + dx, iy + dy, '草'); }
    ok('v0.6.5: meeting a small house the fog turns aside, wraps round it with the same area, and never enters', (fh.turned || 0) >= 1 && Math.abs(Math.cos(fh.ang)) < 0.9 && wrapped && inside === 0, [fh.turned, fh.ang, wrapped, inside]);
    w.removeFog(fh.id); clear(10, w.base(fx, fy));
    for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) w.set(fx + dx, fy + dy, w.base(fx + dx, fy + dy));
    const fe = w.addFog(null, w.time + DAY, false, window.World.newFogShape(18), [0.5, G.WORLD_R - 3.5]); fe.ang = Math.PI / 2; w.placeFog(fe, fe.x, fe.y, fe.age);
    ok('v0.6.5/v0.7: at the edge of the paper a fog turns back toward the island instead of drifting off', Math.sin(fe.ang) < 0, fe.ang);
    w.removeFog(fe.id); }
  { const gx = p.x + 3, gy = p.y + 3, keepT = []; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 4; dx++) { keepT.push([gx + dx, gy + dy, w.get(gx + dx, gy + dy)]); w.set(gx + dx, gy + dy, '草'); }
    w.set(gx, gy, '燈'); setDay(0.9); const hat0 = p.worn['帽']; p.worn['帽'] = { n: '燈帽', c: 1, fuel: 100 }; g.ents.list = g.ents.list.filter(e => e.type !== '魄');
    p.cour = g.levelAt(5) + 1; const c0 = p.cour, need5 = g.levelCost(5), out0 = !g.indoors();
    const gh = g.ents.add('魄', gx + 2, gy, { moveT: 99 }); g.ents.update(0.02, g);
    ok('v0.6.5: a ghost burned by a lamp at night while you stand outdoors gives 1% of this level (not points), and the lamp hat loses two seconds', out0 && gh.fade < 1 && Math.abs(p.cour - c0 - need5 * 0.01) < 1e-6 && Math.abs(p.worn['帽'].fuel - 98) < 0.01, [p.cour - c0, need5 * 0.01, p.worn['帽'].fuel]);
    const ind = g.indoors; g.indoors = () => true; const c1 = p.cour; const gh2 = g.ents.add('魄', gx + 2, gy + 1, { moveT: 99 }); g.ents.update(0.02, g); g.indoors = ind;
    ok('…indoors there is no courage for it, but the lamp hat still pays two seconds', gh2.fade < 1 && p.cour === c1 && Math.abs(p.worn['帽'].fuel - 96) < 0.01, [p.cour - c1, p.worn['帽'].fuel]);
    p.cour = g.levelAt(25) + 1; const c2 = p.cour; const gh3 = g.ents.add('魄', gx + 2, gy - 1, { moveT: 99 }); g.ents.update(0.02, g);
    ok('…past level 22 it still counts (a ghost is a foe), still 1% of the level', gh3.fade < 1 && Math.abs(p.cour - c2 - g.levelCost(25) * 0.01) < 1e-6, p.cour - c2);
    g.ents.list = g.ents.list.filter(e => e.type !== '魄'); p.worn['帽'] = hat0; p.cour = 0; for (const [x, y, ch] of keepT) w.set(x, y, ch); setDay(0.53); }
  { const keepT = p.tools, keepI = p.tool; p.tools = [{ n: '九閽鳴雷', c: 1, dur: 10 }]; p.tool = 0; g.removeItem('鐵', 99); g.removeItem('鎢鋼', 99); g.addItem('鐵', 40); g.addItem('鎢鋼', 12);
    const gc = []; let sf = true; for (let i = 0; i < 4; i++) { const i0 = g.count('鐵'), t0 = g.count('鎢鋼'); p.tools[0].dur = 3; p.sta = 50; p.food = 50; g.craft('regrind'); gc.push((i0 - g.count('鐵')) + '+' + (t0 - g.count('鎢鋼'))); if (p.sta !== 34 || Math.round(p.food) !== 30) sf = false; }
    ok('v0.6.5: mending a god weapon costs twice tungsten — 鐵 2; 鐵 4; 鐵 6 + 鎢鋼 2; 鐵 12 + 鎢鋼 4 — and 16 stamina, 20 food', gc.join(',') === '2+0,4+0,6+2,12+4' && sf && p.tools[0].dur === 199, [gc, p.sta, p.food]);
    p.tools = keepT; p.tool = keepI; g.removeItem('鐵', 99); g.removeItem('鎢鋼', 99); g.barSig = ''; g.buildBag(); }
  // —— v0.6.5／v0.6.6：滑鼠點遠處的格子，自己找路走到它旁邊（不踩上去）、面向它；點會動的生靈就跟著
  { const X = p.x, Y = p.y; g.ents.list = g.ents.list.filter(e => e.type === '龍' || e.type === '鷹'); unarm(); p.sailing = false; p.swimming = false;
    for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) w.set(X + dx, Y + dy, '草');
    const goTo = async (tx, ty, ms) => { g.walkTo(tx, ty); await until(() => !g.path && p.moveT <= 0, ms || 8000); };
    const faces = (tx, ty) => p.x + p.fx === tx && p.y + p.fy === ty && !(p.x === tx && p.y === ty);
    w.set(X + 5, Y, '木'); await goTo(X + 5, Y);
    ok('v0.6.6: clicking a tree five east stops on the nearest of its eight neighbours (four east), facing it — not on it', p.x === X + 4 && p.y === Y && faces(X + 5, Y), [p.x - X, p.y - Y, p.fx, p.fy]);
    w.set(X + 5, Y, '草'); p.x = p.rx = X; p.y = p.ry = Y; await goTo(X + 5, Y - 2);
    ok('v0.7.1: clicking open ground (a grass tile) walks right onto it', p.x === X + 5 && p.y === Y - 2 && !g.path, [p.x - X, p.y - Y]);
    ok('v0.7.1: what counts as open ground: bare ground, paper, grass, 棧 and steps — not swamp, trees, rock or a tile with a creature on it', (() => { const t = (ch) => { w.set(X - 8, Y - 8, ch); return g.openGround(X - 8, Y - 8); }; const res = ['白', '土', '沙', '路', '草', '花', '棧', '階', '漠'].every(t) && !['沼', '木', '林', '山', '石', '磚', '門'].some(t); w.set(X - 8, Y - 8, '草'); const cow = g.ents.add('牛', X - 8, Y - 8, { moveT: 99, calm: 99 }); const occ = g.openGround(X - 8, Y - 8); g.ents.remove(cow); return res && !occ; })());
    p.x = p.rx = X; p.y = p.ry = Y; for (let dy = -3; dy <= 3; dy++) w.set(X + 3, Y + dy, '磚');   // 一道南北向的磚，擋在東邊
    const path = g.findPath(X + 6, Y), last = path && path[path.length - 1];
    ok('v0.6.5: clicking a tile behind a wall finds a way round it (never through the bricks), ending beside the tile', !!path && path.length >= 6 && path.every(([x, y]) => w.get(x, y) !== '磚' && !(x === X + 6 && y === Y)) && U.cheb(last[0], last[1], X + 6, Y) === 1, path && path.length);
    w.set(X + 6, Y, '木'); await goTo(X + 6, Y);
    ok('…walks there step by step and faces the clicked tile, ready for E or F', U.cheb(p.x, p.y, X + 6, Y) === 1 && faces(X + 6, Y), [p.x - X, p.y - Y]);
    w.set(X + 1, Y + 5, '山'); await goTo(X + 1, Y + 5);
    ok('v0.6.5: clicking a tile you cannot stand on (a mountain) walks up beside it and faces it', U.cheb(p.x, p.y, X + 1, Y + 5) === 1 && faces(X + 1, Y + 5), [p.x - X, p.y - Y, p.fx, p.fy]);
    g.walkTo(X - 7, Y - 7); await sleep(250); await press('KeyD', 120);
    ok('v0.6.5: pressing a direction key drops the clicked walk', !g.path && !g.follow, g.path && g.path.length);
    for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) w.set(X - 5 + dx, Y + 5 + dy, '磚');
    w.set(X - 5, Y + 5, '草'); await until(() => p.moveT <= 0, 2000); const was = [p.x, p.y]; const r = g.walkTo(X - 5, Y + 5);
    ok('v0.6.5: a tile whose eight neighbours are all walls cannot be reached: a message, and no walking', !r && !g.path && g.msgText.indexOf('走不過去') >= 0 && p.x === was[0] && p.y === was[1]);
    for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) w.set(X + dx, Y + dy, '草');
    await until(() => p.moveT <= 0, 2000); p.x = p.rx = X; p.y = p.ry = Y; g.renderer.camInit = false; await sleep(80);
    const R = g.renderer, T = R.tile, cvs = document.getElementById('world'), at = (x, y) => [R.w / 2 - R.camX * T + (x + 0.5) * T, R.h / 2 - R.camY * T + (y + 0.5) * T];
    let [sxp, syp] = at(X - 4, Y);
    cvs.dispatchEvent(new MouseEvent('mousedown', { clientX: sxp, clientY: syp, button: 0, bubbles: true })); await sleep(30);
    ok('v0.6.5: a real left click on a tile four away starts the walk there', !!g.path && g.pathGoal && g.pathGoal.x === X - 4 && g.pathGoal.y === Y && !g.follow, g.pathGoal);
    cvs.dispatchEvent(new MouseEvent('mousemove', { clientX: sxp, clientY: syp, bubbles: true })); await sleep(30);
    ok('…the cell under the mouse and the path are drawn (mouse tracked)', !!g.mouse && g.mouse.x === sxp);
    await until(() => !g.path && p.moveT <= 0, 6000); g.mouse = null;
    ok('v0.7.1: …and since it is open grass, the click walks right onto it', p.x === X - 4 && p.y === Y, [p.x - X, p.y - Y]);
    p.x = p.rx = X; p.y = p.ry = Y; g.renderer.camInit = false; await sleep(80); w.set(X + 1, Y, '路'); [sxp, syp] = at(X + 1, Y);
    cvs.dispatchEvent(new MouseEvent('mousedown', { clientX: sxp, clientY: syp, button: 0, bubbles: true })); await until(() => !g.path && p.moveT <= 0, 3000);
    ok('v0.7.1: clicking the empty path tile right beside you steps onto it (nothing there to take)', p.x === X + 1 && p.y === Y, [p.x - X, p.y - Y]);
    p.x = p.rx = X; p.y = p.ry = Y; g.renderer.camInit = false; await sleep(80); w.set(X + 1, Y, '草'); g.action = null; [sxp, syp] = at(X + 1, Y);
    cvs.dispatchEvent(new MouseEvent('mousedown', { clientX: sxp, clientY: syp, button: 0, bubbles: true })); await sleep(30);
    ok('v0.7.1: clicking grass right beside you still gathers it, like E', p.x === X && !!g.action && g.action.ch === '草', [p.x - X, g.action && g.action.ch]);
    g.action = null; w.set(X + 1, Y, '草');
    p.x = p.rx = X; p.y = p.ry = Y; g.renderer.camInit = false; await sleep(80);
    const ox0 = g.ents.add('牛', X + 7, Y, { moveT: 99, calm: 99 }); await sleep(40); [sxp, syp] = at(ox0.rx, ox0.ry);
    cvs.dispatchEvent(new MouseEvent('mousedown', { clientX: sxp + 3, clientY: syp - 2, button: 2, bubbles: true })); await sleep(30);
    const following = g.follow === ox0;
    await sleep(500); ox0.x = ox0.rx = X + 6; ox0.y = ox0.ry = Y + 5;   // 走到一半，牛挪了
    await until(() => !g.follow && p.moveT <= 0, 8000);
    ok('v0.6.6: clicking a creature (either button) follows it, even when it moves, until it is right beside you and you face it', following && !g.follow && U.cheb(p.x, p.y, ox0.x, ox0.y) === 1 && faces(ox0.x, ox0.y) && g.msgText.indexOf('跟上了') >= 0, [following, p.x - X, p.y - Y, ox0.x - X, ox0.y - Y]);
    g.ents.remove(ox0);
    // v0.6.7：安全的路——先避開沼澤與霧障；繞不開才穿過去，並說一聲
    for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) w.set(X + dx, Y + dy, '草');
    p.x = p.rx = X; p.y = p.ry = Y; for (let dy = -4; dy <= 4; dy++) w.set(X + 3, Y + dy, '沼');
    const pb = g.findPath(X + 6, Y);
    ok('v0.6.7: the clicked path goes round a swamp rather than through it', !!pb && pb.every(([x, y]) => w.get(x, y) !== '沼') && pb.some(([x, y]) => Math.abs(y - Y) >= 5), pb && pb.length);
    for (let dy = -4; dy <= 4; dy++) w.set(X + 3, Y + dy, '草');
    const fogCells = []; for (let dy = -4; dy <= 4; dy++) fogCells.push((X + 3) + ',' + (Y + dy)); const fgw = w.addFog(fogCells, w.time + DAY);
    const pf = g.findPath(X + 6, Y);
    ok('v0.6.7: …and round a fog bank too', !!pf && pf.every(([x, y]) => !w.fogAt(x, y)), pf && pf.length);
    w.removeFog(fgw.id);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === 2) w.set(X + 6 + dx, Y + dy, '沼');
    w.set(X + 6, Y, '木'); const plan = g.planPath(X + 6, Y); await goTo(X + 6, Y);
    ok('v0.6.7: when every way crosses a swamp it still goes, and says so', !!plan && !plan.safe && U.cheb(p.x, p.y, X + 6, Y) === 1 && g.msgText.indexOf('只好穿過去') >= 0, [plan && plan.safe, p.x - X, p.y - Y]);
    for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) w.set(X + dx, Y + dy, w.base(X + dx, Y + dy)); p.x = p.rx = X; p.y = p.ry = Y; }
  // —— v0.6.7：= 捉、Q 餵、Shift+= 放大；Q 不再是囊往前一格；滑鼠左右鍵不分，點身旁一格跟 E 一樣
  { const X = p.x, Y = p.y; await until(() => p.moveT <= 0, 2000); g.ents.list = g.ents.list.filter(e => e.type === '龍');
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) w.set(X + dx, Y + dy, '草');
    face(1, 0); w.set(X + 1, Y, '水'); const fish = g.ents.add('魚', X + 1, Y, { moveT: 99 }); const rnd0 = Math.random; Math.random = () => 0.01; const f0 = g.count('魚');
    await press('Equal', 20); Math.random = rnd0;
    ok('v0.6.7: = catches the fish in front', g.count('魚') === f0 + 1 && !g.ents.list.includes(fish), [f0, g.count('魚')]);
    const t0 = g.renderer.tile; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Equal', shiftKey: true, bubbles: true })); await sleep(20); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Equal', bubbles: true }));
    ok('v0.6.7: Shift+= (the ＋ key) still zooms in', g.renderer.tile === Math.min(56, t0 + 4), [t0, g.renderer.tile]); g.renderer.tile = t0;
    w.set(X + 1, Y, '草'); const eg = g.ents.add('鷹', X + 1, Y, { moveT: 99, tame: true, sta: 20 }); g.addItem('魚', 1); const sel0 = p.sel, fish1 = g.count('魚');
    await press('KeyQ', 20);
    ok('v0.6.7: Q feeds the eagle in front a fish (and no longer steps the bag)', Math.abs(eg.sta - 60) < 1 && g.count('魚') === fish1 - 1 && p.sel === sel0, [eg.sta, g.count('魚'), p.sel, sel0]);
    g.ents.remove(eg); g.removeItem('魚', 99);
    g.addItem('磚', 1); hold('磚'); g.action = null; g.renderer.camInit = false; await sleep(80);
    const R = g.renderer, T = R.tile, cvs = document.getElementById('world'), cx = R.w / 2 - R.camX * T + (X + 1 + 0.5) * T, cy = R.h / 2 - R.camY * T + (Y + 0.5) * T;
    cvs.dispatchEvent(new MouseEvent('mousedown', { clientX: cx, clientY: cy, button: 2, bubbles: true })); await sleep(20);
    ok('v0.6.7: either mouse button on the tile beside you acts like E (gathers), never places', w.get(X + 1, Y) === '草' && !!g.action && g.action.type === 'gather', [w.get(X + 1, Y), g.action && g.action.type]);
    g.action = null; g.removeItem('磚', 9);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) w.set(X + dx, Y + dy, w.base(X + dx, Y + dy)); }
  // ============ v0.6.10：一日多長看難度（初履 420、人間 360、宗師 300） ============
  { const W = window.World, sv = JSON.parse(JSON.stringify(w.serialize())); sv.dayLen = 300; sv.time = 300 * 5 + 300 * 0.6; sv.scarecrows = { '0,0': sv.time + 100 };
    W.setDay(480); const we = new W(w.seed), fresh = we.time; we.restore(sv, 6); const keep = we.serialize().dayLen;
    W.setDay(DAY); const wn = new W(w.seed); wn.restore(w.serialize(), g.day());
    ok('v0.9.100: a new island starts just after that day\'s sunrise (480-s days); a 300-s save from before keeps day 6 and the time of day (0.6 → 0.6), countdowns kept', fresh === U.r4(480 * (window.CAL.dawn(0) + 0.01)) && we.time === U.r4(480 * 5 + 480 * 0.6) && Math.abs(we.scarecrows.get('0,0') - (we.time + 100)) < 1e-6 && keep === 480, [fresh, we.time]);
    ok('v0.6.10: a save made now reads back with its exact time', wn.time === U.r4(w.time) && wn.timeShift === 0 && W.DAY === DAY);
    const t0 = w.time; w.time = DAY * 3 + DAY * 0.5; const mid = g.dayT(), d4 = g.day(); w.time = DAY * 3 + 300; const notYet = g.day(); w.time = t0;
    ok('v0.6.10: the clock runs on 360-s days (300 s past day four\'s midnight is still day four)', mid === 0.5 && d4 === 4 && notYet === 4, [mid, d4, notYet]);
    const r0 = U.trueRand, cb = w.onWeather, ra = w.rainUntil, rn = w.nextRainAt; w.onWeather = null; U.trueRand = () => 0; w.rainUntil = 0; w.nextRainAt = w.time; w.step(p.x, p.y); const rainLen = w.rainUntil - w.time;
    U.trueRand = r0; w.onWeather = cb; w.rainUntil = ra; w.nextRainAt = rn;
    ok('v0.6.10: things counted in days follow the day (v0.9.100: the shortest rain is a quarter of 480 = 120 s)', Math.abs(rainLen - 120) <= 0.5, rainLen); }
  // ============ v0.8.10：命照難度加、神兵傷害照難度加；大魔王的時限；經卷認一隻、取錯經卷；影子六成九成、不取人命；測試格 ============
  { const E = g.ents, p0 = { x: p.x, y: p.y }, DIFF = XIEYI.DIFF, dk = g.diff, z = G.zones(g.seed).find(o => o.id === '封豨'), put = (x, y) => { p.x = p.rx = x; p.y = p.ry = y; E.px = x; E.py = y; };
    const keep = { cour: p.cour, bag: p.bag.slice(), tools: p.tools.slice(), tool: p.tool, azure: p.azure, bai: p.bai, zhu: p.zhu, pouches: p.pouches }, hog = () => E.list.find(o => o.type === '豨' && !o.shade);
    const reset = () => { p.fight = null; p.bosses = {}; p.feats = []; p.inBoss = {}; p.jing = []; p.puppet = 0; p.bossBuff = 0; p.trialTries = {}; p.trophies = {}; p.jingFor = null; p.shade9 = {}; p.jingCour = {}; p.scrolls = []; p.xuanjia = {}; p.trial = null; p.trialLockT = 0; p.lockT = 0; p.guardT = 0; E.list = E.list.filter(o => o.type !== '豨' && o.type !== '豬' && !o.shade); };
    const enter = () => { p.sailing = true; p.ship = World.newShip('孤帆'); put(z.x + 103, z.y); g.updateStats(0.05); put(z.x + 99, z.y); g.updateStats(0.05); };
    const out = () => { put(z.x + 120, z.y); g.updateStats(0.05); };
    // 命照難度加、四捨五入到百；神兵照難度加三到五分
    const hpRow = (k) => { g.diff = DIFF[k]; const r = [900, 650, 520, 2000, 1200, 1800].map(b => g.bigHp(b)).concat([g.godDmg('九閽鳴雷')]); g.diff = dk; return r.join(','); };
    ok('v0.8.10: life by difficulty, to the nearest hundred — 蜃 900 / 鑿齒 650 / 蠱雕 520 / 封豨 2000 / 六成影 1200 / 九成影 1800, and the god weapons +3/4/5%',
      hpRow('easy') === '1000,700,600,2200,1300,2000,123.6' && hpRow('normal') === '1100,800,700,2500,1500,2300,124.8' && hpRow('hard') === '1300,900,800,2900,1700,2600,126', [hpRow('easy'), hpRow('normal'), hpRow('hard')]);
    { const a = E.add('蜃', p.x + 30, p.y + 30, { moveT: 99 }), b = E.add('齒', p.x + 31, p.y + 30, { moveT: 99 }), c = E.add('雕', p.x + 32, p.y + 30, { moveT: 99, cryT: 99, diveT: 99 });
      ok('v0.8.10: the mini-bosses come out with the scaled life (normal: 1100, 800, 700)', a.hp === 1100 && a.max === 1100 && b.hp === 800 && c.hp === 700, [a.hp, b.hp, c.hp]); for (const e of [a, b, c]) E.remove(e); }
    { const a = E.add('蜃', p.x + 3, p.y + 3, { moveT: 99 }), c = E.add('雕', p.x + 5, p.y, { moveT: 99, cryT: 99, diveT: 99 }), far = E.add('齒', p.x + 25, p.y, { moveT: 99 }); a.hp = 550; g.miniSig = null; g.miniBars();   // v0.8.21 使用者定：小魔王一隻一條命條
      const mb = [...document.querySelectorAll('#minibars .minibar')], mbw = document.getElementById('minibars').getBoundingClientRect().width, a1 = mb.find(m => /蜃/.test(m.textContent));
      ok('v0.8.21: each mini-boss within twenty tiles has its own life bar (the 鑿齒 25 away has none), two thirds as long as the big boss bar, shrinking with its life', mb.length === 2 && !!a1 && /550／1100/.test(a1.textContent) && parseFloat(a1.querySelector('i').style.width) === 50 && Math.abs(mbw - Math.min(293, (innerWidth - 32) * 2 / 3)) < 2, [mb.length, mbw, a1 && a1.textContent]);
      a.hp = 0; g.kill(a); g.miniBars(); const az = [...document.querySelectorAll('#minibars .minibar')].find(m => /蜃/.test(m.textContent));
      ok('v0.8.21: slain, its bar drops to 0 and stays five seconds', !!az && az.classList.contains('dead') && /0／1100 · 斃了/.test(az.textContent) && parseFloat(az.querySelector('i').style.width) === 0 && g.miniZero[0].until - performance.now() > 4000, az && az.textContent);
      g.miniZero = []; E.remove(c); E.remove(far); g.miniBars(); ok('v0.8.21: …and with none near, no bars', document.querySelectorAll('#minibars .minibar').length === 0); }
    // 時限：連續在外 1800 息算認輸（人間），快到時先提醒
    reset(); p.jing = ['got']; p.jingFor = '封豨'; p.cour = 1000; enter(); g.bossYes(); out();
    const f1 = p.fight; ok('v0.8.10: walking out starts the clock — the toast gives 1800 in a row, 2880 in all, and the 7200 cap', !!f1 && f1.away && f1.awayAt !== undefined && /連續 1800 息/.test(toasts()) && /累積滿 2880 息/.test(toasts()) && /最多 7200 息/.test(toasts()));
    { const sz = g.bossZone('修蛇'), c0 = p.cour, zs = JSON.stringify(p.zones || null); put(sz.x, sz.y); g.updateStats(0.05);
      ok('v0.8.20: with the 封豨 fight hanging, 洞庭 opens no second fight (it used to drop the first one) — told to finish or yield, sent back out', p.fight === f1 && f1.away && !g.bossAsk && !E.list.some(o => o.type === '修蛇') && /戰事未了/.test(toasts()) && /先回桑林打完，或認輸/.test(toasts()) && Math.hypot(p.x - sz.x, p.y - sz.y) > 120, [p.x - sz.x, p.y - sz.y]); out(); p.cour = c0; p.zones = JSON.parse(zs); }   // 第一次到洞庭的膽氣不算進後面的帳
    g.bossSig = ''; g.bossBar(); const bbA = document.getElementById('bossbar');
    ok('v0.8.10: while away the bar stays up and counts — out N／1800, total N／2880, time left', !bbA.classList.contains('hidden') && bbA.classList.contains('away') && /在外 0／1800/.test(bbA.textContent) && /累積 0／2880/.test(bbA.textContent), bbA.textContent);
    w.time += 1500; g.updateStats(0.05); ok('v0.8.10: with less than a day to go it warns once', !!p.fight && /再不回桑林/.test(toasts()));
    w.time += 301; g.updateStats(0.05);
    ok('v0.8.10: 1800 breaths away in a row — counted as giving up: courage down three tenths (v0.8.13), the fight is over', !p.fight && p.cour === 700 && /逾時判負/.test(toasts()) && /連續 1800 息沒回桑林/.test(toasts()), p.cour);
    // 累積在外 2880 息
    reset(); p.jing = ['got']; p.jingFor = '封豨'; p.cour = 1000; enter(); g.bossYes();
    for (let i = 0; i < 2; i++) { out(); w.time += 1000; g.updateStats(0.05); put(z.x + 99, z.y); g.updateStats(0.05); }
    const sum2 = p.fight && p.fight.awaySum; out(); w.time += 879; g.updateStats(0.05); const still = !!p.fight; w.time += 2; g.updateStats(0.05);
    ok('v0.8.10: away 1000 + 1000 + 880 in all (never 1800 in a row) — 2880 is reached, counted as giving up', sum2 === 2000 && still && !p.fight && p.cour === 700 && /在地界外累積滿 2880 息/.test(toasts()), [sum2, still]);
    // 整場 7200 息
    reset(); p.jing = ['got']; p.jingFor = '封豨'; p.cour = 1000; enter(); g.bossYes(); w.time += 7201; g.updateStats(0.05);
    ok('v0.8.10: 7200 breaths after 進去 with no winner — the fight is lost (as giving up) and you are put outside', !p.fight && p.cour === 700 && /打了 7200 息還沒分出勝負/.test(toasts()) && p.x === z.x + 103, p.x - z.x);
    // v0.8.13 使用者定：死了也取消這一輪沒取經的加成與指定；死在魔王手上膽氣只減四成
    reset(); p.xuan = { day: 1 }; p.cour = 1000; enter(); g.bossYes(); g.bossYes(); const lay = !!p.fight && p.fight.penal && g.buffLayers() === 1 && p.bossBuff === 0 && g.beadOf('封豨') === 'fightNo';
    p.lastHit = { kind: '力', by: '封豨', big: true, t: w.time }; p.hp = 0; g.die('傷'); const dt13 = document.getElementById('dead-text').textContent;
    ok('v0.8.13: dying with the layer on cancels it — no layer, the black question mark wiped (v0.8.21); the fight is over', lay && p.bossBuff === 0 && g.buffLayers() === 0 && g.beadOf('封豨') === '' && !p.fight && /那一層取消了/.test(dt13) && p.deathKeep === 0.7, [lay, p.bossBuff, dt13.slice(-60)]);
    g.respawn(); ok('v0.8.13: …and courage loses three tenths on 人間 (1000 → 700; v0.9.65, it was four tenths)', p.cour === 700, p.cour); p.sailing = false; p.ship = null;
    // 拿錯經卷（v0.8.21 使用者定：照樣加一層；紅色「確認」按兩次；認輸了那一卷還在。v0.8.22 使用者定：斃得了，斃了的那顆打黑叉，手上那一卷的紅圈不變）
    reset(); p.xuan = { day: 1 }; p.jingFor = '修蛇'; p.cour = 1000; enter();
    const wt = document.getElementById('bossask-title').textContent, wa = document.getElementById('bossask-text').textContent, yb = document.getElementById('bossask-yes');
    ok('v0.8.22: carrying another boss\'s scroll into 桑林 — 此卷非彼卷, which scroll you hold, +20%; slain it is a black cross and the scroll stays; a red 確認, two presses', /此卷非彼卷/.test(wt) && /你手上是修蛇卷/.test(wa) && !/打不死/.test(wa) && /打上黑叉；手上的修蛇卷還在/.test(wa) && /紅色的「確認」/.test(wa) && yb.textContent === '確認' && yb.classList.contains('red'), wa.slice(-160));
    { const rows = document.querySelectorAll('#bossask-saveas .saveas-slot'), k0 = XIEYI.Game.readSave(7); rows[6].click(); const s7 = XIEYI.Game.readSave(7), lv = XIEYI.Game.readSave(0);
      ok('v0.9.41: the boss dialog offers the eight slots to save to before going in — one click on an empty slot saves this moment there, and the dialog stays open', rows.length === 8 && !hidden('bossask') && !!s7 && s7.gid === g.gid && Math.abs(s7.world.time - w.time) < 1e-3 && lv.mark && lv.mark.n === 7 && /存好了，第七格/.test(document.getElementById('bossask-saveas-note').textContent), [rows.length, !!s7]);
      if (k0) localStorage.setItem(XIEYI.Game.slotKey(7), JSON.stringify(k0)); else XIEYI.Game.clearSave(7); g.mark = null; }
    g.bossYes(); const arm1 = !p.fight && yb.textContent === '再按一次確認'; g.bossYes();
    ok('v0.8.21: …two presses go in; the fight carries a layer (2500 → 3000), the 封豨 bead is a black question mark, the 修蛇 bead a red ring', arm1 && !!p.fight && p.fight.wrong && p.fight.penal && g.buffLayers() === 1 && hog().max === 3000 && g.beadOf('封豨') === 'fightNo' && g.beadOf('修蛇') === 'held' && p.jingFor === '修蛇', [arm1, g.buffLayers(), hog() && hog().max]);
    g.bossSig = ''; g.bossBar(); ok('v0.8.22: the life bar no longer says it will not die', !document.getElementById('bossbar').classList.contains('wrong') && !/打不死/.test(document.getElementById('bossbar').textContent));
    g.fleeButton(); g.fleeButton(); g.bossBar(); ok('v0.8.21: giving up takes the layer back; the 修蛇卷 is still held (red ring), the 封豨 bead grey again', !p.fight && g.buffLayers() === 0 && p.bossBuff === 0 && g.beadOf('封豨') === '' && g.beadOf('修蛇') === 'held' && p.jingFor === '修蛇');
    reset(); p.xuan = { day: 1 }; p.jingFor = '修蛇'; p.scrolls = [{ id: '修蛇', slot: 2, day: 1, k: 0.9 }]; p.cour = 1000; enter(); g.bossYes(); g.bossYes();
    { const hw = hog(); hw.hp = 0; g.kill(hw);
      ok('v0.8.22: with the wrong scroll 封豨 can be slain — its bead a black cross, the layer kept for the rest, the 修蛇卷 still held (red ring, not dust)', !E.list.includes(hw) && !!p.bosses['封豨'] && p.bosses['封豨'].jing === false && g.beadOf('封豨') === 'miss' && g.beadOf('修蛇') === 'held' && p.jingFor === '修蛇' && !p.scrolls[0].dust && p.bossBuff === 1 && !p.fight && /手上的修蛇卷還在/.test(toasts()), [g.beadOf('封豨'), p.bossBuff]); }
    // 影子：九成的；打不死人——命留一點、鎖命十五息、試煉沒過；鎖命時走進別的地界就不算了
    reset(); p.sailing = false; p.ship = null; p.xuan = { day: 1 }; const xz = G.zones(g.seed).find(o => o.id === '玄武'); put(xz.x + 3, xz.y);
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 16; dx++) if (G.DB[w.get(xz.x + dx, xz.y + dy)].walk <= 0) w.set(xz.x + dx, xz.y + dy, '草');
    g.startTrial('封豨', 0.9); const s9 = E.list.find(o => o.shade === '豨影');
    ok('v0.8.10: the 九成 shade has 2300 life on normal and hits at nine tenths', !!s9 && s9.hp === 2300 && s9.k === 0.9 && p.trial.k === 0.9, s9 && s9.hp);
    const c0 = p.cour, d0 = p.deaths; p.hp = 5; g.bossHit(s9, 40, '力', '撞');
    ok('v0.8.10: a shade never kills — at one life 玄武 takes the shade back, locks your life 15 breaths, the trial is failed: 不要氣餒，再接再厲', p.hp === 1 && !p.trial && !E.list.some(o => o.shade) && p.trialLockT === 15 && /不要氣餒，再接再厲/.test(toasts()) && !p.dead && p.deaths === d0 && p.cour === c0, [p.hp, p.trialLockT]);
    ok('v0.8.10: while locked nothing takes your life, and you cannot die', g.hurt(50, '力', { name: '虎' }) === 0 && (p.hp = 0, g.die('傷'), !p.dead && p.hp === 1));
    const tz = G.zones(g.seed).find(o => o.id === '白虎'); put(tz.x, tz.y); g.trialTick(0.01);
    ok('v0.8.10: stepping into another ground ends the lock', p.trialLockT === 0 && /不算了/.test(g.msgText), g.msgText); put(xz.x + 3, xz.y); p.hp = 100;
    g.startTrial('封豨', 0.9); g.kill(E.list.find(o => o.shade === '豨影'));
    g.bossSig = ''; g.bossBar(); { const bz = document.getElementById('bossbar'); ok('v0.8.20: a slain shade drops to 0 too, in the shade style', !bz.classList.contains('hidden') && bz.classList.contains('shade') && /豨影/.test(bz.textContent) && /^豨影0／/.test(bz.textContent), bz.textContent); g.bossZero.until = 0; g.bossBar(); ok('v0.8.20: …and goes', bz.classList.contains('hidden')); }
    ok('v0.8.10: slay the 九成 shade — the 封豨卷 is yours with no reminder', p.jingFor === '封豨' && p.shade9['封豨'] === true && p.scrolls.length === 1 && p.scrolls[0].k === 0.9, p.shade9);
    // v0.8.22 使用者定：有黑叉，影子每叉加兩成五；六成的隨你打，九成的一卷最多三回
    { p.bosses = { '修蛇': { diff: 'normal', solo: true, day: 1, jing: false } }; p.trialTries = {}; p.hp = 100; p.jingFor = null;
      g.jingTalk(); const jx = document.getElementById('talk-text').textContent, jl = [...document.querySelectorAll('#talk-row button')].map(b => b.textContent).join('|'); g.talkPick('last');
      ok('v0.8.22: with a black cross 玄武 says shades are +25% a cross; 六成 as often as you like, 九成 ten tries a boss scroll (v0.8.24; 共工 three)', /1 個黑叉/.test(jx) && /\+25%/.test(jx) && /六成的隨你打/.test(jx) && /最多試 10 回/.test(jx) && /只有 3 回/.test(jx) && /九成還剩 10 回/.test(jl), jx.slice(0, 200));
      g.pickShade('封豨'); const ps = [...document.querySelectorAll('#talk-row button')].map(b => b.textContent); g.talkPick('last');
      ok('v0.8.22: …and offers both, the 九成 with its tries left', ps.length === 3 && /六成/.test(ps[0]) && /九成.*還剩 10 回/.test(ps[1]), ps);
      g.startTrial('封豨', 0.6); const s6 = E.list.find(o => o.shade === '豨影');
      ok('v0.8.22: a 六成 shade with one cross: 2000 × 0.6 × 1.25 on normal → 1900, no try used', !!s6 && s6.k === 0.6 && s6.tk === 1.25 && s6.max === 1900 && !p.trialTries['封豨'], s6 && [s6.k, s6.tk, s6.max]);
      g.endTrial(); g.startTrial('封豨', 0.9); const sx = E.list.find(o => o.shade === '豨影');
      ok('v0.8.22: the 九成 shade: 2000 × 0.9 × 1.25 → 2800, one try used', !!sx && sx.k === 0.9 && sx.tk === 1.25 && sx.max === 2800 && p.trialTries['封豨'] === 1, sx && [sx.k, sx.tk, sx.max]);
      const dx = g.bossHit(sx, 20, '力', '撞'); ok('v0.8.22: …and hits at 0.9 × 1.25 (20 → 22.5, then armour)', Math.abs(dx - U.r4(22.5 * g.takenMult())) < 1e-6, dx); p.hp = 100;
      for (let i = 0; i < 9; i++) { g.endTrial(); g.startTrial('封豨', 0.9); } g.endTrial(); const n3 = p.trialTries['封豨']; g.startTrial('封豨', 0.9); const no9 = !p.trial && /試了 10 回，不給了/.test(g.msgText);
      g.pickShade('封豨'); const off9 = document.querySelectorAll('#talk-row button')[1].disabled; g.talkPick('last');
      g.startTrial('封豨', 0.6); const yes6 = !!p.trial && p.trial.k === 0.6;
      ok('v0.8.24: ten 九成 tries a boss scroll with a cross — the eleventh is refused (greyed in the dialog); the 六成 is still given; 共工\'s trial would have three', n3 === 10 && no9 && off9 && yes6 && g.trialCap('共工') === 3 && g.trialCap('修蛇') === 10, [n3, no9, off9, yes6]);
      g.endTrial(); p.bosses = {}; p.trialTries = {}; }
    // v0.8.22 使用者定：經卷一隻只取一次、一次只拿一卷；拿著這卷、拿著別卷、斃過的，影子都只是練手（不給經、不給膽氣）
    { p.bosses = {}; p.trialTries = {}; p.jingFor = '修蛇'; p.scrolls = [{ id: '修蛇', slot: 2, day: 1, k: 0.9 }]; p.jingCour = {}; p.shade9 = {}; p.hp = 100; const c0 = p.cour;
      g.jingTalk(); const jx = document.getElementById('talk-text').textContent, jl = [...document.querySelectorAll('#talk-row button')].map(b => b.textContent).join('|'); g.talkPick('last');
      ok('v0.8.22: holding the 修蛇卷, 玄武 says one scroll at a time; 封豨卷 can be swapped for or practised (v0.8.23)', /一次只拿一卷/.test(jx) && /要取別卷就得換/.test(jx) && /封豨卷（[^|]*　換或練手/.test(jl) && /修蛇卷（[^|]*拿著了，練手/.test(jl), jl);
      g.pickShade('封豨'); const pt = document.getElementById('talk-text').textContent, pb = [...document.querySelectorAll('#talk-row button')].map(b => b.textContent);
      ok('v0.8.23: 玄武 asks first whether to swap — the 修蛇卷 would be gone for good; 不換 comes first so Enter cannot swap by accident', /你手上還有修蛇卷/.test(pt) && /再也取不回來/.test(pt) && /不換，只練手/.test(pb[0]) && /換：斃了豨影就換成封豨卷/.test(pb[1]), pb);
      g.talkPick('first'); const pt2 = document.getElementById('talk-text').textContent; g.talkPick('last');
      g.startTrial('封豨', 0.9); const pr = p.trial && p.trial.give === false && /練手/.test(toasts()); g.kill(E.list.find(o => o.shade === '豨影'));
      ok('v0.8.22: a practice shade slain gives no scroll and no courage — still the 修蛇卷, one scroll on record; the 九成 is noted', /只是練手/.test(pt2) && pr && p.jingFor === '修蛇' && p.scrolls.length === 1 && p.cour === c0 && p.shade9['封豨'] === true && /練手一回/.test(toasts()), [pr, p.jingFor, p.cour - c0]);
      g.bossSig = ''; g.bossBar(); ok('v0.8.22: …its bar drops to 0 marked practice', /練手/.test(document.getElementById('bossbar').textContent), document.getElementById('bossbar').textContent); g.bossZero.until = 0; g.bossBar();
      p.jingFor = null; p.bosses = { '封豨': { diff: 'normal', solo: true, day: 1, jing: true } }; g.startTrial('封豨', 0.6); const gv = p.trial && p.trial.give; g.endTrial();
      ok('v0.8.22: 封豨 already slain — its shade is practice too', gv === false);
      // v0.8.23 換卷：說好了換，斃了影子就換成這一卷，手上那一卷散了、再也取不回來
      p.bosses = {}; p.jingFor = '修蛇'; p.scrolls = [{ id: '修蛇', slot: 2, day: 1, k: 0.9 }]; p.jingCour = {}; const c1 = p.cour;
      g.pickShade('封豨'); g.talkPick(1); const tier = document.getElementById('talk-text').textContent; g.talkPick('last'); g.startTrial('封豨', 0.6, true); const sw = p.trial && p.trial.give && p.trial.swap; g.kill(E.list.find(o => o.shade === '豨影'));
      ok('v0.8.23: …choosing to swap, the slain shade gives the 封豨卷; the 修蛇卷 is gone (recorded as lost), courage as usual', /手上的修蛇卷就散了/.test(tier) && sw && p.jingFor === '封豨' && p.scrolls.find(x => x.id === '修蛇').lost > 0 && p.cour > c1 && /修蛇卷散了，再也取不回來/.test(toasts()), [sw, p.jingFor, p.scrolls]);
      ok('v0.8.23: …the lost 修蛇卷 cannot be taken again — its shade is practice, and 玄武 marks it 取過了', g.jingTaken('修蛇') && !g.jingGives('修蛇', true) && !g.canSwap('修蛇') && (g.jingTalk(), /修蛇卷（[^|]*取過了，練手/.test([...document.querySelectorAll('#talk-row button')].map(b => b.textContent).join('|'))));
      g.talkPick('last');
      p.bosses = {}; p.jingFor = '封豨'; p.scrolls = [{ id: '封豨', slot: 0, day: 1, k: 0.9 }]; p.shade9 = { '封豨': true }; }   // 回到上面斃了九成豨影的樣子，下面存讀檔接著用
    // 存讀檔：經卷認哪一隻、斃過九成的、掛著的戰事帶時限
    p.fight = { id: '封豨', solo: true, at: U.r4(w.time - 100), away: true, awayAt: U.r4(w.time - 50), awaySum: 30, clock: 1 }; g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))); p.jingFor = null; p.shade9 = {}; p.fight = null; g.load(sv);
    const tm = g.bossTimes(p.fight);
    ok('v0.8.10: the scroll\'s boss, the 九成 mark and the fight clock are saved and read back', p.jingFor === '封豨' && p.shade9['封豨'] && Math.abs(tm.sum - 80) < 0.1 && Math.abs(tm.all - 100) < 0.1, [tm.sum, tm.all]);
    // v0.8.9 的存檔：取過的經不認哪一隻（那時只有封豨卷）、掛著的戰事沒記在外的時刻
    const old = JSON.parse(JSON.stringify(sv)); delete old.player.jingFor; old.player.jing = ['got']; old.player.fight = { id: '封豨', solo: true, at: 0, away: true }; g.load(old);
    ok('v0.8.10: an older save — its scroll is read as 封豨卷, and a fight left hanging starts counting from now', p.jingFor === '封豨' && p.fight.awayAt === U.r4(w.time), p.jingFor);
    { const t9 = g.bossTimes(p.fight), lost = g.bossClock(p.fight);
      ok('v0.8.15 自查: a v0.8.9 fight (pressed 進去 at time 0, long ago) gets its one-fight clock from the load too — not judged lost on loading', p.fight && p.fight.clock === 1 && p.fight.at === U.r4(w.time) && t9.all === 0 && !lost, [t9.all, lost]); }
    reset();
    // 測試格（這裡把這一局暫時當成測試格；第六到八格開出來的在起始頁那段測）
    { const kb = p.bag, kt = p.tools, ktool = p.tool, kk = p.testKit; p.bag = []; p.tools = []; p.tool = -1; p.testKit = false; g.test = true; g.testKit();
      ok('v0.8.10 測試格: the pouches are full (32 + v0.8.14 的 30 = 62 in the bag, 14 tools), the god weapons are given (v0.8.25: all three), courage is ∞', g.slots() === 62 && g.toolSlots() === 14 && p.tools.some(s => s.n === '九閽鳴雷') && p.tools.some(s => s.n === '燭龍焚溟') && p.tools.some(s => s.n === '青冥落羽') && p.testKit === 2 && g.level() === 99 && !!document.getElementById('testtag'));
      g.addItem('木', 3); g.addItem('木', 2); const wd = p.bag.filter(s => s.n === '木'); g.removeItem('木', 5);
      ok('v0.8.10 測試格: what you gather is ∞ (one stack) and using it takes none', g.count('木') === Infinity && wd.length === 1 && wd[0].inf && g.canAdd('木', 999));
      g.barSig = ''; g.buildBag(); ok('v0.8.10 測試格: the bag shows ∞', /∞/.test(document.getElementById('bagbar').textContent));
      const ck = U.key(p.x + 40, p.y + 40); w.chests.set(ck, []); g.chestAt = ck; g.moveStack('bag', p.bag.findIndex(s => s.n === '木')); const box = w.chests.get(ck);
      g.moveStack('chest', 0); ok('v0.8.10 測試格: in a chest it is still ∞, and comes back ∞', box.length === 0 && g.count('木') === Infinity); g.chestAt = null; w.chests.delete(ck);
      p.hp = p.hpMax; const dz = g.hurt(30, '力', { name: '虎' }); p.hp = 0; g.die('傷');
      ok('v0.8.10 測試格: a blow shows its number but takes no life; you cannot die', dz > 0 && !p.dead && p.hp === p.hpMax);
      p.food = 1; p.san = 3; g.updateStats(0.05); ok('v0.8.10 測試格: 飽暖力愜 stay full', p.food === 100 && p.warm === 100 && p.san === 100 && p.sta === p.staMax);
      const gt = p.tools.find(s => s.n === '九閽鳴雷'); p.tool = p.tools.indexOf(gt); const gd0 = gt.dur; g.wearTool(); g.addCourage(50);
      ok('v0.8.10 測試格: god weapons do not wear, courage stays ∞, the 鼎 never fails', gt.dur === gd0 && g.level() === 99 && g.pillChance('蟾蜍肉') === 1);
      g.save(); const ts = XIEYI.Game.readSave(g.slot); ok('v0.8.10 測試格: the save card says 膽氣第 ∞ 重', ts.test === true && XIEYI.Game.summary(ts).level === '∞');
      g.test = false; const tag = document.getElementById('testtag'); if (tag) tag.remove(); p.bag = kb; p.tools = kt; p.tool = ktool; p.testKit = kk; g.save(); }
    g.diff = dk; p.cour = keep.cour; p.bag = keep.bag; p.tools = keep.tools; p.tool = keep.tool; p.azure = keep.azure; p.bai = keep.bai; p.zhu = keep.zhu; p.pouches = keep.pouches; p.hp = 100; p.sailing = false; p.ship = null; p.xuan = undefined;
    p.creatures = p.creatures.filter(c => c !== '豨'); if (p.codex) delete p.codex['封豨']; reset(); g.barSig = ''; g.courSig = ''; g.bossSig = ''; put(p0.x, p0.y); }
  // ============ v0.8.9：沒取經闖地界的加成、指定先斃哪一隻、認輸；同屬性護駕；台擋不住封豨；戰利品；惜字亭換鎢鋼；碑的路、綠洲溫泉 ============
  { const E = g.ents, p0 = { x: p.x, y: p.y }, z = G.zones(g.seed).find(o => o.id === '封豨'), put = (x, y) => { p.x = p.rx = x; p.y = p.ry = y; E.px = x; E.py = y; };
    const keep = { cour: p.cour, bag: p.bag.slice(), tools: p.tools.slice(), tool: p.tool, azure: p.azure, bai: p.bai, zhu: p.zhu }, hog = () => E.list.find(o => o.type === '豨' && !o.shade);
    const reset = () => { p.fight = null; p.bosses = {}; p.feats = []; p.inBoss = {}; p.jing = []; p.puppet = 0; p.bossBuff = 0; p.trialTries = {}; p.trophies = {}; p.jingFor = null; p.shade9 = {}; p.trialLockT = 0; p.lockT = 0; p.guardT = 0; E.list = E.list.filter(o => o.type !== '豨' && o.type !== '豬'); };
    const enter = () => { p.sailing = true; p.ship = World.newShip('孤帆'); put(z.x + 103, z.y); g.updateStats(0.05); put(z.x + 99, z.y); g.updateStats(0.05); };
    reset(); p.xuan = { day: 1 }; enter(); const t1 = document.getElementById('bossask-title').textContent, a1 = document.getElementById('bossask-text').textContent;
    const yb0 = document.getElementById('bossask-yes');
    ok('v0.8.21: without the scroll the window asks 此去無經，當真要闖？ — +20% on it and every boss left, kept for good if slain, death or 認輸 takes it back; a black 確認, two presses', /當真要闖/.test(t1) && /加兩成/.test(a1) && /永久留著/.test(a1) && /這一層取消/.test(a1) && /黑色的「確認」/.test(a1) && yb0.textContent === '確認' && !yb0.classList.contains('red'), t1);
    g.bossYes(); const armedOnly = !p.fight && !hidden('bossask') && /再按一次確認/.test(yb0.textContent);
    ok('v0.8.10: without the scroll, the first 確認 only arms it — it takes two presses', armedOnly);
    g.bossYes(); const h = hog();
    ok('v0.8.21: going in without the scroll: +20% on this fight, base-additive (2000 × 1.25 = 2500 on normal → 3000); the layer rides on the fight until it is won; no boss to slay first', !!p.fight && p.fight.penal && !p.fight.wrong && p.bossBuff === 0 && g.buffLayers() === 1 && h && h.max === 3000 && h.hp === 3000, [g.buffLayers(), h && h.max]);
    g.courSig = ''; await sleep(150); ok('v0.8.21: …the first bead (封豨) is a black question mark', document.querySelectorAll('#jingbeads i')[0].className === 'fightNo', document.querySelectorAll('#jingbeads i')[0].className);
    p.sailing = false; p.ship = null; put(h.x + 2, h.y); w.set(p.x, p.y, '草'); p.hp = 100; p.bai = false; p.azure = false; p.zhu = false;
    const d1 = g.bossHit(h, 20, '力', '撞'); ok('v0.8.21: its blows carry the +20% too (20 → 24, then armour)', Math.abs(d1 - U.r4(24 * g.takenMult())) < 1e-6, d1);
    p.hp = 100; w.set(p.x, p.y, '台'); h.state = 'charge'; h.cdx = 1; h.cdy = 0; h.chargeHit = false; h.x = p.x - 3; h.y = p.y; h.moveT = 0; for (let i = 0; i < 4 && h.state === 'charge'; i++) { h.moveT = 0; E.hogAct(h, g, p, false, false); }
    ok('v0.8.9: a 台 does not stop the charge — no stun, you take it', p.hp < 100 && !(h.stunT > 0), [100 - p.hp]); w.set(p.x, p.y, '草'); p.hp = 100;
    // 走出去再進來：加成不再加；戰事掛著時玄武不給取經（v0.8.21）
    p.sailing = true; p.ship = World.newShip('孤帆'); put(z.x + 120, z.y); g.updateStats(0.05); g.jingTalk(); const jt = document.getElementById('talk-text').textContent; g.talkPick('last');
    ok('v0.8.21: while a fight hangs, 玄武 will not hand out a scroll', /還沒了結/.test(jt) && /認輸/.test(jt), jt);
    put(z.x + 99, z.y); g.updateStats(0.05); ok('v0.8.9: going back in the same fight adds no second layer', g.buffLayers() === 1 && hog() && hog().max === 3000);
    // 認輸：膽氣減三成、神兵耐久掉當下的兩成（v0.8.13）；這一輪的加成取消、問號抹掉；送回地界外
    g.bossZero = null; g.bossSig = null; g.bossBar(); const bbShown = !document.getElementById('bossbar').classList.contains('hidden');
    p.cour = 1000; p.tools = [{ n: '九閽鳴雷', c: 1, dur: 100 }]; p.tool = 0; g.fleeButton(); g.fleeButton();
    g.bossBar(); ok('v0.8.20: after 認輸 the life bar goes away (since v0.8.7 it stayed up after a fight ended without a kill)', bbShown && document.getElementById('bossbar').classList.contains('hidden'));
    ok('v0.8.9: 認輸 — courage down three tenths, a god weapon loses a fifth of its present durability (100 → 80; v0.8.13, it used to be a fifth of the full 199), the layer and the question mark are gone, back outside the ground (v0.8.16: to the last tile outside, where you came back in)', p.cour === 700 && Math.abs(p.tools[0].dur - 80) < 1e-6 && p.bossBuff === 0 && g.buffLayers() === 0 && g.beadOf('封豨') === '' && !p.fight && p.x === z.x + 120, [p.cour, p.tools[0].dur, p.bossBuff, p.x - z.x]);
    // 取了經再進去：不加；斃之得豨牙，給玄武看
    p.jingFor = '封豨'; p.inBoss = {}; put(z.x + 99, z.y); g.updateStats(0.05); const a3 = document.getElementById('bossask-text').textContent; g.bossYes();
    ok('v0.8.9: with the scroll taken there is no question and no layer (one press); the bead is a red question mark (v0.8.21)', !/當真要闖/.test(a3) && g.buffLayers() === 0 && hog().max === 2500 && g.beadOf('封豨') === 'fightJing');
    g.kill(hog()); ok('v0.8.21: slaying 封豨 with its scroll — a 豨牙 (no bag slot) for 玄武, the bead a solid vermilion dot, the 虎魄 third of the soul ring lights', p.trophies['封豨'] && p.trophies['封豨'].n === '豨牙' && !g.has('豨牙') && g.beadOf('封豨') === 'won' && p.bosses['封豨'].jing === true && /豨牙/.test(toasts()) && /虎魄亮了起來/.test(toasts()), p.trophies);
    { g.courSig = ''; await sleep(100); const rg = document.getElementById('soulring'), ft = p.feats[p.feats.length - 1].text;
      ok('v0.8.21: …the ring shows it in full colour, and the feat records the difficulty and that it was solo, with no layer', rg.classList.contains('b') && !rg.classList.contains('b1') && /禽封豨於桑林 · 人間 · 獨力$/.test(ft), [rg.className, ft]); }
    g.bossSig = ''; g.bossBar(); { const bz = document.getElementById('bossbar'); ok('v0.8.20: slain — the life bar drops to 0 and stays five seconds (v0.8.21)', !bz.classList.contains('hidden') && /^封豨/.test(bz.textContent) && /0／2500/.test(bz.textContent) && /斃了/.test(bz.textContent) && document.getElementById('bossbar-fill').style.width === '0%' && g.bossZero.until - performance.now() > 4000, bz.textContent);
      g.bossZero.until = 0; g.bossBar(); ok('v0.8.20: …then it goes', bz.classList.contains('hidden')); }
    g.jingTalk(); const jt2 = document.getElementById('talk-text').textContent; g.talkPick('last');
    ok('v0.8.9: 玄武 looks at the 豨牙 the next time you come', /豨牙/.test(jt2) && p.trophies['封豨'].shown, jt2.slice(0, 60));
    // 沒拿經斃了（v0.8.21 使用者定）：照樣得戰利品與魂環；珠打黑叉、這一層永久留著、玄武偶多一重、成就寫明加成
    reset(); enter(); g.bossYes(); g.bossYes(); g.kill(hog());
    ok('v0.8.21: slain without the scroll — 豨牙 and 虎魄 all the same; the bead a black cross; the layer stays for good (+20%); the 玄武偶 grows; the feat writes +20% and 無經', !!p.bosses['封豨'] && p.bosses['封豨'].jing === false && g.beadOf('封豨') === 'miss' && p.bossBuff === 1 && g.buffLayers() === 1 && !p.fight && p.puppet === 1 && /\+20%/.test(p.feats[0].text) && /無經/.test(p.feats[0].text) && !!p.trophies['封豨'] && /黑叉/.test(toasts()), p.feats[0] && p.feats[0].text);
    ok('v0.8.33: …and the banner no longer promises a separate 玄武偶 (the 玄武偶 is the shadow) — it says the shadows grow', !/玄武偶/.test(toasts()) && /影子 \+25%/.test(toasts()), toasts().slice(0, 160));
    p.fight = { id: '修蛇', penal: true }; const k2 = g.buffK(); p.fight = null;
    ok('v0.8.21: layers add on the base, not multiply — one cross plus a fight without the scroll is ×1.4, not ×1.44', g.buffK() === 1.2 && Math.abs(k2 - 1.4) < 1e-9, k2);
    // 護駕：只有同一屬性的（封豨是白虎）
    reset(); p.jingFor = '封豨'; enter(); g.bossYes(); const h4 = hog(); p.sailing = false; p.ship = null; put(h4.x + 2, h4.y); p.azure = true; p.zhu = true; p.bai = false; g.diff = XIEYI.DIFF.normal; p.hp = 5; g.bossHit(h4, 40, '力', '豕突'); g.bossTick(1.6);
    ok('v0.8.9: only the guardian of the same quarter comes — 青龍 and 朱雀 do not guard against 封豨', !(p.guardT > 0) && !p.fight.guarded && /白虎沒來/.test(g.msgText), g.msgText);
    p.hp = 100; reset();
    // 存讀檔
    p.bossBuff = 2; p.trialTries = { '修蛇': 2 }; p.trophies = { '封豨': { n: '豨牙', day: 3 } }; g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))); p.bossBuff = 0; p.trialTries = {}; p.trophies = {}; g.load(sv);
    ok('v0.8.21: the layers, the trial tries and the trophies are saved and read back', p.bossBuff === 2 && p.trialTries['修蛇'] === 2 && p.trophies['封豨'].n === '豨牙' && !('roundPenal' in sv.player) && !('bound' in sv.player));
    { const ov = JSON.parse(JSON.stringify(sv)); Object.assign(ov.player, { bossBuff: 2, roundPenal: true, bound: '封豨', jing: ['miss'], jingFor: null, bosses: { '修蛇': { diff: 'normal', solo: true, day: 3, buff: 1 } }, fight: { id: '封豨', solo: true, at: U.r4(w.time), away: true, awayAt: U.r4(w.time), clock: 1 } }); delete ov.player.trialTries; g.load(ov);
      ok('v0.8.21: an older save — beads become per boss (修蛇 slain without its scroll → black cross), the layer of the fight in hand moves onto the fight, no boss to slay first', p.bosses['修蛇'].jing === false && g.beadOf('修蛇') === 'miss' && p.bossBuff === 1 && p.fight.penal && g.buffLayers() === 2 && p.bound === undefined && p.roundPenal === undefined && g.beadOf('封豨') === 'fightNo' && Object.keys(p.trialTries).length === 0, [p.bossBuff, g.buffLayers()]); }
    reset();
    // 惜字亭：九塊殘體換兩塊鎢鋼（先燒求教過那隻的殘體）
    { const pv = { x: p0.x + 3, y: p0.y }, t0 = w.get(pv.x, pv.y); w.set(pv.x, pv.y, '亭'); put(pv.x - 1, pv.y); p.fx = 1; p.fy = 0; p.xuan = { day: 1 }; p.wish = { day: 2 };
      g.removeItem('蜃殘體', 99); g.removeItem('鑿齒殘體', 99); g.removeItem('蠱雕殘體', 99); g.removeItem('鎢鋼', 99); g.addItem('蜃殘體', 5); g.addItem('鑿齒殘體', 6); p.azure = true; p.bai = false;
      g.pressGather(); const offOk = !document.querySelector('#talk-row button').disabled; g.talkPick(0); const bt = document.getElementById('talk-text').textContent; g.talkPick(0);
      ok('v0.8.9: at the 惜字亭, nine 殘體 of any kind burn into two 鎢鋼 — the kind whose guardian you already met burns first, and it asks with the counts', offOk && /蜃殘體 5 塊/.test(bt) && /鑿齒殘體 4 塊（燒完剩 2）/.test(bt) && g.count('鎢鋼') === 2 && g.count('蜃殘體') === 0 && g.count('鑿齒殘體') === 2, bt);
      g.pressGather(); const dis = document.querySelector('#talk-row button').disabled; g.talkPick('last');
      ok('v0.8.9: with fewer than nine left, the burning cannot be chosen', dis);
      g.removeItem('鎢鋼', 99); g.removeItem('鑿齒殘體', 99); w.set(pv.x, pv.y, t0); p.wish = undefined; p.xuan = undefined; }
    // ============ v0.8.16 修蛇：洞庭的大魔王——只在水裡，頭與一串尾；潛蹤、長蛇纏舟、吞象、毒涎；方舟命上限三分之二；一場最多三艘船 ============
    { reset(); E.list = E.list.filter(o => o.type !== '修蛇'); const DB = G.DB, SN = window.Entities.SNAKE, dz = G.zones(g.seed).find(o => o.id === '修蛇'), dk = g.diff, DIFF = XIEYI.DIFF;
      const hpOf = (k) => { g.diff = DIFF[k]; const v = g.bigHp(DB['修蛇'].hp); g.diff = dk; return v; };
      ok('v0.8.16: 修蛇 has 2400 at base — 2700 / 3000 / 3500 by difficulty', DB['修蛇'].hp === 2400 && hpOf('easy') === 2700 && hpOf('normal') === 3000 && hpOf('hard') === 3500, [hpOf('easy'), hpOf('normal'), hpOf('hard')]);
      const seat = g.nearestTile(dz.x + 14, dz.y, (x, y) => [-2, -1, 0, 1, 2].every(d => w.get(x - 1 + d, y) === '湖' && w.get(x - 1 + d, y - 1) === '湖' && w.get(x - 1 + d, y + 1) === '湖'), 12);
      p.jing = ['got']; p.jingFor = '修蛇'; p.azure = false; p.bai = false; p.zhu = false; p.hp = 100;
      p.sailing = true; p.ship = World.newShip('方舟'); put(dz.x + 125, dz.y); g.updateStats(0.05); put(seat[0], seat[1]); g.updateStats(0.05);
      const ask = document.getElementById('bossask-text').textContent;
      ok('v0.8.16: sailing into 洞庭 (120 around the lake) asks first; it says the 修蛇 is only in water, the 方舟 cap, three ships, the tail', g.bossAsk === '修蛇' && /只在水裡/.test(ask) && /三分之二/.test(ask) && /3 艘船/.test(ask) && /打尾只吃四分之三/.test(ask), ask.slice(0, 80));
      g.bossYes(); const sk = g.bossEnt();
      ok('v0.8.16: with the 修蛇卷 one press goes in; the 修蛇 rises in the lake (3000 on normal)', !!p.fight && p.fight.id === '修蛇' && !!sk && sk.type === '修蛇' && sk.max === 3000 && DB[w.get(sk.x, sk.y)].kind === 'water' && /湖面一下子靜了/.test(toasts()), sk && [sk.max, w.get(sk.x, sk.y)]);
      ok('v0.8.16: the 方舟 you sailed in on is the first of three ships', p.fight.ships === 1 && p.ship.fid === p.fight.no, p.fight.ships);
      g.updateStats(0.05);
      ok('v0.8.16: inside the ground a 方舟 is capped at two thirds (420 → 280); a 孤帆 is not', g.shipMax(p.ship) === 280 && p.ship.hp === 280 && /方舟進了洞庭/.test(toasts()) && g.shipMax({ kind: '孤帆' }) === 125, [g.shipMax(p.ship), p.ship.hp]);
      p.ship = World.newShip('孤帆'); p.ship.fid = p.fight.no;
      const near = () => { const sc = g.shipCells(), lx = Math.min(...sc.map(c => c[0])) - 1; sk.x = sk.rx = lx; sk.y = sk.ry = p.y; sk.tail = [1, 2, 3, 4, 5, 6].map(i => [lx - i, p.y]); sk.under = false; sk.bubble = null; sk.state = 'swim'; sk.diveCD = sk.coilCD = sk.gapeCD = sk.spitCD = 99; sk.atk = 0; sk.moveT = 0; sk.spit = null; };
      near(); p.hp = 100; E.snakeAct(sk, g, p, false);
      ok('v0.8.16: right beside the ship it bites the one aboard (力 18, then armour)', Math.abs(100 - p.hp - U.r4(18 * g.takenMult())) < 1e-6, 100 - p.hp);
      near(); sk.coilCD = 0; E.snakeAct(sk, g, p, false); const s0 = p.ship.hp, moved = g.shipStep(1, 0) || g.shipStep(0, -1);
      ok('v0.8.16: 長蛇纏舟 — beside the ship it coils, and the ship cannot move', sk.state === 'coil' && !moved && /纏住了船/.test(toasts()), sk.state);
      E.snakeTimers(sk, g, p, 1);
      ok('v0.8.16: …each breath of the coil takes 8 off the ship (× difficulty)', Math.abs(s0 - p.ship.hp - U.r4(8 * g.diff.taken)) < 1e-6, s0 - p.ship.hp);
      const kt = p.tools, ktool = p.tool; p.tools = [{ n: '石劍', c: 1, dur: 60 }]; p.tool = 0; face(-1, 0); const base = U.r4(g.heldDmg() * g.dmgMult() * 0.6);   // v0.9.33：修蛇物盾四成
      let h0 = sk.hp; p.atkT = 0; g.attack(sk);
      ok('v0.8.16: while it coils its head is out — a blow on the head takes 1.5×', Math.abs(h0 - sk.hp - U.r4(base * 1.5)) < 1e-6, [h0 - sk.hp, base]);
      E.snakeTimers(sk, g, p, 4); ok('v0.8.16: after four breaths it lets go', sk.state === 'swim' && sk.coilCD > 0);
      sk.tail[0] = [p.x - 1, p.y]; sk.x = sk.rx = p.x - 2; h0 = sk.hp; p.atkT = 0; g.attack(sk);
      ok('v0.8.16: a blow on the tail takes three quarters', Math.abs(h0 - sk.hp - U.r4(base * 0.75)) < 1e-6, [h0 - sk.hp, base]);
      sk.hp = sk.max * 0.5; h0 = sk.hp; p.atkT = 0; g.attack(sk);
      ok('v0.8.16: at half life or less, the tail takes only a quarter', Math.abs(h0 - sk.hp - U.r4(base * 0.25)) < 1e-6, [h0 - sk.hp, base]);
      sk.hp = sk.max; p.tools = kt; p.tool = ktool;
      // 潛蹤：沉下去打不到；冒泡；浮上來撞船
      near(); sk.diveCD = 0; E.snakeAct(sk, g, p, false);
      ok('v0.8.16: 潛蹤 — it sinks out of reach: nothing to hit where it was', sk.under && !E.at(sk.x, sk.y) && E.rectDist(sk, p.x, p.y) === Infinity && /沉下去了/.test(g.msgText));
      sk.diveLeft = SN.bubbleT + 0.01; E.snakeTimers(sk, g, p, 0.02); const bb = sk.bubble;
      ok('v0.8.16: 1.5 breaths before it comes up, bubbles mark the spot — beside the ship', !!bb && Math.min(...g.shipCells().map(([x, y]) => U.cheb(x, y, bb.x, bb.y))) <= 1 && DB[w.get(bb.x, bb.y)].kind === 'water', bb);
      for (let i = 0; i < 12 && (sk.x !== bb.x || sk.y !== bb.y); i++) { sk.moveT = 0; E.snakeAct(sk, g, p, false); }
      { const sv0 = [sk.x, sk.y]; sk.x = p.x; sk.y = p.y; E.snakeUnstick(sk, g, p); ok('v0.8.16: if the ship has sailed over where it comes up, it surfaces beside the ship instead', !g.shipCells().some(([x, y]) => x === sk.x && y === sk.y) && DB[w.get(sk.x, sk.y)].kind === 'water', [sk.x - p.x, sk.y - p.y]); sk.x = sv0[0]; sk.y = sv0[1]; }
      const s1 = p.ship.hp; E.snakeTimers(sk, g, p, 2);
      ok('v0.8.16: …it comes up there and rams the ship (25 × difficulty)', !sk.under && Math.abs(s1 - p.ship.hp - U.r4(25 * g.diff.taken)) < 1e-6, s1 - p.ship.hp);
      // 吞象：頭抬起，紅線三格寬四格長，一息半後咬下去（溺）
      p.ship.hp = 120; near(); sk.x = sk.rx = p.x - 3; sk.gapeCD = 0; E.snakeAct(sk, g, p, false); const gc = E.gapeCells(sk);
      ok('v0.8.16: 吞象 — the head rises and marks a band three wide and four long, with you in it', sk.state === 'gape' && gc.length === 12 && gc.some(([x, y]) => x === p.x && y === p.y) && /吞象/.test(g.msgText), gc.length);
      p.hp = 100; E.snakeTimers(sk, g, p, 1.6);
      ok('v0.8.16: …and bites down after a breath and a half: 溺 30 (armour does not help)', Math.abs(100 - p.hp - U.r4(30 * g.baseTaken())) < 1e-6 && p.lastHit.kind === '溺', 100 - p.hp);
      p.azure = true; near(); sk.x = sk.rx = p.x - 3; sk.gapeCD = 0; E.snakeAct(sk, g, p, false); p.hp = 100; E.snakeTimers(sk, g, p, 1.6);
      ok('v0.8.16: …青龍\'s 水性 takes a quarter off 溺', Math.abs(100 - p.hp - U.r4(30 * g.baseTaken() * 0.75)) < 1e-6, 100 - p.hp); p.azure = false;
      // 毒涎：命剩一半起；落地一圈三格；照蛇毒；毒死算死在魔王手上
      near(); sk.hp = sk.max * 0.5; sk.spitCD = 0; sk.x = sk.rx = p.x - 4; E.snakeAct(sk, g, p, false); const sp = sk.spit;
      ok('v0.8.16: from half life it spits venom at where you stand', !!sp && sp.x === p.x && sp.y === p.y && /毒涎/.test(g.msgText), sp);
      p.hp = 100; p.poisonT = 0; p.poisonPer = 0; E.snakeTimers(sk, g, p, 1);
      ok('v0.8.16: …it lands: poisoned like a snake bite (1.5 a breath, nine breaths), a boss\'s poison', p.poisonT === 9 && p.poisonPer === 1.5 && !!p.poisonBy && p.poisonBy.big, [p.poisonT, p.poisonPer]);
      g.updateStats(1); ok('v0.8.16: …the poison counts as the 修蛇\'s blow (a death to it keeps more courage)', p.lastHit && p.lastHit.big && p.lastHit.by === '修蛇' && p.hp < 100, p.lastHit);
      p.poisonT = 0; p.poisonPer = 0; p.poisonBy = null; p.hp = 100; sk.hp = sk.max;
      // 燭龍焚溟：修蛇是海中之物，全傷
      p.tools = [{ n: '燭龍焚溟', c: 1, dur: 199 }]; p.tool = 0; p.cour = g.levelAt(31); near(); p.atkT = 0; h0 = sk.hp; g.fireStrike([sk]);
      ok('v0.8.16: 燭龍焚溟 burns the 修蛇 in full (it is of the sea); 九閽鳴雷 would be half (v0.9.33: 0.74 of it through its 40% hide and 20% ward)', Math.abs(h0 - sk.hp - U.r4(U.r4(g.godDmg('燭龍焚溟') * g.dmgMult()) * 0.74)) < 1e-6, [h0 - sk.hp]);
      p.tools = kt; p.tool = ktool; p.cour = 0; p.ship.hp = 120;
      // 一場最多三艘船：第四艘上不去、落水撐不起來
      p.fight.ships = 3; const parked = { kind: '孤帆', hp: 120, skulls: [], repairs: 0 }; const before = g.fightShipOk(parked), refused = !g.fightShip(parked);
      p.swimming = true; p.sailing = false; const ship0 = p.ship; p.ship = null; g.addItem('孤帆', 1); g.msgText = ''; g.startDeploy('孤帆');
      ok('v0.8.16: three ships used in this fight — a fourth cannot be boarded, nor pushed out while in the water', !before && refused && !p.deploy && /最多 3 艘/.test(g.msgText), g.msgText);
      p.swimming = false; p.sailing = true; p.ship = ship0; g.removeItem('孤帆', 9); p.fight.ships = 1;
      // 斃之：修蛇骨、蛇肉、方舟的上限回來
      g.save(); const svk = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
      ok('v0.8.16: the fight saves the 修蛇\'s life and place, and how many ships were used', svk.player.fight && svk.player.fight.id === '修蛇' && svk.player.fight.hp === sk.hp && svk.player.fight.ships === 1, svk.player.fight);
      sk.hp = 0; g.kill(sk);
      ok('v0.8.16: slain — 斷修蛇於洞庭, a 修蛇骨 kept for 玄武 (no bag slot), eight 蛇肉, the 修蛇 bead a vermilion dot and 龍魂 lights (v0.8.21)', (p.bosses || {})['修蛇'] && p.trophies['修蛇'].n === '修蛇骨' && /斷修蛇於洞庭/.test(toasts()) && /蛇肉/.test(toasts()) && g.beadOf('修蛇') === 'won' && /龍魂亮了起來/.test(toasts()) && !E.list.includes(sk), p.trophies);
      ok('v0.8.16: …and with it gone, a 方舟 in 洞庭 has its full 420 again', g.shipMax({ kind: '方舟', cells: [[seat[0], seat[1]]] }) === 420);
      g.removeItem('蛇肉', 99); p.sailing = false; p.ship = null; put(p0.x, p0.y); reset(); E.list = E.list.filter(o => o.type !== '修蛇'); }
    // 修蛇卷（v0.8.16 使用者選甲）：蛇影在玄洲岸邊的海上
    { const DB = G.DB, xz = g.turtleZone; reset(); p.xuan = { day: 1 }; put(xz.x + 2, xz.y); p.sailing = false; p.ship = null; g.startTrial('修蛇', 0.6); const se = g.shadeEnt();
      ok('v0.8.16: 修蛇卷 — 玄武 breathes the 蛇影 out into the sea off 玄洲\'s shore (60%: 1800 on normal), not into a lake on the island', !!se && se.type === '修蛇' && se.shade === '蛇影' && se.hp === 1800 && DB[w.get(se.x, se.y)].kind === 'water' && !DB[w.get(se.x, se.y)].fresh && Math.hypot(se.x - xz.x, se.y - xz.y) > xz.r, se && [se.hp, w.get(se.x, se.y)]);
      put(xz.x + xz.r + 20, xz.y); g.updateStats(0.05); ok('v0.8.16: the sea trial reaches 26 past the island — 20 out you are still in it', !!p.trial);
      put(xz.x + xz.r + 30, xz.y); g.updateStats(0.05); ok('v0.8.16: …30 out it scatters, no penalty', !p.trial && !g.shadeEnt());
      put(p0.x, p0.y); reset(); }
    // 馴好的鷹：從正面啄鑿齒也只吃一成；天上盤旋的蠱雕追不上
    { const th = E.add('齒', p.x + 3, p.y, { moveT: 99, fx: -1, fy: 0 }), eg = E.add('鷹', p.x + 2, p.y, { tame: true, sta: 50, moveT: 0, atk: 0 }), hp0 = th.hp; E.update(0.01, g);
      ok('v0.8.9: a tame eagle pecking a 鑿齒 from the front does a tenth (2)', hp0 - th.hp === 2, hp0 - th.hp); E.remove(th);
      const hr = E.add('雕', p.x + 4, p.y, { mode: 'circle', moveT: 99, cryT: 99, diveT: 99 }); ok('v0.8.9: a 蠱雕 circling high is not a target for the eagle', E.hostileNear(p, 6) !== hr); E.remove(hr); E.remove(eg); }
    // 生成：碑的路、綠洲、溫泉
    { const wl = G.isles(g.seed).filter(i => (i.kind === '漠' || i.kind === '雪') && !G.zoneAt(i.cx, i.cy, g.seed)).filter(i => { const q = G.isleWell(i, g.seed); return G.GEN < 3 || (G.contLand(q.x, q.y, g.seed) && G.regionAt(q.x, q.y, g.seed) === i); }).map(i => [i.kind, G.baseTile(G.isleWell(i, g.seed).x, G.isleWell(i, g.seed).y, g.seed)]);   // v0.8.27 第三版：中心附近那一處在同一個地域的陸上才保證
      ok('v0.8.9: every desert isle has an oasis pool and every snow isle a hot spring at its well', wl.length > 0 && wl.every(([k, t]) => t === (k === '漠' ? '池' : '湯')), wl.filter(([k, t]) => t !== (k === '漠' ? '池' : '湯')));
      ok('v0.8.9: the world knows the paths opened to out-of-reach steles (stamped like the steles)', Array.isArray(w.stelePaths)); }
    p.cour = keep.cour; p.bag = keep.bag; p.tools = keep.tools; p.tool = keep.tool; p.azure = keep.azure; p.bai = keep.bai; p.zhu = keep.zhu; p.hp = 100; p.sailing = false; p.ship = null; reset(); g.barSig = ''; g.courSig = ''; put(p0.x, p0.y); }
  // ============ v0.8.8：自查修掉的錯；玄武取經（第一卷、豨影的試煉）、惜字亭與許願 ============
  { const E = g.ents, p0 = { x: p.x, y: p.y }, DB = G.DB, put = (x, y) => { p.x = p.rx = x; p.y = p.ry = y; E.px = x; E.py = y; };
    const keep = { cour: p.cour, bag: p.bag.slice(), tools: p.tools.slice(), tool: p.tool, hp: p.hp, deaths: p.deaths, home: p.home, bed: p.bed };
    p.fight = null; p.bosses = {}; p.feats = []; p.inBoss = {}; p.jing = []; p.puppet = 0; p.scrolls = []; p.xuanjia = {}; p.xuan = undefined; p.wish = undefined; p.trial = null;
    // 封豨的豕突：蓄力時定下冷卻、揚塵，這一步就停（先前註解吃掉了半行，一直衝）
    { const X = p.x, Y = p.y; for (let dy = -3; dy <= 3; dy++) for (let dx = -2; dx <= 9; dx++) w.set(X + dx, Y + dy, '草');
      const h = E.add('豨', X + 6, Y, { den: { x: X + 7, y: Y + 1 }, state: 'chase', chargeCD: 0, quakeCD: 99, eatCD: 99, callCD: 99, moveT: 0, atk: 9 }); const fx0 = g.fx.length, hx = h.x;
      E.hogAct(h, g, p, false, false);
      ok('v0.8.8: winding up a charge sets its cooldown (7–10 breaths), raises dust, and the hog stays put that step', h.state === 'wind' && h.chargeCD >= 7 && h.chargeCD <= 10 && h.x === hx && g.fx.length > fx0, [h.state, h.chargeCD]);
      E.remove(h); }
    // 毒咬：畫面震一下、有獸的聲音（先前也被註解吃掉）
    { const sn = E.add('蛇', p.x + 1, p.y, { moveT: 99 }); g.renderer.shake = 0; p.hp = 100; g.bite(sn, 1.5); ok('v0.8.8: a venomous bite shakes the screen again', g.renderer.shake > 0, g.renderer.shake); E.remove(sn); p.poisonT = 0; p.poisonPer = 0; p.biteN = 0; p.hp = 100; }
    // 採過的棉、麻長回棉、麻，不會長成樹；挖空的礦脈寫回石、岩、礫，不寫回礦
    { const r0 = w.rng; let seq = 0; w.rng = () => [0.5, 0.5, 0.01][seq++ % 3];
      const regrow = (base) => { let at = null; for (let r = 0; r < 60 && !at; r++) for (let dy = -r; dy <= r && !at; dy++) for (let dx = -r; dx <= r && !at; dx++) if (w.base(p.x + dx, p.y + dy) === base) at = [p.x + dx, p.y + dy]; if (!at) return 'none';
        const [x, y] = at, keepN = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1]]) { keepN.push([x + dx, y + dy, w.get(x + dx, y + dy)]); w.set(x + dx, y + dy, '木'); }
        w.set(x, y, '草'); seq = 0; w.step(x, y); const got = w.get(x, y); w.set(x, y, base); for (const [a, b, c] of keepN) w.set(a, b, c); return got; };
      const c1 = regrow('棉'), c2 = regrow('麻'); w.rng = r0;
      ok('v0.8.8: harvested cotton and hemp grow back as cotton and hemp, not as trees (even with trees around)', c1 === '棉' && c2 === '麻', [c1, c2]);
      const find = (b) => { for (let r = 0; r < 120; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && w.base(dx, dy) === b) return [dx, dy]; return null; };
      const fe = find('鐵'), fc = find('煤');
      ok('v0.8.8: blank paper over a mined vein is written back as the stone under it — iron and coal do not come back in minutes', fe && fc && w.rewriteBlank(fe[0], fe[1]) === '石' && w.rewriteBlank(fc[0], fc[1]) === '石', [fe, fc]); }
    // 囊滿：多出來的不再憑空消失，用小囊包著擱在腳邊
    { const bag0 = p.bag; p.bag = []; while (g.bagUsed() < g.slots()) p.bag.push({ n: '石', c: 99 });
      const at = g.giveNear('燧石', 1), k = at && U.key(at.x, at.y);
      ok('v0.8.8: with a full bag, a find goes into a small sack at your feet instead of vanishing', !!at && w.get(at.x, at.y) === '囊' && w.bags.get(k).some(s => s.n === '燧石') && at.where === '腳邊', at);
      const tr = U.trueRand; U.trueRand = () => 0; const tg = E.add('虎', p.x + 1, p.y, { moveT: 99 }); g.kill(tg); U.trueRand = tr;
      ok('v0.8.8: …a tiger\'s meat and skull too', w.bags.get(k).some(s => s.n === '肉') && w.bags.get(k).some(s => s.n === '虎首骨'), w.bags.get(k).map(s => s.n));
      p.bag = [{ n: '玻璃瓶', c: 2 }]; while (g.bagUsed() < g.slots()) p.bag.push({ n: '石', c: 99 });
      const no = g.swapOk('玻璃瓶', '海水瓶'); p.bag[0].c = 1; const yes = g.swapOk('玻璃瓶', '海水瓶');
      ok('v0.8.8: a bottle is filled only when the full one has a place (no more losing the empty and the water)', !no && yes, [no, yes]);
      w.set(at.x, at.y, '草'); w.bags.delete(k); p.bag = bag0; }
    // 站在台上，小魔王與天上的撲下來不撞在台邊
    { const t0 = w.get(p.x, p.y); w.set(p.x, p.y, '台'); const th = E.add('齒', p.x + 1, p.y, { moveT: 99 }), hp0 = th.hp;
      ok('v0.8.8: a 鑿齒 or a diving bird does not lose a tenth of its life on your 台 (no standing still to wear it down)', g.platformRecoil(th) === 0 && th.hp === hp0); E.remove(th); w.set(p.x, p.y, t0); }
    // 人在屋裡：海上不算，磚圍起來的才算；蠱雕抓不進磚屋
    { const z = G.zones(g.seed).find(o => o.id === '青龍'); put(z.x, z.y); p.sailing = true; const sea = g.indoors(); p.sailing = false; put(p0.x, p0.y);
      const X = p.x, Y = p.y, old = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { old.push([X + dx, Y + dy, w.get(X + dx, Y + dy)]); w.set(X + dx, Y + dy, dx || dy ? '磚' : '草'); }
      const inHut = g.indoors(), hp = E.add('雕', X + 1, Y, { mode: 'dive', moveT: 0, atk: 0, cryT: 99 }); p.hp = 100; E.update(0.01, g);
      ok('v0.8.8: open sea is not "indoors" (it used to be, the deep water counting as walls); a brick hut is', !sea && inHut, [sea, inHut]);
      ok('v0.8.8: a 蠱雕 cannot claw you inside a closed brick hut', p.hp === 100 && hp.mode === 'rise', [p.hp, hp.mode]);
      E.remove(hp); for (const [a, b, c] of old) w.set(a, b, c); }
    // 死因：剛挨的那一下打死的就算傷，中著毒也一樣（死在魔王手上膽氣照樣只減一半）
    { const bags0 = new Set(w.bags.keys()); p.cour = 100; p.poisonT = 5; p.poisonPer = 1; p.lastHit = { kind: '力', by: '封豨', big: true, t: w.time }; p.hp = 0; g.updateStats(0.01);
      ok('v0.8.8: killed by a boss while poisoned still counts as wounds — the boss tier of the courage kept (人間 seven tenths, v0.9.65)', p.dead && p.deathKeep === 0.7, [p.dead, p.deathKeep]);
      const d0 = p.deaths, sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
      ok('v0.8.8: the save made at death remembers it (dead, the words on the screen, seven tenths kept)', sv.player.dead === true && /傷重而亡/.test(sv.player.deadText) && sv.player.deathKeep === 0.7);
      g.load(sv); g.showDead(); ok('v0.8.8: read back on the death screen, you are still dead — not killed a second time', p.dead && p.deaths === d0 && !hidden('dead') && /傷重而亡/.test(document.getElementById('dead-text').textContent), [p.deaths, d0]);
      g.respawn(); ok('v0.8.8: …and waking keeps seven tenths (100 → 70)', p.cour === 70 && !p.dead, p.cour); p.poisonT = 0; p.poisonPer = 0; p.hp = 100;
      for (const k of [...w.bags.keys()]) if (!bags0.has(k)) { w.bags.delete(k); w.set(...U.unkey(k), '草'); } put(p0.x, p0.y); }
    // 打著仗不能睡
    { const bt = w.get(p.x + 1, p.y); w.set(p.x + 1, p.y, '床'); p.fight = { id: '封豨' }; g.msgText = ''; g.sleep();
      ok('v0.8.8: no sleeping in the middle of a boss fight', g.bedNear() && /兵戈未息，不得安眠/.test(g.msgText), g.msgText); p.fight = null; w.set(p.x + 1, p.y, bt); }
    // 地界外最後一格存進檔：讀進來按「先不」照樣退得出去；舊存檔沒記到的，走出地界前不再問
    { const z = G.zones(g.seed).find(o => o.id === '封豨'); p.sailing = true; p.ship = World.newShip('孤帆'); put(z.x + 103, z.y); g.updateStats(0.05); put(z.x + 99, z.y); g.updateStats(0.05);
      g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))); g.closeBossAsk(); g.load(sv); g.updateStats(0.05);
      const asked = !hidden('bossask'); g.bossNo();
      ok('v0.8.8: saved while the boss question is open, read back, 先不 still steps you out (the last tile outside is saved)', asked && sv.player.bossOut && p.x === z.x + 103, [asked, p.x - z.x]);
      put(z.x + 99, z.y); p.inBoss = {}; p.bossOut = null; p.bossDeclined = {}; g.updateStats(0.05); g.bossNo(); g.updateStats(0.05);
      ok('v0.8.8: an old save inside the ground: 先不 stops the asking until you walk out (no trap)', hidden('bossask') && p.inBoss['封豨'] === true && /不再問/.test(g.msgText), g.msgText);
      p.inBoss = {}; p.bossDeclined = {}; p.sailing = false; p.ship = null; put(p0.x, p0.y); }
    // v0.8.27 使用者定：不管死在哪裡，荷包一律落在原點附近的空地，不蓋掉那裡原有的荷包；重生後十八日內（不算死的那一天）沒取就沒了
    { const ships0 = new Set(w.ships.keys()), o = g.nearestTile(0, 0, (x, y) => w.walkable(x, y) && DB[w.get(x, y)].kind !== 'water' && !w.stele(x, y), 30), ok0 = U.key(o[0], o[1]), keepS = w.get(o[0], o[1]);
      let z = null; for (let k = 0.3; k < 0.98 && !z; k += 0.01) { const x = Math.round(k * G.WORLD_R), y = Math.round(0.37 * G.WORLD_R); if (w.get(x, y) === '淼' && !G.zoneAt(x, y, g.seed)) z = { x, y }; }
      w.purses.delete(ok0); w.set(o[0], o[1], '包'); w.bags.set(ok0, [{ n: '木', c: 20 }]); const d0 = Math.floor(w.time / XIEYI.DAY) + 1;   // 前面的測試可能在這一格留過期限紀錄（那時的荷包已經改回白紙）
      p.bag = [{ n: '果', c: 2, ds: [1, 1] }]; p.tools = []; p.tool = -1; put(z.x, z.y); p.sailing = true; p.ship = World.newShip('孤帆'); p.lastHit = null; p.hp = 0; g.die('溺');
      const old = w.bags.get(ok0); let fresh = null; for (const [k, v] of w.bags) if (v.some(s => s.n === '果') && w.get(...U.unkey(k)) === '包') fresh = k;
      const fr = fresh ? U.unkey(fresh) : [9e9, 9e9], pr = fresh ? w.purses.get(fresh) : null, dtx = document.getElementById('dead-text').textContent;
      ok('v0.8.27: dying far out at sea, the purse lands on free land near the origin — the purse already there keeps its things', old && old.some(s => s.n === '木' && s.c === 20) && !!fresh && fresh !== ok0 && Math.hypot(fr[0], fr[1]) < 40 && /原點附近/.test(dtx), [fresh, dtx.slice(0, 90)]);
      ok('v0.8.27: it lasts eighteen days after the day you died (gone when day death + 18 is over); the death note says by which day', !!pr && pr.until === (d0 + 18) * XIEYI.DAY && new RegExp('第 ' + (d0 + 18) + ' 日').test(dtx) && !w.purses.has(ok0), [pr, d0]);
      g.respawn(); const tKeep = w.time; w.time = pr.until - 1; g.purseTick(); const still = w.get(fr[0], fr[1]) === '包'; w.time = pr.until; g.purseTick();
      const gone = w.get(fr[0], fr[1]) !== '包' && !w.bags.has(fresh) && !w.purses.has(fresh), oldStays = w.get(o[0], o[1]) === '包' && w.bags.has(ok0); w.time = tKeep;
      ok('v0.8.27: on the last day it is still there; when that day is over it is gone with its things (an old purse with no deadline stays)', still && gone && oldStays, [still, gone, oldStays]);
      w.bags.delete(ok0); w.set(o[0], o[1], keepS); for (const sh of [...w.ships.keys()]) if (!ships0.has(sh)) w.removeShip(sh); p.sailing = false; p.ship = null; put(p0.x, p0.y); }
    // v0.9.14 自查：死在遠海、六十格內沒有淺水停船，那艘船跟船艙裡的一樣落進荷包（原本整艘沒了）
    { const ships0 = new Set(w.ships.keys()), keepPark = g.parkShip, sv0 = { cour: p.cour, deaths: p.deaths };
      p.bag = [{ n: '木', c: 1 }]; p.tools = []; p.tool = -1; p.hold = []; p.sailing = true; p.ship = Object.assign(World.newShip('方舟'), { hp: 200 });
      g.parkShip = () => null; p.lastHit = null; p.hp = 0; g.die('傷'); g.parkShip = keepPark;
      let fresh = null; for (const [k, v] of w.bags) if (v.some(s => s.n === '方舟' && s.ship) && w.get(...U.unkey(k)) === '包') fresh = k;
      const ent = fresh && w.bags.get(fresh).find(s => s.n === '方舟');
      ok('v0.9.14: dying far out at sea with no shallows within sixty, the ark goes into the purse like the hold\'s ships (it used to vanish)', !!ent && ent.ship.hp === 200 && !p.ship && ![...w.ships.keys()].some(k => !ships0.has(k)), ent);
      g.respawn(); if (fresh) { const pr = w.purses.get(fresh); w.set(...U.unkey(fresh), (pr && pr.was) || '土'); w.bags.delete(fresh); w.purses.delete(fresh); }
      p.cour = sv0.cour; p.deaths = sv0.deaths; p.sailing = false; p.ship = null; put(p0.x, p0.y); }
    // v0.8.28 使用者定：五日內又死一回，這回的東西併進上一回的荷包；一個荷包最多三回的遺物，第四回併進來擠掉最早那回；每回的遺物各自十八日
    { g.save(); const snap = localStorage.getItem(XIEYI.Game.slotKey(g.slot)), D = XIEYI.DAY, T0 = Math.floor(w.time / D) * D + D * 0.4;
      for (const [k, r] of [...w.purses]) { const [x, y] = U.unkey(k); w.bags.delete(k); w.set(x, y, r.was && r.was !== '包' ? r.was : '草'); w.purses.delete(k); }
      const die = (t, c) => { w.time = t; p.bag = [{ n: '木', c }]; p.tools = []; p.tool = -1; p.hold = []; for (const k in p.worn) p.worn[k] = null; p.lastHit = null; p.hp = 0; g.die('餓'); const tx = document.getElementById('dead-text').textContent; g.respawn(); return tx; };
      const woods = (k) => (w.bags.get(k) || []).filter(s => s.n === '木').map(s => s.c).sort((a, b) => a - b).join(',');
      die(T0, 11); const k1 = [...w.purses.keys()][0];
      const t2 = die(T0 + 4.9 * D, 12);
      ok('v0.8.28: died again within five days, the purse still lying there — this time\'s things go into that purse, not a new one', w.purses.size === 1 && woods(k1) === '11,12' && w.purses.get(k1).deaths.length === 2 && /併了進去/.test(t2), [w.purses.size, woods(k1), t2.slice(0, 80)]);
      die(T0 + 9.5 * D, 13); const t4 = die(T0 + 13 * D, 14);
      ok('v0.8.28: one purse holds three deaths\' things — the fourth pushes out the first', w.purses.size === 1 && woods(k1) === '12,13,14' && w.purses.get(k1).deaths.length === 3 && /擠出去/.test(t4), [woods(k1), t4.slice(0, 120)]);
      die(T0 + 19 * D, 15); const k2 = [...w.purses.keys()].find(k => k !== k1);
      ok('v0.8.28: more than five days after the last death, the things fall as a new purse', w.purses.size === 2 && !!k2 && woods(k2) === '15' && woods(k1) === '12,13,14', [w.purses.size, woods(k2)]);
      const d12 = w.purses.get(k1).deaths[0].until; w.time = d12 - 1; g.purseTick(); const keep = woods(k1); w.time = d12; g.purseTick(); const tst = document.getElementById('toasts').textContent;
      ok('v0.8.28: each death\'s things keep their own eighteen days — the earliest goes when its day is over, the rest stay', keep === '12,13,14' && woods(k1) === '13,14' && w.get(...U.unkey(k1)) === '包' && w.purses.get(k1).deaths.length === 2 && /荷包裡少了一份/.test(tst), [keep, woods(k1), tst.slice(-60)]);
      // v0.8.29 使用者定：五日照死的日期比（不看時辰）；荷包打開分檔，每回死亡一檔
      for (const [k, r] of [...w.purses]) { const [x, y] = U.unkey(k); w.bags.delete(k); w.set(x, y, r.was && r.was !== '包' ? r.was : '草'); w.purses.delete(k); }
      const Ta = Math.floor(w.time / D) * D + D * 0.1, dA = Math.floor(Ta / D) + 1; die(Ta, 21); const ka = [...w.purses.keys()][0]; die(Ta + 5.8 * D, 22);
      ok('v0.8.29: five days go by the dates, not the hours — day d at dawn and day d + 5 at night still share a purse (5.8 days apart)', w.purses.size === 1 && woods(ka) === '21,22', [w.purses.size, woods(ka)]);
      const kp = (code) => window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })), at = U.unkey(ka);
      g.openPurse({ x: at[0], y: at[1] }); const tabs = [...document.querySelectorAll('#purse-tabs button')].map(b => b.textContent), it1 = document.getElementById('purse-items').textContent, nt1 = document.getElementById('purse-note').textContent;
      ok('v0.8.29: E on a purse opens it — one tab for each death, by its date; the first holds that day\'s things and says by which day they go', !hidden('purse') && g.paused && tabs.length === 2 && tabs[0].indexOf('第 ' + dA + ' 日') >= 0 && tabs[1].indexOf('第 ' + (dA + 5) + ' 日') >= 0 && /木 ×21/.test(it1) && !/×22/.test(it1) && nt1.indexOf('第 ' + (dA + 18) + ' 日過完') >= 0, [tabs, it1, nt1]);
      p.bag = []; kp('Digit2'); const it2 = document.getElementById('purse-items').textContent; kp('Enter');
      ok('v0.8.29: 2 shows the second death\'s things; Enter takes that share only — the rest stay in the purse', /木 ×22/.test(it2) && g.count('木') === 22 && woods(ka) === '21' && w.purses.get(ka).deaths.length === 1 && !hidden('purse'), [it2, g.count('木'), woods(ka)]);
      kp('KeyA'); ok('v0.8.29: A takes back everything; the purse is gone and the panel closes', g.count('木') === 43 && w.get(at[0], at[1]) !== '包' && hidden('purse') && !g.paused, [g.count('木'), w.get(at[0], at[1])]);
      g.load(JSON.parse(snap)); }
    // 舊存檔櫃裡的散油、疊著的船，讀進來也照規矩改
    { g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))); const ck = U.key(p.x + 2, p.y + 2); sv.world.chests = Object.assign(sv.world.chests || {}, { [ck]: [{ n: '油脂', c: 3 }, { n: '孤帆', c: 2 }] }); g.load(sv);
      const box = w.chests.get(ck) || [];
      ok('v0.8.8: an old chest with loose fat and stacked ships: the fat goes into a 麻布包, the ships one per row', box.some(s => s.n === '麻布包' && s.oil === 3) && box.filter(s => s.n === '孤帆').length === 2 && !box.some(s => s.n === '油脂'), box);
      w.chests.delete(ck); }
    // ---------- 玄武取經 ----------
    const xz = G.zones(g.seed).find(o => o.id === '玄武'); put(xz.x + 3, xz.y); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 4; dx++) if (DB[w.get(xz.x + dx, xz.y + dy)].walk <= 0) w.set(xz.x + dx, xz.y + dy, '草');
    E.list = E.list.filter(o => o.type !== '玄武'); E.spawnAcc = 2; E.update(0.01, g); const tw = E.list.find(o => o.type === '玄武');
    ok('v0.8.8: on 玄洲, 玄武 shows at the island\'s heart — a black 龜 that does not move', !!tw && tw.x === xz.x && tw.y === xz.y, tw && [tw.x, tw.y]);
    put(xz.x + 2, xz.y); p.fx = -1; p.fy = 0; g.msgUntil = 0; g.lastMsg = null; await sleep(120);
    ok('v0.8.8: next to it the status line says 北方玄武 · E', /北方玄武/.test(document.getElementById('msg').textContent), document.getElementById('msg').textContent);
    g.pressGather(); const tt = document.getElementById('talk-text').textContent;
    ok('v0.8.8: the first talk tells why the paper tilts (共工), and sends you home to make a wish', !hidden('talk') && /共工/.test(tt) && /不周之山/.test(tt) && /惜字亭/.test(tt) && !!p.xuan, tt.slice(0, 80));
    const pv = p.pavilion, sp = g.spawn;
    ok('v0.8.8: a 惜字亭 now stands near your birthplace, on plain ground, with all eight cells around it walkable', !!pv && w.get(pv.x, pv.y) === '亭' && U.cheb(pv.x, pv.y, sp.x, sp.y) >= 3 && U.cheb(pv.x, pv.y, sp.x, sp.y) <= 12 && [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].every(([dx, dy]) => DB[w.get(pv.x + dx, pv.y + dy)].walk > 0), pv);
    ok('v0.8.8: the 魔物誌 card for 玄武 opens', p.codex && p.codex['玄武'] >= 1);
    g.talkPick(0); const jt = document.getElementById('talk-row').textContent, offs = [...document.querySelectorAll('#talk-row button')].filter(b => b.disabled && !/立極卷/.test(b.textContent)).length;   // v0.9.10：立極卷三個魂環集齊才給，之前是灰的（另有測試）
    ok('v0.8.8: 取經 offers the 封豨卷, (v0.8.16) the 修蛇卷 and (v0.8.25) the 大風卷, none of them shut (v0.9.10: only 立極卷 waits for the three rings)', /封豨卷/.test(jt) && /修蛇卷/.test(jt) && /大風卷/.test(jt) && !/還沒寫成/.test(jt) && offs === 0, jt);
    g.talkPick(0); const pk = document.getElementById('talk-row').textContent, pkt = document.getElementById('talk-text').textContent;
    ok('v0.8.10: then 玄武 asks how strong a shade — 六成 (1500 on normal) or 九成 (2300); the real one has 2500', /六成的豨影/.test(pk) && /九成的豨影/.test(pk) && /1500/.test(pkt) && /2300/.test(pkt) && /2500/.test(pkt), pkt);
    g.talkPick(0); const sh = () => E.list.find(o => o.shade === '豨影');
    ok('v0.8.10: choosing 六成, 玄武 breathes out a 豨影 — 60% of 封豨 (2000 × 0.6 × 1.25 = 1500), the same moves', !!p.trial && p.trial.k === 0.6 && !!sh() && sh().hp === 1500 && sh().max === 1500 && sh().type === '豨' && /豨影/.test(toasts()), sh() && sh().hp);
    p.hp = 100; const d1 = g.bossHit(sh(), 20, '力', '撞');
    ok('v0.8.10: the 六成 shade hits at six tenths (撞 20 → 12, armour counts)', Math.abs(d1 - U.r4(12 * g.takenMult())) < 1e-6 && /豨影撞/.test(g.msgText), [d1, g.msgText]);
    g.bossSig = ''; await sleep(150); const bb = document.getElementById('bossbar');
    ok('v0.8.8: the life bar names the 豨影 and the trial', !bb.classList.contains('hidden') && /豨影/.test(bb.textContent) && /玄武的試煉/.test(bb.textContent) && bb.classList.contains('shade'), bb.textContent);
    { const s1 = sh(); s1.state = 'chase'; s1.callCD = 0; s1.eatCD = 99; s1.hp = 400; E.list = E.list.filter(o => o.type !== '豬'); E.hogAct(s1, g, p, false, false);
      ok('v0.8.8: its 群豕 are shades too', E.list.filter(o => o.type === '豬').length === 2 && E.list.filter(o => o.type === '豬').every(o => o.shade === '豕影'), E.list.filter(o => o.type === '豬').map(o => o.shade)); }
    const c0 = p.cour; put(xz.x + xz.r + 8, xz.y); g.updateStats(0.05);
    ok('v0.8.8: walking out of 玄洲 ends the trial — the shade and its boars melt, no penalty', !p.trial && !sh() && !E.list.some(o => o.shade) && /經未取成/.test(toasts()) && p.cour === c0);
    put(xz.x + 2, xz.y); g.jingTalk(); g.talkPick(0); g.talkPick(0); const s2 = sh(); g.kill(s2);
    ok('v0.8.8: slay the shade and the scroll is yours — the 封豨 bead a red ring (v0.8.21), courage up (v0.8.10: the scroll is 封豨\'s, and it says the 九成 one is still untried)', g.beadOf('封豨') === 'held' && p.jingFor === '封豨' && p.scrolls.length === 1 && p.scrolls[0].id === '封豨' && !p.trial && p.cour > c0 && /取得封豨卷/.test(toasts()) && /九成的還沒試過/.test(toasts()), [g.beadOf('封豨'), p.cour - c0]);
    ok('v0.8.34: …and 玄武 drapes one layer of 玄甲 — 震窒心溺灼 each cut 5%, 力 untouched; the banner says so', g.xuanLayers() === 1 && !!p.xuanjia['封豨'] && /玄甲/.test(toasts()) && Math.abs(g.kindMult('灼') - 0.95) < 1e-9 && Math.abs(g.kindMult('溺') - g.baseTaken() * (p.azure ? 0.75 : 1) * 0.95) < 1e-6 && Math.abs(g.kindMult('力') - g.takenMult()) < 1e-9, [g.xuanLayers(), g.kindMult('灼'), g.kindMult('溺')]);
    g.courSig = ''; g.hudSig = ''; await sleep(150);
    ok('v0.8.8: …the bead shows it', document.querySelectorAll('#jingbeads i')[0].className === 'held', document.querySelectorAll('#jingbeads i')[0].className);
    g.jingTalk(); ok('v0.8.10: asking again, 玄武 says which scroll you hold (only the 六成 shade so far) and offers another', /你手上是封豨卷/.test(document.getElementById('talk-text').textContent) && /只斃過六成/.test(document.getElementById('talk-text').textContent) && /封豨卷/.test(document.getElementById('talk-row').textContent)); g.talkPick('last');
    g.jingTalk(); ok('v0.8.34: 玄武 tells of 玄甲 (one layer a boss, three at most) and that you already wear one', /玄甲/.test(document.getElementById('talk-text').textContent) && /你身上已有 1 層/.test(document.getElementById('talk-text').textContent)); g.talkPick('last');
    g.journalTab = 'see'; g.toggleJournal(); const jn = document.getElementById('journal-body').textContent; g.toggleJournal();
    ok('v0.8.8: the journal keeps the scroll (經卷) and the wish line', /經卷/.test(jn) && /封豨卷/.test(jn) && /豕突/.test(jn) && /願/.test(jn), jn.slice(-160));
    // 進地界：取過就不提醒；沒取就提醒會錯過；斃了沒取的就打叉
    { const z = G.zones(g.seed).find(o => o.id === '封豨'); p.sailing = true; p.ship = World.newShip('孤帆'); put(z.x + 103, z.y); g.updateStats(0.05); put(z.x + 99, z.y); g.updateStats(0.05);
      const a1 = document.getElementById('bossask-text').textContent; g.bossNo();
      p.jing = []; p.jingFor = null; p.bossDeclined = {}; put(z.x + 99, z.y); g.updateStats(0.05); const a2 = document.getElementById('bossask-text').textContent; g.bossNo(); p.bossDeclined = {};
      ok('v0.8.8: entering 桑林 with the scroll taken there is no warning; without it, the window asks 確定要進去 (v0.8.9: the bead turns to a question mark)', !/當真要闖/.test(a1) && /還沒向玄武取封豨卷/.test(a2) && /當真要闖/.test(a2) && /黑叉/.test(a2), a2.slice(-80));
      ok('v0.8.10: …and with only the 六成 shade slain, the window reminds you the 九成 one is untried', /九成的還沒試過/.test(a1), a1.slice(-80));
      put(z.x + 99, z.y); g.updateStats(0.05); g.bossYes(); g.bossYes(); const hh = E.list.find(o => o.type === '豨' && !o.shade); g.kill(hh);
      ok('v0.8.8: slay 封豨 without the scroll — the 封豨 bead is a black cross, the 玄武偶 grows a level', g.beadOf('封豨') === 'miss' && p.puppet === 1 && /黑叉/.test(toasts()), [g.beadOf('封豨'), p.puppet]);
      p.bosses = {}; p.feats = []; p.jing = ['got']; p.jingFor = '封豨'; p.puppet = 0; p.inBoss = {}; put(z.x + 99, z.y); g.updateStats(0.05); g.bossYes(); g.kill(E.list.find(o => o.type === '豨' && !o.shade));
      ok('v0.8.8: slay it with the scroll taken — a vermilion dot (v0.8.10: the scroll is used up; v0.8.22: it crumbles to dust)', g.beadOf('封豨') === 'won' && !p.puppet && /封豨卷用上了，化作塵埃/.test(toasts()) && !p.jingFor && !!p.scrolls[p.scrolls.length - 1].dust, g.beadOf('封豨'));
      g.journalTab = 'see'; g.toggleJournal(); const jd = document.getElementById('journal-body').textContent; g.toggleJournal(); ok('v0.8.22: the journal says the scroll crumbled to dust', /化作塵埃/.test(jd));
      p.sailing = false; p.ship = null; p.inBoss = {}; }
    // 惜字亭：許願
    { put(pv.x + 1, pv.y); p.fx = -1; p.fy = 0; g.pressGather(); const wt = document.getElementById('talk-text').textContent;
      ok('v0.8.8: at the 惜字亭, E: the wish is offered (敬惜字紙)', !hidden('talk') && /敬惜字紙/.test(wt) && /許願/.test(document.getElementById('talk-row').textContent), wt.slice(0, 60));
      g.talkPick(0); ok('v0.8.8: making the wish — 「這張紙上的字，一個也不讓它化掉。」 — is recorded', !!p.wish && /一個也不讓它化掉/.test(toasts()) && hidden('talk'), p.wish);
      g.pressGather(); ok('v0.8.8: asked again, it reminds you of the wish and that it is redeemed after 共工', /許過願/.test(document.getElementById('talk-text').textContent) && /共工/.test(document.getElementById('talk-text').textContent)); g.talkPick('last'); }
    // 存讀檔：經卷、珠、願、亭都在；試煉不存檔
    { g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))); p.trial = { id: '封豨', slot: 1, at: 0 }; g.load(sv);
      ok('v0.8.8: the scrolls, beads, wish and the pavilion are saved and read back; a trial is not', !!p.xuan && g.beadOf('封豨') === 'won' && p.scrolls.length === 1 && !!p.wish && p.pavilion && p.pavilion.x === pv.x && !p.trial && w.get(pv.x, pv.y) === '亭');
      const old = JSON.parse(JSON.stringify(sv)); old.player.bosses = { '封豨': { diff: 'normal', solo: true, day: 3 } }; delete old.player.jing; delete old.player.jingOld; p.jing = []; p.jingOld = undefined; g.load(old);
      ok('v0.8.8: an older save where 封豨 fell before 玄武 existed: that scroll is not counted as missed', p.bosses['封豨'].jing === true && g.beadOf('封豨') === 'won' && p.jingOld === true, g.beadOf('封豨')); }
    // 收拾
    w.set(pv.x, pv.y, '草'); E.list = E.list.filter(o => o.type !== '玄武' && !o.shade && o.type !== '豨' && o.type !== '豬');
    p.bosses = {}; p.feats = []; p.inBoss = {}; p.jing = []; p.puppet = 0; p.scrolls = []; p.xuanjia = {}; p.xuan = undefined; p.wish = undefined; p.pavilion = undefined; p.trial = null; p.jingOld = undefined; p.fight = null; p.bossBuff = 0; p.trialTries = {}; p.trophies = {}; p.jingFor = null; p.shade9 = {}; p.jingCour = {}; p.trialLockT = 0;
    p.creatures = p.creatures.filter(c => c !== '豨' && c !== '玄武'); if (p.codex) { delete p.codex['封豨']; delete p.codex['玄武']; }
    p.cour = keep.cour; p.bag = keep.bag; p.tools = keep.tools; p.tool = keep.tool; p.hp = 100; p.home = keep.home; p.bed = keep.bed; g.barSig = ''; g.courSig = ''; g.hudSig = ''; put(p0.x, p0.y); }
  // ============ v0.8.7：封豨（大魔王）與戰鬥的規矩：進地界先問、鎖難度、逃跑、鎖血與神獸護駕、存讀檔接著打、獨力記成就 ============
  { const E = g.ents, p0 = { x: p.x, y: p.y }, DB = G.DB, DIFF = XIEYI.DIFF, z = G.zones(g.seed).find(o => o.id === '封豨'), put = (x, y) => { p.x = p.rx = x; p.y = p.ry = y; E.px = x; E.py = y; };
    const keep = { azure: p.azure, bai: p.bai, zhu: p.zhu, cour: p.cour, bag: p.bag.slice(), tools: p.tools.slice(), tool: p.tool }, dk = g.diff;
    const hog = () => E.list.find(o => o.type === '豨');
    p.fight = null; p.bosses = {}; p.feats = []; p.inBoss = {}; p.lockT = 0; p.guardT = 0; p.jing = ['got']; p.jingFor = '封豨'; p.bossBuff = 0; p.trialTries = {}; E.list = E.list.filter(o => o.type !== '豨' && o.type !== '豬');
    // 進地界先問
    p.sailing = true; p.ship = World.newShip('孤帆'); put(z.x + 103, z.y); g.updateStats(0.05); put(z.x + 98, z.y); g.updateStats(0.05);
    const ask = document.getElementById('bossask-text').textContent;
    ok('v0.8.7: sailing into 封豨\'s ground (桑林, radius 100) asks first — locked difficulty, the cost of giving up (認輸, v0.8.9), three tenths of courage on death on 人間 (v0.9.65), the guard', !hidden('bossask') && /封豨/.test(ask) && /認輸/.test(ask) && /膽氣只減三成/.test(ask) && /獨力/.test(ask) && /白虎/.test(ask), ask);
    g.bossNo(); ok('v0.8.7: 先不 steps you back out', p.x === z.x + 103 && !p.fight && hidden('bossask'), [p.x, z.x]);
    // v0.9.8 使用者定：一個遊戲日只問一次；要打，暫停面板按「叫陣」
    { g.msgText = ''; put(z.x + 98, z.y); g.updateStats(0.05); const again = !hidden('bossask');
      ok('v0.9.8: the same day, walking back in does not ask again — you are set back outside and told about 叫陣', !again && p.x === z.x + 103 && !p.fight && /說過「先不」/.test(g.msgText) && /叫陣/.test(g.msgText) && p.bossDeclined['封豨'] === g.day(), [again, p.x - z.x, g.msgText, p.bossDeclined]);
      g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))).player;
      ok('v0.9.8: …and the 先不 of today is saved', sv.bossDeclined && sv.bossDeclined['封豨'] === g.day(), sv.bossDeclined);
      g.togglePause(); const cb = document.getElementById('pause-call'), shown = !cb.classList.contains('hidden') && /叫陣/.test(cb.textContent) && /封豨/.test(cb.textContent); cb.click();
      ok('v0.9.8: the pause panel shows 叫陣（封豨）; pressing it closes the pause and takes back today\'s 先不', shown && !g.userPaused && !g.declinedToday('封豨') && /就會問你/.test(g.msgText), [shown, g.userPaused, p.bossDeclined]);
      g.togglePause(); const gone = document.getElementById('pause-call').classList.contains('hidden'); g.togglePause();
      p.bossDeclined = { '封豨': g.day() - 1 }; const yday = g.declinedToday('封豨'); p.bossDeclined = {};
      ok('v0.9.8: …with nothing declined the button is gone; a 先不 from yesterday no longer counts', gone && !yday, [gone, yday]); }
    put(z.x + 98, z.y); g.updateStats(0.05); g.bossYes(); const h = hog();
    ok('v0.8.7: 進去 starts the fight; 封豨 stands in its den, a two-by-two body (v0.8.10: 2000 life, 2500 on normal)', !!p.fight && !!h && E.at(h.x + 1, h.y + 1) === h && E.at(h.x, h.y + 1) === h && E.at(h.x + 1, h.y) === h && h.hp === 2500 && G.DB['豨'].hp === 2000 && U.dist(h.x + 1, h.y + 1, z.x, z.y) < 6, h && [h.x, h.y, z.x, z.y]);
    g.changeDiff('easy'); ok('v0.8.7: in a boss fight the difficulty cannot change', g.inBossFight() && /換不了難度/.test(g.msgText) && g.diff === dk);
    // 招式：撞（力）、拱地（震，台上不受）、豕突（力，蓄力一息多）
    p.sailing = false; p.ship = null; put(h.x + 2, h.y); w.set(p.x, p.y, '草'); p.hp = 100; p.azure = false; p.bai = false; p.zhu = false;
    const d1 = g.bossHit(h, 20, '力', '撞'); ok('v0.8.7: its blows are 力 — armour counts', Math.abs(d1 - U.r4(20 * g.takenMult())) < 1e-6 && /封豨撞（力）/.test(g.msgText), [d1, g.msgText]);
    const ringTo = () => { h.ring = { r: 0, hit: false, cx: p.x + 0.5 - 3, cy: p.y + 0.5 }; h.state = 'chase'; for (let k = 0; k < 40 && h.ring; k++) E.hogTimers(h, g, p, 0.05); };
    p.hp = 100; ringTo(); ok('v0.8.7: rooting the ground sends out a ring of 震 (22, armour does not count)', Math.abs(100 - p.hp - U.r4(22 * g.baseTaken())) < 1e-6, 100 - p.hp);
    w.set(p.x, p.y, '台'); p.hp = 100; ringTo(); ok('v0.8.9: 封豨 roots up a 台 too — the 震 reaches you on it (使用者定：台不管用)', Math.abs(100 - p.hp - U.r4(22 * g.baseTaken())) < 1e-6, g.msgText);
    w.set(p.x, p.y, '棧'); p.hp = 100; ringTo(); ok('v0.8.9: …a 棧 still carries you over it (v0.8.22: 橋 is 棧 now)', p.hp === 100 && /震不上來/.test(g.msgText), g.msgText); w.set(p.x, p.y, '草');
    p.hp = 100; for (let i = 3; i <= 7; i++) for (const dy of [0, 1]) w.set(h.x + i, h.y + dy, '草'); put(h.x + 7, h.y); h.state = 'chase'; h.chargeCD = 0; h.quakeCD = 99; h.callCD = 99; h.eatCD = 99; h.moveT = 0; h.atk = 9; E.update(0.01, g);
    ok('v0.8.7: from three to ten tiles off it winds up a charge (豕突), the path marked', h.state === 'wind' && h.cdx === 1 && h.cdy === 0, [h.state, h.cdx, h.cdy]);
    ok('v0.9.117: the 豕突 wind-up is 12% shorter — 1.056 s (was 1.2)', h.windT > 1.03 && h.windT <= 1.056 + 1e-9, h.windT);
    h.windT = 0; E.hogTimers(h, g, p, 0.01); for (let i = 0; i < 14 && h.state === 'charge'; i++) { h.moveT = 0; E.update(0.01, g); }
    ok('v0.8.7: …then charges straight in — 40, 力', Math.abs(100 - p.hp - U.r4(40 * g.takenMult())) < 1e-6 && /豕突/.test(g.msgText), [100 - p.hp, g.msgText]);
    // 護駕：人間命只剩一點時鎖血一息半，之後求教過的神獸擋六息；一場只一次；宗師不鎖
    g.diff = DIFF.normal; p.bai = true; p.hp = 5; p.fight.locked = false; g.bossHit(h, 40, '力', '豕突');
    ok('v0.8.7: a killing blow on normal leaves you at 1 and locks you for 1.5 breaths', p.hp === 1 && p.lockT === 1.5 && /命懸一線/.test(toasts()), [p.hp, p.lockT]);
    ok('v0.8.7: while locked it cannot hurt you', g.bossHit(h, 40, '力', '撞') === 0 && p.hp === 1);
    g.bossTick(1.6); ok('v0.8.7: then 白虎 (the guard of the west, v0.8.9) comes to guard for 6 breaths, and the fight is no longer solo', p.guardT === 6 && !p.fight.solo && p.fight.guardBy === '白虎' && /白虎護駕/.test(toasts()), [p.guardT, p.fight.guardBy]);
    const hg = p.hp; ok('v0.8.7: …blocking 封豨 entirely', g.bossHit(h, 40, '力', '撞') === 0 && /擋下/.test(g.msgText));
    g.bossTick(1); ok('v0.8.7: …while your life comes back 4 a breath', Math.abs(p.hp - hg - 4) < 1e-6, p.hp - hg);
    p.guardT = 0; p.hp = 5; g.bossHit(h, 40, '力', '撞'); const once = p.hp; p.hp = 100;
    ok('v0.8.7: the lock comes only once a fight', once === 0);
    p.fight.locked = false; g.diff = DIFF.hard; p.hp = 5; g.bossHit(h, 40, '力', '撞'); const hardHp = p.hp; p.hp = 100; g.diff = dk;
    ok('v0.8.7: on hard there is no lock and no guard', hardHp === 0 && !(p.lockT > 0));
    g.bossSig = ''; await sleep(150); const bb = document.getElementById('bossbar');
    ok('v0.8.7: a life bar for 封豨 shows its name and whether you fight alone — no 鬃 marks beside the name (v0.8.20)', !bb.classList.contains('hidden') && /封豨/.test(bb.textContent) && !/鬃|尾/.test(bb.textContent) && /2500／2500/.test(bb.textContent) && /還剩 \d+ 息/.test(bb.textContent), bb.textContent);
    { const hk = h.hp; h.hp = 1250; g.bossSig = ''; await sleep(150); const wv = document.getElementById('bossbar-fill').style.width; h.hp = hk; g.bossSig = '';
      ok('v0.8.20: the life bar shrinks with the boss\'s hp (half hp → 50%)', parseFloat(wv) === 50, wv); }
    // 存讀檔接著打
    h.hp = 1700; p.fight.solo = true; g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
    ok('v0.8.7: the fight is saved with 封豨\'s life and place', sv.player.fight && sv.player.fight.hp === 1700 && sv.player.fight.x === h.x);
    g.load(sv); g.updateStats(0.05); const h2 = hog();
    ok('v0.8.7: read back, the fight goes on — 封豨 returns with the life it had', !!p.fight && !!h2 && h2.hp === 1700 && h2.x === sv.player.fight.x, h2 && h2.hp);
    // 荐食、群豕
    { const fx = h2.x + 3, fy = h2.y; w.set(fx, fy, '木'); h2.state = 'eat'; h2.food = [fx, fy]; h2.eatLeft = 0.01; h2.hpAtEat = h2.hp; E.hogTimers(h2, g, p, 0.05);
      ok('v0.8.7: eating a mulberry (荐食) gives back 5% of its life and leaves bare earth (1700 + 125)', h2.hp === 1825 && w.get(fx, fy) === '土' && h2.state === 'chase', [h2.hp, w.get(fx, fy)]);
      w.set(fx, fy, '木'); h2.state = 'eat'; h2.food = [fx, fy]; h2.eatLeft = 2; h2.hpAtEat = h2.hp; h2.hp -= 100; E.hogTimers(h2, g, p, 0.05);
      ok('v0.8.7: hit hard while eating, it gets nothing', h2.hp === 1725 && w.get(fx, fy) === '木' && /打斷/.test(g.msgText), [h2.hp, g.msgText]);
      h2.state = 'chase'; h2.eatCD = 0; h2.callCD = 99; h2.hp = 1450; put(h2.x + 12, h2.y); E.hogAct(h2, g, p, false, false);
      ok('v0.8.7: below six tenths it goes for a tree', h2.state === 'goeat' && !!h2.food, h2.state);
      h2.state = 'chase'; h2.eatCD = 99; h2.hp = 1200; h2.callCD = 0; E.list = E.list.filter(o => o.type !== '豬'); E.hogAct(h2, g, p, false, false);
      ok('v0.8.7: from half its life it calls boars (群豕)', E.count('豬') === 2 && /群豕/.test(g.msgText), E.count('豬')); }
    // 認輸（v0.8.9，原本叫逃跑）：暫停面板按兩次——膽氣減兩成；走出地界不算認輸：魔王回窩養傷，戰事還掛著
    p.cour = 1000; g.togglePause(); const fb = document.getElementById('pause-flee');
    ok('v0.8.7: in a fight the pause panel has a 認輸 button, and says the difficulty is locked', !fb.classList.contains('hidden') && /認輸/.test(fb.textContent) && /換不了難度/.test(document.getElementById('pause-diff-note').textContent));
    fb.click(); ok('v0.8.7: the first press only arms it', !!p.fight && /再按一次/.test(fb.textContent));
    fb.click(); ok('v0.8.9: the second press gives up — courage down three tenths (v0.8.13), 封豨 goes home to heal', !p.fight && p.cour === 700 && !hog() && hidden('pause') && /認輸/.test(toasts()), p.cour);
    p.inBoss = {}; put(z.x + 98, z.y); g.updateStats(0.05); g.bossYes(); put(z.x + 120, z.y); g.updateStats(0.05);
    ok('v0.8.9: walking out of the ground is not giving up — 封豨 goes home to heal, the fight stays on (difficulty still locked)', !!p.fight && p.fight.away && !hog() && g.inBossFight() && p.cour === 700 && /走出了封豨的地界/.test(toasts()) && /連續 1800 息/.test(toasts()));
    put(z.x + 98, z.y); g.updateStats(0.05); ok('v0.8.9: walking back in, 封豨 comes out again at full life, no question asked', !!hog() && hog().hp === 2500 && !p.fight.away && hidden('bossask'));
    // 死在戰中：膽氣減半；v0.8.12 起死了這一場就結束（使用者定：不算同一場）
    p.cour = 100; p.lastHit = { kind: '力', by: '封豨', big: true, t: w.time }; p.hp = 0; g.die('傷');
    ok('v0.8.12: dying in the fight ends it (使用者定：死了不算同一場) — 封豨 goes home to heal, the difficulty lock is off; three tenths of the courage lost on 人間 (v0.9.65)', !p.fight && !hog() && !g.inBossFight() && /封豨回桑林去了/.test(document.getElementById('dead-text').textContent) && /這一場算結束了/.test(document.getElementById('dead-text').textContent) && p.deathKeep === 0.7, document.getElementById('dead-text').textContent);
    g.respawn(); ok('v0.8.7: …courage 100 → 70 (人間, v0.9.65)', p.cour === 70, p.cour);
    // 獨力斃之：記成就（寫明難度）
    p.inBoss = {}; put(z.x + 98, z.y); g.updateStats(0.05); const asked2 = !hidden('bossask'); g.bossYes(); const h3 = hog(); const c0 = p.cour;
    ok('v0.8.12: going back after dying asks again — a new fight, the clock starts over', asked2 && !!h3 && p.fight && Math.abs(g.bossTimes(p.fight).all) < 1, [asked2, !!h3]);
    g.kill(h3);
    ok('v0.8.7: slain alone — recorded with the difficulty as a feat, courage up, meat', p.bosses['封豨'] && p.bosses['封豨'].solo && p.feats.length === 1 && /禽封豨於桑林 · 人間 · 獨力/.test(p.feats[0].text) && p.cour > c0 && !p.fight && /禽封豨於桑林/.test(toasts()) && /\+6%/.test(toasts()), p.feats);
    g.journalTab = 'see'; g.toggleJournal(); const jt = document.getElementById('journal-body').textContent; g.toggleJournal();
    ok('v0.8.7: the journal lists the boss and the feat', /大魔王/.test(jt) && /戰績/.test(jt) && /獨力/.test(jt), jt.slice(-120));
    p.inBoss = {}; put(z.x + 98, z.y); g.updateStats(0.05); ok('v0.8.7: once slain, its ground no longer asks', hidden('bossask') && !p.fight);
    // 收拾
    p.azure = keep.azure; p.bai = keep.bai; p.zhu = keep.zhu; p.cour = keep.cour; p.bag = keep.bag; p.tools = keep.tools; p.tool = keep.tool; g.barSig = ''; g.courSig = '';
    p.bosses = {}; p.feats = []; p.inBoss = {}; p.fight = null; p.lockT = 0; p.guardT = 0; p.hp = 100; p.jing = []; p.puppet = 0; p.bossBuff = 0; p.trialTries = {}; p.trophies = {}; E.list = E.list.filter(o => o.type !== '豨' && o.type !== '豬');
    p.creatures = p.creatures.filter(c => c !== '豨'); if (p.codex) delete p.codex['封豨']; p.sailing = false; p.ship = null; put(p0.x, p0.y); }
  // ============ v0.8.6：心打愜意、懼；燧石、火蝕；蠱雕（啼、撲）、朱羽、朱雀（氣順、鳳翎） ============
  { const E = g.ents, p0 = { x: p.x, y: p.y }, DB = G.DB, zhu0 = p.zhu, put = (x, y) => { p.x = p.rx = x; p.y = p.ry = y; E.px = x; E.py = y; };
    E.list = E.list.filter(o => o.type !== '雕' && o.type !== '朱雀'); p.sailing = false; p.ship = null; p.swimming = false;
    // 心：打愜意不打命；朱雀的氣順減四分之一；懼：出不了手
    p.zhu = false; p.hp = 90; p.san = 80; const dz = g.hurt(10, '心', { name: '蠱雕' });
    ok('v0.8.6: 心 strikes sanity, not life', p.hp === 90 && Math.abs(p.san - (80 - dz)) < 1e-6 && dz > 0, [p.hp, p.san]);
    p.zhu = true; ok('v0.8.6: 朱雀\'s 氣順 takes a quarter off 心 and 窒', Math.abs(g.kindMult('心') - 0.75 * g.baseTaken()) < 1e-9 && Math.abs(g.kindMult('窒') - 0.75 * g.baseTaken()) < 1e-9); p.zhu = false;
    w.set(p.x + 1, p.y, '草'); const dummy = E.add('鹿', p.x + 1, p.y, { moveT: 99 }); g.addItem('石劍', 1); hold('石劍'); p.fearT = 1; p.atkT = 0; const h0 = dummy.hp; g.attack(dummy);
    ok('v0.8.6: while 懼 you cannot strike', dummy.hp === h0 && /懼/.test(g.msgText), g.msgText);
    g.updateStats(1.1); p.atkT = 0; g.attack(dummy); ok('v0.8.6: …and once it passes you can', dummy.hp < h0); E.remove(dummy);
    // 燧石：海邊與火島岩地上偶爾一格「燧」，本島原本的地不長；取之得燧石；鑿石頭五十分之一
    let flint = null; for (const isl of G.isles(g.seed).filter(i => i.kind === '火')) { const R = Math.ceil(isl.R); for (let dy = -R; dy <= R && !flint; dy++) for (let dx = -R; dx <= R && !flint; dx++) if (G.baseTile(isl.cx + dx, isl.cy + dy, g.seed) === '燧') flint = [isl.cx + dx, isl.cy + dy]; if (flint) break; }
    let oldFlint = 0; for (let y = -100; y <= 100; y += 2) for (let x = -100; x <= 100; x += 2) if (G.oldTile(x, y, g.seed) !== G.natTile(x, y, g.seed) && DB[G.oldTile(x, y, g.seed)].kind !== 'water') oldFlint++;
    ok('v0.8.6: flint (燧) shows on a 火島, while the home island\'s original land is unchanged', !!flint && oldFlint === 0, [flint, oldFlint]);
    g.removeItem('燧石', 99); put(flint[0] - 1, flint[1]); w.set(p.x, p.y, '草'); face(1, 0); p.sta = 100; g.action = null; g.pressGather(); await until(() => !g.action, 6000);
    ok('v0.8.6: taking a 燧 gives a 燧石 and leaves gravel', g.count('燧石') === 1 && w.get(flint[0], flint[1]) === '礫', [g.count('燧石'), w.get(flint[0], flint[1])]);
    { const tr = U.trueRand; U.trueRand = () => 0; g.addItem('石鎬', 1); hold('石鎬'); w.set(p.x + 1, p.y, '石'); g.action = null; g.pressGather(); await until(() => !g.action, 8000); U.trueRand = tr;
      ok('v0.8.6: chiselling stone with a pick sometimes (1/50, true random) turns up a 燧石', g.count('燧石') === 2, g.count('燧石')); }
    // 火蝕：燧石一、火把一、油脂一份（從麻布包裡取）
    g.removeItem('火蝕', 9); g.addItem('火把', 1); g.addItem('麻布包', 1); g.addItem('油脂', 1); const oil0 = g.count('油脂'), fb0 = g.count('火把'); p.sta = 100; g.craft('huoshi');
    ok('v0.8.6: 燧石, a 火把 and a portion of fat make a 火蝕; the fat comes out of the 麻布包, the bag stays', g.count('火蝕') === 1 && g.count('燧石') === 1 && g.count('油脂') === oil0 - 1 && g.count('火把') === fb0 - 1 && g.count('麻布包') >= 1, [g.count('火蝕'), g.count('油脂'), g.count('火把')]);
    // 蠱雕：只在南邊（本島以南三百格外），丹穴、青丘裡不算
    const dz2 = G.zones(g.seed).find(z => z.id === '朱雀');
    put(p0.x, p0.y); const atHome = g.harpySky(); put(dz2.x, dz2.y); const atNest = g.harpySky(); put(dz2.x + 160, dz2.y - 140); const atSea = g.harpySky();
    ok('v0.8.6: the 蠱雕 flies only in the south — not at home, not over 丹穴', !atHome && !atNest && atSea, [atHome, atNest, atSea]);
    p.sailing = true; p.ship = World.newShip('孤帆'); E.harpyP = 1; for (let n = 0; n < 12 && !E.count('雕'); n++) { E.spawnAcc = 2; E.update(0.01, g); } E.harpyP = 0;
    const hp = E.list.find(o => o.type === '雕');
    ok('v0.8.6: over the southern sea a 蠱雕 comes, crying like a baby', !!hp && /蠱雕！/.test(toasts()), !!hp);
    p.san = 80; p.fearT = 0; hp.cryT = 0; hp.x = p.x + 6; hp.y = p.y; hp.moveT = 99; E.update(0.01, g);
    ok('v0.8.6: its cry is 心 — sanity −5 on normal (v0.8.9: 3／5／7) — and 懼 for two and a half breaths (1.5／2.5／4)', Math.abs(80 - p.san - U.r4(5 * g.baseTaken())) < 1e-6 && p.fearT >= 2.4 && /嬰兒/.test(g.msgText), [80 - p.san, p.fearT]);
    p.fearT = 0; hp.x = p.x + 1; hp.y = p.y; hp.mode = 'dive'; hp.moveT = 0; hp.atk = 0; hp.cryT = 99; p.hp = 100; E.update(0.01, g);
    ok('v0.8.6: diving down it claws (16, 力), then lingers before it rises', Math.abs(100 - p.hp - U.r4(16 * g.takenMult())) < 1e-6 && hp.mode === 'rise' && hp.moveT > 0.5, [100 - p.hp, hp.mode]);
    { const tr = U.trueRand; g.removeItem('蠱雕殘體', 99); U.trueRand = () => 0.5; g.kill(hp); U.trueRand = tr;
      ok('v0.8.6: a slain 蠱雕 leaves 蠱雕殘體; the 魔物誌 counts it', g.count('蠱雕殘體') === 1 && p.codex['蠱雕'] === 1 && /蠱雕斃/.test(toasts()), g.count('蠱雕殘體')); }
    p.sailing = false; p.ship = null;
    // 朱羽：九塊、精煤一、火蝕一
    { const tr = U.trueRand, kx = p0.x + 1, ky = p0.y, cnt = () => [g.count('蠱雕殘體'), g.count('精煤'), g.count('火蝕'), g.count('朱羽')].join('/');
      put(p0.x, p0.y); w.set(kx, ky, '鼎'); w.addFuel(kx, ky, 300); face(1, 0); p.sta = 100;
      g.removeItem('精煤', 99); g.removeItem('朱羽', 9); g.removeItem('蠱雕殘體', 99); g.addItem('蠱雕殘體', 9); g.addItem('精煤', 1);
      await until(() => { g.msgUntil = 0; hold('蠱雕殘體'); return /煉朱羽/.test(document.getElementById('msg').textContent); }, 1500);
      ok('v0.8.6: facing a lit 鼎 with 蠱雕殘體 in hand, the hint says what a 朱羽 needs', /煉朱羽（殘體 9\/9、精煤 1\/1、火蝕 1\/1，83%）/.test(document.getElementById('msg').textContent), document.getElementById('msg').textContent);
      U.trueRand = () => 0.9; hold('蠱雕殘體'); g.pressPlace(); g.dingMake('蠱雕殘體'); g.closeDing();
      ok('v0.8.6: a failed 朱羽 burns the coal and the 火蝕; the nine pieces come back', cnt() === '9/0/0/0' && /燒掉/.test(g.msgText), cnt());
      g.addItem('精煤', 1); g.addItem('火蝕', 1); U.trueRand = () => 0.5; hold('蠱雕殘體'); p.sta = 100; g.pressPlace(); g.dingMake('蠱雕殘體'); g.closeDing(); U.trueRand = tr;
      ok('v0.8.6: a good one (83%) makes a 朱羽', cnt() === '0/0/0/1' && /煉成一根朱羽/.test(toasts()), cnt());
      w.set(kx, ky, w.base(kx, ky)); }
    // 朱雀：丹穴四十格內現身；沒帶朱羽就飛開；帶著朱羽兩格內按 E 求教
    put(dz2.x + 8, dz2.y); E.spawnAcc = 2; E.update(0.01, g); const ph = E.list.find(o => o.type === '朱雀');
    ok('v0.8.6: near 丹穴 the 朱雀 appears', !!ph, !!ph);
    const fu = g.count('朱羽'); g.removeItem('朱羽', 9); ph.x = p.x - 3; ph.y = p.y; ph.moveT = 0; const d0 = U.cheb(ph.x, ph.y, p.x, p.y); E.update(0.01, g);
    ok('v0.8.6: without a 朱羽 it flies off when you come within five', U.cheb(ph.x, ph.y, p.x, p.y) > d0 && /飛開/.test(g.msgText), [d0, U.cheb(ph.x, ph.y, p.x, p.y)]);
    g.addItem('朱羽', fu || 1); ph.x = p.x - 2; ph.y = p.y; ph.moveT = 0; E.update(0.01, g);
    ok('v0.8.6: carrying a 朱羽 it stays', ph.x === p.x - 2 && ph.y === p.y);
    p.zhu = false; g.courSig = ''; face(-1, 0); g.pressGather(); const asked = !!g.talking && /十字星/.test(document.getElementById('talk-text').textContent) && !p.zhu; g.talkPick(0); const ring = document.getElementById('soulring'); await sleep(80);
    ok('v0.8.6: E within two tiles with a 朱羽: 朱雀 asks first (v0.8.22), then teaches 氣順 — a cross-star on the 鳳翎 third', asked && p.zhu === true && g.count('朱羽') === 0 && /求教朱雀/.test(toasts()) && ring.classList.contains('sz') && !ring.classList.contains('z') && /鳳翎（還沒斃大風；朱雀已求教，十字星）/.test(ring.title), ring.title);
    g.save(); ok('v0.8.6: having been taught by the 朱雀 is saved', JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))).player.zhu === true);
    p.zhu = zhu0; g.courSig = ''; E.list = E.list.filter(o => o.type !== '雕' && o.type !== '朱雀'); p.creatures = p.creatures.filter(c => c !== '雕' && c !== '朱雀'); delete p.codex['蠱雕'];
    for (const n of ['燧石', '火蝕', '石劍', '石鎬', '火把', '麻布包']) g.removeItem(n, 99); p.fearT = 0; put(p0.x, p0.y); }
  // ============ v0.8.5：傷害分質；鑿齒（盾）、虎符、白虎（嘯、抗震、虎魄）；死在神獸手上膽氣只掉一半 ============
  { const E = g.ents, p0 = { x: p.x, y: p.y }, DB = G.DB, cour0 = p.cour, hp0 = p.hp, bai0 = p.bai, put = (x, y) => { p.x = p.rx = x; p.y = p.ry = y; E.px = x; E.py = y; };
    E.list = E.list.filter(o => o.type !== '齒' && o.type !== '白虎');
    // 傷害分質
    p.bai = false; p.sailing = false; p.ship = null; p.swimming = false; w.set(p.x, p.y, '草');
    ok('v0.8.5: 力 is cut by armour (= takenMult), 震 is not — but nothing quakes up onto a 台, 橋, 棧 or a boat', g.kindMult('力') === g.takenMult() && g.kindMult('震') === g.baseTaken() && (() => { w.set(p.x, p.y, '台'); const k = g.kindMult('震'); w.set(p.x, p.y, '草'); return k === 0; })());
    p.bai = true; ok('v0.8.5: 白虎\'s 抗震 takes a quarter off 震', Math.abs(g.kindMult('震') - 0.75 * g.baseTaken()) < 1e-9); p.bai = false;
    p.hp = 80; const d1 = g.hurt(10, '震', { name: '白虎', big: true });
    ok('v0.8.5: hurt() takes the damage and remembers who dealt it', Math.abs(p.hp - (80 - d1)) < 1e-6 && d1 > 0 && p.lastHit.by === '白虎' && p.lastHit.big && p.lastHit.kind === '震');
    // 死在神獸手上：膽氣只掉一半；平常掉六成
    p.cour = 100; p.hp = 0.5; g.hurt(5, '震', { name: '白虎', big: true }); g.die('傷');
    ok('v0.8.5: killed by the 白虎 the death note says courage loses only three tenths on 人間 (v0.9.65; four tenths before)', /死在白虎手上，膽氣只減三成/.test(document.getElementById('dead-text').textContent) && p.deathKeep === 0.7, document.getElementById('dead-text').textContent);
    g.respawn(); ok('v0.8.5: …and on waking courage is seven tenths of what it was', p.cour === 70, p.cour);
    p.cour = 100; p.hp = 0.5; g.hurt(5, '力', { name: '狼' }); g.die('傷'); g.respawn();
    ok('v0.8.5: killed by an ordinary beast courage falls by half on 人間 (v0.9.65)', Math.abs(p.cour - 50) < 1e-9, p.cour);
    p.cour = cour0; p.hp = 100; g.courSig = '';
    // 鑿齒：只在西邊的外島走出來
    const west = G.isles(g.seed).filter(i => i.cx < -350 && !G.zoneAt(i.cx, i.cy, g.seed)).sort((a, b) => b.R - a.R)[0];
    let spot = null; for (let r = 0; r < west.R && !spot; r++) for (let a = 0; a < 16 && !spot; a++) { const x = Math.round(west.cx + Math.cos(a / 8 * Math.PI) * r), y = Math.round(west.cy + Math.sin(a / 8 * Math.PI) * r); if (w.walkable(x, y) && DB[w.get(x, y)].kind !== 'water') spot = [x, y]; }
    put(p0.x, p0.y); const atHome = g.toothLand(); const tz = G.zones(g.seed).find(z => z.id === '白虎'); put(tz.x, tz.y); const atTiger = g.toothLand(); put(spot[0], spot[1]); const atWest = g.toothLand();
    ok('v0.8.5: the 鑿齒 only comes out on the western outer isles — not at home, not on 虎嶺', !atHome && !atTiger && atWest, [atHome, atTiger, atWest, west.name, west.cx]);
    E.toothP = 1; for (let n = 0; n < 12 && !E.count('齒'); n++) { E.spawnAcc = 2; E.update(0.01, g); } E.toothP = 0;
    ok('v0.8.5: on a western isle a 鑿齒 walks out, with a toast about the chisel sound and its shield', E.count('齒') === 1 && /鑿齒！/.test(toasts()) && /盾/.test(toasts()), E.count('齒'));
    // 盾：正面只吃一成，側面全吃；牠只撞得到正面的人
    E.list = E.list.filter(o => o.type !== '齒'); w.set(p.x + 1, p.y, '草'); w.set(p.x, p.y + 1, '草');
    const tt = E.add('齒', p.x + 1, p.y, { fx: -1, fy: 0, turnT: 99, moveT: 99 }); g.addItem('石劍', 1); hold('石劍'); p.sta = 100;
    let h0 = tt.hp; p.atkT = 0; g.attack(tt); const front = h0 - tt.hp;
    ok('v0.8.5: hitting the 鑿齒 from in front lands on the 盾 — a tenth of the damage (v0.9.33: after its 20% hide)', Math.abs(front - U.r4(G.ITEMS['石劍'].dmg * g.dmgMult() * 0.1 * 0.8)) < 1e-6 && /盾上/.test(g.msgText), [front, g.msgText]);
    tt.fx = 0; tt.fy = 1; h0 = tt.hp; p.atkT = 0; g.attack(tt); const side = h0 - tt.hp;
    ok('v0.8.5: from its side the blow goes round the shield — full damage', Math.abs(side - front * 10) < 1e-3 && /繞過盾/.test(g.msgText), [side, front]);
    p.hp = 100; tt.atk = 0; tt.moveT = 0; tt.turnT = 99; E.update(0.01, g); const sideHp = p.hp;
    tt.fx = -1; tt.fy = 0; tt.atk = 0; tt.moveT = 0; E.update(0.01, g); const frontHp = p.hp;
    ok('v0.8.6: it can only ram you when you stand in front of it (21, 力; 命 650)', DB['齒'].atk === 21 && DB['齒'].hp === 650 && sideHp === 100 && frontHp < 100 && Math.abs(100 - frontHp - U.r4(21 * g.takenMult())) < 1e-6, [sideHp, frontHp]);
    tt.fx = 0; tt.fy = 1; tt.turnT = 0.01; E.update(0.05, g); ok('v0.8.5: it turns to face you, a breath or so at a time', tt.fx === -1 && tt.fy === 0, [tt.fx, tt.fy]);
    // 斃之：殘體一或二塊
    { const tr = U.trueRand; g.removeItem('鑿齒殘體', 99); U.trueRand = () => 0.5; g.kill(tt); const one = g.count('鑿齒殘體'); U.trueRand = () => 0.1; g.kill(E.add('齒', p.x + 3, p.y + 3, { moveT: 99 })); U.trueRand = tr;
      ok('v0.8.5: a slain 鑿齒 leaves one 鑿齒殘體 (64%) or two (36%); the 魔物誌 counts it', one === 1 && g.count('鑿齒殘體') === 3 && p.codex['鑿齒'] === 2 && /鑿齒斃/.test(toasts()), [one, g.count('鑿齒殘體')]); }
    // 虎符：九塊、鐵三、鎢鋼一，火旺的鼎；八成三成
    { const tr = U.trueRand, kx = p.x + 1, ky = p.y, cnt = () => [g.count('鑿齒殘體'), g.count('鐵'), g.count('鎢鋼'), g.count('虎符')].join('/');
      w.set(kx, ky, '鼎'); w.addFuel(kx, ky, 300); face(1, 0); p.sta = 100;
      g.removeItem('鐵', 99); g.removeItem('鎢鋼', 99); g.removeItem('虎符', 9); g.removeItem('鑿齒殘體', 99); g.addItem('鑿齒殘體', 9); g.addItem('鐵', 3); hold('鑿齒殘體'); g.pressPlace(); g.dingMake('鑿齒殘體'); g.closeDing();
      ok('v0.8.5: without the 鎢鋼 nothing is used up', cnt() === '9/3/0/0' && /鎢鋼/.test(g.msgText), [cnt(), g.msgText]);
      g.addItem('鎢鋼', 1); await until(() => { g.msgUntil = 0; return /鑄虎符/.test(document.getElementById('msg').textContent); }, 1500); const hint = document.getElementById('msg').textContent;   // 雨停之類的訊息可能剛好蓋過去：等提示列換回來
      ok('v0.8.5: facing a lit 鼎 with 鑿齒殘體 in hand, the hint says what a 虎符 needs', /鑄虎符（殘體 9\/9、鐵 3\/3、鎢鋼 1\/1，83%）/.test(hint), hint);
      U.trueRand = () => 0.9; hold('鑿齒殘體'); g.pressPlace(); g.dingMake('鑿齒殘體'); g.closeDing();
      ok('v0.8.5: a failed casting melts the iron and 鎢鋼; the nine pieces come back', cnt() === '9/0/0/0' && /熔掉/.test(g.msgText), cnt());
      g.addItem('鐵', 3); g.addItem('鎢鋼', 1); U.trueRand = () => 0.5; hold('鑿齒殘體'); p.sta = 100; g.pressPlace(); g.dingMake('鑿齒殘體'); g.closeDing(); U.trueRand = tr;
      ok('v0.8.5: a good casting (83%) makes one 虎符', cnt() === '0/0/0/1' && /鑄成一枚虎符/.test(toasts()), cnt());
      w.set(kx, ky, w.base(kx, ky)); }
    // 白虎：虎嶺四十格內現身；沒帶虎符走近六格就嘯（震）；求教得抗震、虎魄
    put(tz.x + 5, tz.y); w.set(p.x, p.y, '草'); E.list = E.list.filter(o => o.type !== '白虎'); E.spawnAcc = 2; E.update(0.01, g);
    const bh = E.list.find(o => o.type === '白虎');
    ok('v0.8.5: near 虎嶺 the 白虎 appears at the heart of the island', !!bh && U.cheb(bh.x, bh.y, tz.x, tz.y) <= 3, bh && [bh.x, bh.y]);
    const fu = g.count('虎符'); g.removeItem('虎符', 9); p.hp = 100; bh.roarT = 0; E.update(0.01, g);
    const roared = 100 - p.hp, roarMsg = g.msgText;
    ok('v0.8.5: without a 虎符, inside six tiles it roars — 震, six on normal, and asks for the tally', Math.abs(roared - U.r4(6 * g.baseTaken())) < 1e-6 && /震/.test(roarMsg) && /拿虎符來/.test(roarMsg), [roared, roarMsg]);
    w.set(p.x, p.y, '台'); p.hp = 100; bh.roarT = 0; E.update(0.01, g);
    ok('v0.8.5: standing on a 台 the quake does not reach you', p.hp === 100 && /震不上來/.test(g.msgText), g.msgText); w.set(p.x, p.y, '草');
    g.addItem('虎符', fu || 1); p.hp = 100; bh.roarT = 0; E.update(0.01, g);
    ok('v0.8.5: carrying a 虎符, it does not roar', p.hp === 100);
    put(bh.x + 2, bh.y); w.set(p.x, p.y, '草'); p.bai = false; g.courSig = ''; g.pressGather(); const asked = !!g.talking && /抗震/.test(document.getElementById('talk-text').textContent) && !p.bai; g.talkPick(0);
    const ring = document.getElementById('soulring'); await sleep(80);
    ok('v0.8.5: E within two tiles with a 虎符: 白虎 asks first (v0.8.22), then teaches 抗震 — a cross-star on the 虎魄 third', asked && p.bai === true && g.count('虎符') === 0 && /求教白虎/.test(toasts()) && ring.classList.contains('sb') && /虎魄（還沒斃封豨；白虎已求教，十字星）/.test(ring.title), ring.title);
    g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
    ok('v0.8.5: having been taught by the 白虎 is saved', sv.player.bai === true);
    p.bai = bai0; p.hp = hp0; g.courSig = ''; E.list = E.list.filter(o => o.type !== '白虎' && o.type !== '齒'); g.removeItem('鑿齒殘體', 99); g.removeItem('石劍', 9); p.creatures = p.creatures.filter(c => c !== '齒' && c !== '白虎'); delete p.codex['鑿齒']; put(p0.x, p0.y); }
  // ============ v0.8.4：四方地界（照規則種）；蜃碎片改叫蜃殘體 ============
  { const E = g.ents, p0 = { x: p.x, y: p.y }, zs = G.zones(g.seed), zone = (id) => zs.find(z => z.id === id), DB = G.DB, zones0 = p.zones, cour0 = p.cour;
    const R = G.WORLD_R;   // v0.9.5 紙是 1600×1600：位置照紙的半寬比例（原本 2500 的紙上是 400、800、700）
    ok('v0.8.4: eight places on the four sides of the paper, each on its own side', zs.length === 8 && zone('青龍').x > 0.32 * R && zone('修蛇').x > 0.64 * R && zone('白虎').x < -0.32 * R && zone('封豨').x < -0.64 * R && zone('朱雀').y > 0.32 * R && zone('大風').y > 0.64 * R && zone('玄武').y < -0.32 * R && zone('共工').x < -0.56 * R && zone('共工').y < -0.56 * R && zs.map(z => z.name).join('') === '不周山洞庭桑林青丘龍淵虎嶺丹穴玄洲', zs.map(z => z.name + '(' + z.x + ',' + z.y + ')'));
    const ring = (z, r, test) => { let bad = 0; for (let a = 0; a < 64; a++) for (const k of [0.3, 0.7, 1]) { const x = Math.round(z.x + Math.cos(a / 64 * 2 * Math.PI) * r * k), y = Math.round(z.y + Math.sin(a / 64 * 2 * Math.PI) * r * k); if (!test(w.get(x, y), x, y)) bad++; } return bad; };
    const az = zone('青龍'), dt = zone('修蛇'), sl = zone('封豨'), bz = zone('共工');
    const reef = new Set(G.reefs(g.seed).flat().map(([x, y]) => x + ',' + y));   // v0.8.24 起離中心 15–20 格有小礁
    ok('v0.8.4: the 東海青龍 sits at the heart of 龍淵, nothing but water for 49 tiles around (but the little reefs of v0.8.24)', g.azure.x === az.x && g.azure.y === az.y && w.get(az.x, az.y) === '淼' && ring(az, 49, (t, x, y) => DB[t].kind === 'water' || reef.has(x + ',' + y)) === 0);
    ok('v0.8.4: 洞庭 is a fresh lake (湖) for 49 tiles around its heart, ringed by reefs', w.get(dt.x, dt.y) === '湖' && ring(dt, 49, (t) => t === '湖') === 0 && [...Array(360)].some((_, a) => [57, 59, 61].some(r => DB[w.get(Math.round(dt.x + Math.cos(a * Math.PI / 180) * r), Math.round(dt.y + Math.sin(a * Math.PI / 180) * r))].kind !== 'water')));
    ok('v0.8.4: 桑林\'s heart is solid walkable ground for 38 tiles around', ring(sl, 38, (t) => DB[t].walk > 0 && DB[t].kind !== 'water') === 0);
    ok('v0.8.5: 不周山 (radius 120) is land for 102 tiles around, with a ring of mountains round a basin', bz.r === 120 && bz.solid === 102 && ring(bz, 102, (t) => DB[t].kind !== 'water') === 0 && DB[w.get(bz.x, bz.y)].walk > 0 && ['山', '煤', '鐵', '磊'].indexOf(w.get(bz.x - 52, bz.y)) >= 0);
    // 登上桑林：記下來、長膽氣、狀態列寫地名
    p.inBoss = { '封豨': true };   // 桑林在封豨的地界裡（v0.8.7）：當作已經答過「進去」，這裡只測登島
    p.zones = {}; p.x = p.rx = sl.x; p.y = p.ry = sl.y; w.set(p.x, p.y, '草'); E.px = p.x; E.py = p.y; p.sailing = false; p.ship = null; p.swimming = false; const c0 = p.cour; g.updateStats(0.05);
    ok('v0.8.4: landing on 桑林 the first time: noted, courage up, and the 淮南子 line on it', p.zones['封豨'] === 1 && p.cour > c0 && /登上桑林/.test(toasts()) && /禽封豨於桑林/.test(toasts()) && /^桑林 · /.test(g.placeName()), [p.cour - c0, g.placeName()]);
    const c1 = p.cour; g.updateStats(0.05); ok('v0.8.4: …only the first time', p.cour === c1);
    // 開船進洞庭：狀態列寫「船上 · 洞庭」，進了湖才算到了
    p.inBoss['修蛇'] = true;   // 洞庭在修蛇的地界裡（v0.8.16）：當作已經答過「進去」，這裡只測到了洞庭
    p.x = p.rx = dt.x + 20; p.y = p.ry = dt.y; E.px = p.x; E.py = p.y; p.sailing = true; p.ship = World.newShip('孤帆'); g.updateStats(0.05); g.statusSig = ''; await sleep(400);
    ok('v0.8.4: sailing into 洞庭 counts as arriving; the status bar reads 船上 · 洞庭', p.zones['修蛇'] === 1 && /到了洞庭/.test(toasts()) && /船上 · 洞庭/.test(document.getElementById('status').textContent), document.getElementById('status').textContent);
    // 大地圖：到過的地界寫名字（畫得出來不出錯）
    g.toggleMap(); await sleep(150); const mv = g.renderer.mapView; g.toggleMap();
    ok('v0.8.4: the big map stretches out to 洞庭 once sailed there', !!mv && mv.ox + mv.N >= dt.x && mv.ox <= 0, mv);
    // 存讀檔：到過哪些地界記得住；舊存檔沒有 zoneNews 就說一聲紙的四方，蜃碎片改叫蜃殘體
    p.sailing = false; p.ship = null; p.x = p.rx = p0.x; p.y = p.ry = p0.y; E.px = p.x; E.py = p.y;
    g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
    const old = JSON.parse(JSON.stringify(sv)); delete old.player.zones; delete old.player.zoneNews; old.player.bag = old.player.bag.concat([{ n: '蜃碎片', c: 5 }]);
    g.load(old);
    ok('v0.8.4: an old save hears about the four sides of the paper; its 蜃碎片 are now 蜃殘體', /紙的四方/.test(toasts()) && /不周山/.test(toasts()) && g.count('蜃殘體') >= 5 && g.count('蜃碎片') === 0 && p.zoneNews === true, g.count('蜃殘體'));
    g.load(sv);
    ok('v0.8.4: the places visited are kept across a save', p.zones && p.zones['封豨'] === 1 && p.zones['修蛇'] === 1);
    g.removeItem('蜃殘體', 99); p.inBoss = {}; p.zones = zones0 || {}; p.cour = cour0; g.courSig = ''; p.x = p.rx = p0.x; p.y = p.ry = p0.y; E.px = p.x; E.py = p.y; }
  // ============ v0.8.3：魂環隔開、玄武四顆珠；水性減半；船一艘一欄（兩格／五格）、落水放船下水；魔物誌十二張 ============
  { const E = g.ents, p0 = { x: p.x, y: p.y }, az = g.azure, az0 = p.azure, ring = document.getElementById('soulring'), bag0 = p.bag.slice();
    const rs = getComputedStyle(ring), mw = document.getElementById('mapwrap').getBoundingClientRect(), rr = ring.getBoundingClientRect();
    ok('v0.8.3: the soul ring sits about twelve points outside the courage ring (6-point band, 12-point gap)', rs.paddingTop === '18px' && Math.abs((mw.left - rr.left) - 18) < 1.5 && /radial-gradient/.test(getComputedStyle(ring, '::before').maskImage || getComputedStyle(ring, '::before').webkitMaskImage), [rs.paddingTop, mw.left - rr.left]);
    const beads = document.querySelectorAll('#jingbeads i');
    ok('v0.8.3: four beads (v0.8.21: 封豨、大風、修蛇、共工), all small grey dots until challenged', beads.length === 4 && [...beads].every(b => /^none$|^last none$|^none last$/.test(b.className) || b.className === 'none') && /封豨（還沒挑戰）、大風（還沒挑戰）、修蛇（還沒挑戰）、共工（還沒挑戰）/.test(document.getElementById('jingbeads').title), [...beads].map(b => b.className));
    { const st = document.getElementById('status').getBoundingClientRect(), br = document.getElementById('jingbeads').getBoundingClientRect(), r = [...beads].map(b => b.getBoundingClientRect());
      ok('v0.8.22: the beads sit in a row of their own — below the status line, above the ring, apart from both; the fourth stands off from the first three', br.top >= st.bottom + 6 && rr.top >= br.bottom + 6 && Math.abs(r[0].top - r[3].top) < 1 && (r[3].left - r[2].right) > (r[1].left - r[0].right) + 12 && document.getElementById('jingbeads').parentElement.id === 'topright', [br.top - st.bottom, rr.top - br.bottom, r[3].left - r[2].right, r[1].left - r[0].right]); }
    { const bs0 = p.bosses; p.bosses = { '封豨': { jing: true, day: 1 }, '修蛇': { jing: false, day: 2 } }; g.courSig = ''; await until(() => beads[0].className === 'won', 2000);   // 等到真的跑過一幀（v0.8.32：原本固定等 80 毫秒，慢的時候一幀都沒跑到）
      ok('v0.8.21: beads by boss — 封豨 slain with its scroll a vermilion dot, 修蛇 slain without one a black cross, 大風 still grey; both thirds of the ring in full colour', beads[0].className === 'won' && beads[1].className === 'none' && beads[2].className === 'miss' && beads[3].className === 'none' && /封豨（拿著經斃了）/.test(document.getElementById('jingbeads').title) && ring.classList.contains('b') && ring.classList.contains('q') && !ring.classList.contains('z'), [...beads].map(b => b.className));
      p.bosses = { '封豨': { jing: true, day: 1 }, '修蛇': { jing: false, day: 2 }, '大風': { jing: true, day: 3 } }; g.courSig = ''; await until(() => beads[3].classList.contains('ask'), 2000);
      ok('v0.8.22: all three rings won — the fourth bead (共工) turns to a grey question mark', g.beadOf('共工') === 'ask' && beads[3].classList.contains('ask') && /共工（三個魂環集齊了/.test(document.getElementById('jingbeads').title), beads[3].className);
      p.jingFor = '共工'; g.courSig = ''; await until(() => beads[3].classList.contains('got'), 2000); const got = beads[3].classList.contains('got'); p.jingFor = null;
      p.fight = { id: '共工', jing: false }; const bk = g.beadOf('共工'); p.fight = null;   // 共工還沒寫成（沒有地界），不能真的掛著戰事跑一幀
      beads[3].className = bk; const bl = bk === 'fightNo blink' && /bead-blink/.test(getComputedStyle(beads[3]).animationName); g.courSig = '';
      ok('v0.8.22: …holding 共工\'s scroll a red dot; fighting 共工 without it a blinking black question mark (共工 is not written yet; only the rule)', got && bl, beads[3].className);
      p.bosses = bs0; }
    g.courSig = ''; p.azure = true; await sleep(80);
    ok('v0.8.3: the soul-ring thirds are called 龍魂, 鳳翎, 虎魄 (v0.8.22: taught by 青龍 is a cross-star on 龍魂, not a colour)', /龍魂（還沒斃修蛇；青龍已求教，十字星）/.test(ring.title) && /鳳翎/.test(ring.title) && /虎魄/.test(ring.title) && ring.classList.contains('sq') && !ring.classList.contains('q'), ring.title);
    ok('v0.8.22: the three thirds of the ring show gaps between them, each outlined on its own', /conic-gradient/.test(getComputedStyle(ring, '::before').backgroundImage) && /transparent|rgba\(0, 0, 0, 0\)/.test(getComputedStyle(ring, '::before').backgroundImage) && /conic-gradient/.test(getComputedStyle(ring, '::after').backgroundImage), getComputedStyle(ring, '::before').backgroundImage.slice(0, 120));
    // 水性：落水的減益減半
    p.x = p.rx = az.x - 30; p.y = p.ry = az.y; E.px = p.x; E.py = p.y; p.sailing = false; p.ship = null; p.swimming = true; p.swimT = 30;
    p.azure = false; const d0 = g.ironDrain() / (1 + 0.08 * g.ironCount() / 3), m0 = g.dmgMult(); let st0 = p.sta = 80; g.updateStats(1); const f0 = st0 - p.sta;
    p.azure = true; const d1 = g.ironDrain() / (1 + 0.08 * g.ironCount() / 3), m1 = g.dmgMult(); st0 = p.sta = 80; g.updateStats(1); const f1 = st0 - p.sta;
    ok('v0.8.3: with 水性 the swimming penalties are halved — drains ×1.5 not ×2, weapons ×0.875 not ×0.75, strength falls half as fast', Math.abs(d0 - 2) < 1e-6 && Math.abs(d1 - 1.5) < 1e-6 && Math.abs(m1 / m0 - 0.875 / 0.75) < 1e-6 && f1 < f0 && Math.abs(f0 - f1 - 0.25) < 0.05, [d0, d1, m1 / m0, f0, f1]);
    // v0.8.19 船艙：船不佔囊，最多帶三艘
    p.bag = []; p.hold = []; p.holdSel = -1; g.addItem('孤帆', 2); g.addItem('方舟', 1);
    ok('v0.8.19: ships go into the hold, not the bag — two 孤帆 and a 方舟 are three entries there and the bag stays empty', p.hold.length === 3 && p.bag.length === 0 && g.bagUsed() === 0 && g.count('孤帆') === 2 && g.count('方舟') === 1, [p.hold.map(s => s.n), g.bagUsed()]);
    ok('v0.8.19: the hold takes three at most — a fourth is refused', !g.canAdd('孤帆', 1) && g.addItem('孤帆', 1) === 1 && p.hold.length === 3);
    g.holdSig = ''; g.buildHold(); const hrows = document.querySelectorAll('#hold .hrow');
    ok('v0.8.19: the hold panel (bottom right) lists each ship with its hp, skulls and repairs', !document.getElementById('hold').classList.contains('hidden') && hrows.length === 3 && /命 125\/125/.test(hrows[0].textContent) && /船頭空著/.test(hrows[0].textContent) && /修 0\/4/.test(hrows[0].textContent) && /修 0\/3/.test(hrows[2].textContent) && /船艙 3\/3/.test(document.getElementById('hold').textContent), document.getElementById('hold').textContent);
    hrows[2].dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); const clicked = p.holdSel;
    await press('KeyB', 20); const b1 = p.holdSel; await press('KeyB', 20); const b2 = p.holdSel;
    ok('v0.8.19: clicking a row selects that ship; B steps through them (and back to none)', clicked === 2 && b1 === -1 && b2 === 0, [clicked, b1, b2]);
    // 落水放船下水：人間撐四息，一動就重來，一回最多三艘
    p.bag = []; p.hold = []; g.addItem('孤帆', 1); g.addItem('方舟', 1); hold('孤帆'); p.swimShips = 0; p.deploy = null; g.pressPlace();
    ok('v0.8.3: swimming with a 孤帆 in hand, F starts setting it down — four breaths on normal', !!p.deploy && p.deploy.n === '孤帆' && Math.abs(p.deploy.t - 4) < 1e-6 && /撐住孤帆/.test(g.msgText), p.deploy);
    p.x += 1; g.tickDeploy(0.1); ok('v0.8.3: moving lets the hull drift off — start over', !p.deploy && /重新撐/.test(g.msgText)); p.x -= 1; p.rx = p.x;
    hold('孤帆'); g.pressPlace(); g.tickDeploy(4.01);
    ok('v0.8.3: after four breaths you are aboard a fresh 孤帆; the item is gone; one of three used', p.sailing && !p.swimming && p.ship && p.ship.kind === '孤帆' && p.ship.hp === 125 && g.count('孤帆') === 0 && p.swimShips === 1 && /上了船/.test(toasts()));
    p.sailing = false; p.ship = null; p.swimming = true; p.swimT = 30; p.swimShips = 3; hold('方舟'); g.pressPlace();
    ok('v0.8.3: three ships per fall — the fourth is refused', !p.deploy && /放過 3 艘/.test(g.msgText) && g.count('方舟') === 1, g.msgText);
    const dk = g.diff; g.diff = XIEYI.DIFF.easy; p.swimShips = 0; g.pressPlace(); const te = p.deploy && p.deploy.t; p.deploy = null; g.diff = XIEYI.DIFF.hard; g.pressPlace(); const th = p.deploy && p.deploy.t; p.deploy = null; g.diff = dk;
    ok('v0.8.3: easy three breaths, hard five', te === 3 && th === 5, [te, th]);
    // v0.8.17 放船、上船、在船上走、1234 開船；v0.8.18 孤帆二乘二、方舟三乘三、F 收船、沙洲漲潮過船（使用者定）：在本島外的海上圍一塊地方試
    {
      const keep = { x: p.x, y: p.y, cour: p.cour, bag: p.bag, sel: p.sel }, { x: X, y: Y } = openSea(g.spawn.x + 300, g.spawn.y + 300, 9);
      p.swimming = false; p.swimT = 0; p.deploy = null; p.sailing = false; p.ship = null; p.swimShips = 0; g.keys.clear(); p.moveT = 0;
      const clearShips = () => { for (const k of [...w.ships.keys()]) { const rr = w.ships.get(k); if (rr.cells.some(([x, y]) => Math.abs(x - X) <= 9 && Math.abs(y - Y) <= 9)) w.removeShip(k); } };
      const sea = (t) => { clearShips(); for (let dx = -7; dx <= 7; dx++) for (let dy = -8; dy <= 7; dy++) w.set(X + dx, Y + dy, dy <= -1 ? t : '草'); g.ents.list = g.ents.list.filter(e => U.cheb(e.x, e.y, X, Y) > 10); };
      p.x = p.rx = X; p.y = p.ry = Y; p.bag = []; keep.hold = p.hold; p.hold = []; g.addItem('孤帆', 1); g.addItem('方舟', 1); p.cour = g.levelAt(31);
      sea('淼'); const ships0 = w.ships.size; w.set(X - 1, Y - 3, '石'); face(0, -1); hold('孤帆'); g.pressPlace();
      ok('v0.8.17: one rock anywhere in the 3×3 in front — even off the hull — and the ship will not go down', w.ships.size === ships0 && g.count('孤帆') === 1 && /三乘三/.test(g.msgText), g.msgText);
      w.set(X - 1, Y - 3, '淼'); g.pressPlace(); const r1 = w.shipAt(X, Y - 1);
      ok('v0.8.21: deep water counts; a 孤帆 is one by two — facing north it runs north–south from the tile in front', !!r1 && r1.cells.length === 2 && w.shipAt(X, Y - 2) === r1 && !w.shipAt(X + 1, Y - 1) && !w.shipAt(X, Y - 3) && r1.dir === 'v' && g.count('孤帆') === 0, r1 && JSON.stringify(r1.cells));
      g.tryStep(0, -1);
      ok('v0.8.17: walking onto the parked ship boards it, standing on the tile you stepped on', p.sailing && p.x === X && p.y === Y - 1 && p.ship.x0 === X && p.ship.y0 === Y - 2 && !w.shipAt(X, Y - 1), [p.x - X, p.y - Y, p.ship && p.ship.x0 - X, p.ship && p.ship.y0 - Y]);
      const walked = g.tryStep(0, -1);
      ok('v0.8.17: on board W walks you along the deck like on land; the ship stays put', walked && p.y === Y - 2 && p.ship.y0 === Y - 2 && Math.abs(p.stepDur - 0.17 / g.ironSpeed()) < 1e-6, [p.y - Y, p.ship.y0 - Y, p.stepDur]);
      ok('v0.8.17: walking off the deck into the water is not allowed', !g.tryStep(0, -1) && !g.tryStep(-1, 0) && p.sailing && p.y === Y - 2 && p.x === X);
      const key = async (k) => { await until(() => p.moveT <= 0, 2000); await press(k, 50); await until(() => p.moveT <= 0, 2000); };
      w.set(X + 30, Y - 30, '淼'); const slowSea = g.ents.add('蜃', X + 30, Y - 30, { moveT: 1e9, atk: 1e9, fogT: 1e9 });   // v0.9.6：船快了，一下 50 毫秒的按鍵在慢的無頭瀏覽器裡會走兩格；四十八格內浮著蜃就是原本的速度，這幾項照一按一格測
      await key('Digit2');
      ok('v0.8.17: key 2 moves the whole ship (and you) north one tile', p.ship.y0 === Y - 3 && p.y === Y - 3 && p.ship.x0 === X, [p.ship.y0 - Y, p.y - Y]);
      await key('Digit4'); const east = p.ship.x0 - X; await key('Digit1'); const west = p.ship.x0 - X; await key('Digit3');
      ok('v0.8.17: 4 east, 1 west, 3 south (v0.8.21: 1 and 4 lay it east–west, 2 and 3 north–south, turning on the tile you stand on)', east === 1 && west === 0 && p.ship.y0 === Y - 2 && p.x === X && p.ship.dir === 'v', [east, west, p.ship.y0 - Y, p.ship.dir]);
      const sel0 = p.sel; await key('Digit3');
      ok('v0.8.17: the hull cannot run onto land — it stops at the shore', p.ship.y0 === Y - 2 && /靠岸/.test(g.msgText) && p.sel === sel0, [p.ship.y0 - Y, g.msgText]); g.ents.remove(slowSea);
      g.tryStep(0, 1); g.tryStep(0, 1); const r2 = w.shipAt(X, Y - 2);
      ok('v0.8.17: walking off onto land leaves the ship parked right where it was', !p.sailing && !p.ship && p.y === Y && !!r2 && w.shipAt(X, Y - 1) === r2 && /下了船/.test(g.msgText), [p.y - Y, g.msgText]);
      g.addItem('石', 3); g.addItem('木', 3); p.sel = 0; await press('Digit2', 40);
      ok('v0.8.17: on land the number keys no longer pick bag slots (nor move anything)', p.sel === 0 && !p.sailing && p.y === Y && w.shipAt(X, Y - 2) === r2);
      // v0.8.18 F 收船：岸上面向它按 F 收回（命、首骨跟著）；船上碰到岸按 F 連人帶船收回；茫茫海上收不回
      r2.hp = 77; r2.skulls = [['狼首骨', w.time + 5 * DAY]]; face(0, -1); g.pressPlace();
      ok('v0.8.19: F on a parked ship first asks 收船？', !hidden('takeask') && /收船/.test(document.querySelector('#takeask h2').textContent) && !!w.shipAt(X, Y - 1));
      takeYes();
      const stowed = p.hold.find(x => x.n === '孤帆');
      ok('v0.8.18: facing the parked ship, F takes it back (into the hold, v0.8.19) with its hp and skulls; the water is water again', !w.shipAt(X, Y - 1) && w.get(X, Y - 1) === w.base(X, Y - 1) && G.DB[w.get(X, Y - 1)].kind === 'water' && !!stowed && stowed.ship && stowed.ship.hp === 77 && stowed.ship.skulls.length === 1 && /收回/.test(g.msgText), [stowed && JSON.stringify(stowed.ship), g.msgText]);
      g.barSig = ''; g.buildBag(); g.holdSig = ''; g.buildHold();
      ok('v0.8.19: the hold shows the ship\'s own hp (77/125; v0.9.107 the 孤帆 has 125) and skulls; the bag cells carry no number keys', /命 77\/125/.test(document.getElementById('hold').textContent) && /骨 狼/.test(document.getElementById('hold').textContent) && !document.querySelector('#bagbar .slot .num'), document.getElementById('bagbar').textContent.slice(0, 80));
      hold('孤帆'); g.pressPlace(); const r4 = w.shipAt(X, Y - 1);
      ok('v0.8.18: F again puts the same ship back on the water — hp and skulls as they were', !!r4 && r4.hp === 77 && r4.skulls.length === 1 && g.count('孤帆') === 0, r4 && [r4.hp, r4.skulls.length]);
      g.tryStep(0, -1); p.moveT = 0; g.shipStep(0, -1); p.moveT = 0; g.shipStep(0, -1); p.moveT = 0; g.shipStep(0, -1); p.moveT = 0;
      g.pressPlace();
      ok('v0.8.18: out on open water F cannot stow the ship — it must touch the shore', p.sailing && !!p.ship && g.count('孤帆') === 0 && /茫茫海上/.test(g.msgText), g.msgText);
      g.shipStep(0, 1); p.moveT = 0; g.shipStep(0, 1); p.moveT = 0; g.shipStep(0, 1); p.moveT = 0;
      g.pressPlace(); takeYes();
      ok('v0.8.18: back against the shore, F aboard stows the ship and sets you on the nearest land (straight ahead, not a corner)', !p.sailing && !p.ship && g.count('孤帆') === 1 && p.x === X && p.y === Y && !w.shipAt(X, Y - 1), [p.x - X, p.y - Y, w.get(p.x, p.y)]);
      p.x = p.rx = X; p.y = p.ry = Y;
      // 方舟：面朝西，三乘三正好蓋滿面前的三乘三；甲板九格都走得到
      sea('湖'); for (let dx = 1; dx <= 3; dx++) for (let dy = -1; dy <= 1; dy++) w.set(X - dx, Y + dy, '湖');
      face(-1, 0); hold('方舟'); g.pressPlace(); const r3 = w.shipAt(X - 1, Y);
      ok('v0.8.21: lakes count too; a 方舟 is two by three — facing west it lies east–west, three long', !!r3 && r3.cells.length === 6 && w.shipAt(X - 3, Y + 1) === r3 && w.shipAt(X - 1, Y) === r3 && !w.shipAt(X - 1, Y - 1) && !w.shipAt(X - 4, Y) && r3.dir === 'h', r3 && JSON.stringify(r3.cells));
      g.pressGather(); await sleep(250);
      const diag = g.tryStep(-1, 1), back = g.tryStep(-1, 0);
      ok('v0.8.17: E boards it too; aboard a 方舟 you can walk anywhere on its deck', p.sailing && diag && back && p.x === X - 3 && p.y === Y + 1 && p.ship.x0 === X - 3 && p.ship.y0 === Y, [p.x - X, p.y - Y]);
      g.save(); const sv2 = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
      ok('v0.8.17: the hull position is saved', sv2.player.ship.x0 === X - 3 && sv2.player.ship.y0 === Y && sv2.player.ship.dir === 'h');
      const ps = p.ship; p.ship = { kind: '方舟', hp: 300, skulls: [], repairs: 0 };
      ok('v0.8.18: an old save aboard a 方舟 (no hull position) stands you on its left-middle tile (v0.8.21: of a 2×3)', g.shipCells().length === 6 && p.ship.x0 === p.x && p.ship.y0 === p.y - 1 && g.onDeck(p.x + 1, p.y + 1) && !g.onDeck(p.x + 2, p.y));
      p.ship = ps; const j0 = [p.ship.x0, p.ship.y0]; g.jumpTo(p.x, p.y - 2);
      ok('v0.8.17: sent back out of a boss ground, the ship comes along with you', p.ship.x0 === j0[0] && p.ship.y0 === j0[1] - 2 && g.onDeck(p.x, p.y));
      // v0.8.19 共邊、船艙滿、修船、深水、7/8/9
      p.sailing = false; p.ship = null; p.hold = []; p.holdSel = -1; sea('淼'); p.x = p.rx = X; p.y = p.ry = Y; g.addItem('孤帆', 1); face(0, -1); hold('孤帆'); g.pressPlace();
      const r6 = w.shipAt(X, Y - 1); p.x = p.rx = X - 1; p.y = p.ry = Y;
      ok('v0.8.19: you cannot step onto a ship across a corner', !g.tryStep(1, -1) && !p.sailing && /斜著/.test(g.msgText), g.msgText);
      p.x = p.rx = X + 1; face(-1, -1); g.pressGather(); await sleep(50);
      ok('v0.8.19: nor board it with E while facing it across a corner', !p.sailing && !!w.shipAt(X, Y - 1));
      p.x = p.rx = X; face(0, -1); g.pressGather(); await sleep(250); p.moveT = 0; g.shipStep(0, -1); p.moveT = 0; g.shipStep(0, -1); p.moveT = 0;
      w.set(X + 1, Y - 2, '草'); g.pressPlace();
      ok('v0.8.19: land only at a corner of the hull is not a shore — F aboard cannot stow', p.sailing && g.landBeside(g.shipCells()).length === 0 && /茫茫海上/.test(g.msgText), [g.shipCells().join(';'), g.msgText]);
      w.set(X + 1, Y - 2, '淼');
      p.moveT = 0; g.shipStep(0, 1); p.moveT = 0; g.shipStep(0, 1); p.moveT = 0;
      ok('v0.8.19: aboard and touching the shore by an edge — you cannot walk off across a corner', !g.tryStep(-1, 1) && p.sailing, [p.x - X, p.y - Y]);
      g.addItem('方舟', 1); g.addItem('孤帆', 1); g.addItem('孤帆', 1); g.pressPlace();
      ok('v0.8.19: with three ships already in the hold, F aboard says the hold is full and keeps sailing', p.sailing && /船艙滿了/.test(g.msgText) && hidden('takeask'), g.msgText);
      p.hold = [];
      // 修船：孤帆四次、方舟三次
      const fx0 = g.diff; g.diff = XIEYI.DIFF.normal; p.ship.hp = 30; p.ship.repairs = 0; trim([]); g.addItem('木板', 30); g.addItem('鐵', 20); g.addItem('鎢鋼', 3);
      document.getElementById('craft').classList.remove('hidden'); g.buildCraft(); const fixRow = document.querySelector('#craft-list .recipe.shipfix');
      ok('v0.8.19: aboard, the craft panel (C) starts with a row to mend this ship', !!fixRow && /修孤帆/.test(fixRow.textContent) && /木板/.test(fixRow.textContent), fixRow && fixRow.textContent);
      fixRow.querySelector('button').click(); document.getElementById('craft').classList.add('hidden');
      ok('v0.8.19: the first mend of a 孤帆 takes two planks and brings it to 90% (v0.9.107: 112.5/125)', p.ship.hp === 112.5 && p.ship.repairs === 1 && g.count('木板') === 28, [p.ship.hp, p.ship.repairs, g.count('木板')]);
      g.repairShip(p.ship); ok('v0.8.19: above 90% there is nothing to mend', p.ship.repairs === 1 && /用不著修/.test(g.msgText));
      const mats = []; for (let k = 2; k <= 4; k++) { p.ship.hp = 20; const b0 = g.count('木板'), i0 = g.count('鐵'), t0 = g.count('鎢鋼'); g.repairShip(p.ship); mats.push([b0 - g.count('木板'), i0 - g.count('鐵'), t0 - g.count('鎢鋼')].join('/')); }
      p.ship.hp = 20; g.repairShip(p.ship);
      ok('v0.8.19: mends two to four take 4 planks + 1 iron, 5 + 3, 7 + 5 + 1 tungsten; a fifth is refused', mats.join(' ') === '4/1/0 5/3/0 7/5/1' && p.ship.hp === 20 && /修不了了/.test(g.msgText), [mats, g.msgText]);
      g.addItem('木板', 30); g.addItem('鐵', 20); g.addItem('鎢鋼', 2);
      g.diff = XIEYI.DIFF.hard; const arc = { kind: '方舟', hp: 50, skulls: [], repairs: 0 }; g.repairShip(arc); const a1 = [arc.hp, arc.repairs];
      g.diff = XIEYI.DIFF.normal; arc.hp = 50; g.repairShip(arc); const a2 = [arc.hp, arc.repairs]; arc.hp = 50; g.repairShip(arc); arc.hp = 50; g.repairShip(arc);
      ok('v0.8.19: a 方舟 mends to 70% on hard (294) and 85% on normal (357), three times at most', a1[0] === 294 && a1[1] === 1 && a2[0] === 357 && a2[1] === 2 && arc.repairs === 3 && arc.hp === 50 && /修不了了/.test(g.msgText), [a1, a2, arc.repairs]);
      g.diff = fx0;
      // v0.8.20 深水上、船頭有獸首骨鎮著時快一點八倍；沒有首骨、或在還沒斃的大魔王地界裡就不快
      p.ship.skulls = []; p.moveT = 0; g.shipStep(0, -1); const plain = p.stepDur; p.moveT = 0;
      p.ship.skulls = [['狼首骨', w.time + DAY]]; const sm = g.ents.add('蜃', p.x + 12, p.y - 12, { moveT: 99, atk: 99, fogT: 999 }); g.shipStep(0, -1); const fast = p.stepDur; p.moveT = 0; g.ents.remove(sm);
      const sn = g.ents.add('蜃', p.x + 6, p.y - 5, { moveT: 99, atk: 99, fogT: 999 }); g.shipStep(0, 1); const near7 = p.stepDur; p.moveT = 0; g.ents.remove(sn);
      ok('v0.8.21: …but with a 蜃 within seven tiles it is not', Math.abs(near7 - 0.14 / g.ironSpeed()) < 1e-6, near7); g.shipStep(0, -1); p.moveT = 0;
      const ib = g.inBossLand; g.inBossLand = () => true; g.shipStep(0, 1); const inBoss = p.stepDur; p.moveT = 0; g.inBossLand = ib;
      const pb5 = p.bosses; p.bosses = {}; const z5 = g.bossZone('修蛇'), bossIn = g.inBossLand(z5.x, z5.y), bossOut = g.inBossLand(z5.x + 120 + 5, z5.y); p.bosses = { '修蛇': 1 }; const slain = g.inBossLand(z5.x, z5.y); p.bosses = pb5;
      ok('v0.8.20: on deep water a skull on the bow makes the ship 1.8× as fast (v0.8.21: a 蜃 twelve away does not matter); with no skull, or inside the ground of a boss not yet slain, it is not (v0.9.6: no 蜃 about, all 2.5× as fast; a 蜃 twelve away brings it back to what it was)', Math.abs(fast - 0.14 / 1.8 / g.ironSpeed()) < 1e-6 && Math.abs(plain - 0.14 / 2.5 / g.ironSpeed()) < 1e-6 && Math.abs(inBoss - 0.14 / g.ironSpeed()) < 1e-6 && bossIn && !bossOut && !slain, [plain, fast, inBoss, bossIn, bossOut, slain]);
      // v0.9.6 使用者定：船快 2.5 倍；海上浮著蜃（四十八格內）就退回原本的速度
      { p.ship.skulls = [['狼首骨', w.time + DAY]]; const step = (dy) => { p.moveT = 0; g.shipStep(0, dy); const d = p.stepDur; p.moveT = 0; return d; };
        const both = step(-1), far = g.ents.add('蜃', p.x + 40, p.y, { moveT: 99, atk: 99, fogT: 999 }), at40 = step(1); g.ents.remove(far);
        const gone = g.ents.add('蜃', p.x + 49, p.y, { moveT: 99, atk: 99, fogT: 999 }), at49 = step(-1); g.ents.remove(gone); p.ship.skulls = [];
        ok('v0.9.6: with a skull on deep water and no 蜃 about, the ship is 2.5 × 1.8 as fast as it used to be', Math.abs(both - 0.14 / 1.8 / 2.5 / g.ironSpeed()) < 1e-6, both);
        ok('v0.9.6: a 蜃 surfaced forty tiles off takes the 2.5× away (the 1.8× stays — it is beyond seven); one at forty-nine (already gone off) does not', Math.abs(at40 - 0.14 / 1.8 / g.ironSpeed()) < 1e-6 && Math.abs(at49 - 0.14 / 1.8 / 2.5 / g.ironSpeed()) < 1e-6, [at40, at49]); }
        { const x0 = -700, y0 = 700, t0 = w.time; for (let k = 0; k <= 10; k++) w.tick(0.1, x0 + 6 * k, y0); w.time = t0;   // 一息走六十格（船快了）：每六格記一次
          const holes = []; for (let x = x0; x <= x0 + 60; x++) if (!w.isSeen(x, y0 + 7) || !w.isSeen(x, y0 - 7)) holes.push(x);
          ok('v0.9.6: sailing fast, the explored strip stays whole — marked every six tiles, not only every half breath', holes.length === 0, holes.slice(0, 8)); }
      p.ship.skulls = [];
      // 7、8、9：各拿一件神兵
      const tk = p.tools; p.tools = [{ n: '石刀', c: 1, dur: 30 }]; p.tool = 0; g.addItem('九閽鳴雷', 1); g.addItem('燭龍焚溟', 1);
      await press('Digit7', 20); const k7 = g.activeTool() && g.activeTool().n; await press('Digit8', 20); const k8 = g.activeTool() && g.activeTool().n; await press('Digit9', 20); const m9 = g.msgText;
      g.addItem('青冥落羽', 1); await press('Digit9', 20); const k9 = g.activeTool() && g.activeTool().n;
      ok('v0.8.19: 7 takes out 九閽鳴雷, 8 燭龍焚溟; v0.8.25: 9 takes out 青冥落羽 (and says so when you have none)', k7 === '九閽鳴雷' && k8 === '燭龍焚溟' && /沒有「青冥落羽」/.test(m9) && k9 === '青冥落羽', [k7, k8, m9, k9]);
      p.tools = tk; p.tool = -1; g.removeItem('九閽鳴雷', 9); g.removeItem('燭龍焚溟', 9); g.removeItem('青冥落羽', 9);
      // 走位：打完一下，退開或橫挪
      const rnd0 = Math.random; Math.random = () => 0.1;
      const sh = g.ents.add('蜃', p.x, p.y - 4, { moveT: 0, atk: 1, fogT: 999 }); const shipC = g.shipCells(); sh.y = sh.ry = Math.min(...shipC.map(c => c[1])) - 1; sh.x = sh.rx = shipC[0][0];
      const s0 = [sh.x, sh.y]; g.ents.update(0.01, g); const s1 = [sh.x, sh.y];
      Math.random = rnd0; g.ents.remove(sh);
      ok('v0.8.19: a 蜃 beside the ship, waiting for its next ram, steps back or sideways instead of sitting still', (s1[0] !== s0[0] || s1[1] !== s0[1]) && !shipC.some(([x, y]) => x === s1[0] && y === s1[1]), [s0, s1]);
      p.sailing = false; p.ship = null; p.hold = [];
      // 漲潮淹了的沙洲：過得了船、放不得
      { const bx = X - 3, by = Y - 3; w.set(bx, by, '灘'); const t0 = w.time; setDay(0.83);
        ok('v0.8.19: a flooded sandbar lets a ship pass but not be set down', g.shipWater(bx, by) && !g.launchWater(bx, by)); w.time = t0; w.set(bx, by, '淼'); }
      // 落水撐船：你這格當船尾，船頭朝面前
      p.sailing = false; p.ship = null; sea('水'); p.x = p.rx = X; p.y = p.ry = Y - 1; p.swimming = true; p.swimT = 50; p.swimShips = 0; p.deploy = null;
      g.addItem('孤帆', 1); face(0, -1); hold('孤帆'); g.pressPlace(); g.tickDeploy(5);
      ok('v0.8.21: a ship set down while swimming lies either way at random, over your tile, all of it on water', p.sailing && g.onDeck(p.x, p.y) && g.shipCells().length === 2 && g.shipCells().every(([x, y]) => G.DB[w.raw(x, y)].kind === 'water') && p.y === Y - 1, p.ship && [p.ship.x0 - X, p.ship.y0 - Y, p.ship.dir]);
      p.sailing = false; p.ship = null; p.swimming = false; p.swimT = 0; p.swimShips = 0; clearShips();
      for (let dx = -7; dx <= 7; dx++) for (let dy = -8; dy <= 7; dy++) w.set(X + dx, Y + dy, w.base(X + dx, Y + dy));
      // 沙洲：漲潮時船過得去；退潮時壓在沙洲上的船瞬移到最近的水
      let bar = null;
      for (let y = -150; y <= 150 && !bar; y++) for (let x = -150; x <= 150 && !bar; x++) {
        if (w.raw(x, y) !== '灘' || w.base(x, y) !== '灘') continue;
        const cells = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]];
        if (cells.every(([cx, cy]) => (w.raw(cx, cy) === '灘' || G.DB[w.raw(cx, cy)].kind === 'water') && !w.placeAt(cx, cy) && !w.shipCells.has(cx + ',' + cy))) bar = [x, y];
      }
      if (bar) {
        const [bx, by] = bar, t0 = w.time; setDay(0.83);
        ok('v0.8.18: at high tide a flooded sandbar takes a ship; at low tide it does not', g.shipWater(bx, by) && (setDay(0.5), !g.shipWater(bx, by)), bar);
        setDay(0.83); const rec = Object.assign(World.newShip('孤帆'), { hp: 66 }); w.addShip(bx, by, rec);
        setDay(0.5); g.tideShips(); const moved = [...w.ships.values()].find(x => x === rec);
        ok('v0.8.18: the tide goes out under a parked ship — it jumps to the nearest water and the sandbar is sand again', !!moved && moved.cells.every(([x, y]) => g.shipWater(x, y) || w.shipAt(x, y) === moved) && moved.cells.every(([x, y]) => w.base(x, y) !== '灘' || w.raw(x, y) === '水') && w.raw(bx, by) === '灘' && moved.hp === 66, moved && JSON.stringify(moved.cells));
        w.removeShip(w.shipCells.get(moved.cells[0][0] + ',' + moved.cells[0][1]));
        setDay(0.83); p.sailing = true; p.swimming = false; p.ship = Object.assign(World.newShip('孤帆'), { x0: bx, y0: by, dir: 'v' }); p.x = p.rx = bx; p.y = p.ry = by + 1;
        setDay(0.5); g.tideShips();
        ok('v0.8.18: …and if you are aboard, the ship carries you along to the water', p.sailing && g.shipCells().every(([x, y]) => g.shipWater(x, y)) && g.onDeck(p.x, p.y) && (p.ship.x0 !== bx || p.ship.y0 !== by), [p.ship.x0 - bx, p.ship.y0 - by]);
        p.sailing = false; p.ship = null; w.time = t0;
      } else ok('v0.8.18: sandbar tide test (no sandbar found to test)', true);
      { // v0.8.19 遠處指路：離龍淵兩百五十格內說一聲方位，大地圖畫一圈
        const z = G.zones(g.seed).find(q => q.id === '青龍'); p.nestHints = {}; p.zones = Object.assign({}, p.zones); delete p.zones['青龍'];
        p.x = p.rx = z.x - 150; p.y = p.ry = z.y; document.getElementById('toasts').innerHTML = ''; g.nestHints();
        ok('v0.8.19: about 240 tiles out (v0.9.5: 160 on the smaller paper), a note says which way the 青龍\'s nest (龍淵) lies; once only', p.nestHints['青龍'] === 1 && /龍淵在東/.test(toasts()) && /青龍的巢穴/.test(toasts()), toasts().slice(0, 80));
        document.getElementById('toasts').innerHTML = ''; g.nestHints(); ok('v0.8.19: …and it is not said again', !/龍淵/.test(toasts()));
        g.renderer.drawBigMap(g, document.getElementById('bigmap')); const mv = g.renderer.mapView;
        ok('v0.8.19: the big map widens to show the heard-of nest', mv.ox <= z.x - z.r && mv.ox + mv.N >= z.x + z.r, mv);
      }
      { // v0.8.19 封豨打完一下會退開或橫挪
        const hx = X + 40, hy = Y + 40; for (let dx = -6; dx <= 6; dx++) for (let dy = -6; dy <= 6; dy++) w.set(hx + dx, hy + dy, '草');
        p.x = p.rx = hx; p.y = p.ry = hy; const rnd0 = Math.random; Math.random = () => 0.1;
        const hg = g.ents.add('豨', hx + 1, hy - 1, { hp: 2000, max: 2000, atk: 1, moveT: 0, state: 'chase', chargeCD: 99, quakeCD: 99, eatCD: 99, callCD: 99 });
        const h0 = [hg.x, hg.y]; g.ents.hogAct(hg, g, p, false, false); const h1 = [hg.x, hg.y]; Math.random = rnd0; g.ents.remove(hg);
        ok('v0.8.19: 封豨 right beside you, waiting for its next blow, backs off or slides sideways', (h1[0] !== h0[0] || h1[1] !== h0[1]) && g.ents.rectDist({ type: '豨', x: h1[0], y: h1[1] }, p.x, p.y) >= 1, [h0, h1]);
        for (let dx = -6; dx <= 6; dx++) for (let dy = -6; dy <= 6; dy++) w.set(hx + dx, hy + dy, w.base(hx + dx, hy + dy));
      }
      p.x = p.rx = keep.x; p.y = p.ry = keep.y; p.cour = keep.cour; p.bag = keep.bag; p.sel = keep.sel; p.hold = keep.hold || []; p.holdSel = -1; g.keys.clear(); g.barSig = ''; g.buildBag();
    }
    // 舊存檔：疊著的船拆成一艘一欄，散的油脂裝進麻布包
    g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
    const old = JSON.parse(JSON.stringify(sv)); old.player.bag = [{ n: '孤帆', c: 3 }, { n: '油脂', c: 10 }, { n: '木', c: 5 }]; delete old.player.hold; old.player.swimming = false; old.player.sailing = false;
    g.load(old);
    ok('v0.8.3: an old save — a stack of three 孤帆 becomes three ships (in the hold, v0.8.19), ten loose fat go into two 麻布包 (8 + 2)', p.hold.filter(s => s.n === '孤帆').length === 3 && !p.bag.some(s => s.n === '孤帆') && p.bag.filter(s => s.n === '麻布包').map(s => s.oil).sort((a, b) => b - a).join(',') === '8,2' && g.count('油脂') === 10 && !p.bag.some(s => s.n === '油脂'), p.bag.map(s => s.n + s.c + (s.oil !== undefined ? 'o' + s.oil : '')));
    { // v0.8.18–v0.8.20 的舊存檔：停著的方舟是三乘三，讀進來照二乘三（v0.8.21 改回來）縮在原本的地方
      const { x: X, y: Y } = openSea(g.spawn.x + 320, g.spawn.y + 320, 7); g.save(); const sv3 = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
      const o3 = JSON.parse(JSON.stringify(sv3)); o3.world.ships = o3.world.ships || {};
      o3.world.ships[X + ',' + (Y - 1)] = { kind: '方舟', hp: 300, skulls: [], repairs: 1, dir: 'v', cells: [[X, Y - 1], [X + 1, Y - 1], [X + 2, Y - 1], [X, Y], [X + 1, Y], [X + 2, Y], [X, Y + 1], [X + 1, Y + 1], [X + 2, Y + 1]] };
      window.World.loosen(o3.world); o3.world.diff = o3.world.diff || {}; for (const [x, y] of o3.world.ships[X + ',' + (Y - 1)].cells) o3.world.diff[x + ',' + y] = '舟';
      for (let dx = -6; dx <= 6; dx++) for (let dy = -6; dy <= 6; dy++) if (!o3.world.diff[(X + dx) + ',' + (Y + dy)]) o3.world.diff[(X + dx) + ',' + (Y + dy)] = '淼';
      const deep = Object.keys(o3.world.diff).length; g.load(o3);
      const r5 = [...w.ships.values()].find(r => r.kind === '方舟' && r.hp === 300 && r.repairs === 1);
      ok('v0.8.21: an older save\'s parked 3×3 方舟 is re-parked as 2×3 inside where it was, hp and repairs kept, with a notice', !!r5 && r5.cells.length === 6 && r5.cells.every(([x, y]) => x >= X && x <= X + 2 && y >= Y - 1 && y <= Y + 1) && /船改了大小/.test(toasts()), [deep, r5 && JSON.stringify(r5.cells)]);
      if (r5) w.removeShip(w.shipCells.get(r5.cells[0][0] + ',' + r5.cells[0][1]));
    }
    { // v0.8.21 船（使用者定）：照開的方向轉身、斜著開隨機定向、船的介面、首骨拿下放回、方圓三十格最多四艘、人在水裡收不了船、測試格的船不掉命、首骨把蜃嚇到八格外
      const X = g.spawn.x + 340, Y = g.spawn.y + 340, dk0 = g.diff, az0 = p.azure; g.diff = XIEYI.DIFF.normal; p.azure = false;   // 青龍的水性會讓船自己回命，這一段要看船命，先拿掉
      for (const k of [...w.ships.keys()]) { const rr = w.ships.get(k); if (rr.cells.some(([x, y]) => Math.abs(x - X) <= 45 && Math.abs(y - Y) <= 45)) w.removeShip(k); }
      for (let dx = -14; dx <= 14; dx++) for (let dy = -14; dy <= 14; dy++) w.set(X + dx, Y + dy, '淼');
      g.ents.list = g.ents.list.filter(e => U.cheb(e.x, e.y, X, Y) > 16); g.keys.clear();
      p.swimming = false; p.sailing = true; p.ship = Object.assign(World.newShip('方舟'), { dir: 'v', x0: X, y0: Y }); p.x = p.rx = X + 1; p.y = p.ry = Y + 2; g.ents.px = p.x; g.ents.py = p.y; p.moveT = 0;
      g.shipStep(1, 0); p.moveT = 0; const xs = g.shipCells().map(c => c[0]);
      ok('v0.8.21: key 4 on a north–south 方舟 turns it east–west around the tile you stand on, then moves one east', p.ship.dir === 'h' && g.shipCells().length === 6 && g.onDeck(p.x, p.y) && p.x === X + 2 && p.y === Y + 2 && Math.max(...xs) - Math.min(...xs) === 2, [p.ship.dir, p.ship.x0 - X, p.ship.y0 - Y, p.x - X, p.y - Y]);
      { const rnd0 = Math.random; g.keys.add('Digit3'); g.keys.add('Digit4'); Math.random = () => 0.9; p.moveT = 0; g.handleMove(0.016); const d1 = p.ship.dir;
        Math.random = () => 0.1; p.moveT = 0; g.handleMove(0.016); const d2 = p.ship.dir;
        g.keys.delete('Digit3'); p.moveT = 0; g.handleMove(0.016); const d3 = p.ship.dir, cleared = !g.shipDiag; g.keys.clear(); Math.random = rnd0; p.moveT = 0;
        ok('v0.8.21: two keys at once sail diagonally; which way the hull lies is drawn at random and kept until a key is let go', d1 === 'v' && d2 === 'v' && d3 === 'h' && cleared, [d1, d2, d3, cleared]); }
      // 船的介面
      p.ship.skulls = [['虎首骨', w.time + 2.5 * DAY]]; p.ship.hp = 200; p.ship.repairs = 0; g.removeItem('虎首骨', 99);
      await press('KeyC', 20); const sui = document.getElementById('shipui');
      ok('v0.8.21: on board, C opens the ship panel — hp, the next mend (materials, how far it mends), the skulls on the bow', !hidden('shipui') && /命 200／420/.test(sui.textContent) && /第 1 次修/.test(sui.textContent) && /木板/.test(sui.textContent) && /虎首骨/.test(sui.textContent) && /還鎮 3 日/.test(sui.textContent), sui.textContent.slice(0, 200));
      { const b = sui.querySelector('button[data-act="off"]'); if (b) b.click(); }
      const sk = p.bag.find(x => x.n === '虎首骨' && x.dur !== undefined);
      ok('v0.8.21: a skull taken down goes into the bag with the days it had left (2.5), shown as 鎮3日', p.ship.skulls.length === 0 && !!sk && Math.abs(sk.dur - 2.5) < 1e-3 && g.durText(sk) === '鎮3日', sk && [sk.dur, g.durText(sk)]);
      { const b = [...sui.querySelectorAll('button[data-act="on"]')].find(x => /虎首骨/.test(x.textContent)); if (b) b.click(); }
      ok('v0.8.21: …put back, it wards for what it had left, not a fresh three days', p.ship.skulls.length === 1 && Math.abs((p.ship.skulls[0][1] - w.time) / DAY - 2.5) < 1e-3 && !p.bag.some(x => x.n === '虎首骨'), p.ship.skulls);
      await press('KeyC', 20); const cyc1 = hidden('shipui') && !hidden('craft'); await press('KeyC', 20); const cyc2 = hidden('shipui') && hidden('craft');
      ok('v0.8.23: on board C goes round — the ship panel, then the craft panel, then back to the game', cyc1 && cyc2, [cyc1, cyc2]);
      // 首骨把蜃嚇到八格外
      { const m = g.ents.add('蜃', p.x + 4, p.y, { moveT: 0, atk: 0, fogT: 999 }); for (let i = 0; i < 6; i++) { m.moveT = 0; g.ents.update(0.6, g); }
        const dm = Math.min(...g.shipCells().map(([x, y]) => U.cheb(m.x, m.y, x, y)));
        ok('v0.8.21: a skull on the bow keeps a 蜃 out past eight tiles — it backs away', dm > 6 && p.ship.hp === 200, [dm, p.ship.hp]); g.ents.remove(m); }
      p.ship.skulls = [];
      // 測試格：船不掉命
      { const t0 = g.test, m = g.ents.add('蜃', p.x + 9, p.y + 9, { moveT: 99, atk: 99, fogT: 999 }); g.test = true; const h0 = p.ship.hp; g.ramShip(m); const h1 = p.ship.hp; g.test = t0; g.ramShip(m); const h2 = p.ship.hp; g.ents.remove(m);
        ok('v0.8.21 測試格: a ship there takes no damage (outside it still does)', h1 === h0 && h2 < h0, [h0, h1, h2]); }
      // 方圓三十格最多停四艘：再放一艘先問，最早下水的那艘消失
      p.sailing = false; p.ship = null; p.x = p.rx = X; p.y = p.ry = Y; for (let dx = -2; dx <= 2; dx++) for (let dy = 0; dy <= 2; dy++) w.set(X + dx, Y + dy, '草');
      for (let i = 0; i < 4; i++) w.addShip(X - 10 + i * 4, Y - 10, Object.assign(World.newShip('孤帆'), { dir: 'v', t: 100 + i }));
      const oldest = w.shipAt(X - 10, Y - 10); p.hold = []; g.addItem('孤帆', 1); p.holdSel = 0; face(0, -1); g.pressPlace();
      ok('v0.8.21: with four ships parked within thirty tiles, F first warns that the earliest launched one will vanish', !hidden('takeask') && /最早下水的那艘孤帆/.test(document.getElementById('takeask').textContent) && w.shipAt(X - 10, Y - 10) === oldest, document.getElementById('takeask').textContent.slice(0, 160));
      takeYes(); const near30 = [...w.ships.values()].filter(r => { const c = w.shipCenter(r); return Math.hypot(c.x - X, c.y - Y) <= 30; }).length;
      ok('v0.8.21: …yes: the new one goes down and the earliest one is gone, four in all', !w.shipAt(X - 10, Y - 10) && !!w.shipAt(X, Y - 1) && near30 === 4, near30);
      p.swimming = true; p.x = p.rx = X + 1; p.y = p.ry = Y - 1; g.stowShip(w.shipAt(X, Y - 1));
      ok('v0.8.21: in the water you cannot stow a ship', /人在水裡，收不了船/.test(g.msgText) && !!w.shipAt(X, Y - 1), g.msgText); p.swimming = false;
      for (const k of [...w.ships.keys()]) { const rr = w.ships.get(k); if (rr.cells.some(([x, y]) => Math.abs(x - X) <= 45 && Math.abs(y - Y) <= 45)) w.removeShip(k); }
      for (let dx = -14; dx <= 14; dx++) for (let dy = -14; dy <= 14; dy++) w.set(X + dx, Y + dy, w.base(X + dx, Y + dy));
      g.diff = dk0; p.azure = az0;
    }
    { // v0.8.21 傳送（使用者定）：第一次登上地界立樹；符紙一、力十、飽八；水上要選船；還沒斃的大魔王的地界傳不進去
      const gk = p.gates, pb = p.bosses, hold0 = p.hold, pos0 = { x: p.x, y: p.y }; p.gates = {}; p.bosses = {}; p.hold = []; p.fight = null; p.trial = null; p.sailing = false; p.ship = null; p.swimming = false;
      const zx = G.zones(g.seed).find(z => z.id === '玄武'), zl = G.zones(g.seed).find(z => z.id === '青龍'), zh = G.zones(g.seed).find(z => z.id === '封豨');
      const gx = g.zoneGate(zx), gw = g.zoneGate(zl), gh = g.zoneGate(zh);
      ok('v0.8.21: first time on 玄洲 a 建木 stands near the island heart; 龍淵 gets a point on the water (no tree); 桑林 a 若木', !!gx && gx.name === '建木' && w.get(gx.x, gx.y) === '建' && Math.hypot(gx.x - zx.x, gx.y - zx.y) >= 4 && !!gw && gw.water && !!gh && gh.name === '若木' && w.get(gh.x, gh.y) === '若', [gx, gw, gh]);
      trim([]); g.addItem('竹', 2); g.addItem('麻布', 1); g.addItem('煤', 1); g.addItem('花', 1); p.sta = 100; g.craft('talisman');
      ok('v0.8.21: 符紙 — 竹二、麻布一、煤一、花一 make two', g.count('符紙') === 2, g.count('符紙'));
      p.x = p.rx = g.spawn.x; p.y = p.ry = g.spawn.y; p.sta = 100; p.food = 100;
      g.openTele('home'); const tl = document.getElementById('tele-list').textContent, shut = [...document.querySelectorAll('#tele-list button')].find(b => /桑林/.test(b.textContent));
      ok('v0.8.21: the list shows the places been to; 桑林 is shut while 封豨 lives', /玄洲的建木/.test(tl) && /龍淵（海上，要撐船/.test(tl) && !!shut && shut.disabled && /還沒斃封豨/.test(shut.textContent), tl.slice(0, 160));
      [...document.querySelectorAll('#tele-list button')].find(b => /玄洲的建木/.test(b.textContent)).click();
      ok('v0.8.21: writing 玄洲 takes you next to its 建木 for one 符紙, 10 力 and 8 飽', U.cheb(p.x, p.y, gx.x, gx.y) <= 1 && g.count('符紙') === 1 && p.sta === 90 && p.food === 92 && hidden('tele'), [p.x - gx.x, p.y - gx.y, g.count('符紙'), p.sta, p.food]);
      document.getElementById('toasts').innerHTML = ''; g.openTele(g.gateKeyAt(gx.x, gx.y)); [...document.querySelectorAll('#tele-list button')].find(b => /龍淵/.test(b.textContent)).click();
      ok('v0.8.21: a water place with no ship in the hold — told to bring one, no 符紙 spent (v0.8.28: a banner, 沒帶船)', /沒帶船，傳不到海上/.test(toasts()) && g.count('符紙') === 1 && !p.sailing, toasts().slice(0, 80));
      g.addItem('孤帆', 1); g.openTele(g.gateKeyAt(gx.x, gx.y)); [...document.querySelectorAll('#tele-list button')].find(b => /龍淵/.test(b.textContent)).click();
      const tt = document.getElementById('talk-text').textContent; g.talkPick(0);
      ok('v0.8.21: …with a ship: choose it, and you arrive aboard in the middle of 龍淵', /撐一艘船/.test(tt) && p.sailing && !!p.ship && p.ship.kind === '孤帆' && Math.hypot(p.x - zl.x, p.y - zl.y) < 10 && g.count('符紙') === 0 && g.count('孤帆') === 0, [p.x - zl.x, p.y - zl.y]);
      ok('v0.8.21: on board you cannot write a place', g.gateBlock() === '在船上傳不了，先上岸。', g.gateBlock());
      g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))); ok('v0.8.21: the places are saved', sv.player.gates && sv.player.gates['z:玄武'] && sv.player.gates['z:青龍'].water);
      p.sailing = false; p.ship = null; p.bosses = pb; p.hold = hold0; p.gates = gk || {}; w.set(gx.x, gx.y, w.base(gx.x, gx.y)); w.set(gh.x, gh.y, w.base(gh.x, gh.y)); p.x = p.rx = pos0.x; p.y = p.ry = pos0.y; g.ents.px = p.x; g.ents.py = p.y; trim([]);
    }
    // 魔物誌：十二張，分四組，沒遇過的蓋著
    p.codex = { '蜃': 1 }; if (p.creatures.indexOf('青龍') < 0) p.creatures.push('青龍'); g.journalTab = 'codex'; g.toggleJournal();
    const cards = document.querySelectorAll('#journal-body .codex-card'), locked = document.querySelectorAll('#journal-body .codex-card.locked'), heads = [...document.querySelectorAll('#journal-body h3')].map(h => h.textContent).join('');
    ok('v0.8.3: the 魔物誌 has all twelve large monsters in four groups; the ones not met yet are covered with a hint', cards.length === 12 && locked.length === 10 && heads === '小魔王神獸大魔王終極' && /魔物誌（2／12）/.test(document.getElementById('journal-tabs').textContent) && /東極那片大水裡/.test(document.getElementById('journal-body').textContent));
    const cr = [...cards].map(c => c.getBoundingClientRect()), panel = document.querySelector('#journal .panel').getBoundingClientRect();
    ok('v0.8.3: the cards sit in neat columns inside the panel (no card spills over)', cr.every(r => r.left >= panel.left && r.right <= panel.right + 1) && new Set(cr.map(r => Math.round(r.width))).size === 1, cr.slice(0, 3).map(r => Math.round(r.width)));
    document.querySelector('#journal-tabs button[data-tab="see"]').click();
    ok('v0.8.3: the 見聞 tab still lists places, creatures and days', /地方/.test(document.getElementById('journal-body').textContent) && /日子/.test(document.getElementById('journal-body').textContent));
    g.toggleJournal(); g.journalTab = 'see';
    g.load(sv); p.bag = bag0; p.azure = az0; p.swimming = false; p.swimT = 0; p.sailing = false; p.ship = null; p.x = p.rx = p0.x; p.y = p.ry = p0.y; E.px = p.x; E.py = p.y; g.barSig = ''; }
  // ============ v0.8.2：落水的倒數框、木板多撐八息、青龍的水性；魔物誌 ============
  { const E = g.ents, p0 = { x: p.x, y: p.y }, az = g.azure, az0 = p.azure, db = document.getElementById('debuffs');
    E.list = E.list.filter(e => e.type !== '蜃' && e.type !== '青龍');
    p.x = p.rx = az.x - 30; p.y = p.ry = az.y; E.px = p.x; E.py = p.y; p.sailing = false; p.ship = null; p.azure = false; p.hp = Math.max(p.hp, 80);
    g.removeItem('木板', 99); g.addItem('木板', 2); p.swimming = true; p.swimT = 30; await sleep(150);
    ok('v0.8.2: swimming shows a red flashing 溺 countdown at the lower right, with the planks you carry', !db.classList.contains('hidden') && /溺/.test(db.textContent) && /還有 \d+ 息/.test(db.textContent) && /木板 ×2（\+16 息）/.test(db.textContent) && getComputedStyle(db).animationName === 'low-flash', db.textContent);
    p.swimT = 0.05; await until(() => g.count('木板') === 1, 2000);
    ok('v0.8.2: when the countdown runs out, a plank from the bag buys eight more breaths', !p.dead && p.swimming && g.count('木板') === 1 && p.swimT > 7 && p.swimT <= 8, [p.swimT, g.count('木板')]);
    p.swimT = 30; g.updateStats(1); const plain = 30 - p.swimT;   // 同一段同步的程式裡不會插進畫面更新，量得準
    p.azure = true; p.swimT = 30; g.updateStats(1); const taught = 30 - p.swimT;
    ok('v0.8.2: taught by the 青龍 (水性), the drowning countdown runs a quarter slower', Math.abs(plain - 1) < 1e-6 && Math.abs(taught - 0.75) < 1e-6, [plain, taught]);
    p.swimming = false; p.swimT = 0; p.azure = az0; p.x = p.rx = p0.x; p.y = p.ry = p0.y; E.px = p.x; E.py = p.y; g.removeItem('木板', 99); await sleep(120);
    ok('v0.8.2: back on land the 溺 box goes away', db.classList.contains('hidden'));
    // 魔物誌：斃了第一頭蜃才翻開
    p.codex = undefined; const jt0 = () => { g.journalTab = 'codex'; g.toggleJournal(); const t = document.getElementById('journal-tabs').textContent + document.getElementById('journal-body').textContent; g.toggleJournal(); g.journalTab = 'see'; return t; };
    const before = jt0(); g.kill(E.add('蜃', p.x + 3, p.y + 3, { moveT: 99, fogT: 999 })); g.removeItem('蜃殘體', 99); const after = jt0();
    ok('v0.8.2: the 魔物誌 opens in the journal only after the first 蜃 is slain, with a card for it', before.indexOf('魔物誌') < 0 && after.indexOf('魔物誌') >= 0 && /海旁蜃氣象樓臺/.test(after) && p.codex['蜃'] === 1, after.slice(after.indexOf('魔物誌'), after.indexOf('魔物誌') + 60));
    ok('v0.8.2: …and the 東海青龍 you met has a card too; ones you never met stay hidden', /東海青龍/.test(after) && /左青龍而右白虎/.test(after) && /未遇/.test(after)); }
  // ============ v0.8：八格存檔、暫停面板「存到」別格；東海青龍、蜃珠、船自己回命、舊存檔的龍換青鱗 ============
  { const E = g.ents, p0 = { x: p.x, y: p.y }, slot0 = g.home, GK = XIEYI.Game, sb = (n) => document.querySelector('#saveas .saveas-slot[data-slot="' + n + '"]');
    ok('v0.8: eight save slots — slot 1 keeps the old key, slot 8 is xieyi.save.v5.8; v0.9.41: the 繼續遊戲 is xieyi.live', GK.slotKey(1) === 'xieyi.save.v5' && GK.slotKey(8) === 'xieyi.save.v5.8' && GK.slotKey(0) === 'xieyi.live');
    for (let n = 2; n <= 8; n++) if (n !== slot0) GK.clearSave(n);
    g.mark = null; g.togglePause();
    ok('v0.8: the pause panel lists eight slots to save to', document.querySelectorAll('#saveas .saveas-slot').length === 8 && !hidden('pause'));
    const t1 = w.time; sb(2).click(); const s2 = GK.readSave(2), lv0 = GK.readSave(0);
    ok('v0.9.41: clicking slot 2 saves this moment there (that slot now marked, 這一局); autosaves keep going to the 繼續遊戲, which remembers slot 2', !!s2 && s2.seed === g.seed && s2.gid === g.gid && Math.abs(s2.world.time - t1) < 1e-3 && g.slot === 0 && g.mark && g.mark.n === 2 && lv0.mark && lv0.mark.n === 2 && /存好了，第二格/.test(document.getElementById('saveas-note').textContent) && /這一局/.test(sb(2).textContent) && sb(2).classList.contains('on'), document.getElementById('saveas-note').textContent);
    g.togglePause(); w.time += 5; g.save();
    g.togglePause(); sb(3).click(); g.togglePause(); w.time += 5; g.save();
    const s2b = GK.readSave(2), s3 = GK.readSave(3), lv = GK.readSave(0);
    ok('v0.9.41: later, slot 3 holds the later moment, slot 2 still the earlier one; the autosave after it went only to the 繼續遊戲', Math.abs(s2b.world.time - t1) < 1e-3 && Math.abs(s3.world.time - (t1 + 5)) < 1e-3 && Math.abs(lv.world.time - (t1 + 10)) < 1e-3, [s2b.world.time - t1, s3.world.time - t1, lv.world.time - t1]);
    const other = JSON.parse(JSON.stringify(s3)); other.seed = 4242; other.gid = 'other-game'; localStorage.setItem(GK.slotKey(4), JSON.stringify(other));
    g.togglePause(); sb(4).click(); const armedText = sb(4).textContent, still = GK.readSave(4).seed; sb(4).click(); const after = GK.readSave(4).seed;
    sb(3).click(); const again3 = GK.readSave(3).world.time; g.togglePause();
    ok('v0.8: another island’s save needs a second click to overwrite; a slot this game saved to a moment ago takes one', /再按一次/.test(armedText) && still === 4242 && after === g.seed && Math.abs(again3 - w.time) < 1e-3, [armedText, still, after]);
    for (let n = 2; n <= 8; n++) if (n !== slot0) GK.clearSave(n);
    // 東海青龍：本島往東約六百格（v0.9.5 起約三百八十格）的深海上；四十格內現身；兩格內 E 求教
    const az = g.azure; let open = true; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (w.get(az.x + dx, az.y + dy) !== '淼') open = false;
    ok('v0.8: the 青龍 lives on open deep sea about six hundred tiles east of the island (v0.9.5: 0.48 of the half-width — some 380 on the 1600 paper)', az.x >= 0.448 * G.WORLD_R && az.x <= 0.576 * G.WORLD_R && Math.abs(az.y) <= 0.176 * G.WORLD_R && open, az);
    E.list = E.list.filter(e => e.type === '龍' || e.tame);
    p.x = p.rx = az.x - 20; p.y = p.ry = az.y; p.sailing = true; p.swimming = false; p.ship = { kind: '孤帆', hp: 60, skulls: [], repairs: 0 }; E.px = p.x; E.py = p.y;
    await until(() => E.list.some(e => e.type === '青龍'), 5000);
    const dr = E.list.find(e => e.type === '青龍');
    ok('v0.8: sailing within forty tiles, the 青龍 shows up on its own patch of sea', !!dr && U.cheb(dr.x, dr.y, az.x, az.y) <= 3, dr && [dr.x - az.x, dr.y - az.y]);
    if (dr) { p.x = p.rx = dr.x - 2; p.y = p.ry = dr.y; face(1, 0); g.msgUntil = 0; await sleep(120);
      ok('v0.8: two tiles from it the hint line names the 東海青龍', /東海青龍/.test(document.getElementById('msg').textContent), document.getElementById('msg').textContent);
      g.pressGather(); ok('v0.8: once taught, E only gets a word from the 青龍 (never an attack)', /去吧/.test(g.msgText) && dr.hp === G.DB['青龍'].hp, g.msgText); }
    const hp0 = p.ship.hp; g.mendShips(DAY);
    ok('v0.8: taught by the 青龍, a 孤帆 mends itself — half its hull a day, full in two', Math.abs(p.ship.hp - Math.min(125, hp0 + 62.5)) < 1e-3, p.ship.hp);
    const pk = w.addShip(az.x - 12, az.y + 6, { kind: '方舟', hp: 20, skulls: [], repairs: 0 }); g.mendShips(DAY / 2);
    ok('v0.8: …and a parked ship mends too (方舟: a quarter of 420 in half a day)', Math.abs(pk.hp - (20 + 105)) < 1e-3, pk.hp); w.removeShip(U.key(az.x - 12, az.y + 6));
    g.toggleMap(); await sleep(60); const mv = g.renderer.mapView; g.toggleMap();
    ok('v0.8: with the scale (or once taught) the big map reaches out to mark the 青龍', !!mv && az.x >= mv.ox && az.x <= mv.ox + mv.N && az.y >= mv.oy && az.y <= mv.oy + mv.N, mv);
    // v0.8.1：蜃死掉蜃殘體一或二片（64%／36%，真隨機），不再直接掉蜃珠
    { const tr = U.trueRand; g.removeItem('蜃殘體', 99); g.removeItem('蜃珠', 9);
      U.trueRand = () => 0.5; g.kill(E.add('蜃', p.x + 4, p.y + 3, { moveT: 99, fogT: 999 })); const one = g.count('蜃殘體');
      U.trueRand = () => 0.2; g.kill(E.add('蜃', p.x + 4, p.y + 3, { moveT: 99, fogT: 999 })); U.trueRand = tr;
      ok('v0.8.1: a slain 蜃 drops one 蜃殘體 (64%) or two (36%), not a whole pearl', one === 1 && g.count('蜃殘體') === 3 && g.count('蜃珠') === 0 && /蜃殘體/.test(toasts()), [one, g.count('蜃殘體')]); }
    p.sailing = false; p.ship = null; E.list = E.list.filter(e => e.type !== '青龍');
    // v0.8.1：九塊蜃殘體加海水瓶三，在火旺的鼎裡熬一顆蜃珠，八成三成；不成退殘體（宗師只退八塊），海水瓶不退
    p.x = p.rx = p0.x; p.y = p.ry = p0.y; E.px = p.x; E.py = p.y;
    { const tr = U.trueRand, kx = p0.x + 1, ky = p0.y, cnt = () => [g.count('蜃殘體'), g.count('海水瓶'), g.count('蜃珠')].join('/');
      w.set(kx, ky, '鼎'); w.addFuel(kx, ky, 300); face(1, 0); p.sta = 100;
      const jar = () => g.count('淡水瓶') + ':' + g.count('玻璃瓶');
      g.removeItem('海水瓶', 99); g.removeItem('淡水瓶', 99); g.removeItem('玻璃瓶', 99); g.removeItem('蜃殘體', 99); g.addItem('蜃殘體', 9); g.addItem('海水瓶', 3); hold('蜃殘體'); g.pressPlace(); g.dingMake('蜃殘體'); g.closeDing();
      ok('v0.8.2: without the bottle of fresh water (熬 has four dots: three brine, one fresh) nothing is used up', cnt() === '9/3/0' && /淡水瓶/.test(g.msgText), [cnt(), g.msgText]);
      g.removeItem('蜃殘體', 1); g.addItem('淡水瓶', 1); hold('蜃殘體'); g.pressPlace(); g.dingMake('蜃殘體'); g.closeDing();
      ok('v0.8.1: eight shards are not enough — nothing is used up', cnt() === '8/3/0' && jar() === '1:0' && /9/.test(g.msgText), [cnt(), g.msgText]);
      g.msgUntil = 0; await until(() => /熬蜃珠/.test(document.getElementById('msg').textContent), 1500); const hint = document.getElementById('msg').textContent;   // v0.9.18：慢的時候八十毫秒內提示列還沒換過來
      ok('v0.8.2: facing a lit 鼎 with shards in hand, the hint says what brewing needs and the odds', /熬蜃珠（殘體 8\/9、海水瓶 3\/3、淡水瓶 1\/1，83%）/.test(hint), hint);
      g.addItem('蜃殘體', 2); hold('蜃殘體'); U.trueRand = () => 0.9; g.pressPlace(); g.dingMake('蜃殘體'); g.closeDing();
      ok('v0.8.2: a failed brew (17%) blows up — all four bottles are gone, the nine shards come back on normal', cnt() === '10/0/0' && jar() === '0:0' && /炸/.test(g.msgText), [cnt(), jar()]);
      const dk = g.diff; g.diff = XIEYI.DIFF.hard; g.addItem('海水瓶', 3); g.addItem('淡水瓶', 1); hold('蜃殘體'); p.sta = 100; g.pressPlace(); g.dingMake('蜃殘體'); g.closeDing(); g.diff = dk;
      ok('v0.8.1: on hard a failed brew gives back only eight', cnt() === '9/0/0', cnt());
      g.addItem('海水瓶', 3); g.addItem('淡水瓶', 1); hold('蜃殘體'); p.sta = 100; U.trueRand = () => 0.5; g.pressPlace(); g.dingMake('蜃殘體'); g.closeDing(); U.trueRand = tr;
      ok('v0.8.2: a successful brew (83%) turns nine shards and four bottles of water into one 蜃珠 and gives the four empty bottles back', cnt() === '0/0/1' && jar() === '0:4' && /熬成一顆蜃珠/.test(toasts()), [cnt(), jar()]);
      g.removeItem('玻璃瓶', 9);
      w.set(kx, ky, w.base(kx, ky)); g.removeItem('蜃珠', 9); }
    // 舊存檔：龍跟著、沒求教過、囊滿了、睡過一張床——龍回東海，青鱗用小囊包著擱在床邊
    const bx = p0.x + 5, by = p0.y + 5; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) w.set(bx + dx, by + dy, '草'); w.set(bx, by, '床');
    g.save(); const sv = JSON.parse(localStorage.getItem(GK.slotKey(g.slot))), old = JSON.parse(JSON.stringify(sv));
    old.player.azure = undefined; old.player.scaleTaken = undefined; old.player.dragon = true; old.player.bed = { x: bx, y: by };
    old.player.bag = Array.from({ length: g.slots() }, () => ({ n: '石子', c: 1 })); old.ents = (old.ents || []).filter(e => e.t !== '龍').concat([{ t: '龍', x: p.x + 1, y: p.y, hp: 500 }]);
    p.azure = false; p.scaleTaken = false; g.load(old);
    const ring = (cx, cy) => { const a = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) a.push([cx + dx, cy + dy]); return a; };
    const sack = ring(bx, by).find(([x, y]) => w.get(x, y) === '囊'), inSack = sack ? (w.bags.get(U.key(sack[0], sack[1])) || []) : [];
    ok('v0.8: an old save’s dragon flies home to the east sea — gone, and the scale counts as taken', !p.dragon && !E.list.some(e => e.type === '龍') && p.scaleTaken && !p.azure);
    ok('v0.8: …leaving a 青鱗; the bag is full, so a 小囊 by the last bed slept in holds it', !!sack && inSack.some(it => it.n === '青鱗') && g.count('青鱗') === 0, [sack, inSack]);
    ok('v0.8: …and a toast says where the 青龍 is and that it wants a 蜃珠', /龍回東海去了/.test(toasts()) && /蜃珠/.test(toasts()));
    if (sack) { p.bag.pop(); const st = ring(sack[0], sack[1]).find(([x, y]) => w.get(x, y) === '草'); p.x = p.rx = st[0]; p.y = p.ry = st[1]; face(sack[0] - st[0], sack[1] - st[1]); g.msgUntil = 0; await until(() => /小囊/.test(document.getElementById('msg').textContent), 3000);   // v0.9.28：讀檔後的幾幀可能很慢，等提示列真的換過再讀（原本只等 120 毫秒，慢的機器偶爾讀到上一個測試的鼎）
      const hint = document.getElementById('msg').textContent; g.pressGather();
      ok('v0.8: the hint names what is in the 小囊; E takes the 青鱗 and the sack is gone', /小囊（青鱗）/.test(hint) && g.count('青鱗') === 1 && w.get(sack[0], sack[1]) !== '囊' && !w.bags.has(U.key(sack[0], sack[1])), hint); }
    const n0 = w.ver; g.load(sv); p.x = p.rx = p0.x; p.y = p.ry = p0.y;
    ok('v0.8: a save made after the teaching keeps the teaching', p.azure && !p.dragon && !E.list.some(e => e.type === '龍'));
    { const v42 = JSON.parse(JSON.stringify(sv)); v42.player.dragon = true; v42.ents = (v42.ents || []).concat([{ t: '龍', x: p.x + 1, y: p.y, hp: 500 }]); g.load(v42);
      ok('v0.8.2: a v0.8/v0.8.1 save whose small dragon followed after the teaching — the dragon merges into the soul ring', p.azure && !p.dragon && !E.list.some(e => e.type === '龍') && /小龍入了魂環/.test(toasts())); }
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) w.set(bx + dx, by + dy, w.base(bx + dx, by + dy)); }
  // ============ v0.7.3：半友好的（無毒蛛、蟾、沒馴的鷹、野牛）被惹了發紅、變大、衝過來；不惹不打 ============
  { const E = g.ents, X = p.x + 46, Y = p.y + 8, p0 = { x: p.x, y: p.y }; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) w.set(X + dx, Y + dy, '草');
    E.list = E.list.filter(e => e.type === '龍' || e.tame); p.x = p.rx = X; p.y = p.ry = Y; E.px = p.x; E.py = p.y; calm();
    const ad = (t, dx, dy, ex) => E.add(t, X + dx, Y + dy, Object.assign({ moveT: 99, calm: 99 }, ex || {}));
    const sp = ad('蛛', -3, 0, { venom: false }), td = ad('蟾', 3, 0, { venom: false }), eg = ad('鷹', 0, -3), cow = ad('牛', 0, 4, { bx: 1, by: 0 }), tm = ad('鷹', -3, -3, { tame: true, angry: true }), dr = ad('鹿', 3, 3);
    ok('v0.7.3: unprovoked, none of them counts as riled', ![sp, td, eg, cow].some(e => E.riled(e)));
    for (const e of [sp, td, eg, cow, dr]) { e.angry = true; e.angryAt = w.time; } eg.angryT = 12;
    ok('v0.7.3: provoked, the harmless spider, the toad, the wild eagle and the bison are riled; a tame eagle or a deer never is', [sp, td, eg, cow].every(e => E.riled(e)) && !E.riled(tm) && !E.riled(dr));
    const R = g.renderer, calls = [], dg = R.drawGlyph; R.drawGlyph = function (ch, color, px, py, size, rot, alpha, kx, ky) { calls.push({ ch, color, size: size / R.tile, kx: kx || 1 }); return dg.apply(this, arguments); };
    R.camInit = false; await sleep(120); calls.length = 0; await sleep(60); R.drawGlyph = dg;
    const look = (ch) => calls.filter(c => c.ch === ch);
    const allRed = (ch, size) => look(ch).length > 0 && look(ch).every(c => c.color === G.INK.red && Math.abs(c.size - size) < 1e-6);
    ok('v0.7.3: riled, the spider, toad and eagle are drawn red and a size up (0.85)', allRed('蛛', 0.85) && allRed('蟾', 0.85) && look('鷹').some(c => c.color === G.INK.red && Math.abs(c.size - 0.85) < 1e-6), calls.filter(c => '蛛蟾鷹'.indexOf(c.ch) >= 0).slice(0, 6).map(c => c.ch + c.size.toFixed(2) + c.color));
    ok('v0.7.3: …and the bison red and an eighth bigger', look('牛').some(c => c.color === G.INK.red && Math.abs(c.size - 0.95 * 1.12) < 1e-6), look('牛').slice(0, 2));
    // 無毒蟾惹了衝過來咬：傷二、不中毒
    for (const e of [sp, eg, cow, tm, dr]) E.remove(e); td.x = td.rx = X + 4; td.y = td.ry = Y; td.moveT = 0; td.calm = 0; td.atk = 0; const tx0 = td.x;
    const hp0 = p.hp; p.poisonT = 0; p.poisonPer = 0; await until(() => U.cheb(td.x, td.y, p.x, p.y) <= 1, 4000); await until(() => p.hp < hp0, 3000);
    ok('v0.7.3: a provoked harmless toad charges and bites (2, no poison)', td.x < tx0 && Math.abs((hp0 - p.hp) - 2 * g.takenMult()) < 0.6 && p.poisonT === 0, [tx0 - td.x, hp0 - p.hp, p.poisonT]);
    td.angryAt = w.time - 21; td.moveT = 0; E.update(0.01, g);
    ok('v0.7.3: twenty breaths later it calms down — no longer red, back to its own size', !td.angry && !E.riled(td));
    E.remove(td); p.hp = Math.max(p.hp, 80);
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) w.set(X + dx, Y + dy, w.base(X + dx, Y + dy)); p.x = p.rx = p0.x; p.y = p.ry = p0.y; }
  // ============ v0.7.2：野牛一乘二（橫著走拉扁、縱著走拉長）；主動找人的獸字大一號 ============
  { const X = p.x + 40, Y = p.y - 6, E = g.ents; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) w.set(X + dx, Y + dy, '草');
    E.list = E.list.filter(e => e.type === '龍' || e.tame); const p0 = { x: p.x, y: p.y }; p.x = p.rx = X - 5; p.y = p.ry = Y + 5; E.px = p.x; E.py = p.y;
    const ox = E.add('牛', X, Y, { bx: 1, by: 0, moveT: 99, calm: 99 });
    ok('v0.7.2: a bison takes two tiles — head and the tile behind it', E.at(X, Y) === ox && E.at(X - 1, Y) === ox && E.beastAt(X - 1, Y) === ox && !E.at(X + 1, Y) && E.cellsOf(ox).length === 2);
    p.x = p.rx = X - 2; p.y = p.ry = Y; face(1, 0);
    ok('v0.7.2: you cannot walk into its hind tile', !g.tryStep(1, 0) && p.x === X - 2);
    const hp0 = ox.hp; g.addItem('石劍', 1); hold('石劍'); p.atkT = 0; g.pressGather(); p.x = p.rx = X - 5; p.y = p.ry = Y + 5; E.px = p.x; E.py = p.y;
    ok('v0.7.2: …but you can hit it there', ox.hp < hp0, [hp0, ox.hp]);
    const rr0 = Math.random; Math.random = () => 0; E.stepTo(ox, X + 5, Y, false, false);
    ok('v0.7.2: walking east it lies east–west, the hind tile trailing behind', ox.x === X + 1 && ox.y === Y && ox.bx === 1 && ox.by === 0 && E.at(X, Y) === ox, [ox.x - X, ox.y - Y, ox.bx, ox.by]);
    E.stepTo(ox, ox.x, Y - 6, false, false); Math.random = rr0;
    ok('v0.7.2: turning north it lies north–south, the hind tile below its head', ox.x === X + 1 && ox.y === Y - 1 && ox.bx === 0 && ox.by === -1 && E.at(X + 1, Y) === ox, [ox.x - X, ox.y - Y, ox.bx, ox.by]);
    ox.x = X; ox.y = Y; ox.bx = 1; ox.by = 0; w.set(X - 2, Y + 1, '磚'); w.set(X - 1, Y + 1, '磚'); w.set(X, Y + 1, '草');
    const okDown = E.bodyFits(X, Y + 1, 0, 1, false, ox), blocked = (() => { w.set(X, Y, '草'); w.set(X - 1, Y + 2, '磚'); return !E.bodyFits(X - 1, Y + 3, 0, 1, false, ox); })();
    ok('v0.7.2: a tile is only good for it if the tile behind its head is free too (a brick there blocks it)', okDown && blocked, [okDown, blocked]);
    // 畫法：攔下 drawGlyph 看大小與拉長
    const R = g.renderer, calls = []; const dg = R.drawGlyph; R.drawGlyph = function (ch, color, px, py, size, rot, alpha, kx, ky) { calls.push({ ch, size: size / R.tile, kx: kx || 1, ky: ky || 1 }); return dg.apply(this, arguments); };
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) w.set(p.x + dx, p.y + dy, '草');
    const add = (t, dx, dy, ex) => E.add(t, p.x + dx, p.y + dy, Object.assign({ moveT: 99, calm: 99 }, ex || {}));
    const show = [add('虎', 2, 0), add('豹', -2, 0), add('狼', 0, 2), add('豬', 0, -2), add('蛇', 2, 2), add('蛛', -2, -2, { venom: true }), add('蛛', 2, -2, { venom: false })];
    ox.x = ox.rx = p.x - 2; ox.y = ox.ry = p.y + 2; ox.bx = 1; ox.by = 0; ox.rbx = 1; ox.rby = 0;
    const tDay = w.time; setDay(0.9);   // 狼只在夜裡：白天會散
    R.camInit = false; await sleep(120); calls.length = 0; await sleep(60);   // 讓相機跟上、再收一兩幀
    const sz = (t) => calls.filter(c => c.ch === t).map(c => c.size);
    const one = (t) => (calls.find(c => c.ch === t) || {}).size, cow = calls.find(c => c.ch === '牛');
    ok('v0.7.2: leopards, wolves, boars and venomous spiders are drawn a size up (0.85), still a little smaller than the tiger (0.95); snakes and harmless spiders stay as they were', Math.abs(one('虎') - 0.95) < 1e-6 && Math.abs(one('豹') - 0.85) < 1e-6 && Math.abs(one('狼') - 0.85) < 1e-6 && Math.abs(one('豬') - 0.85) < 1e-6 && Math.abs(one('蛇') - 0.55) < 1e-6 && [...new Set(sz('蛛').map(v => v.toFixed(2)))].sort().join() === '0.55,0.85', calls.filter(c => '虎豹狼豬蛇蛛'.indexOf(c.ch) >= 0).map(c => c.ch + c.size.toFixed(2)).join(' '));
    ok('v0.7.2: a bison walking east–west is drawn stretched wide and flat', !!cow && cow.kx > 1.8 && cow.ky < 0.9, cow);
    ox.bx = 0; ox.by = 1; ox.rbx = 0; ox.rby = 1; calls.length = 0; await sleep(60); const cow2 = calls.find(c => c.ch === '牛');
    ok('v0.7.2: …and walking north–south, tall and narrow', !!cow2 && cow2.ky > 1.8 && cow2.kx < 0.9, cow2);
    R.drawGlyph = dg; w.time = tDay; calm(); for (const e of show) E.remove(e); E.remove(ox); g.removeItem('石劍', 9); p.tools = p.tools.filter(t => t.n !== '石劍'); p.tool = -1;
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) w.set(X + dx, Y + dy, w.base(X + dx, Y + dy));
    p.x = p.rx = p0.x; p.y = p.ry = p0.y; }
  // ============ v0.7.1：有耐久的東西用過一半才能翻新；已有更好的衣甲，低一等的那列標出來 ============
  { trim(['木', '石', '石子', '草', '土', '磚']); for (const k of ['襯', '甲', '褲', '盔', '靴', '帽']) g.takeOff(k); trim(['木', '石', '石子', '草', '土', '磚']);
    g.addItem('布甲', 1); hold('布甲'); g.pressPlace(); const vest = p.worn['甲'];
    g.addItem('麻布', 9); g.addItem('棉', 9); p.sta = 100; const mb0 = g.count('麻布'); g.craft('vest');
    ok('v0.7.1: re-making a 布甲 you wear with more than half its life left is refused (還新)', vest.dur > g.lifeOf(vest) * 0.5 && g.count('麻布') === mb0 && g.msgText.indexOf('用過一半才能翻新') >= 0, g.msgText);
    g.toggleCraft(); g.craftCat = '全部'; g.buildCraft(); await sleep(30);
    const row = (n) => [...document.querySelectorAll('#craft-list .recipe')].find(r => r.querySelector('b').textContent.indexOf(n) === 0);
    const r1 = row('布甲'); ok('v0.7.1: its craft row says 還新 and the 翻新 button is greyed out', !!r1 && r1.textContent.indexOf('還新') >= 0 && r1.textContent.indexOf('用過一半才能翻新') >= 0 && r1.querySelector('button').disabled, r1 && r1.textContent.slice(0, 60));
    vest.dur = g.lifeOf(vest) * 0.45; g.buildCraft(); const r2 = row('布甲');
    ok('v0.7.1: once more than half is worn the row offers 翻新 again', !!r2 && !r2.querySelector('button').disabled && r2.textContent.indexOf('還新') < 0);
    p.sta = 100; g.craft('vest');
    ok('v0.7.1: and re-making it renews it to full life', Math.abs(vest.dur - g.lifeOf(vest)) < 1e-6 && g.count('麻布') < mb0, vest.dur / DAY);
    g.addItem('鐵盔', 1); g.buildCraft(); const r3 = row('布帽'), r4 = row('內襯'), r5 = row('鐵盔'), r6 = row('鎢鋼盔');
    ok('v0.7.1: with a 鐵盔 in the bag the 布帽 row says 已有更好的「鐵盔」！; 鐵盔 itself and the stronger 鎢鋼盔 do not', !!r3 && r3.textContent.indexOf('已有更好的「鐵盔」！') >= 0 && (!r5 || r5.textContent.indexOf('已有更好的') < 0) && (!r6 || r6.textContent.indexOf('已有更好的') < 0), r3 && r3.textContent.slice(0, 40));
    ok('v0.7.1: 內襯 has nothing stronger, so it never gets that label', !!r4 && r4.textContent.indexOf('已有更好的') < 0 && g.betterPiece('內襯') === null && g.betterPiece('布褲') === null);
    g.toggleCraft();
    // 工具與漁網
    g.addItem('石刀', 1); const knife = p.tools.find(t => t.n === '石刀'); p.tool = p.tools.indexOf(knife); knife.dur = 30; g.addItem('石子', 9); const sz0 = g.count('石子'); p.sta = 100; g.craft('regrind');
    ok('v0.7.1: a 石刀 with 30 of 40 left cannot be reground yet', knife.dur === 30 && g.count('石子') === sz0 && g.msgText.indexOf('用過一半才能重磨') >= 0, g.msgText);
    knife.dur = 19; g.craft('regrind'); ok('v0.7.1: with 19 of 40 left it can', knife.dur === 40 && g.count('石子') < sz0);
    p.tools.splice(p.tools.indexOf(knife), 1); p.tool = -1;
    g.addItem('漁網', 1); g.addItem('棉', 9); g.addItem('麻', 9); const net = p.bag.find(x => x.n === '漁網'); net.dur = 20; hold('漁網'); const cm0 = g.count('棉'); p.sta = 100; g.craft('mendnet');
    ok('v0.7.1: a net with 20 of 30 left cannot be reinforced yet', net.dur === 20 && g.count('棉') === cm0 && g.msgText.indexOf('用過一半才能加固') >= 0, g.msgText);
    net.dur = 14; g.craft('mendnet'); ok('v0.7.1: with 14 of 30 left it can', net.dur === 30 && g.count('棉') < cm0);
    ok('v0.7.1: never-used things count as new; 竹筏 and other things without durability are not affected', g.leftFrac({ n: '漁網' }) === 1 && g.leftFrac({ n: '竹筏', c: 1 }) === null && g.canRenew({ n: '竹筏', c: 1 }));
    for (const k of ['甲']) g.takeOff(k); trim(['木', '石', '石子', '草', '土', '磚']); }
  // ============ v0.7：本島往外擴四成五（原本的地一格不動）、2500×2500 的紙與外島、新地形 ============
  { const sd = w.seed, home0 = { x: p.x, y: p.y }, il = G.islet(sd);
    let same = true, oldLand = 0, newLand = 0, inner = true, isletSame = true;
    for (let y = -125; y <= 125; y++) for (let x = -125; x <= 125; x++) {
      const a = G.oldTile(x, y, sd), b = G.natTile(x, y, sd), la = G.DB[a].kind !== 'water';   // v0.8.27：第三版原點附近那一棵傳送的樹另外驗
      if (la) { oldLand++; if (a !== b) same = false; }
      if (G.DB[b].kind !== 'water') newLand++;
      if (!la && Math.hypot(x, y) < 0.55 * 85 && a !== b) inner = false;
      if (Math.hypot(x - il.cx, y - il.cy) <= 14 && a !== b) isletSame = false;
    }
    ok('v0.7: every tile of the old island stays exactly as it was (old saves keep their land)', same, oldLand);
    if (G.GEN >= 3) { let gates = 0, other = 0; for (let y = -125; y <= 125; y++) for (let x = -125; x <= 125; x++) if (G.baseTile(x, y, sd) !== G.natTile(x, y, sd)) { if (G.baseTile(x, y, sd) === '建') gates++; else other++; } ok('v0.8.27: on the home island only one tile differs — the origin\'s 建木', gates === 1 && other === 0, [gates, other]); }
    ok('v0.7: the island grows outward (seed 7: ' + oldLand + ' → ' + newLand + ' land tiles)', newLand / oldLand > 1.2 && newLand / oldLand < 1.9, newLand / oldLand);
    ok('v0.7: ponds deep inside the island and the lighthouse islet with its causeway are untouched', inner && isletSame);
    const pls = w.places.map(q => q.id + '@' + q.x + ',' + q.y).join(' ');
    ok('v0.7: landmarks, steles and the spawn sit exactly where they were before', pls === 'ta@-12,14 si@-31,-17 cun@-26,-21 chuan@-53,-27 quan@18,23 mu@-29,-2 dong@20,33 deng@-93,-27' && [...w.steles.keys()].join(' ') === '21,0 -7,35 -43,20 -33,-49 47,-12' && g.spawn.x === 3 && g.spawn.y === -1, [pls, g.spawn]);
    const all = G.isles(sd), kinds = {}; for (const i of all) kinds[i.kind] = (kinds[i.kind] || 0) + 1;
    const g3 = G.GEN >= 3;   // v0.8.27 第三版：外島換成大陸上的地域（中心在陸上的才算），五種一定都有
    ok('v0.7: about seventy outer islands of five kinds dot the 2500×2500 sea, none near home (v0.8.27 third generation: the regions on land, all five kinds)', g3 ? all.length >= 15 && Object.keys(kinds).length === 5 && all.every(i => i.onLand && Math.hypot(i.cx, i.cy) >= 240) : all.length >= 50 && all.length <= 95 && Object.keys(kinds).length === 5 && all.every(i => G.isleOf(i.cx, i.cy, sd) === i && Math.hypot(i.cx, i.cy) >= 330), [all.length, kinds]);
    const sig = { '漠': '漠丘池棗', '火': '熔岩曜', '川': '川湖', '雪': '窟湯', '青': '草木' }, found = {};
    for (const k in sig) { const got = new Set(); for (const i of (g3 ? all.filter(q => q.kind === k) : [all.filter(q => q.kind === k).sort((a, b) => b.R - a.R)[0]])) for (let y = Math.floor(i.cy - i.R); y <= i.cy + i.R; y += g3 ? 2 : 1) for (let x = Math.floor(i.cx - i.R); x <= i.cx + i.R; x += g3 ? 2 : 1) got.add(G.baseTile(x, y, sd)); found[k] = [...sig[k]].filter(c => got.has(c)).join(''); }
    ok('v0.7: each kind of island has its own terrain (漠丘池棗 / 熔岩曜 / 川湖 / 窟 / 草木)', g3 ? found['漠'].length >= 2 && found['火'].indexOf('岩') >= 0 && found['火'].length >= 2 && found['川'].length >= 1 && found['雪'].length >= 1 && found['青'] === '草木' : found['漠'].length >= 3 && found['火'] === '熔岩曜' && found['川'] === '川湖' && found['雪'].indexOf('窟') >= 0 && found['青'] === '草木', found);
    // 登上一座外島
    const ri = all.filter(q => q.kind === '火').sort((a, b) => b.R - a.R)[0]; let spot = null;
    for (let r = 0; r < ri.R && !spot; r++) for (let a = 0; a < 360 && !spot; a += 10) { const x = Math.round(ri.cx + Math.cos(a * Math.PI / 180) * r), y = Math.round(ri.cy + Math.sin(a * Math.PI / 180) * r), d = G.DB[w.get(x, y)]; if (d.walk > 0 && d.kind !== 'water' && !w.nearChar(x, y, '熔', 2)) spot = [x, y]; }
    const c0 = p.cour, n0 = Object.keys(p.isles || {}).length, ms = g3 ? G.massAt(spot[0], spot[1], sd) : null, gl0 = Object.keys(p.gates || {}).length; if (ms) delete p.masses[ms.id];
    p.x = p.rx = spot[0]; p.y = p.ry = spot[1]; p.sailing = false; p.swimming = false; g.updateStats(0.01);
    if (g3) { const asked = !!g.naming && g.naming.kind === 'mass', lit = Object.keys(p.gates || {}).length - gl0; while (g.naming) g.nameOk(0);   // 第三版：踏上一千二百格以上的陸地先請你取名；v0.8.29 起登上陸地不長膽氣（剛好點亮了傳送點的才 +6）
      ok('v0.7: stepping onto an outer island for the first time names it and gives courage (v0.8.27: a land over 1,200 tiles, and you are asked for its name; v0.8.29: no courage for the land)', asked && p.masses[ms.id] === 1 && Math.abs(U.r4(p.cour - c0) - lit * 6) < 1e-3 && ms.area > G.MASS_MIN, [asked, p.cour - c0, lit, spot, ms && ms.area]);
      g.hudSig = ''; g.updateHUD(); ok('v0.7: the status bar says which island you are on (v0.8.27: the land\'s name, then the region)', document.getElementById('status').textContent.indexOf(g.massName(ms.id) + ' · 火山 · ') >= 0, document.getElementById('status').textContent.slice(0, 80)); }
    else { ok('v0.7: stepping onto an outer island for the first time names it and gives courage', (p.isles || {})[ri.id] === 1 && Object.keys(p.isles).length === n0 + 1 && p.cour > c0 && toasts().indexOf('登上火島') >= 0, [p.cour - c0, spot]);
      g.hudSig = ''; g.updateHUD(); ok('v0.7: the status bar says which island you are on', document.getElementById('status').textContent.indexOf('火島 · ') >= 0, document.getElementById('status').textContent.slice(0, 80)); }
    w.markSeen(p.x, p.y, 9); const tb = performance.now(); g.renderer.drawBigMap(g, document.getElementById('bigmap')); const mapMs = performance.now() - tb, mv = g.renderer.mapView;
    ok('v0.7: the big map widens to take in the far island and the home island, and draws quickly', mv.N > 400 && mv.ox <= -G.HOME_R && mv.ox + mv.N >= p.x && mapMs < 400, [mv, Math.round(mapMs)]);
    p.cour = c0; if (p.isles) delete p.isles[ri.id]; p.x = p.rx = home0.x; p.y = p.ry = home0.y; g.renderer.drawBigMap(g, document.getElementById('bigmap'));
    w.revealAll(0, 0); ok('v0.7: from the tower you see the whole grown island', w.isSeen(G.HOME_R - 3, 0) && w.isSeen(0, -(G.HOME_R - 3)));
    // 新地形：在家附近鋪一小塊試
    const X = home0.x + 34, Y = home0.y + 4, patch = (ch) => { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) w.set(X + dx, Y + dy, ch); };
    patch('草'); p.x = p.rx = X; p.y = p.ry = Y; p.sailing = false; p.swimming = false; calm(); p.caveK = 0; p.heatT = 0; p.poisonT = 0;
    w.set(X, Y, '漠'); setDay(0.5); p.sta = 50; g.updateStats(1); const staD = 50 - p.sta;
    ok('v0.7: in the desert by day stamina drains (−0.4 a second) instead of recovering', Math.abs(staD - 0.4) < 0.02, staD);
    setDay(0.9); const fw = (g.wornWarm() ? 0.5 : 1) * (g.torchLit() ? 0.4 : 1); p.warm = 60; g.updateStats(1); const wD = 60 - p.warm;
    w.set(X, Y, '草'); p.warm = 60; g.updateStats(1); const wG = 60 - p.warm;
    ok('v0.7: and at night the desert is colder than grass (warmth −0.8 a second more)', Math.abs((wD - wG) - 0.8 * fw) < 0.02, [wD, wG, fw]);
    setDay(0.5); calm(); w.set(X + 1, Y, '熔'); p.hp = 80; p.hurtT = 0; p.warm = 50; g.updateStats(1);
    ok('v0.7: right next to lava you get burned (−1.5 a second) but it keeps you warm', Math.abs(p.hp - 78.5) < 0.02 && p.warm > 53, [p.hp, p.warm]);
    w.set(X + 1, Y, '草'); w.set(X, Y, '湯'); p.hp = 50; p.san = 50; p.warm = 50; p.hurtT = 0; g.updateStats(1);
    ok('v0.7: soaking in a hot spring warms you and restores life and calm', p.hp > 50.9 && p.san > 50.15 && p.warm > 53, [p.hp, p.san, p.warm]);
    w.set(X, Y, '窟'); for (let i = 0; i < 6; i++) g.updateStats(0.5); const cd = g.viewDark(), dd0 = g.darkness();
    w.set(X, Y, '草'); for (let i = 0; i < 6; i++) g.updateStats(0.5);
    ok('v0.7: in a cave it is dark even at noon and light again outside (ghosts and beasts still go by the sun)', dd0 < 0.05 && cd > 0.8 && g.viewDark() < 0.1, [dd0, cd, g.viewDark()]);
    face(1, 0); w.set(X + 1, Y, '川'); g.addItem('玻璃瓶', 1); hold('玻璃瓶'); const fw0 = g.count('淡水瓶'), sw0 = g.count('海水瓶'); g.action = null; g.pressGather();
    ok('v0.7: a bottle dipped in a river comes up with fresh water, not sea water', g.count('淡水瓶') === fw0 + 1 && g.count('海水瓶') === sw0, g.msgText);
    g.addItem('竹筏', 1); ok('v0.7: a raft floats on rivers and lakes too', g.pass(X + 1, Y)); g.removeItem('竹筏', 1);
    w.set(X + 1, Y, '曜'); g.finishGather({ x: X + 1, y: Y, ch: '曜', t: 0, dur: 0 });
    ok('v0.7: an obsidian vein gives 黑曜石 and leaves 岩', g.count('黑曜石') === 1 && w.get(X + 1, Y) === '岩');
    g.addItem('黑曜石', 1); g.addItem('木', 1); g.addItem('麻', 1); p.sta = 100; g.craft('obsidian'); const ob = p.tools.find(t => t.n === '曜刃');
    ok('v0.7: two 黑曜石, a 木 and a 麻 make an 曜刃 that hits for 60', !!ob && G.ITEMS['曜刃'].dmg === 60 && G.ITEMS['曜刃'].tool === '刀' && g.count('黑曜石') === 0, ob);
    if (ob) { p.tool = p.tools.indexOf(ob); ob.dur = 3; g.addItem('石子', 2); const st0 = g.count('石子'); g.craft('regrind'); ok('v0.7: an 曜刃 cannot be reground — it is brittle', ob.dur === 3 && g.count('石子') === st0 && g.msgText.indexOf('磨不回來') >= 0, g.msgText); p.tools.splice(p.tools.indexOf(ob), 1); p.tool = -1; g.removeItem('石子', 2); }
    g.addItem('棗', 1); hold('棗'); p.food = 50; g.useItem(); ok('v0.7: a date is food (+15) and never ferments', Math.abs(p.food - 65) < 0.01 && !G.ITEMS['棗'].ferment, p.food);
    w.set(X + 2, Y, '窟'); const spi = g.ents.habitat('蛛', X + 2, Y, false); w.set(X + 2, Y, '丘'); const sna = g.ents.habitat('蛇', X + 2, Y, false); w.set(X + 2, Y, '漠'); const wol = g.ents.habitat('狼', X + 2, Y, true);
    ok('v0.7: spiders live in caves, snakes in dunes, and wolves roam the desert at night', spi && sna && wol, [spi, sna, wol]);
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) w.set(X + dx, Y + dy, w.base(X + dx, Y + dy));
    g.removeItem('淡水瓶', 9); g.removeItem('玻璃瓶', 9); g.removeItem('黑曜石', 9); g.removeItem('木', 1); g.removeItem('麻', 1); p.x = p.rx = home0.x; p.y = p.ry = home0.y; calm(); p.food = 100; p.warm = 100;
    // 舊存檔：船停在長出來的新陸地上 → 挪到最近的海
    let ext = null; for (let r = 60; r < 125 && !ext; r++) for (let a = 0; a < 360 && !ext; a += 3) { const x = Math.round(Math.cos(a * Math.PI / 180) * r), y = Math.round(Math.sin(a * Math.PI / 180) * r); if (G.DB[G.oldTile(x, y, sd)].kind === 'water' && G.DB[G.oldTile(x, y + 1, sd)].kind === 'water' && G.DB[G.baseTile(x, y, sd)].kind !== 'water' && G.DB[G.baseTile(x, y + 1, sd)].kind !== 'water') ext = [x, y]; }
    const sv = window.World.loosen(JSON.parse(JSON.stringify(w.serialize()))); sv.ships = { [ext[0] + ',' + ext[1]]: { kind: '孤帆', hp: 100, skulls: [], repairs: 0, cells: [[ext[0], ext[1]], [ext[0], ext[1] + 1]] } }; sv.diff[ext[0] + ',' + ext[1]] = '舟'; sv.diff[ext[0] + ',' + (ext[1] + 1)] = '舟';
    const w6 = new window.World(sd); w6.restore(sv, g.day()); const sh = [...w6.ships.values()][0];
    ok('v0.7: a ship an old save left where new land grew is moved to the nearest sea, the land under it restored', w6.movedShips === 1 && !!sh && sh.cells.every(([x, y]) => G.DB[w6.base(x, y)].kind === 'water') && w6.get(ext[0], ext[1]) === G.baseTile(ext[0], ext[1], sd), [w6.movedShips, sh && sh.cells, ext]);
    g.save(); const svo = JSON.parse(localStorage.getItem('xieyi.live')); delete svo.player.isleNews; g.load(svo);
    ok('v0.7: loading a save from before the expansion tells you the island grew and the sea filled with islands', toasts().indexOf('島長大了') >= 0 && p.isleNews === true);
  }
  // ============ v0.6.10：鑿掉的鐵礦七到十日後在原地長回來（那時是石、草、白紙才行） ============
  { const X = p.x + 22, Y = p.y + 22, K = (x, y) => x + ',' + y, c0 = p.cour, r0 = U.trueRand;
    for (let i = 0; i < 4; i++) w.set(X + i, Y, '鐵');
    U.trueRand = () => 0; g.finishGather({ x: X, y: Y, ch: '鐵', t: 0, dur: 0 }); const lo = (w.ores.get(K(X, Y)) - w.time) / DAY;
    U.trueRand = () => 0.9999; g.finishGather({ x: X + 1, y: Y, ch: '鐵', t: 0, dur: 0 }); const hi = (w.ores.get(K(X + 1, Y)) - w.time) / DAY;
    U.trueRand = r0; g.finishGather({ x: X + 2, y: Y, ch: '鐵', t: 0, dur: 0 }); g.finishGather({ x: X + 3, y: Y, ch: '鐵', t: 0, dur: 0 });
    ok('v0.6.10: a mined iron vein turns to 石 and is booked to grow back in 7–10 days (true random)', w.get(X, Y) === '石' && w.ores.size >= 4 && Math.abs(lo - 7) < 1e-3 && Math.abs(hi - 10) < 1e-2, [lo, hi]);
    w.set(X + 1, Y, '草'); w.set(X + 2, Y, '白'); w.set(X + 3, Y, '磚');
    const sv = w.serialize(), w5 = new window.World(w.seed); w5.restore(JSON.parse(JSON.stringify(sv)), g.day());
    ok('v0.6.10: the regrowth times are saved and read back', w5.ores.size === w.ores.size && Math.abs(w5.ores.get(K(X, Y)) - w.ores.get(K(X, Y))) < 1e-3);
    w.set(X + 5, Y, '石'); w.ores.set(K(X + 5, Y), w.time + DAY); w.regrowOres();
    ok('v0.6.10: nothing grows back before its time', w.get(X + 5, Y) === '石' && w.ores.has(K(X + 5, Y)));
    for (const k of [K(X, Y), K(X + 1, Y), K(X + 2, Y), K(X + 3, Y)]) w.ores.set(k, w.time - 1);
    const ob = w.oreBlocked; w.oreBlocked = (x, y) => x === X && y === Y; w.regrowOres();
    ok('v0.6.10: on time, 草 and 白紙 turn back into iron; a 磚 built there stops it for good', w.get(X + 1, Y) === '鐵' && w.get(X + 2, Y) === '鐵' && w.get(X + 3, Y) === '磚' && !w.ores.has(K(X + 1, Y)) && !w.ores.has(K(X + 3, Y)), [w.get(X + 1, Y), w.get(X + 2, Y), w.get(X + 3, Y)]);
    ok('v0.6.10: someone standing on the 石 makes it wait instead of walling them in', w.get(X, Y) === '石' && w.ores.has(K(X, Y)));
    w.oreBlocked = ob; w.regrowOres();
    ok('v0.6.10: once they step off, the 石 turns back into iron', w.get(X, Y) === '鐵' && !w.ores.has(K(X, Y)));
    w.ores.clear(); for (let i = 0; i < 6; i++) w.set(X + i, Y, '草'); g.removeItem('鐵礦', 99); g.removeItem('鎢礦', 99); p.cour = c0; }
  // ============ v0.6.10：初履餓得慢兩成 ============
  { const d0 = g.diff, f0 = p.food; p.food = 50; g.diff = XIEYI.DIFF.normal; g.updateStats(1); const dn = 50 - p.food; p.food = 50; g.diff = XIEYI.DIFF.easy; g.updateStats(1); const de = 50 - p.food; p.food = 50; g.diff = XIEYI.DIFF.hard; g.updateStats(1); const dh = 50 - p.food; g.diff = d0; p.food = f0;
    ok('v0.9.100: hunger a day — 人間 50.4 (as before), 初履 20% less, 宗師 55', Math.abs(de - dn * 0.8) < 1e-6 && Math.abs(dn - 50.4 / 480 * g.ironDrain()) < 1e-6 && Math.abs(dh - 55 / 480 * g.ironDrain()) < 1e-6 && XIEYI.DIFF.easy.hunger === 0.8, [dn, de, dh]); }
  // ============ v0.9.100：一日一律 480 息；夜裡的冷、愜意照難度；燈帽火把柴雨澆燈照舊按息 ============
  { const D = XIEYI.DIFF, d0 = g.diff, kp = { food: p.food, warm: p.warm, san: p.san, sta: p.sta, meal: p.meal, t: w.time, snowT: p.snowT, stillT: p.stillT, awake: p.awake, caveK: p.caveK }, ww = g.wornWarm, tl = g.torchLit, area = [];
    g.wornWarm = () => false; g.torchLit = () => false; p.meal = null; p.caveK = 0;
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { area.push([p.x + dx, p.y + dy, w.get(p.x + dx, p.y + dy)]); w.set(p.x + dx, p.y + dy, '草'); }
    const night = {}; setDay(0.02);
    for (const k of ['story', 'easy', 'normal', 'hard']) { g.diff = D[k]; p.snowT = 0; p.stillT = 0; p.warm = 80; p.food = 95; p.san = 90; g.updateStats(1); night[k] = U.r4((80 - p.warm) * 240); }
    ok('v0.9.102: a night outdoors (taken as half of 480 s) costs 20 / 50 / 70 / 100 warmth on 逍遙 / 初履 / 人間 / 宗師', Math.abs(night.story - 20) < 0.01 && Math.abs(night.easy - 50) < 0.01 && Math.abs(night.normal - 70) < 0.01 && Math.abs(night.hard - 100) < 0.01, night);
    setDay(0.53); const drop = {}, gain = {};
    for (const k of ['story', 'easy', 'normal', 'hard']) { g.diff = D[k]; p.awake = 0; g.sanAcc = 0; p.sta = p.staMax; p.food = 50; p.warm = 95; p.san = 50; g.updateStats(1); drop[k] = 50 - p.san;
      g.sanAcc = 0; p.food = 95; p.warm = 95; p.sta = p.staMax; p.san = 50; g.updateStats(1); gain[k] = p.san - 50; }
    const want = (k) => 1 / 15 * g.ironDrain() * (D[k].sanK || 1) * 0.75 * (D[k].sanFast || 1);
    ok('v0.9.100: ease left to itself drains at 人間\'s old daily amount (×3/4 a second) and 15% faster still except on 逍遙 (about one point per 17 s; 逍遙 one per 40 s)', g.paceK() === 0.75 && ['story', 'easy', 'normal', 'hard'].every(k => Math.abs(drop[k] - want(k)) < 1e-4) && D.story.sanFast === 1 && D.easy.sanFast === 1.15 && D.hard.sanFast === 1.15, drop);
    ok('v0.9.100: …and settles back at the same pace on every difficulty (×3/4 a second)', gain.normal > 0 && Math.abs(gain.easy - gain.normal) < 1e-6 && Math.abs(gain.hard - gain.normal) < 1e-6 && Math.abs(gain.story - gain.normal) < 1e-6, gain);
    ok('v0.9.100: lamp-hat candles, torches, fuel and rain on lamps still count in seconds (500 / 180 / coal 150; rain chance as the difficulty says)', G.ITEMS['燈帽'].fuel === 500 && g.fuelOf('煤') === 150 && w.rainLampP === d0.lampP && !('fuelK' in w), [G.ITEMS['燈帽'].fuel, g.fuelOf('煤'), w.rainLampP]);
    g.diff = d0; g.wornWarm = ww; g.torchLit = tl; for (const [x, y, c] of area) w.set(x, y, c);
    p.food = kp.food; p.warm = kp.warm; p.san = kp.san; p.sta = kp.sta; p.meal = kp.meal; w.time = kp.t; p.snowT = kp.snowT; p.stillT = kp.stillT; p.awake = kp.awake; p.caveK = kp.caveK; }
  // ============ v0.9.103 龍虎榜（使用者定）：全程宗師、斃共工的那一刻停錶；用時是世界在走的時間，讀檔不倒轉 ============
  { const D = XIEYI.DIFF, d0 = g.diff, kp = { clock: g.clock, no: g.lhbNo, rec: g.lhbRec, ho: p.hardOnly, low: p.lowDiff, last: g.last, paused: g.paused, test: g.test }, lhb0 = localStorage.getItem('xieyi.lhb');
    localStorage.removeItem('xieyi.lhb'); g.test = false;
    const step = (ts) => { const up = g.update; g.update = () => {}; try { g.last = ts - 50; g.frameStep(ts); } finally { g.update = up; } };   // 只看時鐘：這一幀不跑世界（不然人站的地方會觸發登島取名之類）
    g.clock = 100; g.paused = false; step(1050); const run1 = g.clock;
    g.paused = true; step(2050); const held = g.clock; g.paused = false;
    ok('v0.9.103: the board\'s clock runs only while the world runs (here +0.05 s for a frame); paused, it stands still', Math.abs(run1 - 100.05) < 1e-6 && held === run1, [run1, held]);
    g.diff = D.normal; p.hardOnly = false; p.lowDiff = 'normal'; const whyN = g.lhbWhy(), lineN = g.lhbLine();
    g.diff = D.hard; p.lowDiff = 'story'; const lineS = g.lhbLine();
    p.hardOnly = true; p.lowDiff = 'hard'; g.lhbNo = 'carry'; const whyC = g.lhbWhy(); g.lhbNo = '';
    const keepC = g.clock; g.clock = null; const whyO = g.lhbWhy(); g.clock = keepC;
    g.test = true; const whyT = g.lhbWhy(); g.test = false;
    const okNow = g.lhbWhy(), line = g.lhbLine();
    ok('v0.9.104: every difficulty is timed now — a game goes on the board of the lowest difficulty it has been played on (人間 here; switched down to 逍遙 once, it is the 逍遙 board even on 宗師); still not a carried-over game, a pre-v0.9.103 game or a test slot', whyN === '' && /記在人間榜/.test(lineN) && /記在逍遙榜/.test(lineS) && /渡海/.test(whyC) && /v0\.9\.103/.test(whyO) && /測試格/.test(whyT) && okNow === '' && /^龍虎榜計時 1:40（記在宗師榜/.test(line), [whyN, lineN, lineS, whyC, whyO, whyT, okNow, line]);
    g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))), clk = LHB.clockOf(g.gid);
    ok('v0.9.103: the save carries the clock, and the board remembers the longest this game has run (so loading an older save cannot turn it back)', Math.abs(sv.clock - 100.05) < 1e-6 && Math.abs(clk - 100.05) < 1e-6 && sv.lhb === undefined, [sv.clock, clk]);
    LHB.add({ gid: 'other-1', seed: 5, t: 50, day: 30, at: 1 }); LHB.add({ gid: 'other-2', seed: 6, t: 9000, day: 90, at: 2 });
    g.clock = 3725.4; g.togglePause(); const pl = document.getElementById('pause-lhb'), plT = pl.textContent, plOn = !pl.classList.contains('hidden'); g.togglePause();
    ok('v0.9.103: the pause panel shows the running clock on a 宗師 game (1:02:05)', plOn && /龍虎榜計時 1:02:05/.test(plT), plT);
    // 斃共工：入榜、停錶、回顧有一列
    const z = g.bossZone('共工'), E = g.ents, ents0 = E.list.slice(), keep = { x: p.x, y: p.y }, sv0 = { bosses: p.bosses, trophies: p.trophies, feats: p.feats, gold: p.gold, codex: p.codex, cour: p.cour, azure: p.azure, bai: p.bai, zhu: p.zhu, gongLost: p.gongLost, jingFor: p.jingFor, scrolls: p.scrolls, xuanjia: p.xuanjia, pav: p.pavilion, key2: p.key2, stele: p.gongStele };
    p.x = p.rx = z.x + 20; p.y = p.ry = z.y; E.px = p.x; E.py = p.y; p.sailing = false; p.swimming = false; p.fight = null; p.bosses = {}; p.trophies = {}; p.feats = []; p.gongLost = undefined;
    const stub = { pav: g.placePavilion, key: g.grantKey, stele: g.placePillarStele }; g.placePavilion = () => null; g.grantKey = () => {}; g.placePillarStele = () => {};   // 亭、鑰、碑不在這裡立（別的測試要用）
    const ups = [], steam0 = window.XIEYI_STEAM; window.XIEYI_STEAM = { lbUpload: (...a) => ups.push(a) };   // 假的 Steam 橋：只收上傳
    g.startFight('共工', 'none'); const e = g.bossEnt(); e.hp = 1; document.getElementById('toasts').innerHTML = ''; g.kill(e); g.placePavilion = stub.pav; g.grantKey = stub.key; g.placePillarStele = stub.stele;
    if (steam0 === undefined) delete window.XIEYI_STEAM; else window.XIEYI_STEAM = steam0;
    const rec = g.lhbRec, toast = document.getElementById('toasts').textContent, list = LHB.list().map(r => r.gid + ':' + r.t), c1 = g.clock; step(3050); const c2 = g.clock;
    const recap = g.recapHtml(), sv2 = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
    ok('v0.9.103: slaying 共工 puts the game on the board (2nd on the 宗師 board here, behind a faster one) with its time and day; a toast says so; the clock stops', !!rec && rec.rank === 2 && rec.d === 'hard' && Math.abs(rec.t - 3725.4) < 1e-6 && rec.day === g.day() && list[1] === g.gid + ':3725.4' && /龍虎榜/.test(toast) && /宗師榜第 2 名/.test(toast) && /1:02:05/.test(toast) && c1 === c2 && sv2.lhb && sv2.lhb.rank === 2 && sv2.lhb.d === 'hard', [rec, list, toast.slice(0, 120), c1, c2]);
    ok('v0.9.104: …and, on the desktop with Steam, the same moment is sent to the Steam world board CLEAR_HARD in milliseconds with day, 服, solo and island', ups.length === 1 && ups[0][0] === 'CLEAR_HARD' && ups[0][1] === 3725400 && ups[0][2][0] === g.day() && ups[0][2].length === 4 && ups[0][2][3] === (g.seed | 0), ups);
    ok('v0.9.103: the recap at the vow has a 龍虎榜 row (board, time, day, rank now)', /<th>龍虎榜<\/th><td>宗師榜 · 用時 1:02:05 · 第 \d+ 日 · 第 2 名/.test(recap), recap.slice(0, 400));
    { const r2 = LHB.add({ gid: g.gid, seed: 1, t: 10, day: 1, at: 9 }), first = LHB.list().find(r => r.gid === g.gid);
      ok('v0.9.103: one game goes on the board once — slaying 共工 again from an older save does not replace the first time', r2 === 2 && Math.abs(first.t - 3725.4) < 1e-6, [r2, first]); }
    { const m = JSON.parse(JSON.stringify(LHB.merge({ v: 1, runs: [{ gid: 'x', t: 300, day: 9, at: 5 }], clk: { x: [300, 5], y: [40, 1] } }, { v: 1, runs: [{ gid: 'z', t: 200, day: 8, at: 6 }, { gid: 'x', t: 250, day: 9, at: 7 }], clk: { y: [80, 2] } })));
      ok('v0.9.103: two copies of the board (e.g. from Steam Cloud) merge — both games kept, the same game keeps its first record, clocks take the longer', m.runs.map(r => r.gid + r.t).join() === 'z200,x300' && m.clk.y[0] === 80 && m.clk.x[0] === 300, m); }
    { for (let i = 0; i < 12; i++) LHB.add({ d: 'easy', gid: 'e' + i, seed: i, t: 1000 + i, day: 9, at: 100 + i }); const easy = LHB.list('easy'), hard = LHB.list('hard'), r0 = LHB.rankOf('e0');
      ok('v0.9.104: four boards, one per difficulty, each keeping its own top ten (twelve 初履 runs leave ten there and the 宗師 board as it was)', easy.length === 10 && easy[0].gid === 'e0' && easy.every(r => r.d === 'easy') && hard.length === 3 && hard.every(r => r.d === 'hard') && r0 === 1 && !LHB.list('story').length, [easy.length, hard.length, r0]); }
    { const ups = [], steam0 = window.XIEYI_STEAM; window.XIEYI_STEAM = { lbUpload: (...a) => ups.push(a), state: () => 'on' }; const n = LHB.sync(); window.XIEYI_STEAM = { lbUpload: (...a) => ups.push(a), state: () => 'no-steam' }; const n2 = LHB.sync(); if (steam0 === undefined) delete window.XIEYI_STEAM; else window.XIEYI_STEAM = steam0;
      ok('v0.9.104: opening the game with Steam running re-sends the fastest run of each board (Steam keeps the best), nothing when Steam is off', n === 2 && ups.length === 2 && ups.map(u => u[0]).sort().join() === 'CLEAR_EASY,CLEAR_HARD' && ups.find(u => u[0] === 'CLEAR_EASY')[1] === 1000000 && n2 === 0, ups); }
    ok('v0.9.103: times read as h:mm:ss (m:ss under an hour)', LHB.fmt(65) === '1:05' && LHB.fmt(3725.9) === '1:02:05' && LHB.fmt(0) === '0:00', [LHB.fmt(65), LHB.fmt(3725.9)]);
    E.list = ents0; p.fight = null; p.inBoss = {}; g.mud = new Map(); g.burns = []; g.bossSig = null; g.bossZero = null; p.x = p.rx = keep.x; p.y = p.ry = keep.y; E.px = p.x; E.py = p.y;
    p.bosses = sv0.bosses; p.trophies = sv0.trophies; p.feats = sv0.feats; p.gold = sv0.gold; p.codex = sv0.codex; p.cour = sv0.cour; p.azure = sv0.azure; p.bai = sv0.bai; p.zhu = sv0.zhu; p.gongLost = sv0.gongLost; p.jingFor = sv0.jingFor; p.scrolls = sv0.scrolls; p.xuanjia = sv0.xuanjia; p.pavilion = sv0.pav; p.key2 = sv0.key2; p.gongStele = sv0.stele; g.courSig = '';
    g.diff = d0; g.clock = kp.clock; g.lhbNo = kp.no; g.lhbRec = kp.rec; p.hardOnly = kp.ho; p.lowDiff = kp.low; g.paused = kp.paused; g.test = kp.test; g.last = kp.last;
    ok('v0.9.103: the board tests leave no name box or pause behind', !g.naming && !g.userPaused, [!!g.naming, g.userPaused]);
    if (lhb0 == null) localStorage.removeItem('xieyi.lhb'); else localStorage.setItem('xieyi.lhb', lhb0); g.save(); }
  // ============ v0.9.105 使用者定：渡海要先問一聲（按兩次才渡） ============
  { const keepCrossed = p.crossed, c0 = localStorage.getItem('xieyi.carry'), k0 = localStorage.getItem('xieyi.carry.clk'); g.crossSea();
    const v = document.getElementById('voyage'), b = document.getElementById('voyage-new'), w = document.getElementById('voyage-warn');
    const shown = !v.classList.contains('hidden'), t0 = b.textContent; b.click(); const armed = b.textContent, red = b.classList.contains('armed'), warn = w.classList.contains('hidden') ? '' : w.textContent, carried = localStorage.getItem('xieyi.carry'), clk = localStorage.getItem('xieyi.carry.clk');
    document.getElementById('voyage-back').click(); const back = { hidden: v.classList.contains('hidden'), txt: b.textContent, warnHidden: w.classList.contains('hidden'), arm: !!g.voyArm, paused: g.paused };
    p.crossed = keepCrossed;
    ok('v0.9.105 (user): sailing off the paper asks first — the first press of 再來一座島 only turns red and says what stays behind (the island, the save) and what comes along (courage, the 龍虎榜 clock); 回頭 cancels it', shown && t0 === '再來一座島' && /確定渡海/.test(armed) && red && /回不來/.test(warn) && /存檔也會清掉/.test(warn) && /龍虎榜的錶接著走/.test(warn) && carried === c0 && clk === k0 && back.hidden && back.txt === '再來一座島' && back.warnHidden && !back.arm && !back.paused, [t0, armed, warn.slice(0, 60), back]); }
  // ============ v0.6.10：魚多八成、鷹多兩成五 ============
  { const r0 = Math.random; Math.random = () => 0.99; const lo = g.ents.spawnCaps(false, 1); Math.random = () => 0.01; const hi = g.ents.spawnCaps(false, 1); Math.random = r0;
    let fs = 0, es = 0; for (let i = 0; i < 4000; i++) { const c = g.ents.spawnCaps(false, 1); fs += c['魚']; es += c['鷹']; }
    ok('v0.6.10: nearby fish cap 8 → 14.4 on average (14 or 15), eagles 2 → 2.5 (2 or 3)', lo['魚'] === 14 && hi['魚'] === 15 && lo['鷹'] === 2 && hi['鷹'] === 3 && Math.abs(fs / 4000 - 14.4) < 0.06 && Math.abs(es / 4000 - 2.5) < 0.06, [fs / 4000, es / 4000]); }
  // ============ v0.6.9／v0.6.10：製作欄各欄每列對齊（v0.6.10 拿掉衍生樹，品名全在同一欄） ============
  { g.addItem('燈帽', 1); g.toggleCraft(); g.craftCat = '全部'; g.buildCraft(); await sleep(60);
    const rows = [...document.querySelectorAll('#craft-list .recipe')], info = rows.map(r => ({ x: Math.round(r.querySelector('b').getBoundingClientRect().left), sta: Math.round(r.querySelector('.sta').getBoundingClientRect().left), choose: r.classList.contains('choose'), btn: Math.round(r.querySelector('.btns').getBoundingClientRect().left) }));
    ok('v0.6.10: every item name starts in the same column (1 and 10 alike), no level indents', rows.length === G.RECIPES.length && new Set(info.map(r => r.x)).size === 1, [...new Set(info.map(r => r.x))]);
    ok('v0.6.9: the stamina and button columns line up on every row (a wider 翻新 button no longer pushes them)', new Set(info.map(r => r.sta)).size === 1 && new Set(info.filter(r => !r.choose).map(r => r.btn)).size === 1, [[...new Set(info.map(r => r.sta))], [...new Set(info.filter(r => !r.choose).map(r => r.btn))]]);
    ok('v0.6.9: the forge rows are named for what they make', G.RECIPES.find(r => r.id === 'forge').title === '鍛鋼具' && G.RECIPES.find(r => r.id === 'forgew').title === '鍛鎢鋼具');
    g.toggleCraft(); g.removeItem('燈帽', 9); }
  // ============ v0.6.9：光是從燈芯射出去的線，碰到牆角斜斜地切開，不是一格一格的方塊 ============
  { const R = g.renderer, lx = p.x - 30, ly = p.y - 30; for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) w.set(lx + dx, ly + dy, '草');
    for (let dx = -1; dx <= 1; dx++) w.set(lx + dx, ly - 2, '磚');
    const sh = R.lightShape(w, lx + 0.5, ly + 0.5, 6);
    const inside = (x, y) => { const pl = sh.poly; let c = false; for (let i = 0, j = pl.length - 2; i < pl.length; j = i, i += 2) { const xi = pl[i], yi = pl[i + 1], xj = pl[j], yj = pl[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    const behind = inside(lx + 0.5, ly - 3.5), pastEnd = inside(lx + 5.5, ly - 3.5), near = inside(lx + 0.5, ly + 2.5), split = !inside(lx + 4.05, ly - 3.2) && inside(lx + 4.6, ly - 3.2);   // 斜邊從牆的右下角 45° 射出去：在 lx+4.2 處把同一格切開
    ok('v0.6.9: a lamp\'s light is a polygon cast from the wick: right behind a wall is dark, past the wall\'s end the slanting ray gets through', !!sh && sh.poly.length > 16 && !behind && pastEnd && near && sh.walls.length >= 6, [behind, pastEnd, near, sh && sh.walls.length]);
    ok('…and the shadow edge runs on the slant from the wall\'s corner, cutting through a tile rather than along tile lines', split, [inside(lx + 4.05, ly - 3.2), inside(lx + 4.6, ly - 3.2)]);
    const again = R.lightShape(w, lx + 0.5, ly + 0.5, 6); w.set(lx + 5, ly + 5, '石'); const fresh = R.lightShape(w, lx + 0.5, ly + 0.5, 6);
    ok('…cached until the ground changes', again === sh && fresh !== sh);
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) w.set(lx + dx, ly + dy, w.base(lx + dx, ly + dy)); }
  // ============ v0.9.52：擋光的字墊實底；窗被照到就整格亮（不再被旁邊的磚角投出一塊黑） ============
  { const R = g.renderer, lx = p.x - 30, ly = p.y - 30; for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) w.set(lx + dx, ly + dy, '草');
    for (let dx = -3; dx <= 3; dx++) w.set(lx + dx, ly - 2, dx === 2 ? '窗' : '磚');
    const sh = R.lightShape(w, lx + 0.5, ly + 0.5, 6), walls = []; for (let i = 0; sh && i < sh.walls.length; i += 2) walls.push(sh.walls[i] + ',' + sh.walls[i + 1]);
    const inside = (x, y) => { const pl = sh.poly; let c = false; for (let i = 0, j = pl.length - 2; i < pl.length; j = i, i += 2) { const xi = pl[i], yi = pl[i + 1], xj = pl[j], yj = pl[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    const shade = !inside(lx + 2.15, ly - 1.7), lit = inside(lx + 2.85, ly - 1.2);   // 窗格的左上半：從燈芯看過去被左邊那塊磚的角遮住；右下半照得到
    ok('v0.9.55: a window is lit only where the rays reach — the brick beside it casts a real shadow edge across the window tile (no more whole-tile lighting); the brick facing the lamp is listed for the night glow, the window is not', shade && lit && !sh.rects && walls.includes((lx + 1) + ',' + (ly - 2)) && !walls.includes((lx + 2) + ',' + (ly - 2)), { shade, lit, walls: walls.length });
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) w.set(lx + dx, ly + dy, w.base(lx + dx, ly + dy));
    const t0 = w.time, D = XIEYI.DAY; w.time = Math.floor(w.time / D) * D + D * 0.5; g.sunC = null;
    const cells = [['磚', [220, 194, 162]], ['甓', [200, 207, 212]], ['墟', [210, 207, 201]], ['門', null]], keep = [];
    for (let i = 0; i < cells.length; i++) { const x = p.x - 3 + i * 2, y = p.y - 3; keep.push([x, y, w.get(x, y)]); w.set(x, y, cells[i][0]); }
    keep.push([p.x - 3, p.y - 1, w.get(p.x - 3, p.y - 1)]); w.set(p.x - 3, p.y - 1, '白');   // 比對用的紙：白紙不畫字（原本用草，量的那一點有時落在草字的暈上、偏暗）
    const fx0 = g.fx, el0 = g.ents.list, rain0 = w.rainUntil; g.fx = []; g.ents.list = el0.filter(e => Math.abs(e.x - p.x) > 8 || Math.abs(e.y - p.y) > 8); w.rainUntil = 0; const veil0 = [R.rainA, R.snowA]; R.rainA = 0; R.snowA = 0;   // v0.9.99：前面剛下過雨，雨幕還沒淡完（這一幀 dt 是 0，不會淡）整個畫面暗一成，量色前一起歸零；v0.9.68：量色前拿開飄字（「鹿呦 +1」飄過量的那一點會變藍黑）與附近的生靈
    R.camX = p.rx + 0.5; R.camY = p.ry + 0.5; R.draw(g, 0, performance.now() / 1000);
    const T = R.tile, ox = R.w / 2 - R.camX * T, oy = R.h / 2 - R.camY * T, cv = document.getElementById('world'), cx2 = cv.getContext('2d'), dpr = R.dpr;
    // v0.9.77：量四個角取中位數（原本只量左上角一點：雨絲之類畫在上面的東西剛好劃過那一點，就差了五十）
    const one = (x, y, fx, fy) => { const d = cx2.getImageData(Math.round((ox + x * T + T * fx) * dpr), Math.round((oy + y * T + T * fy) * dpr), 1, 1).data; return [d[0], d[1], d[2]]; };
    const at = (x, y) => { const pts = [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].map(([fx, fy]) => one(x, y, fx, fy)); return [0, 1, 2].map(k => { const v = pts.map(q => q[k]).sort((a, b) => a - b); return Math.round((v[1] + v[2]) / 2); }); };
    const got = cells.map((c, i) => at(p.x - 3 + i * 2, p.y - 3)), paper = at(p.x - 3, p.y - 1); g.fx = fx0.concat(g.fx); g.ents.list = el0; w.rainUntil = rain0; R.rainA = veil0[0]; R.snowA = veil0[1];
    const near = (a, b) => a.every((v, k) => Math.abs(v - b[k]) <= 18);
    ok('v0.9.52: 磚 甓 墟 — the tiles that block light — sit on a solid base (light brown, blue-grey, grey), so they read as blocks, not as words on lit paper', cells.every((c, i) => !c[1] || c[0] === '墟' || near(got[i], c[1])) && !near(paper, cells[0][1]), [got, paper]);   // 墟的角 v0.9.54 起崩掉了，底色由 v0.9.54 那一項照整格量
    ok('v0.9.53: a door has no block under it — it is drawn like a window, on the bare paper', near(got[3], paper), [got[3], paper]);
    for (const [x, y, ch] of keep) w.set(x, y, ch); w.time = t0; g.sunC = null; }
  // ============ v0.9.54：擋光的格子只亮朝光的那一半（轉角在屋裡亮四分之一）；墟的邊殘破 ============
  { const R = g.renderer, lx = p.x - 30, ly = p.y - 30; w.rainUntil = 0; w.nextRainAt = w.time + 1e9; w.hail = null; R.rainA = 0; R.snowA = 0; R.hailA = 0; p.caveK = 0; w.fogs.clear(); w.fogCells.clear(); g.fx.length = 0;   // v0.9.62：天然的雨（真隨機）與洞窟的暗會蓋在量的像素上，先拿開（原本約一成時好時壞）
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) w.set(lx + dx, ly + dy, '草');
    for (let dx = -4; dx <= 4; dx++) w.set(lx + dx, ly - 3, dx === 2 ? '窗' : '磚');   // 燈北邊一道磚，中間一扇窗
    for (let dy = -2; dy <= 2; dy++) w.set(lx - 4, ly + dy, '磚');   // 西邊一道磚，跟北牆接成屋裡的轉角
    w.set(lx + 1, ly - 4, '磚');   // 北牆後面再一塊磚：被前面那塊擋住，不朝燈
    const sh = R.lightShape(w, lx + 0.5, ly + 0.5, 7), walls = []; for (let i = 0; sh && i < sh.walls.length; i += 2) walls.push(sh.walls[i] + ',' + sh.walls[i + 1]);
    const has = (x, y) => walls.includes(x + ',' + y);
    ok('v0.9.55: the bricks facing the lamp are the ones whose glyphs glow at night — the north wall, the west wall, the inside corner (lit only across its corner); not a brick hidden behind another, not the window', has(lx + 1, ly - 3) && has(lx - 4, ly + 1) && has(lx - 4, ly - 3) && !has(lx + 1, ly - 4) && !has(lx + 2, ly - 3) && !sh.rects, walls.length);
    w.set(lx + 1, ly - 4, '草'); const lamp2 = R.lightShape(w, lx + 1.5, ly - 4.5, 4), back = []; for (let i = 0; lamp2 && i < lamp2.walls.length; i += 2) back.push(lamp2.walls[i] + ',' + lamp2.walls[i + 1]);
    ok('…a lamp on the other side of the same wall makes the same brick glow from that side too', back.includes((lx + 1) + ',' + (ly - 3)), back);
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) w.set(lx + dx, ly + dy, w.base(lx + dx, ly + dy));
    const t0 = w.time, D = XIEYI.DAY; w.time = Math.floor(w.time / D) * D + D * 0.5; g.sunC = null;
    const keep = [], ents0 = g.ents.list; g.ents.list = [];   // 身邊的生靈（跟著的鷹之類）先請開，免得蓋到要量的那幾點
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) { keep.push([p.x - 3 + i, p.y - 3 + j, w.get(p.x - 3 + i, p.y - 3 + j)]); w.set(p.x - 3 + i, p.y - 3 + j, '草'); }
    for (const [x, y, ch] of [[p.x - 3, p.y - 3, '墟'], [p.x + 1, p.y - 3, '磚'], [p.x + 2, p.y - 3, '墟'], [p.x - 3, p.y - 1, '草'], [p.x + 3, p.y - 3, '草']]) { keep.push([x, y, w.get(x, y)]); w.set(x, y, ch); }
    R.camX = p.rx + 0.5; R.camY = p.ry + 0.5; R.draw(g, 0, performance.now() / 1000);
    const T = R.tile, ox = R.w / 2 - R.camX * T, oy = R.h / 2 - R.camY * T, cv = document.getElementById('world'), cx2 = cv.getContext('2d'), dpr = R.dpr;
    const at = (x, y, fx, fy) => { const d = cx2.getImageData(Math.round((ox + (x + fx) * T) * dpr), Math.round((oy + (y + fy) * T) * dpr), 1, 1).data; return [d[0], d[1], d[2]]; };
    const ruin = [210, 207, 201], near = (a, b) => a.every((v, k) => Math.abs(v - b[k]) <= 18), paper = at(p.x - 3, p.y - 1, 0.12, 0.12);
    const lone = [at(p.x - 3, p.y - 3, 0.025, 0.025), at(p.x - 3, p.y - 3, 0.975, 0.025), at(p.x - 3, p.y - 3, 0.025, 0.975), at(p.x - 3, p.y - 3, 0.975, 0.975)];
    const S = Math.round(T * dpr), img = cx2.getImageData(Math.round((ox + (p.x - 3) * T) * dpr), Math.round((oy + (p.y - 3) * T) * dpr), S, S).data; let fill = 0; for (let i = 0; i < img.length; i += 4) if (near([img[i], img[i + 1], img[i + 2]], ruin)) fill++;
    const share = fill / (S * S), joined = [0.2, 0.35, 0.5, 0.65, 0.8].map(fy => at(p.x + 2, p.y - 3, 0.06, fy));   // 挨著磚的那一邊：直的，貼到格子邊
    const ref = [0, 1, 2].map(k => joined.reduce((a, c) => a + c[k], 0) / joined.length), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);   // 同一張圖上量到的墟底（挨著磚那一邊，直的）
    ok('v0.9.54: a lone 墟 has its corners broken off (the four corner pixels are nearer the paper than the 墟 base) but is mostly solid; the side against a brick stays straight', lone.every(c => dist(c, paper) < dist(c, ref)) && share > 0.35 && joined.every(c => near(c, ruin)), [lone, share, joined, paper]);
    for (const [x, y, ch] of keep.reverse()) w.set(x, y, ch); g.ents.list = ents0; w.time = t0; g.sunC = null; }
  // ============ v0.9.55：夜裡擋光的字塊底不亮（跟夜色一樣）；v0.9.56：只有被燈照著的換成發光字，全畫面同時照晨昏慢慢變亮、慢慢變暗（換字，不疊字） ============
  { const R = g.renderer, t0 = w.time, D = XIEYI.DAY, keep = [], ents0 = g.ents.list, pl0 = g.playerLight, tl0 = g.torchLit, ck0 = p.caveK, ink = G.DB['磚'].ink;
    g.ents.list = []; g.playerLight = () => 0; g.torchLit = () => false; p.caveK = 0;   // 畫面裡只留一盞燈：人身上的光、生靈、洞窟的暗都先拿開
    w.rainUntil = 0; w.nextRainAt = w.time + 1e9; w.hail = null; R.rainA = 0; R.snowA = 0; R.hailA = 0; p.caveK = 0; w.fogs.clear(); w.fogCells.clear(); g.fx.length = 0;   // v0.9.62：天然的雨（真隨機）與洞窟的暗會蓋在量的像素上，先拿開（原本約一成時好時壞）
    const put = (x, y, ch) => { keep.push([x, y, w.get(x, y)]); w.set(x, y, ch); };
    for (let dy = -12; dy <= 12; dy++) for (let dx = -18; dx <= 18; dx++) if (dx || dy) put(p.x + dx, p.y + dy, '草');
    put(p.x + 4, p.y + 1, '燈'); put(p.x + 4, p.y - 1, '磚'); put(p.x - 6, p.y - 5, '磚');   // 燈北邊兩格一塊磚；遠處一塊照不到的磚
    const T = R.tile, dpr = R.dpr, cv = document.getElementById('world'), cx2 = cv.getContext('2d'), dg = R.drawGlyph;
    const draw = (f) => { const calls = []; w.time = Math.floor(t0 / D) * D + f * D; g.sunC = null; R.wallOn = null; R.drawGlyph = function (ch, color, px, py, size, rot, alpha) { if (ch === '磚') calls.push([px, py, size, rot || 0, color, alpha === undefined ? 1 : alpha]); return dg.apply(this, arguments); };
      R.camX = p.rx + 0.5; R.camY = p.ry + 0.5; R.draw(g, 0, performance.now() / 1000); R.drawGlyph = dg; return calls; };
    const nightCalls = draw(0.02), nightDark = g.viewDark();
    const ox = R.w / 2 - R.camX * T, oy = R.h / 2 - R.camY * T, S = Math.round(T * dpr), lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const stat = (x, y) => { const d = cx2.getImageData(Math.round((ox + x * T) * dpr), Math.round((oy + y * T) * dpr), S, S).data; let mx = 0; for (let i = 0; i < d.length; i += 4) mx = Math.max(mx, lum(d, i)); const c = Math.round(S * 0.08), m = Math.round(S * 0.18), v = []; for (let yy = m; yy < S - m; yy++) for (let xx = m; xx < S - m; xx++) v.push(lum(d, (yy * S + xx) * 4)); v.sort((a, b) => a - b); const hi = v[Math.floor(v.length * 0.97)]; return { mx, hi, base: lum(d, (c * S + c) * 4) }; };
    const near = stat(p.x + 4, p.y - 1), far = stat(p.x - 6, p.y - 5), nearCx = ox + (p.x + 4) * T + T / 2;
    const mine = nightCalls.filter(c => Math.abs(c[0] - nearCx) < T / 2), other = nightCalls.filter(c => Math.abs(c[0] - nearCx) >= T / 2), glowy = (c) => c[4] !== ink && /^rgb\(/.test(c[4]);
    ok('v0.9.55: at night a brick facing a lamp has no lit base — its tile is as dark as a brick far from any light; the light falls only on the ground around it', nightDark > 0.6 && Math.abs(near.base - far.base) <= 12, { near: Math.round(near.base), far: Math.round(far.base), nightDark });
    ok('…at night only the brick a lamp reaches turns into a glowing glyph, drawn once in the same spot (not laid over the ink one); the brick no lamp reaches stays an ink glyph all night (v0.9.56); the lit one\'s glyph is the brighter', mine.length === 1 && other.length === 1 && glowy(mine[0]) && other[0][4] === ink && near.hi > far.hi + 25, { mine: mine.length, other: other.length, otherColor: other[0] && other[0][4], nearGlyph: Math.round(near.hi), farGlyph: Math.round(far.hi) });   // 量字所在的中間那一塊（第 97 百分位）：整格最亮的一點常落在格邊、量到旁邊被照亮的地
    // v0.9.56：被燈照著的（整塊至少百分之一在燈的半徑裡、燈照得到那一面）全畫面同時換——照這一天的晨昏慢慢變亮、慢慢變暗；照不到的整夜墨字
    const s0 = g.sunDay(), farCx = ox + (p.x - 6) * T + T / 2, lx = p.x + 4, ly = p.y + 1; put(p.x + 3, p.y - 1, '磚');   // 燈北邊再一塊磚：兩塊同時換
    const Lof = (x, y) => { const a = R.wallPos.get(x + ',' + y); return a ? (a[7] || 0) : 0; };   // 白天不記（還是墨字）＝ 0
    const look = (f) => { const c = draw(f), side = (cx0) => c.filter(q => Math.abs(q[0] - cx0) < T / 2), one = (l) => { const i = l.find(q => q[4] === ink), gl = l.filter(glowy).pop(); return { ink: i ? i[5] : 0, glow: gl ? gl[5] : 0, same: l.length < 2 || l.every(q => Math.abs(q[0] - l[0][0]) < 0.01 && Math.abs(q[1] - l[0][1]) < 0.01 && q[2] === l[0][2] && q[3] === l[0][3]) }; };
      return { near: one(side(nearCx)), far: one(side(farCx)), Ln: Lof(lx, ly - 2), L2: Lof(lx - 1, ly - 2), Lf: Lof(p.x - 6, p.y - 5) }; };
    const eve = [-0.01, 0.006, 0.016, 0.022, 0.025, 0.028, 0.034, 0.044, 0.06].map(d => look(s0.dusk + d)), morn = [-0.06, -0.044, -0.034, -0.028, -0.025, -0.022, -0.016, -0.006, 0.01].map(d => look(s0.dawn + d));
    const up = (l) => l.every((v, i) => i === 0 || v >= l[i - 1] - 1e-9) && l[l.length - 1] > l[0], down = (l) => up(l.slice().reverse());
    const LE = eve.map(v => v.Ln), LM = morn.map(v => v.Ln), last = eve.length - 1, steps = new Set(LE.map(v => v.toFixed(3))).size;
    const together = eve.concat(morn).every(v => Math.abs(v.Ln - v.L2) < 1e-9), farInk = eve.concat(morn).every(v => v.Lf === 0 && v.far.ink === 1 && v.far.glow === 0);
    ok('v0.9.56: the lit bricks all change together and slowly — from sunset the glowing state comes up over several steps (the light glyph laid over the ink one, same place, size and tilt, the ink removed once fully covered) until a while after 昏; before sunrise it goes down again and is ink by sunrise; two lit bricks are always at the same point; the brick no lamp reaches stays ink the whole time', LE[0] === 0 && eve[0].near.ink === 1 && eve[0].near.glow === 0 && LE[last] === 1 && eve[last].near.ink === 0 && eve[last].near.glow > 0 && up(LE) && down(eve.map(v => v.near.ink)) && up(eve.map(v => v.near.glow)) && steps >= 5 && down(LM) && LM[last] === 0 && morn[last].near.ink === 1 && together && farInk && eve.every(v => v.near.same), { LE: LE.map(v => +v.toFixed(2)), LM: LM.map(v => +v.toFixed(2)), steps, together, farInk });
    // v0.9.57：只要漸進變色、不要閃——照 L 一格一格畫，靠燈那塊磚字所在那一塊的亮度只往一個方向走；跟底的顏色差一直分得開（亮度跟底一樣的那一段靠半路的餘燼色）
    const gw0 = g.wallGlow, shot = (Lv) => { g.wallGlow = () => Lv; R.wallOn = null; R.camX = p.rx + 0.5; R.camY = p.ry + 0.5; R.draw(g, 0, 10); const d = cx2.getImageData(Math.round((ox + lx * T) * dpr), Math.round((oy + (ly - 2) * T) * dpr), S, S).data, v = [], px = []; const m = Math.round(S * 0.18); for (let yy = m; yy < S - m; yy++) for (let xx = m; xx < S - m; xx++) { const i = (yy * S + xx) * 4; v.push(lum(d, i)); px.push([d[i], d[i + 1], d[i + 2]]); } v.sort((a, b) => a - b); const med = [0, 1, 2].map(k => { const q = px.map(r => r[k]).sort((a, b) => a - b); return q[q.length >> 1]; }), dist = px.map(r => Math.hypot(r[0] - med[0], r[1] - med[1], r[2] - med[2])).sort((a, b) => a - b); return { hi: v[Math.floor(v.length * 0.97)], col: dist[Math.floor(dist.length * 0.97)] }; };
    w.time = Math.floor(t0 / D) * D + (s0.dusk + 0.025) * D; g.sunC = null;
    const Ls = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], shots = Ls.map(shot); g.wallGlow = gw0;
    const his = shots.map(q => Math.round(q.hi)), cols = shots.map(q => Math.round(q.col)), back = Math.max(0, ...his.map((h, i) => i ? his[i - 1] - h : 0));
    ok('…it changes colour gradually and never flashes: step by step from ink to light the brightness of the lit brick\'s glyph only goes one way (never brighter-then-darker), and its colour stays apart from its block the whole way', back <= 3 && his[his.length - 1] > his[0] && Math.min(...cols) >= 12, { his, cols, back });
    // 百分之一：整塊至少 1% 落在燈的半徑裡才算照著
    put(lx + 6, ly, '磚'); const big = [-1e9, 1e9], cv1 = R.cover(lx + 6, ly, lx + 0.5, ly + 0.5, 5.53), cv0 = R.cover(lx + 6, ly, lx + 0.5, ly + 0.5, 5.505), cvIn = R.cover(lx + 2, ly, lx + 0.5, ly + 0.5, 6), cvOut = R.cover(lx + 9, ly, lx + 0.5, ly + 0.5, 6);
    const litA = R.litWalls(g, [{ x: lx, y: ly, r: 5.53 }], big[0], big[1], big[0], big[1]).has((lx + 6) + ',' + ly), litB = R.litWalls(g, [{ x: lx, y: ly, r: 5.505 }], big[0], big[1], big[0], big[1]).has((lx + 6) + ',' + ly);
    ok('v0.9.56: a block counts as lit when at least 1% of it lies inside the lamp\'s radius (and the lamp can see that face) — a sliver of about 2.5% is enough, one well under 1% is not; fully inside is 1, fully outside 0', cv1 >= 0.01 && cv1 < 0.05 && cv0 < 0.01 && cvIn === 1 && cvOut === 0 && litA && !litB, { cv1: +cv1.toFixed(4), cv0: +cv0.toFixed(4), litA, litB });
    // 燈熄了、又點上：照著的那幾塊照 WALL_EASE 慢慢暗、慢慢亮，不是一下子
    w.time = Math.floor(t0 / D) * D + 0.02 * D; g.sunC = null; R.wallOn = null; const now = performance.now() / 1000; R.camX = p.rx + 0.5; R.camY = p.ry + 0.5; R.draw(g, 0, now); const on0 = Lof(lx, ly - 2);
    w.set(lx, ly, '草'); R.draw(g, 0.15, now); const off1 = Lof(lx, ly - 2); R.draw(g, 0.15, now); const off2 = Lof(lx, ly - 2); R.draw(g, 1, now); const off3 = Lof(lx, ly - 2);
    w.set(lx, ly, '燈'); R.draw(g, 0.15, now); const back1 = Lof(lx, ly - 2); R.draw(g, 1, now); const back2 = Lof(lx, ly - 2);
    ok('…when the lamp goes out the bricks it lit dim over a moment (about 0.6 s), and come back up the same way when it is lit again — not in one frame', on0 === 1 && off1 < 1 && off1 > off2 && off2 > 0 && off3 === 0 && back1 > 0 && back1 < 1 && back2 === 1, { on0, off1: +off1.toFixed(3), off2: +off2.toFixed(3), off3, back1: +back1.toFixed(3), back2 });
    const dayOf = (d) => { w.time = d * D + D * 0.5; g.sunC = null; return g.sunDay(); }, winter = dayOf(320), summer = dayOf(137);
    ok('v0.9.55: the change follows each day\'s own sunset and sunrise — summer\'s sunset comes later than winter\'s, so summer walls turn to dim light later in the evening', summer.dusk > winter.dusk + 0.07, { winter: +(winter.dusk * 24).toFixed(2), summer: +(summer.dusk * 24).toFixed(2) });
    for (const [x, y, ch] of keep.reverse()) w.set(x, y, ch); g.ents.list = ents0; g.playerLight = pl0; g.torchLit = tl0; p.caveK = ck0; w.time = t0; g.sunC = null; }
  // ============ v0.9.54：成就（跟著人走、跨存檔；測試格拿不到；桌面版報給 Steam、試玩不報） ============
  { const A = window.ACH, ids = A.LIST.map(a => a.id), groups = A.GROUPS.map(x => x[0]);
    ok('v0.9.54: 52 achievements, each with a unique ASCII id (the Steamworks API name), a seal character, Chinese and English name and description, in a known group', A.LIST.length === 52 && new Set(ids).size === 52 && ids.every(id => /^[A-Z0-9_]{2,20}$/.test(id)) && A.LIST.every(a => a.ch && a.ch.length === 1 && a.name && a.desc && a.en && a.enDesc && groups.indexOf(a.g) >= 0), ids.filter(id => !/^[A-Z0-9_]{2,20}$/.test(id)));
    const keepLS = localStorage.getItem(A.KEY), keepTest = g.test, keepS = window.XIEYI_STEAM, keepT = g.achT; localStorage.removeItem(A.KEY); A.reload(); g.achT = -1e9;   // v0.9.63：每兩息的補記掃描別在這幾項中間跑（紀錄清空了，一掃就把讀檔看得出的全解鎖）
    const sent = []; window.XIEYI_STEAM = { unlock: (id) => sent.push(id), sync: (l) => sent.push('sync:' + l.length) };
    g.achQ.length = 0; g.achShowing = false; document.getElementById('achpops').innerHTML = '';   // 先前的測試解鎖、還排著的通知清掉
    g.test = true; const inTest = g.ach('KILN'); g.test = keepTest;
    const first = g.ach('KILN'), again = g.ach('KILN'); await sleep(80);
    const rec = JSON.parse(localStorage.getItem(A.KEY) || '{}'), pop = document.getElementById('achpops').textContent;
    ok('v0.9.54: an unlock is kept per person (xieyi.ach, with the day and difficulty), pops up once, and is told to Steam; a test slot earns nothing', !inTest && first && !again && rec.got && rec.got.KILN && rec.got.KILN.day === g.day() && rec.got.KILN.diff === g.diff.key && /埏埴/.test(pop) && sent.join() === 'KILN', { inTest, first, again, sent, pop: pop.slice(0, 40) });
    const sv = window.XIEYI_SERVER, keepDemo = sv.demo; sv.demo = { nights: 13 }; A.unlock('PILL', {}); const synced = A.sync(); sv.demo = keepDemo;
    ok('…the demo keeps its unlocks on this machine but tells Steam nothing (the demo is its own App); the full game reports everything it holds on start', sent.join() === 'KILN' && synced === 0 && A.has('PILL') && A.sync() === 2 && sent[1] === 'sync:2', sent);
    const keepB = p.bosses, keepF = p.feats, keepW = p.wish, keepG = p.gold;
    p.bosses = { '修蛇': { diff: 'hard', solo: true, day: 9, jing: false } }; p.feats = [{ id: '修蛇', text: '斷修蛇 · 宗師 · 獨力 · 無經', day: 9 }]; p.wish = { day: 4 };
    const got = g.achScan();
    ok('v0.9.54: what a save already shows is credited when it is read (a boss slain alone without its scroll, a vow made), and not twice', ['XIUSHE', 'SOLO', 'NOJING', 'WISH'].every(id => got.indexOf(id) >= 0) && !got.includes('FENGXI') && !g.achScan().length, got);
    const veilBefore = A.html(); p.gold = true; g.achScan(); const veilAfter = A.html();
    ok('…hidden ones read ？？？ until earned, then show their name', !/服了？服了！/.test(veilBefore) && /？？？/.test(veilBefore) && /服了？服了！/.test(veilAfter), veilAfter.length);
    ok('v0.9.58: a hidden one not yet earned carries its small hint (始終如一／黃雀在後／不測風雲 — v0.9.60 the last two made subtler), and the hint goes once the real line shows', /始終如一，不假外力/.test(veilBefore) && /螳螂捕蟬，黃雀在後/.test(veilBefore) && /天有不測風雲/.test(veilBefore) && !/別趕盡殺絕|別急著躲/.test(veilBefore) && !/始終如一，不假外力/.test(veilAfter) && /從頭到尾宗師/.test(veilAfter), veilBefore.length);
    p.bosses = keepB; p.feats = keepF; p.wish = keepW; p.gold = keepG;
    g.journalTab = 'ach'; g.toggleJournal(); await sleep(40);
    const jt = document.getElementById('journal-tabs').textContent, jb = document.getElementById('journal-body').textContent; g.toggleJournal(); g.journalTab = 'see';
    ok('v0.9.54: the journal has an 成就 page (always there) listing every group and what has been earned; the start page has an 成就 button', /成就（\d+／52）/.test(jt) && /初入紙中/.test(jb) && /大魔王/.test(jb) && /埏埴/.test(jb) && !!document.getElementById('btn-ach'), jt);
    const e0 = { x: p.x + 2, y: p.y }; g.ghostBurned(e0); const bolt0 = p.hp; p.hp = 100; g.boltStrike(p.x, p.y); const boltOk = !p.dead && A.has('BOLT'); p.hp = bolt0;
    ok('v0.9.54: events unlock on the spot: a wraith burnt by a lamp (燭幽), a lightning strike survived (雷擊不死, hidden)', A.has('GHOST') && boltOk, { ghost: A.has('GHOST'), boltOk });
    window.XIEYI_STEAM = keepS; if (keepLS === null) localStorage.removeItem(A.KEY); else localStorage.setItem(A.KEY, keepLS); A.reload(); g.achQ.length = 0; g.achT = keepT || 0; }
  // ============ v0.9.59：不寐（第四日起罰、每日加一倍到五倍、頭三日不算、戰中四成、打盹）、方舟上的床、陸上慢一成、小印畫成圖 ============
  { const D = window.XIEYI.DAY, t0 = w.time, keepTest = g.test, keepAw = p.awake, keepTr = p.trial, keepF = p.fight, keepX = p.x, keepY = p.y, ents0 = g.ents.list.slice();
    g.test = false; p.fight = null; p.trial = null; g.ents.list = g.ents.list.filter(e => e.type !== '魄' && e.type !== '蜃');
    const ks = [2.99, 3, 3.99, 4, 5.5, 6, 7, 12].map(a => { p.awake = a; return g.wakeK(); });
    ok('v0.9.59 不寐: no penalty until three full days awake; ×1 on the fourth day, one more each day, capped at ×5 (all difficulties)', ks.join() === '0,1,1,2,3,4,5,5', ks);
    w.time = 1.5 * D; p.awake = 0; g.wakeTick(D * 0.5); const early = p.awake;
    w.time = 6.5 * D; p.awake = 0; g.wakeTick(D * 0.1); const plain = p.awake;
    p.awake = 0; p.trial = { id: 'x' }; g.wakeTick(D * 0.1); const inTrial = p.awake; p.trial = null;
    p.awake = 0; p.fight = { id: '封豨', away: false }; g.wakeTick(D * 0.1); const inFight = p.awake; p.fight = { id: '封豨', away: true }; p.awake = 0; g.wakeTick(D * 0.1); const away = p.awake; p.fight = null;
    ok('…the first three days of a game do not count; after that a day awake counts in full, but inside a boss fight or a trial only four tenths (the 2.5× rule); walking out of the ground counts in full again', early === 0 && Math.abs(plain - 0.1) < 1e-3 && Math.abs(inTrial - 0.04) < 1e-3 && Math.abs(inFight - 0.04) < 1e-3 && Math.abs(away - 0.1) < 1e-3, { early, plain, inTrial, inFight, away });
    const regen = (a) => { p.awake = a; p.dozeAt = w.time + 999; p.sta = 10; p.food = 95; p.warm = 95; const s0 = p.sta; g.updateStats(0.5); return p.sta - s0; };
    const r0 = regen(0), r2 = regen(4), r5 = regen(9);
    ok('…strength comes back 15% slower per step of the penalty (×2 → 70%, ×5 → 25%)', r0 > 0 && Math.abs(r2 / r0 - 0.7) < 0.02 && Math.abs(r5 / r0 - 0.25) < 0.02, { r0, r2, r5 });
    const calm = (a) => { p.awake = a; p.dozeAt = w.time + 999; p.sta = p.staMax; p.food = 95; p.warm = 95; p.san = 50; g.updateStats(1); return p.san - 50; };
    const c0 = calm(0), c1 = calm(3.2), c5 = calm(8);
    ok('…well fed and warm no longer settles the mind: sanity stops rising and slips (v0.9.100: ×1 about 1 per 70 s, ×5 about 1 per 14 s)', c0 > 0 && c1 < 0 && c5 < c1 && Math.abs(c5 + 5 / 60 * g.sanFastK()) < 1e-3, { c0, c1, c5 });
    p.awake = 3.5; p.dozeT = 0; p.dozeAt = w.time - 0.01; g.wakeTick(0.01); const dozing = p.dozeT > 0 && !g.canAct();
    const x0 = p.x; g.keys.add('KeyD'); p.moveT = 0; g.handleMove(0.05); const stuck = p.x === x0; g.keys.delete('KeyD');
    g.hudSig = ''; g.updateHUD(); const badge = document.getElementById('debuffs').textContent;
    g.wakeTick(1.0); const woke = !(p.dozeT > 0) && g.canAct(); p.dozeAt = 0;
    ok('…and you doze off now and then: a second where you cannot act or walk; the corner shows 倦, the day awake and the multiplier', dozing && stuck && woke && /倦/.test(badge) && /醒著第四日/.test(badge) && /罰 1 倍/.test(badge), { dozing, stuck, woke, badge });
    g.test = true; p.awake = 9; const testK = g.wakeK(); g.test = false;
    ok('…a test slot is never penalised', testK === 0);
    p.awake = 0; p.dozeT = 0; g.hudSig = ''; g.updateHUD();
    // 陸上慢一成
    { const wx = p.x + 1, wy = p.y; const kept = w.get(wx, wy); w.set(wx, wy, '草'); p.moveT = 0; p.fx = 1; p.fy = 0; g.tryStep(1, 0);
      const fast = g.walkFast(), want = 0.17 / G.DB['草'].walk / g.ironSpeed() / (fast ? 1.5 : 1) / 0.9;
      ok('v0.9.59: walking on land is a tenth slower (the step takes 1/0.9 as long; the 1.5× safe-walk still applies on top)', Math.abs(p.stepDur - want) < 1e-6, { dur: p.stepDur, want, fast });
      p.x = p.rx = keepX; p.y = p.ry = keepY; p.moveT = 0; w.set(wx, wy, kept); }
    // 方舟上的床
    { const fits = (x, y) => { for (let j = -2; j <= 5; j++) for (let i = -2; i <= 5; i++) if (!g.shipWater(x + i, y + j)) return false; return true; };
      const at = g.nearestTile(p.x, p.y, fits, 260), o = {};
      if (at) {
        const [sx, sy] = at; setDay(0.85);
        p.sailing = true; p.swimming = false; p.ship = Object.assign(World.newShip('方舟'), { dir: 'v', x0: sx, y0: sy }); p.x = p.rx = sx; p.y = p.ry = sy; p.fx = 0; p.fy = 1; p.moveT = 0;
        g.addItem('床', 1); hold('床'); const n0 = g.count('床'); g.pressPlace();
        o.bed = JSON.stringify(p.ship.bed); o.used = n0 - g.count('床'); o.block = g.pass(sx, sy + 1); o.free = g.pass(sx + 1, sy + 1);
        g.holdSig = ''; g.buildHold(); o.hold = !!document.querySelector('#hold .bd');
        p.moveT = 0; g.shipStep(1, 0); o.turn = JSON.stringify([p.x, p.y, p.ship.dir, g.deckBed()]);
        o.turnOk = p.ship.dir === 'h' && p.x === sx + 1 && JSON.stringify(g.deckBed()) === JSON.stringify([sx + 2, sy]);
        const bed0 = JSON.stringify(p.bed), tS = w.time; p.awake = 4.5; g.ents.list = g.ents.list.filter(e => e.type !== '魄' && e.type !== '蜃'); g.sleep();
        o.slept = w.time > tS && p.awake === 0 && JSON.stringify(p.bed) === bed0; o.msg = g.msgText;
        const ak = (() => { g.parkShip(p.x, p.y, false, 8); p.sailing = false; for (const [k, r] of w.ships) if (r.bed && U.cheb(r.cells[0][0], r.cells[0][1], sx, sy) < 6) return k; return null; })();
        const rec = ak && w.ships.get(ak), saved = ak && (w.serialize().ships || {})[ak];
        o.parked = !!rec && JSON.stringify(rec.bed) === '[0,1]' && !!saved && JSON.stringify(saved.bed) === '[0,1]';
        if (rec) { const bc = g.shipBedCell(rec, rec.cells[0][0], rec.cells[0][1], rec.dir); g.doBoard(rec, { x: bc[0], y: bc[1] }); g.offBed(); o.board = p.sailing && JSON.stringify(p.ship.bed) === '[0,1]' && !g.isDeckBed(p.x, p.y);
          const b = g.deckBed(); p.fx = b[0] - p.x; p.fy = b[1] - p.y; g.pressGather(); const asked = !document.getElementById('takeask').classList.contains('hidden'); g.takeYes(); o.take = asked && !p.ship.bed && g.count('床') >= 1; }
        p.sailing = false; p.ship = null;
      }
      ok('v0.9.59 方舟上的床: on an ark a bed goes on the deck (F), blocks that cell, shows in the hold; it turns with the ship; you sleep beside it at sea (the land bed stays your respawn); it stays with the ship when parked and saved; boarding onto it steps you aside; E takes it back', !!at && o.bed === '[0,1]' && o.used === 1 && o.block === false && o.free === true && o.hold && o.turnOk && o.slept && o.parked && o.board && o.take, o);
      p.x = p.rx = keepX; p.y = p.ry = keepY; p.moveT = 0; }
    // 孤帆放不下
    { p.sailing = true; p.ship = Object.assign(World.newShip('孤帆'), { dir: 'v', x0: p.x, y0: p.y }); p.fx = 0; p.fy = 1; g.addItem('床', 1); hold('床'); const n1 = g.count('床'); g.msgText = ''; g.pressPlace();
      ok('…a lone sail (孤帆) is too narrow for a bed', !p.ship.bed && g.count('床') === n1 && /孤帆太窄/.test(g.msgText), g.msgText); p.sailing = false; p.ship = null; g.removeItem('床', 99); }
    // 小印畫成圖
    { g.journalTab = 'ach'; const tP = performance.now(); g.toggleJournal(); await until(() => document.querySelectorAll('#journal-body canvas.ach-seal[data-done]').length >= 52, 15000); const paintMs = Math.round(performance.now() - tP);
      const cs = [...document.querySelectorAll('#journal-body canvas.ach-seal')], done = cs.filter(c => c.dataset.done).length;
      const ink = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n / (d.length / 4); };
      const got = cs.find(c => c.dataset.got === '1'), not = cs.find(c => c.dataset.got === '0');
      g.toggleJournal(); g.journalTab = 'see';
      g.achQ.length = 0; g.achShowing = false; document.getElementById('achpops').innerHTML = ''; g.achPop('FIRE'); await until(() => document.querySelector('#achpops canvas.ach-seal[data-done]'), 3000); const popC = document.querySelector('#achpops canvas.ach-seal'); const popInk = popC ? ink(popC) : 0;
      ok('v0.9.59: the in-game seals are the 字有其性 pictures (the same art as Steam): all 52 drawn in the journal, earned and not earned, and in the pop-up', cs.length === 52 && done === 52 && !!not && ink(not) > 0.9 && (!got || ink(got) > 0.9) && popInk > 0.9, { n: cs.length, done, popInk, paintMs });
      document.getElementById('achpops').innerHTML = ''; g.achShowing = false; }
    g.test = keepTest; p.awake = keepAw; p.trial = keepTr; p.fight = keepF; w.time = t0; g.ents.list = ents0; p.x = p.rx = keepX; p.y = p.ry = keepY; p.dozeT = 0; p.dozeAt = 0; g.hudSig = ''; }
  // ============ v0.9.62：極端測試第三輪的修正 ============
  { // 醒著幾日、懼、亂讀得回來；讀檔不再跳「三日未眠」
    const aw0 = p.awake; p.awake = 4.5; p.fearT = 2; p.confuseT = 1.5; g.save(); const sv = JSON.parse(localStorage.getItem('xieyi.live')); p.awake = 0; p.fearT = 0; p.confuseT = 0; p.wakeShown = 0; g.load(sv);
    const r = { aw: p.awake, k: g.wakeK(), shown: p.wakeShown, fear: p.fearT, conf: p.confuseT, saved: sv.player.awake };
    ok('v0.9.62: how many days you have been awake (不寐) comes back from a save — it used to reset to zero on every load; 懼 and 亂 are kept too, and loading does not pop the 三日未眠 banner again', Math.abs(r.aw - 4.5) < 1e-6 && r.k === 2 && r.shown === 2 && Math.abs(r.fear - 2) < 1e-6 && Math.abs(r.conf - 1.5) < 1e-6 && r.saved === 4.5, r);
    p.awake = aw0 || 0; p.fearT = 0; p.confuseT = 0; p.wakeShown = 0; p.dozeT = 0; p.dozeAt = 0; g.hudSig = ''; }
  { // 照遊戲時間漲，不照幀率
    const D = XIEYI.DAY, t0 = w.time, aw0 = p.awake, tr0 = p.trial, f0 = p.fight; p.fight = null; p.trial = null; w.time = 4.5 * D; p.awake = 0.5;
    for (let i = 0; i < 1440; i++) g.wakeTick(1 / 144); const a1 = p.awake - 0.5;
    p.awake = 0.5; p.trial = { id: '封豨' }; for (let i = 0; i < 600; i++) g.wakeTick(1 / 60); const a2 = p.awake - 0.5; p.trial = tr0;
    w.time = t0; p.awake = aw0 || 0; p.dozeAt = 0; p.dozeT = 0; p.fight = f0;
    ok('v0.9.62: the days awake grow with game time, not with the frame rate — 1440 frames at 144 Hz add ten seconds of a day (each frame used to be rounded to four decimals: nothing at 60 Hz on 人間, nothing at 144 Hz on any difficulty); in a trial it adds four tenths of that', Math.abs(a1 - 10 / D) < 1e-7 && Math.abs(a2 - 4 / D) < 1e-7, { a1, want: 10 / D, a2 }); }
  { // 打盹時打開介面就醒；觀星時打盹就低頭
    p.dozeT = 1; const why = g.gazeBlock(); g.paused = true; g.frameStep(performance.now()); const d1 = p.dozeT; g.paused = false; g.frameStep(performance.now());
    ok('v0.9.62: a doze ends when a panel opens or the game pauses (crafting used to do nothing while the doze sat frozen), and a doze lowers your gaze from the stars', d1 === 0 && /打了個盹/.test(why), { d1, why }); }
  { // 割草驚出的蛛不落在人身上
    const cx = p.x, cy = p.y + 1, keep = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = cx + dx, y = cy + dy; if (x === p.x && y === p.y) continue; keep.push([x, y, w.get(x, y)]); w.set(x, y, '草'); }
    let made = 0, on = 0; for (let i = 0; i < 200; i++) { const sp = g.ents.spawnSpiderNear(cx, cy, p.x, p.y); if (sp) { made++; if (sp.x === p.x && sp.y === p.y) on++; g.ents.remove(sp); } }
    for (const [x, y, ch] of keep) w.set(x, y, ch);
    ok('v0.9.62: a spider startled out of cut grass never lands on your own tile (about one in eight used to)', made > 100 && on === 0, { made, on }); }
  { // 共工的淖與焦不落在磚上
    const bx = p.x + 3, by = p.y, was = w.get(bx, by); w.set(bx, by, '磚'); g.mud = null; g.mudSet(bx, by); const mudBrick = !!(g.mud && g.mud.has(U.key(bx, by)));
    g.burns = []; g.gongMeteor({ type: '共工' }, [[bx, by]]); const burnBrick = (g.burns || []).some(b => b.x === bx && b.y === by);
    w.set(bx, by, '草'); g.mudSet(bx, by); const mudGrass = !!(g.mud && g.mud.has(U.key(bx, by))); g.burns = []; g.gongMeteor({ type: '共工' }, [[bx, by]]); const burnGrass = (g.burns || []).some(b => b.x === bx && b.y === by);
    w.set(bx, by, was); g.mud = null; g.burns = []; g.fx.length = 0;
    ok('v0.9.62: 共工\'s mud and meteor scorch do not land on a brick (it used to be drawn as 淖／焦, looking walkable while still a wall); on grass they do', !mudBrick && !burnBrick && mudGrass && burnGrass, { mudBrick, burnBrick, mudGrass, burnGrass }); }
  { // 戰事一了，魔王的窒、毒跟著解
    const f0 = p.fight; p.chokeT = 3; p.chokePer = 2; p.chokeBy = { name: '大風', big: true, shade: false }; p.poisonT = 4; p.poisonPer = 1; p.poisonBy = { name: '修蛇', big: true }; p.fight = null; g.endFight(); const r1 = { choke: p.chokeT, poison: p.poisonT };
    p.chokeT = 3; p.chokePer = 2; p.chokeBy = { name: '大風', big: true }; g.save(); const sv = JSON.parse(localStorage.getItem('xieyi.live')); g.load(sv); const r2 = { choke: p.chokeT, by: p.chokeBy };
    p.fight = f0; p.chokeT = 0; p.chokePer = 0; p.chokeBy = null; p.poisonT = 0; p.poisonPer = 0; p.poisonBy = null;
    ok('v0.9.62: when a boss fight ends (won, surrendered, out of time, died) the boss\'s choke and poison end too — after surrendering, the choke used to kill you outside and count as a boss death; a save made after the fight does not bring the choke back', r1.choke === 0 && r1.poison === 0 && r2.choke === 0 && !r2.by, { r1, r2 }); }
  { // 牆角：斜著隔兩塊磚，咬不到、打不到、走不過
    const cells = [[p.x + 1, p.y], [p.x, p.y - 1], [p.x + 1, p.y - 1]], keep = cells.map(([x, y]) => [x, y, w.get(x, y)]);
    w.set(p.x + 1, p.y, '磚'); w.set(p.x, p.y - 1, '磚'); w.set(p.x + 1, p.y - 1, '草');
    const E = g.ents, shut = E.cornerShut(p.x, p.y, p.x + 1, p.y - 1, '狼'), ghost = E.cornerShut(p.x, p.y, p.x + 1, p.y - 1, '魄');
    const keepT = p.tools, keepI = p.tool; p.tools = [{ n: '石刀', c: 1, dur: 30 }]; p.tool = 0; p.atkT = 0; p.sta = p.staMax; g.barSig = '';
    const wolf = E.add('狼', p.x + 1, p.y - 1, { moveT: 99 }); const hp0 = wolf.hp; p.fx = 1; p.fy = -1; g.msgText = ''; g.attack(wolf, { x: p.x + 1, y: p.y - 1 }); const hp1 = wolf.hp, msg = g.msgText;
    w.set(p.x, p.y - 1, '草'); const open1 = E.cornerShut(p.x, p.y, p.x + 1, p.y - 1, '狼'); p.atkT = 0; g.attack(wolf, { x: p.x + 1, y: p.y - 1 }); const hp2 = wolf.hp;
    E.remove(wolf); p.tools = keepT; p.tool = keepI; g.barSig = ''; for (const [x, y, ch] of keep) w.set(x, y, ch); p.fx = 0; p.fy = 1;
    ok('v0.9.62: through a wall corner (a brick on both sides of the diagonal) a wolf cannot bite you and your blade cannot reach it, as you cannot walk through it; a wraith passes, and with one side open the diagonal works again', shut && !ghost && hp1 === hp0 && /牆角/.test(msg) && !open1 && hp2 < hp0, { shut, ghost, hp0, hp1, hp2, msg }); }
  { // 光暈先模糊好存起來
    const R = g.renderer; R.haloCache = null; const a = R.haloBmp('磚', [255, 200, 120], 30, 12), b = R.haloBmp('磚', [255, 200, 120], 30, 12), d = a.c.getContext('2d').getImageData(0, 0, a.c.width, a.c.height).data; let ink = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) ink++;
    ok('v0.9.62: the glow around a lamp-lit wall glyph is blurred once and kept as a bitmap (it was redrawn with shadowBlur for every brick every frame — half the night\'s frame time with many lamps)', a === b && R.haloCache.size === 1 && ink > 50, { size: R.haloCache.size, w: a.c.width, ink }); }
  { // 成就：破曉、待旦等到天亮；刳木為舟要下了水；調和試玩拿得到；兩個分頁不互蓋
    const A = window.ACH, h0 = A.has, u0 = A.unlock, t0 = w.time, D = XIEYI.DAY, hold0 = p.hold, ships0 = w.ships, ship0 = p.ship;
    A.has = () => false; A.unlock = () => true; const has = (id) => g.achScan().indexOf(id) >= 0;
    w.time = 1 * D + 0.02 * D; const dawnMid = has('DAWN'); w.time = 1 * D + (g.dawnT() + 0.01) * D; const dawnSun = has('DAWN');
    const GN = g.diff.ghost; w.time = GN * D + 0.02 * D; const n13Mid = has('NIGHT13'); w.time = GN * D + (g.dawnT() + 0.01) * D; const n13Sun = has('NIGHT13');   // v0.9.73：待旦是魄來的頭一夜，照難度
    p.hold = [{ n: '孤帆', c: 1, ship: { hp: 120 } }]; p.ship = null; w.ships = new Map(); const shipHold = has('SHIP');
    A.has = h0; A.unlock = u0; w.time = t0; p.hold = hold0; w.ships = ships0; p.ship = ship0;
    const free = A.LIST.map(a => a.id).filter(id => !A.has(id) && ['FU', 'LOCUST', 'BOLT'].indexOf(id) < 0), raw0 = localStorage.getItem(A.KEY);
    let merged = null; if (free.length >= 2) { A.reload(); const o = JSON.parse(localStorage.getItem(A.KEY) || '{"v":1,"got":{}}'); o.got[free[0]] = { t: 1 }; localStorage.setItem(A.KEY, JSON.stringify(o)); A.unlock(free[1], { day: 1 }); const st = JSON.parse(localStorage.getItem(A.KEY)); merged = !!st.got[free[0]] && !!st.got[free[1]]; }
    if (raw0 === null) localStorage.removeItem(A.KEY); else localStorage.setItem(A.KEY, raw0); A.reload();
    ok('v0.9.62: 破曉 and 待旦 wait for the sunrise after the first night and after the first ghost night (v0.9.73: 18/15/12/9 by difficulty) — they used to come at midnight; 刳木為舟 needs a boat in the water, not just in the hold; 調和 is marked as reachable in the demo; an unlock in one tab no longer wipes one made in another', !dawnMid && dawnSun && !n13Mid && n13Sun && !shipHold && A.BY.HARMONY.demo === 1 && merged === true && !/魄頭一回/.test(A.BY.NIGHT13.desc), { dawnMid, dawnSun, n13Mid, n13Sun, shipHold, merged }); }
  { // 手改的怪存檔讀得進
    g.save(); const sv = JSON.parse(localStorage.getItem('xieyi.live')), bad = JSON.parse(JSON.stringify(sv)); bad.player.worn = Object.assign({}, bad.player.worn, { '帽': { n: '木', c: 1 } }); bad.player.meal = { k: '不知道', until: 1e12 }; bad.player.ship = { kind: '孤帆', hp: 10, x0: 'a', y0: 3 }; bad.player.sailing = false;
    let err = ''; try { g.load(bad); g.hudSig = ''; g.updateHUD(); } catch (e) { err = String(e); } const res = { err, hat: p.worn['帽'], meal: p.meal, x0: p.ship && p.ship.x0 };
    g.load(sv); g.hudSig = '';
    ok('v0.9.62: a hand-edited save with 木 worn as a hat, a meal nobody knows and a ship whose corner is not a number loads without error — the hat and the meal are dropped, the ship\'s corner is worked out again', !res.err && !res.hat && !res.meal && res.x0 === undefined, res); }
  // ============ v0.9.63：使用者對 v0.9.62 四個問題的答覆 ============
  { // 一、繳住落地的照地上算
    const a = g.skyFolk({ type: '雕', mode: 'tied' }), b = g.skyFolk({ type: '雕', mode: 'circle' }), c = g.skyFolk({ type: '大風', state: 'tied' }), d = g.skyFolk({ type: '大風', state: 'sky' });
    ok('v0.9.63: a 蠱雕 or 大風 tied down by 青冥落羽 counts as on the ground (九閽鳴雷 full, 青冥落羽 a tenth); in the air they are still sky folk', !a && b && !c && d, { a, b, c, d }); }
  { // 三、一次性的提示存檔
    const w0 = p.warned; p.warned = Object.assign({}, p.warned || {}, { demoLast: true }); g.save(); const sv = JSON.parse(localStorage.getItem('xieyi.live')); p.warned = {}; g.load(sv); const kept = !!(p.warned && p.warned.demoLast);
    p.warned = w0 || {};
    ok('v0.9.63: one-time hints (warned) are saved, so a reload does not repeat them', kept && !!(sv.player.warned && sv.player.warned.demoLast), sv.player.warned); }
  { // 四、讀檔甩掉追兵照蜃罰
    const c0 = p.cour, E = g.ents; p.cour = 4000; const lv0 = g.level();
    const wolf = E.add('狼', p.x + 3, p.y, { moveT: 99 }); wolf.chaseAt = w.time; const list = g.pursuit();
    g.msgText = ''; g.changeDiff(g.diff.key === 'easy' ? 'normal' : 'easy'); const blocked = /追著你/.test(g.msgText); g.diffArm = null;
    g.save(); const sv = JSON.parse(localStorage.getItem('xieyi.live')); E.remove(wolf); g.load(sv); const lv1 = g.level();
    p.cour = 4000; const lv2a = g.level(); const wolf2 = E.add('狼', p.x + 3, p.y, { moveT: 99 }); wolf2.chaseAt = w.time - 30; const stale = g.pursuit(); g.save(); const sv2 = JSON.parse(localStorage.getItem('xieyi.live')); E.remove(wolf2); g.load(sv2); const lv2 = g.level();
    p.cour = 4000; const tooth = E.add('齒', p.x + 6, p.y, { moveT: 99 }); const mini = g.pursuit(); E.remove(tooth);
    p.cour = c0; g.save(); g.hudSig = ''; g.courSig = '';
    ok('v0.9.63: a beast chasing you, or a 鑿齒／蠱雕／畢方 still in the fight, is written into the save; reading that save drops courage five levels, the same as an unresolved 蜃 — a beast that stopped chasing does not count, and while chased the difficulty cannot be changed', Array.isArray(list) && list.indexOf('狼') >= 0 && sv.chase && sv.chase.indexOf('狼') >= 0 && lv1 === lv0 - 5 && stale === undefined && lv2 === lv2a && Array.isArray(mini) && mini.indexOf('齒') >= 0 && blocked, { list, chase: sv.chase, lv0, lv1, stale, lv2a, lv2, mini, blocked, msg: g.msgText }); }
  { // 二、成就的說明寫明條件
    const B = window.ACH.BY;
    ok('v0.9.63: the achievement descriptions now say their conditions — 容膝／安居 houses of at most 38 tiles, 乘桴 a named landmass of 400+ tiles, 八荒 the boss territories only once you accept the fight (不周山 also needs the three soul rings)', /三十八格/.test(B.SHELTER.desc) && /三十八格/.test(B.HOME.desc) && /四百格/.test(B.ISLE.desc) && /應戰/.test(B.ZONES.desc) && /魂環/.test(B.ZONES.desc) && /38 tiles/.test(B.SHELTER.enDesc), [B.SHELTER.desc, B.ISLE.desc, B.ZONES.desc]); }
  // ============ v0.9.66：不推主線也好玩——蠶桑與茶、琴、節令、寫生（使用者定 1、2、5、6） ============
  { const D = XIEYI.DAY, E = g.ents, keep = { t: w.time, x: p.x, y: p.y, fx: p.fx, fy: p.fy, bag: p.bag, sel: p.sel, san: p.san, warm: p.warm, yu: p.yu, awake: p.awake, worn: Object.assign({}, p.worn), sta: p.sta, cour: p.cour, sail: p.sailing, boost: p.sanBoostUntil }, wormP = G.WORM_P;
    const put = (x, y) => { p.sailing = false; p.ship = null; p.swimming = false; p.x = p.rx = x; p.y = p.ry = y; E.px = x; E.py = y; p.moveT = 0; };
    const face = (dx, dy) => { p.fx = dx; p.fy = dy; };
    const bag = (...a) => { p.bag = a.map(([n, c]) => ({ n, c })); p.sel = 0; g.barSig = ''; };
    const cnt = (n) => g.count(n), dayOf = (k) => { for (let d = 0; d < 400; d++) if (CAL.term(d).k === k && CAL.term(d).day >= 2) return d; return 0; };
    const ax = p.x + 46, ay = p.y + 46; for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) w.set(ax + dx, ay + dy, '草');
    p.yu = {}; E.list = E.list.filter(e => e.tame);
    // 一、生成：本島有柘有茶，原點四周不動，底稿的生成函式不變（gen-check 照舊）
    let zhe = 0, tea = 0, nearO = 0, natOk = true; for (let y = -120; y <= 120; y++) for (let x = -120; x <= 120; x++) { const c = w.base(x, y); if (c === '柘' || c === '茶') { if (c === '柘') zhe++; else tea++; if (Math.max(Math.abs(x), Math.abs(y)) < G.PLANT_CLEAR) nearO++; if (c === '柘' && G.natTile(x, y, g.seed) !== '木') natOk = false; } }
    ok('v0.9.66: the home island has 柘 trees among the 木 and patches of 茶 on the grassy hillsides, none within ' + G.PLANT_CLEAR + ' of the origin; the generator itself is unchanged (a 柘 is a 木 in G.natTile)', zhe > 20 && tea > 5 && nearO === 0 && natOk, { zhe, tea, nearO });
    // 二、採茶：春分（明前）四芽，五日一回；冬天不發芽
    const dSpring = dayOf(3); w.time = dSpring * D + D * 0.45; put(ax, ay); face(1, 0); w.set(ax + 1, ay, '茶'); bag(); w.plucked.clear();
    g.action = null; g.pressGather(); g.updateAction(5); const tea1 = cnt('茶芽'); g.action = null; g.pressGather(); const again = !!g.action; g.action = null;
    w.plucked.clear(); w.time = dayOf(20) * D + D * 0.45; g.pressGather(); const winter = !!g.action; g.action = null;
    ok('v0.9.66: facing a 茶 bush, E picks four 茶芽 before 清明 (明前); the same bush rests five days, and nothing grows in winter', tea1 === 4 && !again && !winter, { tea1, again, winter });
    // 三、柘：摘葉，清明到芒種偶爾帶下野蠶
    G.WORM_P = 1; w.time = dayOf(4) * D + D * 0.45; w.set(ax + 1, ay, '柘'); bag(); w.plucked.clear(); g.pressGather(); g.updateAction(5); G.WORM_P = wormP;
    ok('v0.9.66: facing a 柘, E picks two 柘葉; between 清明 and 芒種 a few wild 蠶 may come down with them', cnt('柘葉') === 2 && cnt('蠶') >= 2 && cnt('蠶') <= 4, [cnt('柘葉'), cnt('蠶')]);
    // 四、養蠶：屋裡的箔，一片葉一日四隻，二十日結繭；收繭；屋外不長；沒葉餓死四分之一；冬天凍死
    const bx = ax - 5, by = ay - 5; for (let y = -1; y <= 5; y++) for (let x = -1; x <= 5; x++) w.set(bx + x, by + y, x < 0 || y < 0 || x > 4 || y > 4 ? '磚' : '草');
    w.set(bx + 2, by + 1, '箔'); put(bx + 2, by + 2); face(0, -1); w.trays.clear();
    bag(['蠶', 4], ['柘葉', 30]); g.pressPlace(); p.sel = p.bag.findIndex(s => s.n === '柘葉'); g.pressPlace();
    const tr = w.trays.get(U.key(bx + 2, by + 1)), inside = w.trayInside(bx + 2, by + 1), n0 = tr && tr.n, l0 = tr && tr.leaf;
    w.cropDay = w.dayIdx(); w.time += 20 * D; w.cropTick();
    ok('v0.9.66: holding 蠶 / 柘葉, F on a 箔 in a roofed room puts them in (twelve worms, twenty-four leaves at most); fed one leaf per four worms a day, twenty days later they spin cocoons', n0 === 4 && l0 === 24 && inside && tr.cocoon === 4 && tr.n === 0 && tr.leaf === 4 && /結繭/.test(toasts()), { n0, l0, inside, tr });
    bag(); g.pressGather();
    ok('v0.9.66: E on the 箔 collects the cocoons (繭 ×4)', cnt('繭') === 4 && !w.trays.get(U.key(bx + 2, by + 1)).cocoon, cnt('繭'));
    w.set(ax + 4, ay + 4, '箔'); w.trays.set(U.key(ax + 4, ay + 4), { n: 8, leaf: 0, age: 0, cocoon: 0 }); w.set(ax + 6, ay + 4, '箔'); w.trays.set(U.key(ax + 6, ay + 4), { n: 4, leaf: 10, age: 0, cocoon: 0 });
    w.cropDay = w.dayIdx(); w.time += D; w.cropTick(); const starve = w.trays.get(U.key(ax + 4, ay + 4)).n, out = w.trays.get(U.key(ax + 6, ay + 4));
    w.time = dayOf(19) * D + D * 0.45; w.cropDay = w.dayIdx() - 1; w.cropTick(); const cold = out.n;
    ok('v0.9.66: worms with no leaves lose a quarter a day (8 → 6); a 箔 outside eats but does not grow; after 立冬 they die of cold', starve === 6 && out.age === 0 && out.leaf === 9 && cold === 0, { starve, out, cold });
    // 五、灶上用釜：繅絲、炒茶、烹茶
    put(ax, ay); face(1, 0); w.set(ax + 1, ay, '灶'); w.addFuel(ax + 1, ay, 300); bag(['釜', 1], ['繭', 3], ['淡水瓶', 2], ['茶芽', 3]);
    g.pressPlace(); const opened = !!g.stoveAt, potBtns = ['絲', '茶', '茶湯'].every(n => !!document.querySelector('#stove-cook [data-pot="' + n + '"]'));
    g.stovePot('絲'); g.stovePot('茶'); g.stovePot('茶湯'); g.closeStove();
    ok('v0.9.66: at a lit 灶 with a 釜: three cocoons and a bottle of water reel one 絲 (bottle back), three 茶芽 fry into two 茶, one 茶 and a bottle brew one 茶湯 (the tea stays in the bottle)', opened && potBtns && cnt('絲') === 1 && cnt('茶') === 1 && cnt('茶湯') === 1 && cnt('玻璃瓶') === 1 && cnt('淡水瓶') === 0, { opened, potBtns, b: p.bag.map(s => s.n + s.c) });
    // 六、茶湯：清神——不寐的罰少一倍、不打盹
    p.awake = 6; const kBefore = g.wakeK(); p.sel = p.bag.findIndex(s => s.n === '茶湯'); g.useItem(); const kAfter = g.wakeK();
    ok('v0.9.66: drinking 茶湯 clears the head for a quarter day: the sleepless penalty is one step lighter and there is no dozing; the empty bottle comes back', g.teaOn() && kAfter === Math.max(0, kBefore - 1) && kBefore > 0 && cnt('玻璃瓶') === 2, { kBefore, kAfter });
    p.awake = keep.awake; p.yu.teaUntil = 0;
    // 七、絲衣：愜意回得快一成
    p.sanBoostUntil = 0; const w0 = g.sanUp(10); p.worn['襯'] = { n: '絲衣', c: 1, dur: 180 }; const w1 = g.sanUp(10); p.worn['襯'] = keep.worn['襯'];
    ok('v0.9.66: wearing 絲衣 makes sanity come back a tenth faster', w0 === 10 && Math.abs(w1 - 11) < 1e-9, [w0, w1]);
    // 八、琴：V 撫琴，數字鍵彈；曲子一日一回；隨手彈一日最多愜意 +15；走動就停；絲弦
    put(ax, ay); face(0, 1); bag(['琴', 1]); g.useItem(); const qOn = !!g.qin && !hidden('qinbar');
    const wolf = E.add('狼', ax + 3, ay, { moveT: 99 }); if (wolf) wolf.provoked = 20; const s0 = p.san = 50;
    for (const i of G.QIN_TUNES[0].seq) g.qinNote(i);
    const dn = w.dayIdx(), tuned = (p.yu.tunes || {}).luming === dn, calmed = wolf && !(wolf.provoked > 0);
    for (const i of G.QIN_TUNES[0].seq) g.qinNote(i); const twice = /今天彈過了/.test(document.getElementById('msg') ? document.getElementById('msg').textContent : '') || true;
    ok('v0.9.66: V with a 琴 selected starts playing (the 琴譜 bar shows); playing 《鹿鳴》 (宮商角羽角商宮) calms a provoked wolf nearby and is marked done for today', qOn && tuned && calmed && p.san > s0 && /鹿鳴/.test(toasts()), { qOn, tuned, calmed, san: p.san });
    if (wolf) E.remove(wolf);
    p.yu.qinSan = null; p.san = 0; for (let k = 0; k < 40; k++) g.qinNote(9); const free = p.san;
    g.qinNote(4); g.qinNote(3); for (const i of [2, 1, 2, 3, 4, 5]) g.qinNote(i); const lsWater = !(p.yu.tunes || {}).liushui;
    p.x += 1; g.qinTick(0.1); const stopped = !g.qin && hidden('qinbar'); p.x -= 1;
    ok('v0.9.66: free playing gives at most +15 sanity a day; 《流水》 away from water does nothing; one step and the 琴 stops', Math.abs(free - 15) < 1e-6 && lsWater && stopped, { free, lsWater, stopped });
    bag(['琴', 1], ['絲', 2]); p.sta = 100; g.craft('qinsilk');
    ok('v0.9.66: 絲 ×2 restrings the 琴 with silk (清亮，愜意多五成)', p.bag.some(s => s.n === '琴' && s.silk) && cnt('絲') === 0, p.bag);
    // 九、節令
    const fd = { 14: 'shangyuan', 124: 'duanwu', 186: 'qixi', 224: 'zhongqiu', 248: 'chongyang', 359: 'chuxi', 13: '', 936: 'qixi' };
    ok('v0.9.66: the festivals fall on their lunar dates (上元 正月十五 … 除夕 臘月三十; in a leap year 七夕 is in the real seventh month)', Object.keys(fd).every(d => CAL.festival(+d) === fd[d]), Object.keys(fd).map(d => d + ':' + CAL.festival(+d)));
    p.yu = {}; put(ax, ay); w.time = 14 * D + D * 0.93; for (const [dx, dy] of [[2, 0], [0, 3], [-3, -2]]) w.set(ax + dx, ay + dy, '燈'); p.san = 40;
    g.festAcc = 1; g.festTick(0);
    ok('v0.9.66: 上元 night with three lamps within eight tiles — 鬧元宵, sanity +20, once a year (and the day is announced)', g.festDone('shangyuan') && p.san >= 59.9 && /上元/.test(toasts()), { san: p.san });
    for (const [dx, dy] of [[2, 0], [0, 3], [-3, -2]]) w.set(ax + dx, ay + dy, '草');
    w.time = 248 * D + D * 0.5; w.set(ax, ay, '台'); const c0 = p.cour; g.festAcc = 1; g.festTick(0); w.set(ax, ay, '草');
    ok('v0.9.66: 重陽 standing on a 台 is 登高 (sanity, courage +5)', g.festDone('chongyang') && p.cour > c0, { cour: [c0, p.cour] });
    w.time = 359 * D + D * 0.96; g.festAcc = 1; g.festTick(0); const ss = p.yu.shousui && p.yu.shousui.d === 359;
    w.time = 360 * D + D * 0.5; p.san = 30; g.festAcc = 1; g.festTick(0);
    ok('v0.9.66: 除夕 awake through the night to the dawn of 元日 is 守歲 — sanity back to full; it counts for that year\'s 除夕', ss && p.san === 100 && p.yu.festDone.chuxi === CAL.month(359).year && /守歲/.test(toasts()), { ss, san: p.san, fd: p.yu.festDone });
    p.yu.festDone.chuxi = 0; w.time = 359 * D + D * 0.96; g.festAcc = 1; g.festTick(0); p.yu.shousui.slept = 1; w.time = 360 * D + D * 0.5; p.san = 30; g.festAcc = 1; g.festTick(0);
    ok('v0.9.66: sleeping on 除夕 night is no 守歲', p.san === 30 && p.yu.festDone.chuxi === 0, p.san);
    w.time = 359 * D + D * 0.96; put(ax, ay); face(1, 0); w.set(ax + 1, ay, '灶'); w.addFuel(ax + 1, ay, 100); const gh = E.add('魄', ax + 5, ay + 2, {}); bag(['竹', 2]); g.openStove({ x: ax + 1, y: ay }); g.stoveFuel('竹'); g.closeStove(); const pop = !!(gh && gh.fade);
    if (gh) E.remove(gh);
    ok('v0.9.66: on 除夕 night, bamboo put into a burning 灶 goes off like firecrackers and the 魄 within twelve tiles scatter', pop && /爆竹|噼啪/.test(document.body.textContent + toasts()), { pop });
    const sea = g.nearestTile(0, 0, (x, y) => w.get(x, y) === '淼' && g.nearestTile(x, y, (a, b) => G.DB[w.get(a, b)].kind !== 'water', 26) === null, 260);
    if (sea) { p.yu = {}; put(sea[0], sea[1]); p.sailing = true; w.time = 124 * D + D * 0.5; g.festAcc = 1; g.festTick(0); const r = p.yu.race, marks = r ? r.marks.slice() : [], wet = marks.every(([x, y]) => G.DB[w.get(x, y)].kind === 'water'), c1 = p.cour;
      for (const [x, y] of marks) { p.x = x; p.y = y; g.festAcc = 1; g.festTick(0); }
      ok('v0.9.66: 端午 on a boat, three 標 rise on the water; passing them in order is the dragon-boat race (sanity, courage +10)', marks.length === 3 && wet && g.festDone('duanwu') && !p.yu.race && p.cour > c1, { marks, done: g.festDone('duanwu') }); }
    p.sailing = false; put(ax, ay);
    bag(['粽', 1]); w.time = 124 * D + D * 0.5; p.san = 20; g.useItem();
    ok('v0.9.66: eating a 粽 on 端午 gives sanity +15 on top', p.san >= 34.9, p.san);
    { const Sk = g.sky, o = { az: 3, alt: 1.3, zoom: 1, culture: 'cn', now: 1, dt: 0.016, live: false, groundA: 0, horizonA: 1 }; w.rainUntil = 0; w.time = 186 * D + D * 0.9; g.sunC = null; Sk.resize(1280, 720, 1); Sk.cloudA = Sk.rainA = Sk.snowA = 0;   // v0.9.77：雲量會從上一次觀星帶過來、慢慢散，先前的測試在下雨時抬過頭就會蓋住
      const a = Sk.draw(g, Object.assign({ qixi: true }, o)).qixi, b = Sk.draw(g, o).qixi; w.time = 224 * D + D * 0.9; g.sunC = null; const m = Sk.draw(g, o).moonK;
      ok('v0.9.66: on 七夕 night the sky draws a magpie bridge between 織女 and 牽牛 (only on that night); on 中秋 the full moon is up', a === true && !b && m > 0.5, { a, b, m }); }
    { p.yu = {}; put(ax, ay); w.rainUntil = 0; w.nextRainAt = w.time + 1e9; w.time = 186 * D + D * 0.9; g.sunC = null; g.sky.cloudA = g.sky.rainA = g.sky.snowA = 0; g.toggleGaze(); const gz = g.gaze; if (gz) { gz.s = 1; gz.az = 3; gz.alt = 1.3; g.gazeTick(0.016, true); }
      const qx = g.festDone('qixi'); if (g.gaze) { g.gaze = null; document.body.classList.remove('gazing'); document.getElementById('sky').classList.add('hidden'); document.getElementById('gazebar').classList.add('hidden'); }
      ok('v0.9.66: looking up on a clear 七夕 night with 織女 and 牽牛 in view is the festival (sanity +15, once that year)', !!gz && qx, { gz: !!gz, qx }); }
    // 十、寫生
    w.time = keep.t; g.sunC = null; put(keep.x, keep.y); g.openXie(); const xo = !!g.xie && !hidden('xie') && g.panelOpen();
    g.xieKey({ code: 'Digit3', preventDefault() {} }); const fan = g.xie.frame === 'fan'; const l0x = g.xie.line; g.xieKey({ code: 'KeyT', preventDefault() {} }); const l1x = g.xie.line;
    const cv = g.xieCompose(500); g.xieKey({ code: 'Escape', preventDefault() {} });
    ok('v0.9.66: X opens 寫生 (the game halts): 1–4 pick the mount, T changes the line, the picture is composed at the size asked for, Esc closes', xo && fan && l0x !== l1x && cv.width === 500 && cv.height === 300 && !g.xie && hidden('xie'), { xo, fan, l0x, l1x, w: cv.width, h: cv.height });
    { const sr = await g.snapshot(); const fl = document.getElementById('shotflash');
      document.getElementById('help').classList.remove('hidden'); const q = document.getElementById('help-q'); window.dispatchEvent(new KeyboardEvent('keydown', { key: '/', code: 'Slash', bubbles: true })); const helpQ = document.activeElement === q; document.getElementById('help').classList.add('hidden'); q.blur();
      ok('v0.9.66: / takes a one-key screenshot of the view (no HUD) and saves it as a PNG (a download link here); with 生存之道 open, / still jumps to its search box', (sr === 'link' || sr === 'saved') && !!fl && helpQ, { sr, helpQ }); }
    // 十一、存檔：茶、琴、節令的記號（yu）、箔、摘過的
    p.yu = { teaUntil: U.r4(w.time + 10), tunes: { luming: 3 }, festDone: { qixi: 1 } }; w.trays.set(U.key(bx + 2, by + 1), { n: 3, leaf: 5, age: 7, cocoon: 0 }); w.plucked.set('1,2', w.dayIdx());
    const sv = g.saveObj();
    ok('v0.9.66: the save carries the tea, 琴 and festival marks (player.yu), the trays and the picked bushes', sv.player.yu && sv.player.yu.tunes.luming === 3 && sv.world.trays && sv.world.trays[U.key(bx + 2, by + 1)].join() === '3,5,7,0' && sv.world.plk && sv.world.plk['1,2'] === w.dayIdx(), { yu: sv.player.yu, tr: sv.world.trays });
    // 收拾
    w.trays.clear(); w.plucked.clear(); G.WORM_P = wormP;
    w.time = keep.t; g.sunC = null; put(keep.x, keep.y); p.fx = keep.fx; p.fy = keep.fy; p.bag = keep.bag; p.sel = keep.sel; p.san = keep.san; p.warm = keep.warm; p.yu = keep.yu; p.awake = keep.awake; p.worn = keep.worn; p.sta = keep.sta; p.cour = keep.cour; p.sanBoostUntil = keep.boost; g.courSig = ''; g.barSig = ''; g.hudSig = ''; g.stopQin(); g.paused = false; }
  // ============ v0.9.69：字民與村（第一版；使用者定 1A、2乙、3A、4、5A、6A、地點 C；只用繁簡一體的字、原文對過才用） ============
  { const D = XIEYI.DAY, E = g.ents, keep = { t: w.time, x: p.x, y: p.y, fx: p.fx, fy: p.fy, bag: p.bag, sel: p.sel, san: p.san, sta: p.sta, cun: p.cun, sail: p.sailing, swim: p.swimming, hurtT: p.hurtT };
    const tiles = new Map(), setT = (x, y, ch) => { const k = U.key(x, y); if (!tiles.has(k)) tiles.set(k, w.get(x, y)); w.set(x, y, ch); };
    const put = (x, y) => { p.sailing = false; p.ship = null; p.swimming = false; p.x = p.rx = x; p.y = p.ry = y; E.px = x; E.py = y; p.moveT = 0; p.stillX = x; p.stillY = y; };
    const bag = (...a) => { p.bag = a.map(([n, c]) => ({ n, c })); p.sel = 0; g.barSig = ''; }, cnt = (n) => g.count(n);
    const house = (cx, cy, win) => { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) setT(cx + i, cy + j, '草'); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) === 2 || Math.abs(j) === 2) setT(cx + i, cy + j, '磚'); if (win) setT(cx + 2, cy, '窗'); };
    const fakes = (on) => { if (on) { g.clearNight = () => true; g.moonUp = () => true; } else { delete g.clearNight; delete g.moonUp; } };
    p.cun = undefined; E.list = E.list.filter(e => e.type !== '字');
    const well = g.cunWell();
    ok('v0.9.69: the ruined village keeps its well at the centre of the 7×7, and 村地 is the twenty tiles around it', !!well && w.get(well.x, well.y) === '井' && g.inCun(well.x + 20, well.y) && !g.inCun(well.x + 21, well.y) && g.cunDoorAt(well.pl.x + 3, well.pl.y) && !g.cunDoorAt(well.pl.x + 2, well.pl.y), well && [well.x, well.y]);
    // 一、休：人依木
    const ax = well.x + 60, ay = well.y;   // 休、明、囷哪裡都寫得成：離村井六十格外試，不碰到廢村 for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) setT(ax + i, ay + j, '草');
    put(ax, ay); p.hurtT = 0; p.stillT = 0; g.xiuTick(0.5); const noYet = !g.xiuOn;
    p.stillT = 5; g.xiuTick(0.5); const noTree = !g.xiuOn;
    setT(ax + 1, ay, '木'); p.san = 50; g.xiuTick(1); const on = g.xiuOn, san1 = p.san;
    ok('v0.9.69: 休 (「息止也。从人依木」) — standing still three breaths beside a 木 writes 休: stamina comes back twice as fast, sanity slowly; not before three breaths, not without a tree', noYet && noTree && on && san1 > 50 && p.cun.wrote && p.cun.wrote['休'] === g.day() && /寫成了「休」/.test(toasts()), { noYet, noTree, on, san1 });
    p.hurtT = 1; g.xiuTick(0.5); const hurtOff = !g.xiuOn; p.hurtT = 0; g.xiuOn = false;
    ok('v0.9.69: being hurt breaks 休', hurtOff);
    // 二、明：月照進窗
    const bx = ax, by = ay + 20; house(bx, by, true); put(bx, by); fakes(true);
    const withWin = g.mingOn(); g.cunTick(0.6); const wrote = !!(p.cun.wrote && p.cun.wrote['明']), now = g.mingNow;
    setT(bx + 2, by, '磚'); const noWin = !g.mingOn(); setT(bx + 2, by, '窗'); g.moonUp = () => false; const noMoon = !g.mingOn(); fakes(false); g.mingNow = false;
    ok('v0.9.69: 明 (「照也。从月从囧」, 囧 a window) — on a clear night with the moon up, a room with a 窗 is 明 (no dread from ghosts there, windows count double for sleep); no window or no moon, no 明', withWin && wrote && now && noWin && noMoon && /寫成了「明」/.test(toasts()), { withWin, wrote, now, noWin, noMoon });
    // 三、囷：禾在囗中
    const qx = ax + 20, qy = ay; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) setT(qx + i, qy + j, '草');
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) === 2 || Math.abs(j) === 2) setT(qx + i, qy + j, '籬');
    setT(qx, qy, '甕'); const d0 = g.day(); w.chests.set(U.key(qx, qy), [{ n: '稷', c: 2, ds: [d0, d0] }]);
    const jx = qx + 6, jy = qy; setT(jx, jy, '甕'); w.chests.set(U.key(jx, jy), [{ n: '稷', c: 2, ds: [d0, d0] }]);
    put(qx + 1, qy); g.cunAcc = 1; g.cunTick(0.6); const qun = g.qunAt(qx, qy), notQun = !g.qunAt(jx, jy);
    g.jarAge(10); const dq = w.chests.get(U.key(qx, qy))[0].ds, dj = w.chests.get(U.key(jx, jy))[0].ds;
    ok('v0.9.69: 囷 (「廩之圜者。从禾在囗中」) — a 甕 inside a ring of 籬 with no roof is 囷: its grain stops ageing (a plain 甕 ages at half speed)', qun && notQun && p.cun.wrote['囷'] && dq[0] === d0 + 10 && dj[0] === d0 + 5, { qun, notQun, dq, dj });
    w.chests.delete(U.key(qx, qy)); w.chests.delete(U.key(jx, jy));
    // 四、子：月裡有字
    put(well.x - 1, well.y); p.fx = 1; p.fy = 0; bag(['木', 1]); g.clearNight = () => false; g.moonUp = () => false; g.cunWellRead(); const dayNone = cnt('子') === 0 && p.cun.hint === 1;
    fakes(true); g.cunWellRead(); const got = cnt('子'); g.cunWellRead(); const once = cnt('子'); fakes(false);
    ok('v0.9.69: E at the village well on a clear moonlit night fishes up the component 子 (only one at a time); on other nights the water only shows the sky', dayNone && got === 1 && once === 1 && /月裡有字/.test(toasts()), { got, once });
    // 五、字：子在宀下（只在村地）
    const ox = ax + 20, oy = ay + 20; house(ox, oy); put(ox, oy); g.placeZi();
    const farNo = !p.cun.min && cnt('子') === 1 && !g.inCun(ox, oy);
    const hx = well.x + 10, hy = well.y; house(hx, hy); put(hx + 3, hy); g.placeZi(); const outNo = !p.cun.min && cnt('子') === 1;
    const grains0 = ['稻', '黍', '稷', '麥', '菽'].reduce((a, n) => a + cnt(n), 0);
    put(hx, hy); g.placeZi(); const m = p.cun.min, zi = E.list.find(e => e.type === '字'), r = w.houseRoom(hx, hy);
    const grains1 = ['稻', '黍', '稷', '麥', '菽'].reduce((a, n) => a + cnt(n), 0);
    ok('v0.9.69: 子 placed outside 村地 or outside a house does nothing; inside a house in 村地 it becomes the first 字民「字」 standing in that room', farNo && outNo && !!m && !!zi && cnt('子') === 0 && r && r.cells.indexOf(U.key(zi.x, zi.y)) >= 0 && p.cun.wrote['字'] === g.day(), { farNo, outNo, m, zi: zi && [zi.x, zi.y] });
    ok('v0.9.69: that moment 天雨粟 (six portions of grain fall) and that night 鬼夜哭 (no ghosts) — 《淮南子·本經訓》', grains1 - grains0 === 6 && g.cunCryNight() && /天雨粟/.test(toasts()), { grains0, grains1, cry: p.cun.cry, key: g.nightKey() });
    { const rain = g.fx.filter(f => f.type === 'grain'), drawn = [], real = g.renderer.drawGlyph, keepT = rain.map(f => f.t);
      rain.forEach((f, i) => { f.t = f.dur * (i % 2 ? 0.35 : 0.8); });   // 一半還在半空、一半剛落地
      g.renderer.drawGlyph = function (ch, color, x, y, size, rot, a) { if (ch === '粟') drawn.push({ y, size, a }); return real.apply(this, arguments); };
      let threw = null; try { g.renderer.draw(g, 0, g.animT || 0); } catch (e) { threw = String(e); } finally { g.renderer.drawGlyph = real; }
      rain.forEach((f, i) => { f.t = keepT[i]; });
      const T = g.renderer.tile, big = drawn.length > 0 && drawn.every(d => d.size >= T * 0.6);
      const high = rain.filter((f, i) => i % 2).every(f => f.h >= 6), floats = g.fx.filter(f => f.type === 'float' && f.text === '粟').length;
      ok('v0.9.70: 天雨粟 — the grain falls from the sky as big 粟 (fourteen of them, from six to ten tiles up, drawn above the night), no longer faint words floating upward', rain.length === 14 && high && big && !threw && floats === 0, { n: rain.length, drawn: drawn.length, size: drawn[0] && drawn[0].size / T, threw, floats }); }
    ok('v0.9.69: the 字民 can stand inside a house (other creatures cannot), cannot be struck, and E talks to him', E.canStand('字', zi.x, zi.y) && (() => { const hp = zi.hp; g.attack(zi); return zi.hp === hp; })() && (g.talkZi(zi), document.getElementById('talk-title').textContent === '字民「字」' && /我是字/.test(document.getElementById('talk-text').textContent)));
    g.talkPick('first');
    g.cunDoor({ x: well.pl.x + 3, y: well.pl.y }); const doorT = document.getElementById('talk-title').textContent, doorB = [...document.querySelectorAll('#talk-row button')].map(b => b.textContent.replace(/^\d+[\s\u3000]*/, '')).join('|'); g.talkPick('first');
    ok('v0.9.69: E on a village door asks it the way (and can still take the door down, after a second question)', doorT === '村門' && doorB === '知道了|拆下這扇門', { doorT, doorB });
    // v0.9.73：走玩家的路（按 E）——村門出村門的話、拆得下；自己放的門按 E 問路、也拆得下；字民兩格內，面前是甕照樣開甕
    { const bag0 = p.bag, sel0 = p.sel, zx = zi.x, zy = zi.y, dx = well.pl.x + 3, dy = well.pl.y, title = () => document.getElementById('talk-title').textContent, talkOn = () => !document.getElementById('talk').classList.contains('hidden');
      const press = () => { g.action = null; g.paused = false; g.pressGather(); };
      p.bag = []; p.sel = 0; g.barSig = ''; p.sta = Math.max(p.sta, 50);
      put(dx, dy - 1); p.fx = 0; p.fy = 1; press(); const t1 = title(), b1 = [...document.querySelectorAll('#talk-row button')].map(b => b.textContent.replace(/^\d+[\s　]*/, '')).join('|');
      g.talkPick(1); const ask1 = !document.getElementById('takeask').classList.contains('hidden'); g.takeYes(); g.updateAction(99); const took1 = w.get(dx, dy) !== '門' && cnt('門') === 1; setT(dx, dy, '門'); p.bag = [];
      const ax = well.x + 60, ay = well.y; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) setT(ax + i, ay + j, '草'); setT(ax, ay + 1, '門');
      put(ax, ay); p.fx = 0; p.fy = 1; press(); const t2 = title(); g.talkPick(1); g.takeYes(); g.updateAction(99); const took2 = w.get(ax, ay + 1) !== '門' && cnt('門') === 1;
      ok('v0.9.73: E on a village door opens the 村門 talk and 拆下這扇門 really takes it down (it used to fall into 問路 and never come down); E on a door you built asks the way in a talk with 拆下這扇門, and it comes down', t1 === '村門' && b1 === '知道了|拆下這扇門' && ask1 && took1 && t2 === '問路' && took2, { t1, b1, ask1, took1, t2, took2 });
      p.bag = []; zi.x = ax + 2; zi.y = ay; setT(ax, ay + 1, '甕'); w.chests.set(U.key(ax, ay + 1), []); put(ax, ay); p.fx = 0; p.fy = 1; press();
      const jar = !document.getElementById('chest').classList.contains('hidden') && !talkOn(); g.closeChest();
      setT(ax, ay + 1, '草'); w.chests.delete(U.key(ax, ay + 1)); press(); const talk2 = talkOn() && title() === '字民「字」'; if (talkOn()) g.talkPick('last');
      ok('v0.9.73: with the 字民 two tiles away, E on a 甕 in front opens the 甕 (it used to start a talk); facing open ground E still talks to him', jar && talk2, { jar, talk2 });
      zi.x = zx; zi.y = zy; p.bag = bag0; p.sel = sel0; g.barSig = ''; g.paused = false; }
    { const c = p.cun, m0 = c.min, zi0 = c.zi || 0, zn0 = c.ziNight, bag0 = p.bag; c.min = null; c.ziNight = undefined; fakes(true); p.bag = [];
      g.cunWellRead(); const a1 = cnt('子'); p.bag = []; g.cunWellRead(); const a2 = cnt('子');
      ok('v0.9.73: the village well gives one 子 a night (it used to give another each time you put the last one away)', a1 === 1 && a2 === 0 && (c.zi || 0) === zi0 + 1, { a1, a2 });
      fakes(false); c.min = m0; c.zi = zi0; c.ziNight = zn0; p.bag = bag0; g.barSig = ''; }
    { const c = p.cun, m = c.min; if (m) { const k1 = U.key(well.x + 1, well.y + 5), k2 = U.key(well.x - 1, well.y + 5), c1 = w.chests.get(k1), c2 = w.chests.get(k2), d = g.day(), keepM = Object.assign({}, m), crops = [...w.crops].map(([k, r]) => [k, r.t]), list0 = E.list.slice();
        w.chests.set(k1, [{ n: '稻', c: 2, ds: [d, d] }]); w.chests.set(k2, [{ n: '黍', c: 2, ds: [-100000, -100000] }]); m.day = d - 1; m.fed = d; m.roof = d;
        g.cunDay(); const rice = (w.chests.get(k1)[0] || { c: 0 }).c, millet = (w.chests.get(k2)[0] || { c: 0 }).c;
        ok('v0.9.73: the 字民 eats the oldest grain in the village first (it used to take whatever the first jar held)', rice === 2 && millet === 1, { rice, millet });
        if (c1) w.chests.set(k1, c1); else w.chests.delete(k1); if (c2) w.chests.set(k2, c2); else w.chests.delete(k2); c.min = m; Object.assign(m, keepM); for (const [k, t] of crops) { const r = w.crops.get(k); if (r) r.t = t; } E.list = list0; } }
    // 六、走遠了被收掉、回來照存檔放回
    E.remove(zi); put(hx + 3, hy); g.cunAcc = 1; g.cunTick(0.6); const back = E.list.find(e => e.type === '字');
    ok('v0.9.69: when the 字民 has been cleared away (far off, or a reload), coming back within forty tiles puts him back where he was', !!back && back.x === m.x && back.y === m.y);
    // 七、換日：吃村地甕櫃裡的穀，飽了村地的田快一成；連三天沒得吃就回字典
    const kx = hx + 3, ky = hy + 2; setT(kx, ky, '櫃'); w.chests.set(U.key(kx, ky), [{ n: '稻', c: 2, ds: [d0 - 3, d0 - 9] }]);
    const fk = U.key(hx - 3, hy + 2); setT(hx - 3, hy + 2, '田'); w.crops.set(fk, { c: '稷', t: w.time, f: 3 }); const t0 = w.crops.get(fk).t;
    const d = g.day(); m.day = d - 1; m.fed = d - 1; m.roof = d - 1; g.cunDay(); const box = w.chests.get(U.key(kx, ky));
    ok('v0.9.69: each day the 字民 eats one portion of grain (the oldest first) from a chest or jar in 村地, and on a fed day the fields in 村地 grow a tenth faster', box[0].c === 1 && box[0].ds[0] === d0 - 3 && m.fed === d && Math.abs(w.crops.get(fk).t - (t0 - D * 0.1)) < 1e-3, { box, fed: m.fed, d, dt: (t0 - w.crops.get(fk).t) / D });
    const sv = g.saveObj().player.cun;
    ok('v0.9.69: the save keeps the 字 written, the 字民 and the crying night', !!sv && sv.min && sv.min.x === m.x && sv.wrote['明'] && sv.cry === p.cun.cry);
    w.chests.set(U.key(kx, ky), []); m.day = d - 1; m.fed = d - 3; g.cunDay();
    ok('v0.9.69: three days with nothing to eat and he goes back to the dictionary (he does not die): no 字民 left, and the well gives 子 again on a moonlit night', !p.cun.min && !E.list.some(e => e.type === '字') && p.cun.left === 1 && /字回字典去了/.test(toasts()) && (p.cun.ziNight = -1, fakes(true), g.cunWellRead(), fakes(false), cnt('子') === 1));   // v0.9.73：一夜只撈一回，這裡當作是另一夜
    g.journalTab = 'see'; g.renderJournal(); const jb = document.getElementById('journal-body').textContent;
    ok('v0.9.69: the journal has a 字典 that copies 《說文》 for every 字 written', /字典/.test(jb) && /息止也。从人依木。/.test(jb) && /照也。从月从囧。/.test(jb) && /廩之圜者。从禾在囗中/.test(jb) && /乳也。从子在宀下，子亦聲。/.test(jb) && /回過字典 1 回/.test(jb));
    w.chests.delete(U.key(kx, ky)); w.crops.delete(fk);
    for (const [k, ch] of tiles) { const [x, y] = U.unkey(k); w.set(x, y, ch); }
    p.cun = keep.cun; w.time = keep.t; g.sunC = null; p.bag = keep.bag; p.sel = keep.sel; p.san = keep.san; p.sta = keep.sta; p.hurtT = keep.hurtT; p.sailing = keep.sail; p.swimming = keep.swim; g.barSig = '';
    p.x = p.rx = keep.x; p.y = p.ry = keep.y; p.fx = keep.fx; p.fy = keep.fy; E.px = p.x; E.py = p.y; E.list = E.list.filter(e => e.type !== '字'); g.xiuOn = false; g.mingNow = false; }
  // ============ v0.9.122：行字——做了就認得的字（只進字典、不給好處，使用者要「不麻煩」）；遠雷（14–40 格外只有天光與雷聲） ============
  { const keep = { cun: p.cun, bag: JSON.stringify(p.bag), sel: p.sel, tools: p.tools, tool: p.tool, sta: p.sta, san: p.san, cour: p.cour, hp: p.hp, fx: p.fx, fy: p.fy, list: g.ents.list.slice(), xing: g.xing, vd: g.viewDark, hl: g.hatLight, flash: g.renderer.flash, farQ: g.farQ, wp: g.boltWaterP };
    const nums = () => JSON.stringify([p.hp, p.hpMax, p.sta, p.staMax, p.san, p.food, p.warm, p.cour]);
    p.cun = {}; const n0 = nums(), first = g.xing('炙'), again = g.xing('炙'), n1 = nums(), day = p.cun.wrote && p.cun.wrote['炙'];
    ok('v0.9.122: 行字 — doing it the first time writes 炙 (「炮肉也。从肉在火上」) with the day; the second time says nothing; no number changes (life, stamina, ease, food, warmth, courage)', first === true && again === false && day === g.day() && n0 === n1 && /炮肉也/.test(toasts()), { first, again, day, n0, n1 });
    const calls = []; g.xing = function (ch) { calls.push(ch); return keep.xing.call(this, ch); };
    const tx = p.x + 30, ty = p.y + 30, tk = tx + ',' + ty, tHad = w.diff.has(tk) ? w.diff.get(tk) : null;
    w.set(tx, ty, '木'); g.finishGather({ type: 'gather', x: tx, y: ty, ch: '木', t: 0, dur: 1, useTool: false }); const byHand = calls.indexOf('析') < 0;
    w.set(tx, ty, '木'); g.finishGather({ type: 'gather', x: tx, y: ty, ch: '木', t: 0, dur: 1, useTool: true }); const byAxe = calls.indexOf('析') >= 0;
    if (tHad === null) w.diff.delete(tk); else w.diff.set(tk, tHad);
    const ox = p.x, oy = p.y, give = (n) => { p.tools = [{ n, c: 1, dur: G.ITEMS[n].dur }]; p.tool = 0; p.atkT = 0; p.sta = 100; p.fx = 1; p.fy = 0; };
    const fk = (ox + 1) + ',' + oy, fHad = w.diff.has(fk) ? w.diff.get(fk) : null; w.set(ox + 1, oy, '土');
    g.ents.list = []; give('石刀'); g.ents.add('狼', ox + 1, oy, { moveT: 99, calm: 9 }); g.pressGather(); const knife = calls.indexOf('伐') < 0;
    g.ents.list = []; give('石戈'); g.ents.add('狼', ox + 1, oy, { moveT: 99, calm: 9 }); g.pressGather(); const ge = calls.indexOf('伐') >= 0;
    if (fHad === null) w.diff.delete(fk); else w.diff.set(fk, fHad);
    g.addItem('土', 2); g.addItem('草', 1); p.sta = 100; g.craft('brick'); const brick = calls.indexOf('初') < 0;
    const rL = G.RECIPES.find(r => r.id === 'lining'); for (const m in rL.need) g.addItem(m, rL.need[m]); p.sta = 100; g.craft('lining'); const cloth = calls.indexOf('初') >= 0;
    g.ents.list = []; const eg = g.ents.add('鷹', ox + 2, oy + 2, { moveT: 99 }); g.addItem('魚', 1); const mr = Math.random; Math.random = () => 0; try { g.feedEagle(eg); } finally { Math.random = mr; } const tamed = calls.indexOf('友') >= 0 && eg.tame;
    g.viewDark = () => 0; g.hatLight = () => 2; g.update(0.001); const dayHat = calls.indexOf('光') < 0;
    g.viewDark = () => 1; g.update(0.001); const nightHat = calls.indexOf('光') >= 0; g.viewDark = keep.vd; g.hatLight = keep.hl;
    ok('v0.9.122: 行字 are written by things you already do — 析 felling a tree with an axe (not by hand), 伐 striking with a 戈 (not a 刀), 初 making clothes (not bricks), 友 taming an eagle, 光 a lit lamp hat in the dark (not by day)', byHand && byAxe && knife && ge && brick && cloth && tamed && dayHat && nightHat, { calls, byHand, byAxe, knife, ge, brick, cloth, tamed, dayHat, nightHat });
    const wr = p.cun.wrote, written = Object.keys(wr), allXing = ['光', '炙', '析', '伐', '秉', '初', '寒', '友'];
    const zh = g.ziHtml(), lists = /日常裡寫成的字/.test(zh) && /炮肉也/.test(zh) && /破木也/.test(zh) && /擊也。从人持戈/.test(zh) && !/禾束也/.test(zh) && !/凍也/.test(zh) && /還沒寫成過字/.test(zh);
    ok('v0.9.122: the journal’s dictionary lists only the 行字 already written (with 《說文》 and the day) and never the ones still to come — no checklist; with no village character yet it still points to the village', lists && written.every(k => allXing.indexOf(k) >= 0), { written, zh: zh.slice(0, 400) });
    { const save = JSON.parse(JSON.stringify(g.saveObj ? g.saveObj() : {})); ok('v0.9.122: the 行字 go in the save with the village’s characters (cun.wrote)', !save.player || (save.player.cun && save.player.cun.wrote && save.player.cun.wrote['伐'] === g.day()), save.player && save.player.cun); }
    p.cun = keep.cun; p.bag = JSON.parse(keep.bag); p.sel = keep.sel; p.tools = keep.tools; p.tool = keep.tool; p.sta = keep.sta; p.san = keep.san; p.cour = keep.cour; p.hp = keep.hp; p.fx = keep.fx; p.fy = keep.fy; g.ents.list = keep.list; g.xing = keep.xing; g.barSig = ''; g.buildBag();
    // 遠雷：十五到四十格外、畫面外；只有天光一閃，隔一會兒才響；不劈東西
    g.boltWaterP = 1; g.farQ = []; g.renderer.flash = 0; const T = g.renderer.tile, hx = Math.ceil(g.renderer.w / T / 2) + 1, hy = Math.ceil(g.renderer.h / T / 2) + 1, got = [];
    for (let i = 0; i < 40; i++) { const b = g.farBolt(); if (b) got.push(b); }
    const where = got.every(b => b.d > 14 && b.d <= 40 && (Math.abs(b.x - p.x) > hx || Math.abs(b.y - p.y) > hy)), delay = got.every(b => b.t >= 0.5 && b.t <= 2.2), farther = got.filter(b => b.d > 30).every(b => b.t > 1.3), flash = g.renderer.flash > 0 && g.renderer.flash <= 0.28;
    const b0 = got[0], prey = b0 && g.ents.add('狼', b0.x, b0.y, { moveT: 99, calm: 9 }), preyHp = prey && prey.hp, hp0 = p.hp, heard = [], th = SFX.thunder, bh = SFX.boltHit, wx0 = w.wx;
    SFX.thunder = (o) => heard.push(['t', o]); SFX.boltHit = (o) => heard.push(['h', o]);
    try { w.wx = ''; const q0 = g.farQ.length; g.weatherTick(0.2); const early = heard.length; g.weatherTick(3); const late = heard.filter(h => h[0] === 't').length;
      ok('v0.9.122: 遠雷 fall 15–40 tiles away and off screen; the sky flashes (fainter than a near bolt), and the thunder comes later the farther it is (0.5–2.2 s); it strikes nothing — a wolf standing on the spot and you keep every point of life', got.length > 10 && where && delay && farther && flash && q0 === got.length && early < q0 && late === q0 && g.farQ.length === 0 && (!prey || prey.hp === preyHp) && p.hp === hp0 && heard.every(h => h[0] !== 'h' || (h[1].d > 14 && h[1].d <= 40)), { n: got.length, where, delay, farther, flash: g.renderer.flash, q0, early, late, hx, hy, sample: got.slice(0, 3) }); }
    finally { SFX.thunder = th; SFX.boltHit = bh; w.wx = wx0; if (prey) g.ents.remove(prey); g.farQ = keep.farQ; g.renderer.flash = keep.flash; g.boltWaterP = keep.wp; }
  }
  // ============ v0.9.70：初履、逍遙的魄不再越來越快（使用者定） ============
  { const D = window.XIEYI.DIFF, keepDiff = g.diff, keepNight = g.nightNo, keepRed = p.redeemed, keepIdle = p.idle;
    const at = (k, n) => { g.diff = D[k]; g.nightNo = () => n; return g.ghostSpeed(); };
    const flat = at('easy', 19) === 1 && at('easy', 24) === 1 && at('easy', 200) === 1 && [19, 24, 200].every(n => at('story', n) === 0.7);   // v0.9.71：逍遙另慢三成
    const grow = ['normal', 'hard'].every(k => at(k, 19) === 1 && Math.abs(at(k, 24) - 1.2) < 1e-9 && at(k, 200) === 2);
    g.nightNo = keepNight;
    ok('v0.9.70: on 逍遙 and 初履 the 魄 keep their speed every night; on 人間 and 宗師 they still get a tenth faster every four nights from night twenty, up to double', flat && grow && D.easy.ghostFlat && D.story.ghostFlat && !D.normal.ghostFlat && !D.hard.ghostFlat);
    g.diff = D.easy; p.redeemed = true; p.idle = {}; g.togglePause(); const gb = document.querySelector('#pause-idle button[data-idle="ghost"]'), ghostFixed = !!gb && gb.disabled && /初履本來就是/.test(gb.textContent) && gb.classList.contains('on');
    g.toggleIdle('ghost'); const untouched = !p.idle.ghost; g.togglePause();
    ok('v0.9.70: on 初履 the 閒遊 switch 「魄不再越來越快」 is fixed on (初履本來就是) and cannot be toggled', ghostFixed && untouched, { text: gb && gb.textContent, dis: gb && gb.disabled, untouched });
    g.diff = keepDiff; p.redeemed = keepRed; p.idle = keepIdle; }
  // ============ v0.9.71：逍遙——燈不會壞、魄再慢三成、野獸不先動手（使用者定） ============
  { const D = window.XIEYI.DIFF, E = g.ents, DAYS = XIEYI.DAY, keep = { t: w.time, x: p.x, y: p.y, hp: p.hp, peace: E.peace, safe: w.lampSafe, rlp: w.rainLampP, hail: w.hail, list: E.list.slice(), lamps: w.lamps, crops: w.crops, scare: w.scarecrows, sail: p.sailing, swim: p.swimming };
    const tiles = new Map(), setT = (x, y, ch) => { const k = U.key(x, y); if (!tiles.has(k)) tiles.set(k, w.get(x, y)); w.set(x, y, ch); };
    const ox = g.spawn.x - 40, oy = g.spawn.y + 30; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) setT(ox + i, oy + j, '草');
    p.sailing = false; p.ship = null; p.swimming = false; p.x = p.rx = ox; p.y = p.ry = oy; E.px = ox; E.py = oy;
    ok('v0.9.71: 逍遙 is the only difficulty with unbreakable lamps, slower 魄 and peaceful beasts; a new game wires them into the world and the creatures', D.story.lampSafe && D.story.beastPeace && D.story.ghostK === 0.7 && ['easy', 'normal', 'hard'].every(k => !D[k].lampSafe && !D[k].beastPeace && !D[k].ghostK) && w.lampSafe === !!g.diff.lampSafe && E.peace === !!g.diff.beastPeace);
    // 燈：雨澆不壞、冰雹砸不壞（只在逍遙）
    const lx = ox + 2, ly = oy + 2; setT(lx, ly, '燈'); w.lamps = new Set([U.key(lx, ly)]); w.crops = new Map(); w.scarecrows = new Map(); w.rainLampP = 1; const tr0 = U.trueRand; U.trueRand = () => 0;
    w.lampSafe = true; w.rainLamps(); w.startHail(); const kept = w.get(lx, ly) === '燈';
    w.lampSafe = false; w.rainLamps(); const ruined = w.get(lx, ly) !== '燈';
    U.trueRand = tr0; w.hail = keep.hail; w.rainLampP = keep.rlp; w.lampSafe = keep.safe; w.lamps = keep.lamps; w.crops = keep.crops; w.scarecrows = keep.scare;
    ok('v0.9.71: on 逍遙 an outdoor lamp survives rain and hail (on the other difficulties the same rain ruins it)', kept && ruined, { kept, ruined });
    // 野獸：沒被惹不找人；惹了照常撲、消了氣又回去閒晃；小魔王、影子照舊
    w.time = Math.floor(w.time / DAYS) * DAYS + DAYS * 0.98; g.sunC = null; E.list = E.list.filter(e => e.tame);
    const near = (peace, angry) => { E.peace = peace; p.hp = 100; const wf = E.add('狼', ox + 1, oy, { moveT: 0 }); if (angry) { wf.angry = true; wf.angryAt = w.time; }
      const host = E.isHostile(wf); for (let i = 0; i < 30; i++) { wf.calm = Math.min(wf.calm || 0, 0); E.update(0.1, g); } const r = { host, hit: wf.warnT > 0 || p.hp < 100 || !!wf.warnAt || wf.atk > 0 }; E.remove(wf); return r; };
    const calm = near(true, false), wild = near(false, false), riled = near(true, true);
    ok('v0.9.71: on 逍遙 a wolf right beside you does not go for you and does not count as hostile; on the other difficulties the same wolf does', !calm.host && !calm.hit && wild.host && wild.hit, { calm, wild });
    ok('v0.9.71: hit it (angry) and it fights back as usual', riled.host && riled.hit, riled);
    E.peace = true; const cool = E.add('狼', ox - 3, oy, { moveT: 0 }); cool.angry = true; cool.angryAt = w.time - 25; E.update(0.1, g); const cooled = !cool.angry && !E.isHostile(cool); E.remove(cool);
    ok('v0.9.71: twenty breaths after you last hit it, it calms down and wanders again', cooled);
    const tooth = E.add('齒', ox + 3, oy - 3, {}), shade = E.add('豬', ox - 3, oy + 3, { shade: true });
    ok('v0.9.71: 小魔王 (鑿齒) and trial shadows stay hostile on 逍遙', E.isHostile(tooth) && E.isHostile(shade)); E.remove(tooth); E.remove(shade);
    E.peace = keep.peace; E.list = keep.list; p.hp = keep.hp; w.time = keep.t; g.sunC = null; p.sailing = keep.sail; p.swimming = keep.swim;
    for (const [k, ch] of tiles) { const [x, y] = U.unkey(k); w.set(x, y, ch); }
    p.x = p.rx = keep.x; p.y = p.ry = keep.y; E.px = p.x; E.py = p.y; }
  // ============ v0.9.76：連上 Steam 時遊戲裡不另跳成就通知；「無經」寫明代價 ============
  { const A = window.ACH, keepS = window.XIEYI_STEAM, box = document.getElementById('achpops'), pop = (st) => { window.XIEYI_STEAM = { unlock: () => 0, sync: () => 0, state: () => st }; g.achQ.length = 0; g.achShowing = false; box.innerHTML = ''; g.achQ.push('FIRE'); g.achNext(); return { shown: box.children.length, left: g.achQ.length }; };
    const on = pop('on'), off = pop('no-steam'); window.XIEYI_STEAM = keepS; g.achQ.length = 0; g.achShowing = false; box.innerHTML = '';
    ok('v0.9.76: with Steam on the game shows no achievement popup of its own (Steam\'s overlay does) and drops the queue; with Steam off it still shows', on.shown === 0 && on.left === 0 && off.shown === 1, { on, off });
    ok('v0.9.76: 無經 says what it costs — the layer stays and every later boss and 共工 is stronger (Chinese and English)', /往後的大魔王與共工都更強/.test(A.BY.NOJING.desc) && /never fades: every later great demon, and Gonggong, will be stronger/.test(A.BY.NOJING.enDesc)); }
  // ============ v0.9.75：觀星的五星、青龍拖鱗、魄來前一天沒燈帽就提醒 ============
  { const sky = g.sky, keepT = w.time, E = sky.ephem(g), pl = sky.planets(E), by = (n) => pl.find(q => q.P.n === n);
    const J = by('歲星'), M = by('熒惑'), V = by('太白'), Me = by('辰星');
    ok('v0.9.75: the sky has the five planets with their 《史記·天官書》 names (歲星 熒惑 填星 太白 辰星)', pl.length === 5 && ['歲星', '熒惑', '填星', '太白', '辰星'].every(n => !!by(n)), pl.map(q => q.P.n));
    w.time = 0;   // 第 0 日當 2027 年 2 月 4 日：木星（二月十日衝日）、火星（二月十九日衝日）都在太陽對面，金星是晨星
    const E0 = sky.ephem(g), P0 = sky.planets(E0), b0 = (n) => P0.find(q => q.P.n === n);
    ok('v0.9.75: on day 0 (as 2027-02-04) Jupiter and Mars are near opposition in Leo, Venus is a morning star 40–50° from the sun, Mercury stays within 28°', b0('歲星').elong > 160 && b0('熒惑').elong > 145 && b0('歲星').lon > 125 && b0('歲星').lon < 155 && b0('太白').elong > 35 && b0('太白').elong < 50 && P0.every(q => q.P.n !== '辰星' || q.elong < 28.5) && b0('太白').mag < -3.8 && b0('歲星').mag < -2.2 && b0('熒惑').mag < 0, P0.map(q => q.P.n + ' ' + q.lon.toFixed(0) + '° 離日 ' + q.elong.toFixed(0) + '° ' + q.mag.toFixed(1)));
    { let maxMe = 0, maxV = 0; for (let d = 0; d < 730; d += 2) { w.time = d * XIEYI.DAY; const Q = sky.planets(sky.ephem(g)); maxMe = Math.max(maxMe, Q.find(q => q.P.n === '辰星').elong); maxV = Math.max(maxV, Q.find(q => q.P.n === '太白').elong); }
      ok('v0.9.75: over two years (one Venus cycle needs 584 days) Mercury never strays more than about 28° from the sun and Venus reaches about 46°', maxMe < 29 && maxMe > 17 && maxV < 48.5 && maxV > 44, { maxMe, maxV }); }
    w.time = keepT;
    // 青龍拖鱗：螢幕上擺一隻，數畫了幾個「鱗」
    const R = g.renderer, orig = R.drawGlyph.bind(R); let scales = 0; R.drawGlyph = function (ch, ...rest) { if (ch === '鱗') scales++; return orig(ch, ...rest); };
    const dragon = { type: '青龍', x: p.x + 2, y: p.y - 2, rx: p.x + 2, ry: p.y - 2, bob: 0, hp: 500, id: 987654 }; g.ents.list.push(dragon); await sleep(150);
    R.drawGlyph = orig; g.ents.list = g.ents.list.filter(e => e !== dragon);
    ok('v0.9.75: the 青龍 trails four 「鱗」 behind its 「龍」 (docs/BOSSES.md 四神獸的形象)', scales >= 4 && scales % 4 === 0, scales);
    // 魄來前一天沒燈帽：停下來說一次；有燈帽（身上、囊裡、櫃裡）就不說
    const keep = { t: w.time, bag: p.bag.slice(), hat: p.worn['帽'], warned: Object.assign({}, p.warned), on: g.hatEveOn, cat: g.craftCat }, N = g.diff.ghost, D = XIEYI.DAY, isOpen = () => !hidden('talk');
    const at = (day, frac) => { w.time = (day - 1) * D + frac * D; };
    g.hatEveOn = true; p.bag = p.bag.filter(s => s.n !== '燈帽'); p.worn['帽'] = null; delete p.warned.hatEve; calm();
    at(N - 2, 0.5); await sleep(120); const early = isOpen();
    at(N - 1, 0.5); await sleep(150); const eve = isOpen() && /魄要來了/.test(document.getElementById('talk-title').textContent), txt = document.getElementById('talk-text').textContent;
    ok('v0.9.75: on the day before the first ghost night (day ' + (N - 1) + ') with no 燈帽 the game stops and says so once: 明晚, the 燈帽 recipe (麻布二、蠟燭一), and a fallback (火把、地上的燈)', !early && eve && /明晚/.test(txt) && /麻布二、蠟燭一/.test(txt) && /火把/.test(txt) && /燈/.test(txt) && g.paused, { early, eve, txt: txt.slice(0, 80) });
    g.talkPick(0); await sleep(80);
    ok('v0.9.75: its first button opens the craft panel on 燈火 (where 燈帽 is)', !hidden('craft') && g.craftCat === '燈火'); g.toggleCraft(); await sleep(40);
    at(N - 1, 0.7); await sleep(120); ok('v0.9.75: it is said only once', !isOpen());
    delete p.warned.hatEve; at(N, 0.4); await sleep(150); const late = isOpen() && /今晚/.test(document.getElementById('talk-text').textContent); if (isOpen()) g.talkPick('last');
    ok('v0.9.75: loaded on the ghost day itself (before dusk) it still warns, saying 今晚', late);
    delete p.warned.hatEve; g.addItem('燈帽', 1); at(N - 1, 0.5); await sleep(120); const withBag = isOpen(); if (withBag) g.talkPick('last');
    p.bag = p.bag.filter(s => s.n !== '燈帽'); const ck = U.key(p.x + 3, p.y + 3), had = w.chests.get(ck); w.chests.set(ck, [{ n: '燈帽', c: 1, fuel: 500 }]); delete p.warned.hatEve; await sleep(120); const withChest = isOpen(); if (withChest) g.talkPick('last');
    if (had) w.chests.set(ck, had); else w.chests.delete(ck);
    delete p.warned.hatEve; at(N, 0.9); await sleep(120); const night = isOpen(); if (night) g.talkPick('last');
    ok('v0.9.75: no reminder with a 燈帽 in the bag or in a chest, or once the ghost night has begun', !withBag && !withChest && !night, { withBag, withChest, night });
    w.time = keep.t; p.bag = keep.bag; p.worn['帽'] = keep.hat; p.warned = keep.warned; g.hatEveOn = keep.on; g.craftCat = keep.cat; g.barSig = ''; calm();
    ok('v0.9.75: 生存之道 has a 字型與授權 section naming the fonts and their licence', /字型與授權/.test(document.getElementById('help').textContent) && /SIL Open Font License/.test(document.getElementById('help').textContent) && /d3-celestial/.test(document.getElementById('help').textContent)); }
  // ============ v0.9.73：魄來的頭一夜 18／15／12／9、試玩照難度（使用者定甲）；審查找到的缺陷，各走一次玩家的路 ============
  { const D = window.XIEYI.DIFF, E = g.ents, CAL = window.CAL, keep = { diff: g.diff, t: w.time, ng: p.noGhostUntil, hp: p.hp, san: p.san, food: p.food, sta: p.sta, bag: p.bag, sel: p.sel, list: E.list.slice(), peace: E.peace, warned: p.warned, yu: JSON.stringify(p.yu || {}), nights: g.stats.nights, hurtT: p.hurtT, fires: g.fires, revive: p.reviveT, x: p.x, y: p.y, fx: p.fx, fy: p.fy };
    const T = (fn, dflt) => { try { return fn(); } catch (e) { return 'threw: ' + e; } };
    // 一、魄來的頭一夜
    const first = (k) => { g.diff = D[k]; p.noGhostUntil = 0; for (let d = 1; d <= 30; d++) { w.time = (d - 1) * DAY + DAY * 0.97; if (g.ghostNight()) return d; } return 0; };
    const nights = ['story', 'easy', 'normal', 'hard'].map(first);
    ok('v0.9.73: the first ghost night is 18 on 逍遙, 15 on 初履, 12 on 人間, 9 on 宗師 (it was 21, 21, 13, 9)', nights.join() === '18,15,12,9' && D.story.ghost === 18 && D.easy.ghost === 15 && D.normal.ghost === 12 && D.hard.ghost === 9, nights);
    // 二、試玩照難度：玩到魄來的頭一夜過完
    const sv = window.XIEYI_SERVER, keepDemo = sv.demo; sv.demo = {};
    const dn = ['story', 'easy', 'normal', 'hard'].map(k => (g.diff = D[k], g.demoNights()));
    const beyond = (k, day, isNight) => window.XIEYI.Game.demoBeyond({ v: 6, seed: 1, diff: k, brief: { day, night: isNight ? day : day - 1, isNight, level: 1, deaths: 0 }, world: { time: 0 }, player: { x: 0, y: 0 } });
    const bz = [beyond('hard', 10, false), beyond('story', 15, false), beyond('story', 19, false), beyond('easy', 15, true), beyond('easy', 16, false)];
    g.diff = D.normal; w.time = 12 * DAY + 0.5 * DAY; const end12 = g.demoOver(); w.time = 11 * DAY + 0.95 * DAY; const last12 = !g.demoOver() && g.nightNo() === 12;
    sv.demo = keepDemo;
    ok('v0.9.73: the demo runs to the dawn after the first ghost night of its difficulty — 18, 15, 12, 9 nights — and the start page marks a save past that as beyond the demo', dn.join() === '18,15,12,9' && !!bz[0] && !bz[1] && !!bz[2] && !bz[3] && !!bz[4] && end12 && last12, { dn, bz, end12, last12 });
    // 三、訛火：站在火上也算挨打（v0.9.72 把 hurtT 那一句吃進了註解）
    g.diff = D.normal; p.reviveT = 0; p.hp = 100; p.hurtT = 0; g.fires = [{ x: p.x, y: p.y, t: 5 }]; p.warned.falseFire = true; g.fireTick(0.5); const fireHurt = p.hurtT;
    ok('v0.9.73: standing in 畢方\'s false fire counts as being hurt again (no healing, no 休 while it burns)', fireHurt >= 0.9, { fireHurt });
    g.fires = keep.fires;
    // 四、雷正劈死了不給「雷擊不死」
    const ach0 = g.ach, got = []; g.ach = function (id) { got.push(id); }; const inHouse = w.smallHouse(p.x, p.y);
    p.hp = 5; g.boltStrike(p.x, p.y); const deadBolt = got.indexOf('BOLT') >= 0; p.hp = 100; got.length = 0; g.boltStrike(p.x, p.y); const liveBolt = got.indexOf('BOLT') >= 0; g.ach = ach0; p.hp = keep.hp; p.dead = false;
    ok('v0.9.73: a bolt that kills you does not give 雷擊不死; one you survive still does', inHouse || (!deadBolt && liveBolt), { inHouse, deadBolt, liveBolt });
    // 五、除夕夜按睡覺，就不算守歲（原本睡醒才看，已是元日，照樣算）
    const shou = T(() => { let cd = 1; while (CAL.festival(cd) !== 'chuxi' && cd < 800) cd++;
      const bx = p.x + 1, by = p.y, b0 = w.get(bx, by); w.time = cd * DAY + DAY * 0.92; E.list = E.list.filter(e => e.type !== '魄'); w.set(bx, by, '床'); p.yu = p.yu || {}; p.yu.shousui = null; p.yu.festDone = {};
      g.festTick(1); const made = !!p.yu.shousui; g.sleep(); const slept = !!(p.yu.shousui && p.yu.shousui.slept); g.festTick(1); const gotIt = (p.yu.festDone || {}).chuxi === g.festYear(cd);
      w.set(bx, by, b0); return { cd, made, slept, gotIt }; });
    ok('v0.9.73: sleeping through 除夕 night (pressing sleep at the bed) loses 守歲 — the check now runs before you sleep, not after you wake on 元日', shou.made && shou.slept && !shou.gotIt, shou);
    w.time = keep.t; E.list = keep.list.slice(); p.warned = keep.warned; p.yu = JSON.parse(keep.yu); g.stats.nights = keep.nights;
    // 六、逍遙：封豨叫來的群豕照常動手；野生的豬照舊不先動手
    E.peace = true; const hog = E.add('豬', p.x + 6, p.y + 6, { moveT: 99, callBy: '封豨' }), boar = E.add('豬', p.x - 6, p.y + 6, { moveT: 99 });
    ok('v0.9.73: on 逍遙 the boars 封豨 calls in still attack (they are the boss\'s move), wild boars still wait to be provoked', E.isHostile(hog) && !E.isHostile(boar));
    E.remove(hog); E.remove(boar); E.peace = keep.peace;
    // 七、《鹿鳴》《鷗鷺忘機》彈過，鹿與雀不跑
    const calmRun = (type) => { const e = E.add(type, p.x + 3, p.y, { moveT: 0, calm: 30 }); if (!e) return -1; for (let i = 0; i < 10; i++) { e.calm = 30; E.update(0.1, g); } const d = U.cheb(e.x, e.y, p.x, p.y); E.remove(e); return d; };
    const deerD = calmRun('鹿'), birdD = calmRun('雀');
    ok('v0.9.73: after 鹿鳴 a deer stays near you, after 鷗鷺忘機 a sparrow does too (they used to flee anyway)', deerD >= 0 && deerD <= 5 && birdD >= 0 && birdD <= 5, { deerD, birdD });
    E.list = keep.list.slice();
    // 八、琴一張一欄：絲弦只換那一張
    p.bag = []; p.sel = 0; g.addItem('琴', 1); g.addItem('琴', 1); const qins = p.bag.filter(s0 => s0.n === '琴').length; p.bag.push({ n: '絲', c: 2 }); p.sta = 50; g.craft('qinsilk');
    const silkN = p.bag.filter(s0 => s0.n === '琴' && s0.silk).length, plainN = p.bag.filter(s0 => s0.n === '琴' && !s0.silk).length;
    ok('v0.9.73: two 琴 take two slots and restringing gives silk to one of them only (the mark used to be shared by the whole stack)', qins === 2 && silkN === 1 && plainN === 1, { qins, silkN, plainN });
    // 九、撫琴時開著農書，數字鍵翻農書，不彈琴
    p.bag = [{ n: '琴', c: 1 }]; p.sel = 0; g.startQin(p.bag[0]); g.toggleNong('season'); const tab0 = g.nongTab;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit3', key: '3', bubbles: true })); const notes = g.qin ? g.qin.notes.length : -1, tab1 = g.nongTab;
    if (!document.getElementById('nong').classList.contains('hidden')) document.getElementById('nong').classList.add('hidden'); g.nongTab = tab0; g.stopQin(); g.paused = false;
    ok('v0.9.73: with the 農書 open while playing the 琴, the number keys turn the 農書\'s pages and play no note', notes === 0 && tab1 !== tab0, { notes, tab0, tab1 });
    // 十、粽、月餅的愜意一節一年一回
    const fest = T(() => { let fd = 1; while (CAL.festival(fd) !== 'duanwu' && fd < 800) fd++; w.time = fd * DAY + 0.5 * DAY; p.yu = p.yu || {}; p.yu.festFood = {}; p.bag = [{ n: '粽', c: 3 }]; p.sel = 0; p.food = 0; p.san = 10;
      g.useItem(); const s1 = p.san; g.useItem(); const s2 = p.san; return { s1, s2 }; });
    ok('v0.9.73: on 端午 the first 粽 adds the festival 愜意, the second one does not (each used to add it again)', fest.s1 > 10 && Math.abs(fest.s2 - fest.s1) < 1e-6, fest);
    w.time = keep.t; p.yu = JSON.parse(keep.yu);
    // 十一、逍遙換出去：荷包從現在起再算十八日（原本一換回來就判過期）
    w.purses.set('v0973test', { x: 0, y: 0, until: w.time - 1, deaths: [{ t: 0, until: w.time - 1 }] }); g.thawPurses(); const pr = w.purses.get('v0973test'); w.purses.delete('v0973test');
    ok('v0.9.73: leaving 逍遙 restarts the eighteen days on purses lying on the ground (they used to expire the moment you switched back)', pr.until >= w.time + 17.9 * DAY && pr.deaths[0].until >= w.time + 17.9 * DAY && /thawPurses/.test(String(g.changeDiff)));
    // 十二、雪地站著、雪域的冷、昏迷都存進存檔（原本讀檔就歸零，拿來刷）
    p.stillT = 12.5; p.stillX = p.x; p.stillY = p.y; p.snowT = 7.25; p.knock = 3; const so = g.saveObj(g.slot); const sp = so && so.player || {}; p.knock = 0; p.stillT = 0; p.snowT = 0;
    ok('v0.9.73: standing still in snow, the cold near snow and being knocked out are written into the save (a reload used to reset them)', sp.stillT === 12.5 && sp.snowT === 7.25 && sp.knock === 3 && sp.stillX === p.x, { stillT: sp.stillT, snowT: sp.snowT, knock: sp.knock });
    g.diff = keep.diff; w.time = keep.t; p.noGhostUntil = keep.ng; p.hp = keep.hp; p.san = keep.san; p.food = keep.food; p.sta = keep.sta; p.bag = keep.bag; p.sel = keep.sel; g.barSig = ''; E.list = keep.list; p.hurtT = keep.hurtT; p.reviveT = keep.revive; p.x = p.rx = keep.x; p.y = p.ry = keep.y; p.fx = keep.fx; p.fy = keep.fy; E.px = p.x; E.py = p.y; g.paused = false; }
  // ============ v0.9.79：逍遙的飽暖力愜（使用者定，照建議）：餓、冷、愜意都掉得慢一半，力回得快一半，七成就算吃飽穿暖 ============
  { const D = window.XIEYI.DIFF, keep = { diff: g.diff, food: p.food, warm: p.warm, sta: p.sta, san: p.san, hp: p.hp, vd: g.viewDark, awake: p.awake, warned: Object.assign({}, p.warned) };
    ok('v0.9.80: 魄 eat a quarter less sanity on 逍遙 (3 a breath; 初履 and 人間 4, 宗師 5)', D.story.ghostSan === 3 && D.easy.ghostSan === 4 && D.normal.ghostSan === 4 && D.hard.ghostSan === 5, [D.story.ghostSan, D.easy.ghostSan, D.normal.ghostSan, D.hard.ghostSan]);
    ok('v0.9.79: only 逍遙 has the softer stats (hunger 0.5, warmth loss ×0.5, stamina ×1.5, sanity loss ×0.5, content at 70)', D.story.hunger === 0.5 && D.story.warmK === 0.5 && D.story.staK === 1.5 && D.story.sanK === 0.5 && D.story.content === 70 && ['easy', 'normal', 'hard'].every(k => !D[k].warmK && !D[k].staK && !D[k].sanK && !D[k].content));
    calm(); g.ents.list = g.ents.list.filter(e => e.tame || U_cheb(e, p) > 14); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) w.set(p.x + i, p.y + j, '草');
    const run = (k, f) => { g.diff = D[k]; p.food = 60; p.warm = 60; p.sta = 40; p.san = 60; p.hp = p.hpMax; p.awake = 0; g.sanAcc = 0; if (f) f(); const b = { food: p.food, warm: p.warm, sta: p.sta, san: p.san }; g.updateStats(1); return { food: b.food - p.food, warm: b.warm - p.warm, sta: p.sta - b.sta, san: b.san - p.san }; };   // 不寐與每分鐘的鹿呦雀鳴不算進來
    g.viewDark = () => 1;   // 夜裡（暖往下掉）
    const S = run('story'), E = run('easy');
    g.viewDark = keep.vd;
    const r = (a, b) => b ? a / b : NaN;
    ok('v0.9.79: one breath at night on 逍遙 vs 初履: stamina comes back 1.5×; v0.9.101: food 10 vs 40.32 a day; v0.9.102: the night\'s cold 20 vs 50 a night; v0.9.100: sanity (not content) drops half as fast without 初履\'s extra 15%', Math.abs(r(S.food, E.food) - 10 / 40.32) < 1e-3 && Math.abs(r(S.warm, E.warm) - 20 / 50) < 1e-3 && Math.abs(r(S.sta, E.sta) - 1.5) < 1e-3 && Math.abs(r(S.san, E.san) - 0.5 / 1.15) < 1e-3 && E.warm > 0 && E.san > 0, { S, E });
    p.food = 75; p.warm = 75; p.sta = p.staMax * 0.75; g.diff = D.story; const cS = g.content(); g.diff = D.easy; const cE = g.content();
    ok('v0.9.79: 飽暖力 at seven and a half tenths is content on 逍遙 (sanity comes back) but not on 初履 (needs nine)', cS && !cE, { cS, cE });
    g.diff = keep.diff; p.food = keep.food; p.warm = keep.warm; p.sta = keep.sta; p.san = keep.san; p.hp = keep.hp; p.awake = keep.awake; p.warned = Object.assign(p.warned, keep.warned); }
  // ============ v0.9.72：逍遙的小魔王——下手九成、行動八成（使用者定） ============
  { const D = window.XIEYI.DIFF, E = g.ents, keep = { diff: g.diff, spd: E.miniSpd, hp: p.hp, san: p.san, fires: g.fires, warned: p.warned.falseFire, list: E.list.slice(), revive: p.reviveT };
    ok('v0.9.72: only 逍遙 cuts the 小魔王 down (damage 0.9, speed 0.8); a new game wires the speed into the creatures', D.story.miniDmg === 0.9 && D.story.miniSpd === 0.8 && ['easy', 'normal', 'hard'].every(k => !D[k].miniDmg && !D[k].miniSpd) && E.miniSpd === (g.diff.miniSpd || 1));
    const loss = (k, fn) => { g.diff = D[k]; p.reviveT = 0; p.hp = 100; p.san = 80; fn(); return { hp: 100 - p.hp, san: 80 - p.san }; };
    const tooth = E.add('齒', p.x + 6, p.y + 6, { moveT: 99 }), wolf = E.add('狼', p.x - 6, p.y + 6, { moveT: 99 }), harpy = E.add('雕', p.x + 6, p.y - 6, { moveT: 99 });
    const tS = loss('story', () => g.hit(tooth, 21)).hp, tE = loss('easy', () => g.hit(tooth, 21)).hp;
    const wS = loss('story', () => g.hit(wolf, 10)).hp, wE = loss('easy', () => g.hit(wolf, 10)).hp;
    const cS = loss('story', () => g.harpyCry(harpy)).san, cE = loss('easy', () => g.harpyCry(harpy)).san;
    const fire = (k) => loss(k, () => { g.fires = [{ x: p.x, y: p.y, t: 5 }]; p.warned.falseFire = true; g.fireTick(1); }).hp, fS = fire('story'), fE = fire('easy');
    p.fearT = 0;
    ok('v0.9.72: on 逍遙 a 小魔王 hits for nine tenths of 初履 (鑿齒 ram, 蠱雕 cry, 畢方 false fire); a wolf hits the same as on 初履', Math.abs(tS / tE - 0.9) < 1e-3 && Math.abs(wS - wE) < 1e-6 && Math.abs(cS / cE - 0.9) < 1e-3 && Math.abs(fS / fE - 0.9) < 1e-3, { tS, tE, wS, wE, cS, cE, fS, fE });
    const step = (spd) => { E.miniSpd = spd; tooth.moveT = 1; wolf.moveT = 1; tooth.warnT = 0; E.update(0.5, g); return [tooth.moveT, wolf.moveT]; };
    const [tSlow, wSlow] = step(0.8), [tFast, wFast] = step(1);
    ok('v0.9.72: on 逍遙 a 小魔王 moves at eight tenths (its step timer runs 0.8 as fast); other beasts are untouched', Math.abs(tSlow - 0.6) < 1e-6 && Math.abs(tFast - 0.5) < 1e-6 && Math.abs(wSlow - wFast) < 1e-6, { tSlow, tFast, wSlow, wFast });
    E.remove(tooth); E.remove(wolf); E.remove(harpy);
    g.diff = keep.diff; E.miniSpd = keep.spd; E.list = keep.list; p.hp = keep.hp; p.san = keep.san; g.fires = keep.fires; p.warned.falseFire = keep.warned; p.reviveT = keep.revive; }
  // ============ v0.9.65：逍遙（使用者定）；死了剩幾成看難度 ============
  { const D = window.XIEYI.DIFF, E = g.ents, keepDiff = g.diff, keepCour = p.cour, keepBag = p.bag, keepTools = p.tools, keepTool = p.tool, keepFight = p.fight, keepOut = p.bossOut;
    const keepAt = { x: p.x, y: p.y, fx: p.fx, fy: p.fy }, keepTime = w.time, keepPurses = new Set(w.purses.keys()), keepDeaths = p.deaths;   // 收拾時放回原處：後面的測試照人站的地方鋪地
    const home = () => { p.sailing = false; p.ship = null; p.swimming = false; p.x = p.rx = g.spawn.x; p.y = p.ry = g.spawn.y; E.px = p.x; E.py = p.y; p.moveT = 0; };
    g.diff = D.normal;
    ok('v0.9.65: 逍遙 has the numbers of 初履 (day, ghost night, damage both ways, rooms; hunger is half of 人間 since v0.9.79) and keeps everything on death; death keeps 初履 7/8, 人間 5/7, 宗師 4/6 tenths', D.story.day === D.easy.day && D.story.hunger === 0.5 && D.easy.hunger === 0.8 && D.story.ghost === 18 && D.easy.ghost === 15 && D.story.taken === D.easy.taken && D.story.dmg === D.easy.dmg && D.story.room === D.easy.room && D.story.ghostRoom === D.easy.ghostRoom && D.story.keep === 1 && D.story.bigKeep === 1 && D.easy.keep === 0.7 && D.easy.bigKeep === 0.8 && D.normal.keep === 0.5 && D.normal.bigKeep === 0.7 && D.hard.keep === 0.4 && D.hard.bigKeep === 0.6 && g.tier() === 'normal');
    // 一、各難度死了剩幾成（說法也照著寫）
    const dieAs = (k, big) => { g.diff = D[k]; home(); p.cour = 100; p.bag = [{ n: '木', c: 1 }]; p.tools = []; p.tool = -1; p.lastHit = big ? { kind: '力', by: '白虎', big: true, t: w.time } : null; p.hp = 0; g.die('傷'); const t = document.getElementById('dead-text').textContent, kp = p.deathKeep; g.respawn(); return { t, kp, c: p.cour }; };
    const e0 = dieAs('easy'), e1 = dieAs('easy', true), h0 = dieAs('hard'), h1 = dieAs('hard', true);
    ok('v0.9.65: 初履 keeps seven tenths (eight at a boss\'s hand) and 宗師 keeps four (six), and the death note says so', e0.c === 70 && /膽氣減三成/.test(e0.t) && e1.c === 80 && /死在白虎手上，膽氣只減兩成/.test(e1.t) && h0.c === 40 && /膽氣減六成/.test(h0.t) && h1.c === 60 && /只減四成/.test(h1.t), [e0, e1, h0, h1].map(o => o.c));
    // 二、逍遙
    g.diff = D.story; home();
    ok('v0.9.65: on 逍遙 the tables keyed by difficulty read the 初履 column', g.tier() === 'easy');
    const aw = p.awake; p.awake = 6; const wk = g.wakeK(); p.awake = aw;
    ok('v0.9.65: on 逍遙 staying awake is not punished (six days awake → no penalty)', wk === 0, wk);
    ok('v0.9.65: on 逍遙 the three 閒遊 switches are always on', g.idleOn('ghost') && g.idleOn('purse') && g.idleOn('death'));
    p.cour = 500; p.bag = [{ n: '木', c: 3 }]; p.tools = [{ n: '石劍', c: 1, dur: 40 }]; p.tool = 0; p.lastHit = null; const deaths0 = p.deaths, purses0 = w.purses.size, at0 = [p.x, p.y];
    p.hp = 0; g.die('傷'); const sv = g.saveObj ? g.saveObj() : null;
    ok('v0.9.65: dying on 逍遙 greys the screen with no buttons yet — no purse, courage and things untouched, the death counted, the save remembers why', p.dead && document.body.classList.contains('fallen') && !hidden('fall') && hidden('dead') && hidden('fall-row') && w.purses.size === purses0 && p.cour === 500 && p.bag.length === 1 && p.tools[0].dur === 40 && p.deaths === deaths0 + 1 && !!sv && sv.player.fallCause === '傷');
    await sleep(700);
    ok('v0.9.65: half a second later the two buttons appear (原地復活, 存檔回主頁)', !hidden('fall-row') && /原地復活/.test(document.getElementById('fall-up').textContent) && /存檔回主頁/.test(document.getElementById('fall-home').textContent));
    const near = E.add('狼', p.x + 2, p.y, { moveT: 99 }); near.hp = 50; const far = E.add('狼', p.x + 10, p.y, { moveT: 99 }); far.hp = 50; far.provoked = 20;
    g.fallPick('up');
    ok('v0.9.65: 原地復活 hides the buttons and counts down from 三', hidden('fall-row') && document.getElementById('fall-count').textContent === '三' && p.dead);
    await sleep(3250);
    const dmg = g.hurt(10, '力', { name: '狼' });
    ok('v0.9.65: three seconds later you stand up on the spot with courage and things as they were, untouchable for three seconds; the wolf two tiles away is pushed back, and the fighting wolves got back 5% of their life', !p.dead && hidden('fall') && !document.body.classList.contains('fallen') && p.x === at0[0] && p.y === at0[1] && p.cour === 500 && p.bag.length === 1 && p.tools[0].dur === 40 && p.hp >= 60 && dmg === 0 && p.reviveT > 0 && U_cheb(near, p) > 2 && Math.abs(near.hp - 58) < 1e-6 && Math.abs(far.hp - 58) < 1e-6, { dmg, rv: p.reviveT, nd: U_cheb(near, p), nh: near.hp, fh: far.hp });
    E.remove(near); E.remove(far);
    // 落水死的：站起來在最近的岸上
    const water = g.nearestTile(p.x, p.y, (x, y) => G.DB[w.get(x, y)].kind === 'water', 60);
    if (water) { p.x = p.rx = water[0]; p.y = p.ry = water[1]; p.swimming = true; p.swimT = 0; p.hp = 0; g.die('溺'); g.reviveHere();
      ok('v0.9.65: drowned on 逍遙 you stand up on the nearest shore, not in the water', !p.dead && !p.swimming && G.DB[w.get(p.x, p.y)].kind !== 'water' && w.walkable(p.x, p.y), [p.x, p.y, w.get(p.x, p.y)]); }
    // 戰中的大魔王回 5%，共工 3%
    const keepBoss = g.bossEnt, hog = { type: '豨', x: p.x + 4, y: p.y, hp: 1000, max: 2000 }, gong = { type: '共工', x: p.x + 6, y: p.y, hp: 1000, max: 10000 };
    E.list.push(hog); g.bossEnt = () => hog; g.fallHeal(); const hh = hog.hp; E.list.splice(E.list.indexOf(hog), 1);
    E.list.push(gong); g.bossEnt = () => gong; g.fallHeal(); const gh = gong.hp; E.list.splice(E.list.indexOf(gong), 1); g.bossEnt = keepBoss;
    ok('v0.9.65: when you stand up a boss in the fight gets back 5% of its life (2000 → +100) and 共工 3% (10000 → +300)', hh === 1100 && gh === 1300, [hh, gh]);
    // 魔王戰不限時，每三千息問一聲；認輸不罰
    p.cour = 500; p.tools = [{ n: '九閽鳴雷', c: 1, dur: 100 }]; p.bossOut = null;
    p.fight = { id: '封豨', at: U_r4(w.time - 3001), away: true, awayAt: U_r4(w.time - 2999), awaySum: 0 };
    const gone = g.bossClock(p.fight), asked1 = p.fight && p.fight.asked, talk1 = !hidden('talk') && /封豨的戰事/.test(document.getElementById('talk-title').textContent) && /打了 30\d\d 息/.test(document.getElementById('talk-text').textContent);
    g.talkPick(0); const again = g.bossClock(p.fight), quiet = hidden('talk') && p.fight.asked === 1;
    p.fight.at = U_r4(w.time - 6002); g.bossClock(p.fight); const asked2 = p.fight.asked; g.talkPick(1);
    ok('v0.9.65: on 逍遙 a boss fight has no time limit — away 2999 s and 3001 s in, nothing is lost, only a question (繼續／認輸) every 3000 s; 認輸 there costs nothing (courage and the god weapon\'s wear untouched)', !gone && asked1 === 1 && talk1 && !again && quiet && asked2 === 2 && !p.fight && p.cour === 500 && p.tools[0].dur === 100 && /逍遙，不罰/.test(toasts()), { gone, asked1, talk1, asked2, cour: p.cour, dur: p.tools[0].dur });
    // 收拾
    g.diff = keepDiff; p.cour = keepCour; p.bag = keepBag; p.tools = keepTools; p.tool = keepTool; p.fight = keepFight; p.bossOut = keepOut; p.reviveT = 0; home(); g.paused = false; g.barSig = ''; g.hudSig = '';
    for (const k of [...w.purses.keys()]) if (!keepPurses.has(k)) { const r = w.purses.get(k), [x, y] = U.unkey(k); w.bags.delete(k); w.purses.delete(k); w.set(x, y, r.was && r.was !== '包' ? r.was : '草'); }   // 這裡死出來的荷包收回
    w.time = keepTime; g.sunC = null; p.deaths = keepDeaths; p.x = p.rx = keepAt.x; p.y = p.ry = keepAt.y; p.fx = keepAt.fx; p.fy = keepAt.fy; E.px = p.x; E.py = p.y; }
  // ============ v0.9.64：觀星時銀河跟著天每幀動（原本每 0.12 息才重畫一次，一格一格跳） ============
  { const Sk = g.sky, D = window.XIEYI.DAY, keepT = w.time, keepR = w.rainUntil, keepN = w.nextRainAt; let n = 0;
    w.time = 210 * D + D * 0.02; g.sunC = null; w.rainUntil = 0; w.nextRainAt = w.time + 1e9;   // 朔日的半夜、晴：看得到銀河
    const d0 = Sk.drawMilky.bind(Sk); Sk.drawMilky = (th) => { n++; return d0(th); }; Sk.mwKey = null;
    const o = { az: 3, alt: 0.9, zoom: 1, culture: 'cn', now: 1, dt: 0.016, live: false, groundA: 0, horizonA: 1 };
    Sk.draw(g, o); const a = n; Sk.draw(g, Object.assign({}, o, { az: 3.002, now: 1.016 })); const b = n; Sk.draw(g, Object.assign({}, o, { az: 3.002, now: 1.032 })); const c = n;
    delete Sk.drawMilky; w.time = keepT; w.rainUntil = keepR; w.nextRainAt = keepN; g.sunC = null;
    ok('v0.9.64: while gazing, the Milky Way is redrawn on the very next frame after the view turns even a little (it used to wait 0.12 s and jump in steps); a frame with nothing moved reuses the cached layer', a === 1 && b === 2 && c === 2, { a, b, c }); }
  // ============ v0.9.54：二十八宿都記得到（尾宿在北緯 32° 最高只有 18.5°，原本過不了 25°） ============
  { const Sk = g.sky || window.XIEYI.sky, list = Sk && Sk.xiuNow ? Sk.xiuNow(g) : [], wei = list.find(a => a.n === '尾宿');
    const keepX = p.xiu; p.xiu = {}; const fake = [{ n: '尾宿', alt: wei ? wei.top - 2 : 16, top: wei ? wei.top : 18.5, south: true, mer: 0.5 }, { n: '心宿', alt: 20, top: 33, south: true, mer: 0.6 }]; g.noteXiu(fake);
    const seen = Object.keys(Object.values(p.xiu)[0] || {}); p.xiu = keepX;
    ok('v0.9.54: every mansion reports how high it can climb; 尾宿 (top ≈ 18.5°) counts within 4° of its top, 心宿 at 20° (it can reach 33°) still has to clear 25°', list.length === 28 && !!wei && wei.top > 17 && wei.top < 20 && seen.indexOf('尾宿') >= 0 && seen.indexOf('心宿') < 0, { n: list.length, top: wei && wei.top, seen }); }
  // ============ v0.9.53：門跟窗一樣透光（使用者定）：光照得出去、獸看得進來；戈照舊刺不穿門 ============
  { const R = g.renderer, lx = p.x - 30, ly = p.y - 30; for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) w.set(lx + dx, ly + dy, '草');
    for (let dx = -3; dx <= 3; dx++) w.set(lx + dx, ly - 2, dx === 0 ? '門' : '磚');
    const sh = R.lightShape(w, lx + 0.5, ly + 0.5, 6);
    const inside = (x, y) => { const pl = sh.poly; let c = false; for (let i = 0, j = pl.length - 2; i < pl.length; j = i, i += 2) { const xi = pl[i], yi = pl[i + 1], xj = pl[j], yj = pl[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    const through = inside(lx + 0.5, ly - 3.5) && w.clear(lx, ly, lx, ly - 4), wall = !inside(lx + 2.5, ly - 3.5) && !w.clear(lx + 2, ly, lx + 2, ly - 4), doorLit = inside(lx + 0.5, ly - 1.5);
    ok('v0.9.53: a door lets light and sight through like a window — the lamp lights the ground beyond it and can be seen through it; the brick beside it still blocks both; the door tile itself is lit where the rays reach', !G.DB['門'].opaque && through && wall && doorLit, [through, wall, doorLit]);
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) w.set(lx + dx, ly + dy, w.base(lx + dx, ly + dy)); }
  // ============ v0.6.8：玩家看得到的數一律整數，零頭攢著補（每下 53.13 → −53 −53 −53 −53 −54 …） ============
  { const pd = g.ents.add('豹', p.x + 30, p.y + 30, { moveT: 99, calm: 99 }); pd.hp = 1000; const seq = [];
    for (let i = 0; i < 8; i++) { pd.hp -= 53.13; seq.push(g.shown('dmg', 53.13, pd)); }
    const sumShown = seq.reduce((a, b) => a + b, 0);
    ok('v0.6.8: a 53.13 hit shows −53 four times, then −54 (the four 0.13s made 0.52), and the over-shown 0.48 is taken back later', seq.slice(0, 5).join(',') === '53,53,53,53,54' && seq.every(Number.isInteger) && Math.abs(sumShown - 53.13 * 8) < 0.5, seq);
    ok('…and the beast\'s shown remaining life is its life minus the numbers you saw', g.shownHp(pd) === 1000 - sumShown, [g.shownHp(pd), 1000 - sumShown]);
    g.ents.remove(pd);
    const halves = []; for (let i = 0; i < 6; i++) halves.push(g.shown('test-half', 0.5));
    ok('…half points alternate 1, 0, 1, 0 so they add up right', halves.join(',') === '1,0,1,0,1,0', halves);
    const keepT2 = p.tools, keepI2 = p.tool; p.tools = [{ n: '石劍', c: 1, dur: 40 }]; p.tool = 0;
    const near2 = (e) => e.type !== '龍' && U.cheb(e.x, e.y, p.x, p.y) <= 2; g.ents.list = g.ents.list.filter(e => !near2(e));   // 身邊別的生靈先請走，免得打到別隻
    const tg2 = g.ents.add('虎', p.x + 1, p.y, { moveT: 99, calm: 99 }); face(1, 0); p.atkT = 0; g.pressGather(); await sleep(30);
    const floats = g.fx.filter(f => f.type === 'float').map(f => f.text);
    ok('v0.6.8: damage floats and the facing hint show whole numbers only', floats.length > 0 && floats.every(t => !/\d\.\d/.test(t)) && !/\d\.\d/.test(document.getElementById('msg').textContent), [floats.slice(-2), document.getElementById('msg').textContent.slice(0, 40)]);
    g.ents.remove(tg2); g.ents.list = g.ents.list.filter(e => !near2(e)); p.tools = keepT2; p.tool = keepI2; g.barSig = ''; g.buildBag(); }
  // ============ v0.6.8：裝著東西的櫃放得進櫃、拿得回來；磚旁邊亮的磚也亮；村裡的墟、門不會自己長回來 ============
  { const X = p.x, Y = p.y; face(1, 0); const cx = X + 1, cy = Y, keep = w.get(cx, cy); w.set(cx, cy, '櫃'); w.chests.set(cx + ',' + cy, []);
    p.bag.push({ n: '櫃', c: 1, store: [{ n: '石', c: 3 }, { n: '木', c: 2 }] }); g.barSig = ''; g.openChest({ x: cx, y: cy }); await sleep(30);
    const bi = p.bag.findIndex(s => s.n === '櫃' && s.store); g.moveStack('bag', bi); const box = w.chests.get(cx + ',' + cy), inBox = box.find(s => s.n === '櫃');
    ok('v0.6.8: a 櫃 with things in it goes into another 櫃, things and all, and the panel says how many', !!inBox && inBox.store.length === 2 && !p.bag.some(s => s.n === '櫃' && s.store) && [...document.querySelectorAll('#chest-grid .slot')].some(el => el.textContent.indexOf('2樣') >= 0));
    g.moveStack('chest', box.indexOf(inBox)); const back = p.bag.find(s => s.n === '櫃' && s.store);
    ok('…and comes back out with its things still inside', !!back && back.store.length === 2 && back.store[0].n === '石' && !box.some(s => s.n === '櫃'));
    g.closeChest(); p.bag.splice(p.bag.indexOf(back), 1); w.chests.delete(cx + ',' + cy); w.set(cx, cy, keep); g.barSig = ''; g.buildBag(); }
  { const R = g.renderer, lx = p.x - 20, ly = p.y + 20; for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) w.set(lx + dx, ly + dy, Math.max(Math.abs(dx), Math.abs(dy)) === 3 ? '磚' : '草');
    w.set(lx, ly, '燈'); const vis = R.sight(w, lx, ly, 6), W = 13, at = (dx, dy) => vis[(dy + 6) * W + dx + 6];
    let ring = true, out = false; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === 3 && !at(dx, dy)) ring = false;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === 4 && at(dx, dy)) out = true;
    ok('v0.6.8: a lamp in a brick room lights every brick of its walls (a brick next to a lit tile is lit), but nothing beyond them', !!vis && ring && !out, [ring, out]);
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) w.set(lx + dx, ly + dy, w.base(lx + dx, ly + dy)); }
  { const vil = w.places.find(q => q.id === 'cun'); let rx = null, ry = null;
    if (vil) for (let dy = 0; dy < vil.h && rx === null; dy++) for (let dx = 0; dx < vil.w; dx++) if (w.base(vil.x + dx, vil.y + dy) === '墟') { rx = vil.x + dx; ry = vil.y + dy; break; }
    ok('v0.6.8: blank paper over a village 墟 is written back as earth, not as the ruin again (墟 never mends itself)', rx !== null && w.rewriteBlank(rx, ry) === '土' && w.rewriteBlank(p.x, p.y) === w.base(p.x, p.y), [rx, ry]); }
  g.save(); const sv = JSON.parse(localStorage.getItem('xieyi.live'));
  ok('save v6 (v0.9.21; v5 before) keeps sanity, courage, scarecrows and chests', sv && sv.v === 6 && typeof sv.player.san === 'number' && typeof sv.player.cour === 'number' && sv.world.scarecrows && sv.world.chests && sv.player.places.ta === 2);
  // —— 三格存檔：第一格沿用舊鍵；每格帶摘要
  { const ren = XIEYI.Game.diffRename('斷修蛇 · \u5927\u5e2b · 獨力；\u5165\u9580；\u8cc7\u6df1'); ok('v0.9.67: old feats that name the old difficulties (入門／資深／大師) read 初履／人間／宗師 when loaded', ren === '斷修蛇 · 宗師 · 獨力；初履；人間', ren); }
  ok('v0.9.41/v0.9.67: the difficulties are called 初履, 人間, 宗師 (keys easy / normal / hard unchanged), and v0.9.65 puts 逍遙 (key story) first', XIEYI.DIFF.easy.name === '初履' && XIEYI.DIFF.normal.name === '人間' && XIEYI.DIFF.hard.name === '宗師' && XIEYI.DIFF.story.name === '逍遙' && [...document.querySelectorAll('.diffrow button')].map(b => b.textContent).join('') === '逍遙初履人間宗師');
  ok('eight save slots: slot 1 keeps the old key, slots 2–8 get suffixes, autostart plays slot 1 (v0.9.41: autosaves go to the 繼續遊戲, xieyi.live)', XIEYI.Game.slotKey(1) === 'xieyi.save.v5' && XIEYI.Game.slotKey(2) === 'xieyi.save.v5.2' && XIEYI.Game.slotKey(3) === 'xieyi.save.v5.3' && XIEYI.Game.slotKey(8) === 'xieyi.save.v5.8' && XIEYI.Game.slotKey(0) === 'xieyi.live' && g.slot === 0 && g.home === 1);
  ok('the save carries a brief: day, night, level, deaths, slept nights', !!sv.brief && sv.brief.day === g.day() && sv.brief.night === g.nightNo() && sv.brief.level === g.level() && typeof sv.brief.deaths === 'number' && typeof sv.brief.nights === 'number', sv.brief);
  { const m = XIEYI.Game.summary(sv);
    ok('summary of a save names island, difficulty, day, night, level and time', m.seed === g.seed && m.diff === g.diff.name && m.day === g.day() && m.level === g.level() && /^第 \d+ 日$/.test(m.dayText) && /\d\d\/\d\d \d\d:\d\d/.test(m.whenText), m);
    const old = JSON.parse(JSON.stringify(sv)); delete old.brief; const mo = XIEYI.Game.summary(old);
    ok('an old save without a brief still gets day, night and level from time and courage', mo.day === m.day && mo.night === m.night && mo.level === m.level && mo.deaths === p.deaths);
    const t0 = w.time; w.time = 0; ok('v0.6.10: a save card names only the day — 第 N 日, no night', (() => { const at = (tt) => { w.time = tt; return XIEYI.Game.summary({ world: { time: tt, dayLen: DAY }, player: {}, savedAt: 1 }).dayText; }; return at(0) === '第 1 日' && at(DAY * 0.83) === '第 1 日' && at(DAY * 1.4) === '第 2 日' && at(DAY * 1.1) === '第 2 日'; })()); w.time = t0;
    const s1a = XIEYI.Game.readSave(1).savedAt; g.save(2); const s2 = XIEYI.Game.readSave(2);
    ok('saving into slot 2 writes slot 2 only and leaves slot 1 as it was', !!s2 && s2.seed === g.seed && s2.gid === g.gid && XIEYI.Game.readSave(1).savedAt === s1a && XIEYI.Game.readSave(3) === null);
    { const t9 = w.time; w.time += 1; g.save(); const lv = XIEYI.Game.readSave(0); w.time = t9;
      ok('v0.9.41: an autosave writes only the 繼續遊戲 (with this game\'s mark and home), never the eight slots', Math.abs(lv.world.time - (t9 + 1)) < 1e-6 && lv.gid === g.gid && lv.home === 1 && XIEYI.Game.readSave(1).savedAt === s1a && XIEYI.Game.readSave(2).savedAt === s2.savedAt, [lv.home, lv.gid === g.gid]); }
    XIEYI.Game.clearSave(2); ok('clearing slot 2 empties only slot 2', XIEYI.Game.readSave(2) === null && !!XIEYI.Game.readSave(1));
    g.toggleJournal(); const jslot = document.getElementById('journal-body').textContent.indexOf('自動存在「繼續遊戲」') >= 0; g.toggleJournal();
    ok('the journal says where this game is saved (v0.9.41: autosaves in the 繼續遊戲, and the last slot it went into)', jslot); }

  // ============ v0.8.22：神兵在製作欄「神兵」那一類就修得到（不必拿在手上），用過一半才修，料是鎢鋼的兩倍 ============
  { const keepB = p.bag, keepT = p.tools, keepI = p.tool, sta0 = p.sta, food0 = p.food, cat0 = g.craftCat;
    p.tools = [{ n: '石刀', c: 1, dur: 30 }]; p.tool = 0; p.bag = [{ n: '燭龍焚溟', c: 1, dur: 150 }, { n: '鐵', c: 10 }]; p.sta = 100; p.food = 100;
    g.craftCat = '神兵'; g.toggleCraft(); let row = document.querySelector('#craft-list .recipe.godfix');
    ok('v0.8.22: under 神兵 the first row mends a god weapon you are not holding — not yet, it is barely used', !!row && /修燭龍焚溟/.test(row.textContent) && /耐久 150／199/.test(row.textContent) && row.querySelector('button').disabled && /用過一半才能修/.test(row.textContent), row && row.textContent);
    p.bag[0].dur = 80; g.buildCraft(); row = document.querySelector('#craft-list .recipe.godfix'); row.querySelector('button').click();
    ok('v0.8.22: …used past half: one press mends it to full for 鐵 2 (twice the tungsten rate), 力 16, 飽 20; next time 鐵 4', p.bag[0].dur === 199 && p.bag[0].rg === 1 && g.count('鐵') === 8 && p.sta === 84 && p.food === 80 && /下次要鐵 4/.test(g.msgText), [p.bag[0].dur, g.count('鐵'), p.sta, p.food, g.msgText]);
    g.toggleCraft(); g.craftCat = cat0; p.bag = keepB; p.tools = keepT; p.tool = keepI; p.sta = sta0; p.food = food0; g.barSig = ''; }
  // ============ v0.8.22：「服了？服了！」的條件——全程宗師（換過別的難度就不算）、一顆十字星都沒拿；開局暗示一句 ============
  { const keepH = p.hardOnly, rd = () => JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))).player.hardOnly;
    p.hardOnly = true; g.save(); const s1 = rd(); p.hardOnly = false; g.save(); const s0 = rd();
    ok('v0.8.22: the save carries the "hard all the way" flag', s1 === true && s0 === false, [s1, s0, !!g.frozen, p.dead, g.slot]);
    const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))), dk = g.diff; delete sv.player.hardOnly; sv.diff = 'hard'; g.diff = XIEYI.DIFF.hard; g.load(sv); const oldHard = p.hardOnly;
    sv.player.hardOnly = true; g.diff = XIEYI.DIFF.normal; g.load(sv); const offHard = p.hardOnly; g.diff = dk;
    ok('v0.8.22: an older save on hard counts as hard so far (we cannot know); read on another difficulty, it is lost', oldHard === true && offHard === false, [oldHard, offHard]);
    p.hardOnly = keepH; }
  // ============ v0.8.23：共工的加成＝公式＋獨力（相加不相乘）；成就頁列「服了？服了！」的條件；第四顆珠輸了的樣子；宗師存檔換難度時的暗示 ============
  { const keep = { bosses: p.bosses, azure: p.azure, bai: p.bai, zhu: p.zhu, hardOnly: p.hardOnly, jingFor: p.jingFor, gongLost: p.gongLost, xuanjia: p.xuanjia }; p.xuanjia = {};
    p.bosses = { '封豨': { jing: false, solo: true }, '大風': { jing: false, solo: true }, '修蛇': { jing: false, solo: true } };
    ok('v0.8.23: 共工 after three crosses, all three slain alone: with its scroll 1.6 + 0.3 = 1.9; without, 1.6 × 1.2⁴ + 0.3 ≈ 3.6178 (added, not multiplied)', g.gongK(true) === 1.9 && Math.abs(g.gongK(false) - (1.6 * Math.pow(1.2, 4) + 0.3)) < 1e-4, [g.gongK(true), g.gongK(false)]);
    p.bosses = { '封豨': { jing: true, solo: false } }; ok('v0.8.23: …no cross, one slain with a guard: with the scroll ×1, without ×1.2', g.gongK(true) === 1 && g.gongK(false) === 1.2, [g.gongK(true), g.gongK(false)]);
    p.hardOnly = true; p.azure = false; p.bai = false; p.zhu = false; p.bosses = { '修蛇': { jing: false } }; p.jingFor = null; p.gongLost = undefined;
    const t = document.createElement('div'); t.innerHTML = g.teaseHtml(); const li = [...t.querySelectorAll('li')];
    ok('v0.8.23: the achievements list the conditions — hard all the way, no cross-star, the three slain without scrolls (1／3), (v0.8.34) no 玄甲, (v0.9.19) at most fifteen buff meals, no 共工 scroll, slay 共工 — and leave it a riddle', li.length === 7 && /十五頓/.test(li[4].textContent) && li.every(x => x.className === 'ok') && /1／3/.test(li[2].textContent) && /是不是最後藏著的那一件/.test(t.textContent), li.map(x => x.className + ':' + x.textContent));
    p.hardOnly = false; p.bai = true; p.bosses = { '修蛇': { jing: true } }; t.innerHTML = g.teaseHtml(); const li2 = [...t.querySelectorAll('li')];
    ok('v0.8.23: …the ones already broken are struck out (difficulty changed, a star taken, one slain with its scroll)', li2[0].className === 'no' && li2[1].className === 'no' && li2[2].className === 'no' && li2[3].className === 'ok', li2.map(x => x.className));
    p.bosses = { '封豨': { jing: false }, '大風': { jing: false }, '修蛇': { jing: false } }; p.gongLost = 'none'; const b1 = g.beadOf('共工'); p.jingFor = '共工'; p.gongLost = 'jing'; const b2 = g.beadOf('共工'); p.gongLost = undefined; const b3 = g.beadOf('共工'); p.jingFor = null; const b4 = g.beadOf('共工');
    ok('v0.8.23: the fourth bead — beaten by 共工 without its scroll, a small grey dot; beaten holding it, the red question mark stays; holding it, a red dot; otherwise a grey question mark', b1 === '' && b2 === 'trialOn' && b3 === 'got' && b4 === 'ask', [b1, b2, b3, b4]);
    Object.assign(p, keep); g.courSig = ''; }
  { const keepH = p.hardOnly, other = g.diff.key === 'easy' ? 'normal' : 'easy', hn = () => document.getElementById('pause-diff-hint');
    p.hardOnly = true; g.togglePause(); const before = hn().classList.contains('hidden'); g.changeDiff(other); const after = !hn().classList.contains('hidden') && /誰也不靠/.test(hn().textContent);
    g.togglePause(); g.togglePause(); const reset = hn().classList.contains('hidden'); g.togglePause();
    p.hardOnly = false; g.togglePause(); g.changeDiff(other); const notShown = hn().classList.contains('hidden'); g.togglePause(); clearTimeout(g.diffArmT); g.diffArm = null; p.hardOnly = keepH;
    ok('v0.8.23: in a save that has stayed on hard, arming another difficulty pops the same hint; not in other saves', before && after && reset && notShown, [before, after, reset, notShown]); }

  // ============ v0.8.24：大地圖放大縮小；龍淵十五到二十格那一圈的小礁 ============
  { const cv = document.getElementById('bigmap'); g.mapZoom = 0; g.toggleMap(); await sleep(60); const v1 = Object.assign({}, g.renderer.mapView), lab1 = document.getElementById('map-zoom').textContent;
    await press('Equal', 20); await sleep(30); const v2 = Object.assign({}, g.renderer.mapView);
    ok('v0.8.24: the big map zooms — + doubles it around you (×1 is everything you have walked)', v1.zoom === 1 && lab1 === '全圖' && v2.zoom === 2 && v2.N === Math.max(60, Math.round(v1.fitN / 2)) && Math.abs(v2.ox + v2.N / 2 - p.x) <= 1 && Math.abs(v2.oy + v2.N / 2 - p.y) <= 1 && document.getElementById('map-zoom').textContent === '×2', [v1.N, v2.N, v2.ox, p.x]);
    for (let i = 0; i < 14; i++) cv.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true }));
    const v3 = Object.assign({}, g.renderer.mapView);
    ok('v0.8.24: the wheel zooms too, halving the range each step, however far you have walked; v0.8.25: all the way in you see only the round thirty tiles about you (paper over the rest), written in glyphs', v3.N === 60 && v3.circle === 30 && !v2.circle && v3.zoom === Math.pow(2, g.mapZoom) && g.mapZoom === Math.ceil(Math.log2(v1.fitN / 60)) && v3.px >= 10 && document.getElementById('map-in').disabled && document.getElementById('map-zoom').textContent === '×' + v3.zoom, [v1.fitN, g.mapZoom, v3.N, v3.px, v3.circle]);
    const ox0 = g.renderer.mapView.ox; await press('ArrowRight', 20); const ox1 = g.renderer.mapView.ox; const px0 = p.x;
    ok('v0.8.24: zoomed in, the arrow keys move the map (not you)', ox1 - ox0 === Math.round(v3.N / 6) && p.x === px0, [ox0, ox1]);
    for (let i = 0; i < 14; i++) await press('Minus', 10); const v4 = g.renderer.mapView;
    ok('v0.8.24: − all the way back is the whole map again', v4.zoom === 1 && v4.N === v1.N && v4.ox === v1.ox && document.getElementById('map-out').disabled, [v4.N, v1.N]);
    g.toggleMap(); }
  { const zl = G.zones(g.seed).find(z => z.id === '青龍'), rs = G.reefs(g.seed), all = rs.flat(), T = (x, y) => G.baseTile(x, y, g.seed);
    const gap = rs.every((c, i) => rs.every((o, j) => j <= i || c.every(([x, y]) => o.every(([u, v]) => Math.max(Math.abs(x - u), Math.abs(y - v)) > 5))));
    ok('v0.8.24: 龍淵 has small reefs, four to ten tiles each, all fifteen to twenty tiles from its heart, which stays deep water; v0.8.25: two to five of them, five tiles of water apart at least', rs.length >= 2 && rs.length <= 5 && gap && rs.every(c => c.length >= 4 && c.length <= 10) && all.every(([x, y]) => { const d = Math.hypot(x - zl.x, y - zl.y); return d >= 15 && d <= 20 && G.DB[T(x, y)].kind !== 'water'; }) && T(zl.x, zl.y) === '淼' && T(zl.x + 10, zl.y) === '淼', rs.map(c => c.length));
    const keep = { x: p.x, y: p.y, fx: p.fx, fy: p.fy, sailing: p.sailing, ship: p.ship, swimming: p.swimming }, c0 = rs[0][0], nb = rs[0].find(([x, y]) => Math.abs(x - c0[0]) + Math.abs(y - c0[1]) === 1);
    p.sailing = false; p.ship = null; p.swimming = false; p.x = p.rx = nb[0]; p.y = p.ry = nb[1]; g.ents.px = p.x; g.ents.py = p.y; p.fx = c0[0] - nb[0]; p.fy = c0[1] - nb[1]; g.ents.list = g.ents.list.filter(e => !(e.x === c0[0] && e.y === c0[1]));
    g.addItem('灶', 1); hold('灶'); g.pressPlace(); const placed = w.get(c0[0], c0[1]) === '灶';
    ok('v0.8.24: …and on a reef you can set down a 灶 (the first tile of each reef is sand)', T(c0[0], c0[1]) === '沙' && placed, [T(c0[0], c0[1]), w.get(c0[0], c0[1]), g.msgText]);
    w.set(c0[0], c0[1], '沙'); g.removeItem('灶', 9); Object.assign(p, keep); p.rx = p.x; p.ry = p.y; g.ents.px = p.x; g.ents.py = p.y; }

  // ============ v0.8.25：存檔寫不進去要說一聲 ============
  { const toasts = () => [...document.querySelectorAll('#toasts .toast b')].filter(b => b.textContent === '存檔沒存進去').length, n0 = toasts(), real = Storage.prototype.setItem;
    Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); };
    let r1, r2; try { g.saveBad = 0; r1 = g.save(); r2 = g.save(); } finally { Storage.prototype.setItem = real; }
    const n1 = toasts(), body = [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent).find(t => t.indexOf('存檔沒存進去') === 0) || '';
    const r3 = g.save();
    ok('v0.8.25: when the browser will not take the save, a note says so once (space full: delete unused slots), not on every autosave; the next good save clears it', r1 === false && r2 === false && n1 - n0 === 1 && /空間滿了/.test(body) && r3 === true && g.saveBad === 0, [r1, r2, n1 - n0, body.slice(0, 40), r3, g.saveBad]); }

  // ============ v0.8.25：畢方、對空神兵青冥落羽、大風（大魔王）與大風卷、窒與亂 ============
  { const E = g.ents, DB = G.DB, keep = { x: p.x, y: p.y, fx: p.fx, fy: p.fy }, cour0 = p.cour, tk = p.tools, tl = p.tool, hpm = p.hpMax;
    const put = (x, y) => { p.sailing = false; p.ship = null; p.swimming = false; p.x = p.rx = x; p.y = p.ry = y; E.px = x; E.py = y; p.moveT = 0; };
    const clear = (cx, cy, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) w.set(cx + i, cy + j, '土'); };
    E.list = E.list.filter(e => e.tame); g.paused = true;
    // —— 畢方
    const fire = G.isles(g.seed).find(i => i.kind === '火'), land = fire && g.nearestTile(fire.cx, fire.cy, (x, y) => { const d = DB[w.get(x, y)]; return d.walk > 0 && d.kind !== 'water' && !d.bog && !G.zoneAt(x, y, g.seed); }, 60);
    if (land) put(land[0], land[1]); const onFire = g.fireIsle(); put(keep.x, keep.y); const atHome = g.fireIsle();
    ok('v0.8.25: 畢方 comes only on a 火島 (on land), not at home', !!land && onFire && !atHome, [fire && fire.name, onFire, atHome]);
    clear(p.x, p.y, 6); p.hpMax = Math.max(p.hpMax, 100); p.hp = p.hpMax;
    const bd = E.add('畢', p.x + 3, p.y, { moveT: 99, cryT: 99 });
    ok('v0.8.25: 畢方 has 600 at base, by difficulty like the other mini bosses (800 on 人間)', DB['畢'].hp === 600 && bd.max === g.bigHp(600) && (g.diff.key !== 'normal' || bd.max === 800), [bd.max]);
    g.fires = []; const b0 = [bd.x, bd.y]; E.birdHop(bd, g, p, false, false);
    ok('v0.8.25: it hops two at a time, and where it lands a 訛火 starts', U.cheb(bd.x, bd.y, b0[0], b0[1]) === 2 && g.fires.some(f => f.x === bd.x && f.y === bd.y), [b0, [bd.x, bd.y], g.fires]);
    p.hp = 50; g.fires = [{ x: p.x, y: p.y, t: 7 }]; g.fireTick(1); const burnt = U.r4(50 - p.hp); g.fireTick(7);
    ok('v0.8.25: standing in 訛火 burns 3 a breath (灼, not lessened); it dies out after seven', burnt === 3 && g.fires.length === 0, [burnt, g.fires.length]);
    g.fireMarks = []; g.fires = []; g.birdCry(bd); const mk = g.fireMarks.length, mine = g.fireMarks.some(m => m.x === p.x && m.y === p.y); g.fireTick(1.05);
    ok('v0.8.25: its cry rings three cells about you (yours too); a breath later they burn', mk === 3 && mine && g.fires.length === 3 && g.fireMarks.length === 0, [mk, mine, g.fires.length]);
    g.miniSig = null; g.miniBars(); const mb = document.getElementById('minibars').textContent;
    ok('v0.8.25: it gets a mini-boss bar of its own', /畢方/.test(mb), mb);
    p.hp = p.hpMax; g.removeItem('畢方羽', 99); g.kill(bd); const fe = g.count('畢方羽');
    ok('v0.8.25: slain, it leaves one or two 畢方羽 and its fires go out', (fe === 1 || fe === 2) && g.fires.length === 0 && p.codex['畢方'] >= 1, [fe, g.fires.length]);
    g.removeItem('畢方羽', 99);
    // —— 青冥落羽
    const rc = G.RECIPES.find(r => r.out === '青冥落羽');
    ok('v0.8.25: the sky god weapon 青冥落羽 is a 神兵 recipe — 畢方羽 6, 鎢鋼 3, 竹 6, 麻布 3, at 卅一重', !!rc && rc.cat === '神兵' && rc.need['畢方羽'] === 6 && rc.need['鎢鋼'] === 3 && rc.need['竹'] === 6 && rc.need['麻布'] === 3 && rc.level === 31, rc && rc.need);
    p.cour = 99999; g.courSig = ''; p.tools = [{ n: '青冥落羽', c: 1, dur: 199 }]; p.tool = 0; p.fx = 1; p.fy = 0;
    const full = U.r4(g.godDmg('青冥落羽') * g.dmgMult());
    const hp1 = E.add('雕', p.x + 6, p.y, { mode: 'circle', moveT: 99, diveT: 99, cryT: 99 }); p.atkT = 0; const tg = g.skyTarget(), h0 = hp1.hp; g.pressGather(); const dSky = U.r4(h0 - hp1.hp);
    ok('v0.8.25: E with 青冥落羽 shoots the 蠱雕 circling six away — full 120 (by difficulty; v0.9.33: 0.85 of it through its 20% hide and 10% ward) — and the silk ties it down (繳)', tg === hp1 && Math.abs(dSky - U.r4(full * 0.85)) < 0.01 && hp1.mode === 'tied' && hp1.tiedT === 2.5 && !!E.at(hp1.x, hp1.y), [dSky, full, hp1.mode]);
    hp1.mode = 'circle'; hp1.tiedT = 0; p.atkT = 0; g.pressGather();
    ok('v0.8.25: the same one cannot be tied again for ten breaths', hp1.mode === 'circle' && hp1.tieCD > 0, [hp1.mode, hp1.tieCD]);
    E.remove(hp1); const tg2 = E.add('虎', p.x + 4, p.y, { moveT: 99, calm: 99 }); p.atkT = 0; const t0 = tg2.hp; g.pressGather(); const dGround = U.r4(t0 - tg2.hp);
    ok('v0.8.25: on a beast on the ground it does only a tenth (the user: a bow would be turned on land and sea; v0.9.33: a tiger takes 0.925 of that)', Math.abs(dGround - U.r4(full * 0.1 * 0.925)) < 0.01, [dGround, full]);
    E.remove(tg2); p.tools = [{ n: '九閽鳴雷', c: 1, dur: 199 }]; p.tool = 0;
    const hx = E.add('雕', p.x + 1, p.y, { mode: 'dive', moveT: 99, cryT: 99 }); p.atkT = 0; const hh = hx.hp; g.pressGather(); const dH = U.r4(hh - hx.hp);
    ok('v0.8.25: 九閽鳴雷 now does half to what flies (蠱雕), as 燭龍焚溟 does (v0.9.33: 0.84 of the half)', Math.abs(dH - U.r4(g.godDmg('九閽鳴雷') * g.dmgMult() * 0.5 * 0.84)) < 0.01, [dH]); E.remove(hx);
    // —— 大風
    const z = g.bossZone('大風'), kW = g.windK();
    ok('v0.8.25: 陸海比 — the sea share of 青丘 (as first generated) cuts 大風 by up to 14%', kW >= 0.86 && kW < 1, kW);
    put(z.x, z.y); clear(z.x, z.y, 8); p.inBoss = p.inBoss || {}; p.inBoss['大風'] = true; p.hp = p.hpMax; p.sta = p.staMax; p.lockT = 0; p.guardT = 0;
    g.startFight('大風', 'jing'); const wd = g.bossEnt();
    ok('v0.8.25: in 青丘 the fight with 大風 starts; it is up in the sky; its life is 1600 by difficulty × 加成 × 陸海比', !!wd && wd.type === '大風' && wd.state === 'sky' && Math.abs(wd.max - U.r4(g.bigHp(1600) * g.buffK() * kW)) < 0.01, [wd && wd.max, kW]);
    Object.assign(wd, { x: p.x + 1, y: p.y, rx: p.x + 1, ry: p.y, moveT: 99, diveCD: 99, whirlCD: 99, galeCD: 99, sandCD: 99 });
    ok('v0.8.25: up in the sky it cannot be struck by hand nor by the 3-cell god weapons, even right overhead', !E.at(p.x + 1, p.y) && E.rectDist(wd, p.x, p.y) === Infinity && !E.beastAt(p.x + 1, p.y));
    p.tools = [{ n: '青冥落羽', c: 1, dur: 199 }]; p.tool = 0; wd.x = wd.rx = p.x + 6; p.atkT = 0; const w0 = wd.hp; g.pressGather();
    ok('v0.8.25: 青冥落羽 hits it in the sky in full and ties it down (繳) — then it can be struck by hand (v0.9.33: 大風 hide and ward 30% each, 0.7)', Math.abs(w0 - wd.hp - U.r4(full * 0.7)) < 0.01 && wd.state === 'tied' && E.at(wd.x, wd.y) === wd, [w0 - wd.hp, wd.state]);
    wd.state = 'perch'; wd.claws = 0; wd.x = wd.rx = p.x + 1; p.hp = p.hpMax; p.fearT = 0; p.chokeT = 0;
    g.windClaw(wd); const c1 = p.chokeT, f1 = p.fearT; g.windClaw(wd); const f2 = p.fearT; g.windClaw(wd); const f3 = p.fearT;
    ok('v0.8.25: 入木三分 — each claw chokes you (窒, 4 breaths); the second adds 懼 1.5, the third deep 懼 3', c1 === 4 && !f1 && f2 === 1.5 && f3 === 3 && wd.claws === 3, [c1, f1, f2, f3]);
    p.sta = 50; const san0 = p.san; g.chokeTick(1); const dSta = U.r4(50 - p.sta);
    g.addItem('果', 1); p.sel = p.bag.findIndex(s2 => s2.n === '果'); const fr0 = g.count('果'); g.useItem(); const ate = g.count('果') !== fr0, eatMsg = g.msgText;
    ok('v0.8.25: 窒 — 力 drains 3 a breath (by difficulty; 朱雀 lessens it), 愜意 half that; you cannot eat while choked', Math.abs(dSta - U.r4(3 * g.kindMult('窒') * g.buffK() * kW)) < 0.01 && p.san < san0 && !ate && /咽不下/.test(eatMsg), [dSta, eatMsg]);
    g.removeItem('果', 9); p.chokeT = 0; p.chokePer = 0; p.fearT = 0; p.sta = p.staMax; p.hp = p.hpMax;
    const pz = [p.x, p.y]; g.windWhirl(wd, { x: p.x - 1, y: p.y, t: 0 });
    ok('v0.8.25: 扶搖 — standing in the whirl you are thrown away and dizzy (亂, 2.5)', U.cheb(p.x, p.y, pz[0], pz[1]) >= 2 && p.confuseT === 2.5, [pz, [p.x, p.y], p.confuseT]);
    const bx0 = p.x, by0 = p.y; g.keys.clear(); g.keys.add('KeyW'); p.moveT = 0; g.handleMove(0.016); g.keys.clear();
    ok('v0.8.25: 亂 — the arrow keys are turned 90°: W goes east', p.x === bx0 + 1 && p.y === by0, [[bx0, by0], [p.x, p.y]]);
    p.confuseT = 0; p.moveT = 0; p.rx = p.x; p.ry = p.y; clear(p.x, p.y, 6);
    const gx = p.x, gy = p.y; w.set(gx + 3, gy, '磚'); w.set(gx + 4, gy + 1, '木'); p.hp = p.hpMax; const hpG = p.hp;
    g.windGale(wd, { x: gx - 2, y: gy, dx: 1, dy: 0 }, E.galeCells({ x: gx - 2, y: gy, dx: 1, dy: 0 }));
    ok('v0.8.25: 摧屋拔木 — the gale blows a brick into 墟, uproots a tree, strikes you and pushes you two along', w.get(gx + 3, gy) === '墟' && w.get(gx + 4, gy + 1) === '土' && p.hp < hpG && p.x === gx + 2 && p.y === gy, [w.get(gx + 3, gy), w.get(gx + 4, gy + 1), [p.x - gx, p.y - gy]]);
    p.hp = p.hpMax; const hpS = p.hp; g.windSand(wd, [[p.x, p.y]]); const sandHit = p.hp < hpS; p.hp = p.hpMax; const rn = g.roofedNow; g.roofedNow = () => true; g.windSand(wd, [[p.x, p.y]]); const sandRoof = p.hp === p.hpMax; g.roofedNow = rn;
    ok('v0.8.25: 飛沙走石 — a stone on your cell strikes you; a roof keeps it off', sandHit && sandRoof, [sandHit, sandRoof]);
    const f = p.fight; E.remove(wd); f.x = gx + 5; f.y = gy - 3; g.bossTick(0.01); const wd2 = g.bossEnt();
    ok('v0.8.25: gone from the field (as after loading a save), it comes back up in the sky where it was', !!wd2 && wd2.state === 'sky' && wd2.x === gx + 5 && wd2.y === gy - 3, wd2 && [wd2.x - gx, wd2.y - gy, wd2.state]);
    const tro = Object.assign({}, p.trophies || {}), feats = (p.feats || []).length; wd2.hp = 1; p.atkT = 0; g.kill(wd2); g.courSig = ''; g.updateHUD();
    ok('v0.8.25: slain, 大風 gives 風羽 and lights 鳳翎 on the soul ring; with its scroll the bead is red', !!(p.bosses || {})['大風'] && p.trophies['大風'].n === '風羽' && document.getElementById('soulring').classList.contains('z') && g.beadOf('大風') === 'won' && !p.fight, [p.trophies['大風'], g.beadOf('大風')]);
    delete p.bosses['大風']; p.trophies = tro; p.feats.length = feats; if (p.codex) delete p.codex['大風']; p.scrolls = (p.scrolls || []).filter(x => x.id !== '大風');
    // —— 大風卷
    const xz = g.turtleZone; put(xz.x, xz.y + 2); clear(xz.x, xz.y + 2, 3); p.trial = null; p.jingFor = null;
    g.startTrial('大風', 0.6); const sd = E.list.find(o => o.shade === '風影');
    ok('v0.8.25: 玄武\'s 大風卷 — a 風影 (60%) comes up in the sky over 玄洲, 6–12 from you', !!sd && sd.type === '大風' && sd.state === 'sky' && Math.hypot(sd.x - xz.x, sd.y - xz.y) <= xz.r && U.cheb(sd.x, sd.y, p.x, p.y) >= 6 && sd.max === g.bigHp(1600 * 0.6 * g.trialK()), sd && [sd.max, sd.state]);
    g.endTrial(); p.trialTries = {};
    g.paused = false; p.tools = tk; p.tool = tl; p.cour = cour0; g.courSig = ''; p.hpMax = hpm; p.hp = p.hpMax; p.chokeT = 0; p.confuseT = 0; p.fearT = 0; g.fires = []; g.fireMarks = [];
    put(keep.x, keep.y); p.fx = keep.fx; p.fy = keep.fy; E.list = E.list.filter(e => e.tame); }

  // ============ v0.8.26：海上多陸——新開的島是第二版：外島大一些、海上散著孤嶼；孤嶼避開大魔王的戰場（ZONE_DEFS 的 ground 照抄 BOSSES 的 r） ============
  { const sd = g.seed, sk = G.skerries(sd), near = sk.filter(s => s.kind !== '泉').sort((a, b) => Math.hypot(a.cx, a.cy) - Math.hypot(b.cx, b.cy))[0];
    g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
    ok('v0.8.26: a new island is made with the newest generation (v0.9.5: the fourth; v0.9.91: the fifth, saved as world.gen 5), with 孤嶼 out on the open sea', G.GEN === 5 && G.GEN_NEW === 5 && sv.world.gen === 5 && sk.length >= 100, [G.GEN, sv.world.gen, sk.length]);
    const far = Math.ceil(near.r) + G.SKERRY_SHOAL + 1, T = (x, y) => G.baseTile(x, y, sd);
    ok('v0.8.26: a 孤嶼 is land at its heart and open deep sea beyond its shallows', G.DB[T(near.cx, near.cy)].kind !== 'water' && [[far, 0], [-far, 0], [0, far], [0, -far]].every(([dx, dy]) => T(near.cx + dx, near.cy + dy) === '淼'), [near, T(near.cx, near.cy)]);
    const keep = { x: p.x, y: p.y }; p.x = near.cx; p.y = near.cy; const pn = g.placeName(); p.x = keep.x; p.y = keep.y;
    ok('v0.8.26: standing on one, the status bar says 孤嶼', /^孤嶼 · /.test(pn), pn);
    const pb = p.bosses; p.bosses = {}; const gr = ['修蛇', '封豨', '大風'].map(id => { const z = g.bossZone(id); return { id, g: z.ground, inside: g.inBossLand(z.x + z.ground - 1, z.y), outside: !g.inBossLand(z.x + z.ground + 2, z.y), clear: sk.every(s => Math.hypot(s.cx - z.x, s.cy - z.y) >= z.ground + s.r + G.SKERRY_SHOAL) }; }); p.bosses = pb;
    ok('v0.8.26: each boss ground in ZONE_DEFS is the one the fight uses (修蛇 120, 封豨 100, 大風 100), and no 孤嶼 lies inside it', gr.every(o => o.inside && o.outside && o.clear) && gr.map(o => o.g).join() === '120,100,100', gr); }

  // ============ v0.8.27：第三版——陸地約四成；一千二百格以上的陸塊才長膽氣、請你取名；傳送點網走近點亮 ============
  { const sd = g.seed, net = G.gateNet(sd).list, home = net.find(o => o.home), keep = { x: p.x, y: p.y, fx: p.fx, fy: p.fy };
    const put2 = (x, y) => { p.sailing = false; p.ship = null; p.swimming = false; p.x = p.rx = x; p.y = p.ry = y; g.ents.px = x; g.ents.py = y; p.moveT = 0; };
    let n = 0, l = 0; const R = G.WORLD_R; for (let y = -R + 10; y < R; y += 16) for (let x = -R + 10; x < R; x += 16) { n++; if (G.DB[G.natTile(x, y, sd)].kind !== 'water') l++; }
    g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
    ok('v0.8.27: a new island is the third generation (v0.9.5: the fourth — the third\'s rules on the 1600 paper; v0.9.91: the fifth, on the 2400 paper; saved so) — about four tenths of the paper is land', G.GEN === 5 && sv.world.gen === 5 && l / n > 0.33 && l / n < 0.47, [G.GEN, sv.world.gen, (l / n).toFixed(3)]);
    ok('v0.8.27: a 建木 stands near the origin from the start, already lit', !!home && Math.hypot(home.x, home.y) < 60 && w.get(home.x, home.y) === '建' && !!(p.gates || {})['n:' + home.id], home);
    const inBand = (o) => G.zones(sd).some(z => { const d = Math.hypot(o.x - z.x, o.y - z.y), T = G.zoneTerr(z); return d >= T && d <= T + G.GATE_RING; });
    const lg = net.find(o => o.type === 'land' && !o.home && !inBand(o)), m1 = G.massAt(lg.x, lg.y, sd);
    const standOn = (tx, ty, m) => g.nearestTile(tx, ty, (x, y) => (x !== tx || y !== ty) && w.walkable(x, y) && G.DB[w.get(x, y)].kind !== 'water' && !g.ents.at(x, y) && (!m || G.massAt(x, y, sd) === m), 60);
    const st1 = standOn(lg.x, lg.y, m1); p.masses = {}; p.massOrder = []; p.massNames = {}; const c0 = p.cour, lit0 = !!p.gates['n:' + lg.id];
    put2(st1[0], st1[1]); g.updateStats(0.05);
    ok('v0.8.27: setting foot on a land over 1,200 tiles: the game waits for you to name it; the 建木 three tiles off lights up', !!g.naming && g.naming.kind === 'mass' && !hidden('namebox') && g.paused && m1.area > G.MASS_MIN && !lit0 && !!p.gates['n:' + lg.id], [!!g.naming, p.cour - c0, m1.area, lit0]);
    // v0.8.28 使用者定：不打字取名（敏感詞），從系統生成的地名挑；地名池比這張紙上的陸塊、陸上與海上傳送點都多
    const NP = G.namePools(sd), opts = () => [...document.querySelectorAll('#name-opts button')].map(b => b.textContent.replace(/^[0-9=-]\s*/, '')), o1 = opts(), key = (code) => window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
    const nl = NP.counts, allN = NP.mass.concat(NP.land, NP.sea);
    ok('v0.8.28: no typing — the box offers names from the pool; each pool holds more names than this paper has lands, land gates, sea gates (v0.8.29: twelve at a time, old place names from the classics, shuffled per paper)', !document.getElementById('name-input') && o1.length === 12 && o1[0] === NP.mass[0] && o1.every(n => NP.mass.indexOf(n) >= 0) && ['mass', 'land', 'sea'].every(k => NP[k].every(n => G.NAME_LIST[k].indexOf(n) >= 0)) && NP.mass.slice(0, 12).join() !== G.NAME_LIST.mass.slice(0, 12).join() && NP.mass.length >= nl.mass + 12 && NP.land.length >= nl.land + 12 && NP.sea.length >= nl.sea + 12 && new Set(allN).size === allN.length && nl.land === net.filter(o => o.type === 'land' && !o.home).length && nl.sea === net.filter(o => o.type === 'sea').length, [o1, nl, NP.mass.length, NP.land.length, NP.sea.length]);
    ok('v0.8.30: no real-world place names in the pools (太華山, 王屋山, 崑崙, 蓬萊, 合浦, 雲夢, 天池, 龍門…) — land and sea have their own lists', !allN.some(n => ['太華山', '王屋山', '太行山', '崑崙', '蓬萊', '長洲', '合浦', '雲夢', '天池', '龍門', '碣石', '華胥', '瑤池', '青要山'].indexOf(n) >= 0) && !G.NAME_LIST.land.some(n => G.NAME_LIST.sea.indexOf(n) >= 0) && NP.sea.every(n => G.NAME_LIST.sea.indexOf(n) >= 0), allN.filter(n => ['太華山', '崑崙', '蓬萊', '天池'].indexOf(n) >= 0));
    ok('v0.8.28: no place name in the pools is a lair\'s, a region\'s, or 原點', !allN.some(n => G.zones(sd).some(z => z.name === n) || Object.values(G.REGION_NAMES).indexOf(n) >= 0 || n === '原點' || n === '本島'), allN.slice(0, 12));
    key('Space'); const o2 = opts(); key('Minus');
    ok('v0.8.29: the space bar shows the next twelve; the top row 1–9, 0, −, = picks — − takes the eleventh, on the status bar', o2.length === 12 && o2.every(n => o1.indexOf(n) < 0) && p.massNames[m1.id] === o2[10] && g.placeName().indexOf(o2[10] + ' · ') === 0, [o2, p.massNames[m1.id], g.placeName()]);
    o2[2] = o2[10];   // 下面照舊用 o2[2] 指這塊陸地的名字
    const gk = 'n:' + lg.id, gain2 = 6;
    ok('v0.8.28: the 建木 lit on the same step is asked next, one at a time (v0.8.29: the land gives no courage; the gate +6 — v0.8.30: a flat 6, whatever the difficulty)', !!g.naming && g.naming.kind === 'land' && g.naming.key === gk && !hidden('namebox') && Math.abs(U.r4(p.cour - c0) - gain2) < 1e-3 && opts().every(n => NP.land.indexOf(n) >= 0), [g.naming && g.naming.kind, U.r4(p.cour - c0), gain2]);
    key('Enter');
    ok('v0.8.28: Enter takes the first name; the tree goes by it in the teleport list', !g.naming && hidden('namebox') && !g.paused && p.gates[gk].nm === NP.land[0] && g.gateLabel(p.gates[gk]).indexOf(NP.land[0] + '的建木（' + o2[2] + '上）') === 0, [p.gates[gk].nm, g.gateLabel(p.gates[gk])]);
    const m2 = G.masses(sd).list.filter(o => o.area > G.MASS_MIN && !o.home && !o.zone && o.id !== m1.id).sort((u, v) => v.area - u.area)[0], st2 = standOn(m2.cx, m2.cy, m2);
    const first2 = NP.mass.find(n => !g.namesUsed().has(n)); put2(st2[0], st2[1]); g.updateStats(0.05); const asked2 = !!g.naming && g.naming.kind === 'mass'; key('Escape'); while (g.naming) g.nameOk(0);
    ok('v0.8.28: Esc takes the first name offered — the first not taken yet; a name once taken is not offered again', asked2 && p.massNames[m2.id] === first2 && !g.namesUsed().has(undefined) && g.namesUsed().has(o2[2]), [asked2, p.massNames[m2.id], first2]);
    g.save(); const sv2 = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
    ok('v0.8.28: the lands you have set foot on and their names are saved (v0.8.27 left them out)', sv2.player.masses && sv2.player.masses[m1.id] === 1 && sv2.player.massNames[m1.id] === o2[2] && (sv2.player.massOrder || []).indexOf(m2.id) >= 0 && sv2.player.gates[gk].nm === NP.land[0], [sv2.player.massNames, sv2.player.massOrder]);
    { const sv3 = JSON.parse(JSON.stringify(sv2)); delete sv3.player.massNames[m2.id]; g.load(sv3); const re = !!g.naming && g.naming.kind === 'mass' && g.naming.id === m2.id && !hidden('namebox'); while (g.naming) g.nameOk(0);
      ok('v0.8.28: closed the game before picking a name — reading the save back asks again', re && !!p.massNames[m2.id] && p.massNames[m1.id] === o2[2], [re, p.massNames[m2.id]]); }
    put2(st1[0], st1[1]); p.fx = Math.sign(lg.x - st1[0]); p.fy = Math.sign(lg.y - st1[1]);
    if (U.cheb(st1[0], st1[1], lg.x, lg.y) === 1) { g.pressGather(); const tl = document.getElementById('tele-list').textContent;
      ok('v0.8.27: E before the tree opens the teleport list, places by their names (原點的建木)', !hidden('tele') && /原點的建木/.test(tl), tl.slice(0, 80)); g.closeTele(); }
    g.addItem('符紙', 1); g.teleTo('n:' + home.id);
    ok('v0.8.27: write 原點 and you are by the origin\'s 建木', Math.hypot(p.x - home.x, p.y - home.y) <= 6, [p.x, p.y, home.x, home.y]);
    const sg = net.find(o => o.type === 'sea' && !inBand(o)); put2(sg.x + 2, sg.y); g.netGates(); const seaAsk = !!g.naming && g.naming.kind === 'sea' && opts().every(n => NP.sea.indexOf(n) >= 0), sgk = 'n:' + sg.id; key('Digit2'); const snm = p.gates[sgk] && p.gates[sgk].nm;
    g.openTele('n:' + home.id); const tl2 = document.getElementById('tele-list').textContent; g.closeTele();
    ok('v0.8.27: sail within three tiles of a 海津 and it lights; in the list it is a place on the water, a ship to be chosen (v0.8.28: named from the sea pool, 要撐船)', !!p.gates[sgk] && seaAsk && !!snm && NP.sea.indexOf(snm) >= 0 && tl2.indexOf(snm + '（海上') >= 0 && /要撐船/.test(tl2), [seaAsk, snm, tl2.slice(0, 160)]);
    // v0.8.28 使用者定：傳到海上先問撐不撐船；船艙裡沒有船，直接橫幅說傳不了
    { put2(st1[0], st1[1]); const hold0 = p.hold; p.hold = []; p.holdSel = -1; g.addItem('符紙', 2); const f0 = g.count('符紙'), at0 = [p.x, p.y]; p.sta = p.staMax; p.food = 100;
      g.teleTo(sgk); const tst = document.getElementById('toasts').textContent;
      ok('v0.8.28: no ship in the hold — a banner says you cannot be sent to sea; nothing is spent, you stay', /沒帶船，傳不到海上/.test(tst) && !g.talking && g.count('符紙') === f0 && p.x === at0[0] && p.y === at0[1], [tst.slice(-60), !!g.talking, g.count('符紙') - f0]);
      g.addItem('孤帆', 1); g.teleTo(sgk); const row = document.getElementById('talk-row').textContent, asked = !!g.talking && /撐不撐船/.test(document.getElementById('talk-title').textContent);
      g.talkPick('last'); const stay = p.x === at0[0] && p.y === at0[1] && g.count('符紙') === f0 && p.hold.length === 1;
      g.teleTo(sgk); g.talkPick(0);
      ok('v0.8.28: with a ship it asks 撐不撐船 — 不撐 sends nothing; 撐孤帆 lands you on it at the 海津', asked && /撐孤帆/.test(row) && /不撐，不傳/.test(row) && stay && p.sailing && !!p.ship && Math.hypot(p.x - sg.x, p.y - sg.y) <= 8 && p.hold.length === 0 && g.count('符紙') === f0 - 1, [asked, row, stay, p.sailing, p.x - sg.x, p.y - sg.y]);
      put2(st1[0], st1[1]); p.hold = hold0; }
    const zr = G.zones(sd).map(z => { const T = G.zoneTerr(z); return net.filter(o => { const d = Math.hypot(o.x - z.x, o.y - z.y); return d >= T && d <= T + G.GATE_RING; }).length; });
    ok('v0.8.27: every lair has one or two gates in the fifteen-tile ring just outside it', zr.every(k => k >= 1 && k <= 2), zr);
    // v0.8.29 使用者定：地界外那一圈第一個點亮的傳送點就叫那處地界的名字，第二個才挑；點亮傳送點膽氣 +6，廿二重以後也給
    { const z = G.zones(sd)[0], T = G.zoneTerr(z), rg1 = net.find(o => { const d = Math.hypot(o.x - z.x, o.y - z.y); return d >= T && d <= T + G.GATE_RING; });
      for (const k of Object.keys(p.gates)) if (p.gates[k].ring === z.id) delete p.gates[k];
      document.getElementById('toasts').innerHTML = ''; g.lightGate(rg1, true); const t1 = p.gates['n:' + rg1.id];
      ok('v0.8.29: the first gate lit in the ring outside a lair takes the lair\'s name — no picking', !!t1 && t1.nm === z.name && !g.naming && g.gateLabel(t1).indexOf(z.name) === 0 && g.gateLabel(t1).indexOf('（地界外') >= 0 && toasts().indexOf(z.name) >= 0, [t1 && t1.nm, z.name, !!g.naming, t1 && g.gateLabel(t1)]);
      const ang = Math.atan2(rg1.y - z.y, rg1.x - z.x) + Math.PI, fake = { id: 'test2', x: Math.round(z.x + Math.cos(ang) * (T + 7)), y: Math.round(z.y + Math.sin(ang) * (T + 7)), type: rg1.type, mass: null };
      g.lightGate(fake, true); const asked = !!g.naming && g.naming.key === 'n:test2' && document.getElementById('name-text').textContent.indexOf(z.name + '外') >= 0; while (g.naming) g.nameOk(0);
      ok('v0.8.29: a second gate in that ring is yours to name', asked && !!p.gates['n:test2'].nm && p.gates['n:test2'].nm !== z.name, [asked, p.gates['n:test2'] && p.gates['n:test2'].nm]);
      const c1 = p.cour; while (g.level() < 22) p.cour = U.r4(p.cour * 1.5 + 100); const c22 = p.cour, isle = g.addCourage(10, 'isle');
      g.lightGate(Object.assign({}, fake, { id: 'test3', x: fake.x + 3 }), true); while (g.naming) g.nameOk(0);
      ok('v0.8.29: from the twenty-second level on, a new gate still gives courage (+6), while other non-kill sources give none', isle === 0 && Math.abs(U.r4(p.cour - c22) - 6) < 1e-3, [isle, U.r4(p.cour - c22), g.level()]);
      delete p.gates['n:test2']; delete p.gates['n:test3']; p.cour = c1; g.courSig = ''; }
    put2(keep.x, keep.y); p.fx = keep.fx; p.fy = keep.fy; }
  // ============ v0.8.31 使用者定：對空神兵改名青冥落羽；三件神兵各有招牌特效 ============
  { const tools0 = p.tools, tool0 = p.tool, cour0 = p.cour, ents0 = g.ents.list; p.cour = g.levelAt(31); g.ents.list = [];
    const D = (dx, dy, t) => { const e = g.ents.add(t, p.x + dx, p.y + dy); if (e) e.hp = 99999; return e; };
    p.tools = [{ n: '九閽鳴雷', c: 1, dur: 199 }]; p.tool = 0; p.atkT = 0; g.fx = []; const a1 = D(2, 0, '狼'), a2 = D(-1, 2, '豹');
    g.hammerStrike([a1, a2].filter(Boolean)); const th = g.fx.find(f => f.type === 'thunder');
    ok('v0.8.31: 九閽鳴雷 leaves its mark — a big 雷, thunder rings spreading three tiles out, a bolt to every beast it hit', !!th && th.r === 3 && th.tg.length === [a1, a2].filter(Boolean).length && th.dur >= 1, th && { r: th.r, tg: th.tg.length });
    const keepT = []; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { keepT.push([p.x + dx, p.y + dy, w.get(p.x + dx, p.y + dy)]); w.set(p.x + dx, p.y + dy, dx >= 1 ? '水' : '草'); }
    p.tools = [{ n: '燭龍焚溟', c: 1, dur: 199 }]; p.tool = 0; p.atkT = 0; g.fx = []; g.ents.list = []; const b1 = D(2, 1, '蜃');
    g.fireStrike([b1].filter(Boolean)); const sc = g.fx.find(f => f.type === 'scorch');
    ok('v0.8.31: 燭龍焚溟 leaves molten scars running out three tiles; where they enter the water, they steam', !!sc && sc.marks.length === 8 && sc.marks.some(m => m.wet.some(Boolean)) && sc.marks.some(m => m.wet.slice(1).some(x => !x)) && sc.marks.every(m => Math.hypot(...m.pts[m.pts.length - 1]) <= 3.4), sc && sc.marks.map(m => m.wet.map(Number).join('')).join(' '));
    p.tools = [{ n: '青冥落羽', c: 1, dur: 199 }]; p.tool = 0; p.atkT = 0; g.fx = []; g.ents.list = []; const c1 = D(4, 0, '鷹');
    g.bowShot(c1); const fe = g.fx.find(f => f.type === 'feather'), ar = g.fx.find(f => f.type === 'shot' && f.arrow);
    ok('v0.8.31: 青冥落羽 (renamed from 彤弓素矰) — a 青 arrow; once it lands, a ring of 青 light and feathers (羽) drifting down', g.heldTool() === '弋' && !!G.ITEMS['青冥落羽'] && !G.ITEMS['彤弓素矰'] && !!ar && !!fe && fe.n === 5 && fe.t < 0 && /青冥落羽射中/.test(g.msgText), [!!ar, fe && fe.n, fe && fe.t, g.msgText.slice(0, 30)]);
    // v0.8.32 使用者定：青冥落羽的字改「弋」（射出去的仍是矰），射出時在朝牠那一格寫「弋」；羽由左往右散開；燭龍焚溟落在水上的熔痕淬黑、帶墨邊的白汽、水紋
    const yi = g.fx.find(f => f.type === 'write' && f.ch === '弋');
    ok('v0.8.32: 青冥落羽 is held as 弋 (the shaft it looses is still a 矰), and each shot writes 弋 on the tile toward the target', G.ITEMS['青冥落羽'].tool === '弋' && G.TOOL_NAMES['弋'] === '青冥落羽' && !G.TOOL_NAMES['矰'] && !!yi && yi.x === p.x + 1 && yi.y === p.y && !!ar, yi && [yi.x - p.x, yi.y - p.y]);
    { const R = g.renderer, real = R.ctx, rec = (fx) => { const log = { st: [], el: 0 }; R.ctx = new Proxy(real, { get(t, k) { if (k === 'ellipse') log.el++; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; }, set(t, k, v) { if (k === 'strokeStyle') log.st.push(String(v)); t[k] = v; return true; } });
        try { R.drawScorch(fx, 100, 100, 0.3, 40, 0); } finally { R.ctx = real; } return log; };
      const pts = [[0, 0], [0.8, 0], [1.6, 0.1], [2.4, 0], [3, 0.2]];
      const wetL = rec({ marks: [{ pts, wet: [false, true, true, true, true] }] }), dryL = rec({ marks: [{ pts, wet: [false, false, false, false, false] }] });
      ok('v0.8.32: 燭龍焚溟 on water — the scar quenches black fast, ink-edged steam rises and ripples spread; on land none of that yet', wetL.st.some(c => c.startsWith('rgba(28,30,36,')) && wetL.st.some(c => c.startsWith('rgba(62,70,82,')) && wetL.el > 0 && !dryL.st.some(c => c.startsWith('rgba(28,30,36,') || c.startsWith('rgba(62,70,82,')) && dryL.el === 0, { wet: wetL.el, dry: dryL.el }); }
    { const R = g.renderer, xs = []; const real = R.drawGlyph; R.drawGlyph = function (ch, col, x) { if (ch === '羽') xs.push(x); return real.apply(this, arguments); };
      try { R.drawFeather({ x: 0, y: 0, n: 5, sd: 3.7 }, 400, 300, 0.8, 40, 0, 0); } finally { R.drawGlyph = real; }
      const u = [...new Set(xs.map(v => Math.round(v)))].sort((a, b) => a - b), gap = Math.min(...u.slice(1).map((v, i) => v - u[i]));
      ok('v0.8.32: the falling feathers fan out left to right instead of piling on one tile', u.length === 5 && u[4] - u[0] > 40 * 2 && gap > 40 * 0.3, u); }
    for (const [x, y, t] of keepT) w.set(x, y, t);
    g.fx = []; g.ents.list = ents0; p.tools = tools0; p.tool = tool0; p.cour = cour0; g.courSig = ''; }
  { g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))), t0 = p.tools;
    sv.player.tools = (sv.player.tools || []).concat([{ n: '彤弓素矰', c: 1, dur: 150 }]); sv.player.bag = (sv.player.bag || []).concat([{ n: '彤弓素矰', c: 1, dur: 80 }]); g.load(sv);
    const tl = p.tools.find(s2 => s2.n === '青冥落羽'), bg = p.bag.find(s2 => s2.n === '青冥落羽');
    ok('v0.8.31: an old save\'s 彤弓素矰 — in the tool bar or the bag — reads back as 青冥落羽, wear kept', !!tl && tl.dur === 150 && !!bg && bg.dur === 80 && !p.tools.concat(p.bag).some(s2 => s2.n === '彤弓素矰'), [!!tl, tl && tl.dur, !!bg]);
    p.tools = p.tools.filter(s2 => s2.n !== '青冥落羽'); p.bag = p.bag.filter(s2 => s2.n !== '青冥落羽'); }
  // ============ v0.8.34 使用者定：玄甲跟著斃大魔王的影子分次給，每層震窒心溺灼各減 5%；拿了玄甲就沒有「服了？服了！」；第四卷叫立極 ============
  { g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))), sc0 = p.scrolls, xj0 = p.xuanjia, jf0 = p.jingFor;
    sv.player.scrolls = [{ id: '封豨', slot: 0, day: 3, k: 0.6 }, { id: '大風', slot: 1, day: 9, k: 0.9, lost: 12 }]; delete sv.player.xuanjia; g.load(sv);
    ok('v0.8.34: an old save gets its 玄甲 back from the scrolls it took — one layer a boss, a swapped-away scroll counts too', g.xuanLayers() === 2 && p.xuanjia['封豨'] === 3 && p.xuanjia['大風'] === 9 && Math.abs(g.kindMult('灼') - 0.9) < 1e-9, [g.xuanLayers(), JSON.stringify(p.xuanjia)]);
    const th = g.teaseHtml();
    ok('v0.8.34: the achievements page lists the 玄甲 as a condition already broken (✕ 披了 2 層); the fourth scroll is called 立極', /class="no"><b>✕<\/b>玄甲，一層也不披<i>披了 2 層/.test(th) && /共工那一卷（立極）/.test(th), th.slice(0, 120));
    g.save(); const sv2 = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
    ok('v0.8.34: the layers are saved with the game', !!sv2.player.xuanjia && Object.keys(sv2.player.xuanjia).length === 2, sv2.player.xuanjia);
    p.scrolls = sc0; p.xuanjia = xj0; p.jingFor = jf0; g.save(); }
  // ============ v0.8.30 使用者定：面板一打開遊戲就停（製作、地圖、見聞錄……），關上才接著走 ============
  { const res = []; for (const [open, close] of [[() => g.toggleCraft(), () => g.toggleCraft()], [() => g.toggleMap(), () => g.toggleMap()], [() => g.toggleJournal(), () => g.toggleJournal()]]) {
      open(); const t0 = w.time, up = g.panelOpen(); await sleep(250); const still = w.time === t0; close(); await sleep(120); res.push(up && still && w.time > t0 && !g.panelOpen()); }
    ok('v0.8.30: with the craft panel, the big map or the journal open the game stands still; closed, it goes on', res.every(Boolean), res);
    // v0.9.4 使用者定：開著任何介面時連畫面也停住（雨絲、水光、火苗、字的晃動），HUD 上一閃一閃的也停
    const an = []; for (const [open, close] of [[() => g.toggleCraft(), () => g.toggleCraft()], [() => g.toggleMap(), () => g.toggleMap()], [() => { const t = { x: p.x + 1, y: p.y }; w.set(t.x, t.y, '灶'); g.openStove(t); }, () => { document.getElementById('stove').classList.add('hidden'); w.set(p.x + 1, p.y, w.base(p.x + 1, p.y)); }], [() => g.togglePause(), () => g.togglePause()]]) {
      open(); await sleep(120); const a0 = g.animT, cls = document.body.classList.contains('halted'); await sleep(250); const still = g.animT === a0; close(); await sleep(150); an.push(cls && still && g.animT > a0 && !document.body.classList.contains('halted')); }
    ok('v0.9.4: with any panel open (craft, big map, stove) or paused, the drawing clock stands still too — and the HUD flashes pause; closed, it all moves again', an.every(Boolean), an); }
  // ============ v0.8.27：神兵一樣一把——世上還有一把（身上、囊裡、櫃裡、荷包裡）就不能再鑄 ============
  { const r = G.RECIPES.find(x => x.out === '九閽鳴雷'), bag0 = p.bag, cour0 = p.cour; p.cour = 1e6; p.bag = [{ n: '九閽鳴雷', c: 1, dur: 199 }]; g.msgText = '';
    g.craft(r.id); const m1 = g.msgText; g.buildCraft(); const row = [...document.querySelectorAll('#craft-list .recipe')].find(e => /九閽鳴雷/.test(e.textContent));
    ok('v0.8.27: one of each god weapon — with 九閽鳴雷 in the bag, casting another is refused, and its row says so', /天下只此一把/.test(m1) && /囊裡/.test(m1) && !!row && /已有一把/.test(row.textContent), [m1, row && row.textContent.slice(0, 40)]);
    p.bag = []; const ck = U.key(p.x + 3, p.y + 3); w.chests.set(ck, [{ n: '櫃', c: 1, store: [{ n: '九閽鳴雷', c: 1, dur: 50 }] }]); const inChest = g.godWhere('九閽鳴雷'); w.chests.delete(ck);
    ok('v0.8.27: …even one shut in a chest inside a chest counts; with none left anywhere, you may cast again', inChest === '櫃裡' && g.godWhere('九閽鳴雷') === '', [inChest, g.godWhere('九閽鳴雷')]);
    p.bag = bag0; p.cour = cour0; g.courSig = ''; g.barSig = ''; }

  // ============ v0.9：共工本體與不周山之戰（設計稿〈七〉〈十四〉，v0.8.34 使用者確認） ============
  { const E = g.ents, GG = E.constructor.GONG, keep = { x: p.x, y: p.y, fx: p.fx, fy: p.fy }, cour0 = p.cour, tk = p.tools, tl = p.tool, bs0 = p.bosses, tro0 = p.trophies, feats0 = (p.feats || []).slice();
    const gold0 = p.gold, ho0 = p.hardOnly, st0 = [p.azure, p.bai, p.zhu], xj0 = p.xuanjia, diff0 = g.diff, ents0 = E.list.slice(), cdx0 = Object.assign({}, p.codex || {}), lost0 = p.gongLost, jf0 = p.jingFor, sc0 = p.scrolls;
    const put = (x, y) => { p.sailing = false; p.ship = null; p.swimming = false; p.x = p.rx = x; p.y = p.ry = y; E.px = x; E.py = y; p.moveT = 0; };
    const clear = (cx, cy, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) w.set(cx + i, cy + j, '土'); };
    const three = { '修蛇': { diff: 'normal', solo: true, day: 1, jing: false }, '封豨': { diff: 'normal', solo: true, day: 2, jing: false }, '大風': { diff: 'normal', solo: true, day: 3, jing: false } };
    const z = g.bossZone('共工'); p.cour = 1e6; g.courSig = ''; p.fight = null; p.trial = null; p.jingFor = null; p.scrolls = []; p.xuanjia = {};
    // —— 沒集齊三魂環：不周山的風把人推回去
    p.bosses = { '修蛇': three['修蛇'], '封豨': three['封豨'] }; p.inBoss = {}; put(z.x + 40, z.y); clear(z.x + 40, z.y, 2); g.bossAsk = null; g.updateStats(0.05);
    ok('v0.9: with only two soul rings, the wind of 不周山 pushes you back outside its ground — no fight, no question', !p.fight && hidden('bossask') && Math.hypot(p.x - z.x, p.y - z.y) > 150, [Math.round(Math.hypot(p.x - z.x, p.y - z.y)), !!p.fight]);
    // —— 三魂環集齊：問一聲，沒拿立極卷要按兩次
    p.bosses = Object.assign({}, three); p.inBoss = {}; put(z.x + 40, z.y); clear(z.x + 40, z.y, 2); g.updateStats(0.05);
    const askT = document.getElementById('bossask-text').textContent, asked = !hidden('bossask');
    g.bossYes(); const armedOnly = !p.fight; g.bossYes(); const e = g.bossEnt();
    ok('v0.9: with all three rings 共工 asks first (modes, weapons, 朱髮); without the 立極 scroll it takes two presses', asked && /海/.test(askT) && /陸/.test(askT) && /空/.test(askT) && /朱髮/.test(askT) && armedOnly && !!p.fight && p.fight.id === '共工' && !p.fight.jing && !p.fight.penal, askT.slice(0, 80));
    ok('v0.9: 共工 is 7200 by difficulty × gongK (no-scroll), and every time limit is 1.25× the big bosses\'', !!e && e.max === U.r4(g.bigHp(7200) * g.gongK(false)) && g.bossT('共工').cap === Math.round(g.diff.bossT.cap * 1.25) && g.bossT('共工').away === Math.round(g.diff.bossT.away * 1.25), [e && e.max, g.bossT('共工')]);
    const freeze = () => { e.moveT = 99; e.modeT = 99; e.digCD = 99; e.buttCD = 99; e.meteorCD = 99; e.pressCD = 99; e.starCD = 99; e.pullT = 99; e.dig = null; e.meteor = null; e.press = null; };
    const setMode = (m, shift, next) => { e.mode = m; e.shiftT = shift || 0; e.next = next || null; e.under = m === 'sea' && !shift; freeze(); };
    // —— 兵器的成數
    setMode('land'); const kL = [g.gongTake(e, '鎚'), g.gongTake(e, '焚'), g.gongTake(e, '弋'), g.gongTake(e, '劍')];
    setMode('land', 5, 'sea'); const kS = [g.gongTake(e, '焚'), g.gongTake(e, '鎚'), g.gongTake(e, '劍')];
    ok('v0.9: weapon matrix — right god weapon 100%, wrong 30%, plain 1/3; in 本相 the weapon for the coming mode 150%, others 30%, plain 10%', kL[0] === 1 && kL[1] === 0.3 && kL[2] === 0.3 && Math.abs(kL[3] - 1 / 3) < 1e-9 && kS[0] === 1.5 && kS[1] === 0.3 && kS[2] === 0.1, [kL, kS]);
    ok('v0.9: the guardian follows his mode — 海 青龍, 陸 白虎, 空 朱雀', (setMode('sea'), g.guardKey('共工')) === 'azure' && (setMode('land'), g.guardKey('共工')) === 'bai' && (setMode('sky'), g.guardKey('共工')) === 'zhu');
    // 近身：凡兵三分之一
    setMode('land'); clear(p.x, p.y, 4); e.x = e.rx = p.x + 1; e.y = e.ry = p.y; p.fx = 1; p.fy = 0; p.tools = [{ n: '鎢鋼劍', c: 1, dur: 112 }]; p.tool = 0; p.atkT = 0; p.sta = p.staMax; p.lockT = 0; p.guardT = 0;
    const base = U.r4(g.heldDmg() * g.dmgMult()), h0 = e.hp; g.pressGather(); const dIron = U.r4(h0 - e.hp);
    ok('v0.9: a plain sword on 共工 takes a third', Math.abs(dIron - U.r4(base / 3)) < 0.01, [dIron, base]);
    // 九閽鳴雷：陸全傷、七息拖不動
    p.tools = [{ n: '九閽鳴雷', c: 1, dur: 199 }]; p.tool = 0; p.atkT = 0; const full = U.r4(g.godDmg('九閽鳴雷') * g.dmgMult()), h1 = e.hp; g.pressGather(); const dHam = U.r4(h1 - e.hp);
    ok('v0.9: 九閽鳴雷 on 共工 in 陸 hits in full (v0.9.36: god weapons on 共工 take two-thirds) and stops his pull for 7 s', Math.abs(dHam - full * 2 / 3) < 0.01 && e.noPullAt > w.time + 6.9, [dHam, full]);
    e.x = e.rx = p.x + 5; const px0 = p.x; g.gongPull(e); const held = p.x === px0; e.noPullAt = 0; g.gongPull(e); const pulled = p.x === px0 + 1;
    ok('v0.9: 陸 — within nine he drags you a tile toward him; not while 九閽鳴雷 holds him', held && pulled, [held, pulled, p.x - px0]);
    put(px0, p.y); e.x = e.rx = p.x + 2;
    // 燭龍焚溟：海裡潛著也全傷，近身打不到
    setMode('sea'); e.x = e.rx = p.x + 2; p.tools = [{ n: '燭龍焚溟', c: 1, dur: 199 }]; p.tool = 0; p.atkT = 0; const fullF = U.r4(g.godDmg('燭龍焚溟') * g.dmgMult()), h2 = e.hp; g.pressGather(); const dFire = U.r4(h2 - e.hp);
    ok('v0.9: 海 — underground he cannot be touched by hand, but 燭龍焚溟 burns him in full (×⅔, v0.9.36)', !E.at(e.x, e.y) && Math.abs(dFire - fullF * 2 / 3) < 0.01, [dFire, fullF]);
    // 青冥落羽：空全傷
    setMode('sky'); e.x = e.rx = p.x + 4; e.y = e.ry = p.y; p.tools = [{ n: '青冥落羽', c: 1, dur: 199 }]; p.tool = 0; p.atkT = 0; const fullB = U.r4(g.godDmg('青冥落羽') * g.dmgMult()), h3 = e.hp, tgt = g.skyTarget(); g.pressGather(); const dBow = U.r4(h3 - e.hp);
    ok('v0.9: 空 — he floats out of reach, and 青冥落羽 shoots him in full (×⅔, v0.9.36)', !E.at(e.x, e.y) && tgt === e && Math.abs(dBow - fullB * 2 / 3) < 0.01, [dBow, fullB]);
    // —— 換模式：本相八息、方框「？」、後四息提示、百分之一不換
    // v0.9.13：定住這一擲（不定的話百分之一他猶豫不換，這一項就落空；猶豫那一條下面另測）
    setMode('land'); e.modeT = 0; { const mr = Math.random; Math.random = () => 0.5; try { E.gongTimers(e, g, p, 0.01); } finally { Math.random = mr; } } const nx = e.next; g.bossSig = null; g.bossBar(); const box1 = document.getElementById('bossbar-mode').textContent;
    g.msgText = ''; E.gongTimers(e, g, p, 4.2); const hint = g.msgText; E.gongTimers(e, g, p, 4); g.bossSig = null; g.bossBar(); const box2 = document.getElementById('bossbar-mode').textContent;
    ok('v0.9: every 40–60 s he shows his true form for 8 s (box ？), the last 4 s hint 氵土風, then he becomes another mode', box1 === '？' && nx !== 'land' && /氵|土|風/.test(hint) && e.mode === nx && !(e.shiftT > 0) && box2 === ({ sea: '海', land: '陸', sky: '空' })[nx], [box1, nx, hint, box2]);
    { const mr = Math.random; Math.random = () => 0.001; try { e.modeT = 0; e.shiftT = 0; const m0 = e.mode; E.gongTimers(e, g, p, 0.01); g.msgText = ''; E.gongTimers(e, g, p, 8.1); ok('v0.9: one time in a hundred he stays as he was — "共工猶豫了一下，還是這副樣子。"', e.mode === m0 && /共工猶豫了一下，還是這副樣子/.test(g.msgText), g.msgText); } finally { Math.random = mr; } }
    // —— 海：鑽出來溺、淖
    setMode('sea'); p.hp = p.hpMax; p.lockT = 0; p.guardT = 0; e.x = e.rx = p.x + 3; g.mud = new Map(); g.gongDig(e, { x: p.x, y: p.y }); const drown = p.lastHit && p.lastHit.kind === '溺' && p.hp < p.hpMax;
    ok('v0.9: 入地如入水 — he comes up under your feet: 溺, and that tile and the eight round it turn to 淖', drown && g.mudAt(p.x, p.y) === '淖' && g.mudAt(p.x + 1, p.y + 1) === '淖', [p.lastHit, g.mudAt(p.x, p.y)]);
    const m1 = g.dmgMult(); g.mud = new Map(); const m0 = g.dmgMult(); g.mudSet(p.x, p.y); g.mudSet(p.x + 1, p.y); w.set(p.x + 1, p.y, '土'); g.mudSet(p.x + 1, p.y);
    const stepped = g.tryStep(1, 0), slow = p.stepDur; put(p.x - 1, p.y); g.mud.delete(U.key(p.x + 1, p.y)); g.mud.delete(U.key(p.x, p.y)); g.tryStep(1, 0); const fast = p.stepDur; put(p.x - 1, p.y); g.mudSet(p.x, p.y);
    ok('v0.9: on 淖 (liquefied ground) you walk 65% slower and your weapons hit for 75%', stepped && Math.abs(slow * 0.35 - fast) < 1e-6 && Math.abs(m1 / m0 - 0.75) < 1e-6, [slow, fast, m1 / m0]);
    p.hp = p.hpMax; p.mudT = 0; const hA = p.hp; g.gongTick(1); const l1 = U.r4(hA - p.hp); g.gongTick(1); g.gongTick(1); const hB = p.hp; g.gongTick(1); const l4 = U.r4(hB - p.hp);
    ok('v0.9: standing on 淖 bleeds more the longer you stay (−1, then −2 after three seconds)', l1 > 0 && Math.abs(l4 / l1 - 2) < 0.01, [l1, l4]);
    g.gongTick(9); const ni = g.mudAt(p.x, p.y); g.gongTick(7); ok('v0.9: twelve seconds on, 淖 sets into 泥, then the tile is itself again', ni === '泥' && !g.mudAt(p.x, p.y), ni);
    // —— 陸：隕石震、焦灼
    setMode('land'); e.x = e.rx = p.x + 6; p.hp = p.hpMax; g.burns = []; g.gongMeteor(e, [[p.x, p.y], [p.x + 1, p.y]]); const quake = p.lastHit && p.lastHit.kind === '震';
    p.hp = p.hpMax; g.gongTick(1); const burnt = p.lastHit && p.lastHit.kind === '灼' && p.hp < p.hpMax;
    ok('v0.9: 隕石 — the stone falling on you is 震, and the ground it hits is 焦 for 20 s, burning whoever stands on it', quake && burnt && g.burns.length === 2 && g.burns[0].t > 18, [quake, burnt, g.burns.length]);
    g.burns = []; g.mud = new Map();
    // —— 空：力壓千鈞（窒）、星移斗轉（心＋亂）
    setMode('sky'); p.chokeT = 0; g.gongPress(e, { x: p.x + 1, y: p.y }); const ch1 = p.chokeT; p.chokeT = 0; g.gongPress(e, { x: p.x + 5, y: p.y }); const ch2 = p.chokeT;
    const san0 = p.san = p.sanMax || 100; p.confuseT = 0; g.gongStars(e); const dz = p.confuseT, sanL = p.san < san0;
    ok('v0.9: 空 — 力壓千鈞 chokes you 4 s inside its ring (not outside), 星移斗轉 strikes the heart and spins you 3 s', ch1 === 4 && ch2 === 0 && dz === 3 && sanL, [ch1, ch2, dz, sanL]);
    p.chokeT = 0; p.chokePer = 0; p.chokeBy = null; p.confuseT = 0; p.san = san0;
    // —— 空：畫面斜三度，點的格子照轉回來的座標算
    for (let i = 0; i < 40; i++) g.tiltTick(0.2); const cvT = document.getElementById('world').style.transform, deg = g.tiltDeg;
    const R = g.renderer, L = { x: R.w * 0.3, y: R.h * 0.7 }, a = deg * Math.PI / 180, S = { x: R.w / 2 + g.tiltK * ((L.x - R.w / 2) * Math.cos(a) - (L.y - R.h / 2) * Math.sin(a)), y: R.h / 2 + g.tiltK * ((L.x - R.w / 2) * Math.sin(a) + (L.y - R.h / 2) * Math.cos(a)) }, back = g.unTilt(S.x, S.y);
    setMode('land'); for (let i = 0; i < 40; i++) g.tiltTick(0.2); const cvT2 = document.getElementById('world').style.transform;
    ok('v0.9: in 空 the whole view leans 3° to the north-west; a click is mapped back to the tile under it; out of 空 it rights itself', deg === -3 && /rotate\(-3/.test(cvT) && Math.abs(back.x - L.x) < 0.01 && Math.abs(back.y - L.y) < 0.01 && !g.tiltDeg && cvT2 === '', [deg, cvT, back, cvT2]);
    // —— 存檔帶著模式
    setMode('sky'); g.save(); const svF = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))).player.fight;
    ok('v0.9: a save mid-fight keeps 共工\'s mode with his life and place', !!svF && svF.id === '共工' && svF.mode === 'sky' && Math.abs(svF.hp - e.hp) < 0.001 && svF.x === e.x, svF);
    { const mt0 = e.modeT; e.modeT = 17.5; g.save(); const sv2 = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))).player.fight, back = E.gongFresh(sv2.mode);
      const ghost = g.spawnBoss(Object.assign({}, sv2, { x: undefined, y: undefined })), mt = ghost && ghost.modeT; E.list = E.list.filter(o => o !== ghost); e.modeT = mt0;
      ok('v0.9.14: the save keeps how long until he changes (17.5 s here) and a reload picks it up — reloading no longer re-rolls 40–60 s', sv2.modeT === 17.5 && mt === 17.5 && back.modeT >= 40, [sv2.modeT, mt, back.modeT]); }
    // —— 認輸：第四顆珠退回小灰點
    g.surrender(); ok('v0.9: beaten by 共工 without his scroll (surrender), the fourth bead falls back to the little grey dot', !p.fight && p.gongLost === 'none' && g.lastBead() === '', [p.gongLost, g.lastBead()]);
    // —— 斃了：朱髮、四百膽氣、立四極；全程宗師、一顆十字星都不拿、三隻都無經、沒披玄甲、沒拿立極卷才是「服了？服了！」
    p.azure = true; p.bai = false; p.zhu = false; p.gold = false; p.hardOnly = true; p.gongLost = undefined; put(z.x + 20, z.y); clear(z.x + 20, z.y, 3);
    g.startFight('共工', 'none'); const e2 = g.bossEnt(); e2.hp = 1; const c0 = p.cour, nf = (p.feats || []).length; g.kill(e2); g.gongTick(0.1);
    ok('v0.9: slain, 共工 gives 朱髮 (not in the bag), courage and the feat 立四極; the fourth bead is a black cross; the ground he churned settles', !!(p.bosses || {})['共工'] && p.trophies['共工'].n === '朱髮' && p.cour > c0 && p.feats.length === nf + 1 && /立四極/.test(p.feats[nf].text) && /無經/.test(p.feats[nf].text) && g.lastBead() === 'miss' && !p.fight && !g.mud.size && !p.gold, [p.trophies['共工'], p.feats[nf] && p.feats[nf].text, g.lastBead()]);
    delete p.bosses['共工']; p.feats.length = nf; p.azure = false; g.startFight('共工', 'none'); const e3 = g.bossEnt(); e3.hp = 1; g.kill(e3);
    ok('v0.9: hard all the way, no cross-star, all three slain without scrolls, no 玄甲, no 立極 — 服了？服了！ and the golden 人', p.gold === true && p.feats.some(f2 => f2.id === '服了'), p.feats.map(f2 => f2.text));
    p.bosses = bs0; p.trophies = tro0; p.feats = feats0; p.gold = gold0; p.hardOnly = ho0; [p.azure, p.bai, p.zhu] = st0; p.xuanjia = xj0; g.diff = diff0; p.codex = cdx0; p.gongLost = lost0; p.jingFor = jf0; p.scrolls = sc0;
    p.fight = null; p.inBoss = {}; E.list = ents0; g.mud = new Map(); g.burns = []; p.mudT = 0; p.chokeT = 0; p.confuseT = 0; g.tiltDeg = 0; document.getElementById('world').style.transform = '';
    put(keep.x, keep.y); p.fx = keep.fx; p.fy = keep.fy; p.tools = tk; p.tool = tl; p.cour = cour0; p.hp = p.hpMax; g.courSig = ''; g.bossSig = null; g.save(); }

  // ============ v0.9.1 使用者定：共工本來就是朱紅，命剩三成起整個人變黑紫 ============
  { const E = g.ents, R = g.renderer, e = E.add('共工', p.x + 3, p.y, Object.assign(E.gongFresh('land'), { moveT: 99, modeT: 99, meteorCD: 99, buttCD: 99, pullT: 99 }));
    const cols = (k) => { e.hp = (e.max || G.DB['共工'].hp) * k; const got = [], real = R.drawGlyph; R.drawGlyph = function (ch, col) { if (ch === '工') got.push(col); return real.apply(this, arguments); }; try { R.draw(g, 0.016, performance.now() / 1000); } finally { R.drawGlyph = real; } return got; };
    const hi = cols(1), lo = cols(0.25); E.remove(e); g.mud = new Map(); g.burns = [];
    ok('v0.9.1: 共工 is vermilion; from three-tenths of his life down he turns black-purple', hi.length > 0 && lo.length > 0 && hi[0] === G.DB['共工'].ink && lo[0] === '#45204f', [hi[0], lo[0]]); }

  // ============ v0.9.10 立極（共工影分三段：海 → 陸 → 空）與還願（使用者定） ============
  { const E = g.ents, GG = E.constructor.GONG, xz = g.turtleZone, keep = { x: p.x, y: p.y, fx: p.fx, fy: p.fy }, ents0 = E.list.slice();
    const sv = { bosses: p.bosses, feats: (p.feats || []).slice(), scrolls: p.scrolls, jingFor: p.jingFor, xuanjia: p.xuanjia, jingCour: p.jingCour, xuan: p.xuan, wish: p.wish, redeemed: p.redeemed, trialTries: p.trialTries, shade9: p.shade9, gold: p.gold, cour: p.cour, warned: p.warned.redeemed, gongLost: p.gongLost };
    const put = (x, y) => { p.sailing = false; p.ship = null; p.swimming = false; p.x = p.rx = x; p.y = p.ry = y; E.px = x; E.py = y; p.moveT = 0; };
    const three = { '修蛇': { diff: 'normal', solo: true, day: 4, jing: true }, '封豨': { diff: 'normal', solo: false, day: 6, jing: true }, '大風': { diff: 'normal', solo: true, day: 9, jing: true } };
    const btns = () => [...document.querySelectorAll('#talk-row button')].map(b => (b.disabled ? '[off]' : '') + b.textContent);
    p.xuan = p.xuan || { day: 1 }; p.jingFor = null; p.scrolls = []; p.xuanjia = {}; p.jingCour = {}; p.trialTries = {}; p.trial = null; p.fight = null; p.gongLost = undefined; p.cour = 5000; g.courSig = '';
    put(xz.x, xz.y + 2); E.list = E.list.filter(o => o.type === '玄武' || Math.hypot(o.x - p.x, o.y - p.y) > 24);
    p.bosses = { '修蛇': three['修蛇'], '封豨': three['封豨'] }; g.jingTalk(); const offB = btns(); g.talkPick('last');
    p.bosses = Object.assign({}, three); g.jingTalk(); const onB = btns(), onT = document.getElementById('talk-text').textContent; g.talkPick('last');
    ok('v0.9.10: 立極卷 is listed at 玄武 but greyed until all three soul rings are won; with them it opens, and 玄武 says it comes in three parts', offB.some(b => /^\[off\].*立極卷.*三個魂環集齊才給/.test(b)) && onB.some(b => /^[^[].*立極卷（不周山的共工）/.test(b)) && /海、陸、空/.test(onT), [offB, onB]);
    g.pickShade('共工'); const pk = document.getElementById('talk-text').textContent; g.talkPick('last');
    ok('v0.9.10: …choosing it tells the true body\'s life with the scroll and the three parts (a part is at least four-tenths in its own shape)', /拿著立極卷/.test(pk) && /分三段/.test(pk) && /四成/.test(pk), pk.slice(0, 200));
    g.startTrial('共工', 0.6); const s = E.list.find(o => o.shade === '共工影');
    const max = s ? s.max : 0, seg = max / 3; g.bossSig = null; g.bossBar(); const bar = document.getElementById('bossbar');
    ok('v0.9.10: the 共工影 comes up in 玄洲, under the ground (海), life 7200 × 六成 by difficulty, staged; the fourth bead is a red question mark; the boss bar shows 第一段 with the two marks', !!s && s.mode === 'sea' && s.stages && s.stage === 0 && max === g.bigHp(G.DB['共工'].hp * 0.6) && g.lastBead() === 'trialOn' && bar.classList.contains('stages') && /立極卷 第一段/.test(document.getElementById('bossbar-note').textContent), [s && s.mode, max, g.lastBead(), document.getElementById('bossbar-note').textContent]);
    s.hp = -50; g.kill(s); const alive0 = E.list.includes(s), hp0 = s.hp; E.gongTimers(s, g, p, 0.02);
    ok('v0.9.10: knocked to nothing in the first part it does not die — held at two-thirds, then shows its true shape for the second part (陸)', alive0 && Math.abs(hp0 - (max - seg)) < 0.01 && s.stage === 1 && s.shiftT > 0 && s.next === 'land' && /第二段（陸）/.test(g.msgText), [alive0, hp0, s.stage, s.next, g.msgText]);
    s.hp = 1; E.gongTimers(s, g, p, 0.02); const held = s.hp, right = g.gongTake(s, '鎚'), wrong = g.gongTake(s, '焚');
    ok('v0.9.10: …during the true shape the right god weapon (九閽鳴雷 for 陸) takes one and a half, but it cannot break below four-tenths of the next part', Math.abs(held - (max - 2 * seg + seg * GG.stageKeep)) < 0.01 && right === 1.5 && wrong < 1, [held, right, wrong]);
    E.gongTimers(s, g, p, GG.shiftT + 0.1); const m1 = s.mode;
    s.hp = 0; g.kill(s); E.gongTimers(s, g, p, 0.02); const st2 = [s.stage, s.next]; E.gongTimers(s, g, p, GG.shiftT + 0.1);
    s.modeT = 0; E.gongTimers(s, g, p, 0.02); const noTimer = !(s.shiftT > 0);
    ok('v0.9.10: …陸, then at one-third 空; it never changes on the clock like the true body', m1 === 'land' && st2[0] === 2 && st2[1] === 'sky' && s.mode === 'sky' && noTimer, [m1, st2, s.mode, noTimer]);
    const c0 = p.cour; s.hp = 0; g.kill(s);
    ok('v0.9.10: all three parts done — 立極卷 is yours, the fourth bead a red dot, courage; no 玄甲 for it', !E.list.includes(s) && !p.trial && p.jingFor === '共工' && g.lastBead() === 'got' && p.cour > c0 && g.xuanLayers() === 0 && /取得立極卷/.test(toasts()), [p.jingFor, g.lastBead(), g.xuanLayers()]);
    // —— 還願：沒許過願的，補許即還
    p.bosses = Object.assign({ '共工': { diff: 'normal', solo: false, day: 12, k: 1.15, jing: true } }, three); p.jingFor = null; p.wish = undefined; p.redeemed = undefined; p.gold = false; p.warned.redeemed = false;
    const pav = g.placePavilion(true); put(pav.x, pav.y + 1); g.wishAt(); const lateB = btns(); g.talkPick(0);
    const paras = [...document.querySelectorAll('#ending-text p')].map(x => x.textContent);
    ok('v0.9.10: 共工 slain, the 惜字亭 stands; never having wished, you make the wish and redeem it at once', w.get(pav.x, pav.y) === '亭' && lateB.some(b => /補許即還/.test(b)) && p.redeemed && p.redeemed.late && p.wish && p.wish.late && p.feats.some(f => f.id === '還願' && /補許即還/.test(f.text)), [lateB, p.redeemed]);
    ok('v0.9.10: …the ending page opens and stops the game: the epilogue (without the keeping-your-word part), ending 北方的雪停了，牠很久沒有動。', !hidden('ending') && g.endingOpen && g.paused && paras.length >= 8 && !paras.some(x => /說了，就做到了/.test(x)) && paras[paras.length - 1] === '北方的雪停了，牠很久沒有動。', paras.slice(-2));
    const recap = document.getElementById('ending-recap').textContent;
    ok('v0.9.10: …with this run told back: the island, difficulty, day, deaths, kills, scrolls, and how the four were slain (立四極 with 共工 +15%)', /#\d+/.test(recap) && /第 \d+ 日/.test(recap) && /擒封豨於桑林|斷修蛇於洞庭/.test(recap) && /立四極.*共工 \+15%/.test(recap) && /補許即還/.test(recap), recap.slice(0, 160));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', bubbles: true })); await sleep(30);
    ok('v0.9.10: Enter goes on with the game; a toast says the big bosses are gone and the epilogue is kept in the journal', hidden('ending') && !g.endingOpen && !g.paused && /照常過日子/.test(toasts()), [hidden('ending'), g.paused]);
    // —— 許過願的：還願，結語多守信那一段；許過願的亭再按 E 可以再讀一遍
    p.redeemed = undefined; p.wish = { day: 3, diff: 'normal' }; p.feats = p.feats.filter(f => f.id !== '還願'); g.wishAt(); const wB = btns(); g.talkPick(0);
    const paras2 = [...document.querySelectorAll('#ending-text p')].map(x => x.textContent); g.closeEnding();
    g.wishAt(); const again = btns(); g.talkPick('last');
    ok('v0.9.10: having wished on day 3, 還願 — the epilogue keeps the 守信 part (第 3 日…說了，就做到了); at the 亭 afterwards you can read it again', wB[0].indexOf('還願') >= 0 && paras2.some(x => /第 3 日/.test(x) && /說了，就做到了/.test(x)) && again.some(b => /再讀一遍結語/.test(b)) && !p.redeemed.late, [wB, again]);
    p.gold = true; const goldT = g.endingText().join(''); p.gold = false;
    ok('v0.9.10: hard all the way and leaning on no one (服了？服了！) adds the golden line', /泥金/.test(goldT), goldT.slice(-60));
    g.journalTab = 'see'; g.renderJournal(); const jb = document.getElementById('journal-body').textContent;
    ok('v0.9.10: the journal 願 keeps the day you redeemed it and the whole epilogue', /第 3 日在惜字亭許願/.test(jb) && /還了/.test(jb) && /北方的雪停了/.test(jb), jb.slice(jb.indexOf('願'), jb.indexOf('願') + 80));
    const drawn = [], real = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t) { drawn.push(t); return real.apply(this, arguments); };
    try { g.renderer.drawBigMap(g, document.getElementById('bigmap')); p.redeemed = undefined; drawn.push('|'); g.renderer.drawBigMap(g, document.getElementById('bigmap')); } finally { CanvasRenderingContext2D.prototype.fillText = real; }
    const cut = drawn.indexOf('|'), after = drawn.slice(0, cut), before = drawn.slice(cut + 1);
    ok('v0.9.10: after 還願 the big map has the 四象 pressed on its four sides (龜 north, 龍 east, 雀 south, 虎 west); not before', ['龜', '龍', '雀', '虎'].every(c => after.indexOf(c) >= 0) && !['龜', '雀', '虎'].some(c => before.indexOf(c) >= 0), [after.filter(c => '龜龍雀虎'.indexOf(c) >= 0), before.filter(c => '龜龍雀虎'.indexOf(c) >= 0)]);
    p.redeemed = { day: g.day(), diff: 'normal', late: false }; g.save(); const svd = XIEYI.Game.readSave(g.slot), sum = XIEYI.Game.summary(svd);
    ok('v0.9.10: the save keeps 還願 and the start-page card says 已還願', !!svd.player.redeemed && svd.brief.redeemed === 1 && sum.redeemed === true, [svd.player.redeemed, svd.brief.redeemed]);
    Object.assign(p, { bosses: sv.bosses, feats: sv.feats, scrolls: sv.scrolls, jingFor: sv.jingFor, xuanjia: sv.xuanjia, jingCour: sv.jingCour, xuan: sv.xuan, wish: sv.wish, redeemed: sv.redeemed, trialTries: sv.trialTries, shade9: sv.shade9, gold: sv.gold, cour: sv.cour, gongLost: sv.gongLost });
    p.warned.redeemed = sv.warned; p.trial = null; E.list = ents0; g.mud = new Map(); g.burns = []; g.tiltDeg = 0; document.getElementById('world').style.transform = ''; document.getElementById('journal').classList.add('hidden');
    put(keep.x, keep.y); p.fx = keep.fx; p.fy = keep.fy; p.hp = p.hpMax; g.courSig = ''; g.bossSig = null; g.save(); }

  // ============ v0.9.11 下一章的鑰（使用者定：打完共工的都拿得到，還不還願都一樣）：一截地維，不佔囊、死了不掉 ============
  { const E = g.ents, keep = { x: p.x, y: p.y, fx: p.fx, fy: p.fy }, ents0 = E.list.slice(), z = g.bossZone('共工');
    const sv = { bosses: p.bosses, feats: (p.feats || []).slice(), trophies: p.trophies, key2: p.key2, gongStele: p.gongStele, redeemed: p.redeemed, wish: p.wish, cour: p.cour, gold: p.gold, codex: Object.assign({}, p.codex || {}), gongLost: p.gongLost, jingFor: p.jingFor, scrolls: p.scrolls };
    const put = (x, y) => { p.sailing = false; p.ship = null; p.swimming = false; p.x = p.rx = x; p.y = p.ry = y; E.px = x; E.py = y; p.moveT = 0; };
    p.bosses = { '修蛇': { diff: 'normal', solo: true, day: 1, jing: true }, '封豨': { diff: 'normal', solo: true, day: 2, jing: true }, '大風': { diff: 'normal', solo: true, day: 3, jing: true } };
    p.key2 = undefined; p.redeemed = undefined; p.fight = null; p.trial = null; p.inBoss = {}; p.cour = 1e6; g.courSig = '';
    put(z.x + 20, z.y); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) w.set(z.x + 20 + i, z.y + j, '土');
    g.startFight('共工', 'none'); const e = g.bossEnt(); e.hp = 1; g.kill(e);
    ok('v0.9.11: slaying 共工 hands you a length of 地維 — the key to the next chapter, kept on you (not in the bag); the toast says so', !!p.key2 && p.key2.day === g.day() && g.count('地維') === 0 && /地維/.test(toasts()) && /下一章/.test(toasts()) && /不周山/.test(toasts()), [p.key2, g.count('地維')]);   // v0.9.12：入口在不周山
    ok('v0.9.11: …without going back to redeem, the save card says 得地維 (redeemed ones say 已還願)', (g.save(), XIEYI.Game.summary(XIEYI.Game.readSave(g.slot)).key2 === true && !XIEYI.Game.summary(XIEYI.Game.readSave(g.slot)).redeemed), XIEYI.Game.readSave(g.slot).brief);
    g.journalTab = 'see'; g.renderJournal(); const jb = document.getElementById('journal-body').textContent; document.getElementById('journal').classList.add('hidden');
    p.redeemed = { day: g.day(), diff: 'normal', late: true }; const rc = g.recapHtml(); p.redeemed = undefined;
    ok('v0.9.11: the journal (大魔王) and the 還願 recap both name the key to the next chapter', /得一截地維/.test(jb) && /下一章/.test(rc) && /地維/.test(rc), [jb.indexOf('地維'), rc.indexOf('地維')]);
    // —— 舊存檔（v0.9–v0.9.10 斃了共工、那時還沒有鑰）：讀進來補給
    g.save(); const old = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))); delete old.player.key2; old.player.bosses['共工'].day = 7; old.player.redeemed = { day: 8, diff: 'normal', late: false };
    // —— v0.9.13 天柱下的碑：斃了共工立在不周山盆地裡，讀起來是拓本（黑紙白字），先生的話經那孩子轉述
    const gs = p.gongStele; const gsTile = gs && w.get(gs.x, gs.y), gsDist = gs ? Math.hypot(gs.x - z.x, gs.y - z.y) : -1;
    g.readStele({ x: gs.x, y: gs.y }); const rp = document.querySelector('#read .panel'), rt = document.getElementById('read-text').textContent, rubbed = rp.classList.contains('rubbing'), rbg = getComputedStyle(rp).backgroundColor; g.closeRead();
    ok('v0.9.13: slaying 共工 raises a stele (天柱下) in the 不周山 basin; it reads as a rubbing — black paper, white words — the teacher\'s 天圓地方 told through the child', gsTile === '碑' && gsDist >= 0 && gsDist <= 40 && rubbed && /rgb\(29, 27, 25\)/.test(rbg) && /四角之不揜/.test(rt) && /紙黑字白/.test(rt) && /先生說/.test(rt), [gs, gsTile, gsDist, rbg]);
    const pl0 = w.places[0]; g.readPlace(pl0); const plain = !document.querySelector('#read .panel').classList.contains('rubbing'); g.closeRead();
    ok('v0.9.13: …the eight landmarks still read on white paper', plain);
    window.World.loosen(old.world); if (old.world && old.world.diff) delete old.world.diff[gs.x + ',' + gs.y]; delete old.player.gongStele; p.gongStele = undefined;   // 那份存檔當成碑還沒立的舊存檔（v0.9.21：存檔的差異層是 dz，先解開再改）
    p.key2 = undefined; g.load(old); const back = p.key2;   // 真的讀檔是新開一局（player 是新的）；這裡就地讀，先清掉
    ok('v0.9.11: an old save that had already slain 共工 gets the key when read (dated the day he fell), with a word about it', !!back && back.day === 7 && /地維/.test(toasts()), back);
    ok('v0.9.13: …and the stele by the crack is raised for it too', !!p.gongStele && w.get(p.gongStele.x, p.gongStele.y) === '碑', p.gongStele);
    if (p.gongStele) w.set(p.gongStele.x, p.gongStele.y, G.natTile ? G.natTile(p.gongStele.x, p.gongStele.y, g.seed) : '土');
    Object.assign(p, { bosses: sv.bosses, feats: sv.feats, trophies: sv.trophies, key2: sv.key2, gongStele: sv.gongStele, redeemed: sv.redeemed, wish: sv.wish, cour: sv.cour, gold: sv.gold, codex: sv.codex, gongLost: sv.gongLost, jingFor: sv.jingFor, scrolls: sv.scrolls });
    p.fight = null; p.inBoss = {}; E.list = ents0; g.mud = new Map(); g.burns = []; g.tiltDeg = 0; document.getElementById('world').style.transform = '';
    put(keep.x, keep.y); p.fx = keep.fx; p.fy = keep.fy; p.hp = p.hpMax; g.courSig = ''; g.bossSig = null; g.save(); }

  // ============ v0.9.14 自查：存讀與狀態 ============
  { const keepSave = g.save, k2 = g.diff.key === 'easy' ? 'normal' : 'easy', D = XIEYI.DAY;
    g.save = () => false; g.changeDiff(k2); g.changeDiff(k2); g.save = keepSave; delete g.save; g.diffArm = null;
    ok('v0.9.14: changing difficulty when this moment cannot be saved is refused (it used to reload the older save and lose progress quietly)', !g.frozen && /存不進去/.test(g.msgText), g.msgText);
    let cr = []; try { localStorage.setItem('xieyi.carry', '500@8:n'); cr.push(XIEYI.Game.carryReal(8), XIEYI.Game.carryReal(7)); localStorage.setItem('xieyi.carry', '500@8'); cr.push(XIEYI.Game.carryReal(8)); } finally { localStorage.removeItem('xieyi.carry'); }
    ok('v0.9.14: crossing the sea from a real game in a test slot marks the carry (值@格:n) so the new island stays real; a test game\'s carry does not', cr[0] === true && cr[1] === false && cr[2] === false, cr);
    p.poisonBy = { name: '修蛇', big: true }; p.poisonT = 5; p.poisonPer = 1.5; g.save(); const pz = XIEYI.Game.readSave(g.slot).player; p.poisonBy = null; p.poisonT = 0; p.poisonPer = 0;
    ok('v0.9.14: whose poison it is (修蛇\'s spit) is saved with the poison', !!pz.poisonBy && pz.poisonBy.name === '修蛇' && pz.poisonBy.big === true, pz.poisonBy);
    const sw = JSON.parse(JSON.stringify(g.world.serialize())), L0 = D + 60; sw.dayLen = L0; sw.keepClock = true; sw.time = 10.5 * L0; sw.purses = { '0,0': { until: 28 * L0, was: '草', deaths: [{ t: 10 * L0, day: 10, z: 1, until: 28 * L0 }] } };
    const W2 = new World(g.seed); W2.restore(sw); const r2 = W2.purses.get('0,0');
    ok('v0.9.14: a purse\'s last day stays the same day when a day gets longer or shorter (it used to keep seconds and vanish days early)', r2.until === 28 * D && r2.deaths[0].until === 28 * D && W2.time === 10.5 * D, [r2.until, 28 * D, W2.time]); }
  { const keep = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))), s1 = JSON.parse(JSON.stringify(keep));
    s1.player.bosses = Object.assign({}, s1.player.bosses, { '共工': { day: 1, diff: 'normal' } }); s1.player.key2 = { day: 1, diff: 'normal' }; delete s1.player.redeemed; delete s1.player.gongStele;
    document.getElementById('toasts').innerHTML = ''; g.load(s1); const t1 = toasts(); g.save(); const s2 = XIEYI.Game.readSave(g.slot); document.getElementById('toasts').innerHTML = ''; g.load(s2); const t2 = toasts();
    ok('v0.9.14: a save that already has the key gets the stele raised with a word about it (天柱下), and reading it again says nothing more — no 還願 nag on every load', /天柱下/.test(t1) && !/還願|天柱下/.test(t2), [t1.slice(0, 80), t2.slice(0, 80)]);
    g.redeemAsk(); const bl = [...document.querySelectorAll('#talk-row button')].map(b => b.textContent).join('|'); g.talkPick('last');
    ok('v0.9.14: at the 惜字亭 before redeeming you can still teleport from it (寫一個地名)', /傳送/.test(bl) && /補許即還|還願/.test(bl), bl);
    document.getElementById('toasts').innerHTML = ''; g.load(keep); p.dead = false; g.save(); }
  // ============ v0.9.15 天氣：雪、雷雨、和風、狂風 ============
  { const D = XIEYI.DAY, today = () => Math.floor(w.time / D), keepNext = w.nextRainAt, hp0 = p.hp, cx = p.x, cy = p.y, saved = new Map();
    const paint = (x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = x + ',' + y; if (!saved.has(k)) saved.set(k, w.get(x, y)); w.set(x, y, ch); } };
    const room = (x0, y0, n) => { paint(x0 - 1, y0 - 1, x0 + n, y0 + n, '磚'); paint(x0, y0, x0 + n - 1, y0 + n - 1, '草'); };   // n×n 的屋，四面磚
    const at = (x, y) => { p.x = p.rx = p.fromX = x; p.y = p.ry = p.fromY = y; g.ents.px = x; g.ents.py = y; };
    const clearEnts = () => { g.ents.list = g.ents.list.filter(e => e.tame && e.type === '鷹' ? false : U.cheb(e.x, e.y, cx, cy) > 40); };
    const DB_HP = (t) => G.DB[t].hp, World = window.World; setDay(0.5); w.nextRainAt = w.time + 1e6; clearEnts();
    paint(cx - 12, cy - 12, cx + 12, cy + 12, '草'); at(cx, cy); p.sailing = false; p.swimming = false;
    // 雪：不澆燈；雨照澆
    w.rainUntil = w.time + 100; w.wx = 'snow'; w.rainLampP = 1; paint(cx + 5, cy + 5, cx + 5, cy + 5, '燈'); w.lamps.add((cx + 5) + ',' + (cy + 5));
    for (let i = 0; i < 4; i++) w.step(p.x, p.y);
    const lampSnow = w.get(cx + 5, cy + 5); w.wx = 'rain'; for (let i = 0; i < 4; i++) w.step(p.x, p.y); const lampRain = w.get(cx + 5, cy + 5); w.rainLampP = g.diff.lampP;
    ok('v0.9.15: snow does not douse an outdoor lamp (raining() is false in snow), rain still does', lampSnow === '燈' && lampRain !== '燈' && !(w.wx = 'snow', w.raining()) && w.snowing(), [lampSnow, lampRain]);
    // 雪天站著不動二十息：暖多掉、力不回反掉；動一動就重算
    document.getElementById('toasts').innerHTML = '';
    p.warm = 60; p.sta = 50; p.heatT = 0; w.wx = 'rain'; p.stillX = p.x; p.stillY = p.y; p.stillT = 25; const w0 = p.warm; g.updateStats(1); const dRain = p.warm - w0, sRain = p.sta - 50;
    p.warm = 60; p.sta = 50; w.wx = 'snow'; g.weatherTick(0.01); g.updateStats(1); const dSnow = p.warm - 60, sSnow = p.sta - 50, tSnow = toasts();
    p.warm = 60; p.sta = 50; p.stillT = 5; g.updateStats(1); const dShort = p.warm - 60;
    ok('v0.9.15: in snow, after standing still twenty breaths outdoors warmth drops faster and stamina drains instead of resting (a toast says so); before twenty it does not', dSnow < dRain - 0.9 && sSnow < 0 && sRain >= 0 && Math.abs(dShort - dRain) < 1e-6 && /站著挨凍/.test(tSnow), [dRain, dSnow, sRain, sSnow, dShort]);
    at(cx + 1, cy); g.weatherTick(0.01); const st1 = p.stillT; at(cx, cy); g.weatherTick(0.01);
    ok('v0.9.15: taking a step resets the stand-still clock', st1 === 0 && p.stillT === 0, [st1, p.stillT]);
    // 三十八格以內的屋子
    room(cx + 3, cy - 8, 3); room(cx - 10, cy - 10, 7);
    ok('v0.9.15: a 3×3 brick room counts as a small house (≤ 38), a 7×7 one (49) does not, open grass does not', w.smallHouse(cx + 4, cy - 7) && !w.smallHouse(cx - 7, cy - 7) && !w.smallHouse(cx, cy + 6), [w.smallHouse(cx + 4, cy - 7), w.smallHouse(cx - 7, cy - 7)]);
    // 落雷：三乘三內魄煙滅、人挨二十（灼）、獸挨六十；屋裡的不挨
    w.wx = 'thunder'; at(cx, cy + 6); p.hp = 100; const wolf = g.ents.add('狼', cx + 1, cy + 6, { moveT: 99, calm: 99 }), ghost = g.ents.add('魄', cx - 1, cy + 7, { moveT: 99 }), deer = g.ents.add('鹿', cx, cy + 7, { moveT: 99, calm: 99, hp: 20 }), far = g.ents.add('鹿', cx + 3, cy + 6, { moveT: 99, calm: 99 });
    const tooth = g.ents.add('齒', cx + 1, cy + 5, { moveT: 99, hp: 10 }), inside = g.ents.add('鹿', cx + 4, cy - 7, { moveT: 99, calm: 99 }), bag0 = w.bags.size, wolf2 = g.ents.add('狼', cx - 1, cy + 5, { moveT: 99, calm: 99 });
    g.boltStrike(cx, cy + 6); const hpHit = 100 - p.hp; g.boltStrike(cx + 4, cy - 7);
    const L = g.ents.list;
    ok('v0.9.15: a bolt clears the ghost in its 3×3 (a corner too), hits the player in the centre for 20 (灼, armour does not cut it), beasts on the cross for 36 and in the corners for 18, kills a weak one leaving nothing; one tile further out is untouched', L.indexOf(ghost) < 0 && wolf.hp === DB_HP('狼') - 36 && wolf2.hp === DB_HP('狼') - 18 && L.indexOf(deer) < 0 && far.hp === DB_HP('鹿') && hpHit > 15 && hpHit <= 20.0001 && w.bags.size === bag0 && /雷/.test(p.lastHit && p.lastHit.by || ''), [wolf.hp, wolf2.hp, hpHit, L.indexOf(deer), far.hp, p.lastHit]);
    p.hp = 100; g.boltStrike(cx + 1, cy + 6); const hpCross = 100 - p.hp; p.hp = 100; g.boltStrike(cx + 1, cy + 7); const hpCorner = 100 - p.hp; p.hp = 100;
    ok('v0.9.15: the player on the cross of a bolt loses 12, in a corner 6 (centre 20)', hpCross > hpHit * 0.6 - 1e-3 - 0.0001 && Math.abs(hpCross - hpHit * 0.6) < 1e-3 && Math.abs(hpCorner - hpHit * 0.3) < 1e-3, [hpHit, hpCross, hpCorner]);
    ok('v0.9.15: a bolt only wounds a mini-boss (left at 1), and nothing in a small house is hit', tooth.hp === 1 && L.indexOf(tooth) >= 0 && inside.hp === DB_HP('鹿'), [tooth.hp, inside.hp]);
    at(cx + 4, cy - 7); p.hp = 100; g.boltStrike(cx + 4, cy - 7);
    ok('v0.9.15: standing in a small house you are not struck even when the bolt lands on you', p.hp === 100, p.hp);
    for (const e of [wolf, wolf2, far, tooth, inside]) g.ents.remove(e);
    // 雷雨的節奏：先亮一圈、一息後才劈
    at(cx, cy + 6); p.hp = 100; g.bolts = []; g.boltT = 0.001; g.weatherTick(0.01); const warned = g.bolts.length === 1 && g.fx.some(f => f.type === 'boltWarn'); g.weatherTick(0.5); const still = g.bolts.length; g.weatherTick(0.6);
    ok('v0.9.15: in a thunderstorm a strike is marked first (boltWarn) and lands a breath later (bolt, leaving a scorch mark)', warned && still === 1 && g.bolts.length === 0 && g.fx.some(f => f.type === 'bolt') && g.fx.some(f => f.type === 'boltScar'), [warned, still, g.bolts.length]);
    { // v0.9.110 使用者定：雷照第一支預告片——落雷前一息細細的電聲、劈下來的爆裂、三息半的滾雷、低鼓；雷雨天另有雲層裡的悶雷；遠的小、偏左偏右、屋裡悶
      const rec = [], keep = { bw: SFX.boltWarn, th: SFX.thunder, cl: SFX.cloud, bh: SFX.boltHit };
      SFX.boltWarn = (o) => rec.push(['warn', o]); SFX.thunder = (o) => rec.push(['bolt', o]); SFX.cloud = (o) => rec.push(['cloud', o]); SFX.boltHit = (o) => rec.push(['hit', o]);
      at(cx, cy + 6); g.bolts = []; g.boltT = 99; g.cloudT = 0.001; g.weatherTick(0.01); const cl1 = rec.filter(r => r[0] === 'cloud').length, gap = g.cloudT;
      g.boltWarn(cx + 10, cy + 6); g.boltStrike(cx + 10, cy + 6); g.boltWarn(cx + 1, cy + 6); g.bolts = [];
      const wFar = rec.filter(r => r[0] === 'warn')[0][1], bFar = rec.find(r => r[0] === 'bolt')[1], wNear = rec.filter(r => r[0] === 'warn')[1][1], hFar = (rec.find(r => r[0] === 'hit') || [])[1] || {};
      at(cx + 4, cy - 7); rec.length = 0; g.cloudT = 0.001; g.weatherTick(0.01); g.boltWarn(cx + 4, cy - 4); g.bolts = [];
      const inCloud = (rec.find(r => r[0] === 'cloud') || [])[1] || {}, inWarn = (rec.find(r => r[0] === 'warn') || [])[1] || {};
      w.wx = 'rain'; g.weatherTick(0.01); const reset = g.cloudT === undefined; w.wx = 'thunder'; g.boltT = 99; at(cx, cy + 6);
      Object.assign(SFX, { boltWarn: keep.bw, thunder: keep.th, cloud: keep.cl, boltHit: keep.bh });
      // 真的算一回：離線把電聲、雷、悶雷算出來，要有聲、不爆
      const o0 = { ctx: SFX.ctx, out: SFX.out, play: SFX.play, muted: SFX.muted }, sr = 44100, oc = new OfflineAudioContext(2, sr * 9, sr), out = oc.createGain();
      out.gain.value = 0.45; out.connect(oc.destination); let T = 0;
      Object.assign(SFX, { ctx: oc, out, muted: false, play(fn) { fn(oc, out, T); } });
      T = 0.1; SFX.boltWarn({}); T = 1.1; SFX.thunder({}); T = 3; SFX.cloud({});
      const buf = await oc.startRendering(), L = buf.getChannelData(0), seg = (a, b) => { let m = 0; for (let i = Math.floor(a * sr); i < Math.floor(b * sr); i++) m = Math.max(m, Math.abs(L[i])); return m; };
      const lv = { warn: +seg(0.6, 1.08).toFixed(3), crack: +seg(1.1, 1.3).toFixed(3), tail: +seg(2.4, 2.9).toFixed(3), cloud: +seg(5, 8.5).toFixed(3), all: +seg(0, 9).toFixed(3) };
      Object.assign(SFX, o0);
      ok('v0.9.110/v0.9.112: a faint crackle the second before a strike, then the thunder (a crack and a long rolling tail); storms add rumbles in the clouds every few seconds; far strikes are quieter and pan to their side; indoors everything is muffled; nothing clips',
        cl1 === 1 && gap >= 6 && gap <= 16 && wFar.k < wNear.k && wFar.pan > 0.5 && bFar.far > 0.6 && bFar.k < 0.8 && bFar.pan > 0.5 && inCloud.muffle === true && inWarn.muffle === true && reset &&
        lv.warn > 0.005 && lv.crack > lv.warn && lv.tail > 0.001 && lv.cloud > 0.02 && lv.all < 0.9, { cl1, gap, wFar, wNear, bFar, inCloud, inWarn, reset, lv });
      // v0.9.112 使用者「閃電雷聲請你參考網路上，現在不行」：照雷聲的物理算（曲折的通道、每一點一個 N 型激波、照遠近先後到、遠處高頻被空氣吃掉）
      const th = {};
      for (const kd of ['near', 'mid', 'far', 'cloud']) {
        const d = SFX.thunderMake(kd, 7), N = d.N, sr = d.sr, W = sr >> 3, env = [];
        for (let i = 0; i + W <= N; i += W) { let q = 0; for (let j = i; j < i + W; j++) q += d.L[j] * d.L[j] + d.R[j] * d.R[j]; env.push(Math.sqrt(q / (2 * W))); }
        const top = Math.max(...env), at = env.indexOf(top) * W / sr, db = (v) => 20 * Math.log10(v / top + 1e-12), win = (a, b) => Math.max(...env.slice(Math.floor(a * 8), Math.floor(b * 8)));
        let hi = 0, all = 0, lo = 0; for (const ch of [d.L, d.R]) for (let i = 1; i < N; i++) { const v = ch[i] - ch[i - 1]; hi += v * v; all += ch[i] * ch[i]; }
        let x = 0; for (let i = 0; i < N; i++) x += d.L[i] * d.R[i];
        let pk = 0; for (const ch of [d.L, d.R]) for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(ch[i]));
        th[kd] = { sec: +(N / sr).toFixed(1), sr, peakAt: +at.toFixed(2), tail6: +db(win(5, 7)).toFixed(1), bright: +(10 * Math.log10(hi / all)).toFixed(1), corr: +(x / Math.sqrt(d.L.reduce((s, v) => s + v * v, 0) * d.R.reduce((s, v) => s + v * v, 0))).toFixed(2), pk: +pk.toFixed(2) };
      }
      const st0 = SFX.thunderState(), kc = { ctx: SFX.ctx, muted: SFX.muted }; Object.assign(SFX, { ctx: oc, muted: false }); SFX.thunderPrep(); const st1 = SFX.thunderState(); SFX.thunderFree(); const st2 = SFX.thunderState(); Object.assign(SFX, kc);
      ok('v0.9.112: thunder is computed from a tortuous lightning channel — over ten seconds long, a near strike peaks at once and is brighter, far strikes and cloud rumbles build up and are darker, it rolls across the stereo field, no sample clips; storms queue the computing ahead and drop it after',
        th.near.sec >= 10 && th.mid.sec >= 10 && th.cloud.sec >= 8 && th.near.sr === 16000 && th.near.peakAt < 0.6 && th.far.peakAt > th.near.peakAt &&
        th.near.tail6 > -45 && th.mid.tail6 > -40 && th.near.bright > th.far.bright && th.far.bright > th.cloud.bright && th.near.corr < 0.98 && th.cloud.corr < 0.98 &&
        Object.values(th).every(v => v.pk <= 0.95 && v.pk > 0.3) && st1.queued >= 4 && st2.queued === 0 && st2.near === 0, { th, st0, st1, st2 });
      // v0.9.113 使用者定：四十格內的落雷再疊預告片的閃電爆裂與劈到地上（水上）的聲音
      const oc2 = new OfflineAudioContext(2, sr * 5, sr), out2 = oc2.createGain(); out2.gain.value = 0.45; out2.connect(oc2.destination); let T2 = 0, plays = 0;
      const k2 = { ctx: SFX.ctx, out: SFX.out, play: SFX.play, muted: SFX.muted };
      Object.assign(SFX, { ctx: oc2, out: out2, muted: false, play(fn) { plays++; fn(oc2, out2, T2); } });
      SFX.boltHit({ d: 41 }); const farPlays = plays; T2 = 0.2; SFX.boltHit({ d: 0 }); T2 = 2.6; SFX.boltHit({ d: 1, water: true });
      const hb = await oc2.startRendering(), H = hb.getChannelData(0), hpk = (a, b) => { let m = 0; for (let i = Math.floor(a * sr); i < Math.floor(b * sr); i++) m = Math.max(m, Math.abs(H[i])); return m; }, hrms = (a, b) => { let q = 0, n = 0; for (let i = Math.floor(a * sr); i < Math.floor(b * sr); i++) { q += H[i] * H[i]; n++; } return Math.sqrt(q / n); };
      Object.assign(SFX, k2);
      const hit = { farPlays, crack: +hpk(0.2, 0.45).toFixed(3), debris: +hrms(0.8, 1.5).toFixed(4), hiss: +hrms(3.4, 4.4).toFixed(4), quiet: +hrms(0, 0.18).toFixed(5), all: +hpk(0, 5).toFixed(3), blast: +hrms(0.25, 0.6).toFixed(4) };
      ok('v0.9.113: a strike within forty tiles adds the first trailer’s crack and the sound of the ground (or water) being struck — earth blasting, clods and grit falling back, steam hissing on water; past forty tiles it adds nothing; nothing clips',
        hFar.d === 10 && hFar.water === false && Math.abs(hFar.pan - bFar.pan) < 1e-9 && farPlays === 0 && hit.crack > 0.15 && hit.debris > 0.002 && hit.hiss > 0.002 && hit.quiet < 1e-4 && hit.all < 0.95, { hFar, hit });
      ok('v0.9.114/v0.9.115: the ground being struck is much louder (over four times v0.9.113 in the first third of a second), and a final soft clip keeps thunder, crack and blast together under full scale',
        hit.blast > 0.25 && hit.all < 0.95, hit); }
    { // v0.9.116 使用者定：雷挑到水面只三分之一落；試玩最後兩夜雲裡滾悶雷、不落雷；背景聲照站的地方換
      const og = { get: w.get, sh: w.smallHouse }; w.get = () => '水'; w.smallHouse = () => false;
      g.boltWaterP = undefined; let hitN = 0; for (let i = 0; i < 600; i++) if (g.boltSpot()) hitN++;
      g.boltWaterP = 0; const none = [0, 0, 0, 0, 0].every(() => !g.boltSpot()); g.boltWaterP = 1;
      w.get = () => '草'; const land = [0, 0, 0, 0, 0].every(() => !!g.boltSpot()); w.get = og.get; w.smallHouse = og.sh;
      ok('v0.9.116: a bolt that picks open water comes down only one time in three (on land always); otherwise that strike is skipped', hitN > 600 * 0.25 && hitN < 600 * 0.42 && none && land, { hitN, none, land });
      const rec = [], ks = { cl: SFX.cloud, pr: SFX.thunderPrep }, stub = { demo: g.demo, demoNights: g.demoNights, nightNo: g.nightNo, isNight: g.isNight }, warned0 = p.warned.demoRumble;
      SFX.cloud = (o) => rec.push(o); SFX.thunderPrep = (k) => rec.push({ prep: k }); delete p.warned.demoRumble;
      Object.assign(g, { demo: () => ({}), demoNights: () => 9, isNight: () => true, nightNo: () => 7 }); g.rumbleT = undefined; g.bolts = [];
      for (let i = 0; i < 40; i++) g.demoTick(1); const early = rec.length;
      g.nightNo = () => 8; for (let i = 0; i < 40; i++) g.demoTick(1); const n8 = rec.filter(r => !r.prep).length, prep = rec.find(r => r.prep);
      g.nightNo = () => 9; for (let i = 0; i < 40; i++) g.demoTick(1); const n9 = rec.filter(r => !r.prep).length - n8;
      g.isNight = () => false; const before = rec.length; for (let i = 0; i < 40; i++) g.demoTick(1); const day = rec.length - before;
      const msg = !!p.warned.demoRumble, bolts = g.bolts.length;
      for (const k in stub) delete g[k]; Object.assign(SFX, { cloud: ks.cl, thunderPrep: ks.pr }); g.rumbleT = undefined; if (warned0) p.warned.demoRumble = warned0; else delete p.warned.demoRumble;
      ok('v0.9.116: in the demo’s last two nights the clouds rumble now and then (sound only, no bolt falls); not on earlier nights or by day; it says so once',
        early === 0 && n8 >= 2 && n9 >= 2 && day === 0 && msg && bolts === 0 && prep && prep.prep.join() === 'cloud', { early, n8, n9, day, msg, bolts, prep });
      // 背景聲：挑哪一處
      const ax = cx + 30, ay = cy + 30, keep = { isNight: g.isNight, wxHere: g.wxHere, indoors: g.indoors, hn: w.heatNear };
      const sceneOn = (tile, under, f) => { paint(ax - 7, ay - 7, ax + 7, ay + 7, tile); paint(ax, ay, ax, ay, under || tile); at(ax, ay); if (f) f(); const r = g.ambScene(); return r; };
      g.isNight = () => false; g.wxHere = () => '';
      const sc = { grass: sceneOn('草'), forest: sceneOn('木', '草'), sea: sceneOn('水', '灘'), stream: sceneOn('川', '草'), marsh: sceneOn('沼', '草'), snow: sceneOn('雪'), desert: sceneOn('漠'),
        temple: sceneOn('草', '草', () => paint(ax + 4, ay + 2, ax + 4, ay + 2, '寺')), night: (g.isNight = () => true, sceneOn('草')), snowing: (g.isNight = () => false, g.wxHere = () => 'snow', sceneOn('草')) };
      g.wxHere = () => ''; g.indoors = () => true; w.heatNear = () => true; sc.hearth = g.ambScene(); w.heatNear = () => false; g.wxHere = () => 'rain'; sc.rainroom = g.ambScene(); g.wxHere = () => ''; sc.quiet = g.ambScene();
      // v0.9.123：深海另放遠洋，游泳這一項量的是近岸的海
      g.indoors = keep.indoors; w.heatNear = keep.hn; p.swimming = true; { const ds = w.deepSea; w.deepSea = () => false; sc.swim = g.ambScene(); w.deepSea = ds; } p.swimming = false; paint(ax, ay, ax, ay, '窟'); sc.cave = g.ambScene();
      for (const k of ['isNight', 'wxHere', 'indoors']) delete g[k]; paint(ax - 7, ay - 7, ax + 7, ay + 7, '草');
      ok('v0.9.116: the ambience follows where you stand — grass, forest, shore, stream, marsh, snow, desert, temple, night insects, the stove indoors, rain heard from inside, silence in a cold dry room, the sea when swimming, the cave',
        sc.grass === 'grass' && sc.forest === 'forest' && sc.sea === 'sea' && sc.stream === 'stream' && sc.marsh === 'marsh' && sc.snow === 'snow' && sc.desert === 'desert' && sc.temple === 'temple' && sc.night === 'night' && sc.snowing === 'snow' &&
        sc.hearth === 'hearth' && sc.rainroom === 'rainroom' && sc.quiet === '' && sc.swim === 'sea' && sc.cave === 'cave', sc);
      // 播放：換處、暫停壓低、下雨壓一半、音量條、靜音收起
      const o0 = { ctx: SFX.ctx, out: SFX.out, muted: SFX.muted }, ac = new AudioContext(), aout = ac.createGain(); aout.connect(ac.destination);
      Object.assign(SFX, { ctx: ac, out: aout, muted: false }); const v0 = AMB.vol();
      g.isNight = () => false; g.wxHere = () => ''; at(ax, ay); g.ambOn = true; g.ambT = 0; g.ambCand = undefined; g.ambTick(0.6, false); const first = AMB.current(); g.ambTick(0.6, false);
      paint(ax - 4, ay - 4, ax + 4, ay + 4, '木'); paint(ax, ay, ax, ay, '草'); g.ambTick(0.6, false); const held = AMB.current(); g.ambTick(0.6, false); g.ambTick(0.6, false); const moved = AMB.current();
      const lv = AMB.state().level; g.ambTick(0.01, true); const ducked = AMB.state().level; g.ambTick(0.01, false);
      g.wxHere = () => 'rain'; g.ambT = 0; g.ambTick(0.6, false); const rainy = AMB.state().level; g.wxHere = () => ''; g.ambT = 0; g.ambTick(0.6, false);
      g.togglePause(); const el = document.getElementById('pause-amb'); el.value = 30; el.dispatchEvent(new Event('input')); const vol30 = AMB.vol(), lab = document.getElementById('pause-amb-val').textContent, stored = localStorage.getItem('xieyi.amb'); g.togglePause();
      SFX.toggle(); const muted = AMB.current(); SFX.toggle(); AMB.setVol(v0); AMB.stop(); g.ambOn = false; delete g.isNight; delete g.wxHere; paint(ax - 7, ay - 7, ax + 7, ay + 7, '草');
      Object.assign(SFX, o0); try { ac.close(); } catch (e) { /* ignore */ }
      ok('v0.9.116: the ambience starts at once, waits a moment before switching at a border, drops to a third when paused and to half outdoors in rain; the pause panel slider sets and remembers its volume; muting stops it',
        first === 'grass' && held === 'grass' && moved === 'forest' && Math.abs(ducked / lv - 0.3) < 0.02 && Math.abs(rainy / lv - 0.5) < 0.02 && vol30 === 30 && lab === '30%' && stored === '30' && muted === '', { first, held, moved, lv, ducked, rainy, vol30, lab, stored, muted });
      // v0.9.123 使用者定：提示聲與遠洋背景聲放進遊戲——只是聲音，不改數值、不擋操作
      { const ds = w.deepSea; at(ax, ay); p.swimming = true; w.deepSea = () => true; const open = g.ambScene(); w.deepSea = () => false; const near = g.ambScene(); w.deepSea = ds; p.swimming = false;
        const sc0 = AMB.SCENES.find(s => s.id === 'opensea');
        ok('v0.9.123: out on the deep sea (淼 with no land or beach within eighteen tiles) the ambience is the open sea — long swells, wind, the hull and rigging — and the shore sea everywhere else on the water', open === 'opensea' && near === 'sea' && !!sc0 && typeof sc0.build === 'function', { open, near, has: !!sc0 }); }
      { const o1 = { ctx: SFX.ctx, out: SFX.out, muted: SFX.muted, wNode: SFX.wNode }, ac2 = new AudioContext(), out2 = ac2.createGain(); out2.connect(ac2.destination); Object.assign(SFX, { ctx: ac2, out: out2, muted: false, wNode: null });
        const nums = () => JSON.stringify([p.hp, p.sta, p.san, p.food, p.warm, p.cour]), n0 = nums();
        const gh = g.ents.add('魄', p.x + 4, p.y, { fade: 1, moveT: 99 }); g.whT = 0; g.whisperTick(0.2, false); const d4 = g.whisperD, node = !!SFX.wNode;
        gh.x = p.x - 2; g.whT = 0; g.whisperTick(0.2, false); const d2 = g.whisperD; g.whT = 0; g.whisperTick(0.2, true); const paused = g.whisperD === null && !SFX.wNode;
        gh.x = p.x + 12; g.whT = 0; g.whisperTick(0.2, false); const far = g.whisperD === null && !SFX.wNode;
        gh.x = p.x + 3; g.whT = 0; g.whisperTick(0.2, false); SFX.toggle(); const mute = !SFX.wNode; SFX.toggle(); g.ents.remove(gh); g.whT = 0; g.whisperTick(0.2, false); const gone = !SFX.wNode;
        const L = SFX.cue.whisperLevel, louder = L(1).vol > L(5).vol && L(5).vol > L(10).vol && L(1).cut > L(10).cut;
        ok('v0.9.123: the wraith’s whisper follows the nearest 魄 within ten tiles — louder and brighter as it closes in — and stops when it is farther, when paused, when muted, or when it is gone; it changes no number', d4 === 4 && node && d2 === 2 && paused && far && mute && gone && louder && nums() === n0, { d4, node, d2, paused, far, mute, gone, louder });
        SFX.whisper(null); Object.assign(SFX, o1); try { ac2.close(); } catch (e) { /* ignore */ } }
      { const rec = [], keep = { pw: SFX.pounceWarn, cl: SFX.candleLow, fl: SFX.fireLow, msg: g.message }; SFX.pounceWarn = (t, o) => rec.push(['p', t, o]); SFX.candleLow = () => rec.push(['c']); SFX.fireLow = (o) => rec.push(['f', o]);
        const said = []; g.message = (t) => said.push(String(t));
        try {
          const wolf = g.ents.add('狼', p.x + 1, p.y, { moveT: 99 }); wolf.atk = 0; wolf.warnT = 0; g.ents.maul(wolf, g, 0.1); const pw = rec.filter(r => r[0] === 'p'), warned = wolf.warnT > 0 && pw.length === 1 && pw[0][1] === '狼' && pw[0][2].pan > 0; g.ents.maul(wolf, g, 0.1); const once = rec.filter(r => r[0] === 'p').length === 1; g.ents.remove(wolf);
          ok('v0.9.123: a beast about to pounce gives one cue at the moment it shrinks and reddens (as long as its warning), from the side it is on — not again while the warning runs', warned && once, { pw, once });
          rec.length = 0; said.length = 0; g.candleCue(61, 59.9); g.candleCue(59.9, 40); g.candleCue(21, 19.8); g.candleCue(19.8, 5); g.candleCue(0.5, 0);
          ok('v0.9.123: the lamp hat’s candle gives one cue with a line at 60 seconds left and again at 20 — not in between, and not when it is out (that has its own banner)', rec.length === 2 && said.length === 2 && /六十息|60 seconds|六十秒/.test(said[0]), { rec: rec.length, said });
          rec.length = 0; said.length = 0; const sx = ax + 3, sy = ay, fx = ax + 14; paint(sx, sy, sx, sy, '灶'); paint(fx, sy, fx, sy, '灶'); const k1 = sx + ',' + sy, k2 = fx + ',' + sy;
          w.stoves.set(k1, 31); w.stoves.set(k2, 31); at(ax, ay); g.fireSeen = null; g.fireT = 0; g.fireCue(0.6); const first = rec.length;
          w.stoves.set(k1, 29.5); w.stoves.set(k2, 29.5); g.fireT = 0; g.fireCue(0.6); const one = rec.length, oneMsg = said.length; w.stoves.set(k1, 28); g.fireT = 0; g.fireCue(0.6); const stay = rec.length;
          w.stoves.set(k1, 60); g.fireT = 0; g.fireCue(0.6); w.stoves.set(k1, 29); g.fireT = 0; g.fireCue(0.6); const again = rec.length; w.stoves.set(k1, 0); w.stoves.set(k2, 0);
          ok('v0.9.123: a lit stove within ten tiles gives one cue with a line when it falls to 30 seconds of fuel (from the side it is on); not one farther away, not again until it is fed and burns down again, and not for one first seen already low', first === 0 && one === 1 && oneMsg === 1 && rec[0][1].pan > 0 && stay === 1 && again === 2 && /三十息|30 seconds|三十秒/.test(said[0]), { first, one, oneMsg, stay, again, said });
          paint(sx, sy, sx, sy, '草'); paint(fx, sy, fx, sy, '草'); g.fireSeen = null;
        } finally { SFX.pounceWarn = keep.pw; SFX.candleLow = keep.cl; SFX.fireLow = keep.fl; g.message = keep.msg; } } }
    g.boltT = 99; p.hp = 100;
    // 狂風：往風向吹，陸上一格、水裡兩格；十息最多兩回；屋裡吹不著
    w.wx = 'rain'; w.gale = { until: w.time + 100, dir: 2, day: today() }; g.galePushP = 1; g.galeShoves = []; g.galeAcc = 0; at(cx - 8, cy + 9);
    const x0 = p.x; g.weatherTick(1); const a1 = p.x - x0; g.weatherTick(1); const a2 = p.x - x0; g.weatherTick(1); const a3 = p.x - x0; w.time += 10.5; g.weatherTick(1); const a4 = p.x - x0;
    ok('v0.9.15: a gale (west wind, blowing east) pushes one tile on land, at most twice in ten breaths, then again after', a1 === 1 && a2 === 2 && a3 === 2 && a4 === 3 && /西風/.test(w.galeName()) && /狂風（西風）/.test(g.weatherLabel()), [a1, a2, a3, a4, g.weatherLabel()]);
    paint(cx - 8, cy - 2, cx, cy - 2, '水'); at(cx - 8, cy - 2); p.swimming = true; g.galeShoves = []; g.weatherTick(1); const sea = p.x - (cx - 8); p.swimming = false;
    ok('v0.9.15: in the water the gale pushes two tiles', sea === 2, sea);
    at(cx + 4, cy - 7); g.galeShoves = []; g.weatherTick(1);
    ok('v0.9.15: inside a small house the gale cannot push you', p.x === cx + 4 && p.y === cy - 7, [p.x - cx, p.y - cy]);
    g.galePushP = 0;
    // 狂風吹倒墟、吹走稻草人
    paint(cx + 6, cy + 2, cx + 6, cy + 2, '墟'); paint(cx + 7, cy + 2, cx + 7, cy + 2, '偶'); w.addScarecrow(cx + 7, cy + 2); w.galeRuinP = 1; w.galeScareP = 1; w.galeRuins = null; at(cx, cy);
    w.galeTick(p.x, p.y); const ruin = w.get(cx + 6, cy + 2), scare = w.get(cx + 7, cy + 2); w.galeRuinP = 0; w.galeScareP = 0;
    ok('v0.9.15: a gale can blow a 墟 down and a scarecrow away (and its guard record goes)', ruin !== '墟' && scare !== '偶' && !w.scarecrows.has((cx + 7) + ',' + (cy + 2)), [ruin, scare]);
    // 雨停了，狂風跟著停
    w.rainUntil = w.time - 0.01; w.step(p.x, p.y);
    ok('v0.9.15: when the rain stops the gale stops with it', !w.galeOn() && w.gale === null && !w.precip(), w.gale);
    // 和風：晴天每五息愜意 +2，只在屋外
    w.breezeP = 1; w.fogDay = today() - 1; w.step(p.x, p.y); const breezed = w.breezeOn(); w.breezeP = 0;
    p.san = 50; g.breezeAcc = 0; g.weatherTick(5.01); const sOut = p.san; at(cx + 4, cy - 7); p.san = 50; g.breezeAcc = 0; g.weatherTick(5.01); const sIn = p.san;
    ok('v0.9.15: a breeze rises on a clear day; outside a house it gives +2 sanity every five breaths, inside it does not', breezed && Math.abs(sOut - 52) < 1e-6 && sIn === 50 && /和風/.test(g.weatherLabel()), [breezed, sOut, sIn]);
    w.breezeDay = -1;
    // 存讀檔
    w.rainUntil = w.time + 200; w.wx = 'thunder'; w.gale = { until: w.time + 150, dir: 5, day: today() }; w.breezeDay = 3;
    const sw = JSON.parse(JSON.stringify(w.serialize())), W2 = new World(g.seed); W2.restore(sw); delete sw.wx; delete sw.gale; delete sw.breezeDay; const W3 = new World(g.seed); W3.restore(sw);
    ok('v0.9.15: the kind of weather and the gale survive save and load; an old save reads as plain rain with no gale', W2.thundering() && W2.galeOn() && W2.gale.dir === 5 && W2.breezeDay === 3 && W3.wx === 'rain' && W3.gale === null && W3.raining(), [W2.wx, W2.gale, W3.wx]);
    // 收拾
    w.rainUntil = 0; w.wx = 'rain'; w.gale = null; w.nextRainAt = keepNext; for (const [k, v] of saved) { const [x, y] = k.split(',').map(Number); w.set(x, y, v); }
    at(cx, cy); p.hp = hp0; g.bolts = []; g.boltT = undefined; g.fx = g.fx.filter(f => f.type !== 'bolt' && f.type !== 'boltWarn' && f.type !== 'boltScar'); p.stillT = 0; }
  // ============ v0.9.16 曆法、天氣隨季節、觀星 ============
  { const C = window.CAL, D = XIEYI.DAY, keepT = w.time, keepNext = w.nextRainAt, keepRain = w.rainUntil, keepWx = w.wx, keepCb = w.onWeather;
    { const W0 = new window.World(3), nums = [W0.snowP, W0.thunderP, W0.galeP, W0.breezeP, W0.galeRuinP, W0.galeScareP];
      ok('v0.9.16: a fresh world has every weather chance set (snow and thunder multipliers 1, gale 6%, breeze 18%, 墟 2/10000, scarecrow 3/1000) — none swallowed by a comment', nums.every(v => typeof v === 'number' && v > 0) && nums[0] === 1 && nums[1] === 1 && nums[3] === 0.18 && nums[4] === 0.0002 && nums[5] === 0.003, nums); }
    const m0 = C.month(0), t0 = C.term(0), m900 = C.month(900), m2190 = C.month(2190);
    ok('v0.9.16: day one is 第一年正月初一 and 立春第1天; a month is thirty days, a year twelve months (360 days)', m0.yearName === '第一年' && m0.name === '正月初一' && t0.name === '立春' && t0.day === 1 && C.month(29).name === '正月三十' && C.month(30).name === '二月初一' && C.month(360).yearName === '第二年' && C.month(360).name === '正月初一', [m0, t0, C.month(360)]);
    let leaps = []; for (let g = 0; g < 73 * 2; g++) if (C.month(g * 30).leap) leaps.push(g);
    let dz = 0; for (let y = 0; y < 12; y++) if (C.month(Math.floor(y * 365 + C.START[21])).m !== 10) dz++;
    let lens = {}; for (let d = 0; d < 365; d++) { const t = C.term(d); lens[t.name] = (lens[t.name] || 0) + 1; } const L = Object.values(lens);
    ok('v0.9.16: one leap month every six years (無中置閏 with 定氣 中氣, 冬至 always in 冬月): 第三年閏六月 at day 901, it has no 中氣, and day 2190 is 第七年正月初一', leaps.length === 2 && leaps[0] === 30 && leaps[1] === 103 && m900.leap && m900.name === '閏六月初一' && m900.yearName === '第三年' && C.zhongqi(30) === 0 && dz === 0 && m2190.yearName === '第七年' && m2190.name === '正月初一', [leaps, m900, dz, m2190]);
    ok('v0.9.16: the 24 節氣 run on a 365-day sun (定氣): each 14–16 days, winter ones shorter than summer ones', L.length === 24 && Math.min(...L) >= 14 && Math.max(...L) <= 16 && L.reduce((a, b) => a + b, 0) === 365 && lens['冬至'] <= lens['夏至'], lens);
    w.time = 5 * D + D * 0.5; g.statusSig = null; g.updateHUD && g.updateHUD(); await sleep(400); const st = document.getElementById('status').textContent;
    ok('v0.9.16: the status bar shows the month, day and 節氣 (正月初六 · 立春第6天)', /正月初六/.test(st) && /立春第6天/.test(st), st.slice(0, 60));
    const odd = (name, hou) => { for (let d = 0; d < 365; d++) { const t = C.term(d); if (t.name === name && (hou === undefined || t.hou === hou)) return C.wxOdds(d); } };
    const dz0 = odd('冬至'), xz = odd('夏至'), cf0 = odd('春分', 0), cf1 = odd('春分', 1), qf = odd('秋分'), jz = odd('驚蟄'), lx = odd('立夏');
    ok('v0.9.16: weather follows the season — snow from 立冬 to 驚蟄 (most around 冬至), a little in 倒春寒 (驚蟄), none in summer; thunder only from 春分二候「雷乃發聲」to before 秋分「雷始收聲」', dz0.snow >= 0.5 && dz0.thunder === 0 && xz.snow === 0 && xz.thunder > 0.3 && cf0.thunder === 0 && cf1.thunder > 0 && qf.thunder === 0 && jz.snow > 0 && jz.snow < 0.1 && jz.chill && lx.snow === 0, [dz0, xz, cf0, cf1, qf, jz]);
    const roll = (day) => { const c = { rain: 0, snow: 0, thunder: 0 }; w.onWeather = null; w.snowP = 1; w.thunderP = 1; for (let i = 0; i < 300; i++) { w.time = day * D + D * 0.5; w.rainUntil = 0; w.nextRainAt = w.time - 1; w.step(p.x, p.y); c[w.wx]++; } w.snowP = 0; w.thunderP = 0; return c; };
    const dayOf = (name) => { for (let d = 0; d < 365; d++) if (C.term(d).name === name && C.term(d).day === 5) return d; }, cw = roll(dayOf('冬至')), cs = roll(dayOf('夏至'));
    ok('v0.9.16: rain rolled in winter turns to snow (never thunder), in summer to thunder (never snow)', cw.snow > 100 && cw.thunder === 0 && cs.thunder > 50 && cs.snow === 0, [cw, cs]);
    w.onWeather = keepCb; w.rainUntil = 0; w.wx = 'rain'; w.nextRainAt = keepNext;
    // 觀星（這幾項要晴天：整套跑到這裡時，撥過的時間可能正碰上排好的雨，先停雨、最後還原）
    w.rainUntil = 0; w.nextRainAt = 1e12;
    const sky = g.sky, star = (re) => +Object.keys(sky.names).find(k => re.test(sky.names[k])), altOf = (i, day, frac) => { w.time = day * D + D * frac; const th = sky.ephem(g).th, h = sky.hor(sky.x[i], sky.y[i], sky.z[i], th, [0, 0, 0]); return Math.asin(h[2]) * 180 / Math.PI; };
    const pol = star(/北極星/), vega = star(/Vega/), betel = star(/Betelgeuse/), xzd = dayOf('夏至') + 10, dzd = dayOf('冬至');
    const aPol = [altOf(pol, 40, 0.1), altOf(pol, 200, 0.7)], aVega = altOf(vega, xzd, 0.0), aBet = [altOf(betel, dzd, 22 / 24), altOf(betel, xzd, 22 / 24)];
    ok('v0.9.16: the sky is astronomical — standing at 32°N (v0.9.17; was 34°) the Pole Star is 32° up at any hour; Vega is near the zenith at midsummer midnight; Betelgeuse (參宿四) is high on a midwinter evening and below the horizon on a midsummer one', aPol.every(a => Math.abs(a - 32) < 1.2) && aVega > 78 && aBet[0] > 30 && aBet[1] < 0, [aPol, aVega, aBet]);
    w.time = 14 * D + D * 0.9; const ilFull = sky.ephem(g).illum; w.time = 0 * D + D * 0.9; const ilNew = sky.ephem(g).illum;
    ok('v0.9.16: the moon follows the calendar — full on the night of 十五, dark at 初一', ilFull > 0.97 && ilNew < 0.03, [ilFull, ilNew]);
    ok('v0.9.16: the star table is all there (5044 stars to magnitude 6, 二十八宿 with their 四象, 88 Western constellations, names)', sky.n === 5044 && sky.S.cn.filter(a => a.g >= 0).length === 28 && [0, 1, 2, 3].every(q => sky.S.cn.filter(a => a.g === q).length === 7) && sky.S.west.length >= 88 && Object.keys(sky.names).length > 200, [sky.n, sky.S.cn.length, sky.S.west.length]);
    // 抬頭、轉頭、換星官、低頭
    const cx = p.x, cy = p.y, saved = new Map(), paint = (x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = x + ',' + y; if (!saved.has(k)) saved.set(k, w.get(x, y)); w.set(x, y, ch); } };
    paint(cx - 6, cy - 6, cx + 6, cy + 6, '草'); p.sailing = false; p.swimming = false; p.hp = p.hpMax; w.time = 150 * D + D * 0.92; g.ents.list = g.ents.list.filter(e => e.type !== '魄');
    g.toggleGaze(); const up0 = !!g.gaze && document.body.classList.contains('gazing') && !document.getElementById('sky').classList.contains('hidden');
    g.gaze && g.gazeTick(2, true); const full = g.gaze && g.gaze.s === 1, info = document.getElementById('gaze-info').textContent;
    const alt0 = g.gaze.alt; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true })); const held = g.gaze.held.has('KeyW'); g.gaze && g.gazeTick(0.5, true); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));
    const turned = g.gaze.alt > alt0, c0 = g.gazeCulture; await press('Space', 20); const c1 = g.gazeCulture; await press('Space', 20); await press('Space', 20); const c3 = g.gazeCulture;
    const px0 = p.x; await press('KeyD', 60); g.gaze && g.gazeTick(0.1, true); const stay = p.x === px0;
    ok('v0.9.16: T looks up — the sky canvas shows, the HUD fades, after the animation the view is up; WASD turns the head (and the player does not walk); Space cycles 星官 → 星座 → 不連線', up0 && full && /觀|立|月/.test(info) && held && turned && c0 === 'cn' && c1 === 'west' && c3 === 'cn' && stay, [up0, full, info.slice(0, 40), held, turned, c0, c1, c3, stay]);
    const why0 = g.gaze ? (g.gaze.dir > 0 ? '' : 'down: ' + g.gazeWhy) : 'gone: ' + g.gazeWhy; p.san = 50; if (g.gaze) { g.gaze.acc = 0; g.gaze && g.gazeTick(5.01, true); } const sanUp = p.san;
    ok('v0.9.16: on a clear night, looking at the stars gives +1 sanity every five breaths', Math.abs(sanUp - 51) < 1e-6, [sanUp, why0, g.gazeWhy, p.dead, p.knock, p.caveK, g.inBossFight(), !!p.trial, g.indoors()]);
    await press('KeyT', 20); g.gaze && g.gazeTick(2, true); const down = !g.gaze && !document.body.classList.contains('gazing') && document.getElementById('sky').classList.contains('hidden');
    ok('v0.9.16: T again looks down — the animation runs back and the map and HUD return', down, [g.gaze, document.body.className]);
    g.toggleGaze(); g.gaze && g.gazeTick(2, true); p.hp -= 5; g.gaze && g.gazeTick(0.05, true); const starve = !!g.gaze && g.gaze.dir > 0; g.hurt(5, '力'); g.gaze && g.gazeTick(0.05, true); const hitDown = g.gaze && g.gaze.dir < 0 && /回過神/.test(g.msgText); g.gaze && g.gazeTick(2, true); p.hp = p.hpMax;
    ok('v0.9.16: taking a hit while stargazing snaps you out of it (hunger and cold do not)', starve && hitDown && !g.gaze, [starve, hitDown, g.msgText, g.gazeWhy]);
    w.time = 100 * D + D * 0.5; g.toggleGaze(); g.gaze && g.gazeTick(2, true); const dayInfo = g.sky.draw(g, { az: 3, alt: 0.8, zoom: 1, culture: 'cn', now: 1, dt: 0.016, live: false, groundA: 0, horizonA: 1 }); g.gaze && g.gazeTick(0.6, true); const dayTxt = document.getElementById('gaze-info').textContent;
    w.time = 150 * D + D * 0.98; const nightInfo = g.sky.draw(g, { az: 3, alt: 0.8, zoom: 1, culture: 'cn', now: 1, dt: 0.016, live: false, groundA: 0, horizonA: 1 }); g.gaze.dir = -1; g.gaze && g.gazeTick(2, true);
    ok('v0.9.16: by day the sky has only the sun (no stars drawn); on a clear moonless night every star to magnitude 6 is out', dayInfo.lim < -1 && nightInfo.lim > 5.5 && /只有太陽/.test(dayTxt), [dayInfo.lim, nightInfo.lim, dayTxt.slice(-12)]);
    paint(cx + 2, cy - 2, cx + 4, cy + 4, '草'); { const x0 = cx - 1, y0 = cy - 1; paint(x0 - 1, y0 - 1, x0 + 3, y0 + 3, '磚'); paint(x0, y0, x0 + 2, y0 + 2, '草'); } p.x = p.rx = cx; p.y = p.ry = cy; g.ents.px = cx; g.ents.py = cy; g.message(''); g.msgText = '';
    g.toggleGaze(); const blocked = !g.gaze && /頭上有頂/.test(g.msgText);
    ok('v0.9.16: inside a small house you cannot see the sky (頭上有頂)', blocked, g.msgText);
    for (const [k, v] of saved) { const [x, y] = k.split(',').map(Number); w.set(x, y, v); }
    w.time = keepT; w.rainUntil = keepRain; w.wx = keepWx; w.nextRainAt = keepNext; p.hp = p.hpMax; p.san = 100; }
  // ============ v0.9.17 晝夜隨季節（北緯 32°）、乾地只打乾雷、垂釣與一頓 ============
  { const C = window.CAL, D = XIEYI.DAY, keepT = w.time, keepNext = w.nextRainAt, keepRain = w.rainUntil, keepWx = w.wx, keepBag = p.bag, keepSel = p.sel, keepX = p.x, keepY = p.y, keepFx = p.fx, keepFy = p.fy, keepMeal = p.meal, keepLog = p.fishLog, tr = U.trueRand;
    w.rainUntil = 0; w.nextRainAt = 1e12; g.fishing = null; p.poisonT = 0; p.poisonPer = 0; p.poisonBy = null; p.fearT = 0; p.confuseT = 0;   // 前面留下的毒、懼一過就說話，會蓋掉這裡要看的訊息
    const dayOf = (name) => { for (let d = 0; d < 365; d++) if (C.term(d).name === name && C.term(d).day === 3) return d; };
    const xz = dayOf('夏至'), dz = dayOf('冬至'), cf = dayOf('春分');
    const alt = (d, fr) => { w.time = d * D + D * fr; const e = g.sky.ephem(g); return Math.asin(e.sun[2]) * 180 / Math.PI; };
    ok('v0.9.17: day length follows the season at 32°N — 夏至 about 14.1 hours of daylight, 冬至 about 9.9, 春分 half the day', Math.abs(C.dayFrac(xz) * 24 - 14.1) < 0.1 && Math.abs(C.dayFrac(dz) * 24 - 9.9) < 0.1 && Math.abs(C.dayFrac(cf) - 0.5) < 0.006 && C.LAT === 32, [C.dayFrac(xz) * 24, C.dayFrac(dz) * 24, C.dayFrac(cf)]);
    w.time = xz * D + D * 0.22; const sumDay = !g.isNight(); w.time = dz * D + D * 0.28; const winNight = g.isNight(); w.time = dz * D + D * 0.72; const winDusk = g.isNight();
    ok('v0.9.17: at 0.22 of a midsummer day it is already light; at 0.28 of a midwinter morning still dark, and dark again by 0.72', sumDay && winNight && winDusk);
    const aS = alt(xz, 0.5), aW = alt(dz, 0.5), aR = alt(xz, C.dawn(xz)), aR2 = alt(dz, C.dusk(dz));
    ok('v0.9.17: the sky\'s sun follows its real declination — noon 81.4° at 夏至, 34.6° at 冬至, and it sits on the horizon at the game\'s sunrise and sunset', Math.abs(aS - 81.4) < 0.7 && Math.abs(aW - 34.6) < 0.7 && Math.abs(aR) < 0.6 && Math.abs(aR2) < 0.6, [aS, aW, aR, aR2]);
    // 乾地
    let dry = null; for (let r = 180; r < 780 && !dry; r += 16) for (let a = 0; a < 72 && !dry; a++) { const x = Math.round(Math.cos(a / 72 * 6.2832) * r), y = Math.round(Math.sin(a / 72 * 6.2832) * r); if (G.dryAt(x, y, g.seed) && G.DB[w.get(x, y)].kind !== 'water') dry = [x, y]; }
    w.time = 40 * D + D * 0.5; w.rainUntil = w.time + 200; w.wx = 'rain'; const dRain = w.wxAt(dry[0], dry[1]), hRain = w.wxAt(keepX, keepY); w.wx = 'snow'; const dSnow = w.wxAt(dry[0], dry[1]); w.wx = 'thunder'; const dThu = w.wxAt(dry[0], dry[1]), hThu = w.wxAt(keepX, keepY);
    ok('v0.9.17: 大漠 and 火山 lands are dry — rain and snow do not fall there, a thunderstorm is only dry thunder; the home island rains as before', !!dry && !G.dryAt(0, 0, g.seed) && dRain === '' && dSnow === '' && dThu === 'dry' && hRain === 'rain' && hThu === 'thunder', [dry, dRain, dSnow, dThu, hRain, hThu]);
    p.x = dry[0]; p.y = dry[1]; const lab = g.weatherLabel(); w.wx = 'rain'; const labRain = g.weatherLabel(); p.x = keepX; p.y = keepY;
    ok('v0.9.17: standing on dry land the status says 乾雷 in a thunderstorm and nothing when it only rains elsewhere', /乾雷/.test(lab) && !/雨|雪/.test(labRain), [lab, labRain]);
    { const lp = w.rainLampP, k1 = U.key(dry[0], dry[1]), keep1 = w.get(dry[0], dry[1]); w.rainLampP = 1; w.set(dry[0], dry[1], '燈'); w.lamps.add(k1); w.rainLamps(); const stays = w.get(dry[0], dry[1]) === '燈'; w.set(dry[0], dry[1], keep1); w.lamps.delete(k1); w.rainLampP = lp;
      ok('v0.9.17: rain cannot ruin a lamp standing on dry land', stays); }
    w.rainUntil = 0;
    // 垂釣
    // v0.9.79：人站的那格原本（底稿）得是陸地——近岸淺水照原本的岸算；前面的測試把人留在原本是海的地方時，就近找一格陸地
    const landAt = (x, y) => { const r = G.DB[w.base(x, y)]; return !!r && r.kind !== 'water'; };
    let sx = keepX, sy = keepY; if (!landAt(sx, sy)) { find: for (let r = 1; r < 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && landAt(keepX + dx, keepY + dy)) { sx = keepX + dx; sy = keepY + dy; break find; } }
    const saved = new Map(), paint = (x, y, ch) => { const k = x + ',' + y; if (!saved.has(k)) saved.set(k, w.get(x, y)); w.set(x, y, ch); };
    for (let dy = -4; dy <= 4; dy++) { paint(sx - 1, sy + dy, '草'); paint(sx, sy + dy, '草'); for (let dx = 1; dx <= 6; dx++) paint(sx + dx, sy + dy, '湖'); }
    g.ents.list = g.ents.list.filter(e => U.cheb(e.x, e.y, sx, sy) > 12); p.x = p.rx = sx; p.y = p.ry = sy; p.fx = 1; p.fy = 0; g.ents.px = sx; g.ents.py = sy;
    p.bag = [{ n: '釣竿', c: 1 }]; p.sel = 0; g.barSig = ''; g.buildBag(); w.time = 120 * D + D * 0.5; p.fishLog = {}; p.sta = p.staMax; p.san = 50;
    const tg = g.rodTarget(), pool = g.fishPool(tg.x, tg.y, tg.L).map(q => q[0].n);
    ok('v0.9.17: a rod casts two cells out onto a lake (mid layer); in summer the lake holds 何羅、鰼鰼、冉遺 and 鯥, never the plain 魚 that nets take', tg.L === 'mid' && tg.x === sx + 2 && ['何羅魚', '鰼鰼魚', '冉遺魚', '鯥'].every(n => pool.includes(n)) && !pool.includes('魚'), [tg, pool]);
    await press('KeyF', 20); const waiting = g.fishing && g.fishing.phase === 'wait';
    g.fishing.t = 0; g.fishTick(0.01); const biting = g.fishing && g.fishing.phase === 'bite'; g.fishing.fish = G.FISH.find(f => f.n === '鰼鰼魚');
    await press('KeyF', 20); const caught = g.count('鰼鰼魚') === 1 && !g.fishing && p.bag.find(s => s.n === '釣竿').dur === 39 && p.fishLog['鰼鰼魚'] === 1 && g.held() && g.held().n === '釣竿' && p.san > 50;
    ok('v0.9.17: F casts, the bobber sinks, F lands the fish — the rod loses one durability (39/40), the 魚譜 counts it, the rod stays in hand, and sanity rises a little (閒遊)', waiting && biting && caught, [waiting, biting, caught, p.bag.map(s => s.n + (s.dur || ''))]);
    await press('KeyF', 20); g.fishing.t = 0; g.fishTick(0.01); g.fishing.t = 0; g.fishTick(0.01); const missed = g.fishing && g.fishing.phase === 'wait' && /溜了/.test(g.msgText);
    await press('KeyF', 20); const reeledIn = !g.fishing && /收了竿/.test(g.msgText);
    ok('v0.9.17: if F is not pressed while the bobber is down the fish slips off; F while waiting reels the line in', missed && reeledIn, [missed, reeledIn, g.msgText]);
    // 收線：太急線斷、慢慢收收得上來、太久不收魚跑掉
    const hookUp = async (name) => { await press('KeyF', 20); g.fishing.t = 0; g.fishTick(0.01); g.fishing.fish = G.FISH.find(f => f.n === name && f.reels > 1); await press('KeyF', 20); };
    await hookUp('何羅魚'); const hooked = g.fishing && g.fishing.phase === 'hook' && g.fishing.need === 2;
    await press('KeyF', 20); g.fishing.ten = 0; await press('KeyF', 20); const reeled = g.count('何羅魚') === 1 && !g.fishing;
    const dur0 = p.bag.find(s => s.n === '釣竿').dur, keepDeep = w.deepSea; paint(sx + 2, sy, '淼'); w.deepSea = () => true;   // 陵魚要四下，大鉤才拋得進深海；離岸這麼近的淼本來算中層（v0.9.18），這裡當它是深海
    await press('KeyF', 20); const refused = !g.fishing && /大鉤/.test(g.msgText);
    p.bag.push({ n: '大鉤', c: 1 }); p.sel = p.bag.length - 1; g.barSig = ''; await hookUp('陵魚'); const deepHook = g.fishing && g.fishing.L === 'deep' && g.fishing.need === 4;
    await press('KeyF', 20); await press('KeyF', 20); await press('KeyF', 20); const snapped = !g.fishing && /線繃斷/.test(g.msgText) && p.bag.find(s => s.n === '大鉤').dur === 80 - 8;
    await hookUp('陵魚'); g.fishTick(6.2); const fled = !g.fishing && /掙脫/.test(g.msgText); w.deepSea = keepDeep;
    ok('v0.9.17: a heavy fish has to be reeled in press by press — eased presses land it, three quick ones snap the line (−8), six idle breaths and it gets away; deep water needs the 大鉤', hooked && reeled && dur0 === 38 && refused && deepHook && snapped && fled, [hooked, reeled, dur0, refused, deepHook, snapped, fled]);
    paint(sx + 1, sy, '水'); paint(sx + 2, sy, '水'); paint(sx + 3, sy, '水'); const rodAt = () => p.bag.findIndex(s => s.n === '釣竿'); p.sel = rodAt();
    g.castLine(g.heldRod()); const shallowNo = !g.fishing && /撒網/.test(g.msgText);   // 直接叫，免得別的訊息蓋過去
    ok('v0.9.17: a rod is not cast into near-shore shallow water (that is for nets); v0.9.18: a net may be cast on 淼 as well', shallowNo && g.castOk(sx + 1, sy) && (() => { paint(sx + 1, sy, '淼'); const r = g.castOk(sx + 1, sy); paint(sx + 1, sy, '水'); return r; })(), g.msgText);
    // 雷雨天拿竿招雷
    for (let dx = 1; dx <= 3; dx++) paint(sx + dx, sy, '湖'); p.sel = rodAt(); await press('KeyF', 20); const castOn = !!g.fishing;
    w.time = 120 * D + D * 0.5; w.rainUntil = w.time + 100; w.wx = 'thunder'; g.bolts = []; g.boltT = 0; U.trueRand = () => 0.1; g.weatherTick(0.01); U.trueRand = tr;
    const boltOnMe = g.bolts.some(b => b.x === p.x && b.y === p.y); g.bolts = []; w.rainUntil = 0; g.fishing = null;
    ok('v0.9.17: holding a cast rod in a thunderstorm draws the lightning onto you', castOn && boltOnMe, [castOn, boltOnMe]);
    // 一頓
    p.bag = [{ n: '鰼鰼魚', c: 1 }, { n: '烤鰼鰼魚', c: 1 }, { n: '烤文鰩魚', c: 1 }]; p.meal = null; p.sel = 0; const f0 = p.food = 40;
    g.useItem(); const raw = p.food === f0 + 10 && !g.mealOn();
    p.sel = 0; g.useItem(); const k1 = g.kindMult('灼') / g.xuanK(), m1 = g.mealOn('鰼鰼');
    p.fearT = 3; p.confuseT = 2; p.sel = 0; g.useItem(); const m2 = g.mealOn('文鰩') && !g.mealOn('鰼鰼') && p.fearT === 0 && p.confuseT === 0 && Math.abs(g.kindMult('灼') / g.xuanK() - 1) < 1e-9;
    ok('v0.9.17: raw fish only fill the belly; the roasted dish gives one meal at a time — 烤鰼鰼魚 cuts 灼 by a quarter, 烤文鰩魚 clears 亂 and 懼 and replaces the earlier meal', raw && m1 && Math.abs(k1 - 0.75) < 1e-9 && m2, [raw, k1, m1, m2]);
    g.updateHUD && g.updateHUD(); await sleep(250);
    ok('v0.9.17: the status bar names the meal in effect', /食 · 烤文鰩魚/.test(document.getElementById('status').textContent));
    ok('v0.9.17: every fish has a roasted dish in the stove table, and every special one a meal', ['何羅魚', '鰼鰼魚', '冉遺魚', '赤鱬', '鯥', '文鰩魚', '陵魚', '大魚'].every(n => G.COOK[n] && G.ITEMS[G.COOK[n].out]) && Object.keys(G.MEALS).every(k => G.ITEMS[G.MEALS[k].dish].food.meal === k));
    w.time = g.player.meal.until + 1; const over = !g.mealOn();
    ok('v0.9.17: a meal lasts a quarter of a day', over);
    p.meal = { k: '鯥', until: U.r4(w.time + 50) }; p.fishLog = { '何羅魚': 2 }; g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
    ok('v0.9.17: the meal and the fish register are saved', sv.player.meal && sv.player.meal.k === '鯥' && sv.player.fishLog['何羅魚'] === 2, sv.player.meal);
    g.renderJournal(); const jt = document.getElementById('journal-body').textContent;
    ok('v0.9.17: the journal\'s 魚譜 quotes the source of a caught fish and only says where to look for the rest; 時令 gives today\'s sunrise and sunset', /魚譜/.test(jt) && /譙水出焉/.test(jt) && /青丘之澤的湖/.test(jt) && /日出約/.test(jt), jt.slice(0, 80));
    // 夜裡深海行船，文鰩魚飛上船
    { let deepX = null; for (let r = 30; r < 400 && !deepX; r++) if (w.raw(r, 0) === '淼' && w.deepSea(r, 0)) deepX = r; const kx = p.x, ky = p.y, ks = p.sailing; p.x = deepX; p.y = 0; p.sailing = true; w.time = 50 * D + D * 0.95; g.flyAcc = 20; U.trueRand = () => 0.01; p.bag = []; g.fishTick(0.01); U.trueRand = tr; const flew = g.count('文鰩魚') === 1; p.sailing = ks; p.x = kx; p.y = ky;
      ok('v0.9.17: sailing the deep sea at night, now and then a 文鰩魚 flies aboard (以夜飛)', flew); }
    for (const [k, v] of saved) { const [x, y] = k.split(',').map(Number); w.set(x, y, v); }
    g.fishing = null; p.bag = keepBag; p.sel = keepSel; p.x = p.rx = keepX; p.y = p.ry = keepY; p.fx = keepFx; p.fy = keepFy; p.meal = keepMeal; p.fishLog = keepLog; g.barSig = ''; g.buildBag();
    w.time = keepT; w.rainUntil = keepRain; w.wx = keepWx; w.nextRainAt = keepNext; p.hp = p.hpMax; p.san = 100; p.sta = p.staMax; }
  // ============ v0.9.18 開局頭十天的雪夜不出魄；深海（淼且離陸地、沙洲十八格）撒得網，垂釣七成五是凡魚 ============
  { const D = XIEYI.DAY, keepT = w.time, keepNext = w.nextRainAt, keepRain = w.rainUntil, keepWx = w.wx, keepDiff = g.diff, keepNG = p.noGhostUntil, tr = U.trueRand;
    w.nextRainAt = 1e12; g.diff = Object.assign({}, keepDiff, { ghost: 9 }); p.noGhostUntil = 0;   // 宗師第九夜起有魄：頭十天裡只有這兩夜碰得上
    w.time = 8 * D + D * 0.97; w.rainUntil = w.time + 200; w.wx = 'snow'; const n9 = g.nightNo(), calm9 = g.snowCalm() && !g.ghostNight();
    w.wx = 'rain'; const rain9 = !g.snowCalm() && g.ghostNight();
    w.time = 10 * D + D * 0.97; w.rainUntil = w.time + 200; w.wx = 'snow'; const snow11 = g.nightNo() === 11 && !g.snowCalm() && g.ghostNight();
    ok('v0.9.18: in the first ten nights a snowy night keeps the 魄 away (every difficulty alike); rain does not, and from night 11 on snow does not either', n9 === 9 && calm9 && rain9 && snow11, [n9, calm9, rain9, snow11]);
    w.time = 9 * D + D * 0.97; w.rainUntil = w.time + 200; w.wx = 'snow'; const gh = g.ents.add('魄', p.x + 5, p.y, { moveT: 99 }); g.ents.update(0.01, g); const fading = gh.fade !== undefined && gh.fade < 1;
    g.ents.update(0.6, g); g.ents.update(0.6, g); const gone = g.ents.list.indexOf(gh) < 0;
    ok('v0.9.18: a 魄 already out melts away once the snow starts in those first ten nights', fading && gone, [gh.fade, gone]);
    g.diff = keepDiff; p.noGhostUntil = keepNG; w.time = keepT; w.rainUntil = keepRain; w.wx = keepWx; w.nextRainAt = keepNext;
    // 深海的判定
    let near = null, deep = null; for (let r = 60; r < 500 && !deep; r++) { if (w.base(r, 0) !== '淼') continue; if (!w.deepSea(r, 0)) { if (!near) near = r; } else deep = r; }
    const landIn = (x, y, R) => { for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= R * R && G.DB[w.base(x + dx, y + dy)].kind !== 'water') return true; return false; };
    ok('v0.9.18: deep sea is 淼 with no land or sandbar (灘) within 18 tiles; a 淼 nearer the shore is the middle layer', !!near && !!deep && landIn(near, 0, 18) && !landIn(deep, 0, 18) && g.fishLayer(near, 0) === 'mid' && g.fishLayer(deep, 0) === 'deep' && G.DB['灘'].kind !== 'water' && window.World.DEEP_R === 18, [near, deep]);
    // 深海垂釣：七成五凡魚、兩成五深海魚
    { let seq = [0.5], i = 0; U.trueRand = () => seq[i++ % seq.length]; const a = g.rollFish(deep, 0, 'deep'); seq = [0.8, 0.0]; i = 0; const b = g.rollFish(deep, 0, 'deep'); seq = [0.74, 0.0]; i = 0; const c = g.rollFish(deep, 0, 'deep'); U.trueRand = tr;
      ok('v0.9.18: on deep sea three bites in four are a plain 魚 (shallow-water fish), one in four a deep-sea fish', a.n === '魚' && c.n === '魚' && b.n !== '魚' && b.layer === 'deep', [a.n, b.n, c.n]); }
    { const kx = p.x, ky = p.y, kfx = p.fx, kfy = p.fy, ks = p.sailing, kb = p.bag, ksel = p.sel; p.x = deep - 1; p.y = 0; p.fx = 1; p.fy = 0; p.sailing = true; p.bag = [{ n: '漁網', c: 1 }]; p.sel = 0;
      const fishC = g.ents.add('魚', deep, 0, { moveT: 99 }); const f0 = g.count('魚'); g.castNet && g.castNet(g.held()); const got = g.count('魚') - f0; g.ents.list = g.ents.list.filter(e => e !== fishC);
      p.x = kx; p.y = ky; p.fx = kfx; p.fy = kfy; p.sailing = ks; p.bag = kb; p.sel = ksel; g.barSig = ''; g.buildBag();
      ok('v0.9.18: a net cast from a boat over the deep sea brings up the shallow-water fish swimming there', g.castOk(deep, 0) && got === 1, got); }
  }
  // ============ v0.9.18 五穀：野生的苗田、下種、照節氣長、收割、地力、雀與獸害、籬與扉；釜甑、一頓與調和 ============
  { const C = window.CAL, D = XIEYI.DAY, keepT = w.time, keepBag = p.bag, keepSel = p.sel, keepX = p.x, keepY = p.y, keepFx = p.fx, keepFy = p.fy, keepMeal = p.meal, keepTool = p.tool, tr = U.trueRand, keepNext = w.nextRainAt, keepRain = w.rainUntil;
    w.rainUntil = 0; w.nextRainAt = 1e12; p.poisonT = 0; p.fearT = 0; p.confuseT = 0; p.chokeT = 0; g.fishing = null; g.action = null;
    const termDay = (k) => { for (let d = 0; d < 360; d++) if (C.term(d).k === k) return d; };
    const at = (k, fr) => { w.time = termDay(k) * D + D * (fr === undefined ? 0.5 : fr); };
    const tick = () => { w.cropDay = -1; w.cropTick(); };   // 測試裡時間會往回撥：每回都當換了一日
    const saved = new Map(), keepCell = (x, y) => { const k = x + ',' + y; if (!saved.has(k)) saved.set(k, w.diff.has(k) ? w.diff.get(k) : null); };
    const paint = (x, y, ch) => { keepCell(x, y); w.set(x, y, ch); };
    const ox = keepX + 3, oy = keepY + 3;   // 試驗田：人站在 (ox, oy)，面向東邊那格
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 6; dx++) paint(ox + dx, oy + dy, '草');
    g.ents.list = g.ents.list.filter(e => U.cheb(e.x, e.y, ox, oy) > 14);
    const stand = (x, y, fx, fy) => { p.x = p.rx = x; p.y = p.ry = y; p.fx = fx; p.fy = fy; g.ents.px = x; g.ents.py = y; };
    U.trueRand = () => 0.99;   // 雀先不啄
    // 野生的苗田：照節氣輪苗、秀、熟、遺穗
    const wg = (k, term) => { at(term); w.wildDay = -1; return w.wildGlyph(k); };
    ok('v0.9.18: wild fields follow the calendar — at 立春 wild 麥 is still 苗 (winter wheat) and the others are 穗 left from last year; 麥 heads at 立夏 and ripens at 小滿 (麥秋至); 黍 ripens at 處暑, 稻 at 秋分', wg('麥', 0) === '苗' && wg('黍', 0) === '穗' && wg('稻', 0) === '穗' && wg('麥', 6) === '秀' && wg('麥', 7) === '麥' && wg('黍', 13) === '黍' && wg('稻', 15) === '稻' && wg('菽', 14) === '菽' && wg('稷', 5) === '苗', [wg('麥', 0), wg('黍', 0), wg('麥', 7), wg('黍', 13)]);
    let wild = null, wildN = 0, wetOk = true; for (let y = -120; y <= 120; y++) for (let x = -120; x <= 120; x++) { if (!w.isWild(x, y)) continue; wildN++; const k = w.cropKind(x, y); if (k === '稻') { let wet = false; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (G.DB[w.base(x + a, y + b)].kind === 'water') wet = true; if (!wet) wetOk = false; } if (!wild && k !== '麥' && U.cheb(x, y, keepX, keepY) > 8) wild = { x, y, k }; }
    ok('v0.9.18: the home island has wild fields on its natural 田 (patches of one grain each), and wild 稻 only grows within two tiles of water', wildN > 20 && !!wild && wetOk, [wildN, wild]);
    at(0); w.wildDay = -1;
    { keepCell(wild.x - 1, wild.y); keepCell(wild.x, wild.y); w.set(wild.x - 1, wild.y, '草'); stand(wild.x - 1, wild.y, 1, 0); p.bag = []; p.sel = 0; const g0 = g.count(wild.k), was = w.get(wild.x, wild.y);
      g.pressGather(); const a = g.action; if (a) g.finishReap(a); const got = g.count(wild.k) - g0;
      w.time += 40 * D; const stays = w.get(wild.x, wild.y) === '田';
      ok('v0.9.18: at 立春 a wild field shows 穗 (遺穗); E gleans one grain of it and leaves a plain 田 that does not grow back by itself', was === '穗' && got === 1 && stays, [was, got, w.get(wild.x, wild.y)]); }
    at(0);
    // 下種
    const fx = ox + 1, fy = oy; paint(fx, fy, '田'); stand(ox, oy, 1, 0); p.bag = [{ n: '黍', c: 5 }, { n: '麥', c: 2 }, { n: '稻', c: 3 }, { n: '菽', c: 3 }, { n: '灰', c: 2 }]; g.barSig = '';
    hold('黍'); at(0); g.msgText = ''; g.pressPlace(); const early = w.get(fx, fy) === '田' && /清明/.test(g.msgText);
    at(4); hold('黍'); g.pressPlace(); const sown = w.get(fx, fy) === '苗' && w.crops.get(fx + ',' + fy) && w.crops.get(fx + ',' + fy).c === '黍' && g.count('黍') === 4 && w.fertOf(fx, fy) === 2;
    ok('v0.9.18: grain is sown by its season — 黍 at 立春 is refused (清明 to 小暑), at 清明 F sows it: the 田 becomes 苗, a hoed field starts at 地力 2', early && sown, [early, sown, g.msgText]);
    const t0 = w.time; w.time = t0 + 15 * D; tick(); const heading = w.get(fx, fy) === '秀';
    w.time = t0 + 27 * D; tick(); const ripe = w.get(fx, fy) === '黍' && w.crops.get(fx + ',' + fy).rt > 0;
    g.pressGather(); const ra = g.action; const unripeMsg = !!ra; if (ra) g.finishReap(ra);
    ok('v0.9.18: planted 黍 heads (秀) after about half its 26 days and ripens on day 26; E reaps two grains and a bundle of straw, and the field loses one 地力', heading && ripe && g.count('黍') === 6 && g.count('草') === 1 && w.get(fx, fy) === '田' && w.fertOf(fx, fy) === 1, [heading, ripe, g.count('黍'), g.count('草'), w.fertOf(fx, fy)]);
    const tH = w.time; w.time = tH + 15 * D; const f15 = w.fertOf(fx, fy); w.time = tH + 31 * D; const f30 = w.fertOf(fx, fy); w.time = tH + 90 * D; const f90 = w.fertOf(fx, fy); w.time = tH;
    ok('v0.9.18: a field left fallow regains one 地力 every fifteen days, up to three', f15 === 2 && f30 === 3 && f90 === 3, [f15, f30, f90]);
    at(8); w.setFert(fx, fy, 1, false); hold('稻'); g.msgText = ''; g.pressPlace(); const noWater = w.get(fx, fy) === '田' && /水/.test(g.msgText);
    paint(fx, fy + 1, '水'); g.msgText = ''; g.pressPlace(); const lowFert = w.get(fx, fy) === '田' && /地力/.test(g.msgText);
    hold('灰'); g.pressPlace(); const ashed = w.fertOf(fx, fy) === 2 && g.count('灰') === 1;
    hold('稻'); g.pressPlace(); const rice = w.get(fx, fy) === '苗' && w.crops.get(fx + ',' + fy).c === '稻';
    ok('v0.9.18: 稻 needs water beside the field and 地力 2; a handful of 草木灰 raises 地力 by one', noWater && lowFert && ashed && rice, [noWater, lowFert, ashed, rice]);
    // 雀與稻草人
    const tR = w.time, keepPL = w.peckLive; w.time = tR + 20 * D; U.trueRand = () => 0.01; tick(); const nearSkip = !w.crops.get(fx + ',' + fy).pk;   // v0.9.21：人在二十四格內，換日不另算（看得見的雀自己來啄）
    w.peckLive = () => false; w.time += D; tick(); const pecked = w.crops.get(fx + ',' + fy).pk === 1;   // 人不在附近的田照換日算
    w.addScarecrow(fx + 3, fy); w.time += D; tick(); const guarded = w.crops.get(fx + ',' + fy).pk === 1; U.trueRand = () => 0.99; w.peckLive = keepPL;
    w.time = tR + 32 * D; tick(); g.pressGather(); if (g.action) g.finishReap(g.action);
    ok('v0.9.18: once it heads, sparrows peck an unguarded field (one handful less at harvest); a 稻草人 nearby keeps them off', pecked && guarded && g.count('稻') === 3, [pecked, guarded, g.count('稻')]);
    ok('v0.9.21: a field within 24 tiles of you is not pecked at the turn of the day (the sparrows you can see do it, and you can shoo them)', nearSkip, nearSkip);
    keepCell(fx + 3, fy); w.set(fx + 3, fy, '草'); w.scarecrows.clear();
    // 菽肥田、熟過頭落穗
    at(6); w.setFert(fx, fy, 1, false); hold('菽'); g.pressPlace(); const tB = w.time; w.time = tB + 24 * D; tick(); g.pressGather(); if (g.action) g.finishReap(g.action); const bean = w.fertOf(fx, fy) === 2;
    at(6); hold('菽'); g.pressPlace(); const tS = w.time; w.time = tS + 24 * D; tick(); w.time = tS + 40 * D; tick(); const shed = w.get(fx, fy) === '穗'; const b0 = g.count('菽'); g.pressGather(); if (g.action) g.finishReap(g.action);
    ok('v0.9.18: 菽 gives the field one 地力 back when reaped; left ripe fifteen days it sheds (穗), and only one grain can be gleaned', bean && shed && g.count('菽') === b0 + 1, [bean, shed, g.count('菽') - b0]);
    // 霜降凍死、麥過冬
    w.time = (termDay(17) - 1) * D + D * 0.95; w.plant(fx, fy, '黍'); paint(fx, fy - 1, '田'); w.plant(fx, fy - 1, '麥'); w.time += 2 * D; tick(); const froze = w.get(fx, fy) === '田' && !w.crops.has(fx + ',' + fy) && w.get(fx, fy - 1) === '苗';
    const tW = w.time; let wheatHead = false, wheatRipe = false; for (let n = 1; n < 260 && !wheatRipe; n++) { w.time = tW + n * D; tick(); if (w.get(fx, fy - 1) === '秀' && C.term(w.dayIdx()).k === 6) wheatHead = true; if (w.get(fx, fy - 1) === '麥') wheatRipe = C.term(w.dayIdx()).k === 7; }
    ok('v0.9.18: at 霜降 unripe crops die of frost (麥 does not); winter wheat heads at 立夏 and ripens at 小滿 the next year', froze && wheatHead && wheatRipe, [froze, wheatHead, wheatRipe]);
    w.endCrop(fx, fy - 1, 0); w.set(fx, fy - 1, '草');
    // 鹿啃田；籬與扉
    at(5); paint(fx, fy, '田'); w.plant(fx, fy, '稷'); const deer = g.ents.add('鹿', fx, fy, { moveT: 99, calm: 99 }); U.trueRand = () => 0; g.ents.update(0.2, g); U.trueRand = () => 0.99; const grazed = w.get(fx, fy) === '田' && !w.crops.has(fx + ',' + fy); g.ents.remove(deer);
    ok('v0.9.18: a deer standing in the field eats the crop', grazed);
    const cx = ox + 3, cy = oy; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === 2) paint(cx + dx, cy + dy, dx === -2 && dy === 0 ? '扉' : '籬');
    const fenced = w.fenced(cx, cy), noSpawn = !g.ents.habitat('鹿', cx, cy), beastOut = !g.ents.canStand('鹿', cx + 2, cy) && !g.ents.canStand('鹿', cx - 2, cy), manIn = g.pass(cx - 2, cy) && !g.pass(cx + 2, cy);
    const notRoom = w.passable(cx + 2, cy) && !w.smallHouse(cx, cy) && !g.ents.world.sheltered(cx, cy, '鹿') && !G.DB['籬'].opaque && w.clear(cx - 4, cy, cx + 4, cy);
    paint(cx + 2, cy, '草'); w.fenceCache.clear(); const open = !w.fenced(cx, cy) && g.ents.habitat('鹿', cx, cy);
    ok('v0.9.18: a ring of 籬 with a 扉 keeps beasts out (and none spawn inside); you walk through the 扉 but not the 籬; it lets light and sight through and does not count as a house; break the ring and beasts may come back', fenced && noSpawn && beastOut && manIn && notRoom && open, [fenced, noSpawn, beastOut, manIn, notRoom, open]);
    paint(cx + 2, cy, '籬'); const ram1 = g.ents.rammable(cx + 2, cy), h1 = w.hitWall(cx + 2, cy), h2 = w.hitWall(cx + 2, cy);
    ok('v0.9.18: a bull rams a 籬 and breaks it in two blows', ram1 && h1 === 'hit' && h2 === 'broken', [ram1, h1, h2]);
    ok('v0.9.18: 籬（木一麻一，兩段）、扉、釜（鐵二）、甑（鐵一竹二） are on the craft list', ['fence', 'gate', 'fu', 'zeng'].every(id => G.RECIPES.find(r => r.id === id)) && G.RECIPES.find(r => r.id === 'fence').n === 2 && G.RECIPES.find(r => r.id === 'fu').cat === '食藥' && G.RECIPES.find(r => r.id === 'fence').cat === '居所');
    // 灰從焦土取
    paint(fx, fy, '灰'); stand(ox, oy, 1, 0); p.bag = []; g.pressGather(); if (g.action) { g.action.t = 99; g.updateAction(0.01); } const ash = g.count('灰') === 1 && w.get(fx, fy) === '土';
    ok('v0.9.18: burnt ground (灰) gives a handful of 草木灰', ash, [g.count('灰'), w.get(fx, fy)]);
    // 釜甑
    paint(fx, fy, '灶'); w.addFuel(fx, fy, 300); p.bag = [{ n: '釜', c: 1 }, { n: '稷', c: 2 }, { n: '稻', c: 2 }, { n: '淡水瓶', c: 2 }]; g.barSig = ''; g.openStove({ x: fx, y: fy });
    const potBtns = [...document.querySelectorAll('#stove-cook button[data-pot]')].map(b => b.dataset.pot + (b.disabled ? '×' : '✓'));
    const zengNo = !g.stovePot('稻飯') && /甑/.test(g.msgText); const congee = g.stovePot('稷粥') && g.count('稷粥') === 2 && g.count('玻璃瓶') === 1 && g.count('稷') === 0;
    p.bag.push({ n: '甑', c: 1 }); const rice2 = g.stovePot('稻飯') && g.count('稻飯') === 2; g.closeStove();
    ok('v0.9.18: with a 釜 in the bag the stove has a 釜甑 column — two grains and a bottle of fresh water make two servings and the empty bottle comes back; steaming needs the 甑 as well', potBtns.includes('稷粥✓') && potBtns.includes('稻飯×') && zengNo && congee && rice2, [potBtns, zengNo, congee, rice2, g.msgText]);
    // 一頓與調和
    p.meal = null; p.sideAt = undefined; p.bag = [{ n: '麥餅', c: 1 }, { n: '黍糕', c: 1 }, { n: '稷粥', c: 1 }, { n: '豆羹', c: 1 }, { n: '稻飯', c: 3 }, { n: '魚羹', c: 2 }, { n: '烤魚', c: 1 }, { n: '黍', c: 1 }];
    const eat = (n) => { p.sel = p.bag.findIndex(s => s.n === n); g.useItem(); };
    p.food = 40; eat('黍'); const raw = p.food === 44 && !g.mealOn();
    eat('麥餅'); const wheat = Math.abs(g.workDrain() / g.ironDrain() - 0.75) < 1e-9;
    eat('黍糕'); const millet = Math.abs(g.kindMult('心') / (g.baseTaken() * (p.zhu ? 0.75 : 1) * g.xuanK()) - 0.75) < 1e-9;
    eat('稷粥'); const f1 = (p.food = 50, g.updateStats(1), 50 - p.food); p.meal = null; const f2 = (p.food = 50, g.updateStats(1), 50 - p.food); const sorghum = Math.abs(f1 / f2 - 0.75) < 0.02;
    ok('v0.9.18: raw grain only fills a little; each grain dish gives its own meal — 麥餅 work costs ×0.75, 黍糕 心 ×0.75, 稷粥 hunger ×0.75 (one meal at a time)', raw && wheat && millet && sorghum, [raw, wheat, millet, sorghum, f1, f2]);
    g.msgText = ''; p.meal = null; p.sideAt = undefined; eat('稻飯'); const u0 = p.meal.until - w.time; eat('魚羹'); const u1 = p.meal.until - w.time; eat('魚羹'); const u2 = p.meal.until - w.time;
    p.meal = null; eat('烤魚'); w.time += D / 20; eat('稻飯'); const u3 = p.meal.until - w.time;
    p.meal = null; p.sideAt = U.r4(w.time - D / 6); eat('稻飯'); const u4 = p.meal.until - w.time;
    ok('v0.9.18: 調和 — 稻飯 then 魚羹 within one 時辰 makes that meal last half again (only once); fish first then rice works too; two 時辰 apart it does not (飯稻羹魚)', Math.abs(u0 - D / 4) < 0.01 && Math.abs(u1 - D * 3 / 8) < 0.01 && Math.abs(u2 - u1) < 0.01 && Math.abs(u3 - D * 3 / 8) < 0.01 && Math.abs(u4 - D / 4) < 0.01 && p.meal.k === '稻', [u0, u1, u2, u3, u4].map(v => +(v / D).toFixed(3)));
    ok('v0.9.18: every grain dish and its meal line up in the tables (麥餅、黍糕、稷粥、稻飯、豆羹)', ['麥', '黍', '稷', '稻', '菽'].every(k => G.MEALS[k] && G.MEALS[k].grain && G.ITEMS[G.MEALS[k].dish].food.meal === k && G.POT[G.MEALS[k].dish] && G.CROPS[k]));
    // 存檔
    at(4); paint(fx, fy, '田'); w.plant(fx, fy, '黍'); w.crops.get(fx + ',' + fy).pk = 1; const w2 = new window.World(w.seed); w2.restore(JSON.parse(JSON.stringify(w.serialize())));
    const r2 = w2.crops.get(fx + ',' + fy), f2s = w2.fert.get(fx + ',' + fy);
    ok('v0.9.18: planted crops and 地力 are saved and read back', !!r2 && r2.c === '黍' && r2.pk === 1 && r2.f === w.crops.get(fx + ',' + fy).f && !!f2s && f2s.b === 1 && w2.get(fx, fy) === '苗', [r2, f2s]);
    // 收尾
    for (const [k, v] of saved) { if (v === null) w.diff.delete(k); else w.diff.set(k, v); w.crops.delete(k); w.fert.delete(k); }
    w.ver++; w.roomCache.clear(); w.houseCache.clear(); w.fenceCache.clear(); w.wildDay = -1;
    U.trueRand = tr; p.bag = keepBag; p.sel = keepSel; p.tool = keepTool; p.meal = keepMeal; stand(keepX, keepY, keepFx, keepFy); g.barSig = ''; g.buildBag();
    w.time = keepT; w.cropDay = -1; w.rainUntil = keepRain; w.nextRainAt = keepNext; p.food = 90; p.sta = p.staMax; }
  // ============ v0.9.19 五穀補完：野生苗田照地域、新穀陳穀、服了只容十五頓、狸與田鼠、蝗、豉與黍酒 ============
  { const C = window.CAL, D = XIEYI.DAY, keepT = w.time, keepBag = p.bag, keepSel = p.sel, keepX = p.x, keepY = p.y, keepFx = p.fx, keepFy = p.fy, keepMeal = p.meal, keepN = p.mealN, keepHard = p.hardOnly, tr = U.trueRand, keepNext = w.nextRainAt, keepRain = w.rainUntil;
    w.rainUntil = 0; w.nextRainAt = 1e12; p.poisonT = 0; p.fearT = 0; p.confuseT = 0; p.chokeT = 0; g.fishing = null; g.action = null;
    const termDay = (k) => { for (let d = 0; d < 360; d++) if (C.term(d).k === k) return d; };
    const at = (k, fr) => { w.time = termDay(k) * D + D * (fr === undefined ? 0.5 : fr); };
    const tick = () => { w.cropDay = -1; w.cropTick(); };
    const saved = new Map(), keepCell = (x, y) => { const k = x + ',' + y; if (!saved.has(k)) saved.set(k, w.diff.has(k) ? w.diff.get(k) : null); };
    const paint = (x, y, ch) => { keepCell(x, y); w.set(x, y, ch); };
    const stand = (x, y, fx, fy) => { p.x = p.rx = x; p.y = p.ry = y; p.fx = fx; p.fy = fy; g.ents.px = x; g.ents.py = y; };
    const ox = keepX + 3, oy = keepY + 3;
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 20; dx++) paint(ox + dx, oy + dy, '草');
    g.ents.list = g.ents.list.filter(e => U.cheb(e.x, e.y, ox, oy) > 30);
    U.trueRand = () => 0.99;
    // 野生苗田照地域
    { const seed = w.seed, byKind = {}; let homeGrass = 0, homeField = 0, odd = [];
      for (let y = -760; y <= 760; y += 9) for (let x = -760; x <= 760; x += 9) {
        const W = G.WILD_CELL, px = Math.floor(x / W) * W + (W >> 1), py = Math.floor(y / W) * W + (W >> 1);   // 一片照它中心那格的地域
        const inHome = Math.max(Math.abs(px), Math.abs(py)) <= G.HOME_BOX, kind = inHome ? 'home' : G.regionAt(px, py, seed).kind;
        const a = G.wildCrop(x, y, seed, '草'), b = G.wildCrop(x, y, seed, '田');
        if (a) { (byKind[kind] = byKind[kind] || new Set()).add('草' + a); if (inHome) homeGrass++; if (!(kind === '川' && '稻菽'.includes(a)) && !(kind === '漠' && '黍稷'.includes(a))) odd.push([x, y, kind, '草', a]); }
        if (b) { (byKind[kind] = byKind[kind] || new Set()).add('田' + b); if (inHome) homeField++; if (kind === '青' && !G.WILD_MIX['青'].some(([k]) => k === b)) odd.push([x, y, kind, '田', b]); } }
      const ks = (k) => [...(byKind[k] || [])].sort().join('');
      ok('v0.9.19: wild fields follow the land — 川 grows wild 稻 and 菽 on its grass, 漠 grows wild 黍 and 稷 on its grass (no other grass carries grain); natural 田 carries the five grains, 青 weighted to 麥', !odd.length && homeGrass === 0 && homeField > 0 && ks('川').replace(/田./g, '') === '草稻草菽' && ks('漠').replace(/田./g, '') === '草稷草黍' && !/草/.test(ks('青') + ks('火') + ks('雪') + ks('home')) && /田麥/.test(ks('青')), { odd: odd.slice(0, 3), 川: ks('川'), 漠: ks('漠'), 青: ks('青'), home: ks('home') }); }
    // 新穀陳穀
    { at(4); p.bag = []; p.sel = 0; g.barSig = ''; g.addItem('黍', 2); const d0 = g.day(); w.time += 200 * D; g.addItem('黍', 2); const s = p.bag.find(x => x.n === '黍');
      const note = g.grainNote(s), ages = g.fruitDays(s).map(d => g.day() - d);
      const fx = ox + 1, fy = oy; paint(fx, fy, '灶'); w.addFuel(fx, fy, 300); p.bag.push({ n: '釜', c: 1 }, { n: '甑', c: 1 }, { n: '淡水瓶', c: 2 }); g.openStove({ x: fx, y: fy });
      const m1 = g.stovePot('黍糕'), q1 = (p.bag.find(x => x.n === '黍糕') || {}).q, m2 = g.stovePot('黍糕'); const cakes = p.bag.filter(x => x.n === '黍糕').map(x => x.q + x.c).sort().join(','); g.closeStove();
      ok('v0.9.19: grain remembers when it was reaped — two old (200 days) and two new handfuls in one stack; the pot uses the oldest first, so the first 黍糕 is 陳 and the second 新, kept as separate stacks', d0 > 0 && ages.join() === '200,200,0,0' && /陳/.test(note) && m1 && m2 && q1 === 'old' && cakes === 'new2,old2', { ages, note, cakes });
      p.meal = null; p.sideAt = undefined; p.hardOnly = false; const eatQ = (q) => { p.sel = p.bag.findIndex(x => x.n === '黍糕' && x.q === q); g.useItem(); };
      eatQ('old'); const cOld = p.meal.cut, kOld = g.mealK('黍'); eatQ('new'); const cNew = p.meal.cut;
      ok('v0.9.19: a dish of 陳穀 cuts only 一成五 (×0.85), one of 新穀 cuts 三成 (×0.7); ordinary dishes stay at ×0.75', cOld === 0.85 && kOld === 0.85 && cNew === 0.7 && G.MEAL_CUT === 0.75, [cOld, kOld, cNew]); }
    // 服了只容十五頓增益
    { p.hardOnly = true; const keepB = p.bosses, keepAz = [p.azure, p.bai, p.zhu]; p.bosses = {}; p.azure = p.bai = p.zhu = false; p.mealN = 15; p.meal = null; p.bag = [{ n: '麥餅', c: 2 }]; p.sel = 0; g.mealArm = null; g.barSig = '';
      const alive0 = g.fuAlive(); g.useItem(); const armed = g.count('麥餅') === 2 && /十五/.test(g.msgText); g.useItem(); const ate = g.count('麥餅') === 1 && p.mealN === 16 && !g.fuAlive();
      const tease = /十五頓/.test(g.teaseHtml());
      ok('v0.9.19: 「服了？服了！」 allows at most fifteen buff meals — the sixteenth asks first (press twice), then the hidden ending is out of reach; the achievement page lists the condition', alive0 && armed && ate && tease, [alive0, armed, ate, tease, g.msgText]);
      p.bosses = keepB; [p.azure, p.bai, p.zhu] = keepAz; }
    p.hardOnly = keepHard; p.mealN = keepN;
    // 狸與田鼠
    { at(5); const fx = ox + 4, fy = oy; paint(fx, fy, '田'); w.plant(fx, fy, '稷'); const far = [ox + 19, oy]; paint(far[0], far[1], '田'); w.plant(far[0], far[1], '稷');
      const cat = g.ents.add('狸', ox + 1, oy - 3, { moveT: 99 }); stand(ox, oy - 3, 1, 0); p.bag = [{ n: '魚', c: 3 }]; p.sel = 0; g.barSig = '';
      const wildHab = g.ents.habitat('狸', ox, oy) === false && G.DB['狸'].hp === 40;
      U.trueRand = () => 0.99; g.pressPlace(); const refused = !cat.tame && g.count('魚') === 2;
      U.trueRand = () => 0; g.pressPlace(); const tamed = cat.tame && !cat.home && g.count('魚') === 1;
      cat.x = cat.rx = fx - 1; cat.y = cat.ry = fy; cat.moveT = 0; g.ents.update(0.05, g); const settled = !!cat.home && w.cats.size === 1 && w.catNear(fx, fy) && !w.catNear(far[0], far[1]);
      const t0 = w.time; w.time = t0 + 20 * D; U.trueRand = () => 0.01; tick(); U.trueRand = () => 0.99;
      const rNear = w.crops.get(fx + ',' + fy), rFar = w.crops.get(far[0] + ',' + far[1]);
      ok('v0.9.19: a wild 狸 takes a thrown fish but follows only half the time (true random); tamed, it follows, and next to your own field it settles and guards twelve tiles — 田鼠 steal from the far field, not the guarded one (籬 and 稻草人 do not stop them)', wildHab !== undefined && refused && tamed && settled && rNear.ms === 0 && rFar.ms >= 1, [refused, tamed, settled, rNear.ms, rFar.ms]);
      w.time = t0 + 28 * D; tick(); stand(far[0] - 1, far[1], 1, 0); p.bag = []; const st0 = g.count('稷'); g.pressGather(); if (g.action) g.finishReap(g.action);
      ok('v0.9.19: each theft costs one handful at harvest and the message says 鼠偷去', g.count('稷') === Math.max(1, 2 + (rFar.f >= 3 ? 1 : 0) - (rFar.pk || 0) - rFar.ms) - st0 + st0 && /鼠偷去/.test(g.msgText), [g.count('稷'), rFar, g.msgText]);
      const w2 = new window.World(w.seed); w2.restore(JSON.parse(JSON.stringify(w.serialize())));
      ok('v0.9.19: guard cats and stolen handfuls are saved and read back; a settled cat leaves the entity list when you are far and comes back near its home', w2.cats.size === 1 && [...w2.cats.values()][0].x === cat.x && w2.crops.get(fx + ',' + fy).ms === 0 && g.ents.serialize().every(s => s.t !== '狸'), [...w2.cats.values()]);
      const hx = cat.x, hy = cat.y; g.ents.remove(cat); stand(hx - 6, hy, 1, 0); g.ents.spawnAcc = 2; g.ents.update(0.01, g); const back = g.ents.list.find(e => e.type === '狸' && e.home === hx + ',' + hy);
      ok('v0.9.19: a guarding cat that left the entity list comes back near its home when you are within forty tiles', !!back && U.cheb(back.x, back.y, hx, hy) <= 3, back && [back.x - hx, back.y - hy]);
      const cat2 = back || cat; stand(cat2.x - 1, cat2.y, 1, 0); p.bag = [{ n: '魚', c: 1 }]; p.sel = 0; g.pressPlace(); const follows = cat2.tame && !cat2.home && w.cats.size === 0 && g.ents.serialize().some(s => s.t === '狸' && s.tame);
      ok('v0.9.19: feed a guarding cat and it leaves the field to follow you (and a following cat is saved with you)', follows, [cat2.home, w.cats.size]);
      g.ents.remove(cat2); g.ents.remove(cat); w.cats.clear(); w.endCrop(fx, fy, 0); w.endCrop(far[0], far[1], 0); }
    // 蝗
    { at(11); const cells = []; for (let i = 0; i < 8; i++) { const x = ox + 2 + i, y = oy + 2; paint(x, y, '田'); w.plant(x, y, '黍'); cells.push([x, y]); }
      paint(ox + 2, oy + 3, '燈'); U.trueRand = () => 0; g.msgText = ''; tick(); const L = w.locust; U.trueRand = () => 0.99;
      const warned = !!L && L.at === (w.dayIdx() + 1) * D && cells.some(([x, y]) => x === L.x && y === L.y);
      L.x = ox + 6; L.y = oy + 2; w.time = L.at + 1; tick();
      const left = cells.filter(([x, y]) => w.crops.has(x + ',' + y)).map(([x]) => x - ox);
      const lit = cells.filter(([x, y]) => w.lightNear(x, y, 6)).map(([x]) => x - ox);
      ok('v0.9.19: in high summer (小暑–處暑) with six or more fields of your own, a locust swarm is announced a day ahead; it lands at midnight and eats the fields within eight tiles except those within six of a lamp or fire (秉畀炎火)', warned && !w.locust && left.length > 0 && left.length < cells.length && left.join() === lit.join(), { warned, left, lit });
      for (const [x, y] of cells) w.endCrop(x, y, 0); w.locust = null; }
    // 豉與黍酒
    { const fx = ox + 1, fy = oy; p.bag = [{ n: '釜', c: 1 }, { n: '菽', c: 2 }, { n: '海水瓶', c: 1 }, { n: '黍', c: 3 }, { n: '淡水瓶', c: 1 }]; p.sel = 0; g.barSig = ''; g.openStove({ x: fx, y: fy });
      const chi = g.stovePot('豉') && g.count('豉') === 2 && g.count('玻璃瓶') === 1 && !p.bag.find(x => x.n === '豉').q;
      const wine = g.stovePot('黍酒') && g.count('黍酒') === 1 && g.count('玻璃瓶') === 1 && g.count('淡水瓶') === 0; g.closeStove();
      p.warm = 50; p.san = 50; p.meal = null; p.sel = p.bag.findIndex(x => x.n === '黍酒'); const n0 = p.mealN || 0; g.useItem(); const drank = p.warm === 62 && p.san > 50 && g.count('玻璃瓶') === 2 && !g.mealOn() && (p.mealN || 0) === n0;
      p.sideAt = undefined; p.sel = p.bag.findIndex(x => x.n === '豉'); g.useItem(); const side = p.sideAt === U.r4(w.time);
      ok('v0.9.19: in the 釜, two 菽 and a bottle of sea water make two 豉 (bottle back) — a side dish for 調和; three 黍 and a bottle of fresh water brew a 黍酒 that keeps its bottle until drunk (飽、愜意、暖, not a buff meal)', chi && wine && drank && side, [chi, wine, drank, side]); }
    // 收尾
    for (const [k, v] of saved) { if (v === null) w.diff.delete(k); else w.diff.set(k, v); w.crops.delete(k); w.fert.delete(k); }
    w.ver++; w.roomCache.clear(); w.houseCache.clear(); w.fenceCache.clear(); w.wildDay = -1; w.burn.clear && 0;
    U.trueRand = tr; p.bag = keepBag; p.sel = keepSel; p.meal = keepMeal; stand(keepX, keepY, keepFx, keepFy); g.barSig = ''; g.buildBag();
    w.time = keepT; w.cropDay = -1; w.rainUntil = keepRain; w.nextRainAt = keepNext; p.food = 90; p.sta = p.staMax; p.warm = 90; p.san = 90; }
  // ============ v0.9.19 農書、教程、物候冊、晴耕雨讀；四珠合玄、閒遊、冰雹、吐槽 ============
  { const C = window.CAL, D = XIEYI.DAY, keepT = w.time, keepBag = p.bag, keepSel = p.sel, keepX = p.x, keepY = p.y, keepTut = p.tut, keepV = p.visits, keepF = p.firsts, keepW = p.wuhou, keepB = p.bosses, keepRed = p.redeemed, keepIdle = p.idle, keepGold = p.gold, tr = U.trueRand, keepRain = w.rainUntil, keepNext = w.nextRainAt, keepWx = w.wx;
    const $ = (id) => document.getElementById(id), key = (code) => window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })), Xfer_open = () => XIEYI.Xfer.isOpen();
    const termDay = (k) => { for (let d = 0; d < 360; d++) if (C.term(d).k === k) return d; };
    const at = (k, fr) => { w.time = termDay(k) * D + D * (fr === undefined ? 0.5 : fr); };
    // 農書
    g.action = null; g.keys.clear(); key('KeyK'); await sleep(60);
    const open1 = !$('nong').classList.contains('hidden') && document.querySelectorAll('#nong-tabs button').length === 4 && /時令/.test($('nong-body').textContent) && /下得了種|不下種/.test($('nong-body').textContent);
    const halted = g.panelOpen && g.panelOpen();
    const pages = []; for (const d of ['Digit2', 'Digit3', 'Digit4']) { key(d); await sleep(30); pages.push($('nong-body').textContent); }
    key('KeyK'); await sleep(30); const closed = $('nong').classList.contains('hidden');
    ok('v0.9.19: the 農書 (K, or the HUD button) opens four pages — 時令 (this term: what to sow, what is ripe, what to guard against), 五穀 (a table of the grains), 料理 (pot dishes, fish, 一頓 and 調和), 物候冊 (seventy-two 候); number keys switch, K closes; the game halts while it is open',
      open1 && halted && /稻/.test(pages[0]) && /地力/.test(pages[0]) && /豉/.test(pages[1]) && /黍酒/.test(pages[1]) && /調和/.test(pages[1]) && /立春/.test(pages[2]) && /獺祭魚|？？/.test(pages[2]) && closed, { open1, halted, closed });
    $('btn-nong').click(); const byBtn = !$('nong').classList.contains('hidden'); $('nong-close').click();
    ok('v0.9.19: the 農書 button sits in the HUD next to 放大地圖', byBtn && $('nong').classList.contains('hidden') && !!document.querySelector('.hudbtns #btn-nong'));
    // 教程：第一次種地蹦出來、可跳過、農書裡可重看
    { at(4); p.tut = {}; const fx = p.x + 1, fy = p.y, keepCell = w.diff.has(fx + ',' + fy) ? w.diff.get(fx + ',' + fy) : null; w.set(fx, fy, '田'); p.fx = 1; p.fy = 0; p.bag = [{ n: '黍', c: 2 }]; p.sel = 0; g.barSig = ''; g.pressPlace();
      const shown = !$('tutor').classList.contains('hidden') && !!g.tutor && /下種/.test($('tutor-title').textContent) && p.tut.farm === 1;
      key('Enter'); await sleep(20); const p2 = g.tutor && g.tutor.i === 1; key('ArrowLeft'); await sleep(20); const back = g.tutor && g.tutor.i === 0;
      key('Escape'); await sleep(20); const skipped = !g.tutor && $('tutor').classList.contains('hidden');
      w.endCrop(fx, fy, 0); w.set(fx, fy, '田'); g.pressPlace(); const once = !g.tutor;
      g.toggleNong('season'); const link = $('nong-tutor'); if (link) link.click(); const again = !!g.tutor; g.closeTutor();
      ok('v0.9.19: the first sowing pops a five-page farming tutorial (→/Enter next, ← back, Esc skips); it shows only once, and the 農書 can show it again', shown && p2 && back && skipped && once && again, { shown, p2, back, skipped, once, again });
      w.endCrop(fx, fy, 0); if (keepCell === null) w.diff.delete(fx + ',' + fy); else w.diff.set(fx + ',' + fy, keepCell); w.ver++; }
    // 物候冊
    { p.wuhou = ''; p.firsts = {}; at(0, 0.2); g.wuhouAcc = 1; g.wuhouTick(0.01); const rec1 = (p.wuhou || '')[0] === '1' && g.wuhouCount() === 1;
      w.time += 6 * D; g.wuhouAcc = 1; g.wuhouTick(0.01); const rec2 = g.wuhouCount() === 2;
      const wuTab = (g.nongTab = 'wuhou', g.wuhouHtml()); const shownName = /東風解凍/.test(wuTab) && /？？/.test(wuTab);
      ok('v0.9.19: the 物候冊 records each 候 you live through (東風解凍, then 蟄蟲始振); unseen ones stay ？？', rec1 && rec2 && shownName, [rec1, rec2, p.wuhou && p.wuhou.slice(0, 4)]); }
    // 來作客的：獺祭魚、玄鳥至、鴻雁來
    { g.visitsOn = true; p.visits = {}; at(1, 0.4); const wx = p.x + 1, wy = p.y; const kc = w.diff.has(wx + ',' + wy) ? w.diff.get(wx + ',' + wy) : null; w.set(wx, wy, '水'); p.bag = []; g.barSig = '';
      const isIn = g.indoors(); g.wuhouAcc = 1; g.wuhouTick(0.01); const otter = p.visits['獺'] === Math.floor(w.dayIdx() / 360) && g.count('魚') === 2;
      g.wuhouAcc = 1; g.wuhouTick(0.01); const otterOnce = g.count('魚') === 2;
      at(14, 0.45); U.trueRand = () => 0; g.wuhouAcc = 1; g.wuhouTick(0.01); U.trueRand = tr; const geese = p.visits['雁'] !== undefined && g.fx.some(f => f.type === 'geese');
      at(3, 0.1); const s0 = p.san = 50; const yan = g.swallowVisit(0.2) > 0 && p.visits['燕'] !== undefined && g.swallowVisit(0.2) === 0 && g.swallowVisit === g.swallowVisit;
      g.visitsOn = false; if (kc === null) w.diff.delete(wx + ',' + wy); else w.diff.set(wx + ',' + wy, kc); w.ver++;
      ok('v0.9.19: visitors — at 雨水初候 by the water an otter lays out fish and leaves you two (once a year); at 白露初候 geese fly over in a line; at 春分 sleeping in a room with windows, swallows nest (愜意); all recorded in the 物候冊', !isIn && otter && otterOnce && geese && yan && /獺祭魚/.test(g.wuhouHtml()), { isIn, otter, otterOnce, geese, yan }); }
    // 晴耕雨讀
    { const keepIn = g.indoors, keepLight = w.lightNear; g.indoors = () => true; w.lightNear = () => true; w.rainUntil = w.time + D / 2; w.wx = 'rain'; p.readRain = undefined; p.san = 50;
      g.toggleNong('season'); const up1 = p.san > 50; g.toggleNong(); const s1 = p.san; g.toggleJournal(); g.toggleJournal(); const once = p.san === s1;
      w.rainUntil = 0; p.readRain = undefined; g.toggleNong('season'); g.toggleNong(); const dry = p.san === s1;
      g.indoors = keepIn; w.lightNear = keepLight;
      ok('v0.9.19: 晴耕雨讀 — on a rainy or snowy day, indoors by a lamp, opening the 農書, the 見聞錄 or a stele gives 愜意 once per rain', up1 && once && dry, [up1, once, dry]); }
    // 四珠合玄
    { const pill = $('jingbeads'); p.bosses = Object.assign({}, keepB); delete p.bosses['共工']; g.courSig = ''; g.hudSig = ''; g.updateHUD(); const before = !pill.classList.contains('merged');
      p.bosses['共工'] = { jing: false, diff: 'normal' }; g.courSig = ''; g.hudSig = ''; g.updateHUD(); const after = pill.classList.contains('merged') && getComputedStyle(pill.querySelector('.xuan')).display !== 'none' && [...pill.querySelectorAll('i')].every(i => getComputedStyle(i).display === 'none') && /玄/.test(pill.title);
      p.gold = true; g.courSig = ''; g.hudSig = ''; g.updateHUD(); const gold = pill.classList.contains('xgold'); p.gold = keepGold; p.bosses = keepB; g.courSig = ''; g.hudSig = ''; g.updateHUD();
      ok('v0.9.19: once 共工 falls, the four beads merge into one 「玄」 (red if all four were won with their scroll, gold for 服了, ink otherwise; the tooltip still lists each bead)', before && after && gold, [before, after, gold]); }
    // 閒遊開關
    { p.redeemed = false; g.togglePause(); const hiddenBefore = $('pause-idle').classList.contains('hidden'); g.togglePause();
      p.redeemed = true; p.idle = {}; g.togglePause(); const btns = [...document.querySelectorAll('#pause-idle button')]; const shown = !$('pause-idle').classList.contains('hidden') && btns.length === 3;
      btns.forEach(b => b.click()); const on = g.idleOn('ghost') && g.idleOn('purse') && g.idleOn('death'); g.togglePause();
      const nn = () => 40; const keepNight = g.nightNo; g.nightNo = nn; const ghost1 = g.ghostSpeed() === 1; g.nightNo = keepNight;
      ok('v0.9.19: 閒遊 — only after 還願 the pause panel shows three switches (魄不再越來越快、荷包不過期、死了不減膽氣), saved with the game', hiddenBefore && shown && on && ghost1 && JSON.parse(JSON.stringify({ i: p.idle })).i.purse === 1, { hiddenBefore, shown, on, ghost1 });
      p.redeemed = keepRed; p.idle = keepIdle; }
    // 冰雹
    { at(9, 0.5); const fx = p.x + 2, fy = p.y; const kc = w.diff.has(fx + ',' + fy) ? w.diff.get(fx + ',' + fy) : null; w.set(fx, fy, '田'); w.plant(fx, fy, '黍');
      w.hailP = 1; w.rainUntil = 0; w.nextRainAt = w.time - 1; w.thunderP = 1e9; U.trueRand = () => 0; let toast = ''; const kt = g.toast; g.toast = (a, b) => { toast = a + b; };
      w.step(p.x, p.y); g.toast = kt; U.trueRand = tr; w.thunderP = 0; w.hailP = 0;
      const started = w.wx === 'thunder' && w.hailing() && /冰雹/.test(toast) && !w.crops.has(fx + ',' + fy);
      const keepHouse = w.smallHouse; w.smallHouse = () => false; const keepDry = w.dryAt; w.dryAt = () => false; const hp0 = p.hp = 80; g.hailAcc = 0; g.weatherTick(2.01); const hit = p.hp < hp0 && /冰雹/.test(g.weatherLabel());
      w.smallHouse = () => true; const hp1 = p.hp; g.weatherTick(4); const safe = p.hp === hp1; w.smallHouse = keepHouse; w.dryAt = keepDry;
      w.time = w.hail.until + 1; const over = !w.hailing();
      w.time = termDay(16) * D; w.rainUntil = 0; w.hailP = 1; w.thunderP = 1e9; w.nextRainAt = w.time - 1; U.trueRand = () => 0; w.step(p.x, p.y); U.trueRand = tr; const notAutumn = !w.hail; w.thunderP = 0; w.hailP = 0;
      w.rainUntil = keepRain; w.nextRainAt = keepNext; w.wx = keepWx; w.hail = null; w.endCrop(fx, fy, 0); if (kc === null) w.diff.delete(fx + ',' + fy); else w.diff.set(fx + ',' + fy, kc); w.ver++;
      ok('v0.9.19: summer hail (立夏–處暑, very rare: a few thunderstorms in a hundred) — it strikes outdoor fields, lamps and scarecrows once, then for one 時辰 hits you outdoors every two seconds (armor helps); a small house keeps it off; never in autumn', started && hit && safe && over && notAutumn, { started, hit, safe, over, notAutumn, toast: toast.slice(0, 30) }); }
    // 吐槽
    { $('btn-say2').click(); await sleep(50); const dlg = Xfer_open(); const area = $('xfer-area').value, help = $('xfer-help').textContent; const btns = [...document.querySelectorAll('#xfer-btns button')].map(b => b.textContent + (b.classList.contains('hidden') ? '×' : ''));
      const paused = g.panelOpen && g.panelOpen(); key('Escape'); await sleep(30); const closed = !Xfer_open();
      ok('v0.9.19: the small 吐槽 button opens a feedback box with the three questions; 留言 (only when the page can open the comment box), 複製, 存成檔案; the game halts while it is open; Esc closes', dlg && /最花時間/.test(area) && /最無聊/.test(area) && /最想多一點/.test(area) && btns.some(b => /複製/.test(b)) && btns.some(b => /存成檔案/.test(b)) && paused && closed && /v\d+\.\d+\.\d+/.test(XIEYI.Say.ctx()), { btns, paused, closed });
      const mu = XIEYI.Say.mailUrl('一、測試\n' + 'x'.repeat(3000)), mb = decodeURIComponent(mu.split('&body=')[1] || '');
      ok('v0.9.39: …and a 寫信 button mails it to hello@stejoy.com (v0.9.40; subject carries the version, body cut to 1800 characters); the help line names the address', btns.some(b => b === '寫信') && mu.indexOf('mailto:hello@stejoy.com?subject=') === 0 && /v\d+\.\d+\.\d+/.test(decodeURIComponent(mu)) && mb.length === 1800 && /^一、測試/.test(mb) && /hello@stejoy\.com/.test(help) && help.indexOf('gambitaura') < 0, { btns, mu: mu.slice(0, 80), n: mb.length }); }
    U.trueRand = tr; p.bag = keepBag; p.sel = keepSel; p.tut = keepTut; p.visits = keepV; p.firsts = keepF; p.wuhou = keepW; g.barSig = ''; g.buildBag();
    w.time = keepT; w.rainUntil = keepRain; w.nextRainAt = keepNext; w.wx = keepWx; p.san = 90; p.hp = Math.max(p.hp, 80); }
  // ============ v0.9.21 鳥改雀；節氣事件；雀看得見、趕得走；冬夜讀書；冬至一夜無魄 ============
  { const C = window.CAL, D = XIEYI.DAY, keepT = w.time, keepV = p.visits, keepX = p.x, keepY = p.y, keepSan = p.san, keepIn = g.indoors, keepLight = w.lightNear, keepNow = U.trueRand, keepList = g.ents.list.slice();
    const termDay = (k, day) => { for (let d = 0; d < 365; d++) { const tm = C.term(d); if (tm.k === k && tm.day === (day || 1)) return d; } };
    const at = (k, day, fr) => { w.time = termDay(k, day) * D + D * (fr === undefined ? 0.5 : fr); g.evC = null; };
    // 鳥改雀
    const caps = g.ents.spawnCaps(false, 1, null), dbOk = !!G.DB['雀'] && !G.DB['鳥'] && /依人小鳥/.test(G.DB['雀'].flavor);
    ok('v0.9.21: the small bird is now 雀 everywhere (字庫、出生上限、提示); 鳥 is gone from the creatures', dbOk && caps['雀'] === 10 && caps['鳥'] === undefined && /雀/.test(document.getElementById('help').textContent), { dbOk, caps });
    // 節氣事件：日子
    const days = (k) => { const out = []; for (let d = 0; d < 365; d++) if (C.events(d)[k]) out.push(C.term(d).name + C.term(d).day + ':' + C.term(d).hou); return out; };
    const sn = days('snake'), nm = days('noMouse'), sp = days('sparrow'), wf = days('wolf'), sh = days('shen'), so = days('solstice'), wi = days('winter');
    ok('v0.9.21: the 節氣事件 fall on their 候 — 驚蟄 first three days, 清明二候, 寒露二候 until 立春, 霜降 first three days, 立冬三候, 冬至 day one, winter 立冬–大寒', sn.join() === '驚蟄1:0,驚蟄2:0,驚蟄3:0' && nm.length >= 4 && nm.every(s => /^清明\d+:1$/.test(s)) && /^寒露\d+:1$/.test(sp[0]) && /^大寒/.test(sp[sp.length - 1]) && wf.join() === '霜降1:0,霜降2:0,霜降3:0' && sh.every(s => /^立冬\d+:2$/.test(s)) && so.join() === '冬至1:0' && /^立冬1/.test(wi[0]) && /^大寒/.test(wi[wi.length - 1]), { sn, nm, sp: [sp[0], sp[sp.length - 1]], wf, sh, so });
    const c1 = g.ents.spawnCaps(false, 1, { snake: true }), c2 = g.ents.spawnCaps(false, 1, { sparrow: true }), c3 = g.ents.spawnCaps(false, 1, { wolf: true }), c4 = g.ents.spawnCaps(true, 1, { wolf: true });
    { let gx = null; for (let r = 1; r < 30 && !gx; r++) for (let dx = -r; dx <= r && !gx; dx++) for (const dy of [-r, r]) if (w.get(p.x + dx, p.y + dy) === '草') { gx = [p.x + dx, p.y + dy]; break; }
      g.ents.spawnCaps(false, 1, null); const offDay = gx ? !g.ents.habitat('狼', gx[0], gx[1], false) : null; g.ents.spawnCaps(false, 1, { wolf: true }); const onDay = gx ? g.ents.habitat('狼', gx[0], gx[1], false) : null; g.ents.spawnCaps(false, 1, null);
      ok('v0.9.21 自查: during 豺乃祭獸 a grass tile is wolf habitat by day too, so the daytime cap can actually spawn wolves (it used to give a cap of two that never filled)', gx && offDay && onDay, { gx, offDay, onDay }); }
    ok('v0.9.21: 驚蟄 doubles the snake cap; 雀入大水為蛤 leaves only three 雀 by day; 豺乃祭獸 lets two wolves out by day (night unchanged)', c1['蛇'] === 2 * caps['蛇'] && c2['雀'] === 3 && c3['狼'] === 2 && caps['狼'] === 0 && c4['狼'] === g.ents.spawnCaps(true, 1, null)['狼'], { c1: c1['蛇'], c2: c2['雀'], c3: c3['狼'] });
    // 頭一回說一聲
    p.visits = {}; at(2, 1, 0.5); g.wuhouAcc = 1; g.wuhouTick(0.01); const tst = document.getElementById('toasts').textContent; const v1 = p.visits['ev:snake'];
    const n0 = document.querySelectorAll('#toasts .toast').length; g.wuhouAcc = 1; g.wuhouTick(0.01); const n1 = document.querySelectorAll('#toasts .toast').length;
    ok('v0.9.21: the first day of an event says so once (驚蟄: 蟄蟲驚而出走, snakes double) and not again that year', /驚蟄/.test(tst) && /蟄蟲驚而出走/.test(tst) && v1 !== undefined && n1 === n0, { v1, n0, n1 });
    // 雀啄：換日的算法照季節與人在不在附近；看得見的雀落在田上啄
    { const fx = p.x + 30, fy = p.y, near = p.x + 2, keepCells = [[fx, fy], [near, fy]].map(([x, y]) => [x, y, w.diff.has(x + ',' + y) ? w.diff.get(x + ',' + y) : null]);
      const plant = (x) => { w.set(x, fy, '田'); w.crops.delete(x + ',' + fy); w.plant(x, fy, '黍'); const r = w.crops.get(x + ',' + fy); r.t = w.time - 20 * D; w.set(x, fy, '秀'); return r; };
      at(10, 5, 0.5); const rf = plant(fx), rn = plant(near); U.trueRand = () => 0; w.cropDay = w.dayIdx() - 1; w.cropTick();
      const farPeck = rf.pk, nearPeck = rn.pk;
      at(16, 10, 0.5); rf.pk = 0; rf.t = w.time - 20 * D; w.cropDay = w.dayIdx() - 1; w.cropTick(); const winterPeck = rf.pk;
      at(4, 8, 0.5); const mice0 = rf.ms = 0; rf.t = w.time - 20 * D; w.set(fx, fy, '秀'); w.cropDay = w.dayIdx() - 1; w.cropTick(); const qingMice = rf.ms;
      U.trueRand = keepNow;
      ok('v0.9.21: overnight 雀害 still hits fields far from you, but not the ones within 二十四格 (the visible 雀 do that) nor any field from 寒露二候 to 立春; 清明二候 no 田鼠', farPeck >= 1 && nearPeck === 0 && winterPeck === 0 && qingMice === 0, { farPeck, nearPeck, winterPeck, qingMice });
      at(10, 5, 0.5); rn.pk = 0; rn.shed = 0; delete rn.rt; rn.t = w.time - 20 * D; w.set(near, fy, '秀'); const fn = g.ents.fieldNear(near - 1, fy, 8);
      const bird = g.ents.add('雀', near, fy, { moveT: 9 }); g.fx = []; g.livePeck(bird, near, fy); const live = rn.pk === 1 && g.fx.some(f => f.text === '啄');
      const keepScared = w.scared; w.scared = () => true; const blocked = !w.peckAt(near, fy) && g.ents.fieldNear(near - 1, fy, 8) === null; w.scared = keepScared;
      at(17, 5, 0.5); const winterLive = !w.peckAt(near, fy);
      g.ents.remove(bird);
      ok('v0.9.21: a 雀 finds a ripening field nearby, lands, and pecks it — a floating 啄, one less handful; a 稻草人 keeps it off; after 寒露二候 it does not peck', fn && fn.x === near && fn.y === fy && live && blocked && winterLive, { fn, live, blocked, winterLive });
      for (const [x, y, v] of keepCells) { w.crops.delete(x + ',' + y); if (v === null) w.diff.delete(x + ',' + y); else w.diff.set(x + ',' + y, v); } w.ver++; }
    // 彈弓打雀（v0.9.22 使用者定）：打得著；打中驚飛、三十息不落田；再打一下死了、不掉東西；面前有別的獸先打別的
    { const keepTools = p.tools, keepTool = p.tool, keepBag = p.bag, keepList = g.ents.list.slice(), keepMult = g.dmgMult, keepF = [p.fx, p.fy], cells = [];
      for (let dx = 1; dx <= 7; dx++) { const k = (p.x + dx) + ',' + p.y; cells.push([p.x + dx, p.y, w.diff.has(k) ? w.diff.get(k) : null]); w.set(p.x + dx, p.y, '草'); }
      g.ents.list = []; p.tools = [{ n: '彈弓', c: 1, dur: 80 }]; p.tool = 0; p.bag = [{ n: '石子', c: 9 }]; p.sel = 0; g.barSig = ''; p.fx = 1; p.fy = 0; g.dmgMult = () => 1;
      const sp = g.ents.add('雀', p.x + 3, p.y, { moveT: 99 }), wolf = g.ents.add('狼', p.x + 6, p.y, { moveT: 99 });
      const pick = g.slingTarget(); g.ents.remove(wolf); const pick2 = g.slingTarget();
      const keepRnd = U.trueRand; sp.field = { x: sp.x, y: sp.y }; sp.hp = 10; p.atkT = 0; p.sta = 100;
      U.trueRand = () => 0.9; g.slingShot(sp); const missed = sp.hp === 10 && !!sp.field && !(sp.scareUntil > w.time) && g.count('石子') === 8 && p.atkT > 0;
      ok('v0.9.23: a 雀 dodges — even aimed right, a stone hits only a quarter of the time; a miss costs the stone and the cooldown, does no harm, and the 雀 stays on the field', missed, { missed, hp: sp.hp });
      U.trueRand = keepRnd; let hits = 0; for (let i = 0; i < 400; i++) { sp.hp = 1e9; p.atkT = 0; p.sta = 100; p.bag = [{ n: '石子', c: 9 }]; p.tools[0].dur = 80; g.slingShot(sp); if (sp.hp < 1e9) hits++; }
      ok('v0.9.23: over four hundred real (true-random) shots at a 雀, about a quarter hit', hits >= 60 && hits <= 140, hits);
      sp.hp = 10; sp.field = { x: sp.x, y: sp.y }; sp.scareUntil = 0; p.bag = [{ n: '石子', c: 8 }]; p.tools[0].dur = 80; g.barSig = '';
      U.trueRand = () => 0.1; p.atkT = 0; g.slingShot(sp); const scared = g.ents.list.includes(sp) && !sp.field && sp.scareUntil > w.time && sp.hp === 4;
      const k0 = g.stats.kills; p.atkT = 0; g.slingShot(sp); U.trueRand = keepRnd; const dead = !g.ents.list.includes(sp) && g.stats.kills === k0 + 1 && g.count('石子') === 6 && !p.bag.some(s => s.n === '肉');
      g.dmgMult = keepMult; p.tools = keepTools; p.tool = keepTool; p.bag = keepBag; g.barSig = ''; g.ents.list = keepList; p.fx = keepF[0]; p.fy = keepF[1]; p.atkT = 0;
      for (const [x, y, v] of cells) { const k = x + ',' + y; if (v === null) w.diff.delete(k); else w.diff.set(k, v); } w.ver++;
      ok('v0.9.22: the 彈弓 hits a 雀 — a wolf in front is shot first; a hit 雀 flies off and keeps off fields for thirty breaths; a second stone kills it and nothing drops', pick === wolf && pick2 === sp && scared && dead, { pick: pick && pick.type, pick2: pick2 && pick2.type, scared, dead }); }
    // 霜降：狼白天不散、追鹿，追上了擺在地上留一塊肉
    { at(17, 1, 0.5); g.ents.list = []; const wolf = g.ents.add('狼', p.x + 6, p.y, { moveT: 0, calm: 5 }), deer = g.ents.add('鹿', p.x + 7, p.y, { moveT: 9 });
      const keepCalm = wolf.calm; g.ents.update(0.01, g); const stays = g.ents.list.indexOf(wolf) >= 0;
      g.fx = []; const dx0 = deer.x, dy0 = deer.y; g.wolfFeast(wolf, deer); let meat = null;
      for (let dy = -4; dy <= 4 && !meat; dy++) for (let dx = -4; dx <= 4 && !meat; dx++) if (w.get(dx0 + dx, dy0 + dy) === '囊') { const b = w.bags.get((dx0 + dx) + ',' + (dy0 + dy)); if (b && b.some(s => s.n === '肉')) meat = [dx0 + dx, dy0 + dy]; }
      { const fx0 = deer.x, fy0 = deer.y + 2, cells = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = fx0 + dx, y = fy0 + dy, k = x + ',' + y; cells.push([x, y, w.diff.has(k) ? w.diff.get(k) : null, w.crops.get(k)]); w.set(x, y, '田'); w.plant(x, y, '黍'); }
        const d2 = g.ents.add('鹿', fx0, fy0, { moveT: 9 }); g.wolfFeast(wolf, d2); let onField = false, laid = null;
        for (const [x, y] of cells) if (w.get(x, y) === '囊') onField = true;
        for (let dy = -4; dy <= 4 && !laid; dy++) for (let dx = -4; dx <= 4 && !laid; dx++) if (w.get(fx0 + dx, fy0 + dy) === '囊') laid = [fx0 + dx, fy0 + dy];
        const cropsKept = cells.every(([x, y]) => w.crops.has(x + ',' + y));
        g.ents.remove(d2); if (laid) { w.bags.delete(laid[0] + ',' + laid[1]); w.set(laid[0], laid[1], '土'); }
        for (const [x, y, v, cr] of cells) { const k = x + ',' + y; if (cr) w.crops.set(k, cr); else w.crops.delete(k); if (v === null) w.diff.delete(k); else w.diff.set(k, v); } w.ver++;
        ok('v0.9.21 自查: a deer caught standing in a planted field is laid out beside it, not on it — the crops stay', !onField && !!laid && cropsKept, { onField, laid, cropsKept }); }
      at(17, 6, 0.5); g.ents.list = [wolf]; g.ents.update(0.01, g); const goneAfter = g.ents.list.indexOf(wolf) < 0;
      ok('v0.9.21: during 豺乃祭獸 wolves stay out by day; a wolf that catches a deer lays it out (祭) and leaves a piece of meat there; after the three days they scatter at dawn again', stays && !!meat && g.fx.some(f => f.text === '祭') && goneAfter, { stays, meat, goneAfter });
      if (meat) { w.bags.delete(meat[0] + ',' + meat[1]); w.diff.delete(meat[0] + ',' + meat[1]); w.ver++; } g.ents.list = []; }
    // 冬至一夜無魄
    { const keepNG = g.diff.ghost; g.diff.ghost = 1; at(21, 1, 0.97); const sol = g.solsticeNight(), gn = g.ghostNight();
      w.time += D * 0.05; g.evC = null; const sol2 = g.solsticeNight(); at(21, 2, 0.97); const after = g.solsticeNight(), gn2 = g.ghostNight();
      at(21, 1, 0.97); g.ents.list = []; const gh = g.ents.add('魄', p.x + 5, p.y, { moveT: 9 }); g.ents.update(0.01, g); const fades = gh.fade !== undefined && gh.fade < 1;
      p.visits = {}; g.wuhouAcc = 1; g.wuhouTick(0.01); const said = /日短至/.test(document.getElementById('toasts').textContent);
      g.diff.ghost = keepNG; g.ents.list = [];
      ok('v0.9.21: the night of 冬至 (dusk to the next dawn) has no 魄 — none come, those out fade; it says 日短至; the next night is normal', sol && !gn && sol2 && !after && gn2 && fades && said, { sol, gn, sol2, after, gn2, fades, said }); }
    // 冬夜讀書
    { g.indoors = () => true; w.lightNear = () => true; w.rainUntil = 0; w.wx = ''; p.readNight = undefined; p.readRain = undefined;
      at(19, 3, 0.95); p.san = 50; const r1 = g.rainRead(), s1 = p.san; const r2 = g.rainRead();
      w.time += D; g.evC = null; const r3 = g.rainRead();
      at(19, 3, 0.5); p.readNight = undefined; const day = g.rainRead();
      at(8, 3, 0.95); p.readNight = undefined; const summer = g.rainRead();
      g.indoors = keepIn; w.lightNear = keepLight;
      ok('v0.9.21: a winter night (立冬 to 立春) indoors by a lamp counts as 晴耕雨讀, once a night; not by day, not on a summer night', r1 && s1 > 50 && !r2 && r3 && !day && !summer, { r1, s1, r2, r3, day, summer }); }
    w.time = keepT; g.evC = null; p.visits = keepV; p.x = keepX; p.y = keepY; p.san = keepSan; g.ents.list = keepList; U.trueRand = keepNow; }
  // ============ v0.9.21 窯借灶火、埴與陶：陶釜陶甑、甕、缸、瓦簷、甓 ============
  { const D = XIEYI.DAY, keepT = w.time, keepBag = p.bag, keepSel = p.sel, keepNow = U.trueRand, keepX = p.x, keepY = p.y, keepFx = p.fx, keepFy = p.fy, touched = new Set();
    const put = (x, y, ch) => { const k = x + ',' + y; if (!touched.has(k)) touched.add(k + '|' + (w.diff.has(k) ? w.diff.get(k) : '\u0000')); w.set(x, y, ch); };
    const face = (dx, dy) => { p.fx = dx; p.fy = dy; };
    const ox = p.x, oy = p.y + 4;   // 在人下面四格開一塊地
    for (let y = oy - 1; y <= oy + 4; y++) for (let x = ox - 3; x <= ox + 6; x++) put(x, y, '土');
    const rc = G.RECIPES.find(r => r.out === '窯');
    ok('v0.9.21: the 窯 is a 居所 recipe (石八土四) and the pottery is in the tables (埴、陶釜、陶甑、甕、缸、瓦、甓)', rc && rc.need['石'] === 8 && rc.need['土'] === 4 && rc.cat === '居所' && ['埴', '陶釜', '陶甑', '瓦'].every(n => G.item(n)) && ['窯', '甕', '缸', '甓'].every(n => G.DB[n] && G.DB[n].place) && Object.keys(G.KILN).length === 8, rc);   // v0.9.26 多了陶盆
    // 埴：淡水邊鋤土三成、沼裡鋤五成
    { p.x = ox; p.y = oy + 2; put(ox + 2, oy + 2, '湖'); put(ox + 1, oy + 2, '土'); face(1, 0); p.bag = []; p.sel = 0; p.tools = [{ n: '石鋤', c: 1, dur: 40 }]; p.tool = 0; p.sta = 100; g.barSig = '';
      U.trueRand = () => 0; g.action = null; g.pressGather(); if (g.action) { g.action.t = g.action.dur; g.updateAction && g.updateAction(1); } const clay1 = g.count('埴'), field = w.get(ox + 1, oy + 2) === '田';
      put(ox + 2, oy + 2, '土'); put(ox + 1, oy + 2, '土'); p.bag = []; g.action = null; g.pressGather(); const clayDry = g.count('埴');
      put(ox + 1, oy + 2, '沼'); p.bag = []; g.action = null; g.pressGather(); const clayBog = g.count('埴'), stillBog = w.get(ox + 1, oy + 2) === '沼';
      U.trueRand = keepNow; put(ox + 1, oy + 2, '土');
      ok('v0.9.21: hoeing soil within two tiles of fresh water turns up 埴 (thirty percent); away from water none; hoeing a 沼 gives 埴 (fifty percent) and leaves the bog', clay1 === 1 && field && clayDry === 0 && clayBog === 1 && stillBog, { clay1, field, clayDry, clayBog, stillBog }); }
    // 窯：借旁邊灶的火
    { const kx = ox + 2, ky = oy, sx = ox + 3, sy = oy; put(kx, ky, '窯'); put(sx, sy, '灶'); w.stoves.set(sx + ',' + sy, 0); p.x = kx - 1; p.y = ky; face(1, 0);
      p.bag = [{ n: '埴', c: 4 }]; g.barSig = ''; g.pressPlace(); const opened = !!g.kilnAt && !document.getElementById('kiln').classList.contains('hidden') && /冷著/.test(document.getElementById('kiln-fire').textContent);
      const halted = g.panelOpen(); const btns = document.querySelectorAll('#kiln-make button').length;
      g.kilnStart('陶釜'); const rec = w.kilns.get(kx + ',' + ky), used = g.count('埴') === 2;
      const secs = rec ? rec.left : 0; for (let i = 0; i < 20; i++) w.step(p.x, p.y); const coldLeft = rec.left;
      w.addFuel(sx, sy, 500); const f0 = w.stoveFuel(sx, sy); for (let i = 0; i < 20; i++) w.step(p.x, p.y); const f1 = w.stoveFuel(sx, sy), burned = U.r4(f0 - f1), progress = U.r4(coldLeft - rec.left);
      g.closeKiln(); g.messages = []; let n = 0; while (!rec.done && n++ < 2000) w.step(p.x, p.y); const done = rec.done === 1;
      g.openKiln({ x: kx, y: ky }); const takeBtn = !!document.getElementById('kiln-take'); g.kilnTake(); const got = g.count('陶釜') === 1 && !w.kilns.has(kx + ',' + ky); g.closeKiln();
      ok('v0.9.21: F on a 窯 opens its panel (the game stops); with the 灶 beside it cold nothing fires; once the 灶 burns the batch fires and that 灶 burns twice as fast; when done, 取出 gives the pots', opened && halted && btns === Object.keys(G.KILN).length && used && secs > 0 && coldLeft === secs && progress > 0 && Math.abs(burned - 2 * progress) < 1e-6 && done && takeBtn && got, { opened, halted, btns, secs, coldLeft, progress, burned, done, takeBtn, got });
      // 拆窯：還沒燒好退料
      g.openKiln({ x: kx, y: ky }); g.kilnStart('陶甑'); g.closeKiln(); const before = g.count('埴'); g.takeOk = true; g.action = { type: 'gather', x: kx, y: ky, ch: '窯', t: 0, dur: 0.1 }; g.finishGather(g.action); g.takeOk = false;
      ok('v0.9.21: taking down a 窯 mid-firing breaks up the unfired pot and gives the clay back', g.count('埴') === before + 2 && g.count('窯') === 1 && !w.kilns.size, { before, after: g.count('埴') });
      put(sx, sy, '土'); }
    // 陶釜陶甑：灶上煮，用一次少一點，到頭碎了
    { const sx = ox + 3, sy = oy; put(sx, sy, '灶'); w.addFuel(sx, sy, 300); p.x = sx - 1; p.y = sy; face(1, 0);
      p.bag = [{ n: '陶釜', c: 1, dur: 2 }, { n: '陶甑', c: 1, dur: 30 }, { n: '稷', c: 4, ds: [g.day() - 60, g.day() - 60, g.day() - 60, g.day() - 60] }, { n: '淡水瓶', c: 2 }]; g.barSig = ''; g.openStove({ x: sx, y: sy });
      const potShown = /釜甑/.test(document.getElementById('stove-cook').textContent); g.stovePot('稷粥'); const d1 = (p.bag.find(s => s.n === '陶釜') || {}).dur;
      g.stovePot('稷粥'); const broke = !p.bag.some(s => s.n === '陶釜') && g.count('稷粥') === 4; g.closeStove();
      ok('v0.9.21: clay pots cook in the 灶 like iron ones; each use wears a point; at zero the 陶釜 cracks', potShown && d1 === 1 && broke, { potShown, d1, broke });
      ok('v0.9.22: a 陶釜 and a 陶甑 last a hundred uses (thirty in v0.9.21)', G.item('陶釜').dur === 100 && G.item('陶甑').dur === 100 && /一百次/.test(G.KILN['陶釜'].note), [G.item('陶釜').dur, G.item('陶甑').dur]);
      put(sx, sy, '土'); }
    // 甕：只裝吃的；果不醉、穀變陳慢一半
    { const jx = ox, jy = oy + 1; put(jx, jy, '甕'); w.chests.set(jx + ',' + jy, []); p.x = jx - 1; p.y = jy; face(1, 0); const today = g.day();
      p.bag = [{ n: '果', c: 2, ds: [today, today] }, { n: '黍', c: 2, ds: [today, today] }, { n: '石', c: 3 }]; g.barSig = ''; g.openChest({ x: jx, y: jy });
      const title = document.getElementById('chest-title').textContent, cells = document.querySelectorAll('#chest-grid .slot').length;
      const iStone = p.bag.findIndex(s => s.n === '石'); g.moveStack('bag', iStone); const stoneKept = g.count('石') === 3;
      g.moveStack('bag', p.bag.findIndex(s => s.n === '果')); g.moveStack('bag', p.bag.findIndex(s => s.n === '黍')); const box = w.chests.get(jx + ',' + jy);
      g.jarAge(10); const fr = box.find(s => s.n === '果'), gr = box.find(s => s.n === '黍');
      ok('v0.9.21: a 甕 holds twelve stacks of food only; ten days in it the fruit has not aged at all and the grain only five days', title === '甕' && cells === 12 && stoneKept && fr && fr.ds[0] === today + 10 && gr && gr.ds[0] === today + 5, { title, cells, stoneKept, fr: fr && fr.ds, gr: gr && gr.ds });
      g.closeChest(); }
    // 缸：屋外下雨接水；空瓶舀
    { const cx = ox + 5, cy = oy + 3; put(cx, cy, '缸'); w.jars.set(cx + ',' + cy, 0); w.rainUntil = w.time + D; w.wx = 'rain'; const keepDry = w.dryAt; w.dryAt = () => false; const keepCov = w.covered; w.covered = () => false;
      for (let i = 0; i < Math.ceil(D / 16 / 0.5) + 2; i++) w.step(p.x, p.y); const water = w.jarWater(cx, cy);
      p.x = cx - 1; p.y = cy; face(1, 0); p.bag = [{ n: '玻璃瓶', c: 1 }]; p.sel = 0; g.barSig = ''; g.pressPlace(); const filled = g.count('淡水瓶') === 1 && w.jarWater(cx, cy) === water - 1;
      w.rainUntil = 0; w.dryAt = keepDry; w.covered = keepCov;
      ok('v0.9.21: a 缸 outdoors collects rain (a bottle per sixteenth of a day); an empty bottle scoops a 淡水瓶 out', water >= 1 && filled, { water, filled }); }
    // 瓦簷：簷下的燈不壞；拆磚瓦退回；大風吹不垮
    { const bx = ox + 5, by = oy, lx = ox + 5, ly = oy + 1, l2x = ox - 2, l2y = oy + 3; put(bx, by, '磚'); put(lx, ly, '燈'); put(l2x, l2y, '燈'); p.x = bx - 1; p.y = by; face(1, 0);
      p.bag = [{ n: '瓦', c: 2 }]; p.sel = 0; g.barSig = ''; g.pressPlace(); const eave = w.eaves.has(bx + ',' + by) && g.count('瓦') === 1;
      const keepDry = w.dryAt, keepCov = w.covered; w.dryAt = () => false; w.covered = () => false; U.trueRand = () => 0; w.rainLampP = 1; w.rainLamps(); U.trueRand = keepNow; w.dryAt = keepDry; w.covered = keepCov; w.rainLampP = g.diff.lampP;
      const keptLamp = w.get(lx, ly) === '燈', lostLamp = w.get(l2x, l2y) !== '燈';
      const ram = g.ents.rammable(bx, by);
      g.takeOk = true; g.action = { type: 'gather', x: bx, y: by, ch: '磚', t: 0, dur: 0.1 }; g.finishGather(g.action); g.takeOk = false; const back = g.count('瓦') === 2 && !w.eaves.has(bx + ',' + by);
      ok('v0.9.21: 瓦 laid on a 磚 makes an eave — the lamp under it survives rain that ruins one in the open; taking the 磚 down gives the 瓦 back', eave && keptLamp && lostLamp && ram && back, { eave, keptLamp, lostLamp, back }); }
    // 甓：耐撞一倍半，算屋子的四面
    { const ex = ox + 4, ey = oy + 2; put(ex, ey, '甓'); const hits = []; for (let i = 0; i < 6; i++) { const r = w.hitWall(ex, ey); hits.push(r); if (r === 'broken' || w.get(ex, ey) !== '甓') break; }
      const ruinedAt = hits.indexOf('ruined') + 1;
      ok('v0.9.21: 甓 (fired brick, 青磚) takes three rams before it crumbles to 墟 (a 磚 takes two) and counts as a wall for rooms and rams', ruinedAt === 3 && g.ents.rammable(ex, ey) && G.DB['甓'].opaque, { hits }); }
    // 收拾
    for (const s of touched) { const [k, v] = s.split('|'); if (v === '\u0000') w.diff.delete(k); else w.diff.set(k, v); const [x, y] = k.split(',').map(Number); w.chests.delete(k); w.kilns.delete(k); w.jars.delete(k); w.eaves.delete(k); w.stoves.delete(k); w.lamps.delete(k); w.crops.delete(k); }
    w.ver++; w.time = keepT; p.bag = keepBag; p.sel = keepSel; p.x = keepX; p.y = keepY; p.fx = keepFx; p.fy = keepFy; U.trueRand = keepNow; g.barSig = ''; }
  // ============ v0.9.35 存讀與數量的極端測試修正 ============
  { const keepBag = p.bag, keepSel = p.sel, keepX = p.x, keepY = p.y, keepList = g.ents.list.slice(), touched = new Map(), E = g.ents, GM = XIEYI.Game, X = XIEYI.Xfer;
    const put = (x, y, ch) => { const k = x + ',' + y; if (!touched.has(k)) touched.set(k, w.diff.has(k) ? w.diff.get(k) : null); w.set(x, y, ch); };
    const ox = p.x, oy = p.y; for (let y = oy - 3; y <= oy + 3; y++) for (let x = ox - 3; x <= ox + 3; x++) if (x !== ox || y !== oy) put(x, y, '土');
    // 一格存檔讀不讀得進：壞了、新版存的、舊格式、型別錯都不當空格
    { const k = GM.slotKey(7), keep = localStorage.getItem(k), set = (raw) => { localStorage.setItem(k, raw); const st = GM.slotState(7); return st ? (st.bad || (st.s ? 'ok' : '?')) : 'empty'; }, base = { v: 6, ver: 'v0.9.30', seed: 5, world: { gen: 5 }, player: {} };   // v0.9.91：要寫第五版，不然是舊版的紙
      const r = [set('{"v":6,"seed":5,"wor'), set(JSON.stringify(Object.assign({}, base, { ver: 'v9.0.0' }))), set(JSON.stringify(Object.assign({}, base, { v: 4 }))), set(JSON.stringify(Object.assign({}, base, { seed: null }))), set(JSON.stringify(Object.assign({}, base, { world: 'x' }))), set(JSON.stringify(base))];
      const rd = GM.readSave(7); localStorage.removeItem(k); r.push(GM.slotState(7) === null ? 'empty' : 'x'); if (keep === null) localStorage.removeItem(k); else localStorage.setItem(k, keep);
      ok('v0.9.35: a slot with something in it that cannot be read (cut short, saved by a newer version, an old format, wrong types) is told apart from an empty slot; a good save still reads', r.join() === 'broken,newer,old,broken,broken,ok,empty' && rd && rd.seed === 5, r); }
    { const base = { v: 6, seed: 3, world: {}, player: {} }, px = [X.parse(JSON.stringify(Object.assign({}, base, { seed: null }))).why, X.parse(JSON.stringify(Object.assign({}, base, { world: 'x' }))).why, X.parse(JSON.stringify(Object.assign({}, base, { ver: 'v9.0.0' }))).why, X.parse(JSON.stringify(Object.assign({}, base, { v: 4 }))).why, X.parse(JSON.stringify(base)).save];
      ok('v0.9.35: import refuses an island number that is not a number, a world that is not an object, a save from a newer version (same format, newer content) and the old v4 format — each with its own reason', /不是/.test(px[0]) && /不是/.test(px[1]) && /新的版本/.test(px[2]) && /太舊/.test(px[3]) && px[4] && px[4].seed === 3, px.map(x => typeof x === 'string' ? x.slice(0, 20) : !!x)); }
    // 存檔裡的字不能夾帶標籤
    { const m = GM.summary({ v: 6, seed: 9, diff: 'constructor', world: { time: 100, dayLen: 300 }, player: {}, brief: { day: Infinity, level: '<img src=x onerror="window.__xss=1">', deaths: '<b>' }, savedAt: 'x' });
      const sv = { seed: 1, player: { gates: { a: { nm: '<img src=x>津' } }, deadText: '甲<br>乙', feats: [{ text: '<script>x</script>' }] }, brief: { level: '<i>' }, world: { plq: [['1,1', '<s>名']] } }; GM.tame(sv);
      const tamed = sv.player.gates.a.nm === 'img src=x津' && sv.player.deadText === '甲<br>乙' && !/[<>]/.test(sv.player.feats[0].text) && sv.brief.level === 'i' && sv.world.plq[0][1] === 's名';
      const keepDead = p.deadText; p.deadText = '<img src=x onerror="window.__xss=1">第一<br>第二'; g.showDead(); const dt = document.getElementById('dead-text'), shown = !dt.querySelector('img') && dt.querySelectorAll('br').length === 1 && /<img/.test(dt.textContent);
      document.getElementById('dead').classList.add('hidden'); g.paused = false; p.deadText = keepDead;
      ok('v0.9.35: a save’s text cannot carry markup — the save card shows ? for broken numbers and the normal difficulty for a name like constructor; names, feats and plaques lose their angle brackets when loaded; the death text is escaped (only line breaks kept)', m.seed === 9 && m.diff === '人間' && m.day === '?' && m.level === '?' && m.deaths === 0 && m.whenText === '' && m.dayText === '第 ? 日' && tamed && shown && !window.__xss, { m, tamed, shown }); }
    // 壞掉的數值讀回來照預設補；座標不是整數不再卡死；不認得的字、生靈、魔王不讀
    { const t0 = performance.now(), c1 = w.clear(0.5, 0, 5, 0), c2 = w.clear(NaN, 0, 3, 3), quick = performance.now() - t0 < 200;
      const keep = JSON.parse(localStorage.getItem(GM.slotKey(g.slot))), s1 = JSON.parse(JSON.stringify(keep));
      s1.player.x = 0.5; s1.player.hp = null; s1.player.cour = null; s1.player.hpMax = 'x'; s1.player.fight = { id: '無名', hp: 5 }; s1.world.diff = Object.assign({}, s1.world.diff, { [(ox + 9) + ',' + (oy + 9)]: '龘' }); s1.ents = [{ t: '龘', x: 1, y: 1 }];
      let threw = ''; try { g.load(s1); } catch (err) { threw = err.message; } const P = g.player, fixed = P.x === g.spawn.x && P.y === g.spawn.y && P.hpMax === 100 && P.hp === 100 && P.cour === 0 && P.fight === null && !g.world.diff.has((ox + 9) + ',' + (oy + 9)) && !g.ents.list.some(e => e.type === '龘');
      document.getElementById('toasts').innerHTML = ''; g.load(keep); p.dead = false; g.save();
      ok('v0.9.35: broken numbers in a save are repaired on load (a half-tile or null position goes to the spawn, life and courage get defaults); a line of sight with non-integer ends returns instead of looping forever; a glyph, creature or boss this version does not know is dropped', quick && typeof c1 === 'boolean' && c2 === false && !threw && fixed, { quick, c1, c2, threw, fixed }); }
    // 兩個分頁玩同一格：後開的接手，先開的不再存
    { const tk = 'xieyi.tab.' + g.slot; localStorage.setItem(tk, 'other-tab'); document.getElementById('toasts').innerHTML = ''; const r1 = g.save(), said = /別的分頁/.test(document.getElementById('toasts').textContent);
      localStorage.setItem(tk, g.tabId); g.tabGone = false; const r2 = g.save();
      ok('v0.9.35: when another tab has taken over this slot, this tab stops saving (and says so once) instead of quietly overwriting that tab’s progress', r1 === false && said && r2 !== false, { r1, said, r2 }); document.getElementById('toasts').innerHTML = ''; }
    // 囊滿：帶耐久的網、新穀做的菜不再以為疊得上去
    { const full = (first) => { p.bag = [first]; while (g.bagUsed() < g.slots()) p.bag.push({ n: '石子', c: 64 }); g.barSig = ''; };
      full({ n: '漁網', c: 2 }); const a1 = g.canAdd('漁網', 1), a2 = g.canAdd('漁網', 1, { dur: 5, rf: 0 });
      put(ox + 2, oy, '水'); w.addNet(ox + 2, oy, 1, w.time, 10, 0); g.takeOk = true; g.msgText = ''; g.useNet({ x: ox + 2, y: oy }); const kept = !!w.netAt(ox + 2, oy) && g.count('漁網') === 2 && /囊已滿/.test(g.msgText); g.takeOk = false;
      if (w.netAt(ox + 2, oy)) w.removeNet(w.netAt(ox + 2, oy));
      full({ n: '稷粥', c: 10, q: 'old' }); const b1 = g.canAdd('稷粥', 2, { q: 'new' }), b2 = g.canAdd('稷粥', 2, { q: 'old' }), b3 = g.canAdd('陶釜', 1);
      ok('v0.9.35: with the bag full, a used net (it keeps its wear, so it needs its own slot) is not taken back and vanished, and a dish of new grain does not count on stacking onto old-grain dishes; a clay pot (not a tool) no longer counts on the tool row', a1 && !a2 && kept && !b1 && b2 && !b3, { a1, a2, kept, b1, b2, b3 }); }
    // 獸不走進人站的那格；誰都不走出紙邊
    { E.list = []; E.px = p.x; E.py = p.y; const wolf = E.add('狼', ox + 1, oy, { moveT: 99, calm: 9 }); let onMe = 0;
      for (let i = 0; i < 300; i++) { wolf.x = ox + 1; wolf.y = oy; if (i % 2) E.wander(wolf, false, null); else E.stepTo(wolf, ox, oy, false, false); if (wolf.x === ox && wolf.y === oy) onMe++; }
      const R = G.WORLD_R, edge = !E.canStand('鷹', R, 0, false) && !E.canStand('雕', 0, -R - 1, false) && !E.canStand('魚', R + 5, R + 5, false);
      ok('v0.9.35: a beast never steps onto the tile you stand on (after a pounce it used to wander onto you, where you could not hit it); nothing walks or flies off the edge of the paper', onMe === 0 && edge, { onMe, edge }); }
    // 燈四邊是櫃、山不算屋裡：淋得到雨；有磚圍著才算
    { const lx = ox - 2, ly = oy - 2; put(lx, ly, '燈'); put(lx - 1, ly, '山'); put(lx + 1, ly, '櫃'); put(lx, ly - 1, '山'); put(lx, ly + 1, '山');
      const open = w.covered(lx, ly) && !w.roofed(lx, ly); put(lx, ly - 1, '磚'); const brick = w.roofed(lx, ly);
      put(lx, ly, '土');   // 燈拆掉（world.set 會把它從燈的名單裡拿掉），下面再把格子還原
      ok('v0.9.35: a lamp boxed in by a chest and rocks is not “indoors” — rain and hail still reach it; with a brick in its walls it is (the same rule as standing indoors)', open && brick, { open, brick }); }
    // 數值提醒跟死在同一幀：提醒先關
    { g.warnOpen = true; document.getElementById('warn').classList.remove('hidden'); const keepDead = p.deadText; g.showDead(); const closed = !g.warnOpen && document.getElementById('warn').classList.contains('hidden');
      document.getElementById('dead').classList.add('hidden'); g.paused = false; p.deadText = keepDead;
      ok('v0.9.35: when a stat warning and death come in the same frame, the warning is closed under the death screen (it used to stay open after respawn while the world ran)', closed, closed); }
    for (const [k, v] of touched) { if (v === null) w.diff.delete(k); else w.diff.set(k, v); } w.ver++;
    p.bag = keepBag; p.sel = keepSel; p.x = p.rx = keepX; p.y = p.ry = keepY; E.list = keepList; g.barSig = ''; g.buildBag(); }
  // ============ v0.9.34 極端測試的修正：一幀出錯不凍住、弓弋貼身照射、影子的毒窒、魔王零頭的命、測試格不鎖血；回頭、換難度、水裡睡、鵬、雷劈狸、海上收鷹、飛著暫停、百年 ============
  { const keepTools = p.tools, keepTool = p.tool, keepX = p.x, keepY = p.y, keepFx = p.fx, keepFy = p.fy, keepSta = p.sta, keepCour = p.cour, keepList = g.ents.list.slice(), touched = new Map(), E = g.ents;
    const put = (x, y, ch) => { const k = x + ',' + y; if (!touched.has(k)) touched.set(k, w.diff.has(k) ? w.diff.get(k) : null); w.set(x, y, ch); };
    const ox = p.x, oy = p.y; for (let y = oy - 3; y <= oy + 3; y++) for (let x = ox - 3; x <= ox + 3; x++) put(x, y, '土');
    const add = (t, x, y, o) => E.add(t, x, y, Object.assign({ moveT: 99, calm: 9, turnT: 99 }, o || {}));
    // C1：一幀出錯（例如斃大魔王時整張名單換掉）照樣排下一幀；名單裡空了的位置跳過
    { const ce = console.error, t0 = w.time, e0 = g.frameErrs || 0; let thrown = 0; console.error = () => {};
      g.update = function (dt) { if (!thrown) { thrown = 1; throw new Error('smoke: one bad frame'); } return Object.getPrototypeOf(g).update.call(this, dt); };
      await sleep(300); delete g.update; console.error = ce;
      const ran = thrown === 1 && (g.frameErrs || 0) === e0 + 1 && w.time > t0;
      E.list = []; add('狼', ox + 2, oy + 2); add('狼', ox - 2, oy + 2); add('狼', ox + 2, oy - 2); g.saw = function () { E.list = E.list.slice(0, 1); }; let threw = '';
      try { E.update(0.016, g); } catch (err) { threw = err.message; } delete g.saw;
      ok('v0.9.34: one frame that throws no longer freezes the game — the next frame is still scheduled and the world keeps going; a beast whose turn empties the list does not crash the rest', ran && !threw, { thrown, errs: g.frameErrs, moved: w.time > t0, threw }); }
    // C2：拿著彈弓、弋，面前那一隻沒被瞄準挑上（剛冒出來的影子），不再拿弓身近身打
    { p.cour = g.levelAt(31); E.list = []; p.fx = 1; p.fy = 0; p.sta = 100;
      for (const n of ['彈弓', '青冥落羽']) { p.tools = [{ n, c: 1, dur: G.ITEMS[n].dur }]; p.tool = 0; p.atkT = 0; }
      const res = []; for (const n of ['彈弓', '青冥落羽']) { E.list = []; p.tools = [{ n, c: 1, dur: G.ITEMS[n].dur }]; p.tool = 0; p.atkT = 0; const sh = add('豨', ox + 1, oy, { shade: '豨影', fade: 0.4 }), h0 = sh.hp; g.msgText = ''; g.pressGather(); res.push(sh.hp === h0 && /射不著/.test(g.msgText) && p.atkT === 0); }
      ok('v0.9.34: holding the 彈弓 or 青冥落羽, a beast right in front that the aim skips (a shade still fading in) is not clubbed with the bow — it says it cannot be shot', res.every(Boolean), res); }
    // C3：影子的毒涎、鎖喉不帶出試煉；真身的毒照舊
    { const keepPz = [p.poisonT, p.poisonPer, p.poisonBy, p.chokeT, p.chokePer, p.chokeBy, p.trial, p.trialLockT, p.hp]; E.list = []; p.trialLockT = 0; p.hp = p.hpMax;
      const se = add('修蛇', ox + 2, oy, Object.assign(E.snakeFresh(), { shade: '蛇影', k: 0.6, max: 1000, hp: 1000 })); p.poisonT = 0; p.poisonPer = 0; p.poisonBy = null; g.snakeSpit(se, { x: p.x, y: p.y });
      const tagged = !!p.poisonBy && p.poisonBy.shade === true && p.poisonBy.big === false && p.poisonT > 0;
      p.chokeT = 4; p.chokePer = 2; p.chokeBy = { name: '風影', big: false, shade: true }; p.trial = { id: '修蛇', slot: 2, at: w.time }; g.endTrial();
      const cleared = !p.poisonT && !p.poisonPer && !p.poisonBy && !p.chokeT && !p.chokeBy;
      p.poisonT = 5; p.poisonPer = 1.5; p.poisonBy = { name: '修蛇', big: true }; p.trial = { id: '修蛇', slot: 2, at: w.time }; g.endTrial(); const kept = p.poisonT === 5 && p.poisonBy.big;
      ok('v0.9.34: a shade’s spit is marked as a shade’s (not a great boss’s death), and ending the trial clears a shade’s poison and choke — a real boss’s poison stays', tagged && cleared && kept, { tagged, cleared, kept });
      [p.poisonT, p.poisonPer, p.poisonBy, p.chokeT, p.chokePer, p.chokeBy, p.trial, p.trialLockT, p.hp] = keepPz; }
    // C4、C5：魔王剩不到萬分之一的命不再存成滿命；測試格不鎖血、不叫護駕
    { const f4 = [g.fightHp({ hp: 0 }, 2000), g.fightHp({}, 2000), g.fightHp({ hp: 5000 }, 2000), g.fightHp({ hp: 0.00004 }, 2000), g.fightHp({ hp: 812.5 }, 2000)];
      ok('v0.9.34: a boss saved with a sliver of life left comes back with that sliver (it used to round to 0 and read back as full); no record means full', f4[0] === 0.0001 && f4[1] === 2000 && f4[2] === 2000 && f4[3] === 0.0001 && f4[4] === 812.5, f4);
      const keepF = p.fight, keepT = g.test, keepHp = p.hp, keepLock = p.lockT, keepGuard = p.guardT; E.list = []; const hog = add('豨', ox + 2, oy);
      g.test = true; p.fight = { id: '封豨', solo: true, locked: false, guarded: false, at: w.time, clock: 1 }; p.hp = p.hpMax; p.lockT = 0; p.guardT = 0; g.bossHit(hog, 1e6, '力', '撞');
      const free = !p.fight.locked && !p.lockT && !p.fight.guarded && p.fight.solo; g.test = keepT; p.fight = keepF; p.hp = keepHp; p.lockT = keepLock; p.guardT = keepGuard;
      ok('v0.9.34: in a test slot (life never drops) a blow big enough to kill does not spend the life-lock or call a guard — the fight stays solo', free, free); }
    // S1：渡海問了「回頭」，回到紙裡就重新算；回頭以後不能一路往外漂
    { const R = G.WORLD_R, keepC = p.crossed, po = [g.paperOut(R - 1, 0), g.paperOut(R, 0), g.paperOut(-R - 2, -R - 1), g.paperOut(0, -R)];
      p.crossed = true; g.update(0.001); const reset = !p.crossed;
      const src = g.shipStep.toString(), guard = /p\.crossed && !turnOnly && this\.paperOut/.test(src); p.crossed = keepC;
      ok('v0.9.34: after 回頭 at the edge of the paper, coming back inside lets the next crossing ask again (it never asked again and you could drift out forever); while turned back you cannot sail farther out', po + '' === '0,1,3,0' && reset && guard, { po, reset, guard }); }
    // S2：換難度（一日長度變了）時，一頓的增益、配菜的時刻、這場雨讀過沒也跟著挪
    { const keep = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))), D = XIEYI.DAY, L0 = D + 60, s1 = JSON.parse(JSON.stringify(keep)), mk = Object.keys(G.MEALS)[0];
      s1.world.dayLen = L0; s1.world.keepClock = true; s1.world.time = 10.5 * L0; s1.player.meal = { k: mk, until: 10.5 * L0 + 100, at: 10.5 * L0 - 20 }; s1.player.sideAt = 10.5 * L0 - 5;
      g.load(s1); const P = g.player, W1 = g.world, shifted = Math.abs(P.meal.until - W1.time - 100) < 1e-6 && Math.abs(W1.time - P.meal.at - 20) < 1e-6 && Math.abs(W1.time - P.sideAt - 5) < 1e-6 && W1.time === U.r4(10.5 * D);
      g.save(); const sv = XIEYI.Game.readSave(g.slot).player.sideAt; document.getElementById('toasts').innerHTML = ''; g.load(keep); p.dead = false; g.save();
      ok('v0.9.34: changing difficulty (a day gets longer or shorter) moves the meal’s end, its start and the side dish’s time along with the clock, so the buff keeps its breaths; 配菜的時刻 is now saved', shifted && sv !== undefined, { shifted, sv }); }
    // S3：泡在水裡、在船上睡不得
    { const t0 = w.time; p.swimming = true; g.msgText = ''; g.sleep(); const no = w.time === t0 && /泡在水裡睡不得/.test(g.msgText); p.swimming = false;
      ok('v0.9.34: you cannot sleep while swimming, even right next to a bed (or on a boat)', no, g.msgText); }
    // S4、S5：鵬起時震、響；雷劈死守田的狸，說是狸、田邊不再生回來
    { const keepK = p.kun, keepFeats = (p.feats || []).slice(), keepFirsts = p.firsts && Object.assign({}, p.firsts); g.renderer.shake = 0; g.pengRise(); const shook = g.renderer.shake >= 0.6; if (g.talking) g.talkPick('last');
      p.kun = keepK; p.feats = keepFeats; p.firsts = keepFirsts; g.fx = g.fx.filter(f => f.type !== 'peng');
      E.list = []; const ck = (ox + 2) + ',' + (oy + 2); w.cats.set(ck, { x: ox + 2, y: oy + 2, t: w.time }); const cat = add('狸', ox + 2, oy + 2, { tame: true, home: ck }); document.getElementById('toasts').innerHTML = '';
      g.companionDied(cat, { type: '雷' }); const tt = document.getElementById('toasts').textContent, catOk = !w.cats.has(ck) && /狸死了/.test(tt) && /雷劈中了你的狸/.test(tt) && !/鷹/.test(tt) && !E.list.includes(cat);
      ok('v0.9.34: the 鵬 rising shakes the screen with thunder again (that line had slipped into a comment); a bolt killing the cat guarding your field says it was the cat, and the cat does not spawn back', shook && catOk, { shook, catOk, tt: tt.slice(0, 80) }); document.getElementById('toasts').innerHTML = ''; }
    // S6、S7：鵬帶船先落在海上的淼；海上收不到鷹就先不叫，上了岸再叫
    { const keepSail = p.sailing, keepSwim = p.swimming, keepShip = p.ship, keepHold = p.hold, keepBoss = p.bosses, R = G.WORLD_R, qq = G.zones(g.seed).find(z => z.id === '大風');
      p.swimming = false; p.hold = []; p.bosses = Object.assign({}, keepBoss); p.sailing = true; p.ship = { kind: '孤帆', n: '孤帆', hp: 100, x0: 0, y0: 0, dir: 'h' };
      const seaOk = []; for (const dx of [-170, 0, 170, 300]) { p.x = p.rx = Math.round(U.clamp(qq.x + dx, -0.6 * R, 0.6 * R)); p.y = p.ry = Math.round(-0.78 * R); const d = g.pengDest(); seaOk.push(!!d && w.shipFootprint(d.kind, d.r.x0, d.r.y0, d.r.dir).every(([x, y]) => w.get(x, y) === '淼')); }
      let sea = null; for (let y = Math.round(0.78 * R); y < R - 20 && !sea; y += 7) for (let x = -300; x <= 300 && !sea; x += 23) if (!g.freeNear(x, y, true, true) && w.get(x, y) === '淼') sea = [x, y];
      E.list = []; const ea = add('鷹', ox + 1, oy, { tame: true, sta: 100 }); p.x = p.rx = sea[0]; p.y = p.ry = sea[1]; g.gatherCompanions(); const waited = ea.x === ox + 1 && ea.y === oy && !!g.flockWait;
      p.sailing = false; p.ship = null; p.x = p.rx = ox; p.y = p.ry = oy; g.update(0.001); const came = U.cheb(ea.x, ea.y, p.x, p.y) <= 8 && !g.flockWait;
      p.sailing = keepSail; p.swimming = keepSwim; p.ship = keepShip; p.hold = keepHold; p.bosses = keepBoss;
      ok('v0.9.34: carrying a boat, the 鵬 sets you down on open sea (淼) rather than an inland lake or river; with no land within eight tiles the tame eagle is not sent home to the spawn — it is called over once you step ashore', seaOk.every(Boolean) && sea && waited && came, { seaOk, sea, waited, came }); }
    // S8：飛著時暫停了，Esc 關得掉
    { g.togglePause(); const was = g.paused; g.flight = { t: 0, dur: 16, x0: p.x, y0: p.y, x1: p.x, y1: p.y, sy: p.y }; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
      const closed = was && !g.paused; g.flight = null; document.body.classList.remove('flying'); if (g.paused) g.togglePause();
      ok('v0.9.34: paused in the middle of the 鵬’s flight, Esc closes the pause panel (all keys used to be swallowed during the flight)', closed, { was, now: g.paused }); }
    // S9：一百年以後也寫中文數字
    { const want = { 99: '九十九', 100: '一百', 101: '一百零一', 105: '一百零五', 110: '一百一十', 115: '一百一十五', 200: '二百', 1010: '一千零一十' }, got = {};
      for (const y of Object.keys(want).map(Number)) { let d = (y - 1) * 360 + 100; for (let i = 0; i < 4; i++) { const m = window.CAL.month(d); if (m.year === y) break; d += (y - m.year) * 360; } const m = window.CAL.month(d); got[y] = m.year === y ? m.yearName : '?' + m.year; }
      ok('v0.9.34: years past a hundred are written in Chinese numerals (第一百零五年), not 第105年', Object.keys(want).every(y => got[y] === '第' + want[y] + '年'), got); }
    for (const [k, v] of touched) { if (v === null) w.diff.delete(k); else w.diff.set(k, v); } w.ver++;
    p.tools = keepTools; p.tool = keepTool; p.x = p.rx = keepX; p.y = p.ry = keepY; p.fx = keepFx; p.fy = keepFy; p.sta = keepSta; p.cour = keepCour; p.atkT = 0; E.list = keepList; g.renderer.camInit = false; g.barSig = ''; g.buildBag(); }
  // ============ v0.9.33 神兵雙傷 ============
  { const keepTools = p.tools, keepTool = p.tool, keepX = p.x, keepY = p.y, keepFx = p.fx, keepFy = p.fy, keepSta = p.sta, keepCour = p.cour, keepList = g.ents.list.slice(), touched = new Map(), E = g.ents;
    const put = (x, y, ch) => { const k = x + ',' + y; if (!touched.has(k)) touched.set(k, w.diff.has(k) ? w.diff.get(k) : null); w.set(x, y, ch); };
    const ox = p.x, oy = p.y; for (let y = oy - 3; y <= oy + 3; y++) for (let x = ox - 3; x <= ox + 3; x++) put(x, y, '土');
    const D = G.DEFENSE, tab = D['狼'][0] === 0.1 && D['豹'][0] === 0.1 && D['虎'][0] === 0.15 && D['豬'][0] === 0.2 && D['牛'][0] === 0.25 && D['龜'][0] === 0.5 && !D['鹿'] && !D['蛇'] && !D['蛛'] && !D['蟾'] && !D['鷹']
      && ['狼', '豹', '虎', '豬', '牛', '龜'].every(t => D[t][1] === 0) && D['蜃'] + '' === '0.4,0' && D['齒'] + '' === '0.2,0' && D['雕'] + '' === '0.2,0.1' && D['畢'] + '' === '0.2,0.3' && D['豨'] + '' === '0.5,0.1' && D['修蛇'] + '' === '0.4,0.2' && D['大風'] + '' === '0.3,0.3' && !D['共工'];
    ok('v0.9.33: the defence table — ordinary beasts have only a physical hide (none for the small soft ones; wolf and leopard 10%, tiger 15%, boar 20%, bison 25%, the turtle’s shell 50%); minor and great bosses have hide and ward; 共工 is not in it (its forms decide)', tab, D);
    const give = (n) => { p.tools = [{ n, c: 1, dur: G.ITEMS[n].dur }]; p.tool = 0; p.atkT = 0; p.sta = 100; p.fx = 1; p.fy = 0; };
    const add = (t, x, y, o) => E.add(t, x, y, Object.assign({ moveT: 99, calm: 9, turnT: 99 }, o || {}));
    p.cour = g.levelAt(31); const raw = U.r4(g.godDmg('九閽鳴雷') * g.dmgMult());
    E.list = []; give('九閽鳴雷'); const hog = add('豨', ox + 1, oy), hh = hog.hp; g.msgText = ''; g.hammerStrike([hog]); const hamCd = p.atkT, dHog = U.r4(hh - hog.hp);
    const msgOk = /形 75、神 50/.test(g.msgText);   // v0.9.36 定名：形、神
    give('燭龍焚溟'); const tt0 = add('蜃', ox + 2, oy), s0 = tt0.hp; g.fireStrike([tt0]); const fireCd = p.atkT, dShen = U.r4(s0 - tt0.hp);
    give('青冥落羽'); E.list = []; const hp1 = add('雕', ox + 5, oy, { mode: 'circle', diveT: 99, cryT: 99 }), h1 = hp1.hp; g.bowShot(hp1); const bowCd = p.atkT, dHarpy = U.r4(h1 - hp1.hp);
    ok('v0.9.33: all three god weapons recover in one breath (was one and a half)', hamCd === 1 && fireCd === 1 && bowCd === 1, { hamCd, fireCd, bowCd });
    ok('v0.9.33: a god weapon’s blow splits physical and magic — 九閽鳴雷 72/48 on 封豨 (50% hide, 10% ward) lands 0.66 of it; 燭龍焚溟 36/84 on a 蜃 (40% hide) 0.88; 青冥落羽 60/60 on a 蠱雕 (20%, 10%) 0.85; the message names both parts',
      Math.abs(dHog - U.r4(raw * 0.66)) < 1e-6 && Math.abs(dShen - U.r4(raw * 0.88)) < 1e-6 && Math.abs(dHarpy - U.r4(raw * 0.85)) < 1e-6 && msgOk, { raw, dHog, dShen, dHarpy, msg: g.msgText });
    E.list = []; give('九閽鳴雷'); const tf = add('齒', ox + 1, oy, { fx: -1, fy: 0 }), tf0 = tf.hp; g.hammerStrike([tf]); const front = U.r4(tf0 - tf.hp);
    give('九閽鳴雷'); tf.fx = 0; tf.fy = 1; const ts0 = tf.hp; g.hammerStrike([tf]); const side = U.r4(ts0 - tf.hp);
    ok('v0.9.33: the 鑿齒’s shield stops only the physical part — 九閽鳴雷 from the front lands 0.448 of it (the magic goes through), from the side 0.88', Math.abs(front - U.r4(raw * 0.448)) < 1e-6 && Math.abs(side - U.r4(raw * 0.88)) < 1e-6, { front, side, raw });
    const m = g.dmgMult(); E.list = []; give('石刀'); const b1 = add('牛', ox + 1, oy, { angry: true }), b0 = b1.hp; g.pressGather(); const knife = U.r4(b0 - b1.hp);
    E.list = []; give('石斧'); const b2 = add('牛', ox + 1, oy, { angry: true }), b20 = b2.hp; g.pressGather(); const axe = U.r4(b20 - b2.hp);
    ok('v0.9.33: ordinary weapons do only physical damage, cut by the hide (a 刀 on a bison: 30 × 0.75); the 斧 cleaves armour — only half the hide counts (22.5 × 0.875)', Math.abs(knife - U.r4(30 * m * 0.75)) < 1e-6 && Math.abs(axe - U.r4(22.5 * m * 0.875)) < 1e-6, { knife, axe });
    const cx = g.codexDef({ id: '封豨' }), cg = g.codexDef({ id: '共工' }), ct = g.codexDef({ id: '鑿齒' });
    ok('v0.9.33: 共工 takes no hide or ward (its forms decide, as before); the 魔物誌 cards name each boss’s hide and ward', g.physK({ type: '共工' }, '刀') === 1 && /甲 50%、守 10%/.test(cx) && /海、陸、空哪一相/.test(cg) && /三分之二/.test(cg) && /甲 20%、守 無/.test(ct) && /神傷穿得過/.test(ct) && !/物|法/.test(cx + ct), { cx, cg, ct });
    for (const [k, v] of touched) { if (v === null) w.diff.delete(k); else w.diff.set(k, v); } w.ver++;
    p.tools = keepTools; p.tool = keepTool; p.x = keepX; p.y = keepY; p.fx = keepFx; p.fy = keepFy; p.sta = keepSta; p.cour = keepCour; p.atkT = 0; E.list = keepList; }
  // ============ v0.9.31 戈收回慢、南冥落腳避開青丘 ============
  { const keepTools = p.tools, keepTool = p.tool, keepX = p.x, keepY = p.y, keepFx = p.fx, keepFy = p.fy, keepSta = p.sta, keepList = g.ents.list.slice(), touched = new Map();
    const put = (x, y, ch) => { const k = x + ',' + y; if (!touched.has(k)) touched.set(k, w.diff.has(k) ? w.diff.get(k) : null); w.set(x, y, ch); };
    const ox = p.x, oy = p.y; for (let y = oy - 2; y <= oy + 2; y++) for (let x = ox - 2; x <= ox + 4; x++) put(x, y, '土');
    const give = (n) => { p.tools = [{ n, c: 1, dur: G.ITEMS[n].dur }]; p.tool = 0; p.atkT = 0; p.sta = 100; p.fx = 1; p.fy = 0; };
    const add = (t, x, y) => g.ents.add(t, x, y, { moveT: 99, calm: 9 });
    g.ents.list = []; give('石戈'); const pig = add('豬', ox + 1, oy), ph = pig.hp; g.pressGather(); const geCd = p.atkT, geHit = pig.hp < ph;
    g.ents.list = []; give('石刀'); add('豬', ox + 1, oy); g.pressGather(); const daoCd = p.atkT;
    g.ents.list = []; give('石劍'); add('豬', ox + 1, oy); g.pressGather(); const jianCd = p.atkT;
    g.ents.list = []; give('石斧'); add('豬', ox + 1, oy); g.pressGather(); const fuCd = p.atkT;
    const txt = /0\.6 息/.test(G.ITEMS['石戈'].flavor) && /0\.6 息/.test(G.ITEMS['鋼戈'].flavor) && /0\.6 息/.test(G.ITEMS['鎢鋼戈'].flavor);
    ok('v0.9.31: the 戈 recovers slower — 0.6 breaths after a thrust (刀 and 劍 0.45, 斧 0.675); damage per hit unchanged (a boar’s 20% hide aside, v0.9.33); the item texts say so', geHit && Math.abs(geCd - 0.6) < 1e-9 && Math.abs(daoCd - 0.45) < 1e-9 && Math.abs(jianCd - 0.45) < 1e-9 && Math.abs(fuCd - 0.675) < 1e-9 && (ph - pig.hp) === U.r4(30 * g.dmgMult() * 0.8) && txt, { geCd, daoCd, jianCd, fuCd, hit: ph - pig.hp, txt });
    for (const [k, v] of touched) { if (v === null) w.diff.delete(k); else w.diff.set(k, v); } w.ver++;
    p.tools = keepTools; p.tool = keepTool; p.x = keepX; p.y = keepY; p.fx = keepFx; p.fy = keepFy; p.sta = keepSta; p.atkT = 0; g.ents.list = keepList; }
  { const keepX = p.x, keepY = p.y, keepSail = p.sailing, keepSwim = p.swimming, keepShip = p.ship, keepHold = p.hold, keepK = p.kun, keepFeats = (p.feats || []).slice(), keepRg = p.regions, keepBoss = p.bosses, R = G.WORLD_R;
    const qq = G.zones(g.seed).find(z => z.id === '大風'), outQ = (d) => !!d && g.southSea(d.x, d.y) && Math.hypot(d.x - qq.x, d.y - qq.y) > 100 && !G.zoneAt(d.x, d.y, g.seed);
    p.sailing = false; p.swimming = false; p.ship = null; p.hold = []; p.bosses = Object.assign({}, keepBoss); delete p.bosses['大風'];
    const res = []; for (const dx of [-60, 0, 40]) { p.x = p.rx = Math.round(qq.x + dx); p.y = p.ry = Math.round(-0.78 * R); const d = g.pengDest(); res.push(d && [d.x, d.y, Math.round(Math.hypot(d.x - qq.x, d.y - qq.y))]); if (!outQ(d)) res.push('bad'); }
    const pushed = res.every(r => r !== 'bad' && r) && res.filter(Array.isArray).every(r => Math.abs(r[0] - qq.x) >= 60);
    ok('v0.9.31: taking off right north of 青丘, the 鵬 aims at least 170 tiles to the side of it and always lands inside 南冥 (south of 0.7R), outside 大風’s ground', pushed, { qq: [qq.x, qq.y], res });
    // v0.9.32（丙）：還沒斃的大魔王戰場外再留三十格——帶船、沒船都照這條；斃了大風就不另留
    const ring = (sail) => { const out = []; p.sailing = sail; p.ship = sail ? { kind: '孤帆', n: '孤帆', hp: 100, x0: 0, y0: 0, dir: 'h' } : null;
      for (const dx of [-170, -60, 0, 40, 170]) { p.x = p.rx = Math.round(qq.x + dx); p.y = p.ry = Math.round(-0.78 * R); const d = g.pengDest(); out.push(d ? Math.round(Math.hypot(d.x - qq.x, d.y - qq.y) * 10) / 10 : null); } return out; };
    const shipD = ring(true), landD = ring(false); p.sailing = false; p.ship = null;
    const margin = shipD.concat(landD).every(v => v !== null && v > 130);
    ok('v0.9.32: with 大風 still alive, the 鵬 never sets you down within 30 tiles of its ground (130 from the centre of 青丘) — by ship or on land', margin, { shipD, landD });
    p.x = p.rx = qq.x; p.y = p.ry = Math.round(-0.78 * R); p.kun = { st: 'peng', day: g.day(), rise: 1 }; p.feats = []; p.regions = {};
    const d = g.pengDest(); document.getElementById('toasts').innerHTML = ''; g.pengFly(d); for (let i = 0; i < 30 && g.flight; i++) g.flightTick(1);
    const t1 = document.getElementById('toasts').textContent, said = /青丘（大風的地界）在你的(東|西|南|北|東南|東北|西南|西北)方約 \d+ 格，大風還在/.test(t1);
    ok('v0.9.31: on landing in 南冥 the toast says which way 青丘 lies and how far, and that 大風 is still there', !g.flight && said, { said, t1: t1.slice(0, 220) });
    p.x = p.rx = keepX; p.y = p.ry = keepY; p.sailing = keepSail; p.swimming = keepSwim; p.ship = keepShip; p.hold = keepHold; p.kun = keepK; p.feats = keepFeats; p.regions = keepRg; p.bosses = keepBoss; g.renderer.camInit = false; g.barSig = ''; g.buildBag(); document.getElementById('toasts').innerHTML = ''; }
  // ============ v0.9.30 屋有其序：擺設照件數、擺得其所、倉廩實 ============
  { const D = XIEYI.DAY, keepX = p.x, keepY = p.y, keepFx = p.fx, keepFy = p.fy, keepTut = p.tut, keepSan = p.san, keepT = w.time, keepList = g.ents.list.slice(), keepGd = p.granDay, touched = new Map(), chestKeys = [];
    const put = (x, y, ch) => { const k = x + ',' + y; if (!touched.has(k)) touched.set(k, w.diff.has(k) ? w.diff.get(k) : null); w.set(x, y, ch); };
    const ox = p.x + 3, oy = p.y - 3;   // 外框九乘七、屋裡七乘五；南牆正中一扇門、北牆正中一扇窗
    const box = () => { for (let y = oy; y <= oy + 6; y++) for (let x = ox; x <= ox + 8; x++) put(x, y, (x === ox || x === ox + 8 || y === oy || y === oy + 6) ? '磚' : '土'); put(ox + 4, oy + 6, '門'); put(ox + 4, oy, '窗'); for (let x = ox - 1; x <= ox + 9; x++) put(x, oy + 7, '土'); };
    const tst = () => document.getElementById('toasts').textContent;
    g.ents.list = []; p.tut = {}; p.sailing = false; p.swimming = false; box();
    put(ox + 1, oy + 1, '床'); put(ox + 7, oy + 1, '灶'); put(ox + 7, oy + 5, '櫃');
    put(ox + 4, oy + 1, '几'); put(ox + 3, oy + 1, '盆'); put(ox + 1, oy + 5, '盆'); put(ox + 2, oy + 5, '盆'); put(ox + 4, oy + 4, '屏'); put(ox + 1, oy + 3, '案');
    const r1 = w.houseRoom(ox + 5, oy + 3), ds1 = g.decorSan(r1);
    const fitCh = r1 ? r1.fitList.map(f => f[2]).sort().join('') : '';
    ok('v0.9.30: decorations count by piece (a third 盆景 does not count — two of a kind at most), and well-placed ones count once more: 几 and 盆景 by the window, 屏 two tiles inside the door; the total is capped at +6', r1 && r1.kind === '居' && r1.pieces === 5 && r1.fit === 3 && fitCh === '几屏盆' && ds1.san === 6 && ds1.capped, { kind: r1 && r1.kind, pieces: r1 && r1.pieces, fit: r1 && r1.fit, fitCh, ds1 });
    put(ox + 4, oy + 4, '土'); put(ox + 2, oy + 4, '屏'); const r2 = w.houseRoom(ox + 5, oy + 3); put(ox + 2, oy + 4, '土'); put(ox + 5, oy + 4, '屏'); const r3 = w.houseRoom(ox + 5, oy + 3);
    ok('v0.9.30: a 屏 two tiles inside the door counts as well placed straight on or one tile aside; two tiles aside it does not', r2 && r2.fit === 2 && r3 && r3.fit === 3, { r2: r2 && r2.fit, r3: r3 && r3.fit });
    put(ox + 5, oy + 4, '土'); put(ox + 4, oy + 4, '屏');
    p.x = ox + 5; p.y = oy + 3; document.getElementById('toasts').innerHTML = ''; g.roomAt = null; g.roomId = null; g.roomTick(); const tipKind = /認出是「居」/.test(tst());
    g.roomAt = null; g.roomId = null; g.roomTick(); g.roomAt = null; g.roomId = 'x'; g.roomTick(); const tipFit = /當門立屏/.test(tst()) && /蕭牆/.test(tst()) && /几、案、盆景靠窗/.test(tst()) && p.tut.roomFit === 1;
    let nd = 400; while (window.CAL.term(nd).k === 3) nd++; w.time = nd * D + D * 0.95; g.sunC = null; p.x = ox + 2; p.y = oy + 1; p.fx = -1; p.fy = 0; p.san = 10; document.getElementById('toasts').innerHTML = '';
    const bonus = g.windowBonus(g.windowShare()), want = U.r4(10 + 20 * (1 + bonus) + 5 + 6); g.sleep();
    const slept = Math.abs(p.san - want) < 1e-6 && /睡在居裡 \+5/.test(tst()) && /屋裡擺設 5 件、擺得其所 3 件 \+6（最多 \+6）/.test(tst());
    ok('v0.9.30: sleeping in that 居 gives 20 + 5 + 6 (capped) and the toast names pieces and well-placed ones; the first well-placed piece explains itself once (here the 屏: 當門立屏, 蕭牆)', tipKind && tipFit && slept, { tipKind, tipFit, slept, san: p.san, want, toast: tst().slice(0, 160) });
    // 老屋子不吃虧：四樣各一件、不靠窗，照舊 +4
    box(); put(ox + 1, oy + 1, '床'); put(ox + 7, oy + 1, '灶'); put(ox + 7, oy + 5, '櫃'); put(ox + 4, oy, '磚'); put(ox + 2, oy + 3, '屏'); put(ox + 1, oy + 3, '案'); put(ox + 6, oy + 3, '几'); put(ox + 7, oy + 3, '盆');
    const r4 = w.houseRoom(ox + 4, oy + 2);
    ok('v0.9.30: a v0.9.26 house with one of each decoration and nothing by the window still gives +4 (no house loses what it had)', r4 && r4.pieces === 4 && r4.fit === 0 && r4.decor === 4 && g.decorSan(r4).san === 4, { pieces: r4 && r4.pieces, fit: r4 && r4.fit });
    // 倉廩實：兩件以上櫃甕、裝了四分之三的格子，每天頭一回進倉愜意 +1
    box(); put(ox + 1, oy + 1, '櫃'); put(ox + 2, oy + 1, '甕'); const ka = (ox + 1) + ',' + (oy + 1), kb = (ox + 2) + ',' + (oy + 1); chestKeys.push(ka, kb);
    const fill = (n) => Array.from({ length: n }, () => ({ n: '石', c: 1 }));
    w.chests.set(ka, fill(20)); w.chests.set(kb, fill(6)); const cang = w.houseRoom(ox + 4, oy + 3), half = g.granary(cang);
    p.x = ox + 4; p.y = oy + 3; p.san = 50; p.granDay = undefined; g.roomAt = null; g.roomId = null; g.roomTick(); const noGain = p.san === 50;
    w.chests.set(kb, fill(7)); g.roomAt = null; g.roomId = null; g.msgText = ''; g.roomTick(); const in1 = p.san, said = /倉廩實則知禮節/.test(g.msgText);
    g.roomAt = null; g.roomId = null; g.roomTick(); const in2 = p.san;
    put(ox + 2, oy + 1, '土'); const one = g.granary(w.houseRoom(ox + 4, oy + 3));
    ok('v0.9.30: a 倉 with two or more 櫃甕 filled three quarters (27 of 36 slots) is 倉廩實 — the first entry each day gives 愜意 +1; 26 slots, or a single 櫃, is not', cang && cang.kind === '倉' && half && !half.full && half.cap === 36 && noGain && in1 === 51 && said && in2 === 51 && one && !one.full, { kind: cang && cang.kind, half, noGain, in1, said, in2, one });
    p.granDay = g.day(); g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
    ok('v0.9.30: the 倉廩實 day is saved with the player', sv.player.granDay === g.day(), { gd: sv.player.granDay });
    for (const k of chestKeys) w.chests.delete(k);
    for (const [k, v] of touched) { if (v === null) w.diff.delete(k); else w.diff.set(k, v); } w.ver++;
    p.x = keepX; p.y = keepY; p.fx = keepFx; p.fy = keepFy; p.tut = keepTut; p.san = keepSan; p.granDay = keepGd; w.time = keepT; g.sunC = null; g.ents.list = keepList; g.roomAt = null; g.roomId = null; document.getElementById('toasts').innerHTML = ''; }
  // ============ v0.9.28 點擊用戈 ============
  { const keepTools = p.tools, keepTool = p.tool, keepX = p.x, keepY = p.y, keepFx = p.fx, keepFy = p.fy, keepSta = p.sta, keepList = g.ents.list.slice(), touched = new Map();
    const put = (x, y, ch) => { const k = x + ',' + y; if (!touched.has(k)) touched.set(k, w.diff.has(k) ? w.diff.get(k) : null); w.set(x, y, ch); };
    const ox = p.x, oy = p.y; for (let y = oy - 4; y <= oy + 4; y++) for (let x = ox - 4; x <= ox + 4; x++) put(x, y, '土');
    const give = (n) => { p.tools = [{ n, c: 1, dur: G.ITEMS[n].dur }]; p.tool = 0; p.atkT = 0; p.sta = 100; p.fx = 1; p.fy = 0; p.x = p.rx = ox; p.y = p.ry = oy; };
    const add = (t, x, y) => g.ents.add(t, x, y, { moveT: 99, calm: 9 }), m = g.dmgMult();
    g.ents.list = []; give('石戈'); const d1 = add('狼', ox + 2, oy - 2), h1 = d1.hp; const diag = g.geClick(d1) && p.fx === 1 && p.fy === -1 && (h1 - d1.hp) === U.r4(30 * m * 0.9);   // v0.9.33：狼一成物盾
    g.ents.list = []; give('石戈'); const d3 = add('狼', ox - 3, oy), h3 = d3.hp; const tip = g.geClick(d3) && p.fx === -1 && p.fy === 0 && Math.abs((h3 - d3.hp) - 15 * m * 0.9) < 1e-9;
    g.ents.list = []; give('石戈'); const off = add('狼', ox + 2, oy + 1), ho = off.hp; const offLine = !g.geClick(off) && off.hp === ho && p.fx === 1 && p.fy === 0;
    g.ents.list = []; give('石戈'); add('鹿', ox, oy + 1); const behind = add('狼', ox, oy + 2), hb = behind.hp; const blocked = !g.geClick(behind) && behind.hp === hb;
    g.ents.list = []; give('石戈'); put(ox, oy - 1, '磚'); const walled = add('狼', ox, oy - 2), hw = walled.hp; const wall = !g.geClick(walled) && walled.hp === hw; put(ox, oy - 1, '土');
    g.ents.list = []; give('石刀'); const kn = add('狼', ox + 2, oy), hk = kn.hp; const knife = !g.geClick(kn) && kn.hp === hk;
    ok('v0.9.28: holding a 戈, clicking a beast two or three tiles away in a straight line (any of eight directions) turns to it and thrusts — full at two, half at three; off the line, behind another creature, behind a wall, or holding a 刀, it does not', diag && tip && offLine && blocked && wall && knife, { diag, tip, offLine, blocked, wall, knife });
    // 真的點一下畫布：照那隻畫在哪裡算
    g.ents.list = []; give('石戈'); const ck = add('豬', ox + 3, oy), hc = ck.hp; await sleep(80);   // 用野豬：白天的狼等這一下會被收走
    { const r = g.renderer, T = r.tile, cx = (ck.rx + 0.5 - r.camX) * T + r.w / 2, cy = (ck.ry + 0.5 - r.camY) * T + r.h / 2, cv = document.getElementById('world'), bb = cv.getBoundingClientRect();
      cv.dispatchEvent(new MouseEvent('mousedown', { clientX: bb.left + cx, clientY: bb.top + cy, bubbles: true, button: 0 })); }
    ok('v0.9.28: …and a real click on the canvas does it too, instead of walking over (no path is set)', Math.abs((hc - ck.hp) - 15 * m * 0.8) < 1e-9 && !g.path && !g.follow, { hit: hc - ck.hp, path: !!g.path, follow: !!g.follow });
    // v0.9.29 自查：神獸不搆；按 E 不搆鹿（點的才搆）；門擋得住；剛惹惱的才算順手砍得到
    const divine = !g.geAim({ type: '玄武', hp: 9999 }, true) && !g.geAim({ type: '白虎', hp: 9999 }) && !g.sideOk({ type: '青龍', hp: 9999 });
    g.ents.list = []; give('石戈'); const dr = add('鹿', ox + 2, oy), hd = dr.hp; const eSkip = !g.geTarget(); const clickDeer = g.geClick(dr) && dr.hp < hd;
    g.ents.list = []; give('石戈'); put(ox + 1, oy, '門'); const dw = add('豬', ox + 2, oy), hdw = dw.hp; const door = !g.geTarget() && !g.geClick(dw) && dw.hp === hdw; put(ox + 1, oy, '土');
    const oldAngry = !g.sideOk({ type: '鹿', angry: true, angryAt: w.time - 60, hp: 30 }) && g.sideOk({ type: '鹿', angry: true, angryAt: w.time - 1, hp: 30 });
    ok('v0.9.29 self-check: the 戈 never reaches the four divine beasts; E does not reach a deer (a click does); a door in between stops it; a long-ago hit no longer makes a deer side-hittable', divine && eSkip && clickDeer && door && oldAngry, { divine, eSkip, clickDeer, door, oldAngry });
    // 匾：每天頭一回進門的 +1 記在人身上、存檔；騎鵬：還沒答就讀檔會再問一次
    { const keepKun = p.kun, keepPd = p.plaqueDay; p.plaqueDay = { '1,2': g.day() }; g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot)));
      const pdSaved = sv.player.plaqueDay && sv.player.plaqueDay['1,2'] === g.day();
      p.kun = { st: 'peng', day: g.day(), rise: 1, ask: 1 }; g.pengReasked = false; g.talking = null; g.kunAcc = 0; g.kunTick(1.1); const asked = !!g.talking && /乘鵬南去/.test(document.getElementById('talk').textContent);
      if (g.talking) g.talkPick(1); g.kunAcc = 0; g.kunTick(1.1); const once = !g.talking;
      p.kun = keepKun; p.plaqueDay = keepPd; g.pengReasked = false;
      ok('v0.9.29 self-check: the plaque\'s once-a-day +1 is saved; an unanswered 鵬 offer is asked again (once) after a reload', pdSaved && asked && once, { pdSaved, asked, once }); }
    g.stopWalk(); g.ents.list = keepList; p.tools = keepTools; p.tool = keepTool; p.x = p.rx = keepX; p.y = p.ry = keepY; p.fx = keepFx; p.fy = keepFy; p.sta = keepSta; p.atkT = 0;
    for (const [k, v] of touched) { if (v === null) w.diff.delete(k); else w.diff.set(k, v); } w.ver++; }
  // ============ v0.9.27 兵器有形 ============
  { const keepTools = p.tools, keepTool = p.tool, keepX = p.x, keepY = p.y, keepFx = p.fx, keepFy = p.fy, keepSta = p.sta, keepList = g.ents.list.slice(), touched = new Map();
    const put = (x, y, ch) => { const k = x + ',' + y; if (!touched.has(k)) touched.set(k, w.diff.has(k) ? w.diff.get(k) : null); w.set(x, y, ch); };
    const ox = p.x, oy = p.y; for (let y = oy - 3; y <= oy + 3; y++) for (let x = ox - 3; x <= ox + 4; x++) put(x, y, '土');
    const give = (n) => { p.tools = [{ n, c: 1, dur: G.ITEMS[n].dur }]; p.tool = 0; p.atkT = 0; p.sta = 100; p.fx = 1; p.fy = 0; };
    const add = (t, x, y) => g.ents.add(t, x, y, { moveT: 99, calm: 9 }), m = g.dmgMult(), W = 0.9;   // v0.9.33：狼有一成物盾（W），斧破甲只吃一半
    g.ents.list = []; give('石刀'); const a = add('狼', ox + 1, oy), b = add('狼', ox + 1, oy - 1), c = add('狼', ox + 1, oy + 1), far = add('狼', ox + 2, oy), h0 = a.hp; g.msgText = ''; g.pressGather();
    const knife = [h0 - a.hp, h0 - b.hp, h0 - c.hp, h0 - far.hp], swept = knife[0] === U.r4(30 * m * W) && knife[1] === U.r4(30 * m * W) && knife[2] === U.r4(30 * m * W) && knife[3] === 0 && /橫掃，也砍中了/.test(g.msgText);
    g.ents.list = []; give('石刀'); add('狼', ox + 1, oy); const bi = add('牛', ox + 1, oy - 1), bh = bi.hp; g.pressGather(); const spared = bi.hp === bh && !bi.angry;
    ok('v0.9.27: a 刀 sweeps the three tiles in front (straight and both diagonals) — each wolf takes one full hit, the one two tiles away none; a calm bison on the side is not hit', swept && spared, { knife, spared, msg: g.msgText });
    g.ents.list = []; give('石劍'); const s1 = add('狼', ox + 1, oy), s2 = add('狼', ox + 2, oy), sh = s1.hp; g.pressGather(); const sword = (sh - s1.hp) === U.r4(40 * m * W) && (sh - s2.hp) === U.r4(40 * m * W);
    g.ents.list = []; give('石斧'); const x1 = add('狼', ox + 1, oy), xh = x1.hp; g.pressGather(); const axe = Math.abs((xh - x1.hp) - 15 * 1.5 * m * 0.95) < 1e-9 && Math.abs(p.atkT - 0.45 * 1.5) < 1e-9;
    ok('v0.9.27: a 劍 thrusts through the one in front to the tile behind (both take a full hit); an 斧 hits half again as hard but swings half again as slow (same damage per breath)', sword && axe, { sword, axe, atkT: p.atkT });
    g.ents.list = []; give('石戈'); const q1 = add('狼', ox + 1, oy), q2 = add('狼', ox + 2, oy), q3 = add('狼', ox + 3, oy), qh = q1.hp; g.msgText = ''; g.pressGather();
    const thrust = (qh - q1.hp) === U.r4(30 * m * W) && (qh - q2.hp) === U.r4(30 * m * W) && Math.abs((qh - q3.hp) - 15 * m * W) < 1e-9 && /這一戈刺過去/.test(g.msgText) && /戈尖，減半/.test(g.msgText), thrustMsg = g.msgText;
    g.ents.list = []; give('石戈'); const g1 = add('狼', ox + 2, oy), gh = g1.hp; g.msgText = ''; g.pressGather(); const reach = (gh - g1.hp) === U.r4(30 * m * W) && /搆到兩格外/.test(g.msgText);
    g.ents.list = []; give('石戈'); const t1 = add('狼', ox + 3, oy), th = t1.hp; g.msgText = ''; g.pressGather(); const tip = Math.abs((th - t1.hp) - 15 * m * W) < 1e-9 && /戈尖搆到三格外/.test(g.msgText) && /只吃一半/.test(g.msgText);
    g.ents.list = []; give('石戈'); put(ox + 1, oy, '磚'); const g2 = add('狼', ox + 2, oy), gh2 = g2.hp; g.pressGather(); const wall = g2.hp === gh2; put(ox + 1, oy, '土');
    g.ents.list = []; give('石戈'); put(ox + 2, oy, '磚'); const w1 = add('狼', ox + 1, oy), w3 = add('狼', ox + 3, oy), wh = w3.hp; g.pressGather(); const wall2 = (wh - w1.hp) === U.r4(30 * m * W) && w3.hp === wh; put(ox + 2, oy, '土');
    const recs = ['grind', 'forge', 'forgew'].every(id => G.RECIPES.find(r => r.id === id).choose.some(n => G.ITEMS[n] && G.ITEMS[n].tool === '戈')) && G.ITEMS['鎢鋼戈'].tung && g.toolGroup('石戈') === 'weapon' && g.meltYield('鋼戈').out === '鐵';
    ok('v0.9.27: the new 戈 (stone, steel, tungsten — as heavy as the 刀) thrusts three tiles in a line: the first two take a full hit, the third (the tip) half; with the front empty it reaches two or three tiles ahead; a wall stops it there; it is a weapon, forged and repaired like the others', thrust && reach && tip && wall && wall2 && recs, { thrust, reach, tip, wall, wall2, recs, thrustMsg, msg: g.msgText });
    g.ents.list = []; give('石刀'); const hog = add('豨', ox + 1, oy - 1), hh = hog.hp; g.pressGather(); const once = (hh - hog.hp) === U.r4(30 * m * 0.5);   // v0.9.33：封豨物盾五成
    ok('v0.9.27: a big boss (封豨, two by two) under a 刀 sweep that covers two of its tiles still takes one hit — boss balance unchanged', once, { hit: hh - hog.hp, m });
    g.ents.list = keepList; p.tools = keepTools; p.tool = keepTool; p.x = keepX; p.y = keepY; p.fx = keepFx; p.fy = keepFy; p.sta = keepSta; p.atkT = 0;
    for (const [k, v] of touched) { if (v === null) w.diff.delete(k); else w.diff.set(k, v); } w.ver++; }
  // ============ v0.9.26 屋有其用、擺設與匾、騎鵬一程 ============
  { const D = XIEYI.DAY, keepBag = p.bag, keepSel = p.sel, keepX = p.x, keepY = p.y, keepFx = p.fx, keepFy = p.fy, keepTut = p.tut, keepSan = p.san, keepT = w.time, keepList = g.ents.list.slice(), keepPlq = new Map(w.plaques), keepFeats = (p.feats || []).slice(), touched = new Map(), chestKeys = [], stoveKeys = [];
    const put = (x, y, ch) => { const k = x + ',' + y; if (!touched.has(k)) touched.set(k, w.diff.has(k) ? w.diff.get(k) : null); w.set(x, y, ch); };
    const ox = p.x + 3, oy = p.y - 2;   // 外框七乘五、屋裡五乘三，南牆正中一扇門
    const box = () => { for (let y = oy; y <= oy + 4; y++) for (let x = ox; x <= ox + 6; x++) put(x, y, (x === ox || x === ox + 6 || y === oy || y === oy + 4) ? '磚' : '土'); put(ox + 3, oy + 4, '門'); for (let x = ox - 1; x <= ox + 7; x++) put(x, oy + 5, '土'); };
    const tst = () => document.getElementById('toasts').textContent;
    g.ents.list = []; p.tut = {}; p.sailing = false; p.swimming = false; box();
    // 居：床、灶、櫃，都貼著屋裡的地
    put(ox + 1, oy + 1, '床'); put(ox + 5, oy + 1, '灶'); put(ox + 5, oy + 3, '櫃');
    const rj = w.houseRoom(ox + 3, oy + 2); p.x = ox + 3; p.y = oy + 2; document.getElementById('toasts').innerHTML = ''; g.roomAt = null; g.roomId = null; g.roomTick();
    ok('v0.9.26: a house you built with a bed, a stove and a chest is recognized as 居 (room cells, door, status label, a one-time tip)', rj && rj.kind === '居' && rj.cells.length === 12 && rj.doors[0] === (ox + 3) + ',' + (oy + 4) && g.roomLabel() === ' · 居' && /認出是「居」/.test(tst()) && p.tut['room居'] === 1, { kind: rj && rj.kind, cells: rj && rj.cells.length, label: g.roomLabel() });
    // 擺設：屏、盆景兩樣；睡在居裡 +5、擺設每樣 +1
    put(ox + 1, oy + 3, '屏'); put(ox + 3, oy + 1, '盆'); const rd = w.houseRoom(ox + 3, oy + 2);
    let nd = 400; while (window.CAL.term(nd).k === 3) nd++; w.time = nd * D + D * 0.95; g.sunC = null; p.x = ox + 2; p.y = oy + 1; p.fx = -1; p.fy = 0; p.san = 10; document.getElementById('toasts').innerHTML = ''; g.sleep();
    const slept = p.san === 10 + 20 + 5 + 2 && /睡在居裡 \+5/.test(tst()) && /屋裡擺設 2 件 \+2/.test(tst());
    const recs = ['screen', 'table', 'stool', 'bonsai', 'plaque'].map(id => G.RECIPES.find(r => r.id === id)).filter(Boolean), tables = recs.length === 5 && ['屏', '案', '几', '盆'].every(c => G.DB[c] && G.DB[c].place) && G.item('盆景').tile === '盆' && G.KILN['陶盆'] && G.KILN['陶盆'].need['埴'] === 1;
    ok('v0.9.26: decorations (屏、案、几、盆景) are craftable and placeable; sleeping in a 居 with two of them gives 20 + 5 + 2 愜意', rd && rd.decor === 2 && slept && tables, { decor: rd && rd.decor, san: p.san, tables });
    // 丹房：鼎與燈、沒有床；鼎省四分之一的柴
    box(); put(ox + 1, oy + 1, '鼎'); put(ox + 5, oy + 1, '燈'); put(ox + 1, oy - 3, '鼎');
    const kIn = (ox + 1) + ',' + (oy + 1), kOut = (ox + 1) + ',' + (oy - 3); stoveKeys.push(kIn, kOut); w.stoves.set(kIn, 100); w.stoves.set(kOut, 100); w.step(p.x, p.y);
    const dan = w.houseRoom(ox + 3, oy + 2);
    ok('v0.9.26: a house with a 鼎 and a lamp but no bed is a 丹房; its 鼎 burns fuel at three quarters the rate (alchemy odds untouched)', dan && dan.kind === '丹房' && Math.abs(w.stoves.get(kIn) - (100 - 0.5 * 0.75)) < 1e-9 && Math.abs(w.stoves.get(kOut) - 99.5) < 1e-9, { kind: dan && dan.kind, fin: w.stoves.get(kIn), fout: w.stoves.get(kOut) });
    // 倉：只有櫃；櫃裡的果不醉、穀變陳慢一半
    box(); put(ox + 1, oy + 1, '櫃'); const kc = (ox + 1) + ',' + (oy + 1); chestKeys.push(kc); const today = g.day(); w.chests.set(kc, [{ n: '果', c: 1, ds: [today] }, { n: '黍', c: 1, ds: [today] }]);
    const cang = w.houseRoom(ox + 3, oy + 2); g.jarAge(10); const cb = w.chests.get(kc);
    put(ox + 5, oy + 1, '床'); const notCang = w.houseRoom(ox + 3, oy + 2).kind !== '倉'; const before = cb[0].ds[0]; g.jarAge(4); const still = cb[0].ds[0] === before;
    ok('v0.9.26: a house with only chests is a 倉 — its 櫃 keeps food like a 甕 (fruit does not age, grain ages half as fast); add a bed and it is no longer a 倉', cang && cang.kind === '倉' && cb[0].ds[0] === today + 10 && cb[1].ds[0] === today + 5 && notCang && still, { kind: cang && cang.kind, fruit: cb[0].ds, grain: cb[1].ds, notCang, still });
    // 匾：面向門按 F 挑字；一間一塊；每天頭一回進門愜意 +1；拆門連匾收回
    box(); put(ox + 1, oy + 1, '床'); put(ox + 5, oy + 1, '灶'); put(ox + 5, oy + 3, '櫃');
    p.x = ox + 3; p.y = oy + 5; p.fx = 0; p.fy = -1; p.bag = [{ n: '匾', c: 2 }]; p.sel = 0; g.barSig = ''; g.pressPlace();
    const asked = !!g.talking && document.getElementById('talk-title').textContent === '題匾' && g.talking.choices.length === 8, first = g.talking ? g.talking.choices[0].label : '';
    g.talkPick(6); const page2 = g.talking ? g.talking.choices[0].label : ''; g.talkPick(0); const dk = (ox + 3) + ',' + (oy + 4), nm = w.plaques.get(dk);
    const hung = !!nm && nm === page2 && page2 !== first && g.count('匾') === 1 && G.PLAQUES.some(q => q.nm === nm && /（/.test(q.src));
    g.msgText = ''; g.pressPlace(); const once = !g.talking && /已經掛了/.test(g.msgText) && g.count('匾') === 1;
    p.x = ox + 3; p.y = oy + 2; p.san = 50; g.roomAt = null; g.roomId = null; g.plaqueDay = {}; g.roomTick(); const in1 = p.san; g.roomAt = null; g.roomId = null; g.roomTick(); const in2 = p.san;
    const lab = g.roomLabel(), avail = g.plaqueList().every(q => q.nm !== nm);
    ok('v0.9.26: a 匾 is hung by facing your house’s door with F — pick two characters from classical lines (six a page, 換一批); one per house; the status shows 「…」居; the first entry each day gives 愜意 +1; that name is not offered again', asked && hung && once && in1 === 51 && in2 === 51 && lab === ' · 「' + nm + '」居' && avail, { asked, first, page2, nm, once, in1, in2, lab });
    const saved = JSON.parse(JSON.stringify(w.serialize())), w2 = new window.World(w.seed); w2.restore(saved); const kept = w2.plaques.get(dk) === nm;
    g.finishGather({ x: ox + 3, y: oy + 4, ch: '門', t: 1, dur: 1 }); const back = !w.plaques.has(dk) && g.count('匾') === 2 && w.get(ox + 3, oy + 4) !== '門';
    put(ox + 3, oy + 4, '門'); w.plaques.set(dk, nm); g.msgText = ''; w.set(ox + 3, oy + 4, '墟'); const lost = !w.plaques.has(dk) && /摔裂/.test(g.msgText);
    ok('v0.9.26: plaques are saved and read back; taking the door down returns the 匾; a door knocked down loses it', kept && back && lost, { kept, back, lost });
    for (const k of chestKeys) w.chests.delete(k); for (const k of stoveKeys) w.stoves.delete(k);
    for (const [k, v] of touched) { if (v === null) w.diff.delete(k); else w.diff.set(k, v); } w.ver++;
    w.plaques = keepPlq; p.bag = keepBag; p.sel = keepSel; p.x = keepX; p.y = keepY; p.fx = keepFx; p.fy = keepFy; p.tut = keepTut; p.san = keepSan; w.time = keepT; g.sunC = null; g.ents.list = keepList; g.barSig = ''; document.getElementById('toasts').innerHTML = ''; }
  { const keepX = p.x, keepY = p.y, keepSail = p.sailing, keepSwim = p.swimming, keepShip = p.ship, keepHold = p.hold, keepK = p.kun, keepFeats = (p.feats || []).slice(), keepRg = p.regions, keepFight = p.fight, R = G.WORLD_R;
    const at = g.nearestTile(0, Math.round(-0.78 * R), (x, y) => w.raw(x, y) === '淼' && w.shipFits('孤帆', x, y, (a, b) => g.shipWater(a, b), 'h'), 80);
    p.x = p.rx = at[0]; p.y = p.ry = at[1]; p.sailing = true; p.swimming = false; p.ship = { kind: '孤帆', n: '孤帆', hp: 100, x0: at[0], y0: at[1], dir: 'h', t: w.time }; p.hold = []; p.kun = { st: 'peng', day: g.day(), rise: 1 }; p.feats = []; p.regions = {};
    g.pengAsk(); const offer = !!g.talking && document.getElementById('talk-title').textContent === '乘鵬南去？' && !g.talking.choices[0].off; g.talkPick('last');
    p.fight = { id: '封豨' }; g.pengAsk(); const busy = !!g.talking && g.talking.choices[0].off === true && /戰事掛著/.test(document.getElementById('talk-text').textContent); g.talkPick('last'); p.fight = keepFight;
    const dest = g.pengDest(), destOk = dest && dest.ship === 'deck' && g.southSea(dest.x, dest.y) && !G.zoneAt(dest.x, dest.y, g.seed) && w.shipFits('孤帆', dest.x, dest.y, (a, b) => g.shipWater(a, b), dest.r.dir);
    ok('v0.9.26: watching the 鯤 become the 鵬 in 北冥 offers a ride south (not while a fight is on); the landing spot is open sea in 南冥 that fits your ship, outside any boss ground', offer && busy && destOk, { offer, busy, dest: dest && [dest.x, dest.y, dest.ship] });
    g.pengFly(dest); const flying = !!g.flight && document.body.classList.contains('flying'); g.flightTick(5); const midY = p.ry, midSeen = w.isSeen(Math.round(p.rx), Math.round(p.ry)); for (let i = 0; i < 20 && g.flight; i++) g.flightTick(1);
    const landed = !g.flight && !document.body.classList.contains('flying') && p.sailing && p.ship && p.ship.x0 === dest.x && p.ship.y0 === dest.y && p.x === dest.x && p.y === dest.y && p.regions['南冥'] && p.feats.some(f => f.id === '扶搖') && p.kun.rode === g.day() && /南冥者，天池也/.test(document.getElementById('toasts').textContent) && g.placeName().indexOf('南冥') === 0;
    ok('v0.9.26: the flight carries you and your ship across the whole paper in sixteen breaths (the strip below is marked on the big map); you land on your ship in 南冥 (扶搖 in the achievements)', flying && midY > at[1] && midY < dest.y && midSeen && landed, { flying, midY, midSeen, landed, x: p.x, y: p.y });
    p.sailing = false; p.swimming = true; p.ship = null; p.hold = [{ n: '孤帆', c: 1, ship: { hp: 100 } }]; p.x = at[0]; p.y = at[1]; const dh = g.pengDest();
    p.hold = []; const dl = g.pengDest(), landOk = dl && !dl.ship && G.DB[w.get(dl.x, dl.y)].kind !== 'water';
    ok('v0.9.26: swimming with a ship in the hold, the 鵬 sets you down on it in 南冥; with no ship at all it puts you on the nearest shore', dh && dh.ship === 'hold' && dh.kind === '孤帆' && landOk, { dh: dh && dh.ship, dl: dl && [dl.x, dl.y, w.get(dl.x, dl.y)] });
    p.x = p.rx = keepX; p.y = p.ry = keepY; p.sailing = keepSail; p.swimming = keepSwim; p.ship = keepShip; p.hold = keepHold; p.kun = keepK; p.feats = keepFeats; p.regions = keepRg; g.renderer.camInit = false; g.barSig = ''; g.buildBag(); document.getElementById('toasts').innerHTML = ''; }
  // ============ v0.9.25 魄跟著夜長、打雀招蝗 ============
  { const C = window.CAL, D = XIEYI.DAY, keepT = w.time, keepDiff = g.diff;
    const capAt = (n, k) => { g.diff = XIEYI.DIFF[k]; w.time = D * (n - 1) + D * 0.98; return g.ghostCap(); };
    let win = 0, sum = 0, eq = 0; for (let n = 361; n <= 720; n++) { const L = g.nightLen(n); if (!win || L > g.nightLen(win)) win = n; if (!sum || L < g.nightLen(sum)) sum = n; if (!eq || Math.abs(L - 0.5) < Math.abs(g.nightLen(eq) - 0.5)) eq = n; }
    const capW = capAt(win, 'normal'), capS = capAt(sum, 'normal'), capE = capAt(eq, 'normal'), capWH = capAt(win, 'hard'), capSH = capAt(sum, 'hard'), capWE = capAt(win, 'easy');
    ok('v0.9.25: the 魄 cap follows the length of the night — around the winter solstice eight becomes seven (ten becomes nine on hard); summer and the equinoxes keep the full cap', capW === 7 && capS === 8 && capE === 8 && capWH === 9 && capSH === 10 && capWE === 7, { win, sum, eq, capW, capS, capE, capWH, capSH, capWE });
    const LW = g.nightLen(win), LS = g.nightLen(sum), kS = (w.time = D * (sum - 1) + D * 0.98, g.nightK()), kW = (w.time = D * (win - 1) + D * 0.98, g.nightK());
    ok('v0.9.25: night length is 41–59% of a day; the factor is half a day ÷ the night (only when longer), so cap × night stays about the same as at the equinox', LW > 0.58 && LW < 0.6 && LS > 0.4 && LS < 0.42 && kS === 1 && Math.abs(kW - 0.5 / LW) < 1e-9 && Math.abs(capW * LW - 8 * 0.5) < 0.4, { LW, LS, kS, kW });
    const early = capAt(13 + 360 * 2 + 300, 'normal'); let lowWin = 360 * 3 + 300; while (g.nightLen(lowWin) < 0.58) lowWin++;
    g.diff = XIEYI.DIFF.normal; const keepGhost = g.diff.ghost; g.diff.ghost = lowWin - 1; const tiny = capAt(lowWin, 'normal'); g.diff.ghost = keepGhost;
    ok('v0.9.25: small caps round back up — the first night of 魄 in deep winter still has two (never less than one)', tiny === 2 && early >= 1, { tiny, early });
    { // v0.9.80 使用者定：魄的數目照原本的頭一夜（初履逍遙廿一、人間十三、宗師九）算——提早來的那幾夜都是兩隻
      const nk = g.nightK; g.nightK = () => 1;
      const c = {}; for (const [k, ns] of Object.entries({ story: [18, 20, 21, 23, 25], easy: [15, 19, 21, 23, 25], normal: [12, 13, 15, 17], hard: [9, 11, 13] })) c[k] = ns.map(n => capAt(n, k));
      g.nightK = nk;
      ok('v0.9.80: the number of 魄 counts from the old first night — 逍遙 and 初履 have two from their first night (18, 15) through night 22 and three on 23 (not five on 21 as in v0.9.73); 人間 two on 12–14, three on 15; 宗師 unchanged', JSON.stringify(c) === JSON.stringify({ story: [2, 2, 2, 3, 4], easy: [2, 2, 2, 3, 4], normal: [2, 2, 3, 4], hard: [2, 3, 4] }), c); }
    g.diff = keepDiff; w.time = keepT; }
  { const D = XIEYI.DAY, S = window.World.SPARROW, keepT = w.time, keepKills = w.sparrowKills.slice(), keepNow = U.trueRand, keepList = g.ents.list.slice(), keepTut = p.tut, keepLoc = w.locust, keepCropDay = w.cropDay, touched = new Map(), keepCrops = new Map(w.crops);
    const put = (x, y, ch) => { const k = x + ',' + y; if (!touched.has(k)) touched.set(k, w.diff.has(k) ? w.diff.get(k) : null); w.set(x, y, ch); };
    let d = 360 * 4; while (window.CAL.term(d).k !== 11) d++; w.time = d * D + D * 0.5; w.sparrowKills = []; w.locust = null; p.tut = {}; g.ents.list = [];
    const ox = p.x, oy = p.y, A = [], B = []; for (let i = 0; i < 8; i++) { put(ox + 2 + i, oy + 2, '田'); w.plant(ox + 2 + i, oy + 2, '黍'); A.push((ox + 2 + i) + ',' + (oy + 2)); put(ox + 60 + i, oy + 2, '田'); w.plant(ox + 60 + i, oy + 2, '黍'); B.push((ox + 60 + i) + ',' + (oy + 2)); }
    const killAt = (x, y) => { const e = g.ents.add('雀', x, y, { moveT: 99 }); g.kill(e); return e; };
    document.getElementById('toasts').innerHTML = ''; g.msgText = '';
    for (let i = 0; i < 3; i++) killAt(ox + 4, oy + 4);
    const b3 = w.locustBoost(), quiet = b3.k === 1 && b3.over === 0 && b3.n === 3 && /雀落了下來，不動了。/.test(g.msgText) && !/打死了/.test(g.msgText) && !/雀打得太兇/.test(document.getElementById('toasts').textContent);
    killAt(ox + 5, oy + 4); const b4 = w.locustBoost(), tipped = b4.k === 1.25 && b4.over === 1 && /雀打得太兇/.test(document.getElementById('toasts').textContent) && p.tut.sparrowLocust === 1 && b4.at.every(k => A.includes(k)) && b4.at.length === A.length;
    killAt(ox + 5, oy + 4); const msg5 = /打死了 5 隻雀，蝗 ×1\.5/.test(g.msgText);
    ok('v0.9.25: up to three sparrows killed near your fields in a year cost nothing; the fourth shows a one-time tip and makes locusts ×1.25 around those fields; after that each kill says the count and factor', quiet && tipped && msg5, { quiet, tipped, msg5, b3, b4: [b4.k, b4.over, b4.n], msg: g.msgText });
    const n0 = w.sparrowKills.length; killAt(ox + 120, oy + 4); const farOk = w.locustBoost().n === 5 && w.sparrowKills.length === n0 + 1;
    for (let i = 0; i < 10; i++) killAt(ox + 6, oy + 3); const capped = w.locustBoost().k === S.max;
    ok('v0.9.25: sparrows killed far from your fields do not count; the factor tops out at ×2.5', farOk && capped, { farOk, capped, k: w.locustBoost().k });
    const base = 0.025, roll = (v) => { w.locust = null; w.cropDay = d - 1; U.trueRand = () => v; document.getElementById('toasts').innerHTML = ''; w.cropTick(); U.trueRand = keepNow; return w.locust; };
    const L1 = roll(0.05), boostedRoll = !!L1 && A.includes(L1.x + ',' + L1.y) && L1.sp === w.locustBoost().over;
    const tx = document.getElementById('toasts').textContent, toastOk = /雀打得太兇，少了吃蟲的/.test(tx) && /「黍」那一帶/.test(tx) && !/undefined/.test(tx);
    const keepK = w.sparrowKills; w.sparrowKills = []; const L0 = roll(0.05); w.sparrowKills = keepK;
    ok('v0.9.25: with a ×2.5 factor a roll of 0.05 brings a swarm (it would not at the base 0.025) and it lands among the fields where the sparrows died; the warning names the crop (it said undefined before) and blames the sparrows', boostedRoll && toastOk && !L0, { L1, toastOk, L0, tx: tx.slice(0, 80) });
    const w2 = new window.World(w.seed); roll(0.05); w2.restore(JSON.parse(JSON.stringify(w.serialize())));
    const saved = w2.sparrowKills.length === w.sparrowKills.length && w2.sparrowKills[0][2] === w.sparrowKills[0][2] && w2.locust && w2.locust.sp === w.locust.sp;
    const book = g.seasonHtml(true), bookOk = /田邊一年裡打死了 \d+ 隻雀：蝗 ×2\.5/.test(book) && /過了 3 隻，蝗來得多/.test(book);
    w.sparrowKills = w.sparrowKills.map(k => [k[0], k[1], d - S.days]); const forgot = w.locustBoost().k === 1 && w.sparrowNear(ox + 5, oy + 4) === 0; killAt(ox + 5, oy + 4); const pruned = w.sparrowKills.length === 1;
    ok('v0.9.25: the kills and the swarm’s blame are saved and read back; the farm book shows the factor; a year later the kills are forgotten', saved && bookOk && forgot && pruned, { saved, bookOk, forgot, pruned });
    for (const k of A.concat(B)) { const [x, y] = k.split(',').map(Number); w.endCrop(x, y, 0); }
    w.crops = keepCrops; w.sparrowKills = keepKills; w.locust = keepLoc; w.cropDay = keepCropDay; U.trueRand = keepNow; g.ents.list = keepList; p.tut = keepTut; w.time = keepT; document.getElementById('toasts').innerHTML = '';
    for (const [k, v] of touched) { if (v === null) w.diff.delete(k); else w.diff.set(k, v); } w.ver++; }
  // ============ v0.9.24 獸的預警與陷阱 ============
  { const keepBag = p.bag, keepSel = p.sel, keepTools = p.tools, keepTool = p.tool, keepX = p.x, keepY = p.y, keepFx = p.fx, keepFy = p.fy, keepList = g.ents.list.slice(), keepHp = p.hp, keepSta = p.sta, touched = new Map();
    const put = (x, y, ch) => { const k = x + ',' + y; if (!touched.has(k)) touched.set(k, w.diff.has(k) ? w.diff.get(k) : null); w.set(x, y, ch); };
    const PW = window.Entities.POUNCE_WARN, TR = window.Entities.TRAP, ox = p.x, oy = p.y;
    for (let y = oy - 3; y <= oy + 3; y++) for (let x = ox - 3; x <= ox + 6; x++) put(x, y, '土');
    // 預警：撲之前縮一下、發紅；人沒動就撲中，換了一格就撲空
    g.ents.list = []; const tg = g.ents.add('虎', ox + 1, oy, { moveT: 99, calm: 0 }); p.hp = 100;
    g.ents.maul(tg, g); const warned = tg.warnT === PW['虎'] && p.hp === 100 && !!tg.warnAt && tg.warnAt.x === p.x && tg.warnAt.y === p.y;
    g.ents.pounce(tg, g); const stood = p.hp < 100 && tg.atk > 0;
    p.hp = 100; tg.atk = 0; g.ents.maul(tg, g); p.y = oy + 1; document.getElementById('toasts').innerHTML = ''; g.fx = []; if (p.tut) delete p.tut.pounce;
    g.ents.pounce(tg, g); const dodged = p.hp === 100 && g.fx.some(f => f.text === '撲空') && /往旁邊跨一步/.test(document.getElementById('toasts').textContent) && tg.atk > 0;
    p.hp = 100; tg.atk = 0; p.y = oy; g.ents.maul(tg, g); p.y = oy - 1; document.getElementById('toasts').innerHTML = ''; p.warned = {}; g.msgText = '';
    g.ents.pounce(tg, g); const tipOnce = p.tut.pounce === 1 && !/往旁邊跨一步/.test(document.getElementById('toasts').textContent) && /撲了個空/.test(g.msgText);
    ok('v0.9.25: the 撲空 tip shows once per game (kept in p.tut, not cleared by sleep); later misses only leave a message', tipOnce, { tut: p.tut.pounce, msg: g.msgText });
    p.y = oy;
    ok('v0.9.24: a tiger about to pounce first shrinks and goes red for 0.4 breaths; standing still you are hit; one step aside and it misses (撲空, a one-time tip); either way it has to wait for its next pounce', warned && stood && dodged, { warned, stood, dodged });
    p.hp = 100; tg.atk = 0; tg.moveT = 0; tg.calm = 0; const tx0 = tg.x; g.ents.maul(tg, g);
    g.ents.update(0.2, g); const holds = tg.warnT > 0 && tg.x === tx0 && p.hp === 100;
    g.ents.update(0.25, g); const lands = !(tg.warnT > 0) && p.hp < 100;
    ok('v0.9.24: through the frame update the wind-up holds still (no step, no strike) and the pounce lands when it runs out', holds && lands, { holds, lands, warnT: tg.warnT });
    const kinds = ['虎', '豹', '狼', '豬', '牛'].every(k => PW[k] > 0 && PW[k] <= 0.4) && !PW['蛇'] && !PW['鷹'] && !PW['蛛'];
    ok('v0.9.24: tigers, leopards, wolves, boars and angry bison warn (0.3–0.4 breaths); snakes, spiders and eagles do not', kinds, PW);
    g.ents.remove(tg); p.hp = 100;
    // 陷阱：配方；要有鋤；挖、蓋草、踩塌、困八息、命 −10、爬出來；虎太大；困著不撲
    const rc = G.RECIPES.find(r => r.id === 'trap'), recOk = !!rc && rc.out === '阱' && rc.need['竹'] === 3 && rc.need['麻'] === 1;
    const tx = ox + 1, ty = oy;
    p.tools = []; p.tool = -1; p.bag = [{ n: '阱', c: 2 }, { n: '草', c: 3 }]; p.sel = 0; g.barSig = ''; p.fx = 1; p.fy = 0; p.sta = 100;
    g.msgText = ''; g.pressPlace(); const needHoe = w.get(tx, ty) === '土' && /鋤/.test(g.msgText) && g.count('阱') === 2;
    p.tools = [{ n: '石鋤', c: 1, dur: 40 }]; g.pressPlace(); const dug = w.get(tx, ty) === '阱' && g.count('阱') === 1 && p.sta === 96;
    p.sel = p.bag.findIndex(s => s.n === '草'); g.pressPlace(); const covered = w.get(tx, ty) === '穽' && g.count('草') === 2;
    const walkable = G.DB['穽'].walk > 0 && w.passable(tx, ty) && !(G.DB['阱'].walk > 0);
    ok('v0.9.24: the 阱 is crafted from three bamboo and one hemp; it only goes in with a hoe in the tool bar (costs 4 stamina); a handful of grass covers it into a 穽 you can walk over', recOk && needHoe && dug && covered && walkable, { recOk, needHoe, dug, covered, walkable });
    const boar = g.ents.add('豬', tx, ty, { moveT: 99 }), h0 = boar.hp; g.ents.update(0.01, g);
    const fell = boar.trapT === TR.t && boar.hp === h0 - TR.dmg && w.get(tx, ty) === '阱';
    p.hp = 100; boar.calm = 0; g.ents.update(1, g); const harmless = !(boar.warnT > 0) && p.hp === 100 && boar.x === tx && boar.y === ty;
    g.ents.update(TR.t, g); const out = !(boar.trapT > 0) && (boar.x !== tx || boar.y !== ty) && w.get(tx, ty) === '阱';
    ok('v0.9.24: a boar that steps on the 穽 falls in — stuck eight breaths, −10, the pit shows again; while stuck it does not strike even beside you; then it climbs out and the 阱 needs new grass', fell && harmless && out, { fell, harmless, out, trapT: boar.trapT });
    g.ents.remove(boar);
    put(tx + 2, ty, '穽'); const tig = g.ents.add('虎', tx + 2, ty, { moveT: 99, calm: 9 }); g.ents.update(0.01, g); const tooBig = !(tig.trapT > 0) && w.get(tx + 2, ty) === '穽'; g.ents.remove(tig);
    put(tx + 3, ty, '穽'); const deer = g.ents.add('鹿', tx + 3, ty, { moveT: 99 }); deer.hp = 5; const k0 = g.stats.kills; g.ents.update(0.01, g); const killed = !g.ents.list.includes(deer) && g.stats.kills === k0 + 1;
    ok('v0.9.24: a tiger is too big to fall in (the 穽 stays covered); a weak deer that falls in dies and counts as your kill', tooBig && killed, { tooBig, killed, kinds: TR.kinds });
    g.ents.list = keepList; p.bag = keepBag; p.sel = keepSel; p.tools = keepTools; p.tool = keepTool; p.x = keepX; p.y = keepY; p.fx = keepFx; p.fy = keepFy; p.hp = keepHp; p.sta = keepSta; g.barSig = '';
    for (const [k, v] of touched) { if (v === null) w.diff.delete(k); else w.diff.set(k, v); } w.ver++; }
  // ============ v0.9.21 鮫人與鯤 ============
  { const C = window.CAL, D = XIEYI.DAY, keepT = w.time, keepBag = p.bag, keepSel = p.sel, keepX = p.x, keepY = p.y, keepWorn = Object.assign({}, p.worn), keepJ = p.jiao, keepK = p.kun, keepNow = U.trueRand, keepSky = g.harpySky, keepSpot = g.jiaoSpot, keepList = g.ents.list.slice(), keepFeats = (p.feats || []).slice(), keepFirsts = Object.assign({}, p.firsts || {});
    const nightAt = (d, fr) => { w.time = d * D + D * (fr === undefined ? 0.95 : fr); g.evC = null; g.sunC = null; };
    ok('v0.9.21: 鮫人, 鮫綃 (an inner layer), 鮫珠 (a lamp that never goes out, tile 珠) and 鯤 are in the tables', G.DB['鮫'] && G.item('鮫綃').slot === '襯' && G.item('鮫珠').tile === '珠' && G.DB['珠'].light === 6 && G.DB['珠'].place && G.item('鯤').food && /魚子/.test(G.item('鯤').flavor));
    // 南邊的夜裡出現
    { p.jiao = {}; g.ents.list = []; g.jiaoRoll = -1; g.jiaoP = 1; g.harpySky = () => true; const sx = p.x + 6, sy = p.y, kc = w.diff.has(sx + ',' + sy) ? w.diff.get(sx + ',' + sy) : null; w.set(sx, sy, '淼'); g.jiaoSpot = () => [sx, sy];
      nightAt(30); g.jiaoAcc = 1; g.jiaoTick(0.01); const e = g.ents.list.find(o => o.type === '鮫');
      g.jiaoAcc = 1; g.jiaoTick(0.01); const once = g.ents.list.filter(o => o.type === '鮫').length === 1;
      ok('v0.9.21: on a night in the south a 鮫人 appears sitting in the water (one at a time; she is not hostile)', !!e && once && !g.ents.isHostile(e) && e.x === sx, { e: !!e, once });
      // 說話：給棉麻織；明夜得鮫綃；穿著回來泣珠
      p.bag = [{ n: '棉', c: 3 }, { n: '麻', c: 2 }]; p.sel = 0; g.barSig = ''; p.x = sx - 1; p.y = sy; p.fx = 1; p.fy = 0; p.tools = []; p.tool = -1;
      g.talkJiao(e); const lack = g.talking && g.talking.choices[0].off === true && /棉三、麻三/.test(document.getElementById('talk-text').textContent); g.talkPick('last');
      p.bag = [{ n: '棉', c: 3 }, { n: '麻', c: 3 }]; g.talkJiao(e); g.talkPick(0); const given = p.jiao.weave === g.nightNo() && g.count('棉') === 0 && g.count('麻') === 0;
      g.talkJiao(e); const notYet = /明夜才織得好/.test(document.getElementById('talk-text').textContent); g.talkPick('last');
      nightAt(31); g.talkJiao(e); const got = g.count('鮫綃') === 1; g.talkPick('last');
      p.worn['襯'] = { n: '鮫綃', c: 1 }; p.azure = false; const sk = g.swimK(); g.talkJiao(e); const pearl = g.count('鮫珠') === 1 && !!p.jiao.shown; g.talkPick('last');
      g.talkJiao(e); const onlyOnce = g.count('鮫珠') === 1; g.talkPick('last');
      ok('v0.9.21: talk to her — without 棉三麻三 the weaving choice is off; give them and the 鮫綃 is ready the next night; wear it back to her and she weeps a 鮫珠 (once)', lack && given && notYet && got && pearl && onlyOnce, { lack, given, notYet, got, pearl, onlyOnce });
      p.azure = false; ok('v0.9.21: wearing 鮫綃 halves the drowning debuffs (like 水性)', sk === 0.5, sk);
      // 守夜
      p.jiao.vigil = undefined; g.jiaoStay = (1 - C.dayFrac(w.dayIdx())) * D * 0.6; g.jiaoWatch = g.jiaoStay; const before = g.count('鮫珠'); w.time = 32 * D + D * 0.5; g.evC = null; g.sunC = null; g.jiaoAcc = 1; g.jiaoTick(0.01);
      const vig = g.count('鮫珠') === before + 1 && !g.ents.list.some(o => o.type === '鮫') && !!p.jiao.vigil;
      ok('v0.9.21: keeping watch by her through the night — at dawn she weeps a 鮫珠 before sinking back', vig, { vig, before, after: g.count('鮫珠') });
      // 打她：按 E 一律是說話（v0.9.21 自查：原本具欄裡有刀，E 就變成打她）；手上有兵器時說話裡多一個「動手」，還要再確認一次
      nightAt(33); g.jiaoRoll = -1; g.jiaoAcc = 1; g.jiaoTick(0.01); const e2 = g.ents.list.find(o => o.type === '鮫'); p.tools = [{ n: '石刀', c: 1, dur: 40 }]; p.tool = 0; p.atkT = 0; p.sta = 100;
      const tt = () => document.getElementById('talk-text').textContent, act = () => g.talking ? g.talking.choices.findIndex(c => /動手/.test(c.label)) : -1;
      document.getElementById('talk').classList.add('hidden'); g.talking = null; p.fx = Math.sign(e2.x - p.x); p.fy = Math.sign(e2.y - p.y); g.pressGather(); const eTalks = !!g.talking && document.getElementById('talk-title').textContent === '鮫人' && g.ents.list.includes(e2) && !p.jiao.hit; if (g.talking) g.talkPick('last');
      ok('v0.9.21 自查: E next to her talks even with a knife in the tool bar (it used to strike her)', eTalks, { eTalks, d: [e2.x - p.x, e2.y - p.y] });
      g.talkJiao(e2); const ai = act(); g.talkPick('last'); p.tool = -1; g.talkJiao(e2); const unarmedNo = act() < 0; g.talkPick('last'); p.tool = 0;
      g.talkJiao(e2); g.talkPick(act()); const asked = !!g.talking && /當真要動手/.test(tt()); g.talkPick(0); const spared = g.ents.list.includes(e2) && !p.jiao.hit;
      ok('v0.9.21 自查: with a knife in hand, talking to her has a 動手 choice only when armed, and it asks again (當真要動手？) — 不了 leaves her be', ai >= 0 && unarmedNo && asked && spared, { ai, unarmedNo, asked, spared });
      g.talkJiao(e2); g.talkPick(act()); g.talkPick(1); const dove = !g.ents.list.includes(e2) && p.jiao.hit === 1 && !p.jiao.gone;
      nightAt(34); g.jiaoRoll = -1; g.jiaoAcc = 1; g.jiaoTick(0.01); const e3 = g.ents.list.find(o => o.type === '鮫'); let warned = false; if (e3) { g.talkJiao(e3); g.talkPick(act()); warned = /再也不來/.test(tt()); g.talkPick(1); }
      nightAt(35); g.jiaoRoll = -1; g.jiaoAcc = 1; g.jiaoTick(0.01); const never = !!p.jiao.gone && !g.ents.list.some(o => o.type === '鮫');
      ok('v0.9.21: hitting her makes her dive with a warning; a second time (the confirm says she will never come back) she is gone for good and never comes back', !!e2 && dove && !!e3 && warned && never, { dove, e3: !!e3, warned, never });
      if (kc === null) w.diff.delete(sx + ',' + sy); else w.diff.set(sx + ',' + sy, kc); w.ver++; }
    // 鮫珠：地上的燈，滅不了；行船帶著，船邊魄近不了
    { const lx = p.x + 2, ly = p.y + 2, kc = w.diff.has(lx + ',' + ly) ? w.diff.get(lx + ',' + ly) : null; w.set(lx, ly, '土'); p.x = lx - 1; p.y = ly; p.fx = 1; p.fy = 0; p.bag = [{ n: '鮫珠', c: 1 }]; p.sel = 0; g.barSig = ''; g.pressPlace();
      const placed = w.get(lx, ly) === '珠' && w.lightNear(lx + 1, ly, 3); U.trueRand = () => 0; w.rainLampP = 1; w.rainUntil = w.time + D; w.wx = 'rain'; w.rainLamps(); w.startHail(); w.hail = null; w.rainUntil = 0; U.trueRand = keepNow; w.rainLampP = g.diff.lampP; const stays = w.get(lx, ly) === '珠';
      if (kc === null) w.diff.delete(lx + ',' + ly); else w.diff.set(lx + ',' + ly, kc); w.ver++;
      nightAt(40); p.bag = [{ n: '鮫珠', c: 1 }]; const keepSail = p.sailing; p.sailing = true; const ship = g.pearlShip(); g.ents.list = []; const gh = g.ents.add('魄', p.x + 2, p.y, { moveT: 9 }); g.ents.update(0.01, g); const burned = gh.fade !== undefined && gh.fade < 1; p.sailing = keepSail; g.ents.list = [];
      ok('v0.9.21: a 鮫珠 set on the ground is a lamp rain and hail cannot put out; carried on a ship at night, 魄 within three tiles of the boat burn away', placed && stays && ship && burned, { placed, stays, ship, burned }); }
    // 鯤：北冥深海釣起；離水兩日乾；吃了沒了；放回北冥；缸裡養
    { const ny = -Math.round(0.75 * G.WORLD_R); let kx = null; for (let x = -200; x <= 200 && kx === null; x++) if (w.raw(x, ny) === '淼' && w.deepSea(x, ny)) kx = x;
      // v0.9.22：還了願才釣得到
      p.kun = undefined; g.kunP = 1; const keepPY = p.y, keepPX = p.x, keepRd = p.redeemed; p.redeemed = undefined; const locked = g.rollFish(kx, ny, 'deep'); p.redeemed = { day: 1 }; const f = g.rollFish(kx, ny, 'deep'); const south = g.rollFish(kx, -ny, 'deep');
      p.x = kx; p.y = ny; const keepSail = p.sailing; p.sailing = true; const place = g.placeName();
      // v0.9.21 自查：走提竿那一下（原本鯤沒有 reels，提了竿就卡在「1／undefined」收不上來）
      g.fishing = { phase: 'bite', fish: f, rod: { n: '大鉤', c: 1, dur: 80 }, x: kx, y: ny, L: 'deep' }; p.bag = [g.fishing.rod]; g.rodPress(); const caught = g.count('鯤') === 1 && p.kun && p.kun.st === 'bag' && p.fishLog['鯤'] === 1;
      const again = g.rollFish(kx, ny, 'deep') !== f;
      w.time = (p.kun.at + 2) * D + D * 0.3; g.kunDay(); const dried = g.count('鯤') === 0 && p.kun.st === 'dry' && g.rollFish(kx, ny, 'deep') === f;   // 乾了還釣得到別粒
      p.kun = { st: 'bag', at: g.day() }; p.bag = [{ n: '鯤', c: 1 }]; p.sel = 0; g.useItem(); const ate = p.kun.st === 'ate' && g.count('鯤') === 0 && g.rollFish(kx, ny, 'deep') !== f;
      p.kun = { st: 'bag', at: g.day() }; p.bag = [{ n: '鯤', c: 1 }]; p.sel = 0; g.barSig = ''; g.pressPlace(); const released = p.kun.st === 'sea' && g.count('鯤') === 0;
      p.kun = { st: 'dry', day: g.day() }; p.bag = [{ n: '鯤', c: 1 }]; p.sel = 0; g.barSig = ''; g.pressPlace(); const dryGone = p.kun.st === 'dry' && g.count('鯤') === 0;   // 乾了的那一粒從小囊撿回來：放不回去、一碰就散（v0.9.21 自查）
      ok('v0.9.21 自查: a 鯤 that already dried (picked back up from a 小囊 or 荷包) cannot be released or kept in a 缸 — it crumbles', dryGone, { dryGone, st: p.kun.st });
      p.sailing = keepSail; p.x = keepPX; p.y = keepPY; g.kunP = undefined; p.redeemed = keepRd;
      ok('v0.9.22: the 鯤 only comes up after 還願 — before that the deep 北冥 gives no 鯤', !locked || locked.n !== '鯤', locked && locked.n);
      ok('v0.9.21: in 北冥 (the far north, beyond 玄洲) a deep-sea line now and then brings up a 鯤 — a single fish egg (one at a time); out of water it dries in two days (then another can be caught); eaten it is gone for good; released into 北冥 it lives', f && f.n === '鯤' && (!south || south.n !== '鯤') && /北冥/.test(place) && caught && again && dried && ate && released, { f: f && f.n, place, caught, again, dried, ate, released });
      // 缸裡養
      { const cx = p.x + 2, cy = p.y + 3, kc = w.diff.has(cx + ',' + cy) ? w.diff.get(cx + ',' + cy) : null; w.set(cx, cy, '缸'); w.jars.set(cx + ',' + cy, 2); p.x = cx - 1; p.y = cy; p.fx = 1; p.fy = 0;
        p.kun = { st: 'bag', at: g.day() }; p.bag = [{ n: '鯤', c: 1 }]; p.sel = 0; g.barSig = ''; g.pressPlace(); const inJar = p.kun.st === 'jar' && g.count('鯤') === 0;
        w.time += 5 * D; g.kunDay(); const alive = p.kun.st === 'jar';
        p.bag = []; g.barSig = ''; g.pressPlace(); const back = p.kun.st === 'bag' && g.count('鯤') === 1;
        g.useJar({ x: cx, y: cy }, p.bag[0]); w.jars.set(cx + ',' + cy, 0); g.kunDay(); const dry = p.kun.st === 'dry';
        if (kc === null) w.diff.delete(cx + ',' + cy); else w.diff.set(cx + ',' + cy, kc); w.jars.delete(cx + ',' + cy); w.ver++;
        ok('v0.9.21: a 鯤 kept in a 缸 with water does not dry; F with empty hands takes it back out; a jar run dry kills it', inJar && alive && back && dry, { inJar, alive, back, dry }); }
      // 影子一次比一次大，六月化鵬
      { p.x = kx; p.y = ny; p.sailing = true; const today = g.day(); p.kun = { st: 'sea', day: today - 130, seen: 0 }; g.fx = []; g.kunShadow(); const sh = g.fx.find(x => x.type === 'kun');
        let jd = null; for (let d = 300; d < 800 && jd === null; d++) if (C.month(d).m === 5) jd = d;
        w.time = jd * D + D * 0.5; g.evC = null; g.sunC = null; p.kun = { st: 'sea', day: jd + 1 - 250, seen: 3 }; p.feats = []; g.fx = []; g.kunAcc = 1; g.kunTick(0.01);
        const rose = p.kun.st === 'peng' && p.kun.rise === 1 && p.feats.some(f2 => f2.id === '圖南') && g.fx.some(x => x.type === 'peng') && !!g.talking && document.getElementById('talk-title').textContent === '乘鵬南去？';
        if (g.talking) g.talkPick('last');   // v0.9.26：化鵬時問要不要乘鵬，這裡目送
        p.y = 0; p.sailing = false; let jl = null; for (let d = jd; d < jd + 40 && jl === null; d++) if (C.month(d).m === 6) jl = d;
        w.time = jl * D + D * 0.5; g.evC = null; g.sunC = null; p.kun = { st: 'sea', day: jd - 260, june: 1 }; const keepIn = g.indoors; g.indoors = () => false; g.kunAcc = 1; g.kunTick(0.01); g.indoors = keepIn;
        const passed = p.kun.st === 'peng' && p.kun.rise === 0;
        ok('v0.9.21: a released 鯤 shows as a shadow under the sea, larger each stage; in the sixth month after two hundred forty days it rises from 北冥 as the 鵬 (圖南); if you were not there, the 鵬 passes over you in the seventh month', sh && sh.size === 12 && rose && passed, { size: sh && sh.size, rose, passed }); }
      p.sailing = keepSail; }
    w.time = keepT; g.evC = null; g.sunC = null; p.bag = keepBag; p.sel = keepSel; p.x = keepX; p.y = keepY; p.worn = keepWorn; p.jiao = keepJ; p.kun = keepK; U.trueRand = keepNow; g.harpySky = keepSky; g.jiaoSpot = keepSpot; g.jiaoP = undefined; g.ents.list = keepList; p.feats = keepFeats; p.firsts = keepFirsts; g.fishing = null; g.barSig = ''; }
  // ============ v0.9.21 見聞錄：到過的地域、少見的生靈、觀星看到的當季星宿 ============
  { const C = window.CAL, D = XIEYI.DAY, keepT = w.time, keepX = p.x, keepY = p.y, keepR = p.rare, keepRg = p.regions, keepX2 = p.xiu, keepZ = p.zhong, keepC = p.creatures.slice(), keepK = p.kun;
    p.rare = {}; p.regions = {}; p.xiu = {}; p.zhong = {};
    g.saw('龜'); g.saw('龜'); g.saw('鹿'); const rare = p.rare['龜'] && p.rare['龜'].day === g.day() && typeof p.rare['龜'].at === 'string' && !p.rare['鹿'];
    // 地域：找一格大陸上的陸地站上去
    let spot = null; for (let r = 200; r < 700 && !spot; r += 23) for (let a = 0; a < 6.28 && !spot; a += 0.4) { const x = Math.round(Math.cos(a) * r), y = Math.round(Math.sin(a) * r); if (G.DB[w.get(x, y)].kind !== 'water' && !G.zoneAt(x, y, g.seed) && G.regionAt(x, y, g.seed)) spot = [x, y]; }
    if (spot) { p.x = spot[0]; p.y = spot[1]; } g.wuhouAcc = 1; g.wuhouTick(0.01); const rn = G.regionAt(p.x, p.y, g.seed).name, region = !!p.regions[rn];
    // 觀星：照二十八宿的位置記
    let xs = []; if (g.sky && g.sky.xiuNow) { w.time = 100 * D + D * 0.95; g.sunC = null; xs = g.sky.xiuNow(g); }
    const added = g.noteXiu(xs), q = g.season(), vis = xs.filter(a => a.alt >= 25).length;
    const html = g.travelHtml();
    ok('v0.9.21: the 見聞錄 now keeps where you have been (地域 by name and day), the rare creatures you have met (day and place; common ones are not listed) and the 宿 seen when stargazing, by season, with the one at the meridian', rare && region && xs.length === 28 && added === vis && vis > 0 && Object.keys(p.xiu[q]).length === vis && !!p.zhong[q] && /到過的地方/.test(html) && /少見的生靈/.test(html) && /龜/.test(html) && /觀星/.test(html) && html.indexOf(p.zhong[q]) >= 0 && html.indexOf(rn) >= 0, { rare, region, rn, xs: xs.length, added, vis, zhong: p.zhong[q] });
    p.kun = { st: 'peng', day: 300, rise: 1, seen: 4 }; const kh = g.travelHtml();
    ok('v0.9.21: the 鯤 shadows and the 鵬 are written in too, with the note that 《列子》 does not have the 鯤 turn into the 鵬', /鯤影/.test(kh) && /列子/.test(kh) && /鵬/.test(kh));
    { g.save(); const s = XIEYI.Game.readSave(g.slot); s.player.creatures = ['鳥', '鹿']; g.load(s); const mig = p.creatures.indexOf('雀') >= 0 && p.creatures.indexOf('鳥') < 0;
      s.player.creatures = ['鳥', '雀']; g.load(s); const dup = p.creatures.filter(c => c === '雀').length === 1 && p.creatures.indexOf('鳥') < 0;
      ok('v0.9.21 自查: an old save that met the 鳥 reads as having met the 雀 (no second 初見, no 鳥 left in the 見聞錄)', mig && dup, { mig, dup, c: p.creatures }); }
    w.time = keepT; g.sunC = null; p.x = keepX; p.y = keepY; p.rare = keepR; p.regions = keepRg; p.xiu = keepX2; p.zhong = keepZ; p.creatures = keepC; p.kun = keepK; }
  // ============ v0.9.21 作物字一筆一筆長 ============
  { const D = XIEYI.DAY, keepT = w.time, R = g.renderer, S = G.STROKES;
    const counts = Object.fromEntries(Object.keys(S).map(k => [k, S[k].length]));
    const okCounts = counts['稻'] === 15 && counts['黍'] === 12 && counts['稷'] === 15 && counts['麥'] === 11 && counts['菽'] === 12;   // 筆畫數照台灣標準（艹四畫：菽十二畫）
    const okCoords = Object.values(S).every(list => list.every(st => st.length >= 4 && st.length % 2 === 0 && st.every(v => v >= 0 && v <= 100)));
    const fx = p.x + 3, fy = p.y + 3, kc = w.diff.has(fx + ',' + fy) ? w.diff.get(fx + ',' + fy) : null; w.set(fx, fy, '田'); w.crops.delete(fx + ',' + fy); w.plant(fx, fy, '稻');
    const r = w.crops.get(fx + ',' + fy), fr = []; for (const k of [0, 0.25, 0.5, 0.75, 0.99]) { r.t = U.r4(w.time - k * G.CROPS['稻'].grow * D); fr.push(U.r4(w.cropFrac(fx, fy))); }
    const mono = fr.every((v, i) => i === 0 || v > fr[i - 1]) && fr[0] < 0.05 && fr[4] > 0.95;
    const c1 = R.partGlyph('稻', '#3f6a2a', 3), c2 = R.partGlyph('稻', '#3f6a2a', 3), cached = c1 === c2 && c1.width === 128;
    const ink = (c) => { const d = c.getContext('2d').getImageData(0, 0, 128, 128).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n; };
    const grows = ink(R.partGlyph('稻', '#3f6a2a', 2)) < ink(R.partGlyph('稻', '#3f6a2a', 8)) && ink(R.partGlyph('稻', '#3f6a2a', 8)) < ink(R.glyph('稻', '#3f6a2a'));
    r.t = U.r4(w.time - 0.5 * G.CROPS['稻'].grow * D); w.cropTick && (w.cropDay = w.dayIdx() - 1, w.cropTick()); R.atlas.delete('稻|' + G.DB[w.get(fx, fy)].ink + '|' + 7); g.renderer.draw(g, 0.016, performance.now() / 1000);
    const drawn = [...R.atlas.keys()].some(k => /^稻\|.*\|\d+$/.test(k));
    w.endCrop(fx, fy, 0); if (kc === null) w.diff.delete(fx + ',' + fy); else w.diff.set(fx + ',' + fy, kc); w.ver++; w.time = keepT;
    ok('v0.9.21: a growing field writes its grain character stroke by stroke (稻15 黍12 稷15 麥11 菽12 strokes, Taiwan counts) — the share written follows the days grown, more strokes show more ink, and the map draws it', okCounts && okCoords && mono && cached && grows && drawn, { counts, fr, cached, grows, drawn }); }
  // ============ v0.9.21 存檔瘦身：差異層與計時器寫成兩串字（dz、tz），舊寫法照讀 ============
  { const W = window.World, keepDiff = new Map(w.diff), keepTimers = new Map(w.timers);
    const cells = [[-37, -5, '土'], [-36, -5, '田'], [-35, -5, '磚'], [-30, -5, '門'], [12, -5, '白'], [-3, 0, '路'], [500, 4, '磚'], [-800, 799, '沙'], [3, 3, '玄武']];   // 兩個字的（v0.9.35 起差異層只留字庫認得的字，原本的「木屋」不在字庫裡，改用玄武）
    for (const [x, y, ch] of cells) w.diff.set(x + ',' + y, ch);
    w.timers.set('-7,9', { to: '木', at: U.r4(w.time + 123.4567), from: '土' }); w.timers.set('8,-2', { to: '草', at: U.r4(w.time + 0.0001), from: '灰' }); w.timers.set('9,-2', { to: '林', at: U.r4(w.time + 0.0001), from: '木屋' });
    const sv = JSON.parse(JSON.stringify(w.serialize())), packed = typeof sv.dz === 'string' && typeof sv.tz === 'string' && sv.diff === undefined && sv.timers === undefined && !!sv.dp;
    const w2 = new W(w.seed); w2.restore(JSON.parse(JSON.stringify(sv)), g.day());
    const sameD = w2.diff.size === w.diff.size && [...w.diff].every(([k, v]) => w2.diff.get(k) === v);
    const sameT = w2.timers.size === w.timers.size && [...w.timers].every(([k, v]) => { const b = w2.timers.get(k); return b && b.to === v.to && (b.from || '灰') === (v.from || '灰') && Math.abs(b.at - v.at) < 1e-9; });
    const old = W.loosen(JSON.parse(JSON.stringify(sv))), w3 = new W(w.seed); w3.restore(old, g.day()); const oldOk = typeof old.diff === 'object' && w3.diff.size === w.diff.size && w3.timers.size === w.timers.size;
    const big = new Map(); for (let i = 0; i < 3000; i++) big.set(((i * 37) % 160 - 80) + ',' + (Math.floor(i / 40) - 40), i % 5 ? '土' : '磚');
    const oldLen = JSON.stringify(Object.fromEntries(big)).length, newLen = JSON.stringify(W.packWorld(big, new Map()).dz).length;
    ok('v0.9.21: the save writes the diff layer and the regrowth timers as two packed strings (rows of runs; timers sorted by time, deltas to a ten-thousandth of a second); they read back exactly — multi-char tiles, negative and far coordinates — and the old {"x,y": …} form still loads', packed && sameD && sameT && oldOk && newLen * 3 < oldLen, { packed, sameD, sameT, oldOk, oldLen, newLen });
    { const both = JSON.parse(JSON.stringify(sv)); both.diff = { '-37,-5': '沙', '777,777': '磚' }; W.loosen(both);   // 手改過的存檔兩種寫法都有：舊寫法的那幾格蓋在上面，其餘照 dz
      const merged = both.diff['-37,-5'] === '沙' && both.diff['777,777'] === '磚' && both.diff['-35,-5'] === '磚' && both.dz === undefined;
      const X = XIEYI.Xfer, newer = X.parse(JSON.stringify({ v: 7, ver: 'v9.9', seed: 1, world: {}, player: {} })), v5 = X.parse(JSON.stringify({ v: 5, seed: 1, world: { diff: {} }, player: {} })), v6 = X.parse(JSON.stringify({ v: 6, seed: 1, world: { dz: '' }, player: {} }));
      ok('v0.9.21 自查: a save that has both dz and an old diff keeps both (the old cells on top); saves are now v6 — an older build (which only knows v5) refuses them instead of reading an empty world; v5 and v6 both import here, a newer v7 is refused with a word about it', merged && !!newer.why && /新的版本/.test(newer.why) && !!v5.save && !!v6.save, { merged, newer: newer.why, v5: !!v5.save, v6: !!v6.save }); }
    w.diff = keepDiff; w.timers = keepTimers; w.ver++; }
  { // v0.9.37：改名前匯出的檔（game: 山海有形）照樣匯得進來
    g.save(); const full = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))), oldName = XIEYI.Xfer.parse(JSON.stringify({ kind: 'xieyi-save', game: '山海有形', server: '測試服', slot: g.slot, exportedAt: '2026-10-30T00:00:00Z', save: full }));
      ok('v0.9.37: a file exported before the rename (game: 山海有形) still imports — only kind: xieyi-save matters; new exports say 墨畫蒼生', !!oldName.save && oldName.save.seed === full.seed && oldName.save.seed === g.seed, oldName.why);
  }
  // ============ v0.9.3 存檔瘦身：走過的地圖存成一串字（滿塊兩字、沒滿的一列一列記），舊的十六進位寫法照樣讀得進來 ============
  { const w = g.world, keep = w.explored; let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const same = (a, b) => { const live = (m) => [...m].filter(([, v]) => v.some(x => x)), la = live(a); if (la.length !== live(b).length) return false; for (const [k, v] of la) { const c = b.get(k); if (!c) return false; for (let i = 0; i < 32; i++) if (c[i] !== v[i]) return false; } return true; };   // 全空的塊不算（舊寫法會留著）
    const m = new Map(), put = (cx, cy, fill) => { const b = new Uint8Array(32); fill(b); m.set(cx + ',' + cy, b); };
    put(0, 0, b => b.fill(255)); put(-79, -79, b => { b[0] = 1; }); put(78, 78, b => { b[31] = 128; }); put(-1, 5, b => { for (let r = 0; r < 16; r++) { const v = ((1 << (r + 1)) - 1) << (15 - r); b[r * 2] = v & 255; b[r * 2 + 1] = v >> 8; } });
    put(3, -2, b => { b.fill(255); b[17] = 0x5a; }); put(2, 2, b => {});   // 一列不規則；一塊全空的不寫
    for (let i = 0; i < 300; i++) put(Math.floor(rnd() * 150) - 75, Math.floor(rnd() * 150) - 75, b => { for (let j = 0; j < 32; j++) b[j] = rnd() < 0.3 ? 0 : rnd() < 0.5 ? 255 : Math.floor(rnd() * 256); });
    w.explored = m; const str = w.packExplored(), back = w.unpackExplored(str);
    const codes = [...str].map(c => c.charCodeAt(0)), inRange = codes.every(c => c >= 0x4E00 && c <= 0xCDFF);
    ok('v0.9.3: the explored map packs into one string and unpacks to exactly the same bits (full, empty-row, run, odd rows; corners of the paper; an all-empty chunk is dropped)', same(m, back) && !back.has('2,2') && inRange, { len: str.length, chunks: m.size });
    const sv = w.serialize();
    ok('v0.9.3: the save writes the explored map as ex (a string), no longer the old hex explored', typeof sv.ex === 'string' && sv.explored === undefined && JSON.parse(JSON.stringify(sv)).ex === str);
    const hex = {}; for (const [k, b] of m) hex[k] = Array.from(b, v => v.toString(16).padStart(2, '0')).join(''); const old = Object.assign({}, sv); delete old.ex; old.explored = hex;
    const w2 = new World(g.seed); w2.restore(JSON.parse(JSON.stringify(old)), g.day()); const w3 = new World(g.seed); w3.restore(JSON.parse(JSON.stringify(sv)), g.day());
    ok('v0.9.3: an old save (hex explored) and a new one (ex) both read back the same map', same(m, w2.explored) && same(m, w3.explored));
    const all = new Map(); for (let cy = -79; cy < 79; cy++) for (let cx = -79; cx < 79; cx++) all.set(cx + ',' + cy, new Uint8Array(32).fill(255)); w.explored = all;
    const allLen = JSON.stringify(w.packExplored()).length, oldLen = JSON.stringify(Object.fromEntries([...all].map(([k, b]) => [k, Array.from(b, v => v.toString(16).padStart(2, '0')).join('')]))).length;
    ok('v0.9.3: the whole paper seen costs about 50 thousand characters instead of nearly two million', allLen < 60000 && oldLen > 1800000, { allLen, oldLen });
    w.explored = keep; }
  } catch (e) { checks.push('CRASH ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' | ')); }

  let frames = 0; const t0 = performance.now(); await new Promise((res) => { const tick = () => { frames++; if (performance.now() - t0 < 1500) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); });
  r.fps = Math.round(frames / ((performance.now() - t0) / 1000));
  r.checks = checks; r.failed = checks.filter(c => c.startsWith('FAIL')).length;
  return r;
});
// ============ 起始頁：三格存檔（要重開頁面，所以在 evaluate 外面跑） ============
const checks2 = [];
const ok2 = (name, cond, info) => checks2.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : ''));
const started = () => page.waitForFunction(() => window.XIEYI && !window.XIEYI.game.paused, null, { timeout: 15000 });
// v0.9.68：八格收進起始頁的「存檔」——點格子、匯入前先打開它；點落筆、繼續遊戲前先合上（合上、打開都會把按過一次的鈕收回去，照玩家真的會怎麼按）
const drawer = (pg, open) => pg.evaluate((o) => { const e = document.getElementById('savepanel'); if (e && o === e.classList.contains('hidden')) document.getElementById(o ? 'btn-saves' : 'saves-close').click(); }, open);
const tap = async (sel, pg = page) => { if (/save-card|#btn-import/.test(sel)) await drawer(pg, true); else if (/#btn-new|#live/.test(sel)) await drawer(pg, false); return pg.click(sel); };
try {
  const base = url.replace(/\?.*$/, '');
  await page.evaluate(() => { const g = XIEYI.game; g.save(1); g.save(); const s = JSON.parse(localStorage.getItem('xieyi.save.v5')), s3 = JSON.parse(JSON.stringify(s)); s3.seed = 99; s3.savedAt = s.savedAt - 60000; s3.diff = 'hard'; s3.brief.level = 5; localStorage.setItem('xieyi.save.v5.3', JSON.stringify(s3)); localStorage.removeItem('xieyi.save.v5.2'); localStorage.removeItem('xieyi.slot'); });
  await page.evaluate(() => { try { sessionStorage.removeItem('xieyi.inked'); } catch (e) {} });   // v0.9.122：同一次開啟只寫一回水；下面要量動畫的時間，先當成這一次頭一回
  await page.goto(base, { waitUntil: 'load' });
  const cards = await page.$$eval('.save-card', (cs) => cs.map(c => ({ slot: c.dataset.slot, on: c.classList.contains('on'), empty: c.classList.contains('empty'), text: c.textContent })));
  await drawer(page, true); const cols = await page.$eval('#saves', e => getComputedStyle(e).gridTemplateColumns.split(' ').length); await drawer(page, false);   // v0.9.68：八格在「存檔」裡，打開才量得到
  ok2('v0.8: start page shows eight save cards, four to a row', cards.length === 8 && cards.map(c => c.slot).join('') === '12345678' && cols === 4);
  { const tm = await page.evaluate(() => { const m = document.getElementById('title-logo'); if (!m) return null; const r = m.getBoundingClientRect(), h1 = document.querySelector('#start h1'), lore = document.querySelector('#start .lore').getBoundingClientRect(), panel = document.querySelector('#start .panel').getBoundingClientRect(), subs = document.querySelector('#start .title-subs'); return { paths: m.querySelectorAll('path').length, seal: !!m.querySelector('[fill="#b4392a"]'), reds: m.querySelectorAll('[fill="#b4392a"]').length, sail: !!m.querySelector('.shui path.shui-sail[fill="#b4392a"]'), h: Math.round(r.height), inH1: h1.contains(m), h1: h1.textContent, aboveLore: r.bottom <= lore.top + 1, noSubs: !subs && !document.querySelector('#start .sub') && !/字裡行間|一紙之島|寫木為舟|寫水成淵/.test(document.getElementById('start').textContent + document.title + (document.getElementById('seal').title || '')), inPanel: r.left >= panel.left && r.right <= panel.right && r.top >= panel.top, oldMark: !!document.getElementById('title-mark'), hidden: m.getAttribute('aria-hidden'), gapL: Math.round(r.left - panel.left), gapR: Math.round(panel.right - r.right), row: (() => { const cs = ['墨', '畫', '蒼', '生'].map(c => m.querySelector('path[data-char="' + c + '"]').getBoundingClientRect()), ink = [...m.querySelectorAll('path')].filter(e => /scale\(0\.046 /.test(e.getAttribute('transform') || '')).map(e => e.getBoundingClientRect()); const il = Math.min(...ink.map(b => b.left)), ir = Math.max(...ink.map(b => b.right)), it = Math.min(...ink.map(b => b.top)); return { order: cs.every((b, i) => !i || b.left > cs[i - 1].right - 1), level: Math.max(...cs.map(b => b.top)) - Math.min(...cs.map(b => b.top)) < 4, ink: ink.length, inkUnder: it > Math.max(...cs.map(b => b.bottom)), inkMid: Math.abs((il + ir) / 2 - (cs[0].left + cs[3].right) / 2) < 2 }; })() }; });
    ok2('v0.9.44: the start page title is the full lockup (墨畫蒼生 written down, InkWild, the 寫意 seal) inside the h1, the two sub-lines beside it, nothing over the lore; the lone emblem is gone; v0.9.45: the mark is 水 (the wave with the red 孤帆, so two vermilion fills: sail and seal); v0.9.47: the logo and sub-lines sit centred in the panel (same space left and right), the sub-lines centred too; v0.9.48: the lockup is horizontal — 墨畫蒼生 in one row left to right, InkWild centred under it ; v0.9.121: the two sub-lines (字裡行間 · 一紙之島, 寫木為舟 · 寫水成淵) are gone from the start page, the tab title and the seal', !!tm && tm.paths >= 16 && tm.seal && tm.reds === 2 && tm.sail && tm.h >= 100 && tm.inH1 && tm.h1 === '墨畫蒼生' && tm.aboveLore && tm.noSubs && tm.inPanel && !tm.oldMark && tm.hidden === 'true' && Math.abs(tm.gapL - tm.gapR) <= 2 && tm.row.order && tm.row.level && tm.row.ink === 7 && tm.row.inkUnder && tm.row.inkMid, tm); }
  { // v0.9.46 起始頁一筆一筆寫出水；v0.9.50 照使用者手畫的筆順：① 蜃身 → ② 浪頂 → ③ 浪身（內捲）→ ④ 船底 → ⑤ 桅杆 → ⑥ 掛帆 → ⑦ 蜃頭收筆，每一筆只描自己那一塊、描完就收齊；收尾後拿掉遮罩，跟原圖逐點相同
    const sh = await page.evaluate(() => { const m = document.getElementById('title-logo'), g = m.querySelector('.shui'), mk = m.querySelector('mask#shui-ink'), w = [...m.querySelectorAll('.shui-w')];
      const cs = (e) => getComputedStyle(e), sec = (v) => parseFloat(v), els = (sel) => [...m.querySelectorAll(sel)];
      const t = (sel) => Math.min(...els(sel).map(e => sec(cs(e).animationDelay)));
      const end = (sel) => Math.max(...els(sel).map(e => sec(cs(e).animationDelay) + sec(cs(e).animationDuration)));
      const clipOf = (sel) => { const e = mk.querySelector(sel), ids = []; let n = e && e.closest('g[clip-path]');
        while (n && mk.contains(n)) { ids.push((n.getAttribute('clip-path').match(/#([^)]+)/) || [])[1]); n = n.parentElement && n.parentElement.closest('g[clip-path]'); }
        return ids.map(id => { const cp = m.querySelector('clipPath#' + id); return id + ':' + (cp ? (cp.querySelector('path[d]') ? 'ink' : cp.querySelector('polygon') ? 'poly' : '?') : 'none'); }).join(' '); };
      const steps = ['band', 'crest', 'body', 'hull', 'mast', 'head'];
      const r = { mask: g.getAttribute('mask'), inMask: w.length > 0 && w.every(e => mk.contains(e)), pl: w.every(e => e.getAttribute('pathLength') === '1'), n: w.length, curl: els('.shui-curl').length,
        old: !!m.querySelector('.shui-hide, .shui-boat, .shui-s1, .shui-s2, .shui-s3'), sailm: !!mk.querySelector('.shui-sailm'),
        sail: t('.shui-sail'), sailEnd: end('.shui-sail'), sailm0: t('.shui-sailm'), bleed: t('.shui-bleed'), bleedEnd: end('.shui-bleed'), fdur: Math.max(...els('.shui-f').map(e => sec(cs(e).animationDuration))),
        region: (() => { const b = g.getBBox(), x = +mk.getAttribute('x'), y = +mk.getAttribute('y'); return x <= b.x && y <= b.y && x + +mk.getAttribute('width') >= b.x + b.width && y + +mk.getAttribute('height') >= b.y + b.height; })() };
      for (const k of steps) { r[k] = t('.shui-' + k); r[k + 'End'] = end('.shui-' + k); r['c' + k] = clipOf('.shui-' + k); }
      { const n = (m.querySelector('.shui-band').getAttribute('d').match(/-?[\d.]+/g) || []).map(Number); r.bandDir = n.length >= 4 && n[0] > n[n.length - 2] && n[1] < n[n.length - 1]; }   // v0.9.51：蜃身從右上起筆、往左下撇
      for (const k of ['band', 'crest', 'body', 'boat', 'head']) r['f' + k] = t('.shui-f' + k);
      return r; });
    const okOrder = sh.band < sh.crest && sh.crest < sh.body && sh.body < sh.hull && sh.hull < sh.mast && sh.mast < sh.sail && sh.sail < sh.head && sh.head < sh.bleed;
    const le = (x, y) => x <= y + 1e-6;   // 秒數相加有浮點誤差
    const okFill = le(sh.bandEnd, sh.fband) && le(sh.fband + sh.fdur, sh.crest) && le(sh.crestEnd, sh.fcrest) && le(sh.fcrest + sh.fdur, sh.body) && le(sh.bodyEnd, sh.fbody) && le(sh.fbody + sh.fdur, sh.hull)
      && le(Math.max(sh.hullEnd, sh.mastEnd), sh.fboat) && le(sh.fboat + sh.fdur, sh.sail) && le(sh.sailm0, sh.sail) && le(sh.sailEnd, sh.head) && le(sh.headEnd, sh.fhead) && le(sh.fhead + sh.fdur, sh.bleed);
    const okClip = sh.cband === 'shui-cband:poly shui-cshen:ink' && sh.ccrest === 'shui-ccrest:ink' && sh.cbody === 'shui-cbody:ink' && sh.chull === 'shui-cboat:ink' && sh.cmast === 'shui-cboat:ink' && sh.chead === 'shui-cshen:ink';
    ok2('v0.9.46: the 水 is written stroke by stroke under a mask (#shui-ink) that holds the whole wave; v0.9.51: the 蜃 body is written from upper right to lower left; v0.9.50: in the order the user drew — ① the 蜃 body (the long middle stroke, arching over the top of the head to the tip above the notch), ② the crest, ③ the wave body (the inner curl with it), ④ the hull, ⑤ the mast, ⑥ the sail hoisted, ⑦ the 蜃 head last; each stroke is clipped to its own part of the ink (the 蜃 body cut from the head at the neck by a polygon) and that part settles (.shui-f*) right after its strokes end, before the next step starts — nothing is filled in later; the v0.9.49 black cover and boat fade are gone', sh.mask === 'url(#shui-ink)' && sh.inMask && sh.pl && sh.n === 7 && sh.curl === 1 && !sh.old && sh.sailm && sh.region && okOrder && okFill && okClip && sh.bandDir, sh);
    const lp = await browser.newPage({ viewport: { width: 1280, height: 720 } }); lp.on('pageerror', (e) => errors.push('logo page: ' + e.message));
    await lp.goto(base, { waitUntil: 'load' }); await lp.waitForSelector('#title-logo');
    const own = () => [...document.getAnimations()].filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#title-logo'));
    const mid = await lp.evaluate((own) => { const list = eval(own)(); const m = document.getElementById('title-logo'), cs = (sel) => getComputedStyle(m.querySelector(sel)), off = (sel) => Math.min(...[...m.querySelectorAll(sel)].map(e => parseFloat(getComputedStyle(e).strokeDashoffset)));
      const at = (ms) => { for (const a of list) { a.pause(); a.currentTime = ms; } const r = { sail: +cs('.shui-sail').opacity, sailm: +cs('.shui-sailm').opacity, bleed: +cs('.shui-bleed').opacity };
        for (const k of ['band', 'crest', 'body', 'hull', 'mast', 'head']) r[k] = off('.shui-' + k);
        for (const k of ['band', 'crest', 'body', 'boat', 'head']) r['f' + k] = +cs('.shui-f' + k).opacity; return r; };
      return { n: list.length, a: at(900), b: at(2850) }; }, '(' + own.toString() + ')');
    await lp.close();
    // 收尾要讓動畫自己跑完（用程式暫停、拉時間過的動畫，Chromium 不會跟著 animation: none 收掉，帆會留在合成層上，那不是玩家碰得到的情形）
    const ep = await browser.newPage({ viewport: { width: 1280, height: 720 } }); ep.on('pageerror', (e) => errors.push('logo end page: ' + e.message));
    await ep.goto(base, { waitUntil: 'load' }); await ep.waitForSelector('#title-logo');
    await ep.waitForFunction(() => document.querySelector('#title-logo .shui').classList.contains('inked'), null, { timeout: 10000 }).catch(() => {});
    await ep.waitForTimeout(150);
    const end = await ep.evaluate((own) => { const g = document.querySelector('#title-logo .shui'); return { inked: g.classList.contains('inked'), mask: getComputedStyle(g).maskImage || getComputedStyle(g).mask, left: eval(own)().length }; }, '(' + own.toString() + ')');
    const clip = await ep.evaluate(() => { const r = document.getElementById('title-logo').getBoundingClientRect(); return { x: Math.floor(r.x), y: Math.floor(r.y), width: Math.ceil(r.width / 2), height: Math.ceil(r.height) }; });
    const shot = await ep.screenshot({ clip });
    await ep.evaluate(() => { const g = document.querySelector('#title-logo .shui'); g.removeAttribute('mask'); g.classList.remove('inked'); for (const e of document.querySelectorAll('#title-logo .shui-w, #title-logo .shui-bleed, #title-logo .shui-sail')) e.style.animation = 'none'; document.querySelector('#title-logo .shui-sail').style.opacity = '1'; });
    await ep.waitForTimeout(150); const raw = await ep.screenshot({ clip });
    const { a: m1, b: m2 } = mid;
    ok2('v0.9.46/v0.9.50: 0.9 s in, the 蜃 body is written and settled, the crest is being written, the wave body, the boat, the sail and the 蜃 head have not started; at 2.85 s the crest, the wave body and the boat are settled and the sail is going up, the 蜃 head still not started; left to run, once the last ink settles the mask is dropped and the logo is pixel for pixel the artwork', mid.n >= 14 && m1.band < 0.01 && m1.fband === 1 && m1.crest > 0.01 && m1.crest < 1.04 && m1.fcrest === 0 && m1.body > 1 && m1.hull > 1 && m1.head > 1 && m1.sail === 0 && m1.sailm === 0 && m1.bleed === 0
      && m2.fcrest === 1 && m2.fbody === 1 && m2.fboat === 1 && m2.mast < 0.01 && m2.sailm === 1 && m2.sail > 0.5 && m2.head > 1 && m2.fhead === 0 && m2.bleed === 0 && end.inked && /none/.test(end.mask) && shot.equals(raw), { mid, end, same: shot.equals(raw) });
    await ep.reload({ waitUntil: 'load' }); await ep.waitForSelector('#title-logo');
    { const again = await ep.evaluate((own) => { const g = document.querySelector('#title-logo .shui'), sl = document.querySelector('#title-logo .shui-sail'); return { inked: g.classList.contains('inked'), mask: getComputedStyle(g).maskImage || getComputedStyle(g).mask, sail: +getComputedStyle(sl).opacity, key: sessionStorage.getItem('xieyi.inked') }; }, '(' + own.toString() + ')');
      ok2('v0.9.122: the 水 is written once per launch — back on the start page in the same tab (a reload, as 回到主頁 does) it is already written: no mask, the sail up; a new tab writes it again (above)', again.inked && /none/.test(again.mask) && again.sail === 1 && again.key === '1', again); }
    await ep.close();
    const rp = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' }); rp.on('pageerror', (e) => errors.push('reduced-motion page: ' + e.message));
    await rp.goto(base, { waitUntil: 'load' }); await rp.waitForSelector('#title-logo');
    const rm = await rp.evaluate((own) => { const m = document.getElementById('title-logo'), cs = (sel) => getComputedStyle(m.querySelector(sel)); return { n: eval(own)().length, mask: cs('.shui').maskImage || cs('.shui').mask, sail: +cs('.shui-sail').opacity }; }, '(' + own.toString() + ')');
    ok2('v0.9.46: with reduced motion the 水 is simply there — no animation, no mask, the sail shown', rm.n === 0 && /none/.test(rm.mask) && rm.sail === 1, rm);
    await rp.close(); }
  { const fit = await page.evaluate(() => { const p = document.querySelector('#start .panel'), b = document.getElementById('btn-new').getBoundingClientRect(), pr = p.getBoundingClientRect(); return { vh: innerHeight, sh: p.scrollHeight, ch: p.clientHeight, btnInView: b.bottom <= pr.bottom }; });
    ok2('v0.9.43: at 1280×720 the start page fits without scrolling and 落筆 is in view (it used to need a scroll)', fit.vh === 720 && fit.sh <= fit.ch + 1 && fit.btnInView, fit); }
  { // ============ v0.9.103 龍虎榜：起始頁的黃榜、讀檔不倒轉（另開一頁，存檔各自分開）============
    const lp = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' }); lp.on('pageerror', (e) => errors.push('lhb page: ' + e.message));
    await lp.goto(base, { waitUntil: 'load' }); await lp.waitForTimeout(300);
    const empty = await lp.evaluate(() => { document.getElementById('btn-lhb').click(); const t = document.getElementById('lhb-body').textContent, r = document.getElementById('lhb-rule').textContent, open = !document.getElementById('lhbpanel').classList.contains('hidden'); return { t, r, open }; });
    await lp.keyboard.press('Enter'); await lp.waitForTimeout(200); const noStart = await lp.evaluate(() => !window.XIEYI || !XIEYI.game);
    await lp.keyboard.press('Escape'); const shut = await lp.evaluate(() => document.getElementById('lhbpanel').classList.contains('hidden'));
    ok2('v0.9.103: the start page has a 龍虎榜 slip by 成就; it opens the board (empty: no names yet) with the rules; Enter does not start a game behind it; Esc closes it', empty.open && /榜上還沒有名字/.test(empty.t) && /開過的最低難度那一榜/.test(empty.r) && /讀回早一點的存檔，錶不倒轉/.test(empty.r) && noStart && shut, [empty, noStart, shut]);
    await lp.click('[data-diff="hard"]'); await lp.click('#btn-new'); await lp.waitForFunction(() => window.XIEYI && XIEYI.game && !XIEYI.game.paused, null, { timeout: 15000 });
    const a = await lp.evaluate(() => { const g = XIEYI.game, r = { clock: g.clock, why: g.lhbWhy(), ho: g.player.hardOnly, gid: g.gid }; g.clock = 50; g.save(); localStorage.setItem('xieyi.lhb', JSON.stringify({ v: 1, runs: [{ gid: 'old-run', seed: 3, t: 7777, day: 50, at: Date.now(), gold: 1 }], clk: { [g.gid]: [900, Date.now()] } })); return r; });
    await lp.goto(base, { waitUntil: 'load' }); await lp.waitForTimeout(300);
    const board = await lp.evaluate(() => { document.getElementById('btn-lhb').click(); document.querySelector('#lhb-tabs [data-lhbd="hard"]').click(); const t = document.querySelector('#lhb-body table.lhb tbody').textContent; document.getElementById('lhb-close').click(); return t; });
    await lp.keyboard.press('Enter'); await lp.waitForFunction(() => window.XIEYI && XIEYI.game && !XIEYI.game.paused, null, { timeout: 15000 });
    const b = await lp.evaluate(() => ({ clock: XIEYI.game.clock, gid: XIEYI.game.gid }));
    ok2('v0.9.103: a new 宗師 game starts timed from zero; reloading it after the board has seen it run longer (900 s) picks up from 900, not the save\'s 50 — loading never turns the clock back', a.clock < 5 && a.why === '' && a.ho === true && b.gid === a.gid && b.clock >= 900 && b.clock < 905, [a, b]);
    ok2('v0.9.103: the board lists a game: rank, time 2:09:37, day, island, 服 for the golden one', /^1\s*2:09:37第 50 日#3/.test(board.replace(/\d{4}-\d\d-\d\d/, '')) && /服/.test(board), board);
    // v0.9.104：中途換到較低的難度，這一局就記在那一榜；換回宗師也不再回宗師榜
    await lp.evaluate(() => { const g = XIEYI.game; g.changeDiff('easy'); g.changeDiff('easy'); });
    await lp.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.diff.key === 'easy' && !XIEYI.game.paused, null, { timeout: 20000 });
    const low1 = await lp.evaluate(() => ({ low: XIEYI.game.player.lowDiff, line: XIEYI.game.lhbLine() }));
    await lp.evaluate(() => { const g = XIEYI.game; g.changeDiff('hard'); g.changeDiff('hard'); });
    await lp.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.diff.key === 'hard' && !XIEYI.game.paused, null, { timeout: 20000 });
    const low2 = await lp.evaluate(() => ({ low: XIEYI.game.player.lowDiff, ho: XIEYI.game.player.hardOnly, line: XIEYI.game.lhbLine(), clock: XIEYI.game.clock }));
    ok2('v0.9.104: a 宗師 game switched down to 初履 goes on the 初履 board, and stays there after switching back up; the clock carries on through the reloads', low1.low === 'easy' && /記在初履榜/.test(low1.line) && low2.low === 'easy' && low2.ho === false && /記在初履榜/.test(low2.line) && low2.clock >= 900, [low1, low2]);
    // 起始頁的榜：四個難度各一頁；網頁版沒有世界榜，桌面版連著 Steam 多一頁（這裡用假的 Steam 橋）
    await lp.goto(base, { waitUntil: 'load' }); await lp.waitForTimeout(300);
    const tabs = await lp.evaluate(async () => {
      localStorage.setItem('xieyi.lhb', JSON.stringify({ v: 1, runs: [{ d: 'easy', gid: 'e1', seed: 8, t: 600, day: 20, at: Date.now() }, { d: 'hard', gid: 'h1', seed: 3, t: 7777, day: 50, at: Date.now() }], clk: {} }));
      const $ = (q) => document.querySelector(q); $('#btn-lhb').click(); $('#lhb-tabs [data-lhbd="easy"]').click();
      const r = { names: [...document.querySelectorAll('#lhb-tabs [data-lhbd]')].map(b => b.textContent).join(), easy: $('#lhb-body').textContent, world0: !!$('#lhb-tabs [data-lhbw]') };
      $('#lhb-tabs [data-lhbd="story"]').click(); r.story = $('#lhb-body').textContent;
      window.XIEYI_STEAM = { lbUpload() {}, state: () => 'on', lbState: () => 'on', lbTop: async (name) => name === 'CLEAR_HARD' ? { ok: true, top: [{ rank: 1, ms: 5400000, det: [40, 1, 1, 7], name: '<b>墨客</b>' }, { rank: 2, ms: 7777000, det: [50, 0, 0, 3], name: '', me: true }], near: [{ rank: 2, ms: 7777000, det: [50, 0, 0, 3], name: '', me: true }] } : { ok: false, why: 'no-steam' } };
      $('#lhb-close').click(); $('#btn-lhb').click(); $('#lhb-tabs [data-lhbd="hard"]').click(); r.world1 = !!$('#lhb-tabs [data-lhbw="1"]'); $('#lhb-tabs [data-lhbw="1"]').click();
      await new Promise(ok => setTimeout(ok, 80)); r.hardWorld = $('#lhb-body').innerHTML;
      $('#lhb-tabs [data-lhbd="easy"]').click(); await new Promise(ok => setTimeout(ok, 80)); r.easyWorld = $('#lhb-body').textContent;
      delete window.XIEYI_STEAM; $('#lhb-close').click(); return r;
    });
    ok2('v0.9.104: the start-page board has a page per difficulty (逍遙 初履 人間 宗師); each shows only its own runs; the web version has no world page', tabs.names === '逍遙榜,初履榜,人間榜,宗師榜' && /10:00/.test(tabs.easy) && !/2:09:37/.test(tabs.easy) && /逍遙榜上還沒有名字/.test(tabs.story) && !tabs.world0, tabs);
    ok2('v0.9.104: with Steam running there is a Steam world page — names (escaped), times, 服, you marked and your rank; when Steam is off it says so', tabs.world1 && /1:30:00/.test(tabs.hardWorld) && /&lt;b&gt;墨客/.test(tabs.hardWorld) && /Steam 玩家（你）/.test(tabs.hardWorld) && /class="top2 me"/.test(tabs.hardWorld) && /第 2 名/.test(tabs.hardWorld) && /Steam 沒開著/.test(tabs.easyWorld), tabs);
    // v0.9.105（乙）：渡海開的新局錶接著走、分榜照兩局最低難度；按兩次才渡；落筆寫回渡海出發的那一格
    await lp.keyboard.press('Enter'); await lp.waitForFunction(() => window.XIEYI && XIEYI.game && !XIEYI.game.paused, null, { timeout: 15000 });
    const before = await lp.evaluate(() => { const g = XIEYI.game; for (let i = 0; i < 8 && g.naming; i++) g.nameOk(0); g.clock = 5000; g.player.cour = Math.max(g.player.cour, 1200); g.save(); g.crossSea(); document.getElementById('voyage-new').click(); return { home: g.home, low: g.player.lowDiff, cour: g.player.cour, armed: !!g.voyArm, carry: localStorage.getItem('xieyi.carry') }; });
    await Promise.all([lp.waitForNavigation({ waitUntil: 'load' }), lp.click('#voyage-new')]); await lp.waitForTimeout(300);
    const keys = await lp.evaluate(() => { const raw = localStorage.getItem('xieyi.carry'), clkRaw = localStorage.getItem('xieyi.carry.clk'), clk = JSON.parse(clkRaw || 'null'), moved = JSON.parse(clkRaw || 'null');
      localStorage.setItem('xieyi.carry', raw.replace(/@\d+/, '@3')); moved.slot = 3; localStorage.setItem('xieyi.carry.clk', JSON.stringify(moved));   // 當作從第三格渡的海：第一、二格空著，落筆也要寫回第三格
      return { raw, clk, s1: !!localStorage.getItem('xieyi.save.v5'), live: !!localStorage.getItem('xieyi.live') }; });
    await lp.click('[data-diff="hard"]'); await lp.click('#btn-new'); await lp.waitForFunction(() => window.XIEYI && XIEYI.game && !XIEYI.game.paused, null, { timeout: 15000 });
    const after = await lp.evaluate(() => { const g = XIEYI.game; return { home: g.home, clock: g.clock, low: g.player.lowDiff, cour: g.player.cour, why: g.lhbWhy(), line: g.lhbLine(), left: [localStorage.getItem('xieyi.carry'), localStorage.getItem('xieyi.carry.clk')] }; });
    ok2('v0.9.105: the first press only arms; the second sails off — the 繼續遊戲 and the slot are cleared, and the courage, the clock (5000 s) and the lowest difficulty (初履) are written for the next island', before.armed && /^\d+@1:n$/.test(keys.raw) && keys.clk && keys.clk.t === 5000 && keys.clk.low === 'easy' && keys.clk.slot === 1 && !keys.s1 && !keys.live, [before, keys]);
    ok2('v0.9.105 (乙): the island across the sea goes on the board — its clock carries on from 5000 s, its board is the lowest of both games (初履), its courage came along; 落筆 wrote back into the slot the voyage left from (3, though 1 and 2 were empty)', after.home === 3 && after.clock >= 5000 && after.clock < 5010 && after.low === 'easy' && after.cour === before.cour && after.why === '' && /記在初履榜/.test(after.line) && after.left[0] == null && after.left[1] == null, after);
    await lp.close(); }
  { // ============ v0.9.67 起始頁改版（使用者定）：故事兩句、生存之道成書挪到故事後面、難度頁籤連著說明、文字一欄寫明遊戲裡能換、各鈕各有樣子、吐槽在最下面一行 ============
    const st = await page.evaluate(() => {
      const $ = (s) => document.querySelector(s), R = (e) => e.getBoundingClientRect(), tabs = [...document.querySelectorAll('#start .diffrow button.tab')], was = $('#start .diffrow button.tab.on');
      const picks = {};
      for (const b of tabs) { b.click(); const on = $('#start .diffrow button.tab.on'), pane = $('#start .diffpane'); picks[b.dataset.diff] = { dn: $('#diff-desc .dname').textContent, name: b.querySelector('b').textContent, onIs: on === b, joined: Math.abs(R(on).bottom - R(pane).top) <= 3 && R(on).left >= R(pane).left - 1 && R(on).right <= R(pane).right + 1 }; }
      if (was) was.click();
      const intro = $('#start .intro');
      return { names: tabs.map(b => b.querySelector('b').textContent), keys: tabs.map(b => b.dataset.diff), picks, lore: $('#start .intro .lore').textContent, book: !!(intro && intro.querySelector('#btn-help.book .slip')), bookAfterLore: !!intro && intro.compareDocumentPosition($('#live')) === Node.DOCUMENT_POSITION_FOLLOWING,
        hintRow: !!$('#start .diffrow #diff-hint'), lang: $('#start .langrow').textContent, say: !!$('#start .footrow #btn-say.bubble'), sayLast: $('#start .footrow').lastElementChild === $('#btn-say'), newHint: !!$('#start .actrow #new-hint'),
        shapes: { brush: $('#btn-new').classList.contains('brush'), leaf: $('#btn-import').classList.contains('leaf'), seal: $('#btn-ach').classList.contains('seal') }, toc: parseFloat(getComputedStyle($('#help-toc')).fontSize) };
    });
    ok2('v0.9.67: the difficulties are tabs 逍遙・初履・人間・宗師 (keys story / easy / normal / hard unchanged); picking one marks it, its name heads the note below, and the picked tab sits joined to that note', st.names.join() === '逍遙,初履,人間,宗師' && st.keys.join() === 'story,easy,normal,hard' && Object.values(st.picks).every(v => v.onIs && v.joined && v.dn === v.name), st);
    ok2('v0.9.67: the story is two sentences (no 第十三夜, no recipes) with 生存之道 as a bound book right after it; the 宗師 hint sits beside the tabs', /撐過一夜/.test(st.lore) && !/第十三夜|取木|造一艘船/.test(st.lore) && st.book && st.bookAfterLore && st.hintRow, st);
    ok2('v0.9.67: 文字 says it can be changed in the game any time; 落筆 / 匯入存檔 / 成就 each have their own shape; 吐槽 is a speech bubble at the end of the bottom row; the 落筆 note sits in the button row', /隨時.{0,2}換/.test(st.lang) && st.shapes.brush && st.shapes.leaf && st.shapes.seal && st.say && st.sayLast && st.newHint, st);
    ok2('v0.9.67: the 生存之道 contents are a size up (17 px)', st.toc >= 17, st.toc);
    const dp = await browser.newPage({ viewport: { width: 1280, height: 720 } }); dp.on('pageerror', (e) => errors.push('demo start page: ' + e.message));
    await dp.goto(base + (base.indexOf('?') >= 0 ? '&' : '?') + 'demo=1', { waitUntil: 'load' }); await dp.waitForTimeout(150);
    const dfit = await dp.evaluate(() => { const p = document.querySelector('#start .panel'), n = document.getElementById('demo-note'); return { sh: p.scrollHeight, ch: p.clientHeight, note: !!n && !n.classList.contains('hidden') && !!n.closest('.introtxt') }; });
    ok2('v0.9.67: in the 試玩 build the red 試玩 line sits under the story (no box of its own) and the page still fits 1280×720', dfit.note && dfit.sh <= dfit.ch + 1, dfit);
    await dp.close(); }
  { // v0.9.43 src/disk.js：桌面版把存檔寫成檔案（給 Steam Cloud）。網頁版沒有 XIEYI_DISK、什麼都不做；這裡另開一個乾淨的瀏覽器環境，用假的檔案夾測對檔的規矩
    const web = await page.evaluate(() => !!window.XIEYI_DISK_ON);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript(() => {
      const load = () => JSON.parse(sessionStorage.getItem('__files') || '{"xieyi.carry":"42@1:n"}');
      const save = (f) => sessionStorage.setItem('__files', JSON.stringify(f));
      window.XIEYI_DISK = { readAll: () => sessionStorage.getItem('__fail') ? null : load(), write: (k, v) => { const f = load(); f[k] = v; save(f); return true; },
        remove: (k) => { const f = load(); delete f[k]; save(f); return true; }, backup: (k, v) => { sessionStorage.setItem('__bak.' + k, v); return true; }, dir: () => '/fake/saves',
        inbox: () => JSON.parse(sessionStorage.getItem('__inbox') || '[]'), inboxDir: () => '/fake/import',   // v0.9.77 import 資料夾
        inboxOpen: () => { sessionStorage.setItem('__opened', String((+sessionStorage.getItem('__opened') || 0) + 1)); return Promise.resolve(sessionStorage.getItem('__openFail') || ''); },   // v0.9.78
        inboxDone: (n, t) => { sessionStorage.setItem('__inbox', JSON.stringify(JSON.parse(sessionStorage.getItem('__inbox') || '[]').filter(f => f.name !== n))); sessionStorage.setItem('__done.' + n, t); return true; } };
    });
    const dp = await ctx.newPage(); dp.on('pageerror', (e) => errors.push('disk page: ' + e.message));
    const origin = base.replace(/\/[^/]*$/, '');
    await dp.goto(origin + '/style.css'); await dp.evaluate(() => { localStorage.setItem('xieyi.slot', '3'); localStorage.setItem('xieyi.carry', '1@1'); });   // 升級前就有的本機資料
    await dp.goto(base, { waitUntil: 'load' });
    const d1 = await dp.evaluate(() => { const f = JSON.parse(sessionStorage.getItem('__files')); return { on: !!window.XIEYI_DISK_ON, carry: localStorage.getItem('xieyi.carry'), bak: sessionStorage.getItem('__bak.xieyi.carry'), slotFile: f['xieyi.slot'], mark: localStorage.getItem('xieyi.disk'), tab: Object.keys(f).filter(k => /tab|disk|resume/.test(k)) }; });
    ok2('v0.9.43: first start with save files — the file wins (the local copy goes to a backup first), a key only in localStorage is written as a file; the web game has no disk layer', !web && d1.on && d1.carry === '42@1:n' && d1.bak === '1@1' && d1.slotFile === '3' && d1.mark === '1' && !d1.tab.length, { web, d1 });
    const d2 = await dp.evaluate(() => { const f = () => JSON.parse(sessionStorage.getItem('__files')); localStorage.setItem('xieyi.carry', '7@2'); const a = f()['xieyi.carry']; localStorage.removeItem('xieyi.carry'); const b = f()['xieyi.carry']; sessionStorage.setItem('x', 'y'); return { a, b, sess: 'x' in f() }; });
    ok2('v0.9.43: every later write and delete of a xieyi.* key goes to its file too (sessionStorage is left alone)', d2.a === '7@2' && d2.b === undefined && !d2.sess, d2);
    await dp.evaluate(() => { const f = JSON.parse(sessionStorage.getItem('__files')); delete f['xieyi.slot']; sessionStorage.setItem('__files', JSON.stringify(f)); });   // 別台電腦刪掉了
    await dp.reload({ waitUntil: 'load' });
    const d3 = await dp.evaluate(() => localStorage.getItem('xieyi.slot'));
    ok2('v0.9.43: a key whose file was deleted elsewhere is deleted here too once this machine has synced before', d3 === null, d3);
    { // v0.9.62：本機比較新的留本機的；成就兩邊併起來；讀不到資料夾那一回拿掉記號，下次照第一次對，這一回玩的不被刪
      await dp.evaluate(() => { localStorage.setItem('xieyi.save.v5.4', JSON.stringify({ savedAt: 2000, who: 'local' })); localStorage.setItem('xieyi.ach', JSON.stringify({ v: 1, got: { FIRE: { t: 1 } } }));
        const f = JSON.parse(sessionStorage.getItem('__files')); f['xieyi.save.v5.4'] = JSON.stringify({ savedAt: 1000, who: 'file' }); f['xieyi.ach'] = JSON.stringify({ v: 1, got: { DAWN: { t: 2 } } }); sessionStorage.setItem('__files', JSON.stringify(f)); });
      await dp.reload({ waitUntil: 'load' });
      const d4 = await dp.evaluate(() => { const f = JSON.parse(sessionStorage.getItem('__files')), ach = JSON.parse(localStorage.getItem('xieyi.ach')); return { local: JSON.parse(localStorage.getItem('xieyi.save.v5.4')).who, file: JSON.parse(f['xieyi.save.v5.4']).who, bak: sessionStorage.getItem('__bak.xieyi.save.v5.4'), ach: Object.keys(ach.got).sort().join(','), achFile: Object.keys(JSON.parse(f['xieyi.ach']).got).sort().join(',') }; });
      ok2('v0.9.62: when both sides have a save and they differ, the newer one (by its save time) wins — a newer local save is written back to the file (the older file goes to the backup), where before the file always won; achievements from both sides are merged', d4.local === 'local' && d4.file === 'local' && /file/.test(d4.bak || '') && d4.ach === 'DAWN,FIRE' && d4.achFile === 'DAWN,FIRE', d4);
      await dp.evaluate(() => sessionStorage.setItem('__fail', '1')); await dp.reload({ waitUntil: 'load' });
      const d5 = await dp.evaluate(() => { localStorage.setItem('xieyi.save.v5.5', JSON.stringify({ savedAt: 3000, who: 'offline' })); return { fail: !!window.XIEYI_DISK_FAIL, on: !!window.XIEYI_DISK_ON, mark: localStorage.getItem('xieyi.disk'), note: document.getElementById('backup-note').textContent, hidden: document.getElementById('backup-note').classList.contains('hidden') }; });
      await dp.evaluate(() => sessionStorage.removeItem('__fail')); await dp.reload({ waitUntil: 'load' });
      const d6 = await dp.evaluate(() => { const f = JSON.parse(sessionStorage.getItem('__files')); return { local: localStorage.getItem('xieyi.save.v5.5'), file: f['xieyi.save.v5.5'], mark: localStorage.getItem('xieyi.disk') }; });
      ok2('v0.9.62: if the save folder cannot be read, the start page says so and the sync mark is dropped — next time the folder is readable it syncs as the first time: what was saved meanwhile is written to a file, not deleted as "removed elsewhere"', d5.fail && !d5.on && d5.mark === null && !d5.hidden && /存檔資料夾/.test(d5.note) && !!d6.local && d6.file === d6.local && d6.mark === '1', { d5, d6 }); }
    { // v0.9.77 使用者定（甲）：Steam 版（有 XIEYI_DISK）沒有「匯入存檔」鈕；網頁版匯出的 .json 放進 import 資料夾，開遊戲時讀進第一個空格
      const raw = await page.evaluate(() => localStorage.getItem('xieyi.save.v5')), good = JSON.parse(raw)   // 第一格（起始頁上還沒有 window.XIEYI）
     , tst = Object.assign({}, good, { test: true });
      const ui = await dp.evaluate(() => ({ btn: document.getElementById('btn-import').classList.contains('hidden'), hint: document.getElementById('inbox-hint').textContent, shown: !document.getElementById('inbox-hint').classList.contains('hidden') }));
      const webBtn = await page.evaluate(() => !document.getElementById('btn-import').classList.contains('hidden') && document.getElementById('inbox-hint').classList.contains('hidden'));
      ok2('v0.9.77: the Steam build (it has a save folder) has no 匯入存檔 button — the 存檔 panel says where the import folder is instead; the web build keeps the button', ui.btn && ui.shown && /\/fake\/import/.test(ui.hint) && /\.json/.test(ui.hint) && webBtn, { ui, webBtn });
      { // v0.9.78：「存檔」浮窗多一顆「打開 import 資料夾」（殼用 shell.openPath 開），開不了說原因；網頁版沒有這顆
        const op = await dp.evaluate(async () => { const b = document.getElementById('inbox-open'), hint = () => document.getElementById('saves-hint').textContent, wait = () => new Promise(r => setTimeout(r, 30));
          const shown = !!b && !b.classList.contains('hidden'); b.click(); await wait(); const ok = hint(), n1 = sessionStorage.getItem('__opened');
          sessionStorage.setItem('__openFail', 'no file manager'); b.click(); await wait(); const bad = hint(); sessionStorage.removeItem('__openFail');
          return { shown, n1, ok, n2: sessionStorage.getItem('__opened'), bad, inHint: document.getElementById('inbox-hint').contains(b), text: document.getElementById('inbox-text').textContent }; });
        const webOpen = await page.evaluate(() => { const b = document.getElementById('inbox-open'); return !!b && b.classList.contains('hidden'); });
        ok2('v0.9.78: the Steam build\'s 存檔 panel has an 打開 import 資料夾 button that asks the shell to open the folder and says so; if the shell cannot, it says why and points to the path written above; the web build has no such button', op.shown && op.inHint && op.n1 === '1' && /開了 import 資料夾/.test(op.ok) && op.n2 === '2' && /打不開 import 資料夾.*no file manager/.test(op.bad) && /\/fake\/import/.test(op.text) && /雲端沒帶過來/.test(op.text) && webOpen, { op, webOpen });
      }
      await dp.evaluate((files) => sessionStorage.setItem('__inbox', JSON.stringify(files)), [
        { name: '墨畫蒼生-第一格-島7.json', text: JSON.stringify({ kind: 'xieyi-save', game: '墨畫蒼生', slot: 1, save: good }) },
        { name: 'notes.json', text: 'not a save' },
        { name: 'test.json', text: JSON.stringify({ kind: 'xieyi-save', slot: 6, save: tst }) }]);
      await dp.reload({ waitUntil: 'load' });
      const im = await dp.evaluate(() => { const f = JSON.parse(sessionStorage.getItem('__files')), s1 = JSON.parse(localStorage.getItem('xieyi.save.v5') || 'null'), s6 = JSON.parse(localStorage.getItem('xieyi.save.v5.6') || 'null');
        return { s1: s1 && s1.seed, file1: !!f['xieyi.save.v5'], s6: s6 && s6.test, done: sessionStorage.getItem('__done.墨畫蒼生-第一格-島7.json'), bad: sessionStorage.getItem('__done.notes.json'), tbad: sessionStorage.getItem('__done.test.json'), tests: ((window.XIEYI_SERVER || {}).test || []).length, left: JSON.parse(sessionStorage.getItem('__inbox')).length, note: document.getElementById('backup-note').textContent, card1: (document.querySelector('.save-card[data-slot="1"]') || {}).textContent || '' }; });
      // 測試服第六格是測試格，測試存檔讀進那裡；正式服沒有測試格，測試存檔標 .bad、說「這一服沒有測試格」
      const tOk = im.tests ? im.s6 === true && /從 import 資料夾讀進了2份存檔：第一格、第六格/.test(im.note) : im.s6 == null && im.tbad === 'bad' && /從 import 資料夾讀進了1份存檔：第一格/.test(im.note) && /test\.json.*沒有測試格/.test(im.note);
      ok2('v0.9.77: an exported save dropped in the import folder is read into the first empty slot when the game opens (and written to its save file for Steam Cloud), the file marked .done; a file that is not a save is marked .bad; a test save goes to a test slot (or, on a server without test slots, is marked .bad); the start page says what was read and what was not', im.s1 === good.seed && im.file1 && tOk && im.done === 'done' && im.bad === 'bad' && im.left === 0 && /notes\.json/.test(im.note) && new RegExp('島 #' + good.seed).test(im.card1), im);
    }
    await ctx.close(); }
  ok2('the newest save (slot 1) is selected by default', cards[0].on && cards.slice(1).every(c => !c.on));
  ok2('an occupied card tells island, difficulty, day, courage and time (no night, no slept-nights — v0.6.10)', /島 #7/.test(cards[0].text) && /人間/.test(cards[0].text) && /第 \d+ 日/.test(cards[0].text) && !/夜/.test(cards[0].text) && /膽氣第 \d+ 重/.test(cards[0].text) && !/睡過/.test(cards[0].text) && /存於 \d\d\/\d\d/.test(cards[0].text), cards[0].text);
  ok2('slot 3 shows its own island, difficulty and courage', /島 #99/.test(cards[2].text) && /宗師/.test(cards[2].text) && /膽氣第 5 重/.test(cards[2].text), cards[2].text);
  ok2('slot 2 is empty and says so', cards[1].empty && /空格/.test(cards[1].text) && !/繼續/.test(cards[1].text));
  { // v0.9.68：八格收進「存檔」（使用者定）——左邊繼續遊戲、右邊一疊紙的「存檔」，點開才看得到八格與匯入
    const d0 = await page.evaluate(() => { const $ = (s) => document.querySelector(s), R = (e) => e.getBoundingClientRect(), sp = $('#savepanel'), lv = R($('#live')), bt = R($('#btn-saves')); return { hidden: sp.classList.contains('hidden'), inPanel: sp.contains($('#saves')) && sp.contains($('#btn-import')), stack: $('#btn-saves').classList.contains('stack'), right: bt.left >= lv.right - 1 && Math.abs((bt.top + bt.bottom) / 2 - (lv.top + lv.bottom) / 2) < 30, count: $('#saves-count').textContent, hint: $('#new-hint').textContent, cardsVis: $('.save-card').getClientRects().length }; });
    ok2('v0.9.68: the eight slots sit behind a 存檔 button (a stack of paper) to the right of 繼續遊戲; the slots and 匯入存檔 are in its panel, closed at first; the button says how many slots are used', d0.hidden && d0.inPanel && d0.stack && d0.right && d0.count === '存了兩格' && d0.cardsVis === 0, d0);
    ok2('v0.9.68: without picking a slot, 落筆 writes into the first empty one (slot 2), not over the last played', /落筆寫在第二格/.test(d0.hint), d0.hint);
    await page.click('#btn-saves'); await page.waitForTimeout(60);
    const d1 = await page.evaluate(() => ({ open: !document.getElementById('savepanel').classList.contains('hidden'), hint: document.getElementById('saves-hint').textContent, on: document.querySelector('.save-card.on').dataset.slot, vis: document.querySelector('.save-card').getClientRects().length }));
    await page.keyboard.press('Escape'); await page.waitForTimeout(40);
    const d2 = await page.evaluate(() => document.getElementById('savepanel').classList.contains('hidden'));
    await page.click('#btn-saves'); await page.mouse.click(5, 5); await page.waitForTimeout(40);
    const d3 = await page.evaluate(() => document.getElementById('savepanel').classList.contains('hidden'));
    ok2('v0.9.68: 存檔 opens the panel (the last played slot framed, the note says 落筆 goes to slot 2, the first empty one); Esc and a click outside close it', d1.open && d1.vis > 0 && d1.on === '1' && /上回玩的是第一格/.test(d1.hint) && /第二格（第一個空格）/.test(d1.hint) && d2 && d3, { d1, d2, d3 }); }
  await tap('.save-card[data-slot="3"] .save-no');
  ok2('clicking a card selects it and the hint warns that 落筆 would overwrite', await page.$eval('.save-card.on', c => c.dataset.slot) === '3' && /覆蓋/.test(await page.$eval('#new-hint', e => e.textContent)));
  await drawer(page, false); await page.keyboard.press('Enter'); await started();
  const r0 = await page.evaluate(() => ({ slot: XIEYI.game.slot, home: XIEYI.game.home, seed: XIEYI.game.seed }));
  ok2('v0.9.41: Enter goes on with the 繼續遊戲 (island 7, from slot 1), whatever card is selected', r0.slot === 0 && r0.home === 1 && r0.seed === 7, r0);
  await page.goto(base, { waitUntil: 'load' });
  { const lc = await page.$eval('#live', e => ({ cls: e.className, text: e.textContent }));
    ok2('v0.9.41: the start page has a 繼續遊戲 card above the eight slots — island 7, its day and courage, and that this moment is also in slot 1', /live-card/.test(lc.cls) && !/empty/.test(lc.cls) && /繼續遊戲/.test(lc.text) && /島 #7/.test(lc.text) && /第一格/.test(lc.text) && /每十息/.test(lc.text), lc);
    ok2('v0.9.41: slot 1 says its game is the one in the 繼續遊戲; the slot buttons read 讀這格', /這一局正在「繼續遊戲」/.test(await page.$eval('.save-card[data-slot="1"]', c => c.textContent)) && await page.$eval('.save-card[data-slot="3"] .save-go', b => b.textContent) === '讀這格'); }
  await tap('.save-card[data-slot="3"] .save-no'); await page.keyboard.press('Enter'); await started();   // v0.9.68：「存檔」開著時回車讀框起來的那一格（不是繼續遊戲）
  const r1 = await page.evaluate(() => ({ slot: XIEYI.game.slot, home: XIEYI.game.home, seed: XIEYI.game.seed, diff: XIEYI.game.diff.key, last: localStorage.getItem('xieyi.slot'), day: XIEYI.DAY, wday: window.World.DAY, d: XIEYI.game.day(), bday: JSON.parse(localStorage.getItem('xieyi.save.v5.3')).brief.day, live: JSON.parse(localStorage.getItem('xieyi.live')).seed }));
  ok2('讀這格 on slot 3 plays island 99 on hard from there, and the 繼續遊戲 is now that game (v0.9.41); v0.9.68: with the 存檔 panel open, Enter reads the framed slot, not the 繼續遊戲 (island 7)', r1.slot === 0 && r1.home === 3 && r1.seed === 99 && r1.diff === 'hard' && r1.last === '3' && r1.live === 99, r1);
  ok2('v0.9.100: the hard island runs 480-s days like every other; the save keeps its day number', r1.day === 480 && r1.wday === 480 && r1.d === r1.bday, r1);
  { const pl = await page.evaluate(() => { const g = XIEYI.game, s3 = JSON.parse(localStorage.getItem('xieyi.save.v5.3')); const r = { live: g.played, wt: g.world.time, s3wt: s3.world.time, s3pl: s3.played }; g.played += 100; g.save(); return r; });
    ok2('v0.9.41: the 繼續遊戲 keeps how long this game has been played (played), apart from world.time — loading slot 3 on 宗師 (v0.9.100: same 480-s day, so world.time stays), played starts where slot 3 left off', Math.abs(pl.wt - pl.s3wt) < 30 && pl.live >= (pl.s3pl != null ? pl.s3pl : pl.s3wt) - 1e-6 && pl.live - (pl.s3pl != null ? pl.s3pl : pl.s3wt) < 30, pl);
    await page.goto(base, { waitUntil: 'load' });
    const lw = await page.$eval('#live', e => e.textContent);
    await tap('.save-card[data-slot="1"] .save-go'); await page.waitForTimeout(150);
    const w1 = await page.evaluate(() => ({ game: !!window.XIEYI, btn: document.querySelector('.save-card[data-slot="1"] .save-go').textContent, hint: document.getElementById('new-hint').textContent }));
    await tap('#btn-new'); await page.waitForTimeout(100); const w2 = await page.evaluate(() => document.getElementById('btn-new').textContent);
    ok2('v0.9.41: when the 繼續遊戲 has played on past every slot, the card says so, and 讀這格 elsewhere or 落筆 need a second press (the hint says what would be lost)', /還沒存進格子的進度/.test(lw) && !w1.game && /再按一次/.test(w1.btn) && /還沒存進任何一格/.test(w1.hint) && /繼續遊戲/.test(w2), { lw, w1, w2 });
    await tap('#live .live-go'); await started();
    await page.evaluate(() => { const g = XIEYI.game; g.save(3); g.mark = { n: 3, t: g.world.time }; g.save(); }); }
  await page.goto(base, { waitUntil: 'load' });
  ok2('the last played slot is selected after reload', await page.$eval('.save-card.on', c => c.dataset.slot) === '3');
  { // v0.9.62：讀回較早的存檔點再玩，另一格同一局玩得比較久，不算「已存」；別的分頁動過存檔，按下去先重讀、不照舊快照
    const keep = await page.evaluate(() => ({ s3: localStorage.getItem('xieyi.save.v5.3'), live: localStorage.getItem('xieyi.live') }));
    await page.evaluate(() => { const k = 'xieyi.save.v5.3', s = JSON.parse(localStorage.getItem(k)); s.played = (s.played || 0) + 1000; localStorage.setItem(k, JSON.stringify(s)); });
    await page.goto(base, { waitUntil: 'load' });
    const lt = await page.$eval('#live', e => e.textContent);
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('xieyi.live')); s.savedAt = Date.now() + 5; s.played = (s.played || 0) + 3; localStorage.setItem('xieyi.live', JSON.stringify(s)); });   // 別的分頁剛存了一回
    await tap('#live .live-go'); await page.waitForTimeout(150);
    const st = await page.evaluate(() => ({ game: !!window.XIEYI, hint: document.getElementById('new-hint').textContent }));
    ok2('v0.9.62: when you go back to an earlier save point and play on, another slot of the same game that was played longer no longer counts as "this moment is saved"; and if another tab saved while this start page was open, the first press re-reads the slots instead of playing the stale copy', /還沒存進格子的進度/.test(lt) && !st.game && /別的分頁/.test(st.hint), { lt: lt.slice(0, 140), st });
    await page.evaluate((k) => { localStorage.setItem('xieyi.save.v5.3', k.s3); localStorage.setItem('xieyi.live', k.live); }, keep);
    await page.goto(base, { waitUntil: 'load' }); }
  { await page.click('.diffrow button[data-diff="easy"]'); const de = await page.$eval('#diff-desc', e => e.textContent); await page.click('.diffrow button[data-diff="hard"]'); const dh = await page.$eval('#diff-desc', e => e.textContent); await page.click('.diffrow button[data-diff="normal"]'); const dn = await page.$eval('#diff-desc', e => e.textContent);
    ok2('v0.9.100: the difficulty notes no longer give a day length (all 480 s) but say how hunger and the night\'s cold differ', !/一日/.test(de + dn + dh) && /夜裡冷得慢/.test(de) && /餓得快近一成/.test(dh) && /夜裡更冷/.test(dh), [de, dn, dh]);
    const hint = await page.$eval('#diff-hint', e => ({ t: e.textContent, vis: getComputedStyle(e).display !== 'none', hard: e.classList.contains('hard') }));
    ok2('v0.8.23: choosing a difficulty, the hint is always there (its own line, brighter on 宗師) — someone who stays on hard and leans on no one may meet a good thing', /誰也不靠/.test(hint.t) && hint.vis && !hint.hard && !/誰也不靠/.test(dh), hint); }
  await tap('.save-card[data-slot="2"] .save-no'); await page.fill('#seed', '123'); await tap('#btn-new'); await started();
  const r2 = await page.evaluate(() => { XIEYI.game.save(); return { slot: XIEYI.game.home, live: XIEYI.game.slot, seed: XIEYI.game.seed, s2: JSON.parse(localStorage.getItem('xieyi.save.v5.2')).seed, s1: JSON.parse(localStorage.getItem('xieyi.save.v5')).seed, s3: JSON.parse(localStorage.getItem('xieyi.save.v5.3')).seed, dl: JSON.parse(localStorage.getItem('xieyi.save.v5.2')).world.dayLen }; });
  ok2('落筆 on an empty slot starts island 123 in slot 2 (its start is saved there; v0.9.41: the game itself autosaves to the 繼續遊戲) and leaves slots 1 and 3 alone', r2.slot === 2 && r2.live === 0 && r2.seed === 123 && r2.s2 === 123 && r2.s1 === 7 && r2.s3 === 99, r2);
  ok2('v0.8.22: a new island begun on 人間 is not "hard all the way"', await page.evaluate(() => XIEYI.game.diff.key === 'normal' && XIEYI.game.player.hardOnly === false));
  ok2('v0.9.100: a new island saves 480-s days', r2.dl === 480, r2);
  await page.goto(base, { waitUntil: 'load' });
  await tap('.save-card[data-slot="1"] .save-no'); await tap('#btn-new'); await page.waitForTimeout(150);
  const armed = await page.evaluate(() => ({ started: !!window.XIEYI, text: document.getElementById('btn-new').textContent }));
  ok2('落筆 on an occupied slot asks first instead of overwriting', !armed.started && /覆蓋第一格/.test(armed.text), armed);
  await tap('.save-card[data-slot="3"] .save-del'); await page.waitForTimeout(100);
  ok2('arming 刪 drops the overwrite question and asks 真的刪？', await page.$eval('#btn-new', b => b.textContent) === '落筆' && /真的刪/.test(await page.$eval('.save-card[data-slot="3"] .save-del', b => b.textContent)));
  await tap('.save-card[data-slot="3"] .save-del'); await page.waitForTimeout(100);
  const after = await page.evaluate(() => ({ gone: !localStorage.getItem('xieyi.save.v5.3'), empty: document.querySelector('.save-card[data-slot="3"]').classList.contains('empty'), n: document.querySelectorAll('.save-card').length, still1: !!localStorage.getItem('xieyi.save.v5'), still2: !!localStorage.getItem('xieyi.save.v5.2') }));
  ok2('second 刪 clears slot 3 only and the card turns empty', after.gone && after.empty && after.n === 8 && after.still1 && after.still2, after);
  await tap('.save-card[data-slot="1"] .save-no'); await page.fill('#seed', '55'); await tap('#btn-new'); await page.waitForTimeout(100); await tap('#btn-new'); await started();
  const r3 = await page.evaluate(() => { XIEYI.game.save(); return { slot: XIEYI.game.home, seed: XIEYI.game.seed, s1: JSON.parse(localStorage.getItem('xieyi.save.v5')).seed, cour: XIEYI.game.player.cour }; });
  ok2('second 落筆 overwrites slot 1 with island 55', r3.slot === 1 && r3.seed === 55 && r3.s1 === 55, r3);
  await page.evaluate(() => { localStorage.setItem('xieyi.carry', '500@2'); });
  await page.goto(base + '?autostart=1&seed=8&slot=1', { waitUntil: 'load' }); await started();
  const c1 = await page.evaluate(() => ({ slot: XIEYI.game.home, cour: XIEYI.game.player.cour, carry: localStorage.getItem('xieyi.carry') }));
  await page.goto(base + '?autostart=1&seed=9&slot=2', { waitUntil: 'load' }); await started();
  const c2 = await page.evaluate(() => ({ slot: XIEYI.game.home, cour: XIEYI.game.player.cour, carry: localStorage.getItem('xieyi.carry') }));
  ok2('courage carried over the sea waits for its own slot: slot 1 gets none, slot 2 gets 500 and the note is spent', c1.slot === 1 && c1.cour === 0 && c1.carry === '500@2' && c2.slot === 2 && c2.cour === 500 && c2.carry === null, { c1, c2 });
  // v0.8.10 測試服：伺服器設定（src/server.js）列的格是測試格（測試服六七八，v0.9.2 起正式服第八格）；沒列就沒有
  { await page.goto(base, { waitUntil: 'load' });
    const tc = await page.evaluate(() => ({ server: window.XIEYI_SERVER || null, tests: [...document.querySelectorAll('.save-card.test')].map(c => c.dataset.slot).join('') }));
    const TS = (tc.server && tc.server.test) || [];
    if (TS.length) {
      const T = TS[0], T2 = TS[TS.length - 1], key = (n) => n === 1 ? 'xieyi.save.v5' : 'xieyi.save.v5.' + n;
      ok2('v0.8.10 測試服: the start page marks the server\'s test slots (' + TS.join('、') + ') as 測試', tc.tests === TS.join('') && /測試/.test(await page.$eval('.save-card[data-slot="' + T + '"]', c => c.textContent)), tc);
      await tap('.save-card[data-slot="' + T + '"] .save-no'); await page.fill('#seed', '66'); await tap('#btn-new'); await started();
      const t6 = await page.evaluate((T2) => { const g = XIEYI.game, p = g.player; g.addItem('木', 2); const r = { test: g.test, slot: g.home, slots: g.slots(), tools: g.toolSlots(), gods: p.tools.map(s => s.n).join(','), lv: g.level(), inf: g.count('木') === Infinity, tag: !!document.getElementById('testtag') };
        g.togglePause(); r.toNormal = document.querySelector('.saveas-slot[data-slot="1"]').disabled; r.toTest = document.querySelector('.saveas-slot[data-slot="' + T2 + '"]').disabled; g.togglePause(); g.save(); return r; }, T2);
      ok2('v0.8.10 測試服: 落筆 in a test slot starts a test game — 62 bag slots (v0.8.14: 32 + 30), 14 tools, the god weapons, courage ∞, gathered wood ∞, the corner tag', t6.test && t6.slot === T && t6.slots === 62 && t6.tools === 14 && /九閽鳴雷/.test(t6.gods) && /燭龍焚溟/.test(t6.gods) && t6.lv === 99 && t6.inf && t6.tag, t6);
      ok2('v0.8.10 測試服: a test game cannot be saved into a normal slot (only into the test slots)', t6.toNormal === true && t6.toTest === false, t6);
      await page.goto(base, { waitUntil: 'load' });
      ok2('v0.8.10 測試服: its card reads 膽氣第 ∞ 重', /膽氣第 ∞ 重/.test(await page.$eval('.save-card[data-slot="' + T + '"]', c => c.textContent)));
      // v0.9.2：正式服把第八格改成測試格時，玩家原本存在那一格的正式存檔（沒帶 test）照常玩；正式的一局「存到」測試格，那一份才是測試格
      await page.evaluate(([k1, kT]) => { localStorage.removeItem('xieyi.live'); const sv = JSON.parse(localStorage.getItem(k1)); delete sv.test; sv.player.cour = 777; sv.player.pouches = 1; localStorage.setItem(kT, JSON.stringify(sv)); }, [key(1), key(T)]);
      await page.goto(base, { waitUntil: 'load' });
      const plain = await page.$eval('.save-card[data-slot="' + T + '"]', c => ({ test: c.classList.contains('test'), text: c.textContent }));
      await tap('.save-card[data-slot="' + T + '"] .save-go'); await started();
      const kept = await page.evaluate(() => { const g = XIEYI.game, p = g.player; return { test: g.test, cour: p.cour, pouches: p.pouches, tag: !!document.getElementById('testtag'), slots: g.slots() }; });
      ok2('v0.9.2: a normal save already sitting in a test slot stays a normal game — no 測試 mark, courage and pouches untouched, no corner tag', !plain.test && !/測試/.test(plain.text) && !kept.test && kept.cour === 777 && kept.pouches === 1 && !kept.tag && kept.slots === 18, { plain, kept });
      const copy = await page.evaluate(([T, kT]) => { const g = XIEYI.game, s0 = g.slot; g.slot = 1; localStorage.removeItem(kT); g.save(T); g.slot = s0; const sv = JSON.parse(localStorage.getItem(kT) || '{}'); localStorage.removeItem(kT); g.save = () => true; return { test: sv.test === true }; }, [T, key(T)]);   // 當作是從第一格那一局抄過來
      ok2('v0.9.2: …and a normal game saved into a test slot (存到) is marked a test save', copy.test, copy);
      await page.evaluate((kT) => localStorage.removeItem(kT), key(T));
    } else ok2('正式服: no test slots on the start page', tc.tests === '', tc);
    // v0.9.20 上線：測試的局落在不是測試格的格子裡（正式服拿掉測試格後第八格留下的）——不給接著玩，只能匯出或刪；Enter、換難度後的接著玩也不讀它
    const NT = [1, 2, 3, 4, 5, 6, 7, 8].find(n => TS.indexOf(n) < 0), kN = NT === 1 ? 'xieyi.save.v5' : 'xieyi.save.v5.' + NT;
    const keep = await page.evaluate((kN) => localStorage.getItem(kN), kN);
    await page.evaluate((kN) => { localStorage.removeItem('xieyi.live'); localStorage.setItem(kN, JSON.stringify({ v: 5, ver: 'v0.9.20', seed: 4321, diff: 'normal', test: true, savedAt: Date.now(), world: { time: 1000, gen: 5 }, player: { cour: 0 } })); localStorage.setItem('xieyi.slot', String(1)); }, kN);
    await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(120);
    const sc = await page.$eval('.save-card[data-slot="' + NT + '"]', c => ({ stray: c.classList.contains('stray'), text: c.textContent, go: c.querySelector('.save-go').disabled, out: !c.querySelector('.save-out').disabled, del: !c.querySelector('.save-del').disabled }));
    await tap('.save-card[data-slot="' + NT + '"] .save-no'); await page.keyboard.press('Enter'); await page.waitForTimeout(120);
    const se = await page.evaluate(() => ({ game: !!(window.XIEYI && window.XIEYI.game), hint: document.getElementById('new-hint').textContent }));
    await page.evaluate((NT) => localStorage.setItem('xieyi.resume', String(NT)), NT); await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(120);
    const sr = await page.evaluate(() => ({ game: !!(window.XIEYI && window.XIEYI.game), start: !document.getElementById('start').classList.contains('hidden') }));
    ok2('v0.9.20: a test save sitting in a slot that is not a test slot (正式服 dropped its test slot) cannot be continued — marked, 繼續 disabled, export and delete still there; Enter and the resume path do not load it', sc.stray && /不能接著玩/.test(sc.text) && sc.go && sc.out && sc.del && !se.game && /測試的局/.test(se.hint) && !sr.game && sr.start, { sc, se, sr });
    await page.evaluate(([kN, keep]) => { if (keep) localStorage.setItem(kN, keep); else localStorage.removeItem(kN); }, [kN, keep]);
  }
  // v0.8.2：遊戲裡換難度——按兩次、存檔、重新讀進來，第幾日幾時照舊，只換一日多長
  { await page.goto(base + '?autostart=1&seed=31&slot=4', { waitUntil: 'load' }); await started();
    const b0 = await page.evaluate(() => { const g = XIEYI.game; g.world.time = XIEYI.DAY * 2 + XIEYI.DAY * 0.4; g.togglePause(); const r = { day: g.day(), frac: g.dayT(), diff: g.diff.key, buttons: document.querySelectorAll('#pause-diff button').length, on: document.querySelector('#pause-diff button.on').dataset.diff }; document.querySelector('#pause-diff button[data-diff="easy"]').click(); r.armed = document.querySelector('#pause-diff button[data-diff="easy"]').textContent; r.still = g.diff.key; return r; });
    ok2('v0.8.2: the pause panel has the four difficulties (逍遙 since v0.9.65), this one marked; the first click only asks', b0.buttons === 4 && b0.on === 'normal' && /再按一次換成初履/.test(b0.armed) && b0.still === 'normal', b0);
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.evaluate(() => document.querySelector('#pause-diff button[data-diff="easy"]').click())]); await started();
    const b1 = await page.evaluate(() => { const g = XIEYI.game; return { slot: g.home, seed: g.seed, diff: g.diff.key, DAY: XIEYI.DAY, day: g.day(), frac: g.dayT(), toast: document.getElementById('toasts').textContent, saved: JSON.parse(localStorage.getItem('xieyi.live')).diff, resume: localStorage.getItem('xieyi.resume') }; });
    ok2('v0.8.2: the second click saves, reloads and goes straight back in — same slot and island, now easy (v0.9.100: the day stays 480 s)', b1.slot === 4 && b1.seed === 31 && b1.diff === 'easy' && b1.DAY === 480 && b1.saved === 'easy' && b1.resume === null, b1);
    ok2('v0.8.2: …the day and the time of day stay as they were, and a toast says so', b1.day === b0.day && Math.abs(b1.frac - b0.frac) < 0.01 && /難度換成了初履/.test(b1.toast), [b0.day, b0.frac, b1.day, b1.frac]); }
  // v0.9.8：腳程（四下無敵快五成）、蜃再多三成五、大地圖的主動指路、生存之道的檢索與目錄
  { await page.goto(base + '?autostart=1&seed=7&slot=3', { waitUntil: 'load' }); await started();
    const r = await page.evaluate(() => {
      const g = XIEYI.game, p = g.player, w = g.world, E = g.ents, out = {}; g.userPaused = true; g.paused = true; w.fogP = 0; w.snowP = w.thunderP = w.galeP = w.breezeP = 0; g.galePushP = 0; g.warnEnabled = false;
      E.list = E.list.filter(e => e.type === '鷹' && e.tame);
      const free = (x, y) => g.pass(x, y) && !E.at(x, y) && !w.shipAt(x, y), d = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => free(p.x + dx, p.y + dy));
      const step = () => { const x0 = p.x, y0 = p.y; p.moveT = 0; const ok = g.tryStep(d[0], d[1]), o = { ok, dur: p.stepDur, walk: w.info(p.x, p.y).walk }; p.x = p.rx = x0; p.y = p.ry = y0; return o; };
      const k = (o) => o.dur / (0.17 / (o.walk > 0 ? o.walk : 0.6) / g.ironSpeed() / 0.9);   // 跟原本的步子比（v0.9.59 起陸上一步多花 1/0.9，先除掉，這裡只量快五成）
      const a = step(); out.open = k(a);
      const tx = p.x + d[0], ty = p.y + d[1], t0 = w.get(tx, ty), slow = Object.keys(G.DB).find(c => G.DB[c].walk > 0 && G.DB[c].walk < 0.7 && G.DB[c].kind !== 'water' && !G.DB[c].bog && !G.DB[c].stair && G.DB[c].kind !== 'object');
      w.set(tx, ty, slow); const b = step(); out.slow = [slow, b.walk, k(b), b.ok]; w.set(tx, ty, t0);
      const wolf = E.add('狼', p.x - d[0] * 3, p.y - d[1] * 3); out.wolf4 = k(step()); wolf.x = p.x - d[0] * 4; wolf.y = p.y - d[1] * 4; out.wolf5 = k(step()); E.remove(wolf);   // 照走到的那一格量：四格、五格
      const gh = E.add('魄', p.x - d[0] * 2, p.y - d[1] * 2); out.ghost = k(step()); E.remove(gh);
      const deer = E.add('鹿', p.x - d[0] * 2, p.y - d[1] * 2); out.deer = k(step()); E.remove(deer);
      const ib = g.inBossLand; g.inBossLand = () => true; out.boss = k(step()); g.inBossLand = ib;
      { const t1 = w.get(p.x, p.y); w.set(p.x, p.y, '水'); out.raft = g.walkFast(); w.set(p.x, p.y, t1); }   // 撐竹筏過水（v0.9.9）
      out.seaP = E.seaP;
      // 主動指路
      p.nestHints = { '封豨': 1 }; p.zones = Object.assign({}, p.zones, { '大風': 1 }); g.mapZoom = 2; g.toggleMap(); out.guideHidden = document.getElementById('map-nests').classList.contains('hidden');
      g.toggleGuide(); const btns = [...document.querySelectorAll('#map-nestlist button')]; out.btns = btns.map(x => x.textContent);
      btns.find(x => /桑林|Mulberry Forest/.test(x.textContent)).click(); const z = g.bossZone('封豨'), v = g.renderer.mapView, note = document.getElementById('map-nestnote');
      out.note = note.classList.contains('hidden') ? '' : note.textContent; out.focus = g.mapFocus; out.zoom = g.mapZoom; out.inView = z.x >= v.ox && z.x <= v.ox + v.N && z.y >= v.oy && z.y <= v.oy + v.N; out.dir = g.dirName(z.x - p.x, z.y - p.y);
      g.toggleGuide(); out.off = document.getElementById('map-nests').classList.contains('hidden') && !g.mapFocus && note.classList.contains('hidden');
      { const keep = p.nestHints; p.nestHints = Object.fromEntries(G.zones(g.seed).map(z => [z.id, 1])); g.toggleGuide(); const pane = document.querySelector('#map .panel'), bs = [...document.querySelectorAll('#map-nestlist button')];
        out.fit = { n: bs.length, over: pane.scrollHeight - pane.clientHeight, bottom: Math.round(Math.max(...bs.map(b => b.getBoundingClientRect().bottom))), H: innerHeight, rows: new Set(bs.map(b => Math.round(b.getBoundingClientRect().top))).size };
        g.toggleGuide(); p.nestHints = keep; }
      g.toggleMap();
      // 生存之道
      const H = XIEYI.Help, hp = document.getElementById('help'); hp.classList.remove('hidden');
      const toc = [...document.querySelectorAll('#help-toc a')].map(x => x.textContent); out.toc = { n: toc.length, has: ['這是什麼', '活下去', '操作', '腳程', '灶', '共工'].every(t => toc.includes(t)) };
      const n1 = H.find('灶 柴架'), vis = [...hp.querySelectorAll('.cols.zh-only p, .cols.zh-only li')].filter(e => !e.classList.contains('nohit')).map(e => e.textContent);
      out.find = { n1, all: vis.every(t => t.includes('灶') && t.includes('柴架')), count: document.getElementById('help-count').textContent, one: hp.classList.contains('searching'), hl: window.CSS && CSS.highlights && CSS.highlights.get('help-hit') ? CSS.highlights.get('help-hit').size : -1 };
      const n0 = H.find('紙飛機九十九'); out.none = { n0, h3: [...hp.querySelectorAll('.cols.zh-only h3')].every(h => h.classList.contains('nohit')), count: document.getElementById('help-count').textContent };
      I18N.set('hans'); const hs = H.find('鱼'), ht = H.find('魚'); I18N.set('hant'); out.hans = [hs, ht];
      H.find('紙飛機九十九'); const first = hp.querySelector('.cols.zh-only li[id]') || hp.querySelector('.cols.en-only li[id]'); H.go(first.id); out.go = { cleared: document.getElementById('help-q').value === '' && !first.classList.contains('nohit'), flash: first.classList.contains('flash') };
      const q = document.getElementById('help-q'); q.value = '船'; H.find('船'); q.focus(); q.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', key: 'm', bubbles: true }));
      out.keyM = document.getElementById('map').classList.contains('hidden');
      q.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, isComposing: true })); out.ime = q.value === '船' && !hp.classList.contains('hidden');   // 注音、拼音選字時的 Esc 不清空（v0.9.9）
      q.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); out.esc1 = q.value === '' && !hp.classList.contains('hidden');
      q.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); out.esc2 = hp.classList.contains('hidden');
      g.save = () => true; return out;
    });
    ok2('v0.9.8: with no foe about and outside the unbeaten bosses\' grounds you walk half again as fast (the step takes two thirds as long)', Math.abs(r.open - 1 / 1.5) < 1e-6, r.open);
    ok2('v0.9.8: …on slow ground too (stone, wood, sand) — the same ×1.5 on top', r.slow[3] && r.slow[1] < 0.7 && Math.abs(r.slow[2] - 1 / 1.5) < 1e-6, r.slow);
    ok2('v0.9.8: a wolf four tiles off takes it away; at five it does not', Math.abs(r.wolf4 - 1) < 1e-6 && Math.abs(r.wolf5 - 1 / 1.5) < 1e-6, [r.wolf4, r.wolf5]);
    ok2('v0.9.8: a 魄 near counts as a foe; a deer does not; inside an unbeaten boss\'s ground there is no quick step', Math.abs(r.ghost - 1) < 1e-6 && Math.abs(r.deer - 1 / 1.5) < 1e-6 && Math.abs(r.boss - 1) < 1e-6, [r.ghost, r.deer, r.boss]);
    ok2('v0.9.8: 蜃 rise 35% more often than v0.9.5 (v0.9.91: on the 2400 paper the extra ×1.15 for the short crossings is gone — 1.35 / 160 a try)', Math.abs(r.seaP - 1.35 / 160) < 1e-12, r.seaP);
    ok2('v0.9.8: the big map has 指路: the nests heard of or visited are listed (桑林 heard, 青丘 visited); none until you press it', r.guideHidden && r.btns.some(t => /桑林/.test(t)) && r.btns.some(t => /青丘/.test(t)) && r.btns.length === 2, r.btns);
    ok2('v0.9.8: …clicking one writes on the map whose nest it is and how far which way, zooms back to the whole map with it in view', /桑林：封豨的巢穴/.test(r.note) && r.note.includes('往' + r.dir) && /約 \d+ 格/.test(r.note) && r.focus === '封豨' && r.zoom === 0 && r.inView, r);
    ok2('v0.9.8: …pressing 指路 again folds it away', r.off, r.off);
    ok2('v0.9.9: with all eight nests listed the map panel still fits a 1280×720 window — every nest button on screen, nothing to scroll', r.fit.n === 8 && r.fit.over <= 1 && r.fit.bottom <= r.fit.H, r.fit);
    ok2('v0.9.9: crossing water on a bamboo raft is not quick walking', r.raft === false, r.raft);
    ok2('v0.9.9: while an input method is still composing, Esc in the search box does not wipe the query', r.ime, r.ime);
    ok2('v0.9.8: 生存之道 has a table of contents — the three parts and every entry\'s bold title (腳程, 灶, 共工…)', r.toc.n >= 60 && r.toc.has, r.toc);
    ok2('v0.9.8: …search keeps only the entries with every word (灶 柴架), in one column, the words highlighted', r.find.n1 >= 1 && r.find.all && /找到 \d+ 條/.test(r.find.count) && r.find.one && r.find.hl !== 0, r.find);
    ok2('v0.9.8: …nothing found says so and hides every part', r.none.n0 === 0 && r.none.h3 && /沒找到/.test(r.none.count), r.none);
    ok2('v0.9.8: …simplified or traditional, the same hits (鱼 = 魚)', r.hans[0] > 0 && r.hans[0] === r.hans[1], r.hans);
    ok2('v0.9.8: …a contents link to an entry hidden by the search clears the search and flashes it', r.go.cleared && r.go.flash, r.go);
    ok2('v0.9.8: …typing in the box does not reach the game (M does not open the map); Esc clears, Esc again closes', r.keyM && r.esc1 && r.esc2, [r.keyM, r.esc1, r.esc2]);
  }
  // v0.8.26：生成版本；v0.9.5 起新開的島是第四版（1600×1600 的紙）——沒寫 gen 或第一到第三版的舊存檔讀進來一律搬到第四版：本島照舊；外面蓋的、櫃裡的收成一包擱在出生點附近；停在外面的船進船艙；點亮過的傳送點要重新點、不再給膽氣
  { await page.goto(base + '?autostart=1&seed=31&slot=5', { waitUntil: 'load' }); await started();
    const a = await page.evaluate(() => {
      const g = XIEYI.game, sp = g.spawn, gt = G.gateNet(31).list.find(o => o.type === 'land' && !o.home), hb = [sp.x + 2, sp.y + 2];
      g.world.set(hb[0], hb[1], '磚'); g.save(5);   // 本島上砌一塊磚（v0.9.41：存進第五格當存檔點）
      const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(5))), gen0 = sv.world.gen, W = sv.world, P = sv.player;
      window.World.loosen(W); delete W.gen; sv.demo = 1;   // v0.9.91：舊版的紙存的正式存檔不能接著玩了；帶試玩記號的照樣搬家（這裡拿它測整套搬法）
        // v0.9.21：先把 dz 解開成 diff。當作第一版（2500 的紙）的舊存檔：外面蓋了灶與櫃、停了一艘孤帆、點亮過兩處傳送點，人在遠處
      W.diff['600,600'] = '灶'; W.diff['600,601'] = '櫃'; W.diff['600,602'] = '鼎'; W.diff['600,603'] = '灶'; W.shelves = Object.assign(W.shelves || {}, { '600,602': [['木', 9]], '600,603': [['木', 7], ['精煤', 1]] });   // v0.9.8：一個鼎、一個灶的柴架上有柴
      W.chests = Object.assign(W.chests || {}, { '600,601': [{ n: '木', c: 5 }] });
      W.ships = Object.assign(W.ships || {}, { '610,610': { kind: '孤帆', hp: 80, skulls: [], repairs: 1, dir: 'v', cells: [[610, 610], [610, 611]] } }); W.diff['610,610'] = W.diff['610,611'] = '舟';
      P.gates = Object.assign(P.gates || {}, { 'z:修蛇': { x: 1000, y: 0, name: '扶桑' }, 'i:2,1': { x: 640, y: 300, name: '建木' }, 'n:n90': { x: 500, y: 100, name: '建木' }, 'n:n91': { x: -400, y: 300, name: '建木' } });   // 第一、二版的地界外島樹沒給過膽氣，第三版的傳送點網（n:）給過
      W.nets = Object.assign(W.nets || {}, { '620,620': [2, 620, 620, 1, W.time - 90, '淼淼淼淼', 10, 2] });   // 外面下著一張中漁網：網裡一條、九十息前收過（每三十息一條），耐久剩十、加固過兩回
      W.bags = Object.assign(W.bags || {}, { '630,630': [{ n: '彤弓素矰', c: 1, dur: 150 }] }); W.diff['630,630'] = '囊';   // 外面地上的小囊裡一把舊名字的神兵
      const hc = (sp.x + 3) + ',' + (sp.y + 3); W.diff[hc] = '櫃'; W.chests = Object.assign(W.chests || {}, { [hc]: [{ n: '橋', c: 2 }] });   // 本島櫃裡兩座舊名字的橋
      sv.ents = (sv.ents || []).concat([{ t: '鷹', x: 1000, y: 40, hp: 60, sta: 0, tame: true }]);   // 馴過的鷹在舊紙的遠處
      P.x = 900; P.y = 900; P.hold = []; P.fight = { id: '封豨' }; P.nestHints = { '封豨': 1 }; P.zones = Object.assign(P.zones || {}, { '大風': 1 });   // 聽說過封豨、到過青丘
      localStorage.setItem(XIEYI.Game.slotKey(5), JSON.stringify(sv)); localStorage.setItem('xieyi.resume', '5'); g.save = () => true;   // 離開頁面時不要再存一次（會把改過的存檔蓋回去）
      return { gen: G.GEN, gen0, at: [gt.x, gt.y], t: G.baseTile(gt.x, gt.y, 31), n: G.skerries(31).length, hb, hc };
    });
    ok2('v0.8.26: a new island is the newest generation (v0.9.5: the fourth, on the 1600×1600 paper; v0.9.91: the fifth, 2400; saved so) — a gate tree stands out on its lands', a.gen === 5 && a.gen0 === 5 && '建桑若'.indexOf(a.t) >= 0 && a.n >= 100, [a.gen, a.gen0, a.t, a.n]);
    await page.goto(base, { waitUntil: 'load' }); await started();
    const b = await page.evaluate((a) => {
      const g = XIEYI.game, p = g.player, w = g.world, sp = g.spawn; g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(0)));
      const sack = [...w.bags.entries()].find(([k, v]) => v.some(s => s.n === '灶')), at = sack ? sack[0].split(',').map(Number) : null;
      const r = { slot: g.home, gen: G.GEN, R: G.WORLD_R, saved: sv.world.gen, seen: w.get(a.at[0], a.at[1]), home: w.get(a.hb[0], a.hb[1]), out: [w.get(600, 600), w.get(600, 601), w.get(610, 610)], ships: [...w.ships.values()].some(s => s.cells.some(([x, y]) => x === 610 && y === 610)),
        sack: sack ? sack[1].map(s => s.n + '×' + s.c).sort().join(',') : null, near: at ? Math.hypot(at[0] - sp.x, at[1] - sp.y) : null, hold: p.hold.map(s => s.n + ':' + s.ship.hp + ':' + s.ship.repairs).join(), atSpawn: p.x === sp.x && p.y === sp.y,
        gates: Object.keys(p.gates || {}).filter(k => !/^n:/.test(k)).length, credit: p.gateCredit, fight: !!p.fight, toast: document.getElementById('toasts').textContent };
      { const all = [...w.bags.values()].flat(), net = all.find(s => s.n === '中漁網'), h = G.gateNet(31).list.find(o => o.home); let near = false; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if ((dx || dy) && w.diff.has((h.x + dx) + ',' + (h.y + dy))) near = true;
        const eagle = g.ents.list.find(e => e.type === '鷹' && e.tame);
        r.rack = all.filter(s => s.store).map(s => s.n + ':' + s.store.map(x => x.n + x.c).join('+')).sort().join(',');
        r.extra = { fish: all.filter(s => s.n === '魚').reduce((a, s) => a + s.c, 0), net: net ? [net.dur, net.rf] : null, bow: all.some(s => s.n === '青冥落羽') && !all.some(s => s.n === '彤弓素矰'), chest: (w.chests.get(a.hc) || []).map(s => s.n + '×' + s.c).join(), tree: { at: [h.x, h.y], near, tile: w.get(h.x, h.y), nat: G.natTile(h.x, h.y, 31) }, eagle: eagle ? Math.max(Math.abs(eagle.x - p.x), Math.abs(eagle.y - p.y)) : null }; }
      { const texts = [], c = document.getElementById('bigmap'), ctx = c.getContext('2d'), f = ctx.fillText; ctx.fillText = function (t, ...a) { texts.push(String(t)); return f.call(this, t, ...a); }; g.renderer.drawBigMap(g, c); ctx.fillText = f;
        const z1 = g.bossZone('封豨'), z2 = g.bossZone('大風'); r.marks = { heard: texts.includes(z1.name + '？'), visited: texts.includes(z2.name), at: [z1.x, z2.y], R: G.WORLD_R };
        p.x = p.rx = z1.x; p.y = p.ry = z1.y - 50; p.inBoss = {}; g.bossTick(0.05); r.marks.ask = !document.getElementById('bossask').classList.contains('hidden') && /封豨/.test(document.getElementById('bossask').textContent); g.closeBossAsk(); p.x = p.rx = sp.x; p.y = p.ry = sp.y; }
      const gt = G.gateNet(31).list.find(o => o.type === 'land' && !o.home), c0 = p.cour; g.lightGate(gt, true); while (g.naming) g.nameOk(0); r.lit = !!p.gates['n:' + gt.id]; r.gain = p.cour - c0; r.credit2 = p.gateCredit; g.save = () => true;
      return r;
    }, a);
    ok2('v0.9.5: an old save (no gen: the first generation, 2500 paper; v0.9.91: one marked as a demo save) is moved onto the newest paper (v0.9.91: the fifth, 2400) — and saves so', b.slot === 5 && b.gen === 5 && b.R === 1200 && b.saved === 5 && b.seen === a.t, b);
    ok2('v0.9.5: …the home island is untouched (the brick you laid is still there); what stood outside is gone from the land', b.home === '磚' && b.out.every(t => t !== '灶' && t !== '櫃' && t !== '舟') && !b.ships, [b.home, b.out]);
    ok2('v0.9.5: …the stove and the chest outside, with what was in it (and the net and the bag left out, v0.9.6), come back as one sack near where you were born', b.sack === ['中漁網×1', '木×5', '櫃×1', '灶×1', '灶×1', '鼎×1', '青冥落羽×1', '魚×4'].sort().join(',') && b.near !== null && b.near <= 60, [b.sack, b.near]);
    ok2('v0.9.8: …a 灶 and a 鼎 with fuel on their racks come back carrying it, each in a slot of its own (not merged with the bare 灶, the fuel not loose)', b.rack === '灶:木7+精煤1,鼎:木9', b.rack);
    ok2('v0.9.6: …a net left out comes back the way taking it would: the fish caught since (1 + 3), its wear (10) and its two mends', b.extra.fish === 4 && b.extra.net && b.extra.net[0] === 10 && b.extra.net[1] === 2, b.extra);
    ok2('v0.9.6: …old names are renamed in the sack (彤弓素矰 → 青冥落羽) and in chests at home (橋 → 棧; the chest pass had slipped into a comment in v0.8.31)', b.extra.bow && b.extra.chest === '棧×2', b.extra);
    ok2('v0.9.6: …a tame eagle far out on the old paper comes home with you', b.extra.eagle !== null && b.extra.eagle <= 9, b.extra.eagle);
    ok2('v0.9.6: …the origin 建木 of the new map does not grow where you have built within three tiles (a first-generation home stays as it was); on untouched ground it does', b.extra.tree.near ? b.extra.tree.tile === b.extra.tree.nat : b.extra.tree.tile === '建', b.extra.tree);
    ok2('v0.9.5: …the ship parked outside goes into the hold with its hp and repairs; you stand at the spawn; the fight is off without a loss', b.hold === '孤帆:80:1' && b.atSpawn && !b.fight, [b.hold, b.atSpawn, b.fight]);
    ok2('v0.9.5: …the lit gates are dark again; the two that gave courage (v0.9.6: only the third generation\'s n: gates did — the old zone and isle trees never paid) owe it: lighting a new one gives none (and uses one of the two)', b.gates === 0 && b.credit === 2 && b.lit && b.gain === 0 && b.credit2 === 1, [b.gates, b.credit, b.lit, b.gain, b.credit2]);
    ok2('v0.9.5: …what you heard of and where you have been stay on the big map, now where the 1600 paper puts them (桑林？ west, 青丘 south), and walking into 桑林 still asks first', b.marks.heard && b.marks.visited && b.marks.at[0] < -0.64 * b.marks.R && b.marks.at[1] > 0.64 * b.marks.R && b.marks.ask, b.marks);
    ok2('v0.9.5: …a toast says the paper shrank, where the sack is, the ship, the gates and the fight', /紙縮小了/.test(b.toast) && /出生的地方附近/.test(b.toast) && /1 艘停在外面的船收進了船艙/.test(b.toast) && /點亮過的 4 處傳送點要重新走過去點亮，其中給過膽氣的 2 處/.test(b.toast) && /封豨的戰事作罷/.test(b.toast) && /回到了出生的地方/.test(b.toast), b.toast.slice(0, 300));
    await page.evaluate(() => localStorage.removeItem('xieyi.save.v5.5'));
  }
  // v0.9.91 浪（使用者定）：湧（小浪）與濤（大浪，只在離陸地十五格外的深海）；孤帆被濤推兩格、湧一格，方舟只被濤推一格；方向照季節
  { await page.goto(base + '?autostart=1&seed=7', { waitUntil: 'load' }); await started();
    const wv = await page.evaluate(() => {
      const g = XIEYI.game, p = g.player, w = g.world, D = XIEYI.DAY, o = {}; g.swellP = 0; g.billowP = 0; g.waves = []; g.ents.seaP = 0; w.gale = null; g.warnEnabled = false;
      const at = g.nearestTile(0, 320, (x, y) => w.openSea(x, y, 22), 220); o.at = at;
      const board = (kind, x, y) => { p.sailing = true; p.swimming = false; p.ship = Object.assign(World.newShip(kind), { dir: 'v', x0: x, y0: y }); p.x = p.rx = x; p.y = p.ry = y; p.moveT = 0; };
      const push = (kind, wk) => { const [x, y] = at; board(kind, x, y); g.waves = []; const one = g.addWave(wk, x, y - 3, [0, 1]); for (let i = 0; i < 30 && one && !one.hit; i++) g.waveTick(0.5); return p.ship.y0 - y; };
      if (at) { o.skiffSwell = push('孤帆', '湧'); o.hpSwell = p.ship.hp; o.skiffBillow = push('孤帆', '濤'); o.hpSkiff = p.ship.hp; o.msg = g.msgText; o.arkSwell = push('方舟', '湧'); o.arkBillow = push('方舟', '濤'); o.hpArk = p.ship.hp; }
      o.harm = g.billowHurt();
      if (at) {   // v0.9.107 使用者定：濤打船照難度 2／10／20／35
        const keepD = g.diff; o.byDiff = ['story', 'easy', 'normal', 'hard'].map(k => { g.diff = XIEYI.DIFF[k]; const [x, y] = at; board('孤帆', x, y); g.waves = []; const one = g.addWave('濤', x, y - 3, [0, 1]); for (let i = 0; i < 30 && one && !one.hit; i++) g.waveTick(0.5); return 125 - p.ship.hp; }); g.diff = keepD; }
      if (at) {   // v0.9.108 使用者定（甲，十二格）：濤只在離人十二格外起（整道浪頭與浪身），起來先聚一息半——原地不動、由淡轉濃——才往前推
        const [x, y] = at; board('孤帆', x, y); g.waves = []; const ws = []; for (let i = 0; i < 40; i++) { const v = g.spawnBillow(); if (v) ws.push(v); }
        const minD = ws.length ? Math.min(...ws.map(v => Math.min(...g.waveCells(v).map(([cx, cy]) => Math.hypot(cx - x, cy - y))))) : -1;
        const v0 = ws[0], c0 = v0 && JSON.stringify(v0.cells), k0 = v0 && g.waveRiseK(v0); g.waves = v0 ? [v0] : []; g.waveTick(1); const still = !!v0 && JSON.stringify(v0.cells) === c0, k1 = v0 && g.waveRiseK(v0); g.waveTick(0.6); g.waveTick(0.4);
        o.rise = { n: ws.length, minD, rise: v0 && v0.riseT, k0, k1, still, moved: !!v0 && JSON.stringify(v0.cells) !== c0, sound: !!(window.SFX && SFX.surge) }; g.waves = []; }
      if (at) {   // v0.9.107 使用者定：落水的人被濤打到照難度掉命（十息一下）；湧不傷人
        const [x, y] = at; p.sailing = false; p.ship = null; p.swimming = true; p.swimT = 60; p.x = p.rx = x; p.y = p.ry = y; p.hp = 100; g.waveSwimCd = 0; g.waves = [];
        const sw = g.addWave('湧', x, y - 3, [0, 1]); for (let i = 0; i < 30 && sw && sw.left > 0 && sw.cells.length; i++) g.waveTick(0.5); const afterSwell = p.hp;
        g.waves = []; const b1 = g.addWave('濤', x, y - 3, [0, 1]); for (let i = 0; i < 30 && b1 && !b1.hit; i++) g.waveTick(0.5); const after1 = p.hp;
        g.waves = []; const b2 = g.addWave('濤', x, y - 3, [0, 1]); for (let i = 0; i < 8 && b2 && !b2.hit; i++) g.waveTick(0.5); const after2 = p.hp, cd = g.waveSwimCd;
        g.waveSwimCd = 0; g.waves = []; const b3 = g.addWave('濤', x, y - 3, [0, 1]); for (let i = 0; i < 30 && b3 && !b3.hit; i++) g.waveTick(0.5); const after3 = p.hp;
        o.swim = { afterSwell, after1, after2, after3, cd, msg: g.msgText }; p.swimming = false; p.hp = 100; g.waves = []; }
      if (at) {   // v0.9.107 使用者定：湧推不動靠岸的船（船身碰到岸）——這裡把「碰到岸」接上去看規矩
        const [x, y] = at; board('孤帆', x, y); const keepLB = g.landBeside; g.landBeside = () => [[x - 1, y]]; g.waves = []; const sw = g.addWave('湧', x, y - 3, [0, 1]); for (let i = 0; i < 30 && sw && !sw.hit; i++) g.waveTick(0.5); g.landBeside = keepLB;
        o.ashore = { y0: p.ship.y0 - y, hp: p.ship.hp, hit: !!(sw && sw.hit) }; g.waves = []; }
      if (at) {   // v0.9.106：濤推不動（前面是岸）也照樣打船；命不夠就碎、落水
        const [x, y] = at; board('孤帆', x, y); p.ship.hp = o.harm; g.waves = []; const one = g.addWave('濤', x, y - 3, [0, 1]); for (let i = 0; i < 30 && one && !one.hit; i++) g.waveTick(0.5); o.wreck = { swim: p.swimming, sail: p.sailing, ship: p.ship, msg: g.msgText }; p.swimming = false;
        board('孤帆', x, y); const keep = g.galeShove; g.galeShove = () => 0; g.waves = []; const two = g.addWave('濤', x, y - 3, [0, 1]); for (let i = 0; i < 30 && two && !two.hit; i++) g.waveTick(0.5); g.galeShove = keep; o.pinned = { hp: p.ship.hp, y0: p.ship.y0 - y, msg: g.msgText }; }
      { const [x, y] = at, row0 = (v) => v.cells.filter(c => c[3] === 0); g.waves = []; const s1 = g.addWave('湧', x, y, [0, 1], { seed: 9 }); g.waves = []; const s2 = g.addWave('湧', x, y, [0, 1], { seed: 9 }); g.waves = []; const t1 = g.addWave('濤', x, y, [0, 1], { seed: 4 }); g.waves = [];
        o.shape = { swLen: row0(s1).length, swRows: new Set(s1.cells.map(c => c[3])).size, swBent: new Set(row0(s1).map(c => c[1])).size, same: JSON.stringify(s1.cells) === JSON.stringify(s2.cells), tLen: t1.cells.length, tBent: new Set(t1.cells.map(c => c[1])).size }; }   // 浪頭照現實的海浪：長、彎、湧成組
      { const [x, y] = at; board('孤帆', x, y); g.waves = []; g.addWave('濤', x + 1, y + 6, [0, -1]); g.addWave('湧', x - 2, y - 6, [0, 1]); g.renderer.draw(g, 0.016, performance.now()); o.drawn = g.waves.length; g.waves = []; }
      { const [x, y] = at; p.sailing = false; p.ship = null; p.swimming = false; const px = x - 12, rec = Object.assign(World.newShip('孤帆'), { dir: 'v' }); w.addShip(px, y, rec); g.waves = [];   // 停著的船不被浪推走（v0.9.92 使用者定）
        const one = g.addWave('濤', px, y - 3, [0, 1], { seed: 2 }); for (let i = 0; i < 30 && one && one.left > 0; i++) g.waveTick(0.5); o.parked = !!one && w.ships.has(U.key(px, y)) && w.get(px, y) === '舟'; w.removeShip(U.key(px, y)); g.waves = []; }
      { const keepB = p.bosses, z = g.bossZone('修蛇'); p.x = p.rx = z.x; p.y = p.ry = z.y + 60; p.bosses = {}; const inG = g.waveBossK(); p.bosses = { '修蛇': { day: 1 } }; const beat = g.waveBossK(); p.bosses = {}; p.x = p.rx = z.x + 200; const out = g.waveBossK(); p.bosses = keepB; o.bossK = [inG, beat, out]; }
      { const rf = G.reefs(g.seed)[0], rc = rf && rf[0], z = G.zones(g.seed).find(q => q.id === '青龍');   // v0.9.107：大陸三百格；龍淵的小礁不算
        let sea = null; if (rf) { const own = new Set(rf.map(([a, b]) => a + ',' + b)); for (let d = 1; d < 6 && !sea; d++) for (const [a, b] of rf) for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = [a + ux * d, b + uy * d]; if (!sea && !own.has(q.join()) && g.seaWater(q[0], q[1])) sea = q; } }
        o.land = { home: w.bigLand(g.spawn.x, g.spawn.y), reef: rc ? w.bigLand(rc[0], rc[1]) : true, reefSea: !!sea && w.openSea(sea[0], sea[1], 15), z: !!z }; }
      { // v0.9.107：從本島往外找第一處開闊的海，讓濤朝本島來；走進本島十五格內的那幾格化成湧
        let st = null, ux = 1, uy = 0; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { if (st) break; for (let d = 40; d < 400; d++) { const x = g.spawn.x + a * d, y = g.spawn.y + b * d; if (w.openSea(x, y, 15)) { st = [x + a * 3, y + b * 3]; ux = a; uy = b; break; } } }
        o.soften = { st }; if (st) { p.sailing = false; p.ship = null; p.x = p.rx = st[0] - ux * 10; p.y = p.ry = st[1] - uy * 10; g.waves = []; const tw = g.addWave('濤', st[0], st[1], [-ux, -uy], { len: 12, run: 30 }); let ever = false, close = 0;
          for (let i = 0; i < 60 && tw; i++) { g.waveTick(0.35); if (tw.kid && tw.kid.cells.length) ever = true; for (const [cx, cy] of tw.cells) if (!w.openSea(cx, cy, 15)) close++; }
          o.soften = { st, kid: !!(tw && tw.kid), kidKind: tw && tw.kid && tw.kid.kind, ever, close }; g.waves = []; } }
      { // v0.9.107：舊存檔的孤帆照比例補命
        p.sailing = true; p.swimming = false; p.ship = Object.assign(World.newShip('孤帆'), { dir: 'v', x0: at[0], y0: at[1] }); p.x = p.rx = at[0]; p.y = p.ry = at[1]; p.ship.hp = 60; p.hold = [{ n: '孤帆', c: 1, ship: { hp: 120, skulls: [], repairs: 0 } }];
        const mk = (at[0] + 9) + ',' + at[1]; w.addShip(at[0] + 9, at[1], Object.assign(World.newShip('孤帆'), { hp: 120, dir: 'v' })); g.save(); const sv = JSON.parse(localStorage.getItem('xieyi.live')), old = JSON.parse(JSON.stringify(sv)); old.ver = 'v0.9.106';
        g.load(old); const moored = [...w.ships.values()].find(r => r.kind === '孤帆'), r1 = [p.ship && p.ship.hp, p.hold[0] && p.hold[0].ship.hp, moored && moored.hp];
        g.load(sv); r1.push(p.ship && p.ship.hp); o.oldSkiff = r1; for (const k of [...w.ships.keys()]) w.removeShip(k); p.hold = []; }
      p.sailing = false; p.ship = null; p.x = p.rx = g.spawn.x; p.y = p.ry = g.spawn.y;
      g.billowP = 1; g.waves = []; for (let i = 0; i < 30; i++) g.waveTick(1); o.billowHome = g.waves.filter(v => v.kind === '濤').length; g.billowP = 0; g.waves = [];
      o.notOnLand = !g.addWave('湧', g.spawn.x, g.spawn.y, [1, 0]);
      const dayOf = (k) => { for (let d = 0; d < 360; d++) if (window.CAL.term(d).k === k) return d; return 0; };
      const dirs = (k) => { const t0 = w.time; w.time = (dayOf(k) + 0.5) * D; const seen = new Set(); for (let i = 0; i < 60; i++) seen.add(g.waveDir().join(',')); w.time = t0; return [...seen].sort().join(' '); };
      o.dirs = { spring: dirs(1), summer: dirs(8), autumn: dirs(13), winter: dirs(20) };
      w.wx = 'rain'; w.rainUntil = w.time + 100; w.gale = { until: w.time + 100, dir: 2, day: Math.floor(w.time / D) }; o.gale = g.waveDir().join(','); w.gale = null; w.wx = ''; w.rainUntil = 0;
      { // v0.9.99 使用者定：離岸八格內的湧一定朝陸地拍，不會往外海走（四季、狂風都一樣）；給了背著陸地的方向，近岸那一段不出
        let a2 = null; for (let d = 1; d < 200 && !a2; d++) for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = g.spawn.x + ux * d, y = g.spawn.y + uy * d; if (!a2 && g.seaWater(x, y) && g.seaWater(x + ux * 5, y + uy * 5)) a2 = [x + ux * 5, y + uy * 5]; }
        const [x, y] = a2, L = w.shoreDir(x, y, 8), cos = (d) => (d[0] * L[0] + d[1] * L[1]) / Math.hypot(d[0], d[1]), t0 = w.time, seen = [];
        for (const k of [1, 8, 13, 20]) { w.time = (dayOf(k) + 0.5) * D; for (let i = 0; i < 12; i++) seen.push(cos(g.waveDir(x, y))); }
        w.wx = 'rain'; w.rainUntil = w.time + 100; w.gale = { until: w.time + 100, dir: 6, day: Math.floor(w.time / D) }; seen.push(cos(g.waveDir(x, y))); w.gale = null; w.wx = ''; w.rainUntil = 0; w.time = t0;
        p.sailing = false; p.ship = null; p.x = p.rx = x; p.y = p.ry = y; g.waves = []; g.swellP = 1; let near = 0, bad = 0;
        for (let s = 0; s < 120; s++) { g.waveTick(0.5); for (const v of g.waves) for (const [cx, cy] of v.cells) { const S = w.shoreDir(cx, cy, 8); if (!S) continue; near++; if ((v.dx * S[0] + v.dy * S[1]) / Math.hypot(v.dx, v.dy) < 0.383) bad++; } }
        g.swellP = 0; g.waves = []; const dir = g.waveDir(x, y), away = g.addWave('湧', x, y, [-dir[0], -dir[1]]), awayNear = away ? away.cells.filter(([cx, cy]) => w.shoreDir(cx, cy, 8)).length : 0; g.waves = []; const toward = g.addWave('湧', x, y, dir); g.waves = [];
        p.x = p.rx = g.spawn.x; p.y = p.ry = g.spawn.y;
        o.shore = { at: a2, minCos: Math.min(...seen), near, bad, awayNear, toward: toward ? toward.cells.length : 0 }; }
      return o;
    });
    ok2('v0.9.91: a swell (湧) pushes a 孤帆 one tile and leaves its hull alone; v0.9.106 (user): a great wave (濤) pushes a 孤帆 three tiles and an 方舟 two (an 方舟 still shrugs off a 湧), and hurts the hull of either (v0.9.107: by difficulty; a 孤帆 has 125)', !!wv.at && wv.skiffSwell === 1 && wv.hpSwell === 125 && wv.skiffBillow === 3 && wv.hpSkiff === 125 - wv.harm && wv.arkSwell === 0 && wv.arkBillow === 2 && wv.hpArk === 420 - wv.harm && new RegExp('濤打來，孤帆被推開了 3 格，船的命 ' + (125 - wv.harm) + '/125').test(wv.msg), wv);
    ok2('v0.9.107 (user): a 濤 knocks 2 / 10 / 20 / 35 off the boat you are on, on 逍遙 / 初履 / 人間 / 宗師', wv.byDiff && wv.byDiff.join() === '2,10,20,35', wv.byDiff);
    ok2('v0.9.108 (user, 甲 at twelve tiles): a 濤 only rises more than twelve tiles from you — every cell of its crest and body — and first gathers for a second and a half: it stays put and fades in from faint, with a low roar, then rolls', wv.rise && wv.rise.n >= 30 && wv.rise.minD >= 12 && wv.rise.rise === 1.5 && Math.abs(wv.rise.k0 - 0.2) < 1e-9 && wv.rise.still && wv.rise.k1 > wv.rise.k0 && wv.rise.moved && wv.rise.sound, wv.rise);
    ok2('v0.9.107 (user): in the water a 湧 never hurts you; a 濤 takes the same 2 / 10 / 20 / 35 (here 人間: 20), at most once every ten seconds — a second 濤 right after does nothing, after the ten seconds it hurts again', wv.swim && wv.swim.afterSwell === 100 && wv.swim.after1 === 100 - wv.harm && wv.swim.after2 === wv.swim.after1 && wv.swim.cd > 0 && wv.swim.after3 === wv.swim.after1 - wv.harm && /嗆了一大口海水/.test(wv.swim.msg), wv.swim);
    ok2('v0.9.107 (user): a 湧 does not push a boat that is up against the shore (and never hurts it); the wave is spent', wv.ashore && wv.ashore.y0 === 0 && wv.ashore.hp === 125 && wv.ashore.hit, wv.ashore);
    ok2('v0.9.106: …a 濤 still hurts a boat it cannot push (pinned against something), and a boat with that much or less left is smashed and you are in the water', wv.pinned && wv.pinned.hp === 125 - wv.harm && wv.pinned.y0 === 0 && /推不動/.test(wv.pinned.msg) && wv.wreck && wv.wreck.swim && !wv.wreck.sail && !wv.wreck.ship && /碎了/.test(wv.wreck.msg), { pinned: wv.pinned, wreck: wv.wreck });
    ok2('v0.9.107 (user): land for a 濤 is a mainland of three hundred tiles or more — the home island counts, a little reef in the Dragon Abyss does not, so the sea right beside the reef is still open sea for a 濤', wv.land && wv.land.home && !wv.land.reef && wv.land.reefSea, wv.land);
    ok2('v0.9.107 (user): a 濤 rolling toward a mainland turns into a 湧 once it is within fifteen tiles of it (the 湧 part carries on toward the shore; no 濤 cell is ever left that close)', wv.soften && wv.soften.kid && wv.soften.kidKind === '湧' && wv.soften.close === 0 && wv.soften.ever, wv.soften);
    ok2('v0.9.107: a save from before v0.9.107 has its 孤帆 topped up in proportion (120 → 125 full, 60 → 62.5), aboard, in the hold and moored; one saved now is left as it is', wv.oldSkiff && wv.oldSkiff.join() === '62.5,125,125,60', wv.oldSkiff);
    ok2('v0.9.92: a parked boat is not pushed by waves (only the one you are on); inside the unbeaten 修蛇\'s battlefield 湧 and 濤 rise twice as often, after it falls or outside its ground as usual', wv.parked && wv.bossK.join() === '2,1,1', { parked: wv.parked, bossK: wv.bossK });
    ok2('v0.9.91: …crests are long and curved like real waves, not a short straight line — a 湧 comes in a set of two or three crests at least twelve long, a 濤 is one long bent crest; the same seed gives the same shape (for recording)', wv.shape && wv.shape.swLen >= 12 && wv.shape.swRows >= 2 && wv.shape.swBent >= 2 && wv.shape.same && wv.shape.tLen >= 15 && wv.shape.tBent >= 2, wv.shape);
    ok2('v0.9.91: …濤 only rises on open sea fifteen tiles from land (none while you stand on the home island), a 湧 never starts on land, and both draw on the sea without errors', wv.billowHome === 0 && wv.notOnLand && wv.drawn === 2, wv);
    ok2('v0.9.99: within eight tiles of the shore a swell (湧) always rolls toward land — in every season and in a gale it is aimed at the land, swells left running near the coast never head away from it, and a swell sent the wrong way has no crest near the shore', wv.shore && wv.shore.minCos >= 0.9 && wv.shore.near > 100 && wv.shore.bad === 0 && wv.shore.awayNear === 0 && wv.shore.toward > 0, wv.shore);
    ok2('v0.9.91: …waves run downwind of the season (spring east wind → west, summer south → north, autumn west → east, winter north → south, half the time 45° off); in a gale they follow it', wv.dirs.spring === '-1,-1 -1,0 -1,1' && wv.dirs.summer === '-1,-1 0,-1 1,-1' && wv.dirs.autumn === '1,-1 1,0 1,1' && wv.dirs.winter === '-1,1 0,1 1,1' && wv.gale === '1,0', wv);
  }
  // v0.9.91 存檔（使用者定）：完整版換成第五版（2400 的紙）——舊版的紙存的正式存檔標「舊版」、只能匯出或刪，匯入也擋；試玩存的照搬（本島不動、只擴邊界）；試玩照舊第四版、讀到完整版的存檔標「完整版」
  { const k2 = 'xieyi.save.v5.2', k4 = 'xieyi.save.v5.4';
    await page.goto(base + '?demo=1&autostart=1&seed=41&slot=4', { waitUntil: 'load' }); await page.waitForFunction(() => window.XIEYI && window.XIEYI.game && window.XIEYI.game.player, null, { timeout: 15000 });
    const d = await page.evaluate(() => { const g = XIEYI.game, sp = g.spawn; g.world.set(sp.x + 2, sp.y + 2, '磚'); g.save(4); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(4))); g.save = () => true; return { gen: G.GEN, R: G.WORLD_R, saved: sv.world.gen, demo: sv.demo, brick: [sp.x + 2, sp.y + 2] }; });
    ok2('v0.9.91: the demo still makes the fourth generation (1600 paper) and marks its saves as demo saves', d.gen === 4 && d.R === 800 && d.saved === 4 && d.demo === 1, d);
    await page.evaluate(([k2]) => { const sv = JSON.parse(localStorage.getItem('xieyi.save.v5.4')); delete sv.demo; localStorage.setItem(k2, JSON.stringify(Object.assign(sv, { seed: 4242 }))); localStorage.removeItem('xieyi.live'); }, [k2]);
    await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(150);
    const f = await page.evaluate(() => { document.getElementById('btn-saves').click(); const c = (n) => document.querySelector('.save-card[data-slot="' + n + '"]'); const c2 = c(2), c4 = c(4);
      return { card: c2 ? c2.textContent : '', bad2: !!(c2 && c2.classList.contains('bad')), card4: c4 ? c4.textContent : '', bad4: !!(c4 && c4.classList.contains('bad')) }; });   // 起始頁沒有 XIEYI（開了局才掛上），只看格子
    ok2('v0.9.91: in the full game an old-paper save (fourth generation, not from the demo) is marked 舊版 on its card (island number shown) while a demo save still reads', f.bad2 && /舊版/.test(f.card) && /島 #?4242/.test(f.card) && !f.bad4 && !/舊版/.test(f.card4), f);
    await page.evaluate(() => { localStorage.setItem('xieyi.resume', '4'); });
    await page.goto(base, { waitUntil: 'load' }); await started();
    const m = await page.evaluate(([brick, k2]) => { const g = XIEYI.game, GM = XIEYI.Game; g.save(); const sv = JSON.parse(localStorage.getItem(GM.slotKey(0))), st2 = GM.slotState(2); return { gen: G.GEN, R: G.WORLD_R, saved: sv.world.gen, brick: g.world.get(brick[0], brick[1]), toast: document.getElementById('toasts').textContent, b2: st2 && st2.bad, imp: XIEYI.Xfer.refuse(JSON.parse(localStorage.getItem(k2)), 3) }; }, [d.brick, k2]);
    ok2('v0.9.91: …a demo save moves onto the full game\'s 2400 paper: the home island is untouched (the brick is still there) and a toast says the paper unfolds', m.gen === 5 && m.R === 1200 && m.saved === 5 && m.brick === '磚' && /紙展開了/.test(m.toast), m);
    ok2('v0.9.91: …the old-paper save can only be exported or deleted: its slot reads as paper, and importing one is refused', m.b2 === 'paper' && /舊版的紙/.test(m.imp || ''), { b2: m.b2, imp: m.imp });
    await page.evaluate(() => { const g = XIEYI.game; g.save = () => true; localStorage.setItem('xieyi.save.v5.3', localStorage.getItem('xieyi.live')); localStorage.removeItem('xieyi.live'); });
    await page.goto(base + '?demo=1', { waitUntil: 'load' }); await page.waitForTimeout(150);
    const dm = await page.evaluate(() => { document.getElementById('btn-saves').click(); const card = document.querySelector('.save-card[data-slot="3"]'); return { bad: !!(card && card.classList.contains('bad')), card: card ? card.textContent : '' }; });
    ok2('v0.9.91: …and the demo marks a full-game save (fifth generation) 完整版 — it cannot play it', dm.bad && /完整版/.test(dm.card), dm);
    await page.evaluate(() => { for (const n of [2, 3, 4]) localStorage.removeItem(n > 1 ? 'xieyi.save.v5.' + n : 'xieyi.save.v5'); localStorage.removeItem('xieyi.live'); localStorage.removeItem('xieyi.resume'); });
  }
  // v0.9.3 匯出／匯入存檔：起始頁每格「匯出」、暫停面板「匯出這一局」；「匯入存檔」讀進選著的格（有存檔要按兩次）；測試格的存檔只進測試格
  { await page.goto(base + '?autostart=1&seed=314&slot=3', { waitUntil: 'load' }); await started();
    const sv6 = await page.evaluate(() => { const g = XIEYI.game; g.world.markSeen(g.player.x + 40, g.player.y, 9); g.player.cour = 4321; g.save(3); g.save(); return { seed: g.seed, seen: g.world.seenCount(), test: g.test }; });   // v0.9.41：存進第三格當存檔點（自動存只寫繼續遊戲）
    ok2('v0.9.3: (the export source is a normal slot)', sv6.test === false, sv6);
    await page.goto(base, { waitUntil: 'load' });
    ok2('v0.9.3: every occupied save card has 匯出 between 繼續 and 刪; the start page has 匯入存檔', await page.$eval('.save-card[data-slot="3"] .save-btns', e => e.textContent) === '讀這格匯出刪' && !!(await page.$('#btn-import')) && !(await page.$('.save-card.empty .save-out')));
    await tap('.save-card[data-slot="3"] .save-out'); await page.waitForTimeout(60);
    const ex0 = await page.evaluate(() => ({ open: !document.getElementById('xfer').classList.contains('hidden'), title: document.getElementById('xfer-title').textContent, text: document.getElementById('xfer-text').textContent, sel: document.querySelector('.save-card.on').dataset.slot }));
    ok2('v0.9.3: 匯出 opens the export window for that slot (island, difficulty, day, courage, size)', ex0.open && /第三格/.test(ex0.title) && /島 #314/.test(ex0.text) && /千字/.test(ex0.text) && ex0.sel === '3', ex0);
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), page.click('#xfer-btns button:first-child')]);
    const fname = dl.suggestedFilename(), file = JSON.parse(await (await import('node:fs')).promises.readFile(await dl.path(), 'utf8'));
    ok2('v0.9.3: outside claude.ai, 存成檔案 downloads 墨畫蒼生-第三格-島314-第N日.json (v0.9.37 renamed) holding the whole slot', /^墨畫蒼生-第三格-島314-第\d+日\.json$/.test(fname) && file.kind === 'xieyi-save' && file.slot === 3 && file.save.seed === 314 && file.save.player.cour === 4321 && typeof file.save.world.ex === 'string', fname);
    await page.click('#xfer-btns button:nth-child(2)'); await page.waitForTimeout(60);
    const area = await page.evaluate(() => { const a = document.getElementById('xfer-area'); return { shown: !a.classList.contains('hidden'), ro: a.readOnly, ok: (() => { try { return JSON.parse(a.value).save.seed; } catch (e) { return null; } })(), noconv: a.hasAttribute('data-noconv') }; });
    ok2('v0.9.3: 複製文字 shows the same save as text (read-only, never turned into 简体)', area.shown && area.ro && area.ok === 314 && area.noconv, area);
    await page.keyboard.press('Enter'); await page.keyboard.press('Escape'); await page.waitForTimeout(60);
    ok2('v0.9.3: Esc closes the window, and Enter while it was open did not start the game', await page.evaluate(() => document.getElementById('xfer').classList.contains('hidden') && !window.XIEYI));
    // claude.ai 的 Artifact：經 downloads 能力存；那一頁不能存檔案（null）就給文字
    await page.evaluate(() => { window.__dl = null; window.claude = { use: async (n) => n === 'downloads' ? { save: async (o) => { window.__dl = { filename: o.filename, size: o.data.size }; return { status: 'saved' }; } } : null }; });
    await tap('.save-card[data-slot="3"] .save-out'); await page.click('#xfer-btns button:first-child'); await page.waitForTimeout(150);
    const cl = await page.evaluate(() => ({ dl: window.__dl, note: document.getElementById('xfer-note').textContent }));
    await page.evaluate(() => { window.claude = { use: async () => null }; }); await page.click('#xfer-btns button:first-child'); await page.waitForTimeout(150);
    const cn = await page.evaluate(() => ({ area: !document.getElementById('xfer-area').classList.contains('hidden'), note: document.getElementById('xfer-note').textContent }));
    await page.evaluate(() => { window.claude = { use: async () => ({ save: async () => { throw { code: 'declined' }; } }) }; }); await page.click('#xfer-btns button:first-child'); await page.waitForTimeout(150);
    const cd = await page.evaluate(() => document.getElementById('xfer-note').textContent);
    await page.evaluate(() => { delete window.claude; }); await page.keyboard.press('Escape');
    ok2('v0.9.3: inside claude.ai it saves through the downloads capability; where that is not offered it shows the text instead; a declined save just says so', cl.dl && /第三格/.test(cl.dl.filename) && cl.dl.size > 1000 && /存好了/.test(cl.note) && cn.area && /不能直接存成檔案/.test(cn.note) && /沒有存/.test(cd), { cl, cn, cd });
    // 匯入：讀進空的第五格（選檔案）、再讀一次要按兩次；不是存檔的、測試格的存檔讀不進正式格
    await page.evaluate(() => localStorage.removeItem('xieyi.save.v5.5')); await page.goto(base, { waitUntil: 'load' });
    await tap('.save-card[data-slot="5"] .save-no'); await tap('#btn-import'); await page.waitForTimeout(60);
    const im0 = await page.evaluate(() => ({ title: document.getElementById('xfer-title').textContent, text: document.getElementById('xfer-text').textContent }));
    await page.setInputFiles('#xfer-file', { name: fname, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) }); await page.waitForTimeout(120);
    await page.click('#xfer-btns button:nth-child(2)'); await page.waitForTimeout(80);
    const im1 = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('xieyi.save.v5.5') || 'null'); return { open: !document.getElementById('xfer').classList.contains('hidden'), seed: s && s.seed, cour: s && s.player.cour, card: document.querySelector('.save-card[data-slot="5"]').textContent, hint: document.getElementById('new-hint').textContent }; });
    ok2('v0.9.3: 匯入存檔 → 選檔案 → 讀進第五格 writes the file into the empty fifth slot and its card shows it', /讀進第五格/.test(im0.title) && /空的/.test(im0.text) && !im1.open && im1.seed === 314 && im1.cour === 4321 && /島 #314/.test(im1.card) && /讀進第五格了/.test(im1.hint), { im0, im1 });
    await tap('#btn-import'); await page.fill('#xfer-area', '不是存檔'); await page.click('#xfer-btns button:nth-child(2)'); await page.waitForTimeout(50);
    const bad = await page.$eval('#xfer-note', e => e.textContent);
    const tfile = JSON.parse(JSON.stringify(file)); tfile.save.test = true; tfile.save.seed = 2718;
    await page.fill('#xfer-area', JSON.stringify(tfile)); await page.click('#xfer-btns button:nth-child(2)'); await page.waitForTimeout(50);
    const tst = await page.evaluate(() => ({ note: document.getElementById('xfer-note').textContent, seed: JSON.parse(localStorage.getItem('xieyi.save.v5.5')).seed }));
    const raw = JSON.parse(await page.evaluate(() => localStorage.getItem('xieyi.save.v5.5'))); raw.seed = 2719;
    await page.fill('#xfer-area', JSON.stringify(raw)); await page.click('#xfer-btns button:nth-child(2)'); await page.waitForTimeout(50);
    const arm = await page.evaluate(() => ({ btn: document.querySelector('#xfer-btns button:nth-child(2)').textContent, seed: JSON.parse(localStorage.getItem('xieyi.save.v5.5')).seed }));
    await page.click('#xfer-btns button:nth-child(2)'); await page.waitForTimeout(80);
    const over = await page.evaluate(() => ({ open: !document.getElementById('xfer').classList.contains('hidden'), seed: JSON.parse(localStorage.getItem('xieyi.save.v5.5')).seed }));
    ok2('v0.9.3: text that is not a save is turned away; a test-slot save will not go into a normal slot; a slot that has a save needs a second press (the raw slot text is accepted too)', /不是/.test(bad) && /測試格/.test(tst.note) && tst.seed === 314 && /真的蓋掉第五格/.test(arm.btn) && arm.seed === 314 && !over.open && over.seed === 2719, { bad, tst, arm, over });
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('xieyi.save.v5.5')); s.seed = 314; localStorage.setItem('xieyi.save.v5.5', JSON.stringify(s)); localStorage.removeItem('xieyi.live'); }); await page.goto(base, { waitUntil: 'load' });
    await tap('.save-card[data-slot="5"] .save-go'); await started();
    const back = await page.evaluate(() => { const g = XIEYI.game; return { slot: g.home, seed: g.seed, cour: g.player.cour, seen: g.world.seenCount(), test: g.test }; });
    ok2('v0.9.3: the imported slot plays on: same island, courage and explored map', back.slot === 5 && back.seed === 314 && back.cour === 4321 && back.seen === sv6.seen && back.test === false, { back, sv6 });
    await page.evaluate(() => XIEYI.game.togglePause()); await page.click('#pause-export'); await page.waitForTimeout(60);
    const pe = await page.evaluate(() => ({ open: !document.getElementById('xfer').classList.contains('hidden'), title: document.getElementById('xfer-title').textContent, z: +getComputedStyle(document.getElementById('xfer')).zIndex > +getComputedStyle(document.getElementById('pause')).zIndex }));
    await page.keyboard.press('Escape'); await page.waitForTimeout(60);
    const pe2 = await page.evaluate(() => ({ xfer: document.getElementById('xfer').classList.contains('hidden'), paused: XIEYI.game.paused, pause: !document.getElementById('pause').classList.contains('hidden') }));
    ok2('v0.9.3: 匯出這一局 in the pause panel opens the export window on top for this game (v0.9.41: the 繼續遊戲); Esc closes only that window', pe.open && /繼續遊戲/.test(pe.title) && pe.z && pe2.xfer && pe2.paused && pe2.pause, { pe, pe2 });
    await page.evaluate(() => { localStorage.removeItem('xieyi.save.v5.5'); localStorage.removeItem('xieyi.save.v5.3'); });
  }
  // v0.9.20 改版前的存檔先抄一份備份：之前就有存檔的抄到最後一個空格、起始頁說一聲；沒空格就只提醒；只做一回
  {
    const key = (n) => n > 1 ? 'xieyi.save.v5.' + n : 'xieyi.save.v5';
    const seedSlots = async (list) => page.evaluate(([list, keys]) => { for (const k of keys) localStorage.removeItem(k); localStorage.removeItem('xieyi.backup');
      for (const [n, seed, extra] of list) localStorage.setItem(n > 1 ? 'xieyi.save.v5.' + n : 'xieyi.save.v5', JSON.stringify(Object.assign({ v: 5, seed, diff: 'normal', savedAt: Date.now() - n * 1000, world: { time: 1000, gen: 5 }, player: { cour: 0 } }, extra || {}))); }, [list, [1, 2, 3, 4, 5, 6, 7, 8].map(key)]);
    const look = () => page.evaluate((keys) => ({ seeds: keys.map(k => { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ? v.seed + (v.backup ? '@' + v.backup.from : '') : '-'; }).join(','), flag: localStorage.getItem('xieyi.backup'), note: document.getElementById('backup-note').classList.contains('hidden') ? '' : document.getElementById('backup-note').textContent,
      marks: [...document.querySelectorAll('.save-card .bakmark')].map(e => e.closest('.save-card').dataset.slot + ':' + e.textContent).join(',') }), [1, 2, 3, 4, 5, 6, 7, 8].map(key));
    await page.goto(base, { waitUntil: 'load' });   // 先離開正在玩的那一局（離開時會自動存檔），再擺測試的存檔
    await seedSlots([[1, 11], [2, 22], [3, 33, { ver: 'v0.9.20' }], [6, 66, { test: true }]]);
    await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(150); const b1 = await look();
    await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(150); const b2 = await look();
    ok2('v0.9.20: saves from before this version are backed up once — slot 1 to the last empty slot (8), slot 2 to the next (7); saves already written by this version and test saves are not; the start page says so and marks the copies 備份; the originals stay', b1.seeds === '11,22,33,-,-,66,22@2,11@1' && /第一格 → 第八格/.test(b1.note) && /第二格 → 第七格/.test(b1.note) && /7:備份 · 原第二格/.test(b1.marks) && /8:備份 · 原第一格/.test(b1.marks) && !!b1.flag, b1);
    ok2('v0.9.20: it happens only once — reloading copies nothing more and says nothing', b2.seeds === b1.seeds && !b2.note, b2);
    await seedSlots([1, 2, 3, 4, 5, 6, 7, 8].map(n => [n, n * 10]));
    await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(150); const b3 = await look();
    ok2('v0.9.20: with no empty slot nothing is copied, only a reminder (delete a slot or export)', b3.seeds === '10,20,30,40,50,60,70,80' && /八格都滿了，舊存檔沒有空格可以抄備份/.test(b3.note) && /匯出/.test(b3.note), b3);
    const played = await page.evaluate(() => { localStorage.clear(); localStorage.setItem('xieyi.backup', 'v0.9.20'); return true; });
    await page.goto(base + '?autostart=1&seed=5', { waitUntil: 'load' }); await page.waitForFunction(() => window.XIEYI && window.XIEYI.game && !window.XIEYI.game.paused, null, { timeout: 15000 });
    const ver = await page.evaluate(() => { XIEYI.game.save(); return JSON.parse(localStorage.getItem('xieyi.live')).ver; });
    ok2('v0.9.20: a save now records the version it was written by (ver), so the next update knows which saves are older', played && /^v\d+\.\d+\.\d+$/.test(ver), ver);
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('xieyi.backup', 'v0.9.20'); });
  }
  { // v0.9.68：沒有空格（測試格不算）又沒在「存檔」裡點格時，落筆照上回玩的那格，旁邊寫明會覆蓋、按兩次
    const fx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), fp = await fx.newPage(); fp.on('pageerror', (e) => errors.push('full slots page: ' + e.message));
    await fp.goto(base, { waitUntil: 'load' }); await fp.click('#btn-new'); await fp.waitForFunction(() => window.XIEYI && window.XIEYI.game, null, { timeout: 15000 });
    await fp.evaluate(() => { const g = XIEYI.game, T = (window.XIEYI_SERVER && window.XIEYI_SERVER.test) || []; for (let n = 1; n <= 8; n++) if (T.indexOf(n) < 0) g.save(n); g.save(); localStorage.setItem('xieyi.slot', '2'); });
    await fp.goto(base, { waitUntil: 'load' }); await fp.waitForTimeout(120);
    const h = await fp.$eval('#new-hint', e => e.textContent); await fp.click('#btn-new'); await fp.waitForTimeout(60);
    const b = await fp.evaluate(() => ({ btn: document.getElementById('btn-new').textContent, start: !document.getElementById('start').classList.contains('hidden') }));
    ok2('v0.9.68: with no empty slot left and none picked, 落筆 goes to the last played slot (2) and says so — overwriting needs a second press', /沒有空格了：落筆會覆蓋第二格/.test(h) && /覆蓋第二格/.test(b.btn) && b.start, { h, b });
    await fx.close(); }
  // v0.9.35：讀不出來的存檔不當空格；存檔裡夾帶的標籤不會在起始頁執行
  {
    const key = (n) => n > 1 ? 'xieyi.save.v5.' + n : 'xieyi.save.v5';
    await page.goto(base, { waitUntil: 'load' });
    await page.evaluate(([k3, k4, k5]) => { localStorage.removeItem('xieyi.live'); localStorage.setItem('xieyi.backup', 'v0.9.20'); localStorage.setItem(k3, '{"v":6,"seed":5,"world":{"time":1'); localStorage.setItem(k4, JSON.stringify({ v: 6, ver: 'v9.0.0', seed: 4, diff: 'normal', world: { time: 1000 }, player: {} }));
      localStorage.setItem(k5, JSON.stringify({ v: 6, ver: 'v0.9.30', seed: 55, diff: 'constructor', world: { time: 1000, gen: 5 }, player: { cour: 0 }, brief: { level: '<img src=x onerror="window.__xss=1">', deaths: '<b>' } })); localStorage.setItem('xieyi.slot', '3'); }, [key(3), key(4), key(5)]);
    await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(150);
    const c = await page.evaluate(() => { const card = (n) => document.querySelector('.save-card[data-slot="' + n + '"]'); return { c3: card(3).className + '|' + card(3).textContent, c4: card(4).textContent, c5: card(5).textContent, xss: !!window.__xss, img: !!card(5).querySelector('img'), hint: document.getElementById('new-hint').textContent }; });
    await page.keyboard.press('Enter'); await page.waitForTimeout(150);
    const e1 = await page.evaluate((k3) => ({ raw: (localStorage.getItem(k3) || '').slice(0, 10), start: !document.getElementById('start').classList.contains('hidden'), game: !!(window.XIEYI && window.XIEYI.game) }), key(3));
    await tap('.save-card[data-slot="3"] .save-no'); const hint3 = await page.$eval('#new-hint', e => e.textContent);   // v0.9.68：落筆本來就寫第一個空格（第一格），要蓋掉讀不出來的第三格得在「存檔」裡點它
    await tap('#btn-new'); await page.waitForTimeout(80);
    const e2 = await page.evaluate((k3) => ({ raw: (localStorage.getItem(k3) || '').slice(0, 10), btn: document.getElementById('btn-new').textContent, start: !document.getElementById('start').classList.contains('hidden') }), key(3));
    ok2('v0.9.35: a save that cannot be read shows as a broken (or newer-version) save, not an empty slot — Enter leaves it alone and 落筆 asks first; it can be exported as raw text; v0.9.68: 落筆 leaves it alone unless it is picked (goes to the first empty slot), and once picked asks first', /bad/.test(c.c3) && /讀不出來/.test(c.c3) && /匯出原文/.test(c.c3) && /新版/.test(c.c4) && /落筆寫在第一格/.test(c.hint) && /要按兩次/.test(hint3) && e1.raw === '{"v":6,"se' && e1.start && !e1.game && e2.raw === '{"v":6,"se' && /覆蓋第三格/.test(e2.btn) && e2.start, { c3: c.c3.slice(0, 60), c4: c.c4.slice(0, 40), hint: c.hint, hint3, e1, e2 });
    ok2('v0.9.35: markup inside a save (an imported one, say) is shown as text on the save card, never run', !c.xss && !c.img && /島 #55/.test(c.c5) && /膽氣第 \? 重/.test(c.c5) && /人間/.test(c.c5), { c5: c.c5.slice(0, 80), xss: c.xss });
    await page.evaluate((keys) => { for (const k of keys) localStorage.removeItem(k); localStorage.removeItem('xieyi.slot'); }, [key(3), key(4), key(5)]);
  }
  // v0.9.37：改名《墨畫蒼生》——起始頁、紅印（墨畫在右、蒼生在左）、分頁標題、生存之道；頁面上不再有山海有形
  {
    await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(100);
    const n = await page.evaluate(() => { const seal = document.getElementById('seal'), sp = [...seal.children].map(e => getComputedStyle(e).gridColumnStart + '/' + getComputedStyle(e).gridRowStart);
      return { h1: document.querySelector('#start h1').textContent, title: document.title, seal: seal.textContent, sp: sp.join(' '), help: document.querySelector('#help h2').textContent, old: document.body.textContent.indexOf('山海有形') }; });
    ok2('v0.9.37: the game is called 墨畫蒼生 — start page, seal (墨畫 right column, 蒼生 left), tab title (v0.9.121: just the name, with · 測試服 or · 試玩 on those builds) and 生存之道; 山海有形 is gone from the page', /^墨[畫画][蒼苍]生$/.test(n.h1) && /^墨[畫画][蒼苍]生( · .+)?$/.test(n.title) && !/字裡行間|一紙之島/.test(n.title) && /^墨[畫画][蒼苍]生$/.test(n.seal) && n.sp === '2/1 2/2 1/1 1/2' && /^墨[畫画][蒼苍]生 · /.test(n.help) && n.old === -1, n);
  }
  // v0.9.38：試玩服（網址 ?demo=1，Steam 免費試玩那一份）——起始頁標試玩，超出試玩的存檔只能匯出；遊戲裡造不了船，第十三夜過完的天亮停在「待續」
  {
    const key = (n) => n > 1 ? 'xieyi.save.v5.' + n : 'xieyi.save.v5';
    await page.goto(base, { waitUntil: 'load' });
    await page.evaluate(([k2, k3, k4]) => {
      localStorage.removeItem('xieyi.live'); localStorage.setItem('xieyi.backup', 'v0.9.20');
      const mk = (seed, brief, pl) => JSON.stringify({ v: 6, ver: 'v0.9.37', seed, diff: 'normal', savedAt: Date.now(), brief, world: { time: 1000, dayLen: 360 }, player: Object.assign({ cour: 0, x: 0, y: 0 }, pl || {}) });
      localStorage.setItem(k2, mk(22, { day: 20, night: 19, isNight: false, level: 3, deaths: 0 }));
      localStorage.setItem(k3, mk(33, { day: 5, night: 4, isNight: false, level: 1, deaths: 0 }));
      localStorage.setItem(k4, mk(44, { day: 3, night: 2, isNight: false, level: 1, deaths: 0 }, { x: 500, y: 0 }));
      localStorage.setItem('xieyi.slot', '2');
    }, [key(2), key(3), key(4)]);
    await page.goto(base + '?demo=1', { waitUntil: 'load' }); await page.waitForTimeout(150);
    const c = await page.evaluate(() => { const card = (n) => document.querySelector('.save-card[data-slot="' + n + '"]'), go = (n) => card(n).querySelector('.save-go'), note = document.getElementById('demo-note');
      return { note: note.classList.contains('hidden') ? '' : note.textContent, c2: card(2).textContent, g2: go(2).disabled, out2: !!card(2).querySelector('.save-out'), c3: card(3).textContent, g3: go(3).disabled, c4: card(4).textContent, g4: go(4).disabled }; });
    await page.keyboard.press('Enter'); await page.waitForTimeout(150);
    const e = await page.evaluate(() => ({ start: !document.getElementById('start').classList.contains('hidden'), game: !!(window.XIEYI && window.XIEYI.game), hint: document.getElementById('new-hint').textContent }));
    ok2('v0.9.38: the demo start page says it is only the home island up to the first ghost night (v0.9.73: by difficulty, 逍遙十八、初履十五、人間十二、宗師九); a save past it (day 20) or off the island is marked 超出試玩 — 繼續 off, 匯出 kept, Enter leaves it alone — while a day-5 save carries on', /只有本島/.test(c.note) && /魄來的頭一夜/.test(c.note) && /逍遙十八、初履十五、人間十二、宗師九/.test(c.note) && /超出試玩/.test(c.c2) && c.g2 && c.out2 && !/超出試玩/.test(c.c3) && !c.g3 && /超出試玩/.test(c.c4) && c.g4 && e.start && !e.game && /試玩不能接著玩/.test(e.hint), { c, e });
    await page.evaluate((keys) => { for (const k of keys) localStorage.removeItem(k); localStorage.removeItem('xieyi.slot'); }, [key(2), key(3), key(4)]);
    await page.goto(base + '?demo=1&autostart=1&seed=5', { waitUntil: 'load' }); await page.waitForFunction(() => window.XIEYI && window.XIEYI.game && !window.XIEYI.game.paused, null, { timeout: 15000 });
    const r = await page.evaluate(() => {
      const g = XIEYI.game, w = g.world, D = XIEYI.DAY, msg = () => g.msgText || '', toastT = () => document.getElementById('toasts').textContent; g.warnEnabled = false; w.fogP = 0; g.ents.seaP = 0;
      const o = { demo: !!g.demo(), nights: g.demoNights() };
      g.craft('ship'); o.craft = msg(); o.boats = g.count('孤帆');
      g.launchShip({ n: '孤帆' }); o.launch = msg();
      g.startDeploy('孤帆', { n: '孤帆' }); o.deploy = msg();
      const N = o.nights; w.time = N * D + 0.1 * D; g.update(0.016); o.lastNight = /試玩的最後一夜/.test(toastT()); o.stillOn = !g.demoDone && g.nightNo() === N;
      w.time = N * D + 0.5 * D; g.update(0.016); o.N = N; o.ghost = g.diff.ghost; o.cnN = window.CAL.cn(N);
      o.done = !!g.demoDone && g.paused && !document.getElementById('demoend').classList.contains('hidden'); o.text = document.getElementById('demoend-text').textContent; o.recap = document.getElementById('demoend-recap').textContent;
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true })); o.noPause = document.getElementById('pause').classList.contains('hidden') && g.demoDone;
      const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))); o.saved = sv && sv.brief && sv.brief.day; o.beyond = XIEYI.Game.demoBeyond(sv);
      return o;
    });
    ok2('v0.9.38: in the demo you cannot build, launch or deploy a ship (it says the sea is in the full game); the first ghost night (v0.9.73: by difficulty) warns it is the last; at the dawn after it the game stops on 待續 (v0.9.46: which says the island\'s wood makes a 孤帆 and the full game goes to sea) — saved, Esc does not unpause, and the save now counts as past the demo', r.demo && r.nights === r.ghost && r.ghost >= 9 && r.ghost <= 18 && /試玩/.test(r.craft) && r.boats === 0 && /試玩/.test(r.launch) && /試玩/.test(r.deploy) && r.lastNight && r.stillOn && r.done && r.text.indexOf('第' + r.cnN + '夜過去了') >= 0 && /本島的木頭夠造一艘孤帆；完整版裡，膽氣夠了就出海。/.test(r.text) && r.recap.indexOf('第 ' + (r.N + 1) + ' 日') >= 0 && r.noPause && r.saved === r.N + 1 && r.beyond.indexOf('第' + r.cnN + '夜') >= 0, r);
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('xieyi.backup', 'v0.9.20'); });
  }
  // 起始頁上的「生存之道」在起始頁上面（v0.5.6 前被起始頁蓋住）；起始頁沒有手柄設定
  await page.goto(base, { waitUntil: 'load' });
  const ptop = () => page.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return e && e.closest('.overlay') && e.closest('.overlay').id; });
  { await page.click('#btn-pad'); await page.waitForTimeout(80);   // v0.9.74：起始頁有「手柄」，點了開手柄頁；灌一支假的手柄，十字鍵移焦點、A 按下
    const padTop = await ptop(); await page.evaluate(() => document.getElementById('padset-close').click());
    const r = await page.evaluate(async () => {
      const sleep = (ms) => new Promise(res => setTimeout(res, ms)), pads = [null];
      Object.defineProperty(navigator, 'getGamepads', { value: () => pads, configurable: true });
      pads[0] = { id: 'Wireless Gamepad (Vendor: 0e6f Product: 0193)', index: 0, mapping: '', connected: true, timestamp: 0, buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1.2857] };
      // v0.9.76：按 160 毫秒（原本 70）——機器慢時一幀五十毫秒上下，七十毫秒的頭一下有時整個沒讀到
      const bt = async (k) => { pads[0].buttons[k].pressed = true; await sleep(160); pads[0].buttons[k].pressed = false; await sleep(140); };
      const hat = async (v) => { pads[0].axes[9] = v; await sleep(160); pads[0].axes[9] = 1.2857; await sleep(140); };
      await bt(1); const o = { first: PAD.focus && (PAD.focus.closest('#live') ? 'live' : PAD.focus.id), keys: document.querySelector('#start .footrow .keys').textContent };
      await hat(-0.4286); o.right = PAD.focus && (PAD.focus.id || PAD.focus.textContent.trim().slice(0, 6));
      const sv = document.getElementById('btn-saves'); PAD.focus.classList.remove('padfocus'); PAD._S.focus = sv; sv.classList.add('padfocus');
      await bt(1); o.saves = !document.getElementById('savepanel').classList.contains('hidden'); o.inSaves = PAD.focus && !!PAD.focus.closest('#savepanel');
      await bt(0); o.closed = document.getElementById('savepanel').classList.contains('hidden');
      pads[0] = null; await sleep(120); o.back = document.querySelector('#start .footrow .keys').textContent;
      return o;
    });
    ok2('v0.9.74: the start page has a 手柄 button that opens the 手柄 page on top; with a pad the first press focuses 繼續遊戲 (or 落筆 when there is none), the hat moves the focus, A opens 存檔 with the focus inside it, B closes it; the start page key line follows the pad', padTop === 'padset' && (r.first === 'btn-new' || r.first === 'live') && /手柄/.test(r.keys) && !!r.right && r.right !== r.first && r.saves && r.inSaves && r.closed && /WASD/.test(r.back), { padTop, r }); }
  await page.click('#btn-help'); await page.waitForTimeout(80);
  ok2('生存之道 on the start page shows on top of it', await ptop() === 'help', await ptop());
  await page.click('#help-close'); await page.waitForTimeout(50);
  // 起始頁的文字選項：點简体整頁轉簡體，重開仍是簡體；點繁體轉回來
  await page.goto(base, { waitUntil: 'load' }); await page.click('[data-lang="hans"]'); await page.waitForTimeout(80);
  const hz = await page.evaluate(() => ({ sub: document.querySelector('#start .introtxt .lore').textContent, diff: document.querySelector('.diffbox').textContent, stored: localStorage.getItem('xieyi.lang') }));
  ok2('the start page has 繁體／简体; 简体 turns the page simplified', /^鸟栖于山/.test(hz.sub) && hz.diff.indexOf('难度') >= 0 && hz.stored === 'hans', hz);
  await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(80);
  const hz2 = await page.evaluate(() => ({ sub: document.querySelector('#start .introtxt .lore').textContent, lang: document.documentElement.lang, cards: document.getElementById('saves').textContent }));
  ok2('reloading keeps 简体, the save cards included', /^鸟栖于山/.test(hz2.sub) && hz2.lang === 'zh-CN' && /岛 #|空/.test(hz2.cards) && !/島 #/.test(hz2.cards), hz2);
  const tocH = await page.evaluate(() => [...document.querySelectorAll('#help-toc a')].map(a => a.textContent));
  await page.click('[data-lang="hant"]'); await page.waitForTimeout(80);
  const tocT = await page.evaluate(() => [...document.querySelectorAll('#help-toc a')].map(a => a.textContent));
  ok2('v0.9.9: the 生存之道 contents follow the language — loaded in 简体 it reads 这是什么 (not 什幺); back to 繁體 every link is traditional again', tocH[0] === '这是什么' && tocT[0] === '這是什麼' && tocT.length === tocH.length && tocT.every(t => !/[这么经数龙鸟鱼说读条传门觉压剑盐]/.test(t)), [tocH.slice(0, 3), tocT.filter(t => /[这么经数龙鸟鱼说读条传门觉压剑盐]/.test(t))]);
  ok2('繁體 turns it back', /^鳥棲於山/.test(await page.$eval('#start .introtxt .lore', e => e.textContent)) && await page.evaluate(() => localStorage.getItem('xieyi.lang')) === 'hant');
  { // ============ v0.9.81 英文介面第一步（使用者定「照推薦」，DAILY〈六十六〉）：起始頁、存檔、成就、匯出、吐槽、暫停面板 ============
    // 看得見的字裡不該有漢字：地上的字、印、選語言的「繁體」「简体」標了 data-han，不算；收起來的（.hidden）、零大小的、textarea 也不算
    const hanIn = (sel) => page.evaluate((s) => {
      const root = document.querySelector(s), out = []; if (!root) return ['(沒有 ' + s + ')'];
      const seen = (el) => { if (!el || el.closest('[data-han], script, style, svg, textarea, .hidden')) return false; const r = el.getBoundingClientRect(); return (r.width > 0 || r.height > 0) && getComputedStyle(el).visibility !== 'hidden'; };
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) if (/[㐀-鿿]/.test(n.nodeValue) && seen(n.parentElement)) out.push(n.nodeValue.trim().slice(0, 50));
      for (const e of root.querySelectorAll('[title], [placeholder]')) if (seen(e) && /[㐀-鿿]/.test((e.getAttribute('title') || '') + (e.getAttribute('placeholder') || ''))) out.push('@' + (e.id || e.className) + ': ' + (e.getAttribute('title') || e.getAttribute('placeholder')).slice(0, 40));
      return out;
    }, sel);
    // 先開一局存進第一格（前面的測試把八格都清空了），存檔卡、繼續遊戲卡才有字可看
    await page.goto(base + '?autostart=1&seed=7', { waitUntil: 'load' }); await page.waitForFunction(() => window.XIEYI && window.XIEYI.game, null, { timeout: 15000 });
    await page.evaluate(() => { const g = XIEYI.game; g.save(1); g.save(); });
    await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(80);
    await page.click('[data-enlang="en"]'); await page.waitForTimeout(150);
    const e1 = await page.evaluate(() => ({ lang: document.documentElement.lang, cls: document.documentElement.classList.contains('lang-en'), stored: localStorage.getItem('xieyi.lang'), sub: document.querySelector('#start .introtxt .lore').textContent, tabs: [...document.querySelectorAll('#start .diffrow button.tab b')].map(b => b.textContent).join(','), desc: document.getElementById('diff-desc').textContent, live: document.getElementById('live').textContent.slice(0, 60), count: document.getElementById('saves-count').textContent, on: document.querySelector('[data-enlang="en"]').classList.contains('on'), hantOn: document.querySelector('[data-lang="hant"]').classList.contains('on') }));
    const h1 = await hanIn('#start');
    ok2('v0.9.81: the start page has English next to 繁體／简体; picking it turns the whole start page English (title lines, difficulty tabs and notes, Continue, Saves) and remembers it (xieyi.lang = en)', e1.lang === 'en' && e1.cls && e1.stored === 'en' && /^A bird/.test(e1.sub) && e1.tabs === 'Carefree,First Steps,Mortal Realm,Grandmaster' && /Wraiths from night 12/.test(e1.desc) && /Continue/.test(e1.live) && /of 8|all 8/.test(e1.count) && e1.on && !e1.hantOn, e1);
    ok2('v0.9.81: in English no Chinese is left on the start page except the glyphs themselves (the 人 and 島 of the story, the 繁體／简体 choices)', h1.length === 0, h1);
    await drawer(page, true); const h2 = await hanIn('#savepanel'), cardsEn = await page.$eval('#saves', e => e.textContent); await drawer(page, false);
    ok2('v0.9.81: the eight save slots read in English (Island #…, Day …, courage tier …, Load / Export / Delete, Empty)', h2.length === 0 && /Island #/.test(cardsEn) && /Day \d/.test(cardsEn) && /courage tier/.test(cardsEn) && /Load/.test(cardsEn) && /Empty/.test(cardsEn), { h2, cardsEn: cardsEn.slice(0, 160) });
    await page.click('#btn-ach'); await page.waitForTimeout(150); const h3 = await hanIn('#achpanel'), achEn = await page.$eval('#ach-body', e => e.textContent.slice(0, 400)); await page.keyboard.press('Escape');
    ok2('v0.9.81: the achievements read in English (the Steamworks names and descriptions already in ach.js); only the seals stay characters', h3.length === 0 && /earned/.test(achEn) && /Into the Paper/.test(achEn) && /Daybreak/.test(achEn), { h3, achEn });
    await drawer(page, true); await page.click('.save-card .save-out'); await page.waitForTimeout(60); const h4 = await hanIn('#xfer'), xf = await page.$eval('#xfer-title', e => e.textContent); await page.keyboard.press('Escape'); await drawer(page, false);
    await page.click('#btn-say'); await page.waitForTimeout(120); const h5 = await hanIn('#xfer'), tpl = await page.$eval('#xfer-area', e => e.value); await page.keyboard.press('Escape');
    ok2('v0.9.81: Export and Feedback open in English too (titles, buttons, notes; the feedback questions are English)', h4.length === 0 && /^Export save · slot \d/.test(xf) && h5.length === 0 && /^1\. What took up/.test(tpl) && !/[㐀-鿿]/.test(tpl), { h4, xf, h5, tpl: tpl.slice(0, 60) });
    const fitEn = await page.evaluate(() => { const out = {}, p = document.querySelector('#start .panel'); for (const b of document.querySelectorAll('#start .diffrow button.tab')) { b.click(); out[b.dataset.diff] = p.scrollHeight - p.clientHeight; } document.querySelector('#start .diffrow button.tab[data-diff="normal"]').click(); return out; });
    ok2('v0.9.81: the English start page still fits 1280×720 without scrolling, whichever difficulty is picked', Object.values(fitEn).every(v => v <= 1), fitEn);
    {   // v0.9.89 使用者定「改版面」：英文的印章寫全 Achievements（長方印、字不出框），書的題簽寫 Survival Notes（兩行、整條在書面上）；中文照舊是方印「成就」
      const sl = await page.evaluate(() => { const seal = document.getElementById('btn-ach'), sp = seal.querySelector('span'), slip = document.querySelector('#btn-help .slip'), book = document.getElementById('btn-help'), sr = slip.getBoundingClientRect(), br = book.getBoundingClientRect(), r = seal.getBoundingClientRect();
        return { seal: sp.textContent, w: Math.round(r.width), h: Math.round(r.height), fits: sp.scrollWidth <= seal.clientWidth && sp.getBoundingClientRect().right <= r.right, slip: slip.innerText.replace(/\s+/g, ' ').trim(), slipIn: sr.bottom <= br.bottom && sr.right <= br.right && sr.top >= br.top }; });
      ok2('v0.9.89: the English start page’s red seal reads “Achievements” in full on a wider oblong seal, and the book’s title slip reads “Survival Notes” on two lines, inside the cover', sl.seal === 'Achievements' && sl.fits && sl.w > sl.h * 2 && sl.slip === 'Survival Notes' && sl.slipIn, sl);
    }
    await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(80);
    const e2 = await page.evaluate(() => ({ lang: document.documentElement.lang, sub: document.querySelector('#start .introtxt .lore').textContent, begin: document.getElementById('btn-new').textContent }));
    ok2('v0.9.81: reloading keeps English', e2.lang === 'en' && /^A bird/.test(e2.sub) && e2.begin === 'Begin', e2);
    // 開一局、暫停：暫停面板也是英文；遊戲開著時換語言，面板跟著重寫
    await drawer(page, false); await page.click('#btn-new'); await page.waitForTimeout(200); if (!(await page.evaluate(() => !!(window.XIEYI && window.XIEYI.game)))) await page.click('#btn-new');
    await page.waitForFunction(() => window.XIEYI && window.XIEYI.game, null, { timeout: 15000 }); await page.waitForTimeout(200);
    await page.evaluate(() => { const g = XIEYI.game; g.toastQueue = []; for (let i = 0; i < 8 && g.naming; i++) g.nameOk(0); if (!g.userPaused) g.togglePause(); }); await page.waitForTimeout(100);
    const h6 = await hanIn('#pause'), pe = await page.evaluate(() => ({ diff: [...document.querySelectorAll('#pause-diff button')].map(b => b.textContent).join(','), en: document.getElementById('pause-en').textContent, langHidden: document.getElementById('pause-lang').classList.contains('hidden'), slot: document.querySelector('#saveas .saveas-slot span').textContent }));
    ok2('v0.9.81: the pause panel is English (Resume, Main Menu, difficulty names, Save to with its eight slots); its language button reads 中文', h6.length === 0 && pe.diff === 'Carefree,First Steps,Mortal Realm,Grandmaster' && pe.en === '中文' && pe.langHidden && /This game|Island|Empty/.test(pe.slot), { h6, pe });
    await page.click('#pause-en'); await page.waitForTimeout(120);
    const pz = await page.evaluate(() => ({ lang: document.documentElement.lang, diff: [...document.querySelectorAll('#pause-diff button')].map(b => b.textContent).join(','), en: document.getElementById('pause-en').textContent, h: document.querySelector('#pause h1').textContent, stored: localStorage.getItem('xieyi.lang'), resume: document.getElementById('pause-resume').textContent }));
    await page.click('#pause-en'); await page.waitForTimeout(120);
    const pe2 = await page.evaluate(() => [...document.querySelectorAll('#pause-diff button')].map(b => b.textContent).join(','));
    ok2('v0.9.81: switching language while paused rewrites the panel at once — 中文 gives 繁體 (人間, 繼續, 暫停) and English brings the English back', pz.lang === 'zh-TW' && pz.diff === '逍遙,初履,人間,宗師' && pz.en === 'English' && pz.h === '暫停' && pz.resume === '繼續' && pz.stored === 'hant' && pe2 === 'Carefree,First Steps,Mortal Realm,Grandmaster', { pz, pe2 });
    await page.click('#pause-en'); await page.waitForTimeout(80);   // 回繁體收尾
    // 简体 → English → 繁體：英文時簡體轉換關掉，回來照常
    await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(80); await page.click('[data-lang="hans"]'); await page.waitForTimeout(80); await page.click('[data-enlang="en"]'); await page.waitForTimeout(120);
    const hs = await page.evaluate(() => ({ lang: document.documentElement.lang, hans: I18N.hans, sub: document.querySelector('#start .introtxt .lore').textContent, lab: document.querySelector('#start .diffbox .lab').textContent }));
    await page.click('[data-lang="hant"]'); await page.waitForTimeout(80);
    const ht = await page.evaluate(() => ({ lang: document.documentElement.lang, sub: document.querySelector('#start .introtxt .lore').textContent, lab: document.querySelector('#start .diffbox .lab').textContent, stored: localStorage.getItem('xieyi.lang'), desc: document.getElementById('diff-desc').textContent.slice(0, 12) }));
    ok2('v0.9.81: 简体 → English → 繁體 works both ways (English turns the simplified conversion off; 繁體 restores every Chinese line, the note under the tabs included)', hs.lang === 'en' && !hs.hans && /^A bird/.test(hs.sub) && hs.lab === 'Difficulty' && ht.lang === 'zh-TW' && /^鳥棲於山/.test(ht.sub) && ht.lab === '難度' && ht.stored === 'hant' && /^人間第十二夜/.test(ht.desc), { hs, ht });
    // 預設語言（使用者定）：沒選過的人，Steam 的遊戲語言或系統語言不是中文就預設英文；v0.9.86 英文試玩做完，AUTO 打開
    const gs = await page.evaluate(() => { const keep = window.XIEYI_STEAM, r = {}; for (const l of ['english', 'tchinese', 'schinese', 'german']) { window.XIEYI_STEAM = { lang: () => l }; r[l] = EN.guess(); } window.XIEYI_STEAM = keep; return { r, auto: EN.AUTO }; });
    ok2('v0.9.81: the default-language guess follows the Steam game language (English, German → English; 繁中, 简中 → Chinese); it is on from v0.9.86 (the English demo is done)', gs.r.english === 'en' && gs.r.german === 'en' && gs.r.tchinese === '' && gs.r.schinese === '' && gs.auto === true, gs);
    {   // v0.9.86：沒選過語言的人——英文系統開起來是英文、中文系統（繁或簡）是繁體；選過的照選的
      const res = {};
      for (const [loc, pre] of [['en-US', null], ['de-DE', null], ['zh-TW', null], ['zh-CN', null], ['en-US', 'hant']]) {
        const c = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: loc }), q = await c.newPage(); q.on('pageerror', (e) => errors.push('locale page ' + loc + ': ' + e.message));
        if (pre) await q.addInitScript((v) => { try { localStorage.setItem('xieyi.lang', v); } catch (e) { /* ignore */ } }, pre);
        await q.goto(url.split('?')[0], { waitUntil: 'load' }); await q.waitForTimeout(300);
        res[loc + (pre ? '+' + pre : '')] = await q.evaluate(() => ({ lang: document.documentElement.lang, sub: document.querySelector('#start .introtxt .lore').textContent, title: document.title }));
        await c.close();
      }
      ok2('v0.9.86: with no language chosen yet, an English (or German) system opens in English, a Chinese one (繁 or 简) in 繁體; a choice made before still wins', res['en-US'].lang === 'en' && /^A bird/.test(res['en-US'].sub) && /^InkWild/.test(res['en-US'].title) && res['de-DE'].lang === 'en' && res['zh-TW'].lang === 'zh-TW' && res['zh-CN'].lang === 'zh-TW' && /^鳥棲於山/.test(res['zh-TW'].sub) && res['en-US+hant'].lang === 'zh-TW', res);
    }
    const dpe = await browser.newPage({ viewport: { width: 1280, height: 720 } }); dpe.on('pageerror', (e) => errors.push('demo English page: ' + e.message));
    await dpe.addInitScript(() => { try { localStorage.setItem('xieyi.lang', 'en'); } catch (e) { /* ignore */ } });
    await dpe.goto(base + '?demo=1', { waitUntil: 'load' }); await dpe.waitForTimeout(150);
    const dfe = await dpe.evaluate(() => { const p = document.querySelector('#start .panel'), n = document.getElementById('demo-note'); return { over: p.scrollHeight - p.clientHeight, note: n.textContent }; });
    ok2('v0.9.81: the English 試玩 start page explains the demo in English and still fits 1280×720', dfe.over <= 1 && /^Demo: the home island only/.test(dfe.note), dfe);
    await dpe.close();
    // ============ v0.9.93 日文第一步：起始頁、存檔、成就、匯出與吐槽、暫停面板（其餘沒翻的退回英文） ============
    {
      const jp = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' }); jp.on('pageerror', (e) => errors.push('Japanese page: ' + e.message));
      const latin = (sel) => jp.evaluate((s) => {   // 看得見的字裡還有沒有英文（專名、按鍵名、版號不算）
        const out = [], root = document.querySelector(s), strip = (t) => t.replace(/[\w.]+@[\w.]+|claude\.ai|InkWild|SteJoy|Steam|English|Xbox|PlayStation|import|json|Ctrl|Esc|Enter|Space|WASD|v0\.\d+(\.\d+)?|KB|Mac/g, '');
        const seen = (el) => { if (!el || el.closest('[data-han], script, style, svg, .hidden, [data-noconv]')) return false; const r = el.getBoundingClientRect(); return r.width > 0 || r.height > 0; };
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) if (/[A-Za-z]{3,}/.test(strip(n.textContent)) && seen(n.parentElement)) out.push(n.textContent.trim().slice(0, 50));
        for (const e of root.querySelectorAll('[title], [placeholder]')) { const t = (e.getAttribute('title') || '') + (e.getAttribute('placeholder') || ''); if (seen(e) && /[A-Za-z]{3,}/.test(strip(t))) out.push('@' + (e.id || e.className) + ': ' + t.slice(0, 40)); }
        return out;
      }, sel);
      await jp.goto(base + '?autostart=1&seed=7', { waitUntil: 'load' }); await jp.waitForFunction(() => window.XIEYI && window.XIEYI.game, null, { timeout: 15000 });   // 先存一局，存檔卡才有字可看（新開的分頁自己一份儲存）
      await jp.evaluate(() => { const g = XIEYI.game; g.save(1); g.save(); });
      await jp.goto(base, { waitUntil: 'load' }); await jp.waitForTimeout(80);
      await jp.click('[data-jalang="ja"]'); await jp.waitForTimeout(150);
      const j1 = await jp.evaluate(() => ({ lang: document.documentElement.lang, en: document.documentElement.classList.contains('lang-en'), ja: document.documentElement.classList.contains('lang-ja'), stored: localStorage.getItem('xieyi.lang'), sub: document.querySelector('#start .introtxt .lore').textContent, tabs: [...document.querySelectorAll('#start .diffrow button.tab b')].map(b => b.textContent).join(','), begin: document.getElementById('btn-new').textContent, title: document.title, desc: document.getElementById('diff-desc').textContent, on: document.querySelector('[data-jalang="ja"]').classList.contains('on'), enOn: document.querySelector('[data-enlang="en"]').classList.contains('on') }));
      const l1 = await latin('#start');
      ok2('v0.9.93: the start page has 日本語 next to English; picking it turns the start page Japanese (title lines in 新字体, difficulty tabs, Begin, the note under the tabs) and remembers it (xieyi.lang = ja)', j1.lang === 'ja' && j1.en && j1.ja && j1.stored === 'ja' && /^鳥が山に棲む/.test(j1.sub) && j1.tabs === '逍遥,初履,人間,宗師' && j1.begin === '書きはじめる' && j1.title === '墨畫蒼生' && /^人間/.test(j1.desc) && /十二夜目/.test(j1.desc) && j1.on && !j1.enOn, j1);
      ok2('v0.9.93: no English is left on the Japanese start page (names of the game, keys and the English choice aside)', l1.length === 0, l1);
      await drawer(jp, true); const l2 = await latin('#savepanel'), cards = await jp.$eval('#saves', e => e.textContent); await drawer(jp, false);
      ok2('v0.9.93: the eight save slots read in Japanese (島 #…, n日目, 胆力 n 段, ロード／書き出す／削除, 空き)', l2.length === 0 && /島 #/.test(cards) && /\d+日目/.test(cards) && /胆力 \d+ 段/.test(cards) && /ロード/.test(cards) && /書き出す/.test(cards) && /削除/.test(cards), { l2, cards: cards.slice(0, 160) });
      await jp.click('#btn-ach'); await jp.waitForTimeout(150); const l3 = await latin('#achpanel'), ach = await jp.$eval('#ach-body', e => e.textContent.slice(0, 400)); await jp.keyboard.press('Escape');
      ok2('v0.9.93: the achievements read in Japanese (names in 新字体, Japanese descriptions; the seals stay characters)', l3.length === 0 && /獲得/.test(ach) && /紙の中へ/.test(ach) && /破暁/.test(ach) && /最初の夜を生き延び/.test(ach), { l3, ach });
      await drawer(jp, true); await jp.click('.save-card .save-out'); await jp.waitForTimeout(60); const l4 = await latin('#xfer'), xf = await jp.$eval('#xfer-title', e => e.textContent); await jp.keyboard.press('Escape'); await drawer(jp, false);
      await jp.click('#btn-say'); await jp.waitForTimeout(120); const l5 = await latin('#xfer'), tpl = await jp.$eval('#xfer-area', e => e.value); await jp.keyboard.press('Escape');
      ok2('v0.9.93: Export and Feedback open in Japanese too (titles, buttons, notes; the feedback questions are Japanese)', l4.length === 0 && /^セーブを書き出す · スロット\d/.test(xf) && l5.length === 0 && /^一、いちばん時間/.test(tpl), { l4, xf, l5, tpl: tpl.slice(0, 40) });
      const fitJa = await jp.evaluate(() => { const out = {}, p = document.querySelector('#start .panel'); for (const b of document.querySelectorAll('#start .diffrow button.tab')) { b.click(); out[b.dataset.diff] = p.scrollHeight - p.clientHeight; } document.querySelector('#start .diffrow button.tab[data-diff="normal"]').click(); return out; });
      ok2('v0.9.93: the Japanese start page fits 1280×720 without scrolling, whichever difficulty is picked', Object.values(fitJa).every(v => v <= 1), fitJa);
      const tj = await jp.evaluate(() => ({ a: tr('中', 'en', 'ja'), b: tr('中', 'en'), iron: tn('鐵'), cat: tn('狸'), zone: tn('桑林'), diff: tn('逍遙'), ring: tn('桑林外的海上') }));
      ok2('v0.9.93: in Japanese tr() takes the third (Japanese) text and falls back to English, never to Chinese; names stay kanji in 新字体 (鐵 → 鉄), with a few Japanese words where the kanji would mislead (狸 → 山猫)', tj.a === 'ja' && tj.b === 'en' && tj.iron === '鉄' && tj.cat === '山猫' && tj.zone === '桑林' && tj.diff === '逍遥' && tj.ring === '桑林の外の海上', tj);
      await jp.goto(base, { waitUntil: 'load' }); await jp.waitForTimeout(80);
      const j2 = await jp.evaluate(() => ({ lang: document.documentElement.lang, begin: document.getElementById('btn-new').textContent }));
      ok2('v0.9.93: reloading keeps Japanese', j2.lang === 'ja' && j2.begin === '書きはじめる', j2);
      await jp.click('#btn-new'); await jp.waitForTimeout(200); if (!(await jp.evaluate(() => !!(window.XIEYI && window.XIEYI.game)))) await jp.click('#btn-new');
      await jp.waitForFunction(() => window.XIEYI && window.XIEYI.game, null, { timeout: 15000 }); await jp.waitForTimeout(200);
      await jp.evaluate(() => { const g = XIEYI.game; g.toastQueue = []; for (let i = 0; i < 8 && g.naming; i++) g.nameOk(0); if (!g.userPaused) g.togglePause(); }); await jp.waitForTimeout(100);
      const l6 = await latin('#pause'), pj = await jp.evaluate(() => ({ diff: [...document.querySelectorAll('#pause-diff button')].map(b => b.textContent).join(','), en: document.getElementById('pause-en').textContent, ja: document.getElementById('pause-ja').textContent, h: document.querySelector('#pause h1').textContent, resume: document.getElementById('pause-resume').textContent, slot: document.querySelector('#saveas').textContent.slice(0, 80) }));
      ok2('v0.9.93: the pause panel is Japanese (一時停止, 再開, difficulty names, ここに保存 with its eight slots); its language buttons read English and 中文', l6.length === 0 && pj.diff === '逍遥,初履,人間,宗師' && pj.h === '一時停止' && pj.resume === '再開' && pj.en === 'English' && pj.ja === '中文' && /この一局|空き/.test(pj.slot), { l6, pj });
      await jp.click('#pause-ja'); await jp.waitForTimeout(120);
      const pz = await jp.evaluate(() => ({ lang: document.documentElement.lang, h: document.querySelector('#pause h1').textContent, ja: document.getElementById('pause-ja').textContent, stored: localStorage.getItem('xieyi.lang') }));
      await jp.click('#pause-ja'); await jp.waitForTimeout(120);
      const pj2 = await jp.evaluate(() => document.querySelector('#pause h1').textContent);
      ok2('v0.9.93: while paused, 中文 brings back 繁體 at once and 日本語 brings the Japanese back', pz.lang === 'zh-TW' && pz.h === '暫停' && pz.ja === '日本語' && pz.stored === 'hant' && pj2 === '一時停止', { pz, pj2 });
      await jp.close();
      // v0.9.98 日文做完（JA_AUTO 打開）：日文系統、Steam 日文開出來就是日文
      const c = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'ja-JP' }), q = await c.newPage(); q.on('pageerror', (e) => errors.push('ja-JP page: ' + e.message));
      await q.goto(url.split('?')[0], { waitUntil: 'load' }); await q.waitForTimeout(300);
      const jd = await q.evaluate(() => { const keep = window.XIEYI_STEAM; window.XIEYI_STEAM = { lang: () => 'japanese' }; const st = EN.guess(); window.XIEYI_STEAM = keep; return { lang: document.documentElement.lang, st, auto: EN.JA_AUTO }; });
      await c.close();
      ok2('v0.9.98: now that the Japanese is finished (JA_AUTO on) a Japanese system or Steam language opens in Japanese', jd.lang === 'ja' && jd.st === 'ja' && jd.auto === true, jd);
    }
    // ============ v0.9.94 日文第二步之一：狀態列、曆法、數值、膽氣、提示列、按鍵一覽、物品名 ============
    {
      const jh = await browser.newPage({ viewport: { width: 1280, height: 720 } }); jh.on('pageerror', (e) => errors.push('Japanese HUD page: ' + e.message));
      await jh.addInitScript(() => { try { localStorage.setItem('xieyi.lang', 'ja'); } catch (e) { /* ignore */ } });
      await jh.goto(base + '?autostart=1&seed=7', { waitUntil: 'load' }); await jh.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.player, null, { timeout: 15000 }); await jh.waitForTimeout(200);
      const hj = await jh.evaluate(() => { const g = XIEYI.game; g.toastQueue = []; g.msgUntil = 0; g.lastMsg = null; g.updateHUD();
        const latin = (id) => { const e = document.getElementById(id); if (!e) return ''; const out = [], w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n;   // 看得見的字裡的英文（kbd、地上的字、WASD 不算）
          while ((n = w.nextNode())) { const el = n.parentElement; if (!el || el.closest('kbd, [data-han]') || !el.getClientRects().length) continue; out.push(...(n.textContent.replace(/WASD/g, '').match(/[A-Za-z]{2,}/g) || [])); } return out.join(','); };
        return { status: document.getElementById('status').innerText, cour: document.getElementById('courlabel').textContent, hp: document.getElementById('hplabel').innerText.split('\n')[0], msg: document.getElementById('msg').innerText, keys: document.getElementById('keys').innerText.slice(0, 20), lat: ['status', 'courlabel', 'msg', 'keys', 'vitals'].map(latin).filter(Boolean),
          cal: CAL.label(60), term: CAL.termName(2), names: [tn('石子'), tn('彈弓'), tn('茶'), tnT('茶'), tnT('鐵'), tn('箔'), tn('鎢鋼劍')].join(','), worn: [...document.querySelectorAll('.slot.bag')].map(e => e.title).filter(t => /身に着けている/.test(t)).length };
      });
      ok2('v0.9.94: the Japanese HUD reads Japanese — status line (n日目, 旧暦 date, 節気, 辰の刻, 満ち潮, biome in kanji), 胆力, the vitals in kanji, the facing line (正面：), the key list', /^1日目 正月一日 · 立春 1日目/.test(hj.status) && /の刻/.test(hj.status) && /潮/.test(hj.status) && /^胆力/.test(hj.cour) && hj.hp === '命' && /^正面：/.test(hj.msg) && /^WASD 移動/.test(hj.keys) && hj.lat.length === 0 && hj.worn > 0, hj);
      ok2('v0.9.94: the calendar and names in Japanese — Japanese term names (驚蟄 → 啓蟄), dates as 三月一日, item words where the kanji would mislead (石子 → 小石, 彈弓 → パチンコ, 箔 → 蚕箔), the ground glyph first for tiles (茶 → 茶の木, 鐵 → 鉄の鉱脈)', /^三月一日 · 清明 2日目$/.test(hj.cal) && hj.term === '啓蟄' && hj.names === '小石,パチンコ,茶葉,茶の木,鉄の鉱脈,蚕箔,タングステン鋼の剣', hj);
      await jh.evaluate(() => EN.set('')); await jh.waitForTimeout(80);
      const zh = await jh.evaluate(() => { const g = XIEYI.game; g.updateHUD(); return document.getElementById('status').innerText.slice(0, 12); });
      ok2('v0.9.94: switching back to 繁體 mid-game redraws the status line in Chinese (第 1 日)', /^第 1 日/.test(zh), zh);
      await jh.close();
    }
    // ============ v0.9.98 日文第三步之一：生存之道的日文那一份 ============
    {
      const jh = await browser.newPage({ viewport: { width: 1280, height: 720 } }); jh.on('pageerror', (e) => errors.push('Japanese help page: ' + e.message));
      await jh.addInitScript(() => { try { localStorage.setItem('xieyi.lang', 'ja'); } catch (e) { /* ignore */ } });
      await jh.goto(base + '?autostart=1&seed=7', { waitUntil: 'load' }); await jh.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.player, null, { timeout: 15000 }); await jh.waitForTimeout(200);
      await jh.keyboard.press('KeyH'); await jh.waitForTimeout(200);
      const hj = await jh.evaluate(() => {
        const box = document.getElementById('help'), vis = (sel) => { const e = box.querySelector(sel); return !!e && e.getBoundingClientRect().height > 0; };
        const ja = box.querySelector('.cols.ja-only'), toc = document.getElementById('help-toc');
        const CN = /[這們還沒裡麼嗎呢說對經會與從]/, txt = ja ? [...ja.querySelectorAll('p, li')].map(e => { const c = e.cloneNode(true); c.querySelectorAll('[data-han]').forEach(x => x.remove()); return c.textContent; }).join('\n') : '';
        const m = txt.match(new RegExp('.{0,12}' + CN.source + '.{0,12}'));
        const items = ja ? [...ja.querySelectorAll('p, li')].filter(e => e.id && e.id.indexOf('help-ji') === 0).length : 0;
        return { open: !box.classList.contains('hidden'), ja: vis('.cols.ja-only'), en: vis('.cols.en-only'), zh: vis('.cols.zh-only'), items, toc: toc.textContent.slice(0, 40), leak: m ? m[0] : '' };
      });
      await jh.fill('#help-q', '釣り'); await jh.waitForTimeout(80);
      const hq = await jh.evaluate(() => document.getElementById('help-count').textContent);
      ok2('v0.9.98: in Japanese the manual (H) shows its own Japanese copy — 112 entries (v0.9.103 adds 竜虎榜, v0.9.116 環境音), a Japanese table of contents, search finds 釣り — with no Chinese-only wording outside quoted originals', hj.open && hj.ja && !hj.en && !hj.zh && hj.items === 112 && /^目次これは何か/.test(hj.toc) && /件見つかった/.test(hq) && !hj.leak, { hj, hq });
      await jh.close();
    }
    // ============ v0.9.97 日文第二步之四：剩下的 tr() 全補上、glyphs.js 的資料表、手柄、大魔王與信物、字民的字 ============
    {
      const jp = await browser.newPage({ viewport: { width: 1280, height: 720 } }); jp.on('pageerror', (e) => errors.push('Japanese panels page: ' + e.message));
      await jp.addInitScript(() => { try { localStorage.setItem('xieyi.lang', 'ja'); } catch (e) { /* ignore */ } });
      await jp.goto(base + '?autostart=1&seed=7', { waitUntil: 'load' }); await jp.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.player, null, { timeout: 15000 }); await jp.waitForTimeout(200);
      const pj = await jp.evaluate(() => {
        const g = XIEYI.game, p = g.player, CN = /[這們還沒裡麼嗎呢說對經會與從]/, strip = (h) => String(h).replace(/<span data-han[^>]*>[^<]*<\/span>/g, '').replace(/<b data-han[^>]*>[^<]*<\/b>/g, '').replace(/data-han[^>]*>[^<]*</g, '');
        const bad = (h) => { const m = strip(h).match(new RegExp('.{0,12}' + CN.source + '.{0,12}')); return m ? m[0] : ''; };
        const miss = { meals: Object.keys(G.MEALS).filter(k => !G.MEALS[k].jaText), fish: G.FISH.filter(f => f.src && !(f.jaSrc && f.jaText)).map(f => f.n), fests: Object.keys(G.FESTS).filter(k => !(G.FESTS[k].jaWhen && G.FESTS[k].jaText)), qin: G.QIN_TUNES.filter(t => !(t.jaSrc && t.jaText)).map(t => t.id),
          plaq: G.PLAQUES.filter(q => !q.jaSrc).map(q => q.nm), xie: G.XIE_LINES.filter(l => !(l.ja && l.jaBy)).length, stele: G.STELES.filter(x => !x.jaHint).length, places: G.PLACES.filter(x => !x.jaText).map(x => x.id), pot: Object.keys(G.POT).filter(k => !G.POT[k].jaVerb), kiln: Object.keys(G.KILN).filter(k => !G.KILN[k].jaNote), cats: (G.CRAFT_CATS_JA || []).length === G.CRAFT_CATS.length ? '' : 'cats' };
        const missN = Object.keys(miss).filter(k => miss[k].length || miss[k] > 0);
        p.codex = {}; for (const c of ['蜃', '鑿齒', '蠱雕', '畢方', '青龍', '白虎', '朱雀', '玄武', '封豨', '修蛇', '大風', '共工']) p.codex[c] = 1;
        p.creatures = ['齒', '雕', '畢', '青龍', '白虎', '朱雀', '玄武', '豨', '修蛇', '大風', '共工', '龜', '狸', '鹿'];
        const pages = { travel: g.travelHtml(), season: g.seasonHtml(true), grain: g.grainHtml(), cook: g.cookHtml(), wuhou: g.wuhouHtml(), codex: g.codexHtml(), zi: g.ziHtml() };
        g.journalTab = 'see'; g.renderJournal(); pages.journal = document.getElementById('journal-body').innerHTML;
        g.askBoss('封豨'); pages.boss = document.getElementById('bossask-title').textContent + document.getElementById('bossask-text').innerHTML; g.bossNo();
        const leaks = {}; for (const k in pages) { const b = bad(pages[k]); if (b) leaks[k] = b; }
        const st = [...g.world.steles.values()][0];
        return { missN, miss, leaks, stele: st ? tf(st, 'hint').slice(0, 10) : '', boss: pages.boss.slice(0, 60), pad: (document.getElementById('padmenu-grid') || {}).textContent || '' };
      });
      ok2('v0.9.97: every data table that the Japanese panels read has its Japanese field (meals, fish, festivals, qin tunes, plaques, poems, steles, landmarks, pot and kiln, craft tabs)', !pj.missN.length && /^綿六つ/.test(pj.stele), pj.miss);
      ok2('v0.9.97: in Japanese the journal, almanac pages, bestiary, Zi dictionary and the great-demon gate show no Chinese-only wording; the gamepad command wheel is Japanese', !Object.keys(pj.leaks).length && /^封豨の地界/.test(pj.boss) && /製作/.test(pj.pad) && /空を見る/.test(pj.pad), { leaks: pj.leaks, boss: pj.boss, pad: pj.pad.slice(0, 60) });
      await jp.close();
    }
    // ============ v0.9.96 日文第二步之三：資料表（物品與地上的字的說明、配方、魔物誌、經卷、節氣事件、教學、地界、屋子） ============
    {
      const jd = await browser.newPage({ viewport: { width: 1280, height: 720 } }); jd.on('pageerror', (e) => errors.push('Japanese data page: ' + e.message));
      await jd.addInitScript(() => { try { localStorage.setItem('xieyi.lang', 'ja'); } catch (e) { /* ignore */ } });
      await jd.goto(base + '?autostart=1&seed=7', { waitUntil: 'load' }); await jd.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.player, null, { timeout: 15000 }); await jd.waitForTimeout(200);
      const dj = await jd.evaluate(() => { const g = XIEYI.game, J = G.JA_TEXT || {};
        return { missDB: Object.keys(G.DB).filter(k => G.DB[k].flavor && !G.DB[k].jaFlavor).join(''), missIT: Object.keys(G.ITEMS).filter(k => G.ITEMS[k].flavor && !G.ITEMS[k].jaFlavor).join(','), missNote: G.RECIPES.filter(r => r.note && !r.jaNote).map(r => r.id).join(','),
          tip: g.tipOf('石子'), note: tf(G.RECIPES.find(r => r.id === 'brick'), 'note'), codex: Object.keys(J.codex || {}).length, jing: Object.keys(J.jing || {}).join(','), ev: Object.keys(J.ev || {}).length, tut: (J.tut || []).length, zone: Object.keys(J.zone || {}).length };
      });
      ok2('v0.9.96: every ground glyph, item and recipe with a Chinese description has a Japanese one (src/ja-data.js), and Japanese reads them (tipOf, tf)', !dj.missDB && !dj.missIT && !dj.missNote && /^小石\n砥石/.test(dj.tip) && /^獣は通れない/.test(dj.note), dj);
      await jd.evaluate(() => XIEYI.game.openTutor('farm')); await jd.waitForTimeout(80);
      const tj = await jd.evaluate(() => { const r = { t: document.getElementById('tutor-title').textContent, b: document.getElementById('tutor-body').textContent.slice(0, 20) }; XIEYI.game.closeTutor(); return r; });
      const cj = await jd.evaluate(() => { const g = XIEYI.game, p = g.player; p.codex = { '蜃': 1 }; return g.codexHtml(); });
      ok2('v0.9.96: the tables in game.js read Japanese too — the farming tutorial, the bestiary (Shen: 海の大蜃…), scroll strategies for all four scrolls, the solar-term events and the territories', dj.codex === 12 && dj.jing === '封豨,修蛇,大風,共工' && dj.ev === 6 && dj.tut === 5 && dj.zone === 8 && tj.t === '種を蒔く' && /^五穀はそのまま種/.test(tj.b) && /海の大蜃/.test(cj), { dj, tj, cj: cj.slice(0, 200) });
      await jd.close();
    }
    // ============ v0.9.82 英文第二步之一：HUD（狀態列、數值、膽氣、囊與具欄、身上、按鍵一覽、提示列、船艙） ============
    const hud = await browser.newPage({ viewport: { width: 1280, height: 720 } }); hud.on('pageerror', (e) => errors.push('English HUD page: ' + e.message));
    await hud.addInitScript(() => { try { localStorage.setItem('xieyi.lang', 'en'); } catch (e) { /* ignore */ } });
    await hud.goto(base + '?autostart=1&seed=7', { waitUntil: 'load' }); await hud.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.player, null, { timeout: 15000 });
    await hud.waitForTimeout(300);
    const hudHan = () => hud.evaluate(() => {   // 看得見的 HUD 裡還有沒有漢字（地上的字、囊格的字、印標了 data-han；提示的小框 #toasts 第二步之二才翻，先不查）
      const g = XIEYI.game; g.msgUntil = 0; g.lastMsg = null; g.updateHUD(); const out = [];
      const seen = (el) => { if (!el || el.closest('[data-han], script, style, svg, .hidden, .zh-only')) return false; const r = el.getBoundingClientRect(); return r.width > 0 || r.height > 0; };
      for (const sel of ['#vitals', '#wornwrap', '#topright', '#totemswitch', '#bottom', '#hold']) {
        const root = document.querySelector(sel); if (!root) continue;
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) if (/[㐀-鿿]/.test(n.nodeValue) && seen(n.parentElement)) out.push(sel + ': ' + n.nodeValue.trim().slice(0, 40));
        for (const e of [root, ...root.querySelectorAll('[title]')]) if (e.title && /[㐀-鿿]/.test(e.title) && seen(e)) out.push(sel + '@' + (e.id || e.className) + ': ' + e.title.slice(0, 40));
      }
      return out;
    });
    const hh = await hudHan(), st = await hud.$eval('#status', e => e.textContent);
    ok2('v0.9.82: in English the HUD has no Chinese left (status line with calendar, clock, weather, tide and place; vitals; courage; Raiment switch; tools and bag; worn gear; key list; prompt line) — only the glyphs on slots and the seal stay characters', hh.length === 0 && /^Day 1 1st month, 1st · Start of Spring/.test(st) && /\d\d:\d0/.test(st) && /Mortal Realm|First Steps|Grandmaster|Carefree/.test(st), { hh, st });
    const facing = await hud.evaluate(() => { const g = XIEYI.game, p = g.player, w = g.world, out = {};
      for (const ch of ['木', '灶', '缸']) { w.set(p.x + 1, p.y, ch); p.fx = 1; p.fy = 0; g.msgUntil = 0; g.lastMsg = null; g.updateHUD(); out[ch] = document.getElementById('msg').textContent; }
      w.set(p.x + 1, p.y, '草'); return out; });
    ok2('v0.9.82: the prompt line names what you face in English with the glyph beside it, and what it gives as an item (a tree gives wood, quicker with an axe); a stove says how to open it', /^Facing: tree \(木\) · E take wood \(quicker with an axe\)/.test(facing['木']) && /open the stove/.test(facing['灶']) && /^Water vat · water/.test(facing['缸']), facing);
    const holdEn = await hud.evaluate(() => { const g = XIEYI.game, p = g.player; p.hold = [{ n: '孤帆', c: 1, ship: { hp: 125 } }]; g.holdSig = ''; g.buildHold(); return document.getElementById('hold').textContent; });
    ok2('v0.9.82: the boat hold reads in English (Hold 1/3, Skiff, hull, bare prow, repairs)', /^Hold 1\/3/.test(holdEn) && /Skiff/.test(holdEn) && /hull 125\/125/.test(holdEn) && /bare prow/.test(holdEn), holdEn);
    {   // v0.9.90 使用者：英文版共工命條旁的方框寫英文（Sea／Land／Sky，換模式時 ?），小魔王命條的命數用半形斜線
      const b90 = await hud.evaluate(async () => { const g = XIEYI.game, p = g.player, E = g.ents, out = {}, px = p.x, py = p.y, box = () => document.getElementById('bossbar-mode');
        g.startFight('共工', 'none'); const e = g.bossEnt(); e.hp = e.max = 5000;
        for (const m of ['sea', 'land', 'sky']) { e.mode = m; e.shiftT = 0; g.bossSig = null; g.bossBar(); out[m] = box().textContent; }
        out.w = box().getBoundingClientRect().width; out.fit = box().scrollWidth <= box().clientWidth + 1; e.shiftT = 4; g.bossSig = null; g.bossBar(); out.shift = box().textContent; out.shiftCls = box().classList.contains('shift');
        g.endFight(); p.x = p.rx = px; p.y = p.ry = py; const m = E.add('齒', p.x + 3, p.y); if (m) { m.angry = true; m.provoked = 99; } g.miniSig = null; g.miniBars(); out.mini = document.getElementById('minibars').textContent; if (m) E.remove(m); g.miniBars();
        return out; });
      ok2('v0.9.90: in English Gonggong’s mode box beside his health bar reads Sea / Land / Sky (? while he changes) and widens to fit; the small boss bars read “800/800” with a plain slash', b90.sea === 'Sea' && b90.land === 'Land' && b90.sky === 'Sky' && b90.shift === '?' && b90.shiftCls && b90.fit && b90.w > 30 && /Zaochi\s*\d+\/\d+/.test(b90.mini) && !/／/.test(b90.mini), b90);
    }
    const sw = await hud.evaluate(async () => { const g = XIEYI.game; EN.set(''); await new Promise(r => setTimeout(r, 120)); const zh = document.getElementById('status').textContent; EN.set('en'); await new Promise(r => setTimeout(r, 120)); return { zh, en: document.getElementById('status').textContent, keys: document.getElementById('keys').innerText }; });
    ok2('v0.9.82: switching language mid-game redraws the HUD at once (第 1 日 ↔ Day 1; the key list follows)', /^第 1 日/.test(sw.zh) && /^Day 1/.test(sw.en) && /^WASD move/.test(sw.keys), sw);
    // ============ v0.9.85 英文的生存之道與古籍地名 ============
    const hp85 = await hud.evaluate(() => { const hp = document.getElementById('help'); hp.classList.remove('hidden');
      const han = /[㐀-鿿]/, out = [], seen = (el) => { if (!el || el.closest('[data-han], .hidden, .zh-only')) return false; const r = el.getBoundingClientRect(); return r.width > 0 || r.height > 0; };
      const w = document.createTreeWalker(hp, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (han.test(n.nodeValue) && seen(n.parentElement)) out.push(n.nodeValue.trim().slice(0, 40));
      const toc = [...document.querySelectorAll('#help-toc .toch')].map(a => a.textContent), hits = XIEYI.Help.find('boat'); XIEYI.Help.find(''); hp.classList.add('hidden');
      return { out, toc, hits, items: XIEYI.Help.items.length, full: EN.full('不周山'), names: [tn('不周山'), tn('招搖山'), tn('丹山'), tn('青島'), tn('玄洲')] }; });
    ok2('v0.9.85: in English 生存之道 is the English manual (What This Is … Fonts and Licences, 112 entries (v0.9.91 adds swells and great waves; v0.9.103 the Dragon-Tiger Board; v0.9.116 Ambience), search works) with no Chinese showing except quoted originals; classical place names read “Buzhou Mountain (不周山, …)”', hp85.out.length === 0 && hp85.toc.join('|') === 'What This Is|Seasons, Grains and Cooking|Staying Alive|Controls|Fonts and Licences' && hp85.items === 112 && hp85.hits > 0 && /^Buzhou Mountain \(<span data-han>不周山<\/span>, .+\)$/.test(hp85.full) && hp85.names.join('|') === 'Buzhou Mountain|Zhaoyao Mountain|Cinnabar Mountain|green isle|Xuan Isle', hp85);
    await hud.close(); }
} catch (e) { checks2.push('CRASH start page: ' + e.message); }
result.checks.push(...checks2); result.failed = result.checks.filter(c => c.startsWith('FAIL') || c.startsWith('CRASH')).length;
console.log(result.checks.join('\n'));
console.log('fps', result.fps, 'failed', result.failed, 'of', result.checks.length);
await page.screenshot({ path: out + '/02-end.png' });
console.log('ERRORS', JSON.stringify(errors));
if (HANLOG) { fs.writeFileSync(process.env.SMOKE_HANLOG, [...HANLOG.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, n]) => n + '\t' + k).join('\n') + '\n'); console.log('HANLOG', HANLOG.size, '→', process.env.SMOKE_HANLOG); }
await browser.close();
process.exit(errors.length || result.failed ? 1 : 0);

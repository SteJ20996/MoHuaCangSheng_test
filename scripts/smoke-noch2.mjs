// v0.10.8 冒煙測試的另一半：本體不帶第二章（docs/DAILY.md〈一百六十〉）。
// 先跑 python3 scripts/build-single.py（寫出 dist/xieyi-base.html 與 dist/ch2/ch2.js），再在專案根目錄開 python3 -m http.server 8123，然後：
//   NODE_PATH=$(npm root -g) node scripts/smoke-noch2.mjs [http://127.0.0.1:8123/]
// 查三種情形：
//   一、只有本體（網頁、或 Steam 上沒裝 DLC 的 depot）：沒有第二章也照玩、地縫說沒有第二章；存檔裡第二章的東西先收著、裝回來再還。
//   二、桌面版、殼給得出第二章、Steam 沒開：第二章載進來、整章都在。
//   三、桌面版、殼給得出第二章、Steam 說沒買：第二章不接上，地縫說是另外的 DLC。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const base = (process.argv[2] || 'http://127.0.0.1:8123/').replace(/\/?$/, '/');
const frag = path.join(root, 'dist', 'xieyi-base.html'), code = path.join(root, 'dist', 'ch2', 'ch2.js');
if (!fs.existsSync(frag) || !fs.existsSync(code)) { console.error('找不到 dist/xieyi-base.html 或 dist/ch2/ch2.js：先跑 python3 scripts/build-single.py'); process.exit(1); }
// 單檔是給 Artifact 的片段，沒有 doctype 與編碼；跟桌面版的 copy-game.mjs 一樣包成完整頁面
fs.writeFileSync(path.join(root, 'dist', 'smoke-base.html'), '<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n</head>\n<body>\n' + fs.readFileSync(frag, 'utf8') + '</body>\n</html>\n', 'utf8');
const url = base + 'dist/smoke-base.html?autostart=1&over=1&seed=7';
const checks = [], errors = [];
const ok = (name, cond, info) => checks.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : ''));
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' });
await ctx.addInitScript(() => { try { if (!localStorage.getItem('xieyi.tut')) localStorage.setItem('xieyi.tut', 'test'); } catch (e) { /* ignore */ } });
// 桌面版的殼（desktop/preload.js 的 XIEYI_DLC）：code() 同步給第二章的程式；owned() 照 sessionStorage 的 dlc 回 true／false／null
const DLC = () => { const o = sessionStorage.getItem('dlc'); if (o === null) return; window.XIEYI_DLC = { code: (n) => { if (n !== 'ch2') return ''; const x = new XMLHttpRequest(); x.open('GET', '/dist/ch2/ch2.js', false); x.send(); return x.status === 200 ? x.responseText : ''; }, owned: () => (o === 'yes' ? true : o === 'no' ? false : null) };
  // v0.10.128 新的殼另有 id()（DLC 的 App ID，sessionStorage 的 dlcid）與 store()（開商店頁：記在 sessionStorage 的 stored）
  const id = sessionStorage.getItem('dlcid'); if (id !== null) { window.XIEYI_DLC.id = (n) => (n === 'ch2' ? +id : 0); window.XIEYI_DLC.store = (n) => { sessionStorage.setItem('stored', (+(sessionStorage.getItem('stored') || '0').split(':')[0] + 1) + ':' + n); return 'overlay'; }; }
  // v0.10.143 新的殼再多一個 state()（ready／owned／none；sessionStorage 的 dlcst，遊戲開著時可以改）
  if (sessionStorage.getItem('dlcst')) window.XIEYI_DLC.state = () => sessionStorage.getItem('dlcst') || ''; };
await ctx.addInitScript(DLC);
const open = async (dlc, id, home) => {   // id：殼給的 DLC App ID（v0.10.128）；home：停在起始頁、不自動開局
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errors.push((dlc || 'base') + ': ' + e.message)); pg.on('console', (m) => { if (m.type() === 'error') errors.push((dlc || 'base') + ' console: ' + m.text()); });
  await pg.goto(base + 'dist/smoke-base.html', { waitUntil: 'load' }); await pg.evaluate(([d, i]) => { if (d) sessionStorage.setItem('dlc', d); else sessionStorage.removeItem('dlc'); if (i) sessionStorage.setItem('dlcid', i); else sessionStorage.removeItem('dlcid'); sessionStorage.removeItem('stored'); }, [dlc, id || '']);
  if (home) { await pg.goto(base + 'dist/smoke-base.html', { waitUntil: 'load' }); await pg.waitForFunction(() => window.XIEYI_PEEK && document.getElementById('start') && !document.getElementById('start').classList.contains('hidden'), null, { timeout: 15000 }); return pg; }   // 起始頁還沒開局，window.XIEYI 還沒有
  await pg.goto(url, { waitUntil: 'load' }); await pg.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.player, null, { timeout: 15000 });
  return pg;
};
const crackSay = (pg) => pg.evaluate(() => { const g = XIEYI.game, p = g.player, w = g.world; g.ents.list = []; w.set(p.x + 1, p.y, '罅'); p.fx = 1; p.fy = 0; g.action = null; g.message('-'); g.pressGather(); const m = g.msgText || ''; w.set(p.x + 1, p.y, '白'); return m; });
try {
  // 一、只有本體
  let pg = await open('');
  const a = await pg.evaluate(() => ({ ch2: !!window.CH2, cut: !!window.CH2_CUT, mode: XIEYI.Game.ch2Mode(), attached: !!XIEYI.game.ch2, ver: XIEYI.game && XIEYI.game.player && true }));
  const sayA = await crackSay(pg);
  const pk1 = await pg.evaluate(() => ({ on: !!(window.XIEYI_PEEK && XIEYI_PEEK.on()), corner: !!document.getElementById('ch2-peek') }));
  ok('v0.10.128: the web copy (no desktop shell) shows no Chapter Two teaser — no folded corner on the start page', !pk1.on && !pk1.corner, pk1);
  ok('v0.10.8: the base build alone (no Chapter Two file) starts and plays — no chapter-two code, mode none, nothing attached; the rift says this copy has no Chapter Two', !a.ch2 && !a.cut && a.mode === 'none' && !a.attached && /沒有第二章/.test(sayA), { a, sayA });
  // v0.10.37：沒有第二章的本體，生存之道沒有「紙背」那一段、專題沒有那個大類
  const hp = await pg.evaluate(() => ({ ch: !!window.CH2_HELP, secs: ['zh', 'en', 'ja'].map(L => document.querySelectorAll('#help .cols.' + L + '-only h3').length), top: XIEYI.HELP_TOPICS.some(t => t.g === '幽'), back: /紙背/.test(document.querySelector('#help .cols.zh-only').textContent.replace(/地維（下一章的鑰）[^。]*。/g, '')) && [...document.querySelectorAll('#help .cols.zh-only h3')].some(h => h.textContent.trim() === '紙背') }));
  ok('v0.10.37: the base build alone has no 紙背 section in the manual (five sections in each language) and no 紙背 topic', !hp.ch && hp.secs.every(n => n === 5) && !hp.top && !hp.back, hp);
  // 存檔裡有第二章的東西（螢囊、若華）：沒有第二章時先收在 p.ch2.keep，不丟
  const keep = await pg.evaluate(() => { const g = XIEYI.game; g.save(); const s = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))); s.player.bag = (s.player.bag || []).concat([{ n: '螢囊', c: 1 }, { n: '華', c: 2 }]); g.load(s); const p = g.player; g.save(); const sv = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))); localStorage.setItem('smoke.keep', JSON.stringify(sv)); return { bag: p.bag.some(x => x.n === '螢囊' || x.n === '華'), keep: (p.ch2 && p.ch2.keep || []).map(x => x.n + x.c).join(','), save: ((sv.player.ch2 || {}).keep || []).length }; });
  ok('v0.10.8: without Chapter Two, its things in a save (a firefly bag, Ruo flowers) are kept aside in the save, not thrown away', !keep.bag && keep.keep === '螢囊1,華2' && keep.save === 2, keep);
  // v0.10.17：身上穿的（玄裘）、具欄裡的第二章東西也收著
  const keepW = await pg.evaluate(() => { const g = XIEYI.game; g.save(); const s = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))); s.player.ch2 = {}; s.player.worn = Object.assign({}, s.player.worn, { '襯': { n: '玄裘', c: 1, dur: 5 } }); s.player.tools = (s.player.tools || []).concat([{ n: '角燈', c: 1 }]); g.load(s); const p = g.player; return { worn: !!(p.worn['襯'] && p.worn['襯'].n === '玄裘'), tool: p.tools.some(x => x.n === '角燈'), keep: (p.ch2 && p.ch2.keep || []).map(x => x.n).sort().join(',') }; });
  ok('v0.10.17: without Chapter Two, a black fur lining you are wearing and a horn lantern in your tool slots are kept aside too, not thrown away', !keepW.worn && !keepW.tool && keepW.keep === '玄裘,角燈', keepW);
  // 櫃裡的也收（v0.10.8 自查）：帶在身上的櫃、地上的櫃；收了以後那口櫃打得開
  const keep2 = await pg.evaluate(() => { const g = XIEYI.game, p = g.player; g.save(); const s = JSON.parse(localStorage.getItem(XIEYI.Game.slotKey(g.slot))); delete s.player.ch2.keep;
    s.player.bag = (s.player.bag || []).filter(x => x.n !== '櫃').concat([{ n: '櫃', c: 1, store: [{ n: '木', c: 3 }, { n: '螢囊', c: 1 }] }]); const ck = (p.x + 2) + ',' + p.y; s.world.chests = Object.assign({}, s.world.chests || {}, { [ck]: [{ n: '石', c: 2 }, { n: '華', c: 1 }] });
    g.load(s); const ch = g.player.bag.find(x => x.n === '櫃' && x.store), wc = g.world.chests.get(ck) || []; let opened = true; try { g.world.set(p.x + 2, p.y, '櫃'); if (g.openChest) g.openChest({ x: p.x + 2, y: p.y }); else if (g.buildChest) { g.chestAt = { x: p.x + 2, y: p.y }; g.buildChest(); } } catch (e) { opened = String(e); } if (g.closeChest) g.closeChest();
    return { inBag: !!ch && ch.store.map(x => x.n).join(), inWorld: wc.map(x => x.n).join(), keep: (g.player.ch2.keep || []).map(x => x.n).sort().join(), opened }; });
  ok('v0.10.8: chapter-two things inside a chest you carry or a chest on the ground are kept aside too, and the chest still opens', keep2.inBag === '木' && keep2.inWorld === '石' && keep2.keep === '華,螢囊' && keep2.opened === true, keep2);
  // v0.10.35（審查⑰、(b)）沒有第二章時清舊存檔的第二章：紙背櫃裡的櫃，裡頭第二章的東西也收進 keep；說的話照這一份（下不去）
  const rs = await pg.evaluate(() => { const g = XIEYI.game, p = g.player; g.save(); const base = localStorage.getItem(XIEYI.Game.slotKey(g.slot)), s = JSON.parse(base), an = [p.x + 6, p.y];
    s.ver = 'v0.10.30'; s.player.ch2 = { been: 2, side: 'front', knots: { NE: 1 } }; s.back = { v: 1, anchor: an, world: { chests: { '5,5': [{ n: '櫃', c: 1, store: [{ n: '木', c: 2 }, { n: '華', c: 1 }] }] } }, ents: [] };
    document.querySelectorAll('.toast').forEach(t => t.remove()); let err = null; try { g.load(s); } catch (e) { err = String(e); }
    const box = [...g.world.chests.values()].flat().find(x => x.n === '櫃' && Array.isArray(x.store)), toast = [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' ');
    const out = { err, inner: box ? box.store.map(x => x.n).join() : null, keep: (g.player.ch2.keep || []).map(x => x.n).join(), crack: (g.player.ch2.crack || []).join() === an.join(), gen: g.player.ch2.gen, toast: /沒有第二章/.test(toast) && !/順著地維下去/.test(toast) };
    g.load(JSON.parse(base)); document.querySelectorAll('.toast').forEach(t => t.remove()); return out; });
  ok('v0.10.35 (review ⑰ and (b); v0.10.39 back to before the cord was used): without Chapter Two, clearing an older save’s chapter two takes away what is found only below even inside a chest stored in a chest below (nothing left to keep aside), takes the rift from the anchor, and says this copy has no Chapter Two instead of telling you to climb down', !rs.err && rs.inner === '木' && rs.keep === '' && rs.crack && rs.gen === 2 && rs.toast, rs);
  // v0.10.23：沒有第二章時成就只有第一章的五十二個、沒有「幽都」一組；存著的 YD_ 紀錄不丟（裝回第二章再算）
  const ach = await pg.evaluate(() => { const A = window.ACH, k0 = localStorage.getItem(A.KEY); localStorage.setItem(A.KEY, JSON.stringify({ v: 1, got: { YD_DOWN: { t: 1 } } })); A.reload(); A.unlock('CRAFT', {}); const got = JSON.parse(localStorage.getItem(A.KEY)).got, out = { n: A.LIST.length, youdu: A.GROUPS.some(x => x[0] === 'youdu'), kept: !!got.YD_DOWN, count: A.count(), codex: !window.CH2_CODEX }; if (k0 === null) localStorage.removeItem(A.KEY); else localStorage.setItem(A.KEY, k0); A.reload(); return out; });
  ok('v0.10.23: without Chapter Two there are only chapter one’s 52 achievements and no Youdu group or bestiary pages; a stored YD_ achievement is kept, not counted', ach.n === 52 && !ach.youdu && ach.kept && ach.count === 1 && ach.codex, ach);
  await pg.close();
  // 二、殼給得出第二章、Steam 沒開：整章
  pg = await open('null');
  const b = await pg.evaluate(() => ({ ch2: !!window.CH2, cut: !!window.CH2_CUT, audio: !!window.CH2_AUDIO, mode: XIEYI.Game.ch2Mode(), attached: !!XIEYI.game.ch2, cm: XIEYI.game.ch2 && XIEYI.game.ch2.mode, back: typeof (window.CH2 && CH2.BackWorld) }));
  const kept = await pg.evaluate(() => { const g = XIEYI.game; g.load(JSON.parse(localStorage.getItem('smoke.keep'))); const p = g.player; return { n: g.count('螢囊'), h: g.count('華'), keep: !!(p.ch2 && p.ch2.keep) }; });
  ok('v0.10.8: with the shell handing over the Chapter Two file and Steam not running, Chapter Two is loaded and whole (no DRM)', b.ch2 && b.cut && b.audio && b.mode === 'full' && b.attached && b.cm === 'full' && b.back === 'function', b);
  ok('v0.10.8: with Chapter Two back, the things kept aside return to the bag', kept.n === 1 && kept.h === 2 && !kept.keep, kept);
  await pg.close();
  // 三、Steam 說沒買
  pg = await open('no');
  const c = await pg.evaluate(() => ({ ch2: !!window.CH2, mode: XIEYI.Game.ch2Mode(), attached: !!XIEYI.game.ch2 }));
  const sayC = await crackSay(pg);
  ok('v0.10.8: when Steam says the DLC isn’t owned, Chapter Two is not attached and the rift says it is a separate DLC', c.ch2 && c.mode === 'none' && !c.attached && /DLC/.test(sayC), { c, sayC });
  const pk3 = await pg.evaluate(() => ({ on: XIEYI_PEEK.on(), corner: !!document.getElementById('ch2-peek'), read: !document.getElementById('read').classList.contains('hidden') }));
  ok('v0.10.128: while the DLC has no App ID yet (no store page), Steam saying it isn’t owned shows no teaser — no folded corner, and the rift keeps its one line', !pk3.on && !pk3.corner && !pk3.read && /DLC/.test(sayC), pk3);
  await pg.close();
  // 四、v0.10.128 第二章的預告（〈二百八十六〉）：殼給了 App ID、Steam 說沒買——起始頁右下角翹起一角（翻過來那片是紙背），點了開商店頁；地縫換成帶圖的讀物框
  for (const [W, H] of [[1920, 1080], [1280, 720], [1280, 800]]) {
    const pg4 = await ctx.newPage(); await pg4.setViewportSize({ width: W, height: H }); pg4.on('pageerror', (e) => errors.push('peek: ' + e.message));
    await pg4.goto(base + 'dist/smoke-base.html', { waitUntil: 'load' }); await pg4.evaluate(() => { sessionStorage.setItem('dlc', 'no'); sessionStorage.setItem('dlcid', '4242'); sessionStorage.removeItem('stored'); });
    await pg4.goto(base + 'dist/smoke-base.html', { waitUntil: 'load' }); await pg4.waitForFunction(() => window.XIEYI_PEEK && document.getElementById('ch2-peek'), null, { timeout: 15000 });
    const r0 = await pg4.evaluate(() => { const b = document.getElementById('ch2-peek'), q = b.getBoundingClientRect(), R = (e) => e.getBoundingClientRect();
      const ov = (a, c) => Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left)) * Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top));
      const ctl = [...document.querySelectorAll('#start button, #start input, #start select, #start a, #start [role=button]')].filter(e => !b.contains(e) && e !== b && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(R).filter(c => c.width > 1 && c.height > 1);
      return { on: XIEYI_PEEK.on(), q: [q.left, q.top, q.right, q.bottom].map(Math.round), corner: q.right >= innerWidth - 1 && q.bottom >= innerHeight - 1 && q.width > 120 && q.width < 300, hit: ctl.reduce((s, c) => s + ov(q, c), 0) | 0 }; });
    await pg4.mouse.move(W - 20, H - 20); await pg4.waitForTimeout(500);
    const r1 = await pg4.evaluate(() => { const l = document.querySelector('#ch2-peek .pk-lab'), b = l.querySelector('b'), i = l.querySelector('i'), q = l.getBoundingClientRect();
      return { op: +getComputedStyle(l).opacity, fs: [b, i].map(e => Math.round(parseFloat(getComputedStyle(e).fontSize))), inScr: q.left >= 0 && q.top >= 0 && q.right <= innerWidth + 1, txt: l.textContent }; });
    await pg4.mouse.click(W - 20, H - 20); const st = await pg4.evaluate(() => sessionStorage.getItem('stored'));
    ok('v0.10.128 (' + W + '×' + H + '): with an App ID and Steam saying Chapter Two isn’t owned, the start page shows a folded corner at the bottom-right that covers none of its buttons; hovering shows “第二章 · 紙背 / 在 Steam 取得” (13pt or more), and a click opens the DLC’s store page',
      r0.on && r0.corner && !r0.hit && r1.op > 0.9 && r1.fs.every(n => n >= 13) && r1.inScr && /第二章/.test(r1.txt) && /Steam/.test(r1.txt) && st === '1:ch2', { r0, r1, st });
    await pg4.close();
  }
  pg = await open('no', '4242');
  const pk4 = await pg.evaluate(() => { const g = XIEYI.game, p = g.player, w = g.world; g.ents.list = []; w.set(p.x + 1, p.y, '罅'); p.fx = 1; p.fy = 0; g.action = null; g.message('-'); g.pressGather();
    const rd = document.getElementById('read'), img = rd.querySelector('.peek-img'), go = rd.querySelector('.peek-go'), open = !rd.classList.contains('hidden');
    const out = { open, title: document.getElementById('read-title').textContent, dlc: /DLC/.test(document.getElementById('read-text').textContent), img: !!img && /^data:image\/jpeg/.test(img.src), go: go ? go.textContent : '', fs: go ? Math.round(parseFloat(getComputedStyle(go).fontSize)) : 0, tag: rd.classList.contains('tag') };
    if (go) go.click(); out.stored = sessionStorage.getItem('stored'); if (g.closeRead) g.closeRead(); else rd.classList.add('hidden'); w.set(p.x + 1, p.y, '白'); return out; });
  ok('v0.10.128: at the rift the line becomes a reading box pinned to the rift, with a picture of the back of the paper and a “在 Steam 取得第二章” button (13pt or more) that opens the store page',
    pk4.open && pk4.title === '地縫' && pk4.dlc && pk4.img && /Steam/.test(pk4.go) && pk4.fs >= 13 && pk4.tag && pk4.stored === '1:ch2', pk4);
  await pg.close();
  // v0.10.130 手柄（〈二百八十六〉五：原本記成「要用滑鼠或觸控點」，實測兩處其實都選得到）：起始頁十字鍵往右一路接下去選得到紙角，停在上面跟滑過去一樣放大、浮出小籤，
  // 紅框框在小籤上（不框 256 見方那塊），按 A 開商店頁；地縫的讀物框一開，手柄就停在「在 Steam 取得第二章」，按 A 開商店頁。在 Steam Deck 的 1280×800 量
  const padOn = (pg) => pg.evaluate(() => { const pads = [null, null, null, null]; Object.defineProperty(navigator, 'getGamepads', { value: () => pads, configurable: true });
    pads[0] = { id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', index: 0, mapping: 'standard', connected: true, timestamp: 0, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] };
    window.__bt = (k, d) => { const b = pads[0].buttons[k]; b.pressed = d; b.value = d ? 1 : 0; pads[0].timestamp++; }; });
  const padTap = async (pg, k) => { const raf = () => pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));   // 按住 100、放開等 140，各等一格（pad.js 每一格讀一次；照 smoke.mjs 的 tapB）
    await pg.evaluate((k) => __bt(k, true), k); await pg.waitForTimeout(100); await raf(); await pg.evaluate((k) => __bt(k, false), k); await pg.waitForTimeout(140); await raf(); };
  const stored1 = (pg) => pg.waitForFunction(() => sessionStorage.getItem('stored') === '1:ch2', null, { timeout: 3000 }).then(() => true, () => false);
  pg = await open('no', '4242', true); await pg.setViewportSize({ width: 1280, height: 800 }); await padOn(pg); await padTap(pg, 0);   // 第一下只叫醒手柄
  let padSteps = 0; while (padSteps < 40 && !(await pg.evaluate(() => document.getElementById('ch2-peek').classList.contains('padfocus')))) { await padTap(pg, 15); padSteps++; }   // 起始頁的鈕照存檔格多寡有多有少（這一套按了十三下才到）；上限放寬，走到了就停
  const padLook = await pg.waitForFunction(() => { const b = document.getElementById('ch2-peek'); return b.classList.contains('padfocus') && +getComputedStyle(b.querySelector('.pk-lab')).opacity > 0.99 && /^matrix\(1, /.test(getComputedStyle(b).transform); }, null, { timeout: 3000 }).then(() => true, () => false);
  const pd = await pg.evaluate(() => { const b = document.getElementById('ch2-peek'), l = b.querySelector('.pk-lab'), cb = getComputedStyle(b), cl = getComputedStyle(l), q = l.getBoundingClientRect();
    return { focus: b.classList.contains('padfocus'), lab: +cl.opacity, tf: cb.transform, boxRing: cb.outlineStyle, labRing: cl.outlineStyle + ' ' + cl.outlineWidth, fs: [...l.children].map((e) => Math.round(parseFloat(getComputedStyle(e).fontSize))), inScr: q.left >= 0 && q.top >= 0 && q.right <= innerWidth + 1 && q.bottom <= innerHeight + 1, stored: sessionStorage.getItem('stored') }; });
  await padTap(pg, 0); const padStore = await stored1(pg);
  ok('v0.10.130: on the start page the gamepad reaches the corner with the d-pad (right along the row, then on in page order); resting on it the corner grows and the label shows as on hover, the red ring sits on the label instead of the 256 square, and A opens the store page',
    padLook && pd.focus && padSteps > 0 && pd.lab > 0.99 && /^matrix\(1, /.test(pd.tf) && pd.boxRing === 'none' && pd.labRing === 'solid 3px' && pd.fs.every((n) => n >= 13) && pd.inScr && !pd.stored && padStore, { padSteps, pd, padLook, padStore });
  await pg.close();
  pg = await open('no', '4242'); await padOn(pg);
  await pg.evaluate(() => { const g = XIEYI.game, p = g.player, w = g.world; g.ents.list = []; w.set(p.x + 1, p.y, '罅'); p.fx = 1; p.fy = 0; g.action = null; g.message('-'); g.pressGather(); });
  await padTap(pg, 0);   // 第一下只叫醒，不按下去
  const rp = await pg.evaluate(() => { const go = document.querySelector('#read .peek-go'); return { open: !document.getElementById('read').classList.contains('hidden'), focus: !!go && go.classList.contains('padfocus'), stored: sessionStorage.getItem('stored') }; });
  await padTap(pg, 0); const rpStore = await stored1(pg);
  ok('v0.10.130: at the rift the gamepad rests on “在 Steam 取得第二章” as soon as the reading box opens (the wake-up press opens nothing), and A opens the store page',
    rp.open && rp.focus && !rp.stored && rpStore, { rp, rpStore });
  await pg.close();
  // 五、v0.10.143 買了、Steam 還沒裝好（isDlcInstalled 照舊回 false）；遊戲開著時裝好了，點一下存檔、重新載入、接著玩（〈二百九十八〉）
  const buy = async (home, st) => { const p2 = await open('no', '4242', true); await p2.evaluate((s) => sessionStorage.setItem('dlcst', s), st); await p2.goto(home ? base + 'dist/smoke-base.html' : url, { waitUntil: 'load' });
    await p2.waitForFunction(home ? () => document.getElementById('ch2-peek') : () => window.XIEYI && XIEYI.game && XIEYI.game.player, null, { timeout: 15000 }); return p2; };
  pg = await buy(true, 'owned');
  const bw = await pg.evaluate(async () => { const FF = getComputedStyle(document.querySelector('#ch2-peek .pk-lab b')).fontFamily; const T = () => document.querySelector('#ch2-peek .pk-lab').textContent, b = document.getElementById('ch2-peek'), out = { zh: T(), font: FF }; b.click(); out.shop = sessionStorage.getItem('stored'); EN.set('en'); out.en = T(); EN.set('ja'); out.ja = T(); EN.set('');
    sessionStorage.setItem('dlcst', 'ready'); XIEYI_PEEK.look(); out.zh2 = T(); EN.set('en'); out.en2 = T(); EN.set(''); out.zh3 = T(); return out; });
  ok('v0.10.143: bought but not installed yet, the corner says so in all three languages and a click no longer goes to the store; once installed it offers to load it',
    /已經買了/.test(bw.zh) && !bw.shop && /Yours; waiting/.test(bw.en) && /購入済み/.test(bw.ja) && /裝好了/.test(bw.zh2) && /Installed\. Load it now/.test(bw.en2) && /裝好了/.test(bw.zh3) && /WenKai/.test(bw.font), bw);
  await pg.close();
  pg = await buy(false, 'none');
  const rift = () => pg.evaluate(() => { const g = XIEYI.game, p = g.player, w = g.world; g.ents.list = []; w.set(p.x + 1, p.y, '罅'); p.fx = 1; p.fy = 0; g.action = null; g.message('-'); g.pressGather(); const go = document.querySelector('#read .peek-go');
    return { text: document.getElementById('read-text').textContent, go: go ? go.textContent : '', open: !document.getElementById('read').classList.contains('hidden') }; });
  const say2 = (s) => pg.evaluate((k) => { const g = XIEYI.game; if (g.closeRead) g.closeRead(); document.querySelectorAll('.toast').forEach(t => t.remove()); sessionStorage.setItem('dlcst', k); XIEYI_PEEK.look(); return [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '); }, s);
  const n0 = await rift();
  // 框開著時去買了：回來那一下只換字，不開商店頁、也不重新載入
  const turn = await pg.evaluate(() => { const g = XIEYI.game, T = () => [document.getElementById('read-text').textContent, (document.querySelector('#read .peek-go') || {}).textContent || ''], out = {}; sessionStorage.removeItem('stored'); sessionStorage.setItem('dlcst', 'ready'); document.querySelector('#read .peek-go').click(); out.a = T(); out.shop = sessionStorage.getItem('stored'); out.frozen = !!g.frozen;
    XIEYI_PEEK.reset(); sessionStorage.setItem('dlcst', 'none'); XIEYI_PEEK.on(); return out; });
  ok('v0.10.143: if Chapter Two was bought while the rift’s box was open, the click that finds out only changes the words — no store page, no sudden reload', /存檔並接上/.test(turn.a[1]) && /裝好了/.test(turn.a[0]) && !turn.shop && !turn.frozen, turn);
  const t1 = await say2('owned'), n1 = await rift(), t2 = await say2('ready'), n2 = await rift();
  ok('v0.10.143: buying and installing while a game is running each say so once at the top of the screen, and the rift follows: offers it → yours, still installing, no button → save and load it',
    /在 Steam 取得/.test(n0.go) && /買好了/.test(t1) && n1.open && /已經買了/.test(n1.text) && !n1.go && !/還沒有裝/.test(n1.text) && /裝好了/.test(t2) && /存檔並接上/.test(n2.go), { n0, t1, n1, t2, n2 });
  // 被追著的時候不給重新載入（等於甩掉追兵）；脫身以後點了就接上，人還在原地、東西都在
  const chased = await pg.evaluate(() => { const g = XIEYI.game, f = g.pursuit; g.pursuit = () => true; g.test = false; document.querySelector('#read .peek-go').click(); g.pursuit = f; return { frozen: !!g.frozen, msg: g.msgText || '' }; }); await rift();
  const b4 = await pg.evaluate(() => { const g = XIEYI.game, p = g.player; g.addItem('木', 7); sessionStorage.setItem('dlc', 'yes'); return { seed: g.seed, xy: [p.x, p.y], wood: g.count('木'), day: g.day(), slot: g.slot }; });
  await Promise.all([pg.waitForEvent('load', { timeout: 20000 }), pg.evaluate(() => { setTimeout(() => document.querySelector('#read .peek-go').click(), 0); })]);
  await pg.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.player, null, { timeout: 20000 });
  const af = await pg.evaluate(() => { const g = XIEYI.game, p = g.player; return { seed: g.seed, xy: [p.x, p.y], wood: g.count('木'), day: g.day(), slot: g.slot, ch2: !!g.ch2, on: XIEYI_PEEK.on() }; });
  ok('v0.10.143: “save and load it” is refused while something is chasing you; otherwise it saves, reloads and drops you back in the same game on the same tile with Chapter Two attached',
    !chased.frozen && /追著你/.test(chased.msg) && af.ch2 && !af.on && ['seed', 'wood', 'day', 'slot'].every(k => af[k] === b4[k]) && af.xy.join() === b4.xy.join(), { chased, b4, af });
  await pg.close();
  pg = await open('yes', '4242', true);
  await pg.waitForTimeout(300); const pk5 = await pg.evaluate(() => ({ on: XIEYI_PEEK.on(), corner: !!document.getElementById('ch2-peek'), ch2: !!window.CH2 }));
  ok('v0.10.128: once Chapter Two is owned (and installed) there is no teaser', !pk5.on && !pk5.corner && pk5.ch2, pk5);
  await pg.close();
} catch (e) { checks.push('CRASH ' + e.message); }
await browser.close();
try { fs.unlinkSync(path.join(root, 'dist', 'smoke-base.html')); } catch (e) { /* ignore */ }
console.log(checks.join('\n'));
const failed = checks.filter(c => !c.startsWith('PASS')).length;
console.log('failed', failed, 'of', checks.length);
console.log('ERRORS', JSON.stringify(errors));
process.exit(failed || errors.length ? 1 : 0);

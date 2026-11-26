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
const DLC = () => { const o = sessionStorage.getItem('dlc'); if (o === null) return; window.XIEYI_DLC = { code: (n) => { if (n !== 'ch2') return ''; const x = new XMLHttpRequest(); x.open('GET', '/dist/ch2/ch2.js', false); x.send(); return x.status === 200 ? x.responseText : ''; }, owned: () => (o === 'yes' ? true : o === 'no' ? false : null) }; };
await ctx.addInitScript(DLC);
const open = async (dlc) => {
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errors.push((dlc || 'base') + ': ' + e.message)); pg.on('console', (m) => { if (m.type() === 'error') errors.push((dlc || 'base') + ' console: ' + m.text()); });
  await pg.goto(base + 'dist/smoke-base.html', { waitUntil: 'load' }); await pg.evaluate((d) => { if (d) sessionStorage.setItem('dlc', d); else sessionStorage.removeItem('dlc'); }, dlc);
  await pg.goto(url, { waitUntil: 'load' }); await pg.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.player, null, { timeout: 15000 });
  return pg;
};
const crackSay = (pg) => pg.evaluate(() => { const g = XIEYI.game, p = g.player, w = g.world; g.ents.list = []; w.set(p.x + 1, p.y, '罅'); p.fx = 1; p.fy = 0; g.action = null; g.message('-'); g.pressGather(); const m = g.msgText || ''; w.set(p.x + 1, p.y, '白'); return m; });
try {
  // 一、只有本體
  let pg = await open('');
  const a = await pg.evaluate(() => ({ ch2: !!window.CH2, cut: !!window.CH2_CUT, mode: XIEYI.Game.ch2Mode(), attached: !!XIEYI.game.ch2, ver: XIEYI.game && XIEYI.game.player && true }));
  const sayA = await crackSay(pg);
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
  await pg.close();
} catch (e) { checks.push('CRASH ' + e.message); }
await browser.close();
try { fs.unlinkSync(path.join(root, 'dist', 'smoke-base.html')); } catch (e) { /* ignore */ }
console.log(checks.join('\n'));
const failed = checks.filter(c => !c.startsWith('PASS')).length;
console.log('failed', failed, 'of', checks.length);
console.log('ERRORS', JSON.stringify(errors));
process.exit(failed || errors.length ? 1 : 0);

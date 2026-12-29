// 跟 Steam 說話的那一段（成就、龍虎榜的世界榜）的測試（v0.9.220）：沒有 Steam 的機器上，用模擬的 steam_api（steam-mock/steam_mock.c）配上真的 steamworks.js、koffi 與 Electron 跑整條路。
// 只在 Linux 跑、要 gcc：先 npm run copy，再 xvfb-run -a node smoke-steam.mjs。真的 Steam 照舊要在 Windows 上實測（docs/STEAM-RELEASE.md 5.3a）。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), here = path.dirname(fileURLToPath(import.meta.url));
if (process.platform !== 'linux') { console.log('SKIP 只在 Linux 跑'); process.exit(0); }
let pw; try { pw = require('playwright-core'); } catch (e) { pw = require('playwright'); }
const checks = [], ok = (name, cond, info) => checks.push((cond ? 'PASS ' : 'FAIL ') + name + (cond || info === undefined ? '' : ' ' + JSON.stringify(info)));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'xieyi-steam-')), nm = path.join(tmp, 'node_modules');
try {
  // 一份只換掉 libsteam_api.so 的殼：其餘套件連回原本的 node_modules
  for (const f of ['main.js', 'preload.js', 'acct.js', 'package.json', 'icon.png']) fs.copyFileSync(path.join(process.env.SHELL_DIR || here, f), path.join(tmp, f));
  fs.cpSync(path.join(here, 'app'), path.join(tmp, 'app'), { recursive: true }); fs.mkdirSync(nm);
  fs.cpSync(path.join(here, 'node_modules/steamworks.js'), path.join(nm, 'steamworks.js'), { recursive: true });
  for (const f of fs.readdirSync(path.join(here, 'node_modules'))) if (f !== 'steamworks.js') fs.symlinkSync(path.join(here, 'node_modules', f), path.join(nm, f));
  // 原生檔載入時要找得到每一個符號：真的函式庫有、模擬的沒寫的，一律補成回 0 的空函式
  const so = path.join(nm, 'steamworks.js/dist/linux64/libsteam_api.so'), src = path.join(here, 'steam-mock/steam_mock.c'), code = fs.readFileSync(src, 'utf8');
  const names = execFileSync('nm', ['-D', '--defined-only', so], { encoding: 'utf8' }).split('\n').map(l => l.trim().split(/\s+/)).filter(a => a[1] === 'T' && /^Steam\w+$/.test(a[2])).map(a => a[2]).filter(n => !new RegExp('\\b' + n + '\\b').test(code));
  fs.writeFileSync(path.join(tmp, 'rest.c'), names.map(n => 'long ' + n + '(void) { return 0; }').join('\n'));
  execFileSync('gcc', ['-shared', '-fPIC', '-O1', '-w', '-Wl,-soname,libsteam_api.so', '-o', so, src, path.join(tmp, 'rest.c')]);
  const bare = tmp + '-bare', dlcFile = path.join(tmp, 'dlc.txt'); fs.mkdirSync(bare); fs.writeFileSync(dlcFile, 'n');   // v0.10.143 沒有第二章那一塊的殼（沒買的人 Steam 不下載那個 Depot）
  for (const f of ['main.js', 'preload.js', 'acct.js', 'package.json', 'icon.png']) fs.copyFileSync(path.join(tmp, f), path.join(bare, f));
  fs.cpSync(path.join(tmp, 'app'), path.join(bare, 'app'), { recursive: true, filter: (p) => !/[\\/]app[\\/]ch2([\\/]|$)/.test(p) }); fs.symlinkSync(nm, path.join(bare, 'node_modules'));
  const run = async (mode, fn, dir, more) => {   // 幾種情形各開一個遊戲、同時跑；dir 換一份殼、more 多給的環境變數
    const log = path.join(tmp, mode + '.log'), env = Object.assign({}, process.env, { XIEYI_USERDATA: fs.mkdtempSync(path.join(tmp, 'ud-')), XIEYI_STEAM_APPID: '480', MOCK_MODE: mode, MOCK_LOG: log }, more || {}); delete env.XIEYI_TEST_STEAMID; delete env.SteamAppId;
    const app = await pw._electron.launch({ executablePath: require('electron'), args: [dir || tmp, '--no-sandbox'], env }); const page = await app.firstWindow();
    try { await page.waitForLoadState('load'); await page.waitForTimeout(500); await fn(page, () => { try { return fs.readFileSync(log, 'utf8'); } catch (e) { return ''; } }); } finally { await app.close(); } };
  const top = (page, name) => page.evaluate(async (n) => { const t = performance.now(), r = await XIEYI_STEAM.lbTop(n); return Object.assign(r, { ms: Math.round(performance.now() - t) }); }, name);
  const text = async (page, d) => { await page.evaluate((k) => { document.getElementById('btn-lhb').click(); document.querySelector('[data-lhbw="1"]').click(); document.querySelector('[data-lhbd="' + k + '"]').click(); }, d);
    await page.waitForFunction(() => { const t = document.getElementById('lhb-body').textContent; return t && !/……$/.test(t); }, null, { timeout: 20000 }).catch(() => {}); return page.evaluate(() => { const t = document.getElementById('lhb-body').textContent; document.getElementById('lhb-close').click(); return t; }); };
  const popped = async (page) => {   // 開一局、拿一個成就，遊戲裡有沒有跳自己的通知
    await page.goto(page.url().split('?')[0] + '?autostart=1&seed=7'); await page.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.player, null, { timeout: 30000 });
    return page.evaluate(async () => { const g = XIEYI.game; g.achQ.length = 0; g.ach('FIRE'); await new Promise(r => setTimeout(r, 300)); return { on: XIEYI_STEAM.state(), has: ACH.has('FIRE'), shown: document.querySelectorAll('#achpops .achpop').length }; }); };
  await Promise.all([run('ok', async (page, read) => {
    ok('the shell is talking to Steam', await page.evaluate(() => XIEYI_STEAM.state() === 'on' && XIEYI_STEAM.lbState() === 'on'));
    const one = await top(page, 'CLEAR_HARD'); ok('the world board answers at all (v0.9.220: steamworks.js’s own loop used to take every answer first and drop it)', one.ok, one); if (!one.ok) return;   // 頭一次就讀不到，後面的都不用等
    const all = []; for (const n of ['CLEAR_STORY', 'CLEAR_NORMAL', 'CLEAR_HARD']) for (let i = 0; i < 3; i++) all.push(await top(page, n));
    ok('empty world boards come back empty, nine reads in a row', all.every(r => r.ok && r.top.length === 0 && r.ms < 5000), all);
    ok('the Hall says the world board has no names yet, not that Steam can’t be reached', /世界的宗師榜上還沒有名字/.test(await text(page, 'hard')));
    const many = await page.evaluate(() => Promise.all(['CLEAR_STORY', 'CLEAR_EASY', 'CLEAR_NORMAL', 'CLEAR_HARD'].map(n => XIEYI_STEAM.lbTop(n))));
    ok('four boards asked for at once all answer, each with its own rows', many.every(r => r.ok) && many.map(r => r.top.length).join() === '0,10,0,0' && many[1].top[0].name === 'Rival1' && many[1].top[0].ms === 3600000 && many[1].top[9].rank === 10, many);
    await page.evaluate(() => { LHB.upload({ d: 'easy', t: 4215.5, day: 33, gold: 0, solo: 1, seed: 99 }); }); await page.waitForTimeout(1500);
    const mine = await top(page, 'CLEAR_EASY'), me = (mine.near || []).find(e => e.me);
    ok('a ranked time goes up in milliseconds with its details, and shows as you, with the names around you', !!me && me.ms === 4215500 && me.rank === 12 && me.det.join() === '33,0,1,99' && me.name === 'Tester' && mine.near.length === 5, mine);
    await page.evaluate(() => { LHB.upload({ d: 'easy', t: 9000, day: 60, seed: 1 }); }); await page.waitForTimeout(1500);
    ok('a slower time doesn’t replace a faster one', ((await top(page, 'CLEAR_EASY')).near || []).some(e => e.me && e.ms === 4215500));
    ok('the Hall shows your place on the world board', /第 12 名/.test(await text(page, 'easy')));
    await page.evaluate(() => { XIEYI_STEAM.unlock('CRAFT'); XIEYI_STEAM.sync(['CRAFT', 'FIRE']); }); await page.waitForTimeout(500);
    const l = read(); ok('achievements are set once each and stored; every board is made ascending, in milliseconds', (l.match(/^ach /gm) || []).length === 2 && /^ach CRAFT/m.test(l) && /^ach FIRE/m.test(l) && (l.match(/^store /gm) || []).length === 2 && !/BADboard/.test(l), l);
    const p = await popped(page); ok('with Steam on, an achievement goes to Steam and the game shows its own popup too (v0.9.222)', p.on === 'on' && p.has && p.shown === 1 && (/^ach FIRE/m.test(read())), p);
  }),
  run('frame', async (page) => { const a = await top(page, 'CLEAR_EASY'), b = await top(page, 'CLEAR_HARD'); ok('if the answers only come through the callback queue, the shell reads them there itself', a.ok && a.top.length === 10 && b.ok, { a, b }); }),
  run('fail', async (page) => { const r = await top(page, 'CLEAR_HARD'), t = await text(page, 'hard'); ok('when Steam says the call failed, the Hall says so with a code to pass on', !r.ok && r.why === 'no-board' && /^find-X1$/.test(r.code) && /連不上 Steam 的排行榜.*find-X1/.test(t), { r, t }); }),
  run('mute', async (page) => { const r = await top(page, 'CLEAR_HARD'); ok('when Steam never answers, the wait ends by itself', !r.ok && r.code === 'find-T' && r.ms > 10000 && r.ms < 20000, r); await page.evaluate(() => XIEYI_STEAM.unlock('CRAFT')); }),
  // v0.10.143 第二章的 DLC：沒買 → 開著遊戲時買了（Steam 還在下載，isDlcInstalled 照舊回 false）→ 裝好了 → 點一下就接上，一路不關遊戲（docs/DAILY.md〈二百九十八〉）
  run('dlc', async (page, read) => {
    const see = () => page.evaluate(() => ({ st: XIEYI_DLC.state('ch2'), owned: XIEYI_DLC.owned('ch2'), code: XIEYI_DLC.code('ch2').length > 0, ch2: !!window.CH2, lab: (document.querySelector('#ch2-peek .pk-lab i') || {}).textContent || '' }));
    const till = (re) => page.waitForFunction((r) => new RegExp(r).test((document.querySelector('#ch2-peek .pk-lab i') || {}).textContent || ''), re, { timeout: 15000 }).then(() => true, () => false);
    const a = await see(); await page.evaluate(() => document.getElementById('ch2-peek').click()); await page.waitForTimeout(300);
    ok('the DLC not bought: the corner offers it, and a click opens its store page in the overlay', a.st === 'none' && a.owned === false && !a.ch2 && /在 Steam 取得/.test(a.lab) && /^shop - 481$/m.test(read()), a);
    fs.writeFileSync(dlcFile, 'o'); const t1 = await till('已經買了'), b = await see(); await page.evaluate(() => document.getElementById('ch2-peek').click()); await page.waitForTimeout(300);
    ok('bought while the game runs, still downloading (Steam says “not installed”): the corner says it is yours and stops sending you to the store', t1 && b.st === 'owned' && b.owned === false && !b.ch2 && (read().match(/^shop /gm) || []).length === 1, b);
    fs.mkdirSync(path.join(bare, 'app/ch2')); fs.copyFileSync(path.join(tmp, 'app/ch2/ch2.js'), path.join(bare, 'app/ch2/ch2.js')); fs.writeFileSync(dlcFile, 'i'); const t2 = await till('裝好了'), c = await see();
    await Promise.all([page.waitForEvent('load', { timeout: 20000 }), page.evaluate(() => { setTimeout(() => document.getElementById('ch2-peek').click(), 0); })]); await page.waitForTimeout(500); const d = await see();
    ok('once Steam has installed it, one click loads Chapter Two without closing the game, and the corner is gone', t2 && c.st === 'ready' && !c.ch2 && d.ch2 && d.owned === true && !d.lab, { c, d });
  }, bare, { MOCK_MODE: 'ok', XIEYI_CH2_DLC: '481', MOCK_DLC: dlcFile })]);
} catch (e) { ok('smoke-steam runs through', false, String(e && e.stack || e)); }
fs.rmSync(tmp + '-bare', { recursive: true, force: true }); fs.rmSync(tmp, { recursive: true, force: true });
console.log(checks.join('\n')); const bad = checks.filter(c => c.startsWith('FAIL')).length; console.log('\n' + (checks.length - bad) + '/' + checks.length); process.exit(bad ? 1 : 0);

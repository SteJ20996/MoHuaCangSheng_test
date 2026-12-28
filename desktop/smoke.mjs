// 桌面版的冒煙測試：真的開起 Electron，看遊戲載得起來、能開新島、存檔關掉重開還在；v0.9.43 起另查字型自帶、存檔寫成檔案、exe 的名字與版本。
// 用法：先 npm run copy（或 npm start 一次），Linux 沒螢幕時用 xvfb-run -a node smoke.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
let pw; try { pw = require('playwright-core'); } catch (e) { pw = require('playwright'); }
const electronPath = require('electron');
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'xieyi-desktop-'));
const checks = [], errors = [];
const ok = (name, cond, info) => checks.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined && !cond ? ' ' + JSON.stringify(info) : ''));
const launch = async (steamId, extra) => {   // v0.9.146：steamId 給了就假裝這個 Steam 帳號登入（XIEYI_TEST_STEAMID，只在 Steam 沒開時算數）；v0.9.209：extra 是另外要給殼的環境變數（App ID、載入檢查）
  const exe = process.env.XIEYI_EXE;   // 給了打包好的執行檔就測它，沒給就用 node_modules 裡的 electron 開這個資料夾
  const env = Object.assign({}, process.env, { XIEYI_USERDATA: userData, XIEYI_DOWNLOADS: path.join(userData, 'dl') }); delete env.XIEYI_TEST_STEAMID; delete env.XIEYI_STEAM_APPID; delete env.SteamAppId; delete env.XIEYI_TEST_LIBS; if (steamId) env.XIEYI_TEST_STEAMID = steamId; if (extra) Object.assign(env, extra);   // v0.9.208：「下載」資料夾換成暫存資料夾裡的 dl
  const app = await pw._electron.launch({ executablePath: exe || electronPath, args: exe ? ['--no-sandbox'] : [here, '--no-sandbox'], env });
  const page = await app.firstWindow(); page.on('pageerror', (e) => errors.push(e.message));
  await page.waitForLoadState('load'); await page.waitForTimeout(600); return { app, page };
};
// v0.9.146 存檔照 Steam 帳號分（acct.js，只用 fs）：先不開 Electron 直接試它
{
  const ACCT = require('./acct.js'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'xieyi-acct-')), A = '76561198000000001', B = '76561198000000002';
  const w = (p, t) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t, 'utf8'); };
  try {
    const leg = ACCT.pick(tmp, '');
    ok('saves by Steam account: with nobody ever signed in and Steam off, saves stay in saves/ itself and the default localStorage (v0.9.146)', leg.mode === 'legacy' && leg.dir === path.join(tmp, 'saves') && !leg.partition && !fs.existsSync(path.join(tmp, ACCT.FIRST)), leg);
    w(path.join(tmp, 'saves', 'xieyi.save.v5.sav'), 'old'); w(path.join(tmp, 'saves', 'xieyi.ach.sav'), 'mine');
    w(path.join(tmp, 'saves', A, 'xieyi.ach.sav'), 'cloud'); w(path.join(tmp, 'saves', 'notes.txt'), 'x');   // A 的雲端已經帶來一份成就；不是存檔的檔不動
    const f = ACCT.pick(tmp, A), bak = path.join(tmp, 'saves-backup', A);
    ok('the first account to sign in takes the old saves: moved into saves/<id>/, a clashing cloud file is kept and ours goes to saves-backup/<id>/, other files untouched (v0.9.146)',
      f.mode === 'first' && f.dir === path.join(tmp, 'saves', A) && !f.partition && ACCT.readFirst(tmp) === A && fs.readFileSync(path.join(f.dir, 'xieyi.save.v5.sav'), 'utf8') === 'old' && fs.readFileSync(path.join(f.dir, 'xieyi.ach.sav'), 'utf8') === 'cloud'
      && !fs.existsSync(path.join(tmp, 'saves', 'xieyi.save.v5.sav')) && !fs.existsSync(path.join(tmp, 'saves', 'xieyi.ach.sav')) && fs.existsSync(path.join(tmp, 'saves', 'notes.txt'))
      && fs.existsSync(bak) && fs.readdirSync(bak).some(n => /^xieyi\.ach\..*\.sav$/.test(n) && fs.readFileSync(path.join(bak, n), 'utf8') === 'mine') && f.sweep.moved === 1 && f.sweep.kept === 1, f);
    const o = ACCT.pick(tmp, B);
    ok('another Steam account gets its own folder and its own localStorage partition, and the first account stays the first (v0.9.146)', o.mode === 'other' && o.dir === path.join(tmp, 'saves', B) && o.partition === 'persist:steam-' + B && ACCT.readFirst(tmp) === A, o);
    w(path.join(tmp, 'saves', 'xieyi.slot.sav'), '3');   // 像是舊版的試玩在 Steam 沒開時寫在 saves/ 本身的
    const off = ACCT.pick(tmp, ''), again = ACCT.pick(tmp, A);
    ok('with Steam off the game uses the first slot, the first account\'s folder, and gathers stray files left in saves/ (v0.9.146)', off.mode === 'offline' && off.dir === path.join(tmp, 'saves', A) && !off.partition && fs.existsSync(path.join(tmp, 'saves', A, 'xieyi.slot.sav')) && again.mode === 'first-again' && again.dir === off.dir, { off, again });
    ok('a bad Steam ID is treated as Steam off (v0.9.146)', ACCT.pick(tmp, '../evil').mode === 'offline' && ACCT.pick(tmp, '0').mode === 'offline' && !ACCT.idOk('7656119800000000x'), null);
  } catch (e) { ok('saves by Steam account (acct.js) runs without throwing (v0.9.146)', false, e.message); }
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* ignore */ }
}
// v0.9.42：打包好的 Windows 執行檔要帶著標誌 E 的圖示（scripts/make-icons.mjs 產的 icon.ico，七個尺寸），不是 Electron 的預設圖示
if (process.env.XIEYI_EXE && /\.exe$/i.test(process.env.XIEYI_EXE)) {
  try {
    const ResEdit = require('resedit');
    const res = ResEdit.NtExecutableResource.from(ResEdit.NtExecutable.from(fs.readFileSync(process.env.XIEYI_EXE), { ignoreCert: true }));
    const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
    const sizes = groups.length ? groups[0].icons.map(i => i.width || 256) : [];
    ok('the exe carries the InkWild icon in seven sizes, 16 to 256 (v0.9.42)', sizes.length === 7 && sizes.includes(16) && sizes.includes(256), sizes);
    // v0.9.43：執行檔叫 InkWild、版本號照遊戲的 GAME_VER（原本停在 package.json 的 0.26.0）
    const gv = (/GAME_VER\s*=\s*'v(\d+\.\d+\.\d+)'/.exec(fs.readFileSync(path.join(here, '..', 'src', 'game.js'), 'utf8')) || [])[1];
    const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0], fx = vi.fixedInfo, str = vi.getStringValues({ lang: 1033, codepage: 1200 });
    const fv = [fx.fileVersionMS >>> 16, fx.fileVersionMS & 0xffff, fx.fileVersionLS >>> 16].join('.');
    ok('the exe is InkWild.exe and its version is the game\'s GAME_VER (v0.9.43)', /InkWild\.exe$/i.test(process.env.XIEYI_EXE) && str.OriginalFilename === 'InkWild.exe' && fv === gv && str.FileVersion === gv && str.ProductVersion === gv, { gv, fv, str });
  } catch (e) { ok('the exe carries the InkWild icon in seven sizes, 16 to 256 (v0.9.42)', false, e.message); }
}
// v0.9.155 點「落筆」到遊戲就緒。落筆在點的那一下同步生成整座島，Playwright 的 click 要等頁面回應這一下；
// GitHub 的 Windows 測試機偶爾很慢（2026-11-27 ch1 那一回，打包好的 exe 點了三十秒沒回、同一份開發版與 Linux 都過，重跑也過）。
// 點與等都放寬到四十五秒；逾時就再試一次，再逾時才算失敗。再試之前先看第一下是不是其實已經生效（遊戲已經在、或起始頁已經收起來），
// 是的話只再等、不再點——起始頁收起來以後再點「落筆」只會又一次逾時。
const START_T = 45000;
const startNew = async (page, label) => {
  const within = (p, ms) => Promise.race([p.catch(() => null), new Promise(r => setTimeout(() => r(null), ms))]);   // 頁面卡住時 evaluate 不會自己逾時
  const state = () => within(page.evaluate(() => window.XIEYI && window.XIEYI.game ? 'game'
    : (document.getElementById('start') && !document.getElementById('start').classList.contains('hidden') ? 'start' : 'busy')), START_T);
  for (let i = 0; i < 2; i++) {
    try {
      const st = await state();
      if (st === 'start') await page.click('#btn-new', { timeout: START_T });
      await page.waitForFunction(() => window.XIEYI && window.XIEYI.game, null, { timeout: START_T });
      if (i) console.log('NOTE 落筆 (' + label + ') was ready on the second try');
      return;
    } catch (e) {
      const msg = String(e && e.message || e);
      if (i || !/timeout/i.test(msg)) throw e;
      console.log('NOTE 落筆 (' + label + ') timed out after ' + START_T / 1000 + 's, trying once more: ' + msg.split('\n')[0]);
    }
  }
};
try {
  let { app, page } = await launch();
  const info = await page.evaluate(() => ({ title: document.title, start: !document.getElementById('start').classList.contains('hidden'), help: !!document.getElementById('btn-help'), pad: !!document.getElementById('btn-pad') && typeof window.PAD === 'object', file: location.protocol, cs: document.characterSet }));
  ok('the shell opens the game from a local file with the start page showing', info.file === 'file:' && /墨畫蒼生|InkWild/.test(info.title) && info.start, info);   // v0.9.156 起所有版本剛進遊戲一律繁體（之前 v0.9.86：非中文系統預設英文，CI 的 Windows 是英文系統）
  ok('the page is read as UTF-8 (the single file has no charset of its own; copy-game wraps it, v0.8.5)', info.cs === 'UTF-8', info.cs);
  ok('the start page has 生存之道 and the 手柄 button (v0.9.74 gamepad trial; the v0.15–v0.26 code stays archived)', info.help && info.pad, info);
  const want = process.env.XIEYI_EXPECT;   // v0.9.41：Steam 的兩份（full 正式版、demo 試玩版）要查包進去的是哪一份、沒有測試格
  if (want) { const sv = await page.evaluate(() => window.XIEYI_SERVER || null);
    ok('the packed game is the ' + want + ' build for Steam, with no test slots', !!sv && Array.isArray(sv.test) && !sv.test.length && (want === 'demo' ? sv.name === '試玩' && !!sv.demo : sv.name === '正式服' && !sv.demo), sv); }
  const ud = await app.evaluate(({ app }) => app.getPath('userData'));
  ok('saves go to the userData folder the test asked for', ud === userData, ud);
  // v0.9.43：字型跟著打包（app/fonts），不連 Google Fonts，沒網路也是霞鶩文楷與思源宋體
  const fonts = await page.evaluate(async () => {
    const r = { local: !!document.querySelector('link[data-local-fonts]') };
    try { await document.fonts.ready; r.a = (await document.fonts.load('20px "LXGW WenKai TC"', '墨畫蒼生')).length; r.b = (await document.fonts.load('20px "Noto Serif TC"', '字裡行間')).length; } catch (e) { r.err = String(e); }
    r.okA = document.fonts.check('20px "LXGW WenKai TC"', '墨'); r.okB = document.fonts.check('20px "Noto Serif TC"', '字');
    const names = performance.getEntriesByType('resource').map(x => x.name);
    r.net = names.filter(n => /fonts\.(googleapis|gstatic)\.com/.test(n)); r.links = document.querySelectorAll('link[href*="fonts.googleapis"], link[href*="fonts.gstatic"]').length;
    return r;
  });
  ok('the fonts come with the app: 霞鶩文楷 and 思源宋體 load from app/fonts, nothing from Google Fonts (v0.9.43)', fonts.local && fonts.a > 0 && fonts.b > 0 && fonts.okA && fonts.okB && !fonts.links && !fonts.net.length, fonts);
  await startNew(page, 'first island');
  const seed = await page.evaluate(() => { const g = window.XIEYI.game; g.save(); return g.world.seed; });
  ok('落筆 starts a new island and it can be saved', seed !== undefined, seed);
  { // v0.10.8 第二章另放：正式版（與開發版）的第二章是另一個檔（resources/ch2，Steam 上是 DLC 的 depot），殼給得出才載；試玩版沒有第二章
    const c2 = await page.evaluate(() => ({ ch2: !!window.CH2, bridge: !!window.XIEYI_DLC, owned: window.XIEYI_DLC ? window.XIEYI_DLC.owned('ch2') : 'none', mode: window.XIEYI && XIEYI.game ? XIEYI.game.ch2Mode : '', attached: !!(window.XIEYI && XIEYI.game && XIEYI.game.ch2) }));
    if (want === 'demo') ok('the demo carries no chapter two (v0.10.8)', !c2.ch2 && c2.bridge && c2.mode === 'none' && !c2.attached, c2);
    else ok('chapter two comes as its own file beside the game (resources/ch2 — the DLC depot on Steam) and is loaded; with Steam not running it plays (v0.10.8)', c2.ch2 && c2.bridge && c2.owned === null && c2.mode === 'full' && c2.attached, c2); }
  // v0.9.43：存檔也寫成檔案（userData/saves/鍵.sav，給 Steam Cloud 同步），內容就是 localStorage 那一格
  const saveDir = path.join(userData, 'saves'), sav = (k) => path.join(saveDir, k + '.sav'), read = (k) => fs.existsSync(sav(k)) ? fs.readFileSync(sav(k), 'utf8') : null;
  const ls1 = await page.evaluate(() => ({ on: !!window.XIEYI_DISK_ON, dir: window.XIEYI_DISK && window.XIEYI_DISK.dir(), live: localStorage.getItem('xieyi.live'), one: localStorage.getItem('xieyi.save.v5') }));
  ok('saves are written as files too, one .sav per key in userData/saves, same text as localStorage (v0.9.43, for Steam Cloud)', ls1.on && ls1.dir === saveDir && !!ls1.live && read('xieyi.live') === ls1.live && !!ls1.one && read('xieyi.save.v5') === ls1.one && !fs.existsSync(sav('xieyi.tab.0')), { on: ls1.on, dir: ls1.dir, files: fs.existsSync(saveDir) ? fs.readdirSync(saveDir) : null });
  // v0.9.54 成就：殼給頁面一個 Steam 的橋（沒裝 steamworks.js、沒有 App ID 就什麼都不做）；解鎖記在 xieyi.ach，也寫成 .sav 跟著 Steam Cloud
  const ach = await page.evaluate(() => { const g = window.XIEYI.game, S = window.XIEYI_STEAM; g.ach('CRAFT'); return { api: !!S && typeof S.unlock === 'function' && typeof S.sync === 'function', state: S && S.state(), got: !!window.ACH && window.ACH.has('CRAFT'), ls: localStorage.getItem('xieyi.ach') }; });
  ok('achievements: the page gets a Steam bridge that quietly does nothing without an App ID (steamworks.js is installed since v0.9.209, so it says no-appid, not no-module); an unlock is kept in xieyi.ach and written as a .sav for Steam Cloud (v0.9.54)', ach.api && ach.state === 'no-appid' && ach.got && !!ach.ls && read('xieyi.ach') === ach.ls, { api: ach.api, state: ach.state, got: ach.got });
  // v0.9.104 龍虎榜的 Steam 世界榜：沒裝 steamworks.js（或 koffi）時，橋照樣在、說原因、不擋遊戲
  const lbs = await page.evaluate(async () => { const S = window.XIEYI_STEAM; return { api: typeof S.lbUpload === 'function' && typeof S.lbTop === 'function', state: S.lbState(), top: await S.lbTop('CLEAR_HARD'), bad: await S.lbTop('NOT_A_BOARD') }; });
  ok('Steam world board: the bridge is there, says why it is off (no App ID here; v0.9.209), and refuses unknown board names (v0.9.104)', lbs.api && lbs.state === 'no-appid' && lbs.top && lbs.top.ok === false && lbs.top.why === 'no-appid' && lbs.bad.why === 'bad', lbs);
  const kb = await page.evaluate(async () => { const S = window.XIEYI_STEAM; return { api: typeof S.keyboard === 'function', res: await S.keyboard(0, 10, 10, 200, 30) }; });
  ok('Steam Deck keyboard: the bridge is there and says why it is off (no App ID here; v0.9.209), so the game opens its own on-screen keyboard (v0.9.118)', kb.api && kb.res === 'no-appid', kb);
  // v0.9.184 字級：殼說是不是在 Steam Deck 上（沒設 SteamDeck=1、沒有 steamworks.js 就不是），不是就照網頁版從 100% 起
  const ts = await page.evaluate(() => { const S = window.XIEYI_STEAM; return { api: typeof S.deck === 'function', deck: S.deck(), pref: window.XIEYI_TEXT ? window.XIEYI_TEXT.pref() : null, row: [...document.querySelectorAll('#pause-textsize button')].map(b => b.dataset.fs).join() }; });
  ok('text size: the shell answers whether this is a Steam Deck (no, here), so the words start at 100%; the pause panel has the five sizes 80–130% (v0.9.184; 80% and 90% since v0.9.189)', ts.api && ts.deck === false && ts.pref === 100 && ts.row === '80,90,100,115,130', ts);
  // v0.9.208 匯出存檔、寫生、截圖（接手清單 A3）：殼不跳「另存新檔」，直接存進「下載」資料夾（這裡換成 XIEYI_DOWNLOADS）；中文檔名照留、同名加 (2) 不蓋、怪字換掉、只收 png／json／txt
  const dlDir = path.join(userData, 'dl'), inDl = (n) => path.join(dlDir, n);
  const dl = await page.evaluate(async () => {
    const D = window.XIEYI_DISK, r = { api: !!D && typeof D.saveFile === 'function' };
    if (!r.api) return r;
    r.a = await D.saveFile('墨畫蒼生-截圖-第1日-子時.png', new Uint8Array([137, 80, 78, 71, 1, 2, 3]));
    r.b = await D.saveFile('墨畫蒼生-截圖-第1日-子時.png', new Uint8Array([137, 80, 78, 71, 4, 5, 6]));
    r.c = await D.saveFile('..\\..\\evil:name?.json', '{"x":1}');
    r.d = await D.saveFile('run.exe', new Uint8Array([1]));
    r.shot = await window.XIEYI.game.snapshot(); r.msg = String(window.XIEYI.game.msgText || '');   // 一鍵截圖走遊戲自己的路（Xfer.saveFile）
    return r;
  });
  ok('saving a file goes straight into the Downloads folder with no save dialog: the Chinese name is kept, a second one becomes " (2)", odd characters are replaced, only png/json/txt (v0.9.208)', dl.api && dl.a && dl.a.ok && dl.a.path === inDl('墨畫蒼生-截圖-第1日-子時.png') && fs.existsSync(dl.a.path) && fs.readFileSync(dl.a.path).length === 7
    && dl.b.ok && dl.b.path === inDl('墨畫蒼生-截圖-第1日-子時 (2).png') && dl.c.ok && dl.c.path === inDl('evil_name_.json') && fs.readFileSync(dl.c.path, 'utf8') === '{"x":1}' && !dl.d.ok && dl.d.why === 'type', dl);
  const shots = fs.existsSync(dlDir) ? fs.readdirSync(dlDir).filter(f => /^墨畫蒼生-截圖-第\d+日-.+\.png$/.test(f) && !f.includes('第1日-子時')) : [];
  ok('the one-key screenshot is saved there as a real PNG, and the game says it is in the Downloads folder (v0.9.208)', dl.shot === 'saved' && shots.length === 1 && fs.statSync(inDl(shots[0])).size > 1000 && /「下載」資料夾/.test(dl.msg), { shot: dl.shot, shots, msg: dl.msg });
  await page.evaluate(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['{"k":1}'], { type: 'application/json' })); a.download = '墨畫蒼生-第二格.json'; document.body.appendChild(a); a.click(); a.remove(); });
  // 本機檔案開的頁面，Chromium 不認 <a download> 給的檔名（會叫「download」、沒有副檔名）：殼照類型補 .json、名字改成 InkWild-時間
  const fbFile = () => fs.existsSync(dlDir) ? fs.readdirSync(dlDir).find(f => /\.json$/.test(f) && f !== 'evil_name_.json' && fs.readFileSync(inDl(f), 'utf8') === '{"k":1}') : null;
  let fb = null; for (let i = 0; i < 60 && !fb; i++) { await page.waitForTimeout(100); fb = fbFile(); }
  ok('a plain <a download> left in the page also lands in the Downloads folder without a dialog, as a .json even though a file:// page cannot name it (will-download, v0.9.208)', !!fb && (fb === '墨畫蒼生-第二格.json' || /^InkWild-\d{4}-\d\d-\d\d-\d\d-\d\d-\d\d\.json$/.test(fb)), fs.existsSync(dlDir) ? fs.readdirSync(dlDir) : []);
  // 升級前只在 localStorage 的鍵：拿掉那個檔與「對過」的記號，下回開機要寫回成檔
  await page.evaluate(() => { window.XIEYI_DISK.remove('xieyi.slot'); localStorage.removeItem('xieyi.disk'); });
  await app.close();
  fs.writeFileSync(sav('xieyi.carry'), '42@1:n', 'utf8');   // 像是 Steam Cloud 從別台電腦帶來的檔
  ({ app, page } = await launch());
  const back = await page.evaluate(() => ({ save: !!localStorage.getItem('xieyi.save.v5'), cards: document.getElementById('saves').textContent, carry: localStorage.getItem('xieyi.carry'), slot: localStorage.getItem('xieyi.slot'), mark: localStorage.getItem('xieyi.disk') }));
  ok('after closing and opening again the save is still there', back.save && /島 #|island #/i.test(back.cards), back);
  ok('on start the files win: a file brought in from elsewhere lands in localStorage, and a key only in localStorage is written back as a file (v0.9.43)', back.carry === '42@1:n' && back.slot != null && read('xieyi.slot') === back.slot && back.mark === '1', { back, slotFile: read('xieyi.slot') });
  const rect = await app.evaluate(({ BrowserWindow, screen }) => { const w = BrowserWindow.getAllWindows()[0]; return { b: w.getBounds(), menu: w.isMenuBarVisible(), area: screen.getPrimaryDisplay().workAreaSize }; });
  // 1280×800；螢幕比這小（GitHub 的 Windows 測試機是 1024×768）就由系統縮到可用範圍內
  const fitW = Math.min(1280, rect.area.width), fitH = Math.min(800, rect.area.height);
  ok('a 1280×800 window (or as much of it as the screen holds) without a menu bar', Math.abs(rect.b.width - fitW) <= 16 && Math.abs(rect.b.height - fitH) <= 48 && !rect.menu, rect);
  await app.close();
  // 別台電腦刪掉的存檔（檔案沒了、本機對過）：開機時這裡也刪，不會又被傳回雲端
  fs.rmSync(sav('xieyi.save.v5'), { force: true });
  ({ app, page } = await launch());
  const gone = await page.evaluate(() => ({ one: localStorage.getItem('xieyi.save.v5'), live: !!localStorage.getItem('xieyi.live') }));
  ok('a save deleted on another computer (its file gone) is deleted here too, the rest stays (v0.9.43)', gone.one === null && gone.live && !fs.existsSync(sav('xieyi.save.v5')), gone);
  await app.close();
  // v0.9.77 使用者定（甲）：Steam 版沒有「匯入存檔」鈕；網頁版匯出的 .json 放進 userData/import，開遊戲時讀進第一個空格、寫成 .sav、檔名加 .done
  const inbox = path.join(userData, 'import'); fs.mkdirSync(inbox, { recursive: true });
  fs.writeFileSync(path.join(inbox, '墨畫蒼生-第一格.json'), JSON.stringify({ kind: 'xieyi-save', game: '墨畫蒼生', slot: 1, save: JSON.parse(ls1.one) }), 'utf8');
  ({ app, page } = await launch());
  const imp = await page.evaluate(() => ({ btn: document.getElementById('btn-import').classList.contains('hidden'), hint: document.getElementById('inbox-hint').textContent, one: localStorage.getItem('xieyi.save.v5'), note: document.getElementById('backup-note').textContent, open: typeof window.XIEYI_DISK.inboxOpen === 'function' && !document.getElementById('inbox-open').classList.contains('hidden') }));
  ok('the 存檔 panel has an 打開 import 資料夾 button wired to the shell (not clicked here, so no file manager pops up in CI) (v0.9.78)', imp.open, { open: imp.open });
  ok('the Steam build has no 匯入存檔 button; an exported save dropped in userData/import is read into the first empty slot on start, written as its .sav, and the file renamed .done (v0.9.77)', imp.btn && imp.hint.includes(inbox) && !!imp.one && read('xieyi.save.v5') === imp.one && fs.existsSync(path.join(inbox, '墨畫蒼生-第一格.json.done')) && /讀進了1份存檔|Read 1 save/.test(imp.note), { btn: imp.btn, hint: imp.hint, one: !!imp.one, note: imp.note });
  await app.close();
  // v0.9.146 存檔照 Steam 帳號分（使用者定：Steam 沒開放第一格；舊存檔交給第一個登入的帳號）。XIEYI_TEST_STEAMID 假裝登入
  const A = '76561198000000001', B = '76561198000000002', dirA = path.join(saveDir, A), dirB = path.join(saveDir, B);
  const look = () => page.evaluate(() => ({ dir: window.XIEYI_DISK.dir(), acct: window.XIEYI_DISK.acct(), one: localStorage.getItem('xieyi.save.v5'), ach: !!window.ACH && window.ACH.has('CRAFT'), hint: document.getElementById('inbox-text').textContent }));
  ({ app, page } = await launch(A));
  const a1 = await look();
  ok('the first Steam account to sign in takes the old saves: the .sav files move into saves/<SteamID>/ and the game sees the same saves and achievements (v0.9.146)', a1.acct && a1.acct.mode === 'first' && a1.dir === dirA && a1.one === imp.one && a1.ach && fs.existsSync(path.join(dirA, 'xieyi.save.v5.sav')) && !fs.readdirSync(saveDir).some(n => n.endsWith('.sav')) && JSON.parse(fs.readFileSync(path.join(userData, 'steam-first.json'), 'utf8')).id === A, { acct: a1.acct, dir: a1.dir, one: !!a1.one, ach: a1.ach, root: fs.readdirSync(saveDir) });
  ok('the 存檔 panel says each Steam account has its own saves (v0.9.146)', /各自一份|its own saves|別々/.test(a1.hint), a1.hint);
  await app.close();
  const listA = fs.readdirSync(dirA).sort().join(',');
  ({ app, page } = await launch(B));
  const b1 = await look();
  ok('a second Steam account on the same computer starts clean: no saves and none of the first account\'s achievements (v0.9.146)', b1.acct && b1.acct.mode === 'other' && b1.dir === dirB && b1.one === null && !b1.ach, { acct: b1.acct, dir: b1.dir, one: !!b1.one, ach: b1.ach });
  await startNew(page, 'second Steam account');
  await page.evaluate(() => { const g = window.XIEYI.game; g.save(); g.ach('CRAFT'); });
  ok('the second account\'s saves go to its own folder and leave the first account\'s files alone (v0.9.146)', fs.existsSync(path.join(dirB, 'xieyi.live.sav')) && fs.existsSync(path.join(dirB, 'xieyi.ach.sav')) && fs.readdirSync(dirA).sort().join(',') === listA, { b: fs.readdirSync(dirB), a: fs.readdirSync(dirA) });
  await app.close();
  ({ app, page } = await launch());
  const off = await look();
  ok('with Steam off the game opens the first slot: the first account\'s saves, and the 存檔 panel says so (v0.9.146)', off.acct && off.acct.mode === 'offline' && off.dir === dirA && off.one === imp.one && off.ach && /沒開著|isn’t running|起動していない/.test(off.hint), { acct: off.acct, dir: off.dir, one: !!off.one, hint: off.hint });
  await app.close();
  ({ app, page } = await launch(A));
  const a2 = await look();
  ok('the first account signs in again and finds the same saves (v0.9.146)', a2.acct && a2.acct.mode === 'first-again' && a2.dir === dirA && a2.one === imp.one && a2.ach, { acct: a2.acct, dir: a2.dir });
  await app.close();
} catch (e) { checks.push('CRASH ' + e.message); }
// v0.9.209 裝了 steamworks.js 與 koffi（接手清單 B4）：給了 App ID（480 是 Valve 給開發者試的 Spacewar，這裡只是讓殼去叫 SteamAPI_Init）、Steam 沒開時，
// 橋說 no-steam、遊戲照開；打包進去的原生檔（steamworks.js 的 .node 與 steam_api、koffi 的 .node）載得進來，世界榜要用的函式都找得到
try {
  const { app, page } = await launch(null, { XIEYI_STEAM_APPID: '480', XIEYI_TEST_LIBS: '1', XIEYI_CH2_DLC: '481' });   // v0.10.124：DLC 的 App ID 也給一個（隨便的數）：設定都齊了、只差 Steam 沒開，看擁有權是不是照舊回 null
  const st = await page.evaluate(async () => { const S = window.XIEYI_STEAM, D = window.XIEYI_DLC; return { state: S.state(), lb: S.lbState(), top: await S.lbTop('CLEAR_HARD'), kb: await S.keyboard(0, 10, 10, 200, 30), deck: S.deck(), start: !!document.getElementById('saves'), ch2: !!window.CH2, owned: D ? D.owned('ch2') : 'none' }; });
  ok('with an App ID but Steam not running the bridge says no-steam (steamworks.js loaded and SteamAPI_Init said no), the world board and Steam Deck keyboard say the same, and the start page is there (v0.9.209)', st.state === 'no-steam' && st.lb === 'no-steam' && st.top && st.top.ok === false && st.top.why === 'no-steam' && st.kb === 'no-steam' && st.deck === false && st.start, st);
  // v0.10.124（main）：steamworks.js 真的裝了以後，App ID 與 DLC 的 App ID 都有、只是 Steam 沒開，第二章照樣載得進來、擁有權回 null 不是「沒買」（不加 DRM，〈一百四十五〉）；試玩版照舊沒有第二章
  if (process.env.XIEYI_EXPECT === 'demo') ok('the demo still carries no chapter two with steamworks.js loaded (v0.10.124)', !st.ch2, st);
  else ok('with steamworks.js loaded, both App IDs set and Steam not running, chapter two still loads and ownership says unknown (null), not "not owned" — no DRM (v0.10.124)', st.ch2 && st.owned === null, st);
  const libs = await app.evaluate(({ ipcMain }) => { const e = {}; ipcMain.emit('steam:libs', e); return e.returnValue; });
  ok('the native files are in and load: steamworks.js, koffi 2.16.4, steam_api, the fourteen world-board functions, the overlay question and the three interface accessors (v0.9.209)', !!libs && libs.sw && libs.koffi === '2.16.4' && libs.lib && libs.funcs === 15 && libs.acc === 3 && !libs.why.length, libs);
  await app.close();
} catch (e) { checks.push('CRASH ' + e.message); }
// v0.9.219 離開遊戲與全螢幕：起始頁、暫停面板的鈕走 src/win.js → preload 的 XIEYI_WIN → main.js；全螢幕記在 userData/window.json，下回照樣
try {
  const full = (app) => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen());
  const tilFull = async (app, want) => { for (let i = 0; i < 40; i++) { if (await full(app) === want) return true; await new Promise(r => setTimeout(r, 150)); } return false; };
  const pref = () => { try { return JSON.parse(fs.readFileSync(path.join(userData, 'window.json'), 'utf8')).full; } catch (e) { return null; } };
  const lit = (page, id) => page.evaluate((id) => { const b = document.querySelector('#' + id + ' button.on'); return b ? b.dataset.v : null; }, id);
  const gone = (app) => { const pr = app.process(); return () => Promise.race([pr.exitCode !== null ? Promise.resolve(true) : new Promise(r => pr.once('exit', () => r(true))), new Promise(r => setTimeout(() => r(false), 15000))]); };
  let { app, page } = await launch();
  const w0 = { shown: await page.evaluate(() => ['btn-quit', 'start-full-row', 'pause-quit', 'pause-full-row'].every(id => !document.getElementById(id).classList.contains('hidden'))), full: await full(app), lit: await lit(page, 'start-full'), pref: pref() };
  await page.click('#start-full [data-v="1"]'); w0.on = await tilFull(app, true); w0.litOn = await lit(page, 'start-full'); w0.prefOn = pref();
  ok('the start page has 離開遊戲 and a 全螢幕 switch; 開 makes the window full screen, lights the right half and is remembered in userData/window.json (v0.9.219)', w0.shown && !w0.full && w0.lit === '0' && w0.pref === null && w0.on && w0.litOn === '1' && w0.prefOn === true, w0);
  const left = gone(app); await page.click('#btn-quit').catch(() => { /* 視窗已經關了 */ });
  ok('離開遊戲 on the start page closes the program (v0.9.219)', await left());
  ({ app, page } = await launch());
  const w1 = { full: await tilFull(app, true), lit: await lit(page, 'start-full') };
  await app.evaluate(({ BrowserWindow }) => { const c = BrowserWindow.getAllWindows()[0].webContents; c.sendInputEvent({ type: 'keyDown', keyCode: 'F11' }); c.sendInputEvent({ type: 'keyUp', keyCode: 'F11' }); }); w1.f11 = await tilFull(app, false); await page.waitForTimeout(200); w1.litF11 = await lit(page, 'start-full'); w1.pref = pref();
  ok('the next start opens full screen as left; F11 switches back, and the switch on the page follows (v0.9.219)', w1.full && w1.lit === '1' && w1.f11 && w1.litF11 === '0' && w1.pref === false, w1);
  await page.evaluate(() => localStorage.setItem('xieyi.tut', 'test'));   // 開局不問要不要引路（那句話開著時暫停面板打不開）
  if (await page.evaluate(() => { const b = document.querySelector('#live .live-go'); return !!b && !b.disabled; })) { await page.click('#live .live-go'); await page.waitForFunction(() => window.XIEYI && window.XIEYI.game, null, { timeout: START_T }); }   // 前面玩過：接著那一局
  else await startNew(page, 'quit from the pause panel');
  const w2 = await page.evaluate(async () => { const g = window.XIEYI.game; for (let i = 0; i < 50 && !g.userPaused; i++) { g.togglePause(); if (!g.userPaused) await new Promise(r => setTimeout(r, 200)); } return { seed: g.world.seed, paused: !!g.userPaused }; });
  const left2 = gone(app); await page.click('#pause-quit').catch(() => { /* 視窗已經關了 */ }); w2.closed = await left2();
  ({ app, page } = await launch());
  w2.live = await page.evaluate(() => { const g = localStorage.getItem('xieyi.live') || ''; const b = document.querySelector('#live .live-go'); return { has: g.length > 100, go: !!b && !b.disabled, text: document.getElementById('live').textContent }; });
  ok('離開遊戲 in the pause panel saves this game to 繼續遊戲 and closes the program; the next start can carry on with the same island (v0.9.219)', w2.paused && w2.closed && w2.live.has && w2.live.go && w2.live.text.includes(String(w2.seed)), w2);
  await app.close();
} catch (e) { checks.push('CRASH ' + e.message); }
// v0.9.124：Windows 上 Electron 關了以後，暫存資料夾裡的檔（declarative_performance_observer.db）會再被鎖一下，
// 直接刪會 EBUSY、整支測試在印出結果前就掛了（正式庫 Actions 第 70 次）。刪不掉就重試幾次，還是不行也不算測試失敗。
try { fs.rmSync(userData, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); } catch (e) { console.log('temp dir left behind (' + e.code + '): ' + userData); }
for (const c of checks) console.log(c);
const failed = checks.filter(c => !c.startsWith('PASS')).length;
console.log('failed ' + failed + ' of ' + checks.length); console.log('ERRORS ' + JSON.stringify(errors));
process.exit(failed || errors.length ? 1 : 0);

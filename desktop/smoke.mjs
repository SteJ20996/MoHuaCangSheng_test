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
const launch = async () => {
  const exe = process.env.XIEYI_EXE;   // 給了打包好的執行檔就測它，沒給就用 node_modules 裡的 electron 開這個資料夾
  const app = await pw._electron.launch({ executablePath: exe || electronPath, args: exe ? ['--no-sandbox'] : [here, '--no-sandbox'], env: Object.assign({}, process.env, { XIEYI_USERDATA: userData }) });
  const page = await app.firstWindow(); page.on('pageerror', (e) => errors.push(e.message));
  await page.waitForLoadState('load'); await page.waitForTimeout(600); return { app, page };
};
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
try {
  let { app, page } = await launch();
  const info = await page.evaluate(() => ({ title: document.title, start: !document.getElementById('start').classList.contains('hidden'), help: !!document.getElementById('btn-help'), pad: !!document.getElementById('btn-pad') && typeof window.PAD === 'object', file: location.protocol, cs: document.characterSet }));
  ok('the shell opens the game from a local file with the start page showing', info.file === 'file:' && /墨畫蒼生|InkWild/.test(info.title) && info.start, info);   // v0.9.86：非中文系統預設英文，CI 的 Windows 是英文系統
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
  await page.click('#btn-new'); await page.waitForFunction(() => window.XIEYI && window.XIEYI.game, null, { timeout: 15000 });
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
  ok('achievements: the page gets a Steam bridge that quietly does nothing without steamworks.js; an unlock is kept in xieyi.ach and written as a .sav for Steam Cloud (v0.9.54)', ach.api && ach.state === 'no-module' && ach.got && !!ach.ls && read('xieyi.ach') === ach.ls, { api: ach.api, state: ach.state, got: ach.got });
  // v0.9.104 龍虎榜的 Steam 世界榜：沒裝 steamworks.js（或 koffi）時，橋照樣在、說原因、不擋遊戲
  const lbs = await page.evaluate(async () => { const S = window.XIEYI_STEAM; return { api: typeof S.lbUpload === 'function' && typeof S.lbTop === 'function', state: S.lbState(), top: await S.lbTop('CLEAR_HARD'), bad: await S.lbTop('NOT_A_BOARD') }; });
  ok('Steam world board: the bridge is there, says why it is off without steamworks.js, and refuses unknown board names (v0.9.104)', lbs.api && lbs.state === 'no-module' && lbs.top && lbs.top.ok === false && lbs.top.why === 'no-module' && lbs.bad.why === 'bad', lbs);
  const kb = await page.evaluate(async () => { const S = window.XIEYI_STEAM; return { api: typeof S.keyboard === 'function', res: await S.keyboard(0, 10, 10, 200, 30) }; });
  ok('Steam Deck keyboard: the bridge is there and says why it is off without steamworks.js, so the game opens its own on-screen keyboard (v0.9.118)', kb.api && kb.res === 'no-module', kb);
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
} catch (e) { checks.push('CRASH ' + e.message); }
// v0.9.124：Windows 上 Electron 關了以後，暫存資料夾裡的檔（declarative_performance_observer.db）會再被鎖一下，
// 直接刪會 EBUSY、整支測試在印出結果前就掛了（正式庫 Actions 第 70 次）。刪不掉就重試幾次，還是不行也不算測試失敗。
try { fs.rmSync(userData, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); } catch (e) { console.log('temp dir left behind (' + e.code + '): ' + userData); }
for (const c of checks) console.log(c);
const failed = checks.filter(c => !c.startsWith('PASS')).length;
console.log('failed ' + failed + ' of ' + checks.length); console.log('ERRORS ' + JSON.stringify(errors));
process.exit(failed || errors.length ? 1 : 0);

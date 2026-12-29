// 《墨畫蒼生》桌面版（v0.9.37 前叫《山海有形》）：Electron 的殼。遊戲本身就是 app/index.html（由 dist/xieyi.html 複製過來），殼只管開視窗。
// 手柄支援在 v0.5.8 封存了（archive/gamepad/），現在只有鍵盤與滑鼠。
const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

// 存檔在 localStorage，跟著 userData 走：固定成 ASCII 的資料夾名，以後改產品名也讀得到舊存檔（同 xieyi.* 鍵名不改的道理）
app.setPath('userData', process.env.XIEYI_USERDATA || path.join(app.getPath('appData'), 'xieyi-shanhai'));   // XIEYI_USERDATA：測試用的另一個資料夾

// v0.9.43 存檔也寫成檔案，給 Steam Cloud 同步：userData/saves 裡一個 xieyi.* 鍵一個 .sav 檔（內容就是 localStorage 那一格的原文）。
// 頁面那邊是 src/disk.js：開機時檔案為準讀進 localStorage，之後每寫、每刪一個鍵就跟著寫、刪檔。
// Steamworks 的 Auto-Cloud 設：Windows 根目錄 WinAppDataRoaming、子資料夾 xieyi-shanhai/saves/{64BitSteamID}（v0.9.146 起一個帳號一格）、樣式 *.sav（docs/STEAM-RELEASE.md 5.2）
// v0.9.146 存檔照 Steam 帳號分（使用者定）：saves/<64 位 SteamID>/，子資料夾那一欄改寫 xieyi-shanhai/saves/{64BitSteamID}；誰用哪一格由 acct.js 定（下面 steamInit 之後的 ACCT）
let ACCT = null;
const SAVE_DIR = () => ACCT ? ACCT.dir : path.join(app.getPath('userData'), 'saves');
const BACKUP_DIR = () => ACCT ? ACCT.backup : path.join(app.getPath('userData'), 'saves-backup');   // 第一次對檔時被檔案蓋掉的本機存檔，抄一份在這裡（不同步）
const keyOk = (k) => typeof k === 'string' && k.length <= 64 && /^xieyi\.[A-Za-z0-9._-]+$/.test(k) && !k.includes('..');
const fileOf = (k) => path.join(SAVE_DIR(), k + '.sav');
function writeAtomic(file, text) {   // 先寫暫存檔再改名：寫到一半當機或斷電，留下的不會是半個存檔
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, text, 'utf8');
  fs.renameSync(tmp, file);
}
ipcMain.on('disk:readAll', (e) => {
  const out = {};
  try {
    for (const f of fs.readdirSync(SAVE_DIR())) {
      if (!f.endsWith('.sav')) continue;
      const k = f.slice(0, -4);
      if (keyOk(k)) out[k] = fs.readFileSync(path.join(SAVE_DIR(), f), 'utf8');
    }
  } catch (err) { if (err.code !== 'ENOENT') { e.returnValue = null; return; } }   // 資料夾還沒有＝空的；其他錯就回 null，頁面照舊只用 localStorage
  e.returnValue = out;
});
ipcMain.on('disk:write', (e, k, v) => {
  if (!keyOk(k) || typeof v !== 'string') { e.returnValue = false; return; }
  try { writeAtomic(fileOf(k), v); e.returnValue = true; } catch (err) { e.returnValue = false; }
});
ipcMain.on('disk:remove', (e, k) => {
  if (!keyOk(k)) { e.returnValue = false; return; }
  try { fs.rmSync(fileOf(k), { force: true }); e.returnValue = true; } catch (err) { e.returnValue = false; }
});
ipcMain.on('disk:backup', (e, k, v) => {
  if (!keyOk(k) || typeof v !== 'string') { e.returnValue = false; return; }
  try { writeAtomic(path.join(BACKUP_DIR(), k + '.' + new Date().toISOString().replace(/[:.]/g, '-') + '.sav'), v); e.returnValue = true; } catch (err) { e.returnValue = false; }
});
ipcMain.on('disk:dir', (e) => { e.returnValue = SAVE_DIR(); });
// v0.9.77 使用者定（甲）：Steam 版沒有「匯入存檔」鈕；網頁版匯出的 .json 放進 userData/import，開遊戲時讀進第一個空格（src/game.js 的 boot()），
// 讀進了改名加 .done、讀不了的加 .bad；只認這個資料夾裡的 .json 檔名（不帶路徑），一次最多十六個、一個最大 32MB。這個資料夾不跟 Steam Cloud
const INBOX_DIR = () => path.join(app.getPath('userData'), 'import');
const inboxName = (n) => typeof n === 'string' && n === path.basename(n) && /\.json$/i.test(n) && !n.startsWith('.');
ipcMain.on('disk:inbox', (e) => {
  const out = [];
  try {
    fs.mkdirSync(INBOX_DIR(), { recursive: true });
    for (const f of fs.readdirSync(INBOX_DIR())) {
      if (!inboxName(f)) continue;
      const p = path.join(INBOX_DIR(), f); let st = null; try { st = fs.statSync(p); } catch (err) { continue; }
      if (!st.isFile() || st.size > 32 * 1024 * 1024) continue;
      out.push({ name: f, text: fs.readFileSync(p, 'utf8') }); if (out.length >= 16) break;
    }
  } catch (err) { /* 讀不到就當沒有 */ }
  e.returnValue = out;
});
ipcMain.on('disk:inboxDone', (e, name, tag) => {
  if (!inboxName(name) || (tag !== 'done' && tag !== 'bad')) { e.returnValue = false; return; }
  try { const p = path.join(INBOX_DIR(), name); fs.renameSync(p, p + '.' + tag); e.returnValue = true; } catch (err) { e.returnValue = false; }
});
ipcMain.on('disk:inboxDir', (e) => { try { fs.mkdirSync(INBOX_DIR(), { recursive: true }); } catch (err) { /* ignore */ } e.returnValue = INBOX_DIR(); });
// v0.9.78：「存檔」浮窗的「打開 import 資料夾」——交給系統的檔案總管開；成了回空字串，不成回原因
ipcMain.handle('disk:inboxOpen', async () => { try { fs.mkdirSync(INBOX_DIR(), { recursive: true }); return await shell.openPath(INBOX_DIR()); } catch (err) { return String((err && err.message) || err); } });

// v0.9.208 匯出存檔、寫生、截圖、吐槽存的檔（接手清單 A3；2026-12-10 使用者「好的」）：殼裡不跳「另存新檔」，直接存進「下載」資料夾。
// 為什麼：Electron 沒處理下載時會跳系統的存檔視窗，全螢幕、Steam Deck 上用手柄不好操作，一鍵截圖每按一次就跳一次；網頁版也是存進下載資料夾。
// 頁面跑在沙箱裡、碰不到檔案：src/game.js 的 Xfer.saveFile() 看到 XIEYI_DISK.saveFile 就交給這裡寫，回實際存的路徑，頁面照它說「存在下載資料夾」。
// 檔名只留最後一段、換掉 Windows 不收的字（<>:"/\|?* 與控制字元），中文照留；同名不蓋，加「 (2)」「 (3)」……；只收 png、json、txt，最大 64MB。
// 萬一還有走 <a download> 的，下面 create() 裡的 will-download 也照同樣的規矩直接存進去。XIEYI_DOWNLOADS 只給冒煙測試換資料夾用
const DL_DIR = () => process.env.XIEYI_DOWNLOADS || app.getPath('downloads');
const DL_EXT = /\.(png|json|txt)$/i, DL_MAX = 64 * 1024 * 1024;
const DL_MIME = { 'image/png': '.png', 'application/json': '.json', 'text/plain': '.txt' };
function dlName(n) {
  let s = path.basename(String(n || '').replace(/\\/g, '/')).replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/[. ]+$/, '').trim();
  if (!s || s.startsWith('.')) s = 'InkWild' + s;
  if (s.length > 120) { const ext = path.extname(s); s = s.slice(0, 120 - ext.length) + ext; }
  return s;
}
function dlPath(dir, name) {   // 同名不蓋：「名 (2).副檔名」「名 (3)……」
  const ext = path.extname(name), base = name.slice(0, name.length - ext.length);
  let p = path.join(dir, name);
  for (let i = 2; fs.existsSync(p) && i < 1000; i++) p = path.join(dir, base + ' (' + i + ')' + ext);
  return p;
}
ipcMain.handle('disk:saveFile', async (e, name, data) => {
  const n = dlName(name); if (!DL_EXT.test(n)) return { ok: false, why: 'type' };
  const buf = data instanceof Uint8Array ? Buffer.from(data.buffer, data.byteOffset, data.byteLength) : typeof data === 'string' ? Buffer.from(data, 'utf8') : null;
  if (!buf || buf.length > DL_MAX) return { ok: false, why: 'size' };
  try {
    const dir = DL_DIR(); fs.mkdirSync(dir, { recursive: true });
    const p = dlPath(dir, n), tmp = p + '.part'; fs.writeFileSync(tmp, buf); fs.renameSync(tmp, p);   // 先寫暫存檔再改名：寫到一半不會留下半個檔
    return { ok: true, path: p, dir };
  } catch (err) { return { ok: false, why: String((err && err.code) || 'err') }; }
});

// v0.9.54 成就報給 Steam（使用者定）：用 steamworks.js（npm 套件，帶 Steam 可轉發的 steam_api 函式庫，不是 Steamworks SDK 本身）。
// v0.9.209 起套件裝了（steamworks.js 0.4.0、koffi 2.16.4，接手清單 B4）；還沒拿到 App ID（docs/STEAM-RELEASE.md 5.3 寫怎麼接）：require 不到、找不到 App ID、或 Steam 沒開著，
// 就什麼都不做——遊戲照玩，成就照記在本機（xieyi.ach，跟著 Steam Cloud），下次開著 Steam 進遊戲時一併補報（src/ach.js 的 ACH.sync()）。
// App ID 照這個順序找：XIEYI_STEAM_APPID、Steam 啟動時帶的 SteamAppId、執行檔旁邊的 steam_appid.txt（開發時用；上架的包裡不放）。
let steam = null, steamWhy = 'off';
// v0.9.220 steamworks.js 自己有一個每秒三十次的回呼迴圈（它的 init() 裡用 setInterval 開的），會把「每一個」非同步呼叫的結果取走，不是它發的就丟掉；結果只取得到一次，
// 世界榜（lbApi()，我們自己叫的）就永遠等不到。所以 init 的那一下替它的迴圈包一層：steamHold 大於 0（世界榜正在等回覆）時先停著，等完照舊跑；停著時別的回呼留在佇列裡，不會少。
let steamHold = 0;
function steamOpen(sw, id) {
  const every = global.setInterval; global.setInterval = (fn, ms, ...a) => every(() => { if (!steamHold) fn(...a); }, ms);
  try { return sw.init(id); } finally { global.setInterval = every; }
}
function steamAppId() {
  const env = process.env.XIEYI_STEAM_APPID || process.env.SteamAppId || '';
  if (/^\d+$/.test(env)) return +env;
  try { const t = fs.readFileSync(path.join(path.dirname(process.execPath), 'steam_appid.txt'), 'utf8').trim(); if (/^\d+$/.test(t)) return +t; } catch (e) { /* 沒有就算了 */ }
  return 0;
}
(function steamInit() {
  let sw = null; try { sw = require('steamworks.js'); } catch (e) { steamWhy = 'no-module'; return; }
  const id = steamAppId(); if (!id) { steamWhy = 'no-appid'; return; }
  try { steam = steamOpen(sw, id); steamWhy = 'on'; } catch (e) { steam = null; steamWhy = 'no-steam'; return; }
  try { if (typeof sw.electronEnableSteamOverlay === 'function') sw.electronEnableSteamOverlay(); } catch (e) { /* 沒有覆蓋層也照玩 */ }
})();
// v0.9.146：這一回用哪一格存檔。Steam 開著就照現在登入的帳號；沒開（直接點 exe、沒有 App ID）放第一格＝這台電腦第一個用 Steam 登入的那位（acct.js）。
// XIEYI_TEST_STEAMID 只給冒煙測試用：Steam 沒開時假裝這個帳號登入（Steam 開著時不看它，蓋不掉真的登入）
(function acctInit() {
  let id = '';
  if (steam) { try { id = String(steam.localplayer.getSteamId().steamId64); } catch (e) { id = ''; } }
  else if (process.env.XIEYI_TEST_STEAMID) id = String(process.env.XIEYI_TEST_STEAMID);
  try { ACCT = require('./acct.js').pick(app.getPath('userData'), id); } catch (e) { ACCT = null; }   // 出了錯就照舊用 saves/ 本身與預設那一份 localStorage
})();
ipcMain.on('disk:acct', (e) => { e.returnValue = ACCT ? { mode: ACCT.mode, steam: steamWhy } : { mode: 'legacy', steam: steamWhy }; });   // 給頁面的「存檔」說明用：不給 SteamID 本身
const achOk = (id) => typeof id === 'string' && /^[A-Z0-9_]{1,40}$/.test(id);
const achSet = (id) => { if (!steam || !achOk(id)) return false; try { return steam.achievement.isActivated(id) || steam.achievement.activate(id); } catch (e) { return false; } };
ipcMain.on('steam:ach', (e, id) => { achSet(id); });
ipcMain.on('steam:sync', (e, ids) => { if (Array.isArray(ids)) for (const id of ids.slice(0, 200)) achSet(id); });
ipcMain.on('steam:state', (e) => { e.returnValue = steamWhy; });
// v0.10.8 第二章（Steam 上是 DLC，docs/DAILY.md〈一百四十五〉〈一百六十〉）：程式另放在 asar 外的 resources/ch2/ch2.js（開發時是 desktop/app/ch2/ch2.js），
// 沒裝那個 depot 就沒有這個檔，頁面就照舊只有地上。每次開遊戲問一次 Steam 有沒有這個 DLC（isDlcInstalled）：Steam 說沒有就不給；
// Steam 沒開、還沒有 DLC 的 App ID、沒裝 steamworks.js，回 null（不加 DRM：檔案在就給玩，〈一百四十五〉）。DLC 的 App ID 照這個順序找：
// XIEYI_CH2_DLC、執行檔旁邊的 ch2_dlc_appid.txt（開發時用）、CH2_DLC_APPID（上架前在 Steamworks 開好 DLC 後填進來）。
const CH2_DLC_APPID = 0;
function ch2DlcId() {
  const env = process.env.XIEYI_CH2_DLC || ''; if (/^\d+$/.test(env)) return +env;
  try { const t = fs.readFileSync(path.join(path.dirname(process.execPath), 'ch2_dlc_appid.txt'), 'utf8').trim(); if (/^\d+$/.test(t)) return +t; } catch (e) { /* 沒有就算了 */ }
  return CH2_DLC_APPID;
}
const ch2File = () => app.isPackaged ? path.join(process.resourcesPath, 'ch2', 'ch2.js') : path.join(__dirname, 'app', 'ch2', 'ch2.js');
ipcMain.on('dlc:code', (e, name) => { let code = ''; if (name === 'ch2') { try { code = fs.readFileSync(ch2File(), 'utf8'); } catch (er) { code = ''; } } e.returnValue = code; });
// v0.10.128 第二章的預告（src/peek.js，docs/DAILY.md〈二百八十六〉）：頁面要知道 DLC 的 App ID 填了沒（填了才有商店頁可開），點了開 DLC 的商店頁——
// Steam 接上時開 Steam 的覆蓋層（steamworks.js 的 overlay.activateToStore；electronEnableSteamOverlay 在上面開過），沒接上時叫 Steam 用戶端開 steam://store/<App ID>。
// 回 'overlay'／'client'／'no-id'／'fail'。覆蓋層被玩家在 Steam 設定裡關掉時 activateToStore 不報錯也不開——等拿到 App ID 那天實測（STEAM-RELEASE 的 E2、E5）
ipcMain.on('dlc:id', (e, name) => { e.returnValue = name === 'ch2' ? ch2DlcId() : 0; });
ipcMain.on('steam:store', (e, name) => {
  const id = name === 'ch2' ? ch2DlcId() : 0; let r = 'no-id';
  if (id) {
    if (steam) { try { steam.overlay.activateToStore(id, 0); r = 'overlay'; } catch (er) { r = ''; } }
    if (r !== 'overlay') { try { shell.openExternal('steam://store/' + id); r = 'client'; } catch (er) { r = 'fail'; } }
  }
  e.returnValue = r;
});
ipcMain.on('steam:dlc', (e, name) => {
  let r = null; const id = name === 'ch2' ? ch2DlcId() : 0;
  if (steam && id) { try { r = !!steam.apps.isDlcInstalled(id); } catch (er) { r = null; } }
  e.returnValue = r;
});
// v0.10.143 買了沒、裝好沒（src/peek.js，docs/DAILY.md〈二百九十八〉）：isDlcInstalled 要「擁有而且裝好了」才回 true（Valve 的 ISteamApps 頁），買了、Steam 還在下載時也是 false，
// 分不出沒買的人；買了沒另問 isSubscribedApp（Valve 的 DLC 說明頁寫的就是它）。
// 回 'ready'（裝好、檔也在，重新載入頁面就接得上）／'owned'（買了、還沒裝好）／'none'（沒買）／''（Steam 沒接上、還沒有 App ID、問不到）
ipcMain.on('dlc:state', (e, name) => {
  let r = ''; const id = name === 'ch2' ? ch2DlcId() : 0;
  if (steam && id) { try { r = steam.apps.isDlcInstalled(id) ? (fs.existsSync(ch2File()) ? 'ready' : 'owned') : steam.apps.isSubscribedApp(id) ? 'owned' : 'none'; } catch (er) { r = ''; } }
  e.returnValue = r;
});
// v0.9.184 字級：Steam Deck 上沒選過時預設大一號（src/textsize.js）。Steam 在 Deck 上會設 SteamDeck=1（全螢幕也照它，見下）；Steam 開著時另問 steamworks.js 的 utils.isSteamRunningOnSteamDeck()
ipcMain.on('steam:deck', (e) => {
  let d = process.env.SteamDeck === '1';
  if (!d && steam) { try { const u = steam.utils; d = !!(u && typeof u.isSteamRunningOnSteamDeck === 'function' && u.isSteamRunningOnSteamDeck()); } catch (err) { d = false; } }
  e.returnValue = d;
});
// v0.9.81 英文介面：玩家在 Steam 替這款遊戲選的語言（steamworks.js 的 apps.currentGameLanguage()，例如 english、tchinese）；Steam 沒開或讀不到就回空字串，src/en.js 改看系統語言
// v0.9.118 手柄打字（Steam Deck 認證要的）：在 Steam Deck 上叫 Steam 的浮動鍵盤（steamworks.js 的 utils.showFloatingGamepadTextInput），打的字直接進遊戲裡的文字框，中日文也打得了。
// 只在 Deck 上叫：電腦上不在大螢幕模式時它可能回「叫出來了」卻什麼也沒有；叫不出來就回原因，遊戲改開自己的螢幕鍵盤（src/pad.js 的 kbOpenOwn()）
ipcMain.handle('steam:kb', async (e, mode, x, y, w, h) => {
  if (!steam) return steamWhy;
  const u = steam.utils; if (!u || typeof u.showFloatingGamepadTextInput !== 'function') return 'no-fn';
  try { if (typeof u.isSteamRunningOnSteamDeck === 'function' && !u.isSteamRunningOnSteamDeck()) return 'not-deck'; } catch (err) { return 'not-deck'; }
  const n = (v) => Math.max(0, Math.min(16384, Math.round(Number(v) || 0)));
  try { return (await u.showFloatingGamepadTextInput(Math.max(0, Math.min(3, Number(mode) | 0)), n(x), n(y), n(w), n(h))) ? 'ok' : 'no-show'; } catch (err) { return 'err'; }
});
ipcMain.on('steam:lang', (e) => { let l = ''; try { if (steam && steam.apps && typeof steam.apps.currentGameLanguage === 'function') l = String(steam.apps.currentGameLanguage() || ''); } catch (err) { l = ''; } e.returnValue = l.slice(0, 40); });

// v0.9.104 龍虎榜的 Steam 世界榜（使用者定：「就是要的 steam 世界榜」）。steamworks.js 0.4.0 的 JS 介面沒有排行榜，但它帶的 steam_api 函式庫有
// （flat API：SteamAPI_ISteamUserStats_FindOrCreateLeaderboard／UploadLeaderboardScore／DownloadLeaderboardEntries……，用 nm 查過 linux64 那份），
// 這裡用 koffi（npm 套件，免編譯的 FFI）直接叫同一個函式庫——steamworks.js 已經初始化過 Steam，這裡不另外初始化，只是多用幾個函式。
// 非同步的結果（找榜、上傳、下載）用 ISteamUtils 的 IsAPICallCompleted／GetAPICallResult 輪詢，等的時候 steamworks.js 的回呼迴圈停著（steamHold，v0.9.220）；八百毫秒還查不到，另外自己跑回呼佇列（ManualDispatch，pump()）取，兩條路哪一條拿到都算；回呼結構的位移照 Steam 的對齊：Windows 8 位元組、Linux／macOS 4 位元組。
// 四個榜 CLEAR_STORY／EASY／NORMAL／HARD（src/lhb.js 的 BOARDS），照用時升冪（越快越前）、顯示成毫秒、上傳 KeepBest（只留各人最快的一次）。
// 沒裝 koffi 或 steamworks.js、沒有 App ID、Steam 沒開、找不到函式，都只回原因（lbWhy），遊戲照玩、本機的榜照記；拿到 App ID 後要實測，步驟在 docs/STEAM-RELEASE.md 5.3a。
// v0.9.209 裝了 steamworks.js 與 koffi（接手清單 B4）：函式庫的位置與世界榜要用的函式抽出來，lbApi() 與桌面冒煙測試的載入檢查共用
function steamLibPath() {   // steamworks.js 帶的 steam_api；打包後在 app.asar.unpacked 裡（pack.mjs 把原生檔放在 asar 外面）
  const dir = path.dirname(require.resolve('steamworks.js/package.json')).replace(/app\.asar([\\/])/, 'app.asar.unpacked$1');
  const file = process.platform === 'win32' ? 'dist/win64/steam_api64.dll' : process.platform === 'darwin' ? 'dist/osx/libsteam_api.dylib' : 'dist/linux64/libsteam_api.so';
  return path.join(dir, file);
}
const lbFuncs = (L, friends) => ({   // 只宣告、不呼叫：符號找不到就丟錯（steamworks.js 0.4.0 帶的 flat API，Windows、Linux 兩份函式庫都用匯出表對過）
  find: L.func('uint64_t SteamAPI_ISteamUserStats_FindOrCreateLeaderboard(void *self, const char *name, int sort, int display)'),
  up: L.func('uint64_t SteamAPI_ISteamUserStats_UploadLeaderboardScore(void *self, uint64_t board, int method, int32_t score, void *details, int count)'),
  down: L.func('uint64_t SteamAPI_ISteamUserStats_DownloadLeaderboardEntries(void *self, uint64_t board, int request, int start, int end)'),
  entry: L.func('bool SteamAPI_ISteamUserStats_GetDownloadedLeaderboardEntry(void *self, uint64_t entries, int index, void *entry, void *details, int max)'),
  done: L.func('bool SteamAPI_ISteamUtils_IsAPICallCompleted(void *self, uint64_t call, void *failed)'),
  result: L.func('bool SteamAPI_ISteamUtils_GetAPICallResult(void *self, uint64_t call, void *buf, int size, int expected, void *failed)'),
  name: friends ? L.func('const char *SteamAPI_ISteamFriends_GetFriendPersonaName(void *self, uint64_t id)') : null,
  reason: L.func('int SteamAPI_ISteamUtils_GetAPICallFailureReason(void *self, uint64_t call)'),
  pipe: L.func('int SteamAPI_GetHSteamPipe()'),
  frame: L.func('void SteamAPI_ManualDispatch_RunFrame(int pipe)'),
  next: L.func('bool SteamAPI_ManualDispatch_GetNextCallback(int pipe, void *msg)'),
  free: L.func('void SteamAPI_ManualDispatch_FreeLastCallback(int pipe)'),
  taken: L.func('bool SteamAPI_ManualDispatch_GetAPICallResult(int pipe, uint64_t call, void *buf, int size, int expected, void *failed)'),
  ask: friends ? L.func('bool SteamAPI_ISteamFriends_RequestUserInformation(void *self, uint64_t id, bool nameOnly)') : null
});
const LB_NAME = /^CLEAR_(STORY|EASY|NORMAL|HARD)$/;
let lb = null, lbTried = false, lbWhy = 'off';
function lbApi() {
  if (lb || lbTried) return lb;
  if (!steam) { lbWhy = steamWhy; return null; }
  lbTried = true;
  let koffi = null; try { koffi = require('koffi'); } catch (e) { lbWhy = 'no-koffi'; return null; }
  try {
    const L = koffi.load(steamLibPath());
    const acc = (names) => { for (const n of names) { try { const f = L.func('void *' + n + '()'); return f(); } catch (e) { /* 換下一個版本號 */ } } return null; };
    const us = acc(['SteamAPI_SteamUserStats_v013', 'SteamAPI_SteamUserStats_v012', 'SteamAPI_SteamUserStats_v011']);
    const ut = acc(['SteamAPI_SteamUtils_v010', 'SteamAPI_SteamUtils_v009']);
    const fr = acc(['SteamAPI_SteamFriends_v017', 'SteamAPI_SteamFriends_v016', 'SteamAPI_SteamFriends_v015']);
    if (!us || !ut) { lbWhy = 'no-api'; return null; }
    const f = lbFuncs(L, !!fr);
    const W = process.platform === 'win32';
    const CB = { find: { id: 1104, size: W ? 16 : 12 }, down: { id: 1105, size: W ? 24 : 20 }, up: { id: 1106, size: W ? 32 : 28 } };   // k_iSteamUserStatsCallbacks 1100 + 4／5／6
    const ENTRY = W ? 32 : 28, DET = 8;   // LeaderboardEntry_t：uint64 SteamID、int32 名次、int32 分數、int32 細目數、uint64 UGC
    const big = (v) => typeof v === 'bigint' ? v : BigInt(v || 0);
    const waits = new Map(), MSG = Buffer.alloc(32);   // 正在等的呼叫：handle → { cb, take }
    const pump = () => {   // 備援：照 steamworks.js 的做法跑一次回呼佇列，是我們等的就取走，別的放過（CallbackMsg_t：int32 使用者、int32 哪一種、指標、大小；703 是 SteamAPICallCompleted_t，開頭是 uint64 handle）
      const pipe = f.pipe(); f.frame(pipe);
      for (let i = 0; i < 200 && f.next(pipe, MSG); i++) {
        try { if (MSG.readInt32LE(4) === 703) { const id = big(koffi.decode(koffi.decode(MSG, 8, 'void *'), 'uint64_t')), w = waits.get(id); if (w) w.take((buf, bad) => f.taken(pipe, id, buf, w.cb.size, w.cb.id, bad)); } } finally { f.free(pipe); }
      }
    };
    let code = '';   // 上一次為什麼不成，給畫面上的代碼：T 等不到、X＋數字是 Steam 說失敗（GetAPICallFailureReason）、N 沒有這個榜
    const wait = (call, cb, at, ms = 15000) => new Promise((ok) => {   // 等一個非同步呼叫，成了回結果的位元組，不成回 null
      const id = big(call); if (!id) { code = at + '-0'; ok(null); return; }
      const t0 = Date.now(), flag = Buffer.alloc(1); let over = false; steamHold++;
      const end = (buf, why) => { if (over) return; over = true; steamHold--; waits.delete(id); if (!buf) code = at + '-' + why; ok(buf); };
      const why = () => { let n = ''; try { n = f.reason(ut, id); } catch (e) { /* 問不到就只寫 X */ } return 'X' + n; };
      const take = (get) => { const buf = Buffer.alloc(cb.size), bad = Buffer.alloc(1); if (get(buf, bad)) end(bad[0] ? null : buf, bad[0] ? why() : ''); };
      waits.set(id, { cb, take });
      const tick = () => {
        if (over) return;
        try {
          flag[0] = 0; if (f.done(ut, call, flag)) { if (flag[0]) { end(null, why()); return; } take((buf, bad) => f.result(ut, call, buf, cb.size, cb.id, bad)); }
          if (!over && Date.now() - t0 > 800) pump();
        } catch (e) { end(null, 'E'); }
        if (over) return; if (Date.now() - t0 > ms) end(null, 'T'); else setTimeout(tick, 50);
      };
      tick();
    });
    const boards = {};
    const board = async (name) => {   // 找榜（沒有就建：照用時升冪、顯示毫秒）
      if (boards[name]) return boards[name];
      const r = await wait(f.find(us, name, 1, 3), CB.find, 'find'); if (!r) return null; if (!r[8]) { code = 'find-N'; return null; }
      const h = r.readBigUInt64LE(0); if (!h) { code = 'find-N'; return null; } boards[name] = h; return h;
    };
    let myId = ''; try { myId = String(steam.localplayer.getSteamId().steamId64); } catch (e) { myId = ''; }
    const who = (id) => { if (!f.name) return ''; let n = ''; try { n = String(f.name(fr, id) || ''); } catch (e) { n = ''; } if (!n || n === '[unknown]') { try { f.ask(fr, id, true); } catch (e) { /* 等下回 */ } return ''; } return n.slice(0, 40); };
    const rows = async (h, req, a, b) => {
      const r = await wait(f.down(us, h, req, a, b), CB.down, 'list'); if (!r) return null;
      const entries = r.readBigUInt64LE(8), n = Math.min(50, r.readInt32LE(16)), out = [];
      for (let i = 0; i < n; i++) {
        const e = Buffer.alloc(ENTRY), d = Buffer.alloc(4 * DET); let ok = false; try { ok = f.entry(us, entries, i, e, d, DET); } catch (err) { ok = false; } if (!ok) continue;
        const id = e.readBigUInt64LE(0), nd = Math.min(DET, Math.max(0, e.readInt32LE(16))), det = []; for (let k = 0; k < nd; k++) det.push(d.readInt32LE(4 * k));
        out.push({ rank: e.readInt32LE(8), ms: e.readInt32LE(12), det, name: who(id), me: !!myId && String(id) === myId });
      }
      return out;
    };
    lb = {
      async upload(name, ms, det) { const h = await board(name); if (!h) return false; const a = Int32Array.from(det.slice(0, DET)); const r = await wait(f.up(us, h, 1, ms | 0, a, a.length), CB.up, 'up'); return !!(r && r[0]); },
      async top(name) { const h = await board(name); if (!h) return { ok: false, why: 'no-board', code }; const top = await rows(h, 0, 1, 10); if (!top) return { ok: false, why: 'timeout', code }; const near = (await rows(h, 1, -2, 2)) || []; return { ok: true, top, near }; }
    };
    lbWhy = 'on'; return lb;
  } catch (e) { lb = null; lbWhy = 'no-lib'; return null; }
}
const lbDet = (d) => Array.isArray(d) ? d.slice(0, 8).map(x => (x | 0)) : [];
ipcMain.on('steam:lbUp', (e, name, ms, det) => { if (typeof name !== 'string' || !LB_NAME.test(name) || !(ms > 0)) return; const api = lbApi(); if (api) api.upload(name, Math.min(2147483647, Math.round(ms)), lbDet(det)).catch(() => { /* 沒報成，下回開遊戲 LHB.sync() 再報 */ }); });
ipcMain.handle('steam:lbTop', async (e, name) => { if (typeof name !== 'string' || !LB_NAME.test(name)) return { ok: false, why: 'bad' }; const api = lbApi(); if (!api) return { ok: false, why: lbWhy }; try { return await api.top(name); } catch (err) { return { ok: false, why: 'error' }; } });
ipcMain.on('steam:lbState', (e) => { lbApi(); e.returnValue = lb ? 'on' : lbWhy; });
// v0.9.209 桌面冒煙測試用（XIEYI_TEST_LIBS=1 才開）：Steam 沒開也量得到打包進去的原生檔載不載得進來——steamworks.js、koffi、steam_api，
// 世界榜的函式與三個介面的存取函式都宣告一次（只找符號、不呼叫；Steam 沒初始化時呼叫存取函式沒有意義）
if (process.env.XIEYI_TEST_LIBS === '1') ipcMain.on('steam:libs', (e) => {
  const r = { sw: false, koffi: '', lib: false, funcs: 0, acc: 0, why: [] };
  try { require('steamworks.js'); r.sw = true; } catch (err) { r.why.push('steamworks.js: ' + err.message); }
  try {
    const koffi = require('koffi'); r.koffi = String(koffi.version || '');
    const L = koffi.load(steamLibPath()); r.lib = true;
    r.funcs = Object.values(lbFuncs(L, true)).filter(x => typeof x === 'function').length;
    r.acc = ['SteamAPI_SteamUserStats_v012', 'SteamAPI_SteamUtils_v010', 'SteamAPI_SteamFriends_v017'].filter(n => { try { L.func('void *' + n + '()'); return true; } catch (err) { return false; } }).length;
  } catch (err) { r.why.push('koffi/steam_api: ' + err.message); }
  e.returnValue = r;
});

// 同時只開一個：兩個視窗共用一份 localStorage 會互相蓋存檔
if (!app.requestSingleInstanceLock()) app.quit();

// Steam Deck（Steam 會設 SteamDeck=1）或帶 --fullscreen 啟動就全螢幕；F11 隨時切換。
// v0.9.219：上回自己切成全螢幕的，這回照樣——記在 userData/window.json（只跟這台電腦走，不在同步的 saves 裡）
const WIN_FILE = () => path.join(app.getPath('userData'), 'window.json');
const winPref = () => { try { return JSON.parse(fs.readFileSync(WIN_FILE(), 'utf8')) || {}; } catch (e) { return {}; } };
const wantFull = () => process.argv.includes('--fullscreen') || process.env.SteamDeck === '1' || winPref().full === true;
let win = null;
// v0.9.219 全螢幕與離開遊戲：頁面上的鈕（src/win.js）跟 F11 走同一條路
function setFull(on) { if (!win || win.isDestroyed()) return; win.setFullScreen(!!on); try { fs.writeFileSync(WIN_FILE(), JSON.stringify({ full: !!on })); } catch (e) { /* 記不住就算了，下回照視窗開 */ } }
const tellFull = (on) => { if (win && !win.isDestroyed()) win.webContents.send('win:full', !!on); };
ipcMain.on('win:isFull', (e) => { e.returnValue = !!win && !win.isDestroyed() && win.isFullScreen(); });
ipcMain.on('win:setFull', (e, on) => setFull(on === true));
ipcMain.on('win:quit', () => app.quit());   // 頁面自己先存好才叫；關視窗時 beforeunload 會再存一次

// 視窗圖示（v0.9.42；v0.9.45 起是五行的「水」）：scripts/make-icons.mjs 產的 icon.png；Windows 執行檔的圖示是打包時 --icon=icon.ico 寫進去的
function create() {
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 960, minHeight: 600,
    backgroundColor: '#efe5cf', title: '墨畫蒼生', icon: path.join(__dirname, 'icon.png'), show: false, fullscreen: wantFull(), autoHideMenuBar: true,
    // v0.9.146：第一個登入的帳號（與 Steam 沒開時）用預設那一份 localStorage，別的帳號各用自己的分區，成就、存檔不會串到別人那裡
    webPreferences: Object.assign({ contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') }, ACCT && ACCT.partition ? { partition: ACCT.partition } : {})
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.webContents.on('before-input-event', (ev, input) => {
    if (input.type === 'keyDown' && input.key === 'F11' && !input.isAutoRepeat) { setFull(!win.isFullScreen()); ev.preventDefault(); }
  });
  win.on('enter-full-screen', () => tellFull(true)); win.on('leave-full-screen', () => tellFull(false));
  // 頁裡的外部連結交給系統瀏覽器，不在遊戲視窗裡開；mailto（吐槽的「寫信」，v0.9.39）交給系統的郵件程式
  const outside = (url) => /^(https?|mailto):/.test(url);
  win.webContents.setWindowOpenHandler(({ url }) => { if (outside(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (ev, url) => { if (!url.startsWith('file:')) { ev.preventDefault(); if (outside(url)) shell.openExternal(url); } });
  // v0.9.208 頁裡萬一還有 <a download>：不跳存檔視窗，照上面 disk:saveFile 的規矩直接存進「下載」資料夾（設不成就照 Electron 預設）。
  // 從本機檔案開的頁面（file://），Chromium 不認 <a download> 給的檔名，檔案會叫「download」、沒有副檔名：照檔案的類型補副檔名、名字改成 InkWild-時間
  win.webContents.session.on('will-download', (ev, item) => {
    try {
      let n = dlName(item.getFilename());
      if (!path.extname(n)) { const ext = DL_MIME[String(item.getMimeType() || '').split(';')[0].trim().toLowerCase()] || ''; if (n === 'download' || n === 'InkWild') n = 'InkWild-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'); n += ext; }
      const dir = DL_DIR(); fs.mkdirSync(dir, { recursive: true }); item.setSavePath(dlPath(dir, n));
    } catch (err) { /* 照預設 */ }
  });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());

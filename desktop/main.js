// 《墨畫蒼生》桌面版（v0.9.37 前叫《山海有形》）：Electron 的殼。遊戲本身就是 app/index.html（由 dist/xieyi.html 複製過來），殼只管開視窗。
// 手柄支援在 v0.5.8 封存了（archive/gamepad/），現在只有鍵盤與滑鼠。
const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

// 存檔在 localStorage，跟著 userData 走：固定成 ASCII 的資料夾名，以後改產品名也讀得到舊存檔（同 xieyi.* 鍵名不改的道理）
app.setPath('userData', process.env.XIEYI_USERDATA || path.join(app.getPath('appData'), 'xieyi-shanhai'));   // XIEYI_USERDATA：測試用的另一個資料夾

// v0.9.43 存檔也寫成檔案，給 Steam Cloud 同步：userData/saves 裡一個 xieyi.* 鍵一個 .sav 檔（內容就是 localStorage 那一格的原文）。
// 頁面那邊是 src/disk.js：開機時檔案為準讀進 localStorage，之後每寫、每刪一個鍵就跟著寫、刪檔。
// Steamworks 的 Auto-Cloud 設：Windows 根目錄 WinAppDataRoaming、子資料夾 xieyi-shanhai/saves、樣式 *.sav（docs/STEAM-RELEASE.md 5.2）
const SAVE_DIR = () => path.join(app.getPath('userData'), 'saves');
const BACKUP_DIR = () => path.join(app.getPath('userData'), 'saves-backup');   // 第一次對檔時被檔案蓋掉的本機存檔，抄一份在這裡（不同步）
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

// v0.9.54 成就報給 Steam（使用者定）：用 steamworks.js（npm 套件，帶 Steam 可轉發的 steam_api 函式庫，不是 Steamworks SDK 本身）。
// 現在還沒拿到 App ID、套件也還沒裝（docs/STEAM-RELEASE.md 5.3 寫怎麼接）：require 不到、找不到 App ID、或 Steam 沒開著，
// 就什麼都不做——遊戲照玩，成就照記在本機（xieyi.ach，跟著 Steam Cloud），下次開著 Steam 進遊戲時一併補報（src/ach.js 的 ACH.sync()）。
// App ID 照這個順序找：XIEYI_STEAM_APPID、Steam 啟動時帶的 SteamAppId、執行檔旁邊的 steam_appid.txt（開發時用；上架的包裡不放）。
let steam = null, steamWhy = 'off';
function steamAppId() {
  const env = process.env.XIEYI_STEAM_APPID || process.env.SteamAppId || '';
  if (/^\d+$/.test(env)) return +env;
  try { const t = fs.readFileSync(path.join(path.dirname(process.execPath), 'steam_appid.txt'), 'utf8').trim(); if (/^\d+$/.test(t)) return +t; } catch (e) { /* 沒有就算了 */ }
  return 0;
}
(function steamInit() {
  let sw = null; try { sw = require('steamworks.js'); } catch (e) { steamWhy = 'no-module'; return; }
  const id = steamAppId(); if (!id) { steamWhy = 'no-appid'; return; }
  try { steam = sw.init(id); steamWhy = 'on'; } catch (e) { steam = null; steamWhy = 'no-steam'; return; }
  try { if (typeof sw.electronEnableSteamOverlay === 'function') sw.electronEnableSteamOverlay(); } catch (e) { /* 沒有覆蓋層也照玩 */ }
})();
const achOk = (id) => typeof id === 'string' && /^[A-Z0-9_]{1,40}$/.test(id);
const achSet = (id) => { if (!steam || !achOk(id)) return false; try { return steam.achievement.isActivated(id) || steam.achievement.activate(id); } catch (e) { return false; } };
ipcMain.on('steam:ach', (e, id) => { achSet(id); });
ipcMain.on('steam:sync', (e, ids) => { if (Array.isArray(ids)) for (const id of ids.slice(0, 200)) achSet(id); });
ipcMain.on('steam:state', (e) => { e.returnValue = steamWhy; });
// v0.9.81 英文介面：玩家在 Steam 替這款遊戲選的語言（steamworks.js 的 apps.currentGameLanguage()，例如 english、tchinese）；Steam 沒開或讀不到就回空字串，src/en.js 改看系統語言
ipcMain.on('steam:lang', (e) => { let l = ''; try { if (steam && steam.apps && typeof steam.apps.currentGameLanguage === 'function') l = String(steam.apps.currentGameLanguage() || ''); } catch (err) { l = ''; } e.returnValue = l.slice(0, 40); });

// 同時只開一個：兩個視窗共用一份 localStorage 會互相蓋存檔
if (!app.requestSingleInstanceLock()) app.quit();

// Steam Deck（Steam 會設 SteamDeck=1）或帶 --fullscreen 啟動就全螢幕；F11 隨時切換
const wantFull = process.argv.includes('--fullscreen') || process.env.SteamDeck === '1';
let win = null;

// 視窗圖示（v0.9.42；v0.9.45 起是五行的「水」）：scripts/make-icons.mjs 產的 icon.png；Windows 執行檔的圖示是打包時 --icon=icon.ico 寫進去的
function create() {
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 960, minHeight: 600,
    backgroundColor: '#efe5cf', title: '墨畫蒼生', icon: path.join(__dirname, 'icon.png'), show: false, fullscreen: wantFull, autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.webContents.on('before-input-event', (ev, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); ev.preventDefault(); }
  });
  // 頁裡的外部連結交給系統瀏覽器，不在遊戲視窗裡開；mailto（吐槽的「寫信」，v0.9.39）交給系統的郵件程式
  const outside = (url) => /^(https?|mailto):/.test(url);
  win.webContents.setWindowOpenHandler(({ url }) => { if (outside(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (ev, url) => { if (!url.startsWith('file:')) { ev.preventDefault(); if (outside(url)) shell.openExternal(url); } });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());

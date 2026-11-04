// 《墨畫蒼生》桌面版（v0.9.37 前叫《山海有形》）：Electron 的殼。遊戲本身就是 app/index.html（由 dist/xieyi.html 複製過來），殼只管開視窗。
// 手柄支援在 v0.5.8 封存了（archive/gamepad/），現在只有鍵盤與滑鼠。
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

// 存檔在 localStorage，跟著 userData 走：固定成 ASCII 的資料夾名，以後改產品名也讀得到舊存檔（同 xieyi.* 鍵名不改的道理）
app.setPath('userData', process.env.XIEYI_USERDATA || path.join(app.getPath('appData'), 'xieyi-shanhai'));   // XIEYI_USERDATA：測試用的另一個資料夾

// 同時只開一個：兩個視窗共用一份 localStorage 會互相蓋存檔
if (!app.requestSingleInstanceLock()) app.quit();

// Steam Deck（Steam 會設 SteamDeck=1）或帶 --fullscreen 啟動就全螢幕；F11 隨時切換
const wantFull = process.argv.includes('--fullscreen') || process.env.SteamDeck === '1';
let win = null;

// 視窗圖示（v0.9.42）：標誌 E「山鷹離峰」，scripts/make-icons.mjs 產的 icon.png；Windows 執行檔的圖示是打包時 --icon=icon.ico 寫進去的
function create() {
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 960, minHeight: 600,
    backgroundColor: '#efe5cf', title: '墨畫蒼生', icon: path.join(__dirname, 'icon.png'), show: false, fullscreen: wantFull, autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false }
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

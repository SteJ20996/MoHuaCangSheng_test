// v0.9.43 給遊戲頁的存檔資料夾介面（src/disk.js 用）：一個 xieyi.* 鍵一個檔，放在 userData/saves，Steam Cloud 同步這個資料夾。
// 頁面跑在沙箱裡、碰不到檔案；這裡只開幾個固定的動作（v0.9.77 多了 import 資料夾的三個），真正讀寫檔的是 main.js（同步的 IPC，存檔流程不必改成非同步）。
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('XIEYI_DISK', {
  readAll: () => ipcRenderer.sendSync('disk:readAll'),
  write: (k, v) => ipcRenderer.sendSync('disk:write', String(k), String(v)),
  remove: (k) => ipcRenderer.sendSync('disk:remove', String(k)),
  backup: (k, v) => ipcRenderer.sendSync('disk:backup', String(k), String(v)),
  dir: () => ipcRenderer.sendSync('disk:dir'),
  // v0.9.77：import 資料夾（Steam 版沒有匯入鈕，網頁版匯出的檔放這裡）
  inbox: () => ipcRenderer.sendSync('disk:inbox'),
  inboxDone: (name, tag) => ipcRenderer.sendSync('disk:inboxDone', String(name), String(tag)),
  inboxDir: () => ipcRenderer.sendSync('disk:inboxDir'),
  inboxOpen: () => ipcRenderer.invoke('disk:inboxOpen')   // v0.9.78：用檔案總管打開 import 資料夾，回 Promise（空字串＝開了）
});

// v0.9.54 成就報給 Steam：src/ach.js 解鎖時叫 unlock、開遊戲時叫 sync；真正跟 Steam 說話的是 main.js（沒裝 steamworks.js、沒有 App ID、Steam 沒開都是什麼也不做）
contextBridge.exposeInMainWorld('XIEYI_STEAM', {
  unlock: (id) => ipcRenderer.send('steam:ach', String(id)),
  sync: (ids) => ipcRenderer.send('steam:sync', Array.isArray(ids) ? ids.map(String) : []),
  state: () => ipcRenderer.sendSync('steam:state'),
  lang: () => { try { return String(ipcRenderer.sendSync('steam:lang') || ''); } catch (e) { return ''; } }   // v0.9.81：Steam 的遊戲語言（english、tchinese、schinese……），src/en.js 用來猜預設語言
});

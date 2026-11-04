// v0.9.43 給遊戲頁的存檔資料夾介面（src/disk.js 用）：一個 xieyi.* 鍵一個檔，放在 userData/saves，Steam Cloud 同步這個資料夾。
// 頁面跑在沙箱裡、碰不到檔案；這裡只開五個固定的動作，真正讀寫檔的是 main.js（同步的 IPC，存檔流程不必改成非同步）。
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('XIEYI_DISK', {
  readAll: () => ipcRenderer.sendSync('disk:readAll'),
  write: (k, v) => ipcRenderer.sendSync('disk:write', String(k), String(v)),
  remove: (k) => ipcRenderer.sendSync('disk:remove', String(k)),
  backup: (k, v) => ipcRenderer.sendSync('disk:backup', String(k), String(v)),
  dir: () => ipcRenderer.sendSync('disk:dir')
});

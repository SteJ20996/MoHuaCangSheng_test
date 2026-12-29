// v0.9.43 給遊戲頁的存檔資料夾介面（src/disk.js 用）：一個 xieyi.* 鍵一個檔，放在 userData/saves，Steam Cloud 同步這個資料夾。
// 頁面跑在沙箱裡、碰不到檔案；這裡只開幾個固定的動作（v0.9.77 多了 import 資料夾的三個），真正讀寫檔的是 main.js（同步的 IPC，存檔流程不必改成非同步）。
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('XIEYI_DISK', {
  readAll: () => ipcRenderer.sendSync('disk:readAll'),
  write: (k, v) => ipcRenderer.sendSync('disk:write', String(k), String(v)),
  remove: (k) => ipcRenderer.sendSync('disk:remove', String(k)),
  backup: (k, v) => ipcRenderer.sendSync('disk:backup', String(k), String(v)),
  dir: () => ipcRenderer.sendSync('disk:dir'),
  acct: () => { try { return ipcRenderer.sendSync('disk:acct') || null; } catch (e) { return null; } },   // v0.9.146：這一回的存檔是哪一格（mode：first／first-again／other／offline／legacy）
  // v0.9.77：import 資料夾（Steam 版沒有匯入鈕，網頁版匯出的檔放這裡）
  inbox: () => ipcRenderer.sendSync('disk:inbox'),
  inboxDone: (name, tag) => ipcRenderer.sendSync('disk:inboxDone', String(name), String(tag)),
  inboxDir: () => ipcRenderer.sendSync('disk:inboxDir'),
  inboxOpen: () => ipcRenderer.invoke('disk:inboxOpen'),   // v0.9.78：用檔案總管打開 import 資料夾，回 Promise（空字串＝開了）
  saveFile: (name, bytes) => ipcRenderer.invoke('disk:saveFile', String(name), bytes instanceof Uint8Array ? bytes : String(bytes))   // v0.9.208：匯出、寫生、截圖直接存進「下載」資料夾，回 Promise：{ ok, path, dir } 或 { ok: false, why }
});

// v0.9.54 成就報給 Steam：src/ach.js 解鎖時叫 unlock、開遊戲時叫 sync；真正跟 Steam 說話的是 main.js（沒裝 steamworks.js、沒有 App ID、Steam 沒開都是什麼也不做）
contextBridge.exposeInMainWorld('XIEYI_STEAM', {
  unlock: (id) => ipcRenderer.send('steam:ach', String(id)),
  sync: (ids) => ipcRenderer.send('steam:sync', Array.isArray(ids) ? ids.map(String) : []),
  state: () => ipcRenderer.sendSync('steam:state'),
  deck: () => { try { return !!ipcRenderer.sendSync('steam:deck'); } catch (e) { return false; } },   // v0.9.184 字級：是不是在 Steam Deck 上（src/textsize.js 沒選過時照它挑預設）
  lang: () => { try { return String(ipcRenderer.sendSync('steam:lang') || ''); } catch (e) { return ''; } },   // v0.9.81：Steam 的遊戲語言（english、tchinese、schinese……），src/en.js 用來猜預設語言
  // v0.9.104 龍虎榜的 Steam 世界榜（src/lhb.js）：報一局（榜名、毫秒、細目：第幾日、服、獨力、島號）、讀前十名與自己附近、看接上了沒
  lbUpload: (name, ms, det) => ipcRenderer.send('steam:lbUp', String(name), Number(ms) || 0, Array.isArray(det) ? det.slice(0, 8).map(x => Number(x) | 0) : []),
  lbTop: (name) => ipcRenderer.invoke('steam:lbTop', String(name)),
  lbState: () => { try { return String(ipcRenderer.sendSync('steam:lbState') || ''); } catch (e) { return ''; } },
  keyboard: (mode, x, y, w, h) => ipcRenderer.invoke('steam:kb', Number(mode) || 0, Number(x) || 0, Number(y) || 0, Number(w) || 0, Number(h) || 0),   // v0.9.118：Steam Deck 的浮動鍵盤（回 ok 或叫不出來的原因）
});

// v0.10.8 第二章（Steam 上是 DLC）：code('ch2') 回第二章的程式（沒裝那個 depot 就是空字串），owned('ch2') 回 Steam 說有沒有（true／false；Steam 沒開、沒有 App ID 是 null）
contextBridge.exposeInMainWorld('XIEYI_DLC', {
  code: (n) => { try { return String(ipcRenderer.sendSync('dlc:code', String(n)) || ''); } catch (e) { return ''; } },
  owned: (n) => { try { const r = ipcRenderer.sendSync('steam:dlc', String(n)); return r === true || r === false ? r : null; } catch (e) { return null; } },
  // v0.10.128 第二章的預告（src/peek.js）：id('ch2') 回 DLC 的 App ID（還沒填是 0）；store('ch2') 開 DLC 的商店頁，回 overlay／client／no-id／fail
  id: (n) => { try { return Number(ipcRenderer.sendSync('dlc:id', String(n))) || 0; } catch (e) { return 0; } },
  store: (n) => { try { return String(ipcRenderer.sendSync('steam:store', String(n)) || ''); } catch (e) { return 'fail'; } },
  // v0.10.143 state('ch2')：ready（裝好了）／owned（買了、Steam 還沒裝好）／none（沒買）／空字串（問不到）——owned() 分不出後兩種
  state: (n) => { try { return String(ipcRenderer.sendSync('dlc:state', String(n)) || ''); } catch (e) { return ''; } },
});

// v0.9.219 視窗：全螢幕開關與離開遊戲（src/win.js）。網頁版沒有 window.XIEYI_WIN，兩顆鈕都不出現
contextBridge.exposeInMainWorld('XIEYI_WIN', {
  isFull: () => { try { return !!ipcRenderer.sendSync('win:isFull'); } catch (e) { return false; } },
  setFull: (on) => ipcRenderer.send('win:setFull', on === true),
  onFull: (fn) => { ipcRenderer.on('win:full', (e, on) => { try { fn(!!on); } catch (err) { /* ignore */ } }); },
  quit: () => ipcRenderer.send('win:quit')
});

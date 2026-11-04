// v0.9.43 桌面版把存檔寫成檔案（給 Steam Cloud 同步）。網頁版沒有 window.XIEYI_DISK，這個檔什麼都不做。
// 遊戲照舊讀寫 localStorage；這裡在最前面載入，做兩件事：
//   1. 開機時把存檔資料夾（Electron 的 userData/saves，desktop/main.js）裡的檔讀進 localStorage——檔案為準，
//      Steam Cloud 從別台電腦帶來的存檔就是這樣進來的；
//   2. 之後 localStorage 每寫、每刪一個 xieyi.* 鍵，就跟著寫、刪那個檔（一個鍵一個檔，原文照存）。
// 第一次在這台電腦用這一版（localStorage 還沒有 xieyi.disk 記號）：只有 localStorage 有的鍵（升級前的存檔）寫成檔案；
// 兩邊都有而內容不同的，以檔案為準，localStorage 那份先抄一份到 saves-backup（不同步）再蓋掉。
// 之後（有記號了）：檔案裡沒有、localStorage 有的鍵，是別台電腦刪掉的，這裡也刪，免得刪掉的存檔又被傳回雲端。
(function () {
  'use strict';
  const D = window.XIEYI_DISK;
  if (!D || typeof D.readAll !== 'function') return;
  const MARK = 'xieyi.disk';   // 這個 localStorage 已經跟存檔資料夾對過一次的記號（只記在本機，不寫成檔）
  // 要寫成檔的鍵：xieyi.* 裡，分頁鎖（xieyi.tab.N）、換難度的接著玩（xieyi.resume）、上面那個記號除外
  const keep = (k) => typeof k === 'string' && /^xieyi\.[A-Za-z0-9._-]+$/.test(k) && !/^xieyi\.(tab|resume|disk)(\.|$)/.test(k);
  let ls = null; try { ls = window.localStorage; } catch (e) { ls = null; }
  if (!ls) return;
  let files = null; try { files = D.readAll(); } catch (e) { files = null; }
  if (!files || typeof files !== 'object') return;   // 讀不到資料夾就照舊只用 localStorage，不冒險刪任何東西
  let first = true; try { first = !ls.getItem(MARK); } catch (e) { /* ignore */ }
  const local = [];
  for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (keep(k)) local.push(k); }
  try {
    for (const k of Object.keys(files)) {
      if (!keep(k) || typeof files[k] !== 'string') continue;
      const mine = ls.getItem(k);
      if (mine === files[k]) continue;
      if (first && mine != null) { try { D.backup(k, mine); } catch (e) { /* ignore */ } }
      ls.setItem(k, files[k]);
    }
    for (const k of local) {
      if (Object.prototype.hasOwnProperty.call(files, k)) continue;
      if (first) D.write(k, ls.getItem(k));   // 升級前的存檔：寫成檔
      else ls.removeItem(k);                  // 別台電腦刪掉的：這裡也刪
    }
    ls.setItem(MARK, '1');
  } catch (e) { /* localStorage 滿了之類：下面照樣接上寫檔，存檔失敗的提醒由遊戲自己的 saveFail() 處理 */ }
  // 之後每寫、每刪都跟著寫檔。寫不進去就丟錯，讓遊戲的存檔流程照「存不進去」處理（跳提醒），不默默只存一半
  const P = Storage.prototype, set = P.setItem, rem = P.removeItem;
  P.setItem = function (k, v) {
    set.call(this, k, v);
    if (this === ls && keep(String(k)) && !D.write(String(k), String(v))) throw new Error('存檔寫不進檔案：' + k);
  };
  P.removeItem = function (k) {
    rem.call(this, k);
    if (this === ls && keep(String(k))) { try { D.remove(String(k)); } catch (e) { /* ignore */ } }
  };
  window.XIEYI_DISK_ON = true;   // 給冒煙測試與起始頁看：這一份的存檔有寫成檔
})();

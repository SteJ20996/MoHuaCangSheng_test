// v0.9.43 桌面版把存檔寫成檔案（給 Steam Cloud 同步）。網頁版沒有 window.XIEYI_DISK，這個檔什麼都不做。
// 遊戲照舊讀寫 localStorage；這裡在最前面載入，做兩件事：
//   1. 開機時把存檔資料夾（Electron 的 userData/saves，desktop/main.js）裡的檔讀進 localStorage——檔案為準，
//      Steam Cloud 從別台電腦帶來的存檔就是這樣進來的；
//   2. 之後 localStorage 每寫、每刪一個 xieyi.* 鍵，就跟著寫、刪那個檔（一個鍵一個檔，原文照存）。
// 第一次在這台電腦用這一版（localStorage 還沒有 xieyi.disk 記號）：只有 localStorage 有的鍵（升級前的存檔）寫成檔案；
// 兩邊都有而內容不同的，以檔案為準，localStorage 那份先抄一份到 saves-backup（不同步）再蓋掉。
// 之後（有記號了）：檔案裡沒有、localStorage 有的鍵，是別台電腦刪掉的，這裡也刪，免得刪掉的存檔又被傳回雲端。
// v0.9.62 自查（存讀的極端測試）：讀不到資料夾的那一回拿掉記號、說一聲，下次讀得到時照第一次對（原本記號留著，下次檔案為準，
// 那一回玩的進度被舊檔蓋掉、存到的格被當成別處刪的刪掉）；第一次對檔有一個寫不進去就不寫記號；兩邊都有而內容不同時，
// 存檔照存檔時刻（savedAt）比，本機的比較新就留本機的、寫回檔案（檔案那份抄到 saves-backup）；成就紀錄兩邊併起來。
// v0.9.131 審查報告第 4 項（模擬磁碟故障重現）：寫檔失敗時 localStorage 已經寫進去、檔案沒有，下次開機（已對過檔）把它當成「別台電腦刪掉的」也刪了；
// 刪檔失敗則吞掉，下次開機檔案還在又讀回來。現在寫不進去的鍵記在 xieyi.disk.pend、刪不掉的記在 xieyi.disk.gone（連刪之前那份的存檔時刻），
// 開機對檔時：pend 裡的照本機那份補寫成檔、不刪；gone 裡的再刪一次、不讀回來（檔案比刪的那份新——別台電腦後來又存了——才照讀）。兩個記號都不寫成檔、不上雲。
(function () {
  'use strict';
  const D = window.XIEYI_DISK;
  if (!D || typeof D.readAll !== 'function') return;
  const MARK = 'xieyi.disk';   // 這個 localStorage 已經跟存檔資料夾對過一次的記號（只記在本機，不寫成檔）
  const PEND = 'xieyi.disk.pend', GONE = 'xieyi.disk.gone';   // v0.9.131：寫檔失敗的鍵〔鍵…〕、刪檔失敗的鍵 { 鍵: 刪之前的存檔時刻 }
  // 要寫成檔的鍵：xieyi.* 裡，分頁鎖（xieyi.tab.N）、換難度的接著玩（xieyi.resume）、上面那個記號除外
  const keep = (k) => typeof k === 'string' && /^xieyi\.[A-Za-z0-9._-]+$/.test(k) && !/^xieyi\.(tab|resume|disk)(\.|$)/.test(k);
  let ls = null; try { ls = window.localStorage; } catch (e) { ls = null; }
  if (!ls) return;
  let files = null; try { files = D.readAll(); } catch (e) { files = null; }
  if (!files || typeof files !== 'object') {   // 讀不到資料夾就照舊只用 localStorage，不冒險刪任何東西；拿掉記號，下次照第一次對檔（v0.9.62）
    try { ls.removeItem(MARK); } catch (e) { /* ignore */ }
    window.XIEYI_DISK_FAIL = true; return;
  }
  let bad = false;
  const put = (k, v) => { let ok = false; try { ok = !!D.write(k, v); } catch (e) { ok = false; } if (!ok) bad = true; };
  const stamp = (v) => { try { const o = JSON.parse(v); return o && typeof o === 'object' && isFinite(+o.savedAt) ? +o.savedAt : 0; } catch (e) { return 0; } };
  // v0.9.142 輕封：成就、龍虎榜兩份各有一道封（照 util.js 的 U.seal 抄一份，這裡比它先載入）。併之前先驗：封對不上的那一邊整份記成改過（成就 edited、龍虎榜 x），併好再封上。
  // v0.9.143 成就改成一條一封（ach.js 驗），這裡只併；龍虎榜照舊整份封（刪掉一局的時鐘也要看得出來）
  const sealH = (str) => { let h1 = 0xdeadbeef ^ 41, h2 = 0x41c6ce57 ^ 41; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'); };
  const SEAL_A = 'xieyi-ach-seal-1', SEAL_L = 'xieyi-lhb-seal-1';
  const sealOf = (o, salt) => { const c = Object.assign({}, o); delete c.seal; return sealH(salt + JSON.stringify(c)); };
  const sealBad = (o, salt) => !!o && typeof o === 'object' && typeof o.seal === 'string' && o.seal !== sealOf(o, salt);
  const stripped = (o) => !!o && typeof o === 'object' && typeof o.seal !== 'string' && Array.isArray(o.runs) && o.runs.some(e => { const m = e && /^v?(\d+)\.(\d+)\.(\d+)/.exec(String(e.ver || '')); return !!m && (+m[1] >= 1 || +m[2] > 10 || (+m[2] === 10 && +m[3] >= 27) || (+m[2] === 9 && +m[3] >= 142)); });   // v0.9.143 龍虎榜：有 v0.9.142（main 是 v0.10.27）以後記的局卻沒有封＝封被拿掉了（照 src/lhb.js 的 vet()）
  const achMerge = (a, b) => { try { const x = JSON.parse(a), y = JSON.parse(b); if (!x || !y || typeof x.got !== 'object' || typeof y.got !== 'object' || !x.got || !y.got) return null;
    for (const o of [x, y]) if (sealBad(o, SEAL_A)) for (const k of Object.keys(o.got)) if (o.got[k] && typeof o.got[k] === 'object' && typeof o.got[k].k !== 'string') o.got[k].edited = 1;   // 整份的封（v0.9.142）對不上：那一份裡沒有自己封的條目記改過
    return JSON.stringify({ v: 1, got: Object.assign({}, y.got, x.got) }); } catch (e) { return null; } };   // v0.9.143：成就改成一條一封（src/ach.js 讀進來時一條一條驗、封），這裡只併、不再整份封
  const lhbMerge = (a, b) => {   // 龍虎榜（v0.9.103）：同一局（gid）取先記下的那一回，照用時排、每一榜留前十；每局的時鐘取大的。照 src/lhb.js 的 merge()，這裡先載入、還叫不到它
    try {
      const x = JSON.parse(a), y = JSON.parse(b); if (!x || !y || typeof x !== 'object' || typeof y !== 'object') return null;
      for (const o of [x, y]) if ((sealBad(o, SEAL_L) || stripped(o)) && Array.isArray(o.runs)) for (const e of o.runs) if (e && typeof e === 'object') e.x = 1;   // v0.9.142；v0.9.143 封被拿掉也算
      const by = new Map(); for (const e of [].concat(Array.isArray(x.runs) ? x.runs : [], Array.isArray(y.runs) ? y.runs : [])) { if (!e || typeof e.gid !== 'string' || !(+e.t > 0)) continue; const o = by.get(e.gid); if (!o || (+e.at || 0) < (+o.at || 0)) by.set(e.gid, e); }
      const clk = Object.assign({}, x.clk && typeof x.clk === 'object' ? x.clk : {}); const yc = y.clk && typeof y.clk === 'object' ? y.clk : {};
      for (const g of Object.keys(yc)) if (Array.isArray(yc[g]) && (!Array.isArray(clk[g]) || +yc[g][0] > +clk[g][0])) clk[g] = yc[g];
      const all = [...by.values()].sort((p, q) => p.t - q.t || (p.at || 0) - (q.at || 0)), runs = []; for (const d of ['story', 'easy', 'normal', 'hard']) runs.push(...all.filter(e => (e.d || 'hard') === d).slice(0, 10));   // v0.9.104：四個難度各一榜、各留前十
      const m = { v: 1, runs, clk }; m.seal = sealOf(m, SEAL_L); return JSON.stringify(m);
    } catch (e) { return null; }
  };
  const rd = (k, d) => { try { const v = JSON.parse(ls.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };
  const wr = (k, v, empty) => { try { if (empty) ls.removeItem(k); else ls.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };   // 這時 setItem 還沒換成會寫檔的那一個
  const pend = new Set((Array.isArray(rd(PEND, [])) ? rd(PEND, []) : []).filter(k => typeof k === 'string')), gone = rd(GONE, {});
  let first = true; try { first = !ls.getItem(MARK); } catch (e) { /* ignore */ }
  const local = [];
  for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (keep(k)) local.push(k); }
  try {
    for (const k of Object.keys(files)) {
      if (!keep(k) || typeof files[k] !== 'string') continue;
      if (Object.prototype.hasOwnProperty.call(gone, k)) {   // v0.9.131：上回刪不掉的檔：再刪一次，不讀回來（除非檔案比刪的那份新）
        if (stamp(files[k]) > (+gone[k] || 0)) { delete gone[k]; }
        else { let ok = false; try { ok = !!D.remove(k); } catch (e) { ok = false; } if (ok) delete gone[k]; continue; }
      }
      const mine = ls.getItem(k);
      if (mine === files[k]) { pend.delete(k); continue; }
      if (mine != null) {
        if (k === 'xieyi.ach') { const m = achMerge(files[k], mine); if (m) { ls.setItem(k, m); if (m !== files[k]) put(k, m); continue; } }   // 成就：兩邊拿到的都算
        if (k === 'xieyi.lhb') { const m = lhbMerge(files[k], mine); if (m) { ls.setItem(k, m); if (m !== files[k]) put(k, m); continue; } }   // 龍虎榜（v0.9.103）：兩邊上的榜都算、時鐘取大的
        const a = stamp(mine), b = stamp(files[k]);
        if (a > b || (pend.has(k) && a >= b)) { try { D.backup(k, files[k]); } catch (e) { /* ignore */ } put(k, mine); continue; }   // 本機這份比較新（上回寫檔沒寫成）：留本機的；v0.9.131 記在 pend 的（寫檔失敗過）時刻一樣也留本機的
        if (first || a) { try { D.backup(k, mine); } catch (e) { /* ignore */ } }
      }
      ls.setItem(k, files[k]);
    }
    for (const k of local) {
      if (Object.prototype.hasOwnProperty.call(files, k)) continue;
      if (first || pend.has(k)) put(k, ls.getItem(k));   // 升級前的存檔、v0.9.131 上回寫檔失敗的：寫成檔
      else ls.removeItem(k);              // 別台電腦刪掉的：這裡也刪
    }
    if (bad) { ls.removeItem(MARK); window.XIEYI_DISK_FAIL = true; }   // 有寫不進去的：不寫記號，下次再對一次（v0.9.62）
    else ls.setItem(MARK, '1');
    if (!bad) pend.clear();   // 這一回都寫成了
    wr(PEND, [...pend], !pend.size); wr(GONE, gone, !Object.keys(gone).length);
  } catch (e) { /* localStorage 滿了之類：下面照樣接上寫檔，存檔失敗的提醒由遊戲自己的 saveFail() 處理 */ }
  // 之後每寫、每刪都跟著寫檔。寫不進去就丟錯，讓遊戲的存檔流程照「存不進去」處理（跳提醒），不默默只存一半
  const P = Storage.prototype, set = P.setItem, rem = P.removeItem;
  const note = (key, list) => { try { if (!list || (Array.isArray(list) ? !list.length : !Object.keys(list).length)) rem.call(ls, key); else set.call(ls, key, JSON.stringify(list)); } catch (e) { /* ignore */ } };
  P.setItem = function (k, v) {
    set.call(this, k, v);
    if (this !== ls || !keep(String(k))) return;
    let ok = false; try { ok = !!D.write(String(k), String(v)); } catch (e) { ok = false; }
    if (ok) { if (pend.delete(String(k))) note(PEND, [...pend]); if (Object.prototype.hasOwnProperty.call(gone, String(k))) { delete gone[String(k)]; note(GONE, gone); } return; }
    pend.add(String(k)); note(PEND, [...pend]);   // v0.9.131：記下來，下次開機補寫，不當成別處刪的
    throw new Error((window.tr ? tr('存檔寫不進檔案：', 'Could not write the save file: ', 'セーブをファイルに書けない：') : '存檔寫不進檔案：') + k);
  };
  P.removeItem = function (k) {
    const old = this === ls && keep(String(k)) ? this.getItem(k) : null;
    rem.call(this, k);
    if (this !== ls || !keep(String(k))) return;
    if (pend.delete(String(k))) note(PEND, [...pend]);
    let ok = false; try { ok = !!D.remove(String(k)); } catch (e) { ok = false; }
    if (!ok) { gone[String(k)] = old == null ? 0 : stamp(old); note(GONE, gone); }   // v0.9.131：記下來，下次開機再刪、不讀回來
    else if (Object.prototype.hasOwnProperty.call(gone, String(k))) { delete gone[String(k)]; note(GONE, gone); }
  };
  window.XIEYI_DISK_ON = true;   // 給冒煙測試與起始頁看：這一份的存檔有寫成檔
})();

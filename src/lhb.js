// v0.9.103 龍虎榜（使用者定：「計算宗師難度下，最快通關（擊敗共工的那一刻截止）紀錄時間」）。
// 跟成就一樣跟著人、不跟著局：存在 localStorage 的 xieyi.lhb，桌面版由 disk.js 寫成檔、跟著 Steam Cloud（兩邊不同時照 merge() 併）。
//   runs：上榜的局（一局只記一回：gid 認局），照用時排，只留前 MAX 名；
//   clk ：每一局計過的最長用時（gid → [息, 記下的時刻]），讀回早一點的存檔時鐘不倒轉（Game 的 load() 取兩者大的）。
// 用時是「世界在走的時間」：暫停、開著介面、說話視窗、倒下的畫面都不算；睡過去的夜不算（一覺是一瞬）。計時寫在 game.js 的 frameStep()。
// Steam 的全球排行榜：steamworks.js 0.4.0 的 JS 介面沒有 leaderboards（只有底下的 steam_api 有），要接得另找綁定，見 docs/STEAM-RELEASE.md。
(function () {
  'use strict';
  const KEY = 'xieyi.lhb', MAX = 10, CLK_MAX = 24;
  const blank = () => ({ v: 1, runs: [], clk: {} });
  const num = (x) => isFinite(+x) && x !== null && x !== '' ? +x : 0;
  const clean = (o) => {   // 讀進來的照型別收：壞掉的、別人改過的都不讓它弄壞起始頁
    const r = blank(); if (!o || typeof o !== 'object') return r;
    if (Array.isArray(o.runs)) for (const e of o.runs) {
      if (!e || typeof e !== 'object' || typeof e.gid !== 'string' || !(num(e.t) > 0)) continue;
      r.runs.push({ gid: e.gid.slice(0, 40), seed: num(e.seed) | 0, t: Math.round(num(e.t) * 10000) / 10000, day: Math.max(1, num(e.day) | 0), at: num(e.at), ver: typeof e.ver === 'string' ? e.ver.slice(0, 16).replace(/[<>&"]/g, '') : '', gold: e.gold ? 1 : 0, solo: e.solo ? 1 : 0 });
    }
    if (o.clk && typeof o.clk === 'object') for (const g of Object.keys(o.clk)) { const c = o.clk[g]; if (Array.isArray(c) && num(c[0]) > 0) r.clk[g.slice(0, 40)] = [num(c[0]), num(c[1])]; }
    return r;
  };
  const sort = (runs) => runs.sort((a, b) => a.t - b.t || a.at - b.at);
  const read = () => { try { return clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { return blank(); } };
  const write = (d) => {   // 寫前先跟 localStorage 裡的併（別的分頁剛寫過的不蓋掉）
    try {
      const m = merge(read(), d), keepG = new Set(m.runs.map(e => e.gid));
      const loose = Object.keys(m.clk).filter(g => !keepG.has(g)).sort((a, b) => m.clk[b][1] - m.clk[a][1]);
      for (const g of loose.slice(CLK_MAX)) delete m.clk[g];   // 沒上榜的局只留最近的二十四局
      localStorage.setItem(KEY, JSON.stringify(m)); return true;
    } catch (e) { return false; }
  };
  const merge = (a, b) => {   // 兩份併起來：同一局取先記下的那一回、時鐘取大的
    const x = clean(a), y = clean(b), by = new Map();
    for (const e of x.runs.concat(y.runs)) { const o = by.get(e.gid); if (!o || e.at < o.at || (e.at === o.at && e.t < o.t)) by.set(e.gid, e); }
    const clk = Object.assign({}, x.clk);
    for (const g of Object.keys(y.clk)) if (!clk[g] || y.clk[g][0] > clk[g][0]) clk[g] = y.clk[g];
    return { v: 1, runs: sort([...by.values()]).slice(0, MAX), clk };
  };
  const LHB = {
    KEY, MAX,
    read, merge,
    list() { return read().runs; },
    clockOf(gid) { const c = read().clk[gid]; return c ? c[0] : 0; },
    tick(gid, t) {   // 這一局計到幾息了（存檔時叫）：比記著的長才寫
      if (typeof gid !== 'string' || !(t > 0)) return;
      const d = read(), c = d.clk[gid]; if (c && c[0] >= t) return;
      d.clk[gid] = [Math.round(t * 10000) / 10000, Date.now()]; write(d);
    },
    rankOf(gid) { const i = read().runs.findIndex(e => e.gid === gid); return i + 1; },
    add(e) {   // 斃共工的那一刻：上榜回第幾名，沒進前十回 0；同一局只記第一回（讀回去再打一次不算）
      const d = read(); if (d.runs.some(o => o.gid === e.gid)) return LHB.rankOf(e.gid);
      const r = clean({ runs: [e] }).runs[0]; if (!r) return 0;
      d.runs = sort(d.runs.concat([r])).slice(0, MAX); d.clk[r.gid] = [r.t, Date.now()];
      if (!write(d)) return 0;
      return LHB.rankOf(r.gid);
    },
    beats(t) { const runs = read().runs; return runs.length < MAX || t < runs[runs.length - 1].t; },   // 這個用時進得了榜嗎
    fmt(t) {   // 用時寫成 時:分:秒（不足一時寫 分:秒）
      t = Math.max(0, Math.floor(num(t))); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60, p2 = (n) => (n < 10 ? '0' : '') + n;
      return h ? h + ':' + p2(m) + ':' + p2(s) : m + ':' + p2(s);
    },
  };
  window.LHB = LHB;
})();

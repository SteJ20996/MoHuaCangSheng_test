// v0.9.103 龍虎榜（使用者定：「計算宗師難度下，最快通關（擊敗共工的那一刻截止）紀錄時間」）。
// v0.9.104 使用者定：「按本局遊戲開過的最低難度檔位來排位」——四個難度各一榜（d：story／easy／normal／hard），一局記在它開過的最低難度那一榜。
// 跟成就一樣跟著人、不跟著局：存在 localStorage 的 xieyi.lhb，桌面版由 disk.js 寫成檔、跟著 Steam Cloud（兩邊不同時照 merge() 併）。
//   runs：上榜的局（一局只記一回：gid 認局），每一榜照用時排，各留前 MAX 名；
//   clk ：每一局計過的最長用時（gid → [息, 記下的時刻]），讀回早一點的存檔時鐘不倒轉（Game 的 load() 取兩者大的）。
// 用時是「世界在走的時間」：暫停、開著介面、說話視窗、倒下的畫面都不算；睡過去的夜不算（一覺是一瞬）。計時寫在 game.js 的 frameStep()。
// Steam 的世界榜（v0.9.104）：桌面版另由 desktop/main.js 直接叫 steamworks.js 帶的 steam_api 函式庫報上去（BOARDS 是榜名），見 docs/STEAM-RELEASE.md 5.3a。
(function () {
  'use strict';
  const KEY = 'xieyi.lhb', MAX = 10, CLK_MAX = 24, DS = ['story', 'easy', 'normal', 'hard'];
  const BOARDS = { story: 'CLEAR_STORY', easy: 'CLEAR_EASY', normal: 'CLEAR_NORMAL', hard: 'CLEAR_HARD' };   // Steam 後台的排行榜名（定了別改）
  const blank = () => ({ v: 1, runs: [], clk: {} });
  const num = (x) => isFinite(+x) && x !== null && x !== '' ? +x : 0;
  const clean = (o) => {   // 讀進來的照型別收：壞掉的、別人改過的都不讓它弄壞起始頁
    const r = blank(); if (!o || typeof o !== 'object') return r;
    if (Array.isArray(o.runs)) for (const e of o.runs) {
      if (!e || typeof e !== 'object' || typeof e.gid !== 'string' || !(num(e.t) > 0)) continue;
      r.runs.push({ d: DS.indexOf(e.d) >= 0 ? e.d : 'hard', gid: e.gid.slice(0, 40), seed: num(e.seed) | 0, t: Math.round(num(e.t) * 10000) / 10000, day: Math.max(1, num(e.day) | 0), at: num(e.at), ver: typeof e.ver === 'string' ? e.ver.slice(0, 16).replace(/[<>&"]/g, '') : '', gold: e.gold ? 1 : 0, solo: e.solo ? 1 : 0, ...(e.x ? { x: 1 } : {}), ...(e.r ? { r: 1 } : {}) });   // v0.9.142：r＝衝榜的局（只有這種局報 Steam 世界榜）   // v0.9.141：x＝手改過的存檔打出來的（只記本機、不報 Steam）
    }
    if (o.clk && typeof o.clk === 'object') for (const g of Object.keys(o.clk)) { const c = o.clk[g]; if (Array.isArray(c) && num(c[0]) > 0) r.clk[g.slice(0, 40)] = [num(c[0]), num(c[1])]; }
    return r;
  };
  const sort = (runs) => runs.sort((a, b) => a.t - b.t || a.at - b.at);
  const top = (runs) => { const out = []; for (const d of DS) out.push(...sort(runs.filter(e => e.d === d)).slice(0, MAX)); return out; };   // 每一榜各留前 MAX 名（v0.9.104 以前只有宗師一榜，沒寫 d 的算宗師）
  // v0.9.142 使用者定：龍虎榜這一份也加一道輕封。封對不上＝手改過：每一局都記成 x（本機榜照列、不報 Steam）；沒有封的（以前存的）照收
  const SEAL_L = 'xieyi-lhb-seal-1', sealOf = (o) => { const c = Object.assign({}, o); delete c.seal; return window.U && U.seal ? U.seal(SEAL_L + JSON.stringify(c)) : ''; };
  // v0.9.143（整體糾察）封被拿掉也算改過：這一份裡有 v0.9.142（main 是 v0.10.27）以後記下的局、卻沒有封（那幾版寫的一定帶封）。以前的版本寫的沒有封照收
  const sealedEra = (v) => { const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(String(v || '')); if (!m) return false; const a = +m[1], b = +m[2], c = +m[3]; return a >= 1 || b > 10 || (b === 10 && c >= 27) || (b === 9 && c >= 142); };
  const vet = (o) => { const r = clean(o); if (!o || typeof o !== 'object') return r; const bad = typeof o.seal === 'string' ? o.seal !== sealOf(o) : r.runs.some(e => sealedEra(e.ver)); if (bad && window.U && U.seal) for (const e of r.runs) e.x = 1; return r; };   // 驗一份（本機的、整包匯入的）
  const read = () => { try { return vet(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { return blank(); } };
  const write = (d) => {   // 寫前先跟 localStorage 裡的併（別的分頁剛寫過的不蓋掉）
    try {
      const m = merge(read(), d), keepG = new Set(m.runs.map(e => e.gid));
      const loose = Object.keys(m.clk).filter(g => !keepG.has(g)).sort((a, b) => m.clk[b][1] - m.clk[a][1]);
      for (const g of loose.slice(CLK_MAX)) delete m.clk[g];   // 沒上榜的局只留最近的二十四局
      m.seal = sealOf(m); localStorage.setItem(KEY, JSON.stringify(m)); return true;   // v0.9.142 封上
    } catch (e) { return false; }
  };
  const merge = (a, b) => {   // 兩份併起來：同一局取先記下的那一回、時鐘取大的
    const x = clean(a), y = clean(b), by = new Map();
    for (const e of x.runs.concat(y.runs)) { const o = by.get(e.gid); if (!o || e.at < o.at || (e.at === o.at && e.t < o.t)) by.set(e.gid, e); }
    const clk = Object.assign({}, x.clk);
    for (const g of Object.keys(y.clk)) if (!clk[g] || y.clk[g][0] > clk[g][0]) clk[g] = y.clk[g];
    return { v: 1, runs: top([...by.values()]), clk };
  };
  const demo = () => { const S = window.XIEYI_SERVER || {}; return !!S.demo || /[?&]demo=1\b/.test(location.search || ''); };
  const steam = () => { const s = window.XIEYI_STEAM; return s && typeof s.lbUpload === 'function' && !demo() ? s : null; };   // 試玩是另一個 App，不報
  const LHB = {
    KEY, MAX, DS, BOARDS,
    read, merge,
    mergeIn(y) { return write(vet(y)); },   // v0.9.143 整包匯入：來的那一份照它自己的封驗（對不上、被拿掉的每一局記 x），併好再封上
    list(d) { const runs = read().runs; return d ? sort(runs.filter(e => e.d === d)) : runs; },
    clockOf(gid) { const c = read().clk[gid]; return c ? c[0] : 0; },
    tick(gid, t) {   // 這一局計到幾息了（存檔時叫）：比記著的長才寫
      if (typeof gid !== 'string' || !(t > 0)) return;
      const d = read(), c = d.clk[gid]; if (c && c[0] >= t) return;
      d.clk[gid] = [Math.round(t * 10000) / 10000, Date.now()]; write(d);
    },
    rankOf(gid) { const runs = read().runs, me = runs.find(e => e.gid === gid); return me ? sort(runs.filter(e => e.d === me.d)).indexOf(me) + 1 : 0; },   // 在它那一榜第幾名
    add(e) {   // 斃共工的那一刻：上榜回第幾名，沒進前十回 0；同一局只記第一回（讀回去再打一次不算）
      const d = read(); if (d.runs.some(o => o.gid === e.gid)) return LHB.rankOf(e.gid);
      const r = clean({ runs: [e] }).runs[0]; if (!r) return 0;   // e.d：這一局開過的最低難度
      d.runs = top(d.runs.concat([r])); d.clk[r.gid] = [r.t, Date.now()];
      if (!write(d)) return 0;
      return LHB.rankOf(r.gid);
    },
    beats(t, d) { const runs = LHB.list(d || 'hard'); return runs.length < MAX || t < runs[runs.length - 1].t; },   // 這個用時進得了那一榜嗎
    // —— Steam 世界榜（v0.9.104）：桌面版連著 Steam 才有；分數是毫秒，細目是〔第幾日, 服, 獨力, 島號〕
    steamState() { const s = steam(); if (!s || typeof s.lbState !== 'function') return 'off'; try { return String(s.lbState() || 'off'); } catch (e) { return 'off'; } },
    upload(e) { const s = steam(); if (!s || !e || !BOARDS[e.d] || !(e.t > 0)) return false; try { s.lbUpload(BOARDS[e.d], Math.round(e.t * 1000), [e.day | 0, e.gold ? 1 : 0, e.solo ? 1 : 0, e.seed | 0]); return true; } catch (err) { return false; } },
    sync() {   // 開遊戲時：本機各榜最快的那一局補報一次（KeepBest，重報不礙事；斃共工那時 Steam 沒開也補得上）
      const s = steam(); if (!s || typeof s.state !== 'function') return 0; let on = false; try { on = s.state() === 'on'; } catch (e) { on = false; } if (!on) return 0;
      let n = 0; for (const d of DS) { const r = LHB.list(d).find(e => !e.x && e.r); if (r && LHB.upload(r)) n++; } return n;   // v0.9.141：手改過的存檔打出來的（x）不補報；v0.9.142：只補報衝榜的局（r）
    },
    world(d) {   // 世界榜：前十名與自己附近；回 Promise<{ ok, top, near, why, code }>（code 是連不上時的代碼，v0.9.220），每一列 { rank, t, day, gold, solo, name, me }
      const s = steam(); if (!s || typeof s.lbTop !== 'function' || !BOARDS[d]) return Promise.resolve({ ok: false, why: 'off' });
      const row = (r) => ({ rank: r.rank | 0, t: (r.ms | 0) / 1000, day: (r.det && r.det[0]) | 0, gold: !!(r.det && r.det[1]), solo: !!(r.det && r.det[2]), name: typeof r.name === 'string' ? r.name.slice(0, 40) : '', me: !!r.me });
      try { return Promise.resolve(s.lbTop(BOARDS[d])).then(r => r && r.ok ? { ok: true, top: (r.top || []).map(row), near: (r.near || []).map(row) } : { ok: false, why: (r && r.why) || 'off', code: r && typeof r.code === 'string' ? r.code.replace(/[^\w-]/g, '').slice(0, 16) : '' }, () => ({ ok: false, why: 'error' })); } catch (e) { return Promise.resolve({ ok: false, why: 'error' }); }
    },
    fmt(t) {   // 用時寫成 時:分:秒（不足一時寫 分:秒）
      t = Math.max(0, Math.floor(num(t))); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60, p2 = (n) => (n < 10 ? '0' : '') + n;
      return h ? h + ':' + p2(m) + ':' + p2(s) : m + ':' + p2(s);
    },
  };
  window.LHB = LHB;
})();

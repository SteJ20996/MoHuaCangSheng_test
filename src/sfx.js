// sfx.js —— 極簡程序化音效：沒有任何音頻文件，全靠 Web Audio 現場合成
// 筆觸是掃頻的帶通噪聲；吸墨是反著來的；合字是一聲小磬；虎是低吼。
(function () {
  'use strict';
  const MUTE_KEY = 'xieyi.mute';   // v0.9.137 使用者定：起始頁加聲音開關；靜音記下來，下回開起來照舊（遊戲裡按 N 也記）
  const VOL_KEY = 'xieyi.sfx', VOL_DEF = 100, OUT_K = 0.45;   // v0.9.225 使用者定：音效的大小（0–100，預設 100 就是原本的大小），跟背景聲各調各的
  const SFX = { ctx: null, out: null, volNode: null, ambOut: null, vol: null, muted: (() => { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { return false; } })(), noiseBuf: null };
  SFX.init = function () {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC(); this.out = this.ctx.createGain(); this.out.gain.value = OUT_K;
      this.volNode = this.ctx.createGain(); this.volNode.gain.value = this.volK(); this.out.connect(this.volNode); this.volNode.connect(this.ctx.destination);   // 大小另接一節：out 照舊 0.45（雷的削頂照它算，thOut）
      this.ambOut = this.ctx.createGain(); this.ambOut.gain.value = OUT_K; this.ambOut.connect(this.ctx.destination);   // 背景聲（amb.js）走這一條，不跟著音效變小
      const n = this.ctx.sampleRate * 1.0, buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    } catch (e) { this.ctx = null; }
  };
  SFX.getVol = function () { if (this.vol != null) return this.vol; let v = VOL_DEF; try { const s = localStorage.getItem(VOL_KEY); if (s != null && s !== '' && isFinite(+s)) v = Math.max(0, Math.min(100, Math.round(+s))); } catch (e) { /* 讀不到照預設 */ } return (this.vol = v); };
  SFX.volK = function () { return Math.pow(this.getVol() / 100, 1.6); };   // 跟背景聲同一條曲線
  SFX.setVol = function (v) {
    this.vol = Math.max(0, Math.min(100, Math.round(+v || 0))); try { localStorage.setItem(VOL_KEY, String(this.vol)); } catch (e) { /* 存不進去這一回照用 */ }
    if (this.volNode) { const t = this.ctx.currentTime, g = this.volNode.gain; try { g.cancelScheduledValues(t); g.setTargetAtTime(this.volK(), t, 0.03); } catch (e) { g.value = this.volK(); } }
  };
  SFX.bgOut = function () { return this.ambOut && this.ambOut.context === this.ctx ? this.ambOut : this.out; };   // 背景聲、音樂接這裡：大小各照「背景聲」那一條算好了，不再乘音效的
  SFX.sample = function () { const n = Date.now(); if (n - (this.sampleT || 0) < 250) return; this.sampleT = n; this.fuse(); };   // 調完放一聲讓你聽大小
  SFX.toggle = function () { return this.setMuted(!this.muted); };
  SFX.setMuted = function (v) {   // v0.9.137：起始頁的聲音開關與 N 共用；記進 xieyi.mute
    this.muted = !!v; try { localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0'); } catch (e) { /* 無痕 */ }
    this.rainSync(); if (window.AMB) AMB.sync(); if (this.muted && this.wNode) this.whisper(null); this.syncButtons(); return this.muted;   // v0.9.116：靜音連背景聲
  };
  SFX.syncButtons = function () { document.querySelectorAll('[data-sound]').forEach(b => b.classList.toggle('on', (b.dataset.sound === 'off') === this.muted)); const g = window.XIEYI && XIEYI.game; if (g && g.ambVolUI) g.ambVolUI(); };   // v0.9.148（審查㉔）背景聲那一列跟著靜音
  document.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('[data-sound]'); if (!b) return; SFX.setMuted(b.dataset.sound === 'off'); const g = window.XIEYI && XIEYI.game; if (g) g.msgUntil = 0; });   // v0.9.148（審查㉔）按 N 留下的「已靜音／聲音已開」一併收掉
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => SFX.syncButtons()); else setTimeout(() => SFX.syncButtons(), 0);   // v0.9.116：靜音連背景聲一起收；v0.9.123 連魄的低語
  // 雨聲：一段低通噪聲循環，起雨淡入、收雨淡出；靜音或暫停時收起
  SFX.rain = function (on) { this.rainOn = !!on; this.rainSync(); };
  SFX.rainSync = function () {
    const want = this.rainOn && !this.muted && this.ctx;
    if (want && !this.rainNode) {
      try {
        const c = this.ctx; if (c.state === 'suspended') c.resume();
        const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100; f.Q.value = 0.5;
        const g = c.createGain(); g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.06, c.currentTime + 1.5);
        src.connect(f); f.connect(g); g.connect(this.out); src.start();
        this.rainNode = { src, g };
      } catch (e) { this.rainNode = null; }
    } else if (!want && this.rainNode) {
      const { src, g } = this.rainNode; this.rainNode = null;
      try { const t = this.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2); src.stop(t + 1.3); } catch (e) { /* 收不掉也無妨 */ }
    }
  };
  SFX.play = function (fn) {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    try { fn(this.ctx, this.out, this.ctx.currentTime); } catch (e) { /* 音效失敗不影響遊戲 */ }
  };
  // 噪聲 + 帶通掃頻
  function swoosh(c, out, t, f0, f1, dur, vol) {
    const src = c.createBufferSource(); src.buffer = SFX.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.7);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(out); src.start(t); src.stop(t + dur + 0.05);
  }
  function tone(c, out, t, freq, dur, vol, type, slideTo) {
    const o = c.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  SFX.write = function () { this.play((c, o, t) => swoosh(c, o, t, 500, 2400, 0.32, 0.5)); };
  SFX.absorb = function () { this.play((c, o, t) => { swoosh(c, o, t, 2200, 350, 0.3, 0.35); tone(c, o, t, 260, 0.3, 0.08, 'sine', 620); }); };
  SFX.fuse = function () { this.play((c, o, t) => { tone(c, o, t, 784, 0.7, 0.18, 'sine'); tone(c, o, t + 0.02, 1175, 0.9, 0.08, 'sine'); tone(c, o, t, 392, 0.5, 0.06, 'triangle'); }); };
  SFX.learn = function () { this.play((c, o, t) => { [523, 659, 784].forEach((f, i) => tone(c, o, t + i * 0.09, f, 0.35, 0.12, 'triangle')); }); };
  SFX.fail = function () { this.play((c, o, t) => { tone(c, o, t, 140, 0.18, 0.2, 'sine', 55); swoosh(c, o, t, 900, 200, 0.15, 0.15); }); };
  SFX.watch = function () { this.play((c, o, t) => { [0, 0.2, 0.62].forEach((dt) => { tone(c, o, t + dt, 820, 0.09, 0.2, 'square', 610); tone(c, o, t + dt, 410, 0.12, 0.1, 'triangle'); }); }); };   // v0.9.195 守夜：守喊之前敲三下梆子（打更）
  // v0.9.168 地維出現的動畫：斷柱落地的悶響、麻繩在紙上拖、紙撕開
  SFX.weiThud = function () { this.play((c, o, t) => { tone(c, o, t, 72, 1.2, 0.42, 'sine', 30); tone(c, o, t, 118, 0.45, 0.16, 'triangle', 52); swoosh(c, o, t, 420, 90, 0.95, 0.5); swoosh(c, o, t + 0.04, 1700, 320, 0.4, 0.12); }); };
  SFX.weiRope = function (dur) { const d = dur || 2.2; this.play((c, o, t) => { for (let i = 0; i < 8; i++) swoosh(c, o, t + i * d / 8 + Math.random() * 0.07, 800 + Math.random() * 600, 260 + Math.random() * 160, d / 4, 0.08); tone(c, o, t, 92, d, 0.04, 'triangle', 68); }); };
  SFX.weiTear = function () { this.play((c, o, t) => { for (let i = 0; i < 16; i++) { const tt = t + i * 0.055 + Math.random() * 0.03; swoosh(c, o, tt, 2400 + Math.random() * 2000, 900, 0.08, 0.12 + 0.12 * Math.sin(i / 15 * Math.PI)); } swoosh(c, o, t, 700, 180, 1.1, 0.12); }); };
  SFX.qin = function (hz, silk) {   // 琴（v0.9.66）：撥弦——基音帶三個泛音慢慢衰減，起頭一點指甲擦弦的聲；絲弦亮一點、長一點
    this.play((c, o, t) => { const dur = silk ? 2.6 : 1.7;
      [[1, 0.2, 'triangle'], [2, 0.08, 'sine'], [3, 0.045, 'sine'], [4.02, 0.02, 'sine']].forEach(([m, v, ty]) => tone(c, o, t, hz * m, dur / Math.sqrt(m), v * (silk ? 1.1 : 0.85), ty));
      swoosh(c, o, t, hz * 7, hz * 3, 0.07, silk ? 0.035 : 0.06); });
  };
  SFX.cracker = function () {   // 爆竹（v0.9.66）：一串短促的炸響
    this.play((c, o, t) => { for (let i = 0; i < 9; i++) { const tt = t + i * 0.09 + Math.random() * 0.05; swoosh(c, o, tt, 4200, 900, 0.07, 0.45); tone(c, o, tt, 120 + Math.random() * 60, 0.06, 0.15, 'square', 60); } });
  };
  // 雷（v0.9.112 使用者：v0.9.110–v0.9.111 照第一支預告片拼的爆裂、滾雷、低鼓「現在不行」，要參考網路上的）
  // 改照雷聲的物理算（Ribner & Roy 1982 的做法、Few 1969 的頻譜；跟真錄音對過，見 docs/DAILY.md〈一百零五〉）：
  // 閃電通道是一串五到七十公尺、方向各偏一點的曲折小段——主幹從落點往上到雲底，在雲裡分三到五條橫走三到八公里，雲下另生五到十條小枝；
  // 一次閃電回擊兩到四次（隔三十五到一百一十毫秒，後幾擊只走主幹與雲裡）。通道上每零點三五公尺一點，各發一個 N 型激波
  // （半長約一點四毫秒、越遠越長），照離人多遠先後到（音速 343）、照 1/r 變小、照方位分左右：跟視線垂直的那幾段同時到，
  // 成一聲「霹靂」；順著視線的拉長、互相抵掉大半，成「隆隆」——一道雷是好幾聲霹靂夾在十幾息的滾雷裡，每一份都不一樣。
  // 遠處的高頻被空氣吃掉（t 時到的聲來自 r = c·t，低通照 r 變暗），再加地形的十個回聲；近雷細處的曲折小、聽得出一聲聲撕裂，遠雷糊成一片。
  // 悶雷（SFX.cloud）是雲裡的閃電：四到九公里外、四千五到七千公尺高、橫走的一張網，沒有落地那一段，只剩低沉的滾動。
  // 一份 16 kHz 立體聲十三到十五息，算一份要幾十到兩百毫秒，所以切成小段趁空檔算：雷雨一起 thunderPrep() 就排好中、遠、悶、近，
  // 用到的時候還沒算好才當場算完（會頓一下）；雷雨停了 thunderFree() 丟掉。落雷前一息的電聲照 v0.9.110。
  const TH = { ready: {}, q: [], used: {}, timer: 0 };
  const TH_SR = 16000, TH_C = 343, TH_SLICE = 6;   // TH_SLICE：一回最多算幾毫秒
  const TH_KIND = {   // D 落點離人多遠（公尺）、lead 第一聲前留多久、len 最長幾息、n 備幾份；回聲 span 散多久、edec 多快收、eg 多大
    near: { cg: 1, D: [70, 140], lead: 0.02, len: 14, n: 2, strokes: [3, 5], span: 1.6, edec: 1.0, eg: 0.35, width: 0.85 },
    mid: { cg: 1, D: [450, 800], lead: 0.25, len: 15, n: 3, span: 1.8, edec: 1.2, eg: 0.35, width: 0.85 },
    far: { cg: 1, D: [1100, 1700], lead: 0.6, len: 13, n: 3, span: 2.0, edec: 1.4, eg: 0.35, width: 0.85 },
    cloud: { cg: 0, D: [4000, 9000], lead: 0.4, len: 14, n: 3, span: 2.2, edec: 1.5, eg: 0.3, width: 0.9 },
  };
  const TH_P = {   // T0 N 波半長（百公尺處）、step 點距、micro 細處的曲折（近處乘 microNear）、wob 每點強弱、tort 每段偏多少、fk 吸收、hp 高通
    T0: 0.0014, step: 0.35, micro: 4, microNear: 0.25, wob: 0.9, tort: 0.45, fk: 2.5, fe: 0.85, fmin: 110, fmax: 5500, hp: 35, taps: 10,
    strokes: [2, 4], icN: [3, 5], icLen: [3000, 8000], icE: [0.8, 1.1], brN: [5, 10], brLen: [200, 1500], brE: [0.3, 0.6],
  };
  function thRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function thWalk(R, p, dir, len, sig, segs, E, keep, rs) {   // 一條曲折的路：大致朝 dir 走 len 公尺，每段 5–70 公尺（對數均勻），方向偏 sig
    let x = p[0], y = p[1], z = p[2], left = len; const pts = [[x, y, z]], g = () => (R() + R() + R() + R() - 2) * 1.73;
    while (left > 0) {
      const L = Math.min(left, 5 * Math.pow(14, R()));
      let ax = dir[0] + g() * sig, ay = dir[1] + g() * sig, az = dir[2] + g() * sig; if (keep != null) az = Math.max(az, keep);
      const n = Math.hypot(ax, ay, az) || 1, nx = x + ax / n * L, ny = y + ay / n * L, nz = Math.max(0, z + az / n * L);
      segs.push([x, y, z, nx, ny, nz, E, rs ? 1 : 0]); x = nx; y = ny; z = nz; left -= L; pts.push([x, y, z]);
    }
    return pts;
  }
  const thSpan = (R, a) => a[0] + R() * (a[1] - a[0]), thInt = (R, a) => a[0] + Math.floor(R() * (a[1] - a[0] + 1));
  function thCG(R, D) {   // 落地雷：落點在前方 D 公尺，主幹往上兩千二到三千六百公尺，雲裡分幾條橫走，主幹中下段生幾條往下的小枝
    const P = TH_P, segs = [], az = (R() - 0.5) * 0.6;
    const main = thWalk(R, [D * Math.cos(az), D * Math.sin(az), 0], [(R() - 0.5) * 0.5, (R() - 0.5) * 0.5, 1], 2200 + R() * 1400, P.tort, segs, 1, 0.25, true);
    for (let i = 0, n = thInt(R, P.icN); i < n; i++) { const s = main[Math.max(1, main.length - 1 - Math.floor(R() * 4))], a = R() * Math.PI * 2; thWalk(R, s, [Math.cos(a), Math.sin(a), 0.15 + R() * 0.25], thSpan(R, P.icLen), P.tort, segs, thSpan(R, P.icE), -0.05, true); }
    for (let i = 0, n = thInt(R, P.brN); i < n; i++) { const s = main[1 + Math.floor(R() * Math.max(1, main.length * 0.7))], a = R() * Math.PI * 2; thWalk(R, s, [Math.cos(a) * 0.7, Math.sin(a) * 0.7, -0.7], thSpan(R, P.brLen), P.tort + 0.1, segs, thSpan(R, P.brE), null, false); }
    return segs;
  }
  function thIC(R, D) {   // 雲裡的閃電（悶雷）：四到九公里外、四千五到七千公尺高，一張橫走的網
    const P = TH_P, segs = [], az = (R() - 0.5) * 2.4; let s = [D * Math.cos(az), D * Math.sin(az), 4500 + R() * 2500];
    for (let i = 0, n = thInt(R, P.icN) + 1; i < n; i++) { const a = R() * Math.PI * 2, pts = thWalk(R, s, [Math.cos(a), Math.sin(a), (R() - 0.5) * 0.3], thSpan(R, P.icLen), P.tort, segs, thSpan(R, P.icE), null, true); s = pts[Math.floor(R() * pts.length)]; }
    return segs;
  }
  function* thBuild(kind, seed) {   // 算一份：一步一步 yield，好切成小段
    const K = TH_KIND[kind], P = TH_P, R = thRng(seed), sr = TH_SR, D = thSpan(R, K.D), segs = K.cg ? thCG(R, D) : thIC(R, D);
    let rmin = Infinity, rmax = 0; for (const s of segs) for (const q of [0, 3]) { const r = Math.hypot(s[q], s[q + 1], s[q + 2] - 1.6); rmin = Math.min(rmin, r); rmax = Math.max(rmax, r); }
    const t0 = rmin / TH_C - K.lead, N = Math.ceil(Math.min(K.len, rmax / TH_C - t0 + 3) * sr), L = new Float32Array(N), Rr = new Float32Array(N), kern = [];
    const ker = (n) => { let k = kern[n]; if (k) return k; k = new Float32Array(2 * n + 1); for (let i = 0; i <= 2 * n; i++) k[i] = 1 - i / n; k[0] *= 0.5; k[2 * n] *= 0.5; return (kern[n] = k); };   // N 波：從 +1 直直落到 −1，兩頭是激波
    const strokes = [[0, 1]]; for (let i = 1, ds = 0, n = thInt(R, K.strokes || P.strokes); i < n; i++) { ds += 0.035 + R() * 0.075; strokes.push([ds, 0.4 + R() * 0.35]); }
    let work = 0;
    for (const [sd, se] of strokes) for (const s of segs) {
      if (sd > 0 && !s[7]) continue;
      const len = Math.hypot(s[3] - s[0], s[4] - s[1], s[5] - s[2]), n = Math.max(1, Math.ceil(len / P.step)), E = s[6] * se;
      for (let i = 0; i < n; i++) {
        const f = (i + R()) / n; let x = s[0] + (s[3] - s[0]) * f, y = s[1] + (s[4] - s[1]) * f, z = s[2] + (s[5] - s[2]) * f;
        const mi = P.micro * Math.max(P.microNear, Math.min(1, Math.hypot(x, y, z) / 500)); x += (R() - 0.5) * mi; y += (R() - 0.5) * mi; z += (R() - 0.5) * mi;
        const r = Math.hypot(x, y, z - 1.6), t = r / TH_C - t0 + sd; if (t < 0) continue;
        const at = Math.round(t * sr); if (at >= N) continue;
        const k = ker(Math.max(1, Math.round(P.T0 * Math.sqrt(E) * Math.pow(Math.max(r, 30) / 100, 0.25) * sr)));
        const w = Math.exp((R() + R() + R() - 1.5) * P.wob), a = E * P.step * w / Math.max(r, 20);
        const pan = Math.max(-1, Math.min(1, y / Math.max(1, Math.hypot(x, y)) * K.width)), gl = a * Math.cos((pan + 1) * Math.PI / 4), gr = a * Math.sin((pan + 1) * Math.PI / 4);
        const m = Math.min(k.length, N - at); for (let j = 0; j < m; j++) { L[at + j] += k[j] * gl; Rr[at + j] += k[j] * gr; }
        if ((work += m) > 40000) { work = 0; yield; }
      }
    }
    for (const ch of [L, Rr]) {   // 空氣吸收：兩級一階低通，截止頻率照那一刻的聲從多遠來
      let a1 = 0, a2 = 0, k = 0;
      for (let i = 0; i < N; i++) {
        if ((i & 31) === 0) { const r = Math.max(30, TH_C * (i / sr + t0)), fc = Math.max(P.fmin, Math.min(P.fmax, P.fk * 1000 * Math.pow(1200 / r, P.fe))); k = 1 - Math.exp(-2 * Math.PI * fc / sr); }
        a1 += k * (ch[i] - a1); a2 += k * (a1 - a2); ch[i] = a2;
        if ((i & 32767) === 32767) yield;
      }
    }
    const dl = L.slice(), dr = Rr.slice();
    for (let e = 0; e < P.taps; e++) {   // 地形的回聲：延遲、變暗、有的左右對調
      const d = 0.06 + Math.pow(R(), 1.4) * K.span, gn = K.eg * Math.exp(-d / K.edec) * (0.5 + 0.5 * R()), sh = Math.round(d * sr), k = 1 - Math.exp(-2 * Math.PI * (400 + R() * 900) / sr), sw = R() < 0.5;
      let pl = 0, pr = 0; for (let i = 0; i + sh < N; i++) { pl += k * (dl[i] - pl); pr += k * (dr[i] - pr); if (sw) { L[i + sh] += pr * gn; Rr[i + sh] += pl * gn; } else { L[i + sh] += pl * gn; Rr[i + sh] += pr * gn; } }
      yield;
    }
    const hk = 1 - 2 * Math.PI * P.hp / sr, fo = Math.min(N, 2 * sr);
    for (const ch of [L, Rr]) for (let pass = 0; pass < 2; pass++) { let px = 0, py = 0; for (let i = 0; i < N; i++) { const y = ch[i] - px + hk * py; px = ch[i]; py = y; ch[i] = y; } }   // 濾掉 35 Hz 以下（喇叭放不出、只會吃掉壓縮器）
    for (const ch of [L, Rr]) for (let i = 0; i < fo; i++) ch[N - 1 - i] *= i / fo;
    yield;
    // 響度：最響的那四分之一息方均根定到 0.25，再把尖峰軟軟壓到 0.95 以下（近雷那一下霹靂很尖，照峰值正規化整道雷就小了）
    const W = sr >> 2; let best = 1e-9; for (let i = 0; i + W <= N; i += W >> 1) { let q = 0; for (let j = i; j < i + W; j++) q += L[j] * L[j] + Rr[j] * Rr[j]; best = Math.max(best, q / (2 * W)); }
    const g0 = 0.25 / Math.sqrt(best), knee = 0.6;
    for (const ch of [L, Rr]) for (let i = 0; i < N; i++) { const v = ch[i] * g0, u = Math.abs(v); ch[i] = u <= knee ? v : Math.sign(v) * (knee + (0.95 - knee) * Math.tanh((u - knee) / (0.95 - knee))); }
    return { L, R: Rr, sr, N, kind };
  }
  function thBuf(c, d) {   // 算好的一份換成 AudioBuffer（不綁在哪個 AudioContext 上；建好就丟掉原本的陣列）
    if (d.ab) return d.ab;
    let b = null; try { b = new AudioBuffer({ numberOfChannels: 2, length: d.N, sampleRate: d.sr }); } catch (e) { b = c.createBuffer(2, d.N, d.sr); }
    b.getChannelData(0).set(d.L); b.getChannelData(1).set(d.R); d.ab = b; d.L = d.R = null; return b;
  }
  const thSeed = () => Math.floor(Math.random() * 4294967296);
  function thPump() {
    TH.timer = 0; const now = () => (window.performance ? performance.now() : Date.now()), end = now() + TH_SLICE;
    while (TH.q.length && now() < end) { const j = TH.q[0]; if (!j.it) j.it = thBuild(j.kind, j.seed); const r = j.it.next(); if (r.done) { TH.q.shift(); (TH.ready[j.kind] = TH.ready[j.kind] || []).push(r.value); } }
    if (TH.q.length) TH.timer = setTimeout(thPump, 0);
  }
  function thQueue(kind) { TH.q.push({ kind, seed: thSeed() }); if (!TH.timer) TH.timer = setTimeout(thPump, 0); }
  function thHave(kind) { return (TH.ready[kind] || []).length + TH.q.filter(j => j.kind === kind).length; }
  function thGet(kind) {   // 挑一份（不連著兩回同一份）；還沒算好就當場算完
    let a = TH.ready[kind];
    if (!a || !a.length) {
      const i = TH.q.findIndex(j => j.kind === kind), j = i < 0 ? { kind, seed: thSeed() } : TH.q.splice(i, 1)[0];
      if (!j.it) j.it = thBuild(j.kind, j.seed); let r; while (!(r = j.it.next()).done); (TH.ready[kind] = TH.ready[kind] || []).push(r.value); a = TH.ready[kind];
    }
    let i = Math.floor(Math.random() * a.length); if (a.length > 1 && a[i] === TH.used[kind]) i = (i + 1) % a.length;
    TH.used[kind] = a[i]; if (thHave(kind) < TH_KIND[kind].n) thQueue(kind);
    return a[i];
  }
  SFX.thunderPrep = function (kinds) {   // 雷雨一起：先排中、遠、悶、近各一份，再補到各自的份數；kinds 只排哪幾檔（試玩最後兩夜只要悶雷，v0.9.116）
    if (!this.ctx || this.muted) return;
    kinds = kinds || ['mid', 'far', 'cloud', 'near'];
    for (const k of kinds) if (thHave(k) < 1) thQueue(k);
    for (let r = 1; r < 3; r++) for (const k of kinds) if (thHave(k) <= r && r < TH_KIND[k].n) thQueue(k);
  };
  SFX.thunderFree = function () { TH.q.length = 0; TH.ready = {}; TH.used = {}; if (TH.timer) { clearTimeout(TH.timer); TH.timer = 0; } };
  SFX.thunderMake = function (kind, seed) { const it = thBuild(kind, seed >>> 0); let r; while (!(r = it.next()).done); return r.value; };   // 冒煙測試用：當場算一份，給陣列
  SFX.thunderState = function () { const o = {}; for (const k in TH_KIND) o[k] = (TH.ready[k] || []).length; o.queued = TH.q.length; return o; };
  // 落雷前一息的電聲（v0.9.110，照第一支預告片的 static()）：高通的細雜訊越來越密、夾著劈啪
  function gauss() { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); }
  function statBuf(c) {
    if (TH.statCtx === c) return TH.stat[Math.floor(Math.random() * TH.stat.length)];
    TH.statCtx = c; TH.stat = [];
    for (let j = 0; j < 3; j++) {
      const sr = c.sampleRate, n = Math.floor(sr), b = c.createBuffer(1, n, sr), o = b.getChannelData(0), pk = 0.0009 * 44100 / sr, a = Math.exp(-2 * Math.PI * 3000 / sr); let lo = 0;
      for (let i = 0; i < n; i++) { const x = gauss(), u = i / n, cl = Math.random() < pk * u * u ? gauss() * 3 : 0; lo = (1 - a) * x + a * lo; o[i] = ((x - lo) * 0.15 + cl) * u * u * 0.25; }
      TH.stat.push(b);
    }
    return TH.stat[0];
  }
  const TH_K = 1.6, CLOUD_K = 1.1, STAT_K = 0.22;   // 整體音量（ebur128 量過，見 docs/DAILY.md〈一百零五〉）：近雷瞬時最大約 −15 LUFS（v0.9.111 −20）、悶雷大約 3 dB（使用者「悶雷還是要大一些」）；電聲照 v0.9.110
  const TH_FAR = { near: 1, mid: 0.65, far: 0.55 };   // 各檔的大小（再乘 k）：近的最響
  const TH_CEIL = 0.8;   // v0.9.114：雷、閃電、劈地疊在一起，送出去最多到這麼大（約 −2 dBFS；取樣之間的峰值再高一點點）——v0.9.115 使用者「劈地再大一點點」0.7 → 0.8
  function thOut(c, out) {   // v0.9.114：雷、閃電、劈地最後都過這一道軟削頂——照真正送出去的大小（SFX.out 的 0.45 先乘進來再除回去）：
    // 送出去不到天花板七成的照原樣，再大的軟軟彎到天花板為止。不用壓縮器：它照規格會自動補增益，連小聲的雷也一起變大，尖峰又壓不住
    if (TH.toCtx === c && TH.toOut === out) return TH.to;
    const og = (out.gain && out.gain.value) || 1, D = 4, N = 4096, curve = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * D, u = Math.abs(x); curve[i] = Math.sign(x) * (u <= 0.7 ? u : 0.7 + 0.3 * Math.tanh((u - 0.7) / 0.3)); }
    const a = c.createGain(), w = c.createWaveShaper(), b = c.createGain();
    a.gain.value = og / TH_CEIL / D; w.curve = curve; w.oversample = '2x'; b.gain.value = TH_CEIL / og;
    a.connect(w); w.connect(b); b.connect(out); TH.toCtx = c; TH.toOut = out; TH.to = a; return a;
  }
  function thBus(c, out) {   // v0.9.111：雷與悶雷都過這一個壓縮器（一個 AudioContext 一個），驚雷響但頂不到天花板
    if (TH.busCtx === c && TH.busOut === out) return TH.bus;
    const g = c.createGain(), k = c.createDynamicsCompressor(); k.threshold.value = -4; k.knee.value = 6; k.ratio.value = 4; k.attack.value = 0.004; k.release.value = 0.25;
    g.connect(k); k.connect(thOut(c, out)); TH.busCtx = c; TH.busOut = out; TH.bus = g; return g;
  }
  function hitBus(c, out) {   // v0.9.114：劈地、劈水另走這一條（近乎限幅：門檻 −8 dB、12:1，再補 HIT_MAKEUP 倍），不跟雷聲擠同一個壓縮器、不被壓下去
    if (TH.hbCtx === c && TH.hbOut === out) return TH.hb;
    const g = c.createGain(), k = c.createDynamicsCompressor(), m = c.createGain(); k.threshold.value = -8; k.knee.value = 2; k.ratio.value = 12; k.attack.value = 0.001; k.release.value = 0.12; m.gain.value = HIT_MAKEUP;
    g.connect(k); k.connect(m); m.connect(thOut(c, out)); TH.hbCtx = c; TH.hbOut = out; TH.hb = g; return g;
  }
  function thPlay(c, out, t, buf, gain, pan, muffle, rate, bus) {
    out = (bus || thBus)(c, out);
    const s = c.createBufferSource(); s.buffer = buf; if (rate) s.playbackRate.value = rate; let last = s;
    if (muffle) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = muffle; f.Q.value = 0.5; last.connect(f); last = f; }
    const g = c.createGain(); g.gain.value = gain; last.connect(g); last = g;
    if (c.createStereoPanner && pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); last.connect(p); last = p; }
    last.connect(out); s.start(t);
  }
  const thKind = (far) => far < 0.3 ? 'near' : far < 0.7 ? 'mid' : 'far';
  // o：pan 左右、k 遠近（1 在身邊、越遠越小）、far 0–1（落點多遠：不到三成是近雷、七成以上是遠雷）、muffle 屋裡（低通）
  SFX.boltWarn = function (o) { o = o || {}; this.play((c, out, t) => thPlay(c, out, t, statBuf(c), STAT_K * (o.k == null ? 1 : o.k), o.pan, o.muffle ? 1200 : 0)); };
  SFX.thunder = function (o) {
    o = o || {}; const k = o.k == null ? 1 : o.k, kind = thKind(o.far || 0);
    this.play((c, out, t) => thPlay(c, out, t, thBuf(c, thGet(kind)), TH_K * TH_FAR[kind] * k, o.pan, o.muffle ? 700 : 0, 0.94 + Math.random() * 0.12));
  };
  SFX.cloud = function (o) { o = o || {}; this.play((c, out, t) => thPlay(c, out, t, thBuf(c, thGet('cloud')), CLOUD_K * (o.k == null ? 1 : o.k), o.pan, o.muffle ? 500 : 0, 0.92 + Math.random() * 0.16)); };
  // 落雷（v0.9.113 使用者：v0.9.112 的雷聲很好；四十格內有閃電就再用第一支預告片的閃電聲，另外模擬劈到地面的聲音）
  // 閃電：預告片 music.py 的 crack()，式子照搬——白雜訊每息衰 30，疊一層 2.5 kHz 以上、每息衰 70 的脆響，三分之一息多一點。
  // 劈到地面：雷擊的電流把土裡的水一下子化成汽，地炸開——
  //   轟：一記低響（五十幾到八十赫茲往下掉的身子，加 180 Hz 低通的雜訊），兩毫秒起、零點二息收；噗嚓：土石噴起來，中頻的雜訊一下；
  //   落：零點一五到一點三息，一顆顆土塊石子砂粒落回地上（大的低悶、小的細脆，越後越稀）；焦：燒著的草與冒起的汽，細細的嘶夾著劈啪，兩息慢慢收。
  // 劈到水上：更沉的一記、水花炸開、落回的水點，接著一長段滾燙的嘶與咕嘟（不用有音高的正弦——v0.9.109 屋裡的雨滴那樣會像雷射）。
  // 三份輪著放，一個 AudioContext 算一次（各兩息半，便宜）。
  function lp1(x, sr, fc) { const a = Math.exp(-2 * Math.PI * fc / sr), o = new Float32Array(x.length); let y = 0; for (let i = 0; i < x.length; i++) { y = (1 - a) * x[i] + a * y; o[i] = y; } return o; }
  function band(x, sr, lo, hi) { const a = lp1(x, sr, hi), b = lp1(x, sr, lo), o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) o[i] = a[i] - b[i]; return o; }
  function noise(n) { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = gauss(); return x; }
  function squash(o, sr, rmsTo, ceil) {   // v0.9.114：最響的五十毫秒方均根定到 rmsTo，再把尖峰軟軟壓到 ceil 以下——一樣的天花板底下響得多
    const W = Math.floor(0.05 * sr); let best = 1e-9; for (let i = 0; i + W <= o.length; i += W >> 1) { let q = 0; for (let j = i; j < i + W; j++) q += o[j] * o[j]; best = Math.max(best, q / W); }
    const g = rmsTo / Math.sqrt(best); for (let i = 0; i < o.length; i++) o[i] = ceil * Math.tanh(o[i] * g / ceil); return o;
  }
  function peakTo(o, to) { let m = 1e-9; for (let i = 0; i < o.length; i++) m = Math.max(m, Math.abs(o[i])); for (let i = 0; i < o.length; i++) o[i] *= to / m; return o; }
  const HIT = {
    crack(sr) {   // 預告片的閃電（照搬）
      const n = Math.floor(0.35 * sr), x = noise(n), lo = lp1(x, sr, 2500), o = new Float32Array(n);
      for (let i = 0; i < n; i++) { const t = i / sr; o[i] = (x[i] * Math.exp(-t * 30) + 0.5 * (x[i] - lo[i]) * Math.exp(-t * 70)) * 0.9; }
      // 白雜訊的尖峰是均方根的四倍上下，照搬放大聲就頂到天花板：先軟軟壓一下（雜訊壓過還是雜訊，聽不出來），一樣響、尖峰低六 dB
      const m = Math.floor(0.05 * sr); let q = 0; for (let i = 0; i < m; i++) q += o[i] * o[i]; const g = 0.35 / Math.sqrt(q / m);
      for (let i = 0; i < n; i++) o[i] = 0.92 * Math.tanh(o[i] * g / 0.5);
      return o;
    },
    ground(sr) {
      const n = Math.floor(2.5 * sr), o = new Float32Array(n), R = Math.random;
      const f0 = 52 + R() * 26, lo = lp1(lp1(noise(n), sr, 180), sr, 180); let ph = 0, ml = 1e-9; for (let i = 0; i < n; i++) ml = Math.max(ml, Math.abs(lo[i]));
      for (let i = 0; i < n; i++) { const t = i / sr, a = Math.min(1, t / 0.002); ph += 2 * Math.PI * (f0 + 45 * Math.exp(-t * 30)) / sr; o[i] += (Math.sin(ph) * Math.exp(-t * 9) * 0.8 + lo[i] / ml * Math.exp(-t * 14) * 0.9) * a; }   // 轟
      const sp = band(noise(Math.floor(0.4 * sr)), sr, 600, 3500); let ms = 1e-9; for (const v of sp) ms = Math.max(ms, Math.abs(v));
      for (let i = 0; i < sp.length; i++) { const t = i / sr; o[i] += sp[i] / ms * Math.min(1, t / 0.004) * Math.exp(-t * 16) * 0.7; }   // 噗嚓
      const bx = band(noise(Math.floor(0.6 * sr)), sr, 120, 1100); let mx = 1e-9; for (const v of bx) mx = Math.max(mx, Math.abs(v));
      for (let i = 0; i < bx.length; i++) { const t = i / sr; o[i] += bx[i] / mx * Math.min(1, t / 0.001) * Math.exp(-t * 11) * 1.0; }   // 炸：v0.9.114 使用者「劈地的聲音再大很多」——喇叭放得出來的一百二到一千一赫茲，地炸開的那一記
      for (let g = 0, G = 90 + Math.floor(R() * 50); g < G; g++) {   // 落：大的少、小的多
        const t0 = 0.13 + 1.15 * Math.pow((R() + R() + R()) / 3, 1.3), sz = R() * R(), m = Math.floor((0.003 + 0.022 * sz) * sr), at = Math.floor(t0 * sr); if (at + m >= n) continue;
        const a = 1.6 * (0.12 + 0.75 * sz) * (1.15 - 0.6 * (t0 - 0.13)), ka = 1 - Math.exp(-2 * Math.PI * (5200 - 4500 * sz) / sr), kh = Math.exp(-2 * Math.PI * (120 + 1500 * (1 - sz)) / sr);
        let y = 0, hpx = 0, hpy = 0; for (let j = 0; j < m; j++) { y += ka * (gauss() - y); const h = kh * (hpy + y - hpx); hpx = y; hpy = h; o[at + j] += h * a * Math.exp(-j / m * 4); }
      }
      const hs = band(noise(n), sr, 2800, 7000); let mh = 1e-9; for (const v of hs) mh = Math.max(mh, Math.abs(v));
      for (let i = 0; i < n; i++) { const t = i / sr, e = Math.min(1, t / 0.15) * Math.exp(-t * 1.3); o[i] += hs[i] / mh * e * 0.05; if (R() < (22 * Math.exp(-t * 1.4) + 1.5) / sr) { for (let j = 0; j < 90 && i + j < n; j++) o[i + j] += gauss() * 0.13 * e * Math.exp(-j / 18); } }   // 焦：嘶與劈啪
      return squash(lp1(lp1(o, sr, 6500), sr, 6500), sr, 0.5, 0.95);   // 六千五以上收掉：碎土、焦草的嘶不刺耳；v0.9.115 方均根 0.42 → 0.5
    },
    water(sr) {
      const n = Math.floor(2.8 * sr), o = new Float32Array(n), R = Math.random;
      const lo = lp1(lp1(noise(n), sr, 120), sr, 120); let ph = 0, ml = 1e-9; for (let i = 0; i < n; i++) ml = Math.max(ml, Math.abs(lo[i]));
      for (let i = 0; i < n; i++) { const t = i / sr, a = Math.min(1, t / 0.003); ph += 2 * Math.PI * (42 + 30 * Math.exp(-t * 20)) / sr; o[i] += (Math.sin(ph) * Math.exp(-t * 6) * 0.8 + lo[i] / ml * Math.exp(-t * 8) * 0.8) * a; }   // 沉沉的一記
      const sp = band(noise(Math.floor(0.7 * sr)), sr, 400, 3000); let ms = 1e-9; for (const v of sp) ms = Math.max(ms, Math.abs(v));
      for (let i = 0; i < sp.length; i++) { const t = i / sr; o[i] += sp[i] / ms * Math.min(1, t / 0.01) * Math.exp(-t * 7) * (0.75 + 0.25 * gauss()) * 0.75; }   // 水花炸開
      const bx = band(noise(Math.floor(0.6 * sr)), sr, 100, 900); let mx = 1e-9; for (const v of bx) mx = Math.max(mx, Math.abs(v));
      for (let i = 0; i < bx.length; i++) { const t = i / sr; o[i] += bx[i] / mx * Math.min(1, t / 0.002) * Math.exp(-t * 9) * 0.85; }   // 水一下子化成汽炸開（v0.9.114）
      for (let g = 0, G = 140 + Math.floor(R() * 60); g < G; g++) {   // 水點落回
        const t0 = 0.2 + 1.0 * Math.pow((R() + R()) / 2, 1.2), m = Math.floor((0.004 + 0.01 * R()) * sr), at = Math.floor(t0 * sr); if (at + m >= n) continue;
        const a = (0.1 + 0.3 * R()) * (1.2 - 0.7 * (t0 - 0.2)), ka = 1 - Math.exp(-2 * Math.PI * (2500 + 2500 * R()) / sr); let y = 0, py = 0;
        for (let j = 0; j < m; j++) { y += ka * (gauss() - y); o[at + j] += (y - py) * 3 * a * Math.exp(-j / m * 5); py = y; }
      }
      const hs = band(noise(n), sr, 2000, 8000), bb = band(noise(n), sr, 250, 900); let mh = 1e-9, mb = 1e-9; for (let i = 0; i < n; i++) { mh = Math.max(mh, Math.abs(hs[i])); mb = Math.max(mb, Math.abs(bb[i])); }
      let gate = 0;
      for (let i = 0; i < n; i++) { const t = i / sr, e = Math.min(1, t / 0.08) * Math.exp(-t * 0.9); o[i] += hs[i] / mh * e * 0.12; if (R() < (30 * Math.exp(-t * 1.2) + 2) / sr) gate = 1; gate *= 0.9985; o[i] += bb[i] / mb * gate * e * 0.1; }   // 嘶與咕嘟
      return squash(lp1(lp1(lp1(o, sr, 5500), sr, 5500), sr, 5500), sr, 0.38, 0.95);   // v0.9.115：水汽的嘶在取樣之間的峰值高，多收一點（三級 5.5 kHz）
    },
  };
  function hitBuf(c, kind) {
    if (TH.hitCtx !== c) { TH.hitCtx = c; TH.hit = {}; }
    const a = TH.hit[kind] || (TH.hit[kind] = []);
    if (a.length < 3) { const d = HIT[kind](c.sampleRate), b = c.createBuffer(1, d.length, c.sampleRate); b.getChannelData(0).set(d); a.push(b); return b; }
    return a[Math.floor(Math.random() * a.length)];
  }
  const HIT_K = 1.0, GROUND_K = 2.0, HIT_MAKEUP = 3.0, BOLT_NEAR = 40;   // BOLT_NEAR：四十格內才有閃電與劈地聲（使用者定）；v0.9.115 HIT_MAKEUP 2.4 → 3.0
  // o：d 落點離人幾格、pan、water 劈在水上、muffle 屋裡
  SFX.boltHit = function (o) {
    o = o || {}; const d = Math.max(0, o.d || 0); if (d > BOLT_NEAR) return;
    const kc = Math.pow(1 - d / BOLT_NEAR, 1.3), kg = Math.pow(1 - d / BOLT_NEAR, 1.6);
    this.play((c, out, t) => {
      thPlay(c, out, t, hitBuf(c, 'crack'), HIT_K * kc, o.pan, o.muffle ? 900 : 0);
      thPlay(c, out, t + 0.01, hitBuf(c, o.water ? 'water' : 'ground'), GROUND_K * kg, o.pan, o.muffle ? 600 : 0, 0, hitBus);
    });
  };
  SFX.surge = function () {   // v0.9.108 濤聚起來：低低一聲浪響，由弱轉強再收（低通噪聲往上掃＋一聲低音）
    this.play((c, o, t) => {
      const src = c.createBufferSource(); src.buffer = SFX.noiseBuf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(160, t); f.frequency.exponentialRampToValueAtTime(520, t + 1.3);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
      src.connect(f); f.connect(g); g.connect(o); src.start(t); src.stop(t + 2);
      tone(c, o, t + 0.1, 58, 1.6, 0.08, 'sine', 46);
    });
  };
  SFX.tiger = function () {
    this.play((c, o, t) => {
      const osc = c.createOscillator(); osc.type = 'sawtooth'; osc.frequency.setValueAtTime(75, t); osc.frequency.linearRampToValueAtTime(55, t + 0.6);
      const lfo = c.createOscillator(); lfo.frequency.value = 18; const lg = c.createGain(); lg.gain.value = 9; lfo.connect(lg); lg.connect(osc.frequency);
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      osc.connect(f); f.connect(g); g.connect(o); osc.start(t); lfo.start(t); osc.stop(t + 0.75); lfo.stop(t + 0.75);
    });
  };
  // 各種獸的聲音（v0.6）：撲咬時一聲，走近八格內先聽見一聲（soft：小聲些）
  function growl(c, out, t, f0, f1, dur, vol, lfoHz, lfoAmt, cut, type) {
    const osc = c.createOscillator(); osc.type = type || 'sawtooth'; osc.frequency.setValueAtTime(f0, t); osc.frequency.linearRampToValueAtTime(f1, t + dur);
    const lfo = c.createOscillator(); lfo.frequency.value = lfoHz; const lg = c.createGain(); lg.gain.value = lfoAmt; lfo.connect(lg); lg.connect(osc.frequency);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.08, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(f); f.connect(g); g.connect(out); osc.start(t); lfo.start(t); osc.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }
  function hiss(c, out, t, dur, vol, lo) {
    const src = c.createBufferSource(); src.buffer = SFX.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = lo || 3800;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.06); g.gain.exponentialRampToValueAtTime(vol * 0.6, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(out); src.start(t); src.stop(t + dur + 0.05);
  }
  const BEAST = {
    '虎': (c, o, t, v) => growl(c, o, t, 78, 52, 0.85, 0.5 * v, 16, 10, 320),                                   // 低沉長吼
    '豹': (c, o, t, v) => { growl(c, o, t, 150, 115, 0.38, 0.4 * v, 34, 18, 950); swoosh(c, o, t, 1600, 700, 0.18, 0.12 * v); },   // 短促尖嘯
    '狼': (c, o, t, v) => { const g = c.createGain(); g.gain.value = 1; g.connect(o); tone(c, g, t, 330, 0.5, 0.16 * v, 'sine', 560); tone(c, g, t + 0.45, 560, 0.75, 0.14 * v, 'sine', 400); },   // 拉長的嚎
    '蛇': (c, o, t, v) => hiss(c, o, t, 0.7, 0.22 * v, 4200),                                                   // 嘶——
    '蛛': (c, o, t, v) => { for (let i = 0; i < 7; i++) swoosh(c, o, t + i * 0.035, 3200, 2400, 0.03, 0.1 * v); },   // 細碎的爬動聲
    '豬': (c, o, t, v) => { growl(c, o, t, 120, 95, 0.16, 0.35 * v, 45, 20, 700, 'square'); growl(c, o, t + 0.2, 110, 85, 0.2, 0.32 * v, 45, 20, 700, 'square'); },   // 兩聲哼哼
    '牛': (c, o, t, v) => growl(c, o, t, 140, 105, 1.1, 0.4 * v, 5, 4, 520),                                    // 長長一聲哞
    '豨': (c, o, t, v) => { growl(c, o, t, 70, 44, 1.1, 0.6 * v, 9, 12, 280, 'sawtooth'); growl(c, o, t + 0.05, 140, 90, 0.5, 0.3 * v, 30, 20, 600, 'square'); },   // 封豨：低吼加兩聲哼（v0.8.7）
    '修蛇': (c, o, t, v) => { hiss(c, o, t, 1.1, 0.3 * v, 1800); growl(c, o, t + 0.1, 60, 40, 0.9, 0.35 * v, 4, 6, 240, 'sine'); swoosh(c, o, t + 0.3, 900, 300, 0.5, 0.18 * v); },   // 修蛇：長長一聲嘶、水下一聲悶響（v0.8.16）
    '雕': (c, o, t, v) => { growl(c, o, t, 560, 820, 0.42, 0.16 * v, 7, 40, 2400, 'triangle'); growl(c, o, t + 0.4, 820, 520, 0.5, 0.14 * v, 7, 40, 2400, 'triangle'); },   // 蠱雕：像嬰兒在哭（v0.8.6）
    '畢': (c, o, t, v) => { tone(c, o, t, 1250, 0.22, 0.14 * v, 'triangle', 1700); tone(c, o, t + 0.24, 1650, 0.3, 0.12 * v, 'triangle', 1100); hiss(c, o, t + 0.1, 0.35, 0.08 * v, 2600); },   // 畢方：兩聲尖鳴，帶一點火的嘶（v0.8.25）
    '大風': (c, o, t, v) => { swoosh(c, o, t, 300, 1400, 0.9, 0.3 * v); swoosh(c, o, t + 0.35, 1600, 250, 0.9, 0.24 * v); growl(c, o, t + 0.15, 90, 60, 0.9, 0.3 * v, 6, 10, 300, 'sine'); },   // 大風：一陣呼嘯，底下一聲悶鳴（v0.8.25）
    '共工': (c, o, t, v) => { growl(c, o, t, 52, 34, 1.4, 0.6 * v, 3, 5, 220, 'sawtooth'); swoosh(c, o, t + 0.2, 1200, 200, 1.0, 0.22 * v); growl(c, o, t + 0.5, 104, 70, 0.8, 0.25 * v, 11, 14, 420, 'square'); },   // 共工：地底一聲長長的悶吼，一陣倒灌的水聲（v0.9）
    '蠱': (c, o, t, v) => { growl(c, o, t, 172, 205, 1.15, 0.22 * v, 27, 34, 900, 'triangle'); for (let i = 0; i < 9; i++) swoosh(c, o, t + i * 0.12, 2600, 1500, 0.06, 0.07 * v); },   // 蠱：嗡嗡抖翅（v0.9.226）
    '齒': (c, o, t, v) => { for (let i = 0; i < 3; i++) { tone(c, o, t + i * 0.15, 1500, 0.05, 0.16 * v, 'square', 900); swoosh(c, o, t + i * 0.15, 3200, 1400, 0.05, 0.1 * v); } },   // 鑿齒：叮叮叮鑿石頭（v0.8.5）
  };
  SFX.beastTypes = Object.keys(BEAST);
  SFX.guDust = function () { this.play((c, o, t) => { hiss(c, o, t, 0.55, 0.12, 5200); tone(c, o, t + 0.05, 620, 0.5, 0.05, 'triangle', 410); }); };   // v0.9.226 蠱撲粉：沙的一聲、往下滑一個音
  SFX.beast = function (type, soft) {
    const fn = BEAST[type]; if (!fn) { if (!soft) this.tiger(); return; }
    this.play((c, o, t) => fn(c, o, t, soft ? 0.45 : 1));
  };
  SFX.ram = function () { this.play((c, o, t) => { tone(c, o, t, 90, 0.25, 0.4, 'sine', 40); swoosh(c, o, t, 600, 180, 0.22, 0.25); }); };   // 野牛撞磚的悶響
  // ---------- 提示聲（v0.9.123 使用者聽過：「聲音都可以，放進遊戲」；試聽稿與量響度的腳本在 scripts/sound-cues/）----------
  // 魄的低語（十格內最近那隻，照距離變大變亮、照方位分左右）、獸撲上來前的一聲（POUNCE_WARN 那一刻）、燈帽的蠟燭快燒完、灶火快熄。
  // 量過（ebur128 瞬時最大，照遊戲的路）：虎嘯 −27、預警 −32 到 −35、低語貼身 −30／五格 −35／十格 −47、蠟燭 −37、灶火 −37 LUFS。
  const CUE = (function () {
    const NB = new WeakMap();
    function noise(c, kind) {   // 白、粉紅、棕色噪聲各一段（每個 AudioContext 算一次）
      let m = NB.get(c); if (!m) { m = {}; NB.set(c, m); }
      if (m[kind]) return m[kind];
      const secs = kind === 'brown' ? 6.3 : kind === 'pink' ? 5.1 : 3.7, n = Math.floor(c.sampleRate * secs), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, last = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'pink') { b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.05) * 3; }
        else if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else d[i] = w;
      }
      const f = Math.floor(c.sampleRate * 0.05); for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; }   // 接縫淡過去，循環不咔
      return (m[kind] = b);
    }
    const R = (a, b) => a + Math.random() * (b - a);
    function env(g, t, peak, att, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
    function filt(c, type, f, q) { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q != null) x.Q.value = q; return x; }
    function pan(c, x) { if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = x || 0; return p; } return c.createGain(); }
    function burst(c, out, t, o) {   // 一下噪聲：kind、type、f→f1、q、att、dur、vol、pan
      const s = c.createBufferSource(); s.buffer = noise(c, o.kind || 'white');
      const f = filt(c, o.type || 'bandpass', o.f, o.q != null ? o.q : 1); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + (o.glide || o.dur));
      const g = c.createGain(); env(g, t, o.vol, o.att || 0.004, o.dur);
      const p = pan(c, o.pan); s.connect(f); f.connect(g); g.connect(p); p.connect(out); s.start(t, Math.random() * 2); s.stop(t + o.dur + 0.05);
    }
    function voice(c, out, t, o) {   // 一聲有音高的：type、f0→f1、lfo（顫）、cut（低通）、att、dur、vol、pan；swell：慢慢漲上來到最後才最大
      const os = c.createOscillator(); os.type = o.type || 'sawtooth'; os.frequency.setValueAtTime(o.f0, t); os.frequency.linearRampToValueAtTime(o.f1 || o.f0, t + o.dur);
      if (o.lfo) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.lfo[0]; lg.gain.value = o.lfo[1]; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + o.dur + 0.05); }
      const f = filt(c, 'lowpass', o.cut || 800, 0.8); if (o.cut1) f.frequency.linearRampToValueAtTime(o.cut1, t + o.dur);
      const g = c.createGain();
      if (o.swell) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol, t + o.dur * 0.92); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur + 0.06); }
      else env(g, t, o.vol, o.att || 0.02, o.dur);
      const p = pan(c, o.pan); os.connect(f); f.connect(g); g.connect(p); p.connect(out); os.start(t); os.stop(t + o.dur + 0.1);
    }

    // ---------- 一、魄的低語：越近越大、越近越清楚，照方位分左右 ----------
    // 三道帶通（像母音的共振峰）濾粉紅噪聲，一個一個「音節」開開關關，每個音節的共振峰挪一點，聽起來像有人在說話卻聽不清；
    // 偶爾一聲「斯」。遠的悶、帶空間的回聲；近的亮、貼耳朵。
    const WHISPER_R = 10;   // 遊戲裡照最近那隻魄的距離（十格外聽不到）
    function whisperLevel(d) { const k = Math.max(0, 1 - Math.min(d, WHISPER_R + 1) / (WHISPER_R + 1)); return { vol: 0.032 + 0.235 * Math.pow(k, 1.3), cut: 1100 + 7200 * k, wet: 0.12 + 0.55 * (1 - k) }; }   // 量過（ebur128 瞬時最大）：貼身約 −30、五格約 −36、十格約 −47 LUFS；虎嘯 −27
    function impulse(c, secs, decay) { const n = Math.floor(c.sampleRate * secs), b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); } return b; }
    function Whisper(c, out) {
      const src = c.createBufferSource(); src.buffer = noise(c, 'pink'); src.loop = true;
      const hs = c.createBufferSource(); hs.buffer = noise(c, 'white'); hs.loop = true;
      const syl = c.createGain(); syl.gain.value = 0.0001;
      const F = [[620, 7, 1], [1180, 9, 0.62], [2450, 11, 0.34]].map(([f, q, a]) => { const b = filt(c, 'bandpass', f, q), g = c.createGain(); g.gain.value = a * 2.4; src.connect(b); b.connect(g); g.connect(syl); return { b, f }; });
      const hf = filt(c, 'highpass', 4800, 0.7), hg = c.createGain(); hg.gain.value = 0.0001; hs.connect(hf); hf.connect(hg); hg.connect(syl);
      const lp = filt(c, 'lowpass', 4000, 0.6), lvl = c.createGain(), pn = pan(c, 0), dry = c.createGain(), wet = c.createGain(), cv = c.createConvolver();
      cv.buffer = impulse(c, 1.8, 2.4); lvl.gain.value = 0.0001;
      syl.connect(lp); lp.connect(lvl); lvl.connect(dry); lvl.connect(cv); cv.connect(wet); dry.connect(pn); wet.connect(pn); pn.connect(out);
      src.start(); hs.start();
      let next = c.currentTime + 0.05, timer = null;
      const self = {
        set(d, p, tc) { const L = whisperLevel(d), t = c.currentTime; tc = tc == null ? 0.25 : tc; lvl.gain.setTargetAtTime(L.vol, t, tc); lp.frequency.setTargetAtTime(L.cut, t, tc); wet.gain.setTargetAtTime(L.wet, t, tc); dry.gain.setTargetAtTime(1 - L.wet * 0.6, t, tc); if (pn.pan) pn.pan.setTargetAtTime(Math.max(-0.9, Math.min(0.9, p || 0)), t, tc); },
        plan(until) {   // 把音節排到 until：一節 0.12–0.38 息，中間停一下，偶爾停久一點
          while (next < until) {
            const dur = R(0.12, 0.38), pk = R(0.45, 1), sh = R(0.82, 1.22), t = next;
            for (const x of F) x.b.frequency.setTargetAtTime(x.f * sh, t, 0.03);
            syl.gain.setTargetAtTime(pk, t, dur * 0.22); syl.gain.setTargetAtTime(0.0001, t + dur * 0.62, dur * 0.18);
            if (Math.random() < 0.22) { hg.gain.setTargetAtTime(0.5, t, 0.015); hg.gain.setTargetAtTime(0.0001, t + 0.07, 0.03); }
            next = t + dur + (Math.random() < 0.2 ? R(0.5, 1.2) : R(0.04, 0.2));
          }
        },
        start() { self.plan(c.currentTime + 1); timer = setInterval(() => self.plan(c.currentTime + 1), 150); return self; },
        stop(f) { f = f || 0.4; const t = c.currentTime; clearInterval(timer); lvl.gain.cancelScheduledValues(t); lvl.gain.setTargetAtTime(0.0001, t, f / 3); setTimeout(() => { try { src.stop(); hs.stop(); pn.disconnect(); } catch (e) { /* 已停 */ } }, (f + 0.5) * 1000); },
      };
      return self;
    }

    // ---------- 二、獸撲上來前的一聲（遊戲裡撲之前那 0.3–0.4 息字縮一成五發紅；這一聲同長、漲到撲的那一刻最大） ----------
    const WARN = { '虎': 0.4, '豹': 0.3, '狼': 0.3, '豬': 0.35, '牛': 0.4 };   // 跟 src/entities.js 的 POUNCE_WARN 一樣
    const POUNCE = {
      '虎': (c, o, t, w) => { voice(c, o, t, { f0: 58, f1: 92, lfo: [22, 7], cut: 260, cut1: 720, dur: w, vol: 0.42, swell: true }); burst(c, o, t, { kind: 'pink', type: 'lowpass', f: 500, f1: 1300, dur: w, att: w * 0.8, vol: 0.16 }); },   // 低吼往上提，像吸了一口氣
      '豹': (c, o, t, w) => { burst(c, o, t, { kind: 'white', f: 2800, f1: 1700, q: 1.3, dur: w, att: w * 0.7, vol: 0.25 }); voice(c, o, t, { f0: 120, f1: 175, lfo: [38, 16], cut: 700, cut1: 1500, dur: w, vol: 0.36, swell: true }); },   // 嘶的一聲帶短吼
      '狼': (c, o, t, w) => { voice(c, o, t, { f0: 190, f1: 250, lfo: [34, 26], cut: 900, cut1: 1800, dur: w, vol: 0.36, swell: true }); burst(c, o, t, { kind: 'pink', f: 1300, q: 1.4, dur: w, att: w * 0.8, vol: 0.14 }); },   // 齜牙低嚎
      '豬': (c, o, t, w) => { voice(c, o, t, { type: 'square', f0: 95, f1: 120, lfo: [46, 20], cut: 600, dur: 0.12, vol: 0.2 }); voice(c, o, t + 0.16, { type: 'square', f0: 105, f1: 140, lfo: [46, 20], cut: 700, cut1: 1000, dur: w - 0.16, vol: 0.26, swell: true }); burst(c, o, t + w - 0.12, { kind: 'pink', type: 'lowpass', f: 900, dur: 0.12, vol: 0.14 }); },   // 哼一聲、再一聲往上衝
      '牛': (c, o, t, w) => { burst(c, o, t, { kind: 'pink', type: 'lowpass', f: 420, f1: 900, dur: w, att: w * 0.55, vol: 0.32 }); voice(c, o, t + w * 0.4, { type: 'sine', f0: 70, f1: 48, cut: 300, dur: w * 0.6, vol: 0.3 }); },   // 鼻子重重噴一口氣、蹄子一刨
    };
    function pounceWarn(c, out, t, type) { const w = WARN[type] || 0.35, fn = POUNCE[type]; if (fn) fn(c, out, t, w); return w; }

    // ---------- 三、燈帽的蠟燭快燒完：火苗嗶啵兩三下、一聲「噗」，像要滅不滅 ----------
    function candleLow(c, out, t) {
      const n = 3 + Math.floor(Math.random() * 3); let at = t;
      for (let i = 0; i < n; i++) { burst(c, out, at, { kind: 'white', f: R(2600, 4200), q: 4, dur: 0.012, att: 0.001, vol: R(0.08, 0.16), pan: R(-0.15, 0.15) }); at += R(0.05, 0.16); }
      burst(c, out, at + 0.05, { kind: 'pink', type: 'lowpass', f: 380, f1: 180, dur: 0.22, att: 0.01, vol: 0.32 });   // 噗
      burst(c, out, at + 0.07, { kind: 'white', type: 'highpass', f: 3500, dur: 0.5, att: 0.05, vol: 0.04 });   // 一縷細煙的嘶
      return at + 0.6 - t;
    }

    // ---------- 四、灶火快熄：炭還在劈啪、越來越稀，底下一口氣沉下去 ----------
    function fireLow(c, out, t) {
      let at = t; const n = 7;
      for (let i = 0; i < n; i++) { const k = i / n; burst(c, out, at, { kind: 'white', f: R(1500, 3200), q: 2.5, dur: R(0.008, 0.02), att: 0.001, vol: (0.23 - 0.14 * k) * R(0.7, 1), pan: R(-0.3, 0.3) }); at += R(0.08, 0.2) * (1 + k * 2.2); }
      burst(c, out, t, { kind: 'brown', type: 'lowpass', f: 320, f1: 120, dur: at - t + 0.5, att: 0.15, vol: 0.36 });   // 火的低呼，慢慢沉下去
      burst(c, out, at - 0.1, { kind: 'pink', type: 'lowpass', f: 500, f1: 200, dur: 0.3, att: 0.02, vol: 0.22 });
      return at - t + 0.6;
    }
    return { noise, pan, Whisper, whisperLevel, WHISPER_R, WARN, pounceWarn, candleLow, fireLow };
  })();
  SFX.cue = CUE;
  SFX.whisper = function (d, panX) {   // d：最近那隻魄幾格（null 收起）；每幀叫，跟著挪；靜音、沒開聲音就收起
    const c = this.ctx;
    if (d == null || !c || this.muted) { if (this.wNode) { try { this.wNode.stop(0.6); } catch (e) { /* 已停 */ } this.wNode = null; } return; }
    try { if (c.state === 'suspended') c.resume(); if (!this.wNode) this.wNode = CUE.Whisper(c, this.out).start(); this.wNode.set(d, panX, 0.25); } catch (e) { this.wNode = null; }
  };
  SFX.pounceWarn = function (type, o) {   // 獸撲上來前（v0.9.123）：跟字縮一成五發紅的預警一樣長，漲到撲的那一刻最大
    o = o || {}; this.play((c, out, t) => { const p = CUE.pan(c, o.pan || 0), g = c.createGain(); g.gain.value = o.k == null ? 1 : o.k; p.connect(g); g.connect(out); CUE.pounceWarn(c, p, t, type); });
  };
  SFX.candleLow = function () { this.play((c, out, t) => CUE.candleLow(c, out, t)); };   // 燈帽的蠟燭快燒完（v0.9.123）
  SFX.fireLow = function (o) {   // 灶火快熄（v0.9.123）：照灶在哪一邊、多遠
    o = o || {}; this.play((c, out, t) => { const p = CUE.pan(c, o.pan || 0), g = c.createGain(); g.gain.value = o.k == null ? 1 : o.k; p.connect(g); g.connect(out); CUE.fireLow(c, p, t); });
  };
  window.SFX = SFX;
})();

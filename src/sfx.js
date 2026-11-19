// sfx.js —— 極簡程序化音效：沒有任何音頻文件，全靠 Web Audio 現場合成
// 筆觸是掃頻的帶通噪聲；吸墨是反著來的；合字是一聲小磬；虎是低吼。
(function () {
  'use strict';
  const SFX = { ctx: null, out: null, muted: false, noiseBuf: null };
  SFX.init = function () {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC(); this.out = this.ctx.createGain(); this.out.gain.value = 0.45; this.out.connect(this.ctx.destination);
      const n = this.ctx.sampleRate * 1.0, buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    } catch (e) { this.ctx = null; }
  };
  SFX.toggle = function () { this.muted = !this.muted; this.rainSync(); return this.muted; };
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
  SFX.qin = function (hz, silk) {   // 琴（v0.9.66）：撥弦——基音帶三個泛音慢慢衰減，起頭一點指甲擦弦的聲；絲弦亮一點、長一點
    this.play((c, o, t) => { const dur = silk ? 2.6 : 1.7;
      [[1, 0.2, 'triangle'], [2, 0.08, 'sine'], [3, 0.045, 'sine'], [4.02, 0.02, 'sine']].forEach(([m, v, ty]) => tone(c, o, t, hz * m, dur / Math.sqrt(m), v * (silk ? 1.1 : 0.85), ty));
      swoosh(c, o, t, hz * 7, hz * 3, 0.07, silk ? 0.035 : 0.06); });
  };
  SFX.cracker = function () {   // 爆竹（v0.9.66）：一串短促的炸響
    this.play((c, o, t) => { for (let i = 0; i < 9; i++) { const tt = t + i * 0.09 + Math.random() * 0.05; swoosh(c, o, tt, 4200, 900, 0.07, 0.45); tone(c, o, tt, 120 + Math.random() * 60, 0.06, 0.15, 'square', 60); } });
  };
  // 雷（v0.9.110 使用者定：v0.9.15 那一聲「不對」，照第一支預告片的雷——stejoy 庫 tools/trailer/music.py 的 static()、crack()、rumble()、drum()，式子照搬；另加雲層裡的悶雷）
  // 一道雷四樣：落下前一息細細的電聲（越來越近）、劈下來寬頻的爆裂、接著三息半往下沉的滾雷（每息三下的顫）、一聲音高往下掉的低鼓。
  // 雲層裡的悶雷：雷雨天另外隔一陣滾一回，只有低沉的隆隆（兩道 240 Hz 低通），五到九息裡起伏三五回，不炸。
  // 都先算成幾段緩衝（各三份，每回挑一份），第一回用到時才算，往後直接放
  const TH = {};
  function gauss() { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); }
  function lowpass(d, sr, fc) { const a = Math.exp(-2 * Math.PI * fc / sr), o = new Float32Array(d.length); let y = 0; for (let i = 0; i < d.length; i++) { y = (1 - a) * d[i] + a * y; o[i] = y; } return o; }   // 一階低通（預告片的 lowpass()）
  function brown(n, sr) {   // 棕色雜訊減掉兩千點（44.1 kHz）的移動平均：只留低沉起伏的那一段（預告片 rumble() 的 w）
    const w = new Float32Array(n), S = new Float64Array(n + 1), W = Math.round(2000 * sr / 44100), h = W >> 1; let a = 0;
    for (let i = 0; i < n; i++) { a += gauss(); w[i] = a; S[i + 1] = S[i] + a; }
    let m = 1e-9; for (let i = 0; i < n; i++) { w[i] -= (S[Math.min(n, i + h)] - S[Math.max(0, i - h)]) / W; m = Math.max(m, Math.abs(w[i])); }
    for (let i = 0; i < n; i++) w[i] /= m; return w;
  }
  function mk(c, d) { const b = c.createBuffer(1, d.length, c.sampleRate); b.getChannelData(0).set(d); return b; }
  const TH_PARTS = {
    crack(sr) {   // v0.9.111 使用者：雷太小、要驚雷感但不刺耳——預告片的爆裂留著，脆的那段減半、整個壓掉 5 kHz 以上的嘶，另疊一下低沉的「轟」（600 Hz 低通的雜訊快起快收）
      const n = Math.floor(0.45 * sr), x = new Float32Array(n), y = new Float32Array(n); for (let i = 0; i < n; i++) { x[i] = gauss(); y[i] = gauss(); }
      const lo = lowpass(x, sr, 2500), base = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr; base[i] = x[i] * Math.exp(-t * 30) + 0.25 * (x[i] - lo[i]) * Math.exp(-t * 70); }
      const soft = lowpass(lowpass(base, sr, 5000), sr, 5000), boom = lowpass(lowpass(y, sr, 600), sr, 600); let mb = 1e-9, ms = 1e-9; for (let i = 0; i < n; i++) { mb = Math.max(mb, Math.abs(boom[i])); ms = Math.max(ms, Math.abs(soft[i])); }
      const o = new Float32Array(n); let pk = 1e-9; for (let i = 0; i < n; i++) { const t = i / sr; o[i] = soft[i] / ms * 0.8 + boom[i] / mb * Math.min(1, t / 0.004) * Math.exp(-t * 7) * 0.9; pk = Math.max(pk, Math.abs(o[i])); }
      for (let i = 0; i < n; i++) o[i] /= pk; return o;
    },
    rumble(sr) { const n = Math.floor(3.5 * sr), w = brown(n, sr), z = new Float32Array(n); for (let i = 0; i < n; i++) z[i] = gauss() * Math.exp(-i / sr * 25) * 0.6; const zs = lowpass(lowpass(z, sr, 5000), sr, 5000), o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr, env = Math.min(1, t / 0.02) * Math.exp(-t * 1.1) * (1 + 0.4 * Math.sin(2 * Math.PI * 3 * t) * Math.exp(-t)); o[i] = (w[i] * env + zs[i]) * 0.7; } return o; },   // v0.9.111：開頭那陣雜訊也壓掉 5 kHz 以上
    drum(sr) { const n = Math.floor(1.4 * sr), o = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += 2 * Math.PI * (40 + 50 * Math.exp(-t * 18)) / sr; o[i] = (Math.sin(ph) * Math.exp(-t * 5) + gauss() * Math.exp(-t * 40) * 0.3) * 0.55; } return o; },
    stat(sr) { const n = Math.floor(1.0 * sr), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = gauss(); const lo = lowpass(x, sr, 3000), o = new Float32Array(n), pk = 0.0009 * 44100 / sr; for (let i = 0; i < n; i++) { const u = i / n, cl = Math.random() < pk * u * u ? gauss() * 3 : 0; o[i] = ((x[i] - lo[i]) * 0.15 + cl) * u * u * 0.25; } return o; },
    cloud(sr) {   // 雲層裡的悶雷：棕色雜訊再過兩道 240 Hz 低通（再低筆電、手機的喇叭就放不出來），三到五回起伏（慢起、拖著收），加一點每息兩三下的滾動
      const dur = 5 + Math.random() * 4, n = Math.floor(dur * sr); let w = brown(n, sr); w = lowpass(lowpass(w, sr, 240), sr, 240);
      let m = 1e-9; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(w[i]));
      const bumps = []; for (let k = 0, K = 3 + Math.floor(Math.random() * 3); k < K; k++) bumps.push([dur * (0.1 + 0.7 * Math.random()), 0.4 + 0.6 * Math.random(), 0.3 + 0.6 * Math.random(), 0.8 + Math.random()]);
      const rr = 2 + Math.random() * 2, ph = Math.random() * 6, o = new Float32Array(n); let pk = 1e-9;
      for (let i = 0; i < n; i++) { const t = i / sr; let e = 0; for (const [c0, a, up, dn] of bumps) e += a * (t < c0 ? Math.exp(-Math.pow((c0 - t) / up, 2)) : Math.exp(-(t - c0) / dn));
        e *= Math.min(1, t / 0.3) * Math.min(1, (dur - t) / 0.6) * (1 + 0.25 * Math.sin(2 * Math.PI * rr * t + ph)); o[i] = w[i] / m * e; pk = Math.max(pk, Math.abs(o[i])); }
      for (let i = 0; i < n; i++) o[i] /= pk; return o;
    },
  };
  function thBank(c) {
    if (TH.ctx !== c) { TH.ctx = c; TH.bank = {}; }
    for (const k in TH_PARTS) if (!TH.bank[k]) { TH.bank[k] = []; for (let j = 0; j < 3; j++) TH.bank[k].push(mk(c, TH_PARTS[k](c.sampleRate))); }
    return TH.bank;
  }
  const TH_K = 1.1, CLOUD_K = 0.7, CRACK_K = 1.0, DRUM_K = 0.9, STAT_K = 0.2;   // STAT_K：落雷前的電聲另算，照 v0.9.110 的大小（0.2 × 1.1 ≈ 0.8 × 0.28），不跟著雷放大
  //   // 整體音量（離線量過）：v0.9.111 使用者「閃電聲音太小、要驚雷感但不刺耳」「燜雷可以稍大一點點」——雷比 v0.9.110 響約 10 dB（4 kHz 以上的嘶聲佔比 −9 → −23 dB、峰值約 −6 dB），悶雷大 2 dB；雷聲另過一個壓縮器 thBus()
  function thBus(c, out) {   // v0.9.111：雷與悶雷都過這一個壓縮器（一個 AudioContext 一個），驚雷響但頂不到天花板
    if (TH.busCtx === c && TH.busOut === out) return TH.bus;
    const g = c.createGain(), k = c.createDynamicsCompressor(); k.threshold.value = -10; k.knee.value = 6; k.ratio.value = 4; k.attack.value = 0.005; k.release.value = 0.3;
    g.connect(k); k.connect(out); TH.busCtx = c; TH.busOut = out; TH.bus = g; return g;
  }
  function thPlay(c, out, t, buf, gain, pan, muffle) {
    out = thBus(c, out);
    const s = c.createBufferSource(); s.buffer = buf; let last = s;
    if (muffle) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = muffle; f.Q.value = 0.5; last.connect(f); last = f; }
    const g = c.createGain(); g.gain.value = gain; last.connect(g); last = g;
    if (c.createStereoPanner && pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); last.connect(p); last = p; }
    last.connect(out); s.start(t);
  }
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  // o：pan 左右、k 遠近（1 在身邊、越遠越小）、far 0–1（越遠爆裂越弱）、muffle 屋裡（低通）
  SFX.boltWarn = function (o) { o = o || {}; this.play((c, out, t) => { const B = thBank(c); thPlay(c, out, t, pick(B.stat), STAT_K * TH_K * (o.k == null ? 1 : o.k), o.pan, o.muffle ? 1200 : 0); }); };
  SFX.thunder = function (o) {
    o = o || {}; const k = o.k == null ? 1 : o.k, far = o.far || 0, mf = o.muffle ? 700 : 0;
    this.play((c, out, t) => { const B = thBank(c);
      thPlay(c, out, t, pick(B.crack), CRACK_K * TH_K * k * (1 - 0.5 * far), o.pan, mf);
      thPlay(c, out, t + 0.04, pick(B.rumble), TH_K * k, (o.pan || 0) * 0.6, mf ? 900 : 0);
      thPlay(c, out, t, pick(B.drum), DRUM_K * TH_K * k, 0, 0); });
  };
  SFX.cloud = function (o) { o = o || {}; this.play((c, out, t) => { const B = thBank(c); thPlay(c, out, t, pick(B.cloud), CLOUD_K * (o.k == null ? 1 : o.k), o.pan, o.muffle ? 500 : 0); }); };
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
    '齒': (c, o, t, v) => { for (let i = 0; i < 3; i++) { tone(c, o, t + i * 0.15, 1500, 0.05, 0.16 * v, 'square', 900); swoosh(c, o, t + i * 0.15, 3200, 1400, 0.05, 0.1 * v); } },   // 鑿齒：叮叮叮鑿石頭（v0.8.5）
  };
  SFX.beastTypes = Object.keys(BEAST);
  SFX.beast = function (type, soft) {
    const fn = BEAST[type]; if (!fn) { if (!soft) this.tiger(); return; }
    this.play((c, o, t) => fn(c, o, t, soft ? 0.45 : 1));
  };
  SFX.ram = function () { this.play((c, o, t) => { tone(c, o, t, 90, 0.25, 0.4, 'sine', 40); swoosh(c, o, t, 600, 180, 0.22, 0.25); }); };   // 野牛撞磚的悶響
  window.SFX = SFX;
})();

// 第二章（v0.10.0）：順著地維下去／回來的過場聲音。由 scripts/mock/descent-audio.html 搬來（docs/DAILY.md〈一百四十〉〈一百四十一〉，使用者聽過定了），
// 合成的部分一字不改，只把最後寫成 WAV 那一段換成照峰值拉到 0.89、回傳 AudioBuffer；取樣率 48 → 32 kHz（遊戲裡算得快一點，聲音的最高頻約九千赫，夠用）。
// 時刻跟 ch2/descent.js 一樣照樣張的時間（落水 5.05、出來 7.65、地名 10.1）；遊戲從 2.85 息處開始放。
(function (root) {
  'use strict';
  const render = async (UP) => {
  const SR = 32000, DUR = 13.4, HIT = 5.05, E0 = 7.65, TITLE = E0 + 2.45;
  const ac = new OfflineAudioContext(2, Math.ceil(SR * DUR), SR);
  let seed = 12345; const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  // ---------- 底子：總線、混響、壓縮 ----------
  const master = ac.createGain(); master.gain.value = 0.8;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.3;
  master.connect(comp).connect(ac.destination);
  const verb = ac.createConvolver(); verb.buffer = (() => { const len = SR * 3.2, b = ac.createBuffer(2, len, SR); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (rand() * 2 - 1) * Math.pow(1 - i / len, 2.6) * Math.exp(-i / (SR * 0.9)); } return b; })();
  const wet = ac.createGain(); wet.gain.value = 0.42; verb.connect(wet).connect(master);
  const noiseBuf = {}; const mkNoise = (kind) => { if (noiseBuf[kind]) return noiseBuf[kind]; const len = SR * 4, b = ac.createBuffer(1, len, SR), d = b.getChannelData(0); let l = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) { const w = rand() * 2 - 1; if (kind === 'white') d[i] = w; else if (kind === 'brown') { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11; } }
    return (noiseBuf[kind] = b); };
  const noise = (kind, t0, t1) => { const s = ac.createBufferSource(); s.buffer = mkNoise(kind); s.loop = true; s.loopStart = rand() * 2; s.start(t0, rand() * 3); s.stop(t1); return s; };
  const osc = (type, f, t0, t1) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0); o.start(t0); o.stop(t1); return o; };
  const filt = (type, f, q) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q !== undefined) n.Q.value = q; return n; };
  const gain = (v) => { const g = ac.createGain(); g.gain.value = v; return g; };
  const pan = (p) => { const n = ac.createStereoPanner(); n.pan.value = p; return n; };
  const chain = (...ns) => { for (let i = 0; i < ns.length - 1; i++) ns[i].connect(ns[i + 1]); return ns[ns.length - 1]; };
  const send = (node, dry, wetAmt, dark) => { const d = gain(dry); node.connect(d).connect(master); if (wetAmt) { const w = gain(wetAmt); if (dark) node.connect(filt('lowpass', dark, 0.5)).connect(w).connect(verb); else node.connect(w).connect(verb); } };   // dark：送進混響前先低通，尾巴不嘶
  const env = (p, pts) => { p.setValueAtTime(pts[0][1], pts[0][0]); for (let i = 1; i < pts.length; i++) { const [t, v, k] = pts[i]; if (k === 'exp') p.exponentialRampToValueAtTime(Math.max(1e-4, v), t); else p.linearRampToValueAtTime(v, t); } };
  // ---------- 聲音 ----------
  const M = window.MUTE || {};   // 除錯用：window.MUTE = { wind: 1, rustle: 1, bird: 1, qing: 1 } 把某一樣關掉，找是哪一樣在響
  function wind(t0, t1, lvl) {   // 地上的風拂過草（粉紅噪音、低通、慢慢起伏）＋草葉的沙沙
    if (M.wind) return;
    const a = gain(0); chain(noise('pink', t0, t1), filt('lowpass', 850, 0.5), a); env(a.gain, [[t0, 0], [t0 + 0.9, lvl], [t1 - 0.9, lvl], [t1, 0]]);
    const lfo = osc('sine', 0.16, t0, t1), lg = gain(lvl * 0.4); lfo.connect(lg).connect(a.gain); send(a, 1, 0.1);
    if (M.rustle) return;
    // 草葉的沙沙（〈一百四十一〉：原本是高通 3.5k 的白噪音、起伏深，安靜時聽得出兩息一陣的嘶聲——改成粉紅噪音在 3k 附近、小聲、起伏淺而慢、不送混響）
    const r = gain(0); chain(noise('pink', t0, t1), filt('bandpass', 3000, 0.8), filt('lowpass', 5500, 0.5), r); env(r.gain, [[t0, 0], [t0 + 1.2, lvl * 0.07], [t1 - 0.9, lvl * 0.07], [t1, 0]]); const rl = osc('sine', 0.19, t0, t1), rg = gain(lvl * 0.025); rl.connect(rg).connect(r.gain); send(chain(r, pan(0.3)), 1, 0);
  }
  function bird(t, p) {   // 雀叫：兩三聲快的上滑
    if (M.bird) return;
    const n = 2 + Math.floor(rand() * 2); for (let k = 0; k < n; k++) { const s = t + k * 0.11, o = osc('sine', 2600, s, s + 0.09), g = gain(0); o.frequency.setValueAtTime(2500 + rand() * 300, s); o.frequency.exponentialRampToValueAtTime(3700 + rand() * 500, s + 0.045); o.frequency.exponentialRampToValueAtTime(3000, s + 0.085);
      env(g.gain, [[s, 0], [s + 0.01, 0.05], [s + 0.085, 0.0001, 'exp']]); send(chain(o, g, pan(p)), 1, 0.25); }
  }
  function drone(t0, t1, lvl) {   // 紙背的低鳴：棕噪音低通＋一點 55 赫
    const a = gain(0); chain(noise('brown', t0, t1), filt('lowpass', 170, 0.6), a); env(a.gain, [[t0, 0], [t0 + 1.2, lvl], [t1 - 0.8, lvl], [t1, 0]]); send(a, 1, 0.15);
    const o = osc('sine', 55, t0, t1), og = gain(0); env(og.gain, [[t0, 0], [t0 + 1.5, lvl * 0.25], [t1 - 0.8, lvl * 0.25], [t1, 0]]); send(chain(o, og), 1, 0);
  }
  function hum(t0, t1, lvl) {   // 地縫漏下來的光：兩個很輕的高音慢慢起伏
    for (const [f, p] of [[660, -0.2], [990.7, 0.25]]) { const o = osc('sine', f, t0, t1), g = gain(0); env(g.gain, [[t0, 0], [t0 + 1.5, lvl], [t1 - 1, lvl], [t1, 0]]); const l = osc('sine', 0.23 + rand() * 0.2, t0, t1), lg = gain(lvl * 0.6); l.connect(lg).connect(g.gain); send(chain(o, g, pan(p)), 1, 0.4); }
  }
  function drip(t, f, p) {   // 滴水「答」：脆的一下、石頭一點共鳴（不滑音）
    const o = osc('sine', f, t, t + 0.25), g = gain(0); env(g.gain, [[t, 0], [t + 0.003, 0.16], [t + 0.12, 0.0001, 'exp']]); send(chain(o, g, pan(p)), 0.8, 0.6);
    const o2 = osc('sine', f * 2.41, t, t + 0.1), g2 = gain(0); env(g2.gain, [[t, 0], [t + 0.002, 0.05], [t + 0.05, 0.0001, 'exp']]); send(chain(o2, g2, pan(p)), 0.8, 0.5);
  }
  function paperSlide(t, lvl) { const g = gain(0); chain(noise('white', t, t + 0.3), filt('bandpass', 2600, 0.9), g); env(g.gain, [[t, 0], [t + 0.05, lvl], [t + 0.22, 0]]); send(g, 1, 0.1); }
  function tick(t, f, lvl) {   // 按下去的木頭聲
    const o = osc('triangle', f, t, t + 0.12), g = gain(0); env(g.gain, [[t, 0], [t + 0.003, lvl], [t + 0.08, 0.0001, 'exp']]); send(chain(o, g), 1, 0.15);
    const c = gain(0); chain(noise('white', t, t + 0.03), filt('highpass', 2500), c); env(c.gain, [[t, 0], [t + 0.002, lvl * 0.5], [t + 0.02, 0]]); send(c, 1, 0);
  }
  function chime(t, fs, lvl, dec, wetAmt) { fs.forEach((f, i) => { const o = osc('sine', f, t, t + dec + 0.1), g = gain(0); env(g.gain, [[t, 0], [t + 0.005, lvl / (1 + i * 0.6)], [t + dec, 0.0001, 'exp']]); send(chain(o, g), 1, wetAmt); }); }
  function creak(t, lvl) {   // 繩子勒緊的吱聲：窄帶噪音的顆粒
    for (let k = 0; k < 4; k++) { const s = t + k * 0.075 + rand() * 0.02, g = gain(0), f = filt('bandpass', 380 + rand() * 320, 14); chain(noise('white', s, s + 0.12), f, g); f.frequency.linearRampToValueAtTime(f.frequency.value * (1.1 + rand() * 0.2), s + 0.08); env(g.gain, [[s, 0], [s + 0.01, lvl], [s + 0.08, 0]]); send(chain(g, pan(-0.2)), 1, 0.1); }
  }
  function step(t, bright, lvl) {   // 腳步：草地悶、石地亮一點
    const g = gain(0); chain(noise('pink', t, t + 0.15), filt('lowpass', bright ? 900 : 320), g); env(g.gain, [[t, 0], [t + 0.01, lvl], [t + 0.1, 0]]); send(g, 1, bright ? 0.25 : 0.05);
    const o = osc('sine', 72, t, t + 0.15), og = gain(0); env(og.gain, [[t, 0], [t + 0.005, lvl * 0.6], [t + 0.12, 0.0001, 'exp']]); send(chain(o, og), 1, 0);
  }
  function whoosh(t0, t1, f0, f1, lvl) {   // 一陣風聲：帶通掃頻、鐘形起落
    const f = filt('bandpass', f0, 1.1), g = gain(0); chain(noise('pink', t0, t1), f, g); f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t1);
    env(g.gain, [[t0, 0], [t0 + (t1 - t0) * 0.7, lvl], [t1, 0]]); send(g, 1, 0.2);
  }
  function subGlide(t0, t1, f0, f1, lvl) { const o = osc('sine', f0, t0, t1), g = gain(0); o.frequency.exponentialRampToValueAtTime(f1, t1); env(g.gain, [[t0, 0], [t0 + (t1 - t0) * 0.6, lvl], [t1, 0]]); send(chain(o, g), 1, 0); }
  function fall(t0, t1, lvl) {   // 往下墜：風聲越來越急、越來越高；紙的纖維撲撲地掠過；底下一條低音慢慢往上抬；落水前一下子收掉
    const N = 64, curve = (a, b, pw) => Float32Array.from({ length: N }, (_, i) => a + (b - a) * Math.pow(i / (N - 1), pw));
    const f = filt('bandpass', 500, 0.9), g = gain(0); chain(noise('pink', t0, t1 + 0.1), f, g); f.frequency.setValueCurveAtTime(curve(450, 2600, 3), t0, t1 - t0 - 0.15);
    // 風聲從推進縫裡那陣風接下去，一路往上加；帶通後的噪音量起來偏小，另外放大
    const rush = lvl * 2.2;
    g.gain.setValueAtTime(0, t0); g.gain.setValueCurveAtTime(curve(rush * 0.3, rush, 1.4), t0 + 0.01, t1 - t0 - 0.16);
    g.gain.setValueAtTime(rush, t1 - 0.14); g.gain.linearRampToValueAtTime(0.03, t1); g.gain.linearRampToValueAtTime(0, t1 + 0.1); send(g, 1, 0.1);
    const fl = gain(0), fh = filt('highpass', 1800); chain(noise('white', t0, t1 + 0.1), fh, fl); const lfo = osc('square', 12, t0, t1), lg = gain(0); lfo.frequency.linearRampToValueAtTime(30, t1); lfo.connect(lg).connect(fl.gain);
    env(fl.gain, [[t0, 0], [t1 - 0.15, lvl * 0.22], [t1, 0]]); env(lg.gain, [[t0, 0], [t1 - 0.15, lvl * 0.2], [t1, 0]]); send(chain(fl, pan(0.15)), 1, 0.05);
    for (const det of [0, 0.7]) { const o = osc('sawtooth', 98 + det, t0, t1 + 0.1), lp = filt('lowpass', 420, 0.7), og = gain(0); o.frequency.exponentialRampToValueAtTime(131 + det, t1); env(og.gain, [[t0, 0], [t1 - 0.2, lvl * 0.09], [t1, 0]]); send(chain(o, lp, og), 1, 0.1); }
  }
  function qing(t, f0, lvl, wetAmt, soft) {
    if (M.qing) return;   // 磬：石頭的幾個不成倍的泛音，各自長短不一；soft：只留下面三個泛音、短一點、混響先低通（〈一百四十一〉：回到天柱下那一聲原本拖兩息的嘶聲）
    const parts = [[1, 1, 3.6], [2.76, 0.5, 2.3], [5.4, 0.3, 1.5], [8.93, 0.17, 0.9], [13.34, 0.09, 0.6]];
    (soft ? parts.slice(0, 3).map(([r, a, d]) => [r, a, d * 0.8]) : parts).forEach(([r, a, d]) => { const o = osc('sine', f0 * r, t, t + d + 0.1), g = gain(0); env(g.gain, [[t, 0], [t + 0.004, lvl * a], [t + d, 0.0001, 'exp']]); send(chain(o, g), 1, wetAmt, soft ? 2800 : 0); });
  }
  function impact(t, f0) {   // 落水：一聲水滴（短促上揚）、底下一聲悶、濺起水花；接著一聲磬
    const o = osc('sine', 520, t, t + 0.2), g = gain(0); o.frequency.exponentialRampToValueAtTime(1500, t + 0.03); env(g.gain, [[t, 0], [t + 0.004, 0.45], [t + 0.14, 0.0001, 'exp']]); send(chain(o, g), 1, 0.35);
    const lo = osc('sine', 74, t, t + 0.4), lg = gain(0); lo.frequency.exponentialRampToValueAtTime(48, t + 0.3); env(lg.gain, [[t, 0], [t + 0.006, 0.7], [t + 0.32, 0.0001, 'exp']]); send(chain(lo, lg), 1, 0.1);
    for (let k = 0; k < 6; k++) { const s = t + 0.02 + rand() * 0.25, sg = gain(0); chain(noise('white', s, s + 0.12), filt('highpass', 2200 + rand() * 2500), sg); env(sg.gain, [[s, 0], [s + 0.004, 0.09 + rand() * 0.06], [s + 0.06 + rand() * 0.05, 0]]); send(chain(sg, pan(rand() * 1.4 - 0.7)), 1, 0.3); }
    qing(t + 0.03, f0, 0.32, 0.55);
  }
  function swell(t0, dur, lvl, c0, c1) {   // 浪擴出去：左右兩路粉紅噪音低通、截止頻率往下走（越擴越遠），一下起來、慢慢退
    for (const p of [-0.65, 0.65]) { const f = filt('lowpass', c0, 0.7), g = gain(0); chain(noise('pink', t0, t0 + dur + 0.2), f, g); f.frequency.setValueAtTime(c0, t0); f.frequency.exponentialRampToValueAtTime(c1, t0 + dur);
      env(g.gain, [[t0, 0], [t0 + 0.18, lvl], [t0 + dur, 0.0001, 'exp']]); send(chain(g, pan(p)), 1, 0.3); }
    const o = osc('sine', 46, t0, t0 + dur), og = gain(0); env(og.gain, [[t0, 0], [t0 + 0.25, lvl * 0.7], [t0 + dur * 0.8, 0.0001, 'exp']]); send(chain(o, og), 1, 0);
  }
  function rustle(t0, dur, lvl) {   // 紙翻過去的沙沙聲：跟著浪頭，顆粒忽大忽小，越擴越淡、越寬
    const g = gain(0), mod = gain(lvl * 0.7); chain(noise('white', t0, t0 + dur), filt('bandpass', 4200, 0.7), g); chain(noise('white', t0, t0 + dur), filt('lowpass', 35), gain(6), mod).connect(g.gain);
    env(g.gain, [[t0, 0], [t0 + 0.12, lvl * 0.5], [t0 + dur, 0]]); const p = pan(-0.5); p.pan.linearRampToValueAtTime(0.5, t0 + dur); send(chain(g, p), 1, 0.25);
  }
  function pad(t0, t1, fs, lvl, glide) {   // 柔和的和聲：慢起慢落，可以慢慢往上抬
    fs.forEach((f, i) => { for (const det of [-1.5, 1.5]) { const o = osc('sine', f, t0, t1), g = gain(0); o.detune.setValueAtTime(det, t0); o.detune.linearRampToValueAtTime(det + glide * 100, t1); env(g.gain, [[t0, 0], [t0 + (t1 - t0) * 0.35, lvl / (1 + i * 0.4)], [t1, 0]]); send(chain(o, g, pan(det > 0 ? 0.3 : -0.3)), 1, 0.4); } });
  }
  function breath(t0, t1, lvl) { const g = gain(0), f = filt('bandpass', 1300, 2.5); chain(noise('pink', t0, t1), f, g); const l = osc('sine', 0.5, t0, t1), lg = gain(lvl * 0.5); l.connect(lg).connect(g.gain); env(g.gain, [[t0, 0], [t0 + (t1 - t0) * 0.4, lvl], [t1, 0]]); send(g, 1, 0.3); }
  function gong(t, f0, lvl) {   // 低的鑼：幾個泛音、長尾巴、起頭微微往下滑
    [[1, 1, 6], [1.47, 0.6, 4.5], [2.09, 0.45, 3.4], [2.56, 0.3, 2.6], [3.9, 0.2, 1.8], [5.2, 0.12, 1.2]].forEach(([r, a, d]) => { const o = osc('sine', f0 * r * 1.012, t, t + d + 0.2), g = gain(0); o.frequency.exponentialRampToValueAtTime(f0 * r, t + 0.4); env(g.gain, [[t, 0], [t + 0.02, lvl * a], [t + d, 0.0001, 'exp']]); send(chain(o, g), 1, 0.6); });
  }
  // ---------- 排時間 ----------
  if (!UP) { wind(0, 3.95, 0.16); bird(0.7, -0.6); bird(2.0, 0.5); bird(3.1, -0.2); }
  else { drone(0, 3.95, 0.22); hum(0, 3.95, 0.012); drip(0.8, 1650, -0.5); drip(2.2, 1420, 0.4); drip(3.15, 1780, -0.1); }
  paperSlide(0.35, 0.05); tick(1.25, 880, 0.22); tick(1.85, 660, 0.25); chime(1.86, [784, 1176], 0.06, 0.8, 0.2);
  if (!UP) creak(2.27, 0.16); else creak(2.45, 0.12);
  step(2.62, UP, 0.28); step(2.84, UP, 0.24);
  whoosh(2.85, 3.8, 300, 1900, 0.15); subGlide(2.9, 3.8, 90, 40, 0.16);   // 往縫裡推：別蓋過落水
  fall(3.55, HIT, 0.62);
  impact(HIT, UP ? 523.25 : 392);
  swell(HIT + 0.02, 2.2, 0.26, 1100, 260); rustle(HIT + 0.05, 1.9, 0.14);
  swell(6.4, 1.8, 0.09, 700, 220); qing(6.42, (UP ? 523.25 : 392) / 2, 0.08, 0.7);   // 餘波：小一點、軟一點，磬的回聲低八度
  breath(5.6, 8.1, 0.05); pad(5.7, 8.2, UP ? [261.6, 392, 523.3] : [196, 293.7, 392], 0.035, 2);
  if (!UP) chime(6.76, [1568, 2349], 0.045, 0.6, 0.2);   // 「燈帽變了」
  whoosh(E0 - 0.05, E0 + 1.5, 1600, 380, 0.18);
  if (!UP) { drone(E0 + 0.15, DUR, 0.2); hum(E0 + 0.4, DUR, 0.011); drip(E0 + 1.6, 1550, 0.45); drip(E0 + 3.5, 1720, -0.4); drip(E0 + 5.1, 1480, 0.2);
    pad(E0 + 1.0, E0 + 4.2, [220, 330, 440], 0.04, 0); gong(TITLE, 98, 0.22); }
  else { wind(E0 + 0.5, DUR, 0.15); bird(E0 + 1.6, 0.4); bird(E0 + 3.2, -0.5); bird(E0 + 4.8, 0.2); qing(TITLE, 659.3, 0.16, 0.6); }
    const buf = await ac.startRendering(), L = buf.getChannelData(0), Rt = buf.getChannelData(1); let peak = 0; for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rt[i]));
    const k = peak > 0 ? 0.89 / peak : 1; for (let i = 0; i < L.length; i++) { L[i] *= k; Rt[i] *= k; }
    return buf;
  };
  const cache = {};
  root.CH2_AUDIO = { render, get(up) { const k = up ? 'up' : 'down'; return cache[k] || (cache[k] = render(!!up).catch((e) => { delete cache[k]; throw e; })); } };
})(window);

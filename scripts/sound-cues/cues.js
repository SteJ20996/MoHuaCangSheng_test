// cues.js —— 提示聲試聽稿（v0.9.122 起，還沒進遊戲）：魄的低語、獸撲上來前的一聲、燈帽的蠟燭快燒完、灶火快熄；另加「遠洋」一處背景聲
// 跟 src/sfx.js、src/amb.js 同一套做法：全用 Web Audio 現場合成，沒有錄音檔。每個聲音是 (c, out, t, o) 的函式，
// 即時播（接在 SFX.out 後面）跟離線量響度（OfflineAudioContext）用同一份。
(function (root) {
  'use strict';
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

  // ---------- 五、遠洋（背景聲一處，照 src/amb.js 的 SCENES 寫法）：沒有拍岸；長長的湧、海上的風、船板與繩子的聲音、遠處偶爾一道浪頭 ----------
  const OPEN_SEA = { id: 'opensea', trim: 4.2, name: '遠洋', en: 'Open sea', where: '船上、水裡，方圓十五格裡沒有陸地', desc: '長長的湧一起一伏（十秒上下一回）、海上的風一陣一陣、浪輕拍船身、船板吱呀、帆繩偶爾抖一下；遠處偶爾一道浪頭碎開的嘶。沒有拍岸，也沒有海鷗。', verb: [1.4, 0.35, 0.5],
    build(k) {
      { const f = k.filt('lowpass', 130, 0.5), g = k.gain(0.05); k.chain(k.loop('brown'), f, g); k.send(g, 0); k.drift([[g.gain, 0.025, 0.09], [f.frequency, 95, 190]], 8, 13, 3.2); }   // 湧：很低、很慢地起伏
      { const f = k.filt('bandpass', 650, 0.45), g = k.gain(0.012); k.chain(k.loop('pink'), f, g); k.send(g, -0.3, 0.1); k.drift([[g.gain, 0.006, 0.03], [f.frequency, 420, 950]], 2.5, 6, 1.6); }   // 海上的風
      { const f = k.filt('highpass', 5200, 0.6), g = k.gain(0.002); k.chain(k.loop('white'), f, g); k.send(g, 0.35, 0.1); k.drift([[g.gain, 0.0008, 0.005]], 3, 7, 2); }   // 風裡的細嘶
      k.every(2.4, 5.2, (t) => { const p = k.R(-0.5, 0.5); k.hit(t, { kind: 'pink', type: 'lowpass', f: k.R(260, 420), q: 0.8, dur: k.R(0.35, 0.6), att: 0.03, vol: k.R(0.05, 0.1), pan: p, wet: 0.15 }); k.hit(t + 0.03, { kind: 'white', f: 1400, q: 0.8, dur: 0.25, att: 0.02, vol: 0.018, pan: p, wet: 0.2 }); }, 0.6);   // 浪拍船身
      k.every(5, 11, (t) => {   // 船板吱呀：鋸齒波過窄帶通，音高往上滑一點
        const f0 = k.R(75, 115), dur = k.R(0.35, 0.75), os = k.c.createOscillator(), bp = k.filt('bandpass', k.R(950, 1450), 11), g = k.c.createGain(), p = k.R(-0.6, 0.6);
        os.type = 'sawtooth'; os.frequency.setValueAtTime(f0, t); os.frequency.linearRampToValueAtTime(f0 * k.R(1.15, 1.4), t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        k.chain(os, bp, g); k.send(g, p, 0.25); os.start(t); os.stop(t + dur + 0.05);
      }, 2);
      k.every(9, 18, (t) => { const n = Math.round(k.R(4, 8)), p = k.R(-0.4, 0.4); for (let i = 0; i < n; i++) k.hit(t + i * k.R(0.06, 0.09), { kind: 'pink', f: 1100, q: 1.2, dur: 0.05, att: 0.004, vol: 0.03 * (1 - i / n * 0.6), pan: p, wet: 0.1 }); }, 4);   // 帆繩抖一下
      k.every(8, 16, (t) => { const p = k.R(-0.8, 0.8), up = k.R(1.2, 2.2); k.hit(t, { kind: 'white', type: 'highpass', f: 2600, f1: 1800, q: 0.6, dur: up + 1.6, att: up, vol: 0.022, pan: p, wet: 0.5 }); }, 5);   // 遠處一道浪頭碎開
    } };

  root.CUES = { noise, Whisper, whisperLevel, WHISPER_R, WARN, pounceWarn, candleLow, fireLow, OPEN_SEA };
})(typeof window !== 'undefined' ? window : globalThis);

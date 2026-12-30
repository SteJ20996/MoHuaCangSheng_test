// 墨畫蒼生 · 背景聲（v0.9.109 試聽稿，v0.9.116 使用者定放進遊戲）：全靠 Web Audio 現場合成，沒有錄音檔，接在 sfx.js 的 SFX.ambOut 後面（v0.9.225 起跟音效分開調）。
// 遊戲裡照人站的地方挑一處（game.js 的 ambScene()），這裡最後那段 AMB.want()／halt()／dim()／setVol() 管換處、淡入淡出與大小。
// 每一處是幾層連續的「底」（風、水、火、蟲鳴的噪聲經濾波，慢慢起伏）加上隨機出現的「事件」（鳥、浪、鐘、木魚、水滴……）。
// 同一套程式可以即時播（Runner.start），也可以離線算成檔案（Runner 掛在 OfflineAudioContext 上，tick 到結尾）。
(function (root) {
  'use strict';
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  // ---------- 緩衝：噪聲與顆粒質地（頭尾交疊，循環接得上） ----------
  function seam(d, f) { const n = d.length; for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; } }
  function noiseBuf(c, secs, kind, rnd) {
    const sr = c.sampleRate, n = Math.floor(sr * secs), f = Math.floor(sr * 0.08), b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < n; i++) {
      const w = rnd() * 2 - 1;
      if (kind === 'white') d[i] = w * 0.5;
      else if (kind === 'pink') { b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; }
      else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    }
    seam(d, f); b.loop0 = f / sr; return b;
  }
  function grainBuf(c, secs, perSec, grain, rnd) {   // 密的顆粒（雨點、水泡、沙粒、蟲鳴）先算成一段，循環著放，省得每秒開幾十個節點
    const sr = c.sampleRate, n = Math.floor(sr * secs), f = Math.floor(sr * 0.1), b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    const count = Math.round(secs * perSec);
    for (let j = 0; j < count; j++) grain(d, Math.floor(rnd() * (n - f)), sr, rnd);
    seam(d, f); b.loop0 = f / sr; return b;
  }
  function impulse(c, secs, decay, damp, rnd) {   // 殘響：兩聲道衰減的噪聲，越後面越暗
    const sr = c.sampleRate, n = Math.floor(sr * secs), b = c.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0;
      for (let i = 0; i < n; i++) { const t = i / sr, a = Math.min(0.95, damp * (0.3 + t / secs)); lp = lp * a + (rnd() * 2 - 1) * (1 - a); d[i] = lp * Math.exp(-t / decay) * (i < sr * 0.004 ? i / (sr * 0.004) : 1); }
    }
    return b;
  }

  // ---------- 一處的播放器 ----------
  function Runner(c, dest, scene, seed) {
    const rnd = rng(seed || 1), R = (a, b) => a + rnd() * (b - a);
    const bus = c.createGain(); bus.gain.value = 0.0001; bus.connect(dest);
    const trim = c.createGain(); trim.gain.value = scene.trim || 1; trim.connect(bus);
    let conv = null; const wetIn = c.createGain();
    if (scene.verb) { conv = c.createConvolver(); conv.buffer = impulse(c, scene.verb[0], scene.verb[1], scene.verb[2], rnd); wetIn.connect(conv); conv.connect(trim); }
    const loops = [], evs = [], bufs = {};
    const k = {
      c, out: trim, rnd, R, pick: (a) => a[Math.floor(rnd() * a.length)], t0: c.currentTime,
      noise(kind) { return bufs[kind] || (bufs[kind] = noiseBuf(c, kind === 'brown' ? 7.3 : kind === 'pink' ? 6.1 : 4.7, kind, rnd)); },
      loop(buf) { if (typeof buf === 'string') buf = k.noise(buf); const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = buf.loop0 || 0; s.loopEnd = buf.duration; s.start(c.currentTime, (buf.loop0 || 0) + rnd() * (buf.duration - (buf.loop0 || 0))); loops.push(s); return s; },
      grains(secs, perSec, grain) { return grainBuf(c, secs, perSec, grain, rnd); },
      filt(type, f, q) { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q != null) x.Q.value = q; return x; },
      gain(v) { const g = c.createGain(); g.gain.value = v; return g; },
      pan(x) { if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = x; return p; } return c.createGain(); },
      chain(...ns) { for (let i = 0; i < ns.length - 1; i++) ns[i].connect(ns[i + 1]); return ns[ns.length - 1]; },
      send(node, pan, wet) {   // 接到這一處的出口：pan 左右、wet 進殘響多少
        const p = k.pan(pan || 0); node.connect(p); p.connect(trim);
        if (conv && wet) { const g = k.gain(wet); p.connect(g); g.connect(wetIn); }
        return p;
      },
      every(a, b, fn, first) { evs.push({ a, b, fn, next: k.t0 + (first != null ? first : R(0, b)) }); },
      drift(list, a, b, tc) {   // 底慢慢起伏：每隔 a–b 息挑一個新的目標，照 tc 滑過去；list 裡幾個參數同進退
        k.every(a, b, (t) => { const r = rnd(); for (const [p, lo, hi] of list) p.setTargetAtTime(lo + r * (hi - lo), t, tc); }, 0);
      },
      // 單音：f0 → f1 滑音、包絡、可帶顫音
      tone(t, o) {
        const os = c.createOscillator(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f0, t);
        if (o.f1) os.frequency.exponentialRampToValueAtTime(o.f1, t + (o.glide || o.dur));
        if (o.vib) { const l = c.createOscillator(), lg = k.gain(o.vib[1]); l.frequency.value = o.vib[0]; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + o.dur + 0.1); }
        const g = c.createGain(), att = o.att || 0.005; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol, t + att);
        if (o.hold) g.gain.setValueAtTime(o.vol, t + att + o.hold);
        g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
        let last = os; os.connect(g); last = g;
        if (o.bp) { const f = k.filt('bandpass', o.bp, o.q || 2); g.connect(f); last = f; }
        k.send(last, o.pan, o.wet); os.start(t); os.stop(t + o.dur + 0.05);
      },
      // 一下噪聲：敲、爆、沙
      hit(t, o) {
        const s = c.createBufferSource(); s.buffer = k.noise(o.kind || 'white');
        const f = k.filt(o.type || 'bandpass', o.f, o.q != null ? o.q : 1.5), g = c.createGain(), att = o.att || 0.002;
        if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
        k.chain(s, f, g); k.send(g, o.pan, o.wet); s.start(t, rnd() * 3); s.stop(t + o.dur + 0.05);
      },
      // 鐘、鈴：幾個不成整數倍的泛音各自衰減
      bell(t, o) {
        for (const [r, a, d] of o.parts) {
          const os = c.createOscillator(); os.frequency.value = o.f * r * (1 + (rnd() - 0.5) * 0.002);
          const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol * a, t + (o.att || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
          os.connect(g); k.send(g, o.pan, o.wet); os.start(t); os.stop(t + d + 0.05);
        }
      },
    };
    scene.build(k);
    const self = {
      scene, bus,
      tick(until) { for (const e of evs) while (e.next < until) { try { e.fn(e.next); } catch (err) { /* 一聲失敗不影響其他 */ } e.next += R(e.a, e.b); } },
      start(fade) {   // 即時：淡入、每 0.2 息往前排 2.5 息的事件（背景分頁的計時器一秒才走一下，多排一點才不會斷）
        const t = c.currentTime; bus.gain.setValueAtTime(0.0001, t); bus.gain.exponentialRampToValueAtTime(1, t + (fade || 2));
        self.tick(t + 2.5); self.timer = setInterval(() => self.tick(c.currentTime + 2.5), 200); return self;
      },
      stop(fade) {
        const t = c.currentTime, f = fade || 1.5; clearInterval(self.timer);
        bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t); bus.gain.exponentialRampToValueAtTime(0.0001, t + f);
        for (const s of loops) { try { s.stop(t + f + 0.1); } catch (e) { /* 已停 */ } }
        setTimeout(() => { try { bus.disconnect(); } catch (e) { /* 已斷 */ } }, (f + 1.5) * 1000);
      },
      offline(dur, fade) {   // 離線：頭尾各淡 fade 息，事件一次排到結尾
        bus.gain.setValueAtTime(0.0001, 0); bus.gain.exponentialRampToValueAtTime(1, fade); bus.gain.setValueAtTime(1, dur - fade); bus.gain.exponentialRampToValueAtTime(0.0001, dur);
        self.tick(dur);
      },
    };
    return self;
  }

  // ---------- 常用的聲音 ----------
  function windBed(k, o) {   // 風：粉紅噪聲過帶通，音量與音色一起慢慢起伏；o.hiss 另加一層高頻（草葉、雪粒、沙）
    const { c } = k;
    for (const pan of o.pans || [-0.5, 0.5]) {
      const f = k.filt(o.type || 'bandpass', (o.lo + o.hi) / 2, o.q != null ? o.q : 0.5), g = k.gain(o.gain[0]);
      k.chain(k.loop(o.src || 'pink'), f, g); const list = [[g.gain, o.gain[0], o.gain[1]], [f.frequency, o.lo, o.hi]];
      if (o.hiss) { const hf = k.filt('highpass', o.hiss[0]), hg = k.gain(o.hiss[1]); k.chain(k.loop(o.hissSrc || 'white'), hf, hg); k.send(hg, pan, o.wet); list.push([hg.gain, o.hiss[1], o.hiss[2]]); }
      k.send(g, pan, o.wet); k.drift(list, o.gap ? o.gap[0] : 1.5, o.gap ? o.gap[1] : 4.5, o.tc || 1.4);
    }
  }
  function chirps(k, t, o) {   // 一串鳥叫：每一聲是一個掃頻的短音
    let at = t; const n = Math.round(k.R(o.n[0], o.n[1]));
    for (let i = 0; i < n; i++) {
      const f0 = k.R(o.f[0], o.f[1]), dur = k.R(o.dur[0], o.dur[1]);
      k.tone(at, { f0, f1: f0 * k.R(o.slide[0], o.slide[1]), dur, vol: o.vol * k.R(0.6, 1), att: 0.004, pan: o.pan, wet: o.wet, vib: o.vib });
      at += dur + k.R(o.gap[0], o.gap[1]);
    }
    return at;
  }
  function plip(k, t, f, vol, pan, wet) {   // 水滴：一聲往下掉的短音，起頭一點脆
    k.tone(t, { f0: f, f1: f * 0.55, glide: 0.03, dur: 0.09, vol, pan, wet, att: 0.002 });
    k.hit(t, { f: f * 2.4, q: 3, dur: 0.012, vol: vol * 0.25, pan, wet });
  }

  function drop(k, t, f, vol, pan, wet) {   // 簷下滴水落在石階上：「答」一下脆的、石階一點共鳴、底下一聲悶的，偶爾濺起一點水花；不滑音（往下滑的純音聽起來像雷射）
    k.hit(t, { type: 'highpass', f: 1500, q: 0.7, dur: 0.008, att: 0.0005, vol, pan, wet });
    k.hit(t, { f, q: 9, dur: 0.08, att: 0.001, vol: vol * 3, pan, wet });
    k.hit(t, { type: 'lowpass', f: 500, q: 0.7, dur: 0.04, att: 0.001, vol: vol * 0.9, pan, wet });
    if (k.rnd() < 0.35) k.hit(t + k.R(0.05, 0.11), { type: 'highpass', f: 2500, q: 0.7, dur: 0.012, att: 0.0005, vol: vol * 0.35, pan: pan + k.R(-0.1, 0.1), wet });
  }
  // ---------- 各處 ----------
  const SCENES = [
    { id: 'grass', trim: 2.85, name: '草原（晝）', en: 'Grassland, day', where: '草、花、田', desc: '風吹過草（低的風聲＋高的草葉沙沙，一起起伏）、高空雲雀一長串顫音、草蟲嘶嘶、偶爾幾聲麻雀。', verb: [1.2, 0.5, 0.5],
      build(k) {
        windBed(k, { lo: 380, hi: 820, q: 0.55, gain: [0.03, 0.12], hiss: [4500, 0.002, 0.014], gap: [1.6, 4.5], tc: 1.3 });
        const larkPan = k.R(-0.5, 0.5);
        k.every(7, 15, (t) => chirps(k, t, { n: [22, 48], f: [2600, 4900], dur: [0.035, 0.07], slide: [0.85, 1.3], gap: [0.01, 0.05], vol: 0.055, pan: larkPan + k.R(-0.1, 0.1), wet: 0.25 }), 1.5);
        k.every(3, 8, (t) => { const n = Math.round(k.R(10, 28)), rate = k.R(17, 24), f = k.R(6500, 9000), pan = k.R(-0.8, 0.8); for (let i = 0; i < n; i++) k.hit(t + i / rate, { f, q: 5, dur: 0.018, vol: 0.07 * (0.5 + 0.5 * Math.sin(Math.PI * i / n)), pan }); }, 0.5);
        k.every(10, 22, (t) => chirps(k, t, { n: [2, 4], f: [3300, 4300], dur: [0.05, 0.08], slide: [0.7, 0.85], gap: [0.06, 0.12], vol: 0.06, pan: k.R(-0.7, 0.7), wet: 0.15 }));
      } },
    { id: 'night', trim: 3.55, name: '夜野（蟲鳴）', en: 'Fields at night', where: '晴夜的屋外', desc: '幾隻蟋蟀各唧各的（音高、快慢、左右都不同）、一片細細的蟲鳴、很輕的夜風；遠處偶爾貓頭鷹兩聲。', verb: [2.2, 0.8, 0.6],
      build(k) {
        windBed(k, { lo: 250, hi: 500, q: 0.5, gain: [0.008, 0.03], gap: [3, 7], tc: 2.5 });
        const trill = k.grains(5.3, 46, (d, i0, sr, rnd) => { const f = 2900 + rnd() * 120, n = Math.floor(sr * 0.012), a = 0.5 + rnd() * 0.5; for (let i = 0; i < n && i0 + i < d.length; i++) d[i0 + i] += Math.sin(2 * Math.PI * f * i / sr) * Math.sin(Math.PI * i / n) * a; });
        { const g = k.gain(0.012), am = k.c.createOscillator(), amg = k.gain(0.004); am.frequency.value = 0.11; am.connect(amg); amg.connect(g.gain); am.start(); k.chain(k.loop(trill), g); k.send(g, -0.35, 0.2); }
        for (let j = 0; j < 5; j++) {
          const f = k.R(3900, 4900), per = k.R(0.42, 0.75), pulses = Math.round(k.R(3, 5)), pan = k.R(-0.9, 0.9), vol = k.R(0.012, 0.03);
          k.every(per * 0.97, per * 1.03, (t) => { for (let i = 0; i < pulses; i++) k.tone(t + i * 0.034, { f0: f, dur: 0.022, vol, att: 0.003, pan, wet: 0.2 }); }, k.R(0, 1));
        }
        k.every(25, 45, (t) => { const pan = k.R(-0.6, 0.6); k.tone(t, { f0: 400, f1: 360, dur: 0.55, vol: 0.05, att: 0.08, pan, wet: 0.5 }); k.tone(t + 0.85, { f0: 395, f1: 355, dur: 0.35, vol: 0.04, att: 0.06, pan, wet: 0.5 }); k.tone(t + 1.3, { f0: 390, f1: 350, dur: 0.6, vol: 0.045, att: 0.08, pan, wet: 0.5 }); }, 6);
      } },
    { id: 'forest', trim: 5.37, name: '樹林', en: 'Forest', where: '木、林、森、竹', desc: '樹梢的風（低）與樹葉嘩嘩（一陣一陣）、幾種小鳥輪流唱、遠處布穀兩聲、偶爾啄木鳥篤篤篤。', verb: [1.8, 0.6, 0.55],
      build(k) {
        windBed(k, { type: 'lowpass', lo: 260, hi: 480, q: 0.3, gain: [0.015, 0.05], gap: [2, 6], tc: 1.8 });
        for (const pan of [-0.6, 0.6]) {   // 樹葉：陣風（慢）乘上葉子抖（快）
          const f = k.filt('bandpass', 2800, 0.6), gust = k.gain(0.01), flut = k.gain(0.5);
          k.chain(k.loop('white'), f, gust, flut); k.send(flut, pan, 0.1);
          k.drift([[gust.gain, 0.004, 0.05]], 2, 6, 1.5); k.drift([[flut.gain, 0.3, 1]], 0.12, 0.5, 0.08);
        }
        k.every(4, 10, (t) => { const s = Math.floor(k.R(0, 3)), pan = k.R(-0.8, 0.8);
          if (s === 0) chirps(k, t, { n: [6, 12], f: [3200, 4200], dur: [0.04, 0.06], slide: [0.6, 0.75], gap: [0.02, 0.04], vol: 0.075, pan, wet: 0.3 });   // 滴哩哩往下
          else if (s === 1) { const a = k.R(2300, 2700); for (let i = 0; i < 3; i++) { k.tone(t + i * 0.5, { f0: a, f1: a * 1.25, dur: 0.16, vol: 0.07, att: 0.02, pan, wet: 0.3 }); k.tone(t + i * 0.5 + 0.2, { f0: a * 1.25, f1: a * 0.9, dur: 0.18, vol: 0.06, att: 0.02, pan, wet: 0.3 }); } }   // 兩聲一組，像在問話
          else chirps(k, t, { n: [3, 6], f: [4500, 6000], dur: [0.02, 0.035], slide: [1.1, 1.5], gap: [0.05, 0.1], vol: 0.05, pan, wet: 0.3 }); }, 1);
        k.every(18, 32, (t) => { const pan = k.R(-0.7, 0.7); for (let r = 0; r < 2; r++) { k.tone(t + r * 1.1, { f0: 690, f1: 675, dur: 0.28, vol: 0.07, att: 0.03, pan, wet: 0.55, type: 'sine' }); k.tone(t + r * 1.1 + 0.33, { f0: 575, f1: 560, dur: 0.42, vol: 0.065, att: 0.03, pan, wet: 0.55 }); } }, 5);   // 布穀
        k.every(25, 50, (t) => { const pan = k.R(-0.8, 0.8), n = Math.round(k.R(12, 20)), rate = k.R(15, 19); for (let i = 0; i < n; i++) { const a = 0.09 * (1 - i / n * 0.6); k.hit(t + i / rate, { f: 1300, q: 4, dur: 0.03, vol: a, pan, wet: 0.35 }); k.tone(t + i / rate, { f0: 820, dur: 0.025, vol: a * 0.5, pan, wet: 0.35 }); } }, 9);   // 啄木鳥
      } },
    { id: 'sea', trim: 3.16, name: '海邊', en: 'Seashore', where: '灘、海邊兩三格內', desc: '浪一道一道湧上來、拍碎、退回去拖著一片細沫聲；低低的海湧一直在；偶爾海鷗叫。', verb: [1, 0.4, 0.4],
      build(k) {
        { const f = k.filt('lowpass', 170, 0.5), g = k.gain(0.06); k.chain(k.loop('brown'), f, g); k.send(g, 0); }
        { const f = k.filt('lowpass', 600, 0.4), g = k.gain(0.02); k.chain(k.loop('pink'), f, g); k.send(g, 0.2); k.drift([[g.gain, 0.01, 0.03]], 2, 5, 1.5); }
        k.every(6.5, 10.5, (t) => {   // 一道浪：湧上來（低通打開、變大）→ 拍碎 → 退回的細沫
          const pan = k.R(-0.4, 0.4), up = k.R(1.8, 2.6), big = k.R(0.6, 1);
          { const s = k.c.createBufferSource(); s.buffer = k.noise('pink'); const f = k.filt('lowpass', 200, 0.7), g = k.gain(0.0001);
            f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(1600, t + up); f.frequency.exponentialRampToValueAtTime(350, t + up + 3);
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4 * big, t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + up + 3.5);
            k.chain(s, f, g); k.send(g, pan, 0.1); s.start(t, k.R(0, 3)); s.stop(t + up + 3.6); }
          k.hit(t + up - 0.05, { kind: 'white', f: 2200, q: 0.5, dur: 1.3, att: 0.08, vol: 0.18 * big, pan, wet: 0.15 });
          { const s = k.c.createBufferSource(); s.buffer = k.noise('white'); const f = k.filt('highpass', 3800, 0.5), g = k.gain(0.0001), t1 = t + up + 0.3;
            g.gain.setValueAtTime(0.0001, t1); g.gain.exponentialRampToValueAtTime(0.05 * big, t1 + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t1 + 3.8);
            f.frequency.setValueAtTime(3800, t1); f.frequency.exponentialRampToValueAtTime(6500, t1 + 3.5);
            k.chain(s, f, g); k.send(g, pan * 0.6, 0.1); s.start(t1, k.R(0, 3)); s.stop(t1 + 3.9); }
        }, 0.3);
        k.every(12, 28, (t) => { const pan = k.R(-0.8, 0.8), n = Math.round(k.R(1, 4)); for (let i = 0; i < n; i++) { const t1 = t + i * k.R(0.35, 0.55), f = k.R(1250, 1450);
          k.tone(t1, { type: 'sawtooth', f0: f * 0.8, f1: f * 1.15, glide: 0.08, dur: 0.32, vol: 0.03, att: 0.02, bp: 1700, q: 3, pan, wet: 0.4, vib: [28, 25] }); } }, 4);
      } },
    { id: 'stream', trim: 2.95, name: '溪川', en: 'Stream', where: '川、河邊', desc: '溪水嘩嘩、石縫間一串串咕嘟的小水泡（兩層，不會聽出循環）、低低的水流聲；偶爾溪邊的鳥。', verb: [1, 0.4, 0.5],
      build(k) {
        const bub = (lo, hi, amp) => (d, i0, sr, rnd) => { const f = lo + rnd() * (hi - lo), dur = 0.02 + rnd() * 0.06, n = Math.floor(sr * dur), a = amp * (0.3 + rnd() * 0.7); let ph = 0; for (let i = 0; i < n && i0 + i < d.length; i++) { const x = i / n, ff = f * (1 + 0.9 * x * x); ph += 2 * Math.PI * ff / sr; d[i0 + i] += Math.sin(ph) * Math.exp(-x * 5) * Math.min(1, i / 40) * a; } };
        { const g = k.gain(0.06); k.chain(k.loop(k.grains(5.3, 34, bub(500, 1500, 0.6))), g); k.send(g, -0.45, 0.15); }
        { const g = k.gain(0.05); k.chain(k.loop(k.grains(6.7, 28, bub(700, 2200, 0.6))), g); k.send(g, 0.45, 0.15); }
        for (const pan of [-0.5, 0.5]) { const f = k.filt('bandpass', 1300, 0.45), g = k.gain(0.05); k.chain(k.loop('pink'), f, g); k.send(g, pan); k.drift([[g.gain, 0.03, 0.07], [f.frequency, 900, 1800]], 0.15, 0.6, 0.1); }
        { const f = k.filt('lowpass', 300, 0.5), g = k.gain(0.035); k.chain(k.loop('brown'), f, g); k.send(g, 0); }
        k.every(10, 22, (t) => chirps(k, t, { n: [3, 7], f: [3800, 5200], dur: [0.03, 0.05], slide: [0.8, 1.2], gap: [0.04, 0.09], vol: 0.03, pan: k.R(-0.8, 0.8), wet: 0.2 }), 3);
      } },
    { id: 'temple', trim: 2.82, name: '寺廟', en: 'Temple', where: '地標「寺」附近', desc: '大鐘每半分鐘左右撞一下，嗡嗡地餘音很長；木魚一段一段地敲；簷角風鈴叮噹；底下是庭院裡很輕的風。殘響開得大。', verb: [5.5, 2.4, 0.55],
      build(k) {
        windBed(k, { lo: 300, hi: 600, q: 0.5, gain: [0.006, 0.02], gap: [3, 8], tc: 2.5 });
        k.every(26, 36, (t) => {   // 梵鐘：先一聲悶的撞擊，接著不成整數倍的泛音各自拖長
          const f = k.R(96, 104);
          k.hit(t, { kind: 'brown', type: 'lowpass', f: 300, q: 0.7, dur: 0.25, vol: 0.15, wet: 0.4 });
          k.bell(t, { f, vol: 0.09, wet: 0.5, att: 0.006, parts: [[0.5, 0.5, 14], [0.502, 0.35, 13], [1, 1, 10], [1.19, 0.6, 7], [1.5, 0.45, 6], [2, 0.55, 5], [2.51, 0.3, 3.5], [2.66, 0.25, 3], [3.01, 0.2, 2.5], [4.07, 0.12, 1.6], [5.2, 0.07, 1]] });
        }, 1);
        let beat = 0, phrase = 0;
        k.every(0.72, 0.78, (t) => {   // 木魚：一段十六到二十四下，停一會兒再敲
          if (!phrase) { phrase = Math.round(k.R(16, 24)); beat = 0; }
          if (beat < phrase) { const a = beat === 0 ? 1.15 : k.R(0.85, 1); k.tone(t, { f0: 560, f1: 520, dur: 0.14, vol: 0.09 * a, att: 0.002, pan: -0.25, wet: 0.3 }); k.tone(t, { f0: 1210, dur: 0.05, vol: 0.04 * a, att: 0.001, pan: -0.25, wet: 0.3 }); k.hit(t, { f: 2600, q: 2, dur: 0.008, vol: 0.05 * a, pan: -0.25, wet: 0.3 }); }
          beat++; if (beat > phrase + Math.round(k.R(8, 14))) phrase = 0;
        }, 4);
        k.every(6, 16, (t) => { const n = Math.round(k.R(1, 4)), pan = k.R(0.3, 0.8); for (let i = 0; i < n; i++) k.bell(t + i * k.R(0.15, 0.5), { f: k.pick([2637, 2960, 3322, 3520, 3951]), vol: 0.02, wet: 0.35, pan, parts: [[1, 1, 1.6], [2.76, 0.4, 0.8], [5.4, 0.2, 0.4]] }); }, 2);
      } },
    { id: 'hearth', trim: 4.03, name: '屋裡（灶火）', en: 'Indoors by the stove', where: '屋裡、灶旁三格內', desc: '灶裡的柴火嗶剝作響（細碎的爆裂聲＋偶爾一聲大的）、火苗呼呼的底、屋外悶悶的風、木頭房子偶爾吱一聲。', verb: [0.6, 0.2, 0.6],
      build(k) {
        { const f = k.filt('lowpass', 320, 0.6), g = k.gain(0.06); k.chain(k.loop('brown'), f, g); k.send(g, -0.2, 0.1); k.drift([[g.gain, 0.03, 0.09]], 0.08, 0.3, 0.06); }
        { const f = k.filt('bandpass', 1500, 0.8), g = k.gain(0.004); k.chain(k.loop('white'), f, g); k.send(g, -0.2); k.drift([[g.gain, 0.002, 0.007]], 0.3, 1, 0.2); }
        windBed(k, { type: 'lowpass', lo: 150, hi: 260, q: 0.4, gain: [0.015, 0.06], gap: [2, 6], tc: 1.8, pans: [0.4] });
        k.every(0.04, 0.35, (t) => { const big = k.rnd() < 0.08; k.hit(t, { f: big ? k.R(900, 1600) : k.R(1800, 6000), q: big ? 1.2 : 2.5, dur: big ? k.R(0.02, 0.05) : k.R(0.003, 0.012), vol: big ? k.R(0.12, 0.25) : k.R(0.01, 0.07), pan: k.R(-0.4, 0), wet: 0.15 }); }, 0);
        k.every(15, 32, (t) => k.tone(t, { type: 'sawtooth', f0: k.R(90, 130), f1: k.R(70, 160), dur: k.R(0.3, 0.6), vol: 0.012, att: 0.05, bp: 420, q: 4, pan: k.R(0.2, 0.7), wet: 0.3, vib: [k.R(9, 14), 6] }), 7);
      } },
    { id: 'rainroom', trim: 3.39, name: '屋裡聽雨', en: 'Rain heard indoors', where: '下雨時在屋裡（晴耕雨讀）', desc: '雨打在瓦上，悶悶的一片（屋外的雨聲隔了一層）、瓦上細碎的雨點、簷下的水一滴一滴答在石階上、雨勢一陣大一陣小。', verb: [0.7, 0.25, 0.6],
      build(k) {
        const lp = k.filt('lowpass', 1000, 0.5), g = k.gain(0.07); k.chain(k.loop('pink'), lp, g); k.send(g, 0);
        const lp2 = k.filt('lowpass', 1000, 0.5), g2 = k.gain(0.06); k.chain(k.loop('pink'), lp2, g2); k.send(g2, 0.6);
        const pat = k.grains(5.9, 160, (d, i0, sr, rnd) => { const n = Math.floor(sr * (0.002 + rnd() * 0.004)), a = (0.2 + rnd() * 0.8) * 0.6; let lpz = 0; for (let i = 0; i < n && i0 + i < d.length; i++) { lpz = lpz * 0.4 + (rnd() * 2 - 1) * 0.6; d[i0 + i] += lpz * a * (1 - i / n); } });
        const pf = k.filt('bandpass', 3200, 0.7), pg = k.gain(0.05); k.chain(k.loop(pat), pf, pg); k.send(pg, -0.3, 0.1);
        k.drift([[g.gain, 0.04, 0.1], [g2.gain, 0.03, 0.09], [pg.gain, 0.025, 0.07], [lp.frequency, 800, 1300]], 4, 10, 3);
        const drips = [[k.R(1900, 2400), k.R(0.7, 1.0), -0.6], [k.R(1500, 1800), k.R(1.2, 1.8), 0.5]];
        for (const [f, per, pan] of drips) k.every(per * 0.75, per * 1.3, (t) => drop(k, t, f * k.R(0.95, 1.05), 0.3, pan, 0.2), k.R(0, 1));
      } },
    { id: 'snow', trim: 4.17, name: '雪原', en: 'Snowfield', where: '雪地', desc: '冷風在雪原上嗚嗚地吹（窄頻的風，像從縫裡擠過去）、雪粒細細刷過、低低的悶響；偶爾一兩聲遠處的烏鴉。', verb: [2.5, 1, 0.6],
      build(k) {
        for (const [pan, lo, hi] of [[-0.6, 330, 620], [0.6, 450, 900]]) { const f = k.filt('bandpass', lo, 9), g = k.gain(0.03); k.chain(k.loop('pink'), f, g); k.send(g, pan, 0.2); k.drift([[f.frequency, lo, hi], [g.gain, 0.01, 0.08]], 2, 6, 1.6); }
        { const f = k.filt('lowpass', 140, 0.5), g = k.gain(0.06); k.chain(k.loop('brown'), f, g); k.send(g, 0); k.drift([[g.gain, 0.03, 0.1]], 3, 7, 2); }
        windBed(k, { type: 'highpass', lo: 4500, hi: 6500, q: 0.4, gain: [0.002, 0.014], src: 'white', gap: [1.5, 4], tc: 1 });
        k.every(18, 40, (t) => { const pan = k.R(-0.8, 0.8), n = Math.round(k.R(1, 3)); for (let i = 0; i < n; i++) k.tone(t + i * 0.42, { type: 'sawtooth', f0: 640, f1: 560, dur: 0.28, vol: 0.02, att: 0.015, bp: 1250, q: 2.5, pan, wet: 0.5, vib: [70, 40] }); }, 6);
      } },
    { id: 'desert', trim: 4.22, name: '大漠', en: 'Desert', where: '漠、漠丘', desc: '乾熱的風一陣陣（低沉、空曠）、風大時沙粒沙沙地刮過、偶爾高空一聲鷹唳。', verb: [2, 0.6, 0.5],
      build(k) {
        windBed(k, { lo: 220, hi: 600, q: 0.6, gain: [0.025, 0.11], gap: [2, 6], tc: 1.8 });
        const sand = k.grains(6.3, 220, (d, i0, sr, rnd) => { const a = (rnd() * 0.8 + 0.2) * 0.5; d[i0] += a; if (i0 + 1 < d.length) d[i0 + 1] -= a * 0.7; });
        for (const pan of [-0.5, 0.5]) { const f = k.filt('highpass', 2500, 0.5), g = k.gain(0.02); k.chain(k.loop(sand), f, g); k.send(g, pan); k.drift([[g.gain, 0.003, 0.05]], 2, 6, 1.6); }
        k.every(25, 45, (t) => { const pan = k.R(-0.7, 0.7); k.tone(t, { f0: 2350, f1: 2100, dur: 0.9, vol: 0.03, att: 0.08, hold: 0.3, pan, wet: 0.5, vib: [7, 35] }); k.tone(t + 0.95, { f0: 2050, f1: 1500, dur: 0.6, vol: 0.022, att: 0.03, pan, wet: 0.5, vib: [8, 30] }); }, 5);
      } },
    { id: 'cave', trim: 2.54, name: '洞窟', en: 'Cave', where: '洞、窟', desc: '洞裡低低的悶響、幾處水滴各滴各的（回聲很長、很暗）、洞口遠遠的風聲嗚咽。', verb: [4, 1.6, 0.85],
      build(k) {
        { const f = k.filt('lowpass', 95, 0.6), g = k.gain(0.12); k.chain(k.loop('brown'), f, g); k.send(g, 0); }
        { const f = k.filt('bandpass', 210, 6), g = k.gain(0.02); k.chain(k.loop('pink'), f, g); k.send(g, 0.6, 0.4); k.drift([[f.frequency, 170, 260], [g.gain, 0.005, 0.03]], 3, 8, 2.5); }
        for (let j = 0; j < 4; j++) { const f = k.R(900, 2100), per = k.R(2, 5), pan = k.R(-0.8, 0.8), vol = k.R(0.04, 0.08); k.every(per * 0.85, per * 1.2, (t) => plip(k, t, f * k.R(0.98, 1.02), vol, pan, 0.5), k.R(0, per)); }
      } },
    { id: 'marsh', trim: 7.33, name: '沼澤', en: 'Marsh', where: '沼', desc: '幾隻青蛙此起彼落地呱呱、水面偶爾冒一個悶悶的大泡、一層濕熱的蟲鳴；風幾乎不動。', verb: [1.4, 0.5, 0.6],
      build(k) {
        windBed(k, { lo: 250, hi: 450, q: 0.5, gain: [0.005, 0.015], gap: [3, 8], tc: 2.5 });
        { const f = k.filt('bandpass', 5200, 3), g = k.gain(0.01), am = k.c.createOscillator(), amg = k.gain(0.008); am.frequency.value = 38; am.connect(amg); amg.connect(g.gain); am.start(); k.chain(k.loop('white'), f, g); k.send(g, 0.4, 0.2); }
        for (let j = 0; j < 4; j++) {
          const f = k.R(140, 260), rate = k.R(22, 34), pan = k.R(-0.9, 0.9), vol = k.R(0.12, 0.2);
          k.every(1.5, 5, (t) => { const n = Math.round(k.R(2, 5)); for (let i = 0; i < n; i++) { const t1 = t + i * k.R(0.35, 0.6), dur = k.R(0.18, 0.32), m = Math.round(dur * rate);
            for (let p = 0; p < m; p++) k.tone(t1 + p / rate, { type: 'sawtooth', f0: f * (1 + 0.15 * p / m), dur: 0.6 / rate, vol, att: 0.003, bp: k.R(600, 900), q: 1.5, pan, wet: 0.25 }); } }, k.R(0, 3));
        }
        k.every(6, 14, (t) => { const f = k.R(160, 280), pan = k.R(-0.6, 0.6); k.tone(t, { f0: f, f1: f * 2, glide: 0.06, dur: 0.12, vol: 0.1, att: 0.01, pan, wet: 0.3 }); }, 2);
      } },
    // 遠洋（v0.9.123）：船上、水裡的深海（world.deepSea：淼、方圓十八格沒有陸地與灘）。沒有拍岸，換成長長的湧、海上的風、浪拍船身、船板、帆繩
    { id: 'opensea', trim: 4.2, name: '遠洋', en: 'Open sea', where: '船上、水裡的深海（淼，方圓十八格沒有陸地與灘）', desc: '長長的湧一起一伏（十秒上下一回）、海上的風一陣一陣、浪輕拍船身、船板吱呀、帆繩偶爾抖一下；遠處偶爾一道浪頭碎開的嘶。沒有拍岸，也沒有海鷗。', verb: [1.4, 0.35, 0.5],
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
    } },
  ];

  // ---------- 遊戲裡（v0.9.116）：一次放一處，換處時舊的淡出、新的淡入（交疊三息） ----------
  // 大小：暫停面板「背景聲」那一條（0–100，存 xieyi.amb，預設 60），照 v^1.6 換成增益再乘 AMB_K；
  // 暫停或開著任何介面時壓到三成（halt），屋外下雨壓到一半（dim）；靜音（N）收起。
  const AMB_K = 1.5, VOL_KEY = 'xieyi.amb', VOL_DEF = 60, HALT_K = 0.3, FADE = 3;
  const M = { node: null, ctx: null, run: null, id: '', vol: null, halted: false, dimK: 1, seed: 1 };
  function volGet() { if (M.vol != null) return M.vol; let v = VOL_DEF; try { const s = localStorage.getItem(VOL_KEY); if (s != null && s !== '' && isFinite(+s)) v = Math.max(0, Math.min(100, Math.round(+s))); } catch (e) { /* 讀不到照預設 */ } return (M.vol = v); }
  function level() { const v = volGet() / 100; return Math.max(0.0001, AMB_K * Math.pow(v, 1.6) * (M.halted ? HALT_K : 1) * M.dimK); }
  function ready() { const S = root.SFX; if (!S || !S.ctx || !S.out || S.muted) return null; if (M.ctx !== S.ctx) { M.ctx = S.ctx; M.node = S.ctx.createGain(); M.node.gain.value = level(); M.node.connect(S.bgOut ? S.bgOut() : S.out); M.run = null; M.id = ''; } return S.ctx; }
  function setLevel(tc) { if (!M.node) return; const t = M.ctx.currentTime; M.node.gain.cancelScheduledValues(t); M.node.gain.setTargetAtTime(level(), t, tc || 0.4); }
  function stopRun(fade) { if (M.run) { try { M.run.stop(fade); } catch (e) { /* 已停 */ } } M.run = null; M.id = ''; }
  const API = {
    want(id) {   // 要放哪一處（'' 是不放）；跟現在一樣就不動
      id = id || ''; const c = ready();
      if (!c) { stopRun(0.5); return; }
      if (id === M.id) return;
      stopRun(FADE);
      const sc = SCENES.find(s => s.id === id); if (!sc) return;
      if (c.state === 'suspended') { try { c.resume(); } catch (e) { /* 等使用者按鍵 */ } }
      M.seed = (M.seed * 1103515245 + 12345) >>> 0 || 1;
      try { M.run = Runner(c, M.node, sc, M.seed).start(FADE); M.id = id; } catch (e) { M.run = null; M.id = ''; }
    },
    current() { return M.id; },
    halt(on) { on = !!on; if (on !== M.halted) { M.halted = on; setLevel(on ? 0.25 : 0.6); } },
    dim(k) { k = Math.max(0, Math.min(1, k)); if (Math.abs(k - M.dimK) > 1e-3) { M.dimK = k; setLevel(1.2); } },
    vol() { return volGet(); },
    setVol(v) { M.vol = Math.max(0, Math.min(100, Math.round(+v || 0))); try { localStorage.setItem(VOL_KEY, String(M.vol)); } catch (e) { /* 存不進去這一回照用 */ } setLevel(0.08); },
    sync() { const S = root.SFX; if (!S || S.muted || !S.ctx) stopRun(0.4); },   // 靜音時收起；開回來由下一回 want() 接上
    stop() { stopRun(0.5); },
    state() { return { base: +(AMB_K * Math.pow(volGet() / 100, 1.6)).toFixed(4), id: M.id, vol: volGet(), gain: M.node ? +M.node.gain.value.toFixed(4) : 0, level: +level().toFixed(4), halted: M.halted, dim: M.dimK }; },
  };
  root.AMB = Object.assign({ SCENES, Runner, rng, AMB_K }, API);
})(typeof window !== 'undefined' ? window : globalThis);

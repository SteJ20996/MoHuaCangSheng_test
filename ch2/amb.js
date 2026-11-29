// 第二章：紙背（幽都）的背景聲（v0.10.75 試聽稿 scripts/ambience-ch2/；v0.10.76 使用者：「跟著你的建議走」，五種全收，docs/DAILY.md〈二百二十九〉〈二百三十〉）。
// 掛在 src/amb.js 的 AMB 上（同一個 Runner、同一套 k.loop／filt／tone／hit／bell），加五處 ch2: true 的；在哪裡放哪一處由 back.js 的 ambScene() 挑：
//   囟、塊尖的大廳＝丁 yd-hall；若木根下＝丙 yd-roots；黑水邊＝乙 yd-black；透以後地上白天＝戊 yd-lit；別處＝甲 yd-tunnel。
// 每一處的底都一樣：很低的悶響（紙身）＋紙一繃一鬆（十秒上下一回，像慢慢呼吸）；上面各加這一處自己的聲音。響度都調到跟洞窟一樣（−28 LUFS，scripts/ambience-ch2/render.mjs 量）。
(function (root) {
  'use strict';
  const A = root.AMB; if (!A || !A.SCENES) return;
  const plip = (k, t, f, vol, pan, wet) => { k.tone(t, { f0: f, f1: f * 0.55, glide: 0.03, dur: 0.09, vol, pan, wet, att: 0.002 }); k.hit(t, { f: f * 2.4, q: 3, dur: 0.012, vol: vol * 0.25, pan, wet }); };
  function paperBed(k, o) {   // 紙身的悶響＋一呼一吸的繃
    { const f = k.filt('lowpass', o.low || 75, 0.6), g = k.gain(o.body == null ? 0.1 : o.body); k.chain(k.loop('brown'), f, g); k.send(g, 0); }
    { const f = k.filt('bandpass', 150, 1.2), g = k.gain(0.0001); k.chain(k.loop('pink'), f, g); k.send(g, 0, 0.3);
      const br = o.breath || [9, 15];
      k.every(br[0], br[1], (t) => { const up = k.R(2.5, 4), v = k.R(0.03, 0.06) * (o.breathK == null ? 1 : o.breathK); g.gain.setTargetAtTime(v, t, up / 3); g.gain.setTargetAtTime(0.0001, t + up, k.R(1.2, 2)); f.frequency.setTargetAtTime(k.R(120, 190), t, up / 2); }, k.R(1, 4)); }
  }
  function fibres(k, t, o) {   // 紙的纖維繃緊：一串很乾、很細的劈啪
    const n = Math.round(k.R(o.n[0], o.n[1])), pan = k.R(-0.8, 0.8), span = k.R(0.2, 0.6);
    for (let i = 0; i < n; i++) k.hit(t + k.R(0, span), { kind: 'white', f: k.R(2200, 4200), q: 3, dur: k.R(0.004, 0.01), att: 0.0005, vol: o.vol * k.R(0.4, 1), pan: pan + k.R(-0.1, 0.1), wet: o.wet == null ? 0.3 : o.wet });
  }
  function creak(k, t, o) {   // 吱呀：鋸齒波過窄帶通，音高往上滑一點（根、繩）
    const f0 = k.R(o.f[0], o.f[1]), dur = k.R(o.dur[0], o.dur[1]), os = k.c.createOscillator(), bp = k.filt('bandpass', k.R(o.bp[0], o.bp[1]), 9), g = k.c.createGain(), p = k.R(-0.7, 0.7);
    os.type = 'sawtooth'; os.frequency.setValueAtTime(f0, t); os.frequency.linearRampToValueAtTime(f0 * k.R(1.1, 1.3), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    k.chain(os, bp, g); k.send(g, p, o.wet == null ? 0.4 : o.wet); os.start(t); os.stop(t + dur + 0.05);
  }
  function drone(k, fs, vol, rate) {   // 很輕的暖聲：幾個正弦，音量慢慢起伏
    const g = k.gain(vol), lfo = k.c.createOscillator(), lg = k.gain(vol * 0.45); lfo.frequency.value = rate; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    for (const f of fs) { const os = k.c.createOscillator(); os.frequency.value = f * (1 + (k.rnd() - 0.5) * 0.003); os.connect(g); os.start(); }
    k.send(g, 0, 0.35);
  }
  const YD = [
    { id: 'yd-tunnel', ch2: true, trim: 3.8, ch: '幽', name: '甲・紙背的地道', en: 'Back of the paper: tunnels', where: '紙背大部分的地方（地道、空腔、坦）',
      desc: '很低的悶響是紙身；十秒上下紙一繃一鬆，像慢慢呼吸；偶爾一串很乾的細碎劈啪，是紙的纖維被扯緊；遠處幾滴水，回聲又長又暗；地縫那頭透一點風。比洞窟空、乾、悶。',
      verb: [5, 2.2, 0.9],
      build(k) {
        paperBed(k, {});
        k.every(4, 9, (t) => fibres(k, t, { n: [3, 9], vol: 0.03 }), 2);
        for (let j = 0; j < 2; j++) { const f = k.R(520, 950), per = k.R(5, 10), pan = k.R(-0.8, 0.8); k.every(per * 0.8, per * 1.3, (t) => plip(k, t, f * k.R(0.97, 1.03), k.R(0.025, 0.045), pan, 0.65), k.R(1, per)); }
        { const f = k.filt('bandpass', 300, 3), g = k.gain(0.004); k.chain(k.loop('pink'), f, g); k.send(g, -0.5, 0.5); k.drift([[g.gain, 0.0015, 0.008], [f.frequency, 240, 380]], 4, 9, 2.5); }
      } },
    { id: 'yd-black', ch2: true, trim: 2.54, ch: '黑', name: '乙・黑水邊', en: 'By the black water', where: '黑水、淖、泥四五格內（東南最多）',
      desc: '黑水很稠，拍岸拍得慢、拍得悶；隔一陣冒一個大泡「咕」；淖泥偶爾吸一口氣。紙身的悶響壓低一點，水聲在前面。',
      verb: [2.6, 1.2, 0.8],
      build(k) {
        paperBed(k, { body: 0.08, breathK: 0.6 });
        for (const pan of [-0.4, 0.4]) { const f = k.filt('lowpass', 240, 0.7), g = k.gain(0.04); k.chain(k.loop('brown'), f, g); k.send(g, pan, 0.2); k.drift([[g.gain, 0.015, 0.075], [f.frequency, 160, 320]], 2.5, 5, 1.1); }
        k.every(3, 8, (t) => { const f = k.R(62, 88), pan = k.R(-0.6, 0.6); k.tone(t, { f0: f, f1: f * 1.8, glide: 0.12, dur: 0.24, vol: k.R(0.08, 0.13), att: 0.012, pan, wet: 0.3 }); k.hit(t + 0.1, { kind: 'pink', type: 'lowpass', f: 320, q: 0.8, dur: 0.09, att: 0.004, vol: 0.05, pan, wet: 0.3 }); }, 1.5);
        k.every(8, 15, (t) => k.hit(t, { kind: 'pink', type: 'lowpass', f: 520, f1: 190, q: 0.9, dur: k.R(0.5, 0.8), att: 0.08, vol: 0.045, pan: k.R(-0.7, 0.7), wet: 0.25 }), 5);
      } },
    { id: 'yd-roots', ch2: true, trim: 3.14, ch: '根', name: '丙・若木根下', en: 'Under a Ruomu root', where: '若木的根下四五格內',
      desc: '根梢的若華帶一點暖：很輕的一層和音慢慢起伏；螢火一點一點，像極小的鈴；根偶爾吱呀一聲，是地上那棵樹在風裡搖。這是紙背最安心的地方。',
      verb: [3, 1.5, 0.75],
      build(k) {
        paperBed(k, { body: 0.07, breathK: 0.5 });
        drone(k, [110, 164.8, 220.4], 0.006, 0.09);
        k.every(0.8, 2.6, (t) => k.bell(t, { f: k.R(2400, 3600), parts: [[1, 1, 0.9], [2.76, 0.35, 0.5], [5.4, 0.12, 0.25]], vol: k.R(0.006, 0.012), pan: k.R(-0.9, 0.9), wet: 0.55 }), 0.5);
        k.every(10, 22, (t) => creak(k, t, { f: [55, 80], dur: [0.6, 1.2], bp: [380, 520], vol: 0.035, wet: 0.45 }), 4);
        { const f = k.filt('bandpass', 6500, 1.5), g = k.gain(0.0015); k.chain(k.loop('white'), f, g); k.send(g, 0.3, 0.4); k.drift([[g.gain, 0.0005, 0.003]], 3, 7, 2); }
      } },
    { id: 'yd-hall', ch2: true, trim: 3.78, ch: '廳', name: '丁・塊尖的大廳', en: 'A great hall at a plate’s tip', where: '三塊紙塊尖的大廳（窮奇、檮杌、饕餮卡著的地方）、囟',
      desc: '又大又空：一層嗚嗚的空腔風聲，殘響拖得很長；隔一陣骨縫裡一聲悶悶的「咚」，接著細沙從頂上簌簌落下。紙的呼吸也比別處深。',
      verb: [7, 3, 0.93],
      build(k) {
        paperBed(k, { body: 0.12, low: 60, breath: [12, 20], breathK: 1.3 });
        { const f = k.filt('bandpass', 170, 5), g = k.gain(0.012); k.chain(k.loop('pink'), f, g); k.send(g, -0.3, 0.6); k.drift([[g.gain, 0.004, 0.022], [f.frequency, 130, 230]], 4, 9, 2.8); }
        { const f = k.filt('bandpass', 340, 6), g = k.gain(0.005); k.chain(k.loop('pink'), f, g); k.send(g, 0.4, 0.6); k.drift([[g.gain, 0.002, 0.01], [f.frequency, 280, 420]], 5, 11, 3); }
        k.every(12, 25, (t) => {
          const pan = k.R(-0.6, 0.6); k.hit(t, { kind: 'pink', type: 'lowpass', f: 110, q: 0.7, dur: 0.9, att: 0.01, vol: 0.14, pan, wet: 0.8 });
          const n = Math.round(k.R(8, 18)), t1 = t + k.R(0.2, 0.5), span = k.R(1.2, 2.2);
          for (let i = 0; i < n; i++) k.hit(t1 + span * Math.pow(k.rnd(), 1.6), { kind: 'white', type: 'highpass', f: 3500, q: 0.7, dur: 0.005, att: 0.0005, vol: k.R(0.006, 0.012), pan: pan + k.R(-0.2, 0.2), wet: 0.5 });
        }, 3);
      } },
    { id: 'yd-lit', ch2: true, trim: 4.76, ch: '透', name: '戊・透以後（地上白天）', en: 'After Through, by day', where: '結局「透」以後，地上白天時的紙背',
      desc: '光透下來以後：紙背還是紙背，可是隔著紙聽得到地上——悶悶的鳥叫、悶悶的風；若華的暖聲多了一層。紙的呼吸變淺。晚上照舊回到甲。',
      verb: [2.2, 0.9, 0.6],
      build(k) {
        paperBed(k, { body: 0.06, breathK: 0.45 });
        drone(k, [220, 330], 0.004, 0.07);
        { const f = k.filt('lowpass', 420, 0.6), g = k.gain(0.008); k.chain(k.loop('pink'), f, g); k.send(g, 0.2, 0.2); k.drift([[g.gain, 0.003, 0.014], [f.frequency, 300, 600]], 2.5, 6, 1.6); }
        k.every(4, 10, (t) => { let at = t; const n = Math.round(k.R(2, 5)), pan = k.R(-0.8, 0.8); for (let i = 0; i < n; i++) { const f0 = k.R(2000, 3600), dur = k.R(0.05, 0.14); k.tone(at, { f0, f1: f0 * k.R(0.8, 1.3), dur, vol: k.R(0.012, 0.022), att: 0.004, bp: 900, q: 0.7, pan, wet: 0.3 }); at += dur + k.R(0.04, 0.12); } }, 2);
        k.every(9, 16, (t) => plip(k, t, k.R(700, 1000), 0.02, k.R(-0.7, 0.7), 0.4), 6);
      } },
  ];
  for (const s of YD) if (!A.SCENES.some(x => x.id === s.id)) A.SCENES.push(s);
})(typeof window !== 'undefined' ? window : globalThis);

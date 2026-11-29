// 第二章（v0.10.77）：粗麻繩斷的聲音（使用者：「用粗麻繩，剪繩那下也換成同一聲」，docs/DAILY.md〈二百三十三〉〈二百三十四〉）
// 遊戲裡說這繩「麻搓的，繃得像鐵」。照真的粗麻繩斷：繃緊時纖維一下一下黏住又滑開的嘎吱、纖維一根一根崩開的細碎劈啪越來越密，
// 一聲乾而悶、不帶音高的爆裂，繃緊的力一下鬆開的悶響，斷頭回彈抽過空氣，甩在紙上一聲輕拍。原本這兩處用的是 SFX.ram（野牛撞磚那一聲）。
// 全靠 Web Audio：先在 JS 裡算成一段聲音（每個 AudioContext、每股一份，用到才算；同一股每次算出來一樣），接在 sfx.js 的 SFX.out 後面，靜音時不出聲。
// 用到的地方：ending.js 斷的結局四股一股一股斷（照畫面，繃緊從斷前半息起）；back.js 的 doCut()（立冬之戰拿刀劍剪繩：刀下去就斷，從斷那一下起放，不等繃緊）。
// 試聽稿 scripts/end-music/ 也用這一份。
(function (root) {
  'use strict';
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const STRAIN = [0.6, 0.45, 0.45, 0.45], PAN = [-0.45, -0.4, 0.4, 0.45], VOL = 0.62, CUT_PRE = 0.06;   // 每股繃多久、從哪一邊來（畫面上左上、左下、右下、右上）、多大；刀剪從斷前 0.06 息起放（只留最後幾聲劈啪）
  const KIDS = ['NE', 'SE', 'SW', 'NW'];   // 第幾股：照 ending.js 的 KIDS
  function arr(sr, seed, strain) {
    const rnd = rng(seed), n = Math.floor(sr * (strain + 0.8)), d = new Float32Array(n), B0 = Math.floor(sr * strain);
    const lpK = (fc) => 1 - Math.exp(-2 * Math.PI * fc / sr);
    // 1) 嘎吱：黏滑的一下一下，越繃越密（每秒 14 → 40 下），每下敲響兩個低的共振
    for (let t = 0; t < strain;) {
      const u = t / strain, i0 = Math.floor(t * sr), amp = (0.05 + 0.25 * u) * (0.6 + 0.8 * rnd());
      for (const [f, tau] of [[330 + 90 * rnd(), 0.011], [820 + 260 * rnd(), 0.005]]) { const w = 2 * Math.PI * f / sr, L = Math.min(n - i0, Math.floor(tau * sr * 6)); for (let i = 0; i < L; i++) d[i0 + i] += amp * Math.sin(w * i) * Math.exp(-i / (tau * sr)); }
      t += (0.7 + 0.6 * rnd()) / (14 + 26 * u * u);
    }
    // 2) 纖維崩開：零星的細碎劈啪，越接近斷越密（每秒 3 → 70 下）
    for (let t = strain * 0.2; t < strain;) {
      const u = (t - strain * 0.2) / (strain * 0.8), i0 = Math.floor(t * sr), L = Math.floor(sr * (0.003 + 0.004 * rnd())), a = (0.06 + 0.32 * u) * (0.5 + rnd()), kh = lpK(700), kl = lpK(2200);
      let lo = 0, l1 = 0, l2 = 0; for (let i = 0; i < L && i0 + i < n; i++) { const x = (rnd() * 2 - 1) * Math.exp(-i / (L * 0.35)); lo += kh * (x - lo); l1 += kl * ((x - lo) - l1); l2 += kl * (l1 - l2); d[i0 + i] += 1.6 * a * l2; }   // 高通 700＋兩段低通 2200：乾的劈啪，不是亮的嘶
      t += (0.4 + 1.2 * rnd()) / (3 + 67 * Math.pow(u, 2.2));
    }
    // 3) 斷：乾而悶的爆裂（濾掉最亮與最低的），跟著崩的幾根纖維，繃緊的力鬆開的悶響（140 → 50 赫）
    { const k1 = lpK(1900), k2 = lpK(180); let a1 = 0, b1 = 0, a2 = 0; const L = Math.floor(sr * 0.09);
      for (let i = 0; i < L && B0 + i < n; i++) { const x = (rnd() * 2 - 1) * Math.exp(-i / (sr * 0.013)); a1 += k1 * (x - a1); b1 += k1 * (a1 - b1); a2 += k2 * (b1 - a2); d[B0 + i] += 3.4 * (b1 - a2); } }   // 兩段低通 1900、高通 180：悶而乾
    for (let j = 0, m = 4 + Math.floor(rnd() * 3); j < m; j++) { const i0 = B0 + Math.floor(sr * (0.006 + 0.09 * rnd())), L = Math.floor(sr * (0.003 + 0.004 * rnd())), a = 0.3 + 0.4 * rnd(), k = lpK(1600); let l1 = 0, l2 = 0; for (let i = 0; i < L && i0 + i < n; i++) { const x = (rnd() * 2 - 1) * Math.exp(-i / (L * 0.4)); l1 += k * (x - l1); l2 += k * (l1 - l2); d[i0 + i] += 1.5 * a * l2; } }
    { let ph = 0; const L = Math.floor(sr * 0.35); for (let i = 0; i < L && B0 + i < n; i++) { const t = i / sr; ph += 2 * Math.PI * (50 + 90 * Math.exp(-t / 0.05)) / sr; d[B0 + i] += 0.5 * Math.sin(ph) * Math.exp(-t / 0.075) * Math.min(1, i / (sr * 0.002)); } }
    // 4) 回彈：斷頭抽過空氣，帶通從 1300 掃到 220 赫
    { const L = Math.floor(sr * 0.42), i0 = B0 + Math.floor(sr * 0.01); let y1 = 0, y2 = 0;
      for (let i = 0; i < L && i0 + i < n; i++) {
        const t = i / sr, f = 1300 * Math.pow(220 / 1300, t / 0.42), w = 2 * Math.PI * f / sr, r = 0.985, x = rnd() * 2 - 1;
        const y = x * (1 - r) * 2 + 2 * r * Math.cos(w) * y1 - r * r * y2; y2 = y1; y1 = y;
        d[i0 + i] += 0.55 * y * Math.min(1, t / 0.025) * Math.exp(-t / 0.12);
      } }
    // 5) 甩在紙上一聲輕拍
    { const i0 = B0 + Math.floor(sr * (0.32 + 0.06 * rnd())), L = Math.floor(sr * 0.05), k = lpK(1200); let lo = 0, ph = 0;
      for (let i = 0; i < L && i0 + i < n; i++) { const t = i / sr, x = (rnd() * 2 - 1) * Math.exp(-t / 0.008); lo += k * (x - lo); ph += 2 * Math.PI * 95 / sr; d[i0 + i] += 0.3 * lo + 0.18 * Math.sin(ph) * Math.exp(-t / 0.02); } }
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= 0.95 / (pk || 1);
    for (let i = 0, L = Math.floor(sr * 0.08); i < L; i++) d[n - 1 - i] *= i / L;
    return d;
  }
  const BANKS = new WeakMap();
  function buffer(c, i) {
    let m = BANKS.get(c); if (!m) BANKS.set(c, m = {});
    const k = Math.max(0, Math.min(3, i | 0));
    if (!m[k]) { const a = arr(c.sampleRate, 41 + k * 7, STRAIN[k]), b = c.createBuffer(1, a.length, c.sampleRate); b.getChannelData(0).set(a); m[k] = b; }
    return m[k];
  }
  // 在 AudioContext 的 when 那一刻斷，接到 dest；o.cut：刀剪（從斷前一點點起放、不帶繃緊、在正中）；回傳那個聲源（停得掉）
  function play(c, dest, when, i, o) {
    o = o || {}; const k = Math.max(0, Math.min(3, i | 0)), buf = buffer(c, k), src = c.createBufferSource(); src.buffer = buf;
    const g = c.createGain(); g.gain.value = VOL * (o.vol == null ? 1 : o.vol); let p = g;
    const pan = o.pan != null ? o.pan : o.cut ? 0 : PAN[k];
    if (pan && c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); }
    src.connect(g); p.connect(dest);
    if (o.cut) src.start(Math.max(c.currentTime, when), STRAIN[k] - CUT_PRE); else src.start(Math.max(c.currentTime, when - STRAIN[k]), Math.max(0, c.currentTime - (when - STRAIN[k])));
    src.onended = () => { try { src.disconnect(); g.disconnect(); if (p !== g) p.disconnect(); } catch (e) { /* 已斷 */ } };
    return src;
  }
  // 遊戲裡：照 sfx.js 的規矩（沒有聲音、靜音時不出聲）。不帶 cut：繃緊從現在起、STRAIN 息後斷；帶 cut：現在就斷
  function snap(i, o) {
    const S = root.SFX; o = o || {}; if (!S || !S.ctx || S.muted || !S.out) return null;
    if (S.ctx.state === 'suspended') S.ctx.resume();
    const k = typeof i === 'string' ? Math.max(0, KIDS.indexOf(i)) : i;
    try { return play(S.ctx, S.out, S.ctx.currentTime + (o.cut ? 0 : STRAIN[k | 0]), k, o); } catch (e) { return null; }
  }
  root.CH2_ROPE = { STRAIN, PAN, VOL, CUT_PRE, KIDS, arr, buffer, play, snap };
})(typeof window !== 'undefined' ? window : globalThis);

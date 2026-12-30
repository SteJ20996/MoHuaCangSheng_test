// 墨畫蒼生 · 戰鬥音樂（2026-11-25 試聽稿；v0.10.58 進遊戲，使用者：「照建議」——所有大魔王戰一起接，DAILY〈二百零八〉五、〈二百一十〉）：跟三隻大魔王（封豨、修蛇、大風）與共工打的時候放，蓋掉周圍的背景聲。
// 旋律借第二支預告〈戰〉（stejoy 的 tools/fight/music.py）：
//   同一個調——羽調五聲 A C D E G；同樣的和聲——小魔王一段 Am F C G、大魔王一段 Am F G Em、共工一段 A 的持續音；
//   同樣的伴奏型——八分音符的斷奏「根、五、三、五」（大魔王一段是「根、三、五」三個一組，跟八分音符錯開），太鼓落在三三二；
//   片頭那串撥弦 D–G–E–C–A（一路往下）當主題，片尾的和弦 A–D–E–A 當回答，共工一段「鼓越來越密、每一下間隔乘 0.94」當段落之間的推進。
// 比預告清脆：預告的弦樂斷奏、銅管、人聲都是鋸齒波與正弦，這裡主要換成撥的、敲的——琵琶（主題，長音用輪指）、揚琴（伴奏）、箏（刮奏、分解和弦）、
//   大阮（低音），太鼓、堂鼓、木魚、小鈸、鈸、大鑼；撥弦用 Karplus–Strong 算，起音乾淨、泛音很快收掉。銅管只留短短的一下。
// 比預告激昂：快兩成（大魔王每分鐘 144 拍、共工 152 拍，預告 120），主題在第二段一句比一句高一級（模進），段落之間有鼓的加花、箏的刮奏，偶爾整段升高一個全音。
// 留給攻擊預警的空間：預警多在 1–4 kHz，這裡長音都在 1 kHz 以下，1–4 kHz 只有撥弦與鼓的起音；總線在 2.2 kHz 一帶整體再壓 4.5 dB，
// 遊戲裡預警響的時候可以再叫 clear(秒數) 讓開那一段（選用）。
//
// 全靠 Web Audio 現場合成，沒有音檔：樂器的聲音先用 JS 算成短的緩衝（每個 AudioContext 一份，用到才算），照拍子往前排 1.5 息；
// 連續的長音（人聲般的墊底、低音）用振盪器。stop() 時所有排好的、正在響的聲音一起收掉，振盪器全停、節點全斷。
// 用法：FIGHT_MUSIC.start(ctx, dest, { kind: 'boss'|'gong', intensity: 0–1, seed })、FIGHT_MUSIC.setIntensity(x)、FIGHT_MUSIC.stop(fade, 'win')；
// 遊戲裡可以直接 FIGHT_MUSIC.want('boss'|'gong'|'')（接在 sfx.js 的 SFX.out 後面，靜音時不放）。離線：create(ctx, dest, opts).offline(秒數)。
// v0.10.58 遊戲裡由 game.js 的 musicTick() 每半息問一次 fightKind()；FIGHT_MUSIC.clock() 給拍子（照 AudioContext 的時間：聽到的拍就是算的拍），
// 下一版的渾敦照它出招（識歌舞）；聲音關掉時 game.js 自己照遊戲時間數拍。
(function (root) {
  'use strict';
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ramp = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const PENTA = [0, 3, 5, 7, 10];   // 羽調五聲：A C D E G
  function degMidi(k) { return 57 + PENTA[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5); }   // 第 k 級：0 是 A3、5 是 A4、7 是 D5、10 是 A5

  // ---------- 烘焙用的濾波器（RBJ 雙二階，直接改陣列） ----------
  function bq(d, sr, type, f, q, db) {
    const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, cs = Math.cos(w), sn = Math.sin(w), al = sn / (2 * (q || 0.7071)), A = Math.pow(10, (db || 0) / 40);
    let b0, b1, b2, a0, a1, a2;
    if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else { b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; }
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; }
    return d;
  }
  function noiseArr(n, rnd) { const d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1; return d; }
  function finish(d, sr, tail) {   // 尾巴淡掉、峰值拉到 1
    const f = Math.min(d.length, Math.floor(sr * (tail || 0.04)));
    for (let i = 0; i < f; i++) d[d.length - f + i] *= 1 - i / f;
    let pk = 0; for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i]));
    if (pk > 0) for (let i = 0; i < d.length; i++) d[i] /= pk;
    return d;
  }

  // ---------- 撥弦：Karplus–Strong（延遲線＋一階低通 S＋全通補小數延遲，音高準） ----------
  function ksRun(y, e, N, fr, S, rho) {
    const C = (1 - fr) / (1 + fr), line = new Float32Array(N);
    for (let i = 0; i < N; i++) line[i] = e[i] || 0;
    let p = 0, xm1 = 0, ax1 = 0, ay1 = 0;
    for (let i = 0; i < y.length; i++) {
      const x = line[p]; y[i] += x;
      const lp = (1 - S) * x + S * xm1; xm1 = x;
      const ap = C * lp + ax1 - C * ay1; ax1 = lp; ay1 = ap;
      line[p] = ap * rho; if (++p >= N) p = 0;
    }
  }
  // 各撥弦樂器：exc 起振（pick 撥片／指甲的噪聲、hammer 揚琴的琴竹）、soft 起振多柔、pos 撥在弦長幾成（越近琴碼越亮越尖）、
  // S 每轉一圈高頻掉多少（越小越亮）、t60 在 ref 赫時響多久（越高越短，tk）、two 揚琴一音兩弦差多少、click 指甲擦弦的「嗒」、sub 大阮底下的正弦、body 琴身的濾波
  const INSTR = {
    pipa: { exc: 'pick', soft: 0.2, pos: 0.12, S: 0.4, t60: 1.5, ref: 220, tk: 0.5, lo: 0.45, hi: 2.0, len: 1.9, click: 0.05, body: [['hp', 80, 0.7], ['pk', 480, 1, 3], ['pk', 2600, 1.1, -2.5], ['lp', 6500, 0.7]] },
    yang: { exc: 'hammer', hw: 0.16, nz: 0.12, pos: 0.09, S: 0.36, t60: 2.0, ref: 262, tk: 0.5, lo: 0.6, hi: 2.4, len: 2.0, two: 0.0009, click: 0.05, body: [['hp', 140, 0.7], ['pk', 2600, 1, -2.5]] },
    zheng: { exc: 'pick', soft: 0.35, pos: 0.2, S: 0.5, t60: 2.8, ref: 196, tk: 0.35, lo: 1.1, hi: 3.2, len: 2.6, click: 0.04, body: [['hp', 70, 0.7], ['pk', 330, 1, 2]] },
    ruan: { exc: 'pick', soft: 0.6, pos: 0.22, S: 0.5, t60: 1.7, ref: 110, tk: 0.2, lo: 0.9, hi: 2.0, len: 1.6, click: 0.02, sub: 0.55, body: [['lp', 2400, 0.7], ['hp', 32, 0.7]] },
  };
  function pluckArr(sr, I, m, rnd) {
    const f = hz(m), t60 = clamp(I.t60 * Math.pow(I.ref / f, I.tk), I.lo, I.hi), n = Math.floor(sr * Math.min(I.len, t60 * 0.9 + 0.08)), y = new Float32Array(n);
    const one = (ff, e0) => {
      const P = sr / ff; let N = Math.floor(P - I.S), fr = P - I.S - N; if (fr < 0.15) { N -= 1; fr += 1; }
      let e = e0;
      if (!e) {
        e = new Float32Array(N);
        if (I.exc === 'hammer') { const w = Math.max(2, Math.round(N * I.hw)); for (let i = 0; i < N; i++) e[i] = (i < w ? Math.sin(Math.PI * i / w) : 0) + (rnd() * 2 - 1) * I.nz; }
        else { let lp = 0; for (let i = 0; i < N; i++) { const w = rnd() * 2 - 1; lp = I.soft ? lp * I.soft + w * (1 - I.soft) : w; e[i] = lp; } }
        const M = Math.max(1, Math.round(N * I.pos)); for (let i = N - 1; i >= M; i--) e[i] -= e[i - M];   // 撥的位置：梳狀濾波
        let mean = 0; for (let i = 0; i < N; i++) mean += e[i]; mean /= N; for (let i = 0; i < N; i++) e[i] -= mean;
      }
      ksRun(y, e, N, fr, I.S, Math.pow(0.001, 1 / (ff * t60)));
      return e;
    };
    const e = one(f);
    if (I.two) one(f * (1 + I.two), e);   // 揚琴一音兩根弦，差一點點，聲音會閃
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(y[i])); if (pk > 0) for (let i = 0; i < n; i++) y[i] /= pk;
    if (I.click) { const cn = Math.floor(sr * 0.004), cl = bq(noiseArr(cn, rnd), sr, 'hp', 3000, 0.7); for (let i = 0; i < cn; i++) y[i] += cl[i] * I.click * Math.exp(-i / (sr * 0.0008)); }
    if (I.sub) for (let i = 0; i < n; i++) { const t = i / sr; y[i] += I.sub * Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 2.5) * Math.min(1, t * 400); }
    for (const [ty, ff, q, db] of I.body) bq(y, sr, ty, ff, q, db);
    return finish(y, sr, 0.04);
  }

  // ---------- 鼓、木魚、鈸、鑼 ----------
  function sweep(d, sr, fOf, aOf) { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; ph += 2 * Math.PI * fOf(t) / sr; d[i] += Math.sin(ph) * aOf(t); } }
  function partial(d, sr, f, a, tau, ph0) {   // 一個衰減的正弦（旋轉相量，省得每點算 sin）
    const w = 2 * Math.PI * f / sr, cw = Math.cos(w), sw = Math.sin(w), k = Math.exp(-1 / (tau * sr)); let x = Math.cos(ph0 || 0), y = Math.sin(ph0 || 0), env = a;
    for (let i = 0; i < d.length; i++) { d[i] += y * env; const nx = x * cw - y * sw; y = x * sw + y * cw; x = nx; env *= k; }
  }
  function drumArr(sr, kind, v, rnd) {
    const mk = (s) => new Float32Array(Math.floor(sr * s));
    const shaped = (n, type, f, q, fn) => { const d = bq(noiseArr(n, rnd), sr, type, f, q); for (let i = 0; i < n; i++) d[i] *= fn(i / sr); return d; };
    const add = (d, s, k) => { for (let i = 0; i < d.length && i < s.length; i++) d[i] += s[i] * k; };
    const j = 1 + (v - 2) * 0.025;   // 三份各差一點點音高，連著打不會像機器
    let d;
    if (kind === 'taiko') {   // 太鼓：鼓身的音往下掉＋鼓皮的雜音＋鼓棒「嗒」的一下（清脆從這裡來）
      d = mk(1.1); sweep(d, sr, (t) => (54 + 96 * Math.exp(-t * 18)) * j, (t) => Math.exp(-t * 6.5) * Math.min(1, t * 2000));
      add(d, shaped(d.length, 'lp', 1700, 0.7, (t) => Math.exp(-t * 38)), 0.5);
      add(d, shaped(d.length, 'hp', 2600, 0.7, (t) => Math.exp(-t * 260)), 0.22);
    } else if (kind === 'dagu') {   // 大鼓：更低、更長
      d = mk(2.0); sweep(d, sr, (t) => (40 + 62 * Math.exp(-t * 11)) * j, (t) => Math.exp(-t * 3.4) * Math.min(1, t * 1500));
      add(d, shaped(d.length, 'lp', 800, 0.7, (t) => Math.exp(-t * 20)), 0.5);
      add(d, shaped(d.length, 'lp', 160, 0.7, (t) => Math.exp(-t * 3)), 0.3);
      add(d, shaped(d.length, 'hp', 2200, 0.7, (t) => Math.exp(-t * 200)), 0.1);
    } else if (kind === 'tangH' || kind === 'tangL') {   // 堂鼓：高的小鼓，緊、脆
      const f0 = (kind === 'tangH' ? 290 : 215) * j; d = mk(0.55);
      sweep(d, sr, (t) => f0 * (1 + 0.4 * Math.exp(-t * 40)), (t) => Math.exp(-t * 12) * Math.min(1, t * 3000));
      add(d, shaped(d.length, 'bp', 1300, 0.8, (t) => Math.exp(-t * 55)), 0.45);
      add(d, shaped(d.length, 'hp', 3200, 0.7, (t) => Math.exp(-t * 320)), 0.22);
    } else if (kind === 'muyuH' || kind === 'muyuL') {   // 木魚：兩個很快收掉的音（不成整數倍）＋一點敲擊聲；音高壓在 1 kHz 以下
      const f = (kind === 'muyuH' ? 880 : 640) * j; d = mk(0.3);
      partial(d, sr, f, 1, 1 / 42); partial(d, sr, f * 2.62, 0.35, 1 / 75, 1);
      add(d, shaped(d.length, 'bp', 2800, 1.2, (t) => Math.exp(-t * 500)), 0.35);
      for (let i = 0; i < Math.min(d.length, sr * 0.0006); i++) d[i] *= i / (sr * 0.0006);
    } else if (kind === 'ching') {   // 小鈸（碰鈴那樣短短的一下）：五千赫以上，拿來數八分音符
      d = mk(0.22); for (let p = 0; p < 6; p++) partial(d, sr, 5200 * Math.pow(1.7, rnd()), 0.3, 0.035, rnd() * 6.28);
      add(d, shaped(d.length, 'hp', 6500, 0.7, (t) => Math.exp(-t * 40)), 0.5); bq(d, sr, 'hp', 4000, 0.7);
    } else if (kind === 'crash') {   // 鈸：一片金屬的泛音，多在三千赫以上；中段再挖低，免得蓋住預警
      d = mk(2.0); for (let p = 0; p < 22; p++) { const f = 3000 * Math.pow(3.2, rnd()); partial(d, sr, f, 0.25 / Math.sqrt(f / 3000), 0.25 + rnd() * 0.45, rnd() * 6.28); }
      add(d, shaped(d.length, 'hp', 4500, 0.7, (t) => (1 - Math.exp(-t * 60)) * Math.exp(-t * 2.4)), 0.6);
      bq(d, sr, 'hp', 2000, 0.7); bq(d, sr, 'pk', 2600, 1, -6);
    } else if (kind === 'luo') {   // 大鑼（京劇的大鑼，敲下去音往下沉）：幾個不成整數倍的泛音，高的晚一點冒出來
      d = mk(4.0); const f0 = 118 * j;
      for (const [r, a, tau] of [[1, 1, 1.2], [1.48, 0.6, 0.9], [2.02, 0.55, 0.8], [2.63, 0.4, 0.6], [3.31, 0.3, 0.45], [4.07, 0.22, 0.35], [5.18, 0.12, 0.25]])
        sweep(d, sr, (t) => f0 * r * (1 - 0.05 * (1 - Math.exp(-t * 2.2))), (t) => a * Math.exp(-t / tau) * (r > 2 ? 1 - Math.exp(-t * 7) : 1) * Math.min(1, t * 800));
      add(d, shaped(d.length, 'lp', 1200, 0.7, (t) => Math.exp(-t * 22)), 0.45); bq(d, sr, 'lp', 3200, 0.7);
    }
    return finish(d, sr, kind === 'luo' ? 0.4 : 0.03);
  }
  function impulse(c, secs, tau, rnd) {   // 殘響：兩聲道衰減的噪聲，越後面越暗；不長，免得糊
    const sr = c.sampleRate, n = Math.floor(sr * secs), b = c.createBuffer(2, n, sr), pre = Math.floor(sr * 0.008);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = pre; i < n; i++) { const t = i / sr, a = Math.min(0.92, 0.25 + 0.6 * t / secs); lp = lp * a + (rnd() * 2 - 1) * (1 - a); d[i] = lp * Math.exp(-t / tau); } }
    return b;
  }

  // 每個 AudioContext 一份聲音庫（用到才算，算過留著；同一個名字每次算出來一樣）
  const BANKS = new WeakMap();
  function bankOf(c) {
    let b = BANKS.get(c); if (b) return b;
    const sr = c.sampleRate, cache = {};
    const buf = (d) => { const B = c.createBuffer(1, d.length, sr); B.getChannelData(0).set(d); return B; };
    b = {
      pluck(name, m) { const k = name + m; return cache[k] || (cache[k] = buf(pluckArr(sr, INSTR[name], m, rng(hashStr(k))))); },
      drum(kind, v) { const k = kind + '#' + v; return cache[k] || (cache[k] = buf(drumArr(sr, kind, v, rng(hashStr(k))))); },
      noise() { return cache.noise || (cache.noise = buf(noiseArr(sr * 2, rng(7)))); },
      ir() { return cache.ir || (cache.ir = impulse(c, 1.6, 0.42, rng(11))); },
      warm(names) { for (const k of names) b.drum(k, 1); },
    };
    BANKS.set(c, b); return b;
  }

  // ---------- 曲：和弦、句子、鼓型 ----------
  // 和弦照〈戰〉的 CHORD：A、E 是小三和弦，F、C、G 是大三和弦。ost 是伴奏（揚琴）的根音，跟預告的斷奏同一個八度；bass 是大阮的根音
  const CHORDS = {
    A: { ost: 57, bass: 45, t: [0, 3, 7] }, F: { ost: 53, bass: 41, t: [0, 4, 7] }, C: { ost: 60, bass: 48, t: [0, 4, 7] },
    G: { ost: 55, bass: 43, t: [0, 4, 7] }, E: { ost: 52, bass: 40, t: [0, 3, 7] },
  };
  // 句子：[第幾個十六分音符, 長幾個十六分, 第幾級（或一組＝掃弦）, 奏法]；g 從下面一級打上來、t 輪指、s 掃弦
  const PH = {
    X: [[0, 4, 7, 'g'], [4, 3, 4], [7, 5, 3], [12, 6, 1], [18, 14, 0, 't']],   // 主題：〈戰〉片頭的撥弦 D–G–E–C–A，兩小節
    Xr: [[0, 4, 7, 'g'], [4, 3, 4], [7, 5, 3], [12, 6, 1], [18, 10, 0, 't'], [28, 1, 3], [29, 1, 4], [30, 1, 5], [31, 1, 6]],   // 主題，尾巴一串往上接下一句
    Y: [[0, 8, [0, 7, 8, 10], 's'], [8, 12, 10, 't'], [20, 2, 9], [22, 2, 8], [24, 2, 7], [26, 2, 6], [28, 4, 5]],   // 回答：片尾的和弦 A D E A 掃下去，A 輪指，再沿主題的形狀走下來
    Yb: [[0, 3, 4], [3, 3, 5], [6, 2, 7], [8, 8, 8, 't'], [16, 4, 7], [20, 4, 5], [24, 8, 3, 't']],   // 回答之二：落在 E，接下一段
    Yg: [[0, 4, [4, 7, 9], 's'], [4, 12, 9, 't'], [16, 2, 8], [18, 2, 7], [20, 2, 6], [22, 2, 5], [24, 8, 3, 't']],   // 共工的回答：G 上掃弦，走下來落在 E
    Xd: [[0, 2, 7], [2, 2, 4], [4, 2, 3], [6, 3, 1], [9, 7, 0, 't']],   // 主題縮成一小節（八分音符）
    peak: [[0, 4, [3, 8], 's'], [4, 8, 8, 't'], [12, 1, 9], [13, 1, 8], [14, 1, 7], [15, 1, 6]],   // 頂點：E 輪指，一串十六分音符衝回主題
    tremA: [[0, 16, 5, 't'], [16, 16, 8, 't']],   // 歇段：A 與 E 的長輪指（預告共工一段的弦樂顫音）
    pick: [[12, 1, 3], [13, 1, 4], [14, 1, 5], [15, 1, 6]],   // 弱起：E G A C，接主題的 D
    // v0.10.59 共工自己的旋律（使用者：「旋律也要改一改，和 boss fight 不同點更多一些」）：大魔王的主題一路往下（D–G–E–C–A），共工的一路往上衝、撞上頂再落；
    // 節奏用附點與同音反覆（撞），音域拉到 A5，低處落在 A3。
    GX: [[0, 2, 0, 'g'], [2, 2, 3], [4, 4, 5], [8, 3, 6], [11, 1, 7], [12, 4, 8], [16, 8, 8, 't'], [24, 2, 9], [26, 2, 10], [28, 4, 7]],   // 主題：A E A｜C 附點 D E｜E 輪指、G A 衝到頂、落在 D
    GY: [[0, 2, 5], [2, 2, 5], [4, 3, 5], [7, 1, 4], [8, 4, 3], [12, 4, 2], [16, 3, 3], [19, 3, 4], [22, 2, 5], [24, 8, 0, 't']],   // 回答：A A A 撞三下、往下踩到 D，再 E G A 一提，跌到低處 A 輪指
    GXd: [[0, 1, 0], [1, 1, 3], [2, 2, 5], [4, 2, 6], [6, 2, 7], [8, 8, 8, 't']],   // 主題縮成一小節：十六分音符起跳、八分音符爬上去、E 輪指
    GPeak: [[0, 4, [3, 8], 's'], [4, 6, 10, 't'], [10, 2, 8], [12, 1, 5], [13, 1, 6], [14, 1, 7], [15, 1, 8]],   // 頂點：掃弦、A5 輪指，一串十六分音符再往上衝（大魔王的頂點往下）
    GK: [[0, 16, 0, 't'], [16, 16, 3, 't']],   // 共工的歇段：低一個八度的 A 與 E 輪指（大魔王歇段在 A4、E5）
  };
  const shiftK = (k, d) => Array.isArray(k) ? k.map(x => x + d) : k + d;
  function mkBars(sec, prog, key, extra) { return prog.split('').map((ch, i) => Object.assign({ sec, i, n: prog.length, ch, key, lead: [] }, extra || {})); }
  function lay(bs, at, ph, k, flag) { for (const e of ph) { const s = e[0] + at * 16, b = bs[Math.floor(s / 16)]; if (b) b.lead.push({ s: s % 16, d: e[1], k: shiftK(e[2], k || 0), st: e[3] || '', brass: flag === 'brass' }); } }
  // 鼓型（一小節十六格）：A 照〈戰〉小魔王一段（太鼓三三二、鼓邊在 2 5 7 個八分音符）；B 照大魔王一段（太鼓 0 2 3 4 6、鼓邊 1 5 7）
  const DR = {
    I0: { taiko: { 0: 1.1, 12: 0.6, 14: 0.8 }, dagu: { 0: 1 } },
    A: { taiko: { 0: 1, 6: 0.7, 12: 0.78 }, muL: { 4: 0.5 }, muH: { 10: 0.42, 14: 0.55 }, bass: { 0: 1, 6: 0.8, 12: 0.85 } },
    B: { taiko: { 0: 1, 4: 0.66, 6: 0.74, 8: 0.9, 12: 0.76 }, muL: { 2: 0.45 }, muH: { 10: 0.45, 14: 0.55 }, bass: { 0: 1, 6: 0.8, 8: 0.85, 12: 0.8 } },
    K: { taiko: { 0: 0.95 }, muL: { 8: 0.35 }, bass: { 0: 0.9 } },
    GA: { taiko: { 0: 1, 3: 0.5, 6: 0.78, 8: 0.92, 11: 0.5, 12: 0.8 }, muL: { 4: 0.55, 12: 0.5 }, dagu: { 0: 0.8 }, bass: { 0: 1, 3: 0.6, 6: 0.8, 8: 0.9, 11: 0.6, 12: 0.8 } },
    GB: { taiko: { 0: 1, 2: 0.5, 3: 0.55, 6: 0.8, 8: 0.95, 10: 0.5, 11: 0.55, 12: 0.8, 14: 0.7 }, muL: { 4: 0.55 }, muH: { 12: 0.55 }, dagu: { 0: 0.9, 8: 0.55 }, bass: { 0: 1, 3: 0.6, 6: 0.8, 8: 0.9, 11: 0.6, 12: 0.8 } },
    GK: { dagu: { 0: 0.9 }, muL: { 8: 0.3 }, bass: { 0: 0.9 } },
  };
  for (const k in DR) { const b = DR[k].bass; if (b) DR[k].bassNext = Object.keys(b).map(Number).sort((x, y) => x - y); }
  const FILLS = ['tang', 'tang', 'taiko', 'trip', 'stop'];

  // ---------- 兩種：大魔王、共工 ----------
  const FLAV = {
    boss: {
      bpm: 144, trim: 0.5, name: '大魔王', en: 'Great fiends',
      SEC: { I: '起', A: '甲', B: '乙', L: '乙·升', K: '歇' },
      PROG: { I: 'Am', A: 'Am F C G', B: 'Am F G Em', L: 'Bm G A F♯m', K: 'Am Am F G' },
      layers(I) { return { tick: ramp(I, 0.15, 0.35), pop: ramp(I, 0.25, 0.4), yang16: ramp(I, 0.4, 0.6), canon: ramp(I, 0.45, 0.65), tang16: ramp(I, 0.5, 0.75), pad: ramp(I, 0.6, 0.9), dagu: ramp(I, 0.75, 0.95), bdouble: 0, brassEven: I >= 0.55, crashEven: I >= 0.75 }; },
      padLevel(L, b) { return 0.8 * L.pad * (b.padK || 1); }, subLevel() { return 0; },
      next(prev, st) {
        const I = st.I;
        if (!prev) return 'I';
        if (prev === 'I') return 'A';
        if (prev === 'K') return st.chance(0.4 + 0.3 * I) ? 'L' : (st.chance(0.6) ? 'B' : 'A');
        if (st.sinceK >= 5) return 'K';   // 歇段最多隔五段一次、最少隔兩段；越激烈越少歇
        const canK = st.sinceK >= 2, r = st.rnd();
        if (prev === 'A') return canK && r < 0.15 - 0.1 * I ? 'K' : 'B';
        if (prev === 'L') return r < 0.6 ? 'A' : canK && r < 0.8 - 0.2 * I ? 'K' : 'B';
        return r < 0.12 + 0.12 * I ? 'L' : canK && r < 0.45 - 0.15 * I ? 'K' : 'A';
      },
      make(name, st) {
        let b;
        if (name === 'I') {
          b = mkBars('I', 'AA', 0);
          Object.assign(b[0], { drums: 'I0', brass: 0.8, brassDur: 0.9, crash: 1, gliss: { s: 4, d: 7, from: 0, to: 10 } });
          Object.assign(b[1], { drums: 'A', ost: 'A' }); lay(b, 1, PH.pick);
        } else if (name === 'A') {
          b = mkBars('A', 'AFCGAFCG', 0, { drums: 'A', ost: 'A' });
          lay(b, 0, PH.X); lay(b, 2, PH.Y); if (st.chance(0.5)) lay(b, 4, PH.X, 1); else lay(b, 4, PH.Xr); lay(b, 6, PH.Yb);
          Object.assign(b[0], { brass: 1, crash: 1 });
          b[7].fill = st.pick(FILLS); if (st.chance(0.35)) b[7].gliss = { s: 8, d: 7, from: 0, to: 10 };
        } else if (name === 'B' || name === 'L') {
          b = mkBars(name, 'AFGEAFGE', name === 'L' ? 2 : 0, { drums: 'B', ost: 'B', even: true });
          lay(b, 0, PH.X); lay(b, 2, PH.X, 1);   // 主題一句比一句高一級：D、E、G、A 開頭
          if (st.chance(0.4)) { lay(b, 4, PH.Xd, 2); lay(b, 5, PH.Xd, 3); lay(b, 6, PH.Xd, 2); lay(b, 7, PH.peak); }
          else { lay(b, 4, PH.X, 2); lay(b, 6, PH.X, 3); }
          Object.assign(b[0], { brass: 1, crash: 1 }); b[7].fill = st.pick(FILLS);
        } else {   // K 歇：鼓收成心跳，輪指的長音，箏分解和弦；後兩小節照〈戰〉共工一段，鼓越來越密，箏刮上去
          b = mkBars('K', 'AAFG', 0, { drums: 'K', ost: 'K', padK: 1.4 });
          lay(b, 0, PH.tremA);
          Object.assign(b[0], { crash: 0.5 });
          Object.assign(b[2], { riser: 2, accel: { bars: 2, f: 0.88, inst: 'tang' }, zarp: true });
          Object.assign(b[3], { gliss: { s: 6, d: 9, from: 0, to: 10 }, zarp: true, push: true });
        }
        return b;
      },
    },
    gong: {
      bpm: 158, trim: 0.47, name: '共工', en: 'Gonggong',   // v0.10.59 使用者：「gong fight 可能需要激昂一些些」——152 → 158 拍
      mix: { taiko: 0.8, bass: 0.8, dagu: 0.85, tang: 0.85, lead: 1.12, brass: 1.15 },   // 共工的鼓與低音比大魔王密，各收一點，免得低頻糊成一片；v0.10.59 主題與銅管往前一點
      SEC: { I: '起', A: '甲', B: '乙', L: '乙·升', K: '歇' },
      PROG: { I: 'Am', A: 'Am F G Em', B: 'F G Am Am F G Em Em', L: 'G A Bm Bm G A F♯m F♯m', K: 'Am Am F G' },
      layers(I) { return { tick: ramp(I, 0.05, 0.25), pop: ramp(I, 0.15, 0.3), yang16: 0.7 * ramp(I, 0.55, 0.8), canon: ramp(I, 0.25, 0.45), tang16: 0.55 + 0.45 * ramp(I, 0.15, 0.5), pad: 0.45 + 0.35 * ramp(I, 0.3, 0.8), dagu: ramp(I, 0.55, 0.8), bdouble: ramp(I, 0.35, 0.5), brassEven: I >= 0.3, crashEven: I >= 0.5 }; },   // v0.10.59 推力層提早：大鼓、銅管加倍、鈸、揚琴十六分音
      padLevel(L, b) { return L.pad * (b.padK || 1); }, subLevel(L, b) { return b.sec === 'K' || b.sec === 'I' ? 0.4 : 0.12; },
      next(prev, st) {
        const I = st.I;
        if (!prev) return 'I';
        if (prev === 'I') return 'A';
        if (prev === 'K') return st.chance(0.7 + 0.2 * I) ? 'L' : 'B';   // v0.10.59 歇段少一點、升段多一點
        if (st.sinceK >= 6) return 'K';
        const canK = st.sinceK >= 3, r = st.rnd();
        if (prev === 'A') return canK && r < 0.15 - 0.08 * I ? 'K' : 'B';
        if (prev === 'L') return r < 0.7 ? 'A' : canK && r < 0.85 ? 'K' : 'B';
        return r < 0.28 + 0.17 * I ? 'L' : canK && r < 0.5 - 0.15 * I ? 'K' : 'A';
      },
      make(name, st) {
        let b;
        if (name === 'I') {   // 起：一聲大鑼，〈戰〉共工一段那樣鼓越來越密（每一下間隔乘 0.94），四小節衝進去
          b = mkBars('I', 'AAAA', 0, { drums: 'GK', ost: 'K', padK: 1.2 });
          b[0].ost = null; Object.assign(b[0], { luo: 1, accel: { bars: 4, f: 0.94, inst: 'taiko' } });
          lay(b, 2, PH.GK); Object.assign(b[2], { riser: 2 }); Object.assign(b[3], { gliss: { s: 8, d: 7, from: 0, to: 10 }, push: true });
        } else if (name === 'A') {
          b = mkBars('A', 'AFGEAFGE', 0, { drums: 'GA', ost: 'G' });
          lay(b, 0, PH.GX, 0, 'brass'); lay(b, 2, PH.GY); if (st.chance(0.5)) lay(b, 4, PH.GX, -1); else { lay(b, 4, PH.GXd); lay(b, 5, PH.GXd, 1); } lay(b, 6, st.chance(0.5) ? PH.GY : PH.Yg, st.chance(0.5) ? 1 : 0);   // v0.10.59 共工自己的主題與回答
          Object.assign(b[0], { luo: 0.8, crash: 1, brass: 1 }); b[4].brass = 0.8;
          b[7].fill = st.pick(FILLS); if (st.chance(0.4)) b[7].gliss = { s: 8, d: 7, from: 0, to: 10 };
        } else if (name === 'B' || name === 'L') {   // 乙：F G Am、F G Em；v0.10.59 起是共工自己的主題、回答一級一級往上，縮句帶銅管，衝到頂點
          b = mkBars(name, 'FGAAFGEE', name === 'L' ? 2 : 0, { drums: 'GB', ost: 'G', even: true, crashEven: true });
          lay(b, 0, PH.GX); lay(b, 2, PH.GY, 1); lay(b, 4, PH.GXd, 1, 'brass'); lay(b, 5, PH.GXd, 2, 'brass'); lay(b, 6, PH.GPeak, 0, st.chance(0.5) ? 'brass' : '');   // v0.10.59 主題、回答一級一級往上，衝到頂點
          Object.assign(b[0], { luo: 0.8, crash: 1, brass: 1 }); b[7].fill = st.pick(FILLS);
        } else {   // K 歇：A 的持續音、輪指、人聲墊底撐大，三小節越來越密的鼓，箏刮上去
          b = mkBars('K', 'AAFG', 0, { drums: 'GK', ost: 'K', padK: 1.4 });
          lay(b, 0, PH.GK);   // v0.10.59 低一個八度
          Object.assign(b[0], { luo: 0.6 }); Object.assign(b[1], { accel: { bars: 3, f: 0.92, inst: 'taiko' } });
          Object.assign(b[2], { riser: 2, zarp: true }); Object.assign(b[3], { gliss: { s: 6, d: 9, from: 0, to: 10 }, zarp: true, push: true });
        }
        return b;
      },
    },
  };
  // 各聲部的大小（緩衝都正規化到峰值 1）、左右、進殘響多少
  const CHV = { lead: 0.22, canon: 0.1, yang: 0.148, zheng: 0.17, bass: 0.133, taiko: 0.163, dagu: 0.145, tang: 0.3, muL: 0.2, muH: 0.18, tick: 0.06, crash: 0.085, luo: 0.24, brass: 0.124, pad: 0.06, fx: 0.08 };
  const CHP = { lead: [-0.12, 0.16], canon: [0.38, 0.14], yang: [0.22, 0.1], zheng: [-0.38, 0.2], bass: [0, 0.03], taiko: [0, 0.06], dagu: [0, 0.08], tang: [0.14, 0.07], muL: [-0.3, 0.08], muH: [0.3, 0.08], tick: [0.4, 0.05], crash: [-0.15, 0.2], luo: [0.05, 0.3], brass: [0, 0.12], pad: [0, 0.25], fx: [0, 0.2] };
  const LOOK = 1.5, TICK_MS = 100;   // 往前排幾息、多久排一次（背景分頁的計時器一秒才走一下，排 1.5 息不會斷）

  // ---------- 播放器 ----------
  function Player(c, dest, opts) {
    opts = opts || {};
    const kind = FLAV[opts.kind] ? opts.kind : 'boss', F = FLAV[kind];
    const rnd = rng(opts.seed || 1), chance = (p) => rnd() < p, pick = (a) => a[Math.floor(rnd() * a.length)];
    const bank = bankOf(c), STEP = 60 / F.bpm / 4, BAR = STEP * 16, isOffline = typeof OfflineAudioContext !== 'undefined' && c instanceof OfflineAudioContext;
    bank.warm(['taiko', 'muyuL', 'muyuH', 'crash', 'dagu', 'tangH', 'tangL'].concat(kind === 'gong' ? ['luo'] : []));   // 開頭幾聲先算好，免得第一拍趕不上
    // 總線：各聲部 → loop（stop 時淡出）→ mix → 低切 → 2.2 kHz 一帶壓 4.5 dB（留給預警）→ 壓縮 → lvl（整體大小）→ out（淡入淡出）→ dest
    const out = c.createGain(); out.gain.value = 0.0001; out.connect(dest);
    const lvl = c.createGain(); lvl.connect(out);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.16; comp.connect(lvl);
    const EQ_DB = -4.5, eq = c.createBiquadFilter(); eq.type = 'peaking'; eq.frequency.value = 2200; eq.Q.value = 0.8; eq.gain.value = EQ_DB; eq.connect(comp);
    const lowcut = c.createBiquadFilter(); lowcut.type = 'highpass'; lowcut.frequency.value = 32; lowcut.Q.value = 0.7; lowcut.connect(eq);
    const mix = c.createGain(); mix.connect(lowcut);
    const loop = c.createGain(); loop.connect(mix);
    const stingBus = c.createGain(); stingBus.connect(mix);
    const verbIn = c.createGain(), conv = c.createConvolver(), verbRet = c.createGain(); conv.buffer = bank.ir(); verbRet.gain.value = 0.32; verbIn.connect(conv); conv.connect(verbRet); verbRet.connect(mix);
    const CH = {};
    for (const k in CHV) {
      const g = c.createGain(); g.gain.value = opts.only && opts.only.indexOf(k) < 0 ? 0 : CHV[k] * ((F.mix && F.mix[k]) || 1); let p = g;   // opts.only：只聽哪幾個聲部（量的時候用）
      if (c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = CHP[k][0]; g.connect(p); }
      p.connect(loop); if (CHP[k][1]) { const s = c.createGain(); s.gain.value = CHP[k][1]; p.connect(s); s.connect(verbIn); }
      CH[k] = g;
    }
    const live = new Set(); let late = 0;
    function track(src, ...nodes) { live.add(src); src.onended = () => { live.delete(src); try { src.disconnect(); for (const n of nodes) n.disconnect(); } catch (e) { /* 已斷 */ } }; }
    function play(ch, buf, t, vol, len, rel, rate) {
      if (!isOffline && t < c.currentTime - 0.03) { late++; return; }
      if (t < 0) t = 0;   // 離線從頭排時，倚音會早半拍落到 0 之前
      const s = c.createBufferSource(); s.buffer = buf; if (rate && rate !== 1) s.playbackRate.value = rate;
      const g = c.createGain(); g.gain.setValueAtTime(vol, t);
      let end = t + buf.duration / (rate || 1);
      if (len != null && t + len < end) { const r = rel || 0.03; g.gain.setTargetAtTime(0, t + len, r); end = Math.min(end, t + len + r * 7); }
      s.connect(g); g.connect(ch); s.start(t); s.stop(end); track(s, g);
    }
    function brassNotes(chName, key, big) { const C = CHORDS[chName], r = C.bass + 12 + key, ns = [r, r + C.t[1], r + C.t[2], r + 12]; if (big) ns.unshift(C.bass + key); return ns; }
    function brass(t, notes, dur, vol, dest2) {   // 短銅管（〈戰〉每一記重擊上的銅管，收短、開口快）
      t = Math.max(t, isOffline ? 0 : c.currentTime);
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1900, t + 0.035); f.frequency.setTargetAtTime(760, t + 0.05, 0.18);
      const g = c.createGain(), v = vol / notes.length;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.setTargetAtTime(v * 0.6, t + 0.05, 0.12); g.gain.setTargetAtTime(0, t + dur, 0.07);
      f.connect(g); g.connect(dest2 || CH.brass);
      const end = t + dur + 0.5; let lastO = null;
      for (const m of notes) for (const dc of [-7, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = dc + (rnd() - 0.5) * 4; o.connect(f); o.start(t); o.stop(end); live.add(o); lastO = o; o.onended = () => { live.delete(o); try { o.disconnect(); } catch (e) { /* 已斷 */ } }; }
      if (lastO) { const prev = lastO.onended; lastO.onended = () => { prev(); try { f.disconnect(); g.disconnect(); } catch (e) { /* 已斷 */ } }; }
    }
    function tremolo(t, m, len, vol) {   // 輪指：三十二分音符一下一下撥，越撥越大聲，最後一下留著響
      const st = STEP / 2, n = Math.max(2, Math.round(len / st)), buf = bank.pluck('pipa', m);
      for (let i = 0; i < n; i++) {
        const last = i === n - 1, k = i / (n - 1);
        play(CH.lead, buf, t + i * st + (i ? (rnd() - 0.5) * 0.006 : 0), vol * (i === 0 ? 1 : (i % 2 ? 0.62 : 0.74) * (0.85 + 0.35 * k)), last ? st + 0.25 : st + 0.008, last ? 0.12 : 0.012);
      }
    }
    function gliss(t, b) {   // 箏的刮奏：五聲音階一路刮上去，越刮越響
      const g = b.gliss, n = g.to - g.from + 1, total = g.d * STEP;
      for (let i = 0; i < n; i++) { const k = i / (n - 1); play(CH.zheng, bank.pluck('zheng', degMidi(g.from + i) + b.key), t + total * Math.pow(k, 0.9), 0.4 + 0.6 * k, 0.7, 0.15); }
    }
    function riser(t, dur, vol) {   // 往上推：一個三角波往上滑兩個八度，底下一點點帶通的噪聲（噪聲壓得很小，〈戰〉嫌過像風）
      const s = c.createBufferSource(); s.buffer = bank.noise(); s.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6; bp.frequency.setValueAtTime(260, t); bp.frequency.exponentialRampToValueAtTime(2300, t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 0.3, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.03);
      s.connect(bp); bp.connect(g); g.connect(CH.fx); s.start(t, rnd()); s.stop(t + dur + 0.25); track(s, bp, g);
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(440, t + dur);
      const og = c.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(vol, t + dur); og.gain.setTargetAtTime(0, t + dur, 0.03);
      o.connect(og); og.connect(CH.fx); o.start(t); o.stop(t + dur + 0.25); track(o, og);
    }
    function accel(t, a) {   // 〈戰〉共工一段：鼓從一拍一下開始，每一下間隔乘 a.f，密到十六分音符就照格子打
      const beat = STEP * 4, end = t + a.bars * BAR - STEP * 0.5, pts = []; let tm = t, gap = beat;
      while (tm < end) { pts.push(tm); tm += gap; gap = Math.max(beat / 4, gap * a.f); if (gap <= beat / 4 + 1e-9) tm = t + Math.ceil((tm - t) / STEP - 1e-6) * STEP; }
      pts.forEach((tm2, i) => { const k = i / Math.max(1, pts.length - 1), v = 0.4 + 0.6 * k;
        if (a.inst === 'tang') play(CH.tang, bank.drum(i % 2 ? 'tangL' : 'tangH', 1 + i % 3), tm2, v * 1.1, null, 0, 1 + (rnd() - 0.5) * 0.03);
        else play(CH.taiko, bank.drum('taiko', 1 + i % 3), tm2, v, null, 0, 1 + (rnd() - 0.5) * 0.03);
        if (a.inst === 'tang' && i % 4 === 0) play(CH.taiko, bank.drum('taiko', 2), tm2, v * 0.7); });
    }
    // 人聲般的墊底（〈戰〉大魔王、共工兩段的長音）：三個聲部各兩個鋸齒波，低通到 900 赫、620 赫一帶抬一點像「啊」；共工另加一個很低的根音
    const pad = { o: [] };
    function padStart(t) {
      pad.lp = c.createBiquadFilter(); pad.lp.type = 'lowpass'; pad.lp.frequency.value = 900; pad.lp.Q.value = 0.4;
      pad.pk = c.createBiquadFilter(); pad.pk.type = 'peaking'; pad.pk.frequency.value = 620; pad.pk.Q.value = 1.1; pad.pk.gain.value = 5;
      pad.g = c.createGain(); pad.g.gain.value = 0.0001; pad.lp.connect(pad.pk); pad.pk.connect(pad.g); pad.g.connect(CH.pad);
      pad.lfo = c.createOscillator(); pad.lfo.frequency.value = 4.6; pad.lg = c.createGain(); pad.lg.gain.value = 7; pad.lfo.connect(pad.lg);
      for (let v = 0; v < 3; v++) for (const dc of [-9, 9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 220; o.detune.value = dc; pad.lg.connect(o.detune); o.connect(pad.lp); o.start(t); pad.o.push([o, v]); }
      pad.sub = c.createOscillator(); pad.sub.type = 'sine'; pad.sub.frequency.value = 55; pad.sg = c.createGain(); pad.sg.gain.value = 0.0001; pad.sub.connect(pad.sg); pad.sg.connect(CH.pad); pad.sub.start(t);
      pad.lfo.start(t);
    }
    function padChord(t, b, L) {
      const C = CHORDS[b.ch], r = C.bass + 12 + b.key, ms = [r, r + C.t[1], r + C.t[2]];
      for (const [o, v] of pad.o) o.frequency.setTargetAtTime(hz(ms[v]), t, 0.05);
      pad.sub.frequency.setTargetAtTime(hz(C.bass - 12 + b.key), t, 0.05);
      pad.g.gain.setTargetAtTime(Math.max(0.0001, 0.33 * F.padLevel(L, b)), t, 0.4);
      pad.sg.gain.setTargetAtTime(Math.max(0.0001, 2.2 * F.subLevel(L, b)), t, 0.4);
    }
    function padStop(t) { for (const [o] of pad.o) { try { o.stop(t); } catch (e) { /* 已停 */ } } for (const n of [pad.sub, pad.lfo]) { try { n.stop(t); } catch (e) { /* 已停 */ } } }
    function padFree() { for (const n of [pad.lp, pad.pk, pad.g, pad.lfo, pad.lg, pad.sub, pad.sg].concat(pad.o.map(x => x[0]))) { try { n.disconnect(); } catch (e) { /* 已斷 */ } } }

    // ---------- 排程 ----------
    const st = { rnd, chance, pick, I: 0, sinceK: 0 };
    const queue = [], secLog = [], forced = (opts.plan || []).slice();
    let cur = null, last = '', gs = 0, t0 = 0, e8 = 0, lastOst = 57, I = clamp(+opts.intensity || 0, 0, 1), It = I, timer = 0, stopped = false, auto = null, userGain = opts.gain == null ? 1 : opts.gain;
    function pushSection() {
      st.I = I; const name = forced.length ? forced.shift() : F.next(last, st);
      st.sinceK = name === 'K' ? 0 : st.sinceK + 1; last = name;
      for (const b of F.make(name, st)) queue.push(b);
    }
    function lvlTarget() { return F.trim * userGain * (0.95 + 0.05 * I); }
    function cym(t, v) { play(CH.crash, bank.drum('crash', 1 + Math.floor(rnd() * 3)), t, v, null, 0, 1 + (rnd() - 0.5) * 0.04); }
    function beginBar(t) {
      while (queue.length < 9) pushSection();
      const b = cur = queue.shift(), L = F.layers(I);
      if (b.i === 0) secLog.push({ t: +t.toFixed(3), sec: b.sec, key: b.key });
      padChord(t, b, L);
      lvl.gain.setTargetAtTime(lvlTarget(), t, 0.8);
      if (b.brass) brass(t, brassNotes(b.ch, b.key, b.i === 0), b.brassDur || (b.i === 0 ? 0.62 : 0.3), b.brass, CH.brass);
      else if (b.even && b.i % 2 === 0 && L.brassEven) brass(t, brassNotes(b.ch, b.key, false), 0.26, 0.6, CH.brass);
      if (b.crash) cym(t, b.crash);
      else if (b.i % 2 === 0 && (b.crashEven || (b.even && L.crashEven))) cym(t, 0.55);
      if (b.luo) play(CH.luo, bank.drum('luo', 1 + (Math.floor(gs / 16) % 2)), t, b.luo);
      if (b.riser) riser(t, b.riser * BAR - STEP, 0.5);
      if (b.accel) accel(t, b.accel);
      if (b.gliss) gliss(t + b.gliss.s * STEP, b);
      b.pushNow = b.i === b.n - 1 && !!queue[0] && !!queue[0].brass && (b.push || rnd() < 0.55);
    }
    function fill(kind, s, t, dr) {   // 一段最後一拍的加花
      if (kind === 'tang') dr('tang', s < 14 ? 'tangH' : 'tangL', [0.6, 0.72, 0.86, 1][s - 12]);
      else if (kind === 'taiko') dr('taiko', 'taiko', [0.55, 0.66, 0.8, 1][s - 12]);
      else if (kind === 'trip') { if (s === 12) for (let i = 0; i < 3; i++) dr('taiko', 'taiko', 0.7 + 0.15 * i, t + i * STEP * 4 / 3); }
      else if (kind === 'stop') { if (s === 12) dr('taiko', 'taiko', 1); if (s === 15) { dr('tang', 'tangH', 0.7); dr('tang', 'tangL', 0.95, t + 0.03); } }
    }
    function ost(b, s, t, L, C) {   // 伴奏（揚琴）：A 段「根、五、三、五」，B 段「根、三、五」三個一組跨小節，共工十六分音符「根、五、八度、五」
      const r = C.ost + b.key;
      if (b.ost === 'G') { play(CH.yang, bank.pluck('yang', r + [0, 7, 12, 7][s % 4]), t, (s % 4 === 0 ? 0.9 : 0.62) * (0.92 + 0.12 * rnd()), STEP * 1.5, 0.04); return; }
      if (s % 2 === 0) {
        const idx = b.ost === 'B' ? e8 % 3 : [0, 2, 1, 2][(s / 2) % 4], m = r + C.t[idx];
        play(CH.yang, bank.pluck('yang', m), t, (b.ost === 'K' ? 0.6 : 1) * (s % 4 === 0 ? 0.95 : 0.75) * (0.92 + 0.12 * rnd()), STEP * 3, 0.05); lastOst = m;
      } else if (L.yang16 > 0 && b.ost !== 'K') play(CH.yang, bank.pluck('yang', lastOst + 12), t, 0.4 * L.yang16, STEP * 1.2, 0.03);
    }
    function lead(b, e, t, L) {   // 主題（琵琶）；激烈時揚琴高八度晚半拍跟著（模仿），共工的銅管低八度跟著吹
      const len = e.d * STEP, at = t + (rnd() - 0.5) * 0.008;
      if (e.st === 's') { e.k.forEach((k, i) => play(CH.lead, bank.pluck('pipa', degMidi(k) + b.key), at + i * 0.016, 0.8, len + 0.15, 0.1)); return; }
      const m = degMidi(e.k) + b.key;
      if (opts.trace) opts.trace.push([+t.toFixed(3), b.sec, b.i, e.s, m, e.st]);   // 測試用：記下主題彈了哪些音
      if (e.st === 't') tremolo(at, m, len, 0.78);
      else {
        if (e.st === 'g') play(CH.lead, bank.pluck('pipa', degMidi(e.k - 1) + b.key), at - 0.055, 0.45, 0.05, 0.012);
        play(CH.lead, bank.pluck('pipa', m), at, e.s === 0 ? 1 : 0.88, len + 0.03, 0.07);
      }
      if (L.canon > 0 && e.d >= 2) play(CH.canon, bank.pluck('yang', m + 12 <= 84 ? m + 12 : m), at + STEP * 2, 0.6 * L.canon, Math.max(STEP * 2, len - STEP * 2), 0.06);
      if (e.brass && L.bdouble > 0) brass(at, [m - 12, m - 24], Math.min(len, BAR) * 0.92, 0.75 * L.bdouble, CH.brass);
    }
    function doStep(b, s, t) {
      I += clamp(It - I, -STEP / 1.2, STEP / 1.2);   // 激烈程度一點二息走完
      const L = F.layers(I), D = DR[b.drums] || {}, fillOn = !!b.fill && s >= 12, hush = b.fill === 'stop' && s >= 14;
      const dr = (ch, k, vol, tt) => play(CH[ch], bank.drum(k, 1 + Math.floor(rnd() * 3)), tt == null ? t : tt, vol * (0.9 + 0.2 * rnd()), null, 0, 1 + (rnd() - 0.5) * 0.03);
      if (fillOn) fill(b.fill, s, t, dr);
      else {
        if (D.taiko && D.taiko[s]) dr('taiko', 'taiko', D.taiko[s]);
        if (D.muL && D.muL[s]) dr('muL', 'muyuL', D.muL[s]);
        if (D.muH && D.muH[s]) dr('muH', 'muyuH', D.muH[s]);
        if (D.dagu && D.dagu[s]) dr('dagu', 'dagu', D.dagu[s]);
        else if (L.dagu > 0 && (s === 0 || s === 8) && b.drums !== 'K' && b.drums !== 'GK') dr('dagu', 'dagu', 0.8 * L.dagu);
      }
      const quiet = b.drums === 'K' || b.drums === 'GK' || b.drums === 'I0';
      if (!hush && !quiet) {
        if (L.tick > 0 && s % 4 === 2) dr('tick', 'ching', L.tick * (s === 6 || s === 14 ? 1 : 0.8));
        if (L.tang16 > 0 && !fillOn) dr('tang', s % 4 === 0 ? 'tangH' : 'tangL', L.tang16 * [0.32, 0.12, 0.2, 0.14][s % 4]);
      }
      const C = CHORDS[b.ch];
      if (!hush && D.bass) {
        if (D.bass[s]) { const nx = D.bassNext.find(x => x > s), len = ((nx == null ? 16 : nx) - s) * STEP; play(CH.bass, bank.pluck('ruan', C.bass + b.key), t, D.bass[s] * (0.92 + 0.12 * rnd()), len - 0.01, 0.04); }
        else if (s === 14 && L.pop > 0 && !quiet) play(CH.bass, bank.pluck('ruan', C.bass + b.key + 12), t, 0.55 * L.pop, STEP * 2 - 0.01, 0.03);
      }
      if (s % 2 === 0) e8++;
      if (!hush && b.ost) ost(b, s, t, L, C);
      if (b.zarp && s % 4 === 0) { const r = C.ost + b.key, m = [r, r + 7, r + 12, r + C.t[1] + 12][s / 4]; play(CH.zheng, bank.pluck('zheng', m), t, 0.55 + 0.03 * s, BAR * 0.6, 0.2); }
      for (const e of b.lead) if (e.s === s) lead(b, e, t, L);
      if (s === 14 && b.pushNow) { const nb = queue[0]; brass(t, brassNotes(nb.ch, nb.key, false), STEP * 1.6, 0.55, CH.brass); }
    }
    function tick(until) {
      while (!stopped && t0 + gs * STEP < until) {
        const t = t0 + gs * STEP, s = gs % 16;
        if (auto) It = clamp(auto(t), 0, 1);
        if (s === 0) beginBar(t);
        doStep(cur, s, t);
        gs++;
      }
    }
    function sting(t) {   // 打贏了：〈戰〉片尾——一個大和弦（銅管 A、琵琶掃 A D E A）、太鼓與大鼓、鈸，七成拍後揚琴一聲高的 A
      const d = stingBus;
      play(d, bank.drum('taiko', 2), t, CHV.taiko * 1.05); play(d, bank.drum('dagu', 2), t, CHV.dagu); play(d, bank.drum('crash', 2), t, CHV.crash * 1.1);
      if (kind === 'gong') play(d, bank.drum('luo', 1), t, CHV.luo * 0.9);
      brass(t, [45, 52, 57, 60, 64], 1.6, CHV.brass * 1.3, d);
      [0, 7, 8, 10].forEach((k, i) => play(d, bank.pluck('pipa', degMidi(k)), t + 0.02 + i * 0.018, CHV.lead * 0.95, 2.6, 0.4));
      play(d, bank.pluck('ruan', 45), t, CHV.bass, 2.2, 0.3);
      play(d, bank.pluck('yang', 81), t + 0.7, CHV.yang * 1.2, 2.2, 0.4);
    }
    function stopAt(t, fade, how) {
      if (stopped) return; stopped = true; clearInterval(timer);
      fade = Math.max(0.05, fade == null ? 2 : fade);
      if (how === 'win') fade = Math.min(fade, 0.35);
      loop.gain.cancelScheduledValues(t); loop.gain.setValueAtTime(1, t); loop.gain.setTargetAtTime(0, t, fade / 6);
      for (const n of live) { try { n.stop(t + fade + 0.05); } catch (e) { /* 已停 */ } }
      padStop(t + fade + 0.05);
      const tail = how === 'win' ? 3.4 : 0;
      if (how === 'win') sting(t + 0.03);
      const end = t + Math.max(fade, tail) + 0.4;
      out.gain.setTargetAtTime(0, end - 0.3, 0.06);
      if (!isOffline) setTimeout(() => { padFree(); for (const n of [out, lvl, comp, eq, lowcut, mix, loop, stingBus, verbIn, conv, verbRet]) { try { n.disconnect(); } catch (e) { /* 已斷 */ } } for (const k in CH) { try { CH[k].disconnect(); } catch (e) { /* 已斷 */ } } }, (end - c.currentTime + 0.6) * 1000);
      return end;
    }
    const self = {
      kind, bpm: F.bpm, step: STEP, bar: BAR,
      start(fade) {
        t0 = c.currentTime + 0.15; out.gain.setValueAtTime(0.0001, c.currentTime); out.gain.exponentialRampToValueAtTime(1, t0 + Math.max(0.02, fade || 0.04));   // 頭一拍晚 0.15 息下，第一回排程要算的聲音才趕得上
        lvl.gain.value = lvlTarget(); padStart(t0);
        tick(c.currentTime + LOOK); timer = setInterval(() => { try { tick(c.currentTime + LOOK); } catch (e) { /* 一回失敗不停 */ } }, TICK_MS);
        return self;
      },
      stop(fade, how) { return stopAt(c.currentTime, fade, how); },
      setIntensity(x) { It = clamp(+x || 0, 0, 1); },
      intensity() { return It; },
      clear(sec, db) { const t = c.currentTime, d = db == null ? -12 : db; eq.gain.cancelScheduledValues(t); eq.gain.setTargetAtTime(d, t, 0.03); eq.gain.setTargetAtTime(EQ_DB, t + Math.max(0.1, sec || 0.6), 0.15); },   // 預警響的那一下把 1–4 kHz 再讓開一點（選用）
      setGain(v, tc) { userGain = Math.max(0, +v || 0); lvl.gain.setTargetAtTime(lvlTarget(), c.currentTime, tc || 0.2); },
      clock() { const b = STEP * 4; return { bpm: F.bpm, beat: Math.max(0, (c.currentTime - t0) / b), bar: Math.max(0, (c.currentTime - t0) / BAR) }; },   // v0.10.58 第幾拍、第幾小節（一小節四拍；從頭一拍算起，帶小數）
      offline(dur, o) {   // 離線算：o.auto(t) 給每一刻的激烈程度、o.stopAt 在那一刻 stop（o.fade、o.how）
        o = o || {}; t0 = 0.02; auto = o.auto || null; if (auto) I = It = clamp(auto(0), 0, 1);
        out.gain.setValueAtTime(0.0001, 0); out.gain.exponentialRampToValueAtTime(1, 0.04);
        lvl.gain.value = lvlTarget(); padStart(t0);
        const S = o.stopAt, lim = S != null ? S + LOOK : dur + 0.5;
        const stopNow = () => { tick(S + LOOK); stopAt(S, o.fade, o.how); };
        if (c.suspend && !o.atOnce) {   // 照即時那樣一息一息往前排（OfflineAudioContext.suspend）：一口氣全排好，幾千個還沒響的節點每一格都要算，五分鐘的曲子會慢幾十倍
          tick(Math.min(lim, LOOK));
          const pts = []; for (let t = 1; t < lim - LOOK + 1; t += 1) if (S == null || Math.abs(t - S) > 0.05) pts.push(t);
          if (S != null) pts.push(S);
          for (const t of pts.sort((a, b) => a - b)) c.suspend(t).then(() => { if (t === S) stopNow(); else tick(Math.min(lim, t + LOOK)); c.resume(); });
        } else if (S != null) stopNow(); else tick(lim);
        if (S == null) { out.gain.setValueAtTime(1, Math.max(0.05, dur - (o.fadeOut || 0))); if (o.fadeOut) out.gain.linearRampToValueAtTime(0, dur); }
        return self;
      },
      state() { return { kind, sec: cur ? cur.sec : '', secName: cur ? F.SEC[cur.sec] : '', prog: cur ? F.PROG[cur.sec] : '', bar: cur ? cur.i + 1 : 0, bars: cur ? cur.n : 0, key: cur ? cur.key : 0, intensity: +I.toFixed(3), target: It, live: live.size, late, stopped, sections: secLog.slice(-64) }; },
    };
    return self;
  }

  // ---------- 一次放一首（遊戲裡用） ----------
  let G = null;
  const API = {
    KINDS: Object.keys(FLAV), FLAV, CHORDS, PH, degMidi, rng, bank: bankOf,
    create(c, dest, opts) { return Player(c, dest, opts); },
    start(c, dest, opts) { opts = opts || {}; if (G) G.stop(opts.cross == null ? 1.2 : opts.cross); G = Player(c, dest, opts).start(opts.fade); return G; },
    stop(fade, how) { const g = G; G = null; return g ? g.stop(fade, how) : 0; },
    setIntensity(x) { if (G) G.setIntensity(x); },
    clear(sec, db) { if (G) G.clear(sec, db); },
    current() { return G; },
    clock() { return G ? G.clock() : null; },   // v0.10.58 正在放的那一首的拍子；沒在放回 null（stop() 時 G 就清掉）
    // 遊戲裡：want('boss'|'gong') 開始（同一種就不動），want('') 收起；打贏了 want('', { how: 'win' })。接在 SFX.bgOut() 後面（v0.10.146 起不跟著音效變小），靜音時不放。
    // 大小預設照背景聲那一條音量（AMB.state().level），跟背景聲同一個量級、略大一點；打的時候背景聲由遊戲那邊 AMB.want('') 收掉。
    want(kind, o) {
      o = o || {}; kind = FLAV[kind] ? kind : '';
      const S = root.SFX;
      if (!kind || !S || !S.ctx || !S.out || S.muted) { if (G) API.stop(o.fade == null ? 2.5 : o.fade, o.how); return null; }
      if (G && G.kind === kind) { if (o.intensity != null) G.setIntensity(o.intensity); return G; }
      if (S.ctx.state === 'suspended') { try { S.ctx.resume(); } catch (e) { /* 等使用者按鍵 */ } }
      const gain = o.gain != null ? o.gain : root.AMB && root.AMB.state ? root.AMB.state().level : 1;   // 預設跟背景聲同一條音量（暫停面板「背景聲」那一條）
      try { return API.start(S.ctx, S.bgOut ? S.bgOut() : S.out, { kind, intensity: o.intensity || 0, seed: (Date.now() & 0x7fffffff) || 1, gain }); } catch (e) { G = null; return null; }
    },
  };
  root.FIGHT_MUSIC = API;
})(typeof window !== 'undefined' ? window : globalThis);

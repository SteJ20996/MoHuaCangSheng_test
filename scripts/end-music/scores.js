// 墨畫蒼生 · 結局音樂試聽稿（2026-11-29；docs/DAILY.md〈二百二十九〉四、〈二百三十一〉）：三種結局（ch2/ending.js 的翻、斷、透）各配一段，照畫面的時間寫死（不是循環的曲子）
// 借戰鬥音樂（src/fightmusic.js）的東西：同一個調（羽調五聲 A C D E G）、同一套樂器（FIGHT_MUSIC.bank()：琵琶、揚琴、箏、大阮、太鼓、大鑼、小鈸……），
//   同一個主題（〈戰〉片頭的撥弦 D–G–E–C–A，一路往下）與回答（片尾的和弦 A–D–E–A），只是慢下來，各照結局的意思改：
//   翻：主題倒過來（A–E–G–C–D，一路往上），低音照原樣往下，兩股反著走＝紙的兩面換了位置；白光一閃全斷，回神時只剩主題頭兩個音（又回到從前）
//   斷：四個音的輪指＝四股繩，斷一股少一個音；紙落下是大鑼；若華一朵一朵暗，揚琴四個音往下走；后土那句是回答，但不回到 A，停在 E 上（不及黃泉）；往上爬是大阮一級一級上去
//   透：箏一串一串往上（光從囟往上穿）；《左傳》那句是主題，墊大三和弦（羽調轉到宮調，同一串音變暖）；融融／洩洩是對唱：同一句，后土低一個八度、你高一個八度；最後落在 C（宮）上
// 每種兩份：甲 照畫面配滿；乙 疏，只留幾件樂器與幾個點，讓提示聲與畫面自己說。
// 用法：END_MUSIC.play(ctx, dest, kind, 'a'|'b', { offset }) → { stop(fade) }；離線量響度：同一個 play 丟 OfflineAudioContext
(function (root) {
  'use strict';
  const FM = root.FIGHT_MUSIC; if (!FM) return;
  const D = FM.degMidi, lerp = (a, b, k) => a + (b - a) * k;

  // 長一點的殘響（戰鬥音樂的 1.6 息太短，結局要空一點）：兩聲道衰減的噪聲，越後面越暗
  const IRS = new WeakMap();
  function longIR(c) {
    let b = IRS.get(c); if (b) return b;
    const sr = c.sampleRate, secs = 3.4, n = Math.floor(sr * secs), rnd = FM.rng(23); b = c.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = Math.floor(sr * 0.012); i < n; i++) { const t = i / sr, a = Math.min(0.95, 0.3 + 0.62 * t / secs); lp = lp * a + (rnd() * 2 - 1) * (1 - a); d[i] = lp * Math.exp(-t / 0.95); } }
    IRS.set(c, b); return b;
  }

  // 每段的長度與畫面上的點（照 ch2/ending.js 的 SCENES；試聽頁的時間軸用）；cues 是遊戲裡原本就有的提示聲（ending.js 的 sounds()）
  const SCENES = {
    fan: { len: 13.5, total: 31.5, name: '翻', marks: [[2.0, '紙開始翻', 1], [4.7, '翻到側面', 3], [7.4, '翻完', 2], [7.6, '「翻」', 1], [9.4, '白', 2], [10.6, '回到從前', 2], [10.9, '一回神', 3]],
      cues: [[2.0, 'fuse'], [4.7, 'ram'], [7.4, 'ram'], [10.6, 'learn']] },
    duan: { len: 15.8, total: 44, name: '斷', marks: [[1.8, '四股斷', 1], [2.4, ''], [3.0, ''], [3.6, ''], [4.55, '紙落回原位', 1], [5.8, '若華暗下去', 2], [8.4, '后土那句', 1], [10.9, '順著根爬', 2], [12.9, '回到地上', 2], [13.3, '「斷」', 1]],
      cues: [[1.8, 'ram'], [2.4, 'ram'], [3.0, 'ram'], [3.6, 'ram'], [4.55, 'ram'], [12.9, 'learn']] },
    tou: { len: 17.2, total: 59, name: '透', marks: [[1.2, '光往上穿', 1], [5.5, '入隧', 3], [6.8, '闕地及泉', 2], [9.4, '融融', 1], [11.2, '洩洩', 1], [12.7, '天光', 2], [14.5, '「透」', 1], [16.0, '回到遊戲', 3]],
      cues: [[1.6, 'learn'], [8.8, 'learn'], [14.5, 'learn']] },
  };
  // 各件樂器的大小（照 src/fightmusic.js 的 CHV 那樣的比例：鼓與大阮放輕，墊底的長音退到後面）
  const MIXK = { pipa: 1, zheng: 1, yang: 1, ruan: 0.45 }, DRUMK = { dagu: 0.35, taiko: 0.35, luo: 0.45, ching: 0.8, muyuL: 0.6, muyuH: 0.6, crash: 0.6 }, PADK = 0.5;
  const CODA_K = { fan: { a: 1.82, b: 1.43 }, duan: { a: 1.27, b: 1.01 }, tou: { a: 1.07, b: 0.93 } };   // 尾聲的大小：量過，透約 −30、斷 −31、翻 −31.5 LUFS（比畫面那段輕三到四成五，回到遊戲時讓得開背景聲）
  const TRIM = { fan: { a: 0.49, b: 0.631 }, duan: { a: 0.603, b: 0.794 }, tou: { a: 0.813, b: 0.966 } };   // 量過響度（render.mjs＋ebur128）：每段整體約 −27 LUFS，跟戰鬥音樂的試聽頁七十那一格一樣

  function play(c, dest, kind, v, opts) {
    opts = opts || {};
    const off = Math.max(0, opts.offset || 0), isOff = typeof OfflineAudioContext !== 'undefined' && c instanceof OfflineAudioContext;
    const B = FM.bank(c), T0 = c.currentTime + (isOff ? 0.02 : 0.12) - off, at = (s) => T0 + s, rnd = FM.rng(kind === 'fan' ? 3 : kind === 'duan' ? 5 : 7);
    B.warm(['taiko', 'dagu', 'luo', 'ching', 'muyuL', 'muyuH', 'crash']);
    const live = new Set(), oscs = new Set(); let vk = 1;   // vk：尾聲另乘的大小（CODA_K）
    const master = c.createGain(); master.gain.value = (TRIM[kind] && TRIM[kind][v]) || 1; master.connect(dest);
    // 兩層：第二層給「白光一閃全斷」以後的聲音（殘響也要一起斷，所以各有各的殘響）
    function layer() {
      const out = c.createGain(); out.connect(master);
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 2.5; comp.attack.value = 0.006; comp.release.value = 0.25; comp.connect(out);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 12000; lp.Q.value = 0.5; lp.connect(comp);
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 30; hp.connect(lp);
      const mix = c.createGain(); mix.connect(hp);
      const vin = c.createGain(), conv = c.createConvolver(), ret = c.createGain(); conv.buffer = longIR(c); ret.gain.value = 0.38; vin.connect(conv); conv.connect(ret); ret.connect(mix);
      return { out, lp, mix, vin };
    }
    const L = [layer()]; let cur = 0;
    function track(src, ...nodes) { live.add(src); src.onended = () => { live.delete(src); try { src.disconnect(); for (const n of nodes) n.disconnect(); } catch (e) { /* 已斷 */ } }; }
    function route(node, pan, wet) {
      const ly = L[cur]; let p = node;
      if (pan && c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = pan; node.connect(p); }
      p.connect(ly.mix); if (wet) { const s = c.createGain(); s.gain.value = wet; p.connect(s); s.connect(ly.vin); return [p, s]; }
      return [p];
    }
    function voice(buf, s, vol, o) {
      o = o || {}; if (s < off - 0.005) return;
      const t = at(s), src = c.createBufferSource(); src.buffer = buf; if (o.rate) src.playbackRate.value = o.rate;
      vol *= vk; const g = c.createGain(); g.gain.setValueAtTime(vol, t); let end = t + buf.duration / (o.rate || 1);
      if (o.len != null && t + o.len < end) { const r = o.rel || 0.04; g.gain.setTargetAtTime(0, t + o.len, r); end = Math.min(end, t + o.len + r * 7); }
      src.connect(g); const ns = route(g, o.pan || 0, o.wet == null ? 0.25 : o.wet); src.start(t); src.stop(end); track(src, g, ...ns);
    }
    const P = {
      pluck(s, inst, k, vol, o) { o = o || {}; voice(B.pluck(inst, o.midi != null ? o.midi : D(k)), s, vol * (MIXK[inst] || 1), o); },
      // 輪指：一息 rate 下，力道從 cresc[0] 走到 cresc[1]
      trem(s, d, inst, k, vol, o) {
        o = o || {}; const rate = o.rate || 12, n = Math.max(1, Math.round(d * rate)), cr = o.cresc || [1, 1];
        for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0; P.pluck(s + i / rate + (rnd() - 0.5) * 0.012, inst, k, vol * lerp(cr[0], cr[1], u) * (0.84 + 0.16 * rnd()), Object.assign({}, o, { len: 1.7 / rate, rel: 0.05 })); }
        if (o.ring) P.pluck(s + n / rate, inst, k, vol * cr[1] * o.ring, o);   // 最後一下讓它響完
      },
      sweep(s, inst, ks, vol, o) { o = o || {}; const gap = o.gap || 0.032; ks.forEach((k, i) => P.pluck(s + i * gap, inst, k, vol * (1 - 0.04 * i), o)); },
      gliss(s, inst, k0, k1, vol, o) { o = o || {}; const gap = o.gap || 0.024, dir = k1 > k0 ? 1 : -1; for (let k = k0, i = 0; dir > 0 ? k <= k1 : k >= k1; k += dir, i++) P.pluck(s + i * gap, inst, k, vol * (0.7 + 0.3 * rnd()), o); },
      drum(s, kind, v, vol, o) { o = o || {}; voice(B.drum(kind, v), s, vol * (DRUMK[kind] || 1), Object.assign({ wet: 0.22 }, o)); },
      // 墊底的長音：一個音兩個振盪器（正弦＋三角，微微走音），低通，慢慢起、慢慢收
      pad(s, e, midis, vol, o) {
        o = o || {}; if (e <= off) return; vol *= PADK * vk; const atk = o.atk == null ? 1.2 : o.atk, rel = o.rel == null ? 1.0 : o.rel, ts = Math.max(s, off);
        const env = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.cut || 900; f.Q.value = 0.6; f.connect(env);
        const t1 = at(ts), ta = at(s + atk), te = at(e);
        const pre = ts > s ? Math.min(1, (ts - s) / atk) : 0;   // 從中間開始播時，接著當下該有的大小
        env.gain.setValueAtTime(0.0001 + vol * pre, t1); if (ta > t1) env.gain.linearRampToValueAtTime(vol, ta); env.gain.setValueAtTime(vol, Math.max(ta, t1, te - rel));
        if (o.hard) env.gain.setTargetAtTime(0, te, 0.012); else env.gain.linearRampToValueAtTime(0.0001, te);
        const ns = route(env, o.pan || 0, o.wet == null ? 0.3 : o.wet);
        if (o.to) { f.frequency.setValueAtTime(o.cut || 900, t1); f.frequency.exponentialRampToValueAtTime(o.to, te); }
        for (const m of midis) for (const [type, det, a] of [['sine', -5, 1], ['triangle', 6, 0.45]]) {
          const os = c.createOscillator(); os.type = type; os.frequency.value = 440 * Math.pow(2, (m - 69) / 12); os.detune.value = det;
          const g = c.createGain(); g.gain.value = a / midis.length; os.connect(g); g.connect(f); os.start(t1); os.stop(te + (o.hard ? 0.1 : 0.05)); oscs.add(os);
          os.onended = () => { oscs.delete(os); try { os.disconnect(); g.disconnect(); } catch (e) { /* 已斷 */ } };
        }
        if (!isOff) setTimeout(() => { try { env.disconnect(); f.disconnect(); for (const n of ns) n.disconnect(); } catch (e) { /* 已斷 */ } }, Math.max(0, (te - c.currentTime) * 1000 + 400));   // 離線算時不拆（照真的時間拆會在算到一半時把聲音斷掉）
      },
      // 噪聲往上推（翻那一下白光）：帶通從 f0 掃到 f1，越來越大，到 e 一刀斷
      swell(s, e, vol, o) {
        o = o || {}; if (e <= off) return; const ts = Math.max(s, off), src = c.createBufferSource(); src.buffer = B.noise(); src.loop = true;
        const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(o.f0 || 500, at(ts)); f.frequency.exponentialRampToValueAtTime(o.f1 || 5200, at(e));
        const g = c.createGain(); g.gain.setValueAtTime(0.0001, at(ts)); g.gain.exponentialRampToValueAtTime(vol, at(e) - 0.02); g.gain.setTargetAtTime(0, at(e), 0.008);
        src.connect(f); f.connect(g); const ns = route(g, 0, o.wet == null ? 0.15 : o.wet); src.start(at(ts)); src.stop(at(e) + 0.1); track(src, f, g, ...ns);
      },
      lp(s, e, f0, f1) { const p = L[cur].lp.frequency, t = at(Math.max(s, off)); p.setValueAtTime(f0, t); p.exponentialRampToValueAtTime(f1, Math.max(t + 0.01, at(e))); },
      cut(s) {   // 一刀斷：這一層（連殘響）在 s 收掉，之後的聲音走新的一層
        const ly = L[cur]; ly.out.gain.setValueAtTime(1, Math.max(c.currentTime, at(s) - 0.01)); ly.out.gain.setTargetAtTime(0, Math.max(c.currentTime, at(s)), 0.01);
        L.push(layer()); cur = L.length - 1;
      },
    };
    P.ping = opts.rope === 'ping';   // 原本那種斷繩聲（箏＋小鈸）；預設是粗麻繩（音樂裡不再敲，斷繩聲走提示聲）
    (SCORES[kind] && SCORES[kind][v] ? SCORES[kind][v] : SCORES.tou.a)(P);
    if (CODA[kind] && opts.coda !== false) { vk = (CODA_K[kind] && CODA_K[kind][v]) || 1; CODA[kind](P, v === 'a'); vk = 1; }   // 畫面演完，音樂接著放一段（回到遊戲時慢慢收）
    let stopped = false;
    return {
      len: SCENES[kind] ? (opts.coda === false ? SCENES[kind].len : SCENES[kind].total) : 0,
      stop(fade) {
        if (stopped) return; stopped = true; const t = c.currentTime, f = fade == null ? 0.25 : fade;
        master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.setTargetAtTime(0, t, f / 4);
        setTimeout(() => { for (const s of live) try { s.stop(); } catch (e) { /* 已停 */ } for (const o of oscs) try { o.stop(); } catch (e) { /* 已停 */ } try { master.disconnect(); } catch (e) { /* 已斷 */ } }, (f + 0.1) * 1000);
      },
    };
  }

  // ---------- 三段曲子（時間照 ch2/ending.js，單位息） ----------
  // 第 k 級：0 A3、1 C4、2 D4、3 E4、4 G4、5 A4、6 C5、7 D5、8 E5、9 G5、10 A5；負的往下：-1 G3、-2 E3、-3 D3、-4 C3、-5 A2、-10 A1
  const SCORES = {
    fan: {
      a(P) {
        P.pad(0, 10.6, [D(-5), D(-2)], 0.07, { atk: 1.6, cut: 700, hard: true });   // A2＋E3 的持續音，一直撐到白光
        P.pluck(0.1, 'ruan', -10, 0.32); P.drum(0.1, 'dagu', 0.6, 0.3);
        // 主題倒過來往上（琵琶）＋原樣往下（大阮）：A E G C D ／ D G E C A
        const up = [[2.0, 0], [2.9, 3], [3.5, 4], [4.3, 6]], dn = [[2.0, -3], [2.9, -6], [3.5, -7], [4.3, -9]];
        for (const [s, k] of up) P.pluck(s, 'pipa', k, 0.24, { pan: -0.12, wet: 0.3 });
        for (const [s, k] of dn) P.pluck(s, 'ruan', k, 0.34, { wet: 0.12 });
        P.trem(5.1, 2.3, 'pipa', 7, 0.2, { cresc: [0.55, 1.0], pan: -0.12, wet: 0.32, ring: 0.9 });   // 頂上 D5 輪指，越來越緊
        P.pluck(5.1, 'ruan', -10, 0.42, { wet: 0.15 });
        for (let i = 0; i < 9; i++) P.pluck(5.1 + i * 0.25, 'yang', [0, 3][i % 2] + (i > 4 ? 5 : 0), 0.1 + 0.012 * i, { pan: 0.22, wet: 0.2 });   // 揚琴 A E 往上推
        P.drum(4.7, 'ching', 1, 0.16, { pan: 0.3 }); P.sweep(4.7, 'zheng', [0, 3, 5, 8], 0.13, { pan: -0.3, gap: 0.05 });
        // 翻完：箏從 A5 刮下來、大鑼
        P.gliss(7.4, 'zheng', 10, 0, 0.15, { pan: -0.35, gap: 0.03, wet: 0.35 }); P.drum(7.4, 'luo', 0.7, 0.42, { wet: 0.4 }); P.pluck(7.4, 'ruan', -10, 0.4);
        // 地上的光沉下去：揚琴高處 E A 抖著、整體越來越暗
        P.trem(7.7, 1.7, 'yang', 8, 0.08, { cresc: [1, 0.4], rate: 10, pan: 0.3, wet: 0.45 }); P.trem(7.75, 1.6, 'yang', 10, 0.06, { cresc: [1, 0.3], rate: 9, pan: 0.4, wet: 0.45 });
        P.pad(7.4, 10.6, [D(-2), D(3)], 0.05, { atk: 0.8, cut: 1400, to: 500, hard: true });
        P.lp(7.0, 9.4, 12000, 1100);
        P.swell(9.3, 10.6, 0.3, { f0: 380, f1: 6000 });   // 白光：往上推，一刀斷
        P.cut(10.6);
        // 一回神：主題的頭兩個音 D G（又回到原樣），停在 G 上
        P.pluck(11.0, 'pipa', 5, 0.12, { wet: 0.45, pan: -0.1 }); P.pluck(11.9, 'pipa', 7, 0.16, { wet: 0.4, pan: -0.1 }); P.pluck(12.5, 'pipa', 4, 0.15, { wet: 0.5, pan: -0.1 });
        P.pad(11.8, 13.5, [D(-1)], 0.035, { atk: 0.6, rel: 1.0, cut: 600 });
      },
      b(P) {
        P.pad(0, 10.6, [D(-5)], 0.08, { atk: 2.0, cut: 500, hard: true });
        for (const [s, k] of [[2.0, 5], [2.9, 8], [3.5, 9], [4.3, 11], [5.1, 12]]) P.pluck(s, 'zheng', k, 0.16, { wet: 0.45, pan: -0.2 });   // 主題倒過來，只箏
        P.drum(4.7, 'ching', 1, 0.12, { pan: 0.3 }); P.drum(7.4, 'luo', 0.6, 0.4, { wet: 0.45 });
        P.lp(7.0, 9.4, 12000, 900);
        P.swell(9.4, 10.6, 0.24, { f0: 420, f1: 5200 }); P.cut(10.6);
        P.pluck(11.2, 'zheng', 10, 0.1, { wet: 0.6 });
      },
    },
    duan: {
      a(P) {
        P.drum(0.0, 'dagu', 1, 0.5); P.drum(0.55, 'dagu', 0.6, 0.3);
        const SNAP = [1.8, 2.4, 3.0, 3.6], V = [6, 5, 3, 0];   // 四股＝四個音（C5 A4 E4 A3），斷一股少一個，從高的斷起
        V.forEach((k, i) => { P.trem(0.25 + i * 0.05, SNAP[i] - 0.25 - i * 0.05, 'pipa', k, 0.1, { cresc: [0.4, 1.0], rate: 13, pan: [-0.3, -0.1, 0.1, 0.3][i], wet: 0.2 }); });
        if (P.ping) SNAP.forEach((s, i) => { P.pluck(s, 'zheng', V[i] + 5, 0.2, { len: 0.06, rel: 0.02, wet: 0.35, pan: [-0.3, -0.1, 0.1, 0.3][i] }); P.drum(s, 'ching', 1, 0.11 + 0.02 * i, { pan: 0.25 }); });   // 粗麻繩時不敲：四股斷只剩輪指一個一個停
        P.pad(0.2, 3.6, [D(-10), D(-5)], 0.05, { atk: 1.0, cut: 500, hard: true });
        // 紙落回原位：太鼓＋大鑼＋大阮最低的 A
        P.drum(4.55, 'taiko', 1, 0.62); P.drum(4.55, 'luo', 1, 0.55, { wet: 0.4 }); P.pluck(4.55, 'ruan', -10, 0.55, { wet: 0.2 });
        P.pad(4.55, 8.2, [D(-10), D(-7)], 0.06, { atk: 0.05, rel: 2.5, cut: 420 });
        // 若華一朵一朵暗下去：揚琴 E D C A 往下
        [[5.8, 8], [6.4, 7], [7.0, 6], [7.6, 5]].forEach(([s, k], i) => P.pluck(s, 'yang', k, 0.15 - 0.015 * i, { wet: 0.55, pan: [0.35, -0.35, 0.25, -0.25][i] }));
        // 后土那句：回答（片尾 A–D–E–A）走下來，可是不回到 A，停在 E 上
        P.sweep(8.5, 'zheng', [0, 5, 8], 0.09, { gap: 0.06, wet: 0.45, pan: -0.3 });
        [[9.0, 4], [9.45, 3], [9.9, 2], [10.35, 1]].forEach(([s, k]) => P.pluck(s, 'pipa', k, 0.19, { wet: 0.38, pan: -0.1 }));
        P.trem(10.8, 1.3, 'pipa', 3, 0.07, { cresc: [0.8, 0.3], rate: 11, wet: 0.4, pan: -0.1 });
        P.pad(8.4, 11.6, [D(-7), D(-2)], 0.05, { atk: 1.2, rel: 1.0, cut: 700 });   // E2＋E3，空的八度
        // 順著根往上爬：大阮一級一級上去，木魚數著
        [-5, -4, -3, -2, -1, 0, 1, 2].forEach((k, i) => { P.pluck(10.9 + i * 0.25, 'ruan', k, 0.18 + 0.012 * i, { wet: 0.12, len: 0.45, rel: 0.12 }); if (i % 2 === 0) P.drum(10.9 + i * 0.25, 'muyuL', 1, 0.12, { pan: 0.3 }); });
        // 回到地上、大字「斷」：低的 A、輕輕一聲鑼
        P.drum(13.3, 'luo', 0.5, 0.3, { wet: 0.5 }); P.pluck(13.3, 'ruan', -5, 0.3, { wet: 0.3 }); P.pluck(13.35, 'pipa', 0, 0.12, { wet: 0.5 });
        P.pad(13.3, 15.8, [D(-5), D(-2)], 0.04, { atk: 0.5, rel: 1.2, cut: 600 });
      },
      b(P) {
        P.pad(0.0, 3.6, [D(10)], 0.018, { atk: 0.8, cut: 2600, hard: true });   // 一根繃緊的高音
        const SNAP = [1.8, 2.4, 3.0, 3.6];
        if (P.ping) SNAP.forEach((s, i) => P.pluck(s, 'zheng', [11, 10, 8, 5][i], 0.18, { len: 0.06, rel: 0.02, wet: 0.4, pan: [-0.3, -0.1, 0.1, 0.3][i] }));   // 粗麻繩時不敲：斷繩聲走提示聲
        P.drum(4.55, 'luo', 1, 0.5, { wet: 0.45 }); P.drum(4.55, 'taiko', 1, 0.4);
        [[5.8, 8], [6.4, 7], [7.0, 6], [7.6, 5]].forEach(([s, k]) => P.pluck(s, 'yang', k, 0.12, { wet: 0.6 }));
        P.pad(8.4, 11.6, [D(-2)], 0.05, { atk: 1.4, rel: 1.2, cut: 600 });
        for (let i = 0; i < 8; i++) P.drum(10.9 + i * 0.25, i < 4 ? 'muyuL' : 'muyuH', 1, 0.1 + 0.01 * i, { pan: 0.2 });
        P.drum(13.3, 'luo', 0.5, 0.28, { wet: 0.55 });
      },
    },
    tou: {
      a(P) {
        P.pad(0, 3.0, [D(-5), D(-2)], 0.035, { atk: 1.0, rel: 0.8, cut: 600 });
        // 光從囟往上穿：箏一串一串往上，一串比一串高；底下從 A 小調轉到 C、再到 F（變暖）
        [[1.3, 0], [2.2, 2], [3.1, 4], [4.0, 6]].forEach(([s, k0], i) => { for (let j = 0; j < 6; j++) P.pluck(s + j * 0.085, 'zheng', k0 + j, 0.1 + 0.012 * i, { wet: 0.4, pan: -0.35 + 0.14 * j }); });
        P.pad(2.6, 5.4, [D(-4), D(-1), D(3)], 0.04, { atk: 1.0, rel: 0.9, cut: 900 });   // C3 G3 E4
        P.pad(5.0, 9.2, [41, 48, 57], 0.045, { atk: 1.2, rel: 0.8, cut: 800 });   // F2 C3 A3
        for (let i = 0; i < 6; i++) P.pluck(5.1 + i * 0.3, 'yang', [6, 4][i % 2], 0.08, { wet: 0.3, pan: 0.25 });   // 入隧：揚琴 C G 輕輕走
        // 「若闕地及泉，隧而相見」：主題 D G E C A，慢、墊大三和弦
        [[6.9, 7], [7.5, 4], [7.95, 3], [8.5, 1]].forEach(([s, k]) => P.pluck(s, 'pipa', k, 0.22, { wet: 0.36, pan: -0.1 }));
        P.trem(9.0, 0.5, 'pipa', 0, 0.15, { cresc: [1, 0.7], rate: 11, wet: 0.4, pan: -0.1, ring: 0.8 });
        P.pad(8.0, 9.4, [D(-4), D(-1), D(3)], 0.035, { atk: 0.4, rel: 0.4, cut: 900 });
        // 融融／洩洩：對唱，同一句——后土低一個八度（大阮），你高一個八度（箏）
        const line = [0, 1, 2, 3, 4];
        line.forEach((k, i) => P.pluck(9.5 + i * 0.32, 'ruan', k - 5, 0.22, { wet: 0.2, pan: -0.2, len: 0.7, rel: 0.15 }));
        P.pad(9.4, 11.2, [D(-4), D(-1)], 0.035, { atk: 0.6, rel: 0.5, cut: 700 });
        line.forEach((k, i) => P.pluck(11.3 + i * 0.32, 'zheng', k + 5, 0.2, { wet: 0.36, pan: 0.3 }));
        P.pluck(11.3 + 5 * 0.32, 'zheng', 11, 0.19, { wet: 0.45, pan: 0.3 });
        P.pad(11.2, 12.9, [D(-4), D(1)], 0.03, { atk: 0.5, rel: 0.4, cut: 900 });   // 你那句多走一步，到 C6
        // 天光：揚琴在 C E G 上抖著、整體亮起來
        P.trem(12.7, 1.7, 'yang', 6, 0.07, { cresc: [0.3, 1], rate: 10, wet: 0.45, pan: 0.35 }); P.trem(12.75, 1.65, 'yang', 8, 0.06, { cresc: [0.3, 1], rate: 9, wet: 0.45, pan: -0.35 });
        P.pad(12.6, 14.5, [D(-4), D(-1), D(1), D(3)], 0.045, { atk: 1.2, rel: 0.2, cut: 900, to: 2400 });
        P.lp(12.4, 14.4, 5000, 12000);
        // 落下來：D、G 上兩下掃弦，大字「透」落在 C（宮）上
        P.sweep(13.8, 'zheng', [-3, 0, 2, 4], 0.11, { gap: 0.04, wet: 0.4 }); P.sweep(14.15, 'zheng', [-1, 2, 4, 6], 0.12, { gap: 0.04, wet: 0.4 });
        P.sweep(14.5, 'zheng', [-4, -1, 1, 3, 4, 6], 0.15, { gap: 0.045, wet: 0.45 }); P.pluck(14.5, 'ruan', -4, 0.4, { wet: 0.25 }); P.drum(14.5, 'ching', 1, 0.1, { pan: 0.3 });
        P.trem(14.6, 2.0, 'pipa', 6, 0.12, { cresc: [1, 0.25], rate: 11, wet: 0.45, pan: -0.1 });
        P.pad(14.5, 17.2, [D(-4), D(-1), D(1), D(3)], 0.05, { atk: 0.3, rel: 1.6, cut: 1300 });
      },
      b(P) {
        P.pad(1.0, 6.9, [D(-4), D(-1)], 0.05, { atk: 2.0, rel: 1.5, cut: 700 });
        [[1.3, 0], [3.1, 4]].forEach(([s, k0]) => { for (let j = 0; j < 6; j++) P.pluck(s + j * 0.1, 'zheng', k0 + j, 0.11, { wet: 0.5, pan: -0.3 + 0.12 * j }); });
        [[6.9, 7], [7.5, 4], [7.95, 3], [8.5, 1], [9.0, 0]].forEach(([s, k]) => P.pluck(s, 'pipa', k, 0.2, { wet: 0.45 }));
        [0, 1, 2, 3, 4].forEach((k, i) => { P.pluck(9.5 + i * 0.32, 'pipa', k - 5 + 5, 0.13, { wet: 0.4, pan: -0.25 }); P.pluck(11.3 + i * 0.32, 'zheng', k + 5, 0.13, { wet: 0.45, pan: 0.25 }); });
        P.sweep(14.5, 'zheng', [-4, -1, 1, 3, 4, 6], 0.14, { gap: 0.05, wet: 0.5 });
        P.pad(14.5, 17.2, [D(-4), D(-1), D(3)], 0.045, { atk: 0.4, rel: 1.6, cut: 1100 });
      },
    },
  };

  // ---------- 尾聲（2026-11-29 使用者：「三個結局的音樂都可以拉長一些，悠然或者平和，看具體情況而定」）----------
  // 畫面演完、回到遊戲以後，音樂再放一段才收：透悠然（宮調、慢慢走、主題最後落在 C）；斷平和（若華的四個音再走一回、后土那句還是停在 E，
  // 隔一大段空，箏才把那句說完、落到 A）；翻平和但懸著（主題原樣慢慢走一遍，揚琴像數日子，回答只掃到 E 就停——離立冬還有三天）。
  // 第二個參數：甲（true）配得滿一點，乙只留骨架。
  const CODA = {
    fan(P, dense) {
      const T = 13.0;
      P.pad(T, T + 18.5, [D(-5), D(-2)], 0.045, { atk: 1.5, rel: 4, cut: 650 });
      [[0.6, 7], [1.7, 4], [2.4, 3], [3.3, 1], [4.4, 0]].forEach(([t, k]) => P.pluck(T + t, 'zheng', k, 0.12, { wet: 0.45, pan: -0.15 }));   // 主題原樣：D G E C A
      if (dense) P.trem(T + 4.4, 1.8, 'zheng', 0, 0.045, { cresc: [0.8, 0.2], rate: 9, wet: 0.5, pan: -0.15 });
      if (dense) for (let i = 0; i < 8; i++) P.pluck(T + 6.0 + i * 0.9, 'yang', i % 2 ? 3 : 5, 0.06 - 0.004 * i, { wet: 0.4, pan: 0.3 });   // 揚琴 A E 慢慢點著
      else for (let i = 0; i < 4; i++) P.pluck(T + 6.0 + i * 1.8, 'yang', 5, 0.055 - 0.006 * i, { wet: 0.5, pan: 0.3 });
      P.sweep(T + 13.4, 'zheng', [0, 5, 8], 0.08, { gap: 0.08, wet: 0.5 });   // 回答只掃到 E
      P.pluck(T + 14.6, 'pipa', 8, 0.09, { wet: 0.6, pan: -0.1 }); P.pluck(T + 14.6, 'ruan', -5, 0.2, { wet: 0.3 });
    },
    duan(P, dense) {
      const T = 15.6;
      P.pad(T, T + 27, [D(-5), D(-2)], 0.05, { atk: 2.0, rel: 5, cut: 600 });   // A2＋E3
      [[1.0, 8], [2.6, 7], [4.2, 6], [5.8, 5]].forEach(([t, k], i) => P.pluck(T + t, 'yang', k, 0.09 - 0.008 * i, { wet: 0.6, pan: [0.3, -0.3, 0.2, -0.2][i] }));   // 若華的四個音，慢一倍
      if (dense) P.pad(T + 1, T + 8, [D(3)], 0.025, { atk: 2, rel: 2, cut: 1200 });
      [[8.5, 4], [9.3, 3], [10.1, 2], [10.9, 1]].forEach(([t, k]) => P.pluck(T + t, 'pipa', k, 0.15, { wet: 0.45, pan: -0.1 }));   // 后土那句再說一遍
      P.pluck(T + 11.9, 'pipa', 3, 0.13, { wet: 0.55, pan: -0.1 });   // 還是停在 E
      if (dense) P.trem(T + 11.9, 2.2, 'pipa', 3, 0.05, { cresc: [0.7, 0.15], rate: 10, wet: 0.5, pan: -0.1 });
      P.pluck(T + 15.0, 'ruan', -5, 0.24, { wet: 0.3 }); P.pluck(T + 17.0, 'ruan', -7, 0.2, { wet: 0.3 });   // 長長的空，大阮兩聲
      [[19.0, 4], [19.9, 3], [20.8, 2], [21.7, 1], [23.0, 0]].forEach(([t, k], i) => P.pluck(T + t, 'zheng', k, i === 4 ? 0.14 : 0.11, { wet: 0.5, pan: 0.2 }));   // 箏把那句說完：落到 A
      if (dense) P.sweep(T + 23.0, 'zheng', [-5, 0, 3, 5], 0.07, { gap: 0.09, wet: 0.55 });
      P.pluck(T + 23.0, 'ruan', -10, 0.25, { wet: 0.35 });
      P.pad(T + 22.5, T + 28.4, [D(-5), D(0)], 0.04, { atk: 0.8, rel: 4, cut: 700 });
    },
    tou(P, dense) {
      const T = 16.8, b = 0.85, BAR = 4 * b;   // 每分鐘七十拍上下，一小節 3.4 息
      const PROG = [   // 根音（大阮）、墊底、箏的分解和弦（MIDI）：C、Am、F、G（G 不帶 B）
        [48, [48, 55, 64], [60, 67, 72, 67, 76, 67, 72, 67]],
        [45, [45, 52, 60], [57, 64, 69, 64, 72, 64, 69, 64]],
        [41, [41, 48, 57], [53, 60, 65, 60, 69, 60, 65, 60]],
        [43, [43, 50, 62], [55, 62, 67, 62, 74, 62, 67, 62]],
      ];
      for (let i = 0; i < 8; i++) {
        const s = T + i * BAR, [root, padM, arp] = PROG[i % 4];
        P.pluck(s, 'ruan', 0, 0.22, { midi: root, wet: 0.2 });
        P.pad(s, s + BAR + 0.3, padM, 0.05, { atk: 1.0, rel: 0.6, cut: 900 });
        arp.forEach((m, j) => { if (dense || j % 2 === 0) P.pluck(s + j * b / 2, 'zheng', 0, 0.06 + (j % 4 === 0 ? 0.015 : 0), { midi: m, wet: 0.35, pan: j % 2 ? 0.25 : -0.15 }); });
      }
      const at = (beat) => T + beat * b;
      // 第一遍：琵琶唱「洩洩」那句放開了走（E D C｜A 輪 C D｜A C D 輪｜D G D）
      for (const [bt, k, len, tr] of [[0, 8, 2], [2, 7, 1], [3, 6, 1], [4, 5, 2, 1], [6, 6, 1], [7, 7, 1], [8, 5, 1], [9, 6, 1], [10, 7, 2, 1], [12, 7, 1], [13, 4, 1], [14, 7, 2]]) {
        if (tr && dense) P.trem(at(bt), len * b, 'pipa', k, 0.1, { cresc: [1, 0.6], rate: 10, wet: 0.35, pan: -0.1 });
        else P.pluck(at(bt), 'pipa', k, 0.15, { wet: 0.35, pan: -0.1 });
      }
      // 第二遍：箏高一個八度接著唱；揚琴在底下把主題走兩回，都落在 C
      for (const [bt, k] of [[16, 10], [18, 9], [19, 8], [20, 7], [22, 8], [23, 9], [24, 10], [25, 11], [26, 10], [28, 9], [30, 7]]) P.pluck(at(bt), 'zheng', k, 0.13, { wet: 0.4, pan: 0.2 });
      if (dense) for (const [bt, k] of [[16.5, 7], [18, 4], [19, 3], [20.5, 1], [24.5, 7], [26, 4], [27, 3], [28.5, 1]]) P.pluck(at(bt), 'yang', k, 0.08, { wet: 0.4, pan: -0.3 });
      // 收：C 上一個慢慢掃開的和弦，主題在高處最後走一回、落在 C
      const E = T + 8 * BAR;
      P.sweep(E, 'zheng', [-4, -1, 1, 3, 4, 6], 0.12, { gap: 0.07, wet: 0.5 }); P.pluck(E, 'ruan', 0, 0.22, { midi: 36, wet: 0.3 });
      if (dense) P.trem(E + 0.2, 2.6, 'pipa', 6, 0.07, { cresc: [1, 0.15], rate: 10, wet: 0.5, pan: -0.1 });
      [[5.0, 12], [6.2, 9], [7.0, 8], [8.4, 6]].forEach(([t, k]) => P.pluck(E + t, 'zheng', k, 0.08, { wet: 0.65, pan: 0.25 }));   // D G E C
      P.pad(E, E + 14.5, [D(-4), D(-1), D(1), D(3)], 0.045, { atk: 0.4, rel: 7, cut: 1000 });
    },
  };

  // ---------- 粗麻繩斷（2026-11-29 使用者：「繩子斷掉的聲音是不是太清脆了？是否需要做得更接近真實的粗繩斷裂聲音？」，DAILY〈二百三十三〉）----------
  // 遊戲裡說這繩是「麻搓的，繃得像鐵」。真的粗麻繩斷，不會「叮」一聲：先是繃緊時的嘎吱（纖維一下一下黏住又滑開），纖維一根一根崩開的細碎劈啪越來越密，
  // 然後一聲乾而悶、不帶音高的爆裂，繃緊的力一下鬆開的悶響，斷頭回彈抽過空氣「咻」一下，最後甩在紙上一聲輕拍。
  // 這是音效，不是音樂：跟遊戲原有的提示聲走同一條路（不選音樂時也有），在 JS 裡先算成一段聲音（每股的種子不同，四股不會一模一樣）。
  const ROPES = new WeakMap();
  function ropeArr(sr, seed, strain) {
    const rnd = FM.rng(seed), n = Math.floor(sr * (strain + 0.8)), d = new Float32Array(n), B0 = Math.floor(sr * strain);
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
  // 斷繩：在 AudioContext 的 when 那一刻斷（繃緊從 when - strain 起），接到 dest；i 是第幾股（左上、左下、右下、右上）
  const ROPE_PAN = [-0.45, -0.4, 0.4, 0.45], ROPE_STRAIN = [0.6, 0.45, 0.45, 0.45], ROPE_VOL = 0.62;
  function rope(c, dest, when, i) {
    let m = ROPES.get(c); if (!m) ROPES.set(c, m = {});
    const strain = ROPE_STRAIN[i] || 0.45, key = i + ':' + strain;
    if (!m[key]) { const arr = ropeArr(c.sampleRate, 41 + i * 7, strain), b = c.createBuffer(1, arr.length, c.sampleRate); b.getChannelData(0).set(arr); m[key] = b; }
    const src = c.createBufferSource(); src.buffer = m[key]; const g = c.createGain(); g.gain.value = ROPE_VOL; let p = g;
    if (c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = ROPE_PAN[i] || 0; g.connect(p); }
    src.connect(g); p.connect(dest); src.start(Math.max(c.currentTime, when - strain)); src.onended = () => { try { src.disconnect(); g.disconnect(); p.disconnect(); } catch (e) { /* 已斷 */ } };
    return src;   // 停得掉（試聽頁按停時）
  }
  // 提示聲照哪一種斷繩聲：'rope'（粗麻繩，新）把四股斷那四聲 ram 換成 rope:i；'ping'（原本）照舊
  function cuesFor(kind, mode) {
    const L = (SCENES[kind] && SCENES[kind].cues) || []; if (kind !== 'duan' || mode === 'ping') return L.slice();
    let i = 0; return L.map(([t, fn]) => (fn === 'ram' && t < 4 ? [t, 'rope:' + (i++)] : [t, fn]));
  }

  root.END_MUSIC = { SCENES, SCORES, TRIM, play, rope, cuesFor, ROPE_STRAIN, VARIANTS: [['a', '甲・照畫面配'], ['b', '乙・疏']] };
})(typeof window !== 'undefined' ? window : globalThis);

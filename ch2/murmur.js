// 第二章：對話的低語（v0.10.43 進遊戲；試聽稿在 scripts/talk-murmur/，docs/DAILY.md〈一百九十四〉）。
// 使用者：「我們暫時不需要給這些對話配音，可以配置那種低語聲音，不同角色低語音色不同，但是同一角色不同對話音色一樣，都是同一個低語旋律」；
// 聽過三稿（第二稿「稍微柔和一點點」、第三稿「噎鳴和兩個黃獸音色和旋律有些太像」）後：「可以了，接進遊戲」。
// 做法：耳語＝噪聲過三道帶通（母音的共振峰），一個音節一開一關；底下墊一絲有音高的氣聲，旋律才聽得出來。
// 每個角色一組固定的音節（半音、長短、停頓、母音、子音），說哪一句都唱同一段；噪聲用固定的種子、固定的起點，所以每次放出來一模一樣。
// 跟魄的低語（src/sfx.js 的 Whisper：亂數音節、悶、帶回聲、聽起來不安）分開：這裡有旋律、清楚、短，一頁話放一次。
// 遊戲裡由 ch2/back.js 的 murmur() 接：說話框一打開照說話的是誰放（SFX.play，走 SFX.out；靜音不放）。
(function (root) {
  'use strict';
  // 耳語的母音共振峰（赫茲，成人；照角色的身量 fs 縮放）
  const VOW = { a: [820, 1180, 2650], e: [560, 1900, 2650], i: [330, 2300, 3150], o: [620, 920, 2550], u: [370, 840, 2350], 'ə': [540, 1420, 2550] };

  // ---------- 角色 ----------
  // syl：[半音, 長（息）, 之後停多久, 母音, 子音（s 斯、t 特、h 呵、k 咯、H 鼻息、p 嗒，可無）, 音節裡滑幾個半音]
  // vib：[顫幾赫, 顫幾分（cent）]；legato：音和音之間滑過去（每個音最後四成滑到下一個音）
  const VOICES = {
    // v3（使用者：「噎鳴和兩個黃獸音色和旋律有些太像」）：兩隻黃獸是獸——噪聲多、有音高的少、母音暗、喉嚨裡咕嚕、開口前先噴一口鼻息（H）；
    // 噎鳴是人家的孩子——反過來，有音高的多、噪聲少、乾、斷音，一下一下在同一個音上數，指頭一下一聲輕輕的「嗒」（p）。
    '黃獸左': {
      name: '黃獸（左）', pan: -0.45, fs: 0.92, base: 175, wave: 'triangle', tone: 0.13, breath: 1, gain: 0.81, room: 0.22, decay: 1.6, soft: 3800,
      vib: [5.2, 35], legato: true, growl: [22, 0.12],
      // 愛引古書、話多：一口氣連著吟（音和音之間滑過去、帶一點顫），四度五度大跳的五聲調子，尾音拖長往下沉
      syl: [[0, .16, .02, 'a', 'H'], [5, .18, .02, 'o'], [7, .2, .02, 'a'], [5, .16, .02, 'o'], [3, .18, .02, 'u'], [0, .2, .04, 'a'], [3, .16, .02, 'o'], [0, .38, 0, 'a', null, -1]],
    },
    '黃獸右': {
      name: '黃獸（右）', pan: 0.45, fs: 0.78, base: 118, wave: 'sawtooth', tone: 0.1, breath: 1.1, gain: 0.89, room: 0.2, decay: 1.5, soft: 3400, growl: [26, 0.42],
      // 實際、帶路：兩聲短促的鼻息「哼、哼」，再往下一個五度拖長「嗚——」，像狗催人走；喉嚨裡的咕嚕重
      syl: [[0, .12, .1, 'a', 'H'], [0, .12, .18, 'a', 'H'], [-5, .16, .05, 'o'], [-7, .42, 0, 'u', null, -1]],
    },
    '后土': {
      name: '后土', pan: 0, fs: 0.8, base: 98, wave: 'sawtooth', tone: 0.1, breath: 1.05, gain: 1, room: 0.42, decay: 2.8, hum: [49, 0.07],
      // 冷、短句、背對著人：四個音節，慢，第二個後頭停很久，一路往下沉，地底的回聲
      syl: [[0, .32, .1, 'o', 'h'], [-1, .36, .38, 'a'], [-3, .3, .1, 'u'], [-5, .52, 0, 'o', null, -1.5]],
    },
    '噎鳴': {
      name: '噎鳴', pan: 0.12, fs: 1.22, base: 330, wave: 'sine', tone: 0.42, breath: 0.55, gain: 1.9, room: 0.08, decay: 1, soft: 4200,
      // 后土的兒子，扳著手指數日子：同一個音上一下一下數四下，停一下，再高一點數兩下，最後一聲往上噎住（「噎」）；乾、斷音、幾乎不帶回聲
      syl: [[0, .07, .13, 'i', 'p'], [0, .07, .13, 'i', 'p'], [0, .07, .13, 'i', 'p'], [0, .07, .28, 'i', 'p'], [2, .07, .13, 'e', 'p'], [2, .07, .22, 'e', 'p'], [14, .06, 0, 'ə', 'k', 2]],
    },
  };
  const PRE = 0.13;
  const SOFT = 4300;   // 整段的低通（赫茲）：嘶嘶聲的邊磨掉一點
  const LEVEL = 0.215;   // 照遊戲的路（SFX.out 0.45）量約 −28.5 LUFS：比提示聲（−32 到 −37）大一點、比虎嘯（瞬時最大 −27）小
  const length = (who) => { const V = VOICES[who]; if (!V) return 0; return PRE + V.syl.reduce((s, x) => s + x[1] + x[2], 0) + 0.12; };

  // ---------- 材料（每個 AudioContext 算一次；固定種子，放幾次都一樣） ----------
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const CACHE = new WeakMap();
  function mats(c) {
    let m = CACHE.get(c); if (m) return m;
    const sr = c.sampleRate, mk = (secs, fill) => { const n = Math.floor(sr * secs), b = c.createBuffer(1, n, sr); fill(b.getChannelData(0), n); return b; };
    const pink = mk(3, (d, n) => { const r = rng(20261126); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.05) * 3; } });
    const white = mk(1, (d, n) => { const r = rng(1126); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1; });
    const rooms = {};
    const room = (secs, decay) => { const k = secs + ':' + decay; if (rooms[k]) return rooms[k]; const n = Math.floor(sr * secs), b = c.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const r = rng(77 + ch), d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / n, decay); } return (rooms[k] = b); };
    m = { pink, white, room }; CACHE.set(c, m); return m;
  }
  const bp = (c, f, q) => { const x = c.createBiquadFilter(); x.type = 'bandpass'; x.frequency.value = f; x.Q.value = q; return x; };
  const flt = (c, type, f, q) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q == null ? 0.7 : q; return x; };

  function env(g, t, dur, peak, att, rel, hard) {   // 一個音節的開關：起得快、中段略收、收尾照 rel（噎的那一聲 hard：一下就斷）
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + att);
    g.gain.linearRampToValueAtTime(peak * 0.82, t + Math.max(att + 0.01, dur * 0.6));
    if (hard) { g.gain.setValueAtTime(peak * 0.82, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.006); }
    else g.gain.linearRampToValueAtTime(0, t + dur + rel);
  }
  function consonant(c, bus, M, t, kind, F2) {   // 子音：斯（高的嘶）、特（一下輕彈）、呵（送氣）、咯（喉頭一卡）、H 鼻息（獸）、p 指頭的嗒（噎鳴數日子）
    const s = c.createBufferSource(), g = c.createGain(); let f, at = t, dur;
    if (kind === 's') { s.buffer = M.white; f = flt(c, 'highpass', 3900, 0.6); at = t - 0.05; dur = 0.07; env(g, at, dur * 0.6, 0.12, 0.025, 0.035); }
    else if (kind === 't') { s.buffer = M.white; f = bp(c, 2600, 1.2); at = t - 0.014; dur = 0.022; env(g, at, 0.007, 0.28, 0.004, 0.014); }
    else if (kind === 'h') { s.buffer = M.pink; f = bp(c, F2, 1.6); at = t - 0.06; dur = 0.08; env(g, at, 0.05, 0.24, 0.035, 0.035); }
    else if (kind === 'H') { s.buffer = M.pink; f = flt(c, 'lowpass', 1300, 0.6); at = t - 0.11; dur = 0.1; env(g, at, 0.06, 0.5, 0.025, 0.05); }   // v3 黃獸開口前噴一口鼻息
    else if (kind === 'p') { s.buffer = M.white; f = bp(c, 2100, 5); at = t - 0.004; dur = 0.012; env(g, at, 0.003, 0.2, 0.001, 0.01); }   // v3 噎鳴扳指頭：輕輕一聲嗒
    else { s.buffer = M.white; f = bp(c, 1300, 2.5); dur = 0.016; env(g, at, 0.005, 0.4, 0.002, 0.012); }
    s.connect(f); f.connect(g); g.connect(bus); s.start(at, (t * 7.13) % 0.8); s.stop(at + dur + 0.05);
  }

  // 放一段：who 是角色，out 是接到哪（試聽頁的總音量；遊戲裡是 SFX.out），t0 從什麼時候起；回傳放完（連回聲）的時間
  function play(c, out, who, t0) {
    const V = VOICES[who]; if (!V) return t0;
    const M = mats(c), bus = c.createGain(); bus.gain.value = V.gain * LEVEL;
    let tail = bus;
    { const soft = flt(c, 'lowpass', V.soft || SOFT, 0.5); tail.connect(soft); tail = soft; }   // v2（使用者：「聲音稍微柔和一點點」）：整段過一道輕的低通
    if (V.growl) {   // 喉嚨裡的咕嚕：音量照三十一赫一抖一抖
      const am = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); am.gain.value = 1 - V.growl[1] / 2; lfo.frequency.value = V.growl[0]; lg.gain.value = V.growl[1] / 2;
      lfo.connect(lg); lg.connect(am.gain); lfo.start(Math.max(t0, c.currentTime)); lfo.stop(Math.max(t0, c.currentTime) + length(who) + 0.2); tail.connect(am); tail = am;
    }
    const pn = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (pn.pan) pn.pan.value = V.pan;
    const dry = c.createGain(), wet = c.createGain(), cv = c.createConvolver(); dry.gain.value = 1 - V.room * 0.5; wet.gain.value = V.room; cv.buffer = M.room(V.decay, 2.6);
    tail.connect(dry); tail.connect(cv); cv.connect(wet); dry.connect(pn); wet.connect(pn); pn.connect(out);
    const maxDur = Math.max(...V.syl.map(x => x[1]));
    let t = Math.max(t0, c.currentTime) + PRE;   // 子音（斯、呵）比母音早一點起，前頭留一小段
    V.syl.forEach((sy, i) => {
      const [semi, dur, gap, vw, cons, bend] = sy, F = VOW[vw].map(f => f * V.fs), last = i === V.syl.length - 1, hard = cons === 'k';
      const pk = 0.7 + 0.3 * (dur / maxDur);
      if (cons && cons !== 'k') consonant(c, bus, M, t, cons, F[1]);
      // 噪聲的母音：三道共振峰；往下一個母音的方向挪一點（連著說的味道）
      const nx = V.syl[i + 1], F2n = nx ? VOW[nx[3]].map(f => f * V.fs) : F;
      const src = c.createBufferSource(), g = c.createGain(); src.buffer = M.pink; env(g, t, dur, pk * V.breath, Math.min(0.05, dur * 0.38), last ? 0.14 : 0.07, hard);
      F.forEach((f, k) => { const b = bp(c, f, [5, 6.5, 8][k]), a = c.createGain(); a.gain.value = [1, 0.58, 0.22][k] * 2.6; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(f * 0.8 + F2n[k] * 0.2, t + dur); src.connect(b); b.connect(a); a.connect(g); });
      g.connect(bus); src.start(t, (i * 0.37) % 2.5); src.stop(t + dur + 0.2);
      // 一絲有音高的氣聲：旋律靠它
      const os = c.createOscillator(), og = c.createGain(), f0 = V.base * Math.pow(2, semi / 12);
      os.type = V.wave; os.frequency.setValueAtTime(f0, t);
      if (V.legato && nx) { os.frequency.setValueAtTime(f0, t + dur * 0.6); os.frequency.linearRampToValueAtTime(V.base * Math.pow(2, nx[0] / 12), t + dur + gap); }
      else os.frequency.linearRampToValueAtTime(f0 * Math.pow(2, (bend || 0) / 12), t + dur);
      if (V.vib) { const lv = c.createOscillator(), lg = c.createGain(); lv.frequency.value = V.vib[0]; lg.gain.value = V.vib[1]; lv.connect(lg); lg.connect(os.detune); lv.start(t); lv.stop(t + dur + 0.2); }
      const ob = bp(c, F[0], 1.6), ol = flt(c, 'lowpass', F[1] * 0.85, 0.6); env(og, t, dur, pk * V.tone, Math.min(0.055, dur * 0.4), last ? 0.12 : 0.06, hard);
      os.connect(ob); ob.connect(ol); ol.connect(og); og.connect(bus); os.start(t); os.stop(t + dur + 0.2);
      if (hard) consonant(c, bus, M, t + dur, 'k', F[1]);
      t += dur + gap;
    });
    if (V.hum) {   // 后土：地底一絲低鳴，整段墊著
      const h = c.createOscillator(), h2 = c.createOscillator(), hg = c.createGain(), lp = flt(c, 'lowpass', 220, 0.7); h.frequency.value = V.hum[0]; h2.frequency.value = V.hum[0] * 2; h.type = 'sine'; h2.type = 'sine';
      const h0 = Math.max(t0, c.currentTime); hg.gain.setValueAtTime(0, h0); hg.gain.linearRampToValueAtTime(V.hum[1], h0 + 0.25); hg.gain.setValueAtTime(V.hum[1], t - 0.2); hg.gain.linearRampToValueAtTime(0, t + 0.3);
      h.connect(lp); h2.connect(lp); lp.connect(hg); hg.connect(bus); h.start(h0); h2.start(h0); h.stop(t + 0.4); h2.stop(t + 0.4);
    }
    return t + 0.1 + V.decay * 0.6;
  }

  root.MURMUR = { VOICES, VOW, play, length };
})(typeof window !== 'undefined' ? window : globalThis);

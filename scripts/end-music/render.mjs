// 結局音樂離線算成 WAV（量響度用；2026-11-29）：NODE_PATH=$(npm root -g) node scripts/end-music/render.mjs 輸出資料夾 [cues]
// 帶 cues 就連遊戲原有的提示聲一起算（提示聲走 SFX.out 0.45，跟試聽頁一樣）
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), OUT = path.resolve(process.argv[2] || '.'), CUES = process.argv[3] === 'cues' || process.argv[3] === 'cues-ping', ROPE = process.argv[3] === 'cues-ping' ? 'ping' : 'rope';
const code = ['src/sfx.js', 'src/fightmusic.js', 'ch2/rope.js', 'scripts/end-music/scores.js'].map(p => fs.readFileSync(path.join(root, p), 'utf8')).join('\n');
const b = await chromium.launch(), pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.setContent('<html><body></body></html>'); await pg.addScriptTag({ content: code });
fs.mkdirSync(OUT, { recursive: true });
const KINDS = process.argv[4] ? process.argv[4].split(',') : ['fan', 'duan', 'tou'], VS = process.argv[5] ? process.argv[5].split(',') : ['a', 'b'];
for (const kind of KINDS) for (const v of VS) {
  const b64 = await pg.evaluate(async ({ kind, v, cues, rope }) => {
    const sr = 48000, len = END_MUSIC.SCENES[kind].total + 1.5, oc = new OfflineAudioContext(2, Math.ceil(sr * len), sr);
    if (v !== 'none') END_MUSIC.play(oc, oc.destination, kind, v, { rope });
    if (cues && window.SFX) {   // 提示聲：SFX 的函式照「現在」排，離線時用 suspend 停在那一刻再排
      SFX.play = function (fn) { fn(this.ctx, this.out, this.ctx.currentTime); };   /* 離線時不要再叫 resume（停在 suspend 那一刻時會多 resume 一次、吃掉頭一聲） */
      SFX.ctx = oc; SFX.out = oc.createGain(); SFX.out.gain.value = 0.45; SFX.out.connect(oc.destination); SFX.muted = false;
      const n = sr, nb = oc.createBuffer(1, n, sr), d = nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; SFX.noiseBuf = nb;
      for (const [t, fn] of END_MUSIC.cuesFor(kind, rope)) { if (fn.indexOf('rope:') === 0) { END_MUSIC.rope(oc, SFX.out, t + 0.02, +fn.slice(5)); continue; } const at = Math.round((t + 0.02) * sr / 128) * 128 / sr; /* suspend 只停得在 128 個取樣的邊上 */ oc.suspend(at).then(() => { SFX[fn](); oc.resume(); }); }
    }
    const buf = await oc.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length;
    const ab = new ArrayBuffer(44 + n * 4), dv = new DataView(ab), w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    let s = ''; const u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s);
  }, { kind, v, cues: CUES, rope: ROPE });
  fs.writeFileSync(path.join(OUT, kind + '-' + v + (CUES ? (ROPE === 'ping' ? '-cues-ping' : '-cues') : '') + '.wav'), Buffer.from(b64, 'base64'));
}
console.log('errors', JSON.stringify(errs)); await b.close();

// 用無頭 Chromium 的 OfflineAudioContext 把每一聲算成 WAV（照遊戲的路：SFX.out 0.45），再用 ffmpeg 的 ebur128 量響度
// NODE_PATH=$(npm root -g) node measure.mjs 輸出資料夾   （在這個資料夾裡跑）
import { createRequire } from 'module'; import fs from 'fs'; import { execSync } from 'child_process';
const require = createRequire(process.env.NODE_PATH + '/x'); const { chromium } = require('playwright');
const OUT = process.argv[2] || 'wav'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(); const page = await browser.newPage();
await page.setContent('<html><body></body></html>');
for (const f of ['../../src/sfx.js', '../../src/amb.js']) await page.addScriptTag({ path: f });
await page.addScriptTag({ content: "window.CUES = Object.assign({}, SFX.cue, { OPEN_SEA: AMB.SCENES.find(s => s.id === 'opensea') });" });   // v0.9.123 起提示聲在 SFX.cue、遠洋在 AMB.SCENES
const JOBS = [['tiger', 2], ['pounce-虎', 1.5], ['pounce-豹', 1.5], ['pounce-狼', 1.5], ['pounce-豬', 1.5], ['pounce-牛', 1.5], ['whisper-1', 8], ['whisper-5', 8], ['whisper-10', 8], ['candle', 2], ['fire', 4], ['sea', 40], ['opensea', 40], ['learn', 1.5]];
for (const [id, dur] of JOBS) {
  const b64 = await page.evaluate(async ([id, dur]) => {
    const sr = 44100, c = new OfflineAudioContext(2, Math.round(sr * dur), sr), out = c.createGain(); out.gain.value = 0.45; out.connect(c.destination);
    const nb = c.createBuffer(1, sr, sr), nd = nb.getChannelData(0); for (let i = 0; i < sr; i++) nd[i] = Math.random() * 2 - 1;
    const keep = { ctx: SFX.ctx, out: SFX.out, nb: SFX.noiseBuf }; SFX.ctx = c; SFX.out = out; SFX.noiseBuf = nb;
    try {
      if (id === 'tiger') SFX.beast('虎'); else if (id === 'learn') SFX.learn();
      else if (id === 'tigerPounce') { CUES.pounceWarn(c, out, 0.05, '虎'); SFX.play((cc, o) => {}); const t = 0.45; const fn = (cc, o, tt) => {}; }
      else if (id.startsWith('pounce-')) CUES.pounceWarn(c, out, 0.05, id.slice(7));
      else if (id.startsWith('whisper-')) { const w = CUES.Whisper(c, out); w.set(+id.slice(8), 0, 0.001); w.plan(dur); }
      else if (id === 'candle') CUES.candleLow(c, out, 0.05); else if (id === 'fire') CUES.fireLow(c, out, 0.05);
      else { const sc = id === 'sea' ? AMB.SCENES.find(s => s.id === 'sea') : CUES.OPEN_SEA, g = c.createGain(); g.gain.value = 1.5 * Math.pow(0.6, 1.6); g.connect(out); AMB.Runner(c, g, sc, 12345).offline(dur, 2); }
    } finally { /* 下面算完再換回 */ }
    const buf = await c.startRendering(); SFX.ctx = keep.ctx; SFX.out = keep.out; SFX.noiseBuf = keep.nb;
    const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length;
    const ab = new ArrayBuffer(44 + n * 4), v = new DataView(ab); const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    let bin = ''; const u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(bin);
  }, [id, dur]);
  const f = `${OUT}/${id}.wav`; fs.writeFileSync(f, Buffer.from(b64, 'base64'));
  const log = execSync(`ffmpeg -hide_banner -nostats -i "${f}" -af ebur128=peak=true -f null - 2>&1`).toString();
  const I = (log.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop(), M = [...log.matchAll(/M:\s*(-?[\d.]+)/g)].map(m => +m[1]).filter(x => x > -70), tp = (log.match(/Peak:\s+(-?[\d.]+) dBFS/g) || []).pop();
  console.log(id.padEnd(12), 'I', I && I.replace(/\s+/g, ' '), ' Mmax', M.length ? Math.max(...M).toFixed(1) : '-', ' ', tp && tp.replace(/\s+/g, ' '));
}
await browser.close();

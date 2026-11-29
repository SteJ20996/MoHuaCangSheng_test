// 紙背聲景（v0.10.75）：照 scripts/ambience/render.mjs，多載 ch2/amb.js、只算紙背幾處與洞窟（量響度，調 trim）
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(process.env.NODE_PATH + '/x');
const { chromium } = require('playwright');
const DUR = +(process.argv[2] || 40), ONLY = process.argv[3] || '', OUT = process.argv[4] || 'wav';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(); const page = await browser.newPage();
await page.setContent('<html><body></body></html>'); await page.addScriptTag({ path: '../../src/amb.js' }); await page.addScriptTag({ path: '../../ch2/amb.js' });
const ids = await page.evaluate(() => AMB.SCENES.filter(s => s.ch2 || s.id === 'cave').map(s => s.id));
const res = {};
for (const id of ids) {
  if (ONLY && ONLY.split(',').indexOf(id) < 0) continue;
  const r = await page.evaluate(async ([id, dur]) => {
    const sr = 44100, c = new OfflineAudioContext(2, sr * dur, sr);
    const master = c.createGain(); master.gain.value = 0.9; const comp = c.createDynamicsCompressor();
    comp.threshold.value = -10; comp.ratio.value = 4; comp.knee.value = 6; comp.attack.value = 0.005; comp.release.value = 0.25;
    master.connect(comp); comp.connect(c.destination);
    const sc = AMB.SCENES.find(s => s.id === id); const run = AMB.Runner(c, master, sc, 12345); run.offline(dur, 2);
    const buf = await c.startRendering(); const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length;
    let ss = 0, pk = 0; for (let i = sr * 2; i < n - sr * 2; i++) { ss += (L[i] * L[i] + R[i] * R[i]) / 2; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
    const rms = Math.sqrt(ss / (n - sr * 4));
    // 16 位元 WAV
    const ab = new ArrayBuffer(44 + n * 4), v = new DataView(ab); const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    let bin = ''; const u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return { rmsDb: +(20 * Math.log10(rms)).toFixed(1), peakDb: +(20 * Math.log10(pk)).toFixed(1), b64: btoa(bin) };
  }, [id, DUR]);
  fs.writeFileSync(`${OUT}/${id}.wav`, Buffer.from(r.b64, 'base64'));
  res[id] = { rmsDb: r.rmsDb, peakDb: r.peakDb };
  console.log(id, r.rmsDb, 'dB RMS', r.peakDb, 'dB peak');
}
await browser.close();

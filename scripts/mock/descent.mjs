// 第二章「順著地維下去」的過場樣張（DAILY〈一百三十五〉）：開 descent.html，一格一格叫 render(t) 存成圖，用 ffmpeg 接成 MP4。
// 用法：NODE_PATH=$(npm root -g) node scripts/mock/descent.mjs [輸出資料夾] [每秒幾格，預設 30] [--stills 0.5,2,4]（只存這幾個時刻的圖） [--page descent-side]（換一頁，預設 descent） [--up]（反過來的一版：紙背回到地上，存成 ascent） [--audio]（只重做聲音、合進已有的影片）
// 聲音由 descent-audio.html 的 renderAudio() 合成（〈一百四十〉），影片做好後自動合進去（AAC 192k）。
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), si = args.indexOf('--stills'), stills = si >= 0 ? args.splice(si, 2)[1].split(',').map(Number) : null, pi = args.indexOf('--page'), pageName = pi >= 0 ? args.splice(pi, 2)[1] : 'descent', ui = args.indexOf('--up'), up = ui >= 0 ? (args.splice(ui, 1), true) : false, outName = up ? 'ascent' : pageName, ai = args.indexOf('--audio'), audioOnly = ai >= 0 ? (args.splice(ai, 1), true) : false;
const out = args[0] || path.join(here, '..', '..', 'docs', 'mock'), fps = Number(args[1] || 30);
fs.mkdirSync(out, { recursive: true });
const browser = await pw.chromium.launch();
async function addAudio(mp4) {   // 合成聲音，跟影片接在一起（影片照抄，只換聲音）
  if (pageName !== 'descent') return;
  const ap = await browser.newPage(); await ap.goto('file://' + path.join(here, 'descent-audio.html')); await ap.waitForFunction(() => window.READY === true);
  const r = await ap.evaluate((u) => window.renderAudio(u), up); await ap.close();
  const wav = path.join(out, outName + '.wav'), tmp = path.join(out, outName + '.tmp.mp4'); fs.writeFileSync(wav, Buffer.from(r.wav, 'base64'));
  execSync(`ffmpeg -y -loglevel error -i "${mp4}" -i "${wav}" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "${tmp}"`); fs.renameSync(tmp, mp4); fs.rmSync(wav);
  console.log('audio', mp4, 'peak', r.peak.toFixed(3));
}
if (audioOnly) { await addAudio(path.join(out, outName + '.mp4')); await browser.close(); process.exit(0); }
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, locale: 'zh-TW' });
await page.goto('file://' + path.join(here, pageName + '.html') + (up ? '?up=1' : ''));
await page.waitForFunction(() => window.READY === true, null, { timeout: 30000 });
const grab = (t, q) => page.evaluate(([t, q]) => { window.render(t); return document.getElementById('c').toDataURL(q ? 'image/jpeg' : 'image/png', q || undefined); }, [t, q]);
if (stills) {
  for (const t of stills) { const d = await grab(t); fs.writeFileSync(path.join(out, outName + '-' + String(t).replace('.', '_') + 's.png'), Buffer.from(d.split(',')[1], 'base64')); }
  console.log('stills', stills.join(' '));
} else {
  const dur = await page.evaluate(() => window.DURATION), n = Math.round(dur * fps), tmp = fs.mkdtempSync(path.join(out, 'frames-'));
  for (let f = 0; f < n; f++) { const d = await grab(f / fps, 0.93); fs.writeFileSync(path.join(tmp, String(f).padStart(4, '0') + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); }
  const mp4 = path.join(out, outName + '.mp4');
  execSync(`ffmpeg -y -loglevel error -framerate ${fps} -i "${tmp}/%04d.jpg" -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -movflags +faststart "${mp4}"`);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('wrote', mp4, n, 'frames');
  await addAudio(mp4);
}
await browser.close();

// 結局的畫面錄成影片（不帶聲音）：照 CH2_END.seek() 一格一格截、再用 ffmpeg 接成 mp4（試聽頁用；2026-11-29）
// node scripts/end-music/capture.cjs http://127.0.0.1:8131/ 輸出資料夾 [每秒幾格=25]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const ROOT = (process.argv[2] || 'http://127.0.0.1:8131/').replace(/\/?$/, '/'), OUT = path.resolve(process.argv[3] || '.'), FPS = +(process.argv[4] || 25);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('xieyi.lang', 'hant'); localStorage.setItem('xieyi.tut', 'off'); localStorage.setItem('xieyi.mute', '1'); } catch (e) { } });
  await pg.goto(ROOT + 'index.html?autostart=1&over=1&seed=7', { waitUntil: 'load' });
  await pg.waitForFunction(() => window.XIEYI && XIEYI.game && !XIEYI.game.paused && window.CH2_END, null, { timeout: 30000 }); await pg.waitForTimeout(1500);
  for (const kind of ['fan', 'duan', 'tou']) {
    const dir = path.join(OUT, 'frames-' + kind); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const len = await pg.evaluate((k) => { document.querySelectorAll('.toast').forEach(t => t.remove()); CH2_END.play(XIEYI.game, k, () => { }, () => { }); return CH2_END.len(k); }, kind);
    const n = Math.round(len * FPS);
    for (let i = 0; i < n; i++) {
      await pg.evaluate((t) => new Promise(r => { CH2_END.seek(t); requestAnimationFrame(() => requestAnimationFrame(r)); }), i / FPS);
      await pg.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 });
    }
    await pg.evaluate(() => CH2_END.seek(99)); await pg.waitForTimeout(300);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, kind + '.mp4')]);
    console.log(kind, n, 'frames →', fs.statSync(path.join(OUT, kind + '.mp4')).size, 'bytes');
  }
  console.log('errors', JSON.stringify(errs)); await b.close();
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });

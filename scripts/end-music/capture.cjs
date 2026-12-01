// 結局的畫面錄成影片（不帶聲音；試聽頁用；2026-11-29）
// node scripts/end-music/capture.cjs http://127.0.0.1:8131/ 輸出資料夾 [每秒幾格=30] [fan,duan,tou]
// 2026-11-29 使用者：「畫面不穩定有嚴重抖動」——第一版照 CH2_END.seek() 跳到那一刻就截圖，可是結局照真的時間一直在走，
// 跳過去到截下來之間又走了不定的幾十毫秒，每一格的時刻忽前忽後，動的東西就來回抖。這一版換成假的鐘：
// 頁面上的 performance.now() 與 requestAnimationFrame 都由這裡推，每一格整整推 1/每秒幾格 息、畫完才截，截的時候什麼都不動。
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const ROOT = (process.argv[2] || 'http://127.0.0.1:8131/').replace(/\/?$/, '/'), OUT = path.resolve(process.argv[3] || '.'), FPS = +(process.argv[4] || 30);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('xieyi.lang', 'hant'); localStorage.setItem('xieyi.tut', 'off'); localStorage.setItem('xieyi.mute', '1'); } catch (e) { } });
  await pg.goto(ROOT + 'index.html?autostart=1&over=1&seed=7', { waitUntil: 'load' });
  await pg.waitForFunction(() => window.XIEYI && XIEYI.game && !XIEYI.game.paused && window.CH2_END, null, { timeout: 30000 }); await pg.waitForTimeout(1500);
  // 假的鐘：從這裡起頁面的時間只在 __step() 時往前走
  await pg.evaluate(() => {
    const P = window.performance; window.__vt = P.now(); const q = [];
    Object.defineProperty(P, 'now', { configurable: true, value: () => window.__vt });
    window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
    window.__step = (ms) => { window.__vt += ms; const cbs = q.splice(0); for (const cb of cbs) { try { cb(window.__vt); } catch (e) { console.error(e); } } };
  });
  for (const kind of (process.argv[5] || 'fan,duan,tou').split(',')) {   // 第五個參數：只錄哪幾段（v0.10.81）
    const dir = path.join(OUT, 'frames-' + kind); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const len = await pg.evaluate((k) => { document.querySelectorAll('.toast').forEach(t => t.remove()); __step(16); CH2_END.play(XIEYI.game, k, () => { }, () => { }); return CH2_END.len(k); }, kind);
    const n = Math.round(len * FPS);
    for (let i = 0; i < n; i++) {
      await pg.evaluate((ms) => __step(ms), i === 0 ? 0 : 1000 / FPS);
      await pg.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 });
    }
    await pg.evaluate(() => { for (let i = 0; i < 40 && CH2_END.on; i++) __step(500); });   // 演完收掉
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, kind + '.mp4')]);
    console.log(kind, n, 'frames →', fs.statSync(path.join(OUT, kind + '.mp4')).size, 'bytes');
  }
  console.log('errors', JSON.stringify(errs)); await b.close();
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });

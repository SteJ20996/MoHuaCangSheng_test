// 結局的畫面錄成影片（不帶聲音；試聽頁用；2026-11-29）
// node scripts/end-music/capture.cjs http://127.0.0.1:8131/ 輸出資料夾 [每秒幾格=30] [fan,duan,tou]
// v0.10.83 起結局的紙是這一局的地圖：SAVE=存檔.json（匯入第七格接著玩）、WALK=1（程式做的存檔補走過的地方）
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
  if (!process.env.SAVE) {
    await pg.goto(ROOT + 'index.html?autostart=1&over=1&seed=7', { waitUntil: 'load' });
    await pg.waitForFunction(() => window.XIEYI && XIEYI.game && !XIEYI.game.paused && window.CH2_END, null, { timeout: 30000 }); await pg.waitForTimeout(1500);
  } else {   // v0.10.83 結局的紙照這一局的地圖畫：SAVE=存檔.json 先匯入第七格、從那裡接著玩（新開的一局幾乎沒走過，紙是空的）
    await pg.goto(ROOT + 'index.html'); await pg.waitForSelector('.save-card[data-slot="7"]', { state: 'attached', timeout: 30000 }); await pg.waitForTimeout(800);
    const panel = () => pg.evaluate(() => { const e = document.getElementById('savepanel'); if (e && e.classList.contains('hidden')) document.getElementById('btn-saves').click(); });
    await panel(); await pg.click('.save-card[data-slot="7"]', { position: { x: 20, y: 12 } }); await pg.waitForTimeout(300);
    await pg.evaluate(() => document.getElementById('btn-import').click()); await pg.waitForTimeout(400);
    await pg.setInputFiles('#xfer-file', path.resolve(process.env.SAVE)); await pg.waitForTimeout(1200);
    await pg.evaluate(() => { const bt = [...document.querySelectorAll('#xfer button')].find(x => /讀進第七格/.test(x.textContent)); if (bt) bt.click(); }); await pg.waitForTimeout(1200);
    await pg.evaluate(() => { const bt = [...document.querySelectorAll('#xfer button')].find(x => /關閉/.test(x.textContent)); if (bt) bt.click(); }); await pg.waitForTimeout(300);
    await panel(); await pg.click('.save-card[data-slot="7"] .save-go');
    await pg.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.ch2 && !XIEYI.game.paused && window.CH2_END, null, { timeout: 30000 }); await pg.waitForTimeout(2500);
    if (process.env.WALK) console.log('walked', await pg.evaluate(() => {   // WALK=1：測試存檔是程式做的、紙背幾乎沒走過——照「地縫→囟→三角」走一遍、地上照本島與去過的地方，把看得到的記成走過
      const g = XIEYI.game, C = g.ch2, B = C.back, F = g.front || g.world, cr = C.crack('back'), op = (x, y) => B.openAt ? B.openAt(x, y) : true;
      const bit = (w, x, y) => { const cx = Math.floor(x / 16), cy = Math.floor(y / 16), b = w.seenBits(cx, cy), i = (y - cy * 16) * 16 + (x - cx * 16); b[i >> 3] |= 1 << (i & 7); };
      const disc = (w, px, py, r, ok) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) { const x = Math.round(px + dx), y = Math.round(py + dy); if (!ok || ok(x, y)) bit(w, x, y); } };
      const near = (x, y) => op(x, y) || op(x + 1, y) || op(x - 1, y) || op(x, y + 1) || op(x, y - 1);
      const line = (ax, ay, bx, by, r) => { const L = Math.hypot(bx - ax, by - ay), n = Math.ceil(L / 14); for (let k = 0; k <= n; k++) { const u = k / n, s = Math.sin(u * 9 + ax) * 40; disc(B, ax + (bx - ax) * u - (by - ay) / L * s, ay + (by - ay) * u + (bx - ax) / L * s, r, near); } };
      line(cr[0], cr[1], 0, 0, 30); for (const K of B.knots) { line(0, 0, K.x, K.y, 30); disc(B, K.x, K.y, 80, near); } disc(B, 0, 0, 60, near); disc(B, cr[0], cr[1], 70, near);
      const p = g.player; disc(F, 0, 0, 170); for (const z of G.zones(F.seed)) if ((p.zones || {})[z.id]) disc(F, z.x, z.y, (z.ext || z.r || 30) + 20); const fc = C.crack('front'); if (fc) disc(F, fc[0], fc[1], 90);
      return true;
    }));
    await pg.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  }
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

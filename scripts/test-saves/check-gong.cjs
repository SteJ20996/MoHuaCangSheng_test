// 檢查「剛斃共工」的存檔：照使用者的路匯入一般的空格（起始頁→存檔→點第一格→匯入存檔→選檔→讀進第一格→讀這格），再照玩家的路從地縫下去：是不是會死的一般局、下得去、黃獸來帶路、存得回來
// 用法：NODE_PATH=$(npm root -g) node check-gong.cjs 存檔.json [截圖資料夾]（PORT=8151 換埠；URL=… 直接給網址）
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const file = path.resolve(process.argv[2]), out = process.argv[3], N = 1, url = process.env.URL || 'http://127.0.0.1:' + (process.env.PORT || 8131) + '/index.html';
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const btn = (sel, re) => pg.evaluate(([s, r]) => { const x = [...document.querySelectorAll(s)].find(e => new RegExp(r).test(e.textContent)); if (x) x.click(); return !!x; }, [sel, re]);
  await pg.goto(url); await pg.waitForSelector('.save-card[data-slot="' + N + '"]', { state: 'attached', timeout: 30000 }); await pg.waitForTimeout(800);
  const openSaves = () => pg.evaluate(() => { const e = document.getElementById('savepanel'); if (e && e.classList.contains('hidden')) document.getElementById('btn-saves').click(); });
  await openSaves(); await pg.click('.save-card[data-slot="' + N + '"]', { position: { x: 20, y: 12 } }); await pg.waitForTimeout(300);
  await pg.evaluate(() => document.getElementById('btn-import').click()); await pg.waitForTimeout(400); await pg.setInputFiles('#xfer-file', file); await pg.waitForTimeout(1200);
  const read = await btn('#xfer button', '讀進第一格'); await pg.waitForTimeout(1000); await btn('#xfer button', '關閉'); await pg.waitForTimeout(300); await openSaves();
  await pg.click('.save-card[data-slot="' + N + '"] .save-go'); await pg.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.ch2 && !XIEYI.game.paused, null, { timeout: 30000 }); await pg.waitForTimeout(1500);
  if (out) await pg.screenshot({ path: path.join(out, 'gong-load.png') });
  const at = await pg.evaluate(() => { const g = XIEYI.game, p = g.player, hp = p.hp; g.hurt(7, '傷'); const o = { slot: g.slot, test: !!g.test, day: g.day(), lv: g.level(), diff: g.diff.key, under: g.under(), been: !!g.ch2.st().been, mortal: p.hp < hp, next: g.nextSteps()[0].t }; p.hp = hp; return o; });
  // 走到地縫邊、面向它按兩次 E，下去的過場按一下跳過
  const down = await pg.evaluate(async () => {
    const g = XIEYI.game, p = g.player, c = g.ch2.crack('front'), nap = (ms) => new Promise(r => setTimeout(r, ms)), key = (k) => { window.dispatchEvent(new KeyboardEvent('keydown', { code: k, bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: k, bubbles: true })); };
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1]]) { const d = G.DB[g.world.get(c[0] + dx, c[1] + dy)]; if (d && d.kind !== 'water' && d.walk > 0) { p.x = p.rx = c[0] + dx; p.y = p.ry = c[1] + dy; p.fx = -dx; p.fy = -dy; break; } }
    const log = []; for (let i = 0; i < 60 && !g.under(); i++) { key('KeyE'); await nap(350); if (g.cine || document.querySelector('.cine')) key('Escape'); if (g.msgText && log[log.length - 1] !== g.msgText) log.push(g.msgText); }
    for (let i = 0; i < 40 && (g.cine || g.paused); i++) { key('Escape'); await nap(250); }
    return { under: g.under(), log: log.slice(0, 4), hat: (p.worn['帽'] || {}).n };
  });
  await pg.waitForTimeout(3500); if (out) await pg.screenshot({ path: path.join(out, 'gong-under.png') });
  const after = await pg.evaluate(() => { const g = XIEYI.game; const s = g.save(); return { saved: s !== false, talk: g.talking && g.talking.title, guide: (g.ch2.st().guide || {}).y || null, next: g.nextSteps()[0].t, near: g.ents.list.filter(e => Math.hypot(e.x - g.player.x, e.y - g.player.y) < 14).map(e => e.type) }; });
  console.log(JSON.stringify({ read, at, down, after, errs: errs.slice(0, 5) }, null, 1)); await b.close();
  process.exit(read && !at.test && at.mortal && down.under && after.saved && !errs.length ? 0 : 1);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });

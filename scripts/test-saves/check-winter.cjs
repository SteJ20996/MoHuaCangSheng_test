// 檢查立冬前的測試存檔：照使用者的路匯入（起始頁點第七格→匯入存檔→選檔→讀這格），讀進來對不對；撥到半夜，最後一戰自己開始；說、剪都做得到
// 用法：NODE_PATH=$(npm root -g) node check-winter.cjs 存檔.json [import]（PORT=8151 換埠；v0.10.138 加 import：只查匯入與讀進來，給 ne、tou、duan 那三份用）
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const file = path.resolve(process.argv[2] || 'slot7-winter.json');
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('xieyi.tut')) localStorage.setItem('xieyi.tut', 'test'); localStorage.setItem('xieyi.mute', '1'); } catch (e) { /* */ } });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://127.0.0.1:' + (process.env.PORT || 8131) + '/index.html'); await pg.waitForSelector('.save-card[data-slot="7"]', { state: 'attached', timeout: 30000 }); await pg.waitForTimeout(800);
  await pg.evaluate(() => { const e = document.getElementById('savepanel'); if (e && e.classList.contains('hidden')) document.getElementById('btn-saves').click(); });
  await pg.click('.save-card[data-slot="7"]', { position: { x: 20, y: 12 } }); await pg.waitForTimeout(300);
  await pg.evaluate(() => document.getElementById('btn-import').click()); await pg.waitForTimeout(400);
  await pg.setInputFiles('#xfer-file', file); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { const bt = [...document.querySelectorAll('#xfer button')].find(x => /讀進第七格/.test(x.textContent)); if (bt) bt.click(); }); await pg.waitForTimeout(1200);   // 選了檔還要按「讀進第七格」
  const imported = await pg.evaluate(() => { const s = localStorage.getItem('xieyi.save.v5.7'); let j = null; try { j = JSON.parse(s); } catch (e) { /* */ } return { has: !!s, test: j && j.test, ver: j && j.ver }; });
  await pg.evaluate(() => { const bt = [...document.querySelectorAll('#xfer button')].find(x => /關閉/.test(x.textContent)); if (bt) bt.click(); }); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const e = document.getElementById('savepanel'); if (e && e.classList.contains('hidden')) document.getElementById('btn-saves').click(); });
  await pg.click('.save-card[data-slot="7"] .save-go'); await pg.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.ch2 && !XIEYI.game.paused, null, { timeout: 30000 }); await pg.waitForTimeout(1500);
  const at = await pg.evaluate(() => {
    const g = XIEYI.game, C = g.ch2, st = C.st(), p = g.player, D = XIEYI.DAY, o = C.riftO();
    return { slot: g.slot, test: g.test, under: g.under(), day: g.day(), frac: +((g.world.time % D) / D).toFixed(3), left: C.winterLeft(), canJoin: C.canJoin(), trees: C.treeCount(), trust: C.trust(), named: st.named, xiong: st.xiong, flip: !!st.flip, fight: g.fightKind(), dist: Math.hypot(p.x - o.x, p.y - o.y), sword: p.tools.some(s => /劍|刀/.test(s.n)), pick: p.tools.some(s => /鎬/.test(s.n)), next: g.nextSteps().slice(0, 3).map(q => q.id + ':' + q.t) };
  });
  if (process.argv[3] === 'import') { const more = await pg.evaluate(() => { const g = XIEYI.game, st = g.ch2.st(); return { end: st.end && st.end.kind, next: g.nextSteps().slice(0, 2).map(o => o.t), pos: [g.player.x, g.player.y] }; }); console.log(JSON.stringify({ imported, day: at.day, under: at.under, slot: at.slot, more, errs: errs.slice(0, 5) })); await b.close(); return; }
  await pg.screenshot({ path: 'winter-load.png' });
  // 撥到半夜過一點：立冬到了，地維拉總繩
  const go = await pg.evaluate(async () => {
    const g = XIEYI.game, C = g.ch2, st = C.st(), D = XIEYI.DAY;
    const t = (Math.floor(g.world.time / D) + 1) * D + 0.02 * D; for (const w of [g.world, g.front, C.back]) if (w) w.time = t;
    for (let i = 0; i < 60 && !st.flip; i++) { g.update(0.05); await new Promise(r => setTimeout(r, 10)); }
    return { day: g.day(), cal: CAL.label(Math.floor(g.world.time / D)), left: C.winterLeft(), flip: !!st.flip, fight: g.fightKind(), talking: g.talking && g.talking.title };
  });
  for (let i = 0; i < 6; i++) await pg.evaluate(() => { const g = XIEYI.game; if (g.talking) g.talkPick(g.talking.choices.length - 1); });
  await pg.waitForTimeout(800); await pg.screenshot({ path: 'winter-flip.png' });
  // 「說」：等他鬆手（stag），透的那一句要出得來；「剪」：拿刀劍剪得動
  const say = await pg.evaluate(() => {
    const g = XIEYI.game, C = g.ch2, st = C.st(), f = st.flip; if (!f) return { err: 'no flip' };
    f.stag = 5; g.talking = null; C.flipTalkHoutu(); const opts = g.talking ? g.talking.choices.map(c => c.label) : []; g.talking = null;
    return { opts };
  });
  console.log(JSON.stringify({ imported, at, go, say, errs: errs.slice(0, 5) }, null, 1));
  await b.close();
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });

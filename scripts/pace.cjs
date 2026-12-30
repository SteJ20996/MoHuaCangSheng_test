// 開頭的節奏表（v0.9.223，docs/DAILY.md〈二百九十九〉）：機器人照「下一步」的順序真的走路、真的採、真的做（不擺材料），用遊戲自己的 update 快轉，印出第幾分鐘做完什麼、每五分鐘跳幾則提示。
// 用法：python3 -m http.server 8251 開著，H=2 NODE_PATH=$(npm root -g) node scripts/pace.cjs <島號> <難度> <分鐘> [demo]；H 是每個動作加幾秒當人的反應
// 看的時候記得：它知道東西在哪裡、不躲獸（命低就補滿，記在「險些死」）、不會逛，真人一定比它慢。只拿來比改版前後，不拿來當真人的時間
const { chromium } = require('playwright');
(async () => {
  const seed = +process.argv[2] || 7, diff = process.argv[3] || 'normal', MIN = +process.argv[4] || 30, demo = process.argv[5] === 'demo', HUMAN = +(process.env.H || 0);
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' })).newPage();
  await pg.addInitScript(() => { try { localStorage.setItem('xieyi.tut', 'test'); localStorage.setItem('xieyi.mute', '1'); } catch (e) {} });
  await pg.goto('http://127.0.0.1:8251/index.html?autostart=1&over=1&slot=2&diff=' + diff + '&seed=' + seed + (demo ? '&demo=1' : ''));
  await pg.waitForFunction(() => window.XIEYI && XIEYI.game && !XIEYI.game.paused, null, { timeout: 30000 });
  await pg.evaluate((H) => {
    const g = XIEYI.game; if (!g.clockNight) g.clockNight = g.isNight; const p = g.player, w = g.world, U = window.U, DB = G.DB, B = window.B = { T: 0, log: [], toasts: [], first: {}, walked: 0, dead: 0, plan: 0 };
    B.start = g.dayT(); g.frozenBot = true;
    const real = g.update.bind(g); g.warnEnabled = false; g.update = () => {};   // 主迴圈不動，只由機器人推
    const seen = (s) => { if (!B.first[s]) { B.first[s] = +(B.T / 60).toFixed(1); } };
    const T0 = g.toast.bind(g); g.toast = (a, b2, ms, o) => { B.toasts.push([+(B.T / 60).toFixed(1), String(a).slice(0, 20), o && o.k || '']); return T0(a, b2, ms, o); };
    const closeAll = () => { document.querySelectorAll('.panel,.overlay').forEach(() => 0); g.paused = false; for (const id of ['ask', 'talk', 'read', 'tag', 'warn', 'tip']) { const e = document.getElementById(id); if (e && !e.classList.contains('hidden')) e.classList.add('hidden'); } };
    const tick = B.tick = (s) => { for (let k = 0; k < s / 0.05; k++) { closeAll(); real(0.05); B.T += 0.05; if (g.isNight()) seen('天黑'); if (p.hp < 45) { B.near.push([+(B.T / 60).toFixed(1), [...new Set(g.ents.list.filter(e => Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) <= 2).map(e => e.type))].join('')]); p.hp = p.hpMax; g.ents.list = g.ents.list.filter(e => '虎豹狼蛇蛛豬牛蟾'.indexOf(e.type) < 0 || Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) > 8); } if (p.dead) { B.dead++; return false; } if (p.food < 50 && !B.eating) eat(); } return true; };
    const eat = () => { B.eating = 1; const i = p.bag.findIndex(s => s && ['烤肉', '果', '棗', '肉'].includes(s.n)); if (i >= 0) { p.sel = i; g.pressEat ? g.pressEat() : g.eat && g.eat(); } B.eating = 0; };
    const tools = () => p.tools.map(s => s && s.n);
    const find = (n) => { let best = null, bd = 1e9; for (let r = 1; r <= 40 && !best; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = p.x + dx, y = p.y + dy, ch = w.get(x, y), d = DB[ch]; if (!d || !d.yield || !d.yield[n] || d.crop || (d.kind === 'object')) continue; if (d.need && !tools().some(t => G.ITEMS[t] && G.ITEMS[t].tool === d.need)) continue; if (B.bad.has(x + ',' + y)) continue; const D = Math.hypot(dx, dy) * 1; if (D < bd) { bd = D; best = { x, y, ch, d }; } } return best; };
    B.bad = new Set(); B.near = []; B.H = H;
    B.get = (n, c) => { const t0 = B.T; let miss = 0; while (g.count(n) < c) { if (p.scout && p.scout.st === 'here' && !B.sc) return false; if (B.T - t0 > 240 || miss > 30) return false; if (p.sta < 8) { if (!tick(4)) return false; continue; }
      const t = find(n); if (!t) { miss += 6; const a = Math.random() * 6.28; g.walkTo(p.x + Math.round(Math.cos(a) * 14), p.y + Math.round(Math.sin(a) * 14)); if (!tick(3)) return false; continue; }
      if (Math.max(Math.abs(t.x - p.x), Math.abs(t.y - p.y)) > 1) { if (!g.walkTo(t.x, t.y)) { B.bad.add(t.x + ',' + t.y); miss++; continue; } let k = 0; while (g.path && k++ < 200) if (!tick(0.1)) return false; if (Math.max(Math.abs(t.x - p.x), Math.abs(t.y - p.y)) > 1) { B.bad.add(t.x + ',' + t.y); miss++; continue; } }
      p.fx = t.x - p.x; p.fy = t.y - p.y; const want = t.d.fast || t.d.need; const i = p.tools.findIndex(s => s && G.ITEMS[s.n] && G.ITEMS[s.n].tool === want); p.tool = i;
      if (B.H && !tick(B.H)) return false; const c0 = g.count(n); g.pressGather(true); let k = 0; while (g.action && k++ < 200) if (!tick(0.1)) return false; if (!tick(0.1)) return false; if (g.count(n) <= c0) { B.bad.add(t.x + ',' + t.y); miss++; } } return true; };
    B.mk = (id, ch, times) => { const r = G.RECIPES.find(x => x.id === id); if (!r) return 'no recipe ' + id; for (let i = 0; i < (times || 1); i++) { const need = Array.isArray(r.need) ? r.need : r.need; for (const n in need) { if (['火把', '木板', '麻布', '船槳', '船帆'].includes(n)) continue; if (!B.get(n, need[n])) return '缺' + n; } let k = 0; while (p.sta < r.sta && k++ < 100) if (!tick(1)) return 'dead'; const c0 = g.stats.crafted; if (B.H && i === 0 && !tick(B.H * 6)) return 'dead'; g.craft(id, ch); if (!tick(1)) return 'dead'; if (g.stats.crafted === c0) return '做不成'; } return 'ok'; };
    B.mark = (s, r) => { B.log.push([+(B.T / 60).toFixed(1), s, r || '', '膽' + g.level(), '第' + g.day() + '日' + (g.isNight() ? '夜' : ''), '飽' + Math.round(p.food), '溫' + Math.round(p.warm), '命' + Math.round(p.hp)]); };
    B.night = () => { if (g.clockNight() && p.housed) { const t0 = w.time; const s = g.dawnT(); let k = 0; tick(1); p.sta = p.staMax; w.time += Math.max(0, ((g.dayT() > g.duskT() ? 1 - g.dayT() : 0) + s - (g.dayT() > g.duskT() ? 0 : g.dayT()))) * XIEYI.DAY; B.mark('睡一覺（天亮）'); return true; } return false; };
  }, HUMAN);
  const run = (fn, a) => pg.evaluate(fn, a);
  const R = await run((MIN) => {
    const g = XIEYI.game, p = g.player, w = g.world; const over = () => B.T > MIN * 60 || B.dead;
    const G1 = [['石鎬', () => B.mk('grind', '石鎬')], ['石斧', () => B.mk('grind', '石斧')], ['石刀', () => B.mk('grind', '石刀')], ['摘果六顆', () => B.get('果', 6) ? 'ok' : '找不到'], ['灶', () => B.mk('stove')], ['火把', () => B.mk('torch')], ['燈', () => B.mk('lamp')],
      ['磚十六塊', () => B.mk('brick', null, 8)], ['門', () => B.mk('door')], ['床', () => B.mk('bed')], ['小屋蓋好（蓋房算四十息）', () => { B.tick(40); p.housed = true; return 'ok'; }],
      ['木板十', () => B.mk('plank', null, 5)], ['船槳', () => B.mk('oar')]];
    for (const [n, f] of G1) { if (over()) break; if (g.clockNight() && p.housed) B.night(); B.tick(B.H * 6); const r = f(); B.mark(n, r); }
    // 之後就採採做做，攢膽氣到八重
    // v0.9.223 照「下一步」去看地標（走過去、讀），第三夜的魄來了就拿火把走近
    const scout = () => { if (!p.scout || p.scout.st !== 'here') return; const t0 = B.T; B.sc = 1; B.mark('探路的魄來了'); if (!g.count('火把')) B.mk('torch'); const i = p.bag.findIndex(x => x && x.n === '火把'); if (i >= 0) p.sel = i; while (p.scout.st === 'here' && B.T - t0 < 70 && !B.dead) { const e = g.ents.list.find(o => o.scout); { const i2 = p.bag.findIndex(x => x && x.n === '火把'); if (i2 >= 0) p.sel = i2; } if (e) g.walkTo(e.x, e.y); B.tick(0.5); } B.sc = 0; B.mark('探路的魄：' + p.scout.st); };
    const goPlace = () => { const q = g.placeNear(); if (!q || q.pl.effect === 'end') return false; const pl = q.pl, t0 = B.T; if (g.count('果') < 4 && p.food < 60) B.get('果', 4); while (B.T - t0 < 200 && !over()) { if (g.clockNight() && p.housed && !(g.scoutDue && g.scoutDue()) ) { B.night(); } scout(); const d = Math.hypot(pl.x - p.x, pl.y - p.y); if (d < 3) break; const k0 = [p.x, p.y]; const st = Math.min(1, 12 / d); if (!g.walkTo(Math.round(p.x + (pl.x - p.x) * st), Math.round(p.y + (pl.y - p.y) * st))) g.walkTo(p.x + Math.round(Math.random() * 16 - 8), p.y + Math.round(Math.random() * 16 - 8)); let k = 0; while (g.path && k++ < 60) if (!B.tick(0.1)) return false; if (p.x === k0[0] && p.y === k0[1]) B.tick(0.5); } const d = Math.hypot(pl.x - p.x, pl.y - p.y); if (d < 5) { g.readPlace(pl); B.tick(B.H * 3 + 1); B.mark('讀了「' + pl.name + '」（' + q.n + ' 格外）'); return true; } p.places[pl.id] = p.places[pl.id] || 1; B.skip = (B.skip || 0) + 1; B.mark('走不到「' + pl.name + '」'); return false; };
    if (window.PLACES_ON !== false && g.placeNear) for (let k = 0; k < 7 && !over(); k++) { if (!goPlace()) break; }
    let last = g.level(); while (!over() && (g.level() < 8 || (window.PLACES_ON !== false && !(p.scout && p.scout.st !== 'here')))) { scout(); if (g.clockNight() && p.housed) B.night(); const n = ['木', '石', '草', '棉', '麻', '果', '土'][Math.floor(Math.random() * 7)]; B.get(n, g.count(n) + 3); if (g.count(n) > 40) { const i = p.bag.findIndex(s => s && s.n === n); if (i >= 0) p.bag.splice(i, 1); } if (g.level() !== last) { last = g.level(); B.mark('膽氣到 ' + last + ' 重'); } }
    B.mark('停'); return { start: +B.start.toFixed(3), dusk: +g.duskT().toFixed(3), dawn: +g.dawnT().toFixed(3), DAY: XIEYI.DAY, firstNight: B.first['天黑'], near: B.near, ghostNight: g.diff.ghost, log: B.log, toasts: B.toasts.filter(t => t[2] !== 'sys'), kills: g.stats.kills, gathered: g.stats.gathered, crafted: g.stats.crafted };
  }, MIN);
  console.log('種子', seed, diff, JSON.stringify({ start: R.start, dawn: R.dawn, dusk: R.dusk, DAY: R.DAY, 天黑: R.firstNight, 魄夜: R.ghostNight, 採: R.gathered, 做: R.crafted, 斃: R.kills, 險些死: R.near.map(a => a.join('')) }));
  for (const l of R.log) console.log('  ', l.join(' '));
  { const h = {}; for (const t of R.toasts) { const k = Math.floor(t[0] / 5) * 5; (h[k] = h[k] || []).push(t[1].replace(/ ×\d+/, '')); } for (const k in h) console.log('  提示', k + '–' + (+k + 5) + ' 分', h[k].length + ' 則：', [...new Set(h[k])].join('、').slice(0, 420)); }
  await b.close();
})().catch(e => { console.error('ERR', e.message.slice(0, 600)); process.exit(1); });

// 試玩冒煙測試（v0.9.135，docs/DAILY.md〈一百六十九〉）：對著打出來的 dist/xieyi-demo.html，從開局玩到試玩結束。
//   python3 -m http.server 8123 後：NODE_PATH=$(npm root -g) node scripts/smoke-demo.mjs [網址根] [--raw]
//   網址根預設 http://127.0.0.1:8123/（專案根目錄）；--raw 改測原始碼加 ?demo=1（看執行時畫面上會不會露出後面的字——打包時那些字會變成空白）。
// 查：檔案裡掃不到後面的名字；畫面上（起始頁、各面板、提示、說話、讀碑、地點、結尾，中英日）掃不到後面的名字、試玩沒有的東西、看不懂的記號、空白的提示；
//     地點、碑、採集、製作、灶、獵、釣、渡海到近島、上岸、玩到試玩結束、存檔帶到完整版；從頭到尾零報錯，試玩拿不到的東西一樣也沒拿到（game.demoMiss）。
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..');
const { chromium } = createRequire(import.meta.url)('playwright');   // 照 smoke.mjs：NODE_PATH=$(npm root -g)
const { scan, STRICT_RE } = await import('./demo/build.mjs');
const args = process.argv.slice(2), RAW = args.includes('--raw'), base = (args.find(a => !a.startsWith('--')) || 'http://127.0.0.1:8123/').replace(/\/?$/, '/');
let pass = 0, fail = 0; const ok = (name, cond, info) => { if (cond) pass++; else fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond || info === undefined ? '' : ' ' + JSON.stringify(info).slice(0, 900))); };

// ---------- 檔案 ----------
const DEMO = path.join(root, 'dist', 'xieyi-demo.html');
let pageUrl;
if (RAW) pageUrl = base + 'index.html?demo=1&';
else {
  ok('dist/xieyi-demo.html exists (python3 scripts/build-single.py --demo)', fs.existsSync(DEMO)); if (!fs.existsSync(DEMO)) process.exit(1);
  const html = fs.readFileSync(DEMO, 'utf8'), hits = scan(html);
  ok('the demo file has nothing from later content (names of demons, guardian beasts, divine weapons, outer lands, chapter two; zh/en/ja)', !hits.length, hits.slice(0, 8));
  ok('the demo file is the demo server, with no test slots and no comments left', /XIEYI_SERVER = \{ name: '試玩', test: \[\], demo: \{\} \}/.test(html) && !/\/\/ v0\.\d/.test(html) && !/\/\* v0\.\d/.test(html));
  { const page = html.replace(/<script[^>]*>[\s\S]*?<\/script>|<style[^>]*>[\s\S]*?<\/style>/g, '').replace(/"[^"]*"/g, '""'), bad = ['div', 'span', 'p', 'button', 'h2', 'h3', 'ul', 'li', 'b', 'kbd', 'label', 'select', 'section'].filter(t => (page.match(new RegExp('<' + t + '[\\s>]', 'g')) || []).length !== (page.match(new RegExp('</' + t + '>', 'g')) || []).length);
    ok('v0.10.15: cutting text left every tag whole (each opening tag still has its closing tag; attribute values with <kbd> inside are not split)', !bad.length, bad); }
  const dir = path.join(root, 'dist', 'demo-check'); fs.mkdirSync(dir, { recursive: true });   // 單檔沒有 <meta charset>（Artifact 發佈時才包），測試時照桌面版那樣包一層
  fs.writeFileSync(path.join(dir, 'index.html'), '<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n</head>\n<body>\n' + html + '</body>\n</html>\n');
  pageUrl = base + 'dist/demo-check/index.html?';
}

// 畫面上不該有的字：後面的名字（同打包的名單）＋試玩沒有的東西＋記號（私用區的字）
const { SOFT } = await import('./demo/cut.mjs');
const STRICT_SRC = [STRICT_RE.ZH_RE.source, STRICT_RE.EN_RE.source, STRICT_RE.JA_RE.source], SOFT_SRC = [SOFT.zh.source, SOFT.en.source, SOFT.ja.source];

const browser = await chromium.launch();
const errs = []; const watch = (page) => { page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); }); };

// ---------- 起始頁（中英日） ----------
{
  for (const [lang, loc] of [['', 'zh-TW'], ['en', 'en-US'], ['ja', 'ja-JP']]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: loc }); watch(page);
    await page.addInitScript((lang) => { try { localStorage.clear(); localStorage.setItem('xieyi.tut', 'test'); localStorage.setItem('xieyi.lang', lang === 'en' ? 'en' : lang === 'ja' ? 'ja' : 'hant'); } catch (e) { } }, lang);
    await page.goto(pageUrl.replace(/[?&]$/, ''), { waitUntil: 'load' }); await page.waitForTimeout(600);
    const r = await page.evaluate(([S, F]) => {
      const R = S.map(s => new RegExp(s, 'g')), Fr = F.map(s => new RegExp(s)), out = [];
      const look = (where) => { const t = document.body.innerText; for (const re of R) { re.lastIndex = 0; let m; while ((m = re.exec(t))) out.push(where + ':' + m[0]); } for (const re of Fr) { const m = re.exec(t); if (m) out.push(where + ':soft:' + m[0]); } if (/[-]/.test(t)) out.push(where + ':token'); };
      look('start');
      const ach = document.getElementById('btn-ach'); if (ach) { ach.click(); look('achievements'); }
      const n = document.querySelectorAll('#achpanel li.ach').length;
      const note = document.getElementById('demo-note'), descs = {}; for (const b of document.querySelectorAll('.diffrow button')) { b.click(); const d = document.getElementById('diff-desc'), nm = d.querySelector('.dname'); descs[b.dataset.diff] = d.textContent.length - (nm ? nm.textContent.length : 0); }   // v0.9.136 每個難度都有說明（逍遙原本只剩名字）
      return { out, n, note: note && !note.classList.contains('hidden') ? note.textContent : '', descs };
    }, [STRICT_SRC, SOFT_SRC]);
    ok('start page (' + (lang || 'zh') + '): nothing from later content or outside the demo shows; the achievements list only the demo’s 12; the note says the home island and one nearby isle', !r.out.length && r.n === 12 && /近島|nearby isle|近くの島/.test(r.note), r);
    ok('v0.9.136: start page (' + (lang || 'zh') + '): every difficulty, 逍遙 included, has a description sentence, not just its name', Object.keys(r.descs).length === 4 && Object.values(r.descs).every(n => n > 12), r.descs);
    await page.close();
  }
}

// ---------- 開局玩到結尾 ----------
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' }); watch(page);
await page.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('xieyi.tut', 'test'); localStorage.setItem('xieyi.lang', 'hant'); } catch (e) { } });
await page.goto(pageUrl + 'autostart=1&over=1&seed=7', { waitUntil: 'load' });
await page.waitForFunction(() => window.XIEYI && XIEYI.game && !XIEYI.game.paused, null, { timeout: 30000 });
const res = await page.evaluate(async ([S, F, RAW]) => {
  const g = XIEYI.game, p = g.player, w = g.world, G = window.G, DB = G.DB, U = window.U, DAY = XIEYI.DAY, checks = [];
  const ok = (name, cond, info) => checks.push([name, !!cond, info]);
  const R = S.map(s => new RegExp(s, 'g')), Fr = F.map(s => new RegExp(s));
  const seen = [], log = (kind, ...a) => seen.push(kind + '|' + a.filter(x => typeof x === 'string').join(' '));
  for (const fn of ['toast', 'message', 'hintOnce']) { const o = g[fn].bind(g); g[fn] = (...a) => { log(fn, ...a); return o(...a); }; }
  { const o = g.talk.bind(g); g.talk = (title, paras, opts, ...r) => { log('talk', title, ...(paras || []), ...((opts || []).map(x => x.label || ''))); return o(title, paras, opts, ...r); }; }
  const bad = (t) => { const out = []; for (const re of R) { re.lastIndex = 0; let m; while ((m = re.exec(t))) out.push(m[0]); } for (const re of Fr) { const m = re.exec(t); if (m) out.push('soft:' + m[0]); } if (/[-]/.test(t)) out.push('token'); return out; };
  const found = []; const look = (where) => { const t = document.body.innerText; const b = bad(t); if (b.length) found.push(where + ': ' + b.join(',') + ' …' + t.slice(Math.max(0, t.search(b[0].replace(/^soft:/, '')) - 30), t.search(b[0].replace(/^soft:/, '')) + 30)); };
  const blanks = [];
  // v0.10.15 自查：整局玩下來，每一次 tr() 的中英日都要齊——一邊有字、一邊被剪成空的（或剩記號），就是剪過頭或漏剪（不靠名單）
  const trOdd = []; { const o = EN.tr.bind(EN), blank = (x) => typeof x === 'string' && x.trim() === '', full = (x) => typeof x === 'string' && x.trim() !== '';   // 記號由「看得到的字不能有記號」那幾條管（中間的字串可以有，例如農書五穀表顯示前另外剪掉）
    const TR_OK = ['耐 '];   // 原始碼刻意的：英文版耐久只寫數字
    EN.tr = (a, b, c) => { const v = [a, b, c]; if (v.some(blank) && v.some(full) && TR_OK.indexOf(a) < 0) { const k = v.map(x => (blank(x) ? '✗' : '') + String(x).replace(/[\ue000-\uf8ff]/g, '⟨記號⟩').slice(0, 400)).join(' ‖ '); if (!trOdd.includes(k)) trOdd.push(k); } return o(a, b, c); }; }
  g.ents.snuffP = 0; w.fogP = 0; g.warnEnabled = false; g.ambOn = false; w.fogStep = 1e9; g.ents.dashT = 1e9; g.scoutOn = false; g.guOn = false; g.swellP = 0;
  const tick = (n, dt) => { for (let i = 0; i < n; i++) g.update(dt || 0.05); };
  const nb = (x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].find(([a, b]) => { const d = DB[w.get(a, b)]; return d && d.walk > 0 && d.kind !== 'water' && !w.placeAt(a, b) && !g.ents.at(a, b); });
  const stand = (x, y) => { const s = nb(x, y); if (!s) return false; p.x = p.rx = s[0]; p.y = p.ry = s[1]; p.fx = Math.sign(x - s[0]); p.fy = Math.sign(y - s[1]); return true; };
  const langs = [['hant', ''], ['en', 'en'], ['ja', 'ja']];
  const setLang = (k) => { if (k === 'hant') { EN.set(''); I18N.set('hant'); } else EN.set(k); };

  ok('the demo runs on the demo paper (600×600, sixth generation) with one nearby isle', G.GEN === G.GEN_DEMO && G.WORLD_R === 300 && !!g.demo() && !!G.demoIsle(g.seed), { gen: G.GEN, R: G.WORLD_R });
  ok('v0.9.204: the demo keeps only the home village (no villages over the sea, so no Xin, rumours or journeys)', !(w.cuns || []).length && !w.cunSites && g.cunVils().length === 1 && !(G.cunPair && G.cunPair(g.seed).length), { cuns: (w.cuns || []).length, sites: w.cunSites });
  { const mm = document.getElementById('minimap'), ring = document.getElementById('soulring'), r = mm && mm.getBoundingClientRect();   // v0.9.136 使用者回報右上角的地圖不見了
    ok('v0.9.136: the minimap shows in the top right; only the soul ring around it is put away', !!r && r.width > 40 && r.height > 40 && getComputedStyle(ring, '::before').display === 'none' && getComputedStyle(ring, '::after').display === 'none', r && { w: r.width, h: r.height }); }
  look('first frame');

  // 各面板，中英日
  for (const [k] of langs) {
    setLang(k); g.updateHUD && g.updateHUD();
    look('hud ' + k);
    g.toggleCraft(); for (const c of ['全部'].concat(G.CRAFT_CATS)) { g.craftCat = c; g.buildCraft(); look('craft ' + c + ' ' + k); } g.toggleCraft();
    const cats = [...document.querySelectorAll('#craft-cats button')].length;
    g.toggleJournal(); for (const t of ['see', 'ach']) { g.journalTab = t; g.renderJournal(); look('journal ' + t + ' ' + k); } g.toggleJournal();
    for (const t of ['season', 'grain', 'cook', 'wuhou']) { g.nongTab = t; if (document.getElementById('nong').classList.contains('hidden')) g.toggleNong(t); else g.renderNong(); look('nong ' + t + ' ' + k); } g.toggleNong();
    g.toggleMap(); look('map ' + k); g.toggleMap();
    if (!RAW) { const Help = XIEYI.Help; document.getElementById('help').classList.remove('hidden'); Help.init && Help.init(); for (const m of ['search', 'topic']) { Help.setMode && Help.setMode(m); look('help ' + m + ' ' + k); } document.getElementById('help').classList.add('hidden'); }   // 生存之道只在打包時剪（--raw 不查）
    g.togglePause(); look('pause ' + k); g.togglePause();
  }
  setLang('hant');
  ok('every panel (craft, journal, almanac, map, help, pause) in zh/en/ja shows nothing from later content or outside the demo', !found.length, found.slice(0, 12));
  { // v0.10.15 自查：試玩裡按得到的動作鍵都按一遍（L 神兵、P、O、Y、V、R、Q、F、Z、T、X），中英日；說的話不能是空的、不能帶後面的內容
    const n0 = seen.length, acts = [['L', () => g.drawGod()], ['P', () => g.cycleGroup('weapon')], ['O', () => g.cycleGroup('farm')], ['Y', () => g.toggleSling()], ['V', () => g.useItem()], ['R', () => g.sleep()], ['Q', () => g.pressFeed()], ['F', () => g.pressPlace()], ['Z', () => g.cycle(1)], ['T', () => { g.toggleGaze(); if (g.gaze) g.toggleGaze(); }], ['X', () => { g.openXie && g.openXie(); const x = document.getElementById('xie'); if (x && !x.classList.contains('hidden')) (g.closeXie ? g.closeXie() : x.classList.add('hidden')); g.xie = null; }]];
    const keyLog = [];
    for (const [k] of langs) { setLang(k); for (const [key, fn] of acts) { const m0 = seen.length; try { fn(); } catch (e) { keyLog.push(key + ' threw ' + e.message); } for (const t of seen.slice(m0)) keyLog.push(k + ' ' + key + ' → ' + t); g.paused = false; } }
    setLang('hant');
    const keyBad = keyLog.filter(t => / threw |→ (toast|message|hintOnce|talk)\|\s*$/.test(t) || bad(t.replace(/^.*?→ /, '')).length);
    ok('v0.10.15: every action key the demo can press (L, P, O, Y, V, R, Q, F, Z, T, X) in zh/en/ja says something readable, never blank, never later content', !keyBad.length, { bad: keyBad.slice(0, 8), said: keyLog.slice(0, 6) });
  }
  const craftCats = (() => { g.toggleCraft(); g.craftCat = '全部'; g.buildCraft(); const c = [...document.querySelectorAll('#craft-cats button')].map(b => b.textContent.replace(/\d+$/, '')); const n = document.querySelectorAll('#craft-list .recipe').length; g.toggleCraft(); return { c, n }; })();
  ok('the craft panel lists only the demo’s recipes and no empty category', craftCats.n === G.DEMO_RECIPES.length && craftCats.c.indexOf('神兵') < 0, craftCats);
  // 生存之道的專題：每一個細類都點得到東西
  { const Help = XIEYI.Help, T = Help.topics(), bl = []; for (const gr of T) { for (const k of ['zh', 'en', 'ja']) if (!String(gr[k] || '').trim() || bad(gr[k]).length) bl.push(gr.g + ':' + k); for (const sub of gr.subs) for (const k of ['zh', 'en', 'ja']) if (!String(sub[k] || '').trim() || bad(sub[k]).length) bl.push(gr.g + '/' + (sub.zh || '?') + ':' + k); }
    ok('help topics: every listed topic and subtopic has entries and a clean name in zh/en/ja', !RAW ? !bl.length && T.every(t => t.subs.every(x => Help.topicIdx(x.k).length)) : true, { bl: bl.slice(0, 12), n: T.length }); }
  { // v0.9.188：生存之道檢索的相近詞，試玩不用後面那張（game.js 的 HELP_LATE；打包時整張剪成空字串，?demo=1 也不用）
    const Help = XIEYI.Help, words = Help.rings ? Help.rings().flat() : [], late = ['快速移動', '傳送點', '最終魔王', '首領', '排行榜', '人魚'].map(w => Help.norm(w)).filter(w => words.includes(w));
    document.getElementById('help').classList.remove('hidden'); Help.setMode('search'); const hits = ['快速移動', '首領', '排行榜'].map(q => Help.find(q)), home = Help.find('房子'); Help.find(''); document.getElementById('help').classList.add('hidden');
    ok('v0.9.188: the manual\'s nearby words in the demo leave out the later table (快速移動、首領、排行榜 find nothing) and still work for what the demo has (房子 → 小屋)', !late.length && hits.every(n => n === 0) && words.length > 100 && home > 0, { late, hits, home, n: words.length }); }
  { // v0.9.189：本作沒有的東西那張小籤——試玩只說試玩有的（後面的內容才說得出的半句在 HELP_LATE.none，打包剪掉）；找到的照貼切排
    const Help = XIEYI.Help, hp = document.getElementById('help'), nb = document.getElementById('help-none'); hp.classList.remove('hidden'); Help.setMode('topics');
    const notes = {}; for (const q of ['錢', '多人', '法術', '槍', '跳']) { Help.find(q); notes[q] = nb.classList.contains('on') ? nb.textContent : ''; }
    const leak = Object.values(notes).filter(t => bad(t).length || /龍虎榜|神兵|丹/.test(t)), first = (Help.find('房子'), Help.ranked && Help.ranked[0] && Help.ranked[0].title);
    Help.find(''); hp.classList.add('hidden');
    ok('v0.9.189: in the demo the "not in this game" notes still show (money, multiplayer, magic, guns, jumping) but say nothing about later content, and results come best match first (房子 → 小屋)', Object.values(notes).every(Boolean) && !leak.length && first === '小屋', { notes, leak, first }); }

  // 地點與碑
  found.length = 0; const places = (w.places || []).slice(), readOut = [];
  for (const pl of places) { g.readPlace(pl); const t = document.getElementById('read-text').textContent; readOut.push(pl.id + ':' + t.length); if (!t.trim()) blanks.push('place ' + pl.id); look('place ' + pl.id); document.getElementById('read').classList.add('hidden'); g.paused = false; }
  for (const [k, s] of w.steles) { const [x, y] = U.unkey(k); g.readStele({ x, y }); const t = document.getElementById('read-text').textContent; if (!t.trim()) blanks.push('stele ' + k); look('stele ' + k); document.getElementById('read').classList.add('hidden'); g.paused = false; }
  ok('every landmark and stele reads in the demo, with nothing from later content (the cave keeps no scale)', !found.length && !blanks.length && places.length >= 7 && !(p.bag || []).some(s => s && s.n === '青鱗'), { found: found.slice(0, 6), blanks, readOut });

  // 採：本島與近島每一種地上的字都採一次
  found.length = 0; g.demoMiss = [];
  const kinds = new Map(), isl = G.demoIsle(g.seed);
  for (let y = -150; y < 150; y += 1) for (let x = -150; x < 150; x += 1) { const t = w.get(x, y); if (!kinds.has(t)) kinds.set(t, [x, y]); }
  for (let y = isl.cy - 55; y < isl.cy + 55; y++) for (let x = isl.cx - 55; x < isl.cx + 55; x++) { const t = w.get(x, y); if (!kinds.has(t)) kinds.set(t, [x, y]); }
  const kindList = [...kinds.keys()];
  const later = kindList.filter(t => '鐵柘茶燧棗曜熔岩建桑若亭鼎窯甕缸珠甓漠丘湯窟'.indexOf(t) >= 0);
  ok('the demo world has no tiles of things outside the demo (iron, silkthorn, tea, flint, obsidian, teleport trees…)', !later.length, { later, kinds: kindList.join('') });
  p.tools = [{ n: '石鎬', c: 1, dur: 40 }, { n: '石斧', c: 1, dur: 40 }, { n: '石鋤', c: 1, dur: 40 }, { n: '石刀', c: 1, dur: 40 }]; p.sta = 100; p.food = 100;
  const gathered = [];
  for (const [t, [x, y]] of kinds) {
    const d = DB[t]; if (!d || d.kind === 'water' || d.kind === 'beast' || !stand(x, y)) continue;
    for (const ti of [0, 1, 2, 3]) { p.tool = ti; p.sta = 100; g.action = null; g.pressGather(true); for (let i = 0; i < 80 && g.action; i++) g.update(0.1); }
    document.querySelectorAll('#read,#talk,#chest,#stove').forEach(el => el.classList.add('hidden')); g.talking = null; g.paused = false; g.chestAt = null; g.stoveAt = null;
    gathered.push(t);
  }
  ok('gathering every kind of tile on the home island and the nearby isle gives only demo things', !(g.demoMiss || []).length && !found.length, { miss: g.demoMiss, gathered: gathered.join('') });

  // 製作：每一條試玩的配方都做得出來
  found.length = 0; const made = [], failed = [];
  for (const r of g.recipes()) {
    p.bag = []; p.tools = []; p.tool = -1; p.hold = []; for (const k in p.worn) p.worn[k] = null; g.buildBag && g.buildBag();
    const need = g.needOf ? g.needOf(r) : r.need || {}; if (need['油脂']) g.addItem('麻布包', 1); for (const n in need) g.addItem(n, need[n] * 2);
    p.sta = 100; p.food = 100; p.cour = Math.max(p.cour || 0, 400);
    const before = JSON.stringify([p.bag, p.tools, p.hold, p.worn]);
    try { if (r.choose) g.craft(r.id, r.choose[0]); else g.craft(r.id); } catch (e) { failed.push(r.id + ':' + e.message); }
    if (JSON.stringify([p.bag, p.tools, p.hold, p.worn]) === before && r.id !== 'regrind' && r.id !== 'crush' && r.id !== 'mendnet') failed.push(r.id + ':' + (g.msgText || ''));
    else made.push(r.id);
  }
  ok('every demo recipe can be made', !failed.length, { failed, made: made.length });

  // 灶：試玩沒有的東西不燒
  { const cooks = Object.keys(G.COOK).filter(k => !g.demoNot(G.COOK[k].out)); ok('the stove only roasts what the demo has (no bottles, no iron)', cooks.indexOf('沙') < 0 && cooks.indexOf('鐵礦') < 0 && cooks.indexOf('海水瓶') < 0, cooks); }

  // 獵：本島的生靈各斃一隻
  const beasts = ['鹿', '狸', '虎', '豹', '狼', '蛇', '蟾', '豬', '牛', '鷹', '雀', '龜', '蛛'], killed = [];
  for (const b of beasts) { const s = nb(p.x, p.y) || [p.x + 1, p.y]; const e = g.ents.add(b, s[0], s[1], {}); if (!e) continue; try { g.kill(e); killed.push(b); } catch (err) { killed.push(b + '!' + err.message); } }
  ok('killing each home-island creature drops only demo things (no skulls)', !(g.demoMiss || []).length && !(p.bag || []).some(s => s && /首骨/.test(s.n)), { killed, miss: g.demoMiss });

  // 釣
  { const got = new Set(); for (let i = 0; i < 400; i++) for (const L of ['shallow', 'mid', 'deep']) { const f = g.rollFish(p.x, p.y + 60, L); if (f) got.add(f.n || f); } ok('fishing in the demo’s waters only gives demo fish', [...got].every(n => !g.demoNot(n) && !/鯤/.test(n)), [...got]); }

  // 渡海：造孤帆、放船、開到近島、上岸
  found.length = 0;
  { p.cour = Math.max(p.cour, 400); p.hold = []; g.addItem('孤帆', 1);
    const a = Math.atan2(isl.cy, isl.cx); let land = null; for (let r = 0; r < 140; r++) { const x = Math.round(Math.cos(a) * r), y = Math.round(Math.sin(a) * r); if (DB[w.get(x, y)].kind !== 'water') land = [x, y]; }
    const fx = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? Math.sign(Math.cos(a)) : 0, fy = fx ? 0 : Math.sign(Math.sin(a));
    let sx = land[0], sy = land[1]; for (let k = 0; k < 40; k++) { const ok3 = [-1, 0, 1].every(i => [1, 2, 3].every(j => g.launchWater(sx + fx * j + (fy ? i : 0), sy + fy * j + (fx ? i : 0)))); if (ok3) break; sx -= fx; sy -= fy; }
    w.set(sx, sy, '草'); g.ents.list = g.ents.list.filter(e => U.cheb(e.x, e.y, sx, sy) > 3); p.x = p.rx = sx; p.y = p.ry = sy; p.fx = fx; p.fy = fy;
    g.launchShip(p.hold.find(s => s.n === '孤帆')); g.board({ x: sx + fx, y: sy + fy });
    const aboard = p.sailing && !g.seaAsk;
    let steps = 0; for (; steps < 700 && p.sailing; steps++) { const dx = Math.sign(isl.cx - p.x), dy = Math.sign(isl.cy - p.y), tries = Math.abs(isl.cx - p.x) > Math.abs(isl.cy - p.y) ? [[dx, 0], [0, dy || 1], [0, -(dy || 1)]] : [[0, dy], [dx || 1, 0], [-(dx || 1), 0]]; let moved = false; for (const [ddx, ddy] of tries) { if (!ddx && !ddy) continue; p.moveT = 0; if (g.shipStep(ddx, ddy)) { moved = true; break; } } if (!moved || G.contLand(p.x + Math.sign(isl.cx - p.x) * 2, p.y + Math.sign(isl.cy - p.y) * 2, g.seed)) break; }
    const near = Math.hypot(p.x - isl.cx, p.y - isl.cy);
    let L = null; for (let r = 0; r < 40 && !L; r++) for (let i = -r; i <= r && !L; i++) for (const [x, y] of [[p.x + i, p.y - r], [p.x + i, p.y + r], [p.x - r, p.y + i], [p.x + r, p.y + i]]) { const d = DB[w.get(x, y)]; if (d.kind !== 'water' && d.walk > 0 && G.contLand(x, y, g.seed)) { L = [x, y]; break; } }
    if (p.sailing) { g.leaveShip ? g.leaveShip(L) : (p.sailing = false, p.ship = null); } p.x = p.rx = L[0]; p.y = p.ry = L[1]; tick(6);
    g.talking = null; document.getElementById('namebox') && document.getElementById('namebox').classList.add('hidden'); g.paused = false;
    ok('a skiff (courage tier 8) sails from the home island to the nearby isle; boarding asks nothing; landing names the land', aboard && near < isl.R * 1.4 && !!G.isleOf(p.x, p.y, g.seed) && Object.keys(p.masses || {}).length >= 1, { aboard, steps, near: Math.round(near), masses: p.masses });
    // 紙邊：開不出紙
    p.x = p.rx = 0; p.y = p.ry = 0;
  }
  ok('sailing, landing and the nearby isle show nothing from later content', !found.length && !bad(seen.join('\n')).length, { found: found.slice(0, 6), seen: bad(seen.join('\n')) });

  // 玩到試玩結束：最後一夜、天亮就到結尾
  found.length = 0;
  { const n = g.demoNights(); g.save(); const dl = DAY; w.time = Math.floor(w.time / dl) * dl + (n - 1) * dl + dl * 0.95; for (let i = 0; i < 40 && !g.demoDone; i++) g.update(0.5); w.time = Math.floor(w.time / dl) * dl + dl + dl * 0.30; for (let i = 0; i < 40 && !g.demoDone; i++) g.update(0.5);
    const end = document.getElementById('demoend'), txt = document.getElementById('demoend-text').textContent;
    look('demo end');
    ok('the demo ends after the wraiths’ first night, and its last words name nothing from later on', !!g.demoDone && !end.classList.contains('hidden') && txt.length > 40 && !bad(txt).length && /近島|nearby isle|近くの島/.test(txt), { done: g.demoDone, txt: txt.slice(0, 200), bad: bad(txt) });
  }
  // 一路上的提示、說話、橫幅
  const allSeen = seen.join('\n'), sb = bad(allSeen);
  ok('every toast, message, hint and conversation seen along the way is free of later content, unknown marks and things outside the demo', !sb.length, { bad: sb, sample: [...new Set(seen.filter(s => bad(s).length))].slice(0, 30) });
  const empties = seen.filter(s => /^(toast|talk|message|hintOnce)\|\s*$/.test(s));
  ok('no toast, message, hint or conversation came up blank (text cut from the demo file)', !empties.length, empties.slice(0, 5));
  ok('nothing the demo can’t have was ever handed out (game.demoMiss)', !(g.demoMiss || []).length, g.demoMiss);
  ok('v0.10.15: every tr() call along the way had all of zh/en/ja or none of them (nothing cut on one side only)', !trOdd.length, trOdd.slice(0, 12));
  const demoKeys = { items: Object.keys(G.ITEMS).filter(k => G.DEMO_NOT.indexOf(k) < 0), tiles: [...new Set(kindList)], recipes: G.DEMO_RECIPES.slice() };
  const save = localStorage.getItem('xieyi.save.v5'); let s = null; try { s = JSON.parse(save); } catch (e) { }
  return { checks, save: !!s, gen: s && s.world && s.world.gen, demo: s && s.demo, demoKeys };
}, [STRICT_SRC, SOFT_SRC, RAW]);
for (const [name, cond, info] of res.checks) ok(name, cond, info);
ok('the demo save is written on the demo paper (gen 6) and marked as a demo save', res.save && res.gen === 6, { save: res.save, gen: res.gen, demo: res.demo });

// ---------- v0.10.15 自查：試玩看得到的說明，沒有被剪過頭 ----------
{ const dump = () => { const G = window.G, o = {}, F = (x, fs) => fs.map(f => typeof x[f] === 'string' ? x[f] : '');
    for (const k in G.ITEMS) o['I:' + k] = F(G.ITEMS[k], ['flavor', 'enFlavor', 'jaFlavor']);
    for (const k in G.DB) o['D:' + k] = F(G.DB[k], ['flavor', 'enFlavor', 'jaFlavor']);
    for (const r of G.RECIPES) o['R:' + r.id] = F(r, ['note', 'enNote', 'jaNote', 'demoNote', 'enDemoNote', 'jaDemoNote']);
    for (const k in G.MEALS) o['M:' + k] = [...F(G.MEALS[k], ['text', 'enText', 'jaText']), G.DEMO_NOT.indexOf(G.MEALS[k].dish) >= 0 ? 'demo-not' : ''];   // v0.9.201：第四欄記菜本身試玩拿不到
    return o; };
  const grab = async (url) => { const pg = await browser.newPage(); watch(pg); await pg.goto(url, { waitUntil: 'load' }); await pg.waitForFunction(() => window.G && window.G.ITEMS); const d = await pg.evaluate(dump); await pg.close(); return d; };
  const full = await grab(base + 'index.html'), raw = await grab(base + 'index.html?demo=1'), built = RAW ? null : await grab(pageUrl.replace(/[?&]$/, ''));
  const K = res.demoKeys, keys = [...K.items.map(k => 'I:' + k), ...K.tiles.map(k => 'D:' + k), ...K.recipes.map(k => 'R:' + k)];
  const gone = []; for (const k of keys) { const f = full[k], r = raw[k]; if (!f || !r) continue; for (let i = 0; i < 3; i++) if (f[i].trim() && !r[i].trim()) gone.push(k + '#' + ['zh', 'en', 'ja'][i] + ': ' + f[i].slice(0, 60)); }
  ok('v0.10.15: no demo item, tile or recipe has its description trimmed away in zh, en or ja (the demo trim keeps the clauses that are about the demo)', !gone.length, gone.slice(0, 10));
  if (built) {
    const diff = []; for (const k of [...keys, ...Object.keys(raw).filter(k => k.startsWith('M:'))]) { const r = raw[k], b = built[k]; if (!r) continue; if (!b) { if (r[3] !== 'demo-not') diff.push(k + ': missing in the demo file'); continue; }   /* v0.9.201：菜試玩拿不到（沙棠）的那一頓整條剪掉不算；留著的照舊逐欄比 */ for (let i = 0; i < r.length; i++) if (r[i] !== b[i]) diff.push(k + '#' + i + ': ' + JSON.stringify(r[i].slice(0, 50)) + ' → ' + JSON.stringify(b[i].slice(0, 50))); }
    ok('v0.10.15: every description the demo can show (items, tiles, recipes, meals; zh/en/ja) reads the same in the demo file as in the source with ?demo=1 (the cut only removes what the demo never shows)', !diff.length, diff.slice(0, 10));
  }
}

// ---------- 存檔帶到完整版 ----------
if (!RAW || true) {
  const saveJson = await page.evaluate(() => localStorage.getItem('xieyi.save.v5'));
  const full = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' }); watch(full);
  await full.addInitScript((sv) => { try { if (!sessionStorage.getItem('once')) { sessionStorage.setItem('once', 1); localStorage.clear(); localStorage.setItem('xieyi.tut', 'test'); localStorage.setItem('xieyi.save.v5', sv); localStorage.setItem('xieyi.slot', '1'); } } catch (e) { } }, saveJson);
  await full.goto(base + 'index.html', { waitUntil: 'load' }); await full.waitForTimeout(800);
  const r = await full.evaluate(() => ({ cards: document.querySelectorAll('.save-card').length }));
  await full.goto(base + 'index.html?slot=1&over=0', { waitUntil: 'load' }); await full.waitForTimeout(400);
  const cont = await full.evaluate(() => { const b = document.getElementById('btn-saves'); const txt = document.getElementById('saves') ? document.getElementById('saves').textContent : ''; return { txt: txt.slice(0, 300) }; });
  const r2 = await full.evaluate(() => new Promise((res) => { const card = [...document.querySelectorAll('.save-card')][0]; const load = card && [...card.querySelectorAll('button')].find(b => /讀這格|接著|Load|ロード/.test(b.textContent)); if (load) { load.click(); load.click(); } setTimeout(() => { const g = window.XIEYI && XIEYI.game; res(g ? { gen: G.GEN, demo: !!g.demo(), toasts: [...document.querySelectorAll('.toast')].map(t => t.textContent.slice(0, 80)) } : { nogame: true, card: card && card.textContent.slice(0, 120) }); }, 2500); }));
  ok('the full game loads the demo save and moves it onto the full paper (gen 8, the 3600 paper, since v0.9.202; gen 7 since v0.9.137; gen 5 before), saying the paper unfolds', r2.gen === 8 && r2.demo === false && (r2.toasts || []).some(t => /紙展開了/.test(t)), { r, r2, cont });
  // v0.9.218 反過來：試玩打開來，「繼續遊戲」裡是完整版的自動存檔、沒存進任何一格（原連結換成試玩版、Steam 上兩版共用存檔資料夾都會這樣）——落筆要按兩次，說清楚先匯出；格子裡有同一局的就不必問
  const fullLive = await full.evaluate(() => { const g = window.XIEYI && XIEYI.game; if (!g) return null; g.save(0); return localStorage.getItem('xieyi.live'); });
  await full.close();
  const ask = async (inSlot) => {
    const cx = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' }), q = await cx.newPage(); watch(q);
    await q.addInitScript(([sv, slot]) => { try { if (!sessionStorage.getItem('once')) { sessionStorage.setItem('once', 1); localStorage.clear(); localStorage.setItem('xieyi.tut', 'test'); localStorage.setItem('xieyi.live', sv); if (slot) localStorage.setItem('xieyi.save.v5.3', sv); } } catch (e) { } }, [fullLive || '', inSlot]);
    await q.goto(pageUrl.replace(/[?&]$/, ''), { waitUntil: 'load' }); await q.waitForFunction(() => document.getElementById('btn-new') && document.getElementById('live').textContent, null, { timeout: 15000 });
    const at = () => q.evaluate(() => ({ live: localStorage.getItem('xieyi.live'), game: !!(window.XIEYI && XIEYI.game), btn: document.getElementById('btn-new').textContent, hint: document.getElementById('new-hint').textContent, count: document.getElementById('saves-count').textContent, card: document.getElementById('live').textContent }));
    const a0 = await at(); await q.evaluate(() => document.getElementById('btn-new').click()); await q.waitForTimeout(150); const a1 = await at();
    if (!a1.game) await q.evaluate(() => document.getElementById('btn-new').click()); await q.waitForFunction(() => window.XIEYI && XIEYI.game, null, { timeout: 20000 }).catch(() => null); const a2 = await at(); await cx.close(); return { a0, a1, a2 };
  };
  const [q0, q3] = fullLive ? await Promise.all([ask(false), ask(true)]) : [null, null], cutLive = (o) => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { ...v, live: (v.live || '').length, card: v.card.slice(0, 80) }]));
  ok('v0.9.218: a full-version autosave the demo can’t read isn’t overwritten by one press of 落筆 — it says to export first and asks again; when the same game also sits in a slot, one press is enough',
    !!q0 && /完整版/.test(q0.a0.card) && /匯出原文/.test(q0.a0.card) && !q0.a1.game && q0.a1.live === fullLive && /蓋掉繼續遊戲/.test(q0.a1.btn) && /完整版的存檔/.test(q0.a1.hint) && /匯出原文/.test(q0.a1.hint) && q0.a2.game && q3.a1.game && /有一格，這裡讀不了/.test(q3.a0.count), { q0: cutLive(q0), q3: cutLive(q3) });
}
ok('no page errors and no console errors anywhere', !errs.length, errs.slice(0, 8));
await browser.close();
console.log('\n' + (fail ? 'FAILED ' + fail + ' / ' + (pass + fail) : 'ALL ' + pass + ' PASSED'));
process.exit(fail ? 1 : 0);

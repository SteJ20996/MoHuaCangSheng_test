// v0.9.132 使用者：「設置裡請增加一個選項，讓玩家可以選擇是否增加……左邊紅色位置走位虛擬旋鈕，右邊藍色位置放置幾個操作按鈕」
// 觸控搖桿與按鈕：左下一個搖桿（推八個方向＝按著 WASD，行船時是 1–4），右下四顆鈕（取 E、放 F、吃 V、造 C，按住就是按住）。
// 送的是跟鍵盤一樣的按鍵事件（照 pad.js 的 send），遊戲不必另寫一套；遊戲自己清掉的按鍵（開面板、被擊退）照樣再按回去。
// 暫停面板「觸控」那一行開關，記在 xieyi.touchpad（'1'／'0'）；沒選過時觸控的裝置（手機、平板）預設開、電腦預設關。
// 遊戲停著（開面板、暫停）、觀星、死了、在起始頁時收起來。手機直拿轉成橫向（html.rot）時，搖桿的方向照轉過去的畫面算（XIEYI_ROT）。
(function () {
  'use strict';
  const KEY = 'xieyi.touchpad', DEAD = 0.3, RESEND = 150;
  const BTNS = [['KeyE', '取', 'Take', '取る'], ['KeyF', '放', 'Use', '置く'], ['KeyV', '吃', 'Eat', '食べる'], ['KeyC', '造', 'Craft', '作る']];
  // v0.9.158 使用者：「手機版我覺得可以消除介面最下面的鍵位教程，從而可以多放幾個手機版按鈕」——四顆鈕左邊兩行小鈕（#tp-more）：
  // 睡、捉常駐；其餘照按鍵列的情境（game.js 的 keysCtx() 寫 g.keyFlags）：帶武器才有「武」、農具才有「農」、兩樣都有才有「換」、
  // 神兵、彈弓、船艙、附近有鷹才有「餵」；紙上（不在紙背）才有「天」。觀星時只留「天」（寫成「低頭」），點了回神。行船照舊推搖桿開船。
  const MORE = [['KeyR', '睡', 'Sleep', '眠る', ''], ['Equal', '捉', 'Catch', '捕る', ''], ['KeyP', '武', 'Weap', '武器', 'weap'], ['KeyO', '農', 'Tool', '農具', 'farm'], ['Slash', '換', 'Swap', '替え', 'swap'],
    ['KeyL', '神', 'God', '神', 'god'], ['KeyY', '彈', 'Sling', 'パチンコ', 'sling'], ['KeyT', '天', 'Sky', '空', 'sky'], ['KeyB', '艙', 'Hold', '船倉', 'hold'], ['KeyQ', '餵', 'Feed', '餌', 'pet'], ['KeyU', '扔', 'Drop', '捨て', 'toss']];   // v0.9.205 扔：囊裡選著東西、在岸上才有（g.keyFlags.toss）
  // v0.9.183 使用者選乙（〈二百六十二〉第四節）：小畫面上照畫面排也排不開時，不常用的情境鈕（神、彈、艙、餵）收進一顆「⋯」，點一下才在它上面攤開一排，
  // 按了其中一顆或點別處就收回；收不收由 src/fit.js 照量到的空間定（TOUCH.fold），玩家在調整介面挪過的那一顆不收。調整介面開著時全部露出、沒有「⋯」。
  const RARE = ['KeyL', 'KeyY', 'KeyB', 'KeyQ'], POP_LIFE = 6000;   // v0.9.205 使用者：「‘扔’其實很常用」——扔不收進「⋯」，最小的手機也一直露著（按了先開扔的框、框裡要確認）
  const S = { held: new Set(), btn: new Map(), stick: null, shown: false, flags: '', fold: [], pop: false, popAt: 0, h2: '', h2At: 0 };
  const $ = (id) => document.getElementById(id);
  const T = (zh, en, ja) => (window.tr ? window.tr(zh, en, ja) : zh);
  const coarse = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  function pref() { let v = null; try { v = localStorage.getItem(KEY); } catch (e) { v = null; } return v === '1' ? true : v === '0' ? false : coarse(); }
  function setPref(on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* ignore */ } label(); tick(); }
  function keyOf(code) { let m = /^Key([A-Z])$/.exec(code); if (m) return m[1].toLowerCase(); m = /^Digit([0-9])$/.exec(code); if (m) return m[1]; return code; }
  function send(type, code) { document.dispatchEvent(new KeyboardEvent(type, { code, key: keyOf(code), bubbles: true, cancelable: true })); }
  const game = () => (window.XIEYI && window.XIEYI.game) || null;
  function hold(codes) {   // 搖桿按著這幾顆：多的放開、少的按下
    for (const c of [...S.held]) if (codes.indexOf(c) < 0) { S.held.delete(c); send('keyup', c); }
    for (const c of codes) if (!S.held.has(c)) { S.held.add(c); send('keydown', c); }
  }
  // v0.9.182 使用者：「手機版的移動鈕來移動有點飄」。照拇指量過（落點離中心 0–0.45 半徑、角度抖 7°、半徑抖 3 點，scratchpad 的 stick.mjs）：
  // 原本中心固定在鈕的正中，拇指底下看不見，按下去近一半當場就走、三成走錯方向；方向照角度平均分八份、邊界沒有緩衝，拇指順著弧推（偏正東 15°）時
  // 一秒半裡直走斜走跳近五回，走到一半又被 steer()（v0.9.109）改向，走成鋸齒。手柄在 v0.9.109 修過同一件事，觸控沒跟上。改成：
  //   ① 按下那一點當中心（浮動）：按下不走，從那一點拖過死區才走；拖到 FOLLOW 外，中心跟著拇指挪——往回扳一下就換向，拇指慢慢滑偏也不會亂走。
  //   ② 方向照手柄的扇區（U.dir8：正四方各 54°、斜四方各 36°），換向要多過 HYST_T。
  //   ③ 死區照點數算：起步要拖過 max(DZ_MIN, DEAD × 半徑)，停下要退回它的 DZ_OFF 倍以內；半徑不足 R_MIN 照 R_MIN（平板上一半大的搖桿也一樣好推）。
  const DZ_MIN = 10, DZ_OFF = 0.6, FOLLOW = 0.62, HYST_T = Math.PI * 6 / 180, R_MIN = 40;
  function secKeys(sec) {   // 八方的扇區（U.SEC_V：0 東、1 東南、2 南……）→ 按鍵
    if (sec === null || sec === undefined) return [];
    const [dx, dy] = window.U.SEC_V[sec], g = game();
    if (g && g.player && g.player.sailing) return [dx < 0 ? 'Digit1' : dx > 0 ? 'Digit4' : '', dy < 0 ? 'Digit2' : dy > 0 ? 'Digit3' : ''].filter(Boolean);   // 行船：1 左 2 上 3 下 4 右
    return [dx < 0 ? 'KeyA' : dx > 0 ? 'KeyD' : '', dy < 0 ? 'KeyW' : dy > 0 ? 'KeyS' : ''].filter(Boolean);
  }
  function dirKeys(vx, vy) { return secKeys(window.U.dir8(vx, vy, DEAD, null)); }   // 推的方向（半徑算 1）→ 八方 → 按鍵（不帶上一個方向，沒有遲滯）
  const view = (x, y) => (window.XIEYI_ROT ? window.XIEYI_ROT.toView(x, y) : { x, y });
  function release() { hold([]); for (const [code, el] of S.btn) { send('keyup', code); el.classList.remove('on'); } S.btn.clear(); S.stick = null; const k = $('tp-knob'); if (k) k.style.transform = ''; }
  function label() {
    const b = $('pause-touch'); if (b) { const on = pref(); b.textContent = on ? T('搖桿與按鈕：開', 'Stick and buttons: on', 'スティックとボタン：オン') : T('搖桿與按鈕：關', 'Stick and buttons: off', 'スティックとボタン：オフ'); b.classList.toggle('on', on); }
    for (const el of document.querySelectorAll('#tp-btns button')) { const d = BTNS.find(x => x[0] === el.dataset.k); if (d) { el.textContent = T(d[1], d[2], d[3]); el.classList.toggle('word', !!(window.EN && window.EN.on)); } }
    const g = game(), gaze = !!(g && g.gaze);
    for (const el of document.querySelectorAll('#tp-more > button, #tp-more .tp-pop button')) { const d = MORE.find(x => x[0] === (el.dataset.k || el.dataset.pk)); if (!d) continue; const C2 = g && g.ch2, under = !!(g && g.under && g.under()), lab = d[0] === 'KeyT' && gaze ? T('低頭', 'Down', '戻る') : d[0] === 'KeyT' && under ? (C2 && C2.look ? T('抬頭', 'Up', '顔を上げる') : T('紙', 'Paper', '紙')) : T(d[1], d[2], d[3]); el.textContent = lab; el.title = lab; el.classList.toggle('word', lab.length > 1); }   // v0.10.63（main）紙背的 T 是低頭看紙
    { const w = $('hud2-worn'), m = $('hud2-menu'); if (w) { w.textContent = T('衣', 'Worn', '衣甲'); w.title = T('衣甲：點一下攤開、再點收起', 'Clothes and armour: tap to open, tap again to close', '衣甲：押すと開き、もう一度で閉じる'); }
      if (m) { if (!m.firstChild) m.innerHTML = '<span data-han>☰</span>'; m.title = T('暫停、地圖、農書、吐槽：點一下攤開', 'Pause, map, almanac, feedback: tap to open', '一時停止・地図・農書・ご意見：押すと開く'); m.setAttribute('aria-label', m.title); } }   // v0.9.200 精簡介面
    const fb = document.querySelector('#tp-more > .tp-fold'); if (fb) { fb.textContent = '⋯'; fb.title = T('更多：' + S.fold.map(k => (MORE.find(x => x[0] === k) || [])[1]).join('、'), 'More: ' + S.fold.map(k => (MORE.find(x => x[0] === k) || [])[2]).join(', '), 'その他：' + S.fold.map(k => (MORE.find(x => x[0] === k) || [])[3]).join('・')); }
  }
  // ---------- v0.9.183「⋯」：收起來的情境鈕 ----------
  function fold(codes) {   // 收哪幾顆（src/fit.js 照空間定；null 或空的就全部攤回去）
    const want = (codes || []).filter(k => RARE.indexOf(k) >= 0), sig = want.join();
    if (sig === S.fold.join()) return S.fold;
    S.fold = want; if (!want.length) popOpen(false);
    for (const el of document.querySelectorAll('#tp-more > button')) if (el.dataset.k && el.dataset.k !== 'Fold') el.classList.toggle('fold', want.indexOf(el.dataset.k) >= 0);
    const fb = document.querySelector('#tp-more > .tp-fold'); if (fb) fb.classList.toggle('off', !want.length);
    for (const el of document.querySelectorAll('#tp-more .tp-pop button')) el.classList.toggle('off', want.indexOf(el.dataset.pk) < 0);
    label(); return S.fold;
  }
  // ---------- v0.9.200 精簡介面（〈二百六十六〉的「樣子二」）----------
  // 使用者（2026-12-07）：「樣子二可以加入設置裡供玩家選擇」。暫停面板「設定」的「介面」選「精簡」（記在 xieyi.hud2，'1' 精簡、'0' 全開；v0.9.227 起沒選過的話手機是精簡、平板是全開）：
  //   衣甲六格收成一顆「衣」（就在原處，點了在旁邊攤開六格、再點收起）、右上那排鈕（暫停、地圖、農書、吐槽）收成一顆「☰」（點了攤開那一排）、
  //   正上方那一行只留日、時辰、潮、地方（game.js 狀態列的 .cal 與 .st-x 不寫）。攤開的那一塊放著 POP_LIFE 不碰就收回，按了攤開的鈕也收回。
  //   只在觸控那一行開著時算數（html.hud2；手機、平板沒選過就是開，電腦預設關、不收）；調整介面開著時全部攤開（給人拖）；玩家在調整介面挪走的那顆鈕不收（跟「⋯」一樣）。
  const HUD2_KEY = 'xieyi.hud2';
  // v0.9.227 使用者看了對照圖「可以」（docs/DAILY.md〈三百零三〉）：手機（畫面短邊 PHONE_SIDE 點以內、直拿轉橫的也算）沒選過就是精簡，平板與電腦照舊全開；選過的照選的。
  //   精簡另外少掉：囊與具欄的空格（囊快滿時才露出剩的那幾格）、膽氣那一格字、「面前」那一行的鍵盤字母（換成手機上那顆鈕的字，slimMsg()）；
  //   打大魔王時（inFight()，html.hud2-b）收起「下一步」「衣」「睡」「捉」，成就等打完才跳（game.js 的 achWait()）。睡、捉只是看不見、位子留著：打到一半別的鈕不換位置。
  //   「衣」收著的時候，燈帽剩不到 LOW_FUEL 息、衣甲剩不到 LOW_DAYS 日，那顆「衣」轉紅（打魔王時也露出來）。
  const PHONE_SIDE = 500, LOW_FUEL = 60, LOW_DAYS = 3;
  const phone = () => coarse() && (Math.min(window.innerWidth, window.innerHeight) <= PHONE_SIDE || document.documentElement.classList.contains('rot'));
  function hud2Pref() { let v = null; try { v = localStorage.getItem(HUD2_KEY); } catch (e) { v = null; } return v === '1' ? true : v === '0' ? false : phone(); }
  const hud2Chosen = () => { try { return localStorage.getItem(HUD2_KEY) !== null; } catch (e) { return false; } };
  function inFight() {   // 正在打大魔王（走出地界、牠回去養傷時不算：那時要能睡）；小魔王、一般的獸不算
    const g = game(), p = g && g.player; if (!p) return false;
    if (p.fight) return !p.fight.away; if (p.trial) return true;
    return !!(g.ch2 && g.ch2.fightKind && g.ch2.fightKind());
  }
  function wornLow() { const g = game(), w = g && g.player && g.player.worn; if (!w) return false; for (const k in w) { const s = w[k]; if (s && (s.fuel !== undefined ? s.fuel <= LOW_FUEL : g.effDays && g.effDays(s) < LOW_DAYS)) return true; } return false; }
  // 「面前」那一行：鍵盤的字母換成手機上那顆鈕的字；那顆鈕的字跟後面的動詞一樣（取 木、放「木」、睡）就只留動詞；吃的那一段不寫（「吃」一直都在）
  function slimMsg(s) {
    const H = document.documentElement; if (typeof s !== 'string' || !H.classList.contains('hud2') || H.classList.contains('layedit') || s.indexOf('<kbd>') < 0) return s;
    const name = (k) => { const c = k === '/' ? 'Slash' : k === '=' ? 'Equal' : 'Key' + k, d = BTNS.find(x => x[0] === c) || MORE.find(x => x[0] === c), el = d && document.querySelector('#tp-btns button[data-k="' + c + '"], #tp-more > button[data-k="' + c + '"]'); return d ? (el && el.textContent.trim()) || T(d[1], d[2], d[3]) : ''; };   // 照那顆鈕現在寫的字（觀星、紙背的「天」會換字）
    return s.replace(/<br><span class="dim">.*?<\/span>/g, '')   // 灶、鼎底下那一長句說明：打開灶、鼎就看得到
      .replace(/<kbd>WASD<\/kbd>.*?<kbd>4<\/kbd>[^·<]*?(?= ·|$)/, T('推搖桿開船', 'push the stick to sail', 'スティックで船を進める'))   // 行船：搖桿就是開船
      .replace(/<kbd>WASD<\/kbd>/g, '<kbd class="tk">' + T('搖桿', 'Stick', 'スティック') + '</kbd>')
      .replace(/ · <kbd>V<\/kbd> (?:吃|eat|食べる)(?= ·|$)/, '')
      .replace(/<kbd>([A-Z\/=])<\/kbd>( ?)([^<]*)/g, (m0, k, sp, rest) => { const n = name(k); return !n ? m0 : rest.toLowerCase().indexOf(n.toLowerCase()) === 0 ? rest : '<kbd class="tk">' + n + '</kbd>' + sp + rest; });
  }
  function setHud2(on) { try { localStorage.setItem(HUD2_KEY, on ? '1' : '0'); } catch (e) { /* 存不進去就只在這一回有效 */ } hud2Sync(); hud2Tick(); }
  function hud2Sync() { const sg = $('pause-hud2'); if (sg) { const on = hud2Pref(); for (const b of sg.querySelectorAll('button')) b.classList.toggle('on', (b.dataset.v === '1') === on); } }
  function hud2Open(k) {   // 攤開哪一塊：'w' 衣甲、'm' 右上那排、'' 都收起
    const H = document.documentElement; k = H.classList.contains('hud2') ? k || '' : '';
    S.h2 = k; S.h2At = k ? performance.now() : 0; H.classList.toggle('hud2-w', k === 'w'); H.classList.toggle('hud2-m', k === 'm');
    const w = $('hud2-worn'), m = $('hud2-menu'); if (w) w.classList.toggle('on', k === 'w'); if (m) m.classList.toggle('on', k === 'm');
    const g = game(); if (g && g.placeWorn) g.placeWorn();   // 衣甲那一塊變高變矮：照舊跟五維底邊對齊（攤開往上長）
  }
  function hud2Tick() {   // 開關、該不該收回；右上那排裡被玩家挪走的鈕標 h2-keep（不收）
    const H = document.documentElement, on = hud2Pref() && pref();   // 觸控那一行開著（手機、平板沒選過就是開）；暫停、開面板時觸控鈕暫時藏起來，排法不跟著換
    if (H.classList.contains('hud2') !== on) { H.classList.toggle('hud2', on); hud2Open(''); hud2Sync(); const g = game(); if (g) g.lastMsg = null; }   // v0.9.227「面前」那一行重寫一次；換了畫面大小（折疊機攤開）暫停面板那兩格跟著亮
    const fight = on && inFight(); if (H.classList.contains('hud2-b') !== fight) H.classList.toggle('hud2-b', fight);
    if (!on) return;
    { const w = $('hud2-worn'), low = wornLow(); if (w && w.classList.contains('low') !== low) w.classList.toggle('low', low); }
    if (S.h2 && !S.shown) hud2Open('');
    let any = false; for (const b of document.querySelectorAll('#topright .hudbtns > button:not(#hud2-menu)')) { const keep = !!(b.dataset.lay && b.style.position === 'fixed') || b.classList.contains('lay-hide'); b.classList.toggle('h2-keep', keep); if (!keep) any = true; }
    const m = $('hud2-menu'); if (m) m.classList.toggle('h2-none', !any);
    if (S.h2 && performance.now() - S.h2At > POP_LIFE) hud2Open('');
  }
  function popOpen(on) {   // 攤開或收回那一排（攤在「⋯」上面；上面放不下就放下面）
    const pop = document.querySelector('#tp-more .tp-pop'), fb = document.querySelector('#tp-more > .tp-fold'); if (!pop || !fb) return;
    on = !!on && S.fold.length > 0 && !fb.classList.contains('off');
    S.pop = on; S.popAt = on ? performance.now() : 0; pop.classList.toggle('hidden', !on); fb.classList.toggle('on', on);
    if (!on) { for (const [k, b] of [...S.btn]) if (b.dataset.pk) { S.btn.delete(k); b.classList.remove('on'); send('keyup', k); } return; }   // 收起時還按著的替身先放開：藏起來的鈕收不到手指放開，鍵會一直按著、之後再點也沒反應
    const R = window.XIEYI_ROT, vr = (el) => { const b = R && R.rect ? R.rect(el) : el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
    const box = vr($('tp-more')), f = vr(fb), p = vr(pop), w = p[2] - p[0], h = p[3] - p[1], gap = 6, H = R && R.size ? R.size()[1] : window.innerHeight;
    let x = f[2] - w, y = f[1] - gap - h;   // 右緣對齊「⋯」、攤在它上面
    if (y < 4) y = Math.min(H - 4 - h, f[3] + gap);   // 上面放不下：放下面
    if (x < 4) x = 4;
    pop.style.left = (x - box[0]) + 'px'; pop.style.top = (y - box[1]) + 'px';
  }
  function tick() {   // 要不要露出來；按著的鍵被遊戲清掉了就再按回去
    const g = game(), pad = $('touchpad'); if (!pad) return;
    const edit = document.documentElement.classList.contains('layedit');   // v0.9.158 調整介面時露出來（給人拖），不送鍵
    const show = pref() && !!g && (edit || (!g.paused && !(g.panelOpen && g.panelOpen()) && !(g.player && g.player.dead))) && $('start') && $('start').classList.contains('hidden');   // v0.9.148（審查⑤）面板開著時遊戲停著卻不算 paused：觸控鈕浮在面板上，按住「取」補送的 E 還會把剛打開的面板關掉
    if (show !== S.shown) { S.shown = show; pad.classList.toggle('hidden', !show); if (!show) release(); }
    if (S.pop && (!show || edit || (g && g.gaze) || (performance.now() - S.popAt > POP_LIFE && ![...S.btn.values()].some(b => b.dataset.pk)))) popOpen(false);   // v0.9.183 攤開的那一排：停住、觀星、調整介面、放著六息不按（按著的不算）就收回
    if (show) {   // v0.9.158 情境鈕；觀星時只留「低頭」（原本觀星時整組收起，觸控沒有路回神）
      const gaze = !!g.gaze, f = g.keyFlags || {}, sig = (gaze ? 'gaze|' : '') + (g.ch2 && g.ch2.look ? 'look|' : '') + Object.keys(f).filter(n => f[n]).join() + '|' + ((window.EN && window.EN.lang) || '');
      if (sig !== S.flags) { if (gaze !== pad.classList.contains('gazing')) release(); S.flags = sig; pad.classList.toggle('gazing', gaze); for (const el of document.querySelectorAll('#tp-more > button')) { const d = MORE.find(x => x[0] === el.dataset.k); if (d) el.classList.toggle('off', gaze ? d[0] !== 'KeyT' : !!d[4] && !(f[d[4]] || (d[4] === 'sky' && f.under))); } label(); }
    }
    hud2Tick();   // v0.9.200 精簡介面（停住、開面板時攤開的那一塊收回）
    if (window.FIT) window.FIT.check();   // v0.9.182 畫面、情境鈕、語言、調整介面變了就照畫面重排（src/fit.js）
    if (edit) { release(); return; }
    if (show && g && g.keys) { for (const c of S.held) if (!g.keys.has(c)) send('keydown', c); for (const [c] of S.btn) if ((c === 'KeyE') && !g.keys.has(c)) send('keydown', c); }
  }
  function init() {
    const pad = $('touchpad'), st = $('tp-stick'), knob = $('tp-knob'); if (!pad || !st) return;
    const box = $('tp-btns'); for (const [code] of BTNS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = code; b.className = 'tp-' + code.slice(3).toLowerCase(); box.appendChild(b); }
    const more = $('tp-more'); if (more) for (const [code] of MORE) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = code; b.className = 'tp-m off'; more.appendChild(b); }
    if (more) {   // v0.9.183「⋯」排在最後；攤開的那一排是同一套鈕的替身（data-pk，不是 data-k：調整介面、照畫面排都只認格子裡的那幾顆）
      const fb = document.createElement('button'); fb.type = 'button'; fb.dataset.k = 'Fold'; fb.className = 'tp-m tp-fold off'; fb.textContent = '⋯'; more.appendChild(fb);
      const pop = document.createElement('div'); pop.className = 'tp-pop hidden'; for (const k of RARE) { const b = document.createElement('button'); b.type = 'button'; b.dataset.pk = k; b.className = 'tp-m off'; pop.appendChild(b); } more.appendChild(pop);
      document.addEventListener('pointerdown', (ev) => { if (S.pop && !(ev.target.closest && ev.target.closest('#tp-more .tp-pop, #tp-more > .tp-fold'))) popOpen(false); }, true);   // 點別處就收回
    }
    const move = (ev) => {
      const s = S.stick; if (!s || ev.pointerId !== s.id) return;
      const p = view(ev.clientX, ev.clientY), fol = s.re * FOLLOW, on = Math.max(DZ_MIN, s.re * DEAD);
      let dx = p.x - s.ox, dy = p.y - s.oy, len = Math.hypot(dx, dy);
      if (len > fol) { const k = (len - fol) / len; s.ox += dx * k; s.oy += dy * k; dx = p.x - s.ox; dy = p.y - s.oy; len = fol; }   // v0.9.182 拖出 FOLLOW：中心跟著拇指挪
      s.sec = len < (s.sec === null ? on : on * DZ_OFF) ? null : window.U.dir8(dx, dy, 0, s.sec, HYST_T);   // v0.9.182 起步與停下兩個門檻；換向要多過 HYST_T
      const kv = s.r * FOLLOW / fol;   // 鈕上的點：拖了多遠照比例縮進鈕裡
      knob.style.transform = 'translate(' + (dx * kv) + 'px,' + (dy * kv) + 'px)';
      hold(secKeys(s.sec)); ev.preventDefault();
    };
    st.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); try { st.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      const r = st.getBoundingClientRect(), p = view(ev.clientX, ev.clientY), rv = Math.max(r.width, r.height) / 2 || st.offsetWidth / 2;   // v0.9.158 照畫面上的大小（玩家可以放大縮小搖桿）
      S.stick = { id: ev.pointerId, ox: p.x, oy: p.y, r: rv, re: Math.max(R_MIN, rv), sec: null }; knob.style.transform = '';   // v0.9.182 按下那一點當中心：按下不走
    });
    st.addEventListener('pointermove', move);
    const up = (ev) => { if (S.stick && ev.pointerId === S.stick.id) { S.stick = null; hold([]); knob.style.transform = ''; } };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up); st.addEventListener('lostpointercapture', up);
    for (const bx of [box, more].filter(Boolean)) bx.addEventListener('pointerdown', (ev) => {
      const b = ev.target.closest('button'); if (!b) return; ev.preventDefault();
      if (b.dataset.k === 'Fold') { popOpen(!S.pop); return; }   // v0.9.183「⋯」：攤開／收回，不送鍵
      const k = b.dataset.k || b.dataset.pk; if (!k) return; try { b.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      if (S.btn.has(k)) return; S.btn.set(k, b); b.classList.add('on'); b.dataset.pid = ev.pointerId; send('keydown', k); if (b.dataset.pk) S.popAt = performance.now();
    });
    const bup = (ev) => { const b = ev.target.closest && ev.target.closest('button'); const k = b && (b.dataset.k || b.dataset.pk); if (!b || !S.btn.has(k) || String(ev.pointerId) !== b.dataset.pid) return; S.btn.delete(k); b.classList.remove('on'); send('keyup', k); if (b.dataset.pk) popOpen(false); };   // 攤開那一排按完就收回
    for (const bx of [box, more].filter(Boolean)) { bx.addEventListener('pointerup', bup); bx.addEventListener('pointercancel', bup); }
    pad.addEventListener('contextmenu', (ev) => ev.preventDefault());
    const pb = $('pause-touch'); if (pb) pb.addEventListener('click', () => setPref(!pref()));
    {   // v0.9.200 精簡介面：「衣」放在衣甲那一塊的最前面、「☰」放在右上那排的最後；暫停面板「介面」那兩格
      const ww = $('wornwrap'); if (ww && !$('hud2-worn')) { const b = document.createElement('button'); b.type = 'button'; b.id = 'hud2-worn'; ww.insertBefore(b, ww.firstChild); b.addEventListener('click', (ev) => { ev.stopPropagation(); hud2Open(S.h2 === 'w' ? '' : 'w'); }); }
      const hb = document.querySelector('#topright .hudbtns'); if (hb && !$('hud2-menu')) { const b = document.createElement('button'); b.type = 'button'; b.id = 'hud2-menu'; hb.appendChild(b); b.addEventListener('click', (ev) => { ev.stopPropagation(); hud2Open(S.h2 === 'm' ? '' : 'm'); });
        hb.addEventListener('click', (ev) => { const x = ev.target.closest && ev.target.closest('button'); if (x && x.id !== 'hud2-menu' && S.h2 === 'm') setTimeout(() => hud2Open(''), 0); }); }   // 按了攤開的那一顆（暫停、地圖……）就收回
      document.addEventListener('pointerdown', (ev) => { if (!S.h2) return; const t = ev.target.closest && ev.target.closest(S.h2 === 'w' ? '#wornwrap' : '#topright .hudbtns'); if (t) S.h2At = performance.now(); else hud2Open(''); }, true);   // 在攤開的那一塊裡點：重新算時間；點別處就收回
      const sg = $('pause-hud2'); if (sg) sg.addEventListener('click', (ev) => { const x = ev.target.closest('button'); if (x) setHud2(x.dataset.v === '1'); });
      hud2Sync();
    }
    if (window.EN && window.EN.onChange) window.EN.onChange(label);
    label(); setInterval(tick, RESEND); tick();
  }
  window.TOUCH = { pref, setPref, tick, dirKeys, KEY, RARE, fold, popOpen, folded: () => S.fold.slice(), isPop: () => S.pop, hud2: hud2Pref, setHud2, hud2Open, hud2Chosen, phone, inFight, slimMsg, get hud2Pop() { return S.h2 || ''; } };   // v0.9.200 精簡介面
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

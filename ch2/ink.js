// 第二章（v0.10.133）：借墨——低頭看紙（T）時，把地上的草木借上來（docs/DAILY.md〈二百九十一〉；使用者選「甲甲」）。
// 紙背走得到的地方，腳下約七成是海；若木根下四周多半有草木。地下真正缺的是麻（後三條維要 6、9、6 束），原本只能從地縫爬上去拿。
// 借：六格內的麻棉花果竹木林森（根扎進紙裡的，這一面才摸得到），按住 E 一息半、力五，東西進囊，地上那一格變白、不自己長回來。
// 還：在紙背低頭，對著那格空白交出當初拿的份量；或在地上走到那一格種回同樣的東西。最多同時欠三筆。
// 欠著：立冬守紙時每欠一筆，紙翻得快半成（back.js 的 flipTick() 問 flipK()）。
// 存在 p.ch2.loan：[{ x, y, ch, day }]，x、y 是地上的座標；地上那張紙的 lent 是同一批格子的集合，world.js 的白紙寫回跳過它們。
(function (root) {
  'use strict';
  const U = root.U, G = root.G, DB = G.DB, tr = root.tr, T_ = (zh, en, ja) => tr(zh, en, ja);
  const INK = { max: 3, r: 6, hold: 1.5, sta: 5, flip: 0.05, step: 220, lend: '麻棉花果竹木林森' };
  const TREES = '木林森';   // 林、森種不出來：在地上種回一棵木就算還了
  const tn = (n) => (root.tn ? root.tn(n) : n), nt = (ch) => (root.tnT ? root.tnT(ch) : ch);   // 囊裡的東西、地上的字（英文時「木」是 wood／tree 兩個名字）
  const touch = () => !!(root.TOUCH && root.TOUCH.pref && root.TOUCH.pref());

  const loans = (C) => { const s = C.st(); return Array.isArray(s.loan) ? s.loan : []; };
  const owed = (C, fx, y) => loans(C).find(l => l.x === fx && l.y === y) || null;
  const takes = (ch) => Object.entries((DB[ch] && DB[ch].yield) || {});   // 拿到的（還也照這個還）
  const list = (ch) => takes(ch).map(([n, c]) => tn(n) + '×' + c).join(T_('、', ', ', '、'));
  function sync(C, g) { const F = g.front; if (F) F.lent = new Set(loans(C).map(l => U.key(l.x, l.y))); }

  // ---------- 低頭時摸得到哪幾格 ----------
  function targets(C, g) {
    const p = g.player, F = g.front; if (!F || !g.under() || !g.hasLight() || C.mode === 'first') return [];   // 網頁版只到第一段的那一份沒有四維，不必借
    const sig = p.x + ',' + p.y + '|' + F.ver + '|' + loans(C).length + '|' + Math.floor(g.world.time / 5); if (C.inkSig === sig) return C.inkList;
    const young = (x, y) => { const r = F.young && F.young.get(U.key(x, y)); return !!r && r.at > g.world.time; };   // 人在紙背時地上那張的鐘不走，照現在這一面的時刻算
    const out = [], R = INK.r, vil = (x, y) => !!(g.cunAt && g.cunAt(x, y, F) >= 0);   // 村地上的不借（人在紙背，要指明看地上那張）
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dy); if (d > R) continue;
      const x = p.x + dx, y = p.y + dy, fx = -x, ch = F.get(fx, y), l = owed(C, fx, y);
      if (l) { if (ch === '白') out.push({ x, y, fx, ch: l.ch, d, owe: true }); }
      else if (INK.lend.indexOf(ch) >= 0 && !vil(fx, y) && !young(fx, y)) out.push({ x, y, fx, ch, d });   // v0.10.134 剛種下、還沒長好的不借
    }
    C.inkSig = sig; return (C.inkList = out);
  }
  const same = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;
  function pick(list) {   // 先挑麻，再挑近的；欠著的排最後（免得借完再按一下就還了回去）
    let best = null, bs = Infinity; for (const t of list) { const s = t.d + (t.owe ? 40 : t.ch === '麻' ? 0 : 20); if (s < bs) { bs = s; best = t; } } return best;
  }
  function selOf(C, g) { const L = C.look; if (!L) return null; const T = targets(C, g); if (!T.length) return (L.sel = null); L.sel = T.find(t => same(t, L.sel)) || pick(T); return L.sel; }

  // ---------- 按鍵、點 ----------
  function key(C, g, ev, dir) {   // game.js 的 keydown 在走路以前先問這裡；回 true 就不往下走
    const L = C.look; if (!L || L.dir < 0 || !targets(C, g).length) return false;
    if (dir) {
      const now = performance.now(), k = L.steps || (L.steps = {}); if (now - (k[ev.code] || -1e9) >= INK.step) { k[ev.code] = now; step(C, g, dir[0], dir[1]); }   // 搖桿、按著不放：一下一下換
      return true;
    }
    if (ev.code === 'KeyE' || ev.code === 'Space') { L.e = true; return true; }
    return false;
  }
  function step(C, g, dx, dy) {
    const L = C.look, cur = selOf(C, g); if (!cur) return; let best = null, bs = Infinity;
    for (const t of targets(C, g)) { if (same(t, cur)) continue; const ax = t.x - cur.x, ay = t.y - cur.y, along = ax * dx + ay * dy; if (along <= 0) continue; const s = along + Math.abs(ax * dy - ay * dx) * 2; if (s < bs) { bs = s; best = t; } }
    if (best) { L.sel = best; L.k = 0; L.auto = false; }
  }
  function click(C, g, x, y) {   // 滑鼠、手指點到一格：就借那一格（不必按住）
    const L = C.look; if (!L || L.dir < 0) return false; const t = targets(C, g).find(o => o.x === x && o.y === y); if (!t) return false;
    L.sel = t; L.k = 0; L.auto = true; L.latch = false; return true;
  }
  function tickLook(C, g, dt) {
    const L = C.look; if (!L || L.dir < 0) return; const t = selOf(C, g), on = !!t && (L.e || L.auto) && L.s >= 0.6;
    if (!on) { L.k = 0; if (!L.e) L.latch = false; return; }
    if (L.latch) return;   // 借過一回要放開再按
    if (!L.k) { const why = block(C, g, t); if (why) { L.latch = true; L.auto = false; g.message(why); if (root.SFX) SFX.fail(); return; } }
    L.k = U.r4((L.k || 0) + dt); if (L.k < INK.hold) return;
    L.k = 0; L.latch = true; L.auto = false; if (t.owe) giveBack(C, g, t); else borrow(C, g, t);
  }

  // ---------- 借與還 ----------
  function block(C, g, t) {
    if (t.owe) {
      const lack = takes(t.ch).map(([n, c]) => [n, c - g.count(n)]).filter(([, c]) => c > 0); if (!lack.length) return '';
      const w = lack.map(([n, c]) => tn(n) + '×' + c).join(T_('、', ', ', '、')); return T_('要還這一筆，還差' + w + '。', 'To pay this one back you still need ' + w + '.', 'これを返すには、あと' + w + 'が要る。');
    }
    if (C.flipping && C.flipping()) return T_('紙正在翻，繃得死緊，伸不進手去。', 'The paper is turning, drawn too tight to reach through.', '紙が翻りかけて張りつめ、手が通らない。');
    if (loans(C).length >= INK.max) return T_('已經欠了三筆，先還一筆再借。', 'You already owe three; pay one back first.', 'もう三つ借りている。先に一つ返そう。');
    if (g.player.sta < INK.sta) return T_('力有未逮，伸不過這張紙。', 'You haven’t the strength to reach through the paper.', '力が足りず、紙の向こうへ手が届かない。');
    if (!takes(t.ch).every(([n, c]) => g.canAdd(n, c))) return T_('囊滿了，騰出空位再借。', 'Your bag is full; make room first.', '袋がいっぱいだ。空きを作ってから借りよう。');
    return '';
  }
  function borrow(C, g, t) {
    const why = block(C, g, t); if (why) { g.message(why); return false; }
    const s = C.st(), F = g.front, p = g.player; s.loan = loans(C).concat([{ x: t.fx, y: t.y, ch: t.ch, day: g.day() }]);
    F.timers.delete(U.key(t.fx, t.y)); F.set(t.fx, t.y, '白'); sync(C, g);
    if (C.look) C.look.sel = null;   // 借完換到下一處
    p.sta = U.r4(p.sta - INK.sta); for (const [n, c] of takes(t.ch)) g.addItem(n, c);
    g.fx.push({ type: 'float', x: t.x, y: t.y - 0.3, text: T_('借 ', 'borrowed ', '借 ') + list(t.ch), color: '#f0d696', t: 0, dur: 1.4 }); if (root.SFX && SFX.absorb) SFX.absorb();
    const n = loans(C).length;
    if (!s.inkSaid) { s.inkSaid = g.day(); g.toast(T_('借墨', 'Borrowed ink', '墨を借りる'), T_('你從紙的這一面，把地上的「' + t.ch + '」借了上來。地上那一格變成白紙，還了才長回來：低頭對著那格空白交回一樣多，或是在地上那一格種回去。最多欠三筆。', 'From this side of the paper you have borrowed the ' + nt(t.ch) + ' growing above. Its tile is blank paper now, and stays blank until you pay it back: look down at the blank and hand over as much as you took, or plant the same thing there above ground. You can owe three at most.', '紙のこちら側から、表の「' + t.ch + '」を借りた。表のそのマスは白紙になり、返すまで生えてこない。見下ろしてその空白に同じだけ返すか、表のそのマスに植え直す。借りられるのは三つまで。'), 12000, { k: 'meet', at: { x: t.x, y: t.y } }); }
    else g.message(T_('借了地上的「' + t.ch + '」：' + list(t.ch) + '。欠著 ' + n + ' 筆。', 'Borrowed the ' + nt(t.ch) + ' above: ' + list(t.ch) + '. You owe ' + n + '.', '表の「' + t.ch + '」を借りた：' + list(t.ch) + '。借りは ' + n + ' つ。'));
    if (g.buildBag) { g.barSig = ''; g.buildBag(); } if (g.save) g.save(); return true;
  }
  function clear(C, g, fx, y) { const s = C.st(); s.loan = loans(C).filter(l => !(l.x === fx && l.y === y)); if (!s.loan.length) delete s.loan; sync(C, g); C.inkSig = ''; }
  function giveBack(C, g, t) {
    const why = block(C, g, t); if (why) { g.message(why); return false; }
    for (const [n, c] of takes(t.ch)) g.removeItem(n, c);
    clear(C, g, t.fx, t.y); g.front.set(t.fx, t.y, t.ch);
    g.fx.push({ type: 'write', x: t.x, y: t.y, ch: t.ch, color: '#f0d696', t: 0, dur: 0.9 }); if (root.SFX && SFX.learn) SFX.learn();
    g.message(paid(C, t.ch)); if (g.buildBag) { g.barSig = ''; g.buildBag(); } if (g.save) g.save(); return true;
  }
  const paid = (C, ch) => { const n = loans(C).length; return T_('還了。地上那一格又有了「' + ch + '」。' + (n ? '還欠 ' + n + ' 筆。' : '都還清了。'), 'Paid back. The ' + nt(ch) + ' stands above again. ' + (n ? 'You still owe ' + n + '.' : 'You owe nothing now.'), '返した。表のそのマスにまた「' + ch + '」がある。' + (n ? '借りはあと ' + n + ' つ。' : 'みな返し終えた。')); };
  function tick(C, g, dt) {   // 地上種回去的（一息看一次）
    C.inkT = (C.inkT || 0) - dt; if (C.inkT > 0) return; C.inkT = 1; const F = g.front; if (!F) return;
    if (!F.lent || F.lent.size !== loans(C).length) sync(C, g);
    for (const l of loans(C)) { const ch = F.get(l.x, l.y); if (ch === l.ch || (TREES.indexOf(l.ch) >= 0 && TREES.indexOf(ch) >= 0)) { clear(C, g, l.x, l.y); g.message(paid(C, ch)); if (g.save) g.save(); } }
  }

  // ---------- 說的 ----------
  function teach(C, g) {   // 頭一回麻不夠：地縫邊的黃獸隔著紙說
    const s = C.st(); if (s.inkTip) return; s.inkTip = g.day();
    g.toast(T_('借墨', 'Borrowed ink', '墨を借りる'), T_('麻不夠，可以跟地上借：低頭看紙（按 T），描著淡金圈的草木，按住 E 就借得上來。紙面一顫，傳來地縫邊兩隻黃獸的聲音。「〈老子〉說：『天之道，損有餘而補不足。』」左邊那隻說。「補了，要還。」右邊那隻說。', 'Short of hemp? Borrow from above: look down at the paper (press T), and hold E on any plant ringed in pale gold to draw it up. The paper quivers, and with it come the voices of the two yellow beasts by the rift. “The Laozi says: ‘The way of heaven takes from what has too much and makes good what has too little,’” says the one on the left. “What is made good must be paid back,” says the one on the right.', '麻が足りないなら、表から借りられる：紙を見下ろし（T で）、淡い金の輪がついた草木に E を押し続ければ引き上げられる。紙が震え、裂け目のそばの二頭の黄獣の声が伝わってきた。「〈老子〉に『天の道は、余り有るを損じて足らざるを補う』とある」と左の一頭が言う。「補ったら、返せ」と右の一頭が言う。'), 14000, { k: 'event', at: g.facing(), seal: '借' });
  }
  function msg(C, g) {   // 底下那一行（game.js 的 updateHud 問這裡）；沒東西可借就回 null、照舊寫面前是什麼
    const t = selOf(C, g); if (!t || C.look.dir < 0) return null; const n = loans(C).length, more = targets(C, g).length > 1 ? T_(' · <kbd>WASD</kbd> 換一處', ' · <kbd>WASD</kbd> choose another', ' · <kbd>WASD</kbd> 別のを選ぶ') : '';
    const nm = (root.EN && EN.on && !EN.ja) ? nt(t.ch) : '「' + t.ch + '」';
    const tc = touch(), mr = tc ? '' : more, w = '（' + list(t.ch) + '）', we = ' (' + list(t.ch) + ')';   // 觸控：點那個圈就行，不必按住
    if (t.owe) return (tc ? T_('借走的' + nm + ' · 點那個虛線圈還回去' + w, 'Borrowed ' + nm + ' · tap its dashed ring to pay it back' + we, '借りた' + nm + ' · 破線の輪をタップで返す' + w)
      : T_('借走的' + nm + ' · 按住 <kbd>E</kbd> 還回去' + w, 'Borrowed ' + nm + ' · hold <kbd>E</kbd> to pay it back' + we, '借りた' + nm + ' · <kbd>E</kbd> 長押しで返す' + w)) + mr;
    const cost = T_('，力 ' + INK.sta + '） · 欠 ' + n + '／' + INK.max, ', stamina ' + INK.sta + ') · owed ' + n + '/' + INK.max, '、力 ' + INK.sta + '） · 借り ' + n + '／' + INK.max);
    return (tc ? T_('地上的' + nm + ' · 點描著金圈的就借上來（' + list(t.ch), 'Above: ' + nm + ' · tap a gold ring to borrow (' + list(t.ch), '表の' + nm + ' · 金の輪をタップで借りる（' + list(t.ch))
      : T_('地上的' + nm + ' · 按住 <kbd>E</kbd> 借上來（' + list(t.ch), 'Above: ' + nm + ' · hold <kbd>E</kbd> to borrow it (' + list(t.ch), '表の' + nm + ' · <kbd>E</kbd> 長押しで借りる（' + list(t.ch))) + cost + mr;
  }
  function blankMsg(C, x, y) { const l = owed(C, x, y); return l ? T_(' · 你從紙背借走了這裡的「' + l.ch + '」，' + (TREES.indexOf(l.ch) > 0 ? '種一棵木' : '種回去') + '就還清', ' · you borrowed the ' + nt(l.ch) + ' here from below; plant ' + (TREES.indexOf(l.ch) > 0 ? 'a tree' : 'it again') + ' to pay it back', ' · 紙の裏からここの「' + l.ch + '」を借りた。' + (TREES.indexOf(l.ch) > 0 ? '木を一本植えれば' : '植え直せば') + '返したことになる') : ''; }
  function yemingLine(C) { const n = loans(C).length, Z = ['', '一', '兩', '三'], E = ['', 'one thing', 'two things', 'three things']; return n ? [T_('「你欠上頭' + Z[n] + '筆。」他把另一隻手也伸了出來。「欠的，我也數著。」', '“You owe the ones above ' + E[n] + '.” He holds out his other hand. “I’m keeping count of what you owe, too.”', '「お前、上に借りが' + n + 'つあるよ」彼はもう片方の手も出した。「借りたぶんも、数えてるからね」')] : []; }
  function flipLine(C) { const n = loans(C).length, Z = ['', '一', '兩', '三'], E = ['', 'one place', 'two places', 'three places']; return n ? T_('「紙薄了' + Z[n] + '處。」后土看了看腳下。你欠上頭的墨還沒還，紙翻得更快。', ' “The paper is thin in ' + E[n] + '.” Houtu looks down at his feet. The ink you owe above is unpaid, and the paper turns faster.', '「紙が' + n + 'か所、薄くなっている」后土は足もとを見た。上に借りた墨を返していないので、紙はより速く翻る。') : ''; }
  function journal(C, g) {   // 見聞錄「幽都」：欠著的
    const L = loans(C); if (!L.length) return ''; const back = g.under();
    return '<h3>' + T_('借墨', 'Borrowed ink', '借りた墨') + '</h3><ul>' + L.map(l => '<li>' + T_('「' + l.ch + '」：第 ' + l.day + ' 日借的，' + C.whereText(back ? -l.x : l.x, l.y) + (back ? '（隔著這張紙）' : '') + '。要還' + list(l.ch) + (TREES.indexOf(l.ch) > 0 ? '，或在地上種回一棵木' : '，或在地上種回去') + '。', nt(l.ch) + ': borrowed on day ' + l.day + '; ' + C.whereText(back ? -l.x : l.x, l.y) + (back ? ', on the other side of the paper' : '') + '. Pay back ' + list(l.ch) + ', or plant ' + (TREES.indexOf(l.ch) > 0 ? 'a tree' : 'it') + ' there above.', '「' + l.ch + '」：' + l.day + '日目に借りた。' + (back ? '足もとの紙の向こう側、' : '') + C.whereText(back ? -l.x : l.x, l.y) + '。' + list(l.ch) + 'を返すか、表に' + (TREES.indexOf(l.ch) > 0 ? '木を一本' : '') + '植え直す。') + '</li>').join('') + '</ul>';
  }
  const flipK = (C) => U.r4(1 + INK.flip * loans(C).length);

  // ---------- 畫 ----------
  function ring(c, x, y, r, a, w, dash) { c.save(); c.globalAlpha = a; c.strokeStyle = '#f0d696'; c.lineWidth = w; if (dash) c.setLineDash([r * 0.42, r * 0.3]); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); c.restore(); }
  function draw(C, g, R, ox, oy, k) {   // render.js 畫完墨痕接著畫：借得到的描一圈淡金、空白的描虛線，選著的亮、按住時轉滿一圈
    const L = C.look; if (!L || L.dir < 0) return; const c = R.ctx, T = R.tile, sel = selOf(C, g); if (!sel) return;
    for (const t of targets(C, g)) {
      const x = ox + t.x * T + T / 2, y = oy + t.y * T + T / 2, on = same(t, sel), wood = TREES.indexOf(t.ch) >= 0 && !t.owe;   // 樹到處都是，描淡一點；麻棉花果竹描清楚，一眼找得到
      ring(c, x, y, T * (on ? 0.5 : 0.44), (on ? 0.95 : wood ? 0.2 : 0.75) * k, Math.max(1, T * (on ? 0.055 : wood ? 0.025 : 0.045)), !!t.owe);
      if (on && L.k > 0) { c.save(); c.globalAlpha = k; c.strokeStyle = '#fff3cf'; c.lineCap = 'round'; c.lineWidth = Math.max(2, T * 0.11); c.beginPath(); c.arc(x, y, T * 0.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, L.k / INK.hold)); c.stroke(); c.restore(); }
    }
  }
  function drawOwed(C, g, R, ox, oy, x0, x1, y0, y1) {   // 在地上：借走的那一格描一圈虛線，找得回來
    const T = R.tile, c = R.ctx; for (const l of loans(C)) { if (l.x < x0 || l.x > x1 || l.y < y0 || l.y > y1 || g.world.get(l.x, l.y) !== '白') continue; c.save(); c.globalAlpha = 0.6; c.strokeStyle = '#8a6a3a'; c.lineWidth = Math.max(1, T * 0.04); c.setLineDash([T * 0.17, T * 0.12]); c.beginPath(); c.arc(ox + l.x * T + T / 2, oy + l.y * T + T / 2, T * 0.4, 0, Math.PI * 2); c.stroke(); c.restore(); }
  }
  root.CH2_INK = { INK, loans, targets, key, click, tickLook, tick, borrow, giveBack, block, teach, msg, blankMsg, yemingLine, flipLine, journal, flipK, draw, drawOwed, sync, selOf };
})(window);

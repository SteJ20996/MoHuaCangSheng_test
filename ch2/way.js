// 第二章（v0.10.52）：紙背的瞬移（使用者：「第二章紙背我覺得可以做瞬移（空腔跳轉和類似於第一章的傳送點系統）功能」→「跟隨你的建議走」，docs/DAILY.md〈二百零三〉〈二百零四〉）。
// 根路（v0.10.9，back.js 的 openRoots）連的是地上點亮過的若木；這一份另加兩樣，連的東西都不一樣：
// 甲　明（以光為記，空腔跳轉）：〈天問〉「何闔而晦，何開而明？」（2026-11-27 對過維基文庫本）。在紙背半徑八格以上的空腔裡放一朵若華（不是種長明株的那一朵），
//     那片空腔就記成一處「明」；面向那朵若華按 E，跳到別處的明。力五，不要符紙；一塊紙最多八處；隔著還封著的骨縫過不去；若華摘了，那一處就不算了。
// 乙　網目（順著繩走）：〈用民〉「壹引其綱，萬目皆張」（同日對過）。繫上的維是后土那張網上的目：地縫（西北蹏通）與繫上的結之間，
//     面向結（或在地縫選「順著繩滑過去」）就順著繩滑到另一目。力五，不要符紙；繫上了才有；翻紙時繩繃著、剪斷以後繩沒了，都走不了。
// 網頁版（只到第一段，C.mode === 'first'）兩樣都沒有。
(function (root) {
  'use strict';
  const U = root.U, G = root.G, DB = G.DB, tr = root.tr;
  const T_ = (zh, en, ja) => tr(zh, en, ja);
  const $ = (id) => document.getElementById(id);
  const MING = { minR: 8, edge: 2, max: 8, sta: 5, show: 3 };   // 空腔半徑八格以上、離空腔邊兩格以內不算；一塊最多八處；跳一回力五；大地圖只標最近的三處
  const NET = { sta: 5 };
  const N8 = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  const st = (C) => C.st();
  const esc = (x) => String(x).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

  // ---------- 共用 ----------
  const STAND_FAR = 6;   // v0.10.79 standNear 最遠往外找幾格
  function standNear(C, x, y, rmax) {   // (x, y) 旁邊站得住的一格（不站在若華、結上，不站黑水）
    const B = C.back, E = C.backEnts, ok = (X, Y) => { const ch = B.get(X, Y), d = DB[ch]; return d && d.walk > 0 && ch !== '黑' && ch !== '華' && ch !== '結' && !(E && E.at(X, Y)); };
    const walk = (X, Y) => { const d = DB[B.get(X, Y)]; return !!d && d.walk > 0; };
    const step = (cx, cy, dx, dy) => walk(cx + dx, cy + dy) && (!(dx && dy) || (walk(cx + dx, cy) && walk(cx, cy + dy)));   // v0.10.84（檢查報告 12-01 ②）一步走不走得過：斜走照方向鍵的規矩（game.js 的 tryStep()），兩側都要走得過，不貼著壁角穿過去
    { const live = N8.map(() => true);   // 八個方向往外一格一格走（原本直接取第 q 格，隔著一格壁也取得到）
      for (let q = 1; q <= (rmax || 2); q++) for (let i = 0; i < 8; i++) { if (!live[i]) continue; const [dx, dy] = N8[i], px = x + dx * (q - 1), py = y + dy * (q - 1); if (!step(px, py, dx, dy)) { live[i] = false; continue; } if (ok(px + dx, py + dy)) return [px + dx, py + dy]; } }
    /* v0.10.79 八個方向都站不住（東南的結漲潮時四面都是黑水）：從那一格順著走得過的格往外走到六步（不隔著壁跳到別的洞），先找最近的乾地，沒有就站最近的黑水（走得慢，站得住） */
    const seen = new Set([x + ',' + y]); let ring = [[x, y]], wet = null;
    for (let q = 1; q <= STAND_FAR && ring.length; q++) {
      const nx = []; for (const [cx, cy] of ring) for (const [dx, dy] of N8) { const X = cx + dx, Y = cy + dy, k = X + ',' + Y; if (seen.has(k) || !step(cx, cy, dx, dy)) continue; seen.add(k); nx.push([X, Y]); }
      for (const [X, Y] of nx) { if (ok(X, Y)) return [X, Y]; if (!wet && B.get(X, Y) === '黑' && !(E && E.at(X, Y))) wet = [X, Y]; }
      ring = nx;
    }
    return wet;
  }
  function blockText(C, g) {   // 照根路（game.js 的 gateBlock）擋魔王戰、試煉、水裡、船上；不查符紙、飽（這兩樣不要符紙，力另外算）
    const p = g.player;
    if (C.flipping && C.flipping()) return T_('紙在翻，騰不出空來。', 'The paper is turning; there is no time for that now.', '紙が翻りかけていて、それどころではない。');
    if (p.fight && !p.fight.away) return T_('正打著，走不開。', 'You’re in a fight; you can’t leave.', '戦っている最中で、離れられない。');
    if (p.trial) return T_('試煉中，走不開。', 'You can’t leave during a trial.', '試練の最中は離れられない。');
    if (p.swimming) return T_('人在水裡，走不了。', 'You can’t go from the water.', '水の中からは行けない。');
    if (p.sailing) return T_('在船上走不了，先上岸。', 'You can’t go from a boat; get ashore first.', '船の上からは行けない。まず岸に上がろう。');
    return '';
  }
  function jump(C, g, at, word, msg) {   // 跟根路一樣把人挪過去
    const p = g.player;
    p.x = p.rx = p.fromX = at[0]; p.y = p.ry = p.fromY = at[1]; p.moveT = 0; p.leg = null; if (g.stopWalk) g.stopWalk(); g.keys.clear();
    const R = g.renderer; if (R) { R.camInit = false; R.lastMobile = []; }
    g.fx.push({ type: 'float', x: at[0], y: at[1] - 0.5, text: word, color: '#d6ae79', t: 0, dur: 1.2 }); if (root.SFX && SFX.learn) SFX.learn();
    g.message(msg); g.barSig = ''; if (g.save) g.save();
  }
  function showPanel(C, g, note, html, bind) {   // 借根路那一面（#tele）；面板的字不經 game.js 的說話、提示，要自己過假名（識破以前后土寫成土正）
    const M = (x) => (C.mask ? C.mask(x) : x);
    $('tele-note').textContent = M(note); $('tele-list').innerHTML = M(html); bind($('tele-list'));
    g.teleOpen = true; $('tele').classList.remove('hidden'); g.keys.clear(); g.action = null; if (g.stopWalk) g.stopWalk();
  }
  function landmark(C, x, y) {   // 這一處在什麼旁邊：塊尖的大廳、四角的結、地縫
    const B = C.back, P = B && B.P;
    if (P && P.lairs) for (const L of P.lairs) if (Math.hypot(x - L[0], y - L[1]) <= 40) return T_('塊尖的大廳旁', 'by the hall at the tip', '先の大広間のそば');
    for (const k of (B && B.knots) || []) if (Math.hypot(x - k.x, y - k.y) <= 30) return T_(k.dir + k.name + '之維旁', 'by the ' + k.en + ' cord', k.jaDir + 'の' + k.ja + 'の維のそば');
    const o = C.riftO && C.riftO(); if (o && Math.hypot(x - o.x, y - o.y) <= 30) return T_('地縫旁', 'by the rift', '裂け目のそば');
    return '';
  }

  // ---------- 甲　明 ----------
  function caveAt(C, x, y) {   // 這一格在哪一塊的哪一個大空腔裡（半徑八格以上、離空腔邊兩格以上）
    const B = C.back, P = B && B.P; if (!P || !P.zones) return null;
    const k = B.plateAt(x, y), Z = P.zones[k]; if (!Z) return null;
    let best = null, bd = Infinity;
    Z.caves.forEach((c, i) => { if (c.r < MING.minR) return; const d = Math.hypot(x - c.x, y - c.y); if (d <= c.r - MING.edge && d < bd) { bd = d; best = { k, i, c }; } });
    return best;
  }
  const valid = (C, m) => !!C.back && C.back.get(m.x, m.y) === '華';
  function marks(C) { const s = st(C); if (s.ming) s.ming = s.ming.filter((m) => valid(C, m)); return s.ming || []; }   // 若華摘了、被蓋了，那一處就不算
  function mingAt(C, x, y) { if (C.mode === 'first') return null; return marks(C).find((m) => m.x === x && m.y === y) || null; }
  function mark(C, g, x, y) {   // back.js 的 place() 放下若華（不是種長明株）以後問這裡：落在大空腔裡就記成一處明；回 true 表示話已經說了
    if (C.mode === 'first') return false;
    const cv = caveAt(C, x, y); if (!cv) return false;
    const s = st(C), L = marks(C), nm = C.plateName ? C.plateName(cv.k) : '';
    if (L.some((m) => m.k === cv.k && m.i === cv.i)) { g.message(T_('若華放下了。這片空腔已經是一處「明」了。', 'The Ruo flower is set down. This hollow is already a light-mark.', '若華を置いた。この空洞はもう「明」になっている。')); return true; }
    const n = L.filter((m) => m.k === cv.k).length;
    if (n >= MING.max) { { const R = C.huaReach ? C.huaReach() : T_('兩格半', 'two and a half tiles', '二マス半'); g.message(T_('若華放下了，照著' + R + '。' + nm + '已經記了八處「明」；摘掉一處的若華，才記得下新的。', 'The Ruo flower is set down and lights ' + R + '. ' + nm + ' already has eight light-marks; pick the flower at one of them before you can mark a new one.', '若華を置いた。' + R + 'を照らす。' + nm + 'にはもう「明」が八つある。どれか一つの若華を摘めば、新しく記せる。')); } return true; }
    s.ming = L; L.push({ x, y, k: cv.k, i: cv.i, day: g.day() });
    g.fx.push({ type: 'float', x, y: y - 0.6, text: T_('明', 'light-mark', '明'), color: '#fbe7a6', t: 0, dur: 1.4 });
    if (!s.mingTip) { s.mingTip = 1; g.toast(T_('明', 'A light-mark', '明'), T_('〈天問〉：「何闔而晦，何開而明？」若華落在這片空腔的中間，把它照成了一處「明」。面向這朵若華按 E，就跳得到你在紙背別的空腔裡記下的明：力五，不要符紙；一塊紙最多記八處；若華摘了，這一處就不算了。', '“What closes, and it grows dark? What opens, and it grows light?” (Tianwen). The Ruo flower set in the middle of this hollow has lit it into a light-mark. Face the flower and press E to jump to any other light-mark you have set in a hollow on the back of the paper: 5 stamina, no talisman paper; at most eight on each plate; pick the flower and the mark is gone.', '〈天問〉「何をか闔ぢて晦く、何をか開きて明るき」。空洞の真ん中に置いた若華が、ここを「明」に照らした。この若華に向いて E を押せば、紙の裏のほかの空洞に記した明へ跳べる。力五、符紙はいらない。一枚の紙に八つまで。若華を摘めば、そこはもう数えない。'), 13000, { k: 'meet', at: { x, y } }); }
    else g.message(T_('若華照亮了這片空腔，記成一處「明」（' + nm + '第 ' + (n + 1) + '／' + MING.max + ' 處）。', 'The Ruo flower lights up this hollow: a light-mark (' + nm + ', ' + (n + 1) + ' of ' + MING.max + ').', '若華がこの空洞を照らし、「明」として記した（' + nm + '、' + (n + 1) + '／' + MING.max + '）。'));
    return true;
  }
  function openMing(C, g, x, y) {   // 面向一處明的若華按 E：跳到別處的明，或摘下這朵若華
    const p = g.player, L = marks(C), here = L.find((m) => m.x === x && m.y === y); if (!here) return false;
    const rows = L.filter((m) => m !== here).map((m) => ({ m, idx: L.indexOf(m), d: Math.hypot(m.x - p.x, m.y - p.y), sealed: !C.plateOpen({ x: m.x, y: m.y }) })).sort((a, b) => (a.sealed ? 1 : 0) - (b.sealed ? 1 : 0) || a.d - b.d);
    const block = blockText(C, g);
    const note = block || T_('〈天問〉：「何闔而晦，何開而明？」你在紙背空腔裡放下的若華，都是一處「明」，彼此照得見。跳過去：力五，不要符紙（力 ' + Math.round(p.sta) + '）。', '“What closes, and it grows dark? What opens, and it grows light?” Every Ruo flower you have set in a hollow on the back of the paper is a light-mark, and each can see the others. Jump to one: 5 stamina, no talisman paper (stamina ' + Math.round(p.sta) + ').', '〈天問〉「何をか闔ぢて晦く、何をか開きて明るき」。紙の裏の空洞に置いた若華は、みな「明」で、互いに照らし合う。跳ぶ：力五、符紙はいらない（力 ' + Math.round(p.sta) + '）。');
    const html = (rows.length ? rows.map((r) => { const nm = C.plateName ? C.plateName(r.m.k) : '', lm = landmark(C, r.m.x, r.m.y); return '<button data-m="' + r.idx + '"' + (block || r.sealed ? ' disabled' : '') + '><span class="ch">' + esc(nm + (lm ? T_('・', ' · ', '・') + lm : '')) + '</span> <small>' + (r.sealed ? esc(T_('隔著骨縫：' + nm + '還封著', 'across the bone seam: ' + nm + ' is still sealed', '骨の縫い目の向こう：' + nm + 'はまだ閉じている')) : esc(C.whereText(r.m.x, r.m.y))) + '</small></button>'; }).join('')
      : '<p class="dim">' + T_('別處還沒有「明」：在別的大空腔中間放一朵若華，就多一處。', 'There is no other light-mark yet: set a Ruo flower in the middle of another large hollow to make one.', 'ほかにまだ「明」がない。別の大きな空洞の真ん中に若華を置けば、一つ増える。') + '</p>')
      + '<button data-pick="1"><span class="ch">' + T_('摘下這朵若華', 'Pick this Ruo flower', 'この若華を摘む') + '</span> <small>' + T_('這一處就不算了', 'this light-mark will be gone', 'この明はなくなる') + '</small></button>';
    showPanel(C, g, note, html, (el) => {
      el.querySelectorAll('button[data-m]').forEach((b) => b.addEventListener('click', () => goMing(C, g, +b.dataset.m)));
      const pk = el.querySelector('button[data-pick]'); if (pk) pk.addEventListener('click', () => { if (g.closeTele) g.closeTele(); C.pickHua(x, y); marks(C); });
    });
    return true;
  }
  function goMing(C, g, idx) {
    const p = g.player, m = (st(C).ming || [])[idx];
    if (!m || !valid(C, m)) { marks(C); g.message(T_('那一處的若華已經不在了，那片空腔又黑了。', 'The Ruo flower there is gone; that hollow has gone dark again.', 'そこの若華はもうない。あの空洞はまた暗くなった。')); if (root.SFX) SFX.fail(); return; }
    if (!C.plateOpen({ x: m.x, y: m.y })) { g.message(T_('那一處在骨縫另一頭，' + C.plateName(m.k) + '還封著，跳不過去。', 'That light-mark is across the bone seam; ' + C.plateName(m.k) + ' is still sealed.', 'その明は骨の縫い目の向こうで、' + C.plateName(m.k) + 'はまだ閉じている。跳べない。')); if (root.SFX) SFX.fail(); return; }
    const block = blockText(C, g); if (block) { g.message(block); if (root.SFX) SFX.fail(); return; }
    if (!g.test && p.sta < MING.sta) { g.message(T_('力氣不夠，跳不過去（要力五）。', 'Not enough stamina to make the jump (it takes 5).', '力が足りず、跳べない（力五が要る）。')); if (root.SFX) SFX.fail(); return; }
    const at = standNear(C, m.x, m.y, 3); if (!at) { g.message(T_('那朵若華旁邊站不住人。', 'There’s nowhere to stand beside that Ruo flower.', 'その若華のそばに立つ場所がない。')); return; }
    if (g.closeTele) g.closeTele();
    if (!g.test) p.sta = Math.max(0, U.r4(p.sta - MING.sta));
    st(C).mingUsed = (st(C).mingUsed || 0) + 1;
    jump(C, g, at, T_('明', 'light-mark', '明'), T_('若華一亮，你已經站在另一片空腔裡：' + C.plateName(m.k) + (landmark(C, m.x, m.y) ? '，' + landmark(C, m.x, m.y) : '') + '。', 'The Ruo flower flares, and you are standing in another hollow: ' + C.plateName(m.k) + (landmark(C, m.x, m.y) ? ', ' + landmark(C, m.x, m.y) : '') + '.', '若華がひときわ明るくなり、気づけば別の空洞に立っていた：' + C.plateName(m.k) + (landmark(C, m.x, m.y) ? '、' + landmark(C, m.x, m.y) : '') + '。'));
  }

  // ---------- 乙　網目 ----------
  function netOn(C) { const s = st(C); return C.mode !== 'first' && !!s.nw && !(s.end && s.end.kind === 'duan'); }   // 西北繫上了才有網；剪斷以後繩沒了
  function nodes(C) {   // 網上的目：地縫（西北蹏通）與繫上的結
    const s = st(C), B = C.back, kn = s.knots || {}, out = [];
    if (!netOn(C)) return out;
    const o = C.riftO && C.riftO(); if (o) out.push({ id: 'NW', x: o.x, y: o.y, name: T_('地縫（西北蹏通）', 'the rift (Passing Hooves, northwest)', '裂け目（北西の蹏通）') });
    for (const k of (B && B.knots) || []) if (kn[k.id]) out.push({ id: k.id, x: k.x, y: k.y, name: T_(k.dir + k.name + '之維', 'the ' + k.en + ' cord (' + k.enDir + ')', k.jaDir + 'の' + k.ja + 'の維') });
    return out;
  }
  function openNet(C, g, fromId) {   // 面向繫上的結按 E（或在地縫選「順著繩滑過去」）
    if (!netOn(C)) return false;
    const N = nodes(C), here = N.find((n) => n.id === fromId); if (!here) return false;
    const s = st(C), p = g.player, others = N.filter((n) => n !== here);
    if (C.flipping && C.flipping()) { g.message(T_('四股繩都繃得緊緊的，滑不過去。', 'All four strands are drawn taut; you can’t slide along them.', '四本の縄がぴんと張りつめていて、伝っていけない。')); return true; }
    if (!others.length) { g.message(T_('繩從這裡往紙的四角去，可是別的維還沒繫上，沒有別的目可去。', 'The cord runs from here toward the corners of the paper, but no other cord is tied yet; there is nowhere else on the net to go.', '縄はここから紙の四隅へ延びているが、ほかの維がまだ結ばれておらず、行ける目がない。')); return true; }
    const block = blockText(C, g);
    const note = block || T_('〈用民〉：「壹引其綱，萬目皆張。」繫上的維是后土那張網上的目，順著繩滑過去就到。力五，不要符紙（力 ' + Math.round(p.sta) + '）。', '“Pull the headrope once and all the meshes open” (Lüshi Chunqiu, Using the People). Each cord you have tied is a mesh of Houtu’s net; slide along the rope and you are there. 5 stamina, no talisman paper (stamina ' + Math.round(p.sta) + ').', '〈用民〉「壹たび其の綱を引けば、万目皆張る」。結んだ維は后土の網の目だ。縄を伝って滑れば着く。力五、符紙はいらない（力 ' + Math.round(p.sta) + '）。');
    const html = others.map((n) => '<button data-n="' + esc(n.id) + '"' + (block ? ' disabled' : '') + '><span class="ch">' + esc(n.name) + '</span> <small>' + esc(C.whereText(n.x, n.y)) + '</small></button>').join('');
    showPanel(C, g, note, html, (el) => el.querySelectorAll('button[data-n]').forEach((b) => b.addEventListener('click', () => goNet(C, g, b.dataset.n))));
    if (!s.netTip) { s.netTip = 1; g.toast(T_('網目', 'The net', '網目'), T_('繫上的維都通到后土手上那張網：地縫是一目，每一個繫上的結是一目。面向結按 E，或在地縫選「順著繩滑過去」，就順著繩滑到另一目。', 'Every cord you tie runs into the net in Houtu’s hands: the rift is one mesh, and each tied knot is another. Face a knot and press E, or choose “Slide along the rope” at the rift, to slide along the rope to another mesh.', '結んだ維はみな、后土の手の網に通じている。裂け目が一つの目、結んだ結び目がそれぞれ一つの目だ。結び目に向いて E、または裂け目で「縄を伝って滑る」を選べば、縄を伝ってほかの目へ滑っていける。'), 11000, { k: 'event', seal: '網' }); }
    return true;
  }
  function goNet(C, g, id) {
    const p = g.player, n = nodes(C).find((o) => o.id === id); if (!n) return;
    if (C.flipping && C.flipping()) { g.message(T_('四股繩都繃得緊緊的，滑不過去。', 'All four strands are drawn taut; you can’t slide along them.', '四本の縄がぴんと張りつめていて、伝っていけない。')); return; }
    const block = blockText(C, g); if (block) { g.message(block); if (root.SFX) SFX.fail(); return; }
    if (!g.test && p.sta < NET.sta) { g.message(T_('力氣不夠，滑不過去（要力五）。', 'Not enough stamina to slide along the rope (it takes 5).', '力が足りず、滑っていけない（力五が要る）。')); if (root.SFX) SFX.fail(); return; }
    const at = id === 'NW' ? (C.landing && C.landing('back')) : standNear(C, n.x, n.y, 3);
    if (!at) { g.message(T_('那一目旁邊站不住人。', 'There’s nowhere to stand at that mesh.', 'その目のそばに立つ場所がない。')); return; }
    if (g.closeTele) g.closeTele();
    if (!g.test) p.sta = Math.max(0, U.r4(p.sta - NET.sta));
    st(C).netUsed = (st(C).netUsed || 0) + 1;
    jump(C, g, at, T_('網目', 'the net', '網目'), T_('你抓著繩一路滑過去，到了' + n.name + '。', 'You take hold of the rope and slide all the way along it to ' + n.name + '.', '縄をつかんで滑っていき、' + n.name + 'に着いた。'));
  }

  // ---------- 大地圖、建議下一步 ----------
  function places(C, g) {   // back.js 的 guidePlaces() 問這裡：最近的三處明
    const p = g.player; return marks(C).slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, MING.show).map((m, i) => ({ id: 'yd-ming' + i, back: true, name: T_('明（你放的若華）', 'Light-mark (your Ruo flower)', '明（置いた若華）'), x: m.x, y: m.y, r: 3 }));
  }
  function steps(C, g, add) {   // back.js 的 nextSteps() 問這裡：還沒用過的時候提一句
    const s = st(C); if (C.mode === 'first' || s.end || (C.flipping && C.flipping())) return;
    if (!s.mingTip && g.count('華') > 0 && s.root1) add({ id: 'ch2-ming', help: '明與網目', cat: 'side', w: 15,
      t: T_('在大空腔裡放一朵若華，記成一處「明」', 'Set a Ruo flower in a large hollow to make a light-mark', '大きな空洞に若華を置いて「明」にする'),
      d: T_('紙背半徑八格以上的空腔，中間放一朵若華（拿著面向空地按 F），那片空腔就記成一處「明」；面向那朵若華按 E，跳得到別處的明。力五，不要符紙；一塊紙最多八處。大廳旁、常去採集的地方，各放一朵最省腳程。', 'In a hollow on the back of the paper at least eight tiles across, set a Ruo flower in the middle (hold it, face open ground, press F) and the hollow becomes a light-mark; face that flower and press E to jump to any other light-mark. 5 stamina, no talisman paper; up to eight on each plate. One by a hall and one where you gather most saves the most walking.', '紙の裏の半径八マス以上の空洞の真ん中に若華を置けば（持って空き地に向いて F）、そこが「明」になる。その若華に向いて E を押せば、ほかの明へ跳べる。力五、符紙はいらない。一枚の紙に八つまで。大広間のそば、よく採集する場所に一つずつ置けば、いちばん歩かずにすむ。') });
    if (!s.netUsed && nodes(C).length >= 2) add({ id: 'ch2-net', help: '明與網目', cat: 'side', w: 16,
      t: T_('順著繩走', 'Slide along the rope', '縄を伝って行く'),
      d: T_('繫上的結和地縫彼此相通：面向結按 E，或在地縫選「順著繩滑過去」，就滑到另一個結或地縫。力五，不要符紙；翻紙的時候繩繃著，走不了。', 'Tied knots and the rift are joined: face a knot and press E, or choose “Slide along the rope” at the rift, to slide to another knot or the rift. 5 stamina, no talisman paper; while the paper is turning the ropes are taut and you can’t.', '結んだ結び目と裂け目はつながっている。結び目に向いて E、または裂け目で「縄を伝って滑る」を選べば、ほかの結び目か裂け目へ滑っていける。力五、符紙はいらない。紙が翻るあいだは縄が張っていて使えない。') });
  }

  root.CH2_WAY = { MING, NET, caveAt, marks, mingAt, mark, openMing, goMing, netOn, nodes, openNet, goNet, places, steps, standNear };
})(typeof window !== 'undefined' ? window : globalThis);

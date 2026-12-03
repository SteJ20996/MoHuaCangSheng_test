// 第二章（v0.10.33）：帶路（docs/DAILY.md〈一百八十四〉；使用者選「甲」：兩段帶路，帶完第一階段就放手）。
// 一、黃獸引路：頭一回下紙背，右邊那隻黃獸說「跟我來」，沿著共工鑽過的地道走在前頭，到最近的若木根門前停住（土伯守著門，牠過不去）。
//     你落後六格以上牠就停下來等；走開去採東西也行，回來再跟；跟牠說一聲（按 E）就不帶了。路上停兩回說話：黑水洗得掉血手印、土伯直線衝撞；到了說若華。
// 二、后土帶第一條維：后土說完四維，多一句「先去東北，我帶你去」（v0.10.33 是最近的一角；v0.10.35 使用者定先帶東北，照四維的順序）。他帶你走一趟根路（不要符紙），到離那個結最近的若木根下，
//     再走在前頭到結的十八格外停住，說要幾束麻、守結的土伯怎麼引開；繫上了他說「另外兩角，你自己去」，問要不要送你回根下。
// 兩段都隨時可以不跟：引路的在原地等，「下一步」面板寫「回去跟著黃獸」或「自己走也行」。網頁版（ch2Mode first）只有第一段。
// 存檔只記 p.ch2.guide = { y: { st, i, said }, h: { st, i, said, k, from } }；路是照紙背算出來的（同一個種子同一條），讀檔時再算一次。
(function (root) {
  'use strict';
  const U = root.U, G = root.G, DB = G.DB, tr = root.tr;
  const T_ = (zh, en, ja) => tr(zh, en, ja);

  // ---------- 數 ----------
  const GUIDE = {
    wait: 6,          // 落後幾格就停下來等（切比雪夫距離）
    step: 0.19,       // 平地一格幾息：跟人走路差不多（game.js：0.17／走得快慢／陸上慢一成）；斜著一格 ×1.3、照那一格走得快慢除
    mud: 2.86,        // 淖：人踩進去慢六成五（game.js 的 MUD_SLOW 0.35），找路時當成三格遠，盡量貼著地道邊走
    stopRoot: 16,     // 黃獸在若木十六格外停：守門的土伯站在根下的洞外一格半（約六格），看得見燈的是十格
    stopKnot: 18,     // 后土在結的十八格外停：守結的土伯在結外七格半
    stops: [0.3, 0.65],   // 黃獸路上兩回停下來說話（走了幾成）
    margin: 40,       // 找路時框子往外多幾格
    maxNodes: 600000, // 找路最多看幾格（找不到就不帶）
    respawn: 40,      // 人回到幾格內，引路的再出來（紙背的生靈不進存檔、走遠了會收掉）
    leave: 10,        // 帶完了，離人幾格外就收掉（回地縫、回根下）
    glow: 2.6,        // 帶路的身上那一點光多大（格）：轉過地道的彎也看得見牠，前頭幾格路也亮
  };
  const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  // v0.10.34 退避三舍（使用者定）：跟著引路人走（黃獸、后土正在帶，你在牠十二格內），會主動傷人的生靈十格內往外退、十到十六格停住不過來，
  // 不撲、不衝、不纏、不嘯、不蛀。你先打牠的，挨著還是會還手。后土停在結前看你繫的那一段不護（「守結的土伯連我也不讓」）。
  const SHIELD = { near: 12, r: 10, hold: 16 };
  const AGGRO = ['土伯', '玄豹', '玄虎', '玄蛇', '蠹'];   // 紙背會主動傷人的：撲咬、衝撞、纏、嘯、蛀

  const cost = (ch, diag) => { const d = DB[ch], wk = d && d.walk > 0 ? Math.min(1, d.walk) : 0.6; return (1 / wk) * (diag ? 1.3 : 1) * (ch === '淖' ? GUIDE.mud : 1); };   // 走一格要幾個平地格的時間
  // ---------- 找路（A*，八方向；斜著不能夾在兩個牆角中間，跟 entities.js 的 cornerShut 一樣） ----------
  function findPath(C, type, from, goalOk, hx, hy, stop) {
    const B = C.back, E = C.backEnts;
    const x0 = Math.min(from[0], hx) - GUIDE.margin, y0 = Math.min(from[1], hy) - GUIDE.margin;
    const W = Math.max(from[0], hx) + GUIDE.margin - x0 + 1, H = Math.max(from[1], hy) + GUIDE.margin - y0 + 1, N = W * H;
    const walk = new Int8Array(N);   // 0 沒看過、1 走得、2 走不得
    const ok = (x, y) => { if (x < x0 || y < y0 || x >= x0 + W || y >= y0 + H) return false; const i = (y - y0) * W + (x - x0); if (!walk[i]) walk[i] = E.canStand(type, x, y, true) ? 1 : 2; return walk[i] === 1; };
    const solid = (x, y) => { const d = DB[B.get(x, y)]; return !(d && d.walk > 0) && !(d && d.kind === 'water'); };
    const gs = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    const heap = [], push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k) { const q = (k - 1) >> 1; if (heap[q][0] <= heap[k][0]) break; [heap[q], heap[k]] = [heap[k], heap[q]]; k = q; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let m = k; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const h = (x, y) => Math.max(0, Math.max(Math.abs(x - hx), Math.abs(y - hy)) - stop);
    const s0 = (from[1] - y0) * W + (from[0] - x0); gs[s0] = 0; push(h(from[0], from[1]), s0);
    let seen = 0, end = -1;
    while (heap.length) {
      const [, i] = pop(); if (done[i]) continue; done[i] = 1;
      const x = x0 + (i % W), y = y0 + ((i / W) | 0);
      if (goalOk(x, y)) { end = i; break; }
      if (++seen > GUIDE.maxNodes) break;
      for (const [dx, dy] of N8) {
        const nx = x + dx, ny = y + dy; if (!ok(nx, ny)) continue;
        if (dx && dy && solid(x + dx, y) && solid(x, y + dy)) continue;
        const j = (ny - y0) * W + (nx - x0); if (done[j]) continue;
        const c = gs[i] + cost(B.get(nx, ny), dx && dy);
        if (c < gs[j]) { gs[j] = c; prev[j] = i; push(c + h(nx, ny), j); }
      }
    }
    if (end < 0) return null;
    const out = []; for (let i = end; i >= 0; i = prev[i]) out.push([x0 + (i % W), y0 + ((i / W) | 0)]);
    return out.reverse();
  }

  // ---------- 狀態 ----------
  const gst = (C) => { const s = C.st(); if (!s.guide || typeof s.guide !== 'object') s.guide = {}; return s.guide; };
  const nearestGate = (C, x, y) => (C.back.gates || []).slice().sort((u, v) => Math.hypot(u.x - x, u.y - y) - Math.hypot(v.x - x, v.y - y))[0] || null;
  const knotOf = (C, id) => id === 'NW' ? (C.nwKnot ? C.nwKnot() : null) : (C.back.knots || []).find(k => k.id === id) || null;   // v0.10.39 西北蹏通在地縫正中
  const paths = new WeakMap();   // C → { y: {sig, P}, h: {sig, P} }

  function yellowFrom(C) { const c = C.yellowCells(); return c[1] || c[0] || null; }
  // 黃獸那一條：從右邊那隻蹲的地方，到離地縫最近的那棵若木（地道本來就從地縫接到最近的三棵）十六格外
  function yellowPath(C) {
    const from = yellowFrom(C), a = C.crack(); if (!from || !a) return null;
    const gt = nearestGate(C, a[0] + 1, a[1] + 1); if (!gt) return null;
    return { gt, P: findPath(C, '黃獸', from, (x, y) => Math.hypot(x - gt.x, y - gt.y) <= GUIDE.stopRoot, gt.x, gt.y, GUIDE.stopRoot) };
  }
  // 后土那一條：從那個結最近的若木根下，到結的十八格外
  function houtuPath(C, st) {
    const k = knotOf(C, st.k); if (!k || !Array.isArray(st.from)) return null;
    return { k, P: findPath(C, '后土', st.from, (x, y) => Math.hypot(x - k.x, y - k.y) <= GUIDE.stopKnot, k.x, k.y, GUIDE.stopKnot) };
  }
  function pathFor(C, key) {
    const gs = gst(C), st = gs[key]; if (!st || !C.back) return null;
    let m = paths.get(C); if (!m) { m = {}; paths.set(C, m); }
    const sig = key === 'y' ? 'y:' + (C.crack() || []).join(',') : 'h:' + st.k + ':' + (st.from || []).join(',');
    if (m[key] && m[key].sig === sig && m[key].back === C.back) return m[key].P;
    const r = key === 'y' ? yellowPath(C) : houtuPath(C, st);
    m[key] = { sig, back: C.back, P: r && r.P && r.P.length >= 2 ? r.P : null };
    return m[key].P;
  }
  const busy = (C, key) => { const st = gst(C)[key]; return !!st && (st.st === 'go' || st.st === 'wait'); };
  const guideEnt = (C, key) => C.backEnts && C.backEnts.list.find(e => e.guide === key);

  // ---------- 一、黃獸 ----------
  function offerYellow(C, g) {
    const gs = gst(C); gs.y = gs.y || { st: 'offer' };
    g.talk(T_('黃獸', 'Yellow Beast', '黄獣'), [
      T_('「頭一回下來的，十個有九個在黑裡繞圈。」右邊那隻站起來，抖了抖身上淡金的光。「最近的若木根下有光，我帶你去。」', '“Of those who come down for the first time, nine in ten go round in circles in the dark.” The one on the right stands and shakes the pale gold light from its coat. “There is light under the nearest Ruomu root. I’ll take you there.”', '「初めて下りてきた者は、十人のうち九人が闇の中をぐるぐる回る」右の一頭が立ち上がり、身についた淡い金の光をふるい落とした。「いちばん近い若木の根の下に光がある。連れていってやろう」'),
      T_('「跟緊一點。你走開去採東西也行，我在原地等你；不想跟了，說一聲就是。」', '“Keep close. If you wander off to gather something, that’s fine; I’ll wait where I am. If you’d rather not follow, just say so.”', '「離れるなよ。何か採りに寄り道してもいい、その場で待っている。ついて来たくなければ、そう言えばいい」'),
    ], [{ label: T_('跟牠走', 'Follow it', 'ついて行く'), fn: () => startYellow(C, g) }, { label: T_('我自己走', 'I’ll find my own way', '自分で行く'), fn: () => declineYellow(C, g) }], { voice: '黃獸右' });   // v0.10.43 低語：右邊那隻開口
  }
  function startYellow(C, g) {
    const gs = gst(C); gs.y = { st: 'go', i: 0, said: {} };
    const P = pathFor(C, 'y');
    if (!P) { gs.y.st = 'no'; g.message(T_('黃獸望著黑裡看了很久，搖了搖頭：「這一頭塌了，我帶不過去。你自己找吧。」', 'The yellow beast stares into the dark a long while, then shakes its head. “It’s caved in that way; I can’t get you through. You’ll have to find it yourself.”', '黄獣は闇をしばらく見つめ、首を振った。「あっちは崩れていて、連れていけない。自分で探してくれ」')); return false; }
    const old = C.backEnts.list.find(e => e.type === '黃獸' && !e.guide && e.x === P[0][0] && e.y === P[0][1]); if (old) C.backEnts.remove(old);   // 右邊那隻站起來，就是牠
    spawn(C, 'y');
    g.message(T_('黃獸走在前頭，身上那點淡金的光在黑裡一晃一晃。', 'The yellow beast goes ahead, the bit of pale gold light on its coat swaying in the dark.', '黄獣が先に立って歩く。身についた淡い金の光が、闇の中でゆらゆら揺れる。'));
    if (g.save) g.save();
    return true;
  }
  function declineYellow(C, g) {
    const gs = gst(C); gs.y = { st: 'no' };
    g.message(T_('「也好。想要我帶路，回地縫邊跟我說一聲。」', '“As you like. If you want me to lead the way, come back to the rift and say so.”', '「それもいい。案内してほしくなったら、裂け目のそばへ戻って声をかけてくれ」'));
  }
  // 路上停下來說話（走了三成、六成五）；到了根門前說若華、說牠過不去
  function yellowSay(C, g, n) {
    const calm = C.calm();
    const L = n === 0 ? [
      T_('「記著黑水。」黃獸回頭說。「土伯手上有血，抹到你身上，你走到哪牠都知道。站進黑水就洗掉了——地縫東南邊就有一窪。土伯不進黑水。」', '“Remember the black water,” the yellow beast says over its shoulder. “There’s blood on a Tubo’s hands. If it gets on you, it knows where you are wherever you go. Stand in black water and it washes off — there’s a pool just southeast of the rift. The Tubo don’t go into black water.”', '「黒水を覚えておけ」黄獣が振り返って言う。「土伯の手には血がついている。なすりつけられたら、どこへ行っても居場所を知られる。黒水に入れば洗い落とせる——裂け目の南東にひと溜まりある。土伯は黒水に入らない」'),
    ] : n === 1 ? [
      calm ? T_('「快到了。」牠壓低了聲音。「前頭的土伯九屈、三隻眼不睡。牠只守著門，不追人；你不惹牠，牠不動你。」', '“Nearly there,” it says, lowering its voice. “The Tubo ahead has nine coils and three eyes that never sleep. It only keeps the gate and won’t chase you; leave it be and it leaves you be.”', '「もうすぐだ」黄獣は声を落とした。「この先の土伯は身が九つに屈し、三つの眼は眠らない。門を守るだけで、人を追わない。手を出さなければ、向こうも手を出さない」')
        : T_('「快到了。」牠壓低了聲音。「前頭的土伯九屈、三隻眼不睡，追著光走。牠追得越久跑得越快，〈招魂〉說『逐人駓駓』——別讓牠一路追著，躲到屋裡或若木的根下。」', '“Nearly there,” it says, lowering its voice. “The Tubo ahead has nine coils and three eyes that never sleep, and it follows light. The longer it chases, the faster it runs — ‘it chases men, swift, swift’, says the Summons of the Soul. Don’t let it chase you far; get indoors or under a Ruomu root.”', '「もうすぐだ」黄獣は声を落とした。「この先の土伯は身が九つに屈し、三つの眼は眠らず、光を追う。追うほど速くなる。〈招魂〉に『人を逐ふこと駓駓たり』とある——追われ続けるな。屋内か若木の根の下へ逃げろ」'),
    ] : [
      T_('「看那團光。」黃獸朝前頭努了努嘴。「根梢開的是若華，自己亮著；若華底下，土伯不進去。」', '“See that glow?” The yellow beast juts its chin ahead. “Those are Ruo flowers on the root tips; they shine on their own. Under the Ruo flowers, no Tubo comes.”', '「あの光が見えるか」黄獣が前方へ顎をしゃくった。「根の先に咲いているのは若華、自ら光っている。若華の下には土伯は入ってこない」'),
      T_('「土伯守著門，我過不去。門，要你自己過。」牠轉過身。「我回地縫去了。」', '“A Tubo keeps the gate, and I can’t pass it. The gate you must get through yourself.” It turns round. “I’m going back to the rift.”', '「門は土伯が守っていて、わたしは通れない。門は自分で抜けろ」黄獣は向きを変えた。「裂け目へ戻る」'),
    ];
    const P = pathFor(C, 'y'), end = P && P[P.length - 1], gt = end && C.back && C.back.rootAt(end[0], end[1]), pool = C.poolAt && C.poolAt();   // v0.10.42 D 指給你看：黑水、土伯、若華
    const tb = n === 1 && end && C.backEnts ? C.backEnts.list.filter(e => e.type === '土伯' && U.cheb(e.x, e.y, end[0], end[1]) <= 24).sort((u, v) => U.cheb(u.x, u.y, end[0], end[1]) - U.cheb(v.x, v.y, end[0], end[1]))[0] : null;
    const pts = n === 0 && pool ? [{ x: pool[0], y: pool[1], label: T_('黑水', 'black water', '黒水') }] : tb ? [{ x: tb.x, y: tb.y, label: T_('土伯', 'Tubo', '土伯') }] : n === 2 && gt ? [{ x: gt.x, y: gt.y - 1, label: T_('若華', 'Ruo flowers', '若華') }] : null;
    g.talk(T_('黃獸', 'Yellow Beast', '黄獣'), L, [{ label: T_('知道了', 'I see', 'わかった') }], pts ? { points: pts } : undefined);
  }

  // ---------- 二、后土 ----------
  const KNOT_HEMP = 6;
  function knotWords(k) { return { zh: k.dir + '的' + k.name + '之維', en: 'the ' + k.en + ' cord in the ' + k.enDir, ja: k.jaDir + 'の' + k.ja + 'の維' }; }
  const KNOT_ORDER = ['NW', 'NE', 'SE', 'SW'];   // v0.10.39 使用者定（〈一百九十〉）：西北、東北、東南、西南——斗柄從立冬起算的一年；只帶走得到的那一角（別塊要等關開）
  function nearestKnot(C) { const left = (C.canTieNW && C.canTieNW() && C.nwKnot ? [C.nwKnot()] : []).concat((C.untied ? C.untied() : []).filter(k => !C.plateOpen || C.plateOpen(k))).filter(Boolean); return KNOT_ORDER.map(id => left.find(k => k.id === id)).find(Boolean) || left[0] || null; }
  function canOfferHoutu(C) {
    if (API.off) return false;
    const s = C.st(); if (C.mode === 'first' || s.end || C.flipping() || s.nw || Object.keys(s.knots || {}).length) return false;
    const h = gst(C).h; return !h || h.st === 'later' || h.st === 'no';
  }
  function offerHoutu(C, g, after) {
    const k = nearestKnot(C); if (!k) return false;
    const hemp = k.id === 'NW' ? 0 : (k.hemp || KNOT_HEMP), have = g.count('麻'), kw = knotWords(k), gs = gst(C);
    if (k.id === 'NW') {   // v0.10.39 西北最先：用的是手上那截地維，不要麻；后土帶你回地縫
      g.talk(T_('后土', 'Houtu', '后土'), [T_('「先把你手上那截繫上。」他頓了一下，沒有回頭。「縫裡垂著的那一截，是西北的蹏通之維，你順著它下來的。它斷了頭，跟你手上那截原本是一條。」', '“First tie the length in your hand.” He pauses, without turning. “The length hanging in the rift is the northwest cord, Passing Hooves; you climbed down it. Its end is broken off: it and the length in your hand were once one cord.”', '「まず手のその一本を結べ」彼は少し間を置き、振り返らない。「裂け目に垂れているほうが北西の蹏通の維だ。お前はそれを伝って下りてきた。先が切れていて、手のその一節と、もとは一本だった」'),
        T_('「我帶你回地縫。」', '“I’ll take you back to the rift.”', '「裂け目まで連れていこう」')],
        [{ label: T_('跟他去', 'Go with him', 'ついて行く'), fn: () => startHoutu(C, g, k) }, { label: T_('我自己去', 'I’ll go myself', '自分で行く'), fn: () => { gs.h = { st: 'no', k: k.id }; g.message(T_('「隨你。」', '“As you wish.”', '「好きにしろ」')); if (after) after(); } }]);
      return true;
    }
    if (have < hemp) {   // 麻不夠就先不帶（免得帶到一千格外才發現繫不上、又回不來）
      gs.h = { st: 'later', k: k.id };
      g.talk(T_('后土', 'Houtu', '后土'), [T_('「先去' + kw.zh + '。」他頓了一下。「我可以帶你去。」', '“Go first to ' + kw.en + '.” He pauses. “I can take you there.”', '「まずは' + kw.ja + 'だ」彼は少し間を置いた。「連れていってやれる」'),
        T_('「可是繫一條維要麻 ' + hemp + ' 束，你只帶了 ' + have + '。上去採夠了再來找我。」', '“But tying a cord takes ' + hemp + ' bundles of hemp, and you have ' + have + '. Go up, gather enough, and come back to me.”', '「だが維を一本結ぶには麻が ' + hemp + ' 束要る。お前は ' + have + ' しか持っていない。上で採りそろえてから、また来い」')],
        [{ label: T_('知道了', 'I see', 'わかった'), fn: after }]);
      return true;
    }
    g.talk(T_('后土', 'Houtu', '后土'), [T_('「先去' + kw.zh + '。」他頓了一下，沒有回頭。「我帶你去。根路，我走得通。」', '“Go first to ' + kw.en + '.” He pauses, without turning. “I’ll take you. The root roads are open to me.”', '「まずは' + kw.ja + 'だ」彼は少し間を置いた。振り返らない。「連れていこう。根の道なら、私は通れる」')],
      [{ label: T_('跟他去', 'Go with him', 'ついて行く'), fn: () => startHoutu(C, g, k) }, { label: T_('我自己去', 'I’ll go myself', '自分で行く'), fn: () => { gs.h = { st: 'no', k: k.id }; g.message(T_('「隨你。」', '“As you wish.”', '「好きにしろ」')); if (after) after(); } }]);
    return true;
  }
  function startHoutu(C, g, k) {
    const gt = k.gate, at = gt && C.rootFoot(gt), p = g.player, gs = gst(C);
    if (!at) { gs.h = { st: 'no', k: k.id }; g.message(T_('「那一頭的根下站不住人。」后土說。「你自己去吧。」', '“There’s nowhere to stand under the roots that way,” says Houtu. “You’ll have to go yourself.”', '「あちらの根の下には立つ場所がない」と后土は言う。「自分で行け」')); return false; }
    gs.h = { st: 'go', i: 0, said: {}, k: k.id, from: [at[0], at[1]] };
    const P = pathFor(C, 'h'); if (!P) { gs.h = { st: 'no', k: k.id }; g.message(T_('「那一角的地道塌了，我帶不過去。」', '“The tunnels to that corner have caved in; I can’t take you through.”', '「あの隅への地道は崩れている。連れていけない」')); return false; }
    // 根路：跟 rootTo 一樣站到根下，只是后土帶的不要符紙、不耗力與飽
    C.backEnts.list = C.backEnts.list.filter(e => !(e.type === '后土' && !e.guide));   // 原本根下那個后土跟著你走
    p.x = p.rx = p.fromX = at[0]; p.y = p.ry = p.fromY = at[1]; p.moveT = 0; p.leg = null; if (g.stopWalk) g.stopWalk(); g.keys.clear();
    const R = g.renderer; if (R) { R.camInit = false; R.lastMobile = []; }
    g.fx.push({ type: 'float', x: at[0], y: at[1] - 0.5, text: T_('根路', 'root road', '根の道'), color: '#d6ae79', t: 0, dur: 1.2 }); if (root.SFX && SFX.learn) SFX.learn();
    spawn(C, 'h');
    const kw = knotWords(k);
    g.message(T_('后土走在前頭，你跟著他順著若木的根走了很久，出來時，已經在離' + kw.zh + '最近的若木根下。', 'Houtu goes ahead, and you follow him along the Ruomu roots for a long time; when you come out, you are under the Ruomu root nearest ' + kw.en + '.', '后土が先に立ち、若木の根を伝って長いこと歩いた。出てきたときには、' + kw.ja + 'にいちばん近い若木の根の下にいた。'));
    g.barSig = ''; if (g.save) g.save();
    return true;
  }
  function houtuTeach(C, g) {   // 到了結的十八格外：要幾束麻、守結的土伯怎麼引開
    const st = gst(C).h, k = st && knotOf(C, st.k); if (!k) return;
    if (k.id === 'NW') { g.talk(T_('后土', 'Houtu', '后土'), [T_('「就是那道縫。」后土指著透著天光的那一道。「面向地縫按 E，把手上那截繫在縫邊。」', '“That rift.” Houtu points to the crack where daylight leaks through. “Face the rift, press E, and tie the length in your hand to its edge.”', '「あの裂け目だ」后土は天の光が漏れる一筋を指さした。「裂け目に向いて E を押し、手のその一本を縁に結べ」'),
      T_('「繫好了，這一塊紙就繃住了。」', '“Once it is tied, this plate of the paper will hold.”', '「結べば、この一枚の紙は張る」')], [{ label: T_('知道了', 'I see', 'わかった') }], { points: [{ x: k.x, y: k.y - 1, label: T_('地縫', 'the rift', '裂け目') }] }); return; }   // v0.10.39；v0.10.41 指給你看：地縫
    const hemp = k.hemp || KNOT_HEMP, have = g.count('麻'), kw = knotWords(k);
    const L = [
      T_('「就是那裡。」后土指著黑裡的一點。「' + kw.zh + '。斷口毛毛的，要把麻搓成繩才接得上：' + hemp + ' 束（你帶了 ' + have + '）。手上還要留十點力，才拉得緊。」', '“There.” Houtu points to a spot in the dark. “' + kw.en.charAt(0).toUpperCase() + kw.en.slice(1) + '. The broken ends are frayed; you must twist hemp into rope to splice them: ' + hemp + ' bundles (you have ' + have + '). And keep 10 stamina in hand, or you won’t pull it tight.”', '「あそこだ」后土は闇の中の一点を指さした。「' + kw.ja + '。断ち口がほつれていて、麻を撚って縄にしなければ継げない：' + hemp + ' 束（お前は ' + have + '）。力も十は残しておけ。でないと締まらない」'),
      C.calm() ? T_('「守結的是我的侯伯。牠只守著，不追人。你繫你的。」', '“The one keeping the knot is my earl. It only keeps watch and won’t chase you. Tie your knot.”', '「結び目を守るのは我が侯伯だ。守るだけで、人を追いはしない。お前は結べばいい」')
        : T_('「守結的是我的侯伯，牠守的是結，連我也不讓。提著燈從旁邊過，牠會跟出來；把牠引出十幾格，再繞回去——牠回門口走得慢。不然，就斃了牠。」', '“The one keeping the knot is my earl. What it keeps is the knot, and it won’t give way even for me. Pass by it with your lamp and it will come after you; draw it out a dozen paces or more, then circle back — it is slow going home. Or else, slay it.”', '「結び目を守るのは我が侯伯で、守っているのは結び目だ。私にさえ道を譲らない。灯を提げてそばを通れば、ついて出てくる。十幾歩引き出してから回り込め——門へ戻るのは遅い。さもなくば、倒せ」'),
      T_('「你繫的時候，我在這裡看著。」', '“While you tie it, I’ll be here, watching.”', '「お前が結ぶあいだ、私はここで見ている」'),
    ];
    g.talk(T_('后土', 'Houtu', '后土'), L, [{ label: T_('知道了', 'I see', 'わかった') }], { points: [{ x: k.x, y: k.y, label: T_(kw.zh, kw.en, kw.ja) }] });   // v0.10.41 指給你看：斷了的維
  }
  // 繫上了（back.js 的 tieKnot 呼叫）：后土在場就放手，問要不要送你回根下
  function onTied(C, g, k) {
    const gs = gst(C), st = gs.h; if (!st || st.st !== 'wait' && st.st !== 'go') return false;
    st.st = 'done'; st.at = g.day();
    const ent = guideEnt(C, 'h'), near = ent && U.cheb(ent.x, ent.y, g.player.x, g.player.y) <= 24;
    if (!near) { g.message(T_('遠處的后土點了點頭，轉身沒進黑裡。', 'Far off, Houtu nods, turns, and is gone into the dark.', '遠くで后土がうなずき、背を向けて闇に消えた。')); if (ent) C.backEnts.remove(ent); return true; }
    const s = C.st(), h = s.houtu || (s.houtu = {}), back = () => { const gt = (C.back.gates || []).find(o => o.id === h.gate), at = gt && C.rootFoot(gt); if (!at) return; const p = g.player; p.x = p.rx = p.fromX = at[0]; p.y = p.ry = p.fromY = at[1]; p.moveT = 0; p.leg = null; if (g.stopWalk) g.stopWalk(); g.keys.clear(); const R = g.renderer; if (R) { R.camInit = false; R.lastMobile = []; } g.fx.push({ type: 'float', x: at[0], y: at[1] - 0.5, text: T_('根路', 'root road', '根の道'), color: '#d6ae79', t: 0, dur: 1.2 }); g.message(T_('后土帶你順著根，回到了他的根下。', 'Houtu takes you back along the roots to the root where he stands.', '后土に連れられ、根を伝って彼の根の下へ戻った。')); g.barSig = ''; if (g.save) g.save(); };
    if (k && k.id === 'NW') {   // v0.10.39 西北最先：繫好了，后土說塊尖那頭醒了的東西（下一版是窮奇）
      g.talk(T_('后土', 'Houtu', '后土'), [T_('「繫上了。」他看著縫邊那個結，很久沒說話。', '“It’s tied.” He looks at the knot at the rift’s edge and is silent a long while.', '「結べたな」裂け目の縁の結び目を見つめ、彼は長いあいだ黙っていた。'),
        T_('「這一塊紙繃緊了，卡在塊尖上的那個東西也被擠醒了。牠在三點鐘那頭、靠圓心的大廳裡。' + (C.kin() ? '父親' : '共工') + '在的時候，牠們就在了。」', '“This plate of the paper is taut now, and the thing wedged in its tip has been squeezed awake. It is in the great hall toward three o’clock, near the centre. They were there when ' + (C.kin() ? 'my father' : 'Gonggong') + ' was.”', '「この一枚の紙が張った。先に挟まっていたものも押し起こされた。三時の方角、中心寄りの大広間にいる。' + (C.kin() ? '父が' : '共工が') + 'いたころから、あれらはいた」'),
        T_('「另外三條，在別的塊上，骨縫的關卡著，過不去。」', '“The other three cords are on other plates, and the gates in the bone seams are jammed shut.”', '「残りの三本は別の板の上だ。骨の縫い目の關が挟まって通れない」'),
        T_('「塊尖離這裡遠。離那裡最近的若木，我送你過去；剩下的，你自己走。要回根下也行。」', '“The tip is a long way from here. I’ll take you to the Ruomu nearest it; the rest of the way, you walk. Or back under the roots, if you’d rather.”', '「先はここから遠い。いちばん近い若木までは送ってやる。そこから先は自分で歩け。根の下へ戻るのでもいい」')],   // v0.10.42（劇本第十場）地縫到大廳一千格：送到離大廳最近的若木
        [...(root.CH2_XIONG && root.CH2_XIONG.nearRoot(C) ? [{ label: T_('送我到離塊尖最近的若木', 'Take me to the Ruomu nearest the tip', '先にいちばん近い若木へ送ってもらう'), fn: () => { if (!root.CH2_XIONG.sendNear(C, g)) back(); } }] : []),
          { label: T_('送我回根下', 'Take me back under the roots', '根の下へ送ってもらう'), fn: () => { const e = guideEnt(C, 'h'); if (e) C.backEnts.remove(e); back(); } }, { label: T_('我自己走', 'I’ll make my own way', '自分で行く'), fn: () => { const e = guideEnt(C, 'h'); if (e) e.leaving = true; } }]);
      return true;
    }
    g.talk(T_('后土', 'Houtu', '后土'), [T_('「繫上了。」他看著那個結，很久沒說話。', '“It’s tied.” He looks at the knot and is silent a long while.', '「結べたな」彼は結び目を見つめ、長いあいだ黙っていた。'),
      T_('「另外兩角，你自己去。」他轉過身。「要回根下，我送你一程。」', '“The other two corners, you go to yourself.” He turns. “If you want to go back under the roots, I’ll see you part of the way.”', '「残りの二隅は、自分で行け」彼は背を向けた。「根の下へ戻るなら、途中まで送ろう」')],
      [{ label: T_('送我回根下', 'Take me back under the roots', '根の下へ送ってもらう'), fn: () => { const e = guideEnt(C, 'h'); if (e) C.backEnts.remove(e); back(); } }, { label: T_('我自己走', 'I’ll make my own way', '自分で行く'), fn: () => { const e = guideEnt(C, 'h'); if (e) e.leaving = 1; } }]);
    return true;
  }

  // ---------- 退避三舍（v0.10.34） ----------
  function shieldKey(C, g) {   // 現在護著你的是誰（'y' 黃獸、'h' 后土），沒有就 null
    if (!g.under() || !C.backEnts || !C.back) return null;
    const gs = gst(C), p = g.player;
    for (const key of ['y', 'h']) { const st = gs[key]; if (!st || st.st !== 'go') continue; const e = guideEnt(C, key); if (e && U.cheb(e.x, e.y, p.x, p.y) <= SHIELD.near) return key; }
    return null;
  }
  const shielded = (C, g) => !!shieldKey(C, g);
  const aggro = (C, e) => !e.guide && (AGGRO.indexOf(e.type) >= 0 || (C.backEnts.isHostile && C.backEnts.isHostile(e)));
  function shieldAct(C, g, e, p, d) {   // back.js 的 act 先問這裡：回 true 就照退避的走
    if (d > SHIELD.hold || !aggro(C, e)) return false;
    const key = shieldKey(C, g); if (!key) return false;
    const E = C.backEnts;
    if (e.charge && C.endCharge) C.endCharge(e, 0.6);   // 土伯衝到一半也收住
    e.leap = false;   // 玄豹不撲
    if (e.provoked > 0 && d <= 1 && !p.dead) { E.maul(e, g); e.moveT = 0.6; return true; }   // 你先動手的，挨著還是會還手
    if (d < SHIELD.r) { e.moveT = 0.3; E.stepTo(e, p.x, p.y, true, true); } else { e.moveT = 0.6; E.faceTo(e, p.x, p.y); }
    const st = gst(C)[key];
    if (!st.shieldTip && d <= 10) { st.shieldTip = 1; g.message(key === 'y' ? T_('紙背的生靈看見黃獸，都退得遠遠的。跟著牠走，牠們不來惹你。', 'The creatures of the back of the paper see the yellow beast and keep well away. Follow it and they will leave you alone.', '紙の裏の生き物は黄獣を見て、遠くへ退いた。ついて行けば、手を出してこない。') : T_('紙背的生靈看見后土，都退開了。跟著他走，牠們不來惹你。', 'The creatures of the back of the paper see Houtu and draw back. Follow him and they will leave you alone.', '紙の裏の生き物は后土を見て、退いた。ついて行けば、手を出してこない。')); }
    return true;
  }

  // ---------- 引路的生靈 ----------
  function spawn(C, key) {
    const st = gst(C)[key], P = pathFor(C, key); if (!st || !P) return null;
    const E = C.backEnts, i = Math.min(st.i | 0, P.length - 1);
    let at = P[i]; if (E.at(at[0], at[1]) || (C.g.player.x === at[0] && C.g.player.y === at[1])) { for (let j = i - 1; j >= 0; j--) if (!E.at(P[j][0], P[j][1]) && !(C.g.player.x === P[j][0] && C.g.player.y === P[j][1])) { at = P[j]; st.i = j; break; } }
    return E.add(key === 'y' ? '黃獸' : '后土', at[0], at[1], { moveT: 0.6, fx: 0, fy: 1, guide: key, glow: { r: GUIDE.glow, c: key === 'y' ? [231, 198, 106] : [217, 192, 138] } });   // 叼一點光走在前頭（render.js 照 e.glow 加一盞光）
  }
  function tick(C, g) {   // back.js 的 tick（在紙背時）每一幀
    const gs = gst(C), p = g.player, s = C.st();
    // 頭一回下來（還沒到過若木的根）：落地兩息半後，右邊那隻黃獸開口
    if (!API.off && !s.root1 && !gs.y && s.been && C.crack()) {
      const c = C.crack(); if (U.cheb(c[0], c[1], p.x, p.y) <= 12) { if (C.offerAt === undefined) C.offerAt = g.world.time + 2.5; else if (g.world.time >= C.offerAt && !g.paused && !g.talking && !(C.look)) { C.offerAt = undefined; offerYellow(C, g); } }
    }
    for (const key of ['y', 'h']) {
      const st = gs[key]; if (!st) continue;
      if (key === 'y' && (st.st === 'go' || st.st === 'wait') && s.root1) { st.st = 'done'; const e = guideEnt(C, 'y'); if (e) e.leaving = 1; }   // 你自己先到了根下：牠就不送了
      if (st.st !== 'go' && st.st !== 'wait') continue;
      if (!guideEnt(C, key)) { const P = pathFor(C, key); if (P) { const at = P[Math.min(st.i | 0, P.length - 1)]; if (U.cheb(at[0], at[1], p.x, p.y) <= GUIDE.respawn) spawn(C, key); } }
    }
  }
  function act(C, g, e, p, d) {   // back.js 的 act（照步子走的）：回 true
    const E = C.backEnts, key = e.guide, gs = gst(C), st = gs[key];
    if (e.leaving || !st || st.st === 'done' || st.st === 'no') {   // 帶完了：往回走，出了燈照得到的地方就收掉
      e.moveT = GUIDE.step * 1.5; if (d > GUIDE.leave) { E.remove(e); return true; }
      const P = pathFor(C, key); if (P) { const i = P.findIndex(c => c[0] === e.x && c[1] === e.y); if (i > 0 && !E.at(P[i - 1][0], P[i - 1][1]) && !(P[i - 1][0] === p.x && P[i - 1][1] === p.y)) { e.fx = Math.sign(P[i - 1][0] - e.x); e.fy = Math.sign(P[i - 1][1] - e.y); e.x = P[i - 1][0]; e.y = P[i - 1][1]; return true; } }
      E.stepTo(e, p.x, p.y, true, true); return true;
    }
    if (st.st === 'wait') { e.moveT = 1; if (d <= 8) E.faceTo(e, p.x, p.y); return true; }
    const P = pathFor(C, key); if (!P) { st.st = 'no'; e.leaving = 1; e.moveT = 1; return true; }
    if (g.talking || g.paused) { e.moveT = 0.3; return true; }
    if (d > GUIDE.wait) { e.moveT = 0.5; E.faceTo(e, p.x, p.y); if (!e.waitSaid && d <= 14) { e.waitSaid = 1; g.message(key === 'y' ? T_('黃獸停下來，回頭等你。', 'The yellow beast stops and looks back, waiting for you.', '黄獣は立ち止まり、振り返って待っている。') : T_('后土停下來等你，沒有回頭。', 'Houtu stops to wait for you, without turning round.', '后土は立ち止まってお前を待っている。振り返りはしない。')); } return true; }
    e.waitSaid = 0;
    const i = st.i | 0, n = P.length - 1;
    if (key === 'y') {   // 路上停下來說話
      st.said = st.said || {};
      for (let k = 0; k < GUIDE.stops.length; k++) if (!st.said[k] && i >= Math.floor(n * GUIDE.stops[k])) { st.said[k] = 1; e.moveT = 1; E.faceTo(e, p.x, p.y); yellowSay(C, g, k); return true; }
    }
    if (i >= n) {   // 到了
      if (key === 'y') { st.st = 'done'; st.said = Object.assign(st.said || {}, { end: 1 }); e.leaving = 1; e.moveT = 1.5; E.faceTo(e, p.x, p.y); yellowSay(C, g, 2); }
      else { st.st = 'wait'; e.moveT = 1; E.faceTo(e, p.x, p.y); houtuTeach(C, g); }
      if (g.save) g.save();
      return true;
    }
    const [nx, ny] = P[i + 1];
    if ((nx === p.x && ny === p.y) || (E.beastAt(nx, ny, e) && (e.blockN = (e.blockN || 0) + 1) <= 15)) { e.moveT = 0.4; return true; }   // 人站在前頭那一格、或有生靈擋著：等一下（被生靈擋了六息就擠過去，免得卡在半路）
    e.blockN = 0;
    e.fx = Math.sign(nx - e.x); e.fy = Math.sign(ny - e.y); e.x = nx; e.y = ny; st.i = i + 1;
    e.moveT = U.r4(GUIDE.step * cost(C.back.get(nx, ny), nx !== P[i][0] && ny !== P[i][1]));
    return true;
  }
  // 跟引路的說話（E）：走著的就問還跟不跟；沒帶過路、或說過不跟的黃獸，先問要不要帶路
  function talk(C, g, e, fallback) {
    if (API.off && !(e && e.guide)) return false;
    if (e) C.talkEnt = e;   // v0.10.41 D：說話框指著你面對的這一隻
    const gs = gst(C), s = C.st();
    if (e && e.guide === 'y' && busy(C, 'y')) {
      g.talk(T_('黃獸', 'Yellow Beast', '黄獣'), [T_('牠回頭看著你：「走吧，跟緊。」', 'It looks back at you. “Come on. Keep close.”', '黄獣は振り返った。「行くぞ、離れるな」')],
        [{ label: T_('走吧', 'Let’s go', '行こう') }, { label: T_('我自己走', 'I’ll find my own way', '自分で行く'), fn: () => { gs.y.st = 'no'; e.leaving = 1; g.message(T_('「也好。想要我帶路，回地縫邊跟我說一聲。」', '“As you like. If you want me to lead the way, come back to the rift and say so.”', '「それもいい。案内してほしくなったら、裂け目のそばへ戻って声をかけてくれ」')); } }]);
      return true;
    }
    if (e && e.type === '黃獸' && !e.guide && !s.root1 && (!gs.y || gs.y.st === 'no' || gs.y.st === 'offer')) {
      g.talk(T_('兩隻黃獸', 'The two yellow beasts', '二頭の黄獣'), [T_('「要我帶你去若木的根下嗎？」右邊那隻問。', '“Shall I take you to the Ruomu root?” asks the one on the right.', '「若木の根の下へ連れていこうか」と右の一頭が尋ねる。')],
        [{ label: T_('帶我去', 'Take me', '連れていって'), fn: () => startYellow(C, g) }, { label: T_('聽牠們說說', 'Hear what they have to say', '話を聞く'), fn: () => fallback() }, { label: T_('不用', 'No need', 'いい') }], { voice: '黃獸右' });   // 右邊那隻問
      return true;
    }
    if (e && e.guide === 'h' && busy(C, 'h')) {
      const st = gs.h, k = knotOf(C, st.k), kw = k && knotWords(k);
      g.talk(T_('后土', 'Houtu', '后土'), [st.st === 'wait' ? T_('「結就在那裡。」他沒有回頭。', '“The knot is right there.” He does not turn round.', '「結び目はあそこだ」彼は振り返らない。') : T_('「' + (kw ? kw.zh : '那一角') + '，還有一段。」', '“' + (kw ? kw.en.charAt(0).toUpperCase() + kw.en.slice(1) : 'That corner') + ' — there’s a way to go yet.”', '「' + (kw ? kw.ja : 'あの隅') + 'まで、まだ少しある」')],
        [{ label: T_('知道了', 'I see', 'わかった') }, ...(st.st === 'wait' ? [{ label: T_('再說一次怎麼繫', 'Tell me again how to tie it', '結び方をもう一度'), fn: () => houtuTeach(C, g) }] : []), { label: T_('我自己去', 'I’ll go myself', '自分で行く'), fn: () => { gs.h.st = 'no'; e.leaving = 1; g.message(T_('「隨你。」', '“As you wish.”', '「好きにしろ」')); } }]);
      return true;
    }
    if (e && e.type === '后土' && !e.guide && canOfferHoutu(C) && s.knotTip && (s.houtu && s.houtu.told)) {
      const gsH = gs.h; if (gsH && gsH.st === 'no') {
        g.talk(T_('后土', 'Houtu', '后土'), [T_('他沒有回頭。「……什麼事。」', 'He does not turn round. “…What is it.”', '彼は振り返らない。「……何だ」')],
          [{ label: T_('帶我去繫維', 'Take me to tie a cord', '維を結びに連れていって'), fn: () => offerHoutu(C, g) }, { label: T_('說說別的', 'Something else', 'ほかの話'), fn: () => fallback() }]);
        return true;
      }
      return offerHoutu(C, g);
    }
    return false;
  }

  // ---------- 下一步（back.js 的 nextSteps 在紙背時呼叫） ----------
  function nextSteps(C, g, add) {
    const gs = gst(C), s = C.st(), p = g.player;
    const y = gs.y;
    if (!s.root1) {
      if (y && busy(C, 'y')) {
        const e = guideEnt(C, 'y'), P = pathFor(C, 'y'), at = e ? [e.x, e.y] : P && P[Math.min(y.i | 0, P.length - 1)], far = !at || U.cheb(at[0], at[1], p.x, p.y) > GUIDE.wait + 2;
        add({ id: 'ch2-guide', help: '黃獸', cat: 'main', w: 80, at: far && at ? C.whereText(at[0], at[1]) : '',
          t: far ? T_('回去跟著黃獸', 'Go back and follow the yellow beast', '黄獣のところへ戻ってついて行く') : T_('跟著黃獸走', 'Follow the yellow beast', '黄獣について行く'),
          d: far ? T_('黃獸在地道裡等你，帶你去最近的若木根下。自己走也行：跟牠說一聲（按 E）就不帶了。', 'The yellow beast is waiting for you in the tunnel, to take you to the nearest Ruomu root. You can also go on your own: tell it so (press E) and it stops leading.', '黄獣が地道で待っていて、いちばん近い若木の根の下へ連れていってくれる。自分で行ってもいい：声をかければ（E で）案内をやめる。')
            : T_('牠走在前頭，帶你去最近的若木根下；你落後六格牠就停下來等，走開去採東西也行。自己走也行：跟牠說一聲（按 E）。', 'It goes ahead and takes you to the nearest Ruomu root; if you fall six paces behind it stops and waits, and you can wander off to gather things too. Or go on your own: tell it so (press E).', '先に立って、いちばん近い若木の根の下へ連れていってくれる。六歩以上遅れると立ち止まって待ち、寄り道して採集してもいい。自分で行くなら声をかけて（E で）。') });
      } else if (y && (y.st === 'no' || y.st === 'offer')) {
        const c = C.crack();
        add({ id: 'ch2-guide-ask', help: '黃獸', cat: 'main', w: 40, at: c ? C.whereText(c[0] + 1, c[1]) : '',
          t: T_('請黃獸帶路', 'Ask the yellow beasts to lead you', '黄獣に案内を頼む'),
          d: T_('回到地縫邊，面向黃獸按 E，說「帶我去」：牠沿著地道帶你到最近的若木根下。', 'Go back to the rift, face a yellow beast and press E, then say “Take me”: it leads you along the tunnel to the nearest Ruomu root.', '裂け目のそばへ戻り、黄獣に向いて E、「連れていって」と言えば、地道を通っていちばん近い若木の根の下まで案内してくれる。') });
      }
      return;
    }
    const h = gs.h;
    if (h && h.st === 'go') {
      const e = guideEnt(C, 'h'), P = pathFor(C, 'h'), at = e ? [e.x, e.y] : P && P[Math.min(h.i | 0, P.length - 1)], far = !at || U.cheb(at[0], at[1], p.x, p.y) > GUIDE.wait + 2, k = knotOf(C, h.k), kw = k && knotWords(k);
      add({ id: 'ch2-hguide', help: '根下的人', cat: 'main', w: 80, at: far && at ? C.whereText(at[0], at[1]) : '',
        t: far ? T_('回去跟著后土', 'Go back and follow Houtu', '后土のところへ戻ってついて行く') : T_('跟著后土走', 'Follow Houtu', '后土について行く'),
        d: !k || k.id === 'NW' ? T_('他帶你回地縫，把手上那截地維繫在縫邊（不要麻）。自己去也行：跟他說一聲（按 E）。', 'He is taking you back to the rift to tie the length of cord in your hand at its edge (no hemp needed). Or go on your own: tell him so (press E).', '裂け目へ連れ戻し、手の地維をその縁に結ばせてくれる（麻は要らない）。自分で行ってもいい：声をかける（E で）。')   // v0.10.48 自查：v0.10.39 起他只帶西北（沒有麻、沒有守結的土伯）
          : T_('他帶你去' + (kw ? kw.zh : '西北那一條（地縫）') + '，到了會說要幾束麻、守結的土伯怎麼引開。自己去也行：跟他說一聲（按 E）。', 'He is taking you to ' + (kw ? kw.en : 'the northwest cord at the rift') + '; when you get there he will tell you how much hemp it takes and how to draw off the Tubo keeping the knot. Or go on your own: tell him so (press E).', (kw ? kw.ja : '裂け目の北西の維') + 'へ連れていってくれる。着いたら、麻が何束要るか、結び目を守る土伯をどう引き離すかを教えてくれる。自分で行くなら声をかけて（E で）。') });
    } else if (h && (h.st === 'no' || h.st === 'later') && canOfferHoutu(C)) {
      const hg = s.houtu && (C.back.gates || []).find(o => o.id === s.houtu.gate);
      add({ id: 'ch2-hguide-ask', help: '根下的人', cat: 'main', w: 38, at: hg ? C.whereText(hg.x, hg.y) : '',
        t: T_('請后土帶路', 'Ask Houtu to take you', '后土に案内を頼む'),
        d: T_('回第一條若木的根下跟后土說一聲：他先帶你回地縫，把手上那截地維繫上（西北蹏通）。', 'Go back under the first Ruomu root and tell Houtu: he first takes you back to the rift to tie the cord in your hand (Passing Hooves, northwest).', '最初の若木の根の下へ戻って后土に声をかける。まず裂け目へ連れ戻し、手の地維を結ばせてくれる（北西の蹏通）。') });
    }
  }
  // 后土帶到結前等著的那一角，「去繫維」先指這一條
  function knotFirst(C) { const h = gst(C).h; return h && (h.st === 'wait' || h.st === 'go') ? h.k : null; }

  // v0.10.38（使用者：「第二章的地圖上前期要標注領頭獸的位置，右上角小地圖要有一個金黃色三角箭頭指向它的方位，放大版地圖要標出金黃發光點」）
  // 前期＝還沒到過第一條若木的根：帶路的那隻黃獸在哪（走遠被收掉了就照牠在路上的那一格）；還沒跟或說了不用，指地縫旁那兩隻（回去問牠們帶路）。帶完了、到了根下就不標
  function leadMark(C, g) {   // 地圖上標誰（who）：后土帶路時標后土（v0.10.41 使用者：「后土也要」）；還沒到第一條根以前標領頭的黃獸
    if (!g.under || !g.under()) return null;
    const s = C.st(), sh = gst(C).h;
    if (!s.end && sh && (sh.st === 'go' || sh.st === 'wait')) {
      const e = guideEnt(C, 'h'); if (e && !e.leaving) return { x: e.x, y: e.y, lead: 1, who: '后土', label: C.houName() };
      const P = pathFor(C, 'h'); if (P) { const at = P[Math.min(sh.i | 0, P.length - 1)]; return { x: at[0], y: at[1], lead: 1, who: '后土', label: C.houName() }; }
    }
    const st = gst(C).y; if (s.root1 || s.end || (st && st.st === 'done')) return null;
    if (st && (st.st === 'go' || st.st === 'wait')) {
      const e = guideEnt(C, 'y'); if (e && !e.leaving) return { x: e.x, y: e.y, lead: 1, who: '黃獸' };
      const P = pathFor(C, 'y'); if (P) { const at = P[Math.min(st.i | 0, P.length - 1)]; return { x: at[0], y: at[1], lead: 1, who: '黃獸' }; }
    }
    const b = C.backEnts && C.backEnts.list.find(e => e.type === '黃獸' && !e.guide); if (b) return { x: b.x, y: b.y, lead: 0, who: '黃獸' };
    const y = C.yellowCells ? C.yellowCells()[0] : null; return y ? { x: y[0], y: y[1], lead: 0, who: '黃獸' } : null;   // 黃獸在地縫旁（西頭那隻；v0.10.94 七格的縫照縫的兩頭，back.js 的 yellowCells()）
  }
  const API = root.CH2_GUIDE = { off: false,   // off：冒煙測試開頭關掉（不問要不要帶路），各自的測試再開
    GUIDE, SHIELD, AGGRO, shieldKey, shielded, shieldAct, findPath, pathFor, busy, guideEnt, offerYellow, startYellow, declineYellow, offerHoutu, startHoutu, houtuTeach, onTied, canOfferHoutu, tick, act, talk, nextSteps, knotFirst, spawn, leadMark };
})(typeof window !== 'undefined' ? window : globalThis);

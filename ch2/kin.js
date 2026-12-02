// 第二章（v0.10.18）：四種紙背的生靈——拓、蠹、玄虎、玄鳥（docs/DAILY.md〈一百七十二〉；設計照〈一百三十一〉四那張表，使用者：「生活習慣和攻擊特性可以發揮想像」）。
// 一角一種，讓每個角各有自己的機制：西南背陽加拓（左右相反地學你走，碰著了跟你換位置；引它踩進黑水就化成拓片，拓片抄得成符紙）；
// 東南常羊加蠹（成群吃字的白，挨著你就蛀衣甲與工具；東南長蕓草，做成蕓囊帶著，蠹不近身）；天柱下加玄虎（v0.10.51 起照〈頤〉「虎視眈眈，其欲逐逐」：你看著牠，牠伏著不動；你一背過身，牠就逼上來，比你走得快，挨著就撲——原本一嘯方向顛倒，跟共工的星移斗轉重複；
// 守著天柱的碎塊，鑿下來的柱石做成「撐」，立在地縫旁，翻紙時翻得慢一點）；玄鳥照節氣（白露二候「玄鳥歸」到春分「玄鳥至」在紙背過冬，
// 不打人，在若木的根上築巢；跟著牠找得到你還沒去過的根；一見后土就飛開）。網頁版只放第一段（ch2Mode first），這四種都不出來。
(function (root) {
  'use strict';
  const U = root.U, G = root.G, DB = G.DB, ITEMS = G.ITEMS, tr = root.tr, DAY = 480;
  const T_ = (zh, en, ja) => tr(zh, en, ja), tn = (s) => (root.tn ? root.tn(s) : s);

  // ---------- 數 ----------
  const TUO = { region: 320, near: 40, gap: 10, swapCD: 2.5, again: DAY };   // 拓：背陽之維三百二十格內；在人旁邊十格處生；換位置後兩息半內不再換；化了一日後才再出
  const DU = { region: 320, n: 3, step: 0.5, flee: 0.3, ward: 5, cd: 3, armor: 0.01, eat: 0.3 };   // 蠹：常羊之維三百二十格內最多三隻；挨著三息蛀一下（衣甲掉壽命的一成的十分之一、工具掉一次）；走過的字三成被吃白；帶蕓囊五格內就退
  const HU = { far: 160, near: 25, n: 1, chase: 10, step: 0.36, stalk: 0.15, cone: 0.5, see: 12, again: DAY };   // 玄虎：地縫一百六十格內、二十五格外；十格內看見燈就追；v0.10.51 你面朝牠（左右六十度、十二格內、看得見）牠就伏著，背過身牠一步○點一五息逼上來（比你快）
  const PROP = { k: 0.15, max: 2, r: 3 };   // 撐：地縫三格內立一根，紙翻得慢一成半，最多算兩根
  const YAN = { near: 40, n: 4, guide: 6, ahead: 5, fly: 0.2, scare: 6 };   // 玄鳥：四十格內的根上築巢、最多四隻；人到六格內就往你沒去過的根飛，保持在前頭五格；后土六格內就飛開
  const BACK_INK = G.BACK_INK || (G.BACK_INK = {});

  // ---------- 字與東西 ----------
  const beast = (k, o) => { if (!DB[k]) DB[k] = Object.assign({ kind: 'beast', walk: 1, vis: [0.95, 1], flam: 0, light: 0, name: k, back: true }, o); };
  beast('拓', { s: 8, ch: '拓', ink: '#d9d2c2', hp: 9999, atk: 0, en: 'rubbing', ja: '拓',
    flavor: '拓：你下到紙背時，留在黑紙上的一張拓影。黑紙白字就是拓本。牠學你走，可是左右相反：你往左它往右，你停它停。碰著了，就跟你換位置。打不死；引它踩進黑水，墨一化就散了，留下一張拓片。',
    enFlavor: 'A rubbing: the imprint you left on the black paper when you came down. White words on black paper are what a rubbing is. It copies your steps, but mirrored: you go left, it goes right; you stop, it stops. If it touches you, you swap places. It cannot be killed; lead it into black water and its ink runs and it is gone, leaving a rubbing behind.',
    jaFlavor: '拓：紙の裏へ下りたとき、黒い紙に残ったお前の拓影。黒地に白い字は拓本そのもの。お前のまねをして歩くが、左右が逆だ。お前が左なら右、止まれば止まる。触れればお前と入れ替わる。倒せない。黒水に踏みこませれば墨が溶けて消え、拓片が一枚残る。' });
  beast('蠹', { s: 24, ch: '蠹', ink: '#cdbb98', hp: 30, atk: 0, en: 'bookworm', ja: '紙魚',
    flavor: '蠹：成群吃字的白，吃過的地方只剩一片黑紙。挨著你，就蛀你身上的衣甲、具欄裡的工具。〈夢溪筆談·辯證一〉「古人藏書辟蠹用蕓」，「辟蠹殊驗」：帶著蕓囊，牠們不近身。',
    enFlavor: 'Bookworms: they eat the white out of words in swarms, leaving only bare black paper. Close to you, they gnaw the armour you wear and the tools in your tool slots. “The ancients kept bookworms from their books with yun (rue)… it works remarkably well” (Mengxi Bitan): carry a rue sachet and they keep away.',
    jaFlavor: '蠹：群れて字の白を食い、食われたところは黒い紙だけになる。そばにいれば、身につけた衣甲や具欄の道具をかじる。〈夢渓筆談·弁証一〉「古人書を蔵するに蠹を辟くるに蕓を用ふ」「蠹を辟くること殊に験あり」——芸香袋を持てば寄ってこない。' });
  beast('玄虎', { s: 13, ch: '玄虎', ink: '#8f8a80', hp: 320, atk: 18, en: 'black tiger', ja: '玄虎',
    flavor: '玄虎：〈海內經〉幽都之山「玄鳥、玄蛇、玄豹、玄虎」。守著天柱斷下來的碎塊。〈頤〉「虎視眈眈，其欲逐逐」：你看著牠，牠伏著不動，眼睛跟著你；你一背過身，牠就逼上來，比你走得快。命三百二十，一撲十八。斃了掉玄皮。',
    enFlavor: 'A black tiger: “black birds, black snakes, black leopards, black tigers” on the Mountain of Youdu (Classic of Regions Within the Seas). It guards the shards of the broken Pillar of Heaven. “The tiger glares and glares, its desire is to chase and chase” (Book of Changes, Yi): while you look at it, it crouches still and its eyes follow you; turn your back and it closes in, faster than you can walk. Life 320, a pounce does 18. Slain, it leaves a black pelt.',
    jaFlavor: '玄虎：〈海内経〉幽都の山「玄鳥・玄蛇・玄豹・玄虎」。折れた天柱のかけらを守る。〈頤〉「虎視眈眈、其の欲逐逐たり」——見ているあいだは伏せて動かず、目だけがお前を追う。背を向ければ、お前より速く迫ってくる。命三百二十、ひと飛びで十八。倒せば玄皮を落とす。' });
  beast('燕', { s: 16, ch: '燕', name: '玄鳥', ink: '#3a3f4a', hp: 20, atk: 0, en: 'swallow', ja: '燕',
    flavor: '玄鳥：燕子。七十二候白露「玄鳥歸」、春分「玄鳥至」——秋天歸到紙背過冬，在若木的根上築巢，春分再回地上。不打人。跟著牠，找得到你還沒去過的若木的根。牠一見后土就飛開。',
    enFlavor: 'The black bird: the swallow. Of the seventy-two pentads, White Dew brings “the black birds go home” and the Spring Equinox “the black birds arrive” — in autumn they go home to the back of the paper for the winter and nest on the Ruomu roots, and at the equinox they return above. It harms no one. Follow it and you will find Ruomu roots you have not yet been to. At the sight of Houtu it flies off.',
    jaFlavor: '玄鳥：つばめ。七十二候の白露「玄鳥帰る」、春分「玄鳥至る」——秋には紙の裏へ帰って冬を越し、若木の根に巣をかけ、春分にまた表へ戻る。人は襲わない。ついていけば、まだ行ったことのない若木の根が見つかる。后土を見るとたちまち飛び去る。' });
  if (root.Entities && Entities.POUNCE_WARN) Entities.POUNCE_WARN['玄虎'] = 0.5;

  const tile = (k, o) => { if (!DB[k]) DB[k] = Object.assign({ ch: k, vis: [0.9, 0.8], light: 0, flam: 0, ink: '#1c1a17', back: true }, o); };
  tile('蕓', { s: 16, name: '蕓草', kind: 'plant', walk: 1, flam: 0.4, yield: { '蕓': 1 }, time: 0.6, regrow: 3 * DAY, en: 'rue', ja: '芸草',
    flavor: '蕓：〈夢溪筆談·辯證一〉「古人藏書辟蠹用蕓。蕓，香草也，今人謂之七里香者是也」。紙背只在東南的潮地裡長。三株加一塊麻布，縫成蕓囊。採過的三日後再長。',
    enFlavor: 'Rue: “The ancients kept bookworms from their books with yun. Yun is a fragrant herb, what people now call seven-li fragrance” (Mengxi Bitan). On the back of the paper it grows only in the damp southeast. Three plants and a piece of hemp cloth sew into a rue sachet. It grows back three days after picking.',
    jaFlavor: '芸：〈夢渓筆談·弁証一〉「古人書を蔵するに蠹を辟くるに蕓を用ふ。蕓は香草なり、今人の七里香と謂ふ者是れなり」。紙の裏では南東の湿地にしか生えない。三株と麻布一枚で芸香袋を縫う。採ったところは三日でまた生える。' });
  tile('柱', { s: 9, name: '柱石', kind: 'rock', walk: 0.6, opaque: false, vis: [0.8, 0.95], tilt: -0.55,   // v0.10.32 使用者：「柱畫得跟壁更不像」——舊金色、小一點、斜躺著（斷下來的碎塊），不像直立的灰壁
    yield: { '柱石': 1 }, time: 2.5, need: '鎬', en: 'pillar shard', ja: '柱のかけら',
    flavor: '柱：天柱斷下來的碎塊。〈天文訓〉「天柱折，地維絕」——斷的那一下，碎塊掉到紙背，散在地縫四周，爬得過去。拿鎬鑿得下來。玄虎守著它。',
    enFlavor: 'A shard of the Pillar of Heaven. “The Pillar of Heaven broke and the cords of the earth snapped” (Tianwen): when it broke, the shards fell through to the back of the paper and lie scattered around the rift; you can clamber over them. A pick can chip them free. A black tiger guards them.',
    jaFlavor: '柱：折れた天柱のかけら。〈天文訓〉「天柱折れ、地維絶ゆ」——折れたとき、かけらが紙の裏へ落ち、裂け目のまわりに散らばった。乗り越えられる。つるはしで削り取れる。玄虎がこれを守っている。' });
  tile('撐', { s: 15, name: '撐', kind: 'object', place: true, walk: 0, yield: { '撐': 1 }, time: 1, en: 'prop', ja: '突っ張り',
    flavor: '撐：天柱的柱石做的一根撐。立在地縫三格內，后土拉總繩時，紙翻得慢一成半；最多算兩根。',
    enFlavor: 'A prop made from stone of the Pillar of Heaven. Stood within three tiles of the rift, it slows the paper’s turning by 15% when Houtu hauls the headrope; at most two count.',
    jaFlavor: '突っ張り：天柱の柱石で作った支え。裂け目から三マス以内に立てておけば、后土が総縄を引いたとき紙のめくれが一割五分遅くなる。数えるのは二本まで。' });
  Object.assign(BACK_INK, { '拓': '#d9d2c2', '蠹': '#cdbb98', '玄虎': '#b9b2a4', '燕': '#c7ccd6', '蕓': '#b9d6a0', '柱': '#d9ac5f', '撐': '#d6c19a' });
  const item = (k, o) => { if (!ITEMS[k]) ITEMS[k] = Object.assign({ ch2: true, kind: 'item' }, o); };
  item('拓片', { s: 12, flavor: '拓片：拓影化在黑水裡留下的一張紙，正面的字反著印在上頭。一張抄得成兩張符紙。', enFlavor: 'A rubbing: the sheet left when a rubbing dissolved in black water, the words from the front printed on it in reverse. One makes two talisman sheets.', jaFlavor: '拓片：拓影が黒水に溶けて残った紙。表の字が裏返しに写っている。一枚で符紙が二枚作れる。' });
  item('蕓囊', { s: 38, ward: '蠹', flavor: '蕓囊：麻布縫的小囊，裡頭裝蕓草。帶在囊裡，蠹不近身（五格內就退）。', enFlavor: 'A rue sachet: a little hemp bag stuffed with rue. Carried in your bag, it keeps bookworms off (they back away within five tiles).', jaFlavor: '芸香袋：麻布の小袋に芸草を詰めたもの。袋に入れておけば紙魚は寄ってこない（五マス以内で退く）。' });
  item('柱石', { s: 14, flavor: '柱石：天柱的碎塊鑿下來的石頭。兩塊加一根木，做成一根撐。', enFlavor: 'Pillar stone: chipped from a shard of the Pillar of Heaven. Two of them and a piece of wood make a prop.', jaFlavor: '柱石：天柱のかけらから削った石。二つと木一本で突っ張りが一本できる。' });
  if (root.EN && root.EN.add) {
    root.EN.add({ '拓': 'rubbing', '蠹': 'bookworm', '玄虎': 'black tiger', '玄鳥': 'swallow', '燕': 'swallow', '蕓': 'rue', '蕓草': 'rue', '柱': 'pillar shard', '柱石': 'pillar stone', '撐': 'prop', '拓片': 'rubbing', '蕓囊': 'rue sachet' });
    if (root.EN.addJa) root.EN.addJa({ '蠹': '紙魚', '玄鳥': '燕', '蕓': '芸草', '蕓草': '芸草', '蕓囊': '芸香袋', '撐': '突っ張り', '柱': '柱のかけら' });
  }
  const been = (g) => !!(g.ch2 && g.player.ch2 && g.player.ch2.been);
  if (!G.RECIPES.some(r => r.id === 'tafu')) G.RECIPES.push(
    { id: 'tafu', out: '符紙', n: 2, need: { '拓片': 1 }, sta: 2, cat: '材料', ch2: true, when: (g) => been(g) && g.count('拓片') > 0, title: '拓片抄符紙', enTitle: 'Talisman sheets from a rubbing', jaTitle: '拓片から符紙',
      note: '拓片一張抄成兩張符紙：紙背也有傳送用的紙', enNote: 'One rubbing makes two talisman sheets: travel paper from under the paper', jaNote: '拓片一枚で符紙二枚：紙の裏でも転送の紙が手に入る' },
    { id: 'yunnang', out: '蕓囊', n: 1, need: { '蕓': 3, '麻布': 1 }, sta: 2, cat: '材料', ch2: true, when: been,
      note: '帶在囊裡，蠹不近身', enNote: 'Carried in your bag, it keeps bookworms away', jaNote: '袋に入れておけば紙魚が寄ってこない' },
    { id: 'cheng', out: '撐', n: 1, need: { '柱石': 2, '木': 1 }, sta: 4, cat: '居所', ch2: true, when: been,
      note: '立在地縫三格內：翻紙時慢一成半（最多兩根）', enNote: 'Stood within 3 tiles of the rift: the paper turns 15% slower (two at most)', jaNote: '裂け目から三マス以内に立てる：紙のめくれが一割五分遅くなる（二本まで）' });
  if (root.CH2_LIFE) Object.assign(root.CH2_LIFE.DROPS, { '玄虎': ['玄皮', 1] });

  // ---------- 每一幀（back.js 的 tick 在紙背時呼叫） ----------
  const near = (B, id) => (B.knots || []).find(k => k.id === id);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function tick(C, g, dt) {
    if (C.mode === 'first') return;   // 網頁版只放第一段
    const p = g.player, B = C.back, E = C.backEnts, s = C.st(); if (!B || !E || p.dead) return;
    for (const e of E.list) { if (e.swapCD > 0) e.swapCD = Math.max(0, e.swapCD - dt); if (e.gnawCD > 0) e.gnawCD = Math.max(0, e.gnawCD - dt); if (e.roarCD > 0) e.roarCD = Math.max(0, e.roarCD - dt); }
    C.kinT = (C.kinT || 0) - dt; if (C.kinT <= 0) { C.kinT = 2; spawn(C, g); }
    tuo(C, g); du(C, g); hu(C, g);
  }
  function free(C, g, type, x, y) { const E = C.backEnts, p = g.player; return E.canStand(type, x, y, true) && !E.at(x, y) && !(p.x === x && p.y === y) && (type === '燕' || !C.back.rootAt(x, y)); }   // 根下那一圈別的生靈不生；燕子就是在根上築巢
  function around(C, g, type, cx, cy, r0, r1, ok) { for (let i = 0; i < 30; i++) { const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r); if (free(C, g, type, x, y) && (!ok || ok(x, y))) return [x, y]; } return null; }
  function spawn(C, g) {
    const p = g.player, B = C.back, E = C.backEnts, s = C.st(), day = g.day(), count = (t, r) => E.list.filter(e => e.type === t && U.cheb(e.x, e.y, p.x, p.y) <= r).length;
    const sw = near(B, 'SW'), se = near(B, 'SE'), a = B.anchor;
    if (sw && dist(p, sw) <= TUO.region && !count('拓', TUO.near) && !(s.tuoT > day - 1)) {   // 拓：在人旁邊十格處，照一條直的軸左右相反
      for (const sx of [1, -1]) { const x = p.x + sx * TUO.gap; if (free(C, g, '拓', x, p.y)) { E.add('拓', x, p.y, { moveT: 99, swapCD: 1, fx: -sx, fy: 0 }); if (!s.tuoTip) { s.tuoTip = 1; g.toast(T_('拓', 'A rubbing', '拓'), T_('黑紙上浮出一個白的人形，學你站著——是你下來時留在紙背的拓影。牠照你的步子走，可是左右相反；碰著了就跟你換位置。打不死；引牠踩進黑水，墨就化了。', 'A white figure rises out of the black paper, standing as you stand: the rubbing you left on the back of the paper when you came down. It copies your steps, mirrored left for right; if it touches you, you swap places. It cannot be killed; lead it into black water and its ink will run.', '黒い紙から白い人影が浮かび、お前と同じ姿で立っている——下りてきたとき紙の裏に残った拓影だ。お前の歩みをまねるが左右が逆。触れれば入れ替わる。倒せない。黒水に踏みこませれば墨が溶ける。'), 12000, { k: 'meet' }); } break; } }
    }
    if (se && dist(p, se) <= DU.region && count('蠹', 40) < DU.n) { const at = around(C, g, '蠹', p.x, p.y, 12, 20); if (at) E.add('蠹', at[0], at[1], { moveT: 1, gnawCD: DU.cd }); }
    if (a && s.root1 && !(s.huT > day - 1)) { const d = Math.hypot(p.x - a[0], p.y - a[1]); if (d <= HU.far && count('玄虎', 60) < HU.n) { const at = around(C, g, '玄虎', p.x, p.y, 14, 22, (x, y) => Math.hypot(x - a[0], y - a[1]) >= HU.near); if (at) E.add('玄虎', at[0], at[1], { moveT: 1, home: at.slice() }); } }
    if (inSeason(g)) { if (count('燕', YAN.near) < YAN.n) for (const gt of B.gates) { if (dist(p, gt) > YAN.near || E.list.some(e => e.type === '燕' && e.nest === gt.id)) continue; const at = around(C, g, '燕', gt.x, gt.y + 1, 1, 3); if (at) { E.add('燕', at[0], at[1], { moveT: 1, nest: gt.id, home: [gt.x, gt.y + 1] }); if (!s.yanTip) { s.yanTip = 1; g.toast(T_('玄鳥', 'Swallows', '玄鳥'), T_('若木的根上有燕子的巢。七十二候白露「玄鳥歸」——燕子秋天歸到紙背過冬，春分「玄鳥至」再回地上。牠們不打人；跟著飛，找得到你還沒去過的根。', 'There is a swallows’ nest on the Ruomu roots. White Dew brings “the black birds go home”: in autumn the swallows go home to the back of the paper for the winter, and at the Spring Equinox, “the black birds arrive”, they go back above. They harm no one; follow them and you will find roots you have not been to.', '若木の根に燕の巣がある。七十二候の白露「玄鳥帰る」——燕は秋に紙の裏へ帰って冬を越し、春分「玄鳥至る」でまた表へ戻る。人は襲わない。ついて飛べば、まだ行ったことのない根が見つかる。'), 12000, { k: 'meet' }); } if (E.list.filter(e => e.type === '燕').length >= YAN.n) break; } } }
    else E.list = E.list.filter(e => e.type !== '燕');   // 春分以後回地上去了
  }
  function inSeason(g) { const CAL = root.CAL; if (!CAL || !g.world.dayIdx) return false; const tm = CAL.term(g.world.dayIdx()); return (tm.k === 14 && tm.hou >= 1) || tm.k > 14 || tm.k < 3; }   // 白露二候「玄鳥歸」起，到春分初候「玄鳥至」前

  // 拓：人走一步，牠走左右相反的一步（擋住就不動）；踩進黑水就化；碰著人（八鄰）就換位置
  function tuo(C, g) {
    const p = g.player, E = C.backEnts, B = C.back, s = C.st(), last = C.tuoLast; C.tuoLast = [p.x, p.y];
    if (!last) return; const dx = p.x - last[0], dy = p.y - last[1]; if (!dx && !dy) return;
    for (const e of E.list.filter(q => q.type === '拓')) {
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || U.cheb(e.x, e.y, p.x, p.y) > TUO.near) { E.remove(e); continue; }   // 傳走了、離得太遠：散了
      const tx = e.x - dx, ty = e.y + dy, ch = B.get(tx, ty);
      if (ch === '黑') { dissolve(C, g, e, tx, ty); continue; }
      if (E.canStand('拓', tx, ty, true) && !E.at(tx, ty) && !(p.x === tx && p.y === ty)) { e.x = e.rx = tx; e.y = e.ry = ty; e.fx = -dx || e.fx; e.fy = dy || e.fy; }
      if (U.cheb(e.x, e.y, p.x, p.y) <= 1 && !(e.swapCD > 0)) {   // 碰著了：換位置
        const ox = p.x, oy = p.y; p.x = p.rx = p.fromX = e.x; p.y = p.ry = p.fromY = e.y; p.moveT = 0; p.leg = null; e.x = e.rx = ox; e.y = e.ry = oy; e.swapCD = TUO.swapCD; C.tuoLast = [p.x, p.y];
        if (g.stopWalk) g.stopWalk(); if (g.renderer) g.renderer.shake = 0.2; g.fx.push({ type: 'float', x: p.x, y: p.y - 0.7, text: T_('換', 'swap', '入れ替わり'), color: '#d9d2c2', t: 0, dur: 1 });
        if (!s.swapTip) { s.swapTip = 1; g.message(T_('拓碰著你，眼前一翻——你們換了位置。', 'The rubbing touches you and the world flips: you have swapped places.', '拓に触れられ、目の前がひっくり返った——入れ替わった。')); }
      }
    }
  }
  function dissolve(C, g, e, x, y) {
    const s = C.st(); C.backEnts.remove(e); s.tuoT = g.day();
    g.fx.push({ type: 'float', x, y: y - 0.5, text: T_('化', 'dissolved', '溶けた'), color: '#7f9cb4', t: 0, dur: 1.4 });
    const at = g.giveNear('拓片', 1); g.message(T_('拓影一腳踩進黑水，墨就化開了，水面上漂著一張拓片' + (at ? '（囊滿，擱在' + at.where + '）' : '，你撈了起來') + '。', 'The rubbing steps into the black water and its ink runs away; a rubbing floats on the surface' + (at ? ' (your bag is full; it is left ' + at.where + ')' : ', and you fish it out') + '.', '拓影が黒水に踏みこむと墨が溶け、水面に拓片が一枚浮かんだ' + (at ? '（袋がいっぱいなので' + at.where + 'に置いた）' : '。すくい上げた') + '。'));
    if (root.SFX && SFX.learn) SFX.learn();
  }
  // 蠹：帶著蕓囊就退；不然往人那邊爬，爬過的字三成被吃白；挨著三息蛀一下
  const EATS = ['苔', '菌', '土', '礫', '朽', '泥', '蕓'];
  function wards(g) { return (g.player.bag || []).some(q => (ITEMS[q.n] || {}).ward === '蠹'); }
  function du(C, g) {
    const p = g.player, s = C.st();
    for (const e of C.backEnts.list) {
      if (e.type !== '蠹' || U.cheb(e.x, e.y, p.x, p.y) > 1 || e.gnawCD > 0 || wards(g) || (root.CH2_GUIDE && root.CH2_GUIDE.shielded(C, g))) continue;   // v0.10.34 跟著引路人走：不蛀
      e.gnawCD = DU.cd; const hit = gnaw(g); if (!hit) continue;
      g.fx.push({ type: 'float', x: p.x, y: p.y - 0.7, text: T_('蛀', 'gnawed', 'かじられた'), color: '#cdbb98', t: 0, dur: 1 });
      if (!s.duTip) { s.duTip = 1; g.toast(T_('蠹', 'Bookworms', '紙魚'), T_('一群蠹爬上身來，蛀你的「' + hit + '」。牠們吃字的白，也吃衣甲與工具。東南的潮地裡長著蕓草，三株加一塊麻布縫成蕓囊，帶著牠們就不近身（〈夢溪筆談〉「辟蠹殊驗」）。', 'A swarm of bookworms climbs onto you and gnaws your ' + tn(hit) + '. They eat the white out of words, and armour and tools too. Rue grows in the damp of the southeast: three plants and a piece of hemp cloth make a rue sachet, and with it they keep their distance (“it works remarkably well against bookworms”, Mengxi Bitan).', '紙魚の群れが体に這い上がり、「' + tn(hit) + '」をかじっている。字の白も衣甲も道具も食う。南東の湿地に芸草が生えている。三株と麻布一枚で芸香袋を縫えば寄ってこない（〈夢渓筆談〉「蠹を辟くること殊に験あり」）。'), 12000, { warn: true }); }
    }
  }
  function gnaw(g) {   // 蛀一下：身上的衣甲（不算燈帽）掉壽命的百分之一，或具欄裡的工具掉一次；不會蛀到壞
    const p = g.player, cand = [];
    for (const k of ['襯', '褲', '甲', '盔', '靴']) { const s = p.worn && p.worn[k]; if (s) cand.push(['w', s]); }
    for (const s of p.tools || []) if (s && s.dur > 1) cand.push(['t', s]);
    if (!cand.length || g.test) return null;
    const [kind, s] = cand[Math.floor(Math.random() * cand.length)];
    if (kind === 'w') { const life = g.lifeOf(s), cur = s.dur === undefined ? life : s.dur; s.dur = Math.max(1, U.r4(cur - life * DU.armor)); }
    else s.dur = Math.max(1, s.dur - 1);
    g.barSig = ''; return s.n;
  }
  function duAct(C, g, e, p, d) {
    const E = C.backEnts;
    if (wards(g) && d <= DU.ward) { e.moveT = DU.flee; E.stepTo(e, p.x, p.y, true, true); return true; }
    e.moveT = DU.step + Math.random() * 0.2; if (d <= 1) return true;
    if (d <= 24) E.stepTo(e, p.x, p.y, false, true); else E.wander(e, true, null);
    const ch = C.back.get(e.x, e.y); if (EATS.indexOf(ch) >= 0 && Math.random() < DU.eat) C.back.set(e.x, e.y, '白');   // 吃字的白：爬過的地方只剩黑紙
    return true;
  }
  // 玄虎（v0.10.51）：虎視眈眈，其欲逐逐——你面朝牠（左右六十度、十二格內、中間沒擋），牠伏著不動；你一背過身，牠就逼上來，比你走得快；挨著就撲（逍遙：惹了才追）
  function watched(C, g, e) {
    const p = g.player, dx = e.x - p.x, dy = e.y - p.y, L = Math.hypot(dx, dy), fx = p.fx || 0, fy = p.fy || 0, fl = Math.hypot(fx, fy);
    if (!L) return true; if (!fl || L > HU.see) return false;
    return (dx * fx + dy * fy) / (L * fl) >= HU.cone && (!C.back.clear || C.back.clear(p.x, p.y, e.x, e.y));
  }
  function hu(C, g) {   // 頭一回看見牠伏著盯你，說一聲；眈與逐換了就飄一個字（兩息內不再飄）
    const p = g.player, s = C.st(), now = g.world.time;
    for (const e of C.backEnts.list) {
      if (e.type !== '玄虎' || p.dead || U.cheb(e.x, e.y, p.x, p.y) > HU.chase) continue;
      const w = watched(C, g, e), was = e.eyed;
      if (w !== was && !(now - (e.cueAt || -9) < 2)) { e.cueAt = now; g.fx.push({ type: 'float', x: e.x, y: e.y - 0.8, text: w ? T_('眈', 'glare', '眈') : T_('逐', 'stalks', '逐'), color: w ? '#b9b2a4' : G.INK.red, t: 0, dur: 0.9 }); }
      e.eyed = w;
      if (!s.huTip && w) { s.huTip = 1; g.toast(T_('玄虎', 'Black tiger', '玄虎'), T_('玄虎伏在那裡，眼睛跟著你的燈轉。〈頤〉：「虎視眈眈，其欲逐逐。」你看著牠，牠就不動；你一背過身，牠就逼上來，比你走得快，挨著就撲。鑿柱、繫維、轉身走開的時候，記得牠在身後。牠守著天柱斷下來的碎塊（柱）；鑿下來的柱石做成「撐」，立在地縫旁，翻紙時翻得慢一點。', 'The black tiger crouches there, its eyes following your lamp. The Book of Changes: “The tiger glares and glares; its desire is to chase and chase.” While you look at it, it does not move; turn your back and it closes in, faster than you can walk, and springs when it reaches you. When you chip at a shard, tie a cord or turn to walk away, remember it is behind you. It guards the shards of the broken Pillar of Heaven; pillar stone chipped from them makes a prop, which, stood by the rift, slows the turning of the paper.', '玄虎が伏せたまま、目でお前の灯を追っている。〈頤〉「虎視眈眈、其の欲逐逐たり」。見ているあいだは動かない。背を向ければお前より速く迫り、追いつけば飛びかかる。柱を削るとき、維を結ぶとき、背を向けて立ち去るとき、背後にいることを忘れるな。折れた天柱のかけら（柱）を守っている。削り取った柱石で「撐」を作り、裂け目のそばに立てれば、紙の翻りが少し遅くなる。'), 14000, { k: 'meet' }); }
    }
  }
  function huAct(C, g, e, p, d) {
    const E = C.backEnts, lit = g.hasLight(), calm = C.calm() && !(e.provoked > 0);
    if (!p.dead && d <= 1 && !calm) { E.maul(e, g); e.moveT = 0.6; return true; }
    if (!calm && lit && d <= HU.chase) {
      if (watched(C, g, e)) { e.moveT = 0.3; E.faceTo(e, p.x, p.y); return true; }   // 虎視眈眈：被你看著就伏著
      e.moveT = HU.stalk; E.stepTo(e, p.x, p.y, false, true); return true;   // 其欲逐逐：一背過身就逼上來
    }
    e.moveT = 1 + Math.random(); const h = e.home || [e.x, e.y]; if (U.cheb(e.x, e.y, h[0], h[1]) > 8) E.stepTo(e, h[0], h[1], false, true); else E.wander(e, true, null); return true;
  }
  // 玄鳥：后土六格內就飛開；人到六格內，往人還沒去過的根飛、保持在前頭五格；到了就在那裡築巢
  function yanAct(C, g, e, p, d) {
    const E = C.backEnts, B = C.back, s = C.st(), hou = E.list.find(q => q.type === '后土' && U.cheb(q.x, q.y, e.x, e.y) <= YAN.scare);
    if (hou) { e.moveT = YAN.fly; E.stepTo(e, hou.x, hou.y, true, true); if (!e.scared) { e.scared = 1; g.fx.push({ type: 'float', x: e.x, y: e.y - 0.6, text: T_('驚', 'startled', '驚く'), color: '#7f9cb4', t: 0, dur: 1 }); if (!s.yanHou && U.cheb(p.x, p.y, e.x, e.y) <= 10) { s.yanHou = 1; g.message(T_('燕子一見后土，撲稜稜全飛開了。', 'At the sight of Houtu the swallows scatter in a flurry of wings.', '后土を見るなり、燕はばたばたと飛び散った。')); } } return true; }
    e.scared = 0;
    if (!e.target && d <= YAN.guide) { const been = s.roots || {}, t = B.gates.filter(gt => !been[gt.id] && gt.id !== e.nest).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0]; if (t) e.target = t.id; }
    const t = e.target && B.gates.find(gt => gt.id === e.target);
    if (t) {
      if (Math.hypot(e.x - t.x, e.y - t.y) <= 3) { e.nest = t.id; e.home = [t.x, t.y + 1]; e.target = null; e.moveT = 1.5; return true; }   // 到了：在這條根上築巢
      if (d < YAN.ahead) { e.moveT = YAN.fly; E.stepTo(e, t.x, t.y + 1, false, true); } else { e.moveT = 0.5; E.faceTo(e, p.x, p.y); }
      if (d > 16) e.target = null;   // 人沒跟上：回巢
      return true;
    }
    e.moveT = 1.2 + Math.random(); const h = e.home || [e.x, e.y]; if (U.cheb(e.x, e.y, h[0], h[1]) > 3) E.stepTo(e, h[0], h[1], false, true); else E.wander(e, true, null); return true;
  }
  function act(C, g, e, p, d) {
    if (C.mode === 'first') return false;
    if (e.type === '拓') { e.moveT = 99; return true; }   // 拓不自己走，只照人的步子走（tick 裡）
    if (e.type === '蠹') return duAct(C, g, e, p, d);
    if (e.type === '玄虎') return huAct(C, g, e, p, d);
    if (e.type === '燕') return yanAct(C, g, e, p, d);
    return false;
  }
  function kill(C, g, e) {   // back.js 的 kill() 先問這裡
    const E = C.backEnts, s = C.st();
    if (e.type === '玄虎') { E.remove(e); g.stats.kills++; s.huT = g.day(); const got = g.addCourage(20, 'kill'); g.fx.push({ type: 'float', x: e.x, y: e.y - 0.3, text: T_('膽氣 +', 'Courage +', '胆力 +') + g.shown('cour', got), color: G.INK.red, t: 0, dur: 1 }); return true; }
    if (e.type === '蠹') { E.remove(e); g.stats.kills++; g.addCourage(1, 'kill'); return true; }
    if (e.type === '燕') { E.remove(e); const p = g.player; p.san = Math.max(0, p.san - 8); g.message(T_('燕子落在地上，不動了。殺燕不祥：愜意 −8。', 'The swallow drops and lies still. Killing a swallow is ill-omened: ease −8.', '燕が落ちて動かなくなった。燕を殺すのは不吉：愜意 −8。')); return true; }
    if (e.type === '拓') { e.hp = DB['拓'].hp; return true; }
    return false;
  }
  function propK(C) {   // 地縫三格內的撐：紙翻得慢一成半一根，最多兩根（flipTick 問這裡）
    const o = C.riftO && C.riftO(); if (!o || !C.back) return 1; let n = 0;
    for (let y = -PROP.r; y <= PROP.r; y++) for (let x = -PROP.r; x <= PROP.r; x++) if (C.back.get(o.x + x, o.y + y) === '撐') n++;
    return U.r4(1 - PROP.k * Math.min(PROP.max, n));
  }
  root.CH2_KIN = { tick, act, kill, propK, inSeason, gnaw, TUO, DU, HU, PROP, YAN };
})(window);

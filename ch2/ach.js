// 第二章（v0.10.23）：成就「幽都」一組十五個、魔物誌「幽都」十一張（v0.10.40 加窮奇、v0.10.47 加檮杌、v0.10.51 加饕餮）（docs/DAILY.md〈一百七十四〉；使用者定：照提案十五個、遇到就翻開）。
// 這一份在 Steam 上跟著 DLC 走：成就的代號一律 YD_ 開頭（Steamworks 的 API 名，定了別改；src/ach.js 沒裝第二章時也照樣留著這些紀錄）。
// 成就照第一章的規矩：不給任何好處、測試格拿不到（game.js 的 ach()）。條件都看存檔裡的狀態（p.ch2），舊存檔讀進來也補得上。
// 魔物誌照「初見」那一套（p.creatures）：頭一回遇到就翻開；「博物」那一條照舊只算第一章的十二張。
(function (root) {
  'use strict';
  // 第五欄：這一組開了沒。到過紙背（這一局）或拿過「幽都」（哪一局都算）才列出來；起始頁的成就面板沒有局，只看拿過沒有
  const been = () => { try { const X = root.XIEYI, g = X && X.game, s = g && g.player && g.player.ch2; return !!(s && s.been); } catch (e) { return false; } };
  const GROUP = ['youdu', '幽都', 'Youdu', '幽都', (o) => !!(o && o.got && o.got.YD_DOWN) || been()];
  const LIST = [
    { id: 'YD_DOWN', g: 'youdu', ch: '幽', name: '幽都', desc: '順著地維下到紙背。', en: 'Youdu', enDesc: 'Climb down the cord of the earth to the back of the paper.', ja: '幽都', jaDesc: '地維を伝って紙の裏へ下りる。' },
    { id: 'YD_TUBO', g: 'youdu', ch: '伯', name: '伏土伯', desc: '斃一隻守門的土伯。〈招魂〉「土伯九約」。', en: 'The Earl Brought Down', enDesc: 'Slay a Tubo that keeps a root gate. “The Earl of the Earth, nine-coiled” (Summons of the Soul).', ja: '伏土伯', jaDesc: '根の門を守る土伯を一体倒す。〈招魂〉「土伯九約」。' },
    { id: 'YD_ROOT', g: 'youdu', ch: '根', name: '根路', desc: '順著若木的根，從一處根下到另一處根下。', en: 'The Root Road', enDesc: 'Travel along the Ruomu’s roots from one root to another.', ja: '根の路', jaDesc: '若木の根をつたって、ある根の下から別の根の下へ移る。' },
    { id: 'YD_KNOT', g: 'youdu', ch: '維', name: '繫維', desc: '在紙背繫上第一條維。', en: 'A Cord Tied', enDesc: 'Tie your first cord on the back of the paper.', ja: '維を結ぶ', jaDesc: '紙の裏で最初の維を結ぶ。' },
    { id: 'YD_KNOTS', g: 'youdu', ch: '斡', name: '斡維', desc: '繫上東北、西南、東南三條維。〈天問〉「斡維焉繫？」', en: 'Where Are the Cords Tied?', enDesc: 'Tie the northeast, southwest and southeast cords. “Where are the turning cords tied?” (Tianwen)', ja: '斡維', jaDesc: '北東・南西・南東の三本の維を結ぶ。〈天問〉「斡維焉くにか繫る」。' },
    { id: 'YD_TREE', g: 'youdu', ch: '株', name: '長明', desc: '種成第一株長明株。', en: 'Ever-Bright', enDesc: 'Grow your first ever-bright tree.', ja: '長明', jaDesc: '最初の長明株を育て上げる。' },
    { id: 'YD_TREES', g: 'youdu', ch: '隅', name: '四隅皆明', desc: '紙背四角的長明株都長成。', en: 'Four Corners Alight', enDesc: 'Grow ever-bright trees at all four corners of the back of the paper.', ja: '四隅皆明', jaDesc: '紙の裏の四隅すべてに長明株を育て上げる。' },
    { id: 'YD_YEMING', g: 'youdu', ch: '鳴', name: '數日子的人', desc: '替噎鳴辦完他託的四件事。', en: 'The One Who Counts the Days', enDesc: 'Do all four favours Yeming asks of you.', ja: '日を数える者', jaDesc: '噎鳴に頼まれた四つのことをすべて果たす。' },
    { id: 'YD_BAODE', g: 'youdu', ch: '德', name: '報德', desc: '挪開石頭，放了石下的玄狐。', en: 'Repaid Virtue', enDesc: 'Shift the stone and free the black fox pinned beneath it.', ja: '報徳', jaDesc: '石をどけて、下敷きの玄狐を放す。' },
    { id: 'YD_TUO', g: 'youdu', ch: '拓', name: '拓', desc: '用拓片讀出西南壁上的反字。', en: 'Rubbing', enDesc: 'Read the reversed words on the southwestern wall with a rubbing.', ja: '拓', jaDesc: '拓片で南西の壁の裏返しの字を読む。' },
    { id: 'YD_TIDE', g: 'youdu', ch: '潮', name: '退潮', desc: '東南退潮時，拾起漂來的東西。', en: 'The Ebb', enDesc: 'At low tide in the southeast, pick up what drifted down.', ja: '引き潮', jaDesc: '南東の引き潮に、漂ってきたものを拾う。' },
    { id: 'YD_TOU', g: 'youdu', ch: '透', name: '透', desc: '讓光穿過紙：結局「透」。', en: 'Through', enDesc: 'Let the light through the paper: the ending “Through”.', ja: '透', jaDesc: '光に紙を透させる：結末「透」。' },
    { id: 'YD_DUAN', g: 'youdu', ch: '斷', name: '斷', desc: '剪斷四股繩：結局「斷」。', en: 'Severed', enDesc: 'Cut all four strands: the ending “Severed”.', ja: '断', jaDesc: '四本の縄を断つ：結末「断」。' },
    { id: 'YD_FAN', g: 'youdu', ch: '翻', name: '翻', desc: '看著紙翻過去。', hidden: true, hint: '紙有兩面。', en: 'Turned Over', enDesc: 'Watch the paper turn over.', enHint: 'Paper has two sides.', ja: '翻る', jaDesc: '紙がめくれるのを見届ける。', jaHint: '紙には二つの面がある。' },
    { id: 'YD_OMEN', g: 'youdu', ch: '燕', name: '不祥', desc: '在紙背殺了一隻燕。', hidden: true, hint: '燕子跟著天時走。', en: 'Ill Omen', enDesc: 'Kill a swallow on the back of the paper.', enHint: 'Swallows keep to the seasons.', ja: '不祥', jaDesc: '紙の裏で燕を一羽殺す。', jaHint: '燕は天の時に従う。' },
  ];
  if (root.ACH && root.ACH.add) root.ACH.add(LIST, GROUP);

  // ---------- 魔物誌「幽都」九張（v0.10.40 加窮奇）（game.js 載入時照 CH2_CODEX 併進 CODEX；seen 照「初見」p.creatures） ----------
  const met = (t) => (p) => (p.creatures || []).indexOf(t) >= 0;
  const HAI = '〈海內經〉：「北海之內，有山，名曰幽都之山，黑水出焉。其上有玄鳥、玄蛇、玄豹、玄虎、玄孤蓬尾。」';
  const HAI_EN = '“Within the Northern Sea there is a mountain called the Mountain of Youdu, where the Black Water rises. On it are black birds, black snakes, black leopards, black tigers and black foxes with bushy tails.” (Classic of Regions Within the Seas)';
  const HAI_JA = '〈海内経〉「北海の内に山有り、名づけて幽都の山と曰ふ。黒水焉に出づ。其の上に玄鳥・玄蛇・玄豹・玄虎・玄孤蓬尾有り。」';
  const CODEX = [
    { id: '土伯', ch: '伯', ink: '#8a3b2c', name: '土伯', group: '幽都', ch2: true, seen: met('土伯'),
      from: '〈招魂〉：「土伯九約，其角觺觺些。敦脄血拇，逐人駓駓些。」', note: ['后土的侯伯，守著若木的根門；三隻眼，身子九屈。命六百，撲咬二十二。', '燈帽亮著、看得見就十格內追你，摸黑只覺得到三格。追著你就越追越快（逐人駓駓），追久了比你走得還快；身子斷一節就慢一截。', '身上抹了牠的血手印，四十格內都知道你在哪；黑水洗得掉。斃之掉土伯角。'], where: '若木的根門；四維的結旁', hint: '根門口有東西守著。牠看的是光。',
      en: 'Tubo', enFrom: '“The Earl of the Earth, nine-coiled, his horns sharp and pointed; thick-backed, bloody-thumbed, he chases men at a gallop.” (Summons of the Soul)', enNote: ['Houtu’s earl, keeper of the Ruomu’s root gates: three eyes and a body bent in nine coils. Life 600; a maul does 22.', 'If your lamp hat is lit and it can see you, it chases you within ten tiles; in the dark it senses you only within three. Once it is chasing you it gets faster and faster (“chasing people at a gallop”) until it outruns you; each coil you break slows it.', 'Once it has smeared its bloody handprint on you, it knows where you are within forty tiles; black water washes it off. Slay it for a Tubo horn.'], enWhere: 'the root gates of the Ruomu; beside the knots of the four cords', enHint: 'Something keeps the root gates. What it watches is light.',
      jaFrom: '〈招魂〉「土伯九約、其の角觺觺たり。敦脄血拇、人を逐ふこと駓駓たり。」', jaNote: ['后土の侯伯で、若木の根の門を守る。三つの眼、九つに屈した身。命六百、ひと咬み二十二。', '灯の帽子がともっていて見えれば十マス以内まで追ってくる。暗がりでは三マスまでしか気づかない。追いはじめると追うほど速くなり（人を逐ふこと駓駓たり）、やがてお前より速い。一節断つごとに遅くなる。', '血の手形をつけられると、四十マス以内ならどこにいても知られる。黒水で洗い落とせる。倒せば土伯の角を落とす。'], jaWhere: '若木の根の門、四維の結のそば', jaHint: '根の門には守るものがいる。見ているのは光だ。' },
    { id: '玄狐', ch: '狐', ink: '#4f6478', name: '玄狐', group: '幽都', ch2: true, seen: met('玄狐'),
      from: HAI + '「孤」讀作狐。', note: ['蓬尾的狐。學燈的樣子，扮成一盞燈蹲在黑水邊這些險地方，等你走過去。命一百四十。', '走到兩格內牠才露出原形，一溜煙跑了。很少咬人，打牠才回咬。看見一盞不該在那裡的燈，先想想是誰點的。', '斃之掉玄皮。東北報德那一帶最多。'], where: '東北報德之維一帶', hint: '黑水邊有一盞燈。誰點的？',
      en: 'Black fox', enFrom: HAI_EN + ' The “gu” there is read as fox.', enNote: ['A fox with a bushy tail. It passes for a lamp, crouching at the edge of black water and other dangerous places for you to walk over. Life 140.', 'Only when you are two tiles away does it show itself and bolt. It seldom bites, and bites back only if struck. When you see a lamp where no lamp should be, ask who lit it.', 'Slay it for a black pelt. Most common around Repaid Virtue in the northeast.'], enWhere: 'around the cord of Repaid Virtue in the northeast', enHint: 'A lamp glows by the black water. Who lit it?',
      jaFrom: HAI_JA + '「孤」は狐と読む。', jaNote: ['ふさふさの尾の狐。灯のふりをして黒水のほとりなど危ないところにうずくまり、歩み寄るのを待つ。命百四十。', '二マスまで近づくとはじめて正体を見せ、さっと逃げる。めったに咬まない。打てば咬み返す。あるはずのない灯を見たら、誰がともしたのか考えろ。', '倒せば玄皮を落とす。北東の報徳のあたりに多い。'], jaWhere: '北東・報徳の維のあたり', jaHint: '黒水のほとりに灯がひとつ。誰がともした？' },
    { id: '玄豹', ch: '豹', ink: '#4d5560', name: '玄豹', group: '幽都', ch2: true, seen: met('玄豹'),
      from: HAI, note: ['身上的斑在黑紙上像散落的光點。命二百二十，一撲十八。', '只在你的光圈邊上繞，不進光裡；要撲之前暗處先亮兩點紅眼，撲進來咬一口就退回黑裡。', '把光開大，地上擺若華、燈，牠就不近。斃之掉玄皮。西南背陽一帶燈只照得到七成五，牠最得意。'], where: '西南背陽之維一帶', hint: '光圈外面，有兩點紅的。',
      en: 'Black leopard', enFrom: HAI_EN, enNote: ['Its spots look like scattered points of light on the black paper. Life 220; a pounce does 18.', 'It prowls the edge of your light and never steps into it. Before it pounces, two red eyes light up in the dark; it leaps in, bites once, and falls back into the dark.', 'Widen your light, set Ruo flowers or lamps on the ground, and it keeps away. Slay it for a black pelt. In Turned-from-Sun to the southwest your lamp reaches only 75%, and there it is boldest.'], enWhere: 'around the cord of Turned-from-Sun in the southwest', enHint: 'Outside your circle of light, two red points.',
      jaFrom: HAI_JA, jaNote: ['体の斑が黒い紙の上で散らばった光の粒のように見える。命二百二十、ひと跳び十八。', 'お前の光の輪のふちだけを回り、光の中には入らない。跳びかかる前に暗がりで赤い目が二つ光り、飛びこんでひと咬み、また闇へ退く。', '光を大きくし、若華や灯を地面に置けば寄ってこない。倒せば玄皮を落とす。南西の背陽では灯が七割五分しか届かず、いちばん得意になる。'], jaWhere: '南西・背陽の維のあたり', jaHint: '光の輪の外に、赤い点が二つ。' },
    { id: '玄蛇', ch: '蛇', ink: '#3e5a4c', name: '玄蛇', group: '幽都', ch2: true, seen: met('玄蛇'),
      from: HAI, note: ['沉在黑水與淖裡，燈照得到的水面只見一圈圈水紋。命一百八十。', '走到水邊兩格內就冒出來纏住你：走不動，一息掉三點命，兩息半才鬆開；打牠一下也鬆開。東南退潮時水淺，只纏得到一格、纏一半久。', '斃之掉蛇肉。東南常羊一帶最多。'], where: '東南常羊之維一帶的黑水', hint: '黑水面上的水紋，不全是滴下來的。',
      en: 'Black snake', enFrom: HAI_EN, enNote: ['It lies sunk in black water and sludge; where your lamp reaches you see only rings of ripples. Life 180.', 'Come within two tiles of the water and it rises and coils round you: you can’t move and lose 3 life a second until it lets go after two and a half seconds; one blow makes it let go too. At low tide in the southeast the water is shallow: it reaches only one tile and holds half as long.', 'Slay it for snake meat. Most common around Wandering Sheep in the southeast.'], enWhere: 'the black water around the cord of Wandering Sheep in the southeast', enHint: 'Not every ripple on the black water comes from a drip.',
      jaFrom: HAI_JA, jaNote: ['黒水やぬかるみの底に沈んでいて、灯の届く水面には輪になった波紋しか見えない。命百八十。', '水辺から二マス以内に来ると浮かび上がって巻きつく。動けず、一秒ごとに命が三減り、二秒半で放す。ひと打ちでも放す。南東が引き潮のあいだは水が浅く、一マスまでしか届かず、巻く時間も半分。', '倒せば蛇の肉を落とす。南東の常羊のあたりに多い。'], jaWhere: '南東・常羊の維のあたりの黒水', jaHint: '黒水の波紋は、しずくのせいばかりではない。' },
    { id: '拓', ch: '拓', ink: '#6f665a', name: '拓', group: '幽都', ch2: true, seen: met('拓'),
      from: '黑紙白字，就是拓本。你下到紙背時，留在黑紙上的那一張。', note: ['學你走，可是左右相反：你往左它往右，你停它停；擋住了就不動。打不死。', '碰著你就跟你換位置，兩息半內不再換。背陽一帶本來就暗，被換到黑處、換到玄豹旁邊、換到黑水邊，都是麻煩。', '引它一腳踩進黑水，墨一化就散了，留下一張拓片：抄得成兩張符紙，也讀得了西南壁上的反字。一日後才再出來一個。'], where: '西南背陽之維一帶', hint: '你往左走，它往右走。',
      en: 'Rubbing', enFrom: 'White words on black paper: that is what a rubbing is. The one you left on the black paper when you came down.', enNote: ['It copies your steps, but mirrored: you go left, it goes right; you stop, it stops; if blocked, it stays put. It cannot be killed.', 'If it touches you, you swap places, and it won’t swap again for two and a half seconds. Turned-from-Sun is dark already; being swapped into the dark, next to a black leopard, or to the edge of black water is trouble.', 'Lure it into black water and the ink dissolves, leaving a rubbing: it makes two talisman sheets, and it reads the reversed words on the southwestern wall. Another appears only a day later.'], enWhere: 'around the cord of Turned-from-Sun in the southwest', enHint: 'You walk left; it walks right.',
      jaFrom: '黒地に白い字、それが拓本だ。紙の裏へ下りたとき、黒い紙に残してきたもの。', jaNote: ['お前のまねをして歩くが左右が逆だ。お前が左なら右、止まれば止まる。ふさがれれば動かない。倒せない。', '触れればお前と入れ替わり、二秒半は入れ替わらない。背陽はもともと暗い。暗がりへ、玄豹のそばへ、黒水のふちへ入れ替えられるのは厄介だ。', '黒水に踏みこませれば墨が溶けて散り、拓片が一枚残る。符紙二枚に写せるし、南西の壁の裏返しの字も読める。次が出てくるのは一日後。'], jaWhere: '南西・背陽の維のあたり', jaHint: 'お前が左へ行くと、それは右へ行く。' },
    { id: '蠹', ch: '蠹', ink: '#8a7346', name: '蠹', group: '幽都', ch2: true, seen: met('蠹'),
      from: '〈夢溪筆談·辯證一〉：「古人藏書辟蠹用蕓。蕓，香草也，今人謂之七里香者是也。」', note: ['書蟲，成群。吃字的白，爬過的地方只剩一片黑紙。命三十，一下就死。', '挨著你，每隻三息蛀一下：身上一件衣甲掉壽命的百分之一，或具欄裡一件工具掉一次；不會蛀到壞。', '東南的潮地裡長蕓草；三株加一塊麻布縫成蕓囊帶著，蠹不近身。'], where: '東南常羊之維一帶', hint: '爬過的地方，字就沒了。',
      en: 'Bookworm', enFrom: '“The ancients kept bookworms from their books with yun. Yun is a fragrant herb, what people now call seven-li fragrance.” (Mengxi Bitan, “Corrections” I)', enNote: ['Book-eating insects that come in swarms. They eat the white out of words, leaving bare black paper where they crawl. Life 30; one blow kills.', 'Next to you, each gnaws every three seconds: one piece of armour loses 1% of its life, or one tool in your tool slots loses a use. They never gnaw anything to breaking.', 'Rue grows in the damp of the southeast; three plants and a piece of hemp cloth make a rue sachet, and carrying it keeps bookworms away.'], enWhere: 'around the cord of Wandering Sheep in the southeast', enHint: 'Where they crawl, the words are gone.',
      jaFrom: '〈夢渓筆談·弁証一〉「古人書を蔵するに蠹を辟くるに蕓を用ふ。蕓は香草なり、今人の七里香と謂ふ者是れなり。」', jaNote: ['群れをなす書物の虫。字の白を食い、這ったあとには黒い紙だけが残る。命三十、ひと打ちで死ぬ。', 'そばにいれば一匹ごとに三秒にいちどかじる。身につけた衣甲がひとつ寿命の百分の一を失うか、具欄の道具がひとつ一回分減る。壊れるまではかじらない。', '南東の湿地に芸草が生える。三株と麻布一枚で芸香袋を縫って持てば、紙魚は寄ってこない。'], jaWhere: '南東・常羊の維のあたり', jaHint: '這ったあとには、字がない。' },
    { id: '玄虎', ch: '虎', ink: '#5a5248', name: '玄虎', group: '幽都', ch2: true, seen: met('玄虎'),
      from: HAI, note: ['守著天柱斷下來的碎塊。命三百二十，一撲十八。十格內看見燈就追。', '〈頤〉「虎視眈眈，其欲逐逐」：你面朝牠（看得見、十二格內），牠伏著不動，眼睛跟著你；你一背過身，牠就逼上來，比你走得快，挨著就撲。', '斃之掉玄皮。牠守的碎塊（柱）鑿下來是柱石，兩塊加一根木做成「撐」。'], where: '天柱下：地縫二十五到一百六十格內', hint: '看著牠，牠不動；一轉身，牠就到了。',
      en: 'Black tiger', enFrom: HAI_EN, enNote: ['It guards the shards of the broken Pillar of Heaven. Life 320; a pounce does 18. It chases a light it can see within ten tiles.', '“The tiger glares and glares; its desire is to chase and chase” (Book of Changes, Yi): while you face it (in sight, within twelve tiles) it crouches still and its eyes follow you; turn your back and it closes in faster than you walk, and springs when it reaches you.', 'Slay it for a black pelt. The shards it guards chip into pillar stone; two stones and a piece of wood make a prop.'], enWhere: 'under the Pillar: 25 to 160 tiles from the rift', enHint: 'Watch it and it keeps still; turn away and it is upon you.',
      jaFrom: HAI_JA, jaNote: ['折れた天柱のかけらを守る。命三百二十、ひと跳び十八。十マス以内に灯が見えれば追ってくる。', '〈頤〉「虎視眈眈、其の欲逐逐たり」：向き合っていれば（見えていて十二マス以内）伏せて動かず、目だけがお前を追う。背を向ければお前より速く迫り、追いつけば飛びかかる。', '倒せば玄皮を落とす。守っているかけら（柱）を削れば柱石、二つと木一本で「突っ張り」になる。'], jaWhere: '天柱の下：裂け目から二十五〜百六十マス', jaHint: '見ていれば動かず、背を向ければもうそこにいる。' },
    { id: '玄鳥', ch: '燕', ink: '#3a3f4a', name: '玄鳥', group: '幽都', ch2: true, seen: met('燕'),
      from: HAI + '七十二候：白露「玄鳥歸」，春分「玄鳥至」。', note: ['燕子。不打人。白露二候「玄鳥歸」起到春分「玄鳥至」以前，在紙背過冬，在若木的根上築巢。', '人到六格內，牠往你還沒去過、最近的那條根飛，保持在你前頭五格；跟上了，就在那條根上另築一個巢。', '一見后土就飛開。殺燕不祥：愜意 −8。'], where: '若木的根上（白露到春分）', hint: '秋天地上的燕子，去了哪裡？',
      en: 'Black bird (swallow)', enFrom: HAI_EN + ' Of the seventy-two pentads, White Dew brings “the black birds go home” and the Spring Equinox “the black birds arrive”.', enNote: ['The swallow. It never attacks. From the second pentad of White Dew, “the black birds go home”, until the Spring Equinox’s “the black birds arrive”, it winters on the back of the paper, nesting on the Ruomu’s roots.', 'Come within six tiles and it flies toward the nearest root you haven’t been to, keeping five tiles ahead of you; follow it there and it builds another nest on that root.', 'It flies off the moment it sees Houtu. Killing a swallow is ill-omened: ease −8.'], enWhere: 'on the Ruomu’s roots (White Dew to the Spring Equinox)', enHint: 'Where do the swallows go when autumn comes?',
      jaFrom: HAI_JA + '七十二候、白露「玄鳥帰る」、春分「玄鳥至る」。', jaNote: ['つばめ。人を襲わない。白露の次候「玄鳥帰る」から春分の「玄鳥至る」まで紙の裏で冬を越し、若木の根に巣をかける。', '六マス以内に近づくと、お前がまだ行っていないいちばん近い根へ飛び、五マス先を保つ。ついていけば、その根に新しい巣をかける。', '后土を見ると飛び去る。燕を殺すのは不吉：愜意 −8。'], jaWhere: '若木の根の上（白露から春分まで）', jaHint: '秋に表のつばめは、どこへ行くのだろう。' },
    { id: '窮奇', ch: '窮', ink: '#8a5a3c', name: '窮奇', group: '幽都', ch2: true, seen: met('窮奇'),   // v0.10.40 四凶之一
      from: '〈海內北經〉：「窮奇狀如虎，有翼，食人從首始。」〈左傳·文公十八年〉：「少皞氏有不才子……謂之窮奇。」', note: ['四凶之一，卡在大玄塊尖的大廳裡，西北繫上才醒。命一千五起（照難度最多兩千二），一咬二十。', '挨著你先縮身、頭上冒紅「首」：一撲撲頭（二十六），燈帽滅十二息。隔著四到十六格振翅飛起，壁擋不住牠，落到你背後，再從後面撲首。', '看見牠飛起來就轉身。不離塊尖，走出四十八格牠縮回縫裡、命又滿了。斃之，往東北玄丘的關開。'], where: '大玄塊尖的大廳（三點鐘那頭、靠圓心）', hint: '生翼的虎，先撲頭。',
      en: 'Qiongqi', enFrom: '“Qiongqi looks like a tiger, has wings, and eats people head first.” (Classic of Regions Within the Seas, North) “Shaohao had a worthless son… they called him Qiongqi.” (Zuozhuan, Duke Wen 18)', enNote: ['One of the Four Fiends, wedged in the great hall at the tip of Daxuan; it wakes once the northwest cord is tied. Life 1500 and up (at most 2200, by difficulty); a bite does 20.', 'Next to you it crouches and a red 首 rises over your head: it springs at your head (26) and your lamp hat goes out for twelve seconds. From four to sixteen tiles it rises on its wings; walls do not stop it, and it lands behind you to spring at your head from behind.', 'When you see it rise, turn round. It never leaves the tip; go more than forty-eight tiles and it shrinks back into the seam at full life. Slain, it opens the gate to Xuanqiu in the northeast.'], enWhere: 'the great hall at the tip of Daxuan (toward three o’clock, near the centre)', enHint: 'A winged tiger that goes for the head.',
      jaFrom: '〈海内北経〉「窮奇は状虎の如く、翼有り、人を食ふに首より始む。」〈左伝·文公十八年〉「少皞氏に不才の子有り……之を窮奇と謂ふ。」', jaNote: ['四凶のひとつ。大玄の先の大広間に挟まり、北西を結ぶと目を覚ます。命千五百から（難易度で最大二千二百）、ひと噛み二十。', 'そばにいるとまず身を縮め、頭上に赤い「首」：頭に飛びかかり（二十六）、灯の帽子が十二秒消える。四〜十六マス離れると羽ばたいて舞い上がり、壁を越えてお前の背後に降り、後ろから頭を襲う。', '舞い上がったら振り向け。先から離れず、四十八マスより遠ざかると縫い目へ引っこみ、命が満ちる。倒せば北東の玄丘への関が開く。'], jaWhere: '大玄の先の大広間（三時の方角、中心寄り）', jaHint: '翼ある虎、まず頭を襲う。' },
    { id: '檮杌', ch: '檮', ink: '#7a6a4c', name: '檮杌', group: '幽都', ch2: true, seen: met('檮杌'),   // v0.10.47 四凶之二
      from: '〈左傳·文公十八年〉：「顓頊有不才子，不可教訓，不知話言，告之則頑，舍之則嚚，傲很明德，以亂天常，天下之民謂之檮杌。」', note: ['四凶之一，卡在玄丘塊尖的大廳裡，東北報德繫上才醒。命一千八起（照難度往上加），一咬二十二，走得慢。', '告之則頑：同一樣兵器連打，第二下只吃七成五、第三下五成、再往後兩成五；換一樣兵器就重新算。', '舍之則嚚：五息沒打到牠，牠鼓起喉嚨（頭上一個紅「嚚」），一息多以後一吼，六格內命 −14、手上的兵器脫手，落到三格外。斃之，往大幽的關開。'], where: '玄丘塊尖的大廳（十一點鐘那頭、靠圓心）', hint: '越打越頑，不打就吼。',
      en: 'Taowu', enFrom: '“Zhuanxu had a worthless son who could not be taught and did not understand speech; told, it grew stubborn, left alone, it bawled; it scorned bright virtue and threw the order of heaven into disorder, and the people under heaven called it Taowu.” (Zuozhuan, Duke Wen 18)', enNote: ['One of the Four Fiends, wedged in the great hall at the tip of Xuanqiu; it wakes once the northeast cord is tied. Life 1800 and up (more by difficulty); a bite does 22; it moves slowly.', 'Told, it grows stubborn: hit it again with the same weapon and the second blow does 75%, the third 50%, after that 25%; switch weapons and it starts over.', 'Left alone, it bawls: five seconds without being hit and its throat swells (a red 嚚 over its head); a second and more later it roars, and within six tiles you lose 14 life and your weapon flies out of your hand to land three tiles off. Slain, it opens the gate to Dayou.'], enWhere: 'the great hall at the tip of Xuanqiu (toward eleven o’clock, near the centre)', enHint: 'More stubborn with every blow; roars if left alone.',
      jaFrom: '〈左伝·文公十八年〉「顓頊に不才の子有り、教訓すべからず、話言を知らず、之に告ぐれば則ち頑、之を舎けば則ち嚚、明徳を傲很し、以て天常を乱る。天下の民、之を檮杌と謂ふ。」', jaNote: ['四凶のひとつ。玄丘の先の大広間に挟まり、北東の報徳を結ぶと目を覚ます。命千八百から（難易度で上がる）、ひと噛み二十二、動きは遅い。', '之に告ぐれば則ち頑：同じ武器で打ち続けると、二打目は七割五分、三打目は五割、そのあとは二割五分しか効かない。武器を持ち替えれば元どおり。', '之を舎けば則ち嚚：五秒打たれずにいると喉がふくらみ（頭上に赤い「嚚」）、一秒あまりで吼える。六マス以内では命 −14、手の武器が飛んで三マス先に落ちる。倒せば大幽への関が開く。'], jaWhere: '玄丘の先の大広間（十一時の方角、中心寄り）', jaHint: '打つほど頑な、放てば吼える。' },
    { id: '饕餮', ch: '饕', ink: '#6e5a34', name: '饕餮', group: '幽都', ch2: true, seen: met('饕餮'),   // v0.10.51 四凶之三
      from: '〈左傳·文公十八年〉：「縉雲氏有不才子，貪于飲食，冒于貨賄，侵欲崇侈，不可盈厭，聚斂積實，不知紀極……謂之饕餮。」《呂氏春秋·先識》：「周鼎著饕餮，有首無身，食人未咽，害及其身，以言報更也。」', note: ['四凶之一，卡在大幽塊尖的大廳裡，大幽的東南或西南繫上一條就醒。命兩千四起（照難度往上加），只有頭，不走；刀兵完全傷不了牠。命不回滿：走開再來，傷還在。', '不可盈厭：頭上的「飽」「饞」「饕」一直往上漲，越餓咬得越遠（一、二、三格）、越勤、越狠。咬的是你手上的東西：土伯角、柱石、角燈，飽時吐出來，饞時牠自傷一成二、饕時兩成五（你也挨半口）。', '拿著吃的，牠吞了就不咬你，饑退一截，可是不回命也不受傷；別的，咬你一口，還從囊裡叼走一樣東西。斃之，叼走的全吐出來。'], where: '大幽塊尖的大廳（七點鐘那頭、靠圓心）', hint: '只有頭。餓極了，連自己都咬。',
      en: 'Taotie', enFrom: '“Jinyun had a worthless son, greedy for food and drink, covetous of goods and bribes, grasping and extravagant, never to be sated, hoarding and amassing, knowing no limit… they called him Taotie.” (Zuozhuan, Duke Wen 18) “The Zhou cauldrons bear the taotie: a head and no body; it eats a man, and before it can swallow, the harm reaches its own body — a warning of retribution.” (Lüshi Chunqiu, Foresight)', enNote: ['One of the Four Fiends, wedged in the great hall at the tip of Dayou; it wakes once either Dayou cord, southeast or southwest, is tied. Life 2400 and up (more by difficulty); only a head, it never moves, and blades do nothing at all to it. Its life never refills: leave and come back and the wounds remain.', 'Never to be sated: the word over its head climbs from sated to craving to ravenous, and the hungrier it is the further it bites (one, two, three tiles), the more often and the harder. It bites what you hold: a Tubo horn, pillar stone or horn lantern is spat out when it is sated, hurts it by 12% when craving and 25% when ravenous (you take half a bite).', 'Hold food and it swallows it and leaves you alone, its hunger dropping a long way, but food neither heals nor hurts it; hold anything else and it bites you and snatches something from your bag. Slain, it gives back everything it took.'], enWhere: 'the great hall at the tip of Dayou (toward seven o’clock, near the centre)', enHint: 'Only a head. Hungry enough, it bites itself.',
      jaFrom: '〈左伝·文公十八年〉「縉雲氏に不才の子有り、飲食を貪り、貨賄を冒し、侵欲崇侈にして、盈厭すべからず、聚斂積実して、紀極を知らず……之を饕餮と謂ふ。」『呂氏春秋·先識』「周鼎に饕餮を著す、首有りて身無し、人を食らひて未だ咽まざるに、害其の身に及ぶ、以て報更を言ふなり。」', jaNote: ['四凶のひとつ。大幽の先の大広間に挟まり、大幽の南東か南西を一本結ぶと目を覚ます。命二千四百から（難易度で上がる）。頭だけで動かず、刃はまったく効かない。命は戻らない：離れて戻っても傷はそのまま。', '盈厭すべからず：頭上の「飽」「饞」「饕」が上がり続け、飢えるほど遠くまで（一・二・三マス）、しげく、強く噛む。噛むのは手に持ったもの：土伯角・柱石・角灯は、飽なら吐き出し、饞なら自分を一割二分、饕なら二割五分傷つける（お前も半口噛まれる）。', '食べ物を持てば呑んでお前には噛みつかず、飢えも下がるが、命は戻らず傷もつかない。そのほかは噛みつかれ、袋から一つくわえていかれる。倒せば、くわえていったものをみな吐き出す。'], jaWhere: '大幽の先の大広間（七時の方角、中心寄り）', jaHint: '頭だけ。飢えきれば、自分にさえ噛みつく。' },
  ];
  root.CH2_CODEX = { group: '幽都', en: 'Youdu', ja: '幽都', list: CODEX };

  // ---------- 條件（每一息看一次存檔裡的狀態） ----------
  const tied = (s, ids) => ids.every(id => (s.knots || {})[id]);
  const grown = (s, id) => { const t = (s.trees || {})[id]; return !!(t && t.grown); };
  const COND = {
    YD_DOWN: (s) => !!s.been,
    YD_TUBO: (s) => (s.tuboN || 0) > 0 || Object.keys(s.tubo || {}).length > 0,   // v0.10.28（整體糾察）tuboN 是 v0.10.23 才記的；以前的存檔斃過守結的土伯記在 s.tubo，照那個補
    YD_ROOT: (s) => (s.rootN || 0) > 0,
    YD_KNOT: (s) => !!s.nw || Object.keys(s.knots || {}).length > 0,   // v0.10.48 自查：v0.10.39 起第一條一定是西北（記在 s.nw，不在 knots），原本繫了西北拿不到
    YD_KNOTS: (s) => tied(s, ['NE', 'SW', 'SE']),
    YD_TREE: (s) => Object.keys(s.trees || {}).some(id => grown(s, id)),
    YD_TREES: (s) => ['NE', 'SW', 'SE', 'NW'].every(id => grown(s, id)),
    YD_YEMING: (s) => ((s.yeming || {}).job || 0) >= 4,
    YD_BAODE: (s) => (s.ev || {}).ne === 'freed',
    YD_TUO: (s) => !!(s.ev || {}).sw,
    YD_TIDE: (s) => !!(s.ev || {}).se,
    YD_TOU: (s) => !!(s.end && s.end.kind === 'tou'),
    YD_DUAN: (s) => !!(s.end && s.end.kind === 'duan'),
    YD_FAN: (s) => (s.fanN || 0) > 0,
    YD_OMEN: (s) => (s.yanN || 0) > 0,
  };
  function scan(C, g) {   // 回新拿到的代號（拿過的、測試格不算）
    const s = g.player && g.player.ch2, A = root.ACH, out = []; if (!s || !A || !g.ach) return out;
    for (const id in COND) { if (A.has(id)) continue; let ok = false; try { ok = !!COND[id](s); } catch (e) { ok = false; } if (ok && g.ach(id)) out.push(id); }
    return out;
  }
  function tick(C, g, dt) {
    C.achT = (C.achT || 0) - dt; if (C.achT > 0) return; C.achT = 1;
    if (g.under() && g.player && !g.player.codex) g.player.codex = {};   // 到了紙背，見聞錄的魔物誌就打開（第一章是斃了第一頭蜃才開）
    scan(C, g);
  }
  function killed(C, g, e) {   // back.js 的 kill() 先告訴這裡：記下斃過幾隻土伯、殺過幾隻燕
    const s = C.st(); if (!e) return;
    if (e.type === '土伯') s.tuboN = (s.tuboN || 0) + 1;
    if (e.type === '燕') s.yanN = (s.yanN || 0) + 1;
  }
  function note(C, what) { const s = C.st(); if (what === 'root') s.rootN = (s.rootN || 0) + 1; if (what === 'fan') s.fanN = (s.fanN || 0) + 1; }   // 走過根路、看過「翻」
  root.CH2_ACH = { LIST, GROUP, COND, CODEX, tick, scan, killed, note };
})(window);

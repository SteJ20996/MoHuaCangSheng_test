// 第二章（v0.10.0 地維）：紙背——幽都。黑紙白字、極夜、同一個鐘（docs/DAILY.md〈一百三十〉–〈一百四十八〉）
// 這一份在 Steam 上是 DLC 的內容（ch2/ 整個資料夾就是那個 depot）；本體只經 window.CH2.attach(game) 接它，沒有就照舊只有地上。
// 紙背是另一張 World（BackWorld）：座標跟地上一一對應（若木正下方就是若華），走地維時 game.world、game.ents 整組換過去，時間照同一個鐘接著走。
(function (root) {
  'use strict';
  const U = root.U, G = root.G, DB = G.DB, World = root.World, Entities = root.Entities;
  const tr = root.tr, tn = root.tn || ((s) => s);
  const CH = World.CH;

  // ---------- 紙背的字（v0.10.0）：只在紙背出現；黑紙白字，顏色照 BACK_INK 重配（不是照反，〈一百三十四〉） ----------
  const TILES = {
    '壁': { s: 16, walk: 0, kind: 'rock', opaque: true, flavor: '紙背的石壁。地上的字化成泥、往低處流，一層一層壓成的。擋路也擋光。', enFlavor: 'A stone wall on the back of the paper, pressed layer upon layer from the words above that melted into mud and ran downward. It blocks your way and your light.', jaFlavor: '紙の裏の石壁。表の字が泥に溶けて低いほうへ流れ、幾重にも押し固められたもの。道も光もさえぎる。' },
    '苔': { s: 9, walk: 1, kind: 'ground', flavor: '苔。紙背潮，貼著石長；若華附近長得最密。', enFlavor: 'Moss. The back of the paper is damp; it grows close to the stone, thickest near the Ruo flowers.', jaFlavor: '苔。紙の裏は湿っていて、石に張りついて生える。若華のあたりがいちばん濃い。' },
    '菌': { s: 12, walk: 1, kind: 'ground', flavor: '菌。不見天日也長得出來的東西。', enFlavor: 'Fungus: something that grows without ever seeing the sky.', jaFlavor: '菌。日の目を見なくても育つもの。' },
    '淖': { s: 11, walk: 0.5, kind: 'ground', flavor: '淖：爛泥。共工從前在地裡游過，留下的地道底下都是這個；走得慢。', enFlavor: 'Sludge. Gonggong once swam through the earth, and the tunnels he left are floored with it. Slow going.', jaFlavor: '淖：ぬかるみ。共工がかつて地中を泳いだ跡の地道の底はみなこれ。歩きにくい。' },
    '泥': { s: 8, walk: 0.8, kind: 'ground', flavor: '泥：化掉的字。第一章被水泡開的字，墨往低處流，透到紙背就成了這個。', enFlavor: 'Mud: melted words. Words soaked loose by water above let their ink run down, and on the back of the paper this is what they become.', jaFlavor: '泥：溶けた字。表で水にふやけた字の墨が低いほうへ流れ、紙の裏に染みてこうなった。' },
    '根': { s: 10, walk: 0, kind: 'object', flavor: '若木的根，從頭頂垂下來。地上那棵若木就在正上方。', enFlavor: 'A root of the Ruomu tree hanging from above. The Ruomu tree on the surface stands right overhead.', jaFlavor: '若木の根が頭上から垂れ下がっている。表の若木がちょうど真上にある。' },
    '華': { s: 12, walk: 0, kind: 'object', light: 2.5, lightCol: [246, 220, 140], flavor: '若華：若木根梢的花，自己亮著。〈天問〉「羲和之未揚，若華何光？」太陽不來，它也亮。', enFlavor: 'A Ruo flower at the tip of a Ruomu root, glowing on its own. “Before Xihe has risen, how does the Ruo flower shine?” (Tianwen). The sun never comes here, and still it shines.', jaFlavor: '若華：若木の根の先に咲く花で、自ら光っている。〈天問〉「羲和の未だ揚がらざるに、若華何ぞ光る」。日は来ないが、それでも光る。' },
    '黑': { s: 12, walk: 0.6, kind: 'ground', name: '黑水', flavor: '黑水：〈海內經〉「黑水出焉」。紙背的水是黑的，化掉的墨都流到這裡。走得慢；土伯抹上的血手印，在這裡洗得掉。人走得出來，身上帶的不濕不壞；站在黑水裡扔的東西，沉下去就沒了。', enFlavor: 'Black water: “the Black Water rises there” (Classic of Regions Within the Seas). On the back of the paper the water is black; all the melted ink drains into it. Slow going; the bloody handprint a Tubo smears on you washes off here. You can wade out again, and what you carry stays dry and whole; but whatever you discard while standing in it sinks and is gone.', jaFlavor: '黒水：〈海内経〉「黒水焉に出づ」。紙の裏の水は黒く、溶けた墨がみなここへ流れこむ。足が遅くなる。土伯になすりつけられた血の手形は、ここで洗い落とせる。人は歩いて出られ、身につけたものは濡れも傷みもしない。ただ、黒水の中で捨てた物は沈んで二度と戻らない。' },   // v0.10.2
  };
  // v0.10.9 四維（〈一百五十八〉〈一百六十一〉）：紙背四角各一條斷了的維；繫上了就成「結」
  TILES['維'] = { s: 14, walk: 0, kind: 'object', name: '斷維', flavor: '斷了的地維：一頭從石裡伸出來，斷口毛毛的。〈天文訓〉「天柱折，地維絕」。拿麻搓成繩接上，面向它按 E 繫。', enFlavor: 'A broken cord of the earth: one end juts from the rock, frayed where it snapped. “The Pillar of Heaven broke, the cords of the earth snapped” (Tianwen). Twist hemp into rope to splice it; face it and press E to tie it.', jaFlavor: '断たれた地維：片方の端が石から突き出て、切り口がほつれている。〈天文訓〉「天柱折れ、地維絶ゆ」。麻を撚って縄にすれば継げる。向かって E で結ぶ。' };
  TILES['結'] = { s: 12, walk: 0, kind: 'object', light: 3, lightCol: [240, 214, 150], name: '維結', flavor: '繫上了的地維：麻繩把斷口接起來，打了一個結，微微亮著。', enFlavor: 'A tied cord of the earth: hemp rope splices the break in a knot that glows faintly.', jaFlavor: '結び直した地維：麻縄が切り口をつなぎ、結び目がほのかに光っている。' };
  TILES['株'] = { s: 10, walk: 0, kind: 'object', light: 2.5, lightCol: [222, 234, 246], name: '長明株', flavor: '長明株：種在繫好的維旁的若華，往上長、穿過紙，把地上的天光帶下來。地上白天它就亮，入夜它就暗；紙背只有它底下分得出晝夜。', enFlavor: 'An ever-bright tree: a Ruo flower planted beside a tied cord that grew up through the paper and brings the daylight above down with it. When it is day above, it shines; when night falls, it dims. On the back of the paper, only beneath it can you tell day from night.', jaFlavor: '長明株：結び直した維のそばに植えた若華が上へ伸び、紙を突き抜けて、表の天の光を連れてきたもの。表が昼なら明るく、夜になれば暗くなる。紙の裏で昼と夜の区別がつくのは、その下だけ。' };   // v0.10.12
  // v0.10.39 紙背拆三塊（使用者定，〈一百九十〉）：塊與塊之間的縫是骨、圓心是囟、縫上的口子是關（卡著，打完那一塊的老怪才開）、寬道的硬地是坦
  TILES['骨'] = { s: 10, walk: 0, kind: 'rock', opaque: true, flavor: '骨：紙背三塊之間的縫。天柱折、地維絕，紙背裂成三塊（大玄、玄丘、大幽），裂口長成了骨，犬牙交錯地咬在一起。比壁還硬，打不碎、鑿不穿。', enFlavor: 'Bone: the seam between the three plates of the back of the paper. When the pillar of heaven broke and the cords of the earth snapped, the back split into three plates (Daxuan, Xuanqiu, Dayou), and the cracks grew into bone, their teeth locked into each other. Harder than the stone walls: it can’t be broken or dug through.', jaFlavor: '骨：紙の裏の三枚のあいだの縫い目。天柱が折れ地維が絶えて、紙の裏は三枚（大玄・玄丘・大幽）に裂け、裂け目が骨になって、犬の牙のように噛み合っている。石壁より硬く、砕けず掘れない。' };
  TILES['囟'] = { s: 6, walk: 0, kind: 'rock', opaque: true, flavor: '囟：三塊紙在中央會合的地方，像嬰孩頭頂還沒長合的那一塊。封著，進不去。', enFlavor: 'The fontanel: where the three plates meet in the middle, like the soft spot on a baby’s head that hasn’t closed. It is sealed; you can’t get in.', jaFlavor: '囟：三枚の紙が真ん中で会うところ。赤子の頭のまだ閉じていない所のようだ。塞がっていて入れない。' };
  // v0.10.46（使用者定，DAILY〈一百九十七〉）紙背三塊的名字：〈海內經〉「北海之内，有山，名曰幽都之山，黑水出焉。其上有玄鳥、玄蛇、玄豹、玄虎、玄狐蓬尾。有大玄之山。有玄丘之民。有大幽之國。」照原文的先後配走的先後
  const PLATES = [   // 照 plateAt() 的號：0 地縫那一塊（西，第一幕）、1 東南西南那一塊（南，第三幕）、2 東北那一塊（東，第二幕）
    { zh: '大玄', en: 'Daxuan', ja: '大玄', d: ['紙背的第一塊。天柱的根扎在這裡：地縫、黑水、第一條若木的根，西北的蹏通之維也繫在這裡。〈海內經〉：「有大玄之山。」', 'The first plate of the back of the paper. The root of the Pillar goes down here: the rift, the black water, the first Ruomu root, and the northwest cord, Passing Hooves. The Classic of Regions Within the Seas: “There is the Mountain of Great Darkness.”', '紙の裏の一枚目。天柱の根がここに下りている：裂け目、黒水、一本目の若木の根、そして北西の蹏通の維。〈海内経〉に「大玄の山有り」。'] },
    { zh: '大幽', en: 'Dayou', ja: '大幽', d: ['紙背南邊那一塊，最深、最黑。東南的常羊之維、西南的背陽之維都在這裡。〈海內經〉：「有大幽之國。」', 'The southern plate of the back of the paper, the deepest and darkest. Both the southeast cord, Wandering Sheep, and the southwest cord, Turned-from-Sun, are here. The Classic of Regions Within the Seas: “There is the Country of Great Gloom.”', '紙の裏の南の一枚、いちばん深く、いちばん暗い。南東の常羊の維も、南西の背陽の維もここにある。〈海内経〉に「大幽の国有り」。'] },
    { zh: '玄丘', en: 'Xuanqiu', ja: '玄丘', d: ['紙背東北那一塊。報德之維在這裡。〈海內經〉：「有玄丘之民。」', 'The northeast plate of the back of the paper. The cord of Repaid Virtue is here. The Classic of Regions Within the Seas: “There are the people of the Dark Mound.”', '紙の裏の北東の一枚。報徳の維がここにある。〈海内経〉に「玄丘の民有り」。'] },
  ];
  TILES['關'] = { s: 19, walk: 0, kind: 'rock', opaque: true, flavor: '關：骨縫上的一道口子，被一副大骨頭卡死了，推不開、撬不動。這一塊的老怪不倒，它不會開。', enFlavor: 'A gate in the bone seam, jammed shut by a great bone: it won’t push open or pry loose. Until the old fiend of this plate falls, it stays shut.', jaFlavor: '關：骨の縫い目の口。大きな骨が挟まって動かない。押しても抉っても開かない。この一枚の古い怪物が倒れるまで開かない。' };
  TILES['坦'] = { s: 8, walk: 1, kind: 'ground', flavor: '坦：寬道上的硬地。泥早乾了、壓實了，走起來不費力。寬道把根、維、大廳串在一起。', enFlavor: 'Hard road: the floor of a wide road. The mud dried and packed down long ago, and it is easy going. Wide roads string the roots, the cords and the great halls together.', jaFlavor: '坦：広い道の固い地面。泥はとうに乾いて踏み固められ、歩きやすい。広い道は根と維と大広間をつないでいる。' };
  TILES['碣'] = { s: 13, walk: 0, kind: 'object', ink: '#cdbf9f', flavor: '斷碑：天柱斷的時候碎了的一方古碑，半截掉到紙背。字刻得深，摸得出來；面向它按 E 讀。', enFlavor: 'A broken stele: an old stone that shattered when the Pillar broke, half of it falling through to the back of the paper. The carving is deep enough to feel; face it and press E to read.', jaFlavor: '断碑：天柱が折れたときに砕けた古い碑。半分が紙の裏に落ちた。字は深く刻まれていて、手で触れればわかる。向いて E で読む。' };   // v0.10.44 線索三之一
  const TILE_EN = { '碣': 'broken stele', '骨': 'bone seam', '囟': 'fontanel', '關': 'seam gate', '坦': 'hard road', '株': 'ever-bright tree', '黑': 'black water', '壁': 'stone wall', '苔': 'moss', '菌': 'fungus', '淖': 'sludge', '泥': 'mud', '根': 'Ruomu root', '華': 'Ruo flower', '維': 'broken cord', '結': 'tied cord' };
  const TILE_JA = { '碣': '断碑', '骨': '骨', '囟': '囟', '關': '関', '坦': '坦', '株': '長明株', '黑': '黒水', '壁': '石壁', '苔': '苔', '菌': '菌', '淖': 'ぬかるみ', '泥': '泥', '根': '若木の根', '華': '若華', '維': '断たれた維', '結': '結んだ維' };
  for (const ch in TILES) {
    const d = TILES[ch]; d.ch = ch; d.vis = d.vis || [0.95, 1]; if (d.flam === undefined) d.flam = 0; if (d.light === undefined) d.light = 0; d.ink = d.ink || '#1c1a17';
    d.en = TILE_EN[ch]; d.ja = TILE_JA[ch]; d.back = true; if (!DB[ch]) DB[ch] = d;
  }
  DB['維'].vis = [0.95, 1]; DB['結'].vis = [0.95, 1]; DB['株'].vis = [0.95, 1]; DB['骨'].vis = [0.95, 0.9]; DB['囟'].vis = [0.95, 0.9]; DB['關'].vis = [0.95, 0.95]; DB['坦'].vis = [0.8, 0.55];
  DB['壁'].vis = [0.9, 0.62]; DB['苔'].vis = [0.72, 0.62]; DB['菌'].vis = [0.7, 0.7]; DB['淖'].vis = [0.92, 0.72]; DB['泥'].vis = [0.86, 0.6]; DB['根'].vis = [0.92, 0.85]; DB['華'].vis = [0.9, 1]; DB['黑'].vis = [0.95, 0.75];
  // 守地縫的兩隻黃獸（〈大荒西經〉「有山而不合，名曰不周，有兩黃獸守之」）：不動、會說話，像玄武
  if (!DB['黃獸']) DB['黃獸'] = { s: 30, kind: 'beast', ink: '#c9a227', hp: 9999, name: '黃獸', walk: 1, vis: [0.95, 1], flam: 0, light: 0, ch: '黃獸', en: 'Yellow Beast', ja: '黄獣', flavor: '守著不周山地縫的兩隻黃獸（〈大荒西經〉「有兩黃獸守之」），不動，會說話。', enFlavor: 'The two yellow beasts that guard the rift of Buzhou (“two yellow beasts guard it”, Great Wilderness West). They do not move, and they speak.', jaFlavor: '不周山の地の裂け目を守る二頭の黄獣（〈大荒西経〉「両黄獣有りて之を守る」）。動かず、口をきく。' };
  // 土伯（v0.10.2；〈招魂〉「土伯九約，其角觺觺些。敦脄血拇，逐人駓駓些」與王逸注，〈一百三十一〉四的表）：守若木根門的第一個追人的
  if (!DB['土伯']) DB['土伯'] = { s: 7, kind: 'beast', ink: '#8a3b2c', hp: 600, atk: 22, name: '土伯', walk: 1, vis: [0.95, 1], flam: 0, light: 0, ch: '土伯', en: 'Tubo', ja: '土伯', flavor: '土伯：后土的侯伯，守著若木的根門。〈招魂〉「土伯九約，其角觺觺些。敦脄血拇，逐人駓駓些。」身子九屈、頭上有角、三隻眼不睡，追著光走；角一頂二十二滴血；追著你就越追越快（逐人駓駓），追久了比你走得還快。被牠打中，手上的血就抹在你身上，之後你走到哪牠都知道，要到黑水裡洗掉。身子打斷一節短一截，跑得也慢一截。', enFlavor: 'Tubo, the earl-guardian of Houtu, who keeps the root-gate of a Ruomu tree. “Tubo with his nine coils and his sharp horns… his bloody thumbs, chasing people at a gallop” (Summons of the Soul). A long body of nine coils, horns, three eyes that never sleep; it follows light. A horn-thrust takes 22 HP; once it is chasing you it gets faster and faster (“chasing people at a gallop”), until it outruns you. If it hits you, its bloody hand leaves a print on you, and from then on it knows where you are until you wash it off in black water. Each coil you break shortens it, and slows it.', jaFlavor: '土伯：后土の侯伯で、若木の根の門を守る。〈招魂〉「土伯九約、其の角觺々たり。敦脄血拇、人を逐ふこと駓々たり」。身は九つに屈し、角があり、三つの眼は眠らない。光を追う。角のひと突きで命二十二。追いはじめると追うほど速くなり（人を逐ふこと駓々たり）、やがてお前より速い。打たれると血の手形をなすりつけられ、それからはどこへ行っても居場所を知られる。黒水で洗い落とすまで。身をひと節断つごとに短くなり、足も遅くなる。' };
  if (Entities && Entities.POUNCE_WARN) Entities.POUNCE_WARN['土伯'] = 0.45;   // 角頂之前先縮一下、發紅（照獸的預警與撲空，v0.9.24）
  // 土伯的數（v0.10.4）：追光——燈帽亮著、看得見就十格內追，摸黑只覺得到三格；抹了血手印四十格內都知道、不回門口
  const TUBO = { lightR: 10, darkR: 3, bloodR: 40, leash: 16, step: 0.3, top: 0.15, topLow: 0.27, accel: 0.025, home: 0.5, segs: 9, near: 32, safe: 3.5 };   // v0.10.51 逐人駓駓：追著你一步從○點三息快到○點一五息（九節；斷到一節只快到○點二七）；不再直線衝撞（跟封豨豕突重複）
  // 若華旁的螢（v0.10.4；《晉書·車胤傳》「練囊盛數十螢火以照書」）：每處根下十六隻，畫在夜色上面
  const FIREFLY = { n: 16, col: '216,245,154' };
  // v0.10.31 石壁打不碎（使用者 2026-11-25：「第二章『壁』應該是不可擊碎」「嘗試做一個動畫我看看效果」，DAILY〈一百八十二〉）：
  // dur 一下演多久、gap 同一格多久才再演一次、shake 壁字震多久、amp 震多大（格）、hz 震多快、ring 聲音沿壁傳幾格、wave 每格晚幾息、glow 每格白多久、sparks 火星幾點
  const WALL_HIT = { dur: 0.8, gap: 0.25, shake: 0.34, amp: 0.07, hz: 26, ring: 3, wave: 0.07, glow: 0.34, sparks: 9 };
  const NUDGE_DAYS = 3;   // v0.10.27 使用者定（〈一百七十七〉丁）：繫維、長明株好幾天沒進展，回到根下（后土）或地縫（黃獸）多說一句方位，一天一回
  // v0.10.7 收第一段（docs/DAILY.md〈一百五十九〉）：
  // 捉螢：若華三格半內按 =，一塊麻布盛八隻成一囊；每處根下的螢一日長回四隻、最多十六隻
  const FLY = { take: 8, regrow: 4, catchR: 3.5 };
  // 若華摘得下（E）、放得回紙背（F）；根梢摘掉的三日後再開
  const HUA_REGROW = 3;
  const NOSINK = ['拓片'];   // v0.10.54 黑水吞扔進去的東西，這幾樣除外：拓片是從黑水裡得的、只有一張（西南的反字要用），扔回去也沉不下
  const HUA_GIFT = 3;   // v0.10.53 初見后土送的若華（前期只認得第一條根，手邊不夠用；〈二百零五〉）
  // v0.10.8 網頁版只放第一段（ch2Mode 是 first，〈一百四十七〉〈一百六十〉）：以地縫為圓心，半徑是到最近那棵若木（第一條根）再多十四格；再往外走不過去
  const FIRST_PAD = 14, FENCE_SAY = 8;
  DB['華'].name = '若華'; DB['華'].yield = { '華': 1 };
  // 螢囊（《晉書·車胤傳》「練囊盛數十螢火以照書」）：拿在手上照兩格半、不用蠟燭；手上有光時燈帽先熄著（省蠟燭）。拿著三日（一千四百四十息）螢就散了，囊還是那塊麻布
  if (G.ITEMS && !G.ITEMS['螢囊']) G.ITEMS['螢囊'] = { s: 38, kind: 'tool', light: 2.5, life: 1440, spent: '麻布', lightCol: [196, 240, 150], ch2: true,
    outMsg: ['囊裡的螢散了，剩下那塊麻布。', 'The fireflies in the bag have gone; the hemp cloth is left.', '袋の蛍は散ってしまい、麻布だけが残った。'],
    flavor: '螢囊：一塊麻布盛著八隻螢。《晉書·車胤傳》「家貧不常得油，夏月則練囊盛數十螢火以照書」。拿在手上照兩格半，不用蠟燭；手上有光，燈帽就先熄著省蠟燭。拿著三日螢就散了，囊還是麻布。只是螢光淡，土伯照樣看得見。',
    enFlavor: 'A firefly bag: eight fireflies in a piece of hemp cloth. “Too poor to buy oil, in summer he filled a silk bag with dozens of fireflies to read by” (Book of Jin, Che Yin). Held, it lights two and a half tiles without a candle, and while your hand gives light the lamp hat stays dark and saves its candle. Held for three days, the fireflies are gone and it is just cloth again. The glow is faint, but a Tubo still sees it.',
    jaFlavor: '蛍嚢：麻布ひと切れに蛍を八匹。《晋書·車胤伝》「家貧しくして常には油を得ず、夏月には則ち練嚢に数十の蛍火を盛りて以て書を照らす」。手に持てば二マス半を照らし、蝋燭はいらない。手に光があるあいだ灯の帽子は消えていて蝋燭が減らない。三日持てば蛍は散り、ただの麻布に戻る。光は淡いが、土伯にはやはり見える。' };
  // 玄狐（v0.10.9；〈海內經〉「有玄狐蓬尾」，〈一百三十一〉四的表）：東北報德之維一帶。學燈的樣子，蹲在黑水邊這些險處等你走過去；走近了露出原形就跑，很少咬人（v0.10.51 起；原本大尾巴一掃燈暗八息，跟第一章的魄吹燈重複）
  if (!DB['玄狐']) DB['玄狐'] = { s: 13, kind: 'beast', ink: '#9fb3c8', hp: 140, atk: 6, name: '玄狐', walk: 1, vis: [0.95, 1], flam: 0, light: 0, ch: '玄狐', en: 'black fox', ja: '玄狐', flavor: '玄狐：〈海內經〉「幽都之山，黑水出焉。其上有玄鳥、玄蛇、玄豹、玄虎、玄孤蓬尾」（「孤」讀作狐）。學燈的樣子，蹲在黑水邊、暗處這些險地方，裝成一盞燈等你走過去；走近了才露出原形，一溜煙跑了。很少咬人，打牠才回咬。', enFlavor: 'A black fox: “on it are black birds, black snakes, black leopards, black tigers, and black foxes with bushy tails” (Classic of Regions Within the Seas, of the mountain of Youdu). It mimics a lamp, crouching at the edge of black water and other dangerous places, passing itself off as a light for you to walk towards; only when you are close does it show what it is and bolt. It seldom bites, unless you strike it.', jaFlavor: '玄狐：〈海内経〉「幽都の山、黒水焉に出づ。其の上に玄鳥・玄蛇・玄豹・玄虎・玄孤の蓬尾なる有り」（「孤」は狐）。灯のふりをして、黒水のほとりなど危ないところにうずくまり、こちらが歩み寄るのを待つ。近づいてはじめて正体を見せ、さっと逃げる。めったに噛まない。打てば噛み返す。' };
  // 玄豹（v0.10.10；〈海內經〉「幽都之山，黑水出焉。其上有玄鳥、玄蛇、玄豹、玄虎、玄孤蓬尾」，〈一百三十一〉四的表）：西南背陽之維一帶。身上的斑在黑紙上像散落的光點；只在你的光圈邊上走、不進光裡；蓄勢時亮兩點紅眼，從光圈外撲進來
  if (!DB['玄豹']) DB['玄豹'] = { s: 15, kind: 'beast', ink: '#8f9aa6', hp: 220, atk: 18, name: '玄豹', walk: 1, vis: [0.95, 1], flam: 0, light: 0, ch: '玄豹', en: 'black leopard', ja: '玄豹', flavor: '玄豹：〈海內經〉「幽都之山，黑水出焉。其上有玄鳥、玄蛇、玄豹、玄虎、玄孤蓬尾」。身上的斑在黑紙上像散落的光點；只在你的光圈邊上走、從不進光裡。要撲之前，暗處先亮兩點紅眼，接著從光圈外撲進來咬一口（十八），咬完退回黑裡。地上擺的光（若華、燈、結）旁邊牠不靠近。', enFlavor: 'A black leopard: “on it are black birds, black snakes, black leopards, black tigers…” (Classic of Regions Within the Seas, of the mountain of Youdu). Its spots look like scattered specks of light on the black paper; it walks the rim of your light and never steps into it. Before it springs, two red eyes show in the dark; then it leaps in from beyond your light, bites (18) and falls back into the black. It keeps away from lights set on the ground (Ruo flowers, lamps, knots).', jaFlavor: '玄豹：〈海内経〉「幽都の山、黒水焉に出づ。其の上に玄鳥・玄蛇・玄豹・玄虎……有り」。斑が黒い紙の上に散った光の粒のように見える。灯の輪の縁を歩き、光の中には決して入らない。飛びかかる前に暗がりに赤い目が二つ光り、輪の外から飛び込んで噛みつき（十八）、また闇に退く。地面に置いた光（若華・灯・結び目）のそばには寄らない。' };
  const PARD = { region: 320, n: 2, step: 0.32, leapStep: 0.07, wind: 0.55, cd: [6, 10], back: 2.5, ring: 1.5 };   // 背陽之維三百二十格內最多兩隻；在光圈外一格半繞；蓄勢半息多、撲的一步○點○七息；撲完退兩息半、六到十息再撲
  // 玄蛇（v0.10.11；〈海內經〉「幽都之山，黑水出焉。其上有玄鳥、玄蛇、玄豹、玄虎、玄孤蓬尾」，〈一百三十一〉四的表）：東南常羊之維一帶的黑水與淖裡。平常沉在水底，只看得到水紋；人走到水邊兩格內就冒出來纏住，走不動、一息掉三點命，兩息半後鬆開沉回去；打牠也鬆開
  if (!DB['玄蛇']) DB['玄蛇'] = { s: 16, kind: 'beast', ink: '#7d9a8a', hp: 180, atk: 3, name: '玄蛇', walk: 1, vis: [0.95, 1], flam: 0, light: 0, ch: '玄蛇', en: 'black snake', ja: '玄蛇', flavor: '玄蛇：〈海內經〉「幽都之山，黑水出焉。其上有玄鳥、玄蛇、玄豹、玄虎、玄孤蓬尾」。住在東南的黑水與淖裡，平常沉在水底，只看得到一圈圈水紋。人走到水邊，牠就冒出來纏住你：走不動，一息掉三點命，兩息半後才鬆開沉回去。打牠一下也鬆開。', enFlavor: 'A black snake: “on it are black birds, black snakes…” (Classic of Regions Within the Seas, of the mountain of Youdu). It lives in the black water and sludge of the southeast, lying on the bottom with only rings of ripples to show for it. Come to the water’s edge and it rises and coils round you: you cannot move and lose 3 HP a second until it lets go and sinks after two and a half seconds. A blow makes it let go too.', jaFlavor: '玄蛇：〈海内経〉「幽都の山、黒水焉に出づ。其の上に玄鳥・玄蛇……有り」。南東の黒水とぬかるみに棲み、ふだんは水底に沈んで波紋しか見えない。水辺に来ると浮き上がって巻きつく。身動きできず、一秒ごとに命三、二秒半で放して沈む。ひと打ちでも放す。' };
  const SNAKE = { region: 320, n: 3, reach: 2, coil: 2.5, dps: 3, cd: [8, 12], up: 1, flood: 0.5 };   // 常羊之維三百二十格內最多三條；水邊兩格內纏人；纏兩息半、一息三點；八到十二息再纏；鬆開後還浮一息；淹水的門檻
  const SHADE_K = 0.75;   // 背陽：西南那一帶背著太陽，燈只照得到七成五
  const FOX = { region: 320, n: 3, lureR: 18, near: 3, reveal: 2, fast: 0.16, slow: 0.7, cd: [20, 32], flee: 10, trapR: 14 };   // v0.10.51 十八格內扮成燈；兩格內露原形就跑；十四格內找一處黑水邊蹲著   // 報德之維三百二十格內最多三隻；十八格內學燈；七格內撲過來掃；燈暗八息、剩三成五
  // 四維（《淮南子·天文訓》）：紙背四角，照紙的邊往裡一成弱；這一版只開東北報德
  const KNOTS = [
    { id: 'NE', sx: 1, sy: -1, name: '報德', en: 'Repaid Virtue', ja: '報徳', dir: '東北', enDir: 'northeast', jaDir: '北東', beast: '玄狐', quote: ['「東北為報德之維也。」', '“The northeast is the cord of Repaid Virtue.”', '「東北を報徳の維と為すなり」。'] },
    { id: 'SW', sx: -1, sy: 1, name: '背陽', en: 'Turned-from-Sun', ja: '背陽', dir: '西南', enDir: 'southwest', jaDir: '南西', beast: '玄豹', quote: ['「西南為背陽之維。」', '“The southwest is the cord of Turned-from-Sun.”', '「西南を背陽の維と為す」。'] },   // v0.10.10
    { id: 'SE', sx: 1, sy: 1, name: '常羊', en: 'Wandering Sheep', ja: '常羊', dir: '東南', enDir: 'southeast', jaDir: '南東', beast: '玄蛇', hemp: 9, slack: true, quote: ['「東南為常羊之維。」', '“The southeast is the cord of Wandering Sheep.”', '「東南を常羊の維と為す」。'] },   // v0.10.11：東南何虧——繩要長一截（麻九），繫上了也是鬆的
  ];
  const WETS = ['黑', '淖', '泥'];   // 玄蛇待得住的格
  const KNOT_ALL = [['NE', '東北報德', 'Repaid Virtue in the northeast', '北東の報徳'], ['SE', '東南常羊', 'Wandering Sheep in the southeast', '南東の常羊'], ['SW', '西南背陽', 'Turned-from-Sun in the southwest', '南西の背陽']];   // 西北蹏通在地縫先繫（v0.10.39，s.nw），不列
  const KNOT_IN = 0.92, KNOT_R = 6, KNOT_HEMP = 6, KNOT_STA = 10;
  // v0.10.12 交情與長明株（docs/DAILY.md〈一百六十四〉四、八，〈一百六十五〉）
  const TRUST = { talk: 1, knot: 3, need: 20, tier: [5, 12, 20] };   // 跟后土、噎鳴說話各一天頭一回 +1；每繫一條維 +3；「透」要二十（結局那一版用）；噎鳴照這三級說后土怎麼看你
  const ZHU_TT = 40;   // v0.10.51 大幽大廳四十格內，靠壁的格子有一成一是柱
  const TREE = { r: 5, grow: 3, day: 7, night: 2.5, see: 2.5, col: [222, 234, 246], moon: [150, 164, 204] };   // 長明株：繫好的結（西北是地縫）五格內種若華；三日長成；地上白天照七格、入夜兩格半；站在株下兩格半內看得見天光
  // v0.10.14 西北之維與反轉（〈一百六十四〉三、八；〈一百六十七〉）：三條都繫上了，把手上那截地維接回紙背；后土一拉，紙開始翻
  const NUMZH = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'], DAYS_EN = (n) => n + (n === 1 ? ' day' : ' days');   // 幾天、幾條
  const NUMW = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], NOTCH_EN = (n) => (NUMW[n] || n) + (n === 1 ? ' notch' : ' notches'), CAP = (s) => s.charAt(0).toUpperCase() + s.slice(1);   // v0.10.88 倒數照斗柄的格數說
  const BLOOD_R = 60, BLOOD_FAR = 200;   // v0.10.79 血手印的建議：找多遠內的黑水；附近沒有、離地縫那一窪又超過這麼遠就往後排
  const WINTER = { days: 3 };   // v0.10.45（使用者定，DAILY〈一百九十五〉〈一百九十六〉）四條繫齊以後，斗柄一天一格往西北轉，三天後立冬：不管人在哪裡，都被拉回天柱下，后土拉總繩
  const BOUT = { grip: 800, regen: 8, stag: 8, shove: 4, shoveDmg: 10, snap: [12, 18], warn: 1.6, snapDmg: 20, reach: 14, push: 2, near: 12 };   // v0.10.45 跟后土打：握力八百、不打每息回八；打光了鬆手八息（紙不翻、繩不繃，這時才聽得進話）；每打四下他反手一推（命 −10）；四股繩每十二到十八息一齊繃一次，先紅一息六，站在繩上（離地縫十四格內的斜線）的命 −20、被甩開兩格；離地縫十二格外的拉回來
  const FLIP_AVOID = ['#vitals', '#worn', '#wornwrap', '#seal', '#minimap', '#soulring', '#jingbeads', '#courlabel', '#companions', '#totemswitch', '#debuffs', '#topright .hudbtns > *', '#sd-dock'];   // v0.10.105 守紙那一條兩邊要讓開的（flipFit()）；v0.10.107 畫風：左上那張 L 形紙籤（圈環＋六甲與身上的數 #wornwrap）、右上鈕與珠合成的 #sd-dock
  const FLIP = { secs: 360, cutK: 0.25, braceK: 0.5, braceSta: 4, tilt: 9, firstWave: 25, wave: [35, 50], waveN: 2, waveCap: 4, waveR: [10, 14], cutTrust: 5, len: 6 };   // 不做事六分鐘翻滿；剪一股慢四分之一；頂著慢一半、每息掉力四；畫面最多斜九度；（v0.10.45 起說話改成他鬆手時，不看翻了幾成）；土伯每三十五到五十息來兩隻（最多四隻）；剪一股扣交情五；繩離地縫二到六格才剪得到
  const END_DAY = 0.27;   // v0.10.16 透之後：地上正午時，紙背光照不到的地方黑少幾分（0.975 → 0.705）
  const STRANDS = [['NE', -1, -1], ['SE', -1, 1], ['SW', 1, 1], ['NW', 1, -1]];   // 四股繩從地縫往四角拉；v0.10.39 紙背左右對調：東北在左上、西南在右下
  const JOBS = ['fly', 'hua', 'flower', 'sky'], JOB_TRUST = { fly: 2, hua: 2, flower: 2, sky: 3 };   // 噎鳴託的事，一件一件來：帶螢囊給他看、給一朵若華、帶一朵地上的花、替他到長明株下看一次白天
  // 后土（〈一百三十一〉三「綱舉目張」的初見：冷）：共工的兒子，在第一條若木的根下背對著人站著；不動、不打
  if (!DB['后土']) DB['后土'] = { s: 9, kind: 'beast', ink: '#d9c08a', hp: 99999, name: '后土', walk: 1, vis: [0.95, 1], flam: 0, light: 0, ch: '后土', en: 'Houtu', ja: '后土', flavor: '后土：共工的兒子，管著幽都。地維絕了以後，紙背一直在塌。他知道你打死了他父親，背對著你，不回頭。', enFlavor: 'Houtu: Gonggong’s child, who rules Youdu. Since the cords of the earth snapped, the back of the paper keeps caving in. He knows you killed his father; he stands with his back to you and does not turn round.', jaFlavor: '后土：共工の子で、幽都を治める。地維が絶たれてから、紙の裏はずっと崩れつづけている。お前が父を倒したことを知っていて、背を向けたまま振り返らない。' };
  // v0.10.44（使用者定，docs/STORY-CH2.md「全章暗線：土正是誰」、DAILY〈一百九十五〉）假名：識破以前他只報官名「土正」（《左傳·昭公二十九年》「土正曰后土」；他本名句龍）。
  // 名字、字、介紹照存檔的 named 換：沒識破的一律是土正，介紹也不提共工、不提父親。
  const ALIAS = { zh: '土正', en: 'Tuzheng', ja: '土正', flavor: '土正：管著幽都的人。地維絕了以後，紙背一直在塌。他背對著你，不回頭；黃獸說，他不許牠們提他的名字。', enFlavor: 'Tuzheng, the Earth Steward: the one who keeps Youdu. Since the cords of the earth snapped, the back of the paper keeps caving in. He stands with his back to you and does not turn round; the yellow beasts say he forbids them to speak his name.', jaFlavor: '土正：幽都を治める者。地維が絶たれてから、紙の裏はずっと崩れつづけている。背を向けたまま振り返らない。黄獣が言うには、自分の名を口にすることを許さないのだという。' };
  const aliasOn = () => { const g0 = root.XIEYI && root.XIEYI.game, c0 = g0 && g0.ch2; return !!(c0 && c0.named && !c0.named()); };
  const kinOn = () => { const g0 = root.XIEYI && root.XIEYI.game, c0 = g0 && g0.ch2; return !c0 || !c0.kin || c0.kin(); };
  const NAMED = { flavor: '后土：管著幽都的人；土正是他的官名。地維絕了以後，紙背一直在塌。他背對著你，不回頭。', enFlavor: 'Houtu: the one who keeps Youdu; Tuzheng was only his office. Since the cords of the earth snapped, the back of the paper keeps caving in. He stands with his back to you and does not turn round.', jaFlavor: '后土：幽都を治める者。土正は官の名にすぎなかった。地維が絶たれてから、紙の裏はずっと崩れつづけている。背を向けたまま振り返らない。' };
  { const D = DB['后土'], real = { name: D.name, ch: D.ch, en: D.en, ja: D.ja, flavor: D.flavor, enFlavor: D.enFlavor, jaFlavor: D.jaFlavor }, al = { name: ALIAS.zh, ch: ALIAS.zh, en: ALIAS.en, ja: ALIAS.ja, flavor: ALIAS.flavor, enFlavor: ALIAS.enFlavor, jaFlavor: ALIAS.jaFlavor };
    for (const k of Object.keys(real)) Object.defineProperty(D, k, { get: () => aliasOn() ? al[k] : (!kinOn() && NAMED[k]) ? NAMED[k] : real[k], set: (v) => { real[k] = v; }, configurable: true, enumerable: true }); }   // 識破了、還沒到終局：叫后土，可是介紹不提共工
  const KEEP = (x) => String(x).replace(/后土/g, '后\u2060土').replace(/Houtu/g, 'Hou\u2060tu');   // 古書原文裡的「后土」不換成土正（字中間夾一個看不見的連字號，遮名字的時候認不出來）
  // 噎鳴（v0.10.12；〈海內經〉「共工生后土，后土生噎鳴，噎鳴生歲十有二」，郭璞注「生十二子，皆以歲名名之」）：后土的孩子，在第一條若木的根下替幽都數日子
  if (!DB['噎鳴']) DB['噎鳴'] = { s: 29, kind: 'beast', ink: '#cfdcb4', hp: 99999, name: '噎鳴', walk: 1, vis: [0.95, 1], flam: 0, light: 0, ch: '噎鳴', en: 'Yeming', ja: '噎鳴', flavor: '噎鳴：后土的孩子。〈海內經〉「共工生后土，后土生噎鳴，噎鳴生歲十有二」。紙背沒有太陽，他扳著手指替幽都數日子：今天第幾日、什麼節氣、哪一候，問他就知道。他一次也沒見過天光。', enFlavor: 'Yeming: Houtu’s child. “Gonggong begat Houtu, Houtu begat Yeming, and Yeming begat the twelve years” (Classic of Regions Within the Seas). There is no sun on the back of the paper, so he counts Youdu’s days on his fingers: ask him the day, the solar term and the pentad. He has never once seen daylight.', jaFlavor: '噎鳴：后土の子。〈海内経〉「共工、后土を生み、后土、噎鳴を生み、噎鳴、歳十有二を生む」。紙の裏には日がないので、指を折って幽都の日を数えている。今日が何日目か、どの節気のどの候か、聞けばわかる。天の光を一度も見たことがない。' };
  { // v0.10.48 自查：噎鳴的介紹原本整句引〈海內經〉「共工生后土……」，初見就說破了后土是共工之子（使用者：終局以前不能說破）。
    // 終局以前只引「噎鳴生歲十有二」；識破名字以後才補「后土生噎鳴」（那半句是噎鳴自己說溜的線索 gen）；終局（kin）才是全句
    const D = DB['噎鳴'], real = { flavor: D.flavor, enFlavor: D.enFlavor, jaFlavor: D.jaFlavor };
    const namedOn = () => { const g0 = root.XIEYI && root.XIEYI.game, c0 = g0 && g0.ch2; return !c0 || !c0.named || !!c0.named(); };
    const tail = { zh: '紙背沒有太陽，他扳著手指替幽都數日子：今天第幾日、什麼節氣、哪一候，問他就知道。他一次也沒見過天光。', en: 'There is no sun on the back of the paper, so he counts Youdu’s days on his fingers: ask him the day, the solar term and the pentad. He has never once seen daylight.', ja: '紙の裏には日がないので、指を折って幽都の日を数えている。今日が何日目か、どの節気のどの候か、聞けばわかる。天の光を一度も見たことがない。' };
    const PRE = { flavor: '噎鳴：后土的孩子。〈海內經〉「噎鳴生歲十有二」。' + tail.zh, enFlavor: 'Yeming: Houtu’s child. “Yeming begat the twelve years” (Classic of Regions Within the Seas). ' + tail.en, jaFlavor: '噎鳴：后土の子。〈海内経〉「噎鳴、歳十有二を生む」。' + tail.ja };
    const MID = { flavor: '噎鳴：后土的孩子。〈海內經〉「后土生噎鳴，噎鳴生歲十有二」。' + tail.zh, enFlavor: 'Yeming: Houtu’s child. “Houtu begat Yeming, and Yeming begat the twelve years” (Classic of Regions Within the Seas). ' + tail.en, jaFlavor: '噎鳴：后土の子。〈海内経〉「后土、噎鳴を生み、噎鳴、歳十有二を生む」。' + tail.ja };   // 識破了才用，mask 那時不換字
    for (const k of Object.keys(real)) Object.defineProperty(D, k, { get: () => kinOn() ? real[k] : namedOn() ? MID[k] : PRE[k], set: (v) => { real[k] = v; }, configurable: true, enumerable: true });
  }
  if (root.EN && root.EN.add) { root.EN.add(Object.assign({ '噎鳴': 'Yeming', '長明株': 'ever-bright tree', '黃獸': 'Yellow Beast', '幽都': 'Youdu', '土伯': 'Tubo', '黑水': 'black water', '螢囊': 'firefly bag', '后土': 'Houtu', '土正': 'Tuzheng', '大玄': 'Daxuan', '玄丘': 'Xuanqiu', '大幽': 'Dayou', '玄狐': 'black fox', '玄豹': 'black leopard', '玄蛇': 'black snake', '斷維': 'broken cord', '維結': 'tied cord' }, TILE_EN)); if (root.EN.addJa) root.EN.addJa(Object.assign({ '黃獸': '黄獣', '黑水': '黒水', '螢囊': '蛍嚢', '斷維': '断たれた維', '維結': '結んだ維' }, TILE_JA)); }

  // 紙背的顏色（照樣張〈一百三十四〉）：骨白的土、冷灰的壁、淡玉的苔、淡紫的菌、泥土褐的淖泥、淡琥珀的根、金的若華；人是淡金
  G.BACK_INK = { '骨': '#efe6d2', '囟': '#c2614a', '關': '#f0a184', '坦': '#a08a5e', '株': '#e6eef6', '噎鳴': '#cfdcb4', '維': '#e8d9b4', '結': '#f0d696', '玄狐': '#9fb3c8', '玄豹': '#c8ced6', '玄蛇': '#9fbcae', '黑': '#7f9cb4', '土伯': '#e0846c', '手': '#ff5a43', '壁': '#aeb0ad', '石': '#c4c0b6', '礫': '#bdb5a6', '土': '#cdbb98', '苔': '#a6c9ad', '菌': '#cdbfd8', '淖': '#9a8466', '泥': '#ab977a', '水': '#8fb0c9', '根': '#d6ae79', '華': '#fbe7a6', '罅': '#efe5cf', '人': '#f4ead2', '黃獸': '#e7c66a' };
  G.BACK_PAPER = '#0c0b0a';

  // ---------- 紙背的生成 ----------
  const hash = (x, y, k) => { let h = Math.imul(x * 374761393 + y * 668265263 + k * 2147483647, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return (h ^ (h >>> 16)) >>> 0; };
  const rnd = (x, y, k) => (hash(x, y, k) & 65535) / 65535;
  const smooth = (t) => t * t * (3 - 2 * t);
  function vnoise(x, y, k) { const x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0); const a = rnd(x0, y0, k), b = rnd(x0 + 1, y0, k), c = rnd(x0, y0 + 1, k), d = rnd(x0 + 1, y0 + 1, k); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
  function fbm(x, y, k) { return vnoise(x, y, k) * 0.55 + vnoise(x * 2.1, y * 2.1, k + 7) * 0.3 + vnoise(x * 4.3, y * 4.3, k + 13) * 0.15; }
  const CAVE_S = 21, CAVE_T = 0.6;   // 洞：一片片的空處（約兩成的地）
  const POOL = [-4, 3], POOL_T = 0.74;   // v0.10.2 黑水：落腳的洞旁那一窪（照地縫第一格算；v0.10.39 紙背左右對調以後，照紙背的方位是東南，v0.10.42 文字跟著改）、別處洞裡的（雜訊門檻）
  const LAND_R = 7.2, ROOT_R = 4.6, TUN_R = 1.5, TUN_MUD = 0.75, TUN_LINK = 3;   // 落腳的洞、若木根下的洞、地道多寬、地道正中是淖泥、每棵若木接最近的幾棵
  function capsule(x, y, ax, ay, bx, by) { const vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / L2)); return [Math.hypot(x - ax - vx * t, y - ay - vy * t), t]; }
  // v0.10.39 紙背拆三塊（使用者定，〈一百九十〉）：形由 ch2/plates.js 照種子生（骨縫、空腔、細地道、寬道、黑水）；這裡只排要地。
  // 紙背的座標從背面看、左右跟地上相反（bx = −地上的 x，〈一百九十〉；原本〈一百三十一〉一說座標不對調，使用者 2026-11-26 改了）：
  // 若木的根在地上那棵的正下方（x 取負）、四維的結在紙背四角（東北在左上）、地縫是地上那道的鏡像。
  const backX = (x) => -x;   // 地上 x → 紙背 x（y 不變）
  const crackBack = (c) => c ? [-(c[0] | 0) - 2, c[1] | 0] : null;   // 地上的地縫（第一格）→ 紙背的第一格：三格的形照舊（往東南斜），只是整道左右對調。v0.10.94 起這一點只當紙背的參考點（落腳的洞、黑水、圈、出生處照它生，不跟縫的長短走），縫的格子看 backRift()
  const backRift = (c, n) => !c ? [] : n === 3 ? CRACK(-(c[0] | 0) - 2, c[1] | 0, 3) : CRACK(c[0] | 0, c[1] | 0, n).map(([x, y]) => [-x, y]);   // v0.10.94（第一章 v0.9.176 七格，DAILY〈二百五十六〉）紙背那一面的縫：七格照真的鏡像（紙背左右對調，縫的形也對調：斷樁那一頭在東）；七格以前的三格舊縫照舊（形不對調）
  function knotsOf(gates) {   // v0.10.9 四維的結：紙背四角往裡一成弱，各接最近的一棵若木；v0.10.39 照紙背的座標（東北在左上）
    const R = G.WORLD_R || 1200;
    return KNOTS.map(k => { const x = Math.round(backX(k.sx) * R * KNOT_IN), y = Math.round(k.sy * R * KNOT_IN); let gt = null, bd = Infinity; for (const g of gates) { const d = Math.hypot(g.x - x, g.y - y); if (d < bd) { bd = d; gt = g; } } return Object.assign({}, k, { x, y, gate: gt }); });
  }
  function layout(seed, anchor) {
    const gates = (G.GEN >= 3 && G.gateNet ? G.gateNet(seed).list : []).filter(g => g.type === 'land' && !g.home).map(g => Object.assign({}, g, { x: backX(g.x), fx: g.x }));   // fx：地上那棵的 x
    const knots = knotsOf(gates), kp = {}; for (const k of knots) kp[k.id] = [k.x, k.y];
    const P = root.CH2_PLATES ? root.CH2_PLATES.build(seed, { crack: anchor ? [anchor[0] + 1, anchor[1] + 1] : null, roots: gates.map(g => [g.x, g.y]), knots: kp }) : null;
    if (P) for (const k of knots) {   // v0.10.118 結的那棵若木要在同一塊紙上、不在骨裡（3600 的紙上四角離陸地遠，最近的那棵常在骨縫另一頭：后土帶路、根路標「往結」都會帶錯塊）
      const pk = P.plateAt(k.x, k.y); let best = null, bd = Infinity;
      for (const g of gates) { if (P.plateAt(g.x, g.y) !== pk || (P.isBone && P.isBone(g.x, g.y))) continue; const d = Math.hypot(g.x - k.x, g.y - k.y); if (d < bd) { bd = d; best = g; } }
      if (best) k.gate = best;
    }
    return { gates, knots, P };
  }
  class BackWorld extends World {
    constructor(seed, crackF, n) {   // crackF：地上的地縫（地上座標）；紙背自己的地縫是它的鏡像（v0.10.39）；n 幾格（v0.10.94）
      super(seed);
      this.back = true; this.crackF = crackF ? [crackF[0] | 0, crackF[1] | 0] : null; this.anchor = crackBack(this.crackF); this.setRift(n, true);
      this.seenR = 10;   // v0.10.20：走過的地圖畫多寬——地上是 SEEN_R 11.7（v0.9.137 寬三成），紙背終日黑、燈帽十格內才看得清不動的，地圖不畫到看不見的地方
      this.steles = new Map(); this.stelePaths = []; this.places = []; this.placeTiles = new Map();   // 地上的碑、地標不到紙背
      this.rainUntil = 0; this.nextRainAt = Infinity; this.fogP = 0; this.fogPlan = []; this.galeP = 0; this.breezeP = 0; this.hailP = 0; this.snowP = 0; this.thunderP = 0;   // 不下雨、不起霧、不颳風
      const T = layout(seed, this.anchor); this.gates = T.gates; this.knots = T.knots; this.P = T.P;
    }
    setRift(n, first) {   // v0.10.94 縫幾格：舊存檔的三格縫在地上延長成七格時，紙背這一面跟著換（已經生好的那幾塊重生、別處擺的「罅」清掉）
      this.riftN = n === 3 ? 3 : (G.RIFT_N || 7); this.riftSet = new Set(backRift(this.crackF, this.riftN).map(([x, y]) => U.key(x, y)));
      if (first) return; this.chunks.clear(); this.ver = (this.ver || 0) + 1; if (this.diff) for (const [k, ch] of [...this.diff]) if (ch === '罅' && !this.riftSet.has(k)) this.diff.delete(k);
    }
    restore(...a) { const r = super.restore(...a); this.rainUntil = 0; this.nextRainAt = Infinity; this.gale = null; this.hail = null; return r; }   // v0.10.28（整體糾察）紙背不下雨：Infinity 存檔時變成 null，讀回來被 World.restore() 換成一個日子，一兩天後紙背就起雨、燈被澆壞
    rootAt(x, y) {   // 這一格在哪一棵若木的根下（給畫若華、低頭看紙用）
      for (const g of this.gates) if (Math.abs(g.x - x) <= 6 && Math.abs(g.y - y) <= 6) return g; return null;
    }
    shapeAt(x, y) { return this.P ? this.P.shapeAt(x, y) : 'rock'; }   // v0.10.39：骨、囟、關、寬道、黑水、細地道、空腔、實心（ch2/plates.js）
    plateAt(x, y) { return this.P ? this.P.plateAt(x, y) : 0; }   // 第幾塊：0 第一塊（一到五點，地縫在這裡）、1 第二塊（五到九點）、2 第三塊（九到一點）
    openAt(x, y) {   // 這一格是不是空的（空腔、地道、寬道、根下、維的洞、落腳處）；骨、囟、關、紙外一律不空
      const sh = this.shapeAt(x, y); if (sh === 'gate') return !!(this.gateOpen && this.gateOpen(x, y));   // v0.10.40 關開了就走得過
      if (sh === 'bone' || sh === 'hub' || sh === 'out') return false;
      if (sh !== 'rock') return true;
      const a = this.anchor, w = (rnd(x, y, 7) - 0.5) * 1.2 + Math.sin(x * 0.7 + y * 0.3) * 0.5;
      if (a && Math.hypot((x - a[0] - 1) * 0.95, (y - a[1] - 1) * 1.15) < LAND_R + w) return true;
      for (const g of this.gates) if (Math.abs(g.x - x) <= 7 && Math.abs(g.y - y) <= 7 && Math.hypot(x - g.x, y - g.y) < ROOT_R + w * 0.6) return true;
      for (const k of this.knots || []) if (Math.abs(k.x - x) <= KNOT_R + 2 && Math.abs(k.y - y) <= KNOT_R + 2 && Math.hypot(x - k.x, y - k.y) < KNOT_R + w * 0.6) return true;   // v0.10.9 維結那一洞
      return false;
    }
    halfSteles() {   // v0.10.44 斷碑；v0.10.45 使用者定只留東北那一截（B：「后土，此其二祀也」），地縫旁那一截（「共工氏有子曰句龍，為」）拿掉；四鄰都空、不擋路
      if (this.halfSt !== undefined) return this.halfSt;
      const out = {}, free4 = (x, y) => this.openAt(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => this.openAt(x + dx, y + dy));
      const ne = (this.knots || []).find(k => k.id === 'NE');
      if (ne) for (const [dx, dy] of [[3, -2], [-3, -2], [3, 2], [-3, 2], [0, -4], [4, 0], [-4, 0], [0, 4]]) { const x = ne.x + dx, y = ne.y + dy; if (free4(x, y)) { out.B = [x, y]; break; } }
      return (this.halfSt = out);
    }
    backTile(x, y) {
      const a = this.anchor;
      { const hs = this.halfSteles(); if (hs.B && x === hs.B[0] && y === hs.B[1]) return '碣'; }
      if (this.riftSet && this.riftSet.has(U.key(x, y))) return '罅';   // 同一道地縫：紙背這面露出米色的正面（v0.10.94 七格照鏡像，backRift()）
      for (const g of this.gates) if (Math.abs(g.x - x) <= 3 && Math.abs(g.y - y) <= 3) {   // 若木的根從頭頂垂下來，根梢開若華
        const dx = x - g.x, dy = y - g.y;
        if ((dx === -2 && dy <= -1 && dy >= -2) || (dx === 0 && dy <= -2 && dy >= -3) || (dx === 2 && dy <= -1 && dy >= -2)) return '根';
        if ((dx === -2 && dy === 0) || (dx === 0 && dy === -1) || (dx === 2 && dy === 0)) return '華';
      }
      for (const k of this.knots || []) if (x === k.x && y === k.y) return '維';   // v0.10.9 斷了的維（繫上了存檔裡記成「結」）
      if (a && Math.hypot(x - (a[0] + POOL[0]), (y - (a[1] + POOL[1])) * 1.2) < 1.3) return '黑';   // 縫邊那一窪黑水（v0.10.2）：被土伯抹了血手印，回到縫邊就洗得掉
      const sh = this.shapeAt(x, y);
      if (sh === 'bone') return '骨'; if (sh === 'hub') return '囟'; if (sh === 'gate') return this.gateOpen && this.gateOpen(x, y) ? '坦' : '關';   // v0.10.39 骨縫、囟、縫口（打完那一塊的老怪才開）
      if (!this.openAt(x, y)) return '壁';
      { const se = (this.knots || []).find(k => k.id === 'SE'); if (se && Math.abs(x - se.x) < 330 && Math.abs(y - se.y) < 330) { const dd = Math.hypot(x - se.x, y - se.y); if (dd < 320 && !this.rootAt(x, y) && (dd < KNOT_R + 1 || fbm(x / 9, y / 9, (this.seed + 505) & 1023) + (1 - dd / 320) * 0.25 > SNAKE.flood)) return '黑'; } }   // v0.10.11 地不滿東南，故水潦塵埃歸焉（〈天文訓〉）：常羊之維一帶越近越淹
      if (sh === 'water' && !this.rootAt(x, y) && !(a && Math.hypot(x - a[0], y - a[1]) < 12)) return '黑';   // 一成多的中型空腔積了黑水
      if (sh === 'road') return '坦';   // 寬道：硬地，照常速
      if (sh === 'tun' && rnd(x, y, 5) < 0.12) return '泥';   // 細地道偶爾一格爛泥
      let wall = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!this.openAt(x + dx, y + dy)) wall++;
      const r = rnd(x, y, 11), nearRoot = this.gates.some(g => Math.abs(g.x - x) <= 6 && Math.abs(g.y - y) <= 6);
      if (wall && r < 0.45) return '礫';
      if (wall && r < 0.49) return '朽';   // v0.10.17 坑道邊倒著的老根：採了是木，地下也生得了火
      if (wall && r < 0.53 && a) { const dA = Math.hypot(x - a[0], y - a[1]); if (dA > 30 && dA < 140) return '柱'; }   // v0.10.18 天柱的碎塊散在地縫四周（玄虎守著）
      if (wall && r >= 0.49 && r < 0.6 && this.P && this.P.lairs && this.P.lairs[1] && Math.hypot(x - this.P.lairs[1][0], y - this.P.lairs[1][1]) < ZHU_TT) return '柱';   // v0.10.51 大幽塊尖的大廳邊上卡著天柱的碎屑：饕餮咬得到的硬東西就在旁邊
      if (nearRoot && r < 0.4) return '苔';
      if (r < 0.2) return '土'; if (r < 0.26) return '礫'; if (r < 0.31) return '苔'; if (r < 0.34) return '菌';
      { const se = (this.knots || []).find(k => k.id === 'SE'); if (se && r < 0.37 && Math.hypot(x - se.x, y - se.y) < 320) return '蕓'; }   // v0.10.18 東南的潮地長蕓草
      return '白';
    }
    chunk(cx, cy) {
      const k = U.key(cx, cy); let c = this.chunks.get(k); if (c) return c;
      c = new Array(CH * CH); const ox = cx * CH, oy = cy * CH;
      for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) c[j * CH + i] = this.backTile(ox + i, oy + j);
      this.chunks.set(k, c); return c;
    }
    findSpawn() { const a = this.anchor || [0, 0]; return { x: a[0] + 1, y: a[1] + 2 }; }
    shun(type, x, y, ch) {   // 生靈不進的格（entities.js 的 canStand 問這裡）：土伯不進黑水、不進若華底下（守門不進門）；v0.10.11 玄蛇只待在黑水與淖泥裡
      if (type === '玄蛇') return WETS.indexOf(ch) < 0;
      if (type !== '土伯') return false;
      if (ch === '黑') return true;
      for (const g of this.gates) if (Math.abs(g.x - x) <= 4 && Math.abs(g.y - y) <= 4 && Math.hypot(x - g.x, y - g.y) < TUBO.safe) return true;
      return false;
    }
    knotAt(x, y, r) { for (const k of this.knots || []) if (Math.hypot(x - k.x, y - k.y) <= r) return k; return null; }
    knotPost(k) {   // 守結的土伯站哪：從結往那棵若木、洞外一格半
      const gt = k.gate || { x: k.x - 10, y: k.y + 10 }, dx = gt.x - k.x, dy = gt.y - k.y, L = Math.hypot(dx, dy) || 1, r = KNOT_R + 1.5;
      const x0 = Math.round(k.x + dx / L * r), y0 = Math.round(k.y + dy / L * r), ok = (x, y) => { const d = DB[this.get(x, y)]; return d && d.walk > 0 && this.get(x, y) !== '黑'; };
      for (let q = 0; q <= 4; q++) for (let yy = y0 - q; yy <= y0 + q; yy++) for (let xx = x0 - q; xx <= x0 + q; xx++) if (Math.max(Math.abs(xx - x0), Math.abs(yy - y0)) === q && ok(xx, yy)) return [xx, yy];
      return null;
    }
    tuboPost(gt) {   // 土伯守的門口：從根往地縫那邊、根下的洞外一格半；那裡站不住就找最近站得住的
      const a = this.anchor || [gt.x, gt.y + 10], dx = a[0] + 1 - gt.x, dy = a[1] + 1 - gt.y, L = Math.hypot(dx, dy) || 1, r = ROOT_R + 1.5;
      const x0 = Math.round(gt.x + dx / L * r), y0 = Math.round(gt.y + dy / L * r);
      const ok = (x, y) => { const ch = this.get(x, y), d = DB[ch]; return d && d.walk > 0 && !d.gate && !this.shun('土伯', x, y, ch) && Math.hypot(x - gt.x, y - gt.y) >= ROOT_R; };
      for (let k = 0; k <= 4; k++) { let best = null, bd = 1e9; for (let yy = y0 - k; yy <= y0 + k; yy++) for (let xx = x0 - k; xx <= x0 + k; xx++) { if (Math.max(Math.abs(xx - x0), Math.abs(yy - y0)) !== k || !ok(xx, yy)) continue; const dd = Math.hypot(xx - a[0], yy - a[1]); if (dd < bd) { bd = dd; best = [xx, yy]; } } if (best) return best; }
      return null;
    }
  }

  // ---------- 接上本體 ----------
  const CRACK = (x, y, n) => (G.RIFT[n] || G.RIFT[G.RIFT_N]).map(([dx, dy]) => [x + dx, y + dy]);   // v0.10.94 照 glyphs.js 的 RIFT（第一章 v0.9.176：新撕的七格，舊縫三格）
  const AMB_HALL = 22, AMB_ROOT = 5, AMB_BLACK = 4;   // v0.10.76 紙背的背景聲：離塊尖大廳的中心幾格內算大廳（大廳半徑約二十六）、離根門幾格算根下、方圓幾格內有三格黑水算黑水邊
  const SKY_UP = 3;   // v0.10.74 地上的天窗：七竅的中心在地縫正中那一格往北三格（skylights()）   // 地縫三格：斜斜的一道，「罅」寫在東南頭
  const YELLOW = [[-2, 1], [4, 2]];   // 兩隻黃獸蹲在地縫兩頭（三格的舊縫，照第一格算；七格的照縫的兩頭，yellowCells()）
  const T_ = (zh, en, ja) => tr(zh, en, ja);
  const $ = (id) => document.getElementById(id);

  function attach(g) {
    const C = {
      g, back: null, backEnts: null, look: null,
      st() { const p = g.player; if (!p.ch2 || typeof p.ch2 !== 'object') p.ch2 = {}; if (!p.ch2.gen) p.ch2.gen = (g.constructor && g.constructor.CH2_GEN) || 1; if (p.ch2.hv === undefined) { p.ch2.hv = 44; if (p.ch2.houtu && p.ch2.houtu.met && !p.ch2.named) p.ch2.named = 'old'; } return p.ch2; },   // v0.10.44 hv：這一份紀錄是有假名以後開的；之前就見過他的存檔，照舊叫后土（named 'old'）   // v0.10.35（審查⑭）讀 game.js 的 CH2_GEN，以後加一時新開始的第二章不會被誤清   // v0.10.32 gen：第二章紀錄的版次（game.js 的 CH2_GEN；沒有的是舊存檔，讀檔時清掉重來）
      crackF() { const s = this.st(), b = g.player.crack; if (!(Array.isArray(s.crack) && s.crack.length === 2) && Array.isArray(b) && b.length === 2) s.crack = [b[0], b[1]]; const c = s.crack; return Array.isArray(c) && c.length === 2 ? c : null; },   // 地上的地縫（地上座標，存檔記這個）；v0.10.85 本體斃共工時照斷樁撕開的（p.crack，地維的動畫）跟著記
      crack(side) { const c = this.crackF(); if (!c) return null; return (side || (g.under() ? 'back' : 'front')) === 'back' ? crackBack(c) : c; },   // v0.10.39 紙背左右對調：沒說哪一面就照人現在在哪一面
      riftN() { return g.crackN ? g.crackN() : 3; },   // v0.10.94 這一道縫幾格（本體的 crackN()：新撕的七格，舊縫三格）
      cells(side) { const sd = side || (g.under() ? 'back' : 'front'), c = this.crackF(); if (!c) return []; return sd === 'back' ? backRift(c, this.riftN()) : CRACK(c[0], c[1], this.riftN()); },   // v0.10.94 紙背那一面七格照鏡像
      riftDraw(side) {   // v0.10.94 畫地縫要的：洞口（地上是第一格 + [1.5, 0.9]；紙背是它的鏡像，三格七格都在同一處）、幾格、要不要左右對調、拿哪一格看「罅」還在不在
        const c = this.crackF(); if (!c) return null; const n = this.riftN();
        if (side !== 'back') return { x: c[0] + 1.5, y: c[1] + 0.9, n, mirror: false, cell: [c[0], c[1]] };
        const a = crackBack(c); return { x: a[0] + 1.5, y: a[1] + 0.9, n, mirror: n !== 3, cell: n === 3 ? a : [-c[0], c[1]] };
      },
      riftGrow() {   // v0.10.94 地上的舊縫要延長成七格時（game.js 的 growCrack()）：紙背那一面跟著換成七格的鏡像——新撕開的格上有你擺的東西就不長（never），你或生靈正站在上面就下回再看（wait）
        const B = this.back, c = this.crackF(); if (!B || !c) return 'ok';
        const had = new Set(backRift(c, 3).map(([x, y]) => U.key(x, y))), cs = backRift(c, G.RIFT_N).filter(([x, y]) => !had.has(U.key(x, y))), p = g.player;
        if (cs.some(([x, y]) => B.diff && B.diff.has(U.key(x, y)) && B.diff.get(U.key(x, y)) !== '罅')) return 'never';
        if (cs.some(([x, y]) => (g.under() && p.x === x && p.y === y) || (this.backEnts && this.backEnts.at(x, y)))) return 'wait';
        return 'ok';
      },
      riftGrew() { if (this.back) this.back.setRift(this.riftN()); },
      skylights() {   // v0.10.74（使用者選甲，DAILY〈二百二十八〉）地上的天窗：透以後，鑿開的七竅在地上那一面也是七個孔，在地縫上方（照囟裡的排法；紙背左右對調，x 取負）
        const s = this.st(), HU = root.CH2_HUNDUN; if (!s.end || s.end.kind !== 'tou' || !HU || !HU.D8 || !g.front) return null;
        const at = this.skyCenter(); if (!at) return null; const w = g.front;
        return this.skyOpen().map((i) => ({ x: at[0] - HU.D8[i][0], y: at[1] + HU.D8[i][1], i })).filter((o) => this.skyClear(w, o.x, o.y));   // 後來在上面砌了磚、開了田的那幾孔不畫
      },
      skyOpen() { const h = this.st().hundun; return h && h.open && h.open.length ? h.open : [0, 1, 2, 3, 4, 5, 6]; },   // v0.10.60 以前就透了的存檔沒有竅的紀錄：照北起順時鐘的七竅
      skyClear(w, x, y) { const ch = w.get(x, y), d = DB[ch]; return !!d && !d.crop && ch !== '田' && !d.opaque && !d.bog && !(w.stele && w.stele(x, y)) && (d.kind === 'ground' || d.kind === 'plant'); },   // 空地或野生的草木；田、莊稼、磚、水、碑、擺著的東西都不算
      skyCenter() {   // 七竅的中心：地縫正中往北 SKY_UP 格起由近而遠找，七孔都落在空地或野生草木上的頭一處；頭一回定了就記進存檔，之後不跟著搬
        const s = this.st(); if (Array.isArray(s.skyAt) && s.skyAt.length === 2) return s.skyAt;
        const c = this.crack('front'), w = g.front, HU = root.CH2_HUNDUN; if (!c || !w || !HU) return null;
        const open = this.skyOpen(), mid = this.cells('front')[this.riftN() >> 1] || [c[0] + 1, c[1]], ox = mid[0], oy = mid[1]; let best = null, bs = -1;   // v0.10.94 縫正中那一格（三格是第二格、七格是第四格）
        search: for (let k = SKY_UP; k <= SKY_UP + 8; k++) for (const dx of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5]) {
          const x = ox + dx, y = oy - k; let n = 0;
          for (const i of open) if (this.skyClear(w, x - HU.D8[i][0], y + HU.D8[i][1])) n++;
          if (n > bs) { bs = n; best = [x, y]; } if (n === open.length) break search;   // 由近而遠，七孔都落得下就是這裡
        }
        s.skyAt = best;
        for (const i of open) { const x = best[0] - HU.D8[i][0], y = best[1] + HU.D8[i][1], d = DB[w.get(x, y)]; if (d && d.kind === 'plant' && this.skyClear(w, x, y)) w.set(x, y, '土'); }   // 光從這裡穿上來：孔上的野草、樹都沒了
        return best;
      },
      skyTick() {   // v0.10.74 頭一回在地上走近天窗：說一聲
        const s = this.st(); if (s.skyTip || g.under()) return; const L = this.skylights(); if (!L || !L.length) return;
        const p = g.player; if (!L.some((o) => U.cheb(o.x, o.y, p.x, p.y) <= 6)) return;
        s.skyTip = g.day(); g.toast(T_('天窗', 'Skylights', '天窓'), T_('地縫上方的紙上多了七個小孔，就是你在囟裡鑿開的那七竅：囟裡的光從這裡透上來，地上的天光也從這裡漏下去。', 'Above the rift the paper now has seven small holes: the seven openings you chiselled in the fontanel. The light in the fontanel comes up through them, and daylight from above seeps down.', '裂け目の上の紙に、小さな孔が七つ開いている。囟で鑿った七竅だ。囟の光がここから上ってきて、地上の天光もここから下へ漏れていく。'), 9000, { k: 'event', seal: '天窗' });
      },
      onCrack(x, y, side) { return this.cells(side).some(([a, b]) => a === x && b === y); },
      // 地上：天柱下的碑旁撕開一道地縫（打完共工、身上有地維的）
      placeCrack() {
        const p = g.player, w = g.front, st = p.gongStele; if (!st || !p.key2) return null;
        const s = this.st();
        if (!s.crack && g.tearCrack) { const c = g.tearCrack(); if (c) s.crack = [c[0], c[1]]; }   // v0.10.85（第一章 v0.9.168）地縫照斷樁擺、由本體撕（p.crack）；底下照碑找的是本體撕不開時的退路
        if (s.crack) { if (!Array.isArray(p.crack)) p.crack = [s.crack[0], s.crack[1]]; for (const [a, b] of this.cells('front')) if (w.get(a, b) !== '罅') w.set(a, b, '罅'); return s.crack; }
        const flat = (x, y) => { const d = DB[w.get(x, y)]; return d && d.walk > 0 && d.kind !== 'water' && d.kind !== 'object' && d.kind !== 'place' && d.kind !== 'fire' && !d.bog && !w.stele(x, y) && !(x === p.x && y === p.y) && !g.ents.at(x, y); };
        const cands = [];
        for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const r = Math.max(Math.abs(dx), Math.abs(dy)); if (r < 2) continue; cands.push([dx, dy, r + (dx >= 0 && dy >= 0 ? 0 : 0.5)]); }
        cands.sort((a, b) => a[2] - b[2]);
        for (const [dx, dy] of cands) {
          const x = st.x + dx, y = st.y + dy, cs = CRACK(x, y, G.RIFT_N);   // v0.10.94 七格
          if (!cs.every(([a, b]) => flat(a, b) && U.cheb(a, b, st.x, st.y) >= 2)) continue;
          let stand = 0; for (let b = y - 1; b <= y + 3; b++) for (let a = x - 1; a <= x + 7; a++) if (!cs.some(([u, v]) => u === a && v === b) && flat(a, b)) stand++;
          if (stand < 8) continue;
          s.crack = [x, y]; p.crack = [x, y]; p.crackN = G.RIFT_N; for (const [a, b] of cs) w.set(a, b, '罅'); return s.crack;
        }
        return null;
      },
      unstray() {   // v0.10.87 審查報告：v0.10.85–v0.10.86 在紙背讀檔時，本體把天柱的斷樁與地上的地縫寫進了紙背（紙背沒有樁，紙背的罅都是生成的）；讀回時拿掉，補回生成的地
        const B = this.back; if (!B || !B.diff) return 0; let n = 0;
        for (const [k, ch] of [...B.diff]) { if (ch !== '樁' && ch !== '罅') continue; const [x, y] = k.split(',').map(Number), b0 = B.base(x, y); if (ch === b0) continue; B.set(x, y, b0); n++; }
        return n;
      },
      ensureBack() {
        if (this.back) return this.back;
        const c = this.crackF(); if (!c) return null;
        this.back = new BackWorld(g.seed, c, this.riftN()); this.back.time = g.world.time; this.fenceRc = undefined;
        this.backEnts = new Entities(this.back); this.backEnts.back = true; this.backEnts.bigHp = (b) => g.bigHp(b);
        this.backEnts.ch2Act = (e, gg, p, d, night, dt) => this.act(e, p, d, dt); this.backEnts.ch2Tick = (e, gg, p, d, dt) => this.etick(e, p, d, dt);   // v0.10.4 紙背生靈的行為（土伯）
        this.back.gateOpen = (x, y) => this.gateOpenAt(x, y);   // v0.10.40 塊與塊之間的關：開了的那一道是坦
        this.back.playerLit = () => g.hasLight(); this.back.roomLimitFor = (type) => type === '魄' ? g.diff.ghostRoom : g.diff.room; this.back.oreBlocked = (x, y) => (g.player.x === x && g.player.y === y) || !!this.backEnts.at(x, y);
        return this.back;
      },
      // 換一面：world、ents 整組換過去；時間照同一個鐘
      switchTo(side, x, y) {
        const p = g.player, from = g.world, to = side === 'back' ? this.ensureBack() : g.front, toE = side === 'back' ? this.backEnts : g.frontEnts;
        if (!to) return false;
        to.time = from.time;
        const pets = g.ents.list.filter(e => e && e.tame && e.type === '鷹');   // 馴鷹跟著走（狸守田、留在地上）
        if (pets.length) { g.ents.list = g.ents.list.filter(e => pets.indexOf(e) < 0); for (const e of pets) { e.x = e.rx = x; e.y = e.ry = y; toE.list.push(e); } }
        g.world = to; g.ents = toE; this.st().side = side;
        p.x = p.rx = p.fromX = x; p.y = p.ry = p.fromY = y; p.moveT = 0; p.leg = null; p.sailing = false; p.swimming = false;
        g.fishing = null; if (g.gaze) g.gaze = null; document.body.classList.remove('gazing'); this.look = null;
        g.mud = new Map(); g.burns = []; g.bolts = []; g.waves = [];
        const R = g.renderer; if (R) { R.shapeCache.clear(); R.sightCache.clear(); R.camInit = false; R.wallOn = null; R.lastMobile = []; R.fogSeen && R.fogSeen.clear(); }
        if (g.stopWalk) g.stopWalk(); g.keys.clear(); g.action = null; g.barSig = ''; g.hudSig = '';
        if (pets.length) for (const e of pets) { const at = g.freeNear ? g.freeNear(x, y, false) : null; if (at && isFinite(at.x) && isFinite(at.y)) { e.x = e.rx = at.x; e.y = e.ry = at.y; } }   // v0.10.35（審查③）freeNear 回 {x, y}（v0.10.0 起當成陣列讀，鷹在紙背沒有座標）
        this.flipBar();   // v0.10.28（整體糾察）翻紙條只在紙背畫：翻紙中死在紙背、被送回地上時原本一直掛在地上的畫面頂端
        return true;
      },
      landing(side) {   // 從地縫出來站哪：縫的南邊
        const c = this.crack(side), w = side === 'back' ? this.ensureBack() : g.front; if (!c) return null;
        const ok = (x, y) => { const d = DB[w.get(x, y)]; return d && d.walk > 0 && d.kind !== 'water' && !this.onCrack(x, y, side) && !(side === 'back' ? this.backEnts : g.frontEnts).at(x, y); };
        for (const [x, y] of [[c[0] + 1, c[1] + 2], [c[0], c[1] + 1], [c[0] + 2, c[1] + 2], [c[0] + 1, c[1] - 1], [c[0] + 3, c[1] + 1]]) if (ok(x, y)) return [x, y];
        return g.nearestTile(c[0] + 1, c[1] + 2, ok, 10);
      },
      hatUpgrade() {   // 第一次順著地維下去：燈帽自己升級（〈一百三十三〉）：舊的數值整個換成新的，剩的蠟燭照新舊比例換算
        const s = this.st(); if (s.hat) return false;
        const was = g.hatMax(); s.hat = g.day(); const cap = g.hatMax(), k = cap / was, p = g.player;   // v0.10.25：照兩種燈帽的數換算（899 → 1899），不寫死 500／1000
        g.hatScale([p.worn && p.worn['帽']], k, cap); g.hatScale(p.bag, k, cap);
        for (const W of [g.front, this.back]) if (W) { for (const list of W.chests.values()) g.hatScale(list, k, cap); for (const list of W.bags.values()) g.hatScale(list, k, cap); }
        g.barSig = ''; if (g.buildBag) g.buildBag(); return true;
      },
      // ---------- v0.10.8 網頁版的第二章只到第一段 ----------
      fenceR() {
        if (this.fenceRc !== undefined) return this.fenceRc;
        const B = this.back, a = B && B.anchor; if (!a) return Infinity;
        let best = Infinity; for (const gt of B.gates) best = Math.min(best, Math.hypot(gt.x - a[0] - 1, gt.y - a[1] - 1));
        return (this.fenceRc = best === Infinity ? 40 : best + FIRST_PAD);
      },
      fenceD(x, y) { const a = this.back && this.back.anchor; return a ? Math.hypot(x - a[0] - 1, y - a[1] - 1) : 0; },
      outside(x, y) { const p = g.player, R = this.fenceR(), d = this.fenceD(x, y); if (d <= R) return false; const dp = this.fenceD(p.x, p.y); return !(dp > R && d <= dp); },   // 人已經在圈外（例如測試服玩過去的存檔）：往回走的步子不擋，免得困住
      fence(x, y) {   // game.js 的 pass() 先問這裡：在紙背、只到第一段、這一格在圈外；v0.10.11 被玄蛇纏著也走不動
        if (g.under() && this.coil) return true;
        if (this.mode !== 'first' || !g.under() || !this.outside(x, y)) return false;
        const p = g.player, now = g.world.time;
        if (U.cheb(x, y, p.x, p.y) <= 1 && !(now < (this.fenceSaid || -1e9) + FENCE_SAY)) { this.fenceSaid = now; g.message(T_('紙背再往外，這一份走不過去：網頁版的第二章到第一條若木的根為止，完整的第二章在 Steam 版。', 'You can’t go further across the back of the paper in this version: on the web, Chapter Two stops at the first Ruomu root. The full Chapter Two is in the Steam version.', '紙の裏をこれ以上先へは進めない。ウェブ版の第二章は最初の若木の根までで、第二章の全部は Steam 版にある。')); }
        return true;
      },
      yellowCells() {   // 黃獸蹲在紙背那一頭；[0] 是西頭那隻、[1] 是東頭那隻（帶路的是東頭那隻）。v0.10.94 七格的縫照兩頭：西頭外兩格、往南一格；東頭（斷樁那一頭）外兩格、往南一格；落在石壁、骨裡就挪到近旁空的地
        const c = this.crack('back'); if (!c) return []; if (this.riftN() === 3) return YELLOW.map(([dx, dy]) => [c[0] + dx, c[1] + dy]);
        const cs = this.cells('back'), wE = cs.reduce((m, q) => q[0] < m[0] ? q : m), eE = cs.reduce((m, q) => q[0] > m[0] ? q : m), B = this.back;
        const near = (x, y) => { if (!B) return [x, y]; const ok = (a, b) => { const d = DB[B.get(a, b)]; return !!d && d.walk > 0 && d.kind !== 'water' && B.get(a, b) !== '罅'; }; if (ok(x, y)) return [x, y]; for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && ok(x + dx, y + dy)) return [x + dx, y + dy]; return [x, y]; };
        return [near(wE[0] - 2, wE[1] + 1), near(eE[0] + 2, eE[1] + 1)];
      },
      tick(dt) {
        const p = g.player;
        { const nm = this.named(); if (this.nameSig !== nm && root.CH2_HELP && CH2_HELP.names) { this.nameSig = nm; CH2_HELP.names(nm); } }   // v0.10.44 生存之道裡的名字跟著識破了沒有換
        if (root.CH2_ACH) root.CH2_ACH.tick(this, g, dt);   // v0.10.23 成就「幽都」一組（每一息看一次存檔）
        this.winterTick(dt);   // v0.10.45 立冬倒數（地上、紙背都走）
        if (root.CH2_INK) root.CH2_INK.tick(this, g, dt);   // v0.10.133 借墨：地上種回去就還清
        this.skyT = (this.skyT || 0) - dt; if (this.skyT <= 0) { this.skyT = 1; this.skyTick(); }   // v0.10.74 地上的天窗（一息看一次）
        if (root.CH2_XIONG && this.back) root.CH2_XIONG.tick(this, g, dt);
        if (root.CH2_HUNDUN && this.back) root.CH2_HUNDUN.tick(this, g, dt);   // v0.10.60 渾敦（囟裡）：照拍子出招   // v0.10.40 四凶（窮奇；v0.10.47 檮杌）、燈帽滅著的時間、還沒做的凶那一道關
        if (!this.crack() && p.key2 && p.gongStele) { this.crackT = (this.crackT || 0) - dt; if (this.crackT <= 0) { this.crackT = 2; this.placeCrack(); } }   // 地縫找不到位置時兩息再找一次
        if (g.under()) {
          const GD = root.CH2_GUIDE, lead = GD && GD.busy(this, 'y');   // v0.10.33 右邊那隻在前頭帶路時，地縫邊只蹲著左邊那隻
          if (!this.backEnts.list.some(e => e.type === '黃獸' && !e.guide)) for (const [x, y] of this.yellowCells().slice(0, lead ? 1 : 2)) if (U.cheb(x, y, p.x, p.y) <= 40) { const sp = this.back.get(x, y) === '罅' ? null : [x, y]; if (sp) this.backEnts.add('黃獸', sp[0], sp[1], { moveT: 2, fx: 0, fy: -1 }); }
          if (this.look) { this.lookTick(dt); if (this.look && root.CH2_INK) root.CH2_INK.tickLook(this, g, dt); }   // v0.10.133 借墨
          if (this.wallHits && this.wallHits.length) this.wallTick(dt);   // v0.10.31 打不碎的石壁
          this.tuboTick(dt); this.rootTick();
          this.applyTrees();   // v0.10.12 長明株照地上的天光亮暗
          this.huaT = (this.huaT || 0) - dt; if (this.huaT <= 0) { this.huaT = 2; this.huaTick(); this.treeTick(); }   // v0.10.7；v0.10.12 長明株
          this.houtuTick();
          this.plateTick(dt);   // v0.10.46 走進一塊紙，打出名字
          if (root.CH2_GUIDE) root.CH2_GUIDE.tick(this, g);   // v0.10.33 帶路（黃獸、后土）
          const s9 = this.st(); if (s9.dimT > 0) s9.dimT = Math.max(0, U.r4(s9.dimT - dt));   // v0.10.9 玄狐掃暗的燈
          this.foxT = (this.foxT || 0) - dt; if (this.foxT <= 0) { this.foxT = 2; this.foxTick(); }
          this.shadeTick();   // v0.10.10 背陽
          this.coilTick(dt);   // v0.10.11 玄蛇纏著
          this.flipTick(dt);   // v0.10.14 反轉
          if (root.CH2_KIN) root.CH2_KIN.tick(this, g, dt);   // v0.10.18 拓、蠹、玄虎、玄鳥
          if (root.CH2_CORNERS) root.CH2_CORNERS.tick(this, g, dt);   // v0.10.22 四角的小事件
        }
      },
      // E：地縫（兩面都是下去／上來）、黃獸
      titleType(title) {   // 說話框的標題是哪一種生靈說的（后土、黃獸、噎鳴；別的回 null）
        const map = [[T_('后土', 'Houtu', '后土'), '后土'], [T_('黃獸', 'Yellow Beast', '黄獣'), '黃獸'], [T_('兩隻黃獸', 'The two yellow beasts', '二頭の黄獣'), '黃獸'], [T_('噎鳴', 'Yeming', '噎鳴'), '噎鳴']];
        const hit = map.find(m => m[0] === title); return hit ? hit[1] : null;
      },
      // ---------- v0.10.44 土正是誰（使用者定，docs/STORY-CH2.md「全章暗線」、DAILY〈一百九十五〉） ----------
      named() { return !!this.st().named; },
      kin() { const s = this.st(); return !!(s.flip || s.end || s.kinTold || s.named === 'told' || s.named === 'old'); },   // 「共工的兒子」說得出口了沒有：只在終局（紙開始翻、結局之後；使用者：「『共工之子』千萬不能在遊戲終局以前就暴露」），或之前的存檔本來就聽過
      readHalf(x, y) {   // v0.10.90 戊1：斷碑跟碑、地標一樣是直排框貼著那一格（g.readBox）；半截斷碑（線索三之一，《左傳·昭公二十九年》蔡墨「共工氏有子曰句龍，為后土」的下半截；v0.10.45 只留這一截）
        const ttl = T_('半截斷碑', 'Half a broken stele', '断碑の半分'), ok = [{ label: T_('知道了', 'I see', 'わかった') }];
        { const s = this.st(); if (s.steleA && x === s.steleA[0] && y === s.steleA[1]) { this.readHalfA(); return; } }
        if (this.st().steleA) this.clue('stB');
        const B = KEEP(T_('「后土，此其二祀也。后土為社；稷，田正也。」', '“Houtu; these are the two sacrifices. Houtu is the god of the soil; Ji is the officer of the fields.”', '「后土と為る。此れ其の二祀なり。后土を社と為す。稷は田正なり」'));
        const src = T_('（《左傳·昭公二十九年》，蔡墨的話。）', '(Zuozhuan, twenty-ninth year of Duke Zhao: the words of Cai Mo.)', '（《左伝·昭公二十九年》、蔡墨の言葉。）');
        this.clue('stB');
        const s0 = this.st();
        if (s0.steleA) { const p0 = this.pieceSteles(); g.readBox(ttl, [T_('半截斷碑，斷口很新。上半截在天柱下的地縫邊：', 'Half of a broken stele, the break still fresh. The upper half lies by the rift beneath the Pillar:', '断碑の半分。割れ口はまだ新しい。上の半分は天柱の下の裂け目のそばにある：'), B, src].concat(p0), { x, y }); if (root.SFX && SFX.learn) SFX.learn(); if (g.save) g.save(); return; }   // v0.10.49 終局以後（上半截已經震出來）
        g.readBox(ttl, [T_('半截斷碑，斷口很新。上半截不知落在哪裡：', 'Half of a broken stele, the break still fresh. Where the upper half fell, no one knows:', '断碑の半分。割れ口はまだ新しい。上の半分がどこに落ちたのかはわからない：'), B, src], { x, y });   // 不替玩家拼（使用者：共工之子終局以前不能說破）
        if (root.SFX && SFX.learn) SFX.learn(); if (g.save) g.save();
      },   // 識破了沒有（'read' 自己拼出來叫了他的名字、'told' 他自己說的、'old' 之前的存檔）
      placeSteleA() {   // v0.10.49 斷碑的上半截（《左傳·昭公二十九年》「共工氏有子曰句龍，為」）：終局才出現（已經說破了），落在地縫邊、不擋繩
        const s = this.st(), B = this.back, o = this.riftO && this.riftO(); if (s.steleA || !B || !o) return;
        const ok = (x, y) => { const d = DB[B.get(x, y)]; return !!d && d.walk > 0 && d.kind !== 'water' && B.get(x, y) !== '罅' && !(this.strandAt && this.strandAt(x, y)) && !this.backEnts.at(x, y); };
        for (let r = 4; r <= 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = o.x + dx, y = o.y + dy;
          if (ok(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([ax, ay]) => ok(x + ax, y + ay))) { B.set(x, y, '碣'); s.steleA = [x, y]; setTimeout(() => g.toast(T_('斷碑', 'A broken stele', '断碑'), T_('紙一翻，地縫邊震出了半截斷碑。', 'As the paper turns, half a broken stele is shaken loose beside the rift.', '紙がめくれると、裂け目のそばに断碑の半分が揺さぶり出された。'), 9000, { k: 'event', at: { x, y }, seal: '碑' }), 4000); return; }
        }
      },
      canKinName() { const s = this.st(); return s.named === 'told' && !!s.pieced && !s.kinNamed; },   // v0.10.49 拼齊了兩截斷碑，可以叫他的本名
      nameKin(after) {   // v0.10.49 叫他句龍：跟自己讀出名字一樣（named 'read'），「透」又拿得到
        const s = this.st(); if (!this.canKinName()) return; s.named = 'read'; s.namedBy = 'pieced'; s.kinNamed = g.day(); this.addTrust(2);
        g.talk(T_('后土', 'Houtu', '后土'), [
          T_('「句龍。」', '“Goulong.”', '「句龍」'),
          T_('他的手停在繩上，很久沒有動。「碑上的字，是你自己拼起來的。」', 'His hands stop on the rope and stay there a long while. “You put the words on that stele together yourself.”', '彼の手は縄の上で止まり、長いあいだ動かなかった。「碑の字は、お前が自分でつなぎ合わせたのだな」'),
          T_('「父親叫我的時候，就是這樣叫的。」', '“That is how my father used to call me.”', '「父がわたしを呼ぶときは、そう呼んだ」')
        ], [{ label: T_('知道了', 'I see', 'わかった'), fn: after }]);
        if (root.SFX && SFX.learn) SFX.learn(); if (g.save) g.save();
      },
      houName() { return this.named() ? T_('后土', 'Houtu', '后土') : T_('土正', 'Tuzheng', '土正'); },
      mask(x) {   // 給人看的字：沒識破以前，后土一律寫成土正（古書原文用 KEEP 標過的不換）；game.js 的說話、提示、訊息、建議下一步都過這一道
        if (x == null || this.named()) return x; const s0 = String(x); if (s0.indexOf('后土') < 0 && s0.indexOf('Houtu') < 0) return x;
        return s0.replace(/后土/g, '土正').replace(/Houtu/g, 'Tuzheng');
      },
      readHalfA() {   // v0.10.49 上半截：「共工氏有子曰句龍，為」
        const ttl = T_('半截斷碑', 'Half a broken stele', '断碑の半分'), ok = [{ label: T_('知道了', 'I see', 'わかった') }];
        this.clue('stA');
        const A = T_('「共工氏有子曰句龍，為——」', '“Gonggong had a son named Goulong, who became —”', '「共工氏に子有り、句龍と曰ふ。……」');
        const src = T_('（《左傳·昭公二十九年》，蔡墨的話。）', '(Zuozhuan, twenty-ninth year of Duke Zhao: the words of Cai Mo.)', '（《左伝·昭公二十九年》、蔡墨の言葉。）');
        const c = this.st().clue || {}, more = this.pieceSteles();
        g.readBox(ttl, [T_('半截斷碑，是上半截，斷口還新。', 'Half of a broken stele — the upper half, the break still fresh.', '断碑の半分。上の半分で、割れ口はまだ新しい。'), A, src].concat(more.length ? more : [c.stB ? '' : T_('下半截不在這裡。', 'The lower half is not here.', '下の半分はここにはない。')]).filter(Boolean), this.st().steleA ? { x: this.st().steleA[0], y: this.st().steleA[1] } : g.facing());
        if (root.SFX && SFX.learn) SFX.learn(); if (g.save) g.save();
      },
      pieceSteles() {   // 兩截都讀過了：拼起來是全句；名字是他自己說的，就可以叫他本名了
        const s = this.st(), c = s.clue || {}; if (!c.stA || !c.stB) return [];
        const first = !s.pieced; if (first) s.pieced = g.day();
        const all = KEEP(T_('「共工氏有子曰句龍，為后土，此其二祀也。后土為社；稷，田正也。」', '“Gonggong had a son named Goulong, who became Houtu; these are the two sacrifices. Houtu is the god of the soil; Ji is the officer of the fields.”', '「共工氏に子有り、句龍と曰ふ。后土と為る。此れ其の二祀なり。后土を社と為す。稷は田正なり」'));
        return [T_('兩截拼在一起，是一整句：', 'Put together, the two halves make one sentence:', '二つを合わせると一つの文になる：'), all].concat(s.named === 'told' && !s.kinNamed ? [T_('你知道該怎麼叫他了。', 'You know what to call him now.', '彼をどう呼べばいいか、もうわかる。')] : []);
      },
      keepName: KEEP,
      clue(k) { const s = this.st(), c = s.clue || (s.clue = {}); if (!c[k]) { c[k] = g.day(); return true; } return false; },   // 讀到一條線索（five 黃獸引五官、gen 噎鳴說后土生噎鳴、stB 東北的半截斷碑；西南的反字記在 ev.sw；v0.10.44 的 stA 那一截 v0.10.45 拿掉了）
      clues() { const s = this.st(), c = s.clue || {}, ev = s.ev || {}; return { five: c.five, gen: c.gen, stB: c.stB, sw: ev.sw }; },
      canName() {   // 三步拼齊：土正就是后土（黃獸引五官，或噎鳴說后土生噎鳴）＋古書裡的后土（西南的反字，或東北的半截斷碑；v0.10.45 斷碑只剩一截）
        const c = this.clues(); return !this.named() && !!(c.five || c.gen) && !!(c.sw || c.stB);
      },
      nameHim() {   // 叫出他的名字
        const s = this.st(); if (s.named) return; s.named = 'read'; s.namedDay = g.day(); this.addTrust(2);
        const e = this.backEnts && this.backEnts.list.find(o => o.type === '后土'); if (e) { e.fx = 0; e.fy = 1; }
        if (root.CH2_HELP && CH2_HELP.names) CH2_HELP.names(true);
        g.talk(T_('后土', 'Houtu', '后土'), [
          T_('「……」他第一次整個轉過身來。「你讀到了。」', '“…” For the first time he turns all the way round. “You read it.”', '「……」彼は初めて体ごとこちらを向いた。「読んだのか」'),
          T_('「土正是官名。后土，也是官名。」他看著你，很久沒說話。', '“Tuzheng is an office. Houtu is an office too.” He looks at you and says nothing for a long while.', '「土正は官の名だ。后土も、官の名だ」彼はお前を見つめ、長いあいだ黙っていた。'),
          T_('「我沒騙你。我只是沒說。」他轉回去，背對著你。「其餘的，四條都繫上那天，你就知道了。」', '“I did not lie to you. I only did not say.” He turns away again, his back to you. “The rest you will know on the day all four are tied.”', '「騙したのではない。言わなかっただけだ」彼はまた背を向けた。「残りは、四本とも結ばれた日にわかる」'),   // 父子與本名留到終局
        ], [{ label: T_('知道了', 'I see', 'わかった') }]);
        g.toast(T_('識破', 'Named', '見破る'), T_('土正就是后土。從此他的名字寫作后土。', 'Tuzheng is Houtu. From now on he goes by Houtu.', '土正は后土だった。これからは后土と記す。'), 9000, { k: 'event', seal: '識' });
        g.barSig = ''; if (g.save) g.save();
      },
      // ---------- v0.10.43 對話的低語（使用者定，docs/DAILY.md〈一百九十四〉；合成在 ch2/murmur.js） ----------
      voiceOf(title, e) {   // 這一頁放誰的低語：后土、噎鳴照標題；黃獸分左右（帶路的、離地縫右邊那一頭近的是右邊那隻）
        const ty = (e && e.type) || this.titleType(title); if (!ty) return null;
        if (ty === '后土' || ty === '噎鳴') return ty;
        if (ty !== '黃獸') return null;
        if (!e) e = this.speakerFor(title);
        if (!e || e.guide) return '黃獸右';
        const yc = this.yellowCells(); if (yc.length < 2) return '黃獸右';
        return Math.hypot(e.x - yc[0][0], e.y - yc[0][1]) < Math.hypot(e.x - yc[1][0], e.y - yc[1][1]) ? '黃獸左' : '黃獸右';
      },
      murmur(title, e, opt) {   // game.js 的 talk() 一打開說話框就叫：照說話的是誰放一段；opt.voice 指定（兩隻黃獸同一頁都說話就照順序各放一段）；上一段淡掉；靜音不放
        if (!g.under() || !root.MURMUR) return;
        const v = (opt && opt.voice) || this.voiceOf(title, e); if (!v) return;
        const list = (Array.isArray(v) ? v : [v]).filter(w => MURMUR.VOICES[w]); if (!list.length) return;
        this.lastMurmur = { list, t: g.world.time };
        if (!root.SFX) return;
        SFX.play((c, out, t) => {
          const old = this.murBus; if (old) { try { old.gain.setTargetAtTime(0, t, 0.03); setTimeout(() => { try { old.disconnect(); } catch (err) { /* 已斷 */ } }, 400); } catch (err) { /* 換了 AudioContext */ } }
          const bus = c.createGain(); bus.connect(out); this.murBus = bus;
          let at = t; for (const w of list) { MURMUR.play(c, bus, w, at); at = Math.max(at, c.currentTime) + MURMUR.length(w) + 0.18; }
        });
      },
      speakerFor(title) {   // v0.10.41 D：game.js 的 talk() 問這一段話是誰說的——照標題認是后土、黃獸還是噎鳴，先找你剛按 E 面對的那一隻，沒有就找最近的
        if (!g.under() || !this.backEnts) return null;
        const ty = this.titleType(title); if (!ty) return null;
        const p = g.player, le = this.talkEnt;
        if (le && le.type === ty && this.backEnts.list.indexOf(le) >= 0 && U.cheb(le.x, le.y, p.x, p.y) <= 16) return le;
        let best = null, bd = 17; for (const e of this.backEnts.list) if (e.type === ty && !e.leaving) { const d = U.cheb(e.x, e.y, p.x, p.y) + (e.guide ? -0.5 : 0); if (d < bd) { bd = d; best = e; } }   // 帶路的那一隻先
        return best;
      },
      gather(t, e) {
        if (e) this.talkEnt = e;   // v0.10.41 D：面對的那一隻（說話框指著牠）
        const p = g.player, w = g.world;
        const near = g.under() ? this.backEnts.list.filter(o => (o.type === '后土' || o.type === '噎鳴' || o.type === '黃獸') && U.cheb(o.x, o.y, p.x, p.y) <= 2) : [];   // v0.10.7 后土；v0.10.12 噎鳴；v0.10.28（整體糾察）黃獸也照這個規矩（原本兩格內的 E 一律攔下來說話，面向地縫按 E 爬不上去、翻紙中頂不住）
        const tch = w.get(t.x, t.y), td = DB[tch];
        if (g.under() && tch === '碣') { this.readHalf(t.x, t.y); return true; }   // v0.10.44 斷碑
        if (g.under() && root.CH2_HUNDUN && root.CH2_HUNDUN.gather(this, g, t, e)) return true;   // v0.10.60 渾敦：拿鎬鑿亮著的竅
        let who = near.find(o => o === e) || null;   // v0.10.8 自查：面向他，或在他身旁、面前沒有可取的東西，才跟他說話（原本兩格內的 E 全被攔下）
        if (!who && !e && tch !== '華' && !(td && (td.yield || td.kind === 'object')) && !(tch === '罅' && this.onCrack(t.x, t.y)) && !(g.under() && this.flipping() && this.strandAt(t.x, t.y))) { const fl = Math.hypot(p.fx, p.fy) || 1, face = (o) => ((o.x - p.x) * p.fx + (o.y - p.y) * p.fy) / fl / (Math.hypot(o.x - p.x, o.y - p.y) || 1); who = near.filter(o => U.cheb(o.x, o.y, p.x, p.y) <= 1).sort((a, b) => face(b) - face(a))[0] || null; }   // 兩個都在身旁：先跟面朝著的那一個說   // v0.10.14：反轉中面向一股繩或地縫，就是剪或頂，不是跟身旁的后土說話
        if (who && who.type === '后土' && this.flipping() && !(this.st().flip.stag > 0) && !(root.CH2_HUNDUN && root.CH2_HUNDUN.active(this)) && g.heldDmg && g.heldDmg() > 0 && U.cheb(who.x, who.y, p.x, p.y) <= 1) { const m = this.boutHit(who); if (m) g.message(m); return true; }   // v0.10.45 跟后土打：他握著繩時，拿著兵器在身旁按 E 是打；他鬆手了，按 E 是說
        if (who && !who.mud && root.CH2_GUIDE && !this.flipping() && !this.st().end && root.CH2_GUIDE.talk(this, g, who, () => (who.type === '后土' ? this.talkHoutu(false) : this.talkYellow()))) return true;   // v0.10.33 帶路的、要不要帶路
        if (who) { if (who.type === '后土') this.talkHoutu(false); else if (who.type === '黃獸') this.talkYellow(); else this.talkYeming(); return true; }   // v0.10.28：面向地縫是爬（翻紙中是頂），不是跟身旁的誰說話
        if (g.under() && this.flipping()) {   // v0.10.14 反轉中：面向地縫是頂（按住），面向一股繩是剪
          if (w.get(t.x, t.y) === '罅' && this.onCrack(t.x, t.y)) { if (root.CH2_HUNDUN && root.CH2_HUNDUN.askCrack(this, g)) return true; this.braceHint(); return true; }   // v0.10.60 渾敦那一段：面向地縫是順著總繩到囟（他握著繩，不必頂）
          const sk = !e && this.strandAt(t.x, t.y); if (sk) { this.cutStrand(sk); return true; }
        }
        if (g.under() && root.CH2_CORNERS && root.CH2_CORNERS.gather(this, g, t, e)) return true;   // v0.10.22 石下的玄狐、壁上的反字、漂來的東西
        if (g.under() && !e && (tch === '壁' || tch === '骨' || tch === '囟' || tch === '關')) { this.hitWall(t.x, t.y); return true; }   // v0.10.39 骨、囟、關也一樣打不碎   // v0.10.31 石壁：鏗的一聲，紋絲不動（原本只說「取不走」）
        if (w.get(t.x, t.y) === '罅' && this.onCrack(t.x, t.y)) { this.askCrack(); return true; }
        if (!g.under() && !e && this.severed()) { const k = (g.gateKeyAt && g.gateKeyAt(t.x, t.y)) || (g.netGateAt && g.netGateAt(t.x, t.y)), gt = k && g.player.gates[k] && g.player.gates[k].net !== undefined && !g.player.gates[k].water && (this.ensureBack().gates || []).find(o => o.id === g.player.gates[k].net); if (gt && !g.naming) { this.askTree(k); return true; } }   // v0.10.16 斷之後的路
        if (g.under() && w.get(t.x, t.y) === '華' && !e && root.CH2_WAY && root.CH2_WAY.mingAt(this, t.x, t.y)) { root.CH2_WAY.openMing(this, g, t.x, t.y); return true; }   // v0.10.52 明：跳到別處的明（或摘下）
        if (g.under() && w.get(t.x, t.y) === '華' && !e) { this.pickHua(t.x, t.y); return true; }   // v0.10.7 摘若華
        if (g.under() && tch === '結' && !e && root.CH2_WAY) { const k = this.back.knotAt(t.x, t.y, 0.5); if (k && (this.st().knots || {})[k.id] && root.CH2_WAY.openNet(this, g, k.id)) return true; }   // v0.10.52 網目：面向繫上的結，順著繩滑過去
        if (g.under() && (tch === '維' || tch === '結') && !e) { this.tieKnot(this.back.knotAt(t.x, t.y, 0.5)); return true; }   // v0.10.9 繫維
        if (g.under() && tch === '根' && !e) { this.openRoots(); return true; }   // v0.10.9 根路
        if (g.under() && tch === '株' && !e) { this.lookTree(); return true; }   // v0.10.12 長明株
        return false;
      },
      // ---------- v0.10.7 若華：摘（E）、放回紙背（F）；根梢的三日後再開 ----------
      huaSpot(x, y) { for (const gt of this.back.gates) { const dx = x - gt.x, dy = y - gt.y; if ((dx === -2 && dy === 0) || (dx === 0 && dy === -1) || (dx === 2 && dy === 0)) return gt; } return null; },
      pickHua(x, y) {
        const s = this.st(), k = U.key(x, y);
        if (!g.canAdd('華', 1)) { g.message(T_('囊裡放不下若華了。', 'No room in your bag for the Ruo flower.', '袋に若華を入れる場所がない。')); if (root.SFX) SFX.fail(); return; }
        const put = s.huaPut && s.huaPut[k], young = Object.keys(s.trees || {}).find(id => s.trees[id] && !s.trees[id].grown && s.trees[id].x === x && s.trees[id].y === y);   // v0.10.12
        if (young) delete s.trees[young];
        this.back.set(x, y, put ? put : '苔');
        if (put) delete s.huaPut[k];
        if (this.huaSpot(x, y)) { s.hua = s.hua || {}; s.hua[k] = g.day(); }   // 根梢那幾格不管是不是自己放的，摘了都記再開（v0.10.8 自查：放回根梢再摘就永遠不開了）
        g.addItem('華', 1); g.stats.picked = (g.stats.picked || 0) + 1;
        g.fx.push({ type: 'float', x, y: y - 0.3, text: '+' + tn('若華'), color: '#fbe7a6', t: 0, dur: 1 }); if (root.SFX && SFX.pick) SFX.pick();
        if (young) g.message(T_('還沒長成的長明株被你摘了下來；要長，得重新種。', 'You have picked the ever-bright tree before it grew; to grow one you must plant again.', '育ちきらない長明株を摘んでしまった。育てるには植えなおすしかない。'));
        else if (!s.huaTip) { s.huaTip = 1; g.toast(T_('若華', 'Ruo flower', '若華'), T_('摘下來的若華照樣亮著。拿著面向紙背的空地按 F 放下，就是一盞不用添油的燈；根梢的若華摘了，三日後再開。離了紙背它就不亮，地上放不得。', 'Picked, the Ruo flower still glows. Hold it, face open ground on the back of the paper and press F to set it down: a lamp that needs no oil. Those at the root tips grow back three days after you pick them. Away from the back of the paper it gives no light, so it can’t be set down above ground.', '摘んだ若華もそのまま光っている。持って紙の裏の空き地に向かい F で置けば、油のいらない灯になる。根の先の若華は摘んでも三日でまた咲く。紙の裏を離れると光らないので、表には置けない。'), 10000); }
        else g.message(T_('摘下一朵若華。', 'You pick a Ruo flower.', '若華を一輪摘んだ。'));
        g.barSig = ''; if (g.buildBag) g.buildBag();
      },
      place(st, t) {   // game.js 的 pressPlace() 先問這裡：拿著若華按 F
        if (!st || st.n !== '華') return false;
        if (!g.under()) { g.message(T_('若華離了紙背就不亮，地上放不得。', 'Away from the back of the paper the Ruo flower gives no light; it can’t be set down above ground.', '若華は紙の裏を離れると光らない。表には置けない。')); if (root.SFX) SFX.fail(); return true; }
        const w = this.back, base = w.get(t.x, t.y), bd = DB[base], s = this.st(), spot = this.treeSpot(t.x, t.y), grow = !!(spot && spot.tied && !(s.trees && s.trees[spot.id])), afloat = grow && spot.wet && base === '黑';   // v0.10.12：東南的結旁都是黑水，若華浮得住
        if (!bd || !(bd.kind === 'ground' || bd.kind === 'blank') || (base === '黑' && !afloat) || base === '罅' || this.backEnts.at(t.x, t.y) || (t.x === g.player.x && t.y === g.player.y)) { g.message(T_('這裡放不下若華，找一塊空地。', 'There’s no room for the Ruo flower here; find open ground.', 'ここには若華を置けない。空き地を探そう。')); g.fx.push({ type: 'fail', x: t.x, y: t.y, t: 0, dur: 0.6 }); return true; }
        s.huaPut = s.huaPut || {}; s.huaPut[U.key(t.x, t.y)] = base;
        w.set(t.x, t.y, '華'); g.removeItem('華', 1); g.stats.placed = (g.stats.placed || 0) + 1;
        g.fx.push({ type: 'write', x: t.x, y: t.y, ch: '華', color: '#fbe7a6', t: 0, dur: 0.35 }); if (root.SFX && SFX.place) SFX.place();
        if (grow) {   // v0.10.12 長明株：一角一株
          s.trees = s.trees || {}; s.trees[spot.id] = { x: t.x, y: t.y, day: g.day() };
          const fl = afloat ? T_('若華浮在黑水上，沒有沉下去。', 'The Ruo flower floats on the black water and does not sink. ', '若華は黒水に浮かび、沈まなかった。') : '';
          if (!s.treeTip) { s.treeTip = 1; g.toast(T_('長明株', 'An ever-bright tree', '長明株'), fl + T_('若華種在' + spot.where + '，會往上長、穿過紙，三日長成長明株，把地上的天光帶下來：地上白天它亮，入夜它暗。四角各種得一株：東北、西南、東南的結旁，西北是地縫旁。還沒長成以前摘了，就得重種。', 'Planted ' + spot.where + ', the Ruo flower will grow upward through the paper and in three days become an ever-bright tree, bringing the daylight above down with it: it shines while it is day above and dims at night. One can grow at each of the four corners: beside the knots in the northeast, southwest and southeast, and beside the rift for the northwest. Pick it before it has grown and you must plant again.', spot.where + 'に植えた若華は上へ伸びて紙を突き抜け、三日で長明株になって、表の天の光を連れてくる。表が昼なら明るく、夜は暗い。四隅に一株ずつ植えられる：北東・南西・南東の結び目のそば、北西は裂け目のそば。育ちきる前に摘めば、植えなおしだ。'), 12000); }
          else g.message(fl + T_('若華種在' + spot.where + '，三日後長成長明株。', 'Planted ' + spot.where + '; in three days it will be an ever-bright tree.', spot.where + 'に植えた。三日で長明株になる。'));
        } else if (spot && !spot.tied) g.message(T_('這條維還斷著，若華種在這裡長不上去；先把維繫上。', 'This cord is still broken; a Ruo flower planted here won’t grow up. Tie the cord first.', 'この維はまだ断たれたままで、ここに植えても若華は伸びない。先に維を結ぼう。'));
        else if (!(root.CH2_WAY && root.CH2_WAY.mark(this, g, t.x, t.y))) g.message(T_('若華放下了，照著' + this.huaReach() + '。', 'The Ruo flower is set down; it lights ' + this.huaReach() + ' around.', '若華を置いた。' + this.huaReach() + 'を照らす。'));   // v0.10.52 放在大空腔裡就記成一處明
        g.barSig = ''; if (g.buildBag) g.buildBag(); return true;
      },
      huaTick() {   // 根梢摘了的若華，三日後在原處再開（那一格空著才開）
        const s = this.st(); if (!s.hua) return;
        for (const k of Object.keys(s.hua)) {
          if (g.day() - s.hua[k] < HUA_REGROW * (s.end && s.end.kind === 'tou' ? 0.5 : 1)) continue;   // v0.10.16 透之後光透得下來，長得快一倍
          const [x, y] = k.split(',').map(Number), ch = this.back.get(x, y);
          if (ch === '華') { delete s.hua[k]; continue; }
          if ((ch === '苔' || ch === '白' || ch === '土' || ch === '礫' || ch === '菌') && !this.backEnts.at(x, y) && !(g.player.x === x && g.player.y === y)) { this.back.set(x, y, '華'); delete s.hua[k]; }
        }
      },
      // ---------- v0.10.7 螢：若華三格半內按 =，一塊麻布盛一囊 ----------
      flies(gt) { const f = (this.st().fly || {})[gt.id]; return f ? Math.max(0, Math.min(FIREFLY.n, Math.floor(f.n + (g.day() - f.day) * FLY.regrow))) : FIREFLY.n; },
      catchAt(t, e) {   // game.js 的 pressCatch() 先問這裡：面前沒有生靈、人在若華旁
        if (!g.under() || e) return false;
        const p = g.player, gt = this.back.rootAt(p.x, p.y); if (!gt || Math.hypot(p.x - gt.x, p.y - gt.y) > FLY.catchR) return false;
        const n = this.flies(gt);
        if (n < FLY.take) { g.message(T_('若華旁的螢只剩 ' + n + ' 隻，不夠一囊；過一兩天再來。', 'Only ' + n + ' fireflies are left by the Ruo flowers, not enough for a bag; come back in a day or two.', '若華のそばの蛍は残り ' + n + ' 匹で、ひと袋に足りない。一、二日してまた来よう。')); return true; }
        if (g.count('麻布') < 1) { g.message(T_('〈車胤傳〉「練囊盛數十螢火」：要一塊麻布做囊，才捉得住螢（麻四棉二織一塊）。', '“He filled a silk bag with dozens of fireflies” (Che Yin): you need a piece of hemp cloth for a bag to hold them (four hemp and two cotton weave one).', '〈車胤伝〉「練嚢に数十の蛍火を盛る」：蛍を捕まえるには袋にする麻布が一枚いる（麻四・綿二で一枚織れる）。')); if (root.SFX) SFX.fail(); return true; }
        g.removeItem('麻布', 1);
        if (!g.canAdd('螢囊', 1)) { g.addItem('麻布', 1); g.message(T_('囊裡放不下螢囊了。', 'No room in your bag for a firefly bag.', '袋に蛍嚢を入れる場所がない。')); if (root.SFX) SFX.fail(); return true; }
        g.addItem('螢囊', 1);
        const s = this.st(); s.fly = s.fly || {}; s.fly[gt.id] = { n: n - FLY.take, day: g.day() };
        g.fx.push({ type: 'float', x: p.x, y: p.y - 0.4, text: '+' + tn('螢囊'), color: 'rgb(' + FIREFLY.col + ')', t: 0, dur: 1 }); if (root.SFX && SFX.pick) SFX.pick();
        if (!s.flyTip) { s.flyTip = 1; g.toast(T_('螢囊', 'Firefly bag', '蛍嚢'), T_('麻布盛了八隻螢。選中它拿在手上就亮，照兩格半、不用蠟燭；手上有光時燈帽先熄著，省下蠟燭。拿著三日螢就散了，剩下麻布。螢一天長回四隻。', 'Eight fireflies in a piece of hemp cloth. Select it to hold it and it glows, lighting two and a half tiles with no candle; while your hand gives light the lamp hat stays dark and saves its candle. Held for three days the fireflies go, and the cloth is left. Four fireflies come back each day.', '麻布に蛍を八匹入れた。選んで手に持てば光り、二マス半を照らして蝋燭はいらない。手に光があるあいだ灯の帽子は消えていて蝋燭が減らない。三日持てば蛍は散り、麻布が残る。蛍は一日に四匹ずつ戻ってくる。'), 12000); }
        else g.message(T_('又捉了一囊螢。', 'Another bag of fireflies.', 'もうひと袋、蛍を捕まえた。'));
        g.barSig = ''; if (g.buildBag) g.buildBag(); return true;
      },
      // ---------- v0.10.9 根路（使用者定）：若木的根彼此相通——在根下面向「根」按 E，寫一處地上點亮過的若木，就到它的根下（跟地上的傳送一樣：符紙一張、力十、飽八） ----------
      rootRows(here) {
        const p = g.player, B = this.back, k0 = (B.knots || []).filter(k => !(this.st().knots || {})[k.id]);
        return Object.keys(p.gates || {}).map(key => { const t = p.gates[key]; if (!t || t.net === undefined || t.water) return null; const gt = B.gates.find(o => o.id === t.net); if (!gt || (here && gt.id === here.id)) return null;
          const sealed = !this.plateOpen(gt), knot = sealed ? null : k0.find(k => k.gate && k.gate.id === gt.id); return { key, gt, label: g.gateLabel ? g.gateLabel(t) : t.name, d: Math.hypot(gt.x - p.x, gt.y - p.y), knot, sealed }; }).filter(Boolean).sort((a, b) => (a.sealed ? 1 : 0) - (b.sealed ? 1 : 0) || (b.knot ? 1 : 0) - (a.knot ? 1 : 0) || a.d - b.d);   // v0.10.39 別塊的根：那一塊的關沒開，根路也過不去（排在最後、按不了）
      },
      openRoots() {
        const p = g.player, here = this.back.rootAt(p.x, p.y);
        if (!here || Math.hypot(p.x - here.x, p.y - here.y) > 5) { g.message(T_('若木的根從頭頂垂下來，粗得抱不住。', 'A Ruomu root hangs from above, too thick to get your arms round.', '若木の根が頭上から垂れている。抱えきれないほど太い。')); return true; }
        if (this.mode === 'first') { g.message(T_('若木的根通到別處，可是網頁版的第二章到這裡為止；根路在 Steam 版。', 'The Ruomu roots lead elsewhere, but on the web Chapter Two stops here; the root roads are in the Steam version.', '若木の根はほかの場所へ通じているが、ウェブ版の第二章はここまで。根の道は Steam 版にある。')); return true; }
        const rows = this.rootRows(here), block = g.gateBlock ? g.gateBlock() : '', esc = (x) => String(x).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
        $('tele-note').textContent = block || T_('若木的根彼此相通：寫一處你在地上點亮過的若木，順著根就到了它的根下。符紙一張、力十、飽八（囊裡符紙 ' + g.count('符紙') + ' 張）。', 'The Ruomu roots all run together: write the name of a Ruomu you lit above ground, and along the roots you come out under it. One talisman sheet, 10 stamina, 8 food (talisman sheets in your bag: ' + g.count('符紙') + ').', '若木の根はみな通じている。表で灯した若木の名を書けば、根を伝ってその根の下に出る。符紙一枚、力十、腹八（袋の符紙 ' + g.count('符紙') + ' 枚）。');
        $('tele-list').innerHTML = rows.length ? rows.map(r => '<button data-k="' + esc(r.key) + '"' + (block || r.sealed ? ' disabled' : '') + '><span class="ch">' + esc(r.label) + '</span> <small>' + (r.sealed ? ((nm) => T_('隔著骨縫：' + (nm || '那一塊紙') + '還封著', 'across the bone seam: ' + (nm || 'that plate') + ' is still sealed', '骨の縫い目の向こう：' + (nm || 'その一枚') + 'はまだ閉じている'))(r.gt ? this.plateNameAt(r.gt.x, r.gt.y) : '') + ' · ' : '') + (r.knot ? T_('離' + r.knot.dir + '的' + r.knot.name + '之維最近', 'nearest to the ' + r.knot.en + ' cord in the ' + r.knot.enDir, r.knot.jaDir + 'の' + r.knot.ja + 'の維にいちばん近い') + ' · ' : '') + T_('約 ' + Math.max(10, Math.round(r.d / 10) * 10) + ' 格', 'about ' + Math.max(10, Math.round(r.d / 10) * 10) + ' tiles', '約 ' + Math.max(10, Math.round(r.d / 10) * 10) + ' マス') + '</small></button>').join('')
          : '<p class="dim">' + T_('還沒有別處可去：根路只到得了你在地上點亮過的若木（建木、扶桑也算）。', 'Nowhere else to go yet: the root roads only reach Ruomu you lit above ground (Jianmu and Fusang count too).', 'まだほかに行ける所がない。根の道は表で灯した若木（建木・扶桑も）にしか通じない。') + '</p>';
        if (this.severed()) {   // v0.10.16 斷之後：這條根通到地上點亮過的若木，就爬得上去
          const up = this.rootKey(here.id), t = up && p.gates[up];
          $('tele-list').insertAdjacentHTML('afterbegin', up ? '<button data-up="' + esc(up) + '"' + (this.climbBlock() ? ' disabled' : '') + '><span class="ch">' + T_('順著根爬上去', 'Climb up the root', '根を伝って上る') + '</span> <small>' + T_('到地上的「' + esc(g.gateLabel ? g.gateLabel(t) : t.name) + '」旁', 'to ' + esc(g.gateLabel ? g.gateLabel(t) : t.name) + ' above', '表の「' + esc(g.gateLabel ? g.gateLabel(t) : t.name) + '」のそばへ') + '</small></button>'
            : '<p class="dim">' + T_('這棵若木在地上還沒點亮，順著根爬不上去。', 'This Ruomu is not lit above ground; its root can’t be climbed.', 'この若木は表でまだ灯していない。根を伝って上れない。') + '</p>');
          const ub = $('tele-list').querySelector('button[data-up]'); if (ub) ub.addEventListener('click', () => this.rootUp(ub.dataset.up));
        }
        $('tele-list').querySelectorAll('button[data-k]').forEach(b => b.addEventListener('click', () => this.rootTo(b.dataset.k)));
        g.teleOpen = true; $('tele').classList.remove('hidden'); g.keys.clear(); g.action = null; if (g.stopWalk) g.stopWalk();
        if (!this.st().rootTip) { this.st().rootTip = 1; g.toast(T_('根路', 'Root roads', '根の道'), T_('若木的根在紙背彼此相通。你在地上點亮過的若木，根下都去得了；到的是根下的洞，土伯不進來。', 'Under the paper the Ruomu roots all run together. You can reach the roots of any Ruomu you lit above ground; you come out in the cave under it, where no Tubo comes.', '紙の裏では若木の根がみな通じている。表で灯した若木なら、どの根の下へも行ける。出るのは根の下の洞で、土伯は入ってこない。'), 10000); }
        return true;
      },
      rootTo(key) {
        const p = g.player, t = (p.gates || {})[key], gt = t && this.back.gates.find(o => o.id === t.net); if (!gt) return;
        if (!this.plateOpen(gt)) { const nm = this.plateNameAt(gt.x, gt.y) || T_('那一塊紙', 'that plate', 'その一枚'); g.message(T_('那棵若木的根在骨縫另一頭，' + nm + '還封著，根路過不去。', 'That Ruomu’s root is across the bone seam; ' + nm + ' is still sealed and the root road won’t go through.', 'その若木の根は骨の縫い目の向こう。' + nm + 'はまだ閉じていて、根の道は通らない。')); if (root.SFX) SFX.fail(); return; }   // v0.10.39
        const block = g.gateBlock ? g.gateBlock() : ''; if (block) { g.message(block); if (root.SFX) SFX.fail(); return; }
        const B = this.back, ok = (x, y) => { const d = DB[B.get(x, y)]; return d && d.walk > 0 && B.get(x, y) !== '黑' && !this.backEnts.at(x, y); };
        let at = null; for (const [dx, dy] of [[0, 1], [0, 0], [1, 1], [-1, 1], [0, 2], [1, 0], [-1, 0]]) if (ok(gt.x + dx, gt.y + dy)) { at = [gt.x + dx, gt.y + dy]; break; }
        if (!at) { g.message(T_('那棵若木的根下站不住人。', 'There’s nowhere to stand under that Ruomu’s roots.', 'その若木の根の下には立つ場所がない。')); return; }
        if (g.closeTele) g.closeTele();
        if (!g.test) { g.removeItem('符紙', 1); p.sta = Math.max(0, p.sta - 10); p.food = Math.max(0, p.food - 8); }
        if (root.CH2_ACH) root.CH2_ACH.note(this, 'root');   // v0.10.23 成就：走過根路
        p.x = p.rx = p.fromX = at[0]; p.y = p.ry = p.fromY = at[1]; p.moveT = 0; p.leg = null; if (g.stopWalk) g.stopWalk(); g.keys.clear();
        const R = g.renderer; if (R) { R.camInit = false; R.lastMobile = []; }
        g.fx.push({ type: 'float', x: at[0], y: at[1] - 0.5, text: T_('根路', 'root road', '根の道'), color: '#d6ae79', t: 0, dur: 1.2 }); if (root.SFX && SFX.learn) SFX.learn();
        g.message(T_('順著若木的根，到了「' + (g.gateLabel ? g.gateLabel(t) : t.name) + '」的根下。', 'Along the Ruomu roots you come out under ' + (g.gateLabel ? g.gateLabel(t) : t.name) + '.', '若木の根を伝って、「' + (g.gateLabel ? g.gateLabel(t) : t.name) + '」の根の下に出た。'));
        g.barSig = ''; if (g.save) g.save();
      },
      // ---------- v0.10.9 四維的結：麻搓成繩，接上斷了的維 ----------
      knotCount() { return Object.keys(this.st().knots || {}).length; },
      huaReach() {   // v0.10.73：若華照幾格（每繫一條維亮半格，applyKnots），說成字；原本一律寫「兩格半」
        const h = Math.round(2 * (DB['華'] ? DB['華'].light : 2.5)), n = Math.floor(h / 2), half = h % 2 === 1;
        const ZH = ['零', '一', '兩', '三', '四', '五', '六'], EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'], JA = ['零', '一', '二', '三', '四', '五', '六'];
        return T_(ZH[n] + '格' + (half ? '半' : ''), EN[n] + (half ? ' and a half' : '') + ' tile' + (n > 1 || half ? 's' : ''), JA[n] + 'マス' + (half ? '半' : ''));
      },
      applyKnots() { DB['華'].light = U.r4(2.5 + 0.5 * this.knotCount()); for (const k of this.back ? this.back.knots || [] : []) if ((this.st().knots || {})[k.id] && this.back.get(k.x, k.y) === '維') this.back.set(k.x, k.y, '結'); },   // 每繫一條，若華亮半格（〈一百三十一〉三「地下亮一點」）
      tieKnot(k) {
        if (k && k.id !== 'NW' && !this.st().nw) { g.message(T_('先把手上那截地維繫在地縫邊——西北蹏通那一條，紙才繃得住別的。', 'First tie the cord in your hand at the rift (Passing Hooves, northwest); only then will the paper hold the others.', 'まず手の地維を裂け目に結べ。北西の蹏通が張ってこそ、紙はほかの維を支えられる。')); return; }   // v0.10.39 西北最先
        if (!k) return; const p = g.player, s = this.st(); s.knots = s.knots || {};
        if (s.knots[k.id]) { g.message(T_(k.dir + '的' + k.name + '之維已經繫上了。', 'The ' + k.en + ' cord in the ' + k.enDir + ' is already tied.', k.jaDir + 'の' + k.ja + 'の維はもう結んである。')); return; }
        if (this.flipping()) { g.message(T_('紙正在翻，騰不出手來繫維。', 'The paper is turning; you have no hand free to tie a cord.', '紙が翻りかけていて、維を結ぶ手が空かない。')); return; }   // v0.10.28（整體糾察）翻紙中、斷了以後不能再繫：剪一股再繫回去，膽氣、交情可以一直刷
        if (s.end && s.end.kind === 'duan') { g.message(T_('四股都斷了，這一角的結再也繫不上。', 'All four strands are cut; this knot can never be tied again.', '四本とも断たれ、この隅の結び目はもう結べない。')); return; }
        const guard = this.backEnts.list.find(e => e.type === '土伯' && e.gate === 'k:' + k.id && U.cheb(e.x, e.y, p.x, p.y) <= 12);
        if (guard && !this.calm()) { g.message(T_('守結的土伯還在，手一碰繩牠就撲過來。先把牠引開，或斃了牠。', 'The Tubo that keeps this knot is still here; touch the cord and it lunges. Draw it off first, or slay it.', '結び目を守る土伯がまだいる。縄に触れたとたん飛びかかってくる。まず引き離すか、倒すかだ。')); if (root.SFX) SFX.fail(); return; }
        const hemp = k.hemp || KNOT_HEMP;
        if (g.count('麻') < hemp) { g.message(T_((k.slack ? '斷口離得遠，繩要長一截：' : '斷口毛毛的，要把麻搓成繩才接得上：') + '麻 ' + hemp + ' 束（囊裡 ' + g.count('麻') + '）。', (k.slack ? 'The ends are far apart; the rope must be longer: ' : 'The break is frayed; you need to twist hemp into rope to splice it: ') + hemp + ' hemp (you have ' + g.count('麻') + ').', (k.slack ? '切り口が離れていて、縄を長くしないと届かない：' : '切り口がほつれていて、麻を撚って縄にしないと継げない：') + '麻 ' + hemp + ' 束（袋に ' + g.count('麻') + '）。')); if (root.SFX) SFX.fail(); if (root.CH2_INK) root.CH2_INK.teach(this, g); return; }   // v0.10.133 頭一回麻不夠：教借墨
        if (p.sta < KNOT_STA) { g.message(T_('力有未逮，繫不緊。', 'You haven’t the strength to pull it tight.', '力が足りず、きつく結べない。')); return; }
        g.removeItem('麻', hemp); p.sta = U.r4(p.sta - KNOT_STA); s.knots[k.id] = g.day(); if (k.slack) s.slack = Object.assign(s.slack || {}, { [k.id]: g.day() }); this.back.set(k.x, k.y, '結'); this.applyKnots();   // v0.10.11 東南繫不滿：記在 p.ch2.slack（留給結局）
        g.renderer && (g.renderer.shake = 0.35); if (root.SFX && SFX.fuse) SFX.fuse(); g.fx.push({ type: 'float', x: k.x, y: k.y - 0.6, text: T_('繫', 'tied', '結ぶ'), color: '#f0d696', t: 0, dur: 1.6 });
        const got = g.addCourage(30, 'kill'); this.addTrust(TRUST.knot);   // v0.10.12 交情
        if (k.slack) { g.toast(T_(k.name + '之維', 'The cord of ' + k.en, k.ja + 'の維'), T_('你把麻搓成長長的一條繩，接上斷了的維。可是怎麼拉都差一截，結打上了，鬆鬆的。〈天問〉：「八柱何當，東南何虧？」〈天文訓〉：' + k.quote[0] + '膽氣 +', 'You twist the hemp into one long rope and splice the broken cord. But pull as you may, it falls a little short: the knot is tied, and slack. “On what do the eight pillars stand? Why is the southeast deficient?” (Tianwen of the Chuci). ' + k.quote[1] + ' (Tianwen of the Huainanzi). Courage +', '麻を長い縄に撚り、断たれた維を継いだ。だがどう引いても少し足りない。結び目はできたが、緩い。〈天問〉「八柱何くにか当たる、東南何ぞ虧く」。〈天文訓〉' + k.quote[2] + '胆力 +') + g.shown('cour', got) + T_('。回去看看后土。', '. Go back and see Houtu.', '。后土の様子を見に戻ろう。'), 12000, { k: 'event', at: g.facing(), seal: '維' }); if (root.CH2_GUIDE) root.CH2_GUIDE.onTied(this, g, k); if (g.save) g.save(); return; }
        g.toast(T_(k.name + '之維', 'The cord of ' + k.en, k.ja + 'の維'), T_('你把麻搓成繩，接上斷了的維，打了一個結。紙背輕輕一震，遠處若木的根下亮了一點。〈天文訓〉：' + k.quote[0] + '膽氣 +', 'You twist the hemp into rope, splice the broken cord and tie a knot. The back of the paper gives a faint shudder, and far off, under the Ruomu roots, it grows a little brighter. ' + k.quote[1] + ' (Tianwen). Courage +', '麻を撚って縄にし、断たれた維を継いで結び目を作った。紙の裏がかすかに震え、遠い若木の根の下が少し明るくなった。〈天文訓〉' + k.quote[2] + '胆力 +') + g.shown('cour', got) + T_('。回去看看后土。', '. Go back and see Houtu.', '。后土の様子を見に戻ろう。'), 12000, { k: 'event', at: g.facing(), seal: '維' });
        if (root.CH2_GUIDE) root.CH2_GUIDE.onTied(this, g, k);   // v0.10.33 后土在旁邊看著的：他放手
        if (g.save) g.save();
      },
      // ---------- v0.10.9 玄狐 ----------
      foxTick() {   // 每個結那一帶各生牠的生靈（v0.10.9 東北玄狐；v0.10.10 西南玄豹）
        const p = g.player, B = this.back;
        for (const k of B.knots || []) {
          const type = k.beast, cfg = type === '玄豹' ? PARD : type === '玄蛇' ? SNAKE : FOX; if (!type || Math.hypot(p.x - k.x, p.y - k.y) > cfg.region + 40) continue;
          if (this.backEnts.list.filter(e => e.type === type && U.cheb(e.x, e.y, p.x, p.y) <= 60).length >= cfg.n) continue;
          for (let i = 0; i < 24; i++) {
            const a = Math.random() * 6.283, r = 14 + Math.random() * 10, x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r);
            if (Math.hypot(x - k.x, y - k.y) > cfg.region || !this.backEnts.canStand(type, x, y, true) || this.backEnts.at(x, y) || B.rootAt(x, y)) continue;
            this.backEnts.add(type, x, y, { moveT: 1, cd: 6 + Math.random() * 6, fx: 0, fy: 1 }); break;
          }
        }
      },
      foxAct(e, p, d) {   // v0.10.51 學燈、蹲在險處：扮成一盞燈蹲在黑水邊（玄蛇在水裡等），你走近了才露原形跑掉；不再掃暗你的燈
        if (root.CH2_CORNERS && root.CH2_CORNERS.foxAct(this, g, e, p, d)) return true;   // v0.10.22 狐報德：壓著的、放走的、回來照路的、報德以後的東北玄狐
        const E = this.backEnts, s = this.st(), lit = g.hasLight();
        if (e.flee > 0) { e.lure = false; e.trap = null; e.moveT = FOX.fast; E.stepTo(e, p.x, p.y, true, true); return true; }   // 露了原形就跑
        if (e.provoked > 0 && d <= 1 && !p.dead) { E.maul(e, g); e.moveT = 0.6; e.flee = 6; e.lure = false; return true; }   // 打牠才回咬
        if (!e.trap) e.trap = { at: this.foxTrap(e) };
        if (lit && d <= FOX.lureR) {   // 扮成燈：不動，蹲在那裡亮著
          if (d <= FOX.reveal && !p.dead) {
            e.flee = FOX.flee; e.lure = false; e.trap = null; e.moveT = 0.3;
            g.fx.push({ type: 'float', x: e.x, y: e.y - 0.6, text: T_('是狐', 'a fox!', '狐だ'), color: '#9fb3c8', t: 0, dur: 1.2 });
            if (!s.foxTip) { s.foxTip = 1; g.toast(T_('玄狐', 'Black fox', '玄狐'), T_('那盞「燈」是一隻玄狐（〈海內經〉幽都之山「玄孤蓬尾」）。牠學燈的樣子，蹲在黑水邊、暗處這些險地方等你走過去；走近了才露出原形跑掉。看見一盞不該在那裡的燈，先想想是誰點的。', 'That “lamp” was a black fox (“black foxes with bushy tails” on the mountain of Youdu). It mimics a light and crouches at the edge of black water and other dangerous places, waiting for you to walk over; only when you are close does it show itself and bolt. When you see a lamp where no lamp should be, ask yourself who lit it.', 'あの「灯」は玄狐だった（〈海内経〉幽都の山「玄孤の蓬尾なる」）。灯のふりをして黒水のほとりや暗がりなど危ないところにうずくまり、こちらが歩み寄るのを待つ。近づいてはじめて正体を見せて逃げる。あるはずのない灯を見たら、誰がともしたのかまず考えろ。'), 12000, { k: 'meet', e }); }
            else g.message(T_('那盞燈又是一隻玄狐，跑了。', 'That lamp was another black fox, and it has run off.', 'あの灯もまた玄狐で、逃げていった。'));
            return true;
          }
          e.lure = true; e.moveT = FOX.slow + Math.random() * 0.6; return true;
        }
        e.lure = false; const tp = e.trap && e.trap.at;
        if (tp && (e.x !== tp[0] || e.y !== tp[1])) { e.moveT = 0.5; E.stepTo(e, tp[0], tp[1], false, true); return true; }   // 沒人看見時走到險處
        e.moveT = 1 + Math.random(); if (!tp && Math.random() < 0.3) E.wander(e, true, null); return true;
      },
      foxTrap(e) {   // 十四格內，挨著黑水、站得住的一格（玄蛇在水裡）；沒有就回 null
        const B = this.back; let best = null, bd = Infinity;
        for (let y = e.y - FOX.trapR; y <= e.y + FOX.trapR; y++) for (let x = e.x - FOX.trapR; x <= e.x + FOX.trapR; x++) {
          const ch = B.get(x, y), dd = DB[ch]; if (!dd || !(dd.walk > 0) || ch === '黑' || this.backEnts.at(x, y)) continue;
          if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => B.get(x + a, y + b) === '黑')) continue;
          const k = Math.hypot(x - e.x, y - e.y); if (k < bd) { bd = k; best = [x, y]; }
        }
        return best;
      },
      coldK() { return root.CH2_LIFE ? root.CH2_LIFE.coldK(g) : 1; },   // v0.10.17 game.js 的暖問這裡：紙背穿玄裘，冷再減一半（v0.10.122 暖改溫，往冷那一邊照乘）
      sourcesOf(n) { return root.CH2_LIFE ? root.CH2_LIFE.sourcesOf(g, n) : []; },   // v0.10.17 製作欄的材料連結問這裡：紙背採得到、斃了掉的
      lightK() { if (!g.under()) return 1; return (this.shadeK || 1) * (root.CH2_CORNERS ? root.CH2_CORNERS.lightK(this, g) : 1); },   // v0.10.22 多乘狐燈；v0.10.51 玄狐不再掃暗你的燈
      lightMin() { return g.under() && root.CH2_CORNERS ? root.CH2_CORNERS.lightMin(this, g) : 0; },   // v0.10.22 game.js 的 lightRadius() 至少這麼亮：狐燈在旁邊，燈帽滅了也照得到   // game.js 的 lightRadius() 乘這個（v0.10.10 多乘背陽）
      shadeTick() {   // v0.10.10 背陽：西南背陽之維三百二十格內，燈只照得到七成五
        const p = g.player, k = (this.back.knots || []).find(o => o.id === 'SW'), inside = !!k && Math.hypot(p.x - k.x, p.y - k.y) <= PARD.region;
        this.shadeK = inside ? SHADE_K : 1;
        if (inside && !this.st().shadeTip) { this.st().shadeTip = 1; g.toast(T_('背陽', 'Turned from the sun', '背陽'), T_('西南這一帶背著太陽，連你的燈都只照得到七成五。黑裡偶爾有幾點光，一閃一閃，像螢，又不像。', 'This southwestern stretch is turned from the sun: even your lamp reaches only three quarters as far. Now and then a few specks of light glint in the dark, like fireflies, and not like them.', '南西のこのあたりは日に背いていて、灯でさえ七割五分しか届かない。闇にときおり光の粒がちらつく。蛍のようで、蛍ではない。'), 10000, { k: 'meet' }); }
      },
      lightSpot(x, y, r) { const B = this.back; let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = B.info(x + i, y + j); if (d && d.light > 0 && i * i + j * j < bd) { bd = i * i + j * j; best = [x + i, y + j]; } } return best; },   // 附近擺著的光（最近那一格）
      snakeAct(e, p, d) {   // v0.10.11 玄蛇：沉在水裡、往人那邊游；人到水邊兩格內就冒出來纏；逍遙不惹不纏
        const E = this.backEnts, s = this.st(), calm = this.calm() && !(e.provoked > 0);
        if (this.coil && this.coil.e === e) { e.moveT = 0.3; e.up = Math.max(e.up || 0, SNAKE.up); return true; }
        const low = root.CH2_CORNERS ? root.CH2_CORNERS.seLow(this, g) : null;   // v0.10.22 退潮：東南的水淺，纏得近、纏得短
        if (!calm && !(e.cd > 0) && !p.dead && d <= (low ? low.reach : SNAKE.reach) && !this.coil) {
          this.coil = { e, t: U.r4(SNAKE.coil * (low ? low.coilK : 1)), hurt: 0, hp: e.hp }; e.up = SNAKE.coil + SNAKE.up; e.cd = SNAKE.cd[0] + Math.random() * (SNAKE.cd[1] - SNAKE.cd[0]); e.moveT = 0.3; E.faceTo(e, p.x, p.y); if (g.stopWalk) g.stopWalk();   // 纏著的狀態不進存檔（讀回來就鬆開了）
          g.fx.push({ type: 'float', x: p.x, y: p.y - 0.5, text: T_('纏', 'coiled', '巻かれた'), color: '#9fbcae', t: 0, dur: 1 });
          if (!s.snakeTip) { s.snakeTip = 1; g.toast(T_('玄蛇', 'Black snake', '玄蛇'), T_('黑水裡冒出一條玄蛇（〈海內經〉幽都之山有玄蛇），纏住了你：走不動，一息掉三點命，兩息半後才鬆開。打牠一下也鬆開。燈照得到的水面，看得見牠沉著時的水紋。', 'A black snake rises from the black water (the mountain of Youdu has black snakes, Classic of Regions Within the Seas) and coils round you: you cannot move and lose 3 HP a second until it lets go after two and a half seconds. A blow makes it let go too. Where your lamp reaches the water, you can see its ripples while it lies below.', '黒水から玄蛇が浮き上がり（〈海内経〉幽都の山に玄蛇あり）、巻きついてきた。身動きできず、一秒ごとに命三、二秒半で放す。ひと打ちでも放す。灯の届く水面なら、沈んでいるときの波紋が見える。'), 12000, { k: 'meet', e }); }
          return true;
        }
        e.moveT = 0.5 + Math.random() * 0.4; if (d <= 14) E.stepTo(e, p.x, p.y, false, true); else if (Math.random() < 0.4) E.wander(e, true, null);
        return true;
      },
      coilTick(dt) {   // 纏著：一息掉三點命；時間到、蛇死了或被打就鬆開
        const C0 = this.coil; if (!C0) return; const sn = C0.e;
        if (root.CH2_GUIDE && root.CH2_GUIDE.shielded(this, g) && !(sn.provoked > 0)) { this.coil = null; sn.up = SNAKE.up; g.message(T_('玄蛇鬆開了，沉回黑水裡。', 'The black snake lets go and sinks back into the black water.', '玄蛇が放して、黒水に沈んでいった。')); return; }   // v0.10.34 跟著引路人走：不纏
        if (!this.backEnts.list.includes(sn) || g.player.dead || !g.under()) { this.coil = null; return; }
        if (sn.hp < C0.hp) { this.coil = null; sn.up = SNAKE.up; g.message(T_('一下打下去，玄蛇鬆開了，沉回黑水裡。', 'One blow and the black snake lets go, sinking back into the black water.', 'ひと打ちで玄蛇は放し、黒水に沈んでいった。')); return; }   // 打牠一下也鬆開
        C0.t = U.r4(C0.t - dt); C0.hurt = U.r4(C0.hurt + dt);
        while (C0.hurt >= 1) { C0.hurt = U.r4(C0.hurt - 1); if (g.hit) g.hit(sn, SNAKE.dps); }
        if (C0.t <= 0) { this.coil = null; sn.up = SNAKE.up; g.message(T_('玄蛇鬆開了，沉回黑水裡。', 'The black snake lets go and sinks back into the black water.', '玄蛇が放して、黒水に沈んでいった。')); }
      },
      pardAct(e, p, d) {   // v0.10.10 玄豹：光圈邊上繞，蓄勢（紅眼），從光外撲進來咬一口，退回黑裡；地上擺的光旁邊不近；逍遙不惹不撲
        const E = this.backEnts, B = this.back, s = this.st(), lr = Math.max(2, g.lightRadius()), calm = this.calm() && !(e.provoked > 0);
        if (e.leap) {
          if (p.dead) { e.leap = false; return true; }
          if (d <= 1) { E.maul(e, g); e.leap = false; e.back = PARD.back; e.cd = PARD.cd[0] + Math.random() * (PARD.cd[1] - PARD.cd[0]); e.moveT = 0.4; return true; }
          e.moveT = PARD.leapStep; E.stepTo(e, p.x, p.y, false, true); e.leapN = (e.leapN || 0) - 1; if (e.leapN <= 0) { e.leap = false; e.back = PARD.back * 0.6; e.cd = PARD.cd[0]; } return true;
        }
        if (e.windT > 0) { e.moveT = 0.05; return true; }
        const ls = this.lightSpot(e.x, e.y, 3); if (ls) { e.moveT = PARD.step; E.stepTo(e, ls[0], ls[1], true, true); return true; }   // 地上擺的光（若華、燈、結）：往離光遠的那邊走
        if (e.back > 0) { e.moveT = PARD.step; E.stepTo(e, p.x, p.y, true, true); return true; }   // 咬完退回黑裡
        if (!calm && !(e.cd > 0) && !p.dead && d >= 2 && d <= lr + 3 && B.clear(e.x, e.y, p.x, p.y)) {
          e.windT = PARD.wind; e.leapN = Math.ceil(d) + 2; e.moveT = 0.05; E.faceTo(e, p.x, p.y);
          if (!s.pardTip) { s.pardTip = 1; g.toast(T_('玄豹', 'Black leopard', '玄豹'), T_('暗處亮了兩點紅眼：一隻玄豹（〈海內經〉幽都之山有玄豹）。牠只在你的光圈邊上走，要撲之前先亮眼睛，撲進來咬一口就退回黑裡。地上擺著光（若華、燈）的地方牠不靠近。', 'Two red eyes in the dark: a black leopard (the mountain of Youdu has black leopards, Classic of Regions Within the Seas). It walks the rim of your light; its eyes show just before it springs, it bites once and falls back into the black. It keeps away from lights set on the ground (Ruo flowers, lamps).', '暗がりに赤い目が二つ：玄豹だ（〈海内経〉幽都の山に玄豹あり）。灯の輪の縁を歩き、飛びかかる前に目が光る。飛び込んでひと噛みすると闇に退く。地面に置いた光（若華・灯）のそばには寄らない。'), 12000, { k: 'meet', e }); }
          return true;
        }
        const want = lr + PARD.ring;
        if (d < want - 0.5) { e.moveT = PARD.step; E.stepTo(e, p.x, p.y, true, true); }
        else if (d > want + 2.5 && d <= 40) { e.moveT = PARD.step; E.stepTo(e, p.x, p.y, false, true); }
        else { e.moveT = PARD.step * 1.6; E.wander(e, true, null); }
        return true;
      },
      // ---------- v0.10.7 后土初見（〈一百三十一〉三「綱舉目張」1：冷）：第一次走到若木的根下，他在根下背對著人站著 ----------
      houtuSpot(gt) {
        const ok = (x, y) => { const d = DB[this.back.get(x, y)]; return d && d.walk > 0 && d.kind !== 'water' && this.back.get(x, y) !== '黑' && !this.backEnts.at(x, y) && !(g.player.x === x && g.player.y === y); };
        for (const [dx, dy] of [[0, 1], [1, 1], [-1, 1], [0, 2], [1, 0], [-1, 0], [1, 2], [-1, 2]]) if (ok(gt.x + dx, gt.y + dy)) return [gt.x + dx, gt.y + dy];
        return null;
      },
      houtuTick() {
        if (this.mode === 'first') { if (this.backEnts) this.backEnts.list = this.backEnts.list.filter(e => e.type !== '后土' && e.type !== '噎鳴'); return; }   // v0.10.35（審查⑨，使用者定）網頁版到第一條若木的根為止，后土、噎鳴在 Steam 版
        const s = this.st(), h = s.houtu; if (!h) return;
        if (this.flipping() && root.CH2_HUNDUN && root.CH2_HUNDUN.inArena(this, g) && root.CH2_HUNDUN.active(this)) return;   // v0.10.60 在囟裡：后土在囟邊握著繩，不叫回地縫下
        if (this.flipping()) {   // v0.10.28（整體糾察）翻紙中后土握總繩、噎鳴在旁邊，都在地縫下：紙背的生靈不進存檔、離人四十八格也會收掉，讀檔或走遠回來時照 flipGather() 叫回地縫下（原本在第一條根下重生）
          const o = this.riftO(); if (o && U.cheb(o.x, o.y, g.player.x, g.player.y) <= 40 && ['后土', '噎鳴'].some(t => !this.backEnts.list.some(e => e.type === t))) this.flipGather();
          return;
        }
        if (root.CH2_VOW && root.CH2_VOW.mudTick(this, g)) return;   // v0.10.138 找字：繫上東北以後，他蹲在地縫邊那窪黑水旁（根下先不請他出來）
        const gt = this.back.gates.find(o => o.id === h.gate); if (!gt) return;
        if (!this.backEnts.list.some(e => e.type === '后土') && !(root.CH2_GUIDE && root.CH2_GUIDE.busy(this, 'h')) && U.cheb(gt.x, gt.y, g.player.x, g.player.y) <= 40) { const at = this.houtuSpot(gt); if (at) this.backEnts.add('后土', at[0], at[1], { moveT: 2, fx: 0, fy: -1 }); }
        if (h.told && this.backEnts.list.some(e => e.type === '后土') && !this.backEnts.list.some(e => e.type === '噎鳴') && U.cheb(gt.x, gt.y, g.player.x, g.player.y) <= 40) { const at = this.houtuSpot(gt); if (at) this.backEnts.add('噎鳴', at[0], at[1], { moveT: 2, fx: 0, fy: 1 }); }   // v0.10.12 噎鳴：后土開過口以後，蹲在他身旁
        if (!h.met && h.due !== undefined && g.world.time >= h.due && !g.paused && !g.talking) { h.met = g.day(); delete h.due; this.talkHoutu(true); }
      },
      // ---------- v0.10.54 黑水（使用者：「人可以活著出來，隨身物品不會有任何問題，但是丟進去的散件就要消失（可能前期需要提醒玩家」）----------
      sinkHere() { const p = g.player; return !!(g.under && g.under() && this.back && this.back.get(p.x, p.y) === '黑'); },   // game.js 的 openToss() 問這裡：站在黑水裡扔，東西沉掉，不擱小囊
      noSink(n) { return NOSINK.indexOf(n) >= 0; },
      sinkText(k, n, c) {   // 扔的那一面在黑水裡換的字（字留在第二章這裡，試玩版不帶）
        const nm = n ? tn(n) : '';
        if (k === 'btn') return T_('扔進黑水', 'Into the black water', '黒水に捨てる');
        if (k === 'arm') return T_('確定扔進黑水', 'Yes, into the black water', '本当に黒水に捨てる');   // v0.10.120 扔之前確認：按過一下
        if (k === 'help') return T_('站在黑水裡扔，東西沉下去就沒了；要留著再撿，先上岸再扔。', 'You are standing in black water: anything you discard sinks and is gone. To be able to pick it up again, step ashore first.', '黒水の中で捨てると、物は沈んで戻らない。あとで拾えるようにしたいなら、岸に上がってから捨てる。');
        if (k === 'warn') return T_('你站在黑水裡：扔下去就沉了，找不回來。', 'You are standing in black water: it will sink, and you won’t get it back.', '黒水の中に立っている：捨てれば沈み、二度と取り戻せない。');
        if (k === 'keep') return T_('「' + n + '」是從黑水裡得的，扔回去也沉不下，又漂回你手上。', 'The ' + nm + ' came out of the black water; thrown back, it won’t sink and drifts back into your hand.', '「' + nm + '」は黒水から得たもので、投げ戻しても沈まず、手もとへ漂い戻った。');
        return T_('「' + n + '」' + (c ? c + ' 個' : '') + '沉進黑水裡，不見了。', (c ? c + ' × ' : 'The ') + nm + ' sank into the black water and ' + (c > 1 ? 'are' : 'is') + ' gone.', '「' + nm + '」' + (c ? 'を ' + c + ' 個' : '') + '黒水に沈み、見えなくなった。');
      },
      sunk(pieces) {   // 沉掉的記個數（給測試與將來的成就看），水面冒一圈
        const s = this.st(), p = g.player, n = pieces.reduce((a, x) => a + (x.c || 1), 0); s.sunk = (s.sunk || 0) + n;
        g.fx.push({ type: 'float', x: p.x, y: p.y - 0.3, text: T_('沉', 'sunk', '沈んだ'), color: G.BACK_INK['黑'], t: 0, dur: 1.1 });
      },
      huaGift() {   // v0.10.53（使用者選甲）初見后土，他遞過三朵若華；囊放不下的擱在腳邊
        const s = this.st(); if (s.huaGift) return false; s.huaGift = g.day();
        const at = g.giveNear('華', HUA_GIFT), p = g.player;
        g.fx.push({ type: 'float', x: p.x, y: p.y - 0.5, text: '+' + HUA_GIFT + ' ' + tn('若華'), color: '#fbe7a6', t: 0, dur: 1.2 }); if (root.SFX && SFX.pick) SFX.pick();
        g.message(at ? T_('接過三朵若華；囊滿了，用小囊包著擱在' + at.where + '。', 'You take the three Ruo flowers; your bag is full, so they go in a small bag ' + tn(at.where) + '.', '若華を三輪受け取った。袋がいっぱいなので、小袋に包んで' + at.where + 'に置いた。') : T_('接過三朵若華。', 'You take the three Ruo flowers.', '若華を三輪受け取った。'));
        g.barSig = ''; if (g.buildBag) g.buildBag(); return true;
      },
      talkHoutu(first) {
        const s = this.st(), h = s.houtu || (s.houtu = {}), n = h.n || 0;
        const say = (L) => g.talk(T_('后土', 'Houtu', '后土'), L, [{ label: T_('知道了', 'I see', 'わかった') }].concat(this.canName() ? [{ label: KEEP(T_('「你是后土。」', '“You are Houtu.”', '「お前は后土だ」')), fn: () => this.nameHim() }] : [], this.canKinName() ? [{ label: T_('「句龍。」', '“Goulong.”', '「句龍」'), fn: () => this.nameKin() }] : []));   // v0.10.44 三步拼齊了：多一個選項，叫出他的名字
        if (this.flipping()) { this.flipTalkHoutu(); return; }   // v0.10.14 反轉中
        if (s.end) { this.endTalk('h'); return; }   // v0.10.16 結局之後
        if (this.talkDay('h')) this.addTrust(TRUST.talk);   // v0.10.12 交情：一天頭一回跟他說話
        if (root.CH2_VOW && root.CH2_VOW.mudTalk(this, g)) return;   // v0.10.138 找字
        const met = [
          this.kin() ? T_('根下的光裡站著一個人，背對著你，不回頭。「你就是打死我父親的那個人。」', 'In the light under the roots a figure stands with his back to you, and does not turn. “You are the one who killed my father.”', '根の下の光の中に、背を向けた人影が立っていて、振り返らない。「お前が、父を倒した者か」')
            : T_('根下的光裡站著一個人，背對著你，不回頭。「你就是斃了共工的那個人。」說到「共工」兩個字，他頓了一下。', 'In the light under the roots a figure stands with his back to you, and does not turn. “You are the one who slew Gonggong.” At the name, he falters for a moment.', '根の下の光の中に、背を向けた人影が立っていて、振り返らない。「お前が、共工を倒した者か」「共工」と口にしたとき、彼は一瞬言葉を切った。'),   // v0.10.44 沒識破：不說「我父親」
          T_((this.kin() ? '「父親' : '「共工') + '撞斷了天柱，地維就絕了。〈天文訓〉說：『東北為報德之維也，西南為背陽之維，東南為常羊之維，西北為蹏通之維。』四條，一條也沒剩。」', (this.kin() ? '“When my father' : '“When Gonggong') + ' broke the Pillar of Heaven, the cords of the earth snapped. The Tianwen chapter says: ‘The northeast is the cord of Repaid Virtue, the southwest the cord of Turned-from-Sun, the southeast the cord of Wandering Sheep, the northwest the cord of Passing Hooves.’ Four of them, and not one is left.”', (this.kin() ? '「父が' : '「共工が') + '天柱を折ったとき、地維は絶たれた。〈天文訓〉に『東北を報徳の維と為し、西南を背陽の維と為し、東南を常羊の維と為し、西北を蹏通の維と為す』とある。四本。一本も残っていない」'),
          T_('「紙背每天都在塌。地上的字化成泥，往低處流，流到這裡。」', '“The back of the paper caves in a little more every day. The words above melt into mud and run downward, down to here.”', '「紙の裏は毎日崩れている。表の字は泥に溶けて、低いほうへ流れ、ここへ流れてくる」'),
          T_('「西北那一條，蹏通之維，就是垂在縫裡、你順著下來的那一截；它斷了頭，另一截在你手上。另外三條在紙背的三個角上，每一個結都有土伯守著。紙裂成了三塊：大玄、玄丘、大幽，骨縫卡著，你現在過不去。」', '“The northwest one, the cord of Passing Hooves, is the length hanging in the rift, the one you climbed down. Its end is broken off; the other length is in your hand. The other three are at three corners of the back of the paper, and a Tubo keeps every knot. The paper has split into three plates — Daxuan, Xuanqiu, Dayou — and the bone seams are jammed; you can’t get across yet.”', '「北西の一本、蹏通の維は、裂け目に垂れていて、お前が伝って下りてきたあのひと筋だ。先が切れていて、もう一節はお前の手にある。残りの三本は紙の裏の三つの隅にあり、結び目ごとに土伯が守っている。紙は三枚に裂け（大玄・玄丘・大幽）、骨の縫い目が挟まっていて、いまは渡れない」'),
          ...(s.huaGift ? [] : [T_('他手裡握著三朵若華，沒有回頭，往身後一遞。', 'He is holding three Ruo flowers; without turning round, he holds them out behind him.', '手に若華を三輪握っていて、振り返らずに背中越しに差し出した。')]),   // v0.10.53 前期若華不夠：初見送三朵（只送一次）
          T_('「我不求你。只是你要在紙背活下去，紙就不能再塌。」說完，他沒有再開口。', '“I am not asking you. Only, if you mean to live on the back of the paper, it cannot be allowed to cave in any further.” With that, he says nothing more.', '「頼みはしない。ただ、紙の裏で生きていくつもりなら、紙をこれ以上崩させるわけにはいかない」それきり、彼は口をつぐんだ。'),
        ];
        const cold = [
          [T_('「……」他沒有回頭。', '“…” He does not turn round.', '「……」彼は振り返らない。')],
          [T_('「若華摘了會再開，螢也會再來。」他像是在對根說話。', '“The Ruo flowers grow back once picked, and the fireflies come back too.” He seems to be talking to the roots.', '「若華は摘んでもまた咲く。蛍もまた戻ってくる」根に向かって話しているかのようだ。')],
          [T_('「土伯是我的侯伯。牠守的是門，不是你。」', '“The Tubo are my earls. What they keep is the gate, not you.”', '「土伯は我が侯伯だ。守っているのは門で、お前ではない」')],
          [T_('「四角的維，你自己去看。」', '“The cords at the four corners: go and see for yourself.”', '「四隅の維は、自分の目で見てこい」')],
        ];
        if (h.told && !s.knotTip && Object.keys(s.knots || {}).length) s.knotTip = 1;   // 已經繫過一角的，四維早就知道了：不再重演開場白
        if (first || !h.told || !s.knotTip) {   // v0.10.35（審查②）開場白開著時存檔或關頁，knotTip 沒記上：再演一次（原本之後只得「……」，四維的指引永遠出不來）
          h.told = 1; if (!h.met) h.met = g.day(); delete h.due;   // 開場白只演一次（v0.10.8 自查：到根下兩息半內先按 E，會再演一次）
          this.huaGift();   // v0.10.53 先遞到手上（關掉對話也拿得到）；重演開場白時那一句不再出現
          g.talk(T_('后土', 'Houtu', '后土'), met, [{ label: T_('知道了', 'I see', 'わかった'), fn: () => { if (!s.knotTip) { s.knotTip = 1; g.toast(T_('四維', 'The four cords', '四維'), T_('紙背的四角各有一條維，四條都斷了：東北報德、東南常羊、西南背陽、西北蹏通（《淮南子·天文訓》）。西北那一條就是天柱下的地維，斷成了兩截：一截垂在縫裡，你順著它下來；一截在你手上。若木的根彼此相通：在根下面向「根」按 E，就到得了你在地上點亮過的若木的根下。', 'Each of the four corners of the back of the paper has a cord, and all four are broken: Repaid Virtue in the northeast, Wandering Sheep in the southeast, Turned-from-Sun in the southwest, Passing Hooves in the northwest (Huainanzi, Tianwen). The northwest one is the cord of the earth beneath the Pillar, broken in two: one length hangs in the rift, and you climbed down it; the other is in your hand. The Ruomu roots all run together: under one, face the root and press E to reach the roots of any Ruomu you lit above ground.', '紙の裏の四隅にそれぞれ一本の維があり、四本とも断たれている：東北の報徳、東南の常羊、西南の背陽、西北の蹏通（《淮南子·天文訓》）。北西の一本は天柱の下の地維で、二つに断たれた。一節は裂け目に垂れていて、お前はそれを伝って下りてきた。もう一節はお前の手にある。若木の根はみな通じている。根の下で根に向かって E を押せば、表で灯した若木の根の下へ行ける。'), 12000, { k: 'event', seal: '維' }); } if (root.CH2_GUIDE && root.CH2_GUIDE.canOfferHoutu(this)) root.CH2_GUIDE.offerHoutu(this, g); } }]);
          return;
        }
        const kn = this.knotCount(), tied = this.st().knots || {}; h.heard = h.heard || {}; if (h.warm && !Object.keys(h.heard).length && tied.NE) h.heard.NE = 1;   // v0.10.9 的存檔：聽過東北那一套
        const fresh = Object.keys(tied).filter(id => !h.heard[id]).sort((a, b) => tied[a] - tied[b])[0];
        if (fresh) {   // 綁定（暖，〈一百三十一〉三2）：每繫一條，后土多說一點（v0.10.9 東北；v0.10.10 西南）
          h.heard[fresh] = 1; h.warm = kn;
          const left = KNOT_ALL.filter(a => !tied[a[0]]), nZh = ['', '一', '兩', '三'][left.length] || String(left.length);
          const more = left.length ? T_('還有' + nZh + '條：' + left.map(a => a[1]).join('、') + '。', (left.length === 1 ? 'One more: ' : left.length + ' more: ') + left.map(a => a[2]).join(', ') + '.', 'あと' + left.length + '本。' + left.map(a => a[3]).join('、') + '。') : T_('三條都繫上了。', 'All three are tied.', '三本とも結ばれた。');
          const lines = fresh === 'SE' ? [
            T_('「常羊。」他聽完，沒有意外。「繫上了，可是鬆的，對不對。」', '“Wandering Sheep.” He hears you out, unsurprised. “It is tied, but slack. Isn’t it.”', '「常羊か」聞き終えても、彼は驚かなかった。「結べたが、緩いのだろう」'),
            T_('「東南本來就虧一角。〈天問〉問『東南何虧』，問了幾千年，沒有人答得出來。' + (this.kin() ? '父親' : '共工') + '撞斷天柱那天，水就都往那裡流了。」', '“The southeast was always missing a corner. The Tianwen asks ‘why is the southeast deficient’; it has been asked for thousands of years and no one has answered. The day ' + (this.kin() ? 'my father' : 'Gonggong') + ' broke the Pillar, all the water ran that way.”', '「南東はもともと一角欠けている。〈天問〉は『東南何ぞ虧く』と問うて、何千年も誰も答えられなかった。' + (this.kin() ? '父が' : '共工が') + '天柱を折ったあの日、水はみなそちらへ流れた」'),
            T_('「' + more + '」', '“' + more + '”', '「' + more + '」'),
          ] : fresh === 'SW' ? [
            T_('「背陽。」這回他把身子轉過來了。「西南那一條繫上了。那裡背著太陽，連若華都照不遠，你倒走得回來。」', '“Turned-from-Sun.” This time he turns to face you. “The southwest one is tied. Down there it is turned from the sun; even the Ruo flowers barely reach. And yet you walked back.”', '「背陽か」今度は体ごとこちらを向いた。「南西の一本が結ばれた。あそこは日に背いていて、若華さえ遠くまで照らせない。それでもお前は歩いて戻ってきた」'),
            T_((this.kin() ? '「父親撞斷天柱那天' : '「天柱斷的那天') + '，我在西南。」他看著自己的手。「紙背第一次塌，就是從那裡塌起的。」', (this.kin() ? '“The day my father broke the Pillar' : '“The day the Pillar broke') + ', I was in the southwest.” He looks at his hands. “That was where the back of the paper first caved in.”', (this.kin() ? '「父が天柱を折ったあの日' : '「天柱が折れたあの日') + '、私は南西にいた」彼は自分の手を見つめた。「紙の裏が初めて崩れたのは、あそこからだった」'),
            T_('「' + more + (tied.SE ? '' : '東南……本來就虧一角。') + '」', '“' + more + (tied.SE ? '' : ' The southeast… was always missing a corner.') + '”', '「' + more + (tied.SE ? '' : '南東は……もともと一角欠けている') + '」'),
          ] : [
            T_('「……報德。」他轉過半個身子，沒有全轉過來。「東北那一條繫上了。若華亮了一點，你看見了嗎。」', '“…Repaid Virtue.” He turns half round, not all the way. “The northeast one is tied. The Ruo flowers are a little brighter. Did you see?”', '「……報徳か」彼は半分だけ振り向いた。全部ではない。「北東の一本が結ばれた。若華が少し明るくなった。見たか」'),
            T_((this.kin() ? '「你打死了我父親' : '「你斃了共工') + '，卻替他繫回一條維。」他停了一下。「報德。這兩個字，是你替我說的。」', (this.kin() ? '“You killed my father' : '“You slew Gonggong') + ', and yet you tied back one of his cords.” He pauses. “Repaid Virtue. Those words, you said them for me.”', (this.kin() ? '「父を倒したお前が、父の断った維の一本を結び直すとはな」' : '「共工を倒したお前が、その断った維の一本を結び直すとはな」') + '彼は少し間を置いた。「報徳。その二文字は、お前が私に代わって言ったのだ」'),
            T_('「' + more + '」', '“' + more + '”', '「' + more + '」'),
          ];
          if (!left.length) lines.push(T_('「四條都在了。總繩在地縫邊，你下來的地方。」他抬頭看著根，很久沒說話。「……立冬那天，我來拉。」', '“All four are there now. The great rope is at the rift, where you came down.” He looks up at the roots and is silent a long while. “…On the Start of Winter, I will pull.”', '「四本そろった。綱は裂け目のそば、お前が下りてきた所だ」彼は根を見上げ、長いあいだ黙っていた。「……立冬の日に、私が引こう」'));   // v0.10.45 不再等你準備好：立冬那天他自己拉   // 三角都繫上了（西北早在地縫繫好，v0.10.39）：不論最後繫的是哪一條
          say(lines);
          return;
        }
        if (this.allTied() && root.CH2_VOW && root.CH2_VOW.mudTalk(this, g, true)) return;   // v0.10.138 找字：一直沒在水邊遇上他，四條都繫齊了就在根下說
        const qqL = root.CH2_XIONG && root.CH2_XIONG.houtuLines(this, g);   // v0.10.40 斃了窮奇，后土說一回
        if (qqL) { say(qqL); return; }
        const nt = this.treeCount();
        if (nt > (h.trees || 0)) {   // v0.10.12 長明株：每長成一株，后土多說一句
          h.trees = nt; const nZh = ['', '一', '兩', '三', '四'][nt] || String(nt), nEn = ['', 'one', 'two', 'three', 'four'][nt] || String(nt);
          const line = nt >= 4 ? T_('「四角都有了。」他很久沒說話。「……紙背從來沒有這麼亮過。」', '“All four corners now.” He is silent a long while. “…The back of the paper has never been this bright.”', '「四隅すべてにか」彼は長いあいだ黙っていた。「……紙の裏がこれほど明るかったことはない」')
            : nt === 1 ? T_('「你種了長明株。」他沒有回頭，聲音卻不一樣了。「地上的光，原來還透得下來。」', '“You planted an ever-bright tree.” He doesn’t turn round, but his voice has changed. “So the light above can still come through.”', '「長明株を植えたのか」振り返りはしないが、声が違った。「表の光は、まだ透ってくるのだな」')
            : T_('「又一株。」他看著頭頂的根。「' + nZh + '株了。」', '“Another one.” He looks up at the roots overhead. “That makes ' + nEn + '.”', '「また一株」彼は頭上の根を見上げた。「' + nt + '株になった」');
          say([line]); return;
        }
        { const ev = root.CH2_CORNERS && root.CH2_CORNERS.houtuLines(this, g); if (ev) { say(ev); return; } }   // v0.10.22 四角的小事，后土各說一回
        if (!s.huaGift) { this.huaGift(); say([T_('他沒有回頭，從根梢折下三朵若華，往身後一遞。「拿著。紙背黑。」', 'Without turning round, he breaks three Ruo flowers off the root tips and holds them out behind him. “Take these. It is dark on the back of the paper.”', '振り返らずに根の先から若華を三輪折り取り、背中越しに差し出した。「持っていけ。紙の裏は暗い」')]); return; }   // v0.10.53 見過他的舊存檔：劇情的話說完、每天重複的話（立冬倒數、送你過去、提點）之前補給一次
        if (this.ttHold()) { say([T_('「四股繩頭都在我手上了。」他沒有回頭。「斗柄卻不轉——大幽那頭，還有東西咬著。」', '“All four strand ends are in my hand.” He does not turn round. “Yet the Dipper’s handle will not turn. Over toward Dayou, something still has its teeth in.”', '「四本の縄の端は、みな私の手にある」彼は振り返らない。「なのに斗柄が回らない。大幽のほうで、まだ何かが噛みついている」')]); return; }   // v0.10.74 饕餮還在（他要的是立冬：催你去打，不說為什麼）
        { const wl = this.winterLeft(); if (wl > 0 && this.allTied() && !s.flip && !s.end) { say([wl === 1 ? T_('「斗柄再一格，就回到西北了。」他沒有回頭。', '“One more notch and the Dipper’s handle is back at the northwest.” He does not turn round.', '「斗柄はあと一目盛りで北西に戻る」彼は振り返らない。') : T_('「斗柄還有' + NUMZH[wl] + '格回到西北。」他沒有回頭。', '“The Dipper’s handle is ' + NOTCH_EN(wl) + ' from the northwest.” He does not turn round.', '「斗柄が北西に戻るまで、あと' + wl + '目盛り」彼は振り返らない。')]); return; } }   // v0.10.45 倒數
        if (root.CH2_XIONG && root.CH2_XIONG.houtuOffer(this, g)) return;   // v0.10.42（劇本第十場）西北繫了、窮奇還在：送你到離塊尖最近的若木
        { const nd = this.nudge('houtu'); if (nd) { say([nd]); return; } }   // v0.10.27（〈一百七十七〉丁）好幾天沒進展，提一句還鬆著的那一角
        const i = n % cold.length; h.n = n + 1;
        say(cold[i]);
      },
      // ---------- v0.10.12 交情（〈一百六十四〉四）：跟后土、噎鳴說話、替噎鳴辦事、繫維；剪繩扣交情在 v0.10.13 ----------
      trust() { return this.st().trust || 0; },
      addTrust(n) {
        if (!(n > 0)) return; const s = this.st(), p = g.player; s.trust = U.r4((s.trust || 0) + n);
        g.fx.push({ type: 'float', x: p.x, y: p.y - 0.8, text: T_('交情 +', 'Trust +', '交情 +') + Math.round(n), color: '#e8c27a', t: 0, dur: 1.3 });
      },
      talkDay(who) { const s = this.st(), d = s.tday || (s.tday = {}); if (d[who] === g.day()) return false; d[who] = g.day(); return true; },   // 今天頭一回跟他說話
      spare(e) {   // game.js 的 attack() 先問這裡：說話的打不得
        { const m = root.CH2_CORNERS ? root.CH2_CORNERS.spare(this, e) : ''; if (m) return m; }   // v0.10.22 替你照路的狐燈
        if (e.type === '后土') return T_('后土背對著你站著。你舉起手，又放下了。', 'Houtu stands with his back to you. You raise your hand, then lower it.', '后土は背を向けて立っている。手を上げかけて、また下ろした。');
        if (e.type === '噎鳴') return T_('噎鳴扳著手指在數日子。你下不了手。', 'Yeming is counting the days on his fingers. You can’t bring yourself to strike.', '噎鳴は指を折って日を数えている。手が出せない。');
        if (e.type === '黃獸') return T_('黃獸看了你一眼。你放下了手。', 'The yellow beast gives you a look. You lower your hand.', '黄獣がちらりとこちらを見た。手を下ろした。');
        return '';
      },
      // ---------- v0.10.12 噎鳴（〈一百六十四〉五）：地下的鐘、託你辦小事、交情的來源 ----------
      talkYeming() {
        if (this.flipping()) { this.flipTalkYeming(); return; }   // v0.10.14 反轉中：兩邊都求
        if (this.st().end) { this.endTalk('y'); return; }   // v0.10.16 結局之後
        const s = this.st(), y = s.yeming || (s.yeming = { job: 0 }), d0 = g.world.dayIdx(), sun = this.sun() > 0.5, CAL = root.CAL, first = !y.met, daily = this.talkDay('y');
        if (daily) this.addTrust(TRUST.talk);
        const lines = [];
        if (first) {
          y.met = g.day(); y.job = y.job || 0;
          lines.push(T_('后土身旁蹲著一個比他矮一個頭的人，扳著手指，嘴裡念念有詞。看見你，他停了下來。', 'Beside Houtu crouches someone a head shorter than him, counting on his fingers and murmuring. When he sees you, he stops.', '后土のそばに、彼より頭ひとつ低い者がしゃがんで、指を折りながら何かつぶやいている。お前に気づいて、手を止めた。'),
            T_('「……我在數日子。紙背沒有太陽，總要有人數。我叫噎鳴。」', '“…I’m counting the days. There’s no sun on the back of the paper, so somebody has to count. I’m Yeming.”', '「……日を数えてるんだ。紙の裏には日がないから、誰かが数えなきゃ。ぼくは噎鳴」'),
            T_('「〈海內經〉說：『噎鳴生歲十有二。』郭璞注：『生十二子，皆以歲名名之。』」他扳著手指。「可是我只數得出日子。一天一天數，數滿了，就是一歲。」', '“The Classic of Regions Within the Seas says: ‘Yeming begat the twelve years.’ Guo Pu’s note says: ‘He had twelve children and named them all with the names of the years.’” He counts on his fingers. “But all I can count is days. Day after day, and when they’re full, that’s a year.”', '「〈海内経〉に『噎鳴、歳十有二を生む』とある。郭璞の注は『十二子を生み、皆歳名を以て之に名づく』」彼は指を折った。「でもぼくに数えられるのは日だけ。一日ずつ数えて、いっぱいになったら一歳」')   /* v0.10.44 前半句「后土生噎鳴」留到交情深一點才說（線索二） */,
            T_('「父親說，從前紙背是亮的：維旁長著長明株，把地上的天光帶下來。維斷了，株就枯了。若華種回繫好的維旁，就會再長。' + (s.nw ? '你的地維繫在地縫邊上，那裡也算。」' : '你手上那截地維，繫到地縫邊上，那裡也算。」'), '“Father says the back of the paper used to be bright: ever-bright trees grew beside the cords and brought the daylight down. When the cords snapped, the trees withered. Plant a Ruo flower again beside a tied cord and one will grow. ' + (s.nw ? 'Your cord is tied at the edge of the rift; that counts too.”' : 'Tie the cord in your hand to the edge of the rift, and that counts too.”'), '「父さんが言うには、昔は紙の裏も明るかったんだって。維のそばに長明株が生えていて、表の天の光を連れてきてた。維が絶たれて、株は枯れた。結び直した維のそばに若華を植えれば、また生える。' + (s.nw ? 'お前の地維は裂け目の縁に結んであるから、あそこでもいい」' : 'お前の手の地維を裂け目の縁に結べば、あそこでもいい」')));   // v0.10.42（劇本第八場）還沒繫的時候照「繫到」說
        }
        lines.push(T_('「今天是第 ' + g.day() + ' 日，' + CAL.longLabel(d0) + '。地上這會兒是' + g.shichen() + '，' + (sun ? '太陽還在。' : '天黑了。') + '」', '“Today is day ' + g.day() + ': ' + CAL.longLabel(d0) + '. Up above it is ' + g.shichen() + ' now, ' + (sun ? 'and the sun is still up.' : 'and it is dark.') + '”', '「今日は ' + g.day() + ' 日目、' + CAL.longLabel(d0) + '。表はいま' + g.shichen() + '、' + (sun ? 'お日さまはまだ出てる' : 'もう暗い') + '」'));
        if (daily && !first) { const tm = CAL.term(d0), hou = CAL.houName(tm.k, tm.hou); lines.push(T_('「這一候，地上是『' + hou + '』。」他抬頭看著根。「那是什麼樣子？我只會數，沒見過。」', '“This pentad, up above, is ‘' + hou + '’.” He looks up at the roots. “What does that look like? I can only count it; I’ve never seen it.”', '「この候、表は『' + hou + '』」彼は根を見上げた。「それってどんな様子？ ぼくは数えるだけで、見たことがない」')); }
        if (root.CH2_VOW && !first && (y.slip || this.named())) lines.push(...root.CH2_VOW.yemingLines(this, g));   // v0.10.138 大話：囟頂有一行從上頭透下來的反字
        if (!first && !y.slip && !this.named()) { y.slip = g.day(); lines.push(T_('「父親不准我說爺爺的事。」他說完，自己先捂住了嘴。', '“Father won’t let me talk about Grandfather.” Having said it, he claps a hand over his own mouth.', '「父さんは、おじいちゃんのことを話しちゃだめだって」言ってから、自分で口を押さえた。')); }   // v0.10.44 說溜嘴（味道，不算線索）
        if (!first && (y.job || 0) >= 1 && !this.named() && this.clue('gen')) lines.push(KEEP(T_('「〈海內經〉那一句，前頭還有半句。」他壓低聲音。「『后土生噎鳴。』后土，就是父親。」他回頭看了根下一眼。「父親不准我在你面前說。」', '“That line in the Classic has a first half.” He lowers his voice. “‘Houtu begat Yeming.’ Houtu is Father.” He glances back under the roots. “Father told me not to say it in front of you.”', '「〈海内経〉のあの一句には、前半がある」彼は声を落とした。「『后土、噎鳴を生む』。后土って、父さんのこと」根の下を振り返った。「父さんは、お前の前で言うなって」')));   // v0.10.44 線索二：后土是噎鳴的父親（〈海內經〉）
        if (root.CH2_INK && !first) lines.push(...root.CH2_INK.yemingLine(this));   // v0.10.133 欠著地上的墨：他也數著
        if (root.CH2_CORNERS) lines.push(...root.CH2_CORNERS.yemingLines(this, g, daily));   // v0.10.22 地上的潮（到過東南以後）；v0.10.42 斗柄照幽都的年
        const job = JOBS[y.job || 0];
        if (job && this.jobDone(job, y)) {   // 託的事辦好了
          lines.push(this.jobText(job, true)); this.addTrust(JOB_TRUST[job]); y.job = (y.job || 0) + 1; y.saw = undefined;
          const nx = JOBS[y.job]; if (nx) lines.push(this.jobText(nx, false)); else lines.push(T_('「你替我做的，我都數著。」', '“Everything you’ve done for me, I keep count of.”', '「お前がしてくれたこと、ぜんぶ数えてあるよ」'));
          g.barSig = ''; if (g.buildBag) g.buildBag();
        } else if (job) lines.push(this.jobText(job, false));
        if (!first) lines.push(this.tierLine());
        const done = { label: T_('知道了', 'I see', 'わかった'), fn: () => { if (!s.yemTip) { s.yemTip = 1; g.toast(T_('噎鳴', 'Yeming', '噎鳴'), T_('噎鳴替幽都數日子：問他就知道今天第幾日、什麼節氣。他會託你幾件小事。跟他、跟后土說話（一天頭一回），替他辦事，繫回斷了的維，交情就深一點。', 'Yeming counts Youdu’s days: ask him the day and the solar term. He will ask you for a few small favours. Talking with him and with Houtu (the first time each day), doing what he asks and tying back the broken cords all deepen their trust in you.', '噎鳴は幽都の日を数えている。聞けば今日が何日目か、どの節気かがわかる。ちょっとした頼みごとをしてくる。彼や后土と話す（一日に最初の一回）、頼みを果たす、断たれた維を結び直す——そのたびに交情が深まる。'), 12000, { k: 'meet', at: g.facing() }); } } };
        if (first) { const intro = lines.splice(0, 4); g.talk(T_('噎鳴', 'Yeming', '噎鳴'), intro, [{ label: T_('然後呢', 'And then?', 'それで？'), fn: () => g.talk(T_('噎鳴', 'Yeming', '噎鳴'), lines, [done]) }]); return; }   // v0.10.13（DAILY〈一百六十六〉第 9 點）頭一回見面拆成兩頁：先說他是誰，再說今天的日子與託的事
        g.talk(T_('噎鳴', 'Yeming', '噎鳴'), lines, [done]);
      },
      tierLine() { const t = this.trust(), tier = TRUST.tier; return t >= tier[2] ? T_('「父親說，要是哪天紙又要翻，他想先問問你。」', '“Father says if the paper is ever about to turn over again, he’d like to ask you first.”', '「父さんが言ってた。もしまた紙がひっくり返りそうになったら、まずお前に聞いてみたいって」') : t >= tier[1] ? T_('「父親說你這人說話算話。他從前不誇人的。」', '“Father says you keep your word. He never used to praise anyone.”', '「父さんが、お前は言ったことを守るって。前は人をほめたりしなかったのに」') : t >= tier[0] ? T_('「父親今天問我，你來過沒有。」', '“Today Father asked me whether you’d been by.”', '「今日、父さんに聞かれたよ。お前が来たかって」') : T_('「父親不提你。」', '“Father doesn’t mention you.”', '「父さんは、お前のことを口にしない」'); },   // 噎鳴照交情說后土怎麼看你（v0.10.13 抽出來，見聞錄也用）
      jobShort(job) { return job === 'fly' ? T_('捉一囊螢給他看', 'show him a bag of fireflies', '蛍をひと袋捕まえて見せる') : job === 'hua' ? T_('給他一朵若華', 'give him a Ruo flower', '若華を一輪あげる') : job === 'flower' ? T_('從地上帶一朵花下來', 'bring a flower down from above', '表から花を一輪持ってくる') : job === 'sky' ? T_('替他在長明株底下看一次白天', 'see the daytime under an ever-bright tree for him', '代わりに長明株の下で昼を一度見る') : ''; },
      // ---------- v0.10.13（DAILY〈一百六十六〉第 8 點）第二章的進度：小地圖的記號、見聞錄的「幽都」 ----------
      leadMark() { return root.CH2_GUIDE && root.CH2_GUIDE.leadMark ? root.CH2_GUIDE.leadMark(this, g) : null; },   // v0.10.38 領頭的黃獸：小地圖金黃三角、大地圖金黃發光點（ch2/guide.js）
      miniMarks() {   // render.js 的小地圖問這裡：地縫（圈外也指著）、走到過的若木根、聽后土說過四維以後的結（還斷著的圈外也指著；網頁版只到第一段就不指）、長成的長明株
        const s = this.st(), B = this.back, out = []; if (!B) return out;
        const c = this.crack(); if (c) out.push({ x: c[0] + 1, y: c[1], col: '#efe5cf', r: 3, edge: true });
        for (const gt of B.gates) if ((s.roots || {})[gt.id]) out.push({ x: gt.x, y: gt.y, col: '#fbe7a6', r: 2.5 });
        if (s.knotTip) for (const k of B.knots || []) { const tied = !!(s.knots || {})[k.id]; out.push({ x: k.x, y: k.y, col: tied ? '#f0d696' : '#c8b89a', r: 3, ring: !tied, edge: !tied && this.mode !== 'first' }); }
        for (const id in s.trees || {}) { const t = s.trees[id]; if (t && t.grown) out.push({ x: t.x, y: t.y, col: '#e6eef6', r: 2.5 }); }
        return out;
      },
      // ---------- v0.10.27 紙背的指引（使用者定，〈一百七十七〉甲乙丁）：只給方位與大約多遠，確切位置要到過才標 ----------
      whereText(x, y) {   // 從你這裡往哪個方位、大約多遠（一百格以上取到五十格）
        const p = g.player, dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 3) return T_('就在這裡', 'right here', 'ここ');
        const n = d < 100 ? Math.max(5, Math.round(d / 5) * 5) : Math.round(d / 50) * 50, dir = g.dirName(dx, dy);
        return T_('在你的' + dir + '，約 ' + n + ' 格', 'to your ' + dir + ', about ' + n + ' tiles', 'あなたの' + dir + '、およそ' + n + 'マス');
      },
      untied() { const kn = this.st().knots || {}; return ((this.back && this.back.knots) || []).filter(k => !kn[k.id]); },
      progressDay() {   // 最近一回有進展的日子：見到后土、繫上一條維、長成一株長明株
        const s = this.st(), kn = s.knots || {}, T0 = s.trees || {};
        return Math.max((s.houtu && s.houtu.met) || 0, +s.nw || 0, ...Object.values(kn).map(v => +v || 0), ...Object.values(T0).map(t => (t && +t.grown) || 0), ...Object.values(s.xiong || {}).map(v => +v || 0));   // v0.10.48 自查：繫西北、斃窮奇檮杌也算進展
      },
      guidePlaces() {   // 大地圖的指路在紙背列這些（game.js 的 nestKnown 問這裡）：地縫、四角的結（后土說過以後）、到過的若木之根（最近的三處）
        const s = this.st(), B = this.back, out = [], a = B && B.anchor, kn = s.knots || {}, p = g.player;
        if (a) out.push({ id: 'yd-rift', back: true, name: T_('地縫', 'The rift', '裂け目'), x: a[0], y: a[1], r: 4 });
        const qq = root.CH2_XIONG && root.CH2_XIONG.place(this); if (qq) out.push(qq);   // v0.10.40 塊尖的大廳（窮奇）
        if (s.knotTip) for (const k of (B && B.knots) || []) out.push({ id: 'yd-' + k.id, back: true, name: T_(k.dir + k.name + (kn[k.id] ? '（繫上了）' : ''), k.en + ' (' + k.enDir + ')' + (kn[k.id] ? ', tied' : ''), k.jaDir + 'の' + k.ja + (kn[k.id] ? '（結んだ）' : '')), x: k.x, y: k.y, r: 6 });
        const gates = ((B && B.gates) || []).filter(gt => (s.roots || {})[gt.id]).sort((u, v) => Math.hypot(u.x - p.x, u.y - p.y) - Math.hypot(v.x - p.x, v.y - p.y)).slice(0, 3);
        gates.forEach((gt, i) => out.push({ id: 'yd-root' + i, back: true, name: T_('若木之根', 'A Ruomu root', '若木の根'), x: gt.x, y: gt.y, r: 4 }));
        if (root.CH2_WAY) out.push(...root.CH2_WAY.places(this, g));   // v0.10.52 最近的三處明
        return out;
      },
      guideText(z) { return z.name + T_('：', ': ', '：') + this.whereText(z.x, z.y) + T_('。', '.', '。'); },
      // ---------- v0.10.32 下一步（使用者 2026-11-26：「紙面紙背都要有」；game.js 的 nextSteps() 問這裡）：照存檔的狀態挑幾條，只給方位與大約多遠 ----------
      nextSteps() {
        const s = this.st(), p = g.player, out = [], add = (o) => out.push(o), crack = this.crack(), B = this.back;
        if (s.end && root.CH2_VOW) { const vs = root.CH2_VOW.nextStep(this, g); if (vs) add(vs); }   // v0.10.138 結局以後：噎鳴的問、惜字亭、灰、碑
        if (!g.under()) {   // 地上：拿到地維以後，下紙背
          if (!p.key2 || !crack) return out;
          if (this.severed()) { if (this.mode !== 'first') add({ id: 'ch2-roots', help: '若木之根', cat: 'main', w: 30, t: T_('順著若木的根下紙背', 'Climb down to the back of the paper by the Ruomu roots', '若木の根を伝って紙の裏へ下りる'), d: T_('縫邊的地維斷了，地縫上下不得。到你點亮過的若木旁按 E，順著根下去；在紙背的根下面向「根」按 E 就上來。', 'The cord at the rift is cut and the rift can’t be climbed. Press E beside a Ruomu you lit to climb down its roots; under a root on the back, face the root and press E to climb up.', '裂け目の地維は切れ、裂け目は上り下りできない。灯した若木のそばで E を押せば根を伝って下りられる。紙の裏では根の下で「根」に向いて E を押せば上がれる。') }); return out; }   // v0.10.35（審查⑪，使用者定）
          const at = this.whereText(crack[0] + 1, crack[1]);
          if (!s.been) add({ id: 'ch2-down', cat: 'main', w: 76, help: '地維（下一章的鑰）', at,
            t: T_('順著地維下紙背', 'Climb down the cord to the back of the paper', '地維を伝って紙の裏へ下りる'),
            d: T_('天柱下那道地縫往紙的背面去：面向地縫按 E（問兩次）就下去。紙背終日黑，頭一回下去燈帽會自己升級；帶上麻（繫維要用）與吃的。', 'The rift beneath the Pillar of Heaven leads to the back of the paper: face it and press E (it asks twice) to climb down. Down there it is always dark; the first time, your lamp hat upgrades itself. Bring hemp (for tying cords) and food.', '天柱の下の裂け目は紙の裏へ続く。裂け目に向いて E（二度訊かれる）で下りる。裏はずっと暗く、初めて下りると灯の帽子がひとりでに強くなる。麻（維を結ぶのに使う）と食べ物を持っていこう。') });
          else if (!s.end && !(this.mode === 'first' && s.root1)) add({ id: 'ch2-back', help: '紙背', cat: 'main', w: 45, at,
            t: T_('回紙背', 'Go back to the back of the paper', '紙の裏へ戻る'),
            d: this.flipping() ? T_('紙在翻，后土在天柱下拉著總繩。面向天柱下的地縫按 E 下去守紙。', 'The paper is turning; Houtu is hauling on the headrope beneath the Pillar. Face the rift beneath the Pillar and press E to go down and guard it.', '紙が翻りかけている。后土が天柱の下で総綱を引いている。天柱の下の裂け目に向いて E で下り、紙を守る。')   // v0.10.48 自查：倒數與翻紙時原本也說「四維還有鬆著的」
              : this.ttHold() ? T_('四條維都繫上了，斗柄卻卡著不動：大幽塊尖的饕餮還在。面向天柱下的地縫按 E 下去。', 'All four cords are tied, but the Dipper’s handle is stuck: the taotie at the tip of Dayou still lives. Face the rift below the Sky Pillar and press E to go down.', '四本の維は結ばれたが、斗柄が引っかかって動かない。大幽の先の饕餮がまだいる。天柱の下の裂け目に向いて E で下りる。')   // v0.10.74
              : this.allTied() ? (() => { const wl = this.winterLeft(); return T_('四條維都繫上了。' + (wl === null ? '立冬那天，' : wl ? '斗柄還有' + (NUMZH[wl] || wl) + '格回到西北，回到那天，' : '立冬到了，') + '后土會在天柱下拉總繩。面向天柱下的地縫按 E 下去。', 'All four cords are tied. ' + (wl === null ? 'On the Start of Winter ' : wl ? 'The Dipper’s handle is ' + NOTCH_EN(wl) + ' from the northwest; the day it gets there, ' : 'The Start of Winter has come: ') + 'Houtu will haul on the headrope beneath the Pillar. Face the rift beneath the Pillar and press E to go down.', '四本の維はみな結ばれた。' + (wl === null ? '立冬の日に、' : wl ? '斗柄が北西に戻るまであと' + wl + '目盛り。戻った日に、' : '立冬が来た。') + '后土が天柱の下で総綱を引く。天柱の下の裂け目に向いて E で下りる。'); })()
              : T_('紙背的事還沒了，四維還有鬆著的。面向天柱下的地縫按 E 下去。', 'There is unfinished business below: some of the four cords are still loose. Face the rift beneath the Pillar and press E to go down.', '紙の裏の用はまだ済んでいない。四維にまだ緩んだものがある。天柱の下の裂け目に向いて E で下りる。') });
          return out;
        }
        const hat = p.worn && p.worn['帽'];
        if (hat && hat.n === '燈帽' && hat.fuel < g.hatMax() * 0.2) add({ id: 'ch2-hat', cat: 'live', w: 90, help: '紙背的燈帽',
          t: T_('燈帽的蠟燭快燒完了', 'Your lamp hat’s candle is nearly spent', '灯の帽子の蝋燭が尽きかけている'),
          d: T_('紙背終日黑，燈帽就是你的眼睛。選中蠟燭按 V 續上（棉一、肉一做兩根）。', 'It is always dark down here; your lamp hat is your eyes. Select a candle and press V to refit it (one cotton and one meat make two).', '紙の裏はずっと暗く、灯の帽子があなたの目だ。蝋燭を選んで V で継ぐ（綿一・肉一で二本）。') });
        if (s.blood && B && B.anchor) { const wq = this.nearBlack(), pool = [B.anchor[0] + POOL[0], B.anchor[1] + POOL[1]], far = !wq && Math.hypot(pool[0] - p.x, pool[1] - p.y) > BLOOD_FAR;   // v0.10.79（總檢查）原本一律指地縫邊那一窪（走遠了要回頭一千多格）、還排在倒數前面：改指附近的黑水，附近沒有又離地縫遠就往後排
          add({ id: 'ch2-blood', help: '土伯', cat: 'live', w: far ? 50 : 86, at: this.whereText(wq ? wq[0] : pool[0], wq ? wq[1] : pool[1]),
          t: T_('洗掉身上的血手印', 'Wash off the bloody handprint', '血の手形を洗い落とす'),
          d: wq ? T_('土伯抹在你肩上的血手印，讓牠在黑裡也追得到你。站進黑水就洗掉了：附近就有一窪，土伯不進黑水。', 'The Tubo’s bloody handprint on your shoulder lets it find you even in the dark. Stand in black water and it washes off: there is some close by, and the Tubo won’t step into black water.', '土伯が肩に付けた血の手形があると、暗がりでも追ってくる。黒水に立てば洗い落とせる。近くに溜まりがあり、土伯は黒水に入らない。')
            : T_('土伯抹在你肩上的血手印，讓牠在黑裡也追得到你。站進黑水就洗掉了：地縫東南邊就有一窪，土伯不進黑水。', 'The Tubo’s bloody handprint on your shoulder lets it find you even in the dark. Stand in black water and it washes off: there is a pool just southeast of the rift, and the Tubo won’t step into black water.', '土伯が肩に付けた血の手形があると、暗がりでも追ってくる。黒水に立てば洗い落とせる。裂け目の南東に一つ溜まりがあり、土伯は黒水に入らない。') }); }
        const nearGate = () => ((B && B.gates) || []).slice().sort((u, v) => Math.hypot(u.x - p.x, u.y - p.y) - Math.hypot(v.x - p.x, v.y - p.y))[0];
        const hgate = () => { const h = s.houtu; return h && ((B && B.gates) || []).find(o => o.id === h.gate); };
        if (this.mode === 'first' && s.root1) add({ id: 'ch2-web', cat: 'main', w: 50,
          t: T_('網頁版的第二章到這裡', 'On the web, Chapter Two stops here', 'ウェブ版の第二章はここまで'),
          d: T_('四維、后土、噎鳴與翻紙在 Steam 版。這裡照舊採得、做得、走得。', 'The four cords, Houtu, Yeming and the turning of the paper are in the Steam version. You can still gather, craft and wander here.', '四維・后土・噎鳴・紙の翻りは Steam 版にある。ここでも採集や製作、散策はこれまでどおりできる。') });
        if (root.CH2_GUIDE) root.CH2_GUIDE.nextSteps(this, g, add);   // v0.10.33 跟著黃獸、后土走（或請他們帶路）
        if (this.mode === 'first' && s.root1) {}
        // v0.10.73：紙在翻（立冬那一戰、渾敦那一段）時這兩張排在最前面，不跟著前面「找根、見后土」那幾張的先後
        else if (this.flipping() && root.CH2_HUNDUN && root.CH2_HUNDUN.active(this)) add({ id: 'ch2-hundun', help: '渾敦', cat: 'main', w: 96,   // v0.10.73（第二章盤點）渾敦那一段：后土握著繩，剪不得、不用頂，照守紙那張卡說會叫人去剪繩
          t: T_('鑿開渾敦的七竅', 'Open Hundun’s seven openings', '渾敦の七竅を開ける'),
          d: T_('后土說動了，四凶的骨被總繩聚成渾敦，在囟裡。后土握著繩，紙翻得慢一半；這時繩剪不得，也不用頂。面向地縫按 E，或跟后土說話，順著總繩到囟；拿鎬面向亮著的竅按 E 鑿，七竅都開了才是「透」。地上發紅的地方，拍子一到就挨打。', 'Houtu has been talked round, and the headrope has gathered the Four Fiends’ bones into Hundun, in the fontanel. Houtu holds the rope, so the paper turns at half speed; the strands can’t be cut now and there is nothing to brace. Face the rift and press E, or talk to Houtu, to follow the headrope to the fontanel; with a pick, face a glowing opening and press E to chisel it. Only with all seven open does the light go through. Wherever the floor glows red, the beat strikes.', '后土は説き伏せた。四凶の骨が総縄に集められて渾敦となり、囟にいる。后土が縄を押さえているので紙は半分の速さでめくれる。いまは縄を切れず、踏ん張ることもない。裂け目に向かって E で、または后土と話して、総縄を伝い囟へ。つるはしを持って光る竅に向かい E で鑿つ。七竅すべて開いて初めて「透」。床の赤く光る所は、拍子が来ると打たれる。') });
        else if (this.flipping()) add({ id: 'ch2-flip', help: '守紙', cat: 'main', w: 96,
          t: T_('守紙', 'Hold the paper', '紙を守る'),
          d: T_('紙在翻。拿著兵器面向后土按 E 打，握力打光了他鬆手幾息，紙停住、繩不繃，這時跟他說話；拿刀或劍面向一股繩按 E 剪：翻得慢，可是那一角的結會鬆開；面向地縫按住 E 頂：力一直掉。繩發紅就要繃了，別站在繩上。' + (s.named === 'told' ? (s.pieced ? '兩截斷碑拼齊了：趁他鬆手，叫他的本名，再說讓光穿過去。' : '他的名字是他自己說的，不是你讀出來的；地縫邊震出了半截斷碑，跟東北洞裡那半截拼齊了，還叫得出他。') : '叫得出他的名字、四角的長明株與交情都夠，才能讓光穿過去。') + '', 'The paper is turning. Weapon in hand, face Houtu and press E to strike; beat down his grip and he lets go for a few seconds — the paper stops, the strands go slack — and that is when to talk to him. With a blade, face a strand and press E to cut it: the turning slows, but that corner’s knot comes loose. Face the rift and hold E to brace it, draining your stamina. When the strands glow red they are about to snap: get off them. ' + (s.named === 'told' ? (s.pieced ? 'The two halves of the stele are pieced together: while he has let go, call him by the name his father gave him, then speak of letting the light through.' : 'He told you his name himself — you never read it; but half a stele has been shaken loose by the rift, and pieced with the half in the northeast cave you can still call him by it.') : 'Only if you can call him by his name, with ever-bright trees at all four corners and enough trust, can you let the light through.') + '', '紙が翻りかけている。武器を持って后土に向き E で打つ：握る力を打ち尽くせば数秒手を離し、紙は止まり縄はゆるむ。そのときに話しかける。刃物を持って縄に向き E で切る：翻りは遅くなるが、その隅の結びがほどける。裂け目に向いて E を押し続けて支える：力が減り続ける。縄が赤くなったら張る、縄の上に立つな。' + (s.named === 'told' ? (s.pieced ? '断碑の二つはつながった。手を離したすきに父のつけた名で呼び、それから光を透すことを話す。' : '名は彼自身が明かしたもので、お前が読み解いたのではない。だが裂け目のそばに断碑の半分が揺さぶり出された。北東の洞の半分とつなげれば、まだ呼べる。') : '彼の名を呼べ、四隅の長明株と交情がそろって初めて、光を通せる。') + '') });
        else if (!s.root1) { const gt = nearGate(); add({ id: 'ch2-root', help: '若木之根', cat: 'main', w: 72, at: gt ? this.whereText(gt.x, gt.y) : '',
          t: T_('找第一條若木的根', 'Find the first Ruomu root', '最初の若木の根を探す'),
          d: T_('地上點亮過的若木，根就垂到紙背來，根梢開著發光的若華。土伯守著根門：追光、抹血手印，追得越久跑得越快，別讓牠一路追著。', 'The Ruomu trees you lit above hang their roots down to the back of the paper, with glowing Ruo flowers at the tips. A Tubo keeps each root gate: it follows light, smears a bloody handprint, and the longer it chases the faster it runs — don’t let it chase you far.', '表でともした若木は、根を紙の裏へ垂らし、根の先に光る若華を咲かせる。根の門は土伯が守る：光を追い、血の手形を付け、長く追うほど速くなる。追われ続けないこと。') }); }
        else if (!(s.houtu && s.houtu.met)) { const gt = hgate(); add({ id: 'ch2-houtu', help: '根下的人', cat: 'main', w: 74, at: gt ? this.whereText(gt.x, gt.y) : '',
          t: T_('在若木的根下等后土', 'Wait for Houtu under the Ruomu root', '若木の根の下で后土を待つ'),
          d: T_('后土在第一條若木的根下。站在根下待一會兒，他會先開口。', 'Houtu is under the first Ruomu root. Stand beneath it for a while and he will speak first.', '后土は最初の若木の根の下にいる。根の下にしばらく立っていれば、向こうから口を開く。') }); }
        else if (!s.knotTip && !Object.keys(s.knots || {}).length) { const gt = hgate(); add({ id: 'ch2-talk', help: '根下的人', cat: 'main', w: 74, at: gt ? this.whereText(gt.x, gt.y) : '',
          t: T_('跟后土說話', 'Talk to Houtu', '后土と話す'),
          d: T_('面向后土按 E。他會說紙背為什麼黑，四維是怎麼斷的。', 'Face Houtu and press E. He will tell you why the back of the paper is dark and how the four cords broke.', '后土に向いて E。紙の裏がなぜ暗いのか、四維がどう断たれたのかを語ってくれる。') }); }
        else if (!s.end) {
          const tied = Object.keys(s.knots || {}).length + (s.nw ? 1 : 0), left = this.untied().filter(k => this.plateOpen(k));   // v0.10.39 西北最先；別塊的角要等那一塊的關開
          if (this.canTieNW()) add({ id: 'ch2-nw', cat: 'main', w: 76, at: crack ? this.whereText(crack[0] + 1, crack[1]) : '', help: '四維',
            t: T_('把手上的地維繫在地縫邊（西北蹏通）', 'Tie the cord in your hand at the rift (Passing Hooves, northwest)', '手の地維を裂け目に結ぶ（北西の蹏通）'),
            d: T_('縫裡垂著的那一截就是西北的蹏通之維，你順著它下來的；把手上那截接上去，不要麻。回到地縫下，面向地縫按 E，選「把手上那截地維繫在縫邊」。繫好了照樣順著它上下。', 'The length hanging in the rift, the one you climbed down, is the northwest cord, Passing Hooves; join the length in your hand to it, no hemp needed. Go back under the rift, face it, press E and choose “Tie the cord in your hand to the rift”. Once tied you can still climb it.', '裂け目に垂れていて伝って下りてきたその一本が北西の蹏通の維で、手の一節をそれにつなぐ。麻はいらない。裂け目の下に戻り、裂け目に向いて E を押し「手の地維を裂け目に結ぶ」を選ぶ。結んでも上り下りできる。') });
          else if (left.length) {
            const kf = root.CH2_GUIDE && root.CH2_GUIDE.knotFirst(this), k = (kf && left.find(o => o.id === kf)) || ['NE', 'SE', 'SW'].map(id => left.find(o => o.id === id)).find(Boolean) || left[0], hemp = k.hemp || KNOT_HEMP, have = g.count('麻');   /* v0.10.39 順序：東北、東南、西南 */
            add({ id: 'ch2-knot', cat: 'main', w: 70, at: this.whereText(k.x, k.y), help: '四維',
              t: T_('去繫' + k.dir + k.name + '之維（已繫 ' + tied + '／4）', 'Tie the ' + k.en + ' cord in the ' + k.enDir + ' (' + tied + '/4 tied)', k.jaDir + 'の' + k.ja + 'の維を結ぶ（' + tied + '／4）'),
              d: T_('斷口要用麻搓成繩接上：麻 ' + hemp + ' 束（囊裡 ' + have + '）。守結的土伯要先引開或斃了。別塊的角要等骨縫上的關開了才到得了：往玄丘的關要等大玄塊尖的東西倒了，往大幽的關要等玄丘塊尖的東西倒了。結遠的話借根路：在若木的根下面向「根」按 E，寫一處你點亮過的若木就到（符紙一張）；在大地圖（按 M）按 G 看紙背的指路。', 'The break must be spliced with rope twisted from hemp: ' + hemp + ' bundles (you have ' + have + '). Draw off or slay the Tubo that keeps the knot first. Corners on another plate can only be reached once the gate in the bone seam opens: the gate to Xuanqiu opens once the thing at Daxuan’s tip has fallen, the gate to Dayou once the thing at Xuanqiu’s tip has. If a knot is far, take the root roads: under a Ruomu root, face the root and press E, then write a Ruomu you lit (one talisman sheet); on the big map (press M), press G for the way-finding on the back of the paper.', '断ち口は麻を撚った縄で継ぐ：麻 ' + hemp + ' 束（袋に ' + have + '）。結びを守る土伯は先に引き離すか倒す。ほかの板の隅は骨の縫い目の関が開いてから行ける：玄丘への関は大玄の先にいるものが倒れたら、大幽への関は玄丘の先にいるものが倒れたら開く。結び目が遠ければ根の道を：若木の根の下で「根」に向いて E を押し、灯した若木の名を書けば着く（符紙一枚）。大きな地図（M で開く）で G を押すと紙の裏の道しるべを見られる。') });
            if (have < hemp) add({ id: 'ch2-hemp', cat: 'main', w: 60, help: '四維',
              t: T_('帶夠麻', 'Bring enough hemp', '麻を十分に持つ'),
              d: T_('繫一條維要麻 ' + hemp + ' 束，囊裡只有 ' + have + '。地上的「麻」按 E 採，採夠了再下來；或者在若木的根下低頭看紙（按 T），跟地上借。', 'Tying a cord takes ' + hemp + ' bundles of hemp and you have ' + have + '. Gather 麻 above with E and come back down with enough, or look down at the paper under a Ruomu root (press T) and borrow some from above.', '維一本に麻 ' + hemp + ' 束が要るが、袋には ' + have + '。表の「麻」を E で採り、そろえてから下りてこよう。若木の根の下で紙を見下ろし（T で）、表から借りてもよい。') });
          } else if (s.nw && !this.canJoin()) { const L = this.lairOf(0), Q40 = root.CH2_XIONG && root.CH2_XIONG.nextStep(this, g); if (Q40) add(Q40); else if (L) add({ id: 'ch2-lair', cat: 'main', w: 64, at: this.whereText(L.x, L.y), help: '四維',
            t: T_('去塊尖的大廳', 'Go to the great hall at the plate’s tip', '板の先の大広間へ'),
            d: T_('西北繫上以後，這一塊紙繃緊了，卡在塊尖上的東西被擠醒了：三點鐘那頭、靠圓心的大廳。另外三條維在別塊上，骨縫的關卡著，要等那東西倒了才過得去。', 'With the northwest cord tied this plate is taut, and the thing wedged in its tip has been squeezed awake: in the great hall toward three o’clock, near the centre. The other three cords are on other plates; the gates in the bone seams stay jammed until that thing falls.', '北西を結ぶと、この一枚が張り、先に挟まっていたものが押し起こされた。三時の方角、中心寄りの大広間だ。残り三本の維は別の板にあり、骨の縫い目の關はあれが倒れるまで開かない。') }); } if (this.canJoin() && !this.ttHold()) add({ id: 'ch2-join', help: '守紙', cat: 'main', w: 82, at: crack ? this.whereText(crack[0] + 1, crack[1]) : '',
            t: (() => { const wl = this.winterLeft(); return wl === null ? T_('等立冬', 'Wait for the Start of Winter', '立冬を待つ') : wl === 1 ? T_('斗柄再一格就回到西北', 'One more notch to the northwest', 'あと一目盛りで北西') : T_('斗柄還有' + NUMZH[wl] + '格回到西北', CAP(NOTCH_EN(wl)) + ' to the northwest', '北西まであと' + wl + '目盛り'); })(),   // v0.10.45 倒數
            d: (() => { const late = this.treeLate(), first = this.winterLeft() === WINTER.days, tz = !late ? ['趁這幾天把交情攢夠，備好兵器和吃的。', 'Use these days to build up trust, and bring weapons and food.', 'この数日で交情を積み、武器と食べ物を備えておくこと。'] : first ? ['長明株三日才長成，還沒種齊的今天就得種下；趁這幾天把交情攢夠，備好兵器和吃的。', 'The ever-bright trees take three days to grow, so any still missing must be planted today; use these days to build up trust, and bring weapons and food.', '長明株は育つのに三日かかる。まだそろっていないなら今日のうちに植えること。この数日で交情を積み、武器と食べ物を備えておくこと。'] : ['還沒種齊的長明株，已經趕不上這一回的立冬；趁這幾天把交情攢夠，備好兵器和吃的。', 'The ever-bright trees still missing can no longer be grown in time for this Start of Winter; use these days to build up trust, and bring weapons and food.', 'まだそろっていない長明株は、今回の立冬にはもう間に合わない。この数日で交情を積み、武器と食べ物を備えておくこと。']; return T_('四條維都繫上了，繩頭都在后土手裡，斗柄一天一格往西北轉。到了立冬，不管你在哪裡，都會被拉回天柱下；他一拉，紙就開始翻，你得跟他打。' + tz[0], 'All four cords are tied, their ends are in Houtu’s hands, and the Dipper’s handle turns a notch northwest each day. When the Start of Winter comes, wherever you are you will be pulled back beneath the Pillar; he pulls, the paper starts to turn, and you must fight him. ' + tz[1], '四本の維がみな結ばれ、綱の端は后土の手にあり、斗柄は一日一目盛りずつ北西へ回る。立冬が来れば、どこにいても天柱の下へ引き戻される。彼が引けば紙が翻りはじめ、彼と戦うことになる。' + tz[2]); })() });
          const trees = this.treeCount();
          if (trees < 4) { const wl = this.winterLeft(), late = wl > 0 ? this.treeLate() : 0, first = wl === WINTER.days, all = this.treePlanted() >= 4, hold = this.ttHold();   // v0.10.79（總檢查）長明株三日長成、倒數也是三天：要趕上立冬，得在倒數的頭一天以前種下
            add({ id: 'ch2-tree', help: '長明株', cat: 'main', w: late && first ? 78 : all ? 20 : tied ? 40 : 30,   // v0.10.35（審查）地縫旁一開始就種得了，不必等繫上一角
            t: all ? T_('等長明株長成（' + trees + '／4）', 'Wait for the ever-bright trees (' + trees + '/4)', '長明株が育つのを待つ（' + trees + '／4）') : T_('種長明株（' + trees + '／4）', 'Grow ever-bright trees (' + trees + '/4)', '長明株を育てる（' + trees + '／4）'),
            d: (all ? T_('四角的若華都種下了，三日長成。', 'Ruo flowers are planted at all four corners; they grow in three days.', '四隅とも若華を植えた。三日で育つ。') : T_('在繫好的維旁、或地縫旁五格內放一朵若華（若木根梢摘），三日長成，把地上的天光帶下來。', 'Set a Ruo flower (picked at a root’s tip) within five tiles of a tied cord or of the rift; in three days it grows into an ever-bright tree that brings daylight down from above.', '結んだ維か裂け目から五マス以内に若華（根の先で摘む）を置けば、三日で長明株に育ち、表の日の光を下へ運ぶ。'))
              + (late ? (first ? T_('今天是倒數的頭一天：今天種下，立冬那天剛好長成；明天再種就趕不上這一回的立冬了。', ' Today is the first day of the countdown: plant today and it will be grown just in time for the Start of Winter; plant tomorrow and it will be too late this time.', '今日は数えの初日。今日植えれば立冬の日にちょうど育つが、明日では今回の立冬に間に合わない。')
                : T_('現在種下的趕不上這一回的立冬：四角不全，說動了后土，光也透不過去。種下的照樣會長成。', ' Anything planted now will not be grown by this Start of Winter: without all four corners, the light cannot come through even if you talk Houtu round. What you plant will still grow.', '今から植えても今回の立冬には間に合わない。四隅がそろわなければ、后土を説き伏せても光は透らない。植えたものはそれでも育つ。'))
                : hold ? T_('饕餮一斃就倒數三天，先種好才趕得上立冬。', ' Once the taotie is slain the countdown is three days, so plant first to be ready by the Start of Winter.', '饕餮を倒せば立冬まで三日。先に植えておけば間に合う。') : '') }); }
          { const tt = root.CH2_XIONG && root.CH2_XIONG.ttStep && root.CH2_XIONG.ttStep(this, g); if (tt) add(tt); }   // v0.10.51 饕餮：大幽另一條還鬆著、或四條都繫上了也列
        }
        const y = s.yeming; if (y && y.met && !s.end && !this.flipping() && this.mode !== 'first') {   /* v0.10.35（審查⑨）網頁版沒有噎鳴 */ const job = JOBS[y.job || 0]; if (job) { const ready = this.jobReady(job, y); add({ id: 'ch2-yeming', help: '噎鳴與交情', cat: 'main', w: ready ? 55 : 28,
          t: ready ? T_('回去跟噎鳴交差', 'Go back and tell Yeming', '噎鳴に報告しに戻る') : T_('替噎鳴辦一件事', 'Do Yeming a favour', '噎鳴の頼みを果たす'),
          d: T_('噎鳴託的事：', 'Yeming asked you to ', '噎鳴の頼みごと：') + this.jobShort(job) + T_('。辦成了交情多一點；交情攢到二十、四角的長明株也都長成，翻紙時才讓得了光穿過去。', '. Each one done earns his trust; with twenty trust and ever-bright trees grown at all four corners, you can let the light through when the paper turns.', '。果たせば交情が増える。交情が二十あり、四隅の長明株も育っていれば、紙が翻るとき光を透すことができる。') }); } }
        if (root.CH2_WAY) root.CH2_WAY.steps(this, g, add);   // v0.10.52 明、網目：還沒用過的時候提一句
        add({ id: 'ch2-look', help: '低頭看紙與指路', cat: 'side', w: 13, t: T_('低頭看紙', 'Look down at the paper', '紙を見下ろす'), d: T_('按 T 低頭：地上的墨痕透下來，只在燈帽照得到的地方看得見。', 'Press T to look down: the ink from above shows through, but only where your lamp reaches.', 'T で見下ろす：表の墨の跡が透けて見えるのは、灯の帽子の届くところだけ。') });
        add({ id: 'ch2-fly', help: '螢囊', cat: 'side', w: 12, t: T_('若華旁捉一囊螢', 'Catch a bag of fireflies by the Ruo flowers', '若華のそばで蛍をひと袋捕る'), d: T_('若華旁的螢一明一滅；帶一塊麻布，站在根下按 = 捉。', 'Fireflies blink around the Ruo flowers; bring a piece of hemp cloth, stand under the root and press = to catch them.', '若華のまわりで蛍が明滅する。麻布を一枚持ち、根の下で = を押して捕る。') });
        add({ id: 'ch2-fungus', help: '紙背的生計', cat: 'side', w: 11, t: T_('採菌，烤來吃', 'Gather fungus and grill it', '菌を採って焼いて食べる'), d: T_('紙背的「菌」按 E 採，在灶上烤成烤菌。', 'Gather 菌 on the back of the paper with E and grill it on a stove.', '紙の裏の「菌」を E で採り、かまどで焼いて焼き茸に。') });
        return out;
      },
      nudge(who) {   // 丁：好幾天沒進展，后土或黃獸提一句還鬆著的那一角在哪（最近的那一條；一天一回）
        const s = this.st(); if (!s.knotTip || s.end || this.flipping()) return null;
        const left = this.canTieNW() && this.nwKnot() ? [this.nwKnot()] : this.untied().filter(k => this.plateOpen(k)); if (!left.length) return null;   // v0.10.48 自查：西北沒繫先指西北；別塊還封著的角不指（原本會指到走不到的地方）
        const d = g.day(); if (d - this.progressDay() < NUDGE_DAYS || s.nudged === d) return null;
        const p = g.player, k = left.slice().sort((u, v) => Math.hypot(u.x - p.x, u.y - p.y) - Math.hypot(v.x - p.x, v.y - p.y))[0], dir = g.dirName(k.x - p.x, k.y - p.y), wh = this.whereText(k.x, k.y);
        s.nudged = d;
        return who === 'yellow'
          ? T_('左邊那隻朝' + dir + '嗅了嗅，低低叫了一聲。「' + k.dir + k.name + '那一條還鬆著。」（' + wh + '。）', 'The one on the left sniffs toward the ' + dir + ' and gives a low cry. “The ' + k.en + ' cord is still loose.” (' + wh + '.)', '左の一頭が' + dir + 'のほうを嗅ぎ、低く鳴いた。「' + k.jaDir + 'の' + k.ja + 'はまだ緩んでいる」（' + wh + '。）')
          : T_('「' + k.dir + k.name + '那一條還鬆著。」他沒有回頭，抬手往' + dir + '指了指。（' + wh + '。）', '“The ' + k.en + ' cord is still loose.” He doesn’t turn round, but raises a hand toward the ' + dir + '. (' + wh + '.)', '「' + k.jaDir + 'の' + k.ja + 'はまだ緩んでいる」彼は振り返らず、' + dir + 'を指さした。（' + wh + '。）');
      },
      journalHtml() {   // game.js 的見聞錄問這裡：四維、長明株、后土與噎鳴、走過的
        const s = this.st(), B = this.back, kn = s.knots || {}, T0 = s.trees || {}, li = (x) => '<li>' + x + '</li>', d = g.day();
        let h = '<h3>' + T_('四維', 'The four cords', '四維') + '</h3><p class="dim small">' + T_('《淮南子·天文訓》：東北報德、東南常羊、西南背陽、西北蹏通。', 'Huainanzi, Tianwen: Repaid Virtue in the northeast, Wandering Sheep in the southeast, Turned-from-Sun in the southwest, Passing Hooves in the northwest.', '《淮南子·天文訓》：東北は報徳、東南は常羊、西南は背陽、西北は蹏通。') + '</p><ul>';
        if (s.knotTip && !s.end && (this.untied().length || !s.nw)) h += li('<span class="small">' + T_('西北先在地縫邊繫上；別塊的角，要等骨縫上的關開：往玄丘的關要等大玄塊尖的東西倒了，往大幽的關要等玄丘塊尖的東西倒了。燈帽照得不遠：大地圖按「指路」（按 G）看方位與大約多遠。', 'The northwest comes first, tied at the rift; corners on another plate wait on the gates in the bone seams: the gate to Xuanqiu opens once the thing at Daxuan’s tip has fallen, the gate to Dayou once the thing at Xuanqiu’s tip has. Your lamp doesn’t reach far: on the big map, press “Directions” (press G) for the direction and rough distance.', '北西をまず裂け目の縁に結ぶ。ほかの板の隅は骨の縫い目の関が開くのを待つ：玄丘への関は大玄の先にいるものが倒れたら、大幽への関は玄丘の先にいるものが倒れたら開く。灯の帽子は遠くまで照らさない：大きな地図で「道案内」（G でも開く）を押すと方角とおおよその距離が出る。') + '</span>');   // v0.10.27（〈一百七十七〉甲）；v0.10.39 西北先、別塊等關
        h += li('<b>' + T_('西北蹏通', 'Passing Hooves (northwest)', '北西の蹏通') + '</b>　' + (s.end ? (s.end.kind === 'tou' ? T_('讓光穿過去了（透）', 'the light let through (Through)', '光を透した（透）') : T_('四股都剪斷了（斷）', 'all four strands cut (Severed)', '四本とも切った（断）')) : s.flip ? T_('后土拉了總繩，紙在翻（' + Math.floor(s.flip.p * 10) + ' 成）', 'Houtu has drawn the headrope; the paper is turning (' + Math.floor(s.flip.p * 100) + '%)', '后土が総綱を引き、紙がめくれている（' + Math.floor(s.flip.p * 10) + '割）') : s.nw ? T_('繫在地縫邊了（第 ' + s.nw + ' 日）', 'tied at the rift (day ' + s.nw + ')', '裂け目の縁に結んだ（' + s.nw + '日目）') : T_('天柱下，就是你手上那一截地維：回地縫邊繫上，不要麻。', 'under the Pillar: the length of cord in your hand. Tie it at the rift; it needs no hemp.', '天柱の下、お前の手にあるあのひと筋の地維。裂け目の縁に結べ。麻はいらない。')));   // v0.10.39 西北最先，排第一
        const KO = ['NE', 'SE', 'SW'];
        for (const k of ((B && B.knots) || []).slice().sort((a, b) => KO.indexOf(a.id) - KO.indexOf(b.id))) h += li('<b>' + T_(k.dir + k.name, k.en + ' (' + k.enDir + ')', k.jaDir + 'の' + k.ja) + '</b>　' + (kn[k.id] ? T_('繫上了（第 ' + kn[k.id] + ' 日）', 'tied (day ' + kn[k.id] + ')', '結んだ（' + kn[k.id] + '日目）') + ((s.slack || {})[k.id] ? T_('，鬆的', ', but slack', '、緩い') : '') : T_('還斷著（要麻 ' + (k.hemp || KNOT_HEMP) + ' 束）', 'still broken (takes ' + (k.hemp || KNOT_HEMP) + ' hemp)', 'まだ断たれている（麻 ' + (k.hemp || KNOT_HEMP) + ' 束がいる）') + (!kn[k.id] && s.knotTip ? '　<span class="dim small">' + this.whereText(k.x, k.y) + (this.plateOpen(k) ? '' : ((nm) => T_('；隔著骨縫，' + nm + '還封著', '; across the bone seam, in ' + nm + ', still sealed', '。骨の縫い目の向こう、' + nm + 'はまだ閉じている'))(this.plateNameAt(k.x, k.y))) + '</span>' : '')));
        h += '</ul>';
        h += '<h3>' + T_('長明株', 'Ever-bright trees', '長明株') + '</h3><p class="dim small">' + T_('繫好的維旁、或地縫旁五格內放一朵若華，三日長成。', 'Set a Ruo flower within five tiles of a tied cord or of the rift; it grows in three days.', '結び直した維か裂け目から五マス以内に若華を置けば、三日で育つ。') + '</p><ul>';
        for (const id of ['NW', 'NE', 'SE', 'SW']) { const t = T0[id]; h += li('<b>' + this.cornerName(id) + '</b>　' + (t && t.grown ? T_('長成了（第 ' + t.grown + ' 日）', 'grown (day ' + t.grown + ')', '育った（' + t.grown + '日目）') : t ? T_('還在長，再 ' + Math.max(1, TREE.grow - (d - t.day)) + ' 日', 'growing, ' + Math.max(1, TREE.grow - (d - t.day)) + ' more day(s)', '育っている、あと ' + Math.max(1, TREE.grow - (d - t.day)) + ' 日') : (id === 'NW' || kn[id]) ? T_('還沒種', 'not planted yet', 'まだ植えていない') : T_('維還斷著，種了也不長', 'the cord is still broken; nothing will grow', '維がまだ断たれていて、植えても育たない'))); }
        { const met = g.player.creatures || [], xi = s.xiong || {}, hd = s.hundun, rows = [];   // v0.10.75（〈二百二十七〉三的小事）四凶：見過或斃了才列，免得先劇透
          const one = (id, nm, en, z, done) => { if (!done && met.indexOf(nm) < 0) return; rows.push(li('<b>' + T_(nm, en, nm) + '</b>（' + this.plateName(z) + T_('塊尖', ' tip', 'の先') + '）　' + (done ? T_('斃了（第 ' + done + ' 日）', 'slain (day ' + done + ')', '倒した（' + done + '日目）') : T_('還在', 'still there', 'まだいる') + (id === 'tt' && this.ttHold() ? T_('；四條都繫上了，斗柄卡著等牠倒', '; all four cords are tied, and the Dipper waits for it to fall', '。四本とも結んだが、斗柄はこれが倒れるのを待って止まっている') : '')))); };
          one('qq', '窮奇', 'Qiongqi', 0, xi.qq); one('tw', '檮杌', 'Taowu', 2, xi.tw); one('tt', '饕餮', 'Taotie', 1, xi.tt);
          if (hd || met.indexOf('渾敦') >= 0) { const n = hd && hd.open ? hd.open.length : 0; rows.push(li('<b>' + T_('渾敦', 'Hundun', '渾敦') + '</b>（' + T_('囟', 'the fontanel', '囟') + '）　' + (hd && hd.done ? T_('七竅都開了，散成了光（第 ' + hd.done + ' 日）', 'all seven openings chiselled; it came apart into light (day ' + hd.done + ')', '七竅をすべて開け、光となって散った（' + hd.done + '日目）') : T_('鑿開了 ' + n + '／7 竅', n + ' of 7 openings chiselled', n + '／7 竅を開けた')))); }
          if (rows.length) h += '</ul><h3>' + T_('四凶', 'The Four Fiends', '四凶') + '</h3><ul>' + rows.join(''); }
        h += '</ul>' + (root.CH2_INK ? root.CH2_INK.journal(this, g) : '') + '<h3>' + T_('后土與噎鳴', 'Houtu and Yeming', '后土と噎鳴') + '</h3><ul>';   // v0.10.133 欠著的墨
        h += li(s.houtu && s.houtu.met ? T_('后土在第一條若木的根下。', 'Houtu stands under the first Ruomu root.', '后土は最初の若木の根の下にいる。') : T_('還沒見過后土。', 'You have not met Houtu yet.', 'まだ后土に会っていない。'));
        if (s.end) h += li(s.end.kind === 'tou' ? T_('透之後：紙背跟著地上的晝夜，地上白天，紙背也透著淡淡的天光；若華長得快一倍。', 'After Through: the back keeps the days above; when it is day up there, faint daylight comes through, and the Ruo flowers grow back twice as fast.', '透ののち：紙の裏は表の昼夜とともにあり、表が昼なら淡い天の光が透る。若華は倍の速さで咲き戻る。')
          : T_('斷之後：縫邊的地維斷了，地縫上下不得。若木的根通著兩面：紙背的根下面向「根」按 E 爬上去，地上點亮過的若木旁按 E 順著根下去。', 'After Severed: the cord at the rift is cut and the rift can’t be climbed. The Ruomu roots join the two sides: under a root on the back, face the root and press E to climb up; above ground, press E beside a Ruomu you lit to climb down.', '断ののち：裂け目の地維は切れ、裂け目は上り下りできない。若木の根が両面をつなぐ。紙の裏では根の下で「根」に向かって E で上がり、表では灯した若木のそばで E を押して根を伝って下りる。'));   // v0.10.16
        if (root.CH2_VOW) h += root.CH2_VOW.journal(this, g, li);   // v0.10.138 囟頂那一行字、朱髮、三筆
        if (s.yeming && s.yeming.met && root.CH2_CORNERS && !s.end) h += li(root.CH2_CORNERS.yearText(this, g));   // v0.10.42 幽都的年（噎鳴說的）
        const y = s.yeming; if (y && y.met) { const job = JOBS[y.job || 0]; h += li(T_('噎鳴託的事：', 'Yeming’s favour: ', '噎鳴の頼みごと：') + (job ? this.jobShort(job) + (this.jobReady(job, y) ? T_('（辦好了，回去跟他說）', ' (done: go back and tell him)', '（済んだ。戻って話そう）') : '') : T_('都辦好了。', 'all done.', 'みな済んだ。'))); h += li(T_('噎鳴說：', 'Yeming says: ', '噎鳴いわく：') + this.tierLine()); }
        h += '</ul>' + (root.CH2_CORNERS ? root.CH2_CORNERS.journal(this, g) : '');   // v0.10.22 四角的小事（做過的才寫）
        { const c = this.clues(), w = [];   // v0.10.44 土正其人：只抄你讀到的原句，不提示、不補（讀得細的人自己拼）
          if (c.five) w.push(KEEP(T_('黃獸引〈左傳〉蔡墨的五官：「土正曰后土。」', 'The yellow beast quoting Cai Mo’s five officers in the Zuozhuan: “The officer of earth was called Houtu.”', '黄獣が引いた〈左伝〉蔡墨の五官：「土正を后土と曰ふ」')));
          if (c.gen) w.push(KEEP(T_('噎鳴：「〈海內經〉：『后土生噎鳴。』后土，就是父親。」', 'Yeming: “The Classic: ‘Houtu begat Yeming.’ Houtu is Father.”', '噎鳴：「〈海内経〉『后土、噎鳴を生む』。后土って、父さんのこと」')));
          if (c.stB) w.push(KEEP(T_('東北的半截斷碑：「后土，此其二祀也。后土為社……」', 'The half stele in the northeast: “Houtu; these are the two sacrifices. Houtu is the god of the soil…”', '北東の断碑：「后土と為る。此れ其の二祀なり。后土を社と為す……」')));
          if (c.sw) w.push(KEEP(T_('西南壁上的反字：「共工生后土。」', 'The reversed words on the southwest wall: “Gonggong begat Houtu.”', '南西の壁の裏返しの字：「共工、后土を生む」')));
          if (s.named === 'read') w.push(T_('你叫出了他的名字（第 ' + (s.namedDay || '?') + ' 日）：后土。「其餘的，四條都繫上那天，你就知道了。」', 'You called him by his name (day ' + (s.namedDay || '?') + '): Houtu. “The rest you will know on the day all four are tied.”', '彼の名を呼んだ（' + (s.namedDay || '?') + '日目）：后土。「残りは、四本とも結ばれた日にわかる」'));
          if (this.kin()) w.push(T_('后土，本名句龍，共工的兒子。', 'Houtu, born Goulong, Gonggong’s son.', '后土、本名は句龍、共工の子。'));   // 終局才寫
          if (w.length) h += '<h3>' + (s.named ? T_('后土其人', 'Who Houtu is', '后土という人') : T_('土正其人', 'Who is Tuzheng?', '土正という人')) + '</h3><ul>' + w.map(li).join('') + '</ul>';
        }
        h += '<h3>' + T_('走過的', 'Where you have been', '歩いたところ') + '</h3><p>' + T_('到過 ' + Object.keys(s.roots || {}).length + ' 處若木的根下；斃了 ' + Math.max(s.tuboN || 0, Object.keys(s.tubo || {}).length) + ' 隻土伯。', 'Under ' + Object.keys(s.roots || {}).length + ' Ruomu root(s); ' + Math.max(s.tuboN || 0, Object.keys(s.tubo || {}).length) + ' Tubo slain.', '若木の根の下に ' + Object.keys(s.roots || {}).length + ' か所、土伯を ' + Math.max(s.tuboN || 0, Object.keys(s.tubo || {}).length) + ' 匹倒した。') + '</p>';   // v0.10.48 自查：翻紙時一波波來的都記在同一個鍵，照鍵數算少了；照 tuboN
        { const P0 = this.st().plates || {}, pl = Object.keys(P0).sort((a, b) => ((P0[a] && P0[a].day) || +P0[a] || 0) - ((P0[b] && P0[b].day) || +P0[b] || 0) || a - b).map(z => this.plateName(+z)).filter(Boolean); if (pl.length) h += '<p>' + T_('走過的紙：' + pl.join('、') + '。', 'Plates you have walked: ' + pl.join(', ') + '.', '歩いた紙：' + pl.join('・') + '。') + '</p>'; }   // v0.10.46
        return this.mask(h);   // v0.10.44 沒識破以前，見聞錄裡也寫土正
      },
      jobReady(job, y) { return job === 'fly' ? g.count('螢囊') >= 1 : job === 'hua' ? g.count('華') >= 1 : job === 'flower' ? g.count('花') >= 1 : job === 'sky' ? !!(y && y.saw) : false; },   // 託的事辦得成了沒（不收東西）
      jobDone(job, y) {   // 交差：螢囊給他看（不收）、若華與地上的花給他（收）、在長明株下看過白天
        if (!this.jobReady(job, y)) return false;
        if (job === 'hua') g.removeItem('華', 1); else if (job === 'flower') g.removeItem('花', 1);
        return true;
      },
      facing(e) {   // game.js 的提示列先問這裡（v0.10.12）：說話的不寫命、不寫攻擊
        if (e.type === '后土') return this.named() ? (!this.kin() ? T_('后土 · 管幽都的人，背對著你 · <kbd>E</kbd> 說話', 'Houtu · keeper of Youdu, his back to you · <kbd>E</kbd> talk', '后土 · 幽都を治める者、背を向けている · <kbd>E</kbd> 話す') : T_('后土 · 共工的兒子，背對著你 · <kbd>E</kbd> 說話', 'Houtu · Gonggong’s child, his back to you · <kbd>E</kbd> talk', '后土 · 共工の子、背を向けている · <kbd>E</kbd> 話す')) : T_('土正 · 管幽都的人，背對著你 · <kbd>E</kbd> 說話', 'Tuzheng · keeper of Youdu, his back to you · <kbd>E</kbd> talk', '土正 · 幽都を治める者、背を向けている · <kbd>E</kbd> 話す');   // v0.10.44
        if (e.type === '噎鳴') { const y = this.st().yeming, job = y ? JOBS[y.job || 0] : null, ready = !!(y && y.met && job && this.jobReady(job, y)); return T_('噎鳴 · 替幽都數日子 · <kbd>E</kbd> 說話' + (ready ? '（託的事辦好了）' : '（問今天的日子）'), 'Yeming · counts Youdu’s days · <kbd>E</kbd> talk' + (ready ? ' (his favour is done)' : ' (ask the day)'), '噎鳴 · 幽都の日を数えている · <kbd>E</kbd> 話す' + (ready ? '（頼まれごとが済んだ）' : '（今日の日を聞く）')); }
        if (e.guide === 'y') return T_('黃獸 · 帶你去若木的根下 · <kbd>E</kbd> 說話', 'Yellow Beast · leading you to the Ruomu root · <kbd>E</kbd> talk', '黄獣 · 若木の根の下へ案内中 · <kbd>E</kbd> 話す');   // v0.10.33
        if (e.guide === 'h') return T_('后土 · 帶你去繫維 · <kbd>E</kbd> 說話', 'Houtu · taking you to tie a cord · <kbd>E</kbd> talk', '后土 · 維を結びに案内中 · <kbd>E</kbd> 話す');
        if (e.type === '黃獸') return T_('黃獸 · 守著地縫 · <kbd>E</kbd> 說話', 'Yellow Beast · keeps the rift · <kbd>E</kbd> talk', '黄獣 · 裂け目を守る · <kbd>E</kbd> 話す');
        return '';
      },
      jobText(job, done) {
        if (job === 'fly') return done ? T_('你解開螢囊給他看。八隻螢在他手心上一明一滅。「……原來是這樣的。」他看了很久，才把囊還給你。', 'You open the firefly bag for him. Eight fireflies glow on and off in his palm. “…So that’s what they’re like.” He watches a long while before he gives the bag back.', '蛍嚢を開けて見せてやる。八匹の蛍が彼の手のひらでついたり消えたりする。「……こういうものなんだ」長いあいだ見つめてから、袋を返してくれた。')
          : T_('「父親說若華旁邊有螢，一明一滅的。我沒離開過他身邊，沒見過。你捉一囊給我看看好不好？」', '“Father says there are fireflies by the Ruo flowers, glowing on and off. I’ve never left his side; I’ve never seen them. Would you catch a bag of them to show me?”', '「父さんが言うには、若華のそばに蛍がいて、ついたり消えたりするんだって。ぼくは父さんのそばを離れたことがなくて、見たことがない。ひと袋捕まえて見せてくれない？」');
        if (job === 'hua') return done ? T_('他把若華捧在手裡，臉被照得亮亮的。「摘下來也亮。」', 'He cups the Ruo flower in his hands, and his face is lit by it. “It shines even picked.”', '若華を両手で包むと、顔がほんのり照らされた。「摘んでも光るんだ」')
          : T_('「若華摘下來還亮嗎？給我一朵，我想放在手裡。」', '“Does a Ruo flower still shine once it’s picked? Give me one; I’d like to hold it.”', '「若華って、摘んでも光るの？ 一輪ちょうだい。手に持ってみたいんだ」');
        if (job === 'flower') return done ? T_('他捏著那朵花翻來覆去地看。「真的是紅的。在這裡，它很快就會化成泥吧。」他還是把它收進懷裡。', 'He turns the flower over and over between his fingers. “It really is red. Down here it will melt into mud soon, won’t it.” He tucks it inside his robe all the same.', '花をつまんで、何度もひっくり返して見ている。「ほんとに赤い。ここだと、すぐに泥になっちゃうんだろうな」それでも懐にしまった。')
          : T_('「黃獸說地上的花是紅的，一點一點的。你上去的時候，帶一朵下來給我看好不好？」（地上的「花」採一朵帶下來）', '“The yellow beasts say the flowers up above are red, dot after dot. When you go up, would you bring one down to show me?” (Pick a flower above ground and bring it down.)', '「黄獣が言うには、表の花は赤くて、ぽつぽつ咲いてるんだって。上に行ったら、一輪持ってきて見せてくれない？」（表の「花」を一輪摘んで持ってこよう）');
        if (job === 'sky') return done ? T_('你把看到的說給他聽：光是從很高的地方漏下來的，淡淡的，是白天的顏色。他閉著眼睛聽，手指一根一根地扳著。「……原來白天是那個顏色。我記住了。」', 'You tell him what you saw: the light leaking down from somewhere very high, faint, the colour of day. He listens with his eyes shut, counting on his fingers. “…So that’s the colour of day. I’ll remember it.”', '見てきたことを話して聞かせる。光はずっと高いところから漏れてきて、淡くて、昼の色をしていた。彼は目を閉じて聞き、指を一本ずつ折っていた。「……昼って、そういう色なんだ。覚えておく」')
          : T_('「長明株底下看得見天光吧？我得在這裡數日子，走不開。等長明株長成了，你替我去它底下看一次白天，回來說給我聽。」', '“You can see daylight under an ever-bright tree, can’t you? I have to stay here and count the days; I can’t leave. Once one has grown, would you go under it and see the daytime for me, and come back and tell me?”', '「長明株の下なら天の光が見えるんでしょ？ ぼくはここで日を数えてなきゃいけなくて、離れられない。長明株が育ったら、代わりにその下で昼を一度見てきて、話して聞かせて」')
            + (this.treeCount() ? '' : T_('（在繫好的維旁、或地縫旁五格內放一朵若華，三日長成長明株；地上白天時站到株下）', ' (Set a Ruo flower within five tiles of a tied cord or of the rift; in three days it grows into an ever-bright tree. Stand under it while it is day above.)', '（結び直した維か裂け目から五マス以内に若華を置けば、三日で長明株になる。表が昼のうちに株の下に立とう）'));
        return '';
      },
      // ---------- v0.10.12 長明株（〈一百六十四〉四；〈九〉使用者的構想）：繫好的結（西北是地縫）旁種若華，三日往上長穿紙，把地上的天光帶下來 ----------
      ambScene() {   // v0.10.76（使用者：「跟著你的建議走」，DAILY〈二百三十〉）紙背的背景聲（ch2/amb.js）：囟與塊尖的大廳＞若木根下＞黑水邊＞透以後地上白天＞地道
        const A = root.AMB, B = this.back, p = g.player; if (!A || !B || !A.SCENES.some((x) => x.id === 'yd-tunnel')) return 'cave';   // 沒載到紙背的聲音：照舊借洞窟
        const HU = root.CH2_HUNDUN; if (HU && HU.inArena && HU.inArena(this, g)) return 'yd-hall';
        for (let z = 0; z < 3; z++) { const L = this.lairOf(z); if (L && Math.hypot(L.x - p.x, L.y - p.y) <= AMB_HALL) return 'yd-hall'; }
        if ((B.gates || []).some((gt) => Math.hypot(gt.x - p.x, gt.y - p.y) <= AMB_ROOT)) return 'yd-roots';
        let black = 0; for (let j = -AMB_BLACK; j <= AMB_BLACK; j++) for (let i = -AMB_BLACK; i <= AMB_BLACK; i++) if (B.get(p.x + i, p.y + j) === '黑') black++;   // 淖是地道的底，處處都有，不算
        if (black >= 3) return 'yd-black';
        const s = this.st(); return s.end && s.end.kind === 'tou' && this.sun() > 0.5 ? 'yd-lit' : 'yd-tunnel';
      },
      sun() { const s = g.sunDay(), t = g.dayT(), W = 0.06; return U.smoothstep(s.dawn - W, s.dawn + W, t) * (1 - U.smoothstep(s.dusk - W, s.dusk + W, t)); },   // 地上的天光（紙背的 daylight() 一律是 0）
      cornerName(id) { if (id === 'NW') return T_('地縫旁', 'beside the rift', '裂け目のそば'); const k = ((this.back && this.back.knots) || []).find(o => o.id === id); return k ? T_(k.dir + '的' + k.name + '之維旁', 'beside the ' + k.en + ' cord in the ' + k.enDir, k.jaDir + 'の' + k.ja + 'の維のそば') : ''; },
      treeSpot(x, y) {   // 這一格算哪一角：三角的結五格內，西北是地縫五格內（地維繫在縫邊）
        const kn = this.st().knots || {};
        for (const k of (this.back && this.back.knots) || []) if (Math.hypot(x - k.x, y - k.y) <= TREE.r) return { id: k.id, tied: !!kn[k.id], wet: k.id === 'SE', where: this.cornerName(k.id) };
        if (this.cells().some(([a, b]) => Math.hypot(x - a, y - b) <= TREE.r)) return { id: 'NW', tied: true, where: this.cornerName('NW') };
        return null;
      },
      treeCount() { const T0 = this.st().trees || {}; let n = 0; for (const id in T0) if (T0[id] && T0[id].grown) n++; return n; },
      nearBlack() {   // v0.10.79 離人最近的黑水（BLOOD_R 格內；兩息內、人沒走遠就用上一回找到的）
        const p = g.player, B = this.back, c = this.blackQ; if (!B) return null;
        if (c && g.world.time - c.t < 2 && Math.abs(c.px - p.x) + Math.abs(c.py - p.y) < 4) return c.at;
        let at = null; for (let q = 0; q <= BLOOD_R && !at; q++) { let bd = 1e9; for (let dy = -q; dy <= q; dy++) for (let dx = -q; dx <= q; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== q || B.get(p.x + dx, p.y + dy) !== '黑') continue; const d = dx * dx + dy * dy; if (d < bd) { bd = d; at = [p.x + dx, p.y + dy]; } } }
        this.blackQ = { t: g.world.time, px: p.x, py: p.y, at }; return at;
      },
      treeLate() { const s = this.st(), w = s.winter, T0 = s.trees || {}; if (!w) return 0; const due = w.from + WINTER.days; let n = 0; for (const id of ['NW', 'NE', 'SE', 'SW']) { const t = T0[id]; if (!(t && (t.grown || t.day + TREE.grow <= due))) n++; } return n; },   // v0.10.79 倒數中：四角有幾角的長明株趕不上這一回的立冬（沒種、或種得太晚）
      treePlanted() { const T0 = this.st().trees || {}; let n = 0; for (const id in T0) if (T0[id]) n++; return n; },   // v0.10.79 種下了幾株（長成的、還在長的都算）
      applyTrees() { const k = this.sun(), d = DB['株']; if (!d) return; d.light = U.r4(TREE.night + (TREE.day - TREE.night) * k); d.lightCol = TREE.col.map((c, i) => Math.round(TREE.moon[i] + (c - TREE.moon[i]) * k)); },   // 地上白天照七格、天光色；入夜兩格半、月色
      treeTick() {
        const s = this.st(), T0 = s.trees || {}, p = g.player;
        for (const id of Object.keys(T0)) {
          const t = T0[id]; if (!t || t.grown) continue;
          if (this.back.get(t.x, t.y) !== '華') { delete T0[id]; continue; }   // 被摘了、被蓋了
          if (g.day() - t.day < TREE.grow) continue;
          t.grown = g.day(); this.back.set(t.x, t.y, '株');
          g.fx.push({ type: 'float', x: t.x, y: t.y - 0.6, text: tn('長明株'), color: '#e6eef6', t: 0, dur: 1.6 }); if (root.SFX && SFX.learn) SFX.learn();
          const n = this.treeCount(), nZh = ['', '一', '兩', '三', '四'][n] || String(n), nEn = ['', 'first', 'second', 'third', 'fourth'][n] || String(n);
          g.toast(T_('長明株', 'An ever-bright tree', '長明株'), T_(this.cornerName(id) + '的若華長穿了紙，長成一株長明株：一道淡淡的天光從上頭漏下來。地上白天它就亮，入夜它就暗。' + (n >= 4 ? '四角都有長明株了。' : '這是第' + nZh + '株；四角各種得一株。'), 'The Ruo flower ' + this.cornerName(id) + ' has grown up through the paper into an ever-bright tree: a faint shaft of daylight leaks down from above. It shines while it is day above and dims at night. ' + (n >= 4 ? 'All four corners have one now.' : 'This is the ' + nEn + '; one can grow at each of the four corners.'), this.cornerName(id) + 'の若華が紙を突き抜け、長明株になった。淡い天の光が上から漏れてくる。表が昼なら明るく、夜は暗い。' + (n >= 4 ? '四隅すべてに長明株がそろった。' : 'これで' + n + '株目。四隅に一株ずつ植えられる。')), 10000, { k: 'event', seal: '株' });
        }
        const y = s.yeming;   // 噎鳴託的：替他在長明株底下看一次白天
        if (y && JOBS[y.job || 0] === 'sky' && !y.saw) {
          const at = Object.keys(T0).map(id => T0[id]).find(t => t && t.grown && Math.hypot(p.x - t.x, p.y - t.y) <= TREE.see);
          if (at && this.sun() > 0.5) { y.saw = g.day(); g.toast(T_('天光', 'Daylight', '天の光'), T_('你站在長明株底下抬起頭：光是從很高的地方漏下來的，淡淡的，是白天的顏色。記下來，回去說給噎鳴聽。', 'You stand under the ever-bright tree and look up: the light leaks down from somewhere very high, faint, the colour of day. Remember it, and go back and tell Yeming.', '長明株の下で顔を上げる。光はずっと高いところから漏れてきて、淡く、昼の色をしている。覚えておいて、噎鳴に話して聞かせよう。'), 10000, { k: 'event', seal: '光' }); }
          else if (at && y.nightSay !== g.day()) { y.nightSay = g.day(); g.message(T_('株頂是暗的：地上這會兒是夜裡。白天再來替噎鳴看。', 'The top of the tree is dark: up above it is night now. Come back by day to look for Yeming.', '株の上は暗い。表はいま夜だ。昼にまた来て、噎鳴の代わりに見よう。')); }
        }
      },
      lookTree() {   // 面向長明株按 E
        g.message(this.sun() > 0.5 ? T_('天光從株頂漏下來，淡淡的，是白天的顏色。地上這會兒是白天。', 'Daylight leaks down from the top of the tree, faint, the colour of day. Up above it is daytime now.', '株の上から天の光が漏れてくる。淡い、昼の色だ。表はいま昼。') : T_('株頂是暗的：地上這會兒是夜裡。', 'The top of the tree is dark: up above it is night now.', '株の上は暗い。表はいま夜だ。'));
        this.treeTick();
      },
      askCrack() {
        if (root.CH2_HUNDUN && root.CH2_HUNDUN.askCrack(this, g)) return;   // v0.10.60 渾敦還在囟裡：地縫這一面順著總繩滑過去
        const p = g.player, down = !g.under();
        if (this.severed()) { g.message(down ? T_('縫邊的地維斷了，縫底黑沉沉的，下不去。到你點亮過的若木旁按 E，順著根下去。', 'The cord at the rift is cut; the bottom of the rift is pitch dark and there is no way down. Go to a Ruomu you lit and press E beside it to climb down its roots.', '裂け目の地維は切れて、底は真っ暗、下りられない。灯した若木のそばで E を押し、根を伝って下りよう。') : T_('縫邊的地維斷了：縫裡漏著天光，可是爬不上去。若木的根通到地上：在根下面向「根」按 E。', 'The cord at the rift is cut: daylight leaks through, but there is no climbing up. The Ruomu roots reach the surface: under a root, face the root and press E.', '裂け目の地維は切れた。天の光は漏れてくるが、上れない。若木の根は表へ通じている。根の下で「根」に向かって E を押そう。')); return; }   // v0.10.16
        if (!down && this.flipping()) { g.message(T_('四條維都繃得緊緊的，順著地維爬不上去。', 'All four cords are drawn taut; you can’t climb the cord back up.', '四本の維がぴんと張りつめていて、地維を伝って上れない。')); return; }   // v0.10.14
        if (down && !p.key2) { g.message(T_('地縫往紙背去，可是沒有地維，下不去。', 'The rift leads to the back of the paper, but without the cord of the earth you cannot go down.', '地の裂け目は紙の裏へ通じているが、地維がなくては下りられない。')); return; }
        if (g.inBossFight && g.inBossFight()) { g.message(T_('正打著，顧不上地縫。', 'You’re in a fight; the rift will have to wait.', '戦っている最中に、裂け目どころではない。')); return; }
        const title = down ? T_('天柱下 · 地縫', 'Beneath the Pillar · the rift', '天柱の下 · 地の裂け目') : T_('幽都 · 地縫', 'Youdu · the rift', '幽都 · 地の裂け目');
        const say = down ? T_('柱腳裂開一道縫，往紙的背面去，另一截地維垂在縫裡。順著它下去？', 'The foot of the pillar has split open, leading to the back of the paper, and the other length of the cord of the earth hangs down into it. Climb down it?', '柱の根もとが裂けて紙の裏へと続き、もう一本の地維がその中に垂れている。それを伝って下りるか？')
          : T_('縫裡漏著天光。順著地維爬回地上？', 'Daylight leaks through the rift. Climb the cord of the earth back up?', '裂け目から天の光が漏れている。地維を伝って表へ戻るか？');
        const arm = down ? T_('再按一次：身上的都帶著，房子、田照舊，順著地維爬上來就回到這裡。', 'Press again: you take everything you carry; your house and fields stay as they are; climb the cord back up and you return here.', 'もう一度押す：身につけたものはみな持っていく。家や田はそのまま。地維を伝って上れば、ここに戻る。')
          : T_('再按一次：身上的都帶著，紙背的東西照舊，順著地維下來就回到這裡。', 'Press again: you take everything you carry; what is on the back stays as it is; climb the cord back down and you return here.', 'もう一度押す：身につけたものはみな持っていく。紙の裏のものはそのまま。地維を伝って下りれば、ここに戻る。');
        const go = down ? T_('順著地維下去', 'Climb down the cord', '地維を伝って下りる') : T_('順著地維上去', 'Climb up the cord', '地維を伝って上る');
        const no = T_('先不', 'Not now', 'やめておく');
        if (root.CH2_AUDIO && root.SFX && root.SFX.ctx && !root.SFX.muted) root.CH2_AUDIO.get(!down).catch(() => {});   // 先把過場的聲音合好（約半息），按下去時就有
        const join = !down && this.canJoin(), tieNW = !down && this.canTieNW();   // v0.10.39 西北最先繫；四條都繫上了，后土才拉總繩
        const wl = join ? this.winterLeft() : null, wTxt = wl === null ? (this.ttHold() ? T_('四條都繫上了，斗柄卻卡著：大幽塊尖的饕餮還在，斃了牠才起倒數。', 'All four are tied, but the Dipper’s handle is stuck: the taotie at the tip of Dayou still lives, and the countdown starts only once it is slain.', '四本とも結ばれたが、斗柄が引っかかっている。大幽の先の饕餮がまだいて、倒してはじめて立冬への数えが始まる。') : T_('四條都繫上了。立冬那天，后土在這裡拉總繩。', 'All four are tied. On the Start of Winter, Houtu will draw the headrope here.', '四本とも結ばれた。立冬の日に、后土がここで総綱を引く。')) : T_('四條都繫上了。立冬那天，后土在這裡拉總繩（' + (wl === 1 ? '斗柄再一格回到西北' : '斗柄還有' + NUMZH[wl] + '格') + '）。', 'All four are tied. On the Start of Winter, Houtu will draw the headrope here (' + (wl === 1 ? 'one more notch of the Dipper’s handle' : NOTCH_EN(wl) + ' of the Dipper’s handle to go') + ').', '四本とも結ばれた。立冬の日に、后土がここで総綱を引く（' + (wl === 1 ? '斗柄はあと一目盛り' : '斗柄はあと' + wl + '目盛り') + '）。');   // v0.10.45 不再問「讓后土拉總繩」：立冬那天他自己拉
        g.talk(title, join ? [say, wTxt] : tieNW ? [say, T_('手上這截地維，跟縫裡垂著的那一截原本是一條：西北蹏通。', 'The cord in your hand and the length hanging in the rift were once one cord: Passing Hooves, northwest.', '手のこの地維と、裂け目に垂れているひと筋は、もとは一本だった。北西の蹏通だ。')] : [say], [{ label: go, fn: () => g.talk(title, [say, '<b style="color:#b4392a">' + arm + '</b>'], [{ label: go, fn: () => this.cross(down ? 'back' : 'front') }, { label: no }], { obj: g.facing() }) }].concat(tieNW ? [{ label: T_('把手上那截地維繫在縫邊', 'Tie the cord in your hand to the rift', '手の地維を裂け目に結ぶ'), fn: () => this.askTieNW() }] : [], !down && root.CH2_WAY && root.CH2_WAY.nodes(this).length > 1 ? [{ label: T_('順著繩滑過去', 'Slide along the rope', '縄を伝って滑る'), fn: () => root.CH2_WAY.openNet(this, g, 'NW') }] : [], [{ label: no }]), { obj: g.facing() });   // v0.10.93 巡檢：「再按一次」那一問也貼著地縫（原本置中）   // v0.10.52 網目
      },
      // ---------- v0.10.14 西北之維與反轉（〈一百六十四〉三、八；〈一百六十七〉） ----------
      flipping() { const f = this.st().flip; return !!(f && !f.done); },
      canJoin() { const s = this.st(), kn = s.knots || {}; return !!s.nw && !s.flip && !s.end && ['NE', 'SW', 'SE'].every(id => kn[id]); },   // v0.10.39 四條都繫上了（西北最先）：后土拉總繩
      canTieNW() { const s = this.st(); return !s.nw && !s.flip && !s.end && this.mode !== 'first'; },   // v0.10.48 自查：網頁版（只到第一條若木的根）不繫西北——繫了會說三點鐘那頭有東西醒了，網頁版卻沒有   // v0.10.39 使用者定（〈一百九十〉）：西北蹏通最先繫，用的就是手上那截地維
      nwKnot() {   // 西北蹏通當成一個結看（給帶路、下一步、指路用）：在地縫正中那一格
        const o = this.riftO(), B = this.back; if (!o) return null; let gt = null, bd = Infinity; for (const t of (B && B.gates) || []) { const d = Math.hypot(t.x - o.x, t.y - o.y); if (d < bd) { bd = d; gt = t; } }
        return { id: 'NW', x: o.x, y: o.y + 1, sx: 1, sy: -1, name: '蹏通', en: 'Passing Hooves', ja: '蹏通', dir: '西北', enDir: 'northwest', jaDir: '北西', hemp: 0, gate: gt, rift: true };
      },
      plateName(z) { const P = PLATES[z]; return P ? T_(P.zh, P.en, P.ja) : ''; },   // v0.10.46 三塊的名字
      plateNameAt(x, y) { return this.back ? this.plateName(this.back.plateAt(x, y)) : ''; },
      plateTick(dt) {   // v0.10.46 頭一回走進一塊紙，打出那一塊的名字（記在 s.plates）
        this.plateT = (this.plateT || 0) - dt; if (this.plateT > 0) return; this.plateT = 0.5;
        if (!this.back || g.paused || g.talking || (root.CH2_CUT && CH2_CUT.on) || (root.CH2_END && CH2_END.on)) return;
        if (g.world.time < (this.arriveT === undefined ? -1e9 : this.arriveT) + 4) return;   // 剛下來：先讓「幽都」那一張提示看一會兒
        const p = g.player, z = this.back.plateAt(p.x, p.y), P = PLATES[z], s = this.st(); if (!P) return;
        const seen = s.plates || (s.plates = {}); if (seen[z]) return; seen[z] = g.day();
        g.toast(T_(P.zh, P.en, P.ja), T_(P.d[0], P.d[1], P.d[2]), 10000, { k: 'meet' });
      },
      plateOpen(k) {   // 這一角走得到嗎：第一塊（地縫那一塊）一直走得到；別塊要那一塊的關開了（打完把關的老怪，下一版）
        const B = this.back; if (!B || !k) return false; const z = B.plateAt(k.x, k.y); if (z === 0) return true;
        const o = this.st().open || {}; return z === 2 ? !!o['0-2'] : !!(o['0-2'] && o['2-1']);
      },
      askTieNW() {
        const title = T_('西北蹏通之維', 'The cord of Passing Hooves', '北西の蹏通の維'), no = { label: T_('先不', 'Not now', 'やめておく') };
        const say = [T_('〈天文訓〉：「西北為蹏通之維。」斗柄指到這一條，是立冬。縫裡垂著、你順著下來的這一截，就是它；你手上那截，是斃了共工得的另一截。', '“The northwest is the cord of Passing Hooves” (Tianwen). When the Dipper’s handle points to it, winter begins. The length hanging in the rift, the one you climbed down, is that cord; the length in your hand, won from Gonggong, is its other half.', '〈天文訓〉「西北を蹏通の維となす」。斗柄がこれを指せば立冬だ。裂け目に垂れていて伝って下りてきたこの一本がそれで、手の一節は共工を倒して得たもう半分だ。'),
          T_('把兩截在縫邊接起來、打一個結，這一塊紙就繃住了。繫好了照樣順著它上下。', 'Join the two at the edge of the rift and tie a knot, and this plate of the paper holds taut. Once tied, you can still climb up and down it.', '二つを裂け目の縁でつないで結べば、この一枚の紙が張る。結んでも、これまでどおり伝って上り下りできる。')];
        g.talk(title, say, [{ label: T_('繫上', 'Tie it', '結ぶ'), fn: () => this.tieNW() }, no], { obj: g.facing() });
      },
      tieNW() {
        const s = this.st(), p = g.player; if (!this.canTieNW() || !g.under()) return false;
        s.nw = g.day(); this.addTrust(TRUST.knot); if (g.addCourage) g.addCourage(30, 'kill');   // 跟繫一角一樣：交情 +3、膽氣 +30
        if (g.renderer) g.renderer.shake = 0.35; if (root.SFX && SFX.fuse) SFX.fuse();
        g.toast(T_('西北蹏通之維', 'Passing Hooves, northwest', '北西の蹏通の維'), T_('你把手上那截地維跟縫裡垂著的那一截接起來，在縫邊打了一個結。腳下這一塊紙繃緊了，遠處傳來骨頭擠著骨頭的聲音——朝三點鐘、靠圓心的那頭，有東西醒了。', 'You join the cord in your hand to the length hanging in the rift and tie a knot at its edge. The plate of paper under your feet draws taut, and far off comes the sound of bone grinding on bone: toward three o’clock, at the tip near the centre, something has woken.', '手の地維を裂け目に垂れたひと筋につなぎ、縁で結び目を作った。足もとの紙がぴんと張り、遠くで骨と骨がきしむ音がした。三時の方角、中心寄りの先で、何かが目を覚ました。'), 12000, { k: 'event', at: g.facing(), seal: '維' });
        const k = this.nwKnot(); if (root.CH2_GUIDE && root.CH2_GUIDE.onTied && k) root.CH2_GUIDE.onTied(this, g, k);
        g.barSig = ''; if (g.save) g.save(); return true;
      },
      poolAt() { const a = this.back && this.back.anchor; return a ? [a[0] + POOL[0], a[1] + POOL[1]] : null; },   // v0.10.42 縫邊那一窪黑水的中心（D 指給你看）
      lairOf(z) { const B = this.back; return B && B.P && B.P.lairs[z] ? { x: B.P.lairs[z][0], y: B.P.lairs[z][1] } : null; },   // 第 z 塊的塊尖：老怪的窩（大廳）
      gateOpenAt(x, y) { const B = this.back, o = this.st().open || {}; for (const t of (B && B.P && B.P.gates) || []) if (Math.abs(x - t.x) <= 3 && Math.abs(y - t.y) <= 3) return !!o[t.a + '-' + t.b]; return false; },   // v0.10.40 這一格的關開了沒（s.open 的鍵是「塊-塊」）
      openGate(key, quiet) {   // v0.10.40 開關：記在 s.open，那一道關的骨變成坦（已經畫出來的那幾格也換掉）
        const s = this.st(); s.open = s.open || {}; if (s.open[key]) return false; s.open[key] = g.day();
        const B = this.back, t = B && B.P && B.P.gates.find(o => o.a + '-' + o.b === key);
        if (t) for (let y = t.y - 3; y <= t.y + 3; y++) for (let x = t.x - 3; x <= t.x + 3; x++) if (B.shapeAt(x, y) === 'gate' && B.get(x, y) !== '坦') B.set(x, y, '坦');
        if (!quiet) { const to = key === '0-2' ? T_('東北的玄丘', 'Xuanqiu in the northeast', '北東の玄丘') : T_('東南、西南的大幽', 'Dayou in the southeast and southwest', '南東・南西の大幽');
          g.toast(T_('關開了', 'A gate opens', '関が開いた'), T_('骨縫裡卡著的關鬆開了：往' + to + '的路通了。' + (t ? this.whereText(t.x, t.y) + '。' : ''), 'The gate jammed in the bone seam has loosened: the way to ' + to + ' is open.' + (t ? ' ' + this.whereText(t.x, t.y) + '.' : ''), '骨の縫い目に挟まっていた関が緩んだ：' + to + 'への道が通じた。' + (t ? this.whereText(t.x, t.y) + '。' : '')), 12000, { k: 'event', seal: '關' }); }
        g.barSig = ''; return true;
      },
      hatOut() { return g.under() && this.hatOutT > 0; },   // v0.10.40 窮奇撲首：燈帽滅著（game.js 的 hatLight() 問這裡）
      fightKind() {   // v0.10.58 戰鬥音樂（game.js 的 fightKind() 問這裡）：翻紙時跟后土那一場放 gong；紙背的三凶醒著、命條亮著放 boss
        if (!g.under() || this.ending) return '';   // v0.10.78 演結局時不算在打（原本翻紙的狀態要到換場才收，戰鬥音樂一直墊在結局底下）
        const f = this.st().flip; if (f && !f.done) return 'gong';
        return root.CH2_XIONG && root.CH2_XIONG.bossBar(this, g) ? 'boss' : '';
      },
      fightNow() {   // v0.10.80（檢查報告③）game.js 的 changeDiff() 問這裡：紙在翻（守紙、渾敦、鑿完還沒結）回 'flip'；四凶醒著、命條亮著回 'fiend'
        const s = this.st(), f = s.flip; if (f && !f.done && !s.end) return 'flip';
        return root.CH2_XIONG && g.under() && root.CH2_XIONG.bossBar(this, g) ? 'fiend' : '';
      },
      bossBar() {   // v0.10.40 窮奇；v0.10.45 翻紙中是后土的握力
        { const hb = root.CH2_HUNDUN && root.CH2_HUNDUN.bossBar(this, g); if (hb) return hb; }   // v0.10.60 渾敦：鑿開幾竅
        const f = this.st().flip; if (g.under() && f && !f.done && !(root.CH2_HUNDUN && root.CH2_HUNDUN.pending(this))) return { name: T_('后土', 'Houtu', '后土'), hp: f.stag > 0 ? 0 : (f.grip === undefined ? BOUT.grip : f.grip), max: BOUT.grip, cold: 1, note: f.stag > 0 ? T_('鬆手了', 'has let go', '手を離した') : T_('握著總繩', 'gripping the headrope', '総縄を握っている') };
        return root.CH2_XIONG ? root.CH2_XIONG.bossBar(this, g) : null;
      },   // v0.10.40 game.js 的 bossBar() 問這裡
      riftO() { const c = this.crack(); return c ? { x: c[0] + 1, y: c[1] } : null; },   // 總繩繫在地縫正中那一格
      strandAt(x, y) {   // 這一格在哪一股繩上（離地縫二到六格的斜線；剪斷的不算）
        const o = this.riftO(), f = this.st().flip; if (!o || !f) return null; const dx = x - o.x, dy = y - o.y;
        if (Math.abs(dx) !== Math.abs(dy) || Math.abs(dx) < 2 || Math.abs(dx) > FLIP.len) return null;
        const k = STRANDS.find(a => a[1] === Math.sign(dx) && a[2] === Math.sign(dy)); return k && !(f.cut || {})[k[0]] ? k[0] : null;
      },
      strandName(k) { if (k === 'NW') return T_('西北蹏通', 'Passing Hooves (northwest)', '北西の蹏通'); const K = KNOTS.find(o => o.id === k); return T_(K.dir + K.name, K.en + ' (' + K.enDir + ')', K.jaDir + 'の' + K.ja); },
      allTied() { const s = this.st(), kn = s.knots || {}; return !!s.nw && ['NE', 'SW', 'SE'].every(id => kn[id]); },   // v0.10.45 四條都繫上了（翻紙中剪了的不算）
      ttHold() { const s = this.st(), XI = root.CH2_XIONG; return this.mode !== 'first' && this.allTied() && !s.winter && !s.flip && !s.end && !!(XI && XI.slain) && !XI.slain(this, 'tt'); },   // v0.10.74（使用者選甲，DAILY〈二百二十八〉）四條都繫上了、饕餮還在：斗柄卡著，不起倒數
      winterLeft() { const w = this.st().winter; return w ? Math.max(0, WINTER.days - (g.day() - w.from)) : null; },   // v0.10.45 還有幾天立冬（沒在倒數回 null）
      winterTick(dt) {   // v0.10.45 立冬倒數（使用者定：「最後一戰強制開始（倒數三天）」）：四條繫齊就開始，一天斗柄往西北轉一格；到了立冬，不管人在哪裡，都被拉回天柱下，后土拉總繩
        this.winterT = (this.winterT || 0) - dt; if (this.winterT > 0) return; this.winterT = 1;
        if (this.mode === 'first' || !this.back || this.noWinter) return;
        const s = this.st(), p = g.player; if (s.flip || s.end || !this.allTied()) return;
        if (this.ttHold()) {   // v0.10.74 饕餮還在：斗柄卡住，倒數等牠斃了才起（之前就在倒數的存檔照舊倒數）
          if (!s.ttHeld) { s.ttHeld = g.day(); g.toast(T_('斗柄', 'The Dipper', '斗柄'), T_('四條維都繫上了，斗柄卻卡著不動：往圓心那頭有東西咬著。大幽塊尖的饕餮斃了，斗柄才往西北轉，三格回到西北。', 'All four cords are tied, yet the Dipper’s handle is stuck fast: something toward the centre has its teeth in it. Only once the taotie at the tip of Dayou is slain will the handle turn northwest, three notches back to the northwest.', '四本の維はすべて結ばれたのに、斗柄は引っかかって動かない。中心のほうで何かが噛みついている。大幽の先の饕餮を倒してはじめて斗柄は北西へ回り、三目盛りで北西に戻る。'), 9000, { k: 'event', seal: '斗' }); }
          return;
        }
        if (!s.winter) { s.winter = { from: g.day(), said: WINTER.days };   // 這一天就是第一天（之前四條就繫齊的存檔，從讀檔那天算）
          if (this.treeLate()) g.toast(T_('長明株', 'Ever-bright trees', '長明株'), T_('斗柄還有三格回到西北，一天一格；長明株卻要三日才長成：四角還沒種齊的，今天就得種下，明天再種就趕不上了。', 'Three notches until the Dipper’s handle is back at the northwest, one a day, and an ever-bright tree takes three days to grow: any corner still without one must be planted today; tomorrow will be too late.', '斗柄が北西に戻るまであと三目盛り、一日一目盛り。長明株は育つのに三日かかる。四隅でまだ植えていないところは今日のうちに植えること。明日では間に合わない。'), 9000);   // v0.10.79（總檢查）倒數跟長成一樣三天：只有頭一天種得趕上
        }
        const left = this.winterLeft();
        if (left > 0) {
          if (s.winter.said !== left) { s.winter.said = left;
            g.toast(T_('斗柄', 'The Dipper’s handle', '斗柄'), left === 1 ? T_('斗柄又往西北轉了一格，再一格就回到西北：立冬，天柱斷的那一天。', 'The Dipper’s handle turns another notch northwest; one more and it is back at the northwest: the Start of Winter, the day the Pillar broke.', '斗柄がまた一目盛り北西へ回った。あと一目盛りで北西に戻る――立冬、天柱が折れた日だ。') : T_('斗柄又往西北轉了一格。還有' + NUMZH[left] + '格回到西北。', 'The Dipper’s handle turns another notch northwest. ' + CAP(NOTCH_EN(left)) + ' to the northwest.', '斗柄がまた一目盛り北西へ回った。北西まであと' + left + '目盛り。'), 9000, { k: 'event', seal: '斗' }); }
          return;
        }
        if (g.paused || g.talking || p.dead || (root.CH2_CUT && CH2_CUT.on) || (root.CH2_END && CH2_END.on) || this.ending || (p.fight && !p.fight.away) || p.trial) return;   // 說話、過場、魔王戰中先等一等（v0.10.48 自查：逍遙掛著沒打完、人已走開的戰事不算，照 climbBlock()；原本立冬會一直等）
        if (p.sailing || p.swimming) { if (!this.winterWait) { this.winterWait = 1; g.message(T_('立冬到了。一上岸，地維就會把你拉下去。', 'The Start of Winter has come. The moment you are ashore, the cord of the earth will pull you down.', '立冬が来た。岸に上がったとたん、地維がお前を引きずり下ろす。')); } return; }
        this.winterWait = 0;
        if (!g.under()) {   // 在地上：順著地維拖下去（演下去的過場；演完 arrive，下一息在紙背開始翻）
          if (!(this.pullT > g.world.time - 10)) { this.pullT = g.world.time; g.toast(T_('立冬', 'The Start of Winter', '立冬'), T_('地上颳起北風。天柱下的地縫一緊，地維把你拖了下去。', 'A north wind rises above. The rift beneath the Pillar draws tight, and the cord of the earth drags you down.', '表に北風が吹きはじめた。天柱の下の裂け目が締まり、地維がお前を引きずり下ろした。'), 9000, { k: 'event', seal: '立冬' }); this.cross('back'); }
          return;
        }
        const o = this.riftO(); if (!o) return;
        if (U.cheb(o.x, o.y, p.x, p.y) > BOUT.near) { const at = this.landing('back'); if (at) { this.switchTo('back', at[0], at[1]); g.toast(T_('立冬', 'The Start of Winter', '立冬'), T_('四股繩一齊繃緊，把你從紙背的另一頭拖回天柱下。', 'All four strands draw taut at once and drag you from the far side of the paper back beneath the Pillar.', '四本の縄がいっせいに張り、紙の裏の向こうから天柱の下へお前を引き戻した。'), 9000, { k: 'event', seal: '立冬' }); } }
        this.startFlip();
      },
      startFlip() {
        const s = this.st(); if (!this.riftO() || !this.canJoin()) return;
        if (s.hundun && s.hundun.done && !s.end) delete s.hundun;   // v0.10.80 新的一回翻紙：上一回鑿完的渾敦紀錄不留（不然 CH2_HUNDUN.pending() 當成還沒結，紙停住）
        if (!s.nw) s.nw = g.day(); s.flip = { p: 0, cut: {}, day: g.day(), trust0: s.trust || 0, knots0: Object.assign({}, s.knots || {}), slack0: Object.assign({}, s.slack || {}), waveT: FLIP.firstWave, grip: BOUT.grip, stag: 0, hits: 0, snapT: BOUT.snap[1] };   // v0.10.45 握力、鬆手、繩繃
        if (root.CH2_END && root.CH2_END.mapClear) root.CH2_END.mapClear();   // v0.10.83 新的一回翻紙：結局的地圖照現在走過的重畫
        delete s.winter;
        this.flipGather(); this.flipTxt = '';
        if (s.named !== 'old' && !s.kinTold) {   // v0.10.44 終局：父子與本名到這一刻才說（叫過他名字的，聽到「你讀到的，都是真的」；沒拼出來的，聽他自己說）
          const read = s.named === 'read'; s.kinTold = g.day(); if (!s.named) { s.named = 'told'; s.namedDay = g.day(); } if (root.CH2_HELP && CH2_HELP.names) CH2_HELP.names(true);
          if (s.named === 'told') this.placeSteleA();   // v0.10.49 補救路（使用者：「試試看給一條補救路」）：上半截斷碑震出來，拼齊了叫他本名也算
          g.toast(T_('后土', 'Houtu', '后土'), read ? T_('「你讀到的，都是真的。」他握住總繩，第一次正眼看你。「我是共工的兒子。父親給我取的名字，叫句龍。」', '“What you read was all true.” He grips the headrope and looks you full in the face for the first time. “I am Gonggong’s son. The name my father gave me is Goulong.”', '「お前が読んだことは、みな本当だ」彼は総縄を握り、初めて真正面からお前を見た。「私は共工の子だ。父がつけた名は、句龍という」')
            : T_('「我是后土。共工的兒子。」他握住總繩，第一次正眼看你。「土正是官名。父親給我取的名字，叫句龍。」', '“I am Houtu. Gonggong’s son.” He grips the headrope and looks you full in the face for the first time. “Tuzheng is an office. The name my father gave me is Goulong.”', '「私は后土。共工の子だ」彼は総縄を握り、初めて真正面からお前を見た。「土正は官の名だ。父がつけた名は、句龍という」'), 12000, { k: 'event', seal: '后土' });
        }
        if (g.renderer) g.renderer.shake = 0.5; if (root.SFX && SFX.fuse) SFX.fuse();
        g.toast(T_('綱舉目張', 'Lift the headrope', '綱挙がれば目張る'), T_('四條維的繩頭都收到后土手裡。他走到地縫下，握住總繩。王逸注〈天問〉：「維，綱也。」《呂氏春秋·用民》：「壹引其紀，萬目皆起，壹引其綱，萬目皆張。」他一拉，紙開始翻。', 'The ends of all four cords have gathered in Houtu’s hands. He walks to the foot of the rift and grips the headrope. Wang Yi’s note on the Tianwen: “The cords are the headrope.” The Lüshi Chunqiu: “Pull the guide-line once and all the meshes rise; pull the headrope once and all the meshes open.” He pulls, and the paper begins to turn over.', '四本の維の端がみな后土の手に集まった。彼は裂け目の下へ歩み寄り、総縄を握る。王逸の〈天問〉注「維は綱なり」。《呂氏春秋·用民》「壹たび其の紀を引けば、万目皆起こり、壹たび其の綱を引けば、万目皆張る」。彼がひと引きすると、紙がめくれはじめた。'), 14000, { k: 'event', seal: '綱' });
        g.toast(T_('守紙', 'Hold the paper', '紙を守る'), T_('打：拿著兵器面向后土按 E，打光他的握力，他會鬆手幾息：紙停住、繩不繃，這時才聽得進話。剪：拿刀或劍面向一股繩按 E，翻得慢四分之一，可是那一角的結會鬆開，后土也看在眼裡。頂：面向地縫按住 E，翻得慢一半，一直掉力。四股繩隔一陣就一齊繃緊：先發紅，別站在繩上。說：趁他鬆手，跟他說話。土伯會一波一波來攔。不做事，紙就一直翻上去。', 'Strike: weapon in hand, face Houtu and press E; beat down his grip and he lets go for a few seconds: the paper stops, the strands go slack, and only then will he listen. Cut: hold a blade, face a strand and press E; the turning slows by a quarter, but that corner’s knot comes loose, and Houtu sees it. Brace: face the rift and hold E; the turning slows by half while your stamina drains. Every so often all four strands snap taut together: they glow red first, so don’t stand on them. Speak: while he has let go, talk to him. Tubo will come in waves to stop you. Do nothing, and the paper keeps turning.', '打つ：武器を持って后土に向かい E。握る力を打ち尽くせば、彼は数秒手を離す。紙は止まり、縄はゆるむ。そのときだけ話を聞く。切る：刀か剣を持って縄のひと筋に向かい E。めくれが四分の一遅くなるが、その隅の結び目がゆるみ、后土も見ている。支える：裂け目に向かって E を押し続ける。めくれが半分になり、力が減り続ける。ときどき四本の縄がいっせいに張る。先に赤くなるから、縄の上に立つな。話す：彼が手を離したすきに話しかける。土伯が波のように止めに来る。何もしなければ、紙はめくれ続ける。') + (root.CH2_INK ? root.CH2_INK.flipLine(this) : ''), 18000, { k: 'event', seal: '守' });   // v0.10.133 欠著的墨：紙薄了幾處
        if (g.save) g.save();
      },
      flipGather() {   // 后土握總繩、噎鳴在旁邊：都走到地縫下
        const o = this.riftO(), E = this.backEnts, B = this.back; if (!o) return;
        const free = (x, y) => { const d = DB[B.get(x, y)]; return d && d.walk > 0 && B.get(x, y) !== '黑' && !this.onCrack(x, y) && !E.at(x, y) && !(g.player.x === x && g.player.y === y); };
        for (const [type, prefs] of [['后土', [[0, -2], [1, -2], [-1, -2], [0, -3]]], ['噎鳴', [[2, -3], [-2, -3], [1, -3], [-1, -3], [0, -4]]]]) {
          let at = null; for (const [dx, dy] of prefs) if (free(o.x + dx, o.y + dy)) { at = [o.x + dx, o.y + dy]; break; }
          if (!at && g.nearestTile) at = g.nearestTile(o.x, o.y - 2, free, 6); if (!at) continue;
          const e = E.list.find(q => q.type === type); if (e) { e.x = e.rx = at[0]; e.y = e.ry = at[1]; e.fx = 0; e.fy = 1; } else E.add(type, at[0], at[1], { moveT: 2, fx: 0, fy: 1 });
        }
      },
      tiltWant() { const f = this.st().flip; return g.under() && f && !f.done ? FLIP.tilt * f.p : 0; },   /* v0.10.39 紙背左右對調：西北在右上，斜的方向也跟著反過來 */   // game.js 的 tiltTick() 問這裡：翻了幾成，畫面就往西北斜幾分
      flipTick(dt) {
        const s = this.st(), f = s.flip; if (!f || f.done) { this.bracing = false; this.flipBar(); return; }
        if (root.CH2_END && root.CH2_END.prep) root.CH2_END.prep(g);   // v0.10.83 翻紙時在背景裡把結局要用的兩面地圖慢慢畫好
        if (root.CH2_HUNDUN && root.CH2_HUNDUN.flipTick(this, g, dt)) return;   // v0.10.60 渾敦那一段：后土握著繩，翻得慢一半，不剪不頂不攔不繃
        const p = g.player, fc = g.facing ? g.facing() : null, ncut = Object.keys(f.cut || {}).length;
        if (f.grip === undefined) { f.grip = BOUT.grip; f.stag = 0; f.hits = 0; f.snapT = BOUT.snap[1]; }   // v0.10.44 以前就開始翻的存檔
        const stag = f.stag > 0;
        const brace = !stag && !p.dead && (g.keys.has('KeyE') || g.keys.has('Space')) && !!fc && this.onCrack(fc.x, fc.y) && p.sta > 0;   // 頂：面向地縫按住 E（他鬆手時紙不翻，不必頂）
        if (brace) p.sta = Math.max(0, U.r4(p.sta - FLIP.braceSta * dt));
        this.bracing = brace;
        if (stag) { f.stag = Math.max(0, U.r4(f.stag - dt)); if (!f.stag) { f.grip = BOUT.grip; f.hits = 0; f.snapT = BOUT.snap[0]; g.message(T_('后土又握緊了總繩。紙又翻了起來。', 'Houtu grips the headrope again. The paper starts to turn again.', '后土がまた総縄を握りしめた。紙がまた翻りはじめる。')); } }   // v0.10.45 鬆手：紙不翻、繩不繃
        else {
          f.grip = Math.min(BOUT.grip, U.r4(f.grip + BOUT.regen * dt));   // 不打，握力慢慢回來
          f.p = Math.min(1, U.r4(f.p + Math.max(0, 1 - FLIP.cutK * ncut) * (brace ? FLIP.braceK : 1) * (root.CH2_KIN ? root.CH2_KIN.propK(this) : 1) * (root.CH2_INK ? root.CH2_INK.flipK(this) : 1) / FLIP.secs * dt));   // v0.10.18 地縫旁的撐；v0.10.133 欠著的墨每筆快半成
          this.snapTick(dt);
        }
        f.waveT = U.r4((f.waveT || 0) - dt); if (f.waveT <= 0) { f.waveT = U.r4(FLIP.wave[0] + Math.random() * (FLIP.wave[1] - FLIP.wave[0])); this.flipWave(); }
        if (f.p >= 1) { this.flipOver('fan'); return; }
        this.flipBar();
      },
      onStrand(x, y) {   // v0.10.45 這一格在不在一股沒剪斷的繩上（從地縫斜出去十四格內，跟畫出來的繩一樣長）
        const o = this.riftO(), f = this.st().flip; if (!o || !f) return null; const dx = x - o.x, dy = y - o.y;
        if (!dx || Math.abs(dx) !== Math.abs(dy) || Math.abs(dx) > BOUT.reach) return null;
        const k = STRANDS.find(a => a[1] === Math.sign(dx) && a[2] === Math.sign(dy)); return k && !(f.cut || {})[k[0]] ? k[0] : null;
      },
      snapWarn() { const f = this.st().flip; return !!(f && !f.done && !(f.stag > 0) && f.snapT <= BOUT.warn); },   // 繩發紅了（畫面問這裡）
      snapTick(dt) {   // v0.10.45 四股繩一齊繃：先紅一息六，繃的那一下站在繩上的挨打、被甩開
        const s = this.st(), f = s.flip, p = g.player; if (f.snapT === undefined) f.snapT = BOUT.snap[1];
        const was = f.snapT; f.snapT = U.r4(f.snapT - dt);
        if (was > BOUT.warn && f.snapT <= BOUT.warn && !f.snapSaid) { f.snapSaid = 1; g.message(T_('四股繩發紅了：要繃了，別站在繩上。', 'All four strands are glowing red: they are about to snap taut. Get off them.', '四本の縄が赤くなった。張るぞ、縄の上に立つな。')); }
        if (f.snapT > 0) return;
        f.snapT = U.r4(BOUT.snap[0] + Math.random() * (BOUT.snap[1] - BOUT.snap[0])); this.snapAt = g.animT || 0;   // v0.10.48 自查：畫的時候比的是 render 的動畫鐘（g.animT），原本記成遊戲鐘，繃過一次以後繩一直畫成白色、紅色預警再也輪不到
        if (g.renderer) g.renderer.shake = Math.max(g.renderer.shake || 0, 0.35); if (root.SFX && SFX.ram) SFX.ram();
        const k = p.dead ? null : this.onStrand(p.x, p.y); if (!k) return false;
        const d = g.hurt(BOUT.snapDmg, '力', { name: T_('總繩', 'the headrope', '総縄') }); p.hurtT = 6; if (g.armorHit) g.armorHit();
        const S = STRANDS.find(a => a[0] === k), ok = (x, y) => { const q = DB[this.back.get(x, y)]; return !!q && q.walk > 0 && q.kind !== 'water' && this.back.get(x, y) !== '黑' && !this.onCrack(x, y) && !this.backEnts.at(x, y); };
        let to = null; for (const [ux, uy] of [[S[1], -S[2]], [-S[1], S[2]]]) { for (let n = BOUT.push; n >= 1 && !to; n--) if (ok(p.x + ux * n, p.y + uy * n)) to = [p.x + ux * n, p.y + uy * n]; if (to) break; }   // 往繩的兩側甩
        if (to) { p.x = p.rx = to[0]; p.y = p.ry = to[1]; p.moveT = 0; }
        g.message(T_('四股繩一齊繃緊，抽在你身上' + (to ? '，把你甩了出去' : '') + '（命 −' + g.shown('hurt', d) + '）。', 'All four strands snap taut and lash you' + (to ? ', flinging you aside' : '') + ' (HP −' + g.shown('hurt', d) + ').', '四本の縄がいっせいに張り、お前を打った' + (to ? '。弾き飛ばされた' : '') + '（命 −' + g.shown('hurt', d) + '）。'));
        return true;
      },
      boutHit(e) {   // v0.10.45 打后土：扣握力；打光了他鬆手八息；每打四下他反手一推。回給 game.js 要說的話（空字串是這一下沒出手）
        const s = this.st(), f = s.flip, p = g.player; if (!f || f.done) return '';
        if (f.stag > 0) return T_('他已經鬆手了。趁現在跟他說話，或去剪繩。', 'He has already let go. Talk to him now, or go and cut a strand.', 'もう手を離している。今のうちに話しかけるか、縄を切りに行け。');
        if (p.atkT > 0 || (g.afraid && g.afraid())) return '';
        const base = g.heldDmg ? g.heldDmg() : 0;
        if (!base) return T_('徒手搆不動他握繩的手。拿著兵器才打得鬆。', 'Bare hands won’t loosen the grip on the rope. You need a weapon.', '素手では縄を握る手はゆるまない。武器が要る。');
        if (p.sta < 1) return T_('力有未逮，且歇一歇。', 'Your strength falls short; rest a while.', '力が足りない。ひと休みしよう。');
        p.atkT = 0.45; p.sta = Math.max(0, U.r4(p.sta - (g.workDrain ? g.workDrain() : 1))); if (g.wearTool) g.wearTool(); if (root.SFX && SFX.write) SFX.write(); if (g.renderer) g.renderer.shake = 0.18;
        const dmg = U.r4(base * (g.dmgMult ? g.dmgMult() : 1)); f.grip = Math.max(0, U.r4(f.grip - dmg)); f.hits = (f.hits || 0) + 1;
        g.fx.push({ type: 'float', x: e.x, y: e.y, text: '−' + Math.round(dmg), color: G.INK.red, t: 0, dur: 0.7 });
        if (f.grip <= 0) {
          f.stag = BOUT.stag; f.hits = 0; if (g.renderer) g.renderer.shake = 0.4; if (root.SFX && SFX.ram) SFX.ram();
          g.fx.push({ type: 'float', x: e.x, y: e.y - 0.8, text: T_('鬆', 'lets go', '離す'), color: '#e8c27a', t: 0, dur: 1.6 });
          if (!f.stagN) { f.stagN = 1; return T_('后土的手一鬆，總繩滑出半尺，紙停住了。趁他鬆手（' + BOUT.stag + ' 息），跟他說話；或去剪繩。', 'Houtu’s hands give way; the headrope slides out half a foot and the paper stops. While he has let go (' + BOUT.stag + ' seconds), talk to him, or go and cut a strand.', '后土の手がゆるみ、総縄が半尺すべり出て、紙が止まった。手を離しているうちに（' + BOUT.stag + ' 秒）話しかけるか、縄を切りに行け。'); }
          f.stagN++; return T_('后土的手又鬆了。紙停住了（' + BOUT.stag + ' 息）。', 'Houtu’s hands give way again. The paper stops (' + BOUT.stag + ' seconds).', '后土の手がまたゆるんだ。紙が止まった（' + BOUT.stag + ' 秒）。');
        }
        if (f.hits % BOUT.shove === 0) {   // 反手一推：退兩格、命 −10
          const ux = Math.sign(p.x - e.x), uy = Math.sign(p.y - e.y), ok = (x, y) => { const q = DB[this.back.get(x, y)]; return !!q && q.walk > 0 && q.kind !== 'water' && this.back.get(x, y) !== '黑' && !this.onCrack(x, y) && !this.backEnts.at(x, y); };
          let to = null; for (let n = 2; n >= 1 && !to; n--) if ((ux || uy) && ok(p.x + ux * n, p.y + uy * n)) to = [p.x + ux * n, p.y + uy * n];
          if (to) { p.x = p.rx = to[0]; p.y = p.ry = to[1]; p.moveT = 0; }
          g.hit(e, BOUT.shoveDmg); return T_('后土反手一推' + (to ? '，你退了兩步' : '') + '。他的手還握著繩（握力 ' + Math.ceil(f.grip) + '／' + BOUT.grip + '）。', 'Houtu shoves you back with one hand' + (to ? '; you stagger two steps' : '') + '. His other hand still grips the rope (grip ' + Math.ceil(f.grip) + '/' + BOUT.grip + ').', '后土が片手でお前を突き飛ばした' + (to ? '。二歩よろめいた' : '') + '。もう片方の手はまだ縄を握っている（握る力 ' + Math.ceil(f.grip) + '／' + BOUT.grip + '）。');
        }
        return T_('打在后土握繩的手上（握力 ' + Math.ceil(f.grip) + '／' + BOUT.grip + '）。', 'You strike Houtu’s hands on the rope (grip ' + Math.ceil(f.grip) + '/' + BOUT.grip + ').', '縄を握る后土の手を打った（握る力 ' + Math.ceil(f.grip) + '／' + BOUT.grip + '）。');
      },
      braceHint() { const now = g.world.time; if (now < (this.braceSaid || -1e9) + 6) return; this.braceSaid = now; g.message(T_('按住 E 頂住地縫：紙翻得慢一半，力一直掉。', 'Hold E to brace against the rift: the turning slows by half while your stamina drains.', 'E を押し続けて裂け目を支える：めくれが半分になり、力が減り続ける。')); },
      flipWave() {   // 土伯一波一波來攔（后土的侯伯）
        const E = this.backEnts, o = this.riftO(), p = g.player; if (!o) return;
        let n = 0; const have = E.list.filter(e => e.type === '土伯' && e.gate === 'flip').length;
        for (let i = 0; i < 40 && n < FLIP.waveN && have + n < FLIP.waveCap; i++) {
          const a = Math.random() * 6.283, r = FLIP.waveR[0] + Math.random() * (FLIP.waveR[1] - FLIP.waveR[0]), x = Math.round(o.x + Math.cos(a) * r), y = Math.round(o.y + Math.sin(a) * r);
          if (!E.canStand('土伯', x, y, true) || E.at(x, y) || U.cheb(x, y, p.x, p.y) < 6) continue;
          E.add('土伯', x, y, { gate: 'flip', post: [o.x, o.y + 2], segs: TUBO.segs, trail: [], fx: 0, fy: 1, moveT: 1 }); n++;
        }
        if (n && !this.st().flip.waveSaid) { this.st().flip.waveSaid = 1; g.message(T_('土伯從黑裡圍過來了：后土的侯伯，來攔你剪繩。', 'Tubo close in from the dark: Houtu’s earls, come to stop you cutting the cords.', '土伯が闇から迫ってきた。后土の侯伯が、縄を切らせまいとやって来る。')); }
      },
      cutStrand(k) {
        if (root.CH2_HUNDUN && root.CH2_HUNDUN.active(this)) { g.message(T_('網已經收了，四股繩都攥在后土手裡。你跟他說好了的——剪不得。', 'The net has closed, and all four strands are gripped in Houtu’s hands. You gave him your word — they are not yours to cut.', '網はもう閉じ、四本の縄はみな后土の手に握られている。彼と約束したのだ——切ってはならない。')); if (root.SFX && SFX.fail) SFX.fail(); return; }   // v0.10.61（使用者：「要擋住」）說動了他、渾敦還在：不能回頭剪繩
        const tl = g.heldTool();
        if (tl !== '刀' && tl !== '劍') { g.message(T_('繩是麻搓的，繃得像鐵；要拿刀或劍才剪得斷。', 'The rope is twisted hemp, drawn taut as iron; you need a saber or a sword in hand to cut it.', '縄は麻を撚ったもの、鉄のように張りつめている。刀か剣を持たなければ切れない。')); if (root.SFX) SFX.fail(); return; }
        const K = KNOTS.find(o => o.id === k), title = T_('剪繩', 'Cut a strand', '縄を切る');
        const say = [T_('剪斷「' + this.strandName(k) + '」這一股？紙會翻得慢一點。', 'Cut the strand of ' + this.strandName(k) + '? The paper will turn more slowly.', '「' + this.strandName(k) + '」のひと筋を切るか？ 紙のめくれが遅くなる。'),
          k === 'NW' ? T_('這一股，就是你在縫邊接起來的那一條地維。', 'This strand is the cord of the earth you joined at the rift.', 'このひと筋は、お前が裂け目の縁でつないだあの地維だ。') : T_('可是' + K.dir + '那一角的結會鬆開，若華暗回去。', 'But the knot in the ' + K.enDir + ' will come loose, and the Ruo flowers will dim again.', 'だが' + K.jaDir + 'の隅の結び目がゆるみ、若華がまた暗くなる。'),
          T_('后土會看在眼裡。', 'Houtu will see it.', '后土はそれを見ている。')];
        g.talk(title, say, [{ label: T_('剪', 'Cut', '切る'), fn: () => this.doCut(k) }, { label: T_('先不', 'Not now', 'やめておく') }], { obj: g.facing() });
      },
      doCut(k) {
        const s = this.st(), f = s.flip; if (!f || f.done || (f.cut || {})[k]) return;
        if (root.CH2_HUNDUN && root.CH2_HUNDUN.active(this)) return;   // v0.10.61 渾敦那一段剪不得（剪繩的說話框開著時才說動他，也一樣）
        f.cut[k] = g.day();
        if (k !== 'NW') { if (s.knots) delete s.knots[k]; if (s.slack) delete s.slack[k]; const K = (this.back.knots || []).find(o => o.id === k); if (K && this.back.get(K.x, K.y) === '結') this.back.set(K.x, K.y, '維'); }
        this.applyKnots();
        s.trust = Math.max(0, U.r4((s.trust || 0) - FLIP.cutTrust)); s.cuts = (s.cuts || 0) + 1;
        if (g.renderer) g.renderer.shake = 0.4; if (!(root.CH2_ROPE && root.CH2_ROPE.snap(k, { cut: true })) && root.SFX && SFX.ram) SFX.ram();   // v0.10.77 刀剪：粗麻繩斷那一聲（ch2/rope.js；刀下去就斷，不等繃緊），沒載到才照舊撞牆那聲
        const o = this.riftO(), p = g.player; g.fx.push({ type: 'float', x: o.x, y: o.y - 0.8, text: T_('斷', 'cut', '断つ'), color: G.INK.red, t: 0, dur: 1.4 }); g.fx.push({ type: 'float', x: p.x, y: p.y - 0.8, text: T_('交情 −', 'Trust −', '交情 −') + FLIP.cutTrust, color: '#8a6a3a', t: 0, dur: 1.3 });
        const n = Object.keys(f.cut).length;
        if (n === 1) g.message(T_('一股斷了。后土的手一沉：「你剪的是哪一股，我知道。」噎鳴在一旁喊：「別剪！」', 'A strand parts. Houtu’s hands sag. “I know which one you cut.” Yeming cries out beside him: “Don’t!”', 'ひと筋が切れた。后土の手が沈む。「どれを切ったか、わかっている」噎鳴がそばで叫ぶ。「切らないで！」'));
        else if (n < 4) g.message(T_('又斷了一股。紙翻得更慢了，后土沒有回頭。', 'Another strand parts. The paper turns more slowly still; Houtu does not look round.', 'またひと筋切れた。紙のめくれはさらに遅くなり、后土は振り返らない。'));
        this.flipTxt = '';
        if (n >= 4) this.flipOver('duan');
      },
      flipTalkHoutu() {   // v0.10.45 說：他鬆手時才聽得進話；要自己讀出他的名字（named 'read'，之前的存檔算 'old'），他自己說出來的不算
        const s = this.st(), f = s.flip, trees = this.treeCount(), t = this.trust(), ttl = T_('后土', 'Houtu', '后土'), ok = { label: T_('知道了', 'I see', 'わかった') };
        if (root.CH2_HUNDUN && root.CH2_HUNDUN.talk(this, g)) return;   // v0.10.60 渾敦還在囟裡：他只叫你順著繩過去
        if (!(f.stag > 0)) { g.talk(ttl, [f.p < 0.3 ? T_('「綱舉目張。這張紙，早就該翻過來了。」他沒有鬆手。', '“Lift the headrope and every mesh opens. This paper should have been turned over long ago.” He does not let go.', '「綱挙がれば目張る。この紙は、とうにめくり返されるべきだった」彼は手を離さない。') : T_('「你攔不住的。」', '“You cannot stop it.”', '「止められはしない」'), T_('他兩手握著總繩，聽不進話。要先讓他鬆手。', 'Both his hands are on the headrope; he will not listen. You must make him let go first.', '両手で総縄を握っていて、話を聞かない。まず手を離させねば。')], [ok]); return; }
        if (s.named === 'told' && this.canKinName()) { g.talk(ttl, [T_('他喘著氣，手還搭在繩上，看著你。', 'He is breathing hard, one hand still on the rope, watching you.', '彼は息を切らし、手はまだ縄にかけたまま、お前を見ている。')], [{ label: T_('「句龍。」', '“Goulong.”', '「句龍」'), fn: () => this.nameKin(() => { if (this.flipping() && s.flip && s.flip.stag > 0) this.flipTalkHoutu(); }) }, { label: T_('先不', 'Not now', 'やめておく') }]); return; }   // v0.10.49 補救路
        if (s.named !== 'read' && s.named !== 'old') { g.talk(ttl, [T_('他喘著氣，手還搭在繩上。「我的名字，是我自己告訴你的。」', 'He is breathing hard, one hand still on the rope. “My name — I had to tell it to you myself.”', '彼は息を切らし、手はまだ縄にかかっている。「私の名は、私が自分で教えたのだ」'), T_('「你沒有讀到。你叫不出我。」', '“You never read it. You cannot call me by it.”', '「お前は読まなかった。私の名を呼べはしない」')].concat(s.steleA ? [T_('他往縫邊那半截斷碑看了一眼。', 'His eyes flick to the half stele by the rift.', '彼は裂け目のそばの断碑の半分にちらりと目をやった。')] : []), [ok]); return; }
        if (trees < 4 || t < TRUST.need) {
          const why = []; if (trees < 4) why.push(T_('「四角的長明株還不全，地上的光透不下來。」', '“The ever-bright trees are not at all four corners; the light above cannot come through.”', '「四隅の長明株がそろっていない。表の光は透ってこない」')); if (t < TRUST.need) why.push(T_('「你我之間，還沒到那裡。」', '“Between you and me, it has not come to that.”', '「お前と私のあいだは、まだそこまでではない」'));
          g.talk(ttl, [T_('他的手停了一下，又握緊了。', 'His hands pause, then tighten again.', '彼の手が一瞬止まり、また握りしめた。')].concat(why), [ok]); return;
        }
        g.talk(ttl, [T_('他的手停了一下。「四角的長明株，我都看見了。地上的光，透得下來。」', 'His hands pause. “I have seen the ever-bright trees at all four corners. The light above can come through.”', '彼の手が止まった。「四隅の長明株は、みな見た。表の光は透ってくる」'),
          T_('「也許不必翻過去。」他看著你。「讓光穿過去，兩面都亮著。」', '“Perhaps it need not turn over.” He looks at you. “Let the light pass through, and both sides stay lit.”', '「めくり返すまでもないのかもしれない」彼はお前を見た。「光を透せば、両面とも明るいままだ」')],
          [{ label: T_('讓光穿過去', 'Let the light through', '光を透す'), fn: () => (root.CH2_HUNDUN ? root.CH2_HUNDUN.begin(this, g) : this.flipOver('tou')) }, { label: T_('再想想', 'Not yet', 'もう少し考える') }]);   // v0.10.60 起先到囟裡鑿開渾敦的七竅，才是「透」
      },
      endTalk(who) {   // v0.10.16 結局之後后土、噎鳴的話（輪著說）
        const s = this.st(), tou = s.end.kind === 'tou', seen = s.endTalk || (s.endTalk = {}), key = who + s.end.kind, n = seen[key] || 0; seen[key] = n + 1;
        const H = tou ? [
          T_('「大隧之中，其樂也融融。」他把那句話又念了一遍，像是怕忘了。', '“Within the great tunnel, the joy is warm and full.” He says it over again, as if afraid to forget it.', '「大隧の中、其の楽しみや融融たり」彼はその言葉をもう一度口にした。忘れるのを恐れるように。'),
          root.CH2_VOW.noTurn(this, g),   // v0.10.138 父親為什麼撞天柱，囟頂那一段（ch2/vow.js）說過了，這裡只留後半句
          T_('「地上白天的時候，抬頭看看。紙背也有天光了。」', '“When it is day up above, look up. There is daylight on the back of the paper now too.”', '「表が昼のときは、見上げてみろ。紙の裏にも天の光がある」'),
        ] : [
          T_('他背對著你，不回頭。「不及黃泉，無相見也。」', 'He keeps his back to you and does not turn. “Until the Yellow Springs, we shall not meet again.”', '彼は背を向けたまま、振り返らない。「黄泉に及ばずんば、相見ること無からん」'),
          T_('「這裡就是黃泉。」說完，他就不再開口了。', '“This is the Yellow Springs.” With that, he says nothing more.', '「ここが黄泉だ」それきり、彼は口をつぐんだ。'),
          T_('「……」', '“…”', '「……」'),
        ];
        const VW = root.CH2_VOW.duanLines(g), Y = tou ? [
          T_('「原來白天是這個顏色。」他瞇著眼睛往上看。', '“So this is the colour of day.” He squints upward.', '「昼って、こういう色なんだ」彼は目を細めて上を見た。'),
          T_('「父親笑了。我從來沒見過他笑。」', '“Father smiled. I’ve never seen him smile before.”', '「父さんが笑った。笑うところなんて、見たことなかった」'),
          T_('「天光透下來，夜裡也看得見星了。」他抬頭看了很久。「斗柄繞著北辰轉。可是北辰……不在正中。」', '“Now the light comes through, I can see the stars at night.” He looks up for a long while. “The Dipper’s handle turns around the Pole Star. But the Pole Star… is not in the middle.”', '「光が透るようになって、夜は星も見える」彼は長いあいだ上を見ていた。「斗柄は北辰のまわりを回る。でも北辰が……真ん中にない」'),   // v0.10.50（〈二百〉甲）
          T_('「我還是在數日子。可是現在，數得出白天和夜裡了。」', '“I still count the days. But now I can tell day from night.”', '「ぼくはまだ日を数えてる。でもいまは、昼と夜が数えられる」'),
        ] : [
          T_('「父親不說話了。」他小聲說。', '“Father won’t speak any more,” he says quietly.', '「父さん、しゃべらなくなった」彼は小さな声で言った。'),
          VW.why,   // v0.10.138 斷：紙背還是黑的
          T_('「你還會下來嗎？從若木的根下來。」', '“Will you come down again? Down the Ruomu roots.”', '「また下りてくる？ 若木の根を伝って」'),
          VW.line,
          T_('「我還在數日子。」', '“I’m still counting the days.”', '「ぼくはまだ日を数えてる」'),
          T_('「我數到斗柄該指哪裡，可是對不上。」他扳著手指，又數了一遍。「差了一點，往西北偏。」', '“I count where the Dipper’s handle should point, but it doesn’t match.” He counts on his fingers again. “It’s off a little — toward the northwest.”', '「斗柄がどこを指すはずか数えたのに、合わない」彼は指を折って数え直した。「少しずれてる。北西のほうに」'),   // v0.10.50（〈二百〉甲）
        ].filter(Boolean), tilt = tou ? 2 : Y.length - 1;   // tilt：說斗柄、北辰的那一句是第幾句
        if (tou && root.CH2_VOW.endTalk(this, g, who, n, Y[0])) { seen[key] = who === 'y' && !n ? 1 : n; return; }   // v0.10.138 算不算、三筆（ch2/vow.js）
        // v0.10.74（使用者選乙，DAILY〈二百二十八〉）窮奇之後后土問的「外面是什麼在擋？」留給第三章：結局以後，噎鳴說完斗柄偏西北那一句，再提一次（只一次，不佔輪次）
        if (who === 'y' && !seen.chi && n > tilt) { seen.chi = g.day(); seen[key] = n;
          g.talk(T_('噎鳴', 'Yeming', '噎鳴'), [T_('「〈左傳〉說，四凶是『投諸四裔，以禦螭魅』——丟到四邊去，擋外面的東西。」他望著紙背的邊上，扳著的手指停住了。「牠們滑進來以後，就沒有回去。那外面，現在是誰在擋？」', '“The Zuozhuan says the Four Fiends were ‘cast out to the four borders, to hold off the chimei’ — sent to the edges to keep out what lies beyond.” He looks toward the edge of the back of the paper, his counting fingers gone still. “Once they slid in here, they never went back. So out there — who is holding things off now?”', '「〈左伝〉には、四凶は『四裔に投じ、以て螭魅を禦ぐ』とある。四方の端に追いやって、外のものを防がせたんだ」彼は紙の裏の端のほうを見つめ、数えていた指を止めた。「あれが滑りこんできてから、だれも戻っていない。じゃあ外は、いま誰が防いでるの？」')], [{ label: T_('知道了', 'I see', 'わかった') }]); return; }
        const L = who === 'h' ? H : Y;
        g.talk(who === 'h' ? T_('后土', 'Houtu', '后土') : T_('噎鳴', 'Yeming', '噎鳴'), [L[n % L.length]], [{ label: T_('知道了', 'I see', 'わかった') }]);
      },
      flipTalkYeming() {
        const f = this.st().flip, ncut = Object.keys(f.cut || {}).length;
        g.talk(T_('噎鳴', 'Yeming', '噎鳴'), [ncut ? T_('「你剪了……父親的手在抖。」', '“You cut it… Father’s hands are shaking.”', '「切ったんだ……父さんの手が震えてる」') : T_('「父親在拉繩。你別剪，好不好？」', '“Father is pulling the rope. Please don’t cut it.”', '「父さんが縄を引いてる。切らないで、お願い」'),
          T_('「我也求父親別翻。他不聽我的。」', '“I’ve begged Father not to turn it, too. He won’t listen to me.”', '「父さんにも、めくらないでって頼んだ。ぼくの言うことは聞いてくれない」') + (f.stag > 0 ? T_('「父親鬆手了……現在，也許他會聽你的。」', ' “Father has let go… Now, maybe he’d listen to you.”', '「父さんが手を離した……いまなら、お前の言うことは聞くかもしれない」') : '')   /* v0.10.45 他鬆手時才聽得進話 */], [{ label: T_('知道了', 'I see', 'わかった') }]);
      },
      flipOver(kind) {   // 翻滿了（翻）、四股都剪了（斷）、讓光穿過去（透）：先演結局的畫面（ch2/ending.js，v0.10.16），換場那一刻改狀態（endApply），演完再交代（endAfter）
        const s = this.st(), f = s.flip; if (!f || f.done || this.ending) return;
        this.backEnts.list = this.backEnts.list.filter(e => !(e.type === '土伯' && e.gate === 'flip')); this.bracing = false; this.ending = kind;
        const apply = () => this.endApply(kind), after = () => { this.ending = null; this.endAfter(kind); };
        if (root.CH2_END && !this.noCut && root.CH2_END.play(g, kind, apply, after)) return;
        apply(); after();
      },
      endApply(kind) {
        const s = this.st(), f = s.flip; if (!f) return;
        if (kind === 'fan') {   // 翻：只演畫面，演完回到后土拉繩之前（〈一百六十四〉八；v0.10.39 西北先繫，翻完照舊繫著）；剪過的維、扣掉的交情都還原
          if (root.CH2_HUNDUN) root.CH2_HUNDUN.reset(this);   // v0.10.60 渾敦也散了，囟封回去
          s.knots = Object.assign({}, f.knots0); s.slack = Object.assign({}, f.slack0); s.trust = f.trust0; delete s.flip;   /* v0.10.39 西北最先繫，翻回來時還繫著 */
          s.winter = { from: g.day(), said: WINTER.days };   // v0.10.45 回到立冬前三天：斗柄退三格，三天後又是立冬
          if (root.CH2_ACH) root.CH2_ACH.note(this, 'fan');   // v0.10.23 成就（隱藏）：看過「翻」
          for (const K of this.back.knots || []) this.back.set(K.x, K.y, s.knots[K.id] ? '結' : '維'); this.applyKnots();
          this.backEnts.list = this.backEnts.list.filter(e => e.type !== '后土' && e.type !== '噎鳴');   // 回到若木的根下（houtuTick 再請他們出來）
          if (g.under()) { const at = this.landing('back'); if (at) this.switchTo('back', at[0], at[1]); }   // v0.10.28（整體糾察）字幕說「一回神，你又站在地縫旁」：真的站回地縫旁（翻紙中走遠了、順著根路到別角的，原本停在原地）
        } else {
          f.done = kind; s.end = { kind, day: g.day() };
          if (kind === 'duan' && root.CH2_HUNDUN) root.CH2_HUNDUN.reset(this);   // v0.10.60 渾敦那一段剪斷四股：囟封回去
          if (kind === 'duan') this.duanUp();   // 斷：縫邊的地維斷了，順著若木的根爬回地上（使用者定）
        }
        this.flipTxt = ''; this.flipBar(); if (g.save) g.save();
      },
      endAfter(kind) {
        if (kind === 'fan') g.toast(T_('翻', 'Turned over', '翻る'), T_('紙翻了過去，地上的光沉到底下，幽都翻到了上面。一回神，你又站在地縫旁，四條維都還繫著，總繩鬆著：回到了立冬前三天，斗柄退回三格。剪過的維、扣掉的交情都還原了。再過三天，又是立冬。', 'The paper turned over: the light above sank to the bottom and Youdu rose to the top. When you came to, you were standing by the rift again, all four cords still tied and the headrope slack: back to three days before the Start of Winter, the Dipper’s handle turned back three notches. Cut strands and lost trust are all restored. In three days it will be the Start of Winter again.', '紙はめくり返り、表の光は底に沈み、幽都が上になった。我に返ると、また裂け目のそばに立っていて、四本の維は結ばれたまま、総縄はゆるんでいる。立冬の三日前に戻り、斗柄は三目盛り戻った。切った維も、減った交情も元どおり。三日たてば、また立冬だ。'), 14000, { k: 'event', seal: '翻' });
        else if (kind === 'tou') g.toast(T_('透', 'Through', '透'), T_('光從四角的長明株穿過紙，兩面都亮著。從此紙背跟著地上的晝夜：地上白天，紙背也透著淡淡的天光，若華長得快一倍。地縫照舊上下得了。', 'Light passes through the paper from the ever-bright trees at the four corners, and both sides are lit. From now on the back keeps the days above: when it is day up there, faint daylight comes through down here, and the Ruo flowers grow back twice as fast. The rift can still be climbed both ways.', '四隅の長明株から光が紙を透し、両面とも明るい。これより紙の裏は表の昼夜とともにある。表が昼なら紙の裏にも淡い天の光が透り、若華は倍の速さで咲き戻る。裂け目はこれまでどおり上り下りできる。'), 16000, { k: 'event', seal: '透' });
        else g.toast(T_('斷', 'Severed', '断'), T_('四股都斷了。紙不翻了，可是四角的結也都鬆了，后土留在黑裡。縫邊的地維斷了，地縫上下不得；若木的根通著兩面：在紙背的根下面向「根」按 E 爬上來，在地上點亮過的若木旁按 E 順著根下去。', 'All four strands are cut. The paper no longer turns, but the knots at the four corners have come loose, and Houtu is left in the dark. With the cord at the rift cut, the rift can’t be climbed either way; the Ruomu roots join the two sides: under a root on the back, face the root and press E to climb up; above ground, press E beside a Ruomu you lit to climb down its roots.', '四本とも切れた。紙はもうめくれないが、四隅の結び目もみなゆるみ、后土は闇に残された。裂け目の地維が切れたので、裂け目は上りも下りもできない。若木の根が両面をつないでいる。紙の裏では根の下で「根」に向かって E を押せば上がれ、表では灯した若木のそばで E を押せば根を伝って下りられる。'), 18000, { k: 'event', seal: '斷' });
      },
      severed() { const e = this.st().end; return !!(e && e.kind === 'duan'); },   // v0.10.16 斷之後：地縫上下不得，靠若木的根
      dayGlow() { const e = this.st().end; return e && e.kind === 'tou' && g.under() ? this.sun() : 0; },   // v0.10.16 透之後：紙背跟著地上的晝夜，有淡淡的天光
      backDark() { return U.r4(0.975 - END_DAY * this.dayGlow()); },   // render.js 紙背的黑問這裡
      rootKey(gid) { const gs = g.player.gates || {}; return Object.keys(gs).find(k => gs[k] && !gs[k].water && gs[k].net === gid) || null; },   // 紙背這條根，地上那棵點亮過的若木
      treeFoot(t) {   // 地上一棵若木旁站得住的一格
        const w = g.front, ok = (x, y) => { const d = DB[w.get(x, y)]; return !!d && d.walk > 0 && d.kind !== 'water' && !g.frontEnts.at(x, y); };
        for (const [dx, dy] of [[0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0], [0, -1]]) if (ok(t.x + dx, t.y + dy)) return [t.x + dx, t.y + dy];
        return g.nearestTile ? g.nearestTile(t.x, t.y + 1, ok, 6) : null;
      },
      rootFoot(gt) {   // 紙背一條根下站得住的一格（照 rootTo）
        const B = this.ensureBack(), ok = (x, y) => { const d = DB[B.get(x, y)]; return !!d && d.walk > 0 && B.get(x, y) !== '黑' && !this.backEnts.at(x, y); };
        for (const [dx, dy] of [[0, 1], [0, 0], [1, 1], [-1, 1], [0, 2], [1, 0], [-1, 0]]) if (ok(gt.x + dx, gt.y + dy)) return [gt.x + dx, gt.y + dy];
        return null;
      },
      duanUp() {   // 斷的畫面演到爬上去那一刻：從最近一條通到點亮過的若木的根爬上去；一棵都沒有就從地縫邊出來
        if (!g.under()) return;
        const p = g.player, B = this.back, rows = (B.gates || []).map(gt => { const key = this.rootKey(gt.id); return key ? { key, d: Math.hypot(gt.x - p.x, gt.y - p.y) } : null; }).filter(Boolean).sort((a, b) => a.d - b.d);
        for (const r of rows) { const at = this.treeFoot(p.gates[r.key]); if (at) { this.switchTo('front', at[0], at[1]); return; } }
        this.surface('duan');
      },
      climbBlock() {   // 斷之後順著根上下：不花符紙、力、飽（地縫原本也不花），只擋打魔王、試煉、在水上
        const p = g.player;
        if (p.fight && !p.fight.away) return T_('正打著，走不開。', 'You’re in a fight; you can’t leave now.', '戦っている最中で、離れられない。');
        if (p.trial) return T_('試煉中，走不開。', 'You can’t leave during a trial.', '試練の最中は離れられない。');
        if (p.swimming || p.sailing) return T_('人在水上，先上岸。', 'You’re on the water; go ashore first.', '水の上にいる。まず岸に上がろう。');
        return '';
      },
      rootUp(key) {   // 斷之後：在紙背的根下，順著根爬回地上那棵若木旁
        const p = g.player, t = (p.gates || {})[key]; if (!t) return;
        const block = this.climbBlock(); if (block) { g.message(block); if (root.SFX) SFX.fail(); return; }
        const at = this.treeFoot(t); if (!at) { g.message(T_('地上那棵若木旁站不住人。', 'There’s nowhere to stand beside that Ruomu above.', '表のその若木のそばには立つ場所がない。')); return; }
        if (g.closeTele) g.closeTele();
        this.switchTo('front', at[0], at[1]);
        const name = g.gateLabel ? g.gateLabel(t) : t.name;
        g.fx.push({ type: 'float', x: at[0], y: at[1] - 0.5, text: T_('爬上來了', 'climbed up', '上がってきた'), color: '#8a6a3a', t: 0, dur: 1.2 }); if (root.SFX && SFX.learn) SFX.learn();
        g.message(T_('順著若木的根，爬回地上的「' + name + '」旁。', 'You climb the Ruomu root back up and come out beside ' + name + '.', '若木の根を伝って、表の「' + name + '」のそばに這い上がった。'));
        g.barSig = ''; if (g.save) g.save();
      },
      rootDown(key) {   // 斷之後：在地上點亮過的若木旁，順著根下到它的根下
        const p = g.player, t = (p.gates || {})[key], B = this.ensureBack(), gt = t && B && (B.gates || []).find(o => o.id === t.net); if (!gt) return;
        const block = this.climbBlock(); if (block) { g.message(block); if (root.SFX) SFX.fail(); return; }
        const at = this.rootFoot(gt); if (!at) { g.message(T_('那棵若木的根下站不住人。', 'There’s nowhere to stand under that Ruomu’s roots.', 'その若木の根の下には立つ場所がない。')); return; }
        this.switchTo('back', at[0], at[1]); this.st().been = (this.st().been || 0) + 1;
        const name = g.gateLabel ? g.gateLabel(t) : t.name;
        g.fx.push({ type: 'float', x: at[0], y: at[1] - 0.5, text: T_('根路', 'root road', '根の道'), color: '#d6ae79', t: 0, dur: 1.2 }); if (root.SFX && SFX.learn) SFX.learn();
        g.message(T_('順著「' + name + '」的根往下，到了紙背的根下。', 'You climb down the roots of ' + name + ' and come out beneath them on the back of the paper.', '「' + name + '」の根を伝って下り、紙の裏の根の下に出た。'));
        g.barSig = ''; if (g.save) g.save();
      },
      askTree(key) {   // 斷之後：地上點亮過的若木旁按 E——遁（v0.10.118 改名，原本叫傳送），或順著根下去
        const t = g.player.gates[key], name = g.gateLabel ? g.gateLabel(t) : t.name;
        g.talk(name, [T_('若木的根從這裡往下，一直通到紙背。地縫邊的地維斷了以後，這是下去的路。', 'From here the Ruomu’s roots run down all the way to the back of the paper. With the cord at the rift cut, this is the way down.', 'ここから若木の根が下へ、紙の裏までずっと通じている。裂け目の地維が切れてからは、これが下りる道だ。')],
          [{ label: T_('寫一個地名（遁）', 'Write a place name (travel)', '地名を一つ書く（遁）'), fn: () => g.openTele(key) }, { label: T_('順著根下去', 'Climb down the roots', '根を伝って下りる'), fn: () => this.rootDown(key) }, { label: T_('先不', 'Not now', 'やめておく') }], { obj: t });
      },
      flipBar() {   // 畫面上方記著翻了幾成、剪了幾股、怎麼守
        const f = this.st().flip, on = !!(f && !f.done && g.under()) && !(root.CH2_HUNDUN && root.CH2_HUNDUN.pending(this)); let el = $('flipbar');   // v0.10.138 七竅都開了：紙不翻了，這一條收起來，別擋著囟頂那一行字
        const H = document.documentElement.style, nb = $('btn-next'), lit = !!(root.CH2_HUNDUN && root.CH2_HUNDUN.pending(this)); if (nb && (nb.style.visibility === 'hidden') !== lit) nb.style.visibility = lit ? 'hidden' : '';   // v0.10.138 囟頂那一行字透出來的時候，「下一步」（還寫著守紙）也收起來
        if (!on) { if (el && el.style.display !== 'none') { el.style.display = 'none'; H.removeProperty('--flip-h'); } this.flipTxt = ''; this.flipH = ''; return; }
        // v0.10.48 自查：原本掛在 body、z-index 30，壓在說話框、輿圖、見聞錄上面，又蓋住「下一步」鈕；英文太長、手機上兩頭出了畫面。
        // 改掛在 #hud 裡（面板一開就在面板底下），排在「下一步」鈕底下、可以換行；它多高寫進 --flip-h，訊息（toasts）往下讓
        if (!el) { el = document.createElement('div'); el.id = 'flipbar'; ($('hud') || document.body).appendChild(el); if (root.FIT && root.FIT.hud) root.FIT.hud('#flipbar'); }   // v0.10.100 觸控鈕照畫面排（src/fit.js）時也讓開這一條
        const n = Math.floor(f.p * 10), cut = Object.keys(f.cut || {}).length, NUM = '零一二三四五六七八九十';
        const st = f.stag > 0, warn = this.snapWarn(), grip = Math.ceil(f.grip === undefined ? BOUT.grip : f.grip);   // v0.10.45 他鬆手了沒、繩要繃了沒、握力
        const head = T_('紙在翻：' + NUM[n] + '成' + (cut ? '　剪了' + NUM[cut] + '股' : '') + (this.bracing ? '　頂著' : '') + (st ? '　他鬆手了（' + Math.ceil(f.stag) + ' 息）' : '　握力 ' + grip) + (warn ? '　繩要繃了' : ''), 'The paper is turning: ' + (n * 10) + '%' + (cut ? ' · ' + cut + ' strand' + (cut > 1 ? 's' : '') + ' cut' : '') + (this.bracing ? ' · bracing' : '') + (st ? ' · he has let go (' + Math.ceil(f.stag) + 's)' : ' · grip ' + grip) + (warn ? ' · strands about to snap' : ''), '紙がめくれている：' + n + '割' + (cut ? '　' + cut + '本切った' : '') + (this.bracing ? '　支えている' : '') + (st ? '　手を離した（' + Math.ceil(f.stag) + ' 秒）' : '　握る力 ' + grip) + (warn ? '　縄が張るぞ' : ''));
        const how = st ? T_('說：面向后土按 E　剪：拿刀或劍面向一股繩按 E', 'Speak: face Houtu, E · Cut: blade in hand, face a strand, E', '話す：后土に向かって E　切る：刀か剣を持って縄に向かい E') : T_('打：拿兵器面向后土按 E　剪：拿刀或劍面向一股繩按 E　頂：面向地縫按住 E', 'Strike: weapon in hand, face Houtu, E · Cut: blade in hand, face a strand, E · Brace: face the rift, hold E', '打つ：武器を持って后土に向かい E　切る：刀か剣を持って縄に向かい E　支える：裂け目に向かって E を押し続ける');
        const hb = root.CH2_HUNDUN && root.CH2_HUNDUN.barText(this, g);   // v0.10.60 渾敦那一段
        const html = '<b style="color:#b4392a">' + (hb ? hb.head : head) + '</b>　<span style="color:#5a534a">' + (hb ? hb.how : how) + '</span>';
        if (html !== this.flipTxt) { this.flipTxt = html; el.innerHTML = html; }
        if (el.style.display === 'none') el.style.display = '';
        this.flipFit(el, html);
        const fh = el.offsetHeight + 8 + 'px'; if (this.flipH !== fh) { this.flipH = fh; H.setProperty('--flip-h', fh); }
      },
      flipFit(el, html) {   // v0.10.105（130% 量到的）：這一條只佔中間的空檔，兩邊讓開左邊的五維、衣甲與右上的小地圖、魂環、那排鈕，放不下就換行；換到三行以上（最小的手機 130%）就只留紅字那一段（翻了幾成、握力），怎麼守收起來（生存之道「守紙」裡有）。手機 100% 原本就壓到五維與小地圖，電腦英文 130% 也壓到
        const RT = root.XIEYI_ROT, rect = (e) => (RT ? RT.rect(e) : e.getBoundingClientRect()), VW = RT ? RT.size()[0] : root.innerWidth;
        const now = root.performance ? performance.now() : Date.now(), key = html + '|' + VW + '|' + (getComputedStyle(el).fontSize || '');
        if (key === this.flipFitKey && now - (this.flipFitT || 0) < 500) return; this.flipFitKey = key; this.flipFitT = now;   // 每半息最多量一次（四周的介面會挪）
        const cx = VW / 2, gap = (top, bot) => {   // 這一段高度裡，兩邊的介面中間空多寬
          let lo = 0, hi = VW;
          for (const sel of FLIP_AVOID) for (const e of document.querySelectorAll(sel)) {
            if (!e.offsetParent) continue; const r = rect(e); if (r.width < 2 || r.height < 2 || r.bottom < top || r.top > bot) continue;
            if ((r.left + r.right) / 2 < cx) lo = Math.max(lo, r.right); else hi = Math.min(hi, r.left);
          }
          return Math.max(200, Math.floor(2 * (Math.min(cx - lo, hi - cx) - 8)));
        };
        const fit = () => { el.style.maxWidth = ''; for (let i = 0; i < 3; i++) { const r = rect(el), mw = gap(r.top, r.top + r.height + 6) + 'px'; if (el.style.maxWidth === mw) break; el.style.maxWidth = mw; } };
        el.classList.remove('nohow'); fit();
        const lh = parseFloat(getComputedStyle(el).lineHeight) || 20; if (rect(el).height > lh * 3 + 8) { el.classList.add('nohow'); fit(); }
      },
      cross(side) {   // 下去或上來：過場（ch2/descent.js）演到一半換面，演完才打出地名；沒有過場就直接換
        if (!this.landing(side)) { g.message(T_('縫的那一頭站不住人。', 'There is nowhere to stand on the other side of the rift.', '裂け目の向こうに立てる場所がない。')); return; }
        const first = side === 'back' && !this.st().been;
        const swap = () => {
          const at = this.landing(side) || [g.player.x, g.player.y];
          if (side === 'back') this.hatUpgrade();
          this.switchTo(side, at[0], at[1]);
          if (side === 'back') this.st().been = (this.st().been || 0) + 1;
        };
        const done = () => this.arrive(side, first);
        if (root.CH2_CUT && !this.noCut && root.CH2_CUT.play(g, side === 'back' ? 'down' : 'up', swap, done)) return;
        swap(); done();
      },
      arrive(side, first) {   // 「幽都」「天柱下」每次都出現（〈一百四十〉使用者定）
        if (side === 'back') this.arriveT = g.world.time;   // v0.10.46 三塊的名字等這一張看一會兒再出
        if (side === 'back') {
          g.toast(T_('幽　都', 'Y o u d u', '幽　都'), T_('紙背。終日黑天，看得見的，只有你的燈照到的地方。' + (first ? '燈帽變了：火換成淡金色，照得更遠、燒得更久（一根蠟燭兩千息）。地縫兩頭蹲著兩隻黃獸。' : ''), 'The back of the paper. Here it is always night: all you can see is what your lamp lights.' + (first ? ' Your lamp hat has changed: its flame is pale gold now, reaching further and burning longer (2000 seconds a candle). Two yellow beasts crouch at either end of the rift.' : ''), '紙の裏。一日中暗く、見えるのは自分の灯が照らすところだけ。' + (first ? '灯の帽子が変わった：火は淡い金色になり、より遠くを照らし、より長く燃える（蝋燭一本で二千秒）。裂け目の両端に黄獣が二頭うずくまっている。' : '')), first ? 12000 : 6000, { k: 'event', seal: '幽都' });
        } else {
          g.toast(T_('天柱下', 'Beneath the Pillar of Heaven', '天柱の下'), T_('回到地上。地維還繫在縫邊，面向地縫按 E 就再下去。', 'Back above ground. The cord of the earth is still tied at the edge of the rift; face it and press E to go down again.', '表に戻った。地維はまだ裂け目の縁に結んである。裂け目に向かって E を押せば、また下りる。'), 6000);
        }
        if (g.save) g.save();
      },
      surface(why) {   // 不演過場直接回地上（死在紙背、讀檔時沒有紙背）
        const at = this.landing('front') || [g.spawn.x, g.spawn.y];
        if (g.under()) this.switchTo('front', at[0], at[1]);
        this.st().side = 'front';
      },
      talkYellow() {
        const s = this.st(), n = (s.yellow || 0);
        const lines = [
          [T_('「下來了。」左邊那隻說。「這裡叫幽都。王逸說：『地下幽冥，故稱幽都。』你們地上的人都這麼叫。」', '“So you came down,” says the one on the left. “This place is called Youdu. Wang Yi wrote: ‘Under the earth it is dark and deep, so it is called the Dark Capital.’ That is what you above-grounders call it.”', '「下りてきたか」と左の一頭が言う。「ここは幽都という。王逸は『地下は幽冥なり、故に幽都と称す』と書いた。表の者はみなそう呼ぶ」'),
            T_('「誰管這裡？」右邊那隻說。「根下那一位。我們叫他土正。」左邊那隻張了張嘴，又閉上了。', '“Who rules here?” says the one on the right. “The one under the roots. We call him Tuzheng, the Earth Steward.” The one on the left opens its mouth, then shuts it again.', '「ここを治めているのは？」と右の一頭が言う。「根の下のあのお方だ。我らは土正と呼んでいる」左の一頭は口を開きかけて、また閉じた。')],   // v0.10.44 假名：不說名字、不說是誰的兒子
          [T_('「地維斷了，紙背一直在塌。」左邊那隻說。「你手上那一截，是從上頭垂下來的那一頭。」', '“The cord of the earth is broken, and the back of the paper keeps caving in,” says the one on the left. “The length in your hand is the end that hangs from above.”', '「地維が断たれて、紙の裏はずっと崩れている」と左の一頭が言う。「お前の手のひと筋は、上から垂れているほうの端だ」'),
            T_('「紙背塌一寸，地上的字就化一寸。」右邊那隻說。「你的房子、你的田，都在這張紙上。」', '“For every inch the back of the paper caves in, an inch of the words above melts away,” says the one on the right. “Your house, your fields: they are all on this one sheet.”', '「紙の裏が一寸崩れれば、表の字も一寸溶ける」と右の一頭が言う。「お前の家も、田も、みなこの一枚の紙の上にある」'),   // v0.10.42（劇本第四場）塌了對地上有什麼後果
            T_('「要回去，順著地維爬上去就是。」牠又說。「縫裡漏著天光，在這裡一眼就看得見。」', '“To go back, just climb the cord,” it goes on. “Daylight leaks through the rift; down here you can see it at a glance.”', '「戻るなら地維を伝って上ればよい」と、さらに言う。「裂け目から天の光が漏れている。ここでは一目でわかる」')],
          [T_('「先去找光。」左邊那隻說。「共工鑽過的地道通到若木的根下，根梢開著若華，自己亮著。你在地上點亮過的若木，正下方就是。」', '“First, go and find light,” says the one on the left. “The tunnels Gonggong bored lead under the Ruomu roots, and at the root tips the Ruo flowers glow on their own. Under every Ruomu you lit above, there they are.”', '「まず光を探せ」と左の一頭が言う。「共工が掘った地道は若木の根の下へ通じていて、根の先には若華が咲き、自ら光っている。お前が表で灯した若木の真下にある」'),
            T_('「地上的字都透到這一面來了。」右邊那隻說。「低頭看看紙（按 T），你的燈照得到的地方，看得見上頭的墨痕。」', '“Everything written above seeps through to this side,” says the one on the right. “Look down at the paper (press T): wherever your lamp reaches, you can see the ink of what is above.”', '「表の字はみなこちら側へ染みてきている」と右の一頭が言う。「紙を見下ろしてみろ（T で）。お前の灯が届くところなら、上の墨の跡が見える」')],
          [T_('「若木的根門有土伯守著。」左邊那隻說。「后土的侯伯。〈招魂〉說牠『土伯九約，其角觺觺』，身子九屈、頭上有角，三隻眼不睡。你帶著燈，隔著十格牠就看見了。」', '“A Tubo keeps the gate of every Ruomu root,” says the one on the left. “Houtu’s earl. The Summons of the Soul says ‘Tubo with his nine coils and his sharp horns’: a body of nine coils, horns on its head, three eyes that never sleep. Carry a lamp, and it sees you from ten tiles off.”', '「若木の根の門には土伯が守っている」と左の一頭が言う。「后土の侯伯だ。〈招魂〉に『土伯九約、其の角觺々たり』とある。身は九つに屈し、頭に角、三つの眼は眠らない。灯を持っていれば、十マス先から見つかる」'),
            T_('「『敦脄血拇，逐人駓駓』。」右邊那隻說。「牠手上的血抹到你身上，你走到哪牠都知道。到黑水裡洗掉——縫邊東南就有一窪。牠不進黑水，也不進若華底下。」', '“‘Bloody thumbs, chasing people at a gallop,’” says the one on the right. “If the blood on its hands gets on you, it knows where you are wherever you go. Wash it off in black water: there is a pool just southeast of the rift. It won’t go into black water, nor in under the Ruo flowers.”', '「『敦脄血拇、人を逐ふこと駓々たり』」と右の一頭が言う。「あいつの手の血がお前につけば、どこへ行っても居場所を知られる。黒水で洗い落とせ。裂け目の南東に一つ溜まりがある。あいつは黒水にも、若華の下にも入らない」')],
          [T_('「土正？」左邊那隻說。「〈左傳〉裡，蔡墨對魏獻子講五行之官：' + KEEP('『木正曰句芒，火正曰祝融，金正曰蓐收，水正曰玄冥。土正曰后土。』') + '」右邊那隻看了牠一眼，左邊那隻就不往下說了。', '“Tuzheng?” says the one on the left. “In the Zuozhuan, Cai Mo tells Wei Xianzi of the officers of the five phases: ' + KEEP('‘The officer of wood was called Goumang, of fire Zhurong, of metal Rushou, of water Xuanming. The officer of earth was called Houtu.’') + '” The one on the right gives it a look, and the one on the left says no more.', '「土正？」と左の一頭が言う。「〈左伝〉で、蔡墨が魏献子に五行の官を説いている。' + KEEP('『木正を句芒と曰ひ、火正を祝融と曰ひ、金正を蓐収と曰ひ、水正を玄冥と曰ふ。土正を后土と曰ふ』') + '」右の一頭がちらりと見ると、左の一頭はそれ以上言わなかった。')],   // v0.10.44 線索一：土正就是后土（《左傳·昭公二十九年》蔡墨）
          [T_('「繩繫得越緊，紙就越……」左邊那隻沒說完，右邊那隻看了牠一眼。', '“The tighter the cord is tied, the more the paper…” The one on the left doesn’t finish; the one on the right gives it a look.', '「縄をきつく結ぶほど、紙は……」左の一頭は言い終えず、右の一頭がちらりとそちらを見た。')],
        ];
        if (n >= lines.length) { const nd = this.nudge('yellow'); if (nd) { g.talk(T_('兩隻黃獸', 'The two yellow beasts', '二頭の黄獣'), [nd], [{ label: T_('知道了', 'I see', 'わかった') }], { voice: '黃獸左' }); return; } }   // v0.10.27（〈一百七十七〉丁）：該說的都說過了，好幾天沒進展就提一句方位
        const i = Math.min(n, lines.length - 1); s.yellow = n + 1;
        const voice = i < 4 ? ['黃獸左', '黃獸右'] : ['黃獸左'];   // v0.10.43 低語：前四頁左右兩隻都說話（照順序各放一段），後兩頁只有左邊那隻說
        if (i === 4) this.clue('five');   // v0.10.44 聽到五官那一頁
        const c = this.crack(), pool = this.poolAt(), pts = i === 1 && c ? [{ x: c[0] + 1, y: c[1], label: T_('地縫', 'the rift', '裂け目') }] : i === 3 && pool ? [{ x: pool[0], y: pool[1], label: T_('黑水', 'black water', '黒水') }] : null;   // v0.10.42 D 指給你看：說到地縫、說到縫邊那一窪黑水
        g.talk(T_('兩隻黃獸', 'The two yellow beasts', '二頭の黄獣'), lines[i], [{ label: T_('知道了', 'I see', 'わかった') }], pts ? { points: pts, voice } : { voice });
      },
      // ---------- 低頭看紙（T）：地上的墨痕透過紙背，只在燈帽照得到的地方（〈一百四十三〉） ----------
      lookDown() {
        if (this.look) { this.look.dir = -1; return; }
        const why = g.gazeDanger ? g.gazeDanger(true) : ''; if (why) { g.message(why); return; }
        if (g.player.dead || g.player.knock > 0) return;
        this.look = { s: 0, dir: 1, hit: g.hitN || 0, scanT: 0, x: g.player.x, y: g.player.y };
        if (g.stopWalk) g.stopWalk(); g.keys.clear(); g.action = null;
        if (!this.st().lookTip) { this.st().lookTip = 1; g.toast(T_('低頭看紙', 'Looking down at the paper', '紙を見下ろす'), T_('翻過來以後，地上在腳下那張紙的另一面。地上的字吃進紙裡的墨從背面透出來：家、田、碑、若木，糊糊的一團一團，只在燈帽照得到的地方看得見。走動、T 或 Esc 抬頭；有東西逼近、挨了打，也會回過神來。', 'Since the paper turned over, the surface lies on the other side of the sheet beneath your feet. The ink soaked into the paper by the words above shows through from the back: your house, fields, steles and Ruomu trees, as blurred patches, visible only where your lamp hat reaches. Move, or press T or Esc, to look up; something closing in or a blow will also snap you out of it.', '裏返ってからは、表は足もとの紙の向こう側にある。表の字が紙に染みこませた墨が裏から透けて見える：家、田、碑、若木が、ぼんやりとしたしみになって、灯の帽子が届くところだけに見える。歩くか、T か Esc で顔を上げる。何かが迫ったり打たれたりしても我に返る。'), 12000); }
      },
      lookTick(dt) {
        const L = this.look, p = g.player; if (!L) return;
        L.s = Math.max(0, Math.min(1, L.s + L.dir * dt / (L.fast ? 0.4 : 0.8)));
        if (L.dir < 0 && L.s <= 0) { this.look = null; return; }
        if (L.dir > 0) {
          let why = '';
          if ((g.hitN || 0) !== L.hit) why = T_('挨了一下，回過神來。', 'A blow snaps you out of it.', '一撃くらって我に返った。');
          else if (p.x !== L.x || p.y !== L.y || p.dead) why = ' ';
          else { L.scanT -= dt; if (L.scanT <= 0) { L.scanT = 0.1; why = g.gazeDanger ? g.gazeDanger(false) : ''; } }
          if (why) { L.dir = -1; L.fast = true; if (why.trim()) g.message(why); }
        }
      },
      lookK() { return this.look ? U.smoothstep(0, 1, this.look.s) : 0; },
      // v0.10.133 借墨（ch2/ink.js；〈二百九十一〉）：game.js、render.js 問這幾個
      vowAt() { return !!root.CH2_VOW && root.CH2_VOW.pavilion(this, g); },   // v0.10.138 惜字亭：第二次還願、燒不掉的朱髮（ch2/vow.js）
      vowNote() { return root.CH2_VOW ? root.CH2_VOW.ashNote(this) : ''; },
      vowAgain() { return root.CH2_VOW ? root.CH2_VOW.again(this, g) : ''; },
      vowBoth() { return root.CH2_VOW ? root.CH2_VOW.BOTH : null; },
      vowStele() { return root.CH2_VOW ? root.CH2_VOW.stele(this, g) : null; },
      lookKey(ev, dir) { return !!root.CH2_INK && root.CH2_INK.key(this, g, ev, dir); },
      lookClick(x, y) { return !!root.CH2_INK && g.under() && root.CH2_INK.click(this, g, x, y); },
      lookMsg() { return root.CH2_INK ? root.CH2_INK.msg(this, g) : null; },
      drawLook(R, ox, oy, k) { if (root.CH2_INK) root.CH2_INK.draw(this, g, R, ox, oy, k); },
      drawOwed(R, ox, oy, x0, x1, y0, y1) { if (root.CH2_INK) root.CH2_INK.drawOwed(this, g, R, ox, oy, x0, x1, y0, y1); },
      blankMsg(x, y) { return root.CH2_INK && !g.under() ? root.CH2_INK.blankMsg(this, x, y) : ''; },
      // ---------- 土伯（v0.10.4；〈招魂〉「土伯九約，其角觺觺些。敦脄血拇，逐人駓駓些」）：守若木的根門，追光，血手印，九屈；v0.10.51 起逐人駓駓（越追越快），不再直線狂奔 ----------
      tuboTick(dt) {   // 走到某處若木的根門三十二格內，門口沒有土伯（也沒斃過）就生一隻
        const p = g.player, s = this.st(), dead = s.tubo || {}, B = this.back;
        this.spawnT = (this.spawnT || 0) - dt; if (this.spawnT > 0) return; this.spawnT = 1;
        for (const gt of B.gates) {
          if (dead[gt.id] || Math.abs(gt.x - p.x) > TUBO.near + 8 || Math.abs(gt.y - p.y) > TUBO.near + 8) continue;
          if (this.backEnts.list.some(e => e.type === '土伯' && e.gate === gt.id)) continue;
          const at = B.tuboPost(gt); if (!at || U.cheb(at[0], at[1], p.x, p.y) > TUBO.near || U.cheb(at[0], at[1], p.x, p.y) < 6) continue;   // 太近就先不生（不在人眼前冒出來）
          this.spawnTubo(gt, at[0], at[1]);
        }
        for (const k of B.knots || []) {   // v0.10.9 每個結也有一隻土伯守著（斃了不再生）
          const id = 'k:' + k.id; if (dead[id] || (s.knots && s.knots[k.id]) || Math.abs(k.x - p.x) > TUBO.near + 8 || Math.abs(k.y - p.y) > TUBO.near + 8) continue;
          if (this.backEnts.list.some(e => e.type === '土伯' && e.gate === id)) continue;
          const at = B.knotPost(k); if (!at || U.cheb(at[0], at[1], p.x, p.y) > TUBO.near || U.cheb(at[0], at[1], p.x, p.y) < 6) continue;
          this.spawnTubo({ id }, at[0], at[1]);
        }
        if (!s.blackTip && B.get(p.x, p.y) === '黑') { s.blackTip = g.day(); g.toast(T_('黑水', 'Black water', '黒水'), T_('走得出來，身上帶的不濕不壞；可是站在黑水裡扔的東西，沉下去就找不回來了。要扔，先上岸。', 'You can wade out, and what you carry stays dry and whole; but anything you discard while standing in black water sinks and can’t be recovered. To discard things, step ashore first.', '歩いて出られるし、身につけたものは濡れも傷みもしない。けれど黒水の中で捨てた物は沈んで取り戻せない。捨てるなら、まず岸に上がる。'), 9000, { k: 'meet' }); }   // v0.10.54 第一次踩進黑水提醒一回
        if (s.blood && B.get(p.x, p.y) === '黑') {   // 黑水洗掉血手印
          delete s.blood; g.fx.push({ type: 'float', x: p.x, y: p.y - 0.3, text: T_('洗淨', 'washed', '洗い流した'), color: '#7f9cb4', t: 0, dur: 1 });
          g.message(T_('黑水把土伯的血手印洗掉了。牠又只能看著光找你。', 'The black water washes off the Tubo’s bloody handprint. Now it can only find you by your light again.', '黒水が土伯の血の手形を洗い落とした。これでまた、光を頼りにしか探せない。'));
        }
      },
      spawnTubo(gt, x, y) {
        const fx = Math.sign((this.back.anchor ? this.back.anchor[0] : x) - gt.x), fy = Math.sign((this.back.anchor ? this.back.anchor[1] : y) - gt.y);
        return this.backEnts.add('土伯', x, y, { gate: gt.id, post: [x, y], segs: TUBO.segs, trail: [], fx: fx || 0, fy: fy || 1, moveT: 1 });
      },
      tuboSegs(e) { return Math.max(1, Math.ceil(TUBO.segs * Math.max(0, e.hp) / ((DB['土伯'] && DB['土伯'].hp) || 600) - 1e-9)); },   // 九屈：每掉九分之一的命斷一節
      tuboTop(e) { const k = ((e.segs || TUBO.segs) - 1) / (TUBO.segs - 1); return U.r4(TUBO.topLow + (TUBO.top - TUBO.topLow) * k); },   // v0.10.51 最快一步幾息：九節○點一五，剩一節○點二七
      tuboStep(e) { return U.r4(Math.max(this.tuboTop(e), TUBO.step - TUBO.accel * (e.chaseT || 0))); },   // 逐人駓駓：追得越久走得越快
      etick(e, p, d, dt) {   // 不跟著步子走的：斷節、身子的軌跡、衝撞的蓄勢與衝
        if (e.type === '窮奇' || e.type === '檮杌' || e.type === '饕餮') { if (root.CH2_XIONG) root.CH2_XIONG.etick(this, g, e, p, d, dt); return; }   // v0.10.40；v0.10.47 檮杌；v0.10.51 饕餮
        if (e.type === '玄狐') { if (e.cd > 0) e.cd -= dt; if (e.flee > 0) e.flee -= dt; return; }   // v0.10.9
        if (e.type === '玄蛇') { if (e.cd > 0) e.cd -= dt; if (e.up > 0) e.up -= dt; return; }   // v0.10.11
        if (e.type === '玄豹') { if (e.cd > 0) e.cd -= dt; if (e.back > 0) e.back -= dt; if (e.windT > 0) { e.windT -= dt; if (e.windT <= 0) { e.windT = 0; e.leap = true; e.moveT = 0; } } return; }   // v0.10.10
        if (e.type !== '土伯') return;
        const segs = this.tuboSegs(e);
        if (e.segs === undefined) e.segs = segs;
        if (segs < e.segs) { e.segs = segs; g.fx.push({ type: 'float', x: e.x, y: e.y - 0.4, text: T_('斷一節', 'a coil breaks', '一節断つ'), color: G.INK.red, t: 0, dur: 1 }); if (!this.st().segTip) { this.st().segTip = 1; g.message(T_('土伯的身子斷了一節：短一截，跑也跑不了那麼快。', 'One of the Tubo’s coils breaks: it is shorter now, and can’t run as fast as far.', '土伯の身がひと節断たれた。短くなり、突進もそこまで届かない。')); } }
        if (!e.trail) e.trail = [];
        if (!e.trail.length || e.trail[0][0] !== e.x || e.trail[0][1] !== e.y) { e.trail.unshift([e.x, e.y]); if (e.trail.length > TUBO.segs + 1) e.trail.length = TUBO.segs + 1; }
        if (e.stunT > 0) e.stunT -= dt;
        if (e.charge) e.charge = null;   // v0.10.51 起不衝了（舊的旗子清掉）
        if (e.hunting) {   // 逐人駓駓：追著就越追越快；追不著了慢慢緩下來
          e.chaseT = Math.min(60, U.r4((e.chaseT || 0) + dt));
          if (!e.fast && this.tuboStep(e) <= this.tuboTop(e)) { e.fast = 1; g.fx.push({ type: 'float', x: e.x, y: e.y - 0.6, text: T_('駓駓', 'racing', '駓駓'), color: G.INK.red, t: 0, dur: 1 }); const s = this.st(); if (!s.tuboFastTip && U.cheb(e.x, e.y, p.x, p.y) <= 14) { s.tuboFastTip = 1; g.message(T_('土伯越追越快——〈招魂〉「逐人駓駓」。追得久了，牠比你走得還快：躲進屋裡、站到若木的根下，或者洗掉血手印、熄了燈讓牠看不見你。', 'The Tubo gains with every step — “it chases men, swift, swift” (Summons of the Soul). Chased long enough, it is faster than you: get indoors, stand under a Ruomu root, or wash off the bloody handprint and put out your light so it cannot see you.', '土伯は追うほど速くなる——〈招魂〉「人を逐ふこと駓駓たり」。長く追われれば、お前より速い。屋内に入るか、若木の根の下に立つか、血の手形を洗い落として灯を消し、見えなくしろ。')); } }
        } else if (e.chaseT) { e.chaseT = Math.max(0, U.r4(e.chaseT - dt * 2)); if (e.chaseT < 2) e.fast = 0; }
      },
      act(e, p, d, dt) {   // 照步子走的（entities.js 的 ch2Act）：回 true 就不走本體那一套
        if (e.guide && root.CH2_GUIDE) return root.CH2_GUIDE.act(this, g, e, p, d);   // v0.10.33 帶路的黃獸、后土
        if (root.CH2_GUIDE && root.CH2_GUIDE.shieldAct(this, g, e, p, d)) return true;   // v0.10.34 跟著引路人走：兇物退避三舍
        if (e.type === '后土') { e.moveT = 2 + Math.random(); if (d <= 8) { e.fx = Math.sign(e.x - p.x); e.fy = Math.sign(e.y - p.y) || (e.fx ? 0 : -1); } if (e.mud && root.CH2_VOW && root.CH2_VOW.mudDue(this)) { e.fx = e.mud[0]; e.fy = e.mud[1]; } return true; }   // v0.10.7 后土：不動，人來了就背過身去（冷）；v0.10.138 蹲在水邊找字時只看著水
        if (e.type === '噎鳴') { e.moveT = 1.5 + Math.random(); if (d <= 8) { e.fx = Math.sign(p.x - e.x); e.fy = Math.sign(p.y - e.y) || (e.fx ? 0 : 1); } return true; }   // v0.10.12 噎鳴：不走，人來了就抬頭看著
        if (e.type === '玄狐') return this.foxAct(e, p, d);   // v0.10.9
        if (e.type === '玄豹') return this.pardAct(e, p, d);   // v0.10.10
        if (e.type === '玄蛇') return this.snakeAct(e, p, d);   // v0.10.11
        if (root.CH2_XIONG && root.CH2_XIONG.act(this, g, e, p, d)) return true;   // v0.10.40 窮奇
        if (root.CH2_KIN && root.CH2_KIN.act(this, g, e, p, d)) return true;   // v0.10.18 拓、蠹、玄虎、玄鳥
        if (e.type !== '土伯') return false;
        const E = this.backEnts, B = this.back, s = this.st(), post = e.post || [e.x, e.y];
        if (e.stunT > 0) { e.moveT = 0.1; return true; }
        if (this.calm()) {   // v0.10.7 使用者定：逍遙的土伯不追、只守門——站在門口，挨了打才就近還手，不衝、不抹血手印
          if (!p.dead && d <= 1 && e.provoked > 0) { E.maul(e, g); e.moveT = 0.5; return true; }
          if (U.cheb(e.x, e.y, post[0], post[1]) > 0) { e.moveT = TUBO.home; E.stepTo(e, post[0], post[1], false, true); return true; }
          e.moveT = 0.8 + Math.random() * 0.8; if (d <= 12) E.faceTo(e, p.x, p.y); return true;
        }
        const sees = B.clear(e.x, e.y, p.x, p.y), lit = g.hasLight();
        const range = s.blood ? TUBO.bloodR : (sees ? (lit ? TUBO.lightR : TUBO.darkR) : (lit ? TUBO.darkR : 1));
        const hunt = !p.dead && d <= range && (s.blood || U.cheb(p.x, p.y, post[0], post[1]) <= TUBO.leash) && !B.sheltered(p.x, p.y, '土伯');
        e.hunting = hunt;
        if (hunt) {
          if (d <= 1) { E.maul(e, g); e.moveT = 0.5; return true; }
          e.moveT = this.tuboStep(e); E.stepTo(e, p.x, p.y, false, true); return true;   // v0.10.51 逐人駓駓：越追越快
        }
        if (U.cheb(e.x, e.y, post[0], post[1]) > 0) { e.moveT = TUBO.home; E.stepTo(e, post[0], post[1], false, true); if (U.cheb(e.x, e.y, post[0], post[1]) > 0 && Math.random() < 0.15) E.wander(e, true, null); return true; }
        e.moveT = 0.8 + Math.random() * 0.8; if (d <= 12) E.faceTo(e, p.x, p.y); return true;   // 在門口守著，看著來的人
      },
      kill(e) {   // 斃了（game.js 的 kill() 先問這裡）
        if (root.CH2_LIFE && ['玄蛇', '玄豹', '玄狐', '土伯', '玄虎'].indexOf(e.type) >= 0) root.CH2_LIFE.drop(g, e);   // v0.10.17 紙背的生計：掉角、玄皮、蛇肉（v0.10.18 玄虎掉玄皮）
        if (root.CH2_ACH) root.CH2_ACH.killed(this, g, e);   // v0.10.23 成就：斃過幾隻土伯、殺過幾隻燕
        if (root.CH2_CORNERS) root.CH2_CORNERS.kill(this, g, e);   // v0.10.22 斃了石下的玄狐：記下來，就沒有狐報德那一段
        if (root.CH2_XIONG && root.CH2_XIONG.kill(this, g, e)) return true;   // v0.10.40 窮奇：開往東北那一塊的關
        if (root.CH2_KIN && root.CH2_KIN.kill(this, g, e)) return true;   // v0.10.18
        if (e.type === '玄蛇') { this.backEnts.remove(e); g.stats.kills++; if (this.coil && this.coil.e === e) this.coil = null; const got = g.addCourage(12, 'kill'); g.fx.push({ type: 'float', x: e.x, y: e.y - 0.3, text: T_('膽氣 +', 'Courage +', '胆力 +') + g.shown('cour', got), color: G.INK.red, t: 0, dur: 1 }); return true; }   // v0.10.11
        if (e.type === '玄豹') { this.backEnts.remove(e); g.stats.kills++; const got = g.addCourage(15, 'kill'); g.fx.push({ type: 'float', x: e.x, y: e.y - 0.3, text: T_('膽氣 +', 'Courage +', '胆力 +') + g.shown('cour', got), color: G.INK.red, t: 0, dur: 1 }); return true; }   // v0.10.10
        if (e.type === '玄狐') { this.backEnts.remove(e); g.stats.kills++; const got = g.addCourage(5, 'kill'); g.fx.push({ type: 'float', x: e.x, y: e.y - 0.3, text: T_('膽氣 +', 'Courage +', '胆力 +') + g.shown('cour', got), color: G.INK.red, t: 0, dur: 1 }); return true; }   // v0.10.9
        if (e.type !== '土伯') return false;
        const s = this.st(); s.tubo = s.tubo || {}; s.tubo[e.gate === undefined ? 'x' : e.gate] = g.day();
        this.backEnts.remove(e); g.stats.kills++; const got = g.addCourage(40, 'kill');
        g.toast(T_('土伯斃', 'Tubo slain', '土伯を倒した'), T_('九屈的身子癱在根門口，三隻眼閉上了。膽氣 +', 'Its nine-coiled body slumps across the root gate, and its three eyes close. Courage +', '九つに屈した身が根の門に崩れ、三つの眼が閉じた。胆力 +') + g.shown('cour', got) + T_('。這道門以後沒有土伯守了。', '. No Tubo will keep this gate again.', '。この門を守る土伯はもういない。'), 6000, { k: 'event', at: { x: e.x, y: e.y }, seal: '土伯' });
        if (root.SFX && SFX.fuse) SFX.fuse();
        return true;
      },
      calm() { return !!(g.diff && g.diff.key === 'story'); },   // v0.10.7 逍遙
      gripKey(held) { return !!g.player.shakeArm && !!root.CH2_XIONG && root.CH2_XIONG.shakeKey(this, g, held); },   // v0.10.147 檮杌一吼，兵器在手裡抖：game.js 的 pressGather()、afraid() 先問這兩個
      gripShaking() { return !!g.player.shakeArm && !!root.CH2_XIONG && root.CH2_XIONG.shaking(this, g); },
      takeK(e, tool) { return root.CH2_XIONG && root.CH2_XIONG.takeK ? root.CH2_XIONG.takeK(this, g, e, tool) : 1; },   // v0.10.47 game.js 的 strike() 問這裡：檮杌「告之則頑」
      hostile(e) {   // v0.10.38 game.js 的 foeBeside() 問這裡（拿著武器按 E 先打身旁的兇物）：土伯、玄豹、玄虎、玄蛇、蠹會主動傷人；逍遙的土伯只算惹了的；玄狐惹了才算，狐燈、拓、帶路的都不算
        if (!e || ['黃獸', '后土', '噎鳴', '拓', '土伯', '玄豹', '玄虎', '玄蛇', '蠹', '玄狐', '窮奇', '檮杌', '饕餮'].indexOf(e.type) < 0) return null;   // 不是紙背的生靈：照本體的規則
        if (e.guide || e.friend || ['黃獸', '后土', '噎鳴', '拓'].indexOf(e.type) >= 0) return false;
        if ((e.type === '土伯' || e.type === '窮奇' || e.type === '檮杌' || e.type === '饕餮') && this.calm()) return e.provoked > 0 || !!e.angry;   // v0.10.40 窮奇照土伯；v0.10.47 檮杌；v0.10.51 饕餮
        if (e.type === '窮奇' || e.type === '檮杌' || e.type === '饕餮') return true;
        return ['土伯', '玄豹', '玄虎', '玄蛇', '蠹'].indexOf(e.type) >= 0 || (e.type === '玄狐' && (e.provoked > 0 || !!e.angry));
      },
      onHit(e, dmg) {   // 被土伯打中：抹上血手印（game.js 的 hit() 呼叫）；逍遙不抹
        if (e.type !== '土伯' || !g.under() || this.calm()) return;
        const s = this.st(), first = !s.bloodTip; if (s.blood) return;
        s.blood = { day: g.day() };
        if (first) { s.bloodTip = 1; g.toast(T_('血手印', 'A bloody handprint', '血の手形'), T_('土伯手上的血抹在你身上了（〈招魂〉「敦脄血拇」）。之後你走到哪牠都知道，不必看見你、也不必看見光，還會離開門口一路追。到黑水裡洗掉：縫邊東南就有一窪。', 'The blood on the Tubo’s hand is smeared on you (“bloody thumbs”, Summons of the Soul). From now on it knows where you are wherever you go — it doesn’t need to see you or your light, and it will leave its gate to follow. Wash it off in black water: there is a pool just southeast of the rift.', '土伯の手の血がお前になすりつけられた（〈招魂〉「敦脄血拇」）。これからはどこへ行っても居場所を知られる。姿も光も見えなくてよく、門を離れてどこまでも追ってくる。黒水で洗い落とせ。裂け目の南東に一つ溜まりがある。'), 12000, { warn: true }); }
        else g.message(T_('又被抹上了血手印。', 'Another bloody handprint.', 'また血の手形をつけられた。'));
      },
      rootTick() {   // 走到若木的根下（若華三格內）：第一段的目的地
        const p = g.player, s = this.st(), gt = this.back.rootAt(p.x, p.y);
        if (!gt || Math.hypot(p.x - gt.x, p.y - gt.y) > 3) return;
        s.roots = s.roots || {};
        if (!s.houtu && this.mode !== 'first' && Object.keys(s.roots).length) s.houtu = { gate: gt.id, due: U.r4(g.world.time + 2.5) };   // v0.10.8 自查：v0.10.4–v0.10.6 已經到過根下的存檔，下次走到根下再請后土出來
        if (s.roots[gt.id]) return;
        const first = !Object.keys(s.roots).length; s.roots[gt.id] = g.day(); if (first) s.root1 = g.day();
        if (first && !s.houtu && this.mode !== 'first') s.houtu = { gate: gt.id, due: U.r4(g.world.time + 2.5) };   // v0.10.7：后土在第一條根下，兩息半後開口
        g.toast(T_('若木之根', 'The root of a Ruomu tree', '若木の根'), T_('若木的根從頭頂垂下來，根梢開著若華，自己亮著——〈天問〉「羲和之未揚，若華何光？」這裡是地上那棵若木的正下方。土伯守在門口，不進來。' + (first ? '找到光了。' : ''), 'Ruomu roots hang from overhead, and at their tips the Ruo flowers glow on their own: “Before Xihe has risen, how does the Ruo flower shine?” (Tianwen). You are right under the Ruomu tree on the surface. The Tubo keeps the gate and does not come in.' + (first ? ' You have found light.' : ''), '若木の根が頭上から垂れ、根の先に若華が咲いて自ら光っている。〈天問〉「羲和の未だ揚がらざるに、若華何ぞ光る」。ここは表の若木の真下だ。土伯は門を守り、中へは入ってこない。' + (first ? '光を見つけた。' : '')), first ? 12000 : 6000, { k: 'event', seal: '若木' });
        if (g.save) g.save();
      },
      // ---------- 存讀 ----------
      serialize() {
        if (!this.back) return g.backRaw || undefined;
        return { v: 1, anchor: this.back.crackF || this.back.anchor, world: this.back.serialize(), ents: this.backEnts.serialize() };   // v0.10.39：錨點照舊記地上的地縫（紙背自己的是它的鏡像，讀回時再算）
      },
      load(s) {
        const p = g.player, b = s && s.back;
        if (b && typeof b === 'object' && Array.isArray(b.anchor)) {
          const st = this.st(); if (!st.crack) st.crack = [b.anchor[0] | 0, b.anchor[1] | 0];
          this.ensureBack(); try { this.back.restore(b.world || {}, s.brief && s.brief.day); } catch (e) { console.error(e); }
          this.unstray();   // v0.10.87
          this.back.time = g.front.time; try { this.backEnts.restore(b.ents); } catch (e) { /* ignore */ }
        }
        { const had = !!this.st().crack || Array.isArray(p.crack); if (p.key2 && p.gongStele) this.placeCrack();   // v0.10.48 自查：打完第一章才有第二章的舊存檔，地縫原本不出聲就開了
          if (!had && this.st().crack && !this.st().been) setTimeout(() => g.toast(T_('天柱下裂開了', 'The rift beneath the Pillar has opened', '天柱の下が裂けた'), g.keyText(), 16000, { k: 'sys' }), 2500); }
        this.applyKnots();   // v0.10.9 繫過的維：若華亮一點、斷維寫成結
        if (root.CH2_HUNDUN && root.CH2_HUNDUN.fixOld) { try { root.CH2_HUNDUN.fixOld(this); } catch (e) { console.error(e); } }   // v0.10.84（檢查報告 12-01 ③）舊存檔鑿完以後九格都是天窗：只留七竅
        { const st = this.st(); if (st.trust === undefined) st.trust = U.r4(TRUST.knot * this.knotCount() + (st.houtu && st.houtu.told ? TRUST.talk : 0)); const T0 = st.trees || {}; for (const id in T0) { const t = T0[id]; if (t && t.grown && this.back && this.back.get(t.x, t.y) !== '株') this.back.set(t.x, t.y, '株'); } }   // v0.10.12：v0.10.11 以前的存檔照繫過的維補交情
        { const st = this.st(); if (Array.isArray(st.keep) && st.keep.length) { const left = []; for (const it of st.keep) { if (it && G.item(it.n) && g.canAdd(it.n, it.c || 1)) g.addItem(it.n, it.c || 1); else if (it) left.push(it); } if (left.length) st.keep = left; else delete st.keep; } }   // v0.10.7：沒裝第二章時收起來的東西還回囊裡
        if (p.ch2 && p.ch2.side === 'back') {
          if (this.ensureBack()) { const x = p.x, y = p.y, ok = DB[this.back.get(x, y)] && DB[this.back.get(x, y)].walk > 0; const at = ok ? [x, y] : this.landing('back'); this.switchTo('back', at[0], at[1]); }
          else { p.ch2.side = 'front'; g.ch2Orphan && g.ch2Orphan(); }
        }
      },
      // ---------- 畫 ----------
      drawEnt(R, e, px, py, T, now) {   // 黃獸：一個淡金的大「獸」字，身下一圈暈；土伯：「伯」字帶角，身後拖著九屈的身子
        if (e.type === '土伯') return this.drawTubo(R, e, px, py, T, now);
        if (e.type === '后土' && !this.named()) { R.drawGlyph('土正', DB['后土'].ink, px, py, T * 0.55, 0, 1); return true; }   // v0.10.44 假名：識破以前，他在地上畫成「土正」
        if ((e.type === '窮奇' || e.type === '檮杌' || e.type === '饕餮') && root.CH2_XIONG) return root.CH2_XIONG.drawEnt(this, g, R, e, px, py, T, now);   // v0.10.40；v0.10.47 檮杌；v0.10.51 饕餮
        if (e.type === '玄蛇') {   // v0.10.11 玄蛇：浮上來才畫成「蛇」（沉著只畫水紋，在 drawLit）
          if (!(e.up > 0)) return true; const c = R.ctx; c.save(); c.strokeStyle = 'rgba(159,188,174,0.7)'; c.lineWidth = T * 0.14; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.283 + now * 2, rr = T * 0.42; const xx = px + Math.cos(a) * rr, yy = py + Math.sin(a) * rr * 0.6; if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy); } c.stroke(); c.restore();
          R.drawGlyph('蛇', '#9fbcae', px, py, T * 0.92, 0, 1); return true;
        }
        if (e.type === '玄豹') {   // v0.10.10 玄豹：在光裡才看得出是豹（光外的斑畫在 drawLit）；蓄勢時發紅
          const p = g.player, d = Math.hypot(e.x - p.x, e.y - p.y); if (d > g.lightRadius() + 0.5 && !e.leap) return true;
          const red = e.windT > 0 || e.leap; R.drawGlyph('豹', red ? '#ff6a4d' : '#c8ced6', px, py, T * 0.95, 0, 1);
          const c = R.ctx; c.save(); c.fillStyle = 'rgba(30,30,34,0.7)'; for (let i = 0; i < 5; i++) { const a = i * 1.3 + e.x, rr = T * 0.28; c.beginPath(); c.arc(px + Math.cos(a) * rr, py + Math.sin(a) * rr, T * 0.045, 0, 7); c.fill(); } c.restore();
          return true;
        }
        if (e.type === '玄狐') {   // v0.10.9 玄狐：學燈的時候只畫成一盞燈（光畫在 drawLit），走近了才看得出是狐
          const p = g.player, d = U.cheb(e.x, e.y, p.x, p.y); if (e.lure && d > FOX.near - 1) return true;
          const c = R.ctx, run = e.flee > 0; c.save(); c.strokeStyle = 'rgba(159,179,200,0.55)'; c.lineWidth = T * 0.16; c.lineCap = 'round'; c.beginPath(); const tx = -(e.fx || 1), ty = -(e.fy || 0); c.moveTo(px + tx * T * 0.25, py + ty * T * 0.25); c.quadraticCurveTo(px + tx * T * 0.7, py + ty * T * 0.7 - T * 0.35, px + tx * T * (run ? 1.1 : 0.8), py + ty * T * (run ? 1.1 : 0.8)); c.stroke(); c.restore();   // 蓬尾
          R.drawGlyph('狐', '#b7c7d8', px, py, T * 0.9, 0, 1); return true;
        }
        if (e.type === '噎鳴') {   // v0.10.12 噎鳴：淡青的「鳴」字，身旁一圈十二點（地下的鐘），亮的那一點照地上的時辰走
          const c = R.ctx, hr = Math.floor(((g.dayT() * 24 + 1) % 24) / 2); c.save();
          for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + i / 12 * 6.283, rr = T * 0.72, on = i === hr; c.fillStyle = on ? 'rgba(236,244,206,1)' : 'rgba(207,220,180,0.45)'; c.beginPath(); c.arc(px + Math.cos(a) * rr, py + Math.sin(a) * rr, T * (on ? 0.07 : 0.045), 0, 7); c.fill(); }
          c.restore(); R.drawGlyph('鳴', '#cfdcb4', px, py + Math.sin(now * 1.6 + e.x) * 0.8, T * 0.86, 0, 1); return true;
        }
        if (e.type === '后土') {   // v0.10.7 后土：土色的「后」字，身下一圈暗暗的暈，背著人
          const c = R.ctx; c.save(); c.globalAlpha = 0.22; const gr = c.createRadialGradient(px, py, 0, px, py, T * 1.1); gr.addColorStop(0, 'rgba(217,192,138,0.9)'); gr.addColorStop(1, 'rgba(217,192,138,0)'); c.fillStyle = gr; c.fillRect(px - T * 1.2, py - T * 1.2, T * 2.4, T * 2.4); c.restore();
          R.drawGlyph('后', '#d9c08a', px, py, T * 1.1, 0, 0.95); return true;
        }
        if (e.type !== '黃獸') return false;
        const c = R.ctx; c.save(); c.globalAlpha = 0.25; const gr = c.createRadialGradient(px, py, 0, px, py, T * 0.9); gr.addColorStop(0, 'rgba(231,198,106,0.9)'); gr.addColorStop(1, 'rgba(231,198,106,0)'); c.fillStyle = gr; c.fillRect(px - T, py - T, T * 2, T * 2); c.restore();
        R.drawGlyph('獸', '#e7c66a', px, py + Math.sin(now * 1.2 + e.x) * 1.2, T * 1.08, 0, 1);
        return true;
      },
      drawTubo(R, e, px, py, T, now) {
        const c = R.ctx, ox = px - (e.rx + 0.5) * T, oy = py - (e.ry + 0.5) * T, red = e.warnT > 0 || !!e.fast, col = red ? '#ff6a4d' : '#e0846c';
        const tr0 = (e.trail || []).slice(1, (e.segs || TUBO.segs));
        c.save();
        if (tr0.length) {   // 脊：從頭穿過每一節，九屈的身子連成一條
          c.strokeStyle = 'rgba(224,132,108,0.32)'; c.lineWidth = T * 0.24; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); c.moveTo(px, py);
          for (let i = 0; i < tr0.length; i++) { const [tx, ty] = tr0[i]; c.lineTo(ox + (tx + 0.5) * T, oy + (ty + 0.5) * T + Math.sin(now * 3 + i) * 1.2); }
          c.stroke();
        }
        for (let i = tr0.length - 1; i >= 0; i--) {   // 身子：一節一節的墨團，越後越小
          const [tx, ty] = tr0[i], k = 1 - i / (TUBO.segs + 2), bx = ox + (tx + 0.5) * T, by = oy + (ty + 0.5) * T + Math.sin(now * 3 + i) * 1.2;
          c.globalAlpha = 0.85; c.fillStyle = 'rgba(224,132,108,0.22)'; c.beginPath(); c.arc(bx, by, T * 0.42 * k, 0, 7); c.fill();
          c.strokeStyle = 'rgba(224,132,108,0.8)'; c.lineWidth = 1.5; c.beginPath(); c.arc(bx, by, T * 0.3 * k, 0, 7); c.stroke();
        }
        c.globalAlpha = 0.3; const gr = c.createRadialGradient(px, py, 0, px, py, T * 0.85); gr.addColorStop(0, 'rgba(224,132,108,0.8)'); gr.addColorStop(1, 'rgba(224,132,108,0)'); c.fillStyle = gr; c.fillRect(px - T, py - T, T * 2, T * 2);
        c.restore();
        const shake = e.fast ? Math.sin(now * 30) * 0.8 : 0, sz = e.warnT > 0 ? 0.85 : e.stunT > 0 ? 0.92 : 1;
        R.drawGlyph('伯', col, px + shake, py, T * 1.02 * sz, e.stunT > 0 ? Math.sin(now * 9) * 0.12 : 0, 1);
        c.save(); c.strokeStyle = col; c.lineWidth = 2; c.lineCap = 'round';   // 角（「其角觺觺」）
        for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(px + shake + sx * T * 0.2, py - T * 0.42); c.quadraticCurveTo(px + shake + sx * T * 0.42, py - T * 0.6, px + shake + sx * T * 0.34, py - T * 0.78); c.stroke(); }
        c.restore();
        return true;
      },
      // ---------- v0.10.31 石壁打不碎：鏗的一聲，迸幾點火星，壁字一震、白一下，聲音沿著石壁傳開 ----------
      // 不耗力、不磨工具、壁一格不少。拿著工具是「鏗」、徒手是「咚」；頭一回多說一句壁是怎麼來的。土伯衝撞撞上壁也演（不說話）。
      hitWall(x, y) {
        const p = g.player, hard = !!(g.heldTool && g.heldTool());
        if (!this.wallRing(x, y, p.fx, p.fy, hard)) return;
        this.wallSound(hard);
        const s = this.st(), ch = this.back && this.back.get(x, y), snd = hard ? T_('鏗——', 'Clang! ', 'カーン——') : T_('咚——', 'Thud. ', 'ゴツン——');
        if (ch === '骨') { g.message(snd + T_('骨縫紋絲不動。紙背三塊之間的骨，犬牙交錯地咬著，比壁還硬。', 'The bone seam doesn’t budge. Where the three plates of the back meet, the bone bites together tooth by tooth, harder than any wall.', '骨の縫い目はびくともしない。紙の裏の三枚がかみ合う骨で、壁より硬い。')); return; }   // v0.10.39
        if (ch === '關') {   // v0.10.48 自查：原本寫「那一塊塊尖」，讀起來像對面那一塊；照這道關寫明是哪一塊（0-2 由大玄的窮奇卡著、2-1 由玄丘的檮杌）
          const gt = ((this.back.P && this.back.P.gates) || []).find(t => Math.abs(x - t.x) <= 3 && Math.abs(y - t.y) <= 3), pn = gt ? this.plateName(gt.a) : '';
          g.message(snd + (pn ? T_('關卡死了。骨縫裡這一道關，要等' + pn + '塊尖的東西倒了才鬆開。', 'The gate is jammed. This gate in the bone seam will only loosen once the thing at the tip of ' + pn + ' has fallen.', '関は挟まって動かない。骨の縫い目のこの関は、' + pn + 'の先にいるものが倒れてはじめて緩む。') : T_('關卡死了。骨縫裡這一道關，要等塊尖的東西倒了才鬆開。', 'The gate is jammed. This gate in the bone seam will only loosen once the thing at a plate’s tip has fallen.', '関は挟まって動かない。骨の縫い目のこの関は、板の先にいるものが倒れてはじめて緩む。'))); return; }
        if (ch === '囟') { g.message(snd + T_('囟。三塊骨在紙背正中長攏的地方，打不開。', 'The fontanel: where the three plates of bone grow together at the centre of the back. It won’t open.', '囟。三枚の骨が紙の裏の真ん中で合わさる所で、開かない。')); return; }
        const first = !s.wallTold; s.wallTold = 1;
        g.message(hard
          ? (first ? T_('鏗——石壁紋絲不動。紙背的壁是地上的字化成泥、一層一層壓成的，鑿不開，只能繞著走。', 'Clang! The stone wall doesn’t budge. It was pressed layer upon layer from the words above that melted into mud; no tool cuts it. Go around.', 'カーン——石壁はびくともしない。表の字が泥に溶け、幾重にも押し固められたもので、削れない。回り道をしよう。') : T_('鏗——石壁紋絲不動。', 'Clang! The stone wall doesn’t budge.', 'カーン——石壁はびくともしない。'))
          : (first ? T_('咚——石壁紋絲不動。紙背的壁是地上的字化成泥、一層一層壓成的，鑿不開，只能繞著走。', 'Thud. The stone wall doesn’t budge. It was pressed layer upon layer from the words above that melted into mud; no tool cuts it. Go around.', 'ゴツン——石壁はびくともしない。表の字が泥に溶け、幾重にも押し固められたもので、削れない。回り道をしよう。') : T_('咚——石壁紋絲不動。', 'Thud. The stone wall doesn’t budge.', 'ゴツン——石壁はびくともしない。')));
      },
      wallRing(x, y, dx, dy, hard) {   // 記下一下（畫面在 jig() 與 drawWallHits()）；同一格剛演過就不疊，回 false
        const H = this.wallHits || (this.wallHits = []);
        if (H.some(h => h.x === x && h.y === y && h.t < WALL_HIT.gap)) return false;
        H.push({ x, y, dx: Math.sign(dx) || 0, dy: Math.sign(dy) || 0, hard: !!hard, t: 0, seed: (x * 73856093 ^ y * 19349663 ^ (H.length + 1) * 83492791) >>> 0 });
        if (H.length > 6) H.shift();
        return true;
      },
      wallTick(dt) { for (const h of this.wallHits) h.t += dt; this.wallHits = this.wallHits.filter(h => h.t < WALL_HIT.dur); },
      wallSound(hard) {   // 石頭的悶響＋一點碎響；拿著工具另有幾個不成倍數的泛音（鏗）
        if (!root.SFX || !SFX.play) return;
        SFX.play((c, o, t) => {
          const tone = (f, dur, v, type, to) => { const os = c.createOscillator(), gn = c.createGain(); os.type = type || 'sine'; os.frequency.setValueAtTime(f, t); if (to) os.frequency.exponentialRampToValueAtTime(to, t + dur); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(v, t + 0.004); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur); os.connect(gn); gn.connect(o); os.start(t); os.stop(t + dur + 0.05); };
          tone(hard ? 150 : 110, 0.22, 0.34, 'sine', 58);
          if (SFX.noiseBuf) { const src = c.createBufferSource(), f = c.createBiquadFilter(), gn = c.createGain(); src.buffer = SFX.noiseBuf; f.type = 'bandpass'; f.frequency.value = hard ? 3200 : 900; f.Q.value = hard ? 2.5 : 1; gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(hard ? 0.32 : 0.2, t + 0.003); gn.gain.exponentialRampToValueAtTime(0.0001, t + (hard ? 0.06 : 0.09)); src.connect(f); f.connect(gn); gn.connect(o); src.start(t); src.stop(t + 0.15); }
          if (hard) for (const [f, v, d] of [[1240, 0.07, 0.55], [1835, 0.045, 0.4], [2610, 0.03, 0.3], [3390, 0.018, 0.22]]) tone(f * (0.98 + Math.random() * 0.04), d, v, 'sine');
        });
      },
      jig() {   // 給 render.js：這一幀哪幾格的字要挪（[dx, dy, 轉]，dx dy 以格計）；沒有就回 null
        const H = this.wallHits; if (!H || !H.length || !g.under()) return null;
        const B = this.back, m = new Map(), W = WALL_HIT;
        for (const h of H) for (let j = -W.ring; j <= W.ring; j++) for (let i = -W.ring; i <= W.ring; i++) {
          const d = Math.hypot(i, j); if (d > W.ring + 0.01) continue;
          const X = h.x + i, Y = h.y + j; if (B.get(X, Y) !== '壁') continue;
          const lt = h.t - d * W.wave; if (lt < 0 || lt > W.shake) continue;
          const k = Math.pow(1 - lt / W.shake, 2) * (d ? 0.22 * (1 - d / (W.ring + 1)) : 1), w = Math.sin(lt * W.hz * 6.2832);
          const push = d ? 0 : 0.6 * Math.max(0, 1 - lt / 0.06);   // 正中那一格先往裡一頓，再來回震
          const key = U.key(X, Y), o = m.get(key) || [0, 0, 0];
          o[0] += (h.dx * (push + w) + (h.dy ? w * 0.35 : 0)) * W.amp * k; o[1] += (h.dy * (push + w) + (h.dx ? w * 0.35 : 0)) * W.amp * k; o[2] += w * 0.05 * k; m.set(key, o);
        }
        return m.size ? m : null;
      },
      drawWallHits(R, c, T, ox, oy, jig) {
        const B = this.back, W = WALL_HIT, rr = (sd, i) => { const v = Math.sin(i * 12.9898 + sd * 0.0078233) * 43758.5453; return v - Math.floor(v); };
        const at = (X, Y) => {   // 照 render.js 畫地上的字那一套算出壁字的位置、大小、轉角（加上這一幀的震）
          const r = U.hash2(X, Y, 99), j = jig && jig.get(U.key(X, Y));
          return [ox + X * T + T / 2 + ((r >>> 16) & 255) / 255 * 4 - 2 + (j ? j[0] * T : 0), oy + Y * T + T / 2 + ((r >>> 24) & 255) / 255 * 4 - 2 + (j ? j[1] * T : 0), T * (0.84 + ((r >>> 8) & 255) / 255 * 0.16) * DB['壁'].vis[0], ((r & 255) / 255 - 0.5) * 0.16 + (j ? j[2] : 0)];
        };
        const bright = (ch, col, x, y, sz, rot, a) => { const b = R.back; R.back = false; try { R.drawGlyph(ch, col, x, y, sz, rot, a); } finally { R.back = b; } };   // 不走紙背的配色，畫亮白的
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const h of this.wallHits) {
          // 聲音沿著石壁傳開：三格內的壁照遠近先後白一下，正中那格最亮
          for (let j = -W.ring; j <= W.ring; j++) for (let i = -W.ring; i <= W.ring; i++) {
            const d = Math.hypot(i, j); if (d > W.ring + 0.01) continue;
            const X = h.x + i, Y = h.y + j; if (B.get(X, Y) !== '壁') continue;
            const lt = h.t - d * W.wave; if (lt < 0 || lt > W.glow) continue;
            const a = Math.sin(Math.PI * lt / W.glow) * (d ? 0.42 * (1 - d / (W.ring + 1)) : 0.75) * (h.hard ? 1 : 0.7); if (a < 0.02) continue;
            const q = at(X, Y); bright('壁', '#f6f1e2', q[0], q[1], q[2], q[3], a);
          }
          const sx = ox + (h.x + 0.5 - h.dx * 0.48) * T, sy = oy + (h.y + 0.5 - h.dy * 0.48) * T;   // 碰到的那一點：壁朝人的那一面
          if (h.t < 0.12) { const k = 1 - h.t / 0.12, rad = T * (0.25 + 0.45 * (1 - k)), gr = c.createRadialGradient(sx, sy, 0, sx, sy, rad); gr.addColorStop(0, 'rgba(255,246,222,' + (0.85 * k).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,246,222,0)'); c.fillStyle = gr; c.fillRect(sx - rad, sy - rad, rad * 2, rad * 2); }
          const base = Math.atan2(-h.dy, -h.dx);   // 火星往人這邊彈回來
          for (let i = 0; i < (h.hard ? W.sparks : 5); i++) {
            const life = h.hard ? 0.22 + rr(h.seed, i * 3) * 0.3 : 0.35 + rr(h.seed, i * 3) * 0.25; if (h.t > life) continue;
            const ang = base + (rr(h.seed, i * 3 + 1) - 0.5) * 2.6, sp = (h.hard ? 3.2 + rr(h.seed, i * 3 + 2) * 4.2 : 0.6 + rr(h.seed, i * 3 + 2) * 0.8) * T, k = h.t / life;
            const dist = (tt) => sp * tt * (1 - tt / (2 * life));   // 越飛越慢
            const x1 = sx + Math.cos(ang) * dist(h.t), y1 = sy + Math.sin(ang) * dist(h.t);
            if (h.hard) { const t0 = Math.max(0, h.t - 0.05), x0 = sx + Math.cos(ang) * dist(t0), y0 = sy + Math.sin(ang) * dist(t0), a = (1 - k * k).toFixed(3);   // 一道拖著尾巴的火星：頭白、越飛越橘
              c.lineCap = 'round'; c.strokeStyle = 'rgba(255,' + Math.round(200 - 80 * k) + ',' + Math.round(120 - 90 * k) + ',' + (0.55 * (1 - k * k)).toFixed(3) + ')'; c.lineWidth = Math.max(2, T * 0.085); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
              c.strokeStyle = 'rgba(255,248,226,' + a + ')'; c.lineWidth = Math.max(1, T * 0.035); c.beginPath(); c.moveTo((x0 + x1) / 2, (y0 + y1) / 2); c.lineTo(x1, y1); c.stroke(); }
            else { c.fillStyle = 'rgba(200,196,186,' + (0.45 * (1 - k)).toFixed(3) + ')'; c.beginPath(); c.arc(x1, y1, T * (0.04 + 0.05 * k), 0, 7); c.fill(); }   // 徒手：一點石粉
          }
        }
        c.globalCompositeOperation = 'source-over';
        for (const h of this.wallHits) {   // 「鏗」（徒手「咚」）從碰到的地方浮起來、淡掉
          if (h.t > 0.75) continue;
          const k = h.t / 0.75, ch = h.hard ? ((root.I18N && I18N.t) ? I18N.t('鏗') : '鏗') : '咚';
          const bx = ox + (h.x + 0.5 - h.dx * 0.48) * T + (h.dy ? T * 0.62 : 0), by = oy + (h.y + 0.5 - h.dy * 0.48) * T - (h.dy ? 0 : T * 0.72);   // 碰到那一點的上方（面朝上下時在旁邊），不壓在人字上
          bright(ch, h.hard ? '#f3e7c8' : '#d9d4c8', bx, by - T * 0.45 * k, T * (0.4 + 0.08 * Math.min(1, h.t * 8)), 0, Math.min(1, h.t * 10) * (1 - k * k) * 0.95);
        }
        c.restore();
      },
      drawLit(R, ox, oy, x0, x1, y0, y1, now) {   // 畫在夜色上面的：若華旁的螢、衝撞的預告、身上的血手印
        const c = R.ctx, T = R.T || R.tile || 32, B = this.back, p = g.player; if (!B) return;
        c.save();
        for (const gt of B.gates) {   // 螢：繞著若華飛，一明一滅
          if (gt.x < x0 - 6 || gt.x > x1 + 6 || gt.y < y0 - 6 || gt.y > y1 + 6) continue;
          const nFly = this.flies(gt);   // v0.10.7 捉走的少畫幾隻
          for (let i = 0; i < nFly; i++) {
            const h = (k) => rnd(gt.x * 31 + i, gt.y * 17 + k, 21), ax = 1.2 + h(1) * 2.6, ay = 0.8 + h(2) * 1.8, w1 = 0.15 + h(3) * 0.35, w2 = 0.12 + h(4) * 0.3;
            const fx = gt.x + 0.5 + Math.sin(now * w1 + h(5) * 6.28) * ax + Math.sin(now * w1 * 2.3 + h(9) * 6.28) * 0.4, fy = gt.y - 0.4 + Math.cos(now * w2 + h(6) * 6.28) * ay;
            const blink = Math.max(0, Math.sin(now * (0.9 + h(7) * 1.4) + h(8) * 6.28)); if (blink < 0.05) continue;
            const sx = ox + fx * T, sy = oy + fy * T, rr = T * (0.1 + 0.08 * blink);
            const gr = c.createRadialGradient(sx, sy, 0, sx, sy, rr * 3); gr.addColorStop(0, 'rgba(' + FIREFLY.col + ',' + (0.9 * blink) + ')'); gr.addColorStop(0.35, 'rgba(' + FIREFLY.col + ',' + (0.35 * blink) + ')'); gr.addColorStop(1, 'rgba(' + FIREFLY.col + ',0)');
            c.fillStyle = gr; c.fillRect(sx - rr * 3, sy - rr * 3, rr * 6, rr * 6);
          }
        }
        { const f = this.st().flip, o = this.riftO(); if (f && !f.done && o) {   // v0.10.14 四股繩從地縫往四角拉，繃得發亮、越翻越緊；剪斷的鬆垂在地上
          const sx0 = ox + (o.x + 0.5) * T, sy0 = oy + (o.y + 0.5) * T, L = BOUT.reach;
          for (const [id, dx, dy] of STRANDS) {
            c.save(); c.lineCap = 'round';
            if ((f.cut || {})[id]) { c.strokeStyle = 'rgba(232,217,180,0.4)'; c.lineWidth = T * 0.08; c.beginPath(); c.moveTo(sx0, sy0); c.quadraticCurveTo(sx0 + dx * T * 1.2, sy0 + dy * T * 2.4, sx0 + dx * T * 2.2, sy0 + dy * T * 1.6); c.stroke(); }
            else if (f.stag > 0) { c.strokeStyle = 'rgba(232,217,180,0.5)'; c.lineWidth = T * 0.08; c.beginPath(); c.moveTo(sx0, sy0); c.quadraticCurveTo(sx0 + dx * T * L * 0.5, sy0 + dy * T * L * 0.5 + T * 1.2, sx0 + dx * T * L, sy0 + dy * T * L); c.stroke(); }   // v0.10.45 他鬆手：繩垂下來
            else { const warn = this.snapWarn(), lash = now - (this.snapAt || -9) < 0.35, tw = Math.sin(now * (warn ? 60 : 30) + dx * 3 + dy) * (warn ? 2.2 : 0.8) * Math.max(f.p, warn ? 0.6 : 0); c.strokeStyle = lash ? 'rgba(255,236,200,0.95)' : warn ? 'rgba(226,74,52,' + (0.65 + 0.3 * Math.abs(Math.sin(now * 12))).toFixed(3) + ')' : 'rgba(240,214,150,' + (0.55 + 0.35 * f.p).toFixed(3) + ')'; c.lineWidth = T * (lash ? 0.26 : warn ? 0.18 : 0.1 + 0.06 * f.p); c.beginPath(); c.moveTo(sx0, sy0); c.lineTo(sx0 + dx * T * L + tw, sy0 + dy * T * L - tw); c.stroke(); }   // v0.10.45 要繃了：發紅抖；繃的那一下一道白光
            c.restore();
          }
        } }
        { const TR = this.st().trees || {}, k = this.sun(), col = TREE.col.join(','); for (const id in TR) {   // v0.10.12 長明株：長成了一道天光從上頭漏下來（地上白天濃、入夜淡，光裡有塵）；還在長的一根細莖往上伸
          const t = TR[id]; if (!t || !isFinite(t.x) || !isFinite(t.y) || t.x < x0 - 3 || t.x > x1 + 3 || t.y < y0 - 1 || t.y > y1 + 30) continue;   // v0.10.31：沒有座標的紀錄（壞檔、測試留下的）跳過，原本整幀畫不出來
          const sx = ox + (t.x + 0.5) * T, sy = oy + (t.y + 0.5) * T;
          if (!t.grown) { const pr = Math.max(0, Math.min(1, (g.day() - t.day + g.dayT()) / TREE.grow)), L = T * (0.5 + 4 * pr); c.strokeStyle = 'rgba(251,231,166,' + (0.25 + 0.3 * pr) + ')'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx, sy - T * 0.3); c.quadraticCurveTo(sx + Math.sin(now + t.x) * T * 0.15, sy - T * 0.3 - L * 0.5, sx, sy - T * 0.3 - L); c.stroke(); continue; }
          const top = oy + y0 * T - T, a = 0.035 + 0.1 * k, wb = T * 1.5, wt = T * 0.8;
          for (const q of [1.7, 1, 0.45]) {   // 三層疊出來：中間濃、邊上淡，不是一道硬邊的探照燈
            const gr = c.createLinearGradient(0, top, 0, sy); gr.addColorStop(0, 'rgba(' + col + ',0)'); gr.addColorStop(0.35, 'rgba(' + col + ',' + (a * 0.6).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + col + ',' + a.toFixed(3) + ')');
            c.fillStyle = gr; c.beginPath(); c.moveTo(sx - wt * q / 2, top); c.lineTo(sx + wt * q / 2, top); c.lineTo(sx + wb * q / 2, sy + T * 0.2); c.lineTo(sx - wb * q / 2, sy + T * 0.2); c.closePath(); c.fill();
          }
          for (let i = 0; i < 7; i++) { const h = (q) => rnd(t.x * 7 + i, t.y * 5 + q, 41), fy = (now * (0.05 + h(1) * 0.06) + h(2)) % 1, yy = top + (sy - top) * fy, xx = sx + (h(3) - 0.5) * (wt + (wb - wt) * fy) * 0.8; c.fillStyle = 'rgba(' + col + ',' + (a * 2.2 * Math.sin(fy * 3.14)).toFixed(3) + ')'; c.beginPath(); c.arc(xx, yy, T * 0.035, 0, 7); c.fill(); }
        } }
        { const lr = g.lightRadius(); for (const e of this.backEnts.list) {   // v0.10.11 沉著的玄蛇：燈照得到的地方有一圈圈水紋
          if (e.type !== '玄蛇' || e.up > 0 || e.x < x0 - 1 || e.x > x1 + 1 || e.y < y0 - 1 || e.y > y1 + 1 || Math.hypot(e.x - p.x, e.y - p.y) > lr) continue;
          const sx = ox + (e.rx + 0.5) * T, sy = oy + (e.ry + 0.5) * T; for (let i = 0; i < 2; i++) { const ph = ((now * 0.6 + i * 0.5 + e.x * 0.13) % 1); c.strokeStyle = 'rgba(190,214,226,' + (0.35 * (1 - ph)) + ')'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(sx, sy, T * (0.15 + ph * 0.45), T * (0.08 + ph * 0.25), 0, 0, 7); c.stroke(); }
        } }
        { const lr = g.lightRadius(); for (const e of this.backEnts.list) {   // v0.10.10 光外的玄豹：身上的斑像散落的光點，一閃一閃；蓄勢時亮兩點紅眼
          if (e.type !== '玄豹' || e.leap || e.x < x0 - 2 || e.x > x1 + 2 || e.y < y0 - 2 || e.y > y1 + 2 || Math.hypot(e.x - p.x, e.y - p.y) <= lr + 0.5) continue;
          const sx = ox + (e.rx + 0.5) * T, sy = oy + (e.ry + 0.5) * T;
          if (e.windT > 0) { for (const dx of [-0.12, 0.12]) { const gr = c.createRadialGradient(sx + dx * T, sy - T * 0.1, 0, sx + dx * T, sy - T * 0.1, T * 0.18); gr.addColorStop(0, 'rgba(255,80,60,0.95)'); gr.addColorStop(1, 'rgba(255,80,60,0)'); c.fillStyle = gr; c.fillRect(sx + dx * T - T * 0.2, sy - T * 0.3, T * 0.4, T * 0.4); } continue; }
          for (let i = 0; i < 4; i++) { const h = (q) => rnd(e.x * 13 + i, e.y * 7 + q, 33), bl = Math.max(0, Math.sin(now * (0.6 + h(1)) + h(2) * 6.28)); if (bl < 0.2) continue; const dx = (h(3) - 0.5) * 0.9, dy = (h(4) - 0.5) * 0.7; c.fillStyle = 'rgba(200,214,190,' + (0.18 * bl) + ')'; c.beginPath(); c.arc(sx + dx * T, sy + dy * T, T * 0.05, 0, 7); c.fill(); }
        } }
        for (const e of this.backEnts.list) {   // v0.10.9 學燈的玄狐：遠遠看是一盞暖黃的燈，一明一暗像燭火
          if (e.type !== '玄狐' || !e.lure || U.cheb(e.x, e.y, p.x, p.y) <= FOX.near - 1 || e.x < x0 - 2 || e.x > x1 + 2 || e.y < y0 - 2 || e.y > y1 + 2) continue;
          const sx = ox + (e.rx + 0.5) * T, sy = oy + (e.ry + 0.5) * T, fl = 0.85 + 0.15 * Math.sin(now * 9 + e.x), rr = T * 2.2 * fl;
          const gr = c.createRadialGradient(sx, sy, 0, sx, sy, rr); gr.addColorStop(0, 'rgba(255,214,140,0.85)'); gr.addColorStop(0.25, 'rgba(255,192,96,0.35)'); gr.addColorStop(1, 'rgba(255,192,96,0)'); c.fillStyle = gr; c.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
          R.drawGlyph('燈', '#ffd27a', sx - T * 0.5 + T * 0.5, sy, T * 0.8, 0, 0.9);
        }
        if (this.mode === 'first' && B.anchor) {   // v0.10.8 只到第一段：圈的邊上點一排淡淡的墨點，人走近了才看得見
          const R0 = this.fenceR(), cx0 = B.anchor[0] + 1, cy0 = B.anchor[1] + 1;
          if (Math.abs(Math.hypot(p.x - cx0, p.y - cy0) - R0) < 9) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const dd = Math.hypot(x - cx0, y - cy0); if (dd <= R0 || dd > R0 + 1 || U.cheb(x, y, p.x, p.y) > 6) continue;
            const dch = DB[B.get(x, y)]; if (!dch || !(dch.walk > 0)) continue;
            c.fillStyle = 'rgba(244,234,210,' + (0.22 + 0.1 * Math.sin(now * 2 + x + y)) + ')'; c.beginPath(); c.arc(ox + (x + 0.5) * T, oy + (y + 0.5) * T, T * 0.07, 0, 7); c.fill();
          }
        }
        if (this.st().blood && !p.dead) {   // 血手印：人肩上一個發紅的「手」
          const px = ox + (p.rx + 0.5) * T, py = oy + (p.ry + 0.5) * T, a = 0.55 + 0.25 * Math.sin(now * 3);
          R.drawGlyph('手', '#c0392b', px + T * 0.36, py - T * 0.34, T * 0.42, -0.3, a);
        }
        c.restore();
        if (this.wallHits && this.wallHits.length) this.drawWallHits(R, c, T, ox, oy, this.jig());   // v0.10.31 打不碎的石壁
        if (root.CH2_XIONG) root.CH2_XIONG.drawLit(this, g, R, ox, oy, now);   // v0.10.40 窮奇撲首的「首」、翼越的影子
        if (root.CH2_HUNDUN) root.CH2_HUNDUN.drawLit(this, g, R, ox, oy, now);   // v0.10.60 渾敦、竅、天窗、預告、跟拍子亮的地圈
        if (root.CH2_CORNERS) root.CH2_CORNERS.drawLit(this, g, R, ox, oy, x0, x1, y0, y1, now);   // v0.10.22 石下的玄狐、狐燈、反字、漂來的東西、斗柄指著的那一角
      },
    };
    return C;
  }

  root.CH2 = { attach, BackWorld, TILES, CRACK, TRUST, TREE, JOBS, FLIP, STRANDS, WINTER, BOUT };
})(window);

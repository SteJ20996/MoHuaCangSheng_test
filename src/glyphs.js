// glyphs.js —— 字庫、物品與工具、配方、地貌生成、碑與地標
// 這是整個遊戲的「物理法則」：每個字是什麼、能不能走、取了得到什麼、多久長回來，以及東西怎麼造出來。
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const U = root.U;

  const INK = {
    black: '#1c1a17', water: '#2f5878', deep: '#223f5a', rock: '#4a4f5c', snow: '#7f8ea3',
    plant: '#263428', forest: '#1b261d', red: '#b4392a', gold: '#9c6d12', qing: '#2a6f7a', brown: '#5a3e2b',
    sand: '#8d7a4b', ash: '#6f6a66', soil: '#6b4a2f', field: '#4f5a2f', beast: '#2a2320', ghost: '#3b3550', cotton: '#6f6a5a', brick: '#7a4a35', hemp: '#5a6a3a', bog: '#4d4a2c',
    desert: '#9a7f45', lava: '#c2461f', basalt: '#3d3a40', obsidian: '#2b2133', river: '#3a6f92', spring: '#4f8aa0', cave: '#3a3028',   // v0.7 外島的新地形
    azure: '#24766b'   // v0.8 東海青龍
  };

  // 字庫（地上的格子）。欄位：
  //   s 筆畫；walk 通行倍率（0 不可通行）；kind 類別；flam 可燃；light 夜間照亮半徑；shelter 屋內；gate 人能過獸不能
  //   yield 取它得到什麼；time 徒手幾息；fast 用哪種工具快一倍；need 非用哪種工具不可；to 取走後變成什麼（預設白）；regrow 幾秒後長回來
  //   place 能否從囊中放回地上；onWater 只能放在淺水上；food 可食
  const DB = {
    '白': { s: 5, walk: 1.0, kind: 'blank', flavor: '未著一墨的紙。', enFlavor: 'Paper without a drop of ink.' },
    // —— 地面
    '田': { s: 5, walk: 1.5, kind: 'ground', ink: INK.field, yield: { '土': 1 }, time: 1.0, flavor: '耕過的地，走得快。拿著五穀面向它按 F 下種（看節氣）；墨色越深地力越厚。', enFlavor: 'Tilled ground; quick to walk on. Hold one of the five grains, face it and press F to sow (mind the solar term). The darker the ink, the higher the fertility.' },
    // —— 五穀（v0.9.18）：田裡的苗、秀、熟了的穀（字就是那種穀）、遺穗。種的是什麼記在 world.crops；野生的苗田（底稿是田的一片片）照節氣，見 world.wildGlyph()
    '苗': { s: 9, walk: 1.5, kind: 'ground', crop: 1, flam: 0.05, ink: '#3f6a2a', flavor: '苗，艸生於田者（《說文》）。還在長，熟了才收得到；拿著鋤面向它按 E 拔掉。', enFlavor: '「苗，艸生於田者。」 — “Seedlings: grass growing in a field.” (Shuowen) Still growing; you can reap only once it ripens. Hold a hoe, face it and press E to pull it up.' },
    '秀': { s: 7, walk: 1.0, kind: 'ground', crop: 2, flam: 0.15, ink: '#66752a', flavor: '抽穗了，快熟了。「苗而不秀者有矣夫！秀而不實者有矣夫！」（《論語·子罕》）', enFlavor: 'In ear, nearly ripe. 「苗而不秀者有矣夫！秀而不實者有矣夫！」 — “There are sprouts that never come into ear, and ears that never bear grain!” (Analects)' },
    '稻': { s: 15, walk: 1.0, kind: 'ground', crop: 3, flam: 0.3, ink: INK.gold, flavor: '熟了的稻。面向按 E 收割。', enFlavor: 'Ripe rice. Face it and press E to reap.' },
    '黍': { s: 12, walk: 1.0, kind: 'ground', crop: 3, flam: 0.3, ink: INK.gold, flavor: '熟了的黍。面向按 E 收割。', enFlavor: 'Ripe broomcorn millet. Face it and press E to reap.' },
    '稷': { s: 15, walk: 1.0, kind: 'ground', crop: 3, flam: 0.3, ink: INK.gold, flavor: '熟了的稷（粟）。面向按 E 收割。', enFlavor: 'Ripe foxtail millet. Face it and press E to reap.' },
    '麥': { s: 11, walk: 1.0, kind: 'ground', crop: 3, flam: 0.3, ink: INK.gold, flavor: '熟了的麥。「麥秋至」（小滿三候）。面向按 E 收割。', enFlavor: 'Ripe wheat. 「麥秋至」 — “Wheat harvest comes” (third pentad of Grain Buds). Face it and press E to reap.' },
    '菽': { s: 12, walk: 1.0, kind: 'ground', crop: 3, flam: 0.3, ink: INK.gold, flavor: '熟了的菽（豆）。面向按 E 收割。', enFlavor: 'Ripe beans. Face them and press E to reap.' },
    '穗': { s: 17, walk: 1.2, kind: 'ground', crop: 4, flam: 0.2, ink: INK.sand, flavor: '落在田裡的穗。「彼有遺秉，此有滯穗」（《詩·小雅·大田》）。面向按 E 拾一把。', enFlavor: 'Ears of grain left lying in the field. 「彼有遺秉，此有滯穗」 — “Here a forgotten sheaf, there a stray ear.” (Book of Songs) Face it and press E to gather a handful.' },
    '土': { s: 3, walk: 1.0, kind: 'ground', ink: INK.soil, yield: { '土': 1 }, time: 1.0, place: true, flavor: '泥土。二土一草可成磚；用鋤鋤之成田。', enFlavor: 'Earth. Two earth and one grass make a brick; hoe it to make a field.' },
    '沙': { s: 7, walk: 1.2, kind: 'ground', ink: INK.sand, yield: { '沙': 1 }, time: 0.8, place: true, flavor: '沙。三沙入旺灶，燒成兩個玻璃瓶。', enFlavor: 'Sand. Three sand in a blazing stove make two glass bottles.' },
    '礫': { s: 20, walk: 1.0, kind: 'ground', ink: INK.rock, yield: { '石子': 2 }, time: 1.0, to: '沙', flavor: '碎石地（礫，音同「力」）。石子是磨刀石，也是火把的火心。', enFlavor: 'Gravel. Pebbles are whetstones, and the core of a torch.' },
    '灰': { s: 6, walk: 1.0, kind: 'ground', ink: INK.ash, yield: { '灰': 1 }, time: 0.6, to: '土', flavor: '火後餘燼，久之化土。取之得草木灰，撒在田裡地力 +1。', enFlavor: 'What a fire leaves behind; in time it turns back to earth. Take it for plant ash: spread it on a field for fertility +1.' },
    '雪': { s: 11, walk: 0.7, kind: 'ground', ink: INK.snow, flavor: '高處積雪，寒。', enFlavor: 'Snow on high ground. Cold.' },
    '路': { s: 13, walk: 1.4, kind: 'ground', ink: INK.sand, flavor: '走的人多了，也便成了路。', enFlavor: 'When enough people walk it, it becomes a path.' },
    '灘': { s: 22, walk: 1.2, kind: 'ground', ink: INK.sand, flavor: '潮退則沙，潮漲則水。', enFlavor: 'Sand at low tide, water at high tide.' },
    '沼': { s: 8, walk: 0.3, kind: 'ground', bog: true, ink: INK.bog, flavor: '爛泥沼澤，極少見。走進去慢得像拖著腿，力不回反掉（約每息一點五）、身子發冷（每息溫 −0.3）；力耗盡就跟累倒一樣，每息掉命二。獸除了蟾都不進沼。選中棧面向它按 F 搭上棧就好走了（木板不再鋪棧）。', enFlavor: 'A muddy marsh, very rare. Wading in is like dragging your legs: stamina drains instead of recovering (about 1.5 a second) and you chill (temperature −0.3 a second). Run out of stamina and it is like collapsing from exhaustion: HP −2 a second. No beast but the toad will enter a marsh. Select a boardwalk, face the marsh and press F to lay it, and the going is easy (planks won’t do).' },
    '棧': { s: 12, walk: 1.0, kind: 'object', flam: 0.3, ink: INK.brown, yield: { '棧': 1 }, time: 1.0, place: true, onWater: true, flavor: '搭在淺水、淺灘或沼上的木板棧，穩穩當當，走起來跟平地一樣；漲潮退潮都走得過，船身挨著它就上得了船。拆了收回，底下還原。', enFlavor: 'A boardwalk laid over shallow water, a tidal flat or a marsh: steady underfoot and as easy as level ground, passable at high tide and low. If a boat lies alongside, you can board from it. Take it up and the ground beneath is restored.' },   // v0.8.22 使用者定：橋與棧併成一樣
    // —— v0.7 外島的新地形：漠島（漠丘池棗）、火島（熔岩曜）、川島（川湖）、雪島（湯窟）
    '漠': { s: 14, walk: 1.0, kind: 'ground', desert: true, ink: INK.desert, yield: { '沙': 1 }, time: 0.8, flavor: '大漠黃沙。白天烈日當頭，越曬越熱（溫每息 +0.2，穿得厚升得快）；夜裡冷得刺骨（溫每息再 −0.4）。綠洲的池水、椰棗救得了命。', enFlavor: 'Desert sand. By day the sun beats down and you grow hotter (temperature +0.2 a second, faster in heavy clothes). At night the cold bites (temperature another −0.4 a second). An oasis pool and date palms can save your life.' },
    '丘': { s: 5, walk: 0.6, kind: 'ground', desert: true, ink: INK.desert, yield: { '沙': 2 }, time: 1.2, to: '漠', flavor: '沙丘，一步一陷，走得慢。蛇藏在丘裡。', enFlavor: 'A sand dune: you sink at every step, so the going is slow. Snakes hide in the dunes.' },
    '池': { s: 6, walk: 0, kind: 'water', fresh: true, ink: INK.river, flavor: '綠洲裡的池水，是淡水：空瓶取了就能喝。', enFlavor: 'An oasis pool of fresh water: fill an empty bottle and you can drink it.' },
    '棗': { s: 12, walk: 0.8, kind: 'plant', flam: 0.5, ink: INK.plant, yield: { '棗': 2 }, time: 0.8, to: '漠', regrow: 240, flavor: '綠洲的椰棗樹。摘之得兩顆棗；曬乾的棗放多久都不會醉。', enFlavor: 'An oasis date palm. Pick it for two dates; dried dates never ferment, however long you keep them.' },
    '棠': { s: 12, walk: 0.8, kind: 'plant', flam: 0.5, ink: INK.plant, yield: { '沙棠': 1 }, time: 1, to: '草', regrow: 480, flavor: '沙棠，長在大漠綠洲的池邊，一處一到三棵。〈西山經〉：「有木焉，其狀如棠，黃華赤實，其味如李而無核，名曰沙棠，可以禦水，食之使人不溺。」摘之得一顆沙棠，一日才再結。', enFlavor: 'A shatang tree, growing by the pool of a desert oasis, one to three to an oasis. 「有木焉，其狀如棠，黃華赤實，其味如李而無核，名曰沙棠，可以禦水，食之使人不溺。」 — “There is a tree shaped like the pear, with yellow flowers and red fruit that tastes like a plum without a stone; it is called shatang. It wards off water: eat it and you will not drown.” (Classic of the Western Mountains) Picking it gives one shatang; it fruits again after a day.' },   // v0.9.201 使用者定（〈二百七十九〉）：沙棠只長在第七版以上的紙、大漠地域保證有的那一處綠洲邊（kindTile 的 TANG_R）
    '熔': { s: 14, walk: 0, kind: 'rock', lava: true, heat: true, light: 3.5, ink: INK.lava, flavor: '火山口流出的熔岩，照得一片紅。兩格內暖烘烘；貼著它（一格內）會燙傷，命每息 −1.5。魄三格內即煙滅。', enFlavor: 'Lava flowing from a volcano’s mouth, casting a red glow. Within two tiles it keeps you warm; right beside it (one tile) it burns you: HP −1.5 a second. Wraiths within three tiles burn away.' },
    '岩': { s: 8, walk: 0.7, kind: 'rock', ink: INK.basalt, yield: { '石': 1 }, time: 3.0, bonus: { '石子': 0.3 }, fast: '鎬', flavor: '火山冷下來的岩地。跟石地一樣，鎬採之快一倍，偶得石子。', enFlavor: 'Volcanic rock, cooled. Like stony ground: a pick quarries it twice as fast, and now and then it yields pebbles.' },
    '曜': { s: 18, walk: 0, kind: 'rock', ink: INK.obsidian, yield: { '黑曜石': 1 }, time: 3.0, need: '鎬', to: '岩', flavor: '黑曜石脈，要用鎬。黑曜石二、木一、麻一，磨成曜刃。', enFlavor: 'An obsidian vein; needs a pick. Two obsidian, one wood and one hemp grind into an obsidian blade.' },
    '燧': { s: 17, kind: 'rock', walk: 0.8, ink: INK.black, yield: { '燧石': 1 }, time: 1.5, to: '礫', flavor: '燧石露頭：火島的岩地上、海邊的沙礫裡偶爾一格。取之得燧石，不用鎬。燧石一、火把一、油脂一份做成火蝕。鑿石頭（石、山、磊、岩）也有五十分之一的機會出燧石。', enFlavor: 'A flint outcrop: now and then a tile of it on fire-isle rock or in the gravel by the sea. Take it for flint; no pick needed. One flint, one torch and one portion of fat make a sealed flame. Chiselling stone (stony ground, mountain, boulders, volcanic rock) also has a one-in-fifty chance of giving flint.' },
    '川': { s: 3, walk: 0, kind: 'water', fresh: true, ink: INK.river, flavor: '河。淡水：空瓶取了就能喝；有筏可渡，可搭棧。河裡也有魚。', enFlavor: 'A river. Fresh water: fill an empty bottle and you can drink it. A raft can cross it, and you can lay a boardwalk on it. There are fish in rivers too.' },
    '湖': { s: 12, walk: 0, kind: 'water', fresh: true, ink: INK.river, flavor: '湖。淡水：空瓶取了就能喝；有筏可渡。', enFlavor: 'A lake. Fresh water: fill an empty bottle and you can drink it. A raft can cross it.' },
    '湯': { s: 12, walk: 0.6, kind: 'ground', spring: true, heat: true, ink: INK.spring, flavor: '溫泉（古稱湯泉）。走進去泡著：溫每息 +2（回到舒適為止）、命 +1、愜意 +0.3；旁邊兩格也暖。空瓶可取淡水。', enFlavor: 'A hot spring. Wade in and soak: temperature +2 (up to comfortable), HP +1, ease +0.3 a second; you keep warm within two tiles of it too. An empty bottle draws fresh water.' },
    '窟': { s: 13, walk: 1.0, kind: 'ground', cave: true, ink: INK.cave, flavor: '山腹裡的洞窟。走進去白天也黑，要帶光；也比外頭涼。窟邊的山壁煤鐵多。', enFlavor: 'A cave in the mountain’s belly. Inside it is dark even by day, so bring a light; it is cooler than outside too. The rock walls by caves are rich in coal and iron.' },
    // —— 植物（取走後會長回來）
    '草': { s: 10, walk: 1.0, kind: 'plant', flam: 0.5, ink: INK.plant, yield: { '草': 1 }, time: 0.5, regrow: 30, place: true, flavor: '野草。做磚、搓火把、合藥都要它。除草時偶爾驚出蜘蛛。', enFlavor: 'Wild grass. Needed for bricks, torches and medicine. Clearing it sometimes startles out a spider.' },
    '花': { s: 8, walk: 1.0, kind: 'plant', flam: 0.4, ink: INK.red, yield: { '花': 1 }, time: 0.5, regrow: 30, place: true, flavor: '草間一點硃。', enFlavor: 'A dot of cinnabar among the grass.' },
    '棉': { s: 12, walk: 1.0, kind: 'plant', flam: 0.5, ink: INK.cotton, yield: { '棉': 2 }, time: 0.8, to: '草', regrow: 150, place: true, flavor: '野棉花。六團棉、兩塊木，是一張床。', enFlavor: 'Wild cotton. Six cotton and two wood make a bed.' },
    '麻': { s: 11, walk: 1.0, kind: 'plant', flam: 0.5, ink: INK.hemp, yield: { '麻': 2 }, time: 0.8, to: '草', regrow: 150, place: true, flavor: '野麻。麻四棉二織成麻布。', enFlavor: 'Wild hemp. Four hemp and two cotton weave into hemp cloth.' },
    '木': { s: 4, walk: 0.8, kind: 'plant', flam: 0.6, ink: INK.plant, yield: { '木': 1 }, time: 1.4, fast: '斧', regrow: 180, place: true, flavor: '一棵樹。斧伐之快一倍。', enFlavor: 'A tree. An axe fells it twice as fast.' },
    '果': { s: 8, walk: 1.0, kind: 'plant', flam: 0.6, ink: INK.red, yield: { '果': 2 }, time: 0.8, to: '木', regrow: 210, place: true, food: { eat: 20, side: true }, flavor: '野果樹。摘之可食；果在囊裡放過十五夜會醉。', enFlavor: 'A wild fruit tree. Its fruit is good to eat; fruit kept in your bag for fifteen nights ferments.' },
    '竹': { s: 6, walk: 0.7, kind: 'plant', flam: 0.7, ink: INK.plant, yield: { '竹': 2 }, time: 1.2, fast: '斧', regrow: 180, place: true, flavor: '竹。可為筏、可為魚梁。', enFlavor: 'Bamboo. Makes rafts and fish weirs.' },
    '柘': { s: 9, walk: 0.8, kind: 'plant', flam: 0.6, ink: '#4d6a2c', yield: { '柘葉': 2 }, time: 0.8, pluck: 'zhe', flavor: '柘樹。桑字是扶桑遁門用的，養蠶就用柘：《齊民要術·種桑柘》說柘葉餵的蠶，絲作琴瑟的弦，聲音勝過尋常的絲。春分到霜降面向按 E 摘葉，一棵一日一回；清明到芒種，葉上偶爾有野蠶。', enFlavor: 'A silkthorn tree. Here silkworms feed on silkthorn, not mulberry: the Qimin Yaoshu says silk from silkthorn-fed worms makes qin and se strings that sound finer than ordinary silk. From Spring Equinox to Frost’s Descent, face it and press E to pick leaves, once a day per tree; from Clear and Bright to Grain in Ear there are sometimes wild silkworms on the leaves.' },
    '茶': { s: 10, walk: 0.8, kind: 'plant', flam: 0.5, ink: '#3c6a3e', yield: { '茶芽': 3 }, time: 0.8, pluck: 'tea', flavor: '野茶。「茶者，南方之嘉木也。」（陸羽《茶經·一之源》）長在山腳的草坡上。春分到霜降面向按 E 採芽，採過的五日後再發；春茶（春分到穀雨）一回三芽、明前（清明以前）四芽，立夏以後一芽。', enFlavor: 'A wild tea bush. 「茶者，南方之嘉木也。」 — “Tea is a fine tree of the south.” (Lu Yu, The Classic of Tea) It grows on grassy slopes at the foot of mountains. From Spring Equinox to Frost’s Descent, face it and press E to pick buds; a picked bush sprouts again after five days. Spring tea (Spring Equinox to Grain Rain) gives three buds a picking (four before Clear and Bright), and from Start of Summer on just one.' },
    '林': { s: 8, walk: 0.6, kind: 'plant', flam: 0.7, ink: INK.forest, yield: { '木': 2 }, time: 2.4, fast: '斧', regrow: 180, flavor: '雙木成林。', enFlavor: 'Two trees make a grove.' },
    '森': { s: 12, walk: 0.5, kind: 'plant', flam: 0.8, ink: INK.forest, yield: { '木': 3 }, time: 3.4, fast: '斧', regrow: 240, flavor: '三木成森，虎豹踞其中。', enFlavor: 'Three trees make a deep forest, where tigers and leopards lurk.' },
    // —— 水
    '水': { s: 4, walk: 0, kind: 'water', ink: INK.water, flavor: '淺水。有筏可渡，可搭棧；空瓶可取海水。', enFlavor: 'Shallow water. A raft can cross it, and you can lay a boardwalk on it; an empty bottle draws seawater.' },
    '淼': { s: 12, walk: 0, kind: 'water', ink: INK.deep, flavor: '深水。唯船可渡。', enFlavor: 'Deep water. Only a boat can cross it.' },
    // —— 山石
    '石': { s: 5, walk: 0.7, kind: 'rock', ink: INK.rock, yield: { '石': 1 }, time: 3.0, bonus: { '石子': 0.3 }, fast: '鎬', place: true, flavor: '石地。鎬採之快一倍，偶得石子。', enFlavor: 'Stony ground. A pick quarries it twice as fast; now and then it yields pebbles.' },
    '磊': { s: 15, walk: 0, kind: 'rock', ink: INK.rock, yield: { '石': 3 }, time: 3.0, need: '鎬', flavor: '三石為磊。要用鎬。', enFlavor: 'Three stones make boulders. Needs a pick.' },
    '山': { s: 3, walk: 0, kind: 'rock', ink: INK.rock, yield: { '石': 2 }, time: 2.0, need: '鎬', to: '石', flavor: '山不可越，鎬可鑿之。', enFlavor: 'A mountain can’t be crossed, but a pick can cut through it.' },
    '煤': { s: 13, walk: 0, kind: 'rock', ink: INK.black, yield: { '煤': 2 }, time: 3.0, need: '鎬', to: '石', flavor: '煤層。要用鎬。入灶火旺而久；礦二煤一入旺灶，煉成鐵。', enFlavor: 'A coal seam. Needs a pick. Coal burns hot and long in a stove; two ore and one coal in a blazing stove smelt into iron.' },
    '鐵': { s: 21, walk: 0, kind: 'rock', ink: INK.brick, yield: { '鐵礦': 2 }, bonus: { '鎢礦': 1 / 25 }, trueBonus: true, time: 3.5, need: '鎬', to: '石', flavor: '鐵礦脈。要用鎬。礦二煤一入旺灶，煉成鐵；鐵可打甲、盔、靴，鍛鋼具。鑿時二十五分之一得鎢礦（真隨機）。鑿掉七到十日後原地長回來，那時那格得是石、草或白紙。', enFlavor: 'An iron vein. Needs a pick. Two ore and one coal in a blazing stove smelt into iron; iron can be made into armour, helmets and boots, or forged into steel tools. Each strike has a one-in-twenty-five chance of tungsten ore (true random). Seven to ten days after you mine it out, it grows back in place, if that tile is then stony ground, grass or blank paper.' },
    // —— 火
    '火': { s: 4, walk: 0, kind: 'fire', light: 2.5, ink: INK.red, flavor: '火。虎豹畏之。', enFlavor: 'Fire. Tigers and leopards fear it.' },
    '炎': { s: 8, walk: 0, kind: 'fire', light: 3.5, ink: INK.red, flavor: '二火為炎。', enFlavor: 'Two fires make a blaze.' },
    '焱': { s: 12, walk: 0, kind: 'fire', light: 4.5, ink: INK.red, flavor: '三火為焱，萬物焦土。', enFlavor: 'Three fires make an inferno; all turns to scorched earth.' },
    // —— 造物（從囊中放到地上）
    '灶': { s: 7, walk: 0, kind: 'object', ink: INK.red, yield: { '灶': 1 }, time: 1.0, place: true, flavor: '六石為灶。面向灶按 F 開灶：添柴、烤魚肉、燒瓶、蒸餾、煉鐵煉鎢鋼，都在灶裡做。灶裡有四格柴架，存著的柴點一下就燒；火最多存九百九十九息。', enFlavor: 'Six stones make a stove. Face it and press F to open it: add fuel, grill fish and meat, blow bottles, distil, smelt iron and tungsten steel. It has a four-slot fuel rack: click stored fuel to burn it. The fire holds at most 999 seconds.' },
    '鼎': { s: 13, walk: 0, kind: 'object', ink: INK.red, yield: { '鼎': 1 }, time: 1.5, place: true, flavor: '煉丹的鼎。面向它按 F 開鼎：添柴旺火（也有四格柴架），煉丹、熬蜃珠、鑄虎符、煉朱羽都在裡面點。煉丹前三顆無毒肉 8%、有毒肉 12%，第四顆起 1%、2%，真隨機。', enFlavor: 'A cauldron for elixirs. Face it and press F to open it: add fuel for a strong fire (it has a four-slot fuel rack too), and start elixirs, mirage pearls, tiger tallies and vermilion plumes there. Elixir odds: the first three are 8% with toad meat, 12% with poison toad meat; from the fourth on, 1% and 2%. True random.' },
    '磚': { s: 16, walk: 0, kind: 'object', ink: INK.brick, opaque: true, yield: { '磚': 1 }, time: 4.0, fast: '鎬', place: true, flavor: '二土一草成磚。獸不得過；魄能穿。擋光也擋眼：屋裡的燈照不出去，獸也看不見屋裡，只能循著氣味找，找得到的距離打七折。鎬拆之快；惹惱的野牛撞兩下就成了「墟」，再兩下就塌。', enFlavor: 'Two earth and one grass make a brick. Beasts can’t pass; wraiths can. It blocks light and sight: lamps indoors don’t shine out, and beasts can’t see in, so they track you by scent alone, at 70% of the usual range. A pick takes it down fast. An angry wild ox turns it into a ruin in two rams, and two more bring it down.' },
    '窗': { s: 12, walk: 0, kind: 'object', ink: INK.brown, yield: { '窗': 1 }, time: 1.5, place: true, flavor: '木格糊麻布的窗。跟磚一樣擋獸、圍得成屋，卻不擋光：屋裡的燈照得出去，獸也看得見屋裡的你。窗數是屋內面積的九分之一、七分之一、五分之一以上，睡一覺愜意多回 5%、12%、20%，之後一整天愜意也回得快 5%。只有磚一半的結實：野牛撞一下就變色，再一下就碎。', enFlavor: 'A wooden lattice window pasted with hemp cloth. Like brick it keeps beasts out and can wall a house, but it lets light through: lamps inside shine out, and beasts can see you inside. With windows making up at least a ninth, a seventh or a fifth of the floor area, a night’s sleep restores 5%, 12% or 20% more ease, and ease recovers 5% faster all the next day. Half as sturdy as brick: one ram from a wild ox discolours it, a second smashes it.' },
    '床': { s: 7, walk: 0, kind: 'object', ink: INK.brown, yield: { '床': 1 }, time: 1.0, place: true, flavor: '六團棉、兩塊木。夜裡面向它按 R，一覺到天明。', enFlavor: 'Six cotton and two wood. At night, face it and press R to sleep till dawn.' },
    '台': { s: 5, walk: 1.0, kind: 'object', stair: true, ink: INK.brown, yield: { '台': 1 }, time: 1.5, place: true, flavor: '磚石砌的射手台。人與獸都要從「階」走上去，獸在階、台上腳步慢半倍；站在台上彈弓的石子越得過磚，從台下撲上來的獸撞在台邊，掉一成命、慢五息。', enFlavor: 'An archer’s platform of brick and stone. People and beasts alike must climb it by the steps, and beasts move 50% slower on steps and platforms. From the platform your slingshot pebbles fly over bricks; a beast that lunges up from below hits the edge, loses a tenth of its HP and is slowed for five seconds.' },
    '階': { s: 12, walk: 1.0, kind: 'object', stair: true, ink: INK.brown, yield: { '階': 1 }, time: 1.0, place: true, flavor: '上台的階梯。人獸都走得上去，獸在上頭腳步慢半倍。', enFlavor: 'Steps up to a platform. People and beasts can both climb them; beasts move 50% slower on them.' },
    '門': { s: 8, walk: 1.0, kind: 'object', gate: true, ink: INK.brown, yield: { '門': 1 }, time: 1.0, place: true, flavor: '人能過，獸不能；跟窗一樣透光：屋裡的燈從門照得出去，獸也看得進來。面向它按 E 可問路。', enFlavor: 'People pass, beasts don’t. Like a window it lets light through: lamps inside shine out through the door, and beasts can see in. Face it and press E to ask the way.' },
    '燈': { s: 16, walk: 0, kind: 'object', light: 6, ink: INK.gold, yield: { '燈': 1 }, time: 1.0, place: true, flavor: '石與火把成燈，長明不滅，只怕屋外的雨。魄三格內即煙滅；人跨得過，獸過不去。', enFlavor: 'Stone and a torch make a lamp that never goes out; only rain outdoors can ruin it. Wraiths within three tiles burn away. You can step over it; beasts can’t.' },
    '漁': { s: 14, walk: 0, kind: 'object', ink: INK.water, yield: { '漁': 1 }, time: 1.0, place: true, onWater: true, flavor: '魚梁。放在水上，隔一陣子就有魚。', enFlavor: 'A fish weir. Set it on water and every so often it catches a fish.' },
    '網': { s: 14, walk: 0, kind: 'object', ink: INK.water, place: true, onWater: true, net: 1, flavor: '下在水上的小網（舊法）：九十息一條魚、存三條。面向按 E 取魚，空網再按 E 收回，收回就是撒網。', enFlavor: 'A small net set on the water (the old way): one fish every 90 seconds, holding up to three. Face it and press E to take the fish; press E again on an empty net to take it up, and it becomes a casting net.' },
    '罟': { s: 10, walk: 0, kind: 'object', ink: INK.water, place: true, onWater: true, net: 2, flavor: '下在水上的中網（舊法）：三十息一條魚、存八條。面向按 E 取魚，空網收回。', enFlavor: 'A medium net set on the water (the old way): one fish every 30 seconds, holding up to eight. Face it and press E to take the fish; take it up when it is empty.' },
    '罾': { s: 17, walk: 0, kind: 'object', ink: INK.water, place: true, onWater: true, net: 3, flavor: '下在水上的大網（舊法）：十息一條魚、存二十條。面向按 E 取魚，空網收回。', enFlavor: 'A large net set on the water (the old way): one fish every 10 seconds, holding up to twenty. Face it and press E to take the fish; take it up when it is empty.' },
    '箔': { s: 14, walk: 0, kind: 'object', flam: 0.4, ink: INK.brown, yield: { '箔': 1 }, place: true, flavor: '蠶箔：竹編的淺匾，擺在屋裡養蠶。拿著蠶或柘葉面向按 F 放進去；面向按 E 看蠶、收繭（空的才拆得下）。', enFlavor: 'A silkworm tray: a shallow tray of woven bamboo for raising silkworms indoors. Hold silkworms or silkthorn leaves, face it and press F to put them in; press E to look at the worms and gather cocoons (it can be taken down only when empty).' },
    '籬': { s: 25, walk: 0, kind: 'object', fence: true, flam: 0.4, ink: INK.brown, yield: { '籬': 1 }, time: 0.8, place: true, flavor: '木枝麻繩紮的籬。擋獸、擋人，不擋光也不擋眼；圍起來不算屋子。開口處放一扇扉。野牛撞得壞。', enFlavor: 'A fence of sticks tied with hemp rope. It stops beasts and people but not light or sight; a fenced yard doesn’t count as a house. Put a wicker gate in the gap. A wild ox can break it.' },
    '扉': { s: 12, walk: 1.0, kind: 'object', gate: true, fence: true, flam: 0.4, ink: INK.brown, yield: { '扉': 1 }, time: 0.8, place: true, flavor: '柴扉，開在籬上：人過得去，獸過不去，不擋光。', enFlavor: 'A wicker gate set in a fence: people pass, beasts don’t, and it doesn’t block light.' },
    '屏': { s: 9, walk: 0, kind: 'object', ink: INK.brown, yield: { '屏': 1 }, time: 1.0, place: true, flavor: '屏風。擺在自己蓋的屋裡算一樣擺設：屋裡擺設有幾樣（屏、案、几、盆景各算一樣），在這屋裡睡一覺愜意就多幾。', enFlavor: 'A folding screen. In a house you built it counts as one furnishing: each kind of furnishing in the room (screen, long table, low table, potted flowers) adds ease +1 to a night’s sleep there.' },
    '案': { s: 10, walk: 0, kind: 'object', ink: INK.brown, yield: { '案': 1 }, time: 1.0, place: true, flavor: '案，長桌。擺在自己蓋的屋裡算一樣擺設，在這屋裡睡一覺愜意 +1。', enFlavor: 'A long table. In a house you built it counts as one furnishing: a night’s sleep there gives ease +1.' },
    '几': { s: 2, walk: 0, kind: 'object', ink: INK.brown, yield: { '几': 1 }, time: 0.8, place: true, flavor: '几，矮桌。擺在自己蓋的屋裡算一樣擺設，在這屋裡睡一覺愜意 +1。', enFlavor: 'A low table. In a house you built it counts as one furnishing: a night’s sleep there gives ease +1.' },
    '盆': { s: 9, walk: 0, kind: 'object', ink: INK.field, yield: { '盆景': 1 }, time: 0.8, place: true, flavor: '盆景：陶盆裡種了花。擺在自己蓋的屋裡算一樣擺設，在這屋裡睡一覺愜意 +1。', enFlavor: 'Potted flowers: flowers growing in a clay planter. In a house you built they count as one furnishing: a night’s sleep there gives ease +1.' },
    '阱': { s: 7, walk: 0, kind: 'object', ink: INK.brown, yield: { '阱': 1 }, time: 1.0, place: true, flavor: '陷阱：用鋤挖開的坑，插著竹籤。選中草面向它按 F 蓋上，就成了「穽」，獸看不出來。鹿、野豬、狼、豹踩上去掉下去，困八息、命 −10；虎、野牛、魔王太大，掉不進去。面向按 E 拆回。', enFlavor: 'A pit trap: a hole dug with a hoe and set with bamboo spikes. Select grass, face it and press F to cover it, making a covered pit trap (穽) that beasts can’t spot. Deer, wild boar, wolves and leopards that step on it fall in: trapped for eight seconds, HP −10. Tigers, wild oxen and demons are too big to fall in. Face it and press E to take it back.' },
    '穽': { s: 9, walk: 1.0, kind: 'object', ink: INK.field, yield: { '阱': 1 }, time: 1.0, flavor: '蓋了草的阱。獸看不出來，你看得出來，走在上面沒事。鹿、野豬、狼、豹踩上去會掉下去。', enFlavor: 'A pit trap covered with grass. Beasts can’t spot it; you can, and you walk over it safely. Deer, wild boar, wolves and leopards that step on it fall in.' },
    '偶': { s: 11, walk: 0, kind: 'object', ink: INK.brown, yield: { '偶': 1 }, time: 1.0, place: true, flavor: '稻草人。四十五天內獸不近身：前半十格，後半七格。再放一個可以續到六十天；面向按 E 拆下，重放重計。', enFlavor: 'A scarecrow. For forty-five days beasts keep their distance: ten tiles for the first half, seven for the second. Placing another extends it, up to sixty days; face it and press E to take it down, and setting it up again starts the count over.' },
    '櫃': { s: 18, walk: 0, kind: 'object', ink: INK.brown, yield: { '櫃': 1 }, time: 1.0, place: true, flavor: '四角用石、四邊用木的櫃子。面向它按 E 開，二十四格。', enFlavor: 'A chest with stone corners and wooden sides. Face it and press E to open it; 24 slots.' },
    // —— 窯與陶（v0.9.21 使用者定：窯不另生火，借旁邊灶的火）
    '窯': { s: 15, walk: 0, kind: 'object', ink: INK.red, yield: { '窯': 1 }, time: 1.5, place: true, flavor: '燒陶的窯。窯自己不生火，借旁邊灶的火：擺在灶旁一格（八方都算），灶裡有火就燒得成，燒的時候灶火耗得快一倍。面向它按 F 開窯：埴燒成陶釜、陶甑、甕、缸、瓦、陶燈，磚燒成甓。', enFlavor: 'A kiln for pottery. It lights no fire of its own but borrows a stove’s: set it one tile from a stove (any of the eight directions), and while the stove has a fire, the kiln can fire too, though the stove then burns fuel twice as fast. Face it and press F to open it: clay fires into clay pots, clay steamers, storage jars, water vats, roof tiles and clay lamps; bricks fire into fired bricks.' },
    '甕': { s: 18, walk: 0, kind: 'object', ink: INK.brown, yield: { '甕': 1 }, time: 1.0, place: true, flavor: '陶甕，十二格，只裝吃的：穀在甕裡變陳慢一半，果在甕裡不醉。面向它按 E 開。', enFlavor: 'A pottery storage jar with twelve slots, for food only: grain ages half as fast inside, and fruit doesn’t ferment. Face it and press E to open it.' },
    '缸': { s: 9, walk: 0, kind: 'object', ink: INK.river, yield: { '缸': 1 }, time: 1.0, place: true, flavor: '陶缸。擺在屋外，下雨下雪自己接水，最多六瓶；拿空瓶面向它按 F 舀一瓶淡水。', enFlavor: 'A pottery water vat. Set outdoors, it catches rain and snow by itself, up to six bottles’ worth; hold an empty bottle, face it and press F to ladle out fresh water.' },
    '珠': { s: 10, walk: 0, kind: 'object', light: 6, ink: '#5aa8b2', yield: { '鮫珠': 1 }, time: 1.0, place: true, flavor: '鮫珠擱在地上，夜裡自己發光，照六格、魄三格內煙滅；雨淋、冰雹、魄撲都滅不了。拿回囊裡就不亮了。', enFlavor: 'A jiaoren pearl set on the ground glows by itself at night, lighting six tiles; wraiths within three tiles burn away. Rain, hail and lunging wraiths can’t put it out. Back in your bag it stops shining.' },
    '甓': { s: 18, walk: 0, kind: 'object', ink: '#4f5b66', opaque: true, yield: { '甓': 1 }, time: 6.0, fast: '鎬', place: true, flavor: '甓，窯裡燒過的磚，就是青磚（《詩·陳風·防有鵲巢》：「中唐有甓」）。跟磚一樣砌，野牛要多撞一半才撞得壞。', enFlavor: 'A fired brick: a brick baked in the kiln, the blue-grey brick of old (「中唐有甓」 — “Fired bricks line the temple path.” Book of Songs). Laid like brick; a wild ox needs half again as many rams to break it.' },
    '舟': { s: 6, walk: 0, kind: 'object', ink: INK.brown, place: true, onWater: true, flavor: '停著的船（孤帆一乘二、方舟二乘三）。從船邊走上去或面向它按 E 上船，面向它按 F 收回船艙（船身有一格跟岸共邊才收得回）；船上 WASD 走動，1 左 2 上 3 下 4 右開船，C 修船，深水亦可渡，漲潮時沙洲也過得去。', enFlavor: 'A moored boat (a skiff is 1×2, an ark 2×3). Walk onto it from its side, or face it and press E, to board; face it and press F to stow it in your hold (one tile of the hull must share an edge with the shore). Aboard, WASD walks; 1 left, 2 up, 3 down, 4 right sails; C repairs. It crosses deep water, and at high tide sandbars too.' },
    '碑': { s: 13, walk: 0, kind: 'object', ink: INK.black, flavor: '古碑，刻著活下去的法子。讀之，力氣漸長。', enFlavor: 'An ancient stele carved with ways to stay alive. Read it and your strength slowly grows.' },
    '罅': { s: 17, walk: 0, kind: 'object', ink: INK.black, flavor: '天柱下的地縫：共工撞斷天柱，柱腳在紙上撕開一道縫，往紙的背面去；另一截地維垂在縫裡。打完共工、身上有地維的，面向它按 E 順著下去。', enFlavor: 'The rift beneath the Pillar of Heaven: when Gonggong broke the pillar, its foot tore a gap in the paper leading to the back, and the other length of the cord of the earth hangs down into it. If you have defeated Gonggong and carry the cord of the earth, face it and press E to climb down.' },
    '樁': { s: 15, walk: 0, kind: 'object', ink: INK.black, flavor: '天柱的斷樁：撐天的柱子在這裡斷了，只剩一截插在不周山的盆地正中，斷口參差。', enFlavor: 'The stump of the Pillar of Heaven: the pillar that held up the sky broke here, and only this jagged length is left standing in the middle of the basin on Buzhou Mountain.' },
    '燐': { s: 16, walk: 1, kind: 'ground', ink: '#b8923a', light: 1.6, faint: true, lightC: [232, 201, 122], flavor: '天柱下那塊碑四周的幾點淡金的光，風吹不滅。《淮南子·氾論訓》：「老槐生火，久血為燐，人弗怪也。」這裡的，像是很久以前那一仗留下的。照不遠，魄也不怕它；拿不走。', enFlavor: 'A few pale gold glimmers ringed round the stele beneath the Pillar of Heaven; no wind puts them out. The Huainanzi says 「老槐生火，久血為燐，人弗怪也」 — “old pagoda trees give off fire, long-spilt blood turns to will-o’-the-wisp, and no one finds it strange.” These look as if they were left by that battle long ago. They light only a little, wraiths do not fear them, and they cannot be taken.' },   // v0.9.142 使用者定（〈一百七十六〉乙）：斃了共工以後碑四周八點；faint：不算燈（魄、霧、睡覺都不認），只給一點光
    '桑': { s: 10, walk: 0, kind: 'object', ink: '#3a7a52', flavor: '扶桑（遁門）：「湯谷上有扶桑，十日所浴。」（《山海經·海外東經》）東邊的遁門，一開始就立在那裡，走到三格內就點亮。之後打開大地圖點它就遁得過來；人在門前按 E，也可以寫一個到過的地名遁過去（符紙一、力十、飽八）。', enFlavor: 'Fusang, a waygate. 「湯谷上有扶桑，十日所浴。」 — “Above Tang Valley stands Fusang, where the ten suns bathe.” (Classic of Mountains and Seas) A waygate of the east, standing there from the start; come within three tiles to light it. Then pick it on the big map to travel here; or face it and press E to write a place you have been and go there (one talisman paper, 10 stamina, 8 food).' },
    '若': { s: 9, walk: 0, kind: 'object', ink: '#a2552f', flavor: '若木（遁門）：「若木在建木西，末有十日，其華照下地。」（《淮南子·墬形訓》）西邊的遁門，一開始就立在那裡，走到三格內就點亮。之後打開大地圖點它就遁得過來；人在門前按 E 也遁得出去。', enFlavor: 'Ruomu, a waygate. 「若木在建木西，末有十日，其華照下地。」 — “Ruomu stands west of Jianmu; ten suns rest on its tips, and its blossoms light the earth below.” (Huainanzi) A waygate of the west, standing there from the start; come within three tiles to light it. Then pick it on the big map to travel here, or face it and press E to travel from it.' },
    '建': { s: 9, walk: 0, kind: 'object', ink: '#5a4a2a', flavor: '建木（遁門）：「建木在都廣，眾帝所自上下。」（《淮南子·墬形訓》）陸上的遁門一開始就立在各處，走到三格內就點亮。之後打開大地圖點它就遁得過來；人在門前按 E 也遁得出去。', enFlavor: 'Jianmu, a waygate. 「建木在都廣，眾帝所自上下。」 — “Jianmu stands at Duguang; by it the gods go up and down.” (Huainanzi) Waygates stand all over the land from the start; come within three tiles to light one. Then pick it on the big map to travel here, or face it and press E to travel from it.' },
    '津': { s: 9, walk: 0, kind: 'object', ink: '#1e466e', flavor: '海津（遁門）：海邊的渡口，立在岸上，旁邊一格面向開闊的海、放得下船。一開始就在那裡，走到三格內（坐船經過也算）就點亮；遁過來就站在岸上、面向海，要出海自己放船。人在津前按 E 也遁得出去。', enFlavor: 'A sea ford, a waygate: a landing stage on the shore, beside a tile that faces open sea with room to launch a boat. It is there from the start; come within three tiles (sailing past counts) to light it. Travel here and you stand on the shore facing the sea; launch your own boat to put out. Face it and press E to travel from it.' },   // v0.9.203 第八版的海津在岸邊（舊存檔的海津照舊在海上，不是地上的字）
    '亭': { s: 9, walk: 0, kind: 'object', ink: '#8a3a2a', flavor: '惜字亭：寫過字的紙不隨便丟，送到亭裡焚化，叫敬惜字紙。第一次向玄武取經以後，它立在你被寫出來的地方附近；面向它按 E 許願。', enFlavor: 'The Pavilion of Cherished Words: paper that has been written on is never just thrown away but burned in a pavilion like this, out of respect for the written word. After you first seek a scroll from the Black Tortoise, it stands near the place where you were written. Face it and press E to make a vow.' },
    '包': { s: 5, walk: 0, kind: 'object', ink: INK.black, flavor: '落下的荷包。死時囊裡、具欄裡、身上的東西都在裡面。', enFlavor: 'A dropped purse. Everything you had in your bag, in your tool belt and on your body when you died is inside.' },
    '囊': { s: 22, walk: 0, kind: 'object', ink: INK.brown, flavor: '小囊。囊滿了放不下的要緊東西（青鱗、蜃珠），用小囊包著擱在最近睡過的床邊。面向它按 E 取。', enFlavor: 'A small bag. Important things that didn’t fit in your full bag (an azure scale, a mirage pearl) are wrapped in a small bag and left by the bed you last slept in. Face it and press E to take them.' },
    '墟': { s: 15, walk: 0, kind: 'object', ink: INK.ash, opaque: true, yield: { '石': 1 }, time: 3.0, fast: '鎬', flavor: '殘垣斷壁：村裡塌剩的舊屋，或被野牛撞到只剩一半的磚，顏色發灰，快塌了。一樣擋獸擋光，但經不起撞，再撞兩下就塌。鎬拆之快，得石一。', enFlavor: 'Broken walls: what is left of an old village house, or a brick a wild ox has rammed half down. Grey and close to falling. It still keeps out beasts and light, but can’t take a beating: two more rams bring it down. A pick takes it down fast, for one stone.' },
    // —— 地標（大字）
    '塔': { s: 13, walk: 0, kind: 'place', ink: INK.black, flavor: '從塔上能看見整座本島。', enFlavor: 'From the top of the tower you can see the whole home island.' },
    '寺': { s: 6, walk: 1.0, kind: 'place', shelter: true, ink: INK.brown, flavor: '寺裡安靜，獸不敢進。', enFlavor: 'The temple is quiet; beasts dare not enter.' },
    '船': { s: 11, walk: 0, kind: 'place', ink: INK.brown, flavor: '擱淺的船。', enFlavor: 'A stranded boat.' },
    '泉': { s: 9, walk: 0, kind: 'place', ink: INK.water, flavor: '白水為泉。傍邊可療傷；空瓶可取淡水。', enFlavor: 'White (白) over water (水) makes a spring (泉). Rest beside it to heal; an empty bottle draws fresh water.' },
    '墓': { s: 14, walk: 0, kind: 'place', ink: INK.rock, flavor: '埋著寫錯的字。', enFlavor: 'Miswritten characters are buried here.' },
    '洞': { s: 9, walk: 0, kind: 'place', ink: INK.black, flavor: '黑處藏過龍。牠往東海去了，只留下一片青鱗。', enFlavor: 'A dragon once hid in this darkness. It has gone to the East Sea, leaving only an azure scale.' },
    '井': { s: 4, walk: 0, kind: 'place', ink: INK.water, flavor: '井裡有水。空瓶可取淡水。', enFlavor: 'There is water in the well. An empty bottle draws fresh water.' },
    // —— 獸（hp 血；atk 一擊傷害；bite 每秒毒；passive 不惹不攻擊）
    '字': { s: 6, kind: 'beast', ink: '#8f2c20', hp: 60, name: '字民', zimin: true, flavor: '字民「字」。《說文》：「字，乳也。从子在宀下，子亦聲。」把偏旁「子」擺進村裡的一間屋，屋頂底下有了孩子，就是字。他住在村裡的屋子，一天吃一份穀，替你照看村裡的田；面向他按 E 說話，他告訴你還有哪些字寫得成。不是敵人，打不得。', enFlavor: 'Zi (字), a villager. 「字，乳也。从子在宀下，子亦聲。」 — “Zi: to nurture. From a child under a roof; the child also gives the sound.” (Shuowen) Put the radical 子 into a house in the village, and with a child under the roof it becomes 字. He lives in his village house, eats one portion of grain a day and tends the village fields for you. Face him and press E to talk; he tells you which characters you can still write. Not an enemy; you can’t strike him.' },
    '守': { s: 6, kind: 'beast', ink: '#8f2c20', hp: 60, name: '字民', zimin: true, flavor: '字民「守」。《說文》：「守，守官也。从宀从寸。寺府之事者。从寸。寸，法度也。」把偏旁「寸」擺進村裡的一間屋，屋頂底下有了法度，就是守。他住在村裡的屋子，一天吃一份穀；夜裡魄走近村子，他先喊一聲，村裡的屋子他守著，擋魄寬一成。面向他按 E 說話。不是敵人，打不得。', enFlavor: 'Shou (守), a villager. 「守，守官也。从宀从寸。寺府之事者。从寸。寸，法度也。」 — “Shou: to keep to one’s office. From a roof and 寸; the business of a court, hence 寸, and 寸 is the rule.” (Shuowen) Put the radical 寸 into a house in the village, and with the rule under the roof it becomes 守. He lives in his village house and eats one portion of grain a day. At night, when a wraith comes near the village, he calls out first; and he keeps the village houses, so a house there holds wraiths off even a tenth larger. Face him and press E to talk. Not an enemy; you can’t strike him.' },   // v0.9.195 第二個字民（使用者選甲甲，docs/DAILY.md〈二百七十三〉）
    '信': { s: 9, kind: 'beast', ink: '#8f2c20', hp: 60, name: '字民', zimin: true, flavor: '字民「信」。《說文》：「信，誠也。从人从言。會意。」人邊有了言，就是信。他住在村裡的屋子，一天吃一份穀；村裡有事，不管你在紙的哪裡都捎話給你，每三天還帶回一則遠方的傳聞，畫在大地圖上。面向他按 E 說話。不是敵人，打不得。', enFlavor: 'Xin (信), a villager. 「信，誠也。从人从言。會意。」 — “Xin: sincerity. From a person and speech; a compound of meaning.” (Shuowen) Speech beside a person is 信. He lives in a village house and eats one portion of grain a day; when something happens in his village he sends word to you wherever you are on the paper, and every three days he brings back a rumour from far off, marked on the big map. Face him and press E to talk. He is no enemy and cannot be struck.' },   // v0.9.204 信（使用者選乙丙）
    '炙': { s: 8, kind: 'beast', ink: '#8f2c20', hp: 60, name: '字民', zimin: true, flavor: '字民「炙」。《說文》：「炙，炮肉也。从肉在火上。」肉在火上，就是炙。他住在村裡的屋子，一天吃一份穀；這座村的灶上烤的吃的，飽多一成。面向他按 E 說話。不是敵人，打不得。', enFlavor: 'Zhi (炙), a villager. 「炙，炮肉也。从肉在火上。」 — “Zhi: to roast meat. From meat above a fire.” (Shuowen) He lives in a village house and eats one portion of grain a day; food roasted on his village’s stoves fills you a tenth more. Face him and press E to talk. He is no enemy and cannot be struck.' },   // v0.9.206 炙（〈二百八十〉）
    '析': { s: 8, kind: 'beast', ink: '#8f2c20', hp: 60, name: '字民', zimin: true, flavor: '字民「析」。《說文》：「析，破木也。一曰折也。从木从斤。」木旁有斤（斧），就是析。他住在村裡的屋子，一天吃一份穀；這座村村地的樹砍倒了，多劈出一塊木。面向他按 E 說話。不是敵人，打不得。', enFlavor: 'Xi (析), a villager. 「析，破木也。一曰折也。从木从斤。」 — “Xi: to split wood; also, to break. From wood and an axe.” (Shuowen) He lives in a village house and eats one portion of grain a day; every tree felled on his village grounds splits into one more log. Face him and press E to talk. He is no enemy and cannot be struck.' },   // v0.9.206 析
    '初': { s: 7, kind: 'beast', ink: '#8f2c20', hp: 60, name: '字民', zimin: true, flavor: '字民「初」。《說文》：「初，始也。从刀从衣。裁衣之始也。」拿刀裁衣，就是初。他住在村裡的屋子，一天吃一份穀；在這座村的屋裡修補衣甲，材料省一半。面向他按 E 說話。不是敵人，打不得。', enFlavor: 'Chu (初), a villager. 「初，始也。从刀从衣。裁衣之始也。」 — “Chu: the beginning. From a knife and a garment; the first cut in making clothes.” (Shuowen) He lives in a village house and eats one portion of grain a day; mending clothes or armour inside his village’s houses takes half the materials. Face him and press E to talk. He is no enemy and cannot be struck.' },   // v0.9.206 初
    '鮫': { s: 17, kind: 'beast', ink: '#2f6f7a', hp: 200, name: '鮫人', flavor: '鮫人。「南海外有鮫人，水居如魚，不廢織績，其眼能泣珠。」（《博物志》卷二）夜裡南方的海上偶爾見到她坐在水裡織東西。不是敵人，也不是商人：帶棉麻給她，她替你織。', enFlavor: 'A jiaoren. 「南海外有鮫人，水居如魚，不廢織績，其眼能泣珠。」 — “Beyond the Southern Sea live the jiaoren, dwelling in the water like fish; they never stop weaving, and their eyes can weep pearls.” (Bowuzhi) On southern seas at night you may see her sitting in the water, weaving. She is neither enemy nor merchant: bring her cotton and hemp, and she will weave for you.' },
    '雀': { s: 11, kind: 'beast', ink: INK.beast, hp: 10, flavor: '雀，依人小鳥也（《說文》）。見人則起，捉不住；彈弓打得著，可牠躲得快，瞄準了也只有兩成五打中；打中了驚飛、三十息不落田，兩下就死了。聽雀鳴，心裡舒坦。秀了、熟了的田沒有稻草人看著，牠落下來就啄。寒露二候「雀入大水為蛤」，到立春以前少見，也不啄田。', enFlavor: 'A sparrow. 「雀，依人小鳥也。」 — “Sparrow: a small bird that keeps near people.” (Shuowen) It takes off at the sight of you and can’t be caught. A slingshot can reach it, but it dodges fast: even well aimed, only a quarter of shots hit. A hit scares it off the fields for thirty seconds; two hits kill it. Sparrow song eases the heart. When a field in ear or ripe has no scarecrow to guard it, it lands and pecks. At the second pentad of Cold Dew, 「雀入大水為蛤」 — “sparrows enter the sea and become clams”; until Start of Spring they are rare and leave the fields alone.' },
    '魚': { s: 11, kind: 'beast', ink: INK.water, hp: 10, food: { eat: 15, hurt: 5 }, flavor: '游魚。生食傷身，烤之則美。', enFlavor: 'A fish. Raw it does you harm; grilled, it is delicious.' },
    '鹿': { s: 11, kind: 'beast', ink: INK.beast, hp: 30, flavor: '林間鹿，見人則走。有刃可獵，得肉。聽鹿呦，心裡舒坦。', enFlavor: 'A deer of the woods; it runs from people. Hunt it with a blade for meat. The call of a deer eases the heart.' },
    '狸': { s: 10, kind: 'beast', ink: INK.beast, hp: 40, flavor: '狸，林竹間的野貓，見人就躲。手持魚按 F 投一條，也許肯跟你走；帶到自己種的田邊，牠就留下來守著，方圓十二格的田鼠不敢來偷穗。《禮記·郊特牲》：「迎貓，為其食田鼠也。」', enFlavor: 'A wildcat of the woods and bamboo, shy of people. Hold a fish and press F to toss it one, and it may follow you; lead it to a field you planted and it stays to keep watch, and within twelve tiles no field mouse dares steal the ears. 「迎貓，為其食田鼠也。」 — “Welcome the cat, for it eats the field mice.” (Book of Rites)' },
    '虎': { s: 8, kind: 'beast', ink: INK.beast, hp: 300, atk: 20, flavor: '森中虎，夜行，畏火與光。命三百：石劍八下，石刀十下；一撲二十滴血。', enFlavor: 'A tiger of the deep forest. It hunts by night and fears fire and light. HP 300: eight blows of a stone sword, ten of a stone saber. A pounce takes 20 HP.' },
    '豹': { s: 10, kind: 'beast', ink: INK.beast, hp: 160, atk: 10, flavor: '林中豹，快，畏火與光。一撲十滴血。', enFlavor: 'A leopard of the woods: fast, and afraid of fire and light. A pounce takes 10 HP.' },
    '狼': { s: 10, kind: 'beast', ink: INK.beast, hp: 160, atk: 10, flavor: '夜裡成群的狼，不怕火，磚與門擋得住。一口十滴血。', enFlavor: 'Wolves that run in packs at night. They don’t fear fire; bricks and doors keep them out. A bite takes 10 HP.' },
    '蛇': { s: 11, kind: 'beast', ink: INK.beast, hp: 90, bite: 1.5, venomT: 9, flavor: '草木之交的毒蛇。約三息一口，一口中毒九秒、每秒一點五；連咬不斷（兩口相隔不過六息）滿十五口必死。', enFlavor: 'A venomous snake where grass meets trees. It bites about every three seconds; each bite poisons you for nine seconds at 1.5 a second. Fifteen bites in an unbroken run (no more than six seconds apart) are certain death.' },
    '蛛': { s: 12, kind: 'beast', ink: INK.beast, hp: 90, bite: 0.75, venomT: 9, nip: 2, passive: true, flavor: '除草時驚出的蜘蛛。十隻裡九隻無毒：不惹不咬，惹了咬一口傷二、不中毒。一隻是紅的毒蛛：見人就撲，一口中毒，毒勁是蛇的一半（每秒零點七五、九秒）。', enFlavor: 'A spider startled out when you clear grass. Nine in ten are harmless: they don’t bite unless provoked, and then only for 2, with no poison. One in ten is a red venomous spider: it pounces on sight, and its bite poisons at half a snake’s strength (0.75 a second for nine seconds).' },
    '蟾': { s: 19, kind: 'beast', ink: INK.beast, hp: 90, bite: 2, nip: 2, passive: true, flavor: '水邊的蟾蜍。不惹不咬；惹了就發紅、變大、衝過來咬——紅的有毒，其餘咬一口傷二。生吃皆中毒，烤了吃令人愜意。', enFlavor: 'A toad by the water. It won’t bite unless provoked; provoke it and it turns red, swells and charges to bite. The red ones are poisonous; the rest bite for 2. Raw, every toad poisons you; grilled, it puts you at ease.' },
    '蠱': { s: 23, kind: 'beast', ink: '#6a3f66', hp: 90, flavor: '田裡、草裡飛起來的蛾，不咬人，只叫人看錯字：抖翅一息多，撲下一把粉，中了的人把狼看成鹿、把鹿看成狼。粉撲過，牠要歇翅；字的底下是「皿」，站到牠下面打，一下就拆掉，眼睛也清了。《左傳·昭公元年》：「於文，皿蟲為蠱。穀之飛亦為蠱。」', enFlavor: 'A moth that rises from grain and grass. It never bites; it makes you misread. It shakes its wings for a second or so, then throws a handful of dust, and whoever it touches sees a wolf written as 鹿 and a deer as 狼. Afterwards it must rest its wings: the foot of its character is 皿, so get below it and strike, and it comes apart in one blow and your eyes clear. The Zuo Tradition (Duke Zhao, year 1): “In writing, 皿 dish and 蟲 bugs make 蠱. What flies up out of grain is also 蠱.”' },
    '魄': { s: 15, kind: 'beast', ink: INK.ghost, hp: 1, flavor: '魄來的頭一夜看難度（逍遙十八、初履十五、人間十二、宗師九夜），從那一夜起夜行，夜越深越多（人間、宗師還越來越快）。無形，穿磚（夠小的小屋除外，看難度），不傷身而蝕心：四格內無光，愜意與力氣俱減；屋外繞著而屋裡沒燈，心也發毛。手裡的火把、頭上的燈帽只逼得退，牠會撲上來吹熄手裡的光；燈、火、旺灶三格內才煙滅（要看得見：隔著磚燒不到）。白日藏於林中。龜甲卜得吉兆，五日不來。', enFlavor: 'When the wraiths first come depends on difficulty (night 18 on Carefree, 15 on First Steps, 12 on Mortal Realm, 9 on Grandmaster). From that night on they walk after dark, more of them as the nights go on (and faster and faster on Mortal Realm and Grandmaster). Formless, they pass through brick (except into a small enough hut, depending on difficulty). They don’t harm the body but eat at the heart: with no light within four tiles, your ease and stamina both drain; even circling outside while your house has no lamp, they set you on edge. A torch in hand or a lamp hat on your head only drives them back, and they will lunge to blow out the light in your hand; only a lamp, a fire or a blazing stove within three tiles burns them away (and it has to see them: through brick it can’t). By day they hide in the woods. Divine a good omen with a turtle shell and they stay away for five days.' },
    '鷹': { s: 24, kind: 'beast', ink: INK.beast, hp: 60, atk: 12, flavor: '山間的鷹，半友好：不惹不啄，打牠就反啄。手持魚面向牠按 F 投魚可馴（第一隻 35%、第二隻 25%、第三隻起 10%）；馴了跟你走、替你打獸，餵魚回力。', enFlavor: 'A mountain eagle, half friendly: it won’t peck unless provoked, but strike it and it strikes back. Hold a fish, face it and press F to toss it the fish, and you may tame it (35% for the first, 25% for the second, 10% from the third on). Tamed, it follows you and fights beasts for you; feed it fish to restore its stamina.' },
    '龜': { s: 16, kind: 'beast', ink: INK.rock, hp: 250, passive: true, flavor: '水邊的龜，少見，不咬人。命二百五，腳程只有從前的三分之二；挨了打就往最近的海裡逃，比平常快四成（約一息一步），一下水就不見了。靈物也，殺之不祥、愜意減三十；得龜甲，灼而卜之。', enFlavor: 'A turtle by the water: rare, and it doesn’t bite. HP 250, and slow on its feet. Struck, it flees to the nearest sea 40% faster than usual (about a step a second) and vanishes once it reaches the water. A spirit creature: killing it is ill-omened, ease −30. It leaves a turtle shell, to burn for divination.' },
    '豬': { s: 16, kind: 'beast', ink: INK.beast, hp: 200, atk: 7.5, name: '野豬', flavor: '林邊的野豬，白天黑夜都在。快如豹，命是豹的一倍又四分之一（二百），一撞七點五；五格內見人就衝，不怕火光，稻草人嚇得住。得肉三，三成五的機會得一份油脂（要有空的麻布包才裝得走）。', enFlavor: 'A wild boar at the edge of the woods, about by day and night. Fast as a leopard, with one and a quarter times a leopard’s HP (200); a charge does 7.5. It charges anyone within five tiles and doesn’t fear firelight, but a scarecrow scares it off. It gives three meat, and a 35% chance of a portion of fat (you need a hemp fat bag with room to carry it).' },
    '牛': { s: 4, kind: 'beast', ink: INK.beast, hp: 450, atk: 5, passive: true, name: '野牛', flavor: '草原上的野牛。命是虎的一倍半（四百五十），一頂五滴血，腳程是狼的三分之二。不惹不動；惹了就追著頂，記仇記得遠：追出十八格外或三十息後才消氣；你躲進屋裡，牠就撞磚：兩下成墟，四下就塌。得肉四，三成五的機會得一份油脂（要有空的麻布包才裝得走）。', enFlavor: 'A wild ox of the grasslands. One and a half times a tiger’s HP (450); a butt takes 5 HP; it moves at two-thirds of a wolf’s pace. Left alone it doesn’t stir; provoke it and it chases and butts you, and it bears a long grudge: it calms down only once you are eighteen tiles away or thirty seconds have passed. Hide in a house and it rams the bricks: two rams make a ruin, four bring it down. It gives four meat, and a 35% chance of a portion of fat (you need a hemp fat bag with room to carry it).' },
    '蜃': { s: 13, kind: 'beast', ink: INK.red, hp: 900, atk: 30, ram: 25, sea: true, flavor: '海中的大蜃，吐氣成霧（蜃樓）。命九百（照難度加：初履一千、人間一千一、宗師一千三），只在海上：撞船一下二十五，咬落水的人一口三十，所過之處吞吐霧障。船頭有獸首骨鎮著就不敢撞。九閽鳴雷打牠減半，燭龍焚溟專克。', enFlavor: 'The great Shen of the sea, whose breath becomes fog (the mirage, 蜃樓). HP 900 (more by difficulty: 1,000 on First Steps, 1,100 on Mortal Realm, 1,300 on Grandmaster); found only at sea. It rams boats for 25, bites anyone in the water for 30, and breathes out fog banks wherever it goes. A beast skull on the prow keeps it from ramming. Thunder of the Nine Gates does half damage to it; Zhulong’s Sea Fire is its bane.' },
    '龍': { s: 16, kind: 'beast', light: 3, ink: INK.red, hp: 500, flavor: '龍。求教青龍以後跟著你的小龍，如今化進了魂環，不再跟著走。', enFlavor: 'A dragon: the little dragon that followed you after you learned from the Azure Dragon. It has since merged into your soul ring and no longer follows you.' },
    '青龍': { s: 24, kind: 'beast', light: 4, ink: INK.azure, hp: 9999, name: '青龍', flavor: '東海青龍，盤在本島往東約五百七十格的深海上，不近人也不避人。帶一顆蜃珠（蜃殘體九塊在鼎裡熬成）去求教，牠教你行船的水性：孤帆、方舟從此自己慢慢回命，落了水也撐得久些；右上角魂環的龍魂那一段多一顆十字星（那一段要斃了修蛇才亮）。', enFlavor: 'The Azure Dragon of the East Sea, coiled over deep water about 570 tiles east of the home island; it neither seeks people out nor shuns them. Bring a mirage pearl (nine Shen remains boiled down in a cauldron) and learn from it, and it teaches you the ways of water: from then on your skiffs and arks slowly mend themselves, and you last longer in the water. The Dragon Soul segment of the soul ring, top right, gains a cross-star (that segment lights up only when you slay Xiushe).' },
    '齒': { s: 15, kind: 'beast', ink: INK.brown, hp: 650, atk: 21, name: '鑿齒', flavor: '鑿齒：齒長如鑿，手裡一面盾，在西邊（本島以西約兩百九十格外）的陸上鑿石頭。命六百五十（照難度加：初履七百、人間八百、宗師九百），一撞二十一。牠面朝哪邊盾就在哪邊：從正面三格打上去只有一成傷，要繞到身側或背後；牠轉身慢，一息多才轉一回。斃之得鑿齒殘體一或二塊。', enFlavor: 'Zaochi: teeth as long as chisels and a shield in hand, chiselling stone on the western lands (some 290 tiles or more west of the home island). HP 650 (more by difficulty: 700 on First Steps, 800 on Mortal Realm, 900 on Grandmaster); a ram does 21. Its shield is always on the side it faces: blows from the three tiles in front do only a tenth of their damage, so get round to its side or back. It turns slowly, only once every second or so. Slay it for one or two Zaochi remains.' },
    '白虎': { s: 13, kind: 'beast', ink: '#f6f1e4', hp: 9999, name: '白虎', flavor: '白虎，四象之西，伏在虎嶺上，四十格內才看得見。不近人也不避人；沒帶虎符的人走到六格內，牠一聲嘯，地跟著抖（震）。帶一枚虎符去，兩格內按 E 求教，牠教你抗震：震的傷害少四分之一；魂環的虎魄那一段多一顆十字星（那一段要斃了封豨才亮）。', enFlavor: 'The White Tiger, the western of the Four Symbols, crouching on Tiger Ridge; you see it only within forty tiles. It neither seeks people out nor shuns them; come within six tiles without a tiger tally and it roars, and the ground shakes (quake). Bring a tiger tally, press E within two tiles to learn from it, and it teaches you to withstand quakes: quake damage is cut by a quarter. The Tiger Spirit segment of the soul ring gains a cross-star (that segment lights up only when you slay Fengxi).' },
    '豨': { s: 14, kind: 'beast', ink: INK.brown, hp: 2000, atk: 20, name: '封豨', flavor: '封豨（大魔王）：桑林裡的大豬，二乘二，命二千（照難度加：初履二千二、人間二千五、宗師二千九），頭上一圈鬃，越惱鬃越多。豕突：蓄力一息多、直衝十格（力四十）；拱地：震一圈圈往外傳（震二十二，站在棧上不受；牠拱得動台，台擋不住）；貼著撞（力二十）。命剩六成去啃桑回命（荐食），吃的時候打牠就吃不成；剩一半起叫野豬（群豕）。《淮南子·本經訓》：「禽封豨於桑林。」', enFlavor: 'Fengxi, a great demon: a giant boar of the Mulberry Forest, 2×2. HP 2,000 (more by difficulty: 2,200 on First Steps, 2,500 on Mortal Realm, 2,900 on Grandmaster), with a ring of bristles on its head that grows thicker the angrier it gets. Boar Rush: it gathers itself for a second or so, then charges ten tiles straight (force 40). Rooting Quake: tremors spreading out ring after ring (quake 22; you are spared on a boardwalk; it can root up platforms, so they won’t stop it). Ram: up close (force 20). At 60% HP it goes to gnaw mulberries to heal (Gorging); hit it while it eats and it can’t. From half HP it calls up wild boars (Swine Horde). 「禽封豨於桑林。」 — “He took Fengxi in the Mulberry Forest.” (Huainanzi)' },
    '修蛇': { s: 21, kind: 'beast', ink: '#2c3b2a', hp: 2400, atk: 18, name: '修蛇', flavor: '修蛇（大魔王）：洞庭湖裡的長蛇，大字「蛇」當頭，身後拖著六個「尾」。命二千四（照難度加：初履二千七、人間三千、宗師三千五），只在水裡。浮著時追著船咬（力十八）；潛蹤：沉下去打不到，冒泡的地方一息半後浮上來撞船（船掉二十五）；長蛇纏舟：先貼著船盤起身子、船四周浮出一圈影子，蓄完船還貼著才纏上（趁這一下開走就落空），纏上了船四息動不了、每息掉八，纏著時打頭多吃五成；吞象：面前三格寬、四格長咬下去（溺三十），岸上離水兩格內也搆得到；命剩一半起吐毒涎（照蛇毒）。打尾吃四分之三，命剩一半以下只剩四分之一。', enFlavor: 'Xiushe, a great demon: the long serpent of Lake Dongting, a big 蛇 for a head trailing six 尾 behind. HP 2,400 (more by difficulty: 2,700 on First Steps, 3,000 on Mortal Realm, 3,500 on Grandmaster); found only in water. Surfaced, it chases boats and bites (force 18). Lurking: it sinks out of reach, and a second and a half after bubbles appear it surges up to ram the boat (the boat loses 25). Serpent Coils the Boat: it first coils up beside the boat, a ring of shadow around it, and only wraps on if still alongside (sail off in that moment and it misses); then the boat can’t move for four seconds and loses 8 a second, and while it coils, blows to the head do 50% more. Swallowing the Elephant: a bite three tiles wide and four long in front of it (drowning 30) that reaches even two tiles up the shore. From half HP it spits venom (like snake venom). Blows to the tail do three-quarters damage, and only a quarter once it is below half HP.' },
    '雕': { s: 16, kind: 'beast', ink: '#4a4f5c', hp: 520, atk: 16, name: '蠱雕', flavor: '蠱雕（小魔王）：像雕，頭上一隻角，在南邊（本島以南約兩百九十格外）的海上與陸上空盤旋。命五百二十（照難度加：初履六百、人間七百、宗師八百）。隔一陣一聲啼，像嬰兒在哭，聽得心裡發慌（心：愜意掉，懼得一息多出不了手）；再一陣從天上撲下來抓人（力十六），抓完又飛回高處。牠在天上時只有彈弓與青冥落羽打得到，撲下來貼著你時才是出手的時候。斃之得蠱雕殘體一或二塊。', enFlavor: 'Gudiao, a lesser demon: like an eagle, with a single horn on its head, circling over the seas and lands of the south (some 290 tiles or more south of the home island). HP 520 (more by difficulty: 600 on First Steps, 700 on Mortal Realm, 800 on Grandmaster). Every so often it cries like a wailing baby, and the sound unsettles you (dread: ease drops, and fear keeps you from striking for a second or so); then it dives from the sky to claw you (force 16) and flies back up. While it is aloft only a slingshot or the Feather of the Azure Void can reach it; when it swoops down beside you, that is your moment. Slay it for one or two Gudiao remains.' },
    '畢': { s: 11, kind: 'beast', ink: '#24766b', hp: 600, atk: 14, name: '畢方', flavor: '畢方（小魔王）：〈西山經〉「其狀如鶴，一足，赤文青質而白喙……見則其邑有訛火」。青底朱紋的「畢」字，一隻腳跳著走，只在火島上。命六百（照難度加：初履七百、人間八百、宗師九百），貼著啄一下十四（力）。落腳的地方就起訛火，踩上去灼傷；隔一陣一聲鳴，你身邊三處先冒出圈，一息後燒起來。斃之得畢方羽一或二根，對空神兵的料。', enFlavor: 'Bifang, a lesser demon. 「其狀如鶴，一足，赤文青質而白喙……見則其邑有訛火」 — “It looks like a crane, with one leg, red markings on a blue-green body and a white beak… where it appears, strange fires break out in the town.” (Classic of the Western Mountains) A blue-green 畢 with red markings that hops on one leg, found only on fire isles. HP 600 (more by difficulty: 700 on First Steps, 800 on Mortal Realm, 900 on Grandmaster); its peck at close range does 14 (force). Wherever it lands, false fire springs up and burns whoever steps in it. Every so often it cries: rings appear in three spots around you, and a second later they catch fire. Slay it for one or two Bifang feathers, material for the divine weapon that strikes the sky.' },
    '大風': { s: 9, kind: 'beast', ink: '#5b6b7a', hp: 1600, atk: 18, name: '大風', flavor: '大風（大魔王）：青丘之澤上的大鳥，在天上是風，撲下來是鳥。命一千六（照難度加：初履一千八、人間二千、宗師二千三）。在天上只有彈弓與青冥落羽打得到；撲下來抓一下（力，入木三分：一分鎖喉、二分加懼、三分深懼），貼著停一會兒，那是近身的時候。扶搖：腳下捲起旋風，把人拋出去、轉得暈頭（亂）；摧屋拔木：一陣狂風，吹垮磚屋、拔起樹；命剩一半起飛沙走石。', enFlavor: 'Dafeng, a great demon: the great bird over the marsh of Qingqiu, wind while it is in the sky and a bird when it swoops. HP 1,600 (more by difficulty: 1,800 on First Steps, 2,000 on Mortal Realm, 2,300 on Grandmaster). In the sky only a slingshot or the Feather of the Azure Void can reach it. It swoops to claw you (force, in three degrees of depth: the first chokes you, the second adds fear, the third deep fear), then lingers beside you a while: that is your time to close in. Whirlwind Ascent: a whirlwind rises under your feet, flings you away and spins you dizzy (confusion). Tearing Roofs, Uprooting Trees: a gale that topples brick houses and rips up trees. From half HP, Flying Sand and Stones.' },
    '共工': { s: 9, kind: 'beast', ink: '#b4392a', hp: 7200, atk: 30, name: '共工', flavor: '共工（終極魔王）：人面蛇身，朱髮，「怒而觸不周之山，天柱折，地維絕」。命七千二（照難度加：初履八千一、人間九千、宗師一萬零四百），再照取經與獨力的公式加。三副樣子輪著換：海（潛在地裡游，身後化成淖，從人腳下鑽出來）、陸（立成三格高的「工」，吸人、頭觸、隕石）、空（倒懸的「天」，力壓千鈞、星移斗轉）；換的時候現本相，那幾息不出招。凡鐵傷不深：非神兵只有三分之一；要用對的神兵——海是燭龍焚溟、陸是九閽鳴雷、空是青冥落羽，錯的只有三成。', enFlavor: 'Gonggong, the final demon: a man’s face on a serpent’s body, with vermilion hair. 「怒而觸不周之山，天柱折，地維絕」 — “In his fury he butted Buzhou Mountain; the pillar of heaven broke, the cord of the earth snapped.” (Huainanzi) HP 7,200 (more by difficulty: 8,100 on First Steps, 9,000 on Mortal Realm, 10,400 on Grandmaster), raised further by the formula for scrolls and fighting alone. He cycles through three forms: sea (swimming under the ground, leaving mire behind him, bursting up beneath you), land (standing as a 工 three tiles tall: pulling you in, Head Butt, meteors) and sky (an upside-down 天: Crushing Weight, Turning Stars). As he changes he shows his true form, and for those few seconds he doesn’t attack. Ordinary iron barely hurts him: weapons that are not divine do only a third. Use the right divine weapon: Zhulong’s Sea Fire for sea, Thunder of the Nine Gates for land, the Feather of the Azure Void for sky; the wrong one does only 30%.' },
    '朱雀': { s: 17, kind: 'beast', light: 3, ink: '#c23b22', hp: 9999, name: '朱雀', flavor: '朱雀，四象之南，棲在丹穴，四十格內才看得見。沒帶朱羽的人走近，牠就飛開，總離人五格以上；帶著朱羽，牠落下來等你。兩格內按 E 求教，牠教你氣順：窒與心的傷害少四分之一；魂環的鳳翎那一段多一顆十字星（那一段要斃了大風才亮）。', enFlavor: 'The Vermilion Bird, the southern of the Four Symbols, roosting at the Cinnabar Cave; you see it only within forty tiles. Approach without a vermilion plume and it flies off, always keeping five tiles or more away; carry one and it alights to wait for you. Press E within two tiles to learn from it, and it teaches you steady breath: choke and dread damage are cut by a quarter. The Phoenix Plume segment of the soul ring gains a cross-star (that segment lights up only when you slay Dafeng).' },
    '玄武': { s: 13, kind: 'beast', ink: '#1c1a17', hp: 9999, name: '玄武', flavor: '玄武，四象之北，龜與蛇，伏在玄洲島心，像一塊很久沒動的石頭，四十格內才看得見。不收信物：兩格內按 E 取經，每打一隻大魔王之前取一卷，四次。取經是一場試煉，玄武吐一個墨寫的影子讓你先打一回。', enFlavor: 'The Black Tortoise, the northern of the Four Symbols, tortoise and snake, lying at the heart of Xuan Isle like a stone that hasn’t moved in ages; you see it only within forty tiles. It takes no token: press E within two tiles to seek a scroll, one before each great demon you fight, four in all. Seeking a scroll is a trial: the Black Tortoise breathes out a shadow drawn in ink for you to fight first.' },
  };
  const VIS = { '草': [0.6, 0.42], '花': [0.62, 0.8], '棉': [0.75, 0.85], '麻': [0.72, 0.85], '沙': [0.58, 0.5], '礫': [0.62, 0.6], '田': [0.78, 0.6], '苗': [0.68, 0.8], '秀': [0.74, 0.85], '稻': [0.8, 0.92], '黍': [0.8, 0.92], '稷': [0.8, 0.92], '麥': [0.8, 0.92], '菽': [0.8, 0.92], '穗': [0.62, 0.6], '籬': [0.95, 0.95], '扉': [0.88, 0.95], '土': [0.6, 0.5], '灰': [0.6, 0.5], '雪': [0.7, 0.55],
    '水': [0.82, 0.8], '淼': [0.95, 0.9], '石': [0.72, 0.85], '山': [1.12, 1], '木': [0.9, 1], '果': [0.9, 1], '竹': [0.85, 0.95], '林': [1.0, 1], '森': [1.08, 1],
    '火': [0.9, 1], '炎': [1.0, 1], '焱': [1.1, 1], '灶': [0.95, 1], '鼎': [1.0, 1], '磚': [0.95, 1], '甓': [0.95, 1], '窯': [0.95, 1], '甕': [0.9, 1], '缸': [0.9, 1], '碑': [1.05, 1], '亭': [1.05, 1], '包': [0.9, 1], '煤': [1.0, 1], '鐵': [1.0, 1], '網': [1.0, 1], '罟': [1.0, 1], '罾': [1.0, 1], '偶': [1.0, 1], '櫃': [0.95, 1], '舟': [1.0, 1],
    '路': [0.55, 0.45], '墟': [0.88, 0.8], '門': [0.85, 0.9], '井': [0.9, 1],
    '漠': [0.6, 0.5], '丘': [0.78, 0.7], '池': [0.82, 0.8], '棗': [0.9, 1], '棠': [0.9, 1], '熔': [1.0, 1], '岩': [0.74, 0.85], '曜': [1.0, 1], '川': [0.85, 0.8], '湖': [0.85, 0.8], '湯': [0.85, 0.9], '窟': [0.82, 0.75] };
  for (const ch in DB) {
    const d = DB[ch];
    d.vis = VIS[ch] || [0.95, 1];
    if (d.walk === undefined) d.walk = 1;
    if (d.flam === undefined) d.flam = 0;
    if (d.light === undefined) d.light = 0;
    if (!d.ink) d.ink = INK.black;
    d.ch = ch;
  }

  // 囊中之物。工具：tool 類別、dmg 傷害、dur 耐久；light 手持照明半徑、life 可燃秒數；wear 穿戴即生效
  const ITEMS = {
    '石子': { s: 8, kind: 'item', flavor: '磨刀石。磨礪成工具，或重磨舊工具。', enFlavor: 'Pebbles serve as whetstones: grind them into tools, or regrind old ones.' },
    '虎首骨': { s: 27, kind: 'use', ward: 3, flavor: '虎的頭骨。放在船頭（在船上選中按 V，或面向停著的船按 F），三日內蜃不敢撞船，時間到了風化。孤帆船頭放兩個、方舟五個，各鎮各的。', enFlavor: 'A tiger’s skull. Mount it on the prow (select it aboard and press V, or face a moored boat and press F), and for three days no Shen dares ram the boat; then it crumbles. A skiff’s prow holds two, an ark’s five, each warding on its own.' },
    '豹首骨': { s: 29, kind: 'use', ward: 2, flavor: '豹的頭骨。放在船頭，二日內蜃不敢撞船，時間到了風化。', enFlavor: 'A leopard’s skull. Mounted on the prow, it keeps the Shen from ramming for two days, then crumbles.' },
    '狼首骨': { s: 29, kind: 'use', ward: 1, flavor: '狼的頭骨。放在船頭，一日內蜃不敢撞船，時間到了風化。', enFlavor: 'A wolf’s skull. Mounted on the prow, it keeps the Shen from ramming for one day, then crumbles.' },
    '扇': { s: 10, kind: 'use', flavor: '草四木一紮成的蒲扇，一搧就散。帶在囊裡：走進霧障時會問你要不要用它吹散；選中按 V，三格內的霧障也吹得散。', enFlavor: 'A rush fan bound from four grass and one wood; one wave and the fog scatters. Keep it in your bag: when you walk into a fog bank you are asked whether to use it; select it and press V to blow away fog banks within three tiles as well.' },
    '麻布': { s: 22, kind: 'item', flavor: '麻四棉二織成的布。做稻草人、船帆、燈帽。', enFlavor: 'Cloth woven from four hemp and two cotton. For scarecrows, sails and lamp hats.' },
    '木板': { s: 12, kind: 'item', flavor: '木二劈成兩塊板。造船、修船用；落了水，倒數到底時抱一塊多撐八息。', enFlavor: 'Two wood split into two planks. For building and repairing boats; in the water, when the countdown runs out, clinging to one keeps you afloat eight seconds longer.' },
    '船槳': { s: 29, kind: 'item', flavor: '木板二木一。', enFlavor: 'Two planks and one wood.' },
    '船帆': { s: 23, kind: 'item', flavor: '麻布四木二。', enFlavor: 'Four hemp cloth and two wood.' },
    '孤帆': { s: 16, kind: 'build', tile: '舟', ship: '孤帆', span: 2, single: true, flavor: '一葉孤帆，一乘二（往東西開就東西長，往南北開就南北長）。木板八、槳一、帆一。命一百二十五，船頭放得下兩個獸首骨。造好放在船艙（右下角，最多帶三艘）。正對著水、面前三乘三都是水就放得下，從船邊走上去或面向按 E 上船，船上 WASD 走、1234 開船、C 開船的介面（修船、放取首骨；最多修四次），可渡深海；面向它再按 F 收回船艙（船身有一格跟岸共邊才收得回）。落了水按 F 放船下水。', enFlavor: 'A lone skiff, 1×2 (long east–west when you sail east or west, long north–south when you sail north or south). Eight planks, one oar, one sail. HP 125; its prow holds two beast skulls. Once built it goes in your hold (bottom right; carry up to three). Face water squarely with a 3×3 of water in front and you can launch it; walk onto it from its side, or face it and press E, to board. Aboard, WASD walks, 1234 sails, and C opens the boat panel (repair it, mount and remove skulls; up to four repairs). It can cross the deep sea. Face it and press F again to stow it in the hold (one tile of the hull must share an edge with the shore). In the water, press F to launch a boat.' },
    '方舟': { s: 14, kind: 'build', tile: '舟', ship: '方舟', span: 5, single: true, flavor: '兩船相並為方舟，二乘三（往東西開就東西長，往南北開就南北長）。木板三十六、槳四、帆三、鐵八、麻布六、鎢鋼二。命四百二十，船快只有孤帆的六成，船頭放得下五個獸首骨。造好放在船艙（右下角，最多帶三艘）。正對著水、面前三乘三都是水才放得下，靠了岸按 F 收得回船艙；船上 C 開船的介面（修船最多三次、放取首骨）。落了水按 F 放船下水。', enFlavor: 'Two hulls lashed side by side make an ark, 2×3 (long east–west when you sail east or west, long north–south when you sail north or south). Thirty-six planks, four oars, three sails, eight iron, six hemp cloth, two tungsten steel. HP 420; it sails at only 60% of a skiff’s speed; its prow holds five beast skulls. Once built it goes in your hold (bottom right; carry up to three). You can launch it only facing water squarely with a 3×3 of water in front; once it is moored against the shore, press F to stow it in the hold. Aboard, C opens the boat panel (up to three repairs; mount and remove skulls). In the water, press F to launch a boat.' },
    '肉': { s: 6, kind: 'food', food: { eat: 20, hurt: 8 }, flavor: '生肉。生食傷身，烤之則美。', enFlavor: 'Raw meat. Raw it does you harm; grilled, it is delicious.' },
    '烤魚': { s: 21, kind: 'food', food: { eat: 40, side: true }, flavor: '灶上烤的魚。香。', enFlavor: 'Fish grilled on the stove. Savoury.' },
    // 垂釣的魚（v0.9.17 使用者定：撒網只撈淺水的魚，垂釣釣中層與深海的魚；可生吃可烤，烤了各有一頓的小增益，同五穀的做法）
    // 生吃只有飽、不傷身；烤了飽得多、有熱氣、加一頓的增益（MEALS，一次只有一頓，吃了新的換掉舊的，FISH_MEAL_T 日）。出處與原文在 FISH
    '何羅魚': { s: 37, kind: 'food', fish: true, food: { eat: 12 }, flavor: '一首而十身，其音如吠犬（〈北山經〉）。湖、川裡下竿釣得到。生吃飽 +12；烤了解毒，一頓之內毒傷少四分之一。', enFlavor: '「一首而十身，其音如吠犬。」 — “One head and ten bodies; it sounds like a barking dog.” (Classic of the Northern Mountains) Caught with a rod in lakes and rivers. Raw: food +12. Grilled, it cures poison, and for one meal poison damage is cut by a quarter.' },
    '鰼鰼魚': { s: 55, kind: 'food', fish: true, food: { eat: 10 }, flavor: '狀如鵲而十翼，可以禦火（〈北山經〉）。湖、川裡釣得到。生吃飽 +10；烤了一頓之內灼少四分之一、大漠的白天不曬熱。', enFlavor: '「狀如鵲而十翼，可以禦火。」 — “Shaped like a magpie with ten wings; it wards off fire.” (Classic of the Northern Mountains) Caught in lakes and rivers. Raw: food +10. Grilled, for one meal burn damage is cut by a quarter and the desert sun doesn’t heat you.' },
    '冉遺魚': { s: 32, kind: 'food', fish: true, food: { eat: 10 }, flavor: '魚身蛇首六足，食之使人不眯（〈西山經〉）。湖、川裡釣得到。生吃飽 +10；烤了一頓之內心傷、魄的蝕心都少四分之一。', enFlavor: '「魚身蛇首六足，食之使人不眯。」 — “A fish’s body, a snake’s head and six feet; eating it keeps nightmares away.” (Classic of the Western Mountains) Caught in lakes and rivers. Raw: food +10. Grilled, for one meal dread damage and the wraiths’ gnawing at your heart are both cut by a quarter.' },
    '赤鱬': { s: 32, kind: 'food', fish: true, food: { eat: 12 }, flavor: '其狀如魚而人面，其音如鴛鴦（〈南山經〉青丘之山）。只在青丘之澤的湖裡。生吃飽 +12；烤了命 +10，一頓之內回命快四分之一。', enFlavor: '「其狀如魚而人面，其音如鴛鴦。」 — “Like a fish with a human face; its voice is like a mandarin duck’s.” (Classic of the Southern Mountains, Mount Qingqiu) Found only in the lakes of the Qingqiu marsh. Raw: food +12. Grilled: HP +10, and for one meal HP recovers a quarter faster.' },
    '鯥': { s: 19, kind: 'food', fish: true, food: { eat: 14 }, flavor: '其狀如牛，陵居，蛇尾有翼，冬死而夏生（〈南山經〉柢山）。只有夏天（立夏到大暑）在湖、川釣得到。生吃飽 +14；烤了一頓之內震少四分之一。', enFlavor: '「其狀如牛，陵居，蛇尾有翼，冬死而夏生。」 — “Shaped like an ox, it lives on the hills, with a snake’s tail and wings; it dies in winter and lives again in summer.” (Classic of the Southern Mountains, Mount Di) Caught in lakes and rivers only in summer (Start of Summer to Major Heat). Raw: food +14. Grilled, for one meal quake damage is cut by a quarter.' },
    '文鰩魚': { s: 36, kind: 'food', fish: true, food: { eat: 10 }, flavor: '魚身而鳥翼，以夜飛（〈西山經〉泰器之山）。夜裡離岸的海、深海（離陸地、沙洲十八格外的淼）上釣得到，夜裡在深海行船偶爾自己飛上船來。生吃飽 +10；烤了亂、懼立刻好，一頓之內亂、懼消得快一倍。', enFlavor: '「魚身而鳥翼，以夜飛。」 — “A fish’s body with a bird’s wings; it flies by night.” (Classic of the Western Mountains, Mount Taiqi) Caught at night on the sea away from shore and on the deep sea (deep water more than eighteen tiles from land or sandbars); when you sail the deep at night, one sometimes flies aboard by itself. Raw: food +10. Grilled, it cures confusion and fear at once, and for one meal they wear off twice as fast.' },
    '陵魚': { s: 22, kind: 'food', fish: true, food: { eat: 18 }, flavor: '人面，手足，魚身，在海中（〈海內北經〉）。深海（離陸地、沙洲十八格外的淼）上少見。生吃飽 +18；烤了一頓之內落水撐得久四分之一（這一條是本作加的，原文沒說吃了怎樣）。', enFlavor: '「人面，手足，魚身，在海中。」 — “A human face, hands and feet, a fish’s body; it lives in the sea.” (Classic of the Regions Within the Seas: North) Rare, on the deep sea (deep water more than eighteen tiles from land or sandbars). Raw: food +18. Grilled, for one meal you last a quarter longer in the water (this effect is the game’s own; the original says nothing about eating it).' },
    '大魚': { s: 14, kind: 'food', fish: true, food: { eat: 25 }, flavor: '深海（離陸地、沙洲十八格外的淼）上釣起來的大魚，沒有名目，就是大。生吃飽 +25，烤了飽 +70。', enFlavor: 'A big fish hauled up from the deep sea (deep water more than eighteen tiles from land or sandbars). No name, just big. Raw: food +25; grilled: food +70.' },
    '烤何羅魚': { s: 47, kind: 'food', food: { eat: 35, cure: true, meal: '何羅' }, flavor: '烤何羅魚。飽 +35，解毒；一頓之內毒傷少四分之一（食之已癰）。', enFlavor: 'Grilled Heluo fish. Food +35, and it cures poison; for one meal poison damage is cut by a quarter (「食之已癰」 — “eating it cures boils”).' },
    '烤鰼鰼魚': { s: 65, kind: 'food', food: { eat: 30, meal: '鰼鰼' }, flavor: '烤鰼鰼魚。飽 +30；一頓之內灼少四分之一、大漠的白天不曬熱（可以禦火，食之不癉）。', enFlavor: 'Grilled Xixi fish. Food +30; for one meal burn damage is cut by a quarter and the desert sun doesn’t heat you (「可以禦火，食之不癉」 — “it wards off fire; eating it keeps jaundice away”).' },
    '烤冉遺魚': { s: 42, kind: 'food', food: { eat: 30, meal: '冉遺' }, flavor: '烤冉遺魚。飽 +30；一頓之內心傷、魄的蝕心都少四分之一（食之使人不眯，可以禦凶）。', enFlavor: 'Grilled Ranyi fish. Food +30; for one meal dread damage and the wraiths’ gnawing at your heart are both cut by a quarter (「食之使人不眯，可以禦凶」 — “eating it keeps nightmares away and wards off evil”).' },
    '烤赤鱬': { s: 42, kind: 'food', food: { eat: 35, heal: 10, meal: '赤鱬' }, flavor: '烤赤鱬。飽 +35、命 +10；一頓之內回命快四分之一（食之不疥）。', enFlavor: 'Grilled Chiru fish. Food +35, HP +10; for one meal HP recovers a quarter faster (「食之不疥」 — “eating it keeps scabies away”).' },
    '烤鯥': { s: 29, kind: 'food', food: { eat: 40, meal: '鯥' }, flavor: '烤鯥。飽 +40；一頓之內震少四分之一（食之無腫疾）。', enFlavor: 'Grilled Lu fish. Food +40; for one meal quake damage is cut by a quarter (「食之無腫疾」 — “eating it keeps swellings away”).' },
    '烤文鰩魚': { s: 46, kind: 'food', food: { eat: 30, calm: true, meal: '文鰩' }, flavor: '烤文鰩魚，其味酸甘。飽 +30，亂、懼立刻好；一頓之內亂、懼消得快一倍（食之已狂）。', enFlavor: 'Grilled Wenyao fish, sour and sweet. Food +30, and confusion and fear are cured at once; for one meal they wear off twice as fast (「食之已狂」 — “eating it cures madness”).' },
    '烤陵魚': { s: 32, kind: 'food', food: { eat: 45, meal: '陵魚' }, flavor: '烤陵魚。飽 +45；一頓之內落水撐得久四分之一。', enFlavor: 'Grilled Ling fish. Food +45; for one meal you last a quarter longer in the water.' },
    '烤大魚': { s: 24, kind: 'food', food: { eat: 70, side: true }, flavor: '烤大魚。飽 +70。', enFlavor: 'Grilled great fish. Food +70.' },
    '烤肉': { s: 16, kind: 'food', food: { eat: 55, heal: 10, side: true }, flavor: '灶上烤的肉。更香，還補一點血（+10）。', enFlavor: 'Meat grilled on the stove. Even more savoury, and it restores a little HP (+10).' },
    '蛇肉': { s: 17, kind: 'food', food: { eat: 15, hurt: 6 }, flavor: '蛇的屍身。生食傷身，烤之可食。', enFlavor: 'A snake’s carcass. Raw it does you harm; grilled, it is edible.' },
    '烤蛇': { s: 21, kind: 'food', food: { eat: 30, heal: 8, side: true }, flavor: '烤蛇。補一點血（+8）。', enFlavor: 'Grilled snake. Restores a little HP (+8).' },
    '蟾蜍肉': { s: 38, kind: 'food', food: { eat: 5, poison: [2, 5] }, flavor: '無毒蟾蜍的肉。生吃也中毒（每秒二，五秒），烤了加愜意；入鼎煉丹，前三顆成功率 8%、之後 1%。', enFlavor: 'Meat of a harmless toad. Eaten raw it still poisons you (2 a second for five seconds); grilled, it adds ease. In a cauldron for elixirs: 8% success for the first three, 1% after that.' },
    '毒蟾肉': { s: 38, kind: 'food', food: { eat: 5, poison: [3, 5] }, flavor: '有毒蟾蜍的肉。生吃中毒（每秒三，五秒），烤了加愜意；入鼎煉丹，前三顆成功率 12%、之後 2%。', enFlavor: 'Meat of a poisonous toad. Raw it poisons you (3 a second for five seconds); grilled, it adds ease. In a cauldron for elixirs: 12% success for the first three, 2% after that.' },
    '丹': { s: 4, kind: 'use', flavor: '鼎裡煉出的丹。選中按 V 服下：前五十顆每顆命上限 +3，之後每顆 +0.5，無上限。', enFlavor: 'An elixir refined in the cauldron. Select it and press V to take it: each of the first fifty raises your max HP by 3, each after that by 0.5, with no cap.' },
    '烤蟾': { s: 29, kind: 'food', food: { eat: 10, san: 10 }, flavor: '烤蟾蜍。飽 +10，愜意 +10。', enFlavor: 'Grilled toad. Food +10, ease +10.' },
    '醉果': { s: 23, kind: 'food', food: { knock: 60, eat: 2, san: 1, sta: -5 }, flavor: '放過十五夜的果子，醉了。吃了昏迷一刻（六十息），醒來飽 +2、愜意 +1、力 −5。', enFlavor: 'Fruit kept for fifteen nights, now fermented. Eat it and you pass out for a while (sixty seconds); when you wake: food +2, ease +1, stamina −5.' },
    '藥': { s: 19, kind: 'food', food: { heal: 35, cure: true }, flavor: '草三果一合成的藥。療傷 +35，解毒。', enFlavor: 'Medicine made from three grass and one fruit. Heals 35 and cures poison.' },
    '衣': { s: 6, kind: 'wear', slot: '襯', red: 0.02, warm: true, flavor: '舊式棉衣，當內襯穿。', enFlavor: 'An old cotton shirt, worn as an undershirt.' },
    '內襯': { s: 10, kind: 'wear', slot: '襯', red: 0.02, warm: true, flavor: '棉麻內襯。穿上禦寒減半、受傷減二分。五件穿齊、其中一件鎢鋼、十六重膽氣，便是山海衣。', enFlavor: 'A cotton-and-hemp undershirt. Worn, it halves the cold and cuts damage by 2%. Wear all five pieces, one of them tungsten steel, at courage tier 16, and you have the Raiment of Mountains and Seas.' },
    '布褲': { s: 15, kind: 'wear', slot: '褲', red: 0.02, flavor: '麻布褲。受傷減二分。', enFlavor: 'Hemp cloth trousers. Damage −2%.' },
    '布甲': { s: 10, kind: 'wear', slot: '甲', red: 0.03, flavor: '麻布甲。受傷減三分。', enFlavor: 'Hemp cloth armour. Damage −3%.' },
    '布帽': { s: 12, kind: 'wear', slot: '盔', red: 0.02, flavor: '麻布帽。受傷減二分。', enFlavor: 'A hemp cloth cap. Damage −2%.' },
    '布靴': { s: 13, kind: 'wear', slot: '靴', red: 0.01, flavor: '麻布靴。受傷減一分。', enFlavor: 'Hemp cloth boots. Damage −1%.' },
    '鐵甲': { s: 21, kind: 'wear', slot: '甲', red: 0.14, iron: true, flavor: '鐵甲。受傷減一成四；鐵甲鐵盔鐵靴三件齊，毒不侵，但慢四分之一。修補用鐵 1、2、4、8（同一件第幾次）。', enFlavor: 'Iron armour. Damage −14%. With iron armour, helmet and boots all worn, poison can’t touch you, but you move a quarter slower. Repairs cost 1, 2, 4, 8 iron (by how many times that piece has been repaired).' },
    '鐵盔': { s: 21, kind: 'wear', slot: '盔', red: 0.07, iron: true, flavor: '鐵盔。受傷減七分。修補用鐵 1、2、4、8（同一件第幾次）。', enFlavor: 'An iron helmet. Damage −7%. Repairs cost 1, 2, 4, 8 iron (by how many times that piece has been repaired).' },
    '鐵靴': { s: 21, kind: 'wear', slot: '靴', red: 0.05, iron: true, flavor: '鐵靴。受傷減五分。修補用鐵 1、2、4、8（同一件第幾次）。', enFlavor: 'Iron boots. Damage −5%. Repairs cost 1, 2, 4, 8 iron (by how many times that piece has been repaired).' },
    '釣竿': { s: 20, kind: 'item', rod: 1, rodLife: 40, flavor: '竹竿麻線。選中走到水邊，面向水按 F 拋竿，浮子落在前面一兩格的水上；浮子一沉再按 F 收。湖、川與離岸兩格以外的海（中層）釣得到奇魚；近岸的淺水是撒網的地方，竿不拋那裡；深海（離陸地、沙洲十八格外的淼）要大鉤。耐久四十，釣上一條耗一、線斷耗八，到零竿斷。', enFlavor: 'A bamboo rod with hemp line. Select it, go to the water’s edge, face the water and press F to cast; the float lands a tile or two out. When the float dips, press F to reel in. Lakes, rivers and sea more than two tiles from shore (the middle waters) hold strange fish; the shallows by the shore are for nets, and the rod won’t cast there. The deep sea (deep water more than eighteen tiles from land or sandbars) needs a great hook. Durability 40: each catch costs 1, a snapped line 8; at zero the rod breaks.' },
    // 五穀（v0.9.18）：是糧也是種——選中面向田按 F 下種；生嚼只有一點飽，在灶上用釜甑煮、蒸成菜才有一頓的增益
    '稻': { s: 15, kind: 'food', seed: '稻', food: { eat: 4 }, flavor: '稻穀。是糧也是種：芒種到大暑下種，田邊一格內要有水。生嚼飽 +4；釜上架甑蒸成稻飯。', enFlavor: 'Rice grain: food and seed alike. Sow from Grain in Ear to Major Heat, with water within one tile of the field. Chewed raw: food +4. Steam it in a steamer on a pot for steamed rice.' },
    '黍': { s: 12, kind: 'food', seed: '黍', food: { eat: 4 }, flavor: '黍。清明到小暑下種，耐瘦。生嚼飽 +4；釜上架甑蒸成黍糕。', enFlavor: 'Broomcorn millet. Sow from Clear and Bright to Minor Heat; it copes with poor soil. Chewed raw: food +4. Steam it in a steamer on a pot for millet cake.' },
    '稷': { s: 15, kind: 'food', seed: '稷', food: { eat: 4 }, flavor: '稷，就是粟（小米）。穀雨到大暑下種，耐瘦。生嚼飽 +4；在釜裡煮成稷粥。', enFlavor: 'Foxtail millet. Sow from Grain Rain to Major Heat; it copes with poor soil. Chewed raw: food +4. Boil it in a pot for millet porridge.' },
    '麥': { s: 11, kind: 'food', seed: '麥', food: { eat: 4 }, flavor: '麥。秋分到霜降下種，過冬不死，來年小滿收（麥秋至）。生嚼飽 +4；釜上架甑蒸成麥餅。', enFlavor: 'Wheat. Sow from Autumn Equinox to Frost’s Descent; it survives the winter and is harvested at Grain Buds the next year (“wheat harvest comes”). Chewed raw: food +4. Steam it in a steamer on a pot for wheat cake.' },
    '菽': { s: 12, kind: 'food', seed: '菽', food: { eat: 4 }, flavor: '菽，就是豆。立夏到立秋下種，收了地力 +1。生嚼飽 +4；在釜裡煮成豆羹。', enFlavor: 'Beans. Sow from Start of Summer to Start of Autumn; harvesting them gives the field +1 fertility. Chewed raw: food +4. Boil them in a pot for bean stew.' },
    '灰': { s: 6, kind: 'item', flavor: '草木灰。選中面向田按 F 撒下，地力 +1（最多四）。火燒過的地上取得到（楚越「火耕而水耨」）。', enFlavor: 'Plant ash. Select it, face a field and press F to spread it: fertility +1 (up to four). You can gather it from burned ground (as in old Chu and Yue, 「火耕而水耨」 — “tilling with fire, weeding with water”).' },
    '釜': { s: 10, kind: 'item', flavor: '鐵釜。帶在囊裡，灶的界面就多一欄「釜」：煮稷粥、豆羹、魚羹。', enFlavor: 'An iron pot. Carry it in your bag and the stove panel gains a pot column: boil millet porridge, bean stew and fish stew.' },
    '甑': { s: 17, kind: 'item', flavor: '甑，底有孔，架在釜上蒸。釜甑都帶著，灶上就蒸得了稻飯、黍糕、麥餅。', enFlavor: 'A steamer with holes in its base, set on a pot. Carry both pot and steamer and the stove can steam rice, millet cake and wheat cake.' },
    '絲衣': { s: 18, kind: 'wear', slot: '襯', red: 0.02, warm: true, silk: true, flavor: '柘絲織的內衣。穿在裡面：禦寒減半、受傷減二分，愜意回得快一成。', enFlavor: 'An undershirt of silkthorn silk. Worn underneath: it halves the cold, cuts damage by 2%, and ease recovers 10% faster.' },
    '鮫綃': { s: 30, kind: 'wear', slot: '襯', red: 0.02, warm: true, jiao: true, flavor: '鮫綃。「南海出鮫綃紗，泉先潛織，一名龍紗……以為服，入水不濡。」（《述異記》卷上）穿在裡面：落水的倒數慢五分之一，落水時的減益減半；跟內襯一樣禦寒減傷。', enFlavor: 'Jiaoren silk. 「南海出鮫綃紗，泉先潛織，一名龍紗……以為服，入水不濡。」 — “The Southern Sea yields jiaoren gauze, woven in secret beneath the water, also called dragon gauze… made into clothes, it does not get wet in water.” (Shuyi Ji) Worn underneath: the drowning countdown runs a fifth slower and the penalties in the water are halved; like an undershirt, it keeps out the cold and cuts damage.' },
    '盆景': { s: 21, kind: 'item', tile: '盆', flavor: '陶盆種了花。面向地上按 F 擺下；擺在自己蓋的屋裡算一樣擺設。', enFlavor: 'Flowers growing in a clay planter. Face the ground and press F to set it down; in a house you built it counts as one furnishing.' },
    '陶盆': { s: 20, kind: 'item', flavor: '窯裡燒的陶盆。加兩朵花做成盆景。', enFlavor: 'A clay planter fired in the kiln. Add two flowers to make potted flowers.' },
    '柘葉': { s: 21, kind: 'item', flavor: '柘樹的葉子，養蠶用：拿著面向箔按 F 放進去，一片一日餵得飽四隻蠶。', enFlavor: 'Silkthorn leaves, for silkworms: hold them, face a silkworm tray and press F to put them in. One leaf feeds four silkworms for a day.' },
    '蠶': { s: 24, kind: 'item', flavor: '野蠶，清明到芒種摘柘葉時偶爾帶下來。拿著面向屋裡的箔按 F 放進去，天天有柘葉吃，二十日結繭；立冬以後養不活。', enFlavor: 'Wild silkworms, sometimes picked up with silkthorn leaves from Clear and Bright to Grain in Ear. Hold them, face a silkworm tray indoors and press F to put them in; given silkthorn leaves every day, they spin cocoons in twenty days. After Start of Winter they can’t survive.' },
    '繭': { s: 19, kind: 'item', flavor: '蠶繭。三個繭加一瓶淡水，在灶上用釜繅成一束絲（瓶退回）。', enFlavor: 'Silkworm cocoons. Three cocoons and a bottle of fresh water reel into a skein of silk in a pot on the stove (you get the bottle back).' },
    '絲': { s: 12, kind: 'item', flavor: '繅好的柘絲。兩束給琴換上絲弦；三束加棉一織絲衣。', enFlavor: 'Reeled silkthorn silk. Two skeins restring a qin with silk; three skeins and one cotton weave a silk undershirt.' },
    '茶芽': { s: 14, kind: 'item', flavor: '剛採的茶芽。三芽在灶上用釜炒成兩撮茶。', enFlavor: 'Freshly picked tea buds. Three buds roast into two pinches of tea in a pot on the stove.' },
    '茶': { s: 10, kind: 'item', flavor: '炒青的茶葉，放多久都行。一撮加一瓶淡水，在灶上用釜烹成一瓶茶湯。', enFlavor: 'Roasted green tea leaves; they keep forever. One pinch and a bottle of fresh water brew a bottle of tea in a pot on the stove.' },
    '茶湯': { s: 22, kind: 'food', food: { san: 10, bottle: true, tea: true }, flavor: '一瓶茶湯。喝了愜意 +10，四分之一日內清神：不寐的罰少一倍、不打盹，力回得快一成；不算一頓。「茶之為用，味至寒，為飲最宜精行儉德之人。」（《茶經·一之源》）', enFlavor: 'A bottle of brewed tea. Drink it for ease +10 and a clear head for a quarter of a day: the sleeplessness penalty is one step lighter, you don’t doze off, and stamina recovers 10% faster. It doesn’t count as a meal. 「茶之為用，味至寒，為飲最宜精行儉德之人。」 — “As for its use, tea is cold by nature; as a drink it best suits people of careful conduct and frugal virtue.” (The Classic of Tea)' },
    '箔': { s: 14, kind: 'item', tile: '箔', flavor: '蠶箔。面向地上按 F 擺下，擺在屋裡（磚、甓、門、窗、墟圍得住的屋子）蠶才長。', enFlavor: 'A silkworm tray. Face the ground and press F to set it down; silkworms grow only indoors (in a house walled by brick, fired brick, doors, windows or ruins).' },
    '琴': { s: 12, kind: 'item', qin: true, single: true, flavor: '琴。選中按 V 撫琴：1 到 5 是宮商角徵羽，6 到 0 高八度；V、Esc 或走開就停。照琴譜彈得出曲子，各有用處。麻弦聲悶，絲弦（絲二）清亮。', enFlavor: 'A qin. Select it and press V to play: 1 to 5 are gong, shang, jue, zhi and yu, and 6 to 0 the same an octave higher; press V or Esc, or walk off, to stop. Play the tunes in the score for their effects. Hemp strings sound muffled; silk strings (two silk) ring clear.' },
    '粽': { s: 14, kind: 'food', food: { eat: 30, fest: 'duanwu' }, flavor: '粽。稻二、竹葉（竹一）、淡水一瓶，在灶上用釜煮兩個。飽 +30；端午那天吃，愜意另 +15。', enFlavor: 'Zongzi. Two rice, bamboo leaves (one bamboo) and a bottle of fresh water boil into two in a pot on the stove. Food +30; eaten on the Dragon Boat Festival, ease +15 more.' },
    '月餅': { s: 14, kind: 'food', food: { eat: 26, fest: 'zhongqiu' }, flavor: '月餅。麥二、棗一、淡水一瓶，在灶上用釜甑蒸兩個。飽 +26；中秋那天吃，愜意另 +15。', enFlavor: 'Mooncakes. Two wheat, one date and a bottle of fresh water steam into two with a pot and steamer on the stove. Food +26; eaten on the Mid-Autumn Festival, ease +15 more.' },
    '匾': { s: 11, kind: 'item', flavor: '匾。面向自己蓋的屋子的門按 F，從古書裡挑兩個字題上、掛在門上：狀態列與大地圖寫屋名，每天頭一回進門愜意 +1。拆門連匾一起收回。', enFlavor: 'A plaque. Face the door of a house you built and press F: pick two characters from the old books to inscribe, and hang it over the door. The status bar and the big map show the house’s name, and the first time each day you come in, ease +1. Taking down the door takes the plaque with it.' },
    '鮫珠': { s: 27, kind: 'item', tile: '珠', flavor: '鮫人泣的珠。面向地上按 F 擱下，是一盞滅不了的燈（照六格、魄三格內煙滅，雨雹都不怕）；帶在囊裡行船，夜裡船邊三格魄近不了。', enFlavor: 'A pearl wept by a jiaoren. Face the ground and press F to set it down: a lamp that never goes out (it lights six tiles, wraiths within three burn away, and rain and hail can’t hurt it). Carried in your bag at sea, it keeps wraiths from coming within three tiles of your boat at night.' },
    '鯤': { s: 19, kind: 'food', single: true, food: { eat: 1 }, flavor: '鯤。「鯤，魚子。」（《爾雅·釋魚》）小得看不清的一粒魚子。離了水兩日就乾了：放進有水的缸裡養著，或回北冥選中它面向深海按 F 放回去。生吃一口就沒了。', enFlavor: 'Kun. 「鯤，魚子。」 — “Kun: fish roe.” (Erya, “Explaining Fish”) A fish egg almost too small to see. Out of water it dries up in two days: keep it in a water vat with water in it, or go back to the Northern Darkness, select it, face the deep sea and press F to release it. Eat it raw and it is gone in one bite.' },
    '埴': { s: 11, kind: 'item', flavor: '埴，黏土。拿鋤在淡水（川、湖、池、泉）邊兩格內鋤土、鋤草，三成的機會帶出一塊；在沼裡鋤，五成。「埏埴以為器，當其無，有器之用。」（《老子》第十一章）在窯裡燒成陶。', enFlavor: 'Clay. Hoe earth or grass within two tiles of fresh water (river, lake, pool, spring) for a 30% chance of a lump; in a marsh, 50%. 「埏埴以為器，當其無，有器之用。」 — “Clay is shaped into a vessel; it is the emptiness inside that makes it useful.” (Laozi, chapter 11) Fire it into pottery in a kiln.' },
    '陶釜': { s: 21, kind: 'item', dur: 100, flavor: '陶釜。跟鐵釜一樣煮粥羹；用一次少一點，一百次就碎了。帶著鐵釜時先用鐵的。', enFlavor: 'A clay pot. Boils porridge and stew like the iron pot; each use wears it a little, and after a hundred uses it breaks. If you carry an iron pot, that is used first.' },
    '陶甑': { s: 28, kind: 'item', dur: 100, flavor: '陶甑。架在釜上蒸飯糕餅；用一次少一點，一百次就碎了。帶著鐵甑時先用鐵的。', enFlavor: 'A clay steamer. Set on a pot to steam rice and cakes; each use wears it a little, and after a hundred uses it breaks. If you carry an iron steamer, that is used first.' },
    '瓦': { s: 5, kind: 'item', flavor: '瓦。選中瓦、面向磚或甓按 F，蓋成瓦簷：簷下一格的燈雨淋不壞、冰雹砸不著，人站在簷下也不挨冰雹；蓋了瓦的磚，狂風與大風吹不垮。拆磚時瓦退回。', enFlavor: 'Roof tiles. Select them, face a brick or fired brick and press F to make tiled eaves: a lamp under the eaves is safe from rain and hail, and hail can’t hit you while you stand there; a tiled brick can’t be blown down by gales or by Dafeng. Taking down the brick gives the tiles back.' },
    '稷粥': { s: 27, kind: 'food', food: { eat: 34, meal: '稷' }, flavor: '稷粥。飽 +34；一頓之內飽掉得慢四分之一。', enFlavor: 'Millet porridge. Food +34; for one meal food drains a quarter slower.' },
    '豆羹': { s: 26, kind: 'food', food: { eat: 30, meal: '菽' }, flavor: '豆羹。飽 +30；一頓之內溫往冷掉得慢四分之一。', enFlavor: 'Bean stew. Food +30; for one meal you chill a quarter slower.' },
    '豉': { s: 11, kind: 'food', food: { eat: 8, side: true }, flavor: '豆豉：菽煮過、拌了鹽封著發的。飽 +8。不算一頓，配著五穀的菜吃算調和。《釋名·釋飲食》：「豉，嗜也。五味調和，須之而成，乃可甘嗜也。」', enFlavor: 'Fermented beans: beans boiled, salted and sealed to ferment. Food +8. It doesn’t count as a meal, but eaten alongside a grain dish it counts for harmony. 「豉，嗜也。五味調和，須之而成，乃可甘嗜也。」 — “Chi (豉) means relish: the five flavours need it to come together, and only then is food a delight.” (Shiming)' },
    '黍酒': { s: 22, kind: 'food', food: { eat: 8, san: 15, warm: 6, bottle: true }, flavor: '黍釀的酒，裝在瓶裡。飽 +8、愜意 +15、溫 +6，不算一頓。《詩·周頌·豐年》：「豐年多黍多稌……為酒為醴。」', enFlavor: 'Millet wine, bottled. Food +8, ease +15, temperature +6; it doesn’t count as a meal. 「豐年多黍多稌……為酒為醴。」 — “A good year, with millet and rice aplenty… made into wine and sweet spirits.” (Book of Songs)' },
    '稻飯': { s: 28, kind: 'food', food: { eat: 36, meal: '稻' }, flavor: '稻飯。飽 +36；一頓之內落水撐得久、窒消得快四分之一。', enFlavor: 'Steamed rice. Food +36; for one meal you last a quarter longer in the water and choke wears off a quarter faster.' },
    '黍糕': { s: 28, kind: 'food', food: { eat: 32, meal: '黍' }, flavor: '黍糕。飽 +32；一頓之內心傷少四分之一、懼消得快。', enFlavor: 'Millet cake. Food +32; for one meal dread damage is cut by a quarter and fear wears off faster.' },
    '麥餅': { s: 26, kind: 'food', food: { eat: 36, meal: '麥' }, flavor: '麥餅（蒸的）。飽 +36；一頓之內採、鑿、出手耗的力少四分之一。', enFlavor: 'Wheat cake (steamed). Food +36; for one meal gathering, mining and striking cost a quarter less stamina.' },
    '魚羹': { s: 30, kind: 'food', food: { eat: 26, side: true }, flavor: '魚羹。飽 +26。配著飯吃：「飯稻羹魚」，一時辰內先後吃了穀的菜與魚肉果，這一頓長一半（調和）。', enFlavor: 'Fish stew. Food +26. Have it with grain: 「飯稻羹魚」 — “rice for the meal, fish for the stew”. Eat a grain dish and fish, meat or fruit within one double-hour of each other, and that meal lasts half as long again (harmony).' },
    '大鉤': { s: 16, kind: 'item', rod: 2, rodLife: 80, flavor: '鐵鉤粗綸（任公子「為大鉤巨緇」，《莊子·外物》）。深海（離陸地、沙洲十八格外的淼）上才用得著，中層也釣得；深海上鉤的四條裡三條是凡魚。上了鉤要一下一下收（F，每下耗力三），收太急線繃斷、魚跑掉；太久不收魚也會掙脫。耐久八十。', enFlavor: 'An iron hook on thick line (Prince Ren 「為大鉤巨緇」 — “made a great hook and a huge line”, in the Zhuangzi). Needed only on the deep sea (deep water more than eighteen tiles from land or sandbars), though it fishes the middle waters too; on the deep sea three bites in four are ordinary fish. Once a fish is hooked, reel it in pull by pull (F, 3 stamina each): reel too fast and the line snaps and the fish gets away; wait too long and it wriggles free. Durability 80.' },
    '漁網': { s: 14, kind: 'build', tile: '網', flavor: '棉二麻二草三織成的小撒網，一乘一。拿著走到水邊，水上浮出淺色的網影；按 F 撒出，網影裡的魚一網打盡。耐久三十：網到 0、1、2、3 條以上各耗 1、2、4、7。四張可編成中網。', enFlavor: 'A small casting net woven from two cotton, two hemp and three grass, 1×1. Carry it to the water’s edge and a pale net shadow appears on the water; press F to cast, and every fish in the shadow is caught. Durability 30: a cast that catches 0, 1, 2 or 3+ fish costs 1, 2, 4 or 7. Four make a medium net.' },
    '中漁網': { s: 14, kind: 'build', tile: '罟', flavor: '四張小網編成的撒網，二乘二。拿著走到水邊按 F 撒，網影裡的魚一網打盡。耐久九十。四張可編成大網。', enFlavor: 'A casting net woven from four small nets, 2×2. Carry it to the water’s edge and press F to cast; every fish in the net shadow is caught. Durability 90. Four make a large net.' },
    '大漁網': { s: 17, kind: 'build', tile: '罾', flavor: '三乘三的大撒網。拿著走到水邊按 F 撒，網影裡的魚一網打盡。耐久二百四十。', enFlavor: 'A large 3×3 casting net. Carry it to the water’s edge and press F to cast; every fish in the net shadow is caught. Durability 240.' },
    '錦囊': { s: 16, kind: 'use', flavor: '麻布三棉二織成的錦囊。選中按 V 用掉：囊永久多兩格、具欄多一格。最多八個（已用的加囊裡的湊滿八個就不再織）。', enFlavor: 'A brocade pouch woven from three hemp cloth and two cotton. Select it and press V to use it up: your bag gains two slots for good, and your tool belt one. Up to eight (once those used plus those in your bag make eight, you can’t weave more).' },
    '龜甲': { s: 16, kind: 'use', flavor: '龜甲。選中按 V 灼而卜之：四分之一的機會得吉兆，五日內魄不來；不吉則甲裂無用。', enFlavor: 'A turtle shell. Select it and press V to burn it for divination: a one-in-four chance of a good omen, and no wraiths come for five days; otherwise the shell cracks and is useless.' },
    '子': { s: 3, kind: 'item', flavor: '偏旁「子」。晴夜月亮出來時，從村井的水裡撈起來的：井裡有水，水裡有月，月裡有字。《說文》：「字，乳也。从子在宀下，子亦聲。」拿著它站到村裡（井邊二十格內）的一間屋裡按 F，屋頂底下有了子，就寫成了「字」。', enFlavor: 'The radical 子 (child). Fished from the village well on a clear night when the moon is up: in the well there is water, in the water the moon, in the moon a character. 「字，乳也。从子在宀下，子亦聲。」 — “Zi: to nurture. From a child under a roof; the child also gives the sound.” (Shuowen) Hold it, stand in a house in the village (within twenty tiles of the well) and press F: with a child under the roof, it is written as 字.' },
    '寸': { s: 3, kind: 'item', flavor: '偏旁「寸」。夜裡從村門的門楣上拓下來的。《說文》：「寸，十分也。人手卻一寸動衇，謂之寸口。从又从一。」守字底下又說：「寸，法度也。」拿著它站到村裡（井邊二十格內）的一間屋裡按 F，屋頂底下有了寸，就寫成了「守」。', enFlavor: 'The radical 寸 (an inch; the rule). Rubbed off the lintel of a village door at night. 「寸，十分也。人手卻一寸動衇，謂之寸口。从又从一。」 — “Cun: ten tenths. An inch back from the hand the pulse moves; that spot is called the cun opening. From a hand and a stroke.” (Shuowen) Under 守 it adds 「寸，法度也」, “寸 is the rule”. Hold it, stand in a house in the village (within twenty tiles of the well) and press F: with 寸 under the roof, it is written as 守.' },   // v0.9.195
    '言': { s: 7, kind: 'item', flavor: '偏旁「言」。字、守都住進同一座村，你跟兩個都說過話以後，字從口裡說給你的一個字：人說出來的話。拿著它站到那座村的村井邊按 F——你自己就是人，人邊有了言，就寫成「信」。', enFlavor: 'The radical 言 (speech). Once Zi and Shou both live in the same village and you have spoken with each of them, Zi says it to you: the words a person speaks. Hold it, stand by that village’s well and press F. You are the person; with speech beside a person, 信 is written.' },   // v0.9.204 信（使用者選乙：言從字那裡拿）
    '青鱗': { s: 31, kind: 'item', flavor: '洞裡留下的一片青鱗。龍往東海去了：本島往東約五百七十格的深海上，就是青龍盤著的地方（拿到這片鱗，大地圖上就標得出來）。帶一顆蜃珠去求教（蜃殘體九塊、海水瓶三、淡水瓶一，在火旺的鼎裡熬成）。', enFlavor: 'An azure scale left in the cave. The dragon has gone to the East Sea: over deep water about 570 tiles east of the home island is where the Azure Dragon lies coiled (with this scale, the big map can mark it). Bring a mirage pearl to learn from it (nine Shen remains, three bottles of seawater and one of fresh water, boiled in a cauldron over a strong fire).' },
    '蜃殘體': { s: 48, kind: 'item', flavor: '斃蜃留下的殘體，一頭一或二塊（約三分之一的機會兩塊）。九塊加海水瓶三、淡水瓶一（「熬」底下四點），在火旺的鼎裡熬成一顆蜃珠（八成三的機會成，成了四個空瓶退回；不成鼎裡炸了、瓶都碎，殘體退回，宗師只退八塊）。', enFlavor: 'Remains left by a slain Shen, one or two pieces each (about a one-in-three chance of two). Nine pieces plus three bottles of seawater and one of fresh water (the four dots under 熬, “boil”) boil into a mirage pearl in a cauldron over a strong fire (83% chance; on success the four empty bottles come back; on failure the cauldron bursts, the bottles all shatter and the remains come back, only eight on Grandmaster).' },
    '蜃珠': { s: 23, kind: 'item', flavor: '九塊蜃殘體在鼎裡熬成的珠。東海青龍要的就是它：帶去求教，青龍收下就教你行船的水性。', enFlavor: 'A pearl boiled from nine Shen remains in a cauldron. It is what the Azure Dragon of the East Sea wants: bring it to learn from it, and once the Azure Dragon accepts it, it teaches you the ways of water.' },
    '鑿齒殘體': { s: 78, kind: 'item', flavor: '斃鑿齒留下的殘體，一頭一或二塊（約三分之一的機會兩塊）。九塊加鐵三、鎢鋼一，在火旺的鼎裡鑄成一枚虎符（八成三的機會成；不成鐵與鎢鋼熔掉了，殘體退回，宗師只退八塊）。', enFlavor: 'Remains left by a slain Zaochi, one or two pieces each (about a one-in-three chance of two). Nine pieces plus three iron and one tungsten steel cast into a tiger tally in a cauldron over a strong fire (83% chance; on failure the iron and tungsten steel melt away and the remains come back, only eight on Grandmaster).' },
    '虎符': { s: 19, kind: 'item', flavor: '九塊鑿齒殘體加鐵三、鎢鋼一，在鼎裡鑄成的符，一隻伏著的虎。虎嶺的白虎要的就是它：帶去兩格內按 E 求教，白虎收下就教你抗震。', enFlavor: 'A tally cast in a cauldron from nine Zaochi remains, three iron and one tungsten steel: a crouching tiger. It is what the White Tiger of Tiger Ridge wants: bring it within two tiles and press E to learn from it; once the White Tiger accepts it, it teaches you to withstand quakes.' },
    '燧石': { s: 22, kind: 'item', flavor: '打得出火星的石頭。火島的岩地、海邊偶爾露出一格「燧」；鑿石頭時五十分之一的機會出。燧石一、火把一、油脂一份做成火蝕。', enFlavor: 'A stone that strikes sparks. Now and then a flint outcrop (燧) shows on fire-isle rock or by the sea; chiselling stone has a one-in-fifty chance of giving one. One flint, one torch and one portion of fat make a sealed flame.' },
    '符紙': { s: 21, kind: 'item', flavor: '竹漿抄的黃紙，煤煙調墨、花汁點硃。寫一個到過的遁門的名字，紙一摺就到了那裡：在惜字亭或遁門前（按 E，或打開大地圖點一處）一張符紙、力十、飽八；離遁門遠，打開大地圖點一處，兩張符紙，還得站定三息。', enFlavor: 'Yellow paper made from bamboo pulp, written with ink from coal soot and dotted with cinnabar from flower juice. Write the name of a waygate you have lit, fold the paper, and you are there: at the Pavilion of Cherished Words or a waygate (press E, or pick a place on the big map) it costs one talisman paper, 10 stamina and 8 food; away from a waygate, pick a place on the big map and it costs two talisman papers, and you must stand still for three seconds.' },
    '火蝕': { s: 19, kind: 'item', flavor: '燧石打出火星，引著油脂與火把，封成一團不滅的火。鑄朱羽的料：蠱雕殘體九塊、精煤一、火蝕一，在火旺的鼎裡煉。', enFlavor: 'Sparks struck from flint light fat and a torch, and the fire is sealed into a ball that never goes out. Material for the vermilion plume: nine Gudiao remains, one refined coal and one sealed flame, refined in a cauldron over a strong fire.' },
    '蠱雕殘體': { s: 74, kind: 'item', flavor: '斃蠱雕留下的殘體，一頭一或二塊（約三分之一的機會兩塊）。九塊加精煤一、火蝕一，在火旺的鼎裡煉成一根朱羽（八成三的機會成；不成精煤與火蝕燒掉了，殘體退回，宗師只退八塊）。', enFlavor: 'Remains left by a slain Gudiao, one or two pieces each (about a one-in-three chance of two). Nine pieces plus one refined coal and one sealed flame refine into a vermilion plume in a cauldron over a strong fire (83% chance; on failure the refined coal and sealed flame burn away and the remains come back, only eight on Grandmaster).' },
    '朱羽': { s: 12, kind: 'item', flavor: '九塊蠱雕殘體加精煤一、火蝕一，在鼎裡煉成的一根朱紅的羽。丹穴的朱雀要的就是它：帶去兩格內按 E 求教，朱雀收下就教你氣順。', enFlavor: 'A vermilion plume refined in a cauldron from nine Gudiao remains, one refined coal and one sealed flame. It is what the Vermilion Bird of the Cinnabar Cave wants: bring it within two tiles and press E to learn from it; once the Vermilion Bird accepts it, it teaches you steady breath.' },
    '油脂': { s: 18, kind: 'item', flavor: '野豬野牛身上割下的油脂（斃之 35% 的機會得一份）。要裝在麻布包裡才帶得走。棉一油脂一，做成蠟燭三根。', enFlavor: 'Fat cut from wild boars and wild oxen (a 35% chance of a portion per kill). You can carry it only in a hemp fat bag. One cotton and one fat make three candles.' },
    '麻布包': { s: 16, kind: 'item', single: true, flavor: '麻布二、麻一縫的小包，專裝油脂，一包裝八份。包不會用掉，做東西時從包裡取油；沒有包，斃野豬野牛割下的油脂就帶不走。', enFlavor: 'A small bag sewn from two hemp cloth and one hemp, just for fat; it holds eight portions. The bag is never used up: crafting takes the fat from it. Without one, you can’t carry off the fat from a slain wild boar or wild ox.' },
    '畢方羽': { s: 21, kind: 'item', flavor: '斃畢方留下的羽，一頭一或二根（約三分之一的機會兩根），青底朱紋，摸上去是燙的。對空神兵青冥落羽的料：畢方羽六、鎢鋼三、竹六、麻布三。不是殘體，惜字亭不收。', enFlavor: 'A feather left by a slain Bifang, one or two each (about a one-in-three chance of two): red markings on blue-green, hot to the touch. Material for the divine weapon that strikes the sky, the Feather of the Azure Void: six Bifang feathers, three tungsten steel, six bamboo, three hemp cloth. It is not remains, so the Pavilion of Cherished Words won’t take it.' },
    '青冥落羽': { s: 37, kind: 'tool', tool: '弋', dmg: 120, dur: 240, flavor: '〈悲回風〉：「據青冥而攄虹兮，遂儵忽而捫天。」青冥是天。青竹為弓，白羽的矰，矰尾繫著絲，射出去收得回來，不用箭（以絲繫矰而射叫弋，手上這一件的字就是「弋」）；中了天上之物，羽紛紛落下。對空神兵：膽氣卅一重方可造、可挽。面前十格內最近的一隻，天上的（蠱雕、大風）一百二十（照難度再加三到五分），陸上海中的只有一成；射中天上的，絲纏住牠（繳），兩息半落不回天上。一下分形、神各半（六十、六十），形傷照牠的甲打折、神傷照牠的守打折；一下一息。隨身則膽氣減得快，同九閽鳴雷。', enFlavor: '「據青冥而攄虹兮，遂儵忽而捫天。」 — “Leaning on the azure void I spread the rainbow, and in a flash I touch the sky.” (Chuci, “Lament of the Whirling Wind”) The azure void is the sky. A bow of green bamboo and a white-feathered arrow with silk tied to its tail, so it can be drawn back after it flies; no ordinary arrows (shooting a corded arrow is called 弋, and that is the glyph of this weapon). Hit something in the sky and feathers drift down. The divine weapon that strikes the sky: you can make and draw it only at courage tier 31. It hits the nearest target within ten tiles in front: 120 to things in the sky (Gudiao, Dafeng), plus 3–5% by difficulty, but only a tenth to things on land or at sea. A sky target it hits is bound by the silk and can’t get back up for two and a half seconds. Each shot splits half and half into form and spirit damage (60 and 60): form damage is cut by its hide, spirit damage by its ward. One shot per second. Carried, it drains your courage faster, like the Thunder of the Nine Gates.' },
    '燭龍焚溟': { s: 58, kind: 'tool', tool: '焚', dmg: 120, dur: 240, flavor: '燭龍銜火，焚盡溟海。火屬而克海水，故為神兵。膽氣卅一重方可造、可揮：面向獸按 E，三格內諸獸同受灼燒，海中之物（蜃、龜）一百二十（照難度再加三到五分），陸上與天上之物減半。一下分形三十六、神八十四（多半是火），形傷照牠的甲打折、神傷照牠的守打折——殼厚甲厚的海物最怕牠；一下一息。隨身的膽氣減益與九閽鳴雷相同，幾件神兵同帶也只算一重。按 L 拿出（手上已是神兵就換另一件）、P 收回。', enFlavor: 'Zhulong holds fire in its mouth and burns the dark sea dry. Fire overcomes seawater, and so this is a divine weapon. You can make and wield it only at courage tier 31: face a beast and press E, and every beast within three tiles burns at once — things of the sea (Shen, turtles) take 120 (plus 3–5% by difficulty), things of the land and sky half that. Each blow splits into 36 form and 84 spirit damage (mostly fire): form damage is cut by its hide, spirit damage by its ward, so thick-shelled sea creatures fear it most. One blow per second. Carried, it drains your courage just like the Thunder of the Nine Gates; carrying several divine weapons counts only once. Press L to take it out (if you already hold a divine weapon, it switches to another) and P to put it away.' },
    '九閽鳴雷': { s: 26, kind: 'tool', tool: '鎚', dmg: 120, dur: 240, flavor: '撼地之鎚。膽氣卅一重方可造、可掄：面向獸按 E，三格內諸獸同受一百二十傷（照難度再加三到五分；海中天上之物減半）。一下分形七十二、神四十八，形傷照牠的甲打折、神傷照牠的守打折；一下一息。隨身則膽氣減得快（初履四日、人間三日、宗師二日一減，下限廿八／廿七／廿六重；宗師另慢慢掉力），兩件神兵同帶也只算一重；低於卅一重掄不動。按 L 拿出、P 收回。', enFlavor: 'A hammer that shakes the earth. You can make and swing it only at courage tier 31: face a beast and press E, and every beast within three tiles takes 120 (plus 3–5% by difficulty; half for things of the sea and sky). Each blow splits into 72 form and 48 spirit damage: form damage is cut by its hide, spirit damage by its ward. One blow per second. Carried, it drains your courage faster (a tier every four days on First Steps, three on Mortal Realm, two on Grandmaster, down to tiers 28, 27 and 26; on Grandmaster your stamina also slowly drains); carrying two divine weapons counts only once. Below courage tier 31 you can’t swing it. Press L to take it out and P to put it away.' },
    '鐵礦': { s: 21, flavor: '鐵礦石。礦二煤一入旺灶，煉成鐵。', enFlavor: 'Iron ore. Two ore and one coal in a blazing stove smelt into iron.' },
    '棗': { s: 12, kind: 'food', food: { eat: 15, side: true }, flavor: '綠洲的椰棗，曬乾了，放多久都不會醉。飽 +15。', enFlavor: 'Oasis dates, dried; they never ferment, however long you keep them. Food +15.' },
    '沙棠': { s: 12, kind: 'food', food: { eat: 8, meal: '沙棠' }, flavor: '沙棠的果子，黃花紅實，味如李而無核。生吃：飽 +8；一頓之內落水不沉，溺的倒數停著（可以禦水，食之使人不溺；郭璞注：「言體浮輕也，沙棠為木，不可得沉。」）。只長在大漠的綠洲邊。', enFlavor: 'Shatang fruit: red, tasting like a plum without a stone. Eaten raw: food +8, and for one meal you cannot sink — the drowning countdown stops while you are overboard (「可以禦水，食之使人不溺」 — “it wards off water: eat it and you will not drown”; Guo Pu’s note: the body turns light and buoyant, as shatang wood will not sink). It grows only by desert oases.' },   // v0.9.201
    '黑曜石': { s: 12, kind: 'item', flavor: '火島上鑿來的黑曜石，碎口鋒利如刀。黑曜石二、木一、麻一，磨成曜刃。', enFlavor: 'Obsidian chiselled on a fire isle; its broken edge is sharp as a knife. Two obsidian, one wood and one hemp grind into an obsidian blade.' },
    '鎢礦': { s: 21, flavor: '鎢礦石，鑿鐵礦脈時二十五分之一的機會挖到（真隨機）。鎢礦一、鐵礦二、精煤一入旺灶，煉成鎢鋼。', enFlavor: 'Tungsten ore: a one-in-twenty-five chance when you mine an iron vein (true random). One tungsten ore, two iron ore and one refined coal in a blazing stove smelt into tungsten steel.' },
    '精煤': { s: 14, flavor: '八塊煤煉成的精煤。煉鎢鋼、鍛鎢鋼具要它；入灶可燒九百息。', enFlavor: 'Refined coal, made from eight coal. Needed to smelt tungsten steel and forge tungsten-steel tools; in a stove it burns 900 seconds.' },
    '鎢鋼': { s: 21, flavor: '鎢鋼。可鍛刀鎬鋤劍斧，可打甲盔靴，強過鋼。', enFlavor: 'Tungsten steel, stronger than steel. It can be forged into sabers, picks, hoes, swords and axes, and made into armour, helmets and boots.' },
    '鎢鋼甲': { s: 21, kind: 'wear', slot: '甲', red: 0.22, iron: true, tung: true, life: 360, flavor: '鎢鋼甲。受傷減二成二，壽命三百六十日。修補第一次鐵一、再來鐵二、鐵三鎢鋼一、鐵六鎢鋼二，力十二、飽十五。', enFlavor: 'Tungsten-steel armour. Damage −22%; lasts 360 days. Repairs cost iron 1 the first time, then iron 2, iron 3 + tungsten steel 1, iron 6 + tungsten steel 2; each repair also takes 12 stamina and 15 food.' },
    '鎢鋼盔': { s: 21, kind: 'wear', slot: '盔', red: 0.11, iron: true, tung: true, life: 360, flavor: '鎢鋼盔。受傷減一成一，壽命三百六十日。修補第一次鐵一、再來鐵二、鐵三鎢鋼一、鐵六鎢鋼二，力十二、飽十五。', enFlavor: 'A tungsten-steel helmet. Damage −11%; lasts 360 days. Repairs cost iron 1 the first time, then iron 2, iron 3 + tungsten steel 1, iron 6 + tungsten steel 2; each repair also takes 12 stamina and 15 food.' },
    '鎢鋼靴': { s: 21, kind: 'wear', slot: '靴', red: 0.08, iron: true, tung: true, life: 360, flavor: '鎢鋼靴。受傷減八分，壽命三百六十日。修補第一次鐵一、再來鐵二、鐵三鎢鋼一、鐵六鎢鋼二，力十二、飽十五。', enFlavor: 'Tungsten-steel boots. Damage −8%; lasts 360 days. Repairs cost iron 1 the first time, then iron 2, iron 3 + tungsten steel 1, iron 6 + tungsten steel 2; each repair also takes 12 stamina and 15 food.' },
    '鐵': { s: 21, flavor: '煉好的鐵。可打甲、盔、靴，鍛鋼具，鑄鼎。', enFlavor: 'Smelted iron. It can be made into armour, helmets and boots, forged into steel tools and cast into cauldrons.' },
    '燈帽': { s: 33, kind: 'wear', slot: '帽', light: 2, single: true, fuel: 1000, flavor: '麻布燈帽。戴在頭上就有光，兩格，與盔不衝突；裝一根蠟燭燒一千息，燒完選中蠟燭按 V 續上。', enFlavor: 'A hemp cloth lamp hat. Wear it to light two tiles around you; it doesn’t clash with a helmet. A candle in it burns 1000 seconds; when it is spent, select a candle and press V to refit it.' },
    '竹筏': { s: 18, kind: 'tool', flavor: '囊中有筏，可行於淺水，捉魚更易。', enFlavor: 'With a raft in your bag you can cross shallow water, and fishing gets easier.' },
    '彈弓': { s: 15, kind: 'tool', tool: '弓', dmg: 6, dur: 80, flavor: '木叉麻筋，石子為彈。按 Y 拿出（在囊裡也行，再按收起），面向獸按 E 射一顆石子：九格內打得到，一下六，傷不重，挑釁意味卻重——被打的獸惱了，到你七格內就直撲過來，不管光、不管晝夜。耐久八十。', enFlavor: 'A wooden fork with hemp sinew, pebbles for shot. Press Y to take it out (from your bag too; press again to put it away), face a beast and press E to fire a pebble: it reaches nine tiles and does 6. Little harm, but plenty of provocation: the beast you hit is angered, and once within seven tiles of you it charges straight in, light or no light, day or night. Durability 80.' },
    '火把': { s: 11, kind: 'tool', light: 3, life: 180, flavor: '拿在手上才亮，照路三格，禦寒。燃盡即無。', enFlavor: 'Lights only when held: it lights the way for three tiles and keeps off the cold. Gone once it burns out.' },
    '蠟燭': { s: 37, kind: 'tool', light: 2, life: 240, flavor: '棉一肉一製成兩根，或棉一油脂一製成三根。拿在手上才亮，照路兩格。', enFlavor: 'One cotton and one meat make two; one cotton and one fat make three. Lights only when held: it lights the way for two tiles.' },
    '玻璃瓶': { s: 32, kind: 'item', flavor: '空瓶。面向水按 E 取海水，面向泉或井取淡水。', enFlavor: 'An empty bottle. Face water and press E for seawater; face a spring or well for fresh water.' },
    '海水瓶': { s: 36, kind: 'item', flavor: '一瓶海水，鹹，喝不得。放在旺的灶上蒸餾成淡水。', enFlavor: 'A bottle of seawater, salty and undrinkable. Set it on a blazing stove to distil it into fresh water.' },
    '淡水瓶': { s: 36, kind: 'food', food: { eat: 6, bottle: true }, flavor: '一瓶淡水。飲之解渴（飽 +6）。醉果二合淡水一成果酒。', enFlavor: 'A bottle of fresh water. Drink it to quench your thirst (food +6). Two fermented fruits and a bottle of fresh water make fruit wine.' },
    '果酒': { s: 18, kind: 'food', food: { eat: 12, san: 20, bottle: true }, flavor: '果酒。飽 +12，愜意 +20。', enFlavor: 'Fruit wine. Food +12, ease +20.' },
    '曜刃': { s: 18, kind: 'tool', tool: '刀', dmg: 60, dur: 25, brittle: true, flavor: '黑曜石磨的刃。一下六十，比鋼刀還利；但脆，耐久只有二十五，鈍了就碎，磨不回來，再做一把。刀是橫掃：一揮砍到面前三格（正前與兩斜）的獸，每隻照一下算。', enFlavor: 'A blade ground from obsidian. 60 a blow, sharper than a steel saber; but it is brittle, with only 25 durability, and once dull it shatters: it can’t be reground, so make another. A saber sweeps: one swing cuts the beasts in the three tiles in front (straight ahead and both diagonals), each taking a full blow.' },
    '石刀': { s: 7, kind: 'tool', tool: '刀', dmg: 30, dur: 50, flavor: '一下三十。獵鹿一刀，蛇蛛蟾三刀，豹狼六刀，打虎十二刀（虎皮厚，甲一成半）。刀是橫掃：一揮砍到面前三格（正前與兩斜）的獸，每隻照一下算。', enFlavor: '30 a blow. One cut for a deer, three for a snake, spider or toad, six for a leopard or wolf, twelve for a tiger (its thick pelt gives a tiger 15% hide). A saber sweeps: one swing cuts the beasts in the three tiles in front (straight ahead and both diagonals), each taking a full blow.' },
    '石鎬': { s: 23, kind: 'tool', tool: '鎬', dmg: 15, dur: 50, flavor: '鑿山採石、拆磚，快一倍。', enFlavor: 'Cuts through mountains, quarries stone and takes down bricks twice as fast.' },
    '石鋤': { s: 20, kind: 'tool', tool: '鋤', dmg: 15, dur: 50, flavor: '鋤在手，面向土或草按 E，鋤之成田。', enFlavor: 'With a hoe in hand, face earth or grass and press E to hoe it into a field.' },
    '石劍': { s: 20, kind: 'tool', tool: '劍', dmg: 40, dur: 50, flavor: '一下四十。鹿一劍，蛇蛛蟾三劍，豹狼五劍，虎九劍（豹狼的甲一成、虎一成半）。劍是直刺：一劍穿過正前那隻、刺到後面一格的獸，每隻照一下算。', enFlavor: '40 a blow. One thrust for a deer, three for a snake, spider or toad, five for a leopard or wolf, nine for a tiger (leopards and wolves have 10% hide, tigers 15%). A sword thrusts: one stroke pierces the beast straight ahead and the one in the tile behind it, each taking a full blow.' },
    '石斧': { s: 13, kind: 'tool', tool: '斧', dmg: 15, dur: 50, flavor: '伐木伐竹快一倍。斧當兵器慢而重：一下是原本的一倍半，揮得也慢一倍半，每息的傷害不變。斧破甲：劈下去只吃牠甲的一半，對野牛、龜、魔王這些皮厚的有用。', enFlavor: 'Fells trees and bamboo twice as fast. As a weapon the axe is slow and heavy: each blow does half again as much but takes half again as long to swing, so damage per second is the same. The axe cleaves hide: its blow meets only half of the beast’s hide, which helps against thick-skinned wild oxen, turtles and demons.' },
    '石戈': { s: 9, kind: 'tool', tool: '戈', dmg: 30, dur: 50, flavor: '石戈。長柄的兵器，往前一直線突刺三格：前兩格各一下三十（跟石刀一樣），第三格是戈尖、只吃一半。正前空著也搆得到後面的，中間有磚石山擋著就到那裡為止。長柄收回慢，一下要 0.6 息（刀劍 0.45）：先手搆遠是戈的事，近身連砍不如刀。', enFlavor: 'A stone dagger-axe. A long-shafted weapon that thrusts three tiles straight ahead: 30 to each of the first two tiles (like a stone saber), half at the third, where the tip is. It reaches past an empty tile to what lies behind; bricks, stone or mountains in the way stop it there. The long shaft is slow to draw back: 0.6 seconds a blow (sabers and swords 0.45). Striking first from range is the dagger-axe’s job; for quick cuts up close, a saber is better.' },
    // 鋼具：鐵二木一煤一鍛成，戰力是石具的 140%；耐久石具五十、鋼具七十五（v0.9.140 使用者定：石 40→50、鋼 56→71、鎢鋼 112→137、神兵 199→240；v0.9.150 使用者定上限個位數取到 5 或 10：鋼 71→75、鎢鋼 137→140、曜刃 24→25）
    '鋼刀': { s: 16, kind: 'tool', tool: '刀', dmg: 42, dur: 75, flavor: '鋼刀。一下四十二，耐久七十五。重磨用鐵 1、2、4、8（同一把第幾次）。刀是橫掃：一揮砍到面前三格（正前與兩斜）的獸，每隻照一下算。', enFlavor: 'Steel saber. 42 a blow, durability 75. Regrinding the same tool costs 1, 2, 4, then 8 iron. A saber sweeps: one swing cuts the beasts in the three tiles in front (straight ahead and both diagonals), each taking a full blow.' },
    '鋼鎬': { s: 16, kind: 'tool', tool: '鎬', dmg: 21, dur: 75, flavor: '鋼鎬。鑿山採礦，比石鎬快兩成，耐久七十五。重磨用鐵 1、2、4、8（同一把第幾次）。', enFlavor: 'Steel pick. Cuts through mountains and mines ore, 20% quicker than a stone pick; durability 75. Regrinding the same tool costs 1, 2, 4, then 8 iron.' },
    '鋼鋤': { s: 16, kind: 'tool', tool: '鋤', dmg: 21, dur: 75, flavor: '鋼鋤。鋤地成田，耐久七十五。重磨用鐵 1、2、4、8（同一把第幾次）。', enFlavor: 'Steel hoe. Hoes ground into fields; durability 75. Regrinding the same tool costs 1, 2, 4, then 8 iron.' },
    '鋼劍': { s: 16, kind: 'tool', tool: '劍', dmg: 56, dur: 75, flavor: '鋼劍。一下五十六，耐久七十五。重磨用鐵 1、2、4、8（同一把第幾次）。劍是直刺：一劍穿過正前那隻、刺到後面一格的獸，每隻照一下算。', enFlavor: 'Steel sword. 56 a blow, durability 75. Regrinding the same tool costs 1, 2, 4, then 8 iron. A sword thrusts: one stroke pierces the beast straight ahead and the one in the tile behind it, each taking a full blow.' },
    '鋼斧': { s: 16, kind: 'tool', tool: '斧', dmg: 21, dur: 75, flavor: '鋼斧。伐木伐竹，比石斧快兩成，耐久七十五。重磨用鐵 1、2、4、8（同一把第幾次）。斧當兵器慢而重：一下是原本的一倍半，揮得也慢一倍半，每息的傷害不變。', enFlavor: 'Steel axe. Fells trees and bamboo, 20% quicker than a stone axe; durability 75. Regrinding the same tool costs 1, 2, 4, then 8 iron. As a weapon the axe is slow and heavy: each blow does half again as much but takes half again as long to swing, so damage per second is the same.' },
    '鋼戈': { s: 16, kind: 'tool', tool: '戈', dmg: 42, dur: 75, flavor: '鋼戈。往前突刺三格，前兩格各四十二、第三格戈尖減半，一下 0.6 息（比刀慢）。耐久七十五，跟鋼刀一樣。重磨用鐵 1、2、4、8（同一把第幾次）。', enFlavor: 'Steel dagger-axe. Thrusts three tiles ahead: 42 to each of the first two, half at the tip in the third; 0.6 seconds a blow (slower than a saber). Durability 75, the same as a steel saber. Regrinding the same tool costs 1, 2, 4, then 8 iron.' },
    // 鎢鋼具：鎢鋼二木一精煤一鍛成，強度是鋼具的 150%、耐久一百四十（v0.9.140 前是鋼具的兩倍）；重磨要耗力也耗飽
    '鎢鋼刀': { s: 21, kind: 'tool', tool: '刀', dmg: 63, dur: 140, tung: true, flavor: '鎢鋼刀。一下六十三，耐久一百四十。重磨用鐵一、鐵二、鐵三鎢鋼一、鐵六鎢鋼二，耗力八、飽十。刀是橫掃：一揮砍到面前三格（正前與兩斜）的獸，每隻照一下算。', enFlavor: 'Tungsten-steel saber. 63 a blow, durability 140. Regrinding costs iron 1, iron 2, iron 3 + tungsten steel 1, then iron 6 + tungsten steel 2, plus 8 stamina and 10 food. A saber sweeps: one swing cuts the beasts in the three tiles in front (straight ahead and both diagonals), each taking a full blow.' },
    '鎢鋼鎬': { s: 21, kind: 'tool', tool: '鎬', dmg: 32, dur: 140, tung: true, flavor: '鎢鋼鎬。採得比石鎬快三成五，耐久一百四十。重磨用鐵一、鐵二、鐵三鎢鋼一、鐵六鎢鋼二，耗力八、飽十。', enFlavor: 'Tungsten-steel pick. 35% quicker to gather with than a stone pick; durability 140. Regrinding costs iron 1, iron 2, iron 3 + tungsten steel 1, then iron 6 + tungsten steel 2, plus 8 stamina and 10 food.' },
    '鎢鋼鋤': { s: 21, kind: 'tool', tool: '鋤', dmg: 32, dur: 140, tung: true, flavor: '鎢鋼鋤。耐久一百四十。重磨用鐵一、鐵二、鐵三鎢鋼一、鐵六鎢鋼二，耗力八、飽十。', enFlavor: 'Tungsten-steel hoe. Durability 140. Regrinding costs iron 1, iron 2, iron 3 + tungsten steel 1, then iron 6 + tungsten steel 2, plus 8 stamina and 10 food.' },
    '鎢鋼劍': { s: 21, kind: 'tool', tool: '劍', dmg: 84, dur: 140, tung: true, flavor: '鎢鋼劍。一下八十四，耐久一百四十。重磨用鐵一、鐵二、鐵三鎢鋼一、鐵六鎢鋼二，耗力八、飽十。劍是直刺：一劍穿過正前那隻、刺到後面一格的獸，每隻照一下算。', enFlavor: 'Tungsten-steel sword. 84 a blow, durability 140. Regrinding costs iron 1, iron 2, iron 3 + tungsten steel 1, then iron 6 + tungsten steel 2, plus 8 stamina and 10 food. A sword thrusts: one stroke pierces the beast straight ahead and the one in the tile behind it, each taking a full blow.' },
    '鎢鋼斧': { s: 21, kind: 'tool', tool: '斧', dmg: 32, dur: 140, tung: true, flavor: '鎢鋼斧。採得比石斧快三成五，耐久一百四十。重磨用鐵一、鐵二、鐵三鎢鋼一、鐵六鎢鋼二，耗力八、飽十。斧當兵器慢而重：一下是原本的一倍半，揮得也慢一倍半，每息的傷害不變。', enFlavor: 'Tungsten-steel axe. 35% quicker to gather with than a stone axe; durability 140. Regrinding costs iron 1, iron 2, iron 3 + tungsten steel 1, then iron 6 + tungsten steel 2, plus 8 stamina and 10 food. As a weapon the axe is slow and heavy: each blow does half again as much but takes half again as long to swing, so damage per second is the same.' },
    '鎢鋼戈': { s: 21, kind: 'tool', tool: '戈', dmg: 63, dur: 140, tung: true, flavor: '鎢鋼戈。往前突刺三格，前兩格各六十三、第三格戈尖減半，一下 0.6 息（比刀慢）。耐久一百四十，跟鎢鋼刀一樣。重磨用鐵一、鐵二、鐵三鎢鋼一、鐵六鎢鋼二。', enFlavor: 'Tungsten-steel dagger-axe. Thrusts three tiles ahead: 63 to each of the first two, half at the tip in the third; 0.6 seconds a blow (slower than a saber). Durability 140, the same as a tungsten-steel saber. Regrinding costs iron 1, iron 2, iron 3 + tungsten steel 1, then iron 6 + tungsten steel 2.' },
  };
  // 英文名（v0.9.82 英文介面第二步，docs/DAILY.md〈六十六〉〈六十七〉）：地上的字、囊格裡的字照舊是漢字，英文寫在提示、說明與訊息裡。
  // 一張表放在一起，校對時只看這裡；載入時掛到 DB／ITEMS 每一筆的 en 上（烤魚之類是程式產生的，也掛得到）。
  // 字庫（地上的字）與物品（囊裡的東西）分兩張：同一個字兩邊意思不同（鐵：礦脈／鐵），照 tnT()／tn() 各查各的。
  const DB_EN = {
    '白': 'blank paper', '田': 'field', '苗': 'seedlings', '秀': 'crop in ear', '稻': 'rice', '黍': 'broomcorn millet', '稷': 'foxtail millet', '麥': 'wheat', '菽': 'beans', '穗': 'fallen ears',
    '土': 'earth', '沙': 'sand', '礫': 'gravel', '灰': 'ash', '雪': 'snow', '路': 'path', '灘': 'tidal flat', '沼': 'marsh', '棧': 'boardwalk', '漠': 'desert', '丘': 'dune', '棠': 'shatang tree', '池': 'oasis pool', '棗': 'date palm',
    '熔': 'lava', '岩': 'volcanic rock', '曜': 'obsidian vein', '燧': 'flint outcrop', '川': 'river', '湖': 'lake', '湯': 'hot spring', '窟': 'cave',
    '草': 'grass', '花': 'flowers', '棉': 'wild cotton', '麻': 'wild hemp', '木': 'tree', '果': 'fruit tree', '竹': 'bamboo', '柘': 'silkthorn tree', '茶': 'tea bush', '林': 'grove', '森': 'deep forest',
    '水': 'shallow water', '淼': 'deep water', '石': 'stony ground', '磊': 'boulders', '山': 'mountain', '煤': 'coal seam', '鐵': 'iron vein', '火': 'fire', '炎': 'blaze', '焱': 'inferno',
    '灶': 'stove', '鼎': 'cauldron', '磚': 'brick', '窗': 'window', '床': 'bed', '台': 'platform', '階': 'steps', '門': 'door', '燈': 'lamp', '漁': 'fish weir', '網': 'small set net', '罟': 'medium set net', '罾': 'large set net',
    '箔': 'silkworm tray', '籬': 'fence', '扉': 'wicker gate', '屏': 'screen', '案': 'long table', '几': 'low table', '盆': 'potted flowers', '阱': 'pit trap', '穽': 'covered pit trap', '偶': 'scarecrow', '櫃': 'chest',
    '窯': 'kiln', '甕': 'storage jar', '缸': 'water vat', '珠': 'jiaoren pearl', '甓': 'fired brick', '舟': 'boat', '碑': 'stele', '罅': 'rift', '樁': 'pillar stump', '燐': 'will-o’-the-wisp', '桑': 'Fusang tree', '若': 'Ruomu tree', '建': 'Jianmu tree', '津': 'sea ford', '亭': 'Pavilion of Cherished Words',
    '包': 'dropped purse', '囊': 'small bag', '墟': 'ruin', '塔': 'tower', '寺': 'temple', '船': 'stranded boat', '泉': 'spring', '墓': 'grave', '洞': 'dragon’s cave', '井': 'well',
    '字': 'Zi', '守': 'Shou', '信': 'Xin', '炙': 'Zhi', '析': 'Xi', '初': 'Chu', '鮫': 'jiaoren', '雀': 'sparrow', '魚': 'fish', '鹿': 'deer', '狸': 'wildcat', '虎': 'tiger', '豹': 'leopard', '狼': 'wolf', '蛇': 'snake', '蛛': 'spider', '蟾': 'toad', '蠱': 'gu moth', '魄': 'wraith', '鷹': 'eagle', '龜': 'turtle',
    '豬': 'wild boar', '牛': 'wild ox', '蜃': 'Shen', '龍': 'dragon', '青龍': 'Azure Dragon', '齒': 'Zaochi', '白虎': 'White Tiger', '豨': 'Fengxi', '修蛇': 'Xiushe', '雕': 'Gudiao', '畢': 'Bifang', '大風': 'Dafeng', '共工': 'Gonggong', '朱雀': 'Vermilion Bird', '玄武': 'Black Tortoise',
  };
  const ITEM_EN = {
    '石子': 'pebbles', '虎首骨': 'tiger skull', '豹首骨': 'leopard skull', '狼首骨': 'wolf skull', '扇': 'fan', '麻布': 'hemp cloth', '木板': 'planks', '船槳': 'oar', '船帆': 'sail', '孤帆': 'skiff', '方舟': 'ark',
    '肉': 'meat', '烤魚': 'grilled fish', '何羅魚': 'Heluo fish', '鰼鰼魚': 'Xixi fish', '冉遺魚': 'Ranyi fish', '赤鱬': 'Chiru fish', '鯥': 'Lu fish', '文鰩魚': 'Wenyao flying fish', '陵魚': 'Ling fish', '大魚': 'great fish',
    '烤何羅魚': 'grilled Heluo fish', '烤鰼鰼魚': 'grilled Xixi fish', '烤冉遺魚': 'grilled Ranyi fish', '烤赤鱬': 'grilled Chiru fish', '烤鯥': 'grilled Lu fish', '烤文鰩魚': 'grilled Wenyao fish', '烤陵魚': 'grilled Ling fish', '烤大魚': 'grilled great fish',
    '烤肉': 'grilled meat', '蛇肉': 'snake meat', '烤蛇': 'grilled snake', '蟾蜍肉': 'toad meat', '毒蟾肉': 'poison toad meat', '丹': 'elixir', '烤蟾': 'grilled toad', '醉果': 'fermented fruit', '藥': 'medicine',
    '衣': 'old cotton shirt', '內襯': 'undershirt', '布褲': 'cloth trousers', '布甲': 'cloth armour', '布帽': 'cloth cap', '布靴': 'cloth boots', '鐵甲': 'iron armour', '鐵盔': 'iron helmet', '鐵靴': 'iron boots',
    '釣竿': 'fishing rod', '稻': 'rice', '黍': 'broomcorn millet', '稷': 'foxtail millet', '麥': 'wheat', '菽': 'beans', '灰': 'plant ash', '釜': 'iron pot', '甑': 'steamer', '絲衣': 'silk undershirt', '鮫綃': 'jiaoren silk',
    '盆景': 'potted flowers', '陶盆': 'clay planter', '柘葉': 'silkthorn leaves', '蠶': 'silkworms', '繭': 'cocoons', '絲': 'silk', '茶芽': 'tea buds', '茶': 'tea leaves', '茶湯': 'brewed tea', '箔': 'silkworm tray', '琴': 'qin',
    '粽': 'zongzi', '月餅': 'mooncake', '匾': 'plaque', '鮫珠': 'jiaoren pearl', '鯤': 'Kun', '埴': 'clay', '陶釜': 'clay pot', '陶甑': 'clay steamer', '瓦': 'roof tiles',
    '稷粥': 'millet porridge', '豆羹': 'bean stew', '豉': 'fermented beans', '黍酒': 'millet wine', '稻飯': 'steamed rice', '黍糕': 'millet cake', '麥餅': 'wheat cake', '魚羹': 'fish stew',
    '大鉤': 'great hook', '漁網': 'small net', '中漁網': 'medium net', '大漁網': 'large net', '錦囊': 'brocade pouch', '龜甲': 'turtle shell', '子': 'the radical 子', '寸': 'the radical 寸', '言': 'the radical 言', '青鱗': 'azure scale',
    '蜃殘體': 'Shen remains', '蜃珠': 'mirage pearl', '鑿齒殘體': 'Zaochi remains', '虎符': 'tiger tally', '燧石': 'flint', '符紙': 'talisman paper', '火蝕': 'sealed flame', '蠱雕殘體': 'Gudiao remains', '朱羽': 'vermilion plume',
    '油脂': 'fat', '麻布包': 'hemp fat bag', '畢方羽': 'Bifang feather', '青冥落羽': 'Feather of the Azure Void', '燭龍焚溟': 'Zhulong’s Sea Fire', '九閽鳴雷': 'Thunder of the Nine Gates',
    '鐵礦': 'iron ore', '棗': 'dates', '沙棠': 'shatang', '黑曜石': 'obsidian', '鎢礦': 'tungsten ore', '精煤': 'refined coal', '鎢鋼': 'tungsten steel', '鎢鋼甲': 'tungsten-steel armour', '鎢鋼盔': 'tungsten-steel helmet', '鎢鋼靴': 'tungsten-steel boots', '鐵': 'iron',
    '燈帽': 'lamp hat', '竹筏': 'bamboo raft', '彈弓': 'slingshot', '火把': 'torch', '蠟燭': 'candle', '玻璃瓶': 'glass bottle', '海水瓶': 'bottle of seawater', '淡水瓶': 'bottle of fresh water', '果酒': 'fruit wine', '曜刃': 'obsidian blade',
    '石刀': 'stone saber', '石鎬': 'stone pick', '石鋤': 'stone hoe', '石劍': 'stone sword', '石斧': 'stone axe', '石戈': 'stone dagger-axe',
    '鋼刀': 'steel saber', '鋼鎬': 'steel pick', '鋼鋤': 'steel hoe', '鋼劍': 'steel sword', '鋼斧': 'steel axe', '鋼戈': 'steel dagger-axe',
    '鎢鋼刀': 'tungsten-steel saber', '鎢鋼鎬': 'tungsten-steel pick', '鎢鋼鋤': 'tungsten-steel hoe', '鎢鋼劍': 'tungsten-steel sword', '鎢鋼斧': 'tungsten-steel axe', '鎢鋼戈': 'tungsten-steel dagger-axe',
  };
  const TOOL_EN = { '刀': 'saber', '鎬': 'pick', '鋤': 'hoe', '劍': 'sword', '斧': 'axe', '戈': 'dagger-axe', '弓': 'slingshot', '鎚': 'Thunder of the Nine Gates', '焚': 'Zhulong’s Sea Fire', '弋': 'Feather of the Azure Void' };
  for (const k in DB_EN) if (DB[k]) DB[k].en = DB_EN[k];
  const DB_ITEM_EN = { '石': 'stone', '棉': 'cotton', '麻': 'hemp', '木': 'wood', '果': 'fruit', '煤': 'coal' };   // 地上的字收進囊裡換個叫法：地上是樹、囊裡是木頭
  for (const k in DB_ITEM_EN) if (DB[k]) DB[k].enItem = DB_ITEM_EN[k];
  for (const k in ITEM_EN) if (ITEMS[k]) ITEMS[k].en = ITEM_EN[k];
  // 神兵雙傷（v0.9.33 使用者定）：牠的〔甲, 守〕——形傷照甲打折、神傷照守打折；凡兵、彈弓只有形傷，三件神兵一下分形、神兩份（game.js 的 GOD_SPLIT）。
  // 普通的獸只有甲、沒有守（小的軟的 0，狼豹一成、虎一成半、野豬兩成、野牛兩成半、龜有殼五成）；小魔王與大魔王兩樣都有；影子照真身；共工照形態的兵器成數（gongTake），不在這張表裡
  const DEFENSE = {
    '狼': [0.1, 0], '豹': [0.1, 0], '虎': [0.15, 0], '豬': [0.2, 0], '牛': [0.25, 0], '龜': [0.5, 0],
    '蜃': [0.4, 0], '齒': [0.2, 0], '雕': [0.2, 0.1], '畢': [0.2, 0.3],
    '豨': [0.5, 0.1], '修蛇': [0.4, 0.2], '大風': [0.3, 0.3]
  };
  const TOOL_NAMES = { '刀': '刀', '鎬': '鎬', '鋤': '鋤', '劍': '劍', '斧': '斧', '戈': '戈', '鎚': '九閽鳴雷', '焚': '燭龍焚溟', '弋': '青冥落羽' };   // v0.8.32：青冥落羽的字從「矰」改「弋」，射出去的仍是矰   // 石、鋼、鎢鋼都算
  // 船：兩種。off 是行船時船身相對於人的格子（人站在船身裡）；hp 命；slots 船頭放得下幾個獸首骨
  const SHIPS = {
    '孤帆': { w: 1, h: 2, hp: 125, slots: 2, speed: 1 },   // v0.9.107 使用者定：命 120 → 125   // v0.8.21 使用者定：孤帆改回一乘二、方舟改回二乘三（v0.8.18–v0.8.20 是二乘二、三乘三）；開船的方向定哪邊長
    '方舟': { w: 2, h: 3, hp: 420, slots: 5, speed: 0.6 },   // 船快是孤帆的六成；w×h 是南北長擺法，東西長倒過來（v0.8.17）
  };
  // 製作欄的大類（左側選）：每條配方照 id 歸類，沒列到的進「材料」
  const CRAFT_CATS = ['全部', '居所', '工具', '神兵', '衣甲', '燈火', '漁船', '食藥', '材料'];
  const CRAFT_CATS_EN = ['All', 'Home', 'Tools', 'Divine weapons', 'Clothes & armour', 'Light', 'Fishing & boats', 'Food & medicine', 'Materials'];   // 英文（v0.9.84），跟 CRAFT_CATS 一格一格對齊
  const CAT_OF = {
    '居所': ['brick', 'kiln', 'tray', 'door', 'fence', 'gate', 'window', 'bed', 'chest', 'stove', 'cauldron', 'scarecrow', 'trap', 'screen', 'table', 'stool', 'bonsai', 'plaque', 'bridge', 'platform', 'steps'],
    '工具': ['grind', 'regrind', 'crush', 'forge', 'forgew', 'obsidian', 'fan', 'sling', 'qin', 'qinsilk'],
    '神兵': ['hammer', 'seagod', 'skygod'],
    '衣甲': ['lining', 'pants', 'vest', 'cap', 'shoes', 'ironvest', 'helm', 'ironboots', 'wvest', 'whelm', 'wboots', 'silkrobe'],
    '燈火': ['torch', 'candle', 'oilbag', 'candle2', 'huoshi', 'lamp', 'hat'],
    '漁船': ['weir', 'net', 'midnet', 'bignet', 'bignet13', 'mendnet', 'rod', 'hook', 'raft', 'plank', 'oar', 'sail', 'ship', 'ark'],
    '食藥': ['fu', 'zeng', 'med', 'wine'],
  };
  function item(name) { return ITEMS[name] || DB[name] || null; }
  // 灶上：放什麼變什麼（n 一次要幾個，out 得幾個）
  const COOK = { '何羅魚': { out: '烤何羅魚' }, '鰼鰼魚': { out: '烤鰼鰼魚' }, '冉遺魚': { out: '烤冉遺魚' }, '赤鱬': { out: '烤赤鱬' }, '鯥': { out: '烤鯥' }, '文鰩魚': { out: '烤文鰩魚' }, '陵魚': { out: '烤陵魚' }, '大魚': { out: '烤大魚' }, '魚': { out: '烤魚' }, '肉': { out: '烤肉' }, '蛇肉': { out: '烤蛇' }, '蟾蜍肉': { out: '烤蟾' }, '毒蟾肉': { out: '烤蟾' }, '海水瓶': { out: '淡水瓶' }, '沙': { n: 3, out: '玻璃瓶', k: 2 }, '鐵礦': { n: 2, out: '鐵', k: 1, extra: { '煤': 1 }, verb: '煉成了' }, '鎢礦': { n: 1, out: '鎢鋼', k: 1, extra: { '鐵礦': 2, '精煤': 1 }, verb: '煉成了' } };

  // 垂釣（v0.9.17 使用者定：撒網只撈淺水的魚、垂釣釣中層與深海的魚，兩樣不重疊——網撈不到這些，竿也不拋近岸的淺水、釣不到尋常的魚）：
  // layer 在哪一層（mid 中層：湖、川、離岸兩格以外的海；deep 深海：淼），w 上鉤的份量，reels 收幾下（一下就是一拉就上來），
  // fresh 只在淡水（湖、川）、sea 只在海（水、淼）、zone 只在哪塊地界的水裡（份量另給 zw）、summer 只在夏天（立夏到大暑）、night 只在夜裡；
  // src／text 是出處與原文（v0.9.17 對過原文：何羅、鰼鰼在〈北山經〉，冉遺、文鰩在〈西山經〉，赤鱬、鯥在〈南山經〉，陵魚在〈海內北經〉）
  const FISH = [
    { n: '何羅魚', layer: 'mid', fresh: true, w: 3, reels: 2, src: '〈北山經〉譙明之山', enSrc: 'Classic of the Northern Mountains, Mount Qiaoming', text: '譙水出焉，西流注于河。其中多何羅之魚，一首而十身，其音如吠犬，食之已癰。', enText: 'The Qiao River rises here and flows west into the Yellow River. In it are many Heluo fish, with one head and ten bodies and a voice like a barking dog. Eating one cures abscesses.' },
    { n: '鰼鰼魚', layer: 'mid', fresh: true, w: 3, reels: 1, src: '〈北山經〉涿光之山', enSrc: 'Classic of the Northern Mountains, Mount Zhuoguang', text: '囂水出焉，而西流注于河。其中多鰼鰼之魚，其狀如鵲而十翼，鱗皆在羽端，其音如鵲，可以禦火，食之不癉。', enText: 'The Xiao River rises here and flows west into the Yellow River. In it are many Xixi fish. They are shaped like magpies with ten wings, their scales all at the tips of the feathers, and they cry like magpies. They can ward off fire, and eating one keeps jaundice away.' },
    { n: '冉遺魚', layer: 'mid', fresh: true, w: 3, reels: 1, src: '〈西山經〉英鞮之山', enSrc: 'Classic of the Western Mountains, Mount Yingdi', text: '涴水出焉，而北流注于陵羊之澤。是多冉遺之魚，魚身蛇首六足，其目如馬耳，食之使人不眯，可以禦凶。', enText: 'The Wan River rises here and flows north into the Lingyang Marsh. It is full of Ranyi fish, with a fish’s body, a snake’s head and six feet, and eyes like a horse’s ears. Eating one keeps nightmares away, and it can ward off evil.' },
    { n: '鯥', layer: 'mid', fresh: true, summer: true, w: 3, reels: 2, src: '〈南山經〉柢山', enSrc: 'Classic of the Southern Mountains, Mount Di', text: '多水，無草木。有魚焉，其狀如牛，陵居，蛇尾有翼，其羽在魼下，其音如留牛，其名曰鯥，冬死而夏生，食之無腫疾。', enText: 'There is much water here and no grass or trees. There is a fish shaped like an ox that lives on the hillsides. It has a snake’s tail and wings, with the feathers under its ribs, and its voice is like a liu ox. It is called the Lu. It dies in winter and comes back to life in summer, and eating one prevents swellings.' },
    { n: '赤鱬', layer: 'mid', fresh: true, zone: '大風', w: 0, zw: 10, reels: 1, src: '〈南山經〉青丘之山', enSrc: 'Classic of the Southern Mountains, Mount Qingqiu', text: '英水出焉，南流注于即翼之澤。其中多赤鱬，其狀如魚而人面，其音如鴛鴦，食之不疥。', enText: 'The Ying River rises here and flows south into the Jiyi Marsh. In it are many Chiru, shaped like fish with human faces, whose voice is like a mandarin duck’s. Eating one keeps scabies away.' },
    { n: '大魚', layer: 'mid', sea: true, w: 2, reels: 2 },
    { n: '大魚', layer: 'deep', w: 6, reels: 3 },
    { n: '文鰩魚', layer: 'mid', sea: true, night: true, w: 2, reels: 2, src: '〈西山經〉泰器之山', enSrc: 'Classic of the Western Mountains, Mount Taiqi', text: '觀水出焉，西流注于流沙。是多文鰩魚，狀如鯉魚，魚身而鳥翼，蒼文而白首赤喙，常行西海，遊於東海，以夜飛。其音如鸞雞，其味酸甘，食之已狂，見則天下大穰。', enText: 'The Guan River rises here and flows west into the Flowing Sands. It is full of Wenyao fish, shaped like carp, with a fish’s body and a bird’s wings, grey-green markings, a white head and a red beak. They travel the Western Sea and roam to the Eastern Sea, flying by night. Their voice is like the luan bird’s and their taste is sour and sweet. Eating one cures madness, and when they are seen, the whole land has a great harvest.' },
    { n: '文鰩魚', layer: 'deep', night: true, w: 4, reels: 2, src: '〈西山經〉泰器之山', enSrc: 'Classic of the Western Mountains, Mount Taiqi', text: '觀水出焉，西流注于流沙。是多文鰩魚，狀如鯉魚，魚身而鳥翼，蒼文而白首赤喙，常行西海，遊於東海，以夜飛。其音如鸞雞，其味酸甘，食之已狂，見則天下大穰。', enText: 'The Guan River rises here and flows west into the Flowing Sands. It is full of Wenyao fish, shaped like carp, with a fish’s body and a bird’s wings, grey-green markings, a white head and a red beak. They travel the Western Sea and roam to the Eastern Sea, flying by night. Their voice is like the luan bird’s and their taste is sour and sweet. Eating one cures madness, and when they are seen, the whole land has a great harvest.' },
    { n: '陵魚', layer: 'deep', w: 1, reels: 4, src: '〈海內北經〉', enSrc: 'Classic of Regions Within the Seas: North', text: '陵魚人面，手足，魚身，在海中。', enText: 'The Ling fish has a human face, hands and feet, and a fish’s body. It lives in the sea.' }
  ];
  // 一頓的增益（v0.9.17）：烤過的奇魚吃下去，FISH_MEAL_T 日內有這一樣；一次只有一頓，吃了新的換掉舊的
  const MEALS = {
    '何羅': { dish: '烤何羅魚', text: '毒傷少四分之一', enText: 'poison damage a quarter less' },
    '鰼鰼': { dish: '烤鰼鰼魚', text: '灼少四分之一、大漠白天不曬熱', enText: 'burns a quarter less; the desert sun doesn’t heat you' },
    '冉遺': { dish: '烤冉遺魚', text: '心傷與魄的蝕心少四分之一', enText: 'dread damage and the wraiths’ gnawing a quarter less' },
    '赤鱬': { dish: '烤赤鱬', text: '回命快四分之一', enText: 'HP recovers a quarter faster' },
    '鯥': { dish: '烤鯥', text: '震少四分之一', enText: 'quake damage a quarter less' },
    '文鰩': { dish: '烤文鰩魚', text: '亂、懼消得快一倍', enText: 'confusion and fear wear off twice as fast' },
    '陵魚': { dish: '烤陵魚', text: '落水撐得久四分之一', enText: 'stay afloat a quarter longer when overboard' },
    '沙棠': { dish: '沙棠', text: '落水不沉，溺的倒數停著', enText: 'you cannot sink: the drowning countdown stops while you are overboard' },   // v0.9.201 大漠綠洲邊的沙棠，生吃（〈西山經〉「食之使人不溺」）
    // 五穀的菜（v0.9.18）：照《素問·金匱真言論》五方之穀配五臟——麥肝（筋、力）、黍心、稷脾（運化、飽）、稻肺（氣：溺、窒）、豆腎（冬藏：溫）
    '麥': { dish: '麥餅', grain: true, text: '採、鑿、出手耗的力少四分之一', enText: 'gathering, digging and striking cost a quarter less stamina' },
    '黍': { dish: '黍糕', grain: true, text: '心傷少四分之一、懼消得快', enText: 'dread damage a quarter less; fear wears off faster' },
    '稷': { dish: '稷粥', grain: true, text: '飽掉得慢四分之一', enText: 'food drops a quarter slower' },
    '稻': { dish: '稻飯', grain: true, text: '落水撐得久、窒消得快四分之一', enText: 'last longer overboard and shake off choking faster, by a quarter' },
    '菽': { dish: '豆羹', grain: true, text: '溫往冷掉得慢四分之一', enText: 'you chill a quarter slower' }
  };
  const HARMONY_T = 1 / 12, HARMONY_K = 1.5;   // 調和（v0.9.18）：一時辰（十二分之一日）內先後吃了穀的菜與肉魚果（side），這一頓長一半，一頓只算一回
  // 灶上的釜甑（v0.9.18）：帶著釜，灶的界面多一欄；蒸的還要甑。每樣兩份穀（或魚）加一瓶淡水成兩份，空瓶退回；豉用海水、黍酒三份黍一瓶淡水成一瓶（v0.9.19）
  // 作物字照部件長（v0.9.21 一筆一筆寫；v0.9.236 使用者：「有些筆畫需要優化順序，目前顯得有點亂，一個字可以拆分成不同筆畫組而不必須是一筆一筆寫完」）：
  // 每個字分成四組（STROKE_PARTS：寫到第幾筆為一組），苗長前兩組、秀長後兩組，熟了寫全；長到第幾組、多濃由 world.cropStep() 算，畫在 render.js 的 partGlyph()。
  // 每一筆是一條中線（照霞鶩文楷 TC 描的，座標是十格見方的字身，乘十寫成整數：0–100，往右、往下），畫的時候字上每一點墨歸給離它最近的那一組，只露出長到的那幾組。
  // 筆順照台灣的筆順通則排（先上後下、先左後右、先橫後豎、先撇後捺、封口最後；艹作四畫）；臼、氺、艹、來這幾個部件我手上沒有教育部筆順學習網的原表可對，要再核。
  const STROKES = {
    '稻': [[37, 15, 25, 21, 12, 28], [10, 40, 41, 38], [26, 23, 26, 89], [25, 44, 18, 62, 8, 76], [32, 49, 39, 59],
      [82, 15, 66, 21, 53, 25], [61, 30, 67, 45], [77, 28, 87, 45], [49, 25, 46, 38, 42, 48],
      [63, 47, 50, 55], [46, 55, 48, 89], [51, 69, 61, 68], [66, 55, 86, 54, 82, 82], [67, 70, 80, 69], [52, 84, 86, 83]],
    '黍': [[71, 12, 45, 17, 21, 22], [15, 29, 83, 27], [47, 22, 47, 40], [45, 32, 30, 42, 13, 51], [53, 31, 70, 41, 85, 48],
      [50, 46, 35, 58, 7, 68], [51, 49, 70, 59, 91, 65],
      [48, 58, 49, 92, 37, 86], [30, 66, 40, 72], [17, 84, 43, 74], [67, 64, 57, 73], [54, 73, 80, 86]],
    '稷': [[37, 15, 24, 21, 11, 28], [9, 40, 41, 38], [26, 23, 26, 90], [25, 46, 18, 64, 8, 76], [31, 47, 38, 58],
      [45, 19, 47, 43], [46, 19, 81, 17, 79, 40], [50, 29, 78, 27], [63, 20, 63, 37], [50, 39, 80, 37],
      [54, 45, 45, 56, 41, 61], [68, 44, 69, 53, 89, 53],
      [58, 53, 50, 66, 40, 76], [53, 64, 76, 61, 62, 74, 35, 90], [54, 66, 66, 79, 92, 89]],
    '麥': [[21, 24, 79, 20], [48, 11, 49, 51], [31, 28, 16, 49], [33, 35, 40, 44], [69, 26, 55, 43], [69, 35, 76, 45], [47, 44, 30, 56, 11, 66], [53, 43, 70, 55, 89, 62],
      [44, 52, 30, 68, 19, 77], [40, 63, 67, 60, 50, 74, 11, 90], [39, 70, 52, 77, 66, 86]],
    '菽': [[13, 24, 36, 23], [34, 13, 38, 33], [42, 22, 86, 20], [63, 11, 57, 34],
      [33, 32, 33, 52], [36, 42, 47, 41], [14, 56, 51, 54], [33, 54, 34, 90, 23, 84], [21, 64, 13, 83], [43, 65, 50, 76],
      [52, 43, 79, 42, 65, 66, 45, 90], [56, 51, 68, 69, 92, 87]],
    '麦': [[22, 28, 77, 24], [29, 38, 69, 36], [47, 12, 49, 16, 49, 47], [14, 50, 87, 47], [43, 53, 34, 65, 18, 76], [41, 60, 67, 60, 52, 76, 30, 86, 11, 91], [35, 66, 50, 76, 66, 84, 88, 90]]   // 選了簡體時的麥（v0.9.236）
  };
  const STROKE_PARTS = {   // 稻：丿一丨｜禾｜爫｜臼；黍：丿一丨｜禾｜人｜氺；稷：丿一丨｜禾｜田｜八夊；麥：十｜兩個人｜來的撇捺｜夊；菽：艹｜上｜小｜又；麦：一一丨｜一｜丿㇇｜㇏
    '稻': [3, 5, 9, 15], '黍': [3, 5, 7, 12], '稷': [3, 5, 10, 15], '麥': [2, 6, 8, 11], '菽': [4, 7, 10, 12], '麦': [3, 4, 6, 7]
  };
  // 窯裡燒的（v0.9.21）：need 料、k 出幾個、t 燒幾個 KILN_T（四分之一日）；窯一次燒一窯
  // 匾上的字（v0.9.26 使用者定：不打字，從古書挑）：nm 兩三個字，src 出處的原句。拿不準作者的照舊題寫明（〈陋室銘〉舊題劉禹錫、〈卜居〉舊題屈原）
  const PLAQUES = [
    { nm: '觀復', src: '萬物並作，吾以觀復。（《老子》第十六章）', enSrc: '“The ten thousand things rise together, and I watch them return.” (Laozi, ch. 16)' },
    { nm: '抱樸', src: '見素抱樸，少私寡欲。（《老子》第十九章）', enSrc: '“Show plainness, hold to the uncarved block; keep selfishness small and desires few.” (Laozi, ch. 19)' },
    { nm: '上善', src: '上善若水。（《老子》第八章）', enSrc: '“The highest good is like water.” (Laozi, ch. 8)' },
    { nm: '知足', src: '知人者智，自知者明……知足者富。（《老子》第三十三章）', enSrc: '“To know others is wisdom; to know yourself is clarity… to know contentment is wealth.” (Laozi, ch. 33)' },
    { nm: '知止', src: '知止而後有定，定而後能靜。（《禮記·大學》）', enSrc: '“Know where to stop, and then you can be settled; once settled, you can be still.” (Book of Rites, “The Great Learning”)' },
    { nm: '日新', src: '苟日新，日日新，又日新。（《禮記·大學》引湯之盤銘）', enSrc: '“If you can renew yourself one day, renew yourself every day, and renew yourself again.” (Book of Rites, “The Great Learning”, quoting the inscription on King Tang’s basin)' },
    { nm: '慎獨', src: '莫見乎隱，莫顯乎微，故君子慎其獨也。（《禮記·中庸》）', enSrc: '“Nothing is more visible than the hidden, nothing plainer than the small; so the noble person is watchful when alone.” (Book of Rites, “The Doctrine of the Mean”)' },
    { nm: '中和', src: '致中和，天地位焉，萬物育焉。（《禮記·中庸》）', enSrc: '“Reach balance and harmony, and heaven and earth find their places and the ten thousand things are nourished.” (Book of Rites, “The Doctrine of the Mean”)' },
    { nm: '樂天', src: '樂天知命，故不憂。（《易·繫辭上》）', enSrc: '“Delighting in heaven and knowing your lot, you do not worry.” (Book of Changes, “Great Commentary”, part one)' },
    { nm: '自強', src: '天行健，君子以自強不息。（《易·乾·象》）', enSrc: '“Heaven moves on with vigour; so the noble person strives without rest.” (Book of Changes, Qian, “Image”)' },
    { nm: '厚德', src: '地勢坤，君子以厚德載物。（《易·坤·象》）', enSrc: '“The earth is yielding; so the noble person bears all things with deep virtue.” (Book of Changes, Kun, “Image”)' },
    { nm: '三省', src: '吾日三省吾身。（《論語·學而》）', enSrc: '“Each day I examine myself three times.” (Analects, Book 1)' },
    { nm: '不器', src: '君子不器。（《論語·為政》）', enSrc: '“The noble person is not a vessel.” (Analects, Book 2)' },
    { nm: '有鄰', src: '德不孤，必有鄰。（《論語·里仁》）', enSrc: '“Virtue is never alone; it always has neighbours.” (Analects, Book 4)' },
    { nm: '簞瓢', src: '一簞食，一瓢飲，在陋巷，人不堪其憂，回也不改其樂。（《論語·雍也》）', enSrc: '“A basket of rice, a gourd of water, a mean little lane — others could not bear the hardship, but Hui never lost his joy.” (Analects, Book 6)' },
    { nm: '曲肱', src: '飯疏食飲水，曲肱而枕之，樂亦在其中矣。（《論語·述而》）', enSrc: '“Coarse rice to eat, water to drink, a bent arm for a pillow — there is joy in that too.” (Analects, Book 7)' },
    { nm: '弘毅', src: '士不可以不弘毅，任重而道遠。（《論語·泰伯》）', enSrc: '“A scholar must be broad and resolute, for the load is heavy and the road is long.” (Analects, Book 8)' },
    { nm: '歲寒', src: '歲寒，然後知松柏之後彫也。（《論語·子罕》）', enSrc: '“Only when the year turns cold do we see that pine and cypress are the last to wither.” (Analects, Book 9)' },
    { nm: '舞雩', src: '浴乎沂，風乎舞雩，詠而歸。（《論語·先進》）', enSrc: '“Bathe in the Yi, take the breeze at the Rain Altar, and come home singing.” (Analects, Book 11)' },
    { nm: '浩然', src: '我善養吾浩然之氣。（《孟子·公孫丑上》）', enSrc: '“I am good at nourishing my flood-like qi.” (Mencius, Book 2A)' },
    { nm: '觀瀾', src: '觀水有術，必觀其瀾。（《孟子·盡心上》）', enSrc: '“There is an art to looking at water: you must look at its waves.” (Mencius, Book 7A)' },
    { nm: '寡欲', src: '養心莫善於寡欲。（《孟子·盡心下》）', enSrc: '“For nourishing the heart, nothing is better than having few desires.” (Mencius, Book 7B)' },
    { nm: '逍遙', src: '彷徨乎無為其側，逍遙乎寢臥其下。（《莊子·逍遙遊》）', enSrc: '“Wander idly beside it doing nothing, and lie down carefree beneath it.” (Zhuangzi, “Free and Easy Wandering”)' },
    { nm: '心齋', src: '唯道集虛。虛者，心齋也。（《莊子·人間世》）', enSrc: '“The Way gathers only in emptiness. Emptiness is the fasting of the heart.” (Zhuangzi, “The Human World”)' },
    { nm: '虛室', src: '瞻彼闋者，虛室生白，吉祥止止。（《莊子·人間世》）', enSrc: '“Look into that empty space: the empty room fills with light, and good fortune comes to rest there.” (Zhuangzi, “The Human World”)' },
    { nm: '坐忘', src: '離形去知，同於大通，此謂坐忘。（《莊子·大宗師》）', enSrc: '“Leave the body, cast off knowing, and become one with the great thoroughfare: this is sitting and forgetting.” (Zhuangzi, “The Great Teacher”)' },
    { nm: '知魚', src: '子非魚，安知魚之樂？（《莊子·秋水》）', enSrc: '“You are not a fish; how do you know the joy of fish?” (Zhuangzi, “Autumn Floods”)' },
    { nm: '守拙', src: '開荒南野際，守拙歸園田。（陶淵明〈歸園田居〉）', enSrc: '“I clear wild land at the edge of the southern fields, and keep to my clumsy ways back among the gardens.” (Tao Yuanming, “Returning to Live in the Country”)' },
    { nm: '結廬', src: '結廬在人境，而無車馬喧。（陶淵明〈飲酒〉）', enSrc: '“I built my hut among other people, yet hear no noise of carts and horses.” (Tao Yuanming, “Drinking Wine”)' },
    { nm: '東籬', src: '采菊東籬下，悠然見南山。（陶淵明〈飲酒〉）', enSrc: '“Picking chrysanthemums by the eastern fence, at ease I see the southern hills.” (Tao Yuanming, “Drinking Wine”)' },
    { nm: '寧靜', src: '非澹泊無以明志，非寧靜無以致遠。（諸葛亮〈誡子書〉）', enSrc: '“Without plainness you cannot make your aims clear; without calm you cannot reach far.” (Zhuge Liang, “Admonition to His Son”)' },
    { nm: '惜陰', src: '大禹聖者，乃惜寸陰；至於眾人，當惜分陰。（《晉書·陶侃傳》）', enSrc: '“Great Yu was a sage, yet he treasured every inch of shadow; the rest of us should treasure every fraction.” (Book of Jin, “Biography of Tao Kan”)' },
    { nm: '陋室', src: '斯是陋室，惟吾德馨。（〈陋室銘〉，舊題劉禹錫）', enSrc: '“This is a humble room, but my virtue makes it fragrant.” (“Inscription for a Humble Room”, traditionally attributed to Liu Yuxi)' },
    { nm: '卜居', src: '屈原既放，三年不得復見。（《楚辭·卜居》，舊題屈原）', enSrc: '“Qu Yuan had been banished, and for three years he could not see the king again.” (Songs of Chu, “Divining a Dwelling”, traditionally attributed to Qu Yuan)' }
  ];
  const KILN = {
    '陶釜': { need: { '埴': 2 }, k: 1, t: 1, note: '煮粥羹，用一百次', enNote: 'Cooks porridge and stew; lasts 100 uses' },
    '陶甑': { need: { '埴': 2 }, k: 1, t: 1, note: '架在釜上蒸，用一百次', enNote: 'Sits on a pot to steam; lasts 100 uses' },
    '甕': { need: { '埴': 4 }, k: 1, t: 2, note: '十二格，只裝吃的；穀變陳慢一半、果不醉', enNote: '12 slots, food only; grain ages half as fast and fruit won’t ferment' },
    '缸': { need: { '埴': 6 }, k: 1, t: 2, note: '屋外接雨雪，存六瓶淡水', enNote: 'Set it outdoors to catch rain and snow; holds six bottles of fresh water' },
    '瓦': { need: { '埴': 1 }, k: 4, t: 1, note: '蓋在磚、甓上成瓦簷', enNote: 'Lay them on bricks or fired bricks to make eaves' },
    '燈': { need: { '埴': 1, '油脂': 1 }, k: 2, t: 1, label: '陶燈', enLabel: 'clay lamp', note: '陶的油燈，一窯兩盞（跟石燈一樣）', enNote: 'A clay oil lamp, two per firing (the same as a stone lamp)' },
    '甓': { need: { '磚': 2 }, k: 2, t: 1, note: '燒過的磚（青磚），耐撞一倍半', enNote: 'Fired grey brick; takes half again as much battering' },
    '陶盆': { need: { '埴': 1 }, k: 1, t: 1, note: '加兩朵花做成盆景', enNote: 'Add two flowers to make potted flowers' }
  };
  const POT = {
    '稷粥': { vessel: '釜', verb: '煮', enVerb: 'boil', need: { '稷': 2, '淡水瓶': 1 }, k: 2 },
    '豆羹': { vessel: '釜', verb: '煮', enVerb: 'boil', need: { '菽': 2, '淡水瓶': 1 }, k: 2 },
    '魚羹': { vessel: '釜', verb: '煮', enVerb: 'boil', need: { '魚': 2, '淡水瓶': 1 }, k: 2 },
    '稻飯': { vessel: '甑', verb: '蒸', enVerb: 'steam', need: { '稻': 2, '淡水瓶': 1 }, k: 2 },
    '黍糕': { vessel: '甑', verb: '蒸', enVerb: 'steam', need: { '黍': 2, '淡水瓶': 1 }, k: 2 },
    '麥餅': { vessel: '甑', verb: '蒸', enVerb: 'steam', need: { '麥': 2, '淡水瓶': 1 }, k: 2 },
    '豉': { vessel: '釜', verb: '煮', enVerb: 'boil', need: { '菽': 2, '海水瓶': 1 }, k: 2 },            // v0.9.19：海水當鹽
    '黍酒': { vessel: '釜', verb: '釀', enVerb: 'brew', need: { '黍': 3, '淡水瓶': 1 }, k: 1, keep: true },   // v0.9.19：酒就裝在那個瓶裡，瓶不退
    '粽': { vessel: '釜', verb: '煮', enVerb: 'boil', need: { '稻': 2, '竹': 1, '淡水瓶': 1 }, k: 2 },        // v0.9.66 節令
    '月餅': { vessel: '甑', verb: '蒸', enVerb: 'steam', need: { '麥': 2, '棗': 1, '淡水瓶': 1 }, k: 2 },
    '茶': { vessel: '釜', verb: '炒', enVerb: 'pan-fire', need: { '茶芽': 3 }, k: 2 },                              // v0.9.66 茶：炒青、烹茶
    '茶湯': { vessel: '釜', verb: '烹', enVerb: 'steep', need: { '茶': 1, '淡水瓶': 1 }, k: 1, keep: true },
    '絲': { vessel: '釜', verb: '繅', enVerb: 'reel', need: { '繭': 3, '淡水瓶': 1 }, k: 1 }                   // v0.9.66 蠶：繅絲
  };
  // 五穀怎麼種（v0.9.18）：sow 哪幾個節氣下得了種（照 CAL.term 的序，立春 0）、grow 下種後幾日熟（麥照節氣：過冬、來年小滿熟）、
  // need 地力至少多少、cost 收一次地力減多少（菽是 −1，收了反而 +1）、water 要不要田邊一格有水；wild 野生苗田一年裡哪個節氣起是苗、秀、熟、遺穗
  const CROPS = {
    '麥': { sow: [15, 17], grow: 0, need: 2, cost: 1, wild: [15, 6, 7, 9] },
    '黍': { sow: [4, 10], grow: 26, need: 1, cost: 1, wild: [4, 10, 13, 15] },
    '稷': { sow: [5, 11], grow: 28, need: 1, cost: 1, wild: [5, 11, 13, 15] },
    '稻': { sow: [8, 11], grow: 32, need: 2, cost: 1, water: true, wild: [8, 12, 15, 17] },
    '菽': { sow: [6, 12], grow: 24, need: 1, cost: -1, wild: [6, 12, 14, 16] }
  };
  const CROP_HOLD = 15, CROP_FROST = [17, 2], FERT_MAX = 4, FERT_REST = 3, FERT_FALLOW = 15, FERT_WILD = 3, FERT_HOED = 2, WILD_P = 0.4, WILD_CELL = 6;
  // 熟了放 CROP_HOLD 日沒收就落成遺穗；霜降到雨水（CROP_FROST）還沒熟的苗、秀凍死（麥不怕）；地力最多 FERT_MAX，空著每 FERT_FALLOW 日回一點、回到 FERT_REST 為止；
  // 原本就是田的地力 FERT_WILD、鋤出來的 FERT_HOED。野生的苗田：WILD_CELL 見方一片、WILD_P 的機會一片長著同一種穀（稻要近水）；
  // v0.9.19 使用者定照地域分：青野（與本島）原本就是田的地方以麥為多；川原的河湖邊（底稿是草、兩格內有水）長稻與菽；大漠綠洲邊的草地長黍稷；雪原、火山沒有
  const WILD_MIX = {
    home: [['麥', 0.3], ['菽', 0.22], ['黍', 0.16], ['稷', 0.16], ['稻', 0.16]],
    '青': [['麥', 0.36], ['菽', 0.24], ['黍', 0.12], ['稷', 0.12], ['稻', 0.16]],
    '川': [['稻', 0.7], ['菽', 0.3]],
    '漠': [['黍', 0.5], ['稷', 0.5]]
  };
  const wildRegion = new Map();   // 一片苗田在哪個地域（同一片只算一次）
  function wildCrop(x, y, seed, base) {   // base：這格的底稿（田，或川原、大漠的草）；回這一片長什麼穀，沒有回 null；草地上的要不要近水由 world 判斷
    const cx = Math.floor(x / WILD_CELL), cy = Math.floor(y / WILD_CELL);
    if (U.rand2(cx, cy, seed + 97) >= WILD_P) return null;
    const mk = seed + ':' + cx + ',' + cy; let kind = wildRegion.get(mk);
    if (kind === undefined) {
      const px = cx * WILD_CELL + (WILD_CELL >> 1), py = cy * WILD_CELL + (WILD_CELL >> 1);
      kind = GEN >= 3 && Math.max(Math.abs(px), Math.abs(py)) > HOME_BOX ? regionAt(px, py, seed).kind : '';
      if (wildRegion.size > 6000) wildRegion.clear(); wildRegion.set(mk, kind);
    }
    let mix;
    if ((base || '田') === '田') mix = kind === '青' ? WILD_MIX['青'] : WILD_MIX.home;
    else if (base === '草' && (kind === '川' || kind === '漠')) mix = WILD_MIX[kind];
    else return null;
    let r = U.rand2(cx, cy, seed + 98);
    for (const [k, w] of mix) { if (r < w) return k; r -= w; }
    return mix[mix.length - 1][0];
  }
  // v0.9.66 茶與柘：生成底稿時，木有一些是柘、山腳的草坡有一片片茶（青野、川原與本島；原點四周 PLANT_CLEAR 格不動，出生點與惜字亭照舊）
  const PLANT_CLEAR = 24, ZHE_P = 0.07, TEA_CELL = 10, TEA_GARDEN = 0.2, TEA_P = 0.5, PLANT_KINDS = { home: 1, '青': 1, '川': 1 };
  const plantRegion = new Map();
  function plantKind(x, y, seed) {
    const cx = Math.floor(x / 16), cy = Math.floor(y / 16), mk = seed + ':' + cx + ',' + cy; let k = plantRegion.get(mk);
    if (k === undefined) { const px = cx * 16 + 8, py = cy * 16 + 8; k = Math.max(Math.abs(px), Math.abs(py)) <= HOME_BOX ? 'home' : GEN >= 3 ? regionAt(px, py, seed).kind : ''; if (plantRegion.size > 6000) plantRegion.clear(); plantRegion.set(mk, k); }
    return k;
  }
  function wildPlant(x, y, seed, base) {   // 這格底稿（木、草）要不要換成柘、茶；茶還要兩格內有山石（由 world 看）
    if (GEN === 6) return null;   // v0.9.135 試玩的紙沒有柘、茶
    if (Math.max(Math.abs(x), Math.abs(y)) < PLANT_CLEAR) return null;
    if (base === '木') return U.rand2(x, y, seed + 131) < ZHE_P && PLANT_KINDS[plantKind(x, y, seed)] ? '柘' : null;
    if (base === '草') { if (U.rand2(Math.floor(x / TEA_CELL), Math.floor(y / TEA_CELL), seed + 133) >= TEA_GARDEN || U.rand2(x, y, seed + 134) >= TEA_P) return null; return PLANT_KINDS[plantKind(x, y, seed)] ? '茶' : null; }
    return null;
  }
  // 採摘（v0.9.66）：春分（3）到霜降（17）有葉；柘一日一回、茶五日一回；茶春分（明前）四芽、清明穀雨三芽、立夏以後一芽；清明到芒種摘柘葉偶爾帶下野蠶
  const PLUCK_TERMS = [3, 17], ZHE_REST = 1, TEA_REST = 5, TEA_YIELD = (term) => term <= 3 ? 4 : term <= 5 ? 3 : 1, WORM_TERMS = [4, 8], WORM_P = 0.25, WORM_FIND = [2, 4];
  // 養蠶：一箔十二隻、柘葉存二十四片；一片一日餵四隻；屋裡（有屋頂）才長，二十日結繭；沒葉吃一日餓死四分之一；立冬到立春以前凍死
  const SILK = { cap: 12, leafCap: 24, perLeaf: 4, days: 20, starve: 0.25, cold: [18, 0] };
  const TEA_T = 0.25, TEA_STA = 1.1;   // 茶湯：四分之一日清神（不寐少一倍、不打盹），力回快一成
  // 琴（v0.9.66）：鍵 1–5 宮商角徵羽、6–0 高八度；照琴譜彈出曲子各有用處（一首一日一回）；隨手彈一下愜意 +0.5，一日最多 +15（絲弦多五成）
  const QIN_NOTES = ['宮', '商', '角', '徵', '羽', '少宮', '少商', '少角', '少徵', '少羽'];
  const QIN_HZ = [196, 220, 246.94, 293.66, 329.63, 392, 440, 493.88, 587.33, 659.26];
  const QIN_TUNES = [
    { id: 'luming', name: '鹿鳴', en: 'Deer Cry', seq: [0, 1, 2, 4, 2, 1, 0], src: '《詩·小雅·鹿鳴》：「呦呦鹿鳴，食野之苹。」', enSrc: '「呦呦鹿鳴，食野之苹。」 — “Yoo-yoo cry the deer, cropping the wormwood of the fields.” (Book of Songs, “Deer Cry”)', text: '十二格內惹惱的獸都消了氣；鹿不怕人，往你這邊來', enText: 'Riled beasts within twelve tiles calm down; deer lose their fear and come towards you' },
    { id: 'liushui', name: '流水', en: 'Flowing Water', seq: [4, 3, 2, 1, 2, 3, 4, 5], src: '《列子·湯問》：「伯牙鼓琴，志在登高山……志在流水。」', enSrc: '「伯牙鼓琴，志在登高山……志在流水。」 — “Boya played the qin with his mind on climbing high mountains… with his mind on flowing water.” (Liezi, “The Questions of Tang”)', text: '要在水邊（三格內）彈：四分之一日內垂釣魚上鉤快一倍', enText: 'Play it by the water (within three tiles): for a quarter day, fish bite twice as fast when you angle' },
    { id: 'luoyan', name: '平沙落雁', en: 'Wild Geese Alight on the Sands', seq: [2, 3, 5, 3, 2, 1, 0, 1], src: '明代琴曲（《古音正宗》收）', enSrc: 'A Ming-dynasty qin piece (collected in the Guyin Zhengzong)', text: '一行雁從頭上過，愜意 +12', enText: 'A skein of geese passes overhead: ease +12' },
    { id: 'meihua', name: '梅花三弄', en: 'Plum Blossom in Three Refrains', seq: [5, 4, 2, 4, 5, 7, 5], src: '相傳出自桓伊吹笛為王徽之「作三調」（《世說新語·任誕》；原是笛曲，後世譜成琴曲）', enSrc: 'Said to come from Huan Yi playing the flute for Wang Huizhi: 「作三調」 — “he played three airs” (A New Account of Tales of the World, “Free and Unrestrained”); first a flute piece, later set for the qin', text: '冬天（立冬到立春）彈：溫 +8，四分之一日內雪裡站著不凍；別的季節愜意 +8', enText: 'Play it in winter (Start of Winter to Start of Spring): temperature +8, and for a quarter day you can stand in the snow without freezing; in other seasons, ease +8' },
    { id: 'oulu', name: '鷗鷺忘機', en: 'Gulls and Egrets Forget Their Cares', seq: [0, 2, 3, 2, 4, 3, 2, 0], src: '《列子·黃帝》：「海上之人有好漚鳥者。」', enSrc: '「海上之人有好漚鳥者。」 — “There was a man by the sea who loved the gulls.” (Liezi, “The Yellow Emperor”)', text: '三兩隻雀落到身邊，不怕人、不啄田，愜意 +10', enText: 'Two or three sparrows settle beside you, unafraid, and leave the fields alone: ease +10' }
  ];
  const QIN_SAN = 0.5, QIN_SAN_DAY = 15, QIN_SILK = 1.5, QIN_TUNE_SAN = 8;
  // 節令（v0.9.66）：照曆法的月日（閏月不算），CAL.festival(d) 給鍵
  const FESTS = {
    shangyuan: { name: '上元', en: 'Lantern Festival', when: '正月十五', enWhen: '1st month, 15th', text: '上元燈節。夜裡身邊八格內點著三盞以上地上的燈，就是鬧元宵：愜意 +20。', enText: 'The Lantern Festival. At night, have three or more lamps lit on the ground within eight tiles of you and you are keeping the festival: ease +20.' },
    duanwu: { name: '端午', en: 'Dragon Boat Festival', when: '五月初五', enWhen: '5th month, 5th', text: '端午。這一天在船上，海上浮出三面「標」，照一二三的次序划過去就是競渡（愜意 +20、膽氣 +10）；這天吃粽，愜意另 +15。', enText: 'The Dragon Boat Festival. Be on a boat today and three marker flags (<span data-han>標</span>) rise from the sea; sail past them in order, one, two, three, and you have run the boat race (ease +20, courage +10). Eat zongzi today for another ease +15.' },
    qixi: { name: '七夕', en: 'Qixi', when: '七月初七', enWhen: '7th month, 7th', text: '七夕。夜裡晴天抬頭（T），織女與牽牛都在天上時看得見鵲橋：愜意 +15。', enText: 'Qixi. On a clear night, look up (T): while the Weaver Girl and the Herd Boy are both in the sky, you can see the bridge of magpies. Ease +15.' },
    zhongqiu: { name: '中秋', en: 'Mid-Autumn Festival', when: '八月十五', enWhen: '8th month, 15th', text: '中秋。夜裡晴天抬頭（T）賞月：愜意 +20；這天吃月餅，愜意另 +15。', enText: 'The Mid-Autumn Festival. On a clear night, look up (T) and admire the moon: ease +20. Eat a mooncake today for another ease +15.' },
    chongyang: { name: '重陽', en: 'Double Ninth', when: '九月初九', enWhen: '9th month, 9th', text: '重陽。登高：站上台，或走到群山環繞的地方（身旁八格有三格以上是山）：愜意 +15、膽氣 +5。', enText: 'Double Ninth. Climb high: stand on a platform, or go where mountains surround you (three or more of the eight tiles around you are mountain). Ease +15, courage +5.' },
    chuxi: { name: '除夕', en: 'New Year’s Eve', when: '臘月三十', enWhen: '12th month, 30th', text: '除夕。這一夜不睡，守歲到天亮（愜意回滿）；往旺著的灶裡添竹，爆竹一響，十二格內的魄都散了。', enText: 'New Year’s Eve. Don’t sleep tonight; see the old year out till dawn (ease fills up). Add bamboo to a blazing stove, and when the firecrackers bang, every wraith within twelve tiles scatters.' }
  };
  const FEST_SAN = { shangyuan: 20, duanwu: 20, qixi: 15, zhongqiu: 20, chongyang: 15 }, FEST_FOOD_SAN = 15, RACE_R = [10, 24], RACE_HIT = 1, LANTERN_N = 3, LANTERN_R = 8, HIGH_R = 1, HIGH_N = 3, CRACKER_R = 12;
  // 寫生（v0.9.66）：題字從古詩挑（tags：夜、雪、海、山、水、漠、春、秋），印從這幾方挑
  const XIE_LINES = [
    { t: '行到水窮處，坐看雲起時。', en: 'I walk to where the water ends, and sit to watch the clouds rise.', by: '王維〈終南別業〉', enBy: 'Wang Wei, “My Retreat at Zhongnan”', tags: '山水' },
    { t: '明月松間照，清泉石上流。', en: 'The bright moon shines between the pines; a clear spring flows over the stones.', by: '王維〈山居秋暝〉', enBy: 'Wang Wei, “Autumn Evening in the Mountains”', tags: '夜山水秋' },
    { t: '空山新雨後，天氣晚來秋。', en: 'In the empty hills after fresh rain, the evening air turns to autumn.', by: '王維〈山居秋暝〉', enBy: 'Wang Wei, “Autumn Evening in the Mountains”', tags: '山秋' },
    { t: '人閒桂花落，夜靜春山空。', en: 'At ease, I watch the osmanthus fall; the night is still, the spring hills empty.', by: '王維〈鳥鳴澗〉', enBy: 'Wang Wei, “Birdsong Stream”', tags: '夜山春' },
    { t: '大漠孤煙直，長河落日圓。', en: 'In the great desert a lone plume of smoke rises straight; over the long river the setting sun is round.', by: '王維〈使至塞上〉', enBy: 'Wang Wei, “Envoy to the Frontier”', tags: '漠' },
    { t: '渡頭餘落日，墟里上孤煙。', en: 'At the ferry the last of the sunset lingers; from the village a single smoke goes up.', by: '王維〈輞川閒居贈裴秀才迪〉', enBy: 'Wang Wei, “Living Idly at Wangchuan, for Pei Di”', tags: '水秋' },
    { t: '采菊東籬下，悠然見南山。', en: 'Picking chrysanthemums by the eastern fence, at ease I see the southern hills.', by: '陶淵明〈飲酒〉其五', enBy: 'Tao Yuanming, “Drinking Wine” No. 5', tags: '山秋' },
    { t: '山氣日夕佳，飛鳥相與還。', en: 'The mountain air is lovely at dusk; the birds fly home together.', by: '陶淵明〈飲酒〉其五', enBy: 'Tao Yuanming, “Drinking Wine” No. 5', tags: '山' },
    { t: '孤帆遠影碧空盡，惟見長江天際流。', en: 'The lone sail’s far shadow fades into the blue; I see only the Long River flowing to the edge of the sky.', by: '李白〈黃鶴樓送孟浩然之廣陵〉', enBy: 'Li Bai, “Seeing Meng Haoran Off to Guangling at Yellow Crane Tower”', tags: '海水' },
    { t: '相看兩不厭，只有敬亭山。', en: 'We gaze at each other and never tire — only Jingting Mountain and I.', by: '李白〈獨坐敬亭山〉', enBy: 'Li Bai, “Sitting Alone by Jingting Mountain”', tags: '山' },
    { t: '野渡無人舟自橫。', en: 'At the wild ferry, no one; the boat lies crosswise on its own.', by: '韋應物〈滁州西澗〉', enBy: 'Wei Yingwu, “West Stream at Chuzhou”', tags: '水' },
    { t: '春潮帶雨晚來急。', en: 'The spring tide, swelled by rain, runs fast at evening.', by: '韋應物〈滁州西澗〉', enBy: 'Wei Yingwu, “West Stream at Chuzhou”', tags: '水春' },
    { t: '千山鳥飛絕，萬徑人蹤滅。', en: 'Over a thousand hills no bird flies; on ten thousand paths no footprint.', by: '柳宗元〈江雪〉', enBy: 'Liu Zongyuan, “River Snow”', tags: '雪山' },
    { t: '孤舟蓑笠翁，獨釣寒江雪。', en: 'In a lone boat, an old man in straw cape and hat fishes alone in the cold river snow.', by: '柳宗元〈江雪〉', enBy: 'Liu Zongyuan, “River Snow”', tags: '雪水' },
    { t: '山重水複疑無路，柳暗花明又一村。', en: 'Hills upon hills, streams upon streams, and I doubt there is a way; then dark willows, bright flowers, and another village.', by: '陸游〈遊山西村〉', enBy: 'Lu You, “Visiting a Village West of the Hills”', tags: '山水春' },
    { t: '橫看成嶺側成峰，遠近高低各不同。', en: 'Seen across, a ridge; from the side, a peak; near or far, high or low, never the same.', by: '蘇軾〈題西林壁〉', enBy: 'Su Shi, “Written on the Wall at West Forest Temple”', tags: '山' },
    { t: '竹外桃花三兩枝，春江水暖鴨先知。', en: 'Beyond the bamboo, two or three sprays of peach blossom; the ducks are first to know the spring river is warm.', by: '蘇軾〈惠崇春江晚景〉', enBy: 'Su Shi, “Huichong’s Spring River at Evening”', tags: '水春' },
    { t: '海上生明月，天涯共此時。', en: 'Over the sea the bright moon rises; at the ends of the earth we share this hour.', by: '張九齡〈望月懷遠〉', enBy: 'Zhang Jiuling, “Gazing at the Moon, Thinking of One Far Away”', tags: '海夜' },
    { t: '星垂平野闊，月湧大江流。', en: 'Stars hang low over the wide plain; the moon surges on the great river’s flow.', by: '杜甫〈旅夜書懷〉', enBy: 'Du Fu, “Night Thoughts While Travelling”', tags: '夜水' },
    { t: '會當凌絕頂，一覽眾山小。', en: 'One day I will stand on the very summit and see all the other mountains small.', by: '杜甫〈望嶽〉', enBy: 'Du Fu, “Gazing at the Mountain”', tags: '山' },
    { t: '雞聲茅店月，人跡板橋霜。', en: 'Cockcrow, a thatched inn, the moon; footprints in the frost on the plank bridge.', by: '溫庭筠〈商山早行〉', enBy: 'Wen Tingyun, “Early Start on Mount Shang”', tags: '夜秋' },
    { t: '曲徑通幽處，禪房花木深。', en: 'A winding path leads somewhere secluded; the meditation hall lies deep in flowers and trees.', by: '常建〈題破山寺後禪院〉', enBy: 'Chang Jian, “The Meditation Court Behind Poshan Temple”', tags: '山春' },
    { t: '白日依山盡，黃河入海流。', en: 'The white sun sinks along the hills; the Yellow River flows into the sea.', by: '王之渙〈登鸛雀樓〉（《國秀集》作朱斌）', enBy: 'Wang Zhihuan, “On Stork Tower” (the Guoxiu Ji gives Zhu Bin)', tags: '山海' },
    { t: '落霞與孤鶩齊飛，秋水共長天一色。', en: 'Sunset clouds fly with a lone wild duck; the autumn water shares one colour with the endless sky.', by: '王勃〈滕王閣序〉', enBy: 'Wang Bo, “Preface to the Pavilion of Prince Teng”', tags: '水秋' }
  ];
  const XIE_SEALS = ['墨畫蒼生', '寫意', '逍遙', '山中人', '如是'];   // v0.9.122：拿掉原本第四方（起始頁那兩句的半句，使用者定不要再出現）
  const FISH_MEAL_T = 0.25, MEAL_CUT = 0.75;   // 一頓管四分之一日；增益多半是少四分之一（五穀的菜一樣）

  // 配方（製作耗力；level 要幾重膽氣）
  const RECIPES = [
    { id: 'brick', out: '磚', n: 2, need: { '土': 2, '草': 1 }, sta: 3, note: '獸不得過，砌一圈留一扇門', enNote: 'Beasts can’t pass; build a ring and leave a door' },
    { id: 'door', out: '門', n: 1, need: { '木': 3 }, sta: 4, note: '人能過，獸不能', enNote: 'You can pass; beasts can’t' },
    { id: 'fence', out: '籬', n: 2, need: { '木': 1, '麻': 1 }, sta: 2, note: '圍田：擋獸不擋光，圍起來不算屋子', enNote: 'Fences fields: stops beasts, not light; a fenced ring isn’t a house' },
    { id: 'gate', out: '扉', n: 1, need: { '木': 2, '麻': 1 }, sta: 2, note: '開在籬上的柴扉：人過得去，獸過不去', enNote: 'A wicker gate set in a fence: you can pass, beasts can’t' },
    { id: 'window', out: '窗', n: 1, need: { '木': 2, '麻布': 1 }, sta: 3, note: '擋獸不擋光；睡在窗多的屋裡愜意多回', enNote: 'Stops beasts, not light; sleep in a house with more windows for more ease' },
    { id: 'bed', out: '床', n: 1, need: { '棉': 6, '木': 2 }, sta: 10, note: '夜裡面向它按 R，一覺到天明', enNote: 'At night, face it and press R to sleep till dawn' },
    { id: 'chest', out: '櫃', n: 1, need: { '石': 4, '木': 4 }, sta: 6, note: '四角石四邊木，二十四格', enNote: 'Stone at the corners, wood on the sides; 24 slots' },
    { id: 'kiln', out: '窯', n: 1, need: { '石': 8, '土': 4 }, sta: 8, note: '擺在灶旁，借灶火燒陶', enNote: 'Set it beside a stove to fire pottery with its heat' },
    { id: 'torch', out: '火把', n: 4, need: { '石子': 1, '草': 3, '木': 2 }, sta: 2, note: '石子一草三木二成四根；拿在手上才亮', enNote: 'One pebble, three grass and two wood make four; gives light only while held' },
    { id: 'candle', out: '蠟燭', n: 2, need: { '棉': 1, '肉': 1 }, sta: 2, note: '拿在手上才亮，照兩格', enNote: 'Gives light only while held; lights two tiles' },
    { id: 'candle2', out: '蠟燭', n: 3, need: { '棉': 1, '油脂': 1 }, sta: 2, note: '油脂做的，一份油脂三根（從麻布包裡取）', enNote: 'Made with fat: one portion makes three (taken from a hemp fat bag)' },
    { id: 'talisman', out: '符紙', n: 2, need: { '竹': 2, '麻布': 1, '煤': 1, '花': 1 }, sta: 6, note: '遁門用：大地圖點一處（遁門邊一張，離門遠兩張）', enNote: 'For waygates: pick a place on the big map (one sheet at a waygate, two away from one)' },
    { id: 'huoshi', out: '火蝕', n: 1, need: { '燧石': 1, '火把': 1, '油脂': 1 }, sta: 2, note: '鑄朱羽的料；油脂從麻布包裡取', enNote: 'Used to cast the vermilion plume; the fat comes from a hemp fat bag' },
    { id: 'oilbag', out: '麻布包', n: 1, need: { '麻布': 2, '麻': 1 }, sta: 2, note: '裝油脂，一包八份；包不會用掉', enNote: 'Holds fat, eight portions a bag; the bag itself is never used up' },
    { id: 'lamp', out: '燈', n: 1, need: { '石': 2, '火把': 1 }, sta: 4, note: '放在地上，長明不滅', enNote: 'Set it on the ground; it never goes out' },
    { id: 'stove', out: '灶', n: 1, need: { '石': 6 }, sta: 6, demoNote: '烤食；添木續火', enDemoNote: 'Grill food; add wood to keep it burning', note: '烤食、燒瓶、蒸餾；添木續火', enNote: 'Grill food, fire bottles, distil water; add wood to keep it burning' },
    { id: 'fu', out: '釜', n: 1, need: { '鐵': 2 }, sta: 4, note: '帶在囊裡，灶上煮粥羹', enNote: 'Carry it in your bag to cook porridge and stew on a stove' },
    { id: 'zeng', out: '甑', n: 1, need: { '鐵': 1, '竹': 2 }, sta: 3, note: '架在釜上蒸飯糕餅，要跟釜一起帶著', enNote: 'Sits on the pot to steam rice and cakes; carry it along with the pot' },
    { id: 'cauldron', out: '鼎', n: 1, need: { '鐵': 3, '石': 4, '鎢鋼': 1, '精煤': 2 }, sta: 12, note: '煉丹用，添柴如灶', enNote: 'For making elixirs; add fuel as you would to a stove' },
    { id: 'fan', out: '扇', n: 1, need: { '草': 4, '木': 1 }, sta: 2, note: '一次性，吹散一片霧障', enNote: 'Single use: blows away one fog bank' },
    { id: 'obsidian', out: '曜刃', n: 1, need: { '黑曜石': 2, '木': 1, '麻': 1 }, sta: 6, note: '一下六十、耐久二十五；脆，鈍了就碎，磨不回來', enNote: 'Hits for 60, durability 25; brittle: it shatters when blunt and can’t be reground' },
    { id: 'qin', out: '琴', n: 1, need: { '木': 3, '麻': 4 }, sta: 6, note: '撫琴：選中按 V，數字鍵彈宮商角徵羽', enNote: 'Select it and press V; the number keys play gong, shang, jue, zhi and yu' },
    { id: 'qinsilk', out: null, need: { '絲': 2 }, sta: 2, note: '給囊裡的琴換上絲弦：聲音清亮，愜意多五成', enNote: 'Restrings the qin in your bag with silk: a clearer tone and half again the ease', restring: true },
    { id: 'sling', out: '彈弓', n: 1, need: { '木': 2, '麻': 3 }, sta: 4, note: '射石子：九格內，一下六；被打的獸七格內撲過來', enNote: 'Shoots pebbles within nine tiles, 6 a hit; a beast you hit charges you from up to seven tiles' },
    { id: 'seagod', out: '燭龍焚溟', n: 1, need: { '鎢鋼': 4, '精煤': 6, '火把': 4, '海水瓶': 3 }, sta: 60, level: 31, note: '三格內諸獸同受灼燒：海中之物一百二十，陸上天上減半', enNote: 'Burns every beast within three tiles: 120 to sea creatures, half to those on land and in the sky' },
    { id: 'grind', out: null, need: { '石': 1, '石子': 1, '木': 1 }, sta: 8, note: '磨礪：選刀、鎬、鋤、劍、斧、戈', enNote: 'Grind a tool: choose a saber, pick, hoe, sword, axe or dagger-axe', choose: ['石刀', '石鎬', '石鋤', '石劍', '石斧', '石戈'] },
    { id: 'regrind', out: null, need: { '石子': 1 }, sta: 3, demoNote: '重磨手中的工具，耐久復滿。同一把第 n 次：石子 1、2、4、8；之後照最後一檔', enDemoNote: 'Regrind the tool in hand to full durability. The nth time for the same tool: 1, 2, 4, 8 pebbles; after that, the cost stays at the last step', note: '重磨手中的工具，耐久復滿。同一把第 n 次：石具石子 1、2、4、8；鋼具鐵 1、2、4、8；鎢鋼具鐵一、鐵二、鐵三鎢鋼一、鐵六鎢鋼二；之後照最後一檔', enNote: 'Regrind the tool in hand to full durability. The nth time for the same tool: stone, 1, 2, 4, 8 pebbles; steel, 1, 2, 4, 8 iron; tungsten steel, iron 1, iron 2, iron 3 + tungsten steel 1, iron 6 + tungsten steel 2; after that, the cost stays at the last step', regrind: true },
    { id: 'crush', out: null, need: {}, sta: 2, note: '舊石器（手上那把石刀、石鎬、石鋤、石劍、石斧；手上不是石器就拿囊裡的）磨回石子二', enNote: 'Grinds an old stone tool (the stone saber, pick, hoe, sword or axe in hand; if you hold none, one from your bag) back into two pebbles', crush: true },
    { id: 'forge', title: '鍛鋼具', enTitle: 'Forge steel tools', out: null, need: { '鐵': 2, '木': 1, '煤': 1 }, sta: 10, note: '鍛鋼具：戰力是石具的 140%、耐久七十五（石具五十），採得快兩成', enNote: 'Forge steel tools: 140% of stone in strength, durability 75 (stone 50), and 20% quicker to gather with', choose: ['鋼刀', '鋼鎬', '鋼鋤', '鋼劍', '鋼斧', '鋼戈'] },
    { id: 'coke', out: '精煤', n: 1, need: { '煤': 8 }, sta: 4, note: '八煤成一精煤，煉鎢鋼用', enNote: 'Eight coal make one refined coal, for smelting tungsten steel' },
    { id: 'forgew', title: '鍛鎢鋼具', enTitle: 'Forge tungsten-steel tools', out: null, need: { '鎢鋼': 2, '木': 1, '精煤': 1 }, sta: 16, note: '鍛鎢鋼具：強度是鋼的 150%、耐久一百四十，採得快三成五', enNote: 'Forge tungsten-steel tools: 150% of steel in strength, durability 140, and 35% quicker to gather with', choose: ['鎢鋼刀', '鎢鋼鎬', '鎢鋼鋤', '鎢鋼劍', '鎢鋼斧', '鎢鋼戈'] },
    { id: 'lining', out: '內襯', n: 1, need: { '棉': 4, '麻': 2 }, sta: 6, note: '禦寒減半，減傷 2%', enNote: 'Halves the cold; −2% damage taken' },
    { id: 'pants', out: '布褲', n: 1, need: { '麻布': 2, '棉': 2 }, sta: 5, note: '減傷 2%', enNote: '−2% damage taken' },
    { id: 'vest', out: '布甲', n: 1, need: { '麻布': 3, '棉': 3 }, sta: 8, note: '減傷 3%', enNote: '−3% damage taken' },
    { id: 'cap', out: '布帽', n: 1, need: { '麻布': 1, '棉': 1 }, sta: 3, note: '減傷 2%', enNote: '−2% damage taken' },
    { id: 'shoes', out: '布靴', n: 1, need: { '麻布': 1, '棉': 1, '木': 1 }, sta: 4, note: '減傷 1%', enNote: '−1% damage taken' },
    { id: 'ironvest', out: '鐵甲', n: 1, need: { '鐵': 5, '麻布': 1 }, sta: 14, note: '減傷 14%；鐵三件齊毒不侵', enNote: '−14% damage taken; with all three iron pieces, poison can’t touch you' },
    { id: 'helm', out: '鐵盔', n: 1, need: { '鐵': 3 }, sta: 10, note: '減傷 7%', enNote: '−7% damage taken' },
    { id: 'ironboots', out: '鐵靴', n: 1, need: { '鐵': 2, '麻布': 1 }, sta: 8, note: '減傷 5%', enNote: '−5% damage taken' },
    { id: 'wvest', out: '鎢鋼甲', n: 1, need: { '鎢鋼': 5, '麻布': 1 }, sta: 20, note: '減傷 22%，壽命三百六十日', enNote: '−22% damage taken; lasts 360 days' },
    { id: 'whelm', out: '鎢鋼盔', n: 1, need: { '鎢鋼': 3 }, sta: 16, note: '減傷 11%，壽命三百六十日', enNote: '−11% damage taken; lasts 360 days' },
    { id: 'wboots', out: '鎢鋼靴', n: 1, need: { '鎢鋼': 2, '麻布': 1 }, sta: 12, note: '減傷 8%，壽命三百六十日', enNote: '−8% damage taken; lasts 360 days' },
    { id: 'silkrobe', out: '絲衣', n: 1, need: { '絲': 3, '棉': 1 }, sta: 6, note: '內衣：禦寒減半，減傷 2%，愜意回得快一成', enNote: 'Undershirt: halves the cold, −2% damage taken, ease recovers 10% faster' },
    { id: 'pouch', out: '錦囊', n: 1, need: { '麻布': 3, '棉': 2 }, sta: 10, note: '用掉：囊多兩格、具欄多一格，最多八個（已用加囊裡的）', enNote: 'Use it for two more bag slots and one more tool slot; eight at most (used ones plus those in your bag)' },
    { id: 'hemp', out: '麻布', n: 1, need: { '麻': 4, '棉': 2 }, sta: 4, note: '稻草人、船帆、燈帽都要', enNote: 'Needed for scarecrows, sails and lamp hats' },
    { id: 'hat', out: '燈帽', n: 1, need: { '麻布': 2, '蠟燭': 1 }, sta: 5, note: '戴著就有光；一根蠟燭燒一千息', enNote: 'Gives light while worn; one candle burns 1000 seconds' },
    { id: 'trap', out: '阱', n: 1, need: { '竹': 3, '麻': 1 }, sta: 2, note: '竹籤陷阱：具欄裡要有鋤才挖得下去，蓋上草獸看不出來', enNote: 'Bamboo-stake pit: needs a hoe in your tool slots to dig; cover it with grass and beasts won’t see it' },
    { id: 'screen', out: '屏', n: 1, need: { '木': 2, '麻布': 1 }, sta: 3, note: '屋裡的擺設：睡一覺愜意 +1', enNote: 'Furnishing: ease +1 when you sleep' },
    { id: 'table', out: '案', n: 1, need: { '木': 3 }, sta: 3, note: '屋裡的擺設：睡一覺愜意 +1', enNote: 'Furnishing: ease +1 when you sleep' },
    { id: 'stool', out: '几', n: 1, need: { '木': 2 }, sta: 2, note: '屋裡的擺設：睡一覺愜意 +1', enNote: 'Furnishing: ease +1 when you sleep' },
    { id: 'bonsai', out: '盆景', n: 1, need: { '陶盆': 1, '花': 2 }, sta: 1, note: '陶盆在窯裡燒；屋裡的擺設：睡一覺愜意 +1', enNote: 'Fire the clay planter in a kiln. Furnishing: ease +1 when you sleep' },
    { id: 'tray', out: '箔', n: 1, need: { '竹': 3 }, sta: 2, note: '蠶箔：擺在屋裡養蠶，一箔十二隻', enNote: 'Silkworm tray: set it indoors to raise up to twelve silkworms' },
    { id: 'plaque', out: '匾', n: 1, need: { '木': 2, '煤': 1 }, sta: 3, note: '煤研成墨題字；掛在自己蓋的屋子的門上', enNote: 'Grind coal into ink to write it; hang it over the door of a house you built' },
    { id: 'scarecrow', out: '偶', n: 1, need: { '麻布': 2, '石子': 2, '木': 3, '草': 4 }, sta: 8, note: '四十五天內獸不近身', enNote: 'Keeps beasts away for forty-five days' },
    { id: 'med', out: '藥', n: 1, need: { '草': 3, '果': 1 }, sta: 3, note: '療傷 +35，解毒', enNote: 'Heals 35 and cures poison' },
    { id: 'wine', out: '果酒', n: 1, need: { '醉果': 2, '淡水瓶': 1 }, sta: 2, note: '飽 +12，愜意 +20', enNote: 'Food +12, ease +20' },
    { id: 'bridge', out: '棧', n: 2, need: { '木': 4 }, sta: 5, note: '搭在淺水、淺灘、沼上', enNote: 'Laid over shallows, tidal flats and marsh' },
    { id: 'platform', out: '台', n: 1, need: { '磚': 6, '石': 4 }, sta: 12, food: 8, note: '射手台：從階上去；獸也上得來，但慢半倍；台上的彈弓越得過磚，從台下撲上來的獸掉血、減速', enNote: 'Archer’s platform: climb it from the steps; beasts can climb too, at half speed; slingshot pebbles fly over bricks from up here, and beasts leaping up from below lose HP and slow down' },
    { id: 'steps', out: '階', n: 1, need: { '磚': 2, '石': 2 }, sta: 6, food: 4, note: '上台的階梯，人獸都能走（獸慢半倍）', enNote: 'Steps up to a platform; people and beasts can both use them (beasts at half speed)' },
    { id: 'raft', out: '竹筏', n: 1, need: { '竹': 6 }, sta: 8, note: '可行於淺水', enNote: 'Travels on shallow water' },
    { id: 'weir', out: '漁', n: 1, need: { '竹': 4, '草': 2 }, sta: 5, note: '放在水上，隔一陣子有魚', enNote: 'Set it on water; every so often it holds a fish' },
    { id: 'net', out: '漁網', n: 1, need: { '棉': 2, '麻': 2, '草': 3 }, sta: 4, note: '撒網一乘一，耐久 30；水邊按 F 撒，網影裡的魚全收', enNote: 'Casts 1×1, durability 30; press F at the water’s edge to cast and haul in every fish in the net’s shadow' },
    { id: 'midnet', out: '中漁網', n: 1, need: { '漁網': 4 }, sta: 6, note: '撒網二乘二，耐久 90', enNote: 'Casts 2×2, durability 90' },
    { id: 'bignet', out: '大漁網', n: 1, need: { '中漁網': 4 }, sta: 8, note: '撒網三乘三，耐久 240', enNote: 'Casts 3×3, durability 250' },
    { id: 'bignet13', out: '大漁網', n: 1, need: { '漁網': 13 }, sta: 10, note: '十三張小網直接編成大網', enNote: 'Weaves thirteen small nets straight into a large one' },
    { id: 'rod', out: '釣竿', n: 1, need: { '竹': 2, '麻': 2 }, sta: 3, note: '垂釣：湖、川與離岸兩格外的海釣奇魚；近岸淺水是撒網的地方', enNote: 'Angling: strange fish in lakes, rivers and the sea beyond two tiles from shore; the shallows by the shore are for nets' },
    { id: 'hook', out: '大鉤', n: 1, need: { '鐵': 1, '竹': 3, '麻': 6 }, sta: 6, note: '深海（離陸地、沙洲十八格外的淼）的魚要大鉤；上了鉤一下一下收，別收太急', enNote: 'Deep-sea fish (deep water more than eighteen tiles from land or sandbars) need a great hook; once one bites, reel it in a pull at a time and don’t rush' },
    { id: 'mendnet', out: null, need: { '棉': 1, '麻': 1 }, sta: 3, note: '加固手中的漁網，耐久復滿；同一張第一次棉麻各一，再來二、四、八，八為上限', enNote: 'Mends the net in hand to full durability; for the same net, 1 cotton and 1 hemp the first time, then 2, 4, 8; 8 at most', mend: true },
    { id: 'plank', out: '木板', n: 2, need: { '木': 2 }, sta: 2, note: '造船用', enNote: 'For building boats' },
    { id: 'oar', out: '船槳', n: 1, need: { '木板': 2, '木': 1 }, sta: 4, note: '造船用', enNote: 'For building boats' },
    { id: 'sail', out: '船帆', n: 1, need: { '麻布': 4, '木': 2 }, sta: 6, note: '造船用', enNote: 'For building boats' },
    { id: 'ship', out: '孤帆', n: 1, need: { '木板': 8, '船槳': 1, '船帆': 1 }, sta: 16, level: 8, demoNote: '膽氣八重方可造。一乘二，命一百二十五', enDemoNote: 'Needs courage tier 8. 1×2, HP 125', note: '膽氣八重方可造。一乘二，命一百二十五，船頭兩個首骨', enNote: 'Needs courage tier 8. 1×2, HP 125, two skulls on the prow' },
    { id: 'ark', out: '方舟', n: 1, need: { '木板': 36, '船槳': 4, '船帆': 3, '鐵': 8, '麻布': 6, '鎢鋼': 2 }, sta: 48, level: 8, note: '二乘三，命四百二十，船頭五個首骨，船速是孤帆的六成；面前三乘三都是水才放得下', enNote: '2×3, HP 420, five skulls on the prow, 60% of a skiff’s speed; needs 3×3 of water in front of you to launch' },
    { id: 'hammer', out: '九閽鳴雷', n: 1, need: { '鐵': 12, '煤': 6, '石子': 9, '麻布': 2, '果酒': 1 }, sta: 60, level: 31, note: '三格內諸獸同受 120 傷（看難度再加 3–5%）；天上海中的減半；隨身膽氣減得快，看難度', enNote: '120 damage to every beast within three tiles (3–5% more by difficulty); half to those in the sky and sea; courage drains faster while you carry it, by difficulty' },
    { id: 'skygod', out: '青冥落羽', n: 1, need: { '畢方羽': 6, '鎢鋼': 3, '竹': 6, '麻布': 3 }, sta: 60, level: 31, note: '對空神兵：面前十格內一隻，天上的 120、陸上海中一成；射中天上的纏住兩息半（繳）', enNote: 'Anti-air divine weapon: one target within ten tiles ahead, 120 to fliers, a tenth on land and at sea; a flier you hit is bound for two and a half seconds' },
  ];

  // ---------- 紙上的島 ----------
  // 島的半徑與海的盡頭：v0.4 起面積加倍，邊長 ×√2（60 → 85；海的盡頭 80 → 113）
  const ISLAND_R = 85, SEA_EDGE = 113;
  const BOG_H = 0.47, BOG_M = 0.63, BOG_F = 0.73;   // 沼澤長在哪：高度在灘之上不遠、夠濕、再加一層噪聲篩得很稀
  const isletCache = {};
  function islet(seed) {
    if (isletCache[seed]) return isletCache[seed];
    const a = U.rand2(3, 9, seed) * Math.PI * 2, L = ISLAND_R * 1.14;
    const cx = Math.round(Math.cos(a) * L), cy = Math.round(Math.sin(a) * L);
    const len = Math.hypot(cx, cy);
    return (isletCache[seed] = { cx, cy, ux: cx / len, uy: cy / len, len });
  }
  function fields(x, y, seed) {
    const dd = Math.hypot(x, y) / ISLAND_R;
    let h = U.fbm(x / 64, y / 64, seed, 5);
    h = h - U.smoothstep(0.55, 1.0, dd) * 0.6 + (1 - U.smoothstep(0, 0.3, dd)) * 0.06;
    const m = U.fbm(x / 48 + 300, y / 48 - 300, seed + 17, 4);
    const t = U.fbm(x / 150 - 700, y / 150 + 700, seed + 29, 3);
    return { h, m, t, dd };
  }
  // 鐵礦多 8%（v0.6.3 使用者定）：零星的礦脈機率 ×1.08；礦叢平均面積 9 + 16×0.4 = 15.4 格 ×1.08 = 16.632，外圈留下的機率因此是 0.477
  const IRON_P = 1.08, IRON_RING = (15.4 * IRON_P - 9) / 16;
  function naturalTile(x, y, seed) { const f = fields(x, y, seed); return classify(x, y, seed, f.h, f.m, f.t); }
  // 照高度、濕度、溫度定一格長什麼（v0.7 從 naturalTile 拆出來，本島擴出去的那圈與外島「青島」也用它）
  function classify(x, y, seed, h, m, t) {
    const d = U.rand2(x, y, seed + 5);

    if (h < 0.33) return '淼';
    if (h < 0.395) return '水';
    if (h < 0.415) return d < 0.8 ? '沙' : d < 0.93 ? '礫' : '石';
    if (h < BOG_H && m > BOG_M && U.fbm(x / 13 + 500, y / 13 - 500, seed + 53, 2) > BOG_F) return '沼';   // 沼澤（v0.6）：近水的濕低地，極少見
    const o = U.rand2(x, y, seed + 11);   // 山裡偶有煤層與鐵礦脈（v0.6.3 鐵多 8%：0.04→0.0432、0.03→0.0324，煤的份量不變）
    if (h > 0.69) return d < 0.75 ? '雪' : (o < IRON_P * 0.04 ? '鐵' : o < IRON_P * 0.04 + 0.05 ? '煤' : '山');
    if (h > 0.645) return d < 0.72 ? (o < IRON_P * 0.03 ? '鐵' : o < IRON_P * 0.03 + 0.04 ? '煤' : '山') : (o < 0.03 ? '煤' : '石');
    if (h > 0.615) return d < 0.4 ? '石' : d < 0.5 ? '礫' : (m > 0.5 ? '木' : '草');

    // 平原與丘陵：由濕度決定植被。棉的機率減半，麻是棉的一半
    if (m < 0.36) {
      if (t > 0.56) return d < 0.9 ? '沙' : d < 0.96 ? '礫' : '石';
      return d < 0.05 ? '石' : d < 0.1 ? '木' : d < 0.12 ? '棉' : d < 0.13 ? '麻' : '草';
    }
    if (m < 0.50) {
      const f = U.fbm(x / 20 + 90, y / 20 + 90, seed + 41, 2);
      if (f > 0.62) return d < 0.05 ? '果' : '田';
      if (d < 0.05) return '果';
      if (d < 0.09) return '花';
      if (d < 0.115) return '棉';
      if (d < 0.1275) return '麻';
      if (d < 0.2) return '木';
      return '草';
    }
    if (m < 0.60) return d < 0.05 ? '果' : d < 0.5 ? '木' : d < 0.78 ? '林' : d < 0.8 ? '棉' : d < 0.81 ? '麻' : '草';
    if (m < 0.665) {
      if (t > 0.56 && d < 0.55) return '竹';
      return d < 0.6 ? '林' : '木';
    }
    return d < 0.62 ? '森' : '林';
  }
  // 每座島保證八叢礦（煤鐵各四），放在山石上，避開通往燈塔的灘道；naturalTile 裡另有零星的
  function onCauseway(x, y, seed) {   // 通往燈塔的灘道（含兩側一格餘裕）：礦、碑、地標都不能壓在上面
    const il = islet(seed), proj = x * il.ux + y * il.uy, perp = Math.abs(x * il.uy - y * il.ux);
    return perp <= 2.5 && proj > 0 && proj < il.len;
  }
  const oreCache = {};
  function orePlan(seed) {
    if (oreCache[seed]) return oreCache[seed];
    const m = new Map(), centers = [];
    const far = (x, y) => centers.every(c => U.cheb(x, y, c[0], c[1]) > 5);           // 每叢各佔一處，不疊在一起
    const rocky = (x, y) => far(x, y) && '山石磊'.indexOf(naturalTile(x, y, seed)) >= 0 && fields(x, y, seed).h > 0.5 && !onCauseway(x, y, seed);
    const inland = (x, y) => { const d = DB[naturalTile(x, y, seed)]; return d.kind !== 'water' && d.kind !== 'place' && fields(x, y, seed).h > 0.45 && !onCauseway(x, y, seed); };
    const kinds = []; for (let i = 0; i < 20; i++) kinds.push(i % 2 ? '鐵' : '煤');       // 面積加倍，礦叢也加倍：煤鐵各十叢
    kinds.forEach((kind, i) => {
      const a = (i / 20) * Math.PI * 2 + U.rand2(i, 31, seed) * 0.3, rf = 0.25 + U.rand2(i, 37, seed) * 0.5;
      const tx = Math.round(Math.cos(a) * rf * ISLAND_R), ty = Math.round(Math.sin(a) * rf * ISLAND_R);
      const found = spiralFind(tx, ty, 45, rocky) || spiralFind(tx, ty, 45, (x, y) => far(x, y) && inland(x, y));   // 沒山的島，礦露在地上
      if (!found) return;
      centers.push(found);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = found[0] + dx, ny = found[1] + dy, ring2 = Math.max(Math.abs(dx), Math.abs(dy)) === 2;
        if (ring2 && U.rand2(nx, ny, seed + 41) > (kind === '鐵' ? IRON_RING : 0.4)) continue;
        if (inland(nx, ny) && !m.has(nx + ',' + ny)) m.set(nx + ',' + ny, kind);
      }
    });
    return (oreCache[seed] = m);
  }
  // v0.6.10 以前的底稿（一格不差）：地標、碑、礦叢、出生點都照它找位置，舊存檔的島才不會變
  function oldTile(x, y, seed) {
    const il = islet(seed);
    const di = Math.hypot(x - il.cx, y - il.cy);
    if (di <= 6.1) return di < 3.4 ? (U.rand2(x, y, seed + 5) < 0.12 ? '花' : '草') : '沙';
    const ore = orePlan(seed).get(x + ',' + y); if (ore) return ore;
    const nat = naturalTile(x, y, seed);
    const proj = x * il.ux + y * il.uy, perp = Math.abs(x * il.uy - y * il.ux);
    if (perp <= 1.3 && proj > 2 && proj < il.len - 3.5) {
      if (DB[nat].kind === 'water') return '灘';
      if (DB[nat].kind === 'rock' && DB[nat].walk <= 0) return '石';
    }
    return nat;
  }

  // ---------- v0.7：擴島與群島 ----------
  // 整張紙 2500×2500 格（x、y 都在 −WORLD_R 到 WORLD_R−1）；開船出了這個方框就是渡海。v0.9.5 第四版縮成 1600×1600（WORLD_R 800，見 setGen 的 paper()）。
  // 本島：原本的陸地一格不動（舊存檔照舊），從原本的海岸往外再長出約 45% 的陸地——高度照舊，只把往海裡收的那道坡推遠 HOME_K 倍；
  //       只長在連著外海的水上（島裡的湖塘照舊，homeSea() 從方框邊往裡漫一次記下來），燈塔的小嶼與灘道四周照舊是海（燈塔還是只有退潮走得到）。
  // 外島：每 ISLE_CELL 格見方一塊，ISLE_P 的機會有一座島，各有主題（漠、火、川、雪、青），離島心 ISLE_CLEAR 格內不放。
  let WORLD_R = 1250;   // 紙的半寬：第一到第三版 1250，第四版 800（v0.9.5，setGen 換）
  const HOME_K = 1.207, HOME_R = Math.ceil(ISLAND_R * HOME_K) + 10, HOME_BOX = 140, HOME_W = HOME_BOX * 2 + 1;   // HOME_K：八十座島平均陸地多四成五（v0.7 量的）
  function nearIslet(x, y, seed) {   // 小嶼十四格內、灘道兩側五格內：擴島不長到這裡
    const il = islet(seed);
    if (Math.hypot(x - il.cx, y - il.cy) <= 14) return true;
    const proj = x * il.ux + y * il.uy, perp = Math.abs(x * il.uy - y * il.ux);
    return perp <= 5 && proj > 0 && proj < il.len + 8;
  }
  const homeCache = {};
  function homeSea(seed) {   // 方框裡每格原本的底稿，與哪些水連著外海（從方框四邊往裡漫）；一座島算一次
    if (homeCache[seed]) return homeCache[seed];
    const N = HOME_W, old = new Array(N * N), sea = new Uint8Array(N * N), q = new Int32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) old[j * N + i] = oldTile(i - HOME_BOX, j - HOME_BOX, seed);
    let qh = 0, qt = 0;
    const push = (k) => { if (!sea[k] && DB[old[k]].kind === 'water') { sea[k] = 1; q[qt++] = k; } };
    for (let i = 0; i < N; i++) { push(i); push((N - 1) * N + i); push(i * N); push(i * N + N - 1); }
    while (qh < qt) { const k = q[qh++], x = k % N, y = (k - x) / N; if (x > 0) push(k - 1); if (x < N - 1) push(k + 1); if (y > 0) push(k - N); if (y < N - 1) push(k + N); }
    return (homeCache[seed] = { old, sea });
  }
  function homeTile(x, y, seed) {
    const hs = homeSea(seed), k = (y + HOME_BOX) * HOME_W + (x + HOME_BOX), t = hs.old[k];
    if (DB[t].kind !== 'water') return t;                        // 原本的陸地（連灘、小嶼、礦叢）一格不動
    if (!hs.sea[k] || nearIslet(x, y, seed)) return t;           // 島裡的湖塘、小嶼與灘道四周照舊
    const dist = Math.hypot(x, y), S = (v) => U.smoothstep(0.55, 1.0, v), f = fields(x, y, seed);
    const h = f.h + (S(dist / ISLAND_R) - S(dist / (ISLAND_R * HOME_K))) * 0.6;   // 只會比原本高：往海裡收的坡推遠了
    if (h >= 0.395 && h < 0.415 && U.rand2(x, y, seed + 977) < FLINT_BEACH) return '燧';   // 新長出來的海邊偶爾一格燧石（v0.8.6；原本的地不長）
    return classify(x, y, seed, h, f.m, f.t);
  }
  let ISLE_CELL = 250, ISLE_N = WORLD_R / ISLE_CELL;   // 第四版（v0.9.5）地域的方塊縮成 160（照紙的比例），setGen 換
  const ISLE_P = 0.78, ISLE_CLEAR = 330;
  // v0.8.26 使用者定（海上航行太悶）：生成版本。舊存檔（沒寫 gen）照第一版；新開的島（含渡海開的新紙）用第二版——
  //   外島半徑 ISLE_R2（28 起、最大 100，仍整座留在自己那塊方塊裡），開闊的海上散著孤嶼（見下面 skerryAt）。本島、地界、碑、地標一律照舊。
  // v0.8.27 使用者定：第三版——整張紙的陸地約四成（大陸與島），見下面「第三版」那一段；第二版只留給 v0.8.26 開的存檔
  // v0.9.5 使用者定：第四版——紙從 2500×2500 縮成 1600×1600（WORLD_R 800），規則照第三版，跟距離有關的照紙的比例（0.64）一起縮：
  //   大陸的尺度 CONT_S、紙邊的淡出 CONT_EDGE、地域的方塊 ISLE_CELL 與扭動 REGION_WARP、陸塊的門檻 MASS_MIN（面積照 0.64²）、傳送點的間距 GATE_*；
  //   本島、本島四周的海 HOME_SEA、地界與戰場的大小一律不變（魔王戰照舊），地界的位置本來就寫成紙的比例。舊存檔讀進來都搬到第四版（game.js 的 movePaper）。
  // v0.9.91 使用者定：第五版——正式版的紙擴到 2400×2400（WORLD_R 1200），規則照第三版、比例 0.96（第四版 0.64）；整張照比例放大，地界跟著紙的比例往外挪。
  //   試玩照舊第四版（看不到本島以外，一格不差）；試玩存的第四版存檔讀進正式版，照 movePaper 搬到第五版——本島一格不動、只擴邊界。第二章再擴照樣加一版。
  // v0.9.135 使用者定（docs/DAILY.md〈一百六十九〉）：第六版——試玩的紙。本島方框照舊（一格不差），方框外是海，只有一座近島（川，DEMO_ISLE），
  //   紙縮成 600×600（WORLD_R 300）。地界照舊算（照 ZONE_R 的紙，都落在紙外、到不了），沒有傳送點、孤嶼、大陸；試玩的字照 DEMO_SWAP 換掉幾種。
  //   試玩以前（v0.9.38–v0.9.134）的試玩存檔是第四版，讀進試玩照 movePaper 搬到第六版（本島一格不動）；第六版的存檔讀進完整版搬到第五版。
  // v0.9.137 使用者定（「整體陸地面積我建議縮小到28-30%，舊存檔不動，新存檔改」）：第七版——規則、紙（2400×2400）都照第五版，只把大陸的比例 CONT_LAND_BY[7] 調低，
  //   整張紙的陸地（大陸、本島、地界、孤嶼）落在兩成八到三成。新開的局與渡海開的新紙用第七版；第五版的存檔照舊是第五版、一格不動（GEN_KEEP，movePaper 不搬、paperBad 不擋）；
  //   試玩的存檔讀進完整版照舊搬，搬到第七版。
  // v0.9.202 使用者定（「地圖改成統一的 3600*3600 吧，紙背也是 3600*3600」，docs/DAILY.md〈二百七十九〉）：第八版——紙擴到 3600×3600（WORLD_R 1800，BIG_R），
  //   其餘跟紙的比例走的（地域的方塊 ISLE_CELL 240、大陸的起伏、扭、傳送點的間距、陸塊的下限）照第七版的 0.96 不放大：地域不變大、外圈多長地域；
  //   八處地界與不周山照 3600 的紙擺（zones() 的 ZR 就是 WORLD_R 1800；位置照比例放大、地界本身的大小不放大；使用者 2026-12-07 定：「地界、不周山照 3600 擺，舊存檔留在 2400，試玩不變」），
  //   陸地照舊兩成八到三成（CONT_LAND_BY[8]）。
  //   新開的局與渡海開的新紙用第八版；第五版、第七版的存檔照舊、一格不動（GEN_KEEPS：movePaper 不搬、paperBad 不擋）；試玩的存檔讀進完整版搬到第八版。
  const GEN_NEW = 8, GEN_KEEP = 5, GEN_KEEPS = [5, 7], GEN_DEMO = 6, GEN_DEMO_OLD = 4, ISLE_R2 = [28, 72], PAPER = { 1: 1, 2: 1, 3: 1, 4: 0.64, 5: 0.96, 6: 0.24, 7: 0.96, 8: 0.96 }, PAPER_K = PAPER[4];
  const BIG_R = { 8: 1800 };   // v0.9.202 紙的半寬不照比例算的那幾版（第八版 3600×3600；比例 PAPER 照舊 0.96，跟紙比例走的規則不放大）
  const MASS_BY = { 1: 1200, 2: 1200, 3: 1200, 4: 400, 5: 1100, 6: 600, 7: 1100, 8: 1100 };   // 有名字的陸塊至少幾格：第四版照面積 0.64² 是 490，量過八十個種子 400 才每張紙都有五塊以上；第五版照面積 0.96² 是 1106（v0.9.91 量過八十個種子）
  let GEN = 1;
  function paper(g) {   // 照版本定紙的大小與跟著縮放的那幾樣（第一到第三版比例 1）
    const k = PAPER[g] || 1;
    WORLD_R = BIG_R[g] || Math.round(1250 * k); ISLE_CELL = Math.round(250 * k); ISLE_N = Math.ceil(WORLD_R / ISLE_CELL);   // v0.9.202 第八版 1800／240 不是整數：照蓋得住整張紙的方塊數（八，外圈那一列落在紙外、不在陸上）
    CONT_S = [Math.round(560 * k), Math.round(170 * k)]; CONT_EDGE = [Math.round(40 * k), Math.round(120 * k)]; REGION_WARP = [Math.round(90 * k), Math.round(120 * k)];
    MASS_MIN = MASS_BY[g] || 1200;
    GATE_LAND_MIN = Math.round(260 * k); GATE_LAND_MAX = Math.round(350 * k); GATE_SEA_MIN = Math.round(350 * k); GATE_SEA_MAX = Math.round(500 * k); GATE_EDGE = Math.round(60 * k);
  }
  function setGen(g) {   // 開島或讀檔時定下（game.js 在 new World() 之前叫）；換了版本，跟外島、大陸有關的快取都要重算
    g = g >= 8 ? 8 : g >= 7 ? 7 : g >= 6 ? 6 : g >= 5 ? 5 : g >= 4 ? 4 : g >= 3 ? 3 : g >= 2 ? 2 : 1; if (g === GEN) return GEN;
    GEN = g; paper(g); isleCache.clear(); skerryCache.clear(); siteCache.clear(); dengCache.clear(); for (const c of [zoneCache, thetaCache, massCache, gateCache, siteFixCache, nameCache, topCache, gateNameCache, cunOrderCache, cunPairCache, cunMemo, cunDead]) for (const k of Object.keys(c)) delete c[k];   // v0.9.204 外面的村也是
    return GEN;
  }
  const FLINT_BEACH = 1 / 120, FLINT_ROCK = 1 / 80;   // v0.8.6 燧石：海邊沙礫帶（擴出去的新地、外島、地界）與火島的岩地偶爾一格「燧」；本島原本的陸地不長
  const ISLE_KINDS = [['漠', 20], ['火', 14], ['川', 24], ['雪', 18], ['青', 24]];
  const ISLE_NAMES = { '漠': '漠島', '火': '火島', '川': '川島', '雪': '雪島', '青': '青島' };
  const isleCache = new Map();
  function isleAt(ci, cj, seed) {   // 第 (ci, cj) 塊方塊裡的島（沒有就 null）；第三版是那塊的地域，地域的中心在陸上才算
    if (GEN >= 3) { const st = siteAt(ci, cj, seed); return st && st.onLand ? st : null; }
    const k = seed + ':' + ci + ',' + cj;
    if (isleCache.has(k)) return isleCache.get(k);
    let isl = null;
    if (ci >= -ISLE_N && ci < ISLE_N && cj >= -ISLE_N && cj < ISLE_N && U.rand2(ci, cj, seed + 601) < ISLE_P) {
      const ox = ci * ISLE_CELL, oy = cj * ISLE_CELL, mg = 40;
      const cx = Math.round(ox + mg + U.rand2(ci, cj, seed + 607) * (ISLE_CELL - 2 * mg)), cy = Math.round(oy + mg + U.rand2(ci, cj, seed + 613) * (ISLE_CELL - 2 * mg));
      if (Math.hypot(cx, cy) >= ISLE_CLEAR) {
        const edge = Math.min(cx - ox, ox + ISLE_CELL - cx, cy - oy, oy + ISLE_CELL - cy);   // 島整個留在自己那塊方塊裡，查一格只要看一座島
        const u = U.rand2(ci, cj, seed + 619), R = GEN >= 2 ? Math.min(ISLE_R2[0] + Math.pow(u, 1.2) * ISLE_R2[1], edge / 1.25) : Math.min(20 + Math.pow(u, 1.4) * 55, edge / 1.4);   // v0.8.26 第二版：大一些（位置、種類照舊）
        let r = U.rand2(ci, cj, seed + 631) * 100, kind = '青';
        for (const [kk, wgt] of ISLE_KINDS) { if (r < wgt) { kind = kk; break; } r -= wgt; }
        isl = { id: ci + ',' + cj, ci, cj, cx, cy, R, kind, name: ISLE_NAMES[kind], key: U.hash2(ci, cj, seed + 641) & 0xffff };
      }
    }
    isleCache.set(k, isl); return isl;
  }
  // v0.9.135 試玩的近島（第六版）：照種子挑東南西北哪一邊、偏多少（±25°），整座島（陸地到島半徑的 clear 倍）都在本島方框外——
  //   本島方框裡一格不碰，試玩存檔搬進完整版時才分得清哪些東西在本島（movePaper）。島心離原點 186–205 格，跟本島的岸隔八、九十格的海
  const DEMO_ISLE = { R: 42, kind: '川', clear: 1.05, gap: 2, tilt: 0.44 };
  const DEMO_SWAP = { '鐵': '石', '柘': '木', '茶': '草', '燧': '礫', '棗': '果', '棠': '果', '曜': '岩' };   // 試玩沒有的東西，地上的字換成尋常的
  // v0.9.135 試玩有的配方（使用者定「再少一點」）：取、造、灶、屋、田、釣魚、第一批工具、布衣、孤帆；鐵具以上、窯、釜甑、養蠶、茶、琴、家具、神兵、方舟都沒有
  const DEMO_RECIPES = ['brick', 'door', 'fence', 'gate', 'window', 'bed', 'chest', 'torch', 'candle', 'candle2', 'oilbag', 'lamp', 'stove', 'fan', 'sling', 'grind', 'regrind', 'crush',
    'lining', 'pants', 'vest', 'cap', 'shoes', 'pouch', 'hemp', 'hat', 'scarecrow', 'med', 'bridge', 'raft', 'net', 'rod', 'mendnet', 'plank', 'oar', 'sail', 'ship'];
  // 試玩拿不到的東西（game.js 的 demoNot()）：灶上不燒、地上不出、獸不掉；萬一哪裡漏了，addItem 也不收（記在 game.demoMiss，試玩冒煙測試查它是空的）
  const DEMO_NOT = ['寸', '言', '鐵', '鐵礦', '鎢礦', '鎢鋼', '精煤', '燧石', '埴', '陶釜', '陶甑', '瓦', '甓', '甕', '缸', '陶盆', '盆景', '玻璃瓶', '海水瓶', '淡水瓶', '果酒', '釜', '甑', '鼎', '丹', '柘葉', '蠶', '繭', '絲', '絲衣', '茶芽', '茶', '茶湯', '琴', '箔', '匾', '符紙', '火蝕', '曜刃', '黑曜石', '棗', '沙棠', '大鉤', '中漁網', '大漁網', '方舟', '虎首骨', '豹首骨', '狼首骨', '稷粥', '豆羹', '豉', '黍酒', '稻飯', '黍糕', '麥餅', '魚羹', '粽', '月餅', '鐵甲', '鐵盔', '鐵靴', '鎢鋼甲', '鎢鋼盔', '鎢鋼靴', '鋼刀', '鋼鎬', '鋼鋤', '鋼劍', '鋼斧', '鋼戈', '鎢鋼刀', '鎢鋼鎬', '鎢鋼鋤', '鎢鋼劍', '鎢鋼斧', '鎢鋼戈', '窯', '屏', '案', '几', '台', '階', '阱', '漁', '罟', '罾', '青鱗', '蜃殘體', '蜃珠', '鑿齒殘體', '虎符', '朱羽', '蠱雕殘體', '畢方羽', '青冥落羽', '燭龍焚溟', '九閽鳴雷', '鮫綃', '鮫珠', '鯤'];   // 一個一個寫（打包剪試玩時名字才各自換成記號，見 scripts/demo/build.mjs）
  const demoCache = {};
  function demoIsle(seed) {
    if (demoCache[seed]) return demoCache[seed];
    const R = DEMO_ISLE.R, side = Math.floor(U.rand2(5, 9, seed + 1701) * 4) % 4, a = side * Math.PI / 2 + (U.rand2(5, 11, seed + 1703) - 0.5) * 2 * DEMO_ISLE.tilt;
    const c = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), D = (HOME_BOX + R * DEMO_ISLE.clear + DEMO_ISLE.gap) / c;
    const kind = DEMO_ISLE.kind;
    return (demoCache[seed] = { id: 'demo', ci: 0, cj: 0, cx: Math.round(Math.cos(a) * D), cy: Math.round(Math.sin(a) * D), R, kind, name: REGION_NAMES[kind], key: U.hash2(5, 13, seed + 1705) & 0xffff, region: true, onLand: true });
  }
  function demoH(x, y, seed) {   // 近島的高度（照外島 isleTile 的算法）；島外 −1
    const isl = demoIsle(seed), q = Math.hypot(x - isl.cx, y - isl.cy) / isl.R;
    if (q > 1.25) return -1;
    return U.fbm(x / 34, y / 34, seed + 701 + isl.key, 4) * 0.6 + (1 - U.smoothstep(0.2, 1.1, q)) * 0.5 - 0.12;
  }
  function demoTile(x, y, seed) {
    const isl = demoIsle(seed), h = demoH(x, y, seed);
    if (h < 0) return '淼';
    return kindTile(isl.kind, x, y, seed + 701 + isl.key, h, null);
  }
  function isles(seed) { const out = []; for (let cj = -ISLE_N; cj < ISLE_N; cj++) for (let ci = -ISLE_N; ci < ISLE_N; ci++) { const i = isleAt(ci, cj, seed); if (i) out.push(i); } return out; }
  function isleOf(x, y, seed) {     // 這格在哪座外島的範圍裡（海上也算，到島半徑的 1.25 倍）；第三版：陸上這格屬於哪個地域（海上是 null）
    if (GEN === 6) return contLand(x, y, seed) ? demoIsle(seed) : null;   // v0.9.135 試玩的紙：只有那座近島
    if (GEN >= 3) return contLand(x, y, seed) ? regionAt(x, y, seed) : null;
    const isl = isleAt(Math.floor(x / ISLE_CELL), Math.floor(y / ISLE_CELL), seed);
    return isl && Math.hypot(x - isl.cx, y - isl.cy) <= isl.R * 1.25 ? isl : null;
  }
  function isleWell(isl, seed) {   // 漠島的綠洲、雪島的溫泉保證在哪（v0.8.9）
    const a = U.rand2(isl.key, 3, seed + 709) * Math.PI * 2;
    return { x: Math.round(isl.cx + Math.cos(a) * isl.R * 0.3), y: Math.round(isl.cy + Math.sin(a) * isl.R * 0.3) };
  }
  // v0.8.26 孤嶼（第二版才有；取謝靈運〈登江中孤嶼〉，跟燈塔那座「小嶼」是兩回事）：每 SKERRY_CELL 格見方一塊、SKERRY_P 的機會一座，半徑二到十二格、四周一圈淺水，整座留在自己那塊方塊裡；
  //   離本島方框、地界與大魔王的戰場（ext 與 ground 取大）、紙邊隔 SKERRY_GAP 格，離外島的範圍（島半徑的 1.25 倍）只隔一圈淺水加兩格，所以地界、戰場、大風的陸海比都不受孤嶼影響。
  //   沒有名字、不長膽氣、不立傳送點；林嶼有木果竹，石嶼有山石、零星的煤（鐵更少，免得鐵與鎢鋼一下子多太多），草嶼有棉麻花，泉嶼島心一口淡水的池。
  const SKERRY_CELL = 40, SKERRY_P = 0.7, SKERRY_R = [2, 12], SKERRY_SHOAL = 4, SKERRY_GAP = 14, SKERRY_EDGE = 30, SKERRY_NEAR = SKERRY_SHOAL + 2;
  const SKERRY_KINDS = [['林', 38], ['石', 24], ['草', 26], ['泉', 12]], SKERRY_SPRING_R = 5;
  const skerryCache = new Map();
  function skerryAt(ci, cj, seed) {   // 第 (ci, cj) 塊小方塊裡的孤嶼（沒有就 null）
    if (GEN < 2 || GEN === 6) return null;   // v0.9.135 試玩的紙沒有孤嶼
    const k = seed + ':' + ci + ',' + cj;
    if (skerryCache.has(k)) return skerryCache.get(k);
    let it = null;
    if (U.rand2(ci, cj, seed + 1101) < SKERRY_P) {
      const ox = ci * SKERRY_CELL, oy = cj * SKERRY_CELL, mg = SKERRY_SHOAL + SKERRY_R[0] + 2;
      const cx = Math.round(ox + mg + U.rand2(ci, cj, seed + 1103) * (SKERRY_CELL - 2 * mg)), cy = Math.round(oy + mg + U.rand2(ci, cj, seed + 1105) * (SKERRY_CELL - 2 * mg));
      const edge = Math.min(cx - ox, ox + SKERRY_CELL - 1 - cx, cy - oy, oy + SKERRY_CELL - 1 - cy);
      const r = Math.min(SKERRY_R[0] + Math.pow(U.rand2(ci, cj, seed + 1107), 1.6) * (SKERRY_R[1] - SKERRY_R[0]), edge - SKERRY_SHOAL - 1);
      let ok = Math.max(Math.abs(cx), Math.abs(cy)) + r + SKERRY_GAP < WORLD_R - SKERRY_EDGE && Math.max(Math.abs(cx), Math.abs(cy)) - r - SKERRY_SHOAL > HOME_BOX + SKERRY_GAP;
      const ii = Math.floor(cx / ISLE_CELL), ij = Math.floor(cy / ISLE_CELL);
      if (GEN >= 3) { const far = r + SKERRY_SHOAL + 3, th = contTheta(seed) - CONT_OPEN; if (ok) ok = [[0, 0], [far, 0], [-far, 0], [0, far], [0, -far]].every(([dx, dy]) => contVal(cx + dx, cy + dy, seed) < th); }   // v0.8.27 第三版：只長在離大陸夠遠的開闊海上
      else for (let j = ij - 1; ok && j <= ij + 1; j++) for (let i = ii - 1; ok && i <= ii + 1; i++) { const isl = isleAt(i, j, seed); if (isl && Math.hypot(cx - isl.cx, cy - isl.cy) < isl.R * 1.25 + r + SKERRY_NEAR) ok = false; }
      if (ok) for (const z of zones(seed)) if (Math.hypot(cx - z.x, cy - z.y) < Math.max(z.ext, z.ground || 0) + r + SKERRY_GAP) { ok = false; break; }
      if (ok) {
        let q = U.rand2(ci, cj, seed + 1109) * 100, kind = '林';
        for (const [kk, wgt] of SKERRY_KINDS) { if (q < wgt) { kind = kk; break; } q -= wgt; }
        if (kind === '泉' && r < SKERRY_SPRING_R) kind = '草';   // 太小的放不下一口池（池邊要有一圈陸地）
        it = { id: ci + ',' + cj, cx, cy, r, kind, key: U.hash2(ci, cj, seed + 1111) & 0xffff };
      }
    }
    skerryCache.set(k, it); return it;
  }
  function skerryOf(x, y, seed) {   // 這格在哪座孤嶼的範圍裡（連四周的淺水）
    const it = skerryAt(Math.floor(x / SKERRY_CELL), Math.floor(y / SKERRY_CELL), seed);
    return it && Math.hypot(x - it.cx, y - it.cy) <= it.r + SKERRY_SHOAL ? it : null;
  }
  function skerries(seed) {          // 整張紙的孤嶼（gen-check、測試用）
    const out = [], n0 = Math.floor(-WORLD_R / SKERRY_CELL), n1 = Math.ceil(WORLD_R / SKERRY_CELL);   // 1250／40 不是整數：照實際用到的小方塊（Math.floor）列
    for (let cj = n0; cj < n1; cj++) for (let ci = n0; ci < n1; ci++) { const it = skerryAt(ci, cj, seed); if (it) out.push(it); }
    return out;
  }
  function skerryTile(x, y, seed) {
    const it = skerryOf(x, y, seed); if (!it) return '淼';
    const d = Math.hypot(x - it.cx, y - it.cy), s = seed + 1121 + it.key, h = 1 - d / it.r + (U.fbm(x / 5, y / 5, s, 2) - 0.5) * 0.5;
    if (h < -0.32) return '淼';
    if (h < 0) return '水';
    const rr = U.rand2(x, y, s + 3);
    if (h < 0.2) return rr < FLINT_BEACH ? '燧' : rr < 0.68 ? '沙' : rr < 0.9 ? '礫' : '石';
    if (it.kind === '泉' && d <= Math.max(1, it.r * 0.2)) return '池';
    if (it.kind === '林') return h > 0.55 ? (rr < 0.45 ? '林' : rr < 0.85 ? '木' : '竹') : rr < 0.35 ? '木' : rr < 0.47 ? '果' : rr < 0.53 ? '竹' : rr < 0.58 ? '花' : '草';
    if (it.kind === '石') return h > 0.5 ? (rr < 0.02 ? '鐵' : rr < 0.08 ? '煤' : rr < 0.6 ? '山' : '石') : rr < 0.45 ? '石' : rr < 0.7 ? '礫' : rr < 0.8 ? '木' : '草';
    if (it.kind === '草') return rr < 0.55 ? '草' : rr < 0.65 ? '棉' : rr < 0.74 ? '麻' : rr < 0.84 ? '花' : rr < 0.92 ? '木' : '果';
    return rr < 0.5 ? '草' : rr < 0.75 ? '木' : rr < 0.85 ? '果' : rr < 0.92 ? '花' : '竹';   // 泉嶼
  }
  function isleTile(x, y, seed) {
    const isl = isleOf(x, y, seed); if (!isl) return GEN >= 2 ? skerryTile(x, y, seed) : '淼';
    const q = Math.hypot(x - isl.cx, y - isl.cy) / isl.R, s = seed + 701 + isl.key;
    let h = U.fbm(x / 34, y / 34, s, 4) * 0.6 + (1 - U.smoothstep(0.2, 1.1, q)) * 0.5 - 0.12;   // 島心高、往外收成海（島心平均約 0.68，起伏 ±0.12）
    if (isl.kind === '火') h += (1 - U.smoothstep(0, 0.45, q)) * 0.14;                          // 火島另有一座火山錐
    else if (isl.kind === '青') h -= 0.05;                                                      // 青島低一點，山頂才不會整片是雪
    return kindTile(isl.kind, x, y, s, h, isl.kind === '漠' || isl.kind === '雪' ? isleWell(isl, seed) : null);
  }
  // v0.9.201 使用者定（〈二百七十九〉「大漠12都可以做」）：大漠地域保證有的那一處綠洲，池邊 TANG_R 格那一圈長一到三棵沙棠（照種子固定）——一圈 TANG_TRY 個位置裡挑是陸地、不在地界裡的，
  //   從亂數定的那一個起每隔幾個挑一個；只在第七版以上的紙（contTile 擺，第五版一格不動）
  const TANG_R = 2.6, TANG_MAX = 3, TANG_TRY = 12;
  function tangCells(well, s, seed) {
    const n = 1 + Math.floor(U.rand2(well.x, well.y, s + 1941) * TANG_MAX), i0 = Math.floor(U.rand2(well.x, well.y, s + 1943) * TANG_TRY), ring = [];
    for (let k = 0; k < TANG_TRY; k++) { const a = (i0 + k) * Math.PI * 2 / TANG_TRY, x = Math.round(well.x + Math.cos(a) * TANG_R), y = Math.round(well.y + Math.sin(a) * TANG_R), d = Math.hypot(x - well.x, y - well.y);
      if (d > 1.6 && d <= 3.2 && contLand(x, y, seed) && !zoneAt(x, y, seed) && !ring.some(([u, v]) => u === x && v === y)) ring.push([x, y]); }
    const out = [], step = Math.max(1, Math.floor(ring.length / n)); for (let k = 0; k < ring.length && out.length < n; k += step) out.push(ring[k]); return out;
  }
  function tangAt(x, y, well, s, seed) { for (const [tx, ty] of tangCells(well, s, seed)) if (tx === x && ty === y) return true; return false; }
  // 照地貌的種類（漠火川雪青）與高度 h 寫一格；外島（第一、二版）與大陸的地域（v0.8.27 第三版）共用。well 是保證有綠洲、溫泉的地方
  function kindTile(kind, x, y, s, h, well) {
    if (h < 0.33) return '淼';
    if (h < 0.395) return '水';
    if (h < 0.415 && U.rand2(x, y, s + 61) < FLINT_BEACH) return '燧';   // 海邊的燧石（v0.8.6）
    const d = U.rand2(x, y, s + 5), m = U.fbm(x / 40 + 300, y / 40 - 300, s + 17, 3);
    if ((kind === '漠' || kind === '雪') && h >= 0.415 && well) {   // v0.8.9：每座漠島保證一處綠洲、每座雪島保證一處溫泉（離島心三成島半徑的地方）
      const dw = Math.hypot(x - well.x, y - well.y);
      if (kind === '漠' && dw <= 3.2) return dw <= 1.6 ? '池' : d < 0.4 ? '棗' : '草';
      if (kind === '雪' && dw <= 1.6) return '湯';
    }
    if (kind === '漠') {           // 漠島：大漠、沙丘，零星的綠洲（池、椰棗、草），岩丘裡有一點煤鐵
      if (h < 0.415) return d < 0.85 ? '漠' : '礫';
      const oa = U.fbm(x / 16 + 77, y / 16 - 77, s + 23, 2);
      if (oa > 0.72 && h < 0.64) return oa > 0.77 ? '池' : d < 0.35 ? '棗' : d < 0.8 ? '草' : '漠';
      if (h > 0.69) return d < 0.5 ? '石' : d < 0.56 ? '煤' : d < 0.6 ? '鐵' : '山';
      if (U.fbm(x / 9 + 11, y / 9 + 31, s + 29, 2) > 0.6) return '丘';
      return d < 0.03 ? '石' : d < 0.06 ? '礫' : d < 0.07 ? '木' : '漠';
    }
    if (kind === '火') {           // 火島：山頂一口熔岩，四周岩地與黑曜石脈，山腳火山灰、溫泉
      if (h < 0.415) return d < 0.5 ? '沙' : d < 0.8 ? '岩' : '礫';
      if (h > 0.8) return '熔';
      if (h > 0.6 && U.rand2(x, y, s + 67) < FLINT_ROCK) return '燧';   // 火島岩地裡的燧石（v0.8.6）
      if (h > 0.7) return d < 0.12 ? '曜' : d < 0.15 ? '熔' : '岩';
      if (h > 0.6) return d < 0.05 ? '曜' : d < 0.7 ? '岩' : d < 0.85 ? '灰' : '石';
      if (U.fbm(x / 12 + 5, y / 12 - 5, s + 37, 2) > 0.75) return '湯';
      return d < 0.25 ? '灰' : d < 0.4 ? '岩' : m > 0.5 ? (d < 0.7 ? '木' : '草') : (d < 0.8 ? '草' : '石');
    }
    if (kind === '川') {           // 川島：河從山上蜿蜒到海、低處有湖，林木茂密，果棉麻多
      if (h < 0.415) return d < 0.8 ? '沙' : '礫';
      if (h > 0.7) return d < 0.04 ? '鐵' : d < 0.09 ? '煤' : d < 0.8 ? '山' : '石';
      if (Math.abs(U.fbm(x / 42 + 13, y / 42 - 13, s + 43, 3) - 0.5) < 0.009 && h < 0.68) return '川';
      if (U.fbm(x / 20 - 41, y / 20 + 41, s + 47, 2) > 0.73 && h < 0.6) return '湖';
      if (m < 0.42) return d < 0.05 ? '果' : d < 0.1 ? '花' : d < 0.14 ? '棉' : d < 0.16 ? '麻' : d < 0.3 ? '木' : '草';
      if (m < 0.58) return d < 0.06 ? '果' : d < 0.45 ? '木' : d < 0.75 ? '林' : d < 0.8 ? '棉' : '草';
      return d < 0.5 ? '竹' : d < 0.85 ? '林' : '森';
    }
    if (kind === '雪') {           // 雪島：雪原寒地，山腹裡有洞窟（窟裡的山壁煤鐵多），山腳偶有溫泉
      if (h < 0.415) return d < 0.6 ? '石' : d < 0.85 ? '雪' : '礫';
      if (h > 0.6) {
        const cv = U.fbm(x / 11 + 3, y / 11 + 7, s + 53, 3);
        if (cv > 0.6) return '窟';
        const nc = cv > 0.54;          // 貼著洞窟的山壁
        return d < (nc ? 0.1 : 0.03) ? '鐵' : d < (nc ? 0.2 : 0.07) ? '煤' : '山';
      }
      if (h > 0.45 && U.fbm(x / 12 + 5, y / 12 - 5, s + 37, 2) > 0.74) return '湯';
      if (h > 0.52) return d < 0.65 ? '雪' : d < 0.85 ? '石' : '林';
      return d < 0.35 ? '雪' : d < 0.6 ? '草' : d < 0.85 ? '林' : '石';
    }
    return classify(x, y, s, h, m, U.fbm(x / 150 - 700, y / 150 + 700, s + 29, 3));   // 青島：跟本島一樣的尋常地貌
  }
  // ---------- v0.8.4：四方地界 ----------
  // 紙的四方是魔王與神獸住的地方。種子照舊隨機，每個種子都照下面的規則「種」，所以不管哪個島號都合乎要求：
  //   水（龍淵、洞庭）：在目標附近找一塊外島碰不到的海，方圓 r 格內保證是水；洞庭另種一圈礁，礁裡的水是淡的湖，留四個口子給船進出。
  //   陸（虎嶺、桑林、丹穴、青丘、玄洲）：在目標附近找一塊外島碰不到的海，種一座島，島心方圓 r 格保證是走得上去的陸地（不長山、不積水）。
  //   不周山：西北，方圓 r 格的大山地（r − PEAK_MARGIN 格內保證是陸地）；外島碰到了就併進來（外島的陸地照舊），中間一圈山圍著一塊盆地，東南缺一口。
  // 位置寫成紙半徑 WORLD_R 的比例（fx、fy），jit 是沿著邊上下挪的幅度，ext 是這塊地界連周圍海面一共佔多大；
  // ground 是大魔王的戰場半徑（照抄 game.js 的 BOSSES[].r，冒煙測試對得上；v0.8.26 孤嶼要避開它）。
  // 本島（HOME_BOX 方框內）一格不碰；外島的陸地也不削——找地方時就避開（量過五百個種子，從沒找不到），找不到才壓上去（forced）。
  const ZONE_DEFS = [
    { id: '共工', name: '不周山', en: 'Buzhou Mountain', fx: -0.68, fy: -0.68, jit: 0.02, r: 120, ext: 152, ground: 150, type: 'peak', s: 31 },   // v0.8.5 使用者定：150 → 120
    { id: '修蛇', name: '洞庭', en: 'Dongting', fx: 0.8, fy: 0, jit: 0.048, r: 49, ext: 72, ground: 120, type: 'lake', s: 37 },
    { id: '封豨', name: '桑林', en: 'the Mulberry Forest', fx: -0.8, fy: 0, jit: 0.048, r: 38, ext: 72, ground: 100, type: 'land', theme: 'mulberry', s: 41 },
    { id: '大風', name: '青丘', en: 'Qingqiu', fx: 0, fy: 0.8, jit: 0.048, r: 38, ext: 72, ground: 100, type: 'land', theme: 'qingqiu', s: 43 },
    { id: '青龍', name: '龍淵', en: 'the Dragon Abyss', fx: 0.48, fy: 0, jit: 0.064, r: 49, ext: 49, type: 'deep', s: 47 },
    { id: '白虎', name: '虎嶺', en: 'Tiger Ridge', fx: -0.48, fy: 0, jit: 0.064, r: 38, ext: 72, type: 'land', theme: 'tiger', s: 53 },
    { id: '朱雀', name: '丹穴', en: 'the Cinnabar Cave', fx: 0, fy: 0.48, jit: 0.064, r: 38, ext: 72, type: 'land', theme: 'cinnabar', s: 59 },
    { id: '玄武', name: '玄洲', en: 'Xuan Isle', fx: 0, fy: -0.48, jit: 0.064, r: 38, ext: 72, type: 'land', theme: 'xuan', s: 61 },
  ];
  const ZONE_R6 = 1000;   // v0.9.135 第六版（試玩的紙）擺地界用的紙半寬（其餘各版照 WORLD_R；v0.9.202 第八版的地界與不周山照 3600 的紙擺）
  const ZONE_SEARCH = 200, ZONE_GAP = 12, ZONE_EDGE = 16, PEAK_BASIN = 40, PEAK_RIDGE = 64, PEAK_MARGIN = 18, LAKE_R = 53;
  function isleClear(x, y, rr, seed) {   // (x, y) 方圓 rr 格內碰不碰得到外島（外島的範圍算到島半徑的 1.25 倍）
    const ci = Math.floor(x / ISLE_CELL), cj = Math.floor(y / ISLE_CELL), k = Math.ceil(rr / ISLE_CELL) + 1;
    for (let j = cj - k; j <= cj + k; j++) for (let i = ci - k; i <= ci + k; i++) { const isl = isleAt(i, j, seed); if (isl && Math.hypot(x - isl.cx, y - isl.cy) < rr + isl.R * 1.25) return false; }
    return true;
  }
  const zoneCache = {};
  function zones(seed) {
    if (zoneCache[seed]) return zoneCache[seed];
    const out = [], ZR = GEN === 6 ? ZONE_R6 : WORLD_R;   // v0.9.135：第六版（試玩的紙）的地界照一張 2000 見方的紙擺（ZONE_R6），全落在 600 見方的紙外
    ZONE_DEFS.forEach((z, i) => {
      const along = (U.rand2(i, 7, seed + 901) - 0.5) * 2 * z.jit * ZR, out0 = (U.rand2(i, 11, seed + 903) - 0.5) * 0.04 * ZR;
      const ux = Math.sign(z.fx), uy = Math.sign(z.fy);   // 往外的方向；沿著邊挪就是垂直於它
      let tx = z.fx * ZR, ty = z.fy * ZR;
      if (z.type === 'peak') { tx += along; ty += out0; } else if (uy === 0) { tx += ux * out0; ty += along; } else { tx += along; ty += uy * out0; }
      const fits = (x, y) => Math.abs(x) + z.ext <= ZR - ZONE_EDGE && Math.abs(y) + z.ext <= ZR - ZONE_EDGE && Math.max(Math.abs(x), Math.abs(y)) - z.ext > HOME_BOX + 30 && out.every(o => Math.hypot(x - o.x, y - o.y) > z.ext + o.ext + ZONE_GAP);
      let spot = null, forced = false;
      if (z.type === 'peak' || GEN >= 3) spot = [Math.round(tx), Math.round(ty)];   // 不周山大，外島碰到就併進來，不用另外找；v0.8.27 第三版沒有外島，大陸在地界四周讓出海來
      else {
        let first = null;
        for (let r = 0; r <= ZONE_SEARCH && !spot; r += 4) {
          const n = r ? Math.ceil(2 * Math.PI * r / 4) : 1;
          for (let a = 0; a < n && !spot; a++) {
            const x = Math.round(tx + r * Math.cos(a / n * 2 * Math.PI)), y = Math.round(ty + r * Math.sin(a / n * 2 * Math.PI));
            if (!fits(x, y)) continue;
            if (!first) first = [x, y];
            if (isleClear(x, y, z.ext, seed)) spot = [x, y];
          }
        }
        if (!spot) { spot = first || [Math.round(tx), Math.round(ty)]; forced = true; }
      }
      const rot = U.rand2(i, 13, seed + 905) * Math.PI * 2;   // 洞庭四個口子轉多少；不周山缺口在東南，再偏一點
      out.push({ id: z.id, name: z.name, type: z.type, theme: z.theme, x: spot[0], y: spot[1], r: z.r, solid: z.type === 'peak' ? z.r - PEAK_MARGIN : z.r, ext: z.ext, ground: z.ground || 0, forced, rot, ns: seed + 960 + z.s * 7,
        notch: Math.PI / 4 + (U.rand2(i, 17, seed + 907) - 0.5) * 0.35 });
    });
    return (zoneCache[seed] = out);
  }
  function zoneAt(x, y, seed) {   // 這格在哪塊地界的範圍裡（連周圍的海）
    for (const z of zones(seed)) { const dx = x - z.x, dy = y - z.y; if (dx * dx + dy * dy <= z.ext * z.ext) return z; }
    return null;
  }
  const ZONE_LAND = (t) => DB[t].kind !== 'water';
  // v0.8.24 使用者定：龍淵中心方圓十五到二十格這一圈，零星幾個小礁（每個四到十格），上得了岸、放得了灶鼎。照種子固定，第一格一定是沙
  // v0.8.25 使用者改：至少兩個、最多五個；礁跟礁之間至少隔五格水（兩個礁最近的兩格，橫、豎、斜都隔著五格以上，REEF_GAP）
  const REEF_RING = [15, 20], REEF_MIN = 2, REEF_MAX = 5, REEF_AREA = [4, 10], REEF_GAP = 5;
  function dragonReefs(z, seed) {
    if (z.reef) return z.reef;
    const keys = new Map(), list = [], N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], n = REEF_MIN + Math.floor(U.rand2(z.x, z.y, seed + 971) * (REEF_MAX - REEF_MIN + 1));
    const ring = (x, y) => { const d = Math.hypot(x - z.x, y - z.y); return d >= REEF_RING[0] && d <= REEF_RING[1]; };
    const near = (x, y) => { for (let j = -REEF_GAP; j <= REEF_GAP; j++) for (let i = -REEF_GAP; i <= REEF_GAP; i++) if (keys.has((x + i) + ',' + (y + j))) return true; return false; };   // 跟別的礁至少隔五格水
    for (let t = 0; list.length < n && t < 400; t++) {
      const a = U.rand2(t, 1, seed + 973) * Math.PI * 2, rd = REEF_RING[0] + 1 + U.rand2(t, 2, seed + 973) * (REEF_RING[1] - REEF_RING[0] - 2);
      const cx = Math.round(z.x + Math.cos(a) * rd), cy = Math.round(z.y + Math.sin(a) * rd);
      if (!ring(cx, cy) || near(cx, cy)) continue;
      const area = REEF_AREA[0] + Math.floor(U.rand2(t, 3, seed + 973) * (REEF_AREA[1] - REEF_AREA[0] + 1)), cells = [[cx, cy]], own = new Set([cx + ',' + cy]);
      for (let g = 0; cells.length < area && g < 300; g++) {
        const [bx, by] = cells[Math.floor(U.rand2(t * 331 + g, 4, seed + 977) * cells.length)], [dx, dy] = N4[Math.floor(U.rand2(t * 331 + g, 5, seed + 977) * 4)];
        const nx = bx + dx, ny = by + dy, k = nx + ',' + ny;
        if (own.has(k) || !ring(nx, ny) || near(nx, ny)) continue;
        own.add(k); cells.push([nx, ny]);
      }
      if (cells.length < REEF_AREA[0]) continue;
      cells.forEach(([x, y], i) => keys.set(x + ',' + y, i));
      list.push(cells);
    }
    return (z.reef = { keys, list });
  }
  function reefs(seed) { const z = zones(seed).find(o => o.id === '青龍'); return dragonReefs(z, seed).list; }   // 龍淵的小礁（gen-check、測試用）
  function zoneTile(x, y, seed, z, nat) {
    const dx = x - z.x, dy = y - z.y, d = Math.hypot(dx, dy), s = z.ns, rr = U.rand2(x, y, s + 1), n = U.fbm(x / 26, y / 26, s + 3, 3);
    if (z.type === 'deep') {      // 龍淵：方圓 r 格都是深水（找到的地方本來就是，只有 forced 才削）；v0.8.24 起十五到二十格那一圈有幾個小礁
      if (d >= REEF_RING[0] - 1 && d <= REEF_RING[1] + 1) { const i = dragonReefs(z, seed).keys.get(x + ',' + y); if (i !== undefined) return i === 0 ? '沙' : rr < 0.48 ? '沙' : rr < 0.78 ? '礫' : rr < 0.93 ? '草' : '石'; }
      return d <= z.r ? '淼' : nat;
    }
    if (z.type === 'lake') {      // 洞庭：淡水湖，外面一圈礁，四個口子
      const lake = Math.max(z.r + 1, LAKE_R + (n - 0.5) * 8), reef = lake + 4 + U.fbm(x / 14, y / 14, s + 5, 2) * 6;
      if (d <= lake) return '湖';
      if (d <= reef) {
        let a = Math.atan2(dy, dx) - z.rot; a = ((a % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);   // 離最近一個口子的角度
        const gap = Math.min(a, Math.PI / 2 - a) < 0.13;
        if (gap || U.fbm(x / 7, y / 7, s + 7, 2) < 0.4) return '水';
        return rr < 0.4 ? '石' : rr < 0.62 ? '沙' : rr < 0.82 ? '礫' : rr < 0.94 ? '草' : '木';
      }
      if (d <= reef + 3 && !ZONE_LAND(nat)) return '水';
      return nat;
    }
    if (z.type === 'peak') {      // 不周山：盆地、一圈山（東南缺一口）、山腳林野，外島的陸地照舊
      const basin = PEAK_BASIN + (n - 0.5) * 8, ridge = PEAK_RIDGE + (U.fbm(x / 18, y / 18, s + 9, 2) - 0.5) * 12;
      let a = Math.atan2(dy, dx) - z.notch; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const notch = a < 0.19;
      if (d <= basin) return rr < 0.38 ? '礫' : rr < 0.58 ? '石' : rr < 0.9 ? '草' : '土';
      if (d <= ridge) {
        if (notch) return rr < 0.45 ? '礫' : rr < 0.7 ? '石' : '草';
        if (d < basin + 2 || d > ridge - 2) return rr < 0.7 ? '石' : '礫';
        const o = U.rand2(x, y, s + 11);
        return o < 0.04 ? '煤' : o < 0.07 ? '鐵' : o < 0.1 ? '磊' : '山';
      }
      if (ZONE_LAND(nat)) return nat;   // 併進來的外島：陸地照舊
      const coast = z.r + (U.fbm(x / 70, y / 70, s + 21, 2) - 0.5) * 50 + (n - 0.5) * 16;   // 大的岬灣加小的起伏
      if (d > Math.max(z.solid, coast)) return d > coast + 3 ? nat : '水';
      if (d > coast - 3) return U.rand2(x, y, s + 61) < FLINT_BEACH ? '燧' : rr < 0.75 ? '沙' : '礫';
      const g = U.fbm(x / 30, y / 30, s + 13, 3) + (1 - (d - PEAK_RIDGE) / (z.r - PEAK_RIDGE)) * 0.22, m = U.fbm(x / 40, y / 40, s + 15, 3);
      if (g > 0.78) { const o = U.rand2(x, y, s + 17); return o < 0.05 ? '鐵' : o < 0.1 ? '煤' : '山'; }
      if (g > 0.7) return rr < 0.6 ? '石' : rr < 0.8 ? '礫' : '林';
      if (m > 0.58) return rr < 0.45 ? '林' : rr < 0.7 ? '森' : rr < 0.9 ? '木' : '草';
      if (m > 0.45) return rr < 0.25 ? '木' : rr < 0.3 ? '果' : rr < 0.36 ? '石' : '草';
      return rr < 0.06 ? '花' : rr < 0.1 ? '棉' : rr < 0.12 ? '麻' : rr < 0.2 ? '石' : rr < 0.26 ? '木' : '草';
    }
    // 陸：島心方圓 r 格保證走得上去；r 以外到岸邊才長山、澤、溫泉
    const mz = z.theme === 'qingqiu' ? Math.hypot(x - z.x - Math.cos(z.rot) * (z.r + 6), y - z.y - Math.sin(z.rot) * (z.r + 6)) : 99;   // 青丘之澤：島邊一定有一片澤
    const coast = Math.max(z.r + 12 + (n - 0.5) * 40, mz < 16 ? z.r + 20 : 0), q = d / z.r, core = d <= z.r;
    if (!core && d > coast) return d <= coast + 3 && !ZONE_LAND(nat) ? '水' : nat;
    if (!core && d > coast - 2.5) return U.rand2(x, y, s + 61) < FLINT_BEACH ? '燧' : rr < 0.7 ? '沙' : '礫';
    const f = U.fbm(x / 11, y / 11, s + 19, 2), w = U.fbm(x / 17, y / 17, s + 23, 2);
    if (z.theme === 'mulberry') {     // 桑林：林心一塊草地，四周桑樹成林（果是桑葚）
      if (q < 0.5) return rr < 0.86 ? '草' : rr < 0.93 ? '花' : rr < 0.97 ? '木' : '果';
      if (f > 0.55) return rr < 0.55 ? '林' : rr < 0.72 ? '森' : rr < 0.92 ? '木' : '果';
      return rr < 0.3 ? '木' : rr < 0.42 ? '果' : rr < 0.46 ? '麻' : rr < 0.5 ? '棉' : '草';
    }
    if (z.theme === 'qingqiu') {      // 青丘之澤：高原草野，邊上有澤
      if (!core && (mz < 10 + (f - 0.5) * 8 || w > 0.66)) return mz < 5 || w > 0.72 ? '湖' : '沼';
      if (q < 0.55) return rr < 0.8 ? '草' : rr < 0.92 ? '花' : rr < 0.96 ? '石' : '礫';
      if (!core && f > 0.66) return rr < 0.6 ? '石' : '山';
      return rr < 0.12 ? '竹' : rr < 0.24 ? '木' : rr < 0.32 ? '石' : rr < 0.36 ? '花' : '草';
    }
    if (z.theme === 'tiger') {        // 虎嶺：白石嶙峋，嶺上有鐵
      if (q < 0.5) return rr < 0.55 ? '草' : rr < 0.8 ? '礫' : rr < 0.95 ? '石' : '花';
      if (!core && f > 0.58) { const o = U.rand2(x, y, s + 29); return o < 0.06 ? '鐵' : o < 0.1 ? '煤' : '山'; }
      return rr < 0.3 ? '石' : rr < 0.5 ? '礫' : rr < 0.65 ? '林' : rr < 0.7 ? '木' : '草';
    }
    if (z.theme === 'cinnabar') {     // 丹穴：滿地紅花，外圍岩地、火山灰、溫泉
      if (q < 0.5) return rr < 0.6 ? '草' : rr < 0.85 ? '花' : '土';
      if (!core && w > 0.68) return '湯';
      return rr < 0.3 ? '岩' : rr < 0.42 ? '灰' : rr < 0.65 ? '木' : rr < 0.7 ? '果' : rr < 0.78 ? '花' : '草';
    }
    // 玄洲：北海上的洲，林深，水邊有淡水的潭
    if (q < 0.5) return rr < 0.7 ? '草' : rr < 0.85 ? '石' : rr < 0.95 ? '礫' : '花';
    if (!core && w > 0.68) return '湖';
    if (f > 0.5) return rr < 0.45 ? '森' : rr < 0.8 ? '林' : '木';
    return rr < 0.3 ? '石' : rr < 0.4 ? '木' : rr < 0.45 ? '花' : '草';
  }
  // v0.8 東海青龍；v0.8.4 起就是「龍淵」的中心：本島往東約 0.48 紙半徑，方圓四十九格內沒有一塊地
  function azureAt(seed) { const z = zones(seed).find(o => o.id === '青龍'); return { x: z.x, y: z.y }; }
  function baseTile(x, y, seed) {   // v0.8.27 第三版另有生成時就擺好的傳送點（陸上的樹）
    if (GEN >= 3) { const g = gateNet(seed).tiles.get(x + ',' + y); if (g) return g; }
    return natTile(x, y, seed);
  }
  function natTile(x, y, seed) {
    if (x < -WORLD_R || y < -WORLD_R || x >= WORLD_R || y >= WORLD_R) return '淼';
    if (GEN === 6) { const t = Math.abs(x) <= HOME_BOX && Math.abs(y) <= HOME_BOX ? homeTile(x, y, seed) : demoTile(x, y, seed); return DEMO_SWAP[t] || t; }   // v0.9.135 試玩的紙
    if (Math.abs(x) <= HOME_BOX && Math.abs(y) <= HOME_BOX) return homeTile(x, y, seed);
    const nat = GEN >= 3 ? contTile(x, y, seed) : isleTile(x, y, seed), z = zoneAt(x, y, seed);
    return z ? zoneTile(x, y, seed, z, nat) : nat;
  }

  // ---------- v0.8.27 第三版：大陸與島（使用者定：整張紙陸地約三成五到四成五，有島有大片陸地） ----------
  // 大陸場 contRaw：大尺度（大陸）、中尺度（島）、小尺度（海岸曲折）三層噪聲；本島四周 HOME_SEA、紙邊 CONT_EDGE、
  //   地界與大魔王的戰場（ext、ground 取大）外 CONT_MOAT 格內往下壓（contMask），所以那些地方照舊是海。
  //   門檻 contTheta 照每個種子取分位數：整張紙取樣，大陸場高過門檻的剛好佔 CONT_LAND——陸地比例每個種子都一樣穩。
  // 地域：每 250 格見方一個地域中心（siteAt），陸上的格子照（扭過的）最近中心分漠、火、川、雪、青五種，地貌照外島的規則（kindTile）。
  // 陸塊：粗格（MASS_CELL 見方）上把連著的陸地（湖池川湯算陸）標成一塊（masses），面積超過 MASS_MIN 才有名字、膽氣、傳送點。
  const CONT_LAND = 0.385, CONT_LAND_BY = { 7: 0.263, 8: 0.273 }, CONT_STEP = 10, CONT_SHOAL = 0.025, CONT_RISE = 0.11, CONT_OPEN = 0.06;   // v0.9.137：第七版的大陸比例另給（CONT_LAND_BY，量過整張紙的陸地落在兩成八到三成）
  const CONT_IRON = 0.3;   // 大陸上的鐵只留三成（其餘成石）：陸地是第一版的十倍，鐵照外島的比例長會多十五到二十倍，鎢鋼就不值錢了（v0.8.27 先試兩成、v0.8.28 五成，v0.8.29 使用者定三成）
  const HOME_SEA = [240, 380], CONT_MOAT = 22;
  let CONT_EDGE = [40, 120], CONT_S = [560, 170], REGION_WARP = [90, 120];   // 第四版照紙的比例縮（v0.9.5，paper()）
  const REGION_NAMES = { '漠': '大漠', '火': '火山', '川': '川原', '雪': '雪原', '青': '青野' };
  const zoneTerr = (z) => Math.max(z.ext, z.ground || 0);   // 地界（大魔王是戰場）的半徑
  function contRaw(x, y, seed) {
    return U.fbm(x / CONT_S[0], y / CONT_S[0], seed + 1301, 3) * 0.6 + U.fbm(x / CONT_S[1], y / CONT_S[1], seed + 1303, 3) * 0.3 + U.fbm(x / 45, y / 45, seed + 1305, 2) * 0.1;
  }
  function contMask(x, y, seed) {   // 1：不受限；0：一定是海
    let k = Math.min(U.smoothstep(HOME_SEA[0], HOME_SEA[1], Math.hypot(x, y)), U.smoothstep(CONT_EDGE[0], CONT_EDGE[1], WORLD_R - Math.max(Math.abs(x), Math.abs(y))));
    if (k <= 0) return 0;
    for (const z of zones(seed)) { const T = zoneTerr(z), d = Math.hypot(x - z.x, y - z.y); if (d < T + CONT_MOAT) k = Math.min(k, U.smoothstep(T + 2, T + CONT_MOAT, d)); }
    return k;
  }
  function contVal(x, y, seed) { const m = contMask(x, y, seed); return m <= 0 ? -1 : contRaw(x, y, seed) - (1 - m) * 0.5; }
  const thetaCache = {};
  function contTheta(seed) {
    if (thetaCache[seed] !== undefined) return thetaCache[seed];
    const v = []; for (let y = -WORLD_R + CONT_STEP / 2; y < WORLD_R; y += CONT_STEP) for (let x = -WORLD_R + CONT_STEP / 2; x < WORLD_R; x += CONT_STEP) v.push(contVal(x, y, seed));
    v.sort((a, b) => a - b);
    return (thetaCache[seed] = v[Math.floor(v.length * (1 - (CONT_LAND_BY[GEN] || CONT_LAND)))]);
  }
  function contLand(x, y, seed) {   // 這格是不是大陸（不看本島、地界、孤嶼）
    if (Math.abs(x) <= HOME_BOX && Math.abs(y) <= HOME_BOX) return false;
    if (GEN === 6) return demoH(x, y, seed) >= 0.395;   // v0.9.135 試玩的紙：那座近島的陸地
    return contVal(x, y, seed) >= contTheta(seed);
  }
  const siteCache = new Map(), siteFixCache = {};
  function siteBase(ci, cj, seed) {   // 第 (ci, cj) 塊的地域中心與種類（照隨機數，還沒補齊五種）
    const ox = ci * ISLE_CELL, oy = cj * ISLE_CELL, mg = 40;
    const cx = Math.round(ox + mg + U.rand2(ci, cj, seed + 607) * (ISLE_CELL - 2 * mg)), cy = Math.round(oy + mg + U.rand2(ci, cj, seed + 613) * (ISLE_CELL - 2 * mg));
    let r = U.rand2(ci, cj, seed + 631) * 100, kind = '青';
    for (const [kk, wgt] of ISLE_KINDS) { if (r < wgt) { kind = kk; break; } r -= wgt; }
    return { cx, cy, kind, onLand: contLand(cx, cy, seed) && !zoneAt(cx, cy, seed) };
  }
  function siteFix(seed) {   // 陸上的地域五種要都有（畢方要火山、鑿齒要西邊的陸地）：缺哪種，就把數量最多的那種挑一個改過來（照種子固定）
    if (siteFixCache[seed]) return siteFixCache[seed];
    const on = [], cnt = {}, fix = {};
    for (let cj = -ISLE_N; cj < ISLE_N; cj++) for (let ci = -ISLE_N; ci < ISLE_N; ci++) { const b = siteBase(ci, cj, seed); if (b.onLand) { on.push({ ci, cj, kind: b.kind }); cnt[b.kind] = (cnt[b.kind] || 0) + 1; } }
    for (const [kind] of ISLE_KINDS) {
      if (cnt[kind]) continue;
      const most = Object.keys(cnt).filter(k => cnt[k] > 1).sort((a, b) => cnt[b] - cnt[a])[0]; if (!most) break;
      const pick = on.filter(o => o.kind === most).sort((a, b) => U.rand2(a.ci, a.cj, seed + 1501) - U.rand2(b.ci, b.cj, seed + 1501))[0];
      pick.kind = kind; fix[pick.ci + ',' + pick.cj] = kind; cnt[most]--; cnt[kind] = 1;
    }
    return (siteFixCache[seed] = fix);
  }
  function siteAt(ci, cj, seed) {   // 第 (ci, cj) 塊的地域中心（每塊都有）
    const k = seed + ':' + ci + ',' + cj;
    if (siteCache.has(k)) return siteCache.get(k);
    const b = siteBase(ci, cj, seed), kind = siteFix(seed)[ci + ',' + cj] || b.kind;
    const st = { id: 's' + ci + ',' + cj, ci, cj, cx: b.cx, cy: b.cy, R: 60, kind, name: REGION_NAMES[kind], key: U.hash2(ci, cj, seed + 641) & 0xffff, region: true, onLand: b.onLand };
    siteCache.set(k, st); return st;
  }
  function regionAt(x, y, seed) {   // 這格屬於哪個地域：最近的中心（座標先扭一扭，界線才不會是直的）
    if (GEN === 6) return demoIsle(seed);   // v0.9.135 試玩的紙只有一個地域
    const [S, A] = REGION_WARP, wx = x + (U.fbm(x / S, y / S, seed + 1311, 2) - 0.5) * A, wy = y + (U.fbm(x / S + 50, y / S - 50, seed + 1313, 2) - 0.5) * A;
    const ci = Math.floor(wx / ISLE_CELL), cj = Math.floor(wy / ISLE_CELL); let best = null, bd = Infinity;
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const st = siteAt(i, j, seed), d = (wx - st.cx) ** 2 + (wy - st.cy) ** 2; if (d < bd) { bd = d; best = st; } }
    return best;
  }
  // 乾地（v0.9.17 使用者定：火島與大漠不下雨不下雪，只打雷）：第三版起是地域屬漠、火的陸地，連著中心在陸上的那個地域的近海；
  // 第一、二版是漠島、火島連周圍的海（到島半徑的 1.25 倍，同 isleOf）。本島方框與地界照常下。
  const DRY_KINDS = '漠火';
  function dryAt(x, y, seed) {
    if (Math.max(Math.abs(x), Math.abs(y)) <= HOME_BOX || zoneAt(x, y, seed)) return false;
    if (GEN >= 3) { const rg = regionAt(x, y, seed); return DRY_KINDS.indexOf(rg.kind) >= 0 && (rg.onLand || contLand(x, y, seed)); }
    const isl = isleAt(Math.floor(x / ISLE_CELL), Math.floor(y / ISLE_CELL), seed);
    return !!isl && DRY_KINDS.indexOf(isl.kind) >= 0 && Math.hypot(x - isl.cx, y - isl.cy) <= isl.R * 1.25;
  }
  // v0.9.201 使用者定（〈二百七十九〉「大漠12都可以做」）：鄧林——〈海外北經〉夸父逐日，道渴而死，棄其杖化為鄧林。第七版以上的紙，每塊陸上的大漠地域（中心在陸上）深處一片林子：
  //   林子半徑 DENG_R（十三格：林與木）；挑的地方離那一處綠洲至少 DENG_WELL 格、不在本島方框與地界裡，林子連四周 DENG_PAD 格都得是走得上去的陸地（不是水、山），
  //   林子整片在同一個地域裡；從地域中心往外一圈一圈（DENG_RINGS × DENG_ANGLES）試，離岸越遠（大陸場高過門檻越多）越先試，從林心走得出 DENG_OUT 格外（不被山、水圍住）的才要。挑不到就沒有（gen-check 查每塊都有）。
  //   dengAt()：這格在不在哪片鄧林的樹蔭範圍（DENG_SHADE）裡（game.js 的 dengShade() 另查身旁一格有沒有樹，砍光了就沒蔭）。
  const DENG_R = 2, DENG_PAD = 3, DENG_SHADE = 3, DENG_WELL = 14, DENG_RINGS = [0, 12, 24, 36, 48, 60, 72, 84, 96], DENG_ANGLES = 12;
  const DENG_RINGS_WIDE = [0, 12, 24, 36, 48, 60, 72, 84, 96, 108, 120, 132, 144, 156], DENG_ANGLES_WIDE = 24;   // v0.9.202 放寬那一回：大陸深處的大漠中間常是山，沙地在外圍
  const dengCache = new Map();
  const DENG_OUT = 40;   // 從林心灌水，走得到這麼遠的那一圈才算走得出去（不被山、水圍住）
  function dengOut(cx, cy, seed, bySea) {   // bySea（v0.9.202）：碰到外海（不是大陸的格子）也算走得出去——小塊的大漠開船就到得了
    const seen = new Set([cx + ',' + cy]), q = [[cx, cy]];
    const wk = (x, y) => { if (!contLand(x, y, seed) || zoneAt(x, y, seed)) return false; const d = DB[contTile(x, y, seed, true)]; return !!d && d.walk > 0 && d.kind !== 'water'; };
    for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (seen.has(k)) continue; seen.add(k); if (bySea && !contLand(nx, ny, seed) && !zoneAt(nx, ny, seed)) return true; if (!wk(nx, ny)) continue; if (Math.hypot(nx - cx, ny - cy) >= DENG_OUT) return true; q.push([nx, ny]); } }
    return false;
  }
  function dengOf(rg, seed) {
    if (GEN < 7 || GEN === 6 || !rg || rg.kind !== '漠' || !rg.onLand) return null;
    const key = seed + ':' + rg.id; if (dengCache.has(key)) return dengCache.get(key);
    const well = isleWell(rg, seed), a0 = U.rand2(rg.ci, rg.cj, seed + 1951) * Math.PI * 2, th = contTheta(seed), R2 = (DENG_R + 0.5) * (DENG_R + 0.5);
    // v0.9.202：第八版的紙大了，挑不到的多了（九百七十二塊裡六塊：小塊的大漠走不出四十格、大陸深處的大漠中間是山）：先照原本的規矩挑（第七版挑得到的一格不變）；
    //   挑不到，再放寬——外海到得了也算走得出去；再不行，四周留一格就好、往外找到一百五十六格、一圈二十四個方向
    const pick = (pad, bySea, rings, angles) => { const R = DENG_R + pad, cand = [];
    for (const r of rings) for (let i = 0; i < (r ? angles : 1); i++) {
      const a = a0 + i * Math.PI * 2 / angles, cx = Math.round(rg.cx + Math.cos(a) * r), cy = Math.round(rg.cy + Math.sin(a) * r);
      if (Math.hypot(cx - well.x, cy - well.y) < DENG_WELL || Math.max(Math.abs(cx), Math.abs(cy)) <= HOME_BOX + R) continue;
      let ok = true;
      for (let dy = -R; ok && dy <= R; dy++) for (let dx = -R; ok && dx <= R; dx++) {
        const dd = dx * dx + dy * dy; if (dd > R * R) continue;
        const x = cx + dx, y = cy + dy;
        if (!contLand(x, y, seed) || zoneAt(x, y, seed) || (dd <= R2 && regionAt(x, y, seed).id !== rg.id)) { ok = false; break; }
        const d = DB[contTile(x, y, seed, true)]; if (!d || !(d.walk > 0) || d.kind === 'water') ok = false;
      }
      if (ok) cand.push([contVal(cx, cy, seed) - th, cx, cy]);   // 離岸多遠（大陸場高過門檻多少）
    }
    cand.sort((p, q) => q[0] - p[0]);   // 離岸最遠的先試，走得出去的才要
    for (const [, cx, cy] of cand) if (dengOut(cx, cy, seed, bySea)) return { x: cx, y: cy, id: rg.id };
    return null; };
    const best = pick(DENG_PAD, false, DENG_RINGS, DENG_ANGLES) || pick(DENG_PAD, true, DENG_RINGS, DENG_ANGLES) || pick(1, true, DENG_RINGS_WIDE, DENG_ANGLES_WIDE);
    dengCache.set(key, best); return best;
  }
  function dengAt(x, y, seed) {   // 這格在哪片鄧林的樹蔭範圍裡（沒有回 null）
    if (GEN < 7 || GEN === 6) return null;
    const rg = regionAt(x, y, seed); if (!rg || rg.kind !== '漠') return null;
    const dl = dengOf(rg, seed); return dl && Math.hypot(x - dl.x, y - dl.y) <= DENG_SHADE + 0.5 ? dl : null;
  }
  function dengs(seed) {   // 整張紙陸上的大漠地域與牠的鄧林（gen-check、測試用；挑不到的 deng 是 null）
    const out = []; if (GEN < 7 || GEN === 6) return out;
    for (let cj = -ISLE_N; cj < ISLE_N; cj++) for (let ci = -ISLE_N; ci < ISLE_N; ci++) { const st = siteAt(ci, cj, seed); if (st.kind === '漠' && st.onLand) out.push({ site: st, deng: dengOf(st, seed) }); }
    return out;
  }
  function contTile(x, y, seed, raw) {   // raw：不畫鄧林（dengOf() 挑地方時量原本的地）
    const e = contVal(x, y, seed) - contTheta(seed);
    if (e < 0) { if (e < -CONT_OPEN) { const t = skerryTile(x, y, seed); if (t !== '淼') return t; } return e < -CONT_SHOAL ? '淼' : '水'; }
    const rg = regionAt(x, y, seed), s = seed + 701 + rg.key, q = Math.hypot(x - rg.cx, y - rg.cy) / 90;
    if (!raw && GEN >= 7 && rg.kind === '漠') { const dl = dengOf(rg, seed); if (dl && (x - dl.x) * (x - dl.x) + (y - dl.y) * (y - dl.y) <= (DENG_R + 0.5) * (DENG_R + 0.5)) return U.rand2(x, y, seed + 1953) < 0.3 ? '木' : '林'; }   // v0.9.201 鄧林
    let h = 0.415 + Math.min(1, e / CONT_RISE) * 0.4 + (U.fbm(x / 34, y / 34, s, 4) - 0.5) * 0.24;   // 岸邊低、往內陸高
    if (rg.kind === '火') h += (1 - U.smoothstep(0, 0.45, q)) * 0.14;   // 火山的地域，中心附近一座火山錐
    else if (rg.kind === '青') h -= 0.05;
    const well = rg.kind === '漠' || rg.kind === '雪' ? isleWell(rg, seed) : null;
    if (well && Math.hypot(x - well.x, y - well.y) <= 4) h = Math.max(h, 0.42);   // 綠洲、溫泉那一小塊不在岸上（每個漠、雪地域的中心附近保證有一處，那裡是陸地的話）
    const t = kindTile(rg.kind, x, y, s, Math.max(h, 0.396), well);   // 大陸上的格子不會是海（最低是岸）
    if (GEN >= 7 && rg.kind === '漠' && well && (t === '棗' || t === '草') && Math.hypot(x - well.x, y - well.y) <= 3.2 && tangAt(x, y, well, s, seed)) return '棠';   // v0.9.201 綠洲池邊的沙棠
    return t === '鐵' && U.rand2(x, y, s + 1601) >= CONT_IRON ? '石' : t;
  }
  // 陸塊：粗格上連著的陸地
  const MASS_CELL = 8, FRESH = '湖池川湯';
  let MASS_MIN = 1200;   // 第四版 400（v0.9.5，見 paper()）
  const massCache = {};
  function masses(seed) {
    if (massCache[seed]) return massCache[seed];
    const C = MASS_CELL, n0 = Math.floor(-WORLD_R / C), W = Math.ceil(WORLD_R / C) - n0, land = new Uint8Array(W * W), lab = new Int32Array(W * W), list = [], q = new Int32Array(W * W);
    const dry = (t) => DB[t].kind !== 'water' || FRESH.indexOf(t) >= 0;
    const isLand = (x, y) => {   // 跟 natTile 一樣的結果，只是大陸上不必寫出是哪個字（大陸上的格子一定是陸或湖池川湯）
      if (Math.abs(x) <= HOME_BOX && Math.abs(y) <= HOME_BOX) return dry(homeTile(x, y, seed));
      if (zoneAt(x, y, seed)) return dry(natTile(x, y, seed));
      if (contLand(x, y, seed)) return true;
      return !!skerryOf(x, y, seed) && dry(skerryTile(x, y, seed));
    };
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) land[j * W + i] = isLand((n0 + i) * C + C / 2, (n0 + j) * C + C / 2) ? 1 : 0;
    for (let k0 = 0; k0 < W * W; k0++) {
      if (!land[k0] || lab[k0]) continue;
      const id = list.length + 1; let qh = 0, qt = 0, n = 0, sx = 0, sy = 0; lab[k0] = id; q[qt++] = k0;
      while (qh < qt) { const k = q[qh++], i = k % W, j = (k - i) / W; n++; sx += i; sy += j;
        for (const nk of [i > 0 ? k - 1 : -1, i < W - 1 ? k + 1 : -1, j > 0 ? k - W : -1, j < W - 1 ? k + W : -1]) if (nk >= 0 && land[nk] && !lab[nk]) { lab[nk] = id; q[qt++] = nk; } }
      const cx = Math.round((n0 + sx / n) * C + C / 2), cy = Math.round((n0 + sy / n) * C + C / 2);
      const home = lab[(-n0) * W + (-n0)] === id, z = zones(seed).find(o => Math.hypot(cx - o.x, cy - o.y) < zoneTerr(o));
      list.push({ id: id - 1, area: n * C * C, cx, cy, home, zone: z ? z.id : null });
    }
    return (massCache[seed] = { n0, W, lab, list });
  }
  function massAt(x, y, seed) {   // 這格在哪一塊陸地上（粗格；海上是 null）
    const M = masses(seed), i = Math.floor(x / MASS_CELL) - M.n0, j = Math.floor(y / MASS_CELL) - M.n0;
    if (i < 0 || j < 0 || i >= M.W || j >= M.W) return null;
    let l = M.lab[j * M.W + i];
    if (!l) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < M.W && jj < M.W && M.lab[jj * M.W + ii]) { l = M.lab[jj * M.W + ii]; break; } }
    return l ? M.list[l - 1] : null;
  }
  // ---------- v0.8.27 傳送點網（使用者定） ----------
  // 陸上（面積超過 MASS_MIN 的陸塊）兩兩至少 GATE_LAND_MIN 格、最近的一個不超過 GATE_LAND_MAX；海上兩兩至少 GATE_SEA_MIN、最近的不超過 GATE_SEA_MAX；
  //   一陸一海也至少 GATE_LAND_MIN。每處地界（大魔王是戰場）外圍 GATE_RING 格寬的一圈有一到兩個（GATE_RING_MAX）。原點附近一個（本島）。
  //   擺法：原點 → 每圈一個（陸上優先，離已擺的越遠越好）→ 陸上、海上照固定次序能擺就擺 → 最近的太遠就在它旁邊補一個（補不上的拿掉，不是原點與地界外圈的）。
  //   陸上的是樹（東邊地界外的扶桑「桑」、西邊的若木「若」、其餘建木「建」），海上的不改字、畫一個「津」，傳過去要選一艘船。
  let GATE_LAND_MIN = 260, GATE_LAND_MAX = 350, GATE_SEA_MIN = 350, GATE_SEA_MAX = 500, GATE_EDGE = 60;   // 第四版照紙的比例縮（v0.9.5，paper()）
  const GATE_RING = 15, GATE_RING_MAX = 2;
  const GATE_EAST = ['修蛇', '青龍'], GATE_WEST = ['封豨', '白虎'];
  const gateCache = {};
  function gateNet(seed) {
    if (gateCache[seed]) return gateCache[seed];
    if (GEN === 6) return (gateCache[seed] = { list: [], tiles: new Map() });   // v0.9.135 試玩的紙沒有傳送點
    const M = masses(seed), Z = zones(seed), C = MASS_CELL, gates = [];
    const minD = (a, b) => a.type === 'sea' && b.type === 'sea' ? GATE_SEA_MIN : GATE_LAND_MIN, maxN = (g) => g.type === 'sea' ? GATE_SEA_MAX : GATE_LAND_MAX;
    const okWith = (c, skip) => gates.every(g => g === skip || Math.hypot(g.x - c.x, g.y - c.y) >= minD(g, c));
    const ringOf = (x, y) => { for (const z of Z) { const d = Math.hypot(x - z.x, y - z.y), T = zoneTerr(z); if (d >= T && d <= T + GATE_RING) return z.id; } return null; };
    const inTerr = (x, y) => Z.some(z => Math.hypot(x - z.x, y - z.y) < zoneTerr(z));
    const ringFull = (c) => c.ring && gates.filter(g => g.ring === c.ring).length >= GATE_RING_MAX;
    const walk = (x, y) => { const t = natTile(x, y, seed), d = DB[t]; return d.walk > 0 && d.kind !== 'water' && d.kind !== 'object' && d.kind !== 'place' && !d.bog; };
    const sea = (x, y) => { const t = natTile(x, y, seed); return t === '淼' || t === '水'; };
    const landSpot = (x0, y0, R, keep) => { for (let r = 0; r <= R; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = x0 + dx, y = y0 + dy; if (!walk(x, y) || (keep && !keep(x, y))) continue; let ok = true; for (let j = -1; j <= 1 && ok; j++) for (let i = -1; i <= 1 && ok; i++) if (!walk(x + i, y + j)) ok = false; if (ok) return [x, y]; } return null; };
    const seaSpot = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (!sea(x + i, y + j)) return null; return [x, y]; };
    // 粗格上的候選：陸上（大陸塊）與海上（第八版不用，見 gateNet8）
    const cands = [];
    if (GEN < 8) for (let j = 0; j < M.W; j++) for (let i = 0; i < M.W; i++) {
      const x = (M.n0 + i) * C + C / 2, y = (M.n0 + j) * C + C / 2;
      if (Math.max(Math.abs(x), Math.abs(y)) > WORLD_R - GATE_EDGE || inTerr(x, y)) continue;
      const l = M.lab[j * M.W + i], m = l ? M.list[l - 1] : null;
      if (m && (m.area <= MASS_MIN || m.zone || m.home)) continue;
      cands.push({ x, y, type: m ? 'land' : 'sea', mass: m ? m.id : null, ring: ringOf(x, y), rank: U.rand2(i, j, seed + 1401) });
    }
    const settle = (c) => { if (c.done) return c.spot; c.done = true; c.spot = c.type === 'land' ? landSpot(c.x, c.y, 4) : sea(c.x, c.y) ? seaSpot(c.x, c.y) : null; return c.spot; };
    const add = (c, extra) => { const sp = settle(c); if (!sp) return null; const g = Object.assign({ x: sp[0], y: sp[1], type: c.type, mass: c.mass, ring: c.ring }, extra || {}); if (!okWith(g)) return null; gates.push(g); return g; };
    const near = (g) => { let d = Infinity; for (const o of gates) if (o !== g) d = Math.min(d, Math.hypot(o.x - g.x, o.y - g.y)); return d; };
    const companion = (v) => {   // v 最近的一個太遠：在它旁邊（照最小間距與它的上限之間）找一個擺得下的候選；越靠中間越好
      if (near(v) <= maxN(v)) return true;
      let pick = null, ps = Infinity;
      for (const c of cands) {
        if (ringFull(c)) continue; const d = Math.hypot(c.x - v.x, c.y - v.y), lim = Math.min(maxN(v), c.type === 'sea' ? GATE_SEA_MAX : GATE_LAND_MAX) - 6, lo = minD(v, c) + 6;
        if (d > lim || d < lo) continue; const sc = Math.abs(d - (lo + lim) / 2) + c.rank * 10; if (sc >= ps) continue;
        if (!gates.every(g => Math.hypot(g.x - c.x, g.y - c.y) >= minD(g, c))) continue;
        const sp = settle(c); if (!sp) continue; const g = { x: sp[0], y: sp[1], type: c.type }, dd = Math.hypot(g.x - v.x, g.y - v.y);
        if (dd > lim || !okWith(g)) continue; pick = c; ps = sc;
      }
      return !!(pick && add(pick));
    };
    // 一、原點
    { const st = stelePlan(seed), pls = placePlan(seed, new Set(st.map(o => o.x + ',' + o.y)));   // 原點那一棵避開碑與地標（各留兩格）
      const keep = (x, y) => st.every(o => Math.max(Math.abs(o.x - x), Math.abs(o.y - y)) > 2) && pls.every(o => x < o.x - 2 || x > o.x + o.w + 1 || y < o.y - 2 || y > o.y + o.h + 1);
      const sp = landSpot(0, 0, 60, keep); if (sp) gates.push({ x: sp[0], y: sp[1], type: 'land', mass: null, ring: null, home: true }); }
    // 二、每處地界外一圈先擺一個：陸上優先，離已擺的越遠越好（八圈都擺好了，再替原點與它們各擺一個伴）
    for (const z of Z) {
      const T = zoneTerr(z), pool = [];
      for (let a = 0; a < 360; a += 3) for (const rr of [T + 3, T + 7.5, T + 12]) {
        const x = Math.round(z.x + Math.cos(a * Math.PI / 180) * rr), y = Math.round(z.y + Math.sin(a * Math.PI / 180) * rr);
        if (Math.max(Math.abs(x), Math.abs(y)) > WORLD_R - GATE_EDGE) continue;
        const m = massAt(x, y, seed), land = walk(x, y) && m && m.area > MASS_MIN && !m.zone && !m.home;
        if (!land && !sea(x, y)) continue;
        const far = gates.length ? Math.min(...gates.map(o => Math.hypot(o.x - x, o.y - y))) : 1e9;
        pool.push({ x, y, type: land ? 'land' : 'sea', mass: land ? m.id : null, ring: z.id, sc: (land ? 1e6 : 0) + far });
      }
      pool.sort((a, b) => b.sc - a.sc);
      for (const c of pool) {
        const sp = c.type === 'land' ? landSpot(c.x, c.y, 2) : seaSpot(c.x, c.y); if (!sp) continue;
        const g = { x: sp[0], y: sp[1], type: c.type, mass: c.mass, ring: z.id }; if (ringOf(g.x, g.y) !== z.id || !okWith(g)) continue;
        gates.push(g); break;
      }
    }
    if (GEN >= 8) return (gateCache[seed] = gateNet8(seed, gates));   // v0.9.203 第八版：原點與地界外一圈照舊，其餘另走一條路
    for (const g of gates.slice()) companion(g);
    // 三、陸上、海上照固定次序能擺就擺
    const order = cands.slice().sort((a, b) => a.rank - b.rank);
    for (const type of ['land', 'sea']) for (const c of order) { if (c.type !== type || ringFull(c)) continue; if (!gates.every(g => Math.hypot(g.x - c.x, g.y - c.y) >= minD(g, c) - 12)) continue; add(c); }
    // 四、最近的太遠：在它旁邊補一個；補不上就拿掉（原點與地界外圈的不拿）
    for (let pass = 0; pass < 40; pass++) {
      const bad = gates.filter(g => near(g) > maxN(g)); if (!bad.length) break;
      let changed = false;
      for (const v of bad) { if (near(v) <= maxN(v)) continue; if (companion(v)) changed = true; else if (!v.home && !v.ring) { gates.splice(gates.indexOf(v), 1); changed = true; } }
      if (!changed) break;
    }
    const tiles = new Map();
    gates.forEach((g, i) => { g.id = 'n' + i; if (g.type === 'land') { g.glyph = g.ring && GATE_EAST.indexOf(g.ring) >= 0 ? '桑' : g.ring && GATE_WEST.indexOf(g.ring) >= 0 ? '若' : '建'; tiles.set(g.x + ',' + g.y, g.glyph); } else g.glyph = '津'; });
    return (gateCache[seed] = { list: gates, tiles });
  }
  // ---------- v0.9.203 遁門（使用者定「按照建議走」，docs/DAILY.md〈二百八十一〉）：第八版（3600 的紙）的網另走一條路 ----------
  //   原點那一棵、地界外那一圈（一圈一個，叫地界的名字）照舊；那一圈是護城的海，八十個種子都在海上，傳過去照舊要撐船。
  //   陸上一個地域一棵：中心在陸上的每個地域（siteAt 的 onLand），從中心往外一圈一圈（GATE_SITE_RINGS × GATE_SITE_ANGLES）找一格——同一個地域、自己與四周八格都走得上去、
  //     不在地界與那一圈旁、離綠洲溫泉 GATE_WELL 格以上、不在鄧林裡、從那裡走得出 DENG_OUT 格外或碰得到外海（dengOut）；找不到就沒有（gen-check 量）。
  //     字照紙的東西分：東邊三分之一扶桑、西邊三分之一若木、中間建木（「建木在都廣」「若木在建木西」，扶桑在湯谷）。
  //   海津挪到岸邊：大陸塊（MASS_MIN 以上、不是本島與地界）的岸，面向開闊的海、大的陸塊先挑（粗格上量周圍十三乘十三有幾成是海）；
  //     站的那一格（stand）是走得上去的陸地（不是灘），面向（face，正東西南北）的三乘三都是海（淼、水）——放得下船；津立在站的那一格旁邊（也是陸地）。
  //     兩兩至少 GATE_SEA_MIN、離別的遁門至少 GATE_SHORE_GAP，一張紙最多 GATE_SHORE_MAX 處。傳過去站在岸上、面向海，自己放船。
  const GATE_SITE_RINGS = [0, 4, 8, 12, 16, 20, 24, 30, 36, 42, 48, 56, 64, 72, 80, 90, 100, 110, 120], GATE_SITE_ANGLES = 16, GATE_WELL = 6;
  const GATE_SITE_FAR = 200, GATE_OUT = DENG_OUT + 2;   // 那幾圈都不行時一格一格找到多遠；走得出去要灌到離門幾格外（gen-check 從門旁那一格量四十格，這裡多留兩格）
  const GATE_SHORE_MAX = 30, GATE_SHORE_GAP = 40, GATE_SHORE_R = 8, GATE_SHORE_OPEN = 6;
  function gateNet8(seed, gates) {
    const Z = zones(seed), M = masses(seed), C = MASS_CELL, W = M.W;
    const edge = (x, y) => Math.max(Math.abs(x), Math.abs(y)) > WORLD_R - GATE_EDGE;
    const nearRing = (x, y) => Z.some(z => Math.hypot(x - z.x, y - z.y) < zoneTerr(z) + GATE_RING + 3);
    const bigMass = (m) => !!m && m.area > MASS_MIN && !m.home && !m.zone;
    const memo = new Map(), nat = (x, y) => { const k = (x + 4096) * 8192 + y + 4096; let t = memo.get(k); if (t === undefined) { t = natTile(x, y, seed); memo.set(k, t); } return t; };   // 這一回量過的格子記著（岸邊的三乘三彼此疊著）
    const seaT = (x, y) => { const t = nat(x, y); return t === '淼' || t === '水'; };
    const walk = (x, y) => { const d = DB[nat(x, y)]; return d.walk > 0 && d.kind !== 'water' && d.kind !== 'object' && d.kind !== 'place' && !d.bog; };   // 同 gateNet 的 walk
    const outM = new Map(), out = (x, y, bySea) => { const k = x + ',' + y + (bySea ? 's' : ''); if (!outM.has(k)) outM.set(k, dengOut(x, y, seed, bySea)); return outM.get(k); };
    const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const step = (t) => DB[t].walk > 0 && DB[t].kind !== 'water', dead = new Set();
    const walkOut = (gx, gy) => {   // 遁門那一格擋著，從四周八格灌水：走得到離門 GATE_OUT 格外、或碰到外海（不是大陸、不是地界的水），才算走得出去；
      //   gen-check 照同一把尺從門旁那一格量（四十格）。灌過走不出去的一片（四周是山、水）記在 dead，同一片裡換一格站也不要
      const seen = new Set([gx + ',' + gy]), q = [];
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const k = (gx + i) + ',' + (gy + j); if (dead.has(k)) return false; seen.add(k); q.push([gx + i, gy + j]); }
      for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (seen.has(k)) continue; seen.add(k); const t = nat(nx, ny); if (DB[t].kind === 'water' && !contLand(nx, ny, seed) && !zoneAt(nx, ny, seed)) return true; if (!step(t)) continue; if (Math.hypot(nx - gx, ny - gy) >= GATE_OUT) return true; q.push([nx, ny]); } }
      for (const k of seen) dead.add(k);
      return false;
    };
    const skip = { site: 0, far: 0 };
    // 三、陸上：一個地域一棵
    for (let cj = -ISLE_N; cj < ISLE_N; cj++) for (let ci = -ISLE_N; ci < ISLE_N; ci++) {
      const st = siteAt(ci, cj, seed); if (!st.onLand) continue;
      if (gates.some(g => g.type === 'land' && !g.home && regionAt(g.x, g.y, seed).id === st.id && (!g.ring || walkOut(g.x, g.y)))) continue;   // 地界外那一圈落在這個地域的陸上、走得出去，就算這個地域的那一棵
      const well = st.kind === '漠' || st.kind === '雪' ? isleWell(st, seed) : null, dl = dengOf(st, seed), a0 = U.rand2(ci, cj, seed + 2031) * Math.PI * 2;
      const fit = (x, y) => {   // 這一格立得下遁門嗎
        if (edge(x, y) || nearRing(x, y) || regionAt(x, y, seed).id !== st.id || !contLand(x, y, seed) || zoneAt(x, y, seed)) return false;
        if (well && Math.hypot(x - well.x, y - well.y) < GATE_WELL) return false;
        if (dl && Math.hypot(x - dl.x, y - dl.y) < DENG_R + DENG_SHADE + 2) return false;
        for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (!walk(x + k, y + j)) return false;
        return walkOut(x, y);
      };
      let spot = null;
      for (const r of GATE_SITE_RINGS) {
        for (let i = 0; i < (r ? GATE_SITE_ANGLES : 1) && !spot; i++) {
          const a = a0 + i * Math.PI * 2 / GATE_SITE_ANGLES, x = Math.round(st.cx + Math.cos(a) * r), y = Math.round(st.cy + Math.sin(a) * r);
          if (fit(x, y)) spot = [x, y];
        }
        if (spot) break;
      }
      if (!spot) {   // 那幾圈稀疏的點都不行（地域小、碎，或陸地多半圍在山裡）：照離中心的遠近一格一格找，到 GATE_SITE_FAR 格（八十個種子裡兩三處）
        const tried = new Set(); skip.far++;
        for (let r = 1; r <= GATE_SITE_FAR && !spot; r++) {
          const n = Math.ceil(Math.PI * 2 * r);
          for (let i = 0; i < n && !spot; i++) { const a = a0 + i * Math.PI * 2 / n, x = Math.round(st.cx + Math.cos(a) * r), y = Math.round(st.cy + Math.sin(a) * r), k = x + ',' + y; if (tried.has(k)) continue; tried.add(k); if (fit(x, y)) spot = [x, y]; }
        }
      }
      if (!spot) { skip.site++; continue; }
      const m = massAt(spot[0], spot[1], seed);
      gates.push({ x: spot[0], y: spot[1], type: 'land', mass: bigMass(m) ? m.id : null, ring: null, site: st.id });
    }
    // 四、海津：大陸塊的岸邊
    const cand = []; let maxA = MASS_MIN + 1;
    for (const m of M.list) if (bigMass(m)) maxA = Math.max(maxA, m.area);
    const isLab = (i, j) => i >= 0 && j >= 0 && i < W && j < W && !!M.lab[j * W + i];
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const l = M.lab[j * W + i]; if (!l) continue; const m = M.list[l - 1]; if (!bigMass(m)) continue;
      if (isLab(i + 1, j) && isLab(i - 1, j) && isLab(i, j + 1) && isLab(i, j - 1)) continue;   // 不在岸邊
      let sea = 0, n = 0; for (let dj = -GATE_SHORE_OPEN; dj <= GATE_SHORE_OPEN; dj++) for (let di = -GATE_SHORE_OPEN; di <= GATE_SHORE_OPEN; di++) { n++; if (!isLab(i + di, j + dj)) sea++; }
      const x = (M.n0 + i) * C + C / 2, y = (M.n0 + j) * C + C / 2;
      cand.push({ x, y, m, sc: sea / n + 0.3 * Math.log(m.area / MASS_MIN) / Math.log(maxA / MASS_MIN) + U.rand2(i, j, seed + 2033) * 0.05 });
    }
    cand.sort((a, b) => b.sc - a.sc);
    const shoreSpot = (c) => {   // 粗格中心附近：站的那一格、面向、津（站的那一格旁邊）；三乘三裡淼多的、離中心近的先，從站的那一格往內陸走得出去的才要
      const got = [];
      for (let dy = -GATE_SHORE_R; dy <= GATE_SHORE_R; dy++) for (let dx = -GATE_SHORE_R; dx <= GATE_SHORE_R; dx++) {
        const sx = c.x + dx, sy = c.y + dy; if (!walk(sx, sy) || nat(sx, sy) === '灘' || massAt(sx, sy, seed) !== c.m) continue;
        for (const [fx, fy] of D4) {
          if (!seaT(sx + fx, sy + fy)) continue;
          let deep = 0, ok = true;
          for (let j = -1; j <= 1 && ok; j++) for (let i = -1; i <= 1 && ok; i++) { const x = sx + 2 * fx + i, y = sy + 2 * fy + j; if (!seaT(x, y)) ok = false; else if (nat(x, y) === '淼') deep++; }
          if (!ok || !walk(sx - fx, sy - fy)) continue;
          for (const sd of [1, -1]) { const tx = sx + sd * fy, ty = sy + sd * fx; if (walk(tx, ty) && nat(tx, ty) !== '灘') got.push({ tx, ty, sx, sy, fx, fy, sc: deep * 100 - Math.abs(dx) - Math.abs(dy) }); }
        }
      }
      got.sort((a, b) => b.sc - a.sc);
      return got.find(o => out(o.sx - o.fx, o.sy - o.fy, false)) || null;
    };
    let shore = 0;
    for (const c of cand) {
      if (shore >= GATE_SHORE_MAX) break;
      if (edge(c.x, c.y) || nearRing(c.x, c.y)) continue;
      const far = (x, y) => gates.every(g => Math.hypot(g.x - x, g.y - y) >= (g.type === 'shore' ? GATE_SEA_MIN : GATE_SHORE_GAP));
      if (!far(c.x, c.y)) continue;
      const sp = shoreSpot(c); if (!sp || !far(sp.tx, sp.ty) || edge(sp.tx, sp.ty) || nearRing(sp.tx, sp.ty) || zoneAt(sp.tx, sp.ty, seed)) continue;
      const rg = regionAt(sp.sx, sp.sy, seed), well = rg.kind === '漠' || rg.kind === '雪' ? isleWell(rg, seed) : null;
      if ((well && Math.hypot(sp.tx - well.x, sp.ty - well.y) < GATE_WELL) || dengAt(sp.tx, sp.ty, seed) || dengAt(sp.sx, sp.sy, seed)) continue;
      gates.push({ x: sp.tx, y: sp.ty, type: 'shore', mass: c.m.id, ring: null, stand: [sp.sx, sp.sy], face: [sp.fx, sp.fy] }); shore++;
    }
    const tiles = new Map(), third = WORLD_R / 3;
    gates.forEach((g, i) => {
      g.id = 'n' + i;
      if (g.type === 'land') { g.glyph = g.ring ? (GATE_EAST.indexOf(g.ring) >= 0 ? '桑' : GATE_WEST.indexOf(g.ring) >= 0 ? '若' : '建') : g.home ? '建' : g.x > third ? '桑' : g.x < -third ? '若' : '建'; tiles.set(g.x + ',' + g.y, g.glyph); }
      else { g.glyph = '津'; if (g.type === 'shore') tiles.set(g.x + ',' + g.y, '津'); }
    });
    return { list: gates, tiles, skip };
  }
  // ---------- v0.9.204 字民的村變三座（使用者定 2026-12-08「一種三個」「字民村的生成地界範圍可以廣一些 到其他島上」，docs/DAILY.md〈二百八十〉） ----------
  //   本島那座照舊（placePlan 的 cun）；外面兩座（CUN_OUT）照種子挑在紙上別的陸地（不是本島、不是地界），一近一遠、方向錯開：
  //   近的那座離原點 CUN_NEAR（紙半寬的兩成五到五成），遠的那座 CUN_FAR（五成到八成五）；兩座的方向至少差 CUN_APART（九十度），能在不同塊陸地就不同塊。
  //   候選：中心在陸上的地域（第三版起，大陸塊上、不是本島與地界那塊），照陸塊大小（大的先）、再照種子的次序；從地域中心往外一圈一圈（GATE_SITE_RINGS × GATE_SITE_ANGLES）
  //   找第一個放得下七乘七連外圍 CUN_PAD 格的地方：整片都是大陸上走得上去的地（不是水、山、沼、溫泉，也不是物與地標，所以壓不到遁門），
  //   不在本島方框旁（CUN_HOME）、離地界（連戰場）與外一圈 CUN_ZONE 格以上、離遁門 CUN_GATE、離綠洲溫泉 CUN_WELL、離鄧林 CUN_DENG 格以上，從村心走得出去（dengOut，碰到外海也算）。
  //   照順序一個一個看、挑定了就停，不必把整張紙算完。ok(c)：舊存檔另外篩（game.js 的 cunSetup：整片沒看過、沒改過）；新局不篩、取前兩個（照種子固定）。試玩（第六版）與第一、二版沒有。
  const CUN_SLACK = 140, CUN_OUT_R = 30, CUN_OUT = 2, CUN_FOOT = 7, CUN_PAD = 2, CUN_NEAR = [0.25, 0.5], CUN_FAR = [0.5, 0.85], CUN_APART = Math.PI / 2, CUN_ZONE = 30, CUN_GATE = 16, CUN_WELL = 18, CUN_DENG = 12, CUN_HOME = 40;
  const cunOrderCache = {}, cunPairCache = {}, cunMemo = {}, cunDead = {};
  function cunOrder(seed) {   // 候選的地域：照陸塊大小、種子排好（位置還沒找；o.spot 找過才記）
    if (cunOrderCache[seed]) return cunOrderCache[seed];
    const out = [];
    for (let cj = -ISLE_N; cj < ISLE_N; cj++) for (let ci = -ISLE_N; ci < ISLE_N; ci++) {
      const st = siteAt(ci, cj, seed); if (!st.onLand || Math.max(Math.abs(st.cx), Math.abs(st.cy)) <= HOME_BOX + CUN_HOME) continue;
      const m = massAt(st.cx, st.cy, seed); if (!m || m.home || m.zone || m.area < MASS_MIN) continue;
      out.push({ st, m, d: Math.hypot(st.cx, st.cy), a: Math.atan2(st.cy, st.cx), rank: U.rand2(ci, cj, seed + 2049) });
    }
    return (cunOrderCache[seed] = out.sort((a, b) => b.m.area - a.m.area || a.rank - b.rank));
  }
  function cunOut(cx, cy, seed) {   // 同 dengOut（碰到外海也算走得出去），只是灌到 CUN_OUT_R 格（村本身九乘九都走得上去，三十格外走得到就不是困在山裡）；走不出去的那一片記著（cunDead），同一片裡換一格就不再灌（保守：寧可不要）
    const dead = cunDead[seed] || (cunDead[seed] = new Set()), k0 = cx + ',' + cy; if (dead.has(k0)) return false;
    const seen = new Set([k0]), q = [[cx, cy]];
    const wk = (x, y) => { if (!contLand(x, y, seed) || zoneAt(x, y, seed)) return false; const d = DB[contTile(x, y, seed, true)]; return !!d && d.walk > 0 && d.kind !== 'water'; };
    for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (seen.has(k)) continue; seen.add(k); if (dead.has(k)) { for (const s of seen) dead.add(s); return false; } if (!contLand(nx, ny, seed) && !zoneAt(nx, ny, seed)) return true; if (!wk(nx, ny)) continue; if (Math.hypot(nx - cx, ny - cy) >= CUN_OUT_R) return true; q.push([nx, ny]); } }
    for (const s of seen) dead.add(s);
    return false;
  }
  function cunFit(o, seed) {   // 這個地域裡放得下一座村的地方：{ x, y（七乘七的左上角）, cx, cy（井）, mass, d（離原點）, a（方向） }；放不下 null
    if (o.spot !== undefined) return o.spot;
    const st = o.st, memo = cunMemo[seed] || (cunMemo[seed] = new Map());
    const nat = (x, y) => { const k = (x + 4096) * 8192 + y + 4096; let t = memo.get(k); if (t === undefined) { t = natTile(x, y, seed); memo.set(k, t); } return t; };
    const walk = (x, y) => { if (!contLand(x, y, seed) || zoneAt(x, y, seed)) return false; const t = nat(x, y), d = DB[t]; return !!d && d.walk > 0 && d.kind !== 'water' && d.kind !== 'object' && d.kind !== 'place' && !d.bog && !d.spring; };
    const Z = zones(seed), gates = gateNet(seed).list, well = st.kind === '漠' || st.kind === '雪' ? isleWell(st, seed) : null, dl = dengOf(st, seed);
    const fit = (px, py) => {   // (px, py) 是井
      if (Math.max(Math.abs(px), Math.abs(py)) <= HOME_BOX + CUN_HOME) return false;
      if (regionAt(px, py, seed).id !== st.id) return false;
      for (const z of Z) if (Math.hypot(px - z.x, py - z.y) <= zoneTerr(z) + GATE_RING + CUN_ZONE) return false;
      for (const g of gates) if (Math.hypot(px - g.x, py - g.y) <= CUN_GATE) return false;
      if (well && Math.hypot(px - well.x, py - well.y) <= CUN_WELL) return false;
      if (dl && Math.hypot(px - dl.x, py - dl.y) <= CUN_DENG + DENG_R) return false;
      const h = (CUN_FOOT >> 1) + CUN_PAD;
      for (let j = -h; j <= h; j++) for (let i = -h; i <= h; i++) if (!walk(px + i, py + j)) return false;
      return cunOut(px, py, seed);
    };
    const a0 = U.rand2(st.ci, st.cj, seed + 2053) * Math.PI * 2;
    let spot = null;
    for (const r of GATE_SITE_RINGS) {
      for (let i = 0; i < (r ? GATE_SITE_ANGLES : 1) && !spot; i++) { const a = a0 + i * Math.PI * 2 / GATE_SITE_ANGLES, x = Math.round(st.cx + Math.cos(a) * r), y = Math.round(st.cy + Math.sin(a) * r); if (fit(x, y)) spot = [x, y]; }
      if (spot) break;
    }
    o.spot = spot ? { x: spot[0] - (CUN_FOOT >> 1), y: spot[1] - (CUN_FOOT >> 1), cx: spot[0], cy: spot[1], mass: o.m.id, site: st.id, d: Math.hypot(spot[0], spot[1]), a: Math.atan2(spot[1], spot[0]) } : null;
    return o.spot;
  }
  function cunPair(seed, ok) {   // 外面兩座村：[近, 遠]（挑不到的是 null）
    if (GEN < 3 || GEN === 6) return [];
    if (!ok && cunPairCache[seed]) return cunPairCache[seed];
    const R = WORLD_R, order = cunOrder(seed);
    const inBand = (c, b) => c.d >= b[0] * R && c.d <= b[1] * R;
    const apart = (a, b) => { let d = Math.abs(a.a - b.a); if (d > Math.PI) d = Math.PI * 2 - d; return d; };
    const pick = (band, first, minA, other) => {
      for (const o of order) {
        if (band && (o.d < band[0] * R - CUN_SLACK || o.d > band[1] * R + CUN_SLACK)) continue;   // 地域中心離這一圈太遠的不必找位置（找位置要灌水，慢）
        if (first && ((other && o.m.id === first.mass) || apart(o, first) < minA - 0.35)) continue;   // 同一塊陸地、方向差太少的地域也先略過
        const c = cunFit(o, seed); if (!c || (band && !inBand(c, band)) || (ok && !ok(c))) continue;
        if (first && (c === first || apart(c, first) < minA || (other && c.mass === first.mass))) continue;
        return c;
      }
      return null;
    };
    const near = pick(CUN_NEAR) || pick(CUN_FAR) || pick(null);
    const far = !near ? null : pick(CUN_FAR, near, CUN_APART, true) || pick(CUN_FAR, near, CUN_APART) || pick(null, near, CUN_APART) || pick(null, near, Math.PI / 3) || pick(null, near, 0);
    const out = [near, far];
    if (!ok) cunPairCache[seed] = out;
    return out;
  }
  const CUN_DIRS = [['東', 'East', '東'], ['東南', 'Southeast', '南東'], ['南', 'South', '南'], ['西南', 'Southwest', '南西'], ['西', 'West', '西'], ['西北', 'Northwest', '北西'], ['北', 'North', '北'], ['東北', 'Northeast', '北東']];
  function cunName(cx, cy, taken) {   // 外面的村照它在原點的哪一方叫「東村」「西南村」……；撞名的叫「東外村」（taken：已經用掉的名字）
    const i = ((Math.round(Math.atan2(cy, cx) / (Math.PI / 4)) % 8) + 8) % 8, [zh, en, ja] = CUN_DIRS[i];
    if (taken && taken.indexOf(zh + '村') >= 0) return { name: zh + '外村', en: 'Outer ' + en + ' Village', ja: ja + '外村' };
    return { name: zh + '村', en: en + ' Village', ja: ja + '村' };
  }
  // ---------- 地名池（v0.8.28 使用者定：不讓玩家自己打字，免得有敏感詞；系統給地名讓玩家挑） ----------
  // v0.8.29 使用者定：選擇多一些、少用字頭配字尾的搭配（太像）——改成古籍裡的地名。
  // v0.8.30 使用者定：不要現實的地名（現在還在用的山名、城縣區名、湖海河名，像太華山、王屋山、崑崙、蓬萊、合浦、雲夢都拿掉），陸上海上分開建庫：
  //   陸上的傳送點取《山海經》五藏山經裡只見於典籍的山名（去掉「之」）與大荒經、《楚辭》的丘野圃澤；海上的取歸墟、湯谷、虞淵、北冥、
  //   天漢這類神話裡的海、淵、谷與天河；陸塊取《海內十洲記》的十洲三島（玄洲是玄武的地界，不放）、《列子》五山、《淮南子》九州、《山海經》海外諸國。
  //   每張紙照種子打亂次序；用過、跟地界地域外島本島原點孤嶼同名的不出。八十個種子量過：陸上傳送點最多 46、海上 26、要取名的陸塊 32，
  //   三池（189、46、57）都多出十二個以上；萬一不夠才拿字頭配字尾補（NAME_HEAD／NAME_TAIL）。
  const NAME_LIST = {
    land: ['招搖山', '堂庭山', '杻陽山', '亶爰山', '箕尾山', '堯光山', '天虞山', '令丘山', '南禺山', '洵山', '柢山', '柜山', '長右山', '瞿父山', '區吳山', '鹿吳山', '漆吳山', '禱過山', '發爽山', '陽夾山', '灌湘山', '侖者山', '禺稿山', '錢來山', '松果山', '符禺山', '皋塗山', '女床山', '鹿臺山', '鳥危山', '薰吳山', '崇吾山', '泰器山', '槐江山', '樂游山', '長留山', '章莪山', '翼望山', '大時山', '數歷山', '小次山', '大次山', '眾獸山', '皇人山', '中皇山', '西皇山', '泰冒山', '嬴母山', '符惕山', '單狐山', '求如山', '譙明山', '涿光山', '丹熏山', '邊春山', '蔓聯山', '灌題山', '大咸山', '少咸山', '渾夕山', '諸餘山', '鉤吾山', '梁渠山', '馬成山', '虢山', '石者山', '單張山', '潘侯山', '小咸山', '北單山', '羆差山', '北鮮山', '爾是山', '敦頭山', '北囂山', '姑灌山', '湖灌山', '龍侯山', '賁聞山', '蟲尾山', '彭毗山', '小侯山', '泰頭山', '謁戾山', '沮洳山', '神囷山', '高是山', '番條山', '姑兒山', '空桑山', '曹夕山', '嶧皋山', '餘峨山', '杜父山', '鳧麗山', '跂踵山', '東始山', '子桐山', '栒狀山', '高氏山', '盧其山', '姑逢山', '諸鉤山', '中父山', '胡射山', '踇隅山', '無皋山', '北號山', '女烝山', '甘棗山', '歷兒山', '吳林山', '鼓鐙山', '昆吾山', '獨蘇山', '敖岸山', '宜蘇山', '平逢山', '瞻諸山', '陽華山', '休與山', '鼓鍾山', '姑媱山', '放皋山', '師每山', '琴鼓山', '勇石山', '瑤碧山', '支離山', '樂馬山', '倚帝山', '夫夫山', '江浮山', '真陵山', '榮余山', '蔥聾山', '脫扈山', '泰威山', '橿谷山', '煇諸山', '發視山', '蔓渠山', '扶豬山', '釐山', '白邊山', '讙舉山', '縞羝山', '婁涿山', '橐山', '常烝山', '大苦山', '半石山', '嬰梁山', '少陘山', '驕山', '宜諸山', '大堯山', '彘山', '仁舉山', '隅陽山', '風雨山', '賈超山', '繁繢山', '又原山', '帝囷山', '免床山', '堇理山', '即谷山', '高前山', '嬰侯山', '虎首山', '大孰山', '鯢山', '聲匈山', '踵臼山', '歷石山', '丑陽山', '篇遇山', '陽帝山', '即公山', '都廣野', '諸夭野', '歐絲野', '懸圃', '閬風', '群玉山', '范林', '稷澤', '衛丘'],
    sea: ['歸墟', '湯谷', '暘谷', '蒙谷', '昧谷', '虞淵', '蒙汜', '咸池', '甘淵', '大壑', '尾閭', '沃焦', '北冥', '南冥', '東溟', '裨海', '大瀛', '瀛海', '銀潢', '天漢', '河漢', '星漢', '雲漢', '天潢', '天淵', '九淵', '珠淵', '重淵', '驪龍淵', '鼇背', '鮫室', '貝闕', '朱宮', '龍堂', '海市', '鯨波', '碧海', '溟渤', '滄溟', '冥海', '玄冥', '洞冥', '流波', '度朔', '溟涬', '鴻濛'],
    mass: ['祖洲', '瀛洲', '炎洲', '元洲', '流洲', '生洲', '鳳麟洲', '聚窟洲', '方丈', '蓬丘', '岱輿', '員嶠', '方壺', '蓬壺', '方諸', '員丘', '滄海島', '次州', '弇州', '薄州', '陽州', '終北', '列姑射', '君子國', '白民國', '黑齒國', '玄股國', '毛民國', '勞民國', '羽民國', '讙頭國', '厭火國', '三身國', '一臂國', '奇肱國', '長股國', '深目國', '聶耳國', '周饒國', '長臂國', '交脛國', '歧舌國', '三首國', '女子國', '丈夫國', '軒轅國', '沃民國', '柔利國', '一目國', '無腸國', '大人國', '結匈國', '貫匈國', '壽麻國', '淑士國', '中容國', '季釐國'] };
  const NAME_HEAD = ['丹', '青', '蒼', '翠', '素', '赤', '白', '金', '玉', '雲', '霞', '風', '霜', '月', '星', '朝', '暮', '松', '柏', '桂', '蘭', '竹', '梅', '桃', '柳', '杏', '鶴', '鹿', '鷺', '燕', '石', '泉', '溪', '長', '遠', '幽', '寒', '清', '碧', '靈', '棲', '落', '孤', '雙', '九', '千', '古'];
  const NAME_TAIL = { land: ['山', '嶺', '峰', '岡', '丘', '原', '谷', '坡', '臺', '林', '野', '陵', '崖', '麓', '坪', '岩', '嶂', '坂'], sea: ['灣', '渚', '浦', '津', '汀', '渡', '澳', '磯', '淵', '潭', '洋', '汐', '溟', '礁', '灘'], mass: ['洲', '島', '嶼'] };
  // 古籍地名的英文（v0.9.85 使用者定：Buzhou Mountain (不周山, …)）：〔英文名, 一句說明〕；字頭字尾拼的照 HEAD_EN＋TAIL_EN；en.js 的 placeEn()／EN.full() 用
  // 古籍地名的英文（v0.9.85）：〔英文名, 一句說明〕。英文名照漢語拼音（不標聲調、一個名字的音節連寫），山谷淵海洲島國照意思譯；
  // 有通行譯法的描述性名字直接譯（君子國 Land of Gentlemen、北冥 the Northern Darkness）。說明照出處寫，拿不準的只寫出自哪一經。
  const NAME_EN = {
    // —— 陸上：《山海經》五藏山經（南、西、北、東、中）與大荒經、《楚辭》的丘野圃澤
    '招搖山': ['Zhaoyao Mountain', 'first of the Southern Mountains, by the Western Sea; its zhuyu herb banishes hunger'],
    '堂庭山': ['Tangting Mountain', 'a Southern Mountain of white apes, rock crystal and yellow gold'],
    '杻陽山': ['Niuyang Mountain', 'home of the lushu, a singing horse striped like a tiger'],
    '亶爰山': ['Danyuan Mountain', 'too steep to climb; its maned beast, the lei, is both male and female'],
    '箕尾山': ['Jiwei Mountain', 'last of the first Southern range, its tail crouching in the Eastern Sea'],
    '堯光山': ['Yaoguang Mountain', 'home of the huahuai, a boar-maned man-beast whose coming brings forced labour'],
    '天虞山': ['Tianyu Mountain', 'head of the third Southern range; water below, and no way up'],
    '令丘山': ['Lingqiu Mountain', 'bare and full of fire; its four-eyed yong bird heralds great drought'],
    '南禺山': ['Nanyu Mountain', 'last of the Southern Mountains; phoenixes and yuanchu birds dwell here'],
    '洵山': ['Xun Mountain', 'home of the huan, a mouthless sheep that cannot be killed'],
    '柢山': ['Di Mountain', 'home of the Lu fish: ox-shaped, snake-tailed, winged, dying each winter'],
    '柜山': ['Ju Mountain', 'head of the second Southern range; its owl-like zhu bird has human hands'],
    '長右山': ['Changyou Mountain', 'home of a four-eared ape named for the mountain, an omen of floods'],
    '瞿父山': ['Qufu Mountain', 'a bare Southern Mountain rich in gold and jade'],
    '區吳山': ['Quwu Mountain', 'a bare, sandy mountain in the Classic of the Southern Mountains'],
    '鹿吳山': ['Luwu Mountain', 'where the horned Gudiao, crying like an infant, eats people'],
    '漆吳山': ['Qiwu Mountain', 'last of the second Southern range, facing the Eastern Sea where the sun rests'],
    '禱過山': ['Daoguo Mountain', 'rhinoceros and elephants below; the three-legged, human-faced quru bird above'],
    '發爽山': ['Fashuang Mountain', 'a bare Southern Mountain full of streams and white apes'],
    '陽夾山': ['Yangjia Mountain', 'a bare, well-watered mountain in the Classic of the Southern Mountains'],
    '灌湘山': ['Guanxiang Mountain', 'wooded but grassless, with strange birds and no beasts'],
    '侖者山': ['Lunzhe Mountain', 'its baigao tree yields sap sweet as syrup that ends hunger and weariness'],
    '禺稿山': ['Yugao Mountain', 'a mountain of strange beasts and great snakes'],
    '錢來山': ['Qianlai Mountain', 'first of the Western Mountains; the fat of its horse-tailed sheep heals chapped skin'],
    '松果山': ['Songguo Mountain', 'its stream holds copper; the black, red-footed tongqu bird lives here'],
    '符禺山': ['Fuyu Mountain', 'copper on its south face, iron on its north; its min bird wards off fire'],
    '皋塗山': ['Gaotu Mountain', 'home of the juru, a four-horned deer with horse hooves and human hands'],
    '女床山': ['Nüchuang Mountain', 'home of the luan bird, whose appearance brings peace to the world'],
    '鹿臺山': ['Lutai Mountain', 'its human-faced fuxi bird cries its own name and is an omen of war'],
    '鳥危山': ['Niaowei Mountain', 'chime stones on its south slope, sandalwood and paper mulberry on its north'],
    '薰吳山': ['Xunwu Mountain', 'a bare Western Mountain rich in gold and jade'],
    '崇吾山': ['Chongwu Mountain', 'its one-winged, one-eyed manman birds fly only in pairs and foretell floods'],
    '泰器山': ['Taiqi Mountain', 'source of the Guan River, where the flying Wenyao fish swim'],
    '槐江山': ['Huaijiang Mountain', 'the level garden of the Lord on High, kept by the spirit Yingzhao'],
    '樂游山': ['Leyou Mountain', 'its Tao River runs west to Ji Marsh and is rich in white jade'],
    '長留山': ['Changliu Mountain', 'home of Shaohao, the White Lord, who governs the light of the setting sun'],
    '章莪山': ['Zhang’e Mountain', 'home of the one-legged Bifang bird, which brings strange fires'],
    '翼望山': ['Yiwang Mountain', 'home of the one-eyed, three-tailed huan that mimics a hundred voices'],
    '大時山': ['Dashi Mountain', 'a mountain in the Classic of the Western Mountains'],
    '數歷山': ['Shuli Mountain', 'gold above, silver below, and parrots in its trees'],
    '小次山': ['Xiaoci Mountain', 'its white-headed, red-footed zhuyan ape is an omen of great war'],
    '大次山': ['Daci Mountain', 'a mountain in the Classic of the Western Mountains'],
    '眾獸山': ['Zhongshou Mountain', 'a Western Mountain whose name means “a multitude of beasts”'],
    '皇人山': ['Huangren Mountain', 'a mountain in the Classic of the Western Mountains'],
    '中皇山': ['Zhonghuang Mountain', 'a mountain in the Classic of the Western Mountains'],
    '西皇山': ['Xihuang Mountain', 'a mountain in the Classic of the Western Mountains'],
    '泰冒山': ['Taimao Mountain', 'a mountain in the Classic of the Western Mountains'],
    '嬴母山': ['Yingmu Mountain', 'ruled by the spirit Changcheng, shaped like a man with a leopard’s tail'],
    '符惕山': ['Futi Mountain', 'home of the spirit Jiangyi; strange rains, wind and cloud rise here'],
    '單狐山': ['Danhu Mountain', 'first of the Northern Mountains in the Shanhaijing'],
    '求如山': ['Qiuru Mountain', 'its river holds water-horses with striped forelegs and ox tails'],
    '譙明山': ['Qiaoming Mountain', 'source of the Qiao River, home of the Heluo fish: one head, ten bodies'],
    '涿光山': ['Zhuoguang Mountain', 'source of the Xiao River, where the ten-winged Xixi fish wards off fire'],
    '丹熏山': ['Danxun Mountain', 'home of the ershu, a rabbit-headed rat that flies on its tail'],
    '邊春山': ['Bianchun Mountain', 'its striped ape, the you’e, laughs, and lies down at the sight of people'],
    '蔓聯山': ['Manlian Mountain', 'home of the zuzi, a maned ape that cries out on seeing people'],
    '灌題山': ['Guanti Mountain', 'drifting sands below; its human-faced songsi bird leaps when it sees people'],
    '大咸山': ['Daxian Mountain', 'square and unclimbable; the bristled Long Snake lives here'],
    '少咸山': ['Shaoxian Mountain', 'home of the yayu, a red, human-faced ox that eats people'],
    '渾夕山': ['Hunxi Mountain', 'home of Feiyi, a snake with one head and two bodies that heralds drought'],
    '諸餘山': ['Zhuyu Mountain', 'a mountain in the Classic of the Northern Mountains'],
    '鉤吾山': ['Gouwu Mountain', 'home of the paoxiao, a man-eater with eyes beneath its armpits'],
    '梁渠山': ['Liangqu Mountain', 'a mountain in the Classic of the Northern Mountains'],
    '馬成山': ['Macheng Mountain', 'home of the tianma, a black-headed white dog that flies'],
    '虢山': ['Guo Mountain', 'camels roam here; its yu bird is a rat with a bird’s wings'],
    '石者山': ['Shizhe Mountain', 'home of the mengji, a white leopard-like beast that loves to lie hidden'],
    '單張山': ['Danzhang Mountain', 'its one-eyed zhujian walks with its own long tail in its mouth'],
    '潘侯山': ['Panhou Mountain', 'home of the maoniu, an ox with hair growing on its joints'],
    '小咸山': ['Xiaoxian Mountain', 'a bare Northern Mountain where snow lies winter and summer'],
    '北單山': ['Beidan Mountain', 'a bare Northern Mountain where wild onions and chives grow'],
    '羆差山': ['Picha Mountain', 'a bare Northern Mountain full of horses'],
    '北鮮山': ['Beixian Mountain', 'a Northern Mountain full of horses, source of the Xian River'],
    '爾是山': ['Ershi Mountain', 'a Northern Mountain with no grass, no trees and no water'],
    '敦頭山': ['Duntou Mountain', 'its river holds one-horned white horses with ox tails'],
    '北囂山': ['Beixiao Mountain', 'home of a human-faced, crow-like bird that flies by night and hides by day'],
    '姑灌山': ['Guguan Mountain', 'a bare Northern Mountain with snow in winter and summer alike'],
    '湖灌山': ['Huguan Mountain', 'a mountain in the Classic of the Northern Mountains'],
    '龍侯山': ['Longhou Mountain', 'its river holds four-legged “human fish” that cry like infants'],
    '賁聞山': ['Benwen Mountain', 'a mountain in the Classic of the Northern Mountains'],
    '蟲尾山': ['Chongwei Mountain', 'a mountain in the Classic of the Northern Mountains'],
    '彭毗山': ['Pengpi Mountain', 'a mountain in the Classic of the Northern Mountains'],
    '小侯山': ['Xiaohou Mountain', 'a mountain in the Classic of the Northern Mountains'],
    '泰頭山': ['Taitou Mountain', 'a mountain in the Classic of the Northern Mountains'],
    '謁戾山': ['Yeli Mountain', 'a mountain in the Classic of the Northern Mountains'],
    '沮洳山': ['Juru Mountain', 'a Northern Mountain whose name means “boggy ground”'],
    '神囷山': ['Shenqun Mountain', 'a Northern Mountain whose name means “the gods’ granary”'],
    '高是山': ['Gaoshi Mountain', 'a mountain in the Classic of the Northern Mountains'],
    '番條山': ['Fantiao Mountain', 'a mountain in the Classic of the Eastern Mountains'],
    '姑兒山': ['Gu’er Mountain', 'a mountain in the Classic of the Eastern Mountains'],
    '空桑山': ['Kongsang Mountain', 'head of the second Eastern range; its tiger-striped lingling foretells floods'],
    '曹夕山': ['Caoxi Mountain', 'a mountain in the Classic of the Eastern Mountains'],
    '嶧皋山': ['Yigao Mountain', 'its river teems with clams and pen shells'],
    '餘峨山': ['Yu’e Mountain', 'home of the qiuyu, a beaked hare that plays dead and brings locusts'],
    '杜父山': ['Dufu Mountain', 'a bare, well-watered mountain in the Classic of the Eastern Mountains'],
    '鳧麗山': ['Fuli Mountain', 'home of the longzhi, a nine-headed, nine-tailed fox that eats people'],
    '跂踵山': ['Qizhong Mountain', 'home of great snakes; a welling lake on it teems with sea turtles'],
    '東始山': ['Dongshi Mountain', 'its qi tree bleeds sap like blood and can be used to tame horses'],
    '子桐山': ['Zitong Mountain', 'its river holds winged, glowing fish that herald great drought'],
    '栒狀山': ['Xunzhuang Mountain', 'home of the congcong, a six-legged dog'],
    '高氏山': ['Gao Clan Mountain', 'jade above and stone needles for acupuncture below'],
    '盧其山': ['Luqi Mountain', 'a mountain in the Classic of the Eastern Mountains'],
    '姑逢山': ['Gufeng Mountain', 'home of the bibi, a winged fox whose appearance means drought'],
    '諸鉤山': ['Zhugou Mountain', 'a mountain in the Classic of the Eastern Mountains'],
    '中父山': ['Zhongfu Mountain', 'a mountain in the Classic of the Eastern Mountains'],
    '胡射山': ['Hushe Mountain', 'a mountain in the Classic of the Eastern Mountains'],
    '踇隅山': ['Muyu Mountain', 'home of the jingjing, a horse-tailed ox that cries its own name'],
    '無皋山': ['Wugao Mountain', 'last of the third Eastern range; windswept, it looks east to the Fusang tree'],
    '北號山': ['Beihao Mountain', 'head of the fourth Eastern range, on the Northern Sea; its wolf-like beast and its bird both eat people'],
    '女烝山': ['Nüzheng Mountain', 'its one-eyed bo fish is an omen of great drought'],
    '甘棗山': ['Ganzao Mountain', 'first of the Central Mountains; its tuo herb cures dim sight'],
    '歷兒山': ['Li’er Mountain', 'its square-stemmed li tree bears fruit that keeps you from forgetting'],
    '吳林山': ['Wulin Mountain', 'a mountain in the Classic of the Central Mountains'],
    '鼓鐙山': ['Gudeng Mountain', 'rich in red copper; its rongcao herb cures palsy'],
    '昆吾山': ['Kunwu Mountain', 'rich in red copper; a horned boar, the longchi, lives here'],
    '獨蘇山': ['Dusu Mountain', 'a Central Mountain with no grass or trees but plenty of water'],
    '敖岸山': ['Ao’an Mountain', 'home of the spirit Xunchi; its four-horned white deer foretells floods'],
    '宜蘇山': ['Yisu Mountain', 'a mountain in the Classic of the Central Mountains'],
    '平逢山': ['Pingfeng Mountain', 'home of Jiaochong, the two-headed god of stinging insects and bees'],
    '瞻諸山': ['Zhanzhu Mountain', 'a mountain in the Classic of the Central Mountains'],
    '陽華山': ['Yanghua Mountain', 'a mountain in the Classic of the Central Mountains'],
    '休與山': ['Xiuyu Mountain', 'its five-coloured stones, like quail eggs, are the god Ditai’s game pieces'],
    '鼓鍾山': ['Guzhong Mountain', 'where the god Ditai feasted the hundred spirits'],
    '姑媱山': ['Guyao Mountain', 'where the Lord’s daughter died and became the yao herb, which makes its eater charming'],
    '放皋山': ['Fanggao Mountain', 'its meng tree keeps the mind clear; the bee-like wenwen lives here'],
    '師每山': ['Shimei Mountain', 'a mountain in the Classic of the Central Mountains'],
    '琴鼓山': ['Qingu Mountain', 'a Central Mountain whose name means “zither and drum”'],
    '勇石山': ['Yongshi Mountain', 'a mountain in the Classic of the Central Mountains'],
    '瑤碧山': ['Yaobi Mountain', 'home of the zhen, a pheasant-like bird that feeds on fei bugs'],
    '支離山': ['Zhili Mountain', 'home of the yingshao, a magpie-like bird with a ladle-shaped tail'],
    '樂馬山': ['Lema Mountain', 'home of a fire-red, hedgehog-like beast that brings plague'],
    '倚帝山': ['Yidi Mountain', 'its white-eared, white-snouted juru is an omen of war'],
    '夫夫山': ['Fufu Mountain', 'home of the god Yu’er, who holds two snakes and glows in the river deeps'],
    '江浮山': ['Jiangfu Mountain', 'a mountain in the Classic of the Central Mountains'],
    '真陵山': ['Zhenling Mountain', 'a mountain in the Classic of the Central Mountains'],
    '榮余山': ['Rongyu Mountain', 'the very last of the Central Mountains, crawling with strange snakes'],
    '蔥聾山': ['Conglong Mountain', 'a Central Mountain of deep valleys and chalk of many colours'],
    '脫扈山': ['Tuohu Mountain', 'a mountain in the Classic of the Central Mountains'],
    '泰威山': ['Taiwei Mountain', 'a mountain in the Classic of the Central Mountains'],
    '橿谷山': ['Jianggu Mountain', 'a mountain in the Classic of the Central Mountains'],
    '煇諸山': ['Huizhu Mountain', 'head of the second range of the Central Mountains'],
    '發視山': ['Fashi Mountain', 'a mountain in the Classic of the Central Mountains'],
    '蔓渠山': ['Manqu Mountain', 'source of the Yi River; the human-faced, tiger-bodied mafu eats people'],
    '扶豬山': ['Fuzhu Mountain', 'a mountain in the Classic of the Central Mountains'],
    '釐山': ['Li Mountain', 'home of the xiqu, a grey ox that eats people and cries like an infant'],
    '白邊山': ['Baibian Mountain', 'a mountain in the Classic of the Central Mountains'],
    '讙舉山': ['Huanju Mountain', 'source of the Luo River in the Classic of the Central Mountains'],
    '縞羝山': ['Gaodi Mountain', 'a mountain in the Classic of the Central Mountains'],
    '婁涿山': ['Louzhuo Mountain', 'a mountain in the Classic of the Central Mountains'],
    '橐山': ['Tuo Mountain', 'a mountain in the Classic of the Central Mountains'],
    '常烝山': ['Changzheng Mountain', 'a mountain in the Classic of the Central Mountains'],
    '大苦山': ['Daku Mountain', 'its niushang herb guards against weapons; three-legged turtles swim below'],
    '半石山': ['Banshi Mountain', 'its jiarong herb, flowering without fruit, protects against thunder'],
    '嬰梁山': ['Yingliang Mountain', 'a mountain in the Classic of the Central Mountains'],
    '少陘山': ['Shaoxing Mountain', 'its gang herb, eaten, keeps one from foolishness'],
    '驕山': ['Jiao Mountain', 'home of the god Tuowei, ram-horned and tiger-clawed, glowing as he moves'],
    '宜諸山': ['Yizhu Mountain', 'a mountain in the Classic of the Central Mountains'],
    '大堯山': ['Dayao Mountain', 'a mountain in the Classic of the Central Mountains'],
    '彘山': ['Zhi Mountain', 'a Central Mountain whose name means “swine”'],
    '仁舉山': ['Renju Mountain', 'a mountain in the Classic of the Central Mountains'],
    '隅陽山': ['Yuyang Mountain', 'a mountain in the Classic of the Central Mountains'],
    '風雨山': ['Fengyu Mountain', 'a Central Mountain whose name means “wind and rain”'],
    '賈超山': ['Jiachao Mountain', 'a mountain in the Classic of the Central Mountains'],
    '繁繢山': ['Fanhui Mountain', 'a mountain in the Classic of the Central Mountains'],
    '又原山': ['Youyuan Mountain', 'a mountain in the Classic of the Central Mountains'],
    '帝囷山': ['Diqun Mountain', 'its stream rises on the summit and sinks below; humming snakes live there'],
    '免床山': ['Mianchuang Mountain', 'a mountain in the Classic of the Central Mountains'],
    '堇理山': ['Jinli Mountain', 'home of the qinggeng, a blue magpie-like bird that wards off plague'],
    '即谷山': ['Jigu Mountain', 'a mountain in the Classic of the Central Mountains'],
    '高前山': ['Gaoqian Mountain', 'its cold, clear spring is the god Ditai’s drink and eases heart pain'],
    '嬰侯山': ['Yinghou Mountain', 'a mountain in the Classic of the Central Mountains'],
    '虎首山': ['Hushou Mountain', 'a Central Mountain whose name means “tiger’s head”'],
    '大孰山': ['Dashu Mountain', 'a mountain in the Classic of the Central Mountains'],
    '鯢山': ['Ni Mountain', 'a Central Mountain named for the giant salamander'],
    '聲匈山': ['Shengxiong Mountain', 'a mountain in the Classic of the Central Mountains'],
    '踵臼山': ['Zhongjiu Mountain', 'a mountain in the Classic of the Central Mountains'],
    '歷石山': ['Lishi Mountain', 'home of the liangqu, a white-headed, tiger-clawed beast that foretells war'],
    '丑陽山': ['Chouyang Mountain', 'home of a red-footed, crow-like bird that wards off fire'],
    '篇遇山': ['Pianyu Mountain', 'head of the Dongting range, the last range of the Central Mountains'],
    '陽帝山': ['Yangdi Mountain', 'a mountain in the Classic of the Central Mountains'],
    '即公山': ['Jigong Mountain', 'home of the gui, a white, red-headed turtle-like beast that wards off fire'],
    '都廣野': ['Duguang Wilds', 'where Houji lies buried and the hundred grains grow by themselves'],
    '諸夭野': ['Zhuyao Wilds', 'where luan birds sing, phoenixes dance and people eat phoenix eggs'],
    '歐絲野': ['Ousi Wilds', 'where a woman kneels against a tree, spitting silk'],
    '懸圃': ['the Hanging Garden', 'a tier of Kunlun; whoever climbs it gains power over wind and rain'],
    '閬風': ['Langfeng', 'a peak of Kunlun, where Qu Yuan tethers his horse in the Lisao'],
    '群玉山': ['Qunyu Mountain', 'a jade mountain in the far west, visited by King Mu of Zhou'],
    '范林': ['Fan Forest', 'a forest three hundred li square, east of the Three Mulberries'],
    '稷澤': ['Ji Marsh', 'a marsh in the Western Mountains, fed by rivers rich in white jade'],
    '衛丘': ['Weiqiu', 'a hill in the Great Wilderness chapters of the Shanhaijing'],
    // —— 海上：神話裡的海、淵、谷與天河
    '歸墟': ['Guixu', 'in the Liezi, the bottomless gulf east of the Bohai where all waters drain'],
    '湯谷': ['Tang Valley', 'where the ten suns bathe beneath the Fusang tree, in the Shanhaijing'],
    '暘谷': ['Yang Valley', 'in the Book of Documents, the eastern valley where the sun rises'],
    '蒙谷': ['Meng Valley', 'in the Huainanzi, the valley the sun reaches at deep dusk'],
    '昧谷': ['Mei Valley', 'in the Book of Documents, the western valley where the sun goes down'],
    '虞淵': ['Yu Abyss', 'in the Huainanzi, the western abyss the sun enters at dusk'],
    '蒙汜': ['Meng Shore', 'in the Heavenly Questions, where the sun rests after leaving Tang Valley'],
    '咸池': ['Xian Pool', 'the pool where the sun bathes at dawn, in the Huainanzi and the Lisao'],
    '甘淵': ['Gan Abyss', 'where Xihe, mother of the ten suns, bathes her suns'],
    '大壑': ['the Great Gulf', 'the bottomless gulf beyond the Eastern Sea, where Shaohao’s kingdom lay'],
    '尾閭': ['Weilü', 'in the Zhuangzi, the outlet that drains the sea yet never empties it'],
    '沃焦': ['Wojiao', 'a fabled rock in the eastern sea that scorches away the water poured on it'],
    '北冥': ['the Northern Darkness', 'in the Zhuangzi, the northern sea where the fish Kun becomes the bird Peng'],
    '南冥': ['the Southern Darkness', 'in the Zhuangzi, the Lake of Heaven, to which the Peng flies'],
    '東溟': ['the Eastern Darkness', 'an old poetic name for the dark eastern sea'],
    '裨海': ['the Lesser Sea', 'in Zou Yan’s cosmos, the lesser sea ringing each of the nine continents'],
    '大瀛': ['the Great Ying Sea', 'Zou Yan’s great ocean around all the continents, out to the edge of heaven'],
    '瀛海': ['Ying Sea', 'an old name for the boundless ocean beyond all lands'],
    '銀潢': ['the Silver Pool', 'a poetic name for the Milky Way, the silver stream of the night'],
    '天漢': ['the Heavenly River', 'an old name for the Milky Way, the river across the night sky'],
    '河漢': ['Hehan', 'the Milky Way parting the Herd Boy and Weaver Girl in the Nineteen Old Poems'],
    '星漢': ['the Starry River', 'the Milky Way, whose stars seem to rise from the sea in Cao Cao’s poem'],
    '雲漢': ['the Cloud River', 'the Milky Way in the Classic of Poetry, shining as it wheels across heaven'],
    '天潢': ['the Heavenly Pool', 'the pools of heaven along the Milky Way, also the name of an asterism'],
    '天淵': ['the Abyss of Heaven', 'a mythic deep; the phrase pairs heaven’s height with the abyss’s depth'],
    '九淵': ['the Nine Abysses', 'in the Liezi, the nine kinds of deep water; Jia Yi’s divine dragon hides there'],
    '珠淵': ['the Pearl Abyss', 'a mythic deep named for the pearls hidden in it'],
    '重淵': ['the Layered Abyss', 'the many-layered deep of old poetry'],
    '驪龍淵': ['the Black Dragon’s Abyss', 'in the Zhuangzi, the ninefold deep where a pearl lies under the black dragon’s chin'],
    '鼇背': ['the Great Turtle’s Back', 'in the Liezi, giant turtles carry the floating isles of the immortals on their heads'],
    '鮫室': ['the Jiaoren Chamber', 'the undersea rooms of the jiaoren, who weave and weep tears of pearl'],
    '貝闕': ['the Cowrie Towers', 'in the Nine Songs, the purple-cowrie towers of the River Lord’s palace'],
    '朱宮': ['the Vermilion Palace', 'in the Nine Songs, the River Lord’s vermilion palace beneath the waves'],
    '龍堂': ['the Dragon Hall', 'in the Nine Songs, the River Lord’s hall, roofed with fish scales'],
    '海市': ['the Sea Market', 'towers and markets seen over the sea, said to be the Shen’s breath'],
    '鯨波': ['the Whale Waves', 'an old poetic name for great waves, as if tossed by whales'],
    '碧海': ['the Emerald Sea', 'in the Shizhou ji, the blue-green sea where the paired Fusang trees grow'],
    '溟渤': ['Mingbo', 'an old poetic name for the vast, dark seas'],
    '滄溟': ['Cangming', 'an old poetic name for the deep grey-green sea'],
    '冥海': ['the Dark Sea', 'in the Zhuangzi, the dark sea north of the barren lands, where the Kun swims'],
    '玄冥': ['Xuanming', 'the dark north and its water spirit, in the Huainanzi and the Zuozhuan'],
    '洞冥': ['Dongming', 'named after the Dongming ji, a Han book of marvels from far-off lands'],
    '流波': ['Liubo', 'a mountain in the Eastern Sea, home of the one-legged Kui whose hide became a drum'],
    '度朔': ['Dushuo', 'a mountain in the sea whose vast peach tree shades the Gate of Ghosts'],
    '溟涬': ['Mingxing', 'the boundless primal vapour before heaven and earth took shape'],
    '鴻濛': ['Hongmeng', 'primal chaos; in the Zhuangzi, a spirit who teaches the Cloud General'],
    // —— 陸塊：《海內十洲記》的十洲三島、《列子》五山、《淮南子》九州、《山海經》海外諸國
    '祖洲': ['Zu Isle', 'an isle in the Eastern Sea whose herb of deathlessness revives the dead'],
    '瀛洲': ['Ying Isle', 'an isle of immortals in the Eastern Sea, with a jade spring that tastes like wine'],
    '炎洲': ['Yan Isle', 'an isle in the Southern Sea; cloth from its beasts’ fur is cleaned in fire'],
    '元洲': ['Yuan Isle', 'an isle in the Northern Sea whose stream, sweet as honey, grants long life'],
    '流洲': ['Liu Isle', 'an isle in the Western Sea whose ore makes swords that cut jade like clay'],
    '生洲': ['Sheng Isle', 'an isle in the northeast sea with no heat or cold, where magic fungi always grow'],
    '鳳麟洲': ['Isle of Phoenix and Qilin', 'ringed by the Weak Water; its glue of phoenix beak and qilin horn mends bowstrings'],
    '聚窟洲': ['Juku Isle', 'an isle in the Western Sea; incense from its soul-returning tree revives the dead'],
    '方丈': ['Fangzhang', 'one of the three spirit mountains in the sea where immortals live, in the Shiji'],
    '蓬丘': ['Pengqiu', 'another name for Penglai, ringed by a black sea where waves rise without wind'],
    '岱輿': ['Daiyu', 'one of the Liezi’s five floating mountains; it drifted to the north pole and sank'],
    '員嶠': ['Yuanqiao', 'one of the five floating mountains; it sank with Daiyu after a giant caught the turtles'],
    '方壺': ['Fang Gourd', 'one of the five floating mountains in the Liezi; the Shiyi ji says it is Fangzhang'],
    '蓬壺': ['Peng Gourd', 'in the Shiyi ji, Penglai, one of three gourd-shaped mountains in the sea'],
    '方諸': ['Fangzhu', 'an isle of immortals in the eastern sea, in Daoist lore'],
    '員丘': ['Yuanqiu', 'where the tree of deathlessness grows and a red spring keeps one young'],
    '滄海島': ['Canghai Island', 'an island in the Northern Sea, ringed by grey-green water the immortals call Canghai'],
    '次州': ['Cizhou', 'in the Huainanzi, the province due south among the world’s nine provinces'],
    '弇州': ['Yanzhou', 'in the Huainanzi, the province due west among the world’s nine provinces'],
    '薄州': ['Bozhou', 'in the Huainanzi, the province to the northeast among the world’s nine provinces'],
    '陽州': ['Yangzhou', 'in the Huainanzi, the province due east among the world’s nine provinces'],
    '終北': ['the Farthest North', 'in the Liezi, a land Yu stumbled on, with no rulers, no strife and no sickness'],
    '列姑射': ['Lieguye', 'in the Liezi, an isle of immortals who breathe the wind and drink the dew'],
    '君子國': ['Land of Gentlemen', 'its people wear caps and swords, keep two tigers, and yield instead of quarrelling'],
    '白民國': ['Land of the White People', 'its white-skinned people ride the chenghuang, which grants its rider two thousand years of life'],
    '黑齒國': ['Land of the Black Teeth', 'its black-toothed people eat rice and snakes'],
    '玄股國': ['Land of the Black Thighs', 'its black-thighed people wear fish skins and eat gulls'],
    '毛民國': ['Land of the Hairy People', 'its people grow hair all over their bodies'],
    '勞民國': ['Land of the Toiling People', 'an eastern land whose people are black from face to hands and feet'],
    '羽民國': ['Land of the Feathered People', 'its long-headed people grow feathers on their bodies'],
    '讙頭國': ['Land of Huantou', 'its people have human faces, wings and beaks, and catch fish'],
    '厭火國': ['Land of the Fire-Breathers', 'its black, beast-bodied people breathe fire from their mouths'],
    '三身國': ['Land of the Three-Bodied', 'its people have one head and three bodies'],
    '一臂國': ['Land of the One-Armed', 'its people have one arm, one eye and one nostril'],
    '奇肱國': ['Land of Jigong', 'its one-armed, three-eyed people ride dappled horses'],
    '長股國': ['Land of the Long-Legged', 'its people wear their hair loose and have immensely long legs'],
    '深目國': ['Land of the Deep-Eyed', 'its deep-eyed people raise one hand; it lies east of Gonggong’s Terrace'],
    '聶耳國': ['Land of the Ear-Holders', 'its people hold up their long ears with both hands and keep striped tigers'],
    '周饒國': ['Land of Zhourao', 'its people are tiny but wear caps and sashes'],
    '長臂國': ['Land of the Long-Armed', 'its long-armed people catch fish in the water, one in each hand'],
    '交脛國': ['Land of the Crossed Shins', 'its people walk with their shins crossed'],
    '歧舌國': ['Land of the Forked Tongues', 'an overseas southern land whose people have forked tongues'],
    '三首國': ['Land of the Three-Headed', 'its people have one body and three heads'],
    '女子國': ['Land of Women', 'a western land of women only, encircled by water'],
    '丈夫國': ['Land of Men', 'a western land of men only, who wear caps and swords'],
    '軒轅國': ['Land of Xuanyuan', 'its snake-bodied people die young at eight hundred years'],
    '沃民國': ['Land of the Wo People', 'its people eat phoenix eggs, drink sweet dew, and want for nothing'],
    '柔利國': ['Land of Rouli', 'its people have one hand, one foot, and knees that bend backward'],
    '一目國': ['Land of the One-Eyed', 'its people have a single eye in the middle of the face'],
    '無腸國': ['Land of the Bowelless', 'its tall people have no bowels at all'],
    '大人國': ['Land of Giants', 'its giants sit while they carve out boats'],
    '結匈國': ['Land of the Bulging Chests', 'its people have chests that jut out like a knot'],
    '貫匈國': ['Land of the Pierced Chests', 'its people have a hole clean through the chest'],
    '壽麻國': ['Land of Shouma', 'where Shouma stands and casts no shadow, and shouts without an echo'],
    '淑士國': ['Land of Shushi', 'a land of the Great Wilderness founded by the sons of Zhuanxu'],
    '中容國': ['Land of Zhongrong', 'founded by Zhongrong, son of Di Jun; its people command four beasts'],
    '季釐國': ['Land of Jili', 'a land founded by Jili, son of Di Jun'],
  };
  // 地界的英文（v0.9.85）：桑林、洞庭、青丘、龍淵、虎嶺、丹穴照原本的英文；不周山照使用者定的 Buzhou Mountain；玄洲照十洲的寫法 Xuan Isle（原本 Xuanzhou）
  const ZONE_NAME_EN = {
    '不周山': ['Buzhou Mountain', 'the sky-pillar Gonggong butted in rage, so heaven tilted to the northwest'],
    '青丘': ['Qingqiu', 'where Yi bound Dafeng by the marsh; nine-tailed foxes live here'],
    '桑林': ['the Mulberry Forest', 'where Yi captured the giant boar Fengxi; Tang prayed there for rain'],
    '洞庭': ['Dongting', 'where Yi cut the great serpent Xiushe in two, in the Huainanzi'],
    '龍淵': ['the Dragon Abyss', 'the Azure Dragon’s deep in the East Sea; also the name of an ancient sword'],
    '虎嶺': ['Tiger Ridge', 'the White Tiger’s ridge, for the tiger guards the west among the Four Symbols'],
    '丹穴': ['the Cinnabar Cave', 'in the Shanhaijing, the mountain where the five-coloured phoenix lives'],
    '玄洲': ['Xuan Isle', 'one of the Ten Isles, in the Northern Sea; the Black Tortoise keeps it'],
  };
  // 字頭配字尾補的地名（古籍地名不夠時才用）：HEAD_EN 寫在前、TAIL_EN 寫在後，例：丹山 Cinnabar Mountain、青灣 Azure Bay
  const HEAD_EN = {
    '丹': 'Cinnabar', '青': 'Azure', '蒼': 'Hoary', '翠': 'Verdant', '素': 'Pale', '赤': 'Crimson', '白': 'White', '金': 'Golden', '玉': 'Jade', '雲': 'Cloud',
    '霞': 'Rosy', '風': 'Wind', '霜': 'Frost', '月': 'Moon', '星': 'Star', '朝': 'Morning', '暮': 'Dusk', '松': 'Pine', '柏': 'Cypress', '桂': 'Cassia',
    '蘭': 'Orchid', '竹': 'Bamboo', '梅': 'Plum', '桃': 'Peach', '柳': 'Willow', '杏': 'Apricot', '鶴': 'Crane', '鹿': 'Deer', '鷺': 'Egret', '燕': 'Swallow',
    '石': 'Stone', '泉': 'Wellspring', '溪': 'Brook', '長': 'Long', '遠': 'Far', '幽': 'Hidden', '寒': 'Cold', '清': 'Clear', '碧': 'Emerald', '靈': 'Spirit',
    '棲': 'Roosting', '落': 'Fallen', '孤': 'Lone', '雙': 'Twin', '九': 'Ninefold', '千': 'Thousandfold', '古': 'Ancient',
  };
  const TAIL_EN = {
    // 陸上
    '山': 'Mountain', '嶺': 'Ridge', '峰': 'Peak', '岡': 'Hill', '丘': 'Mound', '原': 'Plain', '谷': 'Valley', '坡': 'Slope', '臺': 'Terrace', '林': 'Forest',
    '野': 'Wilds', '陵': 'Heights', '崖': 'Cliff', '麓': 'Foothill', '坪': 'Flat', '岩': 'Crag', '嶂': 'Palisade', '坂': 'Rise',
    // 海上
    '灣': 'Bay', '渚': 'Sandbar', '浦': 'Inlet', '津': 'Ford', '汀': 'Shore', '渡': 'Crossing', '澳': 'Cove', '磯': 'Rocks', '淵': 'Abyss', '潭': 'Pool',
    '洋': 'Ocean', '汐': 'Tide', '溟': 'Deep', '礁': 'Reef', '灘': 'Strand',
    // 陸塊
    '洲': 'Isle', '島': 'Island', '嶼': 'Islet',
  };
  const nameCache = {};
  // v0.9.203 遁門（使用者定，docs/DAILY.md〈二百八十一〉）：第八版只有最大的 MASS_TOP 塊陸地（面積照大小，不算本島與地界）登上時問名字；
  //   遁門不再問：陸上的照 gateNet 的次序取陸上那一池、岸邊的海津取海上那一池（gateNames），原點與地界外那一圈（叫地界的名字）不在裡面；第八版不拿字頭配字尾補。
  const MASS_TOP = 30, topCache = {}, gateNameCache = {};
  function massTop(seed) {   // 第八版有名字的陸塊（id 的 Set）；第七版以前每塊 MASS_MIN 以上的都有
    if (topCache[seed]) return topCache[seed];
    const big = masses(seed).list.filter(m => m.area > MASS_MIN && !m.home && !m.zone).sort((a, b) => b.area - a.area || a.id - b.id);
    return (topCache[seed] = new Set((GEN >= 8 ? big.slice(0, MASS_TOP) : big).map(m => m.id)));
  }
  function gateNames(seed) {   // 第八版每處遁門照種子排好的名字：{ 遁門的 id: 名字 }
    if (gateNameCache[seed]) return gateNameCache[seed];
    const P = namePools(seed), out = {}; let li = 0, si = 0;
    if (GEN >= 8) for (const g of gateNet(seed).list) { if (g.home || g.ring) continue; const nm = g.type === 'land' ? P.land[li++] : P.sea[si++]; if (nm) out[g.id] = nm; }
    return (gateNameCache[seed] = out);
  }
  function namePools(seed) {
    if (nameCache[seed]) return nameCache[seed];
    const net = gateNet(seed).list, big = masses(seed).list.filter(m => m.area > MASS_MIN && !m.home && !m.zone);
    const counts = GEN >= 8 ? { land: net.filter(g => g.type === 'land' && !g.home && !g.ring).length, sea: net.filter(g => g.type === 'shore' || (g.type === 'sea' && !g.ring)).length, mass: Math.min(MASS_TOP, big.length) }
      : { land: net.filter(g => g.type === 'land' && !g.home).length, sea: net.filter(g => g.type === 'sea').length, mass: big.length };
    const taken = new Set(ZONE_DEFS.map(z => z.name).concat(Object.values(REGION_NAMES), Object.values(ISLE_NAMES), ['本島', '原點', '孤嶼']));
    const out = { counts };
    for (const [kind, salt] of [['mass', 1701], ['land', 1703], ['sea', 1705]]) {
      const want = Math.max(counts[kind] + 12, Math.ceil(counts[kind] * 1.5));
      const list = NAME_LIST[kind].map((n, i) => ({ n, r: U.rand2(i, 0, seed + salt) })).sort((a, b) => a.r - b.r).map(o => o.n).filter(n => !taken.has(n));
      if (list.length < want && GEN < 8) {   // 古籍地名不夠（八十個種子量過不會）才拿字頭配字尾補；第八版不補（gen-check 查三池都夠）
        const combos = []; NAME_HEAD.forEach((h, i) => NAME_TAIL[kind].forEach((t, j) => combos.push({ n: h + t, r: U.rand2(i, j, seed + salt) })));
        combos.sort((a, b) => a.r - b.r);
        for (const c of combos) { if (list.length >= want) break; if (!taken.has(c.n) && list.indexOf(c.n) < 0) list.push(c.n); }
      }
      list.forEach(n => taken.add(n)); out[kind] = list;
    }
    return (nameCache[seed] = out);
  }

  // 五塊碑，由近到遠各講一個活下去的法子；讀碑力氣上限 +10
  const STELES = [
    { r: 0.26, hint: '六團棉、兩塊木，是一張床。夜裡面向它按 R，一覺到天明，愜意 +20；附近有魄則睡不著。', enHint: 'Six cotton and two wood make a bed. At night, face it and press R to sleep till dawn: ease +20. You can’t sleep with a wraith nearby.' },
    { r: 0.42, hint: '二土一草成磚，木三成門，石四木四成櫃。砌一圈留一扇門，獸不得入。麻布三棉二織錦囊，用之囊更大。麻布二石子二木三草四，是一個稻草人，四十五天內獸不近身。', enHint: 'Two earth and one grass make bricks; three wood make a door; four stone and four wood make a chest. Lay a ring of bricks with one door and no beast can get in. Three hemp cloth and two cotton weave a brocade pouch; use it and your bag grows. Two hemp cloth, two pebbles, three wood and four grass make a scarecrow, and for forty-five days no beast comes near.' },
    { r: 0.56, hint: '石子磨石加一根木，可成刀、鎬、鋤、劍、斧。山裡有煤有鐵，礦二煤一入旺灶可煉鐵，鐵可打甲。蛇與紅色的毒蛛咬人有毒，連咬不斷（兩口相隔不過六息）滿十五口必死；藥可解毒。豹與狼一撲十滴血。', enHint: 'Grind stone with a pebble and add a piece of wood to make a saber, pick, hoe, sword or axe. The mountains hold coal and iron: two ore and one coal in a blazing stove smelt iron, and iron makes armour. Snakes and red venomous spiders have a poisonous bite; fifteen bites in a row (no more than six seconds apart) will kill you. Medicine cures poison. Each pounce from a leopard or wolf costs 10 HP.' },
    { r: 0.70, hint: '過些日子（看難度，第九到第十八夜），魄夜行，穿磚而過（夠小的小屋除外，看難度），不傷身而蝕心。手持火把或蠟燭、頭戴燈帽，魄退到六格外；地上的燈、火、旺灶三格內才煙滅（要看得見：隔著磚燒不到）。白日藏於林中。', enHint: 'Before long (by difficulty, from the ninth to the eighteenth night), wraiths walk by night. They pass through bricks (not into a small enough room, by difficulty) and do no harm to the body, but gnaw at the heart. Hold a torch or candle, or wear a lamp hat, and they keep six tiles away; they burn away only within three tiles of a lamp, fire or blazing stove on the ground (it must see them: not through bricks). By day they hide in the woods.' },
    { r: 0.83, hint: '野果久藏則醉，醉可昏睡一刻。沙三入旺灶成瓶，瓶取泉水，醉果二合淡水成酒，飲之愜意。膽氣八重，可造孤帆、方舟渡海；卅一重，鐵十二煤六石子九、麻布二果酒一，可鑄九閽鳴雷。', enHint: 'Wild fruit kept long ferments, and fermented fruit can put you to sleep for a while. Three sand in a blazing stove make a bottle; fill the bottle at a spring. Two fermented fruit with fresh water make wine, and drinking it brings ease. At courage tier 8 you can build a skiff or an ark to cross the sea; at tier 31, twelve iron, six coal, nine pebbles, two hemp cloth and one fruit wine cast the Thunder of the Nine Gates.' }
  ];
  // v0.9.135 試玩那一份的說明（試玩時 EN.f 讀 demoFlavor；其餘的說明在 game.js 的 demoText 剪掉提到試玩沒有的子句）
  Object.assign(ITEMS['孤帆'], { demoFlavor: '一葉孤帆，一乘二（往東西開就東西長，往南北開就南北長）。木板八、槳一、帆一，命一百二十五。造好放在船艙（右下角，最多帶三艘）。正對著水、面前三乘三都是水就放得下，從船邊走上去或面向按 E 上船，船上 WASD 走、1234 開船、C 開船的介面（修船，最多修四次）；面向它再按 F 收回船艙（船身有一格跟岸共邊才收得回）。落了水按 F 放船下水。', enDemoFlavor: 'A lone skiff, 1×2 (long east–west when you sail east or west, long north–south when you sail north or south). Eight planks, one oar, one sail; HP 125. Once built it goes in your hold (bottom right; carry up to three). Face water squarely with a 3×3 of water in front and you can launch it; walk onto it from its side, or face it and press E, to board. Aboard, WASD walks, 1234 sails, and C opens the boat panel (repairs, up to four). Face it and press F again to stow it in the hold (one tile of the hull must share an edge with the shore). In the water, press F to launch a boat.' });
  Object.assign(DB['灶'], { demoFlavor: '六石為灶。面向灶按 F 開灶：添柴、烤魚肉，都在灶裡做。灶裡有四格柴架，存著的柴點一下就燒；火最多存九百九十九息。', enDemoFlavor: 'Six stones make a stove. Face it and press F to open it: add fuel, grill fish and meat. It has a four-slot fuel rack: click stored fuel to burn it. The fire holds at most 999 seconds.' });
  Object.assign(ITEMS['釣竿'], { demoFlavor: '竹竿麻線。選中走到水邊，面向水按 F 拋竿，浮子落在前面一兩格的水上；浮子一沉再按 F 收。湖、川與離岸兩格以外的海（中層）釣得到奇魚；近岸的淺水是撒網的地方，竿不拋那裡。耐久四十，釣上一條耗一、線斷耗八，到零竿斷。', enDemoFlavor: 'A bamboo rod with hemp line. Select it, go to the water’s edge, face the water and press F to cast; the float lands a tile or two out. When the float dips, press F to reel in. Lakes, rivers and sea more than two tiles from shore (the middle waters) hold strange fish; the shallows by the shore are for nets, and the rod won’t cast there. Durability 40: each catch costs 1, a snapped line 8; at zero the rod breaks.' });
  Object.assign(DB['洞'], { demoFlavor: '洞。裡頭黑，涼。', enDemoFlavor: 'A cave: dark and cool inside.' });
  // v0.9.135 試玩那一份的碑文（試玩沒有鐵、瓶、酒、方舟與神兵）：game.js 的 readStele 在試玩時讀 demoHint
  Object.assign(STELES[2], { demoHint: '石子磨石加一根木，可成刀、鎬、鋤、劍、斧。蛇與紅色的毒蛛咬人有毒，連咬不斷（兩口相隔不過六息）滿十五口必死；藥可解毒。豹與狼一撲十滴血。', enDemoHint: 'Grind stone with a pebble and add a piece of wood to make a saber, pick, hoe, sword or axe. Snakes and red venomous spiders have a poisonous bite; fifteen bites in a row (no more than six seconds apart) will kill you. Medicine cures poison. Each pounce from a leopard or wolf costs 10 HP.' });
  Object.assign(STELES[4], { demoHint: '野果久藏則醉，醉可昏睡一刻。膽氣八重，可造孤帆，渡海到那邊的近島。', enDemoHint: 'Wild fruit kept long ferments, and fermented fruit can put you to sleep for a while. At courage tier 8 you can build a skiff and cross to the nearby isle.' });
  function spiralFind(tx, ty, maxR, test) {
    for (let rr = 0; rr < maxR; rr++) {
      for (let k = -rr; k <= rr; k++) {
        for (const [x, y] of [[tx + k, ty - rr], [tx + k, ty + rr], [tx - rr, ty + k], [tx + rr, ty + k]]) {
          if (test(x, y)) return [x, y];
        }
      }
    }
    return null;
  }
  function stelePlan(seed) {
    const out = [];
    STELES.forEach((s, i) => {
      const a = (i / STELES.length) * Math.PI * 2 + U.rand2(i, 7, seed) * 1.1;
      const tx = Math.round(Math.cos(a) * s.r * ISLAND_R), ty = Math.round(Math.sin(a) * s.r * ISLAND_R);
      const found = spiralFind(tx, ty, 40, (x, y) => { const d = DB[oldTile(x, y, seed)]; return d.walk > 0 && d.kind !== 'water' && !onCauseway(x, y, seed); });
      if (found) out.push({ x: found[0], y: found[1], hint: s.hint, enHint: s.enHint, jaHint: s.jaHint, demoHint: s.demoHint, enDemoHint: s.enDemoHint, jaDemoHint: s.jaDemoHint });   // v0.9.135 試玩那一份也帶著
    });
    return out;
  }

  // v0.8.9：有些種子的碑在山裡或內陸水中的沙洲上，走不到。不搬碑（舊存檔記著讀過哪塊），從碑往外找一條最省的路接到走得到的地：
  // 山石礦鑿成石地、水填成沙堤。跟碑、地標一樣蓋在底稿上（World.chunk 裡），原本的陸地（oldTile）本身一格不動
  function stelePaths(seed, steles) {
    const main = mainland(seed), out = [], R = SEA_EDGE;
    const cost = (t) => { const d = DB[t]; return t === '灘' || t === '淼' ? 60 : d.walk > 0 && d.kind !== 'water' ? 1 : d.kind === 'water' ? 4 : 3; };   // 灘不碰（燈塔的灘道要照舊只在退潮走得到）
    for (const st of steles) {
      if (main.has(st.x + ',' + st.y)) continue;
      const dist = new Map([[st.x + ',' + st.y, 0]]), from = new Map(), open = [[0, st.x, st.y]];
      let end = null;
      while (open.length && !end) {
        let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
        const [c, x, y] = open.splice(bi, 1)[0], k = x + ',' + y;
        if (c > dist.get(k)) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, nk = nx + ',' + ny; if (Math.abs(nx) > R || Math.abs(ny) > R) continue;
          if (main.has(nk) && oldTile(nx, ny, seed) !== '灘') { from.set(nk, k); end = nk; break; }   // 接到隨時走得到的地（不是退潮才露出來的灘）
          const nc = c + cost(oldTile(nx, ny, seed)); if (nc < (dist.has(nk) ? dist.get(nk) : Infinity)) { dist.set(nk, nc); from.set(nk, k); open.push([nc, nx, ny]); }
        }
      }
      for (let k = end && from.get(end); k && k !== st.x + ',' + st.y; k = from.get(k)) {
        const [x, y] = k.split(',').map(Number), t = oldTile(x, y, seed), dd = DB[t];
        if (t !== '灘' && !(dd.walk > 0 && dd.kind !== 'water')) out.push([x, y, dd.kind === 'water' ? '沙' : '石']);
      }
    }
    return out;
  }

  // 八處地標。每處一段話，連起來是一個小故事：這座島是誰寫的。
  const VILLAGE = ['墟墟墟門墟墟墟', '墟草草草草草墟', '墟草草草草草墟', '門草草井草草門', '墟草草草草草墟', '墟草草草草草墟', '墟墟墟門墟墟墟'];   // 七乘七，井在正中
  const PLACES = [
    { id: 'ta', en: 'tower', ch: '塔', name: '塔', w: 2, h: 2, r: [0.30, 0.52], want: 'high', effect: 'reveal',
      text: '從塔上能看見整張紙。我在這裡寫了一個「望」字，先生用硃筆把它圈起來了，說：字可以望嗎？我說可以。', enText: 'From the tower you can see the whole page. I wrote the character 望, “gaze”, up here. Teacher circled it in red ink and said, “Can a character gaze?” I said it can.' },
    { id: 'si', en: 'temple', ch: '寺', name: '寺', w: 2, h: 2, r: [0.40, 0.68], want: 'forest', effect: 'shelter',
      text: '寺裡很安靜，獸不敢進來。先生說，字寫得靜，心就靜。我在這裡抄了一百個「靜」字，一個也沒留下。', enText: 'It is very quiet in the temple; beasts don’t dare come in. Teacher says that if you write quietly, your heart grows quiet. I copied the character 靜, “still”, a hundred times here, and not one of them stayed.' },
    { id: 'cun', en: 'village', name: '村', template: VILLAGE, r: [0.28, 0.55], want: 'grass', effect: 'well',
      text: '村裡沒有人。人都在字典裡。井裡有水，水裡有月，月裡有——我還沒想好。對著門問，門會指路。', enText: 'There is nobody in the village. All the people are in the dictionary. In the well there is water, in the water there is the moon, and in the moon there is — I haven’t decided yet. Ask a door, and the door will show you the way.' },
    { id: 'chuan', en: 'stranded boat', ch: '船', name: '船', w: 2, h: 1, r: [0.74, 0.96], want: 'beach', effect: 'raft',
      text: '這條船是我畫的。先生說船字不是這樣寫，可我見過的船就是這樣。船裡有一隻筏子，你拿去。要渡海，得自己造一條大的。', enText: 'I drew this boat. Teacher says that isn’t how you write “boat”, but this is how the boats I’ve seen look. There’s a raft inside; take it. To cross the sea you’ll have to build a big one yourself.' },
    { id: 'quan', en: 'spring', ch: '泉', name: '泉', w: 1, h: 1, r: [0.34, 0.66], want: 'forest', effect: 'heal',
      text: '泉是水從石頭裡出來，像字從筆裡出來。鹿傍晚都會來，牠們不怕我，因為我也是字。', enText: 'A spring is water coming out of the stone, the way a character comes out of the brush. The deer all come at dusk. They aren’t afraid of me, because I am a character too.' },
    { id: 'mu', en: 'grave', ch: '墓', name: '墓', w: 1, h: 1, r: [0.40, 0.72], want: 'grass', effect: 'bricks',
      text: '這裡埋著我寫錯的字。先生說，錯字也能砌磚，別扔。我砌了幾塊磚，你拿去。', enText: 'The characters I wrote wrong are buried here. Teacher says even a wrong character can be laid as a brick, so don’t throw them away. I laid a few bricks; take them.' },
    { id: 'dong', en: 'dragon’s cave', ch: '洞', name: '洞', w: 1, h: 1, r: [0.48, 0.86], want: 'mountain', effect: 'scale', enDemo: 'cave', demoText: '洞裡黑。先生說，黑處寫字，只聽得見筆落在紙上。我在這裡摸黑寫了一個「洞」字，點了燈一看，三點水寫成了三個圈。', enDemoText: 'It’s dark in the cave. Teacher says that writing in the dark, you hear only the brush on the paper. I wrote the character 洞, “cave”, here by feel; when I lit the lamp, its three water dots had turned into three circles.',   // v0.8：龍不在洞裡了，留一片青鱗指向東海
      text: '洞裡黑。先生說，黑處藏過龍，後來牠往日出的地方去了，只留下一片鱗。你拿著鱗往東走，走到海上去找牠。牠不見閒人：要一顆蜃珠。蜃珠是蜃的殘體在鼎裡熬的，九塊才熬得成一顆，熬的時候四個瓶子的水：三瓶海水、一瓶淡水。', enText: 'It’s dark in the cave. Teacher says a dragon once hid in the dark here, then went off towards where the sun comes up and left only one scale. Take the scale and walk east, out onto the sea, to find it. It won’t see just anyone: you need a mirage pearl. A mirage pearl is boiled down in a cauldron from the Shen’s remains, nine pieces for one pearl, and the boiling takes four bottles of water: three of seawater and one of fresh.' },
    { id: 'deng', en: 'lighthouse', ch: '燈', name: '燈', w: 1, h: 2, islet: true, effect: 'end',
      text: '燈最遠。潮退了才走得到。我把名字寫在這裡，可先生說名字不能寫在紙上，會被風吹走。那就寫在你心裡吧。你來了，就算讀完了這張紙。', enText: 'The lighthouse is the farthest. You can only get there when the tide is out. I wrote my name here, but Teacher says a name can’t be written on paper; the wind will blow it away. Then I’ll write it in your heart. You’ve come, so you’ve read this page to the end.' }
  ];
  const mainCache = {};
  function mainland(seed) {           // 從島心走得到的底稿格（退潮：灘算沙），用來保證地標走得到
    if (mainCache[seed]) return mainCache[seed];
    const walk = (x, y) => { const t = oldTile(x, y, seed), d = DB[t === '灘' ? '沙' : t]; return d.walk > 0 && d.kind !== 'water'; };
    const start = spiralFind(0, 0, 30, (x, y) => '草田土沙'.indexOf(oldTile(x, y, seed)) >= 0) || [0, 0];
    const seen = new Set([start[0] + ',' + start[1]]), q = [start];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (seen.has(k) || Math.abs(nx) > SEA_EDGE || Math.abs(ny) > SEA_EDGE || !walk(nx, ny)) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    return (mainCache[seed] = seen);
  }
  function touchesMain(x0, y0, w, h, main) {
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if ((j === -1 || j === h || i === -1 || i === w) && main.has((x0 + i) + ',' + (y0 + j))) return true;
    return false;
  }
  function footprintOk(x0, y0, w, h, seed, want, taken, main) {
    if (main && !touchesMain(x0, y0, w, h, main)) return false;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = x0 + i, y = y0 + j;
      if (taken.has(x + ',' + y)) return false;
      const ch = oldTile(x, y, seed), d = DB[ch];
      if (want === 'high') { if ('石礫草木田'.indexOf(ch) < 0 || fields(x, y, seed).h < 0.58) return false; }
      else if (want === 'forest') { if ('林木森竹草果棉麻'.indexOf(ch) < 0) return false; }
      else if (want === 'grass') { if ('草田花木果棉麻'.indexOf(ch) < 0) return false; }
      else if (want === 'beach') { if (ch !== '沙' && ch !== '礫') return false; }
      else if (want === 'mountain') {
        if ('石礫草木'.indexOf(ch) < 0) return false;
        let near = false; for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) if (oldTile(x + dx, y + dy, seed) === '山') near = true;
        if (!near) return false;
      } else if (d.walk <= 0) return false;
    }
    return true;
  }
  function placePlan(seed, taken) {
    const out = [], il = islet(seed), main = mainland(seed);
    for (let pj = 0; pj <= il.len; pj++) for (let pp = -2; pp <= 2; pp++) taken.add(Math.round(pj * il.ux + pp * il.uy) + ',' + Math.round(pj * il.uy - pp * il.ux));   // 灘道留空
    PLACES.forEach((pl, i) => {
      const w = pl.template ? pl.template[0].length : pl.w, h = pl.template ? pl.template.length : pl.h;
      let found = null;
      if (pl.islet) found = [il.cx, il.cy - 1];
      else {
        const a0 = U.rand2(i, 13, seed) * Math.PI * 2;
        // 先照原本的地形與半徑找；找不到就放寬：不挑地形 → 放寬半徑 → 最後不管走不走得到也要放
        const tries = [[pl.want, pl.r, main], [null, pl.r, main], [null, [0.2, 0.95], main], [null, [0.2, 0.95], null]];
        for (const [want, band, mn] of tries) {
          outer: for (let step = 0; step < 24 && !found; step++) {
            const a = a0 + step * 0.61803 * Math.PI * 2;
            for (let rf = band[0]; rf <= band[1]; rf += 0.06) {
              const tx = Math.round(Math.cos(a) * rf * ISLAND_R), ty = Math.round(Math.sin(a) * rf * ISLAND_R);
              const hit = spiralFind(tx, ty, 7, (x, y) => footprintOk(x, y, w, h, seed, want, taken, mn));
              if (hit) { found = hit; break outer; }
            }
          }
          if (found) break;
        }
      }
      if (!found) return;
      const place = Object.assign({}, pl, { x: found[0], y: found[1], w, h });
      out.push(place);
      for (let j = -3; j < h + 3; j++) for (let i2 = -3; i2 < w + 3; i2++) taken.add((found[0] + i2) + ',' + (found[1] + j));
    });
    return out;
  }

  function biomeName(ch) {
    return ({ '淼': '深水', '水': '淺水', '沙': '沙地', '礫': '碎石地', '石': '石灘', '山': '群山', '雪': '雪原',
      '草': '草原', '花': '花野', '棉': '棉田', '麻': '麻田', '木': '疏林', '果': '果林', '林': '林地', '森': '深林', '竹': '竹林', '田': '田野',
      '土': '荒土', '灰': '焦土', '白': '白紙', '火': '火場', '炎': '火場', '焱': '火場', '灶': '灶邊', '鼎': '鼎邊', '磚': '磚邊', '甓': '磚邊', '窯': '窯邊', '甕': '甕邊', '缸': '缸邊', '床': '床邊', '櫃': '櫃邊', '偶': '稻草人旁',
      '燈': '燈下', '棧': '棧上', '漁': '魚梁', '舟': '船邊', '包': '荷包', '煤': '煤層', '鐵': '鐵礦脈', '網': '網邊', '罟': '網邊', '罾': '網邊', '碑': '古碑', '亭': '惜字亭', '囊': '囊', '路': '小路', '塔': '塔下', '寺': '寺中', '船': '船邊',
      '泉': '泉邊', '墓': '墓前', '洞': '洞口', '井': '井邊', '墟': '村中', '門': '門口',
      '漠': '大漠', '丘': '沙丘', '池': '綠洲', '棗': '綠洲', '棠': '綠洲', '熔': '熔岩邊', '岩': '岩地', '曜': '黑曜石脈', '川': '河邊', '湖': '湖畔', '湯': '溫泉', '窟': '洞窟' })[ch] || ch;
  }
  // 狀態列的地貌，英文（v0.9.82）；沒列的照字庫的英文名
  const BIOME_EN = { '淼': 'deep water', '水': 'shallows', '沙': 'sands', '礫': 'gravel', '石': 'stony shore', '山': 'mountains', '雪': 'snowfield', '草': 'grassland', '花': 'flower meadow', '棉': 'cotton patch', '麻': 'hemp patch',
    '木': 'open woods', '果': 'orchard', '林': 'woodland', '森': 'deep forest', '竹': 'bamboo grove', '田': 'fields', '土': 'bare earth', '灰': 'scorched earth', '白': 'blank paper', '火': 'fire', '炎': 'fire', '焱': 'fire',
    '灶': 'by the stove', '鼎': 'by the cauldron', '磚': 'by the bricks', '甓': 'by the bricks', '窯': 'by the kiln', '甕': 'by the storage jar', '缸': 'by the vat', '床': 'by the bed', '櫃': 'by the chest', '偶': 'by the scarecrow',
    '燈': 'under the lamp', '棧': 'on the boardwalk', '漁': 'fish weir', '舟': 'by the boat', '包': 'the purse', '煤': 'coal seam', '鐵': 'iron vein', '網': 'by the net', '罟': 'by the net', '罾': 'by the net', '碑': 'old stele',
    '亭': 'Pavilion of Cherished Words', '囊': 'small bag', '路': 'path', '塔': 'below the tower', '寺': 'in the temple', '船': 'by the boat', '泉': 'by the spring', '墓': 'by the grave', '洞': 'cave mouth', '井': 'by the well',
    '墟': 'in the village', '門': 'at the door', '漠': 'desert', '丘': 'dunes', '池': 'oasis', '棗': 'oasis', '棠': 'oasis', '熔': 'by the lava', '岩': 'volcanic rock', '曜': 'obsidian vein', '川': 'riverside', '湖': 'lakeshore', '湯': 'hot spring', '窟': 'cave' };
  function biomeNameEn(ch) { return BIOME_EN[ch] || (DB[ch] && DB[ch].en) || ch; }

  RECIPES.forEach(r => { r.cat = '材料'; for (const c in CAT_OF) if (CAT_OF[c].indexOf(r.id) >= 0) r.cat = c; });
  // v0.9.176（使用者定七格，DAILY〈二百五十六〉）天柱下那道縫照第一格（西頭）算的各格，往東南斜；七格以前撕開的是三格（延長不了的照舊三格，game.js 的 growCrack()）
  const RIFT = { 3: [[0, 0], [1, 0], [2, 1]], 7: [[0, 0], [1, 0], [2, 1], [3, 1], [4, 1], [5, 1], [6, 2]] }, RIFT_N = 7;
  root.G = { RIFT, RIFT_N, STELES, NAME_EN, ZONE_NAME_EN, HEAD_EN, TAIL_EN, biomeNameEn, TOOL_EN, DB_EN, ITEM_EN, wildPlant, PLANT_CLEAR, PLUCK_TERMS, ZHE_REST, TEA_REST, TEA_YIELD, WORM_TERMS, WORM_P, WORM_FIND, SILK, TEA_T, TEA_STA, QIN_NOTES, QIN_HZ, QIN_TUNES, QIN_SAN, QIN_SAN_DAY, QIN_SILK, QIN_TUNE_SAN, FESTS, FEST_SAN, FEST_FOOD_SAN, RACE_R, RACE_HIT, LANTERN_N, LANTERN_R, HIGH_R, HIGH_N, CRACKER_R, XIE_LINES, XIE_SEALS, DEFENSE, STROKES, STROKE_PARTS, KILN, PLAQUES, WILD_MIX, WILD_CELL, CROPS, POT, HARMONY_T, HARMONY_K, CROP_HOLD, CROP_FROST, FERT_MAX, FERT_REST, FERT_FALLOW, FERT_WILD, FERT_HOED, wildCrop, FISH, MEALS, FISH_MEAL_T, MEAL_CUT, dryAt, DRY_KINDS, natTile, contTheta, contLand, CONT_IRON, namePools, NAME_LIST, massTop, MASS_TOP, gateNames, GATE_SHORE_MAX, GATE_SITE_RINGS, cunPair, cunName, CUN_OUT, CUN_FOOT, CUN_PAD, CUN_NEAR, CUN_FAR, CUN_APART, CUN_ZONE, CUN_GATE, CUN_WELL, CUN_DENG, CUN_HOME, VILLAGE, regionAt, siteAt, masses, massAt, gateNet, REGION_NAMES, CONT_LAND, MASS_CELL, get MASS_MIN() { return MASS_MIN; }, HOME_SEA, get GATE_LAND_MIN() { return GATE_LAND_MIN; }, get GATE_LAND_MAX() { return GATE_LAND_MAX; }, get GATE_SEA_MIN() { return GATE_SEA_MIN; }, get GATE_SEA_MAX() { return GATE_SEA_MAX; }, GATE_RING, GATE_RING_MAX, zoneTerr, setGen, get GEN() { return GEN; }, get PAPER_NOW() { return PAPER[GEN] || 1; }, GEN_DEMO, GEN_DEMO_OLD, GEN_NEW, GEN_KEEP, GEN_KEEPS, demoIsle, DEMO_SWAP, DEMO_ISLE, DEMO_RECIPES, DEMO_NOT, ISLE_R2, skerryAt, skerryOf, skerries, SKERRY_CELL, SKERRY_R, SKERRY_SHOAL, SKERRY_GAP, SKERRY_EDGE, SKERRY_KINDS, reefs, REEF_RING, REEF_AREA, REEF_MIN, REEF_MAX, REEF_GAP, stelePaths, isleWell, dengAt, dengOf, dengs, DENG_R, DENG_SHADE, DENG_OUT, tangCells, TANG_R, INK, DB, ITEMS, TOOL_NAMES, RECIPES, CRAFT_CATS, CRAFT_CATS_EN, COOK, item, baseTile, fields, islet, stelePlan, placePlan, PLACES, biomeName, ISLAND_R, SEA_EDGE, SHIPS, oldTile, get WORLD_R() { return WORLD_R; }, PAPER_K, HOME_BOX, HOME_R, HOME_K, isleAt, isleOf, isles, get ISLE_CELL() { return ISLE_CELL; }, ISLE_NAMES, azureAt, zones, zoneAt, ZONE_DEFS };
})();

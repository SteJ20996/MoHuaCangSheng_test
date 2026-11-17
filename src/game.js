// game.js —— 主迴圈、輸入、取／攻擊／放／製作／吃／睡／上船、命飽暖力愜與膽氣、毒與魄、死亡與復活、見聞錄、HUD、存檔
(function () {
  'use strict';
  const U = window.U, G = window.G, DB = G.DB, ITEMS = G.ITEMS, CAL = window.CAL;
  // 八格存檔（v0.8 從三格加到八格）：第一格沿用舊鍵 xieyi.save.v5（舊存檔照讀），第二到八格是 xieyi.save.v5.2…v5.8；xieyi.slot 記上次玩的是哪一格；xieyi.carry 是渡海帶走的膽氣（值@格）
  // 暫停面板可以「存到」任一格（另存）：存進去以後就改玩那一格，之後的自動存檔寫那格，原來那格停在存的那一刻
  const BACKUP_KEY = 'xieyi.backup';   // 改版前的存檔抄過備份了沒（v0.9.20；值是抄的那一版）
  const TAB_KEY = 'xieyi.tab';   // 哪個分頁在玩哪一格（xieyi.tab.N = 分頁的記號；v0.9.35：兩個分頁玩同一格，後開的接手，先開的不再存，免得悄悄蓋掉）
  const RESUME_KEY = 'xieyi.resume';   // 遊戲裡換了難度、重新讀檔：記下要直接接著玩哪一格（讀過就刪，v0.8.2）
  const SAVE_KEY = 'xieyi.save.v5', CARRY_KEY = 'xieyi.carry', SLOT_KEY = 'xieyi.slot', SAVE_SLOTS = 8, SLOT_NAMES = ['', '一', '二', '三', '四', '五', '六', '七', '八'];
  // v0.9.41「繼續遊戲」（使用者選乙）：另開一個即時存檔 xieyi.live，當作第 0 格——遊戲裡的 this.slot 一律是 0，自動存檔（每 AUTOSAVE_T 息、切到背景、關頁面）只寫它；
  // 八格改成手動存檔點，只在暫停面板或魔王地界的「存到」、落筆開新局時寫入。this.home 是這一局出自哪一格（測試格、渡海帶膽氣照它算）
  const LIVE_KEY = 'xieyi.live', AUTOSAVE_T = 10, LIVE_GRACE = 30;   // LIVE_GRACE：「繼續遊戲」比任何一格的這一局多走了幾息以上，才算有沒存進格子的進度
  const slotLabel = (n) => n === 0 ? '「繼續遊戲」' : '第' + SLOT_NAMES[n] + '格';
  const sameGame = (a, b) => !!(a && b) && (a.gid && b.gid ? a.gid === b.gid : a.seed === b.seed);
  const playedOf = (s) => !s ? 0 : isFinite(+s.played) && s.played != null ? +s.played : +((s.world && s.world.time) || 0);   // v0.9.41：這一局玩了多久（只增不減；換難度、讀不同日長的檔時 world.time 會挪，比進度不能用它）。沒有的舊存檔拿 world.time 當起點
  const newGid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  // v0.8.10 測試服（使用者定）：這一份遊戲是哪一服由 src/server.js 定（正式服沒有測試格）。測試服的第六、七、八格是測試格：錦囊用滿、送神兵（不掉耐久）、
  // 膽氣無窮（TEST_LEVEL，顯示 ∞；山海衣的攻擊照卅一重算）、命飽暖力愜一直是滿的、挨打只有特效不掉命、採到的東西在囊裡櫃裡都是無數個、灶鼎手工做的都是滿級（成不成的一律成、不掉耐久）
  const GAME_VER = 'v0.9.93';   // 版號（吐槽時附上；每次改版號跟著改）
  // 存檔格式（v0.9.21 自查）：世界的差異層換成 dz／tz 的寫法，改記 6——舊版（只認 5）讀到 6 會當成沒有存檔、匯入時拒絕，不會把世界讀成空的再存回去；這裡 5、6 都認
  const SAVE_V = 6, saveV = (s) => s.v === 5 || s.v === 6;
  // v0.9.35 自查（存讀的極端測試）：存檔裡讀出來的字放進頁面前一律跳脫（匯入的存檔夾帶 <img onerror> 原本會在起始頁直接執行）；版號比這裡新的存檔不讀
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const verNo = (v) => { const m = /^v?(\d+)\.(\d+)(?:\.(\d+))?$/.exec(String(v || '')); return m ? [+m[1], +m[2], +(m[3] || 0)] : null; };
  window.XIEYI_VER = GAME_VER;   // 手柄讀數附上版號（v0.9.74）
  const verNewer = (v) => { const a = verNo(v), b = verNo(GAME_VER); if (!a || !b) return false; for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };
  const plainObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const SERVER = window.XIEYI_SERVER || { name: '', test: [] }, TEST_SLOTS = (SERVER.test || []).filter(n => n >= 1 && n <= SAVE_SLOTS), TEST_LEVEL = 99, TEST_BAG = 30;   // TEST_BAG：測試格的囊多三十格（v0.8.14）
  if (new URLSearchParams(location.search).get('demo') === '1' && !SERVER.demo) SERVER.demo = {};   // v0.9.38：網址帶 ?demo=1 就照試玩服跑（冒煙測試用；只會收緊、不會打開什麼）
  const num = (c) => (c === Infinity ? '∞' : c);   // 測試格的無數個顯示成 ∞
  let DAY = 300;   // 一晝夜幾個現實世界秒：v0.6.10 起看難度（DIFF.*.day：初履 420、人間 360、宗師 300；v0.6.2–v0.6.9 一律 300），開島或讀檔時連 world.js 一起定下（World.setDay），之後換難度也不變
  // 一日從午夜算起（v0.6.2）：天亮、天黑各在一個點，夜色在前後各 0.06 裡漸變。v0.6.2–v0.9.16 固定在 0.25、0.75（卯正、酉正）；
  // v0.9.17 起照節氣與北緯 32 度變（`CAL.dawn()`／`dusk()`：夏至日出約 0.206、日落 0.794，冬至 0.294、0.706，春秋分 0.25、0.75）
  const TWILIGHT = 0.06;
  const GLOW_KE = 0.025;   // 昏與晨（v0.9.55 使用者定：照每一天的晨昏換暗光字與墨字）：日落後、日出前各二刻半（一日百刻，二刻半＝0.025 日），夜色約蓋到八成，暗光字一換上就看得清
  const GLOW_FADE = 0.025;   // 漸變（v0.9.56 使用者定）：被燈照著的擋光字全畫面同時換——以昏、晨為中點，前後各二刻半慢慢變亮、慢慢變暗：傍晚從日落起、到日落後五刻亮足；清早從日出前五刻起、到日出變回墨字（一般難度一日 360 息，約十八息）
  const SHICHEN = '子丑寅卯辰巳午未申酉戌亥';
  const WORN_EN = { '襯': 'undershirt', '褲': 'trousers', '甲': 'armour', '盔': 'helmet', '靴': 'boots', '帽': 'hat' };   // v0.9.82 身上那幾格的英文
  const DIRS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  const MAP_MIN_N = 60;   // 大地圖放大（v0.8.24 使用者要的）：每放大一檔範圍減半；v0.8.25 起最近看到方圓三十格（跟 render.js 的一樣）
  const SHIP_KEYS = { Digit1: [-1, 0], Digit2: [0, -1], Digit3: [0, 1], Digit4: [1, 0] };   // v0.8.17 使用者定：在船上 1 左 2 上 3 下 4 右開船（WASD 是人在船上走）
  const N8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
  const N4 = [[0, -1], [-1, 0], [1, 0], [0, 1]];
  const BASE_SLOTS = 16, STACK = 64, CHEST_SLOTS = 24, BASE_TOOLS = 6, MAX_POUCHES = 8, FERMENT_NIGHTS = 15, SHIP_LEVEL = 8, TOTEM_LEVEL = 16, DECAY_LEVEL = 31, DECAY_DAYS = 3;   // TOTEM_LEVEL：山海衣的門檻（v0.4.11 從十重改十六重，另要至少一件鎢鋼護具）
  // 難度：一日幾息（day，v0.6.10）、飽掉得多快（hunger，v0.6.10：初履慢兩成）、魄從第幾夜起、受傷與攻擊倍率、夜裡狼虎豹蛇的數量倍率
  // warn：數值不到四分之一要不要彈窗提醒（宗師只閃不彈）；room／ghostRoom：磚與門圍起不超過幾格的小屋擋得住獸／魄（0 ＝ 磚擋不住魄，只有光）
  const DIFF = { easy: { key: 'easy', name: '初履', day: 420, hunger: 0.8, ghost: 15, taken: 0.9, dmg: 1.1, beasts: 1, warn: true, room: 28, ghostRoom: 18, ghostMax: 8, ghostSan: 4, lampP: 1 / 4500, cour: 1.4, god: { days: 4, floor: 28, sta: 0 }, bossHp: 1.12, godDmg: 1.03, bossT: { away: 2100, sum: 3360, cap: 8400 } }, normal: { key: 'normal', name: '人間', day: 360, hunger: 1, ghost: 12, taken: 1, dmg: 1, beasts: 1, warn: true, room: 18, ghostRoom: 8, ghostMax: 8, ghostSan: 4, lampP: 1 / 2500, cour: 1.25, god: { days: 3, floor: 27, sta: 0 }, bossHp: 1.25, godDmg: 1.04, bossT: { away: 1800, sum: 2880, cap: 7200 } }, hard: { key: 'hard', name: '宗師', day: 300, hunger: 1, ghost: 9, taken: 1.1, dmg: 0.9, beasts: 1.5, warn: false, room: 10, ghostRoom: 0, ghostMax: 10, ghostSan: 5, lampP: 1 / 800, cour: 1.15, god: { days: 2, floor: 26, sta: 0.3 }, bossHp: 1.45, godDmg: 1.05, bossT: { away: 1500, sum: 2400, cap: 6000 } } };
  // 死了膽氣剩幾成（v0.9.65 使用者定；原本三種難度一樣，剩四成、死在神獸魔王共工手上剩六成）：初履七成（八成）、人間五成（七成）、宗師照舊四成（六成）
  Object.assign(DIFF.easy, { keep: 0.7, bigKeep: 0.8 }); Object.assign(DIFF.normal, { keep: 0.5, bigKeep: 0.7 }); Object.assign(DIFF.hard, { keep: 0.4, bigKeep: 0.6 });
  // 魄不越來越快（v0.9.70 使用者定）：初履、逍遙的魄一直是原本的速度，第廿夜起每四夜快一成那一條只在人間、宗師（逍遙照 Object.assign 抄初履）
  DIFF.easy.ghostFlat = true;
  // 逍遙（v0.9.65 使用者定）：數值同初履（base：照難度分的表查初履那一欄）；死了不落荷包、膽氣東西都不掉，畫面變灰、半息後兩個鈕，選了復活再數三息，原地站起來（revive）；
  // 不睡不罰（noWake）；魔王戰不限時，從進去起每 XY_ASK 息問一聲要不要繼續，認輸不罰（noBossT）；閒遊的三個開關一律開、讀檔甩掉追兵或蜃不扣膽氣（calm）
  DIFF.story = Object.assign({}, DIFF.easy, { key: 'story', name: '逍遙', base: 'easy', ghost: 18, keep: 1, bigKeep: 1, revive: true, noWake: true, noBossT: true, calm: true, lampSafe: true, ghostK: 0.7, beastPeace: true, miniDmg: 0.9, miniSpd: 0.8, hunger: 0.5, warmK: 0.5, staK: 1.5, sanK: 0.5, content: 70, ghostSan: DIFF.easy.ghostSan * 0.75 });   // v0.9.80 使用者定：魄近身蝕心減四分之一（初履每息 −4 → −3）   // v0.9.79 使用者定（照建議）：飽掉得只有人間的一半（初履八成）、暖的流失減半、力回快一半、愜意掉一半、飽暖力七成就算踏實（原本九成）   // v0.9.72 使用者定：小魔王（蜃鑿齒蠱雕畢方）下手只剩九成、行動只剩八成快，命不動   // v0.9.71 使用者定：lampSafe 地上的燈不會被雨澆壞、被冰雹砸壞；ghostK 魄的行動再慢三成；beastPeace 野獸不先動手（魔王、神獸、共工、影子照舊）
  // 魄來的頭一夜（v0.9.73 使用者定，加快一點點進程）：逍遙第十八、初履第十五、人間第十二、宗師第九夜（原本逍遙與初履第廿一、人間第十三、宗師第九）；試玩照它，玩到這一夜過完
  const GHOST_OLD = { story: 21, easy: 21, normal: 13, hard: 9 };   // v0.9.73 以前的頭一夜：舊存檔讀進來說一聲；v0.9.80 起魄的數目也照它算（ghostCap）
  const DIFF_ORDER = ['story', 'easy', 'normal', 'hard'];
  // 逍遙：魔王戰每 XY_ASK 息問一聲；站起來時戰中的怪回命上限的 XY_HEAL（共工 XY_HEAL_GONG）；死後 XY_GRAY 息出鈕、選了復活數 XY_COUNT 息；站起來 XY_SAFE 息不受傷、XY_PUSH 格內的獸推開
  const XY_ASK = 3000, XY_HEAL = 0.05, XY_HEAL_GONG = 0.03, XY_GRAY = 0.5, XY_COUNT = 3, XY_SAFE = 3, XY_PUSH = 3;
  const CHENG = ['', '一', '兩', '三', '四', '五', '六', '七', '八', '九'], cheng = (x) => CHENG[Math.round(x * 10)] + '成';   // 0.3 → 三成
  const DEATH_WORDS = { '餓': '餓死了', '凍': '凍死了', '傷': '傷重而亡', '毒': '毒發身亡', '累': '力竭而亡', '溺': '沒能游上岸，溺死了' };
  const DEATH_EN = { '餓': 'starved to death', '凍': 'froze to death', '傷': 'died of your wounds', '毒': 'died of poison', '累': 'died of exhaustion', '溺': 'failed to swim ashore and drowned' };   // v0.9.86：逍遙倒下的那句
  // ghostMax：魄最多幾隻；ghostSan：魄四格內、身邊無光時每息蝕多少愜意（v0.5：人間初履 4、宗師 5，原本一律 3）
  // lampP：下雨時屋外每盞燈每息被澆壞的機率（v0.4.12 分難度：初履 1/4500、人間 1/2500、宗師 1/800）
  // cour：膽氣所有來源的加成（v0.4.13：初履 ×1.4、人間 ×1.25、宗師 ×1.15，乘完一次取整）
  // god：身上帶著神兵（九閽鳴雷、燭龍焚溟、青冥落羽，幾件也只算一重減益）時膽氣幾日一減、下限幾重、每息另掉多少力（只有宗師掉力）
  // bossHp：小魔王、大魔王、共工與影子的命（v0.8.10 使用者定：初履 ×1.12、人間 ×1.25、宗師 ×1.45，四捨五入到百）；godDmg：神兵的傷害（×1.03／1.04／1.05）
  // bossT：大魔王的時限（v0.8.10 使用者定，單位息）：走出地界連續 away、或在外累積 sum 沒回來算認輸；一場從按「進去」起最多 cap（都是五日、八日、二十日）
  // 九閽鳴雷：卅一重方可造、可掄；三格內諸獸同受其傷；隨身則膽氣二日一減、下限廿五重
  // 神兵雙傷（v0.9.33 使用者定）：三件神兵一下分形、神兩份（GOD_SPLIT 是形的那一份；海陸空的減半、一成照舊先乘），形傷照牠的甲打折、神傷照牠的守打折（glyphs.js 的 DEFENSE）；v0.9.33 的暫名是物／法、物盾／法抗，v0.9.36 定名；
  // 凡兵與彈弓只有形傷；斧破甲，只吃甲的 AXE_PIERCE；共工照海陸空的兵器成數，不另算甲守。神兵一下 GOD_CD 息（原本一息半）。名字都在 DMG_NAME
  const GOD_CD = 1.0, GOD_SPLIT = { '九閽鳴雷': 0.6, '燭龍焚溟': 0.3, '青冥落羽': 0.5 }, AXE_PIERCE = 0.5;
  const DMG_NAME = { phys: '形', magic: '神', hide: '甲', ward: '守' };   // v0.9.36 使用者定名：形傷、神傷，擋的叫甲、守（「形具而神生」，《荀子·天論》）
  const HAMMER = '九閽鳴雷', HAMMER_LEVEL = 31, HAMMER_RANGE = 3, GODS = ['九閽鳴雷', '燭龍焚溟', '青冥落羽'];
  // 對空神兵（v0.8.25）：青冥落羽，面前 BOW_RANGE 格內一隻；天上的全傷，陸上海中的只有 BOW_GROUND（使用者說過弓箭會拿去打陸海、不平衡）；
  // 射中天上的，矰尾的絲纏住牠 BOW_TIE 息（繳），落在地上近得了身，同一隻 BOW_TIE_GAP 息內纏不了第二回。九閽鳴雷打天上的也減半（v0.8.25，使用者早先定的方向）
  const BOW = '青冥落羽', BOW_RANGE = 10, BOW_GROUND = 0.1, BOW_TIE = 2.5, BOW_TIE_GAP = 10;
  // 畢方的訛火（v0.8.25）：落腳的地方燒 FIRE_T 息，踩上去每息灼 FIRE_BURN；一聲鳴，你身邊 FIRE_RAIN_N 處先冒圈、FIRE_MARK_T 息後燒起來
  const FIRE_T = 7, FIRE_BURN = 3, FIRE_MARK_T = 1, FIRE_RAIN_N = 3;
  const WIND_SEA_CUT = 0.14;   // 大風的陸海比（設計稿〈六〉）：照開島時的原始地形，青丘地界裡海佔幾成，就減幾成的 14%（命與傷害）   // 神兵隨身的減益看難度 DIFF.*.god（v0.4.13 前固定二日一減、下限廿五重、只看九閽鳴雷）
  // 農書（v0.9.19 使用者定）：四頁；物候冊來作客的、天象初見；晴耕雨讀一場雨愜意 +RAIN_READ；春分睡在有窗的屋子燕來 +SWALLOW_SAN；白露、寒露初候白天在屋外每息 GEESE_P 見雁
  const NONG_TABS = [['season', '時令', 'Seasons', '時令'], ['grain', '五穀', 'Grains', '五穀'], ['cook', '料理', 'Cooking', '料理'], ['wuhou', '物候冊', 'Nature log', '物候帳']], RAIN_READ = 8, SWALLOW_SAN = 6, GEESE_P = 0.02, HAIL_TERMS = [6, 13];
  // 節氣事件（v0.9.21 使用者定；哪幾天見 calendar.js 的 events()）：頭一天說一聲，一個太陽年一回
  const EV_TEXT = {   // 〔標題, 英文標題, 說明, 英文說明〕（v0.9.84）
    snake: ['驚蟄', 'Awakening of Insects', '「萬物出乎震，震為雷，故曰驚蟄。是蟄蟲驚而出走矣。」（《月令七十二候集解》）這三天蛇多一倍，走草叢小心。', '<span data-han>「萬物出乎震，震為雷，故曰驚蟄。是蟄蟲驚而出走矣。」</span> — “All things come forth with thunder, so it is called the Awakening of Insects: the creatures asleep in the ground are startled and come out.” (Collected Notes on the Seventy-Two Pentads) For these three days there are twice as many snakes. Mind the long grass.'],
    noMouse: ['田鼠化為鴽', 'Field mice turn into quails', '清明二候。田鼠化成了鴽（鵪鶉一類的小鳥），這一候田鼠不偷田。', 'Clear and Bright, second pentad. The field mice have turned into quail-like little birds; for this pentad no mice steal from the fields.'],
    sparrow: ['雀入大水為蛤', 'Sparrows enter the sea and become clams', '寒露二候。古人說雀飛進海裡化成了蛤（《禮記·月令》季秋寫作「爵入大水為蛤」）。到立春以前雀少見，也不啄田。', 'Cold Dew, second pentad. The ancients said sparrows fly into the sea and become clams (the Book of Rites, for late autumn: <span data-han>「爵入大水為蛤」</span>, “sparrows enter the great water and become clams”). Until the Start of Spring sparrows are scarce and leave the fields alone.'],
    wolf: ['豺乃祭獸', 'Jackals lay out their prey', '霜降初候。豺狼把捉到的獸一隻隻擺開，像在祭祀（《禮記·月令》季秋「豺乃祭獸戮禽」）。這三天狼白天也出來追鹿；追上了，鹿就擺在地上。', 'Frost’s Descent, first pentad. Jackals and wolves lay out the beasts they catch one by one, as if making an offering (the Book of Rites, for late autumn: <span data-han>「豺乃祭獸戮禽」</span>, “the jackal offers up beasts and slays birds”). For these three days wolves chase deer by day too; when they catch one, the deer is left lying on the ground.'],
    shen: ['雉入大水為蜃', 'Pheasants enter the sea and become Shen', '立冬三候。雉是野雞，古人說牠入了大水化成蜃。這一候海上的蜃多五成。', 'Start of Winter, third pentad. The pheasant is a wild fowl; the ancients said it enters the great water and becomes a Shen. For this pentad there are half again as many Shen at sea.'],
    solstice: ['冬至 · 日短至', 'Winter Solstice · The Shortest Day', '一年最長的一夜（《呂氏春秋·仲冬紀》「是月也，日短至」）。這一夜魄不出來。', 'The longest night of the year (Lüshi Chunqiu, for midwinter: <span data-han>「是月也，日短至」</span>, “in this month the day reaches its shortest”). No wraiths come out tonight.']
  };
  const TRAP_GROUND = '土草花沙田', TRAP_STA = 4;   // 陷阱（v0.9.24）：阱挖得下去的地；挖一個耗力
  const PECK_NEAR = 24;   // 雀（v0.9.21）：人二十四格內的田，換日時不另算雀啄——看得見的雀自己來啄、趕得走
  const VISITORS = [
    { k: '獺', name: '獺祭魚', when: '雨水初候', text: '獺把魚一條條擺在岸上，留了兩條給你。', hint: '雨水初候，白天在水邊。', en: 'Otters lay out fish', enWhen: 'Rain Water, first pentad', enText: 'An otter laid its fish out on the bank one by one and left two for you.', enHint: 'Rain Water, first pentad: be by the water in daytime.' },
    { k: '燕', name: '玄鳥至', when: '春分', text: '燕子在屋簷下銜泥築巢。', hint: '春分，睡在有窗的屋子裡。', en: 'Swallows arrive', enWhen: 'Spring Equinox', enText: 'Swallows build a mud nest under the eaves.', enHint: 'Spring Equinox: sleep in a house with windows.' },
    { k: '雁', name: '鴻雁來', when: '白露、寒露初候', text: '一行雁從北邊飛過，排成人字。', hint: '白露或寒露初候，白天在屋外抬頭。', en: 'Wild geese come', enWhen: 'The first pentad of White Dew or of Cold Dew', enText: 'A skein of wild geese flies over from the north in a V.', enHint: 'In the first pentad of White Dew or of Cold Dew, look up outdoors in daytime.' }
  ];
  const FIRSTS = [['snow', '初雪', 'First snow'], ['thunder', '初雷', 'First thunder'], ['hail', '冰雹', 'Hail'], ['gale', '狂風', 'Gale'], ['breeze', '和風', 'Breeze']];
  const TUTORS = { farm: [   // 〔標題, 英文標題, 內文, 英文內文〕（v0.9.84）
    ['下種', 'Sowing',
      '<p>五穀就是種。選中囊裡的穀，面向<b>田</b>按 <kbd>F</kbd> 下種——原生的田，或拿鋤面向土、草按 <kbd>E</kbd> 鋤出來的田。</p><p>每種穀有自己的節氣：黍清明到小暑、稷穀雨到大暑、菽立夏到立秋、稻芒種到大暑（田邊要有水）、麥秋分到霜降（過冬，來年小滿熟）。狀態列寫著今天的節氣。</p>',
      '<p>Grain is its own seed. Select grain in your bag, face a <b>field</b> and press <kbd>F</kbd> to sow: a field that was there from the start, or one you hoe by facing earth or grass with a hoe and pressing <kbd>E</kbd>.</p><p>Each grain has its own solar terms: broomcorn millet from Clear and Bright to Minor Heat, foxtail millet from Grain Rain to Major Heat, beans from Start of Summer to Start of Autumn, rice from Grain in Ear to Major Heat (it needs water beside the field), wheat from Autumn Equinox to Frost’s Descent (it overwinters and ripens at Grain Buds the next year). The status bar shows today’s solar term.</p>'],
    ['地力', 'Fertility',
      '<p>田有<b>地力</b>，墨色越深越厚，最多四。原生的田三、鋤出來的二；稻麥要二，黍稷菽要一。</p><p>收一次減一（菽反而加一）；空著每十五日回一點；火燒過的焦土（灰）取得草木灰，撒在田裡 +1。下種時地力三多收一把，四再多一把。</p>',
      '<p>Fields have <b>fertility</b>: the darker the ink, the richer the soil, up to four. Natural fields start at three, hoed ones at two; rice and wheat need two, the millets and beans one.</p><p>Each harvest takes one away (beans add one instead); a field left empty regains a point every fifteen days; ground scorched by fire (ash) gives plant ash, and scattering it on a field adds 1. Sow at fertility three for an extra handful, at four for one more.</p>'],
    ['看田', 'Guarding the fields',
      '<p>秀了、熟了，<b>雀</b>白天來啄（稻草人看得住），<b>田鼠</b>夜裡來偷（籬、稻草人都不管用，要<b>狸</b>：林竹間見人就躲，投一條魚也許跟你走，帶到田邊就留下守田）。</p><p>鹿、野豬、野牛走進田裡會啃：圍<b>籬</b>、開口放一扇<b>扉</b>。小暑到處暑偶有<b>蝗</b>，前一天說，田邊點燈生火保得住。霜降以後還沒熟的凍死，麥不怕。</p>',
      '<p>Once a crop is in ear or ripe, <b>sparrows</b> peck at it by day (a scarecrow keeps them off) and <b>field mice</b> steal from it by night (fences and scarecrows are no use; you need a <b>wildcat</b>: it hides from people among the trees and bamboo, may follow you if you toss it a fish, and stays to guard a field once you bring it there).</p><p>Deer, wild boar and wild oxen graze any field they walk into: put up a <b>fence</b> and leave a <b>wicker gate</b> in the gap. Between Minor Heat and End of Heat <b>locusts</b> sometimes come; you hear of it the day before, and lamps and fires beside the field save it. After Frost’s Descent anything not yet ripe freezes; wheat doesn’t mind.</p>'],
    ['收成與時令', 'Harvest and seasons',
      '<p>熟了按 <kbd>E</kbd> 收，得穀二到四把與一把草；熟了十五日不收就落穗。</p><p>穀記著收了幾日：四十五日內是<b>新穀</b>，放過一百八十日成<b>陳穀</b>，做成的菜增益不一樣。做菜先用最陳的。</p>',
      '<p>When it is ripe, press <kbd>E</kbd> to reap: two to four handfuls of grain and one of grass. Leave it ripe for fifteen days and the ears fall.</p><p>Grain remembers how long ago it was reaped: within forty-five days it is <b>new grain</b>; kept past a hundred and eighty days it becomes <b>aged grain</b>, and dishes made from each give different buffs. Cooking uses the oldest first.</p>'],
    ['做菜', 'Cooking',
      '<p>帶著<b>釜</b>（鐵二）、<b>甑</b>（鐵一竹二），火旺的灶的界面就多一欄：煮粥羹、蒸飯糕餅，五穀的菜各有<b>一頓</b>的小增益，一次只有一頓。</p><p>一時辰內配著肉、魚、果、豉吃，算<b>調和</b>，那一頓長一半。</p><p>這些都寫在右上角的「<b>農書</b>」（<kbd>K</kbd>）裡，隨時翻得到；生存之道也有。</p>',
      '<p>Carry a <b>pot</b> (two iron) and a <b>steamer</b> (one iron, two bamboo), and a blazing stove gets an extra column: boil porridge and stew, steam rice and cakes. Each dish of the five grains gives a small <b>meal</b> buff, and you have one meal at a time.</p><p>Eat it with meat, fish, fruit or fermented beans within a double-hour and it counts as <b>harmony</b>: that meal lasts half again as long.</p><p>All of this is in the <b>Almanac</b> at the top right (<kbd>K</kbd>), to look up any time; The Way to Survive has it too.</p>']
  ] };
  const CLAY_P = 0.3, CLAY_BOG_P = 0.5, JAR_SLOTS = 12;
  const ACH_SCAN = 2, ACH_POP_MS = 5000, ACH_FISH = ['何羅魚', '鰼鰼魚', '冉遺魚', '鯥', '赤鱬', '文鰩魚', '陵魚'];   // 成就（v0.9.54）：幾息看一次狀態、通知停多久、山海魚譜那七種
  // v0.9.69 字民與村（使用者定，docs/DAILY.md〈五十四〉）：用屋子寫《說文》的會意字。字與偏旁只收繁簡一體、原文核過的（四部叢刊本《說文解字》，Kanripo KR1j0018）。
  // 字的效果哪裡都寫得成；字民只在本島廢村的「村地」（村井方圓 CUN_R 格）出來、住下
  const CUN_R = 20, XIU_T = 3, XIU_STA = 2, XIU_SAN = 0.1, XIU_TREES = '木林柘', MOON_ALT = 0.05, MOON_ILLUM = 0.2, ZI_LEAVE = 3, ZI_GROW = 0.1, ZI_RAIN = 6, ZI_RAIN_FX = 14, ZI_NEAR = 40;
  const ZI_GRAINS = ['稻', '黍', '稷', '麥', '菽'];
  const WRIT = {   // sw：《說文》原文；how：怎麼寫成；does：寫成了有什麼用；ask：字民提點的話；英文在 enSw（sw 的英譯，原文照留）、enNote、enHow、enDoes、enAsk（v0.9.84，tf() 讀）
    '休': { sw: '息止也。从人依木。', how: '你（人）靠著一棵木站著不動幾息', does: '力回得快一倍，愜意慢慢回', ask: '人靠著木站一會兒，就是「休」。',
      enSw: 'To rest. From a person leaning on a tree.', enHow: 'you (the person) stand still for a few seconds leaning on a tree', enDoes: 'stamina recovers twice as fast, and ease slowly returns', enAsk: 'A person leaning on a tree for a while: that is <span data-han>休</span>, rest.' },
    '明': { sw: '照也。从月从囧。', note: '《說文》收在「朙」字下，又說「明，古文朙从日」。囧，《說文》：「䆫牖麗廔闓明。象形。」就是窗。', how: '晴夜月亮升起，你在有窗的屋裡', does: '那一夜屋裡不算沒燈（魄在附近也不扣愜意），睡覺時窗的好處加倍', ask: '晴夜月亮出來，有窗的屋裡就「明」了。',
      enSw: 'To shine. From the moon and a window.', enNote: 'Shuowen lists it under <span data-han>朙</span>, and adds <span data-han>「明，古文朙从日」</span>: the old form is written with the sun. Of <span data-han>囧</span> it says <span data-han>「䆫牖麗廔闓明。象形。」</span>, “a lattice window letting in the light; a picture of it”: a window, in other words.', enHow: 'on a clear night with the moon up, you are in a house with a window', enDoes: 'that night the house doesn’t count as unlit (wraiths nearby cost no ease), and windows help your sleep twice as much', enAsk: 'When the moon comes out on a clear night, a house with a window becomes <span data-han>明</span>, bright.' },
    '囷': { sw: '廩之圜者。从禾在囗中。圜謂之囷，方謂之京。', how: '籬圍一圈、不加頂，裡面擺一口甕，甕裡裝穀', does: '那甕裡的穀不再變老：新穀一直是新穀，也不會放成陳穀', ask: '禾在囗中是「囷」：籬圍一圈不加頂，擺一口裝穀的甕。',
      enSw: 'A round granary. From grain inside an enclosure. Round ones are called qun, square ones jing.', enHow: 'you ring a storage jar of grain with fence and leave it unroofed', enDoes: 'the grain in that jar no longer ages: new grain stays new and never turns old', enAsk: 'Grain inside an enclosure is <span data-han>囷</span>: ring a storage jar of grain with fence and leave it unroofed.' },
    '字': { sw: '乳也。从子在宀下，子亦聲。', how: '把偏旁「子」擺進村裡的一間屋（宀，《說文》：「交覆深屋也。」）', does: '第一個字民走出字典', ask: '',
      enSw: 'To nurture. From a child under a roof; the child also gives the sound.', enHow: 'you set the radical <span data-han>子</span> (child) inside a house in the village (<span data-han>宀</span>, a roof; Shuowen: <span data-han>「交覆深屋也。」</span>, “a deep house, roofed over”)', enDoes: 'the first of the Zi folk walks out of the dictionary', enAsk: '' }
  };
  const RARE = ['龜', '狸', '鮫', '蜃', '齒', '雕', '畢', '青龍', '白虎', '朱雀', '玄武'], SEASONS = ['春', '夏', '秋', '冬'], XIU_ALT = 25, XIU_NEAR_TOP = 4;   // 見聞錄（v0.9.21）：少見的生靈、四季、觀星記下高過二十五度的宿
  // 鮫人與鯤（v0.9.21 使用者定：兩個都做；構思見 docs/DAILY.md〈十一〉）
  const JIAO_P = 0.3, JIAO_R = [6, 12], JIAO_NEED = { '棉': 3, '麻': 3 }, JIAO_WATCH_R = 8, JIAO_VIGIL = 0.85, JIAO_STAY = 0.4, JIAO_SWIM = 0.8;   // 南邊的夜裡三成碰得上；織一回棉麻各三；守夜：她在的時候八格內守著八成五、她待了夜裡四成以上；鮫綃落水倒數慢五分之一
  // 騎鵬一程（v0.9.26 使用者定）：飛 FLIGHT_T 息（現實的秒，世界的時辰不走）到南冥（紙的南邊 KUN_NORTH + PENG_SOUTH 處）；沿路方圓 FLIGHT_SEEN 格記進大地圖；落腳處找 PENG_SEEK 格（船）、PENG_SEEK_LAND 格（岸）
  const FLIGHT_T = 16, FLIGHT_SEEN = 14, PENG_SOUTH = 0.08, PENG_SEEK = 120, PENG_SEEK_LAND = 200;
  // v0.9.31 使用者定（南冥落腳的乙＋丁）：目標的 x 離青丘（大風的地界，就在南冥正中）的中心不到 PENG_AVOID 格就推到 ±PENG_AVOID；落腳處一定在南冥（y > 0.7R）；落地說一聲青丘在哪個方向
  const PENG_AVOID = 170;
  // v0.9.32 使用者定（丙）：還沒斃的大魔王，戰場外再留 PENG_MARGIN 格不落腳（帶船時最近的水常是青丘外圍那圈海）
  const PENG_MARGIN = 30;
  const KUN_NORTH = 0.7, KUN_P = 0.08, KUN_DRY = 2, KUN_GROW = 240, KUN_SEE_GAP = 25, KUN_SEE_P = 0.35, KUN_SIZE = [2, 5, 12, 40], KUN_FISH = { n: '鯤', reels: 1 };   // 北冥：紙的北邊七成以外；深海上鉤一成不到是鯤；離水兩日乾；放回去二百四十日後的六月化鵬；看見影子的間隔、機會、影子幾格   // 窯與陶（v0.9.21）：淡水邊鋤出埴的機會、沼裡鋤的機會；甕十二格
  const HAIL_GAP = 2, HAIL_HURT = 2;   // 冰雹（v0.9.19）：屋外每兩息挨一下
  const IDLE_KEYS = [['ghost', '魄不再越來越快', 'wraiths stop getting faster', '魄がだんだん速くならない'], ['purse', '荷包不過期', 'purses never expire', '巾着が期限切れにならない'], ['death', '死了不減膽氣', 'no courage lost on death', '死んでも胆力が減らない']];   // 閒遊（v0.9.19）
  const CAT_TAME = 0.5, CAT_MAX = 6;   // 狸（v0.9.19）：投一條魚一半機會跟你走；守田的最多六隻
  const TAME_CHANCE = [0.35, 0.25, 0.10], EAGLE_FEED = 40, TURTLE_PEACE_DAYS = 5;   // 馴鷹的機率看已經跟著幾隻；餵魚回力；龜卜吉兆幾日無魄
  // 膽氣：第 n 重升到 n+1 重要 20×(1+0.1n)² 點：20、24.2、28.8、33.8、39.2……八重共 300，十重 437，卅一重 4371
  const LEVEL_UNIT = 20;
  const rnd = (x) => (x < 0 ? -Math.round(-x) : Math.round(x));   // 四捨五入（負數也是「五入」到離零遠的那邊，零頭來回才不偏）
  const fmt = (n) => String(rnd(n));   // 顯示用：玩家看得到的數一律整數（v0.6.8 使用者定）；計算一律精確到小數點後四位（U.r4）；一再出現的數（傷害、回復、膽氣）走 game.shown() 把零頭攢著
  const levelCost = (n) => U.r4(LEVEL_UNIT * (1 + 0.1 * n) * (1 + 0.1 * n));   // v0.6.2 起不取整：20、24.2、28.8、33.8、39.2、45、51.2……   // 四捨五入到個位：20、24、29、34、39、45、51、58、65、72、80……
  const CUM = [0]; for (let n = 0; n < 120; n++) CUM.push(U.r4(CUM[n] + levelCost(n)));
  // 衣甲：五件一套，一百八十日勻速穿破；十五息內挨打越多壞得越快，且會累加
  const SLOT_ORDER = ['襯', '褲', '甲', '盔', '靴', '帽'], ARMOR_SLOTS = ['襯', '褲', '甲', '盔', '靴'], ARMOR_LIFE = 180, HIT_MULT = [1, 1.05, 1.12, 1.2, 1.5];
  // 一件燒幾息（v0.5.1 重訂：使用者給煤 150、草 30、果 45、木 105、棉 75、精煤 900，其餘照比例往下調）；灶與鼎的火最多存 999 息
  const FUEL = { '煤': 150, '精煤': 900, '木': 105, '竹': 60, '果': 45, '棉': 75, '麻': 70, '草': 30, '花': 25, '棧': 90 };   // v0.8.22 橋併進棧
  const TURTLE_SAN = 30;                      // 殺龜不祥：愜意掉三十
  // 雪域（v0.4.12）：離雪 SNOW_R 格內待超過 SNOW_GRACE 息，暖開始多掉，越待掉越快（起步每息 SNOW_RATE，每多待一息再加 SNOW_RAMP，封頂 SNOW_MAX）；
  // 烤的東西下肚有熱氣：HEAT_PER_MEAL 息內凍不傷命，累積到 HEAT_CAP 為止
  // v0.7 外島的地形：漠白天力不回反掉、夜裡更冷；熔岩一格內燙傷；溫泉泡著回命回愜意；洞窟白天也黑；第一次登上一座外島長膽氣
  const DESERT_STA = 0.4, DESERT_COLD = 0.8, LAVA_BURN = 1.5, SPRING_HP = 1, SPRING_SAN = 0.3, CAVE_DARK = 0.88, ISLE_COUR = 10;
  // v0.8.4 四方地界：第一次到的時候說的話（地方怎麼種見 glyphs.js 的 ZONE_DEFS）
  const ZONE_TEXT = {   // 〔說明, 英文〕（v0.9.84：英文照留原文，後面附英譯）
    '青龍': ['方圓幾十格不見一塊地，水深得發黑。東海青龍就盤在這裡。',
      'For dozens of tiles there is no land at all, and the water is so deep it looks black. The Azure Dragon of the East Sea lies coiled here.'],
    '修蛇': ['一圈礁石圍著一大片湖，水是淡的，礁上留了四個口子給船進出。《淮南子·本經訓》說羿「斷修蛇於洞庭」。',
      'A ring of reefs encloses a great lake of fresh water, with four gaps left in the reef for boats. The Huainanzi says that Yi <span data-han>「斷修蛇於洞庭」</span>, “cut Xiushe apart at Dongting.”'],
    '封豨': ['桑樹成林，林心一塊空地，地上有很深的蹄印。《淮南子·本經訓》：「禽封豨於桑林。」',
      'Mulberries grow into a forest; at its heart is a clearing with deep hoofprints in the ground. <span data-han>「禽封豨於桑林。」</span> — “He took Fengxi in the Mulberry Forest.” (Huainanzi)'],
    '大風': ['高原草野，島邊一片澤，風颳得人站不穩。《淮南子·本經訓》：「繳大風於青丘之澤。」',
      'High grassland with a marsh at the island’s edge, and a wind that nearly knocks you off your feet. <span data-han>「繳大風於青丘之澤。」</span> — “He shot down Dafeng with a corded arrow on the marsh of Qingqiu.” (Huainanzi)'],
    '白虎': ['白石嶙峋的嶺，嶺上有鐵。夜裡聽得見虎嘯，卻不見虎。',
      'A ridge of jagged white rock, with iron in it. At night you hear a tiger roar, but never see one.'],
    '朱雀': ['滿地紅花，外圍有溫泉。〈南山經〉說丹穴之山有鳥，「五采而文，名曰鳳皇」。',
      'Red flowers everywhere, with hot springs around the edge. The Classic of the Southern Mountains says a bird lives on the Mountain of the Cinnabar Cave, <span data-han>「五采而文，名曰鳳皇」</span>, “patterned in the five colours; its name is the phoenix.”'],
    '玄武': ['北海上的一座洲，林深，水邊有淡水的潭；島心一塊石頭很久沒動。',
      'An isle on the northern sea, deep in forest, with freshwater pools by the shore; at its heart is a stone that has not moved in a long time.'],
    '共工': ['一圈大山圍著一塊盆地，東南缺了一口，像被什麼撞斷的。《淮南子·天文訓》：「怒而觸不周之山，天柱折，地維絕。」',
      'A ring of great mountains around a basin, with a gap broken out of the southeast, as if something had rammed it. <span data-han>「怒而觸不周之山，天柱折，地維絕。」</span> — “In his fury he butted Buzhou Mountain; the pillar of heaven broke, the cord of the earth snapped.” (Huainanzi)'],
  };
  const SNOW_R = 5, SNOW_GRACE = 5, SNOW_RATE = 1, SNOW_RAMP = 0.1, SNOW_MAX = 4, HEAT_PER_MEAL = 90, HEAT_CAP = 150;
  // v0.9.15 天氣（使用者定；天氣本身在 world.js）：雪天在屋外站著不動 SNOW_STILL 息，暖每息多掉 SNOW_STILL_WARM、力不回反掉 SNOW_STILL_STA（屋裡、火邊不算）；
  // 和風（只在晴天）在三十八格以內的屋子外面每 BREEZE_GAP 息愜意 +BREEZE_SAN；狂風每息 GALE_PUSH_P 的機會把人往風向吹一格（海上 GALE_SEA 格、地界裡一樣），
  // 每 GALE_WINDOW 息最多 GALE_MAX_PUSH 回，三十八格以內的屋子裡吹不著；雷雨每 BOLT_GAP 息在你方圓 BOLT_R 格內落一道雷（先亮 BOLT_WARN 息），
  // 三乘三內：魄煙滅、人挨 BOLT_HURT（灼，衣甲不減）、獸挨 BOLT_DMG（劈死的什麼也不留；大魔王、小魔王、影子只傷不死；神獸不挨）；三十八格以內的屋子、洞窟裡打不到
  // v0.9.91 浪（使用者定）：小浪叫湧（起得少），大浪叫濤（起得極少，只在離陸地 BILLOW_LAND 格外的深海）。浪是一排字，順著方向往前推；碰到你坐的船就把船推開：
  //   孤帆被濤推兩格、被湧推一格，方舟只被濤推一格（WAVES[].push）。方向照季節：春東風、夏南風、秋西風、冬北風（浪往下風走），一半的機會偏四十五度；起狂風照風向。
  //   每息在人四周 WAVE_R 格內的海上擲一次（SWELL_P、BILLOW_P）；不存檔，讀檔就散
  const SWELL_P = 0.05, BILLOW_P = 0.005, WAVE_R = 26, BILLOW_LAND = 15, WAVE_BOSS_K = 2;   // v0.9.92 使用者定：還沒斃的修蛇戰場裡湧與濤都起得多一倍（洞庭是淡水湖，浪在戰場裡的海上）
  //   浪頭照現實的海浪（使用者：不是一根直線、也不會這麼短）：沿一條弧線——中間領先、兩端往後彎，帶一點起伏（bow、wobble）；湧一組兩三道平行地來（rows、gap），
  //   濤是一道長長的大浪、兩排厚；兩端收細（畫得小、淡，濤的浪身只到離端兩格）。一道浪（連同一組湧）只推船一次
  const WAVES = { '湧': { len: [12, 20], rows: [2, 3], gap: 4, bow: [0.8, 2.2], step: 0.5, run: [12, 18], push: { '孤帆': 1, '方舟': 0 } },
    '濤': { len: [20, 30], rows: [1, 1], gap: 0, bow: [2, 4.5], step: 0.35, run: [16, 24], push: { '孤帆': 2, '方舟': 1 } } };
  const SNOW_STILL = 20, SNOW_STILL_WARM = 2, SNOW_STILL_STA = 0.4, BREEZE_GAP = 5, BREEZE_SAN = 2, GALE_PUSH_P = 0.05, GALE_WINDOW = 10, GALE_MAX_PUSH = 2, GALE_SEA = 2;
  const BOLT_GAP = [3, 7], BOLT_R = 14, BOLT_WARN = 1, BOLT_HURT = 20, BOLT_DMG = 60, GODS4 = ['青龍', '白虎', '朱雀', '玄武'];
  const BOLT_TIER = [1, 0.6, 0.3], BOLT_TIER_NAME = ['正中', '十字', '四角'];   // 落雷分三檔（v0.9.15 使用者定）：正中、上下左右、四角；人 20／12／6、獸 60／36／18，魄不分檔一律煙滅
  const boltTier = (dx, dy) => { const ax = Math.abs(dx), ay = Math.abs(dy); return ax > 1 || ay > 1 ? -1 : ax + ay; };   // 0 正中、1 十字、2 四角、-1 不在三乘三裡
  // v0.9.16 觀星（使用者定）：T 抬頭，畫面從俯視地面轉成仰望天空（GAZE_T 息的動畫，低頭反過來）；屋裡、洞裡、水裡、戰中看不了；
  // 挨了打就低頭；夜裡晴天看著星，每 GAZE_SAN_GAP 息愜意 +GAZE_SAN
  const GAZE_T = 1.6, GAZE_ALT = 52 * Math.PI / 180, GAZE_ALT_MIN = 4 * Math.PI / 180, GAZE_ALT_MAX = 89.5 * Math.PI / 180, GAZE_PAN = 70 * Math.PI / 180, GAZE_SAN = 1, GAZE_SAN_GAP = 5;
  const GAZE_CULTURES = [['cn', '星官'], ['west', '星座'], ['none', '不連線']];
  // v0.9.17 垂釣（使用者定：撒網只撈淺水，垂釣釣中層與深海，兩樣不重疊）：浮子落在面前 ROD_REACH 格內的第二格水上（沒有就第一格）；
  // 離岸 ROD_SHORE 格內的海、池、湯算淺水，竿不拋；等 ROD_WAIT 息（晨昏快四成、下雨快一成五）浮子沉 ROD_BITE 息，這時按 F 才上鉤；
  // 要收幾下的魚：每下耗力 ROD_STA、線繃 +ROD_PRESS，魚每 ROD_PULL 息扯一回 +ROD_TUG，線繃每息退 ROD_EASE，繃到 1 線斷（竿耗 ROD_BREAK），
  // ROD_IDLE 息不收魚就掙脫。雷雨天拿著竿，落雷有 ROD_BOLT_P 的機會落在你頭上。夜裡在深海行船，每 FLY_GAP 息有 FLY_P 的機會一尾文鰩魚飛上船
  const GRAIN_NEW = 45, GRAIN_OLD = 180, CUT_NEW = 0.7, CUT_OLD = 0.85;   // 時令（v0.9.19）：收了不到四十五日的穀是新穀，菜的增益少三成；放過一百八十日是陳穀，只少一成五（「不時，不食」）
  const MEAL_FU_CAP = 15;   // v0.9.19 使用者定：「服了？服了！」只容十五頓增益（烤奇魚、五穀的菜），吃第十六頓前要按兩次
  const SNOW_CALM_NIGHTS = 10;   // v0.9.18：開局頭十天下雪的夜裡沒有魄（`snowCalm()`）
  const ROD_REACH = 4, ROD_SHORE = 2, ROD_WAIT = [5, 12], ROD_BITE = 1.2, ROD_STA = 3, ROD_PRESS = 0.34, ROD_PULL = [1.2, 2.8], ROD_TUG = [0.2, 0.38], ROD_EASE = 0.45, ROD_IDLE = 6, ROD_BREAK = 8, ROD_BOLT_P = 0.5;
  const DEEP_PLAIN = 0.75, PLAIN_FISH = { n: '魚', reels: 1 };   // v0.9.18：深海垂釣七成五是淺水的魚、兩成五是深海魚
  const ROD_SAN = 1, FLY_GAP = 20, FLY_P = 0.04, LAYER_NAME = { shallow: '近岸的淺水', mid: '中層', deep: '深海' }, LAYER_EN = { shallow: 'shallows', mid: 'middle waters', deep: 'deep sea' };
  const GALE_TEXT = '人會被往風向吹（陸上一格、海上兩格，每十息最多兩回），墟可能被吹倒、稻草人可能被吹走；三十八格以內的屋子裡吹不著。';
  // 魄（v0.5）：手裡的光被吹熄後 SNUFF_TIME 息才點得著；魄兩格內燈帽的蠟燭燒 HAT_GHOST_BURN 倍；
  // 屋裡（covered）沒燈、ROOM_DREAD_R 格內有魄，愜意每息掉 ROOM_DREAD；第 GHOST_FAST_NIGHT 夜起每四夜魄快一成，最多快 GHOST_FAST_MAX 倍
  const SNUFF_TIME = 8, HAT_GHOST_BURN = 3, ROOM_DREAD = 0.5, ROOM_DREAD_R = 8, GHOST_FAST_NIGHT = 20, GHOST_FAST_MAX = 2;
  // 魄跟著夜長（v0.9.25）：一夜比春分秋分長（夜佔一天 NIGHT_EVEN 以上），魄的上限乘 NIGHT_EVEN ÷ 這一夜的長，四捨五入；冬至前後人間初履八隻變七隻、宗師十隻變九隻，一夜裡魄的總量跟春分秋分差不多。夜短的夏天不加
  const NIGHT_EVEN = 0.5;
  // 彈弓（v0.5.2）：九格內、面前五十度、一下六（再乘攻擊倍率）、間隔 0.8 息、一顆石子；被打的獸惱 PROVOKE_TIME 息；站在台上越得過磚
  // 台：撲上來的獸撞在台邊，掉命上限的 PLATFORM_RECOIL、慢 PLATFORM_SLOW 息
  const SLING_RANGE = 9, SLING_DMG = 6, SLING_CD = 0.8, SLING_PREY = '鹿狸虎豹狼蛇蛛蟾鷹龜蜃豬牛齒雕豨畢雀', SPARROW_SCARE = 30, SPARROW_HIT = 0.25, PROVOKE_TIME = 20, PLATFORM_RECOIL = 0.1, PLATFORM_SLOW = 5;
  const SAN_REST = 0.1, CONTENT_AT = 90;   // 飽、暖、力都在九成以上：愜意不掉，反而每息回 0.1×倍率（v0.5.1）
  const CRUSH_PEBBLES = 2, STONE_TOOLS = ['石刀', '石鎬', '石鋤', '石劍', '石斧', '石戈'];   // 舊石器磨回石子（v0.6.4）
  const FARM_KINDS = '鎬鋤斧';
  // 兵器有形（v0.9.27 使用者定：只改形、不改數）：刀橫掃面前三格、劍直刺兩格、戈往前突刺三格（使用者定：前兩格照原本的傷害、第三格戈尖 GE_TIP 一半，跟劍分開）；斧一下 AXE_K 倍、揮得也慢 AXE_K 倍（每息的傷害不變）
  // 每隻挨中的照一下的數值算，同一隻（大身子的魔王）一揮只算一下；旁邊那幾格只打敵對的、惹惱了的與魔王影子，不會順手砍到半友好的獸
  // v0.9.31 使用者定：戈長柄收回慢，冷卻 GE_CD（刀劍 0.45）——每下傷害不動，近身連砍刀贏、先手搆遠戈贏，不讓戈全面壓過刀
  const GE_CD = 0.6;
  const AXE_K = 1.5, GE_REACH = 3, GE_TIP = 0.5, GE_NUM = ['', '', '兩', '三'], DIVINE = ['青龍', '白虎', '朱雀', '玄武'], SIDE_ANGRY = 20, RING8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], SIDE_SKIP = '魄魚雀龍鮫字';
  const PATH_R = 40, PATH_NODES = 6000;   // 滑鼠點格子走過去（v0.6.5）：找路只在人四十格內、最多試六千格   // 具欄分兩段（v0.6.4）：武器（刀、劍、彈弓、神兵）在前、農具（鎬、鋤、斧）在後，共用原來的格數；P 換武器、O 換農具
  const REGRIND_CAP = 8, MEND_STA = 3, CAST_COST = [1, 2, 4, 7];   // CAST_COST：撒一網網到 0／1／2／3 條以上各耗幾點耐久   // 1、2、4、8 法則的上限：重磨的石子、加固漁網的棉麻（MEND_STA 是面向網按 F 加固的耗力）                      // 同一把工具重磨：第一次石子一、再來二、四、八，八為上限（rg 記在那把工具上）
  const CLOTH_FUEL = 50;                      // 舊布製品（內襯、布褲、布甲、布帽、布靴）丟進灶裡當柴：一件五十息（v0.5.1 前一百二十）
  const FAT_P = 0.35, OIL_PER_BAG = 8;   // 斃野豬、野牛得一份油脂的機會（真隨機；v0.6 是 25%，v0.8.3 改 35%）；油脂要裝在麻布包裡，一包八份
  // 沼澤（v0.6）：站在沼上力每息多掉 BOG_STA（扣掉平常的回復，淨掉約一點五）、暖掉 BOG_WARM；力耗光就跟累倒一樣掉命。搭上棧就沒事
  const BOG_STA = 2.0, BOG_WARM = 0.6;
  // 窗（v0.6）：睡覺的屋子四面磚門窗裡，窗佔的比例到這幾檔，睡一覺愜意多回幾成（基本 +20）；比例由使用者裁定
  // v0.6.2 使用者定：窗數 ÷ 屋內面積大於 1/9、1/7、1/5，當次睡眠愜意多回 5%、12%、20%；而且之後一整天愜意回得快 5%（SAN_BOOST）
  // 人造物可以直接放在草、花、田、路上（v0.6.2）：一半機會順手收到底下的草、花或土
  const GREEN = '草花田路', GREEN_P = 0.5, GREEN_YIELD = { '草': '草', '花': '花', '田': '土', '路': '土' };
  const SLEEP_SAN = 20, WINDOW_SAN = [[1 / 5, 0.20], [1 / 7, 0.12], [1 / 9, 0.05]], SAN_BOOST = 0.05, SILK_SAN = 1.1;   // SILK_SAN：穿絲衣愜意回得快一成（v0.9.66）
  // 屋有其用（v0.9.26 使用者定）：睡在「居」裡愜意多 HOME_SAN；屋裡的擺設（屏、案、几、盆景）每樣再多 DECOR_SAN；門上掛了匾，每天頭一回進門愜意 +PLAQUE_SAN；題匾一批挑 PLAQUE_PICK 個
  const HOME_SAN = 5, DECOR_SAN = 1, PLAQUE_SAN = 1, PLAQUE_PICK = 6;
  // 屋有其序（v0.9.30 使用者定）：擺設照件數（同一樣最多兩件，World.ROOM.per）＋擺得其所的件數，每件 DECOR_SAN，加起來最多 DECOR_CAP；
  // 倉裡有兩件以上的櫃甕、裝了 GRANARY_FULL 以上的格子，是「倉廩實」：每天頭一回進倉愜意 +GRANARY_SAN
  const DECOR_CAP = 6, GRANARY_FULL = 0.75, GRANARY_SAN = 1;
  const ROOM_TEXT = {
    '居': ['認出是「居」', 'This is a home',
      '這間屋子有床、有灶、有櫃（或甕），是「居」：在這裡睡一覺，愜意多 +' + HOME_SAN + '。屋裡的擺設（屏、案、几、盆景）每件再 +' + DECOR_SAN + '（同一樣最多算兩件）；擺得其所的再 +' + DECOR_SAN + '——几、案、盆景靠窗，屏立在進門第二格；擺設加起來最多 +' + DECOR_CAP * DECOR_SAN + '。',
      'This house has a bed, a stove and a chest (or a storage jar): it is a home (<span data-han>居</span>). Sleep here for +' + HOME_SAN + ' extra ease. Each furnishing in the room (screen, long table, low table, potted flowers) adds +' + DECOR_SAN + ' more (at most two of a kind count); one set in its proper place adds another +' + DECOR_SAN + ': low table, long table and potted flowers by a window, the screen on the second tile inside the door. Furnishings add up to +' + DECOR_CAP * DECOR_SAN + ' at most.'],
    '丹房': ['認出是「丹房」', 'This is an alchemy room', '這間屋子有鼎、有燈，沒有床，是「丹房」：屋裡的鼎，柴燒得慢四分之一。（煉丹的成數不變）', 'This house has a cauldron and a lamp but no bed: it is an alchemy room (<span data-han>丹房</span>). Its cauldron burns fuel a quarter more slowly. (Elixirs succeed no more often.)'],
    '倉': ['認出是「倉」', 'This is a granary', '這間屋子只放著櫃、甕，沒有床、灶、鼎、窯，是「倉」：倉裡的櫃跟甕一樣，穀變陳慢一半、果不醉；什麼都裝得下。倉裡有兩件以上的櫃甕、四分之三的格子都裝了東西，是「倉廩實」：每天頭一回進倉愜意 +' + GRANARY_SAN + '。', 'This house holds only chests and storage jars, with no bed, stove, cauldron or kiln: it is a granary (<span data-han>倉</span>). Its chests work like storage jars, so grain ages half as fast and fruit doesn’t ferment, yet they hold anything. With two or more chests or jars and three quarters of their slots filled, the granary is full: the first time you step in each day, ease +' + GRANARY_SAN + '.']
  };   // 〔標題, 英文標題, 說明, 英文說明〕（v0.9.84）
  const KILL_ONLY_LEVEL = 22, KILL_DAY = 0.8, KILL_NIGHT = 1.05;   // 廿二重起膽氣只從斃敵對生靈得來（製作採集讀碑都不長）；斃敵的膽氣白日八成、夜裡加半成（四捨五入）
  const WARN_LIGHT = 0.5, WARN_POP = 0.25;    // 五條數值不到五成亮燈、不到四分之一彈窗提醒（回到五成以上才會再提醒）
  const WEAR_CAP = 6, REPAIR_WM = 1.5, HAT_FUEL = 500;   // 燈帽一根蠟燭燒幾息（v0.9.61 使用者定：壽命 +25%，400 → 500）
  const RENEW_AT = 0.5;   // 有耐久的東西（衣甲、工具、漁網、燈帽）要用過一半（剩不到五成）才能翻新、修補、重磨、加固（v0.7.1 使用者定）
  // 修鐵器與鎢鋼器（v0.6.3 使用者定）：同一件第 n 次修。鐵器（鐵甲盔靴、鋼具）鐵 1、2、4、8；鎢鋼器（鎢鋼甲盔靴、鎢鋼具）鐵一、鐵二、鐵三鎢鋼一、鐵六鎢鋼二；之後都照最後一檔
  const IRON_FIX = [1, 2, 4, 8], TUNG_FIX = [{ '鐵': 1 }, { '鐵': 2 }, { '鐵': 3, '鎢鋼': 1 }, { '鐵': 6, '鎢鋼': 2 }], GOD_FIX = 2;   // 神兵修理是鎢鋼的兩倍（料、力、飽，v0.6.5）
  // 魄煙滅（v0.6.5 使用者定）：夜裡人在屋外，地上的光或龍每煙滅一隻魄，膽氣長「這一重」的 1%（比例，不乘難度）；燈帽每煙滅一隻少兩息
  const GHOST_COUR = 0.01, GHOST_HAT_COST = 2;
  const FOG_TOLL = 0.1, FAN_REACH = 3;
  // 海：船分孤帆與方舟（大小、命、船頭首骨格數在 G.SHIPS）。修船每次回滿命的 SHIP_REPAIR_FRAC，第 n 次修要 n 塊木板。
  // 船毀了落水，SWIM_TIME 息內游上岸，否則溺死；游泳時飽、愜意、力的消耗 ×SWIM_DRAIN、力不回反掉，武器傷害 ×SWIM_DMG。
  // 燭龍焚溟在船上揮，自己的船也挨傷害的 GOD_SELF；膽氣不滿 SEA_WARN_LEVEL 重（卅一重，神兵的門檻）出海先問；讀檔時海上還有沒解決的蜃，膽氣減 SEA_PENALTY 重
  // v0.8 東海青龍：帶蜃珠求教過，孤帆、方舟（停著的也算）自己回命，SHIP_MEND_DAYS 日回滿
  const SHIP_MEND_DAYS = 2;
  // v0.8.2（使用者定）：小龍、小虎、雛鳳不是跟著走的生靈，是右上角膽氣環外面那圈「魂環」的三分之一（青龍、朱雀、白虎各一）；
  // 青龍另給「水性」：落水的倒數走得慢四分之一（SWIM_AZURE，六十息撐八十息）；以後魔王戰的溺傷也減四分之一
  const SWIM_AZURE = 0.75;   // v0.8.3：水性另把落水的減益減半（swimK()：三項掉得快的倍數、力往下掉、步子慢、武器打折都只算一半）
  // v0.8.2 落水：倒數歸零時，囊裡有木板就抱一塊，多撐 PLANK_SWIM 息（一塊一塊用）
  const PLANK_SWIM = 8;
  // v0.8.3 落水時放船下水（使用者定）：選中囊裡的孤帆或方舟按 F，撐 DEPLOY_SEC 息（初履三、人間四、宗師五）才上得了船，這段時間照樣倒數、一動就前功盡棄；
  // 一回落水（到上岸為止）最多放 DEPLOY_MAX 艘；船身每格都要是水、沒被別的船佔著
  const DEPLOY_SEC = { easy: 3, normal: 4, hard: 5 }, DEPLOY_MAX = 3;
  // v0.8.19 使用者定：船不佔囊，放在右下角的船艙，身上最多帶 HOLD_MAX 艘（在海上也一樣）；修船照 SHIP_FIX：第 n 次的料、最多幾次、每次修回命上限的幾成（初履照人間）
  // v0.8.21 使用者定：深水加速還要方圓 SEA_CLEAR 格裡沒有蜃（獸首骨把蜃嚇到八格外）；方圓 SHIP_CAP_R 格裡最多停 SHIP_CAP 艘船、大魔王地界裡最多 SHIP_CAP_BOSS 艘，再放一艘就是最早下水的那艘消失（先說一聲）
  const SEA_CLEAR = 7, SHIP_CAP = 4, SHIP_CAP_R = 30, SHIP_CAP_BOSS = 3;
  // v0.8.21 使用者定：傳送。第一次親自踏上一處地界或外島，就在島心附近立一棵（東邊的地界扶桑、西邊的若木，其餘建木；龍淵、洞庭這種全是水的，傳送點在水的正中、沒有樹）；
  // 惜字亭與各處的樹互傳：面向按 E 選一處，耗符紙一、力十、飽八；魔王戰中、試煉中、落水、在船上不能傳；還沒斃的大魔王的地界傳不進去；傳到水上要從船艙選一艘船
  const GATE_COST = { sta: 10, food: 8 }, GATE_GLYPH = { '扶桑': '桑', '若木': '若', '建木': '建' }, GATE_EAST = ['修蛇', '青龍'], GATE_WEST = ['封豨', '白虎'];
  const RENAMED = { '大船': '孤帆', '蜃碎片': '蜃殘體', '橋': '棧', '彤弓素矰': '青冥落羽' };   // v0.4 的大船就是現在的孤帆；v0.8.4 蜃碎片改叫蜃殘體；v0.8.22 橋併進棧；v0.8.31 對空神兵改名
  const renameItems = (list) => { for (const it of list || []) if (it) { if (RENAMED[it.n]) it.n = RENAMED[it.n]; if (it.store) renameItems(it.store); } };   // 櫃與灶裡裝著的也一併改
  const SAIL_FAST = 2.5, SHEN_NEAR = 48;   // v0.9.6 使用者定：船快 2.5 倍；海上浮著一頭蜃（四十八格內，走遠到這麼外蜃就散了）就退回原本的速度；還沒斃的大魔王地界裡也不快（照 DEEP_SAIL 的規矩）
  // 不寐（v0.9.59 使用者定）：醒著的日子照日數算（p.awake），睡一覺歸零、重生歸零；開局頭三日（第一到第三日）不算；在還沒打完的大魔王戰中（人在地界裡）與試煉中只算四成（條件拉長 2.5 倍）。
  // 醒滿三日（醒著第四日）起罰一倍，之後每多醒一日加一倍，最多五倍；初履、人間、宗師一樣（逍遙 noWake 不罰），試玩、閒遊照罰，測試格不罰。
  // 一倍是：力回慢 WAKE_STA、愜意每息多掉 WAKE_SAN、吃飽穿暖愜意也不回；每 WAKE_DOZE 息打一次盹（WAKE_DOZE_T 息動不了），罰幾倍就幾倍常
  const WAKE_FREE_DAYS = 3, WAKE_START = 3, WAKE_FIGHT = 0.4, WAKE_MAX = 5, WAKE_STA = 0.15, WAKE_SAN = 1 / 60, WAKE_DOZE = [60, 90], WAKE_DOZE_T = 1, WAKE_WARN = 2.5;
  const LAND_PACE = 0.9;   // v0.9.59 使用者定：人在陸上走路整體慢一成（船上、水裡、撐竹筏過水不算；快走的一倍半照乘在上面）
  const WALK_FAST = 1.5, WALK_SAFE_R = 4;   // v0.9.8 使用者定：方圓四格裡沒有敵對生靈、不在還沒斃的大魔王地界裡，走路快五成（石頭樹木這些慢的地上也照乘）
  const HOLD_MAX = 3, DEEP_SAIL = 1.8, nestHintR = () => G.GEN === 4 ? 160 : Math.round(250 * G.PAPER_NOW);   // v0.9.91：照紙的比例算（第四版照舊 160、第五版 240）   // v0.9.5 紙縮成 1600：遠處指路從二百五十格縮成一百六十格（照紙的比例）
    // DEEP_SAIL：深水上、船頭有獸首骨鎮著、不在大魔王地界裡時船快幾倍（v0.8.20）；NEST_HINT_R：離巢穴這麼遠就先說在哪個方位（至少是地界的兩倍遠）
  // v0.8.27 使用者定：荷包一律落在原點附近，重生後 PURSE_DAYS 日內（不算死的那一天）沒取就沒了；第三版的傳送點走到 GATE_LIGHT 格內點亮；
  //   v0.8.28 使用者定：荷包五日內（PURSE_MERGE）又死一回，這回的東西併進那個荷包，一個荷包最多 PURSE_KEEP 回的遺物（多了擠掉最早那回）；每點亮一處傳送點膽氣 GATE_COUR；
  //   v0.8.29 使用者定：五日照死的日期比；大陸塊不再給膽氣，傳送點只給 GATE_COUR=6、廿二重以後也給；地界外那一圈第一個點亮的傳送點就叫那處地界的名字，第二個才挑；
  //   陸塊與傳送點不打字取名，從 glyphs.js 的地名池（namePools）挑——陸塊的池子先放《海內十洲記》的十洲三島（玄洲是玄武的地界，不放）；池子用完了照地貌取「赤島二」這類
  const PURSE_DAYS = 18, PURSE_MERGE = 5, PURSE_KEEP = 3, GATE_COUR = 6, GATE_LIGHT = 3, GATE_NAMES = { '建': '建木', '桑': '扶桑', '若': '若木', '津': '海津' };
  const MASS_KIND_NAME = { '漠': '沙', '火': '赤', '川': '川', '雪': '雪', '青': '青' }, NAME_PICK = 12;   // NAME_PICK：取名框一批給幾個名字（v0.8.28 八個；v0.8.29 使用者要多一些）
  // 寫生的畫幅（v0.9.66）：鍵、名字、畫心寬高比、成品高寬比、存圖的寬
  const XIE_FRAMES = [['leaf', '冊頁', 4 / 5, 1.36, 1500], ['scroll', '手卷', 3, 0.42, 3000], ['fan', '扇面', 1.8, 0.6, 2000], ['hang', '立軸', 1 / 2, 2.15, 1200]];
  const PANELS = ['help', 'craft', 'map', 'journal', 'read', 'chest', 'stove', 'kiln', 'ding', 'purse', 'tele', 'shipui', 'nong', 'tutor', 'xfer', 'xie', 'padmenu', 'padset'];   // v0.9.74 手柄的指令盤與手柄頁   // v0.9.66 寫生   // 開著就停住遊戲的面板（v0.8.30）；彈窗與說話視窗本來就停
  const NAME_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'], NAME_KEY_LABEL = '1234567890-='.split('');   // 一批十二個對著鍵盤最上一排
  const SHIP_FIX = {
    '孤帆': { cost: [{ '木板': 2 }, { '木板': 4, '鐵': 1 }, { '木板': 5, '鐵': 3 }, { '木板': 7, '鐵': 5, '鎢鋼': 1 }], to: { easy: 0.9, normal: 0.9, hard: 0.75 } },
    '方舟': { cost: [{ '木板': 3, '鐵': 2 }, { '木板': 6, '鐵': 6 }, { '木板': 10, '鐵': 7, '鎢鋼': 1 }], to: { easy: 0.85, normal: 0.85, hard: 0.7 } },
  };
  // 魔物誌（v0.8.2 起；v0.8.3 使用者定：所有大型魔物都寫進去，一隻一張卡）：斃了第一頭蜃才翻開；遇過的卡寫出處一句、本事三句、在哪，
  // 沒遇過的蓋著，只留一句聽來的話。不寫盡，留點神祕。分四組：小魔王、神獸、大魔王、終極
  const seenIt = (t) => (p) => p.creatures.indexOf(t) >= 0;
  const CODEX = [
    { id: '蜃', ch: '蜃', ink: '#b4392a', name: '蜃', group: '小魔王', seen: (p) => !!(p.codex && p.codex['蜃']), from: '《史記·天官書》：「海旁蜃氣象樓臺。」', note: ['海上的大蜃，吐氣成霧，霧裡見樓臺。', '撞船；船頭的獸首骨鎮得住牠。', '斃之得蜃殘體，九塊在鼎裡熬成蜃珠。'], where: '行船時從深海浮上來', hint: '海上起霧的時候。', en: 'Shen', enFrom: '「海旁蜃氣象樓臺。」 — “By the sea, the breath of the Shen takes the shape of towers and terraces.” (Shiji, “The Celestial Offices”)', enNote: ['A great Shen of the sea. Its breath turns to fog, and in the fog you see towers and terraces.', 'It rams boats; a beast’s skull on the prow keeps it at bay.', 'Slay it for Shen remains; nine pieces simmered in a cauldron make a mirage pearl.'], enWhere: 'rising from the deep sea while you sail', enHint: 'When fog rises over the sea.' },
    { id: '鑿齒', ch: '齒', ink: '#6b4a2f', name: '鑿齒', group: '小魔王', seen: seenIt('齒'), from: '〈海外南經〉：「羿與鑿齒戰於壽華之野……羿持弓矢，鑿齒持盾。」', note: ['齒長如鑿，手裡一面盾；命六百五十（照難度加到七百至九百），一撞二十一。', '面朝哪邊盾就在哪邊：正面三格打上去只有一成傷。牠一息多才轉一回身，繞到身側背後打。', '斃之得鑿齒殘體一或二塊，九塊加鐵三、鎢鋼一，在鼎裡鑄成虎符。'], where: '西邊的陸上（那一塊地域的中心在本島以西一百九十格外）', hint: '西邊的島上有鑿石頭的聲音，那不是人。', en: 'Zaochi', enFrom: '「羿與鑿齒戰於壽華之野……羿持弓矢，鑿齒持盾。」 — “Yi fought Zaochi in the wilds of Shouhua… Yi held a bow and arrows; Zaochi held a shield.” (Classic of Mountains and Seas, “Beyond the Southern Seas”)', enNote: ['Teeth as long as chisels and a shield in hand. Life 650 (700–900 by difficulty); a ram does 21.', 'The shield is on whichever side it faces: blows from the three tiles in front do only a tenth of their damage. It takes over a second to turn, so circle round to its flank or back.', 'Slay it for one or two Zaochi remains; nine of them, with three iron and one tungsten steel, are cast into a tiger tally in a cauldron.'], enWhere: 'on land in the west (regions whose centre lies more than 190 tiles west of the home island)', enHint: 'On the western islands something is chiselling stone. It is not a person.' },
    { id: '蠱雕', ch: '雕', ink: '#4a4f5c', name: '蠱雕', group: '小魔王', seen: seenIt('雕'), from: '〈南山經〉：「其狀如雕而有角，其音如嬰兒之音，是食人。」', note: ['像雕，頭上有角；命五百二十（照難度加到六百至八百）。', '啼聲像嬰兒，聽了心裡發慌（心：愜意掉，懼得一息多出不了手）。', '從天上撲下來抓人（力十六），抓完又飛回高處；撲下來貼著你時才打得到，天上只有彈弓。斃之得蠱雕殘體，九塊加精煤一、火蝕一煉成朱羽。'], where: '南邊的海上與陸上空（本島以南一百九十格外）', hint: '南海上，有嬰兒在哭。', en: 'Gudiao', enFrom: '「其狀如雕而有角，其音如嬰兒之音，是食人。」 — “It looks like an eagle with horns, its cry is like a baby’s, and it eats people.” (Classic of Mountains and Seas, “Southern Mountains”)', enNote: ['Like an eagle, with horns on its head. Life 520 (600–800 by difficulty).', 'Its cry is like a baby’s, and your heart lurches (dread: ease drops, and fear stays your hand for over a second).', 'It swoops from the sky to seize you (force 16), then flies back up. You can hit it only while it is down beside you; in the sky only the slingshot reaches it. Slay it for Gudiao remains; nine of them, with one refined coal and one sealed flame, are refined into a vermilion plume.'], enWhere: 'over the seas and lands of the south (more than 190 tiles south of the home island)', enHint: 'Out on the southern sea, a baby is crying.' },
    { id: '畢方', ch: '畢', ink: '#24766b', name: '畢方', group: '小魔王', seen: seenIt('畢'), from: '〈西山經〉：「其狀如鶴，一足，赤文青質而白喙……見則其邑有訛火。」', note: ['像鶴，一隻腳，青底朱紋；一跳兩格，命六百（照難度加到七百至九百），貼著啄一下十四。', '落腳的地方就起訛火，踩上去灼傷（每息三，七息後熄）；隔一陣一聲鳴，你身邊三處先冒圈，一息後燒起來。', '斃之得畢方羽一或二根：畢方羽六、鎢鋼三、竹六、麻布三，膽氣卅一重造得出對空神兵青冥落羽。'], where: '火島；大陸上火山的地域', hint: '火島上的火，有時不是熔岩燒的。', en: 'Bifang', enFrom: '「其狀如鶴，一足，赤文青質而白喙……見則其邑有訛火。」 — “It looks like a crane with one foot, red markings on a blue-green body and a white beak… where it is seen, strange fires break out in the town.” (Classic of Mountains and Seas, “Western Mountains”)', enNote: ['Like a crane on one leg, blue-green with vermilion markings. It hops two tiles at a time. Life 600 (700–900 by difficulty); a peck at close range does 14.', 'Wherever it lands, strange fire breaks out, and stepping in it burns you (3 a second, out after seven seconds). Every so often it cries: rings appear at three spots around you, and a second later they catch fire.', 'Slay it for one or two Bifang feathers. Six Bifang feathers, three tungsten steel, six bamboo and three hemp cloth make Feather of the Azure Void, the divine weapon that strikes the sky, once you reach courage tier 31.'], enWhere: 'the fire isles, and the volcanic regions of the continents', enHint: 'Not every fire on the fire isles comes from lava.' },
    { id: '青龍', ch: '龍', ink: '#24766b', name: '東海青龍', group: '神獸', seen: seenIt('青龍'), from: '《禮記·曲禮上》：「行，前朱鳥而後玄武，左青龍而右白虎。」', note: ['四象之東，盤在東海。', '要一顆蜃珠才肯教。', '教的是水性：船自己回命，落了水撐得久、苦頭減半。'], where: '龍淵，本島往東約三百八十格的深海', hint: '洞裡留下的那片青鱗，指著東方。', en: 'Azure Dragon of the East Sea', enFrom: '「行，前朱鳥而後玄武，左青龍而右白虎。」 — “On the march: the Vermilion Bird before, the Black Tortoise behind, the Azure Dragon on the left, the White Tiger on the right.” (Book of Rites, “Qu Li”)', enNote: ['The east of the Four Symbols, coiled in the East Sea.', 'It will teach you only for a mirage pearl.', 'It teaches seamanship: your boats mend themselves, and when you fall in the water you last longer and suffer half as much.'], enWhere: 'the Dragon Abyss, deep sea about 380 tiles east of the home island', enHint: 'The azure scale left in the cave points east.' },
    { id: '白虎', ch: '虎', ink: '#7f8ea3', name: '西方白虎', group: '神獸', seen: seenIt('白虎'), from: '《禮記·曲禮上》：「左青龍而右白虎。」', note: ['四象之西，伏在虎嶺島心。', '認的是虎符；沒帶虎符走到六格內，牠一聲嘯，地跟著抖（震）。', '教的是抗震：從地上傳來的震少四分之一；魂環的虎魄上多一顆十字星。'], where: '西方的虎嶺', hint: '西邊有一聲嘯，地跟著抖。', en: 'White Tiger of the West', enFrom: '「左青龍而右白虎。」 — “The Azure Dragon on the left, the White Tiger on the right.” (Book of Rites, “Qu Li”)', enNote: ['The west of the Four Symbols, crouching at the heart of Tiger Ridge.', 'It knows only the tiger tally. Come within six tiles without one and it roars, and the ground shakes (quake).', 'It teaches you to stand firm: quakes through the ground hurt a quarter less, and a cross-star appears on the Tiger Spirit in your soul ring.'], enWhere: 'Tiger Ridge in the west', enHint: 'Something roars in the west, and the ground shakes.' },
    { id: '朱雀', ch: '雀', ink: '#c0392b', name: '南方朱雀', group: '神獸', seen: seenIt('朱雀'), from: '《禮記·曲禮上》：「前朱鳥而後玄武。」朱鳥就是朱雀。', note: ['四象之南，棲在丹穴。', '認的是朱羽；沒帶朱羽，牠就飛開，總離人五格以上。', '教的是氣順：窒與心的傷害少四分之一；魂環的鳳翎上多一顆十字星。'], where: '南方的丹穴', hint: '南邊的火裡，有一團不燙人的紅。', en: 'Vermilion Bird of the South', enFrom: '「前朱鳥而後玄武。」 — “The Vermilion Bird before, the Black Tortoise behind.” (Book of Rites, “Qu Li”; the book writes <span data-han>朱鳥</span> for the Vermilion Bird)', enNote: ['The south of the Four Symbols, roosting in the Cinnabar Cave.', 'It knows only the vermilion plume. Without one it flies off and always stays at least five tiles away.', 'It teaches steady breath: choke and dread hurt a quarter less, and a cross-star appears on the Phoenix Plume in your soul ring.'], enWhere: 'the Cinnabar Cave in the south', enHint: 'In the fires of the south there is a red that does not burn.' },
    { id: '玄武', ch: '龜', ink: '#1c1a17', name: '北方玄武', group: '神獸', seen: seenIt('玄武'), from: '《禮記·曲禮上》：「前朱鳥而後玄武。」', note: ['四象之北，龜與蛇。', '不收信物，要你去取經，四次。', '知道這張紙為什麼歪。'], where: '北海的玄洲', hint: '北海上的洲，島心有一塊石頭很久沒動。', en: 'Black Tortoise of the North', enFrom: '「前朱鳥而後玄武。」 — “The Vermilion Bird before, the Black Tortoise behind.” (Book of Rites, “Qu Li”)', enNote: ['The north of the Four Symbols: a tortoise and a snake.', 'It takes no token. Instead it sends you to win scrolls, four times.', 'It knows why this paper is tilting.'], enWhere: 'Xuan Isle in the northern sea', enHint: 'On an isle in the northern sea, a stone at its heart has not moved in a long time.' },
    { id: '修蛇', ch: '蛇', ink: '#2c3b2a', name: '修蛇', group: '大魔王', seen: seenIt('修蛇'), from: '《淮南子·本經訓》：「斷修蛇於洞庭。」', note: ['一個蛇頭，後面拖著六個尾；命二千四（照難度加到二千七至三千五）。打尾只吃四分之三，牠命剩一半以下只剩四分之一。', '潛蹤：潛下去打不到；冒泡的地方，一息半後牠浮上來撞船。長蛇纏舟：船四息動不了，纏著時打頭多吃五成。', '吞象：面前三格寬、四格長一口（溺），岸上離水兩格也搆得到；命剩一半起吐毒涎。方舟進洞庭命上限降到三分之二，一場最多三艘船。'], where: '東極的洞庭', hint: '東極那片大水裡，有東西在纏船。', en: 'Xiushe', enFrom: '「斷修蛇於洞庭。」 — “He cut Xiushe apart at Dongting.” (Huainanzi)', enNote: ['One serpent head trailing six tails. Life 2400 (2700–3500 by difficulty). Blows to a tail do only three-quarters damage, and only a quarter once it is below half life.', 'Diving: once it sinks you can’t hit it; where bubbles rise, it surfaces a second and a half later and rams the boat. Serpent Coils the Boat: the boat can’t move for four seconds, and while it is coiled its head takes 50% more.', 'Swallowing the Elephant: one bite three tiles wide and four long in front of it (drowning), reaching even two tiles inland; from half life it spits venom. In Dongting an ark’s max life drops to two-thirds, and one fight allows at most three boats.'], enWhere: 'Dongting in the far east', enHint: 'In the great water of the far east, something is coiling around boats.' },
    { id: '封豨', ch: '豨', ink: '#5a3e2b', name: '封豨', group: '大魔王', seen: (p) => p.creatures.indexOf('豨') >= 0 || !!(p.codex && p.codex['封豨']), from: '《淮南子·本經訓》：「禽封豨於桑林。」', note: ['二乘二的大豬，命二千（照難度加到二千二至二千九），頭上一圈鬃，越惱鬃越多（三、五、六個，剩三成全紅）。', '豕突：蓄一息多、直衝十格（力四十）；拱地：震一圈圈傳開（震二十二，棧與船上不受）；貼著撞（力二十）。台擋不住牠：牠拱得動台。', '命剩六成去吃桑回命，吃的時候打牠就吃不成；剩一半起叫野豬（群豕）。'], where: '西極的桑林（地界方圓一百格）', hint: '西極的桑林裡，地在抖。', en: 'Fengxi', enFrom: '「禽封豨於桑林。」 — “He took Fengxi in the Mulberry Forest.” (Huainanzi)', enNote: ['A great boar two tiles by two. Life 2000 (2200–2900 by difficulty). A ring of bristles on its head grows with its rage (three, five, six; all red below 30%).', 'Boar Rush: it gathers itself for over a second, then charges ten tiles straight (force 40). Rooting Quake: tremors spread in rings (quake 22; none on a boardwalk or a boat). Up close it rams (force 20). Platforms won’t stop it: it can root them up.', 'Below 60% life it goes to feed on mulberry trees and heal; hit it while it eats and the meal is spoiled. From half life it calls wild boars (the Swine Herd).'], enWhere: 'the Mulberry Forest in the far west (territory radius 100 tiles)', enHint: 'In the Mulberry Forest of the far west, the ground is shaking.' },
    { id: '大風', ch: '風', ink: '#5b6b7a', name: '大風', group: '大魔王', seen: seenIt('大風'), from: '《淮南子·本經訓》：「繳大風於青丘之澤。」', note: ['在天上是風，撲下來是鳥；命一千六（照難度加到一千八至二千三），在天上只有彈弓與青冥落羽打得到，撲下來貼著你那一下才近得了身。', '入木三分：一抓一分——鎖喉（窒）、再加懼、深懼；扶搖把人拋出去、轉暈（亂）。', '摧屋拔木：一陣狂風吹垮屋子、拔起樹；命剩一半起飛沙走石。青丘海多，牠就弱一點（陸海比，最多少一成四）。'], where: '南方的青丘之澤（地界方圓一百格）', hint: '南邊的沼澤上，屋頂一片片掀起來。', en: 'Dafeng', enFrom: '「繳大風於青丘之澤。」 — “He shot down Dafeng with a corded arrow on the marsh of Qingqiu.” (Huainanzi)', enNote: ['In the sky it is wind; swooping down, it is a bird. Life 1600 (1800–2300 by difficulty). Aloft, only the slingshot and Feather of the Azure Void reach it; you can close in only when it swoops down beside you.', 'Three Claws Deep: each claw leaves a mark — a stranglehold (choke), then fear, then deep fear. Whirlwind Ascent flings you away and leaves you dizzy (confusion).', 'Tearing Roofs, Uprooting Trees: a gale knocks down houses and rips up trees. From half life, Flying Sand and Stones. The more sea in Qingqiu, the weaker it is (by the ratio of land to sea, up to 14% less).'], enWhere: 'the marsh of Qingqiu in the south (territory radius 100 tiles)', enHint: 'Over the southern marsh, roofs are being torn off one by one.' },
    { id: '共工', ch: '共', ink: '#b4392a', name: '共工', group: '終極', seen: seenIt('共工'), from: '《淮南子·天文訓》：「怒而觸不周之山，天柱折，地維絕。」', note: ['人面蛇身，朱髮。三副樣子：入地如水、扛柱吸人、壓天亂心；換的時候現出本相。', '古書各記一段，誰因誰果說不準；這張紙上，玄武說紙是他撞歪的。', '凡鐵只傷得了他三分之一；三副樣子各要對的神兵。'], where: '西北的不周山', hint: '紙往西北翹起來了。', en: 'Gonggong', enFrom: '「怒而觸不周之山，天柱折，地維絕。」 — “In his fury he butted Buzhou Mountain; the pillar of heaven broke, the cord of the earth snapped.” (Huainanzi, “Celestial Patterns”)', enNote: ['A man’s face on a serpent’s body, with vermilion hair. Three guises: sinking into earth as into water, standing as a pillar that drags you in, and pressing down the sky to unsettle your heart. Between guises he shows his true form.', 'The old books each tell a piece, and who caused what is hard to say. On this paper, the Black Tortoise says he is the one who knocked it askew.', 'Common iron does only a third of its damage to him; each guise needs the right divine weapon.'], enWhere: 'Buzhou Mountain in the northwest', enHint: 'The paper is curling up towards the northwest.' }
  ];
  const CODEX_GROUPS = ['小魔王', '神獸', '大魔王', '終極'];
  // v0.8.5 傷害分質（設計稿〈一〉）：力是近身的撲咬撞啄，衣甲減；震從地面一圈圈傳來，隔著磚也到，站在台、棧或船上不受，白虎的抗震減四分之一；
  // 窒、心（以後的大風、共工）朱雀的氣順減四分之一；溺青龍的水性減四分之一；灼是熔岩、訛火。死在神獸、魔王、共工手上，膽氣多留一些（DIFF.*.bigKeep；v0.8.5–v0.8.12 是一半，v0.8.13–v0.9.64 三種難度一樣剩六成）。
  const HURT_KINDS = '力震窒心溺灼', QUAKE_SAFE = '台棧', RESIST = 0.25, LAST_HIT_T = 5;   // 死了膽氣剩幾成：DIFF.*.keep／bigKeep（v0.9.65 起看難度）
  // 玄甲（v0.8.34 使用者定）：斃了一隻大魔王的影子、取到牠的經，玄武給一層玄甲，罩在衣甲外；每層震窒心溺灼各減 XUAN_STEP，三隻最多三層。拿了玄甲就沒有「服了？服了！」
  const XUAN_STEP = 0.05;
  const SHIP_REPAIR_FRAC = 0.25, SWIM_TIME = 60, SWIM_DRAIN = 2, SWIM_DMG = 0.75, SWIM_STEP = 0.32, GOD_SELF = 0.1, SEA_WARN_LEVEL = 31, SEA_PENALTY = 5;
  // v0.9.63 使用者定：讀檔甩掉追兵跟蜃一樣罰——存檔時記下 CHASE_KEEP 息內朝你撲來、CHASE_R 格內的敵對獸，與 MINI_BAR_R 格內還沒打完的鑿齒、蠱雕、畢方（`pursuit()`、存檔的 chase）
  const CHASE_KEEP = 4, CHASE_R = 12, CHASE_MINI = '齒雕畢', CHASE_NAME = { '齒': '鑿齒', '雕': '蠱雕', '畢': '畢方', '豬': '野豬', '牛': '野牛', '蛛': '毒蛛' };
  // 獸首骨：殺虎豹狼有 SKULL_P 的機會掉，掉一個或兩個（SKULL_TWO 的機會兩個）；放在船頭鎮船，日數見 ITEMS 的 ward，各鎮各的、到期風化，船頭格數見 G.SHIPS
  const SKULL_P = 0.16, SKULL_TWO = 0.3;   // v0.5.1：掉首骨的機會 16%、真隨機（原 35%）
  // v0.8.1 蜃珠（使用者定）：斃蜃掉蜃殘體一或二塊（SHARD_TWO 的機會兩塊，真隨機）；九塊加配料在火旺的鼎裡熬一顆蜃珠，PEARL_P 的機會成（真隨機）；
  // 不成就退回殘體（宗師只退八塊），配料不退。v0.8.2：「熬」字底下四點——海水瓶三（PEARL_BRINE）、淡水瓶一（PEARL_FRESH）；
  // 成了四個空瓶退回來，不成鼎裡炸了、四個瓶都碎
  const SHARD_TWO = 0.36, PEARL_SHARDS = 9, PEARL_P = 0.83, PEARL_BRINE = 3, PEARL_FRESH = 1, PEARL_STA = 6;
  // v0.8.5 白虎這一路：鑿齒在西邊的外島（島心在本島以西 TOOTH_WEST 格外）走出來；正面打在盾上只吃 TOOTH_SHIELD；
  // 鑿齒殘體九塊加鐵三、鎢鋼一，在火旺的鼎裡鑄虎符（成不成同蜃珠）；白虎沒見到虎符就嘯，震傷看難度
  const paperK = () => (G.PAPER_NOW || 0.64) / 0.64;   // v0.9.91：這張紙是第四版（1600）的幾倍（第五版 1.5）
  const toothWest = () => G.GEN === 4 ? 190 : Math.round(300 * G.PAPER_NOW);   // v0.9.91：第五版（2400 的紙）照比例 288；第四版照使用者定的 190   // v0.9.5 紙縮成 1600：鑿齒的西邊從三百格外改成一百九十格外（使用者定）
  const TOOTH_SHIELD = 0.1, TALLY_IRON = 3, TALLY_TUNG = 1, TALLY_STA = 6, TIGER_ROAR = { easy: 4, normal: 6, hard: 8 };
  // v0.8.6 朱雀這一路：蠱雕在南邊（人在本島以南 HARPY_SOUTH 格外）的海上與外島上空；啼一聲是心（愜意掉、懼 HARPY_FEAR 息出不了手）；
  // 鑿石頭 FLINT_P 的機會出燧石；殘體九塊加料在火旺的鼎裡煉信物（TOKENS，成不成同蜃珠）
  // v0.8.7 大魔王與戰鬥的規矩（設計稿〈三〉〈四〉）：走進魔王的地界（BOSSES[].r）先問一聲；戰中鎖難度；護駕：初履、人間命只剩一點時鎖血 GUARD.lock 息
  // （一場一次，只認魔王打的），鎖完同一屬性、求教過的神獸（BOSSES[].guard）擋 GUARD.guard 息（魔王打不到你，命每息回 GUARD_REGEN）——靠了神獸就不算獨力；
  // 獨力斃大魔王記成就（寫明難度與加成），將來的共工照獨力斃了幾隻加強 SOLO_BUFF。
  // v0.8.9 使用者定：取經只是不讓大魔王變強。這一輪沒取經就闖地界（按「進去」），剩下的大魔王都加 BUFF_STEP（照最初的數值加，不連乘；這一輪只加一次，永久累積），
  // 指定要先斃這一隻：別的大魔王打不死（命鎖在一點）、玄武也不給取經；只有認輸（暫停面板按兩次）才取消這一層（v0.8.13 起死了也取消）——認輸膽氣剩 SURRENDER_KEEP、神兵耐久掉 GOD_WEAR，
  // 送回地界外。走出地界不算認輸：魔王回窩養傷，戰事還掛著（難度照樣鎖著）。斃了大魔王得戰利品（BOSSES[].trophy，不佔囊，帶給玄武看）
  // v0.8.10 使用者定：一場挑戰從按「進去」起算，認輸才散（走出地界還掛著）；時限見 DIFF.*.bossT，到了照認輸罰（判負）。v0.8.12 使用者定：死了這一場就結束（不算同一場）
  const BOSSES = { '封豨': { zone: '封豨', glyph: '豨', r: 100, cour: 200, place: '桑林', feat: '禽封豨於桑林', line: '「禽封豨於桑林。」（《淮南子·本經訓》）', guard: 'bai', noPlatform: true, trophy: '豨牙', trophyUnit: '枚', trophyText: '封豨的一枚獠牙，比人的手臂還長。', meat: ['肉', 8], enter: '地在抖，林子深處有東西在刨土。', enLine: '「禽封豨於桑林。」 — “He took Fengxi in the Mulberry Forest.” (Huainanzi)', enTrophy: 'Fengxi tusk', enTrophyText: 'One of Fengxi’s tusks, longer than a man’s arm.', enEnter: 'The ground is shaking; deep in the forest something is pawing the earth.' },
    '修蛇': { zone: '修蛇', glyph: '修蛇', r: 120, cour: 200, place: '洞庭', feat: '斷修蛇於洞庭', line: '「斷修蛇於洞庭。」（《淮南子·本經訓》）', guard: 'azure', water: true, trophy: '修蛇骨', trophyUnit: '節', trophyText: '修蛇的一節脊骨，比船槳還長。', meat: ['蛇肉', 8], enter: '湖面一下子靜了，水底下有一長條影子在動。', enLine: '「斷修蛇於洞庭。」 — “He cut Xiushe apart at Dongting.” (Huainanzi)', enTrophy: 'Xiushe vertebra', enTrophyText: 'One of Xiushe’s vertebrae, longer than an oar.', enEnter: 'The lake falls suddenly still; a long shadow moves under the water.' },
    '共工': { zone: '共工', glyph: '共工', r: 150, cour: 400, place: '不周山', feat: '立四極', line: '「怒而觸不周之山，天柱折，地維絕。」（《淮南子·天文訓》）', guard: 'mode', gong: true, trophy: '朱髮', trophyUnit: '綹', trophyText: '共工頭上的一綹朱髮，捏在手裡還是燙的。', meat: null, enter: '盆地裡一點風也沒有，地在腳底下慢慢翻身。', enLine: '「怒而觸不周之山，天柱折，地維絕。」 — “In his fury he butted Buzhou Mountain; the pillar of heaven broke, the cord of the earth snapped.” (Huainanzi)', enTrophy: 'lock of vermilion hair', enTrophyText: 'A lock of vermilion hair from Gonggong’s head, still hot in your hand.', enEnter: 'Not a breath of wind in the basin; the ground slowly turns over under your feet.' },   // v0.9（設計稿〈七〉〈十四〉）：終極魔王；三魂環集齊才進得去；護駕照當下的模式換；命與傷害乘 gongK()
    '大風': { zone: '大風', glyph: '大風', r: 100, cour: 200, place: '青丘', feat: '繳大風於青丘之澤', line: '「繳大風於青丘之澤。」（《淮南子·本經訓》）', guard: 'zhu', sky: true, trophy: '風羽', trophyUnit: '根', trophyText: '大風的一根翎羽，比人還高，拿在手裡自己會動。', meat: ['肉', 8], enter: '澤上的草一齊倒向一邊，天上有一團影子在轉。', enLine: '「繳大風於青丘之澤。」 — “He shot down Dafeng with a corded arrow on the marsh of Qingqiu.” (Huainanzi)', enTrophy: 'Dafeng plume', enTrophyText: 'A plume from Dafeng, taller than a man; it stirs in your hand on its own.', enEnter: 'The marsh grass bends all one way; a shadow is wheeling in the sky.' } };   // v0.8.25 大風：在天上，sky 的魔王在天上生、只有彈弓與對空神兵打得到天上的牠   // v0.8.16 修蛇：只在水裡；water 的魔王在水裡生、方舟進來命上限降到三分之二、一場最多三艘船
  const SNAKE_SHIPS = 3, ARK_CAP = 2 / 3;   // v0.8.16 使用者定：洞庭這一場最多用三艘船；方舟進了修蛇的地界，命上限降到三分之二（孤帆不變）
  // v0.8.21 使用者定：每一回沒拿這一隻的經就闖（沒經、拿錯經），牠與剩下的大魔王都加 BUFF_STEP（兩成，照最初的數值加，斃了就永久留著，死了或認輸取消這一層）；
  // 沒經照樣斃得了、得戰利品與魂環，那顆珠打黑叉；v0.8.22 使用者定：拿錯經也斃得了，斃了的那顆打黑叉，手上那一卷的紅圈不變。
  // 玄武的試煉：每一個黑叉影子加 TRIAL_STEP（v0.8.22 從三成降到兩成五）；六成的影子隨你打幾回，九成的有黑叉時一卷最多 TRIAL_TRIES 回（v0.8.24 使用者定：三隻大魔王的卷 TRIAL_TRIES_BOSS 十回，共工的立極（v0.8.34 起叫這個名字，原本暫名究極試煉） TRIAL_TRIES 三回）。
  // v0.8.22 使用者定：經卷一隻只取一次、一次只拿一卷，拿著它斃了那一隻就化作塵埃；取過經、斃過的，影子照樣能打（練手，不給經、不給膽氣）。
  // 四顆珠照魔王排（BEADS：封豨、大風、修蛇、共工）；魂環是斃大魔王的戰利品（RING：修蛇龍魂、封豨虎魄、大風鳳翎）
  const BOSS_EXIT = 6, BUFF_STEP = 0.2, TRIAL_STEP = 0.25, TRIAL_TRIES = 3, TRIAL_TRIES_BOSS = 10, SURRENDER_KEEP = 0.7, GOD_WEAR = 0.2, GUARD = { easy: { lock: 3, guard: 10 }, normal: { lock: 1.5, guard: 6 } }, GUARD_REGEN = 4, SOLO_BUFF = [0, 6, 15, 30];
  const GUARD_NAMES = { azure: ['青龍', '龍'], bai: ['白虎', '虎'], zhu: ['朱雀', '雀'] };
  // 共工（v0.9，使用者定，設計稿〈十四〉）：時限是大魔王的 GONG_TIME 倍；護駕照當下的模式（GONG_GUARD）；對的神兵（GONG_GOD）全傷、錯的 GONG_WRONG、非神兵 GONG_IRON；
  // 換模式的本相那幾息，對的 GONG_SHIFT_RIGHT、錯的照舊、非神兵 GONG_SHIFT_IRON。九閽鳴雷打中他，GONG_NOPULL 息內拖不動你。
  // 海模式游過的地化成淖：MUD_T 息淖、MUD_DRY 息泥，再回原字；站在淖上慢 MUD_SLOW（像沼）、武器打七五折、命頭三息每息 −1、再三息 −2、之後 −3（溺；設計稿〈一〉液化的地）
  const GONG_TIME = 1.25, GONG_GUARD = { sea: 'azure', land: 'bai', sky: 'zhu' }, GONG_GOD = { sea: '焚', land: '鎚', sky: '弋' }, GONG_MODE_NAME = { sea: '海', land: '陸', sky: '空' }, GONG_MODE_EN = { sea: 'Sea', land: 'Land', sky: 'Sky' };   // v0.9.90 使用者：英文版命條旁的方框寫英文（照字幕與說明的 sea、land、sky）
  const GONG_GOD_K = 2 / 3;   // v0.9.36 使用者定（乙案）：神兵冷卻 1.0 以後打共工快了一半，神兵打共工（與立極的共工影）再乘三分之二，這一戰回到原本的長度；凡兵不動
  const GONG_WRONG = 0.3, GONG_IRON = 1 / 3, GONG_SHIFT_RIGHT = 1.5, GONG_SHIFT_IRON = 0.1, GONG_NOPULL = 7, GONG_HINT = { sea: '氵', land: '土', sky: '風' };
  const MUD_T = 12, MUD_DRY = 6, MUD_SLOW = 0.35, MUD_ATK = 0.75, MUD_HURT = [[3, 1], [6, 2], [Infinity, 3]], MUD_REST = 2, BURN_T = 20, GONG_TILT = 3;
  const ZERO_MS = 5000, MINI_TYPES = '蜃齒雕畢', MINI_BAR_R = 20;   // v0.8.21 使用者定：斃了命條歸零停五秒；小魔王（蜃、鑿齒、蠱雕）各自一條命條，二十格內的才列
  const GONG_ABSENT = 1.2, BEADS = ['封豨', '大風', '修蛇', '共工'], RING = { '修蛇': ['q', '龍魂', '青龍', 'azure'], '大風': ['z', '鳳翎', '朱雀', 'zhu'], '封豨': ['b', '虎魄', '白虎', 'bai'] };   // v0.8.21 使用者定   // 修蛇是青龍、封豨是白虎、大風是朱雀（v0.8.9：同一屬性的才護駕）
  // v0.8.8 玄武取經（設計稿〈五〉）：玄武伏在玄洲島心，兩格內按 E 取經。四顆珠照順序用：斃了幾隻大魔王就輪到第幾顆；斃之前取過這一卷是朱紅，
  // 沒取就打叉，p.puppet 記錯過幾卷（v0.8.33 使用者定：原本的「玄武偶」就是後來的影子，不另做，錯過的卷數照黑叉加在影子上）。取經是一場試煉：照你要去打的那隻，玄武吐一個墨寫的影子（命與傷人照真身打折，v0.8.10 起見下；招式照真身），
  // 斃了影子這一卷才算取到；走出玄洲 JING_EXIT 格外就算沒取成，不罰。第一次見玄武，牠說紙在歪，叫你回出生的地方許願：
  // 出生點 PAVILION_R 格內立起一座惜字亭（照原本的底稿找平地、四周八格都走得過，不擋路），面向它按 E 許願
  // v0.8.10 使用者定：經卷認一隻（p.jingFor），拿錯了進地界先提醒、執意闖入算沒取經（按兩次）；再取一卷就換成新的那一卷。影子分六成、九成（SHADE_K：命與傷人都照真身），
  // 只斃了六成的也取得到經，取到時與進那隻的地界時各提醒一聲（p.shade9 記斃過九成的）。影子不取人命：命剩一點時玄武收了影子、鎖命 TRIAL_LOCK 息（走進任何地界就不算），這一回沒過
  const JING = { '封豨': { scroll: '封豨卷', shade: '豨影', glyph: '豨', lines: [
    '豕突：腳下揚塵一息多，地上畫出要衝的那條路，就往旁邊讓。台擋不住牠：站在台上照樣撞上。',
    '拱地：蓄一息，震一圈圈傳到七格。牠拱得動台，站在台上照樣挨震；棧、船上不受；白虎教的抗震再少四分之一。',
    '荐食：命剩六成以下去啃樹回命。牠吃的時候，打掉牠命上限的百分之三就吃不成；先把附近的林子砍稀了，牠就沒得吃。',
    '群豕：命剩一半起叫野豬來，最多四頭。',
    '牠上不了台階、進不了屋；擋路的磚，牠會撞。'], enLines: [
    'Boar Rush: dust kicks up at its feet for over a second and the path of its charge is drawn on the ground. Step aside. Platforms won’t stop it: it hits you on a platform all the same.',
    'Rooting Quake: it gathers itself for a second, then tremors spread in rings out to seven tiles. It can root up platforms, so standing on one won’t save you; on a boardwalk or a boat you are safe, and the White Tiger’s steadiness takes off another quarter.',
    'Gorging: below 60% life it goes to gnaw trees and heal. While it eats, knock off 3% of its max life and the meal is spoiled; thin out the nearby woods first and it has nothing to eat.',
    'Swine Herd: from half life it calls wild boars, up to four.',
    'It can’t climb steps or enter a house; bricks in its way, it rams.'] },
    '修蛇': { scroll: '修蛇卷', shade: '蛇影', glyph: '修蛇', sea: true, lines: [   // v0.8.16 使用者選甲：蛇影在玄洲岸邊的海上，開船去打（岸上也打得到）
    '潛蹤：沉下去就打不到、看不見；冒「泡」的地方，牠一息半後浮上來撞船（船掉二十五）或撞人。看見泡就把船開走。',
    '長蛇纏舟：貼著船就纏上來，船四息動不了、每息掉八。纏著時頭露在外面，打頭多吃五成。',
    '吞象：頭抬起來，面前畫出一條三格寬、四格長的紅線，一息半後咬下去（溺，三十）；岸上離水兩格內也搆得到。',
    '毒涎：命剩一半起，六格內吐一口，落地一圈三格，中了照蛇毒。',
    '打尾只吃四分之三；命剩一半以下，打尾只剩四分之一——打頭。方舟進了洞庭，命上限降到三分之二；一場最多用三艘船。'], enLines: [
    'Diving: once it sinks you can neither hit nor see it. Where bubbles (<span data-han>泡</span>) rise, it surfaces a second and a half later and rams the boat (25 damage) or you. When you see bubbles, sail away.',
    'Serpent Coils the Boat: once alongside, it wraps around the boat; the boat can’t move for four seconds and loses 8 a second. While it is coiled its head is exposed, and hits to the head do 50% more.',
    'Swallowing the Elephant: it rears its head and a red band three tiles wide and four long is drawn in front of it; a second and a half later it bites (drowning, 30). It reaches two tiles inland from the water.',
    'Venom: from half life it spits within six tiles; the venom lands in a circle three tiles across and poisons you like a snakebite.',
    'Blows to a tail do only three-quarters damage, and only a quarter once it is below half life: aim for the head. In Dongting an ark’s max life drops to two-thirds, and one fight allows at most three boats.'] },
    '大風': { scroll: '大風卷', shade: '風影', glyph: '大風', sky: true, lines: [   // v0.8.25：風影在玄洲的天上
    '在天上：繞著你六到十格盤旋，近身的、九閽鳴雷與燭龍焚溟都搆不到，只有彈弓與青冥落羽打得到。青冥落羽射中，絲纏住牠兩息半（繳），落在地上，這時近得了身。',
    '俯衝：隔七到十息撲下來抓一下（力），抓完貼著你停一息多——那是近身打牠的時候。入木三分：一抓一分。一分鎖喉（窒：力與愜意一直掉，力光了掉命，窒著不能吃也不能睡），二分再加懼，三分深懼；十四息不再抓就從頭算。朱雀教的氣順少四分之一。',
    '扶搖：你腳下先捲起一團旋風（三乘三），一息多後把人拋出三格、轉得暈頭（亂：方向鍵轉九十度，兩息半）。看見腳下起旋，就走開。',
    '摧屋拔木：朝你吹一陣狂風，九格長、三格寬，先畫出風路，一息後吹到：人造的磚門窗墟吹垮、樹連根拔起，人在風裡挨一下、被推開兩格，坐在船上就打船。躲進屋裡，牠撲不下來，改吹屋子，吹得快一倍。',
    '命剩一半起，飛沙走石：你身邊三格內落五顆石，先畫出落點，一息內走開；屋頂擋得住。'], enLines: [
    'Aloft: it circles six to ten tiles from you. Close weapons, Thunder of the Nine Gates and Zhulong’s Sea Fire can’t reach it; only the slingshot and Feather of the Azure Void can. A hit from the Feather binds it with cord for two and a half seconds and it falls to the ground; then you can close in.',
    'Swoop: every seven to ten seconds it dives to claw you (force), then stays beside you for over a second: that is your chance to strike. Three Claws Deep: each claw adds a mark. One mark is a stranglehold (choke: stamina and ease keep dropping, you lose life once stamina is gone, and you can neither eat nor sleep while choked); two add fear; three, deep fear. Fourteen seconds without a claw and the count starts over. The Vermilion Bird’s steady breath takes off a quarter.',
    'Whirlwind Ascent: a whirlwind three tiles by three first stirs at your feet; a little over a second later it flings you three tiles and leaves you dizzy (confusion: your direction keys turn ninety degrees for two and a half seconds). When the wind starts turning underfoot, move.',
    'Tearing Roofs, Uprooting Trees: it blows a gale at you, nine tiles long and three wide. The path is drawn first, and a second later the wind arrives: built bricks, doors, windows and ruins come down, trees are torn out by the roots, and anyone in the wind is struck and pushed two tiles; on a boat, the boat takes the blow. Hide in a house and it can’t swoop on you, so it blows on the house instead, twice as often.',
    'From half life, Flying Sand and Stones: five stones fall within three tiles of you. Where they land is drawn first; move within a second. A roof keeps them off.'] },
    '共工': { scroll: '立極卷', shade: '共工影', glyph: '共工', gong: true, lines: [   // v0.9.10 使用者定：立極是三段，共工影照命分三段，海 → 陸 → 空；三段打完才取到
    '換模式：真身每四十到六十息現一回本相（三乘三，八息不出招），後四息地上浮出提示——「氵」要換成海、「土」陸、「風」空。本相時換對神兵打，一倍半；凡兵只吃一成。百分之一換回原樣。',
    '海（氵）：潛在地裡游，地上只見朱髮劃過，身後兩格寬化成淖。貼著你時，你腳下先翻一息多，再從底下鑽出來（溺）、一格內翻身一撞（力）——腳下一翻就走開。鑽出來露在外面兩息，近身打。燭龍焚溟全傷。',
    '陸（土）：立成三格高的「工」。九格內每一息半把你往他那邊拖一格；九閽鳴雷打中他，七息拖不動你。兩格內頭觸（力）；每七息落三顆隕石，地上先畫「◎」，一息半後砸下（震），砸過的地焦二十息、踩上去灼。九閽鳴雷全傷。',
    '空（風）：浮在三到五格外，畫面跟著斜。力壓千鈞：地上一圈「壓」，兩息後還在圈裡就窒四息；星移斗轉：心，再亂三息。青冥落羽全傷。',
    '神兵不對只吃三成，凡兵只吃三分之一。淖上走得慢、兵器只剩七成五，站越久命掉得越快；淖十二息後凝成泥就不礙事。'], enLines: [
    'Changing guise: every forty to sixty seconds the real Gonggong shows his true form (three tiles by three; he doesn’t strike for eight seconds). In the last four seconds a sign rises from the ground: <span data-han>氵</span> means sea is next, <span data-han>土</span> land, <span data-han>風</span> sky. Hit his true form with the right divine weapon for one and a half times the damage; common weapons do only a tenth. One time in a hundred he keeps the guise he had.',
    'Sea (<span data-han>氵</span>): he swims under the ground; only his vermilion hair cuts across the surface, and a strip two tiles wide behind him turns to mire. When he is beside you, the ground under your feet churns for over a second, then he bursts up from below (drowning) and slams anyone within a tile (force). When the ground churns, move. After he bursts out he is exposed for two seconds: close in. Zhulong’s Sea Fire does full damage.',
    'Land (<span data-han>土</span>): he stands up as a pillar three tiles tall, shaped like <span data-han>工</span>. Within nine tiles he drags you one tile towards him every second and a half; hit him with Thunder of the Nine Gates and he can’t drag you for seven seconds. Within two tiles he head-butts (force). Every seven seconds three meteors fall: a ◎ is drawn on the ground first, and a second and a half later they strike (quake). Where they hit, the ground stays scorched for twenty seconds and burns you if you step on it. Thunder of the Nine Gates does full damage.',
    'Sky (<span data-han>風</span>): he floats three to five tiles away and the whole view tilts. Crushing Weight: a ring of <span data-han>壓</span> (press) appears on the ground; if you are still inside it two seconds later, you are choked for four seconds. Turning Stars: dread, then three seconds of confusion. Feather of the Azure Void does full damage.',
    'The wrong divine weapon does only 30%, common weapons only a third. On mire you walk slowly and your weapons do 75%, and the longer you stand on it the faster you lose life; after twelve seconds the mire sets into mud and no longer hinders you.'] } };
  const SHARD_KINDS = ['蜃殘體', '鑿齒殘體', '蠱雕殘體'], BURN_SHARDS = 9, BURN_TUNG = 2;   // 惜字亭：九塊殘體換兩塊鎢鋼（v0.8.9 使用者定）
  const JING_LATER = {}, JING_SEA = 26, JING_EXIT = 6, SHADE_K = [0.6, 0.9], TRIAL_LOCK = 15, JING_COUR = 60, WISH_COUR = 20, PAVILION_R = [3, 12], WISH_TEXT = '「這張紙上的字，一個也不讓它化掉。」', WISH_EN = '“I will not let a single word on this paper wash away.”';
  const KEY2 = { name: '地維', unit: '截', line: '〈天文訓〉：「天柱折，地維絕。」', enLine: '「天柱折，地維絕。」 — “The pillar of heaven broke; the cord of the earth snapped.” (Huainanzi, “Celestial Patterns”)' };   // 下一章的鑰（v0.9.11 使用者定：打完共工的都拿得到，還不還願都一樣；v0.9.12 使用者定名「地維」，入口在不周山）
  // 天柱下的碑（v0.9.13 使用者定：紙背照天圓地方的框架，經碑轉述——那孩子記先生的話；字由我擬，等使用者改）。斃了共工才立在不周山的盆地裡，讀起來是一張拓本：黑紙白字
  const PILLAR_STELE = { title: '天柱下', text: '先生說：天道曰圓，地道曰方。我問：天是圓的，紙是方的，四個角不就蓋不住了？先生笑了，說從前也有人拿這話去問曾子，曾子說：「如誠天圓而地方，則是四角之不揜也。」所以方圓講的不是樣子，是道理：圓的主明，方的主幽；明的吐氣，往外照，像火，像太陽；幽的含氣，收在裡頭，像水，像銅鏡。我把紙翻過來看。正面朝著天，紙白字黑；背面背著天，紙黑字白，像先生從碑上拓下來的那一張。這裡原本有一根柱子撐著天。柱子斷了，紙裂開一道縫，往背面去。我不敢下去。',
    enTitle: 'Beneath the Pillar of Heaven', enText: 'Teacher said: the way of heaven is round, the way of earth is square. I asked: if heaven is round and the paper is square, won’t the four corners be left uncovered? Teacher laughed and said someone once put that very question to Zengzi, and Zengzi answered: 「如誠天圓而地方，則是四角之不揜也。」 — “If heaven were truly round and earth square, the four corners would go uncovered.” (Da Dai Liji, “Heaven Is Round”) So round and square are not about shapes but about principles: the round governs the bright, the square the dark; the bright breathes out and shines outward, like fire, like the sun; the dark holds its breath within, like water, like a bronze mirror. I turned the paper over to look. The front faces heaven: white paper, black characters. The back faces away from heaven: black paper, white characters, like the rubbing Teacher once took from a stele. Once a pillar stood here holding up the sky. The pillar broke, and the paper split along a seam that runs through to the back. I don’t dare go down.' };   // v0.9.87 英文
  const NTH = '一二三四', GONG_GOD_NAME = { sea: '燭龍焚溟', land: '九閽鳴雷', sky: '青冥落羽' };
  const harpySouth = () => G.GEN === 4 ? 190 : Math.round(300 * G.PAPER_NOW);   // v0.9.91：同上   // v0.9.5 紙縮成 1600：蠱雕的南邊從三百格外改成一百九十格外（使用者定）
  const HARPY_CRY = { easy: 3, normal: 5, hard: 7 }, HARPY_FEAR = { easy: 1.5, normal: 2.5, hard: 4 }, FLINT_P = 1 / 50;   // v0.8.9 使用者定：啼 3／5／7、懼 1.5／2.5／4 息
  const TOKENS = {
    '鑿齒殘體': { out: '虎符', need: { '鐵': TALLY_IRON, '鎢鋼': TALLY_TUNG }, verb: '鑄', unit: '枚', mark: '符', god: '白虎', place: '虎嶺', learned: 'bai', look: '一隻伏著的虎。', fail: '鼎裡的鐵水翻了，符沒鑄成', lost: '鐵與鎢鋼都熔掉了', hard: '熔壞', enLook: 'A crouching tiger.', enFail: 'The molten iron in the cauldron spilled over; the tally failed', enLost: 'the iron and tungsten steel all melted away', enHard: 'melted down' },
    '蠱雕殘體': { out: '朱羽', need: { '精煤': 1, '火蝕': 1 }, verb: '煉', unit: '根', mark: '羽', god: '朱雀', place: '丹穴', learned: 'zhu', look: '一根朱紅的羽，摸上去是溫的。', fail: '鼎裡騰起一團火，羽沒煉成', lost: '精煤與火蝕都燒掉了', hard: '燒壞', enLook: 'A vermilion feather, warm to the touch.', enFail: 'A ball of fire leapt from the cauldron; the plume failed', enLost: 'the refined coal and sealed flame all burned away', enHard: 'burned up' },
  };
  const SEA_GOD = '燭龍焚溟', SEA_FOLK = '蜃龜';   // 海中之物：燭龍焚溟全傷、九閽鳴雷減半；其餘反過來   // 霧障：不吹散就五樣數值各掉當前的一成（四捨五入，命不低於一）；扇子選中按 V 吹得到三格   // 衣甲損耗倍率封頂；修補後從 1.5 倍起算；燈帽一根蠟燭四百息
  const $ = (id) => document.getElementById(id);

  class Game {
    constructor(seed, save, diff, slot) {
      this.seed = seed | 0;
      const fromLive = (slot | 0) === 0 && !!save;   // v0.9.41：從「繼續遊戲」接著玩
      this.home = Math.min(SAVE_SLOTS, Math.max(1, (fromLive ? (save.home | 0) : (slot | 0)) || 1));   // 這一局出自哪一格
      this.slot = 0;   // 自動存檔寫哪裡：一律是「繼續遊戲」（v0.9.41；從前是這一局那格）
      this.gid = (save && typeof save.gid === 'string' && save.gid.slice(0, 40)) || newGid();   // 這一局的記號：分得出兩格是不是同一局（同一個種子也分得開）
      this.played = U.r4(playedOf(save)); this.lastT = null;   // 玩了多久（v0.9.41）
      this.mark = fromLive ? (save.mark && (save.mark.n | 0) >= 1 ? { n: save.mark.n | 0, t: +save.mark.t || 0 } : null) : save ? { n: this.home, t: this.played } : null;   // 上回存進哪一格、那時第幾息
      this.test = TEST_SLOTS.indexOf(this.home) >= 0 && (!save || !!save.test) && !(!save && Game.carryReal(this.home));   // v0.9.14 自查：正式的一局在測試格渡海，開出來的新島照舊是正式的（帶過去的膽氣才算數）   // 測試格（v0.8.10）。v0.9.2：格子原本就有的正式存檔（沒帶 test）照常玩，不會變成測試格——正式服把第八格改成測試格時，玩家原本存在第八格的進度不受影響
      this.savedTo = {}; this.saveArm = 0;   // 暫停面板「存到」：這一局抄過的格與它的存檔時刻、等第二下的格
      { const k = (save && save.diff) || diff; this.diff = Object.prototype.hasOwnProperty.call(DIFF, k) ? DIFF[k] : DIFF.normal; }   // v0.9.35：難度寫成 'constructor' 之類，不從原型鏈拿東西
      DAY = this.diff.day; World.setDay(DAY);   // 一日多長看這座島的難度（v0.6.10）；舊存檔的一日長度不同，讀進來由 world.restore() 換算
      this.moved = save ? Game.movePaper(save, Game.genHere()) : null;   // v0.9.5 使用者定：舊存檔讀進來搬到這裡的紙；v0.9.91 起正式版是第五版（2400 的紙），試玩照舊第四版——試玩存的那一局搬進正式版只擴邊界
      G.setGen(save ? ((save.world && save.world.gen) || 1) : Game.genHere());   // v0.8.26 使用者定：舊存檔（沒寫 gen）照第一版生成；新開的島（含渡海開的新紙）用第二版（外島大一些、海上有孤嶼）
      this.world = new World(this.seed);
      this.ents = new Entities(this.world);
      if (G.GEN >= 5) this.ents.seaP = 1.35 / 160;   // v0.9.91 第五版（2400 的紙）：第四版因為紙縮了、航程短了才多乘的 1.15 拿掉（v0.9.8 的 1.35 照舊）
      this.world.playerLit = () => this.hasLight();   // 霧障躲光：玩家手裡或帽上的光也算
      this.world.roomLimitFor = (type) => type === '魄' ? this.diff.ghostRoom : this.diff.room;   // 小屋多小才擋得住，看難度
      this.world.rainLampP = this.diff.lampP; this.world.lampSafe = !!this.diff.lampSafe; this.ents.peace = !!this.diff.beastPeace; this.ents.miniSpd = this.diff.miniSpd || 1;   // 逍遙（v0.9.71）：燈不會壞、野獸不先動手
      this.ents.bigHp = (b) => this.bigHp(b);   // 小魔王的命照難度加（v0.8.10）
      this.world.oreBlocked = (x, y) => (this.player.x === x && this.player.y === y) || !!this.ents.at(x, y);   // 鐵礦長回來時那格有人或生靈就等一等   // 雨裡屋外的燈多容易壞，看難度
      this.world.onDiscover = (pl) => this.discover(pl);
      this.world.onHail = (r) => {   // 冰雹（v0.9.19）：一起頭就說，砸壞了什麼一併說
        if (this.world.dryAt(this.player.x, this.player.y)) return;
        const lost = [r.crops ? '田 ' + r.crops + ' 格' : '', r.lamps ? '燈 ' + r.lamps + ' 盞' : '', r.scares ? '稻草人 ' + r.scares + ' 個' : ''].filter(Boolean);
        this.toast(tr('冰雹', 'Hail'), tr('雷雨裡夾著冰雹砸下來，一時辰才停：在屋外每兩息挨一下，快進屋（三十八格以內的屋子、洞窟砸不到）。' + (lost.length ? '屋外砸壞了：' + lost.join('、') + '。' : ''), 'Hail is pelting down with the thunderstorm and won’t let up for a double-hour: outdoors you take a hit every 2 seconds, so get inside (houses of up to 38 tiles and caves are safe).' + (lost.length ? ' Smashed outdoors: ' + [r.crops ? EN.pl(r.crops, 'field tile') : '', r.lamps ? EN.pl(r.lamps, 'lamp') : '', r.scares ? EN.pl(r.scares, 'scarecrow') : ''].filter(Boolean).join(', ') + '.' : '')), 10000); SFX.fail();
      };
      this.world.onWeather = (on, kind) => {   // v0.9.15：雨、雪、雷雨，帶著狂風
        const W = this.world;
        const here = this.wxHere();
        if (W.dryAt(this.player.x, this.player.y)) {   // 人在乾地（大漠、火山）：雨雪不下，雷雨只打乾雷（v0.9.17）
          if (on && kind === 'thunder') this.toast(tr('乾雷', 'Dry thunder'), tr('這一帶是乾地（大漠、火山），雨雪都不下，只打雷：雷照樣落在屋外，地上先亮一圈，一息後劈下來——看見就躲開。燈不會被澆壞。', 'This is dry land (desert, volcano): no rain or snow falls here, only thunder. Lightning still strikes outdoors: a ring lights up on the ground, and a second later it strikes — move when you see it. Lamps won’t be ruined by rain.'), 9000);
          else this.message(tr(on ? '別處下起' + (kind === 'snow' ? '雪' : '雨') + '來；這一帶是乾地，滴' + (kind === 'snow' ? '雪' : '雨') + '不下。' : (kind === 'thunder' ? '乾雷停了。' : '別處的' + (kind === 'snow' ? '雪' : '雨') + '停了。'), on ? (kind === 'snow' ? 'Snow' : 'Rain') + ' is falling elsewhere; this is dry land, and not a ' + (kind === 'snow' ? 'flake' : 'drop') + ' falls here.' : (kind === 'thunder' ? 'The dry thunder has stopped.' : 'The ' + (kind === 'snow' ? 'snow' : 'rain') + ' elsewhere has stopped.')));
          this.wxLast = here; this.wxRain = W.rainUntil; return;
        }
        this.wxLast = here; this.wxRain = W.rainUntil;
        if (on) this.toast(tr(kind === 'snow' ? '下雪了' : kind === 'thunder' ? '雷雨' : '下雨了', kind === 'snow' ? 'Snow' : kind === 'thunder' ? 'Thunderstorm' : 'Rain'), tr((kind === 'snow' ? '雪不澆燈；在屋外站著不動二十息，就開始掉暖、掉力，走動走動就好。' : kind === 'thunder' ? (this.diff.lampSafe ? '' : '雨會澆壞屋外的燈。') + '雷落在屋外：地上先亮一圈，一息後劈下來，三乘三內的生靈都挨得到——看見就躲開；三十八格以內的屋子裡、洞窟裡打不到。' : this.diff.lampSafe ? '逍遙的燈不怕雨，屋外照樣亮著。' : '雨會澆壞屋外的燈，四面有磚的屋裡不怕。') + (W.galeOn() ? '<br>起狂風了（' + W.galeName() + '）：' + GALE_TEXT : ''), (kind === 'snow' ? 'Snow doesn’t douse lamps. Stand still outdoors for 20 seconds and you start losing warmth and stamina; keep moving and you’re fine.' : kind === 'thunder' ? (this.diff.lampSafe ? '' : 'Rain can ruin lamps outdoors. ') + 'Lightning strikes outdoors: a ring lights up on the ground, and a second later it hits every creature in the 3×3 around it — move when you see it. You’re safe inside houses of up to 38 tiles and in caves.' : this.diff.lampSafe ? 'On Carefree, lamps don’t mind the rain; outdoor lamps stay lit.' : 'Rain can ruin lamps outdoors; indoors, behind brick walls, they’re safe.') + (W.galeOn() ? '<br>A gale has risen (' + W.galeName() + '): it blows you downwind (1 tile on land, 2 at sea, at most twice every 10 seconds); ruins may topple and scarecrows may be blown away. Inside houses of up to 38 tiles you’re sheltered.' : '')), 9000);
        else this.message(tr(kind === 'snow' ? '雪停了。' : kind === 'thunder' ? '雷雨停了。' : '雨停了。', kind === 'snow' ? 'The snow has stopped.' : kind === 'thunder' ? 'The thunderstorm has passed.' : 'The rain has stopped.'));
      };
      this.world.onGale = (what, x, y) => {   // 狂風（v0.9.15）
        const p = this.player;
        if (what === 'turn') this.message(tr('狂風轉了向：' + this.world.galeName() + '。', 'The gale has shifted: now ' + EN.a(this.world.galeName()) + '.'));
        else if (what === 'ruin') { if (U.cheb(x, y, p.x, p.y) <= 20) { this.fx.push({ type: 'write', x, y, ch: '倒', color: G.INK.ash || G.INK.black, t: 0, dur: 0.8 }); this.message(tr('一陣狂風，吹倒了一處墟。', 'A gust of the gale knocked down a ruin.')); } }
        else if (what === 'scare') { this.fx.push({ type: 'write', x, y, ch: '飛', color: G.INK.brown || G.INK.black, t: 0, dur: 0.8 }); this.toast(tr('稻草人被吹走了', 'Scarecrow blown away'), tr('狂風把（' + x + ', ' + y + '）那裡的稻草人吹得無影無蹤。', 'The gale blew the scarecrow at (' + x + ', ' + y + ') clean away.'), 7000); }
      };
      this.world.onPlaqueLost = (x, y, nm) => { if (U.cheb(x, y, this.player.x, this.player.y) <= 20) this.message(tr('門倒了，「' + nm + '」的匾掉在地上摔裂了。', 'The door fell, and the plaque “<span data-han>' + nm + '</span>” cracked on the ground.')); };   // v0.9.26
      this.world.onCrop = (type, x, y, r) => this.cropNews(type, x, y, r);   // 五穀（v0.9.18）：凍死、落穗、雀啄
      this.world.onTray = (type, x, y, n) => this.trayNews(type, x, y, n);   // 養蠶（v0.9.66）：結繭、餓死、凍死、屋外不長
      this.world.onKiln = (x, y, r) => { if (U.cheb(x, y, this.player.x, this.player.y) <= 20) { this.message(tr('窯裡的「' + (G.KILN[r.out].label || r.out) + '」燒好了。', 'The kiln has finished firing: ' + (r.out === '燈' ? 'clay lamps' : tn(r.out)) + '.')); this.fx.push({ type: 'float', x, y, text: tr(G.KILN[r.out].label || r.out, EN.cap(tn(r.out))), color: G.INK.red, t: 0, dur: 1.2 }); } };   // v0.9.21
      this.world.peckLive = (x, y) => !this.player.dead && U.cheb(x, y, this.player.x, this.player.y) <= PECK_NEAR;   // v0.9.21
      this.world.onBreeze = () => this.message(tr('今天有和風：在屋外（三十八格以內的屋子外面）每五息愜意 +' + BREEZE_SAN + '。', 'A breeze today: outdoors (outside houses of up to 38 tiles), ease +' + BREEZE_SAN + ' every 5 seconds.'));
      this.galePushP = GALE_PUSH_P; this.bolts = []; this.swellP = SWELL_P; this.billowP = BILLOW_P; this.waves = [];   // v0.9.91 浪（冒煙測試把兩個機率設 0）
      this.world.onFog = (f) => { const c = this.world.fogCenter(f), p = this.player, dx = c.x - p.x, dy = c.y - p.y; this.toast(tr('起霧了', 'Fog rising'), tr(this.dirName(dx, dy) + '約 ' + Math.round(Math.hypot(dx, dy)) + ' 步起了一片霧障（' + f.cells.size + ' 格）。走進去，命飽暖力愜意各掉一成；帶著扇子可以吹散。', 'A fog bank (' + f.cells.size + ' tiles) has formed about ' + Math.round(Math.hypot(dx, dy)) + ' steps ' + this.dirName(dx, dy) + '. Walk into it and you lose a tenth of your life, food, warmth, stamina and ease; carry a fan to blow it away.')); };
      this.world.onLampRuined = (x, y) => { this.toast(tr('雨澆壞了一盞燈', 'Rain ruined a lamp'), tr('在 (' + x + ', ' + y + ')，燈沒了。屋外的燈淋著雨，每盞每息有 1/' + Math.round(1 / this.world.rainLampP) + ' 的機會淋壞；四面有磚的屋裡不怕。', 'The lamp at (' + x + ', ' + y + ') is gone. Each lamp left out in the rain has a 1/' + Math.round(1 / this.world.rainLampP) + ' chance per second of being ruined; indoors, behind brick walls, they’re safe.')); SFX.fail(); };
      this.renderer = new Renderer($('world'), $('minimap'));
      this.sky = window.Sky && window.STARS ? new window.Sky($('sky')) : null; this.gaze = null; this.gazeCulture = 'cn';   // 觀星（v0.9.16）
      this.mapAcc = 0;
      this.player = { x: 0, y: 0, rx: 0, ry: 0, fx: 0, fy: 1, fromX: 0, fromY: 0, moveT: 0, stepDur: 0.2,
        hp: 100, hpMax: 100, food: 100, warm: 100, sta: 100, staMax: 100, san: 100, cour: 0, pillsMade: 0, pillsEaten: 0,
        hurtT: 0, atkT: 0, bag: [], sel: 0, tools: [], tool: -1, worn: { '襯': null, '褲': null, '甲': null, '盔': null, '靴': null, '帽': null }, hitWin: { start: -99, n: 0 }, totemOff: false, craftLog: {}, pouches: 0, noGhostUntil: 0, inFog: 0, ship: null, hold: [], holdSel: -1, swimming: false, swimT: 0, home: null, readSteles: [], isles: {}, isleNews: true, zones: {}, zoneNews: true, places: {}, creatures: [], raftTaken: false, dragon: false, azure: false, scaleTaken: false, bed: null, finished: false,
        deaths: 0, dead: false, warned: {}, warnLow: {}, burn: {}, lastDay: 1,
        poisonT: 0, poisonPer: 0, heatT: 0, snowT: 0, snuffT: 0, biteN: 0, biteLast: -99, zeroSan: 0, insane: false, ctrl: true, ctrlT: 0, knock: 0, sailing: false, crossed: false, decayAt: 0 };
      this.player.hardOnly = this.diff.key === 'hard';   // v0.8.22：從頭到尾都選宗師（「服了？服了！」的條件之一）；換過別的難度就永遠是 false
      this.stats = { gathered: 0, crafted: 0, kills: 0, read: 0, nights: 0, bites: 0 };
      this.keys = new Set();
      this.action = null;
      this.fx = [];
      this.paused = true;
      this.saveAcc = 0; this.sanAcc = 0; this.achQ = []; this.achT = 0;
      this.last = 0;
      this.msgText = ''; this.hudSig = ''; this.barSig = ''; this.courSig = '';
      this.chestAt = null; this.userPaused = false; this.craftCat = '全部'; this.fogAsk = null; this.seaAsk = null; this.skullP = SKULL_P;
      this.stoveAt = null; this.stoveSig = ''; this.kilnAt = null; this.kilnSig = ''; this.dingAt = null; this.dingSig = ''; this.warnOpen = false; this.warnEnabled = true;   // warnEnabled：煙霧測試關掉，免得途中彈窗把遊戲停住
      this.takeAsk = null; this.takeOk = false;   // 拆人造的東西先問一聲：takeAsk 是正在問的那格，takeOk 是問過了、這次照拆
      this.spawn = this.world.findSpawn();
      this.azure = G.azureAt(seed);   // v0.8 東海青龍盤著的地方
      { const tz = G.zones(seed).find(z => z.id === '白虎'); this.tigerAt = { x: tz.x, y: tz.y }; }   // v0.8.5 白虎伏在虎嶺島心
      { const bz = G.zones(seed).find(z => z.id === '朱雀'); this.birdAt = { x: bz.x, y: bz.y }; }    // v0.8.6 朱雀棲在丹穴島心
      { const xz = G.zones(seed).find(z => z.id === '玄武'); this.turtleZone = xz; this.turtleAt = { x: xz.x, y: xz.y }; }   // v0.8.8 玄武伏在玄洲島心
      { const hz = G.zones(seed).find(z => z.id === '封豨'); this.hogDen = { x: hz.x, y: hz.y }; }   // v0.8.7 封豨的窩在桑林島心
      this.bossAsk = null; this.fleeArm = 0; this.talking = null;
      this.tabId = Math.random().toString(36).slice(2) + Date.now().toString(36); { const tk = TAB_KEY + '.' + this.slot; try { localStorage.setItem(tk, this.tabId); } catch (e) { try { localStorage.removeItem(tk); localStorage.setItem(tk, this.tabId); } catch (e2) { try { localStorage.removeItem(tk); } catch (e3) { /* ignore */ } } } }   // v0.9.62：空間滿寫不進鎖時，先拿掉舊的鎖（原本舊的留著，一存就誤報「別的分頁接著玩了」，真正的原因沒說）
      if (save) this.load(save);
      else {
        this.player.x = this.player.rx = this.spawn.x; this.player.y = this.player.ry = this.spawn.y;
        try {   // 渡海帶來的膽氣：值@格；沒寫格（舊格式）就誰先開新島誰拿
          const raw = localStorage.getItem(CARRY_KEY) || '', at = raw.indexOf('@'), forSlot = at >= 0 ? parseInt(raw.slice(at + 1), 10) : 0, c = parseInt(raw, 10);
          if (c > 0 && (!forSlot || forSlot === this.home)) { this.player.cour = c; localStorage.removeItem(CARRY_KEY); }
        } catch (e) { /* ignore */ }
      }
      if (!save && G.GEN >= 3) this.gatesFill();   // v0.8.27 第三版：原點的傳送點一開始就亮著
      if (this.moved) this.afterMove(this.moved);
      if (this.test) this.testKit();
      this.bindInput();
      this.buildBag();
      requestAnimationFrame((t) => this.frame(t));
    }

    // ---------- 測試格（v0.8.10 使用者定） ----------
    testKit() {          // 一上來錦囊用滿（囊三十二格加測試格的三十格＝六十二格、具欄十四格），送神兵一次；角上掛「測試服」
      const p = this.player; p.pouches = MAX_POUCHES;
      if (p.testKit !== 2) { p.testKit = 2; for (const n of GODS) if (!p.tools.some(s => s.n === n) && !p.bag.some(s => s.n === n)) this.addItem(n, 1); }   // v0.8.25：第三件青冥落羽做出來了，舊的測試格也補一件（p.testKit 記成 2）
      this.fillTest();
      if (!$('testtag')) { const el = document.createElement('div'); el.id = 'testtag'; el.textContent = tr((SERVER.name && SERVER.name !== '正式服' ? SERVER.name : '測試格') + ' · 第' + SLOT_NAMES[this.home] + '格', (SERVER.name && SERVER.name !== '正式服' ? EN.cap(tn(SERVER.name)) : 'Test slot') + ' · slot ' + this.home); el.title = tr('測試格：不會死、膽氣無窮、採到的東西無數個、做的都是滿級。', 'Test slot: you cannot die, courage is endless, everything you gather is unlimited, and all you make is top grade.'); document.body.appendChild(el); }
    }
    fillTest() {         // 命飽暖力愜都滿；毒、落水的倒數也不算
      const p = this.player; p.hp = p.hpMax; p.food = 100; p.warm = 100; p.sta = p.staMax; p.san = 100;
      p.poisonT = 0; p.poisonPer = 0; p.insane = false; p.ctrl = true; p.zeroSan = 0; p.biteN = 0; if (p.swimming) p.swimT = Math.max(p.swimT || 0, SWIM_TIME);
    }
    infOk(n, extra) {    // 測試格：這樣東西進囊會不會變成無數個（衣甲、工具、網、船、包、裝著東西的櫃不會）
      const it = G.item(n); if (!this.test || !it || it.dur || it.single || it.slot || (it.span || 1) > 1) return false;
      if (it.tile && DB[it.tile] && DB[it.tile].net) return false;
      return !(extra && (extra.dur !== undefined || extra.store));
    }
    addInf(n, c) {
      const p = this.player, bag = p.bag, same = bag.filter(s => s.n === n && s.dur === undefined && !s.store);
      if (same.length) { const s = same[0]; s.inf = true; s.c = 1; delete s.ds; delete s.d; for (const o of same.slice(1)) bag.splice(bag.indexOf(o), 1); if (p.sel >= bag.length) p.sel = Math.max(0, bag.length - 1); this.barSig = ''; return 0; }
      if (this.bagUsed() >= this.slots()) return c;
      bag.push({ n, c: 1, inf: true }); this.barSig = ''; return 0;
    }
    infOf(n) { return this.player.bag.some(s => s.inf && (s.n === n || (n === '油脂' && s.n === '麻布包'))); }

    // ---------- 晝夜、潮汐、魄夜、膽氣 ----------
    dayT() { return (this.world.time % DAY) / DAY; }
    day() { return Math.floor(this.world.time / DAY) + 1; }
    sunDay() { const d = Math.floor(this.world.time / DAY), c = this.sunC; if (c && c.d === d) return c; return (this.sunC = { d, dawn: CAL.dawn(d), dusk: CAL.dusk(d) }); }   // 今天的日出日落（一天算一次，v0.9.17）
    dawnT() { return this.sunDay().dawn; }
    duskT() { return this.sunDay().dusk; }
    nightNo() { return this.dayT() >= this.duskT() ? this.day() : this.day() - 1; }
    daylight() { const t = this.dayT(), s = this.sunDay(); return U.smoothstep(s.dawn - TWILIGHT, s.dawn + TWILIGHT, t) * (1 - U.smoothstep(s.dusk - TWILIGHT, s.dusk + TWILIGHT, t)); }
    duskSoon() { const t = this.dayT(), d = this.duskT(); return t > d - 0.12 && t < d; }   // 黃昏：雀歸巢、鹿往泉走
    darkness() { return 1 - this.daylight(); }
    viewDark() { return Math.max(this.darkness(), (this.player.caveK || 0) * CAVE_DARK); }   // 看得見多少：洞窟裡白天也黑（v0.7）；魄、獸的晝夜照 darkness()
    isNight() { const t = this.dayT(), s = this.sunDay(); return t >= s.dusk || t < s.dawn; }   // 凌晨與晚上：與 daylight() 過半的界線一致
    wallGlow() {   // 被燈照著的磚甓墟換成發光字換到幾成（0 墨字、1 發光字；v0.9.56）：傍晚以昏（日落後二刻半）、清早以晨（日出前二刻半）為中點，前後各 GLOW_FADE，全畫面同時
      const s = this.sunDay(), t = this.dayT();
      return t >= 0.5 ? U.smoothstep(s.dusk + GLOW_KE - GLOW_FADE, s.dusk + GLOW_KE + GLOW_FADE, t) : 1 - U.smoothstep(s.dawn - GLOW_KE - GLOW_FADE, s.dawn - GLOW_KE + GLOW_FADE, t);
    }
    ghostNight() { return this.darkness() > 0.5 && this.nightNo() >= this.diff.ghost && this.world.time >= (this.player.noGhostUntil || 0) && !this.snowCalm() && !this.solsticeNight() && !this.cunCryNight(); }   // v0.9.69：字民誕生那一夜「鬼夜哭」
    seasonEv() { const d = this.world.dayIdx(), c = this.evC; if (c && c.d === d) return c.e; return (this.evC = { d, e: CAL.events(d) }).e; }   // 今天的節氣事件（v0.9.21）
    solsticeNight() { const d = Math.floor(this.world.time / DAY), t = this.dayT(); return t >= this.duskT() ? CAL.events(d).solstice : t < this.dawnT() && d > 0 ? CAL.events(d - 1).solstice : false; }   // 冬至那一夜（日落到次日日出）
    snowCalm() { return this.nightNo() <= SNOW_CALM_NIGHTS && this.wxHere() === 'snow'; }   // v0.9.18 使用者定：開局頭十天（第十夜以前）下著雪，魄不出來，所有難度一樣
    peaceDays() { const left = (this.player.noGhostUntil || 0) - this.world.time; return left > 0 ? Math.ceil(left / DAY - 1e-6) : 0; }
    tameCount() { return this.ents.tamed().length; }
    tameChance() { return TAME_CHANCE[Math.min(TAME_CHANCE.length - 1, this.tameCount())]; }
    feedEagle(e) {      // 手持魚面向鷹按 F：野的投魚馴，馴了的餵魚回力
      this.removeItem('魚', 1);
      if (e.tame) { e.sta = Math.min(100, e.sta + EAGLE_FEED); e.hp = Math.min(DB['鷹'].hp, e.hp + 10); this.message(tr('鷹吃了魚，力 +' + EAGLE_FEED + '（' + Math.round(e.sta) + '）。', 'The eagle eats the fish: stamina +' + EAGLE_FEED + ' (' + Math.round(e.sta) + ').')); SFX.absorb(); return; }
      const chance = this.tameChance(); e.angry = false; e.angryT = 0;
      if (Math.random() < chance) { e.tame = true; e.sta = e.sta === undefined ? 100 : e.sta; e.foe = null; this.toast(tr('鷹馴了', 'Eagle tamed'), tr('牠跟你走了，替你打獸；餵魚回力。現在跟著你的鷹：' + this.tameCount() + ' 隻。', 'It follows you now and fights beasts for you; feed it fish to restore its stamina. Eagles following you: ' + this.tameCount() + '.')); SFX.learn(); this.addCourage(5); }
      else this.message(tr('鷹吃了魚，還是不肯跟你走（這次 ' + Math.round(chance * 100) + '%）。', 'The eagle eats the fish but still won’t follow you (' + Math.round(chance * 100) + '% this time).'));
      this.barSig = '';
    }
    // ---------- 狸（v0.9.19）：投魚馴，跟著人走，到了自己種的田邊就留下守田（田鼠不敢來偷穗） ----------
    feedCat(e) {
      const w = this.world; this.removeItem('魚', 1);
      if (e.tame && e.home) { w.cats.delete(e.home); delete e.home; this.message(tr('狸吃了魚，從田邊跟著你走了。帶到別處自己種的田邊，牠會再留下來。', 'The wildcat eats the fish and leaves the field to follow you. Bring it to another field you planted and it will settle there.')); SFX.absorb(); return; }
      if (e.tame) { this.message(tr('狸吃了魚，蹭了蹭你的腳。帶到自己種的田邊，牠就留下來守著。', 'The wildcat eats the fish and rubs against your feet. Bring it to a field you planted and it will stay to guard it.')); SFX.absorb(); return; }
      if (U.trueRand() < CAT_TAME) { e.tame = true; this.toast(tr('狸跟你走了', 'The wildcat follows you'), tr('帶牠到自己種的田邊（三格內），牠就留下來守著，方圓十二格的田鼠不敢來偷穗。想換個地方守，再餵牠一條魚，牠就跟你走。', 'Bring it to a field you planted (within 3 tiles) and it will stay on guard: field mice within 12 tiles won’t dare steal the grain. To move it elsewhere, feed it another fish and it will follow you.')); SFX.learn(); this.addCourage(2); }
      else this.message(tr('狸叼了魚，躲到一邊吃了，還不肯跟你走（一半一半）。', 'The wildcat snatches the fish and eats it off to one side, but won’t follow you yet (an even chance).'));
    }
    catSettle(e) {
      const w = this.world, p = this.player;
      if (w.cats.size >= CAT_MAX) { if (!this.catFullSaid) { this.catFullSaid = true; this.message(tr('守田的狸已經有 ' + CAT_MAX + ' 隻了，這隻只跟著你。', 'Already ' + CAT_MAX + ' wildcats are guarding fields; this one will just follow you.')); } return; }
      const k = U.key(e.x, e.y); w.cats.set(k, { x: e.x, y: e.y, t: U.r4(w.time) }); e.home = k;
      if (U.cheb(e.x, e.y, p.x, p.y) <= 14) { this.message(tr('狸在田邊找了個地方趴下，不走了：方圓十二格的田，田鼠不敢來偷。', 'The wildcat finds a spot by the field and settles down: field mice won’t dare steal from fields within 12 tiles.')); this.fx.push({ type: 'float', x: e.x, y: e.y, text: '守', color: G.INK.gold, t: 0, dur: 1.4 }); }
    }
    catLost(e) {   // 跟著人的狸落得太遠（坐船、傳送）：人上了岸，牠自己找來
      const p = this.player; if (p.sailing || p.swimming) { e.moveT = 3; return; }
      const at = this.ents.catSpot(p.x, p.y, this.isNight()); if (!at) { e.moveT = 3; return; }
      e.x = e.rx = at[0]; e.y = e.ry = at[1]; e.moveT = 1;
    }
    eagleHit(e, t) { this.fx.push({ type: 'float', x: t.x, y: t.y, text: '−20', color: G.INK.red, t: 0, dur: 0.7 }); }
    companionDied(e, killer) {   // v0.9.34 自查：原本一律寫「鷹死了」；守田的狸被雷劈死，田邊的紀錄沒刪，四十格內又生回來
      this.ents.remove(e); if (e.home) this.world.cats.delete(e.home);
      const nm = this.beastName(e), how = !killer ? '你的' + nm + '死了。' : killer.type === '雷' ? '雷劈中了你的' + nm + '。' : '「' + this.beastName(killer) + '」殺了你的' + nm + '。';
      this.toast(tr(nm + '死了', 'Your ' + tn(nm) + ' died'), tr(how, !killer ? 'Your ' + tn(nm) + ' died.' : killer.type === '雷' ? 'Lightning struck your ' + tn(nm) + '.' : (k => /^[A-Z]/.test(k) ? k : /^the /.test(k) ? EN.cap(k) : EN.cap(EN.a(k)))(tn(this.beastName(killer))) + ' killed your ' + tn(nm) + '.')); SFX.fail();
    }
    gatherCompanions() {   // 馴鷹跟到人身邊；v0.9.34 自查：身邊八格沒有落腳的地（騎鵬落在海上、傳到津），原本整隻送回出生點——改成先不叫，等人上了岸再叫過來
      const p = this.player; this.flockWait = null;
      for (const e of this.ents.tamed()) { const at = this.freeNear(p.x, p.y, true, true); if (!at) { this.flockWait = U.key(p.x, p.y); continue; } e.x = e.rx = at.x; e.y = e.ry = at.y; }
    }
    ghostCap() {   // 人間初履最多八隻、宗師十隻（v0.5 前六隻）；v0.9.25 照夜長打折
      // v0.9.80 使用者定：魄的數目照原本的頭一夜（GHOST_OLD）算——v0.9.73 魄提早來，數目卻從新的頭一夜起算，初履第廿一夜從兩隻變五隻；
      // 現在提早來的那幾夜都是兩隻（原本頭一夜的數目），過了原本的頭一夜才照舊每兩夜多一隻
      const first = Math.max(this.diff.ghost, GHOST_OLD[this.diff.key] || this.diff.ghost);
      const n = Math.min(this.diff.ghostMax, 2 + Math.floor(Math.max(0, this.nightNo() - first) / 2)); return Math.max(1, Math.round(n * this.nightK()));
    }
    nightLen(n) { return 1 - (CAL.dayFrac(n - 1) + CAL.dayFrac(n)) / 2; }   // 第 n 夜（第 n 日傍晚到隔天清早，dayFrac 的日從 0 起）佔一天的幾成
    nightK() { return Math.min(1, NIGHT_EVEN / this.nightLen(this.nightNo())); }   // 魄的上限打幾折（v0.9.25）：夜比春分秋分長才打
    ghostSpeed() { const n = this.nightNo(); return U.r4((n < GHOST_FAST_NIGHT || this.diff.ghostFlat || this.idleOn('ghost') ? 1 : Math.min(GHOST_FAST_MAX, 1 + 0.1 * (Math.floor((n - GHOST_FAST_NIGHT) / 4) + 1))) * (this.diff.ghostK || 1)); }   // 第廿夜 1.1、廿四夜 1.2……最多兩倍；初履、逍遙一直是 1（v0.9.70）；逍遙再乘 ghostK 0.7（v0.9.71）
    // ---------- 觀星（v0.9.16） ----------
    gazeBlock() {   // 看不了天的理由（空字串就是看得了）
      const p = this.player, w = this.world;
      if (p.dead || p.knock > 0) return '…';
      if (p.dozeT > 0) return tr('眼皮一沉，打了個盹。', 'Your eyelids droop; you doze off.');   // 不寐打盹（v0.9.62：原本觀星時打盹看不出來，照樣轉頭）
      if (p.swimming) return tr('在水裡，顧不上看天。', 'You’re in the water; no time for the sky.');
      if (this.inBossFight() || p.trial) return tr('正打著，哪有空看天。', 'You’re in a fight; no time to watch the sky.');
      if (!p.sailing && (this.indoors() || w.smallHouse(p.x, p.y) || DB[w.get(p.x, p.y)].cave || (p.caveK || 0) > 0.5)) return tr('頭上有頂，看不到天——到屋外去。', 'There’s a roof over your head and you can’t see the sky. Go outside.');
      return '';
    }
    toggleGaze() {
      if (this.gaze) { this.gaze.dir = -1; return; }
      if (!this.sky) return;
      const why = this.gazeBlock(); this.gazeWhy = why; if (why) { if (why !== '…') this.message(why); return; }
      const p = this.player;
      this.gaze = { s: 0, dir: 1, az: Math.atan2(p.fx || 0, -(p.fy === undefined ? -1 : p.fy || 0)), alt: GAZE_ALT, zoom: 1, held: new Set(), hit: this.hitN || 0, acc: 0, mouse: null, drag: null, infoT: 0 };
      this.stopWalk(); this.keys.clear(); this.action = null;
      document.body.classList.add('gazing'); $('sky').classList.remove('hidden'); $('gazebar').classList.remove('hidden');
      if (!this.gazeIntro) { this.gazeIntro = true; this.toast(tr('觀天', 'Sky-watching'), tr('抬頭看天：WASD 或拖曳轉頭，滾輪遠近，空白鍵換星官、西洋星座或不連線，指著星看名字；T 或 Esc 低頭。白天只看得到太陽；夜裡晴天，星的位置照真的天文——夏夜有銀河、織女牛郎，冬夜有參宿、天狼。看著星空，愜意慢慢回來。挨了打會回過神來。', 'You look up at the sky: WASD or drag to turn your head, scroll to zoom, Space to cycle through Chinese asterisms, Western constellations and no lines; point at a star to see its name; T or Esc to look down. By day you see only the sun; on clear nights the stars sit where real astronomy puts them — summer nights bring the Milky Way, the Weaver Girl and the Cowherd; winter nights bring Orion and Sirius. Watching the stars slowly restores your ease. Getting hit snaps you out of it.'), 12000); }
    }
    gazeZoom(d) { const g = this.gaze; if (g) g.zoom = Math.max(1, Math.min(4, g.zoom * (d > 0 ? 1.18 : 1 / 1.18))); }
    gazeKey(ev) {
      const g = this.gaze, c = ev.code; ev.preventDefault();
      if (c === 'KeyT' || c === 'Escape' || c === 'Enter') g.dir = -1;
      else if (DIRS[c]) g.held.add(c);
      else if (c === 'Space') { const i = GAZE_CULTURES.findIndex(x => x[0] === this.gazeCulture); this.gazeCulture = GAZE_CULTURES[(i + 1) % GAZE_CULTURES.length][0]; g.infoT = 0; }
      else if (c === 'Equal' || c === 'NumpadAdd') this.gazeZoom(1);
      else if (c === 'Minus' || c === 'NumpadSubtract') this.gazeZoom(-1);
      else if (c === 'KeyN') this.message(SFX.toggle() ? tr('已靜音', 'Muted') : tr('聲音已開', 'Sound on'));
    }
    gazeEnd(why) { if (this.gaze && this.gaze.dir > 0) { this.gaze.dir = -1; if (why) this.message(why); } }
    moonPhase(d) { const n = (d % 30) + 1; return n === 1 ? '朔' : n <= 6 ? '蛾眉月' : n <= 8 ? '上弦月' : n <= 14 ? '盈凸月' : n <= 16 ? '望（滿月）' : n <= 22 ? '虧凸月' : n <= 24 ? '下弦月' : n <= 29 ? '殘月' : '晦'; }
    gazeTick(dt, live) {
      const g = this.gaze, p = this.player, R = this.renderer, sky = this.sky;
      g.s = Math.max(0, Math.min(1, g.s + g.dir * dt / GAZE_T));
      if (g.dir < 0 && g.s <= 0) {   // 低頭完了：回到地上
        this.gaze = null; document.body.classList.remove('gazing'); $('sky').classList.add('hidden'); $('gazebar').classList.add('hidden'); return;
      }
      if (live && g.dir > 0) {   // 挨了打、落水、打起來、走進屋裡：回過神來低頭
        const why = (this.hitN || 0) !== g.hit ? tr('挨了一下，回過神來。', 'A blow snaps you out of it.') : this.gazeBlock();
        if (why) { this.gazeWhy = why; this.gazeEnd(why === '…' ? '' : why); }
      }
      if (live && g.s >= 1) {   // 轉頭
        const az = (g.held.has('KeyD') || g.held.has('ArrowRight') ? 1 : 0) - (g.held.has('KeyA') || g.held.has('ArrowLeft') ? 1 : 0), al = (g.held.has('KeyW') || g.held.has('ArrowUp') ? 1 : 0) - (g.held.has('KeyS') || g.held.has('ArrowDown') ? 1 : 0);
        g.az += az * GAZE_PAN * dt / g.zoom; g.alt = Math.max(GAZE_ALT_MIN, Math.min(GAZE_ALT_MAX, g.alt + al * GAZE_PAN * 0.7 * dt / g.zoom));
      }
      if (live && g.s >= 1 && this.isNight() && !this.wxHere() && sky.xiuNow) { this.xiuAcc = (this.xiuAcc || 0) + dt; if (this.xiuAcc >= 2) { this.xiuAcc = 0; this.noteXiu(sky.xiuNow(this)); } }   // 觀星記下當季看過的宿（v0.9.21）
      sky.resize(R.w, R.h, R.dpr || 1); sky.setView(0, 0, g.zoom);
      const e = U.smoothstep(0, 1, g.s), a0 = sky.altStart(), alt = a0 + (g.alt - a0) * e, sG = Math.max(0, Math.min(1, (alt - a0) / (0 - a0)));   // 鏡頭從看著地（地平線在畫面頂上）仰到看著天
      const tile = DB[this.world.get(p.x, p.y)], sea = !!(p.sailing || p.swimming || (tile && tile.kind === 'water'));
      const fest = this.festNow(), sr = sky.draw(this, { az: g.az, alt, zoom: g.zoom, culture: this.gazeCulture, now: this.animT || 0, dt, live, ground: $('world'), groundK: 1 + 3 * sG, groundA: 1 - U.smoothstep(0.55, 0.95, g.s), horizonA: U.smoothstep(0.1, 0.55, g.s), sea, mouse: g.mouse, qixi: fest === 'qixi' && this.isNight() });
      const w = this.world, night = this.darkness(), wx = this.wxHere(), clear = !wx;
      if (live && g.s >= 1 && night > 0.7 && clear && sr) {   // 節令（v0.9.66）：七夕看見鵲橋、中秋賞到月
        if (fest === 'qixi' && sr.qixi) this.festReward('qixi', tr('織女與牽牛之間，鵲搭起了橋。', 'Magpies have built a bridge between the Weaver Girl and the Cowherd. '));
        if (fest === 'zhongqiu' && sr.moonK > 0.15) this.festReward('zhongqiu', tr('月到中秋分外明。', 'The Mid-Autumn moon shines brighter than any other. '));
      }
      if (live && g.s >= 1 && night > 0.7 && clear) {   // 夜裡晴天看著星：愜意慢慢回來
        g.acc += dt; while (g.acc >= GAZE_SAN_GAP) { g.acc -= GAZE_SAN_GAP; if (p.san < 100) { p.san = Math.min(100, U.r4(p.san + GAZE_SAN)); this.fx.push({ type: 'float', x: p.x, y: p.y, text: tr('星 愜 +' + GAZE_SAN, 'stars · ease +' + GAZE_SAN), color: '#c9a227', t: 0, dur: 0.9 }); } }
      }
      g.infoT -= dt;
      if (g.infoT <= 0) {
        g.infoT = 0.5; const d0 = this.day() - 1, cul = GAZE_CULTURES.find(x => x[0] === this.gazeCulture)[1];
        const sky2 = tr(!clear ? (wx === 'snow' ? '下著雪，雲遮住了天。' : wx === 'dry' ? '乾雷，雲遮住了天。' : '下著雨，雲遮住了天。') : night < 0.35 ? '白天，天上只有太陽。' : night < 0.75 ? '天色將暗未暗，亮星一顆一顆出來。' : '', !clear ? (wx === 'snow' ? 'Snowing; clouds hide the sky.' : wx === 'dry' ? 'Dry thunder; clouds hide the sky.' : 'Raining; clouds hide the sky.') : night < 0.35 ? 'Daytime: only the sun is in the sky.' : night < 0.75 ? 'Dusk is falling; the bright stars come out one by one.' : '');
        $('gaze-info').textContent = CAL.longLabel(d0) + ' · ' + this.shichen() + tr(' · 月相：' + this.moonPhase(d0) + ' · ' + cul, ' · Moon: ' + ({ '朔': 'new moon', '蛾眉月': 'waxing crescent', '上弦月': 'first quarter', '盈凸月': 'waxing gibbous', '望（滿月）': 'full moon', '虧凸月': 'waning gibbous', '下弦月': 'last quarter', '殘月': 'waning crescent', '晦': 'dark moon' })[this.moonPhase(d0)] + ' · ' + ({ cn: 'Chinese asterisms', west: 'Western constellations', none: 'no lines' })[this.gazeCulture]) + (sky2 ? ' · ' + sky2 : '');
      }
    }
    // ---------- 天氣（v0.9.15）：雪天站著不動、和風、狂風、落雷 ----------
    wxHere() { const p = this.player; return this.world.wxAt(p.x, p.y); }   // 人站的這一格的天氣（v0.9.17：乾地上雨雪不下、雷雨成乾雷）
    hailing() { return this.world.hailAt(this.player.x, this.player.y); }   // 人站的這格在下冰雹（v0.9.19）
    weatherLabel() { const w = this.world, wx = this.wxHere(); if (EN.on) { const k = this.hailing() ? 'hail' : { snow: 'snow', thunder: 'thunderstorm', dry: 'dry thunder', rain: 'rain' }[wx] || ''; return (k ? ' ' + k : '') + (w.galeOn() ? ' · gale (' + w.galeName() + ')' : w.breezeOn() ? ' · breeze' : ''); } return (this.hailing() ? '冰雹' : { snow: '雪', thunder: '雷雨', dry: '乾雷', rain: '雨' }[wx] || '') + (w.galeOn() ? ' 狂風（' + w.galeName() + '）' : w.breezeOn() ? ' 和風' : ''); }
    weatherTick(dt) {
      const p = this.player, w = this.world;
      if (p.x === p.stillX && p.y === p.stillY) p.stillT = (p.stillT || 0) + dt; else { p.stillX = p.x; p.stillY = p.y; p.stillT = 0; }   // 站著不動多久（雪天用）
      if (p.dead) return;
      const house = w.smallHouse(p.x, p.y);
      if (w.breezeOn() && !house) {   // 和風：三十八格以內的屋子外面，每五息愜意 +2
        this.breezeAcc = (this.breezeAcc || 0) + dt;
        while (this.breezeAcc >= BREEZE_GAP) { this.breezeAcc -= BREEZE_GAP; if (p.san < 100) { p.san = Math.min(100, U.r4(p.san + BREEZE_SAN)); this.fx.push({ type: 'float', x: p.x, y: p.y, text: tr('風 愜 +' + BREEZE_SAN, 'breeze · ease +' + BREEZE_SAN), color: '#5f7d4e', t: 0, dur: 0.9 }); } }
      } else this.breezeAcc = 0;
      if (w.galeOn()) {   // 狂風：每息看一次，十息內最多吹兩回
        this.galeAcc = (this.galeAcc || 0) + dt; this.galeShoves = (this.galeShoves || []).filter(t => w.time - t < GALE_WINDOW);
        while (this.galeAcc >= 1) {
          this.galeAcc -= 1;
          if (house || this.galeShoves.length >= GALE_MAX_PUSH || !(U.trueRand() < this.galePushP)) continue;
          const d = w.galeDir(), n = this.galeShove(d[0], d[1]);
          if (n) { this.galeShoves.push(w.time); this.fx.push({ type: 'write', x: p.x, y: p.y, ch: '風', color: '#5b6b7a', t: 0, dur: 0.7 }); this.message(tr('一陣' + w.galeName() + '，把你往' + d[2] + '吹了 ' + n + ' 格。', 'A gust of ' + w.galeName() + ' pushed you ' + EN.pl(n, 'tile') + ' ' + this.dirName(d[0], d[1]) + '.')); }
        }
      } else { this.galeAcc = 0; this.galeShoves = []; }
      this.waveTick(dt);   // v0.9.91 浪
      if (this.hailing() && !house && !w.eaveNear(p.x, p.y)) {   // 站在瓦簷下也砸不著（v0.9.21）   // 冰雹（v0.9.19）：屋外每兩息挨一下（力，衣甲減得了）；三十八格以內的屋子、洞窟裡砸不到
        this.hailAcc = (this.hailAcc || 0) + dt;
        while (this.hailAcc >= HAIL_GAP) { this.hailAcc -= HAIL_GAP; this.hurt(HAIL_HURT, '力', { name: '冰雹' }); p.hurtT = Math.max(p.hurtT || 0, 1); this.fx.push({ type: 'float', x: p.x, y: p.y, text: '雹', color: '#5b6b7a', t: 0, dur: 0.7 }); }
      } else this.hailAcc = 0;
      const here = w.wxAt(p.x, p.y);
      if (this.wxLast !== undefined && here !== this.wxLast && w.precip() && this.wxRain === w.rainUntil) {   // 下著雨雪時走進、走出乾地（v0.9.17）
        const nm = { rain: '雨', snow: '雪', thunder: '雷雨' }[w.wx];
        if (w.dryAt(p.x, p.y)) this.message(tr('走進乾地：這一帶' + nm + (w.wx === 'thunder' ? '只剩乾雷，雷照樣落。' : '不下。'), 'Into dry land: ' + (w.wx === 'thunder' ? 'only dry thunder here, and the lightning still falls.' : 'no ' + (w.wx === 'snow' ? 'snow' : 'rain') + ' falls here.')));
        else this.message(tr('走出乾地，' + nm + '又落在身上了。', 'Out of the dry land; the ' + (w.wx === 'snow' ? 'snow' : w.wx === 'thunder' ? 'storm' : 'rain') + ' falls on you again.'));
      }
      this.wxLast = here; this.wxRain = w.rainUntil;
      if (here === 'thunder' || here === 'dry') {   // 雷雨與乾雷：每三到七息在你方圓十四格內落一道雷，先亮一圈
        if (this.boltT === undefined) this.boltT = BOLT_GAP[0] + U.trueRand() * (BOLT_GAP[1] - BOLT_GAP[0]);
        this.boltT -= dt;
        if (this.boltT <= 0) {
          this.boltT = BOLT_GAP[0] + U.trueRand() * (BOLT_GAP[1] - BOLT_GAP[0]);
          if (this.fishing && !w.smallHouse(p.x, p.y) && U.trueRand() < ROD_BOLT_P) { this.boltWarn(p.x, p.y); if (!p.warned.rodBolt) { p.warned.rodBolt = true; this.message(tr('雷雨天拿著竿，雷衝著你來了！收竿（F）、走開。', 'Holding a rod in a thunderstorm — the lightning is coming for you! Reel in (F) and move away.')); } }   // 釣竿招雷（v0.9.17）
          else for (let k = 0; k < 8; k++) { const x = p.x + Math.round((U.trueRand() * 2 - 1) * BOLT_R), y = p.y + Math.round((U.trueRand() * 2 - 1) * BOLT_R); if (w.smallHouse(x, y)) continue; this.boltWarn(x, y); break; }
        }
      } else this.boltT = undefined;
      for (let i = this.bolts.length - 1; i >= 0; i--) { const b = this.bolts[i]; b.t -= dt; if (b.t <= 0) { this.bolts.splice(i, 1); this.boltStrike(b.x, b.y); } }
    }
    boltWarn(x, y) { this.bolts.push({ x, y, t: BOLT_WARN }); this.fx.push({ type: 'boltWarn', x, y, t: 0, dur: BOLT_WARN }); }   // 雷要落的那一格先亮一圈
    boltStrike(x, y) {   // 一道雷：三乘三內魄煙滅、人與獸挨打；三十八格以內的屋子裡、洞窟裡的不挨
      const p = this.player, w = this.world, E = this.ents;
      const seed = Math.floor(U.trueRand() * 1e9);
      this.fx.push({ type: 'bolt', x, y, t: 0, dur: 1.1, seed }, { type: 'boltScar', x, y, t: 0, dur: 7, seed }); this.renderer.flash = 0.5; SFX.thunder();
      if (U.cheb(p.x, p.y, x, y) <= 6) this.renderer.shake = Math.max(this.renderer.shake || 0, 0.3);
      let ghosts = 0;
      for (const o of E.list.slice()) {
        if (E.list.indexOf(o) < 0) continue;
        if (E.rectDist(o, x, y) > 1 || w.smallHouse(o.x, o.y)) continue;   // 天上高處的大風、潛在地裡的搆不到
        if (o.type === '魄') { E.remove(o); ghosts++; this.fx.push({ type: 'write', x: o.x, y: o.y, ch: '滅', color: G.INK.azure, t: 0, dur: 0.7 }); continue; }
        if (GODS4.indexOf(o.type) >= 0 || o.type === '龍' || o.type === '鮫' || o.type === '字') continue;   // 神獸不挨雷；鮫人也不（v0.9.21）
        const tier = Math.min(...E.cellsOf(o).map(([cx, cy]) => boltTier(cx - x, cy - y)).filter(t => t >= 0).concat([2]));   // 大身子照最靠近正中的那一格算
        const tough = !!o.shade || !!this.bossGlyph(o.type) || MINI_TYPES.indexOf(o.type) >= 0;
        o.hp = U.r4(o.hp - BOLT_DMG * BOLT_TIER[tier]);
        if (o.hp <= 0) {
          if (tough) o.hp = 1;   // 大魔王、小魔王、影子：雷只傷不死
          else { this.fx.push({ type: 'write', x: o.x, y: o.y, ch: '焦', color: G.INK.black, t: 0, dur: 0.8 }); if (o.tame) this.companionDied(o, { type: '雷' }); else E.remove(o); }   // 劈死的什麼也不留
        }
      }
      const pt = boltTier(p.x - x, p.y - y);
      if (pt >= 0 && !w.smallHouse(p.x, p.y)) { this.hurt(BOLT_HURT * BOLT_TIER[pt], '灼', { name: '雷' }); if (p.hp > 0) this.ach('BOLT'); p.hurtT = Math.max(p.hurtT || 0, 2); this.renderer.shake = Math.max(this.renderer.shake || 0, pt ? 0.45 : 0.7); this.message(tr(pt ? '雷劈在身邊（' + BOLT_TIER_NAME[pt] + '）！' : '雷正劈在你頭上！', pt ? 'Lightning struck ' + ['', 'right beside you', 'diagonally beside you'][pt] + '!' : 'Lightning struck right on top of you!')); }   // v0.9.73：雷擊不死照命看（p.dead 這一幀還沒設）
      else if (ghosts) this.message(tr('雷落下來，煙滅了 ' + ghosts + ' 隻魄。', 'Lightning fell and burned away ' + EN.pl(ghosts, 'wraith') + '.'));
    }
    galeShove(dx, dy, nn) {   // 狂風把人往風向吹：陸上一格、海上（船上或水裡）兩格；碰到擋路的就停在前一格。v0.9.91 浪推船也走這裡（nn 給格數）
      const p = this.player, w = this.world, sea = p.sailing || p.swimming, n = nn || (sea ? GALE_SEA : 1); let moved = 0;
      for (let k = 0; k < n; k++) {
        const x = p.x + dx, y = p.y + dy;
        if (p.sailing) {   // 連船一起吹（修蛇纏著時吹不動；前面是岸、別的船、獸就停）
          const s = this.shipNow(); if (!s || this.coiled()) break;
          if (!w.shipFootprint(s.kind, s.x0 + dx, s.y0 + dy, s.dir || 'v').every(([i, j]) => this.shipWater(i, j) && !w.shipCells.has(U.key(i, j)) && !((e) => e && e.type !== '魚')(this.ents.beastAt(i, j)))) break;
          s.x0 += dx; s.y0 += dy;
        } else if (p.swimming) { if (DB[w.get(x, y)].kind !== 'water' || this.ents.at(x, y)) break; }   // 水裡只順著水漂
        else if (!this.pass(x, y) || this.ents.at(x, y) || DB[w.get(x, y)].bog) break;
        p.x = p.rx = x; p.y = p.ry = y; moved++;
      }
      if (moved) { this.stopWalk(); p.fromX = p.x; p.fromY = p.y; p.shipMove = false; this.ents.px = p.x; this.ents.py = p.y; p.moveT = 0; }
      return moved;
    }
    seaWater(x, y) { const d = DB[this.world.get(x, y)]; return !!d && d.kind === 'water' && !d.fresh; }   // v0.9.91 浪走得過的：海水（淺水、淼），湖川池湯不算
    waveDir() {   // v0.9.91 浪往哪走：起狂風照風向；不然照季節的風，一半的機會偏四十五度。回 [dx, dy]
      const w = this.world; if (w.galeOn()) { const d = w.galeDir(); return [d[0], d[1]]; }
      const k = CAL.term(this.day() - 1).k, main = k < 6 ? 6 : k < 12 ? 0 : k < 18 ? 2 : 4;   // DIR8：0 北 2 東 4 南 6 西——春東風浪往西、夏南風浪往北、秋西風浪往東、冬北風浪往南
      const r = Math.random(), i = (main + (r < 0.25 ? 7 : r < 0.5 ? 1 : 0)) % 8, D = World.DIR8[i]; return [D[0], D[1]];
    }
    waveSpot(kind) {   // 在人四周的海上找一處起浪的地方（濤要在離陸地十五格外的深海）；找不到回 null
      const p = this.player, w = this.world;
      for (let t = 0; t < 6; t++) {
        const a = Math.random() * Math.PI * 2, d = 6 + Math.random() * (WAVE_R - 6), x = Math.round(p.x + Math.cos(a) * d), y = Math.round(p.y + Math.sin(a) * d);
        if (!this.seaWater(x, y)) continue;
        if (kind === '濤' && !w.openSea(x, y, BILLOW_LAND)) continue;
        return [x, y];
      }
      return null;
    }
    waveAlive(kind, x, y) { return kind === '濤' ? this.world.openSea(x, y, BILLOW_LAND) : this.seaWater(x, y); }   // 濤出了深海就散，湧上了岸就散
    addWave(kind, x, y, dir, opt) {   // 起一道浪，浪頭正中在 (x, y)、要在海上（濤要在深海）；opt 可定 len、rows、run、seed（給了 seed 形狀就照它，錄影用）
      if (!this.waveAlive(kind, x, y)) return null;
      const K = WAVES[kind], [dx, dy] = dir || this.waveDir(), o = opt || {}, rnd = o.seed != null ? U.mulberry32(o.seed) : Math.random, pick = (a) => a[0] + Math.floor(rnd() * (a[1] - a[0] + 1));
      const len = o.len || pick(K.len), h = len >> 1, px = -dy, py = dx, rows = o.rows || pick(K.rows);
      const bow = (K.bow[0] + rnd() * (K.bow[1] - K.bow[0])) * (rnd() < 0.8 ? 1 : -0.5), ph = rnd() * 6.28, fr = 0.3 + rnd() * 0.3, amp = 0.4 + rnd() * 0.6;
      const back = (i) => Math.round(bow * (i / h) * (i / h) + amp * (Math.sin(ph + i * fr) - Math.sin(ph)));   // 浪頭上第 i 格比正中往後退幾格
      const cells = [];
      for (let r = 0; r < rows; r++) {   // 一組湧：後面幾道照同一個彎，短一點
        const lr = r ? Math.max(4, len - 2 * r - 2 * Math.floor(rnd() * 2)) : len, hr = lr >> 1, sh = r ? Math.floor(rnd() * 3) - 1 : 0;
        const i1 = lr - 1 - hr + sh, diag = dx && dy;
        for (let i = -hr + sh; i <= i1; i++) {
          const bk = back(i) + r * K.gap, cx = x + px * i - dx * bk, cy = y + py * i - dy * bk; if (this.waveAlive(kind, cx, cy)) cells.push([cx, cy, i, r]);
          if (diag && i < i1) { const bk2 = back(i + 1) + r * K.gap, nx = x + px * (i + 1) - dx * bk2; if (this.waveAlive(kind, nx, cy)) cells.push([nx, cy, i + 0.5, r]); }   // 斜著走的浪頭補成連著的階梯，不然一格一格隔著角排，看起來像虛線
        }
      }
      if (!cells.length) return null;
      const wv = { kind, dx, dy, cells, h, t: K.step, left: o.run || pick(K.run), hit: false, age: 0 };
      (this.waves || (this.waves = [])).push(wv); return wv;
    }
    waveTick(dt) {   // 起浪、推浪、撞船
      const p = this.player; if (!this.waves) this.waves = [];
      this.waveAcc = (this.waveAcc || 0) + dt;
      while (this.waveAcc >= 1) {
        this.waveAcc -= 1; if (this.waves.length >= 12) continue;
        const k = this.waveBossK();
        for (const [kind, pr] of [['湧', this.swellP], ['濤', this.billowP]]) if (Math.random() < pr * k) { const at = this.waveSpot(kind); if (at) this.addWave(kind, at[0], at[1]); }
      }
      for (const wv of this.waves) {
        wv.age += dt; wv.t -= dt;
        while (wv.t <= 0 && wv.left > 0 && wv.cells.length) {
          wv.t += WAVES[wv.kind].step; wv.left--;
          wv.cells = wv.cells.map(([x, y, i, r]) => [x + wv.dx, y + wv.dy, i, r]).filter(([x, y]) => this.waveAlive(wv.kind, x, y) && Math.hypot(x - p.x, y - p.y) < WAVE_R + 14);
          if (!wv.hit && p.sailing && p.ship) this.waveHit(wv);
        }
      }
      this.waves = this.waves.filter(wv => wv.left > 0 && wv.cells.length);
    }
    waveBossK() {   // v0.9.92：人在還沒斃的修蛇戰場（方圓 BOSSES.修蛇.r）裡，浪起得多一倍；其他大魔王、蜃照舊
      const p = this.player; if ((p.bosses || {})['修蛇']) return 1;
      const z = this.bossZone('修蛇'); return z && Math.hypot(p.x - z.x, p.y - z.y) <= BOSSES['修蛇'].r ? WAVE_BOSS_K : 1;
    }
    waveBody(wv) { return wv.kind === '濤' ? wv.cells.filter(c => Math.abs(c[2]) <= wv.h - 2).map(([x, y, i, r]) => [x - wv.dx, y - wv.dy, i, r]).filter(([x, y]) => this.seaWater(x, y)) : []; }   // 濤有兩排厚：浪頭後面跟著一排浪身（兩端收成一排；湧只有一排）
    waveTaper(wv, i) { return U.clamp((wv.h + 1 - Math.abs(i)) / 4, 0.3, 1); }   // 浪頭兩端收細：離端四格內越來越小、越淡
    waveCells(wv) { return wv.cells.concat(this.waveBody(wv)); }
    waveHit(wv) {   // 浪打到你坐的船：照船的種類推開幾格（方舟只怕濤）；一道浪只推一次
      const p = this.player, s = this.shipNow(); if (!s) return false;
      const on = new Set(this.world.shipFootprint(s.kind, s.x0, s.y0, s.dir || 'v').map(([x, y]) => U.key(x, y)));
      if (!this.waveCells(wv).some(([x, y]) => on.has(U.key(x, y)))) return false;
      wv.hit = true; const n = (WAVES[wv.kind].push[s.kind] | 0); if (!n) return false;
      const moved = this.galeShove(wv.dx, wv.dy, n);
      if (moved) { this.fx.push({ type: 'write', x: p.x, y: p.y, ch: wv.kind, color: G.INK.water, t: 0, dur: 0.7 }); this.message(tr('一道' + wv.kind + '打來，' + tn(s.kind) + '被推開了 ' + moved + ' 格。', (wv.kind === '濤' ? 'A great wave (濤)' : 'A swell (湧)') + ' rolls in and pushes your ' + tn(s.kind) + ' ' + EN.pl(moved, 'tile') + '.')); if (window.SFX && SFX.ram) SFX.ram(); this.renderer.shake = Math.max(this.renderer.shake || 0, wv.kind === '濤' ? 0.35 : 0.15); }
      return moved;
    }
    indoors() {          // 屋裡：地標屋舍，或磚圍得住（跟雨淋不淋燈同一個判定）；v0.8.8：站在水上不算，四周得有人造的磚門窗墟（先前海上四面深水也算圍住了）
      const p = this.player, w = this.world, d = DB[w.get(p.x, p.y)]; if (d && d.shelter) return true;
      if (!d || d.kind === 'water' || !(d.walk > 0) || !w.covered(p.x, p.y)) return false;
      const sh = w.roomShell(p.x, p.y); return !!sh && [...sh.values()].some(c => '磚甓門窗墟'.indexOf(c) >= 0);
    }
    ghostTouch(e, dt) {   // 魄兩格內：手裡的光每息有 ents.snuffP 的機會被吹熄，SNUFF_TIME 息後才點得著（燈帽吹不熄，蠟燭燒得快，見 updateStats）
      const p = this.player, s = this.held(), it = s && ITEMS[s.n];
      if (!it || !it.light || it.slot || p.snuffT > 0 || this.darkness() <= 0.5) return;
      if (Math.random() >= 1 - Math.pow(1 - this.ents.snuffP, dt)) return;
      p.snuffT = SNUFF_TIME; this.message(tr('魄撲上來，吹熄了手裡的「' + s.n + '」。' + SNUFF_TIME + ' 息後才點得著。', 'A wraith swooped in and blew out your ' + tn(s.n) + '. It won’t relight for ' + SNUFF_TIME + ' seconds.')); SFX.fail();
      if (!p.warned.snuff) { p.warned.snuff = true; this.toast(tr('吹燈', 'Snuffed'), tr('魄會撲上來吹熄手裡的光，' + SNUFF_TIME + ' 息後才點得著。燈帽吹不熄，但魄近身時蠟燭燒三倍快；地上的燈、火、旺灶三格內才燒得死魄。', 'Wraiths swoop in and blow out the light in your hand; it won’t relight for ' + SNUFF_TIME + ' seconds. A lamp hat can’t be blown out, but its candle burns three times as fast while a wraith is close. Only a lamp, fire or blazing stove on the ground burns wraiths within 3 tiles.'), 7000); }
    }
    shichen() { const hour = (this.dayT() * 24) % 24; if (EN.on) { const m = Math.floor(hour * 6) * 10, h = Math.floor(m / 60) % 24, mm = m % 60; return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm; } return SHICHEN[Math.floor(((hour + 1) % 24) / 2)] + '時'; }   // v0.9.82 英文寫鐘點、十分鐘一跳
    slots() { return BASE_SLOTS + 2 * this.player.pouches + (this.test ? TEST_BAG : 0); }          // 錦囊：每個多兩格；測試格另多三十格（v0.8.14）
    toolSlots() { return BASE_TOOLS + this.player.pouches; }           // 錦囊：每個多一格具欄
    pouchFull() { return this.player.pouches + this.count('錦囊') >= MAX_POUCHES; }   // 錦囊上限八個（v0.6.10）：已用的加上囊裡的湊滿八個就不給再織
    beastMult() { return this.diff.beasts; }
    hasGod() { const is = (s) => GODS.indexOf(s.n) >= 0; return this.player.tools.some(is) || this.player.bag.some(is); }   // 身上帶著神兵（具欄或囊；幾件都只算一重減益）
    hasHammer() { return this.hasGod(); }
    decayFloor() { return this.hasGod() ? this.diff.god.floor : DECAY_LEVEL; }
    decayDays() { return this.hasGod() ? this.diff.god.days : DECAY_DAYS; }
    godText() { const cn = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']; return tr('攜神兵：廿' + cn[this.diff.god.floor - 20] + '重以上' + cn[this.diff.god.days] + '日一減', 'Carrying a divine weapon: above tier ' + this.diff.god.floor + ', −1 tier every ' + this.diff.god.days + ' days'); }
    level() { return this.test ? TEST_LEVEL : Game.levelOf(this.player.cour); }   // 測試格：膽氣無窮（v0.8.10）
    levelAt(l) { return CUM[Math.max(0, Math.min(CUM.length - 1, l))]; }     // 到第 l 重要累積多少膽氣
    levelCost(n) { return levelCost(n); }
    levelFrac() { if (this.test) return 1; const l = this.level(); return U.clamp((this.player.cour - CUM[l]) / levelCost(l), 0, 1); }
    mult() { return 1 + Math.min(10, this.level()) / 10; }                 // 膽氣越高回得越快，十重兩倍
    // 衣甲
    wornList() { const w = this.player.worn; return SLOT_ORDER.map(k => w[k]).filter(Boolean); }
    wornFull() { return ARMOR_SLOTS.every(k => this.player.worn[k]); }
    ownedPiece(n) { return this.wornList().find(s => s.n === n) || this.player.bag.find(s => s.n === n) || null; }   // 同一類衣甲只留一件
    betterPiece(n) {     // 身上或囊裡同一格、更強（減傷更多）的衣甲（v0.7.1：製作欄標「已有更好的…」）；內襯、布褲這種沒有更高一等的就沒有
      const it = ITEMS[n]; if (!it || !it.slot || it.light) return null;
      return this.wornList().concat(this.player.bag).filter(s => { const o = ITEMS[s.n]; return o && o.slot === it.slot && !o.light && (o.red || 0) > (it.red || 0); }).sort((a, b) => ITEMS[b.n].red - ITEMS[a.n].red)[0] || null;
    }
    leftFrac(s) {        // 這件還剩幾成：衣甲照壽命、燈帽照蠟燭、漁網照網的耐久、工具照耐久；沒用過的算全新；沒有耐久的回 null
      const it = ITEMS[s.n] || {};
      if (it.slot && it.light) return (s.fuel || 0) / HAT_FUEL;
      if (it.slot) return s.dur === undefined ? 1 : s.dur / this.lifeOf(s);
      if (it.tile && DB[it.tile] && DB[it.tile].net) return s.dur === undefined ? 1 : s.dur / this.world.netDur(DB[it.tile].net);
      if (it.dur) return s.dur === undefined ? 1 : s.dur / it.dur;
      return null;
    }
    canRenew(s) { const f = s ? this.leftFrac(s) : null; return f === null || f < RENEW_AT; }   // 用過一半才能翻新（v0.7.1）
    tooNew(s, verb) { const f = this.leftFrac(s); this.message(tr('「' + s.n + '」還新（還剩 ' + Math.round(f * 100) + '%），用過一半才能' + verb + '。', 'Your ' + tn(s.n) + ' is still fairly new (' + Math.round(f * 100) + '% left); you can ' + ({ '修': 'mend', '修補': 'mend', '加固': 'reinforce', '翻新': 'renew', '重磨': 'regrind' }[verb] || verb) + ' it only once it’s half worn.')); SFX.fail(); }
    ironCount() { return this.wornList().filter(s => ITEMS[s.n].iron).length; }
    ironFull() { return this.ironCount() === 3; }                                                // 鐵甲鐵盔鐵靴齊：毒不侵
    armorRed() { return this.wornList().reduce((a, s) => a + (ITEMS[s.n].red || 0), 0); }      // 減傷：布五件一成，鐵三件加內襯布褲三成
    ironSpeed() { return 1 - 0.25 * this.ironCount() / 3; }                                      // 三件鐵慢四分之一
    ironAtk() { return 1 + 0.05 * this.ironCount() / 3; }                                        // 三件鐵攻擊加半成
    swimK() { return (this.player.azure ? 0.5 : 1) * (this.jiaoWorn() ? 0.5 : 1); }   // 鮫綃（v0.9.21）也減半
    jiaoWorn() { const s = this.player.worn && this.player.worn['襯']; return !!(s && s.n === '鮫綃'); }
    pearlShip() { return this.player.sailing && this.isNight() && this.has('鮫珠'); }   // 行船帶著鮫珠：夜裡船邊三格魄近不了（v0.9.21）
    northSea(x, y) { return y < -KUN_NORTH * G.WORLD_R; }   // 北冥（v0.9.21）：紙的北邊七成以外   // 落水的減益算幾成：青龍的水性減半（v0.8.3）
    workDrain() { return this.ironDrain() * this.mealK('麥'); }   // 採、鑿、出手耗的力：吃了麥餅那一頓少四分之一（v0.9.18）
    ironDrain() { return (1 + 0.08 * this.ironCount() / 3) * (this.player.swimming ? 1 + (SWIM_DRAIN - 1) * this.swimK() : 1); }   // 落水游泳時再翻倍                                      // 三件鐵飢愜力掉得快八分
    wornWarm() { return this.wornList().some(s => ITEMS[s.n].warm); }
    // 山海衣：五件穿齊、至少一件鎢鋼護具、十六重膽氣，衣上浮出獸紋；脫下任何一件即隱
    wornTung() { return ARMOR_SLOTS.some(k => { const s = this.player.worn[k]; return s && ITEMS[s.n] && ITEMS[s.n].tung; }); }   // 身上有沒有鎢鋼護具
    totemReady() { return this.level() >= TOTEM_LEVEL && this.wornFull() && this.wornTung(); }   // 山海衣：十六重、五件穿齊、至少一件鎢鋼
    totemOn() { return this.totemReady() && !this.player.totemOff; }
    toggleTotem() {
      const p = this.player; p.totemOff = !p.totemOff; this.barSig = '';
      if (!this.totemReady()) this.message(tr(p.totemOff ? '開關撥到「關」。' : '開關撥到「開」，但要五件穿齊、其中至少一件鎢鋼、膽氣十六重，獸紋才會顯。', p.totemOff ? 'Switch set to “off”.' : 'Switch set to “on” — but the beast patterns only show with all five pieces worn, at least one of tungsten steel, and courage tier 16.'));
      else this.message(tr(p.totemOff ? '山海衣收起獸紋，暫作普通服。' : '山海衣獸紋再現。', p.totemOff ? 'The Raiment hides its beast patterns and passes for plain clothes.' : 'The Raiment’s beast patterns return.')); SFX.toggle(); SFX.toggle();
    }
    ladder() { return this.totemOn() ? Math.floor(((this.test ? DECAY_LEVEL : this.level()) - TOTEM_LEVEL) / 7) : -1; }     // 十六至二十二重 0，二十三重 1，三十重 2……
    dmgMult() { const k = this.ladder(); return (k < 0 ? 1 : Math.pow(1.15, k + 1)) * this.ironAtk() * this.diff.dmg * (this.player.swimming ? 1 - (1 - SWIM_DMG) * this.swimK() : 1) * (this.onMud() ? MUD_ATK : 1); }        // 造成的傷害（v0.9 站在淖上七成五）
    baseTaken() { const k = this.ladder(); return (k < 0 ? 1 : Math.pow(1.15, -k)) * this.diff.taken; }   // 受到的傷害：山海衣的階、難度（不算衣甲）
    takenMult() { return this.baseTaken() * (1 - this.armorRed()); }  // 受到的「力」：再算衣甲
    quakeSafe(noPlat) { const p = this.player, t = this.world.get(p.x, p.y); return p.sailing || (QUAKE_SAFE.indexOf(t) >= 0 && !(noPlat && t === '台')); }   // 震傳不上台、棧與船；封豨拱得動台（noPlat，v0.8.9）
    kindMult(kind, noPlat) {   // 各質的傷害打幾折（v0.8.5）
      const p = this.player;
      if (kind === '力') return this.takenMult();
      const xk = this.xuanK();   // 玄甲：力以外的每一質都減（v0.8.34）
      if (kind === '震') return this.quakeSafe(noPlat) ? 0 : this.baseTaken() * (p.bai ? 1 - RESIST : 1) * xk * this.mealK('鯥');
      if (kind === '窒' || kind === '心') return this.baseTaken() * (p.zhu ? 1 - RESIST : 1) * xk * (kind === '心' ? this.mealK('冉遺') * this.mealK('黍') : 1);
      if (kind === '溺') return this.baseTaken() * (p.azure ? 1 - RESIST : 1) * xk;
      return xk * this.mealK('鰼鰼');           // 灼：難度與山海衣都不打折，只有玄甲減（v0.9.17 烤鰼鰼魚少四分之一）
    }
    xuanLayers() { const x = this.player.xuanjia || {}; return Object.keys(x).filter(id => RING[id]).length; }   // 玄甲幾層：從哪幾隻大魔王的影子身上取過經（只算三隻大魔王，立極那一卷不給）
    xuanK() { return U.r4(1 - XUAN_STEP * this.xuanLayers()); }
    hurt(dmg, kind, src) {   // 一切打在人身上、會掉命的傷害都走這裡（v0.8.5）；src = { name, big }，big 是神獸、魔王、共工
      const p = this.player, d = U.r4(dmg * this.kindMult(kind, src && src.noPlat));
      if (d <= 0) return 0;
      this.hitN = (this.hitN || 0) + 1; if (this.qin) this.stopQin(tr('挨了一下，琴聲斷了。', 'You were hit; the music broke off.'));   // 挨了幾下（觀天時看這個回過神來；餓、凍掉的命不算，v0.9.16）
      if (this.test) { p.lastHit = { kind, by: src ? src.name : '', big: !!(src && src.big), t: this.world.time }; return d; }   // 測試格：只有特效，命與愜意都不掉（v0.8.10）
      if (p.reviveT > 0) return 0;   // 逍遙：站起來那三息不受傷（v0.9.65）
      if (kind === '心') { p.san = Math.max(0, p.san - d); return d; }   // 心直接打愜意，不掉命（v0.8.6）
      if (p.trialLockT > 0) return 0;   // 試煉沒過，玄武替你鎖著命（v0.8.10）
      if (p.trial && p.hp - d < 1) { const left = U.r4(p.hp - 1); this.trialSave(); return left; }   // 影子不取人命：命只剩一點，這一回試煉沒過
      p.hp = Math.max(0, p.hp - d);
      p.lastHit = { kind, by: src ? src.name : '', big: !!(src && src.big), t: this.world.time };
      return d;
    }
    totemNear(x, y) { return this.totemOn() && U.cheb(x, y, this.player.x, this.player.y) <= 7; }
    lifeOf(s) { const it = ITEMS[s.n] || {}; return (it.life || ARMOR_LIFE) * DAY; }     // 衣甲壽命：一般一百八十日，鎢鋼三百六十日
    durText(s) { if (s.dur !== undefined && ITEMS[s.n] && ITEMS[s.n].ward) return tr('鎮' + Math.max(1, Math.ceil(s.dur - 1e-6)) + '日', 'ward ' + Math.max(1, Math.ceil(s.dur - 1e-6)) + 'd');   // 從船頭拿下來的首骨（v0.8.21）
      if (s.store && s.store.length) return tr(s.store.length + '樣', EN.pl(s.store.length, 'kind')); if (s.dur === undefined) return s.inf ? '∞' : '×' + s.c; const it = ITEMS[s.n] || {}; return it.slot ? Math.max(1, Math.ceil(s.dur / DAY)) + tr(' 日', 'd') : tr('耐 ', 'wear ') + Math.ceil(s.dur); }   // 耐久對折後可能有半點：顯示往上取整（真能再用幾次）
    wearRate(s) { return (s.wm || 1) * (HIT_MULT[this.player.hitWin.n] || 1); }                 // 這件現在的損耗速度
    effDays(s) { return Math.max(1, Math.ceil(s.dur / this.wearRate(s) / DAY)); }              // 照目前速度還能穿幾日
    wearItem(i) {        // 把囊裡第 i 格的衣甲穿上，原來那件回囊
      const p = this.player, s = p.bag[i]; if (!s) return false;
      const it = ITEMS[s.n]; if (!it || !it.slot) return false;
      const was = this.totemOn(), old = p.worn[it.slot];
      let piece;
      if (s.c > 1 && s.dur === undefined) { s.c--; piece = { n: s.n, c: 1 }; } else { p.bag.splice(i, 1); piece = s; }
      if (piece.dur === undefined && !it.light) piece.dur = this.lifeOf(piece);
      if (piece.wm === undefined) piece.wm = 1;
      p.worn[it.slot] = piece;
      if (old) p.bag.splice(Math.min(i, p.bag.length), 0, old);
      if (p.sel >= p.bag.length) p.sel = Math.max(0, p.bag.length - 1);
      this.barSig = ''; this.buildBag(); SFX.write();
      this.message(tr(it.light ? '戴上「' + piece.n + '」。' : '穿上「' + piece.n + '」' + (old ? '，脫下「' + old.n + '」' : '') + '。減傷 ' + Math.round(this.armorRed() * 100) + '%。', it.light ? 'You put on the ' + tn(piece.n) + '.' : 'You put on the ' + tn(piece.n) + (old ? ' and take off the ' + tn(old.n) : '') + '. Damage reduction ' + Math.round(this.armorRed() * 100) + '%.'));
      if (this.totemOn() && !was) this.toast(tr('山海衣', 'The Raiment'), tr('五件穿齊、一件鎢鋼、十六重膽氣，衣上浮出山海經裡的獸紋。七格內的獸慢一倍卻狠三分之二；你的攻擊 ' + Math.round(this.dmgMult() * 100) + '%、受傷 ' + Math.round(this.takenMult() * 100) + '%。', 'All five pieces worn, one of tungsten steel, courage tier 16: the beasts of the Classic of Mountains and Seas rise on your clothes. Beasts within 7 tiles move at half speed but hit two-thirds harder; your attack ' + Math.round(this.dmgMult() * 100) + '%, damage taken ' + Math.round(this.takenMult() * 100) + '%.'));
      return true;
    }
    metalOf(n) { const it = ITEMS[n] || {}; return GODS.indexOf(n) >= 0 ? 'god' : it.tung ? 'tung' : it.iron || (it.kind === 'tool' && n.charAt(0) === '鋼') ? 'iron' : ''; }   // 神兵、鎢鋼器、鐵器（鐵甲盔靴與鋼具）；其餘是石、布
    fixCost(s) {   // 這一件下一次修要什麼：鐵器、鎢鋼器照修過幾次（s.rg）加價；石具、布件、神兵回 null
      const m = s && this.metalOf(s.n); if (!m) return null; const k = Math.min(s.rg || 0, 3);
      if (m === 'god') { const d = {}; for (const n in TUNG_FIX[k]) d[n] = TUNG_FIX[k][n] * GOD_FIX; return d; }   // 神兵：鎢鋼的兩倍
      return m === 'tung' ? Object.assign({}, TUNG_FIX[k]) : { '鐵': IRON_FIX[k] };
    }
    matText(d) { return Object.keys(d).map(n => tn(n) + ' ' + d[n]).join(tr('、', ', ', '、')); }
    tipOf(n) { const it = G.item(n) || {}; return EN.on ? EN.cap(tn(n)) + (it.enFlavor ? '\n' + it.enFlavor : '') : it.flavor || n; }   // 囊格、具欄的提示（v0.9.82：英文先寫名字，說明第二步陸續補）
    hasAll(d) { for (const n in d) if (this.count(n) < d[n]) return false; return true; }
    godWhere(n) {        // v0.8.27：這件神兵世上還有沒有一把（身上、囊裡、櫃裡、地上的囊與荷包，裝在櫃裡的櫃也算）；有就說在哪
      const p = this.player, w = this.world, has = (list) => (list || []).some(s => s && (s.n === n || has(s.store)));
      if (has(p.tools)) return '具欄裡'; if (has(p.bag)) return '囊裡';
      for (const v of w.chests.values()) if (has(v)) return '櫃裡';
      for (const [k, v] of w.bags) if (has(v)) return w.purses.has(k) ? '荷包裡' : '地上的囊裡';
      return '';
    }
    godsOwned() { const p = this.player; return p.tools.concat(p.bag).filter(s => s && GODS.indexOf(s.n) >= 0); }   // 具欄與囊裡的神兵
    godFix(s) {          // 修神兵（v0.8.22 使用者說：按 C 在「神兵」那一類就修得到，不必先拿在手上）：照重磨的規矩，用過一半才修；料是鎢鋼的兩倍，力十六、飽二十
      const p = this.player; if (!s || !this.canAct()) return;
      if (p.swimming) { this.message(tr('身在水中，無從下手；先上岸。', 'You’re in the water and can’t work on it; get ashore first.')); return; }
      if (!this.canRenew(s)) { this.tooNew(s, '修'); return; }
      const r = G.RECIPES.find(x => x.id === 'regrind'), sta = (r.sta + 5) * GOD_FIX, food = 10 * GOD_FIX, need = this.fixCost(s);
      if (!this.hasAll(need)) { this.message(tr('修「' + s.n + '」' + (s.rg ? '（修過 ' + s.rg + ' 次）' : '') + '要' + this.matText(need) + '，力 ' + sta + '、飽 ' + food + '。', 'Mending the ' + tn(s.n) + (s.rg ? ' (mended ' + EN.pl(s.rg, 'time') + ' already)' : '') + ' takes ' + this.matText(need) + ', stamina ' + sta + ', food ' + food + '.')); SFX.fail(); return; }
      if (p.sta < sta) { this.message(tr('力有未逮，且歇一歇（修神兵要力 ' + sta + '）。', 'You lack the strength; rest a while (mending divine arms takes stamina ' + sta + ').')); SFX.fail(); return; }
      if (p.food < food) { this.message(tr('太餓了，修不動神兵。', 'Too hungry to mend divine arms.')); SFX.fail(); return; }
      for (const n in need) this.removeItem(n, need[n]); s.rg = (s.rg || 0) + 1;
      p.sta -= sta; p.food -= food; s.dur = ITEMS[s.n].dur; this.barSig = ''; this.afterCraft(r);
      this.message(tr('「' + s.n + '」修好了，用了' + this.matText(need) + '；下次要' + this.matText(this.fixCost(s)) + '。', EN.cap(tn(s.n)) + ' is mended, using ' + this.matText(need) + '; next time it takes ' + this.matText(this.fixCost(s)) + '.')); SFX.fuse(); this.buildCraft(); this.buildBag();
    }
    repairWorn(slot) {   // 布件用麻布一；鐵件、鎢鋼件照 fixCost 加價（力 4；鎢鋼力 12、飽 15）：壽命回滿，損耗從 1.5 倍重新起算；燈帽則是續蠟燭
      const p = this.player, s = p.worn[slot]; if (!s || !this.canAct()) return false;
      if (slot === '帽') { if (this.count('蠟燭') < 1) { this.message(tr('續燈帽要一根蠟燭。', 'Refitting the lamp hat takes one candle.')); SFX.fail(); return false; } this.removeItem('蠟燭', 1); s.fuel = HAT_FUEL; this.barSig = ''; this.buildBag(); this.message(tr('燈帽續上一根蠟燭：五百息。', 'The lamp hat takes a fresh candle: 500 seconds.')); SFX.write(); return true; }
      if (!this.canRenew(s)) { this.tooNew(s, '修補'); return false; }
      const it = ITEMS[s.n], need = this.fixCost(s) || { '麻布': 1 }, sta = it.tung ? 12 : 4, food = it.tung ? 15 : 0;   // 鎢鋼件修補耗力也耗飽
      if (!this.hasAll(need)) { this.message(tr('修補「' + s.n + '」' + (s.rg ? '（修過 ' + s.rg + ' 次）' : '') + '要' + this.matText(need) + (food ? '，力 ' + sta + '、飽 ' + food : '') + '。', 'Mending the ' + tn(s.n) + (s.rg ? ' (mended ' + EN.pl(s.rg, 'time') + ' already)' : '') + ' takes ' + this.matText(need) + (food ? ', stamina ' + sta + ', food ' + food : '') + '.')); SFX.fail(); return false; }
      if (food && p.food < food) { this.message(tr('太餓了，修不動鎢鋼。', 'Too hungry to mend tungsten steel.')); SFX.fail(); return false; }
      if (!this.spendSta(sta)) return false;
      if (food) p.food -= food;
      for (const n in need) this.removeItem(n, need[n]);
      if (this.metalOf(s.n)) s.rg = (s.rg || 0) + 1;
      s.dur = this.lifeOf(s); s.wm = REPAIR_WM; this.barSig = ''; this.buildBag(); SFX.fuse();
      const next = this.fixCost(s);
      this.message(tr('「' + s.n + '」修補好了，用了' + this.matText(need) + '：壽命回滿，損耗從 150% 起算。' + (next ? '下次要' + this.matText(next) + '。' : ''), 'Your ' + tn(s.n) + ' is mended, using ' + this.matText(need) + ': its lifespan is full again, and wear restarts at 150%.' + (next ? ' Next time it takes ' + this.matText(next) + '.' : ''))); return true;
    }
    takeOff(slot) {
      const p = this.player, s = p.worn[slot]; if (!s) return;
      if (this.bagUsed() >= this.slots()) { this.message(tr('囊已滿。', 'Your bag is full.')); SFX.fail(); return; }
      const was = this.totemOn();
      p.worn[slot] = null; p.bag.push(s); this.barSig = ''; this.buildBag(); SFX.write();
      this.message(tr('脫下「' + s.n + '」。' + (was ? '山海衣的獸紋隱去。' : ''), 'You take off the ' + tn(s.n) + '.' + (was ? ' The Raiment’s beast patterns fade.' : '')));
    }
    armorHit() {         // 挨了一下：十五息內算同一輪，一下 1.05、兩下 1.12、三下 1.2、四下 1.5，五下甲襯褲碎
      const p = this.player, win = p.hitWin, now = this.world.time, worn = this.wornList();
      if (!worn.length || this.test) return;
      if (win.n && now - win.start > 15) { for (const s of worn) s.wm = Math.min(WEAR_CAP, (s.wm || 1) * HIT_MULT[win.n]); win.n = 0; }
      if (!win.n) win.start = now;
      win.n++;
      if (win.n >= 5) {
        for (const s of worn) s.wm = Math.min(WEAR_CAP, (s.wm || 1) * HIT_MULT[4]);
        const gone = [];
        for (const k of ['甲', '襯', '褲']) if (p.worn[k]) { gone.push(p.worn[k].n); p.worn[k] = null; }
        win.n = 0; this.barSig = '';
        if (gone.length) { this.toast(tr('衣甲盡碎', 'Armour shattered'), tr('十五息內挨了五下，' + gone.join('、') + '都碎了。', 'Five hits within 15 seconds: your ' + gone.map(n => tn(n)).join(', ') + ' shattered.')); SFX.fail(); }
      }
    }
    addCourage(n, src) {   // src 'kill'：斃敵對生靈；'ghost'：魄煙滅（比例，不乘難度）；'gate'：點亮傳送點（v0.8.29，廿二重以後也給；v0.8.30 固定 +6 不乘難度）；其餘（製作、採集、讀碑、捕魚、煉丹）廿二重起就不長了。回傳實際加了多少
      const p = this.player, l0 = this.level();
      if (this.test) return n > 0 ? U.r4(n * (src === 'ghost' || src === 'gate' ? 1 : this.diff.cour || 1)) : 0;   // 測試格：膽氣無窮，不加不減
      if (src !== 'kill' && src !== 'ghost' && src !== 'gate' && l0 >= KILL_ONLY_LEVEL) { if (n > 0 && !this.killOnlyHinted) { this.killOnlyHinted = true; this.toast(tr('膽氣不長了', 'Courage stalls'), tr('廿二重起，膽氣只從斃敵對的生靈得來：白日八成、夜裡加半成。', 'From tier 22 on, courage comes only from slaying hostile creatures: 80% by day, 105% at night.')); } return 0; }
      if (n > 0 && src !== 'ghost' && src !== 'gate') n = U.r4(n * (this.diff.cour || 1));   // 傳送點固定 +6，不乘難度（v0.8.30 使用者定）   // 難度加成：初履 ×1.4、人間 ×1.25、宗師 ×1.15（魄煙滅是這一重的比例，不乘）
      p.cour += n;
      const l = this.level();
      if (l > l0) {
        let extra = '';
        if (l === SHIP_LEVEL) extra = tr('可以造孤帆與方舟了。', ' You can now build skiffs and arks.');
        else if (l === TOTEM_LEVEL) extra = tr('五件衣甲穿齊、其中至少一件鎢鋼，衣上便浮出山海衣的獸紋：七格內獸慢而狠，你的攻擊 ×1.15。', ' Wear all five pieces of clothes and armour, at least one of tungsten steel, and the Raiment’s beast patterns appear: beasts within 7 tiles grow slower but fiercer, and your attack ×1.15.');
        else if (l > TOTEM_LEVEL && (l - TOTEM_LEVEL) % 7 === 0) extra = tr('山海衣再深一層：攻擊再 ×1.15，受傷再 ÷1.15。', ' The Raiment deepens: attack ×1.15 again, damage taken ÷1.15 again.');
        else if (l === KILL_ONLY_LEVEL) extra = tr('從此膽氣只從斃敵對的生靈得來：白日八成、夜裡加半成。', ' From now on, courage comes only from slaying hostile creatures: 80% by day, 105% at night.');
        else if (l === DECAY_LEVEL + 1) extra = tr('過了卅一重，三日一減，不低於卅一重。', ' Past tier 31, courage drops a tier every 3 days, but never below 31.');
        this.toast(tr('膽氣又進一重', 'Courage rises a tier'), tr('第 ' + l + ' 重：回復 ' + Math.round(this.mult() * 100) + '%。' + extra, 'Courage tier ' + l + ': recovery ' + Math.round(this.mult() * 100) + '%.' + extra)); SFX.learn();
        this.barSig = '';
      }
      return n;
    }
    dropLevels(n) {          // 直接掉 n 重，保留這一重裡的進度比例
      const p = this.player, l = this.level(); if (l <= 0 || this.test) return;
      const frac = this.levelFrac(), nl = Math.max(0, l - n);
      p.cour = U.r4(this.levelAt(nl) + frac * levelCost(nl)); p.decayAt = 0; this.courSig = '';
    }
    decayCourage() {
      const p = this.player, l = this.level(); if (l <= this.decayFloor()) return;
      const frac = (p.cour - CUM[l]) / levelCost(l);
      p.cour = Math.min(U.r4(CUM[l] - 1e-4), U.r4(CUM[l - 1] + frac * levelCost(l - 1)));
      this.toast(tr('膽氣衰減', 'Courage fades'), tr((this.hasGod() ? '身攜神兵，' + ['', '一', '二', '三', '四'][this.decayDays()] + '日一減' : '過了卅一重，三日一減') + '：現在第 ' + this.level() + ' 重。', (this.hasGod() ? 'Carrying divine arms: −1 tier every ' + (this.decayDays() === 1 ? 'day' : this.decayDays() + ' days') : 'Past tier 31: −1 tier every 3 days') + '. Now at tier ' + this.level() + '.'), 6000);
    }
    // 照明：手裡的火把或蠟燭、頭上的燈帽
    heldLight() { if (this.player.snuffT > 0) return 0; const s = this.held(); const it = s && ITEMS[s.n]; return it && it.light ? it.light : 0; }   // 被魄吹熄時手裡的光不算
    hat() { return this.player.worn['帽'] || null; }                                     // 戴在頭上的燈帽才亮
    ownsHat() {   // 身上、囊裡、櫃裡（連櫃裡的櫃）有沒有燈帽（v0.9.75）
      const p = this.player, has = (l) => Array.isArray(l) && l.some(st => st && (st.n === '燈帽' || has(st.store)));
      return !!(p.worn['帽'] && p.worn['帽'].n === '燈帽') || has(p.bag) || [...this.world.chests.values()].some(has);
    }
    hatEve() {   // v0.9.75 使用者定：魄來的前一天（第 ghost − 1 日起、魄夜還沒到）身上沒有燈帽，停下來說一次怎麼做
      const N = this.diff.ghost, when = tr(this.day() >= N ? '今晚' : '明晚', this.day() >= N ? 'tonight' : 'tomorrow');
      this.talk(tr('魄要來了', 'The wraiths are coming'), [
        tr(when + '入夜起（第 ' + N + ' 夜），魄夜行。牠們穿得過磚，會撲上來吹熄你手裡的火把與蠟燭；身上的光只逼得退牠們。', 'From nightfall ' + when + ' (night ' + N + '), the wraiths walk. They pass through bricks and swoop in to blow out the torch or candle in your hand; the light you carry only drives them back.'),
        tr('你還沒有燈帽。燈帽戴在頭上，魄吹不熄：<b>麻布二、蠟燭一</b>。麻布是麻四棉二；蠟燭是棉一配肉一（兩根），或棉一配油脂一（三根）。', 'You have no lamp hat yet. Worn on your head, a lamp hat can’t be blown out by wraiths: <b>2 hemp cloth, 1 candle</b>. Hemp cloth is 4 hemp and 2 cotton; candles are 1 cotton with 1 meat (two candles), or 1 cotton with 1 fat (three).'),
        tr('來不及的話，先做火把（石子一、草三、木二），在屋裡、門口擺幾盞燈（石二、火把一）——地上的燈、火、旺灶三格內，魄才燒得死。', 'If there’s no time, make torches first (1 pebble, 3 grass, 2 wood) and set a few lamps (2 stone, 1 torch) inside and by the door: wraiths only burn away within three tiles of a lamp, fire or blazing stove on the ground.'),
      ], [{ label: tr('看製作欄（燈火）', 'Open crafting (Light)'), fn: () => { this.craftCat = '燈火'; if ($('craft').classList.contains('hidden')) this.toggleCraft(); else this.buildCraft(); } }, { label: tr('知道了', 'Got it') }]);
    }
    anyHat() { return this.player.worn['帽'] || this.player.bag.find(s => s.n === '燈帽') || null; }
    hatLight() { const h = this.hat(); return h && h.fuel > 0 ? ITEMS['燈帽'].light : 0; }
    lightRadius() { return Math.max(this.heldLight(), this.hatLight()); }
    hasLight() { return this.lightRadius() > 0; }
    torchLit() { return this.viewDark() > 0.5 && this.hasLight(); }
    playerLight() { return 4.5 - 1.5 * this.viewDark() + this.lightRadius(); }
    canAct() { const p = this.player; return !p.dead && p.knock <= 0 && p.ctrl && !(p.dozeT > 0); }   // 打盹的一息動不了（v0.9.59）
    vignette() {
      const p = this.player;
      return { red: p.hp < p.hpMax / 2 ? (1 - p.hp / (p.hpMax / 2)) * 0.6 : 0, green: p.poisonT > 0 ? 0.45 : 0, blue: p.insane ? 0.55 : p.swimming ? 0.4 : (p.san < 20 ? 0.25 : 0) };
    }

    // ---------- 主迴圈 ----------
    panelOpen() {   // v0.8.30 使用者定：面板一打開遊戲就停（野外開著面板不安全）——製作、地圖、見聞錄、生存之道、碑文、櫃、灶、鼎、荷包、傳送、船
      if (!this.panelEls) this.panelEls = PANELS.map(id => $(id)).filter(Boolean);
      return this.panelEls.some(e => !e.classList.contains('hidden'));
    }
    frame(ts) {   // v0.9.34：一幀出了錯照樣排下一幀，不讓整局凍住（錯記在主控台，最多記五回）
      try { this.frameStep(ts); }
      catch (err) { this.frameErrs = (this.frameErrs || 0) + 1; if (this.frameErrs <= 5) console.error('frame', err); }
      finally { requestAnimationFrame((t) => this.frame(t)); }
    }
    frameStep(ts) {
      const dt = Math.min(0.05, (ts - this.last) / 1000 || 0.016); this.last = ts;
      const p = this.player, halt = this.paused || this.panelOpen() || !!this.flight || !!this.demoDone;   // 騎鵬（v0.9.26）飛著的時候世界停著，畫面照走
      if (this.flight && !this.paused) { this.animT = (this.animT || 0) + dt; this.flightTick(dt); }
      if (halt !== this.halted) { this.halted = halt; document.body.classList.toggle('halted', halt); }   // v0.9.4：停著時 HUD 上一閃一閃的也停（style.css 的 body.halted）
      if (halt && p.dozeT > 0) p.dozeT = 0;   // v0.9.62：打盹那一息打開介面，盹就醒了（原本停著不倒數，製作欄按什麼都沒反應）
      if (!halt) {
        this.animT = (this.animT || 0) + dt;   // 畫面動畫的鐘（v0.9.4）：只在遊戲走的時候走
        if (p.knock > 0) {                       // 昏迷：五倍速過一刻，周圍照常
          const step = Math.min(dt * 5, p.knock);
          this.keys.clear(); this.action = null;
          this.update(step);
          p.knock -= step;
          $('knock-left').textContent = tr('還有 ' + Math.ceil(p.knock) + ' 息', EN.pl(Math.ceil(p.knock), 'second') + ' left');
          if (p.knock <= 0) this.wake();
        } else this.update(dt);
      }
      const rdt = halt && !this.flight ? 0 : dt;   // v0.9.4 使用者定：開著任何介面（製作、大地圖、灶、鼎……）或暫停時，連畫面也停住——雨絲、水光、火苗、字的晃動都不動
      this.tiltTick(rdt);   // 共工的空：畫面斜三度（v0.9）
      this.renderer.draw(this, rdt, this.animT || 0);
      if (this.gaze) this.gazeTick(rdt, !halt);   // 觀星：天空畫在地上那張上面（v0.9.16）
      { const wx = this.wxHere(); SFX.rain(!halt && (wx === 'rain' || wx === 'thunder')); }   // 乾地上聽不到雨（v0.9.17）
      if (!$('map').classList.contains('hidden')) { this.mapAcc += dt; if (this.mapAcc > 0.5) { this.mapAcc = 0; this.renderer.drawBigMap(this, $('bigmap')); } }
    }
    update(dt) {
      const p = this.player;
      this.world.tick(dt, p.x, p.y);
      if (this.day() !== p.lastDay) this.newDay();
      if (this.demo() && !this.demoDone) { if (this.demoOver()) { this.demoEnd(); return; } this.demoTick(); }   // 試玩服（v0.9.38）：魄來的頭一夜過完的天亮就到這裡（v0.9.73 照難度）
      this.handleMove(dt);
      this.qinTick(dt); this.festTick(dt);   // 琴、節令（v0.9.66）
      if (this.flockWait && !p.sailing && !p.swimming && this.flockWait !== U.key(p.x, p.y)) this.gatherCompanions();   // 上了岸、挪了一步：叫留在原地的馴鷹過來（v0.9.34）
      if (p.sailing && p.ship && p.ship.skulls && p.ship.skulls.length) {   // 船頭的首骨到期風化
        const gone = p.ship.skulls.filter(x => x[1] <= this.world.time).map(x => x[0]);
        if (gone.length) { this.shipSkulls(p.ship); this.message(tr('船頭的' + gone.join('、') + '風化了' + (p.ship.skulls.length ? '，還有' + p.ship.skulls.map(x => x[0]).join('、') + '鎮著。' : '，船頭空了。'), 'The ' + gone.map(n => tn(n)).join(', ') + ' on the prow weathered away' + (p.ship.skulls.length ? '; the ' + p.ship.skulls.map(x => tn(x[0])).join(', ') + (p.ship.skulls.length === 1 ? ' still stands guard.' : ' still stand guard.') : '; the prow is bare now.'))); }
      }
      this.checkFog();
      this.checkWarn();
      this.tickStove(); this.tickKiln(); this.tickDing();
      this.updateAction(dt);
      this.ents.update(dt, this);
      if (this.player.azure) { this.mendAcc = (this.mendAcc || 0) + dt; if (this.mendAcc >= 1) { this.mendShips(this.mendAcc); this.mendAcc = 0; } }
      this.weatherTick(dt);
      this.fishTick(dt);   // 垂釣（v0.9.17）
      this.wuhouTick(dt);   // 物候冊（v0.9.19）
      this.jiaoTick(dt); this.kunTick(dt);   // 鮫人、鯤（v0.9.21）
      this.roomTick();   // 屋有其用、匾（v0.9.26）
      this.wakeTick(dt);   // 不寐（v0.9.59）
      this.xiuTick(dt); this.cunTick(dt);   // 字民與村（v0.9.69）：休、明、囷，字民
      if (this.player.sailing) this.offBed();   // 方舟上的床：人不站在床那格（v0.9.59）
      this.updateStats(dt);
      for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.t += dt; if (f.t >= f.dur) this.fx.splice(i, 1); }
      { const wt = this.world.time; if (this.lastT != null && wt > this.lastT) this.played = U.r4(this.played + Math.min(wt - this.lastT, DAY * 2)); this.lastT = wt; }   // 玩了多久跟著日子走（睡覺、重生跳過的也算；讀檔挪的時刻不算）
      this.saveAcc += dt; if (this.saveAcc > AUTOSAVE_T) { this.saveAcc = 0; this.save(); }   // v0.9.41：每十息存一回「繼續遊戲」（原本二十息、存回這一局那格）
      this.achTick(dt);   // 成就（v0.9.54）
      this.updateHUD();
    }
    newDay() {
      const p = this.player, prevDay = p.lastDay; p.lastDay = this.day();
      this.jarAge(prevDay === undefined ? 1 : Math.max(0, p.lastDay - prevDay));   // 甕（v0.9.21）
      this.kunDay();   // 鯤離了水會乾（v0.9.21）
      this.cunDay();   // 字民吃穀、看屋（v0.9.69）
      let fermented = 0;
      for (let i = p.bag.length - 1; i >= 0; i--) {
        const s = p.bag[i];
        if (s.n !== '果' || s.inf) continue;
        const ds = this.fruitDays(s);
        let k = 0; while (k < ds.length && p.lastDay - ds[k] >= FERMENT_NIGHTS) k++;   // 由陳到新，前面幾顆放滿了十五夜
        if (!k) continue;
        ds.splice(0, k); s.c -= k; fermented += k;
        if (s.c <= 0) p.bag.splice(i, 1);
      }
      if (fermented) {
        const left = this.addItem('醉果', fermented);
        if (left > 0) this.addItem('果', left, { d: p.lastDay - FERMENT_NIGHTS });   // 囊滿放不下的，先留在果裡，明天再醉
        this.toast(tr('果子醉了', 'Fruit fermented'), tr((fermented - left) + ' 顆放滿十五夜的果變成了醉果' + (left > 0 ? '，囊滿，還有 ' + left + ' 顆沒處放' : '') + '。吃了昏迷一刻；二醉果合一淡水成酒。', EN.pl(fermented - left, 'piece', 'pieces') + ' of fruit kept for fifteen nights turned into fermented fruit' + (left > 0 ? '; your bag is full, and ' + left + (left === 1 ? ' more has' : ' more have') + ' nowhere to go' : '') + '. Eating one knocks you out for a while; two fermented fruits and a bottle of fresh water make wine.'));
      }
      this.buildBag();
    }

    // ---------- 生存數值：命、飽、暖、力、愜意 ----------
    content() { const p = this.player, at = this.diff.content || CONTENT_AT; return p.food >= at && p.warm >= at && p.sta >= p.staMax * at / 100; }   // 飽暖力都九成以上（逍遙七成，v0.9.79）
    snowDrain() { const p = this.player; return p.snowT > SNOW_GRACE ? Math.min(SNOW_MAX, SNOW_RATE + SNOW_RAMP * (p.snowT - SNOW_GRACE)) : 0; }   // 雪域每息多掉的暖：第六息 1.1、第二十息 2.5、三十五息起封頂 4
    updateStats(dt) {
      const p = this.player, w = this.world, m = this.mult();
      if (this.test) this.fillTest();
      const tile = w.get(p.x, p.y), td = DB[tile];
      p.caveK = U.clamp((p.caveK || 0) + ((td.cave ? 1 : 0) - (p.caveK || 0)) * Math.min(1, dt * 1.5), 0, 1);   // 進出洞窟，眼前一兩息內暗下來、亮回去
      const dark = this.viewDark(), desert = td.desert && !p.sailing;
      const drain = this.ironDrain();
      p.food = Math.max(0, p.food - dt * 0.14 * drain * this.diff.hunger * this.mealK('稷'));   // 初履餓得慢兩成（v0.6.10）、逍遙慢一半（v0.9.79）；稷粥那一頓慢四分之一（v0.9.18）
      const nearSnow = w.nearChar(p.x, p.y, '雪', SNOW_R);   // 雪域：五格內待久了越來越冷
      p.snowT = nearSnow ? (p.snowT || 0) + dt : 0; if (!nearSnow) p.warned.snow = false;
      p.heatT = Math.max(0, (p.heatT || 0) - dt);            // 烤食的熱氣慢慢散
      const snowHere = w.wxAt(p.x, p.y) === 'snow', snowStill = snowHere && (p.stillT || 0) >= SNOW_STILL && !td.shelter && !w.heatNear(p.x, p.y, 2) && !this.indoors() && !this.plumOn();   // v0.9.66 《梅花三弄》   // 雪天在屋外站著不動（v0.9.15）
      if (!snowHere) p.warned.snowStill = false;
      let dw;
      if (td.shelter) dw = 5;
      else if (w.heatNear(p.x, p.y, 2)) dw = 4;
      else {
        dw = dark > 0.5 ? -0.7 : 1.5;
        if (tile === '雪') dw -= 1.2;
        if (desert && dark > 0.5) { dw -= DESERT_COLD; if (!p.warned.desertNight) { p.warned.desertNight = true; this.toast(tr('大漠夜寒', 'Desert night chill'), tr('太陽一落，沙漠冷得刺骨，暖每息再 −' + DESERT_COLD + '。生個火、穿上內襯。', 'Once the sun sets, the desert turns bitterly cold: warmth −' + DESERT_COLD + ' more per second. Light a fire and put on an undershirt.')); } }
        if (p.snowT > SNOW_GRACE) { dw -= this.snowDrain(); if (!p.warned.snow) { p.warned.snow = true; this.toast(tr('寒氣逼人', 'Biting cold'), tr('離雪域太近，暖越掉越快。離遠些、生個火；或吃口烤的，熱氣九十息內凍不傷命。', 'Too close to the snowfields: your warmth drains faster and faster. Move away, light a fire, or eat something grilled — for 90 seconds the cold can’t hurt your life.')); } }
        if (td.kind === 'water') dw -= 1.0;
        if (snowStill) { dw -= SNOW_STILL_WARM; if (!p.warned.snowStill) { p.warned.snowStill = true; this.toast(tr('站著挨凍', 'Standing in the cold'), tr('雪天在屋外站了二十息不動：暖每息多掉 ' + SNOW_STILL_WARM + '、力不回反掉（每息 −' + SNOW_STILL_STA + '）。走動走動、進屋、靠著火就好。', 'You’ve stood still outdoors in the snow for 20 seconds: warmth drops ' + SNOW_STILL_WARM + ' more per second, and stamina drains instead of recovering (−' + SNOW_STILL_STA + ' per second). Move about, go inside or stand by a fire.')); } }
        if (dw < 0) { if (this.wornWarm()) dw *= 0.5; if (this.torchLit()) dw *= 0.4; dw *= this.mealK('菽') * (this.diff.warmK || 1); }   // 豆羹那一頓暖掉得慢四分之一（v0.9.18）；逍遙暖的流失減半（v0.9.79）
      }
      p.warm = U.clamp(p.warm + dw * dt, 0, 100);
      if (w.nearChar(p.x, p.y, '泉', 1)) { p.hp = Math.min(p.hpMax, p.hp + 2 * dt); p.warm = Math.min(100, p.warm + 1.5 * dt); }
      if (tile === '湯') {           // 泡溫泉：暖（旁邊兩格就暖，見 heatNear）、命、愜意都回
        p.hp = Math.min(p.hpMax, p.hp + SPRING_HP * dt); p.san = Math.min(100, p.san + this.sanUp(SPRING_SAN * dt));
        if (!p.warned.spring) { p.warned.spring = true; this.toast(tr('泡溫泉', 'Hot spring'), tr('暖烘烘的：命每息 +' + SPRING_HP + '、愜意 +' + SPRING_SAN + '，旁邊兩格也暖。', 'Warm and cosy: life +' + SPRING_HP + ' and ease +' + SPRING_SAN + ' per second; within two tiles of it you stay warm too.')); }
      }
      if (!p.sailing && w.nearChar(p.x, p.y, '熔', 1)) {   // 貼著熔岩：燙傷
        this.hurt(LAVA_BURN * dt, '灼', { name: '熔岩' }); p.hurtT = Math.max(p.hurtT, 1);
        if (!p.warned.lava) { p.warned.lava = true; this.toast(tr('燙！', 'Hot!'), tr('貼著熔岩站，命每息 −' + LAVA_BURN + '。退開一格就好；兩格內取暖倒是不錯。', 'Standing right by lava: life −' + LAVA_BURN + ' per second. Step back a tile; within two tiles it’s a fine place to warm up.')); }
      } else if (p.warned.lava && !w.nearChar(p.x, p.y, '熔', 3)) p.warned.lava = false;
      // 手裡的光會燒
      const hs = this.held(), hit = hs && ITEMS[hs.n];
      if (p.fearT > 0) p.fearT = Math.max(0, p.fearT - dt * (this.mealOn('文鰩') ? 2 : this.mealOn('黍') ? 1 / this.mealCut() : 1));   // 黍糕那一頓懼消得快（v0.9.18）   // 懼（v0.8.6）：出不了手；烤文鰩魚消得快一倍（v0.9.17）
      if (p.confuseT > 0) { p.confuseT = Math.max(0, p.confuseT - dt * (this.mealOn('文鰩') ? 2 : 1)); if (!p.confuseT) this.message(tr('頭不暈了，方向回來了。', 'Your head clears; your sense of direction returns.')); }   // 亂（v0.8.25）：方向鍵轉九十度
      if (p.snuffT > 0) { p.snuffT = Math.max(0, p.snuffT - dt); if (!p.snuffT && hit && hit.light) this.message(tr('手裡的「' + hs.n + '」又點著了。', 'The ' + tn(hs.n) + ' in your hand is lit again.')); }
      if (dark > 0.5 && hit && hit.light && hit.life && !(p.snuffT > 0)) {
        p.burn[hs.n] = (p.burn[hs.n] || 0) + dt;
        if (p.burn[hs.n] >= hit.life) { p.burn[hs.n] = 0; this.removeItem(hs.n, 1); this.message(tr('一支' + hs.n + '燃盡了。', EN.cap(EN.a(tn(hs.n))) + ' burned out.')); }
      }
      const hat = this.hat();
      const otherLight = w.lightNear(p.x, p.y, 3) || this.heldLight() > 0 || this.ents.dragonNear(p.x, p.y, 3);   // 三格內有別的光，燈帽先熄著
      if (dark > 0.5 && hat && hat.fuel > 0 && !otherLight) { hat.fuel = Math.max(0, hat.fuel - dt * (this.ents.ghostNear(p.x, p.y, 2) ? HAT_GHOST_BURN : 1));   // 魄兩格內：蠟燭燒三倍快
        if (hat.fuel <= 0) { this.toast(tr('燈帽暗了', 'Lamp hat out'), tr('蠟燭燒完了。選中蠟燭按 V 續上。', 'The candle burned down. Select a candle and press V to refit it.')); this.barSig = ''; } }
      // 力：每兩息回一點；愜意：每十五息掉一點
      if (p.swimming) p.sta = Math.max(0, p.sta - 0.5 * this.swimK() * dt);       // 游泳：力不回，反而每息掉 0.5（水性減半）
      else if (desert && dark <= 0.5 && !this.indoors() && !this.mealOn('鰼鰼')) {   // 大漠的白天：烈日當頭，力不回反掉（烤鰼鰼魚：食之不癉，v0.9.17）
        p.sta = Math.max(0, p.sta - DESERT_STA * dt);
        if (!p.warned.desertDay) { p.warned.desertDay = true; this.toast(tr('烈日當頭', 'Blazing sun'), tr('大漠的白天，力不回反掉（每息 −' + DESERT_STA + '）。找綠洲、走陰涼的岩丘，或趁夜趕路——夜裡又冷。', 'Desert daytime: stamina drains instead of recovering (−' + DESERT_STA + ' per second). Find an oasis, keep to the shade of rocky dunes, or travel by night — though the nights are cold.')); }
      }
      else if (snowStill) p.sta = Math.max(0, p.sta - SNOW_STILL_STA * dt);   // 雪天站著不動：力不回反掉（v0.9.15）
      else p.sta = Math.min(p.staMax, p.sta + 0.5 * m * dt * (1 - WAKE_STA * this.wakeK()) * (this.teaOn() ? G.TEA_STA : 1) * (this.xiuOn ? XIU_STA : 1) * (this.diff.staK || 1));   // 逍遙力回快一半（v0.9.79）   // 休：靠著木歇著，力回得快一倍（v0.9.69）   // 不寐：力回得慢（v0.9.59）；茶湯力回快一成（v0.9.66）
      if (!desert) { p.warned.desertDay = false; p.warned.desertNight = false; }
      if (this.diff.god.sta && this.hasGod()) p.sta = Math.max(0, p.sta - this.diff.god.sta * dt);   // 宗師：神兵壓身，力慢慢掉
      if (p.swimming) {
        p.swimT -= dt * (p.azure ? SWIM_AZURE : 1) * (this.jiaoWorn() ? JIAO_SWIM : 1) * this.mealK('陵魚') * this.mealK('稻');   // 鮫綃：再慢五分之一（v0.9.21）   // 烤陵魚：撐得久四分之一（v0.9.17）   // 青龍教的水性：倒數慢四分之一（v0.8.2）
        if (p.swimT <= 0 && this.has('木板')) { this.removeItem('木板', 1); p.swimT += PLANK_SWIM; this.buildBag(); this.message(tr('抱住一塊木板，多撐 ' + PLANK_SWIM + ' 息。' + (this.has('木板') ? '還有 ' + this.count('木板') + ' 塊。' : '最後一塊了。'), 'You cling to a plank: ' + PLANK_SWIM + ' more seconds.' + (this.has('木板') ? ' ' + EN.pl(this.count('木板'), 'plank') + ' left.' : ' That was the last one.'))); }
        this.tickDeploy(dt);
        if (p.swimming && p.swimT <= 0) { p.hp = 0; this.die('溺'); if (!p.dead) this.trialTick(dt); return; }   // 玄武鎖著命時溺不死，但鎖照樣倒數（v0.8.15 自查）
      }
      if (tile === '沼' && !p.sailing) {           // 陷在沼裡：力不回反掉、身子發冷；力耗光就跟累倒一樣掉命
        p.sta = Math.max(0, p.sta - BOG_STA * dt); p.warm = Math.max(0, p.warm - BOG_WARM * (this.diff.warmK || 1) * dt);
        if (!p.warned.bog) { p.warned.bog = true; this.toast(tr('陷進沼澤', 'Stuck in a marsh'), tr('一步一拖，力一直掉、身子發冷，力耗光就要掉命。退出去，或選中棧面向沼按 F 搭上棧（木四成棧二）。', 'Every step drags: stamina keeps falling and you grow cold; once stamina runs out you lose life. Back out, or select boardwalk, face the marsh and press F to lay it (4 wood make 2 lengths of boardwalk).')); }
      } else if (p.warned.bog) p.warned.bog = false;
      const wk = this.wakeK();
      if (this.content() && !wk) p.san = Math.min(100, p.san + this.sanUp(SAN_REST * m * dt));   // 吃飽穿暖有力氣：心裡踏實，愜意慢慢回（不寐時不回，v0.9.59）
      else if (!this.content()) p.san = Math.max(0, p.san - dt / 15 * drain * (this.diff.sanK || 1));   // 逍遙掉一半（v0.9.79）
      if (wk) p.san = Math.max(0, p.san - WAKE_SAN * wk * dt);   // 不寐：愜意每息多掉（v0.9.59）
      this.sanAcc += dt;
      if (this.sanAcc >= 60) {                     // 每分鐘：鹿呦、雀鳴、海浪各 +1
        this.sanAcc = 0; const heard = [];
        if (this.ents.nearOf('鹿', p.x, p.y, 10)) heard.push('鹿呦');
        if (this.ents.nearOf('雀', p.x, p.y, 10)) heard.push('雀鳴');
        if (w.nearChar(p.x, p.y, '淼', 8)) heard.push('海浪');
        if (heard.length) { p.san = Math.min(100, p.san + this.sanUp(heard.length * m)); this.fx.push({ type: 'float', x: p.x, y: p.y, text: tr(heard.join(' '), heard.map(h => ({ '鹿呦': 'deer call', '雀鳴': 'sparrows', '海浪': 'waves' })[h] || h).join(', ')) + ' +' + heard.length, color: G.INK.water, t: 0, dur: 1.4 }); }
      }
      // 魄：四格內、身上與三格內都無光，蝕心耗力（人間初履每息 −4、宗師 −5）；屋裡沒燈而八格內有魄繞著，愜意也緩緩掉
      const unlit = dark > 0.5 && !this.hasLight() && !w.lightNear(p.x, p.y, 3) && !(p.reviveT > 0);   // 逍遙站起來那三息，魄也蝕不了心（v0.9.65）
      if (unlit && !this.ents.ghostNear(p.x, p.y, 4) && this.ents.ghostNear(p.x, p.y, ROOM_DREAD_R) && this.indoors() && !this.mingNow) {   // 明：月照進窗，屋裡不算沒燈（v0.9.69）
        p.san = Math.max(0, p.san - ROOM_DREAD * dt);
        if (!p.warned.dread) { p.warned.dread = true; this.toast(tr('屋外有魄', 'Wraiths outside'), tr('屋裡沒燈，心裡發毛，愜意慢慢掉。屋裡點一盞燈（三格內），魄就近不了。', 'No lamp indoors, and it unsettles you: ease slowly falls. Light a lamp inside (within 3 tiles) and wraiths can’t come near.'), 7000); }
      }
      if (unlit && this.ents.ghostNear(p.x, p.y, 4)) { p.san = Math.max(0, p.san - this.diff.ghostSan * dt * this.mealK('冉遺')); p.sta = Math.max(0, p.sta - 2 * dt * drain); if (!p.warned.drain) { p.warned.drain = true; this.toast(tr('魄近身', 'A wraith is near'), tr('心裡發涼，手腳發軟。點亮火把或蠟燭。', 'A chill in your heart, weakness in your limbs. Light a torch or a candle.')); } }
      this.chokeTick(dt);   // 窒（v0.8.25）：鎖喉，力與愜意掉，力光了照力盡掉命
      this.fireTick(dt);    // 畢方的訛火（v0.8.25）
      this.gongTick(dt);    // 共工的淖、泥、焦（v0.9）
      // 毒
      if (p.poisonT > 0) { p.poisonT -= dt; const pk = this.mealK('何羅'); if (p.poisonBy) this.bossPoison(p.poisonPer * dt * pk); else p.hp = Math.max(0, p.hp - p.poisonPer * dt * pk); if (p.poisonT <= 0) { p.poisonPer = 0; p.poisonBy = null; this.message(tr('毒勁過了。', 'The poison has worn off.')); } }
      p.hurtT = Math.max(0, p.hurtT - dt); p.atkT = Math.max(0, p.atkT - dt); if (p.reviveT > 0) p.reviveT = Math.max(0, U.r4(p.reviveT - dt));
      // 命：飽、暖、力、愜意都在七成五以上才回（v0.4.13 前是飽愜力八成）；餓、凍、力盡都耗。先看是不是已經沒命了，免得回血把零命救回來
      if (p.hp <= 0) { this.die(this.deathCause()); return; }
      let dh = 0;
      if (p.food <= 0) dh -= 2;
      if (p.warm <= 0 && p.heatT <= 0) dh -= 3;   // 有熱氣時凍不傷命
      if (p.sta <= 0) dh -= 2;
      if (dh === 0 && p.hurtT <= 0 && p.food >= 75 && p.warm >= 75 && p.san >= 75 && p.sta >= 75) dh = 1 * m * (this.mealOn('赤鱬') ? 1 / this.mealCut() : 1);   // 烤赤鱬：回命快（v0.9.17）
      p.hp = U.clamp(p.hp + dh * dt, 0, p.hpMax);
      // 神志：愜意歸零則時能控時失控，失控越來越長
      if (p.san <= 0) {
        if (!p.insane) { p.insane = true; p.ctrl = true; p.ctrlT = 2; p.zeroSan = 0; this.toast(tr('神志不清', 'Losing your mind'), tr('畫面泛藍，手腳不聽使喚。做點東西、吃點好的、睡一覺。', 'The world turns blue and your limbs won’t obey. Make something, eat something good, get some sleep.')); }
        p.zeroSan += dt; p.ctrlT -= dt;
        if (p.ctrlT <= 0) { p.ctrl = !p.ctrl; p.ctrlT = p.ctrl ? 2 : Math.min(8, 2 + p.zeroSan / 10); if (!p.ctrl) this.action = null; }
      } else if (p.insane && p.san >= 10) { p.insane = false; p.ctrl = true; p.zeroSan = 0; this.message(tr('神志清明了些。', 'Your mind clears a little.')); }
      // 提醒
      if (p.food < 25 && !p.warned.food) { p.warned.food = true; this.toast(tr('腹中空空', 'Empty stomach'), tr('摘野果、捉魚、獵鹿。生食傷身，灶上烤之。', 'Pick wild fruit, catch fish, hunt deer. Raw food is bad for you; grill it on a stove.')); }
      if (p.food >= 40) p.warned.food = false;
      if (p.warm < 30 && !p.warned.warm) { p.warned.warm = true; this.toast(tr('寒意侵身', 'The cold sets in'), tr('六石成灶，添木取暖；棉可為衣。', 'Six stones make a stove; feed it wood to keep warm. Cotton makes clothes.')); }
      if (p.warm >= 50) p.warned.warm = false;
      if (p.san < 25 && !p.warned.san) { p.warned.san = true; this.toast(tr('鬱鬱寡歡', 'Low spirits'), tr('愜意快盡了。做點東西 +8，睡床 +20，果酒 +20，聽聽鹿呦雀鳴海浪。', 'Your ease is nearly gone. Making something +8, sleeping in a bed +20, fruit wine +20; listen to the deer, the sparrows, the waves.')); }
      if (p.san >= 40) p.warned.san = false;
      const nn = this.nightNo();
      if (!p.warned.hatEve && this.hatEveOn !== false && !this.test && this.day() >= this.diff.ghost - 1 && nn < this.diff.ghost && !this.paused && !this.panelOpen() && !this.ownsHat()) { p.warned.hatEve = true; this.hatEve(); }   // v0.9.75 使用者定：魄來的前一天還沒有燈帽，停下來提醒一次
      if (nn === this.diff.ghost - 1 && dark > 0.5 && !p.warned.eve) { p.warned.eve = true; this.toast(tr('第 ' + nn + ' 夜', 'Night ' + nn), tr('明晚起，魄夜行。備好火把、蠟燭或燈帽。', 'From tomorrow night, wraiths walk. Ready torches, candles or a lamp hat.'), 8000); }
      if (this.snowCalm() && this.darkness() > 0.5 && nn >= this.diff.ghost && !p.warned['s' + nn]) { p.warned['s' + nn] = true; this.toast(tr('雪夜', 'Snowy night'), tr('第 ' + nn + ' 夜下著雪。開局頭十天，雪夜裡魄不出來；雪一停，魄照樣來。', 'Snow is falling on night ' + nn + '. In the first ten days, wraiths stay away on snowy nights; once the snow stops, they come as usual.')); }
      if (this.ghostNight() && !p.warned['g' + nn]) { p.warned['g' + nn] = true; this.toast(tr('第 ' + nn + ' 夜', 'Night ' + nn), tr('魄來了。牠們穿得過磚；身上的光只逼得退，牠們會撲上來吹燈。燈、火、旺灶三格內才燒得死。', 'The wraiths have come. They pass through brick; the light you carry only drives them back, and they will swoop in to blow it out. Only a lamp, fire or blazing stove within 3 tiles burns them.'), 8000); }
      // 衣甲：一百八十日勻速穿破；挨打那一輪過了十五息，加速便固定下來
      const win = p.hitWin;
      if (win.n && w.time - win.start > 15) { for (const s of this.wornList()) s.wm = Math.min(WEAR_CAP, (s.wm || 1) * HIT_MULT[win.n]); win.n = 0; }
      const wearRate = HIT_MULT[win.n] || 1;
      for (const k of SLOT_ORDER) {
        const s = p.worn[k]; if (!s || s.dur === undefined || this.test) continue;   // 測試格：衣甲不舊
        s.dur -= dt * (s.wm || 1) * wearRate;
        if (s.dur <= 0) { p.worn[k] = null; this.barSig = ''; this.toast(tr('「' + s.n + '」穿破了', EN.cap(tn(s.n)) + ' worn out'), tr('壽命到頭了。', 'It has reached the end of its life.')); SFX.fail(); }
      }
      // 膽氣過了卅一重，三日一減，不低於卅一重
      if (!this.test && this.level() > this.decayFloor()) {
        if (!p.decayAt) p.decayAt = w.time + this.decayDays() * DAY;
        else if (w.time >= p.decayAt) { this.decayCourage(); p.decayAt = w.time + this.decayDays() * DAY; }
      } else p.decayAt = 0;
      // 渡海：開出這張紙（v0.7 起 2500×2500，v0.9.5 第四版 1600×1600）
      if (p.sailing && !p.crossed && this.paperOut(p.x, p.y) > 0) this.crossSea();
      else if (p.crossed && !this.paperOut(p.x, p.y)) p.crossed = false;   // v0.9.34 自查：按了「回頭」回到紙裡，再開出去才會再問（原本問過一次就再也不問、往外開不停）   // v0.7：整張紙 2500×2500（v0.9.5 起 1600×1600），開出方框才是渡海
      { const z = G.zoneAt(p.x, p.y, this.seed), wet = z && (z.type === 'deep' || z.type === 'lake'), onLand = !p.sailing && !p.swimming && td.kind !== 'water';   // v0.8.4 四方地界：水的開進方圓 r 格、陸的登上島就算到了
        if (z && !(p.zones || {})[z.id] && (wet ? Math.hypot(p.x - z.x, p.y - z.y) <= z.r : onLand)) this.enterZone(z);
        if (onLand && !(z && !wet)) {
          if (G.GEN >= 3) { const m = G.massAt(p.x, p.y, this.seed); if (m && m.area > G.MASS_MIN && !m.home && !m.zone && !(p.masses || {})[m.id]) this.landMass(m); }   // v0.8.27：第三版是陸塊
          else { const isl = G.isleOf(p.x, p.y, this.seed); if (isl && !(p.isles || {})[isl.id]) this.landIsle(isl); } }
        if (G.GEN >= 3) this.netGates(); }
      this.purseAcc = (this.purseAcc || 0) + dt; if (this.purseAcc >= 1) { this.purseAcc = 0; this.purseTick(); }   // v0.8.27 荷包的期限
      this.bossTick(dt);   // v0.8.7 魔王的地界與戰事
      this.trialTick(dt);  // v0.8.8 玄武的試煉
      if (this.test) this.fillTest();
      if (p.hp <= 0) this.die(this.deathCause());
    }
    deathCause() {      // 死因：剛挨的那一下（半息內）打死的就是傷——中著毒、餓著時死在魔王手上，膽氣照樣照「死在魔王手上」那一檔算（DIFF.*.bigKeep，v0.9.65 起看難度；v0.8.13 起剩六成，原本一半）（v0.8.8）
      const p = this.player, lh = p.lastHit; if (lh && this.world.time - lh.t <= 0.5) return '傷';
      return p.food <= 0 ? '餓' : p.warm <= 0 ? '凍' : p.sta <= 0 ? '累' : p.poisonT > 0 ? '毒' : '傷';
    }
    die(cause) {
      const p = this.player, w = this.world;
      if (this.test) { this.fillTest(); return; }   // 測試格不會死（v0.8.10）
      if (p.trial || p.trialLockT > 0) { p.hp = Math.max(p.hp, 1); if (p.trial) this.trialSave(); return; }   // 影子不取人命（v0.8.10）：試煉中、玄武鎖著命時死不了
      if (this.diff.revive) { this.fallDown(cause); return; }   // 逍遙（v0.9.65）：不落荷包、膽氣不掉，原地站起來
      p.dead = true; p.deaths++; p.knock = 0; $('knock').classList.add('hidden');
      const lh = p.lastHit, big = !!(lh && lh.big && w.time - lh.t <= LAST_HIT_T && cause === '傷');   // 死在神獸、魔王、共工手上：膽氣只掉四成（v0.8.13；v0.8.5 起原本是一半）
      p.deathKeep = this.idleOn('death') ? 1 : big ? this.diff.bigKeep : this.diff.keep;   // 閒遊（v0.9.19）：死了不減膽氣；剩幾成看難度（v0.9.65）
      const fought = p.fight && !p.fight.away ? BOSSES[p.fight.id] : null, hung = p.fight && p.fight.away ? BOSSES[p.fight.id] : null;
      const f0 = p.fight; if (f0) { this.endFight(); this.ents.list = this.ents.list.filter(o => !(o.type === '豬' && o.callBy)); }   // 死了這一場就結束（v0.8.12 使用者定，不算同一場）：魔王回窩養好傷，時限下一場重算
      const cancel = this.cancelRound(f0);   // v0.8.13 使用者定：死了也取消這一輪沒取經的加成與指定
      if (p.trial) this.endTrial();   // 試煉中死了：影子散了（v0.8.8）
      const drop = p.bag.concat(p.tools, this.wornList(), p.hold || []);   // 船艙裡的船也落在荷包裡（v0.8.19）
      for (const s of drop) if (s.dur !== undefined) s.dur = Math.max(1, U.r4(s.dur / 2));   // 留下的東西，有耐久的全打對折（可修）
      const landOk = (x, y) => { const d = w.info(x, y); return d.walk > 0 && d.kind !== 'object' && d.kind !== 'place' && !w.stele(x, y) && DB[w.raw(x, y)].kind !== 'water' && w.raw(x, y) !== '灘'; };
      if (p.sailing) {           // 船停在最近的淺水上
        const sv = this.shipNow();
        if (!this.parkShip(p.x, p.y, true, 60) && sv) { const keep = { hp: U.r4(sv.hp), skulls: this.shipSkulls(sv), repairs: sv.repairs || 0 }; if (sv.bed) keep.bed = sv.bed.slice(); drop.push({ n: sv.kind, c: 1, ship: keep }); p.ship = null; }   // v0.9.14 自查：遠海六十格內沒有淺水停，就跟船艙裡的船一樣落進荷包（原本整艘沒了）
        p.sailing = false;
      }
      let purse = null;
      if (drop.length) {   // v0.8.27 使用者定：不管死在哪裡（魔王戰裡也一樣），荷包一律落在原點附近的空地，不蓋掉那裡的荷包、櫃；重生後十八日內（不算死的那一天）沒取就沒了
        const today = Math.floor(w.time / DAY) + 1, day = today + PURSE_DAYS, until = U.r4(day * DAY), z = p.deaths, prev = this.pursePrev(today);
        for (const s of drop) s.dz = z;   // 每一回的遺物記是第幾回死的（併進同一個荷包以後，擠掉、過期都照這個分）
        if (prev) {   // v0.8.28 使用者定：上一回死不到五日、那個荷包還在地上，這回的東西併進去；一個荷包最多三回的遺物，多了擠掉最早那回
          const [k, r] = prev; let out = null;
          const was = this.deathDay(r.deaths[r.deaths.length - 1]); w.bags.get(k).push(...drop); r.deaths.push({ t: U.r4(w.time), day: today, z, until });
          while (r.deaths.length > PURSE_KEEP) { out = r.deaths.shift(); w.bags.set(k, w.bags.get(k).filter(s => s.dz !== out.z)); }
          r.until = Math.max(...r.deaths.map(d => d.until)); const [x, y] = U.unkey(k);
          purse = { x, y, day, merged: r.deaths.length, first: Math.round(Math.min(...r.deaths.map(d => d.until)) / DAY), out, was, today };
        } else {
          const spot = this.nearestTile(0, 0, landOk, 60) || this.nearestTile(this.spawn.x, this.spawn.y, landOk, 60) || [this.spawn.x, this.spawn.y];
          const sk = U.key(spot[0], spot[1]), was = w.get(spot[0], spot[1]);
          w.set(spot[0], spot[1], '包'); w.bags.set(sk, drop); w.purses.set(sk, { until, was, deaths: [{ t: U.r4(w.time), day: today, z, until }] });
          purse = { x: spot[0], y: spot[1], day };
        }
        p.bag = []; p.tools = []; p.tool = -1; p.hold = []; p.holdSel = -1; for (const k of SLOT_ORDER) p.worn[k] = null;
      }
      this.paused = true;
      p.deadText = tr('第 ' + this.day() + ' 日，你' + DEATH_WORDS[cause] + (big ? '（' + lh.by + '）' : '') + '。<br>' + (!purse ? '' : purse.merged ? '第 ' + purse.was + ' 日死時的荷包還在原點附近（' + purse.x + ', ' + purse.y + '），跟今日（第 ' + purse.today + ' 日）相差不過五日，這回的東西併了進去（有耐久的都折了一半），裡頭現在有 ' + purse.merged + ' 回的遺物、分 ' + purse.merged + ' 檔' + (purse.out ? '；一個荷包最多三回，最早那回的擠出去、沒了' : '') + '。每一回的遺物各自十八日：最早到期的那份在第 ' + purse.first + ' 日過完以前要取，這回的到第 ' + purse.day + ' 日。' : '荷包落在原點附近（' + purse.x + ', ' + purse.y + '），有耐久的東西都折了一半。重生後十八日內（第 ' + purse.day + ' 日過完以前）去取，過了就沒了。') + this.keepText(p.deathKeep, big ? lh.by : '') + (fought ? fought.zone + '回' + fought.place + '去了，養回滿命；這一場算結束了。' : hung ? '跟' + hung.zone + '那一場也算結束了。' : '') + (cancel ? '<br>' + cancel : ''), 'Day ' + this.day() + ': you ' + ({ '餓': 'starved to death', '凍': 'froze to death', '傷': 'died of your wounds', '毒': 'died of poison', '累': 'died of exhaustion', '溺': 'failed to swim ashore and drowned' })[cause] + (big ? ' (' + tn(lh.by) + ')' : '') + '.<br>' + (!purse ? '' : purse.merged ? 'The purse from your death on day ' + purse.was + ' is still near the origin (' + purse.x + ', ' + purse.y + '), no more than five days from today (day ' + purse.today + '), so what you carried this time went into it (everything with durability lost half). It now holds belongings from ' + EN.pl(purse.merged, 'death') + ', in ' + EN.pl(purse.merged, 'tab') + (purse.out ? '; a purse holds at most three deaths’ worth, so the earliest was pushed out and is gone' : '') + '. Each death’s belongings last eighteen days: the earliest must be collected before day ' + purse.first + ' ends, this one’s before day ' + purse.day + ' ends. ' : 'Your purse fell near the origin (' + purse.x + ', ' + purse.y + '); everything with durability lost half. Collect it within eighteen days of reviving (before day ' + purse.day + ' ends), or it’s gone. ') + (p.deathKeep >= 1 ? 'Courage unchanged (At Leisure).' : (big ? 'Since you died at the hands of ' + tn(lh.by) + ', courage drops only ' : 'Courage drops ') + Math.round((1 - p.deathKeep) * 100) + '%.') + (fought ? ' ' + EN.cap(tn(fought.zone)) + ' has gone back to ' + tn(fought.place) + ' to heal fully; this fight is over.' : hung ? ' Your fight with ' + tn(hung.zone) + ' is over too.' : '') + (cancel ? '<br>' + cancel : ''));
      this.showDead();
      this.save();
    }
    keepText(k, by) {    // 死了膽氣剩幾成的那句（v0.9.65：看難度；閒遊開著不減）
      if (k >= 1) return '膽氣不減（閒遊）。';
      return (by ? '死在' + by + '手上，膽氣只減' : '膽氣減') + cheng(1 - k) + '。';
    }
    // ---------- 逍遙（v0.9.65 使用者定）：死了畫面變灰，半息後兩個鈕——原地復活（再數三息）、存檔回主頁；膽氣、東西、耐久都不動，戰事照打 ----------
    fallDown(cause) {
      const p = this.player;
      p.dead = true; p.deaths++; p.knock = 0; $('knock').classList.add('hidden'); p.fallCause = cause; p.deathKeep = 0;
      p.deadText = tr('第 ' + this.day() + ' 日，你' + DEATH_WORDS[cause] + '。', 'Day ' + this.day() + ': you ' + (DEATH_EN[cause] || 'died') + '.');
      this.paused = true; this.showDead(); this.save();
    }
    showFall() {
      const p = this.player; document.body.classList.add('fallen'); clearTimeout(this.fallT);
      $('fall-text').innerHTML = esc(p.deadText || tr('你倒下了。', 'You fell.')).replace(/&lt;br&gt;/g, '<br>') + tr('<br>逍遙：膽氣與東西都不掉。', '<br>Carefree: you lose no courage and nothing you carry.');
      $('fall-count').textContent = ''; $('fall-row').classList.add('hidden'); $('fall').classList.remove('hidden'); this.fallStage = 'wait';
      this.fallT = setTimeout(() => { if (!this.player.dead) return; this.fallStage = 'pick'; $('fall-row').classList.remove('hidden'); }, XY_GRAY * 1000);
    }
    fallPick(k) {        // 'up' 原地復活、'home' 存檔回主頁（死的那一刻已經存過，這裡再存一次）
      if (this.fallStage !== 'pick') return;
      if (k === 'home') { this.fallStage = 'home'; this.save(); location.reload(); return; }
      this.fallStage = 'count'; $('fall-row').classList.add('hidden'); let n = XY_COUNT;
      const tick = () => { if (!this.player.dead || this.fallStage !== 'count') return; if (n <= 0) { this.reviveHere(); return; } $('fall-count').textContent = CAL.cn(n); n--; this.fallT = setTimeout(tick, 1000); };
      tick();
    }
    reviveHere() {
      const p = this.player, w = this.world, cause = p.fallCause;
      clearTimeout(this.fallT); this.fallStage = null;
      // 死因是環境的，原地站起來會再死一次：落了水、貼著熔岩、腳下站不住，先挪到最近站得住、離熔岩兩格外的地方
      const safe = (x, y) => w.walkable(x, y) && DB[w.get(x, y)].kind !== 'water' && !w.nearChar(x, y, '熔', 2);
      if (!p.sailing && (p.swimming || !safe(p.x, p.y))) {
        const t = this.nearestTile(p.x, p.y, safe, 160) || [this.spawn.x, this.spawn.y];
        p.swimming = false; p.swimT = 0; p.deploy = null; p.swimShips = 0; this.jumpTo(t[0], t[1]);
      }
      p.hp = Math.max(p.hp, Math.min(p.hpMax, 60)); p.sta = p.staMax; p.san = Math.max(p.san, 50);
      if (cause === '餓') p.food = Math.max(p.food, 60);
      if (cause === '凍') p.warm = Math.max(p.warm, 60);
      p.poisonT = 0; p.poisonPer = 0; p.poisonBy = null; p.biteN = 0; p.chokeT = 0; p.chokePer = 0; p.fearT = 0; p.confuseT = 0; p.insane = false; p.ctrl = true; p.zeroSan = 0; p.knock = 0; p.hurtT = 0;
      p.dead = false; p.deadText = ''; p.fallCause = null; p.reviveT = XY_SAFE;   // 不寐不歸零、時間不跳（倒下不算睡）
      const healed = this.fallHeal(); this.fallPush();
      document.body.classList.remove('fallen'); $('fall').classList.add('hidden'); this.paused = false;
      this.toast(tr('又站了起來', 'Back on your feet'), tr('逍遙：膽氣、東西都還在；' + XY_SAFE + ' 息內不受傷。' + (healed ? '戰中的' + healed + '也喘了口氣，回了些命。' : ''), 'Carefree: your courage and belongings are all still here; no damage for ' + XY_SAFE + ' seconds.' + (healed ? ' Your foes caught their breath too: ' + healed.split('、').map(n => tn(n)).join(', ') + ' recovered some life.' : '')), 7000);
      this.buildBag(); this.hudSig = ''; this.bossSig = null;
    }
    fallHeal() {         // 你站起來，戰中的怪也喘口氣：回命上限的 5%，共工 3%（v0.9.65 使用者定）；回傳回了命的是誰
      const p = this.player, boss = this.bossEnt(), names = [];
      for (const e of this.ents.list) {
        if (!e || !(e.hp > 0) || e.tame || e.shade || e.type === '魄') continue;
        const isBoss = !!boss && e === boss;
        if (!isBoss && (!(this.ents.isHostile(e) || e.provoked > 0) || U.cheb(e.x, e.y, p.x, p.y) > MINI_BAR_R)) continue;
        const max = e.max || (DB[e.type] && DB[e.type].hp) || 0; if (!max) continue;
        const k = e.type === '共工' ? XY_HEAL_GONG : XY_HEAL, hp0 = e.hp;
        e.hp = Math.min(max, U.r4(e.hp + max * k)); if (e.hp > hp0) { const n = (DB[e.type] && DB[e.type].name) || e.type; if (names.indexOf(n) < 0) names.push(n); }
      }
      return names.slice(0, 3).join('、');
    }
    fallPush() {         // 站起來那一刻，三格內一格大的獸與魄往外推開（大魔王、共工、野牛這些大身子不推，三息不受傷擋得住）
      const p = this.player, E = this.ents, night = this.darkness() > 0.5, boss = this.bossEnt();
      for (const e of E.list) {
        if (!e || !(e.hp > 0) || e.tame || e.shade || e === boss || E.cellsOf(e).length > 1) continue;
        if (U.cheb(e.x, e.y, p.x, p.y) > XY_PUSH || !(E.isHostile(e) || e.provoked > 0)) continue;
        let dx = Math.sign(e.x - p.x), dy = Math.sign(e.y - p.y); if (!dx && !dy) dx = 1;
        for (let i = 0; i < XY_PUSH + 2; i++) {
          const nx = e.x + dx, ny = e.y + dy;
          if (!E.canStand(e.type, nx, ny, night) || E.beastAt(nx, ny, e) || (nx === p.x && ny === p.y)) break;
          e.x = nx; e.y = ny; if (e.rx !== undefined) { e.rx = nx; e.ry = ny; }
        }
      }
    }
    pursePrev(today) {   // v0.8.29 使用者定：照死的日期比（不看幾時）——上一回死的那日到今日相差五日以內（PURSE_MERGE）、荷包還在地上的那一個（不只一個就挑最近死的）；回傳 [key, 紀錄] 或 null
      const w = this.world; let best = null;
      for (const [k, r0] of w.purses) {
        const [x, y] = U.unkey(k); if (w.get(x, y) !== '包' || !w.bags.has(k)) continue;
        const r = this.purseRec(k, r0), last = r.deaths[r.deaths.length - 1];
        if (last && today - this.deathDay(last) <= PURSE_MERGE && (!best || last.t > best[2])) best = [k, r, last.t];
      }
      return best ? [best[0], best[1]] : null;
    }
    deathDay(d) { return d.day || Math.floor(d.t / DAY) + 1; }   // 第幾日死的（v0.8.28 的紀錄沒寫 day，從時刻算）
    purseRec(k, r) {     // v0.8.27 的荷包沒記是哪一回死的：當作一回、死在到期前十九日的清早
      if (!r.deaths) { r.deaths = [{ t: U.r4(r.until - (PURSE_DAYS + 1) * DAY), z: -1, until: r.until }]; for (const s of this.world.bags.get(k) || []) if (s.dz === undefined) s.dz = -1; }
      return r;
    }
    purseTick() {        // 荷包取走了就不記；每一回的遺物各自過了十八日就沒了，全沒了荷包也沒了（v0.8.27；v0.8.28 一個荷包裝得下幾回）
      const w = this.world; if (this.idleOn('purse')) return;   // 閒遊（v0.9.19）：荷包不過期
      for (const [k, r0] of [...w.purses]) {
        const [x, y] = U.unkey(k);
        if (w.get(x, y) !== '包' || !w.bags.has(k)) { w.purses.delete(k); continue; }
        if (w.time < Math.min(r0.until, ...(r0.deaths || []).map(d => d.until))) continue;
        const r = this.purseRec(k, r0), gone = new Set(r.deaths.filter(d => w.time >= d.until).map(d => d.z));
        const rest = w.bags.get(k).filter(s => !gone.has(s.dz === undefined ? -1 : s.dz)); r.deaths = r.deaths.filter(d => !gone.has(d.z));
        if (!rest.length || !r.deaths.length) {
          w.bags.delete(k); w.set(x, y, r.was && r.was !== '包' ? r.was : '草'); w.purses.delete(k);
          this.toast(tr('荷包沒了', 'Purse gone'), tr('原點附近（' + x + ', ' + y + '）那個荷包過了十八日沒人來取，連東西一起散了。', 'Nobody came for the purse near the origin (' + x + ', ' + y + ') for eighteen days; it has scattered, along with everything in it.'), 8000); SFX.fail();
        } else {
          w.bags.set(k, rest); r.until = Math.max(...r.deaths.map(d => d.until));
          this.toast(tr('荷包裡少了一份', 'Part of the purse is gone'), tr('原點附近（' + x + ', ' + y + '）那個荷包，最早那回的遺物過了十八日，散了；其餘的還在，最早到期的在第 ' + Math.ceil(Math.min(...r.deaths.map(d => d.until)) / DAY) + ' 日過完以前要取。', 'In the purse near the origin (' + x + ', ' + y + '), the belongings from your earliest death lay unclaimed for eighteen days and scattered; the rest remain. Collect them before day ' + Math.ceil(Math.min(...r.deaths.map(d => d.until)) / DAY) + ' ends.'), 8000); SFX.fail();
        }
      }
    }
    purseLeft(x, y) { const r = this.world.purses.get(U.key(x, y)); return r ? Math.max(0, Math.ceil((Math.min(r.until, ...(r.deaths || []).map(d => d.until)) - this.world.time) / DAY)) : null; }   // 這個荷包最早到期的那份還剩幾日（沒有期限的是 null）
    fixNums() {   // v0.9.35 自查（存讀的極端測試）：存檔裡的數值照型別收；座標要是整數、能站，命上限要是正數
      const p = this.player, ok = (v) => typeof v === 'number' && isFinite(v);
      if (!ok(p.x) || !ok(p.y) || p.x !== Math.round(p.x) || p.y !== Math.round(p.y)) { p.x = this.spawn.x; p.y = this.spawn.y; p.sailing = false; p.ship = null; p.swimming = false; }
      p.rx = p.x; p.ry = p.y;
      if (!ok(p.hpMax) || p.hpMax <= 0) p.hpMax = 100;
      if (!ok(p.staMax) || p.staMax <= 0) p.staMax = 100;
      for (const [k, d] of [['hp', p.hpMax], ['food', 100], ['warm', 100], ['sta', p.staMax], ['san', 100], ['cour', 0]]) if (!ok(p[k])) p[k] = d;
      if (p.awake !== undefined && (!ok(p.awake) || p.awake < 0)) p.awake = 0;   // 不寐（v0.9.59）
      if (p.ship !== undefined && p.ship !== null && (typeof p.ship !== 'object' || Array.isArray(p.ship))) { p.ship = null; p.sailing = false; }   // v0.9.62：身下的船照型別收；船身座標不是整數就拿掉，照錨點補（shipNow），原本讀檔就出錯
      if (p.ship) for (const k of ['x0', 'y0']) if (p.ship[k] !== undefined && !Number.isInteger(p.ship[k])) { delete p.ship.x0; delete p.ship.y0; }
      if (p.meal && (typeof p.meal !== 'object' || !G.MEALS[p.meal.k] || !ok(p.meal.until))) p.meal = null;   // v0.9.62：不認得的一頓丟掉（原本狀態列每回重畫都出錯）
      if (!ok(p.fx) || !ok(p.fy) || (!p.fx && !p.fy)) { p.fx = 0; p.fy = 1; }
      if (!Array.isArray(p.bag)) p.bag = []; if (!Array.isArray(p.tools)) p.tools = []; if (!Array.isArray(p.hold)) p.hold = [];
    }
    showDead() { if (this.warnOpen) { $('warn').classList.add('hidden'); this.warnOpen = false; } this.paused = true;
      if (this.player.fallCause && this.diff.revive) { this.showFall(); return; }   // 逍遙（v0.9.65）：灰的畫面、原地站起來   // v0.9.35 自查：同一幀跳了數值提醒又死了，提醒先關掉（原本重生後還開著、世界卻在走）
      $('dead-text').innerHTML = esc(this.player.deadText || tr('你死了。', 'You died.')).replace(/&lt;br&gt;/g, '<br>'); $('dead').classList.remove('hidden'); }   // v0.8.8：死了的那一刻存了檔，讀進來照樣停在這一幕，不再死第二回
    respawn() {
      const p = this.player, w = this.world;
      const h = p.home, homeOk = h && w.get(h.x, h.y) === '床';
      let at = homeOk ? this.freeNear(h.x, h.y) : this.spawn;
      const landOk = (x, y) => w.walkable(x, y) && DB[w.get(x, y)].kind !== 'water';
      if (!landOk(at.x, at.y)) { const t = this.nearestTile(at.x, at.y, landOk, 40); if (t) at = { x: t[0], y: t[1] }; }   // 出生點被蓋住或淹了，就找最近能站的地
      p.x = p.rx = at.x; p.y = p.ry = at.y; p.moveT = 0;
      p.hp = Math.min(p.hpMax, 60); p.food = 60; p.warm = 60; p.sta = p.staMax; p.san = Math.max(p.san, 50); p.cour = U.r4(p.cour * (p.deathKeep || this.diff.keep)); p.deathKeep = 0; p.decayAt = 0; p.hitWin = { start: -99, n: 0 };
      p.swimming = false; p.swimT = 0; p.ship = null; p.deploy = null; p.swimShips = 0;
      p.hurtT = 0; p.dead = false; p.deadText = ''; p.warned = {}; p.poisonT = 0; p.poisonPer = 0; p.poisonBy = null; p.biteN = 0; p.chokeT = 0; p.fearT = 0; p.confuseT = 0; p.insane = false; p.ctrl = true; p.zeroSan = 0; p.sailing = false; p.crossed = false;
      p.awake = 0; p.dozeT = 0; p.dozeAt = 0; p.wakeShown = 0;   // 不寐歸零（v0.9.59）
      this.action = null;
      if (this.chuxiNight() && p.yu && p.yu.shousui) p.yu.shousui.slept = 1;   // 除夕夜死了、醒在元日，也不算守歲（v0.9.73）
      { const d = Math.floor(w.time / DAY) + 1; w.time = d * DAY + DAY * (CAL.dawn(d) + 0.01); }   // 復活在次日清晨（日出照節氣，v0.9.17）
      this.ents.list = this.ents.list.filter(e => '虎豹狼蛇蛛魄豬'.indexOf(e.type) < 0);
      this.gatherCompanions();
      $('dead').classList.add('hidden');
      this.paused = false;
      this.toast(tr('一夢方覺，已是清晨', 'You wake from a dream; it is morning'), tr(homeOk ? '在你的床邊。' : '在最初的地方。', homeOk ? 'By your bed.' : 'Back where you began.'));
      this.buildBag();
    }
    // ---------- 海：船的命、首骨鎮船、蜃、落水 ----------
    shipMax(s) {         // 船的命上限；方舟在還沒斃的修蛇的地界裡只有三分之二（v0.8.16）
      const base = (G.SHIPS[s && s.kind] || G.SHIPS['孤帆']).hp; if (!s || s.kind !== '方舟') return base;
      const at = s === this.player.ship ? this.player : s.cells && s.cells[0] ? { x: s.cells[0][0], y: s.cells[0][1] } : null;
      return at && this.snakeGround(at.x, at.y) ? U.r4(base * ARK_CAP) : base;
    }
    shipSkulls(s) { const now = this.world.time; s.skulls = (s.skulls || []).filter(x => x[1] > now); return s.skulls; }   // 到期的首骨風化、自己掉
    shipWarded() { const s = this.player.ship; return !!(s && this.shipSkulls(s).length); }
    wardDaysOf(s) { const a = this.shipSkulls(s); return a.length ? Math.max(0, Math.ceil((Math.max(...a.map(x => x[1])) - this.world.time) / DAY - 1e-6)) : 0; }   // 鎮到最晚風化的那一個
    wardDays() { return this.player.ship ? this.wardDaysOf(this.player.ship) : 0; }
    shipSkullName() { const s = this.player.ship, a = s ? this.shipSkulls(s) : []; return a.length ? a[0][0] : ''; }
    // v0.8.17 船（使用者定）：船身是一塊長方形（左上角 x0、y0；dir 'v' 南北長、'h' 東西長），人站在船身哪一格都行、用 WASD 走，跟陸上一樣；1 左 2 上 3 下 4 右開船
    shipNow() {   // 身下的船；v0.8.17 前的（或直接給的）還沒有船身位置：人站在錨點（孤帆的船頭、方舟的左邊中間），船身南北長
      const p = this.player, s = p.ship; if (!s) return null;
      if (s.x0 === undefined && p.sailing) { s.dir = s.dir || 'v'; s.x0 = p.x; s.y0 = p.y - (s.kind === '方舟' && s.dir === 'v' ? 1 : 0); }
      return s;
    }
    shipBox() { const s = this.shipNow(); if (!s) return null; const [W, H] = World.shipDims(s.kind, s.dir); return { x: s.x0 + W / 2, y: s.y0 + H / 2, W, H }; }   // 船身的中心（格）與寬長
    shipCells() { const s = this.shipNow(); return s ? this.world.shipFootprint(s.kind, s.x0, s.y0, s.dir) : []; }   // 行船時船身在哪幾格
    onDeck(x, y) { const p = this.player, s = this.shipNow(); if (!p.sailing || !s) return false; const [W, H] = World.shipDims(s.kind, s.dir); return x >= s.x0 && x < s.x0 + W && y >= s.y0 && y < s.y0 + H; }
    // 方舟上的床（v0.9.59 使用者定）：一艘方舟放得下一張，記在船的紀錄 bed: [i, j]——照南北長（dir 'v'）的擺法數船身裡第幾格；東西長時兩數對調。
    // 船轉身是以人那格為軸的轉置（見 shipStep），床照同一個轉置跟著轉；收船、放下水、停著、存檔都帶著；船毀了床跟著沉
    shipBedCell(s, x0, y0, dir) { if (!s || !s.bed) return null; const [i, j] = s.bed; return (dir || s.dir || 'v') === 'h' ? [x0 + j, y0 + i] : [x0 + i, y0 + j]; }
    deckBed() { const p = this.player, s = p.sailing && this.shipNow(); return s ? this.shipBedCell(s, s.x0, s.y0) : null; }
    isDeckBed(x, y) { const b = this.deckBed(); return !!b && b[0] === x && b[1] === y; }
    deckBedNear() { const p = this.player, b = this.deckBed(); return b && U.cheb(b[0], b[1], p.x, p.y) <= 1 ? b : null; }   // 床在身旁一格（含面前、斜角）
    offBed() {   // 人不站在床那格：上船、撐船、送回時剛好落在床上，挪到身旁空著的甲板
      const p = this.player, b = this.deckBed(); if (!b || b[0] !== p.x || b[1] !== p.y) return;
      const c = this.shipCells().filter(([x, y]) => (x !== b[0] || y !== b[1])).sort((a, b2) => U.cheb(a[0], a[1], p.x, p.y) - U.cheb(b2[0], b2[1], p.x, p.y))[0]; if (!c) return;
      p.x = p.rx = p.fromX = c[0]; p.y = p.ry = p.fromY = c[1]; this.ents.px = p.x; this.ents.py = p.y; this.stopWalk();
    }
    placeDeckBed(st) {   // 選中床、面向方舟甲板上空著的一格按 F
      const p = this.player, s = this.shipNow(), t = this.facing(), fail = () => { this.fx.push({ type: 'fail', x: t.x, y: t.y, t: 0, dur: 0.6 }); SFX.fail(); };
      if (!s) return;
      if (s.kind !== '方舟') { this.message(tr('孤帆太窄，放不下床；方舟上放得下一張。', 'A skiff is too narrow for a bed; an ark has room for one.')); fail(); return; }
      if (s.bed) { this.message(tr('這艘方舟上已經有一張床了。', 'This ark already has a bed.')); fail(); return; }
      if (!this.onDeck(t.x, t.y)) { this.message(tr('床要放在方舟的甲板上：面向甲板上空著的一格按 F。', 'The bed goes on the ark’s deck: face an empty deck tile and press F.')); fail(); return; }
      { const e = this.ents.beastAt(t.x, t.y); if (e && e.type !== '魚') { this.message(tr('那格上有' + this.beastName(e) + '。', 'There’s ' + EN.a(tn(this.beastName(e))) + ' on that tile.')); fail(); return; } }
      const rx = t.x - s.x0, ry = t.y - s.y0; s.bed = (s.dir || 'v') === 'h' ? [ry, rx] : [rx, ry];
      if (st.c > 1 && !st.inf) st.c--; else if (!st.inf) this.takeStack(st); this.barSig = ''; this.buildBag(); this.holdSig = ''; this.shipUISig = ''; SFX.write();
      this.fx.push({ type: 'write', x: t.x, y: t.y, ch: '床', color: DB['床'].ink, t: 0, dur: 0.35 });
      this.toast(tr('床擱上了方舟', 'Bed placed on the ark'), tr('夜裡站在床邊（或面向它）按 R，睡到天亮。船走床跟著走、轉身跟著轉；收船時床一起進船艙，再放下水還在。面向它按 E 拆下。船毀了床會跟著沉。', 'At night, stand beside the bed (or face it) and press R to sleep until dawn. The bed moves and turns with the boat; when you stow the boat it goes into the hold too, and it is still there when you launch again. Face it and press E to take it down. If the boat is wrecked, the bed sinks with it.'), 9000);
    }
    takeDeckBed(t) {
      this.askTake(t, '床', () => {
        const s = this.shipNow(); if (!s || !s.bed) return;
        if (!this.canAdd('床', 1)) { this.message(tr('囊滿了，床拆下來放不進去。', 'Your bag is full; there’s no room for the bed.')); SFX.fail(); return; }
        delete s.bed; this.addItem('床', 1); this.barSig = ''; this.buildBag(); this.holdSig = ''; this.shipUISig = ''; SFX.write(); this.message(tr('把床從方舟上拆下來，收回囊裡。', 'You take the bed off the ark and put it in your bag.'));
      });
    }
    shipWater(x, y) { const w = this.world, t = w.get(x, y), r = w.raw(x, y); return (DB[r].kind === 'water' || r === '灘') && DB[t].kind === 'water' && !w.shipCells.has(U.key(x, y)) && !w.placeAt(x, y) && !w.netAt(x, y); }   // v0.8.18 使用者定：漲潮時淹了的沙洲（灘）也過得了船，退潮時 tideShips() 把船挪回海裡   // 船開得上、停得住的水：淺水、深水、湖、河、池都算；灘漲潮也不算（退潮會擱淺）
    shipSize(kind, dir) { const [W, H] = World.shipDims(kind, dir), cn = ['', '一', '二', '三']; if (EN.on) return W === H ? W + '×' + H : (dir === 'h' ? 'long east–west' : 'long north–south') + ' (' + W + ' east–west, ' + H + ' north–south)'; return W === H ? cn[W] + '乘' + cn[H] : (dir === 'h' ? '東西長' : '南北長') + '（東西 ' + cn[W] + '、南北 ' + cn[H] + ' 格）'; }   // v0.9.87 英文   // v0.8.18 起兩種船都是方的
    shipRec(s) { return { kind: s.kind, hp: s.hp, skulls: s.skulls || [], repairs: s.repairs || 0, fid: s.fid, dir: s.dir || 'v', t: s.t, bed: s.bed }; }   // t：下水的時刻（v0.8.21，船數上限照它找最早的）   // 身下的船停下來時寫進世界的那一份
    frontBlock() { const p = this.player, cx = p.x + 2 * p.fx, cy = p.y + 2 * p.fy, out = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) out.push([cx + i, cy + j]); return out; }   // 面前三乘三：從面前那格往前數三格、左右各一格
    frontShip(kind) {   // 放船：船頭朝面對的方向（面朝東西就東西長、朝南北或斜著就南北長），擺在面前三乘三裡、貼著面前那格
      const p = this.player, fx = p.fx, fy = p.fy, dir = fx && !fy ? 'h' : 'v', [W, H] = World.shipDims(kind, dir);
      return { dir, x0: fx > 0 ? p.x + 1 : fx < 0 ? p.x - W : p.x - ((W - 1) >> 1), y0: fy > 0 ? p.y + 1 : fy < 0 ? p.y - H : p.y - ((H - 1) >> 1) };   // 側邊照中間擺：方舟三格寬正好蓋滿三乘三，孤帆二格寬往東（往南）多一格
    }
    sternShip(kind) {   // 落水撐船：人那格是船尾，船頭朝面對的方向
      const p = this.player, fx = p.fx, fy = p.fy, dir = fx && !fy ? 'h' : 'v', [W, H] = World.shipDims(kind, dir);
      return { dir, x0: fx < 0 ? p.x - W + 1 : fx > 0 ? p.x : p.x - ((W - 1) >> 1), y0: fy < 0 ? p.y - H + 1 : fy > 0 ? p.y : p.y - ((H - 1) >> 1) };
    }
    shipStep(dx, dy, want) {   // 1 左 2 上 3 下 4 右：整艘船連人挪一格（v0.8.17）；v0.8.21 使用者定：1、4 東西長，2、3 南北長（斜著開照 want，按下時隨機定的）
      const p = this.player, s = this.shipNow(), w = this.world; if (!p.sailing || !s) return false;
      if (this.coiled()) { this.hintOnce(tr('修蛇纏著船，動不了——打牠的頭（纏著時多吃五成）。', 'Xiushe is coiled around the boat and you can’t move — strike its head (it takes 50% more while coiled).')); return false; }   // 長蛇纏舟（v0.8.16）
      const dir = want || (dx && !dy ? 'h' : !dx && dy ? 'v' : s.dir || 'v');
      let x0 = s.x0, y0 = s.y0; if (dir !== (s.dir || 'v')) { const rx = p.x - s.x0, ry = p.y - s.y0; x0 = p.x - ry; y0 = p.y - rx; }   // 轉身：以人站的那格為軸，船身轉九十度
      const badOf = (cells) => cells.find(([x, y]) => !this.onDeck(x, y) && !this.shipWater(x, y)), hit = (cells) => cells.some(([x, y]) => { const e = this.ents.beastAt(x, y); return e && e.type !== '魚'; });   // 撞上獸、蜃、修蛇：過不去（魚從船底下游過）
      let cells = w.shipFootprint(s.kind, x0 + dx, y0 + dy, dir), bad = badOf(cells), turnOnly = false;
      if ((bad || hit(cells)) && dir !== (s.dir || 'v')) { const c2 = w.shipFootprint(s.kind, x0, y0, dir); if (!badOf(c2) && !hit(c2)) { cells = c2; bad = null; turnOnly = true; } }   // 轉了身過不去：原地轉身也算一步
      if (bad) {
        const t = w.raw(bad[0], bad[1]);
        this.hintOnce(tr(w.shipCells.has(U.key(bad[0], bad[1])) ? '前面停著別的船，繞開。' : dir !== (s.dir || 'v') && !turnOnly ? '這裡太窄，' + s.kind + '轉不過身（' + (dir === 'h' ? '往東西開要東西長' : '往南北開要南北長') + '）。' : DB[t].kind !== 'water' || w.placeAt(bad[0], bad[1]) ? '船靠岸了：用 WASD 從船上走下去，船停在原地。' : s.kind + '的船身' + this.shipSize(s.kind, dir) + '，這邊過不去，找寬一點的水。', w.shipCells.has(U.key(bad[0], bad[1])) ? 'Another boat is moored ahead; steer around it.' : dir !== (s.dir || 'v') && !turnOnly ? 'Too narrow here for the ' + tn(s.kind) + ' to turn (' + (dir === 'h' ? 'to sail east–west it must lie east–west' : 'to sail north–south it must lie north–south') + ').' : DB[t].kind !== 'water' || w.placeAt(bad[0], bad[1]) ? 'The boat has reached the shore: walk off with WASD and it stays moored here.' : 'The ' + tn(s.kind) + '’s hull is ' + this.shipSize(s.kind, dir) + ' and can’t get through here; find wider water.'));
        return false;
      }
      if (!turnOnly && hit(cells)) return false;
      if (p.crossed && !turnOnly && this.paperOut(p.x + dx, p.y + dy) > this.paperOut(p.x, p.y)) { this.hintOnce(tr('再往外就出了這張紙——要走，先回到紙裡，再開出去。', 'Any farther out and you’d leave this sheet of paper — if you want to go, come back onto the paper first, then sail out.')); return false; }   // v0.9.34：回頭了就不能一路往外漂
      s.dir = dir; s.x0 = x0 + (turnOnly ? 0 : dx); s.y0 = y0 + (turnOnly ? 0 : dy);
      p.fromX = p.x; p.fromY = p.y; if (!turnOnly) { p.x += dx; p.y += dy; } p.shipMove = true;
      const deep = cells.every(([x, y]) => w.get(x, y) === '淼') && this.shipWarded() && !this.inBossLand(p.x, p.y) && !this.seaNear(SEA_CLEAR);   // v0.8.20 使用者定：深水上、船頭有獸首骨鎮著時船快 1.8 倍，在（還沒斃的）大魔王地界裡不算；v0.8.21：方圓七格裡還要沒有蜃
      const fast = !this.inBossLand(p.x, p.y) && !this.seaNear(SHEN_NEAR);   // v0.9.6：遇到蜃就是原本的速度（深水加速照舊看方圓七格）
      p.stepDur = 0.14 / ((G.SHIPS[s.kind] || G.SHIPS['孤帆']).speed || 1) * (dx && dy ? 1.3 : 1) / this.ironSpeed() / (deep ? DEEP_SAIL : 1) / (fast ? SAIL_FAST : 1);
      p.moveT = p.stepDur + Math.max(-p.stepDur / 2, Math.min(0, p.moveT || 0));   // v0.9.6：上一步多過的那一點時間接著算——船一幀最多走一格，不接著算的話快了的船會被畫面的幀數卡慢（最多接半步，切出去再回來不會一下竄出去）
      return true;
    }
    shipLoss(s, d) { if (this.test || !s) return; s.hp = Math.max(0, U.r4(s.hp - d)); }   // 船掉命；測試服的測試格船不掉命（v0.8.21 使用者定）
    seaNear(r) { const p = this.player; return this.ents.list.some(e => e.type === '蜃' && U.cheb(e.x, e.y, p.x, p.y) <= r); }   // 方圓 r 格裡有沒有蜃
    // v0.8.18 使用者定：退潮的那一刻船還壓在沙洲上，就瞬移到最近的水（淺水、深水、湖、河都算）；船上的人跟著船走
    tideShips() {
      const w = this.world, p = this.player; if (!w.tideLow()) return;
      const onBar = (cells) => cells.some(([x, y]) => w.base(x, y) === '灘' && w.raw(x, y) !== '水');
      const spotFor = (kind, dir, x0, y0) => { const fits = (i, j) => w.shipFits(kind, i, j, (a, b) => this.shipWater(a, b), dir); return this.nearestTile(x0, y0, fits, 60); };
      for (const [ak, rec] of [...w.ships]) {
        if (!onBar(rec.cells)) continue;
        const x0 = Math.min(...rec.cells.map(c => c[0])), y0 = Math.min(...rec.cells.map(c => c[1])); w.removeShip(ak);
        const at = spotFor(rec.kind, rec.dir, x0, y0); if (at) w.addShip(at[0], at[1], rec); else w.addShip(x0, y0, rec);
        if (at && U.cheb(x0, y0, p.x, p.y) < 30) this.message(tr('退潮了，停在沙洲上的' + rec.kind + '漂回了水裡。', 'The tide went out; the ' + tn(rec.kind) + ' stranded on the sandbar floated back into the water.'));
      }
      const s = p.sailing && this.shipNow();
      if (s && onBar(this.shipCells())) {
        const at = spotFor(s.kind, s.dir, s.x0, s.y0); if (!at) return;
        const ox = p.x - s.x0, oy = p.y - s.y0; s.x0 = at[0]; s.y0 = at[1];
        p.x = p.rx = at[0] + ox; p.y = p.ry = at[1] + oy; p.fromX = p.x; p.fromY = p.y; p.moveT = 0; p.shipMove = false; this.ents.px = p.x; this.ents.py = p.y; this.stopWalk();
        this.toast(tr('退潮了', 'Low tide'), tr('沙洲露出水面，' + s.kind + '連人一起漂回了最近的水裡。', 'A sandbar rose from the water, and the ' + tn(s.kind) + ' drifted back into the nearest water with you aboard.'), 6000);
      }
    }
    jumpTo(x, y) {   // 把人挪到 (x, y)（認輸、退出地界送回地界外）；在船上就連船一起挪，船放不下就換個擺法圍住人
      const p = this.player, s = p.sailing && this.shipNow();
      if (s) { s.x0 += x - p.x; s.y0 += y - p.y; }
      p.x = p.rx = x; p.y = p.ry = y; this.ents.px = x; this.ents.py = y; p.moveT = 0;
      if (s && !this.shipCells().every(([i, j]) => this.shipWater(i, j))) {
        for (const dir of [s.dir, s.dir === 'h' ? 'v' : 'h']) { const [W, H] = World.shipDims(s.kind, dir); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (this.world.shipFits(s.kind, x - i, y - j, (a, b) => this.shipWater(a, b), dir)) { s.dir = dir; s.x0 = x - i; s.y0 = y - j; return; } }
      }
    }
    shipText(s) { const a = this.shipSkulls(s), k = G.SHIPS[s.kind] || G.SHIPS['孤帆']; if (EN.on) return EN.cap(tn(s.kind)) + ' · hull ' + Math.round(s.hp) + '/' + Math.round(this.shipMax(s)) + ' · prow: ' + (a.length ? a.map(x => tn(x[0])).join(', ') + ' (' + a.length + '/' + k.slots + '), warding ' + EN.pl(this.wardDaysOf(s), 'more day') : 'empty (room for ' + EN.pl(k.slots, 'skull') + ')') + (s.bed ? ' · a bed on deck' : '');
      return s.kind + ' · 命 ' + Math.round(s.hp) + '/' + Math.round(this.shipMax(s)) + ' · 船頭' + (a.length ? a.map(x => x[0]).join('、') + '（' + a.length + '/' + k.slots + '）還鎮 ' + this.wardDaysOf(s) + ' 日' : '空著（放得下 ' + k.slots + ' 個首骨）') + (s.bed ? ' · 甲板上有床' : ''); }
    mountSkull(rec, name, st) {   // st：囊裡那一疊（v0.8.21：取下來的首骨帶著還剩幾日，放回去照剩的算）
      if (!rec) return;
      const p = this.player, now = this.world.time, alive = this.shipSkulls(rec), slots = (G.SHIPS[rec.kind] || G.SHIPS['孤帆']).slots;
      if (alive.length >= slots) { this.message(tr(rec.kind + '的船頭只放得下 ' + slots + ' 個首骨，都放滿了：' + alive.map(a => a[0]).join('、') + '。', 'The ' + tn(rec.kind) + '’s prow holds only ' + EN.pl(slots, 'skull') + ', and it’s full: ' + alive.map(a => tn(a[0])).join(', ') + '.')); SFX.fail(); return; }
      st = st && st.n === name && p.bag.includes(st) ? st : p.bag.find(x => x.n === name && x.dur === undefined) || p.bag.find(x => x.n === name); if (!st) return;
      const days = st.dur !== undefined ? st.dur : ITEMS[name].ward;
      alive.push([name, U.r4(now + days * DAY)]);   // 各鎮各的：從放上去那一刻算，到期風化
      if (st.c > 1 && !st.inf) st.c--; else if (!st.inf) this.takeStack(st); this.barSig = ''; this.buildBag(); SFX.learn(); this.holdSig = ''; this.shipUISig = '';
      this.message(tr('船頭放上' + name + '（' + alive.length + '/' + slots + '）：鎮 ' + Math.max(1, Math.ceil(days - 1e-6)) + ' 日後風化；船頭最久鎮到 ' + this.wardDaysOf(rec) + ' 日後，這段時間蜃不敢近到八格內。', 'You mount the ' + tn(name) + ' on the prow (' + alive.length + '/' + slots + '): it wards for ' + EN.pl(Math.max(1, Math.ceil(days - 1e-6)), 'day') + ' before it weathers away. The prow is warded for up to ' + EN.pl(this.wardDaysOf(rec), 'day') + ', and in that time no Shen dares come within 8 tiles.'));
    }
    unmountSkull(rec, i) {   // v0.8.21 使用者定：放上船頭的首骨也拿得下來；帶著還剩的日子回囊（自成一疊）
      const p = this.player, a = this.shipSkulls(rec), sk = a[i]; if (!sk) return;
      if (this.bagUsed() + 1 > this.slots()) { this.message(tr('囊滿了，拿不下' + sk[0] + '。', 'Your bag is full; no room for the ' + tn(sk[0]) + '.')); SFX.fail(); return; }
      const left = U.r4(Math.max(0, (sk[1] - this.world.time) / DAY)); a.splice(i, 1);
      p.bag.push({ n: sk[0], c: 1, dur: left }); this.barSig = ''; this.buildBag(); this.holdSig = ''; this.shipUISig = ''; SFX.write();
      this.message(tr('把' + sk[0] + '從船頭拿下來，收進囊（還能鎮 ' + Math.max(1, Math.ceil(left - 1e-6)) + ' 日；放回去照剩的算）。', 'You take the ' + tn(sk[0]) + ' off the prow and put it in your bag (' + EN.pl(Math.max(1, Math.ceil(left - 1e-6)), 'day') + ' of warding left; mounted again, it counts down from there).'));
    }
    // v0.8.21 使用者定：船的介面（跟灶、鼎一樣）：船上按 C；命、修船的料與成數、船頭的首骨放上拿下
    openShipUI() { const p = this.player; if (!p.sailing || !p.ship) return; this.shipUIOpen = true; this.shipUISig = ''; $('shipui').classList.remove('hidden'); this.keys.clear(); this.action = null; this.buildShipUI(); }
    closeShipUI() { $('shipui').classList.add('hidden'); this.shipUIOpen = false; }
    buildShipUI() {
      if (!this.shipUIOpen) return; const p = this.player, s = p.sailing && p.ship; if (!s) { this.closeShipUI(); return; }
      const k = G.SHIPS[s.kind] || G.SHIPS['孤帆'], f = SHIP_FIX[s.kind] || SHIP_FIX['孤帆'], n = s.repairs || 0, need = this.shipFixCost(s), max = this.shipMax(s), to = this.shipFixTo(s), now = this.world.time, sk = this.shipSkulls(s);
      const bagSk = p.bag.map((x, i) => [x, i]).filter(([x]) => ITEMS[x.n] && ITEMS[x.n].ward);
      const sig = [s.kind, Math.round(s.hp), n, sk.map(x => x[0] + Math.ceil((x[1] - now) / DAY - 1e-6)).join(','), bagSk.map(([x]) => x.n + x.c + (x.dur || '')).join(','), need ? Object.keys(need).map(m => this.count(m)).join(',') : ''].join('|');
      if (sig === this.shipUISig) return; this.shipUISig = sig;
      const pct = (v) => Math.round(v / max * 100) + '%';
      $('shipui-title').textContent = tr(s.kind, EN.cap(tn(s.kind)));
      $('shipui-stat').innerHTML = tr('命 <b>' + (this.test ? '∞（測試格的船不掉命）' : Math.round(s.hp) + '／' + Math.round(max)) + '</b> · 船身' + this.shipSize(s.kind, s.dir) + ' · 船快' + (k.speed < 1 ? '是孤帆的' + Math.round(k.speed * 10) + '成' : '一倍') + ' · 船頭放得下 ' + k.slots + ' 個首骨', 'Hull <b>' + (this.test ? '∞ (test-slot boats take no damage)' : Math.round(s.hp) + '/' + Math.round(max)) + '</b> · size ' + World.shipDims(s.kind, s.dir).join('×') + ' · speed ' + (k.speed < 1 ? Math.round(k.speed * 100) + '% of a skiff' : '100%') + ' · prow holds ' + EN.pl(k.slots, 'skull'));
      $('shipui-fixnote').textContent = tr('修過 ' + n + '／' + f.cost.length + ' 次；每次修回命上限的' + Math.round((f.to[this.tier()] || f.to.normal) * 100) + '%（' + this.diff.name + '）', 'Repaired ' + n + '/' + f.cost.length + ' times; each repair restores ' + Math.round((f.to[this.tier()] || f.to.normal) * 100) + '% of max hull (' + tn(this.diff.name) + ')');
      $('shipui-fix').innerHTML = need ? '<button data-act="fix"' + (this.hasAll(need) && s.hp < to ? '' : ' disabled') + '><span class="ch">' + tr('第 ' + (n + 1) + ' 次修', 'Repair ' + (n + 1)) + '</span> <small>' + Object.keys(need).map(m => '<span' + (this.count(m) >= need[m] ? '' : ' class="lack"') + '>' + tn(m) + ' ' + num(this.count(m)) + '/' + need[m] + '</span>').join(tr('、', ', ', '、')) + tr('，修回到 ' + Math.round(to) + '（' + pct(to) + '）' + (s.hp >= to ? '；船身還好，用不著修' : ''), '; brings it back to ' + Math.round(to) + ' (' + pct(to) + ')' + (s.hp >= to ? '; the hull is fine, no need' : '')) + '</small></button>' + f.cost.slice(n + 1).map((c, i) => '<span class="shelfslot empty">' + tr('第 ' + (n + 2 + i) + ' 次：', 'Repair ' + (n + 2 + i) + ': ') + this.matText(c) + '</span>').join('') : '<span class="shelfslot empty">' + tr('修滿 ' + f.cost.length + ' 次了，修不了了', 'Repaired ' + f.cost.length + ' times; it can’t be repaired again') + '</span>';
      $('shipui-skullnote').textContent = tr(sk.length + '／' + k.slots + '；有首骨鎮著，蜃不敢近到八格內、深水上船快一點八倍（還沒斃的大魔王地界裡、方圓七格有蜃時不算）', sk.length + '/' + k.slots + '; with a skull on the prow, no Shen dares come within 8 tiles, and on deep water the boat sails 1.8× faster (not in the territory of a great demon you haven’t slain, nor with a Shen within 7 tiles)');
      $('shipui-skulls').innerHTML = sk.map((x, i) => '<button data-act="off" data-i="' + i + '"><span class="ch" data-han>' + x[0] + '</span> <small>' + tr('還鎮 ' + Math.max(1, Math.ceil((x[1] - now) / DAY - 1e-6)) + ' 日 · 拿下來', EN.cap(tn(x[0])) + ' · ' + EN.pl(Math.max(1, Math.ceil((x[1] - now) / DAY - 1e-6)), 'day') + ' left · take it off') + '</small></button>').join('') + Array.from({ length: Math.max(0, k.slots - sk.length) }, () => '<span class="shelfslot empty">' + tr('空著', 'empty') + '</span>').join('');
      $('shipui-bag').innerHTML = bagSk.length ? bagSk.map(([x, i]) => '<button data-act="on" data-b="' + i + '"' + (sk.length < k.slots ? '' : ' disabled') + '><span class="ch" data-han>' + x.n + '</span> ×' + num(x.c) + ' <small>' + tr('放上船頭，鎮 ' + Math.max(1, Math.ceil((x.dur !== undefined ? x.dur : ITEMS[x.n].ward) - 1e-6)) + ' 日', EN.cap(tn(x.n)) + ': mount on the prow, wards ' + EN.pl(Math.max(1, Math.ceil((x.dur !== undefined ? x.dur : ITEMS[x.n].ward) - 1e-6)), 'day')) + '</small></button>').join('') : '<span class="shelfslot empty">' + tr('囊裡沒有獸首骨（殺虎、豹、狼有時會掉）', 'No beast skulls in your bag (tigers, leopards and wolves sometimes drop them)') + '</span>';
      $('shipui').querySelectorAll('button[data-act]').forEach(b => b.addEventListener('click', () => {
        const a = b.dataset.act; if (a === 'fix') this.repairShip(s); else if (a === 'off') this.unmountSkull(s, +b.dataset.i); else if (a === 'on') { const st = p.bag[+b.dataset.b]; if (st) this.mountSkull(s, st.n, st); }
        this.shipUISig = ''; this.buildShipUI();
      }));
    }
    shipFixCost(rec) { const f = SHIP_FIX[rec.kind] || SHIP_FIX['孤帆'], n = rec.repairs || 0; return n < f.cost.length ? f.cost[n] : null; }   // 下一次修要什麼料；修滿了回 null
    shipFixTo(rec) { const f = SHIP_FIX[rec.kind] || SHIP_FIX['孤帆']; return U.r4(this.shipMax(rec) * (f.to[this.tier()] || f.to.normal)); }   // 修一次回到多少命
    repairShip(rec) {          // v0.8.19 使用者定：孤帆最多修四次、方舟三次，料照 SHIP_FIX；每次修回命上限的九成／七成五（方舟八成五／七成，宗師是後者）
      if (!rec) return;
      const f = SHIP_FIX[rec.kind] || SHIP_FIX['孤帆'], n = rec.repairs || 0, max = this.shipMax(rec), to = this.shipFixTo(rec), need = this.shipFixCost(rec);
      if (!need) { this.message(tr('這艘' + rec.kind + '已經修過 ' + n + ' 次，修不了了（最多 ' + f.cost.length + ' 次）。', 'This ' + tn(rec.kind) + ' has been repaired ' + EN.pl(n, 'time') + ' and can’t be repaired again (' + f.cost.length + ' at most).')); SFX.fail(); return; }
      if (rec.hp >= to) { this.message(tr('船身還有 ' + Math.round(rec.hp) + '/' + Math.round(max) + '，修也只修到 ' + Math.round(to) + '，用不著修。', 'The hull is at ' + Math.round(rec.hp) + '/' + Math.round(max) + ' and a repair would only bring it to ' + Math.round(to) + '; no need.')); return; }
      if (!this.hasAll(need)) { this.message(tr('第 ' + (n + 1) + ' 次修' + rec.kind + '要' + this.matText(need) + '。', 'The ' + EN.nth(n + 1) + ' repair of the ' + tn(rec.kind) + ' takes ' + this.matText(need) + '.')); SFX.fail(); return; }
      for (const m in need) this.removeItem(m, need[m]);
      rec.hp = to; rec.repairs = n + 1; this.buildBag(); this.holdSig = ''; SFX.write();
      const next = this.shipFixCost(rec);
      this.message(tr(rec.kind + '修好了：命 ' + Math.round(to) + '/' + Math.round(max) + '（第 ' + (n + 1) + '/' + f.cost.length + ' 次）。' + (next ? '下次要' + this.matText(next) + '。' : '這是最後一次了。'), 'The ' + tn(rec.kind) + ' is repaired: hull ' + Math.round(to) + '/' + Math.round(max) + ' (repair ' + (n + 1) + '/' + f.cost.length + ').' + (next ? ' Next time it takes ' + this.matText(next) + '.' : ' That was the last one.')));
    }
    // v0.8.18 收船（使用者定）：F 放下水，再按 F 收回囊裡；只有船身碰到岸才收得回，茫茫海上收不回
    shipCapList(x0, y0) {   // 放一艘到 (x0, y0) 會算進哪一堆：大魔王地界裡的那一堆（三艘），或方圓三十格的那一堆（四艘）
      const w = this.world, boss = Object.keys(BOSSES).find(id => !((this.player.bosses || {})[id]) && (() => { const z = this.bossZone(id); return z && Math.hypot(x0 - z.x, y0 - z.y) <= BOSSES[id].r; })());
      const ships = [...w.ships.entries()].filter(([, r]) => { const c = w.shipCenter(r); if (boss) { const z = this.bossZone(boss); return Math.hypot(c.x - z.x, c.y - z.y) <= BOSSES[boss].r; } return Math.hypot(c.x - x0, c.y - y0) <= SHIP_CAP_R; });
      return { cap: boss ? SHIP_CAP_BOSS : SHIP_CAP, where: boss ? BOSSES[boss].zone + '的地界' : '方圓 ' + SHIP_CAP_R + ' 格', ships: ships.sort((a, b) => (a[1].t || 0) - (b[1].t || 0)) };
    }
    shipCapNote(x0, y0) { const c = this.shipCapList(x0, y0); if (c.ships.length < c.cap) return ''; const o = c.ships[0][1]; return tr(c.where + '裡已經停了 ' + c.ships.length + ' 艘船（最多 ' + c.cap + ' 艘）：再放一艘，最早下水的那艘' + o.kind + '（命 ' + Math.round(o.hp) + (this.shipSkulls(o).length ? '，船頭' + o.skulls.map(x => x[0]).join('、') : '') + '）就會消失，收不回來。', 'There are already ' + EN.pl(c.ships.length, 'boat') + ' moored ' + (/的地界$/.test(c.where) ? 'in ' + tn(c.where.replace('的地界', '')) + '’s territory' : 'within ' + SHIP_CAP_R + ' tiles') + ' (' + c.cap + ' at most): launch another and the earliest-launched ' + tn(o.kind) + ' (hull ' + Math.round(o.hp) + (this.shipSkulls(o).length ? ', prow: ' + o.skulls.map(x => tn(x[0])).join(', ') : '') + ') will vanish for good.'); }
    shipCap(x0, y0) { const c = this.shipCapList(x0, y0); let n = c.ships.length; for (const [ak, o] of c.ships) { if (n < c.cap) break; this.world.removeShip(ak); n--; this.message(tr('最早下水的那艘' + o.kind + (o.bed ? '連同甲板上的床' : '') + '消失了（' + c.where + '最多停 ' + c.cap + ' 艘）。', 'The earliest-launched ' + tn(o.kind) + (o.bed ? ', along with the bed on its deck,' : '') + ' has vanished (at most ' + EN.pl(c.cap, 'boat') + ' ' + (/的地界$/.test(c.where) ? 'in ' + tn(c.where.replace('的地界', '')) + '’s territory' : 'within ' + SHIP_CAP_R + ' tiles') + ').')); } }   // v0.9.62：方舟上有床的，說床也沒了   // 超過上限：從最早下水的開始消失（v0.8.21 使用者定）
    landBeside(cells) {   // 船身四邊（共邊，不算斜角；v0.8.19 使用者定）站得住人的陸地（灘漲潮也算），沒有就是沒碰到岸
      const w = this.world, seen = new Set(cells.map(([x, y]) => U.key(x, y))), out = [];
      for (const [x, y] of cells) for (const [dx, dy] of N4) {
        const ax = x + dx, ay = y + dy, k = U.key(ax, ay); if (seen.has(k)) continue; seen.add(k);
        const d = w.info(ax, ay); if (((d.walk > 0 && d.kind !== 'water') || w.raw(ax, ay) === '灘') && !w.shipCells.has(k) && !this.ents.beastAt(ax, ay)) out.push([ax, ay]);
      }
      return out;
    }
    stowShip(rec) {   // rec：岸上面向的那艘停著的船；不給就是身下這艘（收了人站到最近的岸上）
      const p = this.player, w = this.world, aboard = !rec, s = aboard ? this.shipNow() : rec; if (!s) return;
      if (p.swimming) { this.message(tr('人在水裡，收不了船：先上船或上岸。', 'You’re in the water and can’t stow a boat: get aboard or ashore first.')); SFX.fail(); return; }   // v0.8.21 使用者定
      const cells = aboard ? this.shipCells() : rec.cells, land = this.landBeside(cells), k = G.SHIPS[s.kind] || G.SHIPS['孤帆'];
      if (!land.length) { this.message(tr(aboard ? '茫茫海上收不回船：船身碰到岸才收得回，開到岸邊再按 F。' : '這艘' + s.kind + '沒靠著岸，收不回。', aboard ? 'You can’t stow the boat on the open sea: the hull must touch the shore. Sail to the shore, then press F.' : 'This ' + tn(s.kind) + ' isn’t touching the shore; it can’t be stowed.')); SFX.fail(); return; }
      if (!this.canAdd(s.kind, 1)) { this.message(tr('船艙滿了（最多帶 ' + HOLD_MAX + ' 艘），收不了這艘' + s.kind + '。', 'Your hold is full (' + EN.pl(HOLD_MAX, 'boat') + ' at most); no room for this ' + tn(s.kind) + '.')); SFX.fail(); return; }
      if (!this.takeOk) {   // v0.8.19 使用者定：收之前先問一句
        const sk = this.shipSkulls(s), at = aboard ? { x: p.x, y: p.y } : { x: rec.cells[0][0], y: rec.cells[0][1] };
        this.askTake(at, '舟', () => this.confirmed(() => this.stowShip(rec)), tr('把這艘<b>' + s.kind + '</b>收回船艙（現在帶著 ' + (p.hold || []).length + '/' + HOLD_MAX + ' 艘）：命 ' + Math.round(s.hp) + '/' + Math.round(this.shipMax(s)) + (sk.length ? '，船頭' + sk.map(x => x[0]).join('、') + '照樣鎮著' : '') + '，修過 ' + (s.repairs || 0) + ' 次。' + (aboard ? '人會從船邊走上岸。' : '') + '<br>真的收？', 'Stow this <b>' + tn(s.kind) + '</b> in the hold (carrying ' + (p.hold || []).length + '/' + HOLD_MAX + ' now): hull ' + Math.round(s.hp) + '/' + Math.round(this.shipMax(s)) + (sk.length ? ', the ' + sk.map(x => tn(x[0])).join(', ') + ' on the prow still on guard' : '') + ', repaired ' + EN.pl(s.repairs || 0, 'time') + '.' + (aboard ? ' You’ll step ashore from the side of the boat.' : '') + '<br>Really stow it?'));
        return;
      }
      const keep = { hp: U.r4(s.hp), skulls: this.shipSkulls(s), repairs: s.repairs || 0 }; if (s.fid !== undefined) keep.fid = s.fid; if (s.bed) keep.bed = s.bed.slice();   // 方舟上的床跟著進船艙（v0.9.59）   // 船的命、首骨、修過幾次跟著進船艙，再放下水照舊
      if (aboard) {
        const at = land.sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(b[0] - p.x, b[1] - p.y))[0];   // 最近的岸，正前方比斜角先
        p.sailing = false; p.ship = null; p.shipMove = false; p.fromX = p.x; p.fromY = p.y; p.x = at[0]; p.y = at[1]; p.moveT = p.stepDur = 0.2;
      } else w.removeShip(w.shipCells.get(U.key(rec.cells[0][0], rec.cells[0][1])));
      this.addItem(s.kind, 1, { ship: keep }); this.barSig = ''; this.buildBag(); SFX.write();
      this.message(tr('把' + s.kind + '收回船艙（命 ' + Math.round(keep.hp) + '/' + k.hp + (keep.skulls.length ? '，船頭' + keep.skulls.map(x => x[0]).join('、') + '照樣鎮著' : '') + '）。' + (aboard ? '人上了岸。' : ''), 'You stow the ' + tn(s.kind) + ' in the hold (hull ' + Math.round(keep.hp) + '/' + k.hp + (keep.skulls.length ? '; the ' + keep.skulls.map(x => tn(x[0])).join(', ') + ' on the prow ' + (keep.skulls.length === 1 ? 'still stands' : 'still stand') + ' guard' : '') + ').' + (aboard ? ' You step ashore.' : '')));
    }
    newShipFrom(st, kind) { return Object.assign(World.newShip(kind), st && st.ship ? JSON.parse(JSON.stringify(st.ship)) : {}); }   // 從船艙那一艘放下水：帶著收船時的命與首骨
    fixHoldSel() { const p = this.player; if (p.holdSel >= (p.hold || []).length) p.holdSel = -1; this.holdSig = ''; }
    takeStack(st) { const p = this.player, hi = (p.hold || []).indexOf(st); if (hi >= 0) { p.hold.splice(hi, 1); this.fixHoldSel(); return true; } const i = p.bag.indexOf(st); if (i < 0) return false; p.bag.splice(i, 1); if (p.sel >= p.bag.length) p.sel = Math.max(0, p.bag.length - 1); this.barSig = ''; return true; }   // 拿掉囊裡這一疊（不是頭一個同名的）
    // 放船（v0.8.17 使用者定：面前三乘三都是水、船頭朝面前；v0.8.19：船從船艙放、要正對著水、漲潮淹了的沙洲放不得）
    launchWater(x, y) { return this.shipWater(x, y) && this.world.raw(x, y) !== '灘'; }
    launchShip(st) {
      if (this.demoNoSea('放不了船')) return;   // v0.9.38
      const p = this.player, w = this.world, kind = st.n, k = G.SHIPS[kind] || G.SHIPS['孤帆'], t = this.facing(), fail = () => this.fx.push({ type: 'fail', x: t.x, y: t.y, t: 0, dur: 0.6 });
      if (p.fx && p.fy) { this.message(tr('放船要正對著水（上下左右），不能斜著放。', 'Launch a boat straight onto the water (up, down, left or right), not diagonally.')); fail(); return; }
      if (this.frontBlock().some(([x, y]) => !this.launchWater(x, y))) { this.message(tr('放' + kind + '要面前三乘三九格都是水（淺水、深水、湖、河都算；灘——漲潮淹了也不算——、棧、別的船不算）。往水邊站、面向開闊的水再放。', 'To launch the ' + tn(kind) + ', the 3×3 tiles in front of you must all be water (shallow water, deep water, lakes and rivers count; tidal flats — even flooded at high tide — boardwalks and other boats don’t). Stand at the water’s edge facing open water, then launch.')); fail(); return; }
      const r = this.frontShip(kind), cap = this.shipCapNote(r.x0, r.y0);
      { const b = w.shipFootprint(kind, r.x0, r.y0, r.dir).map(([x, y]) => this.ents.beastAt(x, y)).find(e => e && e.type !== '魚'); if (b) { this.message(tr('船身要落的地方有' + this.beastName(b) + '，先把牠趕開再放船。', 'There’s ' + EN.a(tn(this.beastName(b))) + ' where the hull would land; drive it off before launching.')); fail(); return; } }   // v0.9.8 自查：船不放在生靈頭上（魚在船底下不算）
      if (cap && !this.takeOk) { this.askTake(t, '舟', () => this.confirmed(() => this.launchShip(st)), cap + tr('<br>還要放嗎？', '<br>Launch it anyway?'), [tr('再放一艘？', 'Launch another?'), tr('放下水', 'Launch'), tr('先不', 'Not now')]); return; }   // v0.8.21 使用者定：再放一艘會讓最早下水的那艘消失，先說一聲
      this.shipCap(r.x0, r.y0);
      const nr = Object.assign(this.newShipFrom(st, kind), { dir: r.dir, t: U.r4(w.time) }); w.addShip(r.x0, r.y0, nr); this.takeStack(st); p.holdSel = -1;
      this.toast(tr(kind + '下水了', EN.cap(tn(kind)) + ' launched'), tr('船身' + this.shipSize(kind, r.dir) + '，命 ' + Math.round(nr.hp) + '/' + k.hp + '。從船邊正面走上去或面向它按 E 上船；面向它再按 F 收回船艙（船身要有一邊靠著岸才收得回）。在船上 WASD 走動，1 左、2 上、3 下、4 右開船（往東西開就東西長、往南北開就南北長），靠了岸按 F 連人帶船收回；C 開船的介面（修船、放取首骨）。船頭放得下 ' + k.slots + ' 個首骨。深水亦可渡；海上散著' + (G.GEN >= 3 ? '大陸、島與孤嶼' : '七十來座外島' + (G.GEN >= 2 ? '與千來座孤嶼' : '')) + '，開出這張紙的邊（' + G.WORLD_R * 2 + ' 格見方）便渡海而去。', 'Size: ' + this.shipSize(kind, r.dir) + '; hull ' + Math.round(nr.hp) + '/' + k.hp + '. Walk onto it head-on from the side, or face it and press E, to board; face it and press F again to stow it in the hold (one side of the hull must touch the shore). On board, WASD walks; 1 left, 2 up, 3 down, 4 right to sail (sailing east–west it lies east–west, north–south it lies north–south). At the shore, press F to stow it with you aboard; C opens the boat panel (repairs, mounting and removing skulls). The prow holds ' + EN.pl(k.slots, 'skull') + '. It crosses deep water too; the sea is strewn with ' + (G.GEN >= 3 ? 'continents, islands and islets' : 'some seventy outer islands' + (G.GEN >= 2 ? ' and a thousand-odd islets' : '')) + '. Sail past the edge of this sheet (' + G.WORLD_R * 2 + ' tiles square) and you cross the sea.'), 9000); SFX.write();
      const c = w.shipCenter(w.ships.get(U.key(r.x0, r.y0)));
      this.fx.push({ type: 'write', x: c.x - 0.5, y: c.y - 0.5, ch: '舟', color: DB['舟'].ink, t: 0, dur: 0.35 }); this.holdSig = '';
    }
    cycleHold() {   // B：船艙裡換一艘（不選 → 第一艘 → … → 不選）
      const p = this.player, h = p.hold || []; if (!h.length) { this.message(tr('船艙是空的。', 'Your hold is empty.')); return; }
      p.holdSel = p.holdSel + 1 >= h.length ? -1 : p.holdSel + 1; this.holdSig = '';
      this.message(tr(p.holdSel < 0 ? '不選船。' : '選了船艙裡的' + h[p.holdSel].n + '：面向開闊的水按 F 放下水。', p.holdSel < 0 ? 'No boat selected.' : 'Selected the ' + tn(h[p.holdSel].n) + ' in your hold: face open water and press F to launch it.'));
    }
    buildHold() {   // 船艙（v0.8.19 使用者定）：右下角列出帶著的船（最多三艘），每艘的命、首骨、修過幾次；點一下選中，F 放下水
      const p = this.player, el = $('hold'); if (!el) return;
      const now = this.world.time, list = p.hold || [], fixN = (kind) => (SHIP_FIX[kind] || SHIP_FIX['孤帆']).cost.length;
      const info = (kind, d) => { const k = G.SHIPS[kind] || G.SHIPS['孤帆'], sk = (d.skulls || []).filter(x => x[1] > now); return { hp: Math.round(d.hp === undefined ? k.hp : d.hp), max: k.hp, sk: sk.map(x => (EN.on ? tn(x[0].replace('首骨', '')) + ' ' : x[0].replace('首骨', '')) + Math.max(1, Math.ceil((x[1] - now) / DAY - 1e-6)) + tr('日', 'd')), fix: (d.repairs || 0) + '/' + fixN(kind), bed: !!d.bed }; };   // bed：方舟上擱了床（v0.9.59）
      const cur = p.sailing && p.ship ? info(p.ship.kind, p.ship) : null;
      const sig = EN.lang + list.map(st => st.n + JSON.stringify(info(st.n, st.ship || {}))).join('|') + '#' + p.holdSel + '#' + (cur ? p.ship.kind + JSON.stringify(cur) : '');
      if (sig === this.holdSig) return; this.holdSig = sig;
      el.classList.toggle('hidden', !list.length && !cur);
      const row = (name, d, i) => '<div class="hrow' + (i === p.holdSel ? ' sel' : '') + (i < 0 ? ' cur' : '') + '"' + (i >= 0 ? ' data-i="' + i + '"' : '') + '><b>' + name + '</b><span class="hp' + (d.hp / d.max < 0.34 ? ' low' : '') + '">' + tr('命 ', 'hull ') + d.hp + '/' + d.max + '</span><span class="sk">' + (d.sk.length ? tr('骨 ', 'skulls ') + d.sk.join('·') : tr('船頭空著', 'bare prow')) + '</span><span class="fx">' + tr('修 ', 'repairs ') + d.fix + '</span>' + (d.bed ? '<span class="bd">' + tr('床', 'bed') + '</span>' : '') + '</div>';
      el.innerHTML = '<div class="hhead">' + tr('船艙 ', 'Hold ') + list.length + '/' + HOLD_MAX + tr('<small>點選 · <kbd>B</kbd> 換 · <kbd>F</kbd> 放下水</small>', '<small>click · <kbd>B</kbd> switch · <kbd>F</kbd> launch</small>') + '</div>' + (cur ? row(tr('身下 · ' + p.ship.kind, 'Under you · ' + EN.cap(tn(p.ship.kind))), cur, -1) : '') + list.map((st, i) => row(EN.on ? EN.cap(tn(st.n)) : st.n, info(st.n, st.ship || {}), i)).join('');
      el.querySelectorAll('.hrow[data-i]').forEach(r => r.addEventListener('mousedown', (ev) => { ev.stopPropagation(); const i = +r.dataset.i; p.holdSel = p.holdSel === i ? -1 : i; this.holdSig = ''; this.buildHold(); }));
    }
    // v0.8.3 落水時放船下水
    startDeploy(kind, st) {
      const p = this.player;
      if (this.demoNoSea('撐不了船')) return;   // v0.9.38
      if (p.deploy) { this.message(tr('正撐著' + p.deploy.n + '，還要 ' + Math.ceil(p.deploy.t) + ' 息。', 'Already rigging the ' + tn(p.deploy.n) + '; ' + EN.pl(Math.ceil(p.deploy.t), 'second') + ' to go.')); return; }
      if ((p.swimShips || 0) >= DEPLOY_MAX) { this.message(tr('這一回落水已經放過 ' + DEPLOY_MAX + ' 艘船了，游上岸吧。', 'You’ve already launched ' + EN.pl(DEPLOY_MAX, 'boat') + ' since falling in; swim for shore.')); SFX.fail(); return; }
      if (!this.fightShipOk(null)) { this.message(tr(this.shipLimitText() + '游上岸吧。', 'This fight at Dongting has already used ' + EN.pl(SNAKE_SHIPS, 'boat') + ' (at most ' + SNAKE_SHIPS + ' per fight); you can’t board another. Swim for shore.')); SFX.fail(); return; }   // 洞庭這一場最多三艘（v0.8.16）
      const plan = this.deployPlan(kind); if (!plan) { this.message(tr('這裡放不下' + kind + '的船身（' + this.shipSize(kind, 'v') + '，蓋住你這格、每格都要是水）。往寬一點的水游。', 'No room here for the ' + tn(kind) + '’s hull: it is ' + this.shipSize(kind, 'v') + ', must cover your tile, and every tile must be water. Swim to wider water.')); SFX.fail(); return; }
      const cap = this.shipCapNote(plan.x0, plan.y0); if (cap) this.toast(tr('船太多了', 'Too many boats'), cap, 8000);   // 落水來不及問，撐之前說一聲（v0.8.21）
      const sec = DEPLOY_SEC[this.tier()] || 4;
      p.deploy = { n: kind, t: sec, x: p.x, y: p.y, st: st || null, r: plan };
      this.message(tr('撐住' + kind + '的船身，' + sec + ' 息後上得了船；別亂動，一動就得重來。', 'Holding the ' + tn(kind) + '’s hull steady: you can climb aboard in ' + EN.pl(sec, 'second') + '. Don’t move, or you’ll have to start over.')); SFX.write();
    }
    shipFitsHere(kind) { return !!this.deployPlan(kind); }
    deployPlan(kind) {   // 落水撐船（v0.8.21 使用者定）：擺向隨機，船身蓋住你那格、每格都是水就行
      const p = this.player, w = this.world, out = [];
      for (const dir of ['h', 'v']) { const [W, H] = World.shipDims(kind, dir); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (w.shipFits(kind, p.x - i, p.y - j, (x, y) => this.shipWater(x, y), dir)) out.push({ dir, x0: p.x - i, y0: p.y - j }); }
      return out.length ? out[Math.floor(Math.random() * out.length)] : null;
    }
    tickDeploy(dt) {
      const p = this.player, d = p.deploy; if (!d) return;
      if (!p.swimming || p.x !== d.x || p.y !== d.y) { p.deploy = null; if (p.swimming) this.message(tr('一動，船身又漂開了，得重新撐。', 'You moved, and the hull drifted off; start rigging again.')); return; }
      d.t -= dt; if (d.t > 0) return;
      p.deploy = null;
      const h = p.hold || [], st = d.st && h.includes(d.st) ? d.st : h.find(x => x.n === d.n); if (!st) return;
      let r = d.r && this.world.shipFits(d.n, d.r.x0, d.r.y0, (x, y) => this.shipWater(x, y), d.r.dir) ? d.r : this.deployPlan(d.n);
      if (!r) { this.message(tr('船身放不下了，換個地方再撐。', 'No room for the hull now; try somewhere else.')); SFX.fail(); return; }
      if (!this.fightShipOk(null)) { this.message(this.shipLimitText()); SFX.fail(); return; }
      r = { dir: r.dir, x0: r.x0, y0: r.y0 }; this.shipCap(r.x0, r.y0);
      this.takeStack(st); p.swimming = false; p.swimT = 0; p.sailing = true; p.ship = Object.assign(this.newShipFrom(st, d.n), r, { t: U.r4(this.world.time) }); p.shipMove = false; p.swimShips = (p.swimShips || 0) + 1; this.fightShip(p.ship);
      this.toast(tr('上了船', 'Aboard'), tr('把' + d.n + '撐下水，翻身上了船。這一回落水放了 ' + p.swimShips + '/' + DEPLOY_MAX + ' 艘（上岸才重算）。', 'You got the ' + tn(d.n) + ' into the water and hauled yourself aboard. Boats launched since falling in: ' + p.swimShips + '/' + DEPLOY_MAX + ' (resets once you reach shore).'), 7000); SFX.learn(); this.buildBag();
    }
    mendShips(sec) {   // v0.8：求教過青龍，身下這艘與停著的船自己回命，SHIP_MEND_DAYS 日回滿
      const k = sec / (SHIP_MEND_DAYS * DAY), mend = (s) => { const max = this.shipMax(s); if (s.hp < max) s.hp = Math.min(max, U.r4(s.hp + max * k)); };
      if (this.player.ship) mend(this.player.ship);
      for (const rec of this.world.ships.values()) mend(rec);
    }
    hintOnce(text) { if (this.msgText.indexOf(text) < 0) this.message(text); }
    // ---------- 大魔王與戰鬥的規矩（v0.8.7；v0.8.9 使用者定：沒取經的加成、指定、認輸） ----------
    bossZone(id) { return G.zones(this.seed).find(z => z.id === BOSSES[id].zone); }
    bossEnt() { const f = this.player.fight; return f ? this.ents.list.find(o => o.type === BOSSES[f.id].glyph && !o.shade) || null : null; }
    bossGlyph(t) { return Object.values(BOSSES).some(b => b.glyph === t); }   // 這個字是不是大魔王（封豨、修蛇……）
    seaFolk(o) { return SEA_FOLK.indexOf(o.type) >= 0 || o.type === '修蛇'; }   // 海中之物：燭龍焚溟全傷、九閽鳴雷減半（v0.8.16 修蛇也算）
    skyFolk(o) { return (o.type === '雕' && o.mode !== 'tied') || (o.type === '大風' && o.state !== 'tied') || (o.type === '鷹' && !o.tame) || (o.type === '共工' && this.ents.aloft(o)); }   // 天上之物（v0.8.25）：青冥落羽全傷，九閽鳴雷、燭龍焚溟減半；v0.9.63 使用者定：被青冥落羽繳住、落在地上的蠱雕與大風照地上算（九閽鳴雷全傷、青冥落羽一成）
    windK() {            // 大風的陸海比（設計稿〈六〉，v0.8.25）：照開島時的原始地形（底稿），青丘地界裡海佔幾成，大風的命與傷害就少幾成的 14%
      if (this.windKv !== undefined) return this.windKv;
      const z = this.bossZone('大風'), r = BOSSES['大風'].r; let sea = 0, all = 0;
      if (z) for (let dy = -r; dy <= r; dy += 3) for (let dx = -r; dx <= r; dx += 3) { if (dx * dx + dy * dy > r * r) continue; all++; if (DB[G.baseTile(z.x + dx, z.y + dy, this.seed)].kind === 'water') sea++; }
      return (this.windKv = U.r4(1 - WIND_SEA_CUT * (all ? sea / all : 0)));
    }
    snakeGround(x, y) { const p = this.player; if ((p.bosses || {})['修蛇']) return false; const z = this.bossZone('修蛇'); return !!z && Math.hypot(x - z.x, y - z.y) <= BOSSES['修蛇'].r; }   // 還沒斃的修蛇的地界
    fightShipOk(s) { const f = this.player.fight; return !f || f.id !== '修蛇' || f.away || (s && s.fid === f.no) || (f.ships || 0) < SNAKE_SHIPS; }   // 洞庭這一場還用得了這艘船嗎（v0.8.16：一場最多三艘）
    fightShip(s) { const f = this.player.fight; if (!f || f.id !== '修蛇' || f.away || !s || s.fid === f.no) return true; if ((f.ships || 0) >= SNAKE_SHIPS) return false; f.ships = (f.ships || 0) + 1; s.fid = f.no; return true; }
    capArks() {          // 方舟進了修蛇的地界：命上限降到三分之二，多的命去掉（v0.8.16 使用者定；孤帆不變）
      const p = this.player, cap = (s) => { const m = this.shipMax(s); if (s.hp > m) { s.hp = m; return true; } return false; };
      if (p.ship && p.ship.kind === '方舟' && cap(p.ship) && !p.arkNote) { p.arkNote = true; this.toast(tr('方舟進了洞庭', 'The ark enters Dongting'), tr('修蛇的地界裡，方舟的命上限降到三分之二（' + Math.round(this.shipMax(p.ship)) + '）；孤帆不受影響。斃了修蛇才回得去。', 'In Xiushe’s territory an ark’s maximum hull drops to two-thirds (' + Math.round(this.shipMax(p.ship)) + '); skiffs are unaffected. It recovers only once Xiushe is slain.'), 8000); }
      if (p.ship && p.ship.kind === '方舟' && !this.snakeGround(p.x, p.y)) p.arkNote = false;
      for (const rec of this.world.ships.values()) if (rec.kind === '方舟') cap(rec);
    }
    shipLimitText() { return tr('洞庭這一場已經用了 ' + SNAKE_SHIPS + ' 艘船（一場最多 ' + SNAKE_SHIPS + ' 艘），這一艘上不了。', 'This fight at Dongting has already used ' + EN.pl(SNAKE_SHIPS, 'boat') + ' (at most ' + SNAKE_SHIPS + ' per fight); this one can’t join.'); }
    guardKey(id) { const p = this.player; id = id || (p.fight && p.fight.id) || '封豨'; const k = BOSSES[id].guard; if (k !== 'mode') return k; const e = this.bossEnt(); return GONG_GUARD[e ? e.mode : 'land']; }   // 共工（v0.9）：照他當下的模式換
    guardOf(id) { const p = this.player, k = this.guardKey(id); return k && p[k] ? [k].concat(GUARD_NAMES[k]) : null; }   // 只有同一屬性的神獸來護駕（v0.8.9：封豨是白虎）
    buffLayers() { const p = this.player, f = p.fight; return (p.bossBuff || 0) + (f && f.penal ? 1 : 0); }   // 幾層：斃了留下的（p.bossBuff）＋這一場沒拿這一隻的經闖進來的那一層（v0.8.21）
    buffK() { return 1 + BUFF_STEP * this.buffLayers(); }
    bossK(e) {           // 魔王的命與傷害乘幾倍（v0.9 把散在各處的算法收在一起）：墨影照成數與黑叉；共工照 gongK()；大魔王照加成，大風再乘陸海比
      if (e && e.shade) return this.shadeK(e);
      if (e && e.type === '共工') { const f = this.player.fight; return this.gongK(!!(f && f.jing)); }
      return this.buffK() * (e && e.type === '大風' ? this.windK() : 1);
    }   // 大魔王的加成：照最初的數值，一層加兩成（v0.8.21；原本一成），不連乘
    gotJing(id) { const p = this.player; return !!p.jingFor && (!id || p.jingFor === id); }   // 手上有沒有這一隻的經卷（v0.8.10 起經卷認一隻：p.jingFor）
    entryKind(id) { const p = this.player; return this.gotJing(id) ? 'jing' : id !== '共工' && p.jingFor && JING[p.jingFor] ? 'wrong' : 'none'; }   // 共工只有拿著立極卷或沒拿（v0.9）   // 進地界時：拿著牠的經、拿錯經、沒經（v0.8.21）
    missCount() { const b = this.player.bosses || {}; return Object.keys(RING).filter(id => b[id] && b[id].jing === false).length; }   // 幾個黑叉：沒拿牠的經就斃了的大魔王
    trialK() { return 1 + TRIAL_STEP * this.missCount(); }   // 玄武的試煉：每個黑叉影子加兩成五（v0.8.21 三成；v0.8.22 使用者定兩成五：九成的影子三叉是 1.575 倍，低於共工真身的 1.6）
    jingTaken(id) { const p = this.player; return p.jingFor === id || (p.scrolls || []).some(x => x.id === id && (x.lost || x.dust)); }   // 這一卷取過了沒（拿著、用了化作塵埃、換掉散了；v0.8.22 前換掉的不算，那時可以隨換隨取）
    jingGives(id, swap) { const p = this.player; return !(p.bosses || {})[id] && !this.jingTaken(id) && (!p.jingFor || !!swap); }   // 這一回斃了影子給不給經（v0.8.22 使用者定：一卷只取一次、斃了的那一隻不給；v0.8.23：手上有別卷，說好了換才給）
    canSwap(id) { const p = this.player; return !!p.jingFor && p.jingFor !== id && !(p.bosses || {})[id] && !this.jingTaken(id); }   // 手上有別卷、這一卷還取得到：先問要不要換（v0.8.23）
    practiceWhy(id) {    // 這一回為什麼只是練手
      const p = this.player, z = BOSSES[id].zone;
      return (p.bosses || {})[id] ? tr('你已經斃了' + z + '，這一回只是練手：不給經，也不給膽氣。', 'You have already slain ' + tn(z) + ', so this round is only practice: no scroll and no courage.') : p.jingFor === id ? tr('這一卷你已經拿著了，這一回只是練手：不給經，也不給膽氣。', 'You already hold this scroll, so this round is only practice: no scroll and no courage.')
        : this.jingTaken(id) ? tr('這一卷你取過了（換成別卷時散了），一卷只取一次。這一回只是練手：不給經，也不給膽氣。', 'You have won this scroll before (it dissolved when you swapped it for another), and each scroll can be won only once. This round is only practice: no scroll and no courage.') : tr('你手上是' + JING[p.jingFor].scroll + '，說好了不換。這一回只是練手：不給經，也不給膽氣。', 'You hold the ' + tn(JING[p.jingFor].scroll) + ' and chose not to swap. This round is only practice: no scroll and no courage.');
    }
    gongK(jing) {        // 將來的共工的加成（v0.8.21 公式，v0.8.22 確認缺席 = 黑叉 + 1、拿了共工經就不乘；v0.8.23 使用者定：獨力斃的加成另外加上去，不相乘）
      const x = this.missCount(), bs = this.player.bosses || {}, solo = SOLO_BUFF[Math.min(3, Object.keys(RING).filter(id => bs[id] && bs[id].solo).length)] / 100;   // 只數三隻大魔王（v0.9：斃了共工以後見聞錄照樣對）
      return U.r4((1 + BUFF_STEP * x) * (jing ? 1 : Math.pow(GONG_ABSENT, x + 1)) + solo);
    }
    shadeK(e) { return (e.k || 1) * (e.tk || 1); }   // 影子傷人：真身的六成、九成，再乘黑叉的加成
    beadOf(id) {         // 珠（v0.8.21 使用者定）：''未挑戰、held 拿著經還沒打、fightJing 拿著經在打、won 拿著經斃了、fightNo 沒拿牠的經在打、miss 沒拿牠的經斃了
      if (id === '共工') return this.lastBead();
      const p = this.player, b = (p.bosses || {})[id], f = p.fight;
      if (b) return b.jing === false ? 'miss' : 'won';
      if (f && f.id === id) return f.jing ? 'fightJing' : 'fightNo';
      return p.jingFor === id ? 'held' : '';
    }
    ringsAll() { const b = this.player.bosses || {}; return Object.keys(RING).every(id => b[id]); }   // 三個魂環集齊了沒（斃了修蛇、大風、封豨）
    lastBead() {         // 第四顆珠（v0.8.22 使用者定）：''灰點，三個魂環還沒集齊；ask 灰問號，集齊了；trialOn 紅問號，立極開了還沒結束；got 紅點，拿到了共工經；
      const p = this.player, f = p.fight;   // 'fightNo blink' 閃的黑問號：沒拿共工經就去打共工本體；斃了共工 won 紅點、miss 黑叉（v0.9）。立極 v0.9.10 寫成
      if ((p.bosses || {})['共工']) return p.bosses['共工'].jing ? 'won' : 'miss';   // 斃了共工（v0.9）
      if (f && f.id === '共工') return f.jing ? 'fightJing' : 'fightNo blink';
      if (p.jingFor === '共工') return p.gongLost === 'jing' ? 'trialOn' : 'got';   // v0.8.23 使用者定：拿著共工經被擊敗，紅問號不變
      if (p.trial && p.trial.id === '共工') return 'trialOn';
      if (p.gongLost === 'none') return '';   // v0.8.23 使用者定：沒拿共工經被擊敗，只有第四顆退回小灰點，魂環、十字星與前三顆都不變（拿到共工經、開了立極就不算這一條）
      return this.ringsAll() ? 'ask' : '';
    }
    miniK(e) { return e && MINI_TYPES.indexOf(e.type) >= 0 && !e.shade ? (this.diff.miniDmg || 1) : 1; }   // 逍遙：小魔王的一切傷害打九折（v0.9.72）
    bigHp(base) { return Math.round(base * (this.diff.bossHp || 1) / 100) * 100; }   // 小魔王、大魔王、共工與影子的命照難度加（v0.8.10），四捨五入到百
    tier() { return this.diff.base || this.diff.key; }   // 照難度分的表（護駕鎖血、修船、撐船、蠱雕啼、白虎嘯）查哪一欄：逍遙照初履（v0.9.65）
    godDmg(n) { return U.r4(ITEMS[n].dmg * (this.diff.godDmg || 1)); }              // 神兵的傷害照難度加三到五分（v0.8.10）
    bossTimes(f) {       // 這一場的時限（v0.8.10 使用者定）：這一回在外多久、在外累積多久、從按「進去」起多久
      const now = this.world.time, out = f.away && f.awayAt !== undefined ? Math.max(0, now - f.awayAt) : 0;
      return { out, sum: (f.awaySum || 0) + out, all: Math.max(0, now - (f.at === undefined ? now : f.at)), T: this.bossT(f.id) };
    }
    bossClock(f) {       // 時限到了算認輸（判負）；快到時（剩不到一日）各提醒一次
      if (this.diff.noBossT) {   // 逍遙（v0.9.65 使用者定）：不限時但計時，從按「進去」起每 XY_ASK 息問一聲要不要繼續
        const all = this.bossTimes(f).all, n = Math.floor(all / XY_ASK);
        if (n > (f.asked || 0) && !this.talking) { f.asked = n; this.bossGoOn(f, all); }
        return false;
      }
      const { out, sum, all, T } = this.bossTimes(f), b = BOSSES[f.id];
      const why = tr(f.away && out >= T.away ? '連續 ' + T.away + ' 息沒回' + b.place : f.away && sum >= T.sum ? '在地界外累積滿 ' + T.sum + ' 息' : all >= T.cap ? '這一場打了 ' + T.cap + ' 息還沒分出勝負' : '', f.away && out >= T.away ? 'you stayed away from ' + tn(b.place) + ' for ' + T.away + ' seconds straight' : f.away && sum >= T.sum ? 'you spent ' + T.sum + ' seconds in all outside the territory' : all >= T.cap ? 'the fight has gone ' + T.cap + ' seconds without a winner' : '');
      if (why) { this.surrender(why); return true; }
      f.warn = f.warn || {};
      const soon = (left, k, text) => { if (left > 0 && left <= DAY && !f.warn[k]) { f.warn[k] = true; this.toast(tr(b.zone + '的戰事', 'The fight with ' + tn(b.zone)), tr(text + '（還剩 ' + Math.ceil(left) + ' 息，不到一日）。', text + ' (' + EN.pl(Math.ceil(left), 'second') + ' left, less than a day).'), 9000); SFX.fail(); } };
      if (f.away) { soon(T.away - out, 'a', tr('再不回' + b.place + '，就算認輸', 'Get back to ' + tn(b.place) + ' soon, or it counts as yielding')); soon(T.sum - sum, 's', tr('在地界外的時間快累積滿了，滿了就算認輸', 'Your time outside the territory is nearly used up; when it runs out, it counts as yielding')); }
      soon(T.cap - all, 'c', tr('這一場快到時限了，到了還沒分出勝負就判負', 'This fight is nearly out of time; if there’s no winner by then, you lose'));
      return false;
    }
    bossGoOn(f, all) {   // 逍遙：打了三千息的倍數，問一聲（繼續／認輸，認輸不罰）
      const b = BOSSES[f.id];
      this.talk(tr(b.zone + '的戰事', 'The fight with ' + tn(b.zone)), [tr('這一場從進去起已經打了 ' + Math.floor(all) + ' 息（約 ' + (Math.round(all / DAY * 10) / 10) + ' 日）' + (f.away ? '，牠在' + b.place + '養傷' : '') + '。', 'This fight has lasted ' + EN.pl(Math.floor(all), 'second') + ' since you went in (about ' + (Math.round(all / DAY * 10) / 10) + ' days)' + (f.away ? ', and ' + tn(b.zone) + ' is healing in ' + tn(b.place) : '') + '.'), tr('逍遙不限時，打多久都行；要散就認輸，不罰。每再打 ' + XY_ASK + ' 息會再問一聲。', 'Carefree has no time limit: fight as long as you like. To call it off, yield; there’s no penalty. You’ll be asked again every ' + XY_ASK + ' seconds.')],
        [{ label: tr('繼續', 'Continue'), fn: () => {} }, { label: tr('認輸（不罰）', 'Yield (no penalty)'), fn: () => this.surrender() }]);
    }
    fightTimeText(tm) { return this.diff.noBossT ? tr('已打 ' + Math.floor(tm.all) + ' 息', Math.floor(tm.all) + ' seconds fought') : tr('還剩 ' + Math.max(0, Math.ceil(tm.T.cap - tm.all)) + ' 息', Math.max(0, Math.ceil(tm.T.cap - tm.all)) + ' seconds left'); }   // 命條旁那句：逍遙寫打了多久（v0.9.65）
    bossT(id) { const T = this.diff.bossT; if (id !== '共工') return T; const k = (v) => Math.round(v * GONG_TIME); return { away: k(T.away), sum: k(T.sum), cap: k(T.cap) }; }   // 共工的時限是大魔王的 1.25 倍（v0.8.33 使用者定；三條都乘）
    awayRule(id) { const T = this.bossT(id); if (this.diff.noBossT) return tr('逍遙不限時，多久回來都行', 'Carefree has no time limit; come back whenever you like'); return tr('連續 ' + T.away + ' 息不回' + BOSSES[id].place + '、或在地界外累積滿 ' + T.sum + ' 息，就算認輸', 'stay away from ' + tn(BOSSES[id].place) + ' for ' + T.away + ' seconds in a row, or ' + T.sum + ' seconds in all outside the territory, and it counts as yielding'); }
    clockText(f) { const tm = this.bossTimes(f); return tr('這一場' + this.fightTimeText(tm) + (this.diff.noBossT ? '（逍遙不限時）' : '') + '。', 'This fight: ' + this.fightTimeText(tm) + (this.diff.noBossT ? ' (Carefree has no time limit)' : '') + '.'); }
    bossTick(dt) {
      const p = this.player; if (p.dead) return;
      const f = p.fight;
      this.tideShips();   // 退潮了：壓在沙洲上的船漂回水裡（v0.8.18）
      this.nestAcc = (this.nestAcc || 0) + dt; if (this.nestAcc >= 1) { this.nestAcc = 0; this.nestHints(); }   // 遠處的巢穴指路，一息看一次（v0.8.19）
      this.capArks();
      p.inBoss = p.inBoss || {};
      if (f) {
        const z = this.bossZone(f.id), d = Math.hypot(p.x - z.x, p.y - z.y);
        if (d > BOSSES[f.id].r + BOSS_EXIT) { if (!f.away) this.leaveGround(f); }   // 走出地界：魔王回窩養傷，戰事還掛著（難度照樣鎖著；要散只能認輸）
        else if (f.away) {
          if (d <= BOSSES[f.id].r && p.sailing && !this.fightShipOk(p.ship)) {   // 洞庭這一場的船用完了（v0.8.16）：這艘進不去
            const o = p.bossOut; if (o) this.jumpTo(o.x, o.y); this.hintOnce(this.shipLimitText());
          } else if (d <= BOSSES[f.id].r) {   // 回到地界：這一回在外的時間記進累積（v0.8.10）
            f.awaySum = U.r4((f.awaySum || 0) + Math.max(0, this.world.time - (f.awayAt === undefined ? this.world.time : f.awayAt))); f.awayAt = undefined; if (f.warn) f.warn.a = false;
            f.away = false; if (p.sailing) this.fightShip(p.ship); this.spawnBoss(f); this.bossSig = null; this.toast(tn(BOSSES[f.id].zone), tr('你又回到了' + BOSSES[f.id].place + '。' + BOSSES[f.id].zone + '聞到你了。' + this.clockText(f), 'You’re back in ' + tn(BOSSES[f.id].place) + '. ' + EN.cap(tn(BOSSES[f.id].zone)) + ' has caught your scent. ' + this.clockText(f)), 7000); SFX.beast(BOSSES[f.id].glyph);
          }
        }
        else if (!this.bossEnt()) this.spawnBoss(f);
        if (this.bossClock(f)) return;   // 時限（v0.8.10）：到了算認輸
        if (!f.away) {
          if (p.lockT > 0) { p.lockT = Math.max(0, p.lockT - dt); if (!p.lockT) this.callGuard(); }
          else if (p.guardT > 0) { p.guardT = Math.max(0, p.guardT - dt); p.hp = Math.min(p.hpMax, U.r4(p.hp + GUARD_REGEN * dt)); if (!p.guardT) this.message(tr(f.guardBy + '回去了。接下來靠你自己。', EN.cap(tn(f.guardBy)) + ' has gone back. From here on you’re on your own.')); }
          return;
        }
      }
      const inside = (id) => { const z = this.bossZone(id); return Math.hypot(p.x - z.x, p.y - z.y) <= BOSSES[id].r; };
      if (!Object.keys(BOSSES).some(id => !(p.bosses || {})[id] && inside(id))) p.bossOut = { x: p.x, y: p.y, sail: !!p.sailing };   // 所有地界外的最後一格，存進檔（v0.8.8）；記著那時在不在船上（v0.8.9 認輸送回去用）。v0.8.16：兩隻以上的地界，要都在外面才算
      for (const id in BOSSES) {
        if ((p.bosses || {})[id] || (f && f.id === id)) continue;
        if (BOSSES[id].gong && !this.ringsAll()) { if (inside(id)) this.gongWall(id); continue; }   // 三個魂環還沒集齊：不周山進不去（v0.9）
        if (!inside(id)) p.inBoss[id] = false;
        else if (!p.inBoss[id] && !this.bossAsk && !this.talking) { if (f) this.busyGround(id, f); else if (this.declinedToday(id)) this.declinedGround(id); else this.askBoss(id); }
      }
    }
    gongWall(id) {       // 三魂環沒集齊就走到不周山：風把人推回地界外（v0.9 使用者定）。沿著從島心往外的方向推到地界外最近站得住的地方
      const p = this.player, z = this.bossZone(id), r = BOSSES[id].r + BOSS_EXIT + 2, a = Math.atan2(p.y - z.y, p.x - z.x) || 0, tx = Math.round(z.x + Math.cos(a) * r), ty = Math.round(z.y + Math.sin(a) * r);
      const ok = (x, y) => Math.hypot(x - z.x, y - z.y) > BOSSES[id].r + 1 && (p.sailing ? DB[this.world.get(x, y)].kind === 'water' : this.pass(x, y) && !this.ents.at(x, y));
      const at = this.nearestTile(tx, ty, ok, 30); if (at) { this.stopWalk(); this.jumpTo(at[0], at[1]); }
      this.hintOnce(tr('不周山的風把你推了回來。三隻大魔王都斃了、三個魂環集齊，才進得了共工的地界。', 'The wind of Buzhou Mountain pushes you back. Only when all three great demons are slain and all three soul rings gathered can you enter Gonggong’s territory.'));
    }
    declinedToday(id) { return (this.player.bossDeclined || {})[id] === this.day(); }   // 今天對這一隻按過「先不」（v0.9.8）
    declinedGround(id) {   // v0.9.8 使用者定：一個遊戲日只問一次。今天按過「先不」，再走進來不問了，照「先不」送回地界外；要打，暫停面板按「叫陣」
      const p = this.player, o = p.bossOut, b = BOSSES[id];
      if (o) { this.stopWalk(); this.jumpTo(o.x, o.y); } else p.inBoss[id] = true;
      this.hintOnce(tr('今天對' + b.zone + '說過「先不」了，不再問。真要打，暫停面板按「叫陣」，再走進' + b.place + '的地界。', 'You already told ' + tn(b.zone) + ' “Not now” today, so you won’t be asked again. If you really want to fight, press “Call out” in the pause panel, then walk into ' + tn(b.place) + '’s territory again.'));
    }
    declinedIds() { const p = this.player; return p.fight ? [] : Object.keys(BOSSES).filter(id => !(p.bosses || {})[id] && this.declinedToday(id)); }
    callBoss() {           // 暫停面板「叫陣」（v0.9.8）：把今天的「先不」收回，再走進地界就照常問
      const p = this.player, ids = this.declinedIds(); if (!ids.length) return;
      for (const id of ids) { delete p.bossDeclined[id]; p.inBoss[id] = false; }
      if (this.userPaused) this.togglePause();
      this.message(tr('好。再走進' + ids.map(id => BOSSES[id].place).join('、') + '的地界，就會問你進不進去。', 'Very well. Walk into the territory of ' + ids.map(id => tn(BOSSES[id].place)).join(', ') + ' again and you’ll be asked whether to go in.'));
    }
    busyGround(id, f) {  // 一場戰事還掛著，又走進別隻的地界（v0.8.20）：不開第二場（從前會把掛著的那一場悄悄丟掉），送回地界外
      const p = this.player, a = BOSSES[f.id], b = BOSSES[id], o = p.bossOut;
      this.toast(tr('戰事未了', 'The fight isn’t over'), tr(a.zone + '的戰事還掛著：先回' + a.place + '打完，或認輸（暫停面板），才進得了' + b.zone + '的地界。' + this.clockText(f), 'The fight with ' + tn(a.zone) + ' is still on: go back to ' + tn(a.place) + ' and finish it, or yield (pause panel), before you can enter ' + tn(b.zone) + '’s territory. ' + this.clockText(f)), 9000); SFX.fail();
      if (o) this.jumpTo(o.x, o.y); else p.inBoss[id] = true;   // 舊存檔不知道從哪進來的：走出去前不再說
    }
    leaveGround(f, quiet) {   // 走出地界（v0.8.9）：不算認輸——魔王回窩、養回滿命；沒取經的加成與指定照樣留著。v0.8.10：起算在外的時間（quiet：不跳提示）
      const p = this.player, b = BOSSES[f.id], e = this.bossEnt(); if (e) this.ents.remove(e);
      this.ents.list = this.ents.list.filter(o => !(o.type === '豬' && o.callBy === f.id));
      f.away = true; f.awayAt = U.r4(this.world.time); f.hp = undefined; f.x = undefined; f.y = undefined; f.modeT = undefined; p.lockT = 0; p.guardT = 0; this.bossSig = null;
      if (quiet) return;
      const { sum, all, T } = this.bossTimes(f);
      this.toast(tr('走出了' + b.zone + '的地界', 'You left ' + tn(b.zone) + '’s territory'), tr(b.zone + '回' + b.place + '養傷，養回滿命。戰事還掛著，難度照樣鎖著' + (f.penal ? '，這一層加成也還在' : '') + '。<br>' + this.awayRule(f.id) + (sum > 0 ? '（先前已在外 ' + Math.floor(sum) + ' 息）' : '') + '；這一場從進去起最多 ' + T.cap + ' 息，還剩 ' + Math.max(0, Math.ceil(T.cap - all)) + ' 息。<br>要散，暫停面板「認輸」（膽氣減三成、神兵耐久掉兩成）。', EN.cap(tn(b.zone)) + ' returns to ' + tn(b.place) + ' to heal back to full. The fight is still on and the difficulty stays locked' + (f.penal ? ', and the extra layer of strength stays too' : '') + '.<br>' + (this.diff.noBossT ? 'No time limit on Carefree; come back whenever you like' : 'Stay away from ' + tn(b.place) + ' for ' + T.away + ' seconds in a row, or ' + T.sum + ' seconds in all outside the territory, and it counts as yielding') + (sum > 0 ? ' (already ' + EN.pl(Math.floor(sum), 'second') + ' outside)' : '') + '; this fight lasts at most ' + T.cap + ' seconds from when you went in, ' + Math.max(0, Math.ceil(T.cap - all)) + ' left.<br>To call it off, press “Yield” in the pause panel (courage −30%, divine arms lose 20% durability).'), 12000);
    }
    jingWarn(id) {       // 進地界的視窗裡，取經與加成的那幾句（v0.8.21 使用者定：沒經、拿錯經都加一層兩成；v0.8.22 起拿錯經也斃得了）
      if (BOSSES[id].gong) {   // 共工（v0.9）：照 gongK 的公式說清楚
        const k1 = this.gongK(true), k0 = this.gongK(false), x = this.missCount();
        if (this.gotJing(id)) return tr('<li>你拿著立極卷：共工的命與傷害 ×' + k1.toFixed(2) + '（黑叉 ' + x + ' 個，加上獨力的加成）。</li>', '<li>You hold the Pillar Scroll: Gonggong’s life and damage ×' + k1.toFixed(2) + ' (' + EN.pl(x, 'black cross', 'black crosses') + ', plus the bonus for fighting alone).</li>');
        return tr('<li class="warn ink">你沒拿共工那一卷（立極）。<b>此去無經，當真要闖？</b>共工的命與傷害 ×' + k0.toFixed(2) + '（拿了立極卷只要 ×' + k1.toFixed(2) + '；公式見生存之道）。被他擊敗，第四顆珠退回小灰點。<b>要按兩次黑色的「確認」。</b></li>', '<li class="warn ink">You don’t have Gonggong’s scroll (the Pillar Scroll). <b>No scroll — do you really mean to storm in?</b> Gonggong’s life and damage ×' + k0.toFixed(2) + ' (with the Pillar Scroll, only ×' + k1.toFixed(2) + '; the formula is in The Way to Survive). If he defeats you, the fourth bead shrinks back to a small grey dot. <b>Press the black “Confirm” twice.</b></li>');
      }
      const p = this.player, k = Math.round(BUFF_STEP * 100), now = Math.round(this.buffLayers() * k), kind = this.entryKind(id), z = BOSSES[id].zone, scroll = (x) => (JING[x] || { scroll: x + '卷' }).scroll;
      const pre = now ? tr('<li>先前沒拿經就斃過大魔王，剩下的都帶著 +' + now + '% 的加成。</li>', '<li>You have slain great demons without their scrolls before, so the rest all carry a +' + now + '% bonus.</li>') : '', ring = RING[id] ? RING[id][1] : '魂環', bead = '第' + NTH[BEADS.indexOf(id)] + '顆珠';
      if (kind === 'jing') return pre + ((p.shade9 || {})[id] ? '' : tr('<li class="warn">你只斃了六成的' + JING[id].shade + '，九成的還沒試過——真身比牠強得多，勝算恐怕不大。</li>', '<li class="warn">You have only slain ' + tn(JING[id].shade) + ' at 60% and not yet tried it at 90%. The real beast is far stronger; your odds may be poor.</li>'));
      const add = tr(z + '與剩下的大魔王都加' + (k === 20 ? '兩成' : k + '%') + '的命與傷害（照最初的數值加' + (now ? '，加上先前的成了 +' + (now + k) + '%' : '') + '）。斃了牠，這一層就永久留著；' + (this.diff.revive ? '認輸，這一層取消（逍遙倒下了不算）。' : '死了或認輸，這一層取消。') + '', EN.cap(tn(z)) + ' and the remaining great demons all gain ' + k + '% life and damage (added to the base values' + (now ? '; with the earlier layers that makes +' + (now + k) + '%' : '') + '). Slay it and this layer stays for good; ' + (this.diff.revive ? 'yield and it is cancelled (falling on Carefree doesn’t count).' : 'die or yield and it is cancelled.') + ' ');
      if (kind === 'wrong') return pre + tr('<li class="warn"><b>此卷非彼卷</b>：你手上是' + scroll(p.jingFor) + '，不是' + scroll(id) + '。執意闖入，' + add + '斃了牠照樣得戰利品與' + ring + '，' + bead + '打上黑叉；手上的' + scroll(p.jingFor) + '還在，那顆紅圈不變。往後玄武的試煉，每一個黑叉影子加兩成五。<b>要按兩次紅色的「確認」。</b></li>', '<li class="warn"><b>The wrong scroll</b>: you hold the ' + tn(scroll(p.jingFor)) + ', not the ' + tn(scroll(id)) + '. If you insist on going in: ' + add + 'Slay it and you still get the trophy and the ' + tn(ring) + ', but the ' + EN.nth(BEADS.indexOf(id) + 1) + ' bead gets a black cross; the ' + tn(scroll(p.jingFor)) + ' stays in your hands and the red ring on its bead is unchanged. From then on, every black cross makes the Black Tortoise’s shadows 25% stronger. <b>Press the red “Confirm” twice.</b></li>');   // v0.8.22 使用者定：拿錯經也斃得了
      return pre + tr('<li class="warn ink">' + (p.xuan ? '你還沒向玄武取' + scroll(id) : '北海的玄洲有一塊石頭很久沒動——你還沒去向玄武取經') + '。<b>此去無經，當真要闖？</b>' + add + '斃了牠照樣得戰利品與' + ring + '，' + bead + '打上黑叉；往後玄武的試煉，每一個黑叉影子加兩成五。<b>要按兩次黑色的「確認」。</b></li>', '<li class="warn ink">' + (p.xuan ? 'You have not yet won the ' + tn(scroll(id)) + ' from the Black Tortoise' : 'On Xuan Isle in the northern sea a stone has not moved in a long time — you have not yet gone to win a scroll from the Black Tortoise') + '. <b>No scroll — do you really mean to storm in?</b> ' + add + 'Slay it and you still get the trophy and the ' + tn(ring) + ', but the ' + EN.nth(BEADS.indexOf(id) + 1) + ' bead gets a black cross; from then on, every black cross makes the Black Tortoise’s shadows 25% stronger. <b>Press the black “Confirm” twice.</b></li>');
    }
    askBoss(id) {        // 走進地界先問一聲；還沒取經的，問「此去無經，當真要闖？」（v0.8.11 前是「確定要進去？」）
      const p = this.player, b = BOSSES[id], g2 = GUARD[this.tier()], gd = this.guardOf(id), gn = b.gong ? tr('照模式換的神獸', 'the guardian beast of his guise') : GUARD_NAMES[b.guard][0], T = this.bossT(id);
      const kind = this.entryKind(id), yes = $('bossask-yes'); yes.textContent = tr(kind === 'jing' ? '進去' : '確認', kind === 'jing' ? 'Go in' : 'Confirm'); yes.classList.toggle('red', kind === 'wrong'); yes.classList.toggle('ink', kind === 'none');   // v0.8.21：拿錯經紅色、沒經黑色，都要按兩次
      this.bossAsk = id; this.bossArm = 0; this.paused = true; this.keys.clear(); this.action = null; if (this.stopWalk) this.stopWalk();
      const warn = this.jingWarn(id);
      $('bossask-title').textContent = tr(b.zone + '的地界' + (/此卷非彼卷/.test(warn) ? '：此卷非彼卷' : /當真要闖/.test(warn) ? '：此去無經，當真要闖？' : ''), EN.cap(tn(b.zone)) + '’s territory' + (/The wrong scroll/.test(warn) ? ': the wrong scroll' : /really mean to storm/.test(warn) ? ': no scroll — storm in anyway?' : ''));
      $('bossask-text').innerHTML = tr('前面是<b>' + b.zone + '</b>的地界（' + b.place + '方圓 ' + b.r + ' 格）。' + b.line + '<br>進去就是一場硬仗：<ul>'
        + '<li>戰中不能換難度。走出地界，牠回' + b.place + '養傷，戰事還掛著：' + this.awayRule(id) + '。</li>'
        + (this.diff.noBossT ? '<li>逍遙：這一場不限時，從按「進去」起每打 ' + XY_ASK + ' 息問你一聲要不要繼續。要散就認輸（暫停面板「認輸」），不罰。</li>'
          + '<li>倒下了就在原地站起來（再數三息），膽氣、東西都不掉，這一場照打；只是牠也喘口氣，回命上限的' + (b.gong ? '百分之三' : '百分之五') + '。</li>'
          : '<li>這一場從按「進去」起，最多 ' + T.cap + ' 息（約 ' + Math.round(T.cap / DAY) + ' 日）要分出勝負，不然判負，照認輸罰。</li><li>要散只能認輸（暫停面板「認輸」）：膽氣減三成，神兵耐久掉兩成（照當下的耐久算）。</li>'
          + '<li>死在牠手上，膽氣只減' + cheng(1 - this.diff.bigKeep) + '，這一場就算結束（時限下一場重算），沒取經的加成也一併取消；牠回' + b.place + '養好傷。</li>')
        + (b.noPlatform ? '<li>牠拱得動台：站在台上照樣挨震、挨撞。</li>' : '')
        + (b.sky ? '<li>牠在天上時，近身的與九閽鳴雷、燭龍焚溟都搆不到，只有彈弓與青冥落羽打得到（青冥落羽射中，絲纏住牠兩息半，落在地上）；撲下來抓你那一下、貼著停的那一息多，才近得了身。入木三分會鎖喉（窒）、加懼；扶搖把人拋出去轉暈（亂）。躲進屋裡牠撲不下來，就改吹屋子。陸海比：青丘的地界裡海佔 ' + Math.round((1 - this.windK()) / WIND_SEA_CUT * 100) + '%，牠的命與傷害少 ' + Math.round((1 - this.windK()) * 1000) / 10 + '%。</li>' : '')
        + (b.gong ? '<li>他三副樣子輪著換（每四十到六十息）：<b>海</b>潛在地裡游、身後化成淖，從你腳下鑽出來（溺）；<b>陸</b>立成三格高的「工」，九格內把人往他那邊拖、兩格內頭觸、隕石砸下來（震、焦）；<b>空</b>浮在天上，力壓千鈞（窒）、星移斗轉（心、亂），畫面還會往西北斜。換的時候現本相八息，不出招，隨便打——前四息看不出要換成什麼，後四息地上浮「氵」「土」「風」。</li><li><b>一定要帶神兵</b>：凡鐵只有三分之一。對的神兵全傷（海是燭龍焚溟、陸是九閽鳴雷、空是青冥落羽），錯的只有三成；本相那幾息，對的一倍半、錯的三成、非神兵一成。九閽鳴雷打中他一下，七息內拖不動你。</li>' : '')
        + (b.water ? '<li>牠只在水裡，船上、礁上、岸上都打得到你：吞象搆得到岸上離水兩格，毒涎打六格。方舟進了這片地界，命上限降到三分之二（孤帆不變）；這一場最多用 ' + SNAKE_SHIPS + ' 艘船。打尾只吃四分之三，牠命剩一半以下只剩四分之一。</li>' : '')
        + '<li>' + (g2 ? '命只剩一點時鎖住 ' + g2.lock + ' 息（一場一次）；' + (b.gong ? '鎖完照他當時的模式，海是青龍、陸是白虎、空是朱雀來護駕 ' + g2.guard + ' 息（要求教過那一隻），靠了神獸就不算獨力。' : gd ? '鎖完' + gn + '來護駕 ' + g2.guard + ' 息，可靠了神獸就不算獨力。' : '只有' + gn + '會來護駕，你還沒求教過牠。') : '宗師：不鎖血，也沒有神獸護駕。') + '</li>'
        + (b.gong ? '<li>斃了他得' + b.trophy + '；難度、加成、獨力與否都記進戰績。</li>' : '<li>斃了牠得' + b.trophy + '與' + (RING[id] ? RING[id][1] : '魂環') + '（魂環上那一分亮起來）；難度、加成、獨力與否都記進戰績。</li>') + warn + '</ul>', 'Ahead lies the territory of <b>' + tn(b.zone) + '</b> (' + tn(b.place) + ', radius ' + b.r + ' tiles). ' + tf(b, 'line') + '<br>Going in means a hard fight:<ul>'
        + '<li>You can’t change difficulty during the fight. If you leave the territory, ' + (b.gong ? 'he goes' : 'it goes') + ' back to ' + tn(b.place) + ' to heal and the fight stays on: ' + this.awayRule(id) + '.</li>'
        + (this.diff.noBossT ? '<li>Carefree: this fight has no time limit. Every ' + XY_ASK + ' seconds from when you press “Go in” you will be asked whether to go on. To call it off, yield (“Yield” in the pause panel); there is no penalty.</li>'
          + '<li>If you fall, you get back up where you are (after a count of three seconds) and lose no courage or belongings, and the fight goes on; but ' + (b.gong ? 'he catches his' : 'it catches its') + ' breath too and recovers ' + (b.gong ? '3%' : '5%') + ' of max life.</li>'
          : '<li>From when you press “Go in”, the fight must be decided within ' + T.cap + ' seconds (about ' + EN.pl(Math.round(T.cap / DAY), 'day') + '), or you lose and are penalised as if you had yielded.</li><li>The only way to call it off is to yield (“Yield” in the pause panel): courage −30%, and divine weapons lose 20% of their current durability.</li>'
          + '<li>If ' + (b.gong ? 'he kills' : 'it kills') + ' you, you lose only ' + Math.round((1 - this.diff.bigKeep) * 100) + '% of your courage and the fight ends (the time limit starts over next fight); any layer added for going in without the scroll is cancelled too, and ' + (b.gong ? 'he goes' : 'it goes') + ' back to ' + tn(b.place) + ' to heal.</li>')
        + (b.noPlatform ? '<li>It can root up platforms: on a platform you are still hit by its quakes and rams.</li>' : '')
        + (b.sky ? '<li>While it is aloft, close weapons, Thunder of the Nine Gates and Zhulong’s Sea Fire can’t reach it; only the slingshot and Feather of the Azure Void can (a hit from the Feather binds it with cord for two and a half seconds and it falls to the ground). You can close in only when it swoops to claw you and stays beside you for over a second. Three Claws Deep chokes you (choke) and adds fear; Whirlwind Ascent flings you away dizzy (confusion). Hide in a house and it can’t swoop on you, so it blows on the house instead. Land and sea: sea makes up ' + Math.round((1 - this.windK()) / WIND_SEA_CUT * 100) + '% of Qingqiu’s territory, so its life and damage are ' + Math.round((1 - this.windK()) * 1000) / 10 + '% lower.</li>' : '')
        + (b.gong ? '<li>He cycles through three guises (every forty to sixty seconds): <b>sea</b>, swimming under the ground with mire behind him and bursting up beneath you (drowning); <b>land</b>, standing as a pillar three tiles tall shaped like <span data-han>工</span>, dragging you towards him within nine tiles, head-butting within two and calling down meteors (quake, scorch); <b>sky</b>, floating overhead with Crushing Weight (choke) and Turning Stars (dread, confusion), while the view tilts towards the northwest. Between guises he shows his true form for eight seconds and doesn’t strike, so hit him freely. In the first four seconds you can’t tell what comes next; in the last four, <span data-han>氵</span>, <span data-han>土</span> or <span data-han>風</span> rises from the ground.</li><li><b>Bring divine weapons</b>: common iron does only a third. The right divine weapon does full damage (Zhulong’s Sea Fire for sea, Thunder of the Nine Gates for land, Feather of the Azure Void for sky); the wrong one only 30%. During his true form the right one does one and a half times, the wrong one 30%, anything else a tenth. One hit from Thunder of the Nine Gates and he can’t drag you for seven seconds.</li>' : '')
        + (b.water ? '<li>It stays in the water but can reach you on a boat, a reef or the shore: Swallowing the Elephant reaches two tiles inland, and its venom carries six tiles. An ark that enters this territory has its max life cut to two-thirds (skiffs are unchanged); you may use at most ' + SNAKE_SHIPS + ' boats in this fight. Blows to a tail do only three-quarters damage, and only a quarter once it is below half life.</li>' : '')
        + '<li>' + (g2 ? 'When your life is down to a sliver it is locked for ' + g2.lock + ' seconds (once per fight); ' + (b.gong ? 'then, by his guise at that moment, the Azure Dragon (sea), the White Tiger (land) or the Vermilion Bird (sky) comes to guard you for ' + g2.guard + ' seconds (if you have learned from that one), though with a guardian beast’s help the fight no longer counts as alone.' : gd ? 'then ' + tn(gn) + ' comes to guard you for ' + g2.guard + ' seconds, though with a guardian beast’s help the fight no longer counts as alone.' : 'only ' + tn(gn) + ' would come to guard you, and you haven’t learned from it yet.') : 'Grandmaster: no life lock and no guardian beast.') + '</li>'
        + (b.gong ? '<li>Slay him for a ' + tf(b, 'trophy') + '; the difficulty, bonus and whether you fought alone all go into your deeds.</li>' : '<li>Slay it for a ' + tf(b, 'trophy') + ' and the ' + (RING[id] ? tn(RING[id][1]) : 'soul ring') + ' (that part of your soul ring lights up); the difficulty, bonus and whether you fought alone all go into your deeds.</li>') + warn + '</ul>');
      this.saveArm = 0; $('bossask-saveas-note').textContent = ''; this.renderSaveAs('bossask-saveas', 'bossask-saveas-note');   // v0.9.41：進去前先存一份（三種難度都有）
      $('bossask').classList.remove('hidden');
    }
    closeBossAsk() { $('bossask').classList.add('hidden'); this.bossAsk = null; this.bossArm = 0; this.paused = false; }
    bossNeedsArm(id) { return this.entryKind(id) !== 'jing'; }   // 沒拿這一隻的經：按兩次「確認」（v0.8.10；v0.8.21 起拿錯經是紅色、沒經是黑色）
    bossYes() {
      const id = this.bossAsk; if (!id) return; const kind = this.entryKind(id);
      if (kind !== 'jing' && !this.bossArm) { this.bossArm = 1; $('bossask-yes').textContent = tr('再按一次確認', 'Press again to confirm'); SFX.fail(); return; }
      this.closeBossAsk(); const p = this.player; p.inBoss[id] = true; p.trialLockT = 0;
      this.startFight(id, kind);
      if (BOSSES[id].gong) { if (kind !== 'jing') this.toast(tr('無經而入', 'Entering without a scroll'), tr('沒拿立極卷就闖不周山：共工的命與傷害 ×' + this.gongK(false).toFixed(2) + '。第四顆珠打上閃著的黑問號；被他擊敗，這顆珠退回小灰點。', 'Storming Buzhou Mountain without the Pillar Scroll: Gonggong’s life and damage ×' + this.gongK(false).toFixed(2) + '. The fourth bead gets a flashing black question mark; if he defeats you, it shrinks back to a small grey dot.'), 10000); return; }   // 共工不加層（v0.9）
      if (kind !== 'jing') {   // 沒拿這一隻的經（v0.8.21）：這一場加一層；斃了才永久留著
        this.courSig = ''; const now = Math.round(this.buffLayers() * BUFF_STEP * 100);
        this.toast(tr(kind === 'wrong' ? '此卷非彼卷' : '無經而入', kind === 'wrong' ? 'The wrong scroll' : 'Entering without a scroll'), tr(BOSSES[id].zone + '與剩下的大魔王都 +' + now + '%（命與傷害，照最初的數值加）。第' + NTH[BEADS.indexOf(id)] + '顆珠打上了黑問號。斃了牠，這一層永久留著、珠打黑叉' + (kind === 'wrong' ? '（手上的' + JING[p.jingFor].scroll + '還在）' : '') + '；死了或認輸，這一層取消。', EN.cap(tn(BOSSES[id].zone)) + ' and the remaining great demons all get +' + now + '% (life and damage, added to the base values). The ' + EN.nth(BEADS.indexOf(id) + 1) + ' bead gets a black question mark. Slay it and this layer stays for good and the bead gets a black cross' + (kind === 'wrong' ? ' (the ' + tn(JING[p.jingFor].scroll) + ' in your hands is kept)' : '') + '; die or yield and this layer is cancelled.'), 10000);
      }
    }
    bossNo() {
      const id = this.bossAsk; if (!id) return; this.closeBossAsk(); const p = this.player, o = p.bossOut;
      p.bossDeclined = p.bossDeclined || {}; p.bossDeclined[id] = this.day();   // 一個遊戲日只問一次（v0.9.8 使用者定）
      if (o) { this.jumpTo(o.x, o.y); this.message(tr('暫且按下，退出地界。今天不再問；要打，暫停面板按「叫陣」。', 'Set aside for now; you leave the territory. You won’t be asked again today; to fight, press “Call out” in the pause panel.')); }
      else { p.inBoss[id] = true; this.message(tr('暫且按下。今天不再問；要打，暫停面板按「叫陣」。', 'Set aside for now. You won’t be asked again today; to fight, press “Call out” in the pause panel.')); }   // 舊存檔讀進來就在地界裡、不知道從哪進來的
    }
    startFight(id, kind) {   // kind（v0.8.21）：jing 拿著牠的經、wrong 拿錯經、none 沒經；penal：這一場加一層（v0.8.22 起拿錯經也斃得了）
      const p = this.player, b = BOSSES[id]; kind = kind || this.entryKind(id); p.fight = { id, solo: true, locked: false, guarded: false, at: U.r4(this.world.time), clock: 1, no: Math.floor(Math.random() * 1e9), jing: kind === 'jing', penal: kind !== 'jing' && id !== '共工', wrong: kind === 'wrong' }; p.lockT = 0; p.guardT = 0;   // 共工不吃這一層，照 gongK（v0.9）   // no：這一場的記號（修蛇：記哪幾艘船用過）
      if (p.sailing) this.fightShip(p.ship);   // 坐著船進來的，這艘算第一艘（v0.8.16）
      this.spawnBoss(p.fight); this.bossSig = null;
      this.toast(tn(b.zone), tr('你走進了' + b.place + '。' + (b.enter || '') + b.line + (b.gong ? '他的命與傷害 ×' + this.gongK(p.fight.jing).toFixed(2) + '。' : this.buffLayers() ? '牠帶著 +' + Math.round(this.buffLayers() * BUFF_STEP * 100) + '% 的加成。' : ''), 'You walk into ' + tn(b.place) + '. ' + ({ '封豨': 'The ground is shaking; deep in the forest something is pawing the earth. ', '修蛇': 'The lake falls suddenly still; a long shadow moves under the water. ', '共工': 'Not a breath of wind in the basin; the ground slowly turns over under your feet. ', '大風': 'The marsh grass bends all one way; a shadow is wheeling in the sky. ' }[b.zone] || '') + b.line.replace(/（《.*》）$/, '') + ' — ' + ({ '封豨': '“He took Fengxi in the Mulberry Forest.”', '修蛇': '“He cut Xiushe apart at Dongting.”', '共工': '“In his fury he butted Buzhou Mountain; the pillar of heaven broke, the cord of the earth snapped.”', '大風': '“He shot down Dafeng with a corded arrow on the marsh of Qingqiu.”' }[b.zone] || '') + ' (Huainanzi) ' + (b.gong ? 'His life and damage ×' + this.gongK(p.fight.jing).toFixed(2) + '.' : this.buffLayers() ? 'It carries a +' + Math.round(this.buffLayers() * BUFF_STEP * 100) + '% bonus.' : '')), 8000); SFX.beast(b.glyph);
    }
    fightHp(f, max) {   // v0.9.34 自查：存檔裡魔王剩的命；原本 U.r4 把不到萬分之一的零頭存成 0、讀回來 f.hp || max 變成滿命
      return f.hp === undefined || f.hp === null ? max : Math.min(max, Math.max(0.0001, f.hp));
    }
    spawnBoss(f) {       // 魔王在窩裡（或讀檔時存著的地方）現身；命上限照加成算
      const z = this.bossZone(f.id), E = this.ents, glyph = BOSSES[f.id].glyph, max = U.r4(this.bigHp(DB[glyph].hp) * this.buffK());   // v0.8.10：照難度加、四捨五入到百，再乘加成
      if (BOSSES[f.id].sky) {   // 大風（v0.8.25）：在青丘島心的天上（或讀檔時存著的地方）；命上限再照陸海比打折
        const ok = (x, y) => E.canStand(glyph, x, y, true) && !(x === this.player.x && y === this.player.y), mw = U.r4(max * this.windK());
        const at = (f.x !== undefined && ok(f.x, f.y)) ? [f.x, f.y] : this.nearestTile(z.x, z.y, ok, 30) || [z.x, z.y];
        return E.add(glyph, at[0], at[1], Object.assign(E.windFresh(), { hp: this.fightHp(f, mw), max: mw, den: { x: z.x, y: z.y } }));
      }
      if (BOSSES[f.id].gong) {   // 共工（v0.9）：在不周山的盆地裡（或讀檔時存著的地方）現身；命上限照 gongK 加
        const mg = U.r4(this.bigHp(DB[glyph].hp) * this.bossK({ type: '共工' })), fresh = E.gongFresh(f.mode), probe = Object.assign({ type: '共工', den: { x: z.x, y: z.y } }, fresh);
        if (f.modeT > 0) fresh.modeT = f.modeT;   // v0.9.14：換模式的倒數也存著，讀檔不重抽（不然重新載入就能把他留在順手的模式）
        const ok = (x, y) => E.gongFits(probe, x, y, fresh.mode) && !(x === this.player.x && y === this.player.y);
        const at = (f.x !== undefined && ok(f.x, f.y)) ? [f.x, f.y] : this.nearestTile(z.x, z.y, ok, 40) || [z.x, z.y];
        return E.add(glyph, at[0], at[1], Object.assign(fresh, { hp: this.fightHp(f, mg), max: mg, den: { x: z.x, y: z.y } }));
      }
      if (BOSSES[f.id].water) {   // 修蛇（v0.8.16）：在洞庭的湖心（或讀檔時存著的地方）浮上來
        const ok = (x, y) => E.canStand(glyph, x, y, true) && !E.at(x, y) && !(x === this.player.x && y === this.player.y);
        const at = (f.x !== undefined && ok(f.x, f.y)) ? [f.x, f.y] : this.nearestTile(z.x, z.y, ok, 40) || [z.x, z.y];
        return E.add(glyph, at[0], at[1], Object.assign(E.snakeFresh(), { hp: this.fightHp(f, max), max, den: { x: z.x, y: z.y } }));
      }
      const at = [[f.x, f.y], [z.x - 1, z.y - 1]].find(([x, y]) => x !== undefined && E.hogFits({ type: glyph }, x, y)) || (() => { for (let r = 1; r < 20; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (E.hogFits({ type: glyph }, z.x + dx, z.y + dy)) return [z.x + dx, z.y + dy]; return [z.x, z.y]; })();
      return E.add(glyph, at[0], at[1], { hp: this.fightHp(f, max), max, state: 'chase', chargeCD: 3, quakeCD: 6, eatCD: 10, callCD: 0, moveT: 1 });
    }
    bossHit(e, dmg, kind, move, quiet) {   // 魔王打到人：護駕中打不到、鎖血中打不到；會打死人的那一下，初履人間改成鎖血。quiet：每息掉一點的（v0.9 共工的淖與焦），不出聲不晃、不磨衣甲
      const p = this.player, shade = e && e.shade, f = shade ? null : p.fight, name = shade || BOSSES[f ? f.id : '封豨'].zone; if (p.dead) return 0;
      if (shade) dmg = U.r4(dmg * this.shadeK(e));   // 玄武的墨影（v0.8.8）：傷人照真身打折（v0.8.10 起六成、九成），不吃大魔王的加成、吃黑叉的加成（v0.8.21）；打不死人（hurt() 裡）
      else dmg = U.r4(dmg * this.bossK(e));       // 沒取經闖地界的加成（v0.8.9）；大風再照陸海比（v0.8.25）；共工照 gongK（v0.9）
      const bd = e && Object.values(BOSSES).find(o => o.glyph === e.type), noPlat = !!(bd && bd.noPlatform);   // 封豨拱得動台（v0.8.9 使用者定：台不管用；墨影也一樣）
      if (f && p.guardT > 0) { if (quiet) return 0; this.fx.push({ type: 'float', x: p.x, y: p.y, text: '擋', color: G.INK.azure, t: 0, dur: 0.6 }); this.message(tr(f.guardBy + '擋下了' + name + '的' + move + '。', EN.cap(tn(f.guardBy)) + ' blocked ' + tn(name) + '’s ' + tn(move) + '.')); return 0; }
      if (f && p.lockT > 0) return 0;
      if (p.trialLockT > 0) return 0;
      const d = U.r4(dmg * this.kindMult(kind, noPlat));
      if (d <= 0) { if (quiet) return 0; this.message(tr(name + move + '，地跟著抖——你站在' + (p.sailing ? '船' : this.world.get(p.x, p.y)) + '上，震不上來。', EN.cap(tn(name)) + ': ' + tn(move) + ' — the ground shakes, but you’re standing on ' + (p.sailing ? 'a boat' : EN.a(tnT(this.world.get(p.x, p.y)))) + ' and the quake can’t reach you.')); return 0; }
      const g2 = GUARD[this.tier()];
      if (f && g2 && !f.locked && !this.test && p.hp - d < 1) {   // 測試格（v0.9.34）：命不會掉，不鎖血、不叫護駕（原本一下打得夠重就把這一場記成護駕）
        p.hp = 1; p.lastHit = { kind, by: name, big: true, t: this.world.time }; f.locked = true; p.lockT = g2.lock; p.hurtT = 6; this.renderer.shake = 0.8; SFX.beast(e.type);
        const gd = this.guardOf(f.id);
        this.toast(tr('命懸一線', 'Hanging by a thread'), tr(name + move + '，命只剩一點——鎖住了 ' + g2.lock + ' 息，這段時間牠打不到你。' + (gd ? '鎖完' + gd[1] + '來護駕。' : '只有' + GUARD_NAMES[this.guardKey(f.id)][0] + '會來護駕，你還沒求教過牠；鎖完就靠自己了。'), EN.cap(tn(name)) + ': ' + tn(move) + '. You’re down to your last sliver of life — locked for ' + g2.lock + ' seconds, and it can’t hit you meanwhile.' + (gd ? ' Then ' + tn(gd[1]) + ' comes to guard you.' : ' Only ' + tn(GUARD_NAMES[this.guardKey(f.id)][0]) + ' would come to your aid, and you haven’t asked to learn from it yet; after the lock you’re on your own.')), 6000);
        return d;
      }
      if (quiet) { const dq = this.hurt(dmg, kind, { name, big: true, noPlat }); p.hurtT = Math.max(p.hurtT || 0, 2); return dq; }
      const dd = this.hurt(dmg, kind, { name, big: true, noPlat }); p.hurtT = 6; this.renderer.shake = kind === '震' ? 0.7 : 0.5; SFX.beast(e.type); this.armorHit();
      this.message(tr(name + move + '（' + kind + '）！命 −', EN.cap(tn(name)) + ': ' + tn(move) + ' (' + ({ '力': 'force', '震': 'quake', '窒': 'choke', '心': 'dread', '溺': 'drowning', '灼': 'burn' }[kind] || kind) + ')! Life −') + this.shown('hurt', dd) + tr('。', '.', '。'));
      return dd;
    }
    callGuard() {        // 鎖完血：同一屬性、求教過的神獸來擋（v0.8.9：封豨只有白虎）
      const p = this.player, f = p.fight, g2 = GUARD[this.tier()]; if (!f || !g2 || f.guarded) return;
      const gd = this.guardOf(f.id); if (!gd) { this.message(tr('鎖住的那一刻過去了。' + GUARD_NAMES[this.guardKey(f.id)][0] + '沒來——小心。', 'The lock has worn off. ' + EN.cap(tn(GUARD_NAMES[this.guardKey(f.id)][0])) + ' didn’t come — careful.')); return; }
      f.guarded = true; f.solo = false; f.guardBy = gd[1]; p.guardT = g2.guard;
      this.toast(tr(gd[1] + '護駕', EN.cap(tn(gd[1])) + ' stands guard'), tr(gd[1] + '擋在你前面 ' + g2.guard + ' 息：' + BOSSES[f.id].zone + '打不到你，命每息回 ' + GUARD_REGEN + '。靠了神獸，這一場就不算獨力。', EN.cap(tn(gd[1])) + ' shields you for ' + g2.guard + ' seconds: ' + tn(BOSSES[f.id].zone) + ' can’t touch you, and you regain ' + GUARD_REGEN + ' life per second. With a guardian beast’s help, this fight no longer counts as alone.'), 8000); SFX.learn();
    }
    endFight() { const p = this.player, e = this.bossEnt(); if (e) this.ents.remove(e); p.fight = null; p.lockT = 0; p.guardT = 0; this.bossSig = null; this.fleeArm = 0; this.bossAfflictOff(); }
    bossAfflictOff() {   // v0.9.62：戰事一了（斃了、認輸、逾時、死了），魔王給的窒與毒跟著解掉（原本認輸送出地界後還會「傷重而亡（共工）」，膽氣又照魔王手上死的算）
      const p = this.player;
      if (p.chokeBy && p.chokeBy.big && !p.chokeBy.shade) { p.chokeT = 0; p.chokePer = 0; p.chokeBy = null; }
      if (p.poisonBy && !p.poisonBy.shade) { p.poisonT = 0; p.poisonPer = 0; p.poisonBy = null; }
    }
    pursuit() {   // 這一刻追著你的（v0.9.63）：大魔王、影子、魄、寵物不算
      const p = this.player, now = this.world.time, out = [];
      if (p.dead) return undefined;
      for (const e of this.ents.list) {
        if (!e || e.tame || e.shade || !(e.hp > 0) || e.type === '魄' || e.type === '蜃') continue;
        const d = U.cheb(e.x, e.y, p.x, p.y);
        if (CHASE_MINI.indexOf(e.type) >= 0) { if (d <= MINI_BAR_R) out.push(e.type); continue; }
        if (d <= CHASE_R && e.chaseAt !== undefined && now - e.chaseAt <= CHASE_KEEP && (this.ents.isHostile(e) || e.provoked > 0)) out.push(e.type);
      }
      return out.length ? out : undefined;
    }
    craftLogKeep() { const p = this.player, now = this.world.time, o = {}; let n = 0; for (const k in p.craftLog || {}) { const e = p.craftLog[k]; if (e && now - e.t <= 60) { o[k] = e; n++; } } return n ? o : undefined; }   // 製作的愜意遞減：一分鐘內的才存（v0.9.62）
    surrender(why) {     // 時限到了也走這裡（v0.8.10，why 寫原因）。認輸（v0.8.9 使用者定；v0.8.13 改成膽氣減三成、神兵耐久掉當下的兩成）：這一輪沒取經的加成與指定一併取消，可以回玄武那邊補取經；送回地界外
      const p = this.player, f = p.fight; if (!f) return;
      const id = f.id, b = BOSSES[id] || { zone: id, place: '' }, c0 = p.cour; this.endFight();
      this.ents.list = this.ents.list.filter(o => !(o.type === '豬' && o.callBy));
      const calm = this.diff.noBossT;   // 逍遙認輸不罰（v0.9.65 使用者定）
      if (!this.test && !calm) p.cour = U.r4(p.cour * SURRENDER_KEEP); this.courSig = '';   // 測試格：膽氣不減、神兵不掉耐久
      let worn = 0; if (!this.test && !calm) for (const s of p.tools.concat(p.bag)) if (s && GODS.indexOf(s.n) >= 0 && s.dur !== undefined) { s.dur = Math.max(1, U.r4(s.dur * (1 - GOD_WEAR))); worn++; }   // v0.8.13：掉的是當下耐久的兩成（原本是上限的兩成）
      const cancel = this.cancelRound(f);
      const o = p.bossOut, zz = BOSSES[id] && this.bossZone(id), inGround = zz && Math.hypot(p.x - zz.x, p.y - zz.y) <= BOSSES[id].r + BOSS_EXIT; let moved = false;
      // 還在地界裡、跟進來時一樣（都在船上或都在陸上），才送回地界外最後一格
      if (o && inGround && !!o.sail === !!p.sailing && !p.swimming) { this.jumpTo(o.x, o.y); moved = true; }
      if (f) p.inBoss[id] = moved ? false : true;
      this.toast(tr(why ? '逾時判負' : '認輸', why ? 'Out of time — defeated' : 'Yielded'), tr((why ? why + '，照認輸罰：' : '') + (this.test ? '測試格，膽氣不減' : calm ? '逍遙，不罰' : '膽氣減三成（' + fmt(c0) + ' → ' + fmt(p.cour) + '）') + (worn ? '，神兵耐久各掉當下的兩成' : '') + '。' + (f ? b.zone + '回' + b.place + '，養回滿命。' : '') + cancel + (moved ? '你退回了地界外。' : ''), EN.cap((why ? why + ', so it counts as yielding: ' : '') + (this.test ? 'test slot, courage unchanged' : calm ? 'Carefree, no penalty' : 'courage −30% (' + fmt(c0) + ' → ' + fmt(p.cour) + ')') + (worn ? '; divine arms each lose 20% of their current durability' : '') + '. ' + (f ? EN.cap(tn(b.zone)) + ' returns to ' + tn(b.place) + ' and heals to full. ' : '') + cancel + (moved ? ' You fall back outside the territory.' : ''))), 10000); SFX.fail();
      this.buildBag(); if (this.userPaused) this.togglePause();
    }
    cancelRound(f) {     // 這一場沒拿牠的經加的那一層取消（認輸、死、時限到；v0.8.13 起死了也取消）；珠回到原樣；回傳要說的那句
      if (!f) return ''; this.courSig = '';
      if (BOSSES[f.id] && BOSSES[f.id].gong) { this.player.gongLost = f.jing ? 'jing' : 'none'; return f.jing ? tr('立極卷還在，第四顆珠還是紅問號。', 'You still hold the Pillar Scroll, and the fourth bead keeps its red question mark.') : tr('第四顆珠退回小灰點。', 'The fourth bead shrinks back to a small grey dot.'); }   // 被共工擊敗（v0.8.23 使用者定，v0.9 接上）
      if (f.jing) return tr('手上的' + JING[f.id].scroll + '還在，那顆珠回到紅圈。', 'The ' + tn(JING[f.id].scroll) + ' is still in your hands, and its bead returns to a red ring.');
      return tr('這一場沒拿經加的那一層取消了，珠上的黑問號也抹掉了；回玄武那邊補取經吧。', 'The bonus layer added for going in without the scroll is cancelled, and the black question mark on the bead is wiped away. Go back to the Black Tortoise and win the scroll first.');
    }
    fleeButton() {       // 暫停面板的「認輸」：按兩次
      const p = this.player; if (!p.fight) return;
      if (!this.fleeArm || performance.now() - this.fleeArm > 3000) { this.fleeArm = performance.now(); $('pause-flee').textContent = tr('再按一次認輸（' + (this.diff.noBossT ? '逍遙不罰' : '膽氣減三成、神兵耐久掉兩成') + '）', 'Press again to yield (' + (this.diff.noBossT ? 'no penalty on Carefree' : 'courage −30%, divine weapons lose 20% durability') + ')'); return; }
      this.fleeArm = 0; this.surrender();
    }
    bossDown(e) {        // 斃了大魔王：記下、膽氣、獨力的記成就、戰利品
      const p = this.player, f = p.fight || { id: '封豨', solo: true }, b = BOSSES[f.id];
      if (b.gong) { this.gongDown(e, f); return; }
      this.bossZero = { name: b.zone, max: e.max || DB[e.type].hp, until: performance.now() + ZERO_MS };   // 命條歸零停五秒（v0.8.20；v0.8.21 使用者定五秒）
      this.ents.remove(e); this.stats.kills++;
      let jingText = '';   // v0.8.21：拿著牠的經斃了是朱紅實心；沒拿牠的經斃了打黑叉，這一層永久留著、往後玄武的影子跟著加（v0.8.33：玄武偶就是影子）
      if (f.jing) { const sc = (p.scrolls || []).filter(x => x.id === f.id).pop(); if (sc) sc.dust = this.day(); jingText = tr(JING[f.id].scroll + '用上了，化作塵埃；那顆珠點成朱紅。', 'The ' + tn(JING[f.id].scroll) + ' has served its purpose and turned to dust; the bead turns vermilion.'); p.jingFor = null; }   // v0.8.22 使用者定：拿著經斃了那一隻，經化作塵埃
      else { p.bossBuff = (p.bossBuff || 0) + 1; p.puppet = (p.puppet || 0) + 1; jingText = tr('沒拿' + JING[f.id].scroll + '就斃了：那顆珠打上黑叉，剩下的大魔王永久 +' + Math.round(p.bossBuff * BUFF_STEP * 100) + '%；往後玄武的試煉，影子 +' + Math.round((this.missCount() + 1) * TRIAL_STEP * 100) + '%。' + (p.jingFor && JING[p.jingFor] ? '手上的' + JING[p.jingFor].scroll + '還在。' : ''), 'Slain without the ' + tn(JING[f.id].scroll) + ': the bead gets a black cross, and the remaining great demons are +' + Math.round(p.bossBuff * BUFF_STEP * 100) + '% for good; from now on the Black Tortoise’s shadows are +' + Math.round((this.missCount() + 1) * TRIAL_STEP * 100) + '%.' + (p.jingFor && JING[p.jingFor] ? ' The ' + tn(JING[p.jingFor].scroll) + ' in your hands is kept.' : '')); }
      f.penal = false; const layers = this.buffLayers();   // 斃的時候這一隻帶著幾層（沒經的那一層已併進 p.bossBuff）
      p.bosses = p.bosses || {}; p.bosses[f.id] = { diff: this.diff.key, solo: !!f.solo, day: this.day(), buff: layers, step: BUFF_STEP, jing: !!f.jing };
      p.codex = p.codex || {}; p.codex[f.id] = (p.codex[f.id] || 0) + 1;
      p.trophies = p.trophies || {}; p.trophies[f.id] = { n: b.trophy, day: this.day() };   // 戰利品（v0.8.9）：不佔囊，帶給玄武看
      const meat = b.meat || ['肉', 8], got = this.addCourage(b.cour * (this.isNight() ? KILL_NIGHT : KILL_DAY), 'kill'), meatAt = this.giveNear(meat[0], meat[1]);
      const buffText = layers ? ' · 大魔王 +' + Math.round(layers * BUFF_STEP * 100) + '%' : '', ring = RING[f.id];
      p.feats = p.feats || []; p.feats.push({ id: f.id, text: b.feat + ' · ' + this.diff.name + ' · ' + (f.solo ? '獨力' : (f.guardBy || '神獸') + '護駕') + buffText + (f.jing ? '' : ' · 無經'), day: this.day() });   // v0.8.21 使用者定：每一回斃了都記，寫難度與加成
      const solos = Object.values(p.bosses).filter(x => x.solo).length;
      this.ents.list = this.ents.list.filter(o => !(o.type === '豬' && o.callBy));
      p.fight = null; p.lockT = 0; p.guardT = 0; this.bossSig = null; this.courSig = '';
      this.toast(tn(b.feat), tr(b.line + '膽氣 +', b.line.replace(/（《.*》）$/, '') + ' — ' + ({ '封豨': '“He took Fengxi in the Mulberry Forest.”', '修蛇': '“He cut Xiushe apart at Dongting.”', '大風': '“He shot down Dafeng with a corded arrow on the marsh of Qingqiu.”' }[b.zone] || '') + ' (Huainanzi) Courage +') + fmt(this.shown('cour', got)) + tr('，得' + meat[0] + (meat[1] === 8 ? '八' : ' ×' + meat[1]) + (meatAt ? '（囊滿了，用小囊包著擱在' + meatAt.where + '）' : '') + '，還有一' + b.trophyUnit + '<b>' + b.trophy + '</b>（不佔囊，帶去給玄武看）。' + (ring ? '魂環的' + ring[1] + '亮了起來。' : '') + (f.solo ? '獨力斃之，記一筆戰績（' + this.diff.name + buffText + '）。自傲是有代價的：獨力斃的大魔王越多，將來的共工越強（現在 +' + SOLO_BUFF[Math.min(3, solos)] + '%）。' : f.guardBy + '護駕過，這一場不算獨力（照樣記進戰績：' + this.diff.name + buffText + '）。') + (jingText ? '<br>' + jingText : ''), '; you get ' + meat[1] + ' ' + tn(meat[0]) + (meatAt ? ' (your bag was full, so it was wrapped in a small bag and left ' + ({ '床邊': 'by your bed', '出生的地方附近': 'near where you started', '腳邊': 'at your feet', '最近的空地上': 'on the nearest open ground' }[meatAt.where] || meatAt.where) + ')' : '') + ', plus <b>' + ({ '豨牙': 'a Fengxi tusk', '修蛇骨': 'a Xiushe vertebra', '風羽': 'a Dafeng plume' }[b.trophy] || tn(b.trophy)) + '</b> (takes no bag space; show it to the Black Tortoise).' + (ring ? ' The ' + tn(ring[1]) + ' in your soul ring lights up.' : '') + (f.solo ? ' Slain alone: a deed is recorded (' + tn(this.diff.name) + (layers ? ' · great demons +' + Math.round(layers * BUFF_STEP * 100) + '%' : '') + '). Pride has its price: the more great demons you slay alone, the stronger Gonggong will be (now +' + SOLO_BUFF[Math.min(3, solos)] + '%).' : ' ' + EN.cap(tn(f.guardBy)) + ' came to your aid, so this fight doesn’t count as alone (still recorded in your deeds: ' + tn(this.diff.name) + (layers ? ' · great demons +' + Math.round(layers * BUFF_STEP * 100) + '%' : '') + ').') + (jingText ? '<br>' + jingText : '')), 16000);
      SFX.learn(); this.renderer.shake = 0.6; this.save();
    }
    gongDown(e, f) {     // 斃了共工（v0.9）：立四極——記下、膽氣、朱髮、成就；全程宗師、一顆十字星都不拿、三隻都沒拿經就斃、沒披玄甲、也沒拿立極卷，就是「服了？服了！」
      const p = this.player, b = BOSSES['共工'], k = this.gongK(!!f.jing), pct = Math.round((k - 1) * 100);
      this.bossZero = { name: b.zone, max: e.max || DB[e.type].hp, until: performance.now() + ZERO_MS };
      this.ents.remove(e); this.stats.kills++; this.mud = new Map(); this.burns = [];
      const three = Object.keys(RING), bs = p.bosses = p.bosses || {}, stars = ['azure', 'bai', 'zhu'].filter(x => p[x]).length;
      const fu = !!p.hardOnly && !stars && three.every(id => bs[id] && bs[id].jing === false) && !this.xuanLayers() && !f.jing && p.jingFor !== '共工' && p.gongLost !== 'jing' && (p.mealN || 0) <= MEAL_FU_CAP;
      if (f.jing) { const sc = (p.scrolls || []).filter(x => x.id === '共工').pop(); if (sc) sc.dust = this.day(); p.jingFor = null; }
      bs['共工'] = { diff: this.diff.key, solo: !!f.solo, day: this.day(), k, jing: !!f.jing };
      p.codex = p.codex || {}; p.codex['共工'] = (p.codex['共工'] || 0) + 1;
      p.trophies = p.trophies || {}; p.trophies['共工'] = { n: b.trophy, day: this.day() };
      const got = this.addCourage(b.cour * (this.isNight() ? KILL_NIGHT : KILL_DAY), 'kill');
      p.feats = p.feats || []; p.feats.push({ id: '共工', text: b.feat + ' · ' + this.diff.name + ' · 共工 +' + pct + '% · ' + (f.solo ? '獨力' : (f.guardBy || '神獸') + '護駕') + (f.jing ? '' : ' · 無經'), day: this.day() });   // 設計稿〈三〉：成就寫明難度與這個百分比
      if (fu) { p.gold = true; p.feats.push({ id: '服了', text: '服了？服了！ · 從頭到尾宗師、誰也不靠', day: this.day(), gold: true }); }
      p.fight = null; p.lockT = 0; p.guardT = 0; this.bossSig = null; this.courSig = ''; p.gongLost = undefined;
      const pav = this.placePavilion(true);   // 還願（v0.9.10）：亭一定立起來
      this.grantKey();   // 下一章的鑰（v0.9.11）
      this.placePillarStele();   // 天柱下的碑（v0.9.13）
      this.toast(tn(b.feat), tr(b.line + '共工倒在不周山的盆地裡，地慢慢平了下來。膽氣 +', b.line.replace(/（《.*》）$/, '') + ' — “In his fury he butted Buzhou Mountain; the pillar of heaven broke, the cord of the earth snapped.” (Huainanzi) Gonggong falls in the basin of Buzhou Mountain, and the ground slowly settles. Courage +') + fmt(this.shown('cour', got)) + tr('，還有一' + b.trophyUnit + '<b>' + b.trophy + '</b>（不佔囊）。記一筆戰績：' + this.diff.name + ' · 共工 +' + pct + '%' + (f.solo ? ' · 獨力' : ' · ' + f.guardBy + '護駕') + '。<br>' + (pav ? '回你被寫出來的地方，到惜字亭' + (p.wish ? '還願。' : '去——你沒許過願，補許一個，當下就還。') : '') + '<br>' + this.keyText() + (fu ? '<br><b>服了？服了！</b>——從頭到尾都選宗師，誰也不靠。你身上的「人」，從此是金色的。' : ''), ', plus <b>a lock of vermilion hair</b> (takes no bag space). A deed is recorded: ' + tn(this.diff.name) + ' · Gonggong +' + pct + '%' + (f.solo ? ' · alone' : ' · aided by ' + tn(f.guardBy)) + '.<br>' + (pav ? 'Go back to the place where you were written, to the Pavilion of Cherished Words' + (p.wish ? ', and fulfil your vow.' : ' — you never made a vow; make one there and it is fulfilled at once.') : '') + '<br>' + this.keyText() + (fu ? '<br><b>Convinced? Convinced!</b> — Grandmaster from start to finish, relying on no one. The <span data-han>人</span> that is you is golden from now on.' : '')), 20000);
      SFX.learn(); this.renderer.shake = 1; this.save();
    }
    hogWind(e) { this.fx.push({ type: 'write', x: e.x + 0.5, y: e.y + 1.2, ch: '塵', color: G.INK.brown, t: 0, dur: 0.9 }); }
    hogQuake(e) { SFX.ram(); this.renderer.shake = 0.4; this.fx.push({ type: 'write', x: e.x + 0.5, y: e.y + 0.5, ch: '塵', color: G.INK.brown, t: 0, dur: 1 }); }
    hogEat(e, ok) {
      if (ok === null) { this.fx.push({ type: 'float', x: e.x + 0.5, y: e.y, text: tr('荐食', tn('荐食')), color: G.INK.plant, t: 0, dur: 1.4 }); this.message(tr(this.beastName(e) + '去啃樹回命（荐食）——趁牠吃的時候打，就吃不成。', EN.cap(tn(this.beastName(e))) + ' goes to gnaw a tree to regain life (Gorging) — hit it while it eats and it won’t get to finish.')); }
      else if (ok) this.message(tr(this.beastName(e) + '啃光了一棵樹，命回了一截。', EN.cap(tn(this.beastName(e))) + ' stripped a tree bare and recovered some life.'));
      else this.message(tr('打斷了！' + this.beastName(e) + '沒吃成。', 'Interrupted! ' + EN.cap(tn(this.beastName(e))) + ' didn’t get to eat.'));
    }
    hogCall(e, n) { SFX.beast('豬'); this.message(tr(this.beastName(e) + '一聲吼，' + (e.shade ? '墨裡又聚出 ' + n + ' 頭豕影' : '林子裡衝出 ' + n + ' 頭野豬') + '（群豕）。', EN.cap(tn(this.beastName(e))) + ' roars, and ' + (e.shade ? EN.pl(n, 'swine shadow') + (n === 1 ? ' gathers' : ' gather') + ' out of the ink' : EN.pl(n, 'wild boar') + (n === 1 ? ' charges' : ' charge') + ' out of the woods') + ' (Swine Horde).')); }
    // ---------- 修蛇的招式（v0.8.16）：實體在 entities.js 的 snakeAct()／snakeTimers()，打到人、船在這裡結算 ----------
    coiled() { return this.ents.list.some(o => o.type === '修蛇' && o.state === 'coil'); }
    bossBlocked(e) { const p = this.player; return p.trialLockT > 0 || (!e.shade && p.fight && (p.guardT > 0 || p.lockT > 0)); }   // 護駕、鎖血、玄武鎖命時打不到
    bossShip(e, dmg, move) {   // 魔王打到船：照難度與加成（墨影照它的成數）；護駕、鎖血時打不到
      const p = this.player, s = p.ship; if (!p.sailing || !s) return 0;
      const name = this.beastName(e); if (this.bossBlocked(e)) { this.fx.push({ type: 'float', x: p.x, y: p.y, text: '擋', color: G.INK.azure, t: 0, dur: 0.6 }); return 0; }
      const d = U.r4(dmg * this.bossK(e) * this.diff.taken); this.shipLoss(s, d); this.renderer.shake = 0.6; SFX.beast(e.type);
      this.fx.push({ type: 'float', x: p.x, y: p.y, text: (EN.on ? 'boat −' : '船 −') + this.shown('ship', d), color: G.INK.red, t: 0, dur: 0.9 });
      if (s.hp <= 0) { this.message(tr(name + move + '，船碎了！', EN.cap(tn(name)) + ': ' + tn(move) + ' — the boat is smashed!')); this.wreck(); return d; }
      this.message(tr(name + move + '！' + s.kind + '的命 ' + Math.round(s.hp) + '/' + Math.round(this.shipMax(s)) + '。', EN.cap(tn(name)) + ': ' + tn(move) + '! The ' + tn(s.kind) + '’s hull: ' + Math.round(s.hp) + '/' + Math.round(this.shipMax(s)) + '.')); return d;
    }
    snakeDive(e) { this.fx.push({ type: 'write', x: e.x, y: e.y, ch: '潛', color: G.INK.water, t: 0, dur: 0.8 }); this.message(tr(this.beastName(e) + '沉下去了（潛蹤）——盯著水面，冒泡的地方牠要上來。', EN.cap(tn(this.beastName(e))) + ' has sunk out of sight (Lurking) — watch the water; where it bubbles, it will come up.')); }
    snakeSurface(e, b) {   // 浮上來：船身在一格內就撞船；人在一格內就撞人
      const p = this.player, SN = Entities.SNAKE; this.fx.push({ type: 'write', x: e.x, y: e.y, ch: '浪', color: G.INK.water, t: 0, dur: 0.6 }); this.renderer.shake = Math.max(this.renderer.shake, 0.3);
      if (p.sailing && this.ents.snakeReach(e, this, p) <= 1) this.bossShip(e, SN.ram, '從水底撞上來');
      else if (U.cheb(e.x, e.y, p.x, p.y) <= 1) this.bossHit(e, SN.bite, '力', '從水底撞上來');
      else this.message(tr(this.beastName(e) + '浮上來了。', EN.cap(tn(this.beastName(e))) + ' has surfaced.'));
    }
    snakeCoilStart(e) { this.renderer.shake = 0.5; SFX.beast('修蛇'); this.toast(tr('長蛇纏舟', 'Serpent Coils the Boat'), tr(this.beastName(e) + '纏住了船：四息動不了，每息掉八。頭露在外面——打頭多吃五成。', EN.cap(tn(this.beastName(e))) + ' has coiled around the boat: the boat can’t move for 4 seconds and takes 8 damage per second. Its head is exposed — strikes to the head do 50% more.'), 5000); }
    snakeCoilTick(e) { this.bossShip(e, Entities.SNAKE.coilDmg, '絞緊了船身'); }
    snakeCoilEnd(e) { if (this.player.sailing) this.message(tr(this.beastName(e) + '鬆開了船。', EN.cap(tn(this.beastName(e))) + ' lets go of the boat.')); }
    snakeGapeWind(e) { SFX.beast('修蛇'); this.message(tr(this.beastName(e) + '把頭抬起來了（吞象）——面前那條紅線，一息半後咬下去，快讓開！', EN.cap(tn(this.beastName(e))) + ' rears its head (Swallowing the Elephant) — in a second and a half it bites down along that red line in front of it. Get out of the way!')); }
    snakeGape(e, cells) {
      const p = this.player; this.fx.push({ type: 'write', x: e.x + (e.gdx || 0) * 2, y: e.y + (e.gdy || 0) * 2, ch: '吞', color: G.INK.red, t: 0, dur: 0.7 });
      if (cells.some(([x, y]) => x === p.x && y === p.y)) this.bossHit(e, Entities.SNAKE.gape, '溺', '吞象'); else this.message(tr('吞象落空，' + this.beastName(e) + '咬了一口水。', 'Swallowing the Elephant misses; ' + tn(this.beastName(e)) + ' gets a mouthful of water.'));
    }
    snakeSpitOut(e) { this.message(tr(this.beastName(e) + '吐了一口毒涎——落點那一圈三格，快離開！', EN.cap(tn(this.beastName(e))) + ' spits a gob of venom — get out of the 3-tile circle where it lands!')); }
    snakeSpit(e, s) {      // 毒涎落地：一圈三格內中毒，照蛇毒（每息一點五、九息）；算魔王的傷
      const p = this.player, SN = Entities.SNAKE; this.fx.push({ type: 'write', x: s.x, y: s.y, ch: '涎', color: G.INK.plant, t: 0, dur: 0.8 });
      if (U.cheb(p.x, p.y, s.x, s.y) > 1) return;
      if (this.bossBlocked(e) || this.ironFull()) { this.message(tr('毒涎濺在' + (this.ironFull() ? '鐵甲上，毒進不去。' : '身邊，沒沾上。'), 'The venom splashes ' + (this.ironFull() ? 'onto your iron armour and can’t get through.' : 'beside you and misses.'))); return; }
      const per = U.r4(SN.spitPer * this.bossK(e)); this.poison(per, SN.spitT, { name: this.beastName(e), big: !e.shade, shade: !!e.shade }); p.hurtT = 6;   // 蛇影的毒涎（v0.9.34）：不算死在大魔王手上、試煉一散就解
      this.message(tr('中了' + this.beastName(e) + '的毒涎：中毒 ' + SN.spitT + ' 息，共 −', 'Hit by ' + tn(this.beastName(e)) + '’s venom: poisoned for ' + SN.spitT + ' seconds, −') + this.shown('poison', per * SN.spitT) + tr('。藥可解。', ' in all. Medicine cures it.'));
    }
    bossPoison(d) {        // 魔王的毒（v0.8.16 毒涎）每一下：鎖血、護駕、試煉照樣管；死了算死在魔王手上
      const p = this.player, f = p.fight, g2 = GUARD[this.tier()], by = p.poisonBy;
      if (this.test || p.trialLockT > 0 || (f && (p.lockT > 0 || p.guardT > 0))) return;
      if (p.trial && p.hp - d < 1) { this.trialSave(); return; }
      if (f && g2 && !f.locked && p.hp - d < 1) { p.hp = 1; f.locked = true; p.lockT = g2.lock; p.poisonT = 0; p.poisonPer = 0; p.poisonBy = null; this.toast(tr('命懸一線', 'Hanging by a thread'), tr('毒發，命只剩一點——鎖住了 ' + g2.lock + ' 息，毒也解了。', 'The poison takes hold and you’re down to your last sliver of life — locked for ' + g2.lock + ' seconds, and the poison is cured.'), 6000); return; }
      p.hp = Math.max(0, U.r4(p.hp - d)); p.lastHit = { kind: '毒', by: by.name, big: true, t: this.world.time };
    }
    // ---------- 大風的招式（v0.8.25）：實體在 entities.js 的 windAct()／windTimers()，打到人、船、屋子在這裡結算 ----------
    roofedNow() { const p = this.player; return !!DB[this.world.get(p.x, p.y)].shelter || this.indoors(); }   // 頭上有屋頂（地標屋舍或磚圍得住）
    windDive(e) { SFX.beast('大風'); this.message(tr(this.beastName(e) + '收起翅膀撲下來了——貼到你身邊那一下，是近身打牠的時候。', EN.cap(tn(this.beastName(e))) + ' folds its wings and dives — the moment it’s beside you is your chance to strike it up close.')); }
    windRoofed(e) { this.message(tr('你躲在屋裡，' + this.beastName(e) + '撲不下來，在屋頂上打轉——牠要吹屋子了（摧屋拔木）。', 'You’re hiding indoors; ' + tn(this.beastName(e)) + ' can’t dive at you and circles over the roof — it’s going to blow the house apart (Tearing Roofs, Uprooting Trees).')); }
    windFree(e) { this.message(tr(this.beastName(e) + '掙開了矰上的絲，又飛回天上。', EN.cap(tn(this.beastName(e))) + ' breaks free of the cord on the arrow and flies back into the sky.')); }
    windClaw(e) {        // 入木三分：一抓一分。一分鎖喉（窒）、二分再加懼、三分深懼；十四息不再抓就從頭算
      const W = Entities.WIND, p = this.player; e.claws = Math.min(3, (e.claws || 0) + 1); e.clawT = W.clawKeep;
      const d = this.bossHit(e, W.claw, '力', '撲下來一抓'); if (!d || p.dead) return;
      const n = e.claws, ch = this.bossChoke(e, W.choke, W.chokePer);
      if (n >= 2 && !this.test) p.fearT = Math.max(p.fearT || 0, W.fear[n - 1]);
      this.fx.push({ type: 'float', x: p.x, y: p.y - 0.7, text: tr('入木' + NTH[n - 1] + '分', 'claw ×' + n), color: G.INK.red, t: 0, dur: 1.3 });
      this.message(tr('入木' + NTH[n - 1] + '分：' + (ch ? '鎖喉（窒），' + W.choke + ' 息內力與愜意一直掉、力光了掉命，吃不下也睡不著' : '爪子擦過喉頭') + (n === 2 ? '；心裡一慌（懼）' : n === 3 ? '；深懼，好一陣出不了手' : '') + '。', 'The claws sink ' + ['a tenth of an inch', 'two tenths of an inch', 'three tenths of an inch'][n - 1] + ' deep: ' + (ch ? 'your throat is clamped (choke) — for ' + W.choke + ' seconds stamina and ease keep falling, you lose life once stamina runs out, and you can neither eat nor sleep' : 'the claws graze your throat') + (n === 2 ? '; a jolt of panic (fear)' : n === 3 ? '; deep fear — you can’t strike for a good while' : '') + '.'));
    }
    bossChoke(e, t, per) {   // 窒（v0.8.25，設計稿〈一〉）：鎖喉——力每息掉 per、愜意掉一半，力光了照「力盡」掉命；窒著不能吃、不能睡。朱雀的氣順少四分之一
      const p = this.player; if (p.dead || this.bossBlocked(e)) return 0;
      const v = U.r4(per * this.kindMult('窒') * this.bossK(e));
      if (v <= 0) return 0;
      p.chokeT = Math.max(p.chokeT || 0, t); p.chokePer = Math.max(p.chokePer || 0, v); p.chokeBy = { name: this.beastName(e), big: !e.shade, shade: !!e.shade };
      return v;
    }
    chokeTick(dt) {      // 窒著：力與愜意掉；力光了掉命那一下，鎖血、護駕、試煉照管，死了算死在魔王手上
      const p = this.player; if (!(p.chokeT > 0)) return;
      p.chokeT = Math.max(0, p.chokeT - dt * (this.mealOn('稻') ? 1 / this.mealCut() : 1));   // 稻飯那一頓窒消得快（v0.9.18）
      if (!this.test) {
        const v = (p.chokePer || 0) * dt, by = p.chokeBy || {}, f = p.fight, g2 = GUARD[this.tier()];
        p.sta = Math.max(0, U.r4(p.sta - v)); p.san = Math.max(0, U.r4(p.san - v * 0.5));
        if (p.sta <= 0 && by.name) {
          p.lastHit = { kind: '窒', by: by.name, big: !!by.big, t: this.world.time };
          const close = p.hp - 2 * dt < 1;   // 力盡每息掉命二（updateStats）
          if (close && p.trial && !by.big) { this.trialSave(); p.chokeT = 0; }
          else if (close && f && g2 && !f.locked && by.big) { p.hp = 1; p.sta = Math.max(p.sta, 10); f.locked = true; p.lockT = g2.lock; p.chokeT = 0; this.toast(tr('命懸一線', 'Hanging by a thread'), tr('喘不上氣，命只剩一點——鎖住了 ' + g2.lock + ' 息，喉頭也鬆開了。', 'You can’t breathe and your life is down to a sliver; it is locked for ' + g2.lock + ' seconds, and the grip on your throat loosens.'), 6000); }
          else if (p.lockT > 0 || p.guardT > 0 || p.trialLockT > 0) p.sta = Math.max(p.sta, 1);   // 鎖著、護駕著：窒不傷命
        }
      }
      if (!p.chokeT) { p.chokePer = 0; p.chokeBy = null; this.message(tr('喉頭鬆開了，喘得過氣。', 'The grip on your throat loosens; you can breathe again.')); }
    }
    windWhirlWarn(e) { this.message(tr('你腳下捲起一團旋風（扶搖）——一息多後把人拋出去，快走開！', 'A whirlwind spins up under your feet (Whirlwind Ascent); in a second or so it will fling you. Get away!')); }
    windWhirl(e, wh) {   // 扶搖：旋風三乘三，人在裡面就挨一下、被拋出三格、轉得暈頭（亂）；坐在船上就打船
      const W = Entities.WIND, p = this.player; this.fx.push({ type: 'write', x: wh.x, y: wh.y, ch: '旋', color: '#5b6b7a', t: 0, dur: 0.8 });
      if (U.cheb(p.x, p.y, wh.x, wh.y) > 1 || p.dead) { this.message(tr('扶搖落空，旋風捲上天去了。', 'Whirlwind Ascent misses, and the whirlwind spins off into the sky.')); return; }
      if (p.sailing) { this.bossShip(e, W.whirl, '捲起一陣扶搖'); return; }
      const d = this.bossHit(e, W.whirl, '力', '扶搖'); if (!d || p.dead) return;
      let ax = Math.sign(p.x - wh.x), ay = Math.sign(p.y - wh.y); if (!ax && !ay) [ax, ay] = N8[Math.floor(Math.random() * 8)];
      for (let k = W.throwN; k >= 1; k--) { const x = p.x + ax * k, y = p.y + ay * k; if (this.pass(x, y) && !this.ents.at(x, y) && !DB[this.world.get(x, y)].bog) { this.stopWalk(); this.jumpTo(x, y); break; } }
      if (!this.test) p.confuseT = Math.max(p.confuseT || 0, W.dizzy);
      this.message(tr('扶搖！你被捲起來拋出去，轉得暈頭（亂）：方向鍵轉九十度，' + W.dizzy + ' 息。', 'Whirlwind Ascent! You are swept up and flung, head spinning (confusion): your direction keys turn ninety degrees for ' + W.dizzy + ' seconds.'));
    }
    windGaleWarn(e) { SFX.beast('大風'); this.message(tr(this.beastName(e) + '鼓起翅膀朝你這邊吹（摧屋拔木）——地上畫出的風路，一息後吹到，快閃開！', EN.cap(tn(this.beastName(e))) + ' beats its wings towards you (Tearing Roofs, Uprooting Trees): the wind’s path is drawn on the ground and strikes in a second. Get clear!')); }
    windGale(e, gl, cells) {   // 摧屋拔木：風路上人造的磚門窗與墟吹兩下（看不見的耐久）、樹連根拔起；人在風裡挨一下、被推開兩格；坐在船上就打船；蓋了瓦的磚吹不垮（v0.9.21）
      const W = Entities.WIND, w = this.world, p = this.player; let walls = 0, trees = 0;
      this.renderer.shake = Math.max(this.renderer.shake, 0.35); SFX.ram();
      for (const [x, y] of cells) {
        const ch = w.get(x, y);
        if (this.ents.rammable(x, y) && !w.eaves.has(U.key(x, y))) { for (let k = 0; k < 2; k++) { const r = w.hitWall(x, y); if (r === 'broken') { w.set(x, y, '白'); this.fx.push({ type: 'write', x, y, ch: '碎', color: G.INK.red, t: 0, dur: 0.6 }); walls++; break; } if (!r) break; } }
        else if ('木林森竹'.indexOf(ch) >= 0 && !(w.placeTiles && w.placeTiles.has(U.key(x, y)))) { w.set(x, y, '土'); trees++; }
      }
      this.fx.push({ type: 'write', x: gl.x + gl.dx * 4, y: gl.y + gl.dy * 4, ch: '風', color: '#5b6b7a', t: 0, dur: 0.9 });
      const hitMe = cells.some(([x, y]) => x === p.x && y === p.y) && !p.dead;
      if (hitMe && p.sailing) this.bossShip(e, W.galeShip, '一陣狂風');
      else if (hitMe && this.bossHit(e, W.gale, '力', '摧屋拔木') && !p.dead) {
        for (let k = W.galePush; k >= 1; k--) { const x = p.x + gl.dx * k, y = p.y + gl.dy * k; if (this.pass(x, y) && !this.ents.at(x, y) && !DB[w.get(x, y)].bog) { this.stopWalk(); this.jumpTo(x, y); break; } }
      }
      if (walls || trees) this.message(tr('一陣狂風（摧屋拔木）' + (walls ? '，吹垮了 ' + walls + ' 處磚門窗' : '') + (trees ? '，拔起 ' + trees + ' 棵樹' : '') + '。', 'A gale (Tearing Roofs, Uprooting Trees)' + (walls ? ' knocks down ' + walls + (walls === 1 ? ' brick, door or window' : ' bricks, doors and windows') : '') + (trees ? (walls ? ' and' : '') + ' uproots ' + EN.pl(trees, 'tree') : '') + '.'));
      else if (!hitMe) this.message(tr('一陣狂風從身邊刮過去。', 'A gale tears past you.'));
    }
    windSandWarn(e) { this.message(tr('飛沙走石——地上冒出幾個圈，石頭一息內落下來，走開！', 'Flying Sand and Stones: circles appear on the ground, and stones fall into them within a second. Move!')); }
    windSand(e, cells) {   // 飛沙走石（命剩一半起）：落點上的人挨一下；屋頂擋得住
      const W = Entities.WIND, p = this.player;
      for (const [x, y] of cells) this.fx.push({ type: 'write', x, y, ch: '石', color: '#6b5a48', t: 0, dur: 0.5 });
      if (p.dead || !cells.some(([x, y]) => x === p.x && y === p.y)) return;
      if (this.roofedNow()) { this.message(tr('石頭砸在屋頂上，沒落到你身上。', 'The stones crash onto the roof and miss you.')); return; }
      this.bossHit(e, W.sand, '力', '飛沙走石');
    }
    // ---------- 共工的招式（v0.9）：實體在 entities.js 的 gongAct()／gongTimers()，打到人、地在這裡結算 ----------
    gongTake(e, tool) {  // 共工挨一下的成數（設計稿〈七〉〈十四〉2）：平時對的神兵全傷、錯的神兵三成、凡兵三分之一；本相時對的一倍半（對的是他「要換成」的那個模式的）、錯的三成、凡兵一成
      if (!e || e.type !== '共工') return 1;
      const shift = e.shiftT > 0, want = GONG_GOD[shift ? (e.next || e.mode) : e.mode], god = Object.values(GONG_GOD).indexOf(tool) >= 0;
      if (!god) return shift ? GONG_SHIFT_IRON : GONG_IRON;
      return tool === want ? (shift ? GONG_SHIFT_RIGHT : 1) : GONG_WRONG;
    }
    gongTakeText(e, tool) { const k = this.gongTake(e, tool); return k === 1 ? '' : k > 1 ? tr('（本相，對的神兵一倍半）', ' (true form: right divine weapon, ×1.5)') : k === GONG_WRONG ? tr('（神兵不對，只吃三成）', ' (wrong divine weapon: only 30%)') : k === GONG_IRON ? tr('（凡兵只吃三分之一）', ' (common weapon: only a third)') : tr('（本相，凡兵只吃一成）', ' (true form: common weapon, only 10%)'); }
    mudAt(x, y) { const m = this.mud && this.mud.get(U.key(x, y)); return m ? (m.t > MUD_DRY ? '淖' : '泥') : null; }   // 液化的地：淖十二息、再凝成泥，然後回原字（只是畫在上面，地不改）
    onMud() { const p = this.player; return !p.sailing && !p.swimming && this.mudAt(p.x, p.y) === '淖'; }
    mudSet(x, y) { const d = DB[this.world.get(x, y)]; if (!d || d.kind === 'water' || d.kind === 'fire' || !(d.walk > 0)) return; (this.mud = this.mud || new Map()).set(U.key(x, y), { x, y, t: MUD_T + MUD_DRY }); }   // v0.9.62：磚甓墟、樹石山這些走不過的格不化淖（原本畫成「淖」，看起來踩得過，其實照擋）
    gongShift(e) {
      SFX.beast('共工'); this.renderer.shake = Math.max(this.renderer.shake, 0.4);
      if (e.stages) { this.message(tr(this.beastName(e) + '現出本相——第' + NTH[e.stage] + '段（' + GONG_MODE_NAME[e.next] + '）要來了，八息內不出招；這時用' + GONG_GOD_NAME[e.next] + '打，一倍半。', EN.cap(tn(this.beastName(e))) + ' shows its true form: stage ' + (e.stage + 1) + ' (' + e.next + ') is coming. It won’t strike for 8 seconds; hit it now with ' + tn(GONG_GOD_NAME[e.next]) + ' for one and a half times the damage.')); return; }   // 立極（v0.9.10）：照段換，換成什麼是定的
      this.message(tr('共工現出本相——要換模式了，八息內不出招。看不出要換成什麼；換對神兵打，一倍半。', 'Gonggong shows his true form: he is about to change aspect and won’t strike for 8 seconds. You can’t tell what he will become; switch to the right divine weapon for one and a half times the damage.'));
    }
    gongHint(e) { const h = GONG_HINT[e.next || e.mode]; this.message(tr('地上' + (h === '氵' ? '浮起「氵」紋' : h === '土' ? '揚起「土」塵' : '捲起「風」字') + '。', h === '氵' ? 'Ripples of <span data-han>氵</span> (water) spread across the ground.' : h === '土' ? 'Dust in the shape of <span data-han>土</span> (earth) rises from the ground.' : '<span data-han>風</span> (wind) swirls up from the ground.')); }
    gongMode(e, stay) {
      if (stay) { this.message(tr('共工猶豫了一下，還是這副樣子。', 'Gonggong hesitates, and keeps this guise.')); return; }
      SFX.beast('共工'); this.renderer.shake = Math.max(this.renderer.shake, 0.5);
      const nm = this.beastName(e);
      this.message(tr({ sea: nm + '沉進地裡（海）——地上只見朱髮劃過，身後化成淖。燭龍焚溟打他全傷。', land: nm + '立成一根「工」（陸）——九格內把你往他那邊拖、頭觸、隕石。九閽鳴雷打他全傷，打中七息拖不動你。', sky: nm + '倒懸在天上（空）——力壓千鈞、星移斗轉，天也跟著斜。青冥落羽打他全傷。' }[e.mode], { sea: EN.cap(tn(nm)) + ' sinks into the ground (sea): only his vermilion hair cuts across the surface, and the earth behind him turns to mire. Zhulong’s Sea Fire hits him for full damage.', land: EN.cap(tn(nm)) + ' rises into a pillar shaped like <span data-han>工</span> (land): within 9 tiles he drags you towards him, butts with his head and calls down meteors. Thunder of the Nine Gates hits him for full damage, and a hit stops his pull for 7 seconds.', sky: EN.cap(tn(nm)) + ' hangs upside down in the sky (sky): he brings Crushing Weight and Turning Stars, and the sky tilts with him. Feather of the Azure Void hits him for full damage.' }[e.mode]));
    }
    gongDigWarn(e, dg) { this.message(tr('腳下的地在翻（入地如入水）——一息後他從底下鑽出來，快走開！', 'The ground churns under your feet (Into Earth as Into Water); in a second he bursts out from below. Move!')); }
    gongDig(e, dg) {     // 入地如入水：從原本你腳下那一格鑽出來，那一格與四周化成淖；人還在那一格就溺、在他一格內就挨翻身一撞
      const p = this.player, G2 = Entities.GONG; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) this.mudSet(dg.x + dx, dg.y + dy);
      this.fx.push({ type: 'write', x: dg.x, y: dg.y, ch: '淖', color: G.INK.brown, t: 0, dur: 0.7 }); this.renderer.shake = Math.max(this.renderer.shake, 0.4);
      if (p.dead || p.sailing) return;
      if (p.x === dg.x && p.y === dg.y) this.bossHit(e, G2.drown, '溺', '從你腳下鑽出來（入地如入水）');
      else if (U.cheb(e.x, e.y, p.x, p.y) <= 1) this.bossHit(e, G2.ram, '力', '鑽出來翻身一撞');
      else this.message(tr(this.beastName(e) + '從地裡鑽出來，撲了個空。他露在外面兩息——近身打！', EN.cap(tn(this.beastName(e))) + ' bursts out of the ground and misses. He is exposed for 2 seconds: close in and strike!'));
    }
    gongMud(ox, oy, dx, dy) { this.mudSet(ox, oy); this.mudSet(ox - dy, oy + dx); }   // 海：游過的兩格寬化成淖（身後那格與身側一格）
    gongMeteorWarn(e) { this.message(tr('天上落下隕石——地上的「◎」一息半後砸下，走開！', 'Meteors are falling: each ◎ on the ground is struck in a second and a half. Move!')); }
    gongMeteor(e, cells) {   // 隕石：落點的人挨震（台棧船上不受），那格變焦二十息、踩上去灼
      const p = this.player; this.renderer.shake = Math.max(this.renderer.shake, 0.5); SFX.ram();
      for (const [x, y] of cells) { this.fx.push({ type: 'write', x, y, ch: '隕', color: '#5a3e2b', t: 0, dur: 0.6 }); const d = DB[this.world.get(x, y)]; if (d && d.kind !== 'water' && d.walk > 0) { this.burns = (this.burns || []).filter(b => b.x !== x || b.y !== y); this.burns.push({ x, y, t: BURN_T }); } }
      if (!p.dead && cells.some(([x, y]) => x === p.x && y === p.y)) this.bossHit(e, Entities.GONG.meteor, '震', '的隕石砸下來');
    }
    gongPull(e) {        // 吸力：九格內每一息半把你往他那邊拖一格；九閽鳴雷打中他一下，七息內拖不動
      const p = this.player; if (p.dead || p.sailing || this.bossBlocked(e) || this.world.time < (e.noPullAt || 0)) return;
      let best = null, bd = Infinity; for (const [cx, cy] of this.ents.gongCells(e)) { const d = U.cheb(cx, cy, p.x, p.y); if (d < bd) { bd = d; best = [cx, cy]; } }
      if (!best || bd <= 1) return;
      const x = p.x + Math.sign(best[0] - p.x), y = p.y + Math.sign(best[1] - p.y);
      if (!this.pass(x, y) || this.ents.at(x, y) || DB[this.world.get(x, y)].bog) return;
      this.stopWalk(); this.jumpTo(x, y); this.fx.push({ type: 'float', x: p.x, y: p.y - 0.6, text: '引', color: '#5a3e2b', t: 0, dur: 0.6 });
      if (!p.warned.gongPull) { p.warned.gongPull = true; this.toast(tr('地在傾', 'The ground tilts'), tr('共工立成「工」時，九格內的地都往他那邊斜，每一息半把你拖一格。用九閽鳴雷打中他，七息內拖不動你。', 'When Gonggong stands as a pillar (<span data-han>工</span>), the ground within 9 tiles slopes towards him and drags you one tile every second and a half. Hit him with Thunder of the Nine Gates and he can’t drag you for 7 seconds.')); }
    }
    gongPressWarn(e, pr) { this.message(tr('地上一圈「壓」（力壓千鈞）——兩息後還在圈裡就喘不過氣，走出兩格外！', 'A ring of <span data-han>壓</span> on the ground (Crushing Weight): if you are still inside in 2 seconds, you won’t be able to breathe. Get more than 2 tiles away!')); }
    gongPress(e, pr) {   // 力壓千鈞：圈裡的人鎖喉（窒）四息
      const p = this.player; this.fx.push({ type: 'write', x: pr.x, y: pr.y, ch: '壓', color: '#3b3a40', t: 0, dur: 0.7 });
      if (p.dead || U.dist(p.x, p.y, pr.x, pr.y) > Entities.GONG.pressR + 0.5) { this.message(tr('力壓千鈞落空。', 'Crushing Weight misses.')); return; }
      const G2 = Entities.GONG, ch = this.bossChoke(e, G2.choke, G2.chokePer); this.renderer.shake = Math.max(this.renderer.shake, 0.4);
      this.message(tr(ch ? '力壓千鈞（窒）：' + G2.choke + ' 息內力與愜意一直掉、力光了掉命，吃不下也睡不著。' : '力壓千鈞壓下來，沒壓到你。', ch ? 'Crushing Weight (choke): for ' + G2.choke + ' seconds your stamina and ease keep draining, and once your stamina is gone you lose life; you can neither eat nor sleep.' : 'Crushing Weight comes down but misses you.'));
    }
    gongStars(e) {       // 星移斗轉：心 6、亂 3 息
      const p = this.player, G2 = Entities.GONG; if (p.dead) return;
      this.fx.push({ type: 'stars', x: p.x, y: p.y, t: 0, dur: 1.8 });
      if (this.bossBlocked(e)) { this.message(tr('星移斗轉——' + (p.guardT > 0 && p.fight ? p.fight.guardBy + '擋在你前面' : '你這時護著') + '，星光沒落到你身上。', 'Turning Stars: ' + (p.guardT > 0 && p.fight ? tn(p.fight.guardBy) + ' stands in front of you' : 'you are shielded right now') + ', and the starlight misses you.')); return; }
      const v = this.hurt(U.r4(G2.star * this.bossK(e)), '心', { name: this.beastName(e), big: !e.shade });
      if (!this.test) p.confuseT = Math.max(p.confuseT || 0, G2.dizzy);
      this.fx.push({ type: 'float', x: p.x, y: p.y - 0.8, text: '亂', color: '#3b3a40', t: 0, dur: 1.4 });
      this.message(EN.on ? 'Turning Stars: the stars wheel around you (dread), ease −' + this.shown('hurt', v) + '; your head spins (confusion), and your direction keys turn ninety degrees for ' + G2.dizzy + ' seconds.' : '星移斗轉：天上的星繞著你轉（心），愜意 −' + this.shown('hurt', v) + '；暈頭轉向（亂），方向鍵轉九十度，' + G2.dizzy + ' 息。');
    }
    tiltTick(dt) {       // 共工的空（v0.9，設計稿〈七〉）：整個畫面往西北斜三度，慢慢轉過去、轉回來；放大一點蓋住四角。滑鼠點的格子照轉回來的座標算（unTilt）
      const e = this.ents.list.find(o => o.type === '共工'), want = e && e.mode === 'sky' && !(e.shiftT > 0) ? -GONG_TILT : 0, cur = this.tiltDeg || 0;
      if (cur === want) return;
      let nx = cur + (want - cur) * Math.min(1, dt * 3); if (Math.abs(want - nx) < 0.02) nx = want; this.tiltDeg = nx;
      const r = this.renderer, a = Math.abs(nx) * Math.PI / 180, big = Math.max(r.w, r.h) / Math.max(1, Math.min(r.w, r.h));
      this.tiltK = nx ? Math.cos(a) + big * Math.sin(a) : 1;
      $('world').style.transform = nx ? 'rotate(' + nx.toFixed(3) + 'deg) scale(' + this.tiltK.toFixed(4) + ')' : '';
    }
    unTilt(x, y) {       // 螢幕上的點轉回畫布上的點（畫面斜著時）
      const d = this.tiltDeg || 0; if (!d) return { x, y };
      const r = this.renderer, a = -d * Math.PI / 180, cx = r.w / 2, cy = r.h / 2, vx = (x - cx) / this.tiltK, vy = (y - cy) / this.tiltK;
      return { x: cx + vx * Math.cos(a) - vy * Math.sin(a), y: cy + vx * Math.sin(a) + vy * Math.cos(a) };
    }
    gongTick(dt) {       // 共工的地：淖、泥、焦的倒數；站在淖上（液化的地）命越掉越快（頭三息每息一、再三息二、之後三，離開兩息才從頭算）、站在焦上灼。共工不在了就全散
      const p = this.player, e = this.ents.list.find(o => o.type === '共工');
      if (!e) { if ((this.mud && this.mud.size) || (this.burns && this.burns.length)) { this.mud = new Map(); this.burns = []; } p.mudT = 0; return; }
      if (this.mud) for (const [k, m] of this.mud) { m.t -= dt; if (m.t <= 0) this.mud.delete(k); }
      if (this.burns && this.burns.length) { for (const b of this.burns) b.t -= dt; this.burns = this.burns.filter(b => b.t > 0); }
      if (p.dead) return;
      if (this.onMud()) { p.mudT = (p.mudT || 0) + dt; p.mudOff = 0; const per = MUD_HURT.find(([t]) => p.mudT <= t)[1]; this.bossHit(e, per * dt, '溺', '的淖', true);
        if (!p.warned.gongMud) { p.warned.gongMud = true; this.toast(tr('液化的地', 'Liquefied ground'), tr('淖是共工游過、鑽出來的地方：走得慢六成五，手上的兵器只剩七成五，站越久命掉得越快（每息一、二、三）。走開兩息才從頭算；十二息後凝成泥就不礙事了。', 'Mire is where Gonggong swam or burst through: you walk 65% slower, your weapon does only 75% damage, and the longer you stand in it the faster you lose life (1, 2, then 3 per second). Step off for 2 seconds and the count starts over; after 12 seconds it sets into mud and is harmless.')); } }
      else if (p.mudT) { p.mudOff = (p.mudOff || 0) + dt; if (p.mudOff >= MUD_REST) { p.mudT = 0; p.mudOff = 0; } }
      if (!p.sailing && !p.swimming && (this.burns || []).some(b => b.x === p.x && b.y === p.y)) { this.bossHit(e, FIRE_BURN * dt, '灼', '燒焦的地', true); if (!p.warned.gongBurn) { p.warned.gongBurn = true; this.toast(tr('焦', 'Scorched'), tr('隕石砸過的地方燒焦了，站上去灼，每息 −' + FIRE_BURN + '；二十息後才冷。', 'Where the meteors struck, the ground is scorched: standing on it burns you, −' + FIRE_BURN + ' per second. It cools after 20 seconds.')); } }
    }
    // ---------- 玄武取經、惜字亭與許願（v0.8.8） ----------
    trialCap(id) { return id === '共工' ? TRIAL_TRIES : TRIAL_TRIES_BOSS; }   // 有黑叉時九成的影子一卷幾回（v0.8.24 使用者定：大魔王十回、共工的立極三回）
    trialLeft(id) { return Math.max(0, this.trialCap(id) - ((this.player.trialTries || {})[id] || 0)); }   // 有黑叉時這一卷還能試幾回（v0.8.21）
    talk(title, paras, choices) {   // 說話的視窗：幾段話、幾個選項（數字鍵選，Enter 是第一個能選的，Esc 是最後一個）
      this.talking = { choices }; this.paused = true; this.keys.clear(); this.action = null; if (this.stopWalk) this.stopWalk();
      $('talk-title').textContent = title; $('talk-text').innerHTML = paras.map(x => '<p>' + x + '</p>').join('');
      const row = $('talk-row'); row.innerHTML = '';
      choices.forEach((c, i) => {
        const b = document.createElement('button'); b.textContent = (choices.length > 1 ? (i + 1) + '　' : '') + c.label; b.disabled = !!c.off; if (c.han) b.setAttribute('data-han', '');
        if (choices.length > 1 && i === choices.length - 1) b.className = 'ghost';
        b.addEventListener('click', () => this.talkPick(i)); row.appendChild(b);
      });
      $('talk').classList.remove('hidden');
    }
    talkPick(i) {
      const t = this.talking; if (!t) return; if (i === 'first') i = t.choices.findIndex(c => !c.off); if (i === 'last') i = t.choices.length - 1;
      const c = t.choices[i]; if (!c || c.off) return;
      $('talk').classList.add('hidden'); this.talking = null; this.paused = false; if (c.fn) c.fn();
    }
    askTortoise() {      // 玄武兩格內按 E
      const p = this.player;
      if (p.trial) { this.message(tr('玄武不說話，看著那個' + JING[p.trial.id].shade + '。', 'The Black Tortoise says nothing and watches ' + tn(JING[p.trial.id].shade) + '.')); return; }
      if (!p.xuan) this.firstTalk(); else this.jingTalk();
    }
    firstTalk() {        // 第一次見玄武：紙在歪；回出生的地方許願（惜字亭從這時才立起來）
      const p = this.player; p.xuan = { day: this.day() }; p.codex = p.codex || {}; p.codex['玄武'] = (p.codex['玄武'] || 0) + 1;
      const at = this.placePavilion();
      this.talk(tr('北方玄武', 'The Black Tortoise of the North'), [
        tr('石頭動了。是一隻龜，一條蛇繞著牠慢慢轉。', 'The stone moves. It is a tortoise, and a snake slowly circles around it.'),
        tr('「你是紙上的一個『人』字。你剛被寫出來的時候，墨還沒乾，我就認得你。」', '“You are a <span data-han>人</span>, a person, written on this paper. When you were first written, before the ink was dry, I already knew you.”'),
        tr('「這張紙在歪。西北翹起來，東南沉下去；水往低處流，墨也跟著流。字一泡開，就化成一灘泥。一直流下去，整張紙會洗回白紙——島上每個字都會化掉，你也是，那孩子留下的話也是。」', '“This paper is tilting. The northwest curls up and the southeast sinks; water runs downhill, and the ink runs with it. Once a word is soaked through, it melts into a puddle of mud. If it keeps running, the whole sheet will be washed back to blank paper: every word on the island will dissolve, you too, and the words the child left behind.”'),
        tr('「〈覽冥訓〉只說往古之時四極廢、九州裂，沒寫是誰弄壞的。我活得久，我記得是他：共工。〈天文訓〉說他『怒而觸不周之山，天柱折，地維絕』。」', '“‘Peering into the Obscure’ says only that in ancient times the four pillars fell and the nine provinces split; it does not say who broke them. I have lived long, and I remember it was him: Gonggong. ‘Celestial Patterns’ says of him 「怒而觸不周之山，天柱折，地維絕」 — in his fury he butted Buzhou Mountain; the pillar of heaven broke, the cord of the earth snapped.”'),
        tr('「紙一歪，四角翹起來，跑出了東西：洞庭的修蛇、桑林的封豨、青丘的大風。青龍、白虎、朱雀和我，是壓住四角的鎮紙。光壓著，不夠。」', '“When the paper tilted, its four corners curled up and things got loose: Xiushe of Dongting, Fengxi of the Mulberry Forest, Dafeng of Qingqiu. The Azure Dragon, the White Tiger, the Vermilion Bird and I are the paperweights on the corners. Holding them down is not enough.”'),
        tr('「回你被寫出來的地方去' + (at ? '，那裡立起了一座惜字亭' : '') + '。在那裡許個願。」', '“Go back to the place where you were written' + (at ? '; a Pavilion of Cherished Words has risen there' : '') + '. Make a vow there.”'),
        tr('「每要去打一隻之前，先來我這裡取一卷經：我吐一個牠的影子，你先打一回。」', '“Before you go to fight each of them, come to me first for a scroll: I will breathe out its shadow, and you fight that first.”')
      ], [{ label: tr('取經', 'Win a scroll'), fn: () => this.jingTalk() }, { label: tr('先不', 'Not now'), fn: () => this.message(tr('惜字亭立在你出生的地方附近，回去許個願。', 'The Pavilion of Cherished Words now stands near where you began. Go back and make a vow.')) }]);
      SFX.learn(); this.save();
    }
    jingTalk() {         // 取經：選要打哪一隻的影子（v0.8.22 使用者定：一次只拿一卷、斃了的不給經，照樣能打影子練手；六成的隨你打，九成的有黑叉時一卷最多三回）
      const p = this.player, bs = p.bosses || {}, x = this.missCount();
      const pre = Object.keys(p.trophies || {}).filter(id => !p.trophies[id].shown).map(id => { p.trophies[id].shown = true; return tr('你把' + p.trophies[id].n + '拿給玄武看。玄武看了很久：「' + BOSSES[id].zone + '斃了。紙的一角，壓平了一點。」', 'You show the Black Tortoise the ' + tf(BOSSES[id], 'trophy') + '. It looks at it for a long while. “' + EN.cap(tn(BOSSES[id].zone)) + ' is slain. One corner of the paper lies a little flatter.”'); });   // 戰利品帶給玄武看（v0.8.9）
      const say = (paras, choices) => this.talk(tr('北方玄武', 'The Black Tortoise of the North'), pre.concat(paras), choices);
      if (p.fight) { say([tr('「' + BOSSES[p.fight.id].zone + '那一場還沒了結。打完了、或認輸了，再來取經。」', '“The fight with ' + tn(BOSSES[p.fight.id].zone) + ' isn’t settled yet. Finish it, or yield, and then come for a scroll.”')], [{ label: tr('好', 'All right'), fn: null }]); return; }   // v0.8.21：戰事掛著時不給取經
      const ids = Object.keys(JING), later = Object.keys(JING_LATER).map(id => ({ label: tr(JING_LATER[id] + '（還沒寫成）', tn(JING_LATER[id]) + ' (not yet written)'), off: true }));
      const held = p.jingFor && JING[p.jingFor] ? tr('「你手上是' + JING[p.jingFor].scroll + '（' + ((p.shade9 || {})[p.jingFor] ? '九成的影子也斃過' : '只斃過六成的影子') + '）。一次只拿一卷：拿它去斃了' + BOSSES[p.jingFor].zone + '，經化作塵埃。要取別卷就得換，換掉的那一卷散了，再也取不回來。」', '“You hold the ' + tn(JING[p.jingFor].scroll) + ' (' + ((p.shade9 || {})[p.jingFor] ? 'you have slain its 90% shadow too' : 'you have slain only its 60% shadow') + '). One scroll at a time: use it to slay ' + tn(BOSSES[p.jingFor].zone) + ' and it turns to dust. To take another you must swap, and the one you give up dissolves, never to be won again.”') : '';
      const xs = x ? tr('「你沒拿經就斃過 ' + x + ' 隻（' + x + ' 個黑叉）。我吐的影子，每一個黑叉加兩成五，現在 +' + Math.round(x * TRIAL_STEP * 100) + '%。六成的隨你打；九成的，一隻大魔王的卷最多試 ' + TRIAL_TRIES_BOSS + ' 回，共工那一卷（立極）只有 ' + TRIAL_TRIES + ' 回——不是給你練手的。」', '“You have slain ' + EN.pl(x, 'great demon') + ' without its scroll (' + EN.pl(x, 'black cross', 'black crosses') + '). Each black cross makes the shadows I breathe out 25% stronger; now they are +' + Math.round(x * TRIAL_STEP * 100) + '%. The 60% shadow you may fight as often as you like; the 90% one, at most ' + TRIAL_TRIES_BOSS + ' times for a great demon’s scroll and only ' + TRIAL_TRIES + ' for Gonggong’s (the Pillar Scroll). It is not there for practice.”') : '';
      const tag = (id) => bs[id] ? tr('　已斃，練手', ' · slain, practice') : p.jingFor === id ? tr('　拿著了，練手', ' · held, practice') : this.jingTaken(id) ? tr('　取過了，練手', ' · won before, practice') : p.jingFor ? tr('　換或練手', ' · swap or practise') : '';
      const rings = this.ringsAll(), gong = rings ? (bs['共工'] ? tr('「共工斃了。立極卷照樣能打，只是練手。」', '“Gonggong is slain. You can still fight for the Pillar Scroll, but only as practice.”') : tr('「三隻都斃了。第四卷叫立極，取的是共工的經。共工的影子我吐不全，只能一段一段吐：海、陸、空，每打掉三分之一，牠現一回本相、換下一段。三段打完，這一卷才算取到。」', '“All three are slain. The fourth scroll is the Pillar Scroll, and it is Gonggong’s. I cannot breathe out his whole shadow, only piece by piece: sea, land and sky. Each time you strip away a third, the shadow shows its true form and moves to the next stage. Finish all three and the scroll is yours.”')) : '';   // v0.9.10
      say([tr('「你先要去打誰？」' + held, '“Whom will you fight first?” ' + held), xs, gong,
        tr('「從大魔王的影子身上取到經，我再給你披一層玄甲，罩在衣甲外：震、窒、心、溺、灼各減 ' + Math.round(XUAN_STEP * 100) + '%，一隻一層，最多三層。」' + (this.xuanLayers() ? '你身上已有 ' + this.xuanLayers() + ' 層。' : ''), '“When you win a scroll from a great demon’s shadow, I will also lay a layer of Black Shell over your clothes and armour: quake, choke, dread, drowning and burn each −' + Math.round(XUAN_STEP * 100) + '%, one layer per demon, three at most.”' + (this.xuanLayers() ? ' You already wear ' + EN.pl(this.xuanLayers(), 'layer') + '.' : '')),
        tr('玄武吐一口氣，墨聚成那隻的影子，招式跟真身一樣。影子有兩種：六成（命與傷人都是真身的六成）、九成。斃了哪一種都取得到這一卷，九成的才像真身。經卷一隻只取一次，一次只拿一卷（手上有一卷時可以換，換掉的再也取不回來）；取過的、斃過的，影子照樣能打，只是練手，不給經也不給膽氣。', 'The Black Tortoise breathes out, and the ink gathers into that beast’s shadow, with the same moves as the real one. There are two kinds: 60% (life and damage are 60% of the real beast’s) and 90%. Slaying either wins the scroll, but only the 90% one is like the real thing. Each scroll can be won only once, and you can hold only one at a time (you may swap the one in your hands, but the one you give up is gone for good). The shadows of scrolls already won, or of beasts already slain, can still be fought, but only as practice: no scroll and no courage.'),
        tr('影子不取人命：命只剩一點時，玄武收了影子、替你鎖住命 ' + TRIAL_LOCK + ' 息，這一回不算。走出玄洲就散了，不罰。' + (ids.indexOf('修蛇') >= 0 ? '蛇影在玄洲岸邊的海上，開船去打，岸上也打得到。' : '') + (ids.indexOf('大風') >= 0 ? '風影在玄洲的天上，只有彈弓與青冥落羽打得到天上的牠。' : ''), 'A shadow takes no life: when yours is down to a sliver, the Black Tortoise takes the shadow back and locks your life for ' + TRIAL_LOCK + ' seconds, and the round doesn’t count. Leave Xuan Isle and it dissolves, with no penalty.' + (ids.indexOf('修蛇') >= 0 ? ' ' + EN.cap(tn('蛇影')) + ' is on the sea off the shores of Xuan Isle: sail out to fight it, though you can reach it from land too.' : '') + (ids.indexOf('大風') >= 0 ? ' ' + EN.cap(tn('風影')) + ' is in the sky over Xuan Isle, where only the slingshot and Feather of the Azure Void can reach it.' : ''))].filter(Boolean),
        ids.map(id => id === '共工' && !rings ? { label: tr(JING[id].scroll + '（' + BOSSES[id].place + '的' + BOSSES[id].zone + '）　三個魂環集齊才給', tn(JING[id].scroll) + ' (' + tn(BOSSES[id].zone) + ' of ' + tn(BOSSES[id].place) + ') · only when all three soul rings are complete'), off: true }   // 立極：三隻大魔王都斃了才開（v0.9.10）
          : { label: tr(JING[id].scroll + '（' + BOSSES[id].place + '的' + BOSSES[id].zone + '）' + tag(id) + (x ? '　九成還剩 ' + this.trialLeft(id) + ' 回' : ''), tn(JING[id].scroll) + ' (' + tn(BOSSES[id].zone) + ' of ' + tn(BOSSES[id].place) + ')' + tag(id) + (x ? ' · 90%: ' + this.trialLeft(id) + ' left' : '')), fn: () => this.pickShade(id) }).concat(later, [{ label: tr('先不', 'Not now'), fn: null }]));
    }
    pickShade(id, swap) {   // 六成還是九成的影子（v0.8.10 使用者定）；v0.8.22：六成的隨你打，九成的有黑叉時一卷最多三回；影子每個黑叉加兩成五
      if (swap === undefined && this.canSwap(id)) { this.swapAsk(id); return; }   // v0.8.23 使用者定：手上有別卷，先問要不要換
      const J = JING[id], base = DB[J.glyph].hp, x = this.missCount(), tk = this.trialK(), hp = (k) => this.bigHp(base * k * tk), up = x ? tr('，黑叉 ' + x + ' 個再加 ' + Math.round((tk - 1) * 100) + '%', ', plus ' + Math.round((tk - 1) * 100) + '% for ' + EN.pl(x, 'black cross', 'black crosses')) : '', left = this.trialLeft(id);
      const real = tr(J.gong ? '真身（' + this.diff.name + '，拿著立極卷）命 ' + Math.round(this.bigHp(base) * this.gongK(true)) + '。牠分三段：海、陸、空，每打掉三分之一現一回本相（八息不出招，換對神兵一倍半），換下一段；一段至少要在那個樣子下打掉四成，本相時打不穿。' : '真身（' + this.diff.name + '）命 ' + this.bigHp(base) + '。', J.gong ? 'The real one (' + tn(this.diff.name) + ', with the Pillar Scroll in hand) has ' + Math.round(this.bigHp(base) * this.gongK(true)) + ' life. Its shadow fights in three stages, sea, land and sky: each time you strip away a third, it shows its true form (no strikes for 8 seconds; the right divine weapon does one and a half times the damage) and moves on to the next. In each stage at least 40% must come off in that guise, and the true form can’t be pushed past the line.' : 'The real one (' + tn(this.diff.name) + ') has ' + this.bigHp(base) + ' life.');   // v0.9.10 立極
      this.talk(tr('北方玄武', 'The Black Tortoise of the North'), [tr('「' + J.scroll + '。要幾成的' + J.shade + '？」', '“The ' + tn(J.scroll) + '. How strong shall ' + tn(J.shade) + ' be?”'), tr('六成：命 ' + hp(SHADE_K[0]) + '，傷人是真身的六成' + up + '。九成：命 ' + hp(SHADE_K[1]) + '，傷人九成' + up + '。' + (x ? '有黑叉，九成的這一卷還能試 ' + left + ' 回（六成的不限）。' : '') + real, '60%: life ' + hp(SHADE_K[0]) + ', dealing 60% of the real beast’s damage' + up + '. 90%: life ' + hp(SHADE_K[1]) + ', dealing 90%' + up + '. ' + (x ? 'With black crosses, you can try the 90% one ' + EN.pl(left, 'more time', 'more times') + ' for this scroll (the 60% one is unlimited). ' : '') + real),
        this.jingGives(id, swap) ? tr('斃了哪一種都取得到' + J.scroll + (swap ? '，手上的' + JING[this.player.jingFor].scroll + '就散了' : '') + '；九成的才像真身。', 'Slay either and the ' + tn(J.scroll) + ' is yours' + (swap ? ', and the ' + tn(JING[this.player.jingFor].scroll) + ' in your hands dissolves' : '') + '; only the 90% one is like the real thing.') : this.practiceWhy(id)],
        [{ label: tr('六成的' + J.shade, EN.cap(tn(J.shade)) + ' at 60%'), fn: () => this.startTrial(id, SHADE_K[0], swap) }, { label: tr('九成的' + J.shade + (x ? '（還剩 ' + left + ' 回）' : ''), EN.cap(tn(J.shade)) + ' at 90%' + (x ? ' (' + left + ' left)' : '')), off: !!x && !left, fn: () => this.startTrial(id, SHADE_K[1], swap) }, { label: tr('先不', 'Not now'), fn: null }]);
    }
    swapAsk(id) {        // 手上拿著別卷（v0.8.23 使用者定）：玄武問要不要換；換掉的那一卷散了，一卷只取一次，再也取不回來。第一個鈕是不換（Enter 不會誤換）
      const p = this.player, J = JING[id], H = JING[p.jingFor];
      this.talk(tr('北方玄武', 'The Black Tortoise of the North'), [tr('「你手上還有' + H.scroll + '。一次只拿一卷。」', '“You still hold the ' + tn(H.scroll) + '. One scroll at a time.”'),
        tr('要換？這一回斃了' + J.shade + '，就換成' + J.scroll + '；手上的' + H.scroll + '散了——一卷只取一次，再也取不回來，' + BOSSES[p.jingFor].zone + '那一隻就只能沒經去打。', 'Swap? Slay ' + tn(J.shade) + ' this time and you will hold the ' + tn(J.scroll) + ' instead, while the ' + tn(H.scroll) + ' in your hands dissolves. Each scroll can be won only once, so you will have to face ' + tn(BOSSES[p.jingFor].zone) + ' without its scroll.'),
        tr('不換也行：這一回只是練手，不給經，也不給膽氣。', 'Or don’t swap: this round is just practice, with no scroll and no courage.')],
        [{ label: tr('不換，只練手', 'Don’t swap, just practise'), fn: () => this.pickShade(id, false) }, { label: tr('換：斃了' + J.shade + '就換成' + J.scroll, 'Swap: slay ' + tn(J.shade) + ' for the ' + tn(J.scroll)), fn: () => this.pickShade(id, true) }, { label: tr('先不', 'Not now'), fn: null }]);
    }
    startTrial(id, k, swap) {   // 試煉：玄武吐出影子（k：六成、九成；swap：手上有別卷、說好了換，v0.8.23）
      const p = this.player, J = JING[id], z = this.turtleZone, E = this.ents, glyph = J.glyph, x = this.missCount(), tk = this.trialK();
      k = k || SHADE_K[0]; const nine = k >= SHADE_K[1], give = this.jingGives(id, swap); swap = give && !!p.jingFor;
      if (x && nine && !this.trialLeft(id)) { this.message(tr('玄武搖頭：「九成的' + J.shade + '試了 ' + this.trialCap(id) + ' 回，不給了。六成的隨你打。」', 'The Black Tortoise shakes its head: “You have tried ' + EN.pl(this.trialCap(id), 'time') + ' against ' + tn(J.shade) + ' at 90%; no more. At 60% you may fight it as often as you like.”')); return; }   // v0.8.22：有黑叉，九成的一卷最多三回；六成的不限
      const tried = () => { if (x && nine) { p.trialTries = p.trialTries || {}; p.trialTries[id] = (p.trialTries[id] || 0) + 1; } };
      if (J.sea) {   // 修蛇卷（v0.8.16 使用者選甲）：蛇影在玄洲岸邊的海上，開船去打（岸上也打得到）
        const open = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (!E.canStand(glyph, x + dx, y + dy, true) || DB[this.world.get(x + dx, y + dy)].fresh) return false; return true; };   // 五乘五都是海（島上的湖不算）
        const ok = (x, y) => Math.hypot(x - z.x, y - z.y) <= z.r + JING_SEA - 6 && U.cheb(x, y, p.x, p.y) >= 4 && !E.at(x, y) && open(x, y);
        const spot = this.nearestTile(p.x, p.y, ok, z.r + JING_SEA);
        if (!spot) { this.message(tr('玄洲岸邊沒有夠寬的水，蛇影游不開。', 'There’s no water wide enough off the shores of Xuan Isle for ' + tn('蛇影') + ' to swim.')); return; }
        const max = this.bigHp(DB[glyph].hp * k * tk);
        p.trial = { id, slot: BEADS.indexOf(id), at: U.r4(this.world.time), k, tk, give, swap }; p.trialLockT = 0; tried();
        E.add(glyph, spot[0], spot[1], Object.assign(E.snakeFresh(), { hp: max, max, shade: J.shade, k, tk, den: { x: spot[0], y: spot[1] }, leash: 18 }));
        this.bossSig = null;
        this.toast(tr(J.scroll + '（' + (give ? '' : '練手 · ') + (k < 0.9 ? '六成' : '九成') + (tk > 1 ? '，黑叉 +' + Math.round((tk - 1) * 100) + '%' : '') + '）', tn(J.scroll) + ' (' + (give ? '' : 'practice · ') + (k < 0.9 ? '60%' : '90%') + (tk > 1 ? ', +' + Math.round((tk - 1) * 100) + '% for black crosses' : '') + ')'), tr('玄武吐一口氣，墨流進海裡，聚成一條' + J.shade + '（' + this.dirName(spot[0] - p.x, spot[1] - p.y) + '岸邊的海上）。開船去打，岸上也打得到；離玄洲太遠（' + (z.r + JING_SEA) + ' 格外）就散了。', 'The Black Tortoise breathes out; the ink runs into the sea and gathers into ' + tn(J.shade) + ' (on the water off the shore, to the ' + this.dirName(spot[0] - p.x, spot[1] - p.y) + '). Sail out to fight it, though you can reach it from land too; go more than ' + (z.r + JING_SEA) + ' tiles from the heart of Xuan Isle and it dissolves.'), 9000); SFX.beast(glyph);
        return;
      }
      if (J.sky) {   // 大風卷（v0.8.25）：風影在玄洲的天上，離你六到十二格現身
        const ok = (x, y) => Math.hypot(x - z.x, y - z.y) <= z.r && U.cheb(x, y, p.x, p.y) >= 6 && U.cheb(x, y, p.x, p.y) <= 12 && E.canStand(glyph, x, y, true) && !E.at(x, y);
        const spot = this.nearestTile(p.x, p.y, ok, 14);
        if (!spot) { this.message(tr('玄洲的天上施展不開。站到島心一點再來。', 'There’s no room in the sky over Xuan Isle here. Stand closer to the heart of the island and try again.')); return; }
        const max = this.bigHp(DB[glyph].hp * k * tk);
        p.trial = { id, slot: BEADS.indexOf(id), at: U.r4(this.world.time), k, tk, give, swap }; p.trialLockT = 0; tried();
        E.add(glyph, spot[0], spot[1], Object.assign(E.windFresh(), { hp: max, max, shade: J.shade, k, tk, den: { x: z.x, y: z.y }, leash: z.r + 4 }));
        this.bossSig = null;
        this.toast(tr(J.scroll + '（' + (give ? '' : '練手 · ') + (k < 0.9 ? '六成' : '九成') + (tk > 1 ? '，黑叉 +' + Math.round((tk - 1) * 100) + '%' : '') + '）', tn(J.scroll) + ' (' + (give ? '' : 'practice · ') + (k < 0.9 ? '60%' : '90%') + (tk > 1 ? ', +' + Math.round((tk - 1) * 100) + '% for black crosses' : '') + ')'), tr('玄武吐一口氣，墨捲上天，聚成一團' + J.shade + '（' + this.dirName(spot[0] - p.x, spot[1] - p.y) + '的天上）。牠在天上時只有彈弓與青冥落羽打得到，撲下來那一下才近得了身。' + (give ? '斃了牠，這一卷才算取到' + (swap ? '（手上的' + JING[p.jingFor].scroll + '就散了）' : '') : '這一回只是練手，不給經') + '；走出玄洲就散了。', 'The Black Tortoise breathes out; the ink spirals into the sky and gathers into ' + tn(J.shade) + ' (in the sky to the ' + this.dirName(spot[0] - p.x, spot[1] - p.y) + '). While it is aloft only the slingshot and Feather of the Azure Void can reach it; you can close in only when it swoops down. ' + (give ? 'Slay it and the scroll is yours' + (swap ? ' (the ' + tn(JING[p.jingFor].scroll) + ' in your hands will dissolve)' : '') : 'This round is only practice: no scroll') + '; leave Xuan Isle and it dissolves.'), 9000); SFX.beast(glyph);
        return;
      }
      if (J.gong) {   // 立極卷（v0.9.10 使用者定）：共工影在玄洲的地上，照命分三段，海 → 陸 → 空（海是潛在地裡游）；不照時間換
        const fresh = E.gongFresh('sea'), probe = Object.assign({ type: glyph, den: { x: z.x, y: z.y }, leash: z.r }, fresh);
        let spot = null;
        for (let r = 6; r <= 14 && !spot; r++) for (let i = 0; i < 24 && !spot; i++) {
          const a = i / 24 * Math.PI * 2 + r, x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r);
          if (Math.hypot(x - z.x, y - z.y) <= z.r - 4 && E.gongFits(probe, x, y, 'sea') && !E.at(x, y) && !(x === p.x && y === p.y)) spot = [x, y];
        }
        if (!spot) { this.message(tr('此地狹窄，施展不開。站到玄洲島心空曠一點的地方再來。', 'Too cramped here. Find more open ground near the heart of Xuan Isle and try again.')); return; }
        const max = this.bigHp(DB[glyph].hp * k * tk);
        p.trial = { id, slot: BEADS.indexOf(id), at: U.r4(this.world.time), k, tk, give, swap }; p.trialLockT = 0; tried();
        E.add(glyph, spot[0], spot[1], Object.assign(fresh, { hp: max, max, shade: J.shade, k, tk, den: { x: z.x, y: z.y }, leash: z.r, stages: true, stage: 0 }));
        this.bossSig = null;
        this.toast(tr(J.scroll + '（' + (give ? '' : '練手 · ') + (k < 0.9 ? '六成' : '九成') + (tk > 1 ? '，黑叉 +' + Math.round((tk - 1) * 100) + '%' : '') + '）', tn(J.scroll) + ' (' + (give ? '' : 'practice · ') + (k < 0.9 ? '60%' : '90%') + (tk > 1 ? ', +' + Math.round((tk - 1) * 100) + '% for black crosses' : '') + ')'), tr('玄武吐一口氣，墨滲進地裡——' + J.shade + '潛在' + this.dirName(spot[0] - p.x, spot[1] - p.y) + '的地下（海）。牠分三段：海、陸、空，每打掉三分之一現一回本相、換下一段（八息不出招；這時換對神兵打，一倍半）。海用燭龍焚溟、陸用九閽鳴雷、空用青冥落羽，最順手。' + (give ? '三段都打完，這一卷才算取到' + (swap ? '（手上的' + JING[p.jingFor].scroll + '就散了）' : '') : '這一回只是練手，不給經') + '；走出玄洲就散了。', 'The Black Tortoise breathes out; the ink seeps into the ground, and ' + tn(J.shade) + ' lurks under the earth to the ' + this.dirName(spot[0] - p.x, spot[1] - p.y) + ' (sea). It fights in three stages, sea, land and sky: each time you strip away a third of its life it shows its true form and moves to the next stage (it won’t strike for 8 seconds; switch to the right divine weapon then for one and a half times the damage). Zhulong’s Sea Fire suits the sea, Thunder of the Nine Gates the land, Feather of the Azure Void the sky. ' + (give ? 'Finish all three stages and the scroll is yours' + (swap ? ' (the ' + tn(JING[p.jingFor].scroll) + ' in your hands will dissolve)' : '') : 'This round is only practice: no scroll') + '; leave Xuan Isle and it dissolves.'), 10000); SFX.beast(glyph);
        return;
      }
      let spot = null;
      for (let r = 6; r <= 14 && !spot; r++) for (let k = 0; k < 24 && !spot; k++) {
        const a = k / 24 * Math.PI * 2 + r, x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r);
        if (Math.hypot(x + 1 - z.x, y + 1 - z.y) <= z.r - 4 && E.hogFits({ type: glyph }, x, y)) spot = [x, y];
      }
      if (!spot) { this.message(tr('此地狹窄，施展不開。站到玄洲島心空曠一點的地方再來。', 'Too cramped here. Find more open ground near the heart of Xuan Isle and try again.')); return; }
      const max = this.bigHp(DB[glyph].hp * k * tk);
      p.trial = { id, slot: BEADS.indexOf(id), at: U.r4(this.world.time), k, tk, give, swap }; p.trialLockT = 0; tried();
      E.add(glyph, spot[0], spot[1], { hp: max, max, shade: J.shade, k, tk, den: { x: z.x, y: z.y }, state: 'chase', chargeCD: 3, quakeCD: 6, eatCD: 10, callCD: 0, moveT: 1.2 });
      this.bossSig = null;
      this.toast(tr(J.scroll + '（' + (give ? '' : '練手 · ') + (k < 0.9 ? '六成' : '九成') + (tk > 1 ? '，黑叉 +' + Math.round((tk - 1) * 100) + '%' : '') + '）', tn(J.scroll) + ' (' + (give ? '' : 'practice · ') + (k < 0.9 ? '60%' : '90%') + (tk > 1 ? ', +' + Math.round((tk - 1) * 100) + '% for black crosses' : '') + ')'), tr('玄武吐一口氣，墨在地上聚成一頭' + J.shade + '。' + (give ? '斃了牠，這一卷才算取到' + (swap ? '（手上的' + JING[p.jingFor].scroll + '就散了）' : '') : '這一回只是練手，不給經') + '；走出玄洲就散了。', 'The Black Tortoise breathes out, and the ink gathers on the ground into ' + tn(J.shade) + '. ' + (give ? 'Slay it and the scroll is yours' + (swap ? ' (the ' + tn(JING[p.jingFor].scroll) + ' in your hands will dissolve)' : '') : 'This round is only practice: no scroll') + '; leave Xuan Isle and it dissolves.'), 8000); SFX.beast(glyph);
    }
    shadeEnt() { const t = this.player.trial; return t ? this.ents.list.find(o => o.shade === JING[t.id].shade) || null : null; }
    endTrial() {
      const p = this.player; this.ents.list = this.ents.list.filter(o => !o.shade); p.trial = null; this.bossSig = null;
      if (p.poisonBy && p.poisonBy.shade) { p.poisonT = 0; p.poisonPer = 0; p.poisonBy = null; }   // v0.9.34 自查：影子的毒、窒不帶出試煉（原本走出玄洲還在掉命，死了算死在大魔王手上）
      if (p.chokeBy && p.chokeBy.shade) { p.chokeT = 0; p.chokePer = 0; p.chokeBy = null; }
    }
    trialTick(dt) {      // 試煉中走出玄洲：影子散了，不罰；試煉沒過的鎖命，走進任何地界就不算了（v0.8.10）
      const p = this.player, t = p.trial;
      if (p.trialLockT > 0) { p.trialLockT = Math.max(0, p.trialLockT - (dt || 0)); if (this.inGround()) { p.trialLockT = 0; this.message(tr('走進了地界，玄武替你鎖的命不算了。', 'You entered a territory, so the Black Tortoise’s lock on your life no longer holds.')); } }
      if (!t || p.dead) return;
      const z = this.turtleZone;
      if (Math.hypot(p.x - z.x, p.y - z.y) > z.r + (JING[t.id].sea ? JING_SEA : JING_EXIT)) { this.endTrial(); this.toast(tr('經未取成', 'Scroll not won'), tr('你走出了玄洲，' + JING[t.id].shade + '散成一灘墨。回來再試，不罰。', 'You left Xuan Isle, and ' + tn(JING[t.id].shade) + ' dissolved into a pool of ink. Come back and try again; there is no penalty.'), 7000); return; }
      if (!this.shadeEnt()) { this.endTrial(); this.message(tr('影子散了。回玄武那裡再取一回。', 'The shadow dissolved. Go back to the Black Tortoise and try again.')); }
    }
    shadeDown(e) {       // 斃了影子：這一卷取到了
      const p = this.player, t = p.trial;
      if (e.stages && ((e.stage || 0) < 2 || e.shiftT > 0)) { e.hp = Math.max(1, this.ents.gongStageFloor(e)); return; }   // 立極（v0.9.10）：還沒打到第三段，命壓在這一段的線上，下一刻現本相
      if (!t || e.shade !== JING[t.id].shade) { this.ents.remove(e); this.message(tr(this.beastName(e) + '散成一灘墨。', 'The ' + tn(this.beastName(e)) + ' dissolves into a pool of ink.')); return; }   // 叫來的豕影
      const give = t.give !== false && this.jingGives(t.id, t.swap), J = JING[t.id];
      this.bossZero = { name: e.shade, max: e.max || DB[e.type].hp, shade: true, practice: !give, until: performance.now() + ZERO_MS };   // 命條歸零停五秒（v0.8.20；v0.8.21 使用者定五秒）
      this.ents.remove(e); this.endTrial();
      p.shade9 = p.shade9 || {}; if (t.k >= SHADE_K[1]) p.shade9[t.id] = true;
      if (!give) { this.toast(tr(J.shade + '散了', EN.cap(tn(J.shade)) + ' dissolved'), tr('練手一回（' + (t.k >= SHADE_K[1] ? '九成' : '六成') + '）。' + this.practiceWhy(t.id), 'One practice round (' + (t.k >= SHADE_K[1] ? '90%' : '60%') + '). ' + this.practiceWhy(t.id)), 9000); SFX.learn(); this.save(); return; }   // v0.8.22 使用者定：一次只拿一卷、斃了的不給經；練手不給膽氣
      const prev = p.jingFor && p.jingFor !== t.id ? p.jingFor : null; p.scrolls = p.scrolls || [];
      if (prev) { const old = p.scrolls.filter(x => x.id === prev && !x.lost && !x.dust).pop(); if (old) old.lost = this.day(); else p.scrolls.push({ id: prev, slot: BEADS.indexOf(prev), day: this.day(), lost: this.day() }); }   // 換卷（v0.8.23）：手上那一卷散了，記下來，再也取不回
      p.jingFor = t.id; p.scrolls.push({ id: t.id, slot: t.slot, day: this.day(), k: t.k });   // 經卷認這一隻（v0.8.10）
      p.xuanjia = p.xuanjia || {}; const xuanNew = !!RING[t.id] && !p.xuanjia[t.id]; if (xuanNew) p.xuanjia[t.id] = this.day();   // 玄甲多一層（v0.8.34），一隻只給一回
      p.jingCour = p.jingCour || {}; const key = t.id + '@' + t.k, got = p.jingCour[key] ? 0 : this.addCourage(JING_COUR, 'kill'); p.jingCour[key] = true;   // 同一隻、同一種影子，膽氣只給第一回
      this.toast(tr('取得' + J.scroll, 'Scroll won: ' + tn(J.scroll)), EN.on ? 'The shadow dissolves into a pool of ink, and a scroll floats up from it. The ' + EN.nth(t.slot + 1) + ' bead ' + (J.gong ? 'turns vermilion (you hold the Pillar Scroll).' : 'becomes a red ring (you hold its scroll and haven’t fought it yet).') + (prev ? ' The ' + tn(JING[prev].scroll) + ' in your hands dissolved, never to be won again.' : '') + ' One scroll at a time: use it to slay ' + tn(BOSSES[t.id].zone) + ', and it turns to dust.' + (got > 0 ? ' Courage +' + fmt(this.shown('cour', got)) + '.' : '') + (xuanNew ? ' The Black Tortoise lays another layer of Black Shell on you (' + this.xuanLayers() + ' in all: quake, choke, dread, drowning and burn each −' + Math.round(this.xuanLayers() * XUAN_STEP * 100) + '%).' : '') + (p.shade9[t.id] ? '' : '<br><b>You slew the 60% shadow and haven’t tried the 90% one. The real beast is far stronger; your odds may be poor.</b>') + '<br>' + (J.enLines || J.lines).join('<br>') + '<br><span class="dim">This scroll is recorded in the journal (J).</span>' : '影子散成一灘墨，墨裡浮出一卷經；第' + NTH[t.slot] + '顆珠' + (J.gong ? '點成朱紅（拿著立極卷）。' : '成了紅圈（拿著牠的經，還沒去打）。') + (prev ? '手上的' + JING[prev].scroll + '散了，再也取不回來。' : '') + '一次只拿一卷：拿它斃了' + BOSSES[t.id].zone + '，經化作塵埃。' + (got > 0 ? '膽氣 +' + fmt(this.shown('cour', got)) + '。' : '') + (xuanNew ? '玄武又給你披上一層玄甲（共 ' + this.xuanLayers() + ' 層：震、窒、心、溺、灼各減 ' + Math.round(this.xuanLayers() * XUAN_STEP * 100) + '%）。' : '') + (p.shade9[t.id] ? '' : '<br><b>你斃的是六成的影子，九成的還沒試過——真身比牠強得多，勝算恐怕不大。</b>') + '<br>' + J.lines.join('<br>') + '<br><span class="dim">這一卷記在見聞錄（J）裡。</span>', 18000);
      SFX.learn(); this.renderer.shake = 0.4; this.save();
    }
    trialSave() {        // 影子不取人命（v0.8.10 使用者定）：命留一點，玄武收了影子、鎖命十五息，這一回試煉沒過
      const p = this.player, t = p.trial; p.hp = 1; p.trialLockT = TRIAL_LOCK; p.hurtT = 6; p.poisonT = 0; p.poisonPer = 0; p.poisonBy = null;
      if (t) this.endTrial();
      this.renderer.shake = 0.5; SFX.fail();
      this.toast(tr('試煉未竟', 'Trial unfinished'), tr('命只剩一點，玄武收了' + (t ? JING[t.id].shade : '影子') + '，替你鎖住命 ' + TRIAL_LOCK + ' 息（這段時間走進任何地界就不算了）。不要氣餒，再接再厲。', 'Your life was down to a sliver, so the Black Tortoise took back ' + (t ? tn(JING[t.id].shade) : 'the shadow') + ' and locked your life for ' + TRIAL_LOCK + ' seconds (walking into any territory ends the lock). Don’t lose heart; try again.'), 10000);
    }
    inBossLand(x, y) { const p = this.player; return Object.keys(BOSSES).some(id => { if ((p.bosses || {})[id]) return false; const z = this.bossZone(id); return !!z && Math.hypot(x - z.x, y - z.y) <= BOSSES[id].r; }); }   // (x, y) 在不在還沒斃的大魔王地界裡
    inGround() {         // 站在哪一塊地界裡（玄洲不算）：四方地界照 G.zones 的 r，大魔王的地界照 BOSSES[].r
      const p = this.player;
      for (const z of G.zones(this.seed)) if (z.id !== '玄武' && Math.hypot(p.x - z.x, p.y - z.y) <= z.r) return true;
      for (const id in BOSSES) { const bz = this.bossZone(id); if (Math.hypot(p.x - bz.x, p.y - bz.y) <= BOSSES[id].r) return true; }
      return false;
    }
    placePavilion(force) {   // 惜字亭：出生點附近、照原本的底稿找一格平地（現在也還是平地），四周八格都走得過，不擋路；由近到遠照固定的順序找。force：還願一定要有亭（v0.9.10），找不到就放寬
      const p = this.player, w = this.world; if (p.pavilion && w.get(p.pavilion.x, p.pavilion.y) === '亭') return p.pavilion;
      const at = this.pavilionSpot(); if (at || !force) return at;
      const sp = this.spawn, flat = (x, y) => { const d = DB[w.get(x, y)]; return d && d.walk > 0 && d.kind !== 'water' && d.kind !== 'object' && d.kind !== 'place' && !d.bog && !w.stele(x, y) && !this.ents.at(x, y) && !(x === p.x && y === p.y); };
      for (const strict of [true, false]) for (let r = 1; r <= 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {   // 先找現在是平地、四周走得過的；再不行，只要那一格走得上去
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = sp.x + dx, y = sp.y + dy; if (!flat(x, y) || (strict && !N8.every(([ax, ay]) => { const d = DB[w.get(x + ax, y + ay)]; return d && d.walk > 0 && d.kind !== 'water'; }))) continue;
        w.set(x, y, '亭'); p.pavilion = { x, y }; return p.pavilion;
      }
      return null;
    }
    pavilionSpot() {
      const p = this.player, w = this.world;
      const sp = this.spawn, plain = '草土花';
      const ok = (x, y) => {
        if (plain.indexOf(G.oldTile(x, y, this.seed)) < 0 || plain.indexOf(w.get(x, y)) < 0 || w.stele(x, y) || this.ents.at(x, y) || (x === p.x && y === p.y)) return false;
        for (const [dx, dy] of N8) { const ch = w.get(x + dx, y + dy), d = DB[ch]; if (!(d.walk > 0) || d.kind === 'water' || d.kind === 'object' || d.kind === 'place' || d.bog) return false; }
        return true;
      };
      for (let r = PAVILION_R[0]; r <= PAVILION_R[1]; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = sp.x + dx, y = sp.y + dy; if (ok(x, y)) { w.set(x, y, '亭'); p.pavilion = { x, y }; return p.pavilion; }
      }
      return null;
    }
    wishAt() {           // 惜字亭前按 E：許願（一次）；許過了就說一聲，還願等斃了共工（v0.9.10 起斃了共工就在這裡還願）
      const p = this.player;
      if ((p.bosses || {})['共工'] && !p.redeemed) { this.redeemAsk(); return; }
      if (!p.xuan && !p.redeemed) { this.talk(tr('惜字亭', 'Pavilion of Cherished Words'), [tr('一座小小的磚亭，亭裡有一爐灰。', 'A small brick pavilion with a burner of ash inside.')], [{ label: tr('好', 'All right'), fn: null }]); return; }
      if (p.wish) {   // 許過願：可以把殘體送進亭裡焚化，九塊換兩塊鎢鋼（v0.8.9）
        const n = this.shardCount();
        const r = p.redeemed, said = tr(r ? (r.late ? '你在第 ' + r.day + ' 日補許了願，當下就還了：' : '你在第 ' + p.wish.day + ' 日許的願，第 ' + r.day + ' 日還了：') + WISH_TEXT + '紙平了。' : '你在第 ' + p.wish.day + ' 日許過願：' + WISH_TEXT, r ? (r.late ? 'On day ' + r.day + ' you made your vow late and fulfilled it at once: ' : 'You made your vow on day ' + p.wish.day + ' and fulfilled it on day ' + r.day + ': ') + WISH_EN + ' The paper lies flat.' : 'On day ' + p.wish.day + ' you made a vow here: ' + WISH_EN);
        this.talk(tr('惜字亭', 'Pavilion of Cherished Words'), [tr('亭裡那爐灰還溫著。' + said, 'The ash in the burner is still warm. ' + said), r ? '' : tr('還願要等紙平了：斃了共工，再回來。', 'To fulfil the vow, the paper must lie flat: slay Gonggong, then come back.'), tr('小魔王留下的殘體，也是寫壞了的字。送進亭裡焚化，九塊（哪一種都行，混著也行）換兩塊鎢鋼。囊裡殘體共 ' + n + ' 塊。', 'The remains lesser demons leave behind are words written wrong, too. Burn them in the pavilion: 9 pieces (any kind, mixed is fine) for 2 tungsten steel. You have ' + EN.pl(n, 'piece') + ' of remains in your bag.')].filter(Boolean),
          [{ label: tr('焚九塊殘體，換兩塊鎢鋼', 'Burn 9 remains for 2 tungsten steel'), off: n < BURN_SHARDS, fn: () => this.burnAsk() }, { label: tr('寫一個地名（傳送）', 'Write a place name (travel)'), fn: () => this.openTele('home') }].concat(r ? [{ label: tr('再讀一遍結語', 'Read the epilogue again'), fn: () => this.showEnding() }] : [], [{ label: tr('好', 'All right'), fn: null }])); return; }
      this.talk(tr('惜字亭', 'Pavilion of Cherished Words'), [tr('一座小小的磚亭，亭裡有一爐灰。寫過字的紙不隨便丟，送到這裡焚化，叫敬惜字紙。', 'A small brick pavilion with a burner of ash inside. Paper that has been written on is never thrown away carelessly; it is brought here and burned. This is called cherishing the written page.'), tr('玄武要你在這裡許個願。保自己：你也是墨寫的。保那孩子的話：你一路讀過來的。守信：願是你自己許的。', 'The Black Tortoise wants you to make a vow here. Protect yourself: you, too, are written in ink. Protect the child’s words: you have read them all along the way. Keep faith: the vow is your own.')],
        [{ label: tr('許願：' + WISH_TEXT, 'Make the vow: ' + WISH_EN), fn: () => this.makeWish() }, { label: tr('寫一個地名（傳送）', 'Write a place name (travel)'), fn: () => this.openTele('home') }, { label: tr('先不', 'Not now'), fn: null }]);
    }
    shardCount() { return SHARD_KINDS.reduce((a, k) => a + this.count(k), 0); }
    burnPlan() {         // 先燒哪幾塊：求教過那隻神獸的殘體先燒（信物用不著了），再燒多的那種
      const p = this.player, used = { '蜃殘體': p.azure, '鑿齒殘體': p.bai, '蠱雕殘體': p.zhu }, order = SHARD_KINDS.slice().sort((a, b) => (used[b] ? 1 : 0) - (used[a] ? 1 : 0) || this.count(b) - this.count(a));
      const plan = {}; let left = BURN_SHARDS; for (const k of order) { const t = Math.min(left, this.count(k)); if (t) { plan[k] = t; left -= t; } }
      return left ? null : plan;
    }
    burnAsk() {          // 焚之前問一聲：寫明燒哪幾塊、各剩幾塊（熬蜃珠、鑄虎符、煉朱羽各要九塊）
      const plan = this.burnPlan(); if (!plan) { this.message(tr('殘體不夠九塊。', 'You need nine pieces of remains.')); return; }
      const lines = Object.keys(plan).map(k => tr(k + ' ' + plan[k] + ' 塊（燒完剩 ' + (this.count(k) - plan[k]) + '）', plan[k] + ' ' + tn(k) + ' (' + (this.count(k) - plan[k]) + ' left afterwards)'));
      this.talk(tr('惜字亭', 'Pavilion of Cherished Words'), [tr('要焚：' + lines.join('、') + '。', 'To burn: ' + lines.join(', ') + '.'), tr('熬蜃珠、鑄虎符、煉朱羽各要同一種殘體九塊；焚了就沒了。', 'A mirage pearl, a tiger tally and a vermilion plume each need 9 remains of one kind; once burned, the remains are gone.')], [{ label: tr('焚', 'Burn'), fn: () => this.burnShards() }, { label: tr('先不', 'Not now'), fn: null }]);
    }
    burnShards() {
      const plan = this.burnPlan(); if (!plan) { this.message(tr('殘體不夠九塊。', 'You need nine pieces of remains.')); return; }
      for (const k in plan) this.removeItem(k, plan[k]);
      const at = this.giveNear('鎢鋼', BURN_TUNG);
      this.fx.push({ type: 'float', x: this.player.x, y: this.player.y, text: '焚', color: G.INK.red, t: 0, dur: 1.2 });
      this.toast(tr('敬惜字紙', 'Cherish the written page'), tr('九塊殘體在亭裡化成灰，灰裡剩下兩塊鎢鋼' + (at ? '（囊滿了，用小囊包著擱在' + at.where + '）' : '') + '。', 'The 9 pieces of remains burn to ash in the pavilion, and in the ash lie 2 pieces of tungsten steel' + (at ? ' (your bag is full, so they were wrapped in a small bag and left ' + tn(at.where) + ')' : '') + '.'), 8000); SFX.fuse(); this.buildBag(); this.save();
    }
    makeWish() {
      const p = this.player; p.wish = { day: this.day(), diff: this.diff.key }; const got = this.addCourage(WISH_COUR, 'other');
      this.toast(tr('許願', 'A vow'), EN.on ? '“I will not let a single word on this paper wash away.” Your vow is made.' + (got > 0 ? ' Courage +' + fmt(this.shown('cour', got)) + '.' : '') + ' Defeat Gonggong, then come back here to fulfil your vow.' : WISH_TEXT + '願許下了。' + (got > 0 ? '膽氣 +' + fmt(this.shown('cour', got)) + '。' : '') + '打贏共工，再回到這裡還願。', 10000); SFX.learn(); this.save();
    }
    // ---------- 還願（v0.9.10 使用者定，設計稿〈〇〉6）：斃了共工回惜字亭還願——紙平了，四角有四象壓著；一頁結語、這一局的回顧，按繼續照常玩 ----------
    // 沒許過願的：亭一定立起來（斃共工時、讀舊存檔時），補許即還，結語少「守信」那一段
    redeemAsk() {
      const p = this.player, w = p.wish;
      const tele = { label: tr('寫一個地名（傳送）', 'Write a place name (travel)'), fn: () => this.openTele('home') };   // v0.9.14 自查：還沒還願時亭照樣傳送得了
      if (w) this.talk(tr('惜字亭', 'Pavilion of Cherished Words'), [tr('亭裡那爐灰還溫著。你在第 ' + w.day + ' 日在這裡許過願：' + WISH_TEXT, 'The ash in the burner is still warm. On day ' + w.day + ' you made a vow here: ' + WISH_EN), tr('共工斃了，紙平了。', 'Gonggong is slain, and the paper lies flat.')], [{ label: tr('還願', 'Fulfil the vow'), fn: () => this.redeem(false) }, { label: tr('焚九塊殘體，換兩塊鎢鋼', 'Burn 9 remains for 2 tungsten steel'), off: this.shardCount() < BURN_SHARDS, fn: () => this.burnAsk() }, tele, { label: tr('先不', 'Not now'), fn: null }]);
      else this.talk(tr('惜字亭', 'Pavilion of Cherished Words'), [tr('一座小小的磚亭，亭裡有一爐灰。寫過字的紙不隨便丟，送到這裡焚化，叫敬惜字紙。', 'A small brick pavilion with a burner of ash inside. Paper that has been written on is never thrown away carelessly; it is brought here and burned. This is called cherishing the written page.'), tr((p.xuan ? '玄武叫你在這裡許個願，你一直沒來。' : '你沒在這裡許過願。') + '共工已經斃了，紙平了。', (p.xuan ? 'The Black Tortoise told you to make a vow here, but you never came. ' : 'You never made a vow here. ') + 'Gonggong is already slain, and the paper lies flat.'), tr('補許一個願，當下就還。', 'Make a vow now, and it is fulfilled at once.')],
        [{ label: tr('補許即還：' + WISH_TEXT, 'Vow and fulfil at once: ' + WISH_EN), fn: () => this.redeem(true) }, tele, { label: tr('先不', 'Not now'), fn: null }]);
    }
    redeem(late) {
      const p = this.player, day = this.day(); if (p.redeemed) return;
      if (late) p.wish = { day, diff: this.diff.key, late: true };   // 補許：許了當下就還（不給許願的膽氣）
      p.redeemed = { day, diff: this.diff.key, late: !!late };
      p.feats = p.feats || []; p.feats.push({ id: '還願', text: '還願 · ' + (late ? '補許即還' : '第 ' + p.wish.day + ' 日許、第 ' + day + ' 日還') + ' · ' + this.diff.name, day });
      this.fx.push({ type: 'float', x: p.x, y: p.y - 0.6, text: '願', color: G.INK.red, t: 0, dur: 1.6 }); SFX.learn(); this.renderer.shake = 0.3;
      this.save(); this.showEnding();
    }
    grantKey(day, diff) {      // 下一章的鑰（v0.9.11 使用者定）：斃了共工就給，還願不還願都一樣；不佔囊、死了也不掉（記在身上，不是囊裡的東西）。下一章還沒寫成，現在只記著
      const p = this.player; if (p.key2) return false;
      p.key2 = { day: day || this.day(), diff: diff || this.diff.key }; return true;
    }
    placePillarStele() {   // 天柱下的碑（v0.9.13）：不周山盆地的中心附近，找一格走得上去的陸地立碑；記在 p.gongStele（執行時立的碑不在生成的碑表裡，讀檔照這一筆認）
      const p = this.player, w = this.world; if (p.gongStele && w.get(p.gongStele.x, p.gongStele.y) === '碑') return p.gongStele;
      const z = this.bossZone('共工'); if (!z) return null;
      const flat = (x, y) => { const d = DB[w.get(x, y)]; return d && d.walk > 0 && d.kind !== 'water' && d.kind !== 'object' && d.kind !== 'place' && d.kind !== 'fire' && !d.bog; };
      const ok = (x, y) => flat(x, y) && !w.stele(x, y) && !this.ents.at(x, y) && !(x === p.x && y === p.y) && N8.filter(([dx, dy]) => flat(x + dx, y + dy)).length >= 5;
      const at = this.nearestTile(z.x, z.y, ok, 40); if (!at) return null;
      w.set(at[0], at[1], '碑'); p.gongStele = { x: at[0], y: at[1] }; return p.gongStele;
    }
    readPillarStele() {
      $('read-title').textContent = tf(PILLAR_STELE, 'title'); $('read-text').textContent = tf(PILLAR_STELE, 'text');
      $('read').querySelector('.panel').classList.add('rubbing'); $('read').classList.remove('hidden'); this.keys.clear();
    }
    keyText() { return tr('不周山天柱折斷的裂口，垂下一截斷了的<b>' + KEY2.name + '</b>，往紙的背面去——' + KEY2.line + '這是通往下一章的鑰：不佔囊，死了也不會掉。下一章還沒寫成。' + (this.player.gongStele ? '裂口旁立著一塊碑。' : ''), 'From the rift where the pillar of heaven on Buzhou Mountain broke, a snapped length of <b>' + tn(KEY2.name) + '</b> hangs down towards the back of the paper. ' + tf(KEY2, 'line') + ' It is the key to the next chapter: it takes no bag space and is never lost when you die. The next chapter is not yet written.' + (this.player.gongStele ? ' A stele stands beside the rift.' : '')); }
    endingText() {       // 結語（v0.9.10，我先擬，使用者再改）：補許即還的沒有「守信」那一段；全程宗師、誰也不靠的多一句；最後一句照設計稿
      const p = this.player, r = p.redeemed || {}, w = p.wish || {}, out = [];
      out.push(tr('你把手伸進亭裡那爐灰。灰是溫的。', 'You reach into the burner of ash in the pavilion. The ash is warm.'));
      out.push(tr('西北不再翹，東南不再沉。共工倒在不周山的盆地裡；水停在該停的地方，墨乾了，字一個一個立住了。', 'The northwest no longer curls up; the southeast no longer sinks. Gonggong lies fallen in the basin of Buzhou Mountain; the water rests where it should, the ink has dried, and the words stand firm, one by one.'));
      out.push(tr('紙的四角各壓著一塊鎮紙：東邊青龍，西邊白虎，南邊朱雀，北邊玄武。〈覽冥訓〉說：「斷鼇足以立四極。」這張紙上，立四極的是你。', 'Each corner of the paper is held down by a paperweight: the Azure Dragon in the east, the White Tiger in the west, the Vermilion Bird in the south, the Black Tortoise in the north. The Huainanzi says: <span data-han>「斷鼇足以立四極。」</span> — “She cut off the great turtle’s legs to set up the four pillars.” On this paper, the one who set up the four pillars is you.'));
      out.push(tr('你也是墨寫的。紙要是洗白了，先化掉的就是你這個「人」。現在你還站在這裡，影子落在紙上，是黑的。', 'You are written in ink too. If the paper were washed blank, the first thing to dissolve would be you, this <span data-han>人</span>. Yet here you still stand, and the shadow you cast on the paper is black.'));
      out.push(tr('那孩子的話也都還在：塔上被硃筆圈起來的「望」，錯字砌成的磚，還有燈塔下那個寫在你心裡的名字。你一路讀過來，一個字也沒有化。', 'The child’s words are all still here too: the <span data-han>望</span> circled in vermilion on the tower, the bricks built of miswritten characters, and the name beneath the lighthouse that is written in your heart. You read them all along the way, and not one word has washed away.'));
      if (!r.late) out.push(tr('願是你第 ' + w.day + ' 日在這裡許的。那時你還不知道共工有多大。說了，就做到了。', 'You made the vow here on day ' + w.day + '. Back then you didn’t know how great Gonggong was. You said it, and you did it.'));
      out.push(tr('修蛇、封豨、大風都不在了。蜃照舊在海上吐霧，鑿齒照舊守著西邊的島，蠱雕照舊在南邊的天上哭——紙平了，紙上的東西照舊活著。', 'Xiushe, Fengxi and Dafeng are gone. The Shen still breathe fog over the sea, the Zaochi still guard the western isles, the Gudiao still cry in the southern sky: the paper lies flat, and what lives on it lives on.'));
      out.push(tr('天黑了照樣要點燈，餓了照樣要吃。一切都還在，又好像一切都已經過去。', 'When it gets dark you still light the lamp; when you are hungry you still eat. Everything is still here, and yet it feels as if everything has passed.'));
      if (p.gold) out.push(tr('從頭到尾，你誰也沒靠。你身上的「人」是金色的，像先生拿泥金又描了一遍。', 'From first to last, you relied on no one. The <span data-han>人</span> that is you is golden, as if the teacher had traced it over again in gold.'));
      out.push(tr('北方的雪停了，牠很久沒有動。', 'The snow in the north has stopped. It has not moved for a long time.'));
      return out;
    }
    recapHtml() {        // 這一局的回顧：島、難度、日子、膽氣、死、斃敵；大魔王照斃的先後；經卷、玄甲、求教；願
      const p = this.player, bs = p.bosses || {}, r = p.redeemed || {}, row = (k, v) => '<tr><th>' + k + '</th><td>' + v + '</td></tr>';
      const ids = Object.keys(bs).sort((a, b) => (bs[a].day || 0) - (bs[b].day || 0));
      const boss = ids.map(id => { const b = bs[id], B = BOSSES[id]; return tr('<li><b>' + (B ? B.feat : id) + '</b>　第 ' + b.day + ' 日 · ' + (Object.prototype.hasOwnProperty.call(DIFF, b.diff) ? DIFF[b.diff] : this.diff).name + ' · ' + (b.solo ? '獨力' : '有神獸護駕') + (id === '共工' && b.k ? ' · 共工 +' + Math.round((b.k - 1) * 100) + '%' : b.buff ? ' · +' + Math.round(b.buff * (b.step || 0.1) * 100) + '%' : '') + (b.jing === false ? ' · 無經' : ' · 拿著經') + '</li>', '<li><b>' + tn(B ? B.feat : id) + '</b> — day ' + b.day + ' · ' + tn((Object.prototype.hasOwnProperty.call(DIFF, b.diff) ? DIFF[b.diff] : this.diff).name) + ' · ' + (b.solo ? 'alone' : 'with guardian aid') + (id === '共工' && b.k ? ' · Gonggong +' + Math.round((b.k - 1) * 100) + '%' : b.buff ? ' · +' + Math.round(b.buff * (b.step || 0.1) * 100) + '%' : '') + (b.jing === false ? ' · no scroll' : ' · with its scroll') + '</li>'); }).join('');
      const learned = [['azure', '青龍'], ['bai', '白虎'], ['zhu', '朱雀']].filter(([k]) => p[k]).map(([, n]) => n);
      const taken = (p.scrolls || []).filter(x => !x.lost).length;
      return '<table class="recap">' + row(tr('島', 'Island', '島'), tr('#' + this.seed + ' · ' + this.diff.name + (p.hardOnly ? '（從頭到尾都選宗師）' : ''), '#' + this.seed + ' · ' + tn(this.diff.name) + (p.hardOnly ? ' (Grandmaster from start to finish)' : '')))
        + row(tr('日子', 'Days'), tr('第 ' + this.day() + ' 日 · 睡過 ' + (this.stats.nights || 0) + ' 夜', 'Day ' + this.day() + ' · slept ' + EN.pl(this.stats.nights || 0, 'night'))) + row(tr('膽氣', 'Courage'), this.test ? '∞' : tr('第 ' + this.level() + ' 重', 'tier ' + this.level())) + row(tr('死', 'Deaths'), tr(p.deaths ? p.deaths + ' 次' : '一次也沒死', p.deaths ? String(p.deaths) : 'not once')) + row(tr('斃敵', 'Slain'), tr((this.stats.kills || 0) + ' 隻', String(this.stats.kills || 0)))
        + row(tr('經卷', 'Scrolls'), tr((taken ? '取過 ' + taken + ' 卷' : '一卷也沒取') + (this.missCount() ? '，黑叉 ' + this.missCount() + ' 個' : '') + (this.xuanLayers() ? '；玄甲 ' + this.xuanLayers() + ' 層' : ''), (taken ? 'took ' + EN.pl(taken, 'scroll') : 'took none') + (this.missCount() ? ', ' + EN.pl(this.missCount(), 'black cross', 'black crosses') : '') + (this.xuanLayers() ? '; Black Shell, ' + EN.pl(this.xuanLayers(), 'layer') : '')))
        + row(tr('求教', 'Learned from'), tr(learned.length ? learned.join('、') : '誰也沒求教', learned.length ? learned.map(n => tn(n)).join(', ') : 'no one')) + row(tr('願', 'Vow'), tr(r.late ? '第 ' + r.day + ' 日補許即還' : '第 ' + (p.wish || {}).day + ' 日許、第 ' + r.day + ' 日還', r.late ? 'made and fulfilled at once on day ' + r.day : 'made on day ' + (p.wish || {}).day + ', fulfilled on day ' + r.day)) + (p.key2 ? row(tr('下一章', 'Next chapter'), tr('第 ' + p.key2.day + ' 日得一' + KEY2.unit + KEY2.name + '（通往下一章的鑰，下一章還沒寫成）', 'Day ' + p.key2.day + ': gained a length of ' + tn(KEY2.name) + ' (the key to the next chapter, which is not written yet)')) : '')
        + '</table><ul class="recap-boss">' + boss + '</ul>' + (p.gold ? tr('<p class="gold"><b>服了？服了！</b>——從頭到尾都選宗師，誰也不靠。</p>', '<p class="gold"><b>Convinced? Convinced!</b> — Grandmaster from start to finish, relying on no one.</p>') : '');
    }
    // ---------- 試玩服（v0.9.38 使用者定：Steam 免費試玩＝第一章的前面一點點）----------
    // 只有本島，玩到魄來的頭一夜過完、次日天亮就停在「待續」（v0.9.73 使用者定甲：照難度，逍遙十八、初履十五、人間十二、宗師九夜；原本一律十三夜）；
    // 造不了船、放不了船、上不了船。server.js 寫 demo: {}（寫了 nights 就照它），網址 ?demo=1 也行（冒煙測試）。
    // 存檔照常寫在同一格、同一個格式：完整版讀得進來，就從那個早晨接著玩。
    demo() { return !this.test && SERVER.demo ? SERVER.demo : null; }
    demoNights() { const d = this.demo(); return d ? (d.nights | 0) || this.diff.ghost : 0; }
    demoOver() { const n = this.demoNights(); return !!n && (this.nightNo() > n || (this.day() > n && !this.isNight())); }
    demoNoSea(what) { if (!this.demo()) return false; this.message(tr('試玩只有本島，' + what + '——渡海在完整版。', 'The demo has only the home island, so ' + ({ '放不了船': 'you can’t launch a boat', '撐不了船': 'you can’t launch a boat from the water', '造不了船': 'you can’t build a boat', '上不了船': 'you can’t board a boat' }[what] || what) + '. Crossing the sea is in the full game.')); SFX.fail(); return true; }
    demoShip(r) { return !!this.demo() && !!r && !!r.out && !!G.SHIPS[r.out]; }   // 這一列是不是造船
    demoTick() {   // 最後一夜說一聲
      const p = this.player, n = this.demoNights();
      if (this.nightNo() === n && this.isNight() && !(p.warned || {}).demoLast) { (p.warned || (p.warned = {})).demoLast = true; this.toast(tr('試玩的最後一夜', 'The demo’s last night'), tr('第' + CAL.cn(n) + '夜。天一亮，試玩就到這裡；存檔會留著。', 'Night ' + n + '. When day breaks, the demo ends here; your save will be kept.'), 9000); }
    }
    demoEnd() {
      for (const id of this.achScan()) this.achQ.push(id); this.achNext();   // 試玩的最後一夜也算（待旦）
      const p = this.player; this.demoDone = true; this.paused = true; this.keys.clear(); this.action = null; if (this.stopWalk) this.stopWalk();
      for (const id of ['pause', 'craft', 'journal', 'map', 'help', 'nong']) { const el = $(id); if (el) el.classList.add('hidden'); }
      this.userPaused = false; if (this.warnOpen && this.closeWarn) this.closeWarn(); this.paused = true;
      this.save();
      const n = this.demoNights(), row = (k, v) => '<tr><th>' + k + '</th><td>' + v + '</td></tr>';
      $('demoend-text').innerHTML = [tr('第' + CAL.cn(n) + '夜過去了，天亮了。試玩就到這裡。', 'Night ' + n + ' is over, and day breaks. This is where the demo ends.'), tr('海的那一邊還有吞霧的蜃、東海的青龍、四方的大魔王，還有西北不周山上的共工。本島洞裡那片青鱗，指的就是東海。', 'Beyond the sea are fog-swallowing Shen, the Azure Dragon of the East Sea, the great demons of the four quarters, and Gonggong on Buzhou Mountain in the northwest. The azure scale in the cave on your home island points to the East Sea.'), tr('本島的木頭夠造一艘孤帆；完整版裡，膽氣夠了就出海。', 'Your home island has enough wood for a skiff; in the full game, once your courage is high enough, you put out to sea.'), tr('完整的第一章會在 Steam 上架。', 'The full first chapter is coming to Steam.')].map(x => '<p>' + x + '</p>').join('');
      $('demoend-recap').innerHTML = '<table class="recap">' + row(tr('島', 'Island', '島'), '#' + this.seed + ' · ' + tn(this.diff.name)) + row(tr('日子', 'Days'), tr('第 ' + this.day() + ' 日 · 睡過 ' + (this.stats.nights || 0) + ' 夜', 'Day ' + this.day() + ' · ' + EN.pl(this.stats.nights || 0, 'night') + ' slept')) + row(tr('膽氣', 'Courage'), tr('第 ' + this.level() + ' 重', 'tier ' + this.level())) + row(tr('死', 'Deaths'), tr(p.deaths ? p.deaths + ' 次' : '一次也沒死', p.deaths ? String(p.deaths) : 'none')) + row(tr('斃敵', 'Slain'), tr((this.stats.kills || 0) + ' 隻', String(this.stats.kills || 0))) + '</table>';
      $('demoend').classList.remove('hidden');
    }
    showEnding() {
      const p = this.player; if (!p.redeemed) return;
      this.endingOpen = true; this.paused = true; this.keys.clear(); this.action = null; if (this.stopWalk) this.stopWalk();
      $('ending-text').innerHTML = this.endingText().map(x => '<p>' + x + '</p>').join(''); $('ending-recap').innerHTML = this.recapHtml();
      $('ending').classList.remove('hidden'); $('ending').scrollTop = 0; const pn = $('ending').querySelector('.panel'); if (pn) pn.scrollTop = 0;
    }
    closeEnding() {
      if (!this.endingOpen) return; this.endingOpen = false; $('ending').classList.add('hidden'); this.paused = false;
      if (!this.player.warned.redeemed) { this.player.warned.redeemed = true; this.toast(tr('照常過日子', 'Life goes on'), tr('大魔王都沒了，蜃、鑿齒、蠱雕、畢方照舊在。大地圖的四邊有四象壓著；結語記在見聞錄（J）的「願」裡，也可以回惜字亭再讀一遍。', 'The great demons are gone, but the Shen, Zaochi, Gudiao and Bifang remain. The Four Symbols hold down the edges of the big map; the closing words are kept on the “Vow” page of the journal (J), and you can read them again at the Pavilion of Cherished Words.'), 10000); }
    }
    toothLand() {        // 人在不在西邊的外島上（v0.8.5）：鑿齒只在這裡走出來；四方地界與本島不算
      const p = this.player, w = this.world; if (p.sailing || p.swimming || DB[w.get(p.x, p.y)].kind === 'water' || G.zoneAt(p.x, p.y, this.seed)) return false;
      const isl = G.isleOf(p.x, p.y, this.seed); return !!isl && isl.cx < -toothWest();
    }
    phoenixCalm() { const p = this.player; return !!p.zhu || this.has('朱羽'); }   // 朱雀肯不肯讓人近（v0.8.6）
    phoenixShy(e) { const now = this.world.time; if (now - (e.shyAt || -99) < 12) return; e.shyAt = now; this.message(tr('朱雀撲著翅膀飛開了——沒帶朱羽，牠不讓人近。', 'The Vermilion Bird flaps away: without ' + EN.a(tn('朱羽')) + ' it won’t let you near.')); }
    harpySky() {         // 人在不在南邊（v0.8.6）：本島以南 HARPY_SOUTH 格外（v0.9.5 前三百、後一百九十），海上或外島上；四方地界裡不算
      const p = this.player; return p.y > harpySouth() && !G.zoneAt(p.x, p.y, this.seed);
    }
    harpyRose(m) { const p = this.player, dx = m.x - p.x, dy = m.y - p.y; this.toast(tr('蠱雕！', 'Gudiao!'), tr(this.dirName(dx, dy) + '約 ' + Math.round(Math.hypot(dx, dy)) + ' 步，天上有嬰兒在哭——是蠱雕。牠在高處盤旋時只有彈弓與青冥落羽打得到；等牠撲下來貼著你，再出手。', 'About ' + Math.round(Math.hypot(dx, dy)) + ' steps to the ' + this.dirName(dx, dy) + ', a baby is crying in the sky: it’s a Gudiao. While it circles high, only the slingshot and Feather of the Azure Void can reach it; wait until it swoops down onto you, then strike.')); SFX.beast('雕'); }
    harpyCry(e) {        // 蠱雕的啼（v0.8.6）：心——愜意掉（朱雀的氣順少四分之一），懼一息多出不了手
      const p = this.player; if (p.dead) return;
      const d = this.hurt((HARPY_CRY[this.tier()] || HARPY_CRY.normal) * this.miniK(e), '心', { name: '蠱雕' });
      p.fearT = Math.max(p.fearT || 0, HARPY_FEAR[this.tier()] || HARPY_FEAR.normal); SFX.beast('雕');
      this.fx.push({ type: 'float', x: e.x, y: e.y, text: '哇', color: G.INK.red, t: 0, dur: 1.1 });
      this.message(EN.on ? 'The Gudiao cries like a baby, and your heart lurches (dread): ease −' + this.shown('san', d) + ', and fear stays your hand for a moment.' : '蠱雕一聲啼，像嬰兒在哭——心裡一慌（心）：愜意 −' + this.shown('san', d) + '，懼得一時出不了手。');
    }
    fireIsle() {         // 人在不在火島上（v0.8.25）：畢方只在這裡跳出來；四方地界與本島不算
      const p = this.player, w = this.world; if (p.sailing || p.swimming || DB[w.get(p.x, p.y)].kind === 'water' || G.zoneAt(p.x, p.y, this.seed)) return false;
      const isl = G.isleOf(p.x, p.y, this.seed); return !!isl && isl.kind === '火';
    }
    birdRose(m) { const p = this.player, dx = m.x - p.x, dy = m.y - p.y; this.toast(tr('畢方！', 'Bifang!'), tr(this.dirName(dx, dy) + '約 ' + Math.round(Math.hypot(dx, dy)) + ' 步，一隻腳跳著過來——是畢方。牠落腳的地方就起火（訛火），別踩；隔一陣一聲鳴，你身邊冒出的圈，一息後也燒起來。', 'About ' + Math.round(Math.hypot(dx, dy)) + ' steps to the ' + this.dirName(dx, dy) + ', something comes hopping on one leg: a Bifang. Wherever it lands, fire springs up (false fire); don’t step there. Every so often it cries out, and the rings that appear around you catch fire a second later.')); SFX.beast('畢'); }
    falseFire(x, y) {    // 訛火（v0.8.25）：這一格燒 FIRE_T 息；水上燒不起來
      const d = DB[this.world.get(x, y)]; if (!d || d.kind === 'water') return;
      this.fires = this.fires || []; const f = this.fires.find(o => o.x === x && o.y === y); if (f) f.t = FIRE_T; else this.fires.push({ x, y, t: FIRE_T });
    }
    birdCry(e) {         // 畢方一聲鳴：你腳下與身邊共三處先冒圈，一息後燒起來
      const p = this.player; if (p.dead || p.sailing || p.swimming) return;
      const cells = [[p.x, p.y]];
      for (let k = 0; k < 24 && cells.length < FIRE_RAIN_N; k++) { const x = p.x + Math.round(Math.random() * 2 - 1), y = p.y + Math.round(Math.random() * 2 - 1); if (!cells.some(([a, b]) => a === x && b === y) && DB[this.world.get(x, y)].kind !== 'water') cells.push([x, y]); }
      this.fireMarks = (this.fireMarks || []).concat(cells.map(([x, y]) => ({ x, y, t: FIRE_MARK_T })));
      SFX.beast('畢'); this.fx.push({ type: 'float', x: e.x, y: e.y, text: '鳴', color: G.INK.red, t: 0, dur: 1.1 });
      this.message(tr('畢方一聲鳴——你身邊冒出 ' + cells.length + ' 個圈，一息後燒起來（訛火），快走開！', 'The Bifang cries out: ' + EN.pl(cells.length, 'ring') + (cells.length === 1 ? ' appears' : ' appear') + ' around you and will burst into flame in a second (false fire). Move!'));
    }
    fireTick(dt) {       // 訛火：圈到時燒起來；燒著的格子踩上去灼傷（不打折），FIRE_T 息後熄
      const p = this.player;
      if (this.fireMarks && this.fireMarks.length) { for (const m of this.fireMarks) m.t -= dt; for (const m of this.fireMarks) if (m.t <= 0) this.falseFire(m.x, m.y); this.fireMarks = this.fireMarks.filter(m => m.t > 0); }
      if (!this.fires || !this.fires.length) return;
      for (const f of this.fires) f.t -= dt; this.fires = this.fires.filter(f => f.t > 0);
      if (p.sailing || p.swimming || p.dead || !this.fires.some(f => f.x === p.x && f.y === p.y)) return;
      this.hurt(FIRE_BURN * dt * (this.diff.miniDmg || 1), '灼', { name: '訛火' }); p.hurtT = Math.max(p.hurtT, 1);   // 逍遙打九折（v0.9.72）；v0.9.73 把被吃進註解的 hurtT 挪回來
      if (!p.warned.falseFire) { p.warned.falseFire = true; this.toast(tr('訛火', 'False fire'), tr('畢方落腳的地方燒起來了，站在上面灼傷，每息 −' + FIRE_BURN + '。走開就好，' + FIRE_T + ' 息後自己熄。', 'The ground where the Bifang landed is burning; standing on it burns you, −' + FIRE_BURN + ' per second. Just step off: it goes out by itself after ' + FIRE_T + ' seconds.')); }
    }
    toothRose(m) { const p = this.player, dx = m.x - p.x, dy = m.y - p.y; this.toast(tr('鑿齒！', 'Zaochi!'), tr(this.dirName(dx, dy) + '約 ' + Math.round(Math.hypot(dx, dy)) + ' 步，有鑿石頭的聲音——是鑿齒。牠面朝哪邊盾就在哪邊，正面打只有一成傷；牠轉身慢，繞到身側背後再打。', 'About ' + Math.round(Math.hypot(dx, dy)) + ' steps to the ' + this.dirName(dx, dy) + ', there’s a sound of chiselling stone: a Zaochi. Its shield is always on the side it faces, and a blow from the front does only a tenth of the damage; it turns slowly, so circle to its side or back.')); SFX.beast('齒'); }
    tigerRoar(e) {       // 白虎的嘯（v0.8.5）：沒帶虎符、還沒求教的人進了六格，一聲嘯，地跟著抖——震（站在台、棧、船上不受）
      const p = this.player; if (p.bai || p.dead || this.has('虎符')) return false;
      SFX.tiger(); this.renderer.shake = 0.6; this.fx.push({ type: 'write', x: e.x, y: e.y, ch: '嘯', color: G.INK.red, t: 0, dur: 0.8 });
      const d = this.hurt(TIGER_ROAR[this.tier()] || TIGER_ROAR.normal, '震', { name: '白虎', big: true });
      if (d > 0) p.hurtT = Math.max(p.hurtT, 3);
      this.message(EN.on ? 'The White Tiger roars and the ground shakes' + (d > 0 ? ' (quake)! Life −' + this.shown('hurt', d) + '.' : ', but you are standing on ' + (p.sailing ? 'a boat' : EN.a(tnT(this.world.get(p.x, p.y)))) + ' and the quake can’t reach you.') + ' “Bring me the tiger tally.”' : '白虎一聲嘯，地跟著抖' + (d > 0 ? '（震）！命 −' + this.shown('hurt', d) + '。' : '，可你站在' + (p.sailing ? '船' : this.world.get(p.x, p.y)) + '上，震不上來。') + '「拿虎符來。」');
      return true;
    }
    seaMonsterRose(m) { const p = this.player, dx = m.x - p.x, dy = m.y - p.y; this.toast(tr('蜃！', 'Shen!'), tr(this.dirName(dx, dy) + '約 ' + Math.round(Math.hypot(dx, dy)) + ' 步，深海裡浮上一頭蜃。牠會撞船、吐霧；船頭有獸首骨就不敢近。', 'About ' + Math.round(Math.hypot(dx, dy)) + ' steps to the ' + this.dirName(dx, dy) + ', a Shen surfaces from the deep sea. It rams boats and breathes fog; it won’t come near a prow guarded by a beast’s skull.')); SFX.tiger(); }
    ramShip(e) {
      const p = this.player, s = p.ship; if (!p.sailing || !s) return;
      const dmg = U.r4(DB[e.type].ram * this.diff.taken * this.miniK(e));
      this.shipLoss(s, dmg); this.renderer.shake = 0.6; SFX.tiger();
      this.fx.push({ type: 'float', x: p.x, y: p.y, text: (EN.on ? 'boat −' : '船 −') + this.shown('ship', dmg), color: G.INK.red, t: 0, dur: 0.9 });
      if (s.hp <= 0) { this.wreck(); return; }
      this.message(tr('蜃撞船！' + s.kind + '的命 ' + Math.round(s.hp) + '/' + this.shipMax(s) + '。', 'The Shen rams the boat! Your ' + tn(s.kind) + '’s hull: ' + Math.round(s.hp) + '/' + this.shipMax(s) + '.'));
    }
    wreck() {
      const p = this.player, sunkBed = !!(p.ship && p.ship.bed); p.sailing = false; p.ship = null; p.swimming = true; p.swimT = SWIM_TIME; this.action = null;
      if (sunkBed) this.message(tr('方舟上的床跟著沉了。', 'The bed on the ark went down with it.'));   // v0.9.59
      const shore = this.nearestShore();
      this.toast(tr('船毀了！', 'Shipwrecked!'), tr(SWIM_TIME + ' 息內游到岸上，否則溺死' + (this.player.azure ? '（青龍教的水性：倒數慢四分之一）' : '') + '。' + (this.has('木板') ? '囊裡的木板每塊多撐 ' + PLANK_SWIM + ' 息（' + this.count('木板') + ' 塊）。' : '') + (shore ? '最近的岸在' + shore.dir + '約 ' + shore.n + ' 步。' : '') + (this.player.azure ? '有青龍教的水性，游泳的苦頭減半：飽、愜意、力掉得快一半，武器傷害少八分之一。' : '游泳時飽、愜意、力掉得快一倍，武器傷害少四分之一。'), 'Swim to shore within ' + SWIM_TIME + ' seconds or drown' + (this.player.azure ? ' (the Azure Dragon taught you to swim: the countdown runs a quarter slower)' : '') + '.' + (this.has('木板') ? ' Each plank in your bag buys ' + PLANK_SWIM + ' more seconds (' + EN.pl(this.count('木板'), 'plank') + ').' : '') + (shore ? ' The nearest shore is about ' + EN.pl(shore.n, 'step') + ' to the ' + shore.dir + '.' : '') + (this.player.azure ? ' With what the Azure Dragon taught you, swimming costs you half as much: food, ease and stamina drain only half again as fast, and weapons do an eighth less damage.' : ' While swimming, food, ease and stamina drain twice as fast, and weapons do a quarter less damage.')), 9000); SFX.fail();
    }
    nearestShore() {
      const p = this.player, w = this.world, t = this.nearestTile(p.x, p.y, (x, y) => { const d = w.info(x, y); return d.walk > 0 && d.kind !== 'water'; }, 60);
      return t ? { x: t[0], y: t[1], dir: this.dirName(t[0] - p.x, t[1] - p.y), n: Math.max(Math.abs(t[0] - p.x), Math.abs(t[1] - p.y)) } : null;
    }

    // ---------- 霧障 ----------
    dirName(dx, dy, zh) {   // zh：存進存檔的地名一律寫中文（v0.9.84）
      const a = Math.atan2(dy, dx) * 180 / Math.PI, names = ['東', '東南', '南', '西南', '西', '西北', '北', '東北'], en = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'], i = ((Math.round(a / 45) % 8) + 8) % 8;
      return zh ? names[i] + '方' : tr(names[i] + '方', en[i]);
    }
    checkFog() {          // 走進一片霧障：問要不要用扇子；同一片霧裡走動不再問，出去再進來才問
      const p = this.player; if (p.dead || p.knock > 0 || this.fogAsk) return;
      const f = this.world.fogAt(p.x, p.y);
      if (!f) { p.inFog = 0; return; }
      if (p.inFog === f.id) return;
      this.askFog(f);
    }
    askFog(f) {
      const n = this.count('扇');
      this.fogAsk = f.id; this.paused = true; this.stopWalk(); this.keys.clear(); this.action = null;
      $('fogask-text').innerHTML = tr('一片霧障，' + f.cells.size + ' 格。不吹散就硬闖，命、飽、暖、力、愜意各掉當前的一成（不會致命）。' + (n ? '<br>囊中有扇子 ' + n + ' 把。' : '<br>你身上沒有扇子（草四木一可紮一把）。'), 'A fog bank, ' + EN.pl(f.cells.size, 'tile') + '. Push through without blowing it away, and life, food, warmth, stamina and ease each drop by a tenth of what they are now (it can’t kill you).' + (n ? '<br>You have ' + EN.pl(n, 'fan') + ' in your bag.' : '<br>You have no fan (4 grass and 1 wood make one).'));
      $('fogask-use').classList.toggle('hidden', !n); $('fogask-use').textContent = tr('用一把扇子吹散（' + n + '）', 'Blow it away with a fan (' + n + ')');
      $('fogask-no').textContent = tr(n ? '不用，硬闖' : '穿霧而過', n ? 'No, push through' : 'Walk through the fog');
      $('fogask').classList.remove('hidden');
    }
    closeFog() { $('fogask').classList.add('hidden'); this.fogAsk = null; this.paused = false; }
    // ---------- 拆人造的東西先問一聲（磚、門、床、燈、灶、鼎、櫃、棧、魚梁、漁網、稻草人） ----------
    askTake(t, ch, onYes, text, labels) {   // text：自己寫的說明（收船，v0.8.19）；labels：[標題, 是, 否]（v0.8.21 再放一艘船）
      const w = this.world, k = U.key(t.x, t.y);
      const why = { '櫃': () => { const n = (w.chests.get(k) || []).length; return tr(n ? '裡面 ' + n + ' 樣東西會跟著櫃一起回到囊裡。' : '櫃是空的。', n ? 'The ' + EN.pl(n, 'thing') + ' inside will go back into your bag with the chest.' : 'The chest is empty.'); }, '甕': () => { const n = (w.chests.get(k) || []).length; return tr(n ? '裡面 ' + n + ' 樣吃的會跟著甕一起回到囊裡（拿出來照常變陳、會醉）。' : '甕是空的。', n ? 'The ' + EN.pl(n, 'stack') + ' of food inside will go back into your bag with the jar (outside it, they age and ferment as usual).' : 'The jar is empty.'); },
        '窯': () => { const r = w.kilns.get(k); return tr(!r ? '窯是空的。' : r.done ? '窯裡燒好的會一起取出來。' : '窯裡還沒燒好，坯會拆散、料退回。', !r ? 'The kiln is empty.' : r.done ? 'What’s finished in the kiln comes out with it.' : 'The firing isn’t done: the unfired pieces break up and the materials come back.'); }, '缸': () => { const n = w.jarWater(t.x, t.y); return tr(n ? '缸裡的 ' + n + ' 瓶水會潑掉。' : '缸是空的。', n ? 'The ' + EN.pl(n, 'bottle') + ' of water in the vat will spill.' : 'The vat is empty.'); }, '偶': () => tr('拆下重放要重計日數。', 'If you take it down and set it up again, its days start over.'), '燈': () => tr('夜裡就少一盞光，魄也近得來。', 'One less light at night, and wraiths can come close.'), '床': () => tr('沒有床，夜裡就睡不成。', 'Without a bed, you can’t sleep at night.'), '門': () => tr('磚圈開了口，獸就進得來。', 'It opens a gap in the brick ring, and beasts can get in.'), '磚': () => tr('磚圈開了口，獸就進得來。', 'It opens a gap in the brick ring, and beasts can get in.'), '窗': () => tr('窗拆了就是個缺口，獸進得來。', 'Without the window there’s a gap, and beasts can get in.'), '灶': () => { const n = (w.shelves.get(k) || []).length; return tr('灶火會熄，添過的柴不退。' + (n ? '柴架上 ' + n + ' 格柴跟著灶回到囊裡，重放還在。' : ''), 'The stove fire will go out; fuel already added isn’t returned.' + (n ? ' The ' + EN.pl(n, 'slot') + ' of fuel on the rack ' + (n === 1 ? 'goes' : 'go') + ' back into your bag with the stove and will still be there when you set it up again.' : '')); }, '鼎': () => { const n = (w.shelves.get(k) || []).length; return tr('鼎下的火會熄，添過的柴不退。' + (n ? '柴架上 ' + n + ' 格柴跟著鼎回到囊裡，重放還在。' : ''), 'The fire under the cauldron will go out; fuel already added isn’t returned.' + (n ? ' The ' + EN.pl(n, 'slot') + ' of fuel on the rack ' + (n === 1 ? 'goes' : 'go') + ' back into your bag with the cauldron and will still be there when you set it up again.' : '')); }, '棧': () => tr('棧拆了，這段水、灘或沼就過不去。', 'Without the boardwalk, this stretch of water, tidal flat or marsh can’t be crossed.'), '漁': () => tr('魚梁拆了，魚就不來了。', 'Without the fish weir, the fish stop coming.') };
      const name = DB[ch] && DB[ch].net ? (DB[ch].net === 1 ? '漁網' : DB[ch].net === 2 ? '中漁網' : '大漁網') : ch;
      this.takeAsk = { x: t.x, y: t.y, ch, onYes }; this.paused = true; this.keys.clear(); this.action = null;
      const ship = ch === '舟', lb = labels || (ship ? [tr('收船？', 'Stow the boat?'), tr('收回', 'Stow'), tr('不收', 'Leave it')] : [tr('拆下？', 'Take it down?'), tr('拆下', 'Take down'), tr('不拆', 'Leave it')]); document.querySelector('#takeask h2').textContent = lb[0]; $('takeask-yes').textContent = lb[1]; $('takeask-no').textContent = lb[2];
      if (text) { $('takeask-text').innerHTML = text; $('takeask').classList.remove('hidden'); return; }
      $('takeask-text').innerHTML = tr('面前是自己放的「<b>' + name + '</b>」。', 'In front of you is the <b>' + tn(name) + '</b> (<span data-han>' + ch + '</span>) you placed. ') + (why[ch] ? why[ch]() : (DB[ch] && DB[ch].net ? tr('空網收回來就是一張網。', 'An empty net comes back as a net.') : tr('拆下來會回到囊裡。', 'Taken down, it goes back into your bag.'))) + tr('<br>真的拆？', '<br>Really take it down?');
      $('takeask').classList.remove('hidden');
    }
    closeTake() { $('takeask').classList.add('hidden'); this.takeAsk = null; this.paused = false; }
    takeYes() { const a = this.takeAsk; if (!a) return; this.closeTake(); a.onYes(); }
    takeNo() { if (!this.takeAsk) return; this.closeTake(); this.message(tr('留著。', 'You leave it be.')); }
    confirmed(fn) { this.takeOk = true; try { fn(); } finally { this.takeOk = false; } }
    // ---------- 灶：面向灶按 F 開界面，在界面裡添柴、烤、燒、煉；世界照常走，火照常燒 ----------
    openStove(t) { this.stoveAt = U.key(t.x, t.y); $('stove').classList.remove('hidden'); this.keys.clear(); this.action = null; this.stoveSig = ''; this.buildStove(); }
    closeStove() { $('stove').classList.add('hidden'); this.stoveAt = null; }
    stovePos() { const [x, y] = U.unkey(this.stoveAt); return { x, y }; }
    fuelOf(name) { const it = ITEMS[name]; if (it && it.kind === 'wear' && !it.iron && !it.light) return CLOTH_FUEL; return FUEL[name] || 0; }   // 一件燒幾息：照 FUEL 表；舊布衣一件 CLOTH_FUEL 息
    // 舊鐵製品熔回鐵：鐵甲盔靴回配方裡鐵的一半（至少一塊）、鋼具一塊；鎢鋼件同理熔回鎢鋼。石具與神兵不熔
    meltYield(name) {
      const it = ITEMS[name]; if (!it) return null;
      if (it.kind === 'wear' && it.iron) { const m = it.tung ? '鎢鋼' : '鐵', r = G.RECIPES.find(x => x.out === name); return { out: m, n: r && r.need[m] ? Math.max(1, Math.floor(r.need[m] / 2)) : 1 }; }
      if (it.kind === 'tool' && it.dur) { if (it.tung) return { out: '鎢鋼', n: 1 }; if (name.charAt(0) === '鋼') return { out: '鐵', n: 1 }; }
      return null;
    }
    meltables() {   // 囊裡與具欄裡能熔的，各記在哪
      const list = []; this.player.bag.forEach((s, i) => { if (this.meltYield(s.n)) list.push({ n: s.n, from: 'bag', i, s }); }); this.player.tools.forEach((s, i) => { if (this.meltYield(s.n)) list.push({ n: s.n, from: 'tools', i, s }); }); return list;
    }
    stoveMelt(name) {
      if (!this.stoveAt) return false;
      const t = this.stovePos(), w = this.world, y = this.meltYield(name), p = this.player; if (!y) return false;
      if (!w.stoveLit(t.x, t.y)) { this.message(tr('灶是冷的，先添些柴。', 'The stove is cold. Add some fuel first.')); SFX.fail(); return false; }
      const m = this.meltables().find(x => x.n === name); if (!m) return false;
      if (!this.canAdd(y.out, y.n) && m.from !== 'bag') { this.message(tr('囊滿了，熔出來的' + y.out + '放不下。先騰一格。', 'Your bag is full; there’s no room for the ' + tn(y.out) + '. Clear a slot first.')); SFX.fail(); return false; }   // 具欄裡的熔了不騰囊格
      if (m.from === 'bag') { p.bag.splice(m.i, 1); if (p.sel >= p.bag.length) p.sel = Math.max(0, p.bag.length - 1); } else { p.tools.splice(m.i, 1); if (p.tool >= p.tools.length) p.tool = p.tools.length - 1; }
      this.addItem(y.out, y.n); this.barSig = ''; this.message(tr('熔了「' + name + '」，得' + y.out + ' ×' + y.n + '。', 'Melted down the ' + tn(name) + ' and got ' + tn(y.out) + ' ×' + y.n + '.')); SFX.fuse();
      this.fx.push({ type: 'float', x: t.x, y: t.y, text: tr(y.out, EN.cap(tn(y.out))), color: G.INK.red, t: 0, dur: 1 });
      this.buildBag(); this.buildStove(); return true;
    }
    stoveFuel(name) {
      if (!this.stoveAt) return false;
      const t = this.stovePos(), w = this.world, sec = this.fuelOf(name);
      if (!sec || this.count(name) < 1) return false;
      if (!this.fuelFits(t, sec)) return false;
      w.addFuel(t.x, t.y, sec); this.ach('FIRE'); this.removeItem(name, 1); if (name === '竹' && this.chuxiNight()) this.crackers(t); /* 除夕夜的爆竹（v0.9.66） */ this.message(tr((name === '煤' || name === '精煤' ? '添煤' : '添柴') + '。灶火還能燒 ' + Math.round(w.stoveFuel(t.x, t.y)) + ' 息。', (name === '煤' || name === '精煤' ? 'Coal added' : 'Fuel added') + '. The stove fire will burn ' + Math.round(w.stoveFuel(t.x, t.y)) + ' more seconds.')); SFX.write(); this.buildBag(); this.buildStove(); return true;
    }
    fuelFits(t, sec) {   // 添了會超過上限 999 息就不添，免得白燒
      const room = this.world.stoveRoom(t.x, t.y); if (sec <= room) return true;
      this.message(tr('火還能燒 ' + Math.round(this.world.stoveFuel(t.x, t.y)) + ' 息，再添這個（+' + sec + '）就過了上限 ' + this.world.stoveCap + ' 息，等燒一會兒再添。', 'The fire has ' + EN.pl(Math.round(this.world.stoveFuel(t.x, t.y)), 'second') + ' left; adding this (+' + sec + ') would pass the limit of ' + this.world.stoveCap + ' seconds. Let it burn a while first.')); SFX.fail(); return false;
    }
    // 柴架（v0.5.1）：灶裡四格，每格一種燃料、最多一疊；「存」把囊裡那種燃料搬上去，點柴架上的格子就燒一個。v0.8.15 鼎也有（使用者定），灶鼎共用 shelfStore()／shelfBurn()
    shelfable(name) { return !!FUEL[name]; }
    stoveStore(name) { return this.stoveAt ? this.shelfStore(this.stovePos(), name) : false; }
    stoveBurnShelf(i) { return this.stoveAt ? this.shelfBurn(this.stovePos(), i) : false; }
    shelfStore(t, name) {
      if (!this.shelfable(name)) return false;
      const shelf = this.world.shelf(t.x, t.y); let left = this.count(name), put = 0;
      for (const s of shelf) if (s.n === name && left > 0) { const k = Math.min(left, STACK - s.c); s.c += k; left -= k; put += k; }
      while (left > 0 && shelf.length < this.world.shelfSlots) { const k = Math.min(left, STACK); shelf.push({ n: name, c: k }); left -= k; put += k; }
      if (!put) { this.message(tr('柴架四格都滿了。', 'All four slots of the fuel rack are full.')); SFX.fail(); return false; }
      this.removeItem(name, put); this.message(tr('「' + name + '」×' + put + ' 擺上柴架' + (left ? '，還有 ' + num(left) + ' 個放不下' : '') + '。點柴架上的格子就燒一個。', EN.cap(tn(name)) + ' ×' + put + ' set on the fuel rack' + (left ? '; ' + num(left) + ' more won’t fit' : '') + '. Click a rack slot to burn one.')); SFX.write(); this.buildBag(); this.rebuildFire(); return true;
    }
    shelfBurn(t, i) {
      const w = this.world, shelf = w.shelf(t.x, t.y), s = shelf[i]; if (!s) return false;
      const sec = this.fuelOf(s.n); if (!this.fuelFits(t, sec)) return false;
      w.addFuel(t.x, t.y, sec); this.ach('FIRE'); s.c--; if (s.c <= 0) shelf.splice(i, 1);
      this.message(tr('從柴架上添了「' + s.n + '」。' + (w.get(t.x, t.y) === '鼎' ? '鼎下的火' : '灶火') + '還能燒 ' + Math.round(w.stoveFuel(t.x, t.y)) + ' 息。', 'Added ' + tn(s.n) + ' from the fuel rack. ' + (w.get(t.x, t.y) === '鼎' ? 'The fire under the cauldron' : 'The stove fire') + ' will burn ' + Math.round(w.stoveFuel(t.x, t.y)) + ' more seconds.')); SFX.write(); this.rebuildFire(); return true;
    }
    rebuildFire() { if (this.stoveAt) this.buildStove(); if (this.dingAt) this.buildDing(); }
    shelfRows(t, shelfId, fuelId) {   // 柴架四格與囊裡能燒的（灶、鼎的界面共用）
      const w = this.world, shelf = w.shelf(t.x, t.y); let html = '';
      for (let i = 0; i < w.shelfSlots; i++) { const s = shelf[i]; html += s ? '<button class="shelfslot" data-shelf="' + i + '"><span class="ch" data-han>' + s.n + '</span> ×' + s.c + ' <small>' + tr('燒一個 +' + this.fuelOf(s.n) + ' 息', EN.cap(tn(s.n)) + ': burn one, +' + this.fuelOf(s.n) + ' seconds') + '</small></button>' : '<span class="shelfslot empty">' + tr('空', 'empty') + '</span>'; }
      $(shelfId).innerHTML = html;
      const fuels = [];
      for (const s of this.player.bag) { const sec = this.fuelOf(s.n); if (sec && !fuels.some(f => f.n === s.n)) fuels.push({ n: s.n, c: this.count(s.n), sec }); }
      $(fuelId).innerHTML = fuels.length ? fuels.map(f => '<span class="fuelpair"><button class="ghost" data-fuel="' + f.n + '"><span class="ch" data-han>' + f.n + '</span> ×' + num(f.c) + ' <small>' + tr('+' + f.sec + ' 息', EN.cap(tn(f.n)) + ' +' + f.sec + ' seconds') + '</small></button>' + (this.shelfable(f.n) ? '<button class="ghost small" data-store="' + f.n + '" title="' + tr('整疊擺上柴架', 'Put the whole stack on the rack') + '">' + tr('存', 'Store') + '</button>' : '') + '</span>').join('') : '<span class="dim">' + tr('囊裡沒有能燒的東西（木、煤、精煤……）。', 'Nothing in your bag will burn (wood, coal, refined coal…).') + '</span>';
    }
    stoveCook(name) {
      if (!this.stoveAt) return false;
      const t = this.stovePos(), w = this.world, ck = G.COOK[name]; if (!ck) return false;
      const need = ck.n || 1;
      if (!w.stoveLit(t.x, t.y)) { this.message(tr('灶是冷的，先添些柴。', 'The stove is cold. Add some fuel first.')); SFX.fail(); return false; }
      if (this.count(name) < need) { this.message(tr('要 ' + need + ' 個' + name + '才夠。', 'You need ' + tn(name) + ' ×' + need + '.')); SFX.fail(); return false; }
      for (const m in ck.extra || {}) if (this.count(m) < ck.extra[m]) { this.message(tr('還要 ' + m + ' ×' + ck.extra[m] + '。', 'You still need ' + tn(m) + ' ×' + ck.extra[m] + '.')); SFX.fail(); return false; }
      const snap = JSON.stringify(this.player.bag), sel0 = this.player.sel;   // 先拿掉材料，看烤好的放不放得下；放不下就原樣退回（v0.5.1 前囊滿時烤好的會不見）
      this.removeItem(name, need); for (const m in ck.extra || {}) this.removeItem(m, ck.extra[m]);
      if (!this.canAdd(ck.out, ck.k || 1)) { this.player.bag = JSON.parse(snap); this.player.sel = sel0; this.barSig = ''; this.message(tr('囊滿了，' + this.stoveVerb(ck) + '好的「' + ck.out + '」放不下。先騰一格。', 'Your bag is full; there’s no room for the ' + tn(ck.out) + '. Clear a slot first.')); SFX.fail(); return false; }
      this.addItem(ck.out, ck.k || 1);
      this.message(tr((ck.verb || (ck.out === '玻璃瓶' ? '燒成了' : ck.out === '淡水瓶' ? '蒸餾成了' : '烤好了')) + '：' + ck.out + (ck.k > 1 ? ' ×' + ck.k : ''), (ck.verb ? 'Refined' : ck.out === '玻璃瓶' ? 'Fired' : ck.out === '淡水瓶' ? 'Distilled' : 'Grilled') + ': ' + tn(ck.out) + (ck.k > 1 ? ' ×' + ck.k : ''))); SFX.fuse();
      this.fx.push({ type: 'float', x: t.x, y: t.y, text: tr(ck.out, EN.cap(tn(ck.out))), color: G.INK.red, t: 0, dur: 1 });
      this.buildBag(); this.buildStove(); return true;
    }
    stovePot(out) {   // 釜甑（v0.9.18）：灶火旺、帶著釜（蒸的還要甑），兩份穀加一瓶淡水成兩份，空瓶退回
      if (!this.stoveAt) return false;
      const t = this.stovePos(), w = this.world, r = G.POT[out]; if (!r) return false;
      if (!w.stoveLit(t.x, t.y)) { this.message(tr('灶是冷的，先添些柴。', 'The stove is cold. Add some fuel first.')); SFX.fail(); return false; }
      const fu = this.has('釜') ? '釜' : this.has('陶釜') ? '陶釜' : '', zg = this.has('甑') ? '甑' : this.has('陶甑') ? '陶甑' : '';   // 陶釜、陶甑（v0.9.21）：帶著鐵的先用鐵的
      if (!fu || (r.vessel === '甑' && !zg)) { this.message(tr(r.vessel === '甑' ? '蒸要釜上架甑：釜甑都要帶著（鐵的、陶的都行）。' : '煮要帶著釜（鐵的、陶的都行）。', r.vessel === '甑' ? 'To steam, you need a steamer set on a pot: carry both (iron or clay will do).' : 'To boil, you need to carry a pot (iron or clay will do).')); SFX.fail(); return false; }
      for (const m in r.need) if (this.count(m) < r.need[m]) { this.message(tr('還要 ' + m + ' ×' + r.need[m] + '。', 'You still need ' + tn(m) + ' ×' + r.need[m] + '.')); SFX.fail(); return false; }
      const snap = JSON.stringify(this.player.bag), sel0 = this.player.sel;
      let q = '';   // 時令（v0.9.19）：用的穀都是新穀，菜就是新的；有一顆是陳穀，菜就是陳的
      for (const m in r.need) { if (this.aged(m)) { const ages = this.takeAged(m, r.need[m]).map(d => this.day() - d); q = ages.some(a => a >= GRAIN_OLD) ? 'old' : ages.every(a => a <= GRAIN_NEW) ? (q === 'old' ? 'old' : 'new') : q; } else this.removeItem(m, r.need[m]); }
      if (this.test || !Object.values(G.MEALS).some(m => m.dish === out)) q = '';   // 不是一頓的（豉、黍酒）不分新陳
      if (!this.canAdd(out, r.k, q ? { q } : undefined)) { this.player.bag = JSON.parse(snap); this.player.sel = sel0; this.barSig = ''; this.message(tr('囊滿了，' + r.verb + '好的「' + out + '」放不下。先騰一格。', 'Your bag is full; there’s no room for the ' + tn(out) + '. Clear a slot first.')); SFX.fail(); return false; }
      this.addItem(out, r.k, q ? { q } : undefined); const broke = this.wearPot(fu === '陶釜' ? '陶釜' : '', r.vessel === '甑' && zg === '陶甑' ? '陶甑' : ''); const nb = r.keep ? 0 : (r.need['淡水瓶'] || 0) + (r.need['海水瓶'] || 0), at = nb ? this.giveNear('玻璃瓶', nb) : null;
      if (broke) this.message(tr(broke + '用到頭，碎了。', EN.cap(broke.split('、').map(x => tn(x)).join(' and ')) + ' wore out and broke.'));
      this.message(tr(r.verb + '好了：' + out + ' ×' + r.k + (broke ? '（' + broke + '碎了）' : '') + (q === 'new' ? '（新穀做的，這一頓少三成）' : q === 'old' ? '（陳穀做的，這一頓只少一成五）' : '') + (nb ? '，空瓶退回' + (at ? '（囊滿，擱在' + at.where + '）' : '') : '') + '。', EN.cap(tn(out)) + ' ×' + r.k + ' ready' + (broke ? ' (the ' + broke.split('、').map(x => tn(x)).join(' and ') + ' broke)' : '') + (q === 'new' ? ' (made with new grain: this meal is 30% weaker)' : q === 'old' ? ' (made with aged grain: this meal is only 15% weaker)' : '') + (nb ? (nb > 1 ? '; the empty bottles come back' : '; the empty bottle comes back') + (at ? ' (bag full; left ' + tn(at.where) + ')' : '') : '') + '.')); SFX.fuse();
      this.fx.push({ type: 'float', x: t.x, y: t.y, text: tr(out, EN.cap(tn(out))), color: G.INK.red, t: 0, dur: 1 });
      this.buildBag(); this.buildStove(); return true;
    }
    wearPot(a, b) {   // 陶釜、陶甑用一次少一點（v0.9.21）；到零碎了，回傳碎了的名字
      if (this.test) return ''; const out = [];
      for (const n of [a, b]) { if (!n) continue; const s = this.player.bag.find(x => x.n === n); if (!s) continue; s.dur = Math.max(0, (s.dur === undefined ? ITEMS[n].dur : s.dur) - 1); if (s.dur <= 0) { this.player.bag.splice(this.player.bag.indexOf(s), 1); out.push(n); } }
      if (this.player.sel >= this.player.bag.length) this.player.sel = Math.max(0, this.player.bag.length - 1); this.barSig = ''; return out.join('、');
    }
    potHtml(lit) {   // 灶的界面裡「釜甑」那一欄：帶著釜才有（陶的也算，v0.9.21）
      if (!this.has('釜') && !this.has('陶釜')) return '';
      const zeng = this.has('甑') || this.has('陶甑');
      return '<div class="potrow"><b>' + tr('釜甑', 'Pot and steamer') + '</b>' + (zeng ? '' : tr(' <small class="dim">（只帶了釜：煮得了粥羹；蒸飯糕餅還要甑）</small>', ' <small class="dim">(pot only: you can boil porridge and broth; steamed rice, cakes and flatbread need a steamer too)</small>')) + '</div>' + Object.keys(G.POT).map(out => {
        const r = G.POT[out], ok = r.vessel === '甑' ? zeng : true, ms = Object.keys(r.need), can = lit && ok && ms.every(m => this.count(m) >= r.need[m]);
        return '<button data-pot="' + out + '"' + (can ? '' : ' disabled') + '><span class="ch" data-han>' + out + '</span> <small>' + (EN.on ? EN.cap(tn(out)) + ' · ' : '') + tf(r, 'verb') + tr('：', ': ') + ms.map(m => '<span' + (this.count(m) >= r.need[m] ? '' : ' class="lack"') + '>' + tn(m) + ' ' + num(this.count(m)) + '/' + r.need[m] + '</span>').join(tr('、', ', ', '、')) + ' → ×' + r.k + (r.vessel === '甑' && !zeng ? tr('（要甑）', ' (needs a steamer)') : '') + (G.MEALS[(ITEMS[out].food || {}).meal] ? tr('；', '; ') + tf(G.MEALS[ITEMS[out].food.meal], 'text') : '') + '</small></button>';
      }).join('');
    }
    stoveVerb(ck) { return ck.verb === '煉成了' ? '煉' : ck.out === '玻璃瓶' ? '燒' : ck.out === '淡水瓶' ? '蒸餾' : '烤'; }
    buildStove() {
      if (!this.stoveAt) return;
      const t = this.stovePos(), w = this.world, lit = w.stoveLit(t.x, t.y);
      $('stove-fire').innerHTML = tr((lit ? '<i class="fire">火旺，還能燒 ' + Math.round(w.stoveFuel(t.x, t.y)) + ' 息</i>' : '<i>灶是冷的，先添柴</i>') + ' <small class="dim">（最多存 ' + w.stoveCap + ' 息）</small>', (lit ? '<i class="fire">Blazing: it can burn ' + Math.round(w.stoveFuel(t.x, t.y)) + ' more seconds</i>' : '<i>The stove is cold; add fuel first</i>') + ' <small class="dim">(holds up to ' + w.stoveCap + ' seconds)</small>');
      this.shelfRows(t, 'stove-shelf', 'stove-fuel');
      const cooks = [];
      for (const n in G.COOK) { const c = this.count(n); if (c > 0) cooks.push({ n, c, ck: G.COOK[n] }); }
      const needText = (n, ck) => tn(n) + (ck.n > 1 ? ' ×' + ck.n : '') + Object.keys(ck.extra || {}).map(m => ' + ' + tn(m) + ' ×' + ck.extra[m]).join('');
      const melts = []; for (const m of this.meltables()) if (!melts.some(x => x.n === m.n)) melts.push({ n: m.n, c: this.meltables().filter(x => x.n === m.n).length, y: this.meltYield(m.n) });
      const cookHtml = cooks.map(({ n, c, ck }) => {
        const can = lit && c >= (ck.n || 1) && Object.keys(ck.extra || {}).every(m => this.count(m) >= ck.extra[m]);
        return '<button data-cook="' + n + '"' + (can ? '' : ' disabled') + '><span class="ch" data-han>' + n + '</span> ×' + num(c) + ' <small>' + tr(this.stoveVerb(ck) + '：', ({ '煉': 'Smelt', '燒': 'Fire', '蒸餾': 'Distil', '烤': 'Grill' })[this.stoveVerb(ck)] + ': ') + needText(n, ck) + ' → ' + tn(ck.out) + (ck.k > 1 ? ' ×' + ck.k : '') + '</small></button>';
      }).join('');
      const meltHtml = melts.map(({ n, c, y }) => '<button data-melt="' + n + '"' + (lit ? '' : ' disabled') + '><span class="ch" data-han>' + n + '</span> ×' + c + ' <small>' + tr('熔：' + n + ' → ' + y.out, 'Melt: ' + tn(n) + ' → ' + tn(y.out)) + ' ×' + y.n + '</small></button>').join('');   // 舊鐵製品熔回鐵
      const potHtml = this.potHtml(lit);
      $('stove-cook').innerHTML = (cookHtml || meltHtml || potHtml) ? cookHtml + meltHtml + potHtml : '<span class="dim">' + tr('囊裡沒有能烤、燒、煉、熔的東西。帶著釜（鐵二），這裡就煮得了粥羹。', 'Nothing in your bag to grill, fire, smelt or melt. Carry a pot (2 iron) and you can cook porridge and soup here.') + '</span>';
      $('stove-fuel').querySelectorAll('button').forEach(b => b.addEventListener('click', () => b.dataset.store ? this.stoveStore(b.dataset.store) : this.stoveFuel(b.dataset.fuel)));
      $('stove-shelf').querySelectorAll('button').forEach(b => b.addEventListener('click', () => this.stoveBurnShelf(+b.dataset.shelf)));
      $('stove-cook').querySelectorAll('button').forEach(b => b.addEventListener('click', () => b.dataset.pot ? this.stovePot(b.dataset.pot) : b.dataset.melt ? this.stoveMelt(b.dataset.melt) : this.stoveCook(b.dataset.cook)));
    }
    tickStove() {         // 界面開著時：灶被拆了就關；火滅了或囊變了就重畫；剩幾息每息更新
      if (!this.stoveAt) return;
      const t = this.stovePos(), w = this.world;
      if (w.get(t.x, t.y) !== '灶' || U.cheb(this.player.x, this.player.y, t.x, t.y) > 1) { this.closeStove(); return; }
      const sig = (w.stoveLit(t.x, t.y) ? 1 : 0) + '|' + this.player.bag.map(s => s.n + s.c).join(',') + '|' + this.player.tools.map(s => s.n).join(',');
      if (sig !== this.stoveSig) { this.stoveSig = sig; this.buildStove(); }
      else if (w.stoveLit(t.x, t.y)) { const left = Math.round(w.stoveFuel(t.x, t.y)); if (left !== this.stoveLeft) { this.stoveLeft = left; $('stove-fire').innerHTML = tr('<i class="fire">火旺，還能燒 ' + left + ' 息</i>', '<i class="fire">Blazing: ' + left + ' seconds of fire left</i>'); } }
    }
    // ---------- 窯（v0.9.21 使用者定：窯不另生火，借旁邊灶的火）：面向窯按 F 開；一次燒一窯，燒好了取出 ----------
    openKiln(t) { this.kilnAt = U.key(t.x, t.y); $('kiln').classList.remove('hidden'); this.keys.clear(); this.action = null; this.kilnSig = ''; this.buildKiln(); }
    closeKiln() { $('kiln').classList.add('hidden'); this.kilnAt = null; }
    kilnPos() { const [x, y] = U.unkey(this.kilnAt); return { x, y }; }
    kilnSecs(out) { return U.r4(G.KILN[out].t * this.world.kilnT * DAY); }
    kilnStart(out) {
      if (!this.kilnAt) return false;
      const w = this.world, k = this.kilnAt, r = G.KILN[out], cur = w.kilns.get(k); if (!r) return false;
      if (cur) { this.message(tr(cur.done ? '窯裡有一窯燒好的，先取出來。' : '窯裡正燒著一窯「' + (G.KILN[cur.out].label || cur.out) + '」。', cur.done ? 'There’s a finished batch in the kiln; take it out first.' : 'The kiln is already firing a batch of ' + tn(G.KILN[cur.out].label || cur.out) + '.')); SFX.fail(); return false; }
      for (const m in r.need) if (this.count(m) < r.need[m]) { this.message(tr('還要 ' + m + ' ×' + r.need[m] + '。', 'You still need ' + tn(m) + ' ×' + r.need[m] + '.')); SFX.fail(); return false; }
      for (const m in r.need) { if (m === '油脂') this.takeOil(r.need[m]); else this.removeItem(m, r.need[m]); }
      w.kilns.set(k, { out, left: this.test ? 0 : this.kilnSecs(out), done: this.test ? 1 : 0 });   // 測試格：一放就好（跟鼎灶一律成一樣）
      const t = this.kilnPos(), f = w.kilnFire(t.x, t.y);
      this.message(tr('坯放進窯裡了：「' + (r.label || out) + '」要燒約 ' + Math.round(this.kilnSecs(out)) + ' 息。' + (f ? '旁邊的灶有火，燒著了；灶火會耗得快一倍。' : '旁邊的灶冷著，窯不會燒——去灶裡添柴。'), 'The clay goes into the kiln: ' + tn(r.label || out) + ' will take about ' + EN.pl(Math.round(this.kilnSecs(out)), 'second') + ' to fire. ' + (f ? 'The stove beside it is lit, so it is firing; the stove burns fuel twice as fast.' : 'The stove beside it is cold, so the kiln won’t fire. Add fuel to the stove.'))); SFX.write();
      this.buildBag(); this.buildKiln(); return true;
    }
    kilnTake() {
      if (!this.kilnAt) return false;
      const w = this.world, k = this.kilnAt, r = w.kilns.get(k); if (!r || !r.done) return false;
      const K = G.KILN[r.out]; w.kilns.delete(k); const at = this.giveNear(r.out, K.k); this.ach('KILN');
      this.message(tr('取出了「' + (K.label || r.out) + '」×' + K.k + (at ? '（囊滿，擱在' + at.where + '）' : '') + '。', 'Took out ' + tn(K.label || r.out) + ' ×' + K.k + (at ? ' (bag full; left ' + tn(at.where) + ')' : '') + '.')); SFX.fuse(); this.addCourage(1);
      this.buildBag(); this.buildKiln(); return true;
    }
    kilnRefund(r) {   // 拆窯時：燒好的照樣給，還沒燒好的退料
      if (!r) return '';
      const K = G.KILN[r.out]; if (r.done) { this.giveNear(r.out, K.k); return tr('窯裡燒好的「' + (K.label || r.out) + '」×' + K.k + '取出來了', 'the finished ' + tn(K.label || r.out) + ' ×' + K.k + ' came out of the kiln'); }
      for (const m in K.need) { if (m === '油脂') { const left = this.addOil(K.need[m]); if (left) this.dropSack([{ n: '油脂', c: left }], true); } else this.giveNear(m, K.need[m]); }
      return tr('還沒燒好的坯拆散了，料退回', 'the unfired pieces fell apart and the materials came back');
    }
    buildKiln() {
      if (!this.kilnAt) return;
      const t = this.kilnPos(), w = this.world, st = w.kilnStove(t.x, t.y), f = w.kilnFire(t.x, t.y), r = w.kilns.get(this.kilnAt);
      $('kiln-fire').innerHTML = tr(!st ? '<i>旁邊沒有灶。窯不另生火，擺在灶旁一格（八方都算），借灶的火。</i>' : !f ? '<i>旁邊的灶冷著：去灶裡添柴，窯才燒得起來。</i>' : '<i class="fire">借灶火：那個灶還能燒 ' + Math.round(w.stoveFuel(f.x, f.y)) + ' 息</i> <small class="dim">（燒窯時灶火耗得快一倍）</small>', !st ? '<i>No stove beside it. A kiln makes no fire of its own: set it one tile from a stove (any of the eight directions) to borrow the stove’s fire.</i>' : !f ? '<i>The stove beside it is cold: add fuel to the stove to fire the kiln.</i>' : '<i class="fire">Borrowing the stove’s fire: it can burn ' + Math.round(w.stoveFuel(f.x, f.y)) + ' more seconds</i> <small class="dim">(the stove burns twice as fast while the kiln fires)</small>');
      if (r) { const K = G.KILN[r.out], all = this.kilnSecs(r.out), pct = Math.round(100 * (1 - r.left / all));
        $('kiln-now').innerHTML = tr(r.done ? '燒好了：<b>' + (K.label || r.out) + '</b> ×' + K.k + ' <button id="kiln-take">取出</button>' : '正燒著：<b>' + (K.label || r.out) + '</b> ×' + K.k + ' · ' + pct + '%，還要約 ' + Math.ceil(r.left) + ' 息' + (f ? '' : '（灶冷了，停著）'), r.done ? 'Done: <b>' + tn(K.label || r.out) + '</b> ×' + K.k + ' <button id="kiln-take">Take out</button>' : 'Firing: <b>' + tn(K.label || r.out) + '</b> ×' + K.k + ' · ' + pct + '%, about ' + EN.pl(Math.ceil(r.left), 'second') + ' to go' + (f ? '' : ' (the stove is cold; paused)'));
        const b = $('kiln-take'); if (b) b.addEventListener('click', () => this.kilnTake()); }
      else $('kiln-now').innerHTML = '<span class="dim">' + tr('窯是空的。挑一樣放進去燒。', 'The kiln is empty. Choose something to fire.') + '</span>';
      $('kiln-make').innerHTML = Object.keys(G.KILN).map(out => { const K = G.KILN[out], ms = Object.keys(K.need), can = !r && ms.every(m => this.count(m) >= K.need[m]);
        return '<button data-kiln="' + out + '"' + (can ? '' : ' disabled') + '><span class="ch" data-han>' + (K.label || out) + '</span> <small>' + (EN.on ? EN.cap(tn(K.label || out)) + ': ' : '') + ms.map(m => '<span' + (this.count(m) >= K.need[m] ? '' : ' class="lack"') + '>' + tn(m) + ' ' + num(this.count(m)) + '/' + K.need[m] + '</span>').join(tr('、', ', ', '、')) + ' → ×' + K.k + tr(' · 約 ' + Math.round(this.kilnSecs(out)) + ' 息 · ', ' · about ' + EN.pl(Math.round(this.kilnSecs(out)), 'second') + ' · ') + tf(K, 'note') + '</small></button>'; }).join('');
      $('kiln-make').querySelectorAll('button').forEach(b => b.addEventListener('click', () => this.kilnStart(b.dataset.kiln)));
    }
    tickKiln() {
      if (!this.kilnAt) return;
      const t = this.kilnPos(), w = this.world;
      if (w.get(t.x, t.y) !== '窯' || U.cheb(this.player.x, this.player.y, t.x, t.y) > 1) { this.closeKiln(); return; }
      const r = w.kilns.get(this.kilnAt), f = w.kilnFire(t.x, t.y);
      const sig = (f ? Math.round(w.stoveFuel(f.x, f.y)) : -1) + '|' + (r ? r.out + Math.ceil(r.left) + r.done : '') + '|' + this.player.bag.map(s => s.n + s.c).join(',') + '|' + this.count('油脂');
      if (sig !== this.kilnSig) { this.kilnSig = sig; this.buildKiln(); }
    }
    // 缸（v0.9.21）：拿空瓶舀水；拿著鯤放進去養
    useJar(t, s) {
      const w = this.world, k = U.key(t.x, t.y), n = w.jarWater(t.x, t.y);
      if (s && s.n === '鯤') { this.kunToJar(t); return; }
      const kn = this.player.kun; if (kn && kn.st === 'jar' && kn.k === k && !(s && s.n === '玻璃瓶')) { if (!this.canAdd('鯤', 1)) { this.message(tr('囊滿了。', 'Your bag is full.')); return; } this.addItem('鯤', 1); this.player.kun = { st: 'bag', at: this.day() }; this.message(tr('把鯤從缸裡撈出來了。離了水兩日就乾，快帶去北冥。', 'You scoop the Kun out of the vat. Out of water it dries up in 2 days; take it to the Northern Darkness quickly.')); this.buildBag(); return; }
      if (!s || s.n !== '玻璃瓶') { this.message(tr('缸裡有 ' + n + ' 瓶水（最多 ' + w.jarCap + '）。' + (n ? '拿空瓶面向它按 F 舀一瓶。' : '擺在屋外，下雨下雪自己接水。'), 'The vat holds ' + EN.pl(n, 'bottle') + ' of water (at most ' + w.jarCap + '). ' + (n ? 'Face it with an empty bottle and press F to fill one.' : 'Set outdoors, it collects rain and snow by itself.'))); return; }
      if (n < 1) { this.message(tr('缸是空的。擺在屋外，下雨下雪自己接水。', 'The vat is empty. Set outdoors, it collects rain and snow by itself.')); SFX.fail(); return; }
      if (!this.swapOk('玻璃瓶', '淡水瓶')) return;
      this.removeItem('玻璃瓶', 1); this.addItem('淡水瓶', 1); w.jars.set(k, U.r4(Math.max(0, (w.jars.get(k) || 0) - 1)));
      this.message(tr('從缸裡舀了一瓶淡水（還剩 ' + w.jarWater(t.x, t.y) + ' 瓶）。', 'You fill a bottle with fresh water from the vat (' + w.jarWater(t.x, t.y) + ' left).')); SFX.write(); this.buildBag();
    }
    // 瓦簷（v0.9.21）：瓦蓋在磚、甓上
    putEave(t) {
      const w = this.world, k = U.key(t.x, t.y);
      if (w.eaves.has(k)) { this.message(tr('這一塊已經蓋了瓦。', 'This one already has roof tiles.')); return; }
      w.eaves.add(k); this.removeItem('瓦', 1); w.ver++;
      this.message(tr('蓋上了瓦：簷下一格的燈雨淋不壞、冰雹砸不著，人站在簷下也不挨冰雹；這塊磚狂風吹不垮。', 'Roof tiles laid: lamps under the eave are safe from rain and hail, and you won’t be hit by hail standing beneath it; gales can’t knock this brick down.')); SFX.write();
      this.fx.push({ type: 'write', x: t.x, y: t.y, ch: '瓦', color: '#5b6770', t: 0, dur: 0.4 }); this.buildBag();
    }
    // ---------- 鮫人（v0.9.21 使用者定）：南邊的夜裡偶爾坐在水裡織；給棉麻替你織鮫綃；穿著她織的綃回來，或守她一整夜，她泣一顆珠；打她，她沉下去，再打一次就不回來了 ----------
    jiaoSpot() {
      const p = this.player, w = this.world;
      for (let i = 0; i < 40; i++) { const a = U.trueRand() * Math.PI * 2, r = JIAO_R[0] + U.trueRand() * (JIAO_R[1] - JIAO_R[0]), x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r), L = this.fishLayer(x, y);
        if ((L === 'mid' || L === 'deep') && !w.shipAt(x, y) && !this.ents.at(x, y) && this.ents.canStand('鮫', x, y, true)) return [x, y]; }
      return null;
    }
    jiaoTick(dt) {
      const p = this.player, j = p.jiao || {};
      this.jiaoAcc = (this.jiaoAcc || 0) + dt; if (this.jiaoAcc < 1) return; const st = this.jiaoAcc; this.jiaoAcc = 0;
      const e = this.ents.list.find(o => o.type === '鮫');
      if (e) {
        if (this.daylight() > 0.5) { this.jiaoLeave(e, true); return; }
        this.jiaoStay = (this.jiaoStay || 0) + st; if (U.cheb(e.x, e.y, p.x, p.y) <= JIAO_WATCH_R) this.jiaoWatch = (this.jiaoWatch || 0) + st;
        return;
      }
      if (j.gone || p.dead || this.daylight() > 0.5 || this.inBossFight() || p.trial || !this.harpySky()) return;
      const n = this.nightNo(); if (this.jiaoRoll === n) return;
      const spot = this.jiaoSpot(); if (!spot) return;   // 附近沒有夠深的水：先不擲，走到海邊再說
      this.jiaoRoll = n; if (U.trueRand() >= (this.jiaoP === undefined ? JIAO_P : this.jiaoP)) return;
      this.ents.add('鮫', spot[0], spot[1], { moveT: 3 }); this.jiaoStay = 0; this.jiaoWatch = 0;
      this.message(tr('海上傳來梭子的聲音……', 'The sound of a shuttle drifts in from the sea…')); this.fx.push({ type: 'float', x: spot[0], y: spot[1] - 0.4, text: '鮫', color: '#2f6f7a', t: 0, dur: 1.6 });
    }
    jiaoLeave(e, dawn) {
      const p = this.player, j = p.jiao || (p.jiao = {}), near = U.cheb(e.x, e.y, p.x, p.y) <= 14; this.ents.remove(e);
      const night = (1 - CAL.dayFrac(this.world.dayIdx())) * DAY, stay = this.jiaoStay || 0, watch = this.jiaoWatch || 0;
      if (dawn && !j.vigil && stay >= JIAO_STAY * night && watch >= JIAO_VIGIL * stay) {   // 守了她一整夜
        j.vigil = this.day(); const at = this.giveNear('鮫珠', 1);
        this.toast(tr('泣珠', 'Weeping pearls'), tr('天快亮了。她織完最後一梭，回頭看了你一夜守著的地方，眼裡落下一顆淚——是一顆珠。（「其眼能泣珠」）' + (at ? '（囊滿，擱在' + at.where + '）' : ''), 'Dawn is near. She finishes her last pass of the shuttle and looks back at where you kept watch all night; a tear falls from her eye, and it is a pearl. (「其眼能泣珠」 — “her eyes can weep pearls”)' + (at ? ' (bag full; left ' + tn(at.where) + ')' : '')), 11000); SFX.learn(); return;
      }
      if (near) this.message(tr(dawn ? '天快亮了，鮫人收起機，沉回水裡。' : '鮫人沉下水去了。', dawn ? 'Dawn is near; the jiaoren folds up her loom and sinks back into the water.' : 'The jiaoren sinks beneath the water.'));
    }
    talkJiao(e) {
      const p = this.player, j = p.jiao || (p.jiao = {}), first = !j.met, paras = [], choices = []; j.met = (j.met || 0) + 1;
      if (first) paras.push(tr('「南海外有鮫人，水居如魚，不廢織績，其眼能泣珠。」（《博物志》卷二）', '「南海外有鮫人，水居如魚，不廢織績，其眼能泣珠。」 — “Beyond the southern sea live the jiaoren. They dwell in the water like fish, yet never give up their weaving, and their eyes can weep pearls.” (Bowuzhi, book 2)'), tr('她坐在水裡，膝上一架小小的機，梭子來回。看見你，停了一下，又織下去。', 'She sits in the water with a small loom on her knees, the shuttle going back and forth. Seeing you, she pauses a moment, then goes on weaving.'));
      const ready = j.weave !== undefined && this.nightNo() > j.weave;
      if (ready) { delete j.weave; j.woven = (j.woven || 0) + 1; const at = this.giveNear('鮫綃', 1); paras.push(tr('她從水裡撈起一匹綃遞給你，薄得像沒有，摸著是乾的。（得鮫綃' + (at ? '，囊滿，擱在' + at.where : '') + '）', 'She lifts a bolt of silk from the water and hands it to you, so thin it is hardly there, and dry to the touch. (You get ' + tn('鮫綃') + (at ? '; bag full, left ' + tn(at.where) : '') + '.)')); }
      if (this.jiaoWorn() && j.woven && !j.shown) { j.shown = this.day(); const at = this.giveNear('鮫珠', 1); paras.push(tr('她看見你身上穿著她織的綃，眼眶紅了——淚落下來，是一顆珠。（得鮫珠' + (at ? '，囊滿，擱在' + at.where : '') + '）', 'She sees you wearing the silk she wove, and her eyes redden; a tear falls, and it is a pearl. (You get ' + EN.a(tn('鮫珠')) + (at ? '; bag full, left ' + tn(at.where) : '') + '.)')); SFX.learn(); }
      if (j.weave === undefined) { const can = Object.keys(JIAO_NEED).every(m => this.count(m) >= JIAO_NEED[m]);
        choices.push({ label: tr('給她棉三、麻三，請她織', 'Give her 3 cotton and 3 hemp to weave'), off: !can, fn: () => { for (const m in JIAO_NEED) this.removeItem(m, JIAO_NEED[m]); j.weave = this.nightNo(); this.buildBag(); this.message(tr('她接過棉麻，點點頭，又低頭織。明夜再來。', 'She takes the cotton and hemp, nods, and bends to her weaving again. Come back tomorrow night.')); } });
        if (!can && !ready) paras.push(tr('（她的機上空著。帶棉三、麻三來，她就替你織。）', '(Her loom is empty. Bring 3 cotton and 3 hemp and she will weave for you.)')); }
      else if (!ready) paras.push(tr('你給的棉麻還在她的機上，明夜才織得好。', 'The cotton and hemp you gave her are still on her loom; the cloth will be ready tomorrow night.'));
      choices.push({ label: tr('坐在岸邊陪她', 'Sit with her on the shore'), fn: () => this.message(tr('你坐下來，聽梭子的聲音。夜還長。', 'You sit down and listen to the shuttle. The night is still long.')) });
      if (this.heldDmg()) choices.push({ label: tr('動手（' + this.activeTool().n + '）', 'Strike (' + tn(this.activeTool().n) + ')'), fn: () => this.talk(tr('鮫人', 'Jiaoren'), [tr('她不是敵人，也沒有防著你。' + (j.hit ? '<b>上回你傷了她，她還是回來了；再傷她一次，她就再也不來。</b>' : '傷了她，她會沉下去。') + '當真要動手？', 'She is no enemy, and she is not on guard against you. ' + (j.hit ? '<b>You hurt her once and she still came back; hurt her again and she will never return.</b> ' : 'Hurt her and she will sink away. ') + 'Do you really mean to strike?')], [{ label: tr('不了', 'No') }, { label: tr('動手', 'Strike'), fn: () => this.jiaoHurt(e) }]) });   // v0.9.21 自查：動手要再確認一次
      choices.push({ label: tr('走開', 'Walk away') });
      this.talk(tr('鮫人', 'Jiaoren'), paras.length ? paras : [tr('她低頭織著，梭子一來一回。', 'She weaves with her head bowed, the shuttle going back and forth.')], choices);
    }
    jiaoHurt(e) {
      const p = this.player, j = p.jiao || (p.jiao = {}); j.hit = (j.hit || 0) + 1; this.ents.remove(e); this.jiaoRoll = this.nightNo();
      if (j.hit >= 2) { j.gone = this.day(); this.toast(tr('鮫人去了', 'The jiaoren is gone'), tr('她沉下去，再也沒有浮上來。南海外從此只有水聲。', 'She sank and never surfaced again. Beyond the southern sea there is only the sound of water now.'), 10000); SFX.fail(); }
      else { this.toast(tr('她沉下去了', 'She sank away'), tr('鮫人不是敵人。再傷她一次，她就不回來了。', 'The jiaoren is no enemy. Hurt her once more and she will never come back.'), 9000); SFX.fail(); }
    }
    // ---------- 鯤（v0.9.21 使用者定）：北冥的深海偶爾釣起一粒魚子；離了水兩日就乾；放回北冥，一年裡看見影子一次比一次大，放回去二百四十日後的六月化而為鵬，往南冥去 ----------
    kunRelease() {
      const p = this.player, w = this.world, t = p.sailing ? { x: p.x, y: p.y } : this.facing(), raw = w.raw(t.x, t.y);
      if (!this.kunLive()) return;
      if (!this.northSea(t.x, t.y) || raw !== '淼') { this.message(tr('鯤要放回北冥——紙的北邊、玄洲更北的深海（淼）。' + (DB[w.get(t.x, t.y)].kind === 'water' ? '' : '面向水按 F。'), 'The Kun must go back to the Northern Darkness: the deep water (<span data-han>淼</span>) in the far north of the paper, beyond Xuan Isle.' + (DB[w.get(t.x, t.y)].kind === 'water' ? '' : ' Face the water and press F.'))); SFX.fail(); return; }
      this.removeItem('鯤', 1); p.kun = { st: 'sea', day: this.day(), x: t.x, y: t.y, seen: 0 }; this.buildBag();
      this.toast(tr('放回北冥', 'Back to the Northern Darkness'), tr('你把那一粒魚子放回海裡。不知道要多久。', 'You put the single fish egg back into the sea. There’s no telling how long it will take.'), 9000); SFX.write();
    }
    kunLive() {   // 手上這粒鯤還活著嗎（v0.9.21 自查）：乾了的、放回去了的那一粒若還留在小囊或荷包裡撿回來，拿出來就散了
      const k = this.player.kun; if (k && k.st === 'bag') return true;
      this.removeItem('鯤', 1); this.buildBag(); this.message(tr('這粒鯤早就乾了，一碰就散了。', 'This Kun dried out long ago; it crumbles at a touch.')); SFX.fail(); return false;
    }
    kunToJar(t) {
      if (!this.kunLive()) return;
      const w = this.world; if (w.jarWater(t.x, t.y) < 1) { this.message(tr('缸裡沒水，鯤放進去也會乾。等下過雨再說。', 'The vat has no water; the Kun would dry out in it. Wait until it has rained.')); SFX.fail(); return; }
      this.removeItem('鯤', 1); this.player.kun = { st: 'jar', k: U.key(t.x, t.y), at: this.day() }; this.buildBag();
      this.message(tr('把鯤放進缸裡養著。缸裡有水就不會乾；要放回北冥時，空手面向缸按 F 撈出來。', 'You put the Kun in the vat. As long as there is water, it won’t dry out; when it’s time to take it to the Northern Darkness, face the vat empty-handed and press F to scoop it out.')); SFX.write();
    }
    kunDay() {
      const p = this.player, k = p.kun, w = this.world; if (!k) return;
      if (k.st === 'bag' && this.day() - k.at >= KUN_DRY) {
        if (this.has('鯤')) this.removeItem('鯤', 1); for (const box of [...w.chests.values(), ...w.bags.values()]) { const i = box.findIndex(s => s.n === '鯤'); if (i >= 0) box.splice(i, 1); }   // 小囊、荷包裡的也乾了（v0.9.21 自查）
        p.kun = { st: 'dry', day: this.day() }; this.message(tr('那粒鯤離了水太久，乾了。北冥的深海裡，也許還釣得到另一粒。', 'The Kun was out of water too long and dried up. Perhaps another can still be caught in the deep sea of the Northern Darkness.')); this.buildBag();
      } else if (k.st === 'jar') { const [x, y] = U.unkey(k.k); if (w.get(x, y) !== '缸' || w.jarWater(x, y) < 1) { p.kun = { st: 'dry', day: this.day() }; this.message(tr('缸裡的水見了底，鯤乾了。', 'The vat ran dry, and the Kun dried up.')); } }
    }
    kunStage(k) { return Math.min(3, Math.floor((this.day() - k.day) / (KUN_GROW / 4))); }
    kunTick(dt) {
      const p = this.player, k = p.kun; if (!k || p.dead) return;
      this.kunAcc = (this.kunAcc || 0) + dt; if (this.kunAcc < 1) return; const st = this.kunAcc; this.kunAcc = 0;
      if (k.st === 'peng') { if (k.ask && !k.rode && !this.flight && !this.pengReasked && !this.talking && !this.panelOpen()) { this.pengReasked = true; this.pengAsk(); } return; }   // 鵬還在等你答（讀檔後一局問一次）
      const m = CAL.month(this.world.dayIdx()).m, north = this.northSea(p.x, p.y), day = this.daylight() > 0.5;
      if (k.st === 'sea') {
        const grown = this.day() - k.day >= KUN_GROW;
        if (grown && m === 5) { k.june = 1; if (north && day) { this.pengRise(); return; } }
        else if (k.june && m !== 5 && day && !this.indoors()) { this.pengPass(); return; }
        if (north && (p.sailing || p.swimming || this.waterNear(p.x, p.y, 3))) {
          this.kunSee = (this.kunSee || 0) + st;
          if (this.kunSee >= KUN_SEE_GAP) { this.kunSee = 0; if (U.trueRand() < KUN_SEE_P) this.kunShadow(); }
        }
      } else if (k.st === 'ate' && !k.quiet && m === 5 && north && this.day() - k.day >= KUN_GROW) { k.quiet = this.day(); this.message(tr('這年六月，北冥沒有起風。', 'That year, in the sixth month, no wind rose over the Northern Darkness.')); }
    }
    kunShadow() {
      const p = this.player, k = p.kun, sg = this.kunStage(k), a = U.trueRand() * Math.PI * 2; k.seen = (k.seen || 0) + 1; k.last = sg;
      this.fx.push({ type: 'kun', x: p.x + Math.round(Math.cos(a) * 4), y: p.y + Math.round(Math.sin(a) * 4), size: KUN_SIZE[sg], ang: a + Math.PI / 2, t: 0, dur: 6 + sg * 2 });
      this.message(tr(['海面下一道小小的影子游過去。', '海面下一道影子游過去，比上回大。', '船底下暗了一大片，一道影子慢慢游過去。', '整片海都暗了——暗得比你看得見的還大。「鯤之大，不知其幾千里也。」'][sg], ['A small shadow glides past beneath the surface.', 'A shadow glides past beneath the surface, bigger than last time.', 'A great patch beneath the boat goes dark as a shadow slowly glides past.', 'The whole sea goes dark, the darkness spreading wider than you can see. 「鯤之大，不知其幾千里也。」 — “So vast is the Kun that no one knows how many thousand li it spans.”'][sg]));
    }
    pengRise() {
      const p = this.player; p.kun = { st: 'peng', day: this.day(), rise: 1, ask: 1 };
      this.renderer.shake = Math.max(this.renderer.shake || 0, 0.6); SFX.thunder();   // ask：還沒答（v0.9.29 自查：問話開著或飛到一半關了頁面，讀檔後再問）；v0.9.34 自查：這一句 v0.9.29 起被吃進註解裡，鵬起時不震不響
      this.fx.push({ type: 'peng', x: p.x, y: p.y, t: 0, dur: 12, rise: 1 });
      (p.firsts = p.firsts || {}).peng = this.day(); p.feats = p.feats || []; p.feats.push({ id: '圖南', text: '圖南 · 看著北冥的鯤化而為鵬', day: this.day() });
      this.toast(tr('化而為鵬', 'It becomes the Peng'), tr('「北冥有魚，其名為鯤。鯤之大，不知其幾千里也。化而為鳥，其名為鵬。」（《莊子·逍遙遊》）<br>六月，北冥起了大風。你放回去的那條鯤離水而起，翅膀像垂到天邊的雲，往南冥去了。', '「北冥有魚，其名為鯤。鯤之大，不知其幾千里也。化而為鳥，其名為鵬。」 — “In the Northern Darkness lives a fish called the Kun. How vast it is, none can say: some thousands of li. It turns into a bird called the Peng.” (Zhuangzi, “Wandering Free”)<br>In the sixth month a great wind rose over the Northern Darkness. The Kun you set free lifted out of the water, its wings like clouds hanging to the edge of the sky, and flew towards the Southern Darkness.'), 16000);
      this.pengAsk();
    }
    // ---------- 騎鵬一程（v0.9.26 使用者定，〈十一〉鯤的乙案）：在北冥看著鯤化而為鵬，可以乘鵬南去——一口氣從北冥飛到南冥，整張紙從底下掠過；身下的船一起帶著，到了放回水上。一生只有這一回 ----------
    southSea(x, y) { return y > KUN_NORTH * G.WORLD_R; }   // 南冥：紙的南邊七成以外
    rideWhy() { const p = this.player; return p.dead ? tr('人已不在', 'you are gone') : p.fight ? tr('戰事掛著，走不開', 'a fight is still on and you can’t leave') : p.trial ? tr('試煉還沒完', 'your trial isn’t finished') : ''; }
    pengAsk() {
      const why = this.rideWhy(), dest = why ? null : this.pengDest(), p = this.player;
      const how = !dest ? '' : dest.ship === 'deck' ? tr('身下的' + dest.kind + '一起帶著，到了南冥放回水上。', 'The ' + tn(dest.kind) + ' under you comes along and is set back on the water in the Southern Darkness.') : dest.ship === 'hold' ? tr('船艙裡的' + dest.kind + '帶著，到了南冥放下水、你站在船上。', 'The ' + tn(dest.kind) + ' in your hold comes along; in the Southern Darkness it goes into the water with you standing on it.') : tr('到了南冥，落在最近的岸上。', 'In the Southern Darkness you are set down on the nearest shore.');
      this.talk(tr('乘鵬南去？', 'Ride the Peng south?'), [tr('鵬背不知其幾千里，正往南冥去。' + (dest ? '要不要搭一程？' + how + '一去就是整張紙，只有這一回。' : '（' + (why || '南冥找不到落腳的地方') + '，這一回只能目送。）'), 'Who knows how many thousand li the Peng’s back spans; it is bound for the Southern Darkness. ' + (dest ? 'Will you ride along? ' + how + ' The journey crosses the whole paper, and you get only this one chance.' : '(' + EN.cap(why || 'there is nowhere to land in the Southern Darkness') + ', so this time you can only watch it go.)')), tr('<span class="dim small">「鵬之徙於南冥也，水擊三千里，摶扶搖而上者九萬里。」（《莊子·逍遙遊》）</span>', '<span class="dim small">「鵬之徙於南冥也，水擊三千里，摶扶搖而上者九萬里。」 — “When the Peng sets out for the Southern Darkness, it strikes the water for three thousand li and rides the whirlwind up ninety thousand li.” (Zhuangzi, “Wandering Free”)</span>')],
        [{ label: tr('乘鵬南去', 'Ride the Peng south'), off: !dest, fn: () => this.pengFly(dest) }, { label: tr('目送牠走', 'Watch it go'), fn: () => { if (dest && p.kun) delete p.kun.ask; } }]);   // 這回走不開（戰事、試煉）就留著 ask，下回讀檔再問
    }
    pengDest() {   // 南冥的落腳處：帶著船就找放得下船身的水（不在地界裡），沒帶船找最近的岸
      const p = this.player, w = this.world, R = G.WORLD_R, seed = this.seed;
      const qq = G.zones(seed).find(z => z.id === '大風'); let tx = Math.round(U.clamp(p.x, -0.6 * R, 0.6 * R)); const ty = Math.round((KUN_NORTH + PENG_SOUTH) * R);
      if (qq && Math.abs(tx - qq.x) < PENG_AVOID) tx = Math.round(qq.x + (tx >= qq.x ? 1 : -1) * PENG_AVOID);   // 乙：避開青丘那一帶
      const live = Object.keys(BOSSES).filter(id => !(p.bosses || {})[id]).map(id => [this.bossZone(id), BOSSES[id].r + PENG_MARGIN]).filter(a => a[0]);
      const nearBoss = (x, y) => live.some(([z, r]) => Math.hypot(x - z.x, y - z.y) <= r);   // 丙：還沒斃的大魔王戰場外再留三十格
      const zoned = (x, y) => !!G.zoneAt(x, y, seed) || nearBoss(x, y) || !this.southSea(x, y);   // 丁：一定落在南冥
      const deck = p.sailing && p.ship, st = !deck && p.swimming ? (p.hold || [])[0] : null, kind = deck ? p.ship.kind : st ? st.n : null;
      if (kind) {
        const fitBy = (ok) => (x, y) => zoned(x, y) ? null : ['h', 'v'].find(d => w.shipFits(kind, x, y, ok, d));
        const sea = fitBy((a, b) => w.get(a, b) === '淼'), any = fitBy((a, b) => this.shipWater(a, b));   // v0.9.34 自查：先找海上的淼；找不到才退到湖川池（原本落進內陸的湖、開不出去）
        const seek = Math.round(PENG_SEEK * paperK());   // v0.9.91：紙大了、陸塊也大了，找海的範圍跟著紙放大
        let fit = sea, at = this.nearestTile(tx, ty, (x, y) => !!sea(x, y), seek);
        if (!at) { fit = any; at = this.nearestTile(tx, ty, (x, y) => !!any(x, y), seek); }
        if (!at) return null;
        return { x: at[0], y: at[1], ship: deck ? 'deck' : 'hold', st, kind, r: { dir: fit(at[0], at[1]), x0: at[0], y0: at[1] } };
      }
      const free = (x, y) => { const d = w.info(x, y); return d.walk > 0 && d.kind !== 'water' && d.kind !== 'object' && d.kind !== 'place' && !d.bog && !zoned(x, y) && !this.ents.at(x, y); };
      const at = this.nearestTile(tx, ty, free, Math.round(PENG_SEEK_LAND * paperK())); return at ? { x: at[0], y: at[1], ship: null } : null;
    }
    pengFly(dest) {
      const p = this.player; if (!dest || this.rideWhy()) return;
      this.stopWalk(); this.keys.clear(); this.action = null; if (this.fishing) this.fishing = null;
      this.fx = this.fx.filter(f => f.type !== 'peng');
      this.flight = { t: 0, dur: FLIGHT_T, x0: p.x, y0: p.y, x1: dest.x, y1: dest.y, dest, sy: p.y };
      this.world.markSeen(p.x, p.y, FLIGHT_SEEN); SFX.thunder(); document.body.classList.add('flying');
    }
    flightTick(dt) {   // 每幀：照緩起緩停挪人與鏡頭，沿路記進大地圖；飛到了就落下
      const f = this.flight, p = this.player; f.t += dt;
      const k = Math.min(1, f.t / f.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2;
      p.rx = f.x0 + (f.x1 - f.x0) * e; p.ry = f.y0 + (f.y1 - f.y0) * e;
      this.renderer.camX = p.rx + 0.5; this.renderer.camY = p.ry + 0.5; this.renderer.camInit = true;
      const cy = Math.round(p.ry); if (Math.abs(cy - f.sy) >= 6) { f.sy = cy; this.world.markSeen(Math.round(p.rx), cy, FLIGHT_SEEN); }
      if (k >= 1) this.pengLand();
    }
    pengLand() {
      const f = this.flight, p = this.player, w = this.world, d = f.dest; this.flight = null; document.body.classList.remove('flying');
      if (d.ship === 'hold' && (p.hold || []).includes(d.st)) { this.takeStack(d.st); p.holdSel = -1; p.sailing = true; p.ship = Object.assign(this.newShipFrom(d.st, d.st.n), d.r, { t: U.r4(w.time) }); }
      else if (d.ship === 'deck' && p.ship) Object.assign(p.ship, d.r);
      else p.sailing = false;
      p.swimming = false; p.shipMove = false; p.deploy = null;
      p.x = p.rx = p.fromX = d.x; p.y = p.ry = p.fromY = d.y; p.moveT = 0; this.ents.px = p.x; this.ents.py = p.y;
      this.renderer.camInit = false; this.renderer.shake = 0.5; this.barSig = ''; this.buildBag(); this.holdSig = '';
      w.markSeen(p.x, p.y, FLIGHT_SEEN);
      const R0 = p.regions || (p.regions = {}); if (!R0['南冥']) R0['南冥'] = { day: this.day(), at: '南冥' };
      p.kun.rode = this.day(); delete p.kun.ask; this.gatherCompanions(); (p.feats = p.feats || []).push({ id: '扶搖', text: '扶搖 · 乘鵬從北冥飛到南冥', day: this.day() });
      const far = Math.round(Math.hypot(f.x1 - f.x0, f.y1 - f.y0)), qq = G.zones(this.seed).find(z => z.id === '大風');
      const qn = qq ? '<br>青丘（大風的地界）在你的' + this.dirName(qq.x - p.x, qq.y - p.y) + '約 ' + Math.round(Math.hypot(qq.x - p.x, qq.y - p.y)) + ' 格' + ((p.bosses || {})['大風'] ? '。' : '，大風還在；走進牠的地界前會先問你進不進去。') : '';
      this.toast(tr('南冥', 'The Southern Darkness'), tr('「南冥者，天池也。」鵬在南冥的海上一折身，' + (d.ship ? '連人帶船把你放回水面' : '把你放在岸邊') + '，又往南去了。這一程約 ' + far + ' 格，整張紙從底下掠過，都記進了大地圖。' + qn, '「南冥者，天池也。」 — “The Southern Darkness is the Pool of Heaven.” Over the sea of the Southern Darkness the Peng banks and ' + (d.ship ? 'sets you and your boat back on the water' : 'sets you down on the shore') + ', then flies on south. The journey was about ' + far + ' tiles; the whole paper swept past beneath you, and all of it is now on the big map.' + (qq ? '<br>Qingqiu (Dafeng’s territory) lies about ' + Math.round(Math.hypot(qq.x - p.x, qq.y - p.y)) + ' tiles to your ' + this.dirName(qq.x - p.x, qq.y - p.y) + ((p.bosses || {})['大風'] ? '.' : '. Dafeng is still there; you will be asked before you enter its territory.') : '')), 14000);
      SFX.learn(); this.save();
    }
    pengPass() {
      const p = this.player; p.kun = { st: 'peng', day: this.day(), rise: 0 }; SFX.thunder();
      this.fx.push({ type: 'peng', x: p.x, y: p.y, t: 0, dur: 9, rise: 0 });
      (p.firsts = p.firsts || {}).peng = this.day(); p.feats = p.feats || []; p.feats.push({ id: '圖南', text: '圖南 · 鵬從頭頂飛過，往南冥去', day: this.day() });
      this.toast(tr('鵬之徙於南冥', 'The Peng flies south'), tr('「鵬之徙於南冥也，水擊三千里，摶扶搖而上者九萬里，去以六月息者也。」（《莊子·逍遙遊》）<br>一片比天還大的影子從頭頂掠過，往南去了。是你放回北冥的那條鯤。', '「鵬之徙於南冥也，水擊三千里，摶扶搖而上者九萬里，去以六月息者也。」 — “When the Peng sets out for the Southern Darkness, it strikes the water for three thousand li, rides the whirlwind up ninety thousand li, and departs on the winds of the sixth month.” (Zhuangzi, “Wandering Free”)<br>A shadow larger than the sky sweeps overhead and passes south. It is the Kun you set free in the Northern Darkness.'), 16000);
    }
    freshNear(x, y, r) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const ch = this.world.get(x + dx, y + dy), d = DB[ch]; if ((d && d.fresh) || ch === '泉') return true; } return false; }
    // ---------- 鼎（v0.8.14 使用者定）：跟灶一樣，面向鼎按 F 開界面，在界面裡添柴、煉丹、熬蜃珠、鑄虎符、煉朱羽；世界照常走，火照常燒 ----------
    openDing(t) { this.dingAt = U.key(t.x, t.y); $('ding').classList.remove('hidden'); this.keys.clear(); this.action = null; this.dingSig = ''; this.buildDing(); }
    closeDing() { $('ding').classList.add('hidden'); this.dingAt = null; }
    dingPos() { const [x, y] = U.unkey(this.dingAt); return { x, y }; }
    dingStore(name) { return this.dingAt ? this.shelfStore(this.dingPos(), name) : false; }   // 鼎的柴架（v0.8.15）
    dingBurnShelf(i) { return this.dingAt ? this.shelfBurn(this.dingPos(), i) : false; }
    dingFuel(name) {      // 跟灶同一張燃料表、同一個上限
      if (!this.dingAt) return false;
      const t = this.dingPos(), w = this.world, sec = this.fuelOf(name);
      if (!sec || this.count(name) < 1) return false;
      if (!this.fuelFits(t, sec)) return false;
      w.addFuel(t.x, t.y, sec); this.ach('FIRE'); this.removeItem(name, 1); if (name === '竹' && this.chuxiNight()) this.crackers(t); /* 除夕夜的爆竹（v0.9.66） */ this.message(tr('鼎下添' + (name === '煤' || name === '精煤' ? '煤' : '柴') + '。還能燒 ' + Math.round(w.stoveFuel(t.x, t.y)) + ' 息。', 'Added ' + (name === '煤' || name === '精煤' ? 'coal' : 'fuel') + ' under the cauldron. It will burn ' + Math.round(w.stoveFuel(t.x, t.y)) + ' more seconds.')); SFX.write(); this.buildBag(); this.buildDing(); return true;
    }
    dingMake(what) {      // what：蟾蜍肉／毒蟾肉（煉丹）、蜃殘體（熬蜃珠）、TOKENS 的殘體（鑄虎符、煉朱羽）；成不成、退什麼照原本的煉法
      if (!this.dingAt) return false;
      const t = this.dingPos();
      if (what === '蟾蜍肉' || what === '毒蟾肉') { if (this.count(what) < 1) { this.message(tr('囊裡沒有' + what + '。', 'You have no ' + tn(what) + ' in your bag.')); SFX.fail(); return false; } this.refinePill(t, what); }
      else if (what === '蜃殘體') this.brewPearl(t);
      else if (TOKENS[what]) this.castToken(t, what);
      else return false;
      this.buildBag(); this.buildDing(); return true;
    }
    dingRows() {          // 鼎裡煉得出的四樣：要什麼、囊裡有多少、夠不夠
      const row = (key, title, needs, odds, sta) => ({ key, title, needs: needs.map(([n, k]) => ({ n, k, c: this.count(n) })), odds, sta });
      const rows = [row('蜃殘體', '熬蜃珠', [['蜃殘體', PEARL_SHARDS], ['海水瓶', PEARL_BRINE], ['淡水瓶', PEARL_FRESH]], PEARL_P, PEARL_STA)];
      for (const shard in TOKENS) { const k = TOKENS[shard]; rows.push(row(shard, k.verb + k.out, [[shard, PEARL_SHARDS]].concat(Object.keys(k.need).map(n => [n, k.need[n]])), PEARL_P, TALLY_STA)); }
      for (const r of rows) r.ok = r.needs.every(x => x.c >= x.k);
      return rows;
    }
    buildDing() {
      if (!this.dingAt) return;
      const t = this.dingPos(), w = this.world, lit = w.stoveLit(t.x, t.y), p = this.player, pct = (v) => (this.test ? 100 : Math.round(v * 100)) + '%';
      $('ding-fire').innerHTML = tr((lit ? '<i class="fire">火旺，還能燒 ' + Math.round(w.stoveFuel(t.x, t.y) / (w.roomBy(t.x, t.y, '丹房') ? World.ROOM.dan : 1)) + ' 息</i>' : '<i>鼎冷火熄，先添柴</i>') + ' <small class="dim">（最多存 ' + w.stoveCap + ' 息' + (w.roomBy(t.x, t.y, '丹房') ? '；在丹房裡，柴燒得慢四分之一' : '') + '）</small>', (lit ? '<i class="fire">Blazing: it can burn ' + Math.round(w.stoveFuel(t.x, t.y) / (w.roomBy(t.x, t.y, '丹房') ? World.ROOM.dan : 1)) + ' more seconds</i>' : '<i>The cauldron is cold; add fuel first</i>') + ' <small class="dim">(holds up to ' + w.stoveCap + ' seconds' + (w.roomBy(t.x, t.y, '丹房') ? '; in an alchemy room, fuel burns a quarter slower' : '') + ')</small>');
      this.shelfRows(t, 'ding-shelf', 'ding-fuel');
      $('ding-pillnote').textContent = tr('已煉 ' + p.pillsMade + ' 顆' + (p.pillsMade < 3 ? '；前三顆無毒肉 8%、有毒肉 12%，第四顆起 1%、2%' : '；第四顆起無毒肉 1%、有毒肉 2%') + '；耗力 3', 'Elixirs made: ' + p.pillsMade + (p.pillsMade < 3 ? '; the first three succeed 8% of the time with toad meat and 12% with poison toad meat, then 1% and 2%' : '; from the fourth on, 1% with toad meat, 2% with poison toad meat') + '; costs 3 stamina');
      $('ding-pill').innerHTML = ['蟾蜍肉', '毒蟾肉'].map(n => { const c = this.count(n); return '<button data-make="' + n + '"' + (lit && c > 0 ? '' : ' disabled') + '><span class="ch" data-han>' + n + '</span> ×' + num(c) + ' <small>' + tr('煉丹：一塊 → 丹（這次 ' + pct(this.pillChance(n)) + '）', EN.cap(tn(n)) + ': one piece → elixir (' + pct(this.pillChance(n)) + ' this time)') + '</small></button>'; }).join('');
      $('ding-brew').innerHTML = this.dingRows().map(r => '<button data-make="' + r.key + '"' + (lit && r.ok ? '' : ' disabled') + '><span class="ch" data-han>' + r.title + '</span> <small>' + (EN.on ? EN.cap(tn(r.key === '蜃殘體' ? '蜃珠' : TOKENS[r.key] ? TOKENS[r.key].out : r.key)) + ': ' : '') + r.needs.map(x => '<span' + (x.c >= x.k ? '' : ' class="lack"') + '>' + tn(x.n) + ' ' + num(x.c) + '/' + x.k + '</span>').join(tr('、', ', ', '、')) + tr('，' + pct(r.odds) + '，耗力 ' + r.sta, ', ' + pct(r.odds) + ', stamina ' + r.sta) + '</small></button>').join('');
      $('ding-fuel').querySelectorAll('button').forEach(b => b.addEventListener('click', () => b.dataset.store ? this.dingStore(b.dataset.store) : this.dingFuel(b.dataset.fuel)));
      $('ding-shelf').querySelectorAll('button').forEach(b => b.addEventListener('click', () => this.dingBurnShelf(+b.dataset.shelf)));
      $('ding').querySelectorAll('button[data-make]').forEach(b => b.addEventListener('click', () => this.dingMake(b.dataset.make)));
    }
    tickDing() {          // 界面開著時：鼎被拆了或人走開了就關；火滅了或囊變了就重畫；剩幾息每息更新
      if (!this.dingAt) return;
      const t = this.dingPos(), w = this.world;
      if (w.get(t.x, t.y) !== '鼎' || U.cheb(this.player.x, this.player.y, t.x, t.y) > 1) { this.closeDing(); return; }
      const sig = (w.stoveLit(t.x, t.y) ? 1 : 0) + '|' + this.player.bag.map(s => s.n + s.c).join(',') + '|' + this.player.pillsMade;
      if (sig !== this.dingSig) { this.dingSig = sig; this.buildDing(); }
      else if (w.stoveLit(t.x, t.y)) { const left = Math.round(w.stoveFuel(t.x, t.y)); if (left !== this.dingLeft) { this.dingLeft = left; $('ding-fire').innerHTML = tr('<i class="fire">火旺，還能燒 ' + left + ' 息</i> <small class="dim">（最多存 ' + w.stoveCap + ' 息）</small>', '<i class="fire">Blazing: ' + left + ' seconds of fire left</i> <small class="dim">(holds up to ' + w.stoveCap + ' seconds)</small>'); } }
    }
    // ---------- 數值提醒：不到五成亮燈（HUD），不到四分之一彈窗（宗師只亮燈）；回到五成以上才會再提醒 ----------
    vitalFracs() { const p = this.player; return [['hp', '命', p.hp / p.hpMax], ['food', '飽', p.food / 100], ['warm', '暖', p.warm / 100], ['sta', '力', p.sta / p.staMax], ['san', '愜意', p.san / 100]]; }
    checkWarn() {
      const p = this.player; if (p.dead) return;
      if (!p.warnLow) p.warnLow = {};
      const low = [];
      for (const [k, name, frac] of this.vitalFracs()) { if (frac < WARN_POP) { if (!p.warnLow[k]) low.push([k, name]); } else if (frac >= WARN_LIGHT) p.warnLow[k] = false; }
      if (!low.length) return;
      if (this.warnOpen || this.fogAsk || this.seaAsk || p.knock > 0 || this.paused) return;   // 別的彈窗開著就等一等
      for (const [k] of low) p.warnLow[k] = true;
      if (this.diff.warn && this.warnEnabled) this.showWarn(low);
    }
    showWarn(low) {
      const ADVICE = { hp: tr('別打了：吃藥療傷，找有磚圍著的地方歇著。飽、暖、力、愜意都在七成五以上，命才慢慢回。', 'Stop fighting: take medicine and rest somewhere walled with bricks. Life only creeps back when food, warmth, stamina and ease are all at 75% or more.'), food: tr('吃點東西：野果、烤魚、烤肉。餓到底會掉命。', 'Eat something: wild fruit, grilled fish, grilled meat. If your food runs out, you lose life.'), warm: tr('靠近火把、灶火或燈，穿上衣甲，別在夜裡吹風。冷到底會掉命。', 'Get near a torch, a stove fire or a lamp, put on clothes and armour, and keep out of the night wind. If your warmth runs out, you lose life.'), sta: tr('停下手上的活，歇著或睡一覺。力竭會掉命。', 'Stop what you’re doing; rest or sleep. Exhaustion costs life.'), san: tr('點亮火把、離開黑處與魄，做點東西、吃點好的。愜意歸零會神志不清。', 'Light a torch, get away from the dark and the wraiths, make something, eat something good. When ease hits zero, your mind slips.') };
      this.warnOpen = true; this.paused = true; this.keys.clear(); this.action = null;
      $('warn-title').textContent = tr(low.map(x => x[1]).join('、') + '不到四分之一', low.map(x => ({ hp: 'Life', food: 'Food', warm: 'Warmth', sta: 'Stamina', san: 'Ease' })[x[0]]).join(', ') + ' below a quarter');
      $('warn-text').innerHTML = low.map(([k, name]) => '<b>' + tr(name, ({ hp: 'Life', food: 'Food', warm: 'Warmth', sta: 'Stamina', san: 'Ease' })[k]) + '</b>' + tr('：', ': ') + ADVICE[k]).join('<br>');
      $('warn').classList.remove('hidden');
    }
    closeWarn() { $('warn').classList.add('hidden'); this.warnOpen = false; this.paused = false; }
    fogUseFan() {
      const id = this.fogAsk; if (!id || this.count('扇') < 1) return;
      this.closeFog(); this.blowFog(this.world.fogs.get(id));
    }
    fogRefuse() {
      const id = this.fogAsk; if (!id) return;
      this.closeFog(); this.player.inFog = id; this.fogToll();
    }
    blowFog(f) {
      if (!f) return;
      const c = this.world.fogCenter(f);
      this.removeItem('扇', 1); this.world.removeFog(f.id); this.player.inFog = 0;
      this.fx.push({ type: 'write', x: Math.round(c.x), y: Math.round(c.y), ch: '風', color: G.INK.water, t: 0, dur: 0.7 });
      this.message(tr('一把扇子搧下去，霧障散了。囊中還有扇子 ' + this.count('扇') + ' 把。', 'One sweep of the fan and the fog bank scatters. Fans left in your bag: ' + this.count('扇') + '.')); SFX.absorb(); this.buildBag();
    }
    fogToll() {           // 五樣數值各掉當前的一成（精確到小數點後四位，顯示才四捨五入）；命不會因此歸零
      const p = this.player, cut = (v) => U.r4(v * FOG_TOLL), parts = [];
      const lose = { '命': cut(p.hp), '飽': cut(p.food), '暖': cut(p.warm), '力': cut(p.sta), '愜意': cut(p.san) };
      p.hp = Math.max(Math.min(p.hp, 1), p.hp - lose['命']); p.food -= lose['飽']; p.warm -= lose['暖']; p.sta -= lose['力']; p.san -= lose['愜意'];
      for (const k in lose) parts.push(k + ' −' + this.shown('fog' + k, lose[k]));
      this.fx.push({ type: 'float', x: p.x, y: p.y, text: '霧', color: G.INK.ash, t: 0, dur: 1.2 });
      this.message(tr('穿霧而過：' + parts.join('、') + '。', 'You push through the fog: ' + parts.map(x => x.replace(/^(命|飽|暖|力|愜意)/, k => ({ '命': 'life', '飽': 'food', '暖': 'warmth', '力': 'stamina', '愜意': 'ease' })[k])).join(', ') + '.')); SFX.fail();
    }
    // 停船：只停在真的水上。灘在漲潮時讀起來是「水」，停在那裡退潮就擱淺，還會堵住去燈塔的路
    // v0.8.17：先停在原地（船身左上角 x0、y0，擺向照舊），停不住才找最近停得住的地方；shallowOnly 只停淺水
    parkShip(x, y, shallowOnly, maxR) {
      const w = this.world, s = this.shipNow() || World.newShip('孤帆'), dir = s.dir || 'v';
      const ok = (i, j) => this.shipWater(i, j) && (!shallowOnly || w.raw(i, j) === '水');
      const fits = (i, j) => w.shipFits(s.kind, i, j, ok, dir);
      const sx = s.x0 === undefined ? x : s.x0, sy = s.y0 === undefined ? y : s.y0;
      const at = fits(sx, sy) ? [sx, sy] : this.nearestTile(sx, sy, fits, maxR);
      if (at) { this.shipCap(at[0], at[1]); w.addShip(at[0], at[1], this.shipRec(Object.assign({}, s, { dir }))); this.player.ship = null; }   // v0.9.35 自查：開船進來再上岸也照船數上限（原本只在下水時算，開進來停就繞過去了）
      return at;
    }
    nearestTile(x0, y0, ok, maxR) {     // 由近而遠一圈圈找
      for (let r = 0; r <= maxR; r++) for (let i = -r; i <= r; i++) for (const [x, y] of r ? [[x0 + i, y0 - r], [x0 + i, y0 + r], [x0 - r, y0 + i], [x0 + r, y0 + i]] : [[x0, y0]]) if (ok(x, y)) return [x, y];
      return null;
    }
    freeNear(x, y, outside, strict) {   // outside：找給生靈站的格子，不能在小屋裡；strict：找不到回 null（不退回出生點）
      for (const [dx, dy] of N8) if (this.world.walkable(x + dx, y + dy) && !(outside && this.world.sheltered(x + dx, y + dy, '鷹'))) return { x: x + dx, y: y + dy };
      if (outside) for (let r = 2; r <= 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((Math.abs(dx) === r || Math.abs(dy) === r) && this.world.walkable(x + dx, y + dy) && !this.world.sheltered(x + dx, y + dy, '鷹')) return { x: x + dx, y: y + dy };
      return strict ? null : this.spawn;
    }

    // ---------- 囊：十六格 ----------
    // 佔幾格（v0.8.3 使用者定）：船在囊裡、櫃裡一艘一欄、不疊放，孤帆佔兩格、方舟佔五格；其餘一疊一格
    spanOf(n) { const it = G.item(n); return (it && it.span) || 1; }
    bagUsed(list) { let k = 0; for (const s of (list || this.player.bag)) k += this.spanOf(s.n); return k; }
    isShip(n) { const it = G.item(n); return !!(it && it.ship); }   // 孤帆、方舟：v0.8.19 起進船艙不進囊
    holdPick() { const p = this.player, h = p.hold || []; return h[p.holdSel] || h[0] || null; }   // 船艙裡選中的那艘；沒選就第一艘
    has(n) { if (this.isShip(n)) return this.count(n) > 0; return this.player.bag.some(s => s.n === n) || (n === '油脂' && this.count('油脂') > 0); }
    count(n) { if (this.isShip(n)) return (this.player.hold || []).filter(s => s.n === n).length; if (this.test && this.infOf(n)) return Infinity; let c = 0; for (const s of this.player.bag) { if (s.n === n) c += s.c; if (n === '油脂' && s.n === '麻布包') c += s.oil || 0; } return c; }   // 油脂裝在麻布包裡（v0.8.3），數的是包裡的份數
    canAdd(n, c, extra) {   // extra 跟 addItem 的一樣（v0.9.35 自查：原本不看，帶耐久的網、新穀做的菜以為疊得上去，放不下的那份就沒了）
      c = c || 1; if (this.isShip(n)) return (this.player.hold || []).length + c <= HOLD_MAX;   // 船：船艙最多三艘
      const bag = this.player.bag, it = G.item(n), used = this.bagUsed();
      if (n === '油脂') return this.oilRoom() >= c;
      if (this.infOk(n, extra)) return bag.some(s => s.n === n && s.dur === undefined && !s.store) || used < this.slots();   // 測試格：有一疊就收得下
      if ((it && (it.dur || it.single)) || (extra && (extra.dur !== undefined || extra.store))) return Math.max(0, c - (this.isTool(n) ? Math.max(0, this.toolSlots() - this.player.tools.length) : 0)) * this.spanOf(n) + used <= this.slots();   // 只有兵器農具進具欄（陶釜陶甑、衣甲只進囊）
      const q = (extra && extra.q) || '';
      for (const s of bag) if (s.n === n && s.dur === undefined && !s.store && s.c < STACK && (s.q || '') === q) c -= Math.min(c, STACK - s.c);   // 裝著東西的櫃、灶、鼎自成一格，不算空位（跟 addItem 一致；v0.8.15 自查）
      return c <= 0 || used + Math.ceil(c / STACK) <= this.slots();
    }
    swapOk(from, to) { if (this.canAdd(to, 1)) return true; const ss = this.player.bag.filter(x => x.n === from); return ss.length === 1 && ss[0].c === 1; }   // 用掉一個 from 換一個 to 放不放得下（v0.8.8）
    // 麻布包（v0.8.3 使用者定）：油脂只能裝在麻布包裡，一個包裝八份；包不是耗材，用的是包裡的份數
    oilRoom() { if (this.test && this.player.bag.some(s => s.n === '麻布包')) return Infinity; let k = 0; for (const s of this.player.bag) if (s.n === '麻布包') k += OIL_PER_BAG - (s.oil || 0); return k; }
    addOil(c) { if (this.test) { const b = this.player.bag.find(s => s.n === '麻布包'); if (b) { b.inf = true; b.oil = OIL_PER_BAG; this.barSig = ''; return 0; } }   // 測試格：包裡的油無數
      for (const s of this.player.bag) { if (s.n !== '麻布包' || c <= 0) continue; const k = Math.min(c, OIL_PER_BAG - (s.oil || 0)); s.oil = (s.oil || 0) + k; c -= k; } this.barSig = ''; return c; }
    takeOil(c) { if (this.test && this.infOf('油脂')) return; const bags = this.player.bag.filter(s => s.n === '麻布包' && s.oil > 0).sort((a, b) => a.oil - b.oil); for (const s of bags) { if (c <= 0) break; const k = Math.min(c, s.oil); s.oil -= k; c -= k; } this.barSig = ''; }   // 先用少的那包
    addItem(n, c, extra) {
      const bag = this.player.bag, it = G.item(n);
      if (this.isShip(n)) { const h = this.player.hold = this.player.hold || []; while (c > 0 && h.length < HOLD_MAX) { h.push(Object.assign({ n, c: 1 }, extra && extra.ship ? { ship: extra.ship } : {})); c--; } this.holdSig = ''; return c; }   // 船進船艙（v0.8.19），放不下的回傳
      if (n === '油脂') return this.addOil(c);   // 油脂進麻布包（v0.8.3）；沒包、包滿了就回傳放不下的份數
      if (this.infOk(n, extra)) return this.addInf(n, c);   // 測試格：採到、做出來的東西都是無數個（v0.8.10）
      if ((it && (it.dur || it.single)) || (extra && (extra.dur !== undefined || extra.store))) {     // 工具、穿過的衣甲、燈帽、裝著東西的櫃、船、麻布包各佔一欄
        const tools = this.player.tools, isTool = this.isTool(n), ex = {}; for (const k in extra || {}) if (extra[k] !== undefined) ex[k] = extra[k]; extra = ex;   // 沒值的欄位不帶（免得蓋掉預設，例如麻布包的油 0）
        if (n === '麻布包' && extra.oil === undefined) extra.oil = 0;
        while (c > 0 && isTool && tools.length < this.toolSlots()) { tools.push(Object.assign({ n, c: 1, dur: it.dur }, extra || {})); if (this.player.tool < 0) this.player.tool = tools.length - 1; c--; }
        while (c > 0 && this.bagUsed() + this.spanOf(n) <= this.slots()) { bag.push(Object.assign({ n, c: 1 }, it && it.dur ? { dur: it.dur } : {}, it && it.single && it.fuel !== undefined ? { fuel: it.fuel } : {}, extra || {})); c--; }
        this.barSig = ''; return c;
      }
      // 果：每顆帶著摘下的日數（extra.ds 由陳到新；舊格式 extra.d 整批同一天；沒給就是今天摘的），不分堆，陳的先放
      let days = null;
      if (this.aged(n)) { days = extra && extra.ds ? extra.ds.slice().sort((a, b) => a - b) : []; while (days.length < c) days.push(extra && extra.d !== undefined ? extra.d : this.day()); }   // v0.9.19：五穀也一顆一顆記收的日子
      const q = (extra && extra.q) || '';   // 菜是新穀還是陳穀做的（v0.9.19）：不一樣的分開疊
      for (const s of bag) {
        if (s.n !== n || s.dur !== undefined || s.store || s.c >= STACK || (s.q || '') !== q) continue;
        const k = Math.min(c, STACK - s.c);
        if (days) { this.fruitDays(s); s.ds.push(...days.splice(0, k)); s.ds.sort((a, b) => a - b); }
        s.c += k; c -= k; if (!c) break;
      }
      while (c > 0 && this.bagUsed() < this.slots()) { const k = Math.min(c, STACK); const s = { n, c: k }; if (days) s.ds = days.splice(0, k); if (q) s.q = q; bag.push(s); c -= k; }
      this.barSig = '';
      return c;
    }
    // 果：一疊裡每顆各記摘下的日數 ds（由陳到新）；舊存檔整疊一個 d 的，補成 ds
    fruitDays(s) {
      if (s.inf) return [this.day()];   // 測試格的果：無數個、一直是新摘的
      if (!Array.isArray(s.ds)) s.ds = [];
      const d0 = s.d !== undefined ? s.d : this.day();
      while (s.ds.length < s.c) s.ds.push(d0);
      if (s.ds.length > s.c) s.ds.length = s.c;
      delete s.d;
      s.ds.sort((a, b) => a - b);
      return s.ds;
    }
    grainNote(s) {       // 滑鼠停在五穀上（v0.9.19）：每批收了幾日
      const ds = this.fruitDays(s), today = this.day(), m = new Map();
      for (const d of ds) { const a = today - d; m.set(a, (m.get(a) || 0) + 1); }
      if (EN.on) return [...m.entries()].sort((a, b) => b[0] - a[0]).map(([a, k]) => (a >= 1 ? 'reaped ' + EN.pl(a, 'day') + ' ago' : 'reaped today') + ' ×' + k).join(', ') + '. Within ' + GRAIN_NEW + ' days of reaping it is new grain (dishes give 30% less); after ' + GRAIN_OLD + ' days it is aged grain (only 15% less). The oldest is used first.';
      return [...m.entries()].sort((a, b) => b[0] - a[0]).map(([a, k]) => (a >= 1 ? '收了 ' + a + ' 日' : '今天收的') + ' ×' + k).join('、') + '；收了 ' + GRAIN_NEW + ' 日內是新穀（菜的增益少三成），放過 ' + GRAIN_OLD + ' 日成陳穀（只少一成五），先用最陳的。';
    }
    fruitNote(s) {       // 滑鼠停在果上：每批放了幾夜
      const ds = this.fruitDays(s), today = this.day(), m = new Map();
      for (const d of ds) { const a = today - d; m.set(a, (m.get(a) || 0) + 1); }
      if (EN.on) return [...m.entries()].sort((a, b) => b[0] - a[0]).map(([a, k]) => (a >= 1 ? EN.pl(a, 'night') + ' old' : 'picked today') + ' ×' + k).join(', ') + '. The oldest is eaten first; after fifteen nights fruit turns boozy.';
      return [...m.entries()].sort((a, b) => b[0] - a[0]).map(([a, k]) => (a >= 1 ? a + ' 夜' : '今天摘的') + ' ×' + k).join('、') + '；先吃最陳的，放滿十五夜變醉果。';
    }
    aged(n) { return n === '果' || !!(ITEMS[n] && ITEMS[n].seed); }   // 一顆一顆記日子的：果（醉）、五穀（新穀陳穀，v0.9.19）
    grainAge(s) { return this.day() - this.fruitDays(s)[0]; }
    // 先吃陳的：每一顆都從所有果裡挑摘得最早的；回傳拿掉的那幾顆的日數
    takeFruit(c) { return this.takeAged('果', c); }
    takeAged(n, c) {   // 果與五穀（v0.9.19）：先用最陳的
      const p = this.player, bag = p.bag, taken = [];
      if (bag.some(s => s.n === n && s.inf)) { while (c-- > 0) taken.push(this.day()); return taken; }
      while (c > 0) {
        let best = null;
        for (const s of bag) { if (s.n !== n || s.c <= 0) continue; this.fruitDays(s); if (!best || s.ds[0] < best.ds[0]) best = s; }
        if (!best) break;
        taken.push(best.ds.shift()); best.c--; c--;
        if (best.c <= 0) bag.splice(bag.indexOf(best), 1);
      }
      if (p.sel >= bag.length) p.sel = Math.max(0, bag.length - 1);
      this.barSig = '';
      return taken;
    }
    removeItem(n, c) {
      const bag = this.player.bag;
      if (this.isShip(n)) { const h = this.player.hold || []; for (let i = h.length - 1; i >= 0 && c > 0; i--) if (h[i].n === n) { h.splice(i, 1); c--; } this.fixHoldSel(); return; }
      if (this.test && this.infOf(n)) return;   // 測試格：無數個，用不完
      if (this.aged(n)) { this.takeAged(n, c); return; }
      if (n === '油脂') { this.takeOil(c); return; }
      for (let i = bag.length - 1; i >= 0 && c > 0; i--) { if (bag[i].n !== n) continue; const k = Math.min(c, bag[i].c); bag[i].c -= k; c -= k; if (bag[i].c <= 0) bag.splice(i, 1); }
      if (this.player.sel >= bag.length) this.player.sel = Math.max(0, bag.length - 1);
      this.barSig = '';
    }
    held() { return this.player.bag[this.player.sel] || null; }
    // 具欄：六格工具，P 換手持（含空手）
    isTool(n) { const it = ITEMS[n]; return !!(it && it.tool && it.dur); }
    activeTool() { return this.player.tools[this.player.tool] || null; }
    heldTool() { const s = this.activeTool(); return s ? ITEMS[s.n].tool : null; }
    heldDmg() { const s = this.activeTool(); return s ? (GODS.indexOf(s.n) >= 0 ? this.godDmg(s.n) : ITEMS[s.n].dmg || 0) : 0; }
    wearTool() {
      const p = this.player, s = this.activeTool(); if (!s || this.test) return;   // 測試格：工具、神兵都不掉耐久
      s.dur--; this.barSig = '';
      if (s.dur <= 0) { const n = s.n; p.tools.splice(p.tool, 1); if (p.tool >= p.tools.length) p.tool = p.tools.length - 1; this.toast(tr('「' + n + '」鈍壞了', EN.cap(tn(n)) + ' is worn out'), tr('石子磨石，再做一把。', 'Grind stone with pebbles to make another.')); SFX.fail(); }
    }
    cycleTool(d) {
      const p = this.player, n = p.tools.length;
      if (!n) { p.tool = -1; this.message(tr('具欄空空。石一、石子一、木一可磨出工具。', 'Your tool slots are empty. Grind 1 stone, 1 pebble and 1 wood into a tool.')); return; }
      p.tool = p.tool + d; if (p.tool >= n) p.tool = -1; else if (p.tool < -1) p.tool = n - 1;
      this.message(tr(p.tool < 0 ? '空手。' : '手持「' + p.tools[p.tool].n + '」。', p.tool < 0 ? 'Empty-handed.' : 'In hand: ' + tn(p.tools[p.tool].n) + '.')); this.buildBag();
    }
    toolGroup(n) { const t = ITEMS[n] && ITEMS[n].tool; return t && FARM_KINDS.indexOf(t) >= 0 ? 'farm' : 'weapon'; }   // 鎬鋤斧是農具，其餘（刀劍彈弓神兵）是武器
    sortTools() {   // 武器在前、農具在後（穩定排序，同一段裡照放進來的先後）；手上那把跟著走
      const p = this.player, cur = p.tools[p.tool] || null, w = (s) => (this.toolGroup(s.n) === 'farm' ? 1 : 0);
      if (p.tools.every((s, i) => i === 0 || w(p.tools[i - 1]) <= w(s))) return;
      p.tools.sort((a, b) => w(a) - w(b)); p.tool = cur ? p.tools.indexOf(cur) : -1;
    }
    cycleGroup(group) {   // P 換武器、O 換農具：同一段裡輪著換，換到最後一把之後是空手；從另一段或空手按下去，拿這段的第一把。神兵有 L，不在 P 的輪替裡
      const p = this.player; this.sortTools();
      const idx = []; p.tools.forEach((s, i) => { if (this.toolGroup(s.n) === group && GODS.indexOf(s.n) < 0) idx.push(i); });
      if (!idx.length) { this.message(tr(group === 'farm' ? '沒有農具。石一、石子一、木一可磨鎬、鋤、斧。' : '沒有武器。石一、石子一、木一可磨刀、劍；木二麻三做彈弓。', group === 'farm' ? 'No farm tools. Grind 1 stone, 1 pebble and 1 wood into a pick, hoe or axe.' : 'No weapons. Grind 1 stone, 1 pebble and 1 wood into a saber or sword; 2 wood and 3 hemp make a slingshot.')); return; }
      const at = idx.indexOf(p.tool); p.tool = at < 0 ? idx[0] : at + 1 < idx.length ? idx[at + 1] : -1;
      this.prevTool = null; this.barSig = '';
      this.message(tr(p.tool < 0 ? '空手。' : '手持「' + p.tools[p.tool].n + '」。', p.tool < 0 ? 'Empty-handed.' : 'In hand: ' + tn(p.tools[p.tool].n) + '.')); this.buildBag();
    }
    stoneToCrush() {   // 要磨回石子的那把：手上是石器就是它，否則囊裡第一把石器
      const p = this.player, s = this.activeTool();
      if (s && STONE_TOOLS.indexOf(s.n) >= 0) return { s, from: 'tools' };
      const b = p.bag.find(x => STONE_TOOLS.indexOf(x.n) >= 0); return b ? { s: b, from: 'bag' } : null;
    }
    // 神兵與彈弓各有專鍵（v0.5.7）：L 拿出神兵（手上已是神兵就換另一件）、P 收回；Y 拿出彈弓、再按收起。
    // 收回時回到拿出前手上那把（拿出前是空手、或那把已經不在了就空手）；在神兵與彈弓之間換來換去不改記著的那把。
    isSpecial(s) { return !!s && (GODS.indexOf(s.n) >= 0 || s.n === '彈弓'); }
    takeOut(names) {   // 拿出 names 裡的一件（具欄優先，沒有就從囊移進具欄）；回傳那件、沒有回 null、具欄滿了回 false
      const p = this.player, cur = this.activeTool();
      let i = p.tools.findIndex(s => names.indexOf(s.n) >= 0 && s !== cur);
      if (i < 0) { const b = p.bag.findIndex(s => names.indexOf(s.n) >= 0); if (b < 0) return null; const s = p.bag[b]; if (!this.equipFromBag(b)) return false; i = p.tools.indexOf(s); }   // 移進具欄後會排序，用那件找回位置
      if (!this.isSpecial(cur)) this.prevTool = cur;
      p.tool = i; this.barSig = ''; this.buildBag(); SFX.write(); return p.tools[i];
    }
    putAway() {
      const p = this.player, cur = this.activeTool(), prev = this.prevTool, j = prev ? p.tools.indexOf(prev) : -1;
      p.tool = j; this.prevTool = null; this.barSig = ''; this.buildBag();
      this.message(tr('收起「' + (cur ? cur.n : '') + '」，' + (j >= 0 ? '手持「' + prev.n + '」。' : '空手。'), 'Put away the ' + tn(cur ? cur.n : '') + '; ' + (j >= 0 ? 'in hand: ' + tn(prev.n) + '.' : 'empty-handed.')));
    }
    drawGodN(i) {   // 7 九閽鳴雷、8 燭龍焚溟、9 青冥落羽（對空神兵，v0.8.25）
      const name = GODS[i], cur = this.activeTool();
      if (!name) { this.message(tr('第三件神兵（對空）還沒鑄成。', 'The third divine weapon (against the sky) hasn’t been forged yet.')); return; }
      if (cur && cur.n === name) { this.message(tr('手上就是「' + name + '」。P 收回。', 'You already hold ' + tn(name) + '. P to put it away.')); return; }
      const got = this.takeOut([name]);
      if (got) this.message(tr('拿出「' + got.n + '」。P 收回。', 'Drew ' + tn(got.n) + '. P to put it away.')); else if (got === null) this.message(tr('沒有「' + name + '」。膽氣卅一重可鑄。', 'You have no ' + tn(name) + '. It can be forged at courage tier 31.'));
    }
    drawGod() {
      const cur = this.activeTool(), holding = !!cur && GODS.indexOf(cur.n) >= 0, got = this.takeOut(GODS);
      if (got) { this.message(tr('拿出「' + got.n + '」。P 收回。', 'Drew ' + tn(got.n) + '. P to put it away.')); return; }
      if (got === false) return;   // 具欄滿了，equipFromBag 已經說了
      this.message(tr(holding ? '手持「' + cur.n + '」，只有這一件神兵。P 收回。' : '沒有神兵。膽氣卅一重可鑄九閽鳴雷與燭龍焚溟。', holding ? 'You hold ' + tn(cur.n) + ', your only divine weapon. P to put it away.' : 'No divine weapon. At courage tier 31 you can forge Thunder of the Nine Gates and Zhulong’s Sea Fire.'));
    }
    toggleSling() {
      const cur = this.activeTool();
      if (cur && cur.n === '彈弓') { this.putAway(); return; }
      const got = this.takeOut(['彈弓']);
      if (got) this.message(tr('拿出彈弓：E 射面前九格內最近的獸。Y 收起。', 'Slingshot out: E shoots the nearest beast within 9 tiles ahead. Y to put it away.'));
      else if (got === null) this.message(tr('沒有彈弓。木二、麻三可做（製作的「具」）。', 'No slingshot. You can make one from 2 wood and 3 hemp (crafting, under Tools).'));
    }
    equipFromBag(i) {
      const p = this.player, s = p.bag[i]; if (!s || !this.isTool(s.n)) return false;
      if (p.tools.length >= this.toolSlots()) { this.message(tr('具欄滿了。', 'Your tool slots are full.')); SFX.fail(); return false; }
      p.bag.splice(i, 1); p.tools.push(s); if (p.tool < 0) p.tool = p.tools.length - 1;
      if (p.sel >= p.bag.length) p.sel = Math.max(0, p.bag.length - 1);
      this.barSig = ''; this.buildBag(); this.message(tr('「' + s.n + '」移進具欄。', EN.cap(tn(s.n)) + ' moved to your tool slots.')); SFX.write(); return true;
    }
    unequipToBag(i) {
      const p = this.player, s = p.tools[i]; if (!s) return;
      if (this.bagUsed() >= this.slots()) { this.message(tr('囊已滿。', 'Your bag is full.')); SFX.fail(); return; }
      p.tools.splice(i, 1); p.bag.push(s); if (p.tool >= p.tools.length) p.tool = p.tools.length - 1;
      this.barSig = ''; this.buildBag(); this.message(tr('「' + s.n + '」移回囊。', EN.cap(tn(s.n)) + ' moved back to your bag.')); SFX.write();
    }
    spendSta(n) { const p = this.player; if (p.sta < n) { this.message(tr('力有未逮，且歇一歇。', 'Your strength is spent; rest a while.')); SFX.fail(); return false; } p.sta -= n; return true; }

    // ---------- 移動 ----------
    pass(x, y, ox, oy) {   // (ox, oy)：從哪一格走過來，不給就是人現在站的那格（找路時一格一格試）
      const ch = this.world.get(x, y), d = DB[ch];
      if (this.player.sailing) { if (this.onDeck(x, y)) return !this.isDeckBed(x, y); if (this.world.raw(x, y) === '灘') return true; }   // 方舟上的床擋路（v0.9.59）   // v0.8.17 船上：船身裡隨便走；走下船照陸上的規矩（灘漲潮也涉得上岸）
      else if (this.player.swimming) return d.kind === 'water' || d.walk > 0;
      const w = this.world, p = this.player, ax = ox === undefined ? p.x : ox, ay = oy === undefined ? p.y : oy;
      if (ch === '水' && w.raw(x, y) === '灘' && w.raw(ax, ay) === '灘') return true;   // 漲潮困在灘上：可涉水走到別的灘
      if (ch === '台') { const here = w.get(ax, ay); if (here !== '台' && here !== '階') return false; }   // 台要從階或台走上去（下台可以直接跳）
      return d.walk > 0 || ch === '燈' || ('水川湖池'.indexOf(ch) >= 0 && this.has('竹筏'));   // 竹筏：淺水與河湖池（v0.7）   // 燈：人跨得過（獸照 canStand 過不去，魄本來就穿磚）
    }
    handleMove(dt) {
      const p = this.player;
      if (p.moveT > 0) {
        p.moveT -= dt;
        const k = 1 - Math.max(0, p.moveT) / p.stepDur;
        p.rx = U.lerp(p.fromX, p.x, k); p.ry = U.lerp(p.fromY, p.y, k);
        if (p.moveT <= 0) { p.rx = p.x; p.ry = p.y; this.onArrive(); }
        else return;
      } else if (p.moveT < 0) p.moveT = 0;   // v0.9.6：上一幀走完了、這一幀沒接著走——多過的那一點時間不留到下回（只接給緊接著的那一步）
      if (p.knock > 0 || p.dead || p.dozeT > 0) return;   // 打盹（v0.9.59）
      let dx = 0, dy = 0, sx = 0, sy = 0;
      if (p.insane && !p.ctrl) { const d = N8[Math.floor(Math.random() * 8)]; dx = d[0]; dy = d[1]; }   // 失控：亂走
      else for (const code of this.keys) { const d = DIRS[code], k = SHIP_KEYS[code]; if (d) { dx += d[0]; dy += d[1]; } if (k) { sx += k[0]; sy += k[1]; } }
      dx = U.sign(dx); dy = U.sign(dy); sx = p.sailing ? U.sign(sx) : 0; sy = p.sailing ? U.sign(sy) : 0;
      if (p.confuseT > 0) { if (dx || dy) { const t = dx; dx = -dy; dy = t; } if (this.path || this.follow) this.stopWalk(); }   // 亂（v0.8.25，設計稿〈一〉）：方向鍵轉九十度（往上走成往右）；滑鼠點的路也走不成
      if (dx || dy || sx || sy) this.stopWalk();                       // 按了方向鍵（或開船）：滑鼠點的路不走了、也不跟了
      else if ((this.path || this.follow) && !(p.insane && !p.ctrl)) { this.followPath(); return; }
      if (sx && sy) { const k = sx + ',' + sy; if (!this.shipDiag || this.shipDiag.k !== k) this.shipDiag = { k, dir: Math.random() < 0.5 ? 'h' : 'v' }; } else this.shipDiag = null;   // v0.8.21 使用者定：兩鍵一起按斜著開，哪邊長隨機定，放開一個鍵才重抽
      if (!dx && !dy) { if (sx || sy) { if (this.action) this.action = null; const want = this.shipDiag && this.shipDiag.dir; this.shipStep(sx, sy, want) || (sx && sy && (this.shipStep(sx, 0, want) || this.shipStep(0, sy, want))); } return; }   // 1234 開船（v0.8.17）
      p.fx = dx; p.fy = dy;
      if (this.action) this.action = null;
      this.tryStep(dx, dy) || (dx && dy && (this.tryStep(dx, 0) || this.tryStep(0, dy)));
    }
    // ---------- 滑鼠點格子走過去（v0.6.5；v0.6.6 使用者改）：不踩上點的那一格，而是走到它周圍八格裡站得上去、走起來離人最近的那一格，面向它，
    // 好接著對它取、放、打；點的是會動的生靈，就一直跟著，跟到牠身旁一格、面向牠為止 ----------
    unsafe(x, y) { return !!(this.world.info(x, y).bog || this.world.fogAt(x, y)); }   // 沼澤與霧障：找路時先避開（v0.6.7）
    openGround(x, y) {   // 空地（v0.7.1 使用者定：點了就直接走上去）：地面、白紙、草花，與棧台階這些本來就是給人走的；沼澤、有生靈站著、站不上去的不算
      const ch = this.world.get(x, y), d = DB[ch];
      if (this.onDeck(x, y)) return !this.ents.beastAt(x, y);   // 船上：甲板也是空地（v0.8.17）
      if (!d || d.walk <= 0 || d.bog || this.ents.at(x, y)) return false;
      return d.kind === 'ground' || d.kind === 'blank' || '草花棧台階'.indexOf(ch) >= 0;
    }
    planPath(tx, ty, onto) {   // 先找安全的路（不踩沼澤、霧障）；找不到才退而求其次，回 { path, safe }；onto：走上那一格（點的是空地）
      const safe = this.findPath(tx, ty, false, onto); if (safe) return { path: safe, safe: true };
      const any = this.findPath(tx, ty, true, onto); return any ? { path: any, safe: false } : null;
    }
    findPath(tx, ty, risky, onto) {   // 從人到 (tx, ty) 周圍八格之一的路（A*、八方向、斜走不貼角、繞開獸站的格；risky 不給就也繞開沼澤與霧障）；人已經在旁邊就回空路；到不了回 null
      const p = this.player, sx = p.x, sy = p.y, K = (x, y) => (x - sx + PATH_R) * (2 * PATH_R + 1) + (y - sy + PATH_R);
      const near = onto ? 0 : 1, done = (x, y) => U.cheb(x, y, tx, ty) === near;   // 空地走上去；其餘走到旁邊一格
      const cost = new Map([[K(sx, sy), 0]]), from = new Map(), heap = [[Math.max(0, U.cheb(sx, sy, tx, ty) - near), 0, sx, sy]];
      const beasts = new Set(); for (const e of this.ents.list) if (this.ents.beastAt(e.x, e.y) === e) for (const [cx, cy] of this.ents.cellsOf(e)) beasts.add(U.key(cx, cy));   // 獸站的格子繞開（找路當下的位置；野牛連尾巴兩格）
      const push = (e) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top; };
      let n = 0;
      while (heap.length && n++ < PATH_NODES) {
        const [, c, x, y] = pop(); if (c > cost.get(K(x, y))) continue;
        if (done(x, y)) {
          const path = []; let k = K(x, y), cx = x, cy = y; while (!(cx === sx && cy === sy)) { path.unshift([cx, cy]); [cx, cy] = from.get(k); k = K(cx, cy); }
          return path;
        }
        for (const [dx, dy] of N8) {
          const nx = x + dx, ny = y + dy; if (Math.abs(nx - sx) > PATH_R || Math.abs(ny - sy) > PATH_R || (!onto && nx === tx && ny === ty)) continue;   // 點的那格不踩上去（空地除外）
          if (!this.pass(nx, ny, x, y) || beasts.has(U.key(nx, ny)) || (!risky && this.unsafe(nx, ny)) || (dx && dy && !(this.pass(x + dx, y, x, y) && this.pass(x, y + dy, x, y)))) continue;   // 斜走不能貼著擋路的角穿過去（跟方向鍵一樣）
          const nc = c + (dx && dy ? 1.3 : 1) / Math.max(0.3, DB[this.world.get(nx, ny)].walk || 1), nk = K(nx, ny);
          if (cost.has(nk) && cost.get(nk) <= nc) continue;
          cost.set(nk, nc); from.set(nk, [x, y]); push([nc + Math.max(0, Math.max(Math.abs(tx - nx), Math.abs(ty - ny)) - near), nc, nx, ny]);
        }
      }
      return null;
    }
    walkTo(tx, ty, ent) {   // ent：點的是會動的生靈就一路跟著
      const p = this.player;
      if (p.knock > 0 || p.dead || !this.canAct()) return false;
      if (Math.max(Math.abs(tx - p.x), Math.abs(ty - p.y)) > PATH_R) { this.message(tr('太遠了，在畫面裡點近一點的格子。', 'Too far. Click a closer tile on the screen.')); return false; }
      const onto = !ent && this.openGround(tx, ty), plan = this.planPath(tx, ty, onto);   // 點的是空地就走上去（v0.7.1）
      if (!plan) { this.stopWalk(); this.message(tr(ent ? '到不了牠那裡。' : '走不過去。', ent ? 'You can’t reach it.' : 'You can’t get there.')); SFX.fail(); return false; }
      const path = plan.path; this.pathSafe = plan.safe;
      this.path = path; this.pathGoal = { x: tx, y: ty, onto }; this.follow = ent || null; this.pathTries = 0; if (this.action) this.action = null;
      if (!plan.safe) this.message(tr('沒有不經沼澤、霧障的路，只好穿過去。按方向鍵停下。', 'There’s no path that avoids marsh and fog banks, so you’ll go through. Press a direction key to stop.'));
      else if (ent) this.message(tr('跟著「' + this.beastName(ent) + '」走。按方向鍵停下。', 'Following ' + this.theBeast(ent) + '. Press a direction key to stop.'));
      if (!path.length) { if (ent) this.followPath(); else this.facePathGoal(); }
      return true;
    }
    pressCatch() {   // = 捉（v0.6.7 使用者定）：面前的魚；以後可捉的生靈也走這裡
      if (!this.canAct()) return; const t = this.facing(), e = this.ents.at(t.x, t.y);
      if (!e) { this.message(tr('面前沒有能捉的。面向水裡的魚按 = 捉。', 'Nothing in front of you to catch. Face a fish in the water and press = to catch it.')); return; }
      if (e.type === '魚') { this.catchFish(e); return; }
      if (e.type === '字') { this.message(tr('他是字民，不是獵物。面向他按 E 說話。', 'He is one of the Zi folk, not prey. Face him and press E to talk.')); return; }   // v0.9.69
      this.message(tr('「' + this.beastName(e) + '」捉不住。' + (e.type === '魄' ? '魄無形，用光。' : '要打按 E。'), EN.cap(tn(this.beastName(e))) + ' can’t be caught. ' + (e.type === '魄' ? 'Wraiths are formless; use light.' : 'Press E to attack.')));
    }
    pressFeed() {    // Q 餵（v0.6.7 使用者定）：面前的鷹，囊裡有魚就餵一條（野的投魚馴，馴了的回力）
      if (!this.canAct()) return; const t = this.facing(), e = this.ents.at(t.x, t.y);
      if (!e) { this.message(tr('面前沒有能餵的。面向鷹按 Q 餵魚。', 'Nothing in front of you to feed. Face an eagle and press Q to feed it a fish.')); return; }
      if (e.type !== '鷹' && e.type !== '狸') { this.message(tr('「' + this.beastName(e) + '」不吃餵。', EN.cap(tn(this.beastName(e))) + ' won’t take food.')); return; }
      if (this.count('魚') < 1) { this.message(tr('囊裡沒有魚，餵不了' + e.type + '。', 'You have no fish in your bag to feed the ' + tnT(e.type) + '.')); SFX.fail(); return; }
      if (e.type === '狸') this.feedCat(e); else this.feedEagle(e);
    }
    stopWalk() { this.path = null; this.follow = null; this.pathEnd = false; }
    facePathGoal() { const p = this.player, gl = this.pathGoal; if (gl && !gl.onto && U.cheb(gl.x, gl.y, p.x, p.y) === 1) { p.fx = gl.x - p.x; p.fy = gl.y - p.y; } this.stopWalk(); }
    followPath() {
      const p = this.player, e = this.follow;
      if (e) {   // 跟著一隻會動的：到了身旁一格就面向牠、停；牠挪了就照牠現在的位置重找路
        if (this.ents.list.indexOf(e) < 0) { this.stopWalk(); this.message(tr('跟丟了。', 'Lost track of it.')); return; }
        if (U.cheb(e.x, e.y, p.x, p.y) <= 1) { if (e.x !== p.x || e.y !== p.y) { p.fx = e.x - p.x; p.fy = e.y - p.y; } this.stopWalk(); this.message(tr('跟上了「' + this.beastName(e) + '」，就在面前。', 'Caught up with ' + this.theBeast(e) + '; it’s right in front of you.')); return; }
        if (!this.path || !this.path.length || e.x !== this.pathGoal.x || e.y !== this.pathGoal.y) {
          const again = this.planPath(e.x, e.y);
          if (!again) { this.stopWalk(); this.message(tr('跟不過去了。', 'Can’t follow any further.')); return; }
          this.path = again.path; this.pathSafe = again.safe; this.pathGoal = { x: e.x, y: e.y };
          if (!again.path.length) return;
        }
      } else if (!this.path || !this.path.length) { this.facePathGoal(); return; }
      const [nx, ny] = this.path[0], dx = nx - p.x, dy = ny - p.y;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || (!dx && !dy)) { this.path.shift(); return; }
      const gl = this.pathGoal;
      if (this.pathSafe && this.unsafe(nx, ny) && gl) {   // 霧飄到路上了：重找一條安全的；沒有就照舊走（並說一聲）
        const again = this.planPath(e ? e.x : gl.x, e ? e.y : gl.y, !e && gl.onto);
        if (again && again.safe) { this.path = again.path; return; }
        this.pathSafe = false; this.message(tr('霧飄到路上了，繞不開，只好穿過去。', 'Fog has drifted onto the path and there’s no way around; you’ll have to go through.'));
      }
      p.fx = dx; p.fy = dy;
      if (this.tryStep(dx, dy)) { this.path.shift(); if (!this.path.length && !e) this.pathEnd = true; return; }
      if (gl && ++this.pathTries <= 3) { const again = this.planPath(e ? e.x : gl.x, e ? e.y : gl.y, !e && gl.onto); if (again) { this.path = again.path; this.pathSafe = again.safe; return; } }   // 路被擋了（獸、剛放的東西）：重找，三次不成就停
      this.stopWalk(); this.message(tr('路被擋住了。', 'The way is blocked.'));
    }
    tryStep(dx, dy) {
      const p = this.player, w = this.world, nx = p.x + dx, ny = p.y + dy;
      if (!p.sailing && w.shipAt(nx, ny) && !this.ents.beastAt(nx, ny)) { if (dx && dy) { this.hintOnce(tr('上船要從船邊正面走上去，不能斜著跨。', 'Board from the side of the boat, straight on; you can’t step on diagonally.')); return false; } this.board({ x: nx, y: ny }); return true; }   // 走上停著的船就是上船（v0.8.17；v0.8.19 只能從共邊上）
      const b = this.ents.beastAt(nx, ny);
      if (!this.pass(nx, ny) || (b && !(b.type === '魚' && this.onDeck(nx, ny)))) { if (w.get(nx, ny) === '台' && !p.sailing) this.hintOnce(tr('台要從「階」走上去。', 'A platform must be climbed from steps (<span data-han>階</span>).')); return false; }   // 船上：魚在船底下，不擋
      if (dx && dy && !(this.pass(p.x + dx, p.y) && this.pass(p.x, p.y + dy))) return false;
      const d = w.info(nx, ny);
      const deck = p.sailing && this.onDeck(nx, ny);
      if (p.sailing && !deck) {          // 從船上走下去（v0.8.17）：船停在原地；v0.8.19 只能從共邊下
        if (dx && dy) { this.hintOnce(tr('下船要從船邊正面走上岸，不能斜著跨。', 'Step ashore from the side of the boat, straight on; you can’t step off diagonally.')); return false; }
        if (!this.parkShip(p.x, p.y, false, 8)) { this.message(tr('船身底下停不住，往深一點的水開了再下船。', 'The boat can’t be moored here; sail into deeper water before you step off.')); return false; }
        p.sailing = false; this.message(tr('下了船。船停在那裡：走上去或面向它按 E 就上船。', 'You step off. The boat stays put: walk onto it, or face it and press E, to board.'));
      }
      if (p.swimming && d.kind !== 'water') { p.swimming = false; p.swimT = 0; p.deploy = null; p.swimShips = 0; this.toast(tr('上岸了', 'Ashore'), tr('撿回一條命。船沒了，要渡海得再造一艘。', 'You escaped with your life. The boat is gone; to cross the sea you’ll have to build another.')); SFX.learn(); }
      p.fromX = p.x; p.fromY = p.y; p.x = nx; p.y = ny; p.shipMove = false;
      p.stepDur = (deck ? 0.17 : p.swimming ? 0.17 + (SWIM_STEP - 0.17) * this.swimK() : 0.17 / (d.walk > 0 ? d.walk : 0.6)) * (dx && dy ? 1.3 : 1) / this.ironSpeed() / (!deck && (this.mudAt(p.x, p.y) === '淖' || this.mudAt(p.fromX, p.fromY) === '淖') ? MUD_SLOW : 1) / (!deck && this.walkFast() ? WALK_FAST : 1) / (!deck && !p.swimming && d.kind !== 'water' ? LAND_PACE : 1);   // 陸上慢一成（v0.9.59）；共工的淖：慢六成五（v0.9）；四下無敵快五成（v0.9.8）
      p.moveT = p.stepDur;
      return true;
    }
    walkFast() {   // v0.9.8：走路快五成——不在船上水裡、不在還沒斃的大魔王地界裡、方圓四格裡沒有敵對生靈（魄也算）
      const p = this.player, en = this.ents; if (p.sailing || p.swimming || DB[this.world.get(p.x, p.y)].kind === 'water' || this.inBossLand(p.x, p.y)) return false;   // 撐竹筏過水也不算（v0.9.9 自查）
      for (const o of en.list) if (o.hp > 0 && (o.type === '魄' || en.isHostile(o)) && Math.min(...en.cellsOf(o).map(([cx, cy]) => U.cheb(cx, cy, p.x, p.y))) <= WALK_SAFE_R) return false;
      return true;
    }
    onArrive() { if (!this.player.sailing) this.world.trample(this.player.x, this.player.y); if (this.pathEnd) { this.pathEnd = false; this.facePathGoal(); } }
    facing() { return { x: this.player.x + this.player.fx, y: this.player.y + this.player.fy }; }
    idleTile(x, y) { const w = this.world, ch = w.get(x, y), d = DB[ch] || {}; return d.kind !== 'object' && !d.crop && !d.pluck && !d.net && !w.placeAt(x, y) && '碑亭包囊漁舟門櫃甕'.indexOf(ch) < 0; }   // 面前不是人造的東西、田、茶柘、網、地標（v0.9.73：字民兩格內，對著甕櫃門灶照常用，對著空地才說話）

    // ---------- 取（E） ----------
    pressGather(silent) {
      if (this.action || !this.canAct()) { if (!this.canAct() && !silent) this.message(tr(this.player.ctrl ? '' : '手腳不聽使喚。', this.player.ctrl ? '' : 'Your limbs won’t obey.')); return; }
      const p = this.player, w = this.world, t = this.facing(), e = this.ents.at(t.x, t.y);
      const az = this.ents.list.find(o => o.type === '青龍' && U.cheb(o.x, o.y, p.x, p.y) <= 2);
      if (az && (!e || e === az)) { this.askAzure(); return; }   // v0.8：青龍兩格內，E 是求教
      const bh = this.ents.list.find(o => o.type === '白虎' && U.cheb(o.x, o.y, p.x, p.y) <= 2);
      if (bh && (!e || e === bh)) { this.askTiger(); return; }   // v0.8.5：白虎兩格內，E 是求教
      const zq = this.ents.list.find(o => o.type === '朱雀' && U.cheb(o.x, o.y, p.x, p.y) <= 2);
      if (zq && (!e || e === zq)) { this.askPhoenix(); return; }   // v0.8.6：朱雀兩格內，E 是求教
      const jx = this.ents.list.find(o => o.type === '鮫' && U.cheb(o.x, o.y, p.x, p.y) <= 2);
      if (jx && (!e || e === jx)) { this.talkJiao(jx); return; }
      const zm = this.ents.list.find(o => o.type === '字' && U.cheb(o.x, o.y, p.x, p.y) <= 2);
      if (zm && (e === zm || (!e && this.idleTile(t.x, t.y)))) { this.talkZi(zm); return; }   // v0.9.73：面前有甕櫃、田、門這些事可做，就照常取，不搶著說話   // 字民（v0.9.69）：兩格內按 E 說話   // v0.9.21：鮫人兩格內，按 E 一律是說話（拿著兵器也是；要動手得在說話裡選、再確認一次）
      const xw = this.ents.list.find(o => o.type === '玄武' && U.cheb(o.x, o.y, p.x, p.y) <= 2);
      if (xw && (!e || e === xw)) { this.askTortoise(); return; }   // v0.8.8：玄武兩格內，E 是取經
      if (this.heldTool() === '鎚') {
        const targets = this.ents.list.filter(o => ('鹿虎豹狼蛇蛛蟾蜃豬牛齒雕豨畢'.indexOf(o.type) >= 0 || o.type === '修蛇' || o.type === '大風' || o.type === '共工') && this.ents.rectDist(o, p.x, p.y) <= HAMMER_RANGE);   // 天上的大風 rectDist 是無窮遠，搆不到
        if (targets.length || (e && e.type !== '龍')) { this.hammerStrike(targets); return; }
      }
      if (this.heldTool() === '焚') {
        const targets = this.ents.list.filter(o => ('鹿虎豹狼蛇蛛蟾蜃龜豬牛齒雕豨畢'.indexOf(o.type) >= 0 || o.type === '修蛇' || o.type === '大風' || o.type === '共工' || (o.type === '鷹' && !o.tame)) && this.ents.rectDist(o, p.x, p.y) <= HAMMER_RANGE);
        if (targets.length || (e && e.type !== '龍')) { this.fireStrike(targets); return; }
      }
      if (this.heldTool() === '弓') { const st = this.slingTarget(); if (st) { this.slingShot(st); return; } }   // 彈弓：面前九格內有獸就射，沒有就照常取
      if (this.heldTool() === '弋') { const st = this.skyTarget(); if (st) { this.bowShot(st); return; } }   // 青冥落羽（v0.8.25）：面前十格內有獸就射，沒有就照常取
      if (!e) { const gt = this.geTarget(); if (gt) { this.attack(gt.e, gt.at); return; } }   // 戈（v0.9.27）：正前沒有獸，搆兩格、三格外最近的那一隻
      if (e) {
        if (e.type === '龍') { this.message(tr('你的小龍。', 'Your little dragon.')); return; }
        if (e.type === '魄') { this.message(tr('魄無形，打不著；用光。', 'A wraith is formless; you can’t strike it. Use light.')); return; }
        if (e.type === '魚') { this.catchFish(e); return; }
        if (e.type === '雀') { this.message(tr('雀飛了。', 'The sparrow flies off.')); e.moveT = 0; return; }
        { const ht = this.heldTool(); if (ht === '弓' || ht === '弋') { this.shootAt(e, ht); return; } }   // v0.9.34：拿著彈弓、弋，貼身的也用射的，不再拿弓身當刀打
        this.attack(e); return;
      }
      if (p.swimming) { this.message(tr('游泳時騰不出手，先上岸。', 'You can’t use your hands while swimming. Get ashore first.')); return; }
      if (p.sailing && this.isDeckBed(t.x, t.y)) { this.takeDeckBed(t); return; }   // 拆下方舟上的床（v0.9.59）
      if (p.sailing) { this.message(tr('船上做不了這個，先靠岸。', 'You can’t do that on a boat. Come ashore first.')); return; }
      const ch = w.get(t.x, t.y), d = DB[ch], hs = this.held();
      // 空瓶取水
      if (hs && hs.n === '玻璃瓶') {
        if ((d.fresh || ch === '湯' || d.kind === 'water' || ch === '泉' || ch === '井') && !this.swapOk('玻璃瓶', d.fresh || ch === '湯' || ch === '泉' || ch === '井' ? '淡水瓶' : '海水瓶')) { this.message(tr('囊已滿，裝了水的瓶子放不下。', 'Your bag is full; there’s no room for a filled bottle.')); SFX.fail(); return; }   // v0.8.8：囊滿時不再扣了空瓶又丟了水瓶
        if (d.fresh || ch === '湯') { this.removeItem('玻璃瓶', 1); this.addItem('淡水瓶', 1); this.message(tr('取了一瓶淡水（' + G.biomeName(ch) + '的水是淡的）。', 'Filled a bottle with fresh water (' + tnT(ch) + ' water is fresh).')); SFX.absorb(); return; }
        if (d.kind === 'water') { this.removeItem('玻璃瓶', 1); this.addItem('海水瓶', 1); this.message(tr('取了一瓶海水。', 'Filled a bottle with seawater.')); SFX.absorb(); return; }
        if (ch === '泉' || ch === '井') { this.removeItem('玻璃瓶', 1); this.addItem('淡水瓶', 1); this.message(tr('取了一瓶淡水。', 'Filled a bottle with fresh water.')); SFX.absorb(); return; }
      }
      const pl = w.placeAt(t.x, t.y);
      if (pl) { this.readPlace(pl); return; }
      if (ch === '碑') { this.readStele(t); return; }
      if (ch === '亭') { this.wishAt(); return; }   // 惜字亭：許願（v0.8.8）
      if (GATE_GLYPH['扶桑'] === ch || GATE_GLYPH['若木'] === ch || GATE_GLYPH['建木'] === ch) { const k = this.gateKeyAt(t.x, t.y) || this.netGateAt(t.x, t.y); if (k && !this.naming) this.openTele(k); return; }   // 建木、扶桑、若木：傳送（v0.8.21；v0.8.27 第三版沒點亮的先點亮）
      if (ch === '包') { this.openPurse(t); return; }   // v0.8.29 荷包開介面，每回死亡一檔
      if (ch === '囊') { this.pickBag(t); return; }
      if (ch === '漁') { this.harvestWeir(t); return; }
      if (d.net) { this.useNet(t); return; }
      if (ch === '門' && !this.takeOk) { if (this.cunDoorAt(t.x, t.y)) this.cunDoor(t); else this.askRoad(t); return; }   // v0.9.73：村門先說村門的話；問路的視窗裡拆得下門（原本問路排在最前，門拆不下來）
      if (ch === '櫃' || ch === '甕') { this.openChest(t); return; }
      if (ch === '舟') { if (p.fx && p.fy) { this.message(tr('上船要從船邊正面上，不能斜著跨。', 'Board from the side of the boat, straight on; you can’t step on diagonally.')); return; } this.board(t); return; }
      if (d.crop) { this.reapAt(t, silent); return; }   // 五穀（v0.9.18）：熟了收、遺穗拾、苗秀拿鋤拔
      if (d.pluck) { this.pluckAt(t, ch, silent); return; }   // 柘摘葉、茶採芽（v0.9.66）
      if (ch === '箔' && this.trayBusy(t)) { this.trayGather(t); return; }   // 箔裡有蠶、繭、葉：看、收（v0.9.66）；空的才照常拆
      const tool = this.heldTool();
      if (tool === '鋤' && d.bog) {   // 沼裡鋤埴（v0.9.21）：地不變
        if (p.sta < 1) { if (!silent) this.message(tr('力有未逮，且歇一歇。', 'Your strength is spent; rest a while.')); return; }
        p.sta = Math.max(0, p.sta - this.workDrain()); this.wearTool();
        if (U.trueRand() < CLAY_BOG_P) { const at = this.giveNear('埴', 1); this.message(tr('從沼裡鋤出一塊埴' + (at ? '（囊滿，擱在' + at.where + '）' : '') + '。', 'You hoe a lump of clay out of the marsh' + (at ? ' (bag full; left ' + tn(at.where) + ')' : '') + '.')); this.fx.push({ type: 'float', x: t.x, y: t.y, text: tr('+埴', '+' + tn('埴')), color: G.INK.black, t: 0, dur: 0.9 }); } else this.message(tr('沼泥太稀，這一鋤沒帶出埴。', 'The marsh mud is too thin; this stroke brought up no clay.'));
        SFX.write(); return;
      }
      if (tool === '鋤' && (ch === '土' || ch === '草')) {
        if (p.sta < 1) { if (!silent) this.message(tr('力有未逮，且歇一歇。', 'Your strength is spent; rest a while.')); return; }
        p.sta = Math.max(0, p.sta - this.workDrain()); w.set(t.x, t.y, '田'); w.extinguish(t.x, t.y); this.wearTool(); this.addCourage(1);
        const clay = this.freshNear(t.x, t.y, 2) && U.trueRand() < CLAY_P, at = clay ? this.giveNear('埴', 1) : null; this.message(tr(clay ? '鋤之成田，帶出一塊黏黏的埴' + (at ? '（囊滿，擱在' + at.where + '）' : '') + '。' : '鋤之成田。', clay ? 'Hoed into a field, turning up a lump of sticky clay' + (at ? ' (bag full; left ' + tn(at.where) + ')' : '') + '.' : 'Hoed into a field.')); SFX.write();   // 淡水邊鋤出埴（v0.9.21）
        this.fx.push({ type: 'write', x: t.x, y: t.y, ch: '田', color: DB['田'].ink, t: 0, dur: 0.35 });
        return;
      }
      if (!d.yield) { if (!silent) this.message(tr(ch === '白' ? '白紙上無物可取。' : '「' + ch + '」取不走。', ch === '白' ? 'Nothing to take from blank paper.' : 'You can’t take the ' + tnT(ch) + '.')); return; }
      if (d.need && tool !== d.need) { if (!silent) this.message(tr('「' + ch + '」要用' + G.TOOL_NAMES[d.need] + '。', 'You need ' + EN.a(G.TOOL_EN[d.need] || d.need) + ' for the ' + tnT(ch) + '.')); return; }
      for (const n in d.yield) if (!this.canAdd(n, d.yield[n])) { if (!silent) this.message(tr('囊已滿。', 'Your bag is full.')); return; }
      if ((ch === '灶' || ch === '鼎') && (w.shelves.get(U.key(t.x, t.y)) || []).length && this.bagUsed() >= this.slots()) { if (!silent) this.message(tr(ch + '的柴架上還有柴，要一格空的才拆得下。', 'The ' + tnT(ch) + '’s fuel rack still has fuel on it; you need a free bag slot to take it down.')); return; }
      if (p.sta < 1) { if (!silent) this.message(tr('力有未逮，且歇一歇。', 'Your strength is spent; rest a while.')); return; }
      if (d.kind === 'object' && d.place && !this.takeOk) { this.askTake(t, ch, () => this.confirmed(() => this.pressGather(false))); return; }   // 人造的東西：拆之前問一聲
      let time = d.time;
      const useTool = (d.fast && tool === d.fast) || (d.need && tool === d.need);
      if (useTool) time /= 2;
      if (ch === '磚' && tool === '鎬') time = 1.0;
      this.action = { type: 'gather', x: t.x, y: t.y, ch, t: 0, dur: time, useTool };
    }
    updateAction(dt) {
      const a = this.action; if (!a) return;
      const t = this.facing();
      if (t.x !== a.x || t.y !== a.y || this.world.get(a.x, a.y) !== a.ch) { this.action = null; return; }
      a.t += dt;
      if (a.t >= a.dur) { if (a.reap) this.finishReap(a); else if (a.pluck) this.finishPluck(a); else this.finishGather(a); }
    }
    finishGather(a) {
      const w = this.world, p = this.player, d = DB[a.ch];
      const shelf = a.ch === '灶' || a.ch === '鼎' ? (w.shelves.get(U.key(a.x, a.y)) || []).slice() : null;   // 灶、鼎（v0.8.15）的柴架：拆下來記在囊裡那個灶、鼎上
      const kilnRec = a.ch === '窯' ? w.kilns.get(U.key(a.x, a.y)) : null, eave = w.eaves.has(U.key(a.x, a.y));   // 窯裡那一窯、磚上的瓦（v0.9.21）
      const under = w.base(a.x, a.y), onWater = d.onWater && (DB[under].kind === 'water' || under === '灘' || DB[under].bog);
      const plq = a.ch === '門' && w.plaques.has(U.key(a.x, a.y)); if (plq) w.plaques.delete(U.key(a.x, a.y));   // 門上的匾（v0.9.26）跟門一起收回
      const to = onWater ? under : (d.to || '白');                       // 拆回棧、魚梁：底下原本是水、灘或沼就還原，不會憑空多出陸地
      w.set(a.x, a.y, to); w.extinguish(a.x, a.y);
      if (d.regrow) w.schedule(a.x, a.y, to, a.ch, d.regrow);         // 草木會長回來
      if (a.ch === '鐵') w.addOre(a.x, a.y);                          // 鐵礦七到十日後在原地長回來（v0.6.10）
      let got = [];
      for (const n in d.yield) { if (shelf && shelf.length && n === a.ch) this.addItem(n, 1, { store: shelf }); else this.addItem(n, d.yield[n]); got.push(n + (d.yield[n] > 1 ? '×' + d.yield[n] : '')); }
      if (d.bonus) for (const n in d.bonus) if ((d.trueBonus ? U.trueRand() : Math.random()) < d.bonus[n]) { const at = this.giveNear(n, 1); got.push(n); if (at) this.message(tr('囊滿了，' + n + '用小囊包著擱在' + at.where + '。', 'Your bag is full; the ' + tn(n) + ' is left in a small bag ' + tn(at.where) + '.')); }   // 鐵礦脈出鎢礦是真隨機（v0.6.3）
      if (a.useTool && '石山磊岩'.indexOf(a.ch) >= 0 && U.trueRand() < FLINT_P) { const at = this.giveNear('燧石', 1); got.push('燧石'); if (at) this.message(tr('囊滿了，燧石用小囊包著擱在' + at.where + '。', 'Your bag is full; the flint is left in a small bag ' + tn(at.where) + '.')); }   // 鑿石頭偶爾鑿出燧石（v0.8.6，真隨機）
      if (eave) { this.giveNear('瓦', 1); got.push('瓦'); }
      if (plq) { this.giveNear('匾', 1); got.push('匾'); }
      if (a.ch === '缸' && p.kun && p.kun.st === 'jar' && p.kun.k === U.key(a.x, a.y)) { this.giveNear('鯤', 1); p.kun = { st: 'bag', at: this.day() }; this.message(tr('缸裡的鯤撈出來帶著了，離了水兩日就乾。', 'You scoop the Kun out of the vat and take it along. Out of water, it dries up in 2 days.')); }   // v0.9.21
      if (kilnRec) this.message(this.kilnRefund(kilnRec) + tr('。', '.', '。'));
      if (a.useTool) this.wearTool();
      p.sta = Math.max(0, p.sta - this.workDrain()); this.stats.gathered++;
      if (d.kind !== 'object') this.addCourage(1);                          // 採天然的才長膽氣，拆回自己放的不算
      if (a.ch === '草' && Math.random() < 0.1) { const sp = this.ents.spawnSpiderNear(a.x, a.y, this.player.x, this.player.y); if (sp) this.message(tr(sp.venom ? (this.ents.peace ? '草裡爬出一隻紅的毒蛛。別惹牠。' : '草裡爬出一隻紅的毒蛛！牠撲過來了。') : '草裡爬出一隻蜘蛛。別惹牠。', sp.venom ? (this.ents.peace ? 'A red venomous spider crawls out of the grass. Leave it be.' : 'A red venomous spider crawls out of the grass! It’s coming for you.') : 'A spider crawls out of the grass. Leave it be.')); }
      this.fx.push({ type: 'float', x: a.x, y: a.y, text: this.gotText(got), color: G.INK.black, t: 0, dur: 0.9 });
      SFX.absorb();
      this.action = null;
      if (this.keys.has('KeyE') || this.keys.has('Space')) this.pressGather(true);
    }
    catchFish(e) {
      if (Math.random() < (this.has('竹筏') || this.player.sailing ? 0.85 : 0.55)) {
        if (!this.canAdd('魚', 1)) { this.message(tr('囊已滿。', 'Your bag is full.')); return; }
        this.ents.remove(e); this.addItem('魚', 1); this.addCourage(1); this.message(tr('捉到一條魚。', 'You catch a fish.')); SFX.absorb();
      } else { this.message(tr('魚溜了。', 'The fish slips away.')); e.moveT = 0; }
    }
    // 兵器有形（v0.9.27）：這一揮打到哪幾格——第一格是 at（正前，或戈搆到的那一格），刀再加正前左右斜的兩格，劍再加 at 後面一格；
    // 戈是人正前一直線三格（中間有磚石山灶擋著就到那裡為止），第三格是戈尖、只吃 GE_TIP。每格 [x, y, 傷害的倍數]
    swingCells(at) {
      const p = this.player, tool = this.heldTool(), i = RING8.findIndex(([a, b]) => a === p.fx && b === p.fy);
      if (tool === '戈') { const cells = [];
        for (let n = 1; n <= GE_REACH; n++) { const x = p.x + p.fx * n, y = p.y + p.fy * n; if (!this.geLine(n, p.fx, p.fy)) break; cells.push([x, y, n === GE_REACH ? GE_TIP : 1]); }
        if (!cells.some(([x, y]) => x === at.x && y === at.y)) cells.unshift([at.x, at.y, 1]);
        return cells; }
      const cells = [[at.x, at.y, 1]];
      if (tool === '刀' && i >= 0) for (const k of [7, 1]) { const [a, b] = RING8[(i + k) % 8]; cells.push([p.x + a, p.y + b, 1]); }
      else if (tool === '劍') cells.push([at.x + p.fx, at.y + p.fy, 1]);
      return cells;
    }
    sideOk(o) {   // 順勢砍到的旁邊那幾格：只打敵對的、剛惹惱的（SIDE_ANGRY 息內）、魔王與影子；寵物、魄、魚、雀、鮫人、神獸不打
      if (o.tame || SIDE_SKIP.indexOf(o.type) >= 0 || DIVINE.indexOf(o.type) >= 0) return false;
      return this.ents.isHostile(o) || (!!o.angry && this.world.time - (o.angryAt || -1e9) < SIDE_ANGRY) || !!o.riled || !!o.shade || !!this.bossGlyph(o.type) || MINI_TYPES.indexOf(o.type) >= 0;
    }
    geLine(n, ux, uy) {   // 戈從人這格往 (ux, uy) 刺到第 n 格：中間有磚石山灶擋著（lineClear）或隔著門、墟這種擋眼的就到不了（v0.9.29 自查：原本刺得穿門）
      const p = this.player, x = p.x + ux * n, y = p.y + uy * n; if (n > 1 && !this.lineClear(p.x, p.y, x, y)) return false;
      for (let k = 1; k < n; k++) { const c = this.world.get(p.x + ux * k, p.y + uy * k), d = DB[c]; if (d && (d.opaque || c === '門')) return false; }   // 門 v0.9.53 起不擋光，戈照舊刺不穿
      return true;
    }
    geAim(o, click) {   // 戈搆得的對象（v0.9.29 自查）：按 E 只搆打架的對象（同順勢砍到的 sideOk），免得前面兩三格有鹿牛龜狸時按 E 收成、撿荷包、讀碑反而變成刺牠；點的多一樣鹿（獵物）
      return !!o && !o.tame && SIDE_SKIP.indexOf(o.type) < 0 && DIVINE.indexOf(o.type) < 0 && (this.sideOk(o) || (click && o.type === '鹿'));
    }
    geClick(ent) {   // 點的是戈搆得到的那一隻（v0.9.28）：八個方向裡一直線 GE_REACH 格內、中間沒有別的生靈也沒有磚石山灶門擋著，就轉過去刺；不是就照舊走過去
      const p = this.player; if (this.heldTool() !== '戈' || !this.geAim(ent, true)) return false;
      for (const [ux, uy] of RING8) for (let n = 1; n <= GE_REACH; n++) {
        if (!this.geLine(n, ux, uy)) break;
        const x = p.x + ux * n, y = p.y + uy * n, o = this.ents.at(x, y); if (!o) continue; if (o !== ent) break;
        this.stopWalk(); p.fx = ux; p.fy = uy;
        if (!this.action && this.canAct()) this.attack(ent, n > 1 ? { x, y } : undefined);   // 直接出戈（不走 pressGather：兩格內的神獸、鮫人會把 E 變成說話）
        return true;
      }
      return false;
    }
    geTarget() {   // 戈（v0.9.27）：正前沒有獸，搆再往前兩格、三格裡最近的那一隻（三格外是戈尖，只吃一半）；中間有磚石山灶門擋著就搆不到；按 E 只搆 geAim 的
      const p = this.player; if (this.heldTool() !== '戈' || this.ents.at(p.x + p.fx, p.y + p.fy)) return null;
      for (let n = 2; n <= GE_REACH; n++) {
        if (!this.geLine(n, p.fx, p.fy)) return null;
        const x = p.x + p.fx * n, y = p.y + p.fy * n, o = this.ents.at(x, y); if (o) return this.geAim(o) ? { e: o, at: { x, y }, n } : null;
      }
      return null;
    }
    // 打一下：e 是主要的那一隻（at 是打到牠的那一格，不給就是正前）；刀劍順勢打到的別隻各照一下算
    attack(e, at) {
      if (e.type === '鮫') { this.jiaoHurt(e); return; }   // v0.9.21：鮫人打不得
      if (e.type === '字') { this.message(tr('那是字民，打不得。', 'That’s one of the Zi folk; you can’t strike him.')); return; }   // v0.9.69
      if (e.tame) { this.message(tr('那是你的' + this.beastName(e) + '，下不了手。', 'That’s your ' + tn(this.beastName(e)) + '; you can’t bring yourself to strike it.')); return; }   // v0.8.21 使用者定：什麼武器都打不中自己的寵物
      const p = this.player, tool = this.heldTool(), base = U.r4(this.heldDmg() * (tool === '斧' ? AXE_K : 1));
      if (!base) { this.message(tr('徒手打不了「' + this.beastName(e) + '」。石子磨石可成刀、劍，放進具欄。', 'You can’t fight ' + this.theBeast(e) + ' bare-handed. Grind pebbles on stone into a saber or a sword and put it in your tool slots.')); return; }
      if (p.atkT > 0 || this.afraid()) return;
      if (p.sta < 1) { this.message(tr('力有未逮，且歇一歇。', 'Your strength falls short; rest a while.')); return; }
      const ft = at || this.facing(), corner = (x, y) => U.cheb(x, y, p.x, p.y) === 1 && this.ents.cornerShut(p.x, p.y, x, y, '人');   // v0.9.62：斜著隔一個牆角（兩旁都擋）搆不著，跟走路一樣
      if (corner(ft.x, ft.y)) { this.message(tr('隔著牆角，搆不著' + this.beastName(e) + '。', 'You can’t reach ' + this.theBeast(e) + ' round the corner.')); return; }
      const cells = this.swingCells(ft).filter(([cx, cy]) => !corner(cx, cy)), hits = [];
      for (const [cx, cy, k] of cells) { const o = cx === ft.x && cy === ft.y ? e : this.ents.at(cx, cy); if (!o || hits.some(h => h.o === o) || (o !== e && !this.sideOk(o))) continue; hits.push({ o, x: cx, y: cy, k }); }
      p.atkT = tool === '戈' ? GE_CD : U.r4(0.45 * (tool === '斧' ? AXE_K : 1)); p.sta = Math.max(0, p.sta - this.workDrain());
      this.wearTool(); SFX.write(); this.renderer.shake = tool === '斧' ? 0.22 : 0.15;
      if (cells.length > 1 || at || tool === '斧') this.fx.push({ type: 'slash', tool, cells: cells.map(c => c.slice()), x: p.x, y: p.y, t: 0, dur: tool === '斧' ? 0.36 : 0.28 });   // 刀劍戈的一揮畫一道墨痕、斧一道粗短的劈痕（v0.9.27）
      let main = null;
      for (const h of hits) { const r = this.strike(h.o, h.x, h.y, U.r4(base * h.k), tool); if (h.o === e) main = r; }
      const extra = hits.filter(h => h.o !== e).map(h => tr(this.beastName(h.o) + (h.k < 1 ? '（戈尖，減半）' : ''), (BOSSES[this.beastName(h.o)] || /’s shadow$/.test(tn(this.beastName(h.o))) ? '' : 'the ') + tn(this.beastName(h.o)) + (h.k < 1 ? ' (dagger-axe tip, half)' : '')));
      const also = extra.length ? tr((tool === '刀' ? '　這一刀橫掃，也砍中了' : tool === '戈' ? '　這一戈刺過去，也刺中了' : '　這一劍穿過去，也刺中了') + extra.join('、') + '。', ' ' + (tool === '刀' ? 'The saber’s sweep also cuts ' : tool === '戈' ? 'The dagger-axe’s thrust also strikes ' : 'The sword’s thrust also pierces ') + extra.join(', ') + '.') : '';
      for (const h of hits) if (h.o !== e && h.o.hp <= 0) this.kill(h.o);
      if (e.hp <= 0) { this.kill(e); if (also) this.message(also.trim()); return; }
      const left = this.shownHp(e), part = main && main.part, shield = main && main.shield;
      let msg;
      if (e.type === '鹿') { e.moveT = 0; msg = also ? tr(this.beastName(e) + '（還有 ' + left + '）。', EN.cap(tn(this.beastName(e))) + ' (' + left + ' left).') : ''; }
      else if (e.type === '虎' || e.type === '豹') { e.calm = 2; e.moveT = 0.3; msg = tr(e.type + '受創而退（還有 ' + left + '）。', 'The ' + tn(e.type) + ' is wounded and backs off (' + left + ' left).'); }
      else if (e.type === '龜') { e.moveT = 0; msg = tr('龜挨了一下，往海裡逃（還有 ' + left + '）。', 'The turtle takes the blow and flees for the sea (' + left + ' left).'); }
      else if (part === 'tail') msg = tr('打在' + this.beastName(e) + '的尾上，只吃' + (this.ents.snakeK(e, 'tail') < 0.5 ? '四分之一' : '四分之三') + '（還有 ' + left + '）。打頭吧。', 'You hit ' + tn(this.beastName(e)) + '’s tail: only ' + (this.ents.snakeK(e, 'tail') < 0.5 ? 'a quarter' : 'three quarters') + ' gets through (' + left + ' left). Go for the head.');
      else if (part === 'head' && e.state === 'coil') msg = tr('牠纏著船，頭露在外面——多吃五成（還有 ' + left + '）。', 'It’s coiled round the boat with its head exposed: +50% damage (' + left + ' left).');
      else if (e.type === '共工') msg = tr('打在' + this.beastName(e) + '身上' + this.gongTakeText(e, tool) + '（還有 ' + left + '）。', 'You hit ' + tn(this.beastName(e)) + this.gongTakeText(e, tool) + ' (' + left + ' left).');
      else if (e.type === '齒') msg = tr(shield ? '打在鑿齒的盾上，只有一成（還有 ' + left + '）。繞到牠身側或背後去。' : '繞過盾，打在鑿齒身上（還有 ' + left + '）。', shield ? 'You hit the Zaochi’s shield: only a tenth gets through (' + left + ' left). Get round to its side or back.' : 'Past the shield, you hit the Zaochi (' + left + ' left).');
      else { const n = at && tool === '戈' ? U.cheb(at.x, at.y, p.x, p.y) : 0; msg = tr((n >= 2 ? '戈' + (n === GE_REACH ? '尖' : '') + '搆到' + GE_NUM[n] + '格外的' : '') + this.beastName(e) + (n === GE_REACH ? '，只吃一半' : '') + '（還有 ' + left + '）。', (n >= 2 ? 'The dagger-axe' + (n === GE_REACH ? ' tip' : '') + ' reaches ' + (BOSSES[this.beastName(e)] || /’s shadow$/.test(tn(this.beastName(e))) ? '' : 'the ') + tn(this.beastName(e)) + ' ' + n + ' tiles away' : EN.cap(tn(this.beastName(e)))) + (n === GE_REACH ? ', only half damage' : '') + ' (' + left + ' left).'); }
      if (msg || also) this.message(msg + also);
    }
    strike(o, cx, cy, base, tool) {   // 一隻挨一下（v0.9.27 從 attack 拆出來）：盾、修蛇頭尾、共工的兵器成數照牠自己算
      const p = this.player, part = o.type === '修蛇' ? this.ents.snakePart(o, cx, cy) || 'head' : null;   // 修蛇：打在頭還是尾（v0.8.16）
      const tl = tool || this.heldTool(), shield = this.ents.shielded(o, p.x, p.y), dmg = U.r4(base * this.dmgMult() * (shield ? TOOTH_SHIELD : 1) * (part ? this.ents.snakeK(o, part) : 1) * this.gongTake(o, tl) * this.physK(o, tl));   // v0.9.33：凡兵只有形傷，照牠的甲打折（斧破甲）   // tool 是揮出去那一件（這一下把它打斷了，具欄已換成下一件；v0.9.29 自查）。鑿齒的盾：正面只吃一成（v0.8.5）；共工照兵器打折（v0.9）
      if (o.type === '鷹') o.angryT = 12;
      o.hp -= dmg; o.angry = true; o.angryAt = this.world.time;
      this.fx.push({ type: 'float', x: o.x, y: o.y, text: '−' + this.shown('dmg', dmg, o), color: G.INK.red, t: 0, dur: 0.7 });
      return { part, shield, dmg };
    }
    // 彈弓：面前五十度、九格內最近的獸；中間不能有磚石山灶這類擋路的東西（水與草木不擋），站在台上就越得過
    shootAt(e, ht) {     // v0.9.34 自查：面前那一格的獸沒被 slingTarget／skyTarget 挑上（大身子的尾巴、剛冒出來的影子、潛著的），照樣射牠或說打不著——不再落到近身那一揮
      if (e.tame) { this.message(tr('那是你的' + this.beastName(e) + '，下不了手。', 'That’s your ' + tn(this.beastName(e)) + '; you can’t bring yourself to strike it.')); return; }
      const ok = (SLING_PREY.indexOf(e.type) >= 0 || e.type === '修蛇' || e.type === '大風' || e.type === '共工') && !(e.under && !(e.shiftT > 0)) && !(e.fade !== undefined && e.fade < 1);
      if (!ok) { this.message(tr((ht === '弓' ? '彈弓' : BOW) + '射不著「' + this.beastName(e) + '」。', (ht === '弓' ? 'The slingshot' : 'The ' + tn(BOW)) + ' can’t hit ' + (BOSSES[this.beastName(e)] || /’s shadow$/.test(tn(this.beastName(e))) ? '' : 'the ') + tn(this.beastName(e)) + '.')); SFX.fail(); return; }
      if (ht === '弓') this.slingShot(e); else this.bowShot(e);
    }
    slingTarget() {
      const p = this.player, w = this.world; if (this.heldTool() !== '弓') return null;
      const fl = Math.hypot(p.fx, p.fy) || 1, fx = p.fx / fl, fy = p.fy / fl, high = w.get(p.x, p.y) === '台';
      let best = null, bd = Infinity;
      for (const e of this.ents.list) {
        if ((SLING_PREY.indexOf(e.type) < 0 && e.type !== '修蛇' && e.type !== '大風' && e.type !== '共工') || (e.under && !(e.shiftT > 0)) || e.tame || (e.fade !== undefined && e.fade < 1)) continue;   // 修蛇潛著打不到（v0.8.16）；天上的大風打得到（v0.8.25）；共工潛在地裡也打不到（v0.9）
        const dx = e.x - p.x, dy = e.y - p.y, dc = Math.max(Math.abs(dx), Math.abs(dy)); if (dc < 1 || dc > SLING_RANGE) continue;
        const dl = Math.hypot(dx, dy); if ((dx * fx + dy * fy) / dl < 0.64) continue;
        if (!high && !this.ents.aloft(e) && !this.lineClear(p.x, p.y, e.x, e.y)) continue;
        const rank = dl + (e.type === '雀' ? 100 : 0);   // 雀排在最後（v0.9.22）：面前有別的獸先打牠
        if (rank < bd) { bd = rank; best = e; }
      }
      return best;
    }
    skyTarget() {        // 青冥落羽（v0.8.25）：面前十格內最近的一隻，天上的先挑；天上的不看擋路，地上的要看得見
      const p = this.player; if (this.heldTool() !== '弋') return null;
      const fl = Math.hypot(p.fx, p.fy) || 1, fx = p.fx / fl, fy = p.fy / fl; let best = null, bd = Infinity;
      for (const e of this.ents.list) {
        if ((SLING_PREY.indexOf(e.type) < 0 && e.type !== '修蛇' && e.type !== '大風' && e.type !== '共工') || (e.under && !(e.shiftT > 0)) || e.tame || (e.fade !== undefined && e.fade < 1)) continue;
        const dx = e.x - p.x, dy = e.y - p.y, dc = e.type === '共工' ? this.ents.rectDist(e, p.x, p.y) : Math.max(Math.abs(dx), Math.abs(dy)); if (dc < 1 || dc > BOW_RANGE) continue;
        const dl = Math.hypot(dx, dy); if ((dx * fx + dy * fy) / dl < 0.64) continue;
        const sky = this.skyFolk(e); if (!sky && !this.lineClear(p.x, p.y, e.x, e.y)) continue;
        const sc = dl - (sky ? 100 : 0); if (sc < bd) { bd = sc; best = e; }
      }
      return best;
    }
    bowShot(e) {         // 天上的全傷、陸上海中的一成；射中天上的，絲纏住牠（繳）
      const p = this.player;
      if (this.level() < HAMMER_LEVEL) { this.message(tr(BOW + '要膽氣卅一重才挽得開。', 'You need courage tier 31 to draw the ' + tn(BOW) + '.')); SFX.fail(); return; }
      if (p.atkT > 0 || this.afraid()) return;
      if (p.sta < 3) { this.message(tr('力有未逮，且歇一歇。', 'Your strength falls short; rest a while.')); return; }
      const sky = this.skyFolk(e), shield = this.ents.shielded(e, p.x, p.y), d = U.cheb(e.x, e.y, p.x, p.y);
      const gong = e.type === '共工', raw = U.r4(this.godDmg(BOW) * this.dmgMult() * (gong ? this.gongTake(e, '弋') * GONG_GOD_K : sky ? 1 : BOW_GROUND)), dmg = U.r4((gong ? raw : this.godSplit(e, raw, BOW, shield)) * (e.type === '修蛇' ? this.ents.snakeK(e, 'head') : 1));   // v0.9.33 雙傷：鑿齒的盾只擋形的那份   // 共工照模式：空全傷、本相要換成空一倍半、其餘三成（v0.9）
      p.atkT = GOD_CD; p.sta = Math.max(0, p.sta - 3 * this.workDrain()); this.wearTool(); SFX.write();
      e.hp -= dmg; e.angry = true; e.angryAt = this.world.time; if (e.type === '鷹') e.angryT = 12;
      this.fx.push({ type: 'shot', arrow: true, x: p.x, y: p.y, x1: e.x, y1: e.y, t: 0, dur: 0.1 + d * 0.02 });
      this.fx.push({ type: 'write', x: p.x + Math.sign(e.x - p.x), y: p.y + Math.sign(e.y - p.y), ch: '弋', color: G.INK.qing, t: 0, dur: 0.6 });   // v0.8.32：射出那一下寫「弋」，像燭龍焚溟寫「焚」；寫在朝牠的那一格，寫在腳下會跟「人」疊成一個像「犬」的字
      this.fx.push({ type: 'feather', x: e.x, y: e.y, fx0: p.x, fy0: p.y, n: sky ? 5 : 2, sd: Math.random() * 100, t: -(0.1 + d * 0.02), dur: 1.7 });   // 等矰飛到才落   // v0.8.31：青光一圈、羽紛紛落下（天上的五片，地上海中的兩片）
      this.fx.push({ type: 'float', x: e.x, y: e.y, text: '−' + this.shown('dmg', dmg, e), color: G.INK.red, t: 0, dur: 0.8 });
      if (e.hp <= 0) { this.kill(e); return; }
      const high = e.type === '雕' ? e.mode !== 'tied' : e.type === '大風' ? ['sky', 'rise', 'dive'].indexOf(e.state) >= 0 : false;
      if (sky && high && !(e.tieCD > 0)) {   // 繳：矰尾的絲纏住，落到地上 BOW_TIE 息
        e.tiedT = BOW_TIE; e.tieCD = BOW_TIE_GAP; e.moveT = 0.2; if (e.type === '雕') e.mode = 'tied'; else e.state = 'tied';
        this.fx.push({ type: 'write', x: e.x, y: e.y, ch: '繳', color: G.INK.red, t: 0, dur: 0.7 });
        this.message(tr('青冥落羽射中' + this.beastName(e) + '（還有 ' + this.shownHp(e) + '），絲纏住了牠（繳）——落在地上 ' + BOW_TIE + ' 息，近身打！', 'The ' + tn(BOW) + ' hits ' + (BOSSES[this.beastName(e)] || /’s shadow$/.test(tn(this.beastName(e))) ? '' : 'the ') + tn(this.beastName(e)) + ' (' + this.shownHp(e) + ' left) and the cord tangles it: it’s grounded for ' + BOW_TIE + ' seconds. Close in and strike!'));
      } else if (gong) this.message(tr('青冥落羽射中' + this.beastName(e) + this.gongTakeText(e, '弋') + '（還有 ' + this.shownHp(e) + '）。', 'The ' + tn(BOW) + ' hits ' + tn(this.beastName(e)) + this.gongTakeText(e, '弋') + ' (' + this.shownHp(e) + ' left).'));
      else this.message(tr('青冥落羽射中' + this.beastName(e) + (sky ? '' : '——不在天上，只有一成') + '（還有 ' + this.shownHp(e) + '）。' + (sky && high && e.tieCD > 0 ? '牠剛掙開絲，一時纏不住。' : ''), 'The ' + tn(BOW) + ' hits ' + (BOSSES[this.beastName(e)] || /’s shadow$/.test(tn(this.beastName(e))) ? '' : 'the ') + tn(this.beastName(e)) + (sky ? '' : ' — it isn’t in the air, so only a tenth lands') + ' (' + this.shownHp(e) + ' left).' + (sky && high && e.tieCD > 0 ? ' It has just broken free of the cord and can’t be tangled again yet.' : '')));
    }
    lineClear(x0, y0, x1, y1) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 1; i < n; i++) { const d = DB[this.world.get(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n))]; if (d && d.walk <= 0 && d.kind !== 'water') return false; }
      return true;
    }
    afraid() { const p = this.player; if (!(p.fearT > 0) || this.test) return false; this.message(tr('懼！心裡發慌，出不了手（還有 ' + Math.ceil(p.fearT) + ' 息）。', 'Fear! Your heart is pounding and you can’t strike (' + EN.pl(Math.ceil(p.fearT), 'second') + ' left).')); return true; }   // 懼（v0.8.6，心的控制）
    slingShot(e) {
      const p = this.player;
      if (p.atkT > 0 || this.afraid()) return;
      if (!this.has('石子')) { this.message(tr('彈弓要石子當彈。', 'The slingshot needs pebbles for shot.')); SFX.fail(); return; }
      if (p.sta < 1) { this.message(tr('力有未逮，且歇一歇。', 'Your strength falls short; rest a while.')); return; }
      p.atkT = SLING_CD; p.sta = Math.max(0, p.sta - this.workDrain()); this.removeItem('石子', 1); this.wearTool();
      // 雀躲得快（v0.9.23 使用者定）：瞄準了也只有 SPARROW_HIT 打中（真隨機）；打偏照樣耗石子、冷卻與力，雀閃開、照樣留在田上
      if (e.type === '雀' && U.trueRand() >= SPARROW_HIT) {
        const dm = U.cheb(e.x, e.y, p.x, p.y); this.fx.push({ type: 'shot', x: p.x, y: p.y, x1: e.x, y1: e.y, t: 0, dur: 0.12 + dm * 0.03 });
        this.fx.push({ type: 'float', x: e.x, y: e.y, text: '躲', color: G.INK.black, t: 0, dur: 0.7 }); this.message(tr('石子擦過去，雀一閃躲開了。', 'The pebble grazes past; the sparrow darts aside.')); SFX.write(); return;
      }
      const shield = this.ents.shielded(e, p.x, p.y), dmg = U.r4(SLING_DMG * this.dmgMult() * (shield ? TOOTH_SHIELD : 1) * (e.type === '修蛇' ? this.ents.snakeK(e, 'head') : 1) * this.gongTake(e, '弓') * this.physK(e, '弓')), d = U.cheb(e.x, e.y, p.x, p.y);
      e.hp -= dmg; e.provoked = PROVOKE_TIME; e.angry = true; e.angryAt = this.world.time; e.calm = 0; if (e.type === '鷹') e.angryT = 12;
      this.fx.push({ type: 'shot', x: p.x, y: p.y, x1: e.x, y1: e.y, t: 0, dur: 0.12 + d * 0.03 });
      this.fx.push({ type: 'float', x: e.x, y: e.y, text: '−' + this.shown('dmg', dmg, e), color: G.INK.red, t: 0, dur: 0.7 }); SFX.write();
      if (e.hp <= 0) { this.kill(e); return; }
      if (e.type === '雀') { e.field = null; e.moveT = 0; e.scareUntil = this.world.time + SPARROW_SCARE; this.message(tr('石子打中雀，牠驚飛了，' + SPARROW_SCARE + '息內不敢再落田。', 'The pebble hits the sparrow and it flies off in fright; it won’t land on the fields for ' + SPARROW_SCARE + ' seconds.')); return; }   // v0.9.22：彈弓趕雀
      const charges = '虎豹狼蛇蛛鷹豬牛'.indexOf(e.type) >= 0 || (e.type === '蟾' && e.venom);
      this.message(tr('石子打中「' + this.beastName(e) + '」' + (shield ? '的盾' : '') + '（還有 ' + this.shownHp(e) + '）。' + (!charges ? '' : d <= 7 ? '牠惱了，撲過來！' : '牠惱了，你一進七格內就撲過來。'), 'The pebble hits ' + (BOSSES[this.beastName(e)] || /’s shadow$/.test(tn(this.beastName(e))) ? '' : 'the ') + tn(this.beastName(e)) + (shield ? '’s shield' : '') + ' (' + this.shownHp(e) + ' left).' + (!charges ? '' : d <= 7 ? ' It’s angry and coming at you!' : ' It’s angry: come within 7 tiles and it will charge.')));
    }
    platformRecoil(e) {   // 站在台上：撲上來的獸撞在台邊，掉命上限的一成、慢五息；回傳掉了多少
      if (!e || '蜃齒雕鷹畢'.indexOf(e.type) >= 0 || this.bossGlyph(e.type) || this.world.get(this.player.x, this.player.y) !== '台' || !(DB[e.type] && DB[e.type].hp) || '台階'.indexOf(this.world.get(e.x, e.y)) >= 0) return 0;   // 從階、台上過來的不算撞在台邊（v0.6.8）
      const r = U.r4(DB[e.type].hp * PLATFORM_RECOIL), sh = this.shown('dmg', r, e); e.hp -= r; e.slowT = PLATFORM_SLOW;
      this.fx.push({ type: 'float', x: e.x, y: e.y, text: '−' + sh, color: G.INK.red, t: 0, dur: 0.8 });
      if (e.hp <= 0) this.kill(e);
      return sh;   // 回傳顯示的整數（訊息照用）
    }
    hammerStrike(targets) {
      const p = this.player;
      if (this.level() < HAMMER_LEVEL) { this.message(tr(HAMMER + '要膽氣卅一重才掄得動。', 'You need courage tier 31 to swing the ' + tn(HAMMER) + '.')); SFX.fail(); return; }
      if (p.atkT > 0 || this.afraid()) return;
      if (p.sta < 3) { this.message(tr('力有未逮，且歇一歇。', 'Your strength falls short; rest a while.')); return; }
      if (!targets.length) { this.message(tr('三格之內，並無走獸。', 'No beast within three tiles.')); return; }
      const full = U.r4(this.godDmg(HAMMER) * this.dmgMult()), half = U.r4(this.godDmg(HAMMER) * this.dmgMult() * 0.5);
      p.atkT = GOD_CD; p.sta = Math.max(0, p.sta - 3 * this.workDrain()); this.wearTool(); this.renderer.shake = 0.8; SFX.tiger();
      const gong = targets.find(o => o.type === '共工'); if (gong) gong.noPullAt = U.r4(this.world.time + GONG_NOPULL);   // 打中共工一下，七息內拖不動你（v0.9）
      const gongNote = gong ? tr(this.beastName(gong) + (this.gongTakeText(gong, '鎚') || '全傷') + (gong.mode === 'land' && !(gong.shiftT > 0) ? '，' + GONG_NOPULL + ' 息內拖不動你' : '') + '；', tn(this.beastName(gong)) + (this.gongTakeText(gong, '鎚') || ' takes full damage') + (gong.mode === 'land' && !(gong.shiftT > 0) ? ' and can’t pull you for ' + GONG_NOPULL + ' seconds' : '') + '; ') : '';
      const slain = this.godHits(targets, (o) => o.type === '共工' ? U.r4(full * this.gongTake(o, '鎚') * GONG_GOD_K) : this.godSplit(o, this.seaFolk(o) || this.skyFolk(o) ? half : full, HAMMER, this.ents.shielded(o, p.x, p.y)));   // v0.8.25：天上之物也減半（對空神兵做出來了）；共工照模式（v0.9）；v0.9.33 形神分傷
      this.fx.push({ type: 'thunder', x: p.x, y: p.y, r: HAMMER_RANGE, tg: targets.map(o => [o.x, o.y]), sd: Math.random() * 100, t: 0, dur: 1.2 });   // v0.8.31：雷字、擴散的雷紋、劈到獸身上的閃電
      this.message(tr('九閽鳴雷落地：' + gongNote + targets.length + ' 頭獸同受雷擊，' + this.splitText(HAMMER, full) + '（海中天上之物減半）' + (slain ? '，' + slain + ' 頭斃命' : '') + '。', 'The ' + tn(HAMMER) + ' strikes the ground: ' + gongNote + EN.pl(targets.length, 'beast') + ' struck by thunder, ' + this.splitText(HAMMER, full) + ' (halved against things in the sea and the sky)' + (slain ? '; ' + slain + ' killed' : '') + '.'));
    }
    // 燭龍焚溟：三格內諸獸同受灼燒；海中之物全傷，陸上天上減半
    fireStrike(targets) {
      const p = this.player;
      if (this.level() < HAMMER_LEVEL) { this.message(tr(SEA_GOD + '要膽氣卅一重才揮得動。', 'You need courage tier 31 to wield ' + tn(SEA_GOD) + '.')); SFX.fail(); return; }
      if (p.atkT > 0 || this.afraid()) return;
      if (p.sta < 3) { this.message(tr('力有未逮，且歇一歇。', 'Your strength falls short; rest a while.')); return; }
      if (!targets.length) { this.message(tr('三格之內，並無走獸。', 'No beast within three tiles.')); return; }
      const full = U.r4(this.godDmg(SEA_GOD) * this.dmgMult()), half = U.r4(this.godDmg(SEA_GOD) * this.dmgMult() * 0.5);
      p.atkT = GOD_CD; p.sta = Math.max(0, p.sta - 3 * this.workDrain()); this.wearTool(); this.renderer.shake = 0.6; SFX.tiger();
      const gong = targets.find(o => o.type === '共工'), gongNote = gong ? tr(this.beastName(gong) + (this.gongTakeText(gong, '焚') || '全傷') + '；', tn(this.beastName(gong)) + (this.gongTakeText(gong, '焚') || ' takes full damage') + '; ') : '';
      const slain = this.godHits(targets, (o) => o.type === '共工' ? U.r4(full * this.gongTake(o, '焚') * GONG_GOD_K) : this.godSplit(o, this.seaFolk(o) ? full : half, SEA_GOD, this.ents.shielded(o, p.x, p.y)));   // 共工照模式（v0.9）；v0.9.33 形神分傷
      this.fx.push({ type: 'write', x: p.x, y: p.y, ch: '焚', color: G.INK.red, t: 0, dur: 0.6 });
      this.fx.push({ type: 'scorch', x: p.x, y: p.y, marks: this.scorchMarks(p.x, p.y), t: 0, dur: 2.6 });   // v0.8.31：入水的熔痕
      let selfNote = '';
      if (p.sailing && p.ship) {             // 火也燎到自己的船：怪物所受的十分之一
        const self = U.r4(full * GOD_SELF), selfShown = this.shown('ship', self); this.shipLoss(p.ship, self); selfNote = tr('；火燎到自己的船 −' + selfShown, '; the fire scorches your own boat −' + selfShown);
        this.fx.push({ type: 'float', x: p.x, y: p.y + 1, text: (EN.on ? 'boat −' : '船 −') + selfShown, color: G.INK.red, t: 0, dur: 0.9 });
        if (p.ship.hp <= 0) { this.message(tr('燭龍的火燒穿了自己的船！', 'Zhulong’s fire burns through your own boat!')); this.wreck(); return; }
      }
      this.message(tr('燭龍焚溟：' + gongNote + targets.length + ' 頭同受灼燒，' + this.splitText(SEA_GOD, full) + '（陸上天上減半）' + (slain ? '，' + slain + ' 頭斃命' : '') + selfNote + '。', tn(SEA_GOD) + ': ' + gongNote + EN.pl(targets.length, 'creature') + ' scorched, ' + this.splitText(SEA_GOD, full) + ' (halved on land and in the sky)' + (slain ? '; ' + slain + ' killed' : '') + selfNote + '.'));
    }
    scorchMarks(cx, cy) {   // 燭龍焚溟的熔痕（v0.8.31）：從身邊往外燒出八道裂痕到三格外，每一折記下底下是不是水（水上的冒白汽）
      const marks = [], n = 8, a0 = Math.random() * Math.PI * 2;
      for (let i = 0; i < n; i++) {
        const a = a0 + i * Math.PI * 2 / n + (Math.random() - 0.5) * 0.5, len = HAMMER_RANGE * (0.75 + Math.random() * 0.35), pts = [[0, 0]];
        for (let k = 1; k <= 4; k++) { const r = len * k / 4, j = (Math.random() - 0.5) * 0.6; pts.push([U.r4(Math.cos(a + j) * r), U.r4(Math.sin(a + j) * r)]); }
        marks.push({ pts, wet: pts.map(([dx, dy]) => { const d = DB[this.world.get(Math.round(cx + dx), Math.round(cy + dy))]; return !!d && d.kind === 'water'; }) });
      }
      return marks;
    }
    // 神兵雙傷（v0.9.33）：牠的〔甲, 守〕；凡兵的形傷倍數（斧破甲只吃一半甲）；神兵一下打在 o 身上（raw 已乘地利），形的那份照甲、神的那份照守，鑿齒正面的盾只擋形的那份
    defOf(o) { return (o && G.DEFENSE[o.type]) || [0, 0]; }
    physK(o, tool) { if (!o || o.type === '共工') return 1; return U.r4(1 - this.defOf(o)[0] * (tool === '斧' ? AXE_PIERCE : 1)); }
    godSplit(o, raw, name, shield) {
      const s = GOD_SPLIT[name] === undefined ? 1 : GOD_SPLIT[name], d = this.defOf(o);
      return U.r4(raw * s * (1 - d[0]) * (shield ? TOOTH_SHIELD : 1) + raw * (1 - s) * (1 - d[1]));
    }
    splitText(name, full) { const ph = U.r4(full * GOD_SPLIT[name]); return tr(DMG_NAME.phys + ' ' + fmt(ph) + '、' + DMG_NAME.magic + ' ' + fmt(U.r4(full - ph)) + '，照牠的' + DMG_NAME.hide + '、' + DMG_NAME.ward + '打折', 'form ' + fmt(ph) + ', spirit ' + fmt(U.r4(full - ph)) + ', reduced by hide and ward'); }
    godHits(targets, dmgOf) {
      let slain = 0;
      for (const o of targets) {
        const p = this.player, dmg = U.r4(dmgOf(o) * (o.type === '修蛇' ? this.ents.snakeK(o, U.cheb(o.x, o.y, p.x, p.y) <= HAMMER_RANGE ? 'head' : 'tail') : 1)); o.hp -= dmg; o.angry = true; o.angryAt = this.world.time; if (o.type === '鷹') o.angryT = 12;   // 修蛇：頭在三格內照頭算，只搆得到尾照尾算（v0.8.16；v0.8.20 修：這句註解原本吃掉了後面挨打發怒那幾句）
        this.fx.push({ type: 'float', x: o.x, y: o.y, text: '−' + this.shown('dmg', dmg, o), color: G.INK.red, t: 0, dur: 0.8 });
        if (o.hp <= 0) { this.kill(o); if (o.hp <= 0) slain++; }   // 立極的共工影還沒到第三段，kill() 把命壓回線上，不算斃命（v0.9.10）
      }
      return slain;
    }
    kill(e) {
      if (MINI_TYPES.indexOf(e.type) >= 0 && !e.shade) { this.miniZero = (this.miniZero || []).concat([{ k: (this.miniN = (this.miniN || 0) + 1), name: this.beastName(e), max: e.max || DB[e.type].hp, until: performance.now() + ZERO_MS }]); }   // 小魔王的命條歸零停五秒（v0.8.21）
      if (e.shade) { this.shadeDown(e); return; }        // 玄武吐的墨影（v0.8.8）
      if (this.bossGlyph(e.type)) { this.bossDown(e); return; }   // 大魔王（v0.8.7 封豨、v0.8.16 修蛇）
      if (e.type === '雀') { this.sparrowDown(e); return; }   // v0.9.22：彈弓打得死雀，不掉東西，膽氣照非敵對的算；v0.9.25 田邊打得太兇招蝗
      const drops = { '鹿': ['肉', 2], '狸': ['肉', 1], '虎': ['肉', 3], '豹': ['肉', 2], '狼': ['肉', 2], '蛇': ['蛇肉', 1], '蟾': [e.venom ? '毒蟾肉' : '蟾蜍肉', 1], '龜': ['龜甲', 1], '豬': ['肉', 3], '牛': ['肉', 4] }[e.type];
      const cour = { '鹿': 3, '狸': 2, '虎': 30, '豹': 15, '狼': 15, '蛇': 7.5, '蛛': 5, '蟾': 3, '鷹': 5, '龜': 3, '蜃': 40, '豬': 15, '牛': 10, '齒': 40, '雕': 40, '畢': 40 }[e.type] || 2;   // v0.4.13：虎加倍、豹狼蛇一倍半；v0.6 野豬同豹、野牛十
      const hostile = e.type !== '鹿' && e.type !== '龜' && e.type !== '狸', gain = hostile ? cour * (this.isNight() ? KILL_NIGHT : KILL_DAY) : cour;   // 敵對的：白日八成、夜裡加半成；難度加成在 addCourage 裡乘，最後一次取整
      this.ents.remove(e); this.stats.kills++; const got = this.addCourage(gain, hostile ? 'kill' : 'other');
      const dropAt = drops ? this.giveNear(drops[0], drops[1]) : null; if (dropAt) this.message(tr('囊滿了，' + drops[0] + '用小囊包著擱在' + dropAt.where + '。', 'Your bag is full; the ' + tn(drops[0]) + ' is left in a small bag ' + tn(dropAt.where) + '.'));   // v0.8.8：囊滿時不再憑空消失
      const fat = (e.type === '豬' || e.type === '牛') && U.trueRand() < FAT_P;   // 野豬野牛：35% 真隨機得一份油脂（v0.8.3），要有空的麻布包才裝得走
      const fatLost = fat && this.addItem('油脂', 1) > 0, fatText = fat ? tr((fatLost ? '，割下一塊油脂，可沒有空的麻布包，包不住，只好丟了' : '，還割下一份油脂裝進麻布包'), (fatLost ? ', and you cut off some fat, but with no empty hemp fat bag to hold it you have to throw it away' : ', plus a portion of fat, packed into a hemp fat bag')) : '';
      if (e.type === '龜') { const p = this.player; p.san = Math.max(0, p.san - TURTLE_SAN); this.toast(tr('殺龜不祥', 'Killing a turtle is ill-omened'), tr('龜是靈物，殺之心裡不安：愜意減 ' + TURTLE_SAN + '。留下龜甲。', 'Turtles are spirit creatures, and killing one weighs on you: ease −' + TURTLE_SAN + '. It leaves a turtle shell.')); SFX.fuse(); return; }
      if ('虎豹狼'.indexOf(e.type) >= 0 && U.trueRand() < this.skullP) {      // 獸首骨：16% 真隨機，一個或兩個
        const n = U.trueRand() < SKULL_TWO ? 2 : 1, sk = this.giveNear(e.type + '首骨', n);
        this.toast(tr('得了' + e.type + '首骨' + (n > 1 ? ' ×' + n : ''), EN.cap(tn(e.type + '首骨')) + (n > 1 ? ' ×' + n : '')), tr((sk ? '囊滿了，用小囊包著擱在' + sk.where + '。' : '') + '放在船頭鎮船：' + ITEMS[e.type + '首骨'].ward + ' 日內蜃不敢撞船。在船上選中按 V，或面向停著的船按 F。', (sk ? 'Your bag is full; it’s left in a small bag ' + tn(sk.where) + '. ' : '') + 'Mount it on a prow to ward the boat: for ' + EN.pl(ITEMS[e.type + '首骨'].ward, 'day') + ' no Shen dares ram it. Select it aboard and press V, or face a moored boat and press F.'));
      }
      if (e.type === '齒') {                  // 鑿齒（v0.8.5）：留下殘體一或二塊，九塊鑄虎符
        const p = this.player; p.codex = p.codex || {}; p.codex['鑿齒'] = (p.codex['鑿齒'] || 0) + 1;
        const n = U.trueRand() < SHARD_TWO ? 2 : 1, at = this.stashItem('鑿齒殘體', n), have = this.count('鑿齒殘體');
        this.toast(tr('鑿齒斃', 'Zaochi slain'), tr('盾倒在一邊。膽氣 +', 'Its shield falls aside. Courage +') + this.shown('cour', got) + tr('。得鑿齒殘體 ' + n + ' 塊' + (at ? '（囊滿了，用小囊包著擱在' + at.where + '）' : '（囊裡共 ' + have + ' 塊）') + '。九塊加鐵三、鎢鋼一，在火旺的鼎裡鑄成一枚虎符' + (p.bai ? '。' : '，帶去虎嶺求教白虎。'), '. You get ' + EN.pl(n, 'piece') + ' of Zaochi remains' + (at ? ' (your bag is full; left in a small bag ' + tn(at.where) + ')' : ' (' + have + ' in your bag)') + '. Nine pieces with three iron and one tungsten steel, cast in a cauldron over a strong fire, make a tiger tally' + (p.bai ? '.' : '; take it to Tiger Ridge and learn from the White Tiger.'))); SFX.fuse(); this.buildBag(); return;
      }
      if (e.type === '畢') {                  // 畢方（v0.8.25）：留下畢方羽一或二根，對空神兵的料；牠燒起的訛火跟著熄
        const p = this.player; p.codex = p.codex || {}; p.codex['畢方'] = (p.codex['畢方'] || 0) + 1; this.fires = []; this.fireMarks = [];
        const n = U.trueRand() < SHARD_TWO ? 2 : 1, at = this.stashItem('畢方羽', n), have = this.count('畢方羽');
        this.toast(tr('畢方斃', 'Bifang slain'), tr('訛火都熄了。膽氣 +', 'The false fires all go out. Courage +') + this.shown('cour', got) + tr('。得畢方羽 ' + n + ' 根' + (at ? '（囊滿了，用小囊包著擱在' + at.where + '）' : '（囊裡共 ' + have + ' 根）') + '。畢方羽六、鎢鋼三、竹六、麻布三，膽氣卅一重造得出對空神兵青冥落羽。', '. You get ' + EN.pl(n, 'Bifang feather') + (at ? ' (your bag is full; left in a small bag ' + tn(at.where) + ')' : ' (' + have + ' in your bag)') + '. Six Bifang feathers, three tungsten steel, six bamboo and three hemp cloth make the Feather of the Azure Void, the divine weapon against things in the sky, once you reach courage tier 31.')); SFX.fuse(); this.buildBag(); return;
      }
      if (e.type === '雕') {                  // 蠱雕（v0.8.6）：留下殘體一或二塊，九塊煉朱羽
        const p = this.player; p.codex = p.codex || {}; p.codex['蠱雕'] = (p.codex['蠱雕'] || 0) + 1;
        const n = U.trueRand() < SHARD_TWO ? 2 : 1, at = this.stashItem('蠱雕殘體', n), have = this.count('蠱雕殘體');
        this.toast(tr('蠱雕斃', 'Gudiao slain'), tr('哭聲停了。膽氣 +', 'The crying stops. Courage +') + this.shown('cour', got) + tr('。得蠱雕殘體 ' + n + ' 塊' + (at ? '（囊滿了，用小囊包著擱在' + at.where + '）' : '（囊裡共 ' + have + ' 塊）') + '。九塊加精煤一、火蝕一，在火旺的鼎裡煉成一根朱羽' + (p.zhu ? '。' : '，帶去丹穴求教朱雀。'), '. You get ' + EN.pl(n, 'piece') + ' of Gudiao remains' + (at ? ' (your bag is full; left in a small bag ' + tn(at.where) + ')' : ' (' + have + ' in your bag)') + '. Nine pieces with one ' + tn('精煤') + ' and one sealed flame, refined in a cauldron over a strong fire, make a vermilion plume' + (p.zhu ? '.' : '; take it to the Cinnabar Cave and learn from the Vermilion Bird.'))); SFX.fuse(); this.buildBag(); return;
      }
      if (e.type === '蜃') {                  // 蜃死，吐出的霧也收回去；留下蜃殘體一或二塊（v0.8.1 起；九塊熬一顆蜃珠，東海青龍要的）
        for (const f of [...this.world.fogs.values()]) if (f.sea) this.world.removeFog(f.id);
        const p = this.player, first = !p.codex; p.codex = p.codex || {}; p.codex['蜃'] = (p.codex['蜃'] || 0) + 1;   // 第一頭蜃：翻開魔物誌（v0.8.2）
        if (first) setTimeout(() => this.toast(tr('魔物誌', 'Bestiary'), tr('斃了第一頭蜃，見聞錄（J）裡多了一冊「魔物誌」：遇過的魔物，寫著牠是什麼、會些什麼。', 'You have slain your first Shen. The journal (J) now holds a Bestiary: every demon you have met, what it is and what it can do.'), 9000), 1200);
        const n = U.trueRand() < SHARD_TWO ? 2 : 1, at = this.stashItem('蜃殘體', n), have = this.count('蜃殘體');
        this.toast(tr('蜃斃', 'Shen slain'), tr('海上的霧收了。膽氣 +', 'The sea fog lifts. Courage +') + this.shown('cour', got) + tr('。得蜃殘體 ' + n + ' 塊' + (at ? '（囊滿了，用小囊包著擱在' + at.where + '）' : '（囊裡共 ' + have + ' 塊）') + '。九塊加海水瓶三、淡水瓶一，在火旺的鼎裡熬成一顆蜃珠' + (this.player.azure ? '。' : '，帶去東海求教青龍。'), '. You get ' + EN.pl(n, 'piece') + ' of Shen remains' + (at ? ' (your bag is full; left in a small bag ' + tn(at.where) + ')' : ' (' + have + ' in your bag)') + '. Nine pieces with three bottles of seawater and one of fresh water, simmered in a cauldron over a strong fire, make a mirage pearl' + (this.player.azure ? '.' : '; take it to the East Sea and learn from the Azure Dragon.'))); SFX.fuse(); return;
      }
      this.message(tr(({ '鹿': '獵得一鹿，得肉二。', '狸': '狸死了，得肉一。', '虎': '虎斃，得肉三。', '豹': '豹斃，得肉二。', '狼': '狼斃，得肉二。', '蛇': '蛇斃，留下屍身。', '蛛': e.venom ? '毒蛛死了。' : '蜘蛛死了，什麼也沒留下。', '蟾': '蟾蜍死了。', '鷹': '鷹落了下來。', '龜': '龜死了，留下龜甲。', '豬': '野豬斃，得肉三' + fatText + '。', '牛': '野牛斃，得肉四' + fatText + '。' })[e.type] || '斃。', ({ '鹿': 'You bring down a deer: 2 meat.', '狸': 'The wildcat is dead: 1 meat.', '虎': 'Tiger slain: 3 meat.', '豹': 'Leopard slain: 2 meat.', '狼': 'Wolf slain: 2 meat.', '蛇': 'Snake slain; it leaves its body.', '蛛': e.venom ? 'The venomous spider is dead.' : 'The spider is dead; it leaves nothing.', '蟾': 'The toad is dead.', '鷹': 'The eagle falls.', '龜': 'The turtle is dead; it leaves its shell.', '豬': 'Wild boar slain: 3 meat' + fatText + '.', '牛': 'Wild ox slain: 4 meat' + fatText + '.' })[e.type] || 'Slain.') + (hostile ? tr('膽氣 +', ' Courage +') + this.shown('cour', got) + tr(this.isNight() ? '（夜裡加半成）' : '（白日八成）', this.isNight() ? ' (+5% at night)' : ' (80% by day)') : ''));
      if (e.type !== '鹿') SFX.fuse();
    }
    // 獸的撲咬與毒咬（由實體呼叫）
    theBeast(e) { const n = this.beastName(e), t = tn(n); return (BOSSES[n] || /’s shadow$/.test(t) ? '' : 'the ') + t; }   // v0.9.88：英文的冠詞——大魔王與影子是專名，不加 the
    beastName(e) { return e.shade || (DB[e.type] && DB[e.type].name) || (e.type === '蛛' && e.venom ? '毒蛛' : e.type); }   // 玄武吐的墨影（v0.8.8）叫豨影、豕影   // 野豬、野牛、毒蛛
    hit(e, dmg) {
      const p = this.player, d = this.hurt(dmg * this.miniK(e) * (this.totemNear(e.x, e.y) ? 5 / 3 : 1), '力', { name: this.beastName(e) });   // v0.6.2：精確到小數點後四位，畫面上才四捨五入
      p.hurtT = 6; this.renderer.shake = 0.5; SFX.beast(e.type); this.armorHit();
      const rc = this.platformRecoil(e);
      this.message(tr(this.beastName(e) + '！命 −', EN.cap(tn(this.beastName(e))) + '! Life −') + this.shown('hurt', d) + tr('。' + (rc ? '牠撞在台邊，−' + rc + '，慢了下來。' : ''), '.' + (rc ? ' It hits the edge of the platform, −' + rc + ', and slows down.' : '')));
    }
    windowShare() {   // 睡覺這間屋子：窗數 ÷ 屋內面積（能走的格數）；不在圍起來的屋裡回 0（v0.6.2 使用者定）
      const p = this.player, sh = this.world.roomShell(p.x, p.y); if (!sh || !sh.area) return 0;
      let win = 0; for (const ch of sh.values()) if (ch === '窗') win++;
      return win / sh.area;
    }
    windowBonus(share) { return (WINDOW_SAN.find(([at]) => share > at) || [0, 0])[1]; }   // 窗／屋裡面積：過 1/9 +5%、過 1/7 +12%、過 1/5 +20%
    ghostBurned(e) {   // 魄被地上的光或龍煙滅（v0.6.5）：燈帽少兩息；夜裡人在屋外，膽氣長這一重的 1%
      const p = this.player; if (p.dead) return; this.ach('GHOST');
      const hat = p.worn['帽']; if (hat && hat.fuel > 0) { hat.fuel = Math.max(0, U.r4(hat.fuel - GHOST_HAT_COST)); this.barSig = ''; }
      if (!this.isNight() || this.indoors()) return;
      const got = this.addCourage(U.r4(levelCost(this.level()) * GHOST_COUR), 'ghost');
      if (got > 0) { this.stats.ghosts = (this.stats.ghosts || 0) + 1; this.fx.push({ type: 'float', x: e.x, y: e.y, text: (EN.on ? 'wraith gone · courage +' : '魄滅 · 膽 +') + this.shown('cour', got), color: G.INK.gold, t: 0, dur: 1.4 }); }
    }
    // 一再出現的數（v0.6.8 使用者定）：這一回四捨五入顯示，零頭記在 owner（生靈）或遊戲身上；攢到過半就多顯示一點，多顯示的下回扣回來。
    // 例：每下 53.13 → −53 −53 −53 −53 −54（零頭 0.52 湊成 1，多扣的記成 −0.35）……顯示的總和永遠跟真的總和差不到半點
    shown(key, v, owner) {
      const box = owner || this.carry || (this.carry = {}), k = '_c' + key, c = box[k] || 0;
      const base = rnd(v), extra = rnd(c), out = base + extra;
      box[k] = U.r4(c - extra + (v - base)); return out;
    }
    shownHp(e) { return rnd(e.hp + (e._cdmg || 0)); }   // 生靈還有多少命（照顯示過的傷害算：本來的命減掉看到的那些數）
    sanUp(n) { const p = this.player; return U.r4(n * (p.sanBoostUntil > this.world.time ? 1 + SAN_BOOST : 1) * (p.worn && p.worn['襯'] && (ITEMS[p.worn['襯'].n] || {}).silk ? SILK_SAN : 1)); }   // v0.9.66：穿絲衣快一成   // 愜意回復：睡過窗夠的屋子後一整天快 5%
    wallRammed(e, x, y, r) {   // 耐久不顯示：只在磚成了墟、窗門剩一半時說一聲
      const p = this.player, ch = this.world.get(x, y); this.renderer.shake = 0.25; SFX.ram(); this.fx.push({ type: 'float', x, y, text: '撞', color: G.INK.red, t: 0, dur: 0.6 });
      if (U.cheb(x, y, p.x, p.y) > 10) return;
      const who = this.beastName(e); this.message(tr(r === 'ruined' ? who + '把磚撞成了「墟」，快塌了！' : r === 'cracked' ? who + '撞得「' + ch + '」搖搖欲墜，再一下就碎。' : who + '撞在「' + ch + '」上。', r === 'ruined' ? 'The ' + tn(who) + ' has rammed the brick into a ruin; it’s about to collapse!' : r === 'cracked' ? 'The ' + tn(who) + ' has rammed the ' + tnT(ch) + ' until it totters; one more blow and it breaks.' : 'The ' + tn(who) + ' rams into the ' + tnT(ch) + '.'));
    }
    wallBroken(e, x, y) {   // 野牛撞碎人造的磚、門、窗：什麼也不剩
      const w = this.world, ch = w.get(x, y); w.set(x, y, '白'); this.renderer.shake = 0.45; SFX.ram(); SFX.beast('牛');
      this.fx.push({ type: 'write', x, y, ch: '碎', color: G.INK.red, t: 0, dur: 0.6 });
      this.message(tr(this.beastName(e) + '撞碎了「' + ch + '」！' + (DB[ch] && DB[ch].fence ? '籬開了口子，獸進得了田。' : '屋子開了口子。'), 'The ' + tn(this.beastName(e)) + ' smashes the ' + tnT(ch) + '!' + (DB[ch] && DB[ch].fence ? ' The fence is breached; beasts can get into the field.' : ' The house is breached.')));
    }
    beastCall(e) {   // 敵對的獸走近八格內，先聽見牠一聲（各有各的聲音）；一點五息內只響一次，免得吵
      const now = this.world.time; if (now - (this.lastCall || -99) < 1.5) return;
      this.lastCall = now; SFX.beast(e.type, true);
    }
    turtleGone(e, d) { if (d <= 14) this.message(tr('龜潛進海裡，不見了。', 'The turtle dives into the sea and is gone.')); }
    bite(e, per) {
      const p = this.player, now = this.world.time, per2 = U.r4(per * (this.totemNear(e.x, e.y) ? 5 / 3 : 1) * this.takenMult());   // 精確到小數點後四位
      this.armorHit(); this.platformRecoil(e);
      if (this.ironFull()) { p.hurtT = 3; this.renderer.shake = 0.2; SFX.fail(); this.message(tr(this.beastName(e) + '咬在鐵甲上，毒牙咬不進。', 'The ' + tn(this.beastName(e)) + ' bites your iron armour; its fangs can’t get through.')); return; }
      p.biteN = (now - p.biteLast <= 6) ? p.biteN + 1 : 1; p.biteLast = now; this.stats.bites++;
      this.poison(per2, (DB[e.type] && DB[e.type].venomT) || 5); p.hurtT = 6;   // 中毒幾秒：蛇與毒蛛九秒（v0.6.1），蟾五秒
      this.renderer.shake = 0.3; if (e.type === '蛇' || e.type === '蛛') SFX.beast(e.type); else SFX.fail();
      if (p.biteN >= 15 && !this.test) { p.hp = 0; this.message(tr('連咬十五口，毒發身亡。', 'Bitten fifteen times in a row, you die of the venom.')); return; }
      const vt = (DB[e.type] && DB[e.type].venomT) || 5;
      this.message(tr(this.beastName(e) + '咬了你一口（連咬 ' + p.biteN + '）。中毒 ' + vt + ' 息，共 −', 'The ' + tn(this.beastName(e)) + ' bites you (' + p.biteN + ' in a row). Poisoned for ' + EN.pl(vt, 'second') + ', −') + this.shown('poison', per2 * vt) + tr('。藥可解。', ' in all. Medicine cures it.'));
    }
    poison(per, sec, by) { const p = this.player; if (this.ironFull()) return; if (by) p.poisonBy = by; else if (per >= p.poisonPer) p.poisonBy = null; p.poisonPer = Math.max(p.poisonPer, per); p.poisonT = Math.max(p.poisonT, sec); }   // by：魔王的毒（v0.8.16 修蛇的毒涎）

    // ---------- 放（F） ----------
    pressPlace() {
      const p = this.player, w = this.world, s = this.held();
      if (!this.canAct()) return;
      if (p.swimming && this.holdPick()) { const st = this.holdPick(); this.startDeploy(st.n, st); return; }   // 落水了：把船艙裡選中的（沒選就第一艘）放下水（v0.8.3；v0.8.19 船在船艙）
      if (this.fishing) { this.rodPress(); return; }   // 拋了竿：F 是提竿、收線、收竿（v0.9.17）
      // v0.8.15 使用者定：面前是灶、鼎，不管手上拿什麼都先用它（開界面）；轉開、走遠了不正面對著，F 才處理手上的東西
      { const t0 = this.facing(); if (w.get(t0.x, t0.y) === '灶' && !p.sailing && !p.swimming) { this.openStove(t0); return; } }   // 灶：開界面，在裡面添柴、烤、燒、煉
      { const t0 = this.facing(); if (w.get(t0.x, t0.y) === '鼎' && !p.sailing && !p.swimming) { this.openDing(t0); return; } }   // 鼎：開界面，在裡面添柴、煉丹、熬、鑄、煉（v0.8.14）
      { const t0 = this.facing(); if (w.get(t0.x, t0.y) === '窯' && !p.sailing && !p.swimming) { this.openKiln(t0); return; } }   // 窯：開界面（v0.9.21）
      { const t0 = this.facing(), d0 = DB[w.get(t0.x, t0.y)]; if (d0 && d0.net && !p.swimming) { this.mendNet(w.netAt(t0.x, t0.y)); return; } }   // 網：面向按 F 用棉麻加固
      { const t0 = this.facing(); if (w.get(t0.x, t0.y) === '缸' && !p.sailing && !p.swimming) { this.useJar(t0, s); return; } }   // 缸：舀水、放鯤（v0.9.21）
      { const t0 = this.facing(); if (w.get(t0.x, t0.y) === '箔' && !p.sailing && !p.swimming && s && (s.n === '蠶' || s.n === '柘葉')) { this.trayPut(t0, s); return; } }   // 箔：放蠶、放柘葉（v0.9.66）
      if (s && s.n === '瓦' && !p.sailing && !p.swimming) { const t0 = this.facing(), c0 = w.get(t0.x, t0.y); if (c0 === '磚' || c0 === '甓') { this.putEave(t0); return; } }   // 瓦蓋在磚、甓上（v0.9.21）
      if (this.heldRod() && !p.swimming) { this.castLine(this.heldRod()); return; }   // 拿著釣竿、大鉤：F 拋竿（船上也行，v0.9.17）
      if (s && s.n === '鯤' && !p.swimming && w.get(this.facing().x, this.facing().y) !== '缸') { this.kunRelease(); return; }   // 鯤放回北冥（v0.9.21）
      if (p.sailing && s && s.n === '床') { this.placeDeckBed(s); return; }   // 方舟上放床（v0.9.59）
      { const t0 = this.facing(), hs = (s && ITEMS[s.n]) || {}, rec0 = !p.sailing && !p.swimming && w.shipAt(t0.x, t0.y);   // v0.8.18 使用者定：面向停著的船再按 F 收回（拿著首骨、木板照舊放船頭、補船）
        if (rec0 && !hs.ward && !(s && s.n === '木板')) { this.stowShip(rec0); return; }
        if (p.sailing && !(hs.tile && DB[hs.tile] && DB[hs.tile].net)) { this.stowShip(null); return; } }   // 船上按 F：碰到岸就連人帶船收回（拿著網照舊撒網）
      if (!p.sailing && !p.swimming && p.holdSel >= 0 && this.holdPick()) { this.launchShip(this.holdPick()); return; }   // 船艙裡選了一艘：F 放下水（v0.8.19）
      if (!s) { this.message(tr('囊中空空。', 'Your bag is empty.')); return; }
      const name = s.n, t = this.facing(), base = w.get(t.x, t.y), bd = DB[base], it = ITEMS[name] || {};
      if (p.swimming) { this.message(tr('游泳時騰不出手，先上岸。', 'Your hands aren’t free while you swim. Get ashore first.')); return; }
      if (base === '舟' && (it.ward || name === '木板')) { const rec = w.shipAt(t.x, t.y); if (it.ward) this.mountSkull(rec, name, s); else this.repairShip(rec); return; }
      if (p.sailing && !(it.tile && DB[it.tile] && DB[it.tile].net)) { this.message(tr('船上做不了這個，先靠岸。', 'You can’t do that aboard. Put in to shore first.')); return; }   // 船上可以下網
      const fail = () => this.fx.push({ type: 'fail', x: t.x, y: t.y, t: 0, dur: 0.6 });
      const ent = this.ents.at(t.x, t.y);
      if (ent && ent.type === '鷹' && name === '魚') { this.feedEagle(ent); return; }
      if (ent && ent.type === '狸' && name === '魚') { this.feedCat(ent); return; }   // v0.9.19
      if (name === '子') { this.placeZi(); return; }   // 偏旁「子」擺進村裡的屋（v0.9.69）
      if (it.seed) { this.sow(t, it.seed); return; }   // 五穀：面向田下種（v0.9.18）
      if (name === '灰' && (base === '田' || bd.crop)) { this.ashField(t); return; }   // 草木灰撒在田裡，地力 +1
      if (name === '阱') { this.digTrap(t); return; }   // 陷阱（v0.9.24）
      if (name === '匾') { this.hangPlaque(t); return; }   // 匾（v0.9.26）
      if (name === '草' && base === '阱') { this.coverTrap(t); return; }
      if (it.slot) { this.wearItem(p.sel); return; }
      if (it.tool && it.dur) { this.equipFromBag(p.sel); return; }
      if (it.tool || it.kind === 'wear') { this.message(tr('「' + name + '」' + (it.light ? '拿在手上就亮。' : '在囊中即生效。'), it.light ? 'Hold the ' + tn(name) + ' in your hand and it gives light.' : 'Works from your bag: just keep the ' + tn(name) + ' with you.')); return; }
      if ((name === '磚' && base === '墟') || ((name === '窗' || name === '門') && base === name && w.wallHurt(t.x, t.y))) {   // 補：磚直接砌在墟上、新窗新門換掉撞裂的（v0.6.2 使用者定）
        w.set(t.x, t.y, name); w.wallHp.delete(U.key(t.x, t.y)); this.removeItem(name, 1);
        this.message(tr(base === '墟' ? '磚砌在墟上，又是一堵整磚。' : '換上新的「' + name + '」，撞裂的那個拆了。', base === '墟' ? 'You lay the brick on the ruin; it’s a whole brick again.' : 'You put in a new ' + tn(name) + ' and take down the cracked one.')); SFX.write();
        this.fx.push({ type: 'write', x: t.x, y: t.y, ch: name, color: DB[name].ink, t: 0, dur: 0.35 }); return;
      }
      if (base === '偶' && name === '偶') {         // 續稻草人
        w.addScarecrow(t.x, t.y); this.removeItem('偶', 1); this.message(tr('稻草人續上了：還能守 ' + Math.ceil(w.scareDays(t.x, t.y)) + ' 天。', 'The scarecrow is renewed: it will keep watch for ' + EN.pl(Math.ceil(w.scareDays(t.x, t.y)), 'more day') + '.')); SFX.fuse(); return;
      }
      if (DB[name] && DB[name].kind === 'beast') {
        if (this.ents.canStand(name, t.x, t.y, true) && !this.ents.at(t.x, t.y)) { this.ents.add(name, t.x, t.y, { calm: 6 }); this.removeItem(name, 1); this.message(tr('放了「' + name + '」。', 'You release the ' + tn(name) + '.')); SFX.write(); }
        else { this.message(tr('這裡放不下「' + name + '」。', 'There’s no room here for the ' + tn(name) + '.')); fail(); }
        return;
      }
      const tileName = it.tile || name;             // 大船放下是「舟」
      const green = GREEN.indexOf(base) >= 0 && DB[tileName] && DB[tileName].kind === 'object';   // 人造物直接放在草、花、田、路上（v0.6.2）
      if (DB[tileName] && DB[tileName].net) { this.castNet(s); return; }   // 漁網：撒網（v0.5.1 起不再下在水上）
      if (!DB[tileName] || !DB[tileName].place) { this.message(tr('「' + name + '」放不到地上。', 'The ' + tn(name) + ' can’t be placed on the ground.')); fail(); return; }
      if (it.ship) { this.launchShip(s); return; }   // 囊裡不該再有船（v0.8.19 起在船艙），萬一有照樣放
      if (DB[tileName].onWater) {       // 放在水上的東西只放真的淺水；棧還搭得上灘（漲潮退潮都走得過，使用者裁定）、河與沼（v0.8.22 橋與棧併成棧）
        const raw = w.raw(t.x, t.y), zhan = tileName === '棧', ok = raw === '水' || (zhan && (raw === '灘' || raw === '川' || DB[raw].bog));
        if (!ok) { this.message(tr(raw === '灘' ? '灘上漲潮才有水，退潮就擱淺了，「' + name + '」要放在真的淺水上；灘上只能搭棧。' : zhan ? '棧要搭在淺水、淺灘、河或沼上。' : '「' + name + '」要放在淺水上。', raw === '灘' ? 'A tidal flat only has water at high tide; at low tide it would run aground. The ' + tn(name) + ' must go on real shallow water; on a tidal flat you can only build a boardwalk.' : zhan ? 'A boardwalk must go on shallow water, a tidal flat, a river or a marsh.' : 'The ' + tn(name) + ' must go on shallow water.')); fail(); return; }
        if (this.ents.at(t.x, t.y)) { this.message(tr('有生靈在那兒，放不下。', 'Something living is there; you can’t put it down.')); fail(); return; }
      }
      else {
        if (!(bd.kind === 'ground' || bd.kind === 'blank' || green)) { this.message(tr('這裡放不下，先把地上的東西取走。', 'You can’t put it here. Clear what’s on the ground first.')); fail(); return; }
        if (bd.bog) { this.message(tr('沼裡放不住東西。選中棧面向它按 F，先搭上棧。', 'Nothing stays put in a marsh. Select a boardwalk, face the marsh and press F to lay one first.')); fail(); return; }
        if (this.ents.at(t.x, t.y)) { this.message(tr('有生靈在那兒，放不下。', 'Something living is there; you can’t put it down.')); fail(); return; }
      }
      w.set(t.x, t.y, tileName);
      let under = '';   // 壓在草、花、田、路上：一半機會順手收到底下的草、花或土（真隨機）
      if (green) { const got = GREEN_YIELD[base]; if (U.trueRand() < GREEN_P && this.canAdd(got, 1)) { this.addItem(got, 1); under = tr('（底下的「' + base + '」順手收了一' + (got === '土' ? '捧土' : '把' + got) + '）', ' (you also pick up a handful of ' + (got === '土' ? 'earth' : tn(got)) + ' from underneath)'); } else under = tr('（底下的「' + base + '」壓壞了）', ' (the ' + tnT(base) + ' underneath is crushed)'); }
      if (s.store) { p.bag.splice(p.bag.indexOf(s), 1); if (p.sel >= p.bag.length) p.sel = Math.max(0, p.bag.length - 1); this.barSig = ''; } else this.removeItem(name, 1);   // 裝著東西的櫃：拿掉的是手上這一個
      if (tileName === '床') { p.home = { x: t.x, y: t.y }; this.toast(tr('床放好了', 'Bed placed'), tr('夜裡面向它按 R，一覺到天明。', 'At night, face it and press R to sleep till dawn.')); if (under) this.message(under); this.save(); }
      else if (tileName === '偶') { w.addScarecrow(t.x, t.y); this.toast(tr('稻草人立起來了', 'Scarecrow raised'), tr('四十五天內獸不近身：前半十格、後半七格。', 'For 45 days beasts keep their distance: 10 tiles for the first half, 7 for the second.')); }
      else if (tileName === '灶') { if (s.store) w.shelves.set(U.key(t.x, t.y), s.store); this.message(tr((s.store ? '灶放好了，柴架上 ' + s.store.length + ' 格柴都在。面向它按 F 開灶。' : '灶放好了。面向它按 F 開灶。') + under, (s.store ? 'Stove placed, its fuel rack still loaded (' + EN.pl(s.store.length, 'slot') + '). Face it and press F to open it.' : 'Stove placed. Face it and press F to open it.') + under)); }
      else if (tileName === '鼎') { if (s.store) w.shelves.set(U.key(t.x, t.y), s.store); this.message(tr((s.store ? '鼎放好了，柴架上 ' + s.store.length + ' 格柴都在。' : '鼎放好了。') + '面向它按 F 開鼎，在裡面添柴、煉丹、熬、鑄、煉。' + under, (s.store ? 'Cauldron placed, its fuel rack still loaded (' + EN.pl(s.store.length, 'slot') + ').' : 'Cauldron placed.') + ' Face it and press F to open it: add fuel, refine elixirs, simmer, cast and forge.' + under)); }
      else if (tileName === '甕') { w.chests.set(U.key(t.x, t.y), s.store || []); this.message(tr((s.store ? '甕放好了，裡面 ' + s.store.length + ' 樣吃的都在。' : '甕放好了。') + '面向它按 E 開；只裝吃的，穀在甕裡變陳慢一半，果不醉。' + under, (s.store ? 'Storage jar placed, with all its food still inside (' + EN.pl(s.store.length, 'stack') + ').' : 'Storage jar placed.') + ' Face it and press E to open it. It holds only food: grain ages half as fast inside, and fruit doesn’t ferment.' + under)); }
      else if (tileName === '窯') { const st0 = w.kilnStove(t.x, t.y); this.message(tr('窯放好了。' + (st0 ? '旁邊有灶，灶裡有火就燒得成；面向窯按 F 開窯。' : '窯不另生火：旁邊一格要有灶（八方都算），借灶的火。') + under, 'Kiln placed.' + (st0 ? ' There’s a stove beside it: while the stove has a fire, the kiln can fire too. Face the kiln and press F to open it.' : ' A kiln lights no fire of its own: it needs a stove in one of the eight tiles around it to borrow fire from.') + under)); }
      else if (tileName === '缸') { w.jars.set(U.key(t.x, t.y), 0); this.message(tr('缸放好了。擺在屋外，下雨下雪自己接水；拿空瓶面向它按 F 舀。' + under, 'Water vat placed. Leave it outdoors and it catches rain and snow; face it with an empty bottle and press F to scoop.' + under)); }
      else if (tileName === '櫃') { w.chests.set(U.key(t.x, t.y), s.store || []); this.message(tr((s.store ? '櫃放好了，裡面 ' + s.store.length + ' 樣東西都在。面向它按 E 開。' : '櫃放好了。面向它按 E 開。') + under, (s.store ? 'Chest placed, with everything still inside (' + EN.pl(s.store.length, 'stack') + '). Face it and press E to open it.' : 'Chest placed. Face it and press E to open it.') + under)); }
      else this.message(tr('放下「' + name + '」。' + under, 'You set down the ' + tn(name) + '.' + under));
      SFX.write();
      this.fx.push({ type: 'write', x: t.x, y: t.y, ch: tileName, color: DB[tileName].ink, t: 0, dur: 0.35 });
    }

    // ---------- 漁網 ----------
    // 撒網（v0.5.1）：拿著網走到水邊，網影浮在水上（castPreview，畫面畫淺色）；按 F 瞬間撒出，網影裡的魚一網打盡。
    // 網影的格子：從面前那格往背離人的方向伸、左右置中，置中放不下就左右挪；面前不是水就試左右、背後。每一格都要是水（漲潮的灘也算）、不是地標
    castOk(x, y) { const d = DB[this.world.get(x, y)]; return !!(d && d.kind === 'water') && !this.world.placeAt(x, y); }   // 深海也撒得（只撈得到淺水的魚，v0.9.18 使用者定；v0.9.17 一度不給）
    netCells(t, size) {
      const p = this.player; let dx = Math.sign(t.x - p.x), dy = Math.sign(t.y - p.y); if (!dx && !dy) dy = 1;
      const lx = dx ? 0 : 1, ly = dx ? 1 : 0, shifts = size === 1 ? [0] : size === 2 ? [0, -1] : [-1, 0, -2];
      for (const sh of shifts) {
        const cells = [];
        for (let k = 0; k < size; k++) for (let m = 0; m < size; m++) cells.push([t.x + dx * k + lx * (m + sh), t.y + dy * k + ly * (m + sh)]);
        if (cells.every(([x, y]) => this.castOk(x, y))) return cells;
      }
      return null;
    }
    castCells(size) {
      const p = this.player, fx = Math.sign(p.fx), fy = Math.sign(p.fy), dirs = [];
      const add = (dx, dy) => { if ((dx || dy) && !(dx && dy) && !dirs.some(d => d[0] === dx && d[1] === dy)) dirs.push([dx, dy]); };
      if (fx && fy) { add(fx, 0); add(0, fy); } else add(fx, fy);           // 先試面前（斜著面向就拆成兩個正方向）
      add(-fy, fx); add(fy, -fx); add(-fx, -fy); for (const [dx, dy] of N4) add(dx, dy);   // 再試左右、背後
      for (const [dx, dy] of dirs) { const cells = this.netCells({ x: p.x + dx, y: p.y + dy }, size); if (cells) return cells; }
      return null;
    }
    castPreview() {      // 手裡拿著網、站在水邊：回傳網影 { cells, ch }，畫面畫淺色；不然 null
      const p = this.player, s = this.held(), it = s && ITEMS[s.n];
      if (!it || !it.tile || !DB[it.tile] || !DB[it.tile].net || p.swimming || p.dead) return null;
      const cells = this.castCells(DB[it.tile].net);
      return cells ? { cells, ch: it.tile, torn: s.dur !== undefined && s.dur <= 0 } : null;
    }
    castNet(s) {         // 撒網：網影裡的魚一網打盡，耐久照網到幾條扣（0 條 1、1 條 2、2 條 4、3 條以上 7）
      const w = this.world, p = this.player, tile = ITEMS[s.n].tile, size = DB[tile].net, max = w.netDur(size);
      if (s.dur !== undefined && s.dur <= 0) { this.message(tr('這張' + s.n + '破了，撒不出去：選中它在製作欄「加固」，棉麻各 ' + this.mendCost(s) + '。', 'This ' + tn(s.n) + ' is torn and can’t be cast: select it and mend it in crafting with ' + this.mendCost(s) + ' each of cotton and hemp.')); SFX.fail(); return; }
      const cells = this.castCells(size);
      if (!cells) { this.message(tr('要站在水邊，面前或身旁往外數 ' + size + '×' + size + ' 格都是水，網才撒得開。', 'Stand at the water’s edge: ' + size + '×' + size + ' tiles ahead of you or beside you must all be water for the net to spread.')); this.fx.push({ type: 'fail', x: p.x + p.fx, y: p.y + p.fy, t: 0, dur: 0.6 }); return; }
      let net = s;
      if (s.dur === undefined && s.c > 1) {   // 一疊新網：拆一張出來記耐久
        if (this.bagUsed() >= this.slots()) { this.message(tr('囊滿了，拆不出一張網來撒。', 'Your bag is full; there’s no room to take one net out to cast.')); SFX.fail(); return; }
        s.c--; net = { n: s.n, c: 1, dur: max, rf: 0 }; p.bag.push(net);
      } else if (s.dur === undefined) { s.dur = max; s.rf = s.rf || 0; }
      const inNet = new Set(cells.map(([x, y]) => U.key(x, y)));
      let got = 0, left = 0;
      for (const e of this.ents.list.filter(o => o.type === '魚' && inNet.has(U.key(o.x, o.y)))) {
        if (!this.canAdd('魚', 1)) { left++; continue; }
        this.ents.remove(e); this.addItem('魚', 1); got++;
      }
      const cost = CAST_COST[Math.min(3, got)]; if (!this.test) net.dur = Math.max(0, net.dur - cost);
      p.sel = p.bag.indexOf(net); this.barSig = '';
      if (got) this.addCourage(got);
      for (const [x, y] of cells) this.fx.push({ type: 'cast', x, y, ch: tile, t: 0, dur: 0.7 });
      let cx = 0, cy = 0; for (const [x, y] of cells) { cx += x; cy += y; }
      this.fx.push({ type: 'float', x: cx / cells.length, y: cy / cells.length, text: tr(got ? '魚 +' + got : '空網', got ? 'fish +' + got : 'empty net'), color: G.INK.water, t: 0, dur: 1.2 });
      this.message(tr((got ? '一網撒下，網到 ' + got + ' 條魚' : '一網撒下，空的') + (left ? '（囊滿，溜了 ' + left + ' 條）' : '') + '。耐 −' + cost + '，還剩 ' + net.dur + '／' + max + (net.dur <= 0 ? '——網破了，製作欄「加固」' : '') + '。', (got ? 'You cast the net and haul in ' + EN.pl(got, 'fish', 'fish') : 'You cast the net: empty') + (left ? ' (bag full, ' + left + ' got away)' : '') + '. Durability −' + cost + ', ' + net.dur + '/' + max + ' left' + (net.dur <= 0 ? ' — the net is torn; mend it in crafting' : '') + '.'));
      if (net.dur <= 0) SFX.fail(); else if (got) SFX.absorb(); else SFX.write();
    }
    // ---------- 五穀（v0.9.18 使用者定：先做釜甑與五穀）：野生的苗田、下種、照節氣長、收割、地力、雀與獸害、籬 ----------
    termName(k) { return CAL.termName(((k % 24) + 24) % 24); }   // v0.9.82：照語言
    wetBeside(x, y) { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const d = DB[this.world.get(x + dx, y + dy)]; if (d && (d.kind === 'water' || d.fresh)) return true; } return false; }
    sowNow() { const t = this.world.termNow(); return Object.keys(G.CROPS).filter(k => t >= G.CROPS[k].sow[0] && t <= G.CROPS[k].sow[1]); }
    sowWhy(kind, x, y) {   // 這一格現在下不下得了這種穀：'' 下得了，不然回原因
      const C = G.CROPS[kind], w = this.world, term = w.termNow();
      if (term < C.sow[0] || term > C.sow[1]) return tr(kind + '要' + this.termName(C.sow[0]) + '到' + this.termName(C.sow[1]) + '下種，現在是' + this.termName(term) + '。' + (this.sowNow().length ? '這個節氣下得了：' + this.sowNow().join('、') + '。' : ''), EN.cap(tn(kind)) + ' is sown from ' + this.termName(C.sow[0]) + ' to ' + this.termName(C.sow[1]) + '; it is now ' + this.termName(term) + '.' + (this.sowNow().length ? ' In this solar term you can sow: ' + this.sowNow().map(c => tn(c)).join(', ') + '.' : ''));
      if (C.water && !this.wetBeside(x, y)) return tr('稻要田邊一格內有水（淺水、池、湖、川）。', 'Rice needs water within one tile of the field (shallow water, a pool, a lake or a river).');
      const f = w.fertOf(x, y); if (f < C.need) return tr('這塊田地力只剩 ' + f + '，' + kind + '要 ' + C.need + '：空著休耕（每十五日回一點，回到三）或撒草木灰。', 'This field’s fertility is down to ' + f + '; ' + tn(kind) + ' needs ' + C.need + '. Leave it fallow (it regains 1 point every 15 days, up to 3) or scatter plant ash.');
      return '';
    }
    sow(t, kind) {
      const w = this.world, p = this.player, ch = w.get(t.x, t.y), fail = () => { this.fx.push({ type: 'fail', x: t.x, y: t.y, t: 0, dur: 0.6 }); SFX.fail(); };
      if (ch !== '田') { this.message(tr(DB[ch] && DB[ch].crop ? '這格已經長著東西了。' : '穀要種在田裡：拿著鋤面向土或草按 E，鋤成田。', DB[ch] && DB[ch].crop ? 'Something is already growing here.' : 'Grain must be sown in a field: hold a hoe, face earth or grass and press E to turn it into a field.')); fail(); return false; }
      if (this.ents.at(t.x, t.y)) { this.message(tr('有生靈在那兒。', 'Something living is there.')); fail(); return false; }
      const why = this.sowWhy(kind, t.x, t.y); if (why) { this.message(why); fail(); return false; }
      if (p.sta < 1) { this.message(tr('力有未逮，且歇一歇。', 'Your strength falls short; rest a while.')); return false; }
      this.removeItem(kind, 1); const f = w.plant(t.x, t.y, kind); p.sta = Math.max(0, p.sta - this.workDrain());
      const C = G.CROPS[kind];
      this.message(tr('種下「' + kind + '」，地力 ' + f + '。' + (kind === '麥' ? '麥過冬，來年小滿熟（麥秋至）。' : '約 ' + C.grow + ' 日熟；霜降前沒熟的會凍死。') + (this.world.scared(t.x, t.y) ? '' : '秀了以後雀會來啄，旁邊立個稻草人。'), 'You sow ' + tn(kind) + ', fertility ' + f + '.' + (kind === '麥' ? ' Wheat winters over and ripens at Grain Buds next year (wheat harvest comes).' : ' Ripe in about ' + EN.pl(C.grow, 'day') + '; anything not ripe by Frost’s Descent will freeze.') + (this.world.scared(t.x, t.y) ? '' : ' Once it heads, sparrows will come to peck: put up a scarecrow nearby.')));
      this.fx.push({ type: 'write', x: t.x, y: t.y, ch: '苗', color: DB['苗'].ink, t: 0, dur: 0.35 }); SFX.write();
      if (!(p.tut || {}).farm) { (p.tut = p.tut || {}).farm = 1; this.openTutor('farm'); }   // v0.9.19 使用者定：第一次種地蹦出教程（可跳過，農書裡可重看）
      return true;
    }
    ashField(t) {
      const w = this.world, f = w.fertOf(t.x, t.y);
      if (f >= G.FERT_MAX) { this.message(tr('地力已經滿了（' + G.FERT_MAX + '）。', 'The fertility is already at its maximum (' + G.FERT_MAX + ').')); SFX.fail(); return false; }
      const r = w.crops.get(U.key(t.x, t.y)); this.removeItem('灰', 1);
      if (r) { r.f = Math.min(G.FERT_MAX, r.f + 1); w.setFert(t.x, t.y, r.f, true); } else w.setFert(t.x, t.y, f + 1, false);
      this.message(tr('撒了一把草木灰，地力 ' + (r ? r.f : f + 1) + '。', 'You scatter a handful of plant ash: fertility ' + (r ? r.f : f + 1) + '.')); SFX.write(); this.fx.push({ type: 'float', x: t.x, y: t.y, text: tr('肥 +1', 'fertility +1'), color: G.INK.ash, t: 0, dur: 1 }); return true;
    }
    cropLabel(x, y) {   // 提示列：稻苗（自種，約 12 日熟，地力 3，雀啄過一口）／野生的黍秀
      const w = this.world, ch = w.get(x, y), d = DB[ch], kind = w.cropKind(x, y), r = w.crops.get(U.key(x, y)); if (!d || !d.crop || !kind) return ch;
      if (EN.on) {   // v0.9.82：rice seedlings (sown, ripe in about 12 days, fertility 3) / wild millet in ear
        const st = d.crop === 1 ? ' seedlings' : d.crop === 2 ? ' in ear' : d.crop === 4 ? ' gleanings' : ' (ripe)';
        let e = (r ? '' : 'wild ') + tn(kind) + st;
        const lostE = r ? (r.pk ? ', sparrows pecked ' + EN.pl(r.pk, 'time') : '') + (r.ms ? ', mice stole ' + EN.pl(r.ms, 'handful') : '') : '';
        if (r && d.crop <= 2) e += ' (ripe in about ' + EN.pl(w.cropDaysLeft(r), 'day') + lostE + ')';
        else if (!r && d.crop <= 2) e += ' (ripens around ' + this.termName(G.CROPS[kind].wild[2]) + ')';
        else if (r && d.crop === 3) { const left = Math.max(0, Math.ceil(G.CROP_HOLD - (w.time - (r.rt || w.time)) / DAY)); e += ' (sheds its grain unless reaped within ' + EN.pl(left, 'day') + lostE + ')'; }
        return e;
      }
      const stage = d.crop === 1 ? '苗' : d.crop === 2 ? '秀' : d.crop === 4 ? '遺穗' : '（熟了）';
      let s = (r ? '' : '野生的') + kind + stage;
      const lost = r ? (r.pk ? '，雀啄過 ' + r.pk + ' 口' : '') + (r.ms ? '，鼠偷過 ' + r.ms + ' 把' : '') : '';
      if (r && d.crop <= 2) s += '（約 ' + w.cropDaysLeft(r) + ' 日熟' + lost + '）';
      else if (!r && d.crop <= 2) s += '（' + this.termName(G.CROPS[kind].wild[2]) + '前後熟）';
      else if (r && d.crop === 3) { const left = Math.max(0, Math.ceil(G.CROP_HOLD - (w.time - (r.rt || w.time)) / DAY)); s += '（' + left + ' 日內不收就落穗' + lost + '）'; }
      return s;
    }
    reapAt(t, silent) {
      const w = this.world, p = this.player, ch = w.get(t.x, t.y), d = DB[ch], kind = w.cropKind(t.x, t.y), r = w.crops.get(U.key(t.x, t.y));
      if (!kind) return;
      if (d.crop <= 2) {
        if (this.heldTool() !== '鋤') { if (!silent) this.message(tr(this.cropLabel(t.x, t.y) + '：還沒熟。拿著鋤按 E 可以拔掉。', EN.cap(this.cropLabel(t.x, t.y)) + ': not ripe yet. Hold a hoe and press E to pull it up.')); return; }
        const pull = () => { w.endCrop(t.x, t.y, 0); w.set(t.x, t.y, '田'); this.wearTool(); this.message(tr('拔掉了' + kind + ch + '。', 'You pull up the ' + tn(kind) + (ch === '苗' ? ' seedlings' : ' in ear') + '.')); SFX.write(); };
        if (r && !this.takeOk) { this.askTake(t, ch, () => this.confirmed(pull), tr('拔掉自己種的' + kind + ch + '？種子不會回來。', 'Pull up the ' + tn(kind) + (ch === '苗' ? ' seedlings' : ' in ear') + ' you planted? The seed won’t come back.'), [tr('拔掉？', 'Pull it up?'), tr('拔', 'Pull'), tr('不拔', 'Leave it')]); return; }
        pull(); return;
      }
      if (p.sta < 1) { if (!silent) this.message(tr('力有未逮，且歇一歇。', 'Your strength falls short; rest a while.')); return; }
      this.action = { type: 'gather', reap: true, x: t.x, y: t.y, ch, t: 0, dur: d.crop === 4 ? 0.6 : 1.2 };
    }
    finishReap(a) {
      const w = this.world, p = this.player, kind = w.cropKind(a.x, a.y), r = w.crops.get(U.key(a.x, a.y)); this.action = null; if (!kind) return;
      const C = G.CROPS[kind], glean = a.ch === '穗';
      const n = glean ? 1 : r ? Math.max(1, 2 + (r.f >= 3 ? 1 : 0) + (r.f >= 4 ? 1 : 0) - (r.pk || 0) - (r.ms || 0)) : 2, straw = glean ? 0 : 1;   // 雀啄、鼠偷（v0.9.19）各少一把
      w.endCrop(a.x, a.y, r ? C.cost : 0); w.set(a.x, a.y, '田'); if (r) this.ach('HARVEST');
      const at1 = this.giveNear(kind, n), at2 = straw ? this.giveNear('草', straw) : null, at = at1 || at2;
      p.sta = Math.max(0, p.sta - this.workDrain()); this.stats.gathered++; this.addCourage(1);
      const fNow = w.fertOf(a.x, a.y);
      this.message(tr((glean ? '拾了一把遺穗：' : '收了') + '「' + kind + '」×' + n + (straw ? '、草 ×' + straw : '') + (r && (r.pk || r.ms) ? '（' + [r.pk ? '雀啄去 ' + r.pk + ' 把' : '', r.ms ? '鼠偷去 ' + r.ms + ' 把' : ''].filter(Boolean).join('、') + '）' : '') + (r ? (C.cost > 0 ? '。地力 −' + C.cost + '，剩 ' + fNow : C.cost < 0 ? '。菽肥田，地力 +1，現在 ' + fNow : '') : '') + (!r && !glean ? '。野生的收了，這格就是一塊空田' : '') + '。' + (at ? '囊滿了，用小囊包著擱在' + at.where + '。' : ''), (glean ? 'You glean a handful of fallen ears: ' : 'You reap ') + tn(kind) + ' ×' + n + (straw ? ', grass ×' + straw : '') + (r && (r.pk || r.ms) ? ' (' + [r.pk ? 'sparrows took ' + r.pk : '', r.ms ? 'mice stole ' + r.ms : ''].filter(Boolean).join(', ') + ')' : '') + (r ? (C.cost > 0 ? '. Fertility −' + C.cost + ', ' + fNow + ' left' : C.cost < 0 ? '. Beans enrich the soil: fertility +1, now ' + fNow : '') : '') + (!r && !glean ? '. That was a wild crop; this tile is now an empty field' : '') + '.' + (at ? ' Your bag is full; the rest is left in a small bag ' + tn(at.where) + '.' : '')));
      this.fx.push({ type: 'float', x: a.x, y: a.y, text: tr('+' + kind + '×' + n, '+' + tn(kind) + ' ×' + n), color: G.INK.gold, t: 0, dur: 1 }); SFX.absorb();
      if (!p.warned.reap) { p.warned.reap = true; this.toast(tr('收成', 'Harvest'), tr('五穀是糧也是種：選中面向田按 F 下種（看節氣），或帶著釜甑在灶上煮、蒸成菜，一頓之內各有一樣小增益（麥力、黍心、稷飽、稻氣、菽暖）。生嚼只有一點飽。', 'The five grains are food and seed alike: select some, face a field and press F to sow (mind the solar term), or with a pot and steamer cook them into dishes on a stove. Each dish gives a small boost for one meal (wheat: stamina; broomcorn millet: dread; foxtail millet: food; rice: breathing; beans: warmth). Chewed raw they barely fill you.')); }
      if (this.keys.has('KeyE') || this.keys.has('Space')) this.pressGather(true);
    }
    cropNews(type, x, y, r) {   // 世界那邊換日時說一聲：凍死的照日數一回、落穗與雀啄只在附近說
      const p = this.player, near = U.cheb(x, y, p.x, p.y) <= 14;
      if (type === 'peck') { if (near) this.fx.push({ type: 'float', x, y, text: '雀', color: G.INK.brown, t: 0, dur: 1.4 }); return; }
      if (type === 'locust') { this.toast(tr('蝗', 'Locusts'), tr((r.sp ? '那一帶的雀打得太兇，少了吃蟲的——' : '') + '天邊黃了一片：一群蝗明日半夜落到你的田上（方圓八格，「' + (this.world.crops.get(U.key(x, y)) || { c: '田' }).c + '」那一帶）。田邊點燈、生火、燒旺灶，燈火六格內的田保得住——《詩·小雅·大田》：「田祖有神，秉畀炎火。」', (r.sp ? 'Too many sparrows were shot around there, and fewer are left to eat the insects — ' : '') + 'the horizon turns yellow: a swarm of locusts will come down on your fields at midnight tomorrow (within 8 tiles, around the ' + tn((this.world.crops.get(U.key(x, y)) || { c: '田' }).c) + '). Light lamps, make fires or stoke a stove by the fields: fields within 6 tiles of a lamp or fire will be spared. 「田祖有神，秉畀炎火。」 — “The Ancestor of the Fields is divine: he seizes the pests and casts them into the blazing fire.” (Book of Songs, “Great Fields”)'), 12000); SFX.fail(); return; }   // v0.9.19
      if (type === 'locustLand') { const near2 = U.cheb(x, y, this.player.x, this.player.y) <= 30; if (r.sp && r.eaten) this.ach('LOCUST'); this.message(tr((r.eaten ? '蝗群落下，' + r.eaten + ' 格田吃得只剩稈子' + (r.saved ? '；燈火邊的 ' + r.saved + ' 格保住了' : '') + '。' : r.saved ? '蝗群落下，撲進燈火裡燒死了一地，' + r.saved + ' 格田都保住了。' : '蝗群落下，四下沒有你種的田，又飛走了。') + (r.sp && r.eaten ? '這一帶的雀打得太兇了。' : ''), (r.eaten ? 'The locusts come down: ' + EN.pl(r.eaten, 'tile') + ' of field eaten to the stalks' + (r.saved ? '; ' + r.saved + ' by the lamps and fires were spared' : '') + '.' : r.saved ? 'The locusts come down, dive into the lamps and fires and burn in heaps; every field is spared (' + EN.pl(r.saved, 'tile') + ').' : 'The locusts come down, find no fields of yours around, and fly off again.') + (r.sp && r.eaten ? ' Too many sparrows were shot around here.' : ''))); if (!r.eaten && r.saved) this.addCourage(3); if (near2) this.fx.push({ type: 'float', x, y, text: r.eaten ? '蝗' : '焚', color: r.eaten ? G.INK.brown : G.INK.red, t: 0, dur: 1.6 }); return; }
      if (type === 'mouse') { if (near) this.fx.push({ type: 'float', x, y, text: '鼠', color: G.INK.brown, t: 0, dur: 1.4 }); if (near && !(this.player.tut || {}).mouse) { (this.player.tut = this.player.tut || {}).mouse = 1; this.toast(tr('田鼠', 'Field mice'), tr('田鼠夜裡來偷穗，籬擋不住、稻草人也不怕。林竹間有狸，手持魚按 F 投一條，帶到田邊牠就留下來守著。', 'Field mice come at night to steal the ears; fences don’t stop them and scarecrows don’t scare them. Wildcats live among the trees and bamboo: hold a fish and press F to toss one, lead it to your fields, and it will stay to guard them.')); } return; }   // v0.9.19
      if (type === 'frost') { const d = this.day(); this.frostN = this.frostDay === d ? (this.frostN || 0) + 1 : 1; this.frostDay = d; this.message(tr('霜降了：田裡還沒熟的苗、秀凍死了 ' + this.frostN + ' 格（麥不怕）。', 'Frost’s Descent: ' + EN.pl(this.frostN, 'tile') + ' of unripe seedlings and heading crops froze to death (wheat doesn’t mind).')); return; }
      if (type === 'shed' && near) this.message(tr('「' + r.c + '」熟過了頭，穗落在田裡，只拾得回一把。', 'The ' + tn(r.c) + ' went past ripe and dropped its ears in the field; only a handful can be gleaned.'));
    }
    livePeck(e, x, y) { if (this.world.peckAt(x, y) && U.cheb(x, y, this.player.x, this.player.y) <= 14) this.fx.push({ type: 'float', x, y: y - 0.3, text: '啄', color: G.INK.brown, t: 0, dur: 1.2 }); }   // 雀落在田上啄了一口（v0.9.21）
    wolfFeast(wolf, deer) {   // 霜降頭三天：狼追上了鹿，擺在地上（v0.9.21）——留一塊肉在那裡
      const w = this.world, at = this.nearestTile(deer.x, deer.y, (x, y) => { const d = w.info(x, y), ch = w.get(x, y); return d.walk > 0 && d.kind !== 'object' && d.kind !== 'place' && d.kind !== 'water' && DB[w.raw(x, y)].kind !== 'water' && w.raw(x, y) !== '灘' && !d.crop && ch !== '田' && !w.cropKind(x, y) && !w.stele(x, y) && !this.ents.at(x, y); }, 4);   // v0.9.21 自查：不擺在田上（鹿常在田裡被追上）、不擺在灘上
      if (at) { const k = U.key(at[0], at[1]), list = w.get(at[0], at[1]) === '囊' ? (w.bags.get(k) || []) : []; const m = list.find(s => s.n === '肉' && s.dur === undefined); if (m) m.c++; else list.push({ n: '肉', c: 1 }); w.set(at[0], at[1], '囊'); w.bags.set(k, list); }
      if (U.cheb(deer.x, deer.y, this.player.x, this.player.y) <= 14) { this.fx.push({ type: 'float', x: deer.x, y: deer.y - 0.3, text: '祭', color: G.INK.red, t: 0, dur: 1.6 }); this.message(tr('狼把鹿擺在地上（豺乃祭獸）。' + (at ? '那裡留了一塊肉。' : ''), 'A wolf lays a deer out on the ground (jackals lay out their prey).' + (at ? ' A piece of meat is left there.' : ''))); }
    }
    // ---------- 獸的預警與陷阱（v0.9.24 使用者定）----------
    sparrowDown(e) {   // 打死一隻雀（v0.9.22 不掉東西；v0.9.25 記下來：田邊一年內打死的過了三隻，小暑到處暑蝗多、專落那一帶）
      const p = this.player, w = this.world, S = World.SPARROW; this.ents.remove(e); this.stats.kills++; this.addCourage(1, 'other');
      w.sparrowKill(e.x, e.y); const field = w.cropNear(e.x, e.y, S.r), b = w.locustBoost(), n = b.n, k = b.k;   // 倍數照實際擲蝗那一套：自種的田四周一年內打死幾隻（v0.9.29 自查：原本照雀四周算，兩個數會不一樣）
      if (!field || b.over <= 0) { this.message(tr('雀落了下來，不動了。', 'The sparrow falls and lies still.')); return; }
      if (!(p.tut || {}).sparrowLocust) { (p.tut = p.tut || {}).sparrowLocust = 1; this.toast(tr('雀打得太兇', 'Too many sparrows shot'), tr('這一帶一年裡打死了 ' + n + ' 隻雀。雀也吃蟲，少了雀，小暑到處暑蝗來得多（現在 ×' + U.r4(k) + '），蝗群也專落這一帶的田。田邊打死的雀過了 ' + S.free + ' 隻才算，每多一隻多四分之一、最多 ' + S.max + ' 倍，一年後就忘了。趕雀用稻草人，或打中嚇走就好。', 'You have killed ' + EN.pl(n, 'sparrow') + ' around here this year. Sparrows eat insects too; with fewer of them, more locusts come between Minor Heat and End of Heat (now ×' + U.r4(k) + '), and the swarms home in on the fields here. Only sparrows killed by your fields past the first ' + S.free + ' count; each one after that adds a quarter, up to ×' + S.max + ', and after a year it’s forgotten. To keep sparrows off, use a scarecrow, or just hit them to scare them away.'), 12000); }
      else this.message(tr('雀落了下來，不動了。這一帶一年裡打死了 ' + n + ' 隻雀，蝗 ×' + U.r4(k) + '。', 'The sparrow falls and lies still. ' + EN.pl(n, 'sparrow') + ' killed around here this year; locusts ×' + U.r4(k) + '.'));
    }
    pounceMiss(e) {   // 預警時人換了一格：這一撲撲空
      const p = this.player; if (U.cheb(e.x, e.y, p.x, p.y) > 12) return;
      this.fx.push({ type: 'float', x: e.x, y: e.y - 0.3, text: tr('撲空', 'missed'), color: G.INK.black, t: 0, dur: 0.8 });
      if (!(p.tut || {}).pounce) { (p.tut = p.tut || {}).pounce = 1; this.toast(tr('撲了個空', 'A missed pounce'), tr('「' + this.beastName(e) + '」撲過來之前，字會一縮、發紅——看到就往旁邊跨一步，這一撲就撲空。', 'Just before the ' + tn(this.beastName(e)) + ' pounces, its glyph shrinks and turns red — when you see that, step aside and the pounce will miss.'), 8000); }
      else this.message(tr('「' + this.beastName(e) + '」撲了個空。', 'The ' + tn(this.beastName(e)) + ' pounces and misses.'));
    }
    trapSprung(e) {   // 踩塌了穽，掉進阱裡
      const p = this.player;
      if (U.cheb(e.x, e.y, p.x, p.y) <= 16) {
        this.fx.push({ type: 'float', x: e.x, y: e.y - 0.3, text: '陷', color: G.INK.red, t: 0, dur: 1.0 });
        this.message(tr('「' + this.beastName(e) + '」踩塌了草，掉進阱裡：困八息、命 −10。阱露出來了，再蓋一把草才能再用。', 'The ' + tn(this.beastName(e)) + ' breaks through the grass and falls into the pit trap: stuck for 8 seconds, life −10. The pit is exposed now; cover it with grass again to reuse it.')); SFX.ram && SFX.ram();
      }
      if (e.hp <= 0) this.kill(e);
    }
    digTrap(t) {      // 選中阱按 F：拿鋤挖坑、插上竹籤
      const p = this.player, w = this.world, ch = w.get(t.x, t.y);
      if (!p.tools.some(s => (ITEMS[s.n] || {}).tool === '鋤')) { this.message(tr('挖阱要有鋤：具欄裡帶一把。', 'Digging a pit trap takes a hoe: carry one in your tool slots.')); SFX.fail(); return; }
      if (TRAP_GROUND.indexOf(ch) < 0 || w.cropKind(t.x, t.y)) { this.message(tr('阱挖在土、草、花、沙或空田上。', 'Pit traps go in earth, grass, flowers, sand or an empty field.')); SFX.fail(); return; }
      if (this.ents.at(t.x, t.y)) { this.message(tr('那裡有東西站著，挖不了。', 'Something is standing there; you can’t dig.')); SFX.fail(); return; }
      if (p.sta < TRAP_STA) { this.message(tr('力有未逮，且歇一歇。', 'Your strength falls short; rest a while.')); return; }
      p.sta = Math.max(0, p.sta - TRAP_STA); w.set(t.x, t.y, '阱'); this.removeItem('阱', 1); this.buildBag(); SFX.write();
      this.fx.push({ type: 'write', x: t.x, y: t.y, ch: '阱', color: DB['阱'].ink, t: 0, dur: 0.35 });
      this.message(tr('拿鋤挖了個坑，插上竹籤。選中草面向它按 F 蓋上，獸就看不出來。', 'You dig a pit with the hoe and set bamboo stakes in it. Select grass, face it and press F to cover it so beasts can’t tell.'));
    }
    coverTrap(t) {    // 選中草面向阱按 F：蓋上，成了穽
      this.world.set(t.x, t.y, '穽'); this.removeItem('草', 1); this.buildBag(); SFX.write();
      this.fx.push({ type: 'write', x: t.x, y: t.y, ch: '穽', color: DB['穽'].ink, t: 0, dur: 0.35 });
      this.message(tr('蓋上草，看不出是個阱了。鹿、野豬、狼、豹踩上去會掉下去；虎、野牛太大，掉不進去。你自己走過沒事。', 'Covered with grass, it no longer looks like a trap. Deer, wild boar, wolves and leopards that step on it fall in; tigers and wild oxen are too big. You can walk over it safely.'));
    }
    cropEaten(e, x, y) {   // 鹿、野豬、野牛走進田裡啃了苗（v0.9.18）
      const w = this.world, p = this.player, ch = w.get(x, y), kind = w.cropKind(x, y); if (!kind) return;
      w.endCrop(x, y, 0); w.set(x, y, '田');
      if (U.cheb(x, y, p.x, p.y) <= 14 && (this.world.time - (this.grazeSaid || -99)) > 20) { this.grazeSaid = this.world.time; this.message(tr(this.beastName(e) + '把田裡的' + kind + ch + '啃了。圍上籬（開口放一扇扉），獸就進不來。', 'The ' + tn(this.beastName(e)) + ' ate the ' + tn(kind) + ({ '苗': ' seedlings', '秀': ' in ear', '穗': ' gleanings' }[ch] || '') + ' in your field. Put up a fence (with a wicker gate for the opening) and beasts can’t get in.')); }
    }
    // ---------- 一頓（v0.9.17）：烤過的奇魚，一次只有一頓的小增益，吃了新的換掉舊的 ----------
    mealOn(k) { const m = this.player.meal; return !!m && this.world.time < m.until && (!k || m.k === k); }
    mealCut() { const m = this.player.meal; return (m && m.cut) || G.MEAL_CUT; }   // 這一頓少幾成：新穀 0.7、平常 0.75、陳穀 0.85（v0.9.19）
    mealK(k) { return this.mealOn(k) ? this.mealCut() : 1; }

    // ---------- 垂釣（v0.9.17 使用者定）：撒網只撈淺水的魚，垂釣釣中層與深海的魚 ----------
    heldRod() { const s = this.held(), it = s && ITEMS[s.n]; return it && it.rod ? s : null; }
    fishLayer(x, y) {   // 這一格是哪一層：deep 深海（淼、離陸地與沙洲至少十八格，v0.9.18）、mid 中層（湖、川、離岸兩格以外的海與不夠遠的淼）、shallow 淺水（近岸的海、池、湯、漲潮的灘）；不是水回 ''
      const w = this.world, d = DB[w.get(x, y)]; if (!d || d.kind !== 'water') return '';
      const raw = w.raw(x, y);
      if (raw === '淼') return w.deepSea(x, y) ? 'deep' : 'mid';
      if (raw === '湖' || raw === '川') return 'mid';
      if (raw !== '水') return 'shallow';
      for (let dy = -ROD_SHORE; dy <= ROD_SHORE; dy++) for (let dx = -ROD_SHORE; dx <= ROD_SHORE; dx++) { const r = DB[w.base(x + dx, y + dy)]; if (r && r.kind !== 'water') return 'shallow'; }   // 照原本的岸算：搭在水上的棧不算岸，站在棧頭拋得到離岸的海
      return 'mid';
    }
    rodTarget() {   // 浮子落在哪：面前（斜著也行）往外數，第二格是水就落第二格，不然第一格；不落在自己的船上、地標上
      const p = this.player, w = this.world, fx = Math.sign(p.fx || 0), fy = Math.sign(p.fy || 0); if (!fx && !fy) return null;
      const ok = [];
      for (let k = 1; k <= ROD_REACH && ok.length < 2; k++) {
        const x = p.x + fx * k, y = p.y + fy * k;
        if (p.sailing && this.onDeck(x, y)) continue;
        const L = this.fishLayer(x, y); if (!L || w.placeAt(x, y)) break;
        ok.push({ x, y, L });
      }
      return ok.length ? ok[ok.length - 1] : null;
    }
    biteWait() {   // 等多久上鉤：晨昏快四成，下雨快一成五
      const t = this.dayT(), tw = Math.abs(t - this.dawnT()) < 0.04 || Math.abs(t - this.duskT()) < 0.04, wx = this.wxHere();
      return U.r4((ROD_WAIT[0] + U.trueRand() * (ROD_WAIT[1] - ROD_WAIT[0])) * (tw ? 0.6 : 1) * (wx === 'rain' || wx === 'thunder' ? 0.85 : 1) * (this.lureOn() ? 0.5 : 1));   // v0.9.66 《流水》快一倍
    }
    fishPool(x, y, L) {   // 這一格這時候會上鉤的魚與份量
      const raw = this.world.raw(x, y), fresh = !!(DB[raw] && DB[raw].fresh), night = this.isNight(), k = CAL.term(this.day() - 1).k, summer = k >= 6 && k <= 11, z = G.zoneAt(x, y, this.seed), out = [];
      for (const f of G.FISH) {
        if (f.layer !== L || (f.fresh && !fresh) || (f.sea && fresh) || (f.summer && !summer) || (f.night && !night)) continue;
        const wgt = f.zone ? (z && z.id === f.zone ? f.zw : 0) : f.w; if (wgt > 0) out.push([f, wgt]);
      }
      return out;
    }
    rollFish(x, y, L) { if (L === 'deep' && this.player.redeemed && this.northSea(x, y) && (!this.player.kun || this.player.kun.st === 'dry') && U.trueRand() < (this.kunP === undefined ? KUN_P : this.kunP)) return KUN_FISH;   // 北冥的深海偶爾是鯤（v0.9.21，一次只一粒；乾了還釣得到，放回去、吃了、化了就沒了；v0.9.22 使用者定：還了願才釣得到）
      if (L === 'deep' && U.trueRand() < DEEP_PLAIN) return PLAIN_FISH; const pool = this.fishPool(x, y, L); let r = U.trueRand() * pool.reduce((a, q) => a + q[1], 0); for (const [f, wgt] of pool) { if (r < wgt) return f; r -= wgt; } return pool.length ? pool[pool.length - 1][0] : null; }   // 深海七成五上鉤的是淺水的魚（v0.9.18 使用者定）
    castLine(s) {
      const p = this.player, it = ITEMS[s.n], t = this.rodTarget();
      if (!t) { this.message(tr('要站在水邊、面向水，浮子才拋得出去（落在面前一兩格的水上）。', 'Stand at the water’s edge, facing the water, to cast the float (it lands on the water a tile or two ahead).')); this.fx.push({ type: 'fail', x: p.x + Math.sign(p.fx || 0), y: p.y + Math.sign(p.fy || 0), t: 0, dur: 0.6 }); return; }
      if (t.L === 'shallow') { this.message(tr('近岸的淺水是撒網的地方；竿要拋到中層（湖、川、離岸兩格以外的海）或深海（離陸地、沙洲十八格以外的淼）。', 'The shallows near shore are for nets; cast a rod into the middle waters (lakes, rivers, or sea more than 2 tiles from shore) or the deep sea (deep water more than 18 tiles from land or sandbars).')); this.fx.push({ type: 'fail', x: t.x, y: t.y, t: 0, dur: 0.6 }); return; }
      if (t.L === 'deep' && it.rod < 2) { this.message(tr('釣竿線短鉤小，深海（離陸地、沙洲十八格以外的淼）的魚咬不住——要「大鉤」（鐵一、竹三、麻六）。', 'A fishing rod’s line is short and its hook small: fish of the deep sea (deep water more than 18 tiles from land or sandbars) won’t stay on. You need a great hook (1 iron, 3 bamboo, 6 hemp).')); this.fx.push({ type: 'fail', x: t.x, y: t.y, t: 0, dur: 0.6 }); SFX.fail(); return; }
      if (!this.fishPool(t.x, t.y, t.L).length) { this.message(tr('這片水這時候沒什麼魚。湖、川裡多奇魚，海上離岸的地方有大魚，深海要大鉤。', 'There aren’t many fish in this water just now. Lakes and rivers hold strange fish, the sea away from shore has great fish, and the deep sea needs a great hook.')); return; }
      let rod = s;
      if (s.dur === undefined && s.c > 1) {   // 一疊新竿：拆一根出來記耐久（同撒網）
        if (this.bagUsed() >= this.slots()) { this.message(tr('囊滿了，拆不出一根竿來。', 'Your bag is full; there’s no room to take one rod out.')); SFX.fail(); return; }
        s.c--; rod = { n: s.n, c: 1, dur: it.rodLife }; p.bag.push(rod); p.sel = p.bag.indexOf(rod); this.barSig = '';
      } else if (s.dur === undefined) s.dur = it.rodLife;
      const wx = this.wxHere();
      this.fishing = { x: t.x, y: t.y, L: t.L, rod, px: p.x, py: p.y, phase: 'wait', t: this.biteWait(), ten: 0, pull: 0, idle: 0, done: 0, need: 1, fish: null, at: 0 };
      this.fx.push({ type: 'write', x: t.x, y: t.y, ch: '浮', color: G.INK.water, t: 0, dur: 0.4 });
      this.message(tr('拋竿入' + LAYER_NAME[t.L] + '……等浮子沉下去再按 F；早按就是收竿，走開也收。' + (wx === 'thunder' || wx === 'dry' ? '雷雨天拿竿，小心招雷！' : ''), 'You cast into the ' + LAYER_EN[t.L] + '… wait for the float to sink, then press F. Pressing early reels in; so does walking away.' + (wx === 'thunder' || wx === 'dry' ? ' Holding a rod in a thunderstorm can draw lightning!' : '')));
      SFX.write();
    }
    rodPress() {   // 拋了竿以後按 F：等的時候是收竿，浮子沉著是提竿，上了鉤是收一下
      const f = this.fishing, p = this.player; if (!f) return;
      if (f.phase === 'wait') { this.fishing = null; this.message(tr('收了竿。', 'You reel in.')); return; }
      if (f.phase === 'bite') {
        if (f.fish.reels <= 1) { this.landFish(); return; }
        f.phase = 'hook'; f.need = f.fish.reels; f.done = 0; f.ten = 0.15; f.idle = 0; f.pull = ROD_PULL[0] + U.trueRand() * (ROD_PULL[1] - ROD_PULL[0]);
        this.message(tr('上鉤了，是條沉的！一下一下收（F，每下力 −' + ROD_STA + '），別收太急，線會斷。', 'Hooked, and it’s a heavy one! Reel it in a pull at a time (F, stamina −' + ROD_STA + ' each); don’t rush, or the line will snap.')); SFX.ram && SFX.ram(); return;
      }
      if (f.phase === 'hook') {
        if (p.sta < ROD_STA) { this.message(tr('力不夠，收不動了。', 'Not enough stamina to reel.')); SFX.fail(); return; }
        p.sta = Math.max(0, p.sta - ROD_STA); f.done++; f.idle = 0; f.ten = U.r4(f.ten + ROD_PRESS);
        if (f.ten >= 1) { this.lineSnap(); return; }
        if (f.done >= f.need) { this.landFish(); return; }
        this.message(tr('收了一下（' + f.done + '／' + f.need + '）。' + (f.ten > 0.6 ? '線繃得很緊，緩一緩。' : ''), 'You reel in a little (' + f.done + '/' + f.need + ').' + (f.ten > 0.6 ? ' The line is very taut; ease off.' : '')));
        SFX.write();
      }
    }
    rodWear(rod, n) { if (this.test) return false; rod.dur = Math.max(0, (rod.dur === undefined ? ITEMS[rod.n].rodLife : rod.dur) - n); if (rod.dur > 0) return false; const i = this.player.bag.indexOf(rod); if (i >= 0) { if (rod.c > 1) { rod.c--; delete rod.dur; } else this.player.bag.splice(i, 1); } this.barSig = ''; this.buildBag(); return true; }
    lineSnap() {
      const f = this.fishing; this.fishing = null;
      const broke = this.rodWear(f.rod, ROD_BREAK);
      this.message(tr('收得太急，線繃斷了，' + f.fish.n + '跑了。' + (broke ? '「' + f.rod.n + '」也斷了。' : '竿耐 −' + ROD_BREAK + '，還剩 ' + f.rod.dur + '。'), 'You reeled too hard and the line snapped; the ' + tn(f.fish.n) + ' got away.' + (broke ? ' The ' + tn(f.rod.n) + ' broke too.' : ' Rod durability −' + ROD_BREAK + ', ' + f.rod.dur + ' left.'))); SFX.fail();
      this.fx.push({ type: 'write', x: f.x, y: f.y, ch: '斷', color: G.INK.red || '#b4392a', t: 0, dur: 0.8 });
    }
    landFish() {
      const f = this.fishing, p = this.player, fish = f.fish; this.fishing = null;
      if (!this.canAdd(fish.n, 1)) { this.message(tr('囊滿了，' + fish.n + '又滑回水裡。先騰一格再釣。', 'Your bag is full; the ' + tn(fish.n) + ' slips back into the water. Make room before you fish again.')); SFX.fail(); return; }
      this.ach('ANGLE');
      if (fish === KUN_FISH) { this.addItem('鯤', 1); this.rodWear(f.rod, 1); p.kun = { st: 'bag', at: this.day() }; p.fishLog = p.fishLog || {}; p.fishLog['鯤'] = 1; this.fx.push({ type: 'float', x: f.x, y: f.y, text: '鯤', color: G.INK.water, t: 0, dur: 1.6 });
        this.toast(tr('鯤', tn('鯤')), tr('鉤上什麼也沒有——湊近了看，掛著一粒小得看不清的魚子。《爾雅·釋魚》：「鯤，魚子。」<br>離了水兩日就乾了。放進有水的缸裡養著，或選中它面向北冥的深海按 F 放回去。', 'Nothing on the hook — look closer, and there’s a single fish egg so small you can hardly see it. 「鯤，魚子。」 — “Kun: fish roe.” (Erya, “Explaining Fish”)<br>Out of water it dries up in two days. Keep it in a vat with water in it, or select it, face the deep sea of the Northern Darkness and press F to let it go.'), 12000); SFX.learn(); this.buildBag(); return; }   // 鯤（v0.9.21）
      this.addItem(fish.n, 1); const broke = this.rodWear(f.rod, 1);
      if (!broke && p.bag.indexOf(f.rod) >= 0) { p.sel = p.bag.indexOf(f.rod); this.barSig = ''; }   // 魚進了囊，手上還是那根竿
      p.fishLog = p.fishLog || {}; const first = !p.fishLog[fish.n]; if (fish !== PLAIN_FISH) p.fishLog[fish.n] = (p.fishLog[fish.n] || 0) + 1;   // 魚譜只記奇魚與大魚
      this.addCourage(fish === PLAIN_FISH ? 1 : f.L === 'deep' ? 5 : 3);
      if (p.san < 100) p.san = Math.min(100, U.r4(p.san + this.sanUp(ROD_SAN)));   // 閒遊：釣起一條愜意 +1
      this.fx.push({ type: 'float', x: f.x, y: f.y, text: tr(fish.n + ' +1', tn(fish.n) + ' +1'), color: G.INK.water, t: 0, dur: 1.4 });
      this.message(tr('釣上一' + (fish.n === '大魚' ? '條大魚' : '尾' + fish.n) + '。' + (broke ? '「' + f.rod.n + '」用到頭，斷了。' : ''), 'You land ' + EN.a(tn(fish.n)) + '.' + (broke ? ' The ' + tn(f.rod.n) + ' is worn out and breaks.' : '')));
      if (first && fish.text) this.toast(EN.cap(tn(fish.n)), tr(fish.src + '：「' + fish.text + '」<br>可以生吃（只有飽），在灶上烤了吃，一頓之內' + (G.MEALS[(G.ITEMS['烤' + fish.n].food || {}).meal] || { text: '飽得多' }).text + '。見聞錄「魚譜」記著釣過的魚。', '「' + fish.text + '」 — ' + (({ '何羅魚': '“The Qiao River rises here and flows west into the Yellow River. In it are many Heluo fish, one head and ten bodies, with a voice like a barking dog; eating one cures boils.” (Shanhaijing, Northern Mountains)', '鰼鰼魚': '“The Xiao River rises here and flows west into the Yellow River. In it are many Xixi fish, shaped like magpies with ten wings, their scales at the tips of their feathers and a magpie’s voice; they ward off fire, and eating one keeps jaundice away.” (Shanhaijing, Northern Mountains)', '冉遺魚': '“The Wan River rises here and flows north into the Lingyang Marsh. It holds many Ranyi fish: a fish’s body, a snake’s head, six feet, eyes like a horse’s ears. Eating one keeps nightmares away, and it wards off evil.” (Shanhaijing, Western Mountains)', '鯥': '“Much water, no plants. There is a fish shaped like an ox that lives on the hills, with a snake’s tail and wings, the feathers under its flanks, and a voice like a liu ox. It is called the Lu. It dies in winter and lives again in summer; eating it keeps swellings away.” (Shanhaijing, Southern Mountains)', '赤鱬': '“The Ying River rises here and flows south into the Jiyi Marsh. In it are many Chiru, shaped like fish with human faces and voices like mandarin ducks; eating one keeps scabies away.” (Shanhaijing, Southern Mountains)', '文鰩魚': '“The Guan River rises here and flows west into the Shifting Sands. It holds many Wenyao fish, shaped like carp, with a fish’s body and a bird’s wings, grey-green markings, a white head and a red beak. They roam the Western Sea and swim to the Eastern Sea, flying by night. Their voice is like the luan bird’s and their taste sour-sweet; eating one cures madness, and when they appear the realm has a great harvest.” (Shanhaijing, Western Mountains)', '陵魚': '“The Ling fish has a human face, hands and feet, and a fish’s body; it lives in the sea.” (Shanhaijing, Within the Seas: North)' })[fish.n] || fish.src) + '<br>You can eat it raw (food only), or grill it on a stove: for one meal, ' + (({ '何羅': 'poison damage is a quarter lower', '鰼鰼': 'burn damage is a quarter lower and the desert sun doesn’t sap your stamina', '冉遺': 'dread damage and wraith drain are a quarter lower', '赤鱬': 'life comes back a quarter faster', '鯥': 'quake damage is a quarter lower', '文鰩': 'confusion and fear wear off twice as fast', '陵魚': 'you last a quarter longer in the water' })[(G.ITEMS['烤' + fish.n].food || {}).meal] || 'it fills you more') + '. The journal’s fish log records the fish you have caught.'), 11000);
      SFX.absorb(); this.buildBag();
    }
    fishTick(dt) {   // 每幀：等魚、浮子沉、上了鉤的拉扯；人走開、換了手上的東西就收竿；夜裡深海行船偶爾有文鰩魚飛上船
      const p = this.player, f = this.fishing;
      if (!f) {
        if (p.sailing && this.isNight() && this.world.deepSea(p.x, p.y)) {
          this.flyAcc = (this.flyAcc || 0) + dt;
          while (this.flyAcc >= FLY_GAP) { this.flyAcc -= FLY_GAP; if (U.trueRand() < FLY_P && this.canAdd('文鰩魚', 1)) { this.addItem('文鰩魚', 1); p.fishLog = p.fishLog || {}; p.fishLog['文鰩魚'] = (p.fishLog['文鰩魚'] || 0) + 1; this.fx.push({ type: 'float', x: p.x, y: p.y, text: tr('文鰩魚 +1', tn('文鰩魚') + ' +1'), color: G.INK.water, t: 0, dur: 1.4 }); this.message(tr('夜裡一尾文鰩魚飛上船來，落在腳邊（以夜飛）。', 'At night a Wenyao flying fish leaps aboard and lands at your feet (they fly by night).')); this.buildBag(); } }
        } else this.flyAcc = 0;
        return;
      }
      if (p.dead || p.swimming || p.x !== f.px || p.y !== f.py || this.held() !== f.rod) { this.fishing = null; if (!p.dead) this.message(tr('收了竿。', 'You reel in.')); return; }
      f.at += dt;
      if (f.phase === 'wait') {
        f.t -= dt;
        if (f.t <= 0) { f.fish = this.rollFish(f.x, f.y, f.L); if (!f.fish) { this.fishing = null; return; } f.phase = 'bite'; f.t = ROD_BITE; this.message(tr('浮子沉下去了——按 F！', 'The float sinks — press F!')); SFX.blip ? SFX.blip() : SFX.write(); }
      } else if (f.phase === 'bite') {
        f.t -= dt;
        if (f.t <= 0) { f.phase = 'wait'; f.t = this.biteWait(); f.fish = null; this.message(tr('魚吐了鉤，溜了。再等等。', 'The fish spat out the hook and got away. Wait a little longer.')); }
      } else if (f.phase === 'hook') {
        f.ten = Math.max(0, U.r4(f.ten - ROD_EASE * dt)); f.idle += dt; f.pull -= dt;
        if (f.pull <= 0) { f.pull = ROD_PULL[0] + U.trueRand() * (ROD_PULL[1] - ROD_PULL[0]); f.ten = U.r4(f.ten + ROD_TUG[0] + U.trueRand() * (ROD_TUG[1] - ROD_TUG[0])); if (f.ten >= 1) { this.lineSnap(); return; } this.message(tr(f.fish.n === '大魚' ? '魚往下扯了一把。' : f.fish.n + '往下扯了一把。', f.fish.n === '大魚' ? 'The fish gives a hard tug downward.' : 'The ' + tn(f.fish.n) + ' gives a hard tug downward.')); }
        if (f.idle >= ROD_IDLE) { this.fishing = null; this.message(tr(f.fish.n + '掙脫了鉤，跑了。上了鉤要一下一下收。', 'The ' + tn(f.fish.n) + ' threw the hook and escaped. Once a fish is hooked, reel it in a pull at a time.')); SFX.fail(); }
      }
    }
    mendNet(rec) {   // 面向放著的網（v0.5.1 前下在水上的舊網）按 F：棉麻各 1、2、4、8 加固，耐久回滿；破網固好了重新計時
      if (!rec) return;
      const w = this.world, p = this.player, max = w.netDur(rec.size), k = this.mendCost(rec), name = this.netName(rec.size);
      if (rec.dur >= max) { this.message(tr('這張' + name + '還結實（耐 ' + rec.dur + '／' + max + '），不用加固。', 'This ' + tn(name) + ' is still sound (' + rec.dur + '/' + max + '); no need to mend it.')); return; }
      if (rec.dur / max >= RENEW_AT) { this.message(tr('這張' + name + '還新（耐 ' + rec.dur + '／' + max + '），用過一半才能加固。', 'This ' + tn(name) + ' is still fairly new (' + rec.dur + '/' + max + '); it can only be mended once it’s half worn.')); SFX.fail(); return; }
      if (this.count('棉') < k || this.count('麻') < k) { this.message(tr('加固這張' + name + '要棉 ' + k + ' 麻 ' + k + '（第 ' + ((rec.rf || 0) + 1) + ' 次；囊中棉 ' + this.count('棉') + ' 麻 ' + this.count('麻') + '）。', 'Mending this ' + tn(name) + ' takes ' + k + ' cotton and ' + k + ' hemp (its ' + EN.nth((rec.rf || 0) + 1) + ' mend; you have ' + this.count('棉') + ' cotton and ' + this.count('麻') + ' hemp).')); SFX.fail(); return; }
      if (p.sta < MEND_STA) { this.message(tr('力有未逮，且歇一歇。', 'Your strength falls short; rest a while.')); SFX.fail(); return; }
      const torn = rec.dur <= 0; this.removeItem('棉', k); this.removeItem('麻', k); p.sta -= MEND_STA; rec.dur = max; rec.rf = (rec.rf || 0) + 1; if (torn) rec.t = w.time;
      this.message(tr('「' + name + '」加固了，用了棉麻各 ' + k + '，耐久回 ' + max + '；下次要各 ' + this.mendCost(rec) + '。', 'The ' + tn(name) + ' is mended with ' + k + ' each of cotton and hemp; durability is back to ' + max + '. Next time it takes ' + this.mendCost(rec) + ' each.')); SFX.fuse();
    }
    useNet(t) {
      const w = this.world, rec = w.netAt(t.x, t.y); if (!rec) return;
      const fish = w.netFish(rec, w.time), name = this.netName(rec.size), max = w.netDur(rec.size);
      if (fish > 0) {
        let take = 0; while (take < fish && this.canAdd('魚', 1)) { this.addItem('魚', 1); take++; }
        if (!take) { this.message(tr('囊已滿。', 'Your bag is full.')); return; }
        rec.fish -= take; if (rec.fish <= 0) rec.t = w.time; this.addCourage(1);
        const was = rec.dur; rec.dur = Math.max(0, rec.dur - take);   // 每取一條磨一分耐久
        const torn = was > 0 && rec.dur <= 0;
        this.message(tr('網裡得魚 ' + take + ' 條' + (rec.fish ? '，還剩 ' + rec.fish + ' 條' : '') + (torn ? '。網破了，不再進魚：面向按 F 用棉麻各 ' + this.mendCost(rec) + ' 加固。' : '（耐 ' + rec.dur + '／' + max + '）。'), 'You take ' + EN.pl(take, 'fish', 'fish') + ' from the net' + (rec.fish ? ', ' + rec.fish + ' still in it' : '') + (torn ? '. The net is torn and catches no more: face it and press F to mend it with ' + this.mendCost(rec) + ' each of cotton and hemp.' : ' (' + rec.dur + '/' + max + ').'))); if (torn) SFX.fail(); else SFX.absorb(); return;
      }
      const nx = rec.dur < max || rec.rf ? { dur: rec.dur, rf: rec.rf || 0 } : undefined;   // 用過的網帶著耐久，自成一格
      if (!this.canAdd(name, 1, nx)) { this.message(tr('囊已滿。', 'Your bag is full.')); return; }
      if (!this.takeOk) { this.askTake(t, w.get(t.x, t.y), () => this.confirmed(() => this.useNet(t))); return; }
      w.removeNet(rec); this.addItem(name, 1, nx); this.message(tr('收回了' + name + (rec.dur < max ? '（耐 ' + rec.dur + '／' + max + (rec.dur <= 0 ? '，破的，在製作欄「加固」' : '') + '）' : '') + '。', 'You take back the ' + tn(name) + (rec.dur < max ? ' (' + rec.dur + '/' + max + (rec.dur <= 0 ? ', torn; mend it in crafting' : '') + ')' : '') + '.')); SFX.absorb();
    }

    // ---------- 煉丹 ----------
    pillChance(name) { if (this.test) return 1; const p = this.player, venom = name === '毒蟾肉'; return p.pillsMade < 3 ? (venom ? 0.12 : 0.08) : (venom ? 0.02 : 0.01); }
    refinePill(t, name) {
      const p = this.player, w = this.world;
      if (!w.stoveLit(t.x, t.y)) { this.message(tr('鼎冷火熄，先添柴。', 'The cauldron is cold and the fire is out; add fuel first.')); SFX.fail(); return; }
      if (!this.spendSta(3)) return;
      const chance = this.pillChance(name); this.removeItem(name, 1);
      if (Math.random() < chance) {       // 真隨機
        p.pillsMade++; const at = this.giveNear('丹', 1); this.addCourage(3);
        this.toast(tr('煉成一顆丹', 'An elixir is refined'), tr('第 ' + p.pillsMade + ' 顆' + (at ? '（囊滿了，用小囊包著擱在' + at.where + '）' : '') + '。選中按 V 服下，命上限 ' + (p.pillsEaten < 50 ? '+3' : '+0.5') + '。' + (p.pillsMade === 3 ? '從第四顆起，成功率降為無毒肉 1%、有毒肉 2%。' : ''), 'Your ' + EN.nth(p.pillsMade) + ' elixir' + (at ? ' (bag full; left in a small bag ' + tn(at.where) + ')' : '') + '. Select it and press V to take it: max life ' + (p.pillsEaten < 50 ? '+3' : '+0.5') + '.' + (p.pillsMade === 3 ? ' From the fourth on, the chance drops to 1% with plain meat and 2% with poisonous meat.' : ''))); SFX.learn();
      } else { this.message(tr('丹沒成，一塊' + name + '化了煙（這次 ' + Math.round(chance * 100) + '%）。', 'The elixir failed; a piece of ' + tn(name) + ' went up in smoke (' + Math.round(chance * 100) + '% this time).')); SFX.fail(); }
      this.fx.push({ type: 'float', x: t.x, y: t.y, text: '丹', color: G.INK.red, t: 0, dur: 1 });
    }
    // v0.8.1 熬蜃珠：蜃殘體九塊、海水瓶三，火旺的鼎，耗力六；八成三的機會成（真隨機），不成退殘體（宗師只退八塊）、海水瓶不退
    brewPearl(t) {
      const w = this.world, shards = this.count('蜃殘體'), brine = this.count('海水瓶'), fresh = this.count('淡水瓶');
      if (!w.stoveLit(t.x, t.y)) { this.message(tr('鼎冷火熄，先添柴。', 'The cauldron is cold and the fire is out; add fuel first.')); SFX.fail(); return; }
      if (shards < PEARL_SHARDS || brine < PEARL_BRINE || fresh < PEARL_FRESH) { this.message(tr('熬一顆蜃珠要蜃殘體 ' + PEARL_SHARDS + ' 塊、海水瓶 ' + PEARL_BRINE + '、淡水瓶 ' + PEARL_FRESH + '（「熬」底下四點），囊裡殘體 ' + shards + '、海水瓶 ' + brine + '、淡水瓶 ' + fresh + '。', 'A mirage pearl takes ' + PEARL_SHARDS + ' Shen remains, ' + PEARL_BRINE + ' bottles of seawater and ' + PEARL_FRESH + ' of fresh water (the four fire-dots under <span data-han>熬</span>, “simmer”); you have ' + shards + ' remains, ' + brine + ' seawater and ' + fresh + ' fresh water.')); SFX.fail(); return; }
      if (!this.spendSta(PEARL_STA)) return;
      this.removeItem('蜃殘體', PEARL_SHARDS); this.removeItem('海水瓶', PEARL_BRINE); this.removeItem('淡水瓶', PEARL_FRESH);
      const jars = PEARL_BRINE + PEARL_FRESH;
      if (this.test || U.trueRand() < PEARL_P) {
        const at = this.stashItem('蜃珠', 1), jt = this.giveNear('玻璃瓶', jars); this.addCourage(3);
        this.toast(tr('熬成一顆蜃珠', 'A mirage pearl is simmered'), tr(jars + ' 個空瓶退回來了' + (jt ? '（囊滿了，用小囊包著擱在' + jt.where + '）' : '') + '。' + (at ? '囊滿了，蜃珠用小囊包著擱在' + at.where + '。' : '') + (this.player.azure ? '青龍已經教過你了，這顆留著。' : '帶去東海，青龍兩格內按 E 求教。'), EN.pl(jars, 'empty bottle') + ' come back' + (jt ? ' (bag full; left in a small bag ' + tn(jt.where) + ')' : '') + '.' + (at ? ' Your bag is full; the mirage pearl is left in a small bag ' + tn(at.where) + '.' : '') + (this.player.azure ? ' The Azure Dragon has already taught you; keep this one.' : ' Take it to the East Sea and, within two tiles of the Azure Dragon, press E to learn from it.'))); SFX.learn();
      } else {
        const back = this.diff.key === 'hard' ? PEARL_SHARDS - 1 : PEARL_SHARDS; this.stashItem('蜃殘體', back);
        this.message(tr('鼎裡一聲爆響，珠沒熬成（' + Math.round(PEARL_P * 100) + '%）：' + jars + ' 個瓶子都炸碎了，殘體退回 ' + back + ' 塊' + (back < PEARL_SHARDS ? '（宗師熬壞一塊）' : '') + '。', 'A bang in the cauldron: the pearl failed (' + Math.round(PEARL_P * 100) + '%). All ' + jars + ' bottles shattered, and ' + back + ' Shen remains come back' + (back < PEARL_SHARDS ? ' (on Grandmaster one is ruined)' : '') + '.')); SFX.fail();
        this.renderer.shake = 0.4;
      }
      this.fx.push({ type: 'float', x: t.x, y: t.y, text: '珠', color: G.INK.azure, t: 0, dur: 1 }); this.buildBag();
    }
    // 信物（v0.8.5 虎符、v0.8.6 朱羽）：殘體九塊加料（TOKENS），火旺的鼎，耗力六；八成三的機會成（真隨機），不成料燒掉、殘體退回（宗師只退八塊）
    tokenNeeds(shard) { const k = TOKENS[shard]; if (EN.on) return (k.verb === '鑄' ? 'cast a ' : 'refine a ') + tn(k.out) + ' (remains ' + this.count(shard) + '/' + PEARL_SHARDS + Object.keys(k.need).map(n => ', ' + tn(n) + ' ' + this.count(n) + '/' + k.need[n]).join('') + ', ' + Math.round(PEARL_P * 100) + '%)'; return k.verb + k.out + '（殘體 ' + this.count(shard) + '/' + PEARL_SHARDS + Object.keys(k.need).map(n => '、' + n + ' ' + this.count(n) + '/' + k.need[n]).join('') + '，' + Math.round(PEARL_P * 100) + '%）'; }
    castToken(t, shard) {
      const k = TOKENS[shard], w = this.world, have = this.count(shard), names = Object.keys(k.need);
      if (!w.stoveLit(t.x, t.y)) { this.message(tr('鼎冷火熄，先添柴。', 'The cauldron is cold and the fire is out; add fuel first.')); SFX.fail(); return; }
      if (have < PEARL_SHARDS || names.some(n => this.count(n) < k.need[n])) { this.message(tr(k.verb + '一' + k.unit + k.out + '要' + shard + ' ' + PEARL_SHARDS + ' 塊、' + names.map(n => n + ' ' + k.need[n]).join('、') + '，囊裡殘體 ' + have + names.map(n => '、' + n + ' ' + this.count(n)).join('') + '。', 'To ' + (k.verb === '鑄' ? 'cast' : 'refine') + ' ' + EN.a(tn(k.out)) + ' you need ' + PEARL_SHARDS + ' ' + tn(shard) + ', ' + names.map(n => k.need[n] + ' ' + tn(n)).join(', ') + '; you have ' + have + ' remains' + names.map(n => ', ' + this.count(n) + ' ' + tn(n)).join('') + '.')); SFX.fail(); return; }
      if (!this.spendSta(TALLY_STA)) return;
      this.removeItem(shard, PEARL_SHARDS); for (const n of names) this.removeItem(n, k.need[n]);
      if (this.test || U.trueRand() < PEARL_P) {
        const at = this.stashItem(k.out, 1); this.addCourage(3);
        this.toast(tr(k.verb + '成一' + k.unit + k.out, 'You ' + (k.verb === '鑄' ? 'cast' : 'refine') + ' ' + EN.a(tn(k.out))), tr(k.look + (at ? '囊滿了，' + k.out + '用小囊包著擱在' + at.where + '。' : '') + (this.player[k.learned] ? k.god + '已經教過你了，這' + k.unit + '留著。' : '帶去' + k.place + '，' + k.god + '兩格內按 E 求教。'), ({ '虎符': 'A crouching tiger.', '朱羽': 'A vermilion feather, warm to the touch.' }[k.out] || k.look) + (at ? ' Your bag is full; the ' + tn(k.out) + ' is left in a small bag ' + tn(at.where) + '.' : '') + (this.player[k.learned] ? ' ' + EN.cap(tn(k.god)) + ' has already taught you; keep this one.' : ' Take it to ' + ({ '虎嶺': 'Tiger Ridge', '丹穴': 'the Cinnabar Cave' }[k.place] || tn(k.place)) + ' and, within two tiles of ' + tn(k.god) + ', press E to learn from it.'))); SFX.learn();
      } else {
        const back = this.diff.key === 'hard' ? PEARL_SHARDS - 1 : PEARL_SHARDS; this.stashItem(shard, back);
        this.message(tr(k.fail + '（' + Math.round(PEARL_P * 100) + '%）：' + k.lost + '，殘體退回 ' + back + ' 塊' + (back < PEARL_SHARDS ? '（宗師' + k.hard + '一塊）' : '') + '。', ({ '虎符': 'The molten iron in the cauldron spilled over; the tally failed', '朱羽': 'A ball of fire leapt from the cauldron; the plume failed' }[k.out] || k.fail) + ' (' + Math.round(PEARL_P * 100) + '%): ' + ({ '虎符': 'the iron and tungsten steel all melted away', '朱羽': 'the ' + tn('精煤') + ' and sealed flame all burned away' }[k.out] || k.lost) + ', and ' + back + ' remains come back' + (back < PEARL_SHARDS ? ' (on Grandmaster one is ruined)' : '') + '.')); SFX.fail();
        this.renderer.shake = 0.4;
      }
      this.fx.push({ type: 'float', x: t.x, y: t.y, text: k.mark, color: G.INK.gold, t: 0, dur: 1 }); this.buildBag();
    }
    eatPill() {
      const p = this.player; p.pillsEaten++;
      const n = p.pillsEaten, before = p.hpMax;
      p.hpMax = U.r4(100 + 3 * Math.min(n, 50) + 0.5 * Math.max(0, n - 50));   // 前五十顆每顆 +3，之後每顆 +0.5（v0.6.2 起不取整）
      const gain = p.hpMax - before; p.hp = Math.min(p.hpMax, p.hp + Math.max(0, gain));
      this.toast(tr('服下第 ' + n + ' 顆丹', 'You take your ' + EN.nth(n) + ' elixir'), tr('命上限 +', 'Max life +') + this.shown('hpmax', gain) + tr('，現在 ' + fmt(p.hpMax) + '。' + (n === 50 ? '從第五十一顆起每顆 +0.5。' : ''), ', now ' + fmt(p.hpMax) + '.' + (n === 50 ? ' From the 51st on, each gives +0.5.' : ''))); SFX.learn(); this.hudSig = '';
    }

    // ---------- 吃（V） ----------
    useItem() {
      const p = this.player, s = this.held(); if (!s || !this.canAct()) return;
      const it = G.item(s.n), f = it.food, tl = ITEMS[s.n] || {};
      if (tl.slot) { this.wearItem(p.sel); return; }
      if (s.n === '丹') { this.removeItem('丹', 1); this.eatPill(); return; }
      if (s.n === '琴') { this.startQin(s); return; }   // 撫琴（v0.9.66）
      if (s.n === '鯤') { this.removeItem('鯤', 1); p.kun = { st: 'ate', day: this.day() }; this.message(tr('一口就沒了，什麼味道也沒嘗出來。', 'Gone in one bite; you didn’t taste a thing.')); this.buildBag(); return; }   // v0.9.21
      if (ITEMS[s.n] && ITEMS[s.n].ward) {
        if (p.sailing && p.ship) this.mountSkull(p.ship, s.n, s);
        else this.message(tr('首骨要放在船頭：在船上選中按 V，或面向停著的船按 F。', 'Skulls go on a prow: select one aboard and press V, or face a moored boat and press F.'));
        return;
      }
      if (s.n === '木板' && p.sailing && p.ship) { this.repairShip(p.ship); return; }
      if (s.n === '扇') {
        let best = null, bd = 1e9;
        for (const f of this.world.fogs.values()) for (const k of f.cells) { const [x, y] = U.unkey(k), d = U.cheb(x, y, p.x, p.y); if (d <= FAN_REACH && d < bd) { bd = d; best = f; } }
        if (best) this.blowFog(best); else this.message(tr('三格內沒有霧障。扇子留著，走進霧障時會問你要不要用。', 'No fog bank within 3 tiles. Keep the fan; when you walk into a fog bank, you’ll be asked whether to use it.'));
        return;
      }
      if (s.n === '龜甲') {
        this.removeItem('龜甲', 1);
        if (Math.random() < 0.25) { p.noGhostUntil = Math.max(p.noGhostUntil || 0, this.world.time) + TURTLE_PEACE_DAYS * DAY; this.toast(tr('龜卜：吉', 'Turtle oracle: auspicious'), tr('裂紋成「安」字。五日內魄不來。', 'The cracks form the character <span data-han>安</span>, “peace”. No wraiths for 5 days.')); SFX.learn(); }
        else { this.toast(tr('龜卜：不吉', 'Turtle oracle: inauspicious'), tr('甲裂無象，白費了一片龜甲。', 'The shell cracks without a sign; a turtle shell wasted.')); SFX.fail(); }
        return;
      }
      if (s.n === '錦囊') {
        if (p.pouches >= MAX_POUCHES) { this.message(tr('已經用了八個錦囊，囊再大也背不動了。', 'You’ve already used eight brocade pouches; you couldn’t carry a bigger bag.')); SFX.fail(); return; }
        this.removeItem('錦囊', 1); p.pouches++; this.barSig = ''; this.buildBag();
        this.toast(tr('錦囊用了', 'Brocade pouch used'), tr('囊多了兩格、具欄多了一格：現在 ' + this.slots() + ' 格與 ' + this.toolSlots() + ' 格。最多八個。', 'Two more bag slots and one more tool slot: now ' + this.slots() + ' and ' + this.toolSlots() + '. Eight pouches at most.')); SFX.learn(); return;
      }
      if (s.n === '蠟燭') {
        const hat = this.anyHat();
        if (hat && hat.fuel < HAT_FUEL) { this.removeItem('蠟燭', 1); hat.fuel = HAT_FUEL; this.barSig = ''; this.buildBag(); this.message(tr('燈帽續上一根蠟燭：五百息。', 'You fit a fresh candle into the lamp hat: 500 seconds.')); SFX.write(); return; }
        this.message(tr(hat ? '燈帽裡的蠟燭還是滿的。' : '蠟燭拿在手上就亮；有燈帽時按 V 可以續進去。', hat ? 'The candle in your lamp hat is still full.' : 'A candle gives light while you hold it; with a lamp hat, press V to fit it in.')); return;
      }
      if (s.n === '海水瓶') { this.message(tr('海水鹹，喝不得。放在旺的灶上蒸餾。', 'Seawater is salty; you can’t drink it. Distil it on a blazing stove.')); return; }
      if (!f) { this.message(tr(tl.tool && tl.dur ? '「' + s.n + '」是工具，按 F 移進具欄。' : tl.tool || tl.kind === 'wear' ? '「' + s.n + '」在囊中即生效。' : '「' + s.n + '」不能吃，按 F 放到地上。', tl.tool && tl.dur ? 'That’s a tool: press F to move the ' + tn(s.n) + ' to your tool slots.' : tl.tool || tl.kind === 'wear' ? 'Works from your bag: just keep the ' + tn(s.n) + ' with you.' : 'Not edible: press F to put the ' + tn(s.n) + ' on the ground.')); return; }
      if (p.chokeT > 0) { this.message(tr('喉頭被鎖住了（窒），咽不下東西。', 'Your throat is locked (choke); you can’t swallow anything.')); SFX.fail(); return; }   // v0.8.25
      if (f.meal && (p.mealN || 0) >= MEAL_FU_CAP && this.fuAlive() && this.mealArm !== s.n) { this.mealArm = s.n; this.message(tr('這是第 ' + ((p.mealN || 0) + 1) + ' 頓增益：「服了？服了！」只容十五頓，吃下去就沒了。真要吃，再按一次 V。', 'This would be your ' + EN.nth((p.mealN || 0) + 1) + ' meal buff: “Convinced? Convinced!” allows only 15, and eating this loses it. If you really mean to, press V again.')); SFX.fail(); return; }   // v0.9.19
      this.mealArm = null;
      if (f.bottle && s.c > 1 && !this.canAdd('玻璃瓶', 1)) { this.message(tr('囊滿了，喝完的空瓶沒處放。先騰一格。', 'Your bag is full; there’s nowhere to put the empty bottle. Make room first.')); SFX.fail(); return; }
      const ate = s.n === '果' ? this.takeFruit(1) : null;
      if (ate) { } else if (s.q) { s.c--; if (s.c <= 0) { p.bag.splice(p.bag.indexOf(s), 1); if (p.sel >= p.bag.length) p.sel = Math.max(0, p.bag.length - 1); } this.barSig = ''; } else this.removeItem(s.n, 1);   // 新穀陳穀做的菜（v0.9.19）：吃手上這一疊
      const age = ate && ate.length ? this.day() - ate[0] : 0;
      if (f.bottle) this.addItem('玻璃瓶', 1);
      if (f.knock) { this.knockOut(f); return; }
      const parts = [];
      if (f.eat) { p.food = Math.min(100, p.food + f.eat); parts.push(tr('飽 +' + f.eat, 'food +' + f.eat)); }
      if (f.hurt) { p.hp = Math.max(1, p.hp - f.hurt); p.hurtT = 3; parts.push(tr('生冷傷身 −' + f.hurt, 'raw and cold, it hurts: life −' + f.hurt)); }
      if (f.heal) { p.hp = Math.min(p.hpMax, p.hp + f.heal); parts.push(tr('命 +' + f.heal, 'life +' + f.heal)); }
      if (f.warm) { p.warm = Math.min(100, p.warm + f.warm); parts.push(tr('暖 +' + f.warm, 'warmth +' + f.warm)); }   // 黍酒（v0.9.19）
      if (s.n.charAt(0) === '烤') { p.heatT = Math.min(HEAT_CAP, (p.heatT || 0) + HEAT_PER_MEAL); parts.push(tr('熱氣 ' + Math.round(p.heatT) + ' 息' + (p.heatT >= HEAT_CAP ? '（滿）' : ''), 'inner heat ' + EN.pl(Math.round(p.heatT), 'second') + '' + (p.heatT >= HEAT_CAP ? ' (full)' : ''))); }   // 烤的東西下肚：九十息內凍不傷命，最多一百五十
      if (f.cure && p.poisonT > 0) { p.poisonT = 0; p.poisonPer = 0; p.poisonBy = null; parts.push(tr('毒解了', 'poison cured')); }
      if (f.san) { const g0 = this.sanUp(f.san); p.san = Math.min(100, p.san + g0); parts.push(tr('愜意 +', 'ease +') + this.shown('san', g0)); }
      if (f.poison) { this.poison(f.poison[0], f.poison[1]); parts.push(tr('中毒', 'poisoned')); }
      if (f.calm && (p.confuseT > 0 || p.fearT > 0)) { p.confuseT = 0; p.fearT = 0; parts.push(tr('亂、懼都好了', 'confusion and fear gone')); }   // 烤文鰩魚：食之已狂（v0.9.17）
      if (f.tea) { const yu = this.yu(); yu.teaUntil = U.r4(this.world.time + G.TEA_T * DAY); parts.push(tr('清神四分之一日：不寐的罰少一倍、不打盹，力回快一成', 'clear-headed for a quarter day: the sleeplessness penalty is one step lighter, no dozing, stamina returns 10% faster')); p.dozeAt = 0; this.hudSig = ''; }   // 茶湯（v0.9.66）
      if (f.fest && this.festNow() === f.fest && this.festFoodOk(f.fest)) { const g1 = this.sanUp(G.FEST_FOOD_SAN); p.san = Math.min(100, p.san + g1); parts.push(tr(G.FESTS[f.fest].name + '吃' + s.n + '，愜意另 +', 'eating ' + tn(s.n) + ' at the ' + tn(G.FESTS[f.fest].name) + ': an extra ease +') + this.shown('san', g1)); }   // 節令的吃食（v0.9.66）
      if (f.meal) { const fu0 = this.fuAlive(); p.mealN = (p.mealN || 0) + 1; if (fu0) parts.push(tr('增益第 ' + p.mealN + ' 頓（服了？服了！只容十五頓）', 'meal buff no. ' + p.mealN + ' (“Convinced? Convinced!” allows only 15)'));
        const old = this.mealOn() ? p.meal.k : '', now = this.world.time, he = !!G.MEALS[f.meal].grain && p.sideAt !== undefined && now - p.sideAt <= G.HARMONY_T * DAY;   // 調和（v0.9.18）：一時辰內先吃了肉魚果
        const cut = s.q === 'new' ? CUT_NEW : s.q === 'old' ? CUT_OLD : undefined;
        p.meal = { k: f.meal, until: U.r4(now + G.FISH_MEAL_T * DAY * (he ? G.HARMONY_K : 1)), at: U.r4(now), he: he ? 1 : undefined, cut };
        parts.push(tr('這一頓：' + (cut ? G.MEALS[f.meal].text.replace('四分之一', cut === CUT_NEW ? '三成' : '一成五') + (cut === CUT_NEW ? '（新穀）' : '（陳穀）') : G.MEALS[f.meal].text) + (old && old !== f.meal ? '（換掉了' + G.MEALS[old].dish + '那一頓）' : '') + (he ? '；配著先前吃的，調和，這一頓長一半' : ''), 'this meal: ' + tf(G.MEALS[f.meal], 'text') + (cut ? (cut === CUT_NEW ? ' — 30% instead of a quarter (new grain)' : ' — 15% instead of a quarter (aged grain)') : '') + (old && old !== f.meal ? ' (replacing your ' + tn(G.MEALS[old].dish) + ' meal)' : '') + (he ? '; paired with what you ate before, in harmony: this meal lasts half again as long' : ''))); }   // 一次只有一頓（v0.9.17）
      if (f.side) { const m = p.meal, now = this.world.time; p.sideAt = U.r4(now);
        if (this.mealOn() && G.MEALS[m.k].grain && !m.he && now - (m.at || 0) <= G.HARMONY_T * DAY) { m.until = U.r4(m.until + G.FISH_MEAL_T * DAY * (G.HARMONY_K - 1)); m.he = 1; this.ach('HARMONY'); parts.push(tr('飯稻羹魚，調和：' + G.MEALS[m.k].dish + '那一頓長一半', 'rice and fish, in harmony: your ' + tn(G.MEALS[m.k].dish) + ' meal lasts half again as long')); } }
      SFX.absorb();
      this.message(tr('吃了「' + s.n + '」' + (age >= 1 ? '（最陳的那顆，放了 ' + age + ' 夜）' : '') + '，' + parts.join('，') + '。', 'You ate ' + tn(s.n) + (age >= 1 ? ' (the oldest one, kept ' + EN.pl(age, 'night') + ')' : '') + (parts.length ? ': ' + parts.join('; ') : '') + '.'));
    }
    knockOut(f) {
      const p = this.player;
      p.knock = f.knock; this.action = null; this.keys.clear(); p.wakeFx = f;
      $('knock').classList.remove('hidden');
      this.toast(tr('醉了', 'Drunk'), tr('天旋地轉，你昏了過去。六十息後才醒，周圍照常。', 'The world spins and you pass out. You won’t wake for 60 seconds; the world goes on around you.'));
    }
    wake() {
      const p = this.player, f = p.wakeFx || {};
      $('knock').classList.add('hidden');
      if (f.eat) p.food = Math.min(100, p.food + f.eat);
      if (f.san) p.san = Math.min(100, p.san + this.sanUp(f.san));
      if (f.sta) p.sta = Math.max(0, p.sta + f.sta);
      this.toast(tr('醒了', 'Awake'), tr('飽 +2，愜意 +1，力 −5。', 'Food +2, ease +1, stamina −5.'));
    }

    // ---------- 製作（C） ----------
    toggleCraft() {
      const el = $('craft'); el.classList.toggle('hidden'); this.keys.clear();
      if (!el.classList.contains('hidden')) this.buildCraft();
    }
    canCraft(r) { if (r.crush) return !!this.stoneToCrush(); const need = this.needOf(r); for (const n in need) if (this.count(n) < need[n]) return false; return true; }
    regrindCost(s) { return Math.min(REGRIND_CAP, Math.pow(2, (s && s.rg) || 0)); }   // 1、2、4、8、8……
    needOf(r) { if (r.regrind) { const s = this.activeTool(); return this.fixCost(s) || { '石子': this.regrindCost(s) }; } if (r.mend) { const k = this.mendCost(this.heldNet()); return { '棉': k, '麻': k }; } return r.need; }   // 重磨的料看手上那把磨過幾次；加固看手裡那張網固過幾次
    mendCost(x) { return Math.min(REGRIND_CAP, Math.pow(2, (x && x.rf) || 0)); }   // 加固漁網：棉麻各 1、2、4、8、8……（x 是網的記錄或囊裡那疊）
    heldNet() { const s = this.held(); const it = s && ITEMS[s.n]; return it && it.tile && DB[it.tile] && DB[it.tile].net ? s : null; }   // 手裡選中的那張網
    netName(size) { return size === 1 ? '漁網' : size === 2 ? '中漁網' : '大漁網'; }
    takeHeld(s) { const p = this.player, bag = p.bag; if (s.inf) return; if (s.c > 1) s.c--; else { const i = bag.indexOf(s); if (i >= 0) bag.splice(i, 1); } if (p.sel >= bag.length) p.sel = Math.max(0, bag.length - 1); this.barSig = ''; }   // 用掉手裡那疊的一個（帶耐久的那疊只有一個）
    // 製作欄照配方表的順序一條一條列（v0.6.10 使用者定：拿掉 v0.6 的衍生樹，不再分上下層）；數字鍵 1–9 也照這個順序
    visibleRecipes() { return this.craftCat === '全部' ? G.RECIPES.slice() : G.RECIPES.filter(r => r.cat === this.craftCat); }
    buildCraft() {
      const p = this.player, list = $('craft-list'); list.innerHTML = '';
      $('craft-sta').textContent = Math.floor(p.sta) + '/' + p.staMax + tr(' · 膽氣第 ' + (this.test ? '∞' : this.level()) + ' 重', ' · courage tier ' + (this.test ? '∞' : this.level()));
      const cats = $('craft-cats'); cats.innerHTML = '';
      for (const c of G.CRAFT_CATS) {
        const b = document.createElement('button'); b.className = c === this.craftCat ? 'on' : '';
        const n = c === '全部' ? G.RECIPES.length : G.RECIPES.filter(r => r.cat === c).length;
        b.innerHTML = tr(c, (G.CRAFT_CATS_EN || [])[G.CRAFT_CATS.indexOf(c)]) + '<small>' + n + '</small>';
        b.addEventListener('click', (ev) => { ev.stopPropagation(); this.craftCat = c; this.buildCraft(); });
        cats.appendChild(b);
      }
      if (p.sailing && p.ship) {   // v0.8.19 使用者定：在船上按 C，最上面一列是修這艘船
        const sh = p.ship, f = SHIP_FIX[sh.kind] || SHIP_FIX['孤帆'], need = this.shipFixCost(sh), to = this.shipFixTo(sh), max = this.shipMax(sh), ok = need && this.hasAll(need) && sh.hp < to;
        const row = document.createElement('div'); row.className = 'recipe shipfix' + (ok ? '' : ' cant');
        row.innerHTML = '<span class="head"><span class="num" data-han>船</span><b>' + tr('修' + sh.kind, 'Repair the ' + tn(sh.kind)) + '</b></span><span class="needs">' + (need ? Object.keys(need).map(n => '<span class="' + (this.count(n) >= need[n] ? 'ok' : 'lack') + '">' + tn(n) + ' ' + num(this.count(n)) + '/' + need[n] + '</span>').join(' ') : '<span class="lack">' + tr('修滿 ' + f.cost.length + ' 次了', 'all ' + f.cost.length + ' repairs used') + '</span>') + '</span><span class="sta">' + tr('命 ', 'Hull ') + Math.round(sh.hp) + '/' + Math.round(max) + '</span><span class="note">' + tr('第 ' + Math.min(f.cost.length, (sh.repairs || 0) + 1) + '/' + f.cost.length + ' 次，修回 ' + Math.round(to) + '（命上限的 ' + Math.round(to / max * 100) + '%）', 'repair ' + Math.min(f.cost.length, (sh.repairs || 0) + 1) + '/' + f.cost.length + ', back to ' + Math.round(to) + ' (' + Math.round(to / max * 100) + '% of max hull)') + '</span><button data-shipfix="1"' + (need ? '' : ' disabled') + '>' + tr('修', 'Fix') + '</button>';
        list.appendChild(row);
      }
      if (this.craftCat === '神兵') this.godsOwned().forEach((s, gi) => {   // v0.8.22：神兵那一類的最上面，一件神兵一列「修」
        const max = ITEMS[s.n].dur, left = s.dur === undefined ? max : s.dur, need = this.fixCost(s), fresh = !this.canRenew(s), ok = !fresh && this.hasAll(need) && p.sta >= 16 && p.food >= 20;
        const row = document.createElement('div'); row.className = 'recipe godfix' + (ok ? '' : ' cant');
        row.innerHTML = '<span class="head"><span class="num"' + (EN.on ? '>' : ' data-han>修') + '</span><b>' + tr('修' + s.n, 'Repair ' + tn(s.n)) + '</b></span><span class="needs">' + Object.keys(need).map(n => '<span class="' + (this.count(n) >= need[n] ? 'ok' : 'lack') + '">' + tn(n) + ' ' + num(this.count(n)) + '/' + need[n] + '</span>').join(' ') + '</span><span class="sta">' + tr('力 16<br>飽 20', 'Stam 16<br>Food 20') + '</span><span class="note">' + tr('耐久 ' + Math.ceil(left) + '／' + max + '；這一把第 ' + ((s.rg || 0) + 1) + ' 次修（料是鎢鋼的兩倍）', 'durability ' + Math.ceil(left) + '/' + max + '; repair no. ' + ((s.rg || 0) + 1) + ' for this one (twice the materials of tungsten steel)') + (fresh ? '<br><i class="fresh">' + tr('還剩 ' + Math.round(this.leftFrac(s) * 100) + '%，用過一半才能修', Math.round(this.leftFrac(s) * 100) + '% left; it must be half worn before you can repair it') + '</i>' : '') + '</span><button data-godfix="' + gi + '"' + (fresh ? ' disabled title="' + tr('用過一半才能修', 'Must be half worn before repair') + '"' : '') + '>' + tr('修', 'Fix') + '</button>';
        list.appendChild(row);
      });
      this.visibleRecipes().forEach((r, i) => {
        const locked = (r.level && this.level() < r.level) || this.demoShip(r);   // v0.9.38：試玩造不了船
        const row = document.createElement('div'); row.className = 'recipe' + (r.choose ? ' choose' : '') + (this.canCraft(r) && p.sta >= r.sta && !locked ? '' : ' cant');
        const need = this.needOf(r);
        const crush = r.crush ? this.stoneToCrush() : null;
        const needs = r.crush ? (crush ? '<span class="ok">' + tr((crush.from === 'tools' ? '手上' : '囊裡') + '的「' + crush.s.n + '」', 'the ' + tn(crush.s.n) + (crush.from === 'tools' ? ' in hand' : ' in your bag')) + '</span>' : '<span class="lack">' + tr('要有一把石器', 'You need a stone tool') + '</span>')
          : Object.keys(need).map(n => '<span class="' + (this.count(n) >= need[n] ? 'ok' : 'lack') + '">' + tn(n) + ' ' + num(this.count(n)) + '/' + need[n] + '</span>').join(' ');
        const owned = r.out && ITEMS[r.out] && ITEMS[r.out].slot && this.ownedPiece(r.out);
        const better = r.out && !owned ? this.betterPiece(r.out) : null;   // 已經有同一格更強的衣甲（v0.7.1）
        const fixing = r.regrind ? this.activeTool() : r.mend ? this.heldNet() : owned || null;   // 這一列要翻新、修、加固的是哪一件
        const fresh = fixing && (r.regrind || r.mend || owned) && !this.canRenew(fixing) && !(r.mend && fixing.dur === undefined);   // 還新：用過一半才能翻新（v0.7.1）
        if (fresh) row.classList.add('cant');
        const godHeld = GODS.indexOf(r.out) >= 0 && !!this.godWhere(r.out);   // v0.8.27：神兵一樣一把
        if (godHeld) row.classList.add('cant');
        const spent = r.id === 'pouch' && this.pouchFull(), allUsed = spent && p.pouches >= MAX_POUCHES;   // 錦囊：已用的加囊裡的湊滿八個就不給造（八個都用了標「已用完」，否則標「已夠八個」）
        if (spent) row.classList.add('cant');
        const title = tr((r.out ? r.out + (r.n > 1 ? ' ×' + r.n : '') : (r.title || (r.regrind ? '重磨' : r.mend ? '加固' : r.crush ? '研磨石器 → 石子 ×' + CRUSH_PEBBLES : r.restring ? '琴換絲弦' : '磨礪'))) + (owned ? ' <i class="dim">已有' + (fresh ? '・還新' : '') + '</i>' : '') + (better ? ' <i class="better">已有更好的「' + better.n + '」！</i>' : '') + (spent ? ' <i class="dim">' + (allUsed ? '已用完' : '已夠八個') + '</i>' : '') + (godHeld ? ' <i class="dim">已有一把（' + this.godWhere(r.out) + '）</i>' : ''), (r.out ? '<span data-han>' + r.out + '</span>' + (r.n > 1 ? ' ×' + r.n : '') : (r.title ? ({ '鍛鋼具': 'Forge steel tools', '鍛鎢鋼具': 'Forge tungsten-steel tools' })[r.title] || r.title : r.restring ? 'Restring the qin' : r.regrind ? 'Regrind' : r.mend ? 'Reinforce net' : r.crush ? 'Grind a stone tool → pebbles ×' + CRUSH_PEBBLES : 'Shape stone tools')) + (owned ? ' <i class="dim">owned' + (fresh ? ' · still new' : '') + '</i>' : '') + (better ? ' <i class="better">You already have a better ' + tn(better.n) + '!</i>' : '') + (spent ? ' <i class="dim">' + (allUsed ? 'all used' : 'eight already') + '</i>' : '') + (godHeld ? ' <i class="dim">you already have one (' + ({ '具欄裡': 'in your tool slots', '囊裡': 'in your bag', '櫃裡': 'in a chest', '荷包裡': 'in a purse', '地上的囊裡': 'in a small bag on the ground' })[this.godWhere(r.out)] + ')</i>' : ''));
        let btns = '';
        if (r.choose) btns = r.choose.map(c => '<button data-r="' + r.id + '" data-c="' + c + '">' + tr(c, '<span data-han>' + c + '</span> ' + tn(c)) + '</button>').join('');
        else btns = godHeld ? '<button data-r="' + r.id + '" disabled>' + tr('已有', 'Owned') + '</button>' : '<button data-r="' + r.id + '"' + (spent || fresh ? ' disabled' : '') + (fresh ? ' title="' + tr('還剩 ' + Math.round(this.leftFrac(fixing) * 100) + '%，用過一半才能' + (r.mend ? '加固' : r.regrind ? '磨' : '翻新'), Math.round(this.leftFrac(fixing) * 100) + '% left; it must be half worn before you can ' + (r.mend ? 'reinforce' : r.regrind ? 'regrind' : 'renew') + ' it') + '"' : '') + '>' + tr(spent ? (allUsed ? '已用完' : '已夠') : r.regrind ? '磨' : r.mend ? '固' : r.crush ? '碎' : owned ? '翻新' : '造', spent ? (allUsed ? 'Spent' : 'Full') : r.regrind ? 'Hone' : r.mend ? 'Mend' : r.crush ? 'Crush' : owned ? 'Renew' : 'Make') + '</button>';
        row.innerHTML = '<span class="head"><span class="num">' + (i + 1) + '</span><b>' + title + '</b></span><span class="needs">' + needs + '</span><span class="sta">' + tr('力 ', 'Stam ') + r.sta + (r.food ? tr('<br>飽 ', '<br>Food ') + r.food : '') + (locked ? '<br><i>' + tr(this.demoShip(r) ? '試玩造不了船' : '需' + r.level + '重', this.demoShip(r) ? 'Demo: no boats' : 'Tier ' + r.level) + '</i>' : '') + '</span><span class="note">' + (EN.on ? (r.out ? '<strong>' + EN.cap(tn(r.out)) + '</strong> · ' : '') : '') + tf(r, 'note') + (fresh ? '<br><i class="fresh">' + tr('還剩 ' + Math.round(this.leftFrac(fixing) * 100) + '%，用過一半才能' + (r.mend ? '加固' : r.regrind ? (this.metalOf(fixing.n) ? '修' : '重磨') : '翻新'), Math.round(this.leftFrac(fixing) * 100) + '% left; it must be half worn before you can ' + (r.mend ? 'reinforce' : r.regrind ? (this.metalOf(fixing.n) ? 'repair' : 'regrind') : 'renew') + ' it') + '</i>' : '') + (r.regrind && this.activeTool() ? tr('（這把第 ' + (((this.activeTool().rg) || 0) + 1) + ' 次：' + Object.entries(this.needOf(r)).map(([k, v]) => k + ' ' + v).join('、') + '）', ' (' + EN.nth(((this.activeTool().rg) || 0) + 1) + ' time for this tool: ' + Object.entries(this.needOf(r)).map(([k, v]) => tn(k) + ' ' + v).join(', ') + ')') : '') + (r.mend && this.heldNet() ? '<br><i>' + tr('這張第 ' + ((this.heldNet().rf || 0) + 1) + ' 次：棉麻各 ' + this.mendCost(this.heldNet()) + (this.heldNet().dur === undefined ? '；還沒用過，不用固' : '，耐 ' + this.heldNet().dur + '／' + this.world.netDur(DB[ITEMS[this.heldNet().n].tile].net)), EN.nth((this.heldNet().rf || 0) + 1) + ' time for this net: ' + this.mendCost(this.heldNet()) + ' each of cotton and hemp' + (this.heldNet().dur === undefined ? '; never used, no need yet' : ', durability ' + this.heldNet().dur + '/' + this.world.netDur(DB[ITEMS[this.heldNet().n].tile].net))) + '</i>' : '') + '</span><span class="btns">' + btns + '</span>';
        list.appendChild(row);
      });
      list.querySelectorAll('button').forEach(b => b.addEventListener('click', (ev) => { ev.stopPropagation(); if (b.dataset.shipfix) { this.repairShip(this.player.ship); this.buildCraft(); return; } if (b.dataset.godfix !== undefined) { this.godFix(this.godsOwned()[+b.dataset.godfix]); return; } this.craft(b.dataset.r, b.dataset.c); }));
    }
    craft(id, choice) {
      const p = this.player, r = G.RECIPES.find(x => x.id === id); if (!r || !this.canAct()) return;
      if (p.swimming) { this.message(tr('身在水中，無從下手；先上岸。', 'You can’t make anything in the water; get ashore first.')); return; }
      if (this.demoShip(r)) { this.demoNoSea(tr('造不了船', 'you can’t build boats')); return; }   // v0.9.38
      if (r.level && this.level() < r.level) { this.message(tr('膽氣不夠：要第 ' + r.level + ' 重。', 'Not enough courage: you need tier ' + r.level + '.')); SFX.fail(); return; }
      if (r.id === 'pouch' && this.pouchFull()) { this.message(tr(p.pouches >= MAX_POUCHES ? '八個錦囊都用了，囊再大也背不動，不用再織。' : '已經用了 ' + p.pouches + ' 個、囊裡還有 ' + this.count('錦囊') + ' 個，湊滿八個了，不用再織。', p.pouches >= MAX_POUCHES ? 'All eight brocade pouches are in use; a bigger bag would be too heavy to carry. No need to weave more.' : 'You’ve used ' + p.pouches + ' and have ' + this.count('錦囊') + ' more in your bag: that makes eight. No need to weave more.')); SFX.fail(); return; }
      if (GODS.indexOf(r.out) >= 0 && this.godWhere(r.out)) { this.message(tr('「' + r.out + '」天下只此一把：前一把還在' + this.godWhere(r.out) + '，壞了或沒了才能再鑄。', 'There is only one ' + tn(r.out) + ' under heaven, and it is still ' + ({ '具欄裡': 'in your tool slots', '囊裡': 'in your bag', '櫃裡': 'in a chest', '荷包裡': 'in a purse', '地上的囊裡': 'in a small bag on the ground' }[this.godWhere(r.out)] || 'out there') + '. Only once it breaks or is lost can another be forged.')); SFX.fail(); return; }   // v0.8.27 使用者定
      if (!this.canCraft(r)) { this.message(tr(r.crush ? '手上或囊裡要有一把石器（石刀、石鎬、石鋤、石劍、石斧）才能研磨。' : '材料未備。', r.crush ? 'You need a stone tool in hand or in your bag (stone saber, pick, hoe, sword or axe) to grind.' : 'You don’t have the materials.')); SFX.fail(); return; }
      if (p.sta < r.sta) { this.message(tr('力有未逮，且歇一歇。', 'Your strength falls short; rest a while.')); SFX.fail(); return; }
      let out = r.out, n = r.n || 1;
      if (r.choose) { if (!choice) { this.message(tr('選一個方向：刀、鎬、鋤、劍、斧。', 'Choose what to make: saber, pick, hoe, sword or axe.')); return; } out = choice; }
      if (r.choose && ITEMS[out] && ITEMS[out].tung && p.food < 10) { this.message(tr('太餓了，鍛不動鎢鋼。', 'Too hungry to forge tungsten steel.')); SFX.fail(); return; }
      if (r.crush) {   // 舊石器磨回石子二（v0.6.4）
        const c = this.stoneToCrush(); if (!c) { this.message(tr('手上或囊裡要有一把石器（石刀、石鎬、石鋤、石劍、石斧）。', 'You need a stone tool in hand or in your bag (stone saber, pick, hoe, sword or axe).')); SFX.fail(); return; }
        if (c.from === 'tools') { const i = p.tools.indexOf(c.s); p.tools.splice(i, 1); p.tool = -1; } else p.bag.splice(p.bag.indexOf(c.s), 1);
        const at = this.giveNear('石子', CRUSH_PEBBLES); p.sta -= r.sta; this.barSig = ''; this.afterCraft(r);
        this.message(tr('「' + c.s.n + '」磨回了石子 ' + CRUSH_PEBBLES + '。' + (at ? '囊滿了，石子用小囊包著擱在' + at.where + '。' : '') + (c.from === 'tools' ? '空手。' : ''), 'The ' + tn(c.s.n) + ' is ground back into ' + CRUSH_PEBBLES + ' pebbles.' + (at ? ' Your bag is full; the pebbles are wrapped in a small bag and left ' + at.where + '.' : '') + (c.from === 'tools' ? ' Your hands are empty.' : ''))); SFX.fuse(); this.buildCraft(); this.buildBag(); return;
      }
      if (r.mend) {   // 加固手裡那張網：耐久回滿，棉麻各 1、2、4、8
        const s = this.heldNet(); if (!s) { this.message(tr('囊裡要選中一張漁網（放著的網面向按 F 也能固）。', 'Select a fishing net in your bag (or face a set net and press F to mend it).')); SFX.fail(); return; }
        const size = DB[ITEMS[s.n].tile].net, max = this.world.netDur(size);
        if (s.dur === undefined || s.dur >= max) { this.message(tr('這張' + s.n + '還結實（耐 ' + max + '／' + max + '），不用加固。', 'This ' + tn(s.n) + ' is still sound (' + max + '/' + max + '); no need to mend it.')); SFX.fail(); return; }
        if (!this.canRenew(s)) { this.tooNew(s, tr('加固', 'mend')); return; }
        const k = this.mendCost(s); this.removeItem('棉', k); this.removeItem('麻', k); s.dur = max; s.rf = (s.rf || 0) + 1;
        p.sta -= r.sta; this.barSig = ''; this.afterCraft(r); this.message(tr('「' + s.n + '」加固了，用了棉麻各 ' + k + '，耐久回 ' + max + '；下次要各 ' + this.mendCost(s) + '。', EN.cap(tn(s.n)) + ' mended with ' + k + ' cotton and ' + k + ' hemp; durability back to ' + max + '. Next time it takes ' + this.mendCost(s) + ' of each.')); SFX.fuse(); this.buildCraft(); this.buildBag(); return;
      }
      if (r.restring) {   // 琴換上絲弦（v0.9.66）
        const q = p.bag.find(x => x.n === '琴' && !x.silk); if (!q) { this.message(tr(p.bag.some(x => x.n === '琴') ? '囊裡的琴都已經是絲弦了。' : '囊裡要有一張琴。', p.bag.some(x => x.n === '琴') ? 'Every qin in your bag already has silk strings.' : 'You need a qin in your bag.')); SFX.fail(); return; }
        if (q.c > 1 && this.bagUsed() >= this.slots()) { this.message(tr('囊滿了：先騰一格，好把換弦的那張分出來。', 'Your bag is full: free a slot so the restrung qin can have one of its own.')); SFX.fail(); return; }   // v0.9.73：舊存檔疊著的琴，換弦只換一張
        this.removeItem('絲', r.need['絲']); if (q.c > 1) { q.c--; p.bag.push({ n: '琴', c: 1, silk: 1 }); } else q.silk = 1; p.sta -= r.sta; this.barSig = ''; this.afterCraft(r);
        this.message(tr('琴換上了柘絲的弦，聲音清亮多了：撫琴的愜意多五成。', 'The qin is restrung with silk and rings much clearer: playing now gives 50% more ease.')); SFX.fuse(); this.buildCraft(); this.buildBag(); return;
      }
      if (r.regrind) {
        const s = this.activeTool(); if (!s) { this.message(tr('具欄裡要選中一把工具（P 換）。', 'Select a tool in your tool slots (P to switch).')); SFX.fail(); return; }
        if (ITEMS[s.n].brittle) { this.message(tr('「' + s.n + '」是黑曜石磨的，鋒利但脆，磨不回來；鈍了就碎，再做一把。', 'The ' + tn(s.n) + ' is ground from obsidian: sharp but brittle, and it can’t be reground. When it dulls it shatters; make another.')); SFX.fail(); return; }
        if (!this.canRenew(s)) { this.tooNew(s, tr(this.metalOf(s.n) ? '修' : '重磨', this.metalOf(s.n) ? 'repair' : 'regrind')); return; }
        const tung = !!ITEMS[s.n].tung, god = GODS.indexOf(s.n) >= 0, extraSta = god ? (r.sta + 5) * GOD_FIX - r.sta : tung ? 5 : 0, food = god ? 10 * GOD_FIX : tung ? 10 : 0;   // 鎢鋼具重磨耗力八、飽十；神兵兩倍（力十六、飽二十）
        if (p.sta < r.sta + extraSta) { this.message(tr('力有未逮，且歇一歇（鎢鋼具要力 ' + (r.sta + extraSta) + '）。', 'Your strength falls short; rest a while (this needs stamina ' + (r.sta + extraSta) + ').')); SFX.fail(); return; }
        if (food && p.food < food) { this.message(tr(god ? '太餓了，修不動神兵。' : '太餓了，磨不動鎢鋼。', god ? 'Too hungry to repair divine arms.' : 'Too hungry to regrind tungsten steel.')); SFX.fail(); return; }
        const need = this.needOf(r); for (const n in need) this.removeItem(n, need[n]); s.rg = (s.rg || 0) + 1;   // 石具用石子；鋼具、鎢鋼具用鐵（與鎢鋼），v0.6.3
        p.sta -= r.sta + extraSta; if (food) p.food -= food; s.dur = ITEMS[s.n].dur; this.barSig = ''; this.afterCraft(r); this.message(tr('「' + s.n + '」' + (this.metalOf(s.n) ? '修好了' : '磨利了') + '，用了' + this.matText(need) + '；下次要' + this.matText(this.needOf(r)) + '。', EN.cap(tn(s.n)) + (this.metalOf(s.n) ? ' repaired' : ' sharpened') + ', using ' + this.matText(need) + '. Next time: ' + this.matText(this.needOf(r)) + '.')); SFX.fuse(); this.buildCraft(); this.buildBag(); return;
      }
      const def = ITEMS[out], owned = def && def.slot ? this.ownedPiece(out) : null;
      if (owned) {       // 同一類衣甲只留一件：再造只是翻新
        if (!this.canRenew(owned)) { this.tooNew(owned, tr('翻新', 'renew')); return; }
        for (const m in r.need) this.removeItem(m, r.need[m]);
        p.sta -= r.sta; const gain = this.afterCraft(r);
        if (def.light) owned.fuel = HAT_FUEL; else { owned.dur = this.lifeOf(owned); owned.wm = 1; }
        this.barSig = ''; this.toast(tr('「' + out + '」翻新了', EN.cap(tn(out)) + ' renewed'), tr('同一類衣甲只留一件：壽命回滿，損耗重新起算。　愜意 +', 'You keep only one of each kind of clothing or armour: its life is full again and wear starts over. Ease +') + this.shown('san', gain)); SFX.fuse();
        this.buildCraft(); this.buildBag(); return;
      }
      if (!this.canAdd(out, n)) { this.message(tr(this.isShip(out) ? '船艙滿了（最多帶 ' + HOLD_MAX + ' 艘），造好了也沒處放。' : '囊已滿。', this.isShip(out) ? 'The hold is full (it carries at most ' + HOLD_MAX + ' boats); there’s nowhere to put a new one.' : 'Your bag is full.')); SFX.fail(); return; }
      if (r.food && p.food < r.food) { this.message(tr('太餓了，砌不動（要飽 ' + r.food + '）。', 'Too hungry to build (needs food ' + r.food + ').')); SFX.fail(); return; }   // 台與階：耗力也耗飽
      for (const m in r.need) this.removeItem(m, r.need[m]);
      p.sta -= r.sta; if (r.food) p.food -= r.food; this.addItem(out, n); const gain = this.afterCraft(r);
      this.toast(tr('造了「' + out + '」' + (n > 1 ? ' ×' + n : ''), 'Made ' + tn(out) + (n > 1 ? ' ×' + n : '')), tr(G.item(out).flavor + '　愜意 +', (G.item(out).enFlavor ? G.item(out).enFlavor + ' ' : '') + 'Ease +') + this.shown('san', gain)); SFX.fuse();
      this.buildCraft(); this.buildBag();
    }
    afterCraft(r) {
      const p = this.player, now = this.world.time, e = p.craftLog[r.id], n = e && now - e.t <= 60 ? e.n + 1 : 1;
      p.craftLog[r.id] = { t: now, n };
      const gain = this.sanUp([8, 4, 2, 1][Math.min(n - 1, 3)] * this.mult());
      p.san = Math.min(100, p.san + gain); this.addCourage(r.sta); this.stats.crafted++;
      return gain;
    }

    // ---------- 不寐（v0.9.59 使用者定）：連著好幾日不睡，力回得慢、愜意一直掉、會打盹 ----------
    wakeSlow() { const p = this.player; return !!((p.fight && !p.fight.away) || p.trial); }   // 大魔王戰中（人在地界裡）、試煉中：醒著的日子只算四成
    wakeDays() { return this.player.awake || 0; }
    wakeK() { if (this.test || this.diff.noWake) return 0; const a = this.wakeDays(); const k = a < WAKE_START ? 0 : Math.min(WAKE_MAX, Math.floor(a - WAKE_START) + 1); return this.teaOn() ? Math.max(0, k - 1) : k; }   // v0.9.66：喝了茶湯少一倍
    teaOn() { const yu = this.player.yu; return !!(yu && yu.teaUntil > this.world.time); }   // 茶湯的清神（v0.9.66）   // 罰幾倍：醒滿三日一倍，每多一日加一倍，最多五倍
    wakeText(k) { return tr('力回得慢 ' + Math.round(WAKE_STA * k * 100) + '%、愜意每 ' + fmt(1 / (WAKE_SAN * k)) + ' 息多掉一點、吃飽穿暖也不回，約每 ' + Math.round(WAKE_DOZE[0] / k) + '–' + Math.round(WAKE_DOZE[1] / k) + ' 息打一次盹（' + WAKE_DOZE_T + ' 息動不了）', 'stamina recovers ' + Math.round(WAKE_STA * k * 100) + '% slower, ease drops one more point every ' + fmt(1 / (WAKE_SAN * k)) + ' seconds and won’t come back even when you are fed and warm, and you doze off about every ' + Math.round(WAKE_DOZE[0] / k) + '–' + EN.pl(Math.round(WAKE_DOZE[1] / k), 'second') + ' (unable to move for ' + EN.pl(WAKE_DOZE_T, 'second') + ')'); }
    wakeTick(dt) {
      const p = this.player; if (this.test || p.dead || this.diff.noWake) return;   // 逍遙不睡不罰，也不累計（v0.9.65）
      if (this.day() > WAKE_FREE_DAYS) p.awake = (p.awake || 0) + dt / DAY * (this.wakeSlow() ? WAKE_FIGHT : 1);   // 開局頭三日不算；v0.9.62：每幀不取四位（60 幀一幀只加 0.00005 日上下，取了就是零），存檔時才取
      if (p.dozeT > 0) p.dozeT = Math.max(0, U.r4(p.dozeT - dt));
      const k = this.wakeK(), a = this.wakeDays(), n = Math.floor(a) + 1;   // n：醒著第幾日
      if (!k) { if (a >= WAKE_WARN && !(p.warned || {}).wake) { (p.warned = p.warned || {}).wake = true; this.message(tr('醒了快三日了，今夜再不睡，明天就要倦了。', 'You’ve been awake nearly three days. Sleep tonight, or tomorrow you’ll be worn out.')); } return; }
      if (k > (p.wakeShown || 0)) {
        if (!p.wakeShown) this.toast(tr('三日未眠', 'Three sleepless days'), tr('醒著第' + CAL.cn(n) + '日了：' + this.wakeText(k) + '。每多醒一日罰一倍，最多五倍。' + '夜裡找張床睡一覺就好（方舟上也擱得下一張）。', 'Day ' + n + ' awake: ' + this.wakeText(k) + '. Each extra day awake adds another ×1, up to ×5. One night’s sleep in a bed fixes it (an ark has room for one).'), 12000);
        else this.message(tr('醒著第' + CAL.cn(n) + '日，倦意又重了一層（罰 ' + k + ' 倍）：' + this.wakeText(k) + '。', 'Day ' + n + ' awake, and the weariness deepens (penalty ×' + k + '): ' + this.wakeText(k) + '.'));
        p.wakeShown = k; this.hudSig = '';
        if (p.dozeAt) p.dozeAt = Math.min(p.dozeAt, U.r4(this.world.time + (WAKE_DOZE[0] + Math.random() * (WAKE_DOZE[1] - WAKE_DOZE[0])) / k));   // v0.9.62：罰得重了，下一個盹照新的倍數排（原本要等打過這一回才縮短）
      }
      if (!p.dozeAt) p.dozeAt = U.r4(this.world.time + (WAKE_DOZE[0] + Math.random() * (WAKE_DOZE[1] - WAKE_DOZE[0])) / k);
      if (this.world.time >= p.dozeAt && !(p.dozeT > 0) && !this.teaOn()) {   // 打盹：眼皮一沉，一息動不了；v0.9.66 喝了茶不打盹
        p.dozeT = WAKE_DOZE_T; p.dozeAt = U.r4(this.world.time + (WAKE_DOZE[0] + Math.random() * (WAKE_DOZE[1] - WAKE_DOZE[0])) / k); this.action = null; this.stopWalk();
        this.fx.push({ type: 'float', x: p.x, y: p.y, text: '盹', color: G.INK.black, t: 0, dur: 1.2 });
      }
    }
    // ---------- 蠶桑與茶（v0.9.66） ----------
    yu() { const p = this.player; if (!p.yu || typeof p.yu !== 'object') p.yu = {}; return p.yu; }   // 不推主線也好玩的那幾樣記在這裡：茶、琴、節令
    pluckAt(t, ch, silent) {   // 柘摘葉、茶採芽：春分到霜降；柘一棵一日一回、茶一叢五日一回
      const p = this.player, w = this.world, d = w.dayIdx(), term = CAL.term(d).k, tea = ch === '茶', k = U.key(t.x, t.y);
      if (term < G.PLUCK_TERMS[0] || term > G.PLUCK_TERMS[1]) { if (!silent) this.message(tr(tea ? '冬天茶樹不發芽，春分以後再來採。' : '柘樹的葉子落了，春分以後才有新葉。', tea ? 'Tea bushes don’t bud in winter; come back after the Spring Equinox.' : 'The silkthorn has shed its leaves; new ones come after the Spring Equinox.')); return; }
      const last = w.plucked.get(k), rest = tea ? G.TEA_REST : G.ZHE_REST;
      if (last !== undefined && d - last < rest) { if (!silent) this.message(tr(tea ? '這叢剛採過，' + CAL.cn(rest - (d - last)) + '日後再發新芽。' : '這棵今天摘過了，明天再來。', tea ? 'This bush was just picked; new buds in ' + EN.pl(rest - (d - last), 'day') + '.' : 'You’ve picked this tree today; come back tomorrow.')); return; }
      const out = tea ? '茶芽' : '柘葉', n = tea ? G.TEA_YIELD(term) : G.DB['柘'].yield['柘葉'];
      if (!this.canAdd(out, n)) { if (!silent) this.message(tr('囊已滿。', 'Your bag is full.')); return; }
      if (p.sta < 1) { if (!silent) this.message(tr('力有未逮，且歇一歇。', 'Your strength falls short; rest a while.')); return; }
      this.action = { type: 'gather', x: t.x, y: t.y, ch, t: 0, dur: DB[ch].time, pluck: true };
    }
    finishPluck(a) {
      const p = this.player, w = this.world, d = w.dayIdx(), term = CAL.term(d).k, tea = a.ch === '茶', out = tea ? '茶芽' : '柘葉', n = tea ? G.TEA_YIELD(term) : DB['柘'].yield['柘葉'];
      this.action = null; w.plucked.set(U.key(a.x, a.y), d); this.addItem(out, n); const got = [out + '×' + n];
      if (!tea && term >= G.WORM_TERMS[0] && term <= G.WORM_TERMS[1] && U.trueRand() < G.WORM_P) {   // 野蠶（真隨機）
        const k = G.WORM_FIND[0] + Math.floor(Math.random() * (G.WORM_FIND[1] - G.WORM_FIND[0] + 1)), at = this.giveNear('蠶', k); got.push('蠶×' + k);
        if (!this.yu().worm) { this.yu().worm = 1; this.toast(tr('葉上有野蠶', 'Wild silkworms on the leaves'), tr('拿著蠶面向屋裡的箔（竹三做）按 F 放進去，再放些柘葉；一片葉一日餵得飽四隻，吃滿二十日結繭。' + (at ? '囊滿了，蠶用小囊包著擱在' + at.where + '。' : ''), 'Hold the silkworms, face a silkworm tray indoors (made from 3 bamboo) and press F to put them in, then add silkthorn leaves. One leaf feeds 4 for a day; after 20 days of eating they spin cocoons.' + (at ? ' Your bag is full; the silkworms are wrapped in a small bag and left ' + at.where + '.' : '')), 12000); }
      }
      if (tea && !this.yu().tea) { this.yu().tea = 1; this.toast(tr('採了茶芽', 'Tea buds picked'), tr((term <= 3 ? '明前茶，一回四芽。' : term <= 5 ? '雨前的春茶，一回三芽。' : '立夏以後的茶，一回只有一芽。') + '三芽在灶上用釜炒成兩撮茶；一撮加一瓶淡水烹成茶湯，喝了清神四分之一日。', (term <= 3 ? 'Tea before Clear and Bright: four buds a picking.' : term <= 5 ? 'Spring tea before Grain Rain: three buds a picking.' : 'Tea after the Start of Summer: just one bud a picking.') + ' Roast three buds in a pot on the stove for two pinches of tea; brew one pinch with a bottle of fresh water for brewed tea, which keeps your head clear for a quarter of a day.'), 12000); }
      p.sta = Math.max(0, p.sta - this.workDrain()); this.stats.gathered++; this.addCourage(1);
      this.fx.push({ type: 'float', x: a.x, y: a.y, text: this.gotText(got), color: G.INK.black, t: 0, dur: 0.9 }); SFX.absorb(); this.buildBag();
    }
    trayRec(t) { return this.world.trays.get(U.key(t.x, t.y)) || null; }
    trayBusy(t) { const r = this.trayRec(t); return !!(r && (r.n || r.leaf || r.cocoon)); }
    trayText(t) {
      const r = this.trayRec(t) || { n: 0, leaf: 0, age: 0, cocoon: 0 }, S = G.SILK, need = r.n ? Math.ceil(r.n / S.perLeaf) : 0, inside = this.world.trayInside(t.x, t.y);
      return tr((r.n ? '蠶 ' + r.n + ' 隻，長了 ' + r.age + '／' + S.days + ' 日；一日吃柘葉 ' + need + ' 片，' : '沒有蠶；') + '箔裡有葉 ' + (r.leaf || 0) + ' 片' + (r.leaf && need ? '（夠吃 ' + Math.floor(r.leaf / need) + ' 日）' : '') + (r.cocoon ? '；繭 ' + r.cocoon + ' 個，按 E 收' : '') + (r.n && !inside ? '。箔在屋外，蠶不長——搬進有屋頂的屋裡' : '') + '。', (r.n ? EN.pl(r.n, 'silkworm') + ', grown ' + r.age + '/' + S.days + ' days, eating ' + EN.pl(need, 'silkthorn leaf', 'silkthorn leaves') + ' a day; ' : 'No silkworms; ') + (r.leaf || 0) + ' ' + ((r.leaf || 0) === 1 ? 'leaf' : 'leaves') + ' in the tray' + (r.leaf && need ? ' (enough for ' + EN.pl(Math.floor(r.leaf / need), 'day') + ')' : '') + (r.cocoon ? '; ' + EN.pl(r.cocoon, 'cocoon') + ', press E to collect' : '') + (r.n && !inside ? '. The tray is outdoors and the silkworms won’t grow — move it into a roofed house' : '') + '.');
    }
    trayPut(t, s) {   // 拿著蠶或柘葉面向箔按 F：放進去（蠶一箔十二隻；已經長了三日以上的不再添新蠶，免得同一箔大小不一）
      const w = this.world, k = U.key(t.x, t.y), S = G.SILK, r = w.trays.get(k) || { n: 0, leaf: 0, age: 0, cocoon: 0 };
      if (s.n === '蠶') {
        if (r.cocoon) { this.message(tr('箔裡還有繭，先按 E 收了。', 'There are still cocoons in the tray; press E to collect them first.')); return; }
        if (r.n && r.age > 2) { this.message(tr('這一箔的蠶已經長了 ' + r.age + ' 日，新蠶另放一箔。', 'The silkworms in this tray are already ' + EN.pl(r.age, 'day') + ' old; put new ones in another tray.')); return; }
        const room = S.cap - r.n, n = Math.min(room, this.count('蠶')); if (n <= 0) { this.message(tr('一箔最多 ' + S.cap + ' 隻，滿了。', 'A tray holds at most ' + S.cap + ' silkworms; this one is full.')); return; }
        this.removeItem('蠶', n); r.n += n;
      } else {
        const room = S.leafCap - r.leaf, n = Math.min(room, this.count('柘葉')); if (n <= 0) { this.message(tr('箔裡的柘葉夠多了（最多 ' + S.leafCap + ' 片）。', 'The tray has plenty of silkthorn leaves (at most ' + S.leafCap + ').')); return; }
        this.removeItem('柘葉', n); r.leaf += n;
      }
      w.trays.set(k, r); this.message(tr('放進箔裡：' + this.trayText(t), 'Into the tray: ' + this.trayText(t))); SFX.write(); this.buildBag();
    }
    trayGather(t) {   // 面向箔按 E：有繭收繭；有蠶說說長得怎樣；只剩葉就把葉拿回來
      const w = this.world, k = U.key(t.x, t.y), r = w.trays.get(k);
      if (r.cocoon) { const n = r.cocoon, at = this.giveNear('繭', n); r.cocoon = 0; this.message(tr('收了繭 ' + n + ' 個' + (at ? '（囊滿，擱在' + at.where + '）' : '') + '。三個繭加一瓶淡水，在灶上用釜繅成一束絲。', 'Collected ' + EN.pl(n, 'cocoon') + (at ? ' (bag full; left ' + at.where + ')' : '') + '. Reel three cocoons with a bottle of fresh water in a pot on the stove for a skein of silk.')); SFX.absorb(); this.fx.push({ type: 'float', x: t.x, y: t.y, text: tr('+繭×' + n, '+' + tn('繭') + ' ×' + n), color: G.INK.black, t: 0, dur: 0.9 }); this.buildBag(); return; }
      if (r.n) { this.message(this.trayText(t)); return; }
      if (r.leaf) { const n = r.leaf, at = this.giveNear('柘葉', n); r.leaf = 0; w.trays.delete(k); this.message(tr('箔裡的柘葉 ' + n + ' 片拿回來了' + (at ? '（囊滿，擱在' + at.where + '）' : '') + '。', 'Took ' + EN.pl(n, 'silkthorn leaf', 'silkthorn leaves') + ' back from the tray' + (at ? ' (bag full; left ' + at.where + ')' : '') + '.')); this.buildBag(); }
    }
    trayNews(type, x, y, n) {
      const where = '（' + x + ', ' + y + '）';
      if (type === 'spun') this.toast(tr('蠶結繭了', 'Silkworms have spun cocoons'), tr(where + '那一箔 ' + n + ' 隻都結了繭，面向箔按 E 收。', 'All ' + EN.pl(n, 'silkworm') + ' in the tray at (' + x + ', ' + y + ') have spun cocoons. Face the tray and press E to collect them.'), 10000);
      else if (type === 'starve') this.message(tr(where + '箔裡的柘葉吃完了，餓死了 ' + n + ' 隻蠶。', 'The tray at (' + x + ', ' + y + ') ran out of silkthorn leaves; ' + EN.pl(n, 'silkworm') + ' starved.'));
      else if (type === 'cold') this.message(tr('天冷了，' + where + '箔裡的 ' + n + ' 隻蠶凍死了。立冬到立春以前養不活。', 'The cold has come: ' + EN.pl(n, 'silkworm') + ' in the tray at (' + x + ', ' + y + ') froze to death. They can’t be raised from the Start of Winter until the Start of Spring.'));
      else if (type === 'outside' && !(this.player.warned || {}).trayOut) { (this.player.warned = this.player.warned || {}).trayOut = true; this.message(tr(where + '的箔放在屋外，蠶吃了葉卻不長。搬進有屋頂的屋裡。', 'The tray at (' + x + ', ' + y + ') is outdoors: the silkworms eat but don’t grow. Move it into a roofed house.')); }
    }
    // ---------- 琴（v0.9.66） ----------
    startQin(s) {
      const p = this.player; if (this.qin) { this.stopQin(); return; }
      if (p.swimming) { this.message(tr('在水裡撫不了琴。', 'You can’t play the qin in the water.')); return; }
      if (p.fight && !p.fight.away) { this.message(tr('仗打著，哪有閒情撫琴。', 'With a fight on, there’s no leisure for the qin.')); return; }
      this.qin = { silk: !!s.silk, notes: [], x: p.x, y: p.y, t: 0 }; this.action = null; this.stopWalk(); this.keys.clear();
      $('qinbar').classList.remove('hidden'); this.buildQinBar();
      if (!this.yu().qinTold) { this.yu().qinTold = 1; this.toast(tr('撫琴', 'Playing the qin'), tr('1 到 5 是宮商角徵羽，6 到 0 高八度。照下面的琴譜彈得出曲子，各有用處（一首一日一回）；隨手彈也愜意。V、Esc 或一走動就停。', '1 to 5 are the notes gong, shang, jue, zhi and yu; 6 to 0 are an octave higher. Follow the scores below to play tunes, each with its own use (each works once a day); idle playing brings ease too. V, Esc or a single step stops you.'), 12000); }
    }
    stopQin(why) { if (!this.qin) return; this.qin = null; $('qinbar').classList.add('hidden'); if (why) this.message(why); }
    qinKey(ev) {   // 撫琴時的按鍵：數字鍵彈、V／Esc 停；走動、取放、開面板都先停琴（回 false 讓那個鍵照常作數）
      const c = ev.code.replace(/^Numpad(?=[0-9]$)/, 'Digit'), m = /^Digit([0-9])$/.exec(c);
      if (m) { this.qinNote(m[1] === '0' ? 9 : +m[1] - 1); ev.preventDefault(); return true; }
      if (ev.code === 'Escape' || ev.code === 'KeyV') { this.stopQin(); ev.preventDefault(); return true; }
      if (DIRS[ev.code] || ['KeyE', 'KeyF', 'KeyC', 'KeyM', 'KeyJ', 'KeyK', 'KeyH', 'KeyR', 'KeyT', 'KeyX', 'Space', 'Enter'].indexOf(ev.code) >= 0) this.stopQin();
      return false;
    }
    qinTick(dt) {
      const q = this.qin, p = this.player; if (!q) return; q.t += dt;
      if (p.dead || p.swimming || p.x !== q.x || p.y !== q.y || !p.bag.some(x => x.n === '琴')) this.stopQin();
    }
    qinNote(i) {
      const q = this.qin, p = this.player, yu = this.yu(), d = this.world.dayIdx(), k = q.silk ? G.QIN_SILK : 1;
      SFX.qin(G.QIN_HZ[i], q.silk); q.notes.push(i); if (q.notes.length > 16) q.notes.shift(); q.last = i; q.lastT = q.t;
      this.fx.push({ type: 'float', x: p.x + (i % 5 - 2) * 0.25, y: p.y - (i >= 5 ? 0.4 : 0), text: G.QIN_NOTES[i], color: q.silk ? '#8a3a2a' : G.INK.black, t: 0, dur: 1.4 });
      if (!yu.qinSan || yu.qinSan.d !== d) yu.qinSan = { d, v: 0 };
      const cap = G.QIN_SAN_DAY * k; if (yu.qinSan.v < cap) { const g0 = Math.min(cap - yu.qinSan.v, G.QIN_SAN * k); yu.qinSan.v = U.r4(yu.qinSan.v + g0); p.san = Math.min(100, U.r4(p.san + this.sanUp(g0))); }
      for (const tune of G.QIN_TUNES) { const n = tune.seq.length; if (q.notes.length < n) continue; let ok = true; for (let j = 0; j < n && ok; j++) if (q.notes[q.notes.length - n + j] !== tune.seq[j]) ok = false; if (ok) { q.notes = []; this.qinTune(tune); break; } }
      this.buildQinBar();
    }
    qinTune(tune) {   // 彈出一首曲子：各有用處，一首一日一回
      const p = this.player, w = this.world, yu = this.yu(), d = w.dayIdx(), tunes = yu.tunes || (yu.tunes = {}), k = this.qin && this.qin.silk ? G.QIN_SILK : 1, now = w.time, E = this.ents;
      const known = yu.qinKnown || (yu.qinKnown = {}); known[tune.id] = 1;
      if (tunes[tune.id] === d) { this.message(tr('《' + tune.name + '》今天彈過了；曲子一日一回才有用，隨手彈照樣愜意。', 'You’ve already played “' + tn(tune.name) + '” today. A tune works once a day; idle playing still brings ease.')); return; }
      const san = (n) => { const g0 = this.sanUp(U.r4(n * k)); p.san = Math.min(100, U.r4(p.san + g0)); return tr('愜意 +', 'Ease +') + this.shown('san', g0); };
      let say = '';
      if (tune.id === 'luming') {
        let calm = 0, deer = 0;
        for (const e of E.list) { if (!e || e.tame) continue; const dd = U.cheb(e.x, e.y, p.x, p.y);
          if (dd <= 12 && (e.provoked > 0 || e.angry)) { e.provoked = 0; e.angry = 0; e.calm = Math.max(e.calm || 0, 8); calm++; }
          if (e.type === '鹿' && dd <= 16) { e.calm = Math.max(e.calm || 0, 30); deer++; } }
        say = tr((calm ? calm + ' 隻惹惱的獸消了氣；' : '') + (deer ? '鹿不怕人了。' : '四下沒有鹿。'), (calm ? EN.pl(calm, 'riled beast') + ' calmed down; ' + (deer ? 'the deer no longer fear you. ' : 'there are no deer around. ') : (deer ? 'The deer no longer fear you. ' : 'There are no deer around. '))) + san(G.QIN_TUNE_SAN);
      } else if (tune.id === 'liushui') {
        if (!this.nearestTile(p.x, p.y, (x, y) => DB[w.get(x, y)].kind === 'water', 3)) { this.message(tr('《流水》要在水邊（三格內）彈，才聽得見水應著。', '“Flowing Water” must be played by the water (within 3 tiles), where the water can answer.')); return; }
        yu.lureUntil = U.r4(now + G.TEA_T * DAY); say = tr('水裡的魚聚過來了：四分之一日內垂釣上鉤快一倍。', 'The fish gather: for a quarter of a day they take the hook twice as fast. ') + san(G.QIN_TUNE_SAN);
      } else if (tune.id === 'luoyan') {
        this.fx.push({ type: 'geese', x: p.x, y: p.y, t: 0, dur: 9, dir: Math.random() < 0.5 ? 1 : -1 }); say = tr('一行雁從頭上過。', 'A line of wild geese passes overhead. ') + san(12);
      } else if (tune.id === 'meihua') {
        if (this.seasonEv().winter) { p.warm = Math.min(100, p.warm + 15); yu.plumUntil = U.r4(now + G.TEA_T * DAY); say = tr('暖 +15；四分之一日內雪裡站著不凍。', 'Warmth +15; for a quarter of a day you can stand in the snow without freezing. ') + san(G.QIN_TUNE_SAN); }
        else say = tr('不是梅花的時節，聽著也清雅。', 'It isn’t plum-blossom season, but the tune is lovely all the same. ') + san(G.QIN_TUNE_SAN);
      } else if (tune.id === 'oulu') {
        let n = 0; for (let tries = 0; tries < 40 && n < 3; tries++) { const x = p.x + Math.floor(Math.random() * 7) - 3, y = p.y + Math.floor(Math.random() * 7) - 3; if ((x !== p.x || y !== p.y) && E.canStand('雀', x, y) && !E.at(x, y)) { const e = E.add('雀', x, y, { calm: 30 }); if (e) { e.scareUntil = U.r4(now + 60); n++; } } }
        say = tr(n ? n + ' 隻雀落到身邊，不怕人，也不去啄田。' : '雀沒來，四下沒處落腳。', n ? EN.pl(n, 'sparrow') + (n === 1 ? ' alights' : ' alight') + ' beside you, unafraid, and leave' + (n === 1 ? 's' : '') + ' the fields alone. ' : 'No sparrows came; there’s nowhere for them to land. ') + san(10);
      }
      tunes[tune.id] = d; this.toast(tr('《' + tune.name + '》', '“' + tn(tune.name) + '”'), tr(tune.src + '　', (/^《/.test(tune.src) ? tune.src.replace(/^《[^》]*》：/, '') + ' — ' : '') + ({ luming: '“Yoo, yoo, cry the deer, grazing the wild duckweed.” (Book of Songs)', liushui: '“Boya played the qin, his mind on high mountains… his mind on flowing water.” (Liezi)', luoyan: 'A Ming-dynasty qin piece, collected in the Guyin Zhengzong.', meihua: 'Said to come from the three airs Huan Yi played on the flute for Wang Huizhi (A New Account of Tales of the World); a flute piece later set for the qin.', oulu: '“There was a man by the sea who loved the gulls.” (Liezi)' })[tune.id] + ' ') + say, 10000); SFX.learn();
    }
    buildQinBar() {
      const q = this.qin; if (!q) return; const yu = this.yu(), d = this.world.dayIdx(), done = yu.tunes || {};
      const keys = G.QIN_NOTES.map((n, i) => '<span class="qk' + (q.last === i && q.t - q.lastT < 0.4 ? ' on' : '') + '"><kbd>' + (i === 9 ? 0 : i + 1) + '</kbd>' + (EN.on ? '<span data-han>' + n + '</span>' : n) + '</span>').join('');
      const pu = G.QIN_TUNES.map(t => '<div class="qt' + (done[t.id] === d ? ' done' : '') + '"><b>' + tr('《' + t.name + '》', tn(t.name)) + '</b> ' + t.seq.map(i => '<kbd>' + (i === 9 ? 0 : i + 1) + '</kbd>').join('') + ' <small>' + tf(t, 'text') + (done[t.id] === d ? tr('（今天彈過了）', ' (played today)') : '') + '</small></div>').join('');
      $('qinbar').innerHTML = '<div class="qin-keys">' + keys + '</div><div class="qin-pu"><b>' + tr('琴譜', 'Tunes') + '</b>' + tr(q.silk ? '<small>（絲弦）</small>' : '<small>（麻弦）</small>', q.silk ? '<small> (silk strings)</small>' : '<small> (hemp strings)</small>') + pu + '</div><div class="qin-help">' + tr('<kbd>V</kbd>／<kbd>Esc</kbd> 停 · 一走動就停', '<kbd>V</kbd>/<kbd>Esc</kbd> stop · moving stops it') + '</div>';
    }
    lureOn() { const yu = this.player.yu; return !!(yu && yu.lureUntil > this.world.time); }   // 《流水》：垂釣上鉤快一倍
    plumOn() { const yu = this.player.yu; return !!(yu && yu.plumUntil > this.world.time); }   // 《梅花三弄》：雪裡站著不凍

    // ===== v0.9.69 字民與村（使用者定，docs/DAILY.md〈五十四〉）=====
    cun() { const p = this.player; if (!p.cun || typeof p.cun !== 'object') p.cun = {}; return p.cun; }
    cunWell() { const pl = this.world.places && this.world.places.find(o => o.id === 'cun'); return pl ? { x: pl.x + 3, y: pl.y + 3, pl } : null; }   // 村井在廢村（七乘七）正中
    inCun(x, y) { const c = this.cunWell(); return !!c && U.dist(x, y, c.x, c.y) <= CUN_R; }
    cunDoorAt(x, y) { const c = this.cunWell(); if (!c || !c.pl.template) return false; const row = c.pl.template[y - c.pl.y]; return !!row && Array.from(row)[x - c.pl.x] === '門'; }   // 廢村原本那四扇門
    moonUp() { if (!this.sky) return false; try { const E = this.sky.ephem(this); return E.moon[2] > MOON_ALT && E.illum > MOON_ILLUM; } catch (e) { return false; } }   // 月亮在天上、不是朔前後
    clearNight() { return this.darkness() > 0.5 && !this.wxHere(); }
    nightKey() { const d = Math.floor(this.world.time / DAY); return this.dayT() < this.dawnT() ? d - 1 : d; }   // 這一夜算哪一日的夜（日出前算前一日）
    cunCryNight() { const c = this.player.cun; return !!(c && c.cry !== undefined && c.cry === this.nightKey()); }   // 「鬼夜哭」那一夜：魄不出來
    ziWrote(ch, x, y) {   // 寫成一個字：頭一回說一聲，記在見聞錄的字典裡
      const c = this.cun(), w = WRIT[ch]; if (!w) return;
      this.fx.push({ type: 'write', x: x !== undefined ? x : this.player.x, y: y !== undefined ? y : this.player.y, ch, color: '#8f2c20', t: 0, dur: 1.4 });
      if (!c.wrote) c.wrote = {}; if (c.wrote[ch]) return;
      c.wrote[ch] = this.day(); SFX.learn();
      this.toast(tr('寫成了「' + ch + '」', 'You wrote <span data-han>' + ch + '</span>'), tr('《說文》：「' + w.sw + '」' + w.how + '，就寫成了。' + w.does + '。見聞錄記著寫過的字。', ((e) => '「' + w.sw + '」 — “' + e[0] + '” (Shuowen) ' + EN.cap(e[1]) + ', and so it was written. ' + EN.cap(e[2]) + '. Your journal keeps the characters you’ve written.')(({ '休': ['To rest. From a person leaning on a tree.', 'you (the person) stood still for a few seconds leaning on a tree', 'stamina recovers twice as fast, and ease slowly returns'], '明': ['To shine. From the moon and a window.', 'on a clear night with the moon up, you were in a house with a window', 'that night the house doesn’t count as unlit (wraiths nearby cost no ease), and windows help your sleep twice as much'], '囷': ['A round granary. From grain inside an enclosure. Round ones are called qun, square ones jing.', 'a ring of fence with no roof, a storage jar inside, and grain in the jar', 'the grain in that jar no longer ages: new grain stays new and never turns old'], '字': ['To nurture. From a child under a roof; the child also gives the sound.', 'you set the radical <span data-han>子</span> (child) inside a house in the village (<span data-han>宀</span>, a roof)', 'the first of the Zi folk walked out of the dictionary'] })[ch] || ['', w.how, w.does])), 10000);
    }
    // 休：人依木——靠著一棵木站著不動幾息，力回得快、愜意慢慢回
    xiuTick(dt) {
      const p = this.player, w = this.world;
      const tree = !p.sailing && !p.swimming && !this.inBossFight() && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => XIU_TREES.indexOf(w.get(p.x + a, p.y + b)) >= 0);
      const on = tree && (p.stillT || 0) >= XIU_T && !(p.hurtT > 0);
      if (on && !this.xiuOn) this.ziWrote('休');
      this.xiuOn = on;
      if (on) p.san = Math.min(100, p.san + this.sanUp(XIU_SAN * dt));
    }
    // 明：月照進窗（「照也。从月从囧」，囧是窗）——晴夜月亮升起，人在有窗的屋裡
    mingOn() {
      if (!this.clearNight() || !this.moonUp()) return false;
      const sh = this.world.roomShell(this.player.x, this.player.y); if (!sh || !sh.area) return false;
      for (const ch of sh.values()) if (ch === '窗') return true; return false;
    }
    // 囷：禾在囗中——籬圍一圈、不加頂（不是屋），裡面擺一口甕
    qunAt(x, y) {
      const w = this.world; if (w.get(x, y) !== '甕') return false;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b; if (w.walkable(nx, ny) && w.fenced(nx, ny) && !w.roofed(nx, ny)) return true; }
      return false;
    }
    qunGrain(x, y) { const box = this.world.chests.get(U.key(x, y)); return !!box && box.some(s => ZI_GRAINS.indexOf(s.n) >= 0); }
    cunTick(dt) {   // 每半息：明、囷看一看；字民不在眼前（走遠了被收掉、讀檔）就照存檔放回去
      this.cunAcc = (this.cunAcc || 0) + dt; if (this.cunAcc < 0.5) return; this.cunAcc = 0;
      const p = this.player, w = this.world, c = this.cun();
      const ming = this.mingOn(); if (ming && !this.mingNow) this.ziWrote('明'); this.mingNow = ming;
      if (!(c.wrote && c.wrote['囷'])) { for (const [k] of w.chests) { const [x, y] = U.unkey(k); if (U.cheb(x, y, p.x, p.y) <= 6 && this.qunAt(x, y) && this.qunGrain(x, y)) { this.ziWrote('囷', x, y); break; } } }
      const m = c.min; if (!m) return;
      const e = this.ents.list.find(o => o.type === '字');
      if (e) { m.x = e.x; m.y = e.y; }
      else if (U.cheb(m.x, m.y, p.x, p.y) <= ZI_NEAR && !(m.x === p.x && m.y === p.y)) this.ents.add('字', m.x, m.y, { moveT: 2 });
    }
    // 子：晴夜月亮出來時，從村井撈起來（井裡有水，水裡有月，月裡有字）
    cunWellRead() {
      const c = this.cun();
      if (c.min) return;
      if (this.count('子') > 0) return;
      if (c.ziNight === this.nightNo()) { this.message(tr('今夜的月亮已經撈過一回了。', 'You’ve already scooped the moon once tonight.')); return; }   // 一夜一回（v0.9.73）
      if (this.clearNight() && this.moonUp()) {
        if (this.addItem('子', 1) === 0) { c.zi = (c.zi || 0) + 1; c.ziNight = this.nightNo(); SFX.learn(); this.toast(tr('月裡有字', 'A character in the moon'), tr('井水裡映著月亮，月亮裡有一個字。撈起來一看，是偏旁「子」。《說文》：「字，乳也。从子在宀下，子亦聲。」拿著它站到村裡的一間屋裡按 F。', 'The moon is mirrored in the well, and in the moon is a character. You scoop it out: the radical <span data-han>子</span> (child). 「字，乳也。从子在宀下，子亦聲。」 — “Zi: to nurture. From a child under a roof; the child also gives the sound.” (Shuowen) Hold it, stand inside a house in the village, and press F.'), 10000); }
        else this.message(tr('囊滿了，騰一格再來撈。', 'Your bag is full; free a slot and come back to scoop it.'));
      } else if (!c.hint) { c.hint = 1; this.message(tr('井水裡映著天光。等晴夜月亮出來，再來看看。', 'The well mirrors the sky. Come back on a clear night when the moon is up.')); }
    }
    // 字：子在宀下——拿著子站在村裡的屋裡按 F，第一個字民走出字典；這一夜天雨粟、鬼夜哭
    placeZi() {
      const p = this.player, w = this.world, c = this.cun();
      if (c.min) { this.message(tr('村裡已經有一個「字」了。', 'The village already has a Zi.')); return; }
      if (!w.houseRoom(p.x, p.y)) { this.message(tr('「子在宀下」才成字：站到屋裡（四面圍起來的屋子）再擺。', 'Only “a child under a roof” makes the character: stand inside a house (walled on all four sides) and set it down there.')); return; }
      if (!this.inCun(p.x, p.y)) { this.message(tr('字寫得成，可人都在字典裡——只有村裡出得來。到廢村的井邊二十格內的屋裡再擺。', 'The character can be written, but the folk are all in the dictionary — they can only come out in the village. Set it down in a house within 20 tiles of the ruined village’s well.')); return; }
      this.removeItem('子', 1); this.ziBorn(p.x, p.y);
    }
    ziBorn(x, y) {
      const c = this.cun(), w = this.world, p = this.player, r = w.houseRoom(x, y), d = this.day();
      const cells = (r ? r.cells : []).map(k => U.unkey(k)).filter(([a, b]) => !(a === p.x && b === p.y) && !this.ents.at(a, b));
      const [sx, sy] = cells.length ? cells[Math.floor(Math.random() * cells.length)] : [x, y];
      c.min = { x: sx, y: sy, born: d, fed: d, roof: d, day: d };
      this.ents.add('字', sx, sy, { moveT: 2 });
      this.ziWrote('字', sx, sy);
      c.cry = this.nightKey();   // 《淮南子·本經訓》：「昔者蒼頡作書，而天雨粟，鬼夜哭。」
      for (let i = 0; i < ZI_RAIN; i++) this.giveNear(ZI_GRAINS[Math.floor(Math.random() * ZI_GRAINS.length)], 1);
      for (let i = 0; i < ZI_RAIN_FX; i++) this.fx.push({ type: 'grain', x: sx + Math.round(Math.random() * 10 - 5), y: sy + Math.round(Math.random() * 6 - 3), h: 6 + Math.random() * 4, s: 0.68 + Math.random() * 0.16, rot: Math.random() * 1.2 - 0.6, ph: Math.random() * 6.3, t: -Math.random() * 1.6, dur: 2.2 + Math.random() * 0.6 });   // v0.9.70：粟從天上落下來（原本是淡淡往上飄的小字）
      for (const o of this.ents.list) if (o.type === '魄' && !o.shade) o.fade = 0.99;
      this.toast(tr('天雨粟，鬼夜哭', 'Grain rains from heaven, ghosts weep at night'), tr('屋頂底下有了子，第一個字民走出了字典。《淮南子·本經訓》：「昔者蒼頡作書，而天雨粟，鬼夜哭。」天上落下一陣穀，這一夜魄都不出來。他住在村裡，一天吃一份村裡甕櫃中的穀；面向他按 E 說話。', 'With a child under the roof, the first of the Zi folk walks out of the dictionary. 「昔者蒼頡作書，而天雨粟，鬼夜哭。」 — “Long ago, when Cangjie made writing, grain rained from heaven and ghosts wept at night.” (Huainanzi) A shower of grain falls from the sky, and no wraiths come out tonight. He lives in the village and eats one portion of grain a day from the village’s jars and chests. Face him and press E to talk.'), 12000);
    }
    ziAskEn(k) { return tr(WRIT[k].ask, ({ '休': 'A person (<span data-han>人</span>) standing a while against a tree (<span data-han>木</span>) is <span data-han>休</span>, rest.', '明': 'On a clear night with the moon out, a house with a window is <span data-han>明</span>, bright.', '囷': 'Grain (<span data-han>禾</span>) inside an enclosure (<span data-han>囗</span>) is <span data-han>囷</span>, a granary: a ring of fence with no roof, and a jar of grain inside.' })[k] || WRIT[k].ask); }   // v0.9.84 英文：字民提點的話（中文在 WRIT[k].ask）
    talkZi(e) {
      const c = this.cun(), m = c.min || {}, d = this.day();
      const paras = [tr('「我是字。」他說。「《說文》說我：乳也，从子在宀下。屋頂底下養著一個孩子，就是我。」', '“I am Zi, <span data-han>字</span>,” he says. “The Shuowen says of me: 「乳也，从子在宀下」 — to nurture; a child (<span data-han>子</span>) under a roof (<span data-han>宀</span>). A child raised beneath a roof: that is me.”')];
      if (d - (m.fed !== undefined ? m.fed : d) >= 1) paras.push(tr('他摸摸肚子：「村裡的甕、櫃空了。我一天吃一份穀，連著餓上' + CAL.cn(ZI_LEAVE) + '天，我就回字典去了。」', 'He rubs his belly. “The village jars and chests are empty. I eat one portion of grain a day; if I go hungry ' + ZI_LEAVE + ' days in a row, I go back to the dictionary.”'));
      if (d - (m.roof !== undefined ? m.roof : d) >= 1) paras.push(tr('他抬頭看看：「我得有間屋子住，四面圍起來的那種，在村裡。」', 'He looks up. “I need a house to live in, the kind closed in on all four sides, here in the village.”'));
      const todo = ['休', '明', '囷'].filter(k => !(c.wrote && c.wrote[k]));
      paras.push(tr(todo.length ? '「字典裡的字，有些你已經寫得出來。」他說。「' + todo.map(k => WRIT[k].ask).join('') + '」' : '「休、明、囷，你都會寫了。別的字還在字典裡，偏旁散在紙上。」', todo.length ? '“Some of the characters in the dictionary you can already write,” he says. “' + todo.map(k => this.ziAskEn(k)).join(' ') + '”' : '“You can write <span data-han>休</span>, <span data-han>明</span> and <span data-han>囷</span> now. The other characters are still in the dictionary, their radicals scattered over the paper.”'));
      paras.push(tr('<span class="dim">他照看村裡（井邊' + CAL.cn(CUN_R) + '格內）的田：吃得飽的日子，田裡的苗長得快一成（麥照節氣熟，不在此列）。</span>', '<span class="dim">He tends the village fields (within ' + CUN_R + ' tiles of the well): on days he eats his fill, the crops there grow 10% faster (wheat ripens by the solar terms and is not affected).</span>'));
      this.talk(tr('字民「字」', 'Zi of the Zi folk'), paras, [{ label: tr('好', 'All right') }]);
    }
    cunDoor(t) {   // 「對著門問，門會指路」：廢村的四扇門
      const c = this.cun(), todo = ['休', '明', '囷'].filter(k => !(c.wrote && c.wrote[k]));
      const paras = [this.roadLine(t), tr('門楣上刻著幾行小字：', 'A few lines of small characters are carved on the lintel:')];   // v0.9.73：村門也指路（原本村門按 E 只走到問路）
      if (!c.min) paras.push(tr('「子在宀下，是為字。井裡有水，水裡有月——晴夜月亮出來時，到井邊看看。」', '“A child (<span data-han>子</span>) under a roof (<span data-han>宀</span>) makes <span data-han>字</span>. In the well there is water, and in the water the moon: on a clear night when the moon is out, go and look into the well.”'));
      else paras.push(tr('「字已經在村裡了。別的字還在字典裡。」', '“Zi is already in the village. The other characters are still in the dictionary.”'));
      if (todo.length) paras.push(tr('「' + todo.map(k => WRIT[k].ask).join('') + '」', '“' + todo.map(k => this.ziAskEn(k)).join(' ') + '”'));
      this.talk(tr('村門', 'Village door'), paras, [{ label: tr('知道了', 'Understood') }, { label: tr('拆下這扇門', 'Take down this door'), fn: () => this.askTake(t, '門', () => this.confirmed(() => this.pressGather(false))) }]);
    }
    // 換日：字民吃一份村裡甕櫃中的穀、看有沒有屋住；吃飽的日子村裡的苗長得快一成；連著 ZI_LEAVE 日沒得吃或沒屋住就回字典
    cunDay() {
      const c = this.player.cun; if (!c || !c.min) return;
      const w = this.world, m = c.min, d = this.day(), well = this.cunWell(); if (!well) return;
      const from = m.day !== undefined ? m.day : d; m.day = d;
      for (let day = Math.max(from + 1, d - 10); day <= d; day++) {
        if (w.houseRoom(m.x, m.y) && this.inCun(m.x, m.y)) m.roof = day;
        let ate = false;
        let best = null;   // 村地所有甕櫃裡，挑最陳的那一份吃（v0.9.73；原本照第一口甕的第一疊）
        for (const [k, box] of w.chests) { const [x, y] = U.unkey(k); if (U.dist(x, y, well.x, well.y) > CUN_R) continue;
          for (const s of box) { if (ZI_GRAINS.indexOf(s.n) < 0 || !(s.c > 0)) continue; const old = s.inf ? Infinity : Math.min(...this.fruitDays(s)); if (!best || old < best.old) best = { box, s, old }; } }
        if (best) { const { box, s } = best; if (!s.inf) { const ds = this.fruitDays(s); ds.sort((a, b) => a - b); if (s.c > 1) { s.c--; ds.shift(); } else box.splice(box.indexOf(s), 1); } ate = true; }
        if (ate) { m.fed = day; for (const [k, r] of w.crops) { const [x, y] = U.unkey(k); if (U.dist(x, y, well.x, well.y) <= CUN_R) r.t = U.r4(r.t - DAY * ZI_GROW); } }
      }
      if (d - m.fed >= ZI_LEAVE || d - m.roof >= ZI_LEAVE) {
        const why = tr(d - m.fed >= ZI_LEAVE ? '連著' + CAL.cn(ZI_LEAVE) + '天沒得吃' : '連著' + CAL.cn(ZI_LEAVE) + '天沒有屋子住', d - m.fed >= ZI_LEAVE ? EN.pl(ZI_LEAVE, 'day') + ' in a row without food' : EN.pl(ZI_LEAVE, 'day') + ' in a row without a house to live in');
        const e = this.ents.list.find(o => o.type === '字'); if (e) this.ents.remove(e);
        c.min = null; c.left = (c.left || 0) + 1;
        this.toast(tr('字回字典去了', 'Zi went back to the dictionary'), tr(why + '，字回字典裡去了。晴夜月亮出來時，再到村井撈一回「子」，就能再寫一次。', why + ', so Zi went back into the dictionary. On a clear night with the moon up, scoop another <span data-han>子</span> from the village well and you can write him again.'), 10000);
      }
    }
    // ---------- 寫生（v0.9.66）：停住畫面，把眼前這一幅裱成冊頁、手卷、扇面或立軸，題一句古詩、蓋一方印，存成圖 ----------
    openXie() {
      const p = this.player; if (this.xie) return;
      if (p.dead || this.flight) return;
      const src = $('world'); if (!src || !src.width) return;
      const snap = document.createElement('canvas'); snap.width = src.width; snap.height = src.height; snap.getContext('2d').drawImage(src, 0, 0);
      this.stopQin(); this.action = null; this.stopWalk(); this.keys.clear();
      const d = this.world.dayIdx(), m = CAL.month(d), place = String(this.placeName ? this.placeName() : '').split(' · ')[0] || '';
      this.xie = { snap, frame: 'leaf', ink: 'color', line: this.xiePickLine(), seal: 0, ox: 0, oy: 0, zoom: 1, sign: m.yearName + m.name + (place ? '　' + place : '') + '　寫' };
      $('xie').classList.remove('hidden'); this.renderXie();
    }
    closeXie() { if (!this.xie) return; this.xie = null; $('xie').classList.add('hidden'); }
    xiePickLine() {   // 照眼前的景挑一句：夜、雪、海、水、山、漠、春、秋，對得上越多越先挑
      const p = this.player, w = this.world, tags = {}, term = CAL.term(w.dayIdx()).k;
      if (this.isNight()) tags['夜'] = 2; const wx = this.wxHere(); if (wx === 'snow') tags['雪'] = 3;
      let water = 0, hill = 0, sand = 0, snow = 0; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const c = w.get(p.x + x, p.y + y), k = (DB[c] || {}).kind; if (k === 'water') water++; if (c === '山' || c === '磊' || c === '石') hill++; if (c === '漠' || c === '丘') sand++; if (c === '雪') snow++; }
      if (p.sailing || water > 60) tags['海'] = 2; if (water > 8) tags['水'] = 1; if (hill > 6) tags['山'] = 2; if (sand > 20) tags['漠'] = 3; if (snow > 10) tags['雪'] = 2;
      if (term <= 5) tags['春'] = 1; if (term >= 12 && term <= 17) tags['秋'] = 1;
      const L = G.XIE_LINES; let best = -1, pool = [];
      L.forEach((l, i) => { let sc = 0; for (const ch of l.tags) sc += tags[ch] || 0; if (sc > best) { best = sc; pool = [i]; } else if (sc === best) pool.push(i); });
      return pool[Math.floor(Math.random() * pool.length)];
    }
    xieKey(ev) {
      const x = this.xie, c = ev.code; ev.preventDefault();
      if (c === 'Escape' || c === 'KeyX') { this.closeXie(); return; }
      if (c === 'Enter' || c === 'NumpadEnter') { this.saveXie(); return; }
      const fr = /^Digit([1-4])$/.exec(c); if (fr) { x.frame = XIE_FRAMES[+fr[1] - 1][0]; this.renderXie(); return; }
      if (c === 'KeyQ') { x.ink = x.ink === 'ink' ? 'color' : 'ink'; this.renderXie(); return; }
      if (c === 'KeyT') { this.xieLine(1); return; }
      if (c === 'KeyY') { this.xieSeal(1); return; }
      if (c === 'Equal' || c === 'NumpadAdd') { x.zoom = Math.max(0.35, U.r4(x.zoom - 0.1)); this.renderXie(); return; }
      if (c === 'Minus' || c === 'NumpadSubtract') { x.zoom = Math.min(1, U.r4(x.zoom + 0.1)); this.renderXie(); return; }
      if (DIRS[c]) { const [dx, dy] = DIRS[c], st = 0.06 * x.snap.width; x.ox += dx * st; x.oy += dy * st; this.renderXie(); }
    }
    xieLine(k) { const x = this.xie, n = G.XIE_LINES.length; x.line = x.line < 0 ? 0 : (x.line + k + n + 1) % (n + 1); if (x.line === n) x.line = -1; this.renderXie(); }   // 最後一格是不題
    xieSeal(k) { const x = this.xie, n = G.XIE_SEALS.length; x.seal = (x.seal + k + n) % n; this.renderXie(); }
    xieCompose(outW) {   // 照畫幅把截下的畫面裱起來；outW 是成品的寬（點）
      const x = this.xie, S = x.snap, F = XIE_FRAMES.find(f => f[0] === x.frame), A = F[2];
      const cv = document.createElement('canvas'), W = Math.round(outW), H = Math.round(outW * F[3]); cv.width = W; cv.height = H; const g = cv.getContext('2d');
      const silk = '#d8cfb6', silkDark = '#b9ab88', paper = '#efe5cf', ink = '#26221d';
      g.fillStyle = silk; g.fillRect(0, 0, W, H);
      for (let i = 0; i < W * H / 900; i++) { const u = U.hash2(i, 7, 3), v = U.hash2(i, 11, 5); g.fillStyle = 'rgba(120,100,60,' + (0.03 + 0.04 * U.hash2(i, 3, 9)) + ')'; g.fillRect(u * W, v * H, 1 + U.hash2(i, 5, 1) * 2, 1); }   // 綾的紋
      // 畫心的位置
      let ix, iy, iw, ih;
      if (x.frame === 'leaf') { iw = W * 0.82; ih = iw / A; ix = (W - iw) / 2; iy = (H - ih) * 0.42; }
      else if (x.frame === 'scroll') { ih = H * 0.74; iw = ih * A; ix = (W - iw) / 2; iy = (H - ih) / 2; }
      else if (x.frame === 'hang') { iw = W * 0.74; ih = iw / A; ix = (W - iw) / 2; iy = H * 0.2; }
      else { iw = W * 0.96; ih = H * 0.94; ix = W * 0.02; iy = H * 0.03; }
      // 從截圖上裁一塊（構圖照 ox、oy、zoom）
      const sw = S.width, sh = S.height, cA = x.frame === 'fan' ? iw / ih : A;
      let ch = Math.min(sh, sw / cA) * x.zoom, cw = ch * cA; const cx = U.clamp(sw / 2 + x.ox, cw / 2, sw - cw / 2), cy = U.clamp(sh / 2 + x.oy, ch / 2, sh - ch / 2); x.ox = cx - sw / 2; x.oy = cy - sh / 2;
      const drawPic = () => { g.save(); g.filter = x.ink === 'ink' ? 'grayscale(1) sepia(0.18) contrast(1.06) brightness(1.02)' : 'saturate(0.85) sepia(0.08)'; g.drawImage(S, cx - cw / 2, cy - ch / 2, cw, ch, ix, iy, iw, ih); g.restore();
        const vg = g.createRadialGradient(ix + iw / 2, iy + ih / 2, Math.min(iw, ih) * 0.3, ix + iw / 2, iy + ih / 2, Math.hypot(iw, ih) * 0.6); vg.addColorStop(0, 'rgba(120,96,56,0)'); vg.addColorStop(1, 'rgba(120,96,56,0.22)'); g.fillStyle = vg; g.fillRect(ix, iy, iw, ih); };
      if (x.frame === 'fan') {   // 扇面：一片環形的扇，扇骨淡淡幾道
        const ox2 = W / 2, oy2 = H * 1.02, R1 = H * 0.98, R0 = R1 * 0.4, a0 = -Math.PI * 0.82, a1 = -Math.PI * 0.18;
        g.save(); g.beginPath(); g.arc(ox2, oy2, R1, a0, a1); g.arc(ox2, oy2, R0, a1, a0, true); g.closePath(); g.fillStyle = paper; g.fill(); g.clip(); drawPic();
        g.strokeStyle = 'rgba(110,86,50,0.16)'; g.lineWidth = Math.max(1, W / 600); for (let k = 0; k <= 16; k++) { const a = a0 + (a1 - a0) * k / 16; g.beginPath(); g.moveTo(ox2 + Math.cos(a) * R0, oy2 + Math.sin(a) * R0); g.lineTo(ox2 + Math.cos(a) * R1, oy2 + Math.sin(a) * R1); g.stroke(); }
        g.restore(); g.strokeStyle = silkDark; g.lineWidth = Math.max(1.5, W / 500); g.beginPath(); g.arc(ox2, oy2, R1, a0, a1); g.arc(ox2, oy2, R0, a1, a0, true); g.closePath(); g.stroke();
        ix = ox2 - R1 * 0.55; iy = oy2 - R1 * 0.95; iw = R1 * 1.1; ih = R1 * 0.5;   // 題字落在扇面上半
      } else {
        g.fillStyle = paper; g.fillRect(ix, iy, iw, ih); drawPic();
        g.strokeStyle = silkDark; g.lineWidth = Math.max(1, W / 700); g.strokeRect(ix - 0.5, iy - 0.5, iw + 1, ih + 1);
        if (x.frame === 'hang') { g.fillStyle = '#5b4630'; g.fillRect(0, 0, W, H * 0.012); const rh = H * 0.018; g.fillRect(-0, H - rh, W, rh); g.fillStyle = '#3d2e1f'; g.fillRect(0, H - rh * 1.3, W * 0.05, rh * 1.6); g.fillRect(W * 0.95, H - rh * 1.3, W * 0.05, rh * 1.6); }   // 天桿、地桿與軸頭
        if (x.frame === 'scroll') { g.fillStyle = 'rgba(160,140,100,0.35)'; g.fillRect(ix - W * 0.03, iy, W * 0.012, ih); g.fillRect(ix + iw + W * 0.018, iy, W * 0.012, ih); }   // 隔水
      }
      // 題字與落款：直排，從右往左；畫心的右上角
      const FONT_X = '"LXGW WenKai TC", "Kaiti TC", "KaiTi", serif', line = x.line >= 0 ? G.XIE_LINES[x.line] : null, L = (t) => (window.I18N ? window.I18N.t(t) : t);   // 題字跟著繁簡
      const fs = Math.max(10, x.frame === 'fan' ? H * 0.055 : Math.min(iw, ih) * (x.frame === 'scroll' ? 0.075 : 0.058)), gap = fs * 1.18;
      const cols = line ? line.t.replace(/。$/, '').split(/[，。]/).filter(Boolean) : [], signFs = fs * 0.62;
      let colX = ix + iw - fs * 1.1; const topY = iy + fs * 1.0;
      const vtext = (str, cx2, y0, size, col) => { g.font = size + 'px ' + FONT_X; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; let y = y0; for (const ch of L(str)) { g.fillText(ch, cx2, y); y += size * 1.12; } return y; };
      const tallest = Math.max(1, ...cols.map(c => c.length)), boxH = Math.max(tallest * fs * 1.12, (x.sign.length) * signFs * 1.12) + fs * 2.4, boxW = (cols.length) * gap + signFs * 2.2;
      g.fillStyle = 'rgba(239,229,207,' + (x.frame === 'fan' ? 0.4 : 0.55) + ')'; g.fillRect(colX - boxW + fs * 0.6, topY - fs * 0.8, boxW + fs * 0.4, boxH);   // 題字底下淡淡一層紙色，字才看得清
      for (const c of cols) { vtext(c, colX, topY, fs, ink); colX -= gap; }
      const endY = vtext(x.sign, colX + (cols.length ? fs * 0.15 : 0), topY + (cols.length ? fs * 0.6 : 0), signFs, '#3a332b');
      // 印：白文朱印，方的，蓋在落款下面
      const seal = G.XIE_SEALS[x.seal], n = seal.length, sz = signFs * (n > 2 ? 2.3 : 1.7), sx = colX - sz / 2 + (cols.length ? fs * 0.15 : 0), sy = Math.min(endY + signFs * 0.2, iy + ih - sz - 4);
      g.fillStyle = '#b8352a'; g.fillRect(sx, sy, sz, sz); g.strokeStyle = 'rgba(255,240,230,0.85)'; g.lineWidth = sz * 0.05; g.strokeRect(sx + sz * 0.07, sy + sz * 0.07, sz * 0.86, sz * 0.86);
      const per = n > 2 ? 2 : n, colsN = Math.ceil(n / per), cs = sz * 0.8 / Math.max(per, colsN); g.font = 'bold ' + cs + 'px ' + FONT_X; g.fillStyle = '#fbefe2'; g.textAlign = 'center'; g.textBaseline = 'middle';
      Array.from(seal).forEach((ch, i) => { const cc = Math.floor(i / per), rr = i % per, colN = n === 3 && cc === 1 ? 1 : per; g.fillText(L(ch), sx + sz - sz * 0.1 - cs * (cc + 0.5), sy + sz * 0.1 + (colN === 1 ? sz * 0.4 : cs * (rr + 0.5)) ); });
      return cv;
    }
    renderXie() {
      const x = this.xie; if (!x) return; const view = $('xie-canvas'), box = view.parentElement, dpr = window.devicePixelRatio || 1, F = XIE_FRAMES.find(f => f[0] === x.frame);
      const maxW = Math.max(200, box.clientWidth - 8), maxH = Math.max(200, box.clientHeight - 8), w = Math.min(maxW, maxH / F[3]), cv = this.xieCompose(w * dpr);
      view.width = cv.width; view.height = cv.height; view.style.width = Math.round(cv.width / dpr) + 'px'; view.style.height = Math.round(cv.height / dpr) + 'px'; view.getContext('2d').drawImage(cv, 0, 0);
      $('xie-frames').innerHTML = XIE_FRAMES.map((f, i) => '<button data-fr="' + f[0] + '"' + (f[0] === x.frame ? ' class="on"' : '') + '><kbd>' + (i + 1) + '</kbd> ' + tr(f[1], { leaf: 'Album leaf', scroll: 'Handscroll', fan: 'Fan', hang: 'Hanging scroll' }[f[0]]) + '</button>').join('') + '<button id="xie-ink"' + (x.ink === 'ink' ? ' class="on"' : '') + '><kbd>Q</kbd> ' + tr(x.ink === 'ink' ? '水墨' : '設色', x.ink === 'ink' ? 'Ink' : 'Colour') + '</button>';
      const l = x.line >= 0 ? G.XIE_LINES[x.line] : null;
      $('xie-line').innerHTML = l ? tr('「' + l.t + '」<small class="dim">' + l.by + '</small>', '<span data-han>「' + l.t + '」</span>' + (l.en ? ' — ' + l.en : '') + ' <small class="dim">' + tf(l, 'by') + '</small>') : tr('<span class="dim">不題</span>', '<span class="dim">No inscription</span>');
      $('xie-seal').innerHTML = tr('印：<b class="xie-sealtxt">', 'Seal: <b class="xie-sealtxt" data-han>') + G.XIE_SEALS[x.seal] + '</b>';
      $('xie-frames').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { if (b.id === 'xie-ink') x.ink = x.ink === 'ink' ? 'color' : 'ink'; else x.frame = b.dataset.fr; this.renderXie(); }));
    }
    async saveXie() {
      const x = this.xie; if (!x) return; const F = XIE_FRAMES.find(f => f[0] === x.frame), cv = this.xieCompose(F[4]);
      $('xie-note').textContent = tr('存著……', 'Saving…');
      const blob = await new Promise(res => { try { cv.toBlob(b => res(b), 'image/png'); } catch (e) { res(null); } });
      if (!blob) { $('xie-note').textContent = tr('這幅圖存不成。', 'This picture couldn’t be saved.'); return; }
      const name = tr('墨畫蒼生-寫生-第' + this.day() + '日-' + F[1] + '.png', 'InkWild-sketch-day' + this.day() + '-' + F[0] + '.png'), r = await Xfer.saveFile(name, blob, 'image/png');
      $('xie-note').textContent = tr(r === 'saved' ? '存好了：' + name : r === 'link' ? '下載了：' + name : r === 'declined' ? '沒存。' : r === 'busy' ? '存得太快了，等一下再存。' : '這裡存不了檔案。', r === 'saved' ? 'Saved: ' + name : r === 'link' ? 'Downloaded: ' + name : r === 'declined' ? 'Not saved.' : r === 'busy' ? 'Saving too fast; wait a moment and try again.' : 'Files can’t be saved here.');
      if (r === 'saved' || r === 'link') { const yu = this.yu(); yu.paint = (yu.paint || 0) + 1; }
    }
    async snapshot() {   // 一鍵截圖（v0.9.66）：把眼前的畫面（觀星時是天）存成一張圖，不帶介面
      if (this.shotBusy) return 'busy'; const src = this.gaze ? $('sky') : $('world'); if (!src || !src.width) return 'none';
      const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0);
      let fl = $('shotflash'); if (!fl) { fl = document.createElement('div'); fl.id = 'shotflash'; document.body.appendChild(fl); } fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); SFX.write();
      this.shotBusy = true; let r = 'none';
      try { const blob = await new Promise(res => { try { cv.toBlob(b => res(b), 'image/png'); } catch (e) { res(null); } });
        const name = tr('墨畫蒼生-截圖-第' + this.day() + '日-' + this.shichen() + '.png', 'InkWild-screenshot-day' + this.day() + '-' + this.shichen().replace(':', '') + '.png');
        r = blob ? await Xfer.saveFile(name, blob, 'image/png') : 'none';
        this.message(tr(r === 'saved' || r === 'link' ? '截圖存好了：' + name : r === 'declined' ? '截圖沒存。' : r === 'busy' ? '存得太快了，等一下再截。' : '這裡存不了截圖。', r === 'saved' || r === 'link' ? 'Screenshot saved: ' + name : r === 'declined' ? 'Screenshot not saved.' : r === 'busy' ? 'Saving too fast; wait a moment and try again.' : 'Screenshots can’t be saved here.')); }
      finally { this.shotBusy = false; }
      return r;
    }
    // ---------- 節令（v0.9.66） ----------
    festNow() { return CAL.festival(this.world.dayIdx()); }
    festYear(d) { return CAL.month(d === undefined ? this.world.dayIdx() : d).year; }
    festDone(f) { const yu = this.yu(), dn = yu.festDone || (yu.festDone = {}); return dn[f] === this.festYear(); }
    festMark(f) { const yu = this.yu(); (yu.festDone || (yu.festDone = {}))[f] = this.festYear(); }
    festFoodOk(f) { const yu = this.yu(), ff = yu.festFood || (yu.festFood = {}), yr = this.festYear(); if (ff[f] === yr) return false; ff[f] = yr; return true; }   // 粽、月餅的愜意一節一年一回（v0.9.73；原本吃幾個加幾回）
    festReward(f, extra) {   // 過了一個節：愜意（照 FEST_SAN），一年一回
      if (this.festDone(f)) return false; this.festMark(f);
      const p = this.player, n = G.FEST_SAN[f] || 0, g0 = n ? this.sanUp(n) : 0; if (g0) p.san = Math.min(100, U.r4(p.san + g0));
      const yu = this.yu(), lg = yu.festLog || (yu.festLog = {}); lg[f] = (lg[f] || 0) + 1;
      this.toast(tn(G.FESTS[f].name), (extra || '') + (g0 ? tr('愜意 +', 'Ease +') + this.shown('san', g0) + tr('。', '.', '。') : ''), 10000); SFX.learn(); return true;
    }
    chuxiNight() {   // 除夕夜：除夕那天日落以後，到元日日出以前
      const d = this.world.dayIdx(), t = this.dayT();
      return (CAL.festival(d) === 'chuxi' && t >= this.duskT()) || (CAL.festival(d - 1) === 'chuxi' && t < this.dawnT());
    }
    festTick(dt) {
      this.festAcc = (this.festAcc || 0) + dt; if (this.festAcc < 1) return; this.festAcc = 0;
      const p = this.player, w = this.world; if (p.dead || this.test) return;
      const d = w.dayIdx(), f = CAL.festival(d), yu = this.yu(), y = this.festYear(d), seen = yu.festSeen || (yu.festSeen = {});
      if (f && seen[f] !== y) { seen[f] = y; const F = G.FESTS[f]; this.toast(tr(F.when + ' · ' + F.name, F.enWhen + ' · ' + F.en), tf(F, 'text'), 14000); }
      if (f === 'shangyuan' && this.isNight() && !this.festDone(f)) {   // 鬧元宵：身邊八格內三盞以上地上的燈
        let n = 0; for (const k of w.lamps) { const [x, y2] = U.unkey(k); if (U.cheb(x, y2, p.x, p.y) <= G.LANTERN_R && w.get(x, y2) === '燈') n++; }
        if (n >= G.LANTERN_N) this.festReward(f, tr('身邊點著 ' + n + ' 盞燈，鬧元宵。', EN.pl(n, 'lamp') + ' lit around you: a proper Lantern Festival. '));
      }
      if (f === 'chongyang' && !this.festDone(f) && !p.sailing && !p.swimming) {   // 登高：站上台，或身旁八格有三格以上是山
        let hills = 0; for (const [dx, dy] of N8) if ('山磊'.indexOf(w.get(p.x + dx, p.y + dy)) >= 0) hills++;
        if (w.get(p.x, p.y) === '台' || hills >= G.HIGH_N) { this.festReward(f, tr('登高望遠。膽氣 +5。', 'You climb high and gaze far. Courage +5. ')); this.addCourage(5); }
      }
      if (f === 'duanwu') this.raceTick(d); else if (yu.race) yu.race = null;
      if (this.chuxiNight()) { const sd = CAL.festival(d) === 'chuxi' ? d : d - 1; if (!yu.shousui || yu.shousui.d !== sd) yu.shousui = { d: sd, slept: 0 }; }
      else if (yu.shousui && d === yu.shousui.d + 1 && this.dayT() >= this.dawnT()) {   // 元日天亮：一夜沒睡就是守歲
        const ok = !yu.shousui.slept, yr = this.festYear(yu.shousui.d), dn = yu.festDone || (yu.festDone = {}); yu.shousui = null;   // 記在除夕那一年（不記元日那一年，免得明年的除夕當成過了）
        if (ok && dn.chuxi !== yr) { dn.chuxi = yr; const lg = yu.festLog || (yu.festLog = {}); lg.chuxi = (lg.chuxi || 0) + 1; p.san = 100; this.toast(tr('守歲', 'Seeing the year out'), tr('一夜沒睡，守到了天亮：第' + CAL.cn(this.festYear()) + '年的頭一天，愜意回滿。', 'You stayed up all night until dawn: the first day of year ' + this.festYear() + '. Ease fully restored.'), 12000); SFX.learn(); }
      }
    }
    raceTick(d) {   // 端午競渡：在船上就在四周的水上浮三面「標」，照次序划過去
      const p = this.player, w = this.world, yu = this.yu(); if (this.festDone('duanwu') || !p.sailing) return;
      let r = yu.race; if (r && r.d !== d) r = yu.race = null;
      if (!r) {
        const marks = [], ang0 = Math.random() * Math.PI * 2;
        for (let i = 0; i < 3; i++) {
          let got = null; for (let tries = 0; tries < 30 && !got; tries++) { const a = ang0 + i * 2.1 + (Math.random() - 0.5) * 0.6, rr = G.RACE_R[0] + Math.random() * (G.RACE_R[1] - G.RACE_R[0]), x = Math.round(p.x + Math.cos(a) * rr), y = Math.round(p.y + Math.sin(a) * rr); if (DB[w.get(x, y)].kind === 'water' && !w.shipAt(x, y)) got = [x, y]; }
          if (!got) return; marks.push(got);
        }
        r = yu.race = { d, marks, i: 0 }; this.message(tr('競渡：海上浮出三面「標」，照一、二、三的次序划過去。', 'Boat race: three marker flags rise from the sea. Sail past them in order: one, two, three.')); return;
      }
      const m = r.marks[r.i]; if (!m) return;
      if (U.cheb(m[0], m[1], p.x, p.y) <= G.RACE_HIT + 1) {
        r.i++; SFX.write();
        if (r.i >= r.marks.length) { yu.race = null; this.festReward('duanwu', tr('三面標都過了，競渡到頭。膽氣 +10。', 'You passed all three markers; the race is run. Courage +10. ')); this.addCourage(10); }
        else this.message(tr('過了第' + CAL.cn(r.i) + '面標，往第' + CAL.cn(r.i + 1) + '面去。', 'Passed marker ' + r.i + '; on to marker ' + (r.i + 1) + '.'));
      }
    }
    raceMarks() { const r = this.player.yu && this.player.yu.race; return r && r.d === this.world.dayIdx() ? r.marks.map((m, i) => ({ x: m[0], y: m[1], n: i + 1, done: i < r.i, next: i === r.i })) : []; }
    crackers(t) {   // 除夕夜往旺灶裡添竹：爆竹一響，十二格內的魄散了
      let n = 0; for (const e of this.ents.list) if (e && e.type === '魄' && !e.fade && U.cheb(e.x, e.y, t.x, t.y) <= G.CRACKER_R) { e.fade = 0.99; n++; }
      SFX.cracker(); this.fx.push({ type: 'float', x: t.x, y: t.y, text: tr('爆竹', 'firecrackers'), color: G.INK.red, t: 0, dur: 1.4 });
      this.message(tr('竹子在火裡噼啪爆開' + (n ? '，' + n + ' 隻魄散了' : '') + '。', 'The bamboo crackles and bursts in the fire' + (n ? '; ' + EN.pl(n, 'wraith') + ' scattered' : '') + '.'));
    }
    // ---------- 睡（R） ----------
    bedAt() { const p = this.player; for (const [dx, dy] of [[p.fx, p.fy]].concat(N8)) if (this.world.get(p.x + dx, p.y + dy) === '床') return { x: p.x + dx, y: p.y + dy }; return null; }
    bedNear() { return !!this.bedAt(); }
    sleep() {
      const p = this.player; if (!this.canAct()) return;
      const deck = p.sailing ? this.deckBedNear() : null;   // 方舟上的床（v0.9.59）
      if (p.swimming || (p.sailing && !deck)) { const s0 = p.sailing && this.shipNow(); this.message(tr(p.swimming ? '泡在水裡睡不得，先上岸。' : s0 && s0.kind === '方舟' ? (s0.bed ? '走到床邊（或面向它）再按 R。' : '船上沒床睡不得：選中床、面向方舟甲板上空著的一格按 F 擱一張，或靠岸上床。') : '孤帆上睡不得，先靠岸上床（方舟上放得下一張床）。', p.swimming ? 'You can’t sleep in the water; get ashore first.' : s0 && s0.kind === '方舟' ? (s0.bed ? 'Walk up to the bed (or face it) and press R.' : 'There’s no bed on board: select a bed, face an empty tile of the ark’s deck and press F to set one down, or go ashore to a bed.') : 'You can’t sleep on a skiff; go ashore to a bed (an ark has room for one).')); SFX.fail(); return; }   // v0.9.34 自查：原本游到床邊的水裡也睡得著
      if (!deck && !this.bedNear()) { this.message(tr('無床可臥。六團棉、兩塊木。', 'No bed to lie on. A bed takes six cotton and two wood.')); return; }
      if (deck && this.seaNear(SHEN_NEAR)) { this.message(tr('海上浮著一頭蜃，睡不安穩。先打退牠，或開遠一點。', 'A Shen is afloat nearby; you can’t sleep easy. Drive it off first, or sail farther away.')); SFX.fail(); return; }
      if ((p.fight && !p.fight.away) || p.trial) { this.message(tr(p.fight ? '兵戈未息，不得安眠。' : '試煉還沒完，睡不著。', p.fight ? 'The fighting isn’t over; no rest yet.' : 'The trial isn’t over; you can’t sleep.')); SFX.fail(); return; }
      if (p.chokeT > 0) { this.message(tr('喘不上氣（窒），睡不著。', 'You can’t catch your breath (choke); you can’t sleep.')); SFX.fail(); return; }   // v0.8.25   // v0.8.8；v0.8.10 戰事掛著、人在地界外睡得著（睡過去的時辰照樣算在外）
      if (!this.isNight()) { const t0 = this.dayT(); this.message(tr(t0 < this.dawnT() + 0.08 ? '天色已明，睡意全無。' : '白日不眠。', t0 < this.dawnT() + 0.08 ? 'Day has broken; you’re wide awake.' : 'No sleeping in broad daylight.')); return; }
      if (this.ents.ghostNear(p.x, p.y, 8) && !this.world.lightNear(p.x, p.y, 3) && !(deck && this.pearlShip())) { this.message(tr(deck ? '魄在近旁，難以成眠。船上帶著鮫珠，魄就近不了身；不然靠岸，床邊點一盞燈。' : '魄在近旁，難以成眠。床邊三格內點一盞燈，魄就近不了身。', deck ? 'A wraith is close by; you can’t sleep. With a jiaoren pearl on board, wraiths can’t come near; otherwise go ashore and light a lamp by your bed.' : 'A wraith is close by; you can’t sleep. Light a lamp within 3 tiles of your bed and wraiths can’t come near.')); SFX.fail(); return; }
      const w = this.world, t = this.dayT();
      if (!deck) p.bed = this.bedAt();   // 最近睡過的床（v0.8：囊滿時的要緊東西擱在它旁邊）；方舟上的床會漂走，不算（死了照舊回岸上那張床，v0.9.59）
      const d0 = Math.floor(w.time / DAY), late = t >= this.duskT(), slept = ((late ? 1 - t : 0) + CAL.dawn(late ? d0 + 1 : d0) - (late ? 0 : t) + 0.01) * DAY;   // 睡到那天的日出（照節氣，v0.9.17）
      const chuxiSleep = this.chuxiNight();   // 除夕夜（v0.9.73：要在睡過去之前看，睡醒已是元日）
      const mingSleep = this.mingOn();   // 明：月照進窗的屋裡睡，窗的好處加倍（v0.9.69；趁還沒睡過去看）
      w.time += slept;   // 晚上睡到次日清晨，凌晨睡到當日清晨
      if (p.azure) this.mendShips(slept);   // 睡過的這段，船也照樣回命
      for (let i = 0; i < 80; i++) w.step(p.x, p.y);
      const room = w.houseRoom(p.x, p.y), deco = this.decorSan(room), homeSan = room ? (room.kind === '居' ? HOME_SAN : 0) + deco.san : 0;   // 屋有其用（v0.9.26）：睡在居裡、屋裡有擺設；v0.9.30 照件數與擺法
      const win = this.windowShare(), bonus = this.windowBonus(win) * (mingSleep ? 2 : 1), san = U.r4(SLEEP_SAN * (1 + bonus) + homeSan);   // 窗多的屋子睡得舒坦
      p.warm = 100; p.sta = p.staMax; p.food = Math.max(0, p.food - 12 * this.diff.hunger); p.san = Math.min(100, p.san + san); p.hp = Math.min(p.hpMax, p.hp + 10);
      this.ents.list = this.ents.list.filter(e => '虎豹狼蛇蛛魄豬'.indexOf(e.type) < 0);
      this.gatherCompanions();
      const wasK = this.wakeK(); p.awake = 0; p.dozeT = 0; p.dozeAt = 0; p.wakeShown = 0;   // 不寐歸零（v0.9.59）
      if (chuxiSleep && p.yu && p.yu.shousui) p.yu.shousui.slept = 1;   // 除夕夜睡了就不算守歲（v0.9.66）
      this.stopQin();
      this.stats.nights++; p.warned = {};
      if (room) { this.ach('SHELTER'); if (room.kind === '居') this.ach('HOME'); }   // 成就（v0.9.54）
      if (bonus) p.sanBoostUntil = w.time + DAY;   // 窗夠的屋子睡過一覺：之後一整天愜意回得快 5%
      const yan = this.swallowVisit(win); if (yan) p.san = Math.min(100, p.san + yan);   // 春分「玄鳥至」（v0.9.19）
      this.toast(tr(yan ? '玄鳥至' : '一夜無夢', yan ? 'Swallows arrive' : 'A dreamless night'), tr('天亮了。愜意 +', 'Day breaks. Ease +') + this.shown('san', san) + tr((bonus ? '（窗是屋內面積的 ' + fmt(win * 100) + '%，多回 ' + Math.round(bonus * 100) + '%；今天一整天愜意回得快 5%）' : '') + (homeSan ? '（' + [room.kind === '居' ? '睡在居裡 +' + HOME_SAN : '', deco.san ? '屋裡擺設 ' + room.pieces + ' 件' + (room.fit ? '、擺得其所 ' + room.fit + ' 件' : '') + ' +' + deco.san + (deco.capped ? '（最多 +' + DECOR_CAP * DECOR_SAN + '）' : '') : ''].filter(Boolean).join('、') + '）' : '') + '。', (bonus ? ' (windows are ' + fmt(win * 100) + '% of the floor: ' + Math.round(bonus * 100) + '% more, and ease recovers 5% faster all day today)' : '') + (homeSan ? ' (' + [room.kind === '居' ? 'slept at home +' + HOME_SAN : '', deco.san ? EN.pl(room.pieces, 'furnishing') + (room.fit ? ', ' + room.fit + ' well placed' : '') + ' +' + deco.san + (deco.capped ? ' (at most +' + DECOR_CAP * DECOR_SAN + ')' : '') : ''].filter(Boolean).join(', ') + ')' : '') + '. ') + (yan ? tr('屋簷下有燕子銜泥築巢，春分了。愜意再 +', 'Swallows are building a mud nest under the eaves: it’s the Spring Equinox. Ease +') + this.shown('san', yan) + tr('。', '. ') : '') + tr(wasK ? '睡足了，倦意全消。' : '', wasK ? 'Fully rested; the weariness is gone.' : ''));
      this.save();
    }

    // ---------- 屋有其用（v0.9.26 使用者定）：自己蓋的三十八格以內的屋子照擺了什麼認居、丹房、倉；屋裡的擺設；門上的匾 ----------
    roomHere() { const p = this.player; return p.sailing || p.swimming ? null : this.world.houseRoom(p.x, p.y); }
    decorSan(r) {   // 屋有其序（v0.9.30）：擺設件數＋擺得其所的件數，封頂 DECOR_CAP
      if (!r) return { san: 0, capped: false }; const n = (r.pieces || 0) + (r.fit || 0);
      return { san: Math.min(DECOR_CAP, n) * DECOR_SAN, capped: n > DECOR_CAP };
    }
    granary(r) {   // 倉廩實（v0.9.30）：倉裡的櫃甕兩件以上、裝了的格子到四分之三
      if (!r || r.kind !== '倉') return null; const w = this.world, box = r.furn.filter(f => f[2] === '櫃' || f[2] === '甕'); if (box.length < 2) return { n: box.length, used: 0, cap: 0, full: false };
      let used = 0, cap = 0; for (const [x, y, ch] of box) { used += this.bagUsed(w.chests.get(U.key(x, y)) || []); cap += ch === '甕' ? JAR_SLOTS : CHEST_SLOTS; }
      return { n: box.length, used, cap, full: used >= cap * GRANARY_FULL };
    }
    roomLabel() {   // 狀態列地名後面寫屋子：· 「觀復」居
      const r = this.roomHere(); if (!r) return ''; const nm = this.world.roomPlaque(r);
      if (EN.on) return r.kind || nm ? ' · ' + ({ '居': 'home', '丹房': 'alchemy room', '倉': 'granary' }[r.kind] || 'house') + (nm ? ' “<span data-han>' + esc(nm) + '</span>”' : '') : '';   // v0.9.82：匾上的字照舊是漢字
      return r.kind || nm ? ' · ' + (nm ? '「' + nm + '」' : '') + (r.kind || '屋') : '';
    }
    roomTick() {   // 走進一間屋子：頭一回認出居、丹房、倉說一聲；門上有匾的，每天頭一回進門愜意 +1
      const p = this.player, w = this.world, at = p.x + ',' + p.y + ',' + w.ver + ',' + (p.sailing ? 1 : 0);
      if (this.roomAt === at) return; this.roomAt = at;
      const r = this.roomHere(), id = r ? r.id : null; if (id === this.roomId) return; this.roomId = id; if (!r) return;
      if (r.kind && !(p.tut || {})['room' + r.kind]) { (p.tut = p.tut || {})['room' + r.kind] = 1; this.toast(tr(ROOM_TEXT[r.kind][0], ROOM_TEXT[r.kind][1]), tr(ROOM_TEXT[r.kind][2], ROOM_TEXT[r.kind][3]), 10000); }
      else if (r.fit && !(p.tut || {}).roomFit) {   // 屋有其序（v0.9.30）：頭一回見到擺得其所的擺設說一聲
        (p.tut = p.tut || {}).roomFit = 1; const f = r.fitList[0], win = World.ROOM.byWindow.indexOf(f[2]) >= 0;
        this.toast(tr(win ? '明窗淨几' : '當門立屏', win ? 'Bright windows, clean tables' : 'A screen inside the door'), tr((win ? '這間屋裡的' + (f[2] === '盆' ? '盆景' : f[2]) + '靠著窗。「明窗淨几，筆硯紙墨，皆極精良，亦自是人生一樂。」（歐陽修〈試筆〉引蘇舜欽語）' : '這間屋裡的屏立在進門第二格，進門先繞過它。《論語·季氏》「蕭牆之內」，何晏《論語集解》引鄭玄：「蕭之言肅也。牆謂屏也。君臣相見之禮，至屏而加肅敬焉，是以謂之蕭牆。」') +
          '<br>擺得其所的擺設，睡一覺多算一件：几、案、盆景靠窗，屏立在門裡第二格（正對門或偏一格）。擺設加起來最多 +' + DECOR_CAP * DECOR_SAN + '。', (win ? 'The ' + tnT(f[2]) + ' in this house ' + (f[2] === '盆' ? 'stand' : 'stands') + ' by the window. 「明窗淨几，筆硯紙墨，皆極精良，亦自是人生一樂。」 — “A bright window and a clean table, with brush, inkstone, paper and ink all of the finest: that too is one of life’s joys.” (Su Shunqin, quoted in Ouyang Xiu’s Trying the Brush)' : 'The screen in this house stands on the second tile inside the door, so you walk around it as you come in. 「蕭牆之內」 — “within the xiao wall” (Analects, Ji Shi), on which He Yan’s Collected Explanations quotes Zheng Xuan: 「蕭之言肅也。牆謂屏也。君臣相見之禮，至屏而加肅敬焉，是以謂之蕭牆。」 — “Xiao means reverent; the wall means the screen. In the rite where lord and minister meet, one grows more reverent on reaching the screen, and so it is called the xiao wall.”') +
          '<br>Furnishings in their proper place count once more when you sleep: low tables, long tables and potted flowers by a window, a screen on the second tile inside the door (straight ahead or one tile off). Furnishings add at most +' + DECOR_CAP * DECOR_SAN + '.'), 12000);
      }
      const gr = this.granary(r);
      if (gr && gr.full && p.granDay !== this.day()) { p.granDay = this.day(); p.san = Math.min(100, p.san + GRANARY_SAN); this.message(tr('倉裡 ' + gr.n + ' 件櫃甕，裝了 ' + gr.used + '／' + gr.cap + ' 格。「倉廩實則知禮節，衣食足則知榮辱。」（《管子·牧民》）　愜意 +' + GRANARY_SAN + '。', 'The granary holds ' + gr.n + ' chests and jars, ' + gr.used + '/' + gr.cap + ' slots full. 「倉廩實則知禮節，衣食足則知榮辱。」 — “When the granaries are full, people know propriety; when food and clothing suffice, they know honour and shame.” (Guanzi) Ease +' + GRANARY_SAN + '.')); }
      const door = r.doors.find(k => w.plaques.has(k)); if (!door) return;
      const pd = p.plaqueDay || (p.plaqueDay = {}); if (pd[door] === this.day()) return; for (const q in pd) if (pd[q] !== this.day()) delete pd[q]; pd[door] = this.day();   // 記在人身上、存檔（v0.9.29 自查：讀檔再進門不再多領）
      const nm = w.plaques.get(door), pl = G.PLAQUES.find(q => q.nm === nm); p.san = Math.min(100, p.san + PLAQUE_SAN);
      this.message(tr('進門抬頭，「' + nm + '」——' + (pl ? pl.src : '') + '　愜意 +' + PLAQUE_SAN + '。', 'Coming in, you look up at <span data-han>' + nm + '</span>' + (pl ? ' — ' + tf(pl, 'src') : '') + ' Ease +' + PLAQUE_SAN + '.'));   // v0.9.88：英文寫英文出處（原本寫中文的 src），沒有出處不留兩個空白
    }
    hangPlaque(t) {   // 選中匾、面向門按 F：門後得是自己蓋的屋子；一間屋子掛一塊
      const w = this.world, k = U.key(t.x, t.y);
      if (w.get(t.x, t.y) !== '門') { this.message(tr('匾要掛在門上：面向自己蓋的屋子的「門」按 F。', 'A plaque hangs over a door: face the door of a house you built and press F.')); SFX.fail(); return; }
      const r = w.roomBy(t.x, t.y); if (!r) { this.message(tr('這扇門後面不是自己蓋的屋子（三十八格以內、四面是磚門窗），匾掛不上。', 'There’s no house of your own behind this door (38 tiles or smaller, walled with brick, doors and windows), so the plaque won’t go up.')); SFX.fail(); return; }
      const had = w.roomPlaque(r); if (had) { this.message(tr('這間屋子已經掛了「' + had + '」。拆了那扇門，匾會一起收回來。', 'This house already has a plaque: <span data-han>' + had + '</span>. Take down that door and the plaque comes back with it.')); SFX.fail(); return; }
      this.plaquePage(k, 0);
    }
    plaqueList() {   // 能挑的字：照這張紙的種子打亂，已經掛在別的門上的不再出
      const used = new Set(this.world.plaques.values());
      return G.PLAQUES.map((q, i) => [q, U.rand2(i, 31, this.seed)]).sort((a, b) => a[1] - b[1]).map(a => a[0]).filter(q => !used.has(q.nm));
    }
    plaquePage(k, page) {
      const all = this.plaqueList(); if (!all.length) { this.message(tr('古書裡挑得出的字都掛完了。', 'Every phrase from the old books has already been hung.')); SFX.fail(); return; }
      const n = Math.ceil(all.length / PLAQUE_PICK), pg = ((page % n) + n) % n, list = all.slice(pg * PLAQUE_PICK, pg * PLAQUE_PICK + PLAQUE_PICK);
      const choices = list.map(q => ({ label: q.nm, han: true, fn: () => this.hangOk(k, q) }));
      if (n > 1) choices.push({ label: tr('換一批', 'Another batch'), fn: () => this.plaquePage(k, pg + 1) });
      choices.push({ label: tr('先不掛', 'Don’t hang one'), fn: () => {} });
      this.talk(tr('題匾', 'Inscribe a plaque'), [tr('從古書裡挑兩個字題在匾上（第 ' + (pg + 1) + '／' + n + ' 批）：', 'Choose two characters from the old books to inscribe on the plaque (batch ' + (pg + 1) + '/' + n + '):')].concat(list.map(q => tr('<b>' + q.nm + '</b>　<span class="dim small">' + q.src + '</span>', '<b data-han>' + q.nm + '</b> <span class="dim small">' + tf(q, 'src') + '</span>'))), choices);
    }
    gotText(got) {   // 採到東西時飄的字（v0.9.86）：中文「+木×2 燧石」、英文「+wood ×2, flint」
      if (!EN.on) return '+' + got.join(' ');
      return '+' + got.map(g => { const m = /^(.+?)(?:×(\d+))?$/.exec(g); return m ? tn(m[1]) + (m[2] ? ' ×' + m[2] : '') : g; }).join(', ');
    }
    hangOk(k, q) {
      const w = this.world, [x, y] = U.unkey(k); if (w.get(x, y) !== '門' || !this.has('匾') || [...w.plaques.values()].includes(q.nm)) return;
      w.plaques.set(k, q.nm); this.removeItem('匾', 1); this.buildBag(); this.roomId = null; this.roomAt = null;   // 進門的愜意當天就算
      this.fx.push({ type: 'float', x, y, text: q.nm, color: G.INK.red, t: 0, dur: 1.4 }); SFX.write();
      this.message(tr('門上掛起「' + q.nm + '」——' + q.src, 'Over the door hangs <span data-han>' + q.nm + '</span>: 「' + q.src.replace(/（[^）]*）$/, '').replace(/。$/, '') + '。」 — ' + q.enSrc));   // v0.9.88：原文照留、出處寫英文
    }

    // ---------- 櫃 ----------
    // 櫃裡自動歸類（v0.4.13）：同名、沒耐久的疊先併在一起，再按類排（工具、衣甲、建材、食物、其餘材料），同類按筆畫、同名耐久多的在前
    sortChest(box) {
      const infs = new Set(box.filter(s => s.inf).map(s => s.n));   // 測試格：櫃裡也是無數個，同名的併進那一疊（v0.8.10）
      if (infs.size) for (let j = box.length - 1; j >= 0; j--) { const b = box[j]; if (infs.has(b.n) && !b.inf && b.dur === undefined && !b.store) box.splice(j, 1); }
      for (let i = 0; i < box.length; i++) {
        const a = box[i]; if (a.dur !== undefined || a.store || this.aged(a.n) || a.inf) continue;   // 果與五穀（v0.9.19）不併，每顆的日子才留得住
        for (let j = box.length - 1; j > i; j--) { const b = box[j]; if (b.n !== a.n || b.dur !== undefined || b.store || this.aged(b.n) || b.inf || (b.q || '') !== (a.q || '')) continue; const k = Math.min(b.c, STACK - a.c); a.c += k; b.c -= k; if (b.c <= 0) box.splice(j, 1); }
      }
      const cls = (s) => { const it = G.item(s.n) || {}; return it.tool ? 0 : (it.slot || it.kind === 'wear') ? 1 : (it.tile || it.kind === 'build' || it.ship || (DB[s.n] && DB[s.n].kind === 'object' && DB[s.n].place)) ? 2 : it.food ? 3 : 4; };
      const key = (s) => [cls(s), (G.item(s.n) || {}).s || 0, s.n, -(s.dur === undefined ? 1e9 : s.dur)];
      box.sort((a, b) => { const ka = key(a), kb = key(b); for (let i = 0; i < 4; i++) { if (ka[i] < kb[i]) return -1; if (ka[i] > kb[i]) return 1; } return 0; });
      return box;
    }
    // 甕（v0.9.21）：每過一日，甕裡的果的日子跟著往後挪一日（不醉），穀挪半日（變陳慢一半）——日子記在每一顆上，拿出來照挪過的算
    jarAge(n) {
      if (!(n > 0)) return; const w = this.world;
      for (const [k, box] of w.chests) { const [x, y] = U.unkey(k), ch = w.get(x, y); if (ch !== '甕' && !(ch === '櫃' && w.roomBy(x, y, '倉'))) continue;   // 倉裡的櫃（v0.9.26）跟甕一樣
        const qun = ch === '甕' && this.qunAt(x, y);   // 囷（v0.9.69）：穀不變陳
        for (const s of box) { if (!this.aged(s.n) || s.inf) continue; const ds = this.fruitDays(s);
          if (s.n === '果') { for (let i = 0; i < ds.length; i++) ds[i] += n; }
          else if (qun) { for (let i = 0; i < ds.length; i++) ds[i] += n; }
          else { s.half = (s.half || 0) + n; const sh = Math.floor(s.half / 2); s.half -= sh * 2; if (sh) for (let i = 0; i < ds.length; i++) ds[i] += sh; } } }
    }
    openChest(t) {
      this.chestAt = U.key(t.x, t.y);
      if (!this.world.chests.has(this.chestAt)) this.world.chests.set(this.chestAt, []);
      this.sortChest(this.world.chests.get(this.chestAt));
      const jar = this.world.get(t.x, t.y) === '甕', store = !jar && this.world.roomBy(t.x, t.y, '倉'); $('chest-title').textContent = tr(jar ? '甕' : store ? '櫃（倉）' : '櫃', jar ? 'Storage jar' : store ? 'Chest (granary)' : 'Chest'); $('chest-in').textContent = tr(jar ? '甕裡（只裝吃的；穀變陳慢一半，果不醉）' : store ? '櫃裡（在倉裡：穀變陳慢一半，果不醉）' : '櫃裡', jar ? 'In the jar (food only; grain ages half as fast, fruit doesn’t ferment)' : store ? 'In the chest (in a granary: grain ages half as fast, fruit doesn’t ferment)' : 'In the chest');
      $('chest').classList.remove('hidden'); this.keys.clear(); this.buildChest();
    }
    chestKind() { if (!this.chestAt) return '櫃'; const [x, y] = U.unkey(this.chestAt); return this.world.get(x, y) === '甕' ? '甕' : '櫃'; }
    chestCap() { return this.chestKind() === '甕' ? JAR_SLOTS : CHEST_SLOTS; }
    jarFood(n) { const it = G.item(n) || {}; return !!(it.food || it.seed) && !this.isShip(n); }   // 甕只裝吃的（v0.9.21）
    closeChest() { $('chest').classList.add('hidden'); this.chestAt = null; }
    takeChest() {        // 連裡面的東西一起拆下（東西記在囊裡那個「櫃」上，重放回去就還在）；拆回不長膽氣
      const k = this.chestAt; if (!k) return;
      const box = this.world.chests.get(k) || [], p = this.player;
      const kind = this.chestKind();
      if (box.length ? this.bagUsed() >= this.slots() : !this.canAdd(kind, 1)) { this.message(tr('囊已滿。', 'Your bag is full.')); SFX.fail(); return; }
      const [x, y] = U.unkey(k);
      if (!this.takeOk) { this.askTake({ x, y }, kind, () => this.confirmed(() => this.takeChest())); return; }
      this.world.set(x, y, '白'); this.world.chests.delete(k);
      if (box.length) this.addItem(kind, 1, { store: box }); else this.addItem(kind, 1);
      this.closeChest(); this.buildBag(); this.message(tr(box.length ? '拆下了' + kind + '，裡面 ' + box.length + ' 樣東西還在' + kind + '裡。' : '拆下了' + kind + '。', box.length ? 'Took down the ' + tn(kind) + ' with its contents (' + EN.pl(box.length, 'stack') + ') still inside.' : 'Took down the ' + tn(kind) + '.')); SFX.absorb();
    }
    buildChest() {
      const box = this.world.chests.get(this.chestAt) || [], p = this.player;
      const mk = (s, i, from) => {
        const el = document.createElement('div'), span = s ? this.spanOf(s.n) : 1; el.className = 'slot bag' + (s ? '' : ' empty') + (span > 1 ? ' wide ship' : '');
        if (span > 1) el.style.setProperty('--span', span);
        if (s) { el.innerHTML = (span > 1 ? '<span class="shipname" data-han>' + s.n + '</span>' : '<span class="ch' + (s.n.length > 1 ? ' word' : '') + '" data-han>' + s.n + '</span>') + '<span class="cost">' + (span > 1 ? tr(['', '', '兩', '三', '四', '五'][span] + '格', span + ' slots') : s.n === '麻布包' ? tr('油 ', 'fat ', '油 ') + (s.oil || 0) + '/' + OIL_PER_BAG : this.durText(s)) + '</span>'; el.title = tr(G.item(s.n).flavor + (s.store && s.store.length ? '\n裡面：' + s.store.map(x => x.n + '×' + x.c).join('、') : ''), this.tipOf(s.n) + (s.store && s.store.length ? '\nInside: ' + s.store.map(x => tn(x.n) + ' ×' + x.c).join(', ') : '')); }
        el.addEventListener('mousedown', (ev) => { ev.stopPropagation(); if (!s) return; this.moveStack(from, i); });
        return el;
      };
      const fill = (el, list, cap, from) => { el.innerHTML = ''; const n = list.length + Math.max(0, cap - this.bagUsed(list)); for (let i = 0; i < n; i++) el.appendChild(mk(list[i], i, from)); };   // 船佔幾格就少幾個空格
      fill($('chest-grid'), box, this.chestCap(), 'chest'); fill($('chest-bag'), p.bag, this.slots(), 'bag');
    }
    moveStack(from, i) {
      const box = this.world.chests.get(this.chestAt), p = this.player;
      if (!box) return;
      if (from === 'chest') {
        const s = box[i]; if (!s) return;
        const ds = this.aged(s.n) ? this.fruitDays(s).slice() : undefined;
        const left = this.addItem(s.n, s.c, { dur: s.dur, wm: s.wm, fuel: s.fuel, ds, store: s.store, oil: s.oil, inf: s.inf, ship: s.ship, rg: s.rg, rf: s.rf, q: s.q, silk: s.silk });   // 裝著東西的櫃、灶：裡面的跟著回囊；麻布包連油一起
        if (left > 0) { s.c = left; if (ds) s.ds = ds.slice(ds.length - left); this.message(tr(this.isShip(s.n) ? '船艙滿了（最多帶 ' + HOLD_MAX + ' 艘）。' : '囊裡放不下這麼多。', this.isShip(s.n) ? 'The hold is full (at most ' + HOLD_MAX + ' boats).' : 'Your bag can’t hold that many.')); } else box.splice(i, 1);
      } else {
        const s = p.bag[i]; if (!s) return;
        if (this.chestKind() === '甕' && !this.jarFood(s.n)) { this.message(tr('甕只裝吃的。', 'A storage jar holds only food.')); SFX.fail(); return; }
        if (this.bagUsed(box) + this.spanOf(s.n) > this.chestCap()) { this.message(tr(this.spanOf(s.n) > 1 ? '櫃裡放不下這艘' + s.n + '（要 ' + this.spanOf(s.n) + ' 格）。' : this.chestKind() + '滿了。', this.spanOf(s.n) > 1 ? 'This ' + tn(s.n) + ' won’t fit in the chest (it takes ' + this.spanOf(s.n) + ' slots).' : 'The ' + tn(this.chestKind()) + ' is full.')); return; }
        box.push(s); p.bag.splice(i, 1); if (p.sel >= p.bag.length) p.sel = Math.max(0, p.bag.length - 1); this.barSig = ''; this.sortChest(box);
      }
      SFX.write(); this.buildChest(); this.buildBag();
    }

    // ---------- 船 ----------
    board(t) {   // 上船：踩上去的那格（或面向的那格）就是你在船上站的位置（v0.8.17）
      const rec = this.world.shipAt(t.x, t.y); if (!rec) return;
      if (this.demoNoSea(tr('上不了船', 'you can’t board a boat'))) return;   // v0.9.38
      if (this.level() < SEA_WARN_LEVEL) { this.askSea(rec, t); return; }
      this.doBoard(rec, t);
    }
    askSea(rec, at) {
      this.seaAsk = rec; this.seaAt = at || null; this.paused = true; this.keys.clear(); this.action = null;
      const a = this.shipSkulls(rec);
      $('seaask-text').innerHTML = tr('<b>建議卅一重、帶上神兵再下海。</b>你的膽氣第 ' + this.level() + ' 重；卅一重可鑄九閽鳴雷與燭龍焚溟，海裡的蜃只怕燭龍焚溟。<br>海上有蜃：命 ' + this.bigHp(DB['蜃'].hp) + '，撞船一下二十五，吐海霧；船毀了只有六十息游上岸。' + (a.length ? '這艘' + rec.kind + '船頭有' + a.map(x => x[0]).join('、') + '鎮著，最久到 ' + this.wardDaysOf(rec) + ' 日後。' : '這艘' + rec.kind + '船頭沒有首骨。') + '<br>真的要出海？', '<b>Best to reach courage tier 31 and carry a divine weapon before going to sea.</b> You are at courage tier ' + this.level() + '; at tier 31 you can forge the Thunder of the Nine Gates and Zhulong’s Sea Fire, and the Shen of the sea fear only Zhulong’s Sea Fire.<br>Shen roam the sea: life ' + this.bigHp(DB['蜃'].hp) + ', 25 damage each time one rams your boat, and they breathe sea fog; if your boat is wrecked, you have only 60 seconds to swim ashore. ' + (a.length ? 'This ' + tn(rec.kind) + '’s prow is warded by ' + a.map(x => tn(x[0])).join(', ') + ', for up to ' + EN.pl(this.wardDaysOf(rec), 'more day') + '.' : 'This ' + tn(rec.kind) + ' has no skull on its prow.') + '<br>Really put out to sea?');
      $('seaask').classList.remove('hidden');
    }
    closeSea() { $('seaask').classList.add('hidden'); this.seaAsk = null; this.paused = false; }
    seaGo() { const rec = this.seaAsk, at = this.seaAt; this.closeSea(); if (rec && rec.cells && this.world.ships.get(U.key(rec.cells[0][0], rec.cells[0][1])) === rec) this.doBoard(rec, at); }
    doBoard(rec, at) {
      const p = this.player, w = this.world, [ax, ay] = rec.cells[0];     // 船開走了，水面還原；船的命與船頭首骨跟著人走
      if (!this.fightShip(rec)) { this.message(this.shipLimitText()); SFX.fail(); return; }   // 洞庭這一場最多三艘（v0.8.16）
      const xs = rec.cells.map(c => c[0]), ys = rec.cells.map(c => c[1]), dist = (c) => U.cheb(c[0], c[1], p.x, p.y);
      const on = at && rec.cells.some(([x, y]) => x === at.x && y === at.y) ? [at.x, at.y] : rec.cells.slice().sort((a, b) => dist(a) - dist(b))[0];   // 站上踩的那格；沒指定就最近的一格
      w.removeShip(w.shipCells.get(U.key(ax, ay)) || U.key(ax, ay));
      p.ship = { kind: rec.kind, hp: rec.hp, skulls: this.shipSkulls(rec), repairs: rec.repairs || 0, fid: rec.fid, dir: World.shipDir(rec), x0: Math.min(...xs), y0: Math.min(...ys), t: rec.t, bed: rec.bed };
      p.fromX = p.x; p.fromY = p.y; p.x = on[0]; p.y = on[1]; p.moveT = 0.2; p.stepDur = 0.2; p.sailing = true; p.shipMove = false;
      if (p.swimming) { p.swimming = false; p.swimT = 0; p.deploy = null; }   // 游到停著的船邊爬上去
      this.offBed();   // 踩上的那格是床：站到旁邊（v0.9.59）
      this.toast(tr('上了' + rec.kind, 'Aboard the ' + tn(rec.kind)), tr(this.shipText(p.ship) + '。WASD 在船上走，1 左、2 上、3 下、4 右開船；走上岸就下船，船停在原地。深水亦可渡，海上有' + (G.GEN >= 3 ? '大陸與島' : '外島') + (G.GEN >= 2 ? '、孤嶼' : '') + '可登，開出這張紙的邊便渡海而去。海上有蜃。', this.shipText(p.ship) + '. WASD walks on deck; 1 (left), 2 (up), 3 (down) and 4 (right) sail the boat. Step ashore to disembark; the boat stays where it is. Deep water can be crossed, and there are ' + (G.GEN >= 3 ? 'continents and islands' : 'outer islands') + (G.GEN >= 2 ? ' and islets' : '') + ' to land on; sail off the edge of this paper to cross the sea for good. Shen roam the sea.'));
    }
    paperOut(x, y) { const R = G.WORLD_R; return Math.max(0, -R - x, x - R + 1) + Math.max(0, -R - y, y - R + 1); }   // 出了紙幾格（v0.9.34；紙是 [−R, R) 見方）
    crossSea() {
      const p = this.player; p.crossed = true; this.paused = true;
      $('voyage-text').innerHTML = tr('第 ' + this.day() + ' 日，你駕著自己造的船，開出了這張紙。<br>膽氣第 ' + (this.test ? '∞' : this.level()) + ' 重 · 睡過 ' + this.stats.nights + ' 夜 · 讀了 ' + this.stats.read + ' 處 · 死過 ' + p.deaths + ' 次。', 'On day ' + this.day() + ', you sailed off the edge of this paper in a boat you built yourself.<br>Courage tier ' + (this.test ? '∞' : this.level()) + ' · ' + EN.pl(this.stats.nights, 'night') + ' slept · ' + EN.pl(this.stats.read, 'inscription') + ' read · ' + EN.pl(p.deaths, 'death') + '.');
      $('voyage').classList.remove('hidden');
      this.save();
    }

    // ---------- 探索 ----------
    landIsle(isl) {      // 第一次登上一座外島（v0.7）：記下來、長膽氣、告訴玩家這是哪種島
      const p = this.player; p.isles = p.isles || {}; p.isles[isl.id] = 1;
      const n = Object.keys(p.isles).length, gain = this.addCourage(ISLE_COUR, 'isle'), gt = this.isleGate(isl);
      const what = tr({ '漠': '大漠黃沙：白天力不回、夜裡冷；綠洲有池水椰棗。', '火': '火山：熔岩燙人、兩格內暖；岩裡有黑曜石。', '川': '河湖縱橫，水是淡的，林木茂密。', '雪': '冰雪寒地：山腹有洞窟（要帶光），山腳有溫泉。', '青': '尋常的山林田野。' }[isl.kind], { '漠': 'Desert sands: stamina won’t recover by day and the nights are cold; oases have pools and date palms.', '火': 'A volcano: lava burns, but warms you within 2 tiles; there is obsidian in the rock.', '川': 'Rivers and lakes everywhere, fresh water and thick woods.', '雪': 'A frozen land: caves in the mountainsides (bring a light), hot springs at their feet.', '青': 'Ordinary hills, woods and fields.' }[isl.kind]);
      this.toast(tr('登上' + isl.name + '（第 ' + n + ' 座）', 'Landed on ' + tn(isl.name) + ' (your ' + EN.nth(n) + ' island)'), what + (gain > 0 ? tr(' 膽氣 +', ' Courage +') + fmt(this.shown('isle', gain)) + tr('。', '.', '。') : '') + this.gateNews(gt), 7000); SFX.learn();
    }
    enterZone(z) {       // 第一次到四方地界的一處（v0.8.4）：記下來、長膽氣、說這是哪裡；v0.8.21 立傳送點
      const p = this.player; p.zones = p.zones || {}; p.zones[z.id] = 1;
      const gain = this.addCourage(ISLE_COUR, 'isle'), gt = G.GEN >= 3 ? null : this.zoneGate(z);   // v0.8.27 第三版：傳送點在地界外那一圈，不在島心
      this.toast(tr((z.type === 'deep' || z.type === 'lake' ? '到了' : '登上') + z.name, (z.type === 'deep' || z.type === 'lake' ? 'Reached ' : 'Landed on ') + tn(z.name)), tr(ZONE_TEXT[z.id][0], EN.full(z.name) + ' — ' + ZONE_TEXT[z.id][1]) + (gain > 0 ? tr(' 膽氣 +', ' Courage +') + fmt(this.shown('isle', gain)) + tr('。', '.', '。') : '') + this.gateNews(gt), 8000); SFX.learn();
    }
    // ---------- v0.8.27 第三版：陸塊與取名（使用者定：一千二百格以上的陸地才有名字、膽氣、傳送點，名字盡量讓玩家取） ----------
    landMass(m) {        // 第一次登上一塊陸地：記下來、請玩家挑個名字（v0.8.28 使用者定：不打字，從系統給的地名裡挑；v0.8.29 不再長膽氣）
      const p = this.player; p.masses = p.masses || {}; p.masses[m.id] = 1; p.massOrder = p.massOrder || []; if (p.massOrder.indexOf(m.id) < 0) p.massOrder.push(m.id);   // massOrder：發現的先後（物件的數字鍵會照大小排）
      const n = p.massOrder.length, rg = G.regionAt(p.x, p.y, this.seed);   // v0.8.29 使用者定：大陸塊不給膽氣（膽氣在傳送點）
      this.askName({ kind: 'mass', id: m.id, title: tr('登上第 ' + n + ' 塊陸地', 'You land on landmass no. ' + n), text: () => tr('這塊陸地約 ' + this.areaText(m.area) + '，腳下是' + rg.name + '。給它挑個名字：', 'This land is about ' + this.areaText(m.area) + '; underfoot is ' + tn(rg.name).replace(/^(?!the )/, 'the ') + '. Choose a name for it:') });   // v0.9.87 英文（原本漏了）
      SFX.learn();
    }
    areaText(a) { if (EN.on) return a >= 1e6 ? (Math.round(a / 1e5) / 10) + ' million tiles' : (a >= 1e4 ? Math.round(a / 1e3) * 1e3 : Math.round(a / 100) * 100).toLocaleString('en') + ' tiles'; return a >= 1e6 ? (Math.round(a / 1e5) / 10) + ' 百萬格' : a >= 1e4 ? Math.round(a / 1e3) / 10 + ' 萬格' : Math.round(a / 100) * 100 + ' 格'; }
    massDefault(m) {     // 沒挑過名字的（挑到一半存檔關掉）先叫地名池裡第一個沒用過的；池子用完了照地貌
      const used = this.namesUsed(), free = G.namePools(this.seed).mass.find(n => !used.has(n)); if (free) return free;
      const base = (MASS_KIND_NAME[G.regionAt(m.cx, m.cy, this.seed).kind] || '青') + (m.area >= 1e5 ? '洲' : '島');
      for (let i = 1; ; i++) { const nm = base + (i > 1 ? '二三四五六七八九十'.charAt(i - 2) || String(i) : ''); if (!used.has(nm)) return nm; }
    }
    massName(id) { const p = this.player, nm = (p.massNames || {})[id]; if (nm) return nm; const m = G.masses(this.seed).list[id]; return m ? this.massDefault(m) : '無名之地'; }
    namesUsed() { const p = this.player, s = new Set(Object.values(p.massNames || {})); for (const t of Object.values(p.gates || {})) if (t.nm) s.add(t.nm); return s; }   // 陸塊與傳送點用過的名字（不重複）
    // ---------- v0.8.28 取名框：系統照主題生成地名（glyphs.js 的 namePools，陸塊、陸上、海上各一池，都比這張紙上的數目多），玩家挑一個 ----------
    askName(req) {       // req：{ kind: 'mass'|'land'|'sea', id（陸塊）或 key（傳送點）, title, text（字串或函式，輪到才寫） }；一次只開一個，其餘排隊
      (this.nameQueue = this.nameQueue || []).push(req); if (!this.naming) this.nextName();
    }
    nextName() {
      const req = (this.nameQueue || []).shift();
      if (!req) { $('namebox').classList.add('hidden'); this.naming = null; this.paused = false; return; }
      this.naming = Object.assign(req, { page: 0 }); this.paused = true; this.keys.clear(); this.action = null; if (this.stopWalk) this.stopWalk();
      $('name-title').textContent = req.title; $('name-text').textContent = typeof req.text === 'function' ? req.text() : req.text;
      this.namePage(); $('namebox').classList.remove('hidden');
    }
    nameChoices() {      // 這一批：池子裡沒用過的，NAME_PICK 個一批；用完了接回第一批
      const t = this.naming, used = this.namesUsed(), free = G.namePools(this.seed)[t.kind].filter(n => !used.has(n));
      if (!free.length) { const base = t.kind === 'sea' ? '海津' : t.kind === 'land' ? '建木' : '新洲'; for (let i = 2; ; i++) { const nm = base + ('二三四五六七八九十'.charAt(i - 2) || String(i)); if (!used.has(nm)) return { list: [nm], pages: 1 }; } }
      const pages = Math.ceil(free.length / NAME_PICK), pg = t.page % pages; return { list: free.slice(pg * NAME_PICK, pg * NAME_PICK + NAME_PICK), pages };
    }
    namePage() {
      const c = this.nameChoices(); this.naming.list = c.list;
      $('name-opts').innerHTML = c.list.map((n, i) => '<button data-n="' + i + '"><kbd>' + NAME_KEY_LABEL[i] + '</kbd> ' + (EN.on ? '<b>' + tn(n) + '</b> <small class="gloss">(<span data-han>' + n + '</span>' + (EN.gloss(n) ? ', ' + EN.gloss(n) : '') + ')</small>' : n) + '</button>').join('');   // v0.9.85 英文：英文名＋（漢字, 說明）
      $('name-opts').querySelectorAll('button[data-n]').forEach(b => b.addEventListener('click', () => this.nameOk(+b.dataset.n)));
      $('name-more').disabled = c.pages <= 1;
    }
    nameMore() { if (!this.naming) return; this.naming.page++; this.namePage(); }   // 換一批
    nameOk(i) {          // 挑了第 i 個（不給就是第一個）
      const t = this.naming; if (!t) return; const p = this.player, nm = (t.list || [])[i | 0] || (t.list || [])[0]; if (!nm) return;
      let what = '';
      if (t.kind === 'mass') { p.massNames = p.massNames || {}; p.massNames[t.id] = nm; what = tr('這塊陸地叫「' + nm + '」', 'This land is now called <span data-han>' + nm + '</span>'); }
      else { const g = (p.gates || {})[t.key]; if (g) g.nm = nm; what = tr((t.kind === 'sea' ? '這處海津叫「' : '這棵' + (g ? g.name : '建木') + '叫「') + nm + '」', (t.kind === 'sea' ? 'This sea ford' : 'This ' + tn(g ? g.name : '建木')) + ' is now called <span data-han>' + nm + '</span>'); }
      this.toast(what, tr(t.kind === 'mass' ? '狀態列、大地圖都寫這個名字。' : '傳送的清單裡寫這個名字。', t.kind === 'mass' ? 'The status bar and the big map use this name.' : 'The waypoint list uses this name.'), 5000);
      this.nextName(); this.save();
    }
    nameResume() {       // 讀檔：挑名字挑到一半關掉的，再問一次
      const p = this.player;
      for (const id of p.massOrder || []) if (!(p.massNames || {})[id]) { const m = G.masses(this.seed).list[id]; if (m) this.askName({ kind: 'mass', id, title: tr('這塊陸地還沒有名字', 'This land has no name yet'), text: tr('約 ' + this.areaText(m.area) + '。給它挑個名字：', 'About ' + (Math.round(m.area / (m.area >= 1e4 ? 1000 : 100)) * (m.area >= 1e4 ? 1000 : 100)).toLocaleString('en-US') + ' tiles. Pick a name for it:') }); }
      for (const [k, g] of Object.entries(p.gates || {})) if (g.net !== undefined && !g.nm && g.place !== '原點') this.askName({ kind: g.water ? 'sea' : 'land', key: k, title: tr('這處傳送點還沒有名字', 'This waypoint has no name yet'), text: tr((g.water ? '海上的一處海津' : '一棵' + g.name) + '（' + this.gateHint(g) + '）。給它挑個名字：', (g.water ? 'A sea ford' : EN.cap(EN.a(tn(g.name)))) + ' (' + this.gateHint(g) + '). Pick a name for it:') });
    }
    // 傳送點網：生成時就擺好（glyphs.js 的 gateNet），走近點亮；海上的要選一艘船才傳得過去
    netGates() {
      const p = this.player; p.gates = p.gates || {};
      for (const g of G.gateNet(this.seed).list) { if (p.gates['n:' + g.id] || U.cheb(g.x, g.y, p.x, p.y) > GATE_LIGHT) continue; this.lightGate(g, true); }
    }
    lightGate(g, say) {
      const p = this.player, k = 'n:' + g.id; p.gates = p.gates || {}; if (p.gates[k]) return k;
      const z = g.home ? null : G.zones(this.seed).find(o => { const d = Math.hypot(g.x - o.x, g.y - o.y), T = G.zoneTerr(o); return d >= T && d <= T + G.GATE_RING; }) || null, sea = g.type === 'sea';   // 地界外那一圈（照距離，一圈一到兩個）
      const place = g.home ? '原點' : z ? z.name + (sea ? '外的海上' : '外') : sea ? '海上，原點' + this.dirName(g.x, g.y, true) + '約 ' + Math.max(10, Math.round(Math.hypot(g.x, g.y) / 10) * 10) + ' 格' : '';
      const fixed = z && !Object.values(p.gates).some(t => t.ring === z.id);   // v0.8.29 使用者定：地界外那一圈第一個點亮的就叫地界的名字，第二個才挑
      p.gates[k] = { x: g.x, y: g.y, name: GATE_NAMES[g.glyph] || '建木', place, water: sea || undefined, mass: !sea && !g.home && !z && g.mass !== null ? g.mass : undefined, net: g.id, ring: z ? z.id : undefined, nm: fixed ? z.name : undefined };
      if (say && !g.home) {   // v0.8.28 使用者定：每點亮一處（原點那處不算）長膽氣（v0.8.29 改 +6、廿二重後也給），再請你給它挑個名字
        const t = p.gates[k], credit = (p.gateCredit || 0) > 0, gain = credit ? 0 : this.addCourage(GATE_COUR, 'gate');   // v0.9.5：搬到新紙以前點亮過的那幾處，重點不再給膽氣
        if (credit) p.gateCredit--;
        if (fixed) { this.toast(tr('點亮了一處傳送點：' + z.name, 'Waypoint lit: ' + tn(z.name)), tr((sea ? '海上的一處海津' : '一棵' + t.name) + '，在' + z.name + '外，就叫「' + z.name + '」。', (sea ? 'A sea ford' : EN.cap(EN.a(tn(t.name)))) + ' outside ' + tn(z.name) + ', named after it. ') + (gain > 0 ? tr('膽氣 +', 'Courage +') + fmt(this.shown('gate', gain)) + tr('。', '. ') : '') + tr('往後在惜字亭或建木、扶桑、若木前按 E，寫「' + z.name + '」就傳得到' + (sea ? '——要撐一艘船過去' : '') + '。', 'From now on, press E at the Pavilion of Cherished Words or at a Jianmu, Fusang or Ruomu tree and write its name to travel here' + (sea ? ' — you’ll need to bring a boat' : '') + '.'), 8000); SFX.learn(); return k; }
        this.askName({ kind: sea ? 'sea' : 'land', key: k, title: tr('點亮了一處傳送點', 'Waypoint lit'), text: () => tr((sea ? '海上的一處海津' : '一棵' + t.name) + '（' + this.gateHint(t) + '）。', (sea ? 'A sea ford' : EN.cap(EN.a(tn(t.name)))) + ' (' + this.gateHint(t) + '). ') + (gain > 0 ? tr('膽氣 +', 'Courage +') + fmt(this.shown('gate', gain)) + tr('。', '. ') : '') + tr('往後在惜字亭或建木、扶桑、若木前按 E，寫這個地名就傳得到' + (sea ? '——傳到海上要撐一艘船過去' : '') + '。給這裡挑個名字：', 'From now on, press E at the Pavilion of Cherished Words or at a Jianmu, Fusang or Ruomu tree and write this name to travel here' + (sea ? ' — to travel onto the sea you’ll need to bring a boat' : '') + '. Pick a name for this place:') });
        SFX.learn();
      }
      return k;
    }
    netGateAt(x, y) { if (G.GEN < 3) return null; const g = G.gateNet(this.seed).list.find(o => o.type === 'land' && o.x === x && o.y === y); return g ? this.lightGate(g, true) : null; }
    gatePlace(t) { return !t ? '' : t.nm || (t.mass !== undefined ? this.massName(t.mass) : t.place); }   // v0.8.28：挑過名字的寫名字
    waterWord(t) { const z = t && t.zid ? G.zones(this.seed).find(o => o.id === t.zid) : null; return z && z.type === 'lake' ? '湖上' : '海上'; }   // 洞庭是湖
    gateLabel(t) { if (EN.on) { const h = !t.nm ? '' : t.ring && t.place && t.place.indexOf(t.nm) === 0 ? '地界' + t.place.slice(t.nm.length) : this.gateHint(t), pl = EN.cap(tn(this.gatePlace(t))); return t.water ? pl + ' (' + (h && h !== '海上' ? tn(h) + ', ' : (this.waterWord(t) === '湖上' ? 'on the lake, ' : 'at sea, ')) + 'needs a boat)' : pl + ' · ' + tn(t.name) + (h ? ' (' + tn(h) + ')' : ''); }   // v0.9.84 英文
      const h = !t.nm ? '' : t.ring && t.place && t.place.indexOf(t.nm) === 0 ? '地界' + t.place.slice(t.nm.length) : this.gateHint(t); return t.water ? this.gatePlace(t) + '（' + (h && h !== '海上' ? h + '，' : this.waterWord(t) + '，') + '要撐船）' : this.gatePlace(t) + '的' + t.name + (h ? '（' + h + '）' : ''); }   // 傳送清單上的一列（v0.8.28）；地界外那一圈第一個叫地界的名字，括號裡就不再寫一次（v0.8.29）
    gateHint(t) { return !t ? '' : t.mass !== undefined ? this.massName(t.mass) + '上' : t.place || (t.water ? '海上' : ''); }   // 在哪裡：陸塊、地界外、海上
    // ---------- 傳送（v0.8.21 使用者定） ----------
    gateName(zid) { return GATE_EAST.indexOf(zid) >= 0 ? '扶桑' : GATE_WEST.indexOf(zid) >= 0 ? '若木' : '建木'; }
    gateSpot(cx, cy, maxR) {   // 島心附近一格平地：自己與四周八格都走得過、不是水；離島心至少四格（神獸站在島心）
      const w = this.world, p = this.player, open = (x, y) => { const d = DB[w.get(x, y)]; return !!d && d.walk > 0 && d.kind !== 'water' && d.kind !== 'object' && d.kind !== 'place' && !d.bog && !w.shipCells.has(U.key(x, y)); };
      const ok = (x, y) => { if (Math.hypot(x - cx, y - cy) < 4 || !open(x, y) || w.stele(x, y) || this.ents.at(x, y) || (x === p.x && y === p.y)) return false; for (const [dx, dy] of N8) if (!open(x + dx, y + dy)) return false; return true; };
      return this.nearestTile(Math.round(cx), Math.round(cy), ok, maxR);
    }
    placeGate(key, name, place, cx, cy, maxR, water, zid) {
      const p = this.player; p.gates = p.gates || {}; if (p.gates[key]) return p.gates[key];
      if (water) return (p.gates[key] = { x: Math.round(cx), y: Math.round(cy), name: '水上', place, water: true, zid });
      const at = this.gateSpot(cx, cy, maxR); if (!at) return null;
      this.world.set(at[0], at[1], GATE_GLYPH[name]); return (p.gates[key] = { x: at[0], y: at[1], name, place, zid });
    }
    zoneGate(z) { return this.placeGate('z:' + z.id, this.gateName(z.id), z.name, z.x, z.y, z.solid || z.r, z.type === 'deep' || z.type === 'lake', z.id); }
    isleGate(isl) { return this.placeGate('i:' + isl.id, '建木', isl.name, isl.cx, isl.cy, Math.ceil(isl.R)); }
    gateNews(g) { return !g ? '' : tr(g.water ? '<br>這裡全是水：往後在惜字亭或建木、扶桑、若木前按 E，寫「' + g.place + '」就傳得到這片水的正中（要從船艙選一艘船，符紙一、力十、飽八）。' : '<br>島心附近立起了一棵' + g.name + '：往後在惜字亭或任何一棵前按 E，寫一個到過的地名就傳得過去（符紙一、力十、飽八）。', g.water ? '<br>All water here: from now on, press E at the Pavilion of Cherished Words or at a Jianmu, Fusang or Ruomu tree and write ' + tn(g.place) + ' to travel to the middle of this water (choose a boat from your hold; 1 talisman paper, stamina 10, food 8).' : '<br>' + EN.cap(EN.a(tn(g.name))) + ' has risen near the heart of the island: from now on, press E at the Pavilion of Cherished Words or at any such tree and write a place you’ve been to travel there (1 talisman paper, stamina 10, food 8).'); }
    gateKeyAt(x, y) { const g = this.player.gates || {}; return Object.keys(g).find(k => !g[k].water && g[k].x === x && g[k].y === y) || null; }
    gateShut(g) { return g.zid && BOSSES[g.zid] && !((this.player.bosses || {})[g.zid]) ? tr('還沒斃' + BOSSES[g.zid].zone + '，傳不進牠的地界', 'You haven’t slain ' + tn(BOSSES[g.zid].zone) + ', so you can’t travel into its territory') : ''; }   // 還沒斃的大魔王的地界傳不進去
    gateBlock() {   // 現在傳不傳得了
      const p = this.player;
      if (p.fight && !p.fight.away) return tr('魔王戰中，傳不了。', 'You can’t travel during a demon fight.');
      if (p.trial) return tr('試煉中，傳不了。', 'You can’t travel during a trial.');
      if (p.swimming) return tr('人在水裡，傳不了。', 'You can’t travel from the water.');
      if (p.sailing) return tr('在船上傳不了，先上岸。', 'You can’t travel from a boat; go ashore first.');
      if (!this.test && this.count('符紙') < 1) return tr('沒有符紙。竹二、麻布一、煤一、花一做得出兩張（製作欄「材料」）。', 'No talisman paper. Two bamboo, one hemp cloth, one coal and one flower make two sheets (Materials in the crafting panel).');
      if (!this.test && (p.sta < GATE_COST.sta || p.food < GATE_COST.food)) return tr('力氣或飽不夠：傳一次要力 ' + GATE_COST.sta + '、飽 ' + GATE_COST.food + '。', 'Not enough stamina or food: each trip takes stamina ' + GATE_COST.sta + ' and food ' + GATE_COST.food + '.');
      return '';
    }
    openTele(from) {     // from：'home'（惜字亭）或某棵樹的 key
      const p = this.player, g = p.gates || {}, here = { x: p.x, y: p.y };
      const rows = [];
      if (from !== 'home' && p.pavilion) rows.push({ key: 'home', label: tr('惜字亭（家）', 'Pavilion of Cherished Words (home)'), d: Math.hypot(p.pavilion.x - here.x, p.pavilion.y - here.y) });
      for (const k of Object.keys(g)) { if (k === from) continue; const t = g[k]; rows.push({ key: k, label: this.gateLabel(t), d: Math.hypot(t.x - here.x, t.y - here.y), shut: this.gateShut(t), zone: k[0] === 'z' }); }
      rows.sort((a, b) => (a.key === 'home' ? -1 : 0) - (b.key === 'home' ? -1 : 0) || (b.zone ? 1 : 0) - (a.zone ? 1 : 0) || a.d - b.d);
      const block = this.gateBlock();
      $('tele-note').textContent = block || tr('寫一個到過的地名，紙一摺就到了那裡：符紙一張、力 ' + GATE_COST.sta + '、飽 ' + GATE_COST.food + '（囊裡符紙 ' + num(this.count('符紙')) + ' 張）。', 'Write the name of a place you’ve been, and with one fold of the paper you’re there: one sheet of talisman paper, stamina ' + GATE_COST.sta + ', food ' + GATE_COST.food + ' (talisman paper in your bag: ' + num(this.count('符紙')) + ').');
      $('tele-list').innerHTML = rows.length ? rows.map(r => '<button data-k="' + r.key + '"' + (block || r.shut ? ' disabled' : '') + '><span class="ch">' + r.label + '</span> <small>' + (r.shut || tr('約 ' + Math.max(10, Math.round(r.d / 10) * 10) + ' 格', 'about ' + Math.max(10, Math.round(r.d / 10) * 10) + ' tiles')) + '</small></button>').join('') : '<span class="shelfslot empty">' + tr('還沒有別的傳送點：傳送點一開始就立在各處，走到三格內就點亮。', 'No other waypoints yet: waypoints stand all over the paper from the start and light up when you come within 3 tiles.') + '</span>';
      $('tele-list').querySelectorAll('button[data-k]').forEach(b => b.addEventListener('click', () => this.teleTo(b.dataset.k)));
      this.teleOpen = true; $('tele').classList.remove('hidden'); this.keys.clear(); this.action = null; if (this.stopWalk) this.stopWalk();
    }
    closeTele() { $('tele').classList.add('hidden'); this.teleOpen = false; }
    teleTo(key) {
      const p = this.player, g = key === 'home' ? (p.pavilion ? { x: p.pavilion.x, y: p.pavilion.y, place: '惜字亭' } : null) : (p.gates || {})[key];
      if (!g) return; const block = this.gateBlock() || (key !== 'home' && this.gateShut(g)); if (block) { this.message(block); SFX.fail(); return; }
      if (g.mass !== undefined) g.place = this.gatePlace(g);   // v0.8.27：陸塊改過名，地名跟著改
      if (g.water) {   // 傳到水上：先選船，不選就不傳（使用者定）
        const h = p.hold || []; this.closeTele();
        if (!h.length) { this.toast(tr('沒帶船，傳不到' + this.waterWord(g), 'No boat, so you can’t travel onto the water'), tr('「' + g.place + '」在水上：船艙裡沒有船，這一趟沒傳（符紙、力、飽都沒耗）。', EN.cap(tn(g.place)) + ' is on the water and your hold has no boat, so you didn’t go (no talisman paper, stamina or food used).'), 7000); SFX.fail(); return; }   // v0.8.28 使用者定：沒帶船直接橫幅說傳不了
        this.talk(tr('撐不撐船？', 'Take a boat?'), [tr('「' + g.place + '」在水上，傳過去是水的正中，得撐一艘船：選船艙裡的一艘，到了就放下水、你站在船上。不撐就不傳。', EN.cap(tn(g.place)) + ' is on the water, and you would arrive in the middle of it, so you need a boat: choose one from your hold, and on arrival it goes into the water with you standing on it. No boat, no travel.')], h.map(st => ({ label: tr('撐' + st.n + '（命 ' + Math.round(st.ship && st.ship.hp !== undefined ? st.ship.hp : G.SHIPS[st.n].hp) + '）', 'Take the ' + tn(st.n) + ' (life ' + Math.round(st.ship && st.ship.hp !== undefined ? st.ship.hp : G.SHIPS[st.n].hp) + ')'), fn: () => this.doTele(key, g, st) })).concat([{ label: tr('不撐，不傳', 'No boat, don’t go'), fn: null }]));
        return;
      }
      this.closeTele(); this.doTele(key, g, null);
    }
    doTele(key, g, st) {
      const p = this.player, w = this.world, block = this.gateBlock(); if (block) { this.message(block); SFX.fail(); return; }
      let at = null, r = null;
      if (g.water) {   // 水的正中找放得下船身的地方
        if (!st || !(p.hold || []).includes(st)) return;
        for (let rr = 0; rr <= 40 && !r; rr++) for (const dir of ['h', 'v']) { const spot = this.nearestTile(g.x, g.y, (x, y) => Math.max(Math.abs(x - g.x), Math.abs(y - g.y)) <= rr && w.shipFits(st.n, x, y, (a, b) => this.shipWater(a, b), dir), rr); if (spot && !r) r = { dir, x0: spot[0], y0: spot[1] }; }
        if (!r) { this.message(tr(g.place + '的水面上放不下這艘船。', 'There’s no room on the water at ' + tn(g.place) + ' for this boat.')); SFX.fail(); return; }
        const cap = this.shipCapNote(r.x0, r.y0); if (cap) this.toast(tr('船太多了', 'Too many boats'), cap, 8000);
      } else {
        const free = (x, y) => { const d = w.info(x, y); return d.walk > 0 && d.kind !== 'water' && d.kind !== 'object' && d.kind !== 'place' && !d.bog && !this.ents.at(x, y); };
        at = this.nearestTile(g.x, g.y, (x, y) => (x !== g.x || y !== g.y) && free(x, y), 6); if (!at) { this.message(tr('那裡沒有站的地方。', 'There’s nowhere to stand there.')); SFX.fail(); return; }
      }
      if (!this.test) { this.removeItem('符紙', 1); p.sta = Math.max(0, p.sta - GATE_COST.sta); p.food = Math.max(0, p.food - GATE_COST.food); }
      const from = { x: p.x, y: p.y }; this.stopWalk(); this.closeShipUI && this.shipUIOpen && this.closeShipUI();
      if (r) {
        this.shipCap(r.x0, r.y0); this.takeStack(st); p.holdSel = -1;
        p.sailing = true; p.swimming = false; p.ship = Object.assign(this.newShipFrom(st, st.n), r, { t: U.r4(w.time) }); p.shipMove = false;
        at = [r.x0, r.y0];
      }
      p.x = p.rx = p.fromX = at[0]; p.y = p.ry = p.fromY = at[1]; p.moveT = 0; this.ents.px = p.x; this.ents.py = p.y;
      if (!r) { p.fx = Math.sign(g.x - p.x); p.fy = Math.sign(g.y - p.y); }
      this.renderer.shake = 0.3; SFX.learn(); this.barSig = ''; this.buildBag(); this.holdSig = ''; this.gatherCompanions();   // 馴鷹跟著到（v0.9.29 自查）
      this.toast(tr('寫「' + g.place + '」', 'You write: ' + tn(g.place)), tr('紙一摺，你從約 ' + Math.round(Math.hypot(from.x - p.x, from.y - p.y)) + ' 格外到了' + g.place + (r ? '，' + st.n + '放下了水，你站在船上' : '') + '。' + (this.test ? '（測試格不耗符紙與力飽）' : '符紙 −1、力 −' + GATE_COST.sta + '、飽 −' + GATE_COST.food + '。'), 'The paper folds, and you cross about ' + Math.round(Math.hypot(from.x - p.x, from.y - p.y)) + ' tiles to ' + tn(g.place) + (r ? '; your ' + tn(st.n) + ' is on the water and you stand on deck' : '') + '. ' + (this.test ? '(The test slot uses no talisman paper, stamina or food.)' : 'Talisman paper −1, stamina −' + GATE_COST.sta + ', food −' + GATE_COST.food + '.')), 7000);
      this.save();
    }
    gatesFill() {   // 舊存檔：到過的地界與外島，讀檔時補立傳送點（v0.8.21）；v0.8.27 第三版：原點那一處一開始就亮著
      const p = this.player;
      if (G.GEN >= 3) { const h = G.gateNet(this.seed).list.find(g => g.home); if (h) this.lightGate(h, false); return; }
      for (const z of G.zones(this.seed)) if ((p.zones || {})[z.id]) this.zoneGate(z);
      for (const id of Object.keys(p.isles || {})) { const [ci, cj] = id.split(',').map(Number), isl = G.isleAt(ci, cj, this.seed); if (isl) this.isleGate(isl); }
    }
    nestHints() {   // v0.8.19 使用者定：第一趟的指路——離一處巢穴還遠（NEST_HINT_R 或地界的兩倍）就說一聲在哪個方位、是誰的；大地圖上畫一圈
      const p = this.player; p.nestHints = p.nestHints || {};
      for (const z of G.zones(this.seed)) {
        if (p.nestHints[z.id] || (p.zones || {})[z.id]) continue;
        const ground = BOSSES[z.id] ? BOSSES[z.id].r : (z.ext || z.r), r = Math.max(nestHintR(), 2 * ground), d = Math.hypot(p.x - z.x, p.y - z.y);
        if (d > r) continue;
        p.nestHints[z.id] = 1; const dir = this.dirName(z.x - p.x, z.y - p.y);
        this.toast(tr(z.name + '在' + dir, EN.cap(tn(z.name)) + ' lies to the ' + dir), tr('往' + dir + '約 ' + Math.max(10, Math.round(d / 10) * 10) + ' 格，是' + z.id + '的巢穴（' + z.name + '）。大地圖上畫了一圈。', 'About ' + Math.max(10, Math.round(d / 10) * 10) + ' tiles to the ' + dir + ' lies the lair of ' + tn(z.id) + ' (' + tn(z.name) + '). It’s circled on the big map.'), 9000); SFX.learn();
      }
    }
    zoneName() { const z = G.zoneAt(this.player.x, this.player.y, this.seed); return z ? z.name : ''; }
    placeName() {   // v0.8.26 孤嶼；v0.8.27 第三版：陸塊（一千二百格以上）寫名字，再寫地域
      const p = this.player, z = G.zoneAt(p.x, p.y, this.seed), ch0 = this.world.get(p.x, p.y), bio = EN.on ? G.biomeNameEn(ch0) : G.biomeName(ch0);   // v0.9.82 英文
      if (z) return tn(z.name) + ' · ' + bio;
      if (this.inCun(p.x, p.y)) return tn('村') + ' · ' + bio;   // v0.9.69 村地（村井方圓二十格）
      if (this.northSea(p.x, p.y) && DB[this.world.get(p.x, p.y)].kind === 'water') return tn('北冥') + ' · ' + bio;   // v0.9.21
      if (this.southSea(p.x, p.y) && DB[this.world.get(p.x, p.y)].kind === 'water') return tn('南冥') + ' · ' + bio;   // v0.9.26
      if (G.GEN >= 3) { const m = G.massAt(p.x, p.y, this.seed), rg = G.isleOf(p.x, p.y, this.seed); if (m && m.area > G.MASS_MIN && !m.home && !m.zone) return tn(this.massName(m.id)) + ' · ' + (rg ? tn(rg.name) + ' · ' : '') + bio; return (G.skerryOf(p.x, p.y, this.seed) ? tn('孤嶼') + ' · ' : '') + bio; }
      const isl = G.isleOf(p.x, p.y, this.seed), sk = isl ? null : G.skerryOf(p.x, p.y, this.seed); return (isl ? tn(isl.name) + ' · ' : sk ? tn('孤嶼') + ' · ' : '') + bio;
    }
    discover(pl) {
      const p = this.player;
      if (p.places[pl.id]) return;
      p.places[pl.id] = 1;
      this.toast(tr('發現：' + pl.name, 'Found: ' + (pl.en || tnT(pl.name))), tr(pl.name === '燈' ? '最遠的燈，在島外。' : '去看看。', pl.name === '燈' ? 'The farthest lamp, out beyond the island.' : 'Go and take a look.'));
      SFX.learn();
    }
    readPlace(pl) {
      const p = this.player, w = this.world, first = p.places[pl.id] !== 2;
      p.places[pl.id] = 2;
      $('read-title').textContent = tr(pl.name, EN.cap(tf(pl, 'name')));
      $('read-text').textContent = tf(pl, 'text'); $('read').querySelector('.panel').classList.remove('rubbing');
      $('read').classList.remove('hidden');
      this.keys.clear(); this.rainRead();   // 晴耕雨讀（v0.9.19）
      if (pl.effect === 'well' && pl.drank !== this.day()) { pl.drank = this.day(); p.hp = Math.min(p.hpMax, p.hp + 15); this.message(tr('井水清冽，命 +15。', 'The well water is cool and clear. Life +15.')); }
      if (pl.effect === 'well') this.cunWellRead();   // 井裡有水，水裡有月，月裡有字（v0.9.69）
      if (pl.effect === 'raft' && !p.raftTaken) { if (this.addItem('竹筏', 1) === 0) { p.raftTaken = true; this.toast(tr('船裡有一隻竹筏', 'A bamboo raft in the boat'), tr('囊中有筏，可行於淺水。', 'With a raft in your bag you can cross shallow water.')); } else this.message(tr('囊滿了，筏子先留在船裡。', 'Your bag is full; the raft stays in the boat for now.')); }
      if (pl.effect === 'scale' && !p.scaleTaken && !p.azure) {   // v0.8：龍不在洞裡了，留一片青鱗指向東海
        p.scaleTaken = true; const at = this.stashItem('青鱗', 1);
        this.toast(tr('黑處只剩一片鱗', 'Only a scale left in the dark'), tr('龍往東海去了。本島往東約三百八十格的深海上，青龍盤著' + (at ? '（囊滿了，青鱗用小囊包著擱在' + at.where + '）' : '') + '。除蜃得蜃殘體，九塊加海水瓶三、淡水瓶一在鼎裡熬成蜃珠，帶著去求教。大地圖上標了牠的所在。', 'The dragon has gone to the East Sea. About 380 tiles east of the home island, over deep water, the Azure Dragon lies coiled' + (at ? ' (your bag is full; the azure scale is wrapped in a small bag and left ' + at.where + ')' : '') + '. Slay Shen for Shen remains; nine of them, with three bottles of seawater and one of fresh water, are simmered into a mirage pearl in a cauldron. Bring it and learn from it. The big map marks where the dragon is.'), 10000);
      }
      if (!first) { this.buildBag(); return; }
      this.stats.read++; p.san = Math.min(100, p.san + this.sanUp(10)); this.addCourage(10);
      if (pl.effect === 'reveal') { w.revealAll(pl.x, pl.y); this.toast(tr('看見整座本島', 'The whole home island in view'), tr('本島的一切都畫到地圖上了。按 M 看。', 'Everything on the home island is now on your map. Press M to look.')); }
      else if (pl.effect === 'bricks') { const a1 = this.giveNear('磚', 6), a2 = this.giveNear('石子', 3); this.toast(tr('錯字砌的磚', 'Bricks of miswritten characters'), tr('磚 ×6、石子 ×3。' + (a1 || a2 ? '囊滿了，放不下的用小囊包著擱在' + (a1 || a2).where + '。' : ''), 'Bricks ×6, pebbles ×3.' + (a1 || a2 ? ' Your bag is full; what didn’t fit is wrapped in a small bag and left ' + (a1 || a2).where + '.' : ''))); }
      else if (pl.effect === 'end') {
        const n = w.places.filter(x => p.places[x.id] === 2).length;
        if (n >= w.places.length) { p.finished = true; this.toast(tr('你讀完了這張紙', 'You’ve read this whole paper'), tr('第 ' + this.day() + ' 日。島上八處，你都去過了。', 'Day ' + this.day() + '. You’ve been to all eight places on the island.'), 9000); }
        else this.toast(tr('燈', 'The lighthouse'), tr('還有 ' + (w.places.length - n) + ' 處沒讀。', EN.pl(w.places.length - n, 'place') + ' still unread.'), 6000);
      }
      SFX.learn(); this.buildBag(); this.save();
    }
    closeRead() { $('read').classList.add('hidden'); }
    learnAsk(k, grant) {   // 求教之前問一聲（v0.8.22 使用者定）：寫明得到什麼、十字星不是非拿不可；附生存之道與成就兩個鈕，回來再按 E
      const L = { azure: ['青龍', '蜃珠', '龍魂', '修蛇', tr('行船的水性：孤帆、方舟自己慢慢回命（' + SHIP_MEND_DAYS + ' 日回滿，停著的也回）；落了水倒數慢四分之一，游泳的減益減半', 'seamanship: skiffs and arks slowly mend themselves (fully in ' + EN.pl(SHIP_MEND_DAYS, 'day') + ', even while moored), and when you fall in the water the countdown runs a quarter slower and the swimming penalties are halved')],
        bai: ['白虎', '虎符', '虎魄', '封豨', tr('抗震：從地面傳來的震，傷害少四分之一', 'steadiness: quakes through the ground do a quarter less damage')], zhu: ['朱雀', '朱羽', '鳳翎', '大風', tr('氣順：鎖喉的窒、心慌的心，傷害都少四分之一', 'steady breath: the choke of a stranglehold and the dread of a racing heart both do a quarter less damage')] }[k];
      this.talk(tr('求教' + L[0], 'Learn from ' + tn(L[0])), [tr('「把' + L[1] + '給我，我教你。」', '“Give me the ' + tn(L[1]) + ', and I will teach you.”'),
        tr('求教得' + L[4] + '。初履、人間難度下，打' + L[3] + '那一場牠還會來護駕（靠了牠就不算獨力）。', 'It will teach you ' + L[4] + '. On First Steps and Mortal Realm it will also come to guard you in the fight with ' + tn(L[3]) + ' (lean on it, and the fight no longer counts as alone).'),
        tr('魂環的' + L[2] + '上會多一顆<b>十字星</b>（' + L[2] + '本身要斃了' + L[3] + '才亮）。十字星不是非拿不可——聽說誰都不靠、只靠自己的人，會遇上一件好事。', 'A <b>cross-star</b> will appear on the ' + tn(L[2]) + ' in your soul ring (the ' + tn(L[2]) + ' itself lights up only once you slay ' + tn(L[3]) + '). You don’t have to take the cross-star: they say that those who rely on no one but themselves meet with something good.'),
        tr('確定要領？想先翻翻生存之道、戰績也行，回來再按 E。', 'Take it? You can look through The Way to Survive or your deeds first, then come back and press E.')],
        [{ label: tr('領取', 'Accept'), fn: grant }, { label: tr('看生存之道', 'The Way to Survive'), fn: () => $('help').classList.remove('hidden') }, { label: tr('看戰績', 'Deeds'), fn: () => this.openFeats() }, { label: tr('先不', 'Not now'), fn: () => this.message(tr(L[0] + '看著你，不說話。' + L[1] + '還在你囊裡。', EN.cap(tn(L[0])) + ' looks at you and says nothing. The ' + tn(L[1]) + ' is still in your bag.')) }]);
    }
    fuAlive() {          // 「服了？服了！」現在還做得到嗎（第十六頓增益前要按兩次，只在還做得到時問）
      const p = this.player, bs = p.bosses || {}, three = Object.keys(RING);
      return !!p.hardOnly && !['azure', 'bai', 'zhu'].some(k => p[k]) && !three.some(id => bs[id] && bs[id].jing !== false) && !this.xuanLayers() && p.jingFor !== '共工' && p.gongLost !== 'jing' && !bs['共工'] && (p.mealN || 0) <= MEAL_FU_CAP;
    }
    teaseHtml() {        // 成就頁的謎（v0.8.22 一句；v0.8.23 使用者定：條件列出來，讓人猜是不是那個藏著的大結局）：○ 還做得到、● 做到了、✕ 已經不行了
      const p = this.player, bs = p.bosses || {}, three = Object.keys(RING), withJing = three.some(id => bs[id] && bs[id].jing !== false), xs = three.filter(id => bs[id] && bs[id].jing === false).length, stars = ['azure', 'bai', 'zhu'].filter(k => p[k]).length;
      const row = (st, text, note) => '<li class="' + st + '"><b>' + ({ ok: '○', done: '●', no: '✕' })[st] + '</b>' + text + (note ? '<i>' + note + '</i>' : '') + '</li>';
      return tr('<p class="tease">如果誰都不靠、只靠自己，會有什麼好事發生？</p><p class="dim small">有人說，做到底下這幾件事的人，會遇上一件好事。是不是最後藏著的那一件，誰也說不準。</p><ul class="tease-list">', '<p class="tease">If you rely on no one but yourself, what good thing might happen?</p><p class="dim small">Some say that whoever does all of the things below will meet with something good. Whether it is the last thing hidden at the very end, no one can say.</p><ul class="tease-list">')
        + row(p.hardOnly ? 'ok' : 'no', tr('從頭到尾都選宗師', 'Play on Grandmaster from start to finish'), tr(p.hardOnly ? '到現在都是' : '換過難度了', p.hardOnly ? 'so far, yes' : 'difficulty was changed'))
        + row(stars ? 'no' : 'ok', tr('三顆十字星，一顆也不拿', 'Take none of the three cross-stars'), tr(stars ? '拿了 ' + stars + ' 顆' : '', stars ? 'took ' + stars : ''))
        + row(withJing ? 'no' : xs === 3 ? 'done' : 'ok', tr('三隻大魔王，都不拿牠的經就斃', 'Slay all three great demons without their scrolls'), tr(withJing ? '有一隻是拿著經斃的' : xs + '／3', withJing ? 'one was slain with its scroll' : xs + '/3'))
        + row(this.xuanLayers() ? 'no' : 'ok', tr('玄甲，一層也不披', 'Wear not a single layer of Black Shell'), tr(this.xuanLayers() ? '披了 ' + this.xuanLayers() + ' 層' : '', this.xuanLayers() ? 'wearing ' + EN.pl(this.xuanLayers(), 'layer') : ''))   // v0.8.34 使用者定：拿了玄甲就沒有這個成就
        + row((p.mealN || 0) > MEAL_FU_CAP ? 'no' : 'ok', tr('一頓的增益（烤奇魚、五穀的菜），最多吃十五頓', 'Eat no more than 15 meal buffs (grilled rare fish, dishes of the five grains)'), tr('吃了 ' + (p.mealN || 0) + '／' + MEAL_FU_CAP, 'eaten ' + (p.mealN || 0) + '/' + MEAL_FU_CAP))   // v0.9.19 使用者定
        + row(p.jingFor === '共工' || p.gongLost === 'jing' ? 'no' : 'ok', tr('共工那一卷（立極），也不取', 'Leave Gonggong’s scroll (the Pillar Scroll) untaken too'))
        + row((p.bosses || {})['共工'] ? 'done' : 'ok', tr('斃了共工', 'Slay Gonggong'), (p.bosses || {})['共工'] ? '' : '') + '</ul>';
    }
    openFeats() { $('map').classList.add('hidden'); $('craft').classList.add('hidden'); this.journalTab = 'see'; const el = $('journal'); el.classList.remove('hidden'); this.keys.clear(); this.renderJournal(); const h = $('j-feats'); if (h) h.scrollIntoView({ block: 'start' }); }   // 見聞錄翻到成就那一段
    // v0.8 求教東海青龍：囊裡有蜃珠就收下，教你行船的水性（船自己回命）；v0.8.2 起不再放小龍，改亮魂環那三分之一並給水性；沒有蜃珠就打發你先去除蜃
    askAzure() {
      const p = this.player;
      if (p.azure) { this.message(tr('青龍：「去吧。海上有難，我記得你。」', 'The Azure Dragon: “Go. If trouble finds you at sea, I will remember you.”')); return; }
      if (!this.has('蜃珠')) { this.toast(tr('青龍', 'The Azure Dragon'), tr('「' + (this.has('青鱗') ? '你帶著我的鱗來了。' : '') + '拿一顆蜃珠來，我才信你出得了遠海。」除蜃得蜃殘體，九塊加海水瓶三、淡水瓶一，在火旺的鼎裡熬成蜃珠' + (this.has('蜃殘體') ? '（囊裡有蜃殘體 ' + this.count('蜃殘體') + ' 塊）' : '') + '。', '“' + (this.has('青鱗') ? 'You’ve brought my scale. ' : '') + 'Bring me a mirage pearl, and I’ll believe you can reach the far seas.” Slay Shen for Shen remains; nine of them, with three bottles of seawater and one of fresh water, are simmered into a mirage pearl in a cauldron over a strong fire' + (this.has('蜃殘體') ? ' (you have ' + this.count('蜃殘體') + ' Shen remains)' : '') + '.'), 9000); SFX.fail(); return; }
      this.learnAsk('azure', () => {
        if (p.azure || !this.has('蜃珠')) return;
        this.removeItem('蜃珠', 1); if (this.has('青鱗')) this.removeItem('青鱗', 1);
        p.azure = true; p.scaleTaken = true; p.dragon = false; this.courSig = '';
        this.toast(tr('求教青龍', 'Learning from the Azure Dragon'), tr('青龍收下蜃珠，教你行船的水性：孤帆、方舟自己慢慢回命（' + SHIP_MEND_DAYS + ' 日回滿，停著的也回）；落了水也撐得久些（倒數慢四分之一）。右上角魂環的龍魂上多了一顆十字星。', 'The Azure Dragon accepts the mirage pearl and teaches you the ways of the water: skiffs and arks slowly mend themselves (fully in ' + EN.pl(SHIP_MEND_DAYS, 'day') + ', even when moored), and you last longer in the sea (the countdown runs a quarter slower). A cross-star appears on the Dragon Soul of the soul ring, top right.'), 12000);
        SFX.learn(); this.buildBag(); this.save();
      });
    }
    askPhoenix() {       // 朱雀（v0.8.6）：拿朱羽求教，教你氣順（窒與心少四分之一）；v0.8.22 起先問一聲，魂環的鳳翎上多一顆十字星
      const p = this.player;
      if (p.zhu) { this.message(tr('朱雀：「去吧。氣喘不上來的時候，慢慢吸。」', 'The Vermilion Bird: “Go. When you can’t catch your breath, breathe in slowly.”')); return; }
      if (!this.has('朱羽')) { this.toast(tr('朱雀', 'The Vermilion Bird'), tr('「拿朱羽來。」斃蠱雕得蠱雕殘體，九塊加精煤一、火蝕一（燧石、火把、油脂一份），在火旺的鼎裡煉成朱羽' + (this.has('蠱雕殘體') ? '（囊裡有蠱雕殘體 ' + this.count('蠱雕殘體') + ' 塊）' : '（蠱雕在南邊的海上）') + '。', '“Bring me a vermilion plume.” Slay Gudiao for Gudiao remains; nine of them, with one refined coal and one sealed flame (flint, a torch and a portion of fat), are refined into a vermilion plume in a cauldron over a strong fire' + (this.has('蠱雕殘體') ? ' (you have ' + this.count('蠱雕殘體') + ' Gudiao remains)' : ' (Gudiao fly over the southern seas)') + '.'), 9000); SFX.fail(); return; }
      this.learnAsk('zhu', () => {
        if (p.zhu || !this.has('朱羽')) return;
        this.removeItem('朱羽', 1);
        p.zhu = true; this.courSig = '';
        this.toast(tr('求教朱雀', 'Learning from the Vermilion Bird'), tr('朱雀收下朱羽，教你氣順：鎖喉的窒、心慌的心，傷害都少四分之一。右上角魂環的鳳翎上多了一顆十字星。', 'The Vermilion Bird accepts the vermilion plume and teaches you steady breath: damage from choking and from dread is cut by a quarter. A cross-star appears on the Phoenix Plume of the soul ring, top right.'), 10000);
        SFX.learn(); this.buildBag(); this.save();
      });
    }
    askTiger() {         // 白虎（v0.8.5）：拿虎符求教，教你抗震（震的傷害少四分之一）；v0.8.22 起先問一聲，魂環的虎魄上多一顆十字星
      const p = this.player;
      if (p.bai) { this.message(tr('白虎：「去吧。地動的時候，站穩。」', 'The White Tiger: “Go. When the earth shakes, stand firm.”')); return; }
      if (!this.has('虎符')) { this.toast(tr('白虎', 'The White Tiger'), tr('「拿虎符來。」斃鑿齒得鑿齒殘體，九塊加鐵三、鎢鋼一，在火旺的鼎裡鑄成虎符' + (this.has('鑿齒殘體') ? '（囊裡有鑿齒殘體 ' + this.count('鑿齒殘體') + ' 塊）' : '（鑿齒在西邊的陸上，本島以西一百九十格外）') + '。', '“Bring me a tiger tally.” Slay Zaochi for Zaochi remains; nine of them, with three iron and one tungsten steel, are cast into a tiger tally in a cauldron over a strong fire' + (this.has('鑿齒殘體') ? ' (you have ' + this.count('鑿齒殘體') + ' Zaochi remains)' : ' (Zaochi roam the western lands, more than 190 tiles west of the home island)') + '.'), 9000); SFX.fail(); return; }
      this.learnAsk('bai', () => {
        if (p.bai || !this.has('虎符')) return;
        this.removeItem('虎符', 1);
        p.bai = true; this.courSig = '';
        this.toast(tr('求教白虎', 'Learning from the White Tiger'), tr('白虎收下虎符，教你抗震：從地面傳來的震，傷害少四分之一（站在台、棧或船上本來就不受）。右上角魂環的虎魄上多了一顆十字星。', 'The White Tiger accepts the tiger tally and teaches you to withstand quakes: quake damage through the ground is cut by a quarter (on a platform, boardwalk or boat you don’t take it anyway). A cross-star appears on the Tiger Spirit of the soul ring, top right.'), 10000);
        SFX.learn(); this.buildBag(); this.save();
      });
    }
    // 囊放不下的要緊東西（青鱗、蜃珠，v0.8 使用者定）：用小囊包著，擱在最近睡過的床邊；沒睡過床就擱在床邊，沒床就擱在最近的空地。
    // 放進囊裡回 null；擱下了回 { x, y, where }。床邊已經有小囊就裝進同一個
    stashItem(name, n) {
      const left = this.addItem(name, n); if (!left) return null;
      return this.dropSack([{ n: name, c: left }]);
    }
    giveNear(name, n, opts) {   // 給東西：囊放不下的，用小囊包著擱在腳邊（v0.8.8：囊滿時不再憑空消失）；都進了囊就回 null
      const left = this.addItem(name, n, opts); if (!left) return null;
      return this.dropSack([Object.assign({ n: name, c: left }, opts || {})], true);
    }
    dropSack(entries, here, near) {   // 一包東西直接擱進床邊的小囊（不先試囊）；同名的併在一起。here：擱在腳邊（身旁已有小囊就併進去）；near：沒床時擱在這附近（v0.9.5 搬家用出生點）
      const p = this.player, w = this.world, bed = here ? null : [p.bed, p.home].find(b => b && w.get(b.x, b.y) === '床') || null;
      const free = (x, y) => { const d = w.info(x, y); return d.walk > 0 && d.kind !== 'object' && d.kind !== 'place' && !w.stele(x, y) && DB[w.raw(x, y)].kind !== 'water' && w.raw(x, y) !== '灘' && !this.ents.at(x, y) && !(x === p.x && y === p.y); };
      const from = bed || near || p; let spot = null;
      for (const [dx, dy] of N8) if (w.get(from.x + dx, from.y + dy) === '囊') { spot = [from.x + dx, from.y + dy]; break; }
      if (!spot) spot = this.nearestTile(from.x, from.y, free, 60) || this.nearestTile(this.spawn.x, this.spawn.y, free, 60) || [this.spawn.x, this.spawn.y];
      const k = U.key(spot[0], spot[1]), list = w.get(spot[0], spot[1]) === '囊' ? (w.bags.get(k) || []) : [];
      for (const e of entries) { const it = G.item(e.n), same = !(it && (it.single || it.dur)) && e.dur === undefined && !e.store && list.find(x => x.n === e.n && x.dur === undefined && !x.store); if (same) same.c += e.c; else list.push(e); }   // 裝著東西的不併（v0.8.15 自查）
      w.set(spot[0], spot[1], '囊'); w.bags.set(k, list);
      return { x: spot[0], y: spot[1], where: tr(bed ? '床邊' : near && !here ? '出生的地方附近' : here && U.cheb(spot[0], spot[1], p.x, p.y) <= 2 ? '腳邊' : '最近的空地上', bed ? 'by your bed' : near && !here ? 'near where you started' : here && U.cheb(spot[0], spot[1], p.x, p.y) <= 2 ? 'at your feet' : 'on the nearest open ground') };
    }
    readStele(t) {
      const p = this.player, s = this.world.stele(t.x, t.y), k = U.key(t.x, t.y);
      if (!s && p.gongStele && p.gongStele.x === t.x && p.gongStele.y === t.y) { this.readPillarStele(); return; }   // 天柱下的碑（v0.9.13）
      if (!s) return;
      if (p.readSteles.indexOf(k) < 0) { p.readSteles.push(k); p.staMax = Math.min(200, p.staMax + 10); this.toast(tr('讀碑有得', 'Learned from the stele'), tr('力氣上限 +10（' + p.staMax + '）', 'Max stamina +10 (' + p.staMax + ')')); }
      this.toast(tr('碑文', 'Stele'), tf(s, 'hint'), 9000);
    }
    roadLine(t) {   // 門指的路：最近一處還沒進去過的地標（v0.9.73 從 askRoad 拆出來，村門的話也用）
      const p = this.player, w = this.world;
      let best = null, bd = Infinity;
      for (const pl of w.places) { if (p.places[pl.id] === 2) continue; const d = U.dist(t.x, t.y, pl.x, pl.y); if (d < bd) { bd = d; best = pl; } }
      if (!best) return tr('門說：八處你都去過了。', 'The door says: you have been to all eight places.');
      const dx = best.x - t.x, dy = best.y - t.y, a = Math.atan2(-dy, dx), dirs = ['東', '東北', '北', '西北', '西', '西南', '南', '東南'];
      return tr('門說：往' + dirs[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8] + '約 ' + Math.round(Math.max(Math.abs(dx), Math.abs(dy))) + ' 步，有' + best.name + '。', 'The door says: about ' + Math.round(Math.max(Math.abs(dx), Math.abs(dy))) + ' paces to the ' + ['east', 'northeast', 'north', 'northwest', 'west', 'southwest', 'south', 'southeast'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8] + ', there is ' + EN.a(tf(best, 'name')) + '.');
    }
    askRoad(t) {
      SFX.learn();
      this.talk(tr('問路', 'Asking the way'), [this.roadLine(t)], [{ label: tr('知道了', 'Understood') }, { label: tr('拆下這扇門', 'Take down this door'), fn: () => this.askTake(t, '門', () => this.confirmed(() => this.pressGather(false))) }]);   // v0.9.73：問路改成說話的視窗，多一個拆門
    }
    harvestWeir(t) {
      const w = this.world, k = U.key(t.x, t.y), ready = w.weirs.get(k) || 0;
      if (w.time < ready) { this.message(tr('魚還沒來，約還要 ' + Math.ceil(ready - w.time) + ' 息。', 'No fish yet; about ' + EN.pl(Math.ceil(ready - w.time), 'second') + ' more.')); return; }
      if (!this.canAdd('魚', 1)) { this.message(tr('囊已滿。', 'Your bag is full.')); return; }
      this.addItem('魚', 1); w.weirs.set(k, w.time + 60);
      this.message(tr('漁獲一魚。', 'Caught a fish.')); SFX.absorb();
    }
    pickBag(t) {   // 小囊、荷包一口氣全取（荷包平常走 openPurse 的介面）
      const k = U.key(t.x, t.y), items = (this.world.bags.get(k) || []).slice(), left = this.takeBag(k, null);
      const what = this.world.get(t.x, t.y) === '囊' ? '小囊' : '荷包';
      if (left.length) this.message(tr('囊已滿，還有些東西留在' + what + '裡。', 'Your bag is full; some things are still in the ' + (what === '小囊' ? 'small bag' : 'purse') + '.'));
      else this.message(tr(what === '小囊' ? '取出小囊裡的' + items.map(s => s.n).join('、') + '。' : '取回了荷包。', what === '小囊' ? 'Took ' + items.map(s => tn(s.n)).join(', ') + ' out of the small bag.' : 'Recovered your purse.'));
      SFX.absorb();
    }
    takeBag(k, which) {   // 從地上的小囊或荷包取東西：which 是要取的那幾件（索引），不給就全取；放不下的留著；回傳剩下的
      const w = this.world, items = w.bags.get(k) || [], left = [];
      items.forEach((s, i) => {
        if (which && which.indexOf(i) < 0) { left.push(s); return; }
        const ds = this.aged(s.n) ? this.fruitDays(s).slice() : undefined;
        const r = this.addItem(s.n, s.c, { dur: s.dur, wm: s.wm, fuel: s.fuel, ds, oil: s.oil, store: s.store, ship: s.ship, rg: s.rg, rf: s.rf, q: s.q, silk: s.silk });   // store：櫃裡的東西、灶鼎柴架上的柴跟著回來（v0.8.15 自查）
        if (r > 0) left.push({ n: s.n, c: r, dur: s.dur, wm: s.wm, fuel: s.fuel, oil: s.oil, store: s.store, ship: s.ship, rg: s.rg, ds: ds ? ds.slice(ds.length - r) : undefined, dz: s.dz, q: s.q });   // ship：收回的船的命與首骨；rg：修過幾次（v0.8.18）；dz：荷包裡是第幾回死的遺物（v0.8.28）
      });
      const [x, y] = U.unkey(k), pr = w.purses.get(k);
      if (left.length) {
        w.bags.set(k, left);
        if (pr && pr.deaths) { pr.deaths = pr.deaths.filter(d => left.some(s => (s.dz === undefined ? -1 : s.dz) === d.z)); if (pr.deaths.length) pr.until = Math.max(...pr.deaths.map(d => d.until)); }   // 取完了的那幾回不再算在荷包裡
      } else w.set(x, y, '白');
      this.buildBag(); return left;
    }
    // ---------- v0.8.29 荷包的介面（使用者定）：每一回死亡的遺物一檔，寫哪一日死的、哪一日過完就散；點一件取一件，或取這一份、全部取回 ----------
    openPurse(t) {
      const k = U.key(t.x, t.y); if (!this.world.bags.has(k)) return;
      this.purseAt = k; this.purseTab = 0; this.paused = true; this.keys.clear(); this.action = null; if (this.stopWalk) this.stopWalk();
      $('purse').classList.remove('hidden'); this.buildPurse();
    }
    closePurse() { $('purse').classList.add('hidden'); this.purseAt = null; this.paused = false; }
    purseGroups(k) {     // 荷包裡的東西照第幾回死的分組（死得早的在前）；沒有紀錄的舊荷包只有一組
      const w = this.world, items = w.bags.get(k) || [], r0 = w.purses.get(k);
      if (!r0) return [{ z: null, items: items.map((s, i) => i) }];
      const r = this.purseRec(k, r0), gs = r.deaths.map(d => ({ z: d.z, day: this.deathDay(d), until: d.until, items: [] }));
      items.forEach((s, i) => { const z = s.dz === undefined ? -1 : s.dz, g = gs.find(o => o.z === z) || gs[gs.length - 1]; if (g) g.items.push(i); });
      return gs.filter(g => g.items.length);
    }
    buildPurse() {
      const k = this.purseAt; if (!k) return;
      const items = this.world.bags.get(k) || [], gs = this.purseGroups(k);
      if (!items.length || !gs.length) { this.closePurse(); return; }
      this.purseTab = Math.max(0, Math.min(this.purseTab, gs.length - 1)); const g = gs[this.purseTab], now = this.world.time;
      $('purse-tabs').innerHTML = gs.map((o, i) => '<button data-tab="' + i + '"' + (i === this.purseTab ? '' : ' class="ghost"') + '><kbd>' + (i + 1) + '</kbd> ' + tr(o.day ? '第 ' + o.day + ' 日' : '荷包', o.day ? 'Day ' + o.day : 'Purse') + '</button>').join('');
      const left = g.until ? Math.max(0, Math.ceil((g.until - now) / DAY)) : null;
      $('purse-note').textContent = tr(g.day ? '第 ' + g.day + ' 日死時落下的遺物，第 ' + Math.round(g.until / DAY) + ' 日過完就散了（' + (left > 1 ? '還剩 ' + left + ' 日，連今日' : '今日過完就沒了') + '）。' + (gs.length > 1 ? '一個荷包最多裝三回的遺物，各算各的十八日。' : '') : '從前落下的荷包，沒有期限。', g.day ? 'Belongings dropped when you died on day ' + g.day + '; they scatter once day ' + Math.round(g.until / DAY) + ' ends (' + (left > 1 ? EN.pl(left, 'day') + ' left, counting today' : 'gone once today ends') + ').' + (gs.length > 1 ? ' A purse holds belongings from at most three deaths, each with its own eighteen days.' : '') : 'A purse dropped long ago, with no time limit.');
      $('purse-items').innerHTML = g.items.map(i => { const s = items[i]; return '<button data-i="' + i + '"><span class="ch" data-han>' + s.n + '</span> ×' + num(s.c) + (EN.on ? ' <small>' + tn(s.n) + '</small>' : '') + (s.dur !== undefined ? ' <small>' + tr('耐久 ', 'durability ') + Math.ceil(s.dur) + '</small>' : '') + '</button>'; }).join('');
      $('purse-tabs').querySelectorAll('button[data-tab]').forEach(b => b.addEventListener('click', () => { this.purseTab = +b.dataset.tab; this.buildPurse(); }));
      $('purse-items').querySelectorAll('button[data-i]').forEach(b => b.addEventListener('click', () => this.purseTake([+b.dataset.i])));
    }
    purseTake(which) {   // which：索引（null 全取、'tab' 這一份）
      const k = this.purseAt; if (!k) return;
      if (which === 'tab') { const g = this.purseGroups(k)[this.purseTab]; which = g ? g.items : []; }
      const n0 = (this.world.bags.get(k) || []).length, untouched = which ? n0 - which.length : 0, left = this.takeBag(k, which);
      this.message(tr(left.length > untouched ? '囊已滿，還有些東西留在荷包裡。' : left.length ? '取了。' : '取回了荷包，裡頭空了。', left.length > untouched ? 'Your bag is full; some things are still in the purse.' : left.length ? 'Taken.' : 'Recovered the purse; it’s empty now.'));
      SFX.absorb(); if (!left.length) { this.closePurse(); this.save(); return; } this.buildPurse();
    }
    travelHtml() {   // 見聞錄（v0.9.21 使用者定）：到過的地域、見過的少見的生靈、觀星看到的當季星宿
      const p = this.player, esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), dayOf = (r) => r && r.day ? tr('第 ' + r.day + ' 日', 'day ' + r.day) : '';
      const han = (t) => '<span data-han>' + esc(t) + '</span>', nmH = (t) => { if (EN.gloss(t)) return EN.full(t); const e = tn(t); return e !== t ? esc(e) : han(t); };   // v0.9.85：古籍地名寫完整（英文名＋漢字＋說明）   // v0.9.84 英文：查得到英文名的寫英文，查不到的（陸塊、宿、存著的地名）照寫漢字
      let h = tr('<h3>到過的地方</h3><ul>', '<h3>Places you have been</h3><ul>');
      const R0 = p.regions || {}, rn = Object.keys(R0);
      h += tr('<li>地域：' + (rn.length ? rn.map(n => '<b>' + esc(n) + '</b> <span class="dim small">' + dayOf(R0[n]) + '</span>').join('　') : '<span class="dim">還只在本島</span>') + '</li>', '<li>Regions: ' + (rn.length ? rn.map(n => '<b>' + nmH(n) + '</b> <span class="dim small">' + dayOf(R0[n]) + '</span>').join(' · ') : '<span class="dim">only the home island so far</span>') + '</li>');
      const zs = Object.keys(p.zones || {}).map(id => { const z = G.ZONE_DEFS.find(d => d.id === id); return z ? z.name : id; }); if (zs.length) h += tr('<li>地界：' + zs.map(esc).join('、') + '</li>', '<li>Territories: ' + zs.map(nmH).join(', ') + '</li>');
      const ms = (p.massOrder || []).map(id => (p.massNames || {})[id]).filter(Boolean); if (ms.length) h += tr('<li>陸塊：' + ms.map(esc).join('、') + '</li>', '<li>Land masses: ' + ms.map(han).join(', ') + '</li>');
      const ni = Object.keys(p.isles || {}).length; if (ni) h += tr('<li>外島：' + ni + ' 座</li>', '<li>Outer isles: ' + ni + '</li>');
      h += tr('</ul><h3>少見的生靈</h3>', '</ul><h3>Rare creatures</h3>');
      const rare = p.rare || {}, seen = RARE.filter(t => rare[t] || p.creatures.indexOf(t) >= 0), k = p.kun;
      if (!seen.length && !(k && (k.seen || k.st === 'peng'))) h += tr('<p class="dim">還沒碰上。龜、狸、鮫人、四方的神獸與小魔王，見過的記在這裡。</p>', '<p class="dim">None met yet. Turtles, wildcats, jiaoren, the guardian beasts of the four quarters and the lesser demons are noted here once you have seen them.</p>');
      else { h += '<ul>' + seen.map(t => tr('<li><b>' + esc((DB[t] && DB[t].name) || t) + '</b>　<span class="dim small">' + (rare[t] ? dayOf(rare[t]) + (rare[t].at ? '，' + esc(rare[t].at) : '') : '以前見過') + '</span></li>', '<li><b>' + esc(EN.cap(tnT(t))) + '</b> — <span class="dim small">' + (rare[t] ? dayOf(rare[t]) + (rare[t].at ? ', ' + nmH(rare[t].at) : '') : 'seen before') + '</span></li>')).join('');
        if (k && k.seen) h += tr('<li><b>鯤影</b>　<span class="dim small">北冥的海面下見過 ' + k.seen + ' 回，一回比一回大</span></li>', '<li><b>Shadow of the Kun</b> — <span class="dim small">seen ' + EN.pl(k.seen, 'time') + ' beneath the surface of the Northern Darkness, larger each time</span></li>');
        if (k && k.st === 'peng') h += tr('<li><b>鵬</b>　<span class="dim small">第 ' + k.day + ' 日' + (k.rise ? '，在北冥看著牠離水而起' : '，從頭頂飛過') + (k.rode ? '，乘著牠飛到了南冥' : '') + '，往南冥去了。《列子·湯問》也記北冥有鯤、有鵬，卻沒說鯤化成鵬——說化的是《莊子·逍遙遊》。</span></li>', '<li><b>Peng</b> — <span class="dim small">Day ' + k.day + (k.rise ? ': you watched it rise from the water of the Northern Darkness' : ': it flew over your head') + (k.rode ? ', and you rode it to the Southern Darkness' : '') + '; it has gone to the Southern Darkness. The Liezi also records a Kun and a Peng in the Northern Darkness, but never says the Kun became the Peng; that comes from the Zhuangzi (“Free and Easy Wandering”).</span></li>');
        if (k && k.st === 'ate' && k.quiet) h += tr('<li><span class="dim small">那年六月，北冥沒有起風。</span></li>', '<li><span class="dim small">That year, in the sixth month, no wind rose over the Northern Darkness.</span></li>');
        if (p.jiao && p.jiao.gone) h += tr('<li><span class="dim small">鮫人去了，第 ' + p.jiao.gone + ' 日。</span></li>', '<li><span class="dim small">The jiaoren left on day ' + p.jiao.gone + '.</span></li>');
        h += '</ul>'; }
      h += tr('<h3>觀星</h3>', '<h3>Stargazing</h3>');
      const X = p.xiu || {}, Z = p.zhong || {}, qs = SEASONS.filter(q => X[q] && Object.keys(X[q]).length);
      if (!qs.length) h += tr('<p class="dim">夜裡在屋外按 <kbd>T</kbd> 抬頭，看過的二十八宿照四季記在這裡。</p>', '<p class="dim">At night outdoors, press <kbd>T</kbd> to look up; the twenty-eight lunar mansions you see are noted here by season.</p>');
      else h += tr('<ul>' + qs.map(q => '<li>' + q + '夜：' + Object.keys(X[q]).map(esc).join('、') + (Z[q] ? '　<span class="dim small">中天的是' + esc(Z[q]) + '</span>' : '') + '</li>').join('') + '</ul><p class="dim small">一季看得見的宿不一樣：同一個時辰，季節一換，中天的宿就往東挪。二十八宿共 ' + 28 + ' 個，已見 ' + new Set(qs.flatMap(q => Object.keys(X[q]))).size + ' 個。</p>', '<ul>' + qs.map(q => '<li>' + ({ '春': 'Spring', '夏': 'Summer', '秋': 'Autumn', '冬': 'Winter' })[q] + ' nights: ' + Object.keys(X[q]).map(han).join(', ') + (Z[q] ? ' — <span class="dim small">highest in the south: ' + han(Z[q]) + '</span>' : '') + '</li>').join('') + '</ul><p class="dim small">Each season shows different mansions: at the same hour, as the season turns, the mansion at the meridian shifts east. There are ' + 28 + ' mansions in all; you have seen ' + new Set(qs.flatMap(q => Object.keys(X[q]))).size + '.</p>');
      return h;
    }
    ziHtml() {   // 見聞錄的字典（v0.9.69）：寫成的字抄《說文》原文；字民的近況
      const c = this.player.cun || {}, wr = c.wrote || {}, esc = (t) => String(t).replace(/[&<>]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[x]);
      let h = tr('<h3>字典</h3>', '<h3>Dictionary</h3>');
      if (!Object.keys(wr).length && !c.zi && !c.left) return h + tr('<p class="dim">還沒寫成過字。本島的廢村裡沒有人，碑上說人都在字典裡；對著村門問，門會指路。</p>', '<p class="dim">No characters written yet. The ruined village on the home island is empty; the stele says its people are all in the dictionary. Ask the village doors, and they will point the way.</p>');
      h += '<ul>' + Object.keys(WRIT).map(k => { const x = WRIT[k];
        return tr(wr[k] ? '<li><b>' + k + '</b>　《說文》：「' + x.sw + '」' + (x.note ? '<span class="dim small">' + x.note + '</span>' : '') + '<br><span class="dim small">第 ' + wr[k] + ' 日寫成。' + x.how + '，就寫成了：' + x.does + '。</span></li>'
          : '<li class="dim">？　' + (x.ask || '偏旁散在紙上。') + '</li>', wr[k] ? '<li><b data-han>' + k + '</b> — Shuowen: <span data-han>「' + x.sw + '」</span> “' + tf(x, 'sw') + '”' + (x.note ? ' <span class="dim small">' + tf(x, 'note') + '</span>' : '') + '<br><span class="dim small">Written on day ' + wr[k] + '. ' + EN.cap(tf(x, 'how')) + ', and it is written: ' + tf(x, 'does') + '.</span></li>'
          : '<li class="dim">? — ' + (tf(x, 'ask') || 'Its radicals are scattered across the paper.') + '</li>'); }).join('') + '</ul>';
      if (c.min) h += tr('<p class="small">字民「字」第 ' + c.min.born + ' 日走出字典，住在村裡；一天吃一份村裡甕櫃中的穀。' + (this.day() - c.min.fed >= 1 ? '<b>這幾天沒得吃。</b>' : '') + '</p>', '<p class="small">Zi (<span data-han>字</span>), of the Zi folk, walked out of the dictionary on day ' + c.min.born + ' and lives in the village, eating one portion of grain a day from the village’s jars and chests.' + (this.day() - c.min.fed >= 1 ? ' <b>He has had nothing to eat these past days.</b>' : '') + '</p>');
      if (c.left) h += tr('<p class="dim small">字回過字典 ' + c.left + ' 回。晴夜月亮出來時，村井裡還撈得到「子」。</p>', '<p class="dim small">Zi has gone back to the dictionary ' + EN.pl(c.left, 'time') + '. On a clear night with the moon up, you can still scoop a <span data-han>子</span> from the village well.</p>');
      return h + tr('<p class="dim small">字民不做買賣、不收錢、不婚嫁，也不會老死——只做他那個字的事。別的字還在字典裡，偏旁散在紙上。</p>', '<p class="dim small">The Zi folk don’t trade, take no money, don’t marry, and never grow old and die: each does only what his character means. The other characters are still in the dictionary, their radicals scattered across the paper.</p>');
    }
    season(d) { return SEASONS[Math.floor(CAL.term(d === undefined ? this.world.dayIdx() : d).k / 6)]; }   // 立春起每六節一季
    noteXiu(list) {   // 觀星（v0.9.21）：高過 XIU_ALT 度的宿記在這一季；南半天離子午線最近的是「中天」的宿
      const p = this.player, q = this.season(), X = p.xiu || (p.xiu = {}), S = X[q] || (X[q] = {}), day = this.day(); let added = 0;
      for (const a of list) if (a.alt >= Math.min(XIU_ALT, (a.top === undefined ? 90 : a.top) - XIU_NEAR_TOP) && !S[a.n]) { S[a.n] = day; added++; }   // v0.9.54：升不到 25° 的宿（尾宿），升到離牠最高處 XIU_NEAR_TOP 度內也算
      const mid = list.filter(a => a.south && a.alt > 10).sort((a, b) => a.mer - b.mer)[0], Z = p.zhong || (p.zhong = {});
      if (mid && !Z[q]) { Z[q] = mid.n; this.message(tr('見聞錄記下了：' + q + '夜，中天的是' + mid.n + '。', 'Noted in your journal: on ' + ({ '春': 'spring', '夏': 'summer', '秋': 'autumn', '冬': 'winter' })[q] + ' nights, the mansion <span data-han>' + mid.n + '</span> stands highest in the south.')); }
      else if (added) this.message(tr('見聞錄記下了：' + q + '夜看見' + added + '個宿。', 'Noted in your journal: ' + EN.pl(added, 'lunar mansion') + ' seen on ' + ({ '春': 'spring', '夏': 'summer', '秋': 'autumn', '冬': 'winter' })[q] + ' nights.'));
      return added;
    }
    saw(type) {
      const p = this.player;
      if (RARE.indexOf(type) >= 0 && !(p.rare = p.rare || {})[type]) p.rare[type] = { day: this.day(), at: this.placeName() };   // 少見的生靈：記第幾日在哪（v0.9.21）
      if (p.creatures.indexOf(type) >= 0) return;
      p.creatures.push(type);
      this.toast(tr('初見「' + (DB[type].name || type) + '」', 'First sighting: ' + tnT(type)), tr(DB[type].flavor, DB[type].enFlavor || DB[type].flavor));
    }
    mapZoomMax() { const v = this.renderer.mapView; return v ? Math.max(0, Math.ceil(Math.log2(v.fitN / MAP_MIN_N))) : 0; }   // 走過的範圍越大，放得越多檔
    zoomMap(d) {         // 大地圖放大縮小（v0.8.24 使用者要的）：第 0 檔看得到走過的全部，每放大一檔範圍減半、以你為中心；+／−、滾輪、按鈕
      this.mapZoom = Math.max(0, Math.min(this.mapZoomMax(), (this.mapZoom || 0) + d)); if (!this.mapZoom) this.mapPan = { x: 0, y: 0 };
      this.renderer.drawBigMap(this, $('bigmap')); this.mapInfo();
    }
    panMap(dx, dy) { if (!this.mapZoom) return; const v = this.renderer.mapView || { N: 48 }, pan = this.mapPan || (this.mapPan = { x: 0, y: 0 }); pan.x = Math.round(pan.x + dx * v.N / 6); pan.y = Math.round(pan.y + dy * v.N / 6); this.renderer.drawBigMap(this, $('bigmap')); }   // 方向鍵一下挪六分之一張圖
    mapInfo() { const p = this.player, w = this.world, seen = w.places.filter(x => x.seen).length, read = w.places.filter(x => p.places[x.id] === 2).length, z = this.mapZoom || 0;
      $('mapinfo').textContent = tr('第 ' + this.day() + ' 日 · ' + w.tideName() + ' · 已見 ' + seen + '/' + w.places.length + ' 處 · 已讀 ' + read + ' 處', 'Day ' + this.day() + ' · ' + w.tideName() + ' · seen ' + seen + '/' + w.places.length + ' landmarks · read ' + read); $('map-zoom').textContent = z ? '×' + Math.pow(2, z) : tr('全圖', 'whole map'); $('map-out').disabled = !z; $('map-in').disabled = z >= this.mapZoomMax(); }
    toggleMap() {
      const el = $('map'), p = this.player, w = this.world;
      el.classList.toggle('hidden'); this.keys.clear();
      if (el.classList.contains('hidden')) return;
      this.mapPan = { x: 0, y: 0 };   // 每次打開，放大的圖都從你這裡看起
      this.renderer.drawBigMap(this, $('bigmap')); this.mapInfo(); this.buildGuide();
    }
    // 主動指路（v0.9.8 使用者要的）：大地圖上按「指路」（G），列出聽說過（v0.8.19 的指路）或到過的巢穴；點一處（或按數字鍵），寫出從你這裡往哪個方位、多遠，圖上圈起來、拉一條虛線
    nestKnown() { const p = this.player; return G.zones(this.seed).filter(z => (p.nestHints || {})[z.id] || (p.zones || {})[z.id]); }
    nestGuideText(z) {
      const p = this.player, d = Math.hypot(z.x - p.x, z.y - p.y), here = G.zoneAt(p.x, p.y, this.seed), done = BOSSES[z.id] && (p.bosses || {})[z.id];
      const who = tr(z.id + '的巢穴' + (done ? '（' + z.id + '已斃）' : ''), 'lair of ' + tn(z.id) + (done ? ' (slain)' : ''));
      if (here && here.id === z.id) return tr(z.name + '：' + who + '。你就在這裡，島心往' + this.dirName(z.x - p.x, z.y - p.y) + '約 ' + Math.max(1, Math.round(d)) + ' 格。', EN.cap(tn(z.name)) + ': ' + who + '. You’re here; its heart is about ' + EN.pl(Math.max(1, Math.round(d)), 'tile') + ' to the ' + this.dirName(z.x - p.x, z.y - p.y) + '.');
      return tr(z.name + '：' + who + '。從你這裡往' + this.dirName(z.x - p.x, z.y - p.y) + '約 ' + Math.max(10, Math.round(d / 10) * 10) + ' 格。', EN.cap(tn(z.name)) + ': ' + who + '. About ' + EN.pl(Math.max(10, Math.round(d / 10) * 10), 'tile') + ' to the ' + this.dirName(z.x - p.x, z.y - p.y) + ' of you.');
    }
    toggleGuide() { this.guideOn = !this.guideOn; if (!this.guideOn) this.mapFocus = null; this.buildGuide(); this.renderer.drawBigMap(this, $('bigmap')); }
    buildGuide() {
      const row = $('map-nests'), list = $('map-nestlist'), note = $('map-nestnote'), zs = this.nestKnown(), on = !!this.guideOn;
      row.classList.toggle('hidden', !on); $('map-guide').classList.toggle('on', on); $('map').classList.toggle('guide', on);
      const z = on && zs.find(x => x.id === this.mapFocus); note.classList.toggle('hidden', !z); if (z) note.textContent = this.nestGuideText(z);
      if (!on) return;
      list.innerHTML = zs.length ? zs.map((x, i) => '<button class="ghost' + (this.mapFocus === x.id ? ' on' : '') + '" data-z="' + x.id + '"><kbd>' + (i + 1) + '</kbd>' + (EN.on ? esc(EN.cap(tn(x.name).replace(/^the /, ''))) : x.name) + '</button>').join('') : tr('<span class="dim small">還沒聽說哪處巢穴。往遠處走，走近了就會聽說。</span>', '<span class="dim small">You haven’t heard of any lairs yet. Travel farther; you hear of one when you get near.</span>');
      for (const b of list.querySelectorAll('button')) b.addEventListener('click', () => this.guideTo(b.dataset.z));
    }
    guideTo(id) {
      this.mapFocus = this.mapFocus === id ? null : id; if (this.mapFocus) { this.mapZoom = 0; this.mapPan = { x: 0, y: 0 }; }   // 拉回全圖，巢穴與你都在圖上
      this.buildGuide(); this.renderer.drawBigMap(this, $('bigmap')); this.mapInfo();
    }
    toggleJournal() {
      const el = $('journal');
      el.classList.toggle('hidden'); this.keys.clear();
      if (el.classList.contains('hidden')) return;
      $('nong').classList.add('hidden'); this.rainRead();   // 晴耕雨讀（v0.9.19）
      this.renderJournal();
    }
    // 見聞錄（v0.8.3 分兩頁）：「見聞」寫地方、生靈、日子；斃了第一頭蜃以後多一頁「魔物誌」
    // ---------- 農書（v0.9.19 使用者定）：時令、五穀、料理、物候冊，HUD 一個鈕（K）點開就看得到 ----------
    toggleNong(tab) {
      const el = $('nong'), open = !el.classList.contains('hidden');
      if (open && (!tab || tab === (this.nongTab || 'season'))) { el.classList.add('hidden'); this.keys.clear(); return; }
      ['map', 'journal', 'craft', 'help'].forEach(id => $(id).classList.add('hidden'));
      if (tab) this.nongTab = tab; el.classList.remove('hidden'); this.keys.clear(); this.rainRead(); this.renderNong();
    }
    renderNong() {
      const T = NONG_TABS, cur = this.nongTab || 'season', tabs = $('nong-tabs');
      tabs.innerHTML = T.map(([k, n, en, ja], i) => '<button class="ghost' + (cur === k ? ' on' : '') + '" data-tab="' + k + '"><small class="dim">' + (i + 1) + '</small> ' + tr(n, en, ja) + (k === 'wuhou' ? tr('（' + this.wuhouCount() + '／72）', ' (' + this.wuhouCount() + '/72)') : '') + '</button>').join('');
      tabs.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { this.nongTab = b.dataset.tab; this.renderNong(); }));
      $('nong-body').innerHTML = cur === 'grain' ? this.grainHtml() : cur === 'cook' ? this.cookHtml() : cur === 'wuhou' ? this.wuhouHtml() : this.seasonHtml(true);
      const tut = $('nong-tutor'); if (tut) tut.addEventListener('click', () => { $('nong').classList.add('hidden'); this.openTutor('farm'); });
    }
    inTerms(t, a, b) { return a <= b ? t >= a && t < b : t >= a || t < b; }   // 節氣 t 在不在 [a, b)（跨年的也算）
    seasonHtml(full) {   // 時令：今天是哪一天、日出日落、這個節氣有什麼（見聞錄只寫前半，農書寫全）
      const p = this.player, w = this.world, d0 = this.day() - 1, tm = CAL.term(d0), sun = this.sunDay();
      const hm = (fr) => { const m = Math.round(fr * 1440); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
      let h = tr('<h3>時令</h3><p>' + CAL.longLabel(d0) + '　<span class="dim">第 ' + this.day() + ' 日</span></p><p>今天日出約 ' + hm(sun.dawn) + '、日落約 ' + hm(sun.dusk) + '，晝長 ' + hm(sun.dusk - sun.dawn) + '<span class="dim">（北緯三十二度：夏至最長約 14:06，冬至最短約 9:54，春分秋分各半）</span></p><p class="dim small">一年十二個月、每月三十日；六年一閏，閏在第三年的六月之後。節氣照太陽走，一年 365 日，跟月不同步——立春有時在正月，有時在臘月。'
        + (tm.k >= 18 || tm.k <= 1 ? '這幾節下雨常成雪。' : tm.k >= 2 && tm.k <= 4 ? '這幾節還會倒春寒，偶爾下雪。' : '') + (tm.k > 3 && tm.k < 15 || (tm.k === 3 && tm.hou >= 1) ? '春分二候「雷乃發聲」到秋分「雷始收聲」之間，下雨可能是雷雨。' : '') + (tm.k >= HAIL_TERMS[0] && tm.k <= HAIL_TERMS[1] ? '立夏到處暑的雷雨，極少夾著冰雹。' : '') + '</p>',
        '<h3>Season</h3><p>' + CAL.longLabel(d0) + ' — <span class="dim">day ' + this.day() + '</span></p><p>Sunrise today is around ' + hm(sun.dawn) + ' and sunset around ' + hm(sun.dusk) + '; the day lasts ' + hm(sun.dusk - sun.dawn) + '<span class="dim"> (at 32° north: longest at the summer solstice, about 14:06; shortest at the winter solstice, about 9:54; half and half at the equinoxes)</span></p><p class="dim small">A year has twelve months of thirty days each; one year in six has a leap month, after the sixth month of the third year. The solar terms follow the sun, 365 days a year, out of step with the months: the Start of Spring sometimes falls in the first month and sometimes in the twelfth.'
        + (tm.k >= 18 || tm.k <= 1 ? ' In these terms rain often falls as snow.' : tm.k >= 2 && tm.k <= 4 ? ' In these terms the cold can still come back, and now and then it snows.' : '') + (tm.k > 3 && tm.k < 15 || (tm.k === 3 && tm.hou >= 1) ? ' Between “Thunder speaks” (Spring Equinox, second pentad) and “Thunder falls silent” (Autumn Equinox), rain may come as a thunderstorm.' : '') + (tm.k >= HAIL_TERMS[0] && tm.k <= HAIL_TERMS[1] ? ' Thunderstorms from Start of Summer to End of Heat very rarely bring hail.' : '') + '</p>');
      if (!full) return h;
      let nx = 1; while (nx < 30 && CAL.term(d0 + nx).k === tm.k) nx++;
      h += tr('<p>下一個節氣：' + this.termName(tm.k + 1) + '，還有 ' + nx + ' 日。</p>', '<p>Next solar term: ' + this.termName(tm.k + 1) + ', in ' + EN.pl(nx, 'day') + '.</p>');
      const now = this.sowNow(), st = [0, 0, 0, 0, 0]; for (const k of w.crops.keys()) { const [x, y] = U.unkey(k), cd = DB[w.get(x, y)]; if (cd && cd.crop) st[cd.crop]++; }
      const ripe = Object.keys(G.CROPS).filter(k => this.inTerms(tm.k, G.CROPS[k].wild[2], G.CROPS[k].wild[3])), lb = w.locustBoost();   // lb：田邊雀打得太兇，蝗多幾倍（v0.9.25）
      h += tr('<h3>這個節氣的田事</h3><ul>'
        + '<li>' + (now.length ? '下得了種：<b>' + now.join('、') + '</b>' : '這個節氣不下種') + '。</li>'
        + '<li>' + (ripe.length ? '野生的苗田熟著：' + ripe.join('、') + '（按 <kbd>E</kbd> 收）' : '野生的苗田這時沒有熟的') + '。</li>'
        + (w.crops.size ? '<li>你種著 ' + w.crops.size + ' 格：苗 ' + st[1] + '、秀 ' + st[2] + '、熟 ' + st[3] + (st[4] ? '、落穗 ' + st[4] : '') + '。' + (w.cats.size ? '守田的狸 ' + w.cats.size + ' 隻。' : '') + '</li>' : '')
        + (w.locust ? '<li class="warn">蝗群要落在「' + (w.crops.get(U.key(w.locust.x, w.locust.y)) || { c: '田' }).c + '」那一帶（方圓八格）：田邊點燈、生火，燈火六格內的田保得住。</li>' : '')
        + (lb.over ? '<li class="warn">田邊一年裡打死了 ' + lb.n + ' 隻雀：蝗 ×' + U.r4(lb.k) + '，專落那一帶。</li>' : '')
        + '</ul><h3>要防的</h3><ul class="small">'
        + '<li><b>雀</b>：秀了、熟了的田白天來啄，稻草人看得住。</li>'
        + '<li><b>田鼠</b>：秀了、熟了的田夜裡來偷，籬與稻草人都擋不住，守田的狸方圓十二格內不敢來。</li>'
        + '<li><b>鹿、野豬、野牛</b>：走進田裡就啃，圍籬留扉。</li>'
        + '<li' + (tm.k >= 10 && tm.k <= 13 ? ' class="now"' : '') + '><b>蝗</b>：小暑到處暑，種了六格以上偶有一群，前一天說，隔天半夜落；燈、火、旺灶六格內的田保得住。田邊打死的雀一年裡過了 ' + World.SPARROW.free + ' 隻，蝗來得多（多一隻多四分之一、最多 ' + World.SPARROW.max + ' 倍），專落那一帶。</li>'
        + '<li' + (tm.k >= HAIL_TERMS[0] && tm.k <= HAIL_TERMS[1] ? ' class="now"' : '') + '><b>冰雹</b>：立夏到處暑的雷雨極少夾著冰雹，屋外的人、苗、燈、稻草人都挨砸。</li>'
        + '<li' + (tm.k >= G.CROP_FROST[0] || tm.k < G.CROP_FROST[1] ? ' class="now"' : '') + '><b>霜</b>：霜降到雨水，還沒熟的苗、秀凍死；麥過冬不怕。</li></ul>'
        + '<p class="dim small">標了底色的是這個節氣該留意的。五穀怎麼種、菜怎麼做，翻「五穀」「料理」兩頁；<a href="#" id="nong-tutor">重看種田的教程</a>。</p>',
        '<h3>Fieldwork this solar term</h3><ul>'
        + '<li>' + (now.length ? 'You can sow: <b>' + now.map(k => tn(k)).join(', ') + '</b>' : 'Nothing is sown in this solar term') + '.</li>'
        + '<li>' + (ripe.length ? 'Wild fields ripe now: ' + ripe.map(k => tn(k)).join(', ') + ' (press <kbd>E</kbd> to reap)' : 'No wild fields are ripe just now') + '.</li>'
        + (w.crops.size ? '<li>You are growing ' + EN.pl(w.crops.size, 'tile') + ': seedlings ' + st[1] + ', in ear ' + st[2] + ', ripe ' + st[3] + (st[4] ? ', fallen ears ' + st[4] : '') + '.' + (w.cats.size ? ' Wildcats guarding the fields: ' + w.cats.size + '.' : '') + '</li>' : '')
        + (w.locust ? '<li class="warn">A locust swarm is about to land around your ' + tn((w.crops.get(U.key(w.locust.x, w.locust.y)) || { c: '田' }).c) + ' (within eight tiles): light lamps and fires beside the fields; fields within six tiles of a light are safe.</li>' : '')
        + (lb.over ? '<li class="warn">In the past year, ' + lb.n + ' sparrows have been killed beside your fields: locusts ×' + U.r4(lb.k) + ', and they will land right there.</li>' : '')
        + '</ul><h3>Things to guard against</h3><ul class="small">'
        + '<li><b>Sparrows</b>: peck at crops in ear or ripe by day; a scarecrow keeps them off.</li>'
        + '<li><b>Field mice</b>: steal from crops in ear or ripe by night; fences and scarecrows don’t stop them, but they keep twelve tiles away from a wildcat guarding a field.</li>'
        + '<li><b>Deer, wild boar, wild oxen</b>: graze any field they walk into; put up a fence and leave a wicker gate.</li>'
        + '<li' + (tm.k >= 10 && tm.k <= 13 ? ' class="now"' : '') + '><b>Locusts</b>: from Minor Heat to End of Heat, if you grow six tiles or more, a swarm sometimes comes. You hear of it the day before, and it lands at midnight the next day; fields within six tiles of a lamp, fire or blazing stove are safe. If more than ' + World.SPARROW.free + ' sparrows are killed beside your fields within a year, locusts come more often (a quarter more for each, up to ×' + World.SPARROW.max + ') and land right there.</li>'
        + '<li' + (tm.k >= HAIL_TERMS[0] && tm.k <= HAIL_TERMS[1] ? ' class="now"' : '') + '><b>Hail</b>: thunderstorms from Start of Summer to End of Heat very rarely bring hail, which batters people, crops, lamps and scarecrows outdoors.</li>'
        + '<li' + (tm.k >= G.CROP_FROST[0] || tm.k < G.CROP_FROST[1] ? ' class="now"' : '') + '><b>Frost</b>: from Frost’s Descent to Rain Water, seedlings and crops in ear that are not yet ripe freeze; wheat overwinters and doesn’t mind.</li></ul>'
        + '<p class="dim small">Tinted rows are the ones to watch this solar term. For how to grow the five grains and cook with them, see the Grains and Cooking pages; <a href="#" id="nong-tutor">see the farming tutorial again</a>.</p>');
      { const yu = this.player.yu || {}, dn = yu.festDone || {}, y = this.festYear(d0), keys = Object.keys(G.FESTS);   // 節令與茶蠶（v0.9.66）
        let nxt = null; for (let k = 0; k < 400 && !nxt; k++) { const f = CAL.festival(d0 + k); if (f) nxt = [f, k]; }
        h += tr('<h3>節令</h3>' + (nxt ? '<p>' + (nxt[1] ? '下一個節是' + G.FESTS[nxt[0]].when + '的' + G.FESTS[nxt[0]].name + '，還有 ' + nxt[1] + ' 日。' : '今天是' + G.FESTS[nxt[0]].name + '。') + '</p>' : '')
          + '<ul>' + keys.map(f => '<li' + (CAL.festival(d0) === f ? ' class="now"' : '') + '><b>' + G.FESTS[f].when + '　' + G.FESTS[f].name + '</b>' + (dn[f] === y ? ' <span class="dim">（今年過了）</span>' : '') + '：' + G.FESTS[f].text + '</li>').join('') + '</ul>'
          + '<h3>茶與蠶</h3><ul><li' + (tm.k >= G.PLUCK_TERMS[0] && tm.k <= G.PLUCK_TERMS[1] ? ' class="now"' : '') + '>春分到霜降：山腳的茶採芽（五日一回；明前四芽、雨前三芽、立夏以後一芽），柘樹摘葉（一日一回）。</li>'
          + '<li' + (tm.k >= G.WORM_TERMS[0] && tm.k <= G.WORM_TERMS[1] ? ' class="now"' : '') + '>清明到芒種：摘柘葉偶爾帶下野蠶。放進屋裡的箔，一片葉一日餵四隻，吃滿二十日結繭；立冬以後養不活。</li>'
          + '<li>灶上用釜：茶芽三炒成茶二；茶一加淡水烹成茶湯（清神四分之一日）；繭三加淡水繅成絲一。</li></ul>',
          '<h3>Festivals</h3>' + (nxt ? '<p>' + (nxt[1] ? 'The next festival is ' + tn(G.FESTS[nxt[0]].name) + ', on ' + tf(G.FESTS[nxt[0]], 'when') + ', in ' + EN.pl(nxt[1], 'day') + '.' : 'Today is ' + tn(G.FESTS[nxt[0]].name) + '.') + '</p>' : '')
          + '<ul>' + keys.map(f => '<li' + (CAL.festival(d0) === f ? ' class="now"' : '') + '><b>' + tf(G.FESTS[f], 'when') + ' — ' + tn(G.FESTS[f].name) + '</b>' + (dn[f] === y ? ' <span class="dim">(done this year)</span>' : '') + ': ' + tf(G.FESTS[f], 'text') + '</li>').join('') + '</ul>'
          + '<h3>Tea and silkworms</h3><ul><li' + (tm.k >= G.PLUCK_TERMS[0] && tm.k <= G.PLUCK_TERMS[1] ? ' class="now"' : '') + '>Spring Equinox to Frost’s Descent: pick buds from the tea at the foot of the hills (once every five days; four buds before Clear and Bright, three before Grain Rain, one after Start of Summer) and leaves from the silkthorn trees (once a day).</li>'
          + '<li' + (tm.k >= G.WORM_TERMS[0] && tm.k <= G.WORM_TERMS[1] ? ' class="now"' : '') + '>Clear and Bright to Grain in Ear: picking silkthorn leaves sometimes brings down wild silkworms. On a silkworm tray indoors, one leaf feeds four a day, and after twenty days of eating they spin cocoons. After Start of Winter they cannot be kept alive.</li>'
          + '<li>With a pot on the stove: three tea buds roast into two tea leaves; one tea leaf and fresh water brew into tea (a clear head for a quarter of a day); three cocoons and fresh water reel into one silk.</li></ul>'); }
      return h;
    }
    grainHtml() {   // 五穀：一張表，加上地力、時令、看田的規矩
      const where = (k) => { const s = ['原生的田' + (k === '麥' ? '（青野多麥）' : '')]; if (G.WILD_MIX['川'].some(([c]) => c === k)) s.push('川原的草地' + (k === '稻' ? '（近水）' : '')); if (G.WILD_MIX['漠'].some(([c]) => c === k)) s.push('大漠的草地'); return s.join('、'); };
      const whereEn = (k) => { const s = ['natural fields' + (k === '麥' ? ' (mostly wheat in the green wilds)' : '')]; if (G.WILD_MIX['川'].some(([c]) => c === k)) s.push('river-plain grassland' + (k === '稻' ? ' (near water)' : '')); if (G.WILD_MIX['漠'].some(([c]) => c === k)) s.push('desert grassland'); return s.join(', '); };   // v0.9.84 英文
      let h = tr('<h3>五穀</h3><table class="nongtab"><tr><th>穀</th><th>下種</th><th>熟</th><th>地力</th><th>野生在哪</th><th>菜與一頓</th></tr>', '<h3>The five grains</h3><table class="nongtab"><tr><th>Grain</th><th>Sow</th><th>Ripens</th><th>Fertility</th><th>Wild in</th><th>Dish and meal</th></tr>');
      for (const k of Object.keys(G.CROPS)) { const C = G.CROPS[k], M = G.MEALS[k];
        h += tr('<tr><td><b>' + k + '</b></td><td>' + this.termName(C.sow[0]) + '到' + this.termName(C.sow[1]) + (C.water ? '<br><small class="dim">田邊要有水</small>' : '') + '</td><td>' + (k === '麥' ? '過冬，來年小滿' : '約 ' + C.grow + ' 日') + '</td><td>要 ' + C.need + '，' + (C.cost < 0 ? '收了 +1' : '收一次 −' + C.cost) + '</td><td>' + where(k) + '</td><td>' + M.dish + '：' + M.text + '</td></tr>', '<tr><td><b>' + EN.cap(tn(k)) + '</b></td><td>' + this.termName(C.sow[0]) + ' to ' + this.termName(C.sow[1]) + (C.water ? '<br><small class="dim">needs water beside the field</small>' : '') + '</td><td>' + (k === '麥' ? 'overwinters; Grain Buds the next year' : 'about ' + C.grow + ' days') + '</td><td>needs ' + C.need + ', ' + (C.cost < 0 ? '+1 when reaped' : '−' + C.cost + ' per harvest') + '</td><td>' + whereEn(k) + '</td><td>' + EN.cap(tn(M.dish)) + ': ' + tf(M, 'text') + '</td></tr>'); }
      h += tr('</table><ul class="small">'
        + '<li><b>下種</b>：穀就是種。選中穀，面向田（原生的田，或鋤出來的）按 <kbd>F</kbd>。</li>'
        + '<li><b>地力</b>：最多 ' + G.FERT_MAX + '。原生的田 ' + G.FERT_WILD + '、鋤出來的 ' + G.FERT_HOED + '；空著每 ' + G.FERT_FALLOW + ' 日回一點（回到 ' + G.FERT_REST + '）；焦土（灰）取草木灰，撒在田裡 +1。下種時地力三多收一把、四再多一把。</li>'
        + '<li><b>收</b>：熟了按 <kbd>E</kbd>，得穀二到四把與一把草；熟了 ' + G.CROP_HOLD + ' 日不收就落穗，只拾得一把。雀啄、鼠偷各少一把。苗、秀拿著鋤按 <kbd>E</kbd> 拔掉。</li>'
        + '<li><b>新穀、陳穀</b>：囊裡的穀記著收了幾日（滑鼠停在穀上看）。' + GRAIN_NEW + ' 日內是新穀，做的菜那一頓少三成；放過 ' + GRAIN_OLD + ' 日是陳穀，只少一成五；中間的照常少四分之一。做菜先用最陳的。</li>'
        + '<li><b>野生的苗田</b>照節氣自己長，收了就是一塊空田，不再自己長，要人種。</li>'
        + '<li><b>狸</b>：林竹間見人就躲。手持魚按 <kbd>F</kbd> 投一條，一半機會跟你走；帶到自己種的田邊三格內，牠就留下來守著，方圓十二格的田鼠不敢來。再餵一條，牠跟你走。守田的最多 ' + CAT_MAX + ' 隻。</li>'
        + '<li><b>籬與扉</b>：籬（木一麻一，兩段）擋人擋獸、不擋光，圍起來不算屋子；開口放扉（木二麻一），人過得去、獸過不去。</li></ul>',
        '</table><ul class="small">'
        + '<li><b>Sowing</b>: grain is its own seed. Select grain, face a field (natural or hoed) and press <kbd>F</kbd>.</li>'
        + '<li><b>Fertility</b>: at most ' + G.FERT_MAX + '. Natural fields start at ' + G.FERT_WILD + ', hoed ones at ' + G.FERT_HOED + '; an empty field regains a point every ' + G.FERT_FALLOW + ' days (up to ' + G.FERT_REST + '); scorched ground (ash) gives plant ash, and scattering it on a field adds 1. Sow at fertility three for an extra handful, at four for one more.</li>'
        + '<li><b>Reaping</b>: when it is ripe, press <kbd>E</kbd> for two to four handfuls of grain and one of grass; left ripe for ' + G.CROP_HOLD + ' days, the ears fall and you glean only one handful. Sparrows and mice each cost you a handful. Pull up seedlings or crops in ear by pressing <kbd>E</kbd> with a hoe.</li>'
        + '<li><b>New grain, aged grain</b>: grain in your bag remembers how long ago it was reaped (hover over it to see). Within ' + GRAIN_NEW + ' days it is new grain, and a meal made from it cuts by 30%; kept past ' + GRAIN_OLD + ' days it is aged grain, cutting only 15%; anything in between cuts the usual quarter. Cooking uses the oldest first.</li>'
        + '<li><b>Wild fields</b> grow on their own with the solar terms; once reaped, they are empty fields that won’t grow again unless you sow them.</li>'
        + '<li><b>Wildcats</b> hide from people among the trees and bamboo. Hold a fish and press <kbd>F</kbd> to toss one: half the time it follows you. Bring it within three tiles of a field you planted and it stays to guard it, and no field mice come within twelve tiles. Feed it another fish and it follows you again. At most ' + CAT_MAX + ' can guard fields.</li>'
        + '<li><b>Fences and wicker gates</b>: a fence (one wood, one hemp, makes two) stops people and beasts but not light, and fencing something in doesn’t make it a house; leave a gap with a wicker gate (two wood, one hemp) that people can pass and beasts can’t.</li></ul>');
      return h;
    }
    cookHtml() {   // 料理：釜甑、灶上烤的魚、一頓與調和
      const p = this.player, eff = (out) => { const f = (ITEMS[out] || {}).food || {}; if (f.meal) return '一頓：' + G.MEALS[f.meal].text; const s = []; if (f.eat) s.push('飽 +' + f.eat); if (f.san) s.push('愜意 +' + f.san); if (f.warm) s.push('暖 +' + f.warm); if (f.side) s.push('配菜（調和）'); return s.join('、'); };
      const effEn = (out) => { const f = (ITEMS[out] || {}).food || {}; if (f.meal) return 'meal: ' + tf(G.MEALS[f.meal], 'text'); const s = []; if (f.eat) s.push('food +' + f.eat); if (f.san) s.push('ease +' + f.san); if (f.warm) s.push('warmth +' + f.warm); if (f.side) s.push('side dish (harmony)'); return s.join(', '); };   // v0.9.84 英文
      let h = tr('<h3>一頓</h3><p>' + (this.mealOn() ? '這一頓：<b>' + G.MEALS[p.meal.k].dish + '</b>（' + G.MEALS[p.meal.k].text + (p.meal.he ? '，調和過' : '') + '），還有約 ' + Math.max(1, Math.round((p.meal.until - this.world.time) / DAY * 24)) + ' 個時辰的一半' : '現在沒有一頓的增益') + '。　<span class="dim">吃過 ' + (p.mealN || 0) + ' 頓</span></p>'
        + '<ul class="small"><li>五穀的菜、烤過的奇魚各有<b>一頓</b>的小增益：管四分之一日，多半是少四分之一；<b>一次只有一頓</b>，吃了新的換掉舊的。</li>'
        + '<li><b>調和</b>：一時辰（十二分之一日）內先後吃了五穀的菜與配菜（肉、魚、果、棗、豉、魚羹），那一頓長一半，一頓只算一回——「飯稻羹魚」。</li>'
        + '<li><b>新穀、陳穀</b>：新穀做的菜少三成，陳穀做的只少一成五（見「五穀」）。</li></ul>',
        '<h3>Meal</h3><p>' + (this.mealOn() ? 'Current meal: <b>' + EN.cap(tn(G.MEALS[p.meal.k].dish)) + '</b> (' + tf(G.MEALS[p.meal.k], 'text') + (p.meal.he ? ', in harmony' : '') + '), about ' + EN.pl(Math.max(1, Math.round((p.meal.until - this.world.time) / DAY * 24)), 'hour') + ' left' : 'No meal buff right now') + '. — <span class="dim">' + EN.pl(p.mealN || 0, 'meal') + ' eaten</span></p>'
        + '<ul class="small"><li>Dishes of the five grains and grilled rare fish each give a small <b>meal</b> buff: it lasts a quarter of a day and mostly cuts something by a quarter. <b>You have one meal at a time</b>: a new one replaces the old.</li>'
        + '<li><b>Harmony</b>: eat a dish of the five grains and a side dish (meat, fish, fruit, dates, fermented beans, fish stew) within a double-hour (a twelfth of a day) of each other, and that meal lasts half again as long, once per meal. <span data-han>「飯稻羹魚」</span> — “rice to eat, and fish for the broth.”</li>'
        + '<li><b>New grain, aged grain</b>: a dish of new grain cuts by 30%, one of aged grain only by 15% (see Grains).</li></ul>');
      h += tr('<h3>釜甑</h3><p class="dim small">釜（鐵二）、甑（鐵一竹二）帶在囊裡，火旺的灶的界面就多一欄。煮、釀用釜；蒸要釜上架甑。</p><table class="nongtab"><tr><th>菜</th><th>怎麼做</th><th>得</th><th>吃了</th></tr>', '<h3>Pot and steamer</h3><p class="dim small">Carry a pot (two iron) and a steamer (one iron, two bamboo) in your bag, and a blazing stove gets an extra column. Boiling and fermenting use the pot; steaming needs the steamer set on the pot.</p><table class="nongtab"><tr><th>Dish</th><th>How</th><th>Makes</th><th>Eaten</th></tr>');
      for (const out of Object.keys(G.POT)) { const r = G.POT[out]; h += tr('<tr><td><b>' + out + '</b></td><td>' + r.verb + '：' + Object.keys(r.need).map(m => m + ' ' + r.need[m]).join('、') + '</td><td>×' + r.k + (r.keep ? '（瓶不退）' : '，空瓶退回') + '</td><td>' + eff(out) + '</td></tr>', '<tr><td><b>' + EN.cap(tn(out)) + '</b></td><td>' + ({ '煮': 'boil', '蒸': 'steam', '釀': 'ferment', '炒': 'roast', '烹': 'steep', '繅': 'reel' }[r.verb] || r.verb) + ': ' + Object.keys(r.need).map(m => r.need[m] + ' ' + tn(m)).join(', ') + '</td><td>×' + r.k + (r.keep ? ' (bottle kept)' : ', empty bottle returned') + '</td><td>' + effEn(out) + '</td></tr>'); }
      h += tr('</table><h3>灶上烤的奇魚</h3><table class="nongtab"><tr><th>魚</th><th>烤了</th></tr>', '</table><h3>Rare fish grilled on the stove</h3><table class="nongtab"><tr><th>Fish</th><th>Grilled</th></tr>');
      for (const k of Object.keys(G.MEALS)) { const M = G.MEALS[k]; if (M.grain) continue; const known = (p.fishLog || {})[k] || (p.fishLog || {})[k + '魚']; h += tr('<tr><td>' + (known ? '<b>' + M.dish + '</b>' : '<span class="dim">' + M.dish + '</span>') + '</td><td>' + M.text + '</td></tr>', '<tr><td>' + (known ? '<b>' + EN.cap(tn(M.dish)) + '</b>' : '<span class="dim">' + EN.cap(tn(M.dish)) + '</span>') + '</td><td>' + tf(M, 'text') + '</td></tr>'); }
      h += tr('</table><p class="dim small">烤肉、烤魚、烤大魚、烤蛇是配菜，飽而不算一頓；黍酒飽、愜意、暖，也不算一頓。魚的出處見見聞錄的「魚譜」。</p>', '</table><p class="dim small">Grilled meat, grilled fish, grilled great fish and grilled snake are side dishes: filling, but not a meal. Millet wine gives food, ease and warmth, and isn’t a meal either. Where each fish comes from is in the Book of Fishes in your journal.</p>');
      return h;
    }
    // ---------- 物候冊（v0.9.19）：過了哪一候就記下哪一候；燕、雁、獺來作客；天象初見 ----------
    wuhouCount() { return [...(this.player.wuhou || '')].filter(c => c === '1').length; }
    wuhouHtml() {
      const p = this.player, seen = p.wuhou || '', d0 = this.day() - 1, tm = CAL.term(d0), cur = tm.k * 3 + tm.hou, v = p.visits || {}, f = p.firsts || {};
      let h = tr('<p class="dim small">一年七十二候，過了哪一候就記下哪一候（睡過去的不算）。《逸周書·時訓》、《禮記·月令》的候應。</p><table class="nongtab wuhou"><tr><th>節氣</th><th>初候</th><th>二候</th><th>三候</th></tr>', '<p class="dim small">A year has seventy-two pentads; each one you live through is noted (pentads slept through don’t count). The signs follow the Yi Zhou Shu and the Book of Rites.</p><table class="nongtab wuhou"><tr><th>Solar term</th><th>1st pentad</th><th>2nd pentad</th><th>3rd pentad</th></tr>');
      for (let k = 0; k < 24; k++) { h += '<tr><td><b>' + tr(CAL.TERMS[k][0], CAL.TERMS_EN[k][0]) + '</b></td>'; for (let i = 0; i < 3; i++) { const n = k * 3 + i, on = seen[n] === '1'; h += '<td class="' + (n === cur ? 'cur ' : '') + (on ? '' : 'dim') + '">' + (on || n === cur ? tr(CAL.TERMS[k][2 + i], CAL.TERMS_EN[k][1 + i]) : tr('？？', '??')) + '</td>'; } h += '</tr>'; }
      h += tr('</table><h3>來作客的</h3><ul class="small">' + VISITORS.map(x => '<li' + (v[x.k] !== undefined ? '' : ' class="dim"') + '><b>' + x.name + '</b>（' + x.when + '）：' + (v[x.k] !== undefined ? x.text + '<span class="dim">　第 ' + (v[x.k] + 1) + ' 年</span>' : x.hint) + '</li>').join('') + '</ul>', '</table><h3>Visitors</h3><ul class="small">' + VISITORS.map(x => '<li' + (v[x.k] !== undefined ? '' : ' class="dim"') + '><b>' + tf(x, 'name') + '</b> (' + tf(x, 'when') + '): ' + (v[x.k] !== undefined ? tf(x, 'text') + '<span class="dim"> — year ' + (v[x.k] + 1) + '</span>' : tf(x, 'hint')) + '</li>').join('') + '</ul>');
      h += tr('<h3>天象初見</h3><ul class="small">' + FIRSTS.map(([k, n]) => '<li' + (f[k] ? '' : ' class="dim"') + '>' + n + (f[k] ? '：第 ' + f[k] + ' 日' : '：還沒見過') + '</li>').join('') + '</ul>', '<h3>First seen in the sky</h3><ul class="small">' + FIRSTS.map(([k, , e]) => '<li' + (f[k] ? '' : ' class="dim"') + '>' + e + (f[k] ? ': day ' + f[k] : ': not yet seen') + '</li>').join('') + '</ul>');
      return h;
    }
    wuhouTick(dt) {   // 每一息看一次：記候、天象初見、來作客的（不睡覺的時候）
      const p = this.player, w = this.world; if (p.dead) return;
      this.wuhouAcc = (this.wuhouAcc || 0) + dt; if (this.wuhouAcc < 1) return; this.wuhouAcc = 0;
      const d0 = w.dayIdx(), tm = CAL.term(d0), n = tm.k * 3 + tm.hou, s = (p.wuhou || '').padEnd(72, '0');
      if (s[n] !== '1') p.wuhou = s.slice(0, n) + '1' + s.slice(n + 1); else if (s !== p.wuhou) p.wuhou = s;
      const f = p.firsts || (p.firsts = {}), wx = this.wxHere(), day = this.day(), first = (k, n2) => { if (!f[k]) { f[k] = day; this.message(tr('物候冊記下了：' + n2 + '。', 'Noted in your book of seasonal signs: ' + n2 + '.')); } };
      if (G.GEN >= 3 && DB[w.get(p.x, p.y)].kind !== 'water' && !G.zoneAt(p.x, p.y, this.seed)) { const rg = G.regionAt(p.x, p.y, this.seed), R0 = p.regions || (p.regions = {}); if (rg && rg.name && !R0[rg.name]) { R0[rg.name] = { day, at: this.placeName() }; this.message(tr('見聞錄記下了：頭一回走進' + rg.name + '。', 'Noted in your journal: your first time in ' + tn(rg.name).replace(/^(?!the )/, 'the ') + '.')); } }   // 到過的地域（v0.9.21）
      if (this.northSea(p.x, p.y) && DB[w.get(p.x, p.y)].kind === 'water') { const R0 = p.regions || (p.regions = {}); if (!R0['北冥']) { R0['北冥'] = { day, at: '北冥' }; this.message(tr('見聞錄記下了：到了北冥。', 'Noted in your journal: you reached the Northern Darkness.')); } }
      if (this.southSea(p.x, p.y) && DB[w.get(p.x, p.y)].kind === 'water') { const R0 = p.regions || (p.regions = {}); if (!R0['南冥']) { R0['南冥'] = { day, at: '南冥' }; this.message(tr('見聞錄記下了：到了南冥。', 'Noted in your journal: you reached the Southern Darkness.')); } }   // v0.9.26
      if (wx === 'snow') first('snow', tr('初雪', 'first snow')); if (wx === 'thunder' || wx === 'dry') first('thunder', tr('初雷', 'first thunder'));
      if (w.gale && w.time < w.gale.until) first('gale', tr('狂風', 'gale')); if (w.breezeOn && w.breezeOn()) first('breeze', tr('和風', 'breeze')); if (this.hailing && this.hailing()) first('hail', tr('冰雹', 'hail'));
      { const ev = this.seasonEv(), sy = Math.floor(d0 / CAL.SOLAR), v0 = p.visits || (p.visits = {});   // 節氣事件（v0.9.21）：頭一回碰上說一聲，一個太陽年一回
        for (const k of ['snake', 'noMouse', 'sparrow', 'wolf', 'shen']) if (ev[k] && v0['ev:' + k] !== sy) { v0['ev:' + k] = sy; this.toast(tr(EV_TEXT[k][0], EV_TEXT[k][1]), tr(EV_TEXT[k][2], EV_TEXT[k][3]), 9000); }
        if (this.solsticeNight() && this.darkness() > 0.5) { const sd = this.dayT() < this.dawnT() ? d0 - 1 : d0, sy2 = Math.floor(sd / CAL.SOLAR); if (v0['ev:solstice'] !== sy2) { v0['ev:solstice'] = sy2; this.toast(tr(EV_TEXT.solstice[0], EV_TEXT.solstice[1]), tr(EV_TEXT.solstice[2], EV_TEXT.solstice[3]), 9000); } } }
      if (p.sailing || p.swimming || this.inBossFight() || p.trial || this.visitsOn === false) return;   // visitsOn：冒煙測試關掉
      const yr = Math.floor(d0 / CAL.YEAR), v = p.visits || (p.visits = {}), outside = !this.indoors(), lightK = this.daylight();
      if (tm.k === 1 && tm.hou === 0 && v['獺'] !== yr && outside && lightK > 0.3 && this.waterNear(p.x, p.y, 2)) {   // 雨水初候「獺祭魚」
        v['獺'] = yr; const at = this.giveNear('魚', 2); this.fx.push({ type: 'float', x: p.x, y: p.y - 1, text: '獺', color: G.INK.brown, t: 0, dur: 2 });
        this.toast(tr('獺祭魚', 'Otters lay out fish'), tr('雨水初候。一隻獺把捉到的魚一條條擺在岸上，像在祭祀，擺完了留兩條給你就走了。' + (at ? '（囊滿，擱在' + at.where + '）' : ''), 'Rain Water, first pentad. An otter lays its catch out on the bank one fish at a time, as if making an offering, then leaves two for you and goes.' + (at ? ' (Bag full; left ' + at.where + '.)' : ''))); SFX.learn(); }
      if ((tm.k === 14 || tm.k === 16) && tm.hou === 0 && v['雁'] !== yr && outside && lightK > 0.3 && U.trueRand() < GEESE_P) {   // 白露初候「鴻雁來」、寒露初候「鴻雁來賓」
        v['雁'] = yr; this.fx.push({ type: 'geese', x: p.x, y: p.y, t: 0, dur: 9, dir: U.trueRand() < 0.5 ? 1 : -1 }); const g0 = this.sanUp(3); p.san = Math.min(100, p.san + g0);
        this.toast(tr(tm.k === 14 ? '鴻雁來' : '鴻雁來賓', tm.k === 14 ? 'Wild geese come' : 'Wild geese come as guests'), tr('一行雁從北邊飛過，排成人字。愜意 +', 'A skein of wild geese flies over from the north in a V. Ease +') + this.shown('san', g0) + tr('。', '.', '。')); }
    }
    waterNear(x, y, r) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const d = DB[this.world.get(x + dx, y + dy)]; if (d && d.kind === 'water') return true; } return false; }
    swallowVisit(win) {   // 春分「玄鳥至」：睡在有窗的屋子裡，醒來燕子在屋簷下築巢（一年一回）
      const p = this.player, w = this.world, d0 = w.dayIdx(), tm = CAL.term(d0), yr = Math.floor(d0 / CAL.YEAR), v = p.visits || (p.visits = {});
      if (tm.k !== 3 || !(win > 0) || v['燕'] === yr || this.visitsOn === false) return 0;
      v['燕'] = yr; this.fx.push({ type: 'float', x: p.x, y: p.y - 1, text: '燕', color: G.INK.black, t: 0, dur: 2 }); return this.sanUp(SWALLOW_SAN);
    }
    // 晴耕雨讀（v0.9.19）：雨雪天待在有燈的屋裡翻農書、見聞錄、讀碑，一場雨愜意回一回
    // v0.9.21 使用者定：冬天（立冬到立春以前）的夜裡在屋裡燈下讀，也算，一夜一回
    rainRead() {
      const p = this.player, w = this.world, wx = this.wxHere(), wet = wx === 'rain' || wx === 'snow' || wx === 'thunder', winter = this.seasonEv().winter && this.isNight();
      if (!(wet || winter) || !this.indoors() || !w.lightNear(p.x, p.y, 3)) return false;
      let how = '';
      if (wet) { const id = U.r4(w.rainUntil || 0); if (p.readRain !== id) { p.readRain = id; how = tr(wx === 'snow' ? '雪落著，' : '雨打著窗，', wx === 'snow' ? 'Snow is falling. ' : 'Rain beats on the window. '); } }
      if (!how && winter) { const n = this.nightNo(); if (p.readNight !== n) { p.readNight = n; how = tr('冬夜長，', 'The winter night is long. '); } }
      if (!how) return false;
      const g0 = this.sanUp(RAIN_READ); p.san = Math.min(100, p.san + g0); this.message(tr(how + '就著燈讀了一陣，心定了。晴耕雨讀，愜意 +', how + 'You read by the lamp for a while and your mind settles. Plough in fair weather, read in the rain: ease +') + this.shown('san', g0) + tr('。', '.', '。')); return true;
    }
    // ---------- 教程（v0.9.19 使用者定：第一次種地時蹦出來，可以跳過；農書裡可以重看） ----------
    openTutor(id) {
      const pages = TUTORS[id]; if (!pages) return;
      this.tutor = { id, i: 0 }; $('tutor').classList.remove('hidden'); this.keys.clear(); this.renderTutor();
    }
    renderTutor() {
      const t = this.tutor, pages = TUTORS[t.id], pg = pages[t.i];
      $('tutor-title').textContent = tr(pg[0], pg[1]); $('tutor-body').innerHTML = tr(pg[2], pg[3]); $('tutor-page').textContent = (t.i + 1) + tr('／', '/') + pages.length;
      $('tutor-prev').disabled = t.i === 0; $('tutor-next').textContent = tr(t.i === pages.length - 1 ? '知道了' : '下一頁', t.i === pages.length - 1 ? 'Got it' : 'Next');
    }
    tutorGo(di) { const t = this.tutor; if (!t) return; const n = TUTORS[t.id].length; t.i += di; if (t.i < 0) t.i = 0; if (t.i >= n) { this.closeTutor(); return; } this.renderTutor(); }
    closeTutor() { if (!this.tutor) return; this.tutor = null; $('tutor').classList.add('hidden'); this.keys.clear(); }
    renderJournal() {
      const p = this.player, w = this.world, tabs = $('journal-tabs');
      if (!p.codex && this.journalTab === 'codex') this.journalTab = 'see';
      const tabName = (k) => tr(k === 'see' ? '見聞' : k === 'codex' ? '魔物誌（' + CODEX.filter(c => c.seen(p)).length + '／' + CODEX.length + '）' : '成就（' + (window.ACH ? ACH.count() + '／' + ACH.LIST.length : '') + '）', k === 'see' ? 'Seen &amp; heard' : k === 'codex' ? 'Bestiary (' + CODEX.filter(c => c.seen(p)).length + '/' + CODEX.length + ')' : 'Achievements (' + (window.ACH ? ACH.count() + '/' + ACH.LIST.length : '') + ')');   // 成就（v0.9.54）一直在
      tabs.innerHTML = ['see'].concat(p.codex ? ['codex'] : [], window.ACH ? ['ach'] : []).map(k => '<button class="ghost' + ((this.journalTab || 'see') === k ? ' on' : '') + '" data-tab="' + k + '">' + tabName(k) + '</button>').join('');
      tabs.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { this.journalTab = b.dataset.tab; this.renderJournal(); }));
      if (this.journalTab === 'ach' && window.ACH) { $('journal-body').innerHTML = ACH.html() + (this.test ? tr('<p class="dim small">這是測試格：做到了也不記。</p>', '<p class="dim small">This is a test slot: nothing you do here is recorded.</p>') : ''); ACH.paint($('journal-body')); return; }   // v0.9.59 小印畫成圖
      if (this.journalTab === 'codex' && p.codex) { $('journal-body').innerHTML = this.codexHtml(); return; }
      const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
      const han = (t) => '<span data-han>' + esc(String(t)) + '</span>';   // v0.9.84 英文：查不到英文的名字照寫漢字
      const featEn = (t) => String(t).split(' · ').map(x => { x = x.trim(); let m; const fixed = { '獨力': 'alone', '神獸護駕': 'with guardian aid', '無經': 'no scroll', '服了？服了！': 'Convinced? Convinced!', '從頭到尾宗師、誰也不靠': 'Grandmaster from start to finish, relying on no one', '還願': 'Vow Fulfilled', '補許即還': 'vowed and fulfilled at once', '圖南': 'Bound for the South', '看著北冥的鯤化而為鵬': 'watched the Kun of the Northern Darkness become the Peng', '鵬從頭頂飛過，往南冥去': 'the Peng flew overhead towards the Southern Darkness', '扶搖': 'On the Whirlwind', '乘鵬從北冥飛到南冥': 'rode the Peng from the Northern to the Southern Darkness' };   // 戰績存的是中文，英文時照段換
        if (fixed[x]) return fixed[x];
        if ((m = /^(.+)護駕$/.exec(x))) return 'aided by ' + esc(tn(m[1]));
        if ((m = /^大魔王 \+(\d+)%$/.exec(x))) return 'great demons +' + m[1] + '%';
        if ((m = /^共工 \+(\d+)%$/.exec(x))) return 'Gonggong +' + m[1] + '%';
        if ((m = /^第 (\d+) 日許、第 (\d+) 日還$/.exec(x))) return 'vowed on day ' + m[1] + ', fulfilled on day ' + m[2];
        const e = tn(x); return e !== x ? esc(e) : han(x); }).join(' · ');
      let h = this.seasonHtml(false) + tr('<p class="dim small">這個節氣的田事、五穀、料理、物候冊，翻右上角的「農書」（<kbd>K</kbd>）。</p>', '<p class="dim small">For this solar term’s fieldwork, the five grains, cooking and the book of seasonal signs, open the Almanac at the top right (<kbd>K</kbd>).</p>');   // v0.9.16 曆法；v0.9.19 田事搬進農書
      { const log = p.fishLog || {}, kinds = G.FISH.filter((f, i, a) => f.text && a.findIndex(q => q.n === f.n) === i);   // 魚譜（v0.9.17）：釣過的寫出處與原文，沒釣過的只寫在哪
        const where = (f) => { const es = G.FISH.filter(q => q.n === f.n); return es.map(e => e.zone ? '青丘之澤的湖' : e.layer === 'deep' ? '深海（要大鉤）' : e.sea ? '離岸兩格外的海' : '湖、川').join('或') + (es.every(e => e.night) ? '，夜裡' : '') + (es.every(e => e.summer) ? '，只在夏天' : ''); };
        const whereEn = (f) => { const es = G.FISH.filter(q => q.n === f.n); return es.map(e => e.zone ? 'the lake in the marsh of Qingqiu' : e.layer === 'deep' ? 'the deep sea (needs a big hook)' : e.sea ? 'the sea more than two tiles from shore' : 'lakes and rivers').join(' or ') + (es.every(e => e.night) ? ', at night' : '') + (es.every(e => e.summer) ? ', only in summer' : ''); };   // v0.9.84 英文
        h += tr('<h3>魚譜</h3>' + (this.mealOn() ? '<p>這一頓：' + G.MEALS[p.meal.k].dish + '（' + G.MEALS[p.meal.k].text + '）</p>' : '') + '<ul>', '<h3>Book of Fishes</h3>' + (this.mealOn() ? '<p>Current meal: ' + EN.cap(tn(G.MEALS[p.meal.k].dish)) + ' (' + tf(G.MEALS[p.meal.k], 'text') + ')</p>' : '') + '<ul>');
        for (const f of kinds) h += tr(log[f.n] ? '<li><b>' + f.n + '</b> ×' + log[f.n] + '　' + f.src + '：「' + f.text + '」<span class="dim">烤了：' + G.MEALS[G.ITEMS['烤' + f.n].food.meal].text + '</span></li>' : '<li class="dim">？？　' + where(f) + '</li>', log[f.n] ? '<li><b>' + EN.cap(tn(f.n)) + '</b> ×' + log[f.n] + ' — ' + tf(f, 'src') + ': <span data-han>「' + f.text + '」</span>' + (f.enText ? ' — ' + f.enText : '') + ' <span class="dim">Grilled: ' + tf(G.MEALS[G.ITEMS['烤' + f.n].food.meal], 'text') + '</span></li>' : '<li class="dim">?? — ' + whereEn(f) + '</li>');
        if (log['大魚']) h += tr('<li><b>大魚</b> ×' + log['大魚'] + '<span class="dim">　離岸的海、深海都有；沒有名目，就是大</span></li>', '<li><b>Great fish</b> ×' + log['大魚'] + '<span class="dim"> — found in the sea off the shore and in the deep sea alike; it has no name, it is simply big</span></li>');
        h += tr('</ul><p class="dim small">撒網只撈淺水的魚（深海上也撒得，撈上來的還是淺水魚）；釣竿釣湖、川與離岸兩格以外的海，大鉤釣深海（離陸地、沙洲十八格以外的淼，上鉤的四條裡三條是凡魚）。生吃只有飽，在灶上烤了吃，一頓之內有一樣小增益；一次只有一頓，吃了新的換掉舊的。</p>', '</ul><p class="dim small">A cast net catches only shallow-water fish (you can cast it over the deep sea too, but what comes up is still shallow-water fish). A rod fishes lakes, rivers and the sea more than two tiles from shore; a big hook fishes the deep sea (deep water more than eighteen tiles from land and sandbars, where three bites in four are ordinary fish). Eaten raw, fish only fills you; grilled on a stove, it gives a small buff for one meal. You have one meal at a time: a new one replaces the old.</p>'); }
      h += tr('<h3>地方</h3><ul>', '<h3>Places</h3><ul>');
      for (const pl of w.places) {
        const st = p.places[pl.id] || 0;
        h += tr('<li>' + (st === 0 ? '<span class="dim">＿＿</span>' : '<b>' + pl.name + '</b>' + (st === 2 ? '　' + esc(pl.text) : '　<span class="dim">（見過，未讀）</span>')) + '</li>', '<li>' + (st === 0 ? '<span class="dim">＿＿</span>' : '<b>' + EN.cap(tf(pl, 'name')) + '</b>' + (st === 2 ? ' — ' + esc(tf(pl, 'text')) : ' <span class="dim">(seen, not yet read)</span>')) + '</li>');
      }
      h += tr('</ul><h3>生靈</h3><p>' + (p.creatures.length ? p.creatures.map(t => (DB[t] && DB[t].name) || t).join('　') : '<span class="dim">還沒見過</span>') + '</p>', '</ul><h3>Creatures</h3><p>' + (p.creatures.length ? p.creatures.map(t => EN.cap(tnT(t))).join(' · ') : '<span class="dim">none seen yet</span>') + '</p>');
      h += this.travelHtml();   // v0.9.21：到過的地域、少見的生靈、觀星
      h += this.ziHtml();   // v0.9.69：字典
      if (p.codex) h += tr('<p class="dim small">魔物誌在上面另一頁。</p>', '<p class="dim small">The Bestiary has its own page, above.</p>');
      { const bs = p.bosses || {}, ids = Object.keys(BOSSES).filter(id => bs[id]), feats = p.feats || [];   // 大魔王與成就（v0.8.7）
        if (ids.length || p.fight || p.bossBuff) h += tr('<h3>大魔王</h3>' + (this.buffLayers() ? '<p class="small">剩下的大魔王都 +' + Math.round(this.buffLayers() * BUFF_STEP * 100) + '%（命與傷害；沒拿經斃過 ' + (p.bossBuff || 0) + ' 隻，一隻兩成' + (p.fight && p.fight.penal ? '，這一場沒拿經也算一層' : '') + '）。</p>' : '') + '<ul>' + Object.keys(BOSSES).map(id => '<li>' + (bs[id] ? '<b>' + BOSSES[id].feat + '</b>　第 ' + bs[id].day + ' 日 · ' + DIFF[bs[id].diff].name + ' · ' + (bs[id].solo ? '獨力' : '有神獸護駕') + (bs[id].buff ? ' · +' + Math.round(bs[id].buff * (bs[id].step || 0.1) * 100) + '%' : '') + (bs[id].jing === false ? ' · 無經' : '') + (RING[id] ? ' · 得' + RING[id][1] : '') + ((p.trophies || {})[id] ? ' · 得' + p.trophies[id].n : '') : p.fight && p.fight.id === id ? '<b>' + BOSSES[id].zone + '</b>　正在打' : '<span class="dim">＿＿</span>') + '</li>').join('') + '</ul>', '<h3>Great demons</h3>' + (this.buffLayers() ? '<p class="small">The remaining great demons are all +' + Math.round(this.buffLayers() * BUFF_STEP * 100) + '% (life and damage: ' + (p.bossBuff || 0) + ' slain without their scrolls, 20% each' + (p.fight && p.fight.penal ? ', and entering this fight without the scroll counts as one more layer' : '') + ').</p>' : '') + '<ul>' + Object.keys(BOSSES).map(id => '<li>' + (bs[id] ? '<b>' + tn(BOSSES[id].feat) + '</b> — day ' + bs[id].day + ' · ' + tn(DIFF[bs[id].diff].name) + ' · ' + (bs[id].solo ? 'alone' : 'with guardian aid') + (bs[id].buff ? ' · +' + Math.round(bs[id].buff * (bs[id].step || 0.1) * 100) + '%' : '') + (bs[id].jing === false ? ' · no scroll' : '') + (RING[id] ? ' · gained the ' + tn(RING[id][1]) : '') + ((p.trophies || {})[id] ? ' · gained ' + ({ '豨牙': 'a Fengxi tusk', '修蛇骨': 'a Xiushe vertebra', '風羽': 'a Dafeng plume', '朱髮': 'a lock of vermilion hair' }[p.trophies[id].n] || tn(p.trophies[id].n)) : '') : p.fight && p.fight.id === id ? '<b>' + tn(BOSSES[id].zone) + '</b> — fighting now' : '<span class="dim">＿＿</span>') + '</li>').join('') + '</ul>');
        if (p.key2) h += tr('<p class="small">第 ' + p.key2.day + ' 日得一' + KEY2.unit + '<b>' + KEY2.name + '</b>：從不周山天柱折斷的裂口垂下來，往紙的背面去。通往下一章的鑰——不佔囊，死了也不會掉；下一章還沒寫成，入口就在那道裂口' + (p.gongStele ? '，旁邊立著一塊碑' : '') + '。</p>', '<p class="small">On day ' + p.key2.day + ' you gained a length of <b>' + tn(KEY2.name) + '</b>. It hangs from the crack where the pillar of heaven broke on Buzhou Mountain, leading to the back of the paper: the key to the next chapter. It takes no bag space and is not lost when you die. The next chapter is not written yet; its entrance is that crack' + (p.gongStele ? ', with a stele standing beside it' : '') + '.</p>');   // v0.9.11；v0.9.12 入口定在不周山；v0.9.13 裂口旁的碑
        const solos = Object.keys(RING).filter(id => bs[id] && bs[id].solo).length, pct = (k) => '+' + Math.round((k - 1) * 100) + '%';
        h += tr('<h3 id="j-feats">戰績</h3>' + (feats.length ? '<ul>' + feats.map(x => '<li>' + esc(x.text) + '　<span class="dim">第 ' + x.day + ' 日</span></li>').join('') + '</ul>' : '<p class="dim">還沒有戰績。斃了大魔王，難度、加成、獨力與否都記在這裡。</p>')
          + '<p class="dim small">' + ((p.bosses || {})['共工'] ? '共工已斃（' + (p.bosses['共工'].jing ? '拿著立極卷' : '無經') + '）。' : this.ringsAll() ? '共工在不周山等著：' : '共工（三個魂環集齊才進得了不周山）：') + '拿了共工經去打 ' + pct(this.gongK(true)) + '，沒拿 ' + pct(this.gongK(false)) + '（算法見生存之道）；其中獨力斃的大魔王 ' + solos + ' 隻，+' + SOLO_BUFF[Math.min(3, solos)] + '%，另外加上去、不相乘。</p>', '<h3 id="j-feats">Deeds</h3>' + (feats.length ? '<ul>' + feats.map(x => '<li>' + featEn(x.text) + ' — <span class="dim">day ' + x.day + '</span></li>').join('') + '</ul>' : '<p class="dim">No deeds yet. Slay a great demon and the difficulty, the bonus, and whether you did it alone are recorded here.</p>')
          + '<p class="dim small">' + ((p.bosses || {})['共工'] ? 'Gonggong is slain (' + (p.bosses['共工'].jing ? 'with the Pillar Scroll' : 'without a scroll') + '). ' : this.ringsAll() ? 'Gonggong waits on Buzhou Mountain. ' : 'Gonggong (you can enter Buzhou Mountain only with all three soul rings). ') + 'If you fight him with his scroll, he is ' + pct(this.gongK(true)) + '; without it, ' + pct(this.gongK(false)) + ' (The Way to Survive explains the reckoning); of the great demons, you slew ' + solos + ' alone, +' + SOLO_BUFF[Math.min(3, solos)] + '%, added on top rather than multiplied.</p>') + this.teaseHtml(); }   // v0.8.23 使用者定：獨力的加成跟公式相加
      if (p.xuan) {   // 玄武的經卷與惜字亭的願（v0.8.8）
        const sc = p.scrolls || [], BT = { '': '還沒挑戰', held: '拿著經', fightJing: '拿著經在打', won: '拿著經斃了', fightNo: '沒拿牠的經在打', 'fightNo blink': '沒拿經在打', miss: '沒拿經斃了', ask: '三個魂環集齊了', trialOn: '立極還沒過', got: '拿著立極卷' };   // 後四個是第四顆珠（v0.9 補）
        const BT_EN = { '': 'not yet challenged', held: 'scroll in hand', fightJing: 'fighting with the scroll', won: 'slain with the scroll', fightNo: 'fighting without its scroll', 'fightNo blink': 'fighting without the scroll', miss: 'slain without the scroll', ask: 'all three soul rings gathered', trialOn: 'Pillar trial not yet passed', got: 'Pillar Scroll in hand' };   // v0.9.84 英文
        h += tr('<h3>經卷</h3><p class="dim small">四顆珠：' + BEADS.map(id => id + BT[this.beadOf(id)]).join('、') + (this.missCount() ? '；玄武的試煉，影子 +' + Math.round(this.missCount() * TRIAL_STEP * 100) + '%，六成的隨你打，九成的大魔王一卷最多試 ' + TRIAL_TRIES_BOSS + ' 回、共工 ' + TRIAL_TRIES + ' 回' : '') + (p.puppet ? '；錯過 ' + p.puppet + ' 卷' : '') + (p.jingOld ? '；玄武出來之前斃的大魔王，那一卷不算錯過' : '') + '。</p>', '<h3>Scrolls</h3><p class="dim small">The four beads: ' + BEADS.map(id => tn(id) + ', ' + BT_EN[this.beadOf(id)]).join('; ') + (this.missCount() ? '. In the Black Tortoise’s trials the shadows are +' + Math.round(this.missCount() * TRIAL_STEP * 100) + '%: fight the 60% shadows as often as you like; the 90% ones allow at most ' + TRIAL_TRIES_BOSS + ' tries per scroll for a great demon and ' + TRIAL_TRIES + ' for Gonggong' : '') + (p.puppet ? '; ' + EN.pl(p.puppet, 'scroll') + ' missed' : '') + (p.jingOld ? '; great demons slain before the Black Tortoise appeared don’t count as missed scrolls' : '') + '.</p>');
        if (this.xuanLayers()) h += tr('<p class="small">玄甲 ' + this.xuanLayers() + ' 層（' + Object.keys(p.xuanjia).filter(id => RING[id]).map(id => JING[id] ? JING[id].shade : id).join('、') + '）：罩在衣甲外，震、窒、心、溺、灼各減 ' + Math.round(this.xuanLayers() * XUAN_STEP * 100) + '%。</p>', '<p class="small">Black Shell, ' + EN.pl(this.xuanLayers(), 'layer') + ' (' + Object.keys(p.xuanjia).filter(id => RING[id]).map(id => JING[id] ? tn(JING[id].shade) : tn(id)).join(', ') + '): worn over your clothes and armour, it cuts quake, choke, dread, drowning and burn damage by ' + Math.round(this.xuanLayers() * XUAN_STEP * 100) + '% each.</p>');   // v0.8.34
        const last = {}; for (const x of sc) last[x.id] = x;   // 同一隻取過幾回，只列最後一回（v0.8.10）
        h += tr('<p>' + (p.jingFor && JING[p.jingFor] ? '手上：<b>' + JING[p.jingFor].scroll + '</b>' + ((p.shade9 || {})[p.jingFor] ? '（九成的影子也斃過）' : '（只斃過六成的影子）') : '<span class="dim">手上沒有經卷。</span>') + '</p>', '<p>' + (p.jingFor && JING[p.jingFor] ? 'In hand: <b>' + tn(JING[p.jingFor].scroll) + '</b>' + ((p.shade9 || {})[p.jingFor] ? ' (you have slain the 90% shadow too)' : ' (you have slain only the 60% shadow)') : '<span class="dim">No scroll in hand.</span>') + '</p>');
        h += tr(sc.length ? Object.values(last).map(x => '<p><b>' + JING[x.id].scroll + '</b>　<span class="dim">第 ' + x.day + ' 日取' + (x.k ? '（' + (x.k >= 0.9 ? '九成' : '六成') + '的影子）' : '') + (x.dust ? '；第 ' + x.dust + ' 日拿它斃了' + BOSSES[x.id].zone + '，化作塵埃' : '') + (x.lost ? '；第 ' + x.lost + ' 日換成別卷，散了' : '') + '</span></p><ul>' + JING[x.id].lines.map(l => '<li>' + l + '</li>').join('') + '</ul>').join('') : '<p class="dim">還沒取到經卷。玄武在北海的玄洲。</p>', sc.length ? Object.values(last).map(x => '<p><b>' + tn(JING[x.id].scroll) + '</b> — <span class="dim">taken on day ' + x.day + (x.k ? ' (from the ' + (x.k >= 0.9 ? '90%' : '60%') + ' shadow)' : '') + (x.dust ? '; on day ' + x.dust + ' you slew ' + tn(BOSSES[x.id].zone) + ' with it, and it turned to dust' : '') + (x.lost ? '; on day ' + x.lost + ' you swapped it for another, and it scattered' : '') + '</span></p><ul>' + tf(JING[x.id], 'lines').map(l => '<li>' + l + '</li>').join('') + '</ul>').join('') : '<p class="dim">No scrolls taken yet. The Black Tortoise is on Xuan Isle, in the northern sea.</p>');
      }
      if (p.xuan || p.wish || p.redeemed) {   // 願（v0.8.8）；還了願（v0.9.10）就把結語抄在這裡
        const r = p.redeemed;
        const WISH_EN = '“I will not let a single word on this paper wash away.”';   // v0.9.84 英文（WISH_TEXT 的英文，跟許願的提示同一句）
        h += tr('<h3>願</h3><p>' + (r ? (r.late ? '第 ' + r.day + ' 日在惜字亭補許即還：' + WISH_TEXT : '第 ' + p.wish.day + ' 日在惜字亭許願：' + WISH_TEXT + '第 ' + r.day + ' 日還了。') : p.wish ? '第 ' + p.wish.day + ' 日在惜字亭許願：' + WISH_TEXT + '<span class="dim">　' + ((p.bosses || {})['共工'] ? '共工斃了，回惜字亭還願。' : '還願要等斃了共工。') + '</span>' : '<span class="dim">還沒許願。惜字亭在你被寫出來的地方附近。</span>') + '</p>', '<h3>Vow</h3><p>' + (r ? (r.late ? 'On day ' + r.day + ', at the Pavilion of Cherished Words, you made the vow and fulfilled it at once: ' + WISH_EN : 'On day ' + p.wish.day + ', at the Pavilion of Cherished Words, you vowed: ' + WISH_EN + ' You fulfilled it on day ' + r.day + '.') : p.wish ? 'On day ' + p.wish.day + ', at the Pavilion of Cherished Words, you vowed: ' + WISH_EN + '<span class="dim"> — ' + ((p.bosses || {})['共工'] ? 'Gonggong is slain; go back to the pavilion and fulfil your vow.' : 'You can fulfil it once Gonggong is slain.') + '</span>' : '<span class="dim">No vow made yet. The Pavilion of Cherished Words is near the place where you were written.</span>') + '</p>');
        if (r) h += '<div class="ending-j">' + this.endingText().map(x => '<p>' + x + '</p>').join('') + '</div>';
      }
      h += tr('<h3>日子</h3><p>第 ' + this.day() + ' 日 · 膽氣第 ' + (this.test ? '∞ 重（測試格）' : this.level() + ' 重（' + fmt(p.cour) + '，下一重 ' + fmt(this.levelAt(this.level() + 1)) + '）') + ' · 睡過 ' + this.stats.nights + ' 夜 · 走過 ' + w.seenCount() + ' 格 · 取了 ' + this.stats.gathered + ' 次 · 造了 ' + this.stats.crafted + ' 件 · 斃 ' + this.stats.kills + ' · 被咬 ' + this.stats.bites + ' 口 · 死過 ' + p.deaths + ' 次 · 自動存在「繼續遊戲」' + (this.mark ? '，上回存進第' + SLOT_NAMES[this.mark.n] + '格' : '，還沒存進任何一格') + '</p>', '<h3>Your days</h3><p>Day ' + this.day() + ' · courage ' + (this.test ? 'tier ∞ (test slot)' : 'tier ' + this.level() + ' (' + fmt(p.cour) + '; next tier at ' + fmt(this.levelAt(this.level() + 1)) + ')') + ' · slept ' + EN.pl(this.stats.nights, 'night') + ' · ' + w.seenCount() + ' tiles explored · gathered ' + EN.pl(this.stats.gathered, 'time') + ' · made ' + EN.pl(this.stats.crafted, 'thing') + ' · ' + this.stats.kills + ' slain' + ' · bitten ' + EN.pl(this.stats.bites, 'time') + ' · died ' + EN.pl(p.deaths, 'time') + ' · autosaved to “Continue”' + (this.mark ? '; last saved to slot ' + this.mark.n : '; not yet saved to any slot') + '</p>');   // v0.9.41
      $('journal-body').innerHTML = h;
    }
    codexDef(c) {   // 魔物誌：牠的甲、守（v0.9.33；v0.9.36 定名）；神獸不寫，共工看海陸空哪一相
      const t = { '蜃': '蜃', '鑿齒': '齒', '蠱雕': '雕', '畢方': '畢', '修蛇': '修蛇', '封豨': '豨', '大風': '大風' }[c.id], pct = (v) => v ? Math.round(v * 100) + '%' : tr('無', 'none');
      if (c.id === '共工') return tr('<p class="cx-def">' + DMG_NAME.hide + '、' + DMG_NAME.ward + '：看他是海、陸、空哪一相——對的神兵全傷（神兵打他都再乘三分之二）、錯的三成，凡兵只有三分之一。</p>', '<p class="cx-def">Hide and ward: it depends on which aspect he is in: sea, land or sky. The right divine weapon deals full damage (against him, every divine weapon’s damage is further multiplied by two thirds), a wrong one 30%, an ordinary weapon only a third.</p>');
      if (!t) return ''; const d = G.DEFENSE[t] || [0, 0];
      return tr('<p class="cx-def">' + DMG_NAME.hide + ' ' + pct(d[0]) + '、' + DMG_NAME.ward + ' ' + pct(d[1]) + (c.id === '鑿齒' ? '；正面的盾另擋九成' + DMG_NAME.phys + '傷，' + DMG_NAME.magic + '傷穿得過' : '') + '。</p>', '<p class="cx-def">Hide ' + pct(d[0]) + ', ward ' + pct(d[1]) + (c.id === '鑿齒' ? '; from the front its shield blocks another 90% of form damage, but spirit damage gets through' : '') + '.</p>');
    }
    codexHtml() {   // 魔物誌：四組卡片，遇過的寫全，沒遇過的蓋著
      const p = this.player;
      const GN = { '小魔王': 'Lesser demons', '神獸': 'Guardian beasts', '大魔王': 'Great demons', '終極': 'The last foe' };   // v0.9.84 英文：組名（組名本身是鍵，不改）
      return tr(CODEX_GROUPS.map(g => '<h3>' + g + '</h3><div class="codex">' + CODEX.filter(c => c.group === g).map(c => c.seen(p)
        ? '<div class="codex-card"><div class="cx-head"><span class="cx-ch" style="color:' + c.ink + '">' + c.ch + '</span><b>' + c.name + '</b><span class="cx-tag">' + c.group + '</span></div><div class="cx-from">' + c.from + '</div>' + c.note.map(n => '<p>' + n + '</p>').join('') + this.codexDef(c) + '<div class="cx-where">在' + c.where + '</div></div>'
        : '<div class="codex-card locked"><div class="cx-head"><span class="cx-ch">？</span><b>未遇</b><span class="cx-tag">' + c.group + '</span></div><p class="cx-hint">' + c.hint + '</p></div>').join('') + '</div>').join('') + '<p class="dim small">遇上了才寫得進來。</p>', CODEX_GROUPS.map(g => '<h3>' + (GN[g] || g) + '</h3><div class="codex">' + CODEX.filter(c => c.group === g).map(c => c.seen(p)
        ? '<div class="codex-card"><div class="cx-head"><span class="cx-ch" data-han style="color:' + c.ink + '">' + c.ch + '</span><b>' + EN.cap(c.en || tn(c.name)) + '</b><span class="cx-tag">' + (GN[c.group] || c.group) + '</span></div><div class="cx-from">' + tf(c, 'from') + '</div>' + tf(c, 'note').map(n => '<p>' + n + '</p>').join('') + this.codexDef(c) + '<div class="cx-where">Where: ' + tf(c, 'where') + '</div></div>'
        : '<div class="codex-card locked"><div class="cx-head"><span class="cx-ch">?</span><b>Not yet met</b><span class="cx-tag">' + (GN[c.group] || c.group) + '</span></div><p class="cx-hint">' + tf(c, 'hint') + '</p></div>').join('') + '</div>').join('') + '<p class="dim small">Only what you have met can be written here.</p>');
    }

    // ---------- 輸入 ----------
    bindInput() {
      $('name-more').addEventListener('click', () => this.nameMore());
      $('xie-line-next').addEventListener('click', () => this.xie && this.xieLine(1)); $('xie-seal-next').addEventListener('click', () => this.xie && this.xieSeal(1)); $('xie-save').addEventListener('click', () => this.saveXie()); $('xie-close').addEventListener('click', () => this.closeXie());   // 寫生（v0.9.66）
      $('purse-take').addEventListener('click', () => this.purseTake('tab')); $('purse-all').addEventListener('click', () => this.purseTake(null)); $('purse-close').addEventListener('click', () => this.closePurse());   // v0.8.29 荷包   // v0.8.28 取名框：挑一個，或換一批
      window.addEventListener('keydown', (ev) => {
        if (ev.repeat && !DIRS[ev.code]) return;
        if (!$('start').classList.contains('hidden')) return;   // 起始頁的按鍵在 boot() 裡管
        if (Xfer.isOpen()) return;   // 匯出／匯入的視窗開著（v0.9.3）：打字、Esc 都歸它
        if (this.demoDone) { ev.preventDefault(); return; }   // 試玩到此（v0.9.38）：只剩「匯出這一局」「回到主頁」兩顆鈕
        if ((ev.code === 'Slash' || ev.code === 'NumpadDivide' || ev.key === '/') && !this.xie) { ev.preventDefault(); this.snapshot(); return; }   // 一鍵截圖（v0.9.66 使用者提）：生存之道開著時 / 照舊跳到檢索框（那邊先攔下）
        if (this.player.dead) { if (ev.code === 'Enter' || ev.code === 'Space') { ev.preventDefault(); if (this.player.fallCause && this.diff.revive) this.fallPick('up'); else this.respawn(); } return; }
        if (this.flight && !this.paused) { ev.preventDefault(); return; }   // 騎鵬（v0.9.26）：飛的十六息裡按什麼都不作數；v0.9.34 自查：飛到一半暫停了（切走分頁），Esc 照樣關得掉暫停
        if (this.naming) {   // 取名框：v0.8.28 數字鍵挑；v0.8.29 一批十二個，鍵盤最上一排 1–9、0、−、= 挑，空白鍵換一批；Enter／E／Esc 第一個（一定要有個名字）
          const i = NAME_KEYS.indexOf(ev.code.replace(/^Numpad(?=[0-9]$)/, 'Digit')); ev.preventDefault();
          if (i >= 0) { if (i < (this.naming.list || []).length) this.nameOk(i); }
          else if (ev.code === 'Space') this.nameMore();
          else if (['Enter', 'NumpadEnter', 'KeyE', 'Escape'].indexOf(ev.code) >= 0) this.nameOk(0);
          return; }
        if (this.seaAsk) {
          if (ev.code === 'KeyY' || ev.code === 'Enter') this.seaGo(); else if (ev.code === 'KeyN' || ev.code === 'Escape') this.closeSea();
          ev.preventDefault(); return;
        }
        if (this.warnOpen) { if (['Enter', 'Escape', 'Space', 'KeyE'].indexOf(ev.code) >= 0) this.closeWarn(); ev.preventDefault(); return; }
        if (this.bossAsk) { if (ev.code === 'KeyY' || ev.code === 'Enter') this.bossYes(); else if (ev.code === 'KeyN' || ev.code === 'Escape') this.bossNo(); ev.preventDefault(); return; }
        if (this.endingOpen) {   // 還願的結語（v0.9.10）：Enter、Esc、E、空白鍵繼續；上下鍵捲
          const pn = $('ending').querySelector('.panel'), dy = { ArrowDown: 60, ArrowUp: -60, PageDown: 300, PageUp: -300, KeyS: 60, KeyW: -60 }[ev.code];
          if (dy && pn) pn.scrollBy(0, dy); else if (['Enter', 'NumpadEnter', 'Escape', 'KeyE', 'Space'].indexOf(ev.code) >= 0) this.closeEnding();
          ev.preventDefault(); return;
        }
        if (this.tutor) {   // 教程（v0.9.19）：→／Enter／E／空白鍵下一頁、← 上一頁、Esc 跳過
          if (['ArrowRight', 'Enter', 'NumpadEnter', 'KeyE', 'Space', 'KeyD'].indexOf(ev.code) >= 0) this.tutorGo(1); else if (ev.code === 'ArrowLeft' || ev.code === 'KeyA') this.tutorGo(-1); else if (ev.code === 'Escape') this.closeTutor();
          ev.preventDefault(); return; }
        if (this.talking) { const n = /^Digit[1-9]$/.test(ev.code) ? +ev.code.slice(5) : 0; if (n) this.talkPick(n - 1); else if (ev.code === 'Enter' || ev.code === 'KeyE' || ev.code === 'Space') this.talkPick('first'); else if (ev.code === 'Escape') this.talkPick('last'); ev.preventDefault(); return; }   // 玄武、惜字亭的話（v0.8.8）
        if (this.takeAsk) { if (ev.code === 'KeyY' || ev.code === 'Enter') this.takeYes(); else if (ev.code === 'KeyN' || ev.code === 'Escape') this.takeNo(); ev.preventDefault(); return; }
        if (this.fogAsk) {
          if (ev.code === 'KeyY' || ev.code === 'Enter') { if (this.count('扇')) this.fogUseFan(); else this.fogRefuse(); }
          else if (ev.code === 'KeyN' || ev.code === 'Escape') this.fogRefuse();
          ev.preventDefault(); return;
        }
        if (this.gaze) { this.gazeKey(ev); return; }   // 觀星的時候：轉頭、遠近、換星官，T／Esc 低頭（v0.9.16）
        if (this.xie) { this.xieKey(ev); return; }   // 寫生（v0.9.66）：選畫幅、題字、印、構圖、存圖
        if (this.qin && !this.userPaused && !this.panelOpen() && this.qinKey(ev)) return;   // 撫琴（v0.9.66）
        if (!$('voyage').classList.contains('hidden')) return;
        if (this.userPaused) { if (ev.code === 'Escape') { if (!$('help').classList.contains('hidden')) $('help').classList.add('hidden'); else this.togglePause(); ev.preventDefault(); } return; }   // 暫停時開著幫助：Esc 先關幫助
        if (this.player.knock > 0) { ev.preventDefault(); return; }
        if (!$('read').classList.contains('hidden')) { if (['KeyE', 'Enter', 'Space', 'Escape'].indexOf(ev.code) >= 0) { this.closeRead(); ev.preventDefault(); } return; }
        if (this.chestAt) { if (['KeyE', 'Escape'].indexOf(ev.code) >= 0) { this.closeChest(); ev.preventDefault(); } return; }
        if (this.purseAt) {   // v0.8.29 荷包：數字鍵換一檔、Enter 取這一份、A 全部取回、E／Esc 離開
          const d = /^Digit([1-9])$/.exec(ev.code); ev.preventDefault();
          if (d) { this.purseTab = +d[1] - 1; this.buildPurse(); } else if (ev.code === 'Enter') this.purseTake('tab'); else if (ev.code === 'KeyA') this.purseTake(null); else if (['KeyE', 'Escape'].indexOf(ev.code) >= 0) this.closePurse();
          return; }
        if (this.stoveAt) { if (['KeyE', 'KeyF', 'Escape', 'Enter'].indexOf(ev.code) >= 0) { this.closeStove(); ev.preventDefault(); } return; }
        if (this.dingAt) { if (['KeyE', 'KeyF', 'Escape', 'Enter'].indexOf(ev.code) >= 0) { this.closeDing(); ev.preventDefault(); } return; }
        if (this.kilnAt) { if (['KeyE', 'KeyF', 'Escape', 'Enter'].indexOf(ev.code) >= 0) { this.closeKiln(); ev.preventDefault(); } return; }
        if (this.shipUIOpen) { if (ev.code === 'KeyC') { this.closeShipUI(); if ($('craft').classList.contains('hidden')) this.toggleCraft(); ev.preventDefault(); } else if (['KeyE', 'Escape', 'Enter'].indexOf(ev.code) >= 0) { this.closeShipUI(); ev.preventDefault(); } return; }   // v0.8.23 使用者定：船上 C 輪著按——船的介面 → 隨身製作 → 回遊戲
        if (this.teleOpen) { if (['KeyE', 'Escape'].indexOf(ev.code) >= 0) { this.closeTele(); ev.preventDefault(); } return; }
        if (!$('nong').classList.contains('hidden')) {   // 農書開著（v0.9.19）：數字鍵換頁、K／Esc／E 合上
          const d = /^Digit([1-4])$/.exec(ev.code); if (d) { this.nongTab = NONG_TABS[+d[1] - 1][0]; this.renderNong(); } else if (['KeyK', 'Escape', 'KeyE'].indexOf(ev.code) >= 0) this.toggleNong();
          if (ev.code !== 'Tab') ev.preventDefault(); return; }
        if (ev.code === 'KeyK') { this.toggleNong(); ev.preventDefault(); return; }   // 農書（v0.9.19）
        if (ev.code === 'Escape') {
          const open = ['help', 'map', 'journal', 'craft'].filter(id => !$(id).classList.contains('hidden'));
          if (open.length) open.forEach(id => $(id).classList.add('hidden')); else this.togglePause();
          ev.preventDefault(); return;
        }
        if (ev.code === 'KeyH') { $('help').classList.toggle('hidden'); ev.preventDefault(); return; }
        if (!$('help').classList.contains('hidden')) return;
        if (ev.code === 'KeyM') { $('journal').classList.add('hidden'); $('craft').classList.add('hidden'); this.toggleMap(); ev.preventDefault(); return; }
        if (ev.code === 'KeyJ') { $('map').classList.add('hidden'); $('craft').classList.add('hidden'); this.toggleJournal(); ev.preventDefault(); return; }
        if (ev.code === 'KeyC') { $('map').classList.add('hidden'); $('journal').classList.add('hidden'); if (this.player.sailing && this.player.ship && $('craft').classList.contains('hidden')) this.openShipUI(); else this.toggleCraft(); ev.preventDefault(); return; }   // v0.8.21：船上 C 開船的介面（裡面有鈕切到製作面板）
        const craftOpen = !$('craft').classList.contains('hidden');
        if (craftOpen) {
          if (/^Digit[1-9]$/.test(ev.code)) { const r = this.visibleRecipes()[+ev.code[5] - 1]; if (r && !r.choose) this.craft(r.id); ev.preventDefault(); }
          return;
        }
        if (!$('map').classList.contains('hidden')) {   // 地圖開著（v0.8.24）：+／− 放大縮小，方向鍵或 WASD 挪
          if (ev.code === 'Equal' || ev.code === 'NumpadAdd') { this.zoomMap(1); ev.preventDefault(); } else if (ev.code === 'Minus' || ev.code === 'NumpadSubtract') { this.zoomMap(-1); ev.preventDefault(); }
          else if (DIRS[ev.code]) { const [dx, dy] = DIRS[ev.code]; this.panMap(dx, dy); ev.preventDefault(); }
          else if (ev.code === 'KeyG') { this.toggleGuide(); ev.preventDefault(); }   // 指路（v0.9.8）
          else if (this.guideOn && /^Digit[1-9]$/.test(ev.code)) { const z = this.nestKnown()[+ev.code[5] - 1]; if (z) this.guideTo(z.id); ev.preventDefault(); }
          return;
        }
        if (!$('journal').classList.contains('hidden')) return;
        const p = this.player;
        if (DIRS[ev.code]) { this.keys.add(ev.code); this.stopWalk(); ev.preventDefault(); return; }   // 方向鍵一按，滑鼠點的路就不走了、也不跟了
        if (SHIP_KEYS[ev.code]) { if (p.sailing) { this.keys.add(ev.code); this.stopWalk(); } ev.preventDefault(); return; }
        if (ev.code === 'Digit7' || ev.code === 'Digit8' || ev.code === 'Digit9') { this.drawGodN(+ev.code[5] - 7); ev.preventDefault(); return; }   // v0.8.19 使用者定：7、8、9 各拿一件神兵（L、P 照舊）
        if (ev.code === 'KeyB') { this.cycleHold(); ev.preventDefault(); return; }   // B：船艙換一艘（v0.8.19）   // v0.8.17 使用者定：數字鍵不再選囊；在船上 1 左 2 上 3 下 4 右開船
        switch (ev.code) {
          case 'KeyE': case 'Space': this.keys.add(ev.code); this.pressGather(); break;
          case 'KeyF': case 'Enter': this.pressPlace(); break;
          case 'KeyV': this.useItem(); break;
          case 'KeyR': this.sleep(); break;
          case 'KeyP': { const h = this.activeTool(); if (h && GODS.indexOf(h.n) >= 0) this.putAway(); else this.cycleGroup('weapon'); break; }   // P 換武器；拿著神兵時 P 收回
          case 'KeyO': this.cycleGroup('farm'); break;   // O 換農具（v0.6.4；N 是靜音）
          case 'KeyL': this.drawGod(); break;
          case 'KeyY': this.toggleSling(); break;
          case 'KeyT': this.toggleGaze(); break;   // 觀天（v0.9.16）
          case 'KeyX': this.openXie(); break;   // 寫生（v0.9.66）
          case 'KeyN': this.message(SFX.toggle() ? tr('已靜音', 'Muted') : tr('聲音已開', 'Sound on')); break;
          case 'BracketLeft': this.cycle(-1); break;
          case 'KeyQ': this.pressFeed(); break;   // Q 餵（v0.6.7；囊往前一格改用 [ 與滾輪）
          case 'BracketRight': case 'KeyZ': case 'Tab': this.cycle(1); break;
          case 'Equal': if (!ev.shiftKey) { this.pressCatch(); break; }   // = 捉（v0.6.7）；Shift+=（也就是＋）照舊放大
          case 'NumpadAdd': this.renderer.tile = Math.min(56, this.renderer.tile + 4); break;
          case 'Minus': case 'NumpadSubtract': this.renderer.tile = Math.max(28, this.renderer.tile - 4); break;
          default: return;
        }
        ev.preventDefault();
      });
      window.addEventListener('keyup', (ev) => { this.keys.delete(ev.code); if (this.gaze) this.gaze.held.delete(ev.code); });
      { const sk = $('sky'), at = (ev) => [ev.clientX, ev.clientY];   // 觀星：拖曳轉頭、滾輪遠近、指著星看名字
        sk.addEventListener('mousedown', (ev) => { if (!this.gaze) return; this.gaze.drag = at(ev); this.gaze.mouse = at(ev); sk.classList.add('drag'); ev.preventDefault(); });
        window.addEventListener('mousemove', (ev) => { const g = this.gaze; if (!g) return; g.mouse = at(ev); if (g.drag && this.sky && this.sky.F) { const k = (this.renderer.dpr || 1) / this.sky.F; g.az -= (ev.clientX - g.drag[0]) * k; g.alt = Math.max(GAZE_ALT_MIN, Math.min(GAZE_ALT_MAX, g.alt + (ev.clientY - g.drag[1]) * k)); g.drag = at(ev); } });
        window.addEventListener('mouseup', () => { if (this.gaze) this.gaze.drag = null; sk.classList.remove('drag'); });
        sk.addEventListener('wheel', (ev) => { if (!this.gaze) return; this.gazeZoom(ev.deltaY < 0 ? 1 : -1); ev.preventDefault(); }, { passive: false });
        sk.addEventListener('contextmenu', (ev) => ev.preventDefault()); }
      window.addEventListener('blur', () => this.keys.clear());
      const cv = $('world');
      cv.addEventListener('contextmenu', (ev) => ev.preventDefault());
      cv.addEventListener('mousedown', (ev) => {
        if (this.paused || this.flight || this.player.dead || this.player.knock > 0) return;   // 騎鵬（v0.9.26）飛著的時候點了不算
        const r = this.renderer, T = r.tile, p = this.player, q = this.unTilt(ev.clientX, ev.clientY);   // 共工的空把畫面斜了，點的地方照轉回來算（v0.9）
        const fx = (q.x - (r.w / 2 - r.camX * T)) / T, fy = (q.y - (r.h / 2 - r.camY * T)) / T;
        let ent = null, bd = 0.75;   // 點到會動的生靈（照牠畫在哪裡算，魄摸不著不算）
        for (const e of this.ents.list) { if (e.type === '魄') continue; const big = e.type === '牛', bx = big ? e.bx / 2 : 0, by = big ? e.by / 2 : 0, dd = Math.hypot(e.rx - bx + 0.5 - fx, e.ry - by + 0.5 - fy) - (big ? 0.5 : 0); if (dd < bd) { bd = dd; ent = e; } }   // 野牛照身子的中間算，兩格都點得到
        const wx = ent ? ent.x : Math.floor(fx), wy = ent ? ent.y : Math.floor(fy), d = U.cheb(wx, wy, p.x, p.y);
        if (d === 0) return;
        if (ent && d > 1 && this.geClick(ent)) return;   // 拿著戈點兩、三格外一直線上的獸：轉過去直接搆（v0.9.28）
        if (d > 1) { this.walkTo(wx, wy, ent); return; }   // 點遠處：空地就走上去（v0.7.1），其餘走到它旁邊、面向它；點生靈就跟著（v0.6.6）
        if (!ent && this.openGround(wx, wy) && !DB[this.world.get(wx, wy)].yield) { this.walkTo(wx, wy); return; }   // 身旁一格、上頭沒東西可取的空地（白紙、路、灰、雪……）：走過去（v0.7.1）
        this.stopWalk(); p.fx = wx - p.x; p.fy = wy - p.y;
        this.pressGather();   // 點身旁一格：跟按 E 一樣（v0.6.7 起左右鍵不分，觸控板好用）；放東西用 F
      });
      cv.addEventListener('mousemove', (ev) => { this.mouse = this.unTilt(ev.clientX, ev.clientY); });   // 畫面上框出滑鼠指著的格子
      cv.addEventListener('mouseleave', () => { this.mouse = null; });
      cv.addEventListener('wheel', (ev) => { this.cycle(ev.deltaY > 0 ? 1 : -1); ev.preventDefault(); }, { passive: false });
      $('dead-btn').addEventListener('click', () => this.respawn());
      $('fall-up').addEventListener('click', () => this.fallPick('up')); $('fall-home').addEventListener('click', () => this.fallPick('home'));   // 逍遙（v0.9.65）
      $('read').addEventListener('mousedown', () => this.closeRead());
      $('journal-close').addEventListener('click', () => this.toggleJournal());
      $('map-close').addEventListener('click', () => this.toggleMap());
      $('map-in').addEventListener('click', () => this.zoomMap(1)); $('map-guide').addEventListener('click', () => this.toggleGuide()); $('map-out').addEventListener('click', () => this.zoomMap(-1));   // v0.8.24 大地圖放大縮小
      { const cv = $('bigmap'); let drag = null;
        cv.addEventListener('wheel', (ev) => { ev.preventDefault(); this.zoomMap(ev.deltaY < 0 ? 1 : -1); }, { passive: false });
        cv.addEventListener('pointerdown', (ev) => { if (this.mapZoom) { drag = { x: ev.clientX, y: ev.clientY }; cv.setPointerCapture(ev.pointerId); } });
        cv.addEventListener('pointermove', (ev) => { if (!drag) return; const v = this.renderer.mapView, k = cv.width / cv.getBoundingClientRect().width / (v ? v.px : 1), dx = Math.round((drag.x - ev.clientX) * k), dy = Math.round((drag.y - ev.clientY) * k);
          if (dx || dy) { const pan = this.mapPan || (this.mapPan = { x: 0, y: 0 }); pan.x += dx; pan.y += dy; drag.x -= dx / k; drag.y -= dy / k; this.renderer.drawBigMap(this, cv); } });
        const up = () => { drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); }
      $('craft-close').addEventListener('click', () => this.toggleCraft());
      $('chest-close').addEventListener('click', () => this.closeChest());
      $('stove-close').addEventListener('click', () => this.closeStove());
      $('kiln-close').addEventListener('click', () => this.closeKiln());
      $('ding-close').addEventListener('click', () => this.closeDing());
      $('shipui-close').addEventListener('click', () => this.closeShipUI());
      $('tele-close').addEventListener('click', () => this.closeTele());
      $('shipui-craft').addEventListener('click', () => { this.closeShipUI(); this.toggleCraft(); });   // v0.8.21：船的介面裡切到製作面板
      $('warn-ok').addEventListener('click', () => this.closeWarn());
      $('takeask-yes').addEventListener('click', () => this.takeYes());
      $('bossask-yes').addEventListener('click', () => this.bossYes()); $('bossask-no').addEventListener('click', () => this.bossNo()); $('pause-flee').addEventListener('click', () => this.fleeButton()); $('pause-call').addEventListener('click', () => this.callBoss()); $('ending-go').addEventListener('click', () => this.closeEnding());
      $('demoend-out').addEventListener('click', () => { this.save(); Xfer.openExport(this.slot); });
      { const carry = () => { const el = $('demoend-carry'); if (!el) return; el.textContent = window.XIEYI_DISK ? tr('存檔留在這一格。完整版裝在同一台電腦上，打開就看得到這一局（試玩與完整版用同一個存檔資料夾）；換了電腦，存檔跟著 Steam 雲端過去。萬一沒帶過去，在這台按「匯出這一局」存成檔案，放進完整版的 import 資料夾（完整版「存檔」裡有一顆鈕打開它），重開遊戲就讀進來。', 'Your save stays in this slot. Install the full game on the same computer and this game will be there when you open it (the demo and the full game share one save folder); on another computer, your saves follow you through Steam Cloud. If they don’t come across, press “Export this game” here to save it as a file, put it in the full game’s import folder (a button in the full game’s Saves panel opens it), and restart the game to read it in.') : tr('存檔留在這一格。要帶到完整版：按「匯出這一局」存成檔案，到完整版的起始頁「匯入存檔」，就從這個早晨接著玩。', 'Your save stays in this slot. To take it to the full game, press “Export this game” to save it as a file, then use “Import save” on the full game’s start page and carry on from this very morning.'); }; carry(); EN.onChange(carry); }   // v0.9.77 Steam 版沒有匯入鈕；v0.9.78 試玩共用完整版的雲端；v0.9.87 網頁版那句也有英文、換語言跟著換   // 試玩到此（v0.9.38）：帶到完整版
      $('demoend-home').addEventListener('click', () => { this.save(); location.reload(); });
      $('takeask-no').addEventListener('click', () => this.takeNo());
      $('chest-take').addEventListener('click', () => this.takeChest());
      $('btn-pause').addEventListener('click', () => this.togglePause());
      $('totemswitch').addEventListener('click', () => { if (!this.player.dead) this.toggleTotem(); });
      $('pause-resume').addEventListener('click', () => this.togglePause());
      $('pause-help').addEventListener('click', () => $('help').classList.toggle('hidden'));
      $('pause-export').addEventListener('click', () => {   // v0.9.3 匯出這一局：先存一次，再把這一格存成檔案
        const ok = this.save() !== false;
        if (this.tabGone) { Xfer.openExport(this.slot, this.saveObj()); Xfer.note(tr('別的分頁接手了「繼續遊戲」，這個分頁不再存檔；這裡匯出的是這個分頁眼前的這一局。', 'Another tab has taken over “Continue”, so this tab no longer saves; what you export here is the game in front of you in this tab.')); return; }   // v0.9.62：原本讀「繼續遊戲」那一格，匯出的是別的分頁的局
        if (!Xfer.openExport(this.slot)) { this.message(tr('這一局還沒有存檔，匯出不了。', 'This game has no save yet, so it can’t be exported.')); return; }
        if (!ok) Xfer.note(tr('這一刻沒存進去（瀏覽器空間不夠），匯出的是上一次存的。', 'This moment couldn’t be saved (the browser is out of space); the export is your last save.'));
      });
      $('pause-home').addEventListener('click', () => {   // 回到主頁：先存檔，再回起始頁；v0.8.25 起存不進去先說一聲，再按一次才照樣回去
        const b = $('pause-home'); clearTimeout(this.homeArmT);
        if (!this.homeArm && this.save() === false) { this.homeArm = true; b.textContent = tr('沒存進去，再按一次照樣回主頁', 'Not saved. Press again to go to the main menu anyway'); this.homeArmT = setTimeout(() => { this.homeArm = false; b.textContent = tr('回到主頁', 'Main Menu'); }, 5000); return; }
        location.reload(); });
      $('btn-map').addEventListener('click', () => { if (this.userPaused || this.player.dead || this.player.knock > 0) return; $('journal').classList.add('hidden'); $('craft').classList.add('hidden'); this.toggleMap(); });
      $('minimap').addEventListener('click', () => $('btn-map').click());
      $('btn-say2').addEventListener('click', () => { if (this.player.dead) return; this.keys.clear(); Say.open('btn-say2'); });   // 吐槽（v0.9.19）
      $('btn-nong').addEventListener('click', () => { if (this.userPaused || this.player.dead || this.player.knock > 0) return; this.toggleNong(); });   // 農書（v0.9.19）
      $('nong-close').addEventListener('click', () => this.toggleNong());
      $('tutor-next').addEventListener('click', () => this.tutorGo(1)); $('tutor-prev').addEventListener('click', () => this.tutorGo(-1)); $('tutor-skip').addEventListener('click', () => this.closeTutor());
      $('seaask-go').addEventListener('click', () => this.seaGo());
      $('seaask-no').addEventListener('click', () => this.closeSea());
      $('fogask-use').addEventListener('click', () => this.fogUseFan());
      $('fogask-no').addEventListener('click', () => this.fogRefuse());
      $('voyage-back').addEventListener('click', () => { $('voyage').classList.add('hidden'); this.paused = false; this.message(tr('回頭。再開出去就走了。', 'You turn back. Sail out again and you’ll be gone for good.', '引き返した。もう一度漕ぎ出せば、もう戻れない。')); });
      $('voyage-new').addEventListener('click', () => { try { localStorage.setItem(CARRY_KEY, this.player.cour + '@' + this.home + (this.test ? '' : ':n')); } catch (e) { $('voyage-text').innerHTML += tr('<br><b class="warn">瀏覽器存不進去了，膽氣帶不走——這一格先不清。到起始頁刪一格或匯出、騰出空間再開出去。</b>', '<br><b class="warn">The browser can’t save any more, so your courage can’t come with you; this slot is left as it is. Delete or export a slot on the start page to make room, then sail out again.</b>', '<br><b class="warn">ブラウザにもう保存できないため、胆力を持っていけない。このスロットはそのままにしておく。タイトルでスロットを一つ削除するか書き出して空きを作り、それから漕ぎ出そう。</b>'); this.saveFail(); return; } this.frozen = true; Game.clearSave(0); { const st = Game.slotState(this.home); if (st && st.s && sameGame(st.s, this)) Game.clearSave(this.home); } try { localStorage.setItem(SLOT_KEY, String(this.home)); } catch (e) { /* ignore */ } location.reload(); });   // v0.9.41：清掉「繼續遊戲」；這一局出自的那格存的是這座島，也清掉（從前清這一格），落筆就寫回那格   // v0.9.35 自查：帶走的膽氣寫不進去就不清舊存檔（原本照清，新島膽氣是 0、舊的也沒了）   // 這一格清掉，重載後還選著它，落筆就寫回這格   // v0.9.62：出自的那一格存的是這一局才清（原本照「上回存在哪格」判斷：存到過別格就不清，讀回舊島第一日；那一格換成別局（匯入）了照清）
    }
    cycle(d) { const p = this.player; if (p.bag.length) p.sel = (p.sel + d + p.bag.length) % p.bag.length; if (p.holdSel >= 0) { p.holdSel = -1; this.holdSig = ''; } this.buildBag(); }   // 換囊格就不選船艙裡的船
    togglePause() {
      if (this.player.dead || this.fogAsk || this.seaAsk || this.warnOpen || this.takeAsk || this.bossAsk || this.talking || this.endingOpen || this.demoDone || !$('start').classList.contains('hidden') || !$('voyage').classList.contains('hidden')) return;
      this.userPaused = !this.userPaused; this.paused = this.userPaused;
      $('pause').classList.toggle('hidden', !this.userPaused); this.keys.clear(); this.action = null;
      if (this.userPaused) { this.saveArm = 0; this.diffArm = null; this.diffHint = false; $('saveas-note').textContent = ''; this.renderSaveAs('saveas', 'saveas-note'); this.renderDiffRow(); this.renderIdleRow(); }
      this.fleeArm = 0; this.pauseTexts();
    }
    pauseTexts() {   // 暫停面板上程式寫的字（v0.9.81 抽出來：換語言時也重寫）
      { const ids = this.declinedIds(); $('pause-call').classList.toggle('hidden', !ids.length); $('pause-call').textContent = tr('叫陣（' + ids.map(id => BOSSES[id].zone).join('、') + '）', 'Call out (' + ids.map(id => tn(BOSSES[id].zone)).join(', ') + ')', '名乗りを上げる（' + ids.map(id => tn(BOSSES[id].zone)).join('、') + '）'); }   // 今天按過「先不」的才有「叫陣」（v0.9.8）
      if (!this.fleeArm) $('pause-flee').textContent = tr('認輸', 'Yield', '降参'); $('pause-flee').classList.toggle('hidden', !this.player.fight && !this.player.bound);   // 魔王戰中（或沒取經闖了地界、還沒斃那一隻）才有「認輸」（v0.8.9，原本叫逃跑）
      $('pause-diff-note').textContent = this.player.fight ? tr('正在跟' + BOSSES[this.player.fight.id].zone + '打（走出地界也還掛著），換不了難度；要換先認輸。', 'You are fighting ' + tn(BOSSES[this.player.fight.id].zone) + ' (the fight stays open even if you leave its territory), so the difficulty can’t change; yield first.', tn(BOSSES[this.player.fight.id].zone) + 'と戦っている最中（地界を出ても戦いは続いている）なので、難易度は変えられない。変えるならまず降参を。') : tr('換難度只換數值（一日多長、餓得多快、魄多凶、受傷與攻擊的倍率），東西、配方、兵器四種難度都一樣。第幾日、幾時都不變；按兩次才換，換的時候會存檔、重新讀進來。', 'Difficulty changes only the numbers (how long a day is, how fast you get hungry, how fierce wraiths are, damage taken and dealt); items, recipes and weapons are the same on all four. The day and the hour stay as they are. Press twice to change; the game saves and reloads.', '難易度で変わるのは数値だけ（一日の長さ、腹の減る速さ、魄の凶暴さ、受けるダメージと与えるダメージ）。物、レシピ、武器は四つとも同じ。何日目か、何時かもそのまま。二度押すと切り替わり、そのときセーブして読み込み直す。');
    }
    langChanged() {   // v0.9.81 遊戲開著時換了語言：開著的面板重寫一次；v0.9.82 起 HUD 也重畫（各處的快取清掉）
      this.hudSig = ''; this.barSig = ''; this.courSig = ''; this.holdSig = ''; this.bossSig = null; this.lastMsg = null; this.buildBag(); this.updateHUD();
      if (this.userPaused) { this.renderSaveAs(); this.renderDiffRow(); this.renderIdleRow(); this.pauseTexts(); }
    }
    // 遊戲裡換難度（v0.8.2 使用者定）：三種難度只差數值，東西、配方、兵器都一樣；魔王戰中不能換（以後的魔王戰會讓 inBossFight() 回真）。
    // 按兩次才換：存檔、把這格的難度改掉、記下「時刻照舊」，重新讀進來——一日多長、以日計的倒數都照新難度算
    inBossFight() { return !!this.player.fight; }
    // 閒遊（v0.9.19 使用者定；〈DAILY〉十）：還了願才有，每格存檔各自開關——魄不再越來越快、荷包不過期、死了不減膽氣。第二章上線時要再問使用者一次
    idleOn(k) { const p = this.player; if (this.diff.calm) return true; return !!(p.redeemed && p.idle && p.idle[k]); }   // 逍遙：三個開關一律開（v0.9.65）
    renderIdleRow() {
      const p = this.player, show = !!p.redeemed && !this.diff.calm; ['pause-idle-h', 'pause-idle', 'pause-idle-note'].forEach(id => $(id).classList.toggle('hidden', !show)); if (!show) return;
      const box = $('pause-idle'); box.innerHTML = '';
      for (const [k, n, en, ja] of IDLE_KEYS) { const flat = k === 'ghost' && this.diff.ghostFlat, on = flat || this.idleOn(k), b = document.createElement('button'); b.className = 'ghost' + (on ? ' on' : ''); b.dataset.idle = k; b.textContent = (on ? '● ' : '○ ') + tr(n, en, ja) + (flat ? tr('（' + this.diff.name + '本來就是）', ' (always so on ' + tn(this.diff.name) + ')', '（' + tn(this.diff.name) + 'では常にそう）') : ''); if (flat) b.disabled = true; else b.addEventListener('click', () => this.toggleIdle(k)); box.appendChild(b); }   // v0.9.70：初履的魄本來就不會越來越快，這一個開關固定開著
    }
    thawPurses() { const w = this.world, until = U.r4(w.time + PURSE_DAYS * DAY); for (const r of w.purses.values()) { r.until = Math.max(r.until || 0, until); for (const d of r.deaths || []) d.until = Math.max(d.until || 0, until); } }   // 荷包凍著（閒遊、逍遙）之後解凍：從現在起再算十八日
    toggleIdle(k) {
      const p = this.player, w = this.world; if (!p.redeemed || this.diff.calm || (k === 'ghost' && this.diff.ghostFlat)) return; p.idle = p.idle || {}; p.idle[k] = p.idle[k] ? 0 : 1;
      if (k === 'purse' && !p.idle[k]) this.thawPurses();   // 關掉時，地上的荷包從現在起再算十八日
      this.renderIdleRow(); this.save();
    }
    renderDiffRow() {
      const box = $('pause-diff'); box.innerHTML = '';
      const hint = $('pause-diff-hint'); hint.classList.toggle('hidden', !(this.diffHint && this.player.hardOnly));   // v0.8.23 使用者定：從沒換過難度的宗師存檔要換難度時，蹦一句同樣的暗示
      for (const k of DIFF_ORDER) {
        const b = document.createElement('button'); b.className = 'ghost' + (k === this.diff.key ? ' on' : '') + (this.diffArm === k ? ' arm' : ''); b.dataset.diff = k;
        b.textContent = this.diffArm === k ? tr('再按一次換成' + DIFF[k].name, 'Press again for ' + tn(DIFF[k].name), 'もう一度押すと' + tn(DIFF[k].name) + 'に') : tn(DIFF[k].name); b.addEventListener('click', () => this.changeDiff(k)); box.appendChild(b);
      }
    }
    changeDiff(k) {
      if (!DIFF[k] || k === this.diff.key) return;
      if (this.inBossFight()) { this.message(tr('正在跟魔王打，換不了難度；要換先認輸。', 'You are in a boss fight, so the difficulty can’t change; yield first.', '魔王と戦っている最中なので、難易度は変えられない。変えるならまず降参を。')); SFX.fail(); return; }
      if (!this.test && (this.pursuit() || this.ents.list.some(e => e && e.type === '蜃'))) { this.message(tr('有東西追著你（或海上浮著蜃），換不了難度——換難度要重新讀檔，' + (this.diff.calm ? '等於甩掉追兵' : '讀檔甩掉追兵要減膽氣五重') + '。先脫身。', 'Something is chasing you (or a Shen is afloat nearby), so the difficulty can’t change: changing it reloads the save, ' + (this.diff.calm ? 'which would shake off your pursuers' : 'and shaking off pursuers by reloading costs five tiers of courage') + '. Get clear first.', '何かに追われている（あるいは海に蜃が浮かんでいる）ので、難易度は変えられない。難易度を変えるとセーブを読み込み直すため、' + (this.diff.calm ? '追っ手を振り切ることになる' : '読み込み直して追っ手を振り切ると胆力が五段減る') + '。まず逃れよう。')); SFX.fail(); return; }   // v0.9.63
      if (this.demo()) { const n2 = DIFF[k].ghost; if (this.nightNo() > n2 || (this.day() > n2 && !this.isNight())) { this.message(tr('試玩到「' + DIFF[k].name + '」第' + CAL.cn(n2) + '夜過完；這一局已經過了，換不成。', 'On ' + tn(DIFF[k].name) + ', the demo ends after night ' + n2 + '; this game is already past that, so it can’t change.', tn(DIFF[k].name) + 'の体験版は' + n2 + '夜目が明けるまで。この一局はもう過ぎているので、変えられない。')); SFX.fail(); return; } }   // v0.9.73：試玩照難度長短
      clearTimeout(this.diffArmT);
      if (this.diffArm !== k) { this.diffArm = k; if (this.player.hardOnly) this.diffHint = true; this.renderDiffRow(); this.diffArmT = setTimeout(() => { this.diffArm = null; if (this.userPaused) this.renderDiffRow(); }, 3000); return; }
      if (this.diff.calm && !DIFF[k].calm) this.thawPurses();   // v0.9.73：逍遙裡荷包不倒數，換出去時從現在起再算十八日（原本一換回來就判過期，東西全沒）
      if (this.save() === false) { this.message(this.tabGone ? tr('別的分頁接手了這一局，這個分頁不再存檔，換不了難度；到那個分頁換，或重新整理這裡。', 'Another tab has taken over this game and this tab no longer saves, so the difficulty can’t change here; change it in that tab, or reload this one.', '別のタブがこの一局を引き継いだため、このタブはもうセーブしない。難易度はここでは変えられない。あちらのタブで変えるか、ここを再読み込みしよう。') : tr('這一刻存不進去，換不了難度（換了會讀回較舊的存檔）；先在起始頁刪掉用不到的存檔騰出空間。', 'This moment can’t be saved, so the difficulty can’t change (it would reload an older save); delete saves you don’t need on the start page to make room.', '今この瞬間を保存できないので、難易度は変えられない（変えると古いセーブを読み込み直すことになる）。まずタイトルで要らないセーブを消して空きを作ろう。')); SFX.fail(); return; }   // v0.9.14 自查；v0.9.62：分頁被接手時照實說
      const s = Game.readSave(this.slot); if (!s) return;
      s.diff = k; s.world.keepClock = true; s.diffFrom = this.diff.key; if (k !== 'hard' && s.player) s.player.hardOnly = false;   // v0.8.22：換過別的難度就不算全程宗師
      try { localStorage.setItem(Game.slotKey(this.slot), JSON.stringify(s)); localStorage.setItem(SLOT_KEY, String(this.home)); localStorage.setItem(RESUME_KEY, String(this.slot)); } catch (e) { this.saveBad = 0; this.saveFail(e); return; }
      this.frozen = true; location.reload();
    }
    // 存到別格（v0.8 使用者定）：把這一刻抄一份到第 n 格當存檔點。自動存檔照舊寫這一局的格，抄出去的那格停在抄的那一刻；
    // 例：玩第一格，先存到第二格，五分鐘後再存到第三格，第二、三格就是相隔五分鐘的兩個存檔點。別局的存檔要按兩次才覆蓋
    renderSaveAs(boxId, noteId) {   // v0.9.41：暫停面板與魔王地界的視窗共用（boxId、noteId 給魔王地界那一排）
      if (boxId) this.saveBox = [boxId, noteId]; else if (!this.saveBox) this.saveBox = ['saveas', 'saveas-note'];
      const box = $(this.saveBox[0]); if (!box) return; box.innerHTML = '';
      for (let n = 1; n <= SAVE_SLOTS; n++) {
        const st = Game.slotState(n), s = st && st.s, m = s ? Game.summary(s) : null, same = s && sameGame(s, { gid: this.gid, seed: this.seed }), last = this.mark && this.mark.n === n, b = document.createElement('button');
        b.className = 'saveas-slot ghost' + (last ? ' on' : '') + (st ? '' : ' empty') + (this.saveArm === n ? ' arm' : '') + (TEST_SLOTS.indexOf(n) >= 0 ? ' test' : ''); b.dataset.slot = n;
        if (this.test && TEST_SLOTS.indexOf(n) < 0) { b.disabled = true; b.title = tr('測試格的存檔不抄到正式的格子（v0.8.10）。', 'Test-slot saves aren’t copied into regular slots.', 'テストスロットのセーブは通常のスロットには写さない。'); }
        b.innerHTML = '<b>' + tr(SLOT_NAMES[n], String(n), String(n)) + '</b><span>' + (this.saveArm === n ? tr('再按一次覆蓋', 'Press again to overwrite', 'もう一度押すと上書き') : m ? (same ? tr('這一局 · ', 'This game · ', 'この一局 · ') : tr('島', 'Island', '島') + ' #' + esc(m.seed) + ' · ') + esc(m.dayText) : st ? tr('讀不出來', 'Unreadable', '読めない') : tr('空格', 'Empty', '空き')) + '</span>' + (m && this.saveArm !== n ? '<span class="dim">' + esc(m.whenText) + '</span>' : '');
        b.addEventListener('click', () => this.saveTo(n));
        box.appendChild(b);
      }
    }
    saveTo(n) {
      clearTimeout(this.saveArmT); if (this.test && TEST_SLOTS.indexOf(n) < 0) return;
      const note = $(this.saveBox ? this.saveBox[1] : 'saveas-note') || $('saveas-note');
      const st = Game.slotState(n), s = st && st.s, same = s && sameGame(s, { gid: this.gid, seed: this.seed }), other = (st && st.bad) || (s && !(same && (n === this.home || (this.mark && this.mark.n === n) || s.savedAt === this.savedTo[n])));   // 讀不出來的格也要按兩次（v0.9.35）   // 別局的存檔、這一局以前別處抄的存檔點，要按兩次；這一局出自的那格、上回存的那格按一次
      if (other && this.saveArm !== n) { this.saveArm = n; this.renderSaveAs(); this.saveArmT = setTimeout(() => { this.saveArm = 0; if (this.userPaused || this.bossAsk) this.renderSaveAs(); }, 3000); return; }
      this.saveArm = 0; if (this.save(n) === false) { this.saveBad = 0; this.renderSaveAs(); note.textContent = tr('沒存進去：瀏覽器不讓再存（見跳出來的說明）。', 'Not saved: the browser won’t store any more (see the message that popped up).', '保存できなかった：ブラウザがこれ以上保存させてくれない（出てきた説明を見て）。'); return; }
      const t = Game.readSave(n); if (t) this.savedTo[n] = t.savedAt;
      this.mark = { n, t: this.played }; this.save();   // 「繼續遊戲」記下這一刻存進了哪一格（起始頁據此判斷有沒有沒存進格子的進度）
      this.renderSaveAs(); SFX.learn();
      note.textContent = tr('存好了，第' + SLOT_NAMES[n] + '格就停在這一刻。之後照舊每十息自動存在「繼續遊戲」；想回到這一刻，就從起始頁讀第' + SLOT_NAMES[n] + '格。', 'Saved: slot ' + n + ' now holds this moment. Autosave still writes to “Continue” every 10 seconds; to come back to this moment, load slot ' + n + ' from the start page.', '保存した。スロット' + n + 'はこの瞬間で止まっている。オートセーブはこれまでどおり十秒ごとに「続きから」へ書く。この瞬間に戻りたいときは、タイトルでスロット' + n + 'をロードしよう。');
    }

    // ---------- HUD ----------
    sortBag() {            // 囊分兩段：可食的在前，其餘在後；選中的跟著走
      const p = this.player, sel = p.bag[p.sel], edible = (s) => { const it = G.item(s.n); return it && it.food ? 1 : 0; };
      p.bag.sort((a, b) => edible(b) - edible(a));
      if (sel) p.sel = Math.max(0, p.bag.indexOf(sel)); else if (p.sel >= p.bag.length) p.sel = Math.max(0, p.bag.length - 1);
    }
    buildBag() {
      const p = this.player, bar = $('bagbar'); this.sortBag();
      const sig = p.bag.map(s => s.n + s.c + (s.inf ? '∞' : '') + (s.dur !== undefined ? 'd' + s.dur : '') + (s.oil !== undefined ? 'o' + s.oil : '') + (s.n === '果' ? '@' + this.fruitDays(s).join('.') : '')).join(',') + '|' + p.sel + '|' + this.day() + '|' + p.tools.map(s => s.n + s.dur).join(',') + '|' + p.tool
        + '|' + SLOT_ORDER.map(k => p.worn[k] ? p.worn[k].n + (p.worn[k].dur !== undefined ? this.effDays(p.worn[k]) : Math.ceil((p.worn[k].fuel || 0) / 10)) : '').join(',') + '|' + this.slots() + '|' + (this.totemOn() ? 1 : 0) + '|' + this.ironCount();
      if (sig === this.barSig) return;
      this.barSig = sig; bar.innerHTML = '';
      const nEd = p.bag.filter(s => { const it = G.item(s.n); return it && it.food; }).length, mkLabel = (t) => { const l = document.createElement('span'); l.className = 'rowlabel sub'; l.textContent = t; return l; };
      bar.appendChild(mkLabel(tr('食', 'food', '食')));
      // v0.8.3：一疊一格；船一艘一欄，孤帆兩格寬、方舟五格寬（spanOf），空格補到囊的格數
      const n = p.bag.length + Math.max(0, this.slots() - this.bagUsed());
      for (let i = 0; i < n; i++) {
        if (i === nEd) bar.appendChild(mkLabel(tr('物', 'items', '物')));
        const s = p.bag[i], el = document.createElement('div'), span = s ? this.spanOf(s.n) : 1;
        el.className = 'slot bag' + (s ? '' : ' empty') + (s && i === p.sel ? ' sel' : '') + (span > 1 ? ' wide ship' : '');
        if (span > 1) el.style.setProperty('--span', span);
        if (s && span > 1) {   // 船：一條寬格，船名橫著寫大，底下寫佔幾格、船的命
          const k = G.SHIPS[s.n] || {}, it = G.item(s.n);
          el.innerHTML = '<span class="shipname" data-han>' + s.n + '</span><span class="cost">' + tr(['', '', '兩', '三', '四', '五'][span] + '格 · 命 ', span + ' slots · life ', span + 'マス · 命 ') + (s.ship ? Math.round(s.ship.hp) + '/' : '') + (k.hp || '') + '</span>';   // 收回來的船照收船時的命寫（v0.8.18）；數字鍵不再選格，格子不寫編號
          el.title = this.tipOf(s.n);
        } else if (s) {
          const it = G.item(s.n);
          let sub = s.inf ? '∞' : '×' + s.c;
          if (s.dur !== undefined) sub = this.durText(s);
          else if (s.fuel !== undefined) sub = s.fuel > 0 ? Math.ceil(s.fuel) + tr('息', 's', '秒') : tr('滅', 'out', '消');
          else if (s.n === '果' && !s.inf) { const age = this.day() - this.fruitDays(s)[0]; sub = '×' + s.c + (age >= FERMENT_NIGHTS - 3 ? tr(' 將醉', ' turning', ' 発酵') : age >= 1 ? ' ' + age + tr('夜', 'd', '夜') : ''); }
          else if (this.aged(s.n) && !s.inf) { const age = this.grainAge(s); sub = '×' + s.c + (age <= GRAIN_NEW ? tr(' 新', ' new', ' 新') : age >= GRAIN_OLD ? tr(' 陳', ' aged', ' 古') : ''); }   // 五穀（v0.9.19）：最陳的那顆是新穀還是陳穀
          else if (s.q) sub = '×' + s.c + (s.q === 'new' ? tr(' 新', ' new', ' 新') : tr(' 陳', ' aged', ' 古'));
          else if (s.store) sub = s.store.length + tr('樣', s.store.length === 1 ? ' kind' : ' kinds', '種');
          else if (s.n === '麻布包') sub = s.inf ? tr('油 ∞', 'fat ∞', '油 ∞') : tr('油 ', 'fat ', '油 ') + (s.oil || 0) + '/' + OIL_PER_BAG;
          el.innerHTML = '<span class="ch' + (s.n.length > 1 ? ' word' : '') + (s.n.length > 2 ? ' long' : '') + '" data-han>' + s.n + '</span><span class="cost">' + sub + '</span>';   // v0.9.82：囊格裡的字照舊是漢字（英文寫在提示裡）
          if (s.dur !== undefined) { const pct = Math.round(100 * s.dur / (it.dur || this.lifeOf(s))); el.classList.add('ringed'); el.innerHTML += '<i class="ring' + (pct <= 25 ? ' low' : '') + '" style="--p:' + pct + '%"></i>'; }   // 耐久：一圈環包著格子
          else if (s.fuel !== undefined) el.innerHTML += '<i class="dur" style="width:' + Math.round(100 * s.fuel / HAT_FUEL) + '%"></i>';
          el.title = EN.on ? this.tipOf(s.n) + (s.n === '果' && !s.inf ? '\n' + this.fruitNote(s) : this.aged(s.n) && !s.inf ? '\n' + this.grainNote(s) : s.q ? '\n' + (s.q === 'new' ? 'Made with new grain: its meal buff cuts by 30%' : 'Made with aged grain: its meal buff cuts only 15%') : '') + (s.store ? '\nInside: ' + s.store.map(x => tn(x.n) + (x.inf ? ' ∞' : ' ×' + x.c)).join(', ') : '')
            : it.flavor + (s.n === '果' && !s.inf ? '\n' + this.fruitNote(s) : this.aged(s.n) && !s.inf ? '\n' + this.grainNote(s) : s.q ? '\n' + (s.q === 'new' ? '新穀做的：這一頓少三成' : '陳穀做的：這一頓只少一成五') : '') + (s.store ? '\n裡面：' + s.store.map(x => x.n + (x.inf ? '∞' : '×' + x.c)).join('、') : '');
        }
        el.addEventListener('mousedown', (ev) => { ev.stopPropagation(); if (!s) return; if (this.isTool(s.n) && this.equipFromBag(i)) return; p.sel = i; p.holdSel = -1; this.holdSig = ''; this.buildBag(); });
        bar.appendChild(el);
      }
      const tb = $('toolbar'); tb.innerHTML = '';
      this.sortTools();
      const nWeap = p.tools.filter(s => this.toolGroup(s.n) !== 'farm').length, mkTag = (t, tip) => { const l = document.createElement('span'); l.className = 'rowlabel sub'; l.textContent = t; l.title = tip; return l; };
      tb.appendChild(mkTag(tr('武', 'arms', '武'), tr('武器：刀、劍、彈弓、神兵。P 換', 'Weapons: sabers, swords, dagger-axes, the slingshot, divine weapons. P to switch', '武器：刀、剣、戈、パチンコ、神兵。P で切り替え')));
      for (let i = 0; i < this.toolSlots(); i++) {
        if (i === nWeap) tb.appendChild(mkTag(tr('農', 'farm', '農'), tr('農具：鎬、鋤、斧。O 換', 'Farm tools: picks, hoes, axes. O to switch', '農具：つるはし、鍬、斧。O で切り替え')));
        const s = p.tools[i], el = document.createElement('div');
        el.className = 'slot bag tool' + (s ? '' : ' empty') + (s && i === p.tool ? ' sel' : '');
        if (s) {
          const it = ITEMS[s.n];
          el.innerHTML = '<span class="ch' + (s.n.length > 1 ? ' word' : '') + (s.n.length > 2 ? ' long' : '') + '" data-han>' + s.n + '</span><span class="cost">' + tr('耐 ', '', '耐 ') + Math.ceil(s.dur) + '</span><i class="ring' + (s.dur / it.dur <= 0.25 ? ' low' : '') + '" style="--p:' + Math.round(100 * s.dur / it.dur) + '%"></i>'; el.classList.add('ringed');
          el.title = EN.on ? this.tipOf(s.n) + '\n(click to hold it, click again for empty hands; right-click to move it back to the bag)' : it.flavor + '（點一下手持，再點一下空手；右鍵移回囊）';
        } else el.title = tr('具欄：武器與農具共用這些格子；P 換武器、O 換農具', 'Tool belt: weapons and farm tools share these slots. P switches weapons, O farm tools');
        el.addEventListener('mousedown', (ev) => { ev.stopPropagation(); if (!s) return; if (ev.button === 2) { this.unequipToBag(i); return; } p.tool = (p.tool === i) ? -1 : i; this.buildBag(); });
        el.addEventListener('contextmenu', (ev) => ev.preventDefault());
        tb.appendChild(el);
      }
      // 身上：上排襯褲甲，下排盔靴；下面四行是現在的數
      [['襯', '褲', '甲'], ['盔', '靴', '帽']].forEach((keys, ri) => {
        const row = $('worn' + (ri + 1)); row.innerHTML = '';
        for (const k of keys) {
          const s = p.worn[k], el = document.createElement('div');
          el.className = 'slot bag worn' + (s ? '' : ' empty');
          if (s && s.fuel !== undefined) { el.innerHTML = '<span class="ch word" data-han>' + s.n + '</span><span class="cost">' + (s.fuel > 0 ? Math.ceil(s.fuel) + tr('息', 's', '秒') : tr('滅', 'out', '消')) + '</span><i class="dur" style="width:' + Math.round(100 * s.fuel / HAT_FUEL) + '%"></i>'; el.title = EN.on ? this.tipOf(s.n) + '\n(click to take it off; right-click to add a candle)' : ITEMS[s.n].flavor + '（點一下脫下，右鍵用一根蠟燭續上）'; }
          else if (s) { const rate = Math.round(this.wearRate(s) * 100) + '%'; el.innerHTML = '<span class="ch word' + (s.n.length > 2 ? ' long' : '') + '" data-han>' + s.n + '</span><span class="cost">' + this.effDays(s) + tr('日', 'd') + '</span><i class="dur" style="width:' + Math.round(100 * s.dur / this.lifeOf(s)) + '%"></i>'; el.title = EN.on ? this.tipOf(s.n) + '\n(at the current wear rate of ' + rate + ' it lasts ' + EN.pl(this.effDays(s), 'more day') + '; click to take it off, right-click to mend: ' + this.matText(this.fixCost(s) || { '麻布': 1 }) + (ITEMS[s.n].tung ? ', stamina 12, food 15' : ', stamina 4') + (s.rg ? '; mended ' + EN.pl(s.rg, 'time') + ' so far' : '') + ')' : ITEMS[s.n].flavor + '（照目前損耗速度 ' + rate + ' 還能穿 ' + this.effDays(s) + ' 日；點一下脫下，右鍵修補：' + this.matText(this.fixCost(s) || { '麻布': 1 }) + (ITEMS[s.n].tung ? '，力 12、飽 15' : '，力 4') + (s.rg ? '；修過 ' + s.rg + ' 次' : '') + '）'; }
          else { el.innerHTML = '<span class="ch" data-han>' + k + '</span>'; el.title = tr('身上：' + k + '。囊裡選中衣甲按 F 穿上。', 'Worn: ' + WORN_EN[k] + '. Select clothes or armour in the bag and press F to put it on.'); }
          el.addEventListener('mousedown', (ev) => { ev.stopPropagation(); if (!s) return; if (ev.button === 2) this.repairWorn(k); else this.takeOff(k); });
          el.addEventListener('contextmenu', (ev) => ev.preventDefault());
          row.appendChild(el);
        }
      });
      const on = this.totemOn(), sw = $('totemswitch');
      sw.classList.toggle('on', !p.totemOff); sw.classList.toggle('ready', this.totemReady());
      sw.querySelector('.state').textContent = p.totemOff ? tr('關 · 普通服', 'off · plain clothes') : (this.totemReady() ? tr('開 · 山海衣', 'on · Raiment') : tr('開（未齊）', 'on (incomplete)'));
      $('wornstats').innerHTML = (on ? tr('<div class="totem">山海衣 · 獸紋已顯</div>', '<div class="totem">Raiment · the beast patterns show</div>') : '')
        + '<div><span>' + tr('傷害獲取', 'Damage taken') + '</span><b>' + Math.round(this.takenMult() * 100) + '%</b></div>'
        + '<div><span>' + tr('移動速度', 'Move speed') + '</span><b>' + Math.round(this.ironSpeed() * 100) + '%</b></div>'
        + '<div><span>' + tr('傷害輸出', 'Damage dealt') + '</span><b>' + Math.round(this.dmgMult() * 100) + '%</b></div>'
        + '<div><span>' + tr('現今蟲獸傷害輸出', 'Damage vs. beasts') + '</span><b>' + (on ? 167 : 100) + '%</b></div>';
    }
    miniBars() {         // 小魔王的命條（v0.8.21 使用者定）：蜃、鑿齒、蠱雕一隻一條，比大魔王的短三分之一；二十格內的才列，最多三條；斃了歸零停五秒
      const p = this.player, now = performance.now(), box = $('minibars'); if (!box) return;
      this.miniZero = (this.miniZero || []).filter(z => now < z.until);
      const live = this.ents.list.filter(e => MINI_TYPES.indexOf(e.type) >= 0 && !e.shade && e.hp > 0 && U.cheb(e.x, e.y, p.x, p.y) <= MINI_BAR_R).sort((a, b) => U.cheb(a.x, a.y, p.x, p.y) - U.cheb(b.x, b.y, p.x, p.y)).slice(0, 3);
      if (!live.length && !this.miniZero.length) { if (this.miniSig !== '') { this.miniSig = ''; box.innerHTML = ''; } return; }
      const rows = live.map(e => { e.mbk = e.mbk || (this.miniN = (this.miniN || 0) + 1); const max = e.max || DB[e.type].hp; return { k: e.mbk, name: this.beastName(e), hp: this.shownHp(e), max, frac: Math.max(0, Math.min(1, e.hp / max)) }; })
        .concat(this.miniZero.map(z => ({ k: 'z' + z.k, name: z.name, hp: 0, max: z.max, frac: 0, dead: true })));
      const sig = EN.lang + rows.map(r => r.k + ':' + r.hp + ':' + r.frac.toFixed(3)).join('|'); if (sig === this.miniSig) return; this.miniSig = sig;
      box.innerHTML = rows.map(r => '<div class="minibar' + (r.dead ? ' dead' : '') + '"><div class="bb-head"><b>' + tn(r.name) + '</b><span>' + r.hp + tr('／', '/') + rnd(r.max) + (r.dead ? tr(' · 斃了', ' · slain') : '') + '</span></div><div class="bb-bar"><i style="width:' + (r.frac * 100).toFixed(1) + '%"></i></div></div>').join('');
    }
    bossBar() {          // 大魔王的命條（v0.8.7）：名字、命、獨力／鎖血／護駕（v0.8.20 起名字旁不寫鬃、尾）；玄武的試煉（v0.8.8）也用這條，寫影子的名字
      const p = this.player, f = p.fight, t = !f && p.trial, e = f ? this.bossEnt() : t ? this.shadeEnt() : null, bar = $('bossbar'), tm = f ? this.bossTimes(f) : null;
      const z = !e && this.bossZero && performance.now() < this.bossZero.until ? this.bossZero : null;   // z：剛斃的那一隻，命條歸零停五秒（v0.8.22 起拿錯經也斃得了，不再鎖在一點）
      const gShift = !!(e && e.type === '共工' && e.shiftT > 0), gm = e && e.type === '共工' ? (gShift ? tr('？', '?') : tr(GONG_MODE_NAME[e.mode], GONG_MODE_EN[e.mode])) : '';   // 共工的模式方框（v0.9）：海陸空，換模式時是「？」；v0.9.90 英文寫 Sea／Land／Sky
      const sig = e ? [f ? f.id : 'trial', gm, e.stage || 0, Math.round(e.hp), f && f.solo ? 1 : 0, Math.ceil(p.lockT || 0), Math.ceil(p.guardT || 0), tm ? Math.ceil(tm.T.cap - tm.all) : ''].join('|') : f && f.away ? ['away', f.id, Math.floor(tm.out), Math.floor(tm.sum), Math.ceil(tm.T.cap - tm.all)].join('|') : z ? 'zero|' + z.name : '';
      if (sig === this.bossSig) return; this.bossSig = sig;
      const away = !e && !!(f && f.away);
      bar.classList.toggle('hidden', !e && !away && !z); if (!e) bar.classList.remove('stages'); bar.classList.toggle('shade', !!(e && t) || !!(z && z.shade)); bar.classList.toggle('away', away); bar.classList.remove('wrong');
      const mb = $('bossbar-mode'); if (mb) { mb.textContent = gm; mb.classList.toggle('hidden', !gm); mb.classList.toggle('shift', gShift); }
      if (away) {   // 戰事掛著、人在地界外（v0.8.10）：寫這一回在外多久、累積多久、這一場還剩多久
        $('bossbar-name').textContent = tn(BOSSES[f.id].zone); $('bossbar-fill').style.width = '100%';
        $('bossbar-note').textContent = tr('回' + BOSSES[f.id].place + '養傷 · 在外 ' + Math.floor(tm.out) + (this.diff.noBossT ? '' : '／' + tm.T.away) + ' 息 · 累積 ' + Math.floor(tm.sum) + (this.diff.noBossT ? '' : '／' + tm.T.sum) + ' · 這一場' + this.fightTimeText(tm), 'Healing in ' + tn(BOSSES[f.id].place) + ' · away ' + Math.floor(tm.out) + (this.diff.noBossT ? '' : '/' + tm.T.away) + ' seconds · total ' + Math.floor(tm.sum) + (this.diff.noBossT ? '' : '/' + tm.T.sum) + ' · this fight: ' + (this.diff.noBossT ? Math.floor(tm.all) + ' seconds fought' : Math.max(0, Math.ceil(tm.T.cap - tm.all)) + ' seconds left'));
        bar.classList.remove('lock', 'guard'); return;
      }
      if (!e) {   // 斃了：命條歸零，停兩秒再收（v0.8.20）
        if (z) { $('bossbar-name').textContent = tn(z.name); $('bossbar-fill').style.width = '0%'; $('bossbar-note').textContent = tr('0／', '0/') + rnd(z.max) + ' · ' + tr(z.shade ? (z.practice ? '斃了（練手）' : '斃了，這一卷取到了') : '斃了', z.shade ? (z.practice ? 'slain (practice)' : 'slain — the scroll is yours') : 'slain'); bar.classList.remove('lock', 'guard'); }
        return;
      }
      const max = e.max || DB[e.type].hp, frac = Math.max(0, e.hp / max);
      $('bossbar-name').textContent = tn(f ? BOSSES[f.id].zone : e.shade);   // v0.8.20 使用者定：名字旁不再寫尾、鬃、泡
      $('bossbar-fill').style.width = (frac * 100).toFixed(1) + '%';   // v0.8.16 起這一句被上一行尾巴的註解吃掉，命條一直是滿的（v0.8.20 修）
      bar.classList.toggle('stages', !!e.stages);   // 立極（v0.9.10）：命條上畫三分之一、三分之二兩道線
      $('bossbar-note').textContent = this.shownHp(e) + tr('／', '/') + rnd(max) + ' · ' + tr((t ? (e.stages ? '' : '玄武的試煉 · ') + JING[t.id].scroll + (e.stages ? ' 第' + NTH[e.stage || 0] + '段' : '') + '（' + (t.give === false ? '練手 · ' : '') + (t.k >= 0.9 ? '九成' : '六成') + (t.tk > 1 ? ' +' + Math.round((t.tk - 1) * 100) + '%' : '') + '）' : p.lockT > 0 ? '鎖血 ' + Math.ceil(p.lockT) + ' 息' : p.guardT > 0 ? f.guardBy + '護駕 ' + Math.ceil(p.guardT) + ' 息' : f.solo ? '獨力' : f.guardBy + '護駕過') + (tm ? ' · ' + this.fightTimeText(tm) : ''), (t ? (e.stages ? '' : 'the Black Tortoise’s trial · ') + tn(JING[t.id].scroll) + (e.stages ? ' · stage ' + ((e.stage || 0) + 1) : '') + ' (' + (t.give === false ? 'practice · ' : '') + (t.k >= 0.9 ? '90%' : '60%') + (t.tk > 1 ? ' +' + Math.round((t.tk - 1) * 100) + '%' : '') + ')' : p.lockT > 0 ? 'life locked for ' + EN.pl(Math.ceil(p.lockT), 'more second') : p.guardT > 0 ? (({ '龍': 'the Azure Dragon', '虎': 'the White Tiger', '雀': 'the Vermilion Bird' })[f.guardBy] || tn(f.guardBy)) + ' guards you for ' + EN.pl(Math.ceil(p.guardT), 'more second') : f.solo ? 'alone' : 'aided by ' + (({ '龍': 'the Azure Dragon', '虎': 'the White Tiger', '雀': 'the Vermilion Bird' })[f.guardBy] || tn(f.guardBy))) + (tm ? ' · ' + (this.diff.noBossT ? Math.floor(tm.all) + ' seconds fought' : Math.max(0, Math.ceil(tm.T.cap - tm.all)) + ' seconds left') : ''));
      bar.classList.toggle('lock', p.lockT > 0); bar.classList.toggle('guard', p.guardT > 0);
    }
    statusEn(d0, nn) {   // 狀態列的英文（v0.9.82）：照中文那一行的順序寫
      const p = this.player, w = this.world, fe = CAL.festival(d0), meal = this.mealOn() ? G.MEALS[p.meal.k] : null;
      return '<b>Day ' + this.day() + '</b> <span class="cal" title="' + CAL.longLabel(d0) + '">' + CAL.label(d0) + (fe ? ' · <b class="fest">' + tn(G.FESTS[fe].name) + '</b>' : '') + '</span> &nbsp;' + this.shichen() + ' ' + (this.daylight() > 0.5 ? '☀' : '☾') + this.weatherLabel()
        + (this.isNight() ? '<span class="dim"> (night ' + nn + (nn >= this.diff.ghost ? ', wraiths walk' : '') + ')</span>' : '') + ' &nbsp;·&nbsp; ' + w.tideName() + ' &nbsp;·&nbsp; '
        + (p.sailing ? 'aboard · ' + (this.zoneName() ? tn(this.zoneName()) + ' · ' : '') + (p.ship ? tn(p.ship.kind) + ' ' + Math.round(p.ship.hp) + '/' + this.shipMax(p.ship) : '') + (this.shipWarded() ? ' · ' + tn(this.shipSkullName()) + ' at the prow, ' + this.wardDays() + 'd' : '')
          : p.swimming ? '<b style="color:#b4392a">in the water · ' + EN.pl(Math.ceil(p.swimT), 'second') + ' left</b>' : this.placeName() + this.roomLabel())
        + (this.peaceDays() ? ' &nbsp;·&nbsp; <span class="dim">shell oracle · ' + EN.pl(this.peaceDays(), 'day') + ' without wraiths</span>' : '')
        + (meal ? ' &nbsp;·&nbsp; <span class="dim" title="' + esc(meal.enText || '') + '">meal · ' + tn(meal.dish) + '</span>' : '')
        + ' &nbsp;·&nbsp; <span class="dim">(' + p.x + ', ' + p.y + ') · ' + tn(this.diff.name) + '</span>';
    }
    updateHUD() {
      const p = this.player, w = this.world, t = this.facing();
      this.bossBar(); this.miniBars(); this.buildHold(); if (this.shipUIOpen) this.buildShipUI();
      // 身上的四個數會隨膽氣、衣甲變，變了就重畫囊與身上
      const hat = this.hat();
      const ws = (this.totemOn() ? 1 : 0) + (this.totemReady() ? 1 : 0) + '|' + (hat ? Math.ceil(hat.fuel / 10) : '') + '|' + Math.round(this.takenMult() * 1000) + '|' + Math.round(this.dmgMult() * 1000) + '|' + Math.round(this.ironSpeed() * 1000) + '|' + this.wornList().map(s => this.effDays(s)).join(',');
      if (ws !== this.wornSig) { this.wornSig = ws; this.barSig = ''; }
      if (this.barSig === '') this.buildBag();
      const sig = [this.wakeK(), Math.floor(this.wakeDays()), Math.round(p.hp), Math.round(p.food), Math.round(p.warm), Math.round(p.sta), p.staMax, Math.round(p.san), this.shichen(), p.x, p.y, w.get(p.x, p.y), this.daylight() > 0.5, this.day(), w.tideName(), p.sailing, this.peaceDays(), this.weatherLabel(), p.ship ? Math.round(p.ship.hp) + ':' + this.wardDays() : '', p.swimming ? Math.ceil(p.swimT) + ':' + this.count('木板') + ':' + (p.deploy ? Math.ceil(p.deploy.t) : '') : '', Math.ceil(p.heatT || 0)].join('|');
      // 夥伴：右邊一隻一隻，命與力直條
      const comps = this.ents.tamed(), csig = comps.map(e => e.type + Math.round(e.hp) + '/' + Math.round(e.sta)).join(',');
      if (csig !== this.compSig) {
        this.compSig = csig; const box = $('companions'); box.innerHTML = '';
        for (const e of comps) {
          const el = document.createElement('div'); el.className = 'comp'; el.title = tr(e.type + ' · 命 ' + Math.round(e.hp) + '/' + DB[e.type].hp + ' · 力 ' + Math.round(e.sta) + '/100（餵魚 +40）', EN.cap(tnT(e.type)) + ' · life ' + Math.round(e.hp) + '/' + DB[e.type].hp + ' · stamina ' + Math.round(e.sta) + '/100 (a fish gives +40)');
          el.innerHTML = '<span class="ch" data-han>' + e.type + '</span><div class="vbars"><i class="hp" style="height:' + Math.round(100 * e.hp / DB[e.type].hp) + '%"></i><i class="sta" style="height:' + Math.round(e.sta) + '%"></i></div>';
          box.appendChild(el);
        }
      }
      if (sig !== this.hudSig) {
        this.hudSig = sig;
        const db = $('debuffs');   // 右下：溺水倒數，紅框閃（v0.8.2）
        if (p.swimming) { db.classList.remove('hidden'); db.innerHTML = tr('<b>溺</b><span>還有 ' + Math.ceil(p.swimT) + ' 息</span>', '<b>Drowning</b><span>' + EN.pl(Math.ceil(p.swimT), 'second') + ' left</span>') + (p.deploy ? tr('<small class="deploy">放' + p.deploy.n + '下水 · 還要 ' + Math.ceil(p.deploy.t) + ' 息</small>', '<small class="deploy">launching the ' + tn(p.deploy.n) + ' · ' + EN.pl(Math.ceil(p.deploy.t), 'second') + ' more</small>') : '') + (this.has('木板') ? tr('<small>木板 ×' + this.count('木板') + '（+' + this.count('木板') * PLANK_SWIM + ' 息）</small>', '<small>planks ×' + this.count('木板') + ' (+' + this.count('木板') * PLANK_SWIM + ' seconds)</small>') : '') + (p.azure ? tr('<small>水性：慢四分之一、苦頭減半</small>', '<small>seamanship: a quarter slower, half the toll</small>') : ''); }
        else if (this.wakeK()) { const k = this.wakeK(); db.classList.remove('hidden'); db.classList.add('tired'); db.innerHTML = tr('<b>倦</b><span>醒著第' + CAL.cn(Math.floor(this.wakeDays()) + 1) + '日 · 罰 ' + k + ' 倍</span><small>力回慢 ' + Math.round(WAKE_STA * k * 100) + '% · 愜意漸掉 · 會打盹</small><small>夜裡睡一覺就好' + (this.wakeSlow() ? (p.trial ? '（試煉中只算四成）' : '（戰中只算四成）') : '') + '</small>', '<b>Weary</b><span>awake for ' + EN.pl(Math.floor(this.wakeDays()) + 1, 'day') + ' · penalty ×' + k + '</span><small>stamina ' + Math.round(WAKE_STA * k * 100) + '% slower · ease drains · you will doze</small><small>one night’s sleep fixes it' + (this.wakeSlow() ? (p.trial ? ' (time awake counts only 40% in a trial)' : ' (time awake counts only 40% in a fight)') : '') + '</small>'); db.title = this.wakeText(k); }   // 不寐（v0.9.59）
        else if (!db.classList.contains('hidden')) db.classList.add('hidden');
        if (p.swimming || !this.wakeK()) { db.classList.remove('tired'); db.removeAttribute('title'); }
        const fill = (id, v) => $(id).style.setProperty('--p', U.clamp(v, 0, 1).toFixed(3));
        fill('hpfill', p.hp / p.hpMax); fill('foodfill', p.food / 100); fill('warmfill', p.warm / 100); fill('stafill', p.sta / p.staMax); fill('sanfill', p.san / 100);
        for (const [k, , v] of this.vitalFracs()) { const el = $(k + 'fill').parentNode; el.classList.toggle('warn', v < WARN_LIGHT); el.classList.toggle('low', v < WARN_POP); }   // 不到五成亮燈，不到四分之一轉紅
        const VL = EN.on ? ['Life', 'Food', 'Warm', 'Stam', 'Ease', 'heat '] : ['命', '飽', '暖', '力', '愜', '熱 '];   // v0.9.82 英文的數值條
        $('hplabel').innerHTML = VL[0] + '<br>' + Math.round(p.hp) + (p.hpMax > 100 ? '<small>' + tr('／', '/') + Math.round(p.hpMax) + '</small>' : ''); $('foodlabel').innerHTML = VL[1] + '<br>' + Math.round(p.food); $('warmlabel').innerHTML = VL[2] + '<br>' + Math.round(p.warm) + (p.heatT > 0 ? '<small>' + VL[5] + Math.ceil(p.heatT) + '</small>' : ''); $('stalabel').innerHTML = VL[3] + '<br>' + Math.round(p.sta); $('sanlabel').innerHTML = VL[4] + '<br>' + Math.round(p.san);
        const nn = this.nightNo();
        const d0 = this.day() - 1;   // v0.9.16 曆法：月日與節氣，候名放在指著時的提示裡
        if (EN.on) $('status').innerHTML = this.statusEn(d0, nn); else $('status').innerHTML = '<b>第 ' + this.day() + ' 日</b> <span class="cal" title="' + CAL.longLabel(d0) + '">' + CAL.label(d0) + (CAL.festival(d0) ? ' · <b class="fest">' + G.FESTS[CAL.festival(d0)].name + '</b>' : '') + '</span> &nbsp;' + this.shichen() + ' ' + (this.daylight() > 0.5 ? '日' : '月') + this.weatherLabel() + (this.isNight() ? '<span class="dim">（第 ' + nn + ' 夜' + (nn >= this.diff.ghost ? '，魄夜' : '') + '）</span>' : '') + ' &nbsp;·&nbsp; ' + w.tideName() + ' &nbsp;·&nbsp; ' + (p.sailing ? '船上 · ' + (this.zoneName() ? this.zoneName() + ' · ' : '') + (p.ship ? p.ship.kind + ' ' + Math.round(p.ship.hp) + '/' + this.shipMax(p.ship) : '') + (this.shipWarded() ? ' · 船頭' + this.shipSkullName() + ' ' + this.wardDays() + ' 日' : '') : p.swimming ? '<b style="color:#b4392a">落水 · 還有 ' + Math.ceil(p.swimT) + ' 息</b>' : this.placeName() + this.roomLabel()) + (this.peaceDays() ? ' &nbsp;·&nbsp; <span class="dim">龜卜 · ' + this.peaceDays() + ' 日無魄</span>' : '') + (this.mealOn() ? ' &nbsp;·&nbsp; <span class="dim" title="' + G.MEALS[p.meal.k].text + '">食 · ' + G.MEALS[p.meal.k].dish + '</span>' : '') + ' &nbsp;·&nbsp; <span class="dim">(' + p.x + ', ' + p.y + ') · ' + this.diff.name + '</span>';
      }
      const lv = this.level(), daysLeft = p.decayAt ? Math.max(1, Math.ceil((p.decayAt - w.time) / DAY - 1e-6)) : 0;
      const cs = p.cour + '|' + lv + '|' + daysLeft + '|' + (this.hasGod() ? 1 : 0) + '|' + (p.azure ? 1 : 0) + (p.bai ? 1 : 0) + (p.zhu ? 1 : 0) + '|' + BEADS.map(id => this.beadOf(id)).join(',') + '|' + Object.keys(p.bosses || {}).join(',') + '|' + this.buffLayers() + '|' + (p.trial ? p.trial.id : '');
      if (cs !== this.courSig) {
        this.courSig = cs;
        $('mapwrap').style.setProperty('--cour', Math.round(100 * this.levelFrac()) + '%');
        const ring = $('soulring'), bs = p.bosses || {};   // 魂環（v0.8.21 使用者定）：斃了大魔王的戰利品，修蛇龍魂、大風鳳翎、封豨虎魄；v0.8.22：求教過同一屬性的神獸，那一分多一顆十字星
        for (const id in RING) { const [c, , , learn] = RING[id]; ring.classList.toggle(c, !!bs[id]); ring.classList.toggle('s' + c, !!p[learn]); }
        ring.title = '魂環（斃大魔王的戰利品）：' + ['修蛇', '大風', '封豨'].map(id => { const [, n, g, learn] = RING[id]; return n + '（' + (bs[id] ? (BOSSES[id] ? BOSSES[id].feat : '斃了' + id) : '還沒斃' + id) + '；' + g + (p[learn] ? '已求教，十字星' : '未求教') + '）'; }).join('、') + '。斃了那一隻，那一分上色；求教過同一屬性的神獸，那一分正中多一顆十字星。內圈金色是膽氣，滿一圈升一重。';
        if (EN.on) ring.title = 'Soul ring (spoils of the great demons): ' + ['修蛇', '大風', '封豨'].map(id => { const [, n, g, learn] = RING[id]; return tn(n) + ' (' + (bs[id] ? tn(BOSSES[id] ? BOSSES[id].feat : id) : tn(id) + ' not yet defeated') + '; ' + tn(g) + (p[learn] ? ' taught you: cross-star' : ' not yet asked') + ')'; }).join(', ') + '. Defeat one and its third takes colour; learn from the guardian of the same element and a cross-star appears in its middle. The gold inner ring is courage: a full ring raises you a tier.';
        const BEAD_TEXT = { '': '還沒挑戰', held: '拿著經、還沒打', fightJing: '拿著經在打', won: '拿著經斃了', fightNo: '沒拿牠的經在打', miss: '沒拿經斃了（黑叉）', ask: '三個魂環集齊了，立極還沒開', trialOn: '立極開了，還沒結束', got: '拿到了共工經', 'fightNo blink': '沒拿共工經就在打共工' };   // v0.8.21 使用者定：四顆珠照魔王排；v0.8.22 第四顆是立極（共工那一卷）與共工
        $('jingbeads').querySelectorAll('i').forEach((b, i) => { b.className = this.beadOf(BEADS[i]) || 'none'; });
        { const xb = $('jingbeads'), merged = !!bs['共工'], st = BEADS.map(id => this.beadOf(id)), all = st.every(v => v === 'won');   // 四珠合玄（v0.9.19 使用者定）：斃了共工，四顆珠合成一個「玄」字——四顆都是拿著經斃的是朱紅，服了是金，其餘是墨
          xb.classList.toggle('merged', merged); xb.classList.toggle('xred', merged && all && !p.gold); xb.classList.toggle('xgold', merged && !!p.gold); }
        $('jingbeads').title = (bs['共工'] ? '四顆珠合成了一個「玄」字（斃了共工）：' + BEADS.map(id => id + '（' + (BEAD_TEXT[this.beadOf(id)] || '還沒挑戰') + '）').join('、') + '。四顆都拿著經斃的是朱紅，「服了？服了！」是金，其餘是墨。' : '四顆珠，從左到右：' + BEADS.map(id => id + '（' + (BEAD_TEXT[this.beadOf(id)] || '還沒挑戰') + '）').join('、') + '。前三顆：灰點是還沒挑戰，紅圈是拿著經，紅問號是拿著經在打，紅點是拿著經斃了；黑問號是沒拿牠的經在打，黑叉是沒拿經斃了。第四顆是共工：三個魂環集齊了是灰問號。' + (this.buffLayers() ? '大魔王現在 +' + Math.round(this.buffLayers() * BUFF_STEP * 100) + '%。' : ''));
        if (EN.on) { const BEAD_EN = { '': 'not yet challenged', held: 'holding its scroll, not yet fought', fightJing: 'fighting it with its scroll', won: 'defeated with its scroll', fightNo: 'fighting it without its scroll', miss: 'defeated without its scroll (black cross)', ask: 'three soul rings gathered; the Pillar trial not yet begun', trialOn: 'Pillar trial under way', got: 'Pillar Scroll obtained', 'fightNo blink': 'fighting Gonggong without the Pillar Scroll' };
          $('jingbeads').title = (bs['共工'] ? 'The four beads have merged into the character 玄 (Gonggong defeated): ' : 'Four beads, left to right: ') + BEADS.map(id => tn(id) + ' (' + (BEAD_EN[this.beadOf(id)] || 'not yet challenged') + ')').join(', ') + (bs['共工'] ? '. Vermilion if all four fell with their scrolls, gold for “Convinced? Convinced!”, ink otherwise.' : '. Grey dot: not yet challenged; red ring: holding its scroll; red question mark: fighting with its scroll; red dot: defeated with its scroll; black question mark: fighting without its scroll; black cross: defeated without it. The fourth is Gonggong: a grey question mark once all three soul rings are gathered.' + (this.buffLayers() ? ' The great demons are now +' + Math.round(this.buffLayers() * BUFF_STEP * 100) + '%.' : '')); }
        $('courlabel').textContent = (this.test ? tr('膽氣 · ∞', 'Courage · ∞') : lv === 0 ? tr('膽氣 · 初', 'Courage · untried') : tr('膽氣 · 第 ' + lv + ' 重', 'Courage · tier ' + lv)) + (this.totemOn() ? tr(' · 山海衣', ' · Raiment') : '');
        const dec = $('courdecay');
        if (lv > this.decayFloor() && daysLeft) { dec.classList.remove('hidden'); dec.textContent = (this.hasGod() ? this.godText() : tr('卅一重以上三日一減', 'Above tier 31: −1 tier every 3 days')) + tr(' · 還有 ' + daysLeft + ' 日', ' · next in ' + EN.pl(daysLeft, 'day')); }
        else dec.classList.add('hidden');
      }
      let s;
      const ch = w.get(t.x, t.y), d = DB[ch], e = this.ents.at(t.x, t.y), plc = w.placeAt(t.x, t.y), hs = this.held();
      const az = this.ents.list.find(o => o.type === '青龍' && U.cheb(o.x, o.y, p.x, p.y) <= 2);
      const bh = this.ents.list.find(o => o.type === '白虎' && U.cheb(o.x, o.y, p.x, p.y) <= 2), zq = this.ents.list.find(o => o.type === '朱雀' && U.cheb(o.x, o.y, p.x, p.y) <= 2), xw = this.ents.list.find(o => o.type === '玄武' && U.cheb(o.x, o.y, p.x, p.y) <= 2);
      if (p.knock > 0) s = tr('昏迷中……', 'Knocked out…');
      else if (p.insane && !p.ctrl) s = tr('<i>手腳不聽使喚……</i>', '<i>Your limbs won’t obey…</i>');
      else if (xw && (!e || e === xw)) { s = tr('北方玄武', 'The Black Tortoise of the North') + ' · <kbd>E</kbd> ' + (!p.xuan ? tr('說話', 'talk') : p.trial ? tr('（試煉中）', '(trial under way)') : p.jingFor && JING[p.jingFor] ? tr('取經（手上是' + JING[p.jingFor].scroll + '）', 'seek a scroll (you hold the ' + tn(JING[p.jingFor].scroll) + ')') : tr('取經', 'seek a scroll')); }
      else if (zq && (!e || e === zq)) s = tr('南方朱雀', 'The Vermilion Bird of the South') + (p.zhu ? tr('（求教過了）', ' (has taught you)') : ' · <kbd>E</kbd> ' + tr('求教', 'learn from it') + (this.has('朱羽') ? tr('（帶著朱羽）', ' (you carry a ' + tn('朱羽') + ')') : tr('（要一根朱羽）', ' (bring a ' + tn('朱羽') + ')')));
      else if (bh && (!e || e === bh)) s = tr('西方白虎', 'The White Tiger of the West') + (p.bai ? tr('（求教過了）', ' (has taught you)') : ' · <kbd>E</kbd> ' + tr('求教', 'learn from it') + (this.has('虎符') ? tr('（帶著虎符）', ' (you carry a ' + tn('虎符') + ')') : tr('（要一枚虎符）', ' (bring a ' + tn('虎符') + ')')));
      else if (az && (!e || e === az)) s = tr('東海青龍', 'The Azure Dragon of the East Sea') + (p.azure ? tr('（求教過了）', ' (has taught you)') : ' · <kbd>E</kbd> ' + tr('求教', 'learn from it') + (this.has('蜃珠') ? tr('（帶著蜃珠）', ' (you carry a ' + tn('蜃珠') + ')') : tr('（要一顆蜃珠）', ' (bring a ' + tn('蜃珠') + ')')));
      else if (p.swimming) {
        if (!this.shoreAt || performance.now() - this.shoreAt > 400) { this.shoreAt = performance.now(); this.shore = this.nearestShore(); }
        s = tr('<b>落水了！還有 ' + Math.ceil(p.swimT) + ' 息</b>', '<b>Overboard! ' + EN.pl(Math.ceil(p.swimT), 'second') + ' left</b>') + (this.shore ? tr(' · 最近的岸：' + this.shore.dir + '約 ' + this.shore.n + ' 步', ' · nearest shore: ' + this.shore.dir + ', about ' + EN.pl(this.shore.n, 'step')) : '') + (e && e.type === '蜃' ? tr(' · <kbd>E</kbd> 打蜃', ' · <kbd>E</kbd> attack the ' + tn('蜃')) : '') + (this.holdPick() ? tr(' · <kbd>F</kbd> 把船艙的' + this.holdPick().n + '放下水（撐 ' + (DEPLOY_SEC[this.tier()] || 4) + ' 息，這回還能放 ' + (DEPLOY_MAX - (p.swimShips || 0)) + ' 艘；<kbd>B</kbd> 換一艘）', ' · <kbd>F</kbd> launch the ' + tn(this.holdPick().n) + ' from your hold (' + (DEPLOY_SEC[this.tier()] || 4) + ' seconds to rig; ' + EN.pl(DEPLOY_MAX - (p.swimShips || 0), 'more boat') + ' this time; <kbd>B</kbd> switch)') : '');
      }
      else if (p.sailing) s = (p.ship ? this.shipText(p.ship) : tr('船上', 'Aboard')) + tr(' · <kbd>WASD</kbd> 船上走、走上岸就下船 · <kbd>1</kbd>左 <kbd>2</kbd>上 <kbd>3</kbd>下 <kbd>4</kbd>右 開船', ' · <kbd>WASD</kbd> walk the deck, step ashore to disembark · sail <kbd>1</kbd>← <kbd>2</kbd>↑ <kbd>3</kbd>↓ <kbd>4</kbd>→') + (this.landBeside(this.shipCells()).length ? tr(' · <kbd>F</kbd> 收船上岸', ' · <kbd>F</kbd> stow the boat and go ashore') : '') + (e && e.type === '魚' ? tr(' · <kbd>E</kbd> 捉魚', ' · <kbd>E</kbd> catch the fish') : e && e.type === '蜃' ? tr(' · <kbd>E</kbd> 打蜃', ' · <kbd>E</kbd> attack the ' + tn('蜃')) : '') + (hs && ITEMS[hs.n] && ITEMS[hs.n].ward ? tr(' · <kbd>V</kbd> 放上船頭', ' · <kbd>V</kbd> mount it on the prow') : hs && hs.n === '木板' ? tr(' · <kbd>V</kbd> 補船', ' · <kbd>V</kbd> patch the boat') : '') + (this.isDeckBed(t.x, t.y) ? tr(' · <kbd>E</kbd> 拆床', ' · <kbd>E</kbd> take down the bed') : '') + (this.deckBedNear() ? tr(' · <kbd>R</kbd> 睡', ' · <kbd>R</kbd> sleep') : '') + (hs && hs.n === '床' && p.ship && p.ship.kind === '方舟' && !p.ship.bed ? tr(' · <kbd>F</kbd> 床擱上甲板', ' · <kbd>F</kbd> set the bed on deck') : '');   // 方舟上的床（v0.9.59）
      else if (p.holdSel >= 0 && this.holdPick() && d.kind === 'water' && ch !== '舟') s = tr('選了船艙的' + this.holdPick().n + ' · <kbd>F</kbd> 放下水（要正對著水、面前三乘三都是水）· <kbd>B</kbd> 換一艘', 'From the hold: ' + tn(this.holdPick().n) + ' · <kbd>F</kbd> launch it (face the water; 3×3 of open water ahead) · <kbd>B</kbd> switch boats');   // v0.8.19
      else if (!e && this.geTarget()) { const gt = this.geTarget(); s = tr('「' + this.beastName(gt.e) + '」在' + GE_NUM[gt.n] + '格外 · <kbd>E</kbd> 拿戈' + (gt.n === GE_REACH ? '尖點牠（一半）' : '搆牠') + '（' + this.activeTool().n + '）', EN.cap(tn(this.beastName(gt.e))) + ', ' + gt.n + ' tiles away · <kbd>E</kbd> ' + (gt.n === GE_REACH ? 'touch it with the tip (half damage)' : 'reach it with your dagger-axe') + ' (' + tn(this.activeTool().n) + ')'); }   // 戈（v0.9.27；v0.9.29 自查：排在地標前面，跟按 E 先出戈一致）
      else if (plc) s = tr('「' + plc.name + '」 · <kbd>E</kbd> 讀', EN.cap(plc.en || tn(plc.name)) + ' · <kbd>E</kbd> read') + (hs && hs.n === '玻璃瓶' && (ch === '泉' || ch === '井') ? tr('　<kbd>E</kbd> 取淡水', ' · <kbd>E</kbd> draw fresh water') : '');
      else if (e && e.type === '龍') s = tr('你的小龍。', 'Your little dragon.');
      else if (e && e.type === '狸') s = e.tame ? (e.home ? tr('你的狸（守著田）· 手持魚按 <kbd>F</kbd> 餵，牠就跟你走', 'Your wildcat (guarding the field) · hold a fish and press <kbd>F</kbd> to feed it, and it follows you') : tr('你的狸（跟著你）· 帶到自己種的田邊，牠就留下來守著', 'Your wildcat (following you) · lead it to a field you sowed and it stays to guard it')) : tr('狸（見人就躲）', 'Wildcat (shy of people)') + (hs && hs.n === '魚' ? tr(' · <kbd>F</kbd> 投魚（一半機會跟你走）', ' · <kbd>F</kbd> toss it a fish (even odds it follows you)') : tr(' · 手持魚按 F 投一條', ' · hold a fish and press F to toss it one'));   // v0.9.19
      else if (e && e.type === '字') s = tr('字民「字」 · 村裡的第一個字民。<kbd>E</kbd> 說話', 'Zi (<span data-han>字</span>), the first of the Zi folk in the village · <kbd>E</kbd> talk');
      else if (e && e.type === '鮫') s = tr('鮫人 · 坐在水裡織東西。<kbd>E</kbd> 說話（她不是敵人）', 'A jiaoren, weaving where she sits in the water · <kbd>E</kbd> talk (she is no enemy)');
      else if (e && e.type === '魄') s = tr('魄 · 無形。身上的光只逼得退；燈、火、旺灶三格內才煙滅', 'Wraith · formless. Light you carry only drives it back; within 3 tiles of a lamp, fire or blazing stove it burns away');
      else if (e && e.type === '鷹') s = tr('鷹', 'Eagle') + (e.tame ? tr('（你的 · 命 ' + Math.round(e.hp) + ' 力 ' + Math.round(e.sta) + '）', ' (yours · life ' + Math.round(e.hp) + ', stamina ' + Math.round(e.sta) + ')') : e.angry ? tr('（怒）', ' (angry)') : tr('（半友好）', ' (wary)')) + (hs && hs.n === '魚' ? ' · <kbd>F</kbd> ' + (e.tame ? tr('餵魚（力 +40）', 'feed it a fish (stamina +40)') : tr('投魚馴服（' + Math.round(this.tameChance() * 100) + '%）', 'toss a fish to tame it (' + Math.round(this.tameChance() * 100) + '%)')) : tr(' · 手持魚按 F ' + (e.tame ? '餵' : '馴'), ' · hold a fish and press F to ' + (e.tame ? 'feed' : 'tame'))) + tr(' · <kbd>E</kbd> 攻擊', ' · <kbd>E</kbd> attack');
      else if (e) s = (EN.on ? EN.cap(tn(this.beastName(e))) : '「' + this.beastName(e) + '」') + (e.type === '蟾' || e.type === '蛛' ? (e.venom ? tr('（有毒）', ' (venomous)') : tr('（無毒）', ' (harmless)')) : e.type === '齒' ? (this.ents.shielded(e, p.x, p.y) ? tr('（你在盾前，打只有一成）', ' (you face its shield: blows do a tenth)') : tr('（盾不在這邊）', ' (its shield is turned away)')) : '') + (e.hp > 1 ? tr('（' + this.shownHp(e) + '）', ' (' + this.shownHp(e) + ')') : '') + ' · <kbd>E</kbd> ' + (e.type === '魚' ? tr('捉', 'catch') : e.type === '雀' ? tr('驚', 'shoo') : this.heldDmg() ? tr('攻擊（' + this.activeTool().n + '）', 'attack (' + tn(this.activeTool().n) + ')') : tr('<i>徒手打不了，具欄裡選把刀劍</i>', '<i>you can’t fight bare-handed; pick a blade from your tools</i>'));
      else if (w.fogAt(t.x, t.y)) { const n = this.count('扇'); s = tr('霧障 · 走進去會問你要不要用扇子吹散', 'Fog bank · step in and you’ll be asked whether to fan it away') + (n ? tr('（囊中 ' + n + ' 把' + (hs && hs.n === '扇' ? '；<kbd>V</kbd> 現在就搧' : '') + '）', ' (' + EN.pl(n, 'fan') + ' in your bag' + (hs && hs.n === '扇' ? '; <kbd>V</kbd> fan now' : '') + ')') : tr('（沒有扇子：草四木一可紮一把）', ' (no fan: 4 grass and 1 wood make one)')); }
      else if (ch === '碑') s = tr('一塊古碑 · <kbd>E</kbd> 讀碑', 'An old stele · <kbd>E</kbd> read it');
      else if (ch === '亭') s = tr('惜字亭', 'Pavilion of Cherished Words') + ' · <kbd>E</kbd> ' + ((p.bosses || {})['共工'] && !p.redeemed ? tr('還願、傳送', 'fulfil your vow, travel') : p.wish ? tr('看看、傳送', 'look, travel') : tr('許願、傳送', 'make a vow, travel'));
      else if (ch === '桑' || ch === '若' || ch === '建') s = tr({ '桑': '扶桑', '若': '若木', '建': '建木' }[ch] + '（傳送點）· <kbd>E</kbd> 寫一個地名', { '桑': 'Fusang', '若': 'Ruomu', '建': 'Jianmu' }[ch] + ' (waypoint tree) · <kbd>E</kbd> write a place name');
      else if (ch === '包') { const left = this.purseLeft(t.x, t.y); s = tr('落下的荷包', 'Dropped purse') + (left !== null ? tr('（最早的那份' + (left > 1 ? '還剩 ' + left + ' 日，連今日' : '今日過完就沒了') + '）', ' (the oldest share ' + (left > 1 ? 'lasts ' + left + ' days, counting today' : 'is gone after today') + ')') : '') + tr(' · <kbd>E</kbd> 打開', ' · <kbd>E</kbd> open'); }
      else if (ch === '囊') s = tr('小囊（', 'Small bag (') + (w.bags.get(U.key(t.x, t.y)) || []).map(it => tn(it.n) + (it.c > 1 ? '×' + it.c : '')).join(tr('、', ', ', '、')) + tr('） · <kbd>E</kbd> 取', ') · <kbd>E</kbd> take');
      else if (d.net) { const rec = w.netAt(t.x, t.y), f = rec ? w.netFish(rec, w.time) : 0, r = w.netRule(d.net, rec && rec.tidal), max = w.netDur(d.net), torn = rec && rec.dur <= 0; s = (d.net === 1 ? tr('小網', 'Small set net') : d.net === 2 ? tr('中網', 'Medium set net') : tr('大網', 'Large set net')) + (rec && rec.tidal ? tr('（灘上）', ' (on the flats)') : '') + tr(' · 魚 ', ' · fish ') + f + '/' + r.cap + (torn ? tr('（<b>破了</b>，不進魚）', ' (<b>torn</b>, catches nothing)') : tr('（' + r.every + ' 息一條）', ' (one every ' + r.every + ' seconds)')) + (rec ? tr(' · 耐 ', ' · durability ') + rec.dur + '/' + max : '') + (f ? tr(' · <kbd>E</kbd> 取魚', ' · <kbd>E</kbd> take the fish') : tr(' · <kbd>E</kbd> 收回', ' · <kbd>E</kbd> pull it in')) + (rec && rec.dur < max ? tr(' · <kbd>F</kbd> 加固（棉麻各 ' + this.mendCost(rec) + '）', ' · <kbd>F</kbd> mend (' + this.mendCost(rec) + ' each of cotton and hemp)') : ''); }
      else if (ch === '漁') s = tr('魚梁 · <kbd>E</kbd> 取魚', 'Fish weir · <kbd>E</kbd> take the fish') + (w.time < (w.weirs.get(U.key(t.x, t.y)) || 0) ? tr('（魚還沒來）', ' (no fish yet)') : '');
      else if (ch === '門') s = tr('門 · <kbd>E</kbd> 問路、拆下', 'Door · <kbd>E</kbd> ask the way, take it down');
      else if (ch === '櫃') s = tr('櫃 · <kbd>E</kbd> 開', 'Chest · <kbd>E</kbd> open');
      else if (ch === '甕') s = tr('甕（' + (w.chests.get(U.key(t.x, t.y)) || []).length + ' 樣吃的）· <kbd>E</kbd> 開 · 穀變陳慢一半，果不醉', 'Storage jar (' + EN.pl((w.chests.get(U.key(t.x, t.y)) || []).length, 'kind') + ' of food) · <kbd>E</kbd> open · grain ages half as fast, fruit doesn’t ferment');   // v0.9.21
      else if (ch === '窯') { const r = w.kilns.get(U.key(t.x, t.y)), st = w.kilnStove(t.x, t.y), f = w.kilnFire(t.x, t.y); s = tr('窯', 'Kiln') + (r ? (r.done ? tr('（燒好了：' + (G.KILN[r.out].label || r.out) + '）', ' (done: ' + tn(G.KILN[r.out].label || r.out) + ')') : tr('（燒著' + (G.KILN[r.out].label || r.out) + '，還要約 ' + Math.ceil(r.left) + ' 息' + (f ? '' : '，灶冷了停著') + '）', ' (firing ' + tn(G.KILN[r.out].label || r.out) + ', about ' + EN.pl(Math.ceil(r.left), 'second') + ' to go' + (f ? '' : '; the stove went cold, so it’s paused') + ')')) : '') + tr(' · <kbd>F</kbd> 開窯', ' · <kbd>F</kbd> open the kiln') + (st ? (f ? '' : tr(' · 旁邊的灶冷著', ' · the stove beside it is cold')) : tr(' · <i>旁邊沒有灶，借不到火</i>', ' · <i>no stove beside it to borrow fire from</i>')); }
      else if (ch === '阱') s = tr('阱（插著竹籤的坑）· 選中草按 <kbd>F</kbd> 蓋上，獸就看不出來 · <kbd>E</kbd> 拆回', 'Pit (lined with bamboo stakes) · select grass and press <kbd>F</kbd> to cover it so beasts can’t see it · <kbd>E</kbd> take it up');
      else if (ch === '穽') s = tr('穽（蓋了草的阱）· 鹿、野豬、狼、豹踩上去會掉下去；你走過沒事 · <kbd>E</kbd> 拆回', 'Covered pit · deer, wild boar, wolves and leopards that step on it fall in; you can walk over it · <kbd>E</kbd> take it up');
      else if (ch === '缸') s = tr('缸 · 水 ', 'Water vat · water ') + w.jarWater(t.x, t.y) + '/' + w.jarCap + (hs && hs.n === '玻璃瓶' ? tr(' · <kbd>F</kbd> 舀一瓶', ' · <kbd>F</kbd> fill a bottle') : hs && hs.n === '鯤' ? tr(' · <kbd>F</kbd> 把鯤放進去養', ' · <kbd>F</kbd> keep the Kun in it') : tr(' · 拿空瓶 <kbd>F</kbd> 舀', ' · hold an empty bottle and press <kbd>F</kbd> to fill it'));
      else if ((ch === '磚' || ch === '甓') && hs && hs.n === '瓦') s = (ch === '甓' ? tr('甓（青磚）', 'Fired brick') : tr('磚', 'Brick')) + (w.eaves.has(U.key(t.x, t.y)) ? tr(' · 已經蓋了瓦', ' · already tiled') : tr(' · <kbd>F</kbd> 蓋瓦（簷下的燈不怕雨雹）', ' · <kbd>F</kbd> lay roof tiles (lamps under the eaves are safe from rain and hail)'));
      else if (ch === '舟') { const rec = w.shipAt(t.x, t.y); s = (rec ? this.shipText(rec) : tr('船', 'Boat')) + tr(' · <kbd>E</kbd> 上船', ' · <kbd>E</kbd> board') + (hs && ITEMS[hs.n] && ITEMS[hs.n].ward ? tr(' · <kbd>F</kbd> 首骨放上船頭', ' · <kbd>F</kbd> mount the skull on the prow') : hs && hs.n === '木板' ? tr(' · <kbd>F</kbd> 補船', ' · <kbd>F</kbd> patch the boat') : rec && this.landBeside(rec.cells).length ? tr(' · <kbd>F</kbd> 收回船艙', ' · <kbd>F</kbd> stow it in your hold') : tr(' · 沒靠岸，收不回', ' · not beside the shore, can’t stow it')); }
      else if (d.crop) { const r = w.crops.get(U.key(t.x, t.y)); s = EN.cap(this.cropLabel(t.x, t.y)) + (d.crop >= 3 ? ' · <kbd>E</kbd> ' + (d.crop === 4 ? tr('拾遺穗', 'glean') : tr('收割', 'reap')) : this.heldTool() === '鋤' ? tr(' · <kbd>E</kbd> 拔掉', ' · <kbd>E</kbd> pull it up') : '') + (r ? tr(' · 地力 ', ' · fertility ') + r.f : '') + (hs && hs.n === '灰' ? tr(' · <kbd>F</kbd> 撒灰', ' · <kbd>F</kbd> spread ash') : ''); }   // 五穀（v0.9.18）
      else if (ch === '田' && hs && ((ITEMS[hs.n] || {}).seed || hs.n === '灰')) { const it = ITEMS[hs.n], why = it.seed ? this.sowWhy(it.seed, t.x, t.y) : ''; s = tr('田 · 地力 ', 'Field · fertility ') + w.fertOf(t.x, t.y) + '/' + G.FERT_MAX + (it.seed ? (why ? ' · <i>' + why + '</i>' : tr(' · <kbd>F</kbd> 下種「' + it.seed + '」', ' · <kbd>F</kbd> sow ' + tn(it.seed))) : tr(' · <kbd>F</kbd> 撒灰（地力 +1）', ' · <kbd>F</kbd> spread ash (fertility +1)')); }
      else if (ch === '偶') { const days = w.scareDays(t.x, t.y); s = tr('稻草人 · 還能守 ' + Math.ceil(days) + ' 天', 'Scarecrow · guards for ' + EN.pl(Math.ceil(days), 'more day')) + (hs && hs.n === '偶' ? tr(' · <kbd>F</kbd> 續', ' · <kbd>F</kbd> renew') : '') + tr(' · <kbd>E</kbd> 拆下（重放重計）', ' · <kbd>E</kbd> take it down (the count restarts when replaced)'); }
      else {
        s = tr('面前：', 'Facing: ') + (ch === '白' ? tr('白紙', 'blank paper') : EN.on ? '<b>' + tnT(ch) + '</b>' + (tnT(ch) !== ch ? ' (<span data-han>' + ch + '</span>)' : '') : '<b>' + ch + '</b>') + (ch === '田' ? tr('（地力 ' + w.fertOf(t.x, t.y) + '/' + G.FERT_MAX + '）', ' (fertility ' + w.fertOf(t.x, t.y) + '/' + G.FERT_MAX + ')') : '') + (w.isBurning(t.x, t.y) ? tr(' <i class="fire">燃燒中</i>', ' <i class="fire">burning</i>') : '') + ((ch === '灶' || ch === '鼎') ? (w.stoveLit(t.x, t.y) ? tr(' <i class="fire">火旺 ' + Math.round(w.stoveFuel(t.x, t.y)) + ' 息</i>', ' <i class="fire">blazing, ' + EN.pl(Math.round(w.stoveFuel(t.x, t.y)), 'second') + '</i>') : tr(' <i>冷的，先添柴</i>', ' <i>cold; add fuel first</i>')) : '');
        const tool = this.heldTool();
        if (hs && hs.n === '玻璃瓶' && (d.fresh || ch === '湯')) s += tr(' · <kbd>E</kbd> 取淡水', ' · <kbd>E</kbd> draw fresh water');
        else if (hs && hs.n === '玻璃瓶' && d.kind === 'water') s += tr(' · <kbd>E</kbd> 取海水', ' · <kbd>E</kbd> draw seawater');
        else if (tool === '鋤' && (ch === '土' || ch === '草')) s += tr(' · <kbd>E</kbd> 鋤成田', ' · <kbd>E</kbd> hoe it into a field');
        else if (d.yield) {
          const need = d.need && tool !== d.need;
          s += ' · <kbd>E</kbd> ' + (EN.on ? (need ? '<i>needs ' + EN.a(G.TOOL_EN[d.need]) + '</i>' : 'take ' + Object.keys(d.yield).map(n => tn(n) + (d.yield[n] > 1 ? '×' + d.yield[n] : '')).join(', ') + (d.fast ? (tool === d.fast ? ' (quick with your ' + G.TOOL_EN[d.fast] + ')' : ' (quicker with ' + EN.a(G.TOOL_EN[d.fast]) + ')') : ''))
            : need ? '<i>要用' + G.TOOL_NAMES[d.need] + '</i>' : '取 ' + Object.keys(d.yield).map(n => n + (d.yield[n] > 1 ? '×' + d.yield[n] : '')).join(' ') + (d.fast ? (tool === d.fast ? '（' + d.fast + '，快）' : '（' + d.fast + '更快）') : ''));
        }
        if (hs) {
          const it = G.item(hs.n), tl = ITEMS[hs.n] || {};
          // v0.8.15：面向灶、鼎，F 一律先開它，提示也先寫它
          if (ch === '鼎') s += tr(' · <kbd>F</kbd> 開鼎', ' · <kbd>F</kbd> open the cauldron') + ((hs.n === '蟾蜍肉' || hs.n === '毒蟾肉') ? tr(' · 煉丹', ' · refine an elixir') : hs.n === '蜃殘體' ? tr(' · 熬蜃珠（殘體 ' + this.count('蜃殘體') + '/' + PEARL_SHARDS + '、海水瓶 ' + this.count('海水瓶') + '/' + PEARL_BRINE + '、淡水瓶 ' + this.count('淡水瓶') + '/' + PEARL_FRESH + '，' + Math.round(PEARL_P * 100) + '%）', ' · brew a ' + tn('蜃珠') + ' (remains ' + this.count('蜃殘體') + '/' + PEARL_SHARDS + ', seawater ' + this.count('海水瓶') + '/' + PEARL_BRINE + ', fresh water ' + this.count('淡水瓶') + '/' + PEARL_FRESH + ', ' + Math.round(PEARL_P * 100) + '%)') : TOKENS[hs.n] ? ' · ' + this.tokenNeeds(hs.n) : '');   // v0.8.14：F 一律開鼎，選中的料只在提示裡寫夠不夠
          else if (ch === '灶') s += tr(' · <kbd>F</kbd> 開灶', ' · <kbd>F</kbd> open the stove');
          else if (tl.slot) s += ' · <kbd>F</kbd> ' + (tl.light ? tr('戴上', 'put it on') : tr('穿上', 'wear it'));
          else if (tl.rod) { const f = this.fishing, t = f ? null : this.rodTarget(); s += f ? (f.phase === 'bite' ? tr(' · <b><kbd>F</kbd> 提竿！</b>', ' · <b><kbd>F</kbd> strike!</b>') : f.phase === 'hook' ? tr(' · <kbd>F</kbd> 收線（' + f.done + '／' + f.need + '，別收太急）', ' · <kbd>F</kbd> reel in (' + f.done + '/' + f.need + '; not too fast)') : tr(' · 等浮子沉 · <kbd>F</kbd> 收竿', ' · wait for the float to sink · <kbd>F</kbd> pull in the line')) : !t ? tr(' · 走到水邊、面向水再按 <kbd>F</kbd> 拋竿', ' · go to the water’s edge, face it and press <kbd>F</kbd> to cast') : t.L === 'shallow' ? tr(' · <i class="dim">近岸淺水是撒網的地方，竿拋不得</i>', ' · <i class="dim">shallows near the shore are for nets, not rods</i>') : t.L === 'deep' && tl.rod < 2 ? tr(' · <i class="dim">深海要大鉤</i>', ' · <i class="dim">the deep sea needs a big hook</i>') : tr(' · <kbd>F</kbd> 拋竿入' + LAYER_NAME[t.L], ' · <kbd>F</kbd> cast into the ' + LAYER_EN[t.L]); s += tr(' · <i class="dim">耐 ', ' · <i class="dim">durability ') + (hs.dur === undefined ? tl.rodLife : hs.dur) + '/' + tl.rodLife + '</i>'; }   // v0.9.17 垂釣
          else if (tl.tile && DB[tl.tile] && DB[tl.tile].net) { const mx = w.netDur(DB[tl.tile].net), cp = this.castPreview(); s += (hs.dur !== undefined && hs.dur <= 0 ? tr(' · <i class="dim">網破了，製作欄「加固」棉麻各 ' + this.mendCost(hs) + '</i>', ' · <i class="dim">the net is torn; mend it in crafting with ' + this.mendCost(hs) + ' each of cotton and hemp</i>') : cp ? tr(' · <kbd>F</kbd> 撒網（淺色網影就是撒得到的地方）', ' · <kbd>F</kbd> cast the net (the pale shadow shows where it lands)') : tr(' · 走到水邊，網影浮出來再按 <kbd>F</kbd> 撒', ' · go to the water; when the net’s shadow appears, press <kbd>F</kbd> to cast')) + tr(' · <i class="dim">耐 ', ' · <i class="dim">durability ') + (hs.dur === undefined ? mx : hs.dur) + '/' + mx + (hs.rf ? tr('，固過 ' + hs.rf + ' 次', ', mended ' + EN.pl(hs.rf, 'time')) : '') + '</i>'; }
          else if (tl.tool && tl.dur) s += tr(' · <kbd>F</kbd> 移進具欄', ' · <kbd>F</kbd> move it to your tools');
          else if ((DB[tl.tile || hs.n] || {}).place) s += tr(' · <kbd>F</kbd> 放「' + hs.n + '」', ' · <kbd>F</kbd> place the ' + tn(hs.n));
          if (hs.n === '錦囊') s += p.pouches >= MAX_POUCHES ? tr(' · <i class="dim">錦囊已用完八個</i>', ' · <i class="dim">all eight brocade pouches used</i>') : tr(' · <kbd>V</kbd> 用掉（囊多兩格、具欄多一格，已用 ' + p.pouches + '／' + MAX_POUCHES + '）', ' · <kbd>V</kbd> use it (+2 bag slots, +1 tool slot; ' + p.pouches + '/' + MAX_POUCHES + ' used)');
          if (it.food) s += ' · <kbd>V</kbd> ' + (hs.n.indexOf('瓶') >= 0 || hs.n === '果酒' ? tr('喝', 'drink') : tr('吃', 'eat'));
        }
        if (this.bedNear()) s += tr(' · <kbd>R</kbd> 睡', ' · <kbd>R</kbd> sleep');
        if (this.heldTool() === '弓') { const st = this.slingTarget(); s += tr(' · 彈弓：' + (st ? '<kbd>E</kbd> 射「' + st.type + '」（' + U.cheb(st.x, st.y, p.x, p.y) + ' 格）' : '面前九格內沒有獸') + ' · 石子 ' + this.count('石子') + (w.get(p.x, p.y) === '台' ? ' · 站在台上，越得過磚' : ''), ' · Slingshot: ' + (st ? '<kbd>E</kbd> shoot the ' + tn(this.beastName(st)) + ' (' + EN.pl(U.cheb(st.x, st.y, p.x, p.y), 'tile') + ')' : 'no beast within 9 tiles ahead') + ' · pebbles ' + this.count('石子') + (w.get(p.x, p.y) === '台' ? ' · on a platform you can shoot over bricks' : '')); }
        if (ch === '灶') s += (hs ? '' : tr(' · <kbd>F</kbd> 開灶', ' · <kbd>F</kbd> open the stove')) + tr('<br><span class="dim">灶：按 F 開灶，在灶裡添柴、烤魚肉、燒瓶、蒸餾、煉鐵煉鎢鋼</span>', '<br><span class="dim">Stove: press F to open it, then add fuel, grill fish and meat, blow bottles, distil, smelt iron and tungsten steel</span>');
        if (ch === '鼎') s += (hs ? '' : tr(' · <kbd>F</kbd> 開鼎', ' · <kbd>F</kbd> open the cauldron')) + tr('<br><span class="dim">鼎：按 F 開鼎，在鼎裡添柴、熬蜃珠（殘體九、海水瓶三、淡水瓶一）、鑄虎符（殘體九、鐵三、鎢鋼一）、煉朱羽（殘體九、精煤一、火蝕一）、煉丹（這次 ' + Math.round(this.pillChance('蟾蜍肉') * 100) + '%／' + Math.round(this.pillChance('毒蟾肉') * 100) + '%，已煉 ' + p.pillsMade + ' 顆）</span>', '<br><span class="dim">Cauldron: press F to open it, then add fuel, brew a mirage pearl (9 remains, 3 seawater, 1 fresh water), cast a tiger tally (9 remains, 3 iron, 1 tungsten steel), refine a vermilion plume (9 remains, 1 refined coal, 1 sealed flame), refine elixirs (now ' + Math.round(this.pillChance('蟾蜍肉') * 100) + '%/' + Math.round(this.pillChance('毒蟾肉') * 100) + '%; ' + p.pillsMade + ' made)</span>');
      }
      if (this.msgUntil && performance.now() < this.msgUntil) s = this.msgText;
      else if (this.gaze) s = '';   // 觀星時不寫面前是什麼（v0.9.16）
      if (s !== this.lastMsg) { this.lastMsg = s; const out = window.PAD ? PAD.glyphs(s) : s; $('msg').innerHTML = this.test ? String(out).replace(/Infinity/g, '∞') : out; }   // v0.9.74：手柄是最後用的，<kbd>E</kbd> 換成手柄上的字
    }
    message(text) { if (!text) return; if (this.test) text = String(text).replace(/Infinity/g, '∞'); this.msgText = '<i>' + text + '</i>'; this.msgUntil = performance.now() + 2400; this.lastMsg = null; }
    // ---------- 成就（v0.9.54 使用者定：Steam 遊戲都要有；清單與存放在 src/ach.js） ----------
    // ach(id)：事件當下解鎖（測試格不給）；achScan()：照存檔的狀態補（舊存檔讀進來、或狀態一到就給），每 ACH_SCAN 息看一次
    ach(id) {
      if (this.test || !window.ACH || ACH.has(id)) return false;
      if (!ACH.unlock(id, { day: this.day(), diff: this.diff.key, diffName: this.diff.name, ver: GAME_VER })) return false;
      this.achQ.push(id); this.achNext(); return true;
    }
    achScan() {
      if (this.test || !window.ACH) return [];
      const p = this.player, w = this.world, got = [], info = { day: this.day(), diff: this.diff.key, diffName: this.diff.name, ver: GAME_VER };
      const A = (id, f) => { if (ACH.has(id)) return; let ok = false; try { ok = !!f(); } catch (e) { ok = false; } if (ok && ACH.unlock(id, info)) got.push(id); };   // 拿過的不再算；條件出錯也不礙遊戲
      const n = (o) => o ? Object.keys(o).length : 0, bs = p.bosses || {}, cx = p.codex || {}, feats = p.feats || [], three = Object.keys(RING);
      const past = (n) => this.day() > n + 1 || (this.day() === n + 1 && this.dayT() >= this.dawnT());   // 第 n 夜過完：第 n+1 日的日出（v0.9.62：原本半夜換日就給，離天亮還有好幾個時辰）
      A('DAWN', () => past(1)); A('NIGHT13', () => past(this.diff.ghost));   // v0.9.73：魄來的頭一夜（原本一律第十三夜）
      A('CRAFT', () => this.stats.crafted > 0); A('REVIVE', () => p.deaths > 0);
      A('EAGLE', () => this.ents.tamed().some(e => e.type === '鷹'));
      A('PILL', () => p.pillsMade > 0); A('READ', () => p.readRain !== undefined || p.readNight !== undefined);
      A('CAT', () => w.cats && w.cats.size > 0); A('PLAQUE', () => w.plaques && w.plaques.size > 0);
      A('SHIP', () => !!p.ship || (w.ships && w.ships.size > 0));   // v0.9.62：要下了水（原本船進了船艙就給）
      A('ISLE', () => n(p.isles) > 0 || n(p.masses) > 0); A('TOTEM', () => this.totemReady()); A('GOD', () => this.godsOwned().length > 0 || GODS.some(g => this.godWhere(g)));
      A('GATES', () => Object.keys(p.gates || {}).filter(k => { const g = p.gates[k]; return g && g.place !== '原點'; }).length >= 10);
      A('ZONES', () => n(p.zones) >= G.ZONE_DEFS.length); A('REGIONS', () => Object.values(G.REGION_NAMES).every(r => p.regions && p.regions[r]));
      A('SHEN', () => cx['蜃'] > 0); A('TOOTH', () => cx['鑿齒'] > 0); A('HARPY', () => cx['蠱雕'] > 0); A('BIFANG', () => cx['畢方'] > 0); A('CODEX', () => CODEX.every(c => c.seen(p)));
      A('AZURE', () => !!p.azure); A('TIGER', () => !!p.bai); A('PHOENIX', () => !!p.zhu); A('XUAN', () => !!p.xuan); A('WISH', () => !!p.wish);
      A('JING', () => (p.scrolls || []).length > 0 || this.xuanLayers() > 0);
      A('FENGXI', () => !!bs['封豨']); A('XIUSHE', () => !!bs['修蛇']); A('DAFENG', () => !!bs['大風']); A('GONG', () => !!bs['共工']);
      A('SOLO', () => feats.some(f => (three.indexOf(f.id) >= 0 || f.id === '共工') && /獨力/.test(f.text))); A('NOJING', () => three.some(id => bs[id] && bs[id].jing === false) || feats.some(f => three.indexOf(f.id) >= 0 && /無經/.test(f.text)));
      A('MASTER', () => !!(bs['共工'] && bs['共工'].diff === 'hard')); A('REDEEM', () => !!p.redeemed); A('FU', () => !!p.gold);
      A('FISHLOG', () => ACH_FISH.every(f => p.fishLog && p.fishLog[f]));
      A('WUHOU', () => typeof p.wuhou === 'string' && p.wuhou.length >= 72 && !/[^1]/.test(p.wuhou.slice(0, 72)));
      A('XIU', () => new Set(Object.values(p.xiu || {}).flatMap(q => Object.keys(q || {}))).size >= 28);
      A('TUNAN', () => !!(p.firsts && p.firsts.peng)); A('FUYAO', () => !!(p.kun && p.kun.rode)); A('PEARL', () => !!(p.jiao && (p.jiao.vigil || p.jiao.shown)));
      return got;
    }
    achTick(dt) {
      this.achT = (this.achT || 0) + dt; if (this.achT < ACH_SCAN) return; this.achT = 0;
      const got = this.achScan(), first = !this.achScanned; this.achScanned = true; if (!got.length) return;
      if (first && got.length > 2) { this.achQ.push({ many: got }); this.achNext(); return; }   // v0.9.62：補記那一張也排隊（原本直接跳，跟正在顯示的疊在一起）   // 讀進來後頭一回看（舊存檔）：一次列名補記，不一個一個跳；之後同時拿到幾條照樣一條一條跳
      for (const id of got) this.achQ.push(id); this.achNext();
    }
    achNext() { if (this.achShowing || !this.achQ.length) return; if (ACH.steamOn && ACH.steamOn()) { this.achQ.length = 0; return; }   // v0.9.76：Steam 自己會跳
      const x = this.achQ.shift(); if (x && x.many) this.achPop(null, x.many); else this.achPop(x); }
    achPop(id, many) {   // 成就的通知：一個一個來，一個五息；補記的一次列出名字
      const box = $('achpops'); if (!box) return;
      const a = id && ACH.BY[id], el = document.createElement('div'); el.className = 'achpop';
      if (a) el.innerHTML = ACH.seal(a.id, true, a.ch) + '<span class="ach-text"><small>' + tr('成就', 'Achievement', '実績') + '</small><b>' + esc(ACH.nameOf(a)) + '</b><span>' + esc(ACH.descOf(a)) + '</span></span>';
      else el.innerHTML = '<span class="ach-seal" data-han>記</span><span class="ach-text"><small>' + tr('補記成就 ' + many.length + ' 個', EN.pl(many.length, 'achievement') + ' recorded late', '実績を ' + many.length + ' 件まとめて記録') + '</small><b>' + many.map(k => esc(ACH.nameOf(ACH.BY[k]))).join(tr('、', ', ', '、')) + '</b><span>' + tr('這一局早先做到的，記上了。見聞錄「成就」那一頁看得到全部。', 'Things you did earlier in this game, now recorded. The Achievements page of the journal lists them all.', 'この一局でこれまでに成し遂げたことを記録した。見聞録の「実績」のページですべて見られる。') + '</span></span>';
      box.appendChild(el); if (a) ACH.paint(el); this.achShowing = true; try { SFX.learn(); } catch (e) { /* 靜音也行 */ }
      setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.achShowing = false; this.achNext(); }, 500); }, a ? ACH_POP_MS : ACH_POP_MS + 2000);
    }
    toast(title, body, ms) {
      if (this.test && body) body = String(body).replace(/Infinity/g, '∞');
      const el = document.createElement('div'); el.className = 'toast';
      el.innerHTML = '<b>' + title + '</b>' + (body ? '<span>' + body + '</span>' : '');
      $('toasts').appendChild(el);
      setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 600); }, ms || 4500);
    }

    // ---------- 存檔 ----------
    save(slot) {   // slot：抄到別的格（暫停面板「存到」，v0.8）；不給就存在這一局的格。v0.9.2：抄進測試格的那一份記成測試格（讀進來就是測試格）
      if (this.frozen) return;   // 正在換難度、要重新讀檔（v0.8.2）：別再存回去
      if (!slot || slot === this.slot) {   // 別的分頁接手了這一格（v0.9.35）：不存，免得蓋掉那邊的進度
        let own = null; try { own = localStorage.getItem(TAB_KEY + '.' + this.slot); } catch (e) { own = null; }
        if (own && own !== this.tabId) { this.tabLost(); return false; }
      }
      const p = this.player;
      try {
        localStorage.setItem(Game.slotKey(slot || this.slot), JSON.stringify(this.saveObj(slot)));
      } catch (err) { this.saveFail(err); return false; }   // v0.8.25：寫不進去要說一聲（原本悄悄吞掉，玩家不知道存檔停了）
      this.saveBad = 0; return true;
    }
    saveObj(slot) {   // 存檔的內容（v0.9.62 從 save() 拆出來：分頁被別的接手時，「匯出這一局」照記憶體裡的這一局組檔案）
      const p = this.player;
      if (p.fight) { const e = this.bossEnt(); if (e) Object.assign(p.fight, { hp: Math.max(0.0001, U.r4(e.hp)), x: e.x, y: e.y }, e.type === '共工' ? { mode: e.shiftT > 0 ? e.next : e.mode, modeT: e.shiftT > 0 ? undefined : U.r4(e.modeT || 0) } : {}); p.fight.lockT = U.r4(p.lockT || 0); p.fight.guardT = U.r4(p.guardT || 0); }   // 戰況存進檔，讀進來接著打（v0.8.7）
      return { v: SAVE_V, ver: GAME_VER, shipFix: 1, seed: this.seed, gid: this.gid, played: this.played, home: slot ? undefined : this.home, mark: slot ? undefined : this.mark || undefined, diff: this.diff.key, demo: this.demo() ? 1 : undefined, test: (this.test || (slot && slot !== this.slot && TEST_SLOTS.indexOf(slot) >= 0)) || undefined, savedAt: Date.now(), brief: this.brief(), world: this.world.serialize(), ents: this.ents.serialize(), chase: this.demoDone ? undefined : this.pursuit(),
          player: { x: p.x, y: p.y, fx: p.fx, fy: p.fy, hp: p.hp, food: p.food, warm: p.warm, sta: p.sta, staMax: p.staMax, san: p.san, cour: p.cour, bag: p.bag, sel: p.sel, home: p.home, readSteles: p.readSteles,
            places: p.places, isles: p.isles, isleNews: p.isleNews, zones: p.zones, zoneNews: p.zoneNews, creatures: p.creatures, raftTaken: p.raftTaken, dragon: p.dragon, azure: p.azure, bai: p.bai, zhu: p.zhu, deathKeep: p.deathKeep, fallCause: p.fallCause || undefined, yu: p.yu || undefined, cun: p.cun || undefined, fight: p.fight, bosses: p.bosses, feats: p.feats, inBoss: p.inBoss, bossOut: p.bossOut, bossDeclined: p.bossDeclined, bossBuff: p.bossBuff, trialTries: p.trialTries, gates: p.gates, gateCredit: p.gateCredit || undefined, masses: p.masses, massOrder: p.massOrder, massNames: p.massNames, gold: p.gold || undefined, hardOnly: !!p.hardOnly, gongLost: p.gongLost, trophies: p.trophies, dead: p.dead, deadText: p.deadText, xuan: p.xuan, scrolls: p.scrolls, xuanjia: p.xuanjia, wish: p.wish, redeemed: p.redeemed, key2: p.key2, gongStele: p.gongStele, pavilion: p.pavilion, puppet: p.puppet, jingOld: p.jingOld, jingFor: p.jingFor, shade9: p.shade9, jingCour: p.jingCour, testKit: p.testKit, scaleTaken: p.scaleTaken, bed: p.bed, codex: p.codex, finished: p.finished, deaths: p.deaths, burn: p.burn, lastDay: p.lastDay, poisonT: p.poisonT, heatT: p.heatT, poisonPer: p.poisonPer, poisonBy: p.poisonBy || undefined, sailing: p.sailing, tools: p.tools, tool: p.tool, decayAt: p.decayAt, worn: p.worn, hitWin: p.hitWin, totemOff: p.totemOff, pouches: p.pouches, noGhostUntil: p.noGhostUntil, sanBoostUntil: U.r4(p.sanBoostUntil || 0), hpMax: p.hpMax, pillsMade: p.pillsMade, pillsEaten: p.pillsEaten, inFog: p.inFog, ship: p.ship, hold: p.hold || [], nestHints: p.nestHints, swimming: p.swimming, swimT: p.swimT, swimShips: p.swimShips || 0, meal: p.meal || undefined, sideAt: p.sideAt, fishLog: p.fishLog || undefined, mealN: p.mealN || undefined, wuhou: p.wuhou || undefined, visits: p.visits || undefined, firsts: p.firsts || undefined, readRain: p.readRain, readNight: p.readNight, plaqueDay: p.plaqueDay, granDay: p.granDay, jiao: p.jiao, kun: p.kun, rare: p.rare, regions: p.regions, xiu: p.xiu, zhong: p.zhong, tut: p.tut || undefined, idle: p.idle || undefined, awake: p.awake ? U.r4(p.awake) : undefined, stillT: p.stillT ? U.r4(p.stillT) : undefined, stillX: p.stillT ? p.stillX : undefined, stillY: p.stillT ? p.stillY : undefined, snowT: p.snowT ? U.r4(p.snowT) : undefined, knock: p.knock > 0 ? U.r4(p.knock) : undefined, chokeT: p.chokeT > 0 ? U.r4(p.chokeT) : undefined, chokePer: p.chokeT > 0 ? p.chokePer : undefined, chokeBy: p.chokeT > 0 && p.chokeBy || undefined, fearT: p.fearT > 0 ? U.r4(p.fearT) : undefined, confuseT: p.confuseT > 0 ? U.r4(p.confuseT) : undefined, snuffT: p.snuffT > 0 ? U.r4(p.snuffT) : undefined, craftLog: this.craftLogKeep(), warned: p.warned && typeof p.warned === 'object' && Object.keys(p.warned).length ? p.warned : undefined }, stats: this.stats };   // v0.9.62：醒著幾日讀得回來；窒、懼、亂、吹熄、製作的愜意遞減也存（原本一讀檔就甩掉）
    }
    tabLost() {   // 同一格在別的分頁讀進去了：這個分頁從此不存，說一聲（只說一回）
      if (this.tabGone) return; this.tabGone = true;
      this.toast(tr('別的分頁接著玩了', 'Another tab took over'), tr('另一個分頁開了一局（「繼續遊戲」只有一份）。為了不蓋掉那邊的進度，這個分頁從現在起不再存檔；要在這裡接著玩，重新整理頁面（會讀那邊最後存的）。', 'Another tab has opened a game (there is only one “Continue”). So as not to overwrite progress there, this tab stops saving from now on. To keep playing here, reload the page (it will load what was saved there last).'), 15000); SFX.fail();
    }
    saveFail(err) {   // 存檔寫不進去（v0.8.25 使用者要的提醒）：一連串失敗只跳一次，還是存不進去就每五分鐘再提一次
      const now = performance.now(); if (this.saveBad && now - this.saveBad < 300000) return; this.saveBad = now;
      const full = err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014);
      this.toast(tr('存檔沒存進去', 'Save failed'), tr((full ? '瀏覽器給這個網頁的存檔空間滿了（八格存檔共用一份）。' : '瀏覽器不讓這個網頁存東西（可能是無痕視窗，或封鎖了網站資料）。') + '從剛才起，這一局的進度沒有存下來。' + (full ? '可以到起始頁刪掉用不著的存檔格，再回來接著玩，它會自己再存。' : ''), (full ? 'The browser’s storage for this page is full (all eight save slots share it). ' : 'The browser won’t let this page store anything (perhaps it’s a private window, or site data is blocked). ') + 'Your progress in this game stopped being saved a moment ago.' + (full ? ' Delete save slots you don’t need on the start page, then come back and keep playing; it will save again by itself.' : '')), 15000);
      this.message(tr('存檔沒存進去。', 'Save failed.')); SFX.fail();
    }
    // v0.9.5 使用者定：紙從 2500×2500 縮成 1600×1600（第四版生成），舊存檔（第一到第三版）讀進來一律搬過來。本島一格沒動，所以本島方框（HOME_BOX）裡的照留；
    //   外面的地重新長過：在外面蓋的人造物（照拆下來會得到的）、櫃與柴架裡的、地上的小囊與荷包、下在水上的網，收成一包，讀進來以後擱在床邊或出生點附近（afterMove）；
    //   停在外面的船收進船艙（滿了就一起包進那一包）；點亮過的傳送點清掉，重點那幾處不再給膽氣（gateCredit）；陸塊的名字清掉；走過的地圖只留本島；
    //   人在外面就回出生點（離島心二百三十八格內的海上照舊在船上），跟魔王的戰事作罷、不算輸；床、所有地界外最後那一格在外面的就清掉。回傳搬了什麼
    static genHere() { return SERVER.demo ? G.GEN_DEMO : G.GEN_NEW; }   // v0.9.91：這一份新開的島用第幾版生成（正式版第五版、試玩第四版）
    static movePaper(s, to) {
      to = to || Game.genHere(); const w = s && s.world; if (!w || (w.gen || 1) >= to) return null;
      World.loosen(w);   // v0.9.21 的寫法換回來（照理第四版不會走到這裡）
      const B = G.HOME_BOX, home = (x, y) => Math.abs(x) <= B && Math.abs(y) <= B, xy = (k) => { const i = k.indexOf(','); return [+k.slice(0, i), +k.slice(i + 1)]; }, inK = (k) => home(...xy(k));
      const r = { gen0: w.gen || 1, gen: to, sack: [], built: 0, boxes: 0, ships: 0, gates: 0, credit: 0, fight: null, toSpawn: false }, put = (n, c, extra) => { n = RENAMED[n] || n; if (G.item(n) && c > 0) r.sack.push(Object.assign({ n, c }, extra || {})); };
      const keep = (m) => { const o = {}; for (const k in m || {}) if (inK(k)) o[k] = m[k]; return o; };
      const p = s.player || (s.player = {}), hold = p.hold || (p.hold = []), stow = (kind, d) => { const st = { n: kind, c: 1, ship: { hp: d.hp, skulls: d.skulls || [], repairs: d.repairs || 0 } }; if (hold.length < HOLD_MAX) hold.push(st); else r.sack.push(st); r.ships++; };
      const racked = new Set(), diff = {}; for (const k in w.diff || {}) {
        if (inK(k)) { diff[k] = w.diff[k]; continue; }
        const t = w.diff[k], d = DB[t], rack = (t === '灶' || t === '鼎') && ((w.shelves || {})[k] || []).length ? w.shelves[k] : null;   // 灶、鼎的柴架上有柴（v0.9.8 使用者定）：照拆下來一樣記在那個灶、鼎上，自成一格
        if (d && d.kind === 'object' && (d.place || t === '墟') && d.yield && t !== '舟') { for (const n in d.yield) { if (rack && n === t) { r.sack.push({ n, c: 1, store: rack.map(([m, c]) => ({ n: RENAMED[m] || m, c })) }); racked.add(k); } else put(n, d.yield[n]); } r.built++; }   // 墟：人砌的磚被撞到剩一半（差異層裡的才是人砌的），拆了得石一
      }
      const ships = {}; for (const k in w.ships || {}) { const v = w.ships[k]; if ((v.cells || []).every(([x, y]) => home(x, y))) { ships[k] = v; continue; } stow(v.kind, v); for (const [x, y] of v.cells || []) delete diff[U.key(x, y)]; }
      for (const k in w.chests || {}) if (!inK(k)) { for (const it of w.chests[k] || []) if (it) r.sack.push(it); r.boxes++; }
      for (const k in w.shelves || {}) if (!inK(k) && !racked.has(k)) for (const [n, c] of w.shelves[k] || []) put(n, c);
      for (const k in w.bags || {}) if (!inK(k)) { for (const it of w.bags[k] || []) if (it) r.sack.push(it); r.boxes++; }
      for (const k in w.nets || {}) if (!inK(k)) {   // 下在外面的網：跟收網一樣，網裡到這時候的魚、耐久、加固過幾次都帶著
        const v = w.nets[k], rec = { size: v[0], fish: v[3] || 0, t: v[4] || 0, dur: v[6] === undefined ? World.prototype.netDur(v[0]) : v[6], rf: v[7] || 0, tidal: String(v[5] || '').indexOf('灘') >= 0 }, fish = World.prototype.netFish.call(World.prototype, rec, w.time || 0);
        put(v[0] === 1 ? '漁網' : v[0] === 2 ? '中漁網' : '大漁網', 1, rec.dur < World.prototype.netDur(v[0]) || rec.rf ? { dur: rec.dur, rf: rec.rf } : {}); put('魚', fish);
      }
      Object.assign(w, { gen: to, diff, ships, wallHp: keep(w.wallHp), burn: keep(w.burn), timers: keep(w.timers), stoves: keep(w.stoves), shelves: keep(w.shelves), bags: keep(w.bags), purses: keep(w.purses), weirs: keep(w.weirs), scarecrows: keep(w.scarecrows), ores: keep(w.ores), chests: keep(w.chests), nets: keep(w.nets) });
      w.fogs = (w.fogs || []).filter(f => f && f[4] && home(f[4][0], f[4][1]));
      const cell = (k) => { const [cx, cy] = xy(k); return cx * 16 + 15 >= -B && cx * 16 <= B && cy * 16 + 15 >= -B && cy * 16 <= B; };   // 走過的地圖：碰得到本島方框的那幾塊
      if (typeof w.ex === 'string') { const m = World.prototype.unpackExplored.call(null, w.ex); for (const k of [...m.keys()]) if (!cell(k)) m.delete(k); w.ex = World.prototype.packExplored.call({ explored: m }); }
      else if (w.explored) { const o = {}; for (const k in w.explored) if (cell(k)) o[k] = w.explored[k]; w.explored = o; }
      s.ents = (s.ents || []).filter(e => e.tame);   // 外面的蜃、龍散了（不算逃，不扣膽氣）；馴過的鷹跟著人
      const nearSea = p.sailing && p.ship && Math.hypot(p.x || 0, p.y || 0) < 238;   // 本島四周二百四十格內第四版一定是海（孤嶼除外，讀進來船壓到陸地照舊挪到最近的海）：船上的人照舊在船上
      if (!home(p.x || 0, p.y || 0) && !nearSea) {
        if (p.sailing && p.ship) stow(p.ship.kind || '孤帆', p.ship);
        p.sailing = false; p.ship = null; p.swimming = false; p.swimT = 0; r.toSpawn = true;
      }
      const lit = Object.keys(p.gates || {}).filter(k => { const g = p.gates[k]; return g && !(g.x !== undefined && home(g.x, g.y)); });
      r.gates = lit.length; r.credit = lit.filter(k => /^n:/.test(k)).length; p.gateCredit = (p.gateCredit || 0) + r.credit; p.gates = {};   // 只有第三版的傳送點網（n:）點亮時給過膽氣；第一、二版的地界外島樹（z:、i:）是立起來的、沒給過
      p.masses = {}; p.massOrder = []; p.massNames = {};
      if (p.fight) { r.fight = p.fight.id; p.fight = null; }
      for (const k of ['bed', 'home', 'bossOut']) if (p[k] && !home(p[k].x, p[k].y)) p[k] = null;
      return r;
    }
    hatUp(list) {   // v0.9.61 燈帽壽命 +25%：舊存檔剩的蠟燭 ×1.25；v0.9.62 往下走進櫃（store）裡
      if (!Array.isArray(list)) return;
      for (const st of list) { if (!st || typeof st !== 'object') continue; if (st.n === '燈帽' && st.fuel > 0) st.fuel = Math.min(HAT_FUEL, U.r4(st.fuel * HAT_FUEL / 400)); if (Array.isArray(st.store)) this.hatUp(st.store); }
    }
    afterMove(r) {       // 搬到新紙以後（v0.9.5）：人回出生點、那一包擱好、說一聲
      const p = this.player, w = this.world;
      if (r.gen0 < 3) {   // v0.9.6 自查：第一、二版沒有原點那棵建木，第四版的會長在本島上；四周三格內動過的地（蓋過、砍過、鋪過）就不長，照原本的地，免得長在屋裡、堵住門
        const h = G.gateNet(this.seed).list.find(o => o.home);
        if (h && !w.diff.has(U.key(h.x, h.y))) { let touched = false; for (let dy = -3; dy <= 3 && !touched; dy++) for (let dx = -3; dx <= 3; dx++) if (w.diff.has(U.key(h.x + dx, h.y + dy))) { touched = true; break; } if (touched) w.set(h.x, h.y, G.natTile(h.x, h.y, this.seed)); }
      }
      if (r.toSpawn) { p.x = p.rx = this.spawn.x; p.y = p.ry = this.spawn.y; this.gatherCompanions(); }   // 馴過的鷹跟著回來（v0.9.6 自查：不然牠們從舊紙的遠處一格一格飛回來）
      renameItems(r.sack);
      if (this.hatOld) this.hatUp(r.sack);   // v0.9.62：搬家那一包裡的燈帽也照 v0.9.61 換
      const at = r.sack.length ? this.dropSack(r.sack, false, this.spawn) : null;   // 床邊，沒床就出生點附近（不擱在海上的孤嶼）
      this.buildBag();
      if (r.gen0 === 4 && r.gen >= 5) {   // v0.9.91：試玩存的那一局搬進完整版——試玩出不了本島，照理外面沒有東西；萬一有，照樣收成一包
        this.toast(tr('紙展開了', 'The paper unfolds'), tr('試玩的這一局搬進完整版：本島一格沒動，紙從 1600×1600 擴到 2400×2400，本島以外是完整版的天地。'
          + (at ? '在外面的東西收成一包，擱在' + at.where + '（' + at.x + ', ' + at.y + '）。' : ''), 'This demo game moves into the full game: the home island hasn’t changed by a single tile; the paper grows from 1600×1600 to 2400×2400, and beyond the home island lies the full game’s world.'
          + (at ? ' Anything that was out there has been packed into one bundle and left ' + at.where + ' (' + at.x + ', ' + at.y + ').' : '')), 14000);
        return;
      }
      const sz0 = Math.round(1250 * ({ 4: 0.64, 5: 0.96 }[r.gen0] || 1)) * 2, sz1 = G.WORLD_R * 2, shrink = sz1 < sz0, SZ = (v) => v + '×' + v;   // v0.9.91：照兩邊的紙寫縮成還是擴到
      this.toast(shrink ? tr('紙縮小了', 'The paper shrank') : tr('紙展開了', 'The paper unfolds'), tr('整張紙從 ' + SZ(sz0) + (shrink ? ' 縮成 ' : ' 擴到 ') + SZ(sz1) + '，四方的地界照比例挪' + (shrink ? '近' : '遠') + '了；本島一格沒動，本島以外的地重新長過。'
        + (at ? '你在外面蓋的東西、櫃裡與地上的囊收成一包，擱在' + at.where + '（' + at.x + ', ' + at.y + '）。' : '')
        + (r.ships ? r.ships + ' 艘停在外面的船收進了船艙' + (p.hold.length >= HOLD_MAX ? '（放不下的也在那一包裡）' : '') + '。' : '')
        + (r.gates ? '點亮過的 ' + r.gates + ' 處傳送點要重新走過去點亮' + (r.credit ? '，其中給過膽氣的 ' + r.credit + ' 處，往後先點亮的 ' + r.credit + ' 處不再給。' : '。') : '')
        + (r.fight ? '跟' + r.fight + '的戰事作罷，不算輸。' : '') + (r.toSpawn ? '你回到了出生的地方。' : '') + '走過的地圖只留本島。', 'The whole paper ' + (shrink ? 'shrank' : 'grew') + ' from ' + SZ(sz0) + ' to ' + SZ(sz1) + ', and the territories at the four quarters moved ' + (shrink ? 'closer' : 'farther out') + ' in proportion. The home island didn’t change by a single tile; the land beyond it grew anew. '
        + (at ? 'What you built out there, and what was in your chests and the small bags on the ground, has been packed into one bundle and left ' + at.where + ' (' + at.x + ', ' + at.y + '). ' : '')
        + (r.ships ? EN.pl(r.ships, 'boat') + ' moored out there went into your hold' + (p.hold.length >= HOLD_MAX ? ' (any that didn’t fit are in that bundle)' : '') + '. ' : '')
        + (r.gates ? 'The ' + EN.pl(r.gates, 'waypoint') + ' you had lit must be walked to and lit again' + (r.credit ? '; ' + r.credit + ' of them had given courage, so the first ' + r.credit + ' you light again won’t give any. ' : '. ') : '')
        + (r.fight ? 'The fight with ' + tn(r.fight) + ' is called off; it doesn’t count as a loss. ' : '') + (r.toSpawn ? 'You are back where you started. ' : '') + 'Your explored map now keeps only the home island.'), 20000);
    }
    load(s) {
      const p = this.player; this.nameQueue = []; this.naming = null; $('namebox').classList.add('hidden');   // v0.8.28 取名框不跨檔
      if (this.purseAt) this.closePurse();   // v0.8.29 荷包的介面也不跨檔
      Game.tame(s);   // v0.9.35：人身上記的字（地名、匾、成就……）拿掉角括號，匯入的存檔夾帶不了標籤
      this.world.restore(s.world || {}, s.brief && s.brief.day);
      this.ents.restore(s.ents);
      const sp = s.player || {};
      for (const k of ['x', 'y', 'fx', 'fy', 'hp', 'food', 'warm', 'sta', 'staMax', 'san', 'cour', 'bag', 'hold', 'nestHints', 'sel', 'home', 'readSteles', 'places', 'isles', 'isleNews', 'zones', 'zoneNews', 'creatures', 'raftTaken', 'dragon', 'azure', 'bai', 'zhu', 'deathKeep', 'fallCause', 'fight', 'bosses', 'feats', 'inBoss', 'bossOut', 'bossDeclined', 'bossBuff', 'roundPenal', 'bound', 'trialTries', 'gates', 'gateCredit', 'masses', 'massOrder', 'massNames', 'gold', 'hardOnly', 'gongLost', 'trophies', 'dead', 'deadText', 'xuan', 'jing', 'scrolls', 'xuanjia', 'wish', 'redeemed', 'key2', 'gongStele', 'pavilion', 'puppet', 'jingOld', 'jingFor', 'shade9', 'jingCour', 'testKit', 'scaleTaken', 'bed', 'codex', 'finished', 'deaths', 'burn', 'lastDay', 'poisonT', 'poisonPer', 'poisonBy', 'heatT', 'sailing', 'tools', 'tool', 'decayAt', 'worn', 'hitWin', 'totemOff', 'pouches', 'noGhostUntil', 'sanBoostUntil', 'hpMax', 'pillsMade', 'pillsEaten', 'inFog', 'ship', 'swimming', 'swimT', 'swimShips', 'meal', 'sideAt', 'fishLog', 'mealN', 'wuhou', 'visits', 'firsts', 'readRain', 'readNight', 'plaqueDay', 'granDay', 'jiao', 'kun', 'rare', 'regions', 'xiu', 'zhong', 'tut', 'idle', 'awake', 'stillT', 'stillX', 'stillY', 'snowT', 'knock', 'chokeT', 'chokePer', 'chokeBy', 'fearT', 'confuseT', 'snuffT', 'craftLog', 'warned', 'yu', 'cun']) if (sp[k] !== undefined) p[k] = sp[k];   // v0.9.63 使用者定：一次性的提示（warned）也存，讀檔不再說第二次
      if (Array.isArray(p.feats)) for (const f of p.feats) if (f && typeof f.text === 'string') f.text = Game.diffRename(f.text);   // v0.9.67 難度改名：舊戰績裡寫的難度跟著改
      this.fixNums();   // v0.9.35：數值壞了（NaN 存成 null、小數座標、字串）照預設補，不再卡死或一死再死
      { const ok = (v) => typeof v === 'number' && isFinite(v) && v >= 0;   // v0.9.62：窒懼亂吹熄、製作紀錄也存了，照型別收；影子的窒毒（試煉不存檔）與戰事已了的魔王窒不帶進來
        for (const k of ['chokeT', 'chokePer', 'fearT', 'confuseT', 'snuffT']) if (p[k] !== undefined && !ok(p[k])) p[k] = 0;
        if (p.chokeBy && (typeof p.chokeBy !== 'object' || p.chokeBy.shade || (p.chokeBy.big && !p.fight))) { p.chokeT = 0; p.chokePer = 0; p.chokeBy = null; }
        if (p.poisonBy && (typeof p.poisonBy !== 'object' || p.poisonBy.shade)) { p.poisonT = 0; p.poisonPer = 0; p.poisonBy = null; }
        if (!p.craftLog || typeof p.craftLog !== 'object' || Array.isArray(p.craftLog)) p.craftLog = {};
        if (!p.warned || typeof p.warned !== 'object' || Array.isArray(p.warned)) p.warned = {};
        p.wakeShown = this.wakeK(); if (this.wakeDays() >= WAKE_WARN) (p.warned = p.warned || {}).wake = true; }   // 不寐：讀檔不再跳一次「三日未眠」
      if (p.sailing && !p.ship) p.ship = World.newShip('孤帆');     // 舊存檔在船上：給一條滿命的孤帆
      { const ok = (d) => { if (!d || !d.bed) return; const b = d.bed; if (d.kind && d.kind !== '方舟' || !Array.isArray(b) || b.length !== 2 || !b.every(n => Number.isInteger(n) && n >= 0) || b[0] > 1 || b[1] > 2) delete d.bed; };   // 方舟上的床（v0.9.59）：照南北長二乘三數，不合就拿掉
        ok(p.ship); for (const st of p.hold || []) if (st.ship) { if (st.n !== '方舟') delete st.ship.bed; else ok(st.ship); } }
      if (Object.values(p.bosses || {}).some(b => b.jing === undefined)) { const n = Math.min(3, Object.keys(p.bosses || {}).length); p.jing = sp.jing || []; for (let i = 0; i < n; i++) if (!p.jing[i]) { p.jing[i] = 'got'; p.jingOld = true; } }   // v0.8.8 以前斃的大魔王：那時還沒有玄武，那一卷不算錯過
      p.trial = null; p.trialLockT = 0;   // 試煉不存檔：讀進來影子散了，回玄武那裡再取
      if (!sp.xuanjia) { p.xuanjia = {}; for (const sc of p.scrolls || []) if (RING[sc.id] && !p.xuanjia[sc.id]) p.xuanjia[sc.id] = sc.day || 1; }   // v0.8.34：存檔裡沒有玄甲（舊存檔）就照取過的經補，一隻一層；看存檔不看身上，免得讀別的檔時留著上一局的
      { const s = Math.min(3, Object.keys(p.bosses || {}).length); if (p.jingFor === undefined) { const sc = (p.scrolls || []).filter(x => x.slot === s).pop(); p.jingFor = s < 3 && (p.jing || [])[s] === 'got' ? (sc ? sc.id : Object.keys(JING).find(id => !(p.bosses || {})[id]) || null) : null; } if (p.jingFor && (p.bosses || {})[p.jingFor]) p.jingFor = null; }   // v0.8.10 以前取的經不認哪一隻：那時只有封豨卷
      { const bs = p.bosses || {}, old = sp.jing || p.jing || [], f = p.fight;   // v0.8.21 加成新規：每一隻記有沒有拿經（照舊珠的順序）；這一場沒拿經的那一層掛在戰事上；不再指定先斃哪一隻
        Object.keys(bs).forEach((id, i) => { if (bs[id].jing === undefined) bs[id].jing = old[i] !== 'miss'; });
        if (sp.roundPenal) p.bossBuff = Math.max(0, (p.bossBuff || 0) - 1);
        if (f && f.penal === undefined) { f.jing = p.jingFor === f.id; f.penal = !f.jing; f.wrong = false; }
        p.roundPenal = undefined; p.bound = undefined; p.jing = undefined; if (!sp.trialTries) p.trialTries = {}; }
      if (!sp.gates) p.gates = {}; this.gatesFill();   // v0.8.21 傳送點：舊存檔到過的地方補立
      if (sp.hardOnly === undefined) p.hardOnly = this.diff.key === 'hard' && !(s.diffFrom && s.diffFrom !== 'hard');   // v0.8.22：舊存檔不知道從前換過沒，現在是宗師就算（讀檔前剛換過的看 diffFrom）
      else if (this.diff.key !== 'hard') p.hardOnly = false;
      p.lockT = p.fight ? p.fight.lockT || 0 : 0; p.guardT = p.fight ? p.fight.guardT || 0 : 0; this.ents.list = this.ents.list.filter(e => !this.bossGlyph(e.type));   // 魔王戰接著打：魔王照存著的命與位置回來（bossTick 裡）
      if (p.ship && !p.ship.kind) p.ship = { kind: '孤帆', hp: Math.min(p.ship.hp, G.SHIPS['孤帆'].hp), skulls: p.ship.skull && p.ship.ward > this.world.time ? [[p.ship.skull, p.ship.ward]] : [], repairs: 0 };   // v0.4 的船
      // v0.7 擴島：存檔時在海上（船上或落水）、那裡現在長成了陸地——落水的就算上了岸，船上的挪到最近的海；新陸地上的魚散了
      const W = this.world, wet = (x, y) => { const t = W.get(x, y); return DB[t].kind === 'water' && t !== '舟'; };
      if (p.swimming && !wet(p.x, p.y)) { p.swimming = false; p.swimT = 0; }
      if (!sp.hold) p.hold = []; if (!sp.nestHints) p.nestHints = {}; p.holdSel = -1;   // v0.8.19 前的存檔沒有船艙、沒聽過哪處巢穴（不沿用讀檔前的）
      if (p.sailing) { const s0 = this.shipNow(); if (s0) { const [W, H] = World.shipDims(s0.kind, s0.dir); s0.x0 = Math.min(Math.max(s0.x0, p.x - W + 1), p.x); s0.y0 = Math.min(Math.max(s0.y0, p.y - H + 1), p.y); } }   // v0.8.17 前在船上：照錨點補上船身位置；v0.8.21 船改回一乘二、二乘三：身下的船縮在原本的船身裡、蓋住人那格
      if (!s.shipFix) {   // v0.8.19 修船改了規矩（孤帆最多四次、方舟三次）：舊存檔的船「修過幾次」歸零，照新規矩重算
        const zero = (d) => { if (d) d.repairs = 0; }; zero(p.ship); for (const st of p.hold || []) zero(st.ship); for (const rec of this.world.ships.values()) zero(rec);
        for (const l of [...this.world.chests.values(), ...this.world.bags.values()]) for (const it of l) if (it && it.ship) zero(it.ship);
      }
      if (p.sailing && p.ship && !this.shipCells().every(([x, y]) => wet(x, y))) {
        const s = p.ship, fits = (x, y) => W.shipFits(s.kind, x, y, wet, s.dir), ox = p.x - s.x0, oy = p.y - s.y0;
        let spot = null; for (let r = 1; r <= 60 && !spot; r++) for (let i = -r; i <= r && !spot; i++) for (const [x, y] of [[s.x0 + i, s.y0 - r], [s.x0 + i, s.y0 + r], [s.x0 - r, s.y0 + i], [s.x0 + r, s.y0 + i]]) if (!spot && fits(x, y)) spot = [x, y];
        if (spot) { s.x0 = spot[0]; s.y0 = spot[1]; p.x = p.rx = spot[0] + ox; p.y = p.ry = spot[1] + oy; W.movedShips = (W.movedShips || 0) + 1; }
      }
      if (p.sailing && p.ship && !this.onDeck(p.x, p.y)) { p.x = p.rx = p.ship.x0; p.y = p.ry = p.ship.y0; }   // 人不在船身裡（不該有）：站回船上
      this.ents.list = this.ents.list.filter(e => !((e.type === '魚' || e.type === '蜃') && DB[W.get(e.x, e.y)].kind !== 'water'));
      if (!sp.isleNews) {         // 舊存檔第一次讀進 v0.7：說一聲島長大了、海上多了許多島
        p.isleNews = true;
        this.toast(tr('島長大了', 'The island grew'), tr('這座島往外長了一圈新地（原本的地一格沒動），四面海上也浮出了' + (G.GEN >= 3 ? '大陸與島（大漠、火山、川原、雪原、青野幾種地域）' : ' ' + G.isles(this.seed).length + ' 座外島：漠島、火島、川島、雪島、青島') + '；紙的四方另有龍淵、洞庭、虎嶺、桑林、丹穴、青丘、玄洲與西北的不周山。膽氣八重造船，就能去看看。' + (W.movedShips ? '你的船停的地方長成了陸地，已挪到最近的海上。' : ''), 'This island has grown a ring of new land (the old land didn’t change by a single tile), and out on the seas around it ' + (G.GEN >= 3 ? 'continents and islands have risen (desert, volcanic, river, snow and green lands)' : G.isles(this.seed).length + ' outer islands have risen: desert, fire, river, snow and green isles') + '. At the four quarters of the paper lie ' + ['龍淵', '洞庭', '虎嶺', '桑林', '丹穴', '青丘', '玄洲'].map(z => tn(z)).join(', ') + ', and ' + tn('不周山') + ' in the northwest. At courage tier 8 you can build a boat and go and see.' + (W.movedShips ? ' Land grew where your boat was moored; it has been moved to the nearest sea.' : '')), 12000);
      } else if (!sp.zoneNews) {  // 舊存檔第一次讀進 v0.8.4：紙的四方種了地界
        this.toast(tr('紙的四方', 'The four quarters of the paper'), tr('四方有了去處：東邊龍淵、洞庭，西邊虎嶺、桑林，南邊丹穴、青丘，北邊玄洲，西北一座不周山。原本的地一格沒動，只在海上多了幾座島。' + (W.movedShips ? '你的船停的地方長成了陸地，已挪到最近的海上。' : ''), 'There are places to go in every direction now: ' + tn('龍淵') + ' and ' + tn('洞庭') + ' to the east, ' + tn('虎嶺') + ' and ' + tn('桑林') + ' to the west, ' + tn('丹穴') + ' and ' + tn('青丘') + ' to the south, ' + tn('玄洲') + ' to the north, and ' + tn('不周山') + ' to the northwest. The old land didn’t change by a single tile; only a few islands were added at sea.' + (W.movedShips ? ' Land grew where your boat was moored; it has been moved to the nearest sea.' : '')), 12000);
      } else if (W.movedShips) this.toast(tr('船挪了位置', 'Your boat was moved'), tr('船停的地方長成了陸地，已挪到最近的海上。', 'Land grew where your boat was moored; it has been moved to the nearest sea.'), 8000);
      if (W.resizedShips || (W.lostShips && W.lostShips.length)) {   // v0.8.18 船改了大小：停著的照新大小重停；附近停不下的收回囊（囊滿擱床邊）
        for (const rec of W.lostShips || []) { const keep = { hp: rec.hp, skulls: rec.skulls || [], repairs: rec.repairs || 0 }; if (this.addItem(rec.kind, 1, { ship: keep })) this.dropSack([{ n: rec.kind, c: 1, ship: keep }]); }
        this.toast(tr('船改了大小', 'Boats changed size'), tr('孤帆是一乘二、方舟是二乘三（v0.8.21 改回來；往東西開就東西長、往南北開就南北長）。停著的船照新的大小重新停好' + (W.lostShips && W.lostShips.length ? '；有 ' + W.lostShips.length + ' 艘附近停不下，收進了船艙（船艙滿了就擱在床邊的小囊）' : '') + '。船放下水、再按 F 就收得回船艙（船身要碰到岸）。', 'A skiff is 1×2 and an ark 2×3 (restored in v0.8.21; sail east–west and the boat lies east–west, north–south and it lies north–south). Moored boats have been re-moored at the new size' + (W.lostShips && W.lostShips.length ? '; ' + EN.pl(W.lostShips.length, 'boat') + ' had no room nearby and went into your hold (or, if the hold was full, into a small bag by your bed)' : '') + '. Once a boat is on the water, press F to take it back into the hold (the hull must touch the shore).'), 10000);
      }
      p.zoneNews = true;
      { const gb = (p.bosses || {})['共工'], newKey = !!gb && this.grantKey(gb.day, gb.diff);   // v0.9.11：v0.9–v0.9.10 斃了共工的，讀進來補給下一章的鑰（記那時的難度）
        const W = this.world, hadStele = !!(p.gongStele && W.get(p.gongStele.x, p.gongStele.y) === '碑'), hadPav = !!(p.pavilion && W.get(p.pavilion.x, p.pavilion.y) === '亭');
        const newStele = !!gb && !!this.placePillarStele() && !hadStele;   // v0.9.13：天柱下的碑，舊存檔也立起來
        const ask = !!gb && !p.redeemed && !!this.placePavilion(true) && (newKey || !hadPav);   // v0.9.10：v0.9–v0.9.9 斃了共工的，那時還願還沒寫成。v0.9.14 自查：只在讀那時的存檔（剛補給鑰）或亭剛立起來時提醒一次，不再每回讀檔都說
        if (ask || newKey) this.toast(tr(ask ? '還願' : KEY2.name, ask ? 'Fulfil the vow' : EN.cap(tn(KEY2.name))), tr(ask ? '共工斃了，紙平了。回你被寫出來的地方，到惜字亭' + (p.wish ? '還願。' : '去——你沒許過願，補許一個，當下就還。') : '', ask ? 'Gonggong is slain and the paper lies flat. Go back to where you were written, to the Pavilion of Cherished Words' + (p.wish ? ', and fulfil your vow.' : ' — you never made a vow; make one there and it is fulfilled on the spot.') : '') + (newKey ? (ask ? '<br>' : '') + this.keyText() : ''), 10000);
        else if (newStele) this.toast(tr('天柱下', 'Beneath the Pillar of Heaven'), tr('不周山天柱折斷的裂口旁，立起了一塊碑「天柱下」：那孩子記下了先生的話。', 'Beside the rift where the pillar of heaven on Buzhou Mountain broke, a stele has risen: “Beneath the Pillar of Heaven”. The child wrote down the teacher’s words.'), 10000); }   // v0.9.11、v0.9.12 的存檔已經有鑰，補立的碑也說一聲（v0.9.14 自查）
      if (p.creatures) { const i = p.creatures.indexOf('鳥'); if (i >= 0) { if (p.creatures.indexOf('雀') >= 0) p.creatures.splice(i, 1); else p.creatures[i] = '雀'; } }   // v0.9.21：鳥改叫雀，見過的照算
      renameItems(p.bag); renameItems(p.tools);   // v0.8.31：神兵在具欄裡，具欄也要改
      for (const l of this.world.chests.values()) renameItems(l); for (const l of this.world.bags.values()) renameItems(l); for (const l of this.world.shelves.values()) renameItems(l);   // 櫃、地上的囊與荷包、柴架（v0.8.31 這一行被併進上一行的註解、沒跑，v0.9.6 自查補回）
      { const shen = (s.ents || []).some(e => e && e.t === '蜃'), chase = Array.isArray(s.chase) ? [...new Set(s.chase.filter(t => typeof t === 'string' && DB[t] && t !== '蜃'))] : [];   // v0.9.63 使用者定：追著你的獸、還沒打完的小魔王，讀檔甩掉也跟蜃一樣罰
        if (!this.test && !this.diff.calm && !(s.player && s.player.dead) && (shen || chase.length)) {   // 逍遙不扣（v0.9.65）   // v0.9.14：死了還沒按重新開始就關掉、再讀進來，死已經罰過，蜃的五重不疊上去
                     // 沒解決的蜃、追兵：讀檔後牠們散了，但膽氣減五重（幾樣一起也只減一回）
          const before = this.level(); this.dropLevels(SEA_PENALTY); const who = tr((shen ? ['海上的蜃'] : []).concat(chase.map(t => '追著你的' + (CHASE_NAME[t] || t))), (shen ? ['the Shen at sea'] : []).concat(chase.map(t => 'the ' + tn(CHASE_NAME[t] || t) + ' chasing you')));
          this.toast(tr(shen && !chase.length ? '蜃沒了結' : '沒了結', shen && !chase.length ? 'The Shen was never settled' : 'Unfinished business'), tr('讀檔時' + who.join('、') + '散了，可你是逃掉的：膽氣第 ' + before + ' 重減到第 ' + this.level() + ' 重。其餘都在。', 'When you loaded, ' + who.join(', ') + ' dispersed, but you got away by fleeing: courage dropped from tier ' + before + ' to tier ' + this.level() + '. Everything else is as it was.'), 10000);
        } }
      // 舊存檔裡已經不存在的東西丟掉，身上的衣甲要對得上格子
      const known = (s) => !!(s && G.item(s.n));
      p.bag = (p.bag || []).filter(known); p.tools = (p.tools || []).filter(known);
      for (const s of p.bag) if (s.store) { s.store = s.store.filter(known); if (!s.store.length) delete s.store; }   // 拆下來的櫃裡的東西也要是還存在的
      if (p.tool >= p.tools.length) p.tool = p.tools.length - 1;
      const worn = {}; for (const k of SLOT_ORDER) { const s = p.worn && p.worn[k]; worn[k] = known(s) && ITEMS[s.n] && ITEMS[s.n].slot === k ? s : null; } p.worn = worn;   // v0.9.62：不是衣甲的（例如手改成木）丟掉，原本讀檔就出錯
      if (!p.hitWin || typeof p.hitWin.n !== 'number') p.hitWin = { start: -99, n: 0 };
      const dt = this.world.timeShift;   // 舊存檔挪到大清早：身上記的時刻也跟著挪，倒數不變（v0.6.2）
      if (dt && p.fight) for (const k of ['at', 'awayAt']) if (p.fight[k] !== undefined) p.fight[k] = U.r4(p.fight[k] + dt);   // 戰事的時限也跟著挪（v0.8.10）
      if (p.fight && (typeof p.fight !== 'object' || !BOSSES[p.fight.id])) p.fight = null;   // v0.9.35 自查：不認得的魔王（新版存的、壞了）的戰事作罷——原本每幀出錯、存檔也存不進去
      if (p.fight && p.fight.away && p.fight.awayAt === undefined) p.fight.awayAt = U.r4(this.world.time);   // v0.8.9 存檔裡掛著的戰事：從讀進來起算在外的時間
      if (p.fight && !p.fight.clock) { p.fight.at = U.r4(this.world.time); p.fight.clock = 1; }   // v0.8.9 存檔的戰事沒有時限：一場的時限也從讀進來起算，不會一讀檔就判負（v0.8.15 自查）
      if (dt) { for (const k of ['noGhostUntil', 'decayAt', 'sanBoostUntil', 'sideAt', 'readRain', 'biteLast']) if (p[k] > 0) p[k] = U.r4(p[k] + dt);   // v0.9.34 自查：配菜的時刻、這場雨讀過沒、上回被咬也跟著挪
        if (p.meal) for (const k of ['until', 'at']) if (p.meal[k] > 0) p.meal[k] = U.r4(p.meal[k] + dt);   // 一頓的增益：換難度不白白多吃或少吃一段
        if (p.yu) for (const k of ['teaUntil', 'lureUntil', 'plumUntil']) if (p.yu[k] > 0) p.yu[k] = U.r4(p.yu[k] + dt);   // 茶、流水、梅花三弄的時效（v0.9.66）
        if (p.ship && p.ship.t > 0) p.ship.t = U.r4(p.ship.t + dt); p.hitWin = { start: -99, n: 0 }; if (p.ship && p.ship.skulls) p.ship.skulls = p.ship.skulls.map(([n, e]) => [n, U.r4(e + dt)]); for (const h of p.hold || []) if (h.ship && h.ship.skulls) h.ship.skulls = h.ship.skulls.map(([n, e]) => [n, U.r4(e + dt)]); }   // 身下這艘船頭的首骨也跟著挪（v0.8.8；停著的船在 world.restore 裡挪）
      for (const s of p.bag) if (s.n === '燈帽' && s.fuel === undefined) { s.fuel = HAT_FUEL; s.c = 1; }   // 舊存檔的燈帽補上蠟燭
      { const a = verNo(s.ver), old = !a || (a[0] < 1 && (a[1] < 9 || (a[1] === 9 && a[2] < 61)));   // v0.9.61：燈帽一根蠟燭 400 → 500 息，v0.9.61 以前存的燈帽剩的蠟燭照樣多兩成五（身上、囊裡、櫃裡）
        this.hatOld = old; if (old) { this.hatUp([p.worn && p.worn['帽']]); this.hatUp(p.bag); for (const list of this.world.chests.values()) this.hatUp(list); for (const list of this.world.bags.values()) this.hatUp(list); } }   // v0.9.62：櫃裡的櫃、拆下帶著的櫃、地上的小囊與荷包也換（原本漏了）；搬家那一包在 afterMove 換
      { const a = verNo(s.ver), old73 = !a || (a[0] < 1 && (a[1] < 9 || (a[1] === 9 && a[2] < 73))), was = GHOST_OLD[this.diff.key], now = this.diff.ghost;   // v0.9.73：魄來的頭一夜提早了，還沒碰過魄的舊存檔說一聲
        if (old73 && !this.test && was && was !== now && this.nightNo() <= was) this.toast(tr('魄來得早了', 'Wraiths come earlier'), tr('這一版起，' + this.diff.name + '第' + CAL.cn(now) + '夜起有魄（原本第' + CAL.cn(was) + '夜）。' + (this.nightNo() >= now ? '今夜就有，備好燈火。' : '還有 ' + (now - this.nightNo()) + ' 夜，備好燈火。'), 'From this version on, wraiths appear on ' + tn(this.diff.name) + ' from night ' + now + ' (it used to be night ' + was + '). ' + (this.nightNo() >= now ? 'They come tonight; get your lamps ready.' : EN.pl(now - this.nightNo(), 'night') + ' to go; get your lamps ready.')), 12000); }
      // v0.8.3：囊裡的船一艘一欄（孤帆兩格、方舟五格），舊存檔疊著的拆開；散放的油脂裝進麻布包（一包八份，舊存檔照份數送包）
      { const ships = []; p.bag = p.bag.filter(s => { if (this.spanOf(s.n) > 1) { for (let i = 0; i < (s.c || 1); i++) ships.push({ n: s.n, c: 1 }); return false; } return true; });
        const loose = p.bag.filter(s => s.n === '油脂').reduce((a, s) => a + s.c, 0); p.bag = p.bag.filter(s => s.n !== '油脂');
        const over = []; p.hold = p.hold || []; p.holdSel = -1;
        for (const sh of ships) { if (p.hold.length < HOLD_MAX) p.hold.push(sh); else over.push(sh); }   // v0.8.19：囊裡的船搬進船艙（最多三艘），多的擱床邊小囊
        let oil = loose; while (oil > 0) { const k = Math.min(OIL_PER_BAG, oil); if (this.bagUsed() < this.slots()) p.bag.push({ n: '麻布包', c: 1, oil: k }); else over.push({ n: '麻布包', c: 1, oil: k }); oil -= k; }
        if (over.length) { const at = this.dropSack(over); this.toast(tr('船艙放不下', 'The hold is full'), tr('船從此放在右下角的船艙，最多帶 ' + HOLD_MAX + ' 艘；多的' + over.map(o => o.n).join('、') + '用小囊包著擱在' + at.where + '。', 'Boats now go in the hold at the bottom right, at most ' + HOLD_MAX + '. The rest (' + over.map(o => tn(o.n)).join(', ') + ') went into a small bag, left ' + at.where + '.'), 10000); }
        if (ships.length) this.toast(tr('船搬進了船艙', 'Boats moved to the hold'), tr('孤帆、方舟不再佔囊，放在右下角的船艙裡（最多 ' + HOLD_MAX + ' 艘）：點一下或按 B 選中，面向開闊的水按 F 放下水。', 'Skiffs and arks no longer take bag slots; they sit in the hold at the bottom right (at most ' + HOLD_MAX + '). Click one or press B to select it, then face open water and press F to launch it.'), 9000);
        if (loose) this.toast(tr('油脂裝進了麻布包', 'Fat packed into hemp bags'), tr('油脂從此要裝在麻布包裡（一包八份）；你原有的 ' + loose + ' 份已經裝好，送你 ' + Math.ceil(loose / OIL_PER_BAG) + ' 個包。', 'Fat must now be kept in hemp fat bags (eight portions to a bag). Your ' + loose + ' portions are packed, and you get ' + EN.pl(Math.ceil(loose / OIL_PER_BAG), 'bag') + ' for free.'), 9000); }
      { const fixBox = (list) => {   // v0.8.8：櫃裡、小囊裡、荷包裡（連櫃裡的櫃）也照 v0.8.3 的規矩：船一艘一欄、散放的油脂裝進麻布包
          if (!list) return; const out = []; let oil = 0;
          for (const it of list) { if (!it) continue; if (it.n === '油脂') { oil += it.c || 0; continue; } if (it.store) fixBox(it.store); if (this.spanOf(it.n) > 1 && (it.c || 1) > 1) { for (let i = 0; i < it.c; i++) out.push({ n: it.n, c: 1 }); continue; } out.push(it); }
          while (oil > 0) { const k = Math.min(OIL_PER_BAG, oil); out.push({ n: '麻布包', c: 1, oil: k }); oil -= k; }
          list.splice(0, list.length, ...out);
        };
        for (const l of this.world.chests.values()) fixBox(l); for (const l of this.world.bags.values()) fixBox(l); for (const it of p.bag) if (it.store) fixBox(it.store); }
      const fr = p.bag.filter(s => s.n === '果');   // 舊存檔按日分堆的果合成一疊，每顆的日數記進 ds
      if (fr.length) { const ds = []; for (const s of fr) ds.push(...this.fruitDays(s)); p.bag = p.bag.filter(s => s.n !== '果'); this.addItem('果', ds.length, { ds }); }
      // v0.8 使用者定：龍不在洞裡了。舊存檔裡跟著的龍（沒求教過青龍的）回東海去，換一片青鱗；囊滿了就用小囊包著擱在最近睡過的床邊
      if (!p.azure && (p.dragon || this.ents.list.some(e => e.type === '龍'))) {
        this.ents.list = this.ents.list.filter(e => e.type !== '龍'); p.dragon = false; p.scaleTaken = true;
        const at = this.stashItem('青鱗', 1);
        this.toast(tr('龍回東海去了', 'The dragon returned to the East Sea', '龍は東海へ帰った'), tr('洞裡的龍不再跟著你。牠回東海去了，留下一片青鱗' + (at ? '：囊滿了，用小囊包著擱在' + at.where + '。' : '，在囊裡。') + '本島往東約三百八十格的深海上，青龍盤著；除蜃得蜃殘體，九塊加海水瓶三、淡水瓶一在鼎裡熬成蜃珠，帶著去求教，魂環的龍魂上就多一顆十字星。', 'The dragon from the cave no longer follows you. It has gone back to the East Sea, leaving an azure scale' + (at ? ': your bag is full, so it’s wrapped in a small bag and left ' + at.where + '. ' : ' in your bag. ') + 'About 380 tiles east of the home island, over deep water, the Azure Dragon lies coiled. Slay Shen for Shen remains; nine of them, with three bottles of seawater and one of fresh water, brew a mirage pearl in a cauldron. Bring it and learn from it, and a cross-star appears on the Dragon Soul of your soul ring.', '洞窟の龍はもうついてこない。東海へ帰り、青い鱗を一枚残していった' + (at ? '。袋がいっぱいなので、小袋に包んで' + at.where + 'に置いてある。' : '。袋の中にある。') + '本島から東へ約三百八十マスの深い海の上に、青龍がとぐろを巻いている。蜃を倒すと蜃の残骸が手に入る。九つと海水の瓶三つ、真水の瓶一つを鼎で煮れば蜃珠になる。それを持って教えを乞えば、魂環の龍魂に十字の星が一つ増える。'), 14000);
      } else if (p.azure && (p.dragon || this.ents.list.some(e => e.type === '龍'))) {   // v0.8.2：小龍不再是跟著走的生靈，化進魂環
        this.ents.list = this.ents.list.filter(e => e.type !== '龍'); p.dragon = false;
        this.toast(tr('小龍入了魂環', 'The little dragon joined the soul ring', '小龍が魂環に入った'), tr('跟著你的小龍化進了右上角的魂環（青龍那三分之一）。牠不再照路、驅魄，青龍教的水性與船回命照舊。', 'The little dragon that followed you has become part of the soul ring at the top right (the Azure Dragon’s third). It no longer lights the way or drives off wraiths; the Azure Dragon’s gifts, the ways of the water and self-mending boats, remain.', 'ついてきた小龍は、右上の魂環（青龍の三分の一）に溶け込んだ。もう道を照らしたり魄を追い払ったりはしないが、青龍に教わった水練と船の自己修復はそのまま。'), 10000);
      }
      p.rx = p.x; p.ry = p.y; p.moveT = 0;
      Object.assign(this.stats, s.stats || {});
      if (G.GEN >= 3) this.nameResume();   // v0.8.28：挑名字挑到一半就關掉的，讀進來再問（v0.8.27 的陸塊紀錄漏了存檔，那時登過的陸地要再登一次）
    }
    brief() { const p = this.player; return { day: this.day(), night: this.nightNo(), isNight: this.isNight(), level: this.level(), deaths: p.deaths, nights: this.stats.nights, redeemed: p.redeemed ? 1 : undefined, key2: p.key2 ? 1 : undefined }; }   // 起始頁的存檔格要顯示的摘要
    static diffRename(t) { return String(t).replace(/\u5165\u9580/g, '初履').replace(/\u8cc7\u6df1/g, '人間').replace(/\u5927\u5e2b/g, '宗師'); }   // v0.9.67 難度改名（使用者定）：入門→初履、資深→人間、大師→宗師（寫成 \u 免得全專案改字時被換掉）
    static carryReal(slot) { try { const raw = localStorage.getItem(CARRY_KEY) || ''; return /:n$/.test(raw) && parseInt(raw.slice(raw.indexOf('@') + 1), 10) === slot; } catch (e) { return false; } }   // 渡海帶走的膽氣寫成「值@格:n」：那一局是正式的（v0.9.14）
    static slotKey(n) { return n === 0 ? LIVE_KEY : n > 1 ? SAVE_KEY + '.' + n : SAVE_KEY; }   // 0 是「繼續遊戲」（v0.9.41）
    static readSave(n) { const st = Game.slotState(n); return (st && st.s) || null; }
    // v0.9.35 自查：一格存檔的狀態——null 是真的空；{ s } 讀得進；{ bad, raw } 有東西卻讀不進（broken 壞了、newer 比這裡新的版本存的、old 太舊的格式）。
    // 原本讀不進的一律當空格，起始頁按一下 Enter 就落筆、把原文刪掉
    static slotState(n) {
      let raw = null; try { raw = localStorage.getItem(Game.slotKey(n === 0 ? 0 : (n || 1))); } catch (e) { return null; }
      if (raw === null || raw === '') return null;
      let s = null; try { s = JSON.parse(raw); } catch (e) { return { bad: 'broken', raw }; }
      if (!plainObj(s)) return { bad: 'broken', raw };
      if ((typeof s.v === 'number' && s.v > SAVE_V) || verNewer(s.ver)) return { bad: 'newer', raw, ver: verNo(s.ver) ? s.ver : '' };
      if (!saveV(s)) return { bad: typeof s.v === 'number' && s.v < 5 ? 'old' : 'broken', raw };
      if (!Game.saveShape(s)) return { bad: 'broken', raw };
      { const pb = Game.paperBad(s); if (pb) return { bad: pb, raw, keep: s }; }   // 讀出來的放在 keep、不放 s：s 是「讀得進、能接著玩」，起始頁看到 s 就當能玩的格   // v0.9.91：舊版的紙、試玩讀到完整版的存檔
      return { s };
    }
    static tame(s) {   // 把存檔裡人身上、摘要、匾額的字串去掉 < >（deadText 在 showDead 跳脫、保留 <br>）；用堆疊走，不怕櫃中櫃巢得很深
      const st = [s.player, s.brief]; if (s.world && Array.isArray(s.world.plq)) st.push(s.world.plq);
      while (st.length) { const o = st.pop(); if (!o || typeof o !== 'object') continue; for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string') { if (k !== 'deadText' && /[<>]/.test(v)) o[k] = v.replace(/[<>]/g, ''); } else if (v && typeof v === 'object') st.push(v); } }
    }
    // v0.9.91 使用者定：正式版換成第五版（2400×2400 的紙），舊存檔一律不能接著玩（標舊版，只能匯出或刪）；試玩存的（帶 demo）讀進來照 movePaper 只擴邊界。
    //   試玩照舊第四版：讀到完整版的存檔（第五版）就不能玩。回 ''、'paper'（舊版的紙）、'full'（試玩讀到完整版的）
    static paperBad(s) { const g = (s && s.world && s.world.gen) || 1; if (SERVER.demo) return g > G.GEN_DEMO ? 'full' : ''; return g < G.GEN_NEW && !s.demo ? 'paper' : ''; }
    static saveShape(s) { return typeof s.seed === 'number' && isFinite(s.seed) && plainObj(s.world) && plainObj(s.player) && (s.brief === undefined || s.brief === null || plainObj(s.brief)); }
    static badLabel(b) { return b === 'paper' ? tr('舊版', 'old', '旧版') : b === 'full' ? tr('完整版', 'full game', '製品版') : tr('讀不出來', 'unreadable', '読めない'); }   // v0.9.91 格子上的小標
    static badBrief(s) { const m = Game.summary(s); return esc(tr('島 ' + m.seed + ' · ' + m.diff + ' · ', 'Island ' + m.seed + ' · ' + m.diff + ' · ', '島 ' + m.seed + ' · ' + m.diff + ' · ') + m.dayText); }   // 讀得出來、只是不能玩的（舊版的紙）照樣寫是哪一局
    static badText(st) { return st.bad === 'newer' ? tr('比這裡新的版本存的' + (st.ver ? '（' + st.ver + '）' : '') + '，這裡讀不了；重新整理頁面換上新版再讀', 'Saved by a newer version' + (st.ver ? ' (' + st.ver + ')' : '') + ', so it can’t be read here; reload the page to get the new version, then load it', 'ここより新しい版で保存されたもの' + (st.ver ? '（' + st.ver + '）' : '') + 'なので、ここでは読めない。ページを再読み込みして新しい版にしてから読もう') : st.bad === 'old' ? tr('太舊的存檔格式，這一版讀不了', 'A save format too old for this version', '古すぎるセーブ形式で、この版では読めない') : st.bad === 'paper' ? tr('舊版的紙存的：v0.9.91 起完整版換成 2400×2400 的紙，這一局不能接著玩，可以匯出留念或刪掉', 'Saved on the old paper: from v0.9.91 the full game uses a 2400×2400 paper, so this game can’t be carried on; you can export it as a keepsake or delete it', '旧版の紙で保存されたもの：v0.9.91 から製品版は 2400×2400 の紙になったので、この一局は続けられない。記念に書き出すか、削除しよう') : st.bad === 'full' ? tr('完整版的存檔（2400×2400 的紙），試玩讀不了；完整版裡照常玩', 'A full-game save (2400×2400 paper); the demo can’t read it, but the full game plays it as usual', '製品版のセーブ（2400×2400 の紙）なので体験版では読めない。製品版ならそのまま遊べる') : tr('存檔壞了，讀不出來', 'The save is broken and can’t be read', 'セーブが壊れていて読めない'); }
    static clearSave(n) { try { localStorage.removeItem(Game.slotKey(n === 0 ? 0 : (n || 1))); } catch (e) { /* ignore */ } }
    static levelOf(cour) { let l = 0; while (l + 1 < CUM.length && cour >= CUM[l + 1]) l++; return l; }
    // 一格存檔的摘要：島號、難度、第幾日（v0.6.10 起卡片不寫第幾夜；night 仍算著）、膽氣第幾重、死過幾次、存檔時刻（v0.4.13 起卡片不再寫睡過幾夜；nights 仍算著給見聞錄）。舊存檔沒有 brief，就從世界時間與膽氣算
    // 改版前的存檔先抄一份備份（v0.9.20 使用者定：之前就有存檔的，一律抄到最後一個空格、告訴玩家一聲；沒空格就只提醒）。
    // 只在這個瀏覽器第一次打開這一版時做一回：沒寫 ver 的（v0.9.20 以前存的）才抄；測試格的、本來就是備份的不抄。原格不動，照常讀、照常搬家
    static backupOld() {   // 做過了回 null；不然回 { done: [[原格, 備份格]], none: [沒空格的原格], fail: [存不進去的原格] }
      try { if (localStorage.getItem(BACKUP_KEY)) return null; } catch (e) { return null; }
      const r = { done: [], none: [], fail: [] }, taken = new Set();
      for (let n = 1; n <= SAVE_SLOTS; n++) { let v = null; try { v = localStorage.getItem(Game.slotKey(n)); } catch (e) { v = null; } if (v) taken.add(n); }
      for (let n = 1; n <= SAVE_SLOTS; n++) {
        const s = Game.readSave(n); if (!s || s.ver || s.test || s.backup) continue;
        let to = 0; for (let k = SAVE_SLOTS; k >= 1; k--) if (!taken.has(k)) { to = k; break; }
        if (!to) { r.none.push(n); continue; }
        try { s.backup = { from: n, at: Date.now() }; localStorage.setItem(Game.slotKey(to), JSON.stringify(s)); taken.add(to); r.done.push([n, to]); }
        catch (e) { try { localStorage.removeItem(Game.slotKey(to)); } catch (e2) { /* ignore */ } r.fail.push(n); }
      }
      try { localStorage.setItem(BACKUP_KEY, GAME_VER); } catch (e) { /* ignore */ }
      return r;
    }
    static backupText(r) {   // 起始頁說一聲
      if (!r || !(r.done.length || r.none.length || r.fail.length)) return '';
      const nm = (n) => tr('第' + SLOT_NAMES[n] + '格', 'slot ' + n, 'スロット' + n), t = [], and = (a) => a.join(tr('、', ', ', '、'));
      if (r.done.length) t.push(tr('這一版改了不少，舊存檔讀進來會照新版搬家（紙縮小了等）。保險起見，先把原樣各抄了一份備份：' + and(r.done.map(([a, b]) => nm(a) + ' → ' + nm(b))) + '。原來那格照常玩；萬一搬壞了，備份還在。備份那格按「讀這格」也會照新版搬家，要一直留著原樣，就按它的「匯出」存成檔案。',
        'This version changes a lot, and old saves are moved over to it as they load (the paper has shrunk, among other things). To be safe, each was first copied as it was: ' + and(r.done.map(([a, b]) => nm(a) + ' → ' + nm(b))) + '. The original slot plays as usual; if the move goes wrong, the backup is still there. Loading the backup also moves it over, so to keep it untouched, press its “Export” and save it as a file. ', 'この版は大きく変わったので、古いセーブは読み込むときに新しい版へ引っ越す（紙が小さくなったなど）。念のため、まず元のままの写しを取っておいた：' + and(r.done.map(([a, b]) => nm(a) + ' → ' + nm(b))) + '。元のスロットはそのまま遊べる。万一引っ越しで壊れても、バックアップが残っている。バックアップのスロットも「ロード」すると新しい版へ引っ越すので、元のまま残したいなら「書き出す」でファイルに保存しよう。'));
      if (r.none.length) t.push(tr((r.none.length >= SAVE_SLOTS ? '八格都滿了，舊存檔沒有空格可以抄備份' : '沒有空格了，' + and(r.none.map(nm)) + '沒能抄備份') + '：要備份就先刪一格用不到的，或按那一格的「匯出」存成檔案。',
        (r.none.length >= SAVE_SLOTS ? 'All eight slots are full, so there was no room to back up the old saves' : 'No empty slot was left, so ' + and(r.none.map(nm)) + ' could not be backed up') + ': to back up, delete a slot you don’t need, or press that slot’s “Export” and save it as a file. ', (r.none.length >= SAVE_SLOTS ? '八つのスロットがすべて埋まっていて、古いセーブのバックアップを取る空きがなかった' : '空きスロットがなく、' + and(r.none.map(nm)) + 'のバックアップを取れなかった') + '。バックアップするなら、要らないスロットを一つ消すか、そのスロットの「書き出す」でファイルに保存しよう。'));
      if (r.fail.length) t.push(tr(and(r.fail.map(nm)) + '的備份存不進去（這個瀏覽器的空間不夠）：可以按那一格的「匯出」存成檔案。', 'The backup of ' + and(r.fail.map(nm)) + ' could not be stored (this browser is out of space): press that slot’s “Export” and save it as a file. ', and(r.fail.map(nm)) + 'のバックアップを保存できなかった（このブラウザの容量が足りない）。そのスロットの「書き出す」でファイルに保存できる。'));
      return t.join('').trim();
    }
    static demoBeyond(s) {   // 試玩服（v0.9.38）：這份存檔是不是已經過了試玩的範圍——過了第幾夜的天亮、或人不在本島；起始頁只給匯出、刪（完整版照常讀）
      const d = SERVER.demo; if (!d || !s || s.test) return '';
      const m = Game.summary(s), n = (d.nights | 0) || (Object.prototype.hasOwnProperty.call(DIFF, s.diff) ? DIFF[s.diff] : DIFF.normal).ghost, p = s.player || {};   // v0.9.73：照那一局的難度
      if ((typeof m.night === 'number' && m.night > n) || (typeof m.day === 'number' && m.day > n && !m.isNight)) return tr('過了試玩的第' + CAL.cn(n) + '夜', 'past night ' + n + ', where the demo ends', n + '夜目を過ぎて体験版の範囲外');
      if (p.sailing || p.swimming || (typeof p.x === 'number' && typeof p.y === 'number' && Math.max(Math.abs(p.x), Math.abs(p.y)) > G.HOME_BOX)) return tr('人不在本島', 'away from the home island', '本島の外にいる');
      return '';
    }
    static summary(s) {
      const t = (s.world && s.world.time) || 0, b = s.brief || {}, p = s.player || {}, dl = (s.world && s.world.dayLen) || 300, frac = (t % dl) / dl;
      const day = b.day || Math.floor(t / dl) + 1, dd = Math.floor(t / dl), night = b.night !== undefined ? b.night : (frac >= CAL.dusk(dd) ? day : day - 1), isNight = b.isNight !== undefined ? b.isNight : (frac >= CAL.dusk(dd) || frac < CAL.dawn(dd));
      const level = s.test ? '∞' : b.level !== undefined ? b.level : Game.levelOf(p.cour || 0), when = s.savedAt ? new Date(s.savedAt) : null, pad = (n) => (n < 10 ? '0' : '') + n;
      const fin = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);   // v0.9.35：壞掉的欄位不寫成 NaN、Infinity、物件的名字
      return { seed: fin(s.seed, '?'), diff: tn((Object.prototype.hasOwnProperty.call(DIFF, s.diff) ? DIFF[s.diff] : DIFF.normal).name), day: fin(day, '?'), night, isNight, level: s.test ? '∞' : fin(level, '?'), redeemed: !!(b.redeemed || p.redeemed), key2: !!(b.key2 || p.key2), deaths: fin(b.deaths !== undefined ? b.deaths : p.deaths, 0), nights: b.nights !== undefined ? b.nights : ((s.stats || {}).nights || 0), savedAt: s.savedAt || 0,
        dayText: tr('第 ' + fin(day, '?') + ' 日', 'Day ' + fin(day, '?'), fin(day, '?') + '日目'),   // v0.6.10 使用者定：存檔格只寫第幾日，不寫第幾夜
        whenText: when && isFinite(when.getTime()) ? pad(when.getMonth() + 1) + '/' + pad(when.getDate()) + ' ' + pad(when.getHours()) + ':' + pad(when.getMinutes()) : '' };
    }
  }

  // ---------- 匯出／匯入存檔（v0.9.3 使用者定）----------
  // 測試的人把存檔匯出成檔案傳回來，開發的人讀進來就照原樣重現問題。檔案是 JSON：{ kind, game, server, slot, exportedAt, save }，save 就是 localStorage 裡那一格的內容。
  // 存成檔案：在 claude.ai 的 Artifact 裡用 downloads 能力（會先問玩家要不要存）；桌面版與一般瀏覽器用下載連結；都不行就給一段文字讓玩家自己複製。
  // 讀進來：選檔案或貼上文字，寫進起始頁選著的那一格；那格有存檔要按兩次。測試格的存檔只讀得進測試格（照「測試格不抄到正式格」）
  const XFER_KIND = 'xieyi-save';
  // 生存之道的檢索與目錄（v0.9.8 使用者要的）：目錄照三大段與每一條開頭的粗體字列出，點了捲過去、閃一下；
  //   檢索框打字就只留下含那些字的條目（空白隔開的幾個詞都要有），簡繁都找得到；找到的字用 CSS 的標示（::highlight）畫底色，不動文字節點（免得跟簡繁轉換打架）
  const Help = {
    items: [], secs: [],
    norm(t) { t = String(t || '').toLowerCase(); return window.I18N && I18N.toHans ? I18N.toHans(t) : t; },   // 比對時都轉成簡體：簡繁怎麼打都找得到
    init() {
      const box = $('help'), toc = $('help-toc'), L = window.EN && EN.on ? 'e' : '', cols = box.querySelector(L ? '.cols.en-only' : '.cols.zh-only') || box.querySelector('.cols'); if (!cols || !toc) return;   // v0.9.85：生存之道中英各一份，照語言換
      let n = 0; this.items = []; this.secs = [];
      for (const h of cols.querySelectorAll('h3')) {
        const sec = { h, id: 'help-' + L + 's' + this.secs.length, items: [] }; h.id = sec.id; this.secs.push(sec);
        for (let el = h.nextElementSibling; el && el.tagName !== 'H3'; el = el.nextElementSibling) {
          for (const it of el.tagName === 'UL' ? el.children : [el]) {
            if (it.tagName !== 'P' && it.tagName !== 'LI') continue;
            const b = it.firstElementChild && it.firstElementChild.tagName === 'B' && it.firstChild === it.firstElementChild ? it.firstElementChild : null;
            const rec = { el: it, sec, id: 'help-' + L + 'i' + (n++), title: b ? b.textContent : '' }; it.id = rec.id; sec.items.push(rec); this.items.push(rec);
          }
        }
      }
      toc.innerHTML = '<summary>' + tr('目錄', 'Contents', '目次') + '</summary>' + this.secs.map(sec => '<div class="tocsec"><a href="#' + sec.id + '" data-go="' + sec.id + '" class="toch">' + sec.h.textContent + '</a> '
        + sec.items.filter(r => r.title).map(r => '<a href="#' + r.id + '" data-go="' + r.id + '">' + r.title + '</a>').join(' ') + '</div>').join('');   // v0.9.85：連結之間留空白，英文才換得了行
      const q = $('help-q'); if (q.value) { q.value = ''; } this.find('');
      if (this.bound) return; this.bound = true;   // 底下的監聽只掛一次（換語言時 init 會再跑）
      if (window.EN) EN.onChange(() => this.init());
      toc.addEventListener('click', (ev) => { const a = ev.target.closest('a[data-go]'); if (!a) return; ev.preventDefault(); this.go(a.dataset.go); });
      q.addEventListener('input', () => this.find(q.value));
      q.addEventListener('keydown', (ev) => {   // 打字歸檢索框，不讓遊戲的按鍵（H、M、Enter 開局……）接到
        ev.stopPropagation();
        if (ev.isComposing || ev.keyCode === 229) return;   // 注音、拼音還在選字：Enter 是確定選字、Esc 是取消選字，不是跳過去或清空（v0.9.9 自查）
        if (ev.key === 'Escape') { ev.preventDefault(); if (q.value) { q.value = ''; this.find(''); } else { q.blur(); box.classList.add('hidden'); } }
        else if (ev.key === 'Enter') { ev.preventDefault(); const r = this.items.find(x => !x.el.classList.contains('nohit')); if (r && q.value.trim()) this.go(r.id); }
      });
      window.addEventListener('keydown', (ev) => { if (ev.key === '/' && !box.classList.contains('hidden') && document.activeElement !== q) { ev.preventDefault(); ev.stopImmediatePropagation(); q.focus(); q.select(); } }, true);   // 開著生存之道按 / 跳到檢索框
    },
    go(id) {
      const el = document.getElementById(id); if (!el) return;
      if (el.classList.contains('nohit')) { $('help-q').value = ''; this.find(''); }
      el.scrollIntoView({ block: 'start' });   // scroll-margin-top 留出檢索框的高度
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    },
    find(text) {
      const terms = String(text || '').trim().split(/\s+/).filter(Boolean), keys = terms.map(t => this.norm(t)); let hits = 0;
      for (const r of this.items) { const t = this.norm(r.el.textContent), ok = keys.every(k => t.indexOf(k) >= 0); r.el.classList.toggle('nohit', !ok); if (ok) hits++; }
      for (const sec of this.secs) { const any = sec.items.some(r => !r.el.classList.contains('nohit')); sec.h.classList.toggle('nohit', !any); }
      for (const a of $('help-toc').querySelectorAll('a[data-go]')) { const el = document.getElementById(a.dataset.go); a.classList.toggle('off', !!el && el.classList.contains('nohit')); }
      $('help').classList.toggle('searching', keys.length > 0);
      $('help-count').textContent = keys.length ? (hits ? tr('找到 ' + hits + ' 條', EN.pl(hits, 'entry', 'entries') + ' found', hits + '件見つかった') : tr('沒找到，換個字試試', 'Nothing found; try another word', '見つからない。別の字で試そう')) : tr('共 ' + this.items.length + ' 條', EN.pl(this.items.length, 'entry', 'entries'), '全 ' + this.items.length + ' 件');
      this.mark(keys);
      return hits;
    },
    mark(keys) {         // 標出找到的字：CSS Custom Highlight（瀏覽器不支援就只篩條目、不畫底色）
      if (!window.CSS || !CSS.highlights || typeof Highlight === 'undefined') return;
      CSS.highlights.delete('help-hit'); if (!keys.length) return;
      const ranges = [];
      for (const r of this.items) {
        if (r.el.classList.contains('nohit')) continue;
        const walker = document.createTreeWalker(r.el, NodeFilter.SHOW_TEXT); let node;
        while ((node = walker.nextNode())) {
          const v = node.nodeValue, low = this.norm(v); if (low.length !== v.length) continue;   // 轉了字數會變的（極少）就不畫
          for (const k of keys) { let i = 0; while ((i = low.indexOf(k, i)) >= 0) { const rg = new Range(); rg.setStart(node, i); rg.setEnd(node, i + k.length); ranges.push(rg); i += k.length; } }
        }
      }
      if (ranges.length) CSS.highlights.set('help-hit', new Highlight(...ranges));
    },
  };

  // ---------- 吐槽（v0.9.19 使用者定：起始頁與遊戲裡各一個小鈕，點開就是吐槽的地方）----------
  // 在 claude.ai 的 Artifact 裡經 comments 能力（只開留言框，不代寫、不讀別人的）把話留在這個 Artifact 上，開發的人看得到；
  // 開不了留言框（桌面版、沒有留言權限）就複製或存成文字檔再傳過去。三個問題照〈DAILY〉八之 15：最花時間、最無聊、最想多一點
  const SAY_TEMPLATE = '一、最花時間做的是什麼：\n\n二、最無聊的是什麼：\n\n三、最想多一點的是什麼：\n\n其他（哪裡卡住、哪裡好玩）：\n';
  const SAY_TEMPLATE_EN = '1. What took up most of your time:\n\n2. What was the most boring:\n\n3. What do you most want more of:\n\nAnything else (where you got stuck, what was fun):\n';   // v0.9.81 英文介面
  const SAY_TEMPLATE_JA = '一、いちばん時間をかけたこと：\n\n二、いちばん退屈だったこと：\n\n三、いちばん増えてほしいもの：\n\nそのほか（詰まったところ、面白かったところ）：\n';   // v0.9.93 日文介面
  // 回饋信箱（Cloudflare Email Routing 轉到開發的人）：hello@ 公開給玩家，admin@ 留給帳號用、不寫進遊戲。
  // v0.9.39 是 gambitaura.com；v0.9.40 使用者買了 stejoy.com（跟 exe 的公司名 SteJoy 對得上），改用它
  const SAY_MAIL = 'hello@stejoy.com';
  const Say = {
    ctx() { const g = window.XIEYI && window.XIEYI.game; return tr('（', '(', '（') + [tn(SERVER.name), GAME_VER, g && g.player ? tr('島 #' + g.seed + '、第 ' + g.day() + ' 日、' + g.diff.name, 'island #' + g.seed + ', day ' + g.day() + ', ' + tn(g.diff.name), '島 #' + g.seed + '、' + g.day() + '日目、' + tn(g.diff.name)) : tr('起始頁', 'start page', 'タイトル画面')].filter(Boolean).join(tr('・', ' · ', '・')) + tr('）', ')', '）'); },
    async open(anchorId) {
      Xfer.show(tr('吐槽', 'Feedback', 'ご意見'), tr('哪裡好玩、哪裡無聊、哪裡卡住，都可以說。照下面三個問題寫幾句就好，不想答的空著。', 'What is fun, what is dull, where you got stuck: say anything. A few lines on the three questions below is plenty; leave out any you like.', '面白いところ、退屈なところ、詰まったところ、なんでもどうぞ。下の三つの問いに数行ずつ書けば十分。答えたくないものは空けておいてかまわない。'),
        tr('寫好了按「寫信」，會打開你的郵件程式、寄到 ' + SAY_MAIL + '；在 claude.ai 上也可以按「留言」貼上送出。都用不了的話，按「複製」或「存成檔案」，寄到 ' + SAY_MAIL + '。', 'When you are done, press “Email” to open your mail app addressed to ' + SAY_MAIL + '; on claude.ai you can also press “Comment” and paste it in. If neither works, press “Copy” or “Save as file” and send it to ' + SAY_MAIL + '.', '書けたら「メール」を押すと、メールアプリが ' + SAY_MAIL + ' 宛てで開く。claude.ai なら「コメント」で貼り付けて送ることもできる。どちらも使えなければ「コピー」か「ファイルに保存」して ' + SAY_MAIL + ' へ送ってほしい。'));
      const tpl = tr(SAY_TEMPLATE, SAY_TEMPLATE_EN, SAY_TEMPLATE_JA), a = Xfer.area(tpl, false); a.focus(); a.setSelectionRange(tpl.indexOf('\n') , tpl.indexOf('\n'));
      const text = () => a.value.trim() + '\n' + this.ctx();
      const copy = () => { a.value = text(); Xfer.copy(); };
      const btns = $('xfer-btns'), say = Xfer.btn(tr('留言', 'Comment', 'コメント'), async (b) => {
        if (!this.cm) return; copy();
        try { const r = await this.cm.openComposer({ element: $(anchorId) || $('btn-say') }); Xfer.note(r && r.opened ? tr('留言框開了：在裡面貼上（Ctrl+V）再送出。', 'The comment box is open: paste (Ctrl+V) and send.', 'コメント欄が開いた：中に貼り付け（Ctrl+V）て送信しよう。') : tr('留言框沒打開（也許已經有一個開著）；文字已經複製了。', 'The comment box did not open (maybe one is already open); the text has been copied.', 'コメント欄が開かなかった（もう一つ開いているのかも）。文章はコピーしてある。')); }
        catch (e) { this.cm = null; b.remove(); Xfer.note(tr('這裡留不了言；文字已經複製了，貼給開發的人，或按「存成檔案」。', 'You can’t comment here; the text has been copied — paste it to the developer, or press “Save as file”.', 'ここではコメントできない。文章はコピーしてあるので開発者に貼り付けて送るか、「ファイルに保存」を押そう。')); }
      });
      say.classList.add('hidden');
      Xfer.btn(tr('寫信', 'Email', 'メール'), () => { a.value = text(); this.mail(a.value); });
      Xfer.btn(tr('複製', 'Copy', 'コピー'), () => copy(), true);
      Xfer.btn(tr('存成檔案', 'Save as file', 'ファイルに保存'), async () => { const d = new Date(), name = tr('墨畫蒼生-吐槽-', 'InkWild-feedback-', 'InkWild-feedback-') + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '.txt';
        const r = await Xfer.saveFile(name, text(), 'text/plain'); Xfer.note(r === 'saved' || r === 'link' ? tr('存好了：' + name + '，傳給開發的人就行。', 'Saved: ' + name + '. Just send it to the developer.', '保存した：' + name + '。開発者に送ればいい。') : r === 'declined' ? tr('沒存。', 'Not saved.', '保存しなかった。') : tr('這裡存不了檔案，按「複製」貼給開發的人。', 'Files can’t be saved here; press “Copy” and paste it to the developer.', 'ここではファイルを保存できない。「コピー」を押して開発者に貼り付けよう。')); }, true);
      Xfer.btn(tr('關上', 'Close', '閉じる'), () => Xfer.close(), true);
      if (this.cm === undefined) { const c = window.claude; this.cm = null; if (c && typeof c.use === 'function') { try { this.cm = await c.use('comments'); } catch (e) { this.cm = null; } } }
      if (this.cm && btns.contains(say)) say.classList.remove('hidden');
    },
    mailUrl(body) {   // mailto 的網址：主旨帶版號；內文太長郵件程式會截掉，留一千八百字
      const b = String(body || '').slice(0, 1800);
      return 'mailto:' + SAY_MAIL + '?subject=' + encodeURIComponent(tr('墨畫蒼生 吐槽（' + GAME_VER + '）', 'InkWild feedback (' + GAME_VER + ')', '墨畫蒼生 ご意見（' + GAME_VER + '）')) + '&body=' + encodeURIComponent(b);
    },
    mail(body) {   // 桌面版由殼交給系統的郵件程式；瀏覽器照 mailto 開；claude.ai 的框裡可能開不了，所以一併複製、寫出信箱
      Xfer.copy();
      try { const l = document.createElement('a'); l.href = this.mailUrl(body); l.rel = 'noopener'; document.body.appendChild(l); l.click(); l.remove(); } catch (e) { /* 開不了就靠下面那句 */ }
      Xfer.note(tr('文字已經複製了。郵件程式沒有跳出來的話，自己寄到 ' + SAY_MAIL + '，貼上就行。', 'The text has been copied. If your mail app didn’t open, send it to ' + SAY_MAIL + ' yourself and paste it in.', '文章はコピーしてある。メールアプリが開かなければ、自分で ' + SAY_MAIL + ' 宛てに貼り付けて送ってほしい。'));
    }
  };

  const Xfer = {
    pack(n, obj) {
      let s = null; if (obj) s = JSON.parse(JSON.stringify(obj)); else try { s = JSON.parse(localStorage.getItem(Game.slotKey(n))); } catch (e) { s = null; }
      if (!s || !saveV(s)) return null;
      const m = Game.summary(s);
      return { s, m, name: tr('墨畫蒼生-' + (n === 0 ? '繼續遊戲' : '第' + SLOT_NAMES[n] + '格') + '-島' + m.seed + '-第' + m.day + '日' + (s.test ? '-測試' : ''), 'InkWild-' + (n === 0 ? 'continue' : 'slot' + n) + '-island' + m.seed + '-day' + m.day + (s.test ? '-test' : ''), 'InkWild-' + (n === 0 ? 'continue' : 'slot' + n) + '-island' + m.seed + '-day' + m.day + (s.test ? '-test' : '')) + '.json',
        text: JSON.stringify({ kind: XFER_KIND, game: '墨畫蒼生', server: SERVER.name || '', slot: n, exportedAt: new Date().toISOString(), save: s }) };
    },
    parse(text) {   // 匯出的檔案、或 localStorage 裡那一格的原文，都認
      let o = null; try { o = JSON.parse(String(text || '').trim()); } catch (e) { return { why: tr('看不懂這段文字，不是存檔。', 'This text can’t be understood; it isn’t a save.', 'この文章は読み取れない。セーブではない。') }; }
      const s = o && o.kind === XFER_KIND ? o.save : o;
      if (s && typeof s === 'object' && typeof s.v === 'number' && s.v > SAVE_V) return { why: tr('這份存檔是比這裡新的版本存的（' + (s.ver || '新版') + '），這裡讀不了。請到存它的那一服去讀。', 'This save was made by a newer version (' + (s.ver || 'newer') + ') and can’t be read here. Load it where it was saved.', 'このセーブはここより新しい版で保存されたもの（' + (s.ver || '新しい版') + '）で、ここでは読めない。保存したサーバーで読もう。') };   // v0.9.21
      if (plainObj(s) && verNewer(s.ver)) return { why: tr('這份存檔是比這裡新的版本存的（' + s.ver + '），這裡讀不了。請到存它的那一服去讀。', 'This save was made by a newer version (' + s.ver + ') and can’t be read here. Load it where it was saved.', 'このセーブはここより新しい版で保存されたもの（' + s.ver + '）で、ここでは読めない。保存したサーバーで読もう。') };   // v0.9.35：存檔格式一樣、內容較新的也擋（新版的字、生靈、魔王，這裡不認得）
      if (plainObj(s) && typeof s.v === 'number' && s.v < 5) return { why: tr('這是太舊的存檔格式，這一版讀不了。', 'This save format is too old for this version.', '古すぎるセーブ形式で、この版では読めない。') };
      if (!plainObj(s) || !saveV(s) || !Game.saveShape(s)) return { why: tr('這不是《墨畫蒼生》的存檔。', 'This isn’t an InkWild save.', 'これは《墨畫蒼生》のセーブではない。') };   // v0.9.35：島號要是數字、世界與人要是物件（原本 seed: null、world 是字串都放得進來）
      return { save: s };
    },
    refuse(s, n) {   // 讀不讀得進第 n 格；讀得進回空字串
      { const pb = Game.paperBad(s); if (pb) return Game.badText({ bad: pb }) + tr('。', '.', '。'); }   // v0.9.91：舊版的紙、試玩匯入完整版的存檔
      if (s.test && TEST_SLOTS.indexOf(n) < 0) return TEST_SLOTS.length ? tr('這是測試格的存檔，只讀得進測試格（第' + TEST_SLOTS.map(k => SLOT_NAMES[k]).join('、') + '格）。', 'This is a test-slot save; it only goes into a test slot (slot ' + TEST_SLOTS.join(', ') + ').', 'これはテストスロットのセーブで、テストスロット（スロット' + TEST_SLOTS.join('、') + '）にしか読み込めない。') : tr('這是測試格的存檔，這一服沒有測試格。', 'This is a test-slot save, and this server has no test slots.', 'これはテストスロットのセーブだが、このサーバーにはテストスロットがない。');
      return '';
    },
    async saveFile(name, text, type) {   // 'saved'／'link'（下載連結，看不到結果）／'declined'／'busy'／'none'（這裡存不了檔案）；v0.9.66 寫生：text 也可以是 Blob（圖）
      const blob = text instanceof Blob ? text : new Blob([text], { type: type || 'application/json' }), c = window.claude;
      if (c && typeof c.use === 'function') {   // claude.ai 的 Artifact：框裡不能自己下載，要經 downloads 能力
        let dl = null; try { dl = await c.use('downloads'); } catch (e) { dl = null; }
        if (!dl) return 'none';
        try { await dl.save({ filename: name, data: blob }); return 'saved'; }
        catch (e) { const code = e && e.code; return code === 'declined' ? 'declined' : code === 'rate_limited' ? 'busy' : 'none'; }
      }
      try { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); return 'link'; }
      catch (e) { return 'none'; }
    },
    isOpen() { return !$('xfer').classList.contains('hidden'); },
    show(title, text, help) {
      $('xfer-title').textContent = title; $('xfer-text').textContent = text; $('xfer-help').textContent = help || ''; $('xfer-note').textContent = '';
      $('xfer-btns').innerHTML = ''; const a = $('xfer-area'); a.value = ''; a.classList.add('hidden'); a.readOnly = false; a.placeholder = '';
      $('xfer').classList.remove('hidden');
      if (!this.keyed) { this.keyed = true; window.addEventListener('keydown', (ev) => { if (this.isOpen() && ev.code === 'Escape') { ev.preventDefault(); ev.stopPropagation(); this.close(); } }, true); }
    },
    close() { $('xfer').classList.add('hidden'); clearTimeout(this.armT); },
    note(t) { $('xfer-note').textContent = t; },
    btn(label, fn, ghost) { const b = document.createElement('button'); b.textContent = label; if (ghost) b.className = 'ghost'; b.addEventListener('click', () => fn(b)); $('xfer-btns').appendChild(b); return b; },
    area(text, readOnly, placeholder) { const a = $('xfer-area'); a.classList.remove('hidden'); a.value = text; a.readOnly = !!readOnly; a.placeholder = placeholder || ''; return a; },
    copy() {
      const a = $('xfer-area'); a.focus(); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      const done = () => this.note(tr('已經複製了，貼到記事本存起來，或直接貼給開發的人。', 'Copied. Paste it into a text file to keep, or straight to the developer.', 'コピーした。テキストファイルに貼り付けて保存するか、そのまま開発者に貼り付けよう。')), stuck = () => this.note(tr('自動複製不了：文字已經全選，按 Ctrl+C（Mac 是 ⌘C）複製。', 'Couldn’t copy automatically: the text is selected — press Ctrl+C (⌘C on a Mac).', '自動でコピーできなかった：文章は全選択してあるので、Ctrl+C（Mac は ⌘C）でコピーしよう。'));
      if (ok) { done(); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(a.value).then(done, stuck);
      else stuck();
    },
    openExport(n, obj) {   // obj：直接給存檔內容（v0.9.62，分頁被接手時匯出記憶體裡的局）
      const pk = this.pack(n, obj); if (!pk) return false;
      this.show(tr('匯出存檔 · ' + (n === 0 ? '繼續遊戲' : '第' + SLOT_NAMES[n] + '格'), 'Export save · ' + (n === 0 ? 'Continue' : 'slot ' + n), 'セーブを書き出す · ' + (n === 0 ? '続きから' : 'スロット' + n)), tr('島 #' + pk.m.seed + ' · ' + pk.m.diff + ' · ' + pk.m.dayText + ' · 膽氣第 ' + pk.m.level + ' 重' + (pk.s.test ? ' · 測試格' : '') + '（約 ' + Math.max(1, Math.round(pk.text.length / 1000)) + ' 千字）', 'Island #' + pk.m.seed + ' · ' + pk.m.diff + ' · ' + pk.m.dayText + ' · courage tier ' + pk.m.level + (pk.s.test ? ' · test slot' : '') + ' (about ' + Math.max(1, Math.round(pk.text.length / 1000)) + ' thousand characters)', '島 #' + pk.m.seed + ' · ' + pk.m.diff + ' · ' + pk.m.dayText + ' · 胆力 ' + pk.m.level + ' 段' + (pk.s.test ? ' · テストスロット' : '') + '（約 ' + Math.max(1, Math.round(pk.text.length / 1000)) + ' 千字）'),
        tr('檔案裡只有這一格的遊戲進度。遇到問題時把它傳給開發的人，順便說一下在哪裡、做了什麼，就能照你的存檔重現。', 'The file holds only this slot’s progress. If something goes wrong, send it to the developer with a word about where you were and what you did, and they can reproduce it from your save.', 'ファイルにはこのスロットの進行だけが入っている。不具合があったときは、どこで何をしていたかを一言添えて開発者に送れば、あなたのセーブから再現できる。'));
      this.btn(tr('存成檔案', 'Save as file', 'ファイルに保存'), async (b) => {
        b.disabled = true; this.note(tr('準備檔案……', 'Preparing the file…', 'ファイルを用意しています……')); const r = await this.saveFile(pk.name, pk.text); b.disabled = false;
        if (r === 'saved') this.note(tr('存好了：', 'Saved: ', '保存した：') + pk.name);
        else if (r === 'link') this.note(tr('下載了：' + pk.name + '。找不到檔案的話，改按「複製文字」。', 'Downloaded: ' + pk.name + '. If you can’t find the file, press “Copy text” instead.', 'ダウンロードした：' + pk.name + '。ファイルが見つからなければ「文章をコピー」を押そう。'));
        else if (r === 'declined') this.note(tr('沒有存。要存的話再按一次「存成檔案」。', 'Not saved. Press “Save as file” again to save it.', '保存しなかった。保存するならもう一度「ファイルに保存」を押そう。'));
        else if (r === 'busy') this.note(tr('前一個存檔的視窗還開著，等一下再按。', 'The previous save window is still open; wait a moment and press again.', '前の保存ウィンドウがまだ開いている。少し待ってから押そう。'));
        else { this.area(pk.text, true); this.note(tr('這裡不能直接存成檔案，改用下面這段文字：按「複製文字」，貼到記事本存起來，或直接貼給開發的人。', 'Files can’t be saved directly here, so use the text below: press “Copy text” and paste it into a text file, or straight to the developer.', 'ここでは直接ファイルに保存できないので、下の文章を使おう：「文章をコピー」を押してテキストファイルに貼り付けるか、そのまま開発者に貼り付けよう。')); }
      });
      this.btn(tr('複製文字', 'Copy text', '文章をコピー'), () => { this.area(pk.text, true); this.copy(); }, true);
      this.btn(tr('關閉', 'Close', '閉じる'), () => this.close(), true);
      return true;
    },
    openRaw(n, st) {   // 讀不出來的那一格：原文照原樣匯出（v0.9.35）
      const name = tr('墨畫蒼生-' + (n === 0 ? '繼續遊戲' : '第' + SLOT_NAMES[n] + '格') + '-原文', 'InkWild-' + (n === 0 ? 'continue' : 'slot' + n) + '-raw', 'InkWild-' + (n === 0 ? 'continue' : 'slot' + n) + '-raw') + '.json', where = tr(n === 0 ? '繼續遊戲' : '第' + SLOT_NAMES[n] + '格', n === 0 ? 'Continue' : 'slot ' + n, n === 0 ? '続きから' : 'スロット' + n), kb = Math.max(1, Math.round(st.raw.length / 1024));
      this.show(tr('匯出原文 · ', 'Export raw text · ', '原文を書き出す · ') + where, tr(Game.badText(st) + '（約 ' + kb + ' KB）。', Game.badText(st) + ' (about ' + kb + ' KB).', Game.badText(st) + '（約 ' + kb + ' KB）。'), tr('原文照原樣存下來，傳給開發的人看救不救得回來；新版存的，換上新版就讀得進。', 'Keeps the raw text exactly as it is, so the developer can see whether it can be rescued; a save from a newer version loads fine once you have that version.', '原文をそのまま保存する。救えるかどうか開発者に見てもらおう。新しい版で保存されたものなら、新しい版にすれば読める。'));
      this.btn(tr('存成檔案', 'Save as file', 'ファイルに保存'), async (b) => {
        b.disabled = true; this.note(tr('準備檔案……', 'Preparing the file…', 'ファイルを用意しています……')); const r = await this.saveFile(name, st.raw); b.disabled = false;
        if (r === 'saved' || r === 'link') this.note((r === 'saved' ? tr('存好了：', 'Saved: ', '保存した：') : tr('下載了：', 'Downloaded: ', 'ダウンロードした：')) + name);
        else if (r === 'declined') this.note(tr('沒有存。', 'Not saved.', '保存しなかった。')); else if (r === 'busy') this.note(tr('前一個存檔的視窗還開著，等一下再按。', 'The previous save window is still open; wait a moment and press again.', '前の保存ウィンドウがまだ開いている。少し待ってから押そう。'));
        else { this.area(st.raw, true); this.note(tr('這裡不能直接存成檔案，改用下面這段文字。', 'Files can’t be saved directly here, so use the text below.', 'ここでは直接ファイルに保存できないので、下の文章を使おう。')); }
      });
      this.btn(tr('複製文字', 'Copy text', '文章をコピー'), () => { this.area(st.raw, true); this.copy(); }, true);
      this.btn(tr('關閉', 'Close', '閉じる'), () => this.close(), true);
      return true;
    },
    openImport(n, has, done) {
      this.show(tr('匯入存檔 · 讀進第' + SLOT_NAMES[n] + '格', 'Import save · into slot ' + n, 'セーブを取り込む · スロット' + n + 'へ'), has ? tr('第' + SLOT_NAMES[n] + '格現在有存檔，讀進來會蓋掉它。', 'Slot ' + n + ' has a save now; importing will overwrite it.', 'スロット' + n + 'には今セーブがある。取り込むと上書きされる。') : tr('第' + SLOT_NAMES[n] + '格是空的。', 'Slot ' + n + ' is empty.', 'スロット' + n + 'は空いている。'),
        tr('選一個匯出的存檔檔案，或把存檔的文字貼在上面。要讀進別格，先關掉，在起始頁點那一格，再按「匯入存檔」。', 'Choose an exported save file, or paste the save’s text above. To import into another slot, close this, click that slot, then press “Import save”.', '書き出したセーブのファイルを選ぶか、セーブの文章を上に貼り付けよう。別のスロットに取り込むなら、いったん閉じて、タイトルでそのスロットをクリックしてから「セーブを取り込む」を押そう。'));
      this.area('', false, tr('把存檔的文字貼在這裡', 'Paste the save text here', 'ここにセーブの文章を貼り付ける'));
      const file = $('xfer-file'); file.value = '';
      file.onchange = () => {
        const f = file.files && file.files[0]; if (!f) return;
        const rd = new FileReader();
        rd.onload = () => { $('xfer-area').value = String(rd.result || ''); this.note(tr('讀到檔案「' + f.name + '」，按「讀進第' + SLOT_NAMES[n] + '格」。', 'Read the file “' + f.name + '” — press “Import into slot ' + n + '”.', 'ファイル「' + f.name + '」を読んだ。「スロット' + n + 'へ取り込む」を押そう。')); };
        rd.onerror = () => this.note(tr('這個檔案讀不出來。', 'This file can’t be read.', 'このファイルは読めない。'));
        rd.readAsText(f);
      };
      this.btn(tr('選檔案', 'Choose file', 'ファイルを選ぶ'), () => file.click(), true);
      const goText = tr('讀進第' + SLOT_NAMES[n] + '格', 'Import into slot ' + n, 'スロット' + n + 'へ取り込む'), go = this.btn(goText, (b) => {
        const r = this.parse($('xfer-area').value); if (r.why) { this.note(r.why); return; }
        const bad = this.refuse(r.save, n); if (bad) { this.note(bad); return; }
        if (has && !b.classList.contains('arm')) {
          b.classList.add('arm'); b.textContent = tr('真的蓋掉第' + SLOT_NAMES[n] + '格？', 'Really overwrite slot ' + n + '?', '本当にスロット' + n + 'を上書きする？'); this.note(tr('再按一次才蓋掉。', 'Press again to overwrite.', 'もう一度押すと上書きする。'));
          clearTimeout(this.armT); this.armT = setTimeout(() => { b.classList.remove('arm'); b.textContent = goText; }, 3000); return;
        }
        try { localStorage.setItem(Game.slotKey(n), JSON.stringify(r.save)); }
        catch (e) { this.note(tr('瀏覽器的空間不夠，讀不進來。可以先刪掉用不到的存檔再試。', 'The browser is out of space, so it can’t be imported. Delete saves you don’t need and try again.', 'ブラウザの容量が足りず、取り込めない。要らないセーブを消してからもう一度試そう。')); return; }
        this.close(); done(r.save);
      });
      this.btn(tr('關閉', 'Close', '閉じる'), () => this.close(), true);
      return go;
    },
  };

  // ---------- 啟動畫面 ----------
  function boot() {
    const q = new URLSearchParams(location.search);
    const bk = Game.backupOld();   // v0.9.20：改版前的存檔先抄一份備份
    const saves = [null], bads = [null]; for (let n = 1; n <= SAVE_SLOTS; n++) { const st = Game.slotState(n); saves[n] = (st && st.s) || null; bads[n] = st && st.bad ? st : null; }   // bads：有東西卻讀不進的格（v0.9.35）
    let live = null, liveBad = null; { const st = Game.slotState(0); live = (st && st.s) || null; liveBad = st && st.bad ? st : null; }   // v0.9.41「繼續遊戲」
    let game = null, diff = DIFF[q.get('diff')] ? q.get('diff') : 'normal', slot = 1, armed = null, chosen = false;   // chosen：這一回在「存檔」裡點過格（v0.9.68：沒點過，落筆寫第一個空格）
    {   // 預設選哪一格：網址 ?slot=、上次玩的那格、最近存的那格、第一格
      const qs = parseInt(q.get('slot'), 10); let last = 0, newest = 0; try { last = parseInt(localStorage.getItem(SLOT_KEY), 10); } catch (e) { /* ignore */ }
      for (let n = 1; n <= SAVE_SLOTS; n++) if (saves[n] && (!newest || (saves[n].savedAt || 0) > (saves[newest].savedAt || 0))) newest = n;
      slot = qs >= 1 && qs <= SAVE_SLOTS ? qs : last >= 1 && last <= SAVE_SLOTS ? last : newest || 1;
    }
    // v0.9.77 使用者定（甲）：Steam 版（桌面版，有 XIEYI_DISK）存檔跟著 Steam 雲端走，沒有「匯入存檔」鈕；匯出照舊。
    // 網頁版匯出的 .json 放進 userData/import（desktop/main.js），開遊戲時讀進第一個空格（測試存檔只進測試格），讀進了改名 .done、讀不了的 .bad；
    // 八格滿了就留著，下回有空格再讀。照存檔狀態補記成就一樣會補（跟匯入一樣；存檔本來就是資料夾裡的檔，擋不住）
    const DISK = window.XIEYI_DISK && typeof window.XIEYI_DISK.readAll === 'function' ? window.XIEYI_DISK : null;
    function inboxIn() {
      if (!DISK || typeof DISK.inbox !== 'function') return '';
      let list = null; try { list = DISK.inbox(); } catch (e) { list = null; }
      if (!Array.isArray(list) || !list.length) return '';
      const tag = (f, t) => { try { DISK.inboxDone(f.name, t); } catch (e) { /* ignore */ } }, got = [], skip = [];
      for (const f of list) {
        if (!f || typeof f.name !== 'string') continue;
        const nm = tr('「' + f.name.slice(0, 60) + '」', '“' + f.name.slice(0, 60) + '”: ', '「' + f.name.slice(0, 60) + '」'), r = Xfer.parse(f.text);   // 寫進 textContent，不必跳脫
        if (r.why) { skip.push(nm + r.why); tag(f, 'bad'); continue; }
        let n = 0; for (let k = 1; k <= SAVE_SLOTS && !n; k++) if (!saves[k] && !bads[k] && !Xfer.refuse(r.save, k) && (r.save.test || TEST_SLOTS.indexOf(k) < 0)) n = k;
        if (!n) { const why = Xfer.refuse(r.save, 1) && !TEST_SLOTS.length ? Xfer.refuse(r.save, 1) : ''; if (why) tag(f, 'bad'); skip.push(nm + (why || tr('八格都滿了，刪一格再開遊戲就讀得進來。', 'all eight slots are full; delete one and restart the game to read it in.', '八つのスロットがすべて埋まっている。一つ消してからゲームを起動し直せば読み込まれる。'))); continue; }
        try { localStorage.setItem(Game.slotKey(n), JSON.stringify(r.save)); } catch (e) { skip.push(nm + tr('寫不進存檔，下回開遊戲再試。', 'couldn’t be written; it will be tried again next time.', 'セーブに書き込めなかった。次にゲームを起動したときにもう一度試す。')); continue; }
        saves[n] = r.save; bads[n] = null; tag(f, 'done'); got.push(tr('第' + SLOT_NAMES[n] + '格', 'slot ' + n, 'スロット' + n));
      }
      return [got.length ? tr('從 import 資料夾讀進了' + got.length + '份存檔：' + got.join('、') + '（原檔名加上 .done）。', 'Read ' + EN.pl(got.length, 'save') + ' from the import folder into ' + got.join(', ') + ' (“.done” was added to the file names).', 'import フォルダからセーブを' + got.length + '件読み込んだ：' + got.join('、') + '（元のファイル名に .done を付けた）。') : '', skip.length ? tr('沒讀進來的：' + skip.join('；'), 'Not read: ' + skip.join('; '), '読み込めなかったもの：' + skip.join('；')) : ''].filter(Boolean).join(' ');
    }
    if (DISK) {
      $('btn-import').classList.add('hidden');
      const h = $('inbox-hint'); let dir = ''; try { dir = typeof DISK.inboxDir === 'function' ? String(DISK.inboxDir() || '') : ''; } catch (e) { dir = ''; }
      const inboxText = () => tr('要讀進別處匯出的存檔（網頁版、雲端沒帶過來的另一台電腦）：把那個 .json 檔放進 import 資料夾' + (dir ? '（' + dir + '）' : '') + '，重開遊戲就讀進第一個空格。Steam 版的存檔自己跟著雲端走。', 'To read in a save exported elsewhere (the web version, or another computer the cloud didn’t sync): put that .json file in the import folder' + (dir ? ' (' + dir + ')' : '') + ' and restart the game; it goes into the first empty slot. The Steam version’s saves follow the cloud on their own.', '別の場所で書き出したセーブ（ウェブ版や、クラウドが同期しなかった別のパソコン）を読み込むには、その .json ファイルを import フォルダ' + (dir ? '（' + dir + '）' : '') + 'に入れてゲームを起動し直そう。最初の空きスロットに入る。Steam 版のセーブはクラウドに乗って自動でついてくる。');
      if (h) { ($('inbox-text') || h).textContent = inboxText(); h.classList.remove('hidden'); if (window.EN) EN.onChange(() => { ($('inbox-text') || h).textContent = inboxText(); }); }
      const ob = $('inbox-open');   // v0.9.78：一鍵打開 import 資料夾（殼的 shell.openPath）
      if (ob && typeof DISK.inboxOpen === 'function') {
        ob.classList.remove('hidden');
        ob.addEventListener('click', async () => {
          let r = ''; try { r = await DISK.inboxOpen(); } catch (e) { r = String((e && e.message) || e || tr('不明的原因', 'unknown reason', '原因不明')); }
          say(r ? tr('打不開 import 資料夾（' + String(r).slice(0, 80) + '）。照上面寫的位置自己打開。', 'Couldn’t open the import folder (' + String(r).slice(0, 80) + '). Open it yourself at the location above.', 'import フォルダを開けなかった（' + String(r).slice(0, 80) + '）。上の場所を自分で開こう。') : tr('開了 import 資料夾：把匯出的 .json 檔放進去，重開遊戲就讀進來。', 'Opened the import folder: put the exported .json file in it and restart the game to read it in.', 'import フォルダを開いた：書き出した .json ファイルを入れて、ゲームを起動し直せば読み込まれる。'));
        });
      }
    }
    const DESC = {   // [中文, 英文, 日文]；英文比中文精簡（英文長，720p 要塞得下），細節在生存之道（v0.9.81）
      story: ['一日四百二十息，第十八夜起才有魄；餓、冷、愜意都掉得慢一半，力回得快一半；野獸不先動手，小魔王慢兩成、下手輕一成，魄慢三成、不會越來越快、近身蝕心少四分之一，燈不怕雨雹；死了原地站起，膽氣東西都不掉；不睡不罰；魔王戰不限時，每三千息問一聲，認輸不罰。', 'Days are 420 seconds; wraiths from night 18, slower and gentler; hunger and cold half as fast; beasts never strike first. Fall, and you rise on the spot, losing nothing.', '一日は四百二十秒、魄は十八夜目から、遅く穏やか。空腹と寒さは半分の速さ。獣は先に手を出さない。倒れてもその場で起き上がり、何も失わない。'],
      easy: ['一日四百二十息；餓得慢兩成；第十五夜起有魄、不會越來越快；受傷九成、攻擊加一成；死了膽氣剩七成。', 'Days are 420 seconds; hunger 20% slower; wraiths from night 15, never speeding up; take 90% damage, deal 110%; die, and keep 70% of your courage.', '一日は四百二十秒。空腹は二割遅い。魄は十五夜目から、だんだん速くはならない。受けるダメージ九割、与えるダメージ一割増し。死ぬと胆力は七割残る。'],
      normal: ['一日三百六十息；第十二夜起有魄；死了膽氣剩五成。', 'Days are 360 seconds; wraiths from night 12; die, and keep half your courage.', '一日は三百六十秒。魄は十二夜目から。死ぬと胆力は五割残る。'],
      hard: ['一日三百息；第九夜起有魄，最多十隻、蝕心更狠；受傷加一成、攻擊九成，夜裡狼虎豹蛇一倍半；死了膽氣剩四成。', 'Days are 300 seconds; wraiths from night 9, up to ten and fiercer; take 110% damage, deal 90%; more beasts at night; die, and keep 40% of your courage.', '一日は三百秒。魄は九夜目から、最大十体でより凶暴。受けるダメージ一割増し、与えるダメージ九割。夜は獣が増える。死ぬと胆力は四割残る。'] };   // v0.9.65：加逍遙、寫死了剩幾成   // 「服了？服了！」的暗示 v0.8.23 起另成一行 #diff-hint，選哪個難度都看得到
    function demoNote(k) { if (!SERVER.demo) return; const el = $('demo-note'); if (!el) return; const n = (SERVER.demo.nights | 0) || DIFF[k].ghost;   // 試玩到魄來的頭一夜過完（v0.9.73 照難度）
      el.textContent = tr('試玩：只有本島，玩到魄來的頭一夜過完——' + DIFF[k].name + '是第' + CAL.cn(n) + '夜（' + DIFF_ORDER.map(x => DIFF[x].name + CAL.cn(DIFF[x].ghost)).join('、') + '）。存檔可以匯出，帶到完整版接著玩。', 'Demo: the home island only, until the wraiths’ first night ends (night ' + n + ' on ' + tn(DIFF[k].name) + '). Your save carries on in the full game.', '体験版：本島だけ、魄が来る最初の夜が明けるまで（' + tn(DIFF[k].name) + 'は' + n + '夜目）。セーブは製品版でそのまま続けられる。'); el.classList.remove('hidden'); }
    const pickDiff = (k) => { diff = k; document.querySelectorAll('.diffrow button').forEach(b => b.classList.toggle('on', b.dataset.diff === k)); $('diff-desc').innerHTML = '<b class="dname">' + tn(DIFF[k].name) + '</b>' + tr(DESC[k][0], ' ' + DESC[k][1], ' ' + DESC[k][2]); demoNote(k);   /* v0.9.67 說明前寫上選的是哪一個 */ $('diff-hint').classList.toggle('hard', k === 'hard'); };   // v0.8.23：選宗師時那句暗示亮一點
    document.querySelectorAll('.diffrow button').forEach(b => b.addEventListener('click', () => pickDiff(b.dataset.diff)));
    pickDiff(diff);
    const start = (seed, useSave, fromLive) => {   // fromLive：從「繼續遊戲」接著玩（v0.9.41）
      if (game) return;
      const src = fromLive ? live : useSave ? saves[slot] : null, where = fromLive ? tr('「繼續遊戲」', '“Continue”', '「続きから」') : tr('第' + SLOT_NAMES[slot] + '格', 'Slot ' + slot, 'スロット' + slot);
      if (src && stray(src, fromLive ? (src.home | 0) : slot)) { say(tr(where + '是測試的局，這一服不能接著玩；可以匯出或刪掉。', where + ' is a test game, and this server can’t carry it on; you can export or delete it.', where + 'はテストの一局で、このサーバーでは続けられない。書き出すか削除しよう。')); return; }
      if (src && Game.demoBeyond(src)) { say(tr(where + Game.demoBeyond(src) + '，試玩不能接著玩；可以匯出，帶到完整版。', where + ' is ' + Game.demoBeyond(src) + ', so the demo can’t carry it on; you can export it to the full game.', where + 'は' + Game.demoBeyond(src) + 'ため、体験版では続けられない。書き出して製品版へ持っていける。')); return; }   // v0.9.38
      SFX.init();
      try { game = new Game(seed, src, diff, fromLive ? 0 : slot); }
      catch (err) { console.error('load', err); game = null; say(tr(where + '讀進來出錯了（' + String((err && err.message) || err).slice(0, 80) + '）。可以按' + (fromLive ? '它' : '那一格') + '的「匯出」把存檔傳給開發的人。', 'Something went wrong loading ' + where + ' (' + String((err && err.message) || err).slice(0, 80) + '). You can press its “Export” and send the save to the developer.', where + 'の読み込みで問題が起きた（' + String((err && err.message) || err).slice(0, 80) + '）。' + (fromLive ? 'その' : 'そのスロットの') + '「書き出す」でセーブを開発者に送ってほしい。')); return; }   // v0.9.35：原本按「繼續」沒反應也沒訊息
      if (!src) { game.mark = { n: slot, t: game.played }; game.save(slot); }   // v0.9.41：落筆開的新局，先在選的那一格留一份開頭當存檔點
      game.save();   // 「繼續遊戲」從此是這一局
      try { localStorage.setItem(SLOT_KEY, String(game.home)); } catch (e) { /* ignore */ }
      window.XIEYI = { game, Game, Xfer, Help, Say, get DAY() { return DAY; }, DIFF };
      $('start').classList.add('hidden'); $('savepanel').classList.add('hidden');
      game.paused = false; if (game.player.dead) game.showDead();
      if (!useSave) {   // 開場的兩句只在新開的局說（v0.9.9 自查：從前讀檔接著玩也說，第十五日還在講第幾夜起有魄）
        game.toast(tr('墨畫蒼生', 'InkWild', '墨畫蒼生'), tr('取木、取棉、取石子；砌磚、造床、磨劍。第 ' + game.diff.ghost + ' 夜起有魄，備好火把。按 H 看生存之道。' + (game.demo() ? '試玩只有本島，到第' + CAL.cn(game.demoNights()) + '夜過完。' : ''), 'Gather wood, cotton and pebbles; lay bricks, build a bed, grind a sword. Wraiths come from night ' + game.diff.ghost + ' — have torches ready. Press H for The Way to Survive.' + (game.demo() ? ' The demo is the home island only, until the end of night ' + game.demoNights() + '.' : ''), '木を取り、綿を取り、小石を取る。煉瓦を積み、寝床を作り、剣を研ぐ。' + game.diff.ghost + '夜目から魄が出る。松明を用意しておこう。H で「生存の道」を開ける。' + (game.demo() ? '体験版は本島だけ、' + game.demoNights() + '夜目が明けるまで。' : '')), 7000);
        setTimeout(() => { if (game) game.toast(tr('聽說島上有一座塔', 'They say there is a tower on the island', '島には塔が一つあるという'), tr('從塔上能看見整座本島。黃昏時跟著雀走。', 'From the tower you can see the whole home island. At dusk, follow the sparrows.', '塔に登れば本島がまるごと見える。夕暮れには雀について行こう。'), 8000); }, 5000);
      }
      window.addEventListener('beforeunload', () => game.save());
      document.addEventListener('visibilitychange', () => { if (document.hidden) game.save(); });
    };
    // 八格存檔（v0.8）：每格寫島號、難度、第幾日、膽氣第幾重、死過幾次、存檔時刻。點格子選它；「繼續」讀那格；「落筆」寫進選著的格，格裡有存檔要再按一次才覆蓋；「刪」也要按兩次
    const disarm = () => { if (!armed) return; armed.el.textContent = armed.text; armed.el.classList.remove('arm'); clearTimeout(armed.t); armed = null; };
    const arm = (el, text) => { disarm(); armed = { el, text: el.textContent, t: setTimeout(disarm, 3000) }; el.textContent = text; el.classList.add('arm'); };
    // 選著的那一格要說的話（在「存檔」裡點過格時，落筆旁邊也照這個寫）
    const slotMsg = (n) => bads[n] ? tr('第' + SLOT_NAMES[n] + '格的' + Game.badText(bads[n]) + '。可以匯出原文；落筆會覆蓋它，要按兩次。', 'Slot ' + n + ': ' + Game.badText(bads[n]) + '. You can export the raw text; Begin will overwrite it (press twice).', 'スロット' + n + '：' + Game.badText(bads[n]) + '。原文は書き出せる。「書きはじめる」で上書きするなら二度押す。') : stray(saves[n], n) ? tr('第' + SLOT_NAMES[n] + '格是測試的局，這一服不能接著玩；落筆會覆蓋它。', 'Slot ' + n + ' is a test game, and this server can’t carry it on; Begin will overwrite it.', 'スロット' + n + 'はテストの一局で、このサーバーでは続けられない。「書きはじめる」で上書きされる。') : Game.demoBeyond(saves[n]) ? tr('第' + SLOT_NAMES[n] + '格' + Game.demoBeyond(saves[n]) + '，試玩不能接著玩；可以匯出，帶到完整版。落筆會覆蓋它。', 'Slot ' + n + ' is ' + Game.demoBeyond(saves[n]) + ', so the demo can’t carry it on; you can export it to the full game. Begin will overwrite it.', 'スロット' + n + 'は' + Game.demoBeyond(saves[n]) + 'ため、体験版では続けられない。書き出して製品版へ持っていける。「書きはじめる」で上書きされる。') : saves[n] ? tr('第' + SLOT_NAMES[n] + '格有存檔，落筆會覆蓋它。', 'Slot ' + n + ' has a save; Begin will overwrite it.', 'スロット' + n + 'にはセーブがある。「書きはじめる」で上書きされる。') : tr('落筆寫在第' + SLOT_NAMES[n] + '格。', 'Begin writes to slot ' + n + '.', 'スロット' + n + 'に書きはじめる。');
    // v0.9.68：八格收進「存檔」，看不到格子——沒在裡面點過格，落筆寫第一個空格（測試格不算）；都滿了才照選著的那格（上回玩的），照舊按兩次才覆蓋
    const freeSlot = () => { for (let n = 1; n <= SAVE_SLOTS; n++) if (!saves[n] && !bads[n] && TEST_SLOTS.indexOf(n) < 0) return n; return 0; };
    const target = () => chosen ? slot : (freeSlot() || slot);
    const newHint = () => { const t = target(); $('new-hint').textContent = chosen ? slotMsg(t) : saves[t] || bads[t] ? tr('沒有空格了：落筆會覆蓋第' + SLOT_NAMES[t] + '格，要按兩次；要換一格，打開「存檔」挑。', 'No empty slot left: Begin will overwrite slot ' + t + ' (press twice). To pick another, open “Saves”.', '空きスロットがない：「書きはじめる」でスロット' + t + 'を上書きする（二度押す）。別のスロットにするなら「セーブ」を開いて選ぼう。') : tr('落筆寫在第' + SLOT_NAMES[t] + '格。', 'Begin writes to slot ' + t + '.', 'スロット' + t + 'に書きはじめる。'); };
    const say = (t) => { $('new-hint').textContent = t; $('saves-hint').textContent = t; };   // 落筆旁邊與「存檔」裡都寫
    const pick = (n, user) => { slot = n; if (user) chosen = true; disarm(); document.querySelectorAll('.save-card').forEach(c => c.classList.toggle('on', +c.dataset.slot === n)); $('saves-hint').textContent = slotMsg(n); newHint(); };   // user：玩家自己點的（點了就照它落筆）
    // 測試的局落在不是測試格的格子裡（v0.9.20 上線：正式服拿掉了測試格，第八格舊的測試存檔還在）——讀進來會變成正式的局，囊裡無數個、膽氣九十九重都帶過去，所以不給接著玩，只能匯出或刪
    const stray = (s, n) => !!(s && s.test && TEST_SLOTS.indexOf(n) < 0);
    // v0.9.41「繼續遊戲」：live 有沒有比任何一格的這一局多走了 LIVE_GRACE 息以上（有，讀別格、落筆前要按兩次）
    const liveLost = () => !!live && (stray(live, live.home | 0) || !!Game.demoBeyond(live));
    const liveUnsaved = () => !!live && !liveLost() && !liveSavedIn();
    const liveSavedIn = () => { if (!live) return 0; const lt = playedOf(live); for (let n = 1; n <= SAVE_SLOTS; n++) { const t = saves[n]; if (t && sameGame(t, live) && Math.abs(lt - playedOf(t)) <= LIVE_GRACE) return n; } return 0; };   // v0.9.62：差要算絕對值（讀回較早的存檔點再玩，那一局另一格玩得比較久，原本差是負的就當成已存）   // 照玩了多久比（v0.9.41；原本比 world.time，讀不同日長的檔時會挪）
    const liveWarn = (what, en, ja) => tr('「繼續遊戲」裡' + Game.summary(live).dayText + '的進度還沒存進任何一格，' + what + '會蓋掉它。要留著，先按「繼續遊戲」進去，在暫停面板「存到」一格。', 'The progress in “Continue” (' + Game.summary(live).dayText + ') isn’t in any slot yet, and ' + en + ' will overwrite it. To keep it, go in through “Continue” and use “Save to” in the pause panel.', '「続きから」の' + Game.summary(live).dayText + 'の進行はまだどのスロットにも保存されておらず、' + ja + 'と上書きされる。残すなら、まず「続きから」で入り、一時停止画面の「ここに保存」でスロットに保存しよう。');
    // v0.9.62：起始頁開著時別的分頁可能存過檔；讀格、落筆、刪、按繼續遊戲之前重讀一次，有變就重畫、說一聲，這一下不照舊的快照做
    const sig = (s) => s ? (s.savedAt || 0) + ':' + playedOf(s) + ':' + (s.gid || s.seed) : '';
    const refresh = () => {
      let changed = false;
      for (let n = 0; n <= SAVE_SLOTS; n++) {
        const st = Game.slotState(n), s = (st && st.s) || null, b = st && st.bad ? st : null;
        if (n === 0) { if (sig(s) !== sig(live) || !!b !== !!liveBad) changed = true; live = s; liveBad = b; }
        else { if (sig(s) !== sig(saves[n]) || !!b !== !!bads[n]) changed = true; saves[n] = s; bads[n] = b; }
      }
      if (changed) { renderLive(); renderSaves(); say(tr('存檔剛被別的分頁動過，重讀了一遍；看清楚再按一次。', 'The saves were just changed in another tab and have been read again; check, then press again.', 'セーブがたった今別のタブで変わったので、読み直した。確かめてからもう一度押そう。')); }
      return changed;
    };
    const renderLive = () => {
      const box = $('live'); if (!box) return;
      if (live) {
        const m = Game.summary(live), lost = liveLost(), un = liveUnsaved(), inN = liveSavedIn(), over = Game.demoBeyond(live);
        box.className = 'live-card' + (lost ? ' stray' : '');
        box.innerHTML = '<div class="live-head"><b>' + tr('繼續遊戲', 'Continue', '続きから') + '</b><span class="dim small">' + tr('玩的時候每十息自動存在這裡', 'autosaved every 10 seconds', '十秒ごとに自動保存') + '</span></div><div class="live-body"><b>' + tr('島', 'Island', '島') + ' #' + esc(m.seed) + '</b> · ' + m.diff + ' · ' + esc(m.dayText) + ' · ' + tr('膽氣第 ' + esc(m.level) + ' 重', 'courage tier ' + esc(m.level), '胆力 ' + esc(m.level) + ' 段') + (m.redeemed ? tr(' · 已還願', ' · vow fulfilled', ' · 願ほどき済み') : '') + '<br><span class="dim small">' + (m.whenText ? tr('存於 ', 'saved ', '保存 ') + esc(m.whenText) + ' · ' : '') + (lost ? (over ? tr(over + '，試玩不能接著玩，可以匯出', over + ': the demo can’t carry it on, but you can export it', over + '。体験版では続けられないが、書き出せる') : tr('測試的局，這一服不能接著玩', 'a test game this server can’t carry on', 'テストの一局で、このサーバーでは続けられない')) : un ? tr('<span class="warn">有還沒存進格子的進度</span>（要留存檔點：進去後在暫停面板「存到」一格）', '<span class="warn">progress not yet in any slot</span> (to keep a save point, go in and use “Save to” in the pause panel)', '<span class="warn">まだスロットに保存されていない進行がある</span>（セーブポイントを残すなら、入ってから一時停止画面の「ここに保存」でスロットに保存）') : tr('這一刻也存在第' + SLOT_NAMES[inN] + '格', 'also in slot ' + inN, 'スロット' + inN + 'にも保存済み')) + '</span></div><div class="save-btns"><button class="live-go">' + tr('繼續遊戲', 'Continue', '続きから') + '</button><button class="live-out ghost">' + tr('匯出', 'Export', '書き出す') + '</button></div>';
        const go = box.querySelector('.live-go'); if (lost) { go.disabled = true; go.title = over ? tr(over + '：試玩不能接著玩', over + ': the demo can’t carry it on', over + '：体験版では続けられない') : tr('測試的局不能在這一服接著玩', 'This server can’t carry on a test game', 'テストの一局はこのサーバーでは続けられない'); }
        go.addEventListener('click', () => { disarm(); if (refresh()) return; if (!lost) start(live.seed, true, true); });
        box.querySelector('.live-out').addEventListener('click', () => { disarm(); Xfer.openExport(0); });
      } else if (liveBad) {
        box.className = 'live-card bad'; box.innerHTML = '<div class="live-head"><b>' + tr('繼續遊戲', 'Continue', '続きから') + '</b><span class="testmark">' + Game.badLabel(liveBad.bad) + '</span></div><div class="live-body dim small">' + esc(Game.badText(liveBad)) + tr('。可以匯出原文；讀一格或落筆開新局，就從那一局重新開始自動存。', '. You can export the raw text; load a slot or Begin a new game, and autosave starts again from that game.', '。原文は書き出せる。スロットをロードするか「書きはじめる」で新しい一局を始めれば、その一局からまた自動保存が始まる。') + '</div><div class="save-btns"><button class="live-out ghost">' + tr('匯出原文', 'Export raw', '原文を書き出す') + '</button></div>';
        box.querySelector('.live-out').addEventListener('click', () => { disarm(); Xfer.openRaw(0, liveBad); });
      } else { box.className = 'live-card empty'; box.innerHTML = '<div class="live-head"><b>' + tr('繼續遊戲', 'Continue', '続きから') + '</b></div><div class="live-body dim small">' + tr('還沒有。開局以後每十息自動存在這裡，下回點這裡接著玩。<br>存檔點收在右邊的「存檔」：遊戲裡按 Esc，在「存到」點一格才寫進去。', 'Nothing yet. Once you begin, the game autosaves here every 10 seconds.<br>Save points live under “Saves”: in the game, press Esc, then “Save to”.', 'まだない。始めると十秒ごとにここへ自動保存され、次はここから続けられる。<br>セーブポイントは右の「セーブ」に：ゲーム中に Esc、「ここに保存」でスロットを押す。') + '</div>'; }
    };
    const renderSaves = () => {
      const box = $('saves'); box.innerHTML = '';
      for (let n = 1; n <= SAVE_SLOTS; n++) {
        const s = saves[n], card = document.createElement('div');
        const tst = TEST_SLOTS.indexOf(n) >= 0 && (!s || !!s.test), over = Game.demoBeyond(s), lost = stray(s, n) || !!over; card.className = 'save-card' + (s ? '' : ' empty') + (tst || lost ? ' test' : '') + (lost ? ' stray' : ''); card.dataset.slot = n;
        if (s) {
          const m = Game.summary(s);
          const from = s.backup ? (SLOT_NAMES[s.backup.from] ? s.backup.from : '?') : 0, fromZh = s.backup ? (SLOT_NAMES[s.backup.from] || '？') : '';
          card.innerHTML = '<div class="save-no">' + tr(SLOT_NAMES[n], String(n), String(n)) + '</div><div class="save-body">' + (tst ? '<span class="testmark">' + tr('測試', 'test', 'テスト') + '</span>' : '') + (lost && !over ? '<span class="testmark" title="' + tr('這一服沒有測試格了：測試的局不能在正式格裡接著玩，可以匯出或刪掉', 'This server has no test slots now: a test game can’t be carried on in a regular slot; you can export or delete it', 'このサーバーにはもうテストスロットがない：テストの一局は通常のスロットでは続けられない。書き出すか削除しよう') + '">' + tr('測試 · 不能接著玩', 'test · can’t continue', 'テスト · 続けられない') + '</span>' : '') + (over ? '<span class="testmark" title="' + tr(over + '：試玩不能接著玩，可以匯出，帶到完整版', over + ': the demo can’t carry it on; export it to the full game', over + '：体験版では続けられない。書き出して製品版へ持っていける') + '">' + tr('超出試玩 · 可匯出', 'past the demo · can export', '体験版の範囲外 · 書き出し可') + '</span>' : '') + (s.backup ? '<span class="bakmark" title="' + tr('改版前的原樣，從第' + fromZh + '格抄來的', 'As it was before the update, copied from slot ' + from, '更新前の元のまま。スロット' + from + 'から写したもの') + '">' + tr('備份 · 原第' + fromZh + '格', 'backup · from slot ' + from, 'バックアップ · 元はスロット' + from) + '</span>' : '') + '<b>' + tr('島', 'Island', '島') + ' #' + esc(m.seed) + '</b> · ' + m.diff + '<br>' + esc(m.dayText) + ' · ' + tr('膽氣第 ' + esc(m.level) + ' 重', 'courage tier ' + esc(m.level), '胆力 ' + esc(m.level) + ' 段') + (m.redeemed ? tr(' · 已還願', ' · vow fulfilled', ' · 願ほどき済み') : m.key2 ? tr(' · 得' + KEY2.name, ' · holds ' + tn(KEY2.name), ' · ' + tn(KEY2.name) + 'を得た') : '') + '<br><span class="dim small">' + (m.deaths ? tr('死過 ' + esc(m.deaths) + ' 次 · ', 'died ' + EN.pl(m.deaths, 'time') + ' · ', '死んだ回数 ' + esc(m.deaths) + ' · ') : '') + (m.whenText ? tr('存於 ', 'saved ', '保存 ') + esc(m.whenText) : '') + '</span>' + (live && sameGame(s, live) ? '<br><span class="livemark">' + tr('這一局正在「繼續遊戲」', 'this game is the one in “Continue”', 'この一局は「続きから」に入っている') + '</span>' : '') + '</div><div class="save-btns"><button class="save-go">' + tr('讀這格', 'Load', 'ロード') + '</button><button class="save-out ghost">' + tr('匯出', 'Export', '書き出す') + '</button><button class="save-del ghost">' + tr('刪', 'Delete', '削除') + '</button></div>';
          if (lost) { const b = card.querySelector('.save-go'); b.disabled = true; b.title = over ? tr(over + '：試玩不能接著玩', over + ': the demo can’t carry it on', over + '：体験版では続けられない') : tr('測試的局不能在正式格裡接著玩', 'A test game can’t be carried on in a regular slot', 'テストの一局は通常のスロットでは続けられない'); }
          card.querySelector('.save-go').addEventListener('click', (ev) => { ev.stopPropagation(); const b = ev.currentTarget, again = armed && armed.el === b; if (refresh()) return; if (lost) { pick(n, true); return; } if (liveUnsaved() && !again) { pick(n, true); arm(b, tr('再按一次照樣讀', 'Press again to load anyway', 'もう一度押すとそのままロード')); say(liveWarn('讀第' + SLOT_NAMES[n] + '格', 'loading slot ' + n, 'スロット' + n + 'をロードする')); return; } disarm(); pick(n, true); start(s.seed, true); });   // v0.9.41：「繼續遊戲」裡有沒存進格子的進度，讀別格要按兩次
          card.querySelector('.save-out').addEventListener('click', (ev) => { ev.stopPropagation(); disarm(); pick(n, true); Xfer.openExport(n); });   // v0.9.3
          card.querySelector('.save-del').addEventListener('click', (ev) => { ev.stopPropagation(); const b = ev.currentTarget; if (armed && armed.el === b) { disarm(); if (refresh()) return; Game.clearSave(n); saves[n] = null; renderLive(); renderSaves(); pick(n, true); } else { pick(n, true); arm(b, tr('真的刪？', 'Really delete?', '本当に削除する？')); } });
        } else if (bads[n]) {   // 有東西卻讀不進（v0.9.35）：不當空格，原文匯得出來，刪要按兩次
          card.className = 'save-card bad'; card.innerHTML = '<div class="save-no">' + tr(SLOT_NAMES[n], String(n), String(n)) + '</div><div class="save-body"><span class="testmark">' + Game.badLabel(bads[n].bad) + '</span><b>' + (bads[n].bad === 'newer' ? tr('新版的存檔', 'A newer save', '新しい版のセーブ') : bads[n].bad === 'old' ? tr('舊格式的存檔', 'An old-format save', '古い形式のセーブ') : (bads[n].bad === 'paper' || bads[n].bad === 'full') && bads[n].keep ? Game.badBrief(bads[n].keep) : tr('壞掉的存檔', 'A broken save', '壊れたセーブ')) + '</b><br><span class="dim small">' + esc(Game.badText(bads[n])) + tr('。', '.', '。') + '</span></div><div class="save-btns"><button class="save-out ghost">' + tr('匯出原文', 'Export raw', '原文を書き出す') + '</button><button class="save-del ghost">' + tr('刪', 'Delete', '削除') + '</button></div>';
          card.querySelector('.save-out').addEventListener('click', (ev) => { ev.stopPropagation(); disarm(); pick(n, true); Xfer.openRaw(n, bads[n]); });
          card.querySelector('.save-del').addEventListener('click', (ev) => { ev.stopPropagation(); const b = ev.currentTarget; if (armed && armed.el === b) { disarm(); if (refresh()) return; Game.clearSave(n); bads[n] = null; renderLive(); renderSaves(); pick(n, true); } else { pick(n, true); arm(b, tr('真的刪？', 'Really delete?', '本当に削除する？')); } });
        } else card.innerHTML = '<div class="save-no">' + tr(SLOT_NAMES[n], String(n), String(n)) + '</div><div class="save-body">' + (tst ? tr('<span class="testmark">測試</span><b>測試格</b><br>不會死、膽氣無窮，採到的東西無數個。', '<span class="testmark">test</span><b>Test slot</b><br>No dying, endless courage, and everything you gather is unlimited.', '<span class="testmark">テスト</span><b>テストスロット</b><br>死なない、胆力は無限、採ったものは無数。') : tr('<b>空格</b><br>選這一格，落筆開新島。', '<b>Empty</b><br>Select this slot, then Begin a new island.', '<b>空き</b><br>このスロットを選んで「書きはじめる」と、新しい島が始まる。')) + '</div>';
        card.addEventListener('click', () => pick(n, true));
        box.appendChild(card);
      }
      { const k = saves.filter(Boolean).length, nb = bads.filter(Boolean).length, b = $('btn-saves');   // 「存檔」鈕上寫存了幾格；有讀不出來的格點一個紅點
        const CN = ['', '一', '兩', '三', '四', '五', '六', '七', '八'];
        $('saves-count').textContent = k >= SAVE_SLOTS ? tr('八格都滿', 'all 8 full', '八つとも使用中') : k ? tr('存了' + CN[k] + '格', k + ' of 8 used', k + ' / 8 使用中') : tr('八格都空著', 'all 8 empty', '八つとも空き');
        b.classList.toggle('alert', nb > 0); b.title = tr('八格存檔點：讀一格、挑一格落筆、匯出、匯入、刪' + (nb ? '。有' + CN[nb] + '格讀不出來' : ''), 'Eight save points: load one, pick one to Begin in, export, import, delete' + (nb ? '. ' + EN.pl(nb, 'slot') + ' can’t be read' : ''), '八つのセーブポイント：ロード、書きはじめるスロットを選ぶ、書き出す、取り込む、削除' + (nb ? '。読めないスロットが ' + nb + ' つある' : '')); }
      pick(slot);
    };
    demoNote(diff);   // v0.9.38；v0.9.73 照選的難度寫
    const inboxNote = inboxIn();   // v0.9.77：Steam 版從 import 資料夾讀進匯出的存檔（要在畫格子之前）
    renderLive(); renderSaves();
    const noteText = () => [Game.backupText(bk) && Game.backupText(bk) + tr('（八格都收在右邊的「存檔」裡。）', ' (All eight slots are under “Saves” on the right.)', '（八つのスロットはすべて右の「セーブ」の中にある。）'), inboxNote, window.XIEYI_DISK_FAIL ? tr('存檔資料夾這回沒讀到或沒寫全（可能被防毒、雲端同步鎖住），這一回的存檔先記在本機；下次開遊戲會再對一次，兩邊不同的留存檔時刻較新的那份。', 'The save folder couldn’t be read or fully written this time (antivirus or cloud sync may have it locked), so this session’s saves are kept on this machine for now; next launch they are compared again, and where the two differ the newer save is kept.', '今回はセーブフォルダを読めなかったか、書ききれなかった（ウイルス対策ソフトやクラウド同期がロックしているのかも）。今回のセーブはひとまずこのパソコンに記録しておく。次の起動時にもう一度照らし合わせ、食い違うものは保存時刻が新しいほうを残す。') : ''].filter(Boolean).join(' ');
    { const t = noteText(), el = $('backup-note'); if (t && el) { el.querySelector('span').textContent = t; el.classList.remove('hidden'); el.querySelector('button').addEventListener('click', () => el.classList.add('hidden')); } }   // v0.9.20   // v0.9.62：桌面版存檔資料夾讀不到也說一聲
    const seedInput = $('seed');
    seedInput.value = q.get('seed') || String(Math.floor(Math.random() * 1e6));
    const newGame = (t) => { slot = t; Game.clearSave(t); saves[t] = null; bads[t] = null; let s = parseInt(seedInput.value, 10); if (isNaN(s)) s = Array.from(seedInput.value).reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7); start(s, false); };
    $('btn-new').addEventListener('click', () => { if (game) return; if (refresh()) return; const b = $('btn-new'), t = target(), has = !!(saves[t] || bads[t]), un = liveUnsaved(); if ((has || un) && !(armed && armed.el === b)) { arm(b, has && un ? tr('覆蓋第' + SLOT_NAMES[t] + '格與繼續遊戲？', 'Overwrite slot ' + t + ' and Continue?', 'スロット' + t + 'と「続きから」を上書きする？') : has ? tr('覆蓋第' + SLOT_NAMES[t] + '格？', 'Overwrite slot ' + t + '?', 'スロット' + t + 'を上書きする？') : tr('蓋掉繼續遊戲？', 'Replace Continue?', '「続きから」を上書きする？')); if (un) say(liveWarn('落筆開新島', 'beginning a new island', '新しい島を書きはじめる')); return; } disarm(); newGame(t); });   // v0.9.68：寫在 target()（沒在「存檔」裡點過格就是第一個空格）   // v0.9.41：「繼續遊戲」有沒存進格子的進度，也要按兩次
    window.addEventListener('keydown', (ev) => { if (game || ev.code !== 'Enter' || Xfer.isOpen()) return; ev.preventDefault(); if (savesOpen()) { const go = document.querySelector('.save-card[data-slot="' + slot + '"] .save-go'); if (go && !go.disabled) go.click(); else pick(slot, true); return; }   /* v0.9.68：「存檔」開著時回車讀選著的那一格 */ if (refresh()) return; if (live && !liveLost()) start(live.seed, true, true); else if (saves[slot]) start(saves[slot].seed, true); else if (bads[slot]) pick(slot); else if (!live) $('btn-new').click(); });   // v0.9.62：「繼續遊戲」超出試玩或是測試的局時，回車改讀選著的那一格（原本什麼都不做）；選著的是空格就不動，免得一按就蓋掉它   // v0.9.41：回車先接著「繼續遊戲」；沒有才照舊（選著的格有存檔就讀，空的就落筆；讀不出來的格不動它）   // 回車：選著的格有存檔就繼續，空的就落筆；讀不出來的格不動它（v0.9.35，原本當空格直接落筆）
    // v0.9.68「存檔」：點開才看得到八格；Esc、點外面、「合上」收起來（匯出匯入的視窗開著時 Esc 先關它）
    const savesBox = $('savepanel'), savesOpen = () => !savesBox.classList.contains('hidden');
    const openSaves = () => { if (game) return; disarm(); refresh(); savesBox.classList.remove('hidden'); const t = target(); $('saves-hint').textContent = chosen || t === slot ? slotMsg(slot) : tr((saves[slot] ? '上回玩的是第' + SLOT_NAMES[slot] + '格。' : '') + '落筆寫在第' + SLOT_NAMES[t] + '格（第一個空格）；點一格就改寫在那一格。', (saves[slot] ? 'Last played: slot ' + slot + '. ' : '') + 'Begin writes to slot ' + t + ' (the first empty one); click a slot to write there instead.', (saves[slot] ? '前回遊んだのはスロット' + slot + '。' : '') + 'スロット' + t + '（最初の空き）に書きはじめる。スロットをクリックすればそこに書く。'); };   // 沒點過格：說清楚落筆寫哪一格（不一定是框起來的那格）
    const closeSaves = () => { disarm(); savesBox.classList.add('hidden'); };
    $('btn-saves').addEventListener('click', openSaves); $('saves-close').addEventListener('click', closeSaves);
    savesBox.addEventListener('click', (e) => { if (e.target === savesBox) closeSaves(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && savesOpen() && !Xfer.isOpen()) { closeSaves(); e.stopPropagation(); } }, true);
    if (window.EN) EN.onChange(() => {   // v0.9.81 換語言：起始頁上程式寫的字重畫一次（遊戲開著時由 game.langChanged() 管）
      if (game) { game.langChanged(); return; }
      pickDiff(diff); renderLive(); renderSaves(); newHint(); if (savesOpen()) openSaves();
      const el = $('backup-note'), t = noteText(); if (el && t && !el.classList.contains('hidden')) el.querySelector('span').textContent = t;
    });
    $('btn-help').addEventListener('click', () => $('help').classList.toggle('hidden'));
    $('btn-say').addEventListener('click', () => { if (game) return; Say.open('btn-say'); });   // 吐槽（v0.9.19）
    if (window.ACH) {   // 成就（v0.9.54）：起始頁也翻得到；開遊戲時把本機記著的報給 Steam（桌面版）
      ACH.sync();
      const box = $('achpanel'), shut = () => box.classList.add('hidden');
      $('btn-ach').addEventListener('click', () => { if (game) return; $('ach-body').innerHTML = ACH.html(); box.classList.remove('hidden'); ACH.paint($('ach-body')); });
      $('ach-close').addEventListener('click', shut); box.addEventListener('click', (e) => { if (e.target === box) shut(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.classList.contains('hidden')) { shut(); e.stopPropagation(); } }, true);
    }
    $('btn-import').addEventListener('click', () => { if (game) return; disarm(); if (refresh()) return; const n = slot; Xfer.openImport(n, !!saves[n] || !!bads[n], (s) => { saves[n] = s; bads[n] = null; renderSaves(); pick(n); renderLive(); say(tr('讀進第' + SLOT_NAMES[n] + '格了，按那一格的「讀這格」接著玩。', 'Imported into slot ' + n + '. Press that slot’s “Load” to carry on.', 'スロット' + n + 'に取り込んだ。そのスロットの「ロード」を押せば続けられる。')); }); });   // v0.9.3
    $('help-close').addEventListener('click', () => $('help').classList.add('hidden'));
    let rs = NaN; try { rs = parseInt(localStorage.getItem(RESUME_KEY), 10); localStorage.removeItem(RESUME_KEY); } catch (e) { /* ignore */ }
    if (rs === 0 && live) {   // v0.9.41：遊戲裡換了難度，從「繼續遊戲」接著玩
      const from = live.diffFrom; start(live.seed, true, true);
      if (game && from && Object.prototype.hasOwnProperty.call(DIFF, from)) game.toast(tr('難度換成了' + game.diff.name, 'Difficulty is now ' + tn(game.diff.name), '難易度を' + tn(game.diff.name) + 'に変えた'), tr('從' + DIFF[from].name + '換過來：第幾日、幾時都照舊；一日 ' + game.diff.day + ' 息。', 'Changed from ' + tn(DIFF[from].name) + ': the day and the hour are as they were; a day is now ' + game.diff.day + ' seconds.', tn(DIFF[from].name) + 'から変えた：何日目か、何時かはそのまま。一日は ' + game.diff.day + ' 秒になった。'), 8000);
    } else if (rs >= 1 && rs <= SAVE_SLOTS && saves[rs]) {   // 遊戲裡換了難度：直接接著玩那一格（v0.8.2；比網址上的 autostart 優先，重新載入時網址還在）
      const from = saves[rs].diffFrom; pick(rs); start(saves[rs].seed, true);
      if (game && from && Object.prototype.hasOwnProperty.call(DIFF, from)) game.toast(tr('難度換成了' + game.diff.name, 'Difficulty is now ' + tn(game.diff.name), '難易度を' + tn(game.diff.name) + 'に変えた'), tr('從' + DIFF[from].name + '換過來：第幾日、幾時都照舊；一日 ' + game.diff.day + ' 息。', 'Changed from ' + tn(DIFF[from].name) + ': the day and the hour are as they were; a day is now ' + game.diff.day + ' seconds.', tn(DIFF[from].name) + 'から変えた：何日目か、何時かはそのまま。一日は ' + game.diff.day + ' 秒になった。'), 8000);
    } else if (q.get('autostart')) { Game.clearSave(slot); saves[slot] = null; start(parseInt(q.get('seed') || '42', 10), false); }
  }
  // v0.9.46 起始頁一筆一筆寫出水：最後一步做完就收尾（.inked）：拿掉遮罩、帆不再掛著動畫，停下來的那一格跟原圖逐點相同
  // （套著遮罩、留著動畫時邊緣的反鋸齒會差一點）；減少動態效果時 style.css 直接不套。v0.9.46–v0.9.48 帆最後出來、看帆；
  // v0.9.49 改成先水、再船、最後蜃頭，最後一步是墨鋪滿（.shui-bleed，在 defs 的遮罩裡，從整個字標找）。
  // v0.9.50 照使用者手畫的筆順：蜃身、浪頂、浪身、船底、桅杆、掛帆、蜃頭收筆，每一筆寫完那一塊就齊（.shui-f*）；.shui-bleed 只是收尾的記號，鋪上去看不出變化。
  { const ink = document.querySelector('#title-logo .shui'), bleed = document.querySelector('#title-logo .shui-bleed');
    if (ink && bleed) bleed.addEventListener('animationend', () => ink.classList.add('inked')); }
  Help.init(); Help.find('');   // 生存之道的目錄與檢索（v0.9.8）。v0.9.9 自查：在這裡（載入 game.js 時）建，趕在 i18n.js 把頁面轉成簡體之前——在 boot() 裡建會讀到轉過的字，切回繁體時一半目錄還是簡體
  window.addEventListener('DOMContentLoaded', boot);
})();

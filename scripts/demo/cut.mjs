// 試玩單獨打包時剪掉什麼（v0.9.135，使用者定：試玩裡不能洩漏後面的內容；docs/DAILY.md〈一百六十九〉）
// build.mjs 照這裡的名單：後面的名字換成看不懂的記號（同一個名字處處換成同一個，程式照舊對得上）、講到後面的句子整句拿掉、
// 只屬後面內容的資料表與方法裡的句子全拿掉、註解全拿掉；生存之道只留試玩的條目。打包完再掃一遍，名單上的字一個都不能剩。
// 改第一章的時候：新加了後面的名字、地名、魔王的台詞，記得加進 STRICT 或 LATER_KEYS；新加的方法只屬後面的，加進 BLANK_FNS。

// 嚴格名單（中文）：出現在任何字串裡，就是後面的內容。
//   名字樣子的短字串（八個字以內、沒有標點）把這幾個字換成記號；其餘（句子）整句拿掉。
export const STRICT = [
  // 大魔王、小魔王、神獸與牠們的地方
  '共工', '修蛇', '封豨', '大風', '鑿齒', '九嬰', '猰貐', '窫窳', '相柳', '青龍', '白虎', '朱雀', '玄武', '四象', '神獸',
  '不周', '洞庭', '桑林', '青丘', '龍淵', '虎嶺', '丹穴', '玄洲', '蠱雕', '畢方', '鯤', '鵬', '北冥', '南冥', '鮫', '蜃',
  '大魔王', '小魔王', '魔王', '巢穴', '地界', '戰場', '戰績',
  // 神兵、魂環、取經、還願、地維
  '神兵', '九閽', '燭龍', '曜刃', '青冥', '魂環', '龍魂', '虎魄', '鳳翎', '取經', '經卷', '惜字亭', '還願', '許願', '女媧', '四極', '擎天', '地維', '天柱',
  '山海衣', '方舟', '建木', '扶桑', '若木', '傳送', '黑曜', '虎符', '朱羽', '青鱗', '龍虎榜', '黃榜',
  '遁', '海津',   // v0.9.203 遁門（試玩沒有遁門）
  '傳聞', '遠遊', '三座村', '捎話', '人言為信', '海外另有村子',   // v0.9.204 字民「信」、外面兩座村、遠遊（試玩只有本島與字）
  // 外面的地
  '大漠', '雪原', '青野', '火山', '漠島', '火島', '雪島', '青島', '外島', '大陸', '孤嶼',
  '沙棠', '鄧林', '夸父',   // v0.9.201 大漠的沙棠、鄧林（試玩沒有大漠）
  // 第二章（v0.10.15：「下一章」「紙的背面」這類說法也算）
  '第二章', '紙背', '后土', '土伯', '幽都', '下一章', '紙的背面', '往背面去',
  // 還願、立極的試煉、閒遊（v0.10.15 補）
  '願', '試煉', '閒遊', '立極', '無經', '獸紋', '拿經', '拿著經', '豕影',
  '大豬頭', '大蚯蚓', '大麻雀', '撲棱蛾子',   // v0.9.234 大魔王的外號
  '字民「炙」', '字民「析」', '字民「初」', '有炙的村',   // v0.9.206 字民炙、析、初的介紹與「炙」的成色（試玩只有字；行字的炙、析、初照舊）
];
// 嚴格名單（英文、日文）：英文照整個字比（不分大小寫只在開頭）；日文照子字串
export const STRICT_EN = [
  'Gonggong', 'Xiushe', 'Fengxi', 'Dafeng', 'Zaochi', 'Jiuying', 'Azure Dragon', 'White Tiger', 'Vermilion Bird', 'Black Tortoise', 'Four Symbols',
  'Buzhou', 'Dongting', 'Mulberry Forest', 'Qingqiu', 'Dragon Abyss', 'Tiger Ridge', 'Cinnabar Cave', 'Xuan Isle', 'Gudiao', 'Bifang', 'Kun', 'Peng',
  'Northern Deep', 'Southern Deep', 'jiaoren', 'Shen', 'great demon', 'great demons', 'lesser demon', 'demon king', 'divine weapon', 'divine weapons',
  'Thunder of the Nine Gates', 'Zhulong', 'Azure Void', 'demon', 'demons', 'soul ring', 'Dragon Soul', 'Tiger Spirit', 'Phoenix Plume', 'scripture', 'scriptures',
  'Pavilion of Cherished Words', 'Nüwa', 'Nuwa', 'pillar of heaven', 'Pillar of Heaven', 'cord of the earth', 'Cord of the Earth', 'Mountains and Seas robe',
  'ark', 'arks', 'Jianmu', 'Fusang', 'Ruomu', 'tiger tally', 'azure scale', 'Dragon and Tiger', 'chapter two', 'Chapter Two', 'Houtu', 'Tubo', 'Youdu',
  'next chapter', 'Next chapter', 'back of the paper', 'Earth Cord', 'rift', 'pillar stump',   // v0.9.168 天柱的斷樁
  'vow', 'vows', 'Vow', 'Vows', 'guardian', 'guardians', 'Guardian', 'Guardians', 'Trial unfinished', 'Pillar trial', 'Pillar Scroll', 'a trial', 'the trial', 'The trial', 'your trial', 'soul rings', 'cross-star', 'Demons', 'Demon', 'Scroll won',
  'shatang', 'Deng Grove', 'Kuafu',   // v0.9.201
  'waygate', 'waygates', 'Waygate', 'Waygates', 'sea ford', 'Sea ford', 'Eight Doors',   // v0.9.203 遁門
  'Xin', 'rumour', 'rumours', 'Rumour', 'Rumours',   // v0.9.204 字民「信」與傳聞
  'their scrolls', 'its scroll', 'the scroll', 'a scroll', 'no scroll', 'this scroll', 'swine shadow', 'Weeping pearls',
  'Big Pig-Head', 'Giant Earthworm', 'Big Sparrow', 'Flappy Moth',   // v0.9.234 大魔王的外號
  'Zhi’s village',   // v0.9.206 炙的成色（單寫 Zhi、Xi、Chu 不行：行字的英文名、楚的 Chu 試玩都有）
];
export const STRICT_JA = ['青竜', '白虎', '朱雀', '玄武', '共工', '神兵', '魂環', '蜃', '鯤', '鵬', '方舟', '大魔王', '魔王', '取経', '惜字亭', '地維', '天柱', '女媧', '龍虎榜', '竜虎榜', '次の章', '紙の裏', '願', '試練', '閑遊', '立極', '経巻', '獣紋',
  '神獣', '鑿歯', '燭竜', '竜魂', '竜淵', '黒曜', '黄榜', '戦場', '戦績', '転送', '無経', '経を持', '経を取', '経は取', '経なし', 'うわさ', '旅立', '炙のいる村', '炙のかまど', 'ブタ頭', '大ミミズ', '大スズメ', 'ばたばた蛾'];   // v0.9.204 信の傳聞、遠遊   // 日文新字體寫法跟中文不同的

// 後面的東西的名字（整個字串剛好是它，就換成記號；單字的 齒 雕 畢 豨 龍 只在整個字串時換）
export const LATER_KEYS = ['鮫', '蜃', '龍', '青龍', '齒', '白虎', '豨', '修蛇', '雕', '畢', '大風', '共工', '朱雀', '玄武', '鯤',
  '青鱗', '蜃殘體', '蜃珠', '鑿齒殘體', '虎符', '朱羽', '蠱雕殘體', '畢方羽', '青冥落羽', '燭龍焚溟', '九閽鳴雷', '曜刃', '黑曜石', '鮫綃', '鮫珠', '方舟',
  '桑', '若', '建', '亭', '熔', '曜', '漠島', '火島', '雪島', '青島', '大漠', '火山', '雪原', '青野', '罅', '樁', '黃獸', '豕影', '燐',
  '天柱的斷樁', '天柱の折れ株', '不周風至', '不周風至る',
  '棠', '沙棠',   // v0.9.201 大漠綠洲邊的沙棠
  '津',   // v0.9.203 岸邊的海津（地上的字）
  '信', '言'];   // v0.9.204 字民「信」與偏旁「言」（整串剛好是它才換）   // v0.9.170 審查報告：這幾個是名字樣子的短字串，只換掉「天柱」「不周」會剩下「的斷樁」「風至る」；整串換成記號

// 只屬後面內容的方法（game.js 等）：裡面的中日文句子全拿掉（程式照舊，試玩走不到）
export const BLANK_FNS = [
  'askAzure', 'startTrial', 'trialTick', 'gongDown', 'gongMode', 'jingTalk', 'jingWarn', 'askTiger', 'askBoss', 'brewPearl', 'learnAsk', 'bossDown', 'wishAt',
  'redeemAsk', 'startFight', 'endingText', 'askPhoenix', 'askSea', 'capArks', 'bossBar', 'teaseHtml', 'recapHtml', 'lastBead', 'showEnding', 'closeEnding',
  'harpyRose', 'harpyCry', 'birdRose', 'phoenixShy', 'falseFire', 'jiaoSpot', 'jiaoTick', 'jiaoLeave', 'jiaoHurt', 'shadeDown', 'nestHints', 'xuanTell', 'xuanWay', 'xuanMark', 'crossSea',
  'cunDoorCun', 'placeShou', 'shouBorn', 'talkShou', 'shouWatch',   // v0.9.195 字民「守」：試玩拿不到偏旁寸（DEMO_NOT），他的話都拿掉
  'shuWord',   // v0.9.201 暑（試玩沒有大漠）
  'ziYan', 'placeXin', 'xinSpot', 'xinBorn', 'talkXin', 'xinDay', 'xinSay', 'xinHouse', 'rumorTargets', 'massPoint', 'rumorName', 'xinRumor', 'rumorCheck', 'cunTravel', 'ziTravel', 'cunSetup', 'cunStock',   // v0.9.204 信、傳聞、遠遊、外面兩座村（試玩只有本島與字）
  'folkAct', 'folkHome', 'folkBorn', 'folkFor', 'zhiQ', 'xiWood', 'chuNeed', 'talkAct', 'folkActHint',   // v0.9.206 字民炙、析、初（試玩只有字）
];
// 整張表的字一個不留（連單字、清單也拿掉；v0.9.188）：只拿來比對、不當鍵的表。生存之道檢索的後面那張相近詞（game.js 的 HELP_LATE）
export const DROP_TABLES = ['HELP_LATE'];
// 只屬後面內容的資料表（頂層的 const 名）：裡面的中日文句子全拿掉
export const BLANK_TABLES = ['BOSSES', 'JING', 'RING', 'GODS', 'WISH', 'TRIALS', 'ENDING', 'TOKENS'];
// 連英文句子也全拿掉的（v0.10.15：下一章的鑰、天柱下的碑，英文那句沒有名單上的字也講到紙的背面）
export const BLANK_ALL = ['KEY2', 'PILLAR_STELE', 'keyText', 'grantKey', 'readPillarStele', 'rushText', 'placePhos',   // v0.9.142 衝榜的字、碑四周的燐
  'FOLK_ACT',   // v0.9.206 炙、析、初走出字典的題字與說話（英文那句沒有名單上的字也講到字民）
  'weiLines', 'placeStump', 'tearCrack', 'weiStart', 'weiDone',   // v0.9.168 地維出現的動畫的旁白、天柱的斷樁與地縫
  'shuWarn', 'dengEnter',   // v0.9.201 暑的提示、走進鄧林的題字（英文那句也講到鄧林、夸父）
  'buzhouWind',   // v0.9.169 立冬的不周風（〈墬形訓〉的幽都之門；試玩走不到立冬）
  'nextLate', 'nextSideLate',   // v0.9.147 下一步裡試玩以外的那幾條（傳送點、四方神獸、大魔王、共工、還願、奇魚、五穀、鷹）
  'snakeCoilWarn', 'snakeCoilMiss',   // v0.9.136 修蛇纏舟的預警與落空
  // 取經、影子、立極的試煉、惜字亭燒殘體、成就頁的謎、一局的回顧（試玩的結尾另寫 demoEnd）、四珠與見聞錄裡經卷那幾張表
  'practiceWhy', 'swapAsk', 'bossYes', 'cancelRound', 'firstTalk', 'pickShade', 'burnShards', 'shadeDown', 'trialTick', 'teaseHtml', 'recapHtml',
  'BT', 'BT_EN', 'BT_JA', 'BEAD_TEXT', 'BEAD_EN', 'BEAD_JA',
  // 傳送點（試玩沒有建木、扶桑、若木，也沒有惜字亭）
  'lightGate', 'gateNews', 'gateShut', 'gateBlock', 'teleTo',
  'gateAutoName', 'gateRows', 'openTele', 'doTele', 'dunAsk', 'dunLabel', 'dunRow', 'dunGo', 'dunStart', 'dunStop', 'tickDun', 'BAMEN',   // v0.9.203 遁門（八門、隨處遁、大地圖點選）
  // 魔王戰的地界與認輸、神獸護駕、許願、鵬、鮫人、蜃與鑿齒畢方的出沒、首骨鎮船、鑄信物、神兵的減益（試玩都走不到）
  'leaveGround', 'busyGround', 'callBoss', 'declinedGround', 'awayRule', 'shipLimitText', 'surrender', 'trialSave', 'callGuard', 'tigerRoar', 'hogCall',
  'makeWish', 'pengAsk', 'pengLand', 'talkJiao', 'ramShip', 'seaMonsterRose', 'toothRose', 'birdCry', 'mountSkull', 'castToken', 'godText'];

// 試玩沒有的東西（不是後面的內容，是第一章本島上「再少一點」拿掉的）：生存之道的條目碰到就拿掉，畫面上也不該出現（smoke-demo.mjs 照這個查）
export const SOFT = {
  zh: /鐵|鎢|鋼具|窯|鼎|釜|甑|蠶|繭|柘|茶(?!色)|琴|首骨|玻璃瓶|淡水瓶|海水瓶|燒瓶|空瓶|果酒|符紙|燧|埴|陶|丹(?!田)|匾|盆景|甕|缸|甓|精煤|大鉤|中漁網|大漁網|龍(?!虎)|渡海而去/,
  en: /\b(?:iron|tungsten|steel|kiln|cauldron|steamer|silk|silkworms?|qin|skulls?|bottles?|wine|talisman|flint|clay|pottery|elixirs?|dragons?|great hook|medium net|large net)\b/i,
  ja: /鉄|タングステン|鋼|窯|鼎|釜|甑|蚕|絹|琴|首骨|瓶|果実酒|符紙|燧|埴|陶|甕|竜|龍|扁額/,
};
// 不動的檔：星圖（天文的星官名：天柱、四象……是真的星名，跟遊戲裡的魔王無關）
export const KEEP_FILES = ['src/stars.js', 'src/sky.js'];
// 打包後的掃描放過的：星圖裡的四象、星官
export const SCAN_ALLOW = ['東方蒼龍', '北方玄武', '西方白虎', '南方朱雀', 'Azure Dragon of the East', 'Black Tortoise of the North', 'White Tiger of the West', 'Vermilion Bird of the South'];
// 星表裡的星官名（星圖的資料，照 CC BY-SA 4.0）：天柱、青丘是星官
export const SCAN_ALLOW_RE = [/"(?:天柱|青丘)[一二三四五六七八九十]*"/g];

// 生存之道：試玩拿掉的條目（中文標題）。碰到 STRICT 的條目自己會拿掉，這裡另列試玩沒有的東西
export const HELP_DROP = ['鋼與鎢鋼', '釜甑', '窯與陶', '鮫人', '鯤', '茶與蠶', '琴', '龍虎榜'];

// 〔原句, 換句〕的表（v0.10.15）：原句剪了換成永遠配不到的字，不變成空字串（game.js 試玩那一段的 FIX 拿它 split／join）
export const PATTERN_TABLES = ['FIX'];

// 照原樣留著的句子（v0.10.15）：碰到名單上的字，可是那個字在這裡是普通的詞，試玩看得到。打包不動它，掃描也放過
//   古詩（寫字的詩句）、七十二候的原文（立冬三候「雉入大水為蜃」，《禮記·月令》）、本島雪地的日文提示（「雪原」在日文是普通的詞；本島有雪）
export const KEEP_TEXT = ['大漠孤煙直，長河落日圓。', '大漠 孤煙直く、長河 落日円かなり。', '雉入大水為蜃',
  '雪原に近すぎて、温の下がり方がどんどん速くなる。離れるか、火をおこすか、焼いたものを食べよう——九十秒は温が下がらず、寒さで命も削られない。'];

// 寫死的換句：原句（解開跳脫之後的字）→ 試玩的句子。找不到原句就停下（原句改了，這裡要跟著改）
export const TEXT = [
  ['Pheasants enter the sea and become Shen', 'Pheasants enter the sea and become great clams'],   // 立冬三候：英文不寫成魔物的名字，照鄭玄注「大蛤曰蜃」
];

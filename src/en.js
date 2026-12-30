// en.js —— 英文介面（v0.9.81 起；方案在 docs/DAILY.md〈六十六〉，使用者定「照推薦」）。
// 照《力透紙背》的 en.js：選擇存在系列共用的 xieyi.lang，值是 'en'。i18n.js（兩款同一份）只認 'hans'、其餘當繁體，所以它不必改；
// 繁簡切換仍歸它管：按「繁體」「简体」時這裡先退出英文，再由 i18n.js 轉字。
//   - 程式裡給人看的字寫 tr(繁體, 英文)：兩種寫在說話的那一行，以後改中文時英文就在旁邊。英文時 i18n 的簡體轉換是關著的。
//   - 名字（難度、魔王、地名……）照中文名查 tn(中文)；沒有英文的照舊寫中文（冒煙測試會抓出來）。
//     （不叫 nm：game.js 裡很多地方拿 nm 當區域變數，全域的函式會被蓋掉。）
//   - 頁面上的固定字：元素加 data-en（英文時整個 innerHTML 換掉、原文記在 data-zh）、data-en-title、data-en-ph（placeholder）；
//     大段的用 .zh-only／.en-only，CSS 照 html.lang-en 切。
//   - 地上的字、物品的字、印、選語言的「繁體」「简体」永遠是漢字（使用者定）：那些元素標 data-han，冒煙測試查英文時跳過。
// 預設語言（使用者定）：沒選過的人，系統語言（桌面版先看 Steam 的遊戲語言）不是中文就預設英文、是中文照舊繁體；選過的照選的。
//   AUTO：v0.9.81–v0.9.85 關著（英文還沒做完）；v0.9.86 英文試玩做完，打開。
// 日文（v0.9.93 起；使用者：可以加日文，做完後網頁與 Steam 標注有日文版；方案在 DAILY〈八十〉）：照《力透紙背》，lang 多一個 'ja'——
//   - tr(繁體, 英文, 日文)：日文時給第三格，還沒翻的退回英文（不退回中文）；EN.on 是「不是中文」（英文或日文），EN.ja 是日文。
//   - 名字 tn()：日文先查 NAMES_JA（EN.addJa()）、glyphs.js 的 ja 欄，沒有就照漢字寫、轉新字體（JA_KANJI）；資料表成對的欄 tf(o, 'flavor') 日文給 jaFlavor（name 給 ja），沒有退回英文。
//   - 頁面：data-ja、data-ja-title、data-ja-ph（沒寫的退回 data-en）；大段的用 .ja-only（跟它成對的 .en-only 標 ja-paired 收起）。
//   - html 照舊加 lang-en（外文的版面：英文的寬度與標點規則），日文另加 lang-ja 蓋過去；html.lang 是 ja。
//   - 預設：JA_AUTO 在 v0.9.93–v0.9.97 關著（日文還沒做完）；v0.9.98 做完，打開：沒選過語言的，Steam 遊戲語言或系統語言是日文就日文。
(function () {
  'use strict';
  const KEY = 'xieyi.lang';
  const AUTO = false, JA_AUTO = true;   // v0.9.98：日文做完，日文系統、Steam 日文開出來就是日文；v0.9.156 使用者定：所有版本剛進遊戲一律繁體中文，不再照 Steam 或系統語言猜（AUTO 關掉；guess() 留著不用），選過的照選的
  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) { /* ignore */ }

  // 系統語言：Steam 的遊戲語言（english、tchinese、schinese……）優先，其次瀏覽器的語言；中文以外都算英文
  function guess() {
    let st = ''; try { const s = window.XIEYI_STEAM; if (s && typeof s.lang === 'function') st = String(s.lang() || ''); } catch (e) { st = ''; }
    if (st) return /chinese/i.test(st) ? '' : JA_AUTO && /japanese/i.test(st) ? 'ja' : 'en';
    const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']).filter(Boolean);
    if (!langs.length) return '';
    return /^zh\b/i.test(langs[0]) ? '' : JA_AUTO && /^ja\b/i.test(langs[0]) ? 'ja' : 'en';
  }
  function initial() {
    if (saved === 'en' || saved === 'ja') return saved;
    if (saved) return '';                  // 選過繁體或簡體
    return AUTO ? guess() : '';
  }

  // 名字對照：專名照 Steam 成就已經用的英文（DAILY〈六十六〉第五節第 2 條）。字庫、物品的名字第二步起寫在 glyphs.js 的表上
  const NAMES = {
    // 難度（v0.9.67 起的名字；舊存檔裡的舊名也認）
    '逍遙': 'Carefree', '初履': 'First Steps', '人間': 'Mortal Realm', '宗師': 'Grandmaster',
    '入門': 'First Steps', '資深': 'Mortal Realm', '大師': 'Grandmaster', '簡單': 'First Steps', '一般': 'Mortal Realm', '困難': 'Grandmaster',
    // 哪一服
    '正式服': 'live', '測試服': 'test server', '試玩': 'demo',
    // 大魔王與共工、他們的地方
    '封豨': 'Fengxi', '修蛇': 'Xiushe', '大風': 'Dafeng', '共工': 'Gonggong',
    '桑林': 'the Mulberry Forest', '洞庭': 'Dongting', '青丘': 'Qingqiu', '不周山': 'Buzhou Mountain',
    // 四象
    '青龍': 'the Azure Dragon', '白虎': 'the White Tiger', '朱雀': 'the Vermilion Bird', '玄武': 'the Black Tortoise',
    // 下一章的鑰
    '地維': 'the Earth Cord',
    // 節令（v0.9.82）
    '上元': 'Lantern Festival', '端午': 'Dragon Boat Festival', '七夕': 'Qixi', '中秋': 'Mid-Autumn Festival', '重陽': 'Double Ninth', '除夕': 'New Year’s Eve',
    // 地方（v0.9.82）
    '村': 'village', '北冥': 'the Northern Darkness', '南冥': 'the Southern Darkness', '孤嶼': 'islet', '本島': 'home island',
    // 經卷、影子、戰績、魂環（v0.9.82；戰績照 Steam 成就的英文）
    '封豨卷': 'Fengxi Scroll', '修蛇卷': 'Xiushe Scroll', '大風卷': 'Dafeng Scroll', '立極卷': 'Pillar Scroll',
    '豨影': 'Fengxi’s shadow', '豕影': 'swine shadow', '蛇影': 'Xiushe’s shadow', '風影': 'Dafeng’s shadow', '共工影': 'Gonggong’s shadow', '毒蛛': 'venomous spider',
    '禽封豨於桑林': 'The Great Boar Taken', '斷修蛇於洞庭': 'The Long Serpent Severed', '繳大風於青丘之澤': 'The Great Wind Bound', '立四極': 'Setting Up the Four Pillars',
    '龍魂': 'Dragon Soul', '鳳翎': 'Phoenix Plume', '虎魄': 'Tiger Spirit',
    // v0.9.83：地界、地域、外島、傳送點的樹、琴曲、窯裡的東西、小囊擱在哪
    '龍淵': 'the Dragon Abyss', '虎嶺': 'Tiger Ridge', '丹穴': 'the Cinnabar Cave', '玄洲': 'Xuan Isle', '東海': 'the East Sea',
    '大漠': 'desert', '火山': 'volcano', '川原': 'river plain', '雪原': 'snowfield', '青野': 'green wild',
    '鄧林': 'the Deng Grove', '沙棠': 'shatang',   // v0.9.201
    '漠島': 'desert isle', '火島': 'fire isle', '川島': 'river isle', '雪島': 'snow isle', '青島': 'green isle',
    '建木': 'Jianmu', '扶桑': 'Fusang', '若木': 'Ruomu', '海津': 'sea ford', '遁門': 'waygate', '岸邊': 'on the shore',   // v0.9.203 遁門
    '鹿鳴': 'Deer Cry', '流水': 'Flowing Water', '平沙落雁': 'Wild Geese Alight on the Sands', '梅花三弄': 'Plum Blossom in Three Refrains', '鷗鷺忘機': 'Gulls and Egrets Forget Their Cares',
    '原點': 'the origin', '無名之地': 'a nameless land', '海上': 'at sea', '湖上': 'on the lake', '地界': 'the territory',
    '陶燈': 'clay lamp', '床邊': 'by your bed', '出生的地方附近': 'near where you started', '腳邊': 'at your feet', '最近的空地上': 'on the nearest open ground',
    // 魔王的招式（提示寫成「Fengxi: Boar Rush」）
    '撞': 'Ram', '咬': 'Bite', '拱地': 'Rooting Quake', '豕突': 'Boar Rush', '荐食': 'Gorging', '頭觸': 'Head Butt', '從水底撞上來': 'Ramming Up from Below', '長蛇纏舟': 'Serpent Coils the Boat', '吞象': 'Swallowing the Elephant',
    '撲下來一抓': 'Swooping Claw', '扶搖': 'Whirlwind Ascent', '摧屋拔木': 'Tearing Roofs, Uprooting Trees', '飛沙走石': 'Flying Sand and Stones',
    '從你腳下鑽出來（入地如入水）': 'Bursting Up Beneath You (Into Earth as Into Water)', '鑽出來翻身一撞': 'Breaching Slam', '的隕石砸下來': 'Falling Meteors', '的淖': 'Mire', '燒焦的地': 'Scorched Ground', '力壓千鈞': 'Crushing Weight', '星移斗轉': 'Turning Stars',
  };

  // 日文的名字（v0.9.93 起一步一步補；沒有的退回英文）
  const NAMES_JA = {
    '燐': '燐火',   // v0.9.142：日本語の「燐」は元素の名にも読めるので、鬼火の意の「燐火」
    '床邊': '寝床のそば', '出生的地方附近': '生まれた場所の近く', '腳邊': '足もと', '最近的空地上': 'いちばん近い空き地', '禽封豨於桑林': '封豨を桑林に禽にす', '斷修蛇於洞庭': '修蛇を洞庭に断つ', '立四極': '四極を立つ', '繳大風於青丘之澤': '大風を青丘の沢に繳す', '除夕': '除夜',   // v0.9.97
    '逍遙': '逍遥', '初履': '初履', '人間': '人間', '宗師': '宗師',
    '入門': '初履', '資深': '人間', '大師': '宗師', '簡單': '初履', '一般': '人間', '困難': '宗師',
    '正式服': '本番', '測試服': 'テストサーバー', '試玩': '体験版',
    '狸': '山猫',   // 日文的狸是貉（たぬき），遊戲裡的狸是野貓

  // 物品
  '石子': '小石', '扇': '扇子', '木板': '板', '船槳': '櫂', '船帆': '帆', '肉': '肉', '烤魚': '焼き魚', '烤肉': '焼き肉', '蛇肉': '蛇の肉', '烤蛇': '焼き蛇', '蟾蜍肉': '蟾蜍の肉', '毒蟾肉': '毒蟾蜍の肉', '烤蟾': '焼き蟾蜍', '醉果': '発酵した果実', '藥': '薬',
  '何羅魚': '何羅魚', '鰼鰼魚': '鰼鰼魚', '冉遺魚': '冉遺魚', '赤鱬': '赤鱬', '鯥': '鯥', '文鰩魚': '文鰩魚', '陵魚': '陵魚', '大魚': '大魚',
  '烤何羅魚': '焼き何羅魚', '烤鰼鰼魚': '焼き鰼鰼魚', '烤冉遺魚': '焼き冉遺魚', '烤赤鱬': '焼き赤鱬', '烤鯥': '焼き鯥', '烤文鰩魚': '焼き文鰩魚', '烤陵魚': '焼き陵魚', '烤大魚': '焼き大魚',
  '衣': '古い綿の服', '內襯': '肌着', '布褲': '布の袴', '布甲': '布の鎧', '布帽': '布の帽子', '布靴': '布の靴', '鐵甲': '鉄の鎧', '鐵盔': '鉄の兜', '鐵靴': '鉄の靴',
  '鎢鋼甲': 'タングステン鋼の鎧', '鎢鋼盔': 'タングステン鋼の兜', '鎢鋼靴': 'タングステン鋼の靴', '絲衣': '絹の肌着',
  '釣竿': '釣り竿', '大鉤': '大きな釣り針', '漁網': '小さな投網', '中漁網': '中くらいの投網', '大漁網': '大きな投網',
  '稻': '稲', '稷': '粟', '麥': '麦', '菽': '豆', '灰': '草木灰', '釜': '鉄の釜', '陶釜': '陶の釜', '陶甑': '陶の甑', '陶盆': '陶の鉢', '埴': '粘土',
  '柘葉': 'ハリグワの葉', '蠶': '蚕', '絲': '絹糸', '茶芽': '茶の芽', '茶': '茶葉', '茶湯': '茶', '箔': '蚕箔', '琴': '古琴', '匾': '扁額', '鮫珠': '鮫人の珠',
  '稷粥': '粟粥', '豆羹': '豆の羹', '豉': '豆豉', '稻飯': '米の飯', '黍糕': '黍餅', '麥餅': '麦餅', '魚羹': '魚の羹', '果酒': '果実酒',
  '錦囊': '錦の袋', '子': '偏旁の子', '寸': '偏旁の寸', '言': '偏旁の言', '青鱗': '青い鱗', '燧石': '火打石', '油脂': '獣脂', '麻布包': '麻袋',
  '蜃殘體': '蜃の残骸', '鑿齒殘體': '鑿歯の残骸', '蠱雕殘體': '蠱雕の残骸', '畢方羽': '畢方の羽', '虎首骨': '虎の頭骨', '豹首骨': '豹の頭骨', '狼首骨': '狼の頭骨',
  '鐵礦': '鉄鉱', '鎢礦': 'タングステン鉱', '精煤': '精炭', '鎢鋼': 'タングステン鋼', '鐵': '鉄', '黑曜石': '黒曜石',
  '燈帽': '灯の帽子', '彈弓': 'パチンコ', '火把': '松明', '蠟燭': '蝋燭', '玻璃瓶': 'ガラス瓶', '海水瓶': '海水の瓶', '淡水瓶': '真水の瓶', '曜刃': '黒曜の刃',
  '石刀': '石の刀', '石鎬': '石のつるはし', '石鋤': '石の鍬', '石劍': '石の剣', '石斧': '石の斧', '石戈': '石の戈',
  '鋼刀': '鋼の刀', '鋼鎬': '鋼のつるはし', '鋼鋤': '鋼の鍬', '鋼劍': '鋼の剣', '鋼斧': '鋼の斧', '鋼戈': '鋼の戈',
  '鎢鋼刀': 'タングステン鋼の刀', '鎢鋼鎬': 'タングステン鋼のつるはし', '鎢鋼鋤': 'タングステン鋼の鍬', '鎢鋼劍': 'タングステン鋼の剣', '鎢鋼斧': 'タングステン鋼の斧', '鎢鋼戈': 'タングステン鋼の戈',
  // 生靈
  '雀': '雀', '魚': '魚', '鹿': '鹿', '虎': '虎', '豹': '豹', '狼': '狼', '蛇': '蛇', '蛛': '蜘蛛', '蟾': '蟾蜍', '蠱': '蠱', '魄': '魄', '鷹': '鷹', '龜': '亀', '豬': '猪', '野豬': '猪', '牛': '野牛', '野牛': '野牛', '蜃': '蜃', '龍': '龍', '齒': '鑿歯', '豨': '封豨', '雕': '蠱雕', '畢': '畢方', '鮫': '鮫人',
    '封豨': '封豨', '修蛇': '修蛇', '大風': '大風', '共工': '共工',
    '青龍': '青龍', '白虎': '白虎', '朱雀': '朱雀', '玄武': '玄武',
  };
  // 日文的名字照漢字寫、轉成新字體（鐵→鉄、膽→胆）：表由 scripts/gen-kanji.py 照 OpenCC t2jp 產生，只收遊戲裡用到的字
  const JA_KANJI = '乘乗亂乱來来俱倶值値假仮傳伝價価儉倹兒児兔兎內内兩両冰氷剩剰劍剣勞労區区卷巻卻却參参吳呉單単圈圏國国圍囲圓円圖図團団堯尭填塡增増壓圧壞壊壽寿學学寢寝實実寫写寬寛寶宝將将專専對対屬属嶽岳巢巣帶帯廢廃廣広彈弾徑径從従徵徴德徳恆恒惠恵惱悩應応懷懐戰戦戲戯戶戸戾戻拂払拔抜插挿搖揺搜捜擇択擊撃據拠擴拡收収效効數数斷断晉晋晚晩晝昼曆暦曉暁曾曽會会查査條条棧桟榮栄樂楽樓楼樞枢樣様橫横檢検權権歐欧歡歓步歩歲歳歷歴歸帰殘残殼殻每毎氣気沒没涉渉淚涙淨浄淺浅渴渇溪渓溫温滯滞滿満潑溌潛潜澤沢濕湿濤涛灣湾燈灯燒焼爐炉狀状狹狭獨独獵猟獸獣產産畫画當当疊畳瘦痩發発皋皐盡尽碎砕礪砺祕秘禦御禪禅禮礼禱祷稱称稻稲穗穂穩穏穰穣絕絶絲糸經経綠緑緣縁縣県縱縦總総繡繍繩縄繪絵繫繋繼継續続纖繊缺欠聯連聲声聽聴肅粛脫脱腦脳腳脚膽胆臟臓臺台與与舉挙舊旧舍舎荔茘莊荘萊莱萬万蔥葱薰薫藏蔵藥薬蘆芦處処虛虚號号螢蛍蟬蝉蟲虫蠟蝋蠶蚕裝装覺覚覽覧觀観觸触說説證証譯訳讀読變変讓譲豐豊豫予貓猫賣売輕軽轉転辭辞遙遥遞逓遲遅邊辺鄉郷鄰隣醉酔釀醸釋釈鋪舗錄録錢銭鐵鉄鑄鋳關関陷陥隨随險険隱隠雙双雞鶏靈霊靜静顏顔顯顕餘余驅駆體体髮髪鬥闘鷗鴎鹽塩麥麦黃黄黑黒默黙點点齊斉齋斎齒歯齡齢龜亀';
  const KANJI = {}; for (let i = 0; i + 1 < JA_KANJI.length; i += 2) KANJI[JA_KANJI[i]] = JA_KANJI[i + 1];
  function kanji(s) { return typeof s === 'string' ? s.replace(/[\u3400-\u9fff]/g, (c) => KANJI[c] || c) : s; }
  // 地上的字的日文（tnT() 地上優先時先查這裡；v0.9.94）
  const TILES_JA = {
  // 地上的字（tnT 地上優先時查 DB 的 ja；這裡是 tn 物品優先時的叫法）
  '白': '白紙', '秀': '穂の出た作物', '穗': '落ち穂', '礫': '礫', '灘': '干潟', '沼': '沼', '棧': '桟道', '漠': '砂漠', '丘': '砂丘', '池': 'オアシスの池', '熔': '溶岩', '岩': '火山岩', '曜': '黒曜石の鉱脈', '燧': '火打石の露頭', '川': '川', '湯': '温泉', '窟': '洞窟',
  '棉': '野生の綿', '麻': '野生の麻', '果': '果樹', '竹': '竹', '柘': 'ハリグワ', '茶': '茶の木', '林': '林', '森': '深い森', '水': '浅い水', '淼': '深い水', '磊': '大岩', '煤': '石炭の鉱脈', '鐵': '鉄の鉱脈', '木': '木',
  '灶': 'かまど', '磚': '煉瓦', '甓': '焼き煉瓦', '窗': '窓', '床': '寝床', '台': '台', '階': '階段', '門': '扉', '燈': '灯', '漁': '魚梁', '網': '小さな仕掛け網', '罟': '中くらいの仕掛け網', '罾': '大きな仕掛け網',
  '籬': '籬', '扉': '柴の戸', '屏': '衝立', '案': '長机', '几': '小机', '盆': '盆景', '阱': '落とし穴', '穽': '覆った落とし穴', '偶': '案山子', '櫃': '櫃', '窯': '窯', '甕': '甕', '缸': '水甕', '珠': '鮫人の珠',
  '舟': '船', '碑': '石碑', '樁': '天柱の折れ株', '包': '落ちた巾着', '囊': '小袋', '墟': '廃墟', '塔': '塔', '寺': '寺', '船': '打ち上げられた船', '泉': '泉', '墓': '墓', '洞': '龍の洞窟', '井': '井戸',
  };
  let byName = null;   // 字庫裡帶 name 欄的（野豬、野牛、鑿齒……）照 name 反查
  // 古籍地名（v0.9.85 使用者定：Buzhou Mountain (不周山, …)）：glyphs.js 的 NAME_EN／ZONE_NAME_EN 是〔英文名, 一句說明〕，字頭字尾拼的照 HEAD_EN／TAIL_EN
  function placeEn(zh, combo) { const G = window.G; if (!G || typeof zh !== 'string') return null; const r = (G.ZONE_NAME_EN && G.ZONE_NAME_EN[zh]) || (G.NAME_EN && G.NAME_EN[zh]); if (r) return r; if (!combo) return null;   // 字頭字尾拼的最後才試（青島、青野是別的東西）
    if (zh.length === 2 && G.HEAD_EN && G.TAIL_EN && G.HEAD_EN[zh[0]] && G.TAIL_EN[zh[1]]) return [G.HEAD_EN[zh[0]] + ' ' + G.TAIL_EN[zh[1]], ''];
    const m = /^(海津|建木|新洲)(.+)$/.exec(zh); if (m) return [{ '海津': 'Sea Ford', '建木': 'Jianmu', '新洲': 'New Isle' }[m[1]] + ' ' + ('二三四五六七八九十'.indexOf(m[2]) + 2 || m[2]), ''];
    return null; }
  function lookupJa(zh, tileFirst) {   // 日文：TILES_JA（地上優先時先查）、NAMES_JA、glyphs.js 的 ja 欄；沒有回 null（呼叫的照漢字）
    const own = (o) => Object.prototype.hasOwnProperty.call(o, zh);
    if (tileFirst && own(TILES_JA)) return TILES_JA[zh];
    if (own(NAMES_JA)) return NAMES_JA[zh];
    if (own(TILES_JA)) return TILES_JA[zh];
    const G = window.G; if (!G) return null;
    const d = G.DB && G.DB[zh], it = G.ITEMS && G.ITEMS[zh];
    const a = tileFirst ? (d && d.ja) || (it && it.ja) : (it && it.ja) || (d && (d.jaItem || d.ja)); if (a) return a;
    if (G.DB && !G.DB[zh]) { if (!byNameJa) { byNameJa = {}; for (const k in G.DB) if (G.DB[k].name && G.DB[k].ja) byNameJa[G.DB[k].name] = G.DB[k].ja; } if (byNameJa[zh]) return byNameJa[zh]; }
    return null;
  }
  let byNameJa = null;
  // 日文：查不到就照漢字寫（v0.9.93 定：名字留漢字、轉新字體）；拼起來的地名照日文的語序
  const DIR_JA = { '東': '東', '東南': '南東', '南': '南', '西南': '南西', '西': '西', '西北': '北西', '北': '北', '東北': '北東' };
  function nameJa(zh, tileFirst) {
    const j = lookupJa(zh, tileFirst); if (j) return j;
    let m = /^海上，原點(東南|東北|西南|西北|東|南|西|北)方?約 (\d+) 格$/.exec(zh); if (m) return '海上、原点の' + DIR_JA[m[1]] + '約 ' + m[2] + ' マス';
    m = /^(.+)外的海上$/.exec(zh); if (m) return nameJa(m[1], tileFirst) + 'の外の海上';
    if (zh === '岸邊') return '岸辺'; m = /^(.+)岸邊$/.exec(zh); if (m) return nameJa(m[1], tileFirst) + 'の岸辺';   // v0.9.203 岸邊的海津
    m = /^(.+)外$/.exec(zh); if (m && m[1].length > 1) return nameJa(m[1], tileFirst) + 'の外';
    return kanji(zh);
  }
  function lookup(zh, tileFirst) {
    const pe = placeEn(zh); if (pe) return pe[0];
    const v = NAMES[zh]; if (v !== undefined) return v;
    const G = window.G; if (!G) return zh;
    const d = G.DB && G.DB[zh], it = G.ITEMS && G.ITEMS[zh];
    const a = tileFirst ? (d && d.en) || (it && it.en) : (it && it.en) || (d && (d.enItem || d.en)); if (a) return a;
    if (!byName && G.DB) { byName = {}; for (const k in G.DB) if (G.DB[k].name && G.DB[k].en) byName[G.DB[k].name] = G.DB[k].en; }
    if (byName && byName[zh]) return byName[zh];
    const c = compound(zh, tileFirst); if (c !== zh) return c;
    const pc = placeEn(zh, true); return pc ? pc[0] : zh;
  }
  // 拼起來的地名（傳送點的位置存成中文，v0.9.84）：某某外、某某外的海上、某某上、海上，原點某方約 n 格
  const DIR_EN = { '東': 'east', '東南': 'southeast', '南': 'south', '西南': 'southwest', '西': 'west', '西北': 'northwest', '北': 'north', '東北': 'northeast' };
  function compound(zh, tileFirst) {
    let m = /^海上，原點(東南|東北|西南|西北|東|南|西|北)方?約 (\d+) 格$/.exec(zh); if (m) return 'at sea, about ' + m[2] + ' tiles ' + DIR_EN[m[1]] + ' of the origin';
    m = /^(.+)外的海上$/.exec(zh); if (m) return 'the sea outside ' + lookup(m[1], tileFirst);
    m = /^(.+)岸邊$/.exec(zh); if (m) return 'the shore of ' + lookup(m[1], tileFirst);   // v0.9.203 岸邊的海津
    m = /^(.+)外$/.exec(zh); if (m) return 'outside ' + lookup(m[1], tileFirst);
    m = /^(.+)上$/.exec(zh); if (m && m[1].length > 1) return 'on ' + lookup(m[1], tileFirst);
    return zh;
  }
  const EN = {
    lang: initial(),
    get on() { return this.lang === 'en' || this.lang === 'ja'; },   // 不是中文（英文或日文，v0.9.93）
    get ja() { return this.lang === 'ja'; },
    ready: false, listeners: [],
    tr(zh, en, ja) { if (this.lang === 'ja' && ja !== undefined) return ja; return this.on && en !== undefined ? en : zh; },   // 日文沒翻的退回英文
    // 名字：先查這裡的 NAMES，再查 glyphs.js 的物品（ITEM_EN）、字庫（DB_EN，含野豬這類 name 欄）；tnT() 是地上的字優先（鐵：礦脈）
    nm(zh) { if (!this.on || typeof zh !== 'string') return zh; if (this.lang === 'ja') return nameJa(zh, false); return lookup(zh, false); },
    nmT(zh) { if (!this.on || typeof zh !== 'string') return zh; if (this.lang === 'ja') return nameJa(zh, true); return lookup(zh, true); },
    kanji,   // 日文：繁體轉新字體
    cap(s) { return typeof s === 'string' && s ? s.charAt(0).toUpperCase() + s.slice(1) : s; },
    has(zh) { return Object.prototype.hasOwnProperty.call(NAMES, zh); },
    add(o) { for (const k in o) NAMES[k] = o[k]; },   // 之後各表自己補名字
    addJa(o) { for (const k in o) NAMES_JA[k] = o[k]; },   // 日文的名字（v0.9.93）
    names: NAMES, namesJa: NAMES_JA, guess, AUTO, JA_AUTO,
    // 英文的第幾：1st 2nd 3rd 4th
    nth(n) { n = Math.floor(n); const t = n % 100, d = n % 10; return n + (t >= 11 && t <= 13 ? 'th' : d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th'); },
    // 資料表成對的欄：EN.f(o, 'flavor') 英文時給 o.enFlavor（沒有就退回 o.flavor）；name 的英文欄叫 en（v0.9.84）
    f(o, k) { if (!o) return ''; const K = k.charAt(0).toUpperCase() + k.slice(1);
      if (this.lang === 'ja') { const j = o[k === 'name' ? 'ja' : 'ja' + K]; if (j !== undefined && j !== null) return j; if (k === 'name' && typeof o.name === 'string') return nameJa(o.name, false); }   // 日文的欄（v0.9.93）：名字沒有就照漢字，說明沒有退回英文
      if (this.on) { const e = o[k === 'name' ? 'en' : 'en' + K]; if (e !== undefined && e !== null) return e; } return o[k]; },
    // 地名的完整寫法：Buzhou Mountain (不周山, the mountain Gonggong struck)；取名、初到、見聞錄用，其餘只寫英文名（v0.9.85）
    full(zh) { if (this.lang === 'ja') return nameJa(zh, false); if (this.lang !== 'en') return zh; const r = this.nm(zh) === zh || placeEn(zh) ? placeEn(zh, true) : null; if (!r) return this.nm(zh); return r[0] + ' (<span data-han>' + zh + '</span>' + (r[1] ? ', ' + r[1] : '') + ')'; },
    gloss(zh) { const r = placeEn(zh); return r ? r[1] : ''; },   // 只有古籍地名有說明
    // a／an
    a(w) { return (/^[aeiou]/i.test(String(w)) ? 'an ' : 'a ') + w; },
    // 一個、兩個：單複數
    pl(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); },
    set(lang) {
      lang = lang === 'en' || lang === 'ja' ? lang : '';
      if (lang && window.I18N && I18N.hans) I18N.set('hant');   // 先轉回繁體，記下的原文才是繁體
      try { if (lang) localStorage.setItem(KEY, lang); else { const v = localStorage.getItem(KEY); if (v === 'en' || v === 'ja') localStorage.setItem(KEY, 'hant'); } } catch (e) { /* ignore */ }
      if (lang === this.lang && this.ready) { this.sync(); return; }
      this.lang = lang; this.apply();
    },
    toggle() { this.set(this.on ? '' : 'en'); },
    swap(el, from, to, store, on) {   // 一個屬性換成外文（from 的值寫進 to，原文記在 data-<store>）或換回原文；日文時 data-ja-* 優先、沒有退回 data-en-*（v0.9.93）
      const jaFrom = from.replace('data-en', 'data-ja'), v = this.lang === 'ja' && el.hasAttribute(jaFrom) ? el.getAttribute(jaFrom) : el.getAttribute(from);
      if (v === null) return;
      if (on) { if (el.dataset[store] === undefined) el.dataset[store] = el.getAttribute(to) || ''; el.setAttribute(to, v); }
      else if (el.dataset[store] !== undefined) el.setAttribute(to, el.dataset[store]);
    },
    apply(root) {
      this.ready = true;
      const html = document.documentElement, on = this.on, base = root || document;
      if (!root) {
        const ja = this.lang === 'ja'; html.classList.toggle('lang-en', on); html.classList.toggle('lang-ja', ja); html.lang = ja ? 'ja' : on ? 'en' : window.I18N && I18N.hans ? 'zh-CN' : 'zh-TW';   // 日文也加 lang-en（外文的版面），另加 lang-ja 蓋過去
        if (this.zhTitle === undefined) this.zhTitle = document.title;   // v0.9.86：分頁標題（build-single.py 會加「 · 測試服」「 · 試玩」）
        document.title = ja ? this.zhTitle.replace('測試服', 'テストサーバー').replace('試玩', '体験版')
          : on ? this.zhTitle.replace('墨畫蒼生', 'InkWild').replace('測試服', 'Test Server').replace('試玩', 'Demo') : this.zhTitle;
      }
      const jaOn = this.lang === 'ja';
      base.querySelectorAll('[data-en], [data-ja]').forEach(el => {   // 日文時 data-ja 優先、沒有退回 data-en（v0.9.93）
        const v = jaOn && el.dataset.ja !== undefined ? el.dataset.ja : on && el.dataset.en !== undefined ? el.dataset.en : null;
        if (v !== null) { if (el.dataset.zh === undefined) el.dataset.zh = el.innerHTML; el.innerHTML = v; }
        else if (el.dataset.zh !== undefined) el.innerHTML = el.dataset.zh;
      });
      base.querySelectorAll('.en-only').forEach(el => {   // 有日文那一段的英文段，日文時收起（.ja-paired）
        const sib = [el.previousElementSibling, el.nextElementSibling].some(x => x && x.classList.contains('ja-only'));
        el.classList.toggle('ja-paired', sib);
      });
      base.querySelectorAll('[data-en-title]').forEach(el => this.swap(el, 'data-en-title', 'title', 'zhTitle', on));
      base.querySelectorAll('[data-en-ph]').forEach(el => this.swap(el, 'data-en-ph', 'placeholder', 'zhPh', on));
      if (root) return;
      this.sync();
      for (const f of this.listeners) { try { f(this.lang); } catch (e) { console.error(e); } }
    },
    // 選項的樣子：英文時只亮 English 那一顆；暫停面板那顆寫要切去的那一種
    sync() {
      document.querySelectorAll('[data-enlang]').forEach(b => b.classList.toggle('on', this.lang === 'en'));
      document.querySelectorAll('[data-jalang]').forEach(b => b.classList.toggle('on', this.lang === 'ja'));
      if (this.on) document.querySelectorAll('[data-lang]').forEach(b => b.classList.remove('on'));
      const p = document.getElementById('pause-en'); if (p) p.textContent = this.lang === 'en' ? '中文' : 'English';
      const j = document.getElementById('pause-ja'); if (j) j.textContent = this.lang === 'ja' ? '中文' : '日本語';   // v0.9.93
      const q = document.getElementById('pause-lang'); if (q) q.classList.toggle('hidden', this.on);   // 英文時繁簡那顆收起來（按「中文」回繁體）
    },
    onChange(f) { this.listeners.push(f); },
  };
  window.EN = EN;
  window.tr = (zh, en, ja) => EN.tr(zh, en, ja);
  window.tn = (zh) => EN.nm(zh);
  window.tnT = (zh) => EN.nmT(zh);   // v0.9.82：地上的字優先
  window.tf = (o, k) => EN.f(o, k);   // v0.9.84：資料表成對的欄

  // en.js 比 i18n.js 先載入，所以這個監聽先跑：按繁體／简体（或暫停面板的繁簡鈕）時先退出英文，i18n.js 接著轉字
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-lang], [data-enlang], [data-jalang], #pause-lang, #pause-en, #pause-ja'); if (!b) return;
    if (b.hasAttribute('data-enlang')) EN.set('en');
    else if (b.hasAttribute('data-jalang')) EN.set('ja');
    else if (b.id === 'pause-en') EN.set(EN.lang === 'en' ? '' : 'en');
    else if (b.id === 'pause-ja') EN.set(EN.lang === 'ja' ? '' : 'ja');
    else EN.set('');
  });
  // 靜態的字等所有程式載完再換（game.js 先照 EN.on 畫好動態的部分，換完再請它重畫一次）
  const init = () => { if (EN.on) EN.apply(); else { EN.ready = true; EN.sync(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();

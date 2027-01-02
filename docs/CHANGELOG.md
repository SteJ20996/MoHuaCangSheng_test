# 墨畫蒼生 · 改版紀錄

> 2026-11-23（v0.9.128）整理 repo 時從 `CLAUDE.md` 第五行原樣搬來：原本一整段約九萬七千字（十八萬位元組）、每次開工都要整段讀，現在照版號切成一節一節，**字一個不改**（只把版與版之間的「；」換成分節）。
> 每一版做了什麼、常數與函式叫什麼、哪些是使用者定的，都在這裡照版號找；為什麼這樣定、提案與取捨在 `docs/DAILY.md`。一直有效的規矩收在 `CLAUDE.md`。
> 往後每一版在這裡最後加一節（`## vX.Y.Z 標題`），寫法照下面各節。

## 總覽（v0.3–v0.7 打底的規則；原本這一段的開頭）

由漢字構成的生存與探索沙盒：收集、製作、砌磚；蛇蛛蟾豹狼、半友好可馴的鷹、少見的龜；第十三夜起怕光穿磚的魄（v0.9.73 起照難度：逍遙第十八、初履第十五、人間第十二、宗師第九夜；v0.5 加強：身上的光只逼退到六格外、地上的燈火旺灶三格內才煙滅；每八到十四息最近那隻撲上來，兩格內每息一成吹熄手裡的光八息，燈帽吹不熄但蠟燭燒三倍；上限八隻、困難十隻；第廿夜起每四夜快一成、最多兩倍（v0.9.70 起只在人間、宗師）；蝕心每息 −4、困難 −5；屋裡沒燈八格內有魄愜意每息 −0.5；三格內有地上的光算有光、床邊有燈睡得著）；雨天雨夜會澆壞屋外的燈（屋裡不怕；機率看難度：簡單 1/4500、一般 1/2500、困難 1/800）；第二日起每日兩擲各 25% 起霧障，帶扇子可吹散，硬闖五樣數值各掉一成（不致命）；島半徑 85、海到 113（v0.4 面積加倍）

## v0.7 擴島與群島

**v0.7 擴島與群島**：整張紙 2500×2500（`G.WORLD_R`=1250，開出方框才渡海；v0.9.5 起 1600×1600、800），本島只在連著外海的水上往外長、八十座島平均陸地 ×1.45（`HOME_K`=1.207、`homeSea()`／`homeTile()`），**原本的陸地一格不動、地標碑礦叢出生點一律照 `G.oldTile()`（v0.6.10 的底稿）找位置**，島裡湖塘、燈塔小嶼與灘道照舊；海上每 250 格見方一塊、七成八的機會一座外島（`isleAt()`／`isles()`／`isleOf()`／`isleTile()`，約七十三座，漠島漠丘池棗、火島熔岩曜湯、川島川湖、雪島窟湯、青島照本島規則），第一次登島膽氣 +10（`landIsle()`、`player.isles`、狀態列 `placeName()`）；新地形：大漠白天力 −0.4、夜裡暖再 −0.8（`DESERT_STA`／`DESERT_COLD`），熔岩一格內命 −1.5、兩格內暖（`LAVA_BURN`、`heat`），溫泉命 +1 愜 +0.3（`SPRING_*`），洞窟白天也黑（`viewDark()`、`p.caveK`、`CAVE_DARK`=0.88；魄獸晝夜照 `darkness()`），川湖池湯是淡水（`fresh`，空瓶取淡水、竹筏渡得過），黑曜石磨曜刃（一下 60、耐久 24、`brittle` 磨不回來），棗飽 +15；大地圖照走過的範圍縮放（`drawBigMap`、`mapView`），塔照 `HOME_R` 揭本島；舊存檔停在新陸地上的船挪到最近的海（`world.movedShips`）、讀進來提示「島長大了」（`p.isleNews`）；熔岩的光每二乘二只點一盞

## v0.8 龍不在洞裡了

**v0.8 龍不在洞裡了**：洞留一片青鱗（地標效果 `scale`、`p.scaleTaken`），指向本島往東約六百格深海上的東海青龍（`G.azureAt(seed)`、`game.azure`；四十格內才現身、不存檔、只站「淼」）；斃蜃得蜃殘體一或二塊（v0.8.1：64%／36% 真隨機 `SHARD_TWO`；v0.8.4 從「蜃碎片」改名，殘體一律叫「某某殘體」、量詞「塊」，舊存檔讀進來 `RENAMED` 一併改），九塊加海水瓶三、淡水瓶一（v0.8.2「熬」四點）在火旺的鼎裡熬一顆蜃珠、八成三成（`brewPearl()`、`PEARL_*`；成了四個空瓶退回，不成炸了瓶都碎、退殘體、困難只退八塊）；帶蜃珠到青龍兩格內按 E 求教（`askAzure()`、`p.azure`）：魂環亮起青龍那三分之一（v0.8.2：小龍小虎雛鳳不是生靈，是膽氣環外一圈 `#soulring` 的三分之一，舊存檔求教後跟著的小龍化進魂環）、水性（落水倒數慢四分之一 `SWIM_AZURE`）、孤帆方舟自己回命兩日回滿（停著的也回、睡覺跳過的也算，`SHIP_MEND_DAYS`、`mendShips()`）；舊存檔有龍而沒求教過的，讀進來龍回東海、換一片青鱗；囊滿了放不下的青鱗蜃珠用小囊（地上的「囊」，`world.bags`）擱在最近睡過的床邊（`stashItem()`、`p.bed`）

## v0.8.4 四方地界

**v0.8.4 四方地界**：種子照舊隨機，紙的四方照規則種（`G.zones(seed)`、`ZONE_DEFS`、`zoneAt()`、`zoneTile()`，位置寫成 `WORLD_R` 的比例）——東龍淵（0.48R，青龍，方圓 49 格是水，`azureAt()` 就是它的中心；v0.8.24 起離中心 15–20 格那一圈有一到五個小礁，每個 4–10 格，`G.reefs()`／`dragonReefs()`）、洞庭（0.8R，修蛇，方圓 49 格淡水湖＋一圈礁四個口子），西虎嶺（白虎）、桑林（封豨），南丹穴（朱雀）、青丘（大風，島邊一片澤），北玄洲（玄武），陸的島心方圓 38 格保證走得上去；西北不周山（−0.68R, −0.68R）方圓 120 格山地（v0.8.5 使用者從 150 改成 120；`solid` = r − `PEAK_MARGIN` = 102 格內保證陸地），盆地＋一圈山、東南缺口，外島碰到併進來；找地方避開外島（`isleClear()`，五百種子從沒 `forced`），只在海上種地，所以舊存檔不記生成版本；第一次到一處膽氣 +10（`enterZone()`、`p.zones`、`ZONE_TEXT`）、狀態列與船上寫地名（`placeName()`／`zoneName()`）、大地圖寫到過的；舊存檔讀進來說「紙的四方」（`p.zoneNews`）

## v0.8.5 白虎這一路與傷害分質

**v0.8.5 白虎這一路與傷害分質**：一切掉命的傷害走 `hurt(dmg, kind, src)`（力震窒心溺灼，`kindMult()`：力算衣甲 `takenMult()`；震衣甲不減、台棧船上不受 `quakeSafe()`、白虎抗震 −25% `RESIST`；灼不打折），記 `p.lastHit`；死在神獸魔王共工手上（`src.big`、五息內、死因傷）膽氣只減一半（`BIG_DEATH`、`p.deathKeep`；v0.8.13 起只減四成，`BIG_DEATH`=0.6；v0.9.65 起看難度 `DIFF.*.bigKeep`）；鑿齒（字「齒」，v0.8.6 起命 650、一撞 21，`src/entities.js` 的 `TOOTH_*`、`inFront()`／`shielded()`／`faceTo()`，`ents.toothP`=1/100、`game.toothLand()` 只在島心在本島以西 300 格外（v0.9.5 起 `TOOTH_WEST`=190）的外島、正面打 `TOOTH_SHIELD`=0.1）斃之得鑿齒殘體一或二塊；虎符（`castTally()`：鑿齒殘體 9、鐵 3、鎢鋼 1，火旺的鼎，八成三）；白虎（`game.tigerAt` 虎嶺島心、四十格內現身、沒帶虎符六格內每十息嘯一聲是震 `TIGER_ROAR` 4／6／8、`askTiger()` 求教得 `p.bai`、魂環虎魄）；煙霧測試開頭把 `ents.toothP`、`ents.harpyP` 設 0

## v0.8.6 朱雀這一路

**v0.8.6 朱雀這一路**：心直接打愜意（`hurt()` 裡 `kind === '心'`）、懼 `p.fearT` 出不了手（`afraid()`）；燧石（tile「燧」，`src/glyphs.js` 的 `FLINT_BEACH`=1/120 海邊沙礫帶、`FLINT_ROCK`=1/80 火島岩地，只在新地、外島、地界；`src/game.js` 的 `FLINT_P`=1/50 用鎬鑿石山磊岩）；火蝕（配方 `huoshi`：燧石、火把、油脂一份）；蠱雕（字「雕」，命 520、一抓 16，`src/entities.js` 的 `HARPY_*`，`ents.harpyP`=1/100、`game.harpySky()` 本島以南 300 格外（v0.9.5 起 `HARPY_SOUTH`=190）、`harpyCry()` 心 4／6／8＋懼 1.5 息）；信物煉法併成 `TOKENS`／`castToken()`／`tokenNeeds()`（虎符、朱羽：蠱雕殘體 9、精煤 1、火蝕 1）；朱雀（`game.birdAt` 丹穴島心、沒帶朱羽五格內飛開 `PHOENIX_AWAY`、`askPhoenix()` 得 `p.zhu`、魂環鳳翎、氣順）

## v0.8.7 封豨與戰鬥的規矩

**v0.8.7 封豨與戰鬥的規矩**：`src/game.js` 的 `BOSSES`（封豨的地界桑林方圓 100）、`askBoss()`（`#bossask`，進去／先不，`p.inBoss`、`bossOut`）、`startFight()`／`spawnBoss()`／`p.fight`（存檔帶封豨的命與位置、`lockT`／`guardT`）、`inBossFight()` 鎖難度、逃跑（v0.8.7 膽氣減三重；v0.8.9 改成認輸 `surrender()`，見下）、`bossHit()`（簡單一般鎖血 `GUARD.lock` 3／1.5 息一場一次，鎖完 `callGuard()` 神獸擋 `GUARD.guard` 10／6 息、`GUARD_REGEN`=4（v0.8.9 起只有同一屬性的神獸），靠了就不算獨力）、`bossDown()`（`p.bosses`、`p.feats`、`SOLO_BUFF` 0／6／15／30%）、`bossBar()`（`#bossbar`）、見聞錄「大魔王」「成就」；`src/entities.js` 的 `HOG` 與 `hogFits()`／`hogToward()`／`hogTimers()`／`hogAct()`、`hogRect()`／`rectDist()`（封豨二乘二、命 3000：撞 20、豕突 40、拱地震 22、荐食回 5%、群豕兩頭野豬）

## v0.8.8 自查與玄武取經

**v0.8.8 自查與玄武取經**：玄武（字庫「玄武」，`game.turtleAt`／`turtleZone` 玄洲島心，四十格內現身、不動；畫成大字「龜」與繞著轉的「蛇」）兩格內按 E（`askTortoise()`）；第一次見（`firstTalk()`、`p.xuan`）講紙為什麼歪、立起**惜字亭**（字「亭」，`placePavilion()`、`p.pavilion`：出生點 3–12 格、底稿與現在都是草土花、四周八格走得過），面向它按 E 許願（`wishAt()`／`makeWish()`、`p.wish`、`WISH_TEXT`、膽氣 `WISH_COUR`=20）；取經（`jingTalk()`）是試煉（`startTrial()`、`p.trial` 不存檔、`trialTick()`）：照要去打的那隻吐墨影（`JING`：封豨卷、豨影命 30%＝900、傷 ×0.5、招式照真身，實體是帶 `shade`／`max`／`k`／`den` 的「豨」，群豕叫來「豕影」），斃了（`shadeDown()`）才取到：珠 `p.jing[slot]`='got'、`p.scrolls`、膽氣 `JING_COUR`=60；走出玄洲 `JING_EXIT`=6 格散了不罰；珠照斃大魔王的順序用（`jingSlot()`），`bossDown()` 時沒取就 'miss'、`p.puppet`+1；進地界視窗 `jingNote()` 紅字提醒；說話視窗 `talk()`／`talkPick()`（`#talk`，數字鍵、Enter／E、Esc）；見聞錄「經卷」「願」；舊存檔已斃封豨的第一顆算取過（`p.jingOld`）。自查修的：豕突冷卻（v0.8.7 被註解吃掉半行）、毒咬震與聲、棉麻長回棉麻不長成樹（`src/world.js` 演替）、挖空的礦寫回石岩礫（`SPENT`、`rewriteBlank()`）、囊滿多出的擱腳邊小囊（`giveNear()`、`dropSack(entries, here)`、取水 `swapOk()`）、重磨那列照實際料寫、`indoors()` 要站陸地且四周有人造磚門窗墟（海上不算屋裡）、蠱雕與惱鷹抓不進屋（`roofed`）、台邊撞擊不算小魔王與飛的（`platformRecoil`）、死畫面讀檔不再死第二回（存 `dead`／`deadText`、`showDead()`）、`p.bossOut` 存檔（舊存檔在地界裡按先不就走出前不再問）、渡海開新島先 `frozen`、遠海死了荷包落在出生點附近空地不蓋舊的、死因看半息內那一下（`deathCause()`）、魔王戰死了東西用小囊送回床邊、戰中與試煉中不能睡、身下船的首骨跟著換日長挪、櫃與小囊裡的散油疊船照 v0.8.3 改

## v0.8.9 取經的規矩（使用者定）

**v0.8.9 取經的規矩（使用者定）**：取經只是不讓大魔王變強——這一輪（`jingSlot()`）沒取經就按「進去」（`bossYes()`），`p.bossBuff` 加一層（`BUFF_STEP`=0.1，照最初的數值加不連乘，`buffK()` 乘命上限 `spawnBoss()` 的 `max` 與 `bossHit()` 的傷害；`p.roundPenal` 一輪只加一次；永久累積），珠 'ask'（墨黑問號），`p.bound` 指定先斃這一隻：別隻打不死（`wrongBoss()` 命鎖在一點、橫幅）、玄武不給取經；視窗 `jingWarn()`「確定要進去？」（v0.8.11 起「此去無經，當真要闖？」）；**認輸**（`surrender()`，暫停面板 `#pause-flee` 按兩次 `fleeButton()`，原本叫逃跑）膽氣剩 `SURRENDER_KEEP`=0.8、神兵耐久掉上限的 `GOD_WEAR`=0.2（**v0.8.13 使用者定：膽氣剩 0.7、神兵耐久掉當下的兩成**；認輸與死共用 `cancelRound()`，死了也取消這一層），取消這一層與指定、抹掉問號，還在地界裡就送回 `p.bossOut`（記 `sail`）；走出地界不算認輸（`leaveGround()`、`fight.away`：魔王回窩養傷、戰事掛著、難度照鎖）；頂著加成斃了打叉、`p.puppet`+1、成就寫加成；護駕只有同一屬性的神獸（`BOSSES[].guard`、`guardOf(id)`、`GUARD_NAMES`：修蛇青龍、封豨白虎、大風朱雀）；封豨 `noPlatform`：台擋不住（`quakeSafe(noPlat)`、豕突不再撞暈）；戰利品 `BOSSES[].trophy`（封豨豨牙，`p.trophies`，不佔囊，`jingTalk()` 給玄武看）；惜字亭許過願九塊任意殘體換兩塊鎢鋼（`SHARD_KINDS`、`BURN_SHARDS`、`BURN_TUNG`、`burnPlan()`／`burnAsk()`／`burnShards()`）；蠱雕啼 `HARPY_CRY` 3／5／7、懼 `HARPY_FEAR` 1.5／2.5／4；馴鷹啄鑿齒看盾、不追天上的蠱雕；走不到的碑開路（`G.stelePaths()`、`world.stelePaths`，山成石、水成沙，蓋在底稿）、漠島綠洲雪島溫泉保證（`G.isleWell()`），`gen-check` 一併查；不周山地界 150（共工未做）

## v0.8.10 測試服與大魔王的時限（使用者定，先只在測試庫）

**v0.8.10 測試服與大魔王的時限（使用者定，先只在測試庫）**：`src/server.js` 的 `window.XIEYI_SERVER` 定這一份是哪一服——測試庫 `{ name: '測試服', test: [6, 7, 8] }`、正式庫 v0.9.2–v0.9.19 是 `{ name: '正式服', test: [8] }`，**v0.9.20 上線時使用者定：正式服不帶測試格（無敵存檔），`test: []`**；不是測試格的格子裡留下的測試存檔起始頁標「測試 · 不能接著玩」、繼續鈕停用，Enter 與換難度後的接著玩也不讀它，只能匯出或刪（`boot()` 的 `stray()`）；上線時這個檔案不覆蓋，測試格（`game.test`、`TEST_SLOTS`、`testKit()`／`fillTest()`）錦囊用滿、囊另多 `TEST_BAG`=30 格（v0.8.14，共六十二格，`slots()`）、送神兵（v0.8.25 起三件，`p.testKit`=2）、膽氣 `TEST_LEVEL`=99 顯示 ∞（山海衣攻擊階照卅一重）、數值常滿不會死、`hurt()` 只記不扣、能疊的東西一進囊就是無數個（`infOk()`／`addInf()`／`infOf()`、`s.inf`、`num()`，櫃裡也是）、鼎灶一律成、不掉耐久，存檔帶 `test`、起始頁標「測試」、測試格不抄到正式格，單檔標題加「 · 測試服」（`build-single.py` 讀 server.js）；命照難度加 `DIFF.*.bossHp` 1.12／1.25／1.45 四捨五入到百（`bigHp()`，小魔王在 `ents.add()` 照 `MINI_BOSS`；封豨底數 3000 → 2000），神兵 `DIFF.*.godDmg` 1.03／1.04／1.05（`godDmg()`）；時限 `DIFF.*.bossT` 連續在外 2100／1800／1500、累積 3360／2880／2400、一場 8400／7200／6000 息（`bossTimes()`／`bossClock()`、`fight.awayAt`／`awaySum`／`warn`，到了 `surrender(why)` 判負），死在戰中 v0.8.10–v0.8.11 算同一場，**v0.8.12 使用者定：死了不算同一場**（`die()` 走 `endFight()`，加成與指定照樣留著），戰事掛著在外睡得著；經卷認一隻 `p.jingFor`（`gotJing(id)`、取錯經卷「貌似取錯經卷了」（v0.8.11 起「此卷非彼卷」）），沒取經或取錯要按兩次（`bossNeedsArm()`／`bossArm`）；影子 `SHADE_K` 六成九成（`pickShade()`、`p.shade9`、`p.jingCour`），影子不取人命 `trialSave()`、鎖命 `TRIAL_LOCK`=15（`p.trialLockT`，`inGround()` 走進地界就不算）；魔王與四象的設計稿在 `docs/BOSSES.md`（玄武偶就是影子，v0.8.33；究極試煉（立極）、玄甲、共工、還願 v0.8.34–v0.9.10 都做了）；殺虎豹狼 16% 真隨機得首骨，放船頭鎮船（孤帆兩個、方舟五個，各鎮各的、到期風化）；船分孤帆（一乘二、命 120）與方舟（二乘三、命 420、鎢鋼二、船速只有孤帆的六成），修船回四分之一、第 n 次要 n 塊木板；海上的蜃會撞船、吐海霧，船毀了六十息內游上岸否則溺死；不滿卅一重出海先問（敬勇者之無畏，建議帶神兵）；沒解決的蜃讀檔散掉、膽氣減五重；命飽暖力愜六條數值加膽氣；膽氣八重造船渡海，十六重五件衣甲穿齊、其中至少一件鎢鋼護具即山海衣，卅一重可鑄九閽鳴雷（陸上）與燭龍焚溟（海上，海中之物全傷、陸上天上減半）；山有煤鐵，鐵可打甲、鍛鋼具；鐵礦脈二十五分之一（真隨機，`trueBonus`；v0.8.29 使用者從十八分之一改）出鎢礦、鑿掉的鐵礦脈七到十日（真隨機）後原地長回來、那時那格得是石草白紙不然作罷（v0.6.10，`src/world.js` 的 `ORE_DAYS`／`ORE_BACK`／`ores`／`addOre()`／`regrowOres()`／`oreBlocked`）、鐵礦比 v0.6.2 多 8%（`IRON_P`=1.08 零星礦脈、`IRON_RING` 礦叢外圈；煤不變）；修鐵器（鐵甲盔靴、鋼具）同一件第 n 次用鐵 1、2、4、8，鎢鋼器用鐵1、鐵2、鐵3+鎢鋼1、鐵6+鎢鋼2，之後照最後一檔（`IRON_FIX`／`TUNG_FIX`、`fixCost()`、件上的 `rg`；石具照舊石子 1、2、4、8），精煤煉鎢鋼，鎢鋼具與甲更強；錦囊擴囊；棉麻草織漁網，四小成中、四中或十三小成大；v0.5.1 起是撒網：拿著網走到水邊，水上浮出淺色網影（面前不是水就往身旁找），按 F 瞬間撒出、網影裡的魚全收，耐久小 30／中 90／大 240、一網網到 0／1／2／3 條以上各耗 1／2／4／7、到零破了撒不出，製作欄「加固」用棉麻各 1、2、4、8 回滿；魚愛在淺水游，v0.6.10 起附近的魚多八成、野鷹多兩成五（`FISH_RATE`=1.8、`EAGLE_RATE`=1.25，`src/entities.js` 的 `spawnCaps()`：魚上限平均 14.4、每回八成機會多刷一條；鷹每回五成、上限平均 2.5）；v0.6.10 起簡單餓得慢兩成（`DIFF.*.hunger`=0.8，睡一覺的 −12 也乘）、地上的燈照六格（燈塔十格，只動照亮的範圍，魄的三格規則不變）、稻草人守四十五天（前半十格、後半七格，續上最多六十天，`src/world.js` 的 `SCARE_DAYS`／`SCARE_CAP`）；舊存檔下在水上的網照舊取魚、收回成撒網；燃料煤 150、精煤 900、木 105、竹 60、棉 75、麻 70、果 45、草 30、花 25、棧 90、舊布衣 50，火最多存 999 息（添了會超過不給添），灶裡四格柴架（「存」整疊擺上、點一格燒一個，拆灶跟著回囊）；飽暖力都九成以上愜意不掉、每息回 0.1×倍率；彈弓（木二麻三，具欄，E 射面前九格內最近的獸一顆石子、一下六、磚石山灶擋，被打的獸惱二十息、七格內不管光與晝夜直撲過來）；台（磚六石四、耗力十二飽八）與階（磚二石二、耗力六飽四）：台要從階上去（人獸都一樣，`climbOk()`），v0.6.8 起獸也上得來、在階台上腳步慢半倍（`STAIR_SLOW`，兩者標 `stair` 不再是 `gate`），台上石子越得過磚，從台下撲上來的獸掉命上限一成、慢五息；一山不容二虎，兩隻虎相距至少十二格；雪域（離雪五格內）待過五息越來越冷、屋裡灶邊不怕，吃烤的東西得熱氣九十息、累積一百五十、有熱氣時凍不傷命；三種難度；死落荷包（膽氣減六成、耐久對折；v0.9.65 起剩幾成看難度 `DIFF.*.keep`，逍遙原地復活）；鼎煉丹加命上限；野果不分堆、每顆各記日數、先吃陳的；起始頁八格存檔（一排四格），每格寫島號、難度、第幾日（v0.6.10 起不寫第幾夜）、膽氣第幾重、死過幾次、存檔時刻（不寫睡過幾夜），覆蓋與刪都要按兩次；殺龜愜意減三十；霧障會動（v0.6.4 起連續地飄，每息約六分之一格；十格內有光就躲、沒光隨風）；磚與門圍起的小屋不生生靈、除玩家外誰也進不去，多小才算看難度（獸／魄：簡單 28／18、一般 18／8、困難 10／擋不住）；廿二重起膽氣只從斃敵對生靈得來，斃敵白日八成、夜裡加半成；五條數值不到五成外框每兩秒閃一下黃、不到四分之一每秒閃一下紅並彈窗一次（困難只閃）；櫃連東西一起拆、重放東西還在，裝著東西的櫃也放得進別的櫃（v0.6.8，拿回來東西還在）；面向灶按 F 開灶的界面；面向鼎按 F 開鼎的界面（v0.8.14，`openDing()`／`buildDing()`／`dingFuel()`／`dingMake()`／`tickDing()`、`#ding`：添柴、煉丹、熬蜃珠、鑄虎符、煉朱羽；v0.8.15 鼎也有四格柴架，灶鼎共用 `shelfStore()`／`shelfBurn()`／`shelfRows()`，拆鼎帶著走）；**面前是灶、鼎，不管手上拿什麼 F 都先開它，轉開不正面對著了才處理手上的東西**（v0.8.15 使用者定，提示列也先寫開灶開鼎）

## v0.8.16 修蛇（使用者定）

**v0.8.16 修蛇（使用者定）**：`BOSSES['修蛇']`（洞庭方圓 120、`water`、護駕青龍、修蛇骨、蛇肉八）、字庫 `修蛇`（命 2400，照難度 2700／3000／3500），`src/entities.js` 的 `SNAKE` 與 `snakeAct()`／`snakeTimers()`（頭＋六個 `tail`，只在水裡；咬力 18；潛蹤冒泡撞船 25；長蛇纏舟 4 息船動不了每息 8、頭 ×1.5；吞象三格寬四格長溺 30、岸上離水兩格；半命起毒涎照蛇毒，`poison(…, by)`／`bossPoison()` 算魔王的傷），打尾 ×0.75、半命以下 ×0.25（`snakeK()`），`seaFolk()` 燭龍焚溟全傷；方舟在修蛇地界裡命上限三分之二（`ARK_CAP`、`shipMax()`、`capArks()`），一場最多三艘船（`SNAKE_SHIPS`、`fight.no`／`ships`、船上的 `fid`、`fightShip()`）；修蛇卷 `JING['修蛇'].sea`：蛇影在玄洲岸邊的海上（`JING_SEA`=26）；`p.bossOut` 要在所有地界外才記

## v0.8.17 船（使用者定）

**v0.8.17 船（使用者定）**：船身是一塊長方形（左上角 `x0`、`y0`，`dir` 'v' 南北長、'h' 東西長；`World.shipDims()`／`World.shipDir()`、`world.shipFootprint(kind, x0, y0, dir)` 第一格是左上角也是 `world.ships` 的鍵），放船要面前三乘三都是水（`frontBlock()`、`shipWater()`：淺水深水湖河池都算、灘不算），船頭朝面前（`frontShip()`：面朝東西就東西長，南北或斜著南北長）；走上停著的船或面向按 E 上船（`doBoard(rec, at)`，站上的那格就是在船上的位置）；在船上 WASD 是人在船身裡走（`onDeck()`、`pass()`），1 左 2 上 3 下 4 右開船（`SHIP_KEYS`、`shipStep()`，不轉向），走上岸就下船、船停原地（`parkShip()` 先停原地）；數字鍵不再選囊格；落水撐船你那格當船尾（`sternShip()`）；認輸送回時船跟著挪（`jumpTo()`）；舊存檔在船上的照錨點補船身（`shipNow()`）

## v0.8.18（使用者定）

**v0.8.18（使用者定）**：孤帆二乘二、方舟三乘三（舊存檔停著的船照新大小重停 `world.resizedShips`，停不下的收進囊 `world.lostShips`）；面向停著的船再按 F 收回囊裡、船上靠了岸按 F 連人帶船收回，船身旁邊要有站得住的岸才收得回（`stowShip()`、`landBeside()`），囊裡那一欄帶 `ship`（命、首骨、修過幾次，`newShipFrom()`／`takeStack()`）；漲潮淹了的灘過得了船（`shipWater()`），退潮那一刻壓在沙洲上的船瞬移到最近的水（`tideShips()`），灘還原成灘；果走路 1.0；囊格不寫數字

## v0.8.19（使用者定）

**v0.8.19（使用者定）**：船不佔囊，右下角船艙 `player.hold` 最多 `HOLD_MAX`=3 艘（身下那艘不算；`isShip()`，`addItem`／`canAdd`／`count`／`removeItem` 遇到船走船艙），`buildHold()`／`#hold` 寫命、首骨、修過幾次，點選或 B（`cycleHold()`、`p.holdSel`）、正對著水按 F 放下水（`launchShip()`／`launchWater()`：斜著不放、漲潮的灘不放）；靠岸只看共邊（`landBeside()` 上下左右），上下船不能斜著跨；收船先問（`askTake(t, '舟', onYes, text)`）；修船 `SHIP_FIX`（孤帆四次、方舟三次，修回九成／八成五，困難七成五／七成），船上按 C 製作面板第一列，舊存檔（沒有 `shipFix`）修過幾次歸零；7、8、9 各拿一件神兵（`drawGodN()`）；深水上、船頭有獸首骨鎮著時船快 `DEEP_SAIL`=1.8（v0.8.20 使用者改：原本是海裡沒有蜃；還沒斃的大魔王地界裡不算，`inBossLand()`）；大魔王命條（`bossBar()`）名字旁不寫尾、鬃、泡，紅條照命的比例縮短、斃了歸零停兩秒（`bossZero`）、要先斃別隻時寫原因變墨色（`.wrong`），玄武四顆珠 16 點（v0.8.20 使用者定）；一場戰事掛著時進不了別隻的地界（`busyGround()`，v0.8.20）

## v0.8.21（使用者定）

**v0.8.21（使用者定）**：沒拿這一隻的經闖地界（`entryKind()`：jing／wrong／none）這一場加一層 `BUFF_STEP`=0.2（掛在 `fight.penal`，斃了併進 `p.bossBuff`，死了或認輸取消；`buffLayers()`／`buffK()`），沒經斃得了、珠打黑叉，拿錯經打不死（`fight.wrong`、`wrongBoss()`），紅／黑「確認」按兩次；拿掉 `p.bound`／`roundPenal`／`p.jing`；珠照魔王排 `BEADS`（封豨、大風、修蛇、共工），`beadOf(id)`：''／held／fightJing／won／fightNo／miss；魂環是斃大魔王的戰利品 `RING`（修蛇龍魂、封豨虎魄、大風鳳翎；只求教過是淡色 `q1`／`b1`／`z1`）；每一回斃了都記成就（難度、加成、獨力或護駕、無經）；試煉每個黑叉影子加 `TRIAL_STEP`=0.3（`trialK()`、實體的 `tk`、`shadeK(e)`），有黑叉只給九成、一卷最多 `TRIAL_TRIES`=3 回（`p.trialTries`）；戰事掛著時玄武不給取經；命條歸零停 `ZERO_MS`=5000、小魔王命條 `miniBars()`（`#minibars`，二十格內最多三條，三分之二長）；`attack()` 打不中自己的寵物；孤帆一乘二、方舟二乘三，`shipStep(dx, dy, want)` 照方向轉身（以人那格為軸）、兩鍵斜著開 `shipDiag` 隨機定向，落水撐船 `deployPlan()` 擺向隨機；船的介面 `openShipUI()`／`buildShipUI()`（`#shipui`，船上 C），首骨 `mountSkull(rec, name, st)`／`unmountSkull()`（拿下的帶 `dur` 剩幾日）；深水加速另要 `seaNear(SEA_CLEAR)` 為假，蜃被首骨嚇到 `SKULL_SCARE`=8 格外（`entities.js`）；船數上限 `shipCapList()`／`shipCapNote()`／`shipCap()`（方圓 `SHIP_CAP_R`=30 格 `SHIP_CAP`=4 艘、地界 `SHIP_CAP_BOSS`=3，照下水時刻 `t` 找最早的）；人在水裡收不了船；測試格的船不掉命 `shipLoss()`；傳送 `GATE_*`、`zoneGate()`／`isleGate()`／`gatesFill()`、`openTele()`／`teleTo()`／`doTele()`（`#tele`）、`p.gates`、tile 桑若建、配方 `talisman`（符紙）；金色的「人」`p.gold`／`drawGoldGlyph()`；共工兩條路寫在 `docs/BOSSES.md`〈十三〉；遠處指路 `nestHints()`（`NEST_HINT_R`=250（v0.9.5 起 160）或地界兩倍，`p.nestHints`，大地圖虛線圈）；蜃、鑿齒、封豨、修蛇打完一下會退開或橫挪（`entities.js` 的 `jink()`、`JINK_P`=0.5）

## v0.8.22（使用者定）

**v0.8.22（使用者定）**：試煉影子每個黑叉加 `TRIAL_STEP`=0.25（`trialK()`）；六成的影子不限次，九成的有黑叉時一卷最多 `TRIAL_TRIES`=3 回；拿錯經也斃得了（`wrongBoss()` 拿掉），斃了的那顆打黑叉、手上那一卷紅圈不變；經卷一隻只取一次、一次只拿一卷（`jingGives(id)`：手上沒卷、那隻還沒斃才給），其餘是練手（`p.trial.give`=false、`practiceWhy()`，不給經不給膽氣），拿著經斃了那隻經化作塵埃（`p.scrolls[].dust`）；求教神獸先問一聲 `learnAsk(k, grant)`（附生存之道、成就鈕，`openFeats()`、`#j-feats`、成就頁那句「誰都不靠、只靠自己」），領了魂環那一段多一顆十字星（`#soulring.sq/.sz/.sb`、`.star`，不再淡色）；魂環三段留缺口；`#jingbeads` 從魂環拿下來，自成一排（`.pill`），第四顆隔開，是共工 `lastBead()`（''／ask 灰問號 `ringsAll()`／trialOn／got／'fightNo blink'）；「服了？服了！」另要全程困難 `p.hardOnly`（開局是困難才 true、`changeDiff()` 換別的就 false、存檔帶著、舊存檔是困難先算）與一顆十字星都不拿，開局困難的說明與成就頁各暗示一句；共工公式（1 + 黑叉 × 0.2）× 1.2^缺席（缺席 = 黑叉 + 1，拿了共工經就不乘）寫進生存之道；神兵在製作欄「神兵」那一類最上面一件一列「修」（`godsOwned()`／`godFix(s)`）；橋與棧併成「棧」（`DB['橋']` 拿掉，棧搭得上淺水、灘、河、沼，木板不再鋪棧，舊存檔地上與囊櫃裡的橋改成棧）；#companions 往下挪到 404

## v0.8.23（使用者定）

**v0.8.23（使用者定）**：手上有一卷又要取別卷，玄武先問要不要換（`canSwap()`／`swapAsk()`，第一個鈕是不換），換了手上那一卷記 `lost`、再也取不回（`jingTaken()`）；共工的加成 `gongK(jing)` = (1 + 0.2 × 黑叉) × 1.2^(拿了共工經 0、沒拿黑叉 + 1) ＋ 獨力加成 `SOLO_BUFF`（相加不相乘），見聞錄成就那段寫出來；第四顆珠 `p.gongLost`（'none' 沒拿經被共工擊敗只有第四顆退回小灰點，'jing' 拿著經被擊敗紅問號不變）；起始頁難度下面一直有暗示 `#diff-hint`、全程困難的存檔要換難度時暫停面板蹦 `#pause-diff-hint`（`diffHint`）、成就頁 `teaseHtml()` 列條件（○●✕）；船上 C 輪著按：船的介面 → 隨身製作 → 回遊戲

## v0.8.24（使用者定）

**v0.8.24（使用者定）**：有黑叉時九成的影子，三隻大魔王的卷各 `TRIAL_TRIES_BOSS`=10 回、共工的究極試煉 `TRIAL_TRIES`=3 回（`trialCap(id)`）；方舟放灶鼎的提案取消，改在龍淵種小礁（第一格一定是沙、放得了灶鼎，`gen-check` 查一到五個、四到十格、都在那一圈、彼此隔水）；大地圖放大縮小（`g.mapZoom` 第幾檔、每檔範圍減半、最近 `MAP_MIN_N`=24 格見方、一格大過 `MAP_GLYPH_PX`=12 點寫字、`g.mapPan` 拖曳或方向鍵挪、`zoomMap()`／`panMap()`／`mapZoomMax()`；＋／−、滾輪、`#map-in`／`#map-out`）

## v0.8.25（使用者定）

**v0.8.25（使用者定）**：小礁二到五個（`REEF_MIN`=2）、彼此隔五格水（`REEF_GAP`=5，兩礁最近的兩格橫豎斜都隔五格以上）；大地圖放到最大只看得見方圓三十格（`MAP_VIEW_R`=30、`MAP_MIN_N`=60，圓外蓋紙，一格大過 `MAP_GLYPH_PX`=10 點寫字）；存檔寫不進去跳提醒（`saveFail()`，一連串只跳一次、五分鐘再提；「回到主頁」存不進去要按第二下），存檔瘦身先放著；**畢方**（字「畢」，`src/entities.js` 的 `BIRD`、`birdHop()`／`birdAct()`，`ents.birdP`=1/100、`game.fireIsle()` 只在火島陸上；命 600、啄 14、一跳兩格，落腳起訛火 `falseFire()`，鳴 `birdCry()` 你身邊三處 `FIRE_MARK_T` 息後燒，`fireTick()` 踩上去灼 `FIRE_BURN`=3／息、`FIRE_T`=7 息熄；斃之畢方羽一或二根，不是殘體）；**對空神兵青冥落羽**（tool「弋」，v0.8.25–v0.8.31 是「矰」，鍵 9，配方 `skygod`：畢方羽六、鎢鋼三、竹六、麻布三；`skyTarget()`／`bowShot()`：面前 `BOW_RANGE`=10 格，天上之物 `skyFolk()`（蠱雕、大風、野鷹）全傷、陸上海中 `BOW_GROUND`=0.1，射中天上的繳住 `BOW_TIE`=2.5 息、`BOW_TIE_GAP`=10 息內不再纏；九閽鳴雷打天上之物也減半；舊的測試格補一件，`p.testKit`=2）；**大風**（`BOSSES['大風']`：青丘方圓 100、`sky`、護駕朱雀、風羽、肉八；字庫 `大風` 命 1600，照難度 1800／2000／2300，再乘陸海比 `windK()`＝1 − `WIND_SEA_CUT`(0.14)×青丘地界原始地形的海佔比；`src/entities.js` 的 `WIND` 與 `windFresh()`／`windTimers()`／`windAct()`／`windStep()`／`galeCells()`、`aloft()`：sky／dive／perch／rise／tied，天上時 `at()`、`beastAt()`、`rectDist()` 都搆不到，只有彈弓與青冥落羽；俯衝抓 18、入木三分 `windClaw()`：一分鎖喉 `bossChoke()`（窒 `p.chokeT`／`chokePer`／`chokeBy`，`chokeTick()`：力每息掉、愜意掉一半，力光了照力盡掉命，不能吃 `useItem()`、不能睡 `sleep()`）、二分懼 1.5、三分深懼 3；扶搖 `windWhirl()` 拋三格、亂 `p.confuseT` 2.5 息（`handleMove()` 方向鍵轉九十度、點的路走不成）；摧屋拔木 `windGale()` 九格長三格寬，人造磚門窗墟吹兩下、樹拔成土、人推開兩格、船上打船，躲屋裡撲不下來改吹屋子 `windRoofed()`、冷卻減半；命剩一半起飛沙走石 `windSand()`，屋頂擋得住 `roofedNow()`）；大風卷 `JING['大風']`（`sky`，風影在玄洲的天上，`JING_LATER` 清空）

## v0.8.26 海上多陸（使用者定：海上航行太悶；舊存檔都保留，只在新開存檔上更新地圖）

**v0.8.26 海上多陸（使用者定：海上航行太悶；舊存檔都保留，只在新開存檔上更新地圖）**：生成分版本（`world.gen`、`G.setGen()` 在 `new World()` 之前叫、`G.GEN_NEW`=2；沒寫 gen 的舊存檔照第一版、存回去也是第一版，新開的島含渡海開的新紙用第二版，換版本清外島孤嶼地界的快取）；第二版外島大一些（`ISLE_R2` [28, 72]、上限邊距 ÷ 1.25，位置種類照舊、不比第一版小）；開闊的海上散著**孤嶼**（`skerryAt()`／`skerryOf()`／`skerries()`／`skerryTile()`，`SKERRY_CELL`=40 一小塊、`SKERRY_P`=0.7、半徑 `SKERRY_R` 2–12、淺水 `SKERRY_SHOAL`=4；離本島方框、紙邊、地界與戰場隔 `SKERRY_GAP`=14、離外島範圍隔 `SKERRY_NEAR`；林石草泉四種 `SKERRY_KINDS`，泉嶼島心是池、半徑不到 `SKERRY_SPRING_R`=5 改草嶼；石嶼煤六分鐵二分），沒有名字、不長膽氣、不立傳送點，狀態列寫「孤嶼」（`placeName()`）；`ZONE_DEFS` 加 `ground`（大魔王的戰場半徑，照抄 `BOSSES[].r`，冒煙測試對得上）；整張紙陸地 4.1% → 8.1%、孤嶼平均 1873 座；`gen-check` 兩版各查（第二版另查孤嶼、本島兩版一格不差）

## v0.8.27 大陸與島（使用者定）

**v0.8.27 大陸與島（使用者定）**：第三版生成（`GEN_NEW`=3；v0.8.26 開的存檔照第二版）整張紙約四成是陸地（大陸場 `contRaw()`、門檻照分位數 `contTheta()`、`CONT_LAND`=0.385；本島四周 `HOME_SEA` 240–380、紙邊、地界與戰場外 `CONT_MOAT`=22 壓成海；八十座島平均 40.7%，不連外海、二百格以下的小水算陸），地域 `siteAt()`／`regionAt()` 分大漠火山川原雪原青野（地貌 `kindTile()`，五種一定都有 `siteFix()`；大陸上的鐵只留三成 `CONT_IRON`=0.3（v0.8.27 先兩成、v0.8.28 五成、v0.8.29 使用者定三成），免得鎢鋼不值錢），陸塊 `masses()`／`massAt()` 一千二百格以上（`MASS_MIN`）才有名字、膽氣、傳送點：第一次登上膽氣 +10、跳取名框（`landMass()`／`askName()`／`nameOk()`、`#namebox`、`p.masses`／`massOrder`／`massNames`，預設十洲三島）；傳送點網 `gateNet()`（生成時擺好：陸上兩兩 ≥ `GATE_LAND_MIN` 260、最近 ≤ `GATE_LAND_MAX` 350；海上兩兩 ≥ `GATE_SEA_MIN` 350、最近 ≤ `GATE_SEA_MAX` 500；每處地界外 `GATE_RING` 15 格一圈一到兩個；原點一棵；走到 `GATE_LIGHT`=3 格內點亮 `netGates()`／`lightGate()`，海上的畫「津」要選船；第三版地界島心不再立樹）；荷包一律落在原點附近、重生後 `PURSE_DAYS`=18 日內（不算死的那天）沒取就沒了（`world.purses`、`purseTick()`，魔王戰死也一樣，舊存檔的荷包沒有期限）；神兵一樣一把（`godWhere()`：身上囊櫃地上的囊與荷包裡還有一把就鑄不了）；`gen-check` 三版都查

## v0.8.28（使用者定）

**v0.8.28（使用者定）**：陸塊與傳送點不打字取名（敏感詞），從 `G.namePools(seed)` 挑（生成時數出要取名的陸塊、陸上、海上傳送點各幾個，各備 max(數目 + 12, 數目 × 1.5) 個地名，三池不重複；陸塊先放十洲三島；地界地域外島種類本島原點孤嶼的名字不出）——取名框 `askName(req)`／`nextName()`／`nameChoices()`／`namePage()`／`nameMore()`／`nameOk(i)`，一批 `NAME_PICK`=8 個、數字鍵挑、`0` 換一批、Enter／E／Esc 第一個，排隊 `nameQueue`，讀檔補問 `nameResume()`，用過的 `namesUsed()`；傳送點的名字記 `p.gates[k].nm`（`gatePlace()`／`gateHint()`／`gateLabel()`）；每點亮一處傳送點（原點那處不算）膽氣 `GATE_COUR`=10；傳到海上先問「撐不撐船？」、船艙沒船跳橫幅「沒帶船，傳不到海上」不耗符紙；荷包合併：上一回死不到 `PURSE_MERGE`=5 日、荷包還在地上，這回的東西併進去（`pursePrev()`），一個荷包最多 `PURSE_KEEP`=3 回、多了擠掉最早那回，遺物帶 `dz`（第幾回死的），紀錄 `deaths: [{ t, z, until }]` 每回各自十八日，v0.8.27 的荷包當一回（`purseRec()`）；補存 `p.masses`／`massOrder`／`massNames`（v0.8.27 漏了）

## v0.8.29（使用者定）

**v0.8.29（使用者定）**：地名池改成古籍地名 `NAME_LIST`（v0.8.30 起陸上 189、海上 46、陸塊 57，照種子打亂，不夠才用字頭配字尾補），一批 `NAME_PICK`=12、鍵盤最上一排 `NAME_KEYS`（1–9、0、−、=）挑、空白鍵換一批；登上陸塊不長膽氣；點亮傳送點 `GATE_COUR`=6（v0.8.30 起不乘難度）、廿二重以後也給（`addCourage(n, 'gate')`）；地界外那一圈（照距離，`zoneTerr` 外 `GATE_RING` 格內）第一個點亮的傳送點叫地界的名字、不問，第二個才挑（紀錄記 `ring`）；荷包合併照死的日期比（`deaths[].day`、`deathDay()`、`pursePrev(today)`）；荷包打開分檔 `#purse`（`openPurse()`／`buildPurse()`／`purseGroups()`／`purseTake()`，`takeBag(k, which)` 與小囊的 `pickBag()` 共用；數字鍵換檔、Enter 取這一份、A 全取、E／Esc 離開）；`CONT_IRON` 0.3、鎢礦 1/25；生存之道原本還寫著 v0.4.4 以前「選中沙按 F 燒瓶」的做法，改寫了

## v0.8.30（使用者定）

**v0.8.30（使用者定）**：`NAME_LIST` 不要現實地名（現在還在用的山名、城縣名、湖海河名都拿掉），陸上 189、海上 46、陸塊 57 分開建庫；點亮傳送點固定 +6、不乘難度（`addCourage` 的 `'gate'` 跟 `'ghost'` 一樣不乘）；所有面板一打開遊戲就停（`PANELS`／`panelOpen()`，`frame()` 的 `halt`：製作、大地圖、見聞錄、生存之道、碑文、櫃、灶、鼎、荷包、傳送、船）；v0.8.29 灶裡 F 的捷徑拿掉

## v0.8.31（使用者定）

**v0.8.31（使用者定）**：對空神兵改名青冥落羽（舊存檔 `RENAMED`，具欄 `p.tools` 也改）；三件神兵的招牌特效在 `render.js` 的 `drawThunder()`（雷字、雷紋、閃電）／`drawScorch()`（`scorchMarks()` 的熔痕、入水冒汽）／`drawFeather()`（青光、落羽），畫在夜色之後

## v0.8.32（使用者定）

**v0.8.32（使用者定）**：青冥落羽手上的字（`ITEMS` 的 `tool`、`TOOL_NAMES`）從「矰」改「弋」（以絲繫矰而射叫弋；射出去的仍是矰、「繳」照舊），射出時在朝牠那一格寫「弋」（寫在腳下會跟「人」疊成像「犬」的字）；落羽改成由左往右散開、字外一圈柔光（`shadowBlur`），不再墊大一號的白字；燭龍焚溟落在水上的熔痕（`m.wet`）淬得快（冷卻 ×3.5）、一亮就淬黑，冒帶墨邊的白汽、盪開兩圈水紋，白天米色紙上也看得見

## v0.8.33（使用者定）

**v0.8.33（使用者定）**：共工的時限是大魔王的 1.25 倍；大魔王、共工、影子的一切加成只乘命與秒傷，移動距離、攻速、招式範圍都不變（`buffK()`／`shadeK()` 本來就只乘命與傷害）；原本的玄武偶就是影子、不另做（遊戲裡「將來的玄武偶多一重」拿掉，`p.puppet` 照舊記錯過幾卷）；玄甲留著、只留免傷每層 5%；第四卷（究極試煉是暫名）要另取名；共工的實作稿（數值、第四卷名字候選、玄甲怎麼算）在 `docs/BOSSES.md`〈十四〉

## v0.8.34（使用者定）

**v0.8.34（使用者定）**：第四卷叫**立極**（立極卷，《淮南子·覽冥訓》「斷鼇足以立四極」）；**玄甲**跟著斃大魔王的影子分次給——從一隻大魔王的影子身上取到經，玄武給一層（`p.xuanjia`、`xuanLayers()`，一隻一回、最多三層，練手不給，舊存檔照 `p.scrolls` 補），每層震窒心溺灼各減 `XUAN_STEP`=5%（`xuanK()` 乘在 `kindMult()` 上，力照舊算衣甲），拿了玄甲就沒有「服了？服了！」（成就頁 `teaseHtml()` 多一條）；共工實作稿 1–7 照提案定（三魂環才進不周山、護駕照模式換、海陸空招式與數值、朱髮、膽氣 400、共工做好算 v0.9）

## v0.9 共工本體與不周山之戰（使用者定，設計稿〈七〉〈十四〉）

**v0.9 共工本體與不周山之戰（使用者定，設計稿〈七〉〈十四〉）**：`BOSSES['共工']`（不周山方圓 150、`gong`、`guard: 'mode'`、朱髮、膽氣 400、不掉肉，`gongDown()` 結算）、字庫 `共工`（命 7200，照難度 8100／9000／10400，乘 `gongK()`，`bossK(e)` 把魔王的倍數收在一起）；三魂環沒集齊走進不周山被推回地界外（`gongWall()`）；進去照大魔王的問法，沒拿立極卷按兩次（`entryKind()` 只有 jing／none、`penal` 不加）；時限 `bossT(id)` 三條都乘 `GONG_TIME`=1.25；護駕照當下的模式 `guardKey()`（`GONG_GUARD` 海青龍、陸白虎、空朱雀）；`src/entities.js` 的 `GONG` 與 `gongFresh()`／`gongModeInit()`／`gongCells()`／`gongFits()`／`gongStep()`／`gongSettle()`／`gongTimers()`／`gongSurface()`／`gongAct()`：每 40–60 息換模式、本相 `shiftT`=8 息三乘三不出招（後 `hintAt`=4 息提示氵土風、`stay`=1% 不換），海潛在地裡游（`under`，身後兩格寬淖 `gongMud()`，貼身先 `dig` 1.2 息再鑽出來 `gongDig()`：溺 24、一格內力 20、3×3 淖，冷卻 9、露出 2 息）、陸三格高（吸力九格每 1.5 息拖一格 `gongPull()`，九閽鳴雷打中 `noPullAt` 七息拖不動；頭觸兩格 30 冷卻 3；隕石每 7 息三個「◎」1.5 息後震 18、焦 `burns` 20 息灼 3）、空浮在 3–5 格外（`aloft()`，力壓千鈞半徑 2、2 息後窒 4 息 `gongPress()`、冷卻 10；星移斗轉每 12 息心 6＋亂 3 `gongStars()`；畫面斜三度 `tiltTick()`／`unTilt()`，滑鼠點與指的格子照轉回來的座標）；兵器成數 `gongTake(e, tool)`（`GONG_GOD` 海焚、陸鎚、空弋；對的 1、錯的 `GONG_WRONG`=0.3、凡兵 `GONG_IRON`=1/3；本相時要換成的那個 `GONG_SHIFT_RIGHT`=1.5、凡兵 `GONG_SHIFT_IRON`=0.1），近身、彈弓、九閽鳴雷、燭龍焚溟、青冥落羽都接上；淖（`mud`、`mudAt()`／`mudSet()`／`onMud()`，`MUD_T`=12 淖、`MUD_DRY`=6 泥，只畫在上面、地不改、不存檔）：慢 `MUD_SLOW`=0.35、兵器 `MUD_ATK`=0.75、命 `MUD_HURT` 每息 1／2／3、離開 `MUD_REST`=2 息重算，走 `bossHit(…, quiet)`；`gongTick()` 每幀倒數，共工不在了淖焦全散；命條旁方框 `#bossbar-mode`（海陸空，換模式時「？」）；斃了第四顆珠 won／miss、成就「立四極」寫難度、共工 +%、獨力或護駕、無經；全程困難、一顆十字星都不拿、三隻都無經、沒披玄甲、沒拿立極卷斃共工就是「服了？服了！」（`p.gold`，成就另記一條）；被擊敗 `cancelRound()` 記 `p.gongLost`；`missCount()`、`gongK()` 的獨力只數三隻大魔王；立極、還願 v0.9.10 做好了

## v0.9.1（使用者定）

**v0.9.1（使用者定）**：共工本來就是朱紅，命剩三成起整個人改畫黑紫（`render.js` 的 `GONG_LOW`）；射出時的「弋」照舊寫在朝目標那一格；不周山的風只在三魂環沒集齊、還沒開戰時推人，戰中不吹

## v0.9.2（使用者定）

**v0.9.2（使用者定）**：正式服第八格是測試格（`src/server.js` 的 `test: [8]`）；測試格只在新開的局、或存檔帶 `test` 時才是測試格（`new Game()` 的 `this.test` 看 `save.test`）——格子裡原本的正式存檔照常玩、起始頁不標「測試」，玩家原本存在第八格的進度不受影響；正式的一局「存到」測試格，那一份記成測試格；角上的牌子正式服寫「測試格 · 第八格」；冒煙測試的測試格那幾項照 server.js 列的格跑；山海衣不再拖慢修蛇（v0.8.16 起漏了）

## v0.9.3（使用者定）

**v0.9.3（使用者定）**：匯出／匯入存檔（`Xfer`、`#xfer`：起始頁每格「匯出」、暫停面板 `#pause-export`、起始頁 `#btn-import`；在 claude.ai 經 `downloads` 能力存檔案，否則下載連結，都不行給文字；匯入讀進選著的格、有存檔按兩次、帶 `test` 的只進測試格；檔案 `{ kind: 'xieyi-save', server, slot, exportedAt, save }`），存檔瘦身先做走過的地圖（`world.ex`、`packExplored()`／`unpackExplored()`、`EX_BASE`=U+4E00、`EX_OFF`=8192：走滿的塊兩字、沒走滿的一列一列記；舊存檔的 `explored` 照讀），`scripts/save-size.mjs` 量存檔；冒煙測試開瀏覽器時帶 `LANG`（沒語系 Chromium 會把中文檔名換成 download）

## v0.9.4（使用者定）

**v0.9.4（使用者定）**：停著時（暫停或開著任何介面）連畫面也停——`frame()` 給畫面 `dt` 0、動畫的鐘 `animT` 只在遊戲走時累加、`body.halted` 停住 HUD 的閃爍

## v0.9.5 紙縮小（使用者定：至少打完共工以前；第二章再考慮擴地圖或往地下）

**v0.9.5 紙縮小（使用者定：至少打完共工以前；第二章再考慮擴地圖或往地下）**：第四版生成（`G.GEN_NEW`=4）是第三版的規則畫在 1600×1600 的紙上（`WORLD_R`=800、`ISLE_CELL`=160），`src/glyphs.js` 的 `paper(small)` 在 `setGen()` 換版本時把跟距離有關的常數乘 `PAPER_K`=0.64（`CONT_S`、`CONT_EDGE`、`REGION_WARP`、`GATE_LAND_*`／`GATE_SEA_*`、`GATE_EDGE`；`G.WORLD_R`、`G.ISLE_CELL`、`G.MASS_MIN`、`G.GATE_*` 是 getter），`MASS_MIN`=400；本島、`HOME_SEA`、`CONT_MOAT`、地界與戰場的大小不縮，地界位置照紙的比例；`NEST_HINT_R` 250 → 160、`TOOTH_WEST`／`HARPY_SOUTH` 300 → 190、`ents.seaP` 1/160 → 1.15/160；**舊存檔（第一到第三版）讀進來一律搬到第四版**（`Game.movePaper(save)` 在 `G.setGen()` 之前、`afterMove(r)` 收尾）：本島方框 ±`HOME_BOX` 裡一格不動，方框外人造的東西照 `yield`、櫃柴架小囊漁網裡的東西收成一包（`dropSack(entries, false, spawn)`：床邊，沒床出生點附近），整艘在外的船進船艙（滿了進那包），點亮過的傳送點清掉、方框外幾處記 `p.gateCredit`（往後點亮的頭幾處不給膽氣），陸塊名清掉，戰事作罷不算輸，`bed`／`home`／`bossOut` 在外的清掉，人在外（本島四周 238 格內的船上除外）回出生點，生靈只留馴過的，走過的地圖只留本島，跳「紙縮小了」；遊戲裡只剩第四版，`gen-check` 預設只查第四版（`node scripts/gen-check.mjs 80 1 all` 四版都查）

## v0.9.6（使用者定）

**v0.9.6（使用者定）**：船快 `SAIL_FAST`=2.5 倍，海上方圓 `SHEN_NEAR`=48 格浮著蜃就退回原本的速度（深水加速 `DEEP_SAIL` 照舊看方圓七格、兩樣相乘），還沒斃的大魔王地界裡也不快；`shipStep()` 的 `moveT` 接著算上一步多過的時間（最多半步，船一幀最多一格，不接著算會被幀數卡慢）；`world.tick()` 走過的地圖每半息或離上回 `SEEN_STEP`=6 格就記

## v0.9.7 自查修正

**v0.9.7 自查修正**：搬家的 `gateCredit` 只數 `n:`（第一、二版的 `z:`／`i:` 樹沒給過膽氣）；第一、二版搬來的，原點建木四周三格動過就照 `G.natTile()` 寫回原本的地；`toSpawn` 時 `gatherCompanions()`；外面的網照 `World.netFish()` 與收網退回；差異層的墟退石一；`RENAMED`／`renameItems()` 在模組頂層，`load()` 改櫃、地上的囊、柴架（v0.8.31 那一行被註解吃掉）、搬家那一包也改；生存之道照第四版改寫

## v0.9.8（使用者定）

**v0.9.8（使用者定）**：腳程——方圓 `WALK_SAFE_R`=4 格裡沒有敵對生靈（`isHostile()`，魄也算）、不在還沒斃的大魔王地界裡、不在船上水裡，走路快 `WALK_FAST`=1.5 倍（`walkFast()`，乘在 `tryStep()` 的 `stepDur`，慢的地上照乘）；`ents.seaP` = 1.15 × 1.35 / 160（四隻小魔王在各自棲地每回約 1/100–1/107）；地界按「先不」一個遊戲日只問一次（`p.bossDeclined[id]` 存檔、`declinedToday()`／`declinedGround()`，同日再進照先不送回），暫停面板「叫陣」`#pause-call`（`declinedIds()`／`callBoss()`）收回；大地圖「指路」`#map-guide`（G、數字鍵，`nestKnown()`／`nestGuideText()`／`guideTo()`、`g.mapFocus`，寫在圖上 `#map-nestnote`、朱紅圈與虛線）；搬家的灶鼎柴架有柴就記在那個灶鼎的 `store`（自成一格）；生存之道檢索 `#help-q`（/ 跳過去，`Help.find()`、`::highlight(help-hit)`）與目錄 `#help-toc`（`Help.go()`）；放船時船身底下有生靈（魚除外）就不放（`launchShip()`）

## v0.9.9 自查

**v0.9.9 自查**：`Help.init()` 在載入 `game.js` 時跑（不在 `boot()`，要趕在 `i18n.js` 轉簡體之前）、檢索框選字中（`isComposing`）不理 Enter／Esc、撐竹筏過水不算快走、大地圖照 `--map-chrome`（235px，指路 250px）縮放、過時文案（塔只揭本島、沒有外島、傳送點生成時就擺好）改寫、開場兩句只在新局說

## v0.9.10 立極與還願（使用者定）

**v0.9.10 立極與還願（使用者定）**：`JING['共工']`（立極卷、共工影、`gong`），三個魂環集齊（`ringsAll()`）玄武才給；`startTrial()` 的 `J.gong` 在玄洲的地上吐共工影（`stages`、`stage`、`leash: z.r`），**照命分三段：海 → 陸 → 空**（`src/entities.js` 的 `gongStageFloor(e)`、`GONG.stageKeep`=0.4：每打掉三分之一現本相換下一段、不照時間換，本相時換對神兵一倍半但壓在下一段的線上加四成；`shadeDown()` 還沒到第三段不算斃），三段打完得立極卷（不給玄甲）；命條 `#bossbar.stages` 畫兩道線、寫第幾段，共工影畫成墨灰半透；**還願**：斃共工時（`gongDown()`）與讀 v0.9–v0.9.9 斃過共工的存檔時一定立亭（`placePavilion(force)`／`pavilionSpot()`），面向惜字亭按 E `redeemAsk()` → `redeem(late)`（`p.redeemed` 存檔、成就「還願」；沒許過願的補許即還、結語少守信那一段）→ `showEnding()`（`#ending`：`endingText()` 結語，最後一句「北方的雪停了，牠很久沒有動。」，金色的多一句；`recapHtml()` 這一局的回顧；`endingOpen` 停住遊戲、Enter／Esc 繼續 `closeEnding()`），照常玩；見聞錄「願」抄結語、亭前可再讀；大地圖還了願四邊畫四象（北龜東龍南雀西虎）；存檔格「已還願」（`brief().redeemed`）；結語是我擬的稿（v0.9.19 使用者定：目前版本夠了）

## v0.9.11 下一章的鑰（使用者定：打完共工的都拿得到，還不還願都一樣）

**v0.9.11 下一章的鑰（使用者定：打完共工的都拿得到，還不還願都一樣）**：`KEY2`（「地維」，〈天文訓〉「天柱折，地維絕」；v0.9.12 使用者定名，入口在不周山天柱折斷的裂口，紙背照天圓地方的框架寫在 `docs/DAILY.md`〈九〉；v0.9.13 使用者定採用、只取蓋天說、經碑轉述、不寫反字而考慮黑紙白字：斃共工後不周山盆地立碑「天柱下」（`PILLAR_STELE`、`placePillarStele()`／`readPillarStele()`、`p.gongStele`，讀起來是拓本 `.readpanel.rubbing`，舊存檔補立））、`grantKey(day)`／`keyText()`：`gongDown()` 給、讀檔時斃過共工而沒有的照那天補給；`p.key2` 是身上的旗子不是囊裡的東西（不佔囊、死了不掉）、存檔帶著、`brief().key2`、存檔格「得地維」；見聞錄大魔王那一段、還願回顧「下一章」一列；下一章（地下）還沒寫成

## v0.9.14 自查

**v0.9.14 自查**：死在遠海六十格內沒有淺水停船，身下那艘跟船艙裡的一樣落進荷包；死了還沒重新開始就讀檔不疊蜃的五重；`save()` 存不進去時 `changeDiff()` 不換；荷包期限在一日長度換了時照日數換算（`world.restore()` 的 `reDay`），船艙裡的首骨也跟著挪；渡海帶走的膽氣寫成「值@格:n」（正式的一局，`Game.carryReal()`），測試格裡渡海開的新島照舊是正式的；`poisonBy` 存檔；櫃荷包小囊拿出的網帶 `rf`；重生清窒懼亂；共工 `fight.modeT` 存檔；讀檔的還願提醒只說一次、補立天柱下的碑說一聲；還願前亭照樣傳送；`drawGlyph()` 的透明度乘在外層上；過時文案一批

## v0.9.15 天氣（使用者定）

**v0.9.15 天氣（使用者定）**：一場雨起時 `SNOW_P`=0.15 成雪、`THUNDER_P`=0.15 成雷雨、其餘是雨（`world.wx`、`raining()` 雨與雷雨、`snowing()`、`thundering()`、`precip()` 三樣都算；`onWeather(on, kind)`），雪不澆燈、在屋外站著不動 `SNOW_STILL`=20 息起暖每息多掉 `SNOW_STILL_WARM`=2、力不回反掉 `SNOW_STILL_STA`=0.4（`p.stillT`、屋裡火邊不算，`src/game.js`）；雷雨每 `BOLT_GAP` 3–7 息在方圓 `BOLT_R`=14 格內落雷，先亮 `BOLT_WARN`=1 息（`boltWarn()`、`g.bolts`），`boltStrike()` 三乘三內魄煙滅、人 `BOLT_HURT`=20 灼、獸 `BOLT_DMG`=60，照 `boltTier()` 分正中、十字、四角三檔 `BOLT_TIER` 1／0.6／0.3（大身子照最靠近正中那一格；劈死的不留東西、馴鷹走 `companionDied()`；大魔王小魔王影子留一點命、神獸不挨）；**三十八格以內的屋子** `world.smallHouse()`（`HOUSE_MAX`=38：順著能走的格子漫延、有人造磚門窗墟圍著；地標屋舍與洞窟也算）裡雷打不到、風吹不著；雨雷雪起時 `GALE_P`=0.06 帶狂風（`world.gale` {until, dir, day}、最長 `GALE_MAX`=3 日、雨停就停、換日轉向 `onGale('turn')`，`galeDir()` 往哪吹、`galeName()` 風名），每息 `GALE_PUSH_P`=0.05（`g.galePushP`）把人往風向推一格、船上水裡 `GALE_SEA`=2 格、每 `GALE_WINDOW`=10 息最多 `GALE_MAX_PUSH`=2 回（`galeShove()`），`galeTick()` 方圓 `GALE_RUIN_R`=40 格的墟每息 `GALE_RUIN_P`=0.0002 吹倒、稻草人每息 `GALE_SCARE_P`=0.003 吹走；晴天換日 `BREEZE_P`=0.18 起和風（`breezeDay`、`breezeOn()`），屋外每 `BREEZE_GAP`=5 息愜意 +`BREEZE_SAN`=2；狀態列 `weatherLabel()`；存檔帶 `wx`／`gale`／`breezeDay`，舊存檔照雨；畫面 `render.js` 的雪點（`snowA`）、風絲、落雷 `drawBolt()`（`boltPath()` 主幹三岔、閃—暗—回擊、三檔亮格、兩圈衝擊波、火星、「雷」字砸下）、預警 `drawBoltWarn()`（照三檔亮、落下前垂一縷先導）、焦痕 `drawBoltScar()`（七息）、`flash`，聲音 `SFX.thunder()`；冒煙測試開頭把天氣的機率都設 0

## v0.9.16 曆法、天氣隨季節、觀星（使用者定）

**v0.9.16 曆法、天氣隨季節、觀星（使用者定）**：`src/calendar.js`（`window.CAL`）一年 360 日、每月 30 日、新局從立春正月初一起；節氣照定氣（`TERMS` 二十四段照 2001–2100 年平均長度縮成 365 日、每段三候，`term(d)`）；閏照無中置閏、照定氣的中氣、冬至一定在冬月、兩冬至之間十三個月才閏（`CYCLE`、`month(d)`、`zhongqi(g)`）＝六年一閏、第三年閏六月（第 901–930 日）；狀態列 `CAL.label()`、提示與見聞錄「時令」`CAL.longLabel()`；`CAL.wxOdds(d)` 照節氣給雪（立冬到驚蟄，驚蟄春分清明倒春寒小機會）與雷雨（春分二候到秋分以前）的機會，`world.snowP`／`thunderP` 改成倍率；觀星 `src/sky.js`（`Sky`：`ephem()` 北緯 34°、恆星時＝太陽赤經＋時角、太陽照赤緯 0、月相照曆法；`draw()` 天色、銀河半解析度一層 `drawMilky()`、星、月、流星、太陽、星官／星座 `culture`、四象大字、方位、雨雪雲、指著的星名；`drawGround()` 抬頭時壓扁的地圖、`drawHorizon()` 三層遠山或海與月光）與 `src/stars.js`（`scripts/gen-stars.py` 由 d3-celestial 的資料產生，BSD-3-Clause 全文在檔頭）；`src/game.js` 的 `toggleGaze()`／`gazeBlock()`／`gazeKey()`／`gazeTick()`／`gazeEnd()`／`moonPhase()`、`GAZE_*`、`#sky`／`#gazebar`、`body.gazing`（HUD 淡出），T 抬頭低頭、WASD／拖曳轉頭、滾輪遠近、空白鍵換星官星座不連線，屋裡洞裡水裡戰中看不了、挨打低頭（`hurt()` 數的 `hitN`，餓凍掉的命不算）、夜裡晴天每 `GAZE_SAN_GAP`=5 息愜意 +1

## v0.9.17 晝夜隨季節、乾地、垂釣（使用者定）

**v0.9.17 晝夜隨季節、乾地、垂釣（使用者定）**：觀星的愜意只在夜裡給（使用者確認，平衡睡覺）；晝夜照北緯 32°（`CAL.LAT`）跟著節氣變——`CAL.decl()`／`dayFrac(d)`／`dawn(d)`／`dusk(d)`（幾何日出、春秋分各半，夏至晝長 14.1 時、冬至 9.9 時），`game.sunDay()`／`dawnT()`／`duskT()` 一天算一次，`daylight()`／`isNight()`／`nightNo()`／`duskSoon()`、睡到那天日出、復活在次日日出、`world.js` 的 `morning(d)`（原 `MORNING`=0.26）都照它；觀天緯度改 32°、太陽照真的赤緯（夏至正午 81.4°、冬至 34.6°）；見聞錄「時令」寫日出日落；**乾地**（火島與大漠不下雨不下雪，只打雷）：`G.dryAt()`（第三版起漠、火地域的陸地與中心在陸上的那地域的近海；本島方框、地界照常）、`world.dryAt()`／`wxAt(x, y)`（''／rain／snow／thunder／dry 乾雷）、`game.wxHere()`，狀態列、雨聲雨絲雪點、雪地站著、落雷、觀天的雲照人站的那格，乾地上的燈不被澆壞，走進走出乾地說一聲；**垂釣**（撒網只撈淺水，垂釣釣中層與深海，兩樣不重疊）：配方 `rod` 釣竿（竹二麻二、`rodLife` 40）、`hook` 大鉤（鐵一竹三麻六、80），`fishLayer()` 淺水（離原本的岸 `ROD_SHORE`=2 格內的海、池、湯）／中層（湖、川、離岸的海，棧頭拋得到）／深海（淼），竿不拋淺水、深海要大鉤、網撒不上淼（`castOk()`）；`rodTarget()`／`castLine()`／`rodPress()`／`fishTick()`／`landFish()`／`lineSnap()`／`rodWear(rod, n)`、`g.fishing` 不存檔，`ROD_*`（等 5–12 息、晨昏快、浮子沉 1.2 息、收一下力 −3 線繃 +0.34、魚扯、繃到 1 斷線竿 −8、6 息不收掙脫、雷雨天拿竿招雷 `ROD_BOLT_P`=0.5），釣上一條竿 −1、膽氣 3／5、愜意 +1；`G.FISH`（出處原文對過：何羅、鰼鰼〈北山經〉，冉遺、文鰩〈西山經〉，赤鱬、鯥〈南山經〉，陵魚〈海內北經〉；赤鱬只在青丘之澤的湖、鯥只在夏天、文鰩只在夜裡，另有大魚），夜裡在深海行船每 `FLY_GAP`=20 息 `FLY_P`=4% 文鰩魚飛上船；可生吃（只有飽），灶上烤（`COOK`）有**一頓**的增益 `G.MEALS`／`p.meal`（`mealOn()`／`mealK()`，`FISH_MEAL_T`=¼ 日、`MEAL_CUT`=0.75，一次只有一頓、新的換掉舊的），狀態列「食 · 烤某魚」，見聞錄「魚譜」（`p.fishLog`）；畫面 `render.js` 畫竿線、浮子、水紋、線繃的長條；鮫人、鯤還沒做

## v0.9.18 五穀、釜甑、雪夜、深海（使用者定）

**v0.9.18 五穀、釜甑、雪夜、深海（使用者定）**：狂風在乾地上照吹；開局頭十天（第十夜以前，`SNOW_CALM_NIGHTS`=10）人站的那格下著雪，魄不出來、已在外面的散掉（`snowCalm()`，所有難度一樣；實際上只有困難第九、十夜碰得上，使用者確認保持現狀）；深海是淼且方圓 `DEEP_R`=18 格內沒有陸地與灘（`world.deepSea()`，照底稿、算圓、有快取），不夠遠的淼算中層，深海也撒得網（只撈淺水的魚，`castOk()`），垂釣 `DEEP_PLAIN`=0.75 是凡魚（`PLAIN_FISH`，不記魚譜）；**五穀**稻黍稷麥菽（`G.CROPS`：sow 下種的節氣、grow 幾日熟（黍 26、稷 28、稻 32、菽 24，麥過冬照節氣來年小滿熟）、need／cost 地力、稻要田邊有水、wild 野生苗田的四個節氣），野生的苗田疊在底稿是田的格子上（`G.wildCrop()`、`world.wild` 生成底稿時算、`get()` 照 `wildGlyph()` 換字苗／秀／熟／穗，`plain()` 是不疊的 get，找出生點用；動過就留差異），收了是空田不再自己長；種下的記在 `world.crops`（`plant()`／`endCrop()`／`cropStage()`／`cropTick()`：換日長、霜降到雨水 `CROP_FROST` 凍死非麥、熟了 `CROP_HOLD`=15 日落穗、雀 `PECK_P`=0.15／日最多兩口、稻草人看得住），地力 `world.fert`／`fertOf()`（原本是田 3、鋤的 2、最多 4、空著每 15 日 +1 到 3、撒草木灰 +1；收成 2 + 地力≥3 + 地力≥4 − 雀啄），`game.js` 的 `sow()`／`sowWhy()`／`reapAt()`／`finishReap()`／`ashField()`／`cropNews()`／`cropEaten()`／`cropLabel()`、見聞錄「田事」，鹿豬牛站在田裡每息 `GRAZE_P`=0.05 啃（`entities.js` 的 `GRAZERS`）；**籬**（木一麻一兩段）與**扉**（木二麻一）帶 `fence`：`passable()` 當走得過（不算屋子）、不擋光，`RAMMABLE`、`WALL_HP` 各 2，`world.fenced()` 圍起來四百格內不生獸；**釜**（鐵二）**甑**（鐵一竹二）帶在囊裡，灶的界面多一欄（`G.POT`、`stovePot()`／`potHtml()`）：稷粥、豆羹、魚羹，蒸稻飯、黍糕、麥餅，兩份加淡水瓶成兩份、空瓶退回；`G.MEALS` 的五穀（`grain`）：麥 `workDrain()`、黍心與懼、稷飽、稻溺與窒、菽暖，各四分之一；**調和** `HARMONY_T`=1/12 日內先後吃五穀的菜與 `side`（烤肉烤魚烤大魚烤蛇魚羹果棗），那一頓 ×`HARMONY_K`=1.5、一頓一回（`p.meal.at`／`he`、`p.sideAt`）；存檔帶 `crops`、`fert`、`cropDay`；時令（陳穀）、鼠狸、蝗 v0.9.19 做了

## v0.9.19 二十三條的答覆（使用者定；`docs/DAILY.md`〈十一〉）

**v0.9.19 二十三條的答覆（使用者定；`docs/DAILY.md`〈十一〉）**：野生苗田照地域（`G.wildCrop(x, y, seed, base)`、`WILD_MIX`、`WILD_CELL` 一片照中心那格的 `regionAt()`：原生的田長五穀、青野多麥；川原的草地長稻菽、大漠的草地長黍稷）；**「服了？服了！」只容十五頓增益**（`MEAL_FU_CAP`=15、`p.mealN`，第十六頓按兩次 `mealArm`，`fuAlive()`／`teaseHtml()`）；**新穀陳穀**（穀一份一份記日子 `aged()`／`takeAged()`／`grainNote()`，`GRAIN_NEW`=45 日內的菜 `q:'new'` 一頓 ×`CUT_NEW`=0.7、`GRAIN_OLD`=180 日 `q:'old'` ×`CUT_OLD`=0.85，`p.meal.cut`／`mealCut()`，新陳分疊）；**田鼠與狸**（`world.js` 的 `MOUSE_P`=0.08／`MOUSE_MAX`=2、`r.ms`，籬與稻草人擋不住；`world.cats` 守田的狸存檔、`catNear()`（`CAT_R`=12）、`cropNear()`；字庫 `狸` 命 40、林竹、`entities.js` 的 `CAT_ROAM`／`CAT_LOST`／`catSpot()`；`game.js` 的 `feedCat()`（魚、`CAT_TAME`=0.5 真隨機）／`catSettle()`（自種的田三格內，最多 `CAT_MAX`=6）／`catLost()`）；**蝗**（小暑到處暑 `LOCUST_TERMS`、自種六格以上、每日 `LOCUST_P`=0.025，`world.locust` 隔天半夜 `locustLand()`：方圓 `LOCUST_R`=8 吃光、地上燈火 `LOCUST_FIRE`=6 格內保住，`drawLocust()`）；**豉**（菽二海水瓶一，配菜）、**黍酒**（黍三淡水瓶一，`keep` 瓶不退，飽 8 愜 15 暖 12，`f.warm`）在 `G.POT`；**農書**（`#nong`、K、HUD `#btn-nong`：`seasonHtml(full)`／`grainHtml()`／`cookHtml()`／`wuhouHtml()`，`NONG_TABS`，數字鍵換頁）；**教程**（第一次下種 `openTutor('farm')`、`TUTORS`、`#tutor`、`p.tut`，可跳過，農書裡重看）；**物候冊**（`p.wuhou` 七十二字、`wuhouTick()`；`VISITORS` 獺祭魚、玄鳥至 `swallowVisit()`、鴻雁來 `GEESE_P`，`p.visits` 記第幾年；天象初見 `p.firsts`）；**晴耕雨讀**（`rainRead()`：雨雪天屋裡燈火三格內翻農書、見聞錄、讀碑，一場雨 `RAIN_READ`=8）；**四珠合玄**（斃了共工 `#jingbeads.merged` 只寫「玄」：四顆都 won 朱紅、服了金、其餘墨）；**閒遊**（還了願暫停面板 `#pause-idle`，`p.idle`／`idleOn()`：魄不再越來越快、荷包不過期、死了不減膽氣；**第二章上線時要再問使用者一次**）；**冰雹**（`world.hail`、`HAIL_P`=0.05：立夏到處暑的雷雨起頭 `startHail()` 砸屋外的田、燈、稻草人，一時辰內屋外每 `HAIL_GAP`=2 息挨 `HAIL_HURT`=2（力），`smallHouse()` 擋得住）；**吐槽**（起始頁 `#btn-say`、HUD `#btn-say2`，`Say.open()` 借 `Xfer` 的視窗；在 claude.ai 經 `comments` 能力 `{composer_only: true}` 只開留言框，先把字複製好；不行就複製、存成文字檔；附 `GAME_VER`（每次改版號跟著改）；發佈時 `capabilities: {downloads: true, comments: {composer_only: true}}`）；PANELS 多 `nong`、`tutor`、`xfer`；冒煙測試開頭 `p.tut`、`g.visitsOn=false`、`w.hailP=0`；煉丹不動（怕刷）、數字鍵 5、6、0 空著、竭澤而漁與字民暫不做

## v0.9.20 改版前的存檔先抄一份備份（使用者定：甲，備份；沒空格就只提醒）

**v0.9.20 改版前的存檔先抄一份備份（使用者定：甲，備份；沒空格就只提醒）**：起始頁 `boot()` 先叫 `Game.backupOld()`——這個瀏覽器第一次打開這一版（`localStorage` 的 `xieyi.backup` 還沒寫）時，每一格沒寫 `ver` 的存檔（v0.9.20 以前存的；測試格的、已經是備份的不算）原樣抄到最後一個空格（從第八格往前找），抄來的帶 `backup: { from, at }`，格子上標「備份 · 原第幾格」（`.bakmark`），原格不動、照常讀照常搬家；沒空格就不抄、只提醒（刪一格或匯出）；存不進去也提醒；起始頁 `#backup-note` 說一聲（`Game.backupText()`）；只做一回（寫 `xieyi.backup`）；從此存檔都帶 `ver: GAME_VER`（`GAME_VER` 每次改版號跟著改），下一次改版才知道哪些是舊的；備份那格一玩一存就不再是備份（存檔不帶 `backup`）

## v0.9.21（使用者定）

**v0.9.21（使用者定）**：v0.9.20 一下子全部上線正式服（不帶測試格）；**鳥改叫雀**（鳥的範圍太廣，字庫 `雀`，全專案的生靈都改，引文裡的鳥不動）：白天 `SPARROW_SEEK`=0.3 去找八格內秀熟、沒稻草人的自種田（`fieldNear()`），落下每停一回 `SPARROW_PECK`=0.05 啄一把（`livePeck()`，跟換日雀害共用 `r.pk`），人 `PECK_NEAR`=24 格內的田換日不另算（`world.peckLive`）；**節氣事件**（`CAL.events(d)`、`seasonEv()`、`EV_TEXT`，頭一天說一聲）：驚蟄頭三天蛇 ×2、清明二候田鼠化為鴽不偷田、寒露二候「雀入大水為蛤」到立春雀少不啄、霜降頭三天「豺乃祭獸」狼白天追鹿擺肉（`preyNear()`／`wolfFeast()`）、立冬三候「雉入大水為蜃」蜃 ×1.5、**冬至那一夜沒有魄**（`solsticeNight()`）；**冬夜**（立冬到立春的夜）屋裡燈下讀也算晴耕雨讀（`p.readNight` 一夜一回）；**作物字一筆一筆長**（`G.STROKES` 筆畫中線、`world.cropFrac()`、`render.js` 的 `partGlyph()` 聯集遮罩；筆順照台灣通則，臼氺艹來幾處待對教育部筆順學習網）；**窯借灶火**（字庫 `窯`、配方 `kiln` 石八土四；`G.KILN`、`world.kilns`／`kilnFire()`／`kilnStove()`：八方一格內有火的灶，燒時灶多耗 `KILN_PULL`=1、一份 `KILN_T`=¼ 日；`#kiln`、`openKiln()`／`buildKiln()`，PANELS 多 `kiln`）：埴（鋤在淡水兩格內 `CLAY_P`=0.3、沼 `CLAY_BOG_P`=0.5、`freshNear()`）燒陶釜陶甑（`dur` 30，v0.9.22 起 100；`wearPot()`、先用鐵的）、甕（`JAR_SLOTS`=12 只裝吃的，`chestKind()`／`chestCap()`／`jarFood()`／`jarAge()` 穀變陳慢一半果不醉）、缸（`world.jars`、`JAR_CAP`=6、雨雪每 `JAR_FILL`=1/16 日一瓶、`useJar()`）、瓦（`putEave()`、`world.eaves`／`eaveNear()`：簷下燈不被雨澆不被雹砸、人不挨雹、有瓦的磚風吹不垮）、陶燈；磚燒成甓（`WALL_HP` 6）；**鮫人**（字庫 `鮫`，`jiaoTick()`／`jiaoSpot()`／`talkJiao()`／`jiaoLeave()`／`jiaoHurt()`、`p.jiao`：`harpySky()` 以南的夜裡 `JIAO_P`=0.3，棉麻各三明夜織鮫綃（襯、`JIAO_SWIM`=0.8），穿著見她或守夜（`JIAO_STAY`=0.4、`JIAO_WATCH_R`=8、`JIAO_VIGIL`=0.85）得鮫珠（地上的 `珠` 滅不了、`pearlShip()` 行船三格擋魄），傷兩次 `gone`）；**鯤**（使用者選甲：放回北冥看牠長、六月化鵬；騎鯤的乙沒做）：`northSea()`（y < −0.7R）、`KUN_P`=0.08、`p.kun.st` bag／jar／sea／ate／dry／peng，`KUN_DRY`=2 日乾（乾了還釣得到）、`kunToJar()`／`kunRelease()`／`kunDay()`／`kunTick()`／`kunShadow()`（`KUN_SEE_GAP`、`KUN_SEE_P`、`KUN_SIZE`）、`KUN_GROW`=240 日後六月 `pengRise()`、不在場七月 `pengPass()`，成就「圖南」；**見聞錄**（`travelHtml()`）：`p.regions`、`p.rare`（`RARE`）、`p.xiu`／`p.zhong`（`Sky.xiuNow()`、`noteXiu()`、`XIU_ALT`=25°、`SEASONS`）；**存檔瘦身**：`world.serialize()` 寫 `dz`／`tz`／`dp`，`World.loosen(s)` 讀回舊格式（`restore()`、`movePaper()` 先叫），壓力存檔約小六成

## v0.9.21 自查

**v0.9.21 自查**：鮫人兩格內按 E 一律說話（原本具欄有刀就變成打她），手上有兵器時說話裡多「動手」、再確認一次才 `jiaoHurt()`，提示列寫「E 說話」；鯤 `KUN_FISH` 補 `reels: 1`（原本提竿後卡在「1／undefined」收不上來）；霜降白天的狼原本 `habitat()` 只認夜裡、上限給了卻生不出來，改看 `ents.dayWolf`；`wolfFeast()` 不把鹿擺在田、苗、灘上；乾了的鯤（`kunLive()`）從小囊荷包撿回來放不回去，`kunDay()` 也清小囊；舊存檔 `p.creatures` 的鳥改雀；觀星要晴天（`wxHere()` 空）才記宿；**存檔格式改 6**（`SAVE_V`、`saveV()` 認 5 與 6）：舊版只認 5，讀到新存檔會當成沒有存檔、匯入時拒絕，不會把世界讀成空的再存回去；匯入比這裡新的（7 以上）說「比這裡新的版本存的」；`World.loosen()` 兩種寫法都有時舊寫法那幾格蓋在上面

## v0.9.22（使用者定，v0.9.21 的四條答覆）

**v0.9.22（使用者定，v0.9.21 的四條答覆）**：存檔格式換了（v6）不另抄備份；**彈弓打得著雀**（`SLING_PREY` 加雀，`slingTarget()` 雀排最後；打中 `SPARROW_SCARE`=30 息 `e.scareUntil` 不落田，`kill()` 打死不掉東西、膽氣 1 照非敵對）；**鯤要還了願才釣得到**（`rollFish()` 看 `p.redeemed`）；陶釜陶甑 `dur` 100

## v0.9.23（使用者定）

**v0.9.23（使用者定）**：雀躲得快，`slingShot()` 打雀先擲 `SPARROW_HIT`=0.25（真隨機），打偏照樣耗石子、冷卻、力，飄「躲」、雀留在田上，打中才掉命與驚飛

## v0.9.24（使用者定）

**v0.9.24（使用者定）**：**獸的預警**（`entities.js` 的 `POUNCE_WARN` 虎 0.4、豹狼 0.3、豬 0.35、牛 0.4 息：`maul()` 先記 `e.warnT`／`e.warnAt`，這段時間不走不撲、字縮一成五發紅，倒數完 `pounce()`：人沒換格就撲中、換了一格就撲空 `game.pounceMiss()`）；**陷阱**（配方 `trap` 阱竹三麻一；字庫 `阱` 坑 walk 0、`穽` 蓋了草 walk 1 人走過沒事；`game.digTrap()` 具欄要有鋤、`TRAP_GROUND` 土草花沙空田、耗力 `TRAP_STA`=4，`coverTrap()` 選中草蓋上；`TRAPPABLE` 鹿豬狼豹踩上穽 `springTrap()`：困 `TRAP_T`=8 息、命 −`TRAP_DMG`=10、穽變回阱，`climbOut()` 爬出來，`game.trapSprung()`；虎、野牛、魔王掉不進去）

## v0.9.25（使用者定）

**v0.9.25（使用者定）**：**魄跟著夜長**（`ghostCap()` 乘 `nightK()` 四捨五入、最少一隻：`nightLen(n)` 第 n 夜佔一天的幾成，比 `NIGHT_EVEN`=0.5 長才乘 `NIGHT_EVEN ÷ nightLen`；冬至前後一般簡單七隻、困難九隻，夏天不加）；**打雀招蝗**（`world.js` 的 `sparrowKills` [x, y, 日]、存檔 `sk`，`sparrowKill()`／`pruneSparrows()`／`sparrowNear()`／`locustBoost()`：自種田 `SPARROW_KILL_R`=24 格內、`SPARROW_KILL_DAYS`=360 日內打死的雀過了 `SPARROW_FREE`=3 隻，每多一隻蝗起的機會 +`SPARROW_LOCUST`=0.25 倍、最多 `SPARROW_LOCUST_MAX`=2.5，蝗群專落那一帶 `locust.sp`；`game.js` 的 `sparrowDown()`、`p.tut.sparrowLocust`；農書寫上）；撲空的說明只跳一次（`p.tut.pounce`）；蝗的預告照那一格的田寫名字（原本是 undefined）

## v0.9.26（使用者定）

**v0.9.26（使用者定）**：**屋有其用**（`world.js` 的 `houseRoom()`／`roomBy()`／`roomPlaque()`、`roomKind()`：居（床灶＋櫃或甕）睡一覺愜意 +`HOME_SAN`=5、丹房（鼎＋燈或珠、沒床）鼎耗柴 ×`DAN_FUEL`=0.75（煉丹成數不動）、倉（只有櫃甕）的櫃照 `jarAge()` 跟甕一樣；`game.js` 的 `roomHere()`／`roomLabel()`／`roomTick()`、`ROOM_TEXT`、`p.tut['room…']`）；**擺設**（字庫 `屏`／`案`／`几`／`盆`（盆景，`KILN['陶盆']`），每樣睡一覺愜意 +`DECOR_SAN`=1）；**匾**（配方 `plaque` 木二煤一、`G.PLAQUES` 三十四句古書短句、`hangPlaque()`／`plaqueList()`／`plaquePage()`（一批 `PLAQUE_PICK`=6）／`hangOk()`，`world.plaques` 存檔 `plq`、`onPlaqueLost`，拆門 `finishGather()` 收回，每天頭一回進門愜意 +`PLAQUE_SAN`=1，畫在門朝屋外那邊、大地圖寫屋名）；**騎鵬一程**（鯤的乙案：`pengRise()` 後 `pengAsk()`／`rideWhy()`／`pengDest()`（南冥 0.78R、`PENG_SEEK`=120 放船、`PENG_SEEK_LAND`=200 找岸、避開地界）／`pengFly()`／`flightTick()`（`FLIGHT_T`=16 息、`FLIGHT_SEEN`=14、`frame()` 世界停畫面走、`body.flying`）／`pengLand()`（`p.regions['南冥']`、成就「扶搖」、`p.kun.rode`），`southSea()`，`render.js` 的 `drawFlight()`）

## v0.9.27 兵器有形（使用者定：只改形不改數）

**v0.9.27 兵器有形（使用者定：只改形不改數）**：`swingCells()`（刀加正前兩斜 `RING8`、劍加後一格）、`sideOk()`（順勢打到的只算敵對、惹惱、魔王影子，`SIDE_SKIP` 不打）、`geTarget()`（戈往前突刺 `GE_REACH`=3 格，前兩格照一下、第三格戈尖 ×`GE_TIP`=0.5（使用者定，跟劍分開），正前空著搆得到後面的，`lineClear()` 擋著就到那裡為止）、`attack(e, at)`／`strike()`：每隻照一下、同一隻一揮只算一下；斧 ×`AXE_K`=1.5 傷、×1.5 冷卻；石戈鋼戈鎢鋼戈（數值同刀）進磨礪鍛造的 `choose`、`STONE_TOOLS`；`render.js` 的 `slash` 墨痕（刀一道弧、劍戈尖筆、斧劈痕；戈過了第二格戈頭收細，整條沿輪廓一次填色）

## v0.9.28（使用者定，照建議）

**v0.9.28（使用者定，照建議）**：拿著戈點八方向一直線兩、三格外的獸直接搆（`geClick(ent)`：中間有別的生靈、磚石山灶擋著、寵物、`SIDE_SKIP` 就照舊走過去）；冒煙測試的霧繞小屋固定一個形狀（約四百回失手三回、霧從不進屋）、小囊的提示改成等畫面換過再讀；SPEC 那十條 v0.8.10–v0.8.25「我定的（等使用者確認）」算定案

## v0.9.29 自查

**v0.9.29 自查**：戈搆得的對象 `geAim(o, click)`（寵物、`SIDE_SKIP`、`DIVINE` 四神獸不搆；按 E 只搆 `sideOk()`、點的多一樣鹿）、`geLine()` 門墟擋得住、`geClick()` 直接 `attack()`、`sideOk()` 的惹惱只算 `SIDE_ANGRY`=20 息內、提示列戈排在地標前、`strike(…, tool)` 帶揮出去那件；騎鵬沒答讀檔再問（`p.kun.ask`、`pengReasked`）；`pengLand()`／`doTele()` 帶上馴鷹；`sparrowDown()` 照 `locustBoost()`；`p.plaqueDay` 存檔

## v0.9.30 屋有其序（使用者定，補 v0.9.26 只看有沒有的缺口）

**v0.9.30 屋有其序（使用者定，補 v0.9.26 只看有沒有的缺口）**：`world.houseRoom()` 多記 `furn`（[x, y, 字]）與 `decorOf()` 的 `pieces`（擺設照件數，同一樣最多 `DECOR_PER`=2 件，先算擺得其所的）、`fit`／`fitList`（擺得其所：`BY_WINDOW` 几案盆八方一格內有窗、屏在門裡第二格正對或偏一格）；`game.js` 的 `decorSan(r)`（件數＋擺得其所，每件 `DECOR_SAN`、封頂 `DECOR_CAP`=6）、`granary(r)`（倉裡兩件以上櫃甕、裝了 `GRANARY_FULL`=0.75 的格子是倉廩實，每天頭一回進倉愜意 +`GRANARY_SAN`=1，`p.granDay` 存檔）、頭一回見到擺得其所的說一聲（`p.tut.roomFit`）；v0.9.26 一樣一件的屋子照舊 +4

## v0.9.31（使用者定）

**v0.9.31（使用者定）**：戈的冷卻 `GE_CD`=0.6（刀劍 0.45，每下傷害不動，各司其職）；南冥落腳 `pengDest()` 目標 x 離青丘中心不到 `PENG_AVOID`=170 格就推到 ±170、落腳處一定 `southSea()`，`pengLand()` 說青丘在哪個方向

## v0.9.32（使用者定）

**v0.9.32（使用者定）**：南冥落腳另避開還沒斃的大魔王戰場外 `PENG_MARGIN`=30 格（`pengDest()` 的 `nearBoss()`，取代 `inBossLand()`）

## v0.9.33 神兵雙傷（使用者定：冷卻 1.0、照建議做；v0.9.36 定名：形傷、神傷，擋的叫甲、守——下面的物／法、物盾／法抗是暫名時的寫法）

**v0.9.33 神兵雙傷（使用者定：冷卻 1.0、照建議做；v0.9.36 定名：形傷、神傷，擋的叫甲、守——下面的物／法、物盾／法抗是暫名時的寫法）**：`glyphs.js` 的 `DEFENSE`〔物盾, 法抗〕（狼豹 0.1、虎 0.15、野豬 0.2、野牛 0.25、龜 0.5，普通的獸沒有法抗；蜃 0.4／0、鑿齒 0.2／0、蠱雕 0.2／0.1、畢方 0.2／0.3、封豨 0.5／0.1、修蛇 0.4／0.2、大風 0.3／0.3；影子照真身；共工不在表上、照舊 `gongTake`）；`game.js` 的 `GOD_CD`=1.0、`GOD_SPLIT`（物的那份：九閽鳴雷 0.6、燭龍焚溟 0.3、青冥落羽 0.5，海陸空的減半先乘）、`AXE_PIERCE`=0.5、`DMG_NAME` 暫名表（物／法、物盾／法抗）、`defOf()`／`physK()`／`godSplit()`／`splitText()`，凡兵彈弓乘 `physK`，鑿齒正面的盾只乘物的那份，魔物誌 `codexDef()`

## v0.9.34 極端測試修的十四處

**v0.9.34 極端測試修的十四處**（使用者：先修這十四條；`docs/DAILY.md`〈二十一〉）：`frame()` 包 try／finally 一定排下一幀（錯記主控台最多五回 `frameErrs`）、`entities.js` 的迴圈跳過空位；拿著彈弓、弋，面前那隻沒被瞄準挑上走 `shootAt(e, ht)`（射或說射不著），不再近身打；影子的毒窒記 `shade`、`endTrial()` 解掉；魔王的命存最少 0.0001、讀回 `fightHp()`；測試格不鎖血不叫護駕；渡海回頭回到紙裡就清 `p.crossed`（`paperOut()`），還在紙外 `shipStep()` 不給再往外開；換難度時 `p.meal` 起訖、`sideAt`（另存檔）、`readRain`、`biteLast`、`p.ship.t` 跟著挪；水裡船上睡不得；`pengRise()` 的震與雷從註解裡挪回來；`companionDied()` 照那隻寫名字、有 `home` 刪 `w.cats`；`pengDest()` 帶船先找淼；`gatherCompanions()` 八格內沒地先不叫（`freeNear(x, y, outside, strict)` 回 null、`flockWait`），上了岸挪一步再叫；飛著時暫停了 Esc 關得掉；`CAL` 的 `yearName()` 一百以後寫中文數字

## v0.9.35 存讀組與數量組

**v0.9.35 存讀組與數量組**（`docs/DAILY.md`〈二十二〉）：`Game.slotState(n)`（null 空、{ s } 讀得進、{ bad: broken／newer／old, raw }），`readSave()` 只回讀得進的；起始頁讀不出來的格不當空格（`bads`、`.save-card.bad`、「匯出原文」`Xfer.openRaw()`），落筆、匯入、刪、暫停面板「存到」都按兩次，Enter 不動它；存檔裡的字放進頁面前 `esc()`，`summary()` 照型別收，讀檔 `Game.tame(s)` 去掉人身上、摘要、匾額字串的角括號，`showDead()` 跳脫只留 `<br>`；`fixNums()` 讀檔補壞掉的數值（座標非整數回出生點）、`world.clear()` 端點取整；`verNo()`／`verNewer()`：版號比這裡新的不讀、不給匯入，差異層不認得的字、不認得的生靈、不認得的魔王戰事丟掉，`start()` 讀不進來說一聲；`Game.saveShape()` 匯入要島號是數字、世界與人是物件；渡海帶走的膽氣寫不進去就不清舊存檔；分頁鎖 `xieyi.tab.N`（`TAB_KEY`、`this.tabId`，`save()` 看到別的分頁接手就不存、`tabLost()` 說一聲）；難度照自己的鍵查（`hasOwnProperty`）；`entities.js` 的 `onPlayer()` 獸不走進人站的那格、`canStand()` 擋在紙裡；`canAdd(n, c, extra)` 照 `addItem` 的規矩（耐久、櫃、新陳，只有兵器農具算具欄）；`parkShip()` 也走 `shipCap()`；`world.roofed()`（圍得住且有磚甓門窗墟）給雨澆燈、冰雹、缸；死亡畫面關掉數值提醒

## v0.9.36（使用者定，照推薦）

**v0.9.36（使用者定，照推薦）**：神兵打共工（與立極的共工影）再乘 `GONG_GOD_K`=2/3（乙案：冷卻 1.0 以後快了一半，拉回原本的長度；凡兵不動；`gongTake()` 的成數照舊，乘在 `bowShot()`／`hammerStrike()`／`fireStrike()` 的共工那一支）；雙傷定名 `DMG_NAME` = 形、神、甲、守（《荀子·天論》「形具而神生」），遊戲、生存之道、說明文字、魔物誌全改；魔物誌共工寫「看他是海、陸、空哪一相」（不用「本相」，本相是他換模式那八息）

## v0.9.37 改名《墨畫蒼生》（使用者定；`docs/DAILY.md`〈二十四〉）

**v0.9.37 改名《墨畫蒼生》（使用者定；`docs/DAILY.md`〈二十四〉）**：只改看得到的名字（起始頁、紅印、`<title>`、`build-single.py`、生存之道、開局提示、匯出與吐槽檔名、匯出檔的 `game`、桌面版視窗與執行檔、README、文件標題）；`xieyi.*`、存檔資料夾 `xieyi-shanhai`、`XFER_KIND` 不動，舊存檔與舊匯出檔照讀；「山海衣」是遊戲裡的東西不改

## v0.9.38 Steam 試玩（使用者定：第一章前面一點點做免費試玩、第一章付費、第二章 DLC 先放著；`docs/STEAM.md`、`docs/DAILY.md`〈二十五〉）

**v0.9.38 Steam 試玩（使用者定：第一章前面一點點做免費試玩、第一章付費、第二章 DLC 先放著；`docs/STEAM.md`、`docs/DAILY.md`〈二十五〉）**：`src/server.js` 的 `demo: { nights }`（`build-single.py --demo` 換上 `{ name: '試玩', test: [], demo: { nights: 13 } }`、出 `dist/xieyi-demo.html`；網址 `?demo=1` 也行，只收緊）；`game.demo()`／`demoNights()`／`demoOver()`：第十三夜過完的天亮 `demoEnd()` 存檔、停住（`demoDone`）、跳「待續」`#demoend`（匯出這一局、回到主頁），最後一夜 `demoTick()` 說一聲；`demoShip()`／`demoNoSea()` 擋造船放船撐船上船；起始頁 `#demo-note`、`Game.demoBeyond(s)` 的格標「超出試玩 · 可匯出」；存檔格式不變，完整版讀得進；`CAL.cn()` 中文數字

## v0.9.39 回饋信箱（使用者設好，`docs/DAILY.md`〈二十六〉）

**v0.9.39 回饋信箱（使用者設好，`docs/DAILY.md`〈二十六〉）**：`gambitaura.com` 用 Cloudflare Email Routing 收信（只收不發，轉到開發的人的信箱），`hello@gambitaura.com` 公開給玩家（Steam 商店頁 Support Email、遊戲裡、網站）、`admin@gambitaura.com` 只給帳號用、不寫進遊戲；吐槽多「寫信」鈕（`Say.mail()`／`mailUrl()`、`SAY_MAIL`：mailto、主旨帶 `GAME_VER`、內文截 1800 字、同時複製），桌面版 `desktop/main.js` 的 `outside()` 把 `mailto:` 交給系統；**能上 Steam 的只有試玩版與正式版，測試服不能給到 Steam**（使用者定）：兩份都在正式庫打，`desktop/copy-game.mjs --steam`（`npm run pack:steam:*`、`pack:steam-demo:*`，`--demo` 讀 `dist/xieyi-demo.html`）查這個庫的 `src/server.js` 是正式服沒有測試格、包進去的是正式服或試玩服沒有測試格，不合結束碼 2 不打包；測試庫 Actions 的成品名字帶 `-TEST-SERVER-not-for-Steam`；試玩預覽的 Artifact 是測試庫打的，只給人看；exe 的公司名 **SteJoy**（使用者定：`desktop/package.json` 的 `author`、打包指令的 `--app-copyright`）

## v0.9.40 信箱改到 `stejoy.com`

**v0.9.40 信箱改到 `stejoy.com`**（使用者買了網域）：吐槽寄 `hello@stejoy.com`、帳號用 `admin@stejoy.com`（不寫進遊戲），`gambitaura.com` 的兩個地址照舊收得到、不再對外寫

## v0.9.41（使用者定，`docs/DAILY.md`〈二十七〉）

**v0.9.41（使用者定，`docs/DAILY.md`〈二十七〉）**：**繼續遊戲**（使用者選乙）——即時存檔 `xieyi.live` 當第 0 格（`LIVE_KEY`、`Game.slotKey(0)`；`slotState(0)`、`clearSave(0)` 也認），遊戲裡 `this.slot` 一律 0、`this.home` 是出自哪一格（測試格、渡海的膽氣照它）、`this.gid` 這一局的記號（`sameGame()`）、`this.mark` 上回存進哪一格；每 `AUTOSAVE_T`=10 息（原二十息）、切背景、關頁、回主頁只寫它，八格只在「存到」與落筆（新島開頭存在那格）時寫；起始頁八格上面 `#live` 卡（`renderLive()`），回車先接著它，格子的鈕叫「讀這格」、正在「繼續遊戲」的那一局標 `.livemark`；「繼續遊戲」比任何一格的這一局多玩 `LIVE_GRACE`=30 息以上算沒存（`liveUnsaved()`，照這一局玩了多久 `played`／`playedOf()` 比，不比 `world.time`——換日長讀檔時它會挪），讀別格、落筆要按兩次（`liveWarn()`）；換難度 `RESUME_KEY`=0；渡海清 live 與原格；分頁鎖 `xieyi.tab.0`；匯出 0 叫「繼續遊戲」。**魔王地界的視窗**多一排八格「進去前，先存一份？」（`#bossask-saveas`、`renderSaveAs(boxId, noteId)`／`saveBox`），三種難度都有。**難度改名**：簡單、一般、困難 → 入門、資深、大師（只改 `DIFF.*.name` 與看得到的字，鍵 `easy`／`normal`／`hard` 不動；本檔上面寫的簡單一般困難就是入門資深大師）

## v0.9.41 上線時（使用者定）

**v0.9.41 上線時（使用者定）**：要上 Steam 的正式版、試玩版從正式庫 Actions 的 Artifacts 下載（`InkWild-full-win64-版號`、`InkWild-demo-win64-版號`，見下面「位置」的桌面版）

## v0.9.42 標誌 E「山鷹離峰」（使用者定，`docs/DAILY.md`〈二十八〉）

**v0.9.42 標誌 E「山鷹離峰」（使用者定，`docs/DAILY.md`〈二十八〉）**：墨鷹自手寫「山」字的中峰起飛，原檔在 `assets/brand/`（`InkWild-E-Shan-Icon.svg` 圖示、`InkWild-E-Shan-TC.svg` 直排字標，字是霞鶩文楷 TC Bold 轉外框）；`scripts/make-icons.mjs`（`NODE_PATH=$(npm root -g) node scripts/make-icons.mjs`）產 `desktop/icon.ico`（16／24／32／48／64／128／256，紙色 `#efe5cf` 圓角方塊墊底——透明底的墨鷹在深色底上看不見；32 以下描粗 28、48 描 14）與 `icon.png`（512）；起始頁標題右邊 `#title-mark`（`.title-mark`，窄於 760 點藏起來）；四個提案不輪換，主標誌只用 E

## v0.9.43 上 Steam 前的六項工程（使用者定，`docs/DAILY.md`〈二十九〉）

**v0.9.43 上 Steam 前的六項工程（使用者定，`docs/DAILY.md`〈二十九〉）**：桌面版**字型自帶**（`desktop/copy-game.mjs` 把 Fontsource 套件 `@fontsource/lxgw-wenkai-tc`、`noto-serif-tc`、`noto-serif-sc` 的 woff2 抄進 `app/fonts`、寫本機 `fonts.css`、換掉 Google Fonts 的連結，授權全文跟著抄；`src/i18n.js` 的 `loadScFont()` 看到 `link[data-local-fonts]` 不連網）；**存檔寫成檔案**給 Steam Cloud（`src/disk.js` 在所有程式之前載入、網頁版沒有 `XIEYI_DISK` 就不做事：開機時 `userData/saves/鍵.sav` 為準讀進 localStorage，之後包 `Storage.prototype.setItem`／`removeItem` 跟著寫刪；第一次對檔（沒有 `xieyi.disk` 記號）只在本機的寫成檔、衝突的本機那份抄到 `saves-backup`，之後檔案沒了這裡也刪；`xieyi.tab.*`、`xieyi.resume`、`xieyi.disk` 不寫成檔；寫檔失敗丟錯走 `saveFail()`；`desktop/preload.js` 開 `readAll`／`write`／`remove`／`backup`／`dir`，`desktop/main.js` 同步 IPC、先寫暫存再改名）；**執行檔改名 InkWild、exe 版本號照 `GAME_VER`**（`desktop/pack.mjs` 用 @electron/packager 的 API，`npm run pack:*` 名字不變，`package.json` 的 version 不再當 exe 的版本）；**16 點小圖示**（`make-icons.mjs` 48 以下貼著鷹與山裁、描粗 16 → 40、24 → 32、32 → 24、48 → 14，24 以下不畫細邊）；**起始頁 720p**（`style.css` 最後的 `@media`：1100 以下稍收、900 以下收緊、760 以下收起按鍵一覽，冒煙測試查 1280×720 不用捲動）；Steam Cloud 的後台設定（Windows `WinAppDataRoaming`、子資料夾 `xieyi-shanhai/saves`、`*.sav`）寫在 `docs/STEAM-RELEASE.md` 5.2

## v0.9.44 起始頁標題換成完整字標（使用者定，`docs/DAILY.md`〈三十〉）

**v0.9.44 起始頁標題換成完整字標（使用者定，`docs/DAILY.md`〈三十〉）**：`assets/brand/InkWild-E-Shan-TC.svg` 內嵌成 `#title-logo`（在 `h1.title-logo` 裡、`aria-hidden`，h1 另有 `.sr-only` 的「墨畫蒼生」），兩行副題在 `.title-subs`（`.title-head` 一列）；v0.9.42 的 `#title-mark` 與大字標題拿掉；字標不轉簡體

## v0.9.45 主標誌換成五行的「水」（使用者定，`docs/DAILY.md`〈三十一〉）

**v0.9.45 主標誌換成五行的「水」（使用者定，`docs/DAILY.md`〈三十一〉）**：使用者交了金木水火土五張（`assets/brand/InkWild-{Metal,Wood,Water,Fire,Earth}-{Icon,TC}.svg`，E 的兩個檔留著當紀錄），主標誌定水——巨浪是蜃、也是水字（浪頂橫撇、浪身豎折、蜃頭撇捺，取筆勢不取間架），浪裡一葉朱紅孤帆是給試玩玩家的前提提示（造船渡海在完整版）；主標誌照舊不輪換，其他四張只用在不代表身分的地方；`#title-logo` 換成水的字標（冒煙測試查帆與印兩處朱紅）；`scripts/make-icons.mjs` 的 `MARK` 讀 `InkWild-Water-Icon.svg`，原檔整段照搬、描粗用各自的顏色、粗細照原檔座標換算，水的描粗 16／24／32／48 → 5／3.5／2.5／1.5

## v0.9.46 起始頁一筆一筆寫出水（使用者定，`docs/DAILY.md`〈三十二〉）

**v0.9.46 起始頁一筆一筆寫出水（使用者定，`docs/DAILY.md`〈三十二〉）**：`#title-logo` 的浪蓋遮罩 `#shui-ink`，照使用者的筆順橫撇（`.shui-s1`）、豎折（`.shui-s2` 浪身與內捲兩條）、撇捺（`.shui-s3` 蜃頭）沿中線描出（`pathLength=1`、`stroke-dashoffset` 1.05 → 0），暈開（`shui-wet`、`.shui-bleed`）、孤帆從左駛進來（`.shui-sail`），約 3.45 息、不擋操作；帆的 `animationend` 給 `.shui` 加 `inked` 拿掉遮罩（套著遮罩時邊緣反鋸齒會差），最後一格跟原圖逐點相同；`prefers-reduced-motion` 不動畫不套遮罩；時間在 `style.css`；試玩「待續」加「本島的木頭夠造一艘孤帆；完整版裡，膽氣夠了就出海。」

## v0.9.47 起始頁的標題那一塊置中（使用者定，`docs/DAILY.md`〈三十三〉）

**v0.9.47 起始頁的標題那一塊置中（使用者定，`docs/DAILY.md`〈三十三〉）**：`.title-head` 的 `justify-content: center`（字標與副題在面板裡左右留白一樣）、`.title-subs` 文字置中（手機上換到字標下面時跟著置中）；故事、存檔格、按鈕照舊靠左

## v0.9.48 起始頁換橫版字標（使用者選乙、收 InkWild 字距，`docs/DAILY.md`〈三十四〉）

**v0.9.48 起始頁換橫版字標（使用者選乙、收 InkWild 字距，`docs/DAILY.md`〈三十四〉）**：`scripts/make-hlogo.mjs`（`NODE_PATH=$(npm root -g) node scripts/make-hlogo.mjs --write`）從 `InkWild-Water-TC.svg` 排出 `assets/brand/InkWild-Water-H.svg`——零件不改只挪位置，浪不動（遮罩照用），「墨畫蒼生」一行由左往右、InkWild 照原檔字距放大 0.046 置中在字下、印在字的左下；`#title-logo` 的 viewBox `0 35 627 196` 與四字、InkWild、印的 transform 照同一組數字；`.title-head` 上下排、`.title-subs` 兩句並排一行（窄了換行、照基線對齊、邊距歸零）；字標高 160／132（高 1100 以下）／100（高 900 以下）點，存檔放滿時 720p、768、800、1080p 都不用捲

## v0.9.49 動畫改成先水、再船、最後蜃頭（使用者定，`docs/DAILY.md`〈三十五〉）

**v0.9.49 動畫改成先水、再船、最後蜃頭（使用者定，`docs/DAILY.md`〈三十五〉）**：橫撇 0.25、豎折 0.85 → 船身 1.75 浮出（遮罩裡黑的 `.shui-hide` 一直蓋著船、同一塊白的 `.shui-boat` 從透明浮到全白，多邊形框住桅杆船底帆、不碰浪與蜃頭的尖）、帆 1.8 駛進來 → 撇捺（蜃頭）2.45 → 暈開 3.05、鋪滿 3.3，約 3.75 息；`inked` 改在 `.shui-bleed` 的 `animationend` 加

## v0.9.50 照使用者手畫的筆順寫水、每筆寫完就齊（使用者定，`docs/DAILY.md`〈三十六〉）

**v0.9.50 照使用者手畫的筆順寫水、每筆寫完就齊（使用者定，`docs/DAILY.md`〈三十六〉）**：原本前兩筆寫不滿、等蜃頭出來後才補上；改成 ① 蜃身（中間那一長撇，從尾往右上、過頸、捲過頭頂那一道弧到頂上那一層的尖，0.1；這一筆自己寫完，不留給蜃頭）→ ② 浪頂（橫撇，0.76）→ ③ 浪身（豎折，1.32；內捲 1.62）→ ④ 船底（2.12）→ ⑤ 桅杆（從船底往上立，2.36）→ ⑥ 掛帆（2.68，`.shui-sailm` 那一塊亮起、帆 `shui-hoist` 沿桅杆升上去）→ ⑦ 蜃頭（3.22，從頭頂那道弧底下往右下到顎、沿內弧收回來，眼睛跟著出來）收筆；`scripts/make-shui-mask.py`（`python3 scripts/make-shui-mask.py index.html`）照浪那條墨線自己的子路徑做 clipPath（`#shui-cbody`／`#shui-ccrest`／`#shui-cboat`／`#shui-cshen`），蜃身與蜃頭同一個子路徑、用多邊形 `#shui-cband` 切開（頭頂下那條白舌、白舌尖與頭頂缺口尖之間、缺口），每一筆只描自己那一塊、描完那一塊就鋪齊（`.shui-fband`／`fcrest`／`fbody`／`fboat`／`fhead`），拿掉 v0.9.46 的筆畫變粗暈開（`shui-wet`）、v0.9.49 的黑蓋子 `.shui-hide` 與 `.shui-boat`、帆從左駛進來，`.shui-bleed`（4.0）只當收尾記號，約 4.1 息；最後一格照舊跟原圖逐點相同

## v0.9.51（使用者定）

**v0.9.51（使用者定）**：① 蜃身那一筆的方向反過來，從右上到左下（從頂上那一層的尖起筆、沿頭頂那一道弧往左、過頸往左下撇到尾），其他不動；冒煙測試查它從右上起筆

## v0.9.52 擋光的字有實底（使用者定，先渲染一版看）

**v0.9.52 擋光的字有實底（使用者定，先渲染一版看）**：擋光的字（DB 的 `opaque`）只有磚、甓、門、墟四樣，`render.js` 的 `BLOCK_FILL` 給它們墊一層實底與一圈縫（磚淺棕、甓淺青灰、墟淺灰；門要跟磚分得開，使用者定：朱漆 `#a8452f`、字寫米色，撞剩一半漆剝成淡底、字照舊變紅），看得出是一塊擋光的東西、不是紙上寫了字；光照到牆面為止（被照到的擋光格整格亮，照舊）；窗被燈看得見就整格亮（`lightShape()` 的 `rects` 加窗），不再被旁邊的磚角在窗格上投出一塊黑；擋光的範圍（哪些字擋光）沒動，盤點與待決定的在 `docs/DAILY.md`〈三十八〉

## v0.9.53 門跟窗一樣（使用者定）

**v0.9.53 門跟窗一樣（使用者定）**：門不墊底、不擋光（DB 的 `門` 拿掉 `opaque`）——光從門照得出去、獸看得進來，被燈看得見就整格亮（`lightShape()` 的 `rects`；v0.9.55 起不再整格亮，照射線），撞剩一半照舊字變紅；v0.9.52 的朱漆門作罷；擋光的字只剩磚、甓、墟；戈照舊刺不穿門（`geLine()` 另外擋）；窗的睡覺加成照舊只數窗

## v0.9.54（使用者定，`docs/DAILY.md`〈三十九〉）

**v0.9.54（使用者定，`docs/DAILY.md`〈三十九〉）**：**擋光的格子只亮朝光的那一半**（`lightShape()` 的 `rects` 改成一組四個數 `[x, y, 寬, 高]`、`lightMap()` 照寬高挖洞：哪一面朝燈芯、外頭又是燈看得見的空地，那一面的半格亮；兩面朝光兩個半格；一面都不朝光、只有斜角空著（屋裡的牆角）亮那四分之一格；窗門照舊整格）；**墟加殘邊**（`render.js` 的 `ruinPath()`：朝外的邊啃缺口、兩邊朝外的角崩一塊，挨著擋光格那邊直的，照座標雜湊、每次一樣）；**成就**（`src/ach.js` 的 `window.ACH`，五十二條、八組，`id` 就是 Steamworks 的 API 名、定了別改；跟著人不跟著局：`xieyi.ach` `{ v, got }`，桌面版寫成 `.sav` 跟著 Steam Cloud；**測試格拿不到**；不給任何好處；`game.js` 的 `ach(id)` 在事件當下解鎖（生火、睡屋裡與居裡、收成自種、釣上、窯取出、調和、魄燒掉、雷劈不死、打雀招蝗），`achScan()` 每 `ACH_SCAN`=2 息照存檔狀態補（舊存檔讀進來一次列名補記），`achPop()` 右邊的通知 `#achpops` 一個一個來；見聞錄多一頁「成就（n／52）」一直在，起始頁 `#btn-ach` 開 `#achpanel`；原本每局斃魔王的「成就」改叫**戰績**（`#j-feats`、求教時的「看戰績」）；試玩只記本機不報 Steam、試玩最後一夜天亮先看一次；桌面版 `desktop/preload.js` 的 `XIEYI_STEAM`（`unlock`／`sync`／`state`）→ `desktop/main.js` 叫 steamworks.js 的 `achievement.activate()`，沒裝套件（`no-module`）、沒 App ID（`no-appid`，找 `XIEYI_STEAM_APPID`、`SteamAppId`、執行檔旁的 `steam_appid.txt`）、Steam 沒開（`no-steam`）都不做事；圖示與後台的表 `NODE_PATH=$(npm root -g) node scripts/make-ach-icons.mjs` → `assets/achievements/<API名>.png`／`_locked.png`（256×256）、`docs/ACHIEVEMENTS.md`，改清單就重跑；上 Steam 的步驟 `docs/STEAM-RELEASE.md` 5.3）；觀星：升不到 25° 的宿升到離最高處 `XIU_NEAR_TOP`=4° 內也記（尾宿在北緯 32° 最高 18.5°，原本永遠記不到，`xiuNow()` 多回 `top`）

## v0.9.55（使用者定，`docs/DAILY.md`〈四十〉）

**v0.9.55（使用者定，`docs/DAILY.md`〈四十〉）**：**夜裡擋光的字塊底不亮，字換成暗光字**（乙）——磚、甓、墟的底塊照樣蓋夜色、跟旁邊照不到的地一樣暗，光只照到它們四周（`lightShape()` 不再回 `rects`、不給擋光格挖亮洞，v0.9.54 的半格亮作罷）；**照這一天的晨昏換字**（v0.9.17 起每一天的日出日落照北緯 32° 跟節氣走，`CAL.dawn(d)`／`dusk(d)`；換字在「昏」與「晨」：日落後、日出前各二刻半 `GLOW_KE`=0.025 日，`g.glowNight()`——冬至昏約 17:33（酉時）、晨約 06:27，夏至昏約 19:39（戌時）、晨約 04:21，春秋分昏 17:36、晨 05:24；日落那一刻夜色才蓋一半，淡的暗光字換上去像字突然消失，所以放在天黑透一些的昏）：過了昏，地上畫的那一輪不畫擋光字的墨字（`nightGlyph`），只記下它的位置、大小、斜度、字（`wallPos`）；`render.js` 的 `drawWallGlow()` 在夜色之上照同一組數字畫一個暗光字——一格只畫一次，不在墨字上疊（使用者定）；到了晨換回墨字。暗光字的透明度＝`WALL_GLOW` 的底 0.24 ＋ 0.38 × 近燈的程度（朝著燈、外頭那一格燈看得見的才算近燈，記在 `walls`，屋裡牆角只有斜角空著的也算；同一塊幾盞燈取最亮的），朝燈的照燈色、外加一圈淡暈；不朝燈的只剩一點微光；**窗、門不再整格亮**（v0.9.52／v0.9.53 的整格亮作罷），照射線照到哪亮到哪，旁邊的磚角投在窗格上的影子是真的

## v0.9.56 只有燈照著的字發光，同時慢慢變亮慢慢變暗（使用者定：一下子亮起來詭異、一個字一個字換也怪，`docs/DAILY.md`〈四十一〉）

**v0.9.56 只有燈照著的字發光，同時慢慢變亮慢慢變暗（使用者定：一下子亮起來詭異、一個字一個字換也怪，`docs/DAILY.md`〈四十一〉）**：照著＝燈照得到它那一面（`lightShape()` 的 `walls`）且整塊至少百分之一落在燈的半徑裡（`renderer.cover()` 算格子與圓重疊的面積、`WALL_COVER`=0.01、`litWalls()`；人身上的光只在 `torchLit()` 時算，半徑照 `playerLight()`），**照不到的整夜是墨字**（v0.9.55 的 0.24 微光拿掉）；`g.wallGlow()`（0 墨字、1 光字，全畫面同一個數；`glowNight()` 拿掉）以昏、晨為中點前後各 `GLOW_FADE`=0.025 日——傍晚從日落起、到日落後五刻亮足，清早從日出前五刻起、到日出換回墨字；換到 L 成（`WALL_SWAP`）：L 0 到五成光先從字的外圍暈出來（`wallHalo()`、`haloGlyph()` 只畫字的影子），L 五成上下約一息墨字退掉（`wallInk()`）、筆畫換成六成亮的光（`wallLight()`）並描一圈貼著筆畫的細光邊（`edge`），之後慢慢亮足；同一個位置、大小、斜度（`wallPos`），換完只剩光字、不疊字；燈點上熄了、人帶著光走近走遠，那幾塊照 `WALL_EASE`=0.6 息跟上（`renderer.wallOn`，`L = wallGlow() × 照著幾成`）；換字的時候擋光字的墨字等地上畫完才畫（地上的燈火當幀算得到，生靈身上的光用上一幀的 `lastMobile`）；慢慢交叉淡換不行（深的墨筆畫與淺的光筆畫疊著互相抵消，量過最差時二十塊有十塊看不清），所以真正換的那一下要短

## v0.9.57 只漸進變色、不閃（使用者：快換那一下看起來閃了，`docs/DAILY.md`〈四十二〉）

**v0.9.57 只漸進變色、不閃（使用者：快換那一下看起來閃了，`docs/DAILY.md`〈四十二〉）**：v0.9.56 的快換、細光邊、光暈高峰（`WALL_SWAP`、`wallHalo()`、`edge`）拿掉——墨字照舊畫在夜色底下、光字整個蓋滿才拿掉（`wallInk(L)`），夜色之上疊同一個字、顏色固定是全黑時光字的樣子（`wallFinal()`：底塊蓋夜色 `NIGHT`／`NIGHT_A` 後照 (`WALL_GLOW` 底 + 近燈 × 近的程度) 疊燈色，算成一個不透明的色，近的程度切十一檔免得點陣快取一直長）、透明度 L（`wallLight(L)`），看起來是一個字從墨色一路變到光色；亮度跟底一樣的那一段（深字變淺字一定會經過，`wallCross()` 照當下的夜色 `renderer.dark` 算是 L 幾成）先暈一層燈色的暗紅（`WALL_TINT` 燈色 × [0.45, 0.2, 0.05]、最濃 0.7、寬 0.16，快亮足時收掉），靠顏色跟偏藍的底分開；量過亮度只往一個方向走（不閃）；朝燈的淡暈跟著 L 慢慢起來

## v0.9.58 成就圖示字有其性（使用者定，`docs/DAILY.md`〈四十三〉）

**v0.9.58 成就圖示字有其性（使用者定，`docs/DAILY.md`〈四十三〉）**：五十二枚照字的特性畫（火冒火苗、旦是日出地平線……），六批一批一批過；共用紙底一圈細框，沒拿到的只有雙鉤、拿到的填墨加字的樣子；畫法在 `scripts/ach-art/art.js`（`ART[id](x, g, t)`、`LOCK_HINT`，t 給動畫用，Steam 取 t = 0），字照霞鶩文楷 TC Bold 的輪廓 `scripts/ach-art/glyphs.js`（`make-glyphs.cjs` 用 opentype.js 產生，改了 `ach.js` 的字要重跑），偏旁照整塊輪廓挑（`split()`／`splitBy()`，不照方框切、光暈墊在別的筆畫底下）；`scripts/make-ach-icons.mjs` 改用它重產 `assets/achievements/` 與 `docs/ACHIEVEMENTS.md`；日常的鋪在紙上不加背景、大成就畫滿；鵬用水墨剪紙樣的放射羽（字當鳥身、不加圈、翼尾不接字）、服是「服！」；隱藏成就沒拿到時「？」旁一點小提示（服四顆淡金珠、蝗被打的雀與小蝗、雷小閃電），`ach.js` 的 `hint`（遊戲成就清單寫「隱藏成就。」加這句；Steam 解鎖前不顯示，要顯示得在後台取消隱藏）；字照墨跡置中、遊戲裡小印下緣墊 `.05em`；遊戲裡的小印照舊是字，要換成這套圖得另問（單檔約大三成）

## v0.9.59（使用者定，`docs/DAILY.md`〈四十四〉）

**v0.9.59（使用者定，`docs/DAILY.md`〈四十四〉）**：**不寐**——`p.awake`（醒著幾日，存檔）睡一覺、重生歸零，開局第一到第三日不累加（`WAKE_FREE_DAYS`=3），還沒打完的大魔王戰中（人在地界裡）與試煉中只算 `WAKE_FIGHT`=0.4（「條件拉長 2.5 倍」做成計時變慢）；`wakeK()`：醒滿 `WAKE_START`=3 日一倍、每多一日加一倍、`WAKE_MAX`=5 封頂，三種難度一樣、試玩與閒遊照罰、測試格不罰；一倍是力回慢 `WAKE_STA`=0.15、愜意每息多掉 `WAKE_SAN`=1/60、吃飽穿暖愜意也不回、每 `WAKE_DOZE` 60–90 息打一次盹（`p.dozeT`=`WAKE_DOZE_T` 1 息 `canAct()` 假、`handleMove()` 不走，`render.js` 畫上下兩片眼皮），幾倍就乘幾倍（盹的間隔除以倍數）；`wakeTick()`（`update()` 裡）、`wakeText()`、右下 `#debuffs.tired`「倦 · 醒著第幾日 · 罰幾倍」、兩日半 `WAKE_WARN` 先說一聲；**方舟上的床**——船的紀錄 `bed: [i, j]`（照南北長數，東西長兩數對調，船轉身照同一個轉置跟著轉），`shipBedCell()`／`deckBed()`／`isDeckBed()`／`deckBedNear()`／`offBed()`／`placeDeckBed()`（船上選中床 F，一艘一張、孤帆放不下）／`takeDeckBed()`（E 拆下先問），`pass()` 床那格擋路，`shipRec()`、收船 `keep`、`doBoard()`、遠海死了落荷包、`world.serialize()`／`restore()` 都帶著，讀檔照二乘三驗；船毀了床沉（`wreck()`）；`sleep()` 船上身旁一格有床就睡得著（方圓 `SHEN_NEAR` 有蜃不行，有魄要 `pearlShip()`），船上的床不寫 `p.bed`；船艙列 `.bd`、`shipText()` 寫「甲板上有床」；**陸上走路慢一成**（`LAND_PACE`=0.9，`tryStep()` 不在船上、水裡、撐竹筏過水時除以它，`WALK_FAST` 照乘）；**小印畫成圖**——`scripts/ach-art/art.js`、`glyphs.js` 搬成 `src/ach-art.js`、`src/ach-glyphs.js`（index.html 在 `ach.js` 後面載，`make-ach-icons.mjs` 與 `make-glyphs.cjs` 跟著改路徑，字形輪廓照 SIL OFL 1.1 在檔頭附授權全文），`ACH.seal(id, got, ch)` 寫空畫布、`ACH.paint(root)` 一幀畫十來毫秒、每枚 256 的只畫一次快取（見聞錄、起始頁成就面板、`achPop()` 都用），沒有 `ACH_ART` 就照舊寫字；**Steam 的隱藏成就露提示**——`FU`、`LOCUST`、`BOLT` 不勾 Hidden、說明欄填提示（`ach.js` 加 `enHint`），`docs/ACHIEVEMENTS.md` 照這樣產生、`docs/STEAM-RELEASE.md` 5.3 改寫

## v0.9.60（使用者定，`docs/DAILY.md`〈四十五〉）

**v0.9.60（使用者定，`docs/DAILY.md`〈四十五〉）**：隱藏成就後兩條的提示再含蓄——飛蝗「螳螂捕蟬，黃雀在後。」、雷擊不死「天有不測風雲。」（`ach.js` 的 `hint`／`enHint`），沒拿到的圖示一起淡化（`src/ach-art.js` 的 `LOCK_HINT`：蝗只留一隻小雀、雷只留一朵淡雨雲）；Steam 上這兩條帶 `steamHidden` 照舊勾 Hidden（名字本身就說了答案），只有 `FU` 不勾、說明欄填提示（`make-ach-icons.mjs` 照這樣產生 `docs/ACHIEVEMENTS.md`、`docs/STEAM-RELEASE.md` 5.3 改寫）

## v0.9.61（使用者定）

**v0.9.61（使用者定）**：燈帽壽命 +25%——一根蠟燭 `HAT_FUEL` 400 → 500 息（`ITEMS['燈帽'].fuel`、配方 `hat` 的說明、續蠟燭的話、生存之道跟著改），v0.9.61 以前存的存檔讀進來，身上、囊裡、櫃裡燈帽剩的蠟燭照樣 ×1.25（`load()` 看 `s.ver`）

## v0.9.62 極端測試第三輪（四組）的修正（`docs/DAILY.md`〈四十七〉）

**v0.9.62 極端測試第三輪（四組）的修正（`docs/DAILY.md`〈四十七〉）**：醒著幾日讀檔歸零（`load()` 抄回的那一串補 `awake`，讀檔時 `p.wakeShown` 設成當下倍數）、照幀率漲（`wakeTick()` 每幀不取四位，存檔才取）；割草驚出的蛛不生在人那格（`spawnSpiderNear(x, y, px, py)`）；共工的淖焦不落在走不過的格（`mudSet()`、`gongMeteor()`）；光暈模糊好存成點陣（`render.js` 的 `haloBmp()`、`haloCache`），光形快取滿了丟最早的一半；起始頁「這一刻也存在第幾格」照玩了多久的差取絕對值、讀格落筆刪匯入回車之前先重讀（`boot()` 的 `refresh()`），刪格匯入後重畫「繼續遊戲」，「讀這格」的字，超出試玩時回車讀選著的格；`disk.js` 讀不到資料夾拿掉記號、說一聲（`XIEYI_DISK_FAIL`、`#backup-note`），第一次對檔寫不進去不寫記號，衝突照 `savedAt` 比、本機新留本機，`xieyi.ach` 兩邊併；渡海照 `sameGame()` 清原格；成就：破曉待旦照日出（`achScan()` 的 `past(n)`）、待旦說明不提魄、刳木為舟要下水、調和 `demo: 1`、`ach.js` 寫前併 localStorage 並聽 `storage`、補記排隊（`achQ` 的 `{ many }`）、`ACH.paint()` 頭一張下一幀；燈帽 ×1.25 遞迴櫃、小囊荷包、搬家那一包（`hatUp()`、`this.hatOld`）；停著就醒盹、罰重了重排盹、試煉中的字、觀星打盹低頭（`gazeBlock()`）；戰事一了解魔王的窒毒（`endFight()` 的 `bossAfflictOff()`），窒懼亂吹熄與 `craftLog`（`craftLogKeep()`）存檔、讀檔丟影子的與戰事已了的；牆角（`entities.js` 的 `cornerShut()`、`CORNER_FREE`=魄鷹雕畢：兩旁都走不過的斜角，獸走不過咬不到、人砍不到）；分頁被接手時匯出記憶體裡的局（`saveObj()`、`Xfer.openExport(n, obj)`），換難度照實說，寫不進鎖先拿掉舊的；怪存檔（衣甲格、船身座標、不認得的一頓）照型別收；船數上限擠掉有床的方舟說一聲；冒煙測試兩段先拿開天然的雨與洞窟的暗

## v0.9.63（使用者對〈四十七〉四問的答覆，`docs/DAILY.md`〈四十八〉）

**v0.9.63（使用者對〈四十七〉四問的答覆，`docs/DAILY.md`〈四十八〉）**：被青冥落羽繳住、落地的蠱雕與大風照地上算（`skyFolk()` 看 `tied`：九閽鳴雷全傷、青冥落羽一成；大風的 `perch` 照舊算天上）；容膝安居乘桴八荒的說明寫明條件（三十八格、四百格的陸塊、應戰才算、不周山要三魂環）；`p.warned` 存檔；**讀檔甩掉追兵照蜃罰**（`pursuit()`、存檔的 `chase`、`CHASE_KEEP`=4 息、`CHASE_R`=12 格、`CHASE_MINI` 鑿齒蠱雕畢方在 `MINI_BAR_R` 內，`entities.js` 的 `e.chaseAt` 在朝人的 `stepTo()`、`maul()`、`bite()` 記；讀檔時跟蜃一起只減一回 `SEA_PENALTY`=5 重；被追著時 `changeDiff()` 擋住）

## v0.9.64（使用者定，`docs/DAILY.md`〈四十九〉）

**v0.9.64（使用者定，`docs/DAILY.md`〈四十九〉）**：觀星時銀河那一層跟著天每幀重畫（`src/sky.js` 的 `draw()`：視角或恆星時一動就 `drawMilky()`，原本每 0.12 息才畫一次，星每幀動、銀河一格一格跳；量過畫一次不到 1 毫秒；完全沒動照舊用存著的那張）；SteJoy 預告第 40 秒觀星的上下抖是錄影腳本的事（挨了打遊戲讓你低頭、腳本每幀又把頭拉回去），在 SteJoy 庫的 `tools/capture/` 修

## v0.9.65 逍遙與各難度的死亡懲罰（使用者定，`docs/DAILY.md`〈五十〉）

**v0.9.65 逍遙與各難度的死亡懲罰（使用者定，`docs/DAILY.md`〈五十〉）**：新難度**逍遙**（`DIFF.story`、鍵 `story`、`DIFF_ORDER` 排最前；數值照入門 `base: 'easy'`，照難度分的表走 `tier()`：護駕 `GUARD`、修船、撐船、蠱雕啼與懼、白虎嘯）——死了不落荷包（`die()` → `fallDown()`，`p.fallCause` 存檔）：畫面變灰（`#fall`、`body.fallen`），`XY_GRAY`=0.5 息後出「原地復活」「存檔回主頁」（`showFall()`／`fallPick()`，回車＝原地復活），原地復活倒數 `XY_COUNT`=3 息（`CAL.cn()`）再 `reviveHere()`：命至少六十、力滿、愜意至少五十、毒窒懼亂解掉，`p.reviveT`=`XY_SAFE`=3 息不受傷（`hurt()` 回 0、魄不蝕心、`人` 閃），三格內的獸推開 `fallPush()`（`XY_PUSH`），淹死、熔岩兩格內、站不住的挪到最近能站的陸地，餓死凍死的飽暖補到六十，時間不跳、醒著幾日不歸零；戰中的魔王回 `XY_HEAL`=5%、共工 `XY_HEAL_GONG`=3%（`fallHeal()`：`MINI_BAR_R` 內敵對或惹惱的與戰中的魔王，寵物影子魄不算）；`noWake` 不睡不罰；`noBossT` 魔王戰不限時但計時，從進去起每 `XY_ASK`=3000 息問一聲（`bossGoOn()`、`f.asked`：繼續／認輸），命條旁寫已打幾息（`fightTimeText()`）；`calm`：認輸不罰、閒遊三個開關一直開（`idleOn()`，暫停面板不出那一列）、讀檔甩掉追兵不罰；成就照舊（「服了」本來就要全程大師）、戰績不加字；換難度照舊。**各難度死了剩幾成**：`DIFF.*.keep` 入門 0.7、資深 0.5、大師 0.4，死在神獸魔王共工手上 `DIFF.*.bigKeep` 0.8、0.7、0.6（`BIG_DEATH`／`DEATH_KEEP` 拿掉；死訊照實寫 `keepText()`／`cheng()`、`DEATH_WORDS`）

## v0.9.66 不推主線也好玩：蠶桑與茶、琴、節令、寫生（使用者定 1、2、5、6；3 字民與村、4 手柄下一輪；`docs/DAILY.md`〈五十一〉）

**v0.9.66 不推主線也好玩：蠶桑與茶、琴、節令、寫生（使用者定 1、2、5、6；3 字民與村、4 手柄下一輪；`docs/DAILY.md`〈五十一〉）**：**柘與茶**——桑是扶桑傳送點的字，養蠶用柘；`world.chunk()` 生成底稿時照 `G.wildPlant()` 把一些木換成柘（`ZHE_P`=0.07）、山腳草坡換成一片片茶（`TEA_CELL`、`TEA_GARDEN`、`TEA_P`，兩格內有山石岩磊），只在本島、青野、川原、原點 `PLANT_CLEAR`=24 格外（`G.natTile()` 不變）；春分到霜降（`PLUCK_TERMS`）面向按 E `pluckAt()`／`finishPluck()`：茶五日一回（`TEA_REST`，`TEA_YIELD` 明前四、雨前三、夏秋一芽）、柘一日一回兩片柘葉，`world.plucked` 存檔 `plk`；清明到芒種（`WORM_TERMS`）摘柘葉 `WORM_P`=0.25 帶下二到四隻蠶；**箔**（竹三，tile `箔`）擺在屋裡（`world.trayInside()`），拿著蠶、柘葉面向按 F `trayPut()`、按 E `trayGather()`，`world.trays`（存檔 `trays`）換日 `trayTick()`（`G.SILK`：一箔十二隻、葉二十四、一片四隻、二十日結繭、沒葉餓死四分之一、屋外不長、立冬到立春凍死，`onTray` → `trayNews()`）；`G.POT` 多炒茶（茶芽三 → 茶二）、烹茶（茶一淡水 → 茶湯，`keep`）、繅絲（繭三淡水 → 絲一）、粽、月餅；茶湯 `food.tea`：愜意 +10、`p.yu.teaUntil` 四分之一日清神（`teaOn()`：`wakeK()` 少一倍、不打盹、力回 ×`TEA_STA`）；絲二給琴換絲弦（配方 `qinsilk` 的 `restring`）、絲衣（襯、`silk`，`sanUp()` ×`SILK_SAN`=1.1）。**琴**（木三麻四，`ITEMS['琴'].qin`）：選中 V `startQin()`，`qinKey()` 數字鍵 1–0（`G.QIN_NOTES`／`QIN_HZ`，`SFX.qin`）、V／Esc／走動／挨打停（`stopQin()`、`qinTick()`），`#qinbar` 琴譜 `buildQinBar()`；隨手彈 `QIN_SAN`=0.5、一日 `QIN_SAN_DAY`=15，五首 `G.QIN_TUNES` 一日一回 `qinTune()`：鹿鳴（消氣、鹿 calm）、流水（水邊，`lureOn()` 垂釣 `biteWait()` 減半）、平沙落雁（fx geese）、梅花三弄（冬天暖 +15、`plumOn()` 雪裡站著不凍）、鷗鷺忘機（雀落身邊、`scareUntil`）；絲弦 ×`QIN_SILK`=1.5。**節令**（`CAL.festival(d)`／`FEST_DAYS`，閏月不算；`G.FESTS`、`festTick()`、`festReward()`、`p.yu.festDone`／`festSeen`／`festLog`）：上元燈三盞 `LANTERN_N`／`LANTERN_R`、端午在船上三面「標」競渡 `raceTick()`／`raceMarks()`（render 畫標）、七夕抬頭鵲橋（`sky.js` 的 `o.qixi`、回傳 `qixi`，織女一 4、河鼓二 11）、中秋抬頭見月（`moonK`）、重陽站台或身旁三格山 `HIGH_N`、除夕守歲 `p.yu.shousui`（`chuxiNight()`、`sleep()` 記 `slept`，記在除夕那一年）與爆竹（除夕夜灶鼎添竹 `crackers()`、`SFX.cracker`，`CRACKER_R`=12 格魄散）；粽、月餅 `food.fest` 那天吃愜意 +`FEST_FOOD_SAN`；狀態列寫節名、農書時令列節令與茶蠶。**寫生**（X，`PANELS` 多 `xie`）：`openXie()` 截 `#world`，`XIE_FRAMES` 冊頁手卷扇面立軸、`xieCompose(outW)`（綾紋、畫心、扇骨、天地桿、題字直排、白文朱印）、`xieKey()`（1–4、Q 設色水墨、T 換句 `G.XIE_LINES`、Y 換印 `G.XIE_SEALS`、方向鍵構圖、+−遠近、Enter `saveXie()` 存 PNG，`Xfer.saveFile` 收 Blob）；題字不給打字。**一鍵截圖**（使用者提）：`/`（`Slash`／`NumpadDivide`）`snapshot()` 把 `#world`（觀星時 `#sky`）存成 PNG、不帶介面，白光一閃 `#shotflash`；生存之道開著時 `/` 照舊跳檢索框（那邊的 capture 監聽先攔），寫生裡不作數。`p.yu` 存檔、換難度跟著挪 `teaUntil`／`lureUntil`／`plumUntil`；四樣都不給成就

## v0.9.67 起始頁改版、難度改名（使用者定，`docs/DAILY.md`〈五十二〉）

**v0.9.67 起始頁改版、難度改名（使用者定，`docs/DAILY.md`〈五十二〉）**：故事只留兩句（其餘讓玩家自己發現）；生存之道是一本線裝書（`#btn-help.book`、`.slip` 直書題簽）擺在故事那一欄（`.intro`／`.introtxt`）右邊；難度是頁籤（`.diffrow button.tab`、墨點 `.drops` 標輕重），選中的那頁跟底下的說明框 `.diffpane` 連成一塊、說明開頭寫名字（`#diff-desc .dname`），`#diff-hint` 擠在頁籤右邊不另起一行；文字一欄是藥丸切換（`.seg`）、寫明遊戲裡也能隨時換；落筆 `.brush`（墨筆遮罩）、匯入存檔 `.leaf`（折角紙）、成就 `.seal`（朱印直書）、吐槽 `.bubble`（最下一行 `.footrow` 右邊的對話框，使用者定）；`#new-hint` 在落筆那一列；試玩那一行 `#demo-note` 併進故事那一欄；1280×720 八格放滿正式與試玩都不用捲；生存之道目錄 17 點；**難度改名：入門、資深、大師 → 初履、人間、宗師**（只改 `DIFF.*.name` 與看得到的字，鍵不動；本檔上面寫的簡單一般困難＝入門資深大師＝初履人間宗師；舊戰績字串讀檔時 `Game.diffRename()` 換；成就 `MASTER`／`FU` 的說明跟著改、英文 Grandmaster，Steam 後台要照 `docs/ACHIEVEMENTS.md` 改）；四樣都不給成就

## v0.9.68 八格收進「存檔」（使用者定，`docs/DAILY.md`〈五十三〉）

**v0.9.68 八格收進「存檔」（使用者定，`docs/DAILY.md`〈五十三〉）**：起始頁 `.saverow` 左邊「繼續遊戲」`#live`、右邊一疊紙的 `#btn-saves.stack`（`#saves-count` 存了幾格、讀不出來的格 `.alert`）；八格 `#saves` 與匯入 `#btn-import` 搬進浮窗 `#savepanel`（z 11、在 `#xfer` 底下；`openSaves()`／`closeSaves()`／`savesOpen()`，Esc、點外面、「合上」收起）；落筆寫 `target()`：在「存檔」裡點過格（`chosen`）寫那格，沒點過寫第一個空格 `freeSlot()`（測試格不算），沒有空格才照上回玩的那格、按兩次才覆蓋；`#new-hint` 寫落筆寫哪一格（`newHint()`）、浮窗裡 `#saves-hint`（`slotMsg()`、`say()` 兩處都寫）；「存檔」開著時回車讀框起來的那一格；v0.9.43 的起始頁收緊改到高 640 以下才用；冒煙測試的 `drawer()`／`tap()` 點格子前先打開、點落筆前先合上

## v0.9.69 字民與村（第一版；使用者定 1 甲重在讀、2 乙小村分兩步、3 甲不死回字典、4 不買賣不收錢不繁衍不婚嫁只做字義的事、5 甲偏旁散在紙上、6 甲可做可不做、地點丙：字的效果哪裡都寫得成、字民只在村地；只用繁簡一體的字、原文不確定的不用；`docs/DAILY.md`〈五十四〉）

**v0.9.69 字民與村（第一版；使用者定 1 甲重在讀、2 乙小村分兩步、3 甲不死回字典、4 不買賣不收錢不繁衍不婚嫁只做字義的事、5 甲偏旁散在紙上、6 甲可做可不做、地點丙：字的效果哪裡都寫得成、字民只在村地；只用繁簡一體的字、原文不確定的不用；`docs/DAILY.md`〈五十四〉）**：`game.js` 的 `WRIT`、`CUN_R`=20（村井方圓，`cunWell()`／`inCun()`）；休 `xiuTick()`（四鄰木林柘、不動 `XIU_T`=3 息、沒挨打：力回 ×`XIU_STA`=2、愜意 +`XIU_SAN`）、明 `mingOn()`（`clearNight()`、`moonUp()`、屋裡有窗：不算沒燈、睡覺窗加倍）、囷 `qunAt()`（籬圍沒頂的甕，`jarAge()` 穀不變老）、`ziWrote()` 記 `p.cun.wrote`；偏旁子（ITEMS `子`）晴夜有月面向村井 E `cunWellRead()`；字民「字」（DB `字`）在村地的屋裡 F `placeZi()` → `ziBorn()`（`c.min`、天雨粟 `ZI_RAIN`=6、鬼夜哭 `c.cry`／`cunCryNight()`），`entities.js` 的 `canStand` 放他進屋、只在那間屋走，`cunTick()` 收掉再放回、`cunDay()` 吃村地甕櫃的穀（先陳）、飽了村地的田快 `ZI_GROW`、連 `ZI_LEAVE`=3 日沒吃沒住回字典 `c.left`；`talkZi()`、村門 `cunDoor()`；見聞錄「字典」`ziHtml()`；存檔帶 `cun`；灾（非繁簡一體）、囚困圂信苗（這一輪沒對到原句）、家（形聲）、安（性別）先不用

## v0.9.70（使用者定，`docs/DAILY.md`〈五十五〉）

**v0.9.70（使用者定，`docs/DAILY.md`〈五十五〉）**：**天雨粟落下來**——`render.js` 特效 `grain`（「粟」從六到十格高處落下、越落越快、落地一彈揚土淡去，0.68–0.84 格，畫在夜色之上），`ziBorn()` 推 `ZI_RAIN_FX`=14 粒（給的穀照舊 `ZI_RAIN`=6）；夜色之上的特效改成一張表 `AFTER_NIGHT`（順手補上 v0.9.21 起漏畫的鯤影 `kun`、鵬影 `peng`）；**初履、逍遙的魄不越來越快**——`DIFF.easy.ghostFlat`（逍遙照 `Object.assign` 抄初履），`ghostSpeed()` 看到就一直是 1，第廿夜起每四夜快一成只在人間、宗師；初履還了願，閒遊的「魄不再越來越快」固定開著、按不動

## v0.9.71 逍遙（使用者定，`docs/DAILY.md`〈五十六〉）

**v0.9.71 逍遙（使用者定，`docs/DAILY.md`〈五十六〉）**：**燈不會壞**——`DIFF.story.lampSafe` → `world.lampSafe`，會毀燈的只有雨 `rainLamps()` 與冰雹 `startHail()`，兩條都先看它（風火獸雷本來就碰不到燈；自己拆照舊）；**魄慢三成**——`DIFF.story.ghostK`=0.7 乘在 `ghostSpeed()`；**野獸不先動手**——`DIFF.story.beastPeace` → `ents.peace`，`entities.js` 的 `PEACE_BEASTS`（虎豹狼蛇豬蛛）、`PEACE_HOME`、`peaceful()`：沒被惹（`angry`／`provoked`）就閒晃、`isHostile()` 回假，惹了照常撲、`RILE_CALM` 息或走出 `RILE_GIVEUP` 格消氣，霜降豺乃祭獸照舊；大魔王、小魔王（蜃鑿齒蠱雕畢方，照字面算進魔王）、神獸、共工、影子照舊

## v0.9.72 逍遙的小魔王（使用者定，`docs/DAILY.md`〈五十七〉）

**v0.9.72 逍遙的小魔王（使用者定，`docs/DAILY.md`〈五十七〉）**：下手九成、行動八成、命不動——`DIFF.story.miniDmg`=0.9（`game.js` 的 `miniK(e)`：`MINI_TYPES` 不算影子，乘在 `hit()`、`ramShip()`、`harpyCry()`，訛火 `fireTick()` 也乘）、`DIFF.story.miniSpd`=0.8（`ents.miniSpd`，`entities.js` 小魔王的 `moveT` 倒數乘它；出手冷卻 `e.atk` 不動）；蠱雕俯衝一格 0.16 → 0.2 息，跟人走路差不多快

## v0.9.73 魄來的頭一夜與試玩、審查的缺陷（使用者定，`docs/DAILY.md`〈五十八〉）

**v0.9.73 魄來的頭一夜與試玩、審查的缺陷（使用者定，`docs/DAILY.md`〈五十八〉）**：`DIFF.*.ghost` 逍遙 18、初履 15、人間 12、宗師 9（原本 21／21／13／9，`GHOST_OLD`；v0.9.73 以前、還沒碰過魄的存檔讀進來跳「魄來得早了」）；試玩照甲：`server.js` 的 `demo: {}`（`build-single.py --demo` 也是），`demoNights()` 照這一局的難度、起始頁 `demoNote()` 照選的難度寫、`Game.demoBeyond()` 照存檔的難度、試玩裡換到已過了的難度不給換；成就待旦（`NIGHT13`）改「熬過魄來的頭一夜」照難度；缺陷：訛火 `p.hurtT` 從註解挪回、`thawPurses()`（逍遙換出去與閒遊關掉共用）、雷擊不死照 `p.hp`、守歲睡前判（除夕夜死了也不算）、門按 E 是說話的視窗 `askRoad()`（`roadLine()` 指路＋拆下這扇門，村門 `cunDoor()` 頭一句也指路）、字民兩格內 `idleTile()` 面前是空地才說話、`peaceful()` 不算 `callBy`、鹿雀看 `calm`、琴 `single`（櫃荷包小囊帶 `silk`）、撫琴時開著面板數字鍵給面板、子一夜一回 `c.ziNight`、`festFoodOk()`、字民吃村地最陳的穀、`stillT`／`snowT`／`knock` 存檔、說明文字照逍遙改

## v0.9.74 手柄試做（測試服；使用者提，`docs/DAILY.md`〈五十九〉）

**v0.9.74 手柄試做（測試服；使用者提，`docs/DAILY.md`〈五十九〉）**：`src/pad.js` 重寫（`window.PAD`，在 `game.js` 後、`hans.js` 前載入；`archive/gamepad/` 的 v0.15–v0.26 舊做法照舊封存、不動）：每幀讀 `navigator.getGamepads()`，照狀態（`modeNow()`：最上面那層 `.overlay` 是 panel，否則 gaze／qin／sail／world／idle）發成鍵盤事件（`send()` 發在 `document`、`hold()` 按著走、`tap()`）或點面板（`nav()` 照位置移 `.padfocus`、`activate()` 囊格櫃格照 mousedown、`tabStep()` L R 換頁籤、右搖桿捲動）；標準對應直接用，非標準的鍵 0–11 照標準位置讀（Switch 的 DirectInput 順序），值超出 ±1 的軸是帽子（`HAT_V`，閒置 1.2857／3.2857）；只讀一支（`choose()`：先有人按的那支，同時按認標準的，之後只有另一支有人按、這支沒有才換）；布局 `family()` 照名字猜任天堂／Xbox／PlayStation（`POS`、`LBL`），手柄頁可換；A E（按著）、X F、Y V、L R 換囊格、ZL P、ZR O、LS L、RS Y、− M、＋ Esc，右搖桿撥一下 C R J K（`FLICKS`），B 開指令盤 `#padmenu`（`MENU`，含山海衣開關、手柄頁）；船上左搖桿開船（Digit1–4）右搖桿走；撫琴十個音；觀星 WASD、A 空白、L R 遠近；地圖左搖桿挪、L R 縮放、X 指路；頭一下只叫醒（`S.wake`）；手柄頁 `#padset`（讀數 `readout()`、複製、布局、六步教一遍 `startLearn()`／`learnTick()`、校正中點、改回預設，存 `xieyi.pad2`，舊的 `xieyi.pad` 不沿用）；提示列 `PAD.glyphs()`（`game.js` 寫 `#msg` 前換字）、`#keys` 與起始頁按鍵行照最後用的是手柄還是鍵盤換；`PANELS` 加 `padmenu`、`padset`，兩個開著時鍵盤的鍵不給遊戲；`window.XIEYI_VER`；冒煙測試灌假的 `getGamepads`（試完拿掉）；上線前要使用者實測（Chrome、Steam 開關 Steam 輸入）

## v0.9.75（使用者定，`docs/DAILY.md`〈六十〉）

**v0.9.75（使用者定，`docs/DAILY.md`〈六十〉）**：**觀星的五星**（`src/sky.js` 的 `PLANETS`、`planets(E)`：歲星熒惑填星太白辰星照《史記·天官書》，J2000 平均根數走圓軌道加一項中心差、不算傾角，地球的日心經度＝遊戲太陽黃經＋180°，第 0 日當 2027-02-04（`PLANET_T0`）、一日走 `PLANET_DAY`=365.256/365 真日；不閃、白天不畫、離太陽 8–16° 漸淡；指著寫「歲星（木星）　行星　星等」，`draw()` 回傳 `planets`）；**青龍拖鱗**（`render.js`：「龍」身後往東南四個「鱗」游成一道波）；**魄來前一天沒燈帽就提醒**（`game.js` 的 `ownsHat()`（身上、囊裡、櫃裡連櫃中櫃）、`hatEve()`：第 ghost − 1 日起、第 ghost 夜還沒到、沒開面板沒暫停、不是測試格，說話視窗停住說一次（`p.warned.hatEve`；當天讀檔寫今晚），第一顆鈕開製作欄「燈火」；冒煙測試開頭 `g.hatEveOn = false`）；**竭澤而漁徹底取消**；**所有玩家預設繁體**（`i18n.js` 沒存過選擇就是繁體、不看系統或 Steam 語言，起始頁與暫停面板照舊能換）；生存之道最後一節「字型與授權」；引文全部再核一遍（屏的鄭玄注照《論語集解》、玄武那句指〈覽冥訓〉、驚蟄照吳澄原文、琴曲兩處補回原句、〈登鸛雀樓〉註一作朱斌、七十二候註明混合本）；InkWild 字標的西文字型認不出，要使用者確認（`docs/STEAM-RELEASE.md` A4）；桌面版匯出寫生截圖使用者自己測（A3）；手柄先等

## v0.9.76（使用者定，`docs/DAILY.md`〈六十一〉）

**v0.9.76（使用者定，`docs/DAILY.md`〈六十一〉）**：連上 Steam 時遊戲裡不另跳成就通知（`src/ach.js` 的 `ACH.steamOn()`：桌面版、不是試玩、`XIEYI_STEAM.state()` 是 `on`；`game.js` 的 `achNext()` 看到就清掉排隊；見聞錄照記，網頁版、試玩、Steam 沒開照舊跳）；「無經」（`NOJING`）的說明寫明代價「這一層加成不會消：往後的大魔王與共工都更強」（`docs/ACHIEVEMENTS.md` 重產，Steam 後台要跟著改）；存檔搬家要不要在 Steam 版拿掉還沒定

## v0.9.77 存檔搬家照甲（使用者定，`docs/DAILY.md`〈六十二〉）

**v0.9.77 存檔搬家照甲（使用者定，`docs/DAILY.md`〈六十二〉）**：桌面版（有 `XIEYI_DISK`，Steam 的完整版與試玩）藏起「匯入存檔」`#btn-import`，網頁版照留，匯出到處都留；網頁版匯出的 `.json` 放進 `userData/import`（`%APPDATA%\xieyi-shanhai\import`，不跟雲端），開遊戲時 `boot()` 的 `inboxIn()` 照 `Xfer.parse()`／`refuse()` 讀進第一個空格（正式的不進測試格、測試的只進測試格），寫進 localStorage（`disk.js` 跟著寫 `.sav`），原檔改名 `.done`、讀不了 `.bad`、八格滿了留著下回再讀，起始頁提醒列說讀進了哪幾格；`desktop/main.js` 的 `disk:inbox`／`disk:inboxDone`／`disk:inboxDir`（只認檔名、一次十六個、一個 32MB）、`desktop/preload.js` 的 `inbox()`／`inboxDone()`／`inboxDir()`；「存檔」浮窗 `#inbox-hint` 寫資料夾的實際位置；試玩「待續」`#demoend-carry` 桌面版改說試玩與完整版同一個存檔資料夾、換電腦走 import 資料夾；試玩建議不開 Steam Cloud（`docs/STEAM-RELEASE.md` 5.2，待使用者定；v0.9.78 改了，見下）

## v0.9.78（使用者定，`docs/DAILY.md`〈六十三〉）

**v0.9.78（使用者定，`docs/DAILY.md`〈六十三〉）**：**試玩開 Steam Cloud、共用完整版的雲端**——試玩的 Steam Cloud 照完整版同一條 Root Path，**Shared cloud APP ID** 填完整版的 App ID、完整版留 0（`docs/STEAM-RELEASE.md` 5.2、第 6 節第 7 步、接手清單 B6a）：只有一份雲端，換電腦（含 Steam Deck）買完整版也接得上；完整版沒發售前共用的雲端不同步，那段空窗靠匯出加 import 資料夾；「存檔」浮窗多一顆**「打開 import 資料夾」**（`#inbox-open`，`desktop/main.js` 的 `disk:inboxOpen` 用 `shell.openPath` 開、`preload.js` 的 `inboxOpen()` 回 Promise，開不了寫原因；網頁版沒有）；試玩「待續」與生存之道改說存檔跟著雲端走、沒帶過去才匯出

## v0.9.79（使用者定，`docs/DAILY.md`〈六十四〉）

**v0.9.79（使用者定，`docs/DAILY.md`〈六十四〉）**：**手柄走路歸左搖桿、十字鍵另作他用**——`src/pad.js` 的 `stickOk()`（標準對應、教過、或看過軸 0／1 推過一半）讀得到左搖桿時走路只看左搖桿（`moveVec(st, true, noPad)`），十字鍵 `DPAD`：↑觀天（T）↓睡（R）←縮小 →放大（按一下算一下，`dpadTap()`），觀天時 `DPAD_GAZE` ↑↓低頭 ←→遠近；讀不到左搖桿的手柄十字鍵照舊走路，一推得動就換過來、右下說一聲；讀數多一行「左搖桿」；**逍遙的飽暖力愜再鬆**——`DIFF.story` 的 `hunger` 0.5（人間的一半）、`warmK` 0.5（夜裡雪地水裡沼澤等暖的流失）、`staK` 1.5（回力）、`sanK` 0.5（不夠踏實時愜意掉的）、`content` 70（`content()` 的門檻，別的難度九成）；魄蝕心、命回復的門檻沒動

## v0.9.80（使用者定，`docs/DAILY.md`〈六十五〉）

**v0.9.80（使用者定，`docs/DAILY.md`〈六十五〉）**：**右搖桿按下切換走路／選裝備**（使用者提）——`src/pad.js` 的 RS 不再是彈弓（挪到指令盤），按一下 `setEquip()` 切換 `S.equip`：選裝備時人站著，左搖桿與十字鍵 ← → 換囊格（`[` `]`）、↑ 換武器（P）、↓ 換農具（O）（`EQUIP`，按著連換），右搖桿撥一下照舊；囊與具欄框紅（`syncBadge()` 給 `body.padequip`）、按鍵一覽最前面紅字「選裝備中」（`padKeys()`），頭一回跳一句說明；回到起始頁就回到走路；讀數多一行「右搖桿按下」；**魄的數目照原本的頭一夜算**（使用者定「要」）——`ghostCap()` 從 `max(diff.ghost, GHOST_OLD[key])` 起算：提早來的那幾夜都是兩隻，過了原本的頭一夜才每兩夜多一隻（初履第廿一夜原本五隻→兩隻）；**逍遙魄蝕心少四分之一**（使用者定）——`DIFF.story.ghostSan` = 初履 × 0.75（每息 −3）；英文介面使用者定要做，等其他事情解決後再做（v0.9.80 上線後使用者說開始準備：盤點與方案在 `docs/DAILY.md`〈六十六〉——約五千九百句、七萬七千字，`src/en.js` 的 `tr(繁體, 英文)` 寫在說話的那一行、`nm()` 查名字，地上的字照舊是漢字，分框架、英文試玩、全本、校對四步，六件待使用者定）

## v0.9.81 英文介面第一步（使用者對〈六十六〉答「照推薦」：地上的字照舊是漢字、專名照 Steam 成就的英文、引文原文照留附自己譯的英文、非中文系統預設英文、照用現有字型、先做到英文試玩；`docs/DAILY.md`〈六十七〉）

**v0.9.81 英文介面第一步（使用者對〈六十六〉答「照推薦」：地上的字照舊是漢字、專名照 Steam 成就的英文、引文原文照留附自己譯的英文、非中文系統預設英文、照用現有字型、先做到英文試玩；`docs/DAILY.md`〈六十七〉）**：`src/en.js`（`window.EN`，在 `util.js` 後、`i18n.js` 前載入；選擇存 `xieyi.lang`=`en`，`i18n.js` 不動）的 `tr(繁體, 英文)`、`tn(中文名)`（名字對照 `EN.add()`；不叫 `nm`，`game.js` 裡 `nm` 是常用的區域變數）、`EN.pl()`／`nth()`、頁面 `data-en`／`data-en-title`／`data-en-ph`、`.zh-only`／`.en-only`、永遠是漢字的標 `data-han`；起始頁文字一欄多 English（`[data-enlang]`）、暫停面板 `#pause-en`，遊戲開著時換語言 `game.langChanged()`／`pauseTexts()`，起始頁 `EN.onChange()` 重畫；預設語言 `EN.guess()`（Steam 遊戲語言 `XIEYI_STEAM.lang()`→`desktop/main.js` 的 `steam:lang`、再看瀏覽器語言，中文以外猜英文），`AUTO`=false 等英文試玩做完才開；英文的引號撇號刪節號借本機西文字型（`style.css` 的 `"InkWild Latin Punct"`、`unicode-range`），沒有就 `halt`；起始頁英文在 720p 不用捲（只在英文時的幾條 CSS）；`DESC` 改成〔中文, 英文〕、`IDLE_KEYS` 第三欄英文、`ach.js` 的 `GROUPS` 第三欄英文、`ACH.html()` 照 `en`／`enDesc`；`scripts/en-check.mjs` 報進度（不擋）；冒煙測試英文十二項；第一步翻了起始頁、存檔、成就、匯出匯入、吐槽、暫停面板、開局兩則提示

## v0.9.82 英文第二步之一：名字、HUD、提示列（`docs/DAILY.md`〈六十八〉）

**v0.9.82 英文第二步之一：名字、HUD、提示列（`docs/DAILY.md`〈六十八〉）**：`glyphs.js` 的 `DB_EN`／`ITEM_EN`／`TOOL_EN` 寫成 `DB[k].en`、`ITEMS[k].en`，地上的字收進囊另有叫法 `DB_ITEM_EN`→`DB[k].enItem`（地上 tree、囊裡 wood），`PLACES[].en`、`BIOME_EN`／`biomeNameEn()`；`tn()` 物品優先、`tnT()` 地上的字優先、`EN.a()` 給 a／an；`calendar.js` 的 `TERMS_EN`（節氣與七十二候）、`monthEn()`、`termName()`／`houName()` 照語言；英文的時辰寫成時鐘；`game.js` 的 `statusEn()`、`tipOf()`、`WORN_EN`、天氣、屋名、數值（Life Food Warm Stam Ease）、膽氣、囊與具欄（格子的字照舊是漢字、`data-han`）、船艙 `buildHold()`、魂環與四顆珠的說明、提示列（英文名後面括號附那個字：「Facing: tree (木) · E take wood (quicker with an axe)」）、`shipText()`／`dirName()`／`tokenNeeds()`／`cropLabel()`；`world.js` 的潮與風向 `DIR8_EN`；`pad.js` 的 `padKeys()` 英文、換語言跟著換；`langChanged()` 清快取重畫 HUD；冒煙測試四項；之後幾版：提示的小框與說話、製作欄、面板、田事農書教程、試玩待續與死、物品說明 `enFlavor`、生存之道前半，做完打開 `AUTO`；**英文做完再做 Steam 第二支宣傳片**（使用者定：最多 75 秒、配樂恢宏一些、主要是打鬥、節奏比網頁上那支快；`docs/STEAM-RELEASE.md` D3）

## v0.9.83 英文第二步之二：提示與橫幅（`docs/DAILY.md`〈六十九〉）

**v0.9.83 英文第二步之二：提示與橫幅（`docs/DAILY.md`〈六十九〉）**：`message()`／`toast()`／`hintOnce()` 約六百九十處寫成 `tr()`（`this.shown()`、`SFX.toggle()` 這類會改狀態的不能放進 `tr()` 兩邊，拆成 `tr(前半) + shown() + tr(後半)` 或 `EN.on ? … : …`），`dropSack()` 回傳的 `where` 等在源頭寫兩種；用語照 Steam 成就：大魔王 great demon、影子 shadow、許願 vow、護駕 guardian beast、東海 East Sea，傷害的質 force／quake／choke／dread／drowning／burn；魔王招式、地界、地域、外島、傳送點的樹、琴曲的英文名在 `en.js` 的 `NAMES`；冒煙測試 `SMOKE_LANG=en` 整套照英文跑、只看 ERRORS

## v0.9.84 英文第二步之三：面板、說話、見聞錄與農書、資料表（`docs/DAILY.md`〈七十〉）

**v0.9.84 英文第二步之三：面板、說話、見聞錄與農書、資料表（`docs/DAILY.md`〈七十〉）**：`en.js` 的 `tf(物件, 欄名)`（英文時給 `en` 開頭的那一欄：`flavor`→`enFlavor`、`note`→`enNote`、`text`→`enText`，`name` 的英文叫 `en`；資料表加說明就照這樣成對寫）、`compound()` 認拼起來的地名；`glyphs.js` 字庫物品說明 `enFlavor`、配方 `enNote`、`CRAFT_CATS_EN`、`MEALS`／`FISH`／`KILN`／`POT`／`FESTS`／`QIN_TUNES`／`PLAQUES`／`XIE_LINES`／`STELES`／`PLACES`／`ZONE_DEFS` 的英文欄；`game.js` 的 `CODEX`／`JING`（`enLines`）／`BOSSES`／`TOKENS` 加英文欄，`EV_TEXT`／`TUTORS`／`ROOM_TEXT`／`ZONE_TEXT` 改成〔中文, 英文〕；製作灶鼎窯櫃荷包傳送船的面板、說話視窗（選項 `han: true` 寫漢字）、魔王取經許願、見聞錄農書教程讀碑結語都有英文；存檔裡的字（傳送點位置 `dirName(dx, dy, zh)`、戰績）一律存中文、顯示時才換；精煤 coke（v0.9.85 使用者定改回 refined coal）；琴換絲弦的標題原本落到「磨礪」，修了

## v0.9.85 英文的生存之道、古籍地名（`docs/DAILY.md`〈七十一〉）

**v0.9.85 英文的生存之道、古籍地名（`docs/DAILY.md`〈七十一〉）**：精煤 refined coal（配方代號 `coke` 不動，全文取代時小心別換到鍵）；生存之道中英各一份（`#help` 的 `.cols.zh-only`／`.cols.en-only`，英文另寫、不逐句對譯，條目開頭的粗體是目錄的標題），`Help.init()` 照語言建目錄與檢索、換語言重建，改中文的生存之道時英文那份要跟著改；古籍地名照使用者給的寫法「Buzhou Mountain (不周山, …)」：`glyphs.js` 的 `NAME_EN`（地名池 292 個〔英文名, 一句說明〕，拿不準的寫泛稱不編）、`ZONE_NAME_EN`（八處地界）、`HEAD_EN`／`TAIL_EN`，`en.js` 的 `EN.full()`／`EN.gloss()`，完整寫法用在取名框、初到地界、見聞錄，其餘只寫英文名

## v0.9.86 英文試玩做完、打開 AUTO（使用者：玄洲用 Xuan Isle，州用 zhou，洲用 Isle；`docs/DAILY.md`〈七十二〉）

**v0.9.86 英文試玩做完、打開 AUTO（使用者：玄洲用 Xuan Isle，州用 zhou，洲用 Isle；`docs/DAILY.md`〈七十二〉）**：玄洲 Xuan Isle、次州弇州薄州陽州寫 Cizhou／Yanzhou／Bozhou／Yangzhou、洲照舊 Isle；`pad.js` 的提示、讀數、教一遍、指令盤（`MENU` 第三欄英文、`famName()`）與頁面 `#padset`／`#padmenu` 有英文；大地圖地名 `render.js` 的 `LN()`（英文名不帶 the；地標字、碑、印、匾照舊是漢字）、指北 N、比例尺、收竿、騎鵬字幕（原文照留加英文）；飄字 `gotText()` 等（單一個字照舊是漢字）；觀星 `sky.js` 的 `WEST_EN`（IAU 拉丁名）、`CN_EN`（星官英譯附原字）、`starEn()`、`PLANET_EN`、`DIR_EN`、`SIXIANG_EN`；分頁標題、成就通知 `achPop()`、逍遙倒下 `DEATH_EN` 等；**`en.js` 的 `AUTO` 打開**：沒選過語言的，Steam 遊戲語言或系統語言不是中文就英文；冒煙測試每一頁預設 `locale: 'zh-TW'`（要看英文的另帶 locale 或 `xieyi.lang`），桌面冒煙測試照兩種語言比對

## v0.9.87 英文第三步：全本（使用者：「。」要調；`docs/DAILY.md`〈七十三〉）

**v0.9.87 英文第三步：全本（使用者：「。」要調；`docs/DAILY.md`〈七十三〉）**：英文介面拿掉 `halt`（台灣的句號在字身正中，收成半形像「◦」），`InkWild Latin Punct` 多列幾套本機字型；冒煙測試 `SMOKE_HANLOG=檔名`（配 `SMOKE_LANG=en`）把英文時還露出來的漢字（頁面、title、畫布 `I18N.t`；`data-han`、`.zh-only`、「」『』、藏著的、換掉的不算）寫成表，全本找漏網的用；補 `shipSize()`、節令頭一天、手柄鍵名 `PADW()`／`MENU_GLY_EN`、試玩「待續」、`PILLAR_STELE` 的 `enTitle`／`enText`、頭一回登上陸塊的取名框；英文說明裡引文後面不再留中文出處

## v0.9.88 英文第四步：校對（第一輪；`docs/DAILY.md`〈七十四〉）

**v0.9.88 英文第四步：校對（第一輪；`docs/DAILY.md`〈七十四〉）**：`scripts/en-lint.mjs`（`NODE_PATH=$(npm root -g) node scripts/en-lint.mjs [--all] [--only 檢查名] [--dump 檔.tsv]`，拼字要 `pip install pyspellchecker`）抽出全部英文與對應中文跑機械檢查；九批逐句校對 347 條；用語定案：求教 learn from、叫陣 Call out、旺灶 blazing stove、水性 seamanship、甕 storage jar、若 Ruomu tree、拼法英式（armour、centre、fulfil、towards）；`G.MEALS` 的 `enText` 小寫開頭（都嵌在句中）；`theBeast(e)` 大魔王與影子不加 the；門不擋光（隔著磚燒不到，中英都改）；成就 EAGLE 英文名 Eagle on the Arm、十三條說明改了（Steam 後台照 `docs/ACHIEVEMENTS.md`）；冒煙測試 `SMOKE_HANLOG` 另記 `odd`（undefined、NaN、1 days、兩個空白、a apple）

## v0.9.89 起始頁的印章與題簽（使用者對〈七十四〉的答覆：「改版面；survival notes；不要；我來自己決定」，`docs/DAILY.md`〈七十五〉）

**v0.9.89 起始頁的印章與題簽（使用者對〈七十四〉的答覆：「改版面；survival notes；不要；我來自己決定」，`docs/DAILY.md`〈七十五〉）**：英文的成就印章寫全 Achievements（原本 Feats），方印改長方印（`html.lang-en … button.seal` 寬照字、高 40、斜兩度，印上的缺挪到左緣；高 640 以下高 30）；生存之道的題簽英文寫 Survival Notes、側著分兩行（`data-en` 帶 `<br>`），打開的書名照舊 The Way to Survive；中文版不變；生存之道的「秒」不改；母語者校對使用者自己定

## v0.9.90（使用者：英文版有「陸」字玩家可能不明白；其他語言也自查怪物血條等該用對應語言的地方，`docs/DAILY.md`〈七十六〉）

**v0.9.90（使用者：英文版有「陸」字玩家可能不明白；其他語言也自查怪物血條等該用對應語言的地方，`docs/DAILY.md`〈七十六〉）**：共工命條旁的模式方框英文寫 Sea／Land／Sky、換模式時半形「?」（`GONG_MODE_EN`、`bossBar()` 的 `gShift`，`html.lang-en #bossbar #bossbar-mode` 照字放寬、英文的命條 520 點寬，方框不再標 `data-han`）；小魔王命條與命數上限的斜線英文時半形；製作欄神兵「修」那一列英文時編號欄空著；**息的英文由 breath(s) 改 second(s)**（使用者定，時間單位才改，蜃的氣、steady breath、can’t breathe 等照舊）；查過英文、簡體的大魔王命條、小魔王命條、HUD；韓文版遊戲的分析（建議上架前不做、上架後照地區數據定第三種語言，日文可能先於韓文）在〈七十六〉，等使用者定

## v0.9.91 紙擴到 2400×2400、舊存檔不能接著玩、湧與濤（使用者定：大浪叫濤、整張照比例放大、舊存檔標舊版只能匯出；`docs/DAILY.md`〈七十七〉）

**v0.9.91 紙擴到 2400×2400、舊存檔不能接著玩、湧與濤（使用者定：大浪叫濤、整張照比例放大、舊存檔標舊版只能匯出；`docs/DAILY.md`〈七十七〉）**：第五版生成（`glyphs.js` 的 `GEN_NEW`=5、`GEN_DEMO`=4、`PAPER` 第四版 0.64 第五版 0.96、`paper(g)`、`MASS_BY`、`G.PAPER_NOW`；`WORLD_R` 1200、`ISLE_CELL` 240），試玩照舊第四版（`Game.genHere()`），`toothWest()`／`harpySouth()`／`nestHintR()` 照紙（第五版 288、288、240），第五版 `ents.seaP` = 1.35／160；存檔記 `demo`，完整版讀到第五版以前、不是試玩存的 `Game.paperBad()` 回 `paper`（格子標「舊版」、寫島號難度第幾日、只能匯出或刪、匯入擋），試玩存的照 `movePaper(s, to)` 搬到第五版只擴邊界（跳「紙展開了」），試玩讀到完整版的回 `full`（標「完整版」）；`slotState()` 讀得出來但不能玩的存檔放在 `keep`（`s` 一律是能接著玩的）；騎鵬找海找岸的範圍照紙放大（`paperK()`）；**湧**（小浪，`SWELL_P`=0.05）與**濤**（大浪，`BILLOW_P`=0.005，只在離陸地 `BILLOW_LAND`=15 格外的深海，`world.openSea(x, y, r)`）：`game.js` 的 `WAVES`、`waveTick()`／`addWave()`／`waveSpot()`／`waveDir()`／`waveHit()`，每息在人四周 `WAVE_R`=26 格的海上擲一次，一排字順著方向推，打到你坐的船推一次（孤帆湧一格濤兩格、方舟只被濤推一格，`galeShove(dx, dy, n)`），濤兩排厚（浪頭＋浪身 `waveBody()`／`waveCells()`）、兩格寫一個大字、浪頭前緣捲白沫，湧一格一個小字（使用者定：濤要看得出比湧大；浪的字在 `render.js` 的 `waveGl` 等地上畫完才寫），浪頭照現實的海浪（使用者定：不是一根直線、也不會這麼短）沿弧線彎、帶起伏、兩端收細（`waveTaper()`），湧十二到二十格、一組兩三道（`WAVES[].rows`／`gap`），濤二十到三十格，一組湧或一道濤只推一次，`addWave(kind, x, y, dir, opt)` 的 `opt` 可定 `len`／`rows`／`run`／`seed`，方向照季節（春東風、夏南風、秋西風、冬北風，浪往下風走，一半偏四十五度；狂風照風向），`render.js` 的 `sub` 畫在海面上，不存檔，冒煙測試開頭 `g.swellP`／`g.billowP` 設 0；`gen-check` 預設查第五、四版（`all` 五版），拿清單第一版的本島當基準

## v0.9.92（使用者定：v0.9.91 是小更新；只調海上魔王的浪、加一倍——只有修蛇；停著的船不被吹跑，`docs/DAILY.md`〈七十八〉）

**v0.9.92（使用者定：v0.9.91 是小更新；只調海上魔王的浪、加一倍——只有修蛇；停著的船不被吹跑，`docs/DAILY.md`〈七十八〉）**：人在還沒斃的修蛇戰場（方圓 `BOSSES.修蛇.r`）裡湧與濤的機會乘 `WAVE_BOSS_K`=2（`waveBossK()`），斃了或出了戰場照舊，別處與蜃附近不動；停著的船不被浪推走（浪只推你坐的那艘，碰到停著的船身就碎）

## v0.9.81–v0.9.92 一起上線正式服

**v0.9.81–v0.9.92 一起上線正式服**（2026-11-17 使用者定：遊戲與 SteJoy 介紹頁一起上線——介紹頁說介面有英文、各語言用自己那份介面錄的第一支預告、另放第二支（打鬥）；正式服玩家第五版以前的存檔從此標「舊版」只能匯出；`docs/DAILY.md`〈七十九〉）

## v0.9.93 日文介面第一步（使用者：「我覺得可以加日文」「等做完後，就可以在網頁上和 steam 上標注有日文版」；照推薦的五條：地上的字照舊是漢字、日文寫新字體名字留漢字、引文照留附訓讀、日文系統等做完才預設日文、母語者校對使用者安排；`docs/DAILY.md`〈八十〉）

**v0.9.93 日文介面第一步（使用者：「我覺得可以加日文」「等做完後，就可以在網頁上和 steam 上標注有日文版」；照推薦的五條：地上的字照舊是漢字、日文寫新字體名字留漢字、引文照留附訓讀、日文系統等做完才預設日文、母語者校對使用者安排；`docs/DAILY.md`〈八十〉）**：`src/en.js` 照《力透紙背》的做法——`tr(繁體, 英文, 日文)`（日文沒寫退回英文）、`EN.lang` `''`／`'en'`／`'ja'`、`EN.on` 外文、`EN.ja` 日文、`tf()` 日文給 `ja` 開頭的欄；名字日文時查 `NAMES_JA`（`EN.addJa()`）與 glyphs.js 的 `ja`／`jaItem` 欄，沒有就照漢字轉新字體（`JA_KANJI`，`scripts/gen-kanji.py` 照 OpenCC t2jp 產生，要 `pip install opencc`；彎勻龍不轉）、拼起來的地名照日文語序（`nameJa()`），同形異義的另寫（狸 → 山猫）；頁面 `data-ja`／`data-ja-title`／`data-ja-ph`（沒寫退回 `data-en*`）、`.ja-only`（相鄰的 `.en-only` 日文時收起：`ja-paired` 與 CSS 的兄弟選擇器）、html 加 `lang-en` 與 `lang-ja`；起始頁「日本語」`[data-jalang]`、暫停面板 `#pause-ja`；這一版翻了頁面固定字 182 句、起始頁存檔匯出匯入吐槽暫停面板的 `tr()`、成就五十二條（`ach.js` 的 `JA`、`ACH.nameOf()`／`descOf()`，`docs/ACHIEVEMENTS.md` 多日文欄）、難度說明 `DESC` 第三欄、`IDLE_KEYS`／`NONG_TABS` 第四欄、`SAY_TEMPLATE_JA`；用語：スロット、ロード、書き出す、取り込む、続きから、書きはじめる、ここに保存、胆力（n 段）、秒、降参、願ほどき、体験版、製品版、実績；`EN.JA_AUTO` 關著（日文系統、Steam 日文照舊先給英文），之後照英文的切法翻完再打開、再在網站與 Steam 標日文

## v0.9.94 日文第二步之一（`docs/DAILY.md`〈八十一〉）

**v0.9.94 日文第二步之一（`docs/DAILY.md`〈八十一〉）**：狀態列 `statusJa()`、曆法（`calendar.js` 的 `JA_ON`、`TERMS_JA` 日本的節氣寫法、`monthJa()`「正月三日」）、時辰「辰の刻」、天氣潮方位屋名照日文、數值條照漢字、膽氣「胆力 · n 段」、`WORN_JA`、`LAYER_JA`、魂環與珠的說明、提示列（取的東西、工具名 `TJ`）、`#keys` 的 `.ja-only`；物品名 `NAMES_JA`（石子→小石、彈弓→パチンコ、箔→蚕箔、柘葉→ハリグワの葉、琴→古琴……）、地上的字 `TILES_JA`（`tnT()` 先查：茶→茶の木、鐵→鉄の鉱脈）

## v0.9.95 日文第二步之二（`docs/DAILY.md`〈八十二〉）

**v0.9.95 日文第二步之二（`docs/DAILY.md`〈八十二〉）**：提示、橫幅、說話視窗約一千一百四十處的 `tr()` 補日文（`ja-check.mjs --dump`／`--apply` 一批一批補），引文照訓讀，`WISH_JA`、`KEY2.jaLine`，寫生與截圖檔名日文時照英文；冒煙測試 `SMOKE_LANG=ja` 整套照日文跑、只看 ERRORS；`tr()` 有日文 1682／1975，剩下的多半牽著資料表（`WRIT`、`TOKENS`、`BOSSES[].line`、`MEALS`、`ROOM_TEXT`、`ZONE_TEXT`），第二步之三先給資料表加 `ja` 欄

## v0.9.96 日文第二步之三（`docs/DAILY.md`〈八十三〉）

**v0.9.96 日文第二步之三（`docs/DAILY.md`〈八十三〉）**：資料表的日文集中在新檔 `src/ja-data.js`（`glyphs.js` 後載入）——`DB_JA`／`ITEM_JA` 寫進 `jaFlavor`、`NOTE_JA`／`TITLE_JA` 寫進配方的 `jaNote`／`jaTitle`、`G.JA_TEXT` 由 `game.js` 併進 `EV_TEXT`（第五、六欄）、`VISITORS`、`FIRSTS`（第四欄）、`TUTORS`（第五、六欄）、`ZONE_TEXT`（第三欄）、`CODEX`（`jaFrom`／`jaNote`／`jaWhere`／`jaHint`）、`JING[].jaLines`；`ROOM_TEXT` 帶常數的日文直接寫在第五、六欄；說明裡的版號註記日文版不寫；改中文說明時 `ja-data.js` 跟著改

## v0.9.97 日文第二步之四（`docs/DAILY.md`〈八十四〉）

**v0.9.97 日文第二步之四（`docs/DAILY.md`〈八十四〉）**：`tr()` 1975 處全有日文（長句照中文的結構另寫）；`ja-data.js` 的 `T97` 給 `MEALS`／`FISH`（訓讀）／`FESTS`／`QIN_TUNES`／`PLAQUES`（訓讀）／`XIE_LINES`（書き下し `ja`、`jaBy`）／`STELES`（`G.STELES` 匯出、`stelePlan()` 帶 `jaHint`）／`PLACES`／`POT`（`jaVerb`）／`KILN` 加日文欄、`G.CRAFT_CATS_JA`，`G.JA_TEXT` 的 `boss`／`token`／`writ` 併進 `BOSSES`（`jaLine`／`jaTrophy`／`jaTrophyText`／`jaEnter`）、`TOKENS`、`WRIT`；`whereJa()`、`effJa()`、`featJa()`、`BT_JA`；手柄 `MENU` 第四欄、`LEARN[].ja`、`FAMILY_JA`；鑿齒、蠱雕的棲地說明照第五版改「約兩百九十格」，白虎的話照 `toothWest()`

## v0.9.98 日文第三步（`docs/DAILY.md`〈八十五〉）

**v0.9.98 日文第三步（`docs/DAILY.md`〈八十五〉）**：生存之道的日文那一份（`#help` 的 `.cols.ja-only`，照中文逐條另寫、引文寫訓讀，`Help.init()` 日文時用它；改中文的生存之道時日文那份也要跟著改）；觀星 `sky.js` 的 `WEST_JA`（日本的星座名）、`STAR_JA`（亮星片假名附漢名）、`PLANET_JA`、`DIR_JA`；大地圖 `render.js` 的 `LN()` 與畫布字日文；`SMOKE_HANLOG` 配 `SMOKE_LANG=ja` 記只有中文才用的字與退回英文的句子；全本掃過補了手柄的按鍵一覽、衣甲與囊的滑鼠提示、船與田的說明等；**`JA_AUTO` 打開**：沒選過語言的，Steam 遊戲語言或系統語言是日文就日文（網站與 Steam 標日文等正式服上線時一起做）

## v0.9.99（使用者用手柄 Victrix 在電腦上實測，`docs/DAILY.md`〈八十七〉）

**v0.9.99（使用者用手柄 Victrix 在電腦上實測，`docs/DAILY.md`〈八十七〉）**：最下面的按鍵說明 `#keys` 字改 `--ink-2`、底改九成三不透明加淡墨邊（原本 `--dim` 配六成透明的底，白天地圖的字透上來、夜裡底發灰，看不清）；**近岸的湧朝陸地拍**（使用者定）：離岸 `SHORE_R`=8 格內起的湧一定對準陸地（`waveDir(x, y)` 照 `world.shoreDir(x, y, r)`：方圓 r 格陸地的單位向量照距離平方倒數加權，四季、狂風都一樣），走著的浪到了近岸背著陸地（差過 67.5°，`SHORE_COS`=0.383）的那幾格就散（`waveAlive(kind, x, y, dx, dy)`／`shoreward()`）；濤只在十五格外，不受影響；**走到一半當場折返**（使用者用手柄實測搖桿往回扳要等 0.3–0.5 秒；查下來是一格一格走、要先走完這一格，不是手柄）：`turnBack()` 在 `handleMove()` 的步子還沒走完時，看到往回的方向（跟這一步夾角超過九十度）就從眼前這一點折回出發那一格（`p.x`↔`p.fromX` 對調、`p.moveT` 設成已經走了的時間），面向當場換；轉九十度照舊走完這一格；只管陸上的平常走路（船上、水裡、上下船、擊退、打盹、滑鼠點的路、失控不折，出發那格走不過去或站了生靈也不折）

## v0.9.100（使用者定，`docs/DAILY.md`〈八十九〉）

**v0.9.100（使用者定，`docs/DAILY.md`〈八十九〉）**：**一日一律 480 息**（`DAY`、`DIFF.*.day`；原本初履 420、人間 360、宗師 300），按日數算的（作物、節令、荷包、魄第幾夜、試玩到第幾夜）照舊按日、魔王時限照舊按息；**一日的消耗照難度另定**（一夜以晝夜各半算）：飽一日逍遙 25.2、初履 40.32、人間 50.4、宗師 55（`FOOD_DAY`=50.4 × `hunger`，宗師 `dayFood`=55；睡一覺照舊扣 12 × `hunger`），夜裡屋外的冷每息 `DIFF.*.cold` 初履 0.375（一夜 90）、人間 0.45（108）、宗師 0.525（126）、逍遙 0.525 × `warmK` 0.5（63）；愜意自己掉的、不寐多掉的、屋裡沒燈有魄時掉的乘 `paceK()`（`PACE_DAY` 360 ÷ 480）再乘 `sanFast`（逍遙以外 1.15，`sanFastK()`），踏實時回的只乘 `paceK()`；燈帽蠟燭 500 息、火把 180 息、灶鼎窯的柴、雨澆燈的機會照舊按息算（第一稿照 3/4 放慢過，使用者改回）；一日長度不同的舊存檔讀進來第幾日、幾時都照舊換算（`world.restore()`）；生存之道中英日、暫停面板、起始頁難度短句跟著改

## v0.9.101（使用者定：逍遙不夠逍遙，`docs/DAILY.md`〈九十一〉）

**v0.9.101（使用者定：逍遙不夠逍遙，`docs/DAILY.md`〈九十一〉）**：逍遙飽一日 10（`DIFF.story.dayFood`）、夜裡屋外一夜的暖 20

## v0.9.102（使用者定，`docs/DAILY.md`〈九十二〉）

**v0.9.102（使用者定，`docs/DAILY.md`〈九十二〉）**：夜裡屋外一夜的暖四個難度都調——逍遙 20、初履 50、人間 70、宗師 100（`DIFF.*.nightWarm` 寫一夜的量，`nightCold()` 換成每息：÷ 半日 ÷ `warmK`；原本每息的 `cold` 拿掉）

## v0.9.103 龍虎榜（使用者定：「計算宗師難度下，最快通關（擊敗共工的那一刻截止）紀錄時間」；計法、資格、記在哪裡是我定的，`docs/DAILY.md`〈九十四〉）

**v0.9.103 龍虎榜（使用者定：「計算宗師難度下，最快通關（擊敗共工的那一刻截止）紀錄時間」；計法、資格、記在哪裡是我定的，`docs/DAILY.md`〈九十四〉）**：`src/lhb.js`（`window.LHB`，在 `ach-art.js` 後、`game.js` 前載入；存 `xieyi.lhb` `{ v, runs, clk }`：前十名、每局計過最長的時鐘；跟著人不跟著局，桌面版 `disk.js` 的 `lhbMerge()` 跟著 Steam Cloud 併）；用時 `game.clock` 是世界在走的時間（`frameStep()` 裡 `!halt` 才加 `dt`：暫停、開著介面、說話、倒下的畫面、睡過去的夜都不算），`save()` 成功後 `LHB.tick(gid, clock)`，讀檔取存檔與 `LHB.clockOf(gid)` 大的（讀檔不倒轉），一局只上榜一回；`lhbWhy()`：只收 `p.hardOnly`、不收測試格試玩、渡海帶著膽氣開的（`lhbNo`／存檔 `clockNo: 'carry'`）、v0.9.103 以前開的（存檔沒有 `clock`，`this.clock` 是 null）；`gongDown()` 入榜、停錶（`lhbRec`、存檔 `lhb` `{ t, day, rank }`）並跳一則；起始頁「成就」旁黃榜 `#btn-lhb.bang`（英文 Leaderboard、日文竜虎榜）開 `#lhbpanel`（開著時回車不開局，`#achpanel` 一起修），暫停面板 `#pause-lhb`（`lhbLine()`，宗師的局才寫），還願回顧一列（`lhbText()`），生存之道三語各一條；Steam 全球排行榜沒做（steamworks.js 0.4.0 沒有排行榜的 JS 介面）；同一版使用者定：暫停面板的語言三顆鈕（`#pause-lang`／`#pause-en`／`#pause-ja`）單獨一行 `#pause-langs`，前面寫「文字」、跟上一行空 28 點

## v0.9.104 龍虎榜分四榜、Steam 世界榜（使用者定：「開著介面遊戲是暫停狀態，應該不算」（本來就不算）、「按本局遊戲開過的最低難度檔位來排位」、「就是要的 steam 世界榜」；渡海那一條還沒定、照舊不上榜；`docs/DAILY.md`〈九十五〉）

**v0.9.104 龍虎榜分四榜、Steam 世界榜（使用者定：「開著介面遊戲是暫停狀態，應該不算」（本來就不算）、「按本局遊戲開過的最低難度檔位來排位」、「就是要的 steam 世界榜」；渡海那一條還沒定、照舊不上榜；`docs/DAILY.md`〈九十五〉）**：`p.lowDiff`（新局是開局的難度、存檔帶著，`load()` 照讀進來的難度往下降，換回高的不升）；`src/lhb.js` 四個難度各一榜（`runs[].d`、`list(d)`、`rankOf()` 照那一榜、各留前十，舊的沒寫 `d` 算宗師），`lhbWhy()` 不再只收全程宗師（「服了」照舊要 `hardOnly`），`lhbBoard()`／`lhbText()`／`lhbLine()` 寫哪一榜；起始頁黃榜四頁 `#lhb-tabs`（預設起始頁選著的難度）；**Steam 世界榜**：`LHB.BOARDS`＝`CLEAR_STORY`／`CLEAR_EASY`／`CLEAR_NORMAL`／`CLEAR_HARD`（定了別改），`LHB.upload()`（`gongDown()` 的 `lhbSteam()`）、`LHB.sync()`（開遊戲補報各榜最快一局）、`LHB.world(d)`（黃榜「Steam 世界榜」那一頁，桌面版才有）；`desktop/main.js` 的 `lbApi()` 用 koffi 叫 steamworks.js 帶的 steam_api（flat API，`SteamAPI_SteamUserStats_v012` 等；找不到就建：升冪、毫秒；KeepBest；輪詢 `IsAPICallCompleted`／`GetAPICallResult`；回呼位移 Windows 8、Linux／macOS 4 位元組），`preload.js` 的 `lbUpload`／`lbTop`／`lbState`，沒裝 koffi 或 steamworks.js、沒 App ID、Steam 沒開都只回原因（`lbWhy`）；`desktop/pack.mjs` 的 `ignore` 只收 `node_modules` 裡的 steamworks.js 與 koffi、`asar.unpack` 原生檔（原本整個 `node_modules` 都不收，成就也報不上去）；拿到 App ID 那天 `npm i steamworks.js@0.4.0 koffi@2.16.4`（要進 `dependencies`）、後台建四個榜、實測，步驟在 `docs/STEAM-RELEASE.md` 5.3a；桌面冒煙測試多一項（橋在、說原因、擋掉不認得的榜名）

## v0.9.105（使用者定：「龍虎榜的其他語言可以改為適合該語言的霸氣名稱」「走乙」「渡海得提醒玩家是否確定渡」；`docs/DAILY.md`〈九十六〉）

**v0.9.105（使用者定：「龍虎榜的其他語言可以改為適合該語言的霸氣名稱」「走乙」「渡海得提醒玩家是否確定渡」；`docs/DAILY.md`〈九十六〉）**：英文 **Hall of Legends**（起始頁那張榜寫兩行）、日文 **天下番付**（各難度「〜の部」、Steam 世界榜「世界番付」），簡體照舊龙虎榜；**渡海接錶（乙）**：「再來一座島」時把錶、`lowDiff`、出發的格寫進 `xieyi.carry.clk`（`CARRY_CLK_KEY`），新島開局時跟 `xieyi.carry` 一起拿走——錶接著走、分榜取兩局最低難度；渡海前沒計時的新局也沒計時，v0.9.105 以前渡的海沒帶錶照舊不上榜（`lhbNo: 'carry'`）；起始頁「落筆」有渡海帶過來的東西時寫回原來那一格（`boot()` 的 `carryFor()`，原本寫第一個空格、膽氣接不上）；**渡海先問**：「再來一座島」按兩次（`voyArm`、`voyageArmUI()`：頭一下鈕變紅、`#voyage-warn` 寫明留下什麼與帶走什麼，「回頭」取消、再開出紙邊從頭問）

## v0.9.106（使用者定，`docs/DAILY.md`〈九十八〉）

**v0.9.106（使用者定，`docs/DAILY.md`〈九十八〉）**：濤推孤帆三格、方舟兩格（原本兩格、一格），打到你坐的船另掉命（推不推得動都算、命不夠就碎）；湧照舊

## v0.9.107（使用者定，`docs/DAILY.md`〈九十九〉）

**v0.9.107（使用者定，`docs/DAILY.md`〈九十九〉）**：濤認的陸地只算大陸——上下左右連著 `BIG_LAND`=300 格以上不是水的地（`world.bigLand()`，灘算地；`world.openSea()` 改成海水且方圓 r 格內沒有大陸，小礁小嶼不擋）；濤走進大陸十五格內那一段化成湧（`billowSoften()`，子浪 `kid`／母浪 `mom` 共用推過沒有 `waveDone()`）；湧推不動靠岸的船（`landBeside()`）、從不傷人傷船；濤打你坐的船、打落水的你照難度逍遙 2、初履 10、人間 20、宗師 35（`BILLOW_HURT`、`billowHurt()`；落水的算溺、除掉 `diff.taken` 不重乘、`WAVE_SWIM_GAP`=10 息最多一下，`waveSwim()`）；孤帆的命 125（舊存檔照比例補）

## v0.9.108（使用者定：甲，十二格，`docs/DAILY.md`〈一百〉）

**v0.9.108（使用者定：甲，十二格，`docs/DAILY.md`〈一百〉）**：濤只在離人 `BILLOW_NEAR`=12 格外起（`waveSpot()`；`spawnBillow()` 查整道浪頭浪身都在外，不然換地方最多四回），起來先聚 `BILLOW_RISE`=1.5 息（`wv.rise`／`riseT`：原地不動、不打人，`waveRiseK()` 乘在 `waveTaper()` 上由淡轉濃，`SFX.surge()` 低低一聲浪響）才往前推；湧與化成的湧不聚

## v0.9.109（使用者用 PS5 手柄實測：有時換不了方向、甚至一秒後才換得過來，`docs/DAILY.md`〈一百零二〉）

**v0.9.109（使用者用 PS5 手柄實測：有時換不了方向、甚至一秒後才換得過來，`docs/DAILY.md`〈一百零二〉）**：病根是 `src/pad.js` 的 `dir8()` 角度差沒繞回來（`|a − c|` 可以超過 2π，往北、東北、西北走時往左或左上扳都被當成還在原方向），先取 2π 的餘數；八方向偏向正方（`sector8()`：正方各 54°、斜方各 36°，`CARD_HALF`=27°，遲滯 `HYST`=4°）；遊戲裡一步走不到一半（`STEER_FRAC`=0.5）換了方向（九十度以內）就從出發那一格改朝新方向走（`game.js` 的 `steer()`，往回的照舊 `turnBack()`；兩個共用 `midStep()`／`walkKeys()`／`stepPos()`，畫面從眼前這一點接著畫，記在 `p.leg` {ox, oy, x, y, fx, fy, d}，新的一步 `tryStep()`／`shipStep()` 等清掉）；背景聲試聽稿（十二處，Web Audio 合成）在 Artifact https://claude.ai/artifact/CeTHMvpACv3ZEUr46gHdvR ，還沒進遊戲、等使用者聽過再定（使用者聽過：都好，屋裡聽雨的滴水原本是往下滑的純音、像雷射，改成不滑音的「答」 `drop()`）

## v0.9.110（使用者定：原本的雷「不對」，照第一支預告片的閃電聲，另加雲層裡轟隆隆的悶雷，`docs/DAILY.md`〈一百零三〉）

**v0.9.110（使用者定：原本的雷「不對」，照第一支預告片的閃電聲，另加雲層裡轟隆隆的悶雷，`docs/DAILY.md`〈一百零三〉）**：`src/sfx.js` 把 stejoy 庫 `tools/trailer/music.py` 的 `static()`（落下前一息細細的電聲）、`crack()`、`rumble(3.5)`、`drum(1.4, 40, 90)` 照式子搬成 `TH_PARTS`（各三份緩衝 `thBank()`，第一回用到才算），加 `cloud`（棕色雜訊過兩道 240 Hz 低通、五到九息起伏三五回）；`SFX.boltWarn(o)`／`SFX.thunder(o)`／`SFX.cloud(o)` 的 `o` = {pan, k 遠近, far 越遠爆裂越弱, muffle 屋裡}，`TH_K`=0.28、`CLOUD_K`=0.55（近雷比虎嘯響約三 dB）；`game.js` 的 `boltHear(x, y)` 照落點遠近（`BOLT_R`）、左右、人在不在 `smallHouse()` 給，`boltWarn()` 起電聲、`boltStrike()` 打雷；雷雨與乾雷天 `weatherTick()` 的 `cloudT` 每 `CLOUD_GAP` 6–16 息一陣悶雷（起雷雨後 `CLOUD_FIRST` 1–4 息先一陣），只是聲音

## v0.9.111（使用者定：「燜雷聲可以稍大一點點，閃電聲音太小了，要驚雷感但不刺耳」，`docs/DAILY.md`〈一百零四〉）

**v0.9.111（使用者定：「燜雷聲可以稍大一點點，閃電聲音太小了，要驚雷感但不刺耳」，`docs/DAILY.md`〈一百零四〉）**：`crack` 的脆響（2.5 kHz 以上）減半、整段過兩道 5 kHz 低通、疊一下 600 Hz 低通的「轟」並照峰值歸一，`rumble` 開頭雜訊也低通，`DRUM_K`=0.9，雷與悶雷都過壓縮器 `thBus()`（−10 dB、4:1），`TH_K`=1.1、`CLOUD_K`=0.7、落雷前的電聲另用 `STAT_K`=0.2 維持原本大小（雷比 v0.9.110 響約 10 dB、4 kHz 以上的佔比 −9 → −23 dB）

## v0.9.112（使用者：「燜雷還是要大一些聲，閃電雷聲請你參考網路上，現在不行」，`docs/DAILY.md`〈一百零五〉）

**v0.9.112（使用者：「燜雷還是要大一些聲，閃電雷聲請你參考網路上，現在不行」，`docs/DAILY.md`〈一百零五〉）**：雷與悶雷改照雷聲的物理算（Ribner & Roy 1982 的路子，對照 Fineberg 等 2022 AES 論文、Farnell〈Thunder〉、維基共享資源一段約七百公尺的真雷錄音量頻譜與起伏）——`src/sfx.js` 的 `thCG()`／`thIC()` 造曲折的閃電通道（`thWalk()`：每段五到七十公尺、方向偏 `TH_P.tort`；主幹、雲裡 `icN` 條、雲下 `brN` 條小枝；回擊 `strokes` 二到四次、近雷三到五次），`thBuild(kind, seed)`（generator，切成 `TH_SLICE`=6 毫秒一段）通道上每 `step`=0.35 公尺一個 N 型波（半長 `T0`=1.4 毫秒 × 距離的四分之一次方），照距離先後到、1/r、照方位分左右，細處的曲折 `micro`（近處乘 `microNear`），t 時到的聲照 r = c·t 過兩級低通（`fk`、`fe`），十個回聲、35 Hz 高通，響度照最響四分之一息的方均根定到 0.25、尖峰軟壓到 0.95；`TH_KIND` 四檔 near／mid／far／cloud（落點公尺、開頭留多久、最長幾息、備幾份），16 kHz 立體聲 AudioBuffer（`thBuf()`），`thGet()` 不連兩回同一份、沒算好當場算完，`thPump()` 趁空檔算；`game.js` 雷雨一起 `SFX.thunderPrep()`、停了 `SFX.thunderFree()`；`SFX.thunderMake()` 給冒煙測試；`thKind(far)`：不到 0.3 近、0.7 以上遠；`TH_K`=1.6、`TH_FAR` 近 1 中 0.65 遠 0.55、`CLOUD_K`=1.1（悶雷大約 3 dB）、`STAT_K`=0.22，壓縮器門檻 −10 → −4 dB（原本把悶雷、尾巴、下一道雷壓成一樣大）；預告片的 crack／rumble／drum 拿掉，落雷前的電聲 `statBuf()` 照舊

## v0.9.113（使用者：「這一版很好了」「距離玩家 40 格之內的地方如果有閃電就使用介紹片裡的閃電聲音」「模擬一下劈到地面的閃電聲音」，`docs/DAILY.md`〈一百零六〉）

**v0.9.113（使用者：「這一版很好了」「距離玩家 40 格之內的地方如果有閃電就使用介紹片裡的閃電聲音」「模擬一下劈到地面的閃電聲音」，`docs/DAILY.md`〈一百零六〉）**：`boltStrike()` 另叫 `SFX.boltHit({ d, pan, water, muffle })`：落點離人 `BOLT_NEAR`=40 格內才響——閃電是預告片 `music.py` 的 `crack()` 照搬（`HIT.crack`，尖峰軟壓約六 dB）、劈地 `HIT.ground`（轟：五十幾到八十赫茲往下掉＋180 Hz 低通雜訊；噗嚓；落：一百多顆土塊砂粒；焦：嘶與劈啪）、劈在水上 `HIT.water`（沉響、水花、水點、嘶與咕嘟，不用有音高的正弦），兩者六千五以上收掉；`hitBuf()` 一個 AudioContext 各三份；`HIT_K`=1 照 (1 − d/40)^1.3、`GROUND_K`=1.6 照 (1 − d/40)^2，屋裡低通；雷仍只落在十四格內（要不要落到四十格，待使用者定）

## v0.9.114（使用者：「閃電擊打地面的聲音再大很多」，`docs/DAILY.md`〈一百零七〉）

**v0.9.114（使用者：「閃電擊打地面的聲音再大很多」，`docs/DAILY.md`〈一百零七〉）**：劈地多一記 120–1100 Hz 的「炸」（喇叭放得出來的那一段）、噗嚓 0.7、落回 ×1.6，劈水多一記汽炸；`squash(o, sr, rmsTo, ceil)` 照最響五十毫秒的方均根定、尖峰軟壓；劈地劈水另走 `hitBus()`（門檻 −8 dB、12:1、`HIT_MAKEUP`=2.4），`GROUND_K`=2.0、照 (1 − d/40)^1.6；雷、閃電、劈地最後都過 `thOut()`：WaveShaper 軟削頂，照送出去的大小（乘進 `SFX.out` 的增益）天花板 `TH_CEIL`=0.7，七成以下照原樣（不用壓縮器：規格裡它會自動補增益）；劈地單獨瞬時最大 −17.7 → −9.3 LUFS

## v0.9.115（使用者：「閃電擊打地面聲音再大一點點」，`docs/DAILY.md`〈一百零八〉）

**v0.9.115（使用者：「閃電擊打地面聲音再大一點點」，`docs/DAILY.md`〈一百零八〉）**：`TH_CEIL` 0.7 → 0.8（約 −2 dBFS）、`HIT_MAKEUP` 2.4 → 3.0、劈地 `squash()` 方均根 0.42 → 0.5，劈水最後三級 5.5 kHz 低通（取樣之間的峰值）；劈地 −9.3 → −7.8 LUFS，一整道真峰值 −1.0 dBTP

## v0.9.116（使用者：「把背景聲放進遊戲裡」「閃電擊水面概率降為 1/3」「試玩最後兩夜可以增加空中燜雷，但是尚未擊打地面」，`docs/DAILY.md`〈一百一十〉）

**v0.9.116（使用者：「把背景聲放進遊戲裡」「閃電擊水面概率降為 1/3」「試玩最後兩夜可以增加空中燜雷，但是尚未擊打地面」，`docs/DAILY.md`〈一百一十〉）**：**背景聲**——`src/amb.js`（`window.AMB`，由 `scripts/ambience/ambience.js` 搬來，在 `sfx.js` 後載入；`SCENES` 十二處、`Runner`，遊戲用 `want(id)`／`current()`／`halt(on)`／`dim(k)`／`vol()`／`setVol(v)`／`sync()`／`stop()`／`state()`；`AMB_K`=1.5、音量存 `xieyi.amb` 預設 60、照 v^1.6，暫停或開著介面壓到三成 `HALT_K`、換處交疊三息 `FADE`），`game.js` 的 `ambTick(dt, halt)`（`frameStep()` 裡、雨聲後面；`AMB_EVERY`=0.5 息看一回、`AMB_HOLD`=1 息才換、屋外下雨 `AMB_RAIN_DIM`=0.5；`g.ambOn=false` 冒煙測試先關）與 `ambScene()`（洞窟；屋裡三格有火灶火、下雨聽雨、不然不放（使用者確認合理）；船上水裡海或溪川；六格內寺；三格內沼、海、淡水、雪、漠；夜裡蟲鳴；樹八格以上樹林；其餘草原），暫停面板 `#pause-amb`（`ambVolUI()`），`SFX.toggle()` 叫 `AMB.sync()`；**雷擊水面**——`boltSpot()`：挑到水面那一回只 `BOLT_WATER_P`=1/3 落、其餘這一回不落（`g.boltWaterP` 冒煙測試設 1）；**試玩最後兩夜**——`demoTick(dt)`：最後 `DEMO_RUMBLE_NIGHTS`=2 夜的夜裡每 `DEMO_RUMBLE_GAP` 9–20 息 `SFX.cloud`、不落雷，頭一回說一聲（`p.warned.demoRumble`），`SFX.thunderPrep(kinds)` 只算悶雷

## v0.9.117（使用者定：「封豨的衝撞預警時間減少12%」，`docs/DAILY.md`〈一百一十二〉）

**v0.9.117（使用者定：「封豨的衝撞預警時間減少12%」，`docs/DAILY.md`〈一百一十二〉）**：有預警的衝撞只有豕突，`src/entities.js` 的 `HOG.wind` 1.2 → 1.056 息（豨影同），衝的距離速度傷害冷卻不動；說明文字寫「一息多」不改

## v0.9.118 手柄的提示與螢幕鍵盤（Steam Deck 認證要看的，`docs/DAILY.md`〈一百一十四〉）

**v0.9.118 手柄的提示與螢幕鍵盤（Steam Deck 認證要看的，`docs/DAILY.md`〈一百一十四〉）**：`src/pad.js` 的 `glyphs()` 另認句子裡寫死的「按 F」「press E」「E で」（`RE_ZH`／`RE_EN`／`RE_JA`），`toast()`、`talk()`、`renderTutor()` 都過它；手柄是最後用的時候 `body.padlast`，面板標題旁帶 `<kbd>` 的按鍵說明換成 `.padhint`（`panelHints()`）；`SEL` 多文字框與 `<summary>`，文字框上按 A `openKb()`：Steam Deck 上叫 Steam 的浮動鍵盤（`desktop/main.js` 的 `steam:kb`、preload 的 `XIEYI_STEAM.keyboard`），叫不出來開 `#padkb`（`kbOpenOwn()`：種子三十六鍵、檢索挑目錄條目名、英文另有字母；X 退一格、Y 空白、B 打完），`PANELS` 多 `padkb`

## v0.9.119 生存之道的「專題」檢索（使用者要的，`docs/DAILY.md`〈一百一十五〉）

**v0.9.119 生存之道的「專題」檢索（使用者要的，`docs/DAILY.md`〈一百一十五〉）**：右上角 `#help-mode` 檢索／專題（檢索照留，`xieyi.helpmode` 記這台機器用哪一套）；`game.js` 的 `HELP_TOPICS` 十大類三十四細類照中文條目名寫（`@段名`、`@段名:i`），`Help.zhIdx()`／`topicIdx()` 對到序號、中英日共用（三種語言的生存之道要一一對應，改的時候三份一起加減條目，新條目要歸到專題，冒煙測試查），`renderTopics()` 大類 → 細類 → 只看那幾條（`only()`），`Esc` 回上一層

## v0.9.120 生存之道精煉（使用者：「十分冗長，玩家會懶得讀」，`docs/DAILY.md`〈一百一十六〉）

**v0.9.120 生存之道精煉（使用者：「十分冗長，玩家會懶得讀」，`docs/DAILY.md`〈一百一十六〉）**：`src/help-gist.js`（`window.HELP_GIST`，在 `lhb.js` 後、`game.js` 前載入）照條目序號給八十六條長的條目各一句提要〔中文, 英文, 日文〕，`Help.gist()` 插在標題後、全文收進 `.more`，`.moretog` 細節／收起；檢索找到的攤開（`qopen`，`Help.text()` 不算鈕上的字）、目錄與專題跳過去的攤開（`open`）；提要裡的按鍵寫成鍵帽；目錄預設收起；三種語言的生存之道不再寫版號與改版來歷（規則照寫）——**往後改生存之道別再寫「v0.x 起」「原本」這類**，三種語言加減條目時 `HELP_GIST` 的序號跟著挪（冒煙測試會查）

## v0.9.121（使用者定，`docs/DAILY.md`〈一百一十八〉）

**v0.9.121（使用者定，`docs/DAILY.md`〈一百一十八〉）**：起始頁的副題與標語（`.title-subs`）、分頁標題與紅印提示裡的「字裡行間 · 一紙之島」「寫木為舟 · 寫水成淵」拿掉，SteJoy 介紹頁的遊戲頁與首頁卡片也拿掉——**遊戲裡與介紹頁都不要再出現這兩句**；生存之道細節的全文中英日一段一段壓短（規則與數字照留、重複的改成「見「某條」」），改生存之道時維持這個精簡的寫法

## v0.9.122（使用者定：第 1 件只做乙、雷做乙、聲音先試聽、第 5 件照推薦，並要自查「不麻煩」；`docs/DAILY.md`〈一百二十〉）

**v0.9.122（使用者定：第 1 件只做乙、雷做乙、聲音先試聽、第 5 件照推薦，並要自查「不麻煩」；`docs/DAILY.md`〈一百二十〉）**：**行字**——`game.js` 的 `XING` 八字（光：天黑戴著點亮的燈帽；炙：灶上烤肉；析：拿斧砍樹；伐：拿戈打一下；秉：收成；初：頭一回做布、絲的衣；寒：冬夜在屋裡睡；友：馴鷹），做到那件事的頭一回 `xing(ch)` 寫進 `p.cun.wrote`、跳一次小框（七息），**不給任何好處、不加按鍵、字典 `ziHtml()` 只列寫成的、不列還沒寫的**（原文照 Kanripo 四部叢刊本《說文》、都是繁簡一體）；字民「守」不做；**遠雷**——`farBolt()`：雷雨與乾雷天另隔 `FAR_GAP` 5–12 息在 `FAR_R` 15–40 格外、畫面外落一道，天光一閃（0.14–0.28）、`farQ` 隔 `FAR_DELAY` 0.5–2.2 息才響，不劈人獸魄、不留焦痕，水面照 `BOLT_WATER_P`；起始頁的水一次開啟寫一回（`sessionStorage` 的 `INK_KEY`=`xieyi.inked`）；「一紙之島」三處換掉（大地圖標題「輿圖」、生存之道第一句「這張紙上，萬物皆是字」、寫生的印剩五方），**往後遊戲裡也不要再用這四個字**；七十二候、簡體字標維持；提示聲試聽稿在 `scripts/sound-cues/`（魄的低語、獸撲前、蠟燭將盡、灶火將熄、遠洋背景聲；試聽頁 https://claude.ai/artifact/Qp4eAPkDEReZ4NxfuEBdZH ），還沒進遊戲、等使用者聽過（v0.9.123 放進遊戲，見下）

## v0.9.123 提示聲與遠洋背景聲放進遊戲（使用者聽過：「聲音都可以，放進遊戲」；`docs/DAILY.md`〈一百二十二〉）

**v0.9.123 提示聲與遠洋背景聲放進遊戲（使用者聽過：「聲音都可以，放進遊戲」；`docs/DAILY.md`〈一百二十二〉）**：試聽稿的聲音照原樣搬進 `src/sfx.js` 的 `SFX.cue`（`Whisper`、`whisperLevel`、`WHISPER_R`=10、`pounceWarn`、`candleLow`、`fireLow`）與 `src/amb.js` 的 `SCENES`（`opensea` 遠洋），`scripts/sound-cues/cues.js` 拿掉、試聽頁與 `measure.mjs` 改讀遊戲的檔；`SFX.whisper(d, pan)`（`null` 收起；靜音 `SFX.toggle()` 也收）、`SFX.pounceWarn(type, o)`、`SFX.candleLow()`、`SFX.fireLow(o)`；`game.js` 的 `whisperTick(dt, halt)`（`frameStep()` 在 `ambTick` 後；每 `WHISPER_GAP`=0.1 息找十格內最近的魄，`whisperD`，暫停、開著介面、倒下時收起）、`pounceCue(e)`（`entities.js` 的 `maul()` 記下 `warnT` 那一刻叫）、`candleCue(before, after)`（戴著的燈帽蠟燭剩 `CANDLE_LOW` 60、20 息各一聲一句）、`fireCue(dt)`（`update()` 裡、每 `FIRE_GAP`=0.5 息：`FIRE_LOW_R`=10 格內點著的灶鼎燒到 `FIRE_LOW`=30 息一聲一句，只認看著它燒下去的那一下，`fireSeen`）、`ambScene()` 船上水裡的深海（`world.deepSea()`）放 `opensea`；只是聲音與一句提示，不改數值、不加按鍵；低語在魄多的夜裡可能大半夜都在，要收的話（只在六格內、或帶光時小一半）等使用者玩過再定

## v0.9.124 手柄的「整理身上」（使用者：「照推薦 先做手柄剩下的三樣和高碼率預告片」；`docs/DAILY.md`〈一百二十四〉）

**v0.9.124 手柄的「整理身上」（使用者：「照推薦 先做手柄剩下的三樣和高碼率預告片」；`docs/DAILY.md`〈一百二十四〉）**：`src/pad.js` 的指令盤 `MENU` 多 `gear`（整理身上），`setGear()`／`gearTick()`／`gearCands()`（`GEAR_SEL`：囊、具欄、衣甲、船艙、山海衣開關）／`navList()`／`gearClick()`（A 等於滑鼠左鍵、X 等於右鍵：衣甲脫下／修補、具欄拿在手上／移回囊、船艙選這艘）／`gearHint()`／`gearKeys()`（按鍵一覽照紅框那格寫 A、X 做什麼）、`body.padgear` 紅虛框，B、＋、右搖桿按下好了；開著時遊戲停（`game.panelOpen()` 認 `PAD.gear`），開了別的視窗、倒下、觀天、騎鵬、回起始頁自己收起；選裝備（v0.9.80）不動；**Steam 用的高碼率預告**（兩支、繁簡英日、5,800–9,120 Kbps，網站那份 2,200／3,400）放在正式庫的 `steam-trailers` 分支（不合進 `main`），上傳時英文當基本那支、其餘在 Advanced Settings 設語言；第一支片尾字幕換成「加入願望清單」（上線時使用者定，`docs/DAILY.md`〈一百二十五〉；網站那份照舊「即將登上 Steam」）

## v0.9.125 星官照通行星圖（使用者：「優化一下星官，包括遊戲裡的和視頻裡的，要和真實星空相近」；選甲：用 Stellarium 的連線；`docs/DAILY.md`〈一百二十六〉）

**v0.9.125 星官照通行星圖（使用者：「優化一下星官，包括遊戲裡的和視頻裡的，要和真實星空相近」；選甲：用 Stellarium 的連線；`docs/DAILY.md`〈一百二十六〉）**：觀星的星官從本作自己連的四十四個換成 Stellarium「中國」星空（照伊世同《中西對照恆星圖表》、《儀象考成》）的三百一十二個、一千零九十一條連線——`scripts/gen-stars.py <d3-celestial 資料夾> <Stellarium chinese 資料夾>`（後者要 `index.json`、`description.md`，授權不是 CC BY-SA 4.0 就停），暗過六等、連線用得到的星從 `stars.8.json` 補在星表最後（`S.base`=5044 之後，亮星索引不變），積屍、神宮、魚三個星團補成星等 9.9 不畫的點；星官的 `k`（1：二十八宿、三垣與原本有名的，共五十一個）、`e`（英文名，照 Stellarium、去掉括號）、`f`（括號原名）；使用者看了說「有些連線沒有章法」：Stellarium 原圖自己交叉的七個重連成不交叉的（`crossings()`／`uncross()`，天牢連成一圈、其餘最短的一筆、螣蛇 2-opt），北斗、斗宿、參宿照傳統畫法（`SHAPE`：斗魁斗口封口、參宿圍框橫過三星），OpenCC 轉錯的星官名改回（`FIX`）；`src/sky.js` 的 `MINOR` 次要星官線細淡、名字小一號，名字疊到就不寫（`labels[].hidden`），線跟著星淡（`seen()`：兩端較暗那顆比當下的極限暗零點六等起淡、暗一點八等不畫，月夜只剩看得見的星官），連線一條都畫不出來的不寫名字，線頭在星前留空；中國星名改用 Stellarium 的、英文 `S.en`；**`stars.js` 的星官與中國星名照 CC BY-SA 4.0**（檔頭寫出處與改動，生存之道「字型與授權」中英日署名），往後改星官資料要照同一授權；Steam 版若要加 DRM 包殼得先想 CC BY-SA 的「不得加技術限制」；**晝夜與星空改照台北 101**（使用者：「算一下每年的銀河出現角度，地區按照台北 101 地點來計算」，選星空與晝夜一起改）：`CAL.LAT` 32 → 25.034，夏至晝長 13.56 時、冬至 10.44 時，正午太陽夏至 88.4°、冬至 41.5°，北極星高 25°，尾宿最高約 25.5°，魄的冬季上限照舊（人間七、宗師九），台北 101 一年的銀河時刻與角度表在 DAILY〈一百二十六〉；四象大字避開主要的星官名（上下挪，次要的名字讓它，`sky.js` 的 `label()`、`this.sixiang`）；遊戲的月相照曆法、十五一定是滿月，看銀河的截圖挑朔晦；預告第一支的觀星那一幕照新星官重錄

## v0.9.126 正式服換連結的準備（使用者：「試玩版可以繼續用這個，正式版能不能換個連結？」，舊連結選「改成搬家頁」；`docs/DAILY.md`〈一百二十七〉）

**v0.9.126 正式服換連結的準備（使用者：「試玩版可以繼續用這個，正式版能不能換個連結？」，舊連結選「改成搬家頁」；`docs/DAILY.md`〈一百二十七〉）**：每個 Artifact 的瀏覽器儲存各自分開，換連結玩家的進度不會自己過去——整包 `xieyi-bundle`（`game.js` 的 `BUNDLE_KIND`、`BUNDLE_PREFS`；`{ kind, game, from, exportedAt, keys }`，`keys` 是那個瀏覽器裡 `xieyi.*` 的原文，不帶 `xieyi.tab.*`／`resume`／`disk`／`backup`／`pad`）：`Xfer.parse()` 認、`Xfer.bundlePlan(b, place)` 每一份照單檔過 `parse()`／`refuse()`、`Xfer.bundleApply()` 八格與「繼續遊戲」照原格號、成就兩邊都算、龍虎榜照 `LHB.merge()`、設定與渡海帶著的只補沒有的；網頁版「匯入存檔」按一下列出讀進哪幾格與會蓋掉的、再按一下才寫（`openImport(n, has, done, bundleDone)`）；Steam 版 import 資料夾的整包每一份放第一個空格、「繼續遊戲」空著就放回去；舊連結的搬家頁 `moved/index.html`（換連結那天發佈到舊的正式服 Artifact：讀那個瀏覽器的 `xieyi.*`、列出存檔、「存成整包檔案」經 `downloads`、寫新網址與三步，繁簡英日；`NEW_URL` 上線那天填）；生存之道「存檔」中英日各補一句；換連結照〈一百二十七〉的步驟、使用者說「上線」才做

## v0.9.127 原連結就是第一章（使用者定：「要不改回去吧 原先網頁連結就只支持到第一章結束 我們開一個新的連結去開發第二章」「不顯示搬家什麼的信息了 原連結就是第一章結束」；`docs/DAILY.md`〈一百二十九〉）

**v0.9.127 原連結就是第一章（使用者定：「要不改回去吧 原先網頁連結就只支持到第一章結束 我們開一個新的連結去開發第二章」「不顯示搬家什麼的信息了 原連結就是第一章結束」；`docs/DAILY.md`〈一百二十九〉）**：原連結 https://claude.ai/artifact/AaW9h52xsssPP5beWgBErX 是第一章的定版，搬家頁撤掉（`moved/` 拿掉、舊連結發佈回遊戲），遊戲裡生存之道「存檔」中英日與匯入視窗講搬家頁的句子拿掉——**遊戲裡不提搬家、換連結**；整包匯入的功能照留（不提來處），留給第二章的新連結帶存檔用；**往後預設在新連結 https://claude.ai/artifact/38pjiTLSUdvu2Dnp1w6dgR 迭代，原連結除非使用者標明不動**（使用者接著定：「以後我們默認在新連結上進行迭代 舊連結除非標明」；v0.9.127 兩個連結都發佈一次，原連結那次是為了拿掉搬家的字）

## v0.9.128 觀星的兩層保險（使用者定：不放慢時間、照建議先做第一、第二層，`docs/DAILY.md`〈一百四十四〉）

**v0.9.128 觀星的兩層保險（使用者定：不放慢時間、照建議先做第一、第二層，`docs/DAILY.md`〈一百四十四〉）**：危險那一邊從天的邊上滲淡朱墨（`gazeInk()`、`GAZE_INK_R`=10 格、前方在下緣、身後在上緣）；逼近了自己回神、`GAZE_SNAP`=0.4 息低頭（`gazeDanger()`：盯上你——一息半內朝你走過來、要撲、被惹——的敵對獸 `GAZE_BEAST`=5 格、身上沒光時魄 `GAZE_GHOST`=6 格、小魔王 `GAZE_MINI`=6、蜃 `GAZE_SHEN`=6、雷要落在身旁一格），挨打等原本會低頭的也改快的，近處有動靜抬不了頭；身上有光時魄撲上來只滲墨不打斷；第三層（地下低頭時追光的發現距離減半）等第二章；先用 v0.10.0 發過一回，使用者定 v0.10.0 留給地維、改回 v0.9.128，那時存的 `v0.10.0` 存檔照 v0.9.128 讀（`verAlias()`）

## 其他（v0.4–v0.8.15 的零散規則；原本這一段的結尾）

v0.8.15 上線前自查修的：v0.8.9 存檔的戰事沒有 `fight.clock` 就從讀進來起算一場的時限、`canAdd()` 跳過帶 `store` 的一疊、撿荷包小囊帶回 `store` 且小囊不併、玄武鎖命時溺水鎖照樣倒數；神兵在製作欄單獨成類；神兵隨身的膽氣減益看難度（簡單四日一減下限廿八、一般三日廿七、困難二日廿六且每息掉力 0.3），九閽鳴雷與燭龍焚溟都算、幾件只算一重；膽氣所有來源乘難度加成（簡單 ×1.4、一般 ×1.25、困難 ×1.15）後一次取整，斃虎 30、豹狼野豬 15、野牛 10、蛇 7.5；人跨得過燈（獸不行）；v0.6.2：一天從半夜算起（v0.6.10 起一天多長看難度：簡單 420、一般 360、困難 300 秒，`DIFF.*.day`，開島或讀檔時 `World.setDay()` 定下、遊戲裡換難度不變；舊存檔一日長度不同就照 v0.6.2 的辦法：日數不換算、讀進來是那天大清早），凌晨黑夜 25%、白天 50%、晚上黑夜 25%（`DAWN`=0.25、`DUSK`=0.75，新島從 `MORNING`=0.26 起；舊存檔日數不換算、讀進來是那天大清早，存著的時刻跟著挪 `world.timeShift`）；**所有數值的計算精確到小數點後四位（`U.r4`），玩家看得到的數一律整數**（v0.6.8：`fmt()` 取整；一再出現的數走 `game.shown(key, v, owner)`，零頭攢著、過半就多顯示一點、多的下回扣回，每下 53.13 → −53 −53 −53 −53 −54；獸剩的命 `shownHp(e)` 照看到的傷害算；耐久半點往上取整）；蛇毒每秒一點五、九秒（v0.6.1，字庫的 `bite`／`venomT`）；蜘蛛一成是毒蛛（見人就撲、毒是蛇的一半：每秒零點七五、九秒）、九成無毒（惹了咬一口傷二）；龜命二百五、一步一息半，挨打往最近的海逃、快四成；野豬（字「豬」，命 200、撞 7.5、快如豹、五格內見人就衝）與野牛（字「牛」，**v0.7.2 起一乘二**：頭在 (x, y)、尾在 (x − bx, y − by)，跟著走的方向轉身（東西橫躺、南北直立、斜走身子不轉），兩格都擋路都打得到、尾巴也要放得下（`src/entities.js` 的 `tail()`／`cellsOf()`／`covers()`／`turn()`／`bodyFits()`／`bisonRoom()`，`at()`／`beastAt(x, y, except)` 兩格都認），字畫在兩格正中、橫躺拉扁直立拉長（`drawGlyph` 的 `kx`／`ky`）；命 450、頂 5、狼的三分之二腳程、不惹不動，惹了記仇十八格三十息、撞擋路的人造磚門窗與墟：耐久不顯示 `WALL_HP` 磚 4、窗門 2、墟 2，磚剩一半成「墟」、窗門剩一半字變紅；磚可直接砌在墟上、新窗新門換掉變紅的）斃之 35% 得一份油脂（v0.8.3，要裝在麻布包裡，一包八份），棉一油脂一做三根蠟燭；磚、門、墟擋光擋眼（屋裡的燈照不出去，獸看不見人只靠氣味、距離七折），窗擋獸不擋光，睡的屋子窗數÷屋裡面積大於 1/9、1/7、1/5 愜意多回 5／12／20%，並一整天愜意回得快 5%（`WINDOW_SAN`、`windowBonus()`、`sanUp()`、`p.sanBoostUntil`）；磚門窗灶櫃鼎床燈等人造物可直接放在草花田路上（`GREEN`，一半機會收到底下的草花土 `GREEN_YIELD`），上面有生靈放不下；極少見的沼澤（走得慢、掉力掉暖、獸除了蟾不進，木板鋪成棧道）；虎豹狼蛇蛛豬牛各有聲音；主動找人的豹狼野豬毒蛛字大一號 0.85 格（虎 0.95，蛇與無毒蛛照舊 0.55，v0.7.2）；半友好的（無毒蛛、蟾、沒馴的鷹、野牛）不惹不打，被惹了發紅、變大（蛛蟾鷹 0.85、野牛 ×1.12）、衝過來（v0.7.3，`ents.riled()`；無毒蟾也咬一口傷二不中毒；蛛蟾 `RILE_CALM`=20 息或人走出 `RILE_GIVEUP`=12 格消氣）；製作欄照配方表一條一條列（v0.6.10 刪去 v0.6 的衍生樹，`visibleRecipes()`）；遊戲文字說「磚」不說「牆」（村裡的殘垣斷壁是「墟」，v0.6.2 前叫殘牆，舊存檔讀進來改成墟；墟不會自己長回來：白紙寫回原字時人造的寫成土 `rewriteBlank()`，v0.6.8）；光照圖裡磚門墟旁邊有看得見的亮處就算照到（v0.6.8）；櫃裡自動歸類（併疊、工具→衣甲→建材→食物→材料）；回血要飽暖力愜都七成五；霧障是一塊連續的形（v0.6.4：面積十八格上下、超橢圓可圓可方、邊緣起伏、形狀隨霧齡一直變；蓋過 5% 的格子算霧、最多三十格；v0.6.5 起爬山渡海不回頭，只有圍起來不超過四十五格的屋子（四面要有人造的磚門窗墟，v0.6.7）進不去，碰上了繞著走、形變面積不變 `fogCover()`／`FOG_GROW_MAX`，到海的盡頭 `FOG_EDGE` 轉回）；夜裡人在屋外，地上的光或龍每煙滅一隻魄膽氣長這一重的 1%（`GHOST_COUR`，不乘難度、廿二重後也算），每煙滅一隻燈帽少 2 息（`GHOST_HAT_COST`，`game.ghostBurned()`）；神兵修理是鎢鋼的兩倍（`GOD_FIX`，料力飽都兩倍）；按鍵：E 取／打、F 放、`=` 捉（`pressCatch()`，Shift+= 才是放大）、Q 餵（`pressFeed()`，囊往前一格改 `[`）（v0.6.7）；滑鼠左右鍵不分（使用者用觸控板）：**點空地（地面、白紙、草花、棧台階，不是沼澤、沒生靈）就直接走上去**（v0.7.1，`openGround()`、`findPath(..., onto)`），點身旁一格有東西的＝E（身旁沒東西可取的空地也走過去），點兩格以外有東西的格子自己找路走到它周圍八格裡站得上去、最近的那一格並面向它，不踩上去（v0.6.6），路先避開沼澤與霧障 `planPath()`／`unsafe()`，繞不開才穿過去並提示（v0.6.7），點會動的生靈就一路跟著到牠身旁（`game.follow`）；`walkTo(x, y, ent)`／`findPath()`／`followPath()`／`stopWalk()`、`PATH_R`=40，方向鍵一按就停；指著的格子框起來；幫助鈕叫「生存之道」；起始頁格子不寫睡過幾夜；**有耐久的東西（衣甲、工具、漁網、燈帽）用過一半（剩不到五成）才能翻新、修補、重磨、加固**（v0.7.1，`RENEW_AT`=0.5、`leftFrac()`／`canRenew()`，製作欄標「還新」；燈帽續蠟燭不算）；身上或囊裡已有同一格更強的衣甲，低一等的那列標「已有更好的「…」！」（`betterPiece()`，內襯布褲不標）；拆人造的東西（磚門床燈灶鼎櫃棧魚梁漁網稻草人）先跳「拆下？」問一聲（`askTake`／`takeOk`；v0.6 加窗、棧）；烤肉補命 +10、烤蛇 +8；錦囊最多八個（v0.6.10：囊 32 格、具欄 14 格；已用的加囊裡的湊滿八個就不給織 `pouchFull()`、用掉的滿八個就不給用）、用滿製作欄標已用完、湊滿標已夠八個；重磨同一把石子 1、2、4、8 上限八（`REGRIND_CAP`、工具上的 `rg`）；舊布衣當柴一件 50 息（`CLOTH_FUEL`）、舊鐵甲鋼具在旺灶熔回鐵、鎢鋼件熔回鎢鋼（`meltYield`／`stoveMelt`）；手柄（v0.4.6–v0.5.7）**已封存**（v0.5.8）：那一套程式與頁面片段、樣式、測試、規格、恢復步驟都在 `archive/gamepad/`（封存前最後一版是提交 `cdc5c8b`），不要動它；v0.9.74 起測試服另有重寫的 `src/pad.js`（見上），不是把封存的搬回來。純瀏覽器單頁，零依賴；預設繁體，起始頁「文字：繁體｜简体」與暫停面板可切簡體（v0.5.4，只在顯示那一層轉字，程式、存檔、字庫一律繁體）。

## v0.10.0 地維：第二章的開頭（使用者：「開始做地維 v0.10.0」；設計照 `docs/DAILY.md`〈一百三十〉–〈一百四十三〉，做法與待定的事在〈一百四十九〉）

**v0.10.0 地維（第二章這條線的第一版；`GAME_VER` = `v0.10.0`）**：第二章的東西都在 `ch2/`，本體只經載入點接它（`index.html` 在 `src/game.js` 前載 `ch2/back.js`、`ch2/descent-audio.js`、`ch2/descent.js`；`game.js` 的 `this.ch2 = CH2.attach(this)`，沒有 `ch2/` 就照舊只有地上）。
- **兩張紙**：`game.front`／`game.frontEnts` 是地上那一張，紙背是 `ch2/back.js` 的 `BackWorld extends World`（`anchor` 是地縫第一格）；走地維時 `game.world`、`game.ents` 整組換過去（`C.switchTo(side, x, y)`），同一個鐘（`to.time = from.time`）；`game.under()` 是人在紙背。紙背：極夜（`isNight()` 真、`ghostNight()` 假、不下雨不起霧）、不生野獸與魄（`Entities.back`）、沒有地界與魔王（`bossTick`、`zoneAt` 只在地上）、傳送不出去、地名寫「幽都 · 極夜」、背景聲先借洞窟的。
- **紙背的生成**：值雜訊的洞（`CAVE_S`=21、`CAVE_T`=0.6）、共工鑽過的地道（`tunnels()`：地縫接最近的若木、每棵若木接最近的 `TUN_LINK`=3 棵，膠囊形加蜿蜒，`TUN_R`=1.5、正中 `TUN_MUD`=0.75 是淖泥）、若木正下方的根下洞（`ROOT_R`=4.6，`根` 從頭頂垂下、根梢開 `華`，自己亮 2.5 格）、落腳的洞（`LAND_R`=7.2）。紙背的字 `TILES`：壁、苔、菌、淖、泥、根、華（中英日名與說明；`G.BACK_INK` 照〈一百三十四〉的樣張配色，沒配的字照原色變淺 `Renderer.backInk()`）。
- **地縫「罅」**：打完共工、身上有地維，天柱下的碑旁兩到八格撕開三格的地縫（`C.placeCrack()`，`CRACK(x, y)`，找不到地方兩息再找）；兩面同一個位置。面向它按 E 問一次、再按一次（紅字「再按一次：……」）才走（`C.askCrack()`）；沒有第二章的版本在地縫按 E 只說一句（`pressGather` 的 `罅`）。站的地方 `C.landing(side)`：縫的南邊。
- **過場**（`ch2/descent.js` 的 `CH2_CUT.play(g, 'down'|'up', swap, done)`，由 `scripts/mock/descent.html` 搬來，使用者看過的第一版漩渦、落水、波浪翻紙、餘波、往上浮）：疊在遊戲上的一張畫布、遊戲停著；頭尾直接拿遊戲畫面往地縫推近（2.85–3.75 息）、換面後從另一面的縫裡退出來（7.65–9.7 息），中間照樣張畫在 960×540 的內部畫布（波浪的逐點合成 `wave()`／`rippleComposite()` 照比例縮），7.65 息換面（`swap`）、10.1 息交回並打出「幽都」或「天柱下」（`C.arrive()`，每次都出現）。Esc／Enter／空白、手柄任一鍵跳過（`src/pad.js`：進過場那一下還按著的不算）；過場裡別的鍵不給遊戲。聲音 `ch2/descent-audio.js` 的 `CH2_AUDIO.get(up)`：樣張的合成原樣搬來，取樣率 32 kHz、照峰值拉到 0.89，問話時先合好，從 2.85 息處接著放。
- **燈帽升級**（〈一百三十三〉）：第一次順著地維下去時自己升級（`C.hatUpgrade()`，`p.ch2.hat` 記升級那天）：一根蠟燭 `HAT2_FUEL`=1000 息（身上、囊、兩面的櫃與荷包裡剩的照比例換算，`game.hatScale()`），亮度 `HAT2_LIGHT`=7.4（`playerLight()` 10.4 格），光照圖照 `HAT2_CUT`：六格全亮、六到十格漸暗到三成六、十格外收成全黑；地上也一樣。`hat2()`、`hatMax()`、`hatRefitText()`。
- **紙背的畫法**：黑紙（`makePaper(true)`）、夜色 `rgba(5,5,7,0.975)`、光照得到的石壁朝光那一面一起亮、人底下那圈留白換成黑紙色（米色那圈會把白的人字吃掉）、小地圖是黑的；生靈八格內在燈帽的光裡才看得清（別的光裡多遠都看得見）；地縫 `drawTear()`：地上是一道撕口，紙背漏著天光。
- **黃獸**：兩隻蹲在地縫兩頭（`YELLOW`、`C.yellowCells()`），不走動，E 跟牠們說話，一次一段（幽都與王逸注、后土、地維與天光、若華與低頭看紙、最後話只說一半；`p.ch2.yellow`），初見記進見聞錄。
- **低頭看紙**（〈一百四十三〉）：在紙背按 T 不是觀星、是低頭（`C.lookDown()`／`lookTick()`／`lookK()`）：地上每一字的墨從背面透出來，反著、糊開（`STAIN`、`STAIN_BLOCK`、`stainImg()`、`drawStains()`），只在燈帽照得到的地方；觀星的兩層保險照用（`gazeDanger()`；挨打、走動也回神）。
- **存讀**：存檔的 `world`、`ents` 一律是地上（`frontSer()`），紙背另存 `back: {v: 1, anchor, world, ents}`，`player.ch2 = {side, crack, hat, been, yellow, lookTip}`；讀回人在紙背就照樣在紙背（`C.load(s)`）。沒有第二章的版本讀到這種存檔：送回天柱下的地縫旁（`ch2Orphan()`），紙背那份原樣留在存檔裡（`backRaw`）。在紙背讀檔（換難度、測試）先回到地上那一張再讀（`load()`）。
- **死在紙背**：先回到地上的地縫旁（`C.surface()`），再照地上的死法（荷包落在地縫旁、膽氣照難度掉、在床邊醒來）。
- **文字**：生存之道「地維（下一章的鑰）」那一條改寫地縫、紙背、燈帽、低頭、黃獸（中英日，條數不變；提要 `HELP_GIST[58]`）；得地維時的話（`keyText()`）、結語的表、見聞錄拿掉「下一章還沒寫成」，有第二章就指地縫。
- **測試**：冒煙測試加「v0.10.0」十二項（第二章載入、地縫的位置、按兩次、過場停住遊戲並吃掉按鍵、Esc 跳過、紙背同一個鐘與極夜、燈帽升級、黃獸、低頭與回神、存讀、沒有第二章的版本讀檔、回到地上、死在紙背）。

## v0.10.1 在「存檔」裡挑一格開新局（使用者：「當玩家開啟新的一局時，可以通過首頁『存檔』來選擇開始的檔位」；`docs/DAILY.md`〈一百五十一〉）

**v0.10.1 在「存檔」裡挑一格開新局**：起始頁「存檔」的八格每一格都多一顆「在這格落筆」（`NEW_HERE()`、`.save-new`）：空格一按就用首頁選的難度與島號在那一格開新島；有存檔、讀不出來的格按兩次才覆蓋（第一下寫「覆蓋第三格？」）；「繼續遊戲」裡沒存進任何一格的進度照舊要按兩次。原本的「點一格→合上→落筆」照留。落筆鈕的邏輯抽成 `begin(t, btn)`，首頁的落筆與格子上的鈕共用（第二下不再 `pick()`，免得收回第一下）。面板頂上的說明、生存之道「存檔」那一條（中英日）各補一句。冒煙測試加兩項（每格都有、第一下只問；空格一按就在那格照首頁的島號與難度開局），v0.9.3 那條按鈕的字跟著改；v0.9.128 那條「比較新的存檔不讀」改拿 v0.11.0 比（這條線已經是 0.10.x）。

## v0.9.129 開局的手把手教程（鍵盤／手柄）、在「存檔」裡挑一格開新局（第一章 `ch1`；使用者：「入局可以加一個教程，手把手教玩家什麼按鈕是什麼意思」「手柄版本和鍵盤版本……都要配教程」「當玩家開啟新的一局時，可以通過首頁『存檔』來選擇開始的檔位」；`docs/DAILY.md`〈一百五十二〉）

**v0.9.129（第一章這條線的第一個修正；合進 `main` 時是 v0.10.2，「在這格落筆」在 `main` 先做了是 v0.10.1）**：
- **教程**（`src/tut.js`，`window.TUT`）：新開的局先問一聲（說話視窗，遊戲停著）：「鍵盤教程／手柄教程／不用了」（接著手柄時手柄排第一）。選了就在畫面下方掛一個小框（`#tut`，遊戲照走、面板開著也看得到），十步：走 → 取木（`E`）→ 摘果 → 換一格（`Tab`／`Z`／滾輪／點）→ 製作（`C`，三塊木做門）→ 放下（`F`）→ 吃（`V`，左上五條）→ 地圖（`M`）→ 夜與睡（只看，十四息自己往下或按「知道了」）→ 其他的鍵（只看）。做到了才往下一步，判斷只看遊戲的狀態與計數（`stats.crafted`，新加的 `stats.placed`／`stats.ate`／`stats.picked`），不在各處插教程的程式；每一步可以「跳過這一步」，隨時「結束教程」；相關的 HUD 閃一圈紅（`.tut-hl`：提示列、囊、五條、地圖鈕、按鍵列）。手柄版另寫一套說法，鈕上的字照手柄的家族（`PAD.label()`、`PAD.word()`、`PAD.stick()`，`src/pad.js` 新匯出）：左搖桿走、A 取打、L／R 換格、右搖桿往上撥製作、B 合上、X 放用、Y 吃、－ 地圖、十字鍵 ↓ 睡、B 指令盤、＋ 暫停。走完、結束或「不用了」記在 `xieyi.tut`（值是 `kb`、`pad`、`off`），之後開新島不再自己問；暫停面板多一顆「教程」（`#pause-tut`）隨時再走一遍；網址帶 `autostart`（測試、錄影）不問，`?tut=1` 一定問。中英日三種說法；生存之道「操作」那一條（中英日）補一句。
- **在「存檔」裡挑一格開新局**（`main` 的 v0.10.1 搬過來）：八格每一格多「在這格落筆」（`NEW_HERE()`、`.save-new`），空格一按就照首頁的難度與島號開新島，有存檔的格按兩次才覆蓋；落筆鈕的邏輯抽成 `begin(t, btn)` 共用。
- **測試**：冒煙測試的每一頁先記成看過教程（`noTut`，免得問話停住遊戲）；加教程七項（開局問、鍵盤版真的照按鍵從頭走到尾、換一格要真的換、暫停面板再叫出來選手柄、鈕上的字照手柄、結束、「不用了」之後不再問）與「在這格落筆」兩項。

## v0.10.2 合進第一章的 v0.9.129（開局的手把手教程；`docs/DAILY.md`〈一百五十二〉）

**v0.10.2**：`ch1` 的 v0.9.129 合進 `main`（照〈一百四十六〉：第一章的修正在 `ch1` 往上加，合進 `main` 時照 `main` 自己的版號往上加）。帶進來的是開局的手把手教程（`src/tut.js`，鍵盤、手柄兩套）與暫停面板的「教程」、`stats.placed`／`ate`／`picked`、`PAD.label()`／`word()`／`stick()`、生存之道「操作」那一句（中英日）、冒煙測試的教程七項與 `noTut`；「在這格落筆」兩邊一樣，`main` 這裡照舊寫 v0.10.1。`CLAUDE.md` 記第一章測試服。

## v0.9.130 手柄換兵器、具欄九格、製作欄的材料連結（使用者定，`docs/DAILY.md`〈一百五十三〉）

**v0.9.130（第一章這條線；合進 `main` 時是 v0.10.3）**：
- **具欄共用九格、武器農具各至少留兩格**（使用者：「改成共用九格，但武器和農具分別最少留兩格」）：`BASE_TOOLS` 6 → 9、新常數 `TOOL_KEEP`=2；`toolRoom(group)` 算這一段還放得下幾把（另一段不足兩把時替它留到兩格），`canAdd()`／`addItem()`／`equipFromBag()` 都照它；具欄畫成武（`.slot.arm`）、農（`.slot.farm`）兩段，空格也分段畫。錦囊照舊每個加一格（滿八個是十七格）。
- **鍵盤 `/` 武器、農具互換**（`swapArms()`：拿著武器換上回拿的農具，反之亦然；`lastArm` 記兩段各自上回拿的那把）；截圖從 `/` 挪到 `\`（`Backslash`／`IntlBackslash`）。
- **手柄**（`src/pad.js`）：L2 單按拿出武器、再按換右邊下一把（`padArms('weapon')`），R2 同樣管農具；按住 L2／R2 撥右搖桿左右是往左、往右換一把（`stepArms(group, d)`，`flickTap()` 裡判斷），沒按著照舊（上製作、下睡、左見聞、右農書）。L1／R1 單按照舊換囊格，但改成放開時才換；按滿 `LONG`=400 毫秒是長按，跳到另一類（物品 ⇄ 吃的）最近的一格（`jumpKind(d)`，L1 往左找、R1 往右找；`isFoodStack()`）。按一下左搖桿改成武器農具互換（`WORLD.ls = 'Slash'`），原本的「拿出神兵」挪進 B 的指令盤（`MENU_GLY` 多 `L: '神兵'`）；右搖桿按下照舊是走路 ⇄ 選裝備。
- **製作欄的材料都是連結**（使用者：「材料那一列每個材料能不能加一個連結……」「所有材料都要有一個連結，只是連結目的地不同標示方式不同」）：
  - 做得出來的（`makerOf(n)`）點了跳到做它那一條（換到它的大類、那一列閃一下，`craftJump(id, from)`／`craftFocus(id)`），右下角多一顆「← 回到「X」」一層一層回去（`craftBack` 堆疊、`craftReturn()`；開合製作欄都清掉）。每一列帶 `data-id`（配方 id、`shipfix`、`godfix-n`）。
  - 不是配方做的，名字右上角標怎麼來：地圖上採得到的標綠的「採」，其他標褐的「灶」「窯」「釜」「釣」「獵」「得」；點了在連結旁邊跳出小窗（`#craft-pop`、`srcPop(n, a)`／`srcClose()`），寫怎麼得到。內容照資料表算（`sourcesOf(n)`）：字庫的 `yield`／`bonus`／`need`（照要不要工具分開寫、偶爾採到的寫約幾次一次）、灶的 `G.COOK`、窯的 `G.KILN`、釜甑的 `G.POT`、垂釣的 `G.FISH`、斃了掉的 `KILL_DROPS`（從 `kill()` 抽出來的表）；表裡算不出來的油脂、畢方羽、海水瓶、醉果、埴、五穀、魚、繭寫在 `GET_HOW`（中英日）。小窗擺在連結下面、放不下就上面（`srcPlace()`），捲清單時跟著連結走、連結捲出清單外才收；點別處、`Esc` 收起（`Esc` 先收小窗、不合上製作欄）。
- 生存之道的「製作」那段、`#keys` 按鍵列、具欄的提示、手柄說明與教程最後一步（中英日）跟著改。
- **測試**：手柄 L2／R2 單按與撥搖桿、L1／R1 長按、左搖桿互換；鍵盤 `/`；九格各留兩格；材料跳轉與「回到」；所有配方的材料都是連結、「採」與「灶」的小窗、`Esc` 只收小窗。原本「六格」「錦囊加到十四格」的幾項照九格改。

## v0.10.3 合進第一章的 v0.9.130（手柄換兵器、具欄九格、製作欄的材料連結；`docs/DAILY.md`〈一百五十三〉）

**v0.10.3**：`ch1` 的 v0.9.130 合進 `main`（照〈一百四十六〉，`main` 照自己的版號往上加）。帶進來的有四樣：
- 手柄的 L2／R2 換兵器與撥右搖桿逐把換、L1／R1 長按跳到另一類、左搖桿武器農具互換；
- 鍵盤 `/` 互換、截圖改 `\`；
- 具欄共用九格、各留兩格（`TOOL_KEEP`、`toolRoom()`）；
- 製作欄的材料連結與「怎麼得到」的小窗（`makerOf()`、`craftJump()`／`craftReturn()`、`sourcesOf()`、`srcPop()`／`srcPlace()`／`srcClose()`、`KILL_DROPS`、`GET_HOW`）。

紙背（第二章）的字庫條目帶 `back`，`sourcesOf()` 不列它們，所以小窗裡不會出現地下才有的東西。

## v0.10.4 第二章第一段：土伯守若木的根門、黑水、若華旁的螢、到第一條若木的根（使用者：「然後請繼續剛才沒有完成的任務」；設計照 `docs/DAILY.md`〈一百三十〉四之 3–5、〈一百三十一〉四的表，做法與待定的事在〈一百五十四〉）

全部寫在 `ch2/back.js`，本體只多一個通用的鉤子。
- **本體的鉤子**：`src/entities.js` 的 `canStand()` 多問一句 `world.shun(type, x, y, ch)`（紙背的 `BackWorld.shun()` 回答哪些生靈不進哪些格）。
- **沿用的接點**：v0.10.2 草稿留下的 `ents.ch2Act`／`ch2Tick`、`game.kill()` 先問 `ch2.kill()`、`game.hit()` 呼叫 `ch2.onHit()`、`render.js` 在夜色上面呼叫 `ch2.drawLit()`。`isHostile()` 認得土伯。
- **黑水**（字庫多「黑」，`name: '黑水'`、走得慢 0.6）：地縫第一格西南（`POOL`=[-4, 3]）一定有一窪，別處的洞裡照雜訊零星有（`POOL_T`=0.74，離地縫十二格外、不在地道與根下）。
- **土伯**（`DB['土伯']`：命 600、角頂 22；常數 `TUBO`）：
  - **守門**：每一處若木的根各一隻，守在根下的洞外、往地縫那一頭一格半（`BackWorld.tuboPost(gt)`）。人走到門口三十二格內才生（`tuboTick()`、`spawnTubo()`，太近的不生）。
  - **追光**：燈帽亮著、看得見人時十格內追（`lightR`）；摸黑只覺得到三格（`darkR`）；離門口十六格外不追、回門口（`leash`），回去之後面向來的人。
  - **撲咬**：照獸的預警與撲空那一套（`Entities.POUNCE_WARN['土伯']`=0.45）。
  - **血手印**：被土伯打中就抹上（`onHit()`、`p.ch2.blood`，第一次跳說明），之後四十格內都知道你在哪（`bloodR`），不看光、不回門口。站進黑水就洗掉（`tuboTick()`）。肩上畫一個發紅的「手」。
  - **九屈**：命每掉九分之一斷一節（`tuboSegs()`、`e.segs`），飄「斷一節」。
  - **直線狂奔**：跟人在同一條直線（橫、豎、斜）、三格以上、衝得到、中間沒有擋時（`chargeLine()`）才衝。
    - 衝之前蓄勢 0.85 息（`wind`），衝的那條線先發紅（`drawLit()`）。
    - 衝起來一格 0.07 息（`dash`），一路衝到頭：九節衝九格、剩一節衝四格（`tuboReach()`）。衝到人身上頂 30（`chargeDmg`）。
    - 撞上東西就愣 1.4 息（`stun`），再隔五到八息才衝下一次（`chargeCD`）。
    - 衝的過程在 `etick()`，不跟著步子走。
  - **不進的格**：黑水、若華底下（根的中心三格半內，`safe`），由 `BackWorld.shun()` 回答。
  - **斃了**（`kill()`）：膽氣 +40，那道門以後空著（`p.ch2.tubo[門]`）。不掉東西。
  - **不存檔**：跟地上的獸一樣，讀檔後照門口重生、命是滿的。
  - **畫法**（`drawTubo()`）：「伯」帶兩隻角，身後一條脊連著剩下的節（`e.trail`）；要撲、蓄勢時發紅，愣著時晃。
- **到若木的根**：走到根的中心三格內（`rootTick()`），跳「若木之根」，記 `p.ch2.roots[門]` 與第一次的 `p.ch2.root1`（第二章第一段的終點，網頁新連結只放到這裡時照它擋）。
- **若華旁的螢**：每處根十六隻，繞著若華飛、一明一滅（`FIREFLY`，`drawLit()`），只畫不算生靈。
- **黃獸**多一段話（第四段）：土伯是誰（〈招魂〉「土伯九約，其角觺觺」）、血手印與黑水在哪、牠不進黑水與若華底下。
- 生存之道「地維」那一條（中英日）補一句土伯與黑水；`G.BACK_INK` 加黑、土伯、手。
- **測試**：七項。
  - 門口有一隻、縫邊有黑水。
  - 追光：有燈追、摸黑不理、抹了血摸黑也追。
  - 黑水洗血；不進黑水與若華底下。
  - 衝：頂中、跨開一格衝到頭、隔著磚不衝。
  - 九屈與衝的距離；斃了不再生。
  - 到根與黃獸的新話。

## v0.9.131 審查報告九項的修正、手機自動轉成橫向（使用者：「請仔細閱讀並且找出原因，分析並加以解決」「手機版本自動默認橫版」；`docs/DAILY.md`〈一百五十五〉）

**v0.9.131（第一章這條線；合進 `main` 時是 v0.10.5）**。報告是照 v0.9.127 審的，九項在 v0.9.130 都還在，照順序：
1. **網址的 autostart 蓋掉存檔**：原本只要帶了這個參數（`q.get('autostart')`，連 `autostart=0` 也是非空字串）就 `Game.clearSave(slot)` 清掉上次玩的那格開新局，「繼續遊戲」跟著換掉；參數留在網址上，「返回首頁」（`location.reload()`）又開一次。現在只認 `1`（`AUTO`），只開在空格、「繼續遊戲」空著時才開，否則停在起始頁說一聲；冒煙測試要蓋掉時另帶 `over=1`（`AUTO_OVER`）。用過就用 `history.replaceState` 從網址拿掉 `autostart`、`over`。
2. **舊分頁渡海清掉新分頁的「繼續遊戲」**：分頁的存檔權（v0.9.35 的 `xieyi.tab.N`）抽成 `ownsSave()`，`save()` 與渡海都問它。渡海原本不問，直接 `Game.clearSave(0)`；現在別的分頁接手了就不渡、不清、說明原因。
3. **桌面版整包匯入漏局**：`inboxIn()` 讀整包時，沒有空格放的那幾份原本只記一句，檔案照樣標 `.done`，剩下的再也不讀。現在還有沒讀進來的（沒空格或寫不進去）就先不標，留在 import 資料夾，下回開遊戲接著讀。
   - 讀過的那幾份記在 `xieyi.disk.inbox`（`{檔名: [原本的格…]}`），也照原文比對，不會再放一次。
   - `bundlePlan()` 的 `place` 回 `-2`＝讀過，計數 `dup`；`-1`＝沒空格，計數 `left`。
4. **桌面存檔遇到磁碟錯誤**（`src/disk.js`）：
   - 寫檔失敗時本機已經寫進去、檔案沒有，下次開機被當成「別台電腦刪掉的」刪了。現在寫不進去的鍵記在 `xieyi.disk.pend`：下次開機照本機那份補寫成檔，兩邊不同時本機的優先。
   - 刪檔失敗原本吞掉，下次開機又讀回來。現在刪不掉的記在 `xieyi.disk.gone`（記刪之前的存檔時刻）：下次開機再刪一次、不讀回來；檔案比刪的那份新（別台電腦後來又存了）才照讀。
   - 這兩個記號照 `keep()` 的規矩都不寫成檔、不上雲。
5. **囊滿時拒絕製作**：`craft()` 原本在拿掉材料之前就問 `canAdd()`。現在放不下時再用 `fitsAfter(need, out, n)` 試：先拿掉材料再看，試完原樣放回（同 `stoveCook()` 的做法）。
6. **出生地與遊歷紀錄不合**：`wuhouTick()` 原本照 `G.regionAt()` 記五方，那對整張紙都回「最近的地域」，人在本島草原就記了雪原、川原。現在照 `G.isleOf()`（第三版起是「陸上而且是大陸」才回地域）。讀檔時把在本島、孤嶼記錯的清掉：判斷是 `at` 裡沒有地域名（中文或英文），大陸上記的都帶。
7. **鍵盤選「宗師」卻以「人間」開局**：起始頁的 Enter 掛在 `window`，焦點在按鈕上時也 `preventDefault()`，連按鈕本身的點擊都擋掉、照人間開局。現在焦點在按鈕、連結、選單、勾選框上時不攔，讓它自己處理。
8. **冒煙測試在鐵礦按鈕中斷**：那一項寫成 `(querySelector(…) || {}).textContent.indexOf(…)`，按鈕找不到時丟錯，整個主區塊中斷。改成找不到就記這一項沒過、往下走；同樣寫法只有這一處。
9. **手機直向遮擋**：直向窄螢幕（寬 560 以下）用 `zoom` 縮小魂環、五條、衣甲，狀態列不蓋左上的印，右上的鈕兩個一排，山海衣開關挪到右邊（規則前加 `html:not(.rot)`，轉成橫向時不套）。
- **手機自動轉成橫向**（使用者中途加的）：
  - 手機直拿（直向、寬 600 以下、觸控）時 `render.js` 給 `<html>` 加上 `rot`，整頁轉 90°（`html.rot body`）。
  - 樣式裡的 `vw`／`vh` 全換成 `--vw`／`--vh` 變數，轉向時對調。
  - `Renderer.resize()` 照 `XIEYI_ROT.size()` 取寬高。畫布上的點擊（`unTilt()`）、觀星拖曳、大地圖拖曳照 `XIEYI_ROT.toView()` 轉回畫面座標，手柄的上下左右照 `XIEYI_ROT.dir()`。
  - 網址帶 `norot=1` 不轉。
- **矮的橫向螢幕**（高 500 以下，或轉成橫向時）另一套緊湊版面：
  - 按鍵列收起，衣甲下的數值收起。
  - 印、五條、魂環、衣甲、底下的囊與提示縮小，山海衣開關挪到右邊，起始頁的面板縮到八成。
  - 媒體查詢照的是直著的螢幕、不會跟著轉，所以同一組規則再寫一份給 `html.rot`。
- 生存之道「操作」最後一條補一句手機自動轉成橫向（中英日）。
- **測試**：冒煙測試的自動開局都帶 `over=1`；新加十二項（上面九項各有，另加轉向、橫向版面、直向版面）。v0.9.21 見聞錄那一項原本在本島上等著記地域，改成站到大陸上。

## v0.10.5 合進第一章的 v0.9.131（審查報告九項的修正、手機自動轉成橫向；`docs/DAILY.md`〈一百五十五〉）

**v0.10.5**：`ch1` 的 v0.9.131 合進 `main`（照〈一百四十六〉，`main` 照自己的版號往上加）。帶進來的全部照 v0.9.131 那一節：
- 自動開局不蓋存檔（`AUTO`／`AUTO_OVER`）；
- 分頁存檔權 `ownsSave()`（存檔、渡海都問）；
- 桌面整包匯入接著讀（`xieyi.disk.inbox`）；`disk.js` 的寫檔、刪檔失敗（`xieyi.disk.pend`／`xieyi.disk.gone`）；
- 製作的 `fitsAfter()`；五方照 `isleOf()` 記；起始頁 Enter 讓按鈕自己處理；冒煙測試鐵礦那一項不再丟錯；
- 手機直拿自動轉成橫向（`html.rot`、`--vw`／`--vh`、`XIEYI_ROT`）與矮橫向螢幕的緊湊版面。

紙背（第二章）的畫面也是同一張畫布，轉向後照樣畫。`ch2/` 的過場（`ch2/descent.js`）畫在自己的畫布上，原本尺寸照 `innerWidth`／`innerHeight` 取、畫布寬高寫 `100vw`／`100vh`；這一版改照 `XIEYI_ROT.size()` 與 `--vw`／`--vh`，轉向時跟著對調。

另修一項會隨機失敗的冒煙測試（合併後跑出來的，跟這次的改動無關）：「沒光時霧往好幾個方向飄」那一項讓霧連挪四十步、要至少三個方向，挪的方向靠 `U.trueRand()`（真隨機），偶爾只走兩個方向就沒過。這一段改成暫時換上固定種子的亂數，條件照舊；照測試的布置換十種霧的形狀試過，都走了三到四個方向。`ch1` 的同一項還沒改，下次修第一章時一起帶過去。

## v0.9.132 手機版：視角抬高、周圍的介面縮小、觸控搖桿與按鈕（使用者：「手機版視角稍微抬高，周圍按鍵大小縮小10%」「再高一些，大概總方向能看到18個字」「設置裡請增加一個選項……左邊紅色位置走位虛擬旋鈕，右邊藍色位置放置幾個操作按鈕」「手機版介面裡右上邊這一圈按鈕再縮小12%」；`docs/DAILY.md`〈一百五十六〉）

**v0.9.132（第一章這條線；合進 `main` 時是 v0.10.6）**：
- **視角抬高**（`src/render.js`）：矮的畫面（高 500 以下：手機橫拿，或直拿轉成橫向）格子照畫面高度算，縱向至少看到 18 格（`TILE`、`COMPACT_ROWS`=18、`TILE_MIN`=16、`COMPACT_H`；390 點高一格 21 點，原本 40 點只看得到九格多）；人往上挪畫面高的 8%（`LIFT_K`、`Renderer.lift`），落在底下囊格以上那塊空地的中間。畫面中心改由 `Renderer.cy0()` 給，畫面與畫布上的點擊換算（`game.js`）都照它；格子大小變了就清掉光照形狀的快取。
- **周圍的介面縮小一成**（`style.css` 矮橫向那組與 `html.rot` 那份）：印 .62 → .56、五條 .56 → .5、魂環 .46 → .41、衣甲 .56 → .5、底下的囊 .64 → .58、提示框 .78 → .7，狀態列、膽氣、右上的鈕、山海衣開關的字小一號，五條、衣甲、山海衣開關的位置跟著往上收。
- **右上這一圈再縮 12%**：魂環 .41 → .36，上面那排珠、膽氣、四顆鈕、山海衣開關各再乘 .88（`zoom`），山海衣開關跟著往上收。
- **觸控搖桿與按鈕**（新檔 `src/touch.js`，`window.TOUCH`；頁面片段 `#touchpad`／`#tp-stick`／`#tp-knob`／`#tp-btns`，樣式在 `style.css` 最後）：
  - 左下搖桿推八個方向，等於按著 WASD（行船時 1–4，照 `pad.js` 的對應）；右下四顆鈕取（E）、放（F）、吃（V）、造（C），按住就是按住。送的是跟鍵盤一樣的按鍵事件，遊戲清掉的按鍵每 0.15 息（`RESEND`）再按回去。
  - 暫停面板多一行「觸控」（`#pause-touch`），記在 `xieyi.touchpad`（也帶進整包匯出 `BUNDLE_PREFS`）；沒選過時觸控的裝置預設開、電腦預設關（`TOUCH.pref()`）。
  - 遊戲停著、觀星、死了、在起始頁時收起來；直拿轉成橫向時方向照 `XIEYI_ROT.toView()`。
  - 生存之道「操作」最後一條補一句（中英日）。
- **測試**：矮畫面格子 21（縱向 18 格以上）、中心往上挪 8%，一般畫面照舊 40、正中；觸控三項（手機預設開、推搖桿往右真的往右走、取鍵按住送 E；直拿轉橫時方向照畫面；暫停時收起、「觸控」關掉後不再出來、電腦預設關）。另把「沒光時霧往好幾個方向飄」那一項改成固定種子（`main` 的 v0.10.5 先修了，這裡帶過來）。

## v0.10.6 合進第一章的 v0.9.132（手機版：視角抬高、周圍的介面縮小、觸控搖桿與按鈕；`docs/DAILY.md`〈一百五十六〉）

**v0.10.6**：`ch1` 的 v0.9.132 合進 `main`（照〈一百四十六〉，`main` 照自己的版號往上加）。帶進來的全部照 v0.9.132 那一節：矮畫面縱向至少 18 格、人往上挪 8%（`Renderer.cy0()`）；矮橫向版面縮小、右上那一圈再縮 12%；觸控搖桿與按鈕（`src/touch.js`、暫停面板「觸控」）。第二章的過場（`ch2/descent.js` 的 `crackScreen()`）也照 `cy0()` 找地縫在畫面上的位置。

## v0.10.7 收第一段：捉螢做螢囊、若華摘放、后土初見、逍遙的土伯只守門（使用者定：段落照四維、先收第一段、逍遙土伯不追只守門；`docs/DAILY.md`〈一百五十八〉〈一百五十九〉）

**v0.10.7**：網頁新連結的第二章停在一個有交代的地方——走到第一條若木的根下，后土開口，把四維交到玩家手上。

- **逍遙的土伯只守門**（使用者定）：`ch2/back.js` 的 `calm()`（`g.diff.key === 'story'`）。逍遙時 `act()` 不追光、不衝；人站在身旁、而且先打了牠（`e.provoked > 0`）才就近還手；`onHit()` 不抹血手印。
- **捉螢、螢囊**：
  - 若華三格半內按 `=`：`pressCatch()` 先問 `ch2.catchAt(t, e)`。
  - 一塊麻布盛八隻，成一個「螢囊」（〈晉書·車胤傳〉「練囊盛數十螢火以照書」）。每處根下十六隻，一日長回四隻：`FLY` = { take 8, regrow 4, catchR 3.5 }，`flies(gt)`，存在 `p.ch2.fly`。
  - 若華旁畫的螢照剩下的隻數畫。
  - 螢囊是 `G.ITEMS['螢囊']`（`ch2: true`）：拿在手上照兩格半，`lightCol` 淡綠（`game.lightCol()`，`render.js` 的人身上的光照它）。
  - 手上有光時燈帽先熄著，所以省蠟燭。原本「先熄著」只是不燒蠟燭，升級過的燈帽（七格多）照樣亮著，拿著螢囊就等於白拿光；這版改成真的熄掉：`updateStats()` 記 `p.hatIdle`（暗處、三格內有別的光或手上有光；v0.10.8 自查改成只在紙背、手上有光時），`hatLight()` 在升級過的燈帽遇到 `hatIdle` 時回 0。第一章的燈帽（兩格）照舊。
  - 拿著三日（`life` 1440 息）螢就散了：核心的燒完那一段多認 `spent`（剩下的東西，這裡是麻布）與 `outMsg`。
- **若華摘放**：
  - E 摘：`ch2.gather()` → `pickHua()`。根梢的記在 `p.ch2.hua`，`HUA_REGROW` 三日後 `huaTick()` 在原處再開。
  - F 放回紙背當不用添油的燈：`pressPlace()` 先問 `ch2.place(st, t)`，放下的記在 `p.ch2.huaPut`，摘回來還原底下的字。
  - 地上放不得：離了紙背不亮；沒裝第二章時，也免得地上留著不認得的字。
  - `DB['華']` 加 `name: '若華'`、`yield`。
- **后土初見**（〈一百三十一〉三「綱舉目張」1：冷）：
  - 第一次走到若木的根下，記 `p.ch2.houtu = { gate, due }`。兩息半後 `houtuTick()` 讓他在根下現身，開口一次 `talkHoutu(true)`：
    - 你打死了他父親；
    - 地維絕了，照〈天文訓〉的四維（東北報德、西南背陽、東南常羊、西北蹏通）；
    - 紙背在塌；
    - 西北那一條就是你下來的；
    - 另外三條在三個角上、有土伯守著；
    - 「我不求你」。
  - 之後跳「四維」說明。
  - `DB['后土']`（命 99999，不動，人來了背過身去，`act()`）。之後按 E 只說一兩句冷話，輪著換；畫法是土色的「后」字（`drawEnt`）。
  - 台詞是我擬的，等使用者改。
- **沒裝第二章時，第二章的東西先收著**：`game.js` 讀檔濾掉不認得的東西以前，`!this.ch2` 時把它們收進 `p.ch2.keep`；`ch2.load()` 有第二章時還回囊裡。
- **測試**：冒煙測試加五項（v0.10.7 開頭）：
  - 逍遙土伯；
  - 捉螢；
  - 螢囊；
  - 若華；
  - 后土初見。
- **沒做、留到之後**：
  - 魔物誌第二章那一組：「魔物誌集齊」的成就只算第一章的十二張，第二章的成就要另成一組、跟 DLC 一起定（〈一百四十五〉）。
  - 紙背自己的背景聲：現在借洞窟的聲音；新的聲音照往例先做試聽頁給使用者聽。

## v0.10.8 打底：網頁版擋在第一段、第二章另放一塊、Steam DLC 擁有權的橋、有／沒有第二章兩種測試（`docs/DAILY.md`〈一百六十〉）

**v0.10.8**：照〈一百五十八〉四第 2 步、〈一百五十九〉三。

- **第二章放到哪裡**：`Game.ch2Mode()` 回 `full`（整章）、`first`（只到第一段）或 `none`（不給）。
  - 試玩版、沒載到 `ch2/` 的：`none`。
  - 桌面版：殼給得出第二章的檔，而且 Steam 沒說「沒買」，就是 `full`。Steam 沒開也給，不加 DRM。
  - 網頁版：照 `src/server.js` 的 `ch2`；沒寫的話，正式服 `first`、別的 `full`。
  - 測試服另認網址的 `?ch2=full|first|none`，正式服不認。
  - `new Game()` 時記在 `game.ch2Mode`；`none` 就不接上 `ch2/`（`this.ch2` 是 null），跟沒有第二章一樣。
- **網頁版只到第一段**（`first`，〈一百四十七〉）：
  - 以地縫為圓心畫一個圈，半徑是到最近那棵若木（第一條根）的距離再多 `FIRST_PAD` 十四格。圈外走不過去：`game.pass()` 先問 `ch2.fence(x, y)`，`fenceR()`／`fenceD()`／`outside()`。
  - 碰到圈的時候說一句：網頁版的第二章到第一條若木的根為止，完整的第二章在 Steam 版（`FENCE_SAY` 八息說一次）。
  - 人走近時，圈的邊上點一排淡墨點（`drawLit`）。
  - 已經在圈外的（例如測試服玩過去的存檔），往回走的步子不擋，免得困住。
- **地縫的說法**：沒有第二章時照舊說「這一份沒有第二章」。桌面版（有殼）改說「第二章是另外的 DLC，這裡還沒有裝」。
- **第二章另放一塊**（Steam 上是 DLC 的 depot）：
  - `scripts/build-single.py` 平常那一次，另外寫 `dist/xieyi-base.html`（本體：`ch2/` 的腳本換成一小段載入 `CH2_LOADER`）與 `dist/ch2/ch2.js`（`ch2/` 的腳本照順序接成一份）。
  - 網頁版照舊發佈整份的 `dist/xieyi.html`。試玩版不帶第二章。
- **桌面版**：
  - `desktop/copy-game.mjs` 正式版（與測試服的桌面版）拿本體當 `app/index.html`，把第二章抄成 `app/ch2/ch2.js`；試玩版先清掉它。
  - `desktop/pack.mjs` 用 `extraResource` 把它放在 asar 外的 `resources/ch2/ch2.js`，asar 裡不收。
  - `desktop/main.js`：
    - `dlc:code` 讀那個檔（開發時是 `desktop/app/ch2/ch2.js`）。
    - `steam:dlc` 問 steamworks.js 的 `apps.isDlcInstalled(DLC 的 App ID)`。App ID 依序取 `XIEYI_CH2_DLC`、`ch2_dlc_appid.txt`、`CH2_DLC_APPID`；`CH2_DLC_APPID` 現在是 0，在 Steamworks 開好 DLC 後填。
    - Steam 沒開、沒有 App ID 都回 null。
  - `desktop/preload.js` 開 `XIEYI_DLC.code()`／`owned()`。
  - 頁面讀到一半，就照 `code('ch2')` 用 DOM 插一個 `script` 把第二章同步載進去；沒有就照舊只有地上，不報錯。
- **測試**：
  - `scripts/smoke.mjs` 加兩項：測試服預設整章，`first` 的圈擋得住、往回不擋；`?ch2=first`／`?ch2=none`。
  - 新的 `scripts/smoke-noch2.mjs`（打包之後跑）查本體不帶第二章的那一份，共六項：
    1. 只有本體也照玩，地縫說沒有第二章；
    2. 存檔裡第二章的東西先收著；
    3. 殼給得出第二章、Steam 沒開時整章都在；
    4. 第二章回來了，收著的東西也還回來；
    5. Steam 說沒買時不接上，地縫說是 DLC；
    6. 櫃裡的也收、櫃照樣打得開（自查加的）。
  - 桌面冒煙測試加一項：正式版與開發版的第二章是另一個檔、載得進來；試玩版沒有第二章。
  - 本機打包過 Linux 版：`resources/ch2/ch2.js` 在、asar 裡沒有。把那個資料夾拿掉（等於沒裝 DLC），遊戲照開、沒有報錯。
- **自查修的（v0.10.7 的程式，使用者要「同時自查一下 bug」，另請一位審查員只讀程式找錯）**：
  1. **（高）回到地上，升級過的燈帽在燈旁也熄掉**：這時 `hasLight()` 是假，虎豹不怕人、魄也逼不退。`p.hatIdle` 改成只在紙背、而且手上有光（`heldLight() > 0`）時才算，地上照舊。
  2. **后土兩格內的 E 全被攔成說話**，摘不到若華、開不了櫃：改成面向他，或在他身旁而且面前沒有可取的東西時，才跟他說話。
  3. **v0.10.4–v0.10.6 已經到過根下的存檔，后土永遠不出現**：`rootTick()` 遇到到過根下、還沒有 `p.ch2.houtu` 的，下次走到根下就補排。
  4. **根梢的若華摘了、放回自己的若華再摘，就永遠不開了**：`pickHua()` 遇到根梢那幾格，不管是不是自己放的，都記再開的日子。
  5. **沒有第二章時，只收了囊裡的東西**：帶在身上的櫃裡的被丟掉；地上櫃、囊裡的沒收，開櫃時讀到不認得的東西出錯、打不開。現在連櫃的 `store`、`world.chests`、`world.bags` 裡的都收進 `p.ch2.keep`，裝回第二章時還回囊裡。
  6. **囊滿、螢囊一疊兩個以上時，燒完的麻布沒了**：`addItem()` 放不下的改用 `dropSack()` 擱在腳邊。
  7. **到根下兩息半內先按 E，后土的開場白演兩次**：第一次說話就記 `met`、刪掉 `due`。
  8. **第二章的載入**：原本用 `document.write`，第二章的程式裡若有 `<!--<script` 之類，後面整頁會被吞掉。改成用 DOM 插一個 `script`（插進去就同步執行，不經 HTML 解析）。
  - 冒煙測試加一項，查上面一到四、六、七；`smoke-noch2.mjs` 加一項，查櫃裡的收存與開櫃。
- **合併後補修**：Actions 在 Windows 上打包時，`build-single.py` 印出的那一行有中文頓號「、」，Windows 主控台的編碼印不出來，整支腳本中止（Linux 那一份照過）。改成英文逗號；在本機用 `PYTHONIOENCODING=cp1252` 重現過、修好後通過。
- **其他**：`.github/workflows/desktop.yml` 的觸發路徑加 `ch2/**`；`docs/STEAM-RELEASE.md` 加 5.3b，寫第二章兩個 Depot 怎麼設、拿到 DLC App ID 當天要做的事。

## v0.10.9 四維的第一個角：東北報德之維、根路、玄狐（使用者定：根路、東北報德先做、玄狐；`docs/DAILY.md`〈一百六十一〉）

**v0.10.9**：四維的樣板，照〈一百五十八〉三甲、〈一百五十九〉。

- **四維的位置**：紙背四角往裡一成弱（`KNOT_IN` 0.92），這一版只開東北報德。
  - `KNOTS` 是 `[{ id: 'NE', name: '報德', … }]`；`knotsOf()` 算位置、接最近的一棵若木。
  - 每個結一洞（`KNOT_R` 六格）。正中是斷了的維 `維`；繫上了成 `結`（亮三格，淡金）。
  - `tunnels()` 多一條地道，從結通到那棵若木。
  - `BackWorld.knots`／`knotAt()`／`knotPost()`。
  - 天柱下的地縫本來就在紙的西北（不周山約在 −830, −820），正是「西北為蹏通之維」。
- **根路**（使用者定）：若木的根彼此相通。
  - 在根下面向「根」按 E，就是 `ch2.openRoots()`；`game.js` 的 `openTele()` 在紙背時先問它。
  - 用第一章傳送那一面（`#tele`）列出地上點亮過的若木（建木、扶桑也算）。離還沒繫的結最近的那一棵排最前、標「離東北的報德之維最近」。
  - `rootTo()` 到那棵的根下洞裡（土伯進不來）。跟地上傳送一樣：符紙一張、力十、飽八，照 `gateBlock()` 擋魔王戰、試煉、水裡、船上。
  - 網頁版（`first`）根路不通，說一句在 Steam 版。
- **守結的土伯**：每個結也有一隻（`tuboTick()` 多算結，記在 `p.ch2.tubo['k:NE']`），站在洞外往地道那頭一格半；斃了不再生，繫上了也不再生。
- **玄狐**（〈海內經〉「有玄狐蓬尾」；`DB['玄狐']` 命 140、咬 6）：
  - 報德之維三百二十格內最多三隻（`FOX`，`foxTick()`）。
  - 你有光、十八格內：牠學燈，`drawLit` 畫成一盞暖黃的燈，一明一暗。走近六格就往後退、一路引著。
  - 冷卻好了、七格內：撲過來，尾巴一掃，燈剩三成五、八息（`p.ch2.dimT`、`lightK()`；`game.js` 的 `lightRadius()` 乘它）。掃完跑十息。
  - 打了牠，在身旁才回咬。
  - 走近了畫成「狐」帶一條蓬尾。斃之膽氣 +5。
- **繫維**：
  - 面向「維」按 E，就是 `tieKnot()`。
  - 守結的土伯十二格內繫不了，逍遙不擋。
  - 要麻六束（搓成繩，`KNOT_HEMP`）、力十。
  - 繫上了：記 `p.ch2.knots.NE`，膽氣 +30，跳「報德之維」。
  - 每繫一條，若華的光多半格（`applyKnots()`，讀檔時也套）。照〈一百三十一〉三，地下亮一點。
- **后土轉暖**（〈一百三十一〉三 2「綁定」）：繫了一條以後，下一次跟他說話是新的三句（轉過半個身子、「報德」兩個字是你替他說的、還有兩條，西北那條先不急），之後照舊冷話。台詞是我擬的，等使用者改。
- 后土開場後的「四維」說明，加一句根路怎麼走。
- **測試**：冒煙測試加五項：
  - 結的位置與通到若木的地道（沿線找得到路）；
  - 根路；
  - 守結的土伯；
  - 玄狐（學燈、退、撲、燈暗、跑、打了才咬）；
  - 繫維（土伯在不給繫、要麻、繫上成結、若華亮半格、后土轉暖）。

## v0.10.10 西南背陽之維：玄豹、背陽；后土每條各一套話（使用者：「測完發佈後繼續做西南背陽」；`docs/DAILY.md`〈一百六十二〉）

**v0.10.10**：照 v0.10.9 的樣板做第二個角。

- **西南背陽之維**：`KNOTS` 加 `SW`（紙背西南角往裡一成弱）。每個結多帶兩欄：
  - `beast`：那一帶的生靈。東北是玄狐，西南是玄豹。
  - `quote`：繫上時引的〈天文訓〉那一句。西南是「西南為背陽之維」。

  結的洞、通到最近若木的地道、守結的土伯、根路上的標記，全照東北那一套。
- **背陽**：西南背陽之維三百二十格內，燈只照得到七成五（`SHADE_K`）。`shadeTick()` 記 `shadeK`，`lightK()` 乘它（跟玄狐掃暗的那一下相乘）。第一次走進去跳「背陽」。
- **玄豹**（`DB['玄豹']`，命 220、咬 18；`PARD`；`pardAct()`）：
  - 出處：〈海內經〉「幽都之山，黑水出焉。其上有玄鳥、玄蛇、玄豹、玄虎、玄孤蓬尾」。
  - 那一帶最多兩隻（`foxTick()` 改成照每個結的 `beast` 生）。
  - 在你的光圈外一格半繞：進了光圈就退，遠了就跟。
  - 冷卻好了、光圈外三格內看得見你：蓄勢半息多（`windT`），暗處亮兩點紅眼（`drawLit`）。接著撲（`leap`），一步〇點〇七息，到身旁咬一口。咬完退兩息半，六到十息後再撲。
  - 擺在地上的光（若華、燈、結）三格內，牠往離光遠的那邊走（`lightSpot()`）。
  - 逍遙不惹不撲。
  - 光外只畫幾點一閃一閃的斑，光裡才畫成「豹」，蓄勢時發紅。斃之膽氣 +15。
- **后土每條各一套話**：
  - 繫了哪一條就說哪一套。`h.heard` 記聽過的；v0.10.9 的存檔記成聽過東北那一套。
  - 東北那一套照舊；西南是新的三句：轉過身來；父親撞斷天柱那天他在西南，紙背是從那裡塌起的；東南本來就虧一角。台詞是我擬的，等使用者改。
  - 「還有幾條」照實際剩下的列（`KNOT_ALL`），不再寫死「還有兩條」。
- **引文更正**：v0.10.9 的玄狐說明寫〈海內經〉「有玄狐蓬尾」。照維基文庫的原文，那一句是「其上有玄鳥、玄蛇、玄豹、玄虎、玄孤蓬尾」。改照原文引，註明「孤」讀作狐。
- **測試**：冒煙測試加三項：
  - 西南的結、地道與背陽；
  - 玄豹（繞光圈、蓄勢紅眼、撲咬、退、避開擺的光、逍遙不撲）；
  - 繫西南與后土的話（引文、「還有幾條」照實）。

## v0.10.11 東南常羊之維：地不滿東南（黑水淹著）、玄蛇、繫不滿（使用者：「測完發佈後繼續做東南常羊」；`docs/DAILY.md`〈一百六十三〉）

**v0.10.11**：四維的第三個角，照前兩角的樣板，再加上「東南何虧」。

- **東南常羊之維**：`KNOTS` 加 `SE`（紙背東南角往裡一成弱），帶三個新欄：
  - `beast`：玄蛇；
  - `hemp`：九束，繩要長一截；
  - `slack`：繫不滿。
- **地不滿東南**（〈天文訓〉「天傾西北，故日月星辰移焉；地不滿東南，故水潦塵埃歸焉」）：
  - 常羊之維三百二十格內，洞裡的地多半淹著黑水，越近越淹（`backTile` 照 `fbm` 加上離結的遠近，門檻 `SNAKE.flood`）。
  - 結那一洞整個是黑水。黑水走得慢，也洗得掉土伯的血手印；若木根下的洞不淹。
  - 結旁邊幾乎都是黑水，土伯不進黑水，所以這一角的土伯多半站不住。
- **玄蛇**（`DB['玄蛇']` 命 180；`SNAKE`；`snakeAct()`／`coilTick()`）：
  - 出處：〈海內經〉幽都之山「其上有玄鳥、玄蛇……」。
  - 只待在黑水、淖、泥裡（`shun()` 的 `WETS`），那一帶最多三條。
  - 平常沉著，燈照得到的水面只畫一圈圈水紋。
  - 人到牠兩格內，牠就冒出來纏住：走不動（`fence()` 擋路），一息掉三點命，兩息半鬆開，八到十二息再纏。
  - 打牠一下也鬆開。
  - 纏著的狀態在 `this.coil`，不進存檔（讀回來就鬆開了）。
  - 逍遙不惹不纏。斃之膽氣 +12。
- **繫不滿**：
  - 要麻九束；繫上了成結，可是是鬆的。
  - 引〈天問〉「八柱何當，東南何虧？」與〈天文訓〉「東南為常羊之維」。
  - 記在 `p.ch2.slack.SE`，留給結局（〈一百三十一〉三的「透」與「斷」）。
- **后土東南那一套**：他不意外，說東南本來就虧一角，父親撞斷天柱那天水都往那裡流。
  - 三條都繫上了，不論最後繫的是哪一條，都多一句「剩下西北那一條，在天柱下……等你準備好了」。
  - 東北那一套在三條都繫上時，不再說「先不急」。
- **自查改的**：
  - 第一版拿 `e.id` 認是哪一條蛇在纏，可是生靈沒有 `id`，兩邊都是 undefined，一開始就當成纏著；改成記那條蛇本身。
  - 又有一行在中間插了 `//` 註解，把後面的程式吃掉了；改成註解放行尾，並掃過第二章這份檔，沒有別處。
- **測試**：冒煙測試加三項：
  - 東南的結、淹水與地道；
  - 玄蛇（只待水裡、纏住走不動又掉命、時間到或打牠就鬆開、逍遙不纏）；
  - 繫東南（麻九、繫不滿、后土的話、三條都繫上了指向西北）。

## v0.10.12 噎鳴、交情、長明株（使用者：「好，繼續做 v0.10.12」；`docs/DAILY.md`〈一百六十四〉八、〈一百六十五〉）

**v0.10.12**：反轉前的準備，照〈一百六十四〉六的第一步。全部在 `ch2/back.js`，本體只多一個「打不得」的接口。

- **噎鳴**（`DB['噎鳴']`；出處〈海內經〉「共工生后土，后土生噎鳴，噎鳴生歲十有二」，郭璞注「生十二子，皆以歲名名之」）：
  - 后土開過口（`houtu.told`）以後，蹲在后土身旁（`houtuTick()` 照 `houtuSpot()` 找第二個空位）。
  - 不走；人來了就抬頭看著（`act()`）。畫成淡青的「鳴」字，身旁一圈十二點，亮的那一點照地上的時辰走（`drawEnt()`）。
  - 面向他、或在他身旁面前沒有可取的東西按 E 跟他說話（`gather()`：后土、噎鳴都在身旁時，先跟面朝著的那一個說）。
- **地下的鐘**（`talkYeming()`）：
  - 每次都說今天第幾日、`CAL.longLabel()`（月、節氣、候）、地上這會兒是什麼時辰、太陽在不在。
  - 一天頭一回另說這一候地上是什麼樣子（`CAL.houName()`），他只會數、沒見過。
  - 第一次見面說他是誰（引〈海內經〉與郭璞注），也說長明株的來歷。說完跳一張「噎鳴」的提示（`yemTip`），講交情怎麼來。
- **託事**（`JOBS`／`JOB_TRUST`、`jobDone()`／`jobText()`、`p.ch2.yeming.job`），一件一件來，辦好了下一回說話時交差：
  1. 捉一囊螢給他看（不收，+2）；
  2. 給他一朵若華（收，+2）；
  3. 帶一朵地上的花下來（收，+2）；
  4. 替他到長明株底下看一次白天，回來說給他聽（+3）。
     - 地上白天時站到長成的株下兩格半內就算看過（`treeTick()` 記 `yeming.saw`）；入夜株頂是暗的，一天提醒一次。
- **交情**（`TRUST`、`p.ch2.trust`、`trust()`／`addTrust()`／`talkDay()`、`p.ch2.tday`）：
  - 跟后土、噎鳴說話各一天頭一回 +1，每繫一條維 +3，託事照上面。
  - 加的時候人頭上飄「交情 +n」。
  - 噎鳴照交情說后土怎麼看你（`TRUST.tier` 五、十二、二十三級；二十以上：「要是哪天紙又要翻，他想先問問你」）。
  - 「透」要二十（`TRUST.need`，v0.10.14 才用）；剪繩扣交情在 v0.10.13。
  - 舊存檔讀進來時，照繫過的維與見過后土補上（`load()`）。
- **長明株**（`TILES['株']`、`TREE`；〈九〉使用者的構想、〈一百六十四〉四）：
  - 拿若華按 F 放在繫好的結五格內（西北是地縫五格內，地維繫在縫邊），就是種一株（`place()`、`treeSpot()`、`p.ch2.trees[角]`）。
  - 一角一株；還斷著的維旁種了長不上去。
  - 東南的結旁都是黑水，若華浮在黑水上也種得下。
  - 三日長成「株」（`treeTick()`）。長成以前摘了就得重種（`pickHua()`）。
  - 光照地上的天光（`sun()`／`applyTrees()`）：地上白天照七格、天光色；入夜兩格半、月色。
  - 畫面上，長成的株有一道淡淡的天光從上頭漏下來，地上白天濃、入夜淡，光裡有塵；還在長的有一根細莖往上伸（`drawLit()`）。
  - 面向株按 E 說地上這會兒是白天還是夜裡（`lookTree()`）。
  - `treeCount()` 給 v0.10.14 的「透」用（四角都要有）。
- **后土**：
  - 一天頭一回說話 +1 交情。
  - 每長成一株，多說一句（`houtu.trees`；第一株「地上的光，原來還透得下來」，四株「紙背從來沒有這麼亮過」）。
- **打不得**（`spare()`，`game.js` 的 `attack()` 先問）：后土、噎鳴、黃獸打不得。
- **介面（使用者問「遊戲 UI 是否有表現不明確的地方」，盤點見 `docs/DAILY.md`〈一百六十六〉的第 1、2 點）**：
  - 面向后土、噎鳴、黃獸時，提示列原本照一般的獸寫「「噎鳴」（99999）· E 攻擊（石刀）」。改成問 `ch2.facing()`，寫他是誰、「E 說話」；噎鳴託的事辦得成了就寫「託的事辦好了」（`jobReady()`，不收東西；`jobDone()` 交差時才收）。
  - 紙背的狀態列原本寫「午時 月（第 0 夜）」：紙背永遠算夜，中午也寫月，第一天的夜數成了 0。改成只寫「（地上白天）」或「（地上夜裡）」（`game.js` 的 `skyBit()`；地上的天光拆成 `surfaceLight()`，`daylight()` 照舊在紙背回 0）。
- **測試**：冒煙測試加四項：
  - 噎鳴（在后土身旁、開場、日子與節氣、一天頭一回才加交情、前三件託事）；
  - 長明株（地縫旁種、斷維旁不長、三日長成、晝夜亮暗、東南浮在黑水上、沒長成就摘了）；
  - 第四件託事與交情（夜裡看不到、白天看到、交差、后土的那一句、繫維 +3、噎鳴說后土的話）；
  - 打不得、提示列與紙背的狀態列、舊存檔補交情。
## v0.9.133 介面不明確的地方：時令的晝長、說明裡的版號、手機上互相壓到、材料的寫法、數值框的說法（第一章 `ch1`；使用者問「遊戲UI是否有表現不明確的地方」，第 3、4 點「要；按照你的建議走」，其餘照建議的順序；`docs/DAILY.md`〈一百六十六〉第 3、4、10、11、6、5 點）

- **見聞錄的「時令」**：
  - 原本寫死「北緯三十二度：夏至最長約 14:06，冬至最短約 9:54」。v0.9.125 曆法換成北緯 25.034 度（台北 101）時沒跟著改，遊戲實際算出來是 13:33、10:27。
  - 改成照曆法算：`renderJournal()` 第一次用時算一年裡 `CAL.dayFrac()` 的最大、最小值與 `Math.round(CAL.LAT)`，記在 `game.yearSpan`。中英日三份一起改。
- **說明裡的版號**：
  - `src/glyphs.js` 的字庫、物品、配方、窯、地標說明（玩家在字典、製作欄、悟字看得到的）共 106 處帶「（v0.x）」「v0.x 起」，全拿掉。製作欄是 75 條裡的 19 條。
  - 只改字串、不碰註解：用 TypeScript 的語法樹找字串的位置再換。
  - 幾處寫給開發者看的附註一併刪掉，例如：
    - 鑿齒的「v0.8.6 使用者調成命六百五」；
    - 封豨的「v0.8.10 從三千降下來」；
    - 青冥落羽的「v0.8.25 叫彤弓素矰，v0.8.31 使用者改名」；
    - 陶釜、陶甑的「原本三十次」；
    - 神兵的「原本一息半」；
    - 龍的「規則留著，給以後神獸護駕用」（英文、日文的那一句也刪）。
  - `src/ja-data.js` 一處（網的「v0.5.1 より前の旧式」）。
  - `game.js` 裡說到存檔版本分界的（龍虎榜開張 v0.9.103、舊版的紙 v0.9.91）照舊留著：那是告訴玩家哪些存檔受影響。
- **手機橫向互相壓到（第 10 點；`style.css` 高 500 以下與 `html.rot` 兩份）**：
  - 衣甲六格排成一列，放在五條正下面（`#worn` 改橫排、`#wornwrap` 上移）。原本兩列，壓在搖桿上。
  - 右下四顆鈕排成二乘二，往下挪：取（大）在右下，放在左下，吃在右上，造在左上。原本「吃」壓到右上的吐槽，「吃」「造」壓到山海衣的開關。
  - 山海衣的開關在手機上收進暫停面板（`#pause-totem-row`、`#pause-totem`，文字共用 `totemText()`）。
  - 高 330 以下（iPhone SE 這種），搖桿與鈕再縮一點（直拿轉橫的照寬 330 以下）。
- **空格看不清（第 11 點）**：手機上具欄、囊的空格底色加深。
- **製作欄的材料（第 6 點）**：原本「木 12/3」看起來像分數或日期。改成先寫要幾個、再寫囊裡有幾個：「木 3（有12）」（`needHave()`）。「有幾個」字小一點、淡一點，不夠時照舊紅。
- **左下數值框的說法（第 5 點）**：
  - 「傷害獲取／移動速度／傷害輸出／現今蟲獸傷害輸出」改成「受傷／走路／出手／打獸（山海衣）」。
  - 每一列加滑鼠指著的說明。英文、日文的第四列也標上山海衣。
- **測試**：
  - 冒煙測試加一項，查時令的兩個數照曆法、資料表裡沒有帶版號的中文說明；
  - 數值框與材料格式的舊測試照新寫法改；
  - 手機橫向加一項：iPhone 13、Pixel 7、iPhone SE 三種橫拿，量衣甲、搖桿、四顆鈕、右上、底下的囊互不相壓，山海衣的開關在暫停面板。
- **合進 `main`** 是 v0.10.13（見那一節）。

## v0.10.13 第一章 v0.9.133 合進 `main`，加第二章的進度頁、紙背小地圖、噎鳴頭一回拆兩頁（介面不明確的地方；`docs/DAILY.md`〈一百六十六〉第 3、4、5、6、8、9、10、11 點）

- 把 `ch1` 的 v0.9.133 合進來，內容見上面 v0.9.133 那一節：
  - 時令的晝長照曆法算；
  - 說明裡的版號拿掉；
  - 手機上衣甲、搖桿、四顆鈕、山海衣開關不再互相壓到；
  - 空格加深；
  - 材料寫成「木 3（有12）」；
  - 數值框改成「受傷／走路／出手／打獸（山海衣）」。
- 照兩條線的規矩，`GAME_VER` 照 `main` 自己往上加（v0.10.12 → v0.10.13）。
- 只在 `main` 的字也照同一個辦法查過：天柱下的地縫「罅」的說明拿掉「（v0.10.0）」。第二章（`ch2/`）的字串沒有版號。
- 合併時的衝突：
  - `GAME_VER` 取 `main` 的再加一；
  - `src/glyphs.js` 那一段留 `main` 的「罅」，其餘照 `ch1`；
  - 冒煙測試兩邊各加的一段都留；
  - 文件留 `main` 的。
- **第二章的進度沒地方看（第 8 點，只在 `main`）**：
  - 見聞錄多一頁「幽都」（下過紙背才有；`game.js` 的 `renderJournal()` 問 `ch2.journalHtml()`）。這一頁寫：
    - 四維：哪條繫上了、鬆不鬆、還斷著的要麻幾束；
    - 四角的長明株：長成了、還在長（再幾日）、還沒種、維還斷著種了不長；
    - 后土與噎鳴：噎鳴託的事、辦好了沒，噎鳴照交情說的那一句（`tierLine()`）；
    - 到過幾處若木的根下、斃了幾隻土伯。
  - 紙背的小地圖：
    - 原本石壁比路亮，看起來一團灰。改成路亮、石壁暗，黑水是藍的。
    - 標出地縫、走到過的若木根、長成的長明株。后土說過四維以後也標出四個結：繫上了是實心，還斷著是空心（`ch2.miniMarks()`）。
    - 地縫與還斷著的結在圈外時，圈邊畫一個小箭頭指著；網頁版只到第一段，就不指那幾個結。
- **見聞錄「願」那一段的老毛病**：有 `p.redeemed`（不是補許即還）卻沒有 `p.wish` 的存檔，打開見聞錄會讀 `p.wish.day` 而停住。v0.10.13 的冒煙測試在紙背那一段碰到了（那一段斃了共工、沒許願）。改成 `(p.wish || r || {}).day`；第一章同一處在 v0.9.134 一起改。
- **噎鳴頭一回說太多（第 9 點）**：第一次見面拆成兩頁。先說他是誰（引文、長明株的來歷），按「然後呢」再說今天的日子與託的事。
- **測試**：
  - 冒煙測試加一項（兩頁、「幽都」那一頁、小地圖的記號與箭頭）；
  - v0.10.12 那一項照兩頁改。
## v0.9.134 按鍵列照情境（第一章 `ch1`；使用者：「好，測完發佈後繼續做第 7 點」；`docs/DAILY.md`〈一百六十六〉第 7 點）

- **按鍵列**：底下那一排原本一次列二十多個鍵，在陸上也列「船艙」「開船」。改成照情境只列用得到的：
  - 一直列的：走、取／打、放／用、捉、吃、製作、睡、觀天、地圖、見聞、農書、暫停、靜音、幫助。
  - 看情境才列的：
    - 具欄有武器才列 P（武器），有農具才列 O（農具），兩樣都有才列 /（互換）；
    - 身上帶著神兵才列 L／7 8 9；
    - 有彈弓才列 Y；
    - 船艙有船（或在船上）才列 B；
    - 在船上才列 1–4（開船）；
    - 附近有鷹（或有馴了的）才列 Q（餵）。
  - 寫法：`index.html` 的 `#keys` 每個鍵一格（`.k`），看情境的帶 `data-need`。`game.js` 的 `keysCtx()`（`updateHUD()` 每次叫，情境沒變就不動）在 `#keys` 上掛 `n-情境`。`style.css` 平常藏著帶 `data-need` 的，掛了才露出來。格與格之間的「 · 」畫在後一格前面，藏起來的那一格連分隔號一起不見。
  - 手柄的按鍵列（`pad.js` 的 `padKeys()`）照舊。
- **見聞錄「願」那一段的老毛病**：有 `p.redeemed`（不是補許即還）卻沒有 `p.wish` 的存檔，打開見聞錄會讀 `p.wish.day` 而停住（`main` 的 v0.10.13 冒煙測試碰到的）。改成 `(p.wish || r || {}).day`。
- **冒煙測試**：
  - 加一項：什麼都沒帶時沒有那幾個鍵；帶了刀與鎬、彈弓、船艙有船、在船上時就有。
  - 手柄測試按一下改成按住 100 毫秒、放開等 140 毫秒（原本 70／110）。畫面慢到每格 55 毫秒時，按一下可能只被讀到一次或沒讀到，v0.9.133 連著兩輪因此沒過，跟改的東西無關。
- **合進 `main`** 是 v0.10.14（見那一節）。

## v0.10.14 西北之維與反轉；第一章 v0.9.134 合進 `main`（使用者：「好，都做完後繼續做反轉的西北之維」；`docs/DAILY.md`〈一百六十四〉八、〈一百六十六〉第 7 點、〈一百六十七〉）

- **合進第一章 v0.9.134**（見上面那一節）：按鍵列照情境只列用得到的鍵；見聞錄「願」那一段沒有 `p.wish` 的存檔不再停住。
  - 照兩條線的規矩，`GAME_VER` 照 `main` 往上加。
  - 只在 `main`：紙背的按鍵列不列「T 觀天」，改列「T 低頭看紙」（`#keys` 多一格 `data-need="under"`，`keysCtx()` 的 `under`）。
- **西北之維與反轉**（`ch2/back.js`；常數 `FLIP`、`STRANDS`）：
  - **接上**：
    - 三條都繫上了（`canJoin()`），紙背的地縫按 E 多一個「把手上那截地維接回去」（`askCrack()`→`askJoin()`），要按兩次。
    - 接上了記 `p.ch2.nw`，開始反轉 `p.ch2.flip`：`p` 翻了幾成、`cut` 剪了哪幾股、`trust0`／`knots0`／`slack0` 接上前的交情與維、`waveT`。
    - 引王逸注「維，綱也」與《呂氏春秋·用民》「壹引其紀，萬目皆起，壹引其綱，萬目皆張」（維基文庫卷十九）。
  - **后土一拉**：
    - 后土與噎鳴走到地縫下（`flipGather()`）。
    - 不做事六分鐘翻滿（`flipTick()`）。
    - 畫面往西北斜，最多九度：`game.js` 的 `tiltTick()` 問 `ch2.tiltWant()`，跟共工的天傾西北用同一套。
    - 畫面上方 `#flipbar` 寫翻了幾成、剪了幾股、怎麼守（`flipBar()`）。
    - 四股繩從地縫往四角拉，越翻越緊；剪斷的鬆垂在地上（`drawLit()`）。
    - 反轉中地維爬不上去。
  - **守紙**：
    - **剪**：拿刀或劍面向一股繩按 E，確認後剪（`strandAt()`、`cutStrand()`→`doCut()`）。后土就站在身旁也一樣是剪：`gather()` 原本「在他身旁、面前沒有可取的東西就跟他說話」，反轉中面向一股繩或地縫時不算。每剪一股慢四分之一，那一角的結鬆開（若華暗回去），交情 −5。四股都剪就是「斷」。
    - **頂**：面向地縫按住 E，慢一半，每息掉力四（`braceHint()`）。
    - **說**：翻過六成以後跟后土說話（`flipTalkHoutu()`）。四角的長明株都有、交情二十以上，多一條「讓光穿過去」，就是「透」；不夠就說缺什麼。噎鳴兩邊都求（`flipTalkYeming()`）。
    - **土伯**：每三十五到五十息來兩隻，最多四隻；守在地縫一帶，追想剪繩的人（`flipWave()`，`gate: 'flip'`）。
  - **收尾**（`flipOver()`）：
    - 翻滿了（翻）：回到接上西北之前，維、鬆緊、交情都還原，后土與噎鳴回到若木的根下。
    - 四股都剪（斷）、讓光穿過去（透）：記在 `p.ch2.end`，畫面在下一版。
  - 見聞錄「幽都」的西北那一條：照實寫接上了、翻了幾成、或哪一個結局。
- **冒煙測試**：
  - 加五項：接上（不強迫、按兩次）；翻、頂、畫面斜、上方那一條、爬不上去；剪；土伯；說、透、噎鳴。
  - 另一項：翻滿了回到接上之前、四股都剪是斷。
  - 紙背的按鍵列查 T。
## v0.9.135 試玩單獨寫出來：本島加一座近島、再少一點、打包時剪掉後面的內容（第一章 `ch1`，合進 `main` 是 v0.10.15；使用者定，`docs/DAILY.md`〈一百六十八〉〈一百六十九〉）

- **試玩的紙（第六版生成）**：
  - `glyphs.js`：`GEN_DEMO` 改 6（舊的試玩紙是 `GEN_DEMO_OLD` 4）、`PAPER[6]` 0.24（600×600，`WORLD_R` 300）、`MASS_BY[6]` 600。
  - 近島：`DEMO_ISLE`（川、半徑 42、整座在本島方框外）、`demoIsle()`／`demoH()`／`demoTile()`。
  - 換掉的字：`DEMO_SWAP`（鐵→石、柘→木、茶→草、燧→礫、棗→果、曜→岩）。
  - 第六版的分支：`natTile`、`contLand`、`isleOf`、`regionAt` 走近島；`skerryAt` 沒有孤嶼；`gateNet` 沒有傳送點；`wildPlant` 沒有柘茶。
  - 地界：`zones()` 照 `ZONE_R6` 1000 擺，全在紙外。
- **game.js 的試玩規則**：
  - 存檔：`paperBad()` 試玩讀第四、六版；`movePaper()` 第六版讀進完整版也搬；`afterMove()` 兩種說法（試玩的紙換過了／紙展開了）。`demoBeyond()` 不再看人在不在本島。
  - 船：造得了孤帆（方舟不在試玩的配方裡）、放得了船、上船不問卅一重；`demoNoSea()`／`demoShip()` 拿掉。紙邊在 `shipStep()` 擋住（「紙到邊了」）；`crossSea()` 試玩不叫。修船只要木板（`demoCost()`）。
  - 海上與照位置來的後面內容：`seaP`、`billowP` 試玩為 0；`northSea()`／`southSea()`／`harpySky()`／`toothLand()`／`fireIsle()` 試玩為假；`nestHints()` 試玩不說。
  - 東西：`demoHas(r)`／`recipes()`（`G.DEMO_RECIPES` 37 條）、`demoNot(n)`（`G.DEMO_NOT`）。
    - 灶不燒試玩沒有的；鋤沼、鋤田不出埴；鑿石不出燧石；殺虎豹狼不掉首骨；洞裡不給青鱗。
    - `addItem()` 試玩拿不到的一律不收，記在 `game.demoMiss`。
    - 不馴鷹、不馴狸。
  - 看得到的字（試玩那一份）：
    - 碑：`STELES[2]`／`[4]` 的 `demoHint`／`enDemoHint`／`jaDemoHint`，`stelePlan()` 一併帶著。
    - 洞：`demoText`、`enDemo`；`placeText()`。
    - 製作欄的註：灶、重磨、孤帆的 `demoNote`；`noteOf()`。
    - 東西的說明：孤帆、灶、釣竿、洞另寫 `demoFlavor`；其餘在開局時剪掉提到試玩沒有的子句（`SERVER.demo` 那一段的 `trim()`／`FIX`，也剪 `G.MEALS` 的說明）。
    - 提示：下水、上船（`shipText()` 不提首骨；船的介面收起船頭那一段）、收成、沼、愜意快盡。
    - 衣甲下的數值：不列山海衣那一行。
    - 見聞錄：魚譜、戰績、少見的生靈。
    - 農書：節令只列上元、不寫茶與蠶、五穀表不列料理欄；料理頁改 `cookDemoHtml()`。
    - 村門不提囷。
    - 起始頁說明、開局提示。
    - 試玩結尾不點名：「近島的那一邊，海還長得很；海上、別的岸上，還有別的東西等著。」
  - 介面：`<html>` 掛 `.demo`，`style.css` 收起 `#totemswitch`、`#pause-totem-row`、`#soulring`、`#jingbeads`、`#btn-lhb`、`#pause-lhb`。
  - 生存之道的專題：`Help.topics()` 不列點不到東西的細類與大類；`nodemo` 的大類（魔王與神獸）試玩不列；三個細類有試玩的名字（`demo`）。
- **成就**（`ach.js`）：試玩 12 條。
  - 拿掉：臂鷹、調和、埏埴、題匾、丹成。
  - 加上：刳木為舟、乘桴。
  - `DEMO_DESC`：舉火、容膝、安居、乘桴的試玩說明。
  - 清單 `html()` 試玩只列試玩那幾條。
- **打包時剪掉**：
  - `build-single.py --demo` 先寫 `dist/xieyi-demo.raw.html`，再叫 `node scripts/demo/build.mjs`。
  - `scripts/demo/build.mjs`：
    - 只換字不動程式：名字換成私用區的記號（同名同記號），講到後面的句子整句拿掉。
    - `BLANK_FNS`／`BLANK_TABLES` 裡的句子全拿掉；JS、CSS、HTML 的註解全拿掉。
    - 生存之道照 `cut.mjs` 的 `HELP_DROP`、`SOFT` 與 `help.mjs` 的 `HELP_REWRITE`（41 條中英日、帶原文雜湊）剪，`HELP_GIST` 重排。
    - 剪完掃 `STRICT`／`STRICT_EN`／`STRICT_JA`，剩了就不寫檔（`--scan` 單掃，`--help-hash` 印雜湊）。
  - 同一組跟著剪（合進 `main` 時補）：`tr()` 的中文參數被剪，英日參數全拿掉；物件裡成對的欄（`name`／`en`／`ja`、`desc`／`enDesc`／`jaDesc`……）一欄被剪全組拿掉；鍵是後面名字的那一筆；試玩沒有的成就（`ach.js` 的 `LIST` 沒有 `demo`，連 `JA` 表）；`BLANK_ALL`（`KEY2`、`PILLAR_STELE`、取經與影子的方法、四珠的表……）連英文句子也拿；`BLANK_FNS`／`BLANK_TABLES` 也連英文。
  - HTML 改照引號切標籤（`scrubHtml()`，原本 `data-en` 裡有 `<kbd>` 會被切壞）；同一元素的中文、`data-en`、`data-ja` 一組。正規式字面值也換日文名單。
  - 名單補：願、試煉、閒遊、立極、無經、拿經、獸紋、豕影、下一章、紙的背面、罅、黃獸；英文 vow、guardian、rift、next chapter、back of the paper、Pillar Scroll、its scroll……；日文 神獣、鑿歯、燭竜、竜魂、黒曜、転送、経を持……。
  - 自查補的（`docs/DAILY.md`〈一百六十九〉七）：
    - 正規式字面值裡的英文名連量詞換成 `[^\s\S]`（`EN_RQ`；原本 `arks?` 變成 `Ꙭ?`，執行時 `CUT` 碰到英文字母就成立，英文說明全被剪空）。
    - `game.js` 試玩那一段的 `trim()` 中英兩種句號都切、`“”` 也算括號（原本英文說明引了中文原文就整段被剪）。打包的 `loadTrim()` 直接讀 `game.js` 的 `CUT`、`FIX`、`trim()`，東西與地上的字的說明（`flavor`／`enFlavor`／`jaFlavor`／`demoFlavor`…）、`MEALS` 的說明、`ja-data.js` 的 `DB_JA`／`ITEM_JA` 先照它剪子句。
    - `tr()` 的英日改成逐句對應（`shape()`、`allDead()`、`litDead()`）；拿掉陣列一起剪的規則。
    - `KEEP_TEXT`（古詩、立冬三候原文、本島雪地的日文提示）、`TEXT`（三候的英文）、`PATTERN_TABLES`（`FIX` 的原句剪了換成 `\uf8ff`）。
    - `BLANK_ALL` 加傳送點、魔王戰的地界與認輸、神獸護駕、許願、鵬、鮫人、首骨鎮船、鑄信物、神兵的減益；`BLANK_TABLES` 加 `TOKENS`。
    - `drawGod()` 試玩不做事。
  - 名單在 `scripts/demo/cut.mjs`。
  - 上線時補（正式庫的 Actions 抓到的）：Windows 上 `build-single.py` 用 `write_text` 寫的中間檔換行是 CRLF，跨行的生存之道條目雜湊對不上、打包停下；`build.mjs` 讀檔時先把 CRLF 換成 LF（`--help-hash` 也是）。
  - `G.DEMO_NOT` 改成一個一個寫：原本寫成一長串，打包時被整串清空，試玩冒煙測試抓到的。
  - 結果：3.73 MB → 2.92 MB（第一章；`main` 是 2.94 MB）。
- **CI**（`desktop.yml`）：正式庫打試玩前在暫存資料夾裝 `typescript@6.0.2`（`NODE_PATH` 指過去）；`scripts/demo/**` 也觸發。
- **測試**：
  - 新的 `scripts/smoke-demo.mjs`（打出來的檔 31 項，含標籤都還成對；`--raw` 26 項）。自查後加的四條不靠名單：說明打包前後一字不差（東西、地上的字、配方、料理，中英日）、整局每一次 `tr()` 中英日都齊（包一層 `EN.tr`）、動作鍵（L P O Y V R Q F Z T X）都按一遍、訊息與提示不能是空的。
  - `smoke.mjs` 的試玩項目改照新規則：說明寫近島；超出試玩只看天數；試玩造得了孤帆、造不了方舟；結尾不點名；試玩是第六版、600 的紙。

## v0.10.15 第一章 v0.9.135（試玩單獨寫出來）合進 `main`（`docs/DAILY.md`〈一百六十八〉〈一百六十九〉）

- 內容同上一節 v0.9.135；`main` 這邊的不同：
  - `build-single.py --demo`：照舊不帶 `ch2/` 的腳本（v0.10.8），另照 v0.9.135 在每個 `<script>` 標上 `data-src`、寫 `dist/xieyi-demo.raw.html` 再叫 `scripts/demo/build.mjs` 剪。
  - `src/game.js` 合併時兩邊都留：`this.front`／`frontEnts`（v0.10.0）與試玩的 `seaP` 0。
  - `style.css` 按鍵列的情境照 `main`（多 `n-under`），試玩收起的介面照 v0.9.135。
  - `main` 的 `game.js` 多了接第二章的字（地縫「罅」的提示「地縫往紙的背面去……DLC」、碑旁「face the tear and press E twice to climb down … to the back of the paper」、`黃獸`），合進來打試玩時掃到，名單補「下一章」「紙的背面」「罅」「黃獸」「back of the paper」「rift」等（兩條線一起改，見上一節）；`ch2/` 的腳本試玩照舊不帶。
- 合併後自查（〈一百六十九〉七）找到的毛病兩條線一起修，寫在上一節 v0.9.135 的「自查補的」。

## v0.10.16 三種結局的畫面：翻、斷、透；斷與透之後（使用者定：斷之後從若木的根爬上去、透之後紙背從此有淡天光；看了第一版說「美術需要優化」；`docs/DAILY.md`〈一百七十〉）

- **結局的畫面**（新檔 `ch2/ending.js`，`index.html` 接在 `descent.js` 後面，打包時跟著進 `dist/ch2/ch2.js`）：
  - `CH2_END.play(g, kind, swap, done)`：一張蓋在遊戲上的畫布（`#ch2end`）加一層字幕（`#ch2end-text`），遊戲停著。
  - Esc、Enter、空白跳過，開頭六成息內不給跳；`stop()`、`seek(sec)`（給測試）、`on`、`kind`、`len(kind)`。
  - 三段：翻 13.5 息、斷 15.8 息、透 17.2 息（`SCENES`）。各段的幕次在〈一百七十〉一；換場時刻 `swap`。
  - 開演時把地縫四周 26×26 格的字畫成兩張 1024 的紙：`sample()`、`faceTex()`；地上一張、紙背一張，紙紋用 `renderer.makePaper()`。
  - 紙怎麼翻、怎麼貼：`sheetPts()` 繞東北—西南對角線翻＋斜＋透視；`sheet()` 仿射貼圖；`at()`／`atB()` 正面、紙背的座標。
  - 筆觸與背景：`brush()` 毛筆筆觸、`rope()` 麻繩、`snapFx()` 斷繩的麻絲與朱墨、`night()` 墨雲浮塵、`grain()` 紙紋顆粒與暗角、`beam()` 長明株的光、`climb()` 順著根往上爬、`tunnel()` 隧而相見。
  - 字幕與大字：大字配朱印「結局」（`data-han`）。字幕英日照 `tr()`，簡體由 i18n 轉；畫布上的字過 `I18N.t()`。
  - 引文：《左傳·隱公元年》「不及黃泉，無相見也」（斷）、「若闕地及泉，隧而相見，其誰曰不然」「大隧之中，其樂也融融」「大隧之外，其樂也洩洩」（透），對過 zh.wikisource。
- **`ch2/back.js`**：
  - `flipOver(kind)` 先演畫面：`this.ending` 擋重入，沒有畫面或 `noCut` 就直接做。換場呼 `endApply(kind)`（翻：還原到接上之前；斷：記結局、`duanUp()`；透：記結局），演完呼 `endAfter(kind)`（交代之後怎麼玩的提示）。
  - **斷之後**：
    - `severed()`；`askCrack()` 兩面都上下不得，說要走若木的根。
    - 紙背的根路清單多一個「順著根爬上去」（`rootKey()`、`rootUp()`、`treeFoot()`）。
    - 地上點亮過的若木旁按 E，問要傳送還是順著根下去（`gather()` 先問 → `askTree()`、`rootDown()`、`rootFoot()`）。
    - 都不花符紙。
  - **透之後**：
    - `dayGlow()`（地上的 `sun()`）、`backDark()`：地上正午時紙背的黑從 0.975 降到 0.705（`END_DAY` 0.27），入夜照舊全黑。
    - 若華長回來快一倍（`HUA_REGROW` ×0.5）。地縫照舊上下得了。
  - **結局之後后土、噎鳴的話**：`endTalk(who)`，兩種結局各三句輪著說，照結局分開記（`p.ch2.endTalk`）。
  - 見聞錄多一行，記斷或透之後怎麼走。
- **`src/render.js`**：紙背的黑改問 `g.ch2.backDark()`（沒有第二章照舊 0.975）。
- **測試**（`scripts/smoke.mjs`）：
  - v0.10.14 的反轉幾項改成不演畫面（`C.noCut`）。
  - 新加三項：透之後的天光與對話；斷之後的路與后土的話；三個結局的畫面各從頭演到尾，外加 Esc 跳過。
  - 收尾時若還在演，先停掉。
- `GAME_VER` v0.10.16。

## v0.10.17 紙背的生計：採、掉、做（使用者定：紙背留著冷、地下給柴與衣；東西帶得上地面、照設定走；`docs/DAILY.md`〈一百七十一〉）

- **新檔 `ch2/life.js`**（`index.html` 接在 `back.js` 後面，打包時進 `dist/ch2/ch2.js`）：
  - **採**：
    - `DB['菌']` 加 `yield`、`regrow` 兩日、`food` 飽 +6；`DB['苔']` 加 `yield`、`regrow` 兩日。
    - 新的字 `DB['朽']`（朽根）：走 0.7，採得 `木`，`fast: '斧'`。
  - **東西**（`ch2: true`）：
    - `烤菌`：飽 +24、暖 +6；
    - `土伯角`、`玄皮`；
    - `角燈`：`light` 3.5、`life` 兩日、`spent` 土伯角、`backOnly`、`noDim`；
    - `玄裘`：內襯、`warm`、`backCold` 0.5。
  - **配方**：`jiaodeng`（土伯角、若華、麻布 → 角燈，燈火）、`xuanqiu`（玄皮 3、苔 2、麻布 → 玄裘，衣甲）；都帶 `when`，下去過紙背才列。`G.COOK['菌']` → 烤菌。
  - **掉**：`CH2_LIFE.DROPS`（土伯 → 土伯角；玄狐、玄豹 → 玄皮；玄蛇 → 蛇肉）、`drop(g, e)`。
  - **接點**：`sourcesOf(g, n)`（製作欄材料連結的紙背來處，下去過才給）、`coldK(g)`（紙背穿玄裘 0.5）。
  - 英日名字：`EN.add`、`EN.addJa`。
- **`ch2/back.js`**：
  - `kill()` 先 `CH2_LIFE.drop()`。
  - `foxAct()` 遇到手上拿著 `noDim` 的燈：掃不暗，狐狸跑了，第一次說一句。
  - 新加 `coldK()`、`sourcesOf(n)`。
  - `backTile()`：貼著石壁的格子約四分生「朽」。
- **`src/game.js`**（本體只加通用的接點）：
  - `recipes()` 濾掉 `when` 不成立的配方；
  - `heldLight()` 認 `backOnly`（只在紙背亮）；
  - 暖的流失多乘 `ch2.coldK()`；
  - `sourcesOf()` 多問 `ch2.sourcesOf()`；
  - 沒有第二章時，具欄裡的、身上穿的第二章東西也收進 `p.ch2.keep`（原本只收囊裡、櫃裡的）。
- **測試**（`scripts/smoke.mjs`）新加四項：
  - 採菌、苔、朽，菌再長、生吃 +6、坑道邊有朽；
  - 土伯、玄狐、玄豹、玄蛇各掉什麼；
  - 下去過才列配方、做角燈與玄裘、角燈地下亮地上暗、玄狐掃不暗；
  - 玄裘只在紙背減冷、材料的紙背來處。
- `GAME_VER` v0.10.17。

## v0.10.18 四種紙背的生靈：拓、蠹、玄虎、玄鳥（一角一種；使用者：「好的」，照〈一百七十一〉的順序；`docs/DAILY.md`〈一百七十二〉）

- **新檔 `ch2/kin.js`**（`index.html` 接在 `life.js` 後面，打包時進 `dist/ch2/ch2.js`）：
  - **拓**（西南背陽，`TUO`）：
    - 人身旁十格處浮出，左右相反地學你走（`tuo()`、`C.tuoLast`），擋住就不動。
    - 碰著你（八鄰）換位置，冷卻兩息半。
    - 打不死。踩進黑水就化成**拓片**（`dissolve()`），一日後再出。
  - **蠹**（東南常羊，`DU`）：
    - 最多三隻，往人爬，爬過的苔、菌、土、礫、朽、泥、蕓三成吃成白紙（`duAct()`）。
    - 挨著每三息蛀一下（`gnaw()`）：衣甲掉壽命百分之一，或工具掉一次，不會蛀壞。
    - 帶著**蕓囊**（`ward: '蠹'`）不蛀，五格內就退。
  - **玄虎**（天柱下，`HU`）：
    - 地縫一百六十格內、二十五格外，到過第一條根以後才出。
    - 十格內看見燈就追、挨著就撲；七格內一嘯，`p.invertT` 三息半方向顛倒（`hu()`、`huAct()`）。
    - 斃了掉玄皮。逍遙惹了才追才嘯。
  - **玄鳥**（`YAN`；生靈的種類寫「燕」，畫面上是一個燕字，名字叫玄鳥）：
    - 白露二候到春分初候前（`inSeason()`）在若木的根上築巢，四十格內最多四隻。
    - 人到六格內往你沒到過的根飛、保持在前頭五格，到了另築巢（`yanAct()`）。
    - 后土六格內就飛開；春分以後回地上；殺燕愜意 −8。
  - **新的字**：
    - 「蕓」（蕓草，東南、三日再長）；
    - 「柱」（天柱的碎塊，地縫三十到一百四十格貼牆處，走 0.6，要鎬，得柱石）；
    - 「撐」（放得下的，地縫三格內一根翻紙慢一成半，最多兩根：`propK()`）。
  - **新的東西**：拓片、蕓囊、柱石。
  - **新的配方**（下去過才列）：`tafu`（拓片 → 符紙兩張，有拓片才列）、`yunnang`（蕓 3、麻布 → 蕓囊）、`cheng`（柱石 2、木 → 撐）。
  - 網頁版（`ch2Mode` first）四種都不出來。
- **`ch2/back.js`**：
  - 紙背的 tick 呼 `CH2_KIN.tick()`；`act()` 先問 `CH2_KIN.act()`；`kill()` 先問 `CH2_KIN.kill()`，玄虎也掉玄皮。
  - `flipTick()` 乘 `propK()`。
  - `backTile()` 生「柱」「蕓」。
- **`src/game.js`**：`walkKeys()` 與 `handleMove()` 認 `p.invertT`（方向顛倒）；`updateStats()` 倒數並說「方向回來了」；死了、醒來清掉。
- **測試**（`scripts/smoke.mjs`）新加六項：
  - 拓的左右相反、換位置、化成拓片抄符紙；
  - 蠹蛀與蕓囊；
  - 玄虎一嘯方向顛倒；
  - 柱、柱石、撐與翻紙慢三成；
  - 玄鳥的節氣、築巢、帶路、見后土飛開、春分離開；
  - 網頁版四種都不出。
- `GAME_VER` v0.10.18。
## v0.9.136 試玩：逍遙的說明句、右上角的小地圖；手柄：右搖桿近處有敵是打、選裝備加船艙、製作欄用 L2／R2 換種類；鋼具、鎢鋼具採得快；修蛇纏舟先有預警；濤撐十五到一百息（第一章 `ch1`，合進 `main` 是 v0.10.19；使用者截圖回報、使用者定）
- **逍遙只剩名字**：起始頁難度那一格，試玩點逍遙只看得到「逍遙」兩字。原本那句提到小魔王與魔王戰，打包時整句（連英日）剪掉。試玩另給一句只寫試玩有的：`src/game.js` 的 `DESC_DEMO`（目前只有 `story`），`pickDiff()` 在 `SERVER.demo` 時先拿它，沒有才用 `DESC`。英日的字面跟原本不同，免得被當成同一句剪掉。
- **右上角的小地圖不見**：v0.9.135 試玩把整個 `#soulring` 收起來（試玩沒有魂環），但小地圖 `#mapwrap`／`#minimap` 就在魂環裡面，一起藏掉了。`style.css` 改成只收環的裝飾（`#soulring::before`／`::after`、`.star`），小地圖照舊在右上角。
- **測試**（`scripts/smoke-demo.mjs`）：起始頁四種難度（中英日）都要有說明句、不只名字；遊戲裡小地圖要有大小（寬高都過 40 點），魂環的兩層裝飾要收起來。打出來的檔 35 項、`--raw` 30 項全過。
- **手柄：製作欄裡 L2／R2 換種類**（使用者：「打開製作介面時，l2往上選擇左側一列的種類，r2往下選擇切換」）：`src/pad.js` 的 `panel()` 在製作欄（`#craft`）收 `zl`／`zr`，交給新的 `craftCat(scope, k)`：用 `tabStep()` 在 `#craft-cats` 那一列往上、往下一格（到頭就停；材料小窗 `#craft-pop` 開著時不換），換過的那一類 `scrollIntoView` 捲進看得到的地方。L1／R1 照舊也換得了。製作欄標題旁的手柄說明（`panelHints()`）多一句「L2R2 上下換類」（中英日），生存之道的手柄那一條也補上（中英日）。
- **測試**（`scripts/smoke.mjs` 手柄那一段）：右搖桿往上撥開製作欄後，R2 兩下往下兩類、L2 三下回到最上面一類就停住，手柄說明寫著。
- **鋼具、鎢鋼具採得快**（使用者：「加快鋼/鎢鋼工具採集速度20%/35%」）：`src/game.js` 的 `TOOL_HASTE`＝{ steel: 1.2, tung: 1.35 } 與 `toolHaste(s)`（手上那把：鎢鋼具 1.35、名字是「鋼」起頭的 1.2、其餘 1）。`pressGather()` 用得上那把具（`d.fast`／`d.need` 對上，或拿鎬拆磚）時，要花的時間再除以它（`U.r4`）：石斧砍木 0.7 息，鋼斧 0.5833、鎢鋼斧 0.5185。說的是速度快兩成、三成五（時間除以 1.2、1.35），不是時間少兩成。鋤地成田本來就一下，不受影響。
  - 說明跟著改（中英日）：鍛鋼具、鍛鎢鋼具的配方註（`forge`／`forgew`，日文在 `src/ja-data.js`）、鋼鎬鋼斧鎢鋼鎬鎢鋼斧的說明、生存之道「鋼與鎢鋼」（試玩沒有這一條）。
  - 測試（`scripts/smoke.mjs`）：石、鋼、鎢鋼的斧砍木、鎬鑿山，時間是石具的 1/1.2、1/1.35。
- **修蛇纏舟先有預警**（使用者問「修蛇的綁船是否需要增加短時間的警示？」，選甲：躲得掉、放進這一版；又定「修蛇綁船警示時長隨難度增加而縮短」）：原本貼著船、冷卻一到當場纏上，是修蛇唯一沒有預警的招（潛蹤冒泡一息半、吞象抬頭一息半、毒涎落點先畫）。
  - `src/entities.js`：`snakeAct()` 貼著船時先進 `coilWind`（`windLeft`＝`windT`＝`g.diff.coilWarn`，沒有難度時 `SNAKE.coilWarn`＝0.8），蛇停著不動；`snakeTimers()` 蓄完船還貼著（`snakeReach() <= 1`）才進 `coil`，不然回 `swim`、`coilCD` 是平常的一半（7–9 息）。
  - `src/game.js`：難度表 `DIFF.*.coilWarn`＝逍遙 1.2、初履 1、人間 0.8、宗師 0.6；`snakeCoilWarn()`（一聲嘶 `SFX.beast('蛇')`，提示「貼著船盤起身子（纏舟）——……快把船開走！」）、`snakeCoilMiss()`（「纏了個空」）。
  - `src/render.js`：蓄勢時船四周畫一圈紅的虛線影子，跟著轉、越收越緊（收到纏上時尾巴繞的那一圈）。
  - 說法跟著改（中英日）：魔物誌修蛇那幾條、修蛇的說明（`DB` 與 `src/ja-data.js`）、生存之道修蛇那一條。試玩沒有修蛇：兩個新方法加進 `scripts/demo/cut.mjs` 的 `BLANK_ALL`。
  - 測試：貼著船先是 `coilWind`、時長照難度、有提示、還沒纏；蓄完照舊纏上（原本的纏舟測試接在後面）；蓄勢時蛇被挪開六格就落空、船不掉命、冷卻減半；四種難度的 `coilWarn`。
- **濤撐十五到一百息**（使用者：「濤的持續時間至少15秒最多100秒，除非靠近海岸」）：原本一道濤聚一息半、再推 16–24 步（每步 0.35 息），前後七到十息；離人四十格的格子也收掉。
  - `src/game.js` 的 `BILLOW_LIFE`＝[15, 100]：`addWave()` 起濤時在這中間抽壽命（`wv.life`，含先聚的一息半），步數＝(壽命 − 聚) ÷ 0.35；只換掉原本抽 `run` 的那一下，錄影用 seed 的浪形不變；給了 `run` 照舊用 `run`。
  - `waveTick()`：濤走遠了也不收（湧照舊離人四十格就收）；靠近大陸照舊化成湧（`billowSoften()`）。
  - 生存之道「湧與濤」補一句（中英日）；試玩那一份不講濤，內容不變，只換雜湊（`scripts/demo/help.mjs`）。
  - 測試：抽四十道濤，壽命都在 15–100、差得開、步數照算式；人在七十格外，濤照樣往前推。
- **手柄：右搖桿按下（R3）近處有敵是打**（使用者先提「攻擊在手柄模式裡設置為按壓右旋鈕（如果還是空著的話）」；R3 已經是 v0.9.80 的走路／選裝備，問過以後使用者定：「陸地上周圍五格海上周圍三格沒有敵對生物時，按右旋鈕還是切換正常遊戲和工具欄，這裡工具欄加入船艙，可以選擇使用什麼船」）：
  - `src/game.js` 的 `PAD_FOE_LAND`＝5、`PAD_FOE_SEA`＝3 與 `padFoeNear()`：陸上 5 格、海上（行船、落水）3 格內（切比雪夫距離）有敵對的生靈（`ents.isHostile()`，另算蜃；魄打不著不算；馴的、影子不算）。
  - `src/pad.js`：R3 按下時有敵就送 E（按著連打、放開才放，跟 A 一樣），沒有才切換走路／選裝備；選裝備時按 R3 一律回到走路（不打，免得站著不動還以為在走）。
  - 選裝備分大類（使用者又定：「按壓右旋鈕進入工具物品選擇後 l2 r2是選擇大的類別（六種（襯褲甲盔靴帽）、山海衣開關、具、囊、船艙）然後旋轉左旋鈕或者點擊左側上下左右案件為選擇具體物品，再次按壓右旋鈕結束」）：`src/pad.js` 的 `CATS`（襯褲甲盔靴帽、totem、tool、bag、hold）、`catOk()`（船艙空著、看不到山海衣開關〔試玩〕就跳過）、`curCat()`／`stepCat(d)`／`catName()`／`catEls()`／`markCat()`；每回進選裝備從「囊」開始，L2／R2 往前、往後換類（選裝備時放開 L2／R2 不拿武器農具、按著撥右搖桿也不換），左搖桿或十字鍵在類裡挑（← ↑ 往前、→ ↓ 往後，按著連換），交給 `game.padPick(cat, d)`：身上六格 `padWear(k, d)`（囊裡合這一格的照囊的順序換穿，原來那件回到新那件的位子，輪過最後一件就脫下空著，再往下從頭）、山海衣開關 `toggleTotem()`、具換手上那把（含空手）、囊 `cycle(d)`、船艙 `stepHold(d)`（不選也算一格；原本的 `cycleHold()` 改成 `stepHold(1)`）。挑的那一類框紅（`style.css` 的 `body.padequip .padcat`，身上的格子帶 `data-slot`），按鍵一覽寫「選裝備中（類名）」。原本選裝備時 ↑ 換武器、↓ 換農具的對應拿掉（武器、農具在「具」這一類，L2／R2 在走路時照舊）。
  - 指令盤（B）加「吐槽」：右上角那顆鈕原本手柄點不到（`MENU` 的 `say`、`menuPick()`）。右上角另外三顆：暫停是 ＋、放大地圖是 −、農書是右搖桿往右撥一下（指令盤裡也有）。
  - 說法跟著改（中英日）：按鍵一覽、選裝備的牌子與頭一回的提示（`equipText()`）、手柄讀數（中英）、生存之道的手柄那一條。
  - 測試（`scripts/smoke.mjs` 手柄那一段）：`padFoeNear()` 陸上五格算、六格不算，海上三格算、四格不算，魄與鹿不算、蜃算；有敵時 R3 按著有 E、放開沒了、不進選裝備；沒敵時進選裝備、從囊開始；船艙空著 R2 跳過船艙，有船時 R2 到船艙（框紅、按鍵一覽寫著），→ ↓ 不選→第一艘→第二艘→不選、← 往回，囊格不動；R2 十下照順序繞完十類；選裝備時有敵按 R3 回到走路；身上「甲」這一類照囊的順序換穿、輪過最後一件就脫下、往回也一樣；山海衣開關那一類撥一下。v0.9.80 的選裝備測試改照大類（← ↑ 往前、↓ 往後，L2 到「具」再 → 拿刀、拿鎬）。

## v0.10.19 合進第一章 v0.9.136（`ch1`）：試玩逍遙句與小地圖、手柄 R3 與選裝備分大類、製作欄 L2／R2、鋼具採得快、修蛇纏舟預警、濤十五到一百息
- 內容同 `docs/CHANGELOG.md` 的 v0.9.136；`GAME_VER` 照 `main` 往上加。
- 合併時改的：`game.js` 常數那一行留 `main` 的燈帽（`HAT2_FUEL`／`HAT2_LIGHT`），再加 `TOOL_HASTE`、`PAD_FOE_LAND`／`PAD_FOE_SEA`；身上格子留 `main` 的燈帽寫法、加 `data-slot`。
- 只在 `main` 的：手柄 R3 在紙背也打——`padFoeNear()` 多算紙背會打人、打得死的生靈（`under()` 時 `DB` 的 `atk` 大於零、`hp` 不到九千九百九十九：土伯、玄狐、玄豹、玄蛇、玄虎；黃獸、后土、噎鳴、拓、蠹、玄鳥不算），本體不寫第二章的名字。冒煙測試加一項。

## v0.9.137 新存檔陸地兩成八到三成（第七版）、大魔王人間宗師出招更勤、豕突預警減半、山海衣受傷下限六成、打完三隻大魔王標出不周山、地圖視野寬三成、手柄下船不開農書（第一章 `ch1`，合進 `main` 是 v0.10.20；使用者定）
- **新存檔的陸地兩成八到三成**（使用者：「整體陸地面積我建議縮小到28-30%，舊存檔不動，新存檔改」）：`src/glyphs.js` 加第七版生成——規則、紙（2400×2400）照第五版，只把大陸的比例另給（`CONT_LAND_BY`＝{ 7: 0.263 }，第三到第五版照舊 `CONT_LAND` 0.385；先試 0.275 量出三成零一到三成零三，再調；`gen-check` 八十座：第七版陸地平均 29.1%、一千一百格以上的陸塊平均 29.2 塊、傳送點 56.1 個，第五版照舊 40.9%，八十座都玩得下去），`contTheta()` 照版本取；`GEN_NEW` 改 7、`PAPER[7]`＝0.96、`MASS_BY[7]`、`setGen()` 收得下 7。
  - 存檔：第五版的存檔照舊是第五版、一格不動（`GEN_KEEP`＝5；`Game.movePaper()` 不搬、`Game.paperBad()` 不當舊版）；新開的局、渡海開的新紙是第七版；試玩的存檔讀進完整版照舊搬，搬到第七版。
  - `scripts/gen-check.mjs` 預設查第七、第五版（`all` 多查第七版）；第七版的陸地要兩成八到三成。
- **大魔王人間、宗師出招更勤**（使用者：「高難度下大魔王攻擊頻率不高，初履不變，人間和宗師攻擊頻率適當增加」）：`DIFF.normal.bossPace`＝1.15、`DIFF.hard.bossPace`＝1.3（頻率多一成五、三成；初履、逍遙沒有這一欄＝不變）；`src/entities.js` 的 `pace(g, v)` 把封豨（撞、豕突、地動）、修蛇（咬、潛蹤、纏舟、吞象、毒涎）、大風（俯衝、揚沙、摧屋拔木、扶搖）、共工（鑽地、拖、頭觸、隕石、力壓千鈞、星移斗轉）的冷卻除以它，影子照同一套；預警多長不動，回血、叫豕、共工換模式不算出招。
- **共工的隕石人間、宗師更多**（使用者：「人間和宗師難度裡，共工三種狀態下 攻擊頻率和隕石下墜數量都要增加」）：攻擊頻率照上一條的 `bossPace`（三種模式的招都在內）；隕石一次幾顆 `DIFF.normal.meteorN`＝4、`DIFF.hard.meteorN`＝5（原本 `GONG.meteorN` 三顆，初履、逍遙照舊）。
- **共工三副樣子的字發光**（使用者：「戰鬥模式下的共工 發光 什麼光怎麼發先給我一張圖看看」；看過第一版示意〔照四周的光源＋光暈〕說「我指的只是共工三種狀態下的字發光」，第二版示意「允許」）：`src/render.js` 的 `gongGlow(e, px, py, now)` 與 `GONG_GLOW`，在夜色上面（`drawWallGlow` 之後）把共工的字再畫一次——筆畫提亮、外面一圈同色的光（`shadowBlur`），不照四周、沒有光暈。陸「工」朱紅、海「共」青綠（潛在地裡只有劃過的朱髮「彡」）、空倒懸的「天」冷白，朱髮同色淡一些；現本相時「共」照下一個模式的顏色；夜裡亮、白天淡（照 `this.dark`），隨呼吸一明一暗；共工影不發光。示意圖兩張是在專案外另抄一份畫的，沒進庫。測試：三種模式各畫一幀，發光的字與顏色對、潛在地裡只有「彡」、共工影不發光。
- **起始頁的聲音開關**（使用者：「主頁增加關閉聲音開關」）：起始頁面板右上角加「聲音　開／關」（原本放在最下一行「文字」旁邊，英文試玩那一頁因此超出 1280×720 五點，挪到右上角不佔版面）（`index.html` 的 `.soundrow`、按鈕 `[data-sound]`，英文 Sound On／Off、日文 音 オン／オフ）。`src/sfx.js` 的 `SFX.setMuted(v)` 與 `syncButtons()`，靜音記進 `xieyi.mute`、下回開起來照舊；遊戲裡按 N（`SFX.toggle()`）也走同一條、也記。測試：按「關」靜音、記成 1、「關」那一顆變黑；按「開」回來。
- **製作欄各類跟「全部」一樣高**（使用者：「整個介面保持和『全部』那一頁一樣長，不然介面大小變化太大容易讓玩家頭暈」）：`buildCraft()` 最後交給 `craftHold(list)`——「全部」那一頁量清單多高（`craftAllH`；配方數、視窗大小、語言變了才重量，`craftAllSig`），別的類用 `min-height` 撐到同一個高度；一開就停在別的類時先照「全部」量一次再換回來。測試：換到衣甲、別的類，面板高度跟「全部」一樣。
- **封豨豕突的預警人間、宗師縮短一半**（使用者：「封豨的衝撞警示時間人間和宗師難度縮短50%」）：`DIFF.normal.hogWindK`＝`DIFF.hard.hogWindK`＝0.5，蓄力（揚塵、地上畫路）1.056 息 → 0.528 息；豨影同。
- **山海衣受傷下限六成**（使用者：「山海衣加強太明顯了 需要適當削弱 受傷下限60% 其他暫時不動」；問過以後選「只壓山海衣那一層」）：`TOTEM_TAKEN_MIN`＝0.6；`takenMult()` 開著山海衣時取 max(原本, min(衣甲本身, 0.6))——山海衣不能把受傷壓到六成以下，衣甲本身已經不到六成的照舊（這時山海衣不再加減傷）；`baseTaken()`（不算衣甲的那幾種傷）同理。走路、出手、打獸不動。
- **打完三隻大魔王，地圖自動標出不周山**（使用者：「打完三格大魔王後 地圖自動標出不周山的方位」）：`bossDown()` 斃了封豨、修蛇、大風最後一隻時，把共工的巢穴記成聽說過（`p.nestHints['共工']`，大地圖上畫一圈、指路裡有它），稍後跳一張提示寫方位與約幾格（中英日）。
- **走過的地圖視野寬三成**（使用者：「人走過的未知區域，在地圖上繪圖的視野寬度加寬30%」）：`src/world.js` 的 `SEEN_R`＝11.7（原本 9）；`markSeen()` 的半徑可以帶小數，格子照整數走。塔上、飛的照舊。
- **手柄下船不開農書**（使用者：「手柄模式農書呼出方式需要優化 不然每次人下船都要開農書」）：船上右搖桿是在船上走，走上岸換成走路時，還推著的右搖桿被當成往右撥一下（農書）。`src/pad.js` 的 `route()` 換狀態時，推著的右搖桿要先回中間才算撥（跟喚醒手柄那一下同一個做法）；農書照舊是右搖桿往右撥、指令盤裡也有。
- **生存之道跟著改**（使用者：「也請同步更新網頁上的內容和生存之道的講解」；中英日三份一起改）：「難度」寫人間、宗師的大魔王出招更勤、豕突預警減半、共工隕石四／五顆（日文那一份原本沒有人間那一段，補上）；「封豨」豕突人間、宗師蓄得只有一半久；「共工」隕石人間四個、宗師五個，三副樣子的字發光，斃了三隻大魔王大地圖自動畫出不周山；「膽氣」裡的山海衣寫受傷壓不到六成以下；「群島」與提要（`src/help-gist.js` 第 45 條）寫新存檔約三成陸地、舊存檔約四成；「背景聲」寫起始頁右上角的聲音開關。試玩那一份（`scripts/demo/help.mjs`）：「背景聲」一起補開關那一句；「難度」「膽氣」內容不變（試玩沒有大魔王、山海衣），換雜湊。

## v0.10.20 合進第一章 v0.9.137（`ch1`）：新存檔陸地兩成八到三成、大魔王人間宗師出招更勤、豕突預警減半、山海衣受傷下限六成、打完三隻大魔王標出不周山、地圖視野寬三成、手柄下船不開農書、共工的字發光、製作欄等高、起始頁聲音開關
- 內容同 `docs/CHANGELOG.md` 的 v0.9.137；`GAME_VER` 照 `main` 往上加。
- 合併時改的：`render.js` 留 `main` 的紙背畫法（`backInk()`、`drawTear()`、`drawStains()`／`stainImg()`），後面接 `gongGlow()`；夜色上面那一段先畫紙背的 `ch2.drawLit()`，再畫共工的字光。冒煙測試製作欄那一項留 `main` 的 `g.recipes()`（紙背的配方只在紙背列），前面加等高的那一項。
- 只在 `main` 的：紙背走過的地圖只畫十格寬（`BackWorld` 的 `seenR`＝10，`World.tick()` 照 `this.seenR || SEEN_R`）——地上照 v0.9.137 寬三成到 11.7 格，紙背終日黑、燈帽十格內才看得清不動的，地圖不畫到看不見的地方（原本 9 格，在燈帽之內）。冒煙測試加一項（紙背十格畫、十一格不畫，地上沒有 `seenR`）。
- 第七版的紙對紙背：若木（地上的陸門）少了一些，十二個種子量下來平均 38.6 → 32.7 棵、最少 33 → 27；四角的結都還接得到最近的若木（地道平均 177 → 204 格、最長 308 → 453 格），根路、四維的順序都不變。舊的第五版存檔照舊。

## v0.9.138 手機上具欄、囊的格子再小兩成（第一章 `ch1`，合進 `main` 是 v0.10.21；使用者定）
- 使用者：「手機版裡面這些物品按鈕再小20%」。手機橫拿（高 500 以下）與直拿轉成橫向（`html.rot`）兩份都加 `#bottom .rowline { zoom: .8 }`：底下那排照舊 `zoom: .58`，具欄、囊那兩行再乘 .8——囊格從約 25×31 點縮到 20×25 點（iPhone 13 橫拿量的），塞滿六十二格時底下那排從 210 點高降到 174 點。上面那行提示（`#msg`）不在 `.rowline` 裡，字不跟著縮；衣甲六格（`#wornwrap`）、右下四顆鈕、搖桿都不動。
- 測試：v0.9.133 手機橫向那一項的五種畫面（iPhone 13、844×390、Pixel 7、iPhone SE、直拿轉橫）多量一格囊與一格具欄的大小，加一項：囊格約 20×25、格子那兩行 `zoom` .8、提示那行沒有跟著縮；原本「互不相壓」那一項照舊過。

## v0.10.21 合進第一章 v0.9.138（`ch1`）：手機上具欄、囊的格子再小兩成
- 內容同 `docs/CHANGELOG.md` 的 v0.9.138；`GAME_VER` 照 `main` 往上加。合併時只有版號那一行與這份紀錄要手合，`style.css`、冒煙測試自動合進來。

## v0.10.22 四角的小事件：東北狐報德、西南反字、東南退潮、斗柄指維（使用者選：東北甲、西南甲、東南甲、西北不加、加丙；`docs/DAILY.md`〈一百七十三〉）
- 新檔 `ch2/corners.js`（`window.CH2_CORNERS`）。每角一件，做過就不再有，各給交情 +1（「透」的門檻照舊二十）。網頁版只放第一段（`ch2Mode` first），都不出來。存在 `p.ch2.ev`。
- **東北「狐報德」**：
  - 繫上東北的結以後三十格內，洞頂落石壓住結旁三到六格的一隻玄狐（`ev.nePin`；讀檔回來照那一格再壓）。
  - 面向牠按 E 挪開：拿著鎬（`activeTool()`）不費力，徒手力十（`NE.lift`）；交情 +1，牠跑掉。斃了就記 `ev.ne = 'killed'`，沒有後面這一段。
  - 放了三十息後（`NE.back`），人在東北三百二十格內，牠回來走在前頭兩步當狐燈：
    - 三格內照得遠一成三五（`lightK`）；
    - 燈帽滅了也照兩格半（`lightMin`；`game.js` 的 `lightRadius()` 多一個 `ch2.lightMin()`）；
    - 打不得（`spare`）。
  - 東北的玄狐從此不學燈、不撲、不掃，近了就讓開（`back.js` 的 `foxAct` 先問 `CH2_CORNERS.foxAct`）。
- **西南「反字」**：
  - 人到西南的結六十格內，結那一洞離結最近、挨著地的一格「壁」換成「銘」（`ev.swAt`）。`drawLit` 照燈照得到時畫左右相反的「銘」，讀過畫正的。
  - 面向它按 E：沒有拓片只提示；有拓片就用掉一張、交情 +1，說話視窗裡是正過來的字，引〈天文訓〉「日冬至，日出東南維，入西南維」。之後可重讀。
- **東南「退潮」**：
  - 結那一洞三格半內的黑水跟著地上的潮（`World.tideLow()`）：退潮成泥、漲潮回黑水（`ev.seCells`；別的字不動）。
  - 頭一回退潮露出「漂」（`ev.seDrift`）：E 拾起，鮫珠一、麻六，交情 +1，一次。
  - 退潮時東南的玄蛇只纏得到一格、纏一半久（`seLow()`，`back.js` 的 `snakeAct`）。
  - 頭一回看到退潮跳一張說明（引「地不滿東南，故水潦塵埃歸焉」）。
- **丙「斗柄指維」**：立春、立夏、立秋、立冬那一節（`CAL.term().k` 0、6、12、18，`DOU`），那一角的長明株（沒長成畫在結上；西北畫在地縫）外面多一圈慢慢呼吸的光，只是畫面。
- **后土、噎鳴與見聞錄**：
  - 后土照做的先後各說一回（`houtuLines()`）；
  - 噎鳴說斗柄指哪一維、引〈天文訓〉（裡頭那一層『』），到過東南以後也報地上的潮（`yemingLines()`）；
  - 見聞錄「幽都」多一段「四角的小事」，只寫做過的（`journal()`）。
- 新的字：「銘」（反字）、「漂」（漂來的東西），英文、日文名在 `EN.add`／`addJa`。
- `index.html` 在 `ch2/kin.js` 後面載 `ch2/corners.js`；`ch2/README.md` 補上 v0.10.4 以後的檔。
- 冒煙測試加七項：狐報德、斃了壓著的狐、反字、退潮、斗柄指維、后土與見聞錄、網頁版不出來。v0.10.11 玄蛇那一項原本在正午量（正好退潮），這一版起退潮時纏得近，改成在漲潮時量兩格、兩息半。

## v0.10.23 成就「幽都」十五個、魔物誌「幽都」八張（使用者定：照提案十五個、遇到就翻開；`docs/DAILY.md`〈一百七十四〉）
- 新檔 `ch2/ach.js`（`window.CH2_ACH`：`LIST`、`GROUP`、`COND`、`CODEX`、`tick`、`scan`、`killed`、`note`）。
- **成就「幽都」一組十五個**，排在「隱藏」前面，代號 `YD_` 開頭（Steamworks 的 API 名）：
  - YD_DOWN 幽都、YD_TUBO 伏土伯、YD_ROOT 根路、YD_KNOT 繫維、YD_KNOTS 斡維、YD_TREE 長明、YD_TREES 四隅皆明、YD_YEMING 數日子的人；
  - YD_BAODE 報德、YD_TUO 拓、YD_TIDE 退潮、YD_TOU 透、YD_DUAN 斷；
  - 隱藏的 YD_FAN 翻、YD_OMEN 不祥。
  - 中英日三份，隱藏的帶提示。
- **條件都看存檔**（`p.ch2`），每一息掃一次（`CH2_ACH.tick` → `scan`）；舊存檔讀進來也補得上。存檔多記四個數：
  - `tuboN`、`yanN`：`back.js` 的 `kill()` 先呼 `CH2_ACH.killed`；
  - `rootN`：`rootTo`；
  - `fanN`：`endApply` 的「翻」，經 `CH2_ACH.note`。
  - 照第一章的規矩不給好處、測試格拿不到。
- `src/ach.js`：
  - `ACH.add(list, group)` 加一組（放在「隱藏」前面）；
  - `KEEP`／`keep()`：沒裝第二章時，讀到的 `YD_` 紀錄照樣留著；
  - `count()` 只數認得的；
  - `GROUPS` 的一組可以帶第五欄（開了沒的函式），`html()` 沒開就只寫組名、「0／15」與「下到紙背以後才看得見」。
  - 「幽都」這一欄看這一局到過紙背（`p.ch2.been`）或拿過 YD_DOWN。
- **魔物誌「幽都」八張**（`CH2_CODEX`，`game.js` 載入時併進 `CODEX` 與 `CODEX_GROUPS`）：
  - 土伯、玄狐、玄豹、玄蛇、拓、蠹、玄虎、玄鳥。
  - 照「初見」（`p.creatures`）頭一回遇到就翻開；到了紙背，見聞錄的魔物誌就打開。
  - 這一局沒下去過只列第一章的十二張（`codexList()`，分頁的數字也照它）。
  - 「博物」照舊只算第一章的十二張；`GN` 多「幽都」的英文組名。
- 小印與圖示：
  - `scripts/ach-art/make-glyphs.cjs` 另寫 `ch2/ach-glyphs.js`（十五個字的字形，跟著第二章走）；
  - `scripts/make-ach-icons.mjs` 載第二章的兩個檔，產 `assets/achievements/YD_*.png`（三十張，單純的墨字），更新 `docs/ACHIEVEMENTS.md`。
- `index.html` 在 `ch2/corners.js` 後面載 `ch2/ach-glyphs.js`、`ch2/ach.js`。
- 冒煙測試：
  - 加六項：一組十五個的樣子、照存檔的狀態解鎖、測試格拿不到、沒裝第二章時 `YD_` 留著、沒下去以前整組蓋著、魔物誌八張遇到才翻與沒下去只列十二張；
  - v0.9.54、v0.9.59 兩項改成「第一章五十二個，裝了第二章另加 `YD_` 一組」（v0.9.59 量見聞錄的小印，那一組還蓋著時不算）；
  - `smoke-noch2.mjs` 加一項：沒有第二章時五十二個、沒有「幽都」組、`YD_` 紀錄留著不算。

## v0.9.139 面板捲動時，字消失在內框（第一章 `ch1`，合進 `main` 是 v0.10.24；使用者定）
- 使用者看了見聞錄捲下去的截圖：「包括整個遊戲遇到這類介面都要這麼改：滾動上方的字消失在內框而不是外框」。
- 原本 `.panel` 的外框是兩點的 `border`，內框是 `outline: 1px; outline-offset: -8px`：內框只是畫在上面，捲動的字從它底下過去，到外框才切掉。
- 改成框寬八點，外框兩點、內框一點（離外緣七到八點，位置與顏色照舊）一起用 `border-image` 畫（`--frame`，一張 17×17 的 SVG，切 8；拓本那一張 `.panel.readpanel.rubbing` 的外框照舊是 `#4a4238`）。捲動的盒子切在框的內緣，正好是內框那一線；拿掉 `outline`。
- 框從兩點加到八點，凡是量在框裡的都少六點，版面一點不動：
  - `.panel`、`.panel.mapwrap`、`.panel.readpanel`、`.panel.title`（兩處）、`#savepanel .panel`（兩處）的 `padding`；
  - 起始頁右上角的聲音開關 `#start .soundrow`（兩處）；
  - 生存之道頂上黏著的檢索列 `#help .helpfind`（`top`、`margin`、`padding`）。現在它橫過去到內框為止，不再鑽到內框底下。
- 量過：桌面 1280×720 與 iPhone 13 橫拿，起始頁、存檔、見聞錄、製作、地圖、生存之道、暫停，面板的大小、內容的位置、能捲多遠都跟原本一樣（生存之道在手機上的長短差，是 `main` 那一份多一條第二章的條目，不是版面）。
- 冒煙測試加一項：見聞錄捲下去，框是八點的 `border-image`、沒有 `outline`，捲動的盒子從框的內緣算起（`clientTop` 八點），捲上去的標題正好跨在那一線上被切掉。（Chromium 的 `elementFromPoint` 不看捲動盒子的切法，兩線之間點下去照樣點到標題，所以不拿它量。）

## v0.10.24 合進第一章 v0.9.139（`ch1`）：面板捲動時，字消失在內框
- 內容同 v0.9.139；`GAME_VER` 照 `main` 往上加。合併時只有版號那一行與這份紀錄要手合，`style.css`、冒煙測試自動合進來。

## v0.9.140 共工：海、空的顏色加深，人間宗師出招再快、隕石再多，久未受傷就回血；工具耐久、燈帽上調；手柄挑囊上下換排（第一章 `ch1`，合進 `main` 是 v0.10.25；使用者定）
使用者在測試服第六格打共工時陸續提的八件，一版做完。

- **海共工的顏色太淡**（使用者：「海共工的顏色太淡了」）：
  - **原因**：v0.9.137 的字發光，白天在朱紅的「共」上再疊一層近白的薄荷色（`#c4f7ec`），只是把字洗白，白天看起來是一團淡淡的灰綠，潛在地裡的朱髮也幾乎看不見。陸的「工」疊的是橘紅，所以不淡。
  - **改法**：
    - 海相的「共」本身改成深青（`render.js` 的 `GONG_SEA_INK` `#14625b`）；
    - 發光的筆畫色白天是飽和的青（`#1f9e8c`），入夜照 `this.dark` 漸漸混成淺青（`#a8f3e6`，`hexMix()`；`GONG_GLOW` 多兩欄：白天的色、朱髮白天的色）；
    - 朱髮「彡」白天照舊朱紅，只有外面那圈青光。
- **空共工也淡**（使用者：「空共工顏色也比較淡」）：同一個原因（朱紅「天」上疊近白、還是半透明）。照海的做法：
  - 倒懸的「天」深靛（`GONG_SKY_INK` `#2a3760`）、不再半透明；
  - 白天發光是飽和的藍（`#4a63a8`），入夜照舊冷白（`#f6f8ff`）；朱髮白天朱紅。
  - 海與空命剩三成起照舊整個人變黑紫，共工影照舊。陸、本相的顏色不動。
  - 截圖比對過白天、夜裡、黃昏、潛在地裡、本相轉海與轉空。
- **人間、宗師出招再快**（使用者：「人間和宗師難度下，共工攻擊頻率再加快25%/60%」）：
  - `DIFF.normal.gongPace = 1.25`、`DIFF.hard.gongPace = 1.6`。`Entities` 多一個 `gpace(g, v, e)`：先照 v0.9.137 除 `bossPace`，是共工本人就再除 `gongPace`。
  - 共工的六招都改用它：隕石、頭觸、力壓千鈞、星移斗轉、陸相的拖、海相潛下去。
  - 合起來人間是原本的 1.4375 倍、宗師 2.08 倍（例如十三息的冷卻：人間 9.04 息、宗師 6.25 息）。
  - 不動的：預警多長、換模式；初履、逍遙；立極的共工影（只照 `bossPace`）。
- **隕石再多**（使用者：「陸共工砸隕石數量人間和宗師分別漲到五顆和六顆」）：`DIFF.normal.meteorN = 5`、`DIFF.hard.meteorN = 6`（v0.9.137 是四、五顆，初履、逍遙三顆）。立極卷的說明補上「人間五顆、宗師六顆」（中英日）。
- **久未受傷就回血**（使用者：「共工在60/45/30/15息之內沒收到傷害就開始每秒1/1.2/1.5/2%總血量回血」）：
  - `DIFF.*.gongIdle`（逍遙 60、初履 45、人間 30、宗師 15 息）、`DIFF.*.gongRegen`（0.01、0.012、0.015、0.02）；`Entities.gongRegen(e, g, dt)` 在 `gongTimers` 開頭跑。
  - 傷從哪裡來都算（刀劍、彈弓、神兵、雷、台……）：每一回看命有沒有比上一回少（`e.hpSeen`），少了就從頭算（`e.hurtAt`）；回上去的不算受傷。立極的共工影不回。
  - 回血時命條上寫「久未受傷，回血中」，命條尾巴泛綠、一明一暗（`#bossbar.regen`）。
- **工具耐久上調**（使用者：「神兵耐久度上調到240，石鋼鎢鋼的所有工具耐久度增加10/15/25點」）：
  - 神兵三件 199 → 240；石具六件（刀鎬鋤劍斧戈）40 → 50；鋼具 56 → 71；鎢鋼具 112 → 137。曜刃、彈弓、陶器不動。
  - 舊存檔裡用過的照比例補（`DUR_OLD`、`durUp()`，跟 v0.9.107 孤帆的做法一樣，滿的還是滿的；沒用過的本來就照新的）：具欄、囊、船艙、櫃、地上的小囊與荷包、搬家那一包。`main` 那邊 v0.10.25 以前的存檔也補。
  - 寫著舊耐久的地方都改了（中英日）：鋼具與鎢鋼具的說明、鍛鋼具鍛鎢鋼具的配方說明（原本寫「耐久是石具的 140%」「耐久 200%」，現在不是倍數了，改寫實數）、生存之道的「鋼與鎢鋼」與三件神兵、`docs/SPEC.md`（重產資料表、改寫規格段落）、`CLAUDE.md` 那一行。
  - 試玩那一份生存之道「膽氣」的雜湊換新（試玩那一份沒有神兵的字，內容不動）。
- **燈帽的壽命**（使用者：「燈帽的壽命增加到899/1899」）：
  - 這一版（第一章）：一根蠟燭 500 → 899 息（`HAT_FUEL`、`ITEMS['燈帽'].fuel`）。1899 是第二章升級過的燈帽，在 `main`（v0.10.25）改。
  - 舊存檔剩的蠟燭照比例補（`hatUp899()`，×899/500，滿的還是滿的）：身上、囊、櫃、地上的小囊荷包、搬家那一包。
  - v0.9.61 那一次補（400 → 500）原本寫 `HAT_FUEL / 400`：`HAT_FUEL` 一改，v0.9.61 以前的存檔會被乘兩次。改成照當時的字面 500，再接這一版的 ×899/500。
  - 寫著五百息的地方都改了（中英日）：燈帽說明、配方說明、續蠟燭的兩句、生存之道的「魄」「日夜」，連試玩那一份（兩條的雜湊換新）。
- **手柄挑囊上下換排**（使用者看著選裝備的畫面：「這種模式下左旋鈕上下左右都可以切換」）：
  - 原本選裝備時 ↑ ↓ 跟 ← → 一樣，是在這一類裡一格一格往前往後。囊有好幾排時，↓ 只是下一格，不是下面那一格。
  - 現在挑囊時 ↑ ↓ 換到上一排／下一排，照畫面上的位置挑最近的那一格（`game.js` 的 `padBagRow()`，`pad.js` 在「囊」這一類的 ↑ ↓ 叫它）。到頂、到底就不動；整個囊只有一排時照舊往前往後一格。
  - 別的類（身上、具、船艙）不變。
- 冒煙測試：
  - v0.9.137 字發光那一項改成另記發光那一層；舊耐久、舊隕石數、燈帽五百息的十幾項照新的數改。
  - 加九項：海相顏色、命剩三成黑紫、`gongPace`、回血的規則、回血時的命條、耐久的數與舊存檔照比例補、燈帽舊存檔照比例補（含 v0.9.61 以前的不會乘兩次）、囊好幾排時 ↑ ↓ 換排。

## v0.10.25 合進第一章 v0.9.140（`ch1`）：共工、耐久、燈帽、手柄挑囊；第二章升級過的燈帽 1899 息
- 內容同 v0.9.140；`GAME_VER` 照 `main` 往上加。合併時手合的：版號、燈帽那幾行（`main` 有升級過的燈帽 `HAT2_FUEL` 與 `hatMax()`、`hatRefitText()`，照 `main` 的寫法、數字換新）、這份紀錄。
- **第二章的燈帽**（使用者：「燈帽的壽命增加到899/1899」的 1899）：
  - 升級過的燈帽一根蠟燭 1000 → 1899 息（`HAT2_FUEL`）；續蠟燭那句、下到紙背那段說明（中英日）照改。
  - 第一次下去時升級（`ch2/back.js` 的 `hatUpgrade()`）改成照兩種燈帽的數換算（899 → 1899），不寫死 500／1000。
  - 舊存檔：v0.10.25 以前存的、已經升級過的，剩的蠟燭照 ×1899/1000 補（`hatUp899()` 的上限改用 `hatMax()`）；還沒升級的照第一章 ×899/500。工具耐久的補同 v0.9.140（`main` 的 v0.10.25 以前也補）。
- 冒煙測試：v0.10.0 燈帽升級那一項照新的數改（250 → 528.09、上限 1899、續蠟燭說一千八百九十九息）；在紙背死了先回地上那一項，原本查燈帽剩 490–500，照新的升級改成剩 518–528.09。
- 使用者說紙背的「壁」應該打不碎。這一版查了：徒手、鎢鋼鎬、九閽鳴雷、燭龍焚溟面向壁按 E 都是「拿不了石壁」，壁不在撞得壞的（`RAMMABLE`、`WALL_HP`）裡，蠹也不吃壁。重現不出來，先沒改程式，請使用者說是怎麼碎的。

## v0.9.141 扔、字塊介紹、存檔輕封（第一章 `ch1`，合進 `main` 是 v0.10.26；使用者定，取捨寫在 `main` 的 `docs/DAILY.md`〈一百七十五〉）

- **扔**（使用者：「物品欄應該有個扔功能 要同時按三格鍵盤鍵或手柄鍵」；問過以後定：擱在腳下成小囊、「選中後介面蹦出選擇扔掉多少，右搖桿撥動選擇數量。小囊過19天後自動消失」、鍵是 Ctrl＋Shift＋Backspace／L1＋R1＋Y）：
  - 扔的是囊裡選中的那一格。三鍵一起按才開（Backspace 單按、只加 Ctrl 都不算），免得手滑。
  - 開出一個小框（`#toss`，加進 `PANELS`，開著時遊戲停）問扔幾個，一開始是全部：
    - 鍵盤 ← → 一個、↑ ↓ 十個、Home／End 一個與全部，Enter（或 Y、空白）扔、Esc（或 N）不扔；滑鼠可以拖、點 − ＋。
    - 手柄撥右搖桿：左右一個、上下十個，按著不放會連調（三百八十毫秒後每七十毫秒一下）；A 扔、B 不扔。這一框裡右搖桿不捲面板。
  - 一格一件的東西（帶耐久的工具、裝著東西的櫃、船、油包）整格扔，不問數量。
  - 扔的擱在腳邊的小囊「囊」：身旁已經有扔出來的小囊就併進去，不然找兩格內一塊空地（不碰荷包、別的小囊、地標、碑、水、灘）。在水上、腳邊沒地方都扔不了，會說一聲。
  - 小囊十九日沒撿就連東西一起散，地面回到原本的樣子；撿走了、換了字就不再記（`TOSS_DAYS` = 19，`world.tossed`：鍵 → `{ until, was }`，跟著存檔；`tossTick()` 每息跟荷包一起看）。
  - 函式：`openToss()`、`tossShow()`、`tossSet()`、`tossStep()`、`tossYes()`／`tossNo()`／`closeToss()`、`tossWhole()`、`tossSpot()`、`tossLeft()`。手柄：`pad.js` 世界裡 L1 R1 都按著時 Y 叫 `openToss()`；L1 R1 一起按著，放開時不換物品、不跳大類（`S.lrDone`）。
  - 生存之道「囊」一條補一句（中英日）。
- **字塊介紹**（使用者：「滑鼠或者手柄指向的那個字塊超過10秒，字塊旁邊顯示字塊介紹」）：
  - 指著同一個字塊十息（`ZI_WAIT`），旁邊浮出它的名字與介紹（`#zitip`，用這個語言的 `flavor`／`enFlavor`／`jaFlavor`）。換了別的、指到空處就收起來、從頭算；停著（面板開著、暫停）也收起來。
  - 滑鼠：指著囊、具欄、身上的格子，或地上的一格（`render.js` 記下 `view` 的位移與格寬，好從滑鼠位置算是哪一格）。手柄：選裝備時是框紅的那一類裡選著的那一格（囊、具、船艙；身上六格是那一格本身，空的沒有；山海衣開關沒有），走路時是面前那一格。
  - 函式：`ziTarget()`、`ziTick()`（`frameStep` 每幀叫）、`mouseSlot`（`#bottom .slot, #worn .slot` 的 mouseover）。
- **存檔輕封**（使用者問：「玩家豈不是可以通過竄改存檔來完成作弊麼」；說明 2026-11-23 定的「單機改檔不防、世界榜只做合理性檢查」以後，使用者選加一道輕封）：
  - 存檔多一欄 `seal`，放在最後：照存檔其餘的內容算（`SEAL_SALT` + `JSON.stringify`，`sealHash()`；不算 `seal` 本身與搬格子記的 `backup`）。`save()`、換難度重寫存檔時封上（`Game.sealStr()`）。
  - 讀檔時驗（`Game.sealBad()`，在 `tame()` 改字之前）：封對不上，或是這一版以後存的卻沒有封（`Game.sealNew()`：v0.9.141、`main` 的 v0.10.26 起），就當手改過。以前的版本存的沒有封不算。
  - 手改過的照樣能玩，只是這一局記成 `edited`（跟著存檔，存了再讀還在）：讀進來時跳一句「存檔改過」；這一局拿到的成就照記在本機（記上 `edited`），不報給 Steam、開遊戲補報時也跳過（`ach.js` 的 `unlock()`、`sync()`）；龍虎榜照上本機的榜（記上 `x`），不報 Steam 世界榜、補報時挑沒有 `x` 的最快一局（`lhbSteam()`、`lhb.js` 的 `sync()`；`clean()` 讀檔時留著 `x`）。
  - 這只是一道輕封：鹽在程式裡，有心的人照樣算得出封。擋的是隨手改數字。冒煙測試開頭把它關掉（`g.sealOn = false`，測試常把存檔改了再讀），封的測試自己開。
- 冒煙測試加十二項：扔的三鍵與數量、擱在腳邊、整格扔併進同一個小囊、Esc 與水上、存檔與十九日散與撿走不記、手柄 L1＋R1＋Y 與右搖桿、字塊介紹（滑鼠指格子與地上、九息不出、停著收起、手柄選裝備時照框紅的那一類、走路時面前那一格）、封的算法、手改過的存檔（提示、成就不報、存了還記著）、龍虎榜不報。
- 整套測試時，畫面一幀拖得很長，測試放開右搖桿那一下被擠到下一幀之後，數量多連調了一下。手柄扔那一項改成照扔之前實際的數驗，遊戲本身不動（真的按住本來就該連調）。

## v0.10.26 合進第一章 v0.9.141（`ch1`）：扔、字塊介紹、存檔輕封（使用者定，`docs/DAILY.md`〈一百七十五〉）
- 內容同 v0.9.141；`GAME_VER` 照 `main` 往上加。合併時手合的三處：
  - 版號；
  - `tossTick()` 跟荷包一起每息看——`main` 那一行另有紙背不算魔王地界（`if (!this.under()) this.bossTick(dt)`），兩樣都留；
  - `saveObj()` 的 `edited` 一欄。
- 紙背也扔得了：`BackWorld` 繼承 `World`，扔的小囊記在紙背那一張的 `tossed`，跟著存檔的 `back.world` 存讀（實測過：紙背扔四個木、存、讀回來還在）。

  十九日照同一個鐘。在哪一張紙上就看哪一張的期限（跟荷包一樣）；回到那一張時，過了期限的照樣會散。
- `docs/DAILY.md` 多三節：
  - 〈一百七十五〉扔、字塊介紹、輕封的取捨。照實寫了輕封擋不住的三條，最大的一條是 `xieyi.ach`／`xieyi.lhb` 本身沒封。
  - 〈一百七十六〉不周山盆地加一圈淡光（提案，待定）。
  - 〈一百七十七〉紙背的指引（提案，待定）。

## v0.9.142 不周山的燐、衝榜、成就與龍虎榜也封（第一章 `ch1`，合進 `main` 是 v0.10.27；使用者定，`main` 的 `docs/DAILY.md`〈一百七十六〉〈一百七十八〉）

- **不周山的燐**（使用者問「不周山中心周圍一圈看看合不合適加一圈淡光之物或者燈？」，看了對照圖選〈一百七十六〉的乙）：
  - 斃了共工以後，天柱下的碑四周離碑六格點起八點「燐」（`PHOS_N` = 8、`PHOS_R` = 6，`placePhos()`）：斃的那一刻與立碑一起；斃過共工的舊存檔讀進來也補上。點過一回就記在 `p.phos`（跟著存檔），不再補——玩家拆了、蓋了都隨他。
  - 「燐」是新字（`DB['燐']`）：走得過、拿不走，照一格半、淡金（`light: 1.6`、`lightC`）；`faint` 表示不算燈：魄照樣靠近（`world.lightNear()` 不認）、霧障不躲（`nearestLight()` 不認），雨也不澆。
  - 說明照《淮南子·氾論訓》「老槐生火，久血為燐，人弗怪也」（照維基文庫對過，字作「燐」）。〈氾論訓〉只把燐列在尋常事裡，跟不周山無關；說成「那一仗留下的」是遊戲接上的，所以寫成「像是」。英文 will-o’-the-wisp；日文名字寫「燐火」（`NAMES_JA`，日文的「燐」也讀成元素名）。
  - 生存之道「地維」那一條補一句（中英日）；試玩剪掉（`scripts/demo/cut.mjs` 的 `LATER_KEYS`、`BLANK_ALL` 加 `placePhos`）。
- **衝榜**（使用者：「龍虎榜上榜加幾個條件：只有該steam賬號通關過一局之後……在創第二個世界號之時就提醒玩家可以選擇衝刺榜上有名，選了這個才能上榜，且這個世界是隨機種子且無法匯入匯出存檔」；問過以後定：通關＝斃過共工、哪個難度都算；只限 Steam 世界榜，本機的榜照舊）：
  - 起始頁「落筆」旁多一顆「衝榜：開／關」（`#btn-rush`），只在這個人斃過共工以後出現（`Game.rushOk()`：成就「立極」`GONG`；試玩沒有）。第一回出現時，起始頁上方那行提醒說一聲（按「知道了」或按過開關就不再說，`xieyi.rushTold`）；上回選的記著（`xieyi.rush`）。
  - 開著時：種子欄停用，島號隨機（不照輸入的、也不照網址的 `seed`）；落筆那行說「島號隨機，存檔不能匯入匯出；斃共工的用時報 Steam 世界榜」。
  - 這一局記成 `rush`（`game.rush`，跟著存檔、也在輕封裡）：
    - 匯出：「匯出存檔」說這是衝榜的局、不能匯出（`Xfer.openExport()`）；
    - 匯入、整包匯入、桌面版 import 資料夾：一律擋（`Xfer.parse()`）；
    - 存到別的格、桌面版的雲端存檔照常；
    - 存檔格上標「衝榜」。
  - Steam 世界榜只收衝榜的局（`lhbSteam()` 加 `!this.rush` 就不報）；龍虎榜每一筆記上 `r`（`lhb.js` 的 `clean()` 留著），開遊戲補報時挑沒改過（`x`）、衝榜（`r`）的最快一局。本機的龍虎榜照舊每一局都記。
  - 渡海接錶（v0.9.105）跟著原本那一局：渡海的錶多記一個 `rush`（`CARRY_CLK_KEY`）。從衝榜的局渡海，新局也衝榜（開關鎖在開、島號隨機）；從不衝榜的局渡海，新局不能衝榜（鎖在關）。這一條是我照「選了才能上榜」推的，使用者看過說保留（2026-11-25），記在〈一百七十八〉。
  - 函式與文字：`Game.rushText(k)`（中英日，試玩剪掉）、`rushState()`／`renderRush()`（起始頁）、`Game.nextRush`（開新局那一刻傳給建構子）。生存之道「龍虎榜」那段補一句（中英日）；世界榜還沒接上的那句改成「接上以後衝榜的局……會補報」。
- **成就與龍虎榜也封**（使用者選「只限世界榜；兩份也封」）：
  - `xieyi.ach`、`xieyi.lhb` 各加一欄 `seal`，寫的時候封上。雜湊是 v0.9.141 存檔用的那一個，搬到 `util.js` 的 `U.seal()` 共用；`disk.js` 比它先載入，另抄一份。
  - 讀的時候封對不上＝手改過：成就每一筆記 `edited`、龍虎榜每一局記 `x`。本機照留，不報 Steam，再封上，記號留著。
  - 沒有封的（以前存的）照收。
  - 桌面版：`disk.js` 合併雲端與本機兩份成就、龍虎榜時，先各自驗封（對不上的那一邊整份記號），合好再封上。原本合併會把封丟掉，那樣手改檔案就繞得過去。
- 冒煙測試：
  - 改了三項舊的：
    - v0.9.104 斃共工報世界榜那一項，改成當衝榜的局斃（燐不在那裡點）；
    - 開遊戲補報那一項的十二筆初履記上 `r`；
    - v0.9.141 補報那一項多一筆比較快、卻沒衝榜的局，查它不報。
  - 加六項：
    - 燐兩項；
    - 成就與龍虎榜的封；
    - 衝榜三項：開關出現的條件與提醒；開局隨機島號、不能匯出匯入、只有衝榜報世界榜；渡海鎖開關。

## v0.10.27 合進第一章 v0.9.142（`ch1`）；紙背的指引（使用者定，`docs/DAILY.md`〈一百七十七〉〈一百七十八〉）
- **合進 v0.9.142**：不周山的燐、衝榜、成就與龍虎榜也封；內容同 v0.9.142，`GAME_VER` 照 `main` 往上加。手合的幾處：
  - 成就：`main` 留著第二章的 `YD_` 規則（`keep()`），讀寫照 v0.9.142 封上；
  - 畫光的顏色：`main` 的 `lightCol`（紙背的字）與 v0.9.142 的 `lightC`（燐）都認；
  - 存檔的 `rush`；燐的 `phos` 存與讀（`main` 存檔那一行是另外寫的，第一輪整套測試查出沒存到，補上）；
  - 生存之道「地維」那一條：`main` 寫到紙背的那一長段裡，插進燐那一句（中英日）。
- **紙背的指引**（使用者：「紙背世界缺少合適的指引 玩家容易迷茫到底要幹什麼」；看了〈一百七十七〉選甲、乙、丁），只給方位與大約多遠，確切位置要到過才標：
  - **甲、幽都帖**：見聞錄「幽都」頁，還鬆著的維寫「在你的西南方，約 1950 格」（`whereText()`：一百格以上取到五十格），並寫「先去哪一角都行；燈帽照得不遠，大地圖按『指路』（G）看方位」。這一句只在后土說過四維以後、還有沒繫的維時才有。
  - **乙、紙背的指路**：大地圖在紙背按 G，列的是紙背的地方——地縫、四角的結（后土說過以後，繫上的標「繫上了」）、到過的若木之根（最近的三處），不再列地上的巢穴（`guidePlaces()`，`game.js` 的 `nestKnown()` 在紙背問它）。點一處寫方位與大約多遠（`guideText()`），圖拉大到看得見它（`render.js` 的指路照 `nestKnown()` 找）。
  - **丁、久了沒動靜就提點**：見到后土、繫上維、長成長明株以後三天（`NUDGE_DAYS`）沒有新的進展，后土在根下、或地縫旁的黃獸（該說的都說過以後）提最近那一條還鬆著的維、往哪個方位、大約多遠；一天一回（`nudge()`、`progressDay()`、`st.nudged`）。
- 冒煙測試加三項：幽都帖的方位與距離、紙背的指路與畫圖、三天沒進展的提點（不到三天不說、一天一回、黃獸也會說；照離你最近的那一條驗，地縫在哪一角附近各島不同）。
- `docs/DAILY.md`〈一百七十八〉：使用者對〈一百七十五〉到〈一百七十七〉的答覆與照著做的取捨。其中「渡海接錶跟著原本那一局衝不衝榜」是照「選了才能上榜」推的，使用者看過說保留。

## v0.9.143 整體糾察：命條與衣甲的版面、封與扔的十處（第一章 `ch1`，合進 `main` 是 v0.10.28；`docs/DAILY.md`〈一百七十九〉）

使用者說「請繼續」以後做的整體糾察：先找兩位審查員各自讀程式（不給結論），再一條一條對過原始碼才修。這一版是第一章的部分。

- **命條的位置**（截圖查到的）：
  - 原本大魔王的命條固定離底 168 點：囊用了錦囊、具欄與囊排成兩行時，在 1024×768 的平板上蓋住具欄；手機橫拿時在畫面正中，蓋住人。
  - 改成兩條命條（大魔王、小魔王）收進 `#bottom`、疊在提示那行上面（`#bars`，`column-reverse`：大魔王那條最靠提示），照囊有幾行往上疊；手機上 `#bottom` 縮 .58，`#bars` 放回 1.35 倍（約 .78）。
  - 那樣仍會蓋到人（連頭上半格）或壓到五條、衣甲、觸控的搖桿與鈕時，`placeBars()` 先把大魔王那條挪到上面（`#bars-top`：狀態列與經珠底下，夾在五條與魂環之間，寬由 `--bars-w` 給），還不行再連小魔王的一起挪。有命條時每 0.4 息量一次；量的是版面座標，直拿轉橫（`html.rot`）時把螢幕座標轉回去；人那一格照 `renderer.view` 算（手機上鏡頭中心往上挪，不在畫布正中）。
- **手機橫拿的衣甲**：一列六格比外框寬、置中時左邊伸出螢幕 11 點，又蓋在五條底下「命 100」那行數字上。改成貼左、從 170 點起（`#wornwrap` 的 `top` 與 `align-items: flex-start`）；搖桿的頂不高過 200（`bottom: min(58px, 100vh − 300px)`），高 330 以下的（iPhone SE）搖桿 92 → 84 點、底不碰囊。
- **審查報告十項**：
  1. 試玩存的檔讀進正式版一定被當成手改過：建構子裡 `movePaper()` 先改了 `save.world`，`load()` 才驗封。改成搬紙之前先驗（`this.sealPre`），`load()` 用那個結果。
  2. 整包匯入把每一條成就都記成改過：原本把這裡整份的封留在併過的 `got` 上。改交給 `ACH.mergeIn()`、`LHB.mergeIn()`：來的那一份照它自己的封驗，併好再封。
  3. 別的分頁接手後，匯出眼前這一局沒有封（`Xfer.pack(n, obj)`）：現在封上。
  4. 封拿掉就能繞過：
     - **成就改成一條一封**（每一條帶 `k`，`kOf()`／`vet()`）：改了哪一條只記那一條；v0.9.143 起拿到的沒有自己的封算改過（`sealedEra()`），以前的照收並補封；v0.9.142 整份的封只在讀舊檔時看。桌面版 `disk.js` 的 `achMerge` 只併、不再整份封。
     - **龍虎榜照舊整份封**（刪掉一局的時鐘也要看得出來），另加：這一份裡有 v0.9.142 以後記的局卻沒有封，整份記 `x`（`vet()`、`disk.js` 的 `stripped()`）。
     - **衝榜的存檔沒有封就是改過**（`Game.sealBad`：衝榜 v0.9.142 才有，那時起的存檔都帶封）。
  5. 渡海洗掉「改過」：帶走的錶多記 `ed`，膽氣（`xieyi.carry` 的原字）與錶一起封（`Game.carrySeal()`）；寫的那一段抽成 `carryOut()`。新局讀到 `ed` 或封對不上就算改過；沒有封的（以前渡的海）照收。
  6. 扔一部分丟了欄：分出去的照帶著原本的欄（菜的成色 `q`、果與五穀一顆一顆的日數 `ds`，扔陳的）；併進小囊時成色不同不併、日數跟著併。
  7. 站在田裡扔，小囊擱在苗上抹掉種下的穀：`tossSpot()` 不擱在田、苗、秀、稻上（照狼擺鹿那樣）。
  8. 遊戲替你擱的東西（囊滿時、床邊那一包）併進扔出來的小囊、十九日後跟著散：`dropSack()` 不併進扔的小囊，也不擱在田上；併的時候成色、日數同 6。
  9. 手柄先按住 L1 過了長按（跳到吃的）才按 R1，扔的是跳過去的那一格：湊成 L1＋R1 時把選著的放回按下去以前那一格（`pad.js` 的 `S.preJump`）。
  10. 舊版的分頁寫回成就時留著舊的整份封，下回讀就整份記成改過：一條一封以後不再有這個問題。
- 「字塊介紹沒有說明的字」查過：地上的字與東西都有說明（第一章 128 個字、147 樣東西），沒有缺。
- 冒煙測試：v0.9.142 封的那一項改成一條一封的說法；加五項：命條與衣甲的版面（六種畫面 × 開局的囊／滿囊＋小魔王）、試玩存檔搬紙與渡海的封（另開一頁真的建一局）、整包匯入與拿掉封、接手後匯出與渡海寫的封、扔一部分與田與小囊；手柄一項。

## v0.10.28 合進第一章 v0.9.143（`ch1`）；第二章的整體糾察八項（`docs/DAILY.md`〈一百七十九〉）

- **合進第一章 v0.9.143**：命條與衣甲的版面、封與扔的十處（見上一節）。`GAME_VER` 留 `main` 的往上加。成就一條一封的分界在 main 是 v0.10.28（`sealedEra()`），龍虎榜「封被拿掉」的分界是 v0.10.27。
- **第二章審查報告八項**（審查員只讀程式；每一條都對過原始碼再修）：
  1. 讀檔以後紙背會下雨：`BackWorld` 不下雨靠 `nextRainAt = Infinity`，存檔時變成 `null`，`World.restore()` 讀回來換成一個日子，一兩天後紙背起雨、燈被澆壞（逍遙也會，因為 `lampSafe` 只設給地上那一張）。`BackWorld.restore()` 讀完再把雨關掉。
  2. 翻紙中讀檔，或人走開四十八格以上再回來，后土、噎鳴不在地縫下（紙背的生靈不進存檔，`houtuTick()` 只在第一條根下重生）。翻紙中照 `flipGather()` 叫回地縫下。
  3. 翻紙中死在紙背，翻紙條一直掛在地上的畫面頂端：`switchTo()` 換面時叫 `flipBar()`。
  4. 黃獸兩格內的 E 一律被攔下來說話（面向地縫爬不上去，翻紙中頂不住）：黃獸併進后土、噎鳴那一套（面向他，或在他身旁、面前沒有可取的東西才說話）；面向地縫一律是爬（翻紙中是頂）。
  5. 「翻」的字幕說「一回神，你又站在地縫旁」，人卻停在原地：`endApply('fan')` 把人送回地縫旁（`landing('back')`）。
  6. 翻紙中、「斷」以後還能重繫維，剪一股再繫回去，膽氣、交情可以一直刷：`tieKnot()` 擋下（各有一句話，中英日）。
  7. v0.10.25 的燈帽 1899、工具耐久換算只換到地上那一張：紙背在 `ch2.load()` 才讀進來，讀完再換紙背的櫃與小囊。
  8. 成就「幽都」的「斃了守結的土伯」舊存檔補不上（`tuboN` 是 v0.10.23 才記的）：照存檔裡記的 `s.tubo` 補。「走過根路」補不上：以前沒記，到過根下又不等於走過根路。
  - 另：東北壓在石下的玄狐，人在切比雪夫四十八格外、直線六十格內時，每一幀被生靈收掉又加回來。改成四十格內才加回來。
- 冒煙測試：加一項（八項裡能在測試裡做出來的：雨、后土噎鳴回地縫下、翻紙條、黃獸、翻之後的位置、不能再繫、舊存檔的土伯成就）。第 7 項另用一頁讀舊版號的存檔驗過。

## v0.9.144 衝榜的門檻只認自己正式版裡斃的共工、試玩的存檔不衝榜；扔了再撿回來不丟欄（使用者定，`docs/DAILY.md`〈一百八十〉）

使用者 2026-11-25 重述衝榜的規矩：試玩的存檔搬進正式版，預設不上世界榜；要上榜，得先在自己 Steam 帳號的正式版裡斃一次共工（那一局的存檔可以從外面、或從自己的試玩匯入進來），再在正式版裡開新局、不匯入不匯出。另問：扔掉的東西能不能保留成色、計數。對照程式，大致早就這樣，補三處：

- **衝榜的開關只認沒改過的「立極」**（`Game.rushOk()`）：原本 `ACH.has('GONG')` 連改過的存檔裡斃的也認（記 `edited`、不報 Steam，等於這個 Steam 帳號沒斃過）。改成 `ACH.got('GONG')` 有、而且不帶 `edited`。從外面或試玩匯入、沒改過的存檔裡斃的照算；封對不上的那一條照 v0.9.143 記 `edited`，也不算。
- **試玩的存檔一律不衝榜**：建構子與 `load()` 讀 `rush` 時另看 `demo`（`!!save.rush && !save.demo`）。試玩開不了衝榜，寫著衝榜的試玩存檔只可能是改過的；封也擋得住，這裡再多一道。
- **扔了再撿回來不丟欄**：成色（`q`）、果與五穀每顆的日數（`ds`）、個數 v0.9.143 起就照帶，擱在地上的日子照算（日數記的是哪一日摘、收的，不是放了幾日）。這一版補：
  - 囊滿撿不全時，留在小囊裡的照原樣（`takeBag()` 原本一欄一欄抄，漏了網的加固次數 `rf`、琴的絲弦 `silk`；改成整件抄、只換個數與日數）。
  - 面向地上的小囊，提示寫菜是新穀還是陳穀做的（「小囊（稻飯（新）×3）」）。
- 冒煙測試加三項：扔了再撿回來（成色、日數、個數、擱三日照算、囊滿留下的網與琴）與提示的新陳、試玩存檔寫著衝榜也不衝榜、改過的與封偽造的「立極」打不開衝榜。

## v0.10.29 合進第一章 v0.9.144（`ch1`；`docs/DAILY.md`〈一百八十〉）

- **合進第一章 v0.9.144**：衝榜的開關只認沒改過的「立極」、試玩的存檔不衝榜、扔了再撿回來不丟欄、地上的小囊提示寫新陳（見上一節）。`GAME_VER` 留 `main` 的往上加。
- 紙背扔的小囊走同一個 `takeBag()`，一起修好。
- `docs/DAILY.md`〈一百八十〉：衝榜的規矩一句一句對程式。另記兩件事：
  - **同一台電腦換 Steam 帳號會帶走前一個帳號的成就**：存檔資料夾跟著電腦的使用者走，`ACH.sync()` 報給現在登入的帳號。提案存檔照 SteamID 分資料夾，等使用者定。
  - **扔一部分時扔的是最陳的**：五穀陳了反而好，要不要改，等使用者定。

## v0.9.145 扔的時候照日子、新陳一種一種挑（使用者定，`docs/DAILY.md`〈一百八十一〉）

使用者 2026-11-25：「讓玩家自己挑扔掉的，按不同期限不同小種類來選」（v0.9.144 原本扔一部分時一律扔最陳的，五穀陳了反而好，扔陳穀等於把好的扔了）。

- **照種類挑**（`tossGroups(n)`、`tossLabel()`、`tossRows()`、`tossRow()`、`tossSum()`、`tossEnd()`、`tossPick()`）：選中的東西在囊裡（同名的各格合起來算）有不只一種時，「扔」的視窗改成一種一行，各挑幾個：
  - 果：照摘的那一日分，由陳到新，「14 夜（將醉）」「2 夜」「今天摘的」；
  - 五穀：照收的那一日分，「收了 200 日（陳穀）」「今天收的（新穀）」；
  - 菜：照新穀、陳穀做的分，「新穀做的」「一般」「陳穀做的」。
- 只有一種的照舊只問扔幾個；一格一件的（帶耐久、裝著東西、船、油包）照舊整格扔。
- 操作：↑↓ 換一種、←→ 一個、Home／End 這一種不扔／全扔；點 −、＋、「全扔」；手柄右搖桿上下換一種、左右一個，左搖桿選鈕時選到哪一行就是哪一行。一種都沒挑時「扔」按不下去。
- 挑中的照帶日子與新陳擱進腳邊的小囊（擱的那一段抽成 `tossPut()`，跟原本的扔共用）；從囊裡後面的格先拿，拿空的格收掉。提示寫扔了哪幾種各幾個。
- 版面：`#toss-rows`（`index.html`）、`.toss-rows`／`.toss-row`（`style.css`）；矮畫面（高 500 以下、直拿轉橫）收起標題與按鍵說明，那幾行照畫面高度捲，「扔」「不扔」留在畫面裡。
- 生存之道「囊」那一條中英日加一句（日子、新陳不一的，一種一種挑）。
- 冒煙測試加一項：果三種、菜三種各挑幾個（鍵盤與點鈕），沒挑時 Enter 不扔，扔下去的日子與新陳、留下的對得上，只有一種的照舊。

## v0.10.30 合進第一章 v0.9.145（`ch1`；`docs/DAILY.md`〈一百八十一〉）

- **合進第一章 v0.9.145**：扔的時候照日子、新陳一種一種挑（見上一節）。`GAME_VER` 照 `main` 往上加。
- 紙背扔的東西走同一套（果與五穀、菜在紙背也一樣分種），第二章不另做。
- `docs/DAILY.md`〈一百八十一〉：怎麼分種、操作、手機版面的取捨。〈一百八十〉第二節問的「扔一部分扔最陳的」照使用者答的改了。

## v0.9.146 桌面版的存檔照 Steam 帳號分（使用者定，`docs/DAILY.md`〈一百八十二〉；main 是 v0.10.31）

使用者 2026-11-25 答〈一百八十〉缺口一的兩問：Steam 沒開著時「放第一格」；舊存檔交給第一個登入的帳號「可以」。原本桌面版一台電腦（一個系統使用者）只有一個存檔資料夾、一份 localStorage：換一個 Steam 帳號開遊戲，看到的是前一個帳號的存檔與成就，`ACH.sync()` 還把這些成就補報給現在登入的帳號，「立極」也在裡面、衝榜的開關跟著打開。

- **`desktop/acct.js`**（新檔，只用 fs 與 path）：`pick(userData, steamId)` 定這一回用哪一格，回 `{ id, dir, backup, partition, mode, sweep }`：
  - 存檔資料夾 `saves/<64 位 SteamID>/`、備份 `saves-backup/<SteamID>/`；
  - 第一個在這台電腦登入的帳號（記在 `userData/steam-first.json`，不在 saves 裡、不上雲）用預設那一份 localStorage，升級前的存檔就在裡面；別的帳號各用一個 `persist:steam-<SteamID>` 分區，成就、龍虎榜、設定都各自一份；
  - `mode`：`first`（第一次有人登入）、`first-again`、`other`、`offline`（Steam 沒開：放第一格，就是第一個登入的帳號那一格）、`legacy`（這台電腦還沒有人用 Steam 登入過：照舊用 `saves/` 本身）；
  - `sweep(userData, id)`：把 `saves/` 本身留下的 `.sav` 搬進第一個帳號那一格（第一次登入、之後用預設 localStorage 的每一回都收）。那邊已經有同名的檔（Steam Cloud 帶來的）就不蓋：這邊那份抄進 `saves-backup/<SteamID>/` 再刪，開機時 `src/disk.js` 照存檔時刻比、成就與龍虎榜兩邊併（跟原本雲端對檔同一套）。搬不動的留著，下回再搬。
- **`desktop/main.js`**：`acctInit()` 在 `steamInit()` 之後讀 `steam.localplayer.getSteamId().steamId64`；`SAVE_DIR()`／`BACKUP_DIR()` 照 `ACCT`；`BrowserWindow` 的 `webPreferences.partition` 照 `ACCT.partition`；新 IPC `disk:acct` 回 `{ mode, steam }`（不給 SteamID 本身）。`XIEYI_TEST_STEAMID` 只給冒煙測試：Steam 沒開時假裝這個帳號登入，Steam 開著時不看它。
- **`desktop/preload.js`**：`XIEYI_DISK.acct()`。
- **起始頁「存檔」**（`src/game.js` 的 `acctText()`，接在 import 資料夾的說明前面）：Steam 開著時說「同一台電腦上，每個 Steam 帳號的存檔與成就各自一份」；沒開時說「Steam 沒開著：這一回記在這台電腦第一個登入 Steam 的帳號那一份」。網頁版、還沒有人登入過的桌面版不說。
- 生存之道「存檔」那一條中英日加一句（試玩那一份 `scripts/demo/help.mjs` 同一句，換了雜湊）。
- `docs/STEAM-RELEASE.md` 5.2 與 B6、B6a：Auto-Cloud 的子資料夾改寫 `xieyi-shanhai/saves/{64BitSteamID}`（Valve 的〈Steam Cloud〉文件頁 Auto-Cloud 一節：Subdirectory 那一欄可以用 `{64BitSteamID}`、`{Steam3AccountID}`，例子 `SavesDir/{64BitSteamID}`；這一版讀到原文）。`WinAppDataRoaming` 也對過了；Root Override 怎麼帶代號、Steam 沒開時怎麼同步，文件頁沒寫，記在那一節。
- `desktop/smoke.mjs` 加十一項：先不開 Electron 直接試 `acct.js`（沒人登入過、第一個登入搬舊檔與撞名的雲端檔、別的帳號、Steam 沒開放第一格並收散檔、壞的 SteamID 當沒開），再真的開 Electron 走一遍：第一個帳號接手舊存檔與成就、「存檔」裡那句話、第二個帳號從空的開始且看不到第一個帳號的成就、第二個帳號的存檔寫進自己那格不動別人的、Steam 沒開打開第一格並說一聲、第一個帳號再登入照舊。

## v0.10.31 合進第一章 v0.9.146；紙背的石壁打不碎（使用者定，`docs/DAILY.md`〈一百八十二〉）

- **合進第一章 v0.9.146**（`ch1`，PR #276）：桌面版的存檔照 Steam 帳號分（`desktop/acct.js`）；Steam 沒開放第一格；舊存檔交給第一個登入的帳號。見上面 v0.9.146 那一節。
- **石壁打不碎的動畫**（使用者 2026-11-25：「第二章『壁』應該是不可擊碎」「嘗試做一個動畫我看看效果」；原本面向壁按 E 只說「『壁』取不走」）：
  - `ch2/back.js` 的 `gather()`：紙背面向「壁」按 E 走 `hitWall(x, y)`：拿著工具「鏗」、徒手「咚」；第一回多說一句壁是怎麼來的（`p.ch2.wallTold`）。不耗力、不磨工具，壁一格不少。
  - `wallRing(x, y, dx, dy, hard)` 記一下（同一格 `WALL_HIT.gap` 0.25 息內不疊、最多六下），`wallTick(dt)` 推時間；土伯衝撞撞上壁也叫 `wallRing()`（只演畫面）。
  - `wallSound(hard)`：石頭的悶響＋一點碎響；拿著工具另有四個不成倍數的泛音（1240／1835／2610／3390 Hz）。
  - `jig()`：這一幀哪幾格的壁字要挪；正中那格先往裡一頓、再來回震（`WALL_HIT.shake` 0.34 息、`amp` 0.07 格、`hz` 26），三格內的壁照遠近每格晚 `wave` 0.07 息、震得小一點。`src/render.js` 畫地上的字時照它挪（`jig`，平常是 null）。
  - `drawWallHits()`（`drawLit()` 最後）：壁照遠近先後白一下（`glow` 0.34 息）、碰到的那一點一閃、九道火星往人這邊彈回來（徒手是五點石粉）、「鏗」（徒手「咚」）從碰到的那一點上方浮起來淡掉。
- 冒煙測試加一項：紙背面向壁拿鎬按 E，壁還在、沒有開始採、不耗力、鎬的耐久不變、第一回的說法；連按不疊；震從正中那格沿壁傳過去、空地不動；畫得出來；一息後收乾淨；徒手是「咚」。
- 這一版的冒煙測試順帶查出：長明株的紀錄沒有座標時，紙背畫天光那一段（`drawLit()`）整幀丟錯。改成沒座標的跳過。遊戲裡種下的株都有座標，是 v0.10.23 成就那一項測試留下沒座標的株、收尾又沒刪掉；那一項收尾時，原本沒有的 `trees`、`knots`、`yeming` 也一起刪掉。
## v0.9.147 下一步：建議三個方向（開放世界，只是建議）；暫停面板的聲音開關（使用者定，`docs/DAILY.md`〈一百八十三〉；main 是 v0.10.32）

使用者 2026-11-26：「提供一個功能（紙面紙背都要有，按鈕可以考慮設在遊戲介面裡的正上方），建議玩家下一步該怎麼走，同時提醒這是開放世界，這只是建議步驟」；選了「面板列三個方向」、試玩「也加」；另要「暫停介面也加一個聲音開啟關閉 switch」。

- **鈕**：`#btn-next`「下一步」在畫面正上方、狀態列底下（狀態列靠右、字長時橫過正中；`placeNext()` 照狀態列量出 `--next-top`，toasts 跟著往下讓一行，`placeBars()` 挪到上面的命條也排在它底下）。按 I 或點它開合；手柄的指令盤多一項「下一步」。
- **面板** `#nextstep`（加進 `PANELS`，開著遊戲停）：開頭一句「這是開放世界……只是建議」，下面三張卡：最建議的一步（描朱框）、其次要緊的、一件走走看看的事。每張可以按「生存之道裡細看」跳到那一條（`helpIndexOf()`：照中文標題數是第幾條，三份一條一條對應）。
- **怎麼算**（`nextSteps()`，照存檔的狀態，不另記進度）：每一條 `{ id, cat, w, t, d, at, help }`，照 `w` 排；`nextPick()` 取最要緊的、其次的（不是走走看看）、一件走走看看。
  - 活下去：石器（鎬、斧）、吃的（飽低於四十五又沒吃的）、灶、魄來的頭一夜（前三夜起，越近越要緊）、燈、小屋（沒睡過屋裡的床）；膽氣八重以後這幾樣不再壓過主線。
  - 主線：膽氣攢到八重 → 造孤帆 → 渡海登島（試玩：去近島）。
  - 試玩以外（`nextLate()`）：傳送點、玄武、三神獸（蜃珠、虎符、朱羽的做法與方位）、三大魔王（方位、先取經）、共工（不周山的方位）、還願。
  - 走走看看：做釣竿、晴夜觀星、寫生；試玩以外另有《山海經》奇魚、種五穀、馴鷹（`nextSideLate()`）。照日子輪著出。
  - 第二章的建議由 `this.ch2.nextSteps()` 接進來（第一章這一份沒有）。
- 試玩只建議試玩有的：`nextLate`、`nextSideLate` 加進 `scripts/demo/cut.mjs` 的 `BLANK_ALL`，打包時整段剪掉；方法本身在試玩裡也不叫。
- **暫停面板的聲音開關** `#pause-sound-row`：跟起始頁那一組同一套 `data-sound`（`SFX.setMuted()`），連背景聲一起；按 N 也跟著變。
- 按鍵列（`#keys`）與生存之道的按鍵那一條（中英日，試玩那一份換雜湊）加「I 下一步」。
- 冒煙測試加三項：鈕的位置與開合、面板停住遊戲、開頭那一句與三張卡；照存檔換的建議（石器 → 灶、餓了先吃、魄近了燈與屋、八重造船、有船渡海、三大魔王斃了上不周山並寫方位、斃了共工還願、第三張是走走看看）；卡上的「生存之道裡細看」；暫停面板的聲音開關。

## v0.10.32 合進第一章 v0.9.147；下一步的紙背那一半；舊存檔的第二章從頭來；柱畫得跟壁不像（使用者定，`docs/DAILY.md`〈一百八十三〉）

- **合進第一章 v0.9.147**（`ch1`，PR #278）：畫面正上方的「下一步」（I）與它的面板、暫停面板的聲音開關。見上面 v0.9.147 那一節。
- **下一步的第二章**（使用者：「紙面紙背都要有」）：`ch2/back.js` 的 `nextSteps()`，由 `game.js` 的 `nextSteps()` 接進來。
  - 地上：拿到地維、還沒下去過，「順著地維下紙背」（方位與大約多遠）；下去過、第二章還沒了，「回紙背」；斷之後不說。
  - 紙背：燈帽的蠟燭快燒完、身上有血手印（往黑水那一窪的方位）；照第二章的順序挑一條——找第一條若木的根（最近一處的方位）→ 在根下等后土 → 跟后土說話 → 去繫最近那條還鬆著的維（方位、要幾束麻、囊裡有幾束；麻不夠另一條「帶夠麻」）→ 三條都繫上了「接上西北蹏通之維」→ 翻紙中「守紙」；另有種長明株（幾／4）、替噎鳴辦事（辦好了的「回去交差」排前面）；走走看看換成低頭看紙、若華旁捉螢、採菌烤來吃；網頁版到第一條根就說「到這裡為止」。
  - 在紙背時，`game.js` 的 `nextSteps()` 不再說第一章的魄夜、燈、屋、膽氣、船、四方與走走看看（`under`）。
- **舊存檔的第二章從頭來**（使用者：「現有的第二章進度看看能不能先全部退回到翻過紙面之前」；選了「清進度、留物品」）：
  - `CH2_GEN`=1；`Game.ch2ResetRaw(s)` 在 `load()` 一開頭照存檔原文做（趕在本體與第二章碰 `p.ch2` 之前）：`p.ch2` 沒有 `gen`、又有第二章的紀錄（或存檔帶紙背那一張、人在紙背）的，`p.ch2` 只留 `crack`（地縫的位置）、`hat`（升級過的燈帽）、`keep`（沒有第二章時收著的東西），補 `gen`、`reset`；存檔的 `back` 整個拿掉。只補記號、不清的：沒走過紙背的。
  - `ch2ResetPlace(r)`（讀完地上那一張以後）：人在紙背的送回地縫旁；紙背櫃裡、囊裡（荷包照每一檔攤開）的東西裝進地縫旁的櫃（一口 `CHEST_SLOTS` 格，不夠再擺一口；這一份認不得的收在 `keep`）；一張 toast「第二章重新開始」說清了什麼、留了什麼，並提「下一步」（I）。
  - `ch2/back.js` 的 `st()` 一律補 `gen`，v0.10.32 起開始的第二章不會再被清。
  - 不清的：成就（跟著人走）、魔物誌翻開的幽都那幾張、身上與地上的一切。
- **柱畫得跟壁不像**（使用者）：`ch2/kin.js` 的「柱」改舊金色（`G.BACK_INK['柱']` `#d9ac5f`）、小一點（`vis` 0.8）、斜躺著（`tilt` −0.55，`src/render.js` 畫地上的字時照 `DB[ch].tilt` 轉），像斷下來的碎塊，不像直立的灰壁。
- 冒煙測試加三項：下一步在地上、紙背照第二章的順序挑；舊存檔清進度、留物品、搬東西、只清一次；柱的樣子。

## v0.10.33 帶路：黃獸帶到第一條若木的根、后土帶第一條維（使用者選「甲」，`docs/DAILY.md`〈一百八十四〉）
- 新檔 `ch2/guide.js`（`window.CH2_GUIDE`），`index.html` 在 `ch2/corners.js` 後面載；`ch2/README.md` 補一行。存檔記 `p.ch2.guide = { y: { st, i, said }, h: { st, i, said, k, from } }`（`st`：offer／go／wait／done／no／later），路不存，讀檔照紙背再算（`pathFor()`，A* `findPath()`：八方向、斜著不夾牆角、淖算 2.86 格遠）。
- **黃獸引路**：頭一回下紙背、還沒到過若木的根，落地兩息半後右邊那隻黃獸問要不要帶路（`offerYellow()`；「跟牠走」`startYellow()`／「我自己走」`declineYellow()`）。牠從自己蹲的那一格走到離地縫最近的若木十六格外（`GUIDE.stopRoot`），地縫邊只剩左邊那隻（back.js 的黃獸生成 `yellowCells().slice(0, lead ? 1 : 2)`）。你落後六格以上（`GUIDE.wait`）牠就停下來等、說一聲；走了三成說黑水與血手印、六成五說土伯直線衝撞（逍遙說牠只守門）、到了說若華與「土伯守著門，我過不去」（`yellowSay()`），轉身回地縫。你自己先到了根下，牠就不送了。步子 `GUIDE.step` 0.19 息一格（照那一格走得快慢、斜著 ×1.3，跟人走路差不多）。
- **后土帶第一條維**：后土說完四維（「知道了」以後）問要不要帶你去最近的一角（`offerHoutu()`）；麻不夠先不帶（`st: 'later'`，說上去採夠了再來）；網頁版第一段沒有（`canOfferHoutu()`）。跟他去：借根路（不要符紙、不耗力與飽）到離那個結最近的若木根下（`startHoutu()`），他走在前頭到結的十八格外（`GUIDE.stopKnot`）停住，說要幾束麻、留十點力、守結的土伯怎麼引開（逍遙說牠不追人），「你繫的時候，我在這裡看著」（`houtuTeach()`）。繫上了（back.js 的 `tieKnot()` 呼叫 `onTied()`）他說「另外兩角，你自己去」，問要不要送你回他的根下。帶路時他原本那個根下沒有他（`houtuTick()` 不生）。
- **隨時可以不跟**：跟走著的黃獸、后土說話（E）可以說「我自己走／去」（`talk()`）；說過不跟的，再對地縫邊的黃獸、根下的后土說話，先問要不要帶路，也可以「聽牠們說說／說說別的」照舊說話。
- **下一步**（`nextSteps()`，back.js 的 `nextSteps()` 呼叫）：跟著走時最上面是「跟著黃獸走」「跟著后土走」，落後了寫「回去跟著……」與方位；說過不跟的，多一張「請黃獸帶路」「請后土帶路」，「找第一條若木的根」「去繫維」照舊在；后土帶到結前等著的那一條，「去繫維」先指它（`knotFirst()`）。
- 提示列：帶路的黃獸寫「帶你去若木的根下」、后土寫「帶你去繫維」。
- 帶路的身上帶一盞兩格半的淡金光（`GUIDE.glow`；生靈的 `e.glow`，`src/render.js` 在畫生靈以前照它加一盞光，本體不認得是誰）：轉過地道的彎也看得見。
- 被生靈擋了六息就擠過去（人擋著照等）；帶完的往回走，離人十格外收掉（`GUIDE.leave`）；走遠了收掉，人回到四十格內再出來（`GUIDE.respawn`）。
- 冒煙測試開頭關掉（`CH2_GUIDE.off`，不問要不要帶路），加三項：黃獸從問、帶、等、說到放手；不跟也行、回頭再請；后土麻不夠不帶、網頁版不帶、根路、走到結前教、繫上放手、送回根下。

## v0.10.34 退避三舍：跟著引路人走，兇物退開、不攻擊（使用者定，`docs/DAILY.md`〈一百八十五〉）
- `ch2/guide.js`：`SHIELD`（`near` 12、`r` 10、`hold` 16）、`AGGRO`（土伯、玄豹、玄虎、玄蛇、蠹；另加本體 `isHostile()` 認得的）、`shieldKey()`／`shielded()`／`shieldAct()`。黃獸或后土正在帶（`st: 'go'`）、你在牠十二格內，就算在引路人任務中。
- 會主動傷人的生靈：十格內往外退，十到十六格停住、看著你、不過來；
  - 土伯衝到一半收住（`endCharge()`），有血手印也不追；
  - 玄豹不撲（`e.leap`）；
  - 玄虎不嘯（`ch2/kin.js` 的 `hu()`）；
  - 玄蛇纏著的鬆開、不再纏（`coilTick()`）；
  - 蠹不蛀（`ch2/kin.js` 的 `du()`）。
- 你先打牠的（`e.provoked`），挨著還是會還手。
- 后土停在結前看你繫的那一段（`st: 'wait'`）不護：守結的土伯要你自己引開。
- 頭一回有東西退開時說一句「紙背的生靈看見黃獸（后土），都退得遠遠的」（每段一次，`st.shieldTip`）。
- 帶完了（`done`）、說不跟了（`no`）、走到離牠十二格外，都照舊。
- `back.js` 的 `act()` 先問 `shieldAct()`；`tuboTick()` 的衝撞、`coilTick()`、`kin.js` 的 `du()`／`hu()` 各問 `shielded()`。
- 冒煙測試加一項：帶血手印的土伯從三格外退到十格、沒傷到人，玄虎不嘯、蠹不蛀；帶完了土伯照舊追上來咬。

## v0.9.148 審查第一章各項：下一步的建議、介面、觸控（使用者「跟著你的建議走」，`docs/DAILY.md`〈一百八十六〉；main 是 v0.10.35）
外部審查（測試庫 main d6ac755，v0.9.147／v0.10.32）裡屬於第一章的幾條；第二章與清進度的那幾條在 main 的 v0.10.35。合進 main 時照 main 自己往上加。
- **①「砌一間小屋」永遠不消失**：床那格不能走，`houseRoom()` 一律回 null；改看貼著床的屋 `roomBy()`。
- **⑥ 登上玄洲、孤嶼以後「渡海登上別的陸地」不消失**：陸上的地界（`p.zones`，龍淵、洞庭這種水的不算）也算；另記 `p.ashore`（登上本島以外的陸地，孤嶼、小陸塊也算，存檔帶著）。卡上的「四百格」改照 `G.MASS_MIN`；生存之道「群島」條改成一千一百格（舊存檔的紙四百）、試玩 600×600（原本寫 1600×1600）；成就「乘桴」不寫數字。
- **⑦ 宗師的屋擋不住魄**（`ghostRoom` 0）：魄、小屋兩張卡照難度講。
- **⑫ 文字對不上**：
  - 燈帽、火把只把魄逼到六格外、會撲、手上的火把會被吹熄（燈帽吹不熄）；
  - 共工換相四十到六十息（原本寫四五十，中英日）；
  - 英文照既有譯名：Shen、Zaochi、Gudiao、sealed flame、Zhulong’s Sea Fire、Thunder of the Nine Gates、Feather of the Azure Void；
  - 日文「鶴嘴」改「つるはし」、「灯帽」改「灯の帽子」。
- **⑩ 還沒船就建議點傳送點**：有船或登過別的陸地才建議（`nextLate()`）。
- **⑪ 走走看看被標成「最建議」**：走走看看一律標「走走看看」。
- **試玩登上近島以後、魄夜前三夜以前沒有主線**：試玩加一張「備好第幾夜（還有幾夜）」（`ghostprep`）。
- **④ 手機轉橫、矮視窗裡訊息標題被鈕壓住**：`#toasts` 整塊 zoom .7 連 top 一起縮，top 除以 .7。大魔王命條挪到正上方（`#bars-top`）時，`placeBars()` 寫 `--toasts-top`，訊息排在命條底下。
- **⑲ 窄的畫面鈕蓋住經珠、五條的「愜」**：`placeNext()` 照 `placeBars()` 的量法，碰到五條往右讓（`--next-left`）、碰到經珠往下讓。
- **⑳ 細看**（使用者定回到面板）：`Help.setMode(m, keep, temp)` 多一個 `temp`，細看不寫 `xieyi.helpmode`；關掉生存之道（×、Esc、H）回到「下一步」，模式還原（`helpBack`，MutationObserver 看 `#help`）。
- **㉑ Tab 到「細看」按 Enter／空白只會關面板**：焦點在面板的鈕上就照按那顆鈕。
- **㉒ 1024×600 日文的按鍵列擠成兩行**：1180 寬以下日文收成 10.5px。
- **㉓ 觸控範圍太小**：觸控裝置上「下一步」鈕約 34 高、暫停面板的開關約 40 高，訊息跟著往下讓。
- **㉔ 聲音開關**：按了收掉 N 留下的「已靜音」；靜音時背景聲那一列停用、寫「靜音中」（`ambVolUI()`，`SFX.syncButtons()` 跟著更新）。
- **⑤ 觸控**：面板開著時觸控鈕不露（`touch.js` 的 `tick()` 加 `!g.panelOpen()`），也就不會把按住的 E 補送進剛打開的面板。
- 冒煙測試：細看不改模式、關了回面板；建議一項（屋、登陸、宗師、傳送點、走走看看、Enter、靜音）；版面一項（五種畫面）；觸控面板一項。

## v0.10.35 合進第一章 v0.9.148；審查的第二章與清進度各項；繫維先東北；后土先帶東北（使用者「先帶東北」「跟著你的建議走」，`docs/DAILY.md`〈一百八十六〉）
外部審查（測試庫 main d6ac755）裡屬於第二章與「舊存檔的第二章從頭來」的幾條；第一章那幾條在 v0.9.148（`ch1`，PR #282），這一版合進來，`GAME_VER` 照 main 往上加。

- **繫維的順序**（使用者定）：建議照四維的順序東北報德、西南背陽、東南常羊（`ch2/guide.js` 的 `KNOT_ORDER`、`nearestKnot()`；`back.js` 的 `ch2-knot` 卡），卡上照舊寫「先去哪一角都行」；后土帶路也先帶東北。結的卡另寫根路（若木的根下面向「根」按 E、符紙一張）與 G 指路。
- **② 后土的開場白被打斷**：開場白開著時存檔或關頁，`told` 記了、`knotTip` 沒記，之後面向后土只得「……」。改成 `knotTip` 沒記就再演一次開場白（`back.js` 的 `talkHoutu()`：`if (first || !h.told || !s.knotTip)`）；已經繫過一角的不重演，直接補記 `knotTip`（「跟后土說話」那張卡也一樣）。
- **③ 跟下紙背的馴鷹**：清進度時從 `s.back.ents` 撈出馴過的，放回地上地縫旁；`back.js` 把 `freeNear()` 回的 `{x, y}` 當陣列讀的舊錯一起修（v0.10.0 起，鷹在紙背沒座標、偶爾在 `passable` 報錯）。
- **⑧ 在紙背時的吃食與灶**：「找點吃的」改講菌、烤菌、蛇肉；「在紙背砌一座灶」講朽採了是木，分量降到餓了才往前排（`game.js` 的 `nextSteps()`，`under` 往前挪）。
- **⑨ 網頁版（`ch2Mode()` 是 `first`）**：到了第一條若木的根就停，后土、噎鳴不出來（`rootTick()`、`houtuTick()` 照 `this.mode`），噎鳴那張卡不出；地上到過根以後不再掛「回紙背」。
- **⑪「斷」以後**：地縫上下不得，地上加 `ch2-roots`「順著若木的根下紙背」（網頁版沒有）。長明株的卡不必等繫上一角，地縫旁一開始就種得了（`trees < 4` 就出，繫過一角以後分量高一點）。
- **⑫ 文字**：接西北那張照選單寫「把手上那截地維接回去」；日文灯の帽子、つるはし、焼き茸（`back.js`、`corners.js`、`kin.js`）；燈帽那張的「細看」改連「日夜」。
- **清進度（`Game.ch2ResetRaw()`／`ch2ResetPlace()`）**：
  - **(c)** 不改傳進來的存檔：外層與 `player` 淺複製、紙背那一張深複製了再拆；回傳 `{ s, items, wasBack, built, pets }`，`load()` 用回傳的 `s`。
  - **⑮**（使用者定）紙背蓋的東西照拆下來的材料退回（跟 `movePaper()` 同一套：`World.loosen()` 後照 `yield`；灶、鼎帶柴架記成 `store`；窯 `G.KILN` 燒好退成品、沒燒好退料；箔上的蠶與繭）；株、結、維、罅、根、華與舟不退。
  - **⑬** 搬上來的東西跟身上的一樣換算（`renameItems()`、`hatUp()`、`durUp()`、`hatUp899()`），v0.10.0–v0.10.24 的石劍 20 變 25。
  - **⑯** 擺櫃的地方不蓋燐、田、苗、秀、沙、樹、囊、碑、地縫（`free()`／`loose()`，找不到空地的退路也不蓋田）；照格數裝櫃（孤帆兩格、方舟五格，`spanOf()`）。
  - **⑰** 沒有第二章時，櫃中櫃裡第二章的東西也一層層收進 `p.ch2.keep`。
  - **⑱** 存檔沒記地縫、紙背有錨點的，拿 `back.anchor` 補 `p.ch2.crack`，地上不再多開一道縫、人不再送回出生點。
  - **(a)** 存檔時被土伯追著、清進度那次讀檔不扣膽氣（`load()` 的扣罰加 `!(ch2Reset && ch2Reset.wasBack)`）。
  - **(b)** 本體版的說明改成「這一份沒有第二章」；收進 keep 的、鷹回來、拆成材料的都照實說。
  - **⑭** `ch2/back.js` 的 `st()` 補 `gen` 改讀 `Game.CH2_GEN`（`static get CH2_GEN()`），以後加一時新開始的第二章不會被誤清。
- 冒煙測試加兩項（清進度那一套；后土重演開場白與網頁版），`smoke-noch2.mjs` 加一項（櫃中櫃收進 keep、錨點補縫、本體版的說法）；v0.9.147 那項測試把地界與 `p.ashore` 一起清空再看。

## v0.9.149 衝榜一定要隨機種子，並說明這個條件（使用者定，`docs/DAILY.md`〈一百八十七〉；main 是 v0.10.36）
使用者：「龍虎榜想衝榜必須選擇『隨機種子』，也要提示玩家這個條件」。

- **世界種子旁多一個「隨機」**（`#seed-rand`）：欄位空著就是隨機種子，開局時才抽島號（`newGame()`：`if (rs.on || !sv)`），欄位裡寫著「隨機」；按一下給一個數可以改，再按清空；自己填了數就不是隨機。起始頁的欄位原本先填一個隨機數，改成空著（網址帶 `seed` 的照填）。
- **衝榜一定是隨機種子**：衝榜開著時世界種子清空、變灰，「隨機」按下並鎖住（`renderRush()`）；填了種子再開衝榜，種子清掉並說一聲（`rushText('seedReset')`）。原本衝榜也是隨機，可是欄位裡留著一個數，看起來像照那個數開。
- **提示**：能衝榜（斃過共工）而世界種子填了數時，落筆旁寫「要衝榜得用隨機種子：世界種子按『隨機』清空」（`rushText('needRand')`）；衝榜鈕的說明、開著時的提示、頭一回的提醒、渡海接衝榜的局，原本寫「島號隨機」，改寫「隨機種子（世界種子不能自己填）」；生存之道「龍虎榜」那一段（中英日）與龍虎榜面板的規則加上「世界榜只收衝榜的局，一定是隨機種子」。
- 冒煙測試：v0.9.142 那項的提示照新寫法；加兩項（填了種子時的提示、開衝榜清掉種子並鎖住「隨機」、衝榜鈕說明寫著條件；「隨機」的按法）。

## v0.10.36 合進第一章 v0.9.149（衝榜一定要隨機種子）（使用者定，`docs/DAILY.md`〈一百八十七〉）
- 合進 `ch1` 的 v0.9.149（PR #284）：世界種子旁的「隨機」、衝榜鎖住隨機種子、各處提示這個條件；見上一節。`GAME_VER` 照 main 往上加。

## v0.10.37 生存之道加第二章「紙背」一段（使用者：「生存之道要增加」，`docs/DAILY.md`〈一百八十八〉）
- **`ch2/help.js`**（新檔，`CH2_HELP.apply(mode)`）：第二章載入時，把「紙背」一段插進中英日三份生存之道，放在「活下去」與「操作」之間；十五條（紙背、紙背的燈帽、低頭看紙與指路、黃獸、土伯、螢囊、若木之根、紙背的生計、紙背的生靈、后土、四維、長明株、噎鳴與交情、守紙、結局），每條一句提要（`HELP_GIST` 照插進去以後的序號掛；後面只有操作、字型兩段，原有的提要序號不動）。網頁版（`ch2Mode()` 是 `first`）只插 `first: true` 的八條；沒有第二章的本體、試玩都不插。
- **載入點**：`game.js` 在 `Help.init()` 以前呼叫 `CH2_HELP.apply(Game.ch2Mode())`，回傳的專題大類（「幽」紙背：下去與看見、紙背的生靈、紙背的生計、四維與幽都的人、翻紙與結局）接到 `HELP_TOPICS` 後面。
- **下一步的「細看」**：第二章的卡片都連到對應的條目（`back.js` 十六張、`guide.js` 四張；`ch2-down` 照舊連「地維（下一章的鑰）」）。
- **「地維（下一章的鑰）」**（中英日）：燈帽升級後一根蠟燭的息數照現在的 1899 改（原本寫一千）。
- 條目裡的數字都照程式核過：繫維麻六束（東南九束）、力十，膽氣 +30、交情 +3；交情一天頭一回說話 +1、辦事 +2／+3、四角小事 +1、剪一股 −5，「透」要二十；翻紙不做事三百六十息；根路符紙一、力十、飽八；螢囊一千四百四十息；土伯追光十格、摸黑三格、血手印四十格、離門十六格不追、衝撞三十。
- 冒煙測試加兩項（完整版：六段、三份對齊、每條有提要、專題蓋到每條、第二章每張卡的細看都找得到；網頁版：只有第一段的八條、沒有后土噎鳴長明株守紙），`smoke-noch2.mjs` 加一項（本體沒有「紙背」一段與專題）。
- CLAUDE.md「生存之道」那條補一句：第二章的條目寫在 `ch2/help.js`。

## v0.9.150 拿著武器 E 先打身旁的兇物、耐久上限取整、五維上限寫在名字旁、大地圖標東南西北（使用者定，`docs/DAILY.md`〈一百八十九〉；main 是 v0.10.38）
使用者：「土伯在身邊玩家持武器也是先割草……多少格範圍內有攻擊性（主動攻擊性和被激怒的中性）生靈，持有武器時按對鍵就要攻擊？」原本 E 只打正前那一格的獸（戈另外搆前面兩三格），獸在旁邊、斜角時 E 就去採面前的草。

- **`foeBeside()`**：手上是武器（`toolGroup()` 是 weapon、打得了人；彈弓、弋、鎚、焚各有各的瞄法，不在這裡）、面前那格沒有獸時，看身旁八格（先正前後左右、再斜的；斜著隔牆角搆不著的不算）有沒有會主動找人的（`isHostile()`）或惹惱了的（`angry`、`provoked`），第二章再問 `ch2.hostile()`；說話的、打不得的、打不死的不算（`NOT_FOES`：魚、雀、鮫、字、龍、魄、黃獸、后土、噎鳴、拓）。
- **`pressGather()`**：找到就轉過去（`p.fx`／`p.fy`）打牠，不先割草採東西。用滑鼠點身旁一格照點的那一格（`clickAim`）。拿農具照舊採。
- **提示列**：這時寫「『狼』在身旁 · E 轉過去打（石劍）」（中英日）。
- 冒煙測試加一項（斜角的狼轉過去打、沒惹的蟾不打而採草、惹惱了的蟾打、拿鎬照舊採）。

### 耐久上限的個位數取到 5 或 10
使用者：「所有種類裝備和物品的最高耐久度個位數1-4抬到5，6-9抬到10。例如137取到140。」盤過所有的上限：工具的 `dur`（石具 50、彈弓 80、陶釜陶甑 100、神兵 240、鋼具 71、鎢鋼具 137、曜刃 24）、漁網 `NET_DUR`（30、90、240）、釣竿 `rodLife`（40、80）、衣甲的壽命（日數：180、240、360、1440）、船的命（125、420）。要改的只有三種：
- 鋼刀鋼鎬鋼鋤鋼劍鋼斧鋼戈 71 → **75**；鎢鋼刀鎬鋤劍斧戈 137 → **140**；曜刃 24 → **25**。`ITEMS` 的 `dur` 與中英日的說明、`CRAFT` 的備註、生存之道（「鋼與鎢鋼」「群島」，中英日）一起改。
- 舊存檔：`DUR_OLD2`（71／137／24）。`load()` 照存檔版號給 `this.durOld` 一張舊上限表：v0.9.140 以前是 `DUR_OLD` 加 `DUR_OLD2`（一步補到現在的上限，例如鋼 56 → 75），v0.9.140–149（main v0.10.25–37）是 `DUR_OLD2`；`durUp()` 照這張表按比例補（滿的還是滿的），具欄、囊、船艙、櫃、地上的小囊荷包、搬家那一包、櫃裡的櫃都走到。
- 燈帽的蠟燭（899 息，第二章升級後 1899）是燃料不是耐久，沒動。
- 冒煙測試：v0.9.140 那項照新的數（鋼 28 → 37.5、鎢鋼 112 → 140），鋼劍、鎢鋼劍、重磨幾項照 75／140；加一項（v0.9.149 的存檔：鋼 71 → 75、鎢鋼 68.5 → 70、曜刃 12 → 12.5、石具不動、囊裡櫃中的也補、新存的不動）。

### 五維的上限寫在名字旁
使用者：「命飽暖力愜五維度上限的增高降低都要顯示在對應維度下方的數字上……第一行：力（115）第二行（94），然後上面浮條還是按94/115的百分比顯示，浮條還是100%且分四個刻度。」
- 數值條底下的字（`updateHUD()` 的 `VT()`）：上限不是一百時，第一行寫名字加上限「力(115)」（上限用小一號的字、半形括號，免得擠到隔壁那條），第二行是現在的數；上限是一百就只寫名字。原本只有命在上限超過一百時把「／251」接在數後頭，力的上限（讀碑 +10，到二百）從沒顯示。
- 浮條本來就照現在÷上限（`hp/hpMax`、`sta/staMax`），刻度照舊三道分四段；HUD 的簽名加上 `hpMax`，上限一變就重畫。`.bar > span` 改成 `min-width` 加不換行，`.vmax` 是上限那幾個字。
- 冒煙測試加一項（力上限 115、現在 94：「力(115)」「94」、浮條 94/115；命 251；飽只寫名字）。

### 大地圖標東南西北
使用者：「地圖也要標注對應的東南西北。」原本大地圖右上角只寫一個「北」加一道線。改成右上角一個方位盤 `Renderer.prototype.compass(m, cx, cy, flip)`：北朱、南西東墨，中間十字、北針朱紅，底下墊一圈紙色；英文寫 N E S W、日文照漢字；`flip` 是左右對調（從背面看的紙用，第二章要不要用等使用者定）。還願後四邊的鎮紙（北龜東龍南雀西虎）在四邊正中，不會撞到。
- 冒煙測試加一項（畫大地圖時方位盤在右上角、北南西東各就各位、flip 東西對調）。

## v0.10.38 領頭的黃獸標在地圖上；合進第一章 v0.9.150（使用者定，`docs/DAILY.md`〈一百八十九〉）
- **領頭的黃獸**（`CH2_GUIDE.leadMark(C, g)`、`ch2.leadMark()`）：還沒到第一條若木的根（`root1`）以前，跟著走時標帶路的那一隻（走遠收掉了就照牠路上走到的那一格），還沒跟就標地縫旁那一隻；帶完、到過根下、結局以後不標。小地圖圈邊一個金黃三角指著牠（`#f2c14e`），牠在圈裡另有一明一暗的金黃點；大地圖一個金黃發光點、上頭寫「黃獸」（`render.js` 的 `drawMini()`／`drawBigMap()`）。生存之道「黃獸」那一條加一句（中英日）。
- **`ch2.hostile(e)`**：給第一章 `foeBeside()` 問紙背哪些算兇物——土伯（逍遙只算惹了的）、玄豹、玄虎、玄蛇、蠹，玄狐惹了才算；黃獸、后土、噎鳴、拓、狐燈不算。
- **合進第一章 v0.9.150**：E 先打身旁兇物、耐久上限取整（`DUR_OLD2`，main 的門檻是 v0.10.38）、五維上限寫在名字旁、大地圖方位盤（紙背先照現在的座標畫，`flip` 是 false）。`GAME_VER` 留 main 的。
- 冒煙測試加兩項：領頭的標記（地縫旁 lead 0、帶路 lead 1、小地圖圈裡與圈邊的金黃、大地圖的金黃、到過根下就不標）、紙背轉過去打（身旁的土伯、逍遙要惹了才算、黃獸與友善的玄狐不算）。
- 自查修的：小地圖最後蓋一層夜色，紙背終日黑，金三角被蓋暗——領頭的標記挪到夜色之後畫；逍遙的土伯在本體 `isHostile()` 先算成兇物，`foeBeside()` 改成紙背的生靈先問 `ch2.hostile()`（不認得的回 null，再照本體）。

## v0.10.39 紙背拆三塊：第一塊進遊戲（使用者定，`docs/DAILY.md`〈一百九十〉）
使用者：「地下地圖要改，地下玩法也要大改，目前這樣太折磨了……把地下地圖拆成三份，不周山地維下去是紙背的一點到五點方向，另外兩塊地圖是五點到九點和九點到一點，地圖板塊之間可以犬牙交錯……地圖空腔多一些，空腔大小標準差大一些，多一點寬道。」「地圖板塊之間隔斷可以使用一種剛硬的字。」看過渲染後定了：三塊的縫是風車那樣從中心往外彎的（起在三十、一百五十、二百七十度，到紙邊再擰三十度）；縫要犬牙交錯得自然、不像人造拉鏈；壁外走不到的佔七成。
- **新的生成**（`ch2/plates.js`，`window.CH2_PLATES`；`index.html` 在 `back.js` 前載入）：`build(seed, { crack, roots, knots })` 一次算好整張紙背（約兩百四十毫秒）。
  - 三塊（`plateAt(x, y)`：0 是一點到五點、地縫那一塊；1、2 另兩塊）：從中心 `HUB`=46 格起，縫照 `STARTS` 三十、一百五十、二百七十度起，往外彎 `TWIST`=30 度；查哪一塊之前把座標扭兩回（`W1` 五層、`W2` 三層 Catmull-Rom 值雜訊），縫才會犬牙交錯、大小齒都有。
  - **骨**：鄰格（周圍一圈與上下左右隔一格）是別的塊，就是骨；中心一圈 |r−46|<2 也是骨，圍著中心的**囟**。骨、囟打不碎、看不穿。
  - 空腔 `CAVE_FRAC`=0.148（壁外走不到的約七成）：半徑照對數常態（中位 6.5、σ 0.85、夾在 2.5–75），照空位排開；每個腔接最近三到四個（160 格內）的窄道；**坦**是寬道（寬五到八格），在鑰匙處與大廳（半徑二十以上）之間照最近五個候選連最小生成樹，再多一成六的邊。中等的腔有一成三積黑水。
  - 三塊各在中線（九十、二百一十、三百三十度）r=230 處一個大廳 `LAIR_R`（半徑二十六，下一版的凶住在這裡）；塊與塊之間在 r=245 處一道**關** `GATE_R`（0–2、2–1 兩道），這一版都封著。
  - 快取是 `Int8Array`；`shapeAt(x, y)` 回 out／hub／bone／gate／road／water／tun／open／rock。走得到的約兩成二（腔 13.4、窄道 4.3、寬道 4.2、黑水 0.2）。
- **紙背左右對調**（從背面看紙）：紙背的 x 是正面的 −x，y 不動；畫面右邊是西。`backX()`、`crackBack(c)`（地縫照正面那三格鏡過去）；`C.crackF()` 是正面那一份、`C.crack(side)` 照現在在哪一面給；`cells(side)`、`onCrack(x, y, side)`。若木的根、四角的結、四股繩（`STRANDS`）照鏡過的座標；根的 id 不變、`fx` 記正面的 x。牽動的：`landing(side)`、`yellowCells()`、`placeCrack()`、存檔的 `anchor` 寫 `crackF`、低頭看紙的墨痕 `drawStains()` 讀 `F.get(−x, y)`、反轉時歪的方向（`tiltWant` 改正號）、結局取樣 `sample()` 正面讀 `crack('front')` 背面讀 `crack('back')`、方向字 `dirName()` 在紙背左右對調、大地圖方位盤在紙背 `flip`；大地圖在紙背不畫地上的島、大陸、津、家、區（`render.js` 的 `ub`）。
- **新的四個字**（`TILES`，中英日說明）：骨（板塊的縫，打不碎）、囟（中心）、關（塊與塊之間，封著；開了是坦）、坦（寬道的地）。`hitWall()` 對骨囟關也演打不碎的那一下。`backTile()` 照 `shapeAt()` 換字：窄道一成二是泥。
- **繫維改成西北先**（〈一百九十〉二）：下來的地方就是西北那一條，先在地縫邊把手上那截地維繫上（`canTieNW()`、`nwKnot()`（地縫旁的假結，`id: 'NW'`、不用麻）、`askTieNW()`／`tieNW()`：記 `s.nw`、交情 `TRUST.knot`、膽氣 30、提示、存檔；地維 `p.key2` 不收走），再照東北、東南、西南的順序（`KNOT_ALL`、`CH2_GUIDE.KNOT_ORDER` = NW、NE、SE、SW）；三角各要那一塊開了（`plateOpen(k)`：0 一直開，1、2 要 `s.open['0-2']`／`['2-1']`，下一版打凶開關），三角繫齊才能「讓后土拉總繩」（`canJoin()` 要 `s.nw`）。地縫的對話多一項「把手上那截地維繫在縫邊」；`startFlip()` 補記 `s.nw`；扇形的結局不再刪 `s.nw`；`tieKnot()` 西北沒繫不給繫角。
  - 后土的話跟著改：開場說「西北那一條就是你順著下來的那一截」不變，帶路先帶回地縫（`offerHoutu()`／`houtuTeach()` 的 NW 分支），繫完說塊尖的大廳在三點鐘方向、關卡死了；東北那一回不再說「西北那條……先不急」，三角繫齊說「四條都在了……我來拉」；`askJoin()` 照「綱舉目張」重寫。見聞錄四角的小事照東北、東南、西南排；幽都帖的四維西北排第一（還在手上／繫在地縫邊了第幾日／后土拉了總繩），三角照東北、東南、西南，別塊封著的角在方位後頭註「隔著骨縫，那一塊紙還封著」，長明株照西北、東北、東南、西南列。
  - 指路（G）、建議下一步：先「西北：在地縫邊繫上」（`ch2-nw`），再數開了的那幾塊裡的角（「／4」），都繫了而別的塊還封著時指去塊尖的大廳（`ch2-lair`）；`ch2-join` 寫「讓后土拉總繩」。
  - 生存之道「后土」「四維」「守紙」三條與提要照新的順序改（中英日）。
- **根路不越骨縫**：`rootRows()` 給別塊的若木記 `sealed`（排在最後、按不了，寫「隔著骨縫：那一塊紙還封著」），`rootTo()` 那一塊的關沒開就不去；繫哪一角最近的標記也只算開了的塊。
- **骨、關、囟打上去各說各的**（`hitWall()`）：骨「比壁還硬」、關「要等那一塊塊尖的東西倒了才鬆開」、囟「三塊骨在正中長攏的地方」；畫面與聲音照石壁那一下。
- **翻與總繩的話**：`startFlip()` 的提示改成「四條維的繩頭都收到后土手裡……他一拉，紙開始翻」；「翻」演完「回到了后土拉繩之前」，西北照舊繫著（中英日；`ending.js` 的註解跟著改）。建議下一步「去繫某角」拿掉「先去哪一角都行」，改說別塊的角要等那一塊的關開了。
- **結局的畫面跟著對調**（`ch2/ending.js`）：紙改成繞南北的中線翻（`sheetPts()` 的軸 `k` 由東北—西南的對角線改成 `[0, 1]`），翻上來的紙背東北在左上、跟遊戲裡看到的一樣；`atB()`、貼圖的三個角、四角的位置 `CORNER` 照紙背的座標；畫面歪的方向跟著遊戲裡改正號；紙背那一面的貼圖（`sample()`）壁外（四鄰沒有空處）的壁與寬道的坦不畫，只留洞的壁緣，免得整張紙背都是壁。
- **舊存檔**（`CH2_GEN`=2）：第二章的進度回到用地維前一刻（使用者定），紙背的東西收走（`CH2_ONLY`：螢囊、華、菌、苔、蕓、烤菌、土伯角、玄皮、玄裘、角燈、拓片、柱石、蕓囊；囊、具欄、手上、身上、正面的櫃與小囊都查），繫過的角退麻（`CH2_HEMP`：東北 6、西南 6、東南 9），`st.keep` 不留；提示改寫（中英日）。
- **網頁版**（文件）：正式服新連結暫時不放第二章，上線時正式的 Artifact 發 `dist/xieyi-base.html`（`CLAUDE.md`）。
- `PROG` 加骨囟關坦；`GAME_VER` v0.10.39。
- 冒煙測試改寫第二章那一段：地縫開在真的天柱下（`bossZone('共工')`；十個種子都落在紙背第一塊的一點半鐘方向，原本開在出生點旁，鏡過去會落到紙背正中的囟或別塊）；紙背的地縫照鏡過去的三格（`C.crack('back')`、`C.cells('back')`）；四角的座標照左右對調、在哪一塊（東北第三塊，東南、西南第二塊）；結到最近的若木照新的路網整塊找（不再限一條直地道）；繫角前先繫西北、那一塊的關先開（`st.nw`、`st.open`）；地縫的選項先是「繫在縫邊」、三角齊了才有「讓后土拉總繩」；反轉時畫面往右上歪；東北那股在地縫左上；后土帶路改成帶回地縫繫西北；舊存檔收掉若華、退麻六束；`new BackWorld()` 傳地上的地縫。新加四項：三塊與塊尖大廳、骨縫（繞一圈數骨段）與囟與關、壁外七成（紙上取點量空的比例、有寬道）與從地縫走不出第一塊、紙背方向字對調與骨關囟各自的話與根路越不過骨縫。

## v0.10.40 窮奇：第一塊塊尖的凶，斃了開往東北的關（使用者定，`docs/DAILY.md`〈一百九十〉〈一百九十一〉）
使用者：「做完目前的之後請繼續」。照〈一百九十〉的大綱做第一幕的老怪：窮奇（四凶之一，〈左傳·文公十八年〉「少皞氏有不才子……謂之窮奇」；〈海內北經〉「窮奇狀如虎，有翼，食人從首始」）。
- **新檔 `ch2/xiong.js`**（`window.CH2_XIONG`，四凶都放這裡；`index.html` 在 `guide.js` 後載入）：常數 `QQ`（命 1500、一咬 20、醒的範圍 `wake` 40、不離塊尖 `leash` 34、撲首 `headWind` 0.7 息／`headDmg` 26／燈帽滅 `hatOut` 12 息／`headCD` 3.5–5、翼越 `leapMin`–`leapMax` 4–16 格／飛 `rise` 1.3 息／落地 `leapDmg` 32／`leapCD` 7–10／落地愣 `stun` 0.9、命條 `barR` 30、膽氣 `cour` 150）；`tick()`／`act()`／`etick()`／`kill()`／`bossBar()`／`drawEnt()`／`drawLit()`／`nextStep()`／`place()`／`houtuLines()`。
  - **醒**：西北蹏通繫上（`s.nw`）以後，人到第一塊塊尖大廳（`lairOf(0)`）四十格內，窮奇在廳裡出來（命照難度 `g.bigHp()`，人間一千九），三十四格內醒、頭一回說牠是什麼（`s.qqSeen`）。網頁版只到第一段、翻紙中、結局以後不出。
  - **撲首**（「食人從首始」）：挨著你先縮身，你頭上冒一個紅「首」，零點七息後還挨著就撲頭：二十六、燈帽滅十二息（`C.hatOutT`、`C.hatOut()`；`game.js` 的 `hatLight()` 回 0，那段時間也不燒蠟燭）。手上的螢囊、地上的若華、狐燈照樣亮。趁縮身走開就撲空。
  - **翼越**（「有翼」）：隔著四到十六格，振翅飛起，地上一團「影」落在你站的那格、框出三乘三，一息三後落下（壁擋不住），框裡挨三十二，落下愣零點九息。
  - **不離塊尖**：人離大廳三十四格以外，牠回廳裡；走出四十八格牠縮回縫裡（本體的生靈收回），回來時命是滿的。逍遙的窮奇不惹不動手、不飛（惹了照土伯的規矩）。
  - **斃了**：記 `s.xiong.qq`，膽氣一百五、交情 +3，提示「窮奇斃」；骨頭從縫口鬆開，開 0–2 的關（`openGate('0-2')`）。后土下次說一回（「少皞的不才子……還有三個」，`h.qqTold`）。
- **關開了**（`ch2/back.js`）：`openGate(key, quiet)` 記 `s.open[key]`、把那一道關的骨（`shapeAt` 是 gate 的格）換成坦、提示往哪一塊、在哪；`gateOpenAt(x, y)` 接到 `BackWorld.gateOpen`（v0.10.39 的生成留了這個口，沒接上），重新生出來的紙背照樣是坦；`openAt()` 開了的關算空處。檮杌還沒做，往第二塊的關（2–1）暫時在東北繫上時開（`CH2_XIONG.LATER`；做了檮杌就改成打完才開）。
- **命條**：`game.js` 的 `bossBar()` 先問 `ch2.bossBar()`：醒著、三十格內寫「窮奇」、命、「第一塊塊尖」。紙背八格外的生靈原本看不見，`e.boss2` 的不在此限（`render.js`）。
- **指路、建議、資料**：建議下一步「去塊尖的大廳，斃窮奇」（`ch2-qq`，取代 v0.10.39 的「去塊尖的大廳」）；大地圖指路列「塊尖的大廳（窮奇）」（`yd-qq`）；`DB['窮奇']`（中英日說明）、`POUNCE_WARN` 0.5、紙背的墨色；`hostile()` 算牠兇物；魔物誌「幽都」多一張窮奇（九張；第一章博物照舊十二張）；生存之道「紙背」多一條「窮奇」，專題多一細類「四凶」（中英日）。
- 冒煙測試加五項：醒（西北繫上前沒有、繫上後在廳裡、命照難度、命條、說明、建議、指路、生存之道、魔物誌）、撲首（中了燈帽滅十二息、走開撲空）、翼越（影落在你腳下、中間的壁擋不住、走開落空、落下愣）、不離塊尖與逍遙、斃了開關（坦、走得過、東北成了下一步、后土說一回、重新生出仍是坦、不再出、東北繫上開 2–1）；魔物誌的幽都改九張（二十一）。`GAME_VER` v0.10.40。

## v0.9.151 燈帽一根蠟燭一千息（使用者定；main 是 v0.10.41）
使用者：「燈帽改到1000/2000」（第一章 899 → 1000；紙背升級的 1899 → 2000 在 main）。
- `HAT_FUEL` 899 → 1000：`ITEMS['燈帽'].fuel`、續蠟燭的話、燈帽的說明與配方的註、生存之道「魄」「日夜」兩條（中英日），試玩那一份跟著改、換雜湊（`scripts/demo/help.mjs`）。
- **舊存檔**：v0.9.151 以前（main 是 v0.10.41 以前）存的燈帽，剩的蠟燭照比例補 899 → 1000（滿的就滿，`hatUp1000(list, k, cap)`、`this.hat151`）：身上、囊、櫃、櫃裡的櫃、地上的小囊與荷包、搬家那一包。v0.9.140 那一步（500 → 899）改成照當時的 899 算（`hatK = 899 / 500`），不跟著 `HAT_FUEL` 走，免得乘兩次；更舊的存檔照序一步一步補（400 → 500 → 899 → 1000）。
- 冒煙測試：燈帽一千、續蠟燭補到一千；舊存檔三步（320 → 400 → 719.2 → 800、320 → 575.36 → 640、500 → 1000）、v0.9.150 的存檔（899 → 1000、449.5 → 500）、櫃裡與地上的。`GAME_VER` v0.9.151。

## v0.10.41 說話框照 D：話說在場景裡，指給你看；后土帶路標在地圖上；燈帽 1000／2000；合進第一章 v0.9.151（使用者定，`docs/DAILY.md`〈一百九十二〉）
- **說話框照 D**（使用者在 A 墨印對話、B 附一張教圖、C 紙背掛軸、D 話說在場景裡指給你看四張樣稿裡選 D；「要注意 D 的說話箭頭要指對正確的講話者」）：
  - `game.js` 的 `talk(title, paras, choices, opt)` 多一個 `opt`（`who` 說話的生靈、`points` 指給你看的地方 `[{ x, y, label }]`）；沒給 `who` 時問 `ch2.speakerFor(title)`。認得出說話者（在畫面裡）就加 `#talk.scene`：框不再置中、不霧化畫面，`placeTalk()` 把框擺在說話者旁邊，在右、左、上、下、右上、右下、左上、左下八個位置裡挑放得進畫面、不蓋住說話者、你、提到的地方、離說話者最近的那一個；`#talk-marks`（SVG）畫尾巴（從框邊到說話者身上那一圈）、說話者身上一圈金黃虛線，提到的地方一圈朱紅、一條虛線拉到框、上頭寫名字。標題變成框左上角的朱紅名牌。`tileRect(x, y)` 是一格在螢幕上的位置（跟字塊介紹同一個算法）；視窗改大小時重擺。
  - **指對說話者**（`ch2/back.js` 的 `speakerFor(title)`）：照標題認后土、黃獸（「兩隻黃獸」也是）、噎鳴；先找你剛按 E 面對的那一隻（`C.talkEnt`，`gather()` 與帶路的 `talk()` 記下），沒有就找十六格內最近的同一種（帶路的那一隻先）；換人說話就換一隻指。不是生靈說的（地縫、維、結局……）、說話的不在畫面裡、手機轉橫的畫面，照舊用置中的框。第一章的說話框不動。
  - **指給你看**：后土教繫維（`houtuTeach()`）時圈出那個結（西北是地縫）。
- **后土帶路標在地圖上**（使用者：「后土也要」）：`CH2_GUIDE.leadMark()` 多回一個 `who`；后土帶路（走在前頭或停下來等你）時標后土，小地圖圈邊的三角與圈裡的點、大地圖的發光點都改土黃（黃獸是金黃），大地圖寫「后土」；帶完就不標。
- **燈帽 1000／2000**（使用者：「燈帽改到1000/2000」）：合進第一章 v0.9.151（`HAT_FUEL` 1000）；紙背升級的 `HAT2_FUEL` 1899 → 2000。`hatRefitText()` 寫一千／兩千；紙背的提示、生存之道「紙背的燈帽」與地維那一條（中英日）跟著改。舊存檔：升級過的燈帽照 1899 → 2000 補（`hat151` 照 `hat2()` 選比例與上限），紙背那一張的櫃與小囊、回撤時收上來的也補；v0.10.25 那一步改照當時的 1899／899 算，免得乘兩次。第一次下去升級照兩種燈帽的數換算（1000 → 2000，二百五十變五百）。
- 冒煙測試加六項：后土說話時框貼著他、尾巴尖在他身上、不蓋住他、關了清掉；兩隻黃獸面對哪一隻就指哪一隻、沒面對就指最近的、換后土說就換指他；地縫、畫面外、手機轉橫照舊置中；后土教繫維時圈出地方；后土帶路時地圖標后土、帶完不標；升級的燈帽舊存檔 1899 → 2000。升級燈帽那兩項改成 2000。`GAME_VER` v0.10.41。

## v0.10.42 第一幕劇本進遊戲（使用者定，`docs/STORY-CH2.md`、`docs/DAILY.md`〈一百九十三〉）
使用者看過第一幕的劇本草稿：「這幾條我都滿意 跟著你的建議走」。照劇本把改的、新的台詞與三件事做進遊戲（中英日）。
- **黑水在東南**（劇本第四場）：縫邊那一窪在地縫第一格往左四、往下三（`POOL`），v0.10.39 紙背左右對調以後照紙背的方位（`dirName()`）是東南。五處「西南」改成東南：黃獸的話、帶路途中那句、血手印的提示、血手印的說明、生存之道「土伯」。`C.poolAt()` 給那一窪的中心。
- **黃獸**：第二段多一句右邊那隻的「紙背塌一寸，地上的字就化一寸。你的房子、你的田，都在這張紙上。」（塌了對地上有什麼後果）；「要回去」那句改成「牠又說」。照 D 指給你看：說到地縫圈地縫、說到黑水圈那一窪；帶路途中說黑水圈黑水、說土伯圈根門的土伯、到了說若華圈若華（`yellowSay()` 傳 `points`）。
- **后土初見**第四句加「紙裂成了三塊，骨縫卡著，你現在過不去。」
- **幽都的年**（劇本第八場；`ch2/corners.js` 的 `youdu(C)`、`yearText()`、`YEAR`、`SEASON`）：維斷了，年就轉不動——幽都停在立冬、斗柄指著西北。照斗柄一年的順序（西北立冬、東北立春、東南立夏、西南立秋）一條一條繫回去，年才轉一季；前一條沒繫，後面的繫了也轉不過去；四條都繫上，才跟地上一起走（照地上的節氣指，v0.10.22 的丙）。斗柄指著的那一角亮一點（`douTick()` 改照幽都的年；西北是地縫）。
  - 噎鳴（`yemingLines(C, g, daily)`，`s.yeming.yd` 記上回說到第幾條）：停著時一天頭一回說「地上換了好幾回節氣，這裡一直是立冬——維斷了，年就轉不動」（引〈天文訓〉）；繫了西北說「斗柄動了。一格。西北，立冬——這一回是真的立冬」；之後指著哪一維、要等哪一條；斃了窮奇說一回「斗柄往東北偏了一點……還不到立春……東北那一條，叫報德」（`ym.qqTold`）；四條齊了說「斗柄又轉起來了」。照舊報地上的日子與節氣。
  - 噎鳴頭一回見面，西北還沒繫時說「你手上那截地維，繫到地縫邊上，那裡也算」（繫了照舊）。見聞錄「后土與噎鳴」多一行幽都的年。
- **送到離塊尖最近的若木**（劇本第十場；`ch2/xiong.js` 的 `nearRoot()`、`sendNear()`、`houtuOffer()`）：地縫靠紙邊、大廳離圓心二百三十格，直線就隔一千格。后土繫完西北的話改成「塊尖離這裡遠。離那裡最近的若木，我送你過去；剩下的，你自己走。要回根下也行」，選項多一個「送我到離塊尖最近的若木」；西北繫了、窮奇還在時跟他說話也問（在冷話之前）。送的是第一塊裡離大廳最近、根下站得住的若木（五個種子量過在二百四十到四百七十格外），走根路，不花符紙、不耗力與飽，記 `s.qqSent`。
- **往大廳的爪痕**（劇本第十場；`CLAW`、`route()`、`claws()`）：西北繫了、窮奇還在，走到大廳七百格內時算兩條路（從地縫來的、從離大廳最近的若木來的；加權 A*、八方向、斜走不切牆角；一張紙背算一次，約一到兩百五十毫秒），從大廳往外沿路五百二十格內每九格一道「爪」，越近越新（暗紅），越遠越淡；只畫在燈照得到的地方、斃了窮奇就不畫。走到一道三格內提示一次（`s.clawTip`）：「地上一道一道的爪痕，越往圓心越新……順著爪痕走，就是塊尖的大廳。」
- **后土斃窮奇以後**多一句伏筆：「牠們本來是擋在外面的。現在在裡面——外面是什麼在擋？」（〈左傳〉「以禦螭魅」，留給終幕的渾敦）。
- 生存之道「噎鳴與交情」寫幽都的年、「窮奇」寫后土送你過去與爪痕（中英日）。
- 冒煙測試：v0.10.22 斗柄指維那一項改成四條都繫上才照地上的節氣；v0.10.33 后土繫完西北的選項多一個、「送我回根下」照名字點。新加七項：黑水在東南（方位、黃獸的話、D 的圈、生存之道）；塌一寸與骨縫卡著；幽都的年（停著、一條轉一季、缺一條不轉、四條齊了跟地上）；噎鳴的四種說法（各只說一回）與見聞錄；后土送到離塊尖最近的若木；爪痕（條數、都走得到、越近越新、提示、只在燈下畫、斃了不畫）；后土的伏筆與生存之道。`GAME_VER` v0.10.42。

## v0.10.43 對話的低語進遊戲（使用者定，`docs/DAILY.md`〈一百九十四〉）
使用者聽過三稿試聽（第一稿；「聲音稍微柔和一點點」；「噎鳴和兩個黃獸音色和旋律有些太像」）以後：「可以了，接進遊戲」。
- **合成**搬進 `ch2/murmur.js`（`window.MURMUR`：`VOICES`、`play(ctx, out, who, t0)`、`length(who)`；第二章的聲音放 `ch2/`，`index.html` 在 `descent-audio.js` 後載入）。試聽頁 `scripts/talk-murmur/build.py` 改讀這一份，`scripts/talk-murmur/murmur.js` 拿掉。四個角色：黃獸（左）連著吟、帶顫、五聲大跳；黃獸（右）兩聲鼻息再往下拖一個五度、咕嚕重；后土慢、往下沉、墊低鳴帶回聲；噎鳴純音斷音、同一個音數四下、最後噎住。照遊戲的路（`SFX.out` 0.45）約 −28.5 LUFS。
- **接法**（`ch2/back.js`）：`game.js` 的 `talk()` 一打開說話框就叫 `ch2.murmur(title, who, opt)`；`voiceOf(title, e)` 照說話的生靈（或標題）認是誰，后土、噎鳴照標題，黃獸分左右（帶路的、面對的那一隻離地縫右邊那一頭近就是右邊那隻）；`opt.voice` 指定（一個或照順序幾個）。`SFX.play` 走 `SFX.out`，靜音不放；在地上不放；不是生靈說的話（地縫、維、結局）不放。每打開一頁放一次，上一段的路（`murBus`）淡掉、換一條新的；`lastMurmur` 記最近放的是誰。`speakerFor()` 的標題對照抽成 `titleType()`。
- **兩隻黃獸同一頁都說話**：`talkYellow()` 前四頁左右兩隻各一句，照順序先左後右各放一段（中間隔 0.18 息）；最後一頁（「繩繫得越緊……」只有左邊那隻說）與「久了沒動靜」那句放左邊；右邊那隻問要不要帶路（`offerYellow()`、地縫旁問「帶我去」）放右邊；帶路途中的話是帶路那一隻（右）。
- 冒煙測試加四項：四個角色、長短在一到三息半；黃獸一頁兩段照順序（後一段在前一段放完以後）、最後一頁左、問帶路右；面對左邊那隻放左、右邊放右、后土、噎鳴、地縫不放；翻頁再放一次且上一段的路換掉、靜音不放、在地上不放。`GAME_VER` v0.10.43。

## v0.10.44 后土的假名「土正」與三步線索（使用者定，`docs/STORY-CH2.md`「全章暗線：土正是誰」、`docs/DAILY.md`〈一百九十五〉）
使用者：「跟著你的建議走，先做假名和線索」。最後一戰（反轉改成跟他打）另外設計。做到一半使用者補了一條：「『共工之子』特別是這種，千萬不能在遊戲終局以前就暴露」——所以終局（紙開始翻）以前，遊戲自己不說、也不替玩家確認他是共工的兒子、本名句龍；古書原句照原文放著，拼不拼得起來在玩家。
- **假名**：識破以前他只報官名「土正」（《左傳·昭公二十九年》「土正曰后土」）。存檔記 `named`（`'read'` 自己讀出來、叫了他的名字，`'told'` 他自己說，`'old'` 之前的存檔）；`ch2/back.js` 的 `named()`、`houName()`、`mask(x)`（后土→土正、Houtu→Tuzheng）。`game.js` 的 `maskName()` 讓說話框的標題、內文、選項，`message()`、`toast()`，第二章的「建議下一步」都過這一道；見聞錄的第二章那一頁也過。古書原句裡的「后土」用 `KEEP()`（`C.keepName`）在兩字中間夾一個看不見的連字號（U+2060），遮名字時認不出來、照舊顯示。
  - **終局才說的**：`kin()`＝紙開始翻了、結局之後，或之前的存檔（`s.flip`／`s.end`／`s.kinTold`／`named` 是 `'told'`、`'old'`）。只有 `kin()` 真的時候，他的話裡才說「父親」、介紹才寫共工；`startFlip()` 那一刻記 `kinTold`：叫過他名字的聽到「你讀到的，都是真的……我是共工的兒子。父親給我取的名字，叫句龍」，沒叫過的聽他自己說「我是后土。共工的兒子……」（`named: 'told'`）。
  - `DB['后土']` 的 `name`、`ch`、`en`、`ja`、介紹改成 getter（帶 setter，試玩的起始頁會寫它），分三種：沒識破是「土正：管著幽都的人……黃獸說，他不許牠們提他的名字」；識破了、還沒到終局是「后土：管著幽都的人；土正是他的官名……」（`NAMED`，不提共工）；終局以後照原本的介紹。他在地上畫成「土正」（`drawEnt`）；看他時那一行照這三種寫；地圖標記照 `leadMark().label` 寫名字（`render.js`）。`EN` 對照加「土正」。
  - 生存之道那一條改名「根下的人」（`help: '根下的人'`、專題的細類跟著改），第一句改成「管幽都的人，黃獸叫他土正」；內文的「后土」包一層 `.hou-name`，`CH2_HELP.names(named)` 換字（載入時寫土正，`back.js` 的 `tick` 看到識破了就換回后土）；「守紙」的提要改寫「根下的人拉總繩」（提要是純文字，換不了字）。
  - 說破的地方改成中性：黃獸第一頁「誰管這裡？」「根下那一位。我們叫他土正。」（原本「后土。共工的兒子。你打死的那一位的兒子」）；他初見「你就是斃了共工的那個人」（說到共工頓一下），「共工撞斷了天柱」；東南、西南、東北繫上時、東南退潮、西北繫上那幾句裡的「父親」，終局以前寫共工（西南寫「天柱斷的那天」）。
- **線索一**（土正就是后土）：黃獸多一頁（第五頁，左邊那隻說、右邊那隻瞪牠），引蔡墨的五官「木正曰句芒……土正曰后土」（`clue.five`）。
- **線索二**（后土是噎鳴的父親）：噎鳴初見的〈海內經〉只引「噎鳴生歲十有二」；辦成第一件事以後才說前半句「后土生噎鳴」，「后土，就是父親……父親不准我在你面前說」（`clue.gen`）。第二次見面先說溜嘴一次「父親不准我說爺爺的事」（只是味道）。
- **線索三**（古書裡的共工與后土，只給原文）：
  - 兩截斷碑（新字「碣」，`TILES`）：`BackWorld.halfSteles()` 一截在地縫落腳的洞裡（避開地縫、黃獸、黑水，四鄰都空），一截在東北那一角的洞裡；面向它按 E 讀（`readHalf()`）：「顓頊氏有子曰犁，為祝融；共工氏有子曰句龍，為」到這裡斷了；另一截「后土，此其二祀也。后土為社；稷，田正也」（`clue.stA`／`stB`）。兩截各讀各的，遊戲不替你拼成一句。
  - 西南的反字（他自己寫的）多一句〈海內經〉的「共工生后土」，下一句照舊「紙從這一角先塌……」，不加「父親」（`ev.sw`）。
- **識破**：`canName()`＝（線索一或二）且（反字，或兩截斷碑都讀過）。拼齊以後，跟他說話（冷話、繫維、長明株、窮奇、四角小事那幾種）多一個選項「你是后土。」（`nameHim()`），只叫出名字：他第一次整個轉過身來，「你讀到了」「土正是官名。后土，也是官名」「我沒騙你。我只是沒說……其餘的，四條都繫上那天，你就知道了」；交情 +2、提示「識破：土正就是后土。從此他的名字寫作后土」。父子與本名留到 `startFlip()`。
- **見聞錄**「土正其人」（識破以後是「后土其人」）：只抄你讀到的那幾句原文，不提示、不補；識破那一行只寫「你叫出了他的名字」，終局以後才多一行他自己說的身世。
- **小破綻**：窮奇之後多一句「不才子……做兒子的替父親做了什麼，史書就怎麼寫他」（說的是窮奇，不說他自己）。
- **舊存檔**：`st()` 看到沒有 `hv` 的紀錄、而且見過他，就記 `named: 'old'`，照舊叫后土、照舊說父親（之前就聽過了）。
- 冒煙測試加七項：遮名（標題、內文、選項、訊息、介紹；古書原句不遮）；地上畫成土正、生存之道「根下的人」；黃獸不說破、五官一頁、初見不說我父親；噎鳴線索二與說溜嘴；兩截斷碑；拼齊才能識破、見聞錄只抄讀到的；識破以後處處換回后土、**終局以前不漏**（說話、提示、見聞錄、介紹、生存之道都掃「共工的兒子／共工之子／叫句龍……」中英日）、紙一翻才說、舊存檔照舊。舊的幾項跟著改：v0.10.0 黃獸第一句、v0.10.7／v0.10.33 初見、v0.10.12 看他那一行。`GAME_VER` v0.10.44。

## v0.10.45 斷碑只留一截；最後一戰：立冬倒數、強制開始、跟后土打（使用者定，`docs/DAILY.md`〈一百九十五〉〈一百九十六〉）
使用者：「斷碑留半截就行。然後我們接著做」。最後一戰照〈一百九十五〉定下的骨架做：強制開始（倒數三天）、「說」非叫得出他的名字不可。
- **斷碑只留東北那一截**：地縫旁那一截（「共工氏有子曰句龍，為」）拿掉，只剩東北洞裡的「后土，此其二祀也。后土為社；稷，田正也」，讀的時候寫「上半截不知落在哪裡」（`BackWorld.halfSteles()` 只回 `B`、`readHalf()` 只有這一截、`clues()` 不再有 `stA`）。識破的第三步改成「西南的反字，或這半截斷碑」（`canName()`）。見聞錄「土正其人」少那一行。
- **立冬倒數**（`WINTER.days`=3，`ch2/back.js`）：四條繫齊（`allTied()`）就記 `s.winter = { from, said }`，`winterLeft()` 是還有幾天；`winterTick()` 一息看一次、地上紙背都走（`tick()` 開頭）。每過一天提示「斗柄又往西北轉了一格。還有兩天立冬」「明天立冬，天柱斷的那一天」。后土冷話之前先說「還有幾天立冬」（排在送你去塊尖之前）、噎鳴「它往西北轉。一天一格」「明天立冬……天柱斷的那天，也是立冬」（`CH2_CORNERS.yemingLines()`）、見聞錄的年（`yearText()`）、地縫「立冬那天，后土在這裡拉總繩（還有三天）」、建議下一步「還有三天立冬」（`ch2-join`）。地縫不再問「讓后土拉總繩」（`askJoin()` 拿掉）；他四條齊了說「……立冬那天，我來拉」。
- **強制開始**：到了立冬，人在地上就提示「地上颳起北風……地維把你拖了下去」、演下去的過場（`cross('back')`）；在紙背離地縫十二格外（`BOUT.near`）就拖回地縫旁；然後 `startFlip()`。說話、過場、魔王戰、試煉中先等；在船上、游泳時提示「一上岸，地維就會把你拉下去」。`startFlip()` 刪掉 `s.winter`。
- **跟后土打**（`BOUT`）：
  - 握力 `grip` 八百，不打每息回八（`regen`）。拿著兵器在他身旁面向他按 E 打（`boutHit()`；`gather()` 先問，`game.js` 的 `attack()` 也先問），照兵器的傷與 `dmgMult()` 扣，磨兵器、耗力、半息一下；徒手打不鬆。命條寫「后土 · 握著總繩」（`bossBar()`）。
  - 每打四下（`shove`）他反手一推：退兩格、命 −10（`shoveDmg`，`g.hit`）。
  - 握力打光了鬆手八息（`stag`）：紙不翻、繩不繃、頂也不必頂，繩畫成垂下來；八息後「后土又握緊了總繩」，握力回滿。
  - **繃繩**（`snapTick()`）：每十二到十八息（`snap`）四股沒剪的繩一齊繃一次，先紅一息六（`warn`，`snapWarn()`；繩發紅發抖，紙在翻的條寫「繩要繃了」），繃的那一下一道白光；站在繩上（地縫斜出去十四格內，`reach`，`onStrand()`）的命 −20（`snapDmg`）、往繩的兩側甩開兩格（`push`）。
  - 剪、頂、土伯照舊；紙在翻的條另寫握力或「他鬆手了（幾息）」，說法分他握著時（打、剪、頂）與鬆手時（說、剪）。
- **說**（`flipTalkHoutu()`）：原本翻過六成就說得上話（`FLIP.talkAt` 拿掉），改成他鬆手時才聽：握著時「他兩手握著總繩，聽不進話。要先讓他鬆手」。名字要是自己讀出來的（`named` 是 `'read'`，之前的存檔 `'old'` 也算）；紙一翻他自己說出名字的（`'told'`）只得到「我的名字，是我自己告訴你的」「你沒有讀到。你叫不出我」。叫得出、四角長明株、交情二十，才有「讓光穿過去」。噎鳴在他鬆手時說「父親鬆手了……現在，也許他會聽你的」。
- **翻**：翻滿了回到立冬前三天（`endApply('fan')` 記新的 `s.winter`），三天後又立冬；字幕改「回到了立冬前三天，斗柄退回三格」。
- 生存之道「守紙」「結局」兩條照新的打法改寫（中英日、提要）。
- 冒煙測試：開頭 `g.ch2.noWinter = true` 先關倒數（會把人拖下去、紙自己翻），倒數的測試自己開；v0.10.14 那一段改成「不再問、立冬自己翻」，說要他鬆手、名字讀出來，翻回到立冬前三天；v0.10.44 那一段斷碑只剩一截；新加七項：倒數（后土、噎鳴、地縫、建議下一步、見聞錄）、每天轉一格與明天立冬、立冬從地上拖下去紙自己翻與命條、繃繩先紅與打中甩開、打后土扣握力與反手一推與鬆手（紙不翻、繩不繃）再握緊、說（握著不聽、他自己說的叫不動、讀出來的才有讓光穿過去、噎鳴）、翻回到立冬前三天。`GAME_VER` v0.10.45。

## v0.10.46 紙背三塊的名字：大玄、玄丘、大幽（使用者定，`docs/DAILY.md`〈一百九十七〉）
使用者：「就用大玄、玄丘、大幽，換進遊戲裡」。名字出自〈海內經〉「北海之内，有山，名曰幽都之山，黑水出焉……有大玄之山。有玄丘之民。有大幽之國」，照原文的先後配走的先後；整個紙背照舊叫幽都。
- **名字表** `PLATES`（`ch2/back.js`，照 `plateAt()` 的號）：0 大玄（Daxuan，地縫那一塊、西、第一幕）、1 大幽（Dayou，東南與西南、南、第三幕）、2 玄丘（Xuanqiu，東北、東、第二幕）；日文照漢字。`plateName(z)`、`plateNameAt(x, y)`；`EN` 對照加三個名字。
- **頭一回走進一塊**（`plateTick()`，紙背每半息看一次、記在 `s.plates`）：打出那一塊的名字與〈海內經〉的一句（大玄「有大玄之山」、玄丘「有玄丘之民」、大幽「有大幽之國」），一塊只打一次；剛下地縫時先等四息（`arriveT`，`arrive()` 記），讓「幽都」那一張看一會兒。
- **換掉「第幾塊」**：關開了寫「往東北的玄丘」「往東南、西南的大幽」（`openGate()`）；根路單子上隔著骨縫的若木寫「隔著骨縫：玄丘還封著」、按了也這樣說（`openRoots()`、`rootTo()`）；見聞錄的維寫「隔著骨縫，玄丘還封著」，「走過的」多一行「走過的紙：大玄、玄丘」；后土初見「紙裂成了三塊：大玄、玄丘、大幽，骨縫卡著」；窮奇的命條底下寫「大玄的塊尖」、建議下一步「去大玄塊尖的大廳，斃窮奇」「斃了牠……往東北玄丘的關就開了」、窮奇的介紹與魔物誌（`ch2/xiong.js`、`ch2/ach.js`）；生存之道「窮奇」「四維」兩條（「紙背裂成三塊：地縫在大玄，東北在玄丘，東南、西南在大幽」）；「骨」的介紹（「紙背裂成三塊（大玄、玄丘、大幽）」）。中英日一起改。
- 冒煙測試加三項：名字（中英日）；頭一回走進一塊打出名字與原文、只打一次、剛下來先等；關、根路、見聞錄、后土、窮奇、生存之道、骨都寫名字。`GAME_VER` v0.10.46。

## v0.10.47 檮杌（使用者：「跟著你的建議走」，`docs/DAILY.md`〈一百九十八〉）
第二幕玄丘的凶。出處〈左傳·文公十八年〉「顓頊有不才子，不可教訓，不知話言，告之則頑，舍之則嚚，傲很明德，以亂天常」。同一則 DAILY 也定了終幕怎麼合（天柱下之戰說得動他以後，凶骨聚成渾敦、到囟裡鑿七竅才是透），那一段還沒做。
- **醒**（`ch2/xiong.js` 的 `tickTW()`）：東北報德繫上、還沒斃（`twLoose()`），走近玄丘的塊尖（`lairOf(2)`）四十格內生出來、三十四格內醒，提示「檮杌」並引〈左傳〉。命 `TW.hp` 一千八（`g.bigHp` 照難度加）、一咬二十二、走得慢（`TW.step` 0.36）；不離塊尖；逍遙不惹不動手、不吼。
- **告之則頑**（`takeK()`；`game.js` 的 `strike()` 多乘 `this.ch2.takeK(o, tl)`，`back.js` 的 `takeK()` 轉過去）：同一樣兵器連打每下少兩成五（`TW.wan`），最少兩成五（`wanMin`），換一樣兵器重新算；身上一個「頑」照連打幾下變大，頭一回提示「告之則頑」。
- **舍之則嚚**（`twTick()`）：五息沒打到（`yinIdle`），鼓起喉嚨 `yinWind` 一息二（頭上紅「嚚」、身子發紅發抖），吼一聲：六格內（`yinR`）命 −14（`yinDmg`）、懼三息半（`yinFear`，`p.fearT`），一圈波紋；冷卻七到十息。
- **斃了**：記 `s.xiong.tw`、膽氣 +170、交情 +3，提示「檮杌斃」，開 '2-1'（往大幽的關）。`LATER` 清空（原本東北一繫上就先開）；舊存檔已經開了的照舊開著。
- 命條「檮杌 · 玄丘的塊尖」（`bossBar()`）；建議下一步 `ch2-tw`「去玄丘塊尖的大廳，斃檮杌」；大地圖指路 `yd-tw`；后土送你到玄丘裡離塊尖最近的若木根下（`nearRoot(C, z)`、`sendNear(C, g, z)`、`houtuOffer()` 照塊）；斃了后土說一回（顓頊的不才子、「共工跟顓頊爭過帝」說到一半停住；終局以後換一句）；噎鳴說斗柄在抖、斃了說斗柄穩了（`yemingLines()`，「以亂天常」只在話裡）。
- `hostile()`（拿著武器按 E 先打身旁兇物）、`etick()`、`drawEnt()` 認得檮杌：一個大「檮」，身後一條長尾慢慢擺。`DB['檮杌']`、魔物誌「幽都」第十張、生存之道「檮杌」一條（專題「四凶」），中英日。
- 冒煙測試：v0.10.40 那一項改成「東北繫上不再自己開往大幽的關」；新加四項（醒與命條、建議、指路、噎鳴；頑；嚚；斃了開關、后土與噎鳴、生存之道與魔物誌）。`GAME_VER` v0.10.47。
## v0.9.152 自查：第一章主線的提示與文字（使用者：「我們自查一下目前做好的所有內容」；main 是 v0.10.48）
照第一章主線一條一條對程式，修了提示指錯、距離寫舊、少日文的地方：
- **共工之前要先造神兵**：建議下一步原本只看三隻大魔王斃了沒有，就叫人上不周山；三件神兵都要膽氣卅一重才造得出、揮得動，凡兵打共工只傷三分之一，卻沒有一條提到。`nextLate()` 加一條 `gods`：三隻大魔王都斃了（或膽氣廿二重起）、還缺神兵時出（缺哪件寫在標題，三件的料寫在說明；三隻都斃了時權重 84，排在共工那條 86 底下），三件都有了（`godWhere()`）就不出。
- **沒見過玄武就斃了共工**：「去玄洲見玄武」那一條斃了共工以後不再出（`!bs['共工']`）；真去見了，`firstTalk()` 換一份話：紙歪過、牠們都斃了、紙平了，叫你回惜字亭還願（還過的說「我都看見了」），影子照樣可以打來練手；「先不」的訊息跟著換。
- **惜字亭一定立起來**：`firstTalk()` 改用 `placePavilion(true)`。原本出生點附近找不到平地就沒有亭，之後在斃共工以前都不補，卻照樣說「立在你出生的地方附近」。
- **見了玄武有一條「回惜字亭許願」**（`wish`，許了就不出）；點亮傳送點那一條，還沒有亭時不提「惜字亭」。
- **讀完這張紙**：原本只在最後讀的是燈時才出「你讀完了這張紙」；先讀燈、最後讀別處的，`p.finished` 與那則提示都不出。`readPlace()` 讀到最後一處（不管哪一處）就算讀完。
- **青龍的距離**：「本島往東約三百八十格」是第四版的紙；第五、七版的紙上青龍在本島往東 556–595 格（`G.azureAt()` 算了六個種子）。讀洞的提示、龍回東海的提示、青龍與青鱗的介紹（中英日）、生存之道三份改成約五百七十格。生存之道「離巢穴一百六十格左右會先說一聲」是第四版的 `nestHintR()`，第五、七版是兩百四十，三份一起改。
- **天柱下的碑補日文**（`PILLAR_STELE` 的 `jaTitle`／`jaText`）：原本日文介面讀到的是英文碑文。
- 冒煙測試加兩項（神兵那一條、玄武那一條與許願、斃了共工才見玄武的話與亭；碑的日文）。

## v0.10.48 全面自查（使用者：「我們自查一下目前做好的所有內容 查一下邏輯鏈、美術、和畫面bug等等」，`docs/DAILY.md`〈一百九十九〉；併第一章 v0.9.152）
截圖看過兩章各處（中英日、手機橫拿），另外分頭審了第一章主線、第二章邏輯鏈與存檔、說明與程式對不對得上；每一條都對著程式核過才改。
### 會卡關：紙背的關與結走不到（`ch2/plates.js`）
- **寬道被骨截斷**：`shapeRaw()` 先判骨再判寬道，最小生成樹只看路線中點在不在同一塊，寬道一穿過扭出來的齒或骨圍住的飛地就斷了。照遊戲裡的要地實地灌水（關全開），十六個種子有七個從地縫走不到 0-2 或 2-1 的關、東北或東南西南的結（冒煙測試用的種子 7 就是東南、西南走不到），只能靠根路。
- 改法：`crossesBone(pts, skip, thin1)`——穿骨的寬道不畫；最小生成樹之後還沒接上大廳的要地（地縫、維、若木之根、縫口兩側），用 `platePath(k, a, b)`（同一塊、不碰骨的 A*，斜走兩邊都要空）繞一條寬道；`gateBetween()` 收集各半徑上所有的交界，照原本的順序一個個試，關兩側到各自大廳走得通（`platePath`）、關口到兩側不穿骨，才用那一處。
- 十六個種子全部走得到（三個大廳、兩道關、三角的結），若木之根也全接上了（原本有的種子只接上兩成）。生成一張紙背從約 0.2 秒變約 0.8 秒（node）。舊存檔的紙背會照新的形重算；人站的地方變成實心的，讀檔時照舊送到落腳處。
- 新腳本 `scripts/ch2-reach.mjs [幾個種子] [從哪個起]`：照 `layout()` 排要地、關全開，從地縫灌水查三個大廳、兩道關、三角的結、若木之根；動到 `ch2/plates.js` 時跑。
### 劇透
- 噎鳴的介紹（`DB['噎鳴']` 的 flavor）原本整句引〈海內經〉「共工生后土，后土生噎鳴……」，初見就說破后土是共工之子（沒識破時還被 `mask()` 換成「共工生土正」）。改成照進度的 getter：終局以前只引「噎鳴生歲十有二」，識破名字以後補「后土生噎鳴」，`kin()` 才是全句。冒煙測試的洩漏掃描加上噎鳴三種語言的介紹與「共工生后／Gonggong begat／共工、后土を生み」。
### 畫面
- **守紙那一條**（`flipBar()`）原本掛在 body、z-index 30，壓在說話框、輿圖、見聞錄上面，又蓋住「下一步」鈕；英文太長，手機上兩頭出了畫面。改掛在 `#hud`（面板一開就在面板底下），樣式移進 `style.css` 的 `#flipbar`，排在「下一步」鈕底下、可以換行；它多高寫進 `--flip-h`，`#toasts` 往下讓（手機、觸控、轉橫各一份）；`placeBars()` 量上面那一塊時連它一起量。
- **提示最多三則**（`TOAST_MAX`）：到紙背一口氣跳三則「初見」會蓋住畫面正中。多的較早那則先淡出，要緊的長提示（12 息以上，`data-long`）留到最後才擠掉。
- **繃繩的紅色預警只出一次**：`this.snapAt` 記成遊戲鐘，畫的時候比的卻是動畫鐘（`g.animT`），繃過一次以後四股繩一直畫成白色粗線。改記 `g.animT`。
- 開局五息後「聽說島上有一座塔」，人在地下時不跳。
### 說的跟做的對不上
- 生存之道「紙背」：死在紙背照地上的死法（荷包落在地上的地縫旁、人在床邊醒），原本寫「回到地上的地縫旁」。
- 生存之道「根下的人」、下一步「跟著后土走」與「請后土帶路」：v0.10.39 起他只帶西北（不要麻、沒有守結的土伯）；之後只順著根路送到離塊尖最近的若木。原本寫「教你要幾束麻、怎麼引開土伯」「繫一條要 6 束」。
- 成就「繫維」：西北記在 `s.nw`、不在 `s.knots`，繫了西北拿不到（`COND.YD_KNOT` 加 `s.nw`）。
- 「第一塊」「那一塊」的舊說法：窮奇的介紹、生存之道、魔物誌、下一步改寫大玄；打到關的訊息寫明是哪一塊塊尖（`gateOpenAt` 那一道關的 `a`），「別塊的角」寫明往玄丘等大玄塊尖、往大幽等玄丘塊尖。
- 四維：三角各有一件小事（東北繫上以後才有狐；西南的反字、東南的退潮不看繫沒繫）；交情「四角的小事」改三角；西北「就是你下來的地縫」改「你順著下來的那一截地維」。
- 噎鳴的下一步：交情（二十）是「透」的條件，不是聽不聽得進話（v0.10.45 起聽不聽得進看后土鬆手沒有）。
- 剪繩寫「拿刀」→「拿刀或劍」（`cutStrand()` 兩樣都收）；「按 G 看指路」寫明在大地圖（M）裡。
- 地上的「回紙背」：倒數中寫還有幾天立冬、翻紙中寫后土在拉總繩（原本一律寫「四維還有鬆著的」）。
- 好幾天沒進展的提醒（`nudge()`）：西北沒繫先指西北；別塊還封著的角不指；`progressDay()` 加上繫西北、斃窮奇檮杌的日子。
- 守紙那一條的說明：名字是后土自己說的（`named === 'told'`）就寫實話——這一回讓不了光穿過去。
- 立冬到了、還在等（船上、水裡）時，見聞錄與噎鳴說「立冬到了」，不再說「跟地上一起走」。
- 見聞錄斃了幾隻土伯照 `tuboN`（翻紙時一波波來的原本都記在同一個鍵）；「走過的紙」照先後排。
### 邏輯
- 網頁版（`mode 'first'`，只到第一條若木的根）不給繫西北（`canTieNW()`）：繫了會說三點鐘那頭有東西醒了，網頁版卻沒有。
- 玄丘那一段，后土「送你過去」那一頁每次搶在冷話之前，拼齊了線索也叫不出名字：那一頁也給「你是后土。」。
- 逍遙掛著沒打完、人已走開的魔王戰（`p.fight.away`）不再擋住立冬（照 `climbBlock()`）。
- 銜接：還願的結語關掉以後，還沒下過紙背的提一句「地維還垂在天柱下」；打完第一章才裝第二章的舊存檔，讀檔時地縫開了會跳一則「天柱下裂開了」（原本不出聲）。
### 第一章（v0.9.152，見上一節）
共工之前的「造神兵」、斃了共工不再叫人見玄武、許願的建議、玄武換話與亭一定立起來、讀完這張紙、青龍五百七十格與巢穴兩百四十格、天柱下的碑補日文。
### 文件
- `docs/STORY.md`：畢方掉的是畢方羽（神兵的料，不是殘體）；打共工要帶神兵是勸、不是門檻；「見四」改「見三」。
- 冒煙測試：v0.10.44 那一項加噎鳴介紹三段；新加 v0.10.48 三項（守紙那一條在 `#hud`、提示最多三則、繫維成就、關寫明哪一塊、后土帶路只講西北、生存之道、噎鳴的下一步）。

## v0.10.49 補救路、結語引向紙背（使用者：「1留著；2試試看給一條補救路；3要，且我們想想要不要給潛在的第三章提供一個彩蛋或者暗示；4強硬一點點」，`docs/DAILY.md`〈二百〉；併第一章 v0.9.153）
- **反字「共工生后土」照舊留著**（第 1 條）。
- **名字是他自己說的，也還拿得到「透」**（第 2 條）：
  - `startFlip()` 裡他自己說了名字（`named === 'told'`）時，`placeSteleA()` 在地縫邊四到十二格找一格（不擋繩、四鄰走得通）立上半截斷碑（`碣`，記 `s.steleA`），四息後提示「地縫邊震出了半截斷碑」。終局已經說破，引原文不違反「終局以前不說」的規矩。
  - `readHalf()` 分上下兩截：上半截 `readHalfA()` 是《左傳·昭公二十九年》「共工氏有子曰句龍，為——」（clue `stA`）；終局以後讀下半截，說上半截在天柱下的地縫邊。兩截都讀過，`pieceSteles()` 拼出全句「共工氏有子曰句龍，為后土，此其二祀也。后土為社；稷，田正也。」，記 `s.pieced`，「你知道該怎麼叫他了」。
  - 拼齊以後（`canKinName()`），他鬆手時說話、或「翻」回立冬前三天以後跟他說話，多一個「句龍。」；`nameKin()` 記 `named = 'read'`、`namedBy = 'pieced'`、交情 +2，他說「父親叫我的時候，就是這樣叫的」，之後跟自己讀出名字一樣，長明株與交情夠了就能「讓光穿過去」。「翻」不清這幾樣，翻過一次也來得及。
  - 還沒拼齊時，他說「我的名字是我自己告訴你的」後多一句「他往縫邊那半截斷碑看了一眼」；守紙的建議照拼了沒有換說法；生存之道「結局」加一句（不提名字）。
- **還願的結語多一行引向紙背**（第 3 條前半）：`endingText()` 在最後一句（北方的雪）之前，有第二章、拿了地維的：還沒下過紙背的寫「天柱斷的地方，紙撕開了一道縫。你帶回來的那截地維還垂在縫裡，往紙的背面去。」；下去過的寫「紙的背面你也去過了：黑紙白字，有人在那裡扳著手指數日子。」（中英日）。第三章的彩蛋與暗示先提方案，見〈二百〉。
- **造神兵強硬一點點**（第 4 條，第一章 v0.9.153）：三隻大魔王都斃了、一件神兵也沒有時「造神兵」排到最建議；共工那一條寫出還缺哪幾件、凡兵只傷三分之一。
- 冒煙測試加三項（震出上半截、拒絕時看一眼斷碑、讀兩截拼齊；叫本名、讓光穿過去、守紙說明、生存之道；結語的那一行在最後一句之前）。
## v0.9.153 造神兵的建議強硬一點點（使用者：「強硬一點點」；main 是 v0.10.49）
v0.9.152 加的「造神兵」原本一律排在共工那一條底下（84 對 86）。
- 三隻大魔王都斃了、手上一件神兵也沒有（`godWhere()` 三件都找不到）時，「造神兵」排到 90，成了最建議的一步；有了一兩件以後照舊排在共工底下。
- 共工那一條的說明，還缺神兵時寫明缺哪幾件、凡兵只傷他三分之一（中英日）。照舊不擋：凡兵也進得了不周山。
- 冒煙測試：v0.9.147 那一項改成一件神兵也沒有時最建議的是造神兵、有一件以後是共工，且共工那一條寫出還缺的。

## v0.10.50 第三章的暗示：天傾西北、被掏空的玄武（使用者：「行 跟著你的建議走」，`docs/DAILY.md`〈二百〉甲、丙、〈二百零一〉）
- **天傾西北**（甲）：第二章有了結局（`s.end`，透或斷）以後，觀星時天球繞天頂轉 `SKY_TILT` 九度，北辰從正北偏向西北，滿天星辰跟著移（〈天文訓〉「天傾西北，故日月星辰移焉」）。`game.skyTilt()` 給弧度，`sky.draw()` 收 `o.tilt` 存進 `this.tilt`，`Sky.hor()`（赤道 → 地平）多轉這一下；銀河那一層的重畫鍵帶上 tilt。高度不變，只動方位；地平線上「北」「西北」的字不動，對得出來。不加任務、不加提示。
- **噎鳴**（甲）：結局以後輪著說的話多一句——透之後「天光透下來，夜裡也看得見星了……斗柄繞著北辰轉。可是北辰……不在正中。」；斷之後「我數到斗柄該指哪裡，可是對不上……差了一點，往西北偏。」
- **被掏空的玄武**（丙）：第二章有了結局以後頭一回見玄武（`askTortoise()`），先一段：「石頭沒有動。過了很久，龜才睜開一隻眼；那條蛇盤著，不轉了。」「……你也看見了。北邊的天，斜了。」「牠又閉上了眼。」之後照常取經、說話。只說一次（記在 `p.ch2.xuanTilt`，跟第二章的紀錄一起存）。玄洲的雪沒有單獨停：雪是全島同一場天氣，要另做地方天氣才分得開，先不動。
- 冒煙測試加兩項（天傾九度、高度不變、結局以前不傾；噎鳴兩句；玄武那一句只說一次）。

## v0.10.51 饕餮；第二章的招式去重（使用者：「接著做饕餮」；「第二章的這些大小boss的技能和特點請不要重複，也不要重複於第一章的」；「1照做 放。2照你寫的改吧。3建議效果延續」，`docs/DAILY.md`〈二百零二〉）
### 饕餮（四凶之三，大幽塊尖的大廳）
出處（2026-11-27 對過維基文庫本）：〈左傳·文公十八年〉「縉雲氏有不才子，貪于飲食，冒于貨賄，侵欲崇侈，不可盈厭，聚斂積實，不知紀極……謂之饕餮」；《呂氏春秋·先識》「周鼎著饕餮，有首無身，食人未咽，害及其身，以言報更也」。都在 `ch2/xiong.js`（`TT`、`HARD`、`BAND`、`band()`、`ttLoose()`、`tickTT()`、`ttTick()`、`ttBite()`、`ttStep()`）。
- **醒**：大幽的東南或西南繫上一條（`ttLoose()`），人走到塊尖四十格內生出來、三十四格內醒，頭一回跳一則說牠是什麼。命兩千四（照難度加）。
- **有首無身**：不走（`act()` 只轉頭）。命與饑記在存檔 `s.tt`，人走開再回來命不回滿。
- **周鼎著饕餮**：刀兵完全傷不了，`takeK()` 回 0，砍上去飄「鼎」；`game.js` 的 `strike()` 傷害是 0 時不飄「−0」。
- **不可盈厭**：頭上寫「飽」「饞」「饕」，外面一道弧是饑（人在大廳一帶每息漲 `TT.rate` 四）；越餓咬得越遠（`TT.reach` 一、二、三格，地上一圈虛線框）、越勤（`TT.gap` 三、二點二、一點五息）、越狠（`TT.bite` 二十、二十四、三十二）。命條旁也寫牠多餓。
- **食人未咽，害及其身**：張口零點七息，咬的是你手上（囊裡選中的那一樣）的東西——
  - `HARD`（土伯角、柱石、角燈）：飽的時候嚐一口吐出來，落在腳邊的小囊；饞的時候牠自傷一成二、饕的時候兩成五（`TT.self`），你也挨半口。
  - 吃的：吞了，饑降六十（`TT.sate`），不咬你；不回命（封豨吃桑回命，這裡不重複）。
  - 別的：咬你一口，「冒于貨賄」從囊裡叼走一樣東西，記在 `s.ttLoot`。
- **聚斂積實**：斃了，叼走的照原樣（耐久等）全吐出來（`disgorge()` 走 `giveNear`）；沒斃牠就到了結局，也一併還；膽氣 +190、交情 +3。囟還沒做；做了以後，往囟的路照 `slain(C, 'tt')` 開。
- 大廳四十格內靠壁的格子有一成一是天柱的碎屑「柱」（`back.js` 的 `ZHU_TT`、`backTile()`），帶鎬就鑿得出柱石。
- 后土（`houtuLines()`）：「縉雲氏的不才子」「周人把牠鑄在鼎上……吞得太多，傷的是自己」「貪的東西，以為什麼都吞得下……一整張紙也是」（小破綻，不說破）、「還有一個」。噎鳴：醒著說「不可盈厭」，斃了問「牠是噎死的？」。
- 建議下一步 `ch2-tt`（大幽另一條還鬆著、四條都繫上了也列）、大地圖的指路 `yd-tt`、后土「送你過去」送到大幽、生存之道「饕餮」一條（專題「四凶」）、魔物誌幽都第十一張。
### 招式去重（第 2 條「照你寫的改吧」）
- **檮杌・嚚**：一吼，六格內命 −14、手上的兵器脫手，落到離牠那頭三格外的小囊（`disarm()`、`TW.yinThrow`）；撿回來照舊回具欄。原本是懼三息半，跟蠱雕的啼重複。
- **窮奇・翼越**：拿掉地上的影子、落地砸一圈與落地愣一下（跟蠱雕重複，`QQ.leapDmg`、`QQ.stun` 拿掉）；飛起一息多以後，越過壁落到你背後（你面向的反面那一格），接著從後面撲首。
- **玄狐**：拿掉大尾巴掃暗燈（跟第一章魄吹燈重複，`FOX.dim`、`dimK`、`lightK()` 那一乘拿掉）；扮成一盞燈，沒人看見時走到黑水邊蹲著（`foxTrap()`），你走到兩格內（`FOX.reveal`）才露原形跑掉。角燈「玄狐掃不暗」改成「角罩硬，饕餮咬了傷自己」。
- **玄虎**：拿掉一嘯方向顛倒（跟共工的星移斗轉、大風的扶搖重複）；〈頤〉「虎視眈眈，其欲逐逐」（對過維基文庫本，作「顛頤吉，虎視眈眈，其欲逐逐，无咎」）——你面朝牠（左右六十度、十二格內、看得見，`watched()`）牠伏著；你一背過身，牠一步零點一五息逼上來（`HU.stalk`，比你走得快），挨著就撲。
- **土伯**：拿掉直線衝撞（跟封豨的豕突、野豬野牛重複，`chargeLine()`、`endCharge()`、紅虛線拿掉）；〈招魂〉「逐人駓駓」——追著你一步從零點三息快到零點一五息（`TUBO.accel`、`tuboStep()`），斷一節就慢一點（`tuboTop()`：九節零點一五、剩一節零點二七），追不著了慢慢緩下來。
- 生存之道、魔物誌、各自的 flavor、黃獸的話、第一條若木的指引照著改。
### 文件
- `CLAUDE.md`：多一條一直有效的規矩（第二章大小魔王與生靈的招式不重複；減益可以延續第一章的）。
- 冒煙測試：新加 v0.10.51 五項；v0.10.4 土伯、v0.10.9 玄狐、v0.10.17 角燈、v0.10.18 玄虎、v0.10.40 窮奇、v0.10.47 檮杌、v0.10.23 魔物誌張數照新的改。

## v0.10.52 紙背的瞬移：明與網目（使用者：「第二章紙背我覺得可以做瞬移（空腔跳轉和類似於第一章的傳送點系統）功能」→「跟隨你的建議走」，`docs/DAILY.md`〈二百零三〉〈二百零四〉）
新檔 `ch2/way.js`（`window.CH2_WAY`，`index.html` 接在 `ch2/xiong.js` 後面）。根路（v0.10.9）連的是地上點亮過的若木；這兩樣連的東西不一樣：
- **甲　明**（以光為記、空腔跳轉；〈天問〉「何闔而晦，何開而明？」，對過維基文庫本）：
  - 在紙背半徑八格以上的空腔裡、離空腔邊兩格以上放一朵若華（`back.js` 的 `place()`；種長明株的那一朵不算），那片空腔就記成一處「明」（`mark()`、`caveAt()`，記在 `s.ming`）。
  - 面向那朵若華按 E，開的是根路那一面（`#tele`，`openMing()`）：列出別處的明（塊名、在什麼旁邊、在你哪個方向），另有一顆「摘下這朵若華」。原本按 E 是摘。
  - 跳過去力五，不要符紙、不扣飽（`MING.sta`、`goMing()`）；一塊紙最多八處（`MING.max`）；若華摘了、被蓋了，那一處就不算（`marks()`）；隔著還封著的骨縫跳不過去。
  - 大地圖的指路標最近的三處明（`places()` 接進 `guidePlaces()`）。
- **乙　網目**（順著繩走；《呂氏春秋·用民》「壹引其綱，萬目皆張」，對過維基文庫本）：
  - 地縫（西北蹏通）與繫上的結都是后土網上的一目（`nodes()`）；西北繫上了才有網（`netOn()`）。
  - 面向繫上的結按 E（`back.js` 的 `gather()`；原本只說「已經繫上了」），或在地縫的選單選「順著繩滑過去」（`askCrack()`），開根路那一面列出別的目；滑過去力五，不要符紙（`NET.sta`、`goNet()`）。
  - 翻紙的時候繩繃著、剪斷以後（斷）繩沒了，都走不了。
- 兩樣都照根路擋魔王戰、試煉、水裡、船上（`blockText()`；不走 `gateBlock()`，那一個會查符紙與飽）。網頁版（只到第一段）都沒有。
- 面板上的字不經 `game.js` 的說話與提示，自己過假名（`showPanel()` 套 `C.mask()`）：識破以前寫「土正」，不提早說出「后土」（截圖時看到英文版寫了 Houtu，改的）。
- 建議下一步：還沒記過明、囊裡有若華時列「在大空腔裡放一朵若華」（`ch2-ming`）；網上有兩目以上、還沒滑過時列「順著繩走」（`ch2-net`）。生存之道「明與網目」一條（專題「下去與看見」，網頁版不列）。
- 冒煙測試加 v0.10.52 三項（記、上限、網頁版；按 E 開的是跳、跳的代價、摘了就不算、封著的過不去、地圖、建議；網目、地縫的選項、翻紙、剪斷、網頁版、生存之道）。
- **劇本同步**（使用者：「主線故事的改動請同步到那個md文件裡」）：`docs/STORY.md` 補上 v0.10.49 的補救路與還願結語那一行、v0.10.50 的天傾西北與玄武那句、v0.10.51 窮奇的新招、v0.10.52 的明與網目，「還沒做」那一節照新的狀態改；`docs/STORY-CH2.md` 的窮奇兩句改成遊戲裡現在的字、斷碑那一步註明補救路、「要使用者定的」註明都定了。`CLAUDE.md` 的每次必做多一條：動到主線故事時同步這兩份。

## v0.10.53 初見后土送三朵若華（使用者：「若華數量要不要漲一點」→「甲」，`docs/DAILY.md`〈二百零五〉）
- 第一次在若木的根下見到后土，開場白多一句「他手裡握著三朵若華，沒有回頭，往身後一遞。」，囊裡多三朵若華（`back.js` 的 `huaGift()`、`HUA_GIFT`=3、旗子 `st.huaGift` 記哪一天給的）。只給這一次，之後若華照舊從根梢摘、三日再開（`HUA_REGROW` 不動）。
- 在開場白打開以前先遞到手上：對話用 Esc 關掉也拿得到；開場白重演（四維還沒記上時，v0.10.35）那一句不再出現、也不再給。囊滿了用小囊擱在腳邊（`g.giveNear()`），訊息寫擱在哪裡。
- 舊存檔（見過他、沒拿過）：下回跟他說話，劇情的話（繫維、窮奇、長明株、四角小事）說完以後、每天重複的話（立冬倒數、送你過去、久了沒動靜的提點）以前補給一次：「他沒有回頭，從根梢折下三朵若華，往身後一遞。「拿著。紙背黑。」」。
- 為什麼是后土給、不是噎鳴：噎鳴託你辦的小事裡有一件是向你要一朵若華，他給就前後矛盾。后土冷，可是他要你活著去繫維。
- 網頁版（只到第一條根）后土不在，不給。
- 冒煙測試加 v0.10.53 兩項（初見多三朵與那一句、重演不再給；囊滿擱腳邊、舊存檔補給一次、網頁版沒有）。
- 劇本同步：`docs/STORY.md` 第一幕土正初見那一條補上遞若華。

## v0.10.54 地上的小囊標在大地圖；黑水吞扔進去的東西（使用者：「地圖上可以標記嗎？」「黑水我覺得可以增加設定：人可以活著出來，隨身物品不會有任何問題，但是丟進去的散件就要消失（可能前期需要提醒玩家」，`docs/DAILY.md`〈二百零六〉）
- **大地圖標小囊**（`render.js` 的 `drawBigMap()`）：看過的地方，地上每一個小囊（囊滿擱下的、扔的）畫一枚褐底的「囊」印；扔的那種淡一點（十九日會散）。荷包不標。兩面紙都標，地上那一面也有。
- **黑水**：
  - 人走得進也走得出，身上帶的不濕不壞（原本就是這樣，這一版寫明）。
  - 站在黑水裡扔（`openToss()`）：不擱小囊，東西沉下去就沒了。扔的那一面多一行朱字「你站在黑水裡：扔下去就沉了，找不回來。」、按鈕寫「扔進黑水」、下面的說明改成「要留著再撿，先上岸再扔」（`back.js` 的 `sinkHere()`／`sinkText()`／`sunk()`，`game.js` 的 `sinkNote()`、`toss.sink`；字放在第二章那邊，試玩版不帶）。沉了幾個記在 `st.sunk`。
  - 拓片沉不下（`NOSINK`）：只有一張、西南的反字要用，扔回去「又漂回你手上」。
  - 囊滿了擱下的小囊、上岸扔的小囊，都不落在黑水上（`dropSack()`、`tossSpot()` 的空地多一條 `w.raw(x, y) !== '黑'`）。原本黑水算「地」，小囊可能擱在黑水上、把那一格黑水蓋掉。
  - 第一次踩進黑水提醒一回（`st.blackTip`）：「走得出來，身上帶的不濕不壞；可是站在黑水裡扔的東西，沉下去就找不回來了。要扔，先上岸。」
  - 黑水的說明（`DB['黑']` 的 `flavor`／`enFlavor`／`jaFlavor`）與生存之道「紙背」一條（中英日）照著補。
- 冒煙測試加 v0.10.54 兩項（提醒一回、黑水裡扔的那一面與沉掉、拓片沉不下；上岸扔照舊、囊滿不落黑水、黑水沒被蓋、大地圖的「囊」與扔的淡一點、說明）。

## v0.9.154 大地圖標地上的小囊（使用者：「第一章我覺得也可以加」；同 `main` 的 v0.10.54，合進 `main` 是 v0.10.55；`docs/DAILY.md`〈二百零六〉在 `main`）
- 大地圖上，看過的地方每一個小囊（囊滿擱在床邊或腳邊的、扔的）畫一枚褐底白字的「囊」印；扔的那種淡一點（十九日會散）；荷包不標（`render.js` 的 `drawBigMap()`，跟 `main` 那一段一字不差）。
- 黑水那一半是第二章的，不倒回來。
- 冒煙測試加 v0.9.154 一項（擱下的與扔的都標、扔的淡、荷包不標）。

## v0.10.55 合第一章 v0.9.154（大地圖標小囊）（使用者：「第一章我覺得也可以加」；第一章那一節見上面 v0.9.154）
- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.55。`render.js` 的那一段兩邊一字不差，`main` 這裡從 v0.10.54 起就有，這一版沒有改遊戲。
- 冒煙測試多了第一章那一項（v0.9.154，地上那一面的小囊、扔的淡、荷包不標）。
- v0.10.54 那一項換 `fillText` 改成照 v0.9.10 那樣換原型上的：第一版把自己的掛在那張畫布上，`ch1` 跑全套時擋住了後面 v0.9.10 那一項（`main` 剛好排在後面，沒踩到）。
- `docs/DAILY.md`〈二百零六〉的缺口那一條註明第一章也加了。

## v0.9.155 桌面版冒煙測試：點「落筆」放寬到四十五秒、逾時再試一次（使用者要的；合進 `main` 是 v0.10.56；`docs/DAILY.md`〈二百零七〉在 `main`）
- 2026-11-27 `ch1` 那一回（#314 合併後）Windows 失敗在打包好的 exe：點 `#btn-new` 三十秒沒回，測試逾時中止；同一回開發版那一輪與 Linux 都過，重跑也過，最新的 `main` 也過——偶發的慢，不是程式錯。
- `desktop/smoke.mjs` 新加 `startNew(page, label)`（`START_T`=45000）：點「落筆」與等 `window.XIEYI.game` 都放寬到四十五秒（原本點是 Playwright 預設的三十秒、等是十五秒）；逾時就再試一次，再逾時才讓測試失敗；不是逾時的錯照舊馬上失敗。再試之前先看第一下是不是其實已經生效（遊戲已經在、或起始頁已經收起來），是的話只再等、不再點；頁面卡住時看不了狀態，等四十五秒就當作還沒點。再試時印一行 `NOTE`，CI 的紀錄看得出這一回慢過。
- 兩處都換成它：第一座島、第二個 Steam 帳號開新島。
- 驗過：拿假的 page 試七種情形（照常、點逾時但其實開了、點逾時而起始頁已經收起來、連兩次逾時、等逾時兩次、不是逾時的錯、頁面卡住一陣又好），都照預期；本機 Linux 用 xvfb 真的開 Electron 跑桌面冒煙測試，二十七項全過。
- 11 月 24 日 `main` 那一次 Windows 失敗（`build-single.py` 印中文頓號時 Windows 主控台用 cp1252 編碼出錯）已在 v0.10.8 補修修好；`ch1` 的 `build-single.py` 沒有那一行，這一版都不用改。

## v0.10.56 合第一章 v0.9.155（桌面版冒煙測試放寬、逾時再試一次）；渾敦與囟的設計（使用者：「跟著你的建議走」，`docs/DAILY.md`〈二百零七〉〈二百零八〉；第一章那一節見上面 v0.9.155）
- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.56。`desktop/smoke.mjs` 的 `startNew()` 兩邊一樣；這一版沒有改遊戲。
- 〈二百零七〉寫下這一回的分析：落筆在點的那一下同步生成整座島，`click` 要等它跑完；慢的 Windows 測試機會擠不進三十秒。再試之前先看第一下是不是其實生效了，免得把會過的弄成失敗。治本（落筆先收起起始頁、下一幀再生成）會動到開局流程，這一版不碰。
- 〈二百零八〉寫下渾敦與囟的打法（還沒做）：后土帶你順總繩滑到囟；渾敦無面目（沒有正面）、識歌舞（招落在戰鬥音樂的拍子上，地上一圈跟著亮）、沒有命條，只能繞到亮著的竅位用鎬鑿，七竅開完就是「透」。兩段引文對過維基文庫本。`docs/STORY.md` 的那一條照著補。

## v0.9.156 所有版本剛進遊戲預設繁體中文（使用者：「所有版本剛進遊戲默認選擇繁體中文而不是英文版」；合進 `main` 是 v0.10.57；`docs/DAILY.md`〈二百零九〉在 `main`）
- `src/en.js` 的 `AUTO` 關掉：沒選過語言的人，不再照 Steam 的遊戲語言或系統語言猜（v0.9.86 起英文系統開英文、v0.9.98 起日文系統開日文），網頁版、試玩、桌面版、Steam 一律繁體中文。選過的（`xieyi.lang` 有值）照選的；`guess()` 與 `JA_AUTO` 留著不用，要回頭只改一個字。
- 之前沒選過、被猜成英文或日文的玩家，下次開遊戲會是繁體；起始頁右上角照舊點得到 English／日本語。
- 冒煙測試：v0.9.81／v0.9.86／v0.9.98 那三項改成新的預設（英、德、日、繁、簡系統沒選過都開繁體；選過英文、日文的照舊）；`desktop/smoke.mjs` 的註解跟著改（那一項本來就兩種標題都認）。
- `CLAUDE.md` 的「語言」加一條預設語言的規矩。

## v0.10.57 合第一章 v0.9.156（所有版本剛進遊戲預設繁體中文）（使用者：「所有版本剛進遊戲默認選擇繁體中文而不是英文版」，`docs/DAILY.md`〈二百零九〉；第一章那一節見上面 v0.9.156）
- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.57。`src/en.js` 的 `AUTO` 關掉，第二章這條線（網頁版、桌面版、Steam 的本體與第二章）也一律繁體開始；選過的照選的。
- 〈二百零九〉寫下原本怎麼猜、為什麼留著 `guess()`、以及不懂中文的玩家第一眼看到繁體這個取捨。`CLAUDE.md` 的「語言」那一條規矩從 `ch1` 合過來。

## v0.10.58 戰鬥音樂進遊戲（使用者：「照建議」——所有大魔王戰一起接，`docs/DAILY.md`〈二百零八〉五、〈二百一十〉）
- 2026-11-25 的試聽稿搬進遊戲：`src/fightmusic.js`（`window.FIGHT_MUSIC`，全靠 Web Audio 現場合成、沒有音檔；借第二支預告〈戰〉的旋律，羽調五聲，琵琶、揚琴、箏、大阮、太鼓……）。兩種：`boss`（每分鐘 144 拍）、`gong`（152 拍，共工那一段）。
- 什麼時候放（`game.js` 的 `fightKind()`）：第一章四隻大魔王（共工放 `gong`，其餘 `boss`）、玄武的試煉（打影子）、紙背的三凶醒著命條亮著（`back.js` 的 `fightKind()`，`boss`）、翻紙時跟后土那一場（`gong`）。走出地界（`fight.away`）不放。
- `musicTick()` 每半息問一次（`MUSIC_EVERY`）：魔王的命越少越激烈（`fightFrac()`，激烈程度 0.3–1）；音量跟暫停面板「背景聲」那一條、靜音（N）照舊；暫停或開著介面跟背景聲一樣壓到三成（照背景聲的 `AMB.state()`）；打的時候背景聲讓開（`ambScene()` 回空）。這一場裡斃了魔王（斃的時候在這一首開始以後，`musicSince`）、四秒內收起的，收在「贏」的那一聲（`MUSIC_WIN_MS`；第一章看 `bossZero`，紙背看 `xiong.js` 的 `kill()` 記的 `C.slainT`），其他（走開、死了）照常淡出。全套跑的時候抓到：剛在別處斃了一隻凶、接著走開另一場，原本也算成贏，改成只認這一首裡斃的。
- 拍子（給下一版的渾敦「識歌舞」）：`FIGHT_MUSIC.clock()`（Player 的 `clock()`，照 AudioContext 的時間：聽到的拍就是算的拍）；`game.js` 的 `fightClock`（`src` 是 `music` 或 `game`、`bpm`、`beat`）——聲音關著、沒有音樂時照遊戲時間數（`FIGHT_BPM`，暫停不走）。
- 試玩版不帶 `src/fightmusic.js`（`build-single.py` 的 `DEMO_SKIP`；試玩沒有大魔王）。冒煙測試開頭關掉（`g.musicOn = false`），專門的測試自己開。
- 冒煙測試加 v0.10.58 兩項（放哪一種、背景聲讓開、走出地界、斃了收在贏、走開淡出、試煉、翻紙、紙背以外；拍子照遊戲時間數、暫停不走、關掉不放）。另在允許自動播放的瀏覽器裡真的放了一回：`SFX.out` 有聲、拍子照音樂走（每秒約 2.4 拍）、斃了以後收乾淨。
- `ch1` 這一版不帶（新東西不倒回第一章那一條線）。

## v0.10.59 共工那首戰鬥音樂激昂一些、換自己的旋律（使用者：「Boss fight 很好了，gong fight 可能需要激昂一些些」「旋律也要改一改，和 boss fight 不同點更多一些」，聽了試聽檔：「非常好，就這一版了」；`docs/DAILY.md`〈二百一十一〉）
- 大魔王那首（`boss`）不動。共工那首（`gong`，打共工、翻紙時跟后土那一場）調了五處（`src/fightmusic.js` 的 `FLAV.gong`）：
  - 快一點：每分鐘 152 → 158 拍（`game.js` 的 `FIGHT_BPM` 跟著改）。
  - 歇段少、升段多：歇段（鼓收成心跳那一段）最多隔六段一次、最少隔三段（原本五、二），甲段後接歇段的機會從兩成五降到一成五；歇完接升調段（乙·升）的機會從六成提到七成，乙段後轉升調段從兩成提到兩成八。
  - 推力層提早：大鼓（堂鼓）從激烈程度 0.55 起（原本 0.7）、銅管加倍從 0.35 起（原本 0.45）、偶數小節的銅管與鈸從 0.3／0.5 起（原本 0.4／0.6），揚琴十六分音符在 0.55 以後加進來（原本共工這首沒有）。
  - 主題（琵琶）與銅管在混音裡往前一點（×1.12、×1.15）。
- 同一個種子、同一場打法（76 息，第 70 息斃了）量過：平均響度 −28.1 → −27.8 dB，頻譜重心 482 → 516 Hz（亮一點）；段落從「起、甲、乙、歇（31.6 息）、乙、甲、乙」變成「起、甲、乙、乙·升（30.4 息）、甲、乙、歇（66.9 息）」——中段的歇換成升調段，歇挪到很後面。
- **共工自己的旋律**（使用者接著說：「旋律也要改一改，和 boss fight 不同點更多一些」）：原本兩首用同一個主題（〈戰〉片頭的撥弦 D–G–E–C–A，一路往下），共工只多一句自己的回答。這一版共工換成自己的一套（`PH.GX`／`GY`／`GXd`／`GPeak`／`GK`）：
  - 主題 `GX`：一路往上衝——A E A，附點的 C–D–E，E 輪指，G A 撞到頂（A5），落在 D。
  - 回答 `GY`：A A A 同音撞三下、往下踩到 D，再 E G A 一提，跌到低處 A 輪指。
  - 縮句 `GXd`（一小節）、頂點 `GPeak`（掃弦、A5 輪指，一串十六分音符往上衝；大魔王的頂點往下）。
  - 歇段 `GK`：A 與 E 的輪指低一個八度（大魔王歇段在 A4、E5）；起段也用它。
  - 甲段：主題（銅管跟著）、回答、主題低一級或兩句縮句、回答（或原本共工那一句 `Yg`）；乙段：主題、回答高一級、縮句高一級再高一級（銅管跟著）、衝到頂點。
  - 調、和聲、伴奏型、樂器不動，跟大魔王那首仍聽得出是同一套。只放琵琶那一聲部算過：有聲、不破音。
- 冒煙測試 v0.10.58 那兩項的拍數跟著改成 158。

## v0.10.60 渾敦與囟（終幕第二段；使用者：「照建議」「好」，`docs/DAILY.md`〈二百零八〉〈二百一十二〉）

- **接上**：天柱下立冬之戰說動后土、選「讓光穿過去」，不再直接是「透」。改成 `CH2_HUNDUN.begin()`：他鬆了手，網卻還在收——網裡卡著的東西順著總繩聚到囟裡，成了渾敦。紙先頂回一半（`H.pCap`=0.5，`f.p` 最多一半），翻紙中的土伯收掉，只剩一個鈕「順著總繩過去」（`toHub()`）。
- **囟裡的那一塊**：囟（`plates.js` 的 `HUB`）圓心半徑十格（`H.R`）打開成地（「白」），正中三乘三是渾敦的身子：新地 `渾`（身子，紅光）、`竅`（亮著的那一竅）、`光`（開了的竅＝天窗，白光），都在 `ch2/hundun.js`、加進 `G.BACK_INK`；`build()`／`unbuild()`。翻了（回到立冬前三天）或剪斷四股，`reset()` 把囟封回去。讀檔回來那一塊沒存下時，`tick()` 照竅的紀錄再聚一次。
- **打法**（三樣是兩章的魔王沒用過的）：
  - 無面目：沒有朝向；刀劍打身子「沒有要害」（飄字＋一句話）。
  - 識歌舞：招落在戰鬥音樂的拍子上（`g.fightClock`，沒有音樂時照 158 拍自己數），地上一圈每拍亮一下、小節頭最亮。「歌」是幾道從身子射到囟邊的直線（`H.spokes` 二到四道），「舞」是四翼掃兩個對角的象限（兩條軸線上安全），兩下換一種；預告照難度提早二到三拍（`H.warn`），幾小節一招（`H.every`）；挨打照難度 6／10／16／22（`H.dmg`）。`pattern()`、`tick()`。
  - 鑿七竅：沒有命條。身子邊上八格輪著亮一竅（`D8`），繞過去、面向它、拿鎬按 E 鑿；一竅要鑿幾下照難度 2／3／4／5（`H.need`），一下耗力二、隔○點三息；挨了打這一竅重來（`h.hits` 歸零）。沒拿鎬說「要拿鎬才鑿得開（O 換農具）」。`gather()`。
  - 命條那一格寫「渾敦 n／7・鑿開的竅（拿鎬）」（`bossBar()`）；戰鬥音樂照共工那首（`fightKind()` 回 `gong`）。
- **時間**：后土在囟邊握著繩（`houtuAt()`，原本地縫下那個走過來），紙照舊翻、慢一半（`H.flipK`），不打不剪不頂、繩不繃（`flipTick()` 先接走）；翻滿了照舊是「翻」。守紙那一條改寫成「紙在翻：n成（后土握著繩，慢一半）　渾敦：七竅開了 n 竅」加怎麼鑿、怎麼躲（`barText()`）。
- **進出**：在地縫這一面面向「罅」按 E（翻紙中原本是頂）或跟后土說話，是「順著總繩過去」（`talk()`／`askCrack()`，寫著開了幾竅）；死了回來竅照舊。囟四周是走不過去的「囟」，所以在囟裡跟后土說話是「順著總繩回地縫」（沒帶鎬的出路）；到囟時身上沒有鎬（具欄或囊，`hasPick()`）會提醒。渾敦那一段拿著兵器在后土身旁按 E 是說話，不再是打他。
- **散成光**（使用者照建議定）：第七竅開了，渾敦不死、散成一團光（`finish()`，八格都成「光」）；后土鬆開總繩，只說前半句「……我沒騙你。」，接著是「透」。
- 第一次到囟有一則提示（十二息）；生存之道「紙背」多一條〈渾敦〉（中英日，專題「四凶」裡），〈結局〉改寫「讓光穿過去」以後要先鑿開渾敦的七竅。
- 冒煙測試 v0.10.60 三項；之前兩處走到「透」的測試改成先鑿完渾敦（`CH2_HUNDUN.finish`）。`GAME_VER` v0.10.60。

## v0.10.61 渾敦那一段四股繩剪不得（使用者：「要擋住」，`docs/DAILY.md`〈二百一十二〉三、〈二百一十三〉）

- 說動后土、渾敦還在囟裡的時候（`CH2_HUNDUN.active()`），拿刀劍面向一股繩按 E 只說「網已經收了，四股繩都攥在后土手裡。你跟他說好了的——剪不得。」，不開剪繩的框（`cutStrand()` 開頭擋）；`doCut()` 也擋，剪繩的框開著時才說動他也剪不了。所以說動了他以後只剩兩條路：鑿完七竅是「透」，紙翻滿了是「翻」。
- v0.10.60 加的「剪斷四股時囟封回去」（`endApply('duan')` 裡的 `CH2_HUNDUN.reset()`）留著當保險。
- 生存之道〈渾敦〉補一句「這時四股繩都在他手裡，剪不得」（中英日）。
- 冒煙測試 v0.10.60 第三項多查這一條（`noCut`）。`GAME_VER` v0.10.61。

## v0.9.157 觸控的平板、大手機：介面縮到一半以下（使用者附平板橫拿的截圖：「手機版介面需要大量優化，包括所有按鈕和地圖之類的（除了遊戲介面本身）都要至少縮小 50%」；合進 `main` 是 v0.10.62；`docs/DAILY.md`〈二百一十四〉在 `main`）

- 原因：手機那一套縮小規則（v0.9.131–v0.9.143）只看「畫面高 500 以下」。觸控、高 500 以上的畫面（平板、大手機；截圖那台量起來約 950×590）照桌面排：按鍵列兩行、具欄與囊排滿半個畫面、右下四顆鈕壓在右上的鈕上、搖桿壓在衣甲與山海衣的開關上、訊息框佔掉畫面正中。
- `style.css` 最後一段 `@media (pointer: coarse) and (min-height: 501px) and (min-width: 561px)`（`html:not(.rot)`；直拿轉橫的手機、高 500 以下的手機照舊）：
  - 收起：按鍵列 `#keys`（沒有鍵盤）、衣甲下的數值、山海衣的開關（收進暫停面板，跟手機一樣）。
  - 縮到一半：印、五條（連數字）、衣甲（排成一列放在五條底下）、狀態列（字 8 點，不用 zoom，`placeNext()` 照它量）、經珠、膽氣、右上四顆鈕、同伴、底下整排（具欄、囊、提示、命條）、挪到上面的命條、訊息（`#toasts`，top 照 zoom 除回去）、成就卡、落水的紅框、船艙、「下一步」鈕與開局教程框（這兩個用 `transform: scale(.5)`，位置不動）。魂環連小地圖縮到 .4。
  - 搖桿 116 → 58、四顆鈕 52／64 → 26／32；搖桿、四顆鈕、右上的鈕、「下一步」外面多一圈看不見、按得到的地方（`::after`／`::before`），看起來一半大、手指一樣按得到。
  - 遊戲畫面（一格 40 點）不動；說話框、暫停、製作、生存之道、大地圖這些面板不動。
- 冒煙測試 v0.9.157：觸控的 950×590、1180×735、直拿的 820×1180，量印、魂環、具欄的格、右上的鈕、狀態列、「下一步」、訊息、提示、搖桿、四顆鈕都在桌面大小的一半以下（容一點五點），按鍵列與山海衣的開關收起，彼此不相壓、不出畫面，一格多大不變，按在「取」外面四點也算按到。`GAME_VER` v0.9.157。

## v0.10.62 合第一章 v0.9.157（觸控的平板、大手機：介面縮到一半以下）（使用者附平板橫拿的截圖：「手機版介面需要大量優化，包括所有按鈕和地圖之類的（除了遊戲介面本身）都要至少縮小 50%」；`docs/DAILY.md`〈二百一十四〉）

- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.62；做了什麼見上面 v0.9.157 一節。
- 第二章多兩處（`style.css` 那一段）：訊息的位置照舊加上守紙那一條的高（`--flip-h`）；守紙那一條（`#flipbar`）在平板上字縮一半（6.5 點）、排在「下一步」底下，不用 zoom，`flipBar()` 照它的 `offsetHeight` 量的高才對。
- `docs/DAILY.md`〈二百一十五〉：第一章與試玩的指引——盤點現有的十四種、找出缺口、提幾個方向（還沒做，等使用者選）。

## v0.9.158 觸控的情境鈕、調整介面（第一步）、視角高低（使用者：「手機版我覺得可以消除介面最下面的鍵位教程，從而可以多放幾個手機版按鈕」；合進 `main` 是 v0.10.63；`docs/DAILY.md`〈二百一十六〉在 `main`）

- 按鍵列：觸控的畫面本來就收起了（手機 v0.9.131、平板與大手機 v0.9.157）；這一版用空出來的地方多放鈕。
- 四顆鈕（取放吃造）左邊多兩行小鈕（`index.html` 的 `#tp-more`、`src/touch.js` 的 `MORE`），從四顆鈕旁邊往左排、上下兩行、底邊對齊：
  - 常駐：睡（R）、捉（=）。
  - 看情境（跟按鍵列同一組，`keysCtx()` 把情境存在 `g.keyFlags`）：武（P，帶著武器）、農（O，帶著農具）、換（/，兩樣都有）、神（L，帶著神兵）、彈（Y，有彈弓）、天（T，觀天）、艙（B，船艙有船或在船上）、餵（Q，附近有鷹；試玩沒有）。
  - 按下去送的是同一個鍵（按住就是按住），遊戲不必另寫一套。行船照舊推搖桿開船。
- 觀星：原本觀星時整組觸控鈕收起，觸控的人沒有路回神；現在觀星時只留一顆「低頭」（右下角），點了回神（`#touchpad.gazing`）。
- 大小：桌面上開觸控 40 點、手機 34 點（高 330 以下 30 點）、平板與大手機 22 點（照 v0.9.157 一半大，外面多一圈按得到的地方）。
- 命條也讓開這兩行（`placeBars()` 的牆多一個 `tp-more`）：iPhone 13 上命條留在提示上方時右端伸進小鈕十三點，就照原本的保險挪到正上方（不相壓）；高 330 以下（iPhone SE）讓不開——讓開了就擠到正上方蓋到人——所以不讓，大魔王、小魔王都在時命條會蓋到小鈕，留給下一步的逐鈕設定。SE 上兩行小鈕抬到具欄上面（底 70）。v0.9.143 的測試改成：平板與 720p 開局的命條留在提示上方，手機可以挪上去，各種畫面都不相壓。
- 調整介面（使用者：「能不能做一個讓玩家自己設置各個地方按鍵的位置和大小這個功能？」；`src/layout.js`、`#layedit`，算面板、在 `PANELS` 裡）：暫停面板觸控那一行「調整介面」打開；十二塊（印、五條、衣甲、狀態列、小地圖、右上的鈕、下一步、訊息、具欄與囊、搖桿、四顆鈕、小鈕）各一個框，拖動移位置（中心留在畫面內）、選中按 −／＋ 調大小（50%–200%）、還原這一塊／全部還原；調整時遊戲停著、按鍵不送進遊戲，觸控鈕露出來給人拖、情境鈕全部露出、訊息放一則樣本；那一條擋住框時「挪開這一條」在中、上、下換。存在 `xieyi.layout`，照畫面分三套（手機、平板與大手機、電腦）；套的時候用 CSS 的 `translate`、`scale`，在 zoom 過的塊裡把點數除回去；直拿轉橫時拖動方向照轉過去的畫面算。這是第一步：使用者接著要「每個鈕都能單獨設置（位置、大小、隱藏）」、五套鍵位、手機／手柄／電腦都要有，設計在 `docs/DAILY.md`〈二百一十七〉，下一步照那裡做。
- 視角高低（使用者：「並還有玩家設置遊戲視角高低的功能」）：暫停面板多一行「視角：低・標準・高・更高」（調整介面那一條也有），一格的大小乘 1.25／1／0.85／0.7（`render.js` 的 `resize()`，最小 12 點），存在 `xieyi.view`（標準不存）。高看得遠、字小；低看得近、字大。
- 搖桿的半徑改照畫面上的大小算（玩家可以放大縮小搖桿）。
- 冒煙測試 v0.9.158：手機 750×342 開局只有睡、捉、天；帶刀與鎬多武、農、換；點「武」拿起刀、點「換」換成鎬；兩行小鈕在四顆鈕左邊、底邊對齊；觀星時只剩「低頭」、四顆鈕收起，回神後照舊。調整介面：十二個框都在、遊戲停著、按鍵不進遊戲、拖搖桿移 40／−20、＋兩下 120%、四顆鈕拖不出畫面、完成後記住、重開還在、全部還原回去。視角：1280×720 一格 50／40／34／28，標準不存。手機（v0.9.133）與平板（v0.9.157）的不相壓檢查都多查這兩行。`GAME_VER` v0.9.158。

## v0.10.63 合第一章 v0.9.158（觸控的情境鈕、調整介面第一步、視角高低）（使用者：手機版去掉按鍵列多放鈕、自己設置按鍵的位置與大小、設置視角高低；`docs/DAILY.md`〈二百一十六〉〈二百一十七〉）

- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.63；做了什麼見上面 v0.9.158 一節。
- 第二章多一處：紙背上 T 是低頭看紙，觸控的「天」在紙背寫成「紙」、看紙時寫「抬頭」（`src/touch.js`；情境照 `keyFlags` 的 `under`、看紙照 `ch2.look`）。冒煙測試 v0.10.63。
- `docs/DAILY.md`〈二百一十七〉：鍵位設定（手機、手柄、電腦，五套，逐鈕的位置、大小、隱藏，電腦與手柄改鍵）的設計，等使用者定四件事。

## v0.9.159 鍵位設定第一步：每顆鈕單獨設定、藏與放回、三種輸入各五套（使用者：「範圍縮小到每個按鈕都能單獨設置（放在哪、大小、或者可以考慮隱藏，以後需要了再加回去）」「並且系統要留五種不同鍵位設定，手機版和手柄版和電腦版都要有這個設定功能」，選定三種各五套、改鍵＋介面位置、什麼都能藏、先手機；合進 `main` 是 v0.10.64；`docs/DAILY.md`〈二百一十七〉〈二百一十八〉在 `main`）

- `src/layout.js` 改寫：調整介面從十二「塊」改成一顆一顆（`ITEMS`）：印、五條、衣甲、狀態列、經珠、小地圖、膽氣、右上四顆（暫停、放大地圖、農書、吐槽）、下一步、訊息、面前、具欄、囊、按鍵列（只有電腦）、搖桿、取放吃造四顆、十顆小鈕（只有手機）。
  - 拖動：動過位置的那一顆改成自己定位（`position: fixed`），記中心離最近的左右邊、上下邊各幾點（畫面上看到的點數）；沒動過的照原本的排法——情境鈕出現、消失時跟著排，動過的不跟著跑。在 zoom 過的塊裡把點數除回去；原本有 transform 的（下一步、訊息）把它的縮放折進 `scale`。點一下只選中（挪不到三點不算拖）。
  - 大小：−／＋（50%–200%）。
  - 藏：「藏」收進「收起來的」（那一條上的鈕寫著幾顆），在那裡點「放回」；藏五條、小地圖先問一句；觸控時「暫停」藏不掉（那是回到設定唯一的路），電腦有 Esc。藏是 `.lay-hide`。
  - 還原這一顆、全部還原（這一套）。
- 五套：三種輸入（`KINDS`：手機＝觸控鈕開著、手柄＝最後用的是手柄、電腦）各五套，調整那一條上「第一套…第五套」換套，點目前那一套改名（十二字內）；遊戲照現在用的輸入套那一種的目前那一套，換了輸入（接上手柄、開關觸控鈕）自己換。存在 `xieyi.keys`（`{ v: 2, touch: { cur, sets: [{ name, items }] }, pad, kb }`）；v0.9.158 的 `xieyi.layout` 只到塊、上線不到一天，不搬，讀到就刪。
- 改鍵（電腦、手柄）是第二步、第三步。
- 冒煙測試 v0.9.158 那一段改寫成 v0.9.159 兩項：手機上每顆一個框、拖「取」只有「取」動、＋兩下 120%、藏「睡」（遊戲裡也藏）與放回、「暫停」藏不掉、拖不出畫面、靠右的記成離右邊、第二套是預設、換回第一套照舊、重開還在、全部還原清掉、舊鍵刪掉；電腦上按鍵列算一顆、沒有觸控鈕、「暫停」藏得掉，視角四檔照舊。`GAME_VER` v0.9.159。

## v0.10.64 合第一章 v0.9.159（鍵位設定第一步：每顆鈕單獨設定、藏與放回、三種輸入各五套）（`docs/DAILY.md`〈二百一十八〉）

- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.64；做了什麼見上面 v0.9.159 一節。第二章的守紙那一條不在調整介面的框裡（它跟著翻紙出現、位置由「下一步」算），沒動。
- `docs/DAILY.md`〈二百一十八〉：使用者定的四件事（三種各五套、改鍵＋介面、什麼都能藏、先手機）、第一步的做法、缺口。

## v0.9.160 指引：教程指「下一步」、觸控教程、屋擋不擋得住（使用者：「先做 1、2、3」，〈二百一十五〉提案的頭三項；合進 `main` 是 v0.10.65；`docs/DAILY.md`〈二百一十五〉〈二百一十九〉在 `main`）

- 教程最後多一步「下一步」（`src/tut.js` 的 `STEPS` 第十一步 `next`）：正上方的鈕閃著（`hl: '#btn-next'`），要打開一次、合上才算（同地圖那一步）；鍵盤說按 I 或點它、手柄說 B 指令盤裡的「下一步」、觸控說點它。走完的提示照說法分三種，都指「下一步」與生存之道（觸控寫「暫停」裡有生存之道，沒有 H、I）。
- 開場那則提示改指「下一步」：觸控的（`TOUCH.pref()`）說點正上方的「下一步」；其餘說按 I 或點它、按 H 看生存之道。
- 觸控教程：教程多一套說法 `touch`（`TT`），十一步都有中英日三種；觸控鈕寫成圓的 `<kbd class="tp">`（字照那一種語言鈕上寫的：取放吃造、睡、武農換捉天），觸控時閃的是那一顆鈕（`thl`：搖桿、取、造、放、吃、睡、小鈕與暫停）。教程開頭多一個「觸控教程」：搖桿與按鈕開著時排第一個（接了手柄時照舊手柄排第一個）；在電腦上選它會把搖桿與按鈕打開（`TOUCH.setPref(true)`）。走完記 `xieyi.tut` 是 `'touch'`。
- 手機（矮畫面 `max-height: 500px`、轉橫的直拿 `html.rot`）上教程框原本貼在下面、字跟電腦一樣大，橫拿只有三百多點高，框把人與畫面正中整個蓋住。改成收小（內文 11.5 點、寬 `min(480px, 100vw − 230px)`）、挪到上方「下一步」鈕底下，「跳過這一步」「結束教程」併到標題那一行；三百二十點高的（iPhone SE）再收一點、往右讓開五條。開著時提示排在框底下：`tut.js` 的 `sync()` 寫 `html.tut-up` 與 `--tut-b`（框底，用版面座標，轉橫時一樣對）。平板（v0.9.157 縮一半、貼在下面）不動。
- 屋擋不擋得住（`src/game.js`）：`shelterOf(r)` 照真的規則（`world.sheltered()`，屋裡走得到的格數不超過難度的門檻）算擋不擋得住獸與魄；`shelterNote(r)` 在 `roomTick()` 裡每走一步、每改一格看一次——走進或圍好一間自己蓋的屋，說一則「這間屋裡 n 格：擋得住獸，也擋得住魄」「擋得住獸；魄要 m 格以內才擋得住，這間只能靠燈火」「擋得住獸。這個難度磚擋不住魄，只有光擋得住」「太大了：擋獸要 a 格以內，擋魄要 b 格以內」；頭一回另說數的是走得到的格子、擺設佔的不算。同一間（照門認，沒門的照最小的那格）結果沒變不再說，換了擺設、換了難度結果變了再說；記在 `p.shelt`（最多十六間，存檔）。狀態列地名後面一直寫著 `shelterMark()`：獸魄不入／獸不入／獸魄可入（擋不住的是赭色，滑過去看格數）。
- 冒煙測試：v0.9.129 那段改成四個選項、最後一步「下一步」（I 打開、I 合上才走完，走完的提示指 I 與 H）、「不用了」是第四個；新加 v0.9.160 五項：觸控教程（排第一、搖桿與取造閃、十一步三種語言都有、最後一步、記 `touch`）、開場提示觸控與電腦兩種、電腦上選觸控教程打開搖桿與按鈕、手機橫拿與轉橫的直拿上框在上方不蓋人（畫面正中）、五條、面前那一行、魂環、四顆鈕，提示排在框底下、屋九格／八格（放一張床）／同樣不再說／二十五格太大／磚擋不住魄的難度、存檔帶 `shelt`。`GAME_VER` v0.9.160。

## v0.10.65 合第一章 v0.9.160（指引：教程指「下一步」、觸控教程、屋擋不擋得住）（`docs/DAILY.md`〈二百一十九〉）

- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.65；做了什麼見上面 v0.9.160 一節。
- 第二章這邊多的：紙背不報屋擋不擋得住（`shelterOf()` 在 `under()` 時回 null：紙背沒有魄、門檻也不同），狀態列也不掛記號；開場那則的「聽說島上有一座塔」照舊紙背不說。
- `docs/DAILY.md`〈二百一十九〉：頭三項做了什麼、取捨（記號放狀態列不放面前那一行、說「走得到的格子」、手機上框挪到上方）與缺口。

## v0.9.161 鍵位設定第二步：電腦改鍵（使用者：「繼續做鍵位設定第二步（電腦改鍵）」；設計照〈二百一十七〉、使用者定的四件事照〈二百一十八〉；合進 `main` 是 v0.10.66；`docs/DAILY.md`〈二百二十〉在 `main`）

- 新檔 `src/keys.js`（`window.XIEYI_KEYS`），比 `game.js`、`pad.js`、`i18n.js` 都先載：
  - 整顆鍵搬家：在 `window` 的 capture 最前面接住真的按鍵（`isTrusted`），照目前這一套把實體鍵換成它頂替的預設的鍵（`ev.code`／`ev.key`，Shift、Ctrl 照帶），原本的事件停掉、換過的送給同一個目標；送出去的事件被擋了預設動作，原本的也擋。按下去時記住送了哪顆（`down`），放開照那顆放（中途換了對照也不卡鍵）。遊戲本體不改：面板、問答、行船、取名、地圖……每一種情境都跟著換。
  - 改得動的（`UNI`）：二十六個字母與 `- = [ ] \ ; ' , . / ``。Esc、Enter、空白鍵、Tab、方向鍵、數字鍵、Backspace、小鍵盤、F1–F12 不改（Esc 是回設定的那條路，方向鍵照舊能走）。手柄、觸控送進來的假事件、打字的地方（輸入框、可編輯的）、注音拼音選字中都不換。
  - 一套是一張一對一的對照（實體鍵 → 預設的鍵）。改一顆時，那顆實體鍵原本頂替的預設鍵搬到你的舊位子（對調）；搬到沒人用的鍵，舊的那顆就不做事。不是一對一的（壞了）整套當原樣。
  - 存在 `xieyi.keys` 電腦那五套：`kb.sets[i].keys`（只記改過的）與 `lab`（那顆鍵上印的字，跟美式一樣的不記）；跟「調整介面」電腦那五套是同一套。`layout.js` 的 `store()` 保留 `keys`／`lab`、`save()` 有改鍵就不當空的，另外匯出 `save`。
  - 鍵上印的字：按下去時記 `ev.key`（單一可印的 ASCII）；沒按過的照瀏覽器的鍵盤對照（`navigator.keyboard.getLayoutMap()`，拿得到才用，只收 ASCII）；都沒有照美式。
  - 畫面上寫的鍵跟著換：`<kbd>E</kbd>` 整個換（`WASD` 四顆一起換）、句子裡的「按 E」「按住 E」「長按 E」「press E」「hold E」「E で」「E を押」換那個字、`title` 裡的「（M）」「(M)」換。`MutationObserver` 一出現就換，記原文與寫上去的字，對照一換整頁從原文重算；對照是原樣時什麼都不做。跟簡體那一層：這裡的觀察器先建，新字先在這裡換再轉簡體；認得簡體轉過的自己的字，切回繁體不會留簡體、也不會換兩次（屬性這邊一開始漏了這個檢查，跟簡體那一層來回改成無限循環，測試卡住時找到）。標了 `data-raw`、`kbd.pad`、`kbd.tp` 的不換。
- 改鍵的面板 `#keyset`（加進 `PANELS`）：暫停面板新的一行「鍵盤 · 改鍵」（`#pause-keys`）打開；上面五套（點目前那一套改名）、五組（走、動作、兵器、看與查、其他）三十個動作，點一個、按新的鍵；搬過的紅字、剛對調的兩格有底色、說明那一行寫誰換到哪；按了不能改的鍵說為什麼、照樣等；等的時候 Esc 不改，不等的時候 Esc 合上（不跳暫停）。「還原這一套」。試玩裡不列神兵那一列。開著時按下去的鍵歸面板（放開照常送，按著走的鍵不卡）。
- 按鍵列的「WASD 走」改成 `<span class="kw">WASD</span> 走`（中英日三份；`.kw` 是不框起來的鍵，換字那一層一樣換。先試過 `<kbd>`，框一加日文那一份在 1024×600 擠成兩行，v0.9.148 的測試抓到）。
- 每一套的名字可以自己取（使用者：「支持改鍵位的總名稱，例如『第一套』可以讓玩家自行修改，這個能不能辦得到？」）：v0.9.159 起點目前那一套就能改名，可是用的是瀏覽器的問答框（`prompt`），Claude 的 App 裡多半被擋。改成畫面上的輸入框：「調整介面」那一條（`#lay-rename`／`#lay-namebox`）與改鍵的面板（`#ks-rename`／`#ks-namebox`）都有「改名」，點目前那一套也開它；十二字以內，Enter 好、Esc 不改（不會把面板關掉），空的回到「第一套」。打字時鍵不送進遊戲、也不換鍵。名字照打的字顯示（`data-noconv`，不轉簡體）。`layout.js` 匯出 `defName`／`setLabel`／`setHtml`／`renameSet`，兩處共用；日文的預設名統一寫「第1セット」。
- 整包匯入（v0.9.126）的設定多收 `xieyi.keys`（長度上限放寬）與 `xieyi.view`。
- 冒煙測試 v0.9.161 七項：從暫停面板開、點取按 Q 對調、數字鍵拒絕、Esc 兩段；真的按 Q 取、E 餵，檢索框打字不換；按鍵列、三種語言的提示、title、生存之道跟著換（含德文鍵盤印 Ö 的那顆）；簡體來回不留簡體、不換兩次；整頁掃描（放／用搬到 , 以後不該再有 F）；五套、重開還在、還原這一套清乾淨；改名（不跳問答框、打字不送進遊戲、Esc 不改、兩處同一個名字、空的回到第一套）。`GAME_VER` v0.9.161。

## v0.10.66 合第一章 v0.9.161（鍵位設定第二步：電腦改鍵；每一套的名字可以自己取）（`docs/DAILY.md`〈二百二十〉）

- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.66；做了什麼見上面 v0.9.161 一節。
- 第二章這邊：按鍵列多的「T 低頭看紙」也照新的 `.kw`／`<kbd>` 換字；紙背的過場（`ch2/descent.js`、`ch2/ending.js`）自己在 capture 收 Esc、Enter、空白鍵，這三顆不改，照舊。
- `docs/DAILY.md`〈二百二十〉：整顆鍵搬家的取捨、改得動的範圍、畫面上的字與簡體那一層、套名的輸入框、缺口；`CLAUDE.md` 範圍到〈二百二十〉。

## v0.9.162 鍵位設定第三步：手柄改鍵＋自查三項（使用者：「繼續做鍵位設定第三步（手柄改鍵）」「好的我們自查一下 然後做下一步」，`docs/DAILY.md`〈二百二十一〉；合進 main 是 v0.10.67）
- 手柄改鍵，跟電腦改鍵同一個想法（整顆鍵搬家）：`src/pad.js` 的 `read()` 讀出各顆實體鍵（`pbtn`）以後，照目前這一套換成它頂替的那顆（`btn`），之後走路、面板裡的按下與返回、指令盤、組合鍵（L1＋R1＋Y）都吃換過的，不必逐處改。對照存在 `xieyi.keys` 手柄那五套（`pad.sets[i].keys`：換過的那顆 → 實體鍵，永遠一對一、壞了就當原樣），跟「調整介面」的手柄五套是同一套；`padMap()` 照 `localStorage` 的原文快取。能改的是 `PAD_ROLES`（十一顆：A B X Y、L R ZL ZR、−、兩根搖桿按下）；＋（暫停，回到設定的那條路）、十字鍵、兩根搖桿不改。
- 鈕上的字跟著換：`lbl(r)` 寫那顆實體鍵上的字，提示列、指令盤、說話視窗、教程（`PAD.label()`）都跟著；指令盤那句「A 選、B 收起」原本直接讀 `LBL`，改用 `lbl()`。手柄頁的讀數（`readout()`）照舊寫實體鍵。
- 截一顆鍵：`PAD.capture(fn)`／`PAD.cancel()`／`PAD.capturing`。開始時就記下按著的鍵（用手柄按下那一列時，那一下不算；一開始記在第一幀，測試裡按得快時會漏掉第一下，改成當下就讀），等下一顆新按下去的實體鍵；＋是取消。截到以後下一幀當成剛叫醒（`S.wake`），還按著的鍵不算新的一下。截鍵時 `frame()` 不走 `route()`，那一下不送進遊戲（例如 B 不會變成返回）。另外匯出 `PAD.ROLES`、`PAD.map()`、`PAD.physLabel(p)`。
- 改鍵的面板（`src/keys.js`）上面多「電腦／手柄」（`#ks-kind`，朱色那一組；`pickKind()`、`S.kind`）：最後用的是手柄就先開手柄那邊。手柄那邊三組（正面四顆、肩上四顆、其他）十一個動作加一列不給改的暫停（`PACTIONS`、`.ks-row.fixed`），自己的說明（`#ks-how-pad`）；點一個（用手柄選也行）、在手柄上按新的那顆，撞到別的就兩顆對調（`bindPad()`、`listenPad()`、`stopListen()`）；等的時候鍵盤只認 Esc（不改），別的鍵說「要按手柄上的鍵」。五套、改名、還原這一套照電腦那邊（照 `S.kind` 讀寫 `o.kb`／`o.pad`）。還沒讀到手柄時說要先接上、按一下任一鍵。
- 暫停面板那一行從「鍵盤 · 改鍵」改成「鍵位 · 改鍵」（電腦、手柄各五套）。
- 自查三項：①手機上改鍵的面板塞不下（還原、合上被推出畫面外）：寬高 500 以下與 `html.rot` 收掉大標題與長說明，清單撐滿剩下的高度，下面那格沒有別的話時寫一行怎麼用；②按著 Shift 改鍵記成 Shift 之後的字（`=` 記成 `+`）：按著 Shift、Alt 時改照鍵盤對照，先按下 Shift 這類鍵也不再說「這顆不能用」；③先圍好、後來才裝門的屋，照門認成另一間、又說一次擋不擋得住：同一間屋換成照門認，結果沒變不再說（`shelterNote()`）。
- 冒煙測試 v0.9.162：手柄改鍵四項（假手柄：最後用手柄就開手柄那邊、點吃按 B 對調而那一下不是返回、存成換過 → 實體；等鍵時＋不改、鍵盤只認 Esc；電腦／手柄切換；回到遊戲實體 B 吃、實體 Y 開收指令盤，提示列與指令盤寫換過的鈕；五套、重開還在、還原）；自查兩項（手機橫拿與直拿轉過來的面板、Shift+=；後裝門的屋不再說）。`GAME_VER` v0.9.162。

## v0.10.67 合第一章 v0.9.162（鍵位設定第三步：手柄改鍵；自查三項）（`docs/DAILY.md`〈二百二十一〉）
- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.67；做了什麼見上面 v0.9.162 一節。
- 第二章這邊：`pad.js` 的 `frame()` 照舊先讓地維的過場（`CH2_CUT`）吃手柄的鍵，截鍵排在它後面（過場裡不會開改鍵的面板）；紙背的提示、說話視窗寫的手柄鈕都經 `lbl()`，跟著換過的鍵寫，`ch2/` 不必改。
- `docs/DAILY.md`〈二百二十一〉：自查三項為什麼原本的測試沒抓到、手柄改鍵的做法（整顆鍵搬家、不給改的、截鍵的時機）、缺口；`CLAUDE.md` 的範圍改到〈二百二十一〉。

## v0.9.163 介面用語：教程叫「引路」、原地復活叫「還魂」（使用者：「『教程』這個詞太明瞭了，不如換一個詩意、符合遊戲風格，但也能讓玩家一下子看懂的詞。遊戲裡其他詞也看看能不能優化」；看過提案後定「先只換 4」「教程再想一個其他詞」→ 選「引路」；`docs/DAILY.md`〈二百二十二〉；合進 main 是 v0.10.68）
- 開局一步一步教的那一套（v0.9.129 起，`src/tut.js`）改叫「引路」：開局問「要不要有人引路？紅框一步一步領你走……照著做了，才往下走」，選項「鍵盤引路／手柄引路／觸控引路／不用了」，中途的鈕「結束引路」（`#tut-end`），走完「引路走完了」，暫停面板的鈕「引路」（`#pause-tut`），各處「再引一遍路」；生存之道裡那一句跟著換。農書裡重看種田那一份（v0.9.19 的 `TUTORS`，另一套）的連結改成「重看怎麼種田」，不用這個詞。
- 倒下以後的兩顆鈕：「原地復活」改叫「還魂」（`#fall-up`，Enter 的提示「回車：還魂」）；生存之道那一句改成「死了可以還魂，或存檔回主頁」。
- 只換中文；英文照舊 Tutorial／Rise where you fell，日文照舊「手引き」「その場で起き上がる」。簡體照舊在顯示那一層轉（引路、还魂）。
- 提案裡另外四個（下一步→前路、繼續遊戲→接著寫、主頁→卷首、吐槽→進言）使用者定先不換。
- 試玩：生存之道「難度」那一條試玩的那一份跟著改、換雜湊（`scripts/demo/help.mjs`）。冒煙測試照新字改（v0.9.65 倒下的兩顆鈕、v0.9.129／v0.9.160 引路的選項與走完的提示）。`CLAUDE.md` 的「名字」記下這兩個詞。`GAME_VER` v0.9.163。

## v0.10.68 合第一章 v0.9.163（介面用語：教程叫「引路」、原地復活叫「還魂」）（`docs/DAILY.md`〈二百二十二〉）
- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.68；做了什麼見上面 v0.9.163 一節。
- 第二章這邊（`ch2/`）沒用到這兩個詞，不必改。
- `docs/DAILY.md`〈二百二十二〉：盤點、原則（遊戲裡的換、工具詞留白話）、提案與使用者怎麼定、引路與還魂的理由、缺口；`CLAUDE.md` 的範圍改到〈二百二十二〉，「名字」記下這兩個詞。

## v0.9.164 打磨：開局誤跳取名框、魄夜的準備清單、Steam 改鍵提醒（使用者：「我們目前先把測試版和第一章版做好打磨好」；`docs/DAILY.md`〈二百二十三〉；合進 main 是 v0.10.69）
- **開局誤跳「登上第 1 塊陸地」**：本島是「(0,0) 那一小格所在的陸塊」（`glyphs.js` 的 `masses()`）。少數地圖那一格剛好是水（三百個種子裡一個，例如種子 263），整張圖沒有一塊標成本島，開局腳下那塊（真正的本島）就被當成新登上的陸地，一開局就跳取名框、停住遊戲，還把「登上別的陸地」記成做過了（`p.ashore`，「下一步」的渡海那張不再出）。上線時冒煙測試偶發的那一項（v0.9.129「不用了以後下一局」開局停住）就是撞到這種地圖。不動生成（改了會牽動傳送點、這些種子的舊存檔），遊戲這一層補：認不出本島時，出生點那一塊就是本島（建構式的 `this.homeMass`、`isHome(m)`；登上陸塊、`p.ashore`、狀態列的地名三處改問它）。已經在這種地圖上開過局的存檔，取過的名字與 `p.ashore` 照舊。
- **魄夜的準備清單**（〈二百一十五〉4）：「準備第 N 夜／今夜魄會來」那張卡（魄夜前三夜出現）多一排可勾的清單：一盞燈或火把（地上有燈或囊裡有火把）、戴上燈帽、擋得住魄的屋（床那間或腳下那間；太大時寫「現在 n 格」；這個難度磚擋不住魄就改看擋不擋得住獸，寫「靠光」），做到一樣勾一樣（`nextSteps()` 的 `chk`，`renderNext()` 畫成 `.next-chk`）。三樣齊了這張卡往後排（權重 95／78 → 30，當夜 60），讓別的事浮上來。
- **Steam 改鍵提醒**：桌面版（有 `window.XIEYI_STEAM`）的改鍵面板，手柄那邊多一句「在 Steam 裡玩，也可以用 Steam 自己的手柄設定改鍵；兩邊都改會疊在一起，挑一邊改就好」（`#ks-steam`，中英日；網頁版與電腦那邊不出）。
- 冒煙測試 v0.9.164 三項：種子 263 開局不跳取名框、不算登上別的陸地；清單照做到的打勾、屋太大寫格數、齊了往後排、宗師改看擋獸；Steam 那句只在桌面版的手柄那邊。`GAME_VER` v0.9.164。

## v0.10.69 合第一章 v0.9.164（打磨：開局誤跳取名框、魄夜的準備清單、Steam 改鍵提醒）（`docs/DAILY.md`〈二百二十三〉）
- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.69；做了什麼見上面 v0.9.164 一節。
- 第二章這邊：魄夜那張卡照舊只在地上出（`!under`）；紙背上 `shelterOf()` 回 null，清單不會跑到地下。本島的判斷（`isHome()`）只管地上的陸塊。
- `docs/DAILY.md`〈二百二十三〉：從偶發的測試查到的缺陷與修法的取捨、魄夜的準備清單、Steam 改鍵提醒；`CLAUDE.md` 的範圍改到〈二百二十三〉。

## v0.9.165 擋得住魄的小屋真的擋得住（使用者：「人間難度磚也擋不住魄」；`docs/DAILY.md`〈二百二十四〉；合進 main 是 v0.10.70）
- **原因**：小屋擋魄（`world.sheltered(x, y, '魄')`，人間 8 格、初履 18 格以內）只擋了牠「站進屋裡」（`ents.canStand()`）。魄無形，磚格本身不算屋裡，牠就貼在磚上；而蝕心（四格內每息愜意 −4、力 −2）、吹熄手裡的光（兩格內）、燈帽燒三倍（兩格內）都只量距離、不管隔著磚。小屋又小，人離磚頂多一兩格，魄一貼上來照樣全量蝕心——跟宗師的「磚擋不住魄」沒有兩樣，屋等於白蓋。
- **改**：`game.ghostKept()`＝人站在擋得住魄的小屋裡（不在船上、水裡）。這時屋外的魄不蝕心耗力、不吹燈、燈帽不燒三倍；只剩原本「屋裡沒燈、八格內有魄繞著，愜意每息掉約 0.43」那一條（`ROOM_DREAD`，屋裡點一盞燈就沒了）。不夠小的屋、宗師（`ghostRoom` 0）照舊：四格內照樣蝕心。睡覺照舊要床邊三格內有燈（魄在八格內睡不著）。
- 生存之道「魄」那一條補一句：夠小的屋「牠進不來，隔著磚也蝕不了心」（中英日；試玩那一份跟著改、換雜湊）。準備清單、進屋時說的「擋得住魄」不用改字，現在說的是真的。
- 冒煙測試 v0.9.165：人間八格的屋、魄站在兩格外的磚上——愜意一息只掉約 0.43、力不掉、手裡的火把不被吹熄；同一間屋換成宗師，照舊一息 −5、力掉、火把被吹熄。`GAME_VER` v0.9.165。

## v0.10.70 合第一章 v0.9.165（擋得住魄的小屋真的擋得住）（`docs/DAILY.md`〈二百二十四〉）
- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.70；做了什麼見上面 v0.9.165 一節。
- 第二章這邊：燈帽那一行 `main` 另有紙背的條件（`ch2.hatOut()`），合的時候兩個條件都留；紙背沒有魄，`ghostKept()` 在紙背上不起作用。
- `docs/DAILY.md`〈二百二十四〉：為什麼「擋得住」其實擋不住、修法選讓字面成真而不是把人間也改成擋不住、這個缺陷怎麼躲過測試的。

## v0.9.166 人間擋魄放寬到 18 格（使用者：「之前說的人間魄能進屋的要改」，問過後選「大一點的屋也要擋住」；`docs/DAILY.md`〈二百二十五〉；合進 main 是 v0.10.71）
- v0.9.165 修好了「擋得住的小屋隔著磚還蝕心」，但人間擋魄的門檻只有 8 格（2×4、3×3 扣掉床），一般大小的屋（4×4 就 16 格）魄照樣走得進去。使用者要的是一般大小的屋也擋得住。
- `DIFF.normal.ghostRoom` 8 → 18，跟擋獸（`room` 18）一樣：人間一間屋擋得住獸就擋得住魄。初履 28／18、宗師 10／0 不動（初履擋魄跟人間一樣 18 格，擋獸仍寬一些）。
- 進屋時說的話（`shelterNote()`）：擋獸、擋魄同一個門檻時，太大的屋只說一句「太大了：獸與魄都要 18 格以內才擋得住」，不再「擋獸要 18 格以內，擋魄要 18 格以內」說兩遍。
- 生存之道「小屋」那一條：「人間十八、八」改成「人間十八格獸魄都擋」（中英日；試玩那一份跟著改、換雜湊）。準備清單、小屋卡的格數照難度算，不用改字。`docs/SPEC.md` 的難度表與小屋那段跟著改。
- 冒煙測試：門檻表（人間 18／18）、人間魄 18 格擋得住 19 格擋不住、魄夜清單的「18 格以內，現在 24 格」；新的 v0.9.166 一項：人間 16 格的屋報「擋得住獸，也擋得住魄」、標「獸魄不入」、隔著磚不蝕心，25 格的屋報「獸與魄都要 18 格以內」。`GAME_VER` v0.9.166。

## v0.10.71 合第一章 v0.9.166（人間擋魄放寬到 18 格）（`docs/DAILY.md`〈二百二十五〉）
- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.71；做了什麼見上面 v0.9.166 一節。紙背沒有魄，第二章不受影響。
- `docs/DAILY.md`〈二百二十五〉：使用者要的是一般大小的屋也擋得住魄；為什麼放到 18（跟擋獸同一個門檻）而不是一律擋住；〈二百二十四〉「還沒做的」那一條（魄貼在磚上）使用者定先不改。

## v0.9.167 試玩走查：魄穿不穿得過磚照難度說、灶在囊裡時說怎麼放、規格書難度表改正（使用者：「好，照建議做這兩件」；`docs/DAILY.md`〈二百二十六〉；合進 main 是 v0.10.72）
- **走查**：試玩、人間、開局照「下一步」一步步做到第一個魄夜（`scratchpad` 的走查腳本，不進庫）；魄夜用遊戲自己的迴圈各跑一整夜八種準備（16 格屋沒燈／有燈／一黑就睡、25 格屋、屋外戴燈帽／拿火把／什麼都沒有）。結果與取捨見〈二百二十六〉。
- **魄穿不穿得過磚照難度說**：魄來那一夜的提示（「第 N 夜：魄來了……」）、魄來前一天沒燈帽時的說話（`hatEve()`）、「準備第 N 夜」那張卡原本一律寫「牠們穿得過磚」，連站在擋得住魄的屋裡也這樣說——使用者最早那句「人間難度磚也擋不住魄」，遊戲自己的字也這樣講。擋得住魄的難度（`DIFF.*.ghostRoom` > 0）改說「磚圍起 N 格以內的小屋擋得住牠們，別處牠們穿得過磚」，宗師照舊。碑文（`STELES` 第四塊）、生存之道「放」與提要（`HELP_GIST` 90）補「夠小的屋除外」（中英日；試玩「放」那一份跟著改、換雜湊）。
- **擋得住魄的屋裡沒點燈**（使用者選乙）：走查量到一整夜愜意 100 → 0、天亮前神志不清。人站在擋得住魄的小屋裡（`ghostKept()`）時，「屋裡沒燈、八格內有魄」那一條只掉三成（`ROOM_DREAD_KEPT`=0.3，人間每息約 0.13）；重跑同一夜是 100 → 63、不再神志不清。不夠小的屋、宗師照舊。生存之道「魄」那一句補上（中英日；試玩那一份換雜湊）。
- **灶在囊裡**：「砌一座灶」那張卡在灶做好、還沒放下時改成「把灶放下」，說選中它面向空地按 F 放下（中英日）。
- **`docs/SPEC.md` 難度表**照 `DIFF` 現值改正：一日一律 480 息（原表還是 v0.6.10 的 420／360／300）、魄的頭一夜 18／15／12／9（原表 21／13／9）、四個難度用現在的名字並補上逍遙一列；下面 v0.9.100 那條說明跟著改。
- 冒煙測試 v0.9.167：人間的魄夜提示說 18 格以內的小屋擋得住、宗師照舊；「準備」卡同樣；灶在囊裡時卡片說「把灶放下」；v0.9.165 那一項改量三成（約 0.13）；v0.5 那一項「屋裡沒燈、魄在八格內」的 9 格屋原本就是擋不住魄的屋，門檻擺回 8 照舊量 0.43。`GAME_VER` v0.9.167。

## v0.10.72 合第一章 v0.9.167（試玩走查：魄穿不穿得過磚照難度說、灶在囊裡、規格書難度表）（`docs/DAILY.md`〈二百二十六〉）
- `ch1` 合進 `main`，`GAME_VER` 留 `main` 的、往上加成 v0.10.72；做了什麼見上面 v0.9.167 一節。
- 第二章這邊：「砌一座灶」那張卡 `main` 另有紙背的說法（`under`），合的時候紙背照舊、地上才分「把灶放下」與「砌一座灶」；「點一盞燈」照舊只在地上出（`!under`）。
- `docs/DAILY.md`〈二百二十六〉：走查的做法與八種魄夜的結果、找到的三件與修法、擋得住魄的屋裡沒點燈一夜掉光（使用者選乙：只掉三成）、走查本身的缺口。

## v0.10.73 第二章盤點第一組：渾敦的卡與魔物誌、命條讓開渾敦、紙背 T 的話、若華照幾格、文件（使用者：「好的」；`docs/DAILY.md`〈二百二十七〉）
- **「下一步」**：說動后土、渾敦在囟裡時（`CH2_HUNDUN.active()`），`ch2/back.js` 的 `nextSteps()` 出「鑿開渾敦的七竅」（`ch2-hundun`，中英日），頂掉原本的「守紙：剪、頂、說」——那時繩剪不得、也不用頂。紙在翻的時候，這張與「守紙」排在「找第一條若木的根」「等后土」那幾張前面（原本接在後頭，前面那幾張的旗子沒立起來時會被擋掉；照常玩到立冬時那些早都做過，行為不變）。
- **魔物誌「幽都」十二張**：`ch2/ach.js` 的 `CH2_CODEX` 補渾敦（〈西山經〉「渾敦無面目，是識歌舞」、《莊子·應帝王》鑿七竅；中英日的說明、在哪裡、提示）。牠是地形、`saw()` 記不到：`ch2/hundun.js` 的 `toHub()` 進囟時記進 `p.creatures`；舊存檔有 `p.ch2.hundun.tip` 的也算見過。
- **命條讓開渾敦**：`src/game.js` 的 `placeBars()` 在紙背、渾敦在的時候，把正中三乘三連四周半格加進要讓開的地方（`walls`），命條不會蓋在牠身上與竅上。
- **紙背 T 被打斷**：`gazeDanger(true)` 在紙背說「四周有動靜，這時候顧不上低頭看紙。」（中英日），不再說看天。
- **若華照幾格**：放下若華的兩句話（`back.js` 放下、`ch2/way.js` 明記滿八處）原本一律說「兩格半」；每繫一條維亮半格（`applyKnots()`），改成照現在的亮度說（新方法 `huaReach()`：兩格半到四格半，中文數字，不出小數）。
- **文件**：`CLAUDE.md` 第二章那條的繫維順序照 v0.10.39 改定的寫（西北先，再東北、東南、西南，`KNOT_ORDER`），「透」補上叫名字與鑿渾敦；`docs/STORY.md` 透的結局補渾敦一段（台詞照遊戲裡的字；「也許不必翻過去」是后土說的，原本寫成玩家說）、「我沒騙你」那條改成已做、第二三幕標已做；`ch2/README.md` 補 xiong、way、hundun、help 四個檔、十二張、網頁版現行做法；`docs/STEAM-RELEASE.md` 網頁版那段改成正式服不放第二章。
- 冒煙測試 v0.10.73（接在 v0.10.60 渾敦那一段裡）：渾敦在時「下一步」有鑿七竅、沒有守紙；魔物誌渾敦那張翻開；把渾敦的身子挪到命條原本的位置，命條會讓開；紙背 T 被打斷說低頭看紙；沒繫維時若華說兩格半、四條都繫說四格半。v0.10.23 那兩項魔物誌的數改成二十四張、幽都十二張。`GAME_VER` v0.10.73。
- 第二、三組（饕餮可以不打、「外面是什麼在擋」沒收、透的結局畫面、地上的天窗；四凶的成就、紙背背景聲、結局的聲音、閒遊）寫成提案，在〈二百二十七〉，等使用者一條條定。

## v0.10.74 照〈二百二十七〉選的四件：饕餮不斃不起倒數、噎鳴提「外面誰在擋」、透的第一句字幕、地上的天窗（使用者：「1 甲、2 乙、3 甲、4 甲，照建議做」；`docs/DAILY.md`〈二百二十八〉）
- **饕餮變成必經（一之甲）**：`ch2/back.js` 新的 `ttHold()`：四條都繫上了、大幽塊尖的饕餮還在、還沒在倒數，就算卡著。`winterTick()` 卡著時不起倒數，只跳一次提示「斗柄卻卡著不動……」（記 `s.ttHeld`）；之前就在倒數的存檔照舊倒數。斃了饕餮（`ch2/xiong.js` 的 `kill()`）時若卡著，提示多一句「斗柄跟著鬆了……三天後立冬」，下一息起算三天。
  - 卡著的時候各處都說：后土「四股繩頭都在我手上了……大幽那頭，還有東西咬著。」；地縫（`askCrack()`）、地上「回紙背」那張卡、噎鳴（`ch2/corners.js` 的 `yemingLines()`，斃了以後轉起來那天再說一次「斗柄又轉起來了」，`ym.held`）、見聞錄的年（`yearText()`）；「下一步」不出「等立冬」，饕餮那張（`ttStep()`）改成「斗柄卡住了：斃饕餮」、排最前面（w 84）。
  - 生存之道（`ch2/help.js`）「饕餮」「守紙」兩條照改（中英日）。`CLAUDE.md` 第二章那條「四條繫齊後倒數三天」補上饕餮。
- **「外面是什麼在擋？」留給第三章（二之乙）**：結局以後（透或斷），噎鳴說完斗柄、北辰偏西北那一句，再說一次（`endTalk()` 的 `seen.chi`，不佔輪次）：「〈左傳〉說，四凶是『投諸四裔，以禦螭魅』——丟到四邊去，擋外面的東西。」……「那外面，現在是誰在擋？」（中英日）。
- **透的第一句字幕（三之甲）**：`ch2/ending.js` 改成「光從囟裡往上穿，四角的長明株跟著亮了。紙沒有翻過去，兩面都亮著。」——后土在鑿完第七竅那一下已經鬆手，原本那句「后土鬆開了總繩」重了。畫面不動。`CH2_END.caps(kind)` 給測試讀字幕。
- **地上的天窗（四之甲）**：透以後，地縫上方的紙上多了七個孔（`skylights()`：照囟裡鑿開的竅排、紙背左右對調所以 x 取負；中心 `skyCenter()` 從地縫正中往北 `SKY_UP`=3 格起由近而遠找，七孔都落在空地或野生草木上（`skyClear()`：田、莊稼、磚、水、碑不算）的頭一處，記進存檔 `s.skyAt`；孔上的野草、樹變成土（光從這裡穿上來），只做一次；後來在上面砌了東西、開了田的那幾孔不畫）。`src/render.js` 的 `drawSkylight()` 畫毛邊的小孔、孔裡透著光，那幾格不寫字，夜裡帶一點畫面上的光（不算光源、不擋東西、魄不理）。頭一回在地上走近說一聲（`skyTick()`、`s.skyTip`）。v0.10.60 以前就透了的存檔沒有竅的紀錄，照北起順時鐘七竅。斷、翻都沒有。生存之道「結局」那條補一句（中英日）。
- `docs/STORY.md`：倒數、透的結局（字幕、天窗）、結局以後噎鳴那一句、還沒定的（螭魅留給第三章）、饕餮改成必經。
- 冒煙測試 v0.10.74：饕餮還在時斗柄卡著（不倒數、提示一次、后土地縫噎鳴見聞錄下一步都說），斃了才起三天；透、斷以後噎鳴各提一次「以禦螭魅」、在偏西北那句之後；透的第一句字幕寫囟；透以後地縫上方七個天窗、照竅左右對調、斷沒有、走近才說一次、畫得出來。前面幾項立冬倒數的測試（v0.10.14、v0.10.22、v0.10.45）先把饕餮記成斃了。`GAME_VER` v0.10.74。

## v0.10.75 第三組的小事：見聞錄記四凶、英日檢查也掃第二章、魔王設計稿補第二章（使用者：「dlc app id 還沒弄到手 請繼續做」；`docs/DAILY.md`〈二百二十九〉）
- **見聞錄「四凶」**：`ch2/back.js` 的 `journalHtml()` 多一段：見過（`p.creatures`）或斃了才列，斃了寫第幾日（`s.xiong`），饕餮還在、四條都繫上時註明斗柄卡著等牠倒；渾敦寫鑿開幾竅、散成光那天（`s.hundun`）。沒見過的不列，免得劇透（中英日）。
- **`scripts/en-check.mjs`、`scripts/ja-check.mjs` 也掃 `ch2/*.js`**（寫成 `ch2/檔名`），第二章的 `T_()` 當 `tr()` 算；en-check 另認 `{ zh, en, ja }` 這種成對的欄，帶假名的字串（日文那一份）不算沒翻。結果：第二章日文 100%；英文剩下的都是字形表、生存之道的檢索鍵、英文句子裡引的地上的字這類，沒有漏翻的句子。
- **`docs/BOSSES.md` 第十一節**：第二章的四凶（窮奇、檮杌、饕餮、渾敦，命寫基數並註人間）、立冬之戰的后土、紙背的小生靈，各自只牠有的招式；跟第一章對照，給「招式不重複」那條規矩用。
- **紙背聲景試聽稿**（不進遊戲）：`scripts/ambience-ch2/`（`scenes.js` 五種候選掛在 `AMB.SCENES` 上、`page.tpl.html`、`build.py`、`render.mjs`），試聽頁 https://claude.ai/artifact/9McpQ4Gdg8HnSGji5xiMVa （五種都調到跟洞窟一樣 −28 LUFS），使用者挑了再搬進 `ch2/`。
- 冒煙測試 v0.10.75：見聞錄「四凶」沒見過不列、斃了寫日子、渾敦寫竅數、沒見過的那隻不出現。`GAME_VER` v0.10.75。

## v0.10.76 紙背的背景聲五處、四凶的成就三個、「透」「斷」隱藏（使用者：「跟著你的建議走」，`docs/DAILY.md`〈二百三十〉）
- **紙背的背景聲進遊戲**：試聽稿 `scripts/ambience-ch2/scenes.js` 搬成 `ch2/amb.js`（跟著第二章的 depot 走；`index.html` 在 `ch2/back.js` 後載），五處帶 `ch2: true` 掛上 `AMB.SCENES`，響度照試聽頁量好的（−28 LUFS，`trim`）。`scripts/ambience-ch2/` 的 `build.py`、`render.mjs` 改讀 `ch2/amb.js`，試聽頁照舊產得出。
- **哪一處**由 `ch2/back.js` 的 `ambScene()` 挑，`src/game.js` 的 `ambScene()` 在紙背時問它（沒載到這五處就照舊借洞窟 `cave`）。先後：在囟裡（`CH2_HUNDUN.inArena()`）或離塊尖大廳的中心 `AMB_HALL`=22 格內是 `yd-hall`；離根門 `AMB_ROOT`=5 格內是 `yd-roots`；方圓 `AMB_BLACK`=4 格內有三格以上黑水是 `yd-black`（淖是地道的底，不算）；結局「透」以後、地上白天（`sun()`＞0.5）是 `yd-lit`；其餘 `yd-tunnel`。換處照地上那套（`AMB_HOLD` 等一下才換）；`ambTick()` 的 `inside` 也算 `yd-` 開頭的，紙背不跟著地上的雨壓低。
- **四凶的成就三個**（照提案甲；渾敦不另給，「透」就是）：`YD_QIONGQI` 從首始（斃窮奇，〈海內北經〉「窮奇狀如虎，有翼，食人從首始」）、`YD_TAOWU` 頑嚚（斃檮杌，《左傳·文公十八年》「告之則頑，舍之則嚚」）、`YD_TAOTIE` 害及其身（斃饕餮，《呂氏春秋·先識》「食人未咽，害及其身」）；條件看 `s.xiong` 的 `qq`／`tw`／`tt`，舊存檔斃過的讀進來就補。印上的字是首、頑、害（霞鶩文楷 TC 沒有「嚚」，印改刻「頑」）。「幽都」一組十八個，全部成就七十條。
- **「透」「斷」改隱藏**：`hidden`＋提示（透「紙薄的地方，光過得去。」、斷「繩是能剪的。」，中英日）＋`steamHidden: 1`，跟第一章的飛蝗、雷擊不死一樣在 Steam 上勾 Hidden。
- `scripts/ach-art/make-glyphs.cjs` 重產 `ch2/ach-glyphs.js`；`scripts/make-ach-icons.mjs` 重產 `assets/achievements/`（新的三條各兩張；透、斷的 `_locked` 換成「？」）與 `docs/ACHIEVEMENTS.md`（第 64–66 條是新的；透、斷的「隱藏」欄是「是」）。
- **結局音樂試聽稿**（不進遊戲，`docs/DAILY.md`〈二百三十一〉）：`scripts/end-music/`（`scores.js` 的 `END_MUSIC`：三段各兩份、照 `ch2/ending.js` 的時間寫死、樂器借 `FIGHT_MUSIC.bank()`；`capture.cjs` 從遊戲錄結局畫面、`render.mjs` 離線量響度、`build.py` 寫成 `dist/end-music.html`），試聽頁 https://claude.ai/artifact/UTNVkLWPMgAoQEGJ4JreEq （六份都 −27 LUFS）。使用者要拉長（〈二百三十二〉）：每段畫面演完再接一段尾聲（`CODA`，透悠然約四十二息、斷平和約二十八息、翻平和但懸著約十八息；`SCENES.*.total`；尾聲的大小 `CODA_K`：透 −30、斷 −31、翻 −31.5 LUFS），試聽頁的時間軸照全長、畫面演完停在最後一格。斷繩聲改成粗麻繩（〈二百三十三〉：`ropeArr()`／`rope()`／`cuesFor()`，算成一段聲音：繃緊的嘎吱、纖維劈啪、乾而悶的爆裂、回彈、輕拍；走提示聲那條路，音樂不再敲箏與小鈸；試聽頁可以跟原本的來回比）。
- 冒煙測試 v0.10.76：紙背五處各在該在的地方（兩格黑水不算、根門六格外不算、大廳二十四格外不算、透以後夜裡與「斷」以後白天都是地道、地上不是紙背的）、五處都播得起來、沒載到就借洞窟；成就「幽都」十八個、四個隱藏、Steam 上勾的是透與斷、四凶一凶一個照 `s.xiong` 給。`GAME_VER` v0.10.76。

## v0.10.77 粗麻繩斷繩聲進遊戲；結局的提示聲真的響了（使用者：「用粗麻繩，剪繩那下也換成同一聲」，`docs/DAILY.md`〈二百三十四〉）
- **`ch2/rope.js`**（`CH2_ROPE`）：試聽稿的粗麻繩斷繩聲搬進第二章（`index.html` 在 `ch2/murmur.js` 後載）。`arr(sr, seed, strain)` 算一段聲音（繃緊的嘎吱、纖維劈啪越來越密、乾而悶的爆裂、鬆開的悶響、回彈、輕拍），`buffer(ctx, i)` 每個 AudioContext、每股一份；`play(ctx, dest, when, i, o)`、遊戲裡用 `snap(i, o)`（接 `SFX.out`，沒有聲音或靜音時回 `null`）。常數：`STRAIN`（每股繃多久：0.6／0.45／0.45／0.45 息）、`PAN`（照畫面左上、左下、右下、右上）、`VOL`=0.62、`CUT_PRE`=0.06。
- **斷的結局**（`ch2/ending.js` 的 `sounds()`）：四股斷原本是四聲 `SFX.ram`（野牛撞磚那一聲），改成 `CH2_ROPE.snap(i)`，在斷前 `STRAIN[i]` 息起繃，斷那一下對著畫面的 1.8／2.4／3.0／3.6 息；紙落那一下照舊 `SFX.ram`。
- **立冬之戰剪繩**（`ch2/back.js` 的 `doCut()`）：撞牆那一聲換成 `CH2_ROPE.snap(k, { cut: true })`：刀下去就斷，從斷前 `CUT_PRE` 息起放（不等繃緊）、在正中；沒載到 `ch2/rope.js` 才照舊。
- **自查修的**：`ending.js` 的 `cue()` 原本用 `fn()` 叫 `SFX.ram`／`learn`／`fuse`，函式裡的 `this` 是 `undefined`（`sfx.js` 是嚴格模式），丟錯被吞掉——v0.10.16 起三種結局的提示聲其實都沒響。改成 `fn.call(SFX)`。
- 試聽稿 `scripts/end-music/` 改用 `ch2/rope.js`（`build.py`、`render.mjs` 都載它）。
- 試聽頁的畫面重錄（〈二百三十五〉，使用者：「畫面不穩定有嚴重抖動」）：`scripts/end-music/capture.cjs` 改用假的鐘（頁面上的 `performance.now()`、`requestAnimationFrame` 由錄影程式推，每格整整三十分之一息、畫完才截），原本照真的時間截、每格時刻忽前忽後所以抖；每秒 25 格改 30 格。遊戲本身不受影響。
- 冒煙測試 v0.10.77：聲音每次算出來一樣、斷那一下比繃緊響得多、靜音不出聲；剪繩是粗麻繩那一聲（帶 cut）、不是撞牆；斷的結局四股照順序一股一股斷、紙落那一聲真的響（`this` 綁好）。`GAME_VER` v0.10.77。

## v0.10.78 結局音樂進遊戲（使用者「照建議」：透甲、斷乙、翻甲，提示聲留著，尾聲照試聽稿；`docs/DAILY.md`〈二百三十六〉）
- **`ch2/endmusic.js`**（`END_MUSIC`）：試聽稿 `scripts/end-music/scores.js` 搬進第二章（`index.html` 在 `ch2/rope.js` 後載；要 `FIGHT_MUSIC` 的樂器與 `CH2_ROPE`），試聽頁改載這一份。遊戲裡用的：`CHOICE`（fan 甲、duan 乙、tou 甲）、`CODA_AT`（尾聲從第幾息起：13.0／15.6／16.8）、`DUCK`=0.4（尾聲裡背景聲壓到幾成）、`game(kind, offset)`、`toCoda()`、`busy()`、`inCoda()`（結局的畫面演完、玩家拿回操作以後）、`stopAll(fade)`、`setGain()`、`pos()`；`play()` 多一層 `lvl`（`opts.gain`、`setGain()`）、回傳 `T0`。
- **接法**：`ch2/ending.js` 開演時 `END_MUSIC.game(kind)`（`g.musicOn` 關著時不放）；按 Esc 等跳過畫面時 `toCoda()`，音樂直接接到尾聲。`src/game.js` 的 `musicTick()`：結局音樂在放時，打起來（`fightKind()` 不是空的）淡出讓位、靜音就收，大小跟戰鬥音樂同一條（演畫面時用 `AMB.state().base`，不跟著暫停壓到三成；尾聲裡照戰鬥音樂）；`ambTick()`：尾聲裡背景聲乘 `DUCK`。`src/amb.js` 的 `AMB.state()` 多報 `base`（背景聲那一條的大小，不含暫停與雨）。
- **修**：`ch2/back.js` 的 `fightKind()` 在演結局時（`this.ending`）回空的——原本翻紙的狀態要到換場才收，演結局時一直算在跟后土打，戰鬥音樂墊在結局底下。結局音樂開演時也把還在放的戰鬥音樂收掉（0.8 息）。
- 冒煙測試 v0.10.78：三種各用哪一份、演結局時不算在打、開演就放且大小照 `base`、跳過接到尾聲、尾聲裡背景聲壓到四成、打起來讓位、靜音收、沒開音樂不放。`GAME_VER` v0.10.78。

## v0.10.79 第二章總檢查的修正（使用者「跟著你的建議走」，`docs/DAILY.md`〈二百三十八〉〈二百三十九〉）
- **長明株趕立冬**（`ch2/back.js`）：長成三日（`TREE.grow`）、倒數三天（`WINTER.days`），只有倒數頭一天種的趕得上。新的 `treeLate()`（倒數中四角有幾角趕不上：沒種、或 `t.day + TREE.grow > winter.from + WINTER.days`）、`treePlanted()`。`winterTick()` 起倒數時長明株不齊就跳一則提示；「下一步」的 `ch2-tree` 頭一天權重 78、說「今天種下，立冬那天剛好長成」，過了頭一天說趕不上這一回，四角都種下了改「等長明株長成」（20），饕餮還卡著時提醒先種；倒數卡片 `ch2-join` 的那一句照 `treeLate()` 換。
- **網目落腳**（`ch2/way.js`）：`standNear()` 八個方向都站不住時，從那一格順著走得過的格往外走到 `STAND_FAR`=6 步（不隔著壁跳到別的洞），先找最近的乾地，沒有就站最近的黑水（東南的結漲潮時四面都是黑水，原本「那一目旁邊站不住人」）。
- **噎鳴**（`ch2/corners.js` 的 `yemingLines()`）：斃了檮杌的「現在是真的立春」只在 `ym.twTold`（說過斗柄在抖）而且年還停在東北（`youdu().n === 2`）時說；斃了饕餮的「牠是噎死的？」只在 `ym.ttTold` 以後問；不說也記 `twDone`／`ttDone`。
- **按鍵寫法**：`ch2/back.js`、`guide.js`、`help.js`、`hundun.js` 裡「（M）」「（E）」「（G）」「（T）」「O to switch」改成「按 X／press X／X で」，改鍵與手柄換得到。
- **血手印**（`ch2/back.js`）：`ch2-blood` 指最近的黑水（`nearBlack()`，`BLOOD_R`=60 格內，兩息內沒走遠就用上一回的），附近沒有、離地縫那一窪超過 `BLOOD_FAR`=200 格時權重 86 降到 50。
- **捉**（`src/game.js` 的 `pressCatch()`）：紙背的噎鳴、黃獸、后土（立冬之戰以外）說「不是獵物，面向他按 E 說話」，不再說「要打按 E」。
- 冒煙測試 v0.10.79：噎鳴三種情況、東南四面黑水時的落腳（乾地優先、再站黑水）、倒數頭一天／晚了／四角都種下、血手印指附近的黑水、= 對噎鳴。`GAME_VER` v0.10.79。

## v0.10.80 只讀檢查報告的四項（使用者貼來的報告，`docs/DAILY.md`〈二百四十〉）
- **① 鑿完第七竅、還沒按就存檔**（`ch2/hundun.js`）：新的 `pending()`（七竅鑿完、紙還在翻、還沒有結局）；`finish()` 拆出 `finishTalk()`（后土那段話，按了才 `flipOver('tou')`）；`tick()` 看到 `pending()` 又沒有說話框、沒在演就再端出來，`talk()` 也是；`flipTick()` 在 `pending()` 時回真（紙停著不翻、不拉）。`ch2/back.js` 的 `startFlip()` 開新的一回翻紙時，清掉上一回鑿完的渾敦紀錄（沒有結局才清），免得被當成還沒結。
- **② 紙背白天睡覺**（`src/game.js`）：新的 `clockNight()`（照共用的鐘，地上是不是夜），`isNight()` 地上那一半改叫它；`sleep()` 改看 `clockNight()`，紙背白天說「紙背終日黑，可地上這會兒是白天……睡不著」；睡的時間不是正的就不睡（保險）。
- **③ 第二章的戰換不了難度**（`src/game.js` 的 `changeDiff()`、`ch2/back.js` 的 `fightNow()`）：紙在翻回 `'flip'`（守紙、渾敦、鑿完還沒結），四凶醒著命條亮著回 `'fiend'`；`inBossFight()` 不改（翻紙中面向地縫的「頂」要經過它）。
- **④ 天窗只開七竅**（`ch2/hundun.js`）：新的 `opened()`（`hundun.open`，沒有紀錄的舊存檔照北起七竅），`build()`、`drawLit()` 都照它；沒開的那一竅與正中是空地，散成光改成正中一圈淡光（只畫）。
- 冒煙測試：v0.10.60 那一項加查九格只有七格是天窗、說話框丟了紙停住、話端回來、按了是透；新的 v0.10.80 一項查紙背白天睡不下、夜裡照舊、天亮再睡不下、紙在翻時換不了難度。`GAME_VER` v0.10.80。

## v0.10.81 結局畫面第二版（使用者：「终局视频可以做得更生动一些 漂亮一些」，`docs/DAILY.md`〈二百四十二〉）
- **只換畫面**（`ch2/ending.js`）：字幕、換場（`swap`）、長度（`len`）、提示聲、結局音樂的點都照舊。
- **共用**：每段的鏡頭 `cam(t)`（`frame()` 繞著畫面正中推近、平移、微轉）與 `punch(t, at, k, d)`；先畫好的小圖 `SPR`／`spr()`：`lit()`（疊加的光）、`wash()`（六種形的墨暈）、`ray()`（光束）、`ring()`（震開的一圈）、`petal()`（若華的花瓣，亮的與暗的）、`flies()`（螢）、`scrap()`（帶字的紙片）、`tint()`（整片調色）、`stroke()`（一筆寫到幾成）；`night()` 換成 `nocturne(t, o)`（上深下淺的底、三層墨雲、霧、螢）；`grain()` 蓋得比畫面大一圈（鏡頭會動）。
- **大字**：`frame()` 照時間給大字一層斜的遮罩（一筆寫出來）、朱印隨後縮放蓋下（`S.ttlEl`、`S.sealEl`）；畫布照大字的位置（`S.tY`、`S.tR`）墊一筆：翻的金色圓相、斷的朱砂斜斬、透的一圈天光。
- **翻**：乾墨的風、繩上跑的金光、翻到側面的白光與兩圈震開的光、字連紙剝下來（`RAIN` 110 片）、金光一池往下沉、幽都的暗漫上來與四角升起的螢；「一回神」改成紙色墨暈化開再退（`sc.white`）。
- **斷**：偏冷的調子、斷前發亮發抖、`snapBurst()`（白光順著繩炸開、震開一圈）、紙落揚塵、之後灰一點一點往下飄、若華落瓣冒煙、后土散成光點、往上爬時兩層土字與頂上的天光（`climb()`）、地上的紙邊舊墨暈與朱砂一斬（`beige()`）。
- **透**：七竅照 `CH2_HUNDUN.opened()` 一竅一竅亮、各射一道光（`S.seven`）、花瓣順光往上飄；隧（`tunnel()`）地層慢慢移、根微晃、兩頭的光射進來、光塵與螢、相見那一刻的光與花瓣；天亮的天空 `dawn()`。
- 冒煙測試 v0.10.81：大字寫到一半有遮罩、寫完拿掉、朱印蓋上；斷、透演完全程不出錯。試聽頁（`scripts/end-music/`）照新畫面重錄。`GAME_VER` v0.10.81。

## v0.10.82 透：隧而相見那一段重畫（使用者：「透结局的这个部分动画可不可以优化一下」，`docs/DAILY.md`〈二百四十三〉）
- `ch2/ending.js` 的 `tunnel(t, a)` 重寫：闕地（發亮的縫裂開、土塊掉）→ 及泉（隧底的水，倒映、走路的漣漪、相見時漾開）→ 相見（人與后土站近、兩團光合成一團、幾道很淡的光）→ 融融（花瓣往上浮）→ 洩洩（兩人一起往左邊的天光走出去，`go`）；光只打在隧裡（`clip`），隧壁描左冷右暖的亮邊；后土手上一朵若華。
- 新的 `wavyS()`（隧壁八十段的順曲線）、`bez3()`（三次曲線，根用）；根改深墨、彎、長短不一，只有幾根垂到隧頂；土層改成斷續的乾筆。
- 透的 `cam(t)`：相見時推近一點、洩洩時跟著兩人往左；隧口的天光漫成一片白再退成天亮，獨立一層（不跟著隧淡掉）。
- 字幕、音樂、提示聲的時間不動。冒煙測試 v0.10.81 那一項多看隧那一段的幾格。`GAME_VER` v0.10.82。

## v0.10.83 結局的大棋盤改成這一局真的地圖（使用者：「三种结局的这个地图大棋盘有没有优化方向」→「跟著你的建議走，第一點選丙」，`docs/DAILY.md`〈二百四十四〉）
- `ch2/ending.js`：兩面的紙改照這一局的大地圖畫（甲）。`mapJob(g, back)` 數走過幾格（`POP` 查表）、定範圍（紙心是囟，三角的結落在角上，`R` 取紙的半徑與結的 1.22 倍）；`mapStep(J, budget)` 一塊（16×16）一塊塗、時間用完就停，大紙隔格取樣（`stride`）；`mapFinish(J)` 分四格合成（`J.ph`；挖掉走過的地方在 256 見方的小圖上暈開再放大，最重的一格從 91 降到 28 毫秒）：紙 → 沒走過的淡山水（丙，`vista(back)`：地上遠山與霧、紙背扁的岩層與岩脈，走過的地方挖掉）→ 暈開與實的兩層墨 → 走過的地方每小格一個字 → 地標（大玄大幽玄丘、囟、結、株、家、去過的地方）→ 地縫在它真的位置（地上加「柱」）→ 紙邊。分類照 `MAPK`／`mapClass()`；走得太少（`MAP_MIN`=300 格以內）照舊 `faceTex()`。
- 背景慢畫：`prep(g)`（`ch2/back.js` 的 `flipTick()` 在翻紙時每格叫一次，每格最多 `MAP_BUDGET`=3 毫秒，先地上再紙背；`MAP_STALE` 十五分鐘重畫一次）；`startFlip()` 叫 `mapClear()`；開演時 `getMap(g, back)` 拿畫好的，沒畫完而剩不到 `MAP_SYNC`=160000 格就當場畫完，剩得多退回 `faceTex()`。
- 角的位置改照地圖（`S.corner` 由地圖給三角的結、紙背的西北＝地縫 `S.rift`），斷的后土站在地縫旁；噎鳴、后土的名字底下墊一筆淡墨；斷那一下震開的光圈縮小。
- `CH2_END.prep`／`mapClear`／`mapReady()`／`maps`（測試用）。冒煙測試 v0.10.83：走得少退回字盤；走得多分好幾格畫好、開演就用、三角的結在角上、西北是地縫；翻紙時才畫。`GAME_VER` v0.10.83。

## v0.10.84 只讀檢查報告（12-01）四項（使用者：「请参考这里的修改建议」，`docs/DAILY.md`〈二百四十五〉）
- `src/game.js` 的 `sleep()`：也問第二章的 `C.fightNow()`（跟 `changeDiff()` 同一個）。紙在翻回「紙正在翻，睡不得」，四凶醒著回「兵戈未息，不得安眠」。
- `ch2/way.js` 的 `standNear()`：新的 `step(cx, cy, dx, dy)`（斜走兩側都要走得過，跟 `tryStep()` 一樣）；八個方向改成一格一格往外走（原本直接取第 q 格，隔著一格壁也取得到），往外找的那一段也照 `step()` 走。
- `ch2/hundun.js` 的 `fixOld(C)`：鑿完（`h.done`）的存檔，身子三乘三裡不是鑿開的七竅、卻還是「光」的格改回「白」；`ch2/back.js` 的 `load()` 在 `applyKnots()` 後叫一次。
- `ch2/ending.js`：「翻」最後一句字幕三語改成「一回神，你又站在地縫旁，四條維都還繫著，回到了立冬前三天。」；`docs/STORY.md` 同步。
- 冒煙測試 v0.10.84 兩項：戰中睡不得（紙在翻、四凶）、戰後照舊睡得著；最小地形八種轉向斜角不通、開了側邊就通、隔一格壁不取；舊存檔九格補成七格、再補不動、沒鑿完不碰、讀檔有接上。`GAME_VER` v0.10.84。

## v0.9.168 地維出現的動畫：斃了共工演一段約三十息的過場（使用者：「這個地維的出現又不要做一些鋪墊？」「地維的出現這一段我覺得要做一個動畫」「跟著你的建議走」；原型看過四版，旁白、倒的位置、結束的位置照使用者選的定；`docs/DAILY.md`〈二百四十六〉；合進 main 是 v0.10.85）
- **天柱的斷樁「樁」**（新字塊 `DB['樁']`，物、走不上去）：開局就插在不周山盆地正中（`placeStump()`，記在 `p.stump`；照盆地中心由近而遠找一格四周夠平、碑與縫也擺得下的），打共工以前就看得到。畫法 `render.js` 的 `drawStump()`：「工」底下那一橫當柱腳、「丨」截短、斷口參差，等地上的字畫完再畫。面向它按 E：「天柱的斷樁，斷口參差」。
- **天柱下的地縫「罅」**（新字塊，畫法照第二章 v0.10.0 原樣搬來：`TEAR`、`drawTear()`）：斃了共工才撕開（`tearCrack()`，記在 `p.crack`），斜斜三格 `CRACK(x, y)`，在斷樁正下方（`STUMP_CRACK`）；縫裡垂著另一截地維（`drawCrackCord()`、`drawRope()`）。面向它按 E：「另一截地維垂在縫裡，看不見底；下一章還沒寫成」。
- **天柱下的碑**改照斷樁擺在西南兩格（`STUMP_STELE`；擺不下才照原本由盆地中心找）。舊存檔（以前斃過共工、有碑）讀進來：斷樁補在碑的東北兩格、縫在斷樁正下方，不演動畫。
- **動畫**（新檔 `src/wei.js`，`window.WEI`）：`gongDown()` 記下共工倒在哪一格（`p.wei = { at, mode, day, todo: 1 }`），下一幀開演（`weiStart()`），約三十息：
  1. 共工倒下：倒向打倒他的人，斷柱落在你身邊（近了往旁邊偏，不壓在人身上）；他扛著的是天柱的上半截，纏著一截舊麻繩。
  2. 鏡頭飛到盆地正中（十二格外中途拉高、蓋一層淡紙色；近的只平移）：另一截插在斷樁旁；紙慢慢平了（畫面從斜四度半回正）、淖乾了，泥裡露出碑；紙底下那一截被往回拽，扯開柱腳旁的舊縫、滑進縫裡。
  3. 飛回你身邊：你把斷柱上那一截解下來收在身上（遠了就走過去拿：`findPath()` 走到繩頭旁那一格，二十四步以內），斷柱化成墨滲進紙裡。人照使用者選的甲留在斃共工的地方。
  旁白九句（中英日，`weiLines()`）一個字一個字浮出來；第四句附〈天文訓〉「天柱折，地維絕」；最後一句沒有第二章的是「一截在你手上，一截垂在縫裡，看不見底」，有第二章的引向紙背。聲音 `SFX.weiThud()`／`weiRope()`／`weiTear()`。
- **演著時**：世界停著（`frameStep()` 的 halt 加 `cine`）、HUD 與觸控鈕藏起來（`body.wei-cine`）、上下墨邊；`render.js` 的 `cine` 不畫面前框、滑鼠框、走路的點、山海衣的範圍，夜色只蓋三成五（`CINE_DARK`）；還沒露出來的碑、燐先不畫（`hide`），縫撕開以前不畫（`crackHide`）；地上那一層由 `cineUnder` 畫在生靈與人底下。那一刻的提示先壓著（`toast()` 進 `weiToasts`），演完一起跳（`weiFlush()`）。
- **跳過**：Esc 按第一下，右下角亮「再按一次 Esc 跳過」，兩息多內再按才跳過；也可以點那顆鈕。其餘按鍵、點擊、滾輪都不作數（手柄與觸控鈕送的也是按鍵）。暫停面板開著時動畫停在那一格。
- **只演一次**：演完或跳過記成 `p.wei.seen`；還沒演完就關掉的，讀回來從頭再演（`p.wei.todo` → `weiWant`）；以前斃過共工的存檔不演。
- 字型每載完一批，`render.js` 會清掉整個字形快取；開演時把旁白與畫布上要用的字一次預載。繩的暖光用幾道寬筆疊（不用 `filter` 模糊）：無頭瀏覽器軟體畫，演著時一幀約三十毫秒，跟平常一樣。
- 文字：地維的說明（`keyText()`、見聞錄）改成「你身上這一截是從共工扛著的斷柱上解下來的；另一截垂在天柱下的地縫裡」（中英日）。
- 試玩：`樁` 進 `LATER_KEYS`、`pillar stump` 進 `STRICT_EN`，`weiLines`／`placeStump`／`tearCrack`／`weiStart`／`weiDone` 進 `BLANK_ALL`。程式裡的地縫一律叫 crack（rift 是試玩黑名單的英文字，識別名也會被掃到）。
- 冒煙測試開頭把 `WEI.off` 設 true（斃共工的測試不演）；v0.9.168 一段十三項：斷樁開局就在、碑與縫照斷樁擺、提示壓到演完、開演時世界停而 HUD 藏、旁白照語言而畫面斜、別的鍵與點擊不作數、碑升起而燐亮、沒有第二章的最後一句、Esc 兩下跳過並全部還原、記成演過並存檔、讀回沒演完的再演（英文、日文）、演完畫得出縫與繩與斷樁而 E 說得出、舊存檔補斷樁與縫而不演；v0.8.5 那一項盆地正中可以是斷樁。`docs/SPEC.md` 資料表重產（字庫 130 字）。`GAME_VER` v0.9.168。

## v0.10.85 合第一章 v0.9.168（地維出現的動畫）＋兩章同一道地縫（使用者：「這個地維的出現又不要做一些鋪墊？」「地維的出現這一段我覺得要做一個動畫」；原型看過四版，倒的位置、結束的位置都選甲；`docs/DAILY.md`〈二百四十六〉；第一章是 v0.9.168）
- 合 `ch1` 的 v0.9.168（見上一節）：斷樁「樁」開局就在、地縫畫法搬進本體、`src/wei.js` 的動畫、只演一次、Esc 按兩次跳過、提示壓到演完。`GAME_VER` 照 main 往上加成 v0.10.85。
- **兩章同一道地縫**：本體 `crackAt()` 沒有 `p.crack` 時讀第二章記的 `p.ch2.crack`；`tearCrack()` 碰到第二章的舊縫就記一份、不另撕。第二章 `crackF()` 自己沒記的跟著本體的 `p.crack`；`placeCrack()` 改請本體 `g.tearCrack()` 照斷樁撕（原本照碑找的留作退路，撕了也記進 `p.crack`）；讀檔時「天柱下裂開了」那則提示，本體已經撕過的不再跳。舊存檔的縫不搬，斷樁補在縫的正上方。
- **畫法合一**：`render.js` 的 `crackAt` 有第二章照第二章（紙背那面是鏡像），沒有照本體；兩段畫地縫合成一段——紙背那面照舊漏天光，地上那面縫裡垂著另一截地維（`drawCrackCord()`），地維的動畫演到撕開以前不畫（`crackHide`）。第一章搬來的 `drawTear()` 跟原本一字不差，留一份。
- **文字**：地維的說明（`keyText()`）、見聞錄、「罅」的說明、沒有第二章時面向地縫的話，都改成「另一截地維垂在縫裡」（中英日）；結語「你帶回來的那截地維還垂在縫裡」→「另一截地維垂在縫裡」；第二章面向地縫按 E 那一問「把地維繫在這裡，順著下去？」→「另一截地維垂在縫裡。順著它下去？」（中英日；動畫一演，原本那句就跟畫面矛盾）。`docs/STORY.md` 一、5 補動畫的九句旁白，一、7 與 `docs/STORY-CH2.md` 第一場跟著改。
- 動畫最後一句有第二章的是「一截在你手上，一截垂在縫裡。順著它，下得到紙的背面。」（正式服網頁版不帶第二章，照第一章那句）。「下一步」不用加：第二章本來就在拿到地維、有縫以後指「順著地維下紙背」，縫一撕開就看得到。
- 冒煙測試：v0.10.0 那一段開頭也清掉本體的縫（`p.crack`）、結束還回去；v0.9.168 那一段最後一句與面向地縫按 E 照有沒有第二章分開驗；新的 v0.10.85 一項：動畫撕的縫第二章跟著認、第二章舊存檔的縫本體照舊認、斷樁補在它正上方、不另撕一道。

## v0.9.169 鋪墊乙丙：玄武立極時說紙背四角的繩、立冬的不周風、觀星看見北斗（使用者：「好的我們往下走」——照 v0.9.168 時說好的第二版；`docs/DAILY.md`〈二百四十六〉〈二百四十七〉；合進 main 是 v0.10.86）
- **乙 玄武那一句**（`jingTalk()` 的 `poles`）：三個魂環集齊、共工還在時，立極那一段後面多一段：「立極，立的是四極。紙的正面，四個角有我們四個鎮著；背面的四個角，原本是拿繩子繫住的。共工那一撞，四條繩全斷了——西北那一條，就斷在天柱底下。」不點出四維的名字；斃了共工就不說（中英日）。
- **丙一 立冬的不周風**：`CAL.events()` 多一個 `buzhou`（立冬頭三天）；`wuhouTick()` 一個太陽年說一聲（`p.visits['ev:buzhou']`），`buzhouWind()` 跳「不周風至」：〈天文訓〉「閶闔風至四十五日不周風至」，風從西北來（旁白，不當引文：說不周風在西北的是《說文》「西北曰不周風」、《史記·律書》「不周風居西北」，〈墬形訓〉自己的八風把西北風叫「麗風」）；〈墬形訓〉「西北方曰不周之山，曰幽都之門」。只說一聲、不改什麼（別的節氣事件都有作用，這一條沒有，所以生存之道的「節氣事件」不加它）。
- **丙二 觀星看見北斗**：`Sky.douInView()`（七星有五顆以上在地平線上、斗的中心落在畫面中間八成裡；用這一幀 `draw()` 投影好的位置）。晴夜抬頭、北斗在眼前停 `DOU_DWELL` 一息半，頭一回跳「北斗」：〈天文訓〉「帝張四維，運之以斗，月徙一辰，復反其所」，白話「斗柄一個月挪一辰，一年轉一圈，又回到原處；到了立冬，指著西北」（`douText()`）；記在 `p.firsts.dou`，見聞錄的觀星一節多一行。看見就算、不用指著星，所以滑鼠、手柄、觸控都一樣。冒煙測試開頭 `g.douOn = false`，專門的測試再開。
- 引文：〈天文訓〉兩句、〈墬形訓〉一句照 zh.wikisource 逐字對過（「閶闔風至四十五日不周風至」原文中間沒有逗號，照原文）。英文篇名照 “Celestial Patterns”／“Terrestrial Forms”，四維寫 the four cords（跟第二章的英文一致）；日文照書き下し。
- 試玩：`buzhouWind` 進 `BLANK_ALL`（試玩走不到立冬，句子裡有不周、幽都）；玄武那句在 `jingTalk`（`BLANK_FNS`）裡。北斗那一句試玩照留：試玩有夜空、有北斗，句子裡沒有後面的名字。
- 冒煙測試 v0.9.169 一段六項：旗子只在立冬頭三天（每年）、不周風一個太陽年一次、英日文、北斗看一息半才說並記進見聞錄且只說一次、英日文、玄武那句只在共工還在時出現而且沒有「四維」二字。`GAME_VER` v0.9.169。

## v0.10.86 合第一章 v0.9.169（鋪墊乙丙）＋第二章斗柄只當進度（使用者：「好的我們往下走」；接著問「遊戲背景故事和季節這塊是不是太複雜了點……我建議簡化一部分」，四項裡選了「斗柄只當進度」；`docs/DAILY.md`〈二百四十七〉〈二百四十八〉）
- 合 `ch1` 的 v0.9.169（見上一節）：玄武立極時說紙背四角的繩、立冬頭三天的不周風、頭一回抬頭看見北斗。第二章這一份照樣：不周風只在地上颳（紙背不跑 `wuhouTick()`）；北斗只在地上觀星時看得到（紙背按 T 是低頭看紙）。
- **斗柄只當進度**（`ch2/corners.js`）：`youdu()` 改成 `n` 繫上了幾條、`id` 斗柄指著的那一角——下一條該繫的維（照 `KNOT_ORDER` 西北、東北、東南、西南；先繫了後面的，照舊指著前面那條；四條齊了是西北）、`stuck` 西北還沒繫、`free` 四條都繫上了。`douTick()` 讓那一角亮一點（結局以後不亮）。四條繫齊、饕餮也斃了，照舊一天一格轉回西北、三天後立冬（`back.js` 的 `winterTick()` 沒動）。
- 拿掉的：幽都自己的季節（繫一條轉一季：立冬、立春、立夏、立秋，v0.10.42）、四條繫齊以後「跟地上一起走」、地上立春立夏立秋立冬那十五日的斗柄指維（v0.10.22 的丙：`DOU`、`douNow()`、`DOU_Q`、`SEASON`）。丙本來就不給交情，交情與「透」的門檻不變。
- 噎鳴的話（`yemingLines()`）：停著「這裡一直是立冬——維斷了，它就轉不動。西北那一條繫上，它才動得了」；動了「斗柄動了……一格，指著東北。下一條在那裡」（先繫了後面的、斗柄沒動就不說動了，`s.yeming.ydId` 記上回說的是哪一角）；平常「斗柄指著某某之維。那一條繫上，它才轉得過去」；斃了窮奇「窮奇倒了，往東北的關也開了……斗柄指著的那一條，叫報德」；檮杌醒著「指不穩」、斃了「斗柄穩了」（四條齊了就不補說）；饕餮「該長的、該收的，牠全都要」；結局以後「它不再卡在立冬了」。原本引的〈天文訓〉斗柄指維四句都拿掉；繫西北時旁白的「西北為蹏通之維……斗柄指到這一條，是立冬」留著。
- 見聞錄那一行（`yearText()`）從「幽都的年：……」改成「斗柄：……」：指著哪一角、四條繫了幾條；倒數、饕餮卡著、立冬到了三句照舊。
- 生存之道「噎鳴與交情」中英日改成「斗柄指著下一條該繫的維（照西北、東北、東南、西南的順序），那一角亮一點，噎鳴也會說是哪一條」；提要不動。
- 冒煙測試：v0.10.22 丙那一項改成「地上的節氣不再牽動斗柄」；v0.10.42 那一段照新的走法（`0:NW:stuck` → `1:NE` → `2:SE` → 先繫西南 `3:SE` → `4:NW:free`，亮的那一角跟著）、噎鳴的話、見聞錄、生存之道；v0.10.79 那一段「真的立春」改查「斗柄穩了」。
- 文件：`docs/STORY.md` 二、3 改寫成「斗柄只當進度」、三幕的標題拿掉季節、一、5 加玄武那一段、10 加第一章的鋪墊；`docs/STORY-CH2.md` 第八、十、十二場噎鳴的話照遊戲改、注明 v0.10.86 改定。`CLAUDE.md` 第二章的規矩多一條「斗柄只當進度」。`GAME_VER` v0.10.86。
## v0.9.170 審查報告的第一章四項：演完不抖、演到一半關掉不丟提示、試玩殘字、斷樁的日文名（使用者「請跑一下 看看有沒有程序bug」，2026-12-02）
- **演完畫面抖一下**：斃共工那一下 `renderer.shake = 1`，接著下一幀就開演；演著時畫面不走 dt，震不衰減，留到演完才抖將近一息。`WEI.play()` 開演、`finish()` 收尾都把 `R.shake` 歸零。
- **演到一半關掉分頁，壓著的提示就丟了**：立四極、龍虎榜的名次這些提示演著時先壓在 `weiToasts`，原本只在記憶體裡。`weiStart()` 開演時存一次；`saveObj()` 在 `p.wei.todo` 還在時把壓著的提示一起存成 `wei.toasts`（最多 `WEI_TOASTS_MAX` 十六則，不改玩家身上的 `p.wei`）；`load()` 讀回沒演完的，把它們放回 `weiToasts`、從 `p.wei` 拿掉，從頭再演、演完照樣跳出來。
- **試玩檔的殘字**：「天柱的斷樁」「天柱の折れ株」「不周風至」「不周風至る」是名字樣子的短字串，打包時只把「天柱」「不周」換成記號，剩下「的斷樁」「の折れ株」「風至る」留在檔裡（玩家看不到，但字在）。四串加進 `scripts/demo/cut.mjs` 的 `LATER_KEYS`，整串換成記號。
- **斷樁的日文名**：地上的名字表 `TILES_JA` 寫「折れた天柱」，面前那一行與介紹寫「天柱の折れ株」；統一成「天柱の折れ株」（動畫旁白裡「折れた天柱の上半分」是描述，不動）。
- 英文的立冬：第一章的曆、北斗、不周風都寫 Start of Winter（曆上節氣的英文名）；第二章寫 Beginning of Winter 的部分在 main 統一（v0.10.87）。
- 冒煙測試 v0.9.170 四項（併在 v0.9.168 那一段裡）：開演時存檔帶著壓著的提示、震歸零；演完不抖；讀回沒演完的存檔把提示放回佇列；日文斷樁只有一個名字。`GAME_VER` v0.9.170。合進 main 是 v0.10.87。

## v0.10.87 合第一章 v0.9.170＋審查報告第二章三項：紙背讀檔不再把斷樁與地縫寫進紙背、斷以後縫裡不垂繩、斗柄一下挪幾格照實說；立冬的英文統一（使用者「請跑一下 看看有沒有程序bug」，`docs/DAILY.md`〈二百四十九〉）
- 合第一章 v0.9.170（演完不抖、演到一半關掉不丟壓著的提示、試玩殘字、斷樁的日文名），`GAME_VER` 照 main 往上加。
- **在紙背存的檔讀回來，斷樁與地縫寫進了紙背**（v0.10.85 起）：建構子讀完檔才補斷樁、撕地縫（`placeStump()`／`tearCrack()`），而 `load()` 裡的 `ch2.load()` 已經換到紙背，兩個都照 `this.world` 寫進了紙背。有的種子在玄丘多出看不見的牆，按 E 還說「天柱的斷樁」；v0.10.85 以前的第二章存檔，斷樁照紙背的地擺，最遠離縫十幾格，下一次在地上讀檔時又把那一格蓋成樁。改：`siteFlat()`、`placeStump()`、`tearCrack()` 一律看地上那張（`this.front`、`this.frontEnts`）；`ch2.load()` 讀回紙背後 `unstray()` 拿掉紙背裡的樁與不是生成的罅（紙背本來沒有樁，紙背的罅都是生成的），補回生成的地；v0.10.85–v0.10.86 在紙背讀過檔的存檔（`stumpFix`，讀檔時照 `ver` 判斷）斷樁離地縫正上方超過 `STUMP_OFF` 六格（`stumpOff()`）的，那一格還原成生成的地、照縫重擺。
- **斷以後**：縫邊的地維剪斷了，地上縫裡不再畫垂著的那一截（`render.js` 的 `drawCrackCord` 看 `ch2.severed()`）；面前那一行與字塊介紹改說縫邊的地維斷了、下不去，要去紙背照舊順著若木的根。
- **噎鳴報斗柄**：v0.10.86 以前的存檔，`yeming.yd` 記的是「從西北數連著繫了幾條」，現在記總條數；沒有 `ydId` 的舊存檔不拿它來說「斗柄動了」。兩次說話之間繫了兩條，說「一下又挪了兩格」（英文 Two notches at once，日文 一度にふた目盛り）；一格的照舊。
- **英文的立冬**：第二章原本寫 Beginning of Winter，跟曆上的節氣、第一章的北斗與不周風（Start of Winter）不一樣；統一成 Start of Winter（`ch2/` 的 back、corners、ending、help、xiong 與冒煙測試）。
- 還沒改、等使用者定的四項（西北那一截的說法跟地維動畫對不上、斗柄指著走不到的角、倒數叫立冬跟地上的曆對不上、饕餮卡著時西北那一角還亮）與對話框全面 D 化的樣式，見〈二百四十九〉。
- 冒煙測試 v0.10.87 四項：紙背是當下的世界時補樁撕縫只寫地上、`unstray()` 拿掉誤寫的；擺錯的斷樁照縫重擺、別的版本不動；斷以後不畫垂繩、面前那一行改說法；舊存檔不說錯的「動了」、兩格照實說（中英日）、一格照舊。`GAME_VER` v0.10.87。

## v0.10.88 照建議改設計四項：西北那一截的說法、斗柄指著封住的角、倒數改說幾格回到西北、饕餮卡著時不亮（使用者「照建議」，`docs/DAILY.md`〈二百四十九〉〈二百五十〉）
- **甲 西北那一截**：照 v0.10.85 地維的動畫（「一截在你手上，一截垂在縫裡」，順著垂著的那截下去）改第二章的說法。后土初見、四維的旁白、幽都帖、地縫邊的話、繫西北的問答與旁白、立冬之戰剪西北那一股、后土帶路的第一句、生存之道「四維」（中英日）：西北蹏通是天柱下的地維，斷成兩截，一截垂在縫裡（你順著它下來），一截在你手上；繫西北是把兩截在縫邊接起來。「地維斷成四條」改成「紙背的四角各有一條維，四條都斷了」。
- **乙 斗柄指著封住的角**：`ch2/corners.js` 的 `sealedBy(C, id)`：斗柄指著的那一角在別塊紙上、關還封著時，回把關的那一隻（`qq` 窮奇開往玄丘的關、`tw` 檮杌開往大幽的關）。這時那一角不亮（`douTick`）；見聞錄寫「玄丘還封著，先得斃了大玄塊尖的窮奇」；噎鳴在說斗柄的那一回多一句「往玄丘的路還封著……大玄塊尖那東西還守著，先得過牠那一關」（不點名）。`PLATE_OF`、`GUARD`。
- **丙 倒數**：不再說「還有三天立冬」「明天立冬」（跟地上的曆對不起來），改說斗柄還有幾格回到西北（`NOTCH_EN`、`CAP`）：后土、噎鳴、見聞錄、幽都帖、地縫邊、每天轉一格的提示、倒數頭一天的長明株、斃饕餮那一則、饕餮卡著的兩句、生存之道「最後一戰」與提要（「三格轉回西北，那天是幽都的立冬」）。到那一天才說「立冬到了」。
- **丁**：四條都繫上、饕餮還咬著斗柄的時候，西北那一角不亮（`douTick` 看 `ttHold()`）。
- STORY.md、STORY-CH2.md 跟著改引號裡的字。
- 冒煙測試：v0.10.45 倒數那一段改成照格數查（另查不再有「幾天立冬」）；v0.10.42 年的那一段，關封著時東北不亮；v0.10.88 一項（封著不亮、見聞錄點名、噎鳴不點名、關開了就亮、大幽照樣、中英日、饕餮卡著不亮、繫西北的話、生存之道「四維」）。`GAME_VER` v0.10.88。

## v0.9.171 對話框 D 化第一步：說話一段一段、貼著說話的生靈；地方與東西的問答是貼著那一格的小籤（使用者選「22211121」的甲2、乙2，2026-12-02；main 的 `docs/DAILY.md`〈二百五十一〉）
- **甲2 說話一段一段**：`talk(title, paras, choices, opt)` 照 `talkPages()` 把話分頁，一頁最多 `TALK_PER_PAGE` 兩段，兩段加起來超過 `TALK_PAGE_W` 一百七十字（西文四個字母算一字）就各成一頁；空的一段不佔頁。還沒到最後一頁時，選項那一排換成「1／n」與「下一段 ▸」（`#talk-pager`、`#talk-next`，手柄先落在這顆鈕上 `data-padfirst`），提示行換成「Enter／E 下一段 · Esc 跳到選項」（`#talk-hint-page`）；最後一頁才出選項與原本的提示（`#talk-hint`）。`talkShow(n)` 翻頁：別頁的段落只加 `hidden`，整段話照舊都在框裡。鍵：中間頁數字、Enter、E、空白鍵、→ 翻下一段，← 回上一段，Esc 跳到最後一頁；最後一頁照舊數字選、Enter／E 第一個、Esc 最後一個。程式直接呼叫 `talkPick(i)` 照舊立刻選。
- **生靈說話貼著牠**（第二章 v0.10.41 的那一套搬進第一章）：`opt.who` 給說話的生靈，框擺在牠旁邊、紅籤寫名字、尾巴指著牠、牠身上一圈虛線（`placeAt(ov, S)`：右、左、上、下再四個斜角，挑放得進畫面、不蓋住牠與你、離牠最近的；`tileRect()`、`clearMarks()`、`#talk-marks`）。第一章接上的：玄武（`xuanOpt()`：八格內最近的玄武；初見、取經、挑幾成的影子、換卷）、鮫人、字民、求教青龍白虎朱雀（`near(type, r)`）。說話的不在畫面裡、手機轉橫（`html.rot`）照舊置中；視窗大小變了照新畫面重擺（`sceneHooks()`）。框裡的選項鈕小一號，三個以上排成一直列（`#talk-row.many`），選項太多就在框裡捲：英文版玄武取經五個選項原本只看得到兩個，現在連提示行都放得下。
- **乙2 小籤**：`opt.obj` 給問的那一格，框變小籤（`#talk.scene.obj`：墨籤、字小一號、選項靠左的小鈕），一條略彎的墨線從籤邊連到那一格的虛線墨圈。接上的：惜字亭（許願、焚殘體、還願；`pavOpt()`：面前是亭就指它）、村門、問路、題匾（那扇門）、撐不撐船、乘鵬（你站的那一格）。出海、霧障、拆下三個小問框也是同一種小籤（`tagAsk(id, at)`／`untag()`、各自的 `.ask-marks`；出海指船、霧障指站在霧裡的你、拆下指那一格），關掉時拿掉。
- **玄武那一句玄甲**（〈二百四十九〉附帶的）：三隻大魔王都斃了、或三卷都取過了，取經時不再講怎麼拿玄甲，只說身上披著幾層。日文提示「最初の名／最後の名」改「最初の選択肢／最後の選択肢」。
- 魄要來了、戰事、引路與碑文這幾類照使用者選的另外幾種樣子，下兩步做。
- 冒煙測試 v0.9.171 十四項（併在玄武取經那一段）：分頁、框貼著玄武且不蓋住牠與你、E 與數字翻頁不誤選、← 與「下一段」鈕、Esc 跳到選項且整段都在、最後一頁 Esc 關掉並清掉標記、手機轉橫置中、空段落、玄甲那一句、日文提示、惜字亭小籤、拆下小籤與關掉後清乾淨。`GAME_VER` v0.9.171。合進 main 是 v0.10.89。

## v0.10.89 合第一章 v0.9.171（說話一段一段、問答的小籤）＋第二章的小籤（使用者選「22211121」，`docs/DAILY.md`〈二百五十一〉）
- 合第一章 v0.9.171，`GAME_VER` 照 main 往上加。`talk()` 併在一起：識破以前的假名（`maskName()`）、低語（`ch2.murmur(title, S.e, opt)`）照舊，加上分頁（`talkPages()`／`talkShow()`）與 `opt.obj`；`talkSpeaker(title, opt)` 先看 `opt.who`、`opt.obj`，再照標題問 `ch2.speakerFor()`，回的是 `{ e }` 或 `{ obj }`；`placeTalk()`、`clearTalkMarks()`、`talkResize` 換成第一章的 `placeAt(ov, S)`、`clearMarks(ov)`、`sceneHooks()`，`style.css` 原本 v0.10.41 那一段併進 v0.9.171 那一段。
- **第二章的小籤**（乙2）：地縫（下去、上來、接上、拉總繩，`askCrack()`）、繫西北（`askTieNW()`）、剪繩（`cutStrand()`）、半截斷碑（`readHalf()`／`readHalfA()`，指那半截碑）、斷之後若木的根（`askTree()`）、壁上的反字（`corners.js` 的 `readWall()`）都帶 `opt.obj`，貼著那一格；第二章有了結局以後玄武那一句「北邊的天，斜了」也貼著玄武（`xuanOpt()`）。后土、黃獸、噎鳴照舊貼著說話的（v0.10.41），現在也一段一段：噎鳴初見、后土初見那幾段長話不再一次塞滿框。
- 冒煙測試 v0.10.89：繫西北那一問帶著指向地縫的小籤（併在 v0.10.88 那一段的錄話裡）。`GAME_VER` v0.10.89。

- 冒煙測試 v0.9.171 十四項（併在玄武取經那一段）：分頁、框貼著玄武且不蓋住牠與你、E 與數字翻頁不誤選、← 與「下一段」鈕、Esc 跳到選項且整段都在、最後一頁 Esc 關掉並清掉標記、手機轉橫置中、空段落、玄甲那一句、日文提示、惜字亭小籤、拆下小籤與關掉後清乾淨。`GAME_VER` v0.9.171。

## v0.9.172 對話框 D 化第二步：讀物是直排框貼著那一格、警告卡指著那一條命條、引路的框指著這一步教的介面（使用者選「22211121」的戊1、丁1、庚2，2026-12-02；main 的 `docs/DAILY.md`〈二百五十二〉）
- **戊1 讀物**：碑文、地標、天柱下的碑統一成直排框，貼著那一格、一條墨線連到它的朱色虛線圈，讀完按 E／Esc（或點一下）合上，不自己淡掉（`readBox(title, text, at, rub)`：`readPlace()`、`readStele()`、`readPillarStele()` 都走它；`tagAsk('read', at)` 的圈是朱色）。碑文原本是上方的黑條、九息就淡掉，現在跟地標一樣停下來讀；「讀碑有得」照舊是提示。天柱下的碑照舊是拓本（黑紙白字）。
- **英文的讀物橫著寫**：原本英文版讀地標、碑也是直排，字母一個一個直著疊、讀不了（實際截圖對過）；`html.lang-en:not(.lang-ja) #read .vtext` 改橫排、框的高度跟著字。日文照舊直排。
- **丁1 警告**：數值見底的提醒（`showWarn()`）改成卡片擺在整組命條外面，朱色虛線框住見底的那一條（幾條一起見底就框一起）、一條朱線連過去，暗紅籤（`tagAsk('warn', { el, around: '#vitals', warn: true })`）。「魄要來了」指著身上空著的帽那一格（`wornSlot('帽')`，擺在身上那幾格外面）；逍遙的「戰事」問一聲指著魔王命條。說話框多了 `opt.el`／`opt.around`／`opt.warn`，`placeAtEl()` 擺介面上的東西。
- **庚2 引路**：引路的框擺在這一步教的介面旁邊、一條墨線連過去（`tut.js` 的 `aim()`）：底下那幾排（面前那一行、囊、鍵列）一律擺在整塊的上方，左邊的命條擺在右邊，右邊的鈕擺在左邊，正上方的「下一步」擺在底下；走、摘果、製作這三步原本沒有閃的介面，指著鍵列與面前那一行並畫一圈朱色虛線框（`PT`）。手機（矮畫面、直拿轉橫）與觸控照舊。
- **框不蓋住你與介面**（三類共用）：說話框、小籤、讀物、警告卡都避開紅印、命條、身上那幾格、右上的時辰與地圖、那排鈕、正上方的下一步、底下那幾排（`hudRects()`）；擺不下就越過你擺到更外面。引路時遊戲照走，框若蓋到你就挪到你的上方、下方或旁邊。
- 冒煙測試 v0.9.172 九項：碑文是直排框而不是黑條、框貼著碑不蓋住它、Esc 合上並清掉圈、英文橫排且框不高；數值見底的卡片在命條外、框住那一條、暗紅籤，合上清掉；魄要來了指著帽那一格；引路教囊時框在底下整塊上方、線連到囊那一排、不蓋住你，教命條時框在命條右邊。`GAME_VER` v0.9.172。合進 main 是 v0.10.90。

## v0.10.90 合第一章 v0.9.172（讀物、警告、引路）＋斷碑也是直排框（使用者選「22211121」的戊1、丁1、庚2，`docs/DAILY.md`〈二百五十二〉）
- 合第一章 v0.9.172，`GAME_VER` 照 main 往上加；`talkSpeaker(title, opt)` 多認 `opt.el`（警告指著介面上的東西）。
- **斷碑**（第二章，戊1 說的四種讀物之一）：半截斷碑（`readHalf()`／`readHalfA()`）原本借說話框（v0.10.89 給了它小籤），改成跟碑、地標一樣的直排框，貼著那半截碑（`g.readBox(title, 段落陣列, at)`）。`readBox()` 在 main 多兩件事：識破以前一樣過 `maskName()`（后土寫成土正，古書原文 `KEEP` 的不換）；段落給陣列時一段一行（`<br>`），字先跳脫。
- 冒煙測試：讀斷碑的幾段（v0.10.44、v0.10.49）改從直排框讀字（`txt()` 也看 `#read`，`close()` 也合上直排框）；v0.10.90 一項：讀半截斷碑開的是直排框、不是說話框。`GAME_VER` v0.10.90。

- 冒煙測試 v0.9.172 九項：碑文是直排框而不是黑條、框貼著碑不蓋住它、Esc 合上並清掉圈、英文橫排且框不高；數值見底的卡片在命條外、框住那一條、暗紅籤，合上清掉；魄要來了指著帽那一格；引路教囊時框在底下整塊上方、線連到囊那一排、不蓋住你，教命條時框在命條右邊。`GAME_VER` v0.9.172。

## v0.9.173 對話框 D 化第三步：短提示是從你身旁浮起的小紙籤、狀態類貼著命條，初見是生靈頭上的名籤，大事是貼著事發處的題字；讀物與題字都橫著寫（使用者選「22211121」的丙2、己1、辛1，2026-12-02；使用者補：「盡量做成從左到右的橫版吧，縱版確實對部分玩家不友好，而且注意換行，數字後面如果有百分號，這個不能拆開」；`docs/DAILY.md`〈二百五十三〉；合進 main 是 v0.10.91）
- **提示分四種**：`toast(title, body, ms, opt)` 多一個 `opt`，畫在新的一層 `#marks`（線與圈畫在 `#marks-svg`），每幀照你、生靈、那一格挪（`tickMarks()`，`frameStep()` 呼叫）：
  - **辛1 小紙籤**（預設）：淡紙朱邊，標題接著內文一段；從你右肩浮起，新的貼著你、舊的往上疊，最多 `SLIP_MAX` 四張（擋到介面或出了畫面就擺左邊、再不行擺在你底下往下疊）。`opt.bar`（`hp`／`food`／`warm`／`sta`／`san`）或 `opt.el` 是狀態類：貼著那一條命條（或膽氣 `#courlabel`、身上那一格 `wornSlot(k)`、魔王命條），擺在整組外面，一條朱線連到那一條（細的命條連到條的正中，寬的連到邊），幾組不疊在一起。
  - **丙2 名籤**（`k: 'meet'`）：白籤墨框，左邊小紅字「初見」（`opt.lab`），名字粗一點，一條墨線垂到牠頭上，跟著牠走；頭上擋到你、介面或別張名籤就把線拉長、往兩邊挪或擺到牠腳下，線也不穿過你。牠在畫面外（蠱雕、畢方、鑿齒、蜃出現時常常是）就順著你往牠那頭的方向擺到最外、不蓋介面的地方，一條虛線箭頭指出去。初見只寫第一句（`firstLine()`：到引號、括號外的第一個句號，太短就再接一句），**全文記在見聞錄的「生靈」**（原本只列名字，現在每一隻接著牠的全文）；`saw(type, e)` 多帶看見的那一隻（`entities.js`）。正有題字的那一隻（天雨粟的字民）不再擱名籤。
  - **己1 題字**（`k: 'event'`）：卡片貼著事發處（`opt.e` 生靈或 `opt.at` 那一格；沒給就擺在你身邊），標題大、右上一方朱印（`opt.seal`），那一格畫朱色虛線圈、一條墨線連過去。擺法照整個畫面找空處（`markPlace()`：每二十四點一格掃過，蓋住那一格與你最重，身邊的兇物、介面照蓋住的面積扣，再看離那一格多遠）；第一次擺好就記住位移，跟著那一格挪，出了畫面或擋到你才重擺。剛擺上的一息半內重量大小（字型還在載，寬會變），變了就重擺。
  - **系統**（`k: 'sys'`）：存檔沒存進去、別的分頁接手、紙展開或縮小、讀舊檔時補說的那些、手柄接上，照舊排在正上方的 `#toasts`。手機轉橫（`html.rot`，轉過的座標不好算）、觀星（地上那張看不見；題字照擺）也照舊排在正上方。
- **兩百來條照種類分開**：題字三十多條（斃四方大魔王與共工的戰績、走進魔王地界、三隻都斃了以後不周山露出來、取得經卷、敬惜字紙、許願、泣珠、鮫人去了、化而為鵬、南冥、鵬之徙、頭一回斃鑿齒畢方蠱雕蜃、鯤、琴曲、頭一回撈到月裡的子、天雨粟、節日、守歲、求教三神獸、讀完這張紙、不周風至、物候與冬至、山海衣、北斗）；名籤三十條（初見、鷹馴了、狸跟你走、吹燈、地在傾、淖與焦與訛火、玄武吐的影子、蠱雕畢方鑿齒蜃出現、鮫人沉下去、初釣的奇魚、登島與到了某地、點亮傳送點、發現地方、三神獸開口）；貼命條的二十多條（大漠夜寒、寒氣、挨凍、溫泉、燙、燈帽暗、烈日、沼澤、屋外有魄、魄近身、神志不清、腹中空空、寒意、鬱鬱寡歡、穿破了、膽氣三條、命懸一線、戰事倒數、殺龜、服丹、三日未眠、讀碑有得、玄鳥至、過節）；系統二十條；其餘是小紙籤（冰雹、船毀了、衣甲盡碎、長蛇纏舟、無經而入另帶朱一點的 `warn`）。分類表見 main 的 `docs/DAILY.md`〈二百五十三〉。
- **留多久照遊戲走的時間算**：紙籤、名籤、題字用 `m.left` 倒數，暫停、開著讀物或面板、地維的動畫演著時都不倒數（停著時連畫面也停）；正上方的系統提示照舊照真的時間。
- **地維的動畫壓著的提示連擺法一起存**（`markKeep()`：生靈換成牠那一格、介面上的東西只留選擇器；`weiFlush()` 照帶）。
- **橫著寫**（使用者補的）：讀物（碑、地標、天柱下的碑，`readBox()`、`.vtext`）原本中文、日文直排，改成三種語言都由左到右橫著寫；題字也橫著寫（朱印擺右上，標題留出位置）。起始頁的印章鈕、書背上的小籤照舊直排（是裝飾，不是讀的字）。
- **數字連著百分號不拆**（使用者補的）：`keepPct(el)` 把「正負號＋數字＋%」包成 `span.nobr`（`white-space: nowrap`、行內）；提示（三種與正上方的）、讀物、說話框都過它。
- 手機與矮的視窗：`#marks` 照 `#toasts` 整塊縮（高 500 以下 .7、觸控平板 .5），座標在 `markZoom()` 除回去。
- 冒煙測試 v0.9.173 十三項：紙籤從你身旁浮起、新的貼著你、最多四張；狀態籤在命條外、朱線連到暖那一條；初見是名籤、只寫第一句、線垂到牠、跟著牠走、見聞錄記全文；畫面外的蠱雕名籤在畫面裡、虛線箭頭指出去；題字有朱印、虛線圈、不蓋那一格與你與介面、不停遊戲、橫著寫；系統提示在正上方；「+40%」不拆；停著不倒數；手機轉橫照舊；動畫壓著的提示連擺法存得進存檔。讀物的測試改成中文也查橫寫；舊測試讀 `#toasts` 的地方一起讀 `#marks`。`GAME_VER` v0.9.173。

## v0.10.91 合第一章 v0.9.173（小紙籤、名籤、題字；讀的字橫著寫、數字連著百分號）＋第二章 59 條提示照種類分開（使用者選「22211121」的丙2、己1、辛1，2026-12-02；`docs/DAILY.md`〈二百五十三〉）
- **合進第一章 v0.9.173**：`toast(title, body, ms, opt)` 的四種、`#marks`／`#marks-svg`、`tickMarks()`、`markPut()`、`markPlace()`、`keepPct()`、讀物橫著寫，見上一節。合的時候 main 自己的 `toast()` 保留：識破以前的假名（`maskName()`，v0.10.44）照樣過，**朱印與名籤的名字也過**（`opt.seal`、`opt.name`）；正上方那一欄最多三則、長的不先擠掉（`TOAST_MAX`，v0.10.48）照舊，現在只管系統提示。讀物的斷碑（幾段陣列、假名）照 v0.10.90，另過 `keepPct()`；說話框照舊過 `maskName()`。
- **第二章 59 條**（`ch2/back.js`、`corners.js`、`hundun.js`、`kin.js`、`way.js`、`xiong.js`）：
  - 題字三十二條：天窗、斷碑（貼著震出來的那半截）、識破、繫維（四角與西北）、四維、長明株長成、天光、關開了、斗柄（卡著與倒數）、立冬兩條、后土開口（終局）、綱舉目張、守紙、翻／透／斷、幽都、土伯斃（貼著牠倒下的地方）、若木之根、退潮、渾敦、網目、窮奇／檮杌／饕餮出現與斃。
  - 名籤十五條：玄狐、玄蛇、玄豹（跟著牠）、背陽、噎鳴、走進大玄大幽玄丘、黑水、石下的玄狐與狐燈、拓、玄鳥、玄虎、明（貼著若華落的那一格）、爪痕。
  - 小紙籤：若華、種長明株、螢囊、根路、長明株要三日、回到天柱下、低頭看紙、漂來的東西；血手印、蠹、告之則頑帶朱一點的 `warn`。讀舊檔時補說「天柱下裂開了」是系統。
  - 本體裡第二章才有的三條：第二章重新開始、這一份沒有第二章（回到天柱下）是系統；還了願以後「地維還垂在天柱下」是題字。
- `CLAUDE.md` 的「對話框」規矩補上提示的四種與使用者補的兩句（要讀的字由左到右橫著寫、數字連著百分號），〈二百五十三〉。
- 冒煙測試：v0.10.48 的「最多三則、長的留著」改用系統提示測正上方那一欄（一般提示現在是紙籤，最多四張，v0.9.173 另測）；main 自己讀 `#toasts` 的測試一起讀 `#marks`。`GAME_VER` v0.10.91。

## v0.9.174 手機直拿轉橫也長在畫面裡：說話框、小籤、讀物、警告、紙籤、名籤、題字照轉過去的畫面座標擺；手機上的框小一號、題字與紙籤互相讓開；引路在手機與觸控上也連線（2026-12-02 使用者「我們繼續吧」，補〈二百五十三〉留下的缺口；main 的 `docs/DAILY.md`〈二百五十四〉）
- **原因**：手機直拿時整頁轉 90°（`html.rot`，v0.9.131），框、籤、線都擺在轉過去的 body 裡（版面座標），可是 v0.9.171–v0.9.173 量的是螢幕座標（`getBoundingClientRect()`、`innerWidth`），擺不準，只好照舊置中、排在正上方。這一版量到的框一律換回版面座標：`render.js` 的 `XIEYI_ROT.rect(el)`（轉過去時把螢幕上的框換回來）、`game.js` 的 `viewRect()`／`viewWH()`；`tileRect()`、`placeAt()`、`hudRects()`、`placeAtEl()`、`markSize()`／`markHud()`／`unionRect()`／`markTel()`／`markPlace()`／`tickMarks()` 都走它；`talkSpeaker()`、`tagAsk()`、`markWhy()` 不再擋手機轉橫。
- **手機上的框小一號**（高 500 以下的橫向螢幕與 `html.rot` 各一份，`style.css` 最後一段）：說話框最寬 400、字 14、標題籤 13；地方與東西的小籤、出海霧障拆下的小問框、警告最寬 330、字 14；讀物最寬 360、標題 18、字 14；選項鈕仍留三十點上下高（說話 34、小籤與警告 32；比手機常建議的 44 點矮，是框的大小與好按之間的折衷）。原本是桌面的大小，844×390 的畫面上讀物框找不到不蓋人的地方。`html.rot #marks` 也照 .7 縮。
- **紙籤、名籤、題字互相讓開**（`tickMarks()`）：身旁的紙籤讓開上一幀的名籤、題字與題字圈住的那一格、狀態類紙籤（`was`），兩邊一樣擠時留在原來那一邊（`slipAt`；紙籤都收了就清掉，下一張照舊右肩往上）；狀態類紙籤讓開身旁的紙籤；名籤讓開身旁與狀態類紙籤、題字（`oth`）；題字擺的時候讓開紙籤、名籤與別張題字（`markPlace()` 多一個 `avoid`，`evNow`）。題字的 `at2` 多記 `ring`。
- **引路在手機與觸控上也指**（`src/tut.js` 的 `aim()`）：框留在原位（手機在上方、觸控縮小擺在底下），只從框邊畫一條虛線連到這一步教的鈕，沒在閃的另畫朱色虛線框；量的是版面座標，轉橫也對。
- **製作欄「怎麼得到」的小窗**（`srcPlace()`）：手機轉橫原本量反了、小窗跑到別處，改用版面座標；另扣掉面板的框線（`clientLeft`／`clientTop`），擺在連結上面時不再壓到連結兩三點。
- **字塊介紹**（`ziTarget()`／`ziTick()`，v0.9.141 指著同一格十息浮出的那張）：囊格、地上那一格的框與畫面寬高也照版面座標量，手機轉橫（例如接手柄）時貼著那一格，不再擺到別處。
- **`keepPct()`**：只把正負號與數字之間的空格包進不斷行的那一段，「drops 25%」前面的空格留在外面，照樣斷得了行。
- **冒煙測試**：v0.9.173 的紙籤那一項先把 `slipAt` 設成左下（上一回擠過去的記憶），查紙籤收光以後下一張照舊右肩往上；放磚那一項先清掉站在目標格的生靈（v0.10.91 上線時偶發過一次「有生靈的格放不下磚」）；拿掉兩項「手機轉橫照舊」，改成：轉橫的紙籤也進 `#marks`、「25%」只包數字與百分號、手機引路有虛線連到「放」鈕；另開真的手機（390×844 轉橫、844×390 橫拿，與 iPhone SE 那麼小的 375×667、667×375）各查五項——說話框貼著鹿、尾巴指著牠、不蓋牠與你、字 14；紙籤名籤題字都在畫面裡、不蓋你、名籤不蓋鹿、題字不蓋那一格也不壓紙籤名籤、有朱色虛線圈；碑的讀物框不蓋碑與你（點那一點點到的不是框）、標題 18，警告卡在命條旁有線；製作欄的小窗緊貼在連結底下（或上面，十二點內）；字塊介紹貼在囊裡那一格旁邊（十二點內）、在畫面裡。`GAME_VER` v0.9.174。

## v0.10.92 合第一章 v0.9.174：手機直拿轉橫也長在畫面裡、手機上的框小一號、提示互相讓開、引路在手機與觸控上也連線（2026-12-02 使用者「我們繼續吧」，`docs/DAILY.md`〈二百五十四〉）
- **合進來的**：第一章 v0.9.174 整節（見上一節）。`GAME_VER` v0.10.92。
- **第二章**：`talkSpeaker(title, opt)` 也拿掉手機轉橫的擋（照標題認說話的 `ch2.speakerFor()` 照舊）：紙背上后土、黃獸、噎鳴說話，手機直拿轉橫時一樣貼著牠。紙背的提示（v0.10.91 分好的五十九條）走同一套 `markWhy()`／`tickMarks()`，轉橫也擺進畫面。下地縫的過場（`ch2/descent.js`）與結局（`ch2/ending.js`）本來就照 `XIEYI_ROT.size()` 量，不用改。
- **冒煙測試**：v0.10.41 那一項「手機轉橫照舊置中」改成只查轉橫時照樣認得出后土是說話的（框擺在哪由 v0.9.174 那幾支真手機查）；v0.9.173 的紙籤那一項，第一章 v0.9.174 寫測試時把同一行的 `camY` 與等待一起寫進了註解，這裡補回（第一章另有一個只改測試的提交補回）。
- **`CLAUDE.md`**：「對話框」一條的「手機轉橫……照舊置中」改成手機直拿轉橫也長在畫面裡（照轉過去的畫面座標擺），指的東西不在畫面裡才置中。

## v0.9.175 對話框巡檢：分頁照實際高度、手機上的選項排兩欄、找位置更避開你、鮫人與問引路貼著、問答框的鈕留在畫面裡（2026-12-03 使用者選「全遊戲對話框巡檢」；main 的 `docs/DAILY.md`〈二百五十五〉）
- **巡檢**：兩章的說話、問答、讀物、警告、引路、提示，照中英日 × 電腦（1280×720）、手機直拿轉橫（390×844）、手機橫拿（844×390）、小手機（375×667 轉橫）一個一個叫出來量：擺法（貼著／置中）、蓋不蓋你與說話的、字要不要捲、鈕在不在畫面裡。第一章這一半（十九處，以 v0.9.174 量，共打開二百二十八次）：置中 24 次（鮫人、開局問引路）、蓋住你 81 次、蓋住說話的 12 次、字要捲 48 次、鈕掉出畫面或藏在捲動裡 15 次（大多在手機與英文日文）；這一版改完：置中、蓋你、蓋說話的、鈕不見都是 0，字要捲只剩小手機英文的出海問答與三條命條一起見底的警告兩次（字在框裡自己捲、鈕都在畫面裡）。
- **分頁照實際高度**（`talkFit()`、`talkSplit()`）：原本照字數估（一頁最多兩段、一百七十字，西文四字算一字），手機與英文日文常常一頁要捲才看得完。框打開以後量：一頁要捲就拆成一段一頁，一段還放不下就照句子切（。！？與西文句點後面接空白；標籤裡不切；收尾的引號括號跟著前一句；1.5 不算一句完），一頁裝得下幾句就幾句；最後一頁另照有選項時的高度再量一次；說話的不在畫面裡、退回置中時（框與字都大一號）照置中的大小再量一次。字一個不少（冒煙測試比對）。
- **手機上前面幾頁的字放得多一點**（`style.css`：`#talk.scene:not(.lastpg) #talk-text` 五十四個畫面高的百分點；`talkShow()` 在最後一頁加 `.lastpg`）：前面幾頁底下只有「下一段」，字多放一點、少翻幾頁；最後一頁有選項照舊三十四，選項只有一兩個（`#talk.few`）時四十四。
- **手機上三個以上的選項排兩欄**（`#talk.scene #talk-row.many` 改成兩欄的格子，高 500 以下的橫向螢幕與 `html.rot` 各一份）：原本排一直列，四個選項就把框撐到整個畫面高、蓋住你，題匾八個選項有三個藏在捲動裡。
- **手機上的框窄到擺得進你的一邊**：說話框最寬 380 且不超過半個畫面寬減 40，小籤、問答框、警告最寬 330 且不超過半個畫面寬減 40（你在畫面正中，框擺在一邊就不蓋你；小手機 667×375 是 293）。
- **找位置更避開你**（`placeAt()`）：蓋住說話的照舊一百、蓋住你從十加到四十、提到的地方十、介面每樣三（停著時看得見自己比看得見介面要緊）；指著介面的（警告、魔王命條，`placeAtEl()`）蓋住你從四加到十五，另試你的右邊、右上、右下三個位置（手機上命條與你中間擺不下），朱線穿過你多算一樣介面。
- **鮫人說的話貼著她**（`talkJiao()` 帶 `{ who: e }`）、**問引路是貼著你那一格的小籤**（`src/tut.js` 的 `offer()` 帶 `{ obj: 你那一格 }`）：兩處原本置中（手機上問引路的選項還掉出畫面）。
- **開局第一幀還沒畫就等一下再擺**（`talkShow()`）：開局問引路時畫面還沒畫過（`renderer.view` 空著），原本只好置中；現在先藏著、等兩幀畫好再貼著擺（只等一次）。
- **問答框的字自己捲、鈕留在畫面裡**（手機的 `.overlay.tag > .panel.fogpanel` 改成直的彈性排版，字那一段 `overflow-y: auto`，框最高到畫面高減 24）：小手機的英文出海問答原本兩個鈕掉出畫面。
- **冒煙測試**：霧障那一段補穩——走出霧以後等遊戲真的記下「出來了」（`p.inFog` 歸零、世界在走）再走回去，原本只等一百五十毫秒，畫面忙時還沒記下就又進去、不再問，後面四項跟著錯（v0.9.174 上線時正式庫偶發過一次）；每回走進去以前先清掉十二格內的生靈、`p.knock` 歸零。另開四種畫面（844×390 英文、390×844 日文、375×667 英文、1280×720 英文）各查六項：長的話每一頁都不用捲、字一個不少、不蓋你、手機上四個選項排兩欄（電腦照舊一直列）；說話的不在畫面裡退回置中時照舊不用捲；`talkSplit()` 切句；鮫人貼著她、問引路是你那一格的小籤、選項都在畫面裡；畫面還沒畫就等一下再擺；三條命條的警告不蓋你、出海問答兩個鈕都在畫面裡。`GAME_VER` v0.9.175。

## v0.10.93 合進第一章 v0.9.175（對話框巡檢）＋第二章的說話框也照量的改（2026-12-03 使用者選「全遊戲對話框巡檢」，`docs/DAILY.md`〈二百五十五〉）
- **合進 `ch1` 的 v0.9.175**（見上一節）：分頁照實際高度（`talkFit()`、`talkSplit()`）、手機上前面幾頁的字放得多一點（`.lastpg`、`.few`）、手機上三個以上的選項排兩欄、手機上的框窄到擺得進你的一邊、找位置更避開你（`placeAt()` 蓋你四十、`placeAtEl()` 蓋你十五並試你的右邊）、鮫人與問引路貼著、開局第一幀還沒畫等一下再擺、手機問答框的字自己捲；霧障測試補穩。第二章的說話（后土、黃獸、噎鳴照標題認說話的，`ch2.speakerFor()`）走同一套，跟著一起改好。
- **地縫的「再按一次」那一問貼著地縫**（`ch2/back.js` 的 `askCrack()`，第二問帶 `{ obj: g.facing() }`）：第一問原本就貼著，按「順著地維下去」以後的第二問漏了，置中。
- **巡檢的數字**（二十五處、中英日 × 電腦／手機轉橫／手機橫拿／小手機，共三百次打開；第二章六處：地縫兩問、后土初見與說話、黃獸、叫他的名字）：v0.10.92 置中 36、蓋你 116、蓋說話的 20、字要捲 60、選項不見 15；這一版都是 0，字要捲只剩小手機英文的出海問答與三條命條的警告兩次（字在框裡捲、鈕在畫面裡）。另用程式把每一個 `talk(` 呼叫找出來查有沒有帶說話的：沒帶 `who`／`obj` 的只剩后土、噎鳴、黃獸說的（照標題認）。
- **冒煙測試**：第一章那五項照樣跑；另開手機直拿轉橫（390×844，英文）與橫拿（844×390，日文）真的下到紙背——地縫「再按一次」是貼著地縫的小籤、在畫面裡；后土的說話框貼著他（尾巴指著他）、每一頁都在畫面裡、不蓋他與你、不用捲（〈二百五十四〉留的缺口：原本只測認不認得出說話的，沒有真的到紙背量）。`GAME_VER` v0.10.93。

## v0.9.176 地縫做長：天柱下那道縫從三格撕成七格（2026-12-03 使用者看過三、五、七格的樣稿定「七格好」；main 的 `docs/DAILY.md`〈二百五十六〉）
- **七格**（`src/glyphs.js` 的 `G.RIFT`＝{3: 舊縫的三格, 7: 新的七格}、`G.RIFT_N`＝7；`game.js` 的 `CRACK(x, y, n)` 照這張表）：第一格照舊在斷樁正下方，往東南斜著撕過去（[0,0] [1,0] [2,1] [3,1] [4,1] [5,1] [6,2]）；碑照舊在斷樁西南兩格；地維那一截照舊垂在斷樁那一頭（洞口還是第一格加 [1.5, 0.9]），縫往東南多出四格。寬度不變，最寬約半格。
- **畫法**（`render.js` 的 `tearGeo(n)`／`TEARS`／`tearOf(n)`，`drawTear(px, py, T, side, t, n, mirror)`）：三格的形一點不改（逐點比對過）；七格照同一個斜度拉長，一道 S、中段兩處張得開些，岔縫七條（兩條另分小岔）、長一些；縫裡的墨與星點照縫長鋪開；「罅」寫在東南頭外面（`glyph`）。每一格照畫出來的中線算（`cells`，要跟 `G.RIFT` 一樣，冒煙測試查）。`mirror`（左右對調）留給第二章紙背那一面。
- **地維的動畫**（`src/wei.js`）：撕開時的橢圓從洞口往縫的中段長過去（`reveal`），紙屑沿著縫飛，最後的「罅」照格數寫。
- **新撕的是七格，擺不下才三格**（`tearCrack()`）：斷樁旁蓋滿了東西、六格內擺不下七格，才退回三格；格數記在存檔的 `p.crackN`（`crackN()`）。新局擺斷樁時，七格也要擺得下（`placeStump()`）；九座島（種子 1–8、11）的新局都擺在斷樁正下方。
- **舊存檔的三格縫只往空地延長**（`growCrack()`、`RIFT_BARE`）：讀進這一版時，多出來那四格都還是原本的地（沒動過，或採挖過只剩土、礫、沙、灰、雪、草、花、石），才延長成七格；有磚、田、莊稼、路、碑、燐、擺的東西、水，就維持三格、不壓掉。只決定一次（記在 `p.crackN`）；有人或生靈正站在那幾格上，就下回讀檔再看。
- **冒煙測試**：原本「斜斜三格」那一項改查七格；另加七項：三格與七格的形、新撕七格、舊縫延長、磚與田擋得住而挖剩的土擋不住、生靈站著就下回再看、存檔帶格數、七格擺不下退回三格、畫面照七格畫並把「罅」寫在東南頭外。另用存檔重新整理頁面走一次讀檔：四格是空地的長成七格，其中一格有磚的維持三格、磚還在。`GAME_VER` v0.9.176。

## v0.10.94 合進第一章 v0.9.176（地縫七格）＋紙背那一面照真的鏡像（2026-12-03 使用者看過樣稿定「七格好」；`docs/DAILY.md`〈二百五十六〉）
- **合進 `ch1` 的 v0.9.176**（見上一節）：七格的縫、`G.RIFT`／`G.RIFT_N`、`CRACK(x, y, n)`、`crackN()`、`growCrack()`、`tearGeo(n)`／`tearOf(n)`、地維動畫照格數。`tearCrack()`、`growCrack()` 照舊只撕地上那張（`this.front`、`this.frontEnts`，v0.10.87）。
- **紙背那一面照真的鏡像**（`ch2/back.js` 的 `backRift(c, n)`）：紙背整張左右對調（〈一百九十〉），縫的形以前卻沒有對調；七格改成真的鏡像，斷樁那一頭在東、往西南撕。三格的舊縫照舊不對調。`crackBack()` 只當紙背的參考點，落腳的洞、黑水、圈、出生處、天柱碎塊都照它生，不跟縫的長短走，紙背的地形一格不變（`ch2-reach` 照舊十二個種子都通）。`BackWorld` 的縫格子記在 `riftSet`（`setRift(n)`：換格數時已經生好的那幾塊重生、別處擺的「罅」清掉）；`C.cells('back')`、`onCrack()` 照它。
- **畫法**（`render.js`）：`C.riftDraw(side)` 給洞口、幾格、要不要左右對調、拿哪一格看縫還在不在。紙背那一面的洞口跟以前同一處；七格照鏡像畫，「罅」寫在西頭外；縫裡漏的光沿著縫三團、半徑 2.5（三格照舊一團 2.8；照到的範圍約 25 格變約 43 格，離縫照舊兩格半上下）。
- **黃獸蹲在縫的兩頭**（`yellowCells()`）：七格的縫照兩頭，西頭外兩格、東頭外兩格，各往南一格；落在石壁、骨裡就挪到近旁的空地。`[0]` 是西頭那隻、`[1]` 是東頭帶路那隻（跟以前一樣）。`ch2/guide.js` 地縫旁那隻黃獸改照 `yellowCells()[0]`（原本寫死在第一格往西兩格）。
- **天窗照縫正中**（`skyCenter()`）：七竅照縫正中那一格往北排；三格是第二格（照舊），七格是第四格。已經定了位置的存檔不動。
- **舊存檔延長時紙背跟著換**（`riftGrow()`、`riftGrew()`，`game.js` 的 `growCrack()` 問）：紙背已經生好的話，紙背新撕開的格上有你擺的東西，兩面都維持三格（never）；你或生靈正站在上面就下回再看（wait）；延長了就照七格的鏡像重生紙背那幾格。
- **第二章撕不開時的退路也是七格**（`placeCrack()`，照碑找、四周要站得住的範圍跟著放寬）。
- **冒煙測試**：第一章那八項照樣跑；地縫開在天柱下那項改查七格；v0.10.85「兩章同一道地縫」那項的舊存檔改成已定三格（`p.crackN` 3）、清理照七格。另加七項：紙背是七格的真鏡像、參考點不動；紙背照鏡像畫、洞口同一處、三團光；黃獸在兩頭外面的空地上；舊存檔延長時紙背跟著翻成鏡像；紙背新撕開的格上有你擺的燈就兩面都不長、有蠹站著下回再看；下到紙背時畫面照鏡像畫七格、三團漏光；天窗照縫正中（第四格）。原本照三格寫死位置的三項改照縫的格子查：存讀紙背那一項查畫面用來判斷縫在不在的那一格（參考點那一格在七格鏡像裡不在縫上；前面幾項測試會把人擺到縫上另一格、寫成空地），天窗那一項照縫正中那一格，領頭黃獸的標記改成離縫上任一格四格內。`GAME_VER` v0.10.94。

## v0.9.177 補上巡檢的缺口：小手機的英文出海問答與命條警告不用捲；三項偶發的冒煙測試補穩（2026-12-03 使用者「請繼續」：做〈二百五十五〉留下的缺口；main 的 `docs/DAILY.md`〈二百五十七〉）

- **出海問答的英文縮短**（`askSea()`）：意思不變（卅一重、帶神兵再下海；卅一重鑄得出九閽鳴雷與燭龍焚溟、蜃只怕後者；蜃的命、撞船二十五、吐海霧；船毀了六十息游上岸；船頭的首骨鎮到幾日後），句子收短：首骨那一句改成「Warded by … for up to N more days.」／「No skull on this … ’s prow.」，最後一句「Put to sea anyway?」。iPhone SE 那麼小的手機（375×667 直拿轉橫）原本字那一段多出四十九點、要捲兩三行，改完不用捲；最長的那一種（方舟、船頭兩個首骨）也不用捲。中文、日文沒有動（本來就不用捲）。
- **命條警告的英文縮短**（`showWarn()` 的 `ADVICE`，`index.html` 警告框底下那行的 `data-en`）：小手機上字那一段約有十行半的地方，英文三條一起見底時原本要十一行半到十二行。改完每一條的行數：命四行、飽兩行、暖三行、力兩行、愜意三行，任三條一起都放得下（量過五種組合）。寫法照力那一條本來的「Exhaustion costs life.」收成「Starving costs life.」「Freezing costs life.」；命那一條「…all reach 75%.」（七成五以上才回，意思不變）；暖那一條的火把、灶火併成「a fire or lamp」。底下那行的英文也收短一點。中文、日文沒有動（三條一起本來就不用捲）。
- **還是會捲的**：四、五條同時見底（昏倒醒來、讀進一個樣樣都低的存檔才會一起跳），小手機上英文、日文還要捲一兩行，中文五條差半行；鈕照舊在框裡、不蓋你。要不捲就得讓框蓋到你或拆成兩頁，先不動。
- **冒煙測試補穩三項**（使用者「請繼續」那一項裡的「補穩手柄測試」，加上 v0.9.176 上線時偶發錯的白虎那一項）：
  - 手柄的單按（`tapS`、`tapL` 五處）原本按一百六十毫秒、放一百四十毫秒就算數；遊戲每一幀才讀一次手柄，電腦忙時一幀拖過一百多毫秒，按下放開都落在兩幀之間，遊戲就沒看見（v0.10.93 上線時「選裝備時十字鍵與左搖桿換囊格」「介紹泡泡跟著框」兩項就這樣偶發錯過）。新加 `gate(ms)`：照樣等那麼多毫秒，另外至少等兩次重畫才往下走；按的時間在平常的電腦上不變，忙的時候拉長一點，仍遠短於 L1／R1 算長按的四百毫秒。選裝備那一段左搖桿推一下也照這樣等。
  - 白虎兩格內按 E 求教那一項，原本按了「領取」只等八十毫秒就讀魂環的提示字；魂環要等下一幀才換字，改成等到換字為止（最多一息半）。錯的時候另印問答開了沒、學到沒、虎符還在不在、提示有沒有跳、十字星有沒有亮，下次再錯分得出是哪一段。
- **新測試**：v0.9.175 那一段手機量版面的測試多量字那一段捲不捲，另加一項：出海問答（也量方舟、船頭兩個首骨那一種）與三條命條一起見底的警告，英文在手機橫拿、小手機、電腦上，日文在手機直拿上，都不用捲。
- **測試**：冒煙測試 2104 項全過、零報錯（多的一項是上面新加的）；試玩 `smoke-demo.mjs` 打出來的檔 35 項、`--raw` 30 項全過；桌面冒煙 27 項全過。

## v0.10.95 合進第一章 v0.9.177＋第二章那幾處真的打到那一刻量；渾敦那一段回到地縫的那一問改成地縫的小籤（2026-12-03 使用者「請繼續」；`docs/DAILY.md`〈二百五十七〉）

- **合進 `ch1` 的 v0.9.177**（見上一節）：英文出海問答與命條警告收短、手柄單按與白虎求教的測試補穩、新加的「不用捲」那一項。
- **第二章那幾處量了**（〈二百五十五〉的缺口）：照冒煙測試 v0.10.60 的擺法把條件湊齊再叫，十六處，加上重量上一回的六處（地縫兩問、后土初見、后土說話、黃獸、叫出他的名字；上一回是在「登上第 1 塊陸地」的取名框蓋著、遊戲停著時量的，這一回先取好名字），二十二處 × 中英日 × 四種畫面（電腦、手機直拿轉橫、手機橫拿、小手機），共二百六十四次。十六處是教繫維（西北、東北）、繫上以後（西北、東北）、噎鳴（頭一回兩段、往後那一回）、四凶前送你到塊尖、立冬之戰鬆手時說話的五種（沒鬆手、名字是他自己說的、拼齊斷碑叫「句龍」、長明株或交情不夠、說得動）、說動以後網收了、囟裡跟后土說話、回到地縫。
- **渾敦那一段回到地縫**（`ch2/hundun.js` 的 `askCrack()`）：原本借后土的口說（`talk()`），可是他在囟邊握著繩、不在地縫旁，框找不到說話的，只好置中、蓋住你（十二次都是）。改成地縫的小籤：貼著你面向的那一格（`{ obj: g.facing() }`），標題「幽都 · 地縫」，寫「總繩從縫邊一直繃到囟，后土在那頭握著。渾敦還在囟裡。」，鑿開了幾竅照舊接在後頭；選項照舊（順著總繩過去／先不）。在囟裡跟后土說話照舊是他說、貼著他（`talk()`）。`docs/STORY.md` 渾敦那一段補一行。
- **改完再量**：二百六十四次全都貼著說話的或那一格，沒有置中、沒有蓋到你或說話的、選項都在畫面裡、沒有一頁要捲。
- **冒煙測試**：v0.10.60 渾敦那一項，多查回到地縫面向地縫時那一問是地縫的小籤（標題、字、貼著那一格，不是借后土的口）。測試先把鏡頭挪到地縫再問：測試是瞬移過去的，鏡頭還停在囟裡，地縫不在畫面上，框照規矩置中（第一輪就是這樣錯了這一項；玩的時候順著總繩回去，鏡頭跟著走）。
- **測試**：冒煙測試 2305 項全過、零報錯（第二輪；第一輪錯的就是上面那一項的鏡頭）；沒有第二章的那一半 10 項、試玩 35 項、`--raw` 30 項全過；桌面冒煙 28 項全過。

## v0.9.178 畫面矮於 375 點時，命條警告與出海問答的字小一號（2026-12-03 使用者選乙；main 的 `docs/DAILY.md`〈二百五十八〉）

- **起因**：v0.9.177 上線時另量了比 667×375 更小的手機（正式庫 CHANGELOG「v0.10.95 上線正式服」那一節）。360×640：英文三條命條一起見底，有三種組合要捲，最多 25 點（約一行），出海問答 22／43 點。360×740：一種組合多 3 點。320×568：英文、日文十種組合都要捲，最多 108 點，出海問答 83–163 點。提了三條路：甲不處理、乙畫面矮時字小一號且行距收一點、丙畫面矮時拆兩頁。使用者選乙：「我也覺得乙好」。
- **改法**（`style.css`）：畫面高度不到 375 點時，只改貼著東西的小籤（`.tag`）：
  - 命條警告（`#warn`）：字 14→13 點，行距 1.55→1.45。
  - 出海問答（`#seaask`）：字 14→13 點，行距 1.5→1.4。
  - 畫面高度照轉過的算：沒轉的看 `max-height`；直拿轉橫（`html.rot`）看 `max-width`，因為媒體查詢照直著的螢幕量。
  - 門檻寫 `374.98px`，不用 `height < 375px` 的範圍語法：第一代 iPhone SE 最多升到 iOS 15，不認這種寫法。
- **改完量**（中英日 × 375×667、360×740、360×640、320×568；任三條的十種組合、四條、五條、出海問答的孤帆與方舟兩個首骨）：
  - 360 高（640×360、740×360）：中英日三條任一組合、出海問答都不用捲。四條英日最多 12 點（原本 25–68 點）；五條英日 31–50 點（原本 68–111 點）；中文四條、五條都不用捲。
  - 320×568：英日三條還有七種組合要捲，最多 52 點（原本十種都要捲，最多 108 點）。出海問答英文 66／84 點（原本 121／163），日文 10／46 點（原本 83／104）。中文三條與出海問答都不用捲了（原本一種組合 21 點、方舟 20 點）。
  - 375×667 以上照舊 14 點，數字不變。
  - 每一種的框都在畫面裡、不蓋你，鈕都按得到。
- **新測試**（冒煙測試三項）：
  - 360×640 直拿轉橫、640×360 橫拿、320×568 的警告與出海問答是 13 點，375×667 仍是 14 點。
  - 360 高時，英文（直拿、橫拿）與日文（直拿）的任三條十種組合與出海問答兩種都不用捲；框在畫面裡、不蓋你，鈕按得到。
  - 320×568 的字照舊在框裡捲，但框和鈕都在畫面裡。
- **測試**：冒煙測試 2107 項全過、零報錯，一輪就過（多的三項是上面新加的）；試玩 `smoke-demo.mjs` 打出來的檔 35 項、`--raw` 30 項全過；桌面冒煙 27 項全過。

## v0.10.96 合進第一章 v0.9.178：畫面矮於 375 點時，命條警告與出海問答的字小一號（2026-12-03 使用者選乙；`docs/DAILY.md`〈二百五十八〉）

- **合進 `ch1` 的 v0.9.178**（見上一節）：
  - `style.css` 加兩組規則：沒轉的看 `max-height: 374.98px`，直拿轉橫看 `max-width: 374.98px`。命條警告 13 點、行距 1.45；出海問答 13 點、行距 1.4。
  - 冒煙測試三項：字級、360 高不用捲、320×568 框與鈕在畫面裡。
  - 合併時 `src/game.js` 的版號留 main 的（改成 v0.10.96）；冒煙測試兩段都留，main 的 v0.10.93 紙背說話手機實測在前，v0.9.178 接在後。
- **第二章**：紙背的命條警告也是同一個框（`showWarn()`），照一樣的規則縮。出海問答紙背沒有。
- **文件**：`docs/DAILY.md`〈二百五十八〉（起因、三條路、為什麼是 375 與 13 點、改完量、缺口）；`CLAUDE.md` 的 DAILY 範圍到〈二百五十八〉。
- **測試**：冒煙測試 2308 項全過、零報錯，一輪就過（多的三項是 v0.9.178 新加的）；沒有第二章的那一半 10 項、試玩 35 項、`--raw` 30 項全過；桌面冒煙 28 項全過。試玩預覽也換成這一版（試玩裡看得到命條警告）。

## v0.9.179 小框裝不下就分頁（字不再縮小）；手柄 A 下一頁、L1／R1 翻頁，翻到最後一頁 0.3 秒內確定不算數（2026-12-03 使用者定；main 的 `docs/DAILY.md`〈二百五十九〉）

- **使用者**：「所有語言 字都不要太小 13點左右 裝不下自動換頁 就是這個換頁在手柄模式上怎麼實現而不影響其他按鍵功能？」我提了做法：A 下一頁、L1／R1 翻頁、B 照舊、防連按 0.3 秒、範圍含碑文。使用者：「好的」。
- **分頁**（`src/game.js` 的 `ASK_PG`、`askPage()`／`askShow()`／`askLayout()`／`askFill()`／`askHint()`／`askCut()`／`askDone()`）：
  - 套用的框：命條警告、出海問答、霧障、拆下、讀物（碑文、地標、天柱下的碑）。
  - 框打開、擺好以後，量字那一段與整個框捲不捲；放得下照舊一頁。
  - 放不下就照 `<br>` 拆成一塊一塊（警告一條命條一塊）。一塊還放不下照句子切，一句還放不下照逗號、再照空格切，照實際的版面一頁一頁排。
  - 前面幾頁底下只有「1／n · 下一頁 ▸」（`.askpager`，帶 `data-padfirst`，手柄的選取框停在它上面）與翻頁的按鍵說明（`.askpg-hint`）。原本的按鈕與按鍵說明在最後一頁。
  - 字級照 v0.9.178（不低於 13 點），不再往下縮。視窗大小變了（轉向、縮放），照新的大小重排（`sceneHooks()`）。
- **讀物**：
  - 前面幾頁多一列「下一頁」，字那一塊就矮一列（`askBoxMax`），每一頁的框一樣高。
  - 手機上的讀物框照說話框的規矩，窄到擺得進你的一邊（`min(330px, 50vw − 40px)`）。原本 360 點寬，長的碑文撐滿時在 320×568、375×667 上會蓋到你。
  - 在讀物上點一下是翻下一頁，最後一頁才合上；點「下一頁 ▸」不會合上。
- **鍵盤**：還沒到最後一頁時，Enter、E、空白鍵、→、↓ 翻下一頁（出海、霧障、拆下的 Y 也只翻頁），← ↑ 回上一頁。Esc、N 照舊：警告關、出海回頭、霧障不用、拆下不拆、讀物合上。
- **手柄**（`src/pad.js` 的 `panel()`）：
  - A 按選取框停的那顆；前面幾頁停在「下一頁 ▸」。
  - L1／R1 上一頁、下一頁（`game.pageStep()`）；沒有分頁的面板照舊換頁籤。
  - B 照舊。
  - 說話框也接上 L1／R1（原本用手柄回不了上一頁）。
  - 翻頁的說明照「最後用的是手柄」寫手柄的鍵（`PAD.label()`）。
- **防連按**（`PAGE_GUARD` = 300 毫秒、`pageGuard()`、`pgLastAt`）：翻到最後一頁那一刻起 0.3 息內，下面這些都不算數：Enter、E、空白鍵、Y、數字鍵，以及滑鼠、觸控、手柄 A 點的鈕。Esc、N、手柄 B 不擋。說話框一起加（原本一路連按會選到第一個選項）。
- **改完量**（遊戲裡實際的碑文五塊、地標八處；測試用的長碑文另算）：
  - 電腦上全部一頁，不變。
  - iPhone 13（844×390）：中文碑文都是一頁，英文最多四頁。
  - 375×667：中文最多兩頁，英文最多五頁。
  - 320×568：中文最多五頁，英文最多八頁。
  - 命條警告五條同時見底：667×375 日文兩頁，320×568 英文兩頁、日文三頁。出海問答（方舟、兩個首骨）：320×568 英文兩頁。
  - 每一頁都不捲、字一個不少，框在畫面裡、不蓋你。
- **冒煙測試**：
  - v0.9.178 第三項原本查 320×568「照舊在框裡捲」，改成只查框在畫面裡、不蓋你。
  - 新加六項：320×568 中英與 667×375 日文的分頁（每頁不捲、字不少、13 點以上、不蓋你、前面幾頁只有「下一頁」）與電腦上五條一頁；鍵盤翻頁與防連按；讀物點一下翻頁、「下一頁」不合上；手柄 R1／L1、A、B 與防連按；說話框的 R1／L1 與防連按。
- **測試**：冒煙測試 2113 項全過、零報錯，一輪就過（多的六項是上面新加的）；試玩 `smoke-demo.mjs` 打出來的檔 35 項、`--raw` 30 項全過；桌面冒煙 27 項全過。

## v0.10.97 合進第一章 v0.9.179：小框裝不下就分頁，手柄 A 下一頁、L1／R1 翻頁，翻到最後一頁 0.3 秒內確定不算數（2026-12-03 使用者定；`docs/DAILY.md`〈二百五十九〉）

- **合進 `ch1` 的 v0.9.179**（見上一節）：
  - 命條警告、出海問答、霧障、拆下、讀物裝不下就照實際高度分頁，字不再縮小（`ASK_PG`、`askPage()`／`askShow()`）。
  - 手柄 A 下一頁、L1／R1 翻頁（`pageStep()`，說話框也接上），B 照舊。
  - 翻到最後一頁 0.3 秒內確定不算數（`PAGE_GUARD`），說話框也加。
  - 手機上的讀物框窄到擺得進你的一邊；冒煙測試六項。
- **第二章**：
  - 紙背的命條警告也是同一個框，一樣分頁。
  - 紙背用讀物框的只有斷碑兩截（`readHalf()`／`readHalfA()`，一段一段用 `<br>` 分開傳進來），也照讀物分頁。
  - 后土、噎鳴這些說話照舊是說話框（`talkFit()` 本來就分頁），這次多了 L1／R1 與防連按。
- **文件**：
  - `docs/DAILY.md`〈二百五十九〉：為什麼碰不到其他鍵、提案、多發現的兩件事、為什麼 0.3 秒、改完量、缺口。
  - `CLAUDE.md` 的「對話框」一條補上「裝不下就分頁」；DAILY 範圍到〈二百五十九〉。
- **測試**：冒煙測試 2314 項全過、零報錯，一輪就過（多的六項是 v0.9.179 新加的）；沒有第二章的那一半 10 項、試玩 35 項、`--raw` 30 項全過；桌面冒煙 28 項全過。試玩預覽也換成這一版（試玩裡有命條警告、碑文與地標）。

## v0.9.180 框底下的按鍵說明也放大到 13 點（2026-12-03 使用者定：「一起放大到13點」；main 的 `docs/DAILY.md`〈二百六十〉）

- **起因**：v0.9.179 回報時問了一件事：框底下那行按鍵說明（「Enter 下一頁 · Esc 關」這類），手機上是 10 點，要不要一起放大到 13 點左右。使用者：「一起放大到13點」。
- **改法**（`style.css`）：
  - 說話框與小籤（`#talk.scene .dim.small`、`.overlay.tag .dim.small`）的按鍵說明：手機上 10 → 13 點；電腦上原本 12 點，也一起改 13 點。手機上照「媒體查詢」與「直拿轉橫」兩組各改一次。
  - 同一個框裡另外兩處比 13 點小的字，照「字都不要太小」一起拉到 13 點：手機上說話框的頁數（`#talk-page`）12 → 13 點，小籤的標題（`#talk.scene.obj #talk-title`、`.overlay.tag > .panel > h2`）12 → 13 點。
  - 放不下的照 v0.9.179 分頁，不捲。
- **改完量**（命條警告與出海問答；碑文、地標另算）：
  - 360 高（640×360、740×360）的三條命條任一組合照舊一頁，出海問答照舊一頁。
  - 320×568 英文的三條命條任一組合變成兩頁（原本有的一頁），五條三頁。
  - 375×667 日文：十種組合裡有一種變兩頁。
  - 電腦上照舊一頁。
- **冒煙測試**：v0.9.179 那一段多一項：320×568（英、日）、667×375（日）、電腦（英）上，警告的標題、按鍵說明、翻頁說明、頁數，出海問答的說明，說話框的說明、翻頁說明、頁數、標題，小籤的標題，都在 13 點以上。
- **測試**：冒煙測試 2114 項全過、零報錯，一輪就過（多的一項是上面新加的）；試玩 `smoke-demo.mjs` 打出來的檔 35 項、`--raw` 30 項全過；桌面冒煙 27 項全過。

## v0.10.98 合進第一章 v0.9.180：框底下的按鍵說明也放大到 13 點（2026-12-03 使用者定；`docs/DAILY.md`〈二百六十〉）

- **合進 `ch1` 的 v0.9.180**（見上一節）：
  - 說話框與小籤的按鍵說明：手機 10、電腦 12 → 13 點。
  - 說話框的頁數、小籤的標題：手機 12 → 13 點。
  - 冒煙測試一項。
- **第二章**：紙背的說話、警告、讀物用的是同一套框，一起變。
- **文件**：
  - `docs/DAILY.md`〈二百六十〉。
  - `CLAUDE.md` 的「對話框」一條：原本只寫框裡的字，改成「框裡的字、底下的按鍵說明、頁數與標題」都不低於 13 點；DAILY 範圍到〈二百六十〉。
- **測試**：冒煙測試 2315 項全過、零報錯，一輪就過（多的一項是 v0.9.180 新加的）；沒有第二章的那一半 10 項、試玩 35 項、`--raw` 30 項全過；桌面冒煙 28 項全過。試玩預覽也換成這一版。
## v0.10.99 合進第一章 v0.9.181：全介面字級不小於 13 點，觸控的 HUD 也放大字（2026-12-03 使用者定：「全部盤點，照同一條規矩改」「手機版字可能需要大一點點」；`docs/DAILY.md`〈二百六十一〉）

- 第一章那一版的改動照搬（見下一節 v0.9.181）。合併時 `src/render.js` 兩處衝突：紙背的大地圖照舊不寫島名（`ub`），島名下限改 13；東南西北照舊左右對調（`g.under()`），另照畫面大小放大（`compass(m, x, y, flip, K13)`）。
- 連同第一章同一天的補（v0.9.181 那一節最後）：身旁的紙籤在手機上擠不下時多試你的正上方、正下方，介面照蓋住的面積算，出了畫面整疊挪回來，紙籤那一層浮在命條與底下那排之上。紙背上同一套擺法（守紙那一條、命條、底下那排都算在介面裡）。
- 連同第一章 v0.9.181 上線之後補穩的三項冒煙測試（只改測試、不改版號，見 v0.9.181 那一節最後）：求教青龍以後讀魂環、命條四成時外框兩秒一閃、指著囊格十息出字塊介紹。
- 第二章自己的字：守紙那一條（`#flipbar`，`ch2/back.js` 的 `flipBar()`）觸控上手機 11 → 13 點、平板 6.5 → 13 點（平板的「下一步」不再縮一半，條往下讓到下一步底下 28 點）；結局字幕的說話人與出處（`ch2/ending.js` 的 `.who`／`.src`，原本 0.66em／0.6em，最小約 10–11 點）→ `max(13px, …)`。紙背面板沿用第一章的樣式，量過沒有另外的小字。
- `GAME_VER` v0.10.99。

## v0.9.181 全介面字級盤點：電腦版、所有面板與框、起始頁、地圖、觸控的 HUD 的字都不小於 13 點（2026-12-03 使用者定：「全部盤點，照同一條規矩改」「手機版字可能需要大一點點」；合進 `main` 是 v0.10.99；main 的 `docs/DAILY.md`〈二百六十一〉）

- **怎麼盤點**：用 Playwright 開五種畫面（電腦 1280×720、手機橫拿 844×390、手機直拿 390×844 轉橫、小手機 375×667 轉橫、觸控平板 1180×820），中英日各一輪，叫出起始頁與它的五個面板、HUD、四種提示、說話、警告、出海、碑文、暫停、生存之道、改鍵、調整介面、製作、大地圖、見聞錄（魔物誌、成就）、農書、下一步、櫃、灶、扔、引路、船艙、落水、撫琴、取名、問魔王、成就卡、觀星，量每一段字「實際畫在畫面上」多大（樣式字級 × 上層的 zoom 與 transform；往字裡塞一個 100 點寬的量尺量，轉橫時照 `XIEYI_ROT.rect()`）。改之前 124 種元素小於 13 點；畫布上的字另外照程式碼查（`ctx.font`）。
- **改了的（不碰使用者定過要縮小的觸控 HUD）**：
  - `style.css` 約九十條：全域 `kbd` 12 → 13、沒寫字級的 `small`／`sup` 改成 `max(13px, .83em)`；底下的按鍵列（`#keys`，中英日，日文 1180 寬以下原本 10.5）、格子的編號與數量（`.slot .num`／`.cost`、囊 10、衣甲 11、三字以上的名 11）、五條的上限（`.vmax`）、經珠的問號、船艙、落水紅框、取名框、製作欄（分類的數量、編號、更好的衣甲、材料「有幾個」、來源小籤改成不上標）、存檔格的測試／備份／正在玩小標、魔物誌卡片四處小字、問魔王的存檔鈕、灶、荷包、見聞錄、大地圖的鍵、匯出框、吐槽鈕、成就卡與成就清單、撫琴、觀星的按鍵說明、地維動畫的出處與跳過鍵、名籤的「初見」、下一步鈕的 I 與卡片小標、手柄設定、調整介面（框名 10 → 13、上面那排）、改鍵（手機那組 11、12 → 13）、引路框（手機 11–11.5 → 13，平板原本整框縮一半剩七點多 → 改成手機那種收小的排法、13 點、照舊貼在下面）、觸控鈕上的英文字（電腦開觸控時；手機、平板那組照舊）。
  - 起始頁：矮畫面（640 以下）那組 10–12 → 13，生存之道的書背與龍虎榜的印章跟著加大；手機上整個面板原本 `zoom: .8`（v0.9.131 自己定的，不是使用者定的數），拿掉，只把標題那塊（大字與畫）收到七成，橫拿的手機「落筆」照舊在第一屏（844×390 落筆底在 329、面板 334）；手機上起始頁本來就要捲，照舊捲。
  - 英文的具欄、囊欄名 12 → 13、左右各收兩點，1024 寬的囊照舊一列十六格。
  - 畫布：大地圖的畫布 608 點、畫面上常只有四、五百點，圖上的字照畫在畫面上的大小算（`MIN13`、`K13`，`F()` 的下限、小囊的印、比例尺、東南西北 `compass(m, x, y, flip, k)` 都照它）；地標朱印小到寫不下 13 點的名就只蓋印不寫名（原本寫了也看不清）；小地圖的地標字 11 → 13（照扣掉框的 146 點算）；鯤鵬那一幕的註 11–12 → 13、外文那一行框寬 360 → 400；觀星次要的星官名 11 → 13；屋子門上的匾照標準視角（一格 40 點）13 點、匾照字寬放長（`T * 0.33`，原本 0.26）。
- **觸控的 HUD**（盤點時本來要問：手機 v0.9.131–v0.9.143 使用者兩次要縮小、平板 v0.9.157 要「至少縮小 50%」，字跟著縮到 6–12 點，跟「字不小於 13 點」打架；問之前使用者先說了「手機版字可能需要大一點點」，照它做）：
  - 只動字、不動框：`style.css` 最後一段，手機（矮畫面、直拿轉橫）與觸控平板各一份，照各塊的 zoom 把字除回去，畫在畫面上 13 點——狀態列、膽氣、右上四顆鈕（邊距收窄，鈕幾乎不變大）、「下一步」（平板不再整顆縮一半，鍵盤的 I 收起）、面前那一行、小紙籤、名籤與題字、命條的字、山海衣開關、成就卡、落水紅框、船艙、具欄與囊的欄名、五條的名與數。
  - 五條：條收矮（180 → 130）、條與條隔開（24 → 36，英文 52），上限照舊寫在名字旁「力(115)」（中日）、英文另起一行；衣甲那一列照原位（字收在條底下與衣甲之間）。
  - 右上四顆鈕：字 13 點、行高 1.15、上下邊距 0，跟原本一樣高（最矮的 SE 上不碰到觸控鈕）；最矮的手機（320 高）右上那一欄排緊兩點。
  - 狀態列：手機上不蓋左上的紅印（最寬畫面寬減 90）；英文一行放不下，座標與難度那一段在手機上收起（暫停面板看得到）；320 高的手機一行為限、放不下的尾巴用「…」。
  - 引路框：手機上五條變寬了，框改成靠左貼著五條右邊（`left: 185px`，寬到魂環前為止，最寬 560）；行高、鈕、按鍵小框收緊，標題一行加兩行內文還在人的上方（750×342 英文底在 136、人在 135 以下）。320 高的 SE 英文三行以上時仍會擋到人一點，引路是一開局的事，先這樣。
  - 320 高的手機上魔王、小魔王命條那一行一行為限，放不下的尾巴用「…」（命的數字在最前面），條不會變高壓到人。
  - 已知例外：320 高的 SE 上滿囊（八個荷包，底下四排）又同時有魔王與小魔王時，兩條 13 點的命條疊在上方，人頭上那一點空放不下，小魔王那條會壓到人一點；冒煙測試 v0.9.143 那項只對這一種情形容「壓到人」，其餘照舊。
  - 平板的「下一步」：觸控那條「至少 34 高」在平板收掉，不比桌面高（外面那一圈照舊按得到）。
  - 放不下 13 點的（格子與觸控鈕是使用者要縮的）：格子裡的數量 6 → 9 點、兩字的名 9 → 11 點、三字以上的名 6 → 7.5 點；觸控鈕上的外文字（英文、日文多字）手機 9 → 11、平板 6–7 → 8–9；小地圖、紅印照舊。鍵盤的格號（1–9）在觸控上收起；衣甲格裡那一小行數值收起（衣甲下的數值本來就收起）。
  - 身旁的長紙籤在手機上寬一點（最寬半個畫面），少佔幾行。
- **沒改、照「遊戲畫面本身」算的**：地上的字與標記（怒、陷、飄字）照格子大小畫，標準視角都在 15 點以上；手機上視角抬高（v0.9.132 使用者定）整個世界跟著縮，不另外撐大。題字畫（寫意）的字照畫的大小、鵲橋與成就圖是畫，不算介面字。
- **連帶**：英文 1280 寬帶神兵時、日文英文 1180 寬以下，底下的按鍵列折成兩行（13 點一行放不下），整排往上讓；冒煙測試 v0.9.148 那項「1024×600 日文按鍵列一行」改成「兩行以內」。
- **冒煙測試**：多一段 v0.9.181 三項：電腦 1280×720 中英日與 1024×600 英文，起始頁與五個面板、HUD、提示、暫停、製作、地圖、見聞錄兩頁、下一步、引路、船艙、落水、取名、成就卡、扔、改鍵、調整介面看得到的字都在 13 點以上；手機 844×390、375×667（日）上起始頁與所有面板、框（引路在內）13 點以上（觸控 HUD 不量，等使用者定）；大地圖、小地圖畫布上的字照畫面大小 13 點以上。冒煙測試 v0.9.157 那一項改成：印、魂環、格子、搖桿、四顆鈕照舊一半以下；狀態列、下一步、右上的鈕、提示、面前那一行不比桌面大、字 13 點。另加一項：觸控的 HUD（844×390 中、直拿轉橫英、1180×820 日、950×590 英）上要讀的字都在 13 點以上（只除格子裡的數量與多字的名、觸控鈕上的外文字、小地圖、紅印）。大地圖面板列出八處巢穴的鈕收窄，八處照舊排一行、不捲（v0.9.9 那項）。`GAME_VER` v0.9.181。
- **補（同一天、同一版號）：身旁的紙籤在小畫面上的擺法**。觸控的字放大以後，手機橫拿（844×390）開局的提示、「拾得」幾張疊起來，原本的四處（你的右上、左上、右下、左下）都碰到介面，就挑了壓在搖桿或「造」鈕底下那一處；英文三張疊起來時最舊那張還擠出畫面底下（v0.9.180 同一組量起來繁中都不碰、英文都在畫面裡，是這次放大帶出來的）。改了三處（`game.js` 的 `tickMarks()`）：
  - 多試你的正上方、正下方兩處（整疊置中、離開你那一格）；左右四處碰到介面時才用（同樣擠時照舊先擺兩旁）。
  - 介面照蓋住這張的多少算：擦到邊一點算一點、整張壓在底下算滿，不再只數碰到幾樣（原本整段壓在面前那一行底下，跟擦到搖桿一角算一樣）；別的名籤、題字照舊碰到就整張算。
  - 兩旁那一疊出了畫面上下緣，整疊挪回畫面裡（兩旁本來就讓開你那一格，挪了也不蓋住你）；比畫面還高、怎麼擺都有一張出了畫面，最舊的先淡掉（最新那張留著，一次淡一張）。
  - 紙籤、名籤、題字那一層（`#marks`、`#marks-svg`）浮在命條、具欄與底下那幾排之上（`z-index: 1`）：小畫面上四面都是介面時，與其整段壓在面前那一行底下讀不到，不如暫時蓋住那一行；「下一步」、移到上面的魔王命條、成就彈卡、觸控鈕照舊在上，紙籤本來就不吃點擊。
  - 量起來（開局提示＋拾得＋初見）：手機 844×390 繁中從壓到「造」鈕變成不碰任何介面；英文從擠出畫面變成整張讀得到（暫時蓋住底下那行的上半）；iPhone SE 568×320 中英文整張讀得到，右緣擦到半透明的「天／睡」小鈕；電腦 1024×600 從碰兩樣變成不碰；1280×720、平板照舊。
  - 冒煙測試多一項（v0.9.181 補）：手機 844×390 中英文，開局提示＋拾得＋初見，身旁的紙籤整張在畫面裡、不蓋住你、壓在搖桿與四顆鈕底下不超過 5%，紙籤那一層 `z-index` 是 1（改之前繁中 12%、英文 18%，那一層在底排下面）。
- **補（只改測試，v0.9.181 上線之後；不改版號）**：上線那天機器滿載（兩套全套測試並跑，加上紙背走得到、桌面冒煙、網站檢查），三項要等時間的冒煙測試偶發沒等到。照 v0.9.177 補穩白虎那項的做法改 `scripts/smoke.mjs`：
  - 求教青龍以後讀魂環（v0.8.2 那項）：等到魂環換上青龍的十字星再量（最多一息半）；原本只等八十毫秒，跟白虎那項同一種——魂環下一幀才換。
  - 命條四成時外框兩秒一閃：等到外框真的在閃再量（最多一息半）；原本固定等一百二十毫秒。壓滿 CPU 單獨跑六次都沒重現，原因沒找到，所以沒過時把命、四條數值、彈窗、動畫、暫停與否都印出來，下回再壞就有線索。
  - 指著囊格十息出字塊介紹（v0.9.174 那項）：框一開就量，不再等一幀。查到的原因：Playwright 的游標其實停在畫面角落，框一冒出來，瀏覽器補發一次 `mouseover`（游標底下換了東西），遊戲照它把「指著的格子」改成沒有（`game.js` 的 `mouseover` 監聽），下一幀 `ziTick()` 就收起框；機器滿載時那一次常搶在量之前。真的玩家游標就在格子上，遊戲沒有錯。壓滿 CPU（五個空轉程序、負載約 6）連跑那一段六次：改之前兩次沒過（都是「指著的格子」在下一幀變成沒有），改之後六次都過。

## v0.9.182 觸控搖桿不再飄（按下那一點當中心、方向照手柄的扇區）；觸控鈕照畫面的空間自動排（短屏、折疊機、Surface Duo）（2026-12-04 使用者：「手機版的移動鈕來移動有點飄」「手機版字體大小很好，就是我們手機版能做到根據不同類型手機屏幕大小和型號（特別是 iphone duo 等短屏）而調整鍵位位置的能力」；合進 `main` 是 v0.10.100；main 的 `docs/DAILY.md`〈二百六十二〉）

- **搖桿為什麼飄**（照拇指模擬量：落點離中心 0–0.45 半徑、角度抖 7°、半徑抖 3 點，拇指從落點往想走的方向拖）：
  - 中心固定在鈕的正中，拇指底下看不見，按下去近一半當場就走、三成走錯方向（落點偏右上就先往東北走一步）。
  - 方向照角度平均分八份、邊界沒有緩衝：拇指順著弧推（偏正東 15°）時，一秒半裡直走、斜走跳近六回、35% 的時間走錯方向；走到一半又被 v0.9.109 的 `steer()` 改向，走成鋸齒。手柄在 v0.9.109 修過同一件事，觸控沒跟上。
  - 平板上一半大的搖桿（58 點）死區只剩 9 點、外面那圈按得到的地方一按就是推到底。
- **改法（`src/touch.js`）**：
  - 按下那一點當中心（浮動）：按下不走，從那一點拖過死區才走；拖到 `FOLLOW`（0.62 半徑）外，中心跟著拇指挪——往回扳一下就換向，拇指慢慢滑偏也不亂走。鈕上的點照拖的距離縮進鈕裡畫。
  - 方向照手柄的扇區：正四方各 54°、斜四方各 36°，換向要多過 `HYST_T`（6°）。扇區的算法從 `pad.js` 搬到 `util.js`（`U.SEC_V`、`U.sector8()`、`U.dir8()`），手柄照舊正方 ±27°、遲滯 4°；`secKeys()` 把扇區換成按鍵（行船時 1–4），`dirKeys()` 留著。
  - 死區照點數：起步要拖過 max(`DZ_MIN` 10 點, 0.3 半徑)，停下要退回它的 `DZ_OFF`（0.6）倍以內；半徑不足 `R_MIN`（40 點）照 40 點算。
  - 同一個模擬量改之後：按下就走 0、走錯方向的時間 0、換向 0（三種方向：正東、偏 15°、東北）。
- **照畫面排觸控鈕（新檔 `src/fit.js`，`window.FIT`；`style.css` 最後五條 `html.fit-*` 規則）**：
  - 原本觸控鈕照幾個固定門檻排（高 500、330 以下算手機；觸控、高 500 以上算平板）。量了二十六種畫面（iPhone SE 一代／三代、Safari 工具列、8 Plus、13 mini、14、15 Pro Max、Pixel 7、Galaxy S24／A55、21:9、Z Fold 7 外螢幕與內螢幕、Z Flip 外螢幕、Surface Duo 單雙螢幕、iPad mini、直拿轉橫）×開局與情境小鈕全開：開局只有 iPhone SE 一代、直拿的 SE、折疊機外螢幕、Flip 外螢幕相壓，情境小鈕一多（帶武器、農具、神兵、彈弓……）幾乎每支手機的兩行小鈕都蓋到「面前」那一行，16:9 的 SE、直拿轉橫的 iPhone 再蓋到具欄；折疊機外螢幕（788×308）右上那排鈕壓到四顆鈕、搖桿壓到具欄。
  - 瀏覽器分不出型號（iPhone 只報 iPhone），所以不照型號、照量到的空間排：觸控鈕露出來、畫面大小或方向變了、情境鈕變了、換了語言、調整介面改了（`FIT.check()`，`TOUCH.tick()` 每 0.15 息問一次指紋）就重排一次（`FIT.schedule()` → `run()`）。
  - 搖桿、四顆鈕壓到介面或底下那排：上下挪到最近的空處（`slide()`）；大小一律不動。
  - 情境小鈕：試一到五行、貼四顆鈕左邊或上面、從四顆鈕的底一路抬到具欄、「面前」之上，照分數挑（`score()`：壓到別的鈕或介面最重，右上那排鈕（觸控時「暫停」是回到設定唯一的路）與「下一步」加倍；再來是出畫面、蓋到人周圍兩格半；「面前」照一行 300 點寬估它折幾行、往上長到哪裡；然後才是抬多高、改幾行、伸過畫面中線往搖桿那邊去多少）。
  - 「面前」那一行限寬（`msgFit()`）：寬度只到兩旁的鈕為止，字多就折行；中間站不下就挪到空處置中（最窄 150 點）。
  - 挪過還壓到底下那排（具欄、囊）：那一排整排左右平移到搖桿與鈕之間（站得下才挪）；加左右留白會讓它折成兩行、整欄往上推，不用。
  - 排完照實際量到的再算一次，沒比原本好就回到原本的排法；原本就不相壓的畫面不動（只限「面前」的寬，中心不動）。玩家在「調整介面」挪過的那一顆照玩家的、只當障礙；觀星（只剩「低頭」）、調整介面開著時不排。
  - 要讓開的介面列在 `fit.js` 的 `HUD`、`ROWS`；別的檔加的介面用 `FIT.hud(選擇器)` 登記（露出來、收起來都重排）。結果記在 `FIT.last`（冒煙測試看）。
  - 量起來：二十六種畫面裡，除了下面三種，開局與小鈕全開都不再相壓、不出畫面。還壓到的：iPhone SE 一代（568×320）與直拿的 SE（553×375）十顆小鈕全亮時，小鈕或「面前」那一行還會擦到一樣東西（空間不夠，要縮鈕或把不常用的收進一顆「⋯」，問使用者）；Flip 6 外螢幕（322×308）連五條、衣甲、右上那圈都互相壓，不是挪鈕解得了的。Flip 7 外螢幕（472×422）不相壓，但右上那排鈕（還有小鈕全亮時的小鈕）離人不到兩格半。
- **測試**：冒煙測試多五項（v0.9.182）：搖桿兩項（手機、平板、直拿轉橫：按在偏右上的地方不走、從落點往右拖 22 點只按 D、順著弧 16° ± 6° 不離開 D、拖遠再往回扳 50 點變 A、斜 45° 是 W+D、輕碰 6 點不走、放開放掉；`U.dir8` 手柄的扇區與遲滯照舊）、照畫面排三項（十六種畫面開局與小鈕全開都不相壓、不出畫面、離人一格半內沒有鈕；不相壓的 iPhone 14 開局照原本的排法、小鈕與四顆鈕底邊對齊；玩家挪過的搖桿留在原處，觀星時「低頭」照舊在右下角）。這五項拿 v0.9.181 跑都不過。另補穩一項（同 v0.9.181 補的做法）：「命回到五成以上再掉，又會彈窗」原本固定等一百五十毫秒讓遊戲記下回升（`checkWarn()` 把 `warnLow.hp` 改回 false），機器滿載時沒等到；改成等到記下了再往下掉。`GAME_VER` v0.9.182。

## v0.10.100 合進第一章 v0.9.182：觸控搖桿不再飄、觸控鈕照畫面的空間自動排（2026-12-04 使用者：「手機版的移動鈕來移動有點飄」「我們手機版能做到根據不同類型手機屏幕大小和型號（特別是 iphone duo 等短屏）而調整鍵位位置的能力」；`docs/DAILY.md`〈二百六十二〉）

- 第一章 v0.9.182（上一節）整筆合進來：`src/touch.js`（按下那一點當中心、`U.dir8` 扇區帶 6° 緩衝、死區照點數）、`src/util.js`（`U.SEC_V`／`U.sector8()`／`U.dir8()`，`pad.js` 改用它）、新檔 `src/fit.js`（照量到的空間排搖桿、四顆鈕、情境小鈕，「面前」限寬，底下那排平移）、`style.css` 最後五條 `html.fit-*`、冒煙測試多五項與補穩一項。
- 第二章：守紙那一條（`ch2/back.js` 的 `flipBar()` 建的 `#flipbar`）建出來時用 `FIT.hud('#flipbar')` 登記，觸控鈕照畫面排時也讓開它（它露出來、收起來都重排）。
- `docs/DAILY.md`〈二百六十二〉：飄的量法與結果、排法與分數怎麼算、還沒解的（最小的手機十顆小鈕全亮、Flip 外螢幕、Surface Duo 雙螢幕的轉軸、沒在實機上試、小鈕小於 44 點）與要使用者定的；也記下使用者「目前字體大小很好」回了〈二百六十一〉第六節前兩問（照舊）。`CLAUDE.md` 的 DAILY 範圍到〈二百六十二〉，「位置」多一行觸控與 `src/fit.js`。
- `GAME_VER` v0.10.100。

## v0.9.183 小畫面放不下時，神、彈、艙、餵收進「⋯」（2026-12-04 使用者選乙，`docs/DAILY.md`〈二百六十二〉第四節；合進 main 是 v0.10.101）

- **使用者定的**：〈二百六十二〉第四節問最小的手機（iPhone SE 一代 568×320、直拿的 SE 553×375）十顆情境小鈕全亮時還擦到一樣東西怎麼辦——縮小鈕，或把不常用的收進一顆「⋯」、點開才出來；使用者選乙（收進「⋯」）。
- **收合（`src/touch.js`）**：
  - 不常用的四顆 `RARE`：`KeyL` 神、`KeyY` 彈、`KeyB` 艙、`KeyQ` 餵。收不收由 `src/fit.js` 定（`TOUCH.fold(codes)`；`null` 或空的全部攤回去）；收起來的那幾顆加 `.fold`（不顯示），格子最後多一顆「⋯」（`data-k="Fold"`、`.tp-fold`；沒收時 `.off`）。
  - 點「⋯」在它正上方攤開一排替身（`.tp-pop` 裡的鈕帶 `data-pk`，不是 `data-k`：調整介面與照畫面排只認格子裡的那幾顆），右緣對齊「⋯」、上面放不下就放下面（`popOpen()`）；開著時「⋯」轉朱紅。按其中一顆照樣送那個鍵（按住就是按住），放開就收回；點別處（`document` 捕獲階段的 `pointerdown`）、停住、觀星、調整介面、放著六息不按（`POP_LIFE`；按著的不算）也收回。收起時還按著的那一顆先放開（`popOpen(false)` 送 keyup）：藏起來的鈕收不到手指放開，原本鍵會一直按著，之後再點那一顆也沒反應（按住「彈」時另一指碰搖桿就會這樣，寫測試時查到的）。
  - 調整介面開著時十顆全露、沒有「⋯」（每一顆照樣挪得動）；觀星時只留「低頭」（`style.css` 最後幾條）。「⋯」的提示字照語言：更多：神、彈、艙、餵／More: God, Sling, Hold, Feed／その他：神・パチンコ・船倉・餌。玩家在調整介面挪過的那一顆不收。
  - `window.TOUCH` 多 `RARE`、`fold()`、`popOpen()`、`folded()`、`isPop()`。
- **收不收（`src/fit.js`）**：
  - 照 v0.9.182 的排法排完，還有「看得出來的壓到」（`score()` 新回的 `o`：鈕與鈕、鈕與介面、「面前」那一行壓到，兩邊都深過 2 點——跟冒煙測試量的一樣，貼著、擦過一兩點不算——加上伸出畫面那一塊的 `O_OFF`（10）倍；離人近不算），而且露著的 `RARE` 有兩顆以上，就把它們收進「⋯」再排一次（這一輪先比壓到多少、再比總分）；收了以後壓到的少一成以上（`FOLD_GAIN` 0.9）才收。
  - 為什麼只看壓到、不看總分：Z Flip 7 外螢幕（472×422）原本的排法一點都不壓，只是小鈕離人近；照總分比的話會收，收了反而把「面前」擠到兩旁的鈕底下（壓 6 點）。只看壓到以後那台不收、照舊。
  - 「面前」那一行多試兩種排法（`UPS`）：連它折行以後往上長一行、兩行的那一段也讓開（連介面一起讓，`msgFit(m, blocks, up)`）。iPhone SE 一代收了小鈕以後，「面前」靠右讓開左上的衣甲（原本照中間排、折成三行頂到衣甲）。
  - 小鈕伸出畫面的排法一律不用（出去的那幾顆點不到）。
  - 一併改的（v0.9.182 提交以後）：「面前」多折一行只多一行字高（`m.msg.lh`；原本當整個框再疊一次，估得太高）、限寬不窄過那串字本身折不下去的寬（`m.msg.minw`，量 `min-content`）；底下那排左右平移跟小鈕的排法一起算（`rowLines()`、`rowDx()`）；小鈕貼著具欄只隔 2 點的排法（空間差一兩點才用，多算 `W_TIGHT`）。
  - 除錯：`FIT.explain()` 改成列出現在這個排法每一項扣幾分（「面前」照估的框；方括號裡是看得出來的壓到）；`FIT.last` 多 `hit`（看得出來的壓到）、`fold`（收了哪幾顆）、`tried`（試收時前後各壓多少）。
- **量起來**（二十六種畫面 × 開局與情境小鈕全開，對照 v0.9.182）：沒有一處變差；壓到的總數 38 → 35、出畫面 0 → 0。iPhone SE 一代、直拿的 SE 小鈕全開從擦到一處變成不壓（收進「⋯」）；Flip 6 外螢幕（322×308）小鈕全開 20 → 19（收進「⋯」）、開局照舊 16（那台連五條、衣甲、右上那圈都互相壓，是整個介面的事）；其餘四十八種情形照舊不壓、不收。
- **測試**：冒煙測試多六項（v0.9.183）：直拿的 SE 與 SE 一代十顆全開時四顆收進「⋯」、不壓不出畫面；點「⋯」在它正上方攤開神彈艙餵、在畫面裡，點「彈」送出 Y 鍵按下放開、收回，再攤開點紙上別處收回、不送鍵；按住攤開的「彈」時另一指碰搖桿，那一排收起、Y 跟著放開，之後再點「彈」照樣有用（拿掉這個修正時這一項會失敗）；調整介面十顆全露、沒有「⋯」，關掉又收回，觀星只留「低頭」；iPhone 14、SE 667×375、Flip 7 外螢幕放得下就不收；玩家挪過的「彈」不收、留在原處。

## v0.10.101 合進第一章 v0.9.183：小畫面放不下時，神、彈、艙、餵收進「⋯」（2026-12-04 使用者選乙，`docs/DAILY.md`〈二百六十三〉）

- 第一章 v0.9.183（上一節）整筆合進來：`src/touch.js` 的收合（`RARE`、`fold()`、`popOpen()`、「⋯」與攤開那一排）、`src/fit.js` 照「看得出來的壓到」定收不收、`style.css` 最後幾條、冒煙測試六項。
- 合的時候：`touch.js` 的 `label()` 留著第二章紙背的「紙／抬頭」那顆（v0.10.63），攤開那一排的替身也照它寫字；`tick()` 的情境鈕照舊認紙背的 `f.under`，只改成格子裡的鈕（`#tp-more > button`）、沒有對照的（「⋯」）不碰。
- `docs/DAILY.md`〈二百六十三〉：怎麼定收不收、量的結果、漸進揭露與藏起來的選單的研究（Nielsen 2006；Pernice、Budiu 2016）管得到與管不到的、還沒解的（哪四顆算不常用、彈弓打仗時多一步、六息、同一把尺自己考自己、Flip 6）。
- `GAME_VER` v0.10.101。

## v0.9.184 字級：暫停面板 100%／115%／130%，只放大字；Steam Deck 上預設 130%（2026-12-04 使用者：「上線 然後做下一步」——下一步是〈二百六十三〉之後建議的字級；合進 `main` 是 v0.10.102，main 的 `docs/DAILY.md`〈二百六十四〉）

- **為什麼**：13 點是地板（〈二百五十九〉〈二百六十一〉），管不到「這個人在這個距離看得清楚」。同樣 13 點，英文比漢字小一截：量介面字型，大寫 H 約 0.73 個字級、小寫 x 約 0.52、漢字「永」約 0.92——13 點的英文大寫約 9.5 像素、小寫 6.8，漢字 12.0。Valve 的 Steam Deck 相容性審查要畫面上最小的字在 1280×800 下至少 9 像素高、建議 12，並建議讓玩家自己調字級。
- **字級（新檔 `src/textsize.js`，`window.XIEYI_TEXT`）**：
  - 暫停面板「文字」底下多一排「字級」（`#pause-text-row`、`#pause-textsize`）：100%／115%／130%（`SIZES`；英文 Text size、日文 文字の大きさ），旁邊註明只放大字。記在 `xieyi.textsize`（每台裝置各記；選回預設就不記；跟著整包匯出，`BUNDLE_PREFS`）。
  - 做法：載入時把樣式表裡每一條字級的點數改寫成「原值 × `var(--fs, 1)`」（`rewrite()`；`@media` 裡的一樣改；Google 字型那張跨網域讀不到，略過，裡面只有 `@font-face`），換字級只改 `:root` 的 `--fs`（`apply()`）。`font-size` 讀得到的改那一條；簡寫 `font:` 裡帶 `var()` 的（例如「面前」、狀態列），瀏覽器要到算值才拆，`font-size` 讀出來是空的，改整條簡寫（點數是字級與行高，一起乘）——第一次量時就是漏了這種，電腦上「面前」、狀態列沒跟著放大。改了幾條記在 `XIEYI_TEXT.count()`（字級 419 條、簡寫 101 條）。13 點的地板（`max(13px, …)`）一起放大。之後才加進來的樣式表（第二章結局那一張是執行時才塞進 `<head>`）加進來就改寫（`watch()`：只看 `<head>`、`<body>` 的直接子元素，不看整棵樹，介面每一幀都在換字）。
  - 不放大的：觸控鈕、格子、紅印、魂環、珠（`style.css` 把那幾塊的 `--fs` 設回 1：框是固定大小，字放大就出框）；地圖與地上的字畫在畫布上，本來就不受影響。這幾塊照舊照〈二百六十一〉不小於 13 點。
  - 換字級時重畫介面、觸控鈕照畫面重排（`set()` → `updateHUD()`、`FIT.schedule()`）。說話照實際高度分頁、小框照 `ASK_PG` 分頁，照舊。
  - Steam Deck：沒選過的人在 Deck 上從 130% 起（`DECK`），網頁版、電腦、手機從 100% 起，選過的照選的。殼看 Steam 在 Deck 上設的 `SteamDeck=1`（全螢幕本來就照它），Steam 開著時另問 steamworks.js 的 `utils.isSteamRunningOnSteamDeck()`（`desktop/main.js` 的 `steam:deck`、`desktop/preload.js` 的 `XIEYI_STEAM.deck()`）。130% 時英文大寫約 12.3 像素（達到建議的 12）、小寫約 8.8；115% 的大寫只有 10.9。
- **字放大以後會碰到的，量出來就讓開**（`src/game.js`；每 0.4 息看一次，先放開量、碰得到才限）：
  - 電腦上「面前」那一行（`placeMsg()`）：英文 130%、1280×720 時底下的按鍵說明折成兩行，整疊往上推，「面前」又寬，右端擦到右上那排鈕。照同一高度擋著的那幾塊（右上那排鈕、膽氣、魂環、珠、「下一步」、衣甲、衣甲的數、山海衣開關、命條）限寬，中心不動、字多就往上折行。觸控鈕露出來時照舊由 `src/fit.js` 排。
  - 狀態列（`fitStatus()`）：窄的畫面（iPhone SE 英文 130%）折成兩行、往下壓到五條命條上緣，限它的寬、左緣停在命條（或紅印）右邊；照舊靠右，「下一步」照舊跟在底下。
  - 五條命條之間的間距乘 `--fs`（`#vitals` 那七條 `gap`）：英文的 Life、Food、Warm、Stam、Ease 字一放大就擠成一串。
  - 電腦左下角（`placeLeft()`）：衣甲的數（`#wornstats`）字大了變高、往下長到山海衣開關上——開關接在它底下（碰到才挪）；底下兩排（具欄、囊）伸到左邊那一列底下，就整排往右讓（`html.rows-dx`、`--rows-dx`；只讓到右邊還有空的地方）。英文 100% 時囊的第二行就已擦到開關（37×8 點，原本就有），一併讓開。衣甲的數的行高在字放大時收一點（130% 時 1.4），左下那一列才不會長到按鍵說明上。
  - 製作欄（`craftFit()`）：每一列原本是固定五欄（230／彈性／56／彈性／80 點），只有視窗寬 720 以下才換兩欄；字大了，或手機橫拿（844 寬，清單只剩五百多點）就塞不下，橫向捲、英文的「Make」被推到框外（手機英文、日文 100% 就會，原本就有）。現在一列放不下時先把說明挪到下一行（`#craft.wrapnote`），還放不下就跟窄畫面一樣兩欄、說明收起（`#craft.narrow`）：第一欄固定 150 點乘字級（跨兩欄的選方向那一排原本會把它撐滿、把材料那一欄擠成零寬），材料一項一塊（項目之間可以換行；英文的項目之間原本沒有斷行點，整串折不了）。力與鈕兩欄跟著字級放寬；日文的「31 段が要る」比力那一欄寬，在欄裡折行（100% 就溢出到說明上，原本就有）。量起來：電腦上中文、日文照舊五欄，英文 115% 起說明挪到下一行；手機橫拿中文 115% 起、日文一直、英文 100% 用「說明挪到下一行」，英文 115% 起兩欄。
- **觸控鈕照畫面排（`src/fit.js`）**：「面前」照一行估寬，改成照「看過最寬的那一句」與字級估（`msgSeen()`、`S.msgWide`；字變了才量一次不折行的寬，換語言或字級重記；指紋多字級與最寬那一句兩項，看過更寬的就重排一次，之後照它估；`MSG_DESIGN` 乘字級）。v0.9.183 照一行 300 點估，SE 一代上「面前」排完才變長（「石・E 取石（鎬更快）・F 放「木」」），折成三行往上蓋到衣甲兩格——SteJoy 網頁版 v0.9.183 的網站檢查抓到（網站用自己的字型，排的時候不壓、沒收「⋯」）。
- **量起來**（`scratchpad` 的量測腳本，四種畫面：電腦 1280×720、Steam Deck 大小 1280×800、手機 844×390、iPhone SE 667×375 × 中英 × 100／115／130%）：介面（命條、衣甲、衣甲的數、山海衣開關、狀態列、右上那排鈕、膽氣、魂環、「下一步」、「面前」、具欄、囊、按鍵說明、觸控鈕）都不相壓、不出畫面、沒有被框切掉；面板（暫停、製作、生存之道、見聞錄、下一步、大地圖）在電腦、Steam Deck、手機 × 中英日 × 100／130% 都沒有字擠出畫面、被切掉、橫向捲或溢出鈕。150% 試量過：電腦英文狀態列壓到紅印、手機英文囊壓到觸控鈕、SE 中英狀態列壓到命條，所以不開放。
- **測試**：冒煙測試多五項（v0.9.184）：暫停面板的字級（三顆、中英日的標籤；130% 時「面前」、狀態列、面板的說明與按鍵框、執行時才加進來的樣式表乘 1.3，格子裡的字不動；重開還是 130%；點回 100% 不記）、Steam Deck 預設 130%（假的殼說是 Deck；選過的照選的；網頁版 100%）、製作欄不橫捲（中文 100% 五欄；英文 130% 電腦說明挪到下一行、說明還在；手機英文 100% 與 130% 換排法）、SE 一代十顆情境鈕全亮時「面前」排完變長也不蓋到衣甲、130% 時電腦／Steam Deck 大小（英文）／手機（中英）都不相壓不出畫面（多量衣甲的數、山海衣開關、按鍵說明）且長的說話照實際高度分頁、每頁不用捲、觸控鈕的字不動。桌面冒煙多一項：殼說不是 Deck、字級從 100% 起、暫停面板有三顆。補穩一項：命條警告那一串先清掉身旁十六格內的生靈（命壓到一兩成、等提示的兩息裡被咬就倒下了；v0.10.101 上正式庫的第一輪就是這樣連帶十三項沒過）。
- `GAME_VER` v0.9.184。

## v0.10.102 合進第一章 v0.9.184：字級 100%／115%／130%，只放大字；Steam Deck 上預設 130%（2026-12-04 使用者：「上線 然後做下一步」，`docs/DAILY.md`〈二百六十四〉）

- 第一章 v0.9.184（上一節）整筆合進來：`src/textsize.js`、暫停面板的字級、`placeMsg()`／`fitStatus()`／`placeLeft()`／`craftFit()`、`src/fit.js` 照看過最寬的「面前」與字級估寬、桌面殼的 `steam:deck`、冒煙測試五項與補穩一項、桌面冒煙一項。
- 合的時候：`desktop/main.js` 第二章 DLC 那一段（`dlc:code`、`steam:dlc`）留著，`steam:deck` 接在它後面；`GAME_VER` 照 main 往上加。
- 第二章：結局畫面的字幕樣式表（`ch2/ending.js` 的 `#ch2end-css`）是執行時才塞進 `<head>`，`textsize.js` 的 `watch()` 一加進來就改寫，字幕跟著字級放大；其餘第二章的樣式在 `style.css`，載入時就改寫了。下到紙背量四種畫面 × 中英 × 100／130%（量測腳本先在天柱下立碑、拿到地維、開縫，再 `switchTo('back')`）。
- **觸控鈕在右上那一列挪動時重排（`src/fit.js` 的 `trBottom()`）**：下到紙背，狀態列多一段變成兩行，右上那一列（狀態列、珠、魂環、膽氣、暫停那排鈕）整個往下挪十七點，壓到排好的觸控情境鈕——iPhone SE 英文 100% 就有，中文、英文 130% 也有。觸控鈕的排法只在指紋變了才重排，指紋裡沒有介面的位置；指紋加上右上那一列的底（每 8 點一格），長高或變矮就重排一次。量起來紙背四種畫面 × 中英 × 100／130% 都不相壓。第一章那一份（v0.9.184）還沒有這一條，地上狀態列折行時也可能遇到，下一版第一章補。
- 冒煙測試多一項（v0.10.102）：iPhone SE 英文下到紙背，右上那排鈕不壓到觸控情境鈕。
- `docs/DAILY.md`〈二百六十四〉：為什麼要字級、做了什麼、量起來、Valve（Steam Deck 相容性審查、Deck 準備指南）／Xbox 無障礙指引 101／Game Accessibility Guidelines／WCAG 1.4.4 的說法與管不到的地方、還沒解的；開頭記〈二百六十三〉第四節的三件使用者回「很好就這麼辦」照現在的做。
- `CLAUDE.md`：DAILY 的範圍到〈二百六十四〉；「字級」一條加上字級設定的規矩（新寫的字級照舊寫點數、固定框設回 `--fs: 1`、字放大會擋到的介面加進讓開的障礙表、固定欄寬的清單量了才換排法、Deck 預設 130%）。
- `GAME_VER` v0.10.102。
## v0.9.185 最小的手機放大字擺不下時，畫面四周的介面只放大到擺得下的那一級；英文 100% 也排得開（2026-12-04 使用者選乙：「就這麼辦」；合進 `main` 是 v0.10.103，main 的 `docs/DAILY.md`〈二百六十五〉）

- **為什麼**：v0.9.184 上線時，SteJoy 網頁版試玩的網站檢查有一項沒過——iPhone SE 一代橫拿（568×320）選 130%、十顆情境鈕全亮又滿囊，神彈艙餵收進「⋯」以後還是壓到：右上那排鈕碰到兩顆情境鈕、搖桿外框碰到囊那一排的角。追下去量遊戲本身（四種手機 × 三個字級 × 中英日）：英文 100% 在 SE 一代、直拿轉橫的 SE（553×375）就有這幾處（v0.9.183 一模一樣；之前的冒煙測試量「⋯」那一項只量了中文）；115%／130% 在這兩種最小的畫面上中英都會壓，最糟是 130% 英文——「面前」擠到最窄、往上長成五六行，蓋住「下一步」與「暫停」。SE 二三代（667×375）以上 130% 中英都不壓。
- **英文 100% 排得開（不改規矩，照舊排）**：
  - 囊那一排手機上不設 860 點上限（`style.css` 的 `#bagbar { max-width: none }`，矮螢幕與直拿轉橫兩處）：手機上整欄縮到 0.464，860 點只剩約 399 點寬；英文的 food、items 比「食」「物」寬，一超過就折成兩行、整排往上頂到搖桿與右下的鈕，情境鈕也被擠到右上那排。放寬了照畫面寬才折，SE 一代英文 100% 也是一行。這是英文那幾處壓疊的根本原因。要折成兩行以上時（例如八個荷包），每一行排一樣長（`src/fit.js` 的 `balanceBag()`：不折行的總寬除以行數、再多一格的寬，寫在 `#bagbar` 的 `max-width`；電腦、平板有 860 點上限的照原本；直拿轉橫時照轉回來的版面量寬，螢幕座標的寬高是對調的——第一次寫錯，囊排成一長條直的，冒煙測試 v0.9.133、v0.9.143、v0.9.174 抓到）——不然第一行會拉滿整個畫面、最後一行只剩幾格，搖桿只好往上讓到衣甲那排（v0.9.143 那一項測試抓到）。
  - 情境小鈕排得緊時間距收窄（`src/fit.js` 的 `GAP_TIGHT` 3 點，`--fit-more-gap`、`html.fit-gap`；每一種行數另試收窄的，多算 `W_TIGHT`）：直拿轉橫的 SE 英文，三行小鈕夾在右上那排與具欄之間差三點。
  - 「面前」一行多高照不折行量（`measure()` 暫時 `white-space: nowrap` 量一次）：原本拿當下那一句的高當一行，句子長到滿寬也折兩行時就多算一行、估得太高，排版器為了讓開它去壓別的。往上長到哪裡另多留 `MSG_SLACK` 3 點（估的頂比實際低兩點，就擦到暫停那排）。
- **字級封頂（使用者選乙）**：字級選 115%／130% 時，畫面四周常駐的介面（`#hud`：命條、狀態列、底下那排、「面前」、右上那一列、衣甲）只放大到擺得下的那一級；說話、警告、面板、紙籤、名籤、題字、提示、成就照選的字級。
  - `src/textsize.js`：`hud(v)` 把封頂的字級寫在 `#hud` 的 `--fs` 上（選的比封頂小或一樣就不封）；`:root` 另寫 `--fs-text`（選的那一級），`style.css` 讓 `#hud` 裡浮著讀的 `#marks`、`#toasts`、`#achpops` 照 `--fs-text` 回到選的。`XIEYI_TEXT.cap()`（封頂在幾級，沒封頂是 null）、`hudScale()`（四周的介面現在是幾倍）。
  - 暫停面板「字級」那一排底下多一句（`#pause-textsize-cap`，封頂了才露）：「這個畫面擺不下：四周的介面只放到 115%，說話、提示、面板照 130%」（英文 This screen is too small: the HUD around the edges stays at 115%; talk, notes and panels use 130%、日文 この画面には収まらないため、周りの表示は 115%、会話・お知らせ・パネルは 130%）；數字連著百分號（`span.nobr`）。
  - 怎麼定（`src/fit.js` 的 `capCheck()`、`worst()`）：換了畫面大小、方向、語言、字級、玩家挪過的鈕、具欄與囊幾格、在紙的哪一面（第二章下到紙背時狀態列多一段；第一章這一項不變）（`capKey()`）才重試——從選的那一級往下，一級一級照「現在這幾顆情境鈕」與「藏著的全露出來（十顆全亮）」各排一次（暫時露出來、同一個工作裡收回，畫面不會閃），「面前」照 `MSG_TRY` 每一種長度都試（照手機上把字庫裡一百二十三種東西擺到面前、手上拿著木量的：中文九成在 295 點以下、林那一句 310；英文 509、林 512；日文 418、林 401；鼎、灶那種帶一段說明的長句不算），估折行時每一行只算排得滿八成五（`MSG_FILL`：括號、按鍵框前後斷不開，實際常比照寬度除的多一行）；看得出來的壓到（不算玩家自己挪的鈕，`score()` 的 `own`）都沒有，就停在那一級。鈕少的時候排版器會把「面前」排寬、往上長到衣甲那排，不比十顆全亮好擺，所以兩種都要試。
  - 之後真的排完還壓到（「面前」照實際的框再查一次；鼎、灶那種長句壓到的不算）才再降一級，不往回升——同一個畫面裡字不會忽大忽小（`lower()`）。量過的三十六種（四種手機 × 三個字級 × 中英日，十顆情境鈕全亮、滿囊）沒有一種要玩到一半才降。
  - 暫停時、開面板時觸控鈕收起來，封頂照舊（面板底下的介面不跳回大字）；觸控關著（電腦、手柄）不封頂（`capOff()`）。在暫停面板換字級，暫時把觸控鈕露出來重試一次（`FIT.recheck()`），那一句當場就對。
  - 量起來：iPhone SE 一代橫拿與直拿轉橫的 SE，115% 時中文日文照 115%、英文放到 100%；130% 時中文日文放到 115%、英文 100%。SE 二三代（667×375）、844×390、平板 1024×768、電腦 1280×720 都照選的。
- **觸控鈕在右上那一列挪動時重排**（`trBottom()`，第二章那條線 v0.10.102 先有，這一版帶到第一章）：狀態列折成兩行（英文、字放大）整列往下挪，壓到排好的情境鈕；指紋多右上那一列的底（每 8 點一格），長高或變矮就重排一次。
- **測試**：v0.9.183「⋯」那一串：排版器排得更好以後，直拿轉橫的 SE 中文十顆情境鈕擺得下、不必收，改成「要收才收、都不壓」；點「⋯」、點彈、按著彈碰搖桿那幾步改在 SE 一代上做；找空的地圖來點改成一格一格掃（SE 一代上原本那四點都被介面蓋住，找不到就一路沒點，下一步再點「⋯」反而把它收了）。冒煙測試多五項（v0.9.185）：兩種最小的手機英文 100% 不壓、囊那一排一行；兩種最小的手機 × 中英日 × 115／130% 都不壓、封頂的照封頂那一級（狀態列跟那一級一樣大）、開局就定好不再降；封頂時紙籤照選的、暫停面板那一句（數字連著百分號、13 點以上）、在暫停面板換字級當場就對、回到遊戲不再降；電腦、平板、844×390 130% 不封頂；右上那一列長高時情境鈕重排（拿掉 `trBottom()` 這一項就不過）。`FIT.hold()` 給除錯用（不試字級、不降級），`FIT.lowLog` 記降過的那幾次。
- `GAME_VER` v0.9.185。

## v0.10.103 合進第一章 v0.9.185：最小的手機放大字擺不下時，四周的介面只放大到擺得下的那一級；英文 100% 也排得開（2026-12-04 使用者選乙：「就這麼辦」，`docs/DAILY.md`〈二百六十五〉）

- **合進第一章 v0.9.185**（見上一節）：字級封頂（`src/fit.js` 的 `capCheck()`／`worst()`、`src/textsize.js` 的 `hud()`、暫停面板 `#pause-textsize-cap`）、囊那一排手機上不設 860 點上限與每行一樣長（`balanceBag()`）、情境小鈕間距可收窄、「面前」估高修正、冒煙測試五項與 v0.9.183 那一串的調整。`src/fit.js` 整份用第一章這份：第二章這條線 v0.10.102 先有的 `trBottom()`，第一章 v0.9.185 帶過去了，兩邊一樣。
- **紙背**：試字級的條件多「在紙的哪一面」（`capKey()` 照 `game.under()`）——下到紙背，狀態列多一段、右上那一列整個往下挪，重試一次；回到地上再照地上的試。紙背的守紙那一條（`#flipbar`）放在 `#hud` 裡，跟著四周的介面封頂。量起來（十顆情境鈕全亮之外照開局的樣子，下到紙背）：SE 二三代（667×375）英文 130% 地上照 130%、紙背放到 115%；直拿轉橫的 SE 日文 115% 地上照 115%、紙背放到 100%；SE 一代英文 130% 兩面都 100%、中文 130% 兩面都 115%；844×390 照選的；都不相壓、沒有一種要玩到一半才降。
- `docs/DAILY.md`〈二百六十五〉：從 SteJoy 網站檢查沒過的那一項追下去量到的、根本原因（囊那一排 860 點上限）、做了什麼、量起來、WCAG 1.4.10 Reflow 說明頁的 Note 2（遊戲、操作時得一直看得到工具列的介面列為不必重排的例外）與 1.4.4、Xbox 指引 101 管不到的地方、缺口。
- `CLAUDE.md`：DAILY 的範圍到〈二百六十五〉；「字級設定」一條加上最小的手機擺不下時的規矩（四周的介面只放大到擺得下的那一級、說話與紙籤照選的、新加浮在畫面裡讀卻放在 `#hud` 裡的照 `--fs-text`）。
- `GAME_VER` v0.10.103。

## v0.9.186 手機版五維直排：一條疊一條、名字與數寫在條上；衣甲兩欄排在五維右邊（2026-12-04 使用者：「手機版五維縱向排列」；合進 `main` 是 v0.10.104，main 的 `docs/DAILY.md`〈二百六十六〉）
- **五維直排**（`style.css` 最後那段；觸控的三種排法都改：手機橫拿 `@media (max-height: 500px)`、直拿轉橫 `html.rot`、平板 `@media (pointer: coarse) and (min-height: 501px) and (min-width: 561px)`）：`#vitals` 排成一欄（`flex-direction: column`，間距 5 點 × 字級），每條橫躺，照現在的數由左往右填色（`.bar > div` 寬 `(100% − 6px) × --p`）、刻度照舊四段（直的三道）；名字與數寫在條上、同一行（「命 100」；上限不是一百時「力(115) 94」；熱接在暖的數後面）。數包在 `.vn` 裡（`game.js` 的 `VT()`），固定三位寬（1.75em、靠右）：一百掉到九十九時條不變窄，衣甲也不跟著動。字照舊 13 點起跳（26 點 × zoom .5），跟著字級放大。電腦照舊五條直條並排、名字與數在底下。
- **衣甲兩欄排在五維右邊、底邊對齊**：`#worn` 的兩列各自直排（`.wornrow` 改 `flex-direction: column`），`#wornwrap` 左邊是五維的右邊再 6 點（`--vit-w`），頂往下挪到跟五維的底邊對齊（`--worn-dy`）——頂上讓給狀態列：字放大時狀態列折成兩行、往下長到 62 點左右，衣甲頂在 56 點會被蓋到（直拿轉橫的 SE 中文 130%、SE 二三代英文 130% 量到過）。`game.js` 的 `placeWorn()` 量五維多寬多高（`getComputedStyle` 的寬高，是五維自己的點數；衣甲跟它一樣 zoom .5），變了才寫；HUD 重畫時與 `src/fit.js` 的 `measure()` 開頭各叫一次——試字級時 `#hud` 的 `--fs` 剛換、HUD 還沒重畫，不先擺好，排版器會照舊的位置量（SE 一代英文選 130% 試 115% 時就這樣多算 423 點、一路降到 100%）。玩家在「調整介面」挪過的衣甲照玩家的位置（行內樣式蓋過去）。
- **英文的數跟名字一樣大**：英文那條 `#vitals .bar span`（13 點）會連 `.vn` 一起縮成一半，`.vn` 改成照名字的字級（`font-size: inherit`）。
- **量起來**（SE 一代橫拿）：印底下這一欄原本五條連底下那行字到 152 點、衣甲一列在 170–197，左右 5–156 點（英文 5–181）；直排後 100% 五維到 154、衣甲排在旁邊，整欄 12–120 點（英文 12–141），115% 到 166、130%（擺得下的畫面）到 179。填色最長從 60 點（直條）變成 50 點（中文；英文 72）。四種手機（SE 一代、直拿轉橫的 SE、折疊機外螢幕 788×308、844×390）× 中英日 × 100／115／130%、十顆情境鈕全亮滿囊，都不相壓、不出畫面；平板 950×590 也一樣。字級封頂：SE 一代英文選 115% 現在照 115%（原本放到 100%），選 130% 放到 115%（原本 100%）；中文日文照舊 130% 放到 115%。
- **測試**：v0.9.186 兩項（觸控四種畫面：五維一條疊一條、名字與數同一行在條上、13 點以上、填色是橫的、衣甲在右邊底邊對齊、換字級跟著挪；電腦照舊並排、「力(115)」在上「45」在下）；v0.9.185 暫停面板那一句：英文 115% 在 SE 一代擺得下了，選 115% 時不封頂、沒那一句（擺不下時照舊寫 115%）。
- `GAME_VER` v0.9.186。

## v0.10.104 合進第一章 v0.9.186：手機版五維直排（2026-12-04 使用者：「手機版五維縱向排列」，`docs/DAILY.md`〈二百六十六〉）
- **合進第一章 v0.9.186**（見上一節）：觸控的介面（手機橫拿、直拿轉橫、平板）五維一條疊一條、名字與數寫在條上同一行；衣甲兩欄排在五維右邊、底邊對齊（`game.js` 的 `placeWorn()`、`--vit-w`／`--worn-dy`；`src/fit.js` 的 `measure()` 先擺好再量）；英文的數跟名字一樣大。紙背也一樣（五維與衣甲是同一份介面）。
- `docs/DAILY.md`〈二百六十六〉：使用者看精簡介面樣稿時定的方向、量到的（左上那一欄矮了窄了、SE 一代英文從 100% 放到 115%）、讀數的出處（Cleveland 與 McGill 1984、Heer 與 Bostock 2010）與它們管不到的地方、缺口。
- `CLAUDE.md`：DAILY 的範圍到〈二百六十六〉；多一條「手機版五維直排」。
- `GAME_VER` v0.10.104。

## v0.9.187 字級收尾：起始頁也有字級；沒寫字級的字也跟著放大；130% 下逐一量不常開的面板與小框（2026-12-04 使用者：「好的」——接〈二百六十四〉的缺口與上一回的建議：甲「起始頁也放一排字級」、130% 下把不常開的小框逐一量一遍；合進 `main` 是 v0.10.105，main 的 `docs/DAILY.md`〈二百六十七〉）

- **起始頁的字級（甲）**：電腦上放在右上角、聲音開關的下一行（`#start-text-row`，字擺在三顆鈕上面）——那裡在字標旁邊，本來就空著，起始頁不加高；手機（900 點以下寬或 640 點以下高）收起這一份，改用最下一行那一份（`#start-text-row-foot`，跟「文字」那一排一樣橫著），手機的起始頁本來就要捲。兩份跟暫停面板那一排是同一個設定（`src/textsize.js` 的 `rows()` 一次畫三排）。原本說好放在「文字」那一排旁邊，量下來英文日文那一行本來就滿了（v0.9.137 聲音開關挪到右上角也是同一個原因），放進去要多折一行，1152×648（筆電上的瀏覽器常見）英文日文 100% 就得捲 48–56 點。說明寫在鈕的提示上（中英日，「按 Esc」「press Esc」「Esc で」）。
- **沒寫字級的字原本不跟著放大**：字級是載入時把樣式表裡的點數乘上 `--fs`，可是沒寫字級、吃瀏覽器預設 16 點的字不在樣式表裡，放大到 130% 還是 16 點——起始頁的「難度」「文字」、暫停面板的「鍵位」、製作欄的力那一行與「合上」、大地圖上面那一行都是。`style.css` 把預設寫成點數（`body` 一條、`#hud` 與浮著讀的三塊一條），`textsize.js` 才改寫得到；`#hud` 照封頂那一級，`#toasts`、`#marks`、`#achpops` 照選的（跟 `--fs` 那兩條一樣）。固定大小的框（觸控鈕、格子、紅印、魂環、珠）裡的字量過沒被帶大。
- **四條樣式的簡寫後面又寫了字重或字形**（「吐槽」「存檔」那兩個字、製作欄說明的「更好」、題字的朱印）：簡寫裡有 `var()` 時，後面再補一條長寫，瀏覽器就讀不出整條簡寫，`textsize.js` 改寫不到，字不放大。拿掉多餘的長寫（簡寫本來就把字重、字形設回 normal）。
- **起始頁放大不捲**（原本英文日文 115% 在 1280×720 要捲 44–67 點、130% 要捲 177–198 點，「落筆」被切掉；Steam Deck 1280×800 預設 130% 時英文日文要捲 107–128 點）：字放大時面板跟著放寬（`max-width` 860 點 × 字級，放寬到畫面寬為止），換行的地方照舊；641–800 點高時標誌小一點（115%、130% 112 點），641–700 點高再小（100% 112 點、115%／130% 92 點；1152×648 英文日文 100% 原本就要捲 10–18 點，一併修好），1024 寬放不到那麼寬時 130% 也 92 點；字放大時最下一行的按鍵一覽收起來（生存之道裡有）、幾段之間收一點。生存之道那本書、成就的印、龍虎榜是固定大小的框，字不跟著放大（原本 130% 時中文「成就」擠成「就成」、龍虎榜的字散掉、「生存之道」的簽條掉出書外）。量起來 1280×720、1366×768、1280×800、1152×648、1024×768、1920×1080 × 中英日 × 100／115／130% 都不用捲；1024×600（640 點以下高，跟手機一樣是會捲的版面）日文 130% 要捲 47 點，「落筆」看得到。
- **面板照字級放寬**：字放大了面板還是原本的寬，一行放的字少、折的行多，高度不只多三成（130% 時要捲的多出 100% 的一倍以上：電腦英文的窯 261 → 508 點、下一步 123 → 380 點）。各種面板的寬度上限乘上字級（`.panel` 860 點、製作欄 1000、讀物 760、櫃 820、取名一類 560、灶窯鼎符紙船艙 640、教程 540、存檔 920、手柄的兩頁 640／760、英文的取名 1040、龍虎榜 640、下一步 640、改鍵 760），畫面夠寬時折行跟 100% 一樣；手機本來就撐滿畫面，不變。起始頁原本另寫的那一條（115%、130% 放寬）併進來。說話、問答、警告這些貼著東西的小框照舊（它們照實際高度分頁，擺法另有規矩）。
- **面板裡自己會捲的那一塊照字級留高**：見聞錄、農書、成就、龍虎榜、製作欄的清單、大地圖原本照「畫面高減掉固定點數」定高，那段點數是 100% 時標題、頁籤、按鈕的高；字放大了它們變高，整個面板外面又多捲一段，「合上」被擠出畫面（130% 時 720p 的見聞錄多捲 65 點）。減掉的那段乘上字級（下限 8em）。電腦與 Steam Deck（畫面高過 500 點）上字放大時，改鍵、農書、見聞錄、成就、龍虎榜排成一欄、那一塊吃剩下的高（英文的頁籤折成兩行，照點數估的不夠：見聞錄成就頁原本 130% 還多捲 65 點），一個框只捲一處；「合上」照舊靠左、不撐滿（`align-self: flex-start`）。
- **手機上一個框只捲一處**：手機（畫面矮於 500 點、直拿轉橫）上見聞錄、農書、成就、龍虎榜原本外框捲、裡面那一塊又捲一層（100% 也這樣；SE 一代 130% 的農書外框捲 234 點、裡面再捲），那一塊在手機上不自己捲、整個面板一起捲。製作欄的清單照舊（左邊的類別要留在上面）。
- **手機的改鍵說明壓到「還原這一套」**：手機上改鍵排成一欄、清單吃剩下的高；說明那一行寫了最矮一行半，排成一欄時被壓到一行半，英文日文折成兩行時第二行疊到「還原這一套」上（SE 一代、直拿轉橫的 SE，130% 量到；100% 時折不到兩行才沒露出來）。說明、上面兩排、下面的鈕不縮（`flex-shrink: 0`），只縮清單。
- **手柄的右搖桿捲得到面板裡那一塊**（`src/pad.js` 的 `scrollPanel()`）：右搖桿原本只捲外框，面板裡自己會捲的那一塊（見聞錄的字、成就、農書、龍虎榜，沒有可以停的鈕）捲不到——100% 時見聞錄外框只捲得動 39 點，裡面一千多點的字手柄看不到；字放大以後那幾個面板外框不捲，Steam Deck 沒選過就是 130%。改成照順序挑還捲得動的：手柄框停在的那一塊 → 外框 → 看得到、最大的那一塊。
- **手機的製作欄不橫捲**：手機上排成一欄時清單是「靠左、照內容寬」，照最寬那一列撐開、撐出面板；製作欄「放不下就換排法」（`craftFit()`）量的是清單自己有沒有溢出，撐寬了就量不到——SE 一代英文日文 130% 要橫捲 83–90 點，英文 100% 也多 6 點。清單改成貼著面板寬（`align-self: stretch; min-width: 0`），放不下就照舊換兩欄、說明收起。
- **量到但不是問題的**：暫停面板的「暫停」、倒下的「墨盡」這種大標題，行框貼到下一行但字沒壓到；生存之道收起來的目錄；320 點高的手機上狀態列只排一行、超出的打省略號（v0.9.143 起就這樣）；鼎、窯、船艙、下一步這種一長串的面板 130% 時還是要捲（放寬以後少捲一截，見上；面板本來就能捲，「合上」與手柄的右搖桿都捲得到）。
- **補穩一項測試**：v0.9.129 鍵盤引路「走幾步」：那一頁沒帶世界種子，每回是隨機的島，身旁剛好有樹、水擋著時原本那六下走不滿四格，引路停在「走」，後面一串跟著掉，再去點「下一頁」等三十秒逾時，整段起始頁的測試就停了（v0.9.186 上正式庫第一輪就是這樣）。改成一直走到引路換下一步為止，最多十六下、四個方向輪著走。
- **測試**：冒煙測試多六項（v0.9.187）：起始頁的字級（電腦右上角、不壓字標與聲音、點 130% 記下、沒寫字級的字與「吐槽」放大 1.3 倍、書印榜不變、面板放寬不捲；手機在最下一行；中英日的名字）；起始頁放大不捲（英文日文 130% 在 1280×720 與 1280×800、1152×648 的 100／115／130%、1024×768 日文 130%）；遊戲裡沒寫字級的字放大、130% 時見聞錄農書製作欄大地圖改鍵外面不多捲且「合上」在畫面裡（中英），下一步的面板 130% 寬 1.3 倍；見聞錄成就頁 130% 外框不捲、只捲那一塊、「合上」不撐滿、手柄右搖桿捲得動那一塊（中英）；SE 一代製作欄不橫捲（英文日文 130%、英文 100%）；手機 130%（SE 一代英文日文、直拿轉橫的英文）改鍵說明不壓「還原這一套」、見聞錄與農書整個面板一起捲。
- **改一項舊測試**：v0.9.184 製作欄那一項原本要 130% 的筆電上英文把說明挪到下一行；面板放寬以後一整列擺得下（照 100% 的五欄排、不橫捲），改成驗這個，挪到下一行那一級改由手機橫拿的英文 100% 驗、兩欄那一級照舊由同一支手機 130% 驗。
- `GAME_VER` v0.9.187。

## v0.9.188 生存之道檢索認相近說法；專題的大類改用兩個字（2026-12-05 使用者：「生存之道也要優化查詢模式，查詢要增加相似相近關鍵詞，比如每個種類每個名詞都建議多加一兩個相近關鍵詞，讓玩家不至於沒輸入進完整正確的關鍵詞就無法獲取教程。」「生存之道的幾大種類的中文分類也要優化 盡量用兩個字而不是一個字」；合進 `main` 是 v0.10.106，main 的 `docs/DAILY.md`〈二百六十八〉）
- **相近詞表** `HELP_SYN`（`src/game.js`，中英日各一份，約一百二十組）：一組是同一件事的幾種說法，第一個是生存之道用的詞（命 血 生命 血量 HP……、小屋 房子 房屋 家……、魄 鬼 幽靈……、存檔 保存 存遊戲 讀檔……）；中文、日文空白隔開，英文逗號隔開（hit points、fast travel 這類詞組不拆，打的時候空白隔開也併回一個詞）。中文照繁體寫，比對前都轉簡體，簡體打也認得。後面的內容（魔王、神兵、傳送、鮫人、龍虎榜……）的相近詞另放 `HELP_LATE.syn`。
- **專題多加的說法**：`HELP_TOPICS` 的大類、細類多一欄 `a`（中、英、日各一串，例如入門＝新手 教學 開始 玩法、田事＝種田 耕種 農田 種地）；後面內容的那幾類寫 `la: HELP_LATE.a.*`。每一條帶著它所屬大類、細類的名字與這些說法（`Help.tags()`），打大類的名字（生產、戰鬥）就列出那一類的條目。
- **怎麼找**（`Help.plan()`、`Help.tiers()`）：一個詞照幾層找，哪一層先找得到條目就用那一層，幾個詞都要有（同原本）：①打的字，加上同一組的相近詞；②拿掉問句裡的字再找（`Help.FILL`：怎麼、如何、哪裡有、嗎……；英文 how、to、the……整個字拿掉；日文 どうやって、作り方……，かまどの拿掉「の」是因為剩下的「かまど」認得）；③打的字裡包著哪幾組的詞（蓋房子 → 放、小屋），幾組都要有；④那幾組有一組就算；⑤縮短（中日文至少留三分之二、兩個字；英文去掉字尾、留四個字母以上）。打的字照舊比全文；相近詞先只比標題與提要（每組第一個詞只比標題），那一層找不到才比全文——不然「房子」會把提到小屋的十幾條都拉出來；單一個漢字的相近詞（命、取、灶）一律只比標題；英文的相近詞照整個字比（可帶 s、es、ed、ing，hp 不配到 ship）。幾個詞各自找得到、合起來沒有時，相近詞放寬到全文再試。專題的字只給打的字比（一樣，或兩個字以上、英文三個字母以上的一部分），相近詞不比，免得「撿」經「收集」配到收藏那一類。
- **畫底色與件數**：相近詞也畫底色（單一個漢字的只畫在標題上）；找到的條目裡有不是照打的字找到的，件數後面寫「（含相近詞）」「(incl. related)」「（近い言葉も）」（前面照舊是「找到 N 條」「N entries found」「N件見つかった」）。量過最小的手機（SE 一代橫拿、直拿轉橫）中英日 130%，檢索框還留 247 點以上、件數不出框。
- **按 Enter 跳到標題最對得上的那一條**（`Help.best()`）：標題就是那個詞 > 標題裡有生存之道用的詞（每組第一個）> 有打的字 > 有其餘的相近詞，一樣就照順序；原本跳到第一條（「房子」找到九條，小屋排第七）。房子 → 小屋、鬼 → 魄、house → Small rooms（標題是片語，不跳到先出現的 Every house has its use）。找到的條目照舊照生存之道的順序排。
- **檢索框的例子**換成平常的說法：船、血、房子／boat, hp, house／船、体力、家。
- **專題的大類用兩個字**（使用者要的）：入門、身體、戰鬥、魔王、器物、生產、居所、天時、行旅、閒情（原本一個字：入、身、兵、魔、器、產、居、天、行、閒）；卡片左欄放寬到 66 點、字 30 點；名字就是那兩個字的（生產、居所、行旅、閒情）不再寫一次，細類在兩個字旁邊上下置中（`.tcard.one`）。
- **載入先後**：i18n.js 比 game.js 晚載入。轉簡體的還沒來時建的專題表、相近詞、條目的專題字都不留，等它來了重算（`zhIdx()`、`rings()`、`hay()` 照「轉不轉得了」記著）。寫的時候一度在開局就建了專題表，鍵沒轉簡體，膽氣、製作、漁、茶與蠶、字民與村、曆與節氣、節令與觀天幾個細類從專題卡上不見了，截圖對照才看出來。
- **試玩**：`HELP_LATE` 整張的字一個不留（`scripts/demo/cut.mjs` 新的 `DROP_TABLES`；`build.mjs` 的 `drop` 區比別的區先認，表裡成對的 zh／en／ja 欄不另算）；`?demo=1` 照原始碼跑時也不用它（`SERVER.demo`）。島與傳送那一細類試玩叫島與腳程，多加的說法分兩半：島嶼 跑 趕路 腳程（試玩也有）、快速移動 傳送點 瞬移（後面）。
- **測試**：冒煙測試多四項（v0.9.188）：中文十六種打法都找到該找的那一條並寫「含相近詞」（血、HP、房子、蓋房子、牆、怎麼睡覺、鬼、復活、存遊戲、簡單、打鐵、哪裡有鐵、燒陶、釣魚、去釣魚、火炬），鬼只找到魄、存遊戲與簡單不超過三條，簡體打也認得，照打的字就找得到的不寫「含相近詞」；打大類的名字列出那一類的條目、亂打照舊找不到、房子畫出小屋的底色、按 Enter 跳到標題對得上的那一條（房子 → 小屋、鬼 → 魄、存遊戲 → 存檔、灶 柴架 → 灶）；英文（hp、hit points、house、armor、how to sleep、teleport、fishes；hp 不超過四條；house 按 Enter 跳到 Small rooms）與日文（体力、スクショ、幽霊、かまどの作り方、寝る）；十張專題卡都是兩個字、擺得下、生產那張不重寫名字。試玩冒煙測試多一項：試玩的相近詞沒有後面那張（快速移動、首領、排行榜找不到），房子照樣找到小屋。改一項舊測試：v0.9.8「灶 柴架」原本要每一條都有「灶」字；現在「灶」也找所屬專題（灶、鼎、窯）的條目，改成每一條都有「柴架」、灶那一條在裡面。
- `GAME_VER` v0.9.188。

## v0.10.105 合進第一章 v0.9.187：字級收尾；紙背守紙那一條 130% 時讓開兩邊的介面（2026-12-04 使用者：「好的」——〈二百六十四〉的缺口；`docs/DAILY.md`〈二百六十七〉）
- 第一章的部分見上面 v0.9.187。
- **紙背守紙那一條**（`ch2/back.js` 的 `flipFit()`、`FLIP_AVOID`）：只佔中間的空檔——兩邊讓開左邊的五維、衣甲、紅印與右上的小地圖、魂環、那排鈕（照那一條實際的高度看哪些擋著，量兩三回到寬度不再變），放不下就換行；換到三行以上（最小的手機 130%）就只留紅字那一段（翻了幾成、剪了幾股、握力或他鬆手了），怎麼守收起來（`#flipbar.nohow`；生存之道「守紙」那一條有）。每半息最多量一次。原本手機 100% 就壓到五維、衣甲與小地圖（SE 一代、直拿轉橫），電腦英文 130% 寬到 1100 點、壓到五維與小地圖；130% 時又疊到「下一步」的鈕上——它離「下一步」多遠也照字級放大（`style.css` 四處 `top: calc(var(--next-top) + N px × var(--fs, 1))`）。
- **三種結局的畫面 130%**：量過（電腦、Steam Deck、SE 一代、直拿轉橫 × 中英日 × 100／130%，翻、斷、透各演一遍），字都在畫面裡、不小於 13 點。英文的副題（Turned over、Severed）框是整行寬、開場放大 1.08 倍，框出了畫面但字沒有，不用改。
- **測試**：冒煙測試多一項（v0.10.105）：守紙那一條在 1280×720 英文 130%、中文 100%，SE 一代中文 100%、英文 130% 都不壓五維、衣甲、小地圖、魂環、那排鈕與「下一步」，在畫面裡；SE 一代 130% 只留紅字那一段、不超過三行。
- 跟 v0.10.106 一起合進 `main`，`GAME_VER` 直接是 v0.10.106。

## v0.10.106 合進第一章 v0.9.188：生存之道檢索認相近說法、專題的大類用兩個字；紙背那一段也一樣（2026-12-05 使用者：「生存之道也要優化查詢模式，查詢要增加相似相近關鍵詞……」「生存之道的幾大種類的中文分類也要優化 盡量用兩個字而不是一個字」；`docs/DAILY.md`〈二百六十八〉）
- 第一章的部分見上面 v0.9.188。
- **紙背那一段的相近詞**（`ch2/help.js` 的 `SYN`，中英日各十七組；`Help.rings()` 在第二章插進去以後一起用）：紙背 背面 地下 地底 幽都 第二章、燈帽 頭燈、低頭看紙 墨痕 指路 迷路、黃獸 帶路、螢囊 螢火蟲、若木之根 根路 樹根、明與網目 瞬移、四維 繫維、噎鳴與交情 好感 信任、四凶 窮奇 檮杌 饕餮 渾敦、守紙 剪繩 說動、結局 破關 最後一戰……；英文 underground、headlamp、teleport……，日文 地下、ホタル、テレポート……。**不寫后土、句龍、共工之子**：識破以前檢索也不能把「土正」跟「后土」連起來（〈一百九十五〉；說明裡的名字照舊在 `.hou-name` 裡照識破了沒有換），根下的人那一組只寫土正。
- **紙背的細類多加的說法**（`SUBS` 的 `a`）：下去與看見＝下去 地縫 看見 照明、四凶＝魔王 大魔王 頭目 首領 BOSS……；大類多一串（背面 地下 地底 幽都 第二章）。
- **紙背那一類的卡片叫「紙背」**（原本一個「幽」字）：名字就是這兩個字，卡上不再寫一次。
- **測試**：冒煙測試多一項（v0.10.106）：紙背那一段中英日都找得到（地下 → 紙背、頭燈 → 紙背的燈帽、樹根 → 若木之根、螢火蟲 → 螢囊；underground、headlamp；地下、ホタル），卡片叫紙背，相近詞與多加的說法裡沒有后土、句龍、共工之子。
- `GAME_VER` v0.10.106。

## v0.9.189 生存之道：專題也能檢索、結果照貼切排、本作沒有的東西先說；字級加 80%、90%；視角多一級「稍低」（2026-12-05 使用者：「生存之道默認點進去就是專題，專題部分也要加入檢索，檢索結果同'檢索'模式，這個部分美術ui需要優化」「1 可能要增加關於一些'玩家可能會問但是遊戲內不存在的物品和機制，比如錢'這些物品不存在的解釋，比如'本作用不到'錢'喔」「2 暫時不要寄過來，按照 1 的解決方式」「3 可能需要按照貼切順序（例如出現頻率）來排」「4 要的」「5 能接受，但是整個遊戲需要增加 90% 和 80% 字體大小的選項，視野高度增加 85% 的選項」；合進 `main` 是 v0.10.107，main 的 `docs/DAILY.md`〈二百六十九〉）
- **預設專題**（`Help.storedMode()`）：沒選過的人打開生存之道是專題；選過的照這台機器記的（`xieyi.helpmode`，`search` 是全書）。
- **專題也有檢索框**：頂上那一條左邊是圓角的框（放大鏡＋字，`label.hq`），右邊「專題｜全書」（原本叫「檢索｜專題」：兩邊都能檢索了，差別只在框空著時看專題卡還是整本書；鍵照舊 `topics`／`search`）。框裡有字就列結果（兩邊一樣），清掉回到原本看的那一層專題或整本書；檢索框外按 Esc 先清掉檢索（`find('')`），再按才照舊退一層或關上；按 / 跳到檢索框不再換模式。
- **結果照貼切排**（`Help.score()`）：找到的條目搬進結果欄 `#help-list`（原處留一個註解節點當記號，`unrank()` 放回去），每條上頭小字寫它在哪一段（`data-sec`）。每個詞的分數：標題就是那個詞 200（相近詞 160）> 標題裡有 120／100／80（生存之道用的詞／打的字／其餘相近詞）> 提要裡有 40／36／28 > 所屬專題的名字 20，加上內文出現幾次（打的字一次 3、生存之道用的詞 2、其餘 1，最多 15）；標題、提要、所屬專題對上的排前面，只在內文提到的排後面、隔一條「內文提到的」。按 Enter 跳到排第一的那一條（`best()`）。件數後面寫「最貼切的在前」。
- **相近詞也比全文**（`Help.alt()`／`hit()`／`tiers()`）：原本相近詞先只比標題與提要，怕「房子」把提到小屋的十幾條都找出來；現在照貼切排，就都列出來——打「鬼」，魄排第一，內文提到魄的跟在後面。單一個漢字的相近詞只比標題（打「撿」不拉出內文有「拾」「挖」的每一條），但每組第一個詞（生存之道用的那個：魄、命）照比全文。不再分「只比標題與提要」「也比全文」兩層（`plan()` 拿掉放寬那一步）。
- **本作沒有的東西**（`HELP_NONE`、`Help.noneFor()`／`noneText()`、`#help-none`）：打到錢（金錢、賺錢、買、賣、商店、交易……）、多人連線、坐騎、跳、法術、槍與火藥、電、婚嫁、二樓，結果上頭先擱一張小籤（紅底「無」字）說本作沒有、該怎麼辦，例如「本作用不到「錢」喔：沒有買賣，也沒有商店，要的東西都靠自己採、自己做。」找得到的條目照舊列在底下；一條也沒有時不寫「沒找到」。比法：跟打的字（拿掉怎麼、哪裡）一樣，或打的字裡包著兩個字以上的那個詞；英文照整個字比（coins 也算 coin）。列之前先對過遊戲裡真的沒有：鷹馴得了（寵物不列）、彈弓算弓、階算樓梯；英文不列 mount（Mount Buzhou）、store（櫃裡存東西）。後面的內容才說得出的半句（龍虎榜、神兵與丹）放 `HELP_LATE.none`，試玩整張剪掉。使用者說「暫時不要寄過來」：不記玩家打了找不到的字。
- **字級加 80%、90%**（`src/textsize.js` 的 `SIZES`）：使用者要的兩級縮小。13 點的下限是 100% 的；玩家自己選小的就照選的縮。最小的手機擺不下時的封頂（`hud()`、`src/fit.js` 的 `capCheck()`／`lower()`）只管放大的那幾級，不封到 100% 以下。說明改成「只改字的大小」。起始頁右上角那一塊（電腦上字標旁邊）放五顆會壓到字標，改成「−　100%　＋」一次換一級（`stepper()`）；手機最下一行、暫停面板照舊五顆。
- **視角多一級「稍低」**（`src/layout.js` 的 `VIEWS`）：鏡頭高度是標準的 85%（一格放大 1/0.85 ≈ 1.1765 倍，看到的範圍是標準的 85%），排在低（80%）與標準之間；暫停面板那一句寫著現在這一級的鏡頭高度（`#pause-view-note`）。
- **測試**：冒煙測試多五項（v0.9.189）：沒選過是專題、專題裡打字列出跟全書一樣的結果（房子 → 小屋排第一、每條寫著哪一段）、清掉條目都放回原處；鬼 → 魄排第一、內文提到魄的也列出來並隔一條「內文提到的」，HP、打鐵、燒陶、怎麼睡覺、釣魚、灶 柴架排第一的都對；本作沒有的東西中英日都有小籤、船、跳過、電腦、金屬、mount、金属不誤報、Esc 先清檢索；字級 80%、90% 字縮成 0.8、0.9 倍、最小的手機不封頂；視角稍低一格 47 點。改了的舊項：v0.9.119（專題也有檢索框）、v0.9.188（「緊」改成排第一的是對的那一條）、v0.9.8（結果在結果欄裡）、v0.9.98（日文那一份先換到全書）、v0.9.184／v0.9.187（字級五顆、起始頁右上角是 − ＋）、v0.9.158（視角五級）。試玩冒煙測試多一項：本作沒有的小籤照出、不提後面的內容、房子 → 小屋。
- `GAME_VER` v0.9.189。

## v0.9.190 畫風搬進遊戲：宣紙水墨、地形淡彩、起始頁兩步、左上五個圈環＋六甲一張紙籤、印擱左下角、右下難度與存檔、暫停面板分頁、英文的命寫 HP、初見名籤點了就收（2026-12-05 使用者：「6 都要搬」——接〈二百六十八〉之後問的「畫風試做裡的改動要不要搬進正式遊戲」；試做時一路挑定的見分支 `claude/xieyi-style-demo` 的提交與 main 的 `docs/DAILY.md`〈二百七十〉；合進 `main` 是 v0.10.107）
- **搬法**：把分支 `claude/xieyi-style-demo`（2026-12-04／05 的十次試做）整個合進來，再把「試做」的部分拿掉。`src/style-demo.js` 改名 `src/look.js`、`src/style-demo-bg.js` 改名 `src/start-bg.js`（`window.XIEYI_STYLE`、`html.sd`／`sd-start`／`sd-ring` 這些名字照舊，舊設定的鍵 `xieyi.sdwash`、`xieyi.sdshot`、`xieyi.sdppage` 也照舊）。
- **拿掉的**：試做用來比較的開關——畫風「試做／原本」、五維「圈環／直條／橫條」、印「左下／不要／小印／落款／原樣」：一律是挑定的那一種（`XIEYI_STYLE` 的 `on: true`、`vmode: 'ring'`、`seal: 'bl'`；`xieyi.sd`、`xieyi.sdvit`、`xieyi.sdseal2` 不再讀）。
- **留下的玩家偏好**：淡彩 開／關（暫停面板設定頁「畫風」那一組、起始頁最下一行）、截圖蓋印 開／關（截圖左下角一方小朱印，跟畫面上那方一樣）。
- **搬進來的樣子**（試做時使用者一路挑的）：
  - 宣紙紋理（多纖維、極淡的深淺）、地形淡彩（樹林、水、山、田、雪、沼淡淡上色；草地沙石照舊是紙）、草沙礫路淡一點；介面換成細墨線紙籤、礦物色命條、灰字加深；介面照視窗高度放大（`--hudz`，830 點以上、最多 1.3 倍）。
  - 起始頁兩步：海上那張水墨鋪滿、左邊一層紙寫字；先只有選單（繼續遊戲、新的一局、存檔、生存之道、成就、龍虎榜），點「新的一局」才攤開難度、種子、落筆；還沒有存檔時直接攤開。吐槽挪到右上角；最下一行是文字、字級、手柄、聲音、淡彩。
  - 左上角（電腦）：五維是一排五個圈環（字在圈心、數在圈下，圈照比例走、留四道刻度縫，不到五成、四分之一照舊閃），底下接六甲（3×2 格）、身上的數四行、山海衣開關，接成一張 L 形的紙籤。觸控照舊是 v0.9.186 的五維直排。
  - 紅印擱左下角（像畫上的壓角章），墨畫在右、蒼生在左。
  - 右上那四顆鈕（暫停、地圖、農書、吐槽）併到四顆珠正上方成一塊（`#sd-dock`）；「放大地圖」在這一塊裡寫「地圖」。
  - 右下角一張小籤（`#sd-save`）：難度與四級裡第幾級、自動存檔的時刻、存檔點是哪一格。
  - 「下一步」鈕直接寫出最建議的那一步；底下那排按鍵說明平常收起，一顆小鈕攤開，引路教著的時候照舊攤開。
  - 暫停面板「一 中卡分頁」：左欄繼續、存到／設定／難度、生存之道、引路、回到主頁；右邊放選中的那一頁（打開停在上次那一頁，第一次是存到）；設定分畫面、聲音、操作、畫風四組，每行只留名字與開關，說明收到最底下一列；手柄 L1／R1 換頁。
  - 初見名籤點一下就收；題字的事發處就是「人」站的那一格時不圈「人」。
  - 英文的命由 Life 改寫 HP（生靈與船的命、魔王說明、生存之道與提要、各種訊息約一百二十處；習語與衣甲物件的「壽命」照舊）；生存之道的英文相近詞第一個改成 hp。
  - 宗師那句暗示改說實在的：「另有一枚金色的成就」。
- **搬進來才看到的**：指著命條的狀態紙籤（`tickMarks()` 的狀態類那一段）原本只試「右、左、下、上」四處；圈環卡比五條直條寬，右邊正對「下一步」、底下左半是六甲，四處都碰到介面，結果挑了「上」——被夾回畫面時壓回卡上、蓋住自己指的那一圈。改成兩旁也試往上下挪（每 16 點、三格）、上下也試往左右挪（每 24 點、十二格），挪多少照點數加一點成本；蓋住它指的那一塊（`A`）重扣（5 級）。1280×720 時擺在卡的右邊、跟卡頂齊，朱線橫過去連到那一圈。
- **起始頁的 Enter 照舊**：試做時起始頁只露著選單、按 Enter 是先攤開「新的一局」；搬進來才發現有存檔的人按 Enter 就不再「繼續遊戲」（v0.9.62 起的老規矩，冒煙測試的龍虎榜那段也靠它）。改回：有「繼續遊戲」就接著玩，沒有存檔時那張本來就攤著、Enter 是落筆；攤開時 Esc 照舊收起（`src/look.js` 的 `startPage()`）。
- **引路框撐成半個畫面高**：畫風那條 `html.sd:not(.rot) #tut { bottom: … }` 的權重比 `#tut.tut-at { bottom: auto }` 高，引路框貼著東西擺時（上緣由 `tut.js` 寫）上下一起釘住，撐到 560 點、蓋住人。改成只在沒貼著擺時（`#tut:not(.tut-at)`）釘底邊。
- **起始頁在英日文、字級放大、較小的視窗會捲**（v0.9.187 定的「起始頁放大不捲」）：起始頁照 1920×1080 排、整塊縮放（`--sdz`，最小 0.8），英文日文 130% 在 1280×720、1152×648 這類視窗多出 14–130 點要捲。`src/look.js` 加 `fitStart()`：從視窗算出的那一級往下縮，縮到最小的字（17 點）還有 13 點為止（字級選了 80%、90% 的照 100% 算），開合「新的一局」、換語言、每 0.7 息都再量；窄的畫面（手機）照舊可以捲。
- **起始頁「說給開發的人聽」12 點**：吐槽那一句寫 15 點、整頁縮 0.8 只剩 12 點，改 17 點（縮了 13.6）。
- **手機上「下一步」鈕寫出整句建議會撐寬**，最小的手機（直拿轉橫的 SE）碰到衣甲：觸控與轉橫時照舊只寫「下一步」，點開就看得到建議。
- **調整介面時按鍵說明照樣攤開**：新版面平常收起按鍵說明，調整介面時框不到它；加 `html.layedit` 時照樣顯示（它是能挪、能藏的一塊）。
- **冒煙測試**：測試開頭包一層——點、填、聚焦「新的一局」那張卡（難度、種子、衝榜、落筆）之前，卡收著就先點「新的一局」；要點的東西在暫停面板另一頁，就先點左欄那一頁（照玩家的按法）。起始頁的語言鈕限定在 `#start` 裡（設定頁也有一組同名、藏著的），暫停面板換語言改點設定頁那一排，觸控開關改點「開／關」兩格；起始頁字級那一段改量最下一行（電腦、手機都在那裡，右上角那一排收起來）；生存之道那冊書、存檔那疊紙改認選單那一欄。
- **冒煙測試**：八項量的是舊版面，要求照舊、換量法——上限「(115)」在圈心名字的下一行、量填色前等 0.3 息的過場走完（v0.9.150）、刻度是圈上四道縫（`repeating-conic-gradient`）、命不到四成／四分之一是整圈閃 `sd-ring-warn` 兩秒／`sd-ring-low` 一秒、語言那一排在設定頁（`#sd-langs`，舊的 `#pause-langs` 留著但藏起來，v0.9.103）、四顆珠在右上那一欄的 `#sd-dock` 裡（v0.8.22）、面板的框是十二點的淡絹、墨線在內緣、捲動的字切在那一線（v0.9.139）、起始頁的字標領著左邊那一欄、跟故事齊左（v0.9.44／v0.9.47）。
- **試玩**：`scripts/demo/help.mjs` 試玩那一份生存之道的英文 life 也換成 HP，原文改過的五條（垂釣、難度、海、湧與濤、膽氣）換雜湊；右下小籤的「難度」英文刻意不寫（Mortal Realm 已經夠寬），原本寫成 `tr('難度', '', '難易度')` 被試玩測試「中英日要嘛都有、要嘛都沒有」抓到，改成英文時不叫 `tr()`。
- **CLAUDE.md**：紅印的位置改成左下角；英文用語加「命 HP」。
- **補穩一項冒煙測試**（合進 main 跑測試時抓到；只改測試）：v0.9.179 手柄那兩項的「剛翻到最後一頁 0.3 秒內再按 A 不算數」，原本翻完先等約 0.24 秒才按第二下，畫面一慢（那一輪收尾時 16 fps）第二下按到時窗口已過，警告就被關了。改成翻完馬上按、量它離翻頁隔多久（`quickA()`）；機器忙、按到時已過了窗口的那一回不算，重開再試（最多四回），判準照舊。警告與說話框兩項都改。
- **六甲那幾格穿上東西時，耐久線壓在字上**（v0.9.190 補；合進 main 截紙背的圖才看到）：圈環版的 L 形紙籤裡，衣甲格只有 34 點高、字又置中，第二行的壽命（「180日」）、燈帽的燃料（「1000息」）正好壓在底下那條耐久／燃料紅線上，看起來像被劃掉；各種視窗、中英日、各級字級都一樣。格子加高到 38 點、字從上排起，紅線擱在最底下兩點（`style.css` 的 `html.sd.sd-ring #worn`）。冒煙測試多一項：六格都穿上，名字與壽命都在格子裡、紅線在字底下。
- **桌面版冒煙測試的字級那一項照五級量**（只改測試）：v0.9.189 字級多了 80%、90%，`desktop/smoke.mjs` 那一項還寫著暫停面板有三級，合進 ch1、main 以後 Actions「桌面版（Electron）」的 Linux、Windows 兩份都在這一項失敗（29 項過 28）；改成查那一排是 80、90、100、115、130。
- `GAME_VER` v0.9.190。

## v0.10.107 合進第一章 v0.9.189–v0.9.190：生存之道專題也能檢索、照貼切排、本作沒有的先說；字級 80%、90%；視角稍低；畫風搬進遊戲（2026-12-05 使用者：「生存之道默認點進去就是專題……」「6 都要搬」「繼續，跑完直接合進主線」；`docs/DAILY.md`〈二百六十九〉〈二百七十〉〈二百七十一〉）
- **合進來的**：第一章 v0.9.189（見上面那一節）、v0.9.190（見上面那一節，連同合進 main 時抓到的兩處補：手柄翻頁 0.3 秒防連按那兩項測試改成量時間；六甲那幾格穿上東西時耐久線壓在字上）。
- **紙背的畫法照舊**：宣紙紋理、地形淡彩、草沙礫路淡成淡墨都只畫在地上那一面——`src/render.js` 的 `makePaper(dark)` 黑紙不走 `XIEYI_STYLE.paper()`，`drawWash()` 與 `XIEYI_STYLE.light` 在 `back`（紙背）時不套；紙背的字照舊有自己的濃淡與「低頭看紙」（`lookK`）。
- **守紙那一條讓開新的左上角**：`ch2/back.js` 的 `FLIP_AVOID` 加 `#wornwrap`（L 形紙籤的下半：六甲與身上的數）、`#sd-dock`（右上四顆鈕與四顆珠合成的一塊）。
- **第二章英文的命寫 HP**：`ch2/ach.js`（魔物誌）、`ch2/back.js`、`ch2/help.js`（生存之道紙背那一段）、`ch2/hundun.js`、`ch2/kin.js` 裡指命的 life 換成 HP，共二十八處；衣甲的「壽命」（armour loses 1% of its life）照舊。
- **紙背的檢索**：`ch2/help.js` 插進來的條目在專題、全書兩邊都照 `Help.score()` 排；「本作沒有的東西」那幾句（`HELP_NONE`）兩章共用。
- **CLAUDE.md**：字級設定加 80%、90%（13 點量的是 100%）；紅印左下角；〈二百六十六〉那條改成「電腦是一排五個圈環」；英文「命 HP」；生存之道的規矩補專題也能檢索、`HELP_NONE`、不記不寄。
- **DAILY**：〈二百六十九〉（檢索與排序，附 BM25 的出處與這裡沒照做的地方）、〈二百七十〉（畫風搬進遊戲）、〈二百七十一〉（字民與交易系統的提案，等使用者定）。
- **測試**：冒煙測試 2361/2361、零報錯（第一輪 2359/2360：手柄翻頁那項在收尾 16 fps 時按晚了，改成量時間；第三輪多了六甲那一項）；不帶第二章的那一半 10/10；試玩打包掃描乾淨，試玩冒煙測試打出來的檔 37/37、原始碼 32/32。
- `GAME_VER` v0.10.107。

## v0.9.191 紙籤讓開說話框（2026-12-05 使用者：「下一版修紙籤讓開說話框」；上線那天對著 stejoy.com 跑網頁版試玩檢查時，截圖看到開局的紙籤被「要不要有人引路」的框壓住下緣；合進 `main` 是 v0.10.108，取捨見 main 的 `docs/DAILY.md`〈二百七十二〉）
- **原因**：身旁的小紙籤、名籤、題字擺的時候要讓開的介面（`markHud()`）有引路框（`#tut`）、觸控鈕、命條……，卻沒有說話框與問答小籤；開局問引路的小籤貼著你那一格（v0.9.175），開局那張長紙籤照舊擺在你右肩往上，正好擦進框的左上角。v0.9.186 起就這樣（那時蓋得更多），不是 v0.9.190 新出的。框開著時遊戲停著、紙籤不倒數，選完還讀得到全文，只是開局第一眼不好看。
- **讓開哪些框**：`MARK_BOX`——說話（`#talk`，貼著生靈、貼著那一格或置中都算）、命條警告（`#warn`）、出海、霧障、拆下的問答小籤（`#seaask`、`#fogask`、`#takeask`）、讀物（`#read`）、取名（`#namebox`）、魔王的地界（`#bossask`）、扔（`#toss`）。量的是框（`> .panel`）連同伸出框頂的紅色標題籤，外面再留四點。製作、地圖這類大面板不算（蓋滿畫面，讓也沒處讓）。
- **框比別的介面重**：身旁的紙籤擺六個位置挑一個，碰到開著的框扣 10（照蓋住多少算，別的介面扣 3）；狀態類紙籤（貼命條那種）碰到框也扣 10；題字碰到框照面積扣得比別的介面重四倍；名籤照舊找不碰任何介面的空處。手機上擠的時候，寧可擦到觸控鈕，也不壓在要讀的框上。
- **框一有動靜就重擺**：原本介面的位置半息才量一次（`MARK_HUD_MS`），框後開的話，紙籤最多要壓半息才挪；現在 `MARK_BOX` 的框開、關、擺到哪、換頁、換字（`MutationObserver`，框裡的尾巴、墨線、虛線圈那層 svg 不算）就讓這一局下一幀重量（`markBoxObs`、`markHooks()`）；遊戲停著也照樣挪（`tickMarks()` 停著也每幀擺，只是不倒數）。
- **框關了**：紙籤留在讓開以後的位置（不跳回去）；要是讓的時候擦到別的介面（手機上常見），框一關就回到原本那個空位。
- **冒煙測試**：多四項（電腦 1280×720 繁體、手機橫拿 844×390 英文、手機直拿轉橫日文、小手機 667×375 英文）——先開引路的框、再浮起開局那張長紙籤：紙籤不碰框與標題籤、在畫面裡、不蓋住你；名籤、題字也不碰框；紙籤先浮起、框後開（測試先把「剛量過」記成現在）：幾幀內就讓開、遊戲停著也挪，框關了留在原處或回到空位；出海的問答小籤也一樣。拿掉 `markBoxObs` 時「後開」那一項會失敗（關上的框還留在舊的量法裡半息，下一張紙籤去讓一個已經不在的框）。
- `GAME_VER` v0.9.191。

## v0.10.108 合進第一章 v0.9.191：紙籤讓開說話框（2026-12-05 使用者：「下一版修紙籤讓開說話框」；`docs/DAILY.md`〈二百七十二〉）
- **合進來的**：第一章 v0.9.191（見上面那一節）——`MARK_BOX` 那幾種框開著時，身旁的紙籤、名籤、題字擺在框外；框一有動靜（`markBoxObs`）下一幀就重擺。
- **第二章**：紙背沒有自己的框，后土、噎鳴、黃獸說話與地縫的問答都用同一個說話框與問答小籤，`MARK_BOX` 兩章共用；守紙那一條（`#flipbar`）本來就在要讓開的介面裡。冒煙測試多一項：下了地縫（照整章量），說話框開著時紙籤在框外、在畫面裡、不蓋住你，框後開的幾幀內就讓開（電腦、手機橫拿英文、直拿轉橫日文）。
- **DAILY**：〈二百七十二〉（怎麼來的、做法與取捨、沒做的與缺口）。
- **CLAUDE.md**：對話框那一條加「新加長在畫面裡的小框要加進 `MARK_BOX`」；DAILY 的範圍到〈二百七十二〉。
- `GAME_VER` v0.10.108。

## v0.9.192 置中的框不算要讓的（2026-12-05 使用者：「測試一下看看有沒有潛在問題」→「要的」；v0.9.191 上線後跑壓力測試找到；合進 `main` 是 v0.10.109，數據見 main 的 `docs/DAILY.md`〈二百七十二〉的補記）
- **問題**：v0.9.191 把 `MARK_BOX` 那幾種框開著時都算成紙籤要讓開的介面，連置中的框也算——說話的生靈不在畫面裡時說話框退回置中，取名、魔王的地界、扔也是置中。置中的框整個畫面蒙一層霧（`.overlay` 的半透明底與 `backdrop-filter: blur(3px)`），紙籤在底下本來就看不清，讓開沒有用；而且讓的時候四張一疊擠出畫面，`tickMarks()` 照 v0.9.181 的規矩「最舊的先淡掉」，那則提示就沒人看到。壓力測試（十種畫面×中英日×100%／130%，置中的說話框配四張紙籤）：提早淡掉的從上一版的 3 張變成 9 張。
- **改法**：`markHud()` 只收貼在畫面裡的框（說話框帶 `.scene`、問答小籤與讀物帶 `.tag`），置中的不算。同一套壓力測試提早淡掉的回到 3 張（剩下的都在 130% 的小手機上，一疊本來就比畫面高，上一版也一樣）；貼在畫面裡的框照舊讓開（一張紙籤被框蓋到 50 個情況裡 1 個，上一版 32 個）。
- **冒煙測試**：多一項——手機橫拿日文 130%、667×375 與 568×320 英文，置中的說話框開著時一次浮起四張紙籤，四張都留著、介面清單裡沒有這個框；開局問引路（貼在畫面裡）照舊算。拿掉這一行時這一項會失敗（那三種畫面各淡掉一張）。
- `GAME_VER` v0.9.192。

## v0.10.109 合進第一章 v0.9.192：置中的框不算紙籤要讓的（2026-12-05 使用者：「測試一下看看有沒有潛在問題」→「要的」；`docs/DAILY.md`〈二百七十二〉的補記）
- **合進來的**：第一章 v0.9.192（見上面那一節）——`markHud()` 只收貼在畫面裡的框（`.scene`／`.tag`），置中的不算。紙背的說話框、問答也照這一條（兩章共用 `MARK_BOX`）。
- **壓力測試**（十種畫面 × 中英日 × 100%／130% × 六種框 × 一張或四張紙籤，120 個情況，v0.10.107、v0.10.108、v0.10.109 各跑一次）：置中的說話框底下四張一疊、最舊的提早淡掉 3 → 9 → 3；貼在畫面裡的框，一張紙籤被蓋到 32 → 1 → 1（50 個情況）、四張一疊被蓋到 102 → 3 → 3（200 張）；框開著不動時介面重量 0 次。數字與留著的兩件事寫在〈二百七十二〉的補記。
- **DAILY**：〈二百七十二〉加「四、補：上線以後的壓力測試」。
- **測試**：冒煙測試 2367/2367、零報錯，跑第二輪才過：第一輪錯一項——v0.10.83 結局大棋盤那一項量背景畫地圖時一幀最長幾毫秒（上限 80），量到 80；單獨重跑全過，這一項 54。不帶第二章 10/10；試玩打出來的檔 37、`--raw` 32；桌面冒煙 29。
- `GAME_VER` v0.10.109。

## v0.9.192 補：補穩偶發的冒煙測試、Steam 接手清單對過現況（2026-12-06 使用者「好的請開始」，照〈二百七十二〉之後列的第三步；只改測試與文件，遊戲檔沒動、`GAME_VER` 不變）
- **補穩冒煙測試**（只改測試）：上線前後幾輪偶爾錯的幾項，原因都是機器忙時遊戲一格比平常長，固定等的時間不夠——衣甲損耗那幾項等遊戲鐘真的走過（`w.time` 前進）、十五息的窗真的關了才量，衣甲欄等剩幾日的字寫出來再比；拆稻草人等 12 秒（原本 4 秒，拆不完後面幾項跟著錯）；囊分食與物等排好、兩段標題都出來；鷹啄人等 8 秒；同伴欄等鷹與兩條直條都畫出來（6 秒）；手柄的「按一下」（`tapB()`）按下、放開各多等一格（`raf1()`：`pad.js` 每一格讀一次手柄，一格超過 0.1 秒時按一下會沒被讀到）；按住 L1／R1 那一項等到真的跳了才放開（長按要按滿 0.4 秒，機器忙時按住的 0.56 秒裡可能沒有一格落在 0.4 秒之後，長按就被當成單按——正式庫 v0.9.192 上線那一輪第一次跑：這一項錯了，緊接著的燈上按 A、十字鍵↑觀天、觀天時轉頭三項也錯；同一份程式在測試庫全過，第二輪重跑見上線那一節）；燈上按 A 等問答出來再看焦點；十字鍵↑↓按下以後至少等手柄讀過一格再放開；魄在身邊蝕心耗力那兩項（力耗到 0、力盡掉命）等力真的到 0、命真的掉了再看（原本固定等 1.2 秒，測試庫跑這一份補丁時就遇到停在 0.05）。
- **Steam 接手清單**（`docs/STEAM-RELEASE.md`）：2026-12-06 對過現況——A2 截圖是 v0.9.190 改畫風以前的介面，送審前要重拍；A3 `will-download`、B4 steamworks.js 對過都還沒做；D2 英文工程做完、剩母語者校對，預設語言那幾句改成 v0.9.156 起一律繁體（原本寫照 Steam 的遊戲語言猜）；D3 兩支預告也是舊介面，要不要重錄等使用者定。

## v0.10.109 補：合進第一章 v0.9.192 補（只改測試與文件，遊戲檔沒動、`GAME_VER` 不變；2026-12-06 使用者「好的請開始」）
- **合進來的**：第一章 v0.9.192 補（見上面那一節）——冒煙測試十來項改成等狀態到了再量、`docs/STEAM-RELEASE.md` 接手清單對過現況。
- **補穩冒煙測試**（只改測試，只在 `main`）：v0.10.83 結局大棋盤那一項原本看背景畫地圖時最長那一幀（上限 80 毫秒），測試庫 v0.10.109 第一輪就量到 80、第二輪 54；改看第二長的那一幀——機器偶爾卡一下只會有一幀超過，連著兩幀都超過才是真的畫太多。
- **Steam 接手清單**（只在 `main` 這一份）：B5、C3 註明 `main` 的成就表是七十條（第 53–70 條是第二章的，DLC 上架時再加）；B4 加註第二章的擁有權（5.3b）也要等 steamworks.js；新加「E. 第二章（DLC）上架前」四條——建 DLC 的 App ID 與 Depot、填 `CH2_DLC_APPID` 並實測三種情形、後台加十八條成就、DLC 自己的商店頁。

## v0.9.193 提示不互相蓋住（2026-12-06 使用者：「下一版修提示重疊」；紙背剛下來那一刻的截圖量到的：英文電腦版初見的名籤蓋在題字正中、手機上題字蓋住五維與六甲、成就小籤壓在觸控鈕底下；合進 `main` 是 v0.10.110）
- **名籤照蓋住的面積算**：名籤擺不進頭上時原本只數碰到幾樣（介面、別張名籤、題字各算一樣）——蓋住整張題字跟擦到一顆鈕一樣，所以英文的名籤會蓋在題字正中。現在介面照蓋住多少算（擦到邊一點、整張壓上去五點），別張提示的字比介面重得多（蓋住牠的多少、或自己被蓋住多少，取大的）；線可以拉到七段，近處都擠時往遠一點找空處。
- **題字擺不進空處就窄一點**（`markPlaceBest()`）：照原本的寬擺，分數過了 `MARK_CLASH`（蓋到介面或別張提示）就照 `MARK_NARROW`（0.82、0.68、0.56）試窄一點的寬——字照舊大小、行數變多——最窄 `MARK_MIN_W` 200 點，挑蓋得最少的。手機上英文的題字不再蓋住五維。題字擺好以後才跳出來的成就、框蓋住它兩成以上，也重擺。
- **紙籤整疊可以上下挪一兩格**：身旁的紙籤原本只在你身旁固定的六處挑，擠在題字邊上時只能壓上去；現在兩旁那一疊也試往上、往下挪一兩格（每格 24 點，挪了扣一點；跟上一幀同一處的多算一點，已經挪開的那一處也不再扣挪的那一點——框關了紙籤照 v0.9.191 的規矩留在原處，不跳回去；頭一輪的冒煙測試抓到電腦上框一關就跳回 48 點），別張名籤、題字照蓋住多少算。
- **介面分輕重**（`markHud()`）：成就、正上方的提示、引路框跟開著的框一樣有字要讀（`MARK_TXT`），蓋到算重；五維、六甲、「下一步」、觸控鈕次之（`MARK_MID`）；別的介面最輕。題字、名籤、紙籤三種擺法都照這個分。
- **成就小籤**：觸控上題字還在畫面上時晚一點跳（`achWait()`，最多等 `ACH_WAIT_MS` 十息——手機畫面小，大的題字、名籤、紙籤加上成就一起跳，怎麼擺都會蓋到別的）；跳的時候在原處、觸控鈕正上方、鈕的左邊挑蓋得最少的（`achPlace()`，觸控鈕與提示的字算重）。電腦上照舊馬上跳、擱原處，畫面裡的提示自己讓開它。
- **量的**（題字、兩張名籤、一張紙籤、一張成就同時跳；電腦 1280×720 中英日、手機 844×390 中英日、小手機 667×375 中英，生靈在左右各一次，共十六種）：提示互相蓋住的面積加起來 286,517 → 845 平方點；蓋到介面的 149,936 → 103,553。電腦三種語言、手機三種語言都不再互相蓋住。**還沒解決的**：667×375 的英文題字比畫面放得下的還長（最窄 200 點也有十幾行），還是會蓋到五維、六甲，要另外想（題字在最小的手機上只先出標題與第一句？），等使用者定。
- **冒煙測試**：多一項——題字、兩張名籤、紙籤、成就同時跳（電腦英文、手機橫拿英文與中文）：提示彼此蓋住不到小的那張的 5%、題字不蓋五維、觸控上成就等題字收了才跳、跳出來時蓋到觸控鈕不到一成；拿 v0.9.192 跑這一項會錯（電腦英文一張蓋住另一張的 78%、手機英文整張蓋住、題字壓到五維）。
- `GAME_VER` v0.9.193。

## v0.9.194 電腦上成就也讓開還沒淡掉的題字（2026-12-06，合進 `main` 前量紙背剛下來那一刻時找到的，同屬使用者「下一版修提示重疊」；合進 `main` 跟 v0.9.193 一起是 v0.10.110）
- **找到的**：v0.9.193 合進 `main` 後量紙背剛下來那一刻（題字「幽都」、初見黃獸的名籤、寫成「光」的紙籤、成就「幽都」一起跳）：電腦英文版的題字先擺好，成就晚一步才跳，壓住題字右下角約一成五（181×76 點）——成就疊在上層，題字那一角的字看不見；沒到 v0.9.193 題字重擺的兩成門檻，所以題字不動。
- **改法**：電腦上成就跳出來若會壓到還沒淡掉的題字（蓋住小的那張的 5% 以上），也跟觸控一樣晚一點跳，最多等 `ACH_WAIT_MS` 十息；不會壓到就照舊馬上跳。跳出來會落在哪裡，先看不見地擺上去量一下就拿掉（`achProbe()`，不帶進場的動畫，量的是停下來的位置；成就小籤長什麼樣拆成 `achEl()`，`achPop()` 與 `achProbe()` 共用）。`achWait(x)` 多收一個參數（排在最前面的那一個成就）。觸控照 v0.9.193：題字還在就等。
- **沒改的**：題字照舊不為了後跳出來的成就挪（讀到一半跳開比晚幾息看到成就更擾人，〈二百七十二〉的老規矩）；成就小籤在電腦上的位置照舊。
- **冒煙測試**：多一項——電腦英文版，題字擺在成就會跳出來的地方時成就等著、題字收了不到兩息就跳；量的時候擺上去的那一張量完就拿掉；題字擺在別處時不等。v0.9.54、v0.9.76 那兩項（成就一解鎖就看通知）開頭也清掉先前的測試留在畫面上的題字：頭一輪 v0.9.76 那項就是碰上前面留下的題字、成就照新規矩在等，所以沒馬上跳。另補穩兩處偶發的（只改測試）：v0.9.191、v0.9.193 兩項開頭先等開局五息後浮起的「聽說島上有一座塔」出來再清掉——它若在量的那幾息裡才浮起，整疊紙籤被推開，量到的像紙籤自己跑了（第二輪的錯就是這樣，單獨跑八次抓到一次）；v0.9.172 碑文框那項等碑真的在畫面裡才讀碑（機器忙時鏡頭還沒追上，碑不在畫面裡框照規矩置中）。
- `GAME_VER` v0.9.194。

## v0.10.110 合進第一章 v0.9.193–v0.9.194：提示不互相蓋住（2026-12-06 使用者：「下一版修提示重疊，字民選甲」，`docs/DAILY.md`〈二百七十三〉）
- **合進來的**：第一章 v0.9.193（名籤照面積、題字試窄、紙籤整疊上下挪、介面分輕重、觸控上成就晚一點跳並讓開觸控鈕）與 v0.9.194（電腦上成就會壓到還沒淡掉的題字也晚一點跳；v0.9.194 就是量紙背這一刻時找到的），見上面兩節。紙背共用同一套擺法。
- **紙背守紙那一條算要緊的介面**（只在 `main`）：`MARK_MID` 加 `#flipbar`——立冬之戰時題字、名籤、紙籤蓋到它，跟蓋到五維一樣算重。
- **紙背剛下來那一刻**（題字「幽都」、初見黃獸的名籤、寫成「光」的紙籤、成就「幽都」一起跳；電腦中英日、手機橫拿中英日、667×375 英文，v0.10.109 對 v0.10.110）：提示互相蓋住的面積 83,987 → 0 平方點，七種畫面都是零；蓋到介面的 96,861 → 55,271——剩下的有 45,607 在 667×375 英文（題字比畫面放得下的還長，見上），其餘是擦到邊：電腦中英日 0、77、0，手機橫拿中英日 178、7,411、1,998（右上那排鈕、搖桿、「面前」那一行的邊）。觸控與電腦英文版的成就這一刻在等題字收，所以只量到三張。
- **字民選甲**：使用者定不加錢與買賣，多出幾個會意字的字民、各做他那個字的事；寫進 `CLAUDE.md`「一直有效的規矩」。第一個新字民「守」要先定的兩件事（偏旁「寸」從哪裡來、守做什麼）與《說文》守、寸、信三條對過的原文，寫在〈二百七十三〉，等使用者定。
- **CLAUDE.md**：對話框那一條補「提示彼此不疊」（新加的介面上有要讀的字加進 `MARK_TXT`、常看常按的加進 `MARK_MID`）；多一條「字民」。
- **測試**：冒煙測試 2369/2369、零報錯（第二輪；第一輪錯一項——v0.10.81 結局動畫那一項跳到第 7.75 息只等 60 毫秒就看「大字正寫到一半」，機器忙時結局頭幾幀畫地圖很重，看到時已經寫完，補穩成沒抓到就再跳一次、最多五次，只改測試、只在 `main`）；不帶第二章 10/10；試玩打出來的檔 37、`--raw` 32；桌面 29/29。
- `GAME_VER` v0.10.110。

## v0.9.195 字民「守」；最小的手機題字只出第一句（第一章 `ch1`；使用者定守照甲甲、題字照建議，`docs/DAILY.md`〈二百七十三〉〈二百七十四〉；合進 `main` 是 v0.10.111）
- **寸從村門來**：字住進村裡以後，夜裡（`darkness()` 過半）對著廢村的村門按 E，門楣那幾行小字之間空著的一格浮出偏旁「寸」（《說文》守字下：「寸，法度也。」看門的規矩刻在門上），拓下來進囊；一夜拓一回（`c.cunNight` 記夜號、`c.cun` 記拓過幾回）；白天只說看不出、囊裡已有寸就說怎麼用、囊滿了照說（`cunDoorCun()`）。字說話時多一句「村門的門楣上空著一格。夜裡去看看。」（`talkZi()`）。字還沒住進村裡、或守已經在，門楣不提寸（守在時改說「字、守都在村裡了」）。
- **寸在宀下是守**：拿著寸站在村裡（村井 `CUN_R` 二十格內）的屋裡按 F（`placeShou()`），第二個字民「守」走出字典（`shouBorn()`：`p.cun.shou = { x, y, born, fed, roof, day }`、`ents.add('守')`、`ziWrote('守')`、題字「有人守夜」）；村外、屋外照舊不成。字庫 `DB['守']`（命 60、打不得、站得進屋，`entities.js` 照字辦）與 `DB['寸']`（偏旁）；`WRIT['守']`（「守官也。从宀从寸。寺府之事者。从寸。寸，法度也。」）進見聞錄的字典。面向他按 E 說話（`talkShou()`，說話框貼著他）；兩格內面向空地按 E 也是跟他說。
- **守夜**：夜裡魄走到村井 `CUN_R + SHOU_EDGE`（二十八）格內、你又在村井 `ZI_NEAR`（四十）格內時，守敲梆子喊一聲（`shouWatch()`，在 `cunTick()` 裡跑；題字貼著那隻魄、說牠從哪一方來；聲音 `SFX.watch()`）；一隻魄只喊一回（`o.shouSaw`），兩回之間至少隔 `SHOU_GAP` 六十息。
- **村裡的屋擋魄寬一成**：守在村裡時，村裡的屋擋魄的門檻乘 `SHOU_ROOM` 1.1（人間 18 格 → 19 格的屋也擋；`ghostLimit(x, y)`；`world.roomLimitFor(type, x, y)` 與 `world.sheltered()` 跟著傳位置）。一間屋算不算村裡的屋照整間算：有一格在村地裡就算（`cunRoom()`，橫跨村界的屋不會半間擋、半間不擋）。宗師的磚本來擋不住魄（`ghostRoom` 0），乘了還是零：守只喊，他自己也這麼說。屋裡的讀數（`shelterOf()`）照新門檻算，多一句「守在村裡守著，村裡的屋擋魄寬一成」。
- **吃、住**：守跟字一樣一天吃一份村裡甕櫃中最陳的穀（字先吃；兩個都在就一天兩份），要有村裡的屋住；連著 `ZI_LEAVE` 三天沒得吃或沒屋住就回字典（`c.shouLeft`；字還在的話，夜裡再拓一回寸就能再寫）。`cunDay()` 拆出 `cunFolkDay(c, key, well)` 兩人共用（只有字吃飽的日子村裡的苗快一成），吃、住那兩句話 `ziNeeds()` 共用。
- **試玩沒有守**：`G.DEMO_NOT` 加寸；`scripts/demo/cut.mjs` 的 `BLANK_FNS` 加 `cunDoorCun`、`placeShou`、`shouBorn`、`talkShou`、`shouWatch`；字典在試玩不列守；檢索的相近詞放進 `HELP_LATE.syn`（試玩整張剪掉）。生存之道「字民與村」中英日各補守與寸的一兩句，試玩那一份照舊（`scripts/demo/help.mjs` 換雜湊 `9b4570c082`）。
- **最小的手機題字只出第一句**：畫面短邊 ≤ `TINY_SIDE` 375 點時（手機直拿轉橫照轉過的算，`viewWH()`，`tinyScreen()`），題字只出標題、第一句（`firstSentence()`：標籤、引號、括號外的第一個句號／驚嘆號／問號，英文的要接空白或收引號；`<br>` 也算一句；只有一句就整段照出）與一行「……全文記在見聞錄「大事」」（`.mk-more`）；別的畫面照舊整段。
- **見聞錄「大事」**：每一則題字（擺在畫面裡的、排到正上方的都算）記進 `p.evLog`（最近 `EVLOG_MAX` 八則、新的在前、同一則連著跳只記一次，`evLogAdd()`，在 `toast()` 裡），見聞錄「見聞」那一頁最上面列出全文（第幾日、標題、內文），跟著存檔。
- **缺口**（記下來，這一版不做）：「大事」記的是跳出來那時的語言與手柄按鍵字，換了語言舊的照舊；只留八則。守夜的「近」照村井量、不看你在不在屋裡；同一隻魄被燈逼退又回來不再喊。「有一格在村地裡就算村裡的屋」偏寬，村界上的大屋（十九格以內才有差）也算。
- 冒煙測試多十四項：守那一串十一項（門楣的寸白天／夜裡／一夜一回、字沒住進來不提；字提門楣；寫成守、村外與空地不成；站得進屋、打不得、說話框貼著他；門楣說兩個都在；人間村裡十九格的長屋擋魄、村外與沒有守不擋、橫跨村界整間一起算、宗師不擋；屋的讀數；守夜一隻魄一回、隔六十息、人走遠不喊；一天也吃一份；存檔與字典；三天沒吃回字典、寸再拓得到），題字三項（667×375 英文與中文、375×667 轉橫只出第一句、一句的不縮；電腦照舊整段；都記進「大事」、跟著存檔）。
- **測試**：冒煙測試 2178/2178、零報錯（第二輪；第一輪錯一項——v0.9.75 青龍拖鱗固定等 150 毫秒就數「鱗」，機器忙時一格都還沒畫、數到 0，補穩成等到畫出一格、最多三息）；試玩 37＋32（打出來的檔、原始碼）；桌面 28。
- `GAME_VER` v0.9.195。

## v0.10.111 合進第一章 v0.9.195：字民「守」；最小的手機題字只出第一句（2026-12-06 使用者：「守照建議甲甲，題字也照建議」，`docs/DAILY.md`〈二百七十四〉）
- **合進來的**：第一章 v0.9.195（守：寸從村門的門楣、守夜、村裡的屋擋魄寬一成，試玩沒有守；最小的手機題字只出標題與第一句、全文記進見聞錄「大事」）。衝突：版號留 `main` 的；`MARK_MID` 留紙背守紙那一條 `#flipbar`；字民打不得兩處留紙背的判斷、加上守；屋的讀數照舊在紙背不說（`under()`）、加上守的門檻；存檔欄位留 `main` 的、加上 `evLog`。
- **紙背跟著的**：紙背的題字也照最小的手機縮短（同一個 `toast()`）；「大事」記的是遮過名字的字（`maskName()` 在 `evLogAdd()` 前面），識破以前記成「土正」的照舊，「共工之子」「句龍」照舊在終局以前不出現。紙背的屋擋不擋得住照舊是 `ch2/back.js` 自己的 `roomLimitFor`（只認種類），守的寬一成只在地上的村裡；人在紙背時守不喊（村井在地上那張紙）。
- **量**（紙背剛下來那一刻七種畫面，`measure-back`）：提示互相蓋住照舊 0；蓋到介面 55,271 → 40,988 平方點（667×375 英文 45,607 → 31,324：題字自己 23,952 → 279；初見名籤讓位擺到具欄上 6,514 → 17,305，寫成「光」的紙籤 15,141 → 13,740）。
- **測試**：冒煙測試 2383/2383、零報錯（第一輪）；不帶第二章那一半 10/10；試玩 37＋32（打出來的檔、原始碼）；桌面 29。
- `GAME_VER` v0.10.111；CLAUDE.md 的對話框規矩補「最小的手機題字只出第一句」，字民那一條補「守照甲甲做了」。

## v0.9.196 名籤也避開具欄（第一章 `ch1`；2026-12-06 使用者「要」，`docs/DAILY.md`〈二百七十五〉；合進 `main` 是 v0.10.112）
- **原因**：擺提示時，底下那一大塊（`hudRects()` 的 `#bottom`：面前那一行、具欄、囊，連同中間空著的地方）算成一整塊輕的介面；最小的手機上四張提示同時跳出來擠不下，名籤讓位時壓到具欄、囊上代價最低（v0.9.195 量紙背剛下來那一刻時看到的）。
- **改法**：`markHud()` 不拿整個 `#bottom`，拆開量——面前那一行（`#msg`）、兩排的字（`.rowlabel`）、具欄（`#toolbar`）、囊（`#bagbar`）、底下的鍵各一塊，中間空的地方不算；`MARK_MID` 加 `#toolbar`、`#bagbar`（跟五維、六甲、「下一步」、觸控鈕同一級）。說話框、問答擺法用的 `hudRects()` 不動。
- **量**（v0.9.193 那套同時跳：題字、兩張名籤、紙籤、成就；電腦、手機橫拿、667×375 共十六種）：名籤壓到具欄與囊 17,675 → 0（都在 667×375 中文）；蓋到介面 82,325 → 69,978 平方點；提示互相蓋住 845 → 1,242——667×375 中文鹿在左邊那一種，名籤改擺到搖桿旁，擦到題字一角 397 平方點。紙背剛下來那一刻（在 `main` 量，七種畫面）：667×375 英文名籤壓底欄 17,305 → 378（改擦到右邊觸控鈕 6,136），蓋到介面 40,988 → 29,390，提示互相蓋住照舊 0。
- **取捨**：最小的手機上四張提示同時跳出來本來就擺不下，名籤總得壓到一點東西；現在寧可擦到搖桿、觸控鈕的邊或題字一角，也不壓住整排具欄與囊（名籤點一下就收、幾息後淡掉，具欄卻是一直要看的）。量法照舊是「同一刻全跳出來」的最壞情形。
- 冒煙測試多一項（667×375 中文、鹿在左右各一次：底下拆開量、具欄與囊算要緊；名籤不壓具欄與囊、提示彼此不蓋字；舊版量到 8,899、8,776 平方點）。
- **測試**：冒煙測試 2179/2179、零報錯（第二輪；第一輪錯兩項——開局按右走 0.6 息沒走動、v0.9.150 的狼沒擺進身旁，都是隨機出現的生靈擋到那一格，這一版沒動到走路與打怪）；試玩 37＋32；桌面 28。
- `GAME_VER` v0.9.196。

## v0.10.112 合進第一章 v0.9.196：名籤也避開具欄（2026-12-06 使用者「要」，`docs/DAILY.md`〈二百七十五〉）
- **合進來的**：第一章 v0.9.196（擺提示時底下那一大塊拆開量，具欄、囊算要緊的介面）。衝突：版號留 `main` 的；`MARK_MID` 留紙背守紙那一條 `#flipbar`、加上 `#toolbar`、`#bagbar`。
- **紙背**：守紙那一條（`#flipbar`）掛在 `#hud` 底下、不在底欄裡，照舊單獨算要緊的介面。
- **量**（紙背剛下來那一刻七種畫面）：蓋到介面 40,988 → 29,390 平方點，提示互相蓋住照舊 0；667×375 英文的名籤壓底欄 17,305 → 378（改擦到右邊觸控鈕 6,136）。
- **測試**：冒煙測試 2384/2384、零報錯（第一輪）；不帶第二章那一半 10/10；試玩 37＋32；桌面 29。
- `GAME_VER` v0.10.112。
## v0.9.197 開局紙籤不再躲到觸控鈕底下（第一章 `ch1`；2026-12-06 上線 v0.9.196 時 SteJoy 網站檢查抓到，`docs/DAILY.md`〈二百七十六〉；合進 `main` 是 v0.10.113）
- **怎麼發現的**：使用者說「上線」後，SteJoy 網頁版試玩換成 v0.9.196 跑網站檢查，54 項錯 1 項——iPhone 13 橫拿（750×342）英文、用網站自己的字型，開局那張紙籤有 11% 壓在右下觸控鈕底下（v0.9.192 是 0）。截圖看：紙籤擺到你右邊，蓋住「膽氣」與「暫停／地圖／見聞錄／吐槽」那排鈕，最後一行字被「製作」「吃」兩顆鈕擋住；v0.9.192 擺在你正下方、字整段讀得到。
- **原因**：v0.9.196 把底下那一大塊拆開量，每一小塊各自算分；身旁紙籤的算法是每碰到一塊先扣一筆底分（四分之一），連只擦到一點邊的「具欄」「囊」兩個小標也各扣一筆，擺在你正下方因此比擺到右邊還貴。另一半原因是舊的：搖桿與觸控鈕在提示那一層上面（`#touchpad` 的 z-index 40，提示 `#marks` 是 1），壓在底下的那一截字讀不到，算分卻跟蓋到一般介面一樣輕——本機用系統字型量，750×342 英文、667×375 繁中在 v0.9.192 就有 15–22% 壓在搖桿底下。
- **改法**（`src/game.js`）：
  - 新常數 `MARK_OVER = ['#tp-stick', '#tp-btns', '#tp-more']`（在提示上面一層的觸控鈕）。身旁紙籤碰到它們照壓住的比例算：`0.5 + 30 × 壓住的面積／紙籤的面積`（壓住一成三點，擦到邊一點半點），比蓋到底下那排重——那排在紙籤下面，紙籤的字照舊讀得到。
  - 拆開的那幾塊（同一個 `sel`，例如 `#bottom>`）碰到只扣一次底分：身旁紙籤照 `sel` 加總面積再算；題字（`markPlace()`）與名籤的算法也一樣只扣一次。
- **量**：
  - 網站那一項（打一份試玩、照網站的樣子跑）：iPhone 13 英文開局紙籤回到你正下方，壓在觸控鈕底下 11% → 0；網站檢查整套 54/54。
  - 本機開局提示＋拾得＋初見，四種手機橫拿（844×390、750×342、667×375、568×320）× 中英：壓在搖桿與觸控鈕底下最多 22% → 1%。代價是 750×342 英文那一種改擺到右上，蓋住小地圖與膽氣一角（約紙籤的 8–9%，地圖在紙籤底下、幾息後紙籤淡掉）。568×320 英文的開局提示照舊蓋到五維與六甲（25%，v0.9.192 就這樣：最小的手機擺不下）。
  - v0.9.193 那套十六種同時跳：蓋到介面 69,978 → 68,923 平方點、提示互相蓋住照舊 1,242、蓋住你照舊 0；日文手機鹿在右邊那一種，紙籤原本兩張壓在觸控鈕底下，改擺到小地圖旁。
- 冒煙測試 v0.9.181 補那一項多兩種畫面：750×342 英文、667×375 繁中（改之前 20%、9% 壓在搖桿或觸控鈕底下）。
- 冒煙測試 v0.9.191「框打開時紙籤讓開、框關上後」那一項放寬一種情形：667×375 英文的長紙籤，舊版一開始就擺在左邊壓著搖桿、框開關都不動；這一版一開始擺在你正下方，框打開時讓到左邊（擦到五維與六甲 4,547 平方點），框關上後回到原處附近（18 點內）——原處也擦到暫停那排鈕一角與面前那一行的上緣（2,750 平方點），最小的手機上沒有完全不碰介面的空位。條件原本是「留在原處，或回到完全不碰介面的地方」，加上「或回到框打開前那一處附近（24 點內）、碰到的介面比讓開時那一處少」，照 v0.9.191 的本意（框關了回到原處）。
- **測試**：冒煙測試 2179/2179、零報錯（第二輪；第一輪錯的就是上面放寬的那一項）；試玩 37＋32；桌面 28；第一章測試服第 69 版。
- `GAME_VER` v0.9.197。

## v0.10.113 合進第一章 v0.9.197：開局紙籤不再躲到觸控鈕底下（2026-12-06，`docs/DAILY.md`〈二百七十六〉）
- **合進來的**：第一章 v0.9.197（`MARK_OVER`：搖桿與觸控鈕在提示上面一層，身旁紙籤壓到它們照壓住的比例算重；拆開的底欄同一組只扣一次底分，題字、名籤也一樣）。衝突：版號留 `main` 的；`MARK_MID` 留紙背守紙那一條 `#flipbar`，後面接 `MARK_OVER`。
- **紙背**：守紙那一條 `#flipbar` 不在觸控那一層、照舊是要緊的介面，沒加進 `MARK_OVER`。
- **測試**：冒煙測試 2384/2384、零報錯（第一輪）；不帶第二章那一半 10/10；試玩 37＋32；桌面 29；測試服第 270 版、試玩預覽第 138 版。
- `GAME_VER` v0.10.113。
## v0.9.198 觸控鈕底下一張紙籤最多算 5 點（第一章 `ch1`；2026-12-06 上線 v0.9.197 時正式庫冒煙測試抓到，`docs/DAILY.md`〈二百七十六〉補；合進 `main` 是 v0.10.114）
- **怎麼發現的**：使用者說「跑完直接合併，然後上線」。v0.9.197 搬到正式庫 `ch1` 跑冒煙測試，2174 項錯 1 項：v0.9.192 那一項（說話框置中時四張紙籤一起跳，應該都留著）在 568×320 英文只留三張。測試庫跑兩輪都過；單獨重跑，v0.9.197 約三次錯一次，v0.9.196、v0.9.195 各跑六次都留四張——是 v0.9.197 帶出來的。
- **原因**：v0.9.197 讓身旁紙籤壓到搖桿、觸控鈕時照壓住的比例算（`0.5 + 30 × 壓住的面積／紙籤的面積`），沒設上限。最小的手機上四張一疊，靠右、靠左都有一兩張壓到觸控鈕，加起來比「一張出了畫面」（10 點）還貴，就挑了出畫面的擺法——整疊有一張出了畫面時，最舊的先淡掉（v0.9.181 補的規矩）。說話框剛開時觸控鈕其實已經收起來，可介面半息才重量一次，那一格量到的還是開著的樣子，所以時有時無。
- **改法**（`src/game.js`）：一張紙籤壓在搖桿與觸控鈕底下的分數加總後最多算 `SLIP_OVER_MAX` = 5（跟 v0.9.196 以前觸控鈕最重的一樣）；擦到一點照舊照比例算，所以 v0.9.197 修好的開局紙籤不受影響。
- **量**：568×320 英文四張一起跳，重跑八次都留四張（改之前約三次錯一次）；開局紙籤四種手機 × 中英，壓在觸控鈕底下最多照舊 1%；v0.9.193 那套十六種同時跳，蓋到介面照舊 68,923、提示互相蓋住照舊 1,242。
- 冒煙測試多一項（568×320 英文與中文、667×375 英文，觸控鈕開著、四張紙籤一起跳：四張都留著、都在畫面裡；v0.9.197 每次都在 568×320 英文只留三張）。
- 冒煙測試 v0.9.191「框關上後」那一項再放寬：拿掉 v0.9.197 加的「要回到框打開前那一處附近」——844×390 英文框關上後紙籤挪到另一處，只擦到介面 24 平方點（讓開時那一處擦到 4,317），比回原處更空，也算。條件是「留在原處，或挪到完全不碰介面的地方，或挪到比讓開時那一處碰得少的地方」。
- **測試**：冒煙測試 2180/2180、零報錯（第二輪；第一輪錯的就是上面放寬的那一項；再之前那一輪跑到一半，本機伺服器跑滿兩小時被停掉，不算）；試玩 37＋32；桌面 28；第一章測試服第 70 版。
- `GAME_VER` v0.9.198。

## v0.10.114 合進第一章 v0.9.198：觸控鈕底下一張紙籤最多算 5 點（2026-12-07，`docs/DAILY.md`〈二百七十六〉補）
- **合進來的**：第一章 v0.9.198（`SLIP_OVER_MAX` = 5：身旁紙籤壓在搖桿與觸控鈕底下的分數加總後最多算 5 點；新的冒煙測試；v0.9.191 那一項的條件）。衝突：版號留 `main` 的；`MARK_MID` 留 `#flipbar`，後面接 `MARK_OVER`、`SLIP_OVER_MAX`。
- `docs/DAILY.md`〈二百七十六〉加「補：上線那一輪又抓到一個」。
- **測試**：冒煙測試 2385/2385、零報錯（第一輪）；不帶第二章那一半 10/10；試玩 37＋32；桌面 29；測試服第 271 版、試玩預覽第 139 版。
- `GAME_VER` v0.10.114。

## v0.9.199 提示點一下就收；名籤、題字照壓在觸控鈕底下的面積算（第一章 `ch1`；2026-12-07 使用者：「名籤和題字也照觸控鈕的面積算。照你的建議。像圖裡的這些對話框以及初見……都應該做成可點擊刪除消失的」，`docs/DAILY.md`〈二百七十七〉；合進 `main` 是 v0.10.115）

- **點一下就收**：原本只有初見的名籤點得掉（v0.9.190）。這一版身旁的紙籤、題字、正上方的提示（存檔、分頁這類，`#toasts`）、成就小籤也一樣——手指點、滑鼠點都行，點到就收（三成快的淡出），點的這一下不算點到底下的地（不會走過去、不會取東西）；成就小籤收了，排著的下一個接著跳。`markPut()` 每一種都掛 `pointerdown`／`click`；`toast()` 排在正上方的、`achPop()` 的小籤也掛；樣式 `#marks .toast.mk`、`#toasts .toast`、`#achpops .achpop` 接得到點（淡出時不接），電腦上滑鼠指著名籤、題字框變朱色。`markNear()` 原本只看名籤，改成每一張都看（貼著「下一步」或右上那排鈕時，先收掉鈕看不見的放大點擊區，點提示才不會點到鈕）。
- **名籤、題字照觸控鈕的面積算**（〈二百七十六〉留的缺口）：`markHud()` 給搖桿、觸控鈕、「⋯」那一組（`MARK_OVER`）標 `over`；觸控鈕改成一顆一顆量（四顆圓鈕之間的空隙看得到字，不算）。題字（`markPlace()`）壓在底下照面積算，碰到只扣一點點（500，搖桿是圓的，方框角上擦到一條沒壓住字）、每平方點 2.5（比蓋到別張提示的 1.5 重；原本觸控鈕 3000＋1、搖桿 1500＋0.5）；擺好以後情境鈕亮起來、「⋯」攤開壓住兩成以上也重擺。名籤照被壓住的多少算（0.5＋12×比例，跟蓋住別張提示一樣重；原本觸控鈕 2＋8×、搖桿與「⋯」1＋4×）。
- **量**（照一格一格把題字、名籤擺在畫面上每一處，71 處）：667×375 英文題字壓到觸控鈕 51 處（最多 9%）→ 0；568×320 英文題字最多 25% → 0、名籤最多 33% → 17%；750×342 英文題字 28 處 → 15 處（最多 8%）。v0.9.193 那套十六種同時跳：蓋到介面 68,923 → 69,304、提示互相蓋住 1,242 → 728。開局紙籤四種手機 × 中英（網站的字型）位置與上一版逐一相同。
- **試過不用的**：觸控鈕跟開著的框一樣重（6000＋2）——單張的題字、名籤幾乎都不壓觸控鈕了，但最擠的 667×375 英文（題字、兩張名籤、紙籤、成就一起跳）名籤躲開觸控鈕改蓋在題字正中，互相蓋住 1,242 → 20,682；中間那一組（4500＋1.5、名籤 3＋8×）也還有 4,711。拆開看是題字為了躲搖桿方框角上 279 平方點的一條整張挪位、連帶把名籤擠走，所以碰到只扣一點點、照面積算。
- 生存之道「滑鼠」那一條補一句：畫面裡浮起的提示點一下就收、手指點也一樣（中英日）；相近詞補提示、紙籤、名籤、題字、初見（notice、dismiss、popup；知らせ、通知、消す）。
- 冒煙測試多兩項：手機（667×375）點、電腦（1280×720）滑鼠點，紙籤、名籤、題字、正上方的提示、成就都收，人不走；667×375 英文題字擺在畫面上哪一處都不壓觸控鈕、568×320 英文都不到五分之一（v0.9.198 兩項都不過：只有名籤點得掉，題字 51 處壓到觸控鈕、名籤最多三成）。
- **測試**：冒煙測試 2182/2182、零報錯（第一輪）；試玩 37＋32；桌面 28；第一章測試服第 71 版。
- `GAME_VER` v0.9.199。

## v0.10.115 合進第一章 v0.9.199：提示點一下就收；名籤、題字照壓在觸控鈕底下的面積算（2026-12-07，`docs/DAILY.md`〈二百七十七〉）

- **合進來的**：第一章 v0.9.199（紙籤、名籤、題字、正上方的提示、成就小籤點一下就收；`markHud()` 給搖桿、觸控鈕標 `over`、觸控鈕一顆一顆量，題字、名籤照壓在底下的面積算）。`toast()` 排在正上方的那一段，`main` 有 v0.10.48 的「最多幾則、先擠掉不要緊的」（`TOAST_MAX`），合的時候兩樣都留：先照舊擠掉多的，再掛點一下就收。
- 紙背也一樣（紙背的提示走同一套 `toast()`）。紙背剛下來那一刻（幽都題字、寫成「光」、初見黃獸、成就一起跳）：英文手機橫拿題字原本 5,300 平方點壓在搖桿底下 → 0（改擺到具欄上，具欄在題字底下、題字的字讀得到），667×375 英文名籤壓在觸控鈕底下 6,136 → 3,191；蓋到介面總共 35,846 → 35,574、提示互相蓋住照舊 0。
- `CLAUDE.md` 對話框那一條加「提示都點一下就收」；`docs/DAILY.md` 加〈二百七十七〉。
- **測試**：冒煙測試 2387/2387、零報錯（第一輪）；不帶第二章那一半 10/10；試玩 37＋32；桌面 29；測試服第 272 版、試玩預覽第 140 版。
- `GAME_VER` v0.10.115。

## v0.9.199 補：補穩「題字、名籤躲開觸控鈕」那一項冒煙測試（2026-12-07，正式庫 v0.10.115 上線時第二輪抓到；只改測試）

- 那一項把題字、名籤輪流擺在畫面上 71 處量壓在觸控鈕底下多少。開局五息後遊戲自己會跳一張「聽說島上有一座塔」的紙籤，量到一半插進來時，最小的手機（568×320 英文）題字讓開它、被擠到觸控鈕底下：正式庫跑第二輪時 5 處、最多 6.8%（門檻 5%）；前四輪（測試庫 ch1、main，正式庫 ch1、main 第一輪）都是 0。
- 改成先等那張紙籤跳出來（最多等到開頁九息）、清掉再量。單獨連跑三次都是 0。遊戲的程式沒動。

## v0.9.200 手柄 B 收提示；「精簡」介面（樣子二）進設定（使用者定 2026-12-07，docs/DAILY.md〈二百七十八〉）

使用者回〈二百七十七〉與前一則清單：「2要」（手柄要能收提示）；「3字級不要加了，樣子二可以加入設置裡供玩家選擇；4保持；5好的」。

- **手柄 B 先收提示**（〈二百七十七〉的缺口）：走路、行船、選裝備時畫面上浮著提示（身旁的紙籤、名籤、題字、正上方的提示、成就小籤），B 先收最新的一張（`game.js` 的 `padShut()`），一次一張、連按往舊的收；沒有提示才照舊開指令盤。跳出來不到 `PAD_SHUT_AGE`（0.4 息）的不算——那一下多半是要開指令盤、提示剛好同時跳出來。手柄引路的時候 B 照舊只開指令盤（引路教的就是「按 B 開指令盤」，路上撿東西的紙籤一直跳）。`pad.js` 的 `shutNote()`；`toast()` 正上方那一種與 `achPop()` 給元素記下 `_born`／`_shut`，名籤、題字、紙籤照舊用 `marks` 的 `born`。
  - **為什麼是 B**：走路時十二顆鍵都有事做（取放吃、換囊格、武農、地圖、暫停、兩根搖桿的按下……），只有 B 本來就是「返回、收起」（面板裡返回、觀星時低頭、撫琴時停），收提示順著這個意思；代價是提示浮著時開指令盤要多按一下（提示四息半就淡掉）。照角色（`e.b`）判斷，改鍵換了 B 也跟著。
  - **為什麼收最新的、不收離準星最近的**：剛看到它跳出來，按一下就是它；名籤、題字跟著生靈或地方走，「最近」會隨人走動換來換去，按了不一定是想收的那張。
  - **鍵盤不另配一顆**：電腦上滑鼠就在手邊、點一下就收（v0.9.199）；鍵盤的字母幾乎都有用，再加一顆要進改鍵表、生存之道、引路三份，換來的只是少伸一次手。
  - 按鍵說明：手柄的按鍵一覽（`padKeys()` 中英日）、改鍵表 B 那一列（`keys.js`）、「教一遍」B 那一步、手柄頁的說明、生存之道「手柄」那一條（中英日）、手柄引路走完的那句都補上。
- **「精簡」介面（樣子二）**（〈二百六十六〉留的樣稿）：暫停面板「設定」→「畫面」多一行「介面：全開／精簡」（`#pause-hud2-row`，記在 `xieyi.hud2`，沒選過是全開）。選精簡、觸控的搖桿與按鈕開著時（`html.hud2`，`touch.js` 的 `hud2Tick()`）：
  - 衣甲六格收成一顆「衣」（英文 Worn、日文衣甲，`#hud2-worn`，在衣甲那一塊最前面）；點了在它旁邊攤開六格（`html.hud2-w`），跟五維底邊對齊、往上長（`placeWorn()` 跟著重擺），再點收起。
  - 右上那排鈕（暫停、放大地圖、農書、吐槽）收成一顆「☰」（`#hud2-menu`，在那排最後）；點了攤開（`html.hud2-m`），按了其中一顆就收回。
  - 正上方那一行只留日、時辰（日月、天氣、第幾夜）、潮、地方（或船上、落水）：月日節氣（`.cal`）、龜卜、食、座標、難度（`.st-x`）不寫。
  - 攤開的那一塊放著 `POP_LIFE`（六息）不碰、點別處、停住都收回；攤開的那幾息 `#hud` 浮在觸控鈕之上（觸控鈕照收起來的樣子排，攤開的那排可能壓到情境小鈕，點得到攤開的那顆才算數）。調整介面開著時全部攤開；玩家在調整介面挪走的鈕（`.h2-keep`）不收。電腦上（觸控那一行關著）不收。
  - 起始頁不放這一行：起始頁沒有這些介面，看不出差別；字級那一排放在起始頁是因為字大小在進遊戲以前就要看得清。
  - `src/fit.js` 的指紋與字級封頂（`sig()`、`capKey()`）帶上精簡開關（攤開那一塊不算，免得點一下就重排），`HUD` 多讓開「衣」。生存之道「滑鼠」那一條補一句（中英日），相近詞補精簡、介面（compact、HUD；簡易、表示）。
- **只記下來、不改程式**（使用者定）：字級不加 150%／200%；英文在最小的手機最多到 100% 保持（〈二百六十五〉乙的代價）；〈二百七十二〉留下的 (a)（手機上框貼在旁邊時最舊的紙籤提早淡掉）與熱來時衣甲往右挪，照舊不動。
- 狀態列多包一層 `.st-x` 以後，手機上英文不寫座標與難度那條規矩（`#status > span.dim:last-child`，v0.9.143 起）抓不到最後那一段，667×375 英文的狀態列折成兩行、把右上那一列往下推 17 點——v0.9.199 那項「題字不壓觸控鈕」量到 4–13 處壓到才發現；選擇器補上 `span.st-x:last-child`，連前面那個「·」一起不寫（原本會留一個落單的「·」）。
- 舊的兩項冒煙測試照新規矩改：v0.9.74「B 開指令盤」與 v0.9.162「改過鍵的 Y 開指令盤」按之前先把畫面上的提示收乾淨（量的是開指令盤；前面撿東西、吃東西的紙籤還浮著，B 會先收它）。
- 冒煙測試多六項：手柄 B 依序收成就→正上方→題字→名籤→紙籤、收完才開指令盤；剛跳出來的不算、手柄引路時照舊開指令盤、按鍵一覽寫著；精簡介面在 iPhone SE 一代、直拿轉橫的 SE、折疊機外螢幕、iPhone 14 × 中英日（十顆情境鈕全亮、滿囊）都不相壓、不出畫面、「衣」「☰」不小於 13 點；點「衣」攤開在五維旁邊、再點收起，點「☰」攤開四顆、點暫停會停並收回；暫停面板那一行切得動、記得住，調整介面時全部攤開；電腦上不收。
- **測試**：冒煙測試 2188/2188、零報錯（第二輪；第一輪 16 項沒過：B 先收提示讓 v0.9.74 那一串開不了指令盤、v0.9.162 同理，與上面那條狀態列的選擇器，都照上面改了）；試玩 37＋32（打出來的檔、原始碼）。桌面冒煙測試沒跑（動到 pad.js，照分工不跑）。
- `GAME_VER` v0.9.200。

## v0.10.116 合進第一章 v0.9.200：手柄 B 收提示；「精簡」介面進設定（使用者定 2026-12-07，`docs/DAILY.md`〈二百七十八〉〈二百七十九〉）

- **合進來的**：第一章 v0.9.200（手柄 B 先收浮著的最新一張提示，`padShut()`、`shutNote()`、`PAD_SHUT_AGE`；暫停面板「介面：全開／精簡」，`xieyi.hud2`、`html.hud2`、`#hud2-worn`、`#hud2-menu`、狀態列的 `.st-x`）。
- 合併時狀態列那一行照 `main` 的寫法（天色那一段是 `skyBit()`，紙背另寫燈帽與地名），只把龜卜、食、座標與難度三段包進 `.st-x`；紙背多的那一段不包，精簡時照舊寫。觸控鈕的字照 `main` 的（紙背的 T 寫「紙」「抬頭」），再接上「衣」「☰」的字。
- `docs/DAILY.md` 加〈二百七十八〉（這一版的四項決定）與〈二百七十九〉（大漠的寶貝與「暑」、紙改成統一 3600×3600、紙背也是：量到的數與做法，下兩版做）；`CLAUDE.md` 對話框那一條加「手柄 B 先收最新一張」，手機版五維那一條加精簡介面。
- **測試**：冒煙測試 2393/2393、零報錯（第一輪，單獨跑）；不帶第二章那一半 10/10；試玩 37＋32（打出來的檔、原始碼）；桌面 29。測試服第 273 版、試玩預覽第 141 版。
- `GAME_VER` v0.10.116。
## v0.9.201 大漠：沙棠、鄧林、暑（使用者定 2026-12-07，docs/DAILY.md〈二百七十九〉）

使用者：「整個地圖貌似沒有沙漠地界，需不需要安排一點沙漠，這樣衣服穿太厚也會有 debuff？沙漠裡需要增加什麼外面拿不到的寶貝？」量下來大漠其實有（每張紙陸上四、五塊），缺口是只罰不賞；使用者選了「大漠12都可以做」（沙棠、鄧林），「大漠改法保留」（穿太厚有減益）。只動第七版以上的紙：第五版的存檔一格不動（`GEN_KEEP`），試玩（第六版）沒有大漠。

- **沙棠**（〈西山經〉崑崙之丘：「有木焉，其狀如棠，黃華赤實，其味如李而無核，名曰沙棠，可以禦水，食之使人不溺。」郭璞注：「言體浮輕也，沙棠為木，不可得沉。」）：地上的字「棠」（十二畫，`DB['棠']`：摘之得一顆沙棠、`regrow` 480 息即一日、摘了留下草），長在大漠地域保證有的那一處綠洲（`isleWell`）池邊——一圈 `TANG_TRY`=12 個位置（離池 `TANG_R`=2.6 格）裡挑是陸地、不在地界裡的，一到三棵（`TANG_MAX`；`tangCells()`／`tangAt()`，`contTile()` 擺）。囊裡的「沙棠」（`ITEMS['沙棠']`）生吃飽 +8，一頓之內（`MEALS['沙棠']`，跟烤奇魚、五穀的菜同一套：管四分之一日、一次只有一頓）落水不沉：溺的倒數停著（`updateStats` 的 `swimT` 乘 0），右下的紅框寫「沙棠那一頓：不沉，倒數停著」。挑「一頓」的寫法是因為落水撐得久本來就是一頓的增益（烤陵魚、稻飯），玩家已經會看「這一頓」。
- **鄧林**（〈海外北經〉：「夸父與日逐走，入日。渴，欲得飲，飲於河、渭，河、渭不足，北飲大澤。未至，道渴而死。棄其杖，化為鄧林。」）：每塊陸上的大漠地域（中心在陸上）深處一片林子（`DENG_R`=2，十三格的林與木），`dengOf()` 從地域中心往外一圈一圈試（`DENG_RINGS`×`DENG_ANGLES`）：離綠洲至少 `DENG_WELL`=14 格、不在本島與地界、林子連四周 `DENG_PAD`=3 格都是走得上去的陸地、整片在同一個地域；離岸越遠越先試，從林心走得出 `DENG_OUT`=40 格外（`dengOut()`，不被山水圍住）的才要。`dengAt()` 是樹蔭的範圍（`DENG_SHADE`=3），`dengs()` 列整張紙的（測試用）。走進去頭一回出一張題字（`dengEnter()`，第一句「大漠深處一片林子，是夸父的杖化成的。」單獨讀得懂，後面是原文），記在 `p.deng`（存檔），大地圖在那裡寫「鄧林」，狀態列的地方寫「鄧林」；之後的再見只寫一行。
- **暑**（使用者：「衣服穿太厚也會有 debuff」）：大漠的白天在屋外、不在鄧林的樹蔭（`dengShade()`：在範圍裡、身旁一格還有樹，砍光了就沒蔭），身上每一件厚的（`shuWear()`：禦寒的內襯 `warm`——衣、內襯、絲衣、鮫綃，鐵與鎢鋼的甲盔靴 `iron`）掉力多 `SHU_K`=一半（一件 0.6、兩件 0.8、三件 1.0、四件 1.2 每息）；脫掉、進屋、進樹蔭就退；烤鰼鰼魚那一頓（食之不癉）照舊白天不掉力，也不暑。力那一條寫一個「暑」（英文 hot），第一次暑出一張指著力那一條的提示（`shuWarn()`，說穿的哪幾件、怎麼退；每回進大漠一次，`p.warned.shu`）。沒有另設一種減益：只是把大漠白天的掉力照厚薄加重，退的辦法玩家都看得到。
- 生存之道「群島」那一條的大漠補沙棠、暑、鄧林（中英日；試玩這一條本來就整條拿掉）；檢索的相近詞進 `HELP_LATE`（大漠、沙漠……、沙棠、不溺……、鄧林、夸父、樹蔭……、暑、太熱、中暑……，中英日）。「下一步」走走看看多一條「到大漠找鄧林」（`nextSideLate()`，造得了船、還沒進過鄧林才列）。
- 試玩剪字：`STRICT` 加沙棠、鄧林、夸父，`STRICT_EN` 加 shatang、Deng Grove、Kuafu，`LATER_KEYS` 加棠、沙棠，`BLANK_FNS` 加 `shuWord`，`BLANK_ALL` 加 `shuWarn`、`dengEnter`；`DEMO_SWAP` 棠→果、`DEMO_NOT` 加沙棠。`smoke-demo.mjs` 的 v0.10.15「試玩看得到的說明」那一項：一頓的菜本身試玩拿不到（沙棠）時，那一頓在打出來的檔裡整條剪掉不算錯；留著的幾頓照舊逐欄比（五穀的菜也在 `DEMO_NOT`，照舊比）。
- 冒煙測試多四項（v0.9.201）：每塊陸上大漠有鄧林、綠洲邊一到三棵沙棠；大漠白天光身 0.4、內襯＋鐵甲 0.8、只剩內襯 0.6、脫光回 0.4，力那一條寫暑、提示指著它，鄧林樹蔭底下不掉、狀態列寫鄧林，烤鰼鰼魚那一頓不暑；吃沙棠落水倒數停著、紅框寫著；走進鄧林記下來、出題字、大地圖畫得出來。v0.7 那一項「大漠白天掉 0.4」改成照身上厚的件數算。`scripts/gen-check.mjs` 多查第七版每塊陸上大漠的鄧林（林心是樹、灌水走得出四十格）與綠洲的沙棠（`dengProbs()`）。
- 引文出處：〈西山經〉、〈海外北經〉都照維基文庫《山海經》郭璞注本對過（ctext.org 擋自動抓取）。沙棠那一句與手上的版本逐字相同；夸父那一段維基文庫作「渴，欲得飲，飲於河、渭，河、渭不足」，照它寫。
- `GAME_VER` v0.9.201。
- **測試**：冒煙測試 2192/2192、零報錯（第一輪，自己一台伺服器）；`gen-check.mjs 80` 第七版與第五版都全過（第七版陸上大漠 423 塊都有鄧林、走得出四十格，保證有的綠洲 356 處池邊都有沙棠）；第五版的紙抽兩個種子、各三十六萬格，新舊程式逐格比零差異；試玩 37＋32（打出來的檔第一輪 36/37，就是上面那一項，改了以後全過）；桌面 28。

## v0.10.117 合進第一章 v0.9.201：大漠的沙棠、鄧林、暑（使用者定 2026-12-07，`docs/DAILY.md`〈二百七十九〉）

- **合進來的**：第一章 v0.9.201（沙棠、鄧林、暑；`G.dengAt`、`dengShade()`、`shuWear()`、`SHU_K`、`SHADE_TREES`、`p.deng`）。
- 合併時：存檔的欄位與讀檔的鍵照 `main` 的（多 `ch2`）再加 `deng`；狀態列地名的 `bio` 改成 `let`，紙背那一行（幽都 · 極夜）照舊先回；大地圖上的「鄧林」只畫在地上那一面（`!ub`，紙背不畫）。
- `docs/DAILY.md`〈二百七十九〉更正一句：沙燒得出玻璃瓶，只是海邊也採得到（原本寫「沙採了幾乎沒用處」）。
- 補穩 v0.10.81「結局第二輪畫面」那一項冒煙測試：斷長 15.8 息，原本跳到 15.5 息只剩 0.3 息，一幀慢一點結局就演完收掉（`CH2_END.on` 變 false、沒有報錯；這一版第一輪整體只有 17 幀，大漠的地域第一次被算到時找鄧林又多約 0.07 秒）；最後一格改停在片尾前一息（`CH2_END.len(kind) - 1`）。
- **測試**：冒煙測試 2397/2397、零報錯（第二輪；第一輪 2396/2397 是上面那一項）；不帶第二章那一半 10/10；試玩 37＋32；桌面 29；紙背走不走得通 12/12。測試服第 274 版、試玩預覽第 142 版。
- `GAME_VER` v0.10.117。

## v0.9.202 紙改成 3600×3600（使用者定 2026-12-07，docs/DAILY.md〈二百七十九〉）

使用者：「地圖改成統一的 3600*3600 吧，紙背也是 3600*3600」（看過做法說「開始」）；做到一半改定：「地界、不周山照 3600 擺，舊存檔留在 2400，試玩不變。」這一版只做地上（第一章）；紙背跟著紙的半寬 `G.WORLD_R` 一起變大，合進 `main` 時驗。`GAME_VER` v0.9.202。

- **第八版的紙**（`src/glyphs.js`）：`GEN_NEW` 8。紙半寬 `WORLD_R` 1800（`BIG_R = { 8: 1800 }`；`paper()` 先查它），比例 `PAPER[8]` 照第七版 0.96——地域的方塊 `ISLE_CELL` 240、大陸的起伏 `CONT_S`、紙邊收成海的 `CONT_EDGE`、扭 `REGION_WARP`、傳送點的間距 `GATE_*`、陸塊的下限 `MASS_BY[8]` 1100 都不放大，所以地域不變大、外圈多長地域。`ISLE_N` 改成 `Math.ceil(WORLD_R / ISLE_CELL)`（1800／240 不是整數；第一到第七版都是整數 5，不變）。
- **地界與不周山照 3600 的紙擺**：`zones()` 的 `ZR` 第八版就是 `WORLD_R` 1800（試玩第六版照舊 `ZONE_R6` 1000）；`fx`、`fy` 與沿邊挪的幅度照比例放大，地界本身的大小（`r`、`ext`、不周山的 `solid`）不放大，魔王戰場的手感不變。第三版起地界照比例直接落點、不找空位，所以同一個種子每一處的座標正好是第七版的一倍半（四捨五入差不到一格）；沒有新的相撞——量八十個種子：都在該在的方位、不出紙（最外的修蛇、封豨、大風連四周的海離紙邊兩三百格）、不碰本島、彼此不疊、壓到外島的 0 處。
- **陸地照舊兩成八到三成**：`CONT_LAND_BY[8]` 0.273（照第七版的 0.263 是 28.2%：大陸的門檻照整張紙取分位數，本島與地界在大紙上佔的比例小了，略調高）。
- **鄧林在大紙上挑得到**（`dengOf()`）：第八版大漠地域多了（八十張紙 973 塊，第七版 423），照原本的規矩挑不到的有六塊（小塊的大漠走不出四十格；大陸深處的大漠中間是山、沙在外圍）。先照原本的規矩挑（第七版挑得到的一格不變，`gen-check` 逐格比過第五、七版的地），挑不到再放寬：`dengOut(…, bySea)` 碰到外海（不是大陸、不是地界的水）也算走得出去——開船就到得了；再不行，四周留一格就好、往外找到一百五十六格、一圈二十四個方向（`DENG_RINGS_WIDE`、`DENG_ANGLES_WIDE`）。
- **存檔**：`GEN_KEEPS = [5, 7]`——第五版、第七版的存檔照舊在原本那張 2400 的紙上（`movePaper()` 不搬、`paperBad()` 不擋），地界也照舊在 2400 的位置，一格不動；新開的局、渡海開的新紙（`genHere()`）是第八版；試玩的存檔讀進完整版搬到第八版（`movePaper()` 照舊，提示「紙從 600×600 擴到 3600×3600」）。
- **鋪紙中**：開局、讀檔要先算整張紙的陸塊（`masses()`）與傳送點網（`gateNet()`）——這台機器的瀏覽器裡第七版約 0.74 息、第八版約 1.78 息（陸塊 0.81、傳送點網 0.97），手機上大約兩三倍，按下去畫面會停一下。起始頁的落筆、繼續遊戲、讀格、在這格落筆，手指或滑鼠一按下（還沒放開）就在落筆旁與「存檔」裡寫「鋪紙中……」（中英日），放開時遊戲才開始算，這一行來得及畫出來；這一下只會變成「要按兩次」的（覆蓋、讀別格）不寫；沒開成一息半後換回原本的話（別的話蓋過了就不動）。
- **生存之道「群島」**（中英日三份）：寫紙是 3600 見方、地界在紙的四方；試玩那一份沒有這一條，雜湊不換。
- **跟紙的大小有關的地方，一處一處的判斷**：
  - 照紙的半寬走、自己就跟著變大（不用改）：渡海的紙邊（`baseTile()` 出了 ±`WORLD_R` 是淼、`paperOut()`）、誰都不走出紙邊（`entities.js`）、霧飄到紙邊轉回（`world.js` 的 `FOG_EDGE`）、孤嶼的方塊（`SKERRY_CELL` 照紙鋪滿：一張紙平均 1828 座，第七版 791）、陸塊的格子（`MASS_CELL`）、傳送點網（間距不放大：一張紙平均 130.7 個，第七版 56.1；點亮給的膽氣 `GATE_COUR` 照舊一處六分，大紙上能拿的總數跟著多）、大地圖的範圍（`render.js` 最多 2×`WORLD_R`）、走過的地圖（十六格一塊、座標加 `EX_OFF` 8192，3600 也放得下）。
  - 照比例的北冥、南冥（`KUN_NORTH` 0.7 × `WORLD_R`：北邊 1260 格以外）、鵬落點（`pengDest()`）：照舊是紙的比例，跟著地界一起往外挪。
  - 跟地界的距離有關的，第八版照地界的比例 `WORLD_R／1250`＝1.44 放大（`game.js` 的 `zoneK()`；其餘各版照舊 `PAPER_NOW`）：鑿齒在西邊幾格外 `toothWest()` 288→432、蠱雕在南邊幾格外 `harpySouth()` 288→432、遠處指路 `nestHintR()` 240→360。
  - 跟陸塊大小有關的不放大：鵬找海、找陸的範圍 `paperK()`（第八版的地域、陸塊跟第七版一樣大），照舊 `PAPER_NOW` 的 1.5。
  - 地維、斷樁、地縫、碑照不周山的位置找（`nearestTile(z.x, z.y…)`），跟著不周山走；龍淵（深水）、洞庭（湖）的位置照比例、大小不變，`gen-check` 照舊查龍淵中心是深水、方舟開得進洞庭；海上的警告看膽氣（`SEA_WARN_LEVEL`），不看距離。
  - 搬紙提示裡「紙縮小了／紙展開了」「四方的地界照比例挪近／挪遠」照兩張紙的大小比：第八版地界跟著紙，照舊不用改，表裡補上第七版 0.96。走得到這一支的是試玩存的更舊的紙（例如第一版 2500×2500）：原本搬到 2400 是「縮小」，現在搬到 3600 是「紙展開了……擴到 3600×3600……挪遠了」（冒煙測試那一項跟著改）。
- **量到的**（同一個種子，第七版→第八版）：島心到地界中心的距離都是一倍半——不周山 1157→1736（到山腳 1005→1584）、修蛇洞庭 959→1439、封豨桑林 965→1447、大風青丘 955→1432、青龍龍淵 574→861、白虎虎嶺 582→873、朱雀丹穴 577→865、玄武玄洲 574→861（二十個種子的平均）。孤帆從本島外海照水路開到不周山山腳（一般水域一息 17.9 格、還沒斃的大魔王地界裡 7.1 格；三個種子）：約 50 息→約 90 息（一天 480 息的一成→近兩成）。整張紙的陸地 29.1%（第七版 29.1%）、一千一百格以上的陸塊平均 70.5 塊（第七版 29.2）、外圈（2400 那塊以外）陸上的地域平均 30.6 塊（八十張裡七十八張五種都有）、大漠地域 973 塊（第七版 423，鄧林都挑得到、都走得出去）（`gen-check 80`，八十個種子）。
- **還沒定、要使用者定的**：
  - **地名池在大紙上不夠**（v0.8.28／v0.8.29／v0.8.30 使用者定的「地名池比陸塊、陸上與海上傳送點都多」「從古籍地名挑」「不出現真實地名」）：第八版一張紙的大陸塊 66–87 塊、海上傳送點 39–50 處（三十個種子），古籍的陸塊名 57 個、海名 46 個不夠，`namePools()` 照 v0.8.29 留的退路拿字頭配字尾補（`NAME_HEAD`×`NAME_TAIL`）——但第八版變成常常用到，而湊出來的會撞上真實地名（竹島、青島、蘭嶼、鹿島、長島……）。陸上的傳送點 189 個古籍山名還夠。冒煙測試 v0.8.28、v0.8.30 那兩項照舊查「全是古籍地名」，第八版這兩項沒過，等使用者定：甲 補古籍地名（〈海外〉〈大荒〉諸經的國名、十洲記與《淮南子·地形訓》的海澤名等，每個名字對過原文、補英文日文）；乙 第八版陸塊取名的門檻提高（例如兩千格以上才請你取名），海上傳送點另想；丙 字頭配字尾照用，另加真實地名的黑名單。這一版先不改 `namePools()`：古籍的名字照舊排在前面，一批十二個，陸塊取過四十五個、海上的傳送點取過三十四個以後，那一批裡才會混進湊的。
- **測試**：`gen-check` 預設查第八、七、五版（`all` 多一個 8）：第八版的陸地也要兩成八到三成；另查紙半寬 1800、每一處地界的座標是第七版同一個種子的一倍半（差不到兩格）、外圈陸上的地域至少十塊四種；鄧林走得出去的那一項碰到外海也算（照 `dengOf()` 放寬的那一步）。冒煙測試：新局第八版、紙 1800、八處地界照 3600 的紙擺（往外那一軸是比例 × 1800、不出紙、不周山離島心 1600 格以上）、外圈有地域；第五、七版的存檔不搬也不標舊版、試玩的存檔搬到第八版；鑿齒那一項的西邊外島改找 480 格外；試玩搬紙那幾項的紙改成 3600；試玩存的第一版（2500）搬過來的提示改查「紙展開了……擴到 3600×3600……挪遠了」；七格地縫的畫法那一項，畫那一幀時照斃了共工以後的樣子算（還沒斃共工、魂環沒齊時不周山的風會把人推出地界——第八版的冒煙測試走到那裡時正是這樣，人被推走、縫不在畫面裡；縫本來就是斃了共工才撕開的）。
  - 跑的結果：冒煙測試 2191／2193（沒過的兩項是上面地名池那兩項；**地名池兩項由 v0.9.203 改規則解決**——遁門不再取名、照種子排好古籍地名，第八版只有最大的三十塊陸地問名字，三池都夠、不再拿字頭配字尾，見下一節）、`gen-check 80`（第八、七、五版各八十座）全過、第七版與第五版的地跟上一版逐格一樣（兩個種子 × 兩版各 64 萬格，差 0）、試玩打包 37／37、對著原始碼 32／32、桌面版 28／28。

## v0.9.203 遁門（使用者定 2026-12-08，docs/DAILY.md〈二百八十一〉）

使用者：「傳動系統需要大優化 請你幫忙給出最佳建議 我來裁決」（「遁門系統或者是其他的」）；看過建議（十一點）說「按照建議走」。v0.9.202 的 3600 紙上傳送點多（一張紙陸上 75–96、海上 34–50 處），每點亮一處、每登上一塊一千一百格以上的陸地都跳取名框，點亮全部、登上全部一局要跳 172–218 次（八十個種子，平均 192.2）；傳送只能走到樹前按 E；海上的津在海中央、得撐船才遁得過去；清單照遠近排成一長串。這一版照建議全改。`GAME_VER` v0.9.203。

- **改名**：玩家看得到的「傳送點」一律叫**遁門**（日文也寫遁門，英文 Waygate／waygate）、動作叫**遁**（英文 travel，日文「遁する」「遁で行ける」）；建木、扶桑、若木、海津照舊（英文 Jianmu／Fusang／Ruomu tree、sea ford）。改到的：提示與題字、遁門清單的標題（「遁門 · 寫一個地名」「點一處就遁」）、生存之道（中英日）與提要（`src/help-gist.js` 45、61）、字的說明（`src/glyphs.js` 的桑若建津與符紙、`src/ja-data.js`）、製作欄符紙那一行的註、成就「通衢」的說明（`src/ach.js` 的 `GATES`：「點亮十處遁門」，`id` 不動；`docs/ACHIEVEMENTS.md` 跟著）。內部的名字照舊（`p.gates`、`gateNet()`、`GATE_*`、`openTele()`／`teleTo()`／`doTele()`、`#tele`），舊存檔照讀。
- **第八版的網另走一條路**（`src/glyphs.js` 的 `gateNet8(seed, gates)`；第五、七版照原本那一套，一格不動）：原點那一棵、地界外那一圈照舊。
  - **陸上一個地域一棵**：中心在陸上的每個地域（`siteAt()` 的 `onLand`），從地域中心往外一圈一圈（`GATE_SITE_RINGS` 0–120 格 × `GATE_SITE_ANGLES` 16 個方向）找第一格：同一個地域、自己與四周八格都走得上去、不在地界與外圈旁、離綠洲溫泉 `GATE_WELL`=6 格以上、不在鄧林裡、**走得出去**（`walkOut()`：遁門那一格擋著，從四周八格灌水，走得到離門 `GATE_OUT`＝`DENG_OUT`＋2＝42 格外、或碰到外海；灌過走不出去的一片記著，同一片裡換一格站也不要）。那幾圈稀疏的點都不行時，照離中心的遠近一格一格找到 `GATE_SITE_FAR`=200 格（八十個種子裡只有一塊地域要這樣找）。地界外那一圈落在這個地域的陸上、走得出去，就算這個地域的那一棵。字照紙的東西分：東邊三分之一扶桑、西邊三分之一若木、中間建木（第七版以前扶桑、若木只在東邊、西邊大魔王地界外那一圈）。
  - **海津挪到岸邊**（`type: 'shore'`）：大陸塊（`MASS_MIN` 以上、不是本島與地界）在岸邊的粗格，照「周圍十三乘十三有幾成是海（`GATE_SHORE_OPEN`=6）＋陸塊多大」排先後，大的、面向開闊海的先挑；在粗格中心 `GATE_SHORE_R`=8 格內找站的那一格（`stand`：走得上去的陸地、不是灘）與面向（`face`，正東西南北；面前隔一格的三乘三都是海，放得下船，淼多的先挑），「津」立在站的那一格旁邊，是地上的字（`DB['津']`，在 `tiles` 裡）；從站的那一格往內陸走得出去（`dengOut()`）；兩兩至少 `GATE_SEA_MIN`、離別的遁門至少 `GATE_SHORE_GAP`=40，一張紙最多 `GATE_SHORE_MAX`=30 處。走到三格內點亮（坐船經過也算）；遁過來站在岸上、面向海，不問撐不撐船，要出海自己放船。舊存檔海中央的海津照舊要選一艘船。
  - **地界外那一圈照舊**（陸上優先，找不到陸地就在海上）：第八版那一圈多半是地界的護城海，八十個種子的六百四十處只有一處落在陸上，其餘是海上的「津」、叫地界的名字、遁過去照舊要撐船（見下面「還沒定的」）。
  - **量到的**（`gen-check 80`，八十個種子）：陸上（一個地域一棵）48–72 棵（平均 60.5），每個陸上的地域都有、都走得出去；岸邊的海津每張 30 處；地界外一圈每張 8 處；一張紙的遁門合計平均 99.5 處（v0.9.202 平均 130.7、第七版 56.1）。點亮一處長膽氣六分照舊，點亮全部能拿的膽氣從平均約 778 分降到約 591 分（第七版約 331 分）。
- **點亮不再問名字**（`game.js` 的 `gateAutoName(g)`、`glyphs.js` 的 `gateNames(seed)`）：第八版照種子排好——陸上的遁門照網的次序取陸上那一池（古籍山名 189 個），岸邊的海津取海上那一池（46 個），原點與地界外那一圈不在裡面、不重複；第五、七版的存檔往後點亮的取那一池第一個沒用過的；挑過的照舊，挑到一半關掉的讀檔時自己取（`nameResume()`）；地界外那一圈第一個點亮的照舊叫地界的名字。點亮時一張題字「點亮了一處遁門：招搖山」（`{ k: 'event', at, seal: '遁' }`，內文寫在哪裡、叫什麼、膽氣多少、往後怎麼遁），膽氣照舊 +6（`GATE_COUR`）。
- **陸塊只問最大的三十塊**（第八版；`glyphs.js` 的 `MASS_TOP`=30、`massTop(seed)`，`game.js` 的 `massNamed(m)`）：其餘的陸地登上不問、狀態列與大地圖不寫名字（寫地域），那裡的遁門照舊有自己的名字；第五、七版照舊一千一百格以上的都問。`namePools()` 第八版只拿古籍地名（陸塊那一池 57 個夠三十塊），不再拿字頭配字尾湊——v0.9.202 留給使用者的「地名池在大紙上不夠」就此解決。**一局要跳的取名框**（第八版一張紙點亮全部、登上全部）：172–218 次（平均 192.2）→ 30 次（八十個種子都是）。
- **隨處遁**（鍵不加、引路不動）：
  - 打開大地圖（M）點一處點亮過的遁門或惜字亭（滑鼠、手指點；拖曳不算，`mapClick()`／`mapGateAt()`），圖上朱圈加一條從你這裡畫過去的虛線，底下一行問「遁到「某處」？」、寫要花多少（`#map-dun`，`dunAsk()`／`dunRow()`）；按「遁」或 Enter 走（`dunGo()`），「不遁」或 Esc 放掉（`mapPickClear()`）。手柄：十字鍵往那個方向跳到最近的一處（`mapPickStep()`，放大著就把圖挪過去；引路時不搶），A 遁、B 放掉（`src/pad.js`）。點亮過的遁門都畫在大地圖上（圖的範圍把它們算進去、點畫大一點；岸邊的海津藍點、陸上的綠點、惜字亭一個朱色小方塊）。
  - 人在遁門（海上的不算）或惜字亭 `DUN_NEAR`=2 格內（`dunNear()`）：照舊符紙一、力十、飽八，當下就到。離門遠：符紙 `DUN_FAR`=2 張、力飽照舊，站定 `DUN_TIME`=3 息才遁（`dunStart()`／`tickDun()`、`p.dun` 不存檔），身旁一圈朱墨照進度畫滿、右上角一個「遁」（`render.js`，`dunFrac()`）；一走動、挨打（`hurt()`）、獸撲上來（`pounceCue()`，撲之前那一下）就散了（`dunStop()`），不耗符紙。
  - 魔王戰、試煉、落水、船上照舊遁不了（`gateBlock(n)`，`n` 是要幾張符紙；符紙不夠時說離門遠要兩張、走到門邊只要一張）；還沒斃的大魔王的地界照舊遁不進去。在亭或門前按 E 照舊開清單。
- **清單照八門分組**（`openTele()`、`gateRows()`、`BAMEN`、`bamenOf()`）：照那處遁門在原點的哪一方分八組，名字與方位照奇門遁甲八門的本位——八門配後天八卦的八宮：休門坎北、生門艮東北、傷門震東、杜門巽東南、景門離南、死門坤西南、驚門兌西、開門乾西北（後天八卦的方位見《周易·說卦傳》「帝出乎震」那一段）。只借名字與方位，不帶吉凶、不轉盤；遊戲裡不引原文。惜字亭與原點在「中宮」；組裡照遠近排；最近遁過的三處（`p.gateRecent`，`GATE_RECENT`=3，存檔帶著）排最上面。英文方位在前（North · Rest Door……），日文照漢字。
  - 出處的落差：八門是奇門遁甲的術語，成書遠在《山海經》之後；「遁甲」之名見於《後漢書·方術列傳》的序，八門配九宮的完整說法見於後世的奇門書。這裡當方位的名字用，不當《山海經》世界裡本來有的東西——要在遊戲裡引原文，得另外對過原書。
- **生存之道**（中英日三份）：「群島」寫第八版只問最大的三十塊；「遁門」整條改寫（點亮、大地圖點選、門邊一張當下到、離門遠兩張站定三息、會散、八門分組、遁到岸邊的海津站在岸上）；相近詞（`HELP_LATE` 的 `syn`：傳送、傳送點、瞬移、快速移動、飛、符紙；英文 teleport、fast travel、warp、waypoint；日文 転送、テレポート、ワープ、ファストトラベル）、專題「島與遁門」。試玩沒有遁門，試玩那一份不動、雜湊不換。
- **試玩**：`scripts/demo/cut.mjs` 加「遁」「海津」、waygate／sea ford／Eight Doors 進黑名單，「津」進 `LATER_KEYS`，新方法（`gateAutoName`、`gateRows`、`openTele`、`doTele`、`dunAsk`、`dunLabel`、`dunRow`、`dunGo`、`dunStart`、`dunStop`、`tickDun`、`BAMEN`）進 `BLANK_ALL`；`game.js` 的試玩剪字（`CUT`）加「遁」。
- **鋪紙中**：第八版開局、讀檔要算的整張紙——這台機器的瀏覽器裡陸塊約 1.30 息、遁門網約 1.78 息（五個種子平均）。同一台機器在 node 裡量，遁門網比 v0.9.202 的傳送點網多算一成多（1.21→1.37 息）；這次的機器比 v0.9.202 量的時候慢（那時瀏覽器裡陸塊 0.81、網 0.97 息）。起始頁按下就寫的「鋪紙中……」照舊。
- **測試**：冒煙測試第八版那一段重寫——網（每個地域一棵、岸邊的津、沒有海中央的津）、只有三十塊問名字、點亮自動取名與題字、三池都是古籍地名、登上沒名字的小陸塊不問、E 的清單照八門分組、遁到岸邊的津站在岸上不問船、離門遠站定三息（走動、挨打、獸撲都散、不耗符紙；滿三息耗兩張）、門邊一張當下到、Esc／十字鍵／點圖選門、最近遁過的存檔帶著、地界外一圈、廿二重以後照舊 +6；另加一段第七版的存檔（挑過的名字照舊、挑到一半的讀檔自己取、新點亮的取池子第一個、海中央的津照舊問撐不撐船、大陸塊照舊都問）。v0.8.28／v0.8.30 那兩項地名池照新規則改寫。`gen-check` 第八版另查 `gate8Probs()`（每個地域都有一棵且三乘三走得上去、走得出去；岸邊的津：站的那一格、面前放得下船、間距、最多三十；沒有海中央的津；名字排好、不重複、在對的那一池；三池全是古籍地名；要取名的陸塊就是最大的三十塊），印「v0.9.203 遁門」那一行（陸上、岸邊、地界外一圈落在陸上幾處與走不走得出去、要一格一格找的地域幾塊、要取名的陸塊）。第一次跑 `gen-check 80` 抓到三個種子：兩塊地域挑不到（一塊是地界外那一圈的樹落在那個地域的陸上，網把它算成那個地域的那一棵、`gen-check` 沒算；一塊是稀疏的那幾圈剛好都落在山裡）、一棵樹「走不出去」（網用 `dengOut()` 從樹那一格量四十格、`gen-check` 從樹旁那一格量，那片窟剛好四十格上下）——改成上面那套 `walkOut()`、加一格一格找的退路、兩邊照同一把尺算地界外那一圈。冒煙測試第七版那一段的存檔放第五格：起先放第六格，測試服的第六到八格是測試格（膽氣無窮、不會死、船不壞），點亮沒長膽氣，後面浪的那幾項也跟著在那一格跑、濤打不傷——查出原因改了格子，不是重跑。另補穩一項舊的：玻璃瓶取水那一串（一回跑到一半，毒蛛爬到身旁八格，具欄拿著石劍，E 先轉過去打牠、瓶子沒取到水，後面四項跟著倒）——取水前把身旁三格內的生靈挪開（`clearNear()`）。
- **還沒定、要使用者定的**：
  1. 第八版地界外那一圈幾乎都在海上、要撐船——要不要也挪到地界外的岸上（那一圈是護城的海，挪到岸上就離地界遠了）。
  2. 岸邊的津「面前放得下船」用的是三乘三都是水（淼或水）：近岸多是淺的水，淼（深海）常常在四格以外；要的話可改成面前要有幾格淼。
  3. 「走得出去」照鄧林那把尺（四十格外或碰到外海），不保證從海岸一路走得到；山可以用鎬鑿開。
  4. 扶桑、若木在第八版照紙的東西三分之一分；「在遁門邊」是兩格內（`DUN_NEAR`）；獸撲照撲之前那一下就散（還沒咬到）。
- 跑的結果：冒煙測試 2205／2205（單獨跑、零報錯；前兩輪各抓到上面「測試」裡說的那兩件，查出原因改了再跑）、`gen-check 80`（第八、七、五版各八十座）全過、試玩打包 37／37、對著原始碼 32／32、桌面版 28／28。

## v0.10.118 合進第一章 v0.9.202–v0.9.203：紙改 3600×3600、遁門（使用者定 2026-12-07／12-08，`docs/DAILY.md`〈二百七十九〉〈二百八十一〉）

- **合進來的**：第一章 v0.9.202（第八版的紙 3600×3600、地界與不周山照 3600 擺、舊存檔留在 2400）與 v0.9.203（遁門：一個地域一棵、門自動命名、只給最大的三十塊陸塊取名、隨處遁、大地圖點選、八門分組、海津挪到岸邊）。
- 合併時（`src/game.js`）：`openTele()` 照第一章的新寫法（八門分組、最近遁過的三處），開頭照舊接 `main` 的兩行——紙背先走根路（`ch2.openRoots()`），沒有根路就說紙背傳不出去；存檔的欄位與讀檔的鍵照 `main` 的（多 `ch2`）再加 `gateRecent`。`src/render.js`：地上的海津（第七版以前海中央那種）紙背不畫；大地圖把點亮過的遁門算進範圍那一段只在地上算（`!ub`）；陸塊名與遁門的點照舊只在地上畫。
- **紙背的大地圖不點遁門**：大地圖在紙背畫的是紙背自己的座標，地上的遁門不畫，所以也點不得——`mapGateAt()` 在紙背回 `null`、`dunAsk()` 在紙背直接放掉、`mapPickStep()` 在紙背回 `false`（手柄十字鍵照舊移焦點，不會把放大的圖挪到地上的座標去）。在紙背按 E 照舊是根路。
- **紙背的根路跟新的網**：紙背若木的根照舊取 `G.gateNet(seed).list` 裡 `type: 'land'`、不是原點的那些（第八版就是一個地域一棵，加地界外那一圈落在陸上的），編號 `n` 加序號照舊；岸邊的海津（`type: 'shore'`）不算若木、到不了紙背（`rootRows()` 找不到它的根，照舊略過）。第五、七版的存檔照舊在 2400 的紙上，紙背也照舊（四維的結照 `G.WORLD_R` 在紙背四角，跟著那張紙的大小）。
- **紙背兩處「傳送」改成遁**：斷之後地上若木旁按 E 的問答「寫一個地名（遁）」（`ch2/back.js` 的 `askTree()`，中英日照第一章那一句），拓的拓片說明「紙背也有遁用的紙」（`ch2/kin.js`）；冒煙測試 v0.10.16 那一項跟著查「寫一個地名（遁）」。紙背檢索的相近詞照舊（「瞬移」「teleport」「テレポート」留著，玩家會這樣打）。
- **結的那棵若木要在同一塊紙上**（`ch2/back.js` 的 `layout()`）：四角的結原本接「最近的那棵若木」（`knotsOf()`），不看在哪一塊紙上。3600 的紙上四角離陸地遠，西南的結最近的那棵常在骨縫另一頭（十二個種子有五個；2400 的紙十二個裡有一個，差三格）——后土帶你去結、根路清單標「往結」的那一條，都會帶到別塊紙上。紙背生好以後改挑同一塊紙上、不在骨裡的最近一棵（挑不到才照舊）；2400 的舊存檔除了那極少數，挑到的都跟原本一樣。量到的（同一塊紙上，十二個種子）：2400 的紙 41–512 格，3600 的紙 83–1439 格，西南最遠——結比原本遠一倍到三倍，后土帶路要走三四分鐘（見「還沒定的」）。`scripts/ch2-reach.mjs` 多查每個結在同一塊紙上有一棵走得到的若木，印出距離。
- **冒煙測試跟著 3600 的紙改的**（只改測試，遊戲照舊）：結走到若木（v0.10.9／v0.10.10／v0.10.11 三項）與從地縫走到第一塊大廳（v0.10.39）的搜尋上限照紙的面積放大（2400 時二十萬格、一百四十萬格夠，3600 的紙一塊大了一倍多）；若華摘回來那一項（v0.10.7）——最近地縫的那條根在大空腔裡，放下的若華記成一處明（v0.10.52 的規矩），先把明拿掉再量；玄蛇那一項（v0.10.11）——牠生在人身旁十四到二十四格的黑水上，那一帶天然的黑水少、隨機抽不到，先鋪一圈再量、量完還原；地縫「再按一次」貼著縫那一項（v0.10.93）——照斃了共工以後的樣子量（同第一章 v0.9.202：還沒斃共工，不周山的風在等的那三成息裡就把人推開一百六十多格）；斷之後若木旁的問答那一項（v0.10.16）多記問答的樣子（`tq16`），並修好上一輪我改字時把 `g.talkPick(1)` 誤包進註解；名籤、題字與觸控鈕那一項（v0.9.199）每一處重量觸控鈕、多等一幀再擺（整套跑、機器忙時量到 6.8%，單獨跑三回都是 0）。
- **還沒定、要使用者定的**：3600 的紙背上四角的結離若木遠（見上）。這一版照使用者定的「四維在紙的四角」不動，等使用者玩過再定：甲 照舊（第一次走過去遠，繫過以後靠網目、明來回）；乙 3600 的紙上把結往裡挪到 2400 時的格數（離正中約一千一百格的對角，還在四角那一方，只是不貼紙邊）。
- `docs/DAILY.md`：〈二百七十九〉補「後來改定」（地界照 3600 擺，到共工的路長一倍半；龍虎榜不分紙）；新寫〈二百八十〉（字民：一種三個、二十四天遠遊、信乙丙、炙析初、兩條放寬，《說文》原文出處）與〈二百八十一〉（遁門：卡在哪、定的六項、量到的、出處的落差、合進紙背、還沒定的四件）。`CLAUDE.md`：DAILY 的範圍到〈二百八十一〉；介面用語加「遁門」「遁」；字民那一條寫進十二月八日定的。
- `GAME_VER` v0.10.118。
- **測試**：冒煙測試 2410/2410、零報錯（第五輪，機器上沒有別的瀏覽器在跑；第一輪 2403/2410 是上面那幾項跟著 3600 的紙改的測試與「結的那棵若木」；第二輪我加的診斷欄位在那一段把 `btns()` 當陣列用、整段中斷；第三輪 2409/2410 是斷之後問答那一項——那一刻正好問著陸地的名字（`naming`），先挑掉；第四輪 2409/2410 是結局大棋盤每幀耗時那一項，那一輪別的分身同時開著瀏覽器、每秒只剩 10 幀）；不帶第二章那一半 10/10；試玩 37/37、對著原始碼 32/32；桌面版 29/29；紙背 `ch2-reach` 12/12（多查每個結在同一塊紙上有一棵走得到的若木）。測試服第 275 版、試玩預覽第 143 版已發佈。

## v0.9.204 字民：三座村、一種三個、住滿二十四天遠遊、信（乙丙）、兩條放寬（使用者定 2026-12-08，docs/DAILY.md〈二百八十〉）

使用者定的五件：村子加到三座（「範圍可以廣一些、到其他島上」）、一種字民三個（一座村每種一個）、「字民住滿24天遠遊」（不消亡）、信照乙丙（乙：言從字來、在井邊寫成；丙：報信＋傳聞）、兩條放寬（外面兩座村的甕先放一些穀；沒吃飽只停那一天的效果）。炙、析、初排 v0.9.206，這一版不做；同時做的扔掉鍵與拉框排 v0.9.205，在這一版後面。

- **外面兩座村**（`src/glyphs.js`）：`cunPair(seed, ok)` 照種子挑 `[近, 遠]`——候選是中心在陸上的地域（`siteAt()` 的 `onLand`，大陸塊上、不是本島與地界那塊，`cunOrder()` 照陸塊大小、再照種子排），從地域中心往外一圈一圈（`GATE_SITE_RINGS` × `GATE_SITE_ANGLES`）找第一個放得下七乘七連外圍 `CUN_PAD`=2 格的地方（`cunFit()`：整片都是大陸上走得上去的地，不是水、山、沼、溫泉、物與地標；離本島方框 `CUN_HOME`=40、地界連戰場與外一圈 `CUN_ZONE`=30、遁門 `CUN_GATE`=16、綠洲溫泉 `CUN_WELL`=18、鄧林 `CUN_DENG`=12 格以上；從井走得出去 `cunOut()`，灌三十格 `CUN_OUT_R` 或碰到外海，走不出去的那一片記在 `cunDead` 不再灌）。近的那座離原點 `CUN_NEAR`（紙半寬的兩成五到五成），遠的那座 `CUN_FAR`（五成到八成五），方向至少差 `CUN_APART`（九十度）、能不同塊陸地就不同塊；挑不到照序放寬（遠的那一圈 → 不限遠近 → 六十度 → 不限方向）。地域中心離那一圈太遠（`CUN_SLACK`=140）、同一塊陸地或方向差太少的先略過，不必一處處找位置（找位置要灌水，慢）。名字 `cunName()` 照村在原點的哪一方：東村、西南村……（英文 East Village，日文 東村、南西村……），撞名叫「東外村」。試玩（第六版）與第一、二版沒有。
- **擺進世界**（`src/world.js`）：`world.cuns`（地方物件，`id` 是 `cun2`／`cun3`、`idx` 1／2、`outer: true`，跟本島那座共用模板與井的讀法；不放進 `world.places`，「島上八處」、讀完這張紙、地圖資訊照舊八處）、`setCuns(sites)`（照模板在 `chunk()` 蓋印、井登記在 `placeTiles`、蓋過印的塊丟掉重生；換位置時舊的那兩座的塊也丟）、存檔記 `world.cuns`（左上角）、看見過的記進 `seen`；`markSeen()` 看見了才算發現（跟島上八處一樣初見名籤），小地圖、大地圖照地方畫。
- **新局、舊存檔**（`src/game.js` 的 `cunSetup(fresh)`）：新局取 `cunPair()` 的前兩個（照種子固定）；沒記外面兩座村的舊存檔另外篩——七乘七連外圍三格整片沒看過、沒改過（`diff`）的地方才放，挑定了存檔記著，之後不搬。`cunStock()` 在左上角那一格擺一口甕、放稷 `CUN_GRAIN`=12 份：三個字民吃四天、一個字吃十二天——夠你第一次渡海到那裡寫出字、回頭種地，不夠一直養著不管。本島的村門門楣角上刻著「海外另有村子——東北村、西北村」（種子 7 的兩座；還沒看見的才列）。
- **一種三個、各管各的村**：字民改照村記 `p.cun.vil[i]`（`min`／`shou`／`xin`、`ziNight`、`cunNight`、`talk`、報信用的 `low`／`hungry`／`ripe`／`ghostNight`／`houseDay`），本島那座是第 0 座；舊存檔的 `c.min`、`c.shou`、`c.ziNight`、`c.cunNight` 由 `cunMigrate()` 搬進 `c.vil[0]`。新的小幫手 `cunVils()`、`cunWell(i)`、`cunAt(x, y)`、`inCun(x, y, i)`、`cunDoorOf()`、`vil(i)`、`cunLabel(i)`、`folks(i)`、`folkEnt(i, 字)`、`fedToday(m)`、`isZimin(type)`（`DB` 的字、守、信標 `zimin`，`entities.js` 照這個認字民）。字民生靈帶 `vil`（不存檔，`cunTick()` 照記錄放回去）。每口村井一夜撈一回子、每座村的門一夜拓一回寸；子、寸擺進哪座村的屋就住哪座村，那座村已經有了就說「這座村已經有一個『字』了」。字的田快一成只管自己那座村（`cunFolkDay()` 吃那座村甕櫃裡的穀），守的屋寬一成也只管自己那座村（`ghostLimit()`、`cunRoom(x, y, lim, i)`），守夜照村（`shouWatch(V)`）。
- **遠遊**：住滿 `ZI_TRAVEL`=24 天的字民（從 `since` 起算，新寫的是寫成那天；舊存檔已經住著的是讀進這一版那天），天亮以後、天黑以前、不在魔王戰中，道別出門（`cunTravel()`、`ziTravel()`）：畫一個「遊」字、生靈收掉、位子空出來（同一種可以再寫）、記進 `c.gone`（最多三十筆）；人在那座村附近是貼著他的題字（印「遊」），不在就是小紙籤，見聞錄都記著。試玩沒有遠遊。
- **兩條放寬**：沒吃飽只停那一天的效果（`fedToday()`）——字的田不快、守不守夜也不寬屋、信不捎話也不帶傳聞；不再「連三天沒得吃就回字典」。沒屋住照舊連 `ZI_LEAVE`=3 天回字典。
- **信（乙）**：字、守都住在同一座村、你也跟守說過話了，跟字說話，他把偏旁「言」說給你（`ziYan()`；`ITEMS` 的「言」七畫、試玩 `DEMO_NOT`）；字還沒給時，守會說「字有一個字要說給你」，字會說「守也住進來了，你去跟他說說話」。拿著言站在那座村的井邊（兩格內）按 F（`placeXin()`：你自己就是人），第三個字民「信」走出字典，住進字或守住的那間屋（`xinSpot()`、`xinBorn()`）。《說文》卷三言部：「信，誠也。从人从言。會意。」（`WRIT` 的「信」、`DB` 的「信」照這一句；言字不引《說文》。）信一天也吃一份穀，三個字民裡他先吃。
- **信（丙）報信**：信吃飽的日子，換日時看自己那座村（`xinDay()`）——甕櫃的穀不夠全村吃三天（補足以前只報一次）、誰今天沒吃飽（新沒吃飽的才報）、田熟了（從沒熟到熟才報）；夜裡魄走近那座村（`xinWatch()`，一夜一回）、村裡的屋被撞壞（`xinHouse()`，由 `wallBroken()` 叫，一天一回）。都由 `xinSay()` 從你身旁浮起小紙籤「信捎話：東北村」，人在那座村 `ZI_NEAR`=40 格內不報（守會喊，自己也看得見）。
- **信（丙）傳聞**：信吃飽的日子每 `XIN_RUMOR`=3 天帶回一則（`xinRumor()`）：照自己那座村，挑最近的一處你還沒去過的地方（`rumorTargets()`：外面還沒看見的村、島上還沒看見的地方、沒進過的鄧林、沒看見的綠洲溫泉、沒登上的大陸塊；同一處不報兩次，自己那座村不算），虛線圈的圈心離那處最多 `RUMOR_R`=40 格的六成（照日子與種子定）、題字說大概在哪一方多少步；大地圖畫墨藍的虛線圈與名字打問號，圖也拉大到看得見；走到二十格內（`RUMOR_FOUND`）、看見、走進或登上就算找到（`rumorCheck()`），圈收掉。`p.rumors` 跟著存檔，最多 `RUMOR_KEEP`=24 則（先丟找到了的）。陸塊的落點 `massPoint()` 照種子與版快取。
- **見聞錄**：字典底下照村列——哪座村住著誰、第幾日走出字典、再幾天遠遊、今天沒吃飽、沒屋住；遠遊與回字典的紀錄；信帶回的傳聞（第幾日、哪座村的信、找到了沒）。字典的英文那一句改成照 `WRIT` 的英文欄（`ziWrote()`，原本守寫成時英文提示是中文）。
- **生存之道**（中英日三份）：「字民與村」整條改寫（言與信、三座村、甕裡先放穀、一座村每種一個、效果只管自己那座村、沒吃飽停那一天、連三天沒屋住回字典、住滿二十四天遠遊），提要第 34 條（`src/help-gist.js`）跟著改；相近詞進 `HELP_LATE` 的 `syn`（信、言、報信、捎話、傳聞、消息、送信；遠遊、字民走了、旅行；三座村、外面的村、別的村……英文 Xin、messenger、news、rumour、journey、three villages、village over the sea；日文 知らせ、うわさ、便り、伝言、旅立ち、ほかの村、海の向こうの村）。試玩那一份（`scripts/demo/help.mjs`）改成「沒吃飽只停那一天、連三天沒屋住回字典」，雜湊換成 `002c01bafc`。
- **下一步**（`nextSideLate()`）：還沒看見外面的村（膽氣到出海那一重 `SHIP_LEVEL` 以後）提「到海外找另外的村子」；有村字、守都在、還沒有信，提「請『信』走出字典」。
- **試玩**：沒有外面兩座村、信、言、遠遊、傳聞；`scripts/demo/cut.mjs` 加「傳聞」「遠遊」「三座村」「捎話」「人言為信」「海外另有村子」、英文 Xin／rumour、日文 うわさ／旅立 進黑名單，「信」「言」進 `LATER_KEYS`，新方法（`ziYan`、`placeXin`、`xinSpot`、`xinBorn`、`talkXin`、`xinDay`、`xinSay`、`xinWatch`、`xinHouse`、`rumorTargets`、`massPoint`、`rumorName`、`xinRumor`、`rumorCheck`、`cunTravel`、`ziTravel`、`cunSetup`、`cunStock`）進 `BLANK_FNS`；見聞錄的字典試玩不列守、信。
- **測試**：冒煙測試加「v0.9.204」一段——三座村的位置、名字、井與門、甕裡十二份稷、存檔記位置、本島村門列出海外的村；舊存檔（看過的、砌過磚的地方不放，兩座都挪）與 `load()` 讀沒記村的舊存檔、再讀回原本的；舊的字、守搬進本島那座、從讀檔那天起算；一座村每種一個、本島也能再有一個字；字吃自己那座村的穀、只催自己那座村的田；外面那座村的門楣一樣浮出寸；守只寬自己那座村的屋、沒吃飽那天不寬；言要先跟守說話、井邊兩格內、少守不成；報信（穀不夠、沒吃飽、不重報、田熟、人在村裡不報、魄近村一夜一回、屋壞一天一回）；傳聞（第三天才有、最近的那一處、圈心在六成以內、下一則換一處、沒吃飽不帶、大地圖框得進每一圈、走到就找到）；見聞錄；遠遊（第二十三天不走、夜裡不走、天亮走、題字、記錄、其他字民照舊、再寫一個）；下一步。v0.9.69、v0.9.195 兩段照「照村記」改寫，v0.9.69 的「連三天沒得吃就回字典」改成「沒吃飽只停那一天」、沒屋住改成挪到村外。v0.9.5 搬紙那一段的「舊存檔」是拿這一局的存檔改的，先拿掉外面兩座村與那兩口甕（真的舊存檔沒有，不然甕跟穀會被當成蓋在外面的東西收進那一包）。`smoke-demo` 加一項：試玩只有本島那座村。`gen-check` 加 `cunProbs()`（兩座都在、近的在那一圈、不在本島與地界那塊陸地、七乘七都走得上去、離地界與遁門夠遠、方向差六十度以上），印「v0.9.204 外面兩座村」那一行。
- **村裡的地**：外面的村蓋印以後，村裡那片草地不再長野生的苗田、柘、茶（`chunk()` 的 `tame`；大漠綠洲邊、川原河邊的草地本來會長，第一次跑冒煙測試就抓到種子 7 的西北村整片長成了穗、甕擺不上）；`setCuns()` 丟掉重生的塊時，那幾格記下的野生苗田也丟；換位置時舊的那兩座的塊也丟（不然讀別的存檔會留下蓋過印的村）。
- **搬紙**（`Game.movePaper()`）：舊紙上的外面兩座村不帶到新紙（`world.cuns` 拿掉、新紙上照沒看過沒改過的地方重挑），住在那裡的字民回字典（記進回過字典的次數），傳聞也清掉；本島那座照舊。現在要搬紙的只有第一到四版與試玩的存檔（都沒有外面的村），這一條是給以後再換紙用的。
- **量到的**：`gen-check 80`——第八版（3600 的紙）近的村離原點 451–898 格（平均 724）、遠的 906–1525 格（平均 1273）、方向差 90–180 度（平均 131），兩座都在不同塊陸地，八十座都在那一圈裡挑得到；第七版近的 347–826（平均 485）、遠的 606–1169（平均 823），那一圈裡挑不到、照序放寬的近 3 張、遠 2 張；第五版近的 343–588（平均 479）、遠的 355–1017（平均 801），同一塊陸地 6 張、遠的放寬 1 張。種子 7（冒煙測試那一局）是東北村（離原點 896 格，雪地）與西北村（1411 格，大漠）。挑一對村在 node 裡約 45–60 毫秒（新局開頭與舊存檔讀進來各一次）。
- **還沒定、要使用者定的**：
  1. 沒屋住照舊連三天回字典——要不要也像沒吃飽那樣放寬（例如只停那一天的效果）。
  2. 每寫成一個「字」都天雨粟（六份穀）、鬼夜哭（那一夜魄不出來）；三座村、加上遠遊以後可以再寫，等於每二十四天每座村能再拿一次。要不要只給一局頭一回（或每座村頭一回）。
  3. 報信裡「夜裡魄走近村子」要那隻魄真的在場才報；生靈只在你附近才走動，你不在那座村附近時魄多半不會生在那裡，這一條實際上很少報。要不要改成照那一夜估（例如那座村沒有守、沒有燈就報），或拿掉。
  4. 炙、析、初（還有秉）在 v0.9.122 已經是行字（第一次做那件事就寫成、只進字典），v0.9.206 要把它們做成字民，得先定：行字那一條拿掉改成字民、還是字民換別的字。
  5. 外面兩座村的距離（第八版近的平均 724 格、遠的 1273 格）與甕裡的十二份稷，照這樣可以嗎。
- **補穩四項舊測試**（`scripts/smoke.mjs`，只改測試；改號以後連跑幾輪，每輪抓到一項不同的、遊戲本身沒改）：一、v0.8.6 燧石：測試把人放上火島的燧石旁就取；種子 7 那座火島在 3600 的紙上是最大的三十塊陸地之一，登上會跳取名框（v0.9.203），框一開會清掉手上的動作——跳得早就取不到（改號後重跑時遇到一次，連帶後面鑿出燧石、做火蝕兩項也不過）。改成先登上、收掉取名框再取。二、「神志不清時操作一陣聽一陣不聽」：把計時歸零以後只等 200 毫秒就要看到換了，那一下卡了一格就沒更新到（第二輪遇到一次）；改成等到換了為止、最多 1.5 秒（換過來以後至少兩息才再換回去，不會等過頭）。三、v0.9.53「門底下不畫底塊」：門那一格拿去跟另一格白紙比顏色，v0.9.190 起紙有紋理，不同位置的紙本來就差 8–15，人站的地方每輪不同，第三輪差到 23（容許 18）；改成量完門，把同一格換成白紙重畫一次再比。四、v0.9.199「最小的手機上題字不壓到觸控鈕」：量的十幾秒裡新生的獸第一次被看見會自己跳初見名籤，佔了位置、題字讓到觸控鈕底下（第四輪 568×320 英文 4 處、最多 6.8%，上限 5%）；那一頁量的時候不跳自動的初見名籤（測試自己放的照放）。
- 跑的結果：冒煙測試 2229／2229、零報錯（改號成 v0.9.204 以後的第五輪；前四輪各 1 至 3 項沒過，都是上面「補穩四項舊測試」說的那幾項，改了測試、遊戲沒改）。改號以前的分身那兩輪：2229／2229（第二輪；第一輪 2225／2229，抓到三件改了：大漠那座村長成穗、甕擺不上；v0.9.5 搬紙那一段的舊存檔帶進了村裡的甕；第 34 條提要的英文超過 260 字。另一件是手柄「整理身上」那一項偶發（不碰字民的程式，那一輪畫面只有每秒 14 幀），第二輪過了），`gen-check 80`（第八、七、五版各八十座）全過，試玩打包 38／38、對著原始碼 33／33，桌面版 28／28。

## v0.10.119 合進第一章 v0.9.204 字民＋人在紙背換日照地上那張紙算（使用者定 2026-12-08，`docs/DAILY.md`〈二百八十〉）

- **合進來的**：第一章 v0.9.204（字民：三座村、一種三個、住滿二十四天遠遊、信（乙丙）、沒吃飽只停那一天）。
- 合併時：
  - `src/game.js` 三處衝突照 `main` 那份、加上第一章的改動：
    - 捉、打字民改用 `isZimin()`（字、守、信都算）。
    - 存檔與讀檔多了 `rumors`。
  - `src/render.js` 大地圖的傳聞虛線圈接在鄧林名字後面。
- **紙背的大地圖不畫傳聞**（`src/render.js`）：大地圖在紙背畫的是紙背自己的座標，信帶回的傳聞說的是地上的地方，所以 `rum` 在紙背是空的：
  - 不畫虛線圈。
  - 圖也不為它拉大。
- **人在紙背換日，地上的事照地上那張紙算**（查字民在紙背會不會讀錯紙時找到的，第二章上線以來就有）：
  - 換日（`newDay()`）裡的甕、缸裡的鯤、字民原本照 `this.world` 算。人在紙背時那是紙背那張，結果：
    - 地上甕裡、倉裡的果與穀那一天不保鮮。
    - 地上缸裡養的鯤被當成「缸沒了」，乾掉——下地縫過一夜，鯤就死了。
  - 新的 `dayWorlds()` 回傳地上那張；開過紙背的話，紙背那張也算。
  - `jarAge()` 兩張都算；囷照那張紙看（`qunAt(x, y, W)`）。
  - `kunDay()` 兩張紙有一張那一格是有水的缸就不乾；乾在囊外的也兩張都收。
- **字民在紙背那幾天，回到地上先補**：
  - `cunVils()` 照 `this.world` 找村，在紙背是空的。所以人在紙背時：
    - 擺子、寸、言不會在紙背寫出字民。
    - 屋被撞壞不報信。
    - 字民那一天也不算。
  - 原本要等回到地上、再過一次換日才補。這中間那半天字算沒吃飽：田不快、守不守夜、信不捎話。
  - 改成人在紙背換日時記 `cunLate`，回到地上的第一個更新就補（`cunDay()`）。
  - `cunFolkDay()` 照 `m.day` 一天一天補，同一天再叫不重複吃。
  - 讀檔時 `cunLate` 不記，照舊等下一次換日。
- **見聞錄在紙背也照地上的村列**：
  - `cunVils(W)` 可以指定哪張紙；見聞錄的字典與 `cunLabel()` 用地上那張。
  - 原本在紙背翻見聞錄，村裡住著誰那幾行整段不見，遠遊紀錄裡外面的村名是空的。
- **冒煙測試**加「v0.10.119」三項（在 v0.10.87 那一段的紙背旁邊）：
  - 把紙背設成現在這張紙再換日：地上缸裡的鯤還在缸裡、地上甕裡的果日子往後挪一天。
  - 字民在紙背那天不算、回到地上第一個更新就補（吃了村甕的稷、屋算住著）。
  - 紙背的大地圖不畫傳聞的虛線圈、地上的畫；在紙背翻字典還列得出本島的村。
- **補穩一項舊測試**（v0.8.6 燧石，跟第一章 v0.9.204 同一處）：人放上火島時那塊陸地若是最大的三十塊之一會跳取名框、清掉手上的動作；改成先收掉取名框再取。
- `CLAUDE.md`：字民那一條補上這一版做了的（三座村、遠遊、信、兩條放寬、紙背那幾天回地上補）與還沒做的（炙、析、初跟行字撞了，等使用者定）。
- `GAME_VER` v0.10.119。
- **測試**：冒煙測試 2437/2437、零報錯（第一輪，機器上沒有別的瀏覽器在跑）、`smoke-noch2` 10/10、試玩打包 38/38、對著原始碼 33/33、桌面版 29/29；打包出來的三個檔與原始碼一致。

## v0.9.205 扔掉鍵、扔之前確認、調整介面的框拉邊改大小（使用者 2026-12-08、12-09）

使用者：「請設置一個'扔掉'鍵，觸控和鍵盤和手柄都要有」；看了調整介面的截圖又說：「這種框也要可以拖拽邊框變寬變窄變長變矮，太窄就強制欄位換行，不光可以移動方位。」聽了「扔」鈕在小畫面收進「⋯」以後說：「‘扔’其實很常用」「但是扔之前要確認一下」。

- **扔掉鍵**（`game.js` 的 keydown 接 `openToss()`，照舊先問扔多少、擱腳邊小囊）：
  - 鍵盤 <kbd>U</kbd>，<kbd>Delete</kbd> 也行；帶 Ctrl／Alt／Meta 不算（免得撞到瀏覽器或系統的組合鍵）。改鍵面板（`src/keys.js` 的 `ACTIONS`）多一列「扔掉（Delete 也行）」，跟別的鍵一樣整顆搬家。
  - 手柄十字鍵 ↓（`src/pad.js` 的 `DPAD.d` 從 `KeyR` 改成 `KeyU`）：十二顆鍵都有用處，挑了十字鍵 ↓——睡照舊在右搖桿往下撥（`FLICKS.d`）與指令盤；指令盤（`MENU`）多一顆「扔掉 U」；手柄連上的提示、手柄頁的讀數、生存之道、手柄說明裡的「↓ 睡」都改成「↓ 扔」。
  - 觸控「扔」情境鈕（`src/touch.js` 的 `MORE` 多 `KeyU`，旗子 `toss`）：`keysCtx()` 的 `toss` 是「囊裡選著東西、在岸上（不在船上、不在水裡）」，沒選東西時暗著。原本當成不常用、加進 `TOUCH.RARE`（小畫面收進「⋯」）；使用者說「‘扔’其實很常用」，改成不收：`RARE` 照舊只有神、彈、艙、餵，最小的手機也一直露著——量過直拿轉橫的 SE（100%、115%、130%）、SE 一代（同三級）、Z Flip 外螢幕、SE、iPhone 14，十一顆全亮都沒有互壓、沒出畫面，要收的畫面只收那四顆。調整介面也多一個「扔」的框（`layout.js` 的 `MORE`）。
- **扔之前確認**（使用者 12-09：「但是扔之前要確認一下」；`game.js`）：
  - 扔的框裡按「扔」不再一下就扔：鈕變成「確定扔掉」（掛 `.arm`，紅底），上面那句換成「真的扔掉 6 個「木」？」（整格的問「真的扔掉「鋼刀」這一格？」、照種類挑的問「真的扔掉挑好的 5 個「果」？」），再按一次才扔。`tossYes()` 頭一下只記 `toss.arm`、`tossArmShow()` 換字；第二下才照舊擱進腳邊的小囊。
  - 改了數量就回到挑：`tossSet()` 清掉 `toss.arm`（−、＋、拉桿、←→↑↓、Home／End、手柄右搖桿、照種類挑的每一行都經過它），確認的永遠是畫面上那個數。
  - 防連按：剛打開、剛按過的 `PAGE_GUARD`（0.3 秒，跟翻到最後一頁的「確定」同一個數）之內再按不算（`toss.at`、`toss.arm` 記時刻）；鍵盤按住 Enter／Space／Y 自動連發的不算（keydown 擋 `ev.repeat`）。這樣連按 A 或按住 Enter 不會一路按到扔掉。
  - 手柄 A、觸控點、滑鼠點按的都是同一顆鈕，一樣要兩下；Esc、手柄 B、「不扔」照舊一下就關、什麼都沒扔。
  - 生存之道「囊」中英日三份：拿掉「小畫面收在「⋯」裡」，加「按「扔」再按「確定扔掉」才扔」。框底下的按鍵說明不改（照舊「Enter 扔 · Esc 不扔」，按下去鈕自己換成「確定扔掉」）。
  - 按鍵列多「U 扔」（`data-need="toss"`，照同一個旗子露出）。
  - 舊的 Ctrl＋Shift＋Backspace、手柄按住 L1 R1 再按 Y 照舊。
  - 生存之道「囊」「操作」中英日三份改寫；試玩那一份（`scripts/demo/help.mjs`）的「操作」跟著改、換雜湊。
  - `src/fit.js` 試字級時「情境鈕全亮」從十顆變十一顆（註解跟著改）；冒煙測試 v0.9.183–v0.9.185 那幾項跟著把「扔」算進去。
- **調整介面拉邊改大小**（`src/layout.js`、`style.css`）：
  - 哪幾塊拉得動：會折行的才給拉把——具欄、囊、按鍵列、面前、狀態列寬高都拉得（`ITEMS` 選項 `sz: 'wh'`），訊息只拉寬窄（`sz: 'w'`，高矮跟著有幾則走，拉高了只是一段空白）。形狀固定的（印、五條、衣甲、經珠、小地圖、膽氣、圓鈕、搖桿、情境鈕）照舊只移位與縮放。衣甲沒給：電腦上它跟五個圈環接成一張 L 形紙籤，六格是定好的三格兩行，拉寬拉窄會把那張紙撕開；身上的數本來就會折行。
  - 選中一塊，四邊四角露出拉把（`HANDLES`；電腦 24 點、觸控與直拿轉橫 30 點）。拉邊改寬窄高矮、對邊不動；拉框裡面照舊是移位置；−／＋ 照舊整體縮放。
  - 存法：那一套的那一項多記 `w`、`h`（畫面上看到的點數，未乘 `s`）；`clean()` 照舊、還原這一顆與全部還原一起清掉；沒有 `w`、`h` 的舊設定照舊。
  - 位置：拉過邊的那一塊 `p.x` 照舊記中心，`p.y` 改記近的那條邊（上半畫面記上緣離頂、下半畫面記下緣離底）——寬是定的，高跟著內容變：囊多了格、字長了往畫面裡長，不往畫面外長（照中心記的話，底下那排多一行就有半行伸出畫面）。縮放也照那條邊縮（`transform-origin`）。沒拉過邊的照舊記中心，舊設定不動。
  - 套上去（`applyOne()`）：掛 `.lay-sz`，寬寫進 `--lay-w`（除以 zoom、原本 transform 的縮放與 `s`；寬過畫面就收到畫面裡）；有 `h` 的另掛 `.lay-szh`、寫 `--lay-h`。`style.css`：`.lay-sz` 寬照 `--lay-w`、`min-width: min-content`（再窄也有一格、一個字或最寬的那艘船）、不設上限；具欄、囊的格子換行（`flex-wrap`，先食後物、船的寬格照舊兩格五格寬）；面前、狀態列、按鍵列的字折行（按鍵說明一個鍵一段不拆開，狀態列在最小的手機上原本一行切掉的也照寬折行）；訊息每則不超過框寬。
  - 拉得比內容矮怎麼辦（決定）：高只當「至少這麼高」——拉得比內容高就留白；拉得比內容矮，拉把停在內容的高（`sizeTo()` 照這個寬排下來量一次 `contentH()`），不捲、不切。理由：具欄、囊捲起來，選著的那格可能捲到看不見，觸控又沒有好捲的手勢；字切掉更糟。要矮就拉寬，格子少排幾行自然矮。拉回內容那麼高（差兩點以內）就不記 `h`。
  - 字的那幾塊（狀態列、訊息、面前、按鍵列，選項 `em: 8`）再窄也有八個字寬，不拉成一字一行的直排（「要讀的字橫著寫」）。格子那兩排最窄一格。
  - 手柄：調整介面本來就只用滑鼠或手指（手柄那幾套也是用滑鼠拉），這次的拉把也一樣，沒做手柄操作。
  - 跟別的排法：觸控鈕自動排（`src/fit.js`）把拉過邊的當玩家挪過的（照舊另算 `m.fixed`）；`rowLines()` 不再把挪走的具欄、囊算進底下那一排；`sig()`、`capKey()` 把寬高也算進去，拉了就重排、重試字級。提示讓開介面（`markHud()`）量的是現在的框，拉過邊的具欄、囊照舊算要緊的介面。字級（`--fs`）照舊只放大字，框寬不變、字照寬折行。直拿轉橫量的是轉過的畫面（`vrect()`、`view()`）。
  - 「下一步」照狀態列底下擺（`game.js` 的 `placeNext()`）：狀態列挪過或拉過邊以後是 fixed，`offsetTop` 已經是版面上的位置，原本再加右上那一列的位移、多往下十幾點，順手改了。
  - 已知：在電腦上拉囊的邊，它離開底下那一排以後，具欄會照原本的置中排法往中間挪（跟挪位置一樣，「沒動過的照原本的排法」）；要的話把具欄也挪開。
- **合進 v0.9.204 字民**：這一版跟字民同時寫，字民先合進 `ch1`（v0.9.204），這一版接在後面合過來——衝突只有 `GAME_VER`（留 v0.9.205）與 CHANGELOG（照版號排）；生存之道「字民與村」（字民改的）與「囊」「操作」（這一版改的）自動合好，試玩那一份的雜湊對過。
- **測試跟著改的三處**（第一輪 2235／2238，三項都是測試、遊戲沒改）：
  1. 手柄「右搖桿往下撥照舊睡」：剛關掉指令盤，手柄那一圈還沒換回走路，搖桿這時已經推著，會被當成推著沒放、不算撥一下；關掉指令盤後多等 250 毫秒再撥。
  2. 改鍵「扔掉搬到 J」：點「改鍵」時暫停面板換成改鍵面板，Esc 一下就回到遊戲；原本按兩下，第二下又把暫停打開，J 按下去遊戲停著、扔開不了。改成按一下；「改鍵」不在暫停面板目前那一頁時先點「設定」（v0.9.190 分頁）。
  3. v0.9.183「擺得下的畫面不收」：多了「扔」，十一顆在 Z Flip 外螢幕（472×422）上擺不下了（十顆時擺得下）——照「擺不下才收」的規矩收進「⋯」，這是對的；那一項改成 iPhone 14、SE 兩種，Z Flip 另一項查「收的是神、彈、艙、餵，扔照舊露著（使用者：扔常用），沒有互壓、沒出畫面」。v0.9.183 那幾項的 `RARE` 也照舊是四顆、「⋯」展開那一排是神彈艙餵，收起來時另查扔露著。
- **測試**：冒煙測試加 v0.9.205 幾項——
  - 鍵盤：U、Delete 開扔，帶 Ctrl／Alt／Meta 不開，舊的三鍵照舊，按鍵列「U 扔」照情境（沒選、在水裡、在船上不列），沒選東西、在水裡各說一句。
  - 手柄：十字鍵 ↓ 真的開扔（B 關），指令盤有「扔掉 U」，右搖桿往下撥照舊睡。
  - 改鍵：「扔掉」在 U，搬到 J 跟見聞錄對調，真的按 J 開扔、按 U 開見聞錄。
  - 觸控：「扔」鈕沒選東西時暗、選了亮、不在 `RARE` 裡（不收進「⋯」）、點了開扔，框裡的「扔」點一下只變「確定扔掉」、再點一下才扔。
  - 扔之前確認（鍵盤與滑鼠）：U 打開馬上按 Enter 不算；過了 0.3 秒按 Enter 變「確定扔掉」、問「真的扔掉 6 個「木」？」、還沒扔；馬上再按不算；按住自動連發的 Enter、Space 不算；← 改成五個就回到「扔」與「扔掉幾個」；再按兩下才扔五個；剩一個時點兩下鈕，問的是「這一格」、第二下才扔；囊空了 U 不開。手柄那一項加：十字鍵 ↓ 打開，A 一下只變確定、再一下才扔（扔出來的小囊收回去，免得擋到後面的測試）。
  - 講扔的規矩的舊測試（v0.9.141、v0.9.143–v0.9.145：扔多少、照種類挑、成色日數帶著、合併、十九日散）改走 `tossGo()`：照舊一口氣扔完，按兩下、跳過 0.3 秒。
  - 加了確認以後第一輪：新加的各項都過，但另有三項舊的還是只按一下就算扔掉——手柄 L1＋R1＋Y 那一項的 A、鍵盤 Ctrl＋Shift＋Backspace 那一串的 Enter 與 Y。那一下只把鈕變成「確定扔掉」，框開著、遊戲停著，連帶後面幾項（落水的溺、墟的走向）跟著錯，讀小囊時碰到空值，整輪在第 1600 項中斷（8 項錯）。三處都改成按兩下（手柄中間隔 0.36 秒；鍵盤同一刻按的照 `tossGo()` 的做法跳過 0.3 秒），遊戲沒改。第二輪剩 3 項：新加的「確認」那一項把扔出來的小囊留在腳邊，下一段扔的併進那個舊囊（`tossSpot()` 先找身旁扔過的囊），「該多一個新囊」對不上、又在讀空值時中斷；那一項最後把自己扔出來的小囊收回去（跟手柄那一項一樣）。第三輪剩 1 項：v0.9.145「照種類挑」那一項最後的 Enter 還是按一下，改成按兩下（同樣跳過 0.3 秒）。
  - 拉邊（電腦，真的滑鼠拖）：選中的囊八個拉把（具欄、按鍵列、面前、狀態列也八個，訊息兩個，印、小地圖、暫停零個）；右邊拉到 280 點寬——左緣、底邊不動、排成好幾行、格子都在框裡也在畫面裡、照原本的順序、兩格寬的船還是兩格寬、記 `w`；上邊往上拉 60 點、記 `h`、底邊不動；下邊往上 30 點、上緣不動；再往上拉 400 點停在格子的高、`h` 不記；＋ 照底邊放大；關掉、重開都還在；第二套是原本的、第一套是拉過的；擱在人底下時紙籤讓開它（`markHud()` 量到的框就是拉過的框、算要緊的）；還原這一顆清掉、回到原本的樣子。
  - 拉邊（直拿轉橫的手機）：右邊的拉把至少 24 點，拉進去照轉過的畫面算、左緣與底邊不動、多排幾行、格子都在框裡，關掉調整介面也還在。
- 跑的結果：冒煙測試 2240／2240、零報錯（加了確認以後的第四輪）；試玩打包 38／38、對著原始碼 33／33；桌面版 28／28；打包出來的 `dist/xieyi.html`、`dist/xieyi-demo.html` 與原始碼一致。

## v0.10.120 合進第一章 v0.9.205：扔掉鍵、扔之前確認、調整介面的框拉邊改大小（使用者 2026-12-08、12-09，`docs/DAILY.md`〈二百八十二〉）

- **合進來的**：第一章 v0.9.205——扔掉鍵（鍵盤 U／Delete、手柄十字鍵 ↓、觸控「扔」，「扔」使用者說常用、不收進「⋯」）；扔之前確認（按「扔」先變紅底「確定扔掉」、問一句真的扔幾個，再按一次才扔）；調整介面的框拉邊改大小、太窄換行。
- 合併時：
  - `src/game.js` 三處衝突：`GAME_VER`；`openToss()` 的 `this.toss` 照 `main` 多帶 `sink`（站在紙背的黑水裡），加上確認要的 `at`、`arm`，「扔」那顆的字改由 `tossArmShow()` 寫；照種類挑的那一段，按過一下先換成「真的扔掉挑好的……」，再接黑水的警告。
  - 一格、幾個的那一段自動合好，但第一章把按過一下的問句寫在最後，會蓋掉 `main` 接在後面的黑水警告；改成問句後面也接 `sinkNote()`。
  - `index.html` 的按鍵列：紙背的「T 低頭看紙」與新的「U 扔」都留（中英日三份）；`style.css` 的 `#keys.n-under`、`#keys.n-toss` 併成一條。
  - `docs/CHANGELOG.md`：v0.9.204 那一節照第一章最後的版本（補穩四項、第五輪的結果），接 v0.10.119，再接 v0.9.205。
- **紙背的黑水裡也要確認**：站在黑水裡扔，鈕是「扔進黑水」，按一下變紅底「確定扔進黑水」（`ch2/back.js` 的 `sinkText('arm')`，中英日），問一句真的扔幾個，「扔下去就沉了，找不回來」那一行照舊留著；再按一次才沉。改了數量、剛打開的 0.3 秒、按住自動連發，都跟地上一樣。
- **冒煙測試**：紙背那三項扔（v0.10.26 紙背扔了跟著紙背存、v0.10.54 黑水裡沉、上了岸再扔）改走 `tossGo()`；黑水那一項加：按一下鈕變「確定扔進黑水」、問的是「真的扔掉 2 個」、警告還在、石還是五個，再按一下才沉。
- `docs/DAILY.md`〈二百八十二〉第二節第 5 點補黑水那一句。`CLAUDE.md`：DAILY 指到〈二百八十二〉；「測試」那一條補量位置、等動作、比顏色的寫法（v0.9.204–v0.9.205 補穩七項）；觸控那一條註明「扔」不收進「⋯」。
- `GAME_VER` v0.10.120。
- **測試**：冒煙測試 2448／2448、零報錯（第一輪）；`smoke-noch2` 10／10；試玩打包 38／38、對著原始碼 33／33；桌面版 29／29；打包出來的 `dist/xieyi.html`、`dist/xieyi-base.html`、`dist/xieyi-demo.html` 與原始碼一致。

## v0.9.206 字民炙、析、初；天雨粟只有頭一回；沒屋住只停那一天；拿掉魄近村的報信（使用者 2026-12-09「跟著你的建議走」，`docs/DAILY.md`〈二百八十〉〈二百八十三〉）

上一版問了九條，使用者：「跟著你的建議走」。第 1–4 條照建議做；第 5–9 條（外面兩座村的距離與甕裡的十二份稷、地界外那一圈遁門在海上、津要三乘三的水、「走得出去」的量法、紙背四角的結離若木多遠）照舊。

- **炙、析、初成了字民**（〈二百八十〉使用者「可以，兩條都做」的做法；行字照舊）：
  - 這三個字原本是行字（v0.9.122：在哪裡頭一回做那件事就寫成、只進字典）。照建議分成兩層：行字照舊；**字住進那座村以後，在那座村裡做那件事，字才從字典走出來成字民**。頭一回就在字住的村裡做，兩件事一起發生，只出一張題字「炙走出字典」，字典也一起記上（`folkBorn()` 不另說「寫成了」）。
  - 炙：在村裡的灶上烤肉（`stoveCook()`）。之後那座村的灶上烤的吃的，成色記 `q: 'zhi'`（`zhiQ()`；跟新穀、陳穀一樣分開疊、跟著進櫃與小囊），囊裡標「炙」，吃的時候飽多一成（`ZHI_EAT` = 1.1）。
  - 析：拿斧頭在村地砍倒樹（伐木那一段）。之後那座村村地的樹砍倒了，多一塊木（`xiWood()`、`XI_WOOD` = 1）。
  - 初：在村裡的屋裡修補衣甲（`repairWorn()`）。之後在那座村的屋裡修補，材料省一半（`chuNeed()`、`CHU_CUT` = 0.5）：每樣照一半算，零頭記在那座村的帳上（`v.chuOwe`），只要一塊麻布的布衣，這回一塊、下回不用；修成了才記帳。整回都被帳抵掉時，訊息寫「零份材料」，後面接一句初的話。
  - 跟字、守、信一樣：一座村每種一個、效果只管自己那座村、一天吃一份那座村甕櫃裡的穀、住滿二十四天遠遊（遠遊後在那座村再做一回那件事就能再寫）；打不得；面向他按 E 說話（`talkAct()`：《說文》怎麼說他、吃住、他做的事）。新字民住進字或守住的那間屋（`folkHome()` 借 `xinSpot()`），沒有就站在做那件事的地方旁邊。
  - 種類表 `FOLK` 多三種（鍵 `zhi`、`xi`、`chu`），換日吃穀（`cunDay()`）、見聞錄照村列、遠遊的話、英文名都照表走；`FOLK_ACT` 放三人的英文名、題字、說話。`glyphs.js` 的 `DB` 多三個字民（筆畫 8、8、7）、英文名 Zhi、Xi、Chu；`ja-data.js` 補日文介紹。
  - 「下一步」的走走看看多一條「在村裡寫出炙、析、初」（`folkActHint()`，字在、還缺哪幾個就列哪幾個；試玩整段剪掉）。
- **天雨粟、鬼夜哭一局只有頭一回**：有了三座村加遠遊，原本每寫成一個字都下六份穀、那一夜魄不出來，大約八天就有一個安全夜。改成一局只有頭一個字寫成時有（`ziBorn()` 看 `c.cry` 有沒有記過）；之後再寫的字（遠遊後再寫、別座村的字）安靜住進來，題字「字住進村裡」說一聲為什麼。
- **沒屋住也只停那一天**：v0.9.204 已經把「沒吃飽」放寬成只停那一天的效果；外面的村離得遠，屋被撞壞了趕不回去修，「沒屋住」也一樣放寬，不再連三天沒屋住就回字典（反正住滿二十四天會遠遊）。效果一律看 `folkOk()`：那一天吃飽、有屋住才做（字的苗快一成、守夜與村裡的屋寬一成、信捎話與帶傳聞、炙析初）。拿掉 `ZI_LEAVE` 與回字典的那三張題字；舊存檔裡記的「回過字典幾回」照舊列在見聞錄。說話、生存之道中英日跟著改。
- **拿掉「魄近村」的報信**（`xinWatch()`）：生靈只在你附近活動，你不在那座村附近時，魄不會出現在那裡，這一條幾乎報不出來；不另外做模擬。信的說話與生存之道跟著拿掉這一件，其餘（穀不夠、有人沒吃飽、田熟了、屋被撞壞、傳聞）照舊。
- 生存之道「字民與村」中英日：天雨粟寫明一局頭一回；加炙、析、初各一句；沒吃飽、沒屋住都只停那一天。檢索的相近詞（`HELP_LATE.syn`）中英日各加炙、析、初一組。試玩（只有字）：新方法加進 `scripts/demo/cut.mjs` 的 `BLANK_ALL`，`xinWatch` 從那裡拿掉。
- **測試**：改了三項舊的（字、守連三天沒屋住改成「留著、那天效果停」；信的報信拿掉魄近村那一半），加 v0.9.206 一段：頭一個字下穀、再寫的字不下並說明；下一步提示炙析初；在村裡的灶上烤肉寫出炙、之後烤的標「炙」飽多一成、村外的灶不算；炙說話引《說文》；拿斧頭在村地砍樹寫出析、之後多一塊木；在村裡的屋裡修補寫出初、之後一塊麻布的修補這回一塊下回零；見聞錄列出三人；三人齊了下一步不再提。
  - 第一輪 2247／2248：「三人齊了下一步不再提」那一項把「下一步」裡有沒有這一條當成提不提。可是「下一步」的條目一直都在，提不提看 `ok`（v0.9.204 的「信」也是這樣測），所以改成看 `ok`、提的不是這座村；遊戲沒改。
- 跑的結果：冒煙測試 2248／2248、零報錯（第二輪）；試玩打包 38／38、對著原始碼 33／33；桌面版 28／28；打包出來的 `dist/xieyi.html`、`dist/xieyi-demo.html` 與原始碼一致。
- **試玩補剪字**（合進 `ch1` 以後查打包出來的試玩才發現）：炙、析、初走出字典的題字與說話（`FOLK_ACT`）、資料表裡三人的介紹（中英日）、「炙」成色的提示原本還留在試玩的檔裡。試玩寫不出這三個字民，玩家看不到，但照規矩後面的台詞要剪。`scripts/demo/cut.mjs` 加：`BLANK_ALL` 加 `FOLK_ACT`，`STRICT` 加「字民「炙」」「字民「析」」「字民「初」」「有炙的村」，`STRICT_EN` 加「Zhi’s village」，`STRICT_JA` 加「炙のいる村」「炙のかまど」。英文不單寫 Zhi、Xi、Chu：行字的英文名、五穀那一條的楚（Chu）試玩都有。只改打包，遊戲沒改；試玩重打、對過原始碼，試玩測試 38／38、對著原始碼 33／33。

## v0.10.121 合進第一章 v0.9.206：字民炙、析、初；天雨粟只有頭一回；沒屋住只停那一天；拿掉魄近村的報信（使用者 2026-12-09「跟著你的建議走」，`docs/DAILY.md`〈二百八十三〉）

- **合進來的**：第一章 v0.9.206——行字照舊，字住進那座村以後在那座村裡做那件事（灶上烤肉、拿斧頭砍倒村地的樹、在村裡的屋裡修補衣甲），炙、析、初才從字典走出來成字民；炙烤的吃的飽多一成（成色 `q: 'zhi'`）、析多劈一塊木、初修補省一半材料（零頭記帳）；天雨粟、鬼夜哭一局只有頭一個字；沒吃飽、沒屋住都只停那一天（`folkOk()`）；拿掉魄近村的報信。
- 合併時：
  - `src/game.js` 三處衝突：`GAME_VER`；見聞錄照村列的那一段照 `main` 用 `cunVils(this.front || this.world)`（在紙背翻也列得出地上的村，v0.10.119），名字對照多炙、析、初；囊格的提示照 `main` 的燈帽 `hatMax()`，加上第一章的「炙」那一句。
  - `cunFolkDay()` 自動合好：`main` 的照 `m.day` 一天一天補（人在紙背的那幾天回到地上補，v0.10.119）加上第一章的「沒屋住也只停那一天」「沒屋住那天苗不快」。
  - 炙、析、初在紙背不算：`folkAct()`、`folkFor()` 第一章就擋了 `under()`（紙背的座標可能疊到地上的村），`main` 這裡照樣生效——紙背的灶、紙背的樹、紙背的屋都寫不出、也不加成。
- `CLAUDE.md`：字民那一條把「炙、析、初……怎麼做等使用者定（排 v0.9.206）」換成這一版做了的；DAILY 指到〈二百八十三〉。`docs/DAILY.md` 加〈二百八十三〉（照建議收九條：做的四條、照舊的五條、留著的缺口）。
- `GAME_VER` v0.10.121。
- **測試**：冒煙測試 2456／2456、零報錯（第一輪；第一章那一項「下一步」的測試已經改成看 `ok`）；`smoke-noch2` 10／10；試玩打包 38／38、對著原始碼 33／33；桌面版 29／29；打包出來的 `dist/xieyi.html`、`dist/xieyi-base.html`、`dist/xieyi-demo.html` 與原始碼一致。
- **試玩補剪字**（合進 `main` 以後補，跟第一章 v0.9.206 同一處）：炙、析、初的題字、說話、介紹與「炙」成色的提示，試玩打包時剪掉（`scripts/demo/cut.mjs`）。只改打包，遊戲沒改；試玩重打、對過原始碼，試玩測試 38／38、對著原始碼 33／33。

## v0.9.206 補：補穩四項冒煙測試（2026-12-10 使用者「要的」；正式庫 v0.9.206／v0.10.121 上線時抓到；只改測試）

- 這四項原本都是等一段固定的時間就驗，電腦忙、一幀拖過一百多毫秒時就會錯過。正式庫上線那天換了一台機器，三輪各錯一兩項、每輪錯的不一樣，同一份程式在測試庫全過。照 `CLAUDE.md`「等動作用『等到成立、設上限』」改：
  - v0.9.173「紙籤照遊戲走的時間倒數」：解除暫停以後等它收掉，上限從三息放寬到八息；沒過時記下 `halted`、`paused`、有沒有開著面板。
  - v0.6.4「霧淡出」：加上霧以後等畫到（`fogSeen`）為止，不再固定等 0.1 息。
  - v0.9.4「連畫面也停」：打開以後等 `body.halted` 掛上才記畫面的鐘，停著那段至少隔兩次重畫（`gate`），關上以後等鐘走了、`halted` 拿掉才驗（原本固定等 0.12、0.15 息）。同一段的 v0.8.30「面板開著遊戲停」是同一種寫法，一起改。
  - v0.9.141「手柄扔東西」：右搖桿撥到數真的變了才放（`flick()`，最多兩息），放開以後至少隔兩次重畫；L1 R1 按著、放開也改成至少隔兩次重畫（原本固定撥 0.22 息、等 0.16 息）。
- 遊戲的程式沒動，不重發。
- **測試**：冒煙測試 2248／2248、零報錯（第一輪；改的五項都過，手柄那項撥出來是 30→29→19→29、扔下一個剩 1 塊木）。
- 合進 `main`：`scripts/smoke.mjs` 自動合好，第二章這條線的同一批測試一樣改；`main` 的冒煙測試 2456／2456、零報錯（第一輪；改的五項都過）。

## v0.9.207 暖改「溫」：正中是舒適，冷熱兩邊都傷（使用者 2026-12-10，`docs/DAILY.md`〈二百八十四〉）

上一版列了五項要試玩後定的，使用者回：1 字民照顧不好不加減益；2 炙的成色照舊；3 不加「這一局不再問」；4 手柄 B、精簡介面照舊；5「暖要不改成『溫』，圓環或者長條正中間設一個標準舒適點，旁邊過熱或者過冷都會有損傷，損傷還是保持和之前過冷一樣，現在過熱也是掉那麼多」。照第 5 條提了做法與三個選擇，使用者：「跟著你的建議走，都選甲」。

- **溫**（`TEMP_MID` = 50、`TEMP_K` = 0.5、`TEMP_OK` = 12.5、`DESERT_HEAT` = 0.2、`TEMP_COLD_WARN` = 15、`TEMP_HOT_WARN` = 85）：0 到 100，正中 50 是舒適；少了冷、多了熱，到 0 凍、到 100 熱，兩邊都命每息 −3（凍照舊，熱同樣多）。死因多一個「熱」（中暑而亡，`DEATH_WORDS`），還魂時凍死的拉回 30、熱死的降回 70。
  - 冷的那一邊就是原本的暖：數值與速率都乘 `TEMP_K`，從舒適凍到底跟原本從滿凍到底一樣久——夜裡屋外一夜逍遙 10、初履 25、人間 35、宗師 50；雪域、水、沼、大漠夜寒、雪天站著不動都是原本的一半。火把、禦寒的衣甲、豆羹、逍遙照舊讓冷掉得慢。
  - 往舒適拉、不拉過頭（`toMid()`）：白天在溫和的地方冷熱兩邊都往 50 走（每息 0.75），寺這類庇護的格子更快（2.5）。
  - **甲1 大漠的白天往熱升**（`sunHot`）：屋外烈日下溫每息 +0.2，暑照舊每件厚的多一半（`SHU_K`）——光著 250 息到頂、穿四件厚的約 80 息；鄧林的樹蔭、烤鰼鰼魚那一頓、屋裡、水裡不曬。原本這裡是力不回反掉（`DESERT_STA` 拿掉），現在力照常回。「暑」的提示指著溫那一條。
  - **甲2 火邊只把冷的拉回舒適**：灶火、熔岩、溫泉兩格內（`heatNear`）冷的每息 +2 拉回 50，不會烤過頭；熱的照常退、退到 50 為止。泉邊、泡溫泉同樣只暖到舒適。
  - **甲3 熱氣**：吃烤的那九十息（至多一百五十）溫不往 50 下面掉（已經冷了就停在那裡），凍不傷命；熱的照常退到 50，熱死照扣。
  - 命回要溫在 50±12.5（原本暖七成五）；吃飽穿暖（`content()`）要 50±5，逍遙 50±15。
  - 數值提醒照離舒適多遠算（`vitalFracs()`：1 − |溫 − 50| ÷ 50）：離過一半閃黃、過四分之三閃紅並彈窗；警告框的標題不說「不到四分之一」，說「太冷」「太熱」，各給各的建議（建議與命那一條的字數縮回原本那麼長：最小的手機上英文三條一起見底，照舊一頁裝得下）。溫到 15 以下照舊「寒意侵身」，過 85 多一張「熱得發昏」（`p.warned.hot`）。
  - 黍酒（`food.warm` 改寫溫的數 6，原本暖 12）、冬天的《梅花三弄》（+7.5）只暖到舒適偏暖（62.5），已經熱了就不再升，提示寫實際升了多少；睡醒溫回 50。霧障照舊掉當前的一成（溫是往冷掉）。
- **介面**：條的名字改「溫」（英文 Temp、日文 温）。條上照溫度填，正中一道刻痕（`.bar.warm::before`）是舒適；冷的那一邊填藍、熱的那一邊填朱（`.tcold`／`.thot`），舒適時是原本的赭。電腦的圈環改從正下方起、順時針走：左半冷、正上方舒適、右半熱。**甲3**：熱氣不再寫「熱 40」，改成條底泛暖光（`.heat`）；暑也不再寫在力旁，改成溫條外一圈朱色虛線（`.shu`）；秒數與件數寫在指著時的提示（`title`）。條旁不再多一行字，左上角的衣甲不會被擠開。
- **舊存檔**：存檔多記 `wv: 2`；沒有的舊存檔，暖照原本的數乘 `TEMP_K` 讀成溫（滿的暖正好是舒適，凍到底照舊是 0）。
- 文字：生存之道「暖」那一條改成「溫」（中英日：舒適點、兩邊都傷、大漠白天熱、火邊不烤過頭、熱氣），命、難度、日夜、愜意、雪與雷雨、群島的大漠與雪原、霧障、五條數值的閃、釜甑、琴跟著改數字與說法；提要（`help-gist.js`）、引路（`tut.js`）、物品介紹（沼、漠、湯、鰼鰼魚、豆羹、黍酒與兩頓的說明，`glyphs.js`、`ja-data.js`）、登島的地域說明、料理表、霧障的問與報都改；檢索的相近詞加熱、中暑、溫度、舒適（中英日）、專題「五條數值」改掛「溫」。規格書的數值表與大漠、溫泉、霧障、睡覺幾段照改，`node scripts/spec-tables.mjs` 重產資料表。試玩那一份生存之道（`scripts/demo/help.mjs` 的難度、雪與雷雨、日夜、愜意）照改、換雜湊；`cut.mjs` 照原樣留著的那句雪原日文跟著新句子。
- **測試**：舊的改成溫的刻度（睡醒 50、回血的門檻兩邊都擋、雪域與一夜的冷是原本的一半、大漠白天量溫升而力照回、暑看溫條的 `.shu`、熔岩與溫泉從冷的那一邊量、黍酒 +6、警告與吃飽穿暖的基準 50……），加 v0.9.207 一段：溫和的地方兩邊都往舒適拉、火邊不烤過頭、熱氣守住舒適、到頂掉命與死因「熱」、熱得發昏與兩種警告、條的名字刻痕與顏色、舊存檔換算。
  - 第一輪 2251／2255，四項沒過：兩項是測試自己的錯（溫條的 `--p` 在圈環有過場動畫，讀計算值會讀到半途，改讀寫進去的值；逍遙那一項前面吃過烤的留著熱氣，熱氣現在會擋住往冷掉，量之前把熱氣清掉）；另兩項是真的：最小的手機英文版，三條一起見底的警告框（命、溫、愜意或命、飽、溫）擠成兩頁，第一頁沒有「知道了」——命那一條的建議多了「溫在舒適附近」、溫的建議前面又加了「太冷：」。標題已經說太冷太熱，建議就不再重複；命那一條改寫到跟原本一樣長。量過：360×640、640×360（英、日、繁）一頁裝得下，375×667 跟上一版一樣（命、溫、愜意那一組原本就分兩頁）。
  - 截圖看過電腦的圈環與手機的橫條（冷、舒適、熱、熱氣、暑）。手機橫條上名字與數寫在條上，正中剛好落在兩者之間，刻痕穿過去像「|22」；改成只在條的上下緣各露一小截（樣式，在第二輪之後改的，重新打包、試玩兩種再跑一次）。
- 跑的結果：冒煙測試 2255／2255、零報錯（第二輪）；試玩打包 38／38、對著原始碼 33／33；桌面版 28／28；打包出來的 `dist/xieyi.html`、`dist/xieyi-demo.html` 與原始碼一致。

## v0.9.207 補：漏改的兩處「暖」（2026-12-10，合進 `main` 前掃出來的）

- 琴譜上《梅花三弄》的說明還寫「暖 +15」（`src/glyphs.js` 的 `text`／`enText`、`src/ja-data.js` 的日文）：改成「溫 +8」「temperature +8」「温 +8」，跟生存之道琴那一條一樣。程式照舊加 15×`TEMP_K`＝7.5、只暖到舒適偏暖，提示寫實際升了多少；看得到的數取整寫 8。
- 第一次收成的提示「麥力、黍心、稷飽、稻氣、菽暖」改成「菽溫」（英文 beans: keeping warm、日文「豆は温」）；`glyphs.js` 五穀那段註解的「豆腎（冬藏：暖）」跟著改。
- 怎麼掃的：`src/`、`index.html`、試玩的兩支腳本裡所有的「暖」一個一個看（剩下的是暖烘烘、取暖、吃飽穿暖、暖光這類形容，與檢索的相近詞），英文的 warmth、warm +、日文的「暖 +」「は暖」也掃過。
- 遊戲的版號不動（只改字）。
- **測試**：冒煙測試 2255／2255、零報錯（第一輪）；試玩打包 38／38、對著原始碼 33／33；桌面版 28／28；打包出來的 `dist/xieyi.html`、`dist/xieyi-demo.html` 與原始碼一致。

## v0.10.122 合進第一章 v0.9.207：暖改「溫」，正中是舒適、冷熱兩邊都傷（使用者 2026-12-10「都選甲」，`docs/DAILY.md`〈二百八十四〉）

- **合進來的**：第一章 v0.9.207 與它的補（梅花三弄寫溫 +8、收成提示菽溫）——五維的「暖」改叫溫（英文 Temp、日文 温），0–100、正中 50 舒適，到 0 凍、到 100 熱，兩邊都命每息 −3；冷的那一半照原本的暖折半（`TEMP_K`），熱只從大漠白天屋外的烈日來（`DESERT_HEAT`，暑照舊加快、不再扣力）；火、熔岩、溫泉只把冷的拉回舒適（`toMid()`）；熱氣守住舒適、凍不傷命，畫成條上的暖光；電腦的圈環與觸控的橫條正中有刻痕、冷偏藍熱偏朱；舊存檔照 `wv` 換算（見 v0.9.207 那一節）。
- 合併時：
  - `src/game.js` 五處衝突：`GAME_VER`；溫的那一段照第一章整段換，往冷那一邊照 `main` 再乘紙背的玄裘（`this.ch2.coldK()`，v0.10.17）——紙背終日黑、照夜裡的冷算，折半以後凍到底的時間跟原本一樣，玄裘照舊再減一半；還魂照第一章的凍、熱兩行加 `main` 的毒那一行（`invertT`）；存檔照 `main` 的那一包加 `wv: 2`；讀檔照 `main` 的迴圈加第一章的換算。
  - 紙背的烤菌（`ch2/life.js`）原本暖 +6，照溫的刻度折成 +3（只暖到舒適偏暖，跟地上的吃的一樣），說明的中英日跟著改成「溫 +3」「temperature +3」「温 +3」；`ch2/back.js` 的 `coldK()` 註解跟著改。生存之道紙背那一段的「也暖身」是說吃了身上暖，不是數值的名字，照留。
  - 第二章的測試沒有量暖的數（玄裘那一項量的是 `coldK()` 的倍數、立冬之戰那幾項只是存回去），不用改。
- `CLAUDE.md`：一直有效的規矩加「溫」一條（刻度、兩邊都傷、熱從哪裡來、往冷乘 `TEMP_K`／往舒適用 `toMid()`、內部的鍵照舊叫 `warm`）；DAILY 指到〈二百八十四〉。`docs/DAILY.md` 加〈二百八十四〉（使用者回的五項、溫的做法與三個選擇、介面、舊存檔、留著的缺口）。
- `GAME_VER` v0.10.122。
- **測試**：冒煙測試 2463／2463、零報錯（第一輪）；`smoke-noch2` 10／10；試玩打包 38／38、對著原始碼 33／33；桌面版 29／29；打包出來的 `dist/xieyi.html`、`dist/xieyi-base.html`、`dist/xieyi-demo.html` 與原始碼一致。

## v0.9.207 補二：補穩三項冒煙測試（2026-12-10 使用者「要」；正式庫 v0.9.207／v0.10.122 上線時抓到；只改測試）

- 正式庫 `main` 上線那天第一輪錯了三項、第二輪全過。三項都是測試自己的等法不穩，照 `CLAUDE.md`「等動作用『等到成立、設上限』」改：
  - v0.9.80「第三方 Switch 2 手柄的右搖桿換成選裝備」：原本按住 RS、帽子往東都固定等 160 毫秒；而且近處晃來兇物時，RS 是打、不是換（v0.9.136），那一輪的讀數 `eq:false, s1:0` 就是沒換成。這一項只量換，所以這一段先把近處有兇物擋掉（`g.padFoeNear` 換成回 false，量完拿掉）；按住 RS 等到 `PAD.equip` 真的換了才放，帽子往東等到真的換了格才放，再按等到換回走路，放開都至少隔兩次重畫（`gate`）。
  - v0.9.74「學過的搖桿軸走得動」：原本固定推 600 毫秒，一幀拖長就走不到一格；改成推著等到人真的走了（上限 2.5 息）。
  - v0.7.1「什麼算空地」：量的那一格附近留著龍與鷹，牠們站到那一格上時，白紙、草這些也會算不是空地（`ents.at()` 掃整張生靈表）。量的那一下先把站在那一格上的生靈移出生靈表，量完放回去；這一段同步跑完，中間沒有一幀。
- 遊戲的程式沒動，不重發。
- **測試**：冒煙測試 2255／2255、零報錯（第一輪；改的三項都過）。
- 合進 `main`：`scripts/smoke.mjs` 自動合好，第二章這條線的同一批測試一樣改；`main` 的冒煙測試 2463／2463、零報錯（第一輪；改的三項都過）。

## v0.9.208 桌面版的匯出、寫生、截圖直接存進「下載」資料夾（2026-12-10 使用者「好的」；Steam 接手清單 A3）

- **原本**：桌面版（Electron 的殼）裡，匯出存檔、吐槽的「存成檔案」、寫生、`\` 截圖都退回網頁的 `<a download>`，`desktop/main.js` 沒處理下載：Electron 會跳另存新檔的視窗（全螢幕、Steam Deck 上不好按）；而且頁面是從本機檔案開的，Chromium 不認 `<a download>` 給的檔名，存下來的檔叫「download」、沒有副檔名（桌面冒煙測試量到的）。
- **現在**：殼多一條 `disk:saveFile`（`desktop/main.js`；`preload.js` 給頁面 `XIEYI_DISK.saveFile(名, 位元組)`），不跳視窗、直接寫進系統的「下載」資料夾（`app.getPath('downloads')`，跟網頁版下載存的地方一樣；測試用環境變數 `XIEYI_DOWNLOADS` 指到別處）：
  - 檔名照遊戲給的（中文照寫，例如「墨畫蒼生-截圖-第1日-卯時.png」）；拿掉路徑、Windows 不收的字元 `<>:"/\|?*` 與控制字元換成 `_`、去掉結尾的點與空白、最長 120 字（`dlName()`）；同名就寫成「名 (2).副檔名」，不蓋舊檔（`dlPath()`）。
  - 只收 `.png`、`.json`、`.txt`（截圖與寫生、存檔、吐槽），最大 64 MB（`DL_EXT`、`DL_MAX`）；先寫成 `.part` 再改名，寫到一半不留半個檔。
  - 頁面這邊：`Xfer.saveFile()` 在桌面版先交給殼（實際存的路徑記在 `Xfer.lastPath`），提示寫「檔名（在「下載」資料夾）」（`Xfer.saved()`，中英日；同名加了「 (2)」照實際的寫）——匯出一格、匯出原文、吐槽、寫生、截圖五處的提示都改過它。殼存不成才退回 `<a download>`。網頁版照舊。
  - 頁面裡萬一還有別的 `<a download>`：殼的 `will-download` 一樣不跳視窗、存進「下載」資料夾；沒有副檔名的照檔案類型補（`DL_MIME`），叫「download」的改名「InkWild-日期-時間」。
- 遊戲的規則沒動；存檔、Steam Cloud 的檔照舊寫在 `userData/saves`。Windows 實機（A3）還要使用者各按一次確認，`docs/STEAM-RELEASE.md` 的 A3 改寫成要看什麼。
- **測試**：桌面冒煙測試加三項（`desktop/smoke.mjs`，v0.9.208）：`saveFile` 中文檔名照寫、同名加「 (2)」、`..\..\evil:name?.json` 清成 `evil_name_.json`、`run.exe` 不收；`game.snapshot()` 真的寫出 PNG、提示寫「下載」資料夾；頁面裡一個普通的 `<a download>` 也不跳視窗、存成 `.json`。第一輪 30／31：最後那項存成了「download」（上面說的本機檔案頁面不認檔名），殼改成照類型補副檔名、改名以後 31／31。
- 跑的結果：冒煙測試 2255／2255、零報錯（第一輪）；試玩打包 38／38、對著原始碼 33／33；桌面版 31／31；打包出來的 `dist/xieyi.html`、`dist/xieyi-demo.html` 與原始碼一致。

## v0.10.123 合進第一章 v0.9.208：桌面版的匯出、寫生、截圖直接存進「下載」資料夾（2026-12-10 使用者「好的」；Steam 接手清單 A3）

- **合進來的**：第一章 v0.9.208——殼的 `disk:saveFile` 不跳另存新檔、照遊戲給的檔名寫進系統的「下載」資料夾（清掉 Windows 不收的字元、同名加「 (2)」、只收 png／json／txt）；`Xfer.saveFile()` 在桌面版先交給殼、提示寫「檔名（在「下載」資料夾）」（`Xfer.saved()`）；頁面裡萬一還有別的 `<a download>`，`will-download` 也照這樣存、沒副檔名的照類型補。
- 合併時：
  - `src/game.js` 一處衝突：`GAME_VER`（留 `main` 的往上加）。
  - `docs/CHANGELOG.md`、`docs/STEAM-RELEASE.md` 的衝突是兩邊各在鄰近的行加字：A1、A2 照 `main`（12-10 的文案草稿與重拍的截圖），A3 照第一章。
  - 第二章沒有自己存檔案的地方（`ch2/` 裡沒有下載），不用改；`desktop/` 自動合好，桌面冒煙測試在 `main` 多一項第二章的，加上這三項。
- `GAME_VER` v0.10.123。
- **測試**：冒煙測試 2463／2463、零報錯（第一輪）；`smoke-noch2` 10／10；試玩打包 38／38、對著原始碼 33／33；桌面版 32／32（第二章那一項加上這三項）；打包出來的 `dist/xieyi.html`、`dist/xieyi-base.html`、`dist/xieyi-demo.html` 與原始碼一致。

## v0.9.208 補：補穩三項冒煙測試（2026-12-11 使用者「先做b4以外的事」；正式庫 v0.9.208 上線時抓到；只改測試）

- 正式庫 `ch1` 上線那天第一輪錯了三項、第二輪全過（同一份程式在測試庫全過）。三項都是固定等一小段就量，照 `CLAUDE.md`「等動作用『等到成立、設上限』」改：
  - 「燈帽離開別的光又燒起來」：拿掉旁邊的燈以後，原本固定等 300 毫秒就看燭有沒有少，一幀拖長就還沒燒到（那一輪讀數 300）；改成等到燭真的少了（上限 3 息）。
  - v0.9.74「手柄拔掉以後提示列換回鍵盤」：原本固定等 120 毫秒；改成等到遊戲真的讀到手柄拔掉、提示列換回 WASD（上限 2.5 息）。
  - v0.9.79「左搖桿動過以後，帽子往東改成拉近」：左搖桿原本固定推 600 毫秒、帽子往東固定按 400 毫秒，那一輪帽子那一按遊戲沒讀到（`zin` 跟 `tile0` 一樣是 40）；改成推著等到人真的走了、按著等到真的拉近了才放，放開都至少隔兩次重畫（`gate`）。
- 遊戲的程式沒動，不重發。
- **測試**：冒煙測試 2255／2255、零報錯（第一輪；改的三項都過：燈帽燒到 299.95、拉近 40 → 44）。
- 合進 `main`：`scripts/smoke.mjs` 自動合好，第二章這條線的同一批測試一樣改；`main` 的冒煙測試 2463／2463、零報錯（第一輪；改的三項都過：燈帽燒到 299.92、拉近 40 → 44）。

## v0.9.209 桌面版裝上 steamworks.js 與 koffi（2026-12-11 使用者「好的」；Steam 接手清單 B4）

- **裝了什麼**：`desktop/package.json` 的 `dependencies` 加 `steamworks.js` 0.4.0（npm 上最新的一版，帶 Steam 可轉發的 steam_api 函式庫）、`koffi` 2.16.4（免編譯的 FFI；照 `docs/STEAM-RELEASE.md` 5.3a 用 2.x，3.x 把原生檔拆到別的套件）。版號釘死（`--save-exact`），`package-lock.json` 跟著，CI 的 `npm ci` 照裝。殼裡的橋接（v0.9.54 成就、v0.9.104 世界榜、v0.9.118 Steam Deck 鍵盤、v0.9.184 Deck 字級）原本就寫好、用 try/catch 載入，沒裝時回 `no-module`；裝了以後沒有 App ID 時回 `no-appid`，有 App ID、Steam 沒開時回 `no-steam`，遊戲都照玩。
- **對過的**：
  - steamworks.js 的函式照它的型別檔（`client.d.ts`、`index.d.ts`）對過殼裡用到的每一個：`init`、`electronEnableSteamOverlay`、`achievement.activate`／`isActivated`、`localplayer.getSteamId().steamId64`、`utils.isSteamRunningOnSteamDeck`／`showFloatingGamepadTextInput`、`apps.currentGameLanguage`。
  - 世界榜要直接叫的 steam_api 符號，用 Windows（`steam_api64.dll` 的匯出表）、Linux（`libsteam_api.so`）兩份函式庫都對過：三個介面的存取函式有 `SteamUserStats_v012`、`SteamUtils_v010`、`SteamFriends_v017`（殼照清單由新到舊試，v013、v011 這些沒有的跳過），八個函式（找榜、上傳、下載、讀一筆、輪詢兩個、名字兩個）都在；`SteamAPI_ManualDispatch_GetAPICallResult` 也在（5.3a 第 3 步的備案用得到）。回呼結構的大小與位移照 Steam 標頭的對齊再算一次，跟殼裡寫的一樣。
- **殼**（`desktop/main.js`）：找 steam_api 的路徑（`steamLibPath()`）與宣告世界榜函式（`lbFuncs()`）抽出來，`lbApi()` 與測試共用；設了 `XIEYI_TEST_LIBS=1` 才多開一個 `steam:libs` 檢查——載入 steamworks.js、koffi、steam_api，宣告世界榜的八個函式與三個存取函式（只找符號、不呼叫），回報載不載得進來。
- **打包**（`desktop/pack.mjs`）：兩個套件只帶目標平台的原生檔——koffi 帶了十八個平台（26 MB），Windows 版只留 `win32_x64`、Linux 版只留 `linux_x64`；steamworks.js 只留 `win64` 或 `linux64`，連結用的 `.lib` 不帶；koffi 的原始碼、安裝時才用的、文件也不帶。koffi、steamworks.js 都只會載入自己平台那一份（照 `platform_arch`／`platform` 挑），剪掉的用不到。Linux 版打包出來 `app.asar.unpacked` 裡只剩三個原生檔（3.8 MB）。
- **測試**（`desktop/smoke.mjs`）：原本驗 `no-module` 的三項（成就、世界榜、Steam Deck 鍵盤）改驗 `no-appid`；加一輪「給 App ID（480，Valve 給開發者試的 Spacewar，只為了讓殼去叫 `SteamAPI_Init`）、Steam 沒開」：狀態、世界榜、鍵盤都回 `no-steam`，起始頁照開；載入檢查回報 koffi 2.16.4、steam_api 載得進來、八個函式與三個存取函式都找得到。`launch()` 多收一組環境變數，開之前先清掉外面帶進來的 `XIEYI_STEAM_APPID`、`SteamAppId`、`XIEYI_TEST_LIBS`。
- 文件：`docs/STEAM-RELEASE.md` 接手清單 B4 打勾、寫清做了什麼與怎麼驗；5.3 第 4 步、5.3a 第 1 步註明裝好了；`desktop/README.md` 的 Steamworks 一條改寫。拿到 App ID 以後的實測照 5.3 第 5 步、5.3a 第 3 步。
- 遊戲本身沒改；`GAME_VER` v0.9.209（桌面打包的 exe 版本號跟著它）。
- 跑的結果：冒煙測試 2255／2255、零報錯（第一輪）；試玩打包 38／38、對著原始碼 33／33；桌面版 33／33（沒打包的殼，與在這裡打包好的 Linux 版 `out/InkWild-linux-x64/InkWild` 都是；Windows 版等 Actions 打包後跑同一套）。

## v0.10.124 合進第一章 v0.9.209：桌面版裝上 steamworks.js 與 koffi（2026-12-11 使用者「好的」；Steam 接手清單 B4）

- **合進來的**：第一章 v0.9.209——`desktop/package.json` 的 `dependencies` 加 `steamworks.js` 0.4.0、`koffi` 2.16.4（照版號釘死，lockfile 跟著）；`main.js` 的世界榜照 steamworks.js 帶的 steam_api 載（`steamLibPath()`，打包後換到 `app.asar.unpacked`），八個函式集中在 `lbFuncs()`；`pack.mjs` 只帶目標平台的原生檔（`NATIVE`、`otherNative()`）；桌面冒煙測試照 `no-appid`（沒有 App ID）、`no-steam`（有 App ID、Steam 沒開）驗，`XIEYI_TEST_LIBS=1` 才開的 `steam:libs` 查原生檔載不載得進來。
- **第一章 v0.9.209 在 Windows 上的實測**（測試庫 `ch1` 合併後 Actions 打包，1aee975）：沒打包的殼 33／33、打包好的 `InkWild.exe` 35／35（多圖示與版本兩項），零失敗。koffi 2.16.4 的 `win32_x64` 與 `steam_api64.dll` 在打包好的 exe 裡載得進來，世界榜八個函式與三個介面（`SteamUserStats_v012`、`SteamUtils_v010`、`SteamFriends_v017`）都宣告得出來——Windows 原生檔第一次實測。
- 合併時：
  - `src/game.js` 一處衝突：`GAME_VER`（留 `main` 的往上加）。
  - `desktop/pack.mjs` 一處衝突：`main` 那一行多了第二章（`extraResource` 把 `app/ch2` 放到 asar 外的 `resources/ch2`、`ignore` 擋 `/app/ch2`），第一章在同一行的 `ignore` 加了 `otherNative(p)`；兩邊都留。
  - `docs/STEAM-RELEASE.md`：B4 照第一章打勾，另補「第二章的擁有權照 5.3b 實測」；B5 照 `main`（表是七十條、第二章的十八條等 DLC 上架）。`docs/CHANGELOG.md` 是兩邊各在最後加一節。
  - 補 `docs/CHANGELOG.md` 一處漏掉的空行（v0.9.208 補那一節的標題前面）。
- **第二章的擁有權**（`main` 自己的）：`steam:dlc` 照舊只在 Steam 真的初始化、又有 DLC 的 App ID 時才問 `apps.isDlcInstalled()`，否則回 null、第二章照玩（不加 DRM，〈一百四十五〉）。steamworks.js 裝了以後，Steam 開著、兩個 App ID 都有時才會真的去問 Steam（等拿到 App ID 照 5.3b 實測）；這裡先查 Steam 沒開那一條退路：桌面冒煙測試在「有 App ID、Steam 沒開」那一輪多給一個 DLC 的 App ID（`XIEYI_CH2_DLC`），設定都齊了、只差 Steam 沒開，多查一項：第二章照樣載得進來、擁有權回 null 不是「沒買」（試玩版查的是照舊沒有第二章）。
- `GAME_VER` v0.10.124。
- **測試**：冒煙測試 2463／2463、零報錯（第一輪）；`smoke-noch2` 10／10；試玩打包 38／38、對著原始碼 33／33；桌面版 35／35（第一章的 33 項、第二章原有的一項、加上面那一項），沒打包的殼與在這裡打包好的 Linux 版（`out/InkWild-linux-x64/InkWild`）都是；打包好的 Linux 版 `resources/` 裡是 `app.asar`、`app.asar.unpacked`（只有 Linux 的三個原生檔，3.8 MB）、`ch2/ch2.js`，asar 裡沒有 `app/ch2`、沒有別的平台的原生檔。Windows 版等合進 `main` 後 Actions 打包跑同一套。

## v0.9.210 電腦上右下角：船艙不再壓著難度存檔小籤與底下那排（2026-12-11 使用者看 Steam 截圖：「這個地方重疊了 請重新渲染這一張」）

- **原因**：不是截圖拍壞，遊戲裡就是這樣。船艙（`#hold`，帶著船或在船上才露出來）一直離底 44 點、貼著右邊；v0.9.190 畫風搬進遊戲，右下角多了難度與存檔點的小籤（`#sd-save`），兩樣擺在同一個角，電腦上只要帶著船就疊在一起，船艙也壓著底下那排（具欄、囊）的右端。落水、倦的紅框（`#debuffs`，離底 260 點）在矮的畫面、130% 字級或帶好幾艘船時也壓到船艙。量了五種畫面（1280×720、1366×768、1600×900、1920×1080、2560×1440）× 兩種字級（100%、130%）× 不帶船／一艘／三艘 × 沒紅框／落水／倦，九十種裡六十三種有東西疊在一起。
- **做法**（`src/look.js` 的 `corners()`；只管電腦的畫風介面，觸控照舊）：
  - 底下那排照舊只讓左下的印、右下的小籤（`--sd-padL`／`--sd-padR`），先照這樣排好，量它的格子實際伸到哪（`rowBoxes()`：`.rowline` 撐滿整排寬，量裡面的具欄、囊、標籤）。
  - 船艙先疊在小籤正上方（離底寫進 `--hold-b`）；這樣會壓到底下那排，就抬到那排上面——底下那排不用讓、不折行，1920×1080 一排照舊一排。抬上去會頂著右上那一欄（狀態列、鈕、珠、小地圖、膽氣、同伴）時，才疊回小籤上、改由底下那排讓開它（小畫面帶好幾艘船時才會，多折一行）；疊在小籤上也頂著那一欄，小籤先收起來（`.sv-yield`），船艙坐小籤的位置。
  - 紅框照舊離底 260 點；那裡會壓到這一疊、或頂著右上那一欄，就改疊在這一疊正上方（`--db-b`）；還擺不下，擺到這一疊的左邊、底下那一疊的上面（`--db-r`）。紅框藏著時也先照「不壓這一疊」擺好，露出來那一下不疊。
  - 底下那排右邊讓出的寬，照舊只算小籤；船艙沒抬上去、紅框擺到跟它同高時，才連那幾塊一起讓（照伸得最左的那一塊）。
  - 船艙與紅框照視窗高度放大（`--hudz`），離底、離右的點數也跟著放大，寫進去之前先除掉縮放（`zoomOf()`）。
  - `style.css`：`html.sd:not(.rot) #hold` 的 `bottom` 讀 `--hold-b`，`#debuffs` 的 `bottom`／`right` 讀 `--db-b`／`--db-r`（沒寫照舊 44 點、260 點），`#sd-save.sv-yield` 收起。
- `src/game.js`：`buildHold()` 改了船艙的行數、`updateHUD()` 紅框一露出來或收起來，就叫一次 `XIEYI_STYLE.corners()` 重排，不等 `look.js` 下一回 0.7 息的 `tick()`；`placeMsg()`（正中「面前」那一行限寬）的障礙多算船艙（抬上去時跟那一行同高）；`placeLeft()`（底下兩排往右讓）的右牆只在船艙沒抬上去時才算它。
- **測試**：冒煙測試加一項，開 1920×1080 的 100%、1280×720 的 100% 與 130% 三種畫面，各帶一艘、三艘船，沒紅框與落水，十二種都量船艙、紅框、小籤、底下那排、右上那一欄、正中的提示與命條彼此不壓、不出畫面；船艙要貼著小籤或底下那排、抬上去時底下那排跟沒帶船時一樣高；1920×1080 帶一艘要抬上去、小籤照露（沒修的 v0.9.209 這一項不過）。上面那九十種，修好以後零種重疊（一格一格量）。
- `GAME_VER` v0.9.210。
- 跑的結果：冒煙測試 2256／2256、零報錯（第一輪）；試玩打包 38／38、對著原始碼 33／33；桌面版 33／33。Steam 商店截圖裡坐在孤帆上的兩張（05 海上遇蜃、07 修蛇）照這一版重拍，收在 `main`（v0.10.125）。

## v0.10.125 合進第一章 v0.9.210：船艙不再壓著右下角的難度存檔小籤與底下那排（2026-12-11 使用者看 Steam 截圖：「這個地方重疊了 請重新渲染這一張」）

- 合進 `ch1` 的 v0.9.210（見上面那一節）：船艙先疊在小籤上，會壓到底下那排（具欄、囊）就抬到那排上面、那排照舊不折行；抬上去頂著右上那一欄才疊回小籤、由那排讓開；落水與倦的紅框不壓船艙、不頂進右上那一欄；正中那一行讓開船艙。
- 第二章：紙背的右下角沒有另外擺東西（守紙那一條在正上方），帶著船下到紙背也照這樣排，不用另外改。
- **Steam 商店截圖重拍兩張**（`assets/steam/screenshots/`）：`05-sea-shen.jpg`（海上遇蜃）、`07-xiushe.jpg`（修蛇）都坐在孤帆上，v0.9.207 那一版船艙壓著右下角的小籤與囊的右端；照 v0.9.210 的正式版（第一章；測試庫的程式配正式服的 `src/server.js`，只在本機打來拍，沒有提交）重拍，場面照舊（`capture-shots.mjs` 沒改）。九張仍是 5.7MB。`assets/steam/README.md` 註明。
- 合併：`src/game.js` 的 `GAME_VER` 照 `main` 往上加；`docs/CHANGELOG.md` 兩邊各在最後加一節。
- `GAME_VER` v0.10.125。
- **測試**：冒煙測試 2464／2464、零報錯（第一輪；中途容器重開斷過一次，重跑）；`smoke-noch2` 10／10；試玩打包 38／38、對著原始碼 33／33；桌面版 35／35。

## v0.9.211 字民一律照「字」的大小畫；指著炙、析、初是說話（2026-12-12，重錄 SteJoy 介紹頁的字民圖時看到的；合進 `main` 是 v0.10.126）
- **大小**：`src/render.js` 畫生靈的大小表只給「字」0.8 格（v0.9.69 第一個字民），後來加的守（v0.9.195）、信（v0.9.204）、炙析初（v0.9.206）落到預設的 0.55，跟雀、鼠一樣小，跟住在同一間屋的字差一截。改成照字庫的 `zimin`：字民一律 0.8 格。
- **指著的提示**：`src/game.js` 的 `updateHUD()` 指著字、守、信各有一行（字民「…」 · 他做什麼 · E 說話），炙、析、初沒有，落到一般生靈那一行——寫著命，後面是「E 攻擊」或「徒手打不了」；字民打不得，E 是說話。照守、信那樣寫：`FOLK_ACT` 每一項加 `hint`／`enHint`／`jaHint`（他那個字的好處，跟題字與說話同一個說法），指著時「字民「炙」 · 村裡灶上烤的吃的，飽多一成。E 說話」。試玩照舊剪掉（`FOLK_ACT` 在 `BLANK_ALL`）。
- **測試**：冒煙測試 v0.9.206 那一段（村裡住著字、炙、析、初）加一項：再放進守、信，白天照人畫一幀，六個字民畫的大小都是一格的 0.8；指著炙、析、初，那一行寫「字民「…」」與「說話」、不寫「攻擊」「徒手」（沒修的 v0.9.210 這一項不過）。
- `GAME_VER` v0.9.211。
- 跑的結果：冒煙測試 2257／2257、零報錯（新加那一項改好以後的第一輪；改好以前那一輪 2256／2257，沒過的就是新加的這一項本身——量大小時量到剛寫成的析、初身上那一筆墨（`fx` 的 `write` 跟字民同一色），讀提示時被剛跳的「修補好了」訊息蓋著；改成量之前先收掉那一筆墨、讀之前清掉訊息）；試玩打包 38／38、對著原始碼 33／33；桌面版 33／33；第一章測試服第 83 版。

## v0.10.126 合第一章 v0.9.211：字民一律照「字」的大小畫；指著炙、析、初是說話
- 合 `ch1` 的 v0.9.211（上一節）。第二章沒有字民，紙背不受影響。
- 合併：`src/game.js` 的 `GAME_VER` 照 `main` 往上加；`docs/CHANGELOG.md` 兩邊各在最後加一節。
- `GAME_VER` v0.10.126。
- **測試**：冒煙測試 2465／2465、零報錯（第一輪）；`smoke-noch2` 10／10；試玩打包 38／38、對著原始碼 33／33；桌面版 35／35；測試服第 283 版、試玩預覽第 151 版。

## v0.9.212 四季的樹：淡彩照節氣換色，字的墨只微微偏（2026-12-14 使用者：「秋季要不要把樹設計成黃色，冬季無色，春季淺綠，夏季深綠」→ 看了對照圖「跟著你的建議走」，`docs/DAILY.md`〈二百八十五〉；合進 `main` 是 v0.10.127）
- **顏色放在哪一層**：樹在畫面上有兩層色——字本身的墨（`DB` 的 `ink`，木 `#263428`）與字底下的地形淡彩（v0.9.190 畫風，`src/look.js` 的 `WASH`）。照字面把字換成淺綠、黃、灰，米色紙上的對比只剩 1.6–1.8 比 1（讀字一般要 4.5 比 1）、黃字還跟熟了的田與五穀撞色；所以季節放在淡彩：春嫩綠、夏照舊、秋赭黃夾幾株赭紅、冬不上色（紙的本色，就是「無色」），字的墨只跟著微微偏（春稍亮、秋赭褐、冬灰黑），最淡的秋天對比還有 5.8 比 1 以上。關了淡彩（`xieyi.sdwash`）的人也看得出墨色在變。
- **時候**：照七十二候、一天一天漸變（`src/look.js` 的 `LEAF_KEYS`，第幾節帶小數，由 `CAL.sunLon()` 換算；`XIEYI_STYLE.leafMix(day)` 給春夏秋冬各幾成）——立春起抽出嫩綠（七成；新局與試玩都從立春開始，四成時試過太淡，第一眼像一片光禿）、雨水三候「草木萌動」轉成春綠、穀雨到立夏轉成夏綠、白露起轉色、霜降二候「草木黃落」最黃、立冬起光禿、大寒二候起又冒芽接回立春。一天最多變一成。
- **哪些換**：`LEAF` 表上的落葉樹——木、柘、果、林、森（果樹只換淡彩，字照舊是紅果子）；常綠的不在表上、四季照舊：竹、茶、大漠的棗與棠。表的每一列寫淡彩〔春, 秋, 秋裡偏紅的那幾株〕、偏紅的幾成（`red`，每株固定，`U.rand2`）、墨〔春, 秋, 冬〕、小地圖〔春, 秋, 冬〕；夏天照原本的 `WASH`、字庫的墨與 `MINI`。新加落葉的樹就加一列，不加就是常綠。
- **接到哪裡**：`XIEYI_STYLE.drawWash()` 照 `leafToday(day)` 換那幾種樹的淡彩；`src/render.js` 地上的字照 `XIEYI_STYLE.leafInk()` 換墨（燒著、窗門撞壞的紅照舊優先）；小地圖 `drawMini()` 與大地圖 `drawBigMap()`（色塊照 `leafMini()`、放大寫字照 `leafInk()`；快取的鍵帶上第幾日）也跟著換，每天樹林都比田與熟了的穀深。一天算一次（`leafToday()` 快取）；墨與小地圖照八分之一一級換（`LEAF_STEP`）——字形按顏色快取（`glyph()` 的 `atlas` 不清），一年下來每種樹最多四十種墨，不會越積越多。紙背不畫季節（`R.back`；幽都沒有自己的季節，合進 `main` 才用得到）。
- **順手**：`MINI` 原本沒列柘與茶，小地圖上畫成灰（`#999`），補上（柘照木、茶 `#6f9a5f`）；`Renderer.MINI` 給測試讀。
- **測試**：冒煙測試加「四季的樹」一段四項：照節氣的四個時點（立春已有七成嫩綠、小暑照舊、霜降二候最黃、小寒光禿）與兩年裡每天加起來是一、一天不跳過一成三；一年每天每種落葉樹的字在自己的淡彩上不比夏天難讀、不低於 4.5 比 1（柘原本的墨在夏天就是 4.39，照原本的算）、每種樹一年不超過四十五種墨；常綠與果樹的紅字不換、小地圖每天樹林比田與穀深、小暑那天就是原本的色；畫出來同一格比——同一片林子霜降比小暑暖、小寒比小暑少綠，竹子格子正中夏冬一樣。
- `GAME_VER` v0.9.212。
- 跑的結果：冒煙測試 2261／2261、零報錯（第一輪；新加「四季的樹」四項）；試玩打包 38／38、對著原始碼 33／33；第一章測試服第 84 版。

## v0.10.127 合第一章 v0.9.212：四季的樹（2026-12-14 使用者「跟著你的建議走」，`docs/DAILY.md`〈二百八十五〉）
- 合 `ch1` 的 v0.9.212（上一節）。
- **紙背不畫季節**（幽都沒有自己的季節）：淡彩本來就只畫在地上那一面（`render.js` 呼叫 `drawWash()` 前看 `back`）；`XIEYI_STYLE.leafInk()`／`leafMini()`／`drawWash()` 另外看 `g.under()`，在紙背一律不換。小地圖合併時保留紙背的黑紙畫法，地上那一面才照季節換色。
- **測試**：「四季的樹」一段多一項（v0.10.127）：在紙背（`g.under()` 為真，或畫紙背的那一張）時墨與小地圖都是 null，回到地上照常換。
- 合併：`src/game.js` 的 `GAME_VER` 照 `main` 往上加；`src/render.js` 的小地圖兩邊各改一處，合成一處；`docs/CHANGELOG.md` 兩邊各在最後加一節。
- `GAME_VER` v0.10.127。
- **測試**（跑的結果）：冒煙測試 2470／2470、零報錯（第一輪）；`smoke-noch2` 10／10；試玩打包 38／38、對著原始碼 33／33；測試服第 284 版、試玩預覽第 152 版。

## v0.10.128 第二章的預告：起始頁翹起的紙角、地縫的圖（2026-12-14 使用者看了樣稿「要做」，`docs/DAILY.md`〈二百八十六〉）
- **甲：起始頁的紙角**（`src/peek.js` 的 `XIEYI_PEEK.mount()`，`boot()` 畫完存檔格就掛）：右下角照真的折角畫——沿一條直的折痕（底邊 150、右邊 120，不是死板的四十五度）把角對折過來；翻過來那一片是這張紙的反面＝紙背（紙背剛下去那一處的圖：地縫透下來的光、帶燈的人），原來那個角空出來，露出後面那張米色的紙，折痕那邊有影；翻過來那片的兩條毛邊下一道貼得很近的影、折痕描亮、毛邊描一道紙的厚度。256 見方、乘起始頁的 `--sdz`，平常縮成八成二，滑過去或鍵盤停在上面放到一倍、上面浮出小籤「第二章 · 紙背／在 Steam 取得 ▸」（字級照起始頁選的）；點了開 DLC 的商店頁。只有紙背與後面那張紙點得到（`.pk-hit`），角上透明的地方不算。第一版（樣稿）把紙背畫在後面那張紙上、折痕是彎的、翻過來那片捲短了，使用者：「紙背部分應該在紙的背面而不是後面那張紙上，摺角應該貼近現實一點」，照改。
- **丙：地縫**（`XIEYI_PEEK.box()`，`game.js` 的地縫那一行先問它）：原本那一行「第二章是另外的 DLC，這裡還沒有裝」換成貼著地縫的讀物框（`readBox()`、`tagAsk()`），同一句底下一張紙背的圖（16:9 裁中間、最寬 280 點：360 點時 720 高的畫面上要分兩頁，縮到 280 一頁放得下）與「在 Steam 取得第二章 ▸」；E／Esc 照舊合上。框裝不下會分頁重畫，鈕的點擊由頁面統一接（捕獲階段找 `.peek-go`）。
- **什麼時候出現**（`XIEYI_PEEK.on()`，開遊戲時問一次殼、之後照記的）：殼要有新的 `id()`、`store()`（舊殼沒有就不出），`id('ch2')` 大於零（DLC 的 App ID 填了＝商店頁開了），`owned('ch2')` 明說 false。Steam 沒開（null）、買了（true，下載中也一樣）、試玩（`SERVER.demo`）、網頁版（沒有殼）都不出。現在 `CH2_DLC_APPID` 還是 0，所以哪裡都還看不到；拿到 App ID 填進去那天自己亮（`docs/STEAM-RELEASE.md` 的 E2、E5）。
- **殼**（`desktop/main.js`、`preload.js`）：`XIEYI_DLC.id(n)` → `dlc:id`（回 `ch2DlcId()`，還沒填是 0）；`XIEYI_DLC.store(n)` → `steam:store`：Steam 接上時開 Steam 的覆蓋層（steamworks.js 的 `overlay.activateToStore(id, 0)`，`electronEnableSteamOverlay()` 本來就開了），沒接上時 `shell.openExternal('steam://store/' + id)` 叫 Steam 用戶端開；回 `overlay`／`client`／`no-id`／`fail`。
- **圖**：`src/peek.js` 的 `IMG`（600×600 JPEG，約 49 KB），截的是紙背剛下去那一處：截的時候把守地縫的兩隻黃獸裁在外面、清掉「光」那一筆行字、把面前那一格的紅框移出畫面；不露土正、土伯、翻紙與結局，字不寫人名。
- **試玩**：預告的中英日句子都含「第二章」「紙背」這類字，打包時照 `cut.mjs` 整句剪掉；程式裡原本叫 `rift` 的名字會被英文黑名單掃到，改叫 `box`、`.peek-fig`。
- **測試**：`smoke-noch2` 多七項（v0.10.128）：網頁版沒有紙角；還沒有 App ID 時 Steam 說沒買也不出、地縫照舊一行；有 App ID、Steam 說沒買時，1920×1080、1280×720、1280×800（Steam Deck）三種畫面起始頁右下角都有紙角、不壓起始頁任何一顆鈕，滑過去浮出「第二章 · 紙背／在 Steam 取得」（13 點以上），點了開商店頁（`store('ch2')`）；地縫換成貼著那一格的讀物框，有紙背的圖與「在 Steam 取得第二章」鈕（13 點以上），點了開商店頁；買了的不出。
- `GAME_VER` v0.10.128。
- **測試**（跑的結果）：冒煙測試 2470／2470、零報錯（第一輪）；`smoke-noch2` 17／17（新加七項）；試玩打包 38／38、對著原始碼 33／33；測試服第 285 版、試玩預覽第 153 版（網頁版沒有殼，看不到預告，照規矩只是跟著版號發佈）。

## v0.10.129 起始頁的紙角改成薄羊皮紙的捲角（2026-12-14 使用者：「改成類似薄羊皮紙翹邊的樣式，參考網路上真實的羊皮紙翹邊」，`docs/DAILY.md`〈二百八十六〉）
- `src/peek.js` 的 `corner()` 重寫：壓平的折角（直的折痕、鏡射的三角）改成捲起來的角——起翹線幾乎直、往角那邊微鼓（`CBULGE`）；捲起那片比壓平的短（尖在鏡射點的 `CTIP`＝八成），兩條邊往外弓（`CBOW`）、尖是圓的（`CROUND`）；照圓柱面上光（`pk-roll`：起翹處暗、捲的脊一道高光、往尖淡下去）；羊皮紙的暖色與斑駁紋理（`pk-skin`，`feTurbulence`）、薄處透光（`pk-glow`）、邊緣兩層起伏（`pk-rough`：低頻的翹、細的毛邊）；影子軟、往右下偏（`pk-soft`、`pk-near`），起翹線那邊後面那張紙的影最濃（`pk-hole`）。紙背照舊畫在捲起那片、底下露出後面那張米色的紙；大小、位置、小籤、點了開商店頁都沒變。`XIEYI_PEEK.corner()` 對外露出來（測試與截圖用）。
- 照舊只在 Steam 版、DLC 的 App ID 填了、Steam 說沒買時出現；現在哪裡都還看不到。
- `GAME_VER` v0.10.129。
- **測試**（跑的結果）：冒煙測試 2470／2470、零報錯（第一輪）；`smoke-noch2` 17／17（紙角那幾項照舊：三種畫面不壓鈕、小籤 13 點以上、點了開商店頁）；試玩打包 38／38、對著原始碼 33／33；測試服第 286 版、試玩預覽第 154 版（網頁版沒有殼，看不到捲角）。捲角先用 rsvg-convert 不開瀏覽器試畫，搬進遊戲以後在 Chromium 裡畫出來的跟試畫的一樣。

## v0.10.130 手柄停在起始頁的紙角時跟滑過去一樣浮出小籤（2026-12-14 上線後使用者「請繼續」，補 `docs/DAILY.md`〈二百八十六〉五留下的手柄缺口）
- 先實測（假手柄、假的 Steam 殼：App ID 4242、Steam 說沒買）：起始頁照十字鍵往右一路接下去會停到紙角（`pad.js` 照畫面找下一顆，一列到底照頁面順序接；紙角 `#ch2-peek` 是起始頁最後一顆鈕），地縫的讀物框一開，手柄就停在「在 Steam 取得第二章」（`.peek-go`），兩處按 A 都開商店頁。〈二百八十六〉原本記「要用滑鼠或觸控點」是沒實測就寫的，改正。
- 真正的缺口在起始頁：手柄停著是 `.padfocus`，不算 `:hover`／`:focus-visible`，紙角照舊縮在八成二、小籤不浮出來，紅框框著 256 見方那塊（多半透明、還半出畫面），看不出按下去是什麼。`style.css`：`#ch2-peek.padfocus` 跟滑過去一樣放到一倍、浮出小籤；那塊不框（蓋掉 `.padfocus` 的紅框與光暈），改框在小籤 `.pk-lab` 上（同一種三點紅框與淡紅光暈）。
- 照舊只在 Steam 版、DLC 的 App ID 填了、Steam 說沒買時出現；現在哪裡都還看不到。
- `GAME_VER` v0.10.130。
- **測試**：`smoke-noch2` 多兩項（v0.10.130，在 Steam Deck 的 1280×800 量）：起始頁假手柄叫醒以後十字鍵往右、等到停在紙角（上限四十下；這一套按了十三下）——放到一倍、小籤浮出（13 點以上、在畫面裡）、紅框在小籤上不在鈕上、一路按過來都沒開、按 A 開商店頁；地縫的讀物框一開手柄就停在鈕上，叫醒那一下不開、按 A 開商店頁。
- **測試**（跑的結果）：冒煙測試 2470／2470、零報錯（第一輪）；`smoke-noch2` 19／19（新加兩項）；試玩打包 38／38、對著原始碼 33／33；測試服第 287 版、試玩預覽第 155 版（網頁版沒有殼，看不到預告）。

## v0.9.213 網址的 over=1 只在本機算數（2026-12-15 使用者：「請檢查一下網頁是有沒有問題，確保代碼盡量沒有潛在漏洞」；合進 `main` 是 v0.10.131，`docs/DAILY.md`〈二百八十七〉在 `main`）
- 網站檢查時在 stejoy.com 的網頁版試玩實測：打開 `?autostart=1&over=1`，原本那一局（「繼續遊戲」與第一格）被換成新的一局——`over=1` 是 v0.9.131 給冒煙測試蓋掉存檔用的，公開的網址上照樣算數，別人丟一個連結就能清掉玩家的存檔。
- `Game.overOk(loc)`：只有本機的網址（`127.0.0.1`、`localhost`、`::1`、`file:`——冒煙測試、錄影、桌面殼）`over=1` 才算數；`boot()` 的 `AUTO_OVER` 多這一條。公開的網址帶了 `over=1`，照 `autostart` 的規矩只開在空格、「繼續遊戲」空著時才開，不蓋存檔。
- SteJoy 那邊另在試玩頁外面加了網址守門（遊戲讀網址以前就把 `autostart`、`over`、`slot` 拿掉，SteJoy 庫 PR #87），這一版是遊戲自己也擋住，Artifact 與以後別的網址一樣有效。
- `GAME_VER` v0.9.213。
- **測試**：冒煙測試多一項（v0.9.213）：`Game.overOk` 的真值表——`127.0.0.1`、`localhost`、`[::1]`、`file:` 與跑測試的這一頁算數，`stejoy.com`、`claude.ai`、`127.0.0.1.example.com`、區網位址、沒給都不算；其餘用 `over=1` 的測試照舊在 `127.0.0.1` 跑。
- **測試**（跑的結果）：冒煙測試 2262／2262、零報錯（第一輪）；試玩打包 38／38、對著原始碼 33／33；第一章測試服第 85 版。

## v0.10.131 合第一章 v0.9.213：網址的 over=1 只在本機算數（2026-12-15 使用者：「請檢查一下網頁是有沒有問題，確保代碼盡量沒有潛在漏洞」，`docs/DAILY.md`〈二百八十七〉）
- 合 `ch1` 的 v0.9.213（上一節）：`Game.overOk(loc)`，網址的 `over=1` 只在 `127.0.0.1`、`localhost`、`::1`、`file:` 算數；公開的網址帶了照 `autostart` 的規矩只開在空格。
- `docs/DAILY.md`〈二百八十七〉記這一回網站與遊戲的安全檢查：查了什麼、找到什麼、怎麼修、還沒查完的。
- 合併：`src/game.js` 的 `GAME_VER` 照 `main` 往上加，`Game.overOk` 接在 `ch2Mode()` 後面；`CLAUDE.md` 測試那條照 `main` 的寫法，`over=1` 那句插進去；`docs/CHANGELOG.md` 兩邊加的段落都留，v0.9.213 那一節接在 v0.10.130 後面。
- `GAME_VER` v0.10.131。
- **測試**（跑的結果）：冒煙測試 2471／2471、零報錯（第一輪，v0.9.213 那一項在內）；`smoke-noch2` 19／19；試玩打包 38／38、對著原始碼 33／33；測試服第 288 版、試玩預覽第 156 版。`ch1` 那一邊（v0.9.213）合進測試庫 `ch1` 後 Actions 的 Windows 實測：沒打包的殼 33／33、打包好的 `InkWild.exe` 35／35。

## v0.9.214 簡體的「鼇」轉成「鳌」（2026-12-15 使用者：「鼇也一起修」；合進 `main` 是 v0.10.132，`docs/DAILY.md`〈二百八十八〉在 `main`）
- 寫背景故事「紙上乾坤」的簡體版時看到的：OpenCC（遊戲用的轉法）有「鰲 → 鳌」、沒有「鼇」，〈覽冥訓〉「斷鼇足以立四極」（還願的結語、成就「立四極」）與取名的地名「鼇背」在簡體時照舊是繁體的「鼇」；《通用規範漢字表》裡鼇是鳌的異體，簡體該寫「鳌」。
- `scripts/gen-hans.py` 加 `EXTRA`（OpenCC 沒收、照規範該轉的字，`{'鼇': '鳌'}`），字表、詞表與產表時的逐行比對都照它補（`fix()`）；重產 `src/hans.js`，跟上一份比只多了「鼇鳌」這一對（字 2963 → 2964，詞 279 不變；另外跟 OpenCC 不一樣的照舊是原本那 5 行擴展區的字）。
- `docs/ACHIEVEMENTS.md`：成就「立四極」的簡體說明改「断鳌足以立四极」（Steamworks 建成就時照這一欄貼）。
- `GAME_VER` v0.9.214。
- **測試**：冒煙測試多一項（v0.9.214）：`I18N.toHans('斷鼇足以立四極')` 是「断鳌足以立四极」、「鼇背」是「鳌背」。
- **測試**（跑的結果）：冒煙測試 2263／2263、零報錯（第一輪）；試玩打包 38／38、對著原始碼 33／33；第一章測試服第 86 版。

## v0.10.132 合第一章 v0.9.214：簡體的「鼇」轉成「鳌」；商店文案的英文改寫 Buzhou Mountain（2026-12-15 使用者：「把商店文案改成 Buzhou Mountain，鼇也一起修」「網站的 Mount Buzhou 也一起改」，`docs/DAILY.md`〈二百八十八〉）
- 合 `ch1` 的 v0.9.214（上一節）：`scripts/gen-hans.py` 的 `EXTRA`（鼇 → 鳌）、重產的 `src/hans.js`（在 `main` 重產一次，跟合進來的逐字相同）、`docs/ACHIEVEMENTS.md`「立四極」的簡體說明、冒煙測試那一項。第二章的字裡沒有「鼇」。
- 商店文案 `assets/steam/copy/english.md` 三處 Mount Buzhou 改成遊戲 v0.9.85 起的 Buzhou Mountain（`scripts/en-lint.mjs` 本來就擋 Mount Buzhou，商店文案不在它掃的範圍裡）；背景故事的簡體版 `story-schinese.md` 照 `EXTRA` 重轉（「断鳌足以立四极」）；`story-english.md` 的說明、`docs/DAILY.md`〈二百八十八〉六跟著改。SteJoy 網站的英文介紹頁另外改（SteJoy 庫 PR #91）。
- 合併：`src/game.js` 的 `GAME_VER` 照 `main` 往上加；`docs/CHANGELOG.md` 兩邊各加的一節都留著。
- `GAME_VER` v0.10.132。
- **測試**（跑的結果）：冒煙測試 2472／2472、零報錯（第一輪，v0.9.214 那一項在內）；沒有第二章的那一半 19／19；試玩打包 38／38、對著原始碼 33／33；測試服第 289 版、試玩預覽第 157 版。

## v0.10.133 第二章：借墨（使用者：「借墨，寫成完整提案給我看」→「好的」，照建議的「甲甲」，`docs/DAILY.md`〈二百九十一〉）
- 新檔 `ch2/ink.js`（`CH2_INK`，常數 `INK`＝{max 3 筆、r 6 格、hold 1.5 息、sta 力 5、flip 0.05、lend「麻棉花果竹木林森」}）：在紙背低頭看紙（T）時，六格內地上的草木描一圈淡金（樹淡、其餘亮），按住 E 借上來，`DB[字].yield` 進囊，地上那一格 `set('白')`；滑鼠、手指點那一格就借（`click()`）。村地（`cunAt(x, y, g.front)`，`cunAt()` 多一個參數指明看哪一張紙）、海、石頭、田、屋子不借；沒有光、紙正在翻、囊滿、力不夠、欠滿三筆不借（`block()`）。
- 欠單 `p.ch2.loan`＝[{x, y, ch, day}]（地上的座標），跟著存檔；舊存檔沒有就是不欠，`CH2_GEN` 不動。`World.lent`（`sync()`）讓白紙寫回（`tick()` 的演替）跳過借走的格子。
- 還：低頭對著虛線圈交回一樣多（`giveBack()`），或在地上那一格種回去（`tick()` 一息看一次；林、森種一棵木就算）。地上那一格描一圈虛線（`drawOwed()`），面向它時寫明借走了什麼（`blankMsg()`）；見聞錄「幽都」多一段「借墨」（`journal()`）。
- 欠著：`flipTick()` 乘 `flipK()`（每筆快半成）；守紙開場那張題字補一句「紙薄了幾處」（`flipLine()`）；噎鳴數著（`yemingLine()`）。
- 教：頭一回繫維麻不夠時（`tieKnot()` → `teach()`，`st.inkTip`），地縫邊的黃獸隔著紙說；「下一步」的「帶夠麻」補一句可以借。
- 生存之道「紙背」多一條「借墨」（中英日），歸到「紙背的生計」，相近詞補上；「低頭看紙與指路」那條改寫抬頭的辦法。
- 低頭時的按鍵（`lookKey()`、`lookClick()`、`lookMsg()`）：有得借時方向鍵換一處、人不動；底下那一行寫選著的是什麼。
- 順手修：低頭看紙時 Esc 照說明抬頭（原本跳出暫停）；手柄 B 抬頭（原本開指令盤）；墨痕補上麻與棉（`STAIN`）。
- 只到第一段的那一份（`mode 'first'`）不能借；沒有第二章的本體照舊。
- `GAME_VER` v0.10.133。
- **測試**：冒煙測試多九項（v0.10.133）：哪些借得到、真的按鍵借、Esc 抬頭、三筆與各種不能借、存檔與白紙不寫回、還的兩種辦法、翻紙快半成與記帳、教一回、觸控點一格。
- **測試**（跑的結果）：冒煙測試 2481／2481、零報錯（第一輪）；沒有第二章的那一半 19／19。

## v0.9.215 種下去的草木要長過一輪（使用者：「放一束採兩束的漏洞也一起修」；合進 `main` 是 v0.10.134，`docs/DAILY.md`〈二百九十一〉在 `main`）
- 舊漏洞：麻、棉、竹、果放下一個當場就是長好的一格，採回來是兩個，放了採、採了放，一束能變無限束（12-24 做借墨時用鍵盤實測到，地上地下都一樣）。
- `World.young`（"x,y" → {at 長好的時刻, was 底下原本的字}）、`setYoung(x, y, was, sec)`、`youngLeft(x, y)`：放下去要長過一輪才採得到整份，跟採過以後長回來一樣久（`DB[字].regrow`：麻棉 150 息、竹 180、果 210）。哪些要長照資料認：`kind: 'plant'`、`place`、採回自己多於一個；花、木、草本來就放一採一，不動。
- 沒長好就採：只拿回種下的那一個，地還原成種之前的字（果原本採完會留一棵木），不留根、不長膽氣（跟「拆回自己放的不算」一樣）。長好以後採，照舊兩份、照舊留根。
- 放下時說「種下『麻』，約 150 息長好；先採只拿回這一個」，面向它時寫還要幾息。野生的都照舊。
- 存檔多一欄 `young`（空的不寫）；舊存檔沒有這一欄，地上的都當長好的。
- 生存之道「放」那一條補一句（中英日，試玩那一份同步、換雜湊）。
- `GAME_VER` v0.9.215。
- **測試**：冒煙測試多三項：四種草木放採五輪不變多、長滿一輪給兩份而且留根（野生的與花照舊）、還要多久記進存檔與舊存檔。第一輪全套擋下一個錯：新方法原本叫 `plant()`，跟種五穀的 `World.plant(x, y, kind)` 撞名、把它蓋掉，田就種不成；改名 `setYoung()`，掃過 `World`、`Game`、`Renderer`、`Ents`，這次加的沒有別的撞名。
- **測試**（跑的結果）：全套 2266／2266、零報錯；試玩 38／38、`--raw` 33／33。

## v0.10.134 合第一章 v0.9.215：種下去的草木要長過一輪（使用者：「放一束採兩束的漏洞也一起修」，`docs/DAILY.md`〈二百九十一〉）
- 合 `ch1` 的 v0.9.215（上一節）：`World.young`、`setYoung()`、`youngLeft()`，麻棉竹果種下去長過一輪才採得到兩份；紙背那張紙是同一個 `World`，一樣算。
- 借墨（`ch2/ink.js`）：地上剛種下、還沒長好的借不走（照現在這一面的時刻算，人在紙背時地上那張的鐘不走）。
- 合併：`GAME_VER` 照 `main` 往上加；`docs/CHANGELOG.md`、`scripts/smoke.mjs` 兩邊加的都留。
- `GAME_VER` v0.10.134。
- **測試**（跑的結果）：全套 2484／2484、零報錯；沒有第二章的那一半 19／19；試玩 38／38、`--raw` 33／33。

## v0.9.216 自己放的採回來不長膽氣（使用者 12-24：「OK」，答「要不要把花、木、草刷膽氣的洞也擋掉」；合進 `main` 是 v0.10.135，`docs/DAILY.md`〈二百九十一〉在 `main`）
- 舊漏洞，跟 v0.9.215 同一類：天然的東西自己放下再採回來，每輪都長膽氣（一輪 1，人間難度乘完 1.25）。動手前把放得下、採得回的全量了一遍，比提的時候說的多：**土、沙、草、花、木、石**都是；草、花、木馬上採回來那一格還會留根（一朵花走四格就種出四朵）；石頭用鎬採另有石子、燧石（放採一百輪多出石子 28、燧石 3）；村裡有析時自己剛種的樹也多劈一塊木；**放生的魚**再捉也長膽氣，連力都不花。
- `World.young` 改記所有自己放的天然的東西（`pressPlace()` 的 `own`：`kind` 不是 `object`、採回來有自己）。有 `regrow` 的草木長過一輪（草花 30 息、麻棉 150、木竹 180、果 210）就當野生的；土沙石沒有長回來這回事，一直算自己放的（`at` 是 `Infinity`，存檔記 0）。疊著放的一層一層記（`prev`），拿起上面的，底下那格照舊算自己放的。`packYoung()`／`unpackYoung()` 管存檔，v0.9.215 的格式照讀。
- 自己放的採回來（`finishGather()`）：只拿回那一個，地還原成放之前的字，不留根、不長膽氣，不附帶石子、燧石、析多劈的木，也不驚出蜘蛛。
- 放生的魚帶 `own`：徒手捉、撒網撈都不長膽氣（一網裡野生的照算）。
- 野生的都照舊；舊存檔裡地上的都當野生的。
- 生存之道「放」那一條改寫（中英日，試玩那一份同步、換雜湊）。
- `GAME_VER` v0.9.216。
- **測試**：冒煙測試多四項（附帶的骰子都設成必中再量）。
- **測試**（跑的結果）：全套 2270／2270、零報錯；試玩 38／38、`--raw` 33／33。

## v0.10.135 合第一章 v0.9.216：自己放的採回來不長膽氣（使用者 12-24：「OK」，`docs/DAILY.md`〈二百九十一〉）
- 合 `ch1` 的 v0.9.216（上一節）：土沙石草花木與放生的魚，自己放的拿回來不長膽氣、不留根、不附帶別的；紙背那張紙是同一個 `World`，一樣算。
- 借墨（`ch2/ink.js`）沒改程式：花、竹、木現在種下去也記進 `young`，所以剛種回去還債的那一格要長過一輪才又借得走。
- 全量一遍放得下又採得回的 26 種（含第二章），沒有一種再長膽氣。
- `GAME_VER` v0.10.135。
- **測試**（跑的結果）：全套 2488／2488、零報錯；沒有第二章的那一半 19／19；試玩 38／38、`--raw` 33／33。

## v0.9.217 蜃的出處改成《漢書·天文志》（使用者 12-24：「要對一下」；合進 `main` 是 v0.10.136，`docs/DAILY.md`〈二百九十一〉在 `main`）
- 魔物誌蜃那條寫「《史記·天官書》：『海旁蜃氣象樓臺。』」。對過《史記》四庫全書本、《史記正義》四庫全書本、三家註本、維基文庫點校本，四處都印「蜄」；三家的注都沒有說這個字。《漢書·天文志》同一句印「蜃」，跟遊戲寫的一字不差。
- 所以引文不動，出處改成《漢書·天文志》（中英日：`src/game.js` 的 `CODEX`、`src/ja-data.js`；`docs/BOSSES.md` 同步）。沒有改成「蜄」：遊戲用的三套字型（霞鶩文楷、思源宋體繁簡）都沒有這個字，會退回系統字型。
- 沒對到的：四個《史記》本子都是維基文庫的電子文字，不是影印的書影；《漢書》只對了一個點校本。五星的名字照《史記·天官書》，不受影響。
- 冒煙測試補穩（兩套一起跑、一秒掉到四、五幀時會誤報，都不是遊戲的錯）：遊戲一幀最多走 0.05 息，所以「等到成立」的上限放大六倍，採燧石、還魂、毒、雨裡的燈、地維後的提示不再等固定的秒數；量「面前」那一行時關掉和風（真隨機）。
- 測試（跑的結果）：冒煙測試 2270／2270、零報錯（第一輪，與 v0.10.136 並排跑）；試玩打包 38／38、對著原始碼 33／33；魔物誌蜃那張在繁、簡、英、日四種設定下看過。
- `GAME_VER` v0.9.217。

## v0.10.136 合第一章 v0.9.217：蜃的出處改成《漢書·天文志》（使用者 12-24：「要對一下」，`docs/DAILY.md`〈二百九十一〉末）
- 合 `ch1` 的 v0.9.217（上一節）；第二章沒有別處引這一句。
- 冒煙測試另外補穩兩處：借墨那一段自己切到第二章全開（正式服預設只放頭一段，v0.10.135 上線時抓到），另驗只有頭一段時借不到；結局大字「正在寫」只有 0.25 息的空檔，改成把時鐘釘在那一息再看（放慢六倍：原本十次抓到一次，改後五次全中）。
- 測試（跑的結果）：冒煙測試 2488／2488、零報錯（第一輪）；不帶第二章那一半 `smoke-noch2.mjs` 19／19；試玩打包 38／38、對著原始碼 33／33。
- `GAME_VER` v0.10.136。

## v0.9.218 接不下去的自動存檔，蓋掉以前也先問（使用者 12-25：「原連結換成試玩版」；合進 `main` 是 v0.10.137，`docs/DAILY.md`〈二百九十二〉在 `main`）
- 換連結以前先拿 v0.9.214 的存檔試：八格一字不動，但「繼續遊戲」那一份完整版的自動存檔，按一次「落筆」就被試玩的新局蓋掉。開局那一刻會先寫一格，之後都只自動存；沒手動存過格子的人，後來玩的全沒了。Steam 的試玩與完整版共用存檔資料夾，一樣會。
- 原因：`liveUnsaved()` 只算「讀得進、能接著玩」的。新的 `liveAtRisk()` 把在這裡接不下去的也算進去：試玩讀到完整版的、過了試玩範圍的、比這裡新的、讀不出來的，只要沒存進任何一格，落筆、讀別格都要按兩次；`liveSavedIn()` 也對得出讀不進的那一局（用 `keep`）。`liveWarnBad()` 說清楚是哪一種、第幾日、要留著先按「匯出原文」。
- 「存檔」旁邊：只有讀不進的格時，原本寫「八格都空著」，改寫「有 N 格，這裡讀不了」。卡片上「完整版的存檔」不再寫紙的大小（寫的還是 2400×2400，現在是 3600×3600）。
- 中英日三份都改。
- `GAME_VER` v0.9.218。
- **測試**：冒煙測試多一項（比這裡新的、讀不出來的兩種），試玩多一項（完整版的自動存檔；格子裡有同一局的不必問）；拿新的試玩檢查跑 v0.9.217，確實不過；「昏倒時世界跟倒數走得一樣快」原本固定等一秒，改成等到走過兩息。另走一遍：v0.9.214 存檔 → 試玩裡匯出原文 → 匯進完整版，是同一局、同樣的膽氣。
- 測試（跑的結果）：冒煙測試 2271／2271、零報錯（前一輪 2270／2271，不過的是新加那一項把鈕上的字寫死了，遊戲沒錯；改了檢查重跑全過）；試玩打包 39／39、對著原始碼 34／34。

## v0.10.137 合第一章 v0.9.218：接不下去的自動存檔，蓋掉以前也先問（使用者 12-25：「原連結換成試玩版」，`docs/DAILY.md`〈二百九十二〉）
- 合 `ch1` 的 v0.9.218（上一節）；第二章沒有別的地方會蓋掉「繼續遊戲」。
- `GAME_VER` v0.10.137。
- 測試（跑的結果）：冒煙測試 2489／2489、零報錯（前一輪 2487／2489：新加那一項把鈕上的字寫死了；「昏倒時世界跟倒數走得一樣快」固定等一秒，機器忙時倒數剛好停在 59 就誤報。兩項都是檢查的錯，改了重跑全過）；不帶第二章那一半 19／19；試玩打包 39／39、對著原始碼 34／34。

## v0.10.138 「願」：第二章的結局接回第一章（使用者 12-25：「好，存起來，做成測試服給我玩」，`docs/DAILY.md`〈二百九十三〉、劇本 `docs/STORY-VOW.md`）
- 新檔 `ch2/vow.js`（`window.CH2_VOW`；`index.html` 接在 `ch2/hundun.js` 後面，打包自動帶進第二章那一份）。紀錄在 `p.ch2.vow`：`boast`／`mud`／`read`／`count`／`hair`／`burnt`／`ash`／`stele`／`cold` 是第幾日，`kind` 是 `early`（打共工以前許的）、`late`（斃了才補許）、`none`（沒許過）；燒掉的戰利品在 `p.trophies[id].burnt`。舊存檔不用搬。
- 八場戲：一 朱髮的說明多「只剩三筆」（`game.js`、`ja-data.js`）；二 `yemingLines()` 噎鳴說一次大話；三 `mudAt()`／`mudTick()`／`mudTalk()` 后土蹲在地縫邊的黑水旁（`MUD_R` 30 格內才擺）；四 `drawLine()` 囟頂那一行反字、`hundunTalk()`／`lineTalk()`；五 `countTalk()`／`hairTalk()`；六 `pavilion()`／`burn()`／`vowAgain()`；七 `ashTalk()`；八 `stele()`。斷的那一條：`duanLines()`、惜字亭燒不掉。
- `ch2/hundun.js`：第七竅開了先亮 `READ_HOLD`（2.4 息）再由 `tick()` 端出后土那段話；`finishTalk()` 交給 `CH2_VOW.hundunTalk()`。這時存檔讀回來也接得上。七竅都開以後守紙那一條、后土的命條、「下一步」都收起來（`flipBar()`、`bossBar()` 看 `CH2_HUNDUN.pending()`）。
- `ch2/back.js`：`endTalk()` 先問 `CH2_VOW.endTalk()`；`nextSteps()` 多 `ch2-vow` 一條；見聞錄「后土與噎鳴」多幾行；給本體的接口 `vowAt()`、`vowNote()`、`vowAgain()`、`vowBoth()`、`vowStele()`。
- `src/game.js`：`wishAt(plain)` 先問第二章、`wishWords()`（許的是哪一句）、`redeem(late, both)`、`readPillarStele()` 碑底下多一行；燒過的戰利品不再給玄武看，見聞錄註明「（焚於惜字亭）」。
- 生存之道「結局」那一條補一句（中英日）。沒有新的數值、東西、成就；最後一戰、結局的條件、畫面、音樂都沒動。
- 修：西南背陽的反字牆，「銘」字原本畫在畫面左上角、也沒有左右反（`ch2/corners.js`）。
- `scripts/test-saves/make-winter.cjs` 多三種（`ne`、`tou`、`duan`），`check-winter.cjs` 多 `import`。
- `GAME_VER` v0.10.138。
- **測試**：冒煙測試多四項（伏筆、那一行字的三種說法與三種語言、透以後的整條路、舊存檔／沒許過願／斷）；原有幾處照新的節奏改（光先亮、后土與噎鳴的話多幾段）；補穩三項會被慢機器誤判的（籬拆了以後鹿來不來：試驗田跟著人站的地方走，落在湖裡時水也算圍，先把近處的水與樹鋪成草、看完放回去；結局畫面演完全程：時鐘釘住再看；封豨斃了以後命條停五秒：從斃的那一刻算）。整套可以拆成兩半跑：`SMOKE_PART=1`、`SMOKE_PART=2`，兩份都要全過——機器很慢時（畫面每秒四、五張）不要同時跑，前半的手柄那一段會讀不到短按。上線時再補穩兩項：地圖的指路面板等網頁字型下載齊了再量（沒到齊時字高差一兩點）；「說話框一開紙籤就讓開」那一項先關掉寫字的提示（開局站在樹旁幾息會寫成「休」，那張紙籤剛好把原本那張往上推）。後半還能再拆四份同時跑：`2a` 起始頁、`2b` 提示與字級、`2c` 觸控與改鍵、`2d` 最後幾段。結果：前半 2122／2122、後半 371／371（分兩次跑，遊戲的程式是同一份），零報錯；`smoke-noch2` 19／19；試玩 `smoke-demo` 39／39、`--raw` 34／34；日文 `vow.js` 89／89。

## v0.9.219 桌面版的離開遊戲與全螢幕、囊格的標記不再被切（使用者 12-28：「好的开始」，答要不要做這一版；合進 `main` 是 v0.10.139，`docs/DAILY.md`〈二百九十四〉在 `main`）
- **離開遊戲**：起始頁選單最後一項 `#btn-quit`、暫停面板左欄「回到主頁」底下 `#pause-quit`。暫停面板那顆先存「繼續遊戲」再關；存不進去就先說一聲、五息內再按一次才照樣關（跟「回到主頁」同一個規矩）。原本只能用視窗的叉或系統的快捷鍵，全螢幕與手柄都按不到。
- **全螢幕**：暫停面板「設定」的 `#pause-full-row`、起始頁最下一行的 `#start-full-row`，各一組開／關；F11 切的也跟著亮對的那一格。記在 `userData/window.json`（`{ full }`，不在同步的 `saves` 裡：每台電腦的螢幕不一樣），下回打開照這回的樣子。Steam Deck 與 `--fullscreen` 照舊直接全螢幕、不寫進去。
- 只有桌面版有：殼的 `preload.js` 給 `window.XIEYI_WIN`（`isFull`、`setFull`、`onFull`、`quit`），`main.js` 的 `setFull()`／`tellFull()` 與 `win:*` 三個頻道，頁面這邊在新檔 `src/win.js`。網頁版沒有 `XIEYI_WIN`，四處都照舊帶 `.hidden`，手柄也走不到。
- **囊格**：數量帶標記的（新、陳、炙、將醉、幾夜）原本寫在同一行，兩位數就折行，上下都被格子切掉——中文也會（「×12 炙」），英文連「×8 new」都會。`buildBag()` 的 `tagged(單位, 數量, 標記, 短寫)`：電腦上標記自己一行、字縮到 21 點；觸控的格子小，寫成一行、標記用短寫（`data-s`；中日文一個字，英文 N、A、R），幾夜只寫在提示裡。英文的將醉從 turning 改成 ripe（放不下）。
- 順手量到的：手機、平板上兩個字的名字（布帽、燈帽……）與麻布包也被切，名字縮到一行放得下，麻布包只寫幾分之幾，燈帽只寫數字。
- `GAME_VER` v0.9.219。
- **測試**：冒煙測試多兩項（網頁版沒有那兩顆、給了殼就有而且叫得到；囊格三種語言 × 電腦、手機、直拿轉橫、平板都整個在格子裡），桌面冒煙測試多四項（真的開 Electron：開全螢幕、記住、F11、兩處離開、存檔接得回來）。
- 測試（跑的結果）：冒煙測試 2273／2273、零報錯；試玩冒煙測試打包的 39／39、原始碼 34／34；桌面冒煙測試（Linux 上真的開 Electron）37／37。Windows 上的桌面冒煙測試由合併後的 Actions 跑。真的從 Steam 開、用手柄按這兩顆還沒有人試過。

## v0.10.139 合第一章 v0.9.219：桌面版的離開遊戲與全螢幕、囊格的標記不再被切（使用者 12-28：「好的开始」，`docs/DAILY.md`〈二百九十四〉）
- 內容見上一節。殼的 `preload.js` 這邊另有第二章的 `XIEYI_DLC`，兩個橋並存。
- 起始頁右下角的捲角（v0.10.128 的預告）開著時量過：全螢幕那一組不被捲角蓋到、點得到。
- `GAME_VER` v0.10.139。
- 測試（跑的結果）：冒煙測試分五份跑，共 2495／2495、零報錯（頭一輪四份同時跑時「名籤和題字也照觸控鈕的面積算」那一項有兩處題字壓到觸控鈕，最多蓋住 2.4%；同一項拿新舊兩版各單獨跑兩遍都沒有，機器空下來整份重跑也過了，當成機器忙的誤差，檢查沒有放寬）；不帶第二章的本體 19／19；試玩打包的 39／39、原始碼 34／34；桌面冒煙測試（Linux）39／39。

## v0.9.220 Steam 世界榜讀得到了（使用者 12-28 從 Steam 開正式版實測：「可能有点问题」，附圖是「連不上 Steam 的排行榜，等一下再看。」；合進 `main` 是 v0.10.140，`docs/DAILY.md`〈二百九十五〉在 `main`）
- **原因**：非同步呼叫的結果只取得到一次。steamworks.js 的 `init()` 開了一個每秒三十次的回呼迴圈，底下的 steamworks-rs 收到「某個呼叫完成了」就一律取走，不是它自己發的便丟掉。世界榜是我們用 koffi 直接叫的，每 0.1 秒才查一次，永遠慢它一步，十五秒後說連不上。上傳成績走同一條路，也一樣（分數送得出去，但找榜那一步就斷了，所以其實沒送）。
- **改法**（`desktop/main.js`）：`steamOpen()` 在 `init()` 那一下替它的迴圈包一層，`steamHold` 大於 0（世界榜正在等回覆）時先停著，等完照舊跑。`wait()` 每 50 毫秒查一次；八百毫秒還查不到，另外自己跑回呼佇列（`pump()`，照 `SteamAPI_ManualDispatch_*` 的用法）取，兩條路哪一條拿到都算。
- **代碼**：連不上時句尾多一個代碼（`find-T`、`list-X1`……，中英日都有），以後玩家回報看得出卡在哪一步；意思寫在 `docs/STEAM-RELEASE.md` 5.3a。`lbTop()` 的結果多 `code`，`src/lhb.js` 的 `world()` 轉給畫面。
- **測試**：新的 `desktop/smoke-steam.mjs`——沒有 Steam 的機器上，用模擬的 steam_api（`desktop/steam-mock/steam_mock.c`，只照公開文件的行為寫，不進包）配真的 steamworks.js、koffi 與 Electron 跑整條路；Actions 的 Linux 那一輪也跑。拿它跑 v0.9.219，得到跟使用者照片上同一句話。
- 成就、雲端存檔不走這條路，沒有動。試玩沒有世界榜，Steam 上的試玩不用重傳。
- `GAME_VER` v0.9.220。
- 測試（跑的結果）：冒煙測試 2273／2273、零報錯；試玩打包 39／39、對著原始碼 34／34；桌面冒煙測試（Linux 上真的開 Electron）37／37；模擬 Steam 的 `smoke-steam.mjs` 12／12（同一支對 v0.9.219 是 1／5）。真的 Steam 等使用者傳上去再實測。

## v0.10.140 合第一章 v0.9.220：Steam 世界榜讀得到了（使用者 12-28 實測：「可能有点问题」；`docs/DAILY.md`〈二百九十五〉）
- 內容見上一節。殼這邊另有第二章的 DLC 查詢與商店頁（`isDlcInstalled`、`activateToStore`），都是當下回答的，不走非同步那條路，不受影響。
- `GAME_VER` v0.10.140。
- README 首頁的截圖換成 Steam 商店那一組裡的六張（使用者 12-28：「github里的游戏截图可能也要改」；原本四張還是《山海有形》的印、沒有溫）。

## v0.9.221 成就通知至少跳一個、給新玩家看的字不提測試格（使用者 12-28 從 Steam 實測：「出来了 但是游戏界面没有蹦出来这个成就」；「好的221」；`docs/DAILY.md`〈二百九十六〉）
- v0.9.220 在真的 Steam 上驗過：世界榜讀得到（「世界的人間榜上還沒有名字。」）、成就「始作」解鎖（1／52）。
- **成就通知**：v0.9.76 定的是連上 Steam 時遊戲不另跳，等 Steam 的覆蓋層跳；但覆蓋層沒蓋上來時兩邊都不跳。改成先問 Steam 覆蓋層在不在（`ISteamUtils::IsOverlayEnabled`）：在，照舊只由 Steam 跳；不在、問不到，由遊戲跳自己的小籤。`src/ach.js` 的 `steamPops()`（`steamOn()` 照舊只說連上沒有）、`src/game.js` 的 `achNext()`、`desktop/preload.js` 的 `XIEYI_STEAM.overlay()`、`desktop/main.js` 的 `steam:overlay`／`lbApi().over()`（`lbFuncs` 十五個函式）。限制：玩家自己在 Steam 關掉成就通知、覆蓋層還開著時，兩邊都不跳（Steamworks 問不到那一項）。
- **龍虎榜的說明**：拿掉「龍虎榜開張（v0.9.103）以前開的局」；沒有測試格的一服（正式服、Steam）不提測試格，只說「試玩的局不上榜」。沒計時的舊局照舊在暫停面板說原因。
- **生存之道與提示**：沒有測試格的一服 `<html>` 掛 `notest`，生存之道裡講測試格的半句（`.tst`，中英日各四處）收起來，成就面板那句也是；「手柄」不再寫試做，手柄鈕的提示拿掉版號。生存之道「成就」加一句覆蓋層沒開時由遊戲通知。試玩那一份（`scripts/demo/help.mjs`）本來就不提，只換雜湊。
- **測試**：冒煙測試多兩項（覆蓋層不在、問不到都由遊戲跳；沒有測試格的一服掃不到測試格與版號），`desktop/smoke-steam.mjs` 多兩項（覆蓋層在只由 Steam 跳、不在由遊戲跳而且照舊報給 Steam），共十四項。
- `GAME_VER` v0.9.221。
- 測試（跑的結果）：冒煙測試 2275／2275、零報錯；試玩打包 39／39、對著原始碼 34／34；桌面冒煙測試 37／37；模擬 Steam 的 `smoke-steam.mjs` 14／14。真的 Steam 等使用者傳上去再實測。

## v0.10.141 合第一章 v0.9.221：成就通知至少跳一個、給新玩家看的字不提測試格（使用者 12-28：「好的221」；`docs/DAILY.md`〈二百九十六〉）
- 內容見上一節。v0.10.140 沒有另外上線，跟這一版一起上。
- `GAME_VER` v0.10.141。
- 測試（跑的結果）：冒煙測試分五份跑，共 2497／2497、零報錯；不帶第二章的 19／19；試玩打包 39／39、對著原始碼 34／34；桌面冒煙測試 39／39；模擬 Steam 14／14。

## v0.9.222 成就一律由遊戲自己跳通知（使用者 12-28 實測：Shift + Tab 叫得出 Steam 的介面；`docs/DAILY.md`〈二百九十七〉）
- v0.9.221 的做法（問 Steam 覆蓋層在不在，在就只由 Steam 跳）沒有用：使用者那台的覆蓋層好好的，成就也解鎖了，Steam 的通知就是沒出來。v0.9.221 沒有上線。
- **改法**：`src/game.js` 的 `achNext()` 不再看連不連 Steam，一律跳自己的小籤。v0.9.76 的「不另跳」到此為止：Steam 的通知也出來時會有兩張，但不疊——小籤在小地圖下面（離畫面底至少一百二十點），Steam 的在右下角。
- 拿掉 `ACH.steamPops()`、`ACH.steamOn()`、`XIEYI_STEAM.overlay()`、`steam:overlay`、`lbApi().over()`，`lbFuncs` 回到十四個函式。龍虎榜、生存之道、手柄那幾處改字照 v0.9.221。生存之道「成就」拿掉「由 Steam 通知」。
- **測試**：冒煙測試 v0.9.76、v0.9.221 那兩項合成一項（連不連 Steam 都跳一張）；`desktop/smoke-steam.mjs` 十三項（連著 Steam 拿到成就：報給 Steam，遊戲也跳）。
- 測試結果：冒煙測試 2274／2274、試玩 39／39 與 34／34、桌面版 37／37、模擬 Steam 13／13，零報錯。
- `GAME_VER` v0.9.222。

## v0.10.142 合第一章 v0.9.222：成就一律由遊戲自己跳通知（使用者 12-28 實測；`docs/DAILY.md`〈二百九十七〉）
- 內容見上一節。v0.10.140、v0.10.141 沒有另外上線，跟這一版一起上。
- 測試結果：冒煙測試 2496／2496（2123＋228＋74＋45＋26）、不帶第二章 19／19、試玩 39／39 與 34／34、桌面版 39／39、模擬 Steam 13／13，零報錯。
- `GAME_VER` v0.10.142。

## v0.10.143 買了第二章之後的提示、DLC 商店頁的草稿、從第二章開頭實際打一遍的存檔（使用者 2026-12-29：「dlc怎麼添加呢 我們先再看看dlc有什麼需要更新優化的 然後再提交」「好的」；`docs/DAILY.md`〈二百九十八〉）
- **買了、還沒裝好**：Steam 的 `isDlcInstalled` 要「擁有而且裝好了」才回 true，買了、還在下載時跟沒買一樣是 false，起始頁的紙角與地縫照舊叫他去 Steam 買。殼多一個 `dlc:state`（`desktop/main.js`、`preload.js` 的 `XIEYI_DLC.state()`）：`ready` 裝好了／`owned` 買了還沒裝好（另問 `isSubscribedApp`）／`none` 沒買／空字串問不到。
- **`src/peek.js` 照三種說**（`ask()`、`look()`、`act()`、`label()`，中英日）：沒買照舊；買了沒裝好，紙角寫「已經買了，等 Steam 裝好」、地縫只說等著，不再開商店頁；遊戲開著時裝好了（每 `WATCH` 五息問一次），正上方說一聲、正開著的框跟著換，紙角點一下重新載入就接上，地縫的框給「存檔並接上」。
- **`Game.reopen()`**：存檔、整頁重新載入、直接接著玩同一局同一格（借換難度的 `xieyi.resume`）；打魔王、被追著時不行（等於甩掉追兵）。整段不必關掉遊戲。
- **紙角小籤的字型**：v0.10.128 起是 Arial（鈕不會跟著上層的字型），改成跟介面一樣。
- **DLC 商店頁草稿**：`assets/steam/dlc/`（四種語言的文案 `copy/`、九個場景的截圖 `screenshots/`、場景檔 `scenes.mjs`；`../capture-shots.mjs` 多一個 `SCENES` 環境變數可以換一組場景）。不劇透、不寫價錢與日期。
- **存檔**：`scripts/test-saves/make-winter.cjs` 第三個參數多一種 `gong`——剛斃了共工、站在天柱下的地縫旁、還沒下去；一般的一局（會受傷、會死、膽氣照常），不是測試格。`check-gong.cjs` 照使用者的路匯入、按 E 下到紙背。
- **測試**：`smoke-noch2.mjs` 多四項（二十三項）；`desktop/smoke-steam.mjs` 多三項（十六項），模擬的 Steam 多 `BIsDlcInstalled`、`BIsSubscribedApp`、`ActivateGameOverlayToStore`，走完「沒買 → 買了在下載 → 裝好 → 點一下接上」。
- 網頁版、試玩、已經裝了第二章的都不受影響。
- 測試結果：冒煙測試 2496／2496（2123＋228＋74＋45＋26）、不帶第二章 23／23、試玩 39／39 與 34／34、桌面版 39／39、模擬 Steam 16／16，零報錯；造檔程式原本的四種停法照跑過。
- `GAME_VER` v0.10.143。

## v0.9.223 開頭二十分鐘：下一步指地標、下回接著、第三夜先來一隻魄（使用者 12-30：「我幾個朋友玩了幾局 他們都表示立意不錯但是可玩性不如Minecraft和其他幾個高知名度的沙盒自由世界遊戲 平均玩20分鐘就容易想暫停之後再玩」→ 三件都說「好的」；合進 `main` 是 v0.10.144，`docs/DAILY.md`〈二百九十九〉在 `main`）
- **量過的原因**：人間難度，石器、灶、燈、屋、床八分鐘內就做完，提示從頭五分鐘二十幾則掉到第十到十五分鐘六到八則；招牌的魄要到第十二夜（每夜都睡約四十四分鐘、都不睡約九十二分鐘）才來。中間那一段沒有人告訴玩家要做什麼。
- **下一步指島上的地標**（`nextSteps()` 的 `place`，`placeNear()`／`placeGain()`／`placeGoal()`）：最近一處還沒讀的，寫明讀了有什麼（塔畫好整張地圖、船裡有竹筏、墓前有磚……）、往哪裡幾格。排在工具、灶、燈、屋後面、膽氣前面（八重以後退到 24）；燈塔擱到最後，人在別的陸地上不提。原本的「把膽氣攢到八重」改成「造船出海（膽氣還差幾重）」（`courToShip()`）。
- **下回接著**（`hooks()`、`Game.hookText()`／`hookLine()`）：暫停面板「存到」那一頁最上面寫一兩件近在眼前的事（最近的地標、離造船還差多少、魄群還有幾夜）；存進 `brief.hook`（只記代號與數字，顯示時照語言寫），起始頁「繼續遊戲」底下也寫。隔五分鐘以上（`RECAP_GAP`）再讀檔，先說「上回說到」：第幾日、膽氣幾重、床在哪一邊、接著做什麼（`recap()`）；換難度重讀的不說。後面的主線不寫。
- **第三夜先來一隻探路的魄**（`SCOUT_NIGHT`=3、`SCOUT_STAY`=60、`SCOUT_COUR`=12、`Entities.SCOUT`；`scoutDue()`／`scoutCome()`／`scoutTick()`／`scoutBurned()`／`scoutLeft()`，`p.scout`）：從左右兩側現身，停在五格外看你，不蝕心、不撲、不吹燈；帶光走到三格內、或靠近地上的燈火就散，長一點膽氣；不理牠，六十息後自己走。只來一回；下雪、在海上、睡過去就順延，最晚到魄來前兩夜。各難度魄來的頭一夜（18、15、12、9）不動。夜裡墨字看不見，牠另外在夜色上畫成淡白的字（`render.js`）。
- 生存之道「魄」中英日各多一句，試玩那一份一起改。
- **起始頁擺得下**：「接著」只寫頭一件、只占一行（`.live-hook` 尾巴用省略號）；畫面高 780 點以下，有這一行時收起「想留一個不變的存檔點」那句括號（`.un-tip`）、鈕的間距縮小——原本日文、1280×720、桌面版會把選單擠進最下面那一排。
- **走近了沒有光**：身上沒帶光走到牠三格內，底下說一句「你身上沒有光，牠不怕你」，免得人以為牠壞了。
- **`scripts/pace.cjs`**：機器人照「下一步」真的走、採、做，印出第幾分鐘做完什麼、每五分鐘幾則提示；只拿來比改版前後，不當真人的時間。改完量四座島：七處地標在第九到十一分鐘讀完，第十到十五分鐘的提示變成十到十四則，探路的魄在第十五到十七分鐘來。
- **測試**：冒煙測試多五項；第一章的冒煙測試也能拆開跑了（`SMOKE_PART`，照 `main` v0.10.138）；`g.scoutOn = false` 在各段開頭關掉探路的魄。
- 測試結果：冒煙測試 2279／2279（1922＋227＋69＋44＋17）、試玩 39／39 與 34／34、桌面版 37／37，零報錯。
- `GAME_VER` v0.9.223。

## v0.10.144 合第一章 v0.9.223：下一步指地標、下回接著、第三夜先來一隻魄（使用者 12-30「好的」；`docs/DAILY.md`〈二百九十九〉）
- 內容見上一節。紙背裡不提島上的地標、不寫「下回接著」（`placeNear()`、`hooks()` 遇 `under()` 就停），探路的魄也只在地上來。
- 測試結果：冒煙測試 2501／2501（2123＋228＋74＋45＋31）、不帶第二章 23／23、試玩 39／39 與 34／34、桌面版 39／39、模擬 Steam 16／16，零報錯。
- `GAME_VER` v0.10.144。

## v0.9.224 破綻與拆字：閃開不再白閃（使用者 12-30：「每次想停還是因為打怪太枯燥 沒什麼太多技巧和趣味性」→ 先在測試服做虎、豹、狼、野豬這四種：「好」；合進 `main` 是 v0.10.145，`docs/DAILY.md`〈三百〉在 `main`）
- **量過的原因**：閃開只少掉幾點命，打完的時間不變（豹、狼、野豬閃了還慢半息），所以最划算的打法是站著按。虎一場只撲一次，之後每挨一下就把下一撲再推後，等於被釘在原地砍十二下。
- **破綻**（`src/entities.js` 的 `OPEN_T`：虎 1.1、豹 1、狼 1、野豬 1.2 息，乘難度的 `DIFF.*.openK`：逍遙 1.4、初履 1.2、人間 1、宗師 0.8）：撲空的獸歪倒，`e.openT` 倒數完以前不走不撲；近身的兵器打牠傷害乘 `OPEN_K`=2（`strike()`）。野牛、魔王、影子、封豨叫來的群豕、馴養的都沒有。
- **拆字**（`src/game.js` 的 `SPLIT`、`splitOf()`／`splitSide()`／`splitDown()`）：狼、豹、野豬歪倒時左邊的偏旁發紅，站在牠西側打那一下就整個拆掉——狼去犭剩「良」、豹去豸剩「勺」、豬去豕（簡體去犭）剩「者」。肉、首骨、油脂、膽氣照斃了算。頭一回拆每一種，題一張字。
- **虎**（`TIGER`、`engaged()`／`circle()`）：打起來以後貼著人繞，隔四息再撲，挨打不推遲；撲空爬起來隔 0.8 息就撲。拆不開。
- **畫面**（`src/render.js` 的 `cutOf()`／`drawHalf()`、fx `split`）：歪倒的字斜著、外圈倒數，站在拆得掉的那一側時圈變紅；切在兩半中間墨最少的那一直行，照當時的字型與繁簡量。底下那行寫「拆掉『犭』」。沒有新的鍵，觸控、手柄照舊。
- **說明**：頭一回撲空改成貼著那隻獸的題字（也記進見聞錄「大事」），那一次歪倒久一倍；身旁的紙籤不再蓋住撲過來的獸（`tickMarks()`）。生存之道「獸的預警」中英日各補一段，檢索「閃避」「破綻」「拆字」找得到。
- **模擬比較**（`scripts/fight.cjs`；空地一對一、人間、沒穿甲、石刀、反應四分之一息；機器人的數，不當真人的時間）：照舊猛按：虎 6.2 息掉 40 命（改之前 7.8 息、20），豹 3.6 息掉 10、狼 3.3 息掉 11、野豬 4.9 息掉 11，都跟改之前差不多；閃開再打：虎 4.4 息不掉命（改之前 7.8），豹 2.5、狼 2.2、野豬 3.6 息（改之前 4.3、3.8、5.3）；繞到偏旁那一側：1.5 息，閃完正好站在那一側時 1 息。三隻狼（石劍）：猛按掉 53–60（改之前 47–55），閃開 11–22，拆字 0。
- 測試結果：冒煙測試 2287／2287（1930＋227＋69＋44＋17）、試玩 39／39 與 34／34、桌面版 37／37，零報錯。
- `GAME_VER` v0.9.224。

## v0.10.145 合第一章 v0.9.224：破綻與拆字（使用者 12-30「好」；`docs/DAILY.md`〈三百〉）
- 內容見上一節。紙背的玄豹、玄狐、玄蛇不在內：牠們各有自己的打法，`OPEN_T`、`SPLIT` 只寫地上的虎、豹、狼、野豬。四凶、土伯、魔王都不動。
- 測試結果：冒煙測試 2509／2509（2131＋228＋74＋45＋31）、不帶第二章 23／23、試玩 39／39 與 34／34、桌面版 39／39、模擬 Steam 16／16，零報錯。
- `GAME_VER` v0.10.145。

## v0.9.225 音效大小、畫面震動兩個開關（使用者 12-30：「下一版順便加「音效大小」和「關掉畫面震動」兩個開關」；合進 `main` 是 v0.10.146，`docs/DAILY.md`〈三百零一〉）
- **緣由**：Steam 商店頁的 Accessibility 有「Custom Volume Controls」「Camera Comfort」兩項，原本只有背景聲能單獨調、畫面震動關不掉，不能勾。
- **音效**（`src/sfx.js` 的 `VOL_KEY`=`xieyi.sfx`、`getVol()`／`setVol()`／`volK()`、`volNode`、`ambOut`）：暫停面板「設定」的「聲音」多一條，0–100、預設 100（就是原本的大小），曲線跟背景聲一樣（v^1.6）。管背景聲以外的全部：筆、工具、獸、雨、雷、魄的低語、提示聲。`SFX.out` 的增益照舊 0.45（雷的削頂 `thOut()` 照它算），大小另接一節 `volNode`；背景聲改接 `ambOut`（`SFX.bgOut()`），兩邊互不影響。放開滑桿響一聲讓你聽大小（`SFX.sample()`）。
- **畫面震動**（`src/look.js` 的 `S.quake`／`setQuake()`、`xieyi.shake`）：開／關，預設開。關了 `render.js` 不挪鏡頭，`R.shake` 照樣倒數完；紅閃與聲音照舊。
- **手柄調得到滑桿**（`src/pad.js` 的 `nav()`）：原本手柄選不到「背景聲」那一條。現在兩條都停得上去，左右一次調 5，上下照舊換一格。
- **設定頁擺得下**：多了兩列，暫停面板的高 610 → 690（畫面不夠高照舊縮），1280×720 中英日都不用捲；滑桿拿掉多餘的內距（原本 100% 時滑鈕停在 95% 的位置）。
- 兩個設定都跟著存檔匯出（`BUNDLE_PREFS`）與 Steam 雲端走。生存之道「背景聲」「五條數值的閃」中英日各補一句，試玩那一份一起改；檢索「震動」「頭暈」找得到。
- **測試**：冒煙測試多五項（音效用離線算出來的聲音量：調到 0 完全無聲、背景聲不變）。
- 測試結果：第一章全套 2292 項（1930＋227＋69＋44＋22）全過、零錯誤；試玩 39 與 34（`--raw`）；桌面版 37。
- `GAME_VER` v0.9.225。

## v0.10.146 合第一章 v0.9.225：音效大小、畫面震動（使用者 12-30；`docs/DAILY.md`〈三百零一〉）
- 內容見上一節。第二章這條線另外三處：魔王戰的音樂（`src/fightmusic.js`）與結局音樂（`ch2/endmusic.js`）的大小原本就照「背景聲」那一條，改接 `SFX.bgOut()`，音效關掉時音樂還在；結局動畫開頭紙震的那兩下（`ch2/ending.js` 的 `shake`／`shake2`）照「畫面震動」。地維的繩聲、紙背生靈的低語、下去的過場聲算音效。
- 測試結果：主線全套 2515 項（2131＋228＋74＋45＋37）全過、零錯誤；無第二章 23；試玩 39 與 34（`--raw`）；桌面版 39；模擬 Steam 16／16。
- `GAME_VER` v0.10.146。

## v0.9.226 蠱：不傷命，叫你看錯字（使用者 12-30：「我們目前除了魄以外 還有什麼敵對生物攻擊除了攻擊血量的 例如繞其心智的」→「‘我的建議：在本島加一隻「蠱」’好」；合進 `main` 是 v0.10.147，`docs/DAILY.md`〈三百零二〉在 `main`）
- **緣由**：第一章的本島上，敵對的獸全部只打命；不打命的只有魄（蝕心），而牠要到第九到十八夜才來。開頭那一小時因此只有一種應付法。
- **蠱**（`src/entities.js` 的 `GU`、`guTick()`／`guRest()`；`src/game.js` 的 `guDue()`／`guCome()`／`guCast()`／`guBroke()`／`guRests()`）：本島的蛾，命 90，第二日起（`GU_DAY`）隔 0.8–1.6 日來一隻（`GU_GAP`），十三格內有會看錯的獸才來（`GU_NEAR`），一次一隻；在屋裡、海上、魔王戰、試煉、測試格、魄在的時候都不來。飛到兩格內停下，抖翅 1.3 息，地上鋪開紫色的五乘五格，抖完撲粉。走出去就落空；抖翅時打中牠一下就撲不成（彈弓也算）。撲三回或待了七十息就飛走。稻草人四周不去；逍遙時不先動手。
- **惑**（`p.guT`；`DIFF.*.gu`：逍遙 6、初履 8、人間 10、宗師 13 息）：只換你看見的字，不換牠做的事。狼、豹看成鹿，鹿夜裡看成狼、白天看成豹（狼白天不出來），虎與狸、蛇與蟾對調（`GU_FACE`、`guFace()`／`seenName()`；地上的字、底下「面前」那一行、小地圖一起換）。叫聲、走法、命、撲之前的縮與發紅都照舊；養的、歪倒的看得清；打到牠或被牠咬到，那一隻就看清（頭上浮出「是狼！」，`guKnow()`）。看錯的不算「初見」。
- **拆字**：撲完、落空、被打斷都要歇翅 1.8 息（`GU.open` 乘難度的 `openK`；頭一回兩倍半），底下的「皿」發紅；站到牠**下面**打一下就拆掉（`SPLIT` 新的 `below`、`render.js` 的 `cutRow()`／`drawBelow()`／`drawGu()`），「皿」掉在地上、「蟲」四散，眼睛立刻清。照平常打死、吃烤文鰩魚也清。落一把稷，膽氣 6。
- 出處：《左傳·昭公元年》醫和的話「何謂蠱？對曰：淫溺惑亂之所生也。於文，皿蟲為蠱。穀之飛亦為蠱」（對過維基文庫《春秋左氏傳》）。
- **說明**：頭一回中粉、落空各題一張字；生存之道新的一條「蠱」（中英日，試玩也有），「獸的預警」補了提要；檢索「看錯字」「蛾」「misread」找得到。提要的序號 99 以後各挪一。
- **量過**：四座島各走七天，來五次，頭一回在第二日天亮（人間約開局八分鐘）；機器人不躲的話十五回中十到十二回。
- 測試開關 `g.guOn = false`（冒煙測試各段開頭都關）；冒煙測試多九項。
- 測試結果：第一章全套 2301 項（1939＋227＋69＋44＋22）全過、零錯誤；試玩 39 與 34（`--raw`）；桌面版 37／37。
- `GAME_VER` v0.9.226。

## v0.10.147 合第一章 v0.9.226：蠱；檮杌的吼改成兵器在手裡抖、連按穩住（使用者 12-30：「檮杌改一下 吼叫後兵器在玩家手裡抖動 玩家必須按鍵……連續快速按才能避免抖動 因為兵器掉了比較難拾起來繼續戰鬥」；`docs/DAILY.md`〈三百零二〉）
- 蠱的內容見上一節。紙背沒有蠱（`guDue()` 只在地上算），從地上帶下來的惑照舊倒數完。
- **檮杌的嚚**（`ch2/xiong.js`）：吼中了（六格內）照舊命 −14，兵器**不再脫手**，改成在手裡抖（`shakeArm()`，`p.shakeArm`={ n, t, v, need, at }）；抖著的時候什麼兵器都出不了手（`shaking()`，由 `game.js` 的 `afraid()` 先問；換一樣兵器躲不掉），吃東西、走路、跑開照舊。原本的 `disarm()`、`TW.yinThrow` 拿掉。
- **連按「取」那顆鍵穩住**：鍵盤 E（滑鼠點也算）、手柄 A、手機「取」，改過鍵的照改過的——這顆就是平常出手的鍵，穩住以後接著按就打出去。逍遙 5、初履 6、人間 8、宗師 10 下（`TW.shakeN`）；停手半息以後每息鬆回一成五（`TW.shakeBack`）；按住不放不算（`pressGather(true)` 直接吃掉）。一下都不按，滿六息（`TW.shakeT`）自己停。手上空著只是耳朵響；倒下、離開紙背、牠死了就沒了。
- 你在穩兵器的時候，牠「五息沒挨打」那個數不往上加（`twTick()`），不會穩到一半又吼。
- **畫面**（`drawLit()`）：兵器的字在身旁抖（越穩抖得越小，描墨邊），一圈照穩了幾成畫滿，頭上寫「連按」與那顆鍵（`keyLab()`：鍵盤照改鍵、手柄照廠牌、手機寫「取」），每按一下那顆鍵縮一下、有一聲越來越高的短音，穩住時飄「穩住了」。頭一回那張題字第一句就是該按什麼（最小的手機只露第一句）。
- **文字**：生存之道、魔物誌、下一步、初見題字中英日都改；`docs/BOSSES.md`、`docs/STORY.md`、第二章商店頁文案四種語言（`assets/steam/dlc/copy/`）跟著改，截圖 `06-taowu` 重拍。
- **測試**：檮杌那一段改寫成吼、抖、連按、按住不算、停手會鬆、換兵器躲不掉、六息自停、空手、六格外、倒下，另加真的送按鍵一項與三種語言的說明一項；頭一回的題字在七種畫面量過，不疊到檮杌的命條。
- 測試結果：主線全套 2525 項（2141＋228＋74＋45＋37）全過、零錯誤；無第二章 23；試玩 39 與 34（`--raw`）；桌面版 39；模擬 Steam 16／16。
- `GAME_VER` v0.10.147。

## v0.9.227 手機預設改成精簡（使用者 12-30：「手機版的介面是不是需要優化效果？這種是不是顯得太密集」，看了左右對照圖「可以」；合進 `main` 是 v0.10.148，`docs/DAILY.md`〈三百零三〉在 `main`）
- **預設**（`src/touch.js`）：手機沒選過「介面」就是精簡——畫面短邊 `PHONE_SIDE`（500）點以內、或直拿轉橫的，才算手機（`phone()`）；平板與電腦照舊全開。選過的照選的（`xieyi.hud2`，'1' 精簡、'0' 全開；`hud2Pref()`、`hud2Chosen()`）。
- **精簡另外少掉的**：
  - 囊與具欄的空格不畫（`buildBag()` 標 `slack`）；囊剩 `SLIM_FREE`（3）格以內才把剩的幾格畫出來，快滿了看得見；囊全空時留一格。膽氣那一格字（`#courlabel`）不寫，環照舊。
  - 「面前」那一行不寫鍵盤字母，換成手機上那顆鈕的字；鈕的字跟動詞一樣就只留動詞（「取 木×2 · 放「木」」）；「吃」與灶、鼎底下那句長說明不寫；行船寫「推搖桿開船」（`slimMsg()`，中英日）。
  - 打大魔王、試煉時（`inFight()`、`html.hud2-b`）收起「下一步」「衣」「睡」「捉」，成就等打完才跳（`achWait()`）。「睡」「捉」只是看不見、位子留著，別的鈕不換位置；魔王回去養傷時都回來。
  - 「衣」收著時，燈帽剩 `LOW_FUEL`（60）息以內、衣甲剩不到 `LOW_DAYS`（3）日，「衣」轉紅加一個「!」，打魔王時也露出來。
- **鈕不換位置**（`src/fit.js`）：排觸控鈕時照「格子全露著」量（`html.fit-all`、`full()`），囊慢慢裝滿，搖桿與鈕都不動；排完再照真正露著的格子擺「面前」那一行（`refitMsg()`）。具欄與囊併成一行太寬、碰到搖桿時折回兩行；句子變長碰到別的就重排（`rowsHit()`、`msgHits()`）。
  - 位置也不隨句子變：精簡時一開始就照長的那種句子排（`longest()`、`SLIM_LONG`：中文 300、日文 440、英文 520 點），量高量寬不看這一刻剛好是哪一句（`measure()` 的 `all`、`m.msg.tops`）；上次的排法沒真的壓到東西、差不到 `STAY`（6）就不換（`S.stay`）；人周圍那一圈照鏡頭對準的那一點算（`zoneOf()`、`cy0()`），走路時鏡頭慢半格不影響——原本剛好那時重排，小手機上小鈕會整排跳開又跳回來（全開也一樣，一起修了）。原本頭一回走到樹林、句子一長，小手機上的鈕會跳十幾到四十幾點。八種手機 × 中英日，囊從空到滿一點不動、不相壓；小鈕留在四顆大鈕旁邊、底邊對齊，真的壓到才抬高（`LIFT_ONCE`）。
- **「☰」放大**：原本畫 28×15 點、按得到 28×24，改成約 40×28、按得到約 48×44；「衣」按得到的範圍約 45×44；攤開的那一排一起加高（`style.css`）。
- **成就小籤**（`achPlace()`）：挑位置時也讓開左邊那幾顆小鈕、不蓋在人身上（原本只算四顆大鈕，小手機上字壓在「換」「武」底下，全開也一樣）。
- **說明**：引路的地圖那一步指著「☰」（`src/tut.js` 的 `slim()`、`SHL`、`aimAt()`）；舊存檔頭一回讀進手機時說一次東西收到哪裡、怎麼換回來（`slimTell()`，記在 `xieyi.slimTold`；新開的、選過的不說）；暫停面板與生存之道的「介面」中英日三份改過。
- **測試**：冒煙測試多五項（預設、空格與鈕不動、面前那一行、打魔王、引路與一次性的說明），量四種手機、中英日、130% 字；原本量全開版面的幾段標明 `xieyi.hud2='0'`；名籤壓在鈕下改成一顆一顆量（原本拿整塊外框，空的角也算）。
- 測試結果：第一章全套 2306 項（1939＋227＋74＋44＋22）全過、零錯誤；試玩 39＋34、桌面版 37 全過。
- 補（只改測試，2026-12-30 上線時查到的）：v0.9.9 量巢鈕那一列以前，先等巢名的字型載好——「玄」那一片字型用到才下載，沒到時備用字型高一點，面板多出一點。遊戲沒動。
- `GAME_VER` v0.9.227。

## v0.10.148 合第一章 v0.9.227：手機預設改成精簡（使用者 12-30：看了對照圖「可以」，`docs/DAILY.md`〈三百零三〉）
- 內容見上一節。紙背照同一套：跟四凶、翻紙、囟裡那幾場打起來時（`ch2.fightKind()`）也收起「下一步」「衣」「睡」「捉」，成就等打完才跳。
- `slimTell()` 認得 v0.10.x 的舊存檔（比 v0.10.148 舊才說）。
- 測試：量戰鬥音樂響度的那一項固定種子（音樂拿當下的時間當種子，兩次不是同一支曲子，偶爾差過 25%）。
- 測試結果：主線全套 2530 項（2141＋228＋79＋45＋37）全過、零錯誤；沒有第二章的 23、試玩 39＋34、桌面版 39、模擬 Steam 16 全過。
- 補（只改測試，2026-12-30 上線時查到的）：v0.9.9 量巢鈕那一列以前，先等巢名的字型載好——「玄」那一片字型用到才下載，沒到時備用字型高一點，面板多出一點。遊戲沒動。
- `GAME_VER` v0.10.148。
## v0.9.228 操作介面換成墨圈；溫改成冷熱的刻度（使用者 2027-01-01：「主要是要優化操作介面畫風」「像這些按鈕的」，四種畫法裡選「丁」；「囊袋和右上部分也需要優化」「這一塊要好好優化」（四顆珠）「石劍的耐久顯示需要優化」；「‘溫’這個50……玩家會以為穿不暖，其實是最平衡的狀態」；合進 `main` 是 v0.10.149，`docs/DAILY.md`〈三百零四〉在 `main`）
- **墨圈**（新檔 `src/inkring.js`，樣式在 `style.css` 最後「墨圈」一段，全部掛在 `html.ir` 底下）：一筆畫成的圓，起筆重、收筆飛白，圈裡是乾淨的紙。圖在開頁時算成 SVG、寫進 `:root` 的 `--ir-*`（`ring()`、`dab()`、`frame()`、`line()`、`arcs()`），不用濾鏡；每顆的種子不同。
  - 觸控：四顆大鈕與小鈕是墨圈，「取」是朱圈，按著變實心朱墨白字；搖桿一圈淡墨、頭是朱墨。大小與位置照舊。
  - 右上：電腦四顆鈕是四個墨圈（英文日文的字長，畫成扁圈）；小地圖外面那一圈就是一筆墨，膽氣長多少、金色就沿著這一筆走多遠；魂環三段各一筆；手機的「☰」「衣」同一套；攤開的那一排太扁，畫成紙籤加一橫墨。珠串、小地圖、「☰」對正同一條中線。
  - 「下一步」與狀態列的下緣換成一橫墨。
- **囊與具欄**：一格一個框拿掉，改成一張烏絲欄（上下粗細兩道邊、格間一條細界線）；選中的用朱筆圈字；「具」「囊」是兩塊墨牌，跟自己那一排綁在一起（`.rowgrp`），折成兩行時不會再落到上一行。
- **耐久**：一圈環包著整格，剩多少畫多少、低於四分之一轉紅，名字與數字都在環裡、不壓字；手上那把是一塊朱墨牌、字留白；手機上只寫數字。**順手修好的**：耐久環從 v0.9.190 起其實一直沒畫出來——它的變數 `--p` 跟五維圈環登記的同名（只收數字，百分比不算數），改叫 `--dp`。
- **四顆珠**（`#jingbeads`）：一條線穿四顆，珠裡寫那隻大魔王的字「豨風蛇工」（簡體寫风；第四顆離遠一點）。還沒挑戰是淡字，拿著經是紅圈，拿著經斃了是紅底白字，沒拿經斃了是黑叉，打到一半是問號——六種意思照 v0.8.21，只換畫法；指著時的說明中英日三份改過。
- **溫**：不寫數字，改寫一個字；畫成一道冷熱的刻度——左藍、正中一段青是舒適、右朱，一顆墨珠照 `--t` 走，停在正中最好。字照 `TEMP_WORDS`／`tempWord()`：離舒適 `TEMP_OK` 以內寫「溫」（命回得起來的那一段；單寫「適」看不出在說什麼，「溫」本來就是不冷不熱、也是這一條的名字），往冷涼、寒、凍，往熱燥、熱、炎，換字的地方就是外框開始閃黃、閃紅的門檻；英文 Mild／Cool／Cold／Icy／Warm／Hot／Fiery，日文 温／涼／寒／凍／暑／熱／炎。確切差多少寫在指著時的說明裡。
  - 前面不再寫「溫：」（使用者：「把‘溫’去掉好，然後涼這幾個字顯示在對應溫度點上好」「電腦上把中間的溫換成這七個字」）：手機的字跟著墨珠走（`.bar.warm > span .vn` 照 `--t` 挪，頭尾貼邊、不出框），冷熱是條底一道細尺，字寫在乾淨的紙上；電腦的圈心直接寫那個字，圈底下不另外寫。
  - 墨珠（`inkring.js` 的 `pearl()`、`--ir-pearl`；使用者：「墨珠可以優化一下」「做成圓珠狀但不完全像電腦生成的滾圓」）：一點墨自己收圓的樣子，邊微微不齊、邊上積墨、中間透一點、左上一抹亮；在電腦的圈上走時自己不轉。
- **宗師的冷熱**（使用者：「宗師難度寒就開始debuff0.8倍，凍debuff1.3倍；熱也開始debuff0.8倍，炎debuff1.3倍」「其他難度暫時不變」）：`DIFF.hard.tempHurt` = [0.8, 1.3]，乘每息掉命 `TEMP_HURT`（3）——「寒」「熱」每息 2.4、「凍」「炎」3.9；別的難度照舊走到 0、100 才掉三。`tempHurt()` 一處算，`updateStats()`、`deathCause()` 都讀它；有熱氣時凍不傷命照舊，熱照傷。宗師的「寒意侵身」「熱得發昏」提早到開始掉命的那一刻說，指著時的說明、生存之道的「難度」「溫」（中英日、試玩）一起改。
  - 量過（遊戲自己的 `updateStats()`，晝夜各半的一夜站在屋外）：宗師什麼都沒準備，第 120 息開始掉命、第 162 息死；有棉衣或有火把，天亮時命還是滿的。人間什麼都沒準備，天亮時溫 15、沒掉命，跟改以前一樣。
- 斃了共工、四顆珠合成「玄」以後只留一個「玄」字，對正小地圖；手機左上五條的底加實一點（原本半透明，紙背的黑透出來，字讀不清）。
- **生存之道**：「溫」那一條與提要中英日三份改成先說「不是越滿越好，正中最好」；試玩版原本沒有這一條（原條目提到大漠，打包時整條剪掉），補了試玩自己的一份（`scripts/demo/help.mjs`）。
- **整套測試抓到、一起修好的**（都是換畫法帶來的）：囊裡數量帶標記的（×8 新、×20 將醉）名字被擠出格子、朱圈圈到數字上，改成名字那一行矮一點、朱圈跟著名字；平板上相鄰兩顆觸控鈕看不見的放大點擊區疊在一起，按「取」的邊上變成「放」（框線拿掉以後多出來的那一圈收回去）；手機的引路框右邊壓到魂環，窄十五點；精簡介面一件工具也沒有時「具」那塊墨牌落單，跟那一排一起收；「具」「囊」包成 `.rowgrp` 以後，量底下那排的三處（`markHud()`、`fit.js` 的 `rowLines()`、`look.js` 的 `rowBoxes()`）看進組裡，提示才照舊讓開具欄與囊。名籤讓位時具欄、囊再重一點，超出上下緣就貼著邊擺（原本三十四點一格地跳，差幾點就放棄）。
- **測試**：冒煙測試多七項（耐久環、四顆珠、溫的字與墨珠、宗師的冷熱、中線、標籤與各鈕的圖），八種畫面 × 中英日；v0.8.3 與 v0.8.22 的魂環、v0.9.207 的溫條三項照新畫法改寫（魂環的缺口改成把遮罩畫出來、照角度量：北、四點、八點是空的，三段正中有墨）。
- 測試結果：跟 v0.9.229 一起上測試服，整套測試在 v0.9.229 的程式上跑（見 v0.9.229）。
- `GAME_VER` v0.9.228。

## v0.10.149 合第一章 v0.9.228：操作介面換成墨圈、溫改成冷熱的刻度（使用者 2027-01-01，`docs/DAILY.md`〈三百零四〉）
- 內容見上一節。紙背照同一套畫法，第二章的介面沒有另外改。
- 宗師的冷熱在紙背也算數。量過（遊戲自己的 `updateStats()`，從舒適站著不動）：宗師戴著燈帽，第 300 息開始掉命、第 342 息死；沒有燈帽是 120、162。人間戴著燈帽，600 息沒掉命。
- 測試結果：跟 v0.10.150 一起上測試服，整套測試在 v0.10.150 的程式上跑（見 v0.10.150）。
- `GAME_VER` v0.10.149。

## v0.9.229 電腦版介面：五個圈用筆畫、衣甲指著才攤開、右下只剩自動存檔（使用者 2027-01-01 看了樣稿：「好，電腦版照這張樣稿做」，`docs/DAILY.md`〈三百零五〉；合進 `main` 是 v0.10.150）
- 只動電腦（滑鼠、鍵盤、手柄，`html.ir.sd:not(.rot)` 加 `(pointer: fine)`）；手機、平板照 v0.9.228。樣式在 `style.css` 最後「墨圈 · 電腦」一段。
- **五個圈**：圈換成五筆各自不同的筆畫（`inkring.js` 的 `--ir-vt1`…`--ir-vt5`，只當遮罩，顏色照五維、照 `--p` 走多遠）；每四分之一一道的刻度縫照舊，改成從筆畫上切開（遮罩 `--irv` 與 `--tick` 相交）；底下那張紙籤拿掉，數寫在圈底下的小籤；不到五成、四分之一的閃照舊，光暈移到筆畫外面。
- **衣甲**：平常只列穿著的，一張小的烏絲欄；一件都沒穿時只剩一個「衣」（英文 Worn，`#wornwrap.bare`）。滑鼠指著才攤開（`#wornwrap.open`）：六格、受傷、走路、出手、打獸四個數、山海衣開關；穿著的排在前、空格在後，攤開時穿著的那幾格不挪位置。山海衣獸紋顯了那一行平常就露著。
  - `look.js` 的 `wornOpen()`／`hookWorn()`：指著 90 毫秒才開、離開 220 毫秒才收，路過不閃；看「滑鼠現在指著誰」，不靠進出事件（格子會重畫，指著的那一格被換掉時「離開」有時不來、就收不回去）。
  - 手柄：「整理身上」開著時、「選裝備」換到身上那六格或山海衣開關時自己攤開。有觸控螢幕的筆電：頭一下只攤開、不當成脫下，點別處收起（手指離開螢幕也會來一個「離開」，不理它）。只管電腦這一種排法（`deskWorn()`、樣式都加 `:not(.hud2)`）：手機、平板與開著「精簡」的觸控介面照自己的「衣」。
  - 「魄要來了」的警告照舊指著「帽」那一格（v0.9.172）：空格平常不露，警告出來時只露那一格（`wornSlot(k, ask)`、`.slot.ask`），關掉就收（`wornAskOff()`）。
  - 調整介面裡照平常收著的樣子挪；挪到右邊、底邊的，攤開時左上角不動，會出畫面才往回讓；挪到底下那一條上面也指得到（`[data-lay]`）。
- **右下**：只剩一行「自動存檔」，「按鍵說明」收在它上面（`placeKeys()`，原本在囊底下，所以底下那兩排往下靠了一點）。難度（右上狀態列有）、存檔點（暫停面板「存到」有）不再寫在這裡。
- **具欄**：空格不畫；「面前」那一行下緣換成一橫墨；紙籤四邊的絹色拿掉、只留淡影。
- **順手修好的**：手柄「整理身上」開著時，囊、具欄外面該有一圈虛線紅框（跟衣甲一樣），v0.9.190 換畫風起一直被紙籤的框線蓋掉、沒畫出來；改畫在外面（`outline`），不佔位置。
- **生存之道**：「衣甲」補一句電腦上怎麼看那幾個數；「膽氣」原本寫山海衣的開關在「左下角」——v0.9.190 起就搬到左上了，中英日三份改對，手機寫在暫停面板。試玩那一份跟著改。
- **測試**：冒煙測試多七項（五個圈、收著與攤開、觸控筆電的頭一下、手柄、警告指著帽那一格、右下與具欄、挪到右下角），六種電腦畫面（1280×720 中英日、1280×800 字級 130%、1920×1080、1024×640）；舊的幾項改量法、要求照舊：刻度縫認遮罩、閃動認新的動畫名（v0.9.190）、工具格量看得見的那一格（v0.9.157，電腦上空格不畫）、精簡在電腦上不起作用時衣甲是收著的（v0.9.200）、紙籤先換到框要開的那一邊再量讓開（v0.9.191，電腦的左上、右下空出來了）、船艙不必再抬到底下那排上面（v0.9.210，右下只剩兩行矮的）。
- 測試結果：第一章全套 2320 項（1941＋227＋86＋44＋22）全過、零錯誤；試玩 39＋34、桌面版 37 全過。
- `GAME_VER` v0.9.229。

## v0.10.150 合第一章 v0.9.229：電腦版介面（使用者 2027-01-01，`docs/DAILY.md`〈三百零五〉）
- 內容見上一節。紙背照同一套，第二章的介面沒有另外改。
- 測試結果：主線全套 2544 項（2143＋228＋91＋45＋37）全過、零錯誤；沒有第二章的 23、試玩 39＋34、桌面版 39、模擬 Steam 16 全過。
- `GAME_VER` v0.10.150。

## v0.9.230 四顆珠小一點、不閃；魔王的血條放到左上（使用者 2027-01-01，`docs/DAILY.md`〈三百零六〉；合進 `main` 是 v0.10.151）
- **四顆珠**（使用者：「電腦和手機端這一塊做小一點點 然後不需要閃爍 容易分散注意力」）：電腦的珠 26→22 點、整串 175→146 點寬；手機 18.5→16.7、111→97，珠上的字照舊 13 點；照舊對正小地圖。平板不動（本來就小）。
  - 沒拿共工經就打共工時，第四顆原本是閃的黑問號，改成不閃的黑問號（`fightNo gong`，原名 `fightNo blink`；`bead-blink` 拿掉）：黑的本來就只有「沒拿經」才會出現，不閃也分得出來。生存之道「玄武」那一條、闖進去時的提示、`docs/BOSSES.md` 一起改，中英日三份。
- **魔王的血條**（使用者附圖：「這樣的血條請放到山海衣下面 放介面最底下容易擋著物資頁面」）：大魔王、影子、小魔王的血條都從底下搬到左上、衣甲與山海衣開關那一塊底下（`#bars-top.left`，`placeBars()`），由上往下疊；囊有幾排、裝多滿都碰不到。
  - 電腦上指著衣甲、那一塊攤開時，血條馬上跟著往下挪，收起來就回去。
  - 手機矮，衣甲底下就是人的左邊、搖桿的上面，會擋住打過來的那一側：改放在最上面、紅印的右邊；大魔王的血條露著時收起「下一步」（`html.bars-b`，試煉也算）。最小的手機上命數那一行折成兩行，不再吃掉還剩幾息。
  - 左上擺不下（玩家在調整介面把衣甲挪走了）才退到正上方，再不行才回「面前」那行上面。搖桿與觸控鈕不讓它，打到一半鈕不跳。
  - 1920×1080 這類大畫面上，血條跟別的介面一起放大（原本在底下時照底下的放大，搬上來要另外補）。
- **測試**：v0.9.143 命條那一項照新位置改寫（六種畫面 × 滿囊加小魔王、開局的囊，多查下一步、衣甲、紅印、命數有沒有被切、手機上有沒有擋在人旁邊）；多兩項（攤開衣甲時跟著挪；珠串不閃、手機上的大小）；v0.8.22 第四顆珠改查不閃。
- 測試結果：第一章全套 2322 項（1941＋227＋87＋45＋22）全過、零錯誤；試玩 39＋34、桌面版 37 全過。
- `GAME_VER` v0.9.230。

## v0.10.151 合第一章 v0.9.230：四顆珠小一點、不閃；魔王的血條放到左上（使用者 2027-01-01，`docs/DAILY.md`〈三百零六〉）
- 內容見上一節。紙背的饕餮、檮杌、渾敦與小魔王用同一組血條，一起搬；終局守紙那一條（`#flipbar`）還在原來的地方，血條會讓開它。
- 測試結果：主線全套 2546 項（2143＋228＋92＋46＋37）全過、零錯誤；沒有第二章的 23、試玩 39＋34、桌面版 39、模擬 Steam 16 全過。
- `GAME_VER` v0.10.151。

## v0.9.231 魔王的血條：電腦是一個環、手機短而窄；半血以下是文火、兩成以下燒旺（使用者 2027-01-01，`docs/DAILY.md`〈三百零七〉；合進 `main` 是 v0.10.152）
- **電腦**（使用者：「電腦版的可以設計一個環 環裡面是怪物名字和時間讀數 其他信息放還周長外」）：`#bossbar` 是一筆畫成的環（直徑 126 點），剩多少血畫多少（`--hpf`，`src/inkring.js` 的 `V.boss`／`V.bossd`）；環裡寫名字與還剩幾息，命數、獨力、護駕、鎖血、共工的海陸空寫在環的右邊。位置照 v0.9.230，在衣甲底下。
  - `noteParts()` 把那一行字拆成命數 `.bn-hp`、說明 `.bn-s`、時間 `.bn-t`（字不變）；名字照長短縮、不小於 14 點（`--nfs`）；沒有時間的（試煉的影子）名字擺正中（`.notime`）。
  - 字級調大，整個環跟著放大（`--bk`），字不會出環。
  - 鎖血是外面一圈紅、護駕是一圈青，都不閃；影子是墨色、分三段的畫三道缺口。
- **手機、平板**（「手機版的短一段窄一點」）：照字的長短收窄，紅條在上、字在下；手機上 381×39 → 251×29 點。
- **火**（「打到半血之後血條冒小火，20%一下冒火」「只有剩下的血条会冒火」「50%-20%是文火 颜色还是改回红火吧」）：新檔 `src/bossfire.js`（`window.BOSSFIRE`：`set(剩幾成)`、`level()`）。
  - 一半到兩成是**文火**：矮、勻、慢；兩成以下燒旺，火高兩三倍。血的那一筆也跟著亮（`.hot1`、`.hot2`）。
  - 紅火：外緣深紅，越貼著血越亮。是會往上飄的光，不是一根一根有邊的火苗。
  - 只長在剩下的血上；空掉的那一段不冒火、不發光，環裡的字也不蓋。
  - 慢慢地動、不閃；一秒畫三十張，遊戲停著時也停；系統設了「減少動態效果」就只亮不動。
- 小魔王（蜃、鑿齒、蠱雕……）照舊是細長條，不冒火：最多同時三隻。
- 名籤、題字、紙籤擺的時候更用力讓開血條（`MARK_MID` 加 `#bars-top`）。
- **測試**：多三項（電腦的環：三種語言、130% 字級，名字與時間在環裡、命數在環外、字不小於 13 點；手機那一條的大小；火：半血以上沒有、文火比旺火矮、顏色、只在剩下的血上、不蓋環裡的字、暫停時不動）。
- 測試結果：第一章全套 2325 項（1941＋227＋87＋48＋22）全過、零錯誤；試玩 39＋34、桌面版 37。
- `GAME_VER` v0.9.231。

## v0.10.152 合第一章 v0.9.231：魔王的血條是一個環、文火與旺火（使用者 2027-01-01，`docs/DAILY.md`〈三百零七〉）
- 內容見上一節。紙背的窮奇、檮杌、饕餮用同一個環，一樣半血以下文火、兩成以下燒旺；沒有時限，名字擺在環的正中，在哪一塊、饕餮多餓寫在環的右邊。
- 渾敦那一條是「鑿開幾竅」、后土那一條是「握力」，都不是血：用環，不冒火（`bossBar()` 回的 `cold`）。
- 測試多一項（紙背三隻凶的環與火、渾敦與后土不冒火）。
- 測試結果：主線全套 2550 項（2143＋228＋92＋50＋37）全過、零錯誤；沒有第二章的 23、試玩 39＋34、桌面版 39、Steam 模擬 16。
- `GAME_VER` v0.10.152。

## v0.9.232 魔王的血條都不閃（使用者 2027-01-02「不要闪」，`docs/DAILY.md`〈三百零八〉）
- 手機、平板那一條「鎖血」時的外框原本一閃一閃，改成一圈不閃的紅，跟電腦的環一樣。
- 同一條上另外兩處也停下來：共工換模式的「？」方框改成紅框，回血時不再一明一暗——尾巴那一段綠留著，電腦的環原本沒有，補上。
- 拿掉 `regen-pulse`；`low-flash` 只剩自己的五維快見底與落水的「溺」在用（要玩家馬上看到的提醒，照舊）。
- **測試**：多一項（電腦與手機、三種語言：鎖血、護駕、回血、換模式都沒有循環的動畫，鎖血與換模式是紅的）。
- 測試結果：第一章全套 2326 項（1941＋227＋87＋49＋22）全過、零錯誤；試玩 39＋34、桌面版 37。
- `GAME_VER` v0.9.232。

## v0.10.153 合第一章 v0.9.232：魔王的血條都不閃（使用者 2027-01-02，`docs/DAILY.md`〈三百零八〉）
- 內容見上一節。紙背的凶用同一條，一起不閃。
- 測試結果：主線全套 2551 項（2143＋228＋92＋51＋37）全過、零錯誤；沒有第二章的 23、試玩 39＋34、桌面版 39、Steam 模擬 16。
- `GAME_VER` v0.10.153。

## v0.9.233 剩下的血整段一樣燒（使用者 2027-01-02「不要一段血条烧一段不烧 燃烧状态在剩余血条里燃烧状态统一」，`docs/DAILY.md`〈三百零九〉）
- **整段都燒**：火尖一樣密，最矮的地方也有四成多高，兩頭不收成沒有；環的底下、側邊跟頂上差不多高（`build()` 的 `f` 從 0.5 起改 0.78 起）。血的那一筆從頭到尾同一個紅，不再一頭暗一頭亮（`--b1`…`--b3`），流過的亮光也勻了。
- **火跟著血走**：`BOSSFIRE` 每一張畫面讀血條實際畫到第幾成（環讀 `--hpf`、橫條讀 `#bossbar-fill` 的寬），不再自己另算一份；掉血的那零點幾秒也對齊，遊戲停下來時也跟著縮完。
- **血條真的會慢慢縮**：`placeBars()` 每 0.4 秒把血條重放一次，把縮短的動畫打斷，血一下跳到底（手機幾乎每次）；已經在左上就不重放。
- **測試**：多一項（電腦與手機、三種語言、130% 字級：剩下的血分十二段，每一段都在燒；掉血時每一張畫面火與血的尾端對齊）。
- 測試結果：跟 v0.9.234 一起跑的全套，見那一節。
- `GAME_VER` v0.9.233。

## v0.10.154 合第一章 v0.9.233：剩下的血整段一樣燒（使用者 2027-01-02，`docs/DAILY.md`〈三百零九〉）
- 內容見上一節。紙背的窮奇、檮杌、饕餮用同一條，一起改。
- 測試結果：跟 v0.10.155 一起跑的全套，見那一節。
- `GAME_VER` v0.10.154。

## v0.9.234 大魔王的外號（使用者 2027-01-02「好，放进魔物志，用大麻雀」「或者用扑棱蛾子」，`docs/DAILY.md`〈三百零九〉）
- 打贏以後，魔物誌那一張多一行：封豨「大豬頭」、修蛇「大蚯蚓」、大風「大麻雀」也叫「撲棱蛾子」。還沒打贏的不寫；正式的名字都不動。
- `CODEX_NICK`（中英日）、`codexNick()`，樣式 `.cx-nick`。試玩剪掉（`cut.mjs` 三份名單各加四個）。
- **測試**：多一項（遇過沒打贏的不寫、打贏的才寫；繁、簡、英、日）。
- 測試結果：第一章全套 2328 項（1941＋227＋87＋51＋22）全過、零錯誤（前半頭一次有三項手柄測試沒過：「教一遍」固定按 90、520 毫秒，那時同機還在跑別的，一幀拖長就漏讀一步，後面兩項跟著倒；同一份單獨重跑全過，測試在 v0.9.235 改成等到真的讀到）；試玩 39＋34、桌面版 37。
- `GAME_VER` v0.9.234。

## v0.10.155 合第一章 v0.9.234：大魔王的外號（使用者 2027-01-02，`docs/DAILY.md`〈三百零九〉）
- 內容見上一節。紙背的凶沒有外號（朋友只叫了這三隻）。
- 測試結果：主線全套 2553 項（2143＋228＋92＋53＋37）全過、零錯誤；沒有第二章的 23、試玩 39＋34、桌面版 39、Steam 模擬 16。
- `GAME_VER` v0.10.155。

## v0.9.235 先去見玄武（使用者 2027-01-02「我有朋友说游戏指引还不到位，不知道要先去见玄武老人家」，`docs/DAILY.md`〈三百一十〉）
- **登岸說一次**：踏上別的陸地八息後（`XUAN_TELL`），題字「先去北海見玄武」說明為什麼、往哪個方向幾格，大地圖畫圈、「指路」也列出來。一局一次（`xuanTell()`，`p.xuanTold` 存檔）；見過玄武、開打、行船、在紙背時不說。
- **下一步**：標題改成「先見玄武，再打大魔王」，說明寫沒經就打的代價。沒見過牠之前不再建議去打哪一隻大魔王（`xuanFirst()`）。
- **手機、平板的「下一步」**：鈕上只有三個字，最建議的主線事換了就從鈕旁浮一張紙籤說一次，寫那件事與往哪裡走，每件事一局一次（`nextSay()`，`p.nextSaid` 存檔）；點一下就收。電腦的鈕上本來就寫著，不說。
- **遠處指路**（`nestHints()`）：大魔王的巢穴多一句「先別急著進去：打牠以前，先去北海見玄武取經」。
- **地界門口**：最上面一塊先說「先去見玄武比較好」，帶方向與格數（`.bossfirst`）；「先不」寫成「先去見玄武」，按了就在大地圖畫圈、說往哪裡走。「北海的玄洲有一塊石頭很久沒動」那句改成直說。共工照舊。
- **鈕永遠看得到**：地界門口的「進去／先去見玄武」與「下一步」的「知道了」貼在框底（`position: sticky`）。原本英文、日文版與所有手機畫面都要捲才看得到完整的鈕。
- 當天再走進地界那一句改成「今天說過先不打某某了」。生存之道〈封豨〉「大魔王的規矩」開頭加一句先見玄武（中英日）。
- 試玩沒有玄武，玄武那幾個方法剪掉（`cut.mjs` 的 `BLANK_FNS`）；「下一步」的紙籤試玩也有。
- **測試**：多三項（鈕不用捲就點得到：電腦、兩種手機、手機直拿 × 中英日；先見玄武：繁英日從登岸到門口、存檔、見過就停；「下一步」的紙籤：兩種手機、平板、電腦）。`g.xuanOn`、`g.nextSayOn` 給測試關。「教一遍」改成照畫面上的字等：那一步開口要了才按、讀到了才放。
- 補穩一項測試：量題字壓到觸控鈕多少的那一項（v0.9.199），量的途中有獸走到旁邊時會偏高（題字先讓開獸，是原本就定的取捨），改成每量一格先清掉附近的獸。
- 測試結果：第一章全套 2331 項（1941＋227＋87＋54＋22）全過、零錯誤；試玩 39＋34、桌面版 37。題字壓鈕的那一份補穩後重跑過。
- `GAME_VER` v0.9.235。

## v0.10.156 合第一章 v0.9.235：先去見玄武（`docs/DAILY.md`〈三百一十〉）
- 內容見上一節。紙背裡不說「先去見玄武」；紙背的「下一步」在手機上也走同一張紙籤。
- 測試結果：主線全套 2556 項（2143＋228＋92＋56＋37）全過、零錯誤；沒有第二章的 23、試玩 39＋34、桌面版 39、Steam 模擬 16。
- `GAME_VER` v0.10.156。

## v0.9.236 作物字一組一組長（使用者 2027-01-02「种植物随着时间一部分一部分笔画画完的这个过程，有些笔画需要优化顺序，目前显得有点乱，一个字可以拆分成不同笔画组而不必须是一笔一笔写完」，`docs/DAILY.md`〈三百一十一〉；合進 `main` 是 v0.10.157）
- **亂在哪裡**：苗、秀照標準筆順一筆一筆露出來（稻、稷十五筆），中間大半是殘缺的樣子；遮罩是沿中線刷的粗筆，會刷到旁邊還沒輪到的筆畫，露出一小截一小截的碎墨。
- **四組**（`glyphs.js` 的 `STROKE_PARTS`）：稻＝丿一丨、禾、爫、臼；黍＝丿一丨、禾、人、氺；稷＝丿一丨、禾、田、八夊；麥＝十、兩個人、撇捺、夊；菽＝艹、上、小、又。苗長前兩組、秀長後兩組，換成秀的那天一定換組，熟了寫全。
- **先淡後濃**：剛長的那一組分三階由淡轉濃（`render.js` 的 `PART_TONE`），一季十一步，兩三天看得到一點變化；最後一組只到半濃，熟了才寫滿（`world.js` 的 `cropStep()`、`cropEar()`；麥過冬，秀只有小滿前那一個節氣）。
- **沒有碎墨**：字上每一點墨歸給離它最近的那一組（`partMask()`，只看中線、算一次留著），交叉的地方長到的那一筆照樣寫全。中線描準了幾條（黍、麥的直筆，菽的上）。
- **角上的小字**：快熟、最後一組長出來時拿掉「秀」，那時字認得出來了，小字會壓在上面。
- **簡體的麥**：寫「麦」，也分四組長（原本簡體只寫「苗」「秀」，角上小字寫麦）。
- 生存之道那一條改寫（中英日）：「作物字一組一組長」。數值、長的日數都沒有動。
- **測試**：多一項（六個字各四步數碎墨、每一步都多一截、濃淡、一天一天只進不退、野田與麥、簡體）；v0.9.21 那一項照新的畫法改。
- 測試結果：第一章全套 2332 項（1942＋227＋87＋54＋22）全過、零錯誤；試玩 39＋34、桌面版 37。作物字那兩項的測試修過兩處（畫出來的位置沒對回人身上，鏡頭在遠處沒畫到田；麥的抽穗寫死了比例，改成一年裡八個下種日各走一遍），遊戲的程式沒有動，前半重跑過。
- `GAME_VER` v0.9.236。

## v0.10.157 合第一章 v0.9.236：作物字一組一組長（使用者 2027-01-02，`docs/DAILY.md`〈三百一十一〉）
- 合進第一章 v0.9.236（上一節）：苗、秀分四組部件長出來，新長的先淡後濃，不再露出碎墨；簡體的麥寫「麦」也分四組。
- 紙背沒有作物，第二章的程式沒有動。
- 測試結果：主線全套 2557 項（2144＋228＋92＋56＋37）全過、零錯誤；沒有第二章的 23、試玩 39＋34、桌面版 39、Steam 模擬 16。
- `GAME_VER` v0.10.157。

## v0.9.237 觀星的操作說明看得清（拍各語言商店截圖時看到的；合進 `main` 是 v0.10.158）
- 抬頭觀星時底下那一排操作說明（`#gazebar`），底色只有五成濃，後面的星名透上來跟說明疊在一起，英文字多、最明顯。底色調到九成三，字看得清，說明的位置與內容都沒有動。
- 測試結果：第一章全套 2332 項（1942＋227＋87＋54＋22）全過、零錯誤；試玩 39＋34、桌面版 37。
- `GAME_VER` v0.9.237。

## v0.10.158 合第一章 v0.9.237：觀星的操作說明看得清
- 合進第一章 v0.9.237（上一節）。第二章的程式沒有動。
- 測試結果：主線全套 2557 項（2144＋228＋92＋56＋37）全過、零錯誤；沒有第二章的 23、試玩 39＋34、桌面版 39、Steam 模擬 16。血條的火那一項第一次沒過（同時在錄影，掉血那半秒抓到的畫面太少），機器空下來單獨重跑全過。
- `GAME_VER` v0.10.158。

## v0.9.238 環裡的名字照實際寬度縮（剪各語言預告時看到的；2027-01-02；合進 `main` 是 v0.10.159）

- 電腦版大魔王血條的環：英文的 Gonggong 太寬，頭尾兩個字母壓在環的墨邊上。原因是 `noteParts()` 估字寬時，一個英文字母一律當 0.56 個字寬，G、o、g 這種圓字母比這寬，估小了。改成用畫布照字型實際量（`measureText`），名字連同高度都落在墨邊裡面；照舊不小於 14 點、不大於 23 點。
- 一行放不下的（Gonggong’s shadow 這類影子的名字）照舊折成兩行，字級改照最長的那個詞算，比原本大一點（14 → 15–17 點）。
- 量過（字的四角離圓心最遠到半徑的幾成，墨邊從七成六起）：Gonggong 88 → 73、Dafeng 78 → 75；中文、日文的名字一點沒變。手機版是一條、不是環，不受影響。
- 冒煙測試：原本的環只拿封豨（Fengxi）量，所以沒抓到；加一項，四隻大魔王與四個影子的名字、三種語言、100% 與 130% 都放進環裡量。
- 測試結果：第一章全套 2333 項（1942＋227＋87＋55＋22）全過、零錯誤；試玩 39＋34、桌面版 37。
- `GAME_VER` v0.9.238。

## v0.10.159 合第一章 v0.9.238：環裡的名字照實際寬度縮

- 合進第一章 v0.9.238（上一節）。紙背的窮奇、檮杌、饕餮、渾敦、后土也用同一個環、同一個算法。第二章的程式沒有動。
- 測試結果：主線全套 2558 項（2144＋228＋92＋57＋37）全過、零錯誤；沒有第二章的 23、試玩 39＋34、桌面版 39、Steam 模擬 16。紙背五個魔王的名字另外放進環裡量過，最遠到半徑的六成八。
- `GAME_VER` v0.10.159。

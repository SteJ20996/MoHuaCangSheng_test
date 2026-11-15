# 成就清單（Steamworks 後台照這張表填）

由 `scripts/make-ach-icons.mjs` 從 `src/ach.js` 產生，不要手改；改了 `src/ach.js` 就重跑。API 名定了就別改（改了玩家已經拿到的會對不上）。

共 52 條（Valve 對還沒建立信任的新遊戲上限 100 條）。圖示在 `assets/achievements/`：`<API名>.png` 拿到的、`<API名>_locked.png` 還沒拿到的，都是 256×256 PNG。

**隱藏成就的提示（v0.9.59 使用者定；v0.9.60 改）**：Steam 的 Hidden 一勾，解鎖前什麼都不顯示；不勾的話名字與說明解鎖前就看得到。`FU`（服了？服了！）的名字看不出條件，所以**不勾 Hidden**、說明欄填遊戲裡那句提示（表上「說明」那欄就是要填的字；真正的條件寫在「遊戲裡解鎖後」，不填進 Steam；說明只有一欄，拿到以後照舊是那句提示）。`LOCUST`（飛蝗）、`BOLT`（雷擊不死）的名字本身就說了答案，**照舊勾 Hidden**、說明欄填真正的條件，提示只在遊戲裡看得到。

| # | API 名 | 繁中 | 簡中 | 英文 | 隱藏 | 試玩拿得到 |
|---|---|---|---|---|---|---|
| 1 | `DAWN` | **破曉**：活過第一夜，看見第二日的天亮。 | **破晓**：活过第一夜，看见第二日的天亮。 | **Daybreak**: Live through the first night and see the next dawn. |  | ○ |
| 2 | `CRAFT` | **始作**：在製作欄做出第一樣東西。 | **始作**：在制作栏做出第一样东西。 | **First Making**: Craft your first item. |  | ○ |
| 3 | `FIRE` | **舉火**：在灶裡（或鼎下）生起第一把火。 | **举火**：在灶里（或鼎下）生起第一把火。 | **Kindling**: Light your first fire in a stove or under a cauldron. |  | ○ |
| 4 | `SHELTER` | **容膝**：睡在磚、甓、門、窗圍起來、三十八格以內的屋裡。「審容膝之易安。」 | **容膝**：睡在砖、甓、门、窗围起来、三十八格以内的屋里。「审容膝之易安。」 | **Room Enough**: Sleep in a room of at most 38 tiles walled in with bricks, fired bricks, doors and windows. |  | ○ |
| 5 | `GHOST` | **燭幽**：讓一隻魄在地上的燈火裡煙滅。 | **烛幽**：让一只魄在地上的灯火里烟灭。 | **Light in the Dark**: Let a wraith burn away in a lamp or fire on the ground. |  | ○ |
| 6 | `NIGHT13` | **待旦**：熬過魄來的頭一夜，看見天亮（逍遙第十八、初履第十五、人間第十二、宗師第九夜）。 | **待旦**：熬过魄来的头一夜，看见天亮（逍遥第十八、初履第十五、人间第十二、宗师第九夜）。 | **Waiting for Dawn**: Survive the first night the wraiths walk and see the dawn (night 18, 15, 12 or 9, from Carefree to Grandmaster). |  | ○ |
| 7 | `EAGLE` | **臂鷹**：馴服一隻鷹。 | **臂鹰**：驯服一只鹰。 | **Eagle on the Arm**: Tame an eagle. |  | ○ |
| 8 | `REVIVE` | **魂兮歸來**：頭一回死了又活過來。 | **魂兮归来**：头一回死了又活过来。 | **Soul, Come Back**: Die for the first time and rise again. |  | ○ |
| 9 | `ANGLE` | **垂綸**：用釣竿釣上一條魚。 | **垂纶**：用钓竿钓上一条鱼。 | **Casting the Line**: Catch a fish with a rod. |  | ○ |
| 10 | `HARVEST` | **稼穡**：收成一畦自己種下的穀。 | **稼穑**：收成一畦自己种下的谷。 | **Sowing and Reaping**: Harvest grain you planted yourself. |  |  |
| 11 | `HARMONY` | **調和**：吃一頓調和的飯：五穀的菜，配一樣配菜。 | **调和**：吃一顿调和的饭：五谷的菜，配一样配菜。 | **In Harmony**: Eat a harmonised meal: a grain dish with a side dish. |  | ○ |
| 12 | `KILN` | **埏埴**：在窯裡燒成第一件陶器。「埏埴以為器。」 | **埏埴**：在窑里烧成第一件陶器。「埏埴以为器。」 | **Shaping Clay**: Fire your first pottery in a kiln. |  | ○ |
| 13 | `CAT` | **狸奴**：一隻狸肯留下來，守你的田。 | **狸奴**：一只狸肯留下来，守你的田。 | **A Cat for the Fields**: A wildcat agrees to stay and guard your fields. |  |  |
| 14 | `HOME` | **安居**：睡在一間居裡：三十八格以內的屋子，屋裡有床、有灶、有櫃或甕。 | **安居**：睡在一间居里：三十八格以内的屋子，屋里有床、有灶、有柜或瓮。 | **Settled**: Sleep in a proper home: a room of at most 38 tiles with a bed, a stove and a chest or storage jar. |  | ○ |
| 15 | `PLAQUE` | **題匾**：在自己屋子的門上掛一塊匾。 | **题匾**：在自己屋子的门上挂一块匾。 | **Naming the Hall**: Hang a plaque over the door of your house. |  | ○ |
| 16 | `READ` | **晴耕雨讀**：雨雪天或冬夜，在屋裡燈下讀書。 | **晴耕雨读**：雨雪天或冬夜，在屋里灯下读书。 | **Plough by Sun, Read by Rain**: Read by lamplight indoors on a day of rain or snow, or a winter night. |  | ○ |
| 17 | `PILL` | **丹成**：在鼎裡煉成一顆丹。 | **丹成**：在鼎里炼成一颗丹。 | **The Elixir**: Refine an elixir in the cauldron. |  | ○ |
| 18 | `SHIP` | **刳木為舟**：造一艘船，放下水。 | **刳木为舟**：造一艘船，放下水。 | **Hollowing Wood for a Boat**: Build a boat and put it in the water. |  |  |
| 19 | `ISLE` | **乘桴**：登上本島以外、有名字的陸塊（四百格以上；地界的島、無名的孤嶼不算）。「乘桴浮于海。」 | **乘桴**：登上本岛以外、有名字的陆块（四百格以上；地界的岛、无名的孤屿不算）。「乘桴浮于海。」 | **Afloat on a Raft**: Set foot on a named landmass beyond your home island (400 tiles or more; territory islands and nameless islets do not count). |  |  |
| 20 | `TOTEM` | **山海衣**：穿上山海衣：膽氣十六重、五件衣甲穿齊、至少一件鎢鋼。 | **山海衣**：穿上山海衣：胆气十六重、五件衣甲穿齐、至少一件钨钢。 | **Raiment of Mountains and Seas**: Wear the Raiment: courage tier 16, all five pieces worn, at least one of tungsten steel. |  |  |
| 21 | `GOD` | **神兵**：鑄成一件神兵。 | **神兵**：铸成一件神兵。 | **Divine Weapon**: Forge a divine weapon. |  |  |
| 22 | `GATES` | **通衢**：點亮十處傳送點。 | **通衢**：点亮十处传送点。 | **Crossroads**: Light ten waypoints. |  |  |
| 23 | `ZONES` | **八荒**：到過紙上八處地界。有大魔王的四處要應戰、走進去才算；不周山要先集齊三個魂環。 | **八荒**：到过纸上八处地界。有大魔王的四处要应战、走进去才算；不周山要先集齐三个魂环。 | **The Eight Wilds**: Reach all eight territories on the paper. The four great demons’ territories count only once you accept the fight and step in; Buzhou Mountain also needs all three soul rings first. |  |  |
| 24 | `REGIONS` | **五方**：走過大漠、火山、川原、雪原、青野。 | **五方**：走过大漠、火山、川原、雪原、青野。 | **Five Quarters**: Walk through desert, volcano, river plain, snowfield and green wild. |  |  |
| 25 | `SHEN` | **破蜃樓**：斃一頭蜃。 | **破蜃楼**：毙一头蜃。 | **Mirage Breaker**: Slay a Shen, the mirage-breathing clam of the deep. |  |  |
| 26 | `TOOTH` | **誅鑿齒**：斃一隻鑿齒。「誅鑿齒於疇華之野。」 | **诛凿齿**：毙一只凿齿。「诛凿齿于畴华之野。」 | **Chisel-Tooth Slain**: Slay a Zaochi. |  |  |
| 27 | `HARPY` | **落蠱雕**：斃一隻蠱雕。 | **落蛊雕**：毙一只蛊雕。 | **Gudiao Downed**: Bring down a Gudiao. |  |  |
| 28 | `BIFANG` | **止訛火**：斃一隻畢方。 | **止讹火**：毙一只毕方。 | **False Fire Quenched**: Slay a Bifang. |  |  |
| 29 | `CODEX` | **博物**：魔物誌十二張全部翻開。 | **博物**：魔物志十二张全部翻开。 | **Natural History**: Fill all twelve pages of the Bestiary. |  |  |
| 30 | `AZURE` | **龍魂**：帶著蜃珠，向東海青龍求教。 | **龙魂**：带着蜃珠，向东海青龙求教。 | **Dragon Soul**: Bring a mirage pearl and learn from the Azure Dragon of the East Sea. |  |  |
| 31 | `TIGER` | **虎魄**：帶著虎符，向白虎求教。 | **虎魄**：带着虎符，向白虎求教。 | **Tiger Spirit**: Bring a tiger tally and learn from the White Tiger. |  |  |
| 32 | `PHOENIX` | **鳳翎**：帶著朱羽，向朱雀求教。 | **凤翎**：带着朱羽，向朱雀求教。 | **Phoenix Plume**: Bring a vermilion plume and learn from the Vermilion Bird. |  |  |
| 33 | `XUAN` | **惜字**：見到玄武，惜字亭立了起來。 | **惜字**：见到玄武，惜字亭立了起来。 | **Cherish the Written Word**: Meet the Black Tortoise; the Pavilion of Cherished Words rises. |  |  |
| 34 | `WISH` | **許願**：在惜字亭許一個願。 | **许愿**：在惜字亭许一个愿。 | **A Vow**: Make a vow at the pavilion. |  |  |
| 35 | `JING` | **取經**：從影子身上取到一卷經。 | **取经**：从影子身上取到一卷经。 | **The Scroll**: Win a scroll from a shadow. |  |  |
| 36 | `FENGXI` | **禽封豨**：斃封豨。「禽封豨於桑林。」 | **禽封豨**：毙封豨。「禽封豨于桑林。」 | **The Great Boar Taken**: Defeat Fengxi in the Mulberry Forest. |  |  |
| 37 | `XIUSHE` | **斷修蛇**：斃修蛇。「斷修蛇於洞庭。」 | **断修蛇**：毙修蛇。「断修蛇于洞庭。」 | **The Long Serpent Severed**: Defeat Xiushe at Dongting. |  |  |
| 38 | `DAFENG` | **繳大風**：斃大風。「繳大風於青丘之澤。」 | **缴大风**：毙大风。「缴大风于青丘之泽。」 | **The Great Wind Bound**: Defeat Dafeng over the marsh of Qingqiu. |  |  |
| 39 | `SOLO` | **獨力**：不靠神獸護駕，斃一隻大魔王。 | **独力**：不靠神兽护驾，毙一只大魔王。 | **Alone**: Defeat a great demon without help from a guardian beast. |  |  |
| 40 | `NOJING` | **無經**：沒拿牠的經卷，斃一隻大魔王。這一層加成不會消：往後的大魔王與共工都更強。 | **无经**：没拿牠的经卷，毙一只大魔王。这一层加成不会消：往后的大魔王与共工都更强。 | **Without Scripture**: Defeat a great demon without its scroll. The extra strength this adds never fades: every later great demon, and Gonggong, will be stronger. |  |  |
| 41 | `GONG` | **立四極**：斃共工。「斷鼇足以立四極。」 | **立四极**：毙共工。「断鼇足以立四极。」 | **Setting Up the Four Pillars**: Defeat Gonggong. |  |  |
| 42 | `MASTER` | **擎天**：在宗師難度斃共工。 | **擎天**：在宗师难度毙共工。 | **Holding Up the Sky**: Defeat Gonggong on Grandmaster difficulty. |  |  |
| 43 | `REDEEM` | **還願**：斃了共工，回惜字亭還願。 | **还愿**：毙了共工，回惜字亭还愿。 | **Vow Fulfilled**: After defeating Gonggong, return to the pavilion and fulfil your vow. |  |  |
| 44 | `FISHLOG` | **山海魚譜**：釣齊《山海經》的七種魚：何羅、鰼鰼、冉遺、鯥、赤鱬、文鰩、陵魚。 | **山海鱼谱**：钓齐《山海经》的七种鱼：何罗、鳛鳛、冉遗、鯥、赤鱬、文鳐、陵鱼。 | **Classic of Fishes**: Catch all seven fishes of the Classic of Mountains and Seas: Heluo, Xixi, Ranyi, Lu, Chiru, Wenyao and Ling. |  |  |
| 45 | `WUHOU` | **七十二候**：物候冊的七十二候都記上。 | **七十二候**：物候册的七十二候都记上。 | **Seventy-Two Pentads**: Fill in all 72 pentads in the Almanac’s nature log. |  |  |
| 46 | `XIU` | **二十八宿**：抬頭觀星，記齊二十八宿。 | **二十八宿**：擡头观星，记齐二十八宿。 | **Twenty-Eight Mansions**: Record all 28 lunar mansions by stargazing. |  |  |
| 47 | `TUNAN` | **圖南**：看著北冥的鯤化而為鵬。 | **图南**：看着北冥的鲲化而为鹏。 | **Bound for the South**: Watch the Kun of the Northern Darkness become the Peng. |  |  |
| 48 | `FUYAO` | **扶搖**：乘鵬從北冥飛到南冥。 | **扶摇**：乘鹏从北冥飞到南冥。 | **On the Whirlwind**: Ride the Peng from the Northern to the Southern Darkness. |  |  |
| 49 | `PEARL` | **泣珠**：得到鮫人的淚珠。 | **泣珠**：得到鲛人的泪珠。 | **Pearl Tears**: Receive a pearl wept by the jiaoren. |  |  |
| 50 | `FU` | **服了？服了！**：第一章最難的一條。始終如一，不假外力。（遊戲裡解鎖後：從頭到尾宗師、誰也不靠，斃了共工。） | **服了？服了！**：第一章最难的一条。始终如一，不假外力。（遊戲裡解鎖後：从头到尾宗师、谁也不靠，毙了共工。） | **Convinced? Convinced!**: The hardest one in Chapter One. Hold the course, and lean on nothing.（遊戲裡解鎖後：From first day to last on Grandmaster, relying on no one, defeat Gonggong.） | 不勾（遊戲裡隱藏，Steam 上露提示） |  |
| 51 | `LOCUST` | **飛蝗**：雀打得太兇，招來一場蝗。 | **飞蝗**：雀打得太凶，招来一场蝗。 | **Locust Plague**: Shoot so many sparrows that locusts descend on your fields. | 是（遊戲裡的提示：螳螂捕蟬，黃雀在後。） |  |
| 52 | `BOLT` | **雷擊不死**：挨了一記落雷，還站著。 | **雷击不死**：挨了一记落雷，还站着。 | **Thunderstruck**: Get struck by lightning and live. | 是（遊戲裡的提示：天有不測風雲。） |  |

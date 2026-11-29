# 成就清單（Steamworks 後台照這張表填）

由 `scripts/make-ach-icons.mjs` 從 `src/ach.js` 產生，不要手改；改了 `src/ach.js` 就重跑。API 名定了就別改（改了玩家已經拿到的會對不上）。

共 70 條（Valve 對還沒建立信任的新遊戲上限 100 條）。圖示在 `assets/achievements/`：`<API名>.png` 拿到的、`<API名>_locked.png` 還沒拿到的，都是 256×256 PNG。

**隱藏成就的提示（v0.9.59 使用者定；v0.9.60 改）**：Steam 的 Hidden 一勾，解鎖前什麼都不顯示；不勾的話名字與說明解鎖前就看得到。`FU`（服了？服了！）的名字看不出條件，所以**不勾 Hidden**、說明欄填遊戲裡那句提示（表上「說明」那欄就是要填的字；真正的條件寫在「遊戲裡解鎖後」，不填進 Steam；說明只有一欄，拿到以後照舊是那句提示）。`LOCUST`（飛蝗）、`BOLT`（雷擊不死）的名字本身就說了答案，**照舊勾 Hidden**、說明欄填真正的條件，提示只在遊戲裡看得到。

**日文欄（v0.9.93）**：日文介面做完、在 Steam 勾上日文以後，照「日文」那欄填 Japanese 的名字與說明；之前先空著。

| # | API 名 | 繁中 | 簡中 | 英文 | 日文 | 隱藏 | 試玩拿得到 |
|---|---|---|---|---|---|---|---|
| 1 | `DAWN` | **破曉**：活過第一夜，看見第二日的天亮。 | **破晓**：活过第一夜，看见第二日的天亮。 | **Daybreak**: Live through the first night and see the next dawn. | **破暁**：最初の夜を生き延び、二日目の夜明けを見る。 |  | ○ |
| 2 | `CRAFT` | **始作**：在製作欄做出第一樣東西。 | **始作**：在制作栏做出第一样东西。 | **First Making**: Craft your first item. | **始作**：製作欄で最初の一品を作る。 |  | ○ |
| 3 | `FIRE` | **舉火**：在灶裡（或鼎下）生起第一把火。 | **举火**：在灶里（或鼎下）生起第一把火。 | **Kindling**: Light your first fire in a stove or under a cauldron. | **挙火**：かまど（または鼎の下）に最初の火をおこす。 |  | ○ |
| 4 | `SHELTER` | **容膝**：睡在磚、甓、門、窗圍起來、三十八格以內的屋裡。「審容膝之易安。」 | **容膝**：睡在砖、甓、门、窗围起来、三十八格以内的屋里。「审容膝之易安。」 | **Room Enough**: Sleep in a room of at most 38 tiles walled in with bricks, fired bricks, doors and windows. | **容膝**：煉瓦・焼き煉瓦・扉・窓で囲まれた三十八マス以内の部屋で眠る。「膝を容るるの安んじ易きを審らかにす。」 |  | ○ |
| 5 | `GHOST` | **燭幽**：讓一隻魄在地上的燈火裡煙滅。 | **烛幽**：让一只魄在地上的灯火里烟灭。 | **Light in the Dark**: Let a wraith burn away in a lamp or fire on the ground. | **燭幽**：魄を一体、地面の灯火で消し去る。 |  | ○ |
| 6 | `NIGHT13` | **待旦**：熬過魄來的頭一夜，看見天亮（逍遙第十八、初履第十五、人間第十二、宗師第九夜）。 | **待旦**：熬过魄来的头一夜，看见天亮（逍遥第十八、初履第十五、人间第十二、宗师第九夜）。 | **Waiting for Dawn**: Survive the first night the wraiths walk and see the dawn (night 18, 15, 12 or 9, from Carefree to Grandmaster). | **待旦**：魄が来る最初の夜を越えて夜明けを見る（逍遥は十八、初履は十五、人間は十二、宗師は九夜目）。 |  | ○ |
| 7 | `EAGLE` | **臂鷹**：馴服一隻鷹。 | **臂鹰**：驯服一只鹰。 | **Eagle on the Arm**: Tame an eagle. | **臂鷹**：鷹を一羽手なずける。 |  |  |
| 8 | `REVIVE` | **魂兮歸來**：頭一回死了又活過來。 | **魂兮归来**：头一回死了又活过来。 | **Soul, Come Back**: Die for the first time and rise again. | **魂兮帰来**：初めて死んで、また生き返る。 |  | ○ |
| 9 | `ANGLE` | **垂綸**：用釣竿釣上一條魚。 | **垂纶**：用钓竿钓上一条鱼。 | **Casting the Line**: Catch a fish with a rod. | **垂綸**：釣り竿で魚を一匹釣り上げる。 |  | ○ |
| 10 | `HARVEST` | **稼穡**：收成一畦自己種下的穀。 | **稼穑**：收成一畦自己种下的谷。 | **Sowing and Reaping**: Harvest grain you planted yourself. | **稼穡**：自分で蒔いた穀物を一畝収穫する。 |  |  |
| 11 | `HARMONY` | **調和**：吃一頓調和的飯：五穀的菜，配一樣配菜。 | **调和**：吃一顿调和的饭：五谷的菜，配一样配菜。 | **In Harmony**: Eat a harmonised meal: a grain dish with a side dish. | **調和**：調和の取れた食事をとる：五穀の料理に、副菜を一品添えて。 |  |  |
| 12 | `KILN` | **埏埴**：在窯裡燒成第一件陶器。「埏埴以為器。」 | **埏埴**：在窑里烧成第一件陶器。「埏埴以为器。」 | **Shaping Clay**: Fire your first pottery in a kiln. | **埏埴**：窯で初めて焼き物を焼き上げる。「埴を埏ねて以て器を為る。」 |  |  |
| 13 | `CAT` | **狸奴**：一隻狸肯留下來，守你的田。 | **狸奴**：一只狸肯留下来，守你的田。 | **A Cat for the Fields**: A wildcat agrees to stay and guard your fields. | **狸奴**：山猫が一匹居ついて、あなたの畑を守ってくれる。 |  |  |
| 14 | `HOME` | **安居**：睡在一間居裡：三十八格以內的屋子，屋裡有床、有灶、有櫃或甕。 | **安居**：睡在一间居里：三十八格以内的屋子，屋里有床、有灶、有柜或瓮。 | **Settled**: Sleep in a proper home: a room of at most 38 tiles with a bed, a stove and a chest or storage jar. | **安居**：居で眠る：三十八マス以内の家で、寝床とかまど、櫃か甕のあるもの。 |  | ○ |
| 15 | `PLAQUE` | **題匾**：在自己屋子的門上掛一塊匾。 | **题匾**：在自己屋子的门上挂一块匾。 | **Naming the Hall**: Hang a plaque over the door of your house. | **題匾**：自分の家の扉に扁額を掛ける。 |  |  |
| 16 | `READ` | **晴耕雨讀**：雨雪天或冬夜，在屋裡燈下讀書。 | **晴耕雨读**：雨雪天或冬夜，在屋里灯下读书。 | **Plough by Sun, Read by Rain**: Read by lamplight indoors on a day of rain or snow, or a winter night. | **晴耕雨読**：雨や雪の日、または冬の夜に、家の中の灯の下で書を読む。 |  | ○ |
| 17 | `PILL` | **丹成**：在鼎裡煉成一顆丹。 | **丹成**：在鼎里炼成一颗丹。 | **The Elixir**: Refine an elixir in the cauldron. | **丹成**：鼎で丹を一粒錬り上げる。 |  |  |
| 18 | `SHIP` | **刳木為舟**：造一艘船，放下水。 | **刳木为舟**：造一艘船，放下水。 | **Hollowing Wood for a Boat**: Build a boat and put it in the water. | **刳木為舟**：船を一艘造り、水に下ろす。 |  | ○ |
| 19 | `ISLE` | **乘桴**：登上本島以外、有名字的陸塊（夠大的陸地才有名字；地界的島、無名的孤嶼不算）。「乘桴浮于海。」 | **乘桴**：登上本岛以外、有名字的陆块（够大的陆地才有名字；地界的岛、无名的孤屿不算）。「乘桴浮于海。」 | **Afloat on a Raft**: Set foot on a named landmass beyond your home island (only large lands have names; territory islands and nameless islets do not count). | **乗桴**：本島の外の、名のある陸塊（名があるのは大きな陸だけ。地界の島や名もない孤島は数えない）に上陸する。「桴に乗りて海に浮かばん。」 |  | ○ |
| 20 | `TOTEM` | **山海衣**：穿上山海衣：膽氣十六重、五件衣甲穿齊、至少一件鎢鋼。 | **山海衣**：穿上山海衣：胆气十六重、五件衣甲穿齐、至少一件钨钢。 | **Raiment of Mountains and Seas**: Wear the Raiment: courage tier 16, all five pieces worn, at least one of tungsten steel. | **山海衣**：山海衣をまとう：胆力十六段、五つの装備をそろえ、うち一つ以上がタングステン鋼。 |  |  |
| 21 | `GOD` | **神兵**：鑄成一件神兵。 | **神兵**：铸成一件神兵。 | **Divine Weapon**: Forge a divine weapon. | **神兵**：神兵を一振り鋳る。 |  |  |
| 22 | `GATES` | **通衢**：點亮十處傳送點。 | **通衢**：点亮十处传送点。 | **Crossroads**: Light ten waypoints. | **通衢**：転送点を十か所灯す。 |  |  |
| 23 | `ZONES` | **八荒**：到過紙上八處地界。有大魔王的四處要應戰、走進去才算；不周山要先集齊三個魂環。 | **八荒**：到过纸上八处地界。有大魔王的四处要应战、走进去才算；不周山要先集齐三个魂环。 | **The Eight Wilds**: Reach all eight territories on the paper. The four great demons’ territories count only once you accept the fight and step in; Buzhou Mountain also needs all three soul rings first. | **八荒**：紙の上の八つの地界を訪れる。大魔王のいる四か所は戦いに応じて入って初めて数える。不周山は先に魂環を三つそろえること。 |  |  |
| 24 | `REGIONS` | **五方**：走過大漠、火山、川原、雪原、青野。 | **五方**：走过大漠、火山、川原、雪原、青野。 | **Five Quarters**: Walk through desert, volcano, river plain, snowfield and green wild. | **五方**：大漠・火山・川原・雪原・青野を歩く。 |  |  |
| 25 | `SHEN` | **破蜃樓**：斃一頭蜃。 | **破蜃楼**：毙一头蜃。 | **Mirage Breaker**: Slay a Shen, the mirage-breathing clam of the deep. | **破蜃楼**：蜃を一頭倒す。 |  |  |
| 26 | `TOOTH` | **誅鑿齒**：斃一隻鑿齒。「誅鑿齒於疇華之野。」 | **诛凿齿**：毙一只凿齿。「诛凿齿于畴华之野。」 | **Chisel-Tooth Slain**: Slay a Zaochi. | **誅鑿歯**：鑿歯を一体倒す。「鑿歯を疇華の野に誅す。」 |  |  |
| 27 | `HARPY` | **落蠱雕**：斃一隻蠱雕。 | **落蛊雕**：毙一只蛊雕。 | **Gudiao Downed**: Bring down a Gudiao. | **落蠱雕**：蠱雕を一羽倒す。 |  |  |
| 28 | `BIFANG` | **止訛火**：斃一隻畢方。 | **止讹火**：毙一只毕方。 | **False Fire Quenched**: Slay a Bifang. | **止訛火**：畢方を一羽倒す。 |  |  |
| 29 | `CODEX` | **博物**：魔物誌十二張全部翻開。 | **博物**：魔物志十二张全部翻开。 | **Natural History**: Fill all twelve pages of the Bestiary. | **博物**：魔物誌の十二枚をすべてめくる。 |  |  |
| 30 | `AZURE` | **龍魂**：帶著蜃珠，向東海青龍求教。 | **龙魂**：带着蜃珠，向东海青龙求教。 | **Dragon Soul**: Bring a mirage pearl and learn from the Azure Dragon of the East Sea. | **竜魂**：蜃珠を携え、東海の青龍に教えを乞う。 |  |  |
| 31 | `TIGER` | **虎魄**：帶著虎符，向白虎求教。 | **虎魄**：带着虎符，向白虎求教。 | **Tiger Spirit**: Bring a tiger tally and learn from the White Tiger. | **虎魄**：虎符を携え、白虎に教えを乞う。 |  |  |
| 32 | `PHOENIX` | **鳳翎**：帶著朱羽，向朱雀求教。 | **凤翎**：带着朱羽，向朱雀求教。 | **Phoenix Plume**: Bring a vermilion plume and learn from the Vermilion Bird. | **鳳翎**：朱羽を携え、朱雀に教えを乞う。 |  |  |
| 33 | `XUAN` | **惜字**：見到玄武，惜字亭立了起來。 | **惜字**：见到玄武，惜字亭立了起来。 | **Cherish the Written Word**: Meet the Black Tortoise; the Pavilion of Cherished Words rises. | **惜字**：玄武に会い、惜字亭が建つ。 |  |  |
| 34 | `WISH` | **許願**：在惜字亭許一個願。 | **许愿**：在惜字亭许一个愿。 | **A Vow**: Make a vow at the pavilion. | **許願**：惜字亭で願をかける。 |  |  |
| 35 | `JING` | **取經**：從影子身上取到一卷經。 | **取经**：从影子身上取到一卷经。 | **The Scroll**: Win a scroll from a shadow. | **取経**：影から経を一巻取る。 |  |  |
| 36 | `FENGXI` | **禽封豨**：斃封豨。「禽封豨於桑林。」 | **禽封豨**：毙封豨。「禽封豨于桑林。」 | **The Great Boar Taken**: Defeat Fengxi in the Mulberry Forest. | **禽封豨**：封豨を倒す。「封豨を桑林に禽にす。」 |  |  |
| 37 | `XIUSHE` | **斷修蛇**：斃修蛇。「斷修蛇於洞庭。」 | **断修蛇**：毙修蛇。「断修蛇于洞庭。」 | **The Long Serpent Severed**: Defeat Xiushe at Dongting. | **断修蛇**：修蛇を倒す。「修蛇を洞庭に断つ。」 |  |  |
| 38 | `DAFENG` | **繳大風**：斃大風。「繳大風於青丘之澤。」 | **缴大风**：毙大风。「缴大风于青丘之泽。」 | **The Great Wind Bound**: Defeat Dafeng over the marsh of Qingqiu. | **繳大風**：大風を倒す。「大風を青丘の沢に繳す。」 |  |  |
| 39 | `SOLO` | **獨力**：不靠神獸護駕，斃一隻大魔王。 | **独力**：不靠神兽护驾，毙一只大魔王。 | **Alone**: Defeat a great demon without help from a guardian beast. | **独力**：神獣の護りに頼らず、大魔王を一体倒す。 |  |  |
| 40 | `NOJING` | **無經**：沒拿牠的經卷，斃一隻大魔王。這一層加成不會消：往後的大魔王與共工都更強。 | **无经**：没拿牠的经卷，毙一只大魔王。这一层加成不会消：往后的大魔王与共工都更强。 | **Without Scripture**: Defeat a great demon without its scroll. The extra strength this adds never fades: every later great demon, and Gonggong, will be stronger. | **無経**：その経巻を持たずに大魔王を一体倒す。この一層の強化は消えない：この先の大魔王と共工がみな強くなる。 |  |  |
| 41 | `GONG` | **立四極**：斃共工。「斷鼇足以立四極。」 | **立四极**：毙共工。「断鼇足以立四极。」 | **Setting Up the Four Pillars**: Defeat Gonggong. | **立四極**：共工を倒す。「鼇の足を断ちて以て四極を立つ。」 |  |  |
| 42 | `MASTER` | **擎天**：在宗師難度斃共工。 | **擎天**：在宗师难度毙共工。 | **Holding Up the Sky**: Defeat Gonggong on Grandmaster difficulty. | **擎天**：宗師で共工を倒す。 |  |  |
| 43 | `REDEEM` | **還願**：斃了共工，回惜字亭還願。 | **还愿**：毙了共工，回惜字亭还愿。 | **Vow Fulfilled**: After defeating Gonggong, return to the pavilion and fulfil your vow. | **願ほどき**：共工を倒し、惜字亭に戻って願をほどく。 |  |  |
| 44 | `FISHLOG` | **山海魚譜**：釣齊《山海經》的七種魚：何羅、鰼鰼、冉遺、鯥、赤鱬、文鰩、陵魚。 | **山海鱼谱**：钓齐《山海经》的七种鱼：何罗、鳛鳛、冉遗、鯥、赤鱬、文鳐、陵鱼。 | **Classic of Fishes**: Catch all seven fishes of the Classic of Mountains and Seas: Heluo, Xixi, Ranyi, Lu, Chiru, Wenyao and Ling. | **山海魚譜**：《山海経》の七種の魚を釣りそろえる：何羅・鰼鰼・冉遺・鯥・赤鱬・文鰩・陵魚。 |  |  |
| 45 | `WUHOU` | **七十二候**：物候冊的七十二候都記上。 | **七十二候**：物候册的七十二候都记上。 | **Seventy-Two Pentads**: Fill in all 72 pentads in the Almanac’s nature log. | **七十二候**：物候帳に七十二候をすべて記す。 |  |  |
| 46 | `XIU` | **二十八宿**：抬頭觀星，記齊二十八宿。 | **二十八宿**：擡头观星，记齐二十八宿。 | **Twenty-Eight Mansions**: Record all 28 lunar mansions by stargazing. | **二十八宿**：空を見上げて二十八宿をすべて記す。 |  |  |
| 47 | `TUNAN` | **圖南**：看著北冥的鯤化而為鵬。 | **图南**：看着北冥的鲲化而为鹏。 | **Bound for the South**: Watch the Kun of the Northern Darkness become the Peng. | **図南**：北冥の鯤が化して鵬となるのを見届ける。 |  |  |
| 48 | `FUYAO` | **扶搖**：乘鵬從北冥飛到南冥。 | **扶摇**：乘鹏从北冥飞到南冥。 | **On the Whirlwind**: Ride the Peng from the Northern to the Southern Darkness. | **扶揺**：鵬に乗って北冥から南冥へ飛ぶ。 |  |  |
| 49 | `PEARL` | **泣珠**：得到鮫人的淚珠。 | **泣珠**：得到鲛人的泪珠。 | **Pearl Tears**: Receive a pearl wept by the jiaoren. | **泣珠**：鮫人の涙の珠を得る。 |  |  |
| 50 | `FU` | **服了？服了！**：第一章最難的一條。始終如一，不假外力。（遊戲裡解鎖後：從頭到尾宗師、誰也不靠，斃了共工。） | **服了？服了！**：第一章最难的一条。始终如一，不假外力。（遊戲裡解鎖後：从头到尾宗师、谁也不靠，毙了共工。） | **Convinced? Convinced!**: The hardest one in Chapter One. Hold the course, and lean on nothing.（遊戲裡解鎖後：From first day to last on Grandmaster, relying on no one, defeat Gonggong.） | **参った？参った！**：第一章でいちばん難しい一条。始めから終わりまで、外の力を借りずに。（遊戲裡解鎖後：最初から最後まで宗師、誰にも頼らず共工を倒す。） | 不勾（遊戲裡隱藏，Steam 上露提示） |  |
| 51 | `LOCUST` | **飛蝗**：雀打得太兇，招來一場蝗。 | **飞蝗**：雀打得太凶，招来一场蝗。 | **Locust Plague**: Shoot so many sparrows that locusts descend on your fields. | **飛蝗**：雀を打ちすぎて、蝗の群れを招く。 | 是（遊戲裡的提示：螳螂捕蟬，黃雀在後。） |  |
| 52 | `BOLT` | **雷擊不死**：挨了一記落雷，還站著。 | **雷击不死**：挨了一记落雷，还站着。 | **Thunderstruck**: Get struck by lightning and live. | **雷撃不死**：落雷を一発くらって、なお立っている。 | 是（遊戲裡的提示：天有不測風雲。） |  |
| 53 | `YD_DOWN` | **幽都**：順著地維下到紙背。 | **幽都**：顺着地维下到纸背。 | **Youdu**: Climb down the cord of the earth to the back of the paper. | **幽都**：地維を伝って紙の裏へ下りる。 |  |  |
| 54 | `YD_TUBO` | **伏土伯**：斃一隻守門的土伯。〈招魂〉「土伯九約」。 | **伏土伯**：毙一只守门的土伯。〈招魂〉「土伯九约」。 | **The Earl Brought Down**: Slay a Tubo that keeps a root gate. “The Earl of the Earth, nine-coiled” (Summons of the Soul). | **伏土伯**：根の門を守る土伯を一体倒す。〈招魂〉「土伯九約」。 |  |  |
| 55 | `YD_ROOT` | **根路**：順著若木的根，從一處根下到另一處根下。 | **根路**：顺着若木的根，从一处根下到另一处根下。 | **The Root Road**: Travel along the Ruomu’s roots from one root to another. | **根の路**：若木の根をつたって、ある根の下から別の根の下へ移る。 |  |  |
| 56 | `YD_KNOT` | **繫維**：在紙背繫上第一條維。 | **系维**：在纸背系上第一条维。 | **A Cord Tied**: Tie your first cord on the back of the paper. | **維を結ぶ**：紙の裏で最初の維を結ぶ。 |  |  |
| 57 | `YD_KNOTS` | **斡維**：繫上東北、西南、東南三條維。〈天問〉「斡維焉繫？」 | **斡维**：系上东北、西南、东南三条维。〈天问〉「斡维焉系？」 | **Where Are the Cords Tied?**: Tie the northeast, southwest and southeast cords. “Where are the turning cords tied?” (Tianwen) | **斡維**：北東・南西・南東の三本の維を結ぶ。〈天問〉「斡維焉くにか繫る」。 |  |  |
| 58 | `YD_TREE` | **長明**：種成第一株長明株。 | **长明**：种成第一株长明株。 | **Ever-Bright**: Grow your first ever-bright tree. | **長明**：最初の長明株を育て上げる。 |  |  |
| 59 | `YD_TREES` | **四隅皆明**：紙背四角的長明株都長成。 | **四隅皆明**：纸背四角的长明株都长成。 | **Four Corners Alight**: Grow ever-bright trees at all four corners of the back of the paper. | **四隅皆明**：紙の裏の四隅すべてに長明株を育て上げる。 |  |  |
| 60 | `YD_YEMING` | **數日子的人**：替噎鳴辦完他託的四件事。 | **数日子的人**：替噎鸣办完他托的四件事。 | **The One Who Counts the Days**: Do all four favours Yeming asks of you. | **日を数える者**：噎鳴に頼まれた四つのことをすべて果たす。 |  |  |
| 61 | `YD_BAODE` | **報德**：挪開石頭，放了石下的玄狐。 | **报德**：挪开石头，放了石下的玄狐。 | **Repaid Virtue**: Shift the stone and free the black fox pinned beneath it. | **報徳**：石をどけて、下敷きの玄狐を放す。 |  |  |
| 62 | `YD_TUO` | **拓**：用拓片讀出西南壁上的反字。 | **拓**：用拓片读出西南壁上的反字。 | **Rubbing**: Read the reversed words on the southwestern wall with a rubbing. | **拓**：拓片で南西の壁の裏返しの字を読む。 |  |  |
| 63 | `YD_TIDE` | **退潮**：東南退潮時，拾起漂來的東西。 | **退潮**：东南退潮时，拾起漂来的东西。 | **The Ebb**: At low tide in the southeast, pick up what drifted down. | **引き潮**：南東の引き潮に、漂ってきたものを拾う。 |  |  |
| 64 | `YD_QIONGQI` | **從首始**：斃了窮奇。〈海內北經〉「窮奇狀如虎，有翼，食人從首始」。 | **从首始**：毙了穷奇。〈海内北经〉「穷奇状如虎，有翼，食人从首始」。 | **From the Head First**: Slay Qiongqi. “Qiongqi is shaped like a tiger, winged; it eats people from the head first” (Classic of the Lands within the Seas: North). | **首より始む**：窮奇を倒す。〈海内北経〉「窮奇は状虎の如く、翼有り、人を食らふに首より始む」。 |  |  |
| 65 | `YD_TAOWU` | **頑嚚**：斃了檮杌。《左傳·文公十八年》「告之則頑，舍之則嚚」。 | **顽嚚**：毙了梼杌。《左传·文公十八年》「告之则顽，舍之则嚚」。 | **Stubborn and Bawling**: Slay Taowu. “Tell it and it is stubborn; leave it be and it bawls” (Zuo Zhuan, Duke Wen 18). | **頑嚚**：檮杌を倒す。《左伝・文公十八年》「之に告ぐれば則ち頑、之を舎けば則ち嚚」。 |  |  |
| 66 | `YD_TAOTIE` | **害及其身**：斃了饕餮。《呂氏春秋·先識》「食人未咽，害及其身」。 | **害及其身**：毙了饕餮。《吕氏春秋·先识》「食人未咽，害及其身」。 | **The Harm Reaches Its Own Body**: Slay Taotie. “It ate a man and before it could swallow, the harm reached its own body” (Lüshi Chunqiu, Foreknowledge). | **害其の身に及ぶ**：饕餮を倒す。《呂氏春秋・先識》「人を食らひて未だ咽まざるに、害其の身に及ぶ」。 |  |  |
| 67 | `YD_TOU` | **透**：讓光穿過紙：結局「透」。 | **透**：让光穿过纸：结局「透」。 | **Through**: Let the light through the paper: the ending “Through”. | **透**：光に紙を透させる：結末「透」。 | 是（遊戲裡的提示：紙薄的地方，光過得去。） |  |
| 68 | `YD_DUAN` | **斷**：剪斷四股繩：結局「斷」。 | **断**：剪断四股绳：结局「断」。 | **Severed**: Cut all four strands: the ending “Severed”. | **断**：四本の縄を断つ：結末「断」。 | 是（遊戲裡的提示：繩是能剪的。） |  |
| 69 | `YD_FAN` | **翻**：紙有兩面。（遊戲裡解鎖後：看著紙翻過去。） | **翻**：纸有两面。（遊戲裡解鎖後：看着纸翻过去。） | **Turned Over**: Paper has two sides.（遊戲裡解鎖後：Watch the paper turn over.） | **翻る**：紙には二つの面がある。（遊戲裡解鎖後：紙がめくれるのを見届ける。） | 不勾（遊戲裡隱藏，Steam 上露提示） |  |
| 70 | `YD_OMEN` | **不祥**：燕子跟著天時走。（遊戲裡解鎖後：在紙背殺了一隻燕。） | **不祥**：燕子跟着天时走。（遊戲裡解鎖後：在纸背杀了一只燕。） | **Ill Omen**: Swallows keep to the seasons.（遊戲裡解鎖後：Kill a swallow on the back of the paper.） | **不祥**：燕は天の時に従う。（遊戲裡解鎖後：紙の裏で燕を一羽殺す。） | 不勾（遊戲裡隱藏，Steam 上露提示） |  |

// 第二章的生存之道（v0.10.37，使用者：「生存之道要增加」；docs/DAILY.md〈一百八十八〉）
// 第二章載入時，把「紙背」一段插進三份生存之道（中英日一條對一條），放在「活下去」與「操作」之間：
//   本體的 index.html 不寫第二章的條目——沒有第二章的本體、試玩都看不到；網頁版（ch2Mode 'first'，到第一條若木的根為止）只插第一段有的那幾條。
// 由 game.js 在建生存之道的目錄以前呼叫 CH2_HELP.apply(Game.ch2Mode())（趕在 i18n.js 把頁面轉成簡體之前）；回傳專題的大類，game.js 接到 HELP_TOPICS 後面。
// 提要（HELP_GIST）照插進去以後的序號掛：插的位置在「操作」前面，後面只有操作、字型兩段（都不寫提要），所以本體原有的提要序號不必挪。
(function (root) {
  'use strict';
  // 每一條：first 網頁版也有；t 標題〔中, 英, 日〕；b 內文〔中, 英, 日〕（HTML，標題後面接的那一段）；g 提要〔中, 英, 日〕
  const ENTRIES = [
    // ---------- 第一段（網頁版也有） ----------
    { first: true,
      t: ['紙背', 'The back of the paper', '紙の裏'],
      b: ['天柱下的地縫，面向它按 <kbd>E</kbd>（問兩次）就順著地維下去；在紙背面向同一道縫按 <kbd>E</kbd> 上來。身上帶的都跟著，家與田照舊。紙背跟地上同一個鐘，可是終日黑：沒有雨、霧、風，夜裡的冷一直都在；魄與地上的獸不下來，馴過的鷹跟著你。死在紙背，照地上的死法走：荷包落在地上的地縫旁，人在床邊醒來。這裡是黑紙白字：「壁」打不碎，只能繞；淖、泥、黑水走得慢。',
        'Face the rift beneath the Pillar of Heaven and press <kbd>E</kbd> (it asks twice) to climb down the cord; below, face the same rift and press <kbd>E</kbd> to climb back up. Everything you carry comes with you; your home and fields stay as they are. The back keeps the same clock as the surface but is always dark: no rain, fog or wind, and the night cold never lifts. Wraiths and surface beasts don’t come down; a tamed hawk follows you. If you die below it goes as a death above: your purse drops beside the rift up top, and you wake by your bed. It is white ink on black paper here: stone walls (<span data-han>壁</span>) can’t be broken, only walked around; sludge, mud and black water slow you down.',
        '天柱の下の裂け目に向いて <kbd>E</kbd>（二度たずねる）で地維を伝って下りる。紙の裏では同じ裂け目に向いて <kbd>E</kbd> で上がる。身につけたものはみな一緒で、家と田はそのまま。紙の裏は表と同じ時計だが一日じゅう暗い。雨も霧も風もなく、夜の寒さがずっと続く。魄と表の獣は下りてこず、飼い慣らした鷹はついてくる。紙の裏で死ねば表で死んだのと同じ：荷包は表の裂け目のそばに落ち、床のそばで目を覚ます。ここは黒い紙に白い字：石壁（壁）は壊せず回り道するしかない。ぬかるみ・泥・黒水は歩みが遅い。'],
      g: ['天柱下的地縫按 E（問兩次）上下；同一個鐘、終日黑，魄不下來，壁打不碎。',
        'Press E at the rift beneath the Pillar (it asks twice) to go down or up. Same clock, always dark, no wraiths; stone walls can’t be broken.',
        '天柱の下の裂け目で E（二度たずねる）で上り下り。同じ時計で一日じゅう暗く、魄は来ない。石壁は壊せない。'] },
    { first: true,
      t: ['紙背的燈帽', 'The lamp hat below', '紙の裏の灯の帽子'],
      b: ['頭一回下去，燈帽自己升級：一根蠟燭燒兩千息，地上也一樣。紙背只靠它看：六格內看得清，到十格漸暗；會動的東西在你的光裡八格內才看得見，在若華、燈、地縫的光裡多遠都看得見。手上拿著螢囊、火把或角燈時燈帽先熄著省蠟燭；三格內有別的光也不燒。蠟燭燒完眼前一片黑：選中蠟燭按 <kbd>V</kbd> 續上（棉一、肉一做兩根；棉一、油脂一做三根）。',
        'The first time you go down, the lamp hat upgrades itself: a candle now burns 2,000 seconds, above ground too. Below, it is your only eyes: clear to six tiles, fading out by ten; moving things show only within eight tiles of your own light, but at any distance inside the light of a Ruo flower, a lamp or the rift. While you hold a firefly bag, a torch or a horn lantern the hat goes dark to save its candle, and it doesn’t burn when another light is within three tiles. When the candle runs out everything goes black: select a candle and press <kbd>V</kbd> to refit it (one cotton and one meat make two; one cotton and one fat make three).',
        '初めて下りると灯の帽子がひとりでに上等になり、蝋燭一本で二千秒もつ（表でも同じ）。紙の裏ではこれだけが目：六マスまではっきり、十マスにかけて暗くなる。動くものは自分の明かりの八マス以内でしか見えないが、若華・灯・裂け目の明かりの中ならどれだけ遠くても見える。蛍嚢・松明・角灯を手に持つあいだ帽子は消えて蝋燭を倹約し、三マス以内にほかの明かりがあっても燃えない。蝋燭が尽きると真っ暗：蝋燭を選んで <kbd>V</kbd> で継ぎ足す（綿一・肉一で二本、綿一・油脂一で三本）。'],
      g: ['一根蠟燭兩千息；六格清楚、十格內漸暗，會動的要在八格內才看得見。',
        'A candle lasts 2,000 seconds. Clear to six tiles, fading by ten; moving things show only within eight tiles of your light.',
        '蝋燭一本で二千秒。六マスまではっきり、十マスで暗くなる。動くものは自分の明かりの八マス以内でしか見えない。'] },
    { first: true,
      t: ['低頭看紙與指路', 'Looking down, and directions', '紙を見下ろす・道案内'],
      b: ['在紙背按 <kbd>T</kbd> 低頭：地上的墨痕透下來，只在燈帽照得到的地方看得見；一走動、挨打或兇物靠近就抬頭（五格內有兇物盯著你時低不了頭）。迷路時打開大地圖（<kbd>M</kbd>）按 <kbd>G</kbd> 指路：地縫、走過的若木之根與還鬆著的維，寫在你的哪一方、大約多遠。下去過以後，見聞錄（<kbd>J</kbd>）多一頁「幽都」，記著紙背的事與走過的地方。',
        'Below, press <kbd>T</kbd> to look down: the ink from the surface shows through, but only where your lamp hat reaches. Moving, being hit or a hostile coming close lifts your head (you can’t look down while one has noticed you within five tiles). Lost? Open the big map (<kbd>M</kbd>) and press <kbd>G</kbd> for directions: the rift, the Ruomu roots you have visited and any cord still loose, with which way and roughly how far. Once you have been down, the journal (<kbd>J</kbd>) gains a <span data-han>幽都</span> (Youdu) page recording the back and where you have been.',
        '紙の裏で <kbd>T</kbd> を押すと見下ろす：表の墨の跡が透けて見えるが、灯の帽子の届くところだけ。歩く・打たれる・敵が近づくと顔を上げる（五マス以内で敵に気づかれているあいだは見下ろせない）。迷ったら大地図（<kbd>M</kbd>）で <kbd>G</kbd> の道案内：裂け目、訪ねた若木の根、まだ緩んでいる維が、どの方角におよそ何マスかを示す。一度下りれば見聞録（<kbd>J</kbd>）に「幽都」の頁が増え、紙の裏のことと歩いた場所が記される。'],
      g: ['紙背按 T 低頭看地上的墨痕；迷路時大地圖（M）按 G 指路。',
        'Below, T looks down at the ink from above; when lost, open the big map (M) and press G for directions.',
        '紙の裏で T で表の墨を見下ろす。迷ったら大地図（M）で G の道案内。'] },
    { first: true,
      t: ['黃獸', 'The yellow beasts', '黄獣'],
      b: ['地縫旁守著兩隻黃獸，不動、打不得；面向牠們按 <kbd>E</kbd> 聽牠們說紙背的事（一次一頁）。頭一回下來、還沒到過若木之根，牠會問要不要帶路：跟著走，牠帶你到離地縫最近那條根前十幾格——門口的土伯要你自己過；你落後六格牠就停下等。說不用，之後回地縫面向牠選「帶我去」。到第一條若木之根以前，小地圖邊上有個金黃三角指著領頭的黃獸，大地圖上是一個金黃的光點。跟著帶路的走（在牠十二格內）時，紙背的兇物都退開、不撲不衝不纏，只有你先動手打的還會還手。',
        'Two yellow beasts guard the rift; they don’t move and can’t be harmed. Face them and press <kbd>E</kbd> to hear about the back, a page at a time. On your first trip down, before you reach a Ruomu root, one offers to lead you: follow it and it takes you to within a dozen or so tiles of the root nearest the rift — the Tubo at the gate is yours to get past; fall six tiles behind and it stops to wait. If you say no, come back to the rift later and choose “Take me”. Until you reach the first Ruomu root, a gold triangle on the rim of the minimap points to the leading yellow beast, and the big map shows it as a glowing gold dot. While you follow a guide (within twelve tiles of it), the hostile creatures below back away and don’t leap, charge or coil — only one you struck first will strike back.',
        '裂け目のそばを二頭の黄獣が守っている。動かず、傷つけられない。向いて <kbd>E</kbd> で紙の裏の話を一頁ずつ聞ける。初めて下りて、まだ若木の根に着いていなければ、案内しようかとたずねてくる。ついて行けば裂け目にいちばん近い根の十数マス手前まで連れていく――門の土伯は自分で越えること。六マス遅れると立ち止まって待つ。断ったら、あとで裂け目に戻って「連れていって」を選べばいい。最初の若木の根に着くまで、小地図の縁の金色の三角が先導する黄獣の方角を指し、大地図では金色に光る点で示される。案内について歩くあいだ（十二マス以内）、紙の裏の敵は退いて飛びかからず、突進せず、巻きつかない。こちらが先に打った相手だけは打ち返してくる。'],
      g: ['地縫旁的兩隻黃獸會說紙背的事，還會帶你到第一條若木之根前；跟著帶路的走，兇物退開。',
        'The two yellow beasts at the rift tell you about the back and can lead you to the first Ruomu root; while you follow a guide, hostiles back off.',
        '裂け目の二頭の黄獣は紙の裏のことを話し、最初の若木の根まで案内もする。案内について歩くあいだ敵は退く。'] },
    { first: true,
      t: ['土伯', 'Tubo', '土伯'],
      b: ['守若木根門的侯伯，命六百。追光：你的燈亮著、牠看得見，十格內就追；摸黑只覺得到三格；離門十六格外就不追，慢慢走回去。牠追著你就越追越快（〈招魂〉「逐人駓駓」）：一開始比你慢，追上幾息就比你快；別讓牠一路追著，躲進屋裡、若木的根下，或熄了燈讓牠看不見。打掉九分之一的命就斷一節（九屈），節越少跑得越慢。被牠打中，肩上留下血手印：四十格內牠都找得到你，站進黑水才洗得掉（地縫東南邊就有一窪）。土伯不進黑水，也不進若木的根下。斃了的門以後沒有土伯守，掉一支土伯角。逍遙難度牠不追、不抹血手印。',
        'The earls who guard the Ruomu root gates; 600 life. They hunt by light: with your lamp lit and in sight they come from ten tiles; in the dark they sense you only within three; more than sixteen tiles from their gate they give up and walk slowly back. Once it is chasing you it gets faster and faster (“chasing people at a gallop”, Summons of the Soul): slower than you at first, faster after a few seconds. Don’t let it chase you far — get indoors or under a Ruomu root, or put out your light so it can’t see you. Every ninth of its life lost breaks a coil (the nine coils), and fewer coils mean a slower Tubo. A hit leaves a bloody handprint on your shoulder: it can find you from forty tiles until you wash it off by standing in black water (there is a pool just southeast of the rift). Tubo never enter black water or the caves under the roots. A gate whose Tubo you slay stays unguarded, and it drops a Tubo horn. On Carefree they don’t hunt or leave handprints.',
        '若木の根の門を守る侯伯、命六百。光を追う：こちらの灯がともり見えていれば十マスから追ってくる。暗ければ三マスしか気づかない。門から十六マス離れればあきらめ、ゆっくり戻る。追いはじめると追うほど速くなる（〈招魂〉「人を逐ふこと駓駓たり」）：はじめはお前より遅く、数秒でお前より速くなる。追われ続けるな——屋内か若木の根の下に入るか、灯を消して見えなくしろ。命の九分の一を削るごとに一節が断たれ（九屈）、節が減るほど足が遅くなる。打たれると肩に血の手形が残り、四十マス以内ならどこにいても見つかる。黒水に立てば洗い落とせる（裂け目の南東にひと溜まりある）。土伯は黒水にも若木の根の下にも入らない。倒した門にはもう土伯は立たず、土伯角を落とす。逍遥では追わず、手形も残さない。'],
      g: ['燈亮著十格內就追，摸黑三格；越追越快，別讓牠一路追著；血手印站進黑水洗掉。',
        'They come from ten tiles when your lamp is lit, three in the dark; the longer they chase, the faster they run; wash a bloody handprint off in black water.',
        '灯がともれば十マス、暗ければ三マスで追ってくる。追うほど速くなる。血の手形は黒水で洗い落とす。'] },
    { first: true,
      t: ['螢囊', 'Firefly bag', '蛍嚢'],
      b: ['若木根下有螢。站在根下（三格半內）、身上帶一塊麻布，按 <kbd>=</kbd> 捉，一回八隻（每處最多十六隻，一天長回四隻）。拿在手上照兩格半、不用蠟燭，燈帽先熄著省蠟燭；拿著三日（一千四百四十息）螢就散了，麻布還你。土伯照樣看得見這點光。',
        'Fireflies live under the Ruomu roots. Stand beneath a root (within three and a half tiles) with a piece of hemp cloth and press <kbd>=</kbd> to catch eight at a time (at most sixteen in one place; four come back each day). Held, the bag lights two and a half tiles without a candle and your lamp hat rests to save its own; after three days of holding (1,440 seconds) the fireflies leave and you get the cloth back. A Tubo still sees this light.',
        '若木の根の下には蛍がいる。根の下（三マス半以内）で麻布を一枚持って <kbd>=</kbd> で一度に八匹捕る（一か所に最大十六匹、一日に四匹戻る）。手に持てば蝋燭なしで二マス半を照らし、灯の帽子は消えて蝋燭を倹約する。三日（千四百四十秒）持つと蛍は散り、麻布が戻る。土伯にはこの明かりも見える。'],
      g: ['根下帶麻布按 = 捉八隻螢；拿著照兩格半、不用蠟燭，三日後散。',
        'Under a root, press = with a piece of hemp cloth to catch eight fireflies; held, they light two and a half tiles without a candle for three days.',
        '根の下で麻布を持って = で蛍を八匹。手に持てば蝋燭なしで二マス半を照らし、三日で散る。'] },
    { first: true,
      t: ['若木之根', 'Ruomu roots', '若木の根'],
      b: ['地上每一棵建木、扶桑、若木（本島原點那一處除外）的正下方，紙背都垂著一條根，根梢三朵若華自己亮著，根下的洞裡土伯不進來。面向若華按 <kbd>E</kbd> 摘（三天長回）；在紙背的空地按 <kbd>F</kbd> 放下，就是一盞不用油的燈；拿到地上就不亮了。',
        'Under every Jianmu, Fusang and Ruomu tree on the surface (except the home island’s origin) a root hangs down through the back, three Ruo flowers glowing at its tip; no Tubo enters the cave beneath it. Face a Ruo flower and press <kbd>E</kbd> to pick it (it grows back in three days); press <kbd>F</kbd> on open ground below to set it down as a lamp that needs no oil. Taken up to the surface, it goes dark.',
        '表の建木・扶桑・若木（本島の原点を除く）の真下には、紙の裏に根が一本垂れ、根の先で若華が三つひとりでに光っている。根の下の洞には土伯は入らない。若華に向いて <kbd>E</kbd> で摘む（三日で戻る）。紙の裏の空き地で <kbd>F</kbd> を押せば油の要らない灯になる。表へ持って上がると光らない。'],
      g: ['地上每棵建木、扶桑、若木下都有一條根；若華摘下來，在紙背放下就是不用油的燈。',
        'A root hangs beneath every Jianmu, Fusang and Ruomu above; a Ruo flower set down below is a lamp that needs no oil.',
        '表の建木・扶桑・若木の下にはみな根がある。若華は紙の裏に置けば油の要らない灯になる。'] },
    { first: true,
      t: ['紙背的生計', 'Living below', '紙の裏の暮らし'],
      b: ['下去過以後製作欄才有這幾樣。菌：生吃填一點，灶上烤成烤菌才頂飽、也暖身。苔：做玄裘用。朽（坑道邊倒著的老根）：採了是木，地下也生得了火。土伯掉角，玄狐、玄豹、玄虎掉玄皮，玄蛇掉蛇肉（也要烤）。角燈＝土伯角一、若華一、麻布一：手上照三格半、不用蠟燭，玄狐掃不暗；拿著兩日若華就謝了、角還你；只在紙背亮。玄裘＝玄皮三、苔二、麻布一，穿在襯的位置：冷減半，在紙背再減半。',
        'These appear in the craft panel once you have been down. Fungus: a little food raw; grilled on a stove it becomes grilled fungus, a proper meal that warms you too. Moss: for the black fur lining. Rotten roots (<span data-han>朽</span>) lying along the tunnels give wood, so you can make fire below. Tubo drop horns; black foxes, leopards and tigers drop black pelts; black snakes drop snake meat (grill it too). Horn lantern = one Tubo horn, one Ruo flower and one hemp cloth: held, it lights three and a half tiles without a candle and a black fox can’t dim it; after two days of holding the flower withers and you keep the horn; it only shines below. Black fur lining = three black pelts, two moss and one hemp cloth, worn as an inner layer: cold is halved, and halved again below.',
        '一度下りると製作に次のものが出る。茸：生ではわずかに腹にたまるだけ。かまどで焼き茸にすればしっかり腹にたまり、体も温まる。苔：玄裘の材料。朽（坑道の脇に倒れた古い根）：採ると木になり、地の下でも火が起こせる。土伯は角を、玄狐・玄豹・玄虎は玄皮を、玄蛇は蛇肉を落とす（これも焼くこと）。角灯＝土伯角一・若華一・麻布一：手に持てば蝋燭なしで三マス半を照らし、玄狐にも暗くされない。二日持つと若華がしおれ、角が戻る。紙の裏でしか光らない。玄裘＝玄皮三・苔二・麻布一、下着の位置に着る：寒さが半分、紙の裏ではさらに半分。'],
      g: ['菌烤了才頂飽，朽採了是木；角燈照三格半不用蠟燭，玄裘讓冷減半。',
        'Grill fungus for a real meal; rotten roots give wood; a horn lantern lights three and a half tiles with no candle; a black fur lining halves the cold.',
        '茸は焼いてこそ腹にたまり、朽は木になる。角灯は蝋燭なしで三マス半、玄裘は寒さを半分に。'] },
    // ---------- 第一段以後（網頁版沒有） ----------
    { t: ['紙背的生靈', 'Creatures of the corners', '四隅の生き物'],
      b: ['每一角有自己的東西。東北的玄狐：扮成一盞燈，蹲在黑水邊這些險地方等你走過去，走近兩格才露原形跑掉；你打牠才咬。西南的玄豹：繞在你的光外，紅眼一亮就撲進來咬一口再退，怕地上的光（若華、燈、結、株）。西南還有拓：學你走、左右相反，挨著就跟你換位置，打不死；引進黑水就化成拓片（抄得出兩張符紙）。東南的玄蛇：沉在黑水、淖、泥裡，你走到水邊兩格內就纏住，一息掉三點命、兩息半才鬆，打牠一下就鬆。東南的蠹：挨著就蛀你的衣甲或工具；帶一個蕓囊（蕓三、麻布一）牠就退開。地縫四周的柱有玄虎守：你面朝牠，牠伏著不動；你一背過身，牠就逼上來，比你走得快（虎視眈眈）。白露到春分，玄鳥會往你還沒去過的根飛，跟著牠走。',
        'Each corner has its own. Northeast, the black fox: it passes for a lamp, crouching at the edge of black water and other dangerous places for you to walk over, and only shows itself and bolts when you are two tiles away; it bites only if you strike it. Southwest, the black leopard: it circles just outside your light, red eyes flash, and it leaps in to bite and retreats; it avoids light on the ground (Ruo flowers, lamps, tied cords, ever-bright trees). The southwest also has rubbings (<span data-han>拓</span>): they copy your steps mirrored left and right and swap places with you when beside you; they can’t be killed, but lured into black water they dissolve into a rubbing that copies out two talisman papers. Southeast, the black snake lies in black water, sludge and mud and coils you if you come within two tiles of the water: three life a second for two and a half seconds, or until you hit it. Southeast bookworms gnaw your armour or tools when beside you; carry a rue sachet (three rue, one hemp cloth) and they back off. Around the rift, black tigers guard the pillar shards: while you face one it crouches still; turn your back and it closes in faster than you walk (“the tiger glares and glares”). From White Dew to the Spring Equinox, swallows fly toward roots you haven’t visited; follow them.',
        '隅ごとに主がいる。北東の玄狐：灯のふりをして黒水のほとりなど危ないところにうずくまり、歩み寄るのを待つ。二マスまで近づくと正体を見せて逃げる。こちらが打たなければ咬まない。南西の玄豹：明かりのすぐ外を回り、赤い目が光ると飛びこんで咬み、また退く。地面の明かり（若華・灯・結・株）を避ける。南西には拓もいる：左右を逆にこちらの歩みをまね、隣に来ると入れ替わる。倒せないが、黒水に誘いこめば溶けて拓片になる（符紙が二枚写せる）。南東の玄蛇は黒水・ぬかるみ・泥に沈み、水辺二マス以内に来ると巻きつく：一秒に命三、二秒半で放す。一打ちでも放す。南東の紙魚は隣に来ると衣甲か道具をかじる。芸香袋（芸三・麻布一）を持てば退く。裂け目のまわりの柱は玄虎が守る：向き合っていれば伏せて動かず、背を向ければお前より速く迫ってくる（虎視眈眈）。白露から春分まで、燕がまだ行っていない根へ飛ぶ。ついて行こう。'],
      g: ['東北玄狐扮燈蹲在險處，西南玄豹撲咬、拓換位，東南玄蛇纏人、蠹蛀衣甲，柱旁玄虎你一背過身就逼上來。',
        'Black foxes pose as lamps by danger (NE); leopards leap in and rubbings swap places (SW); snakes coil and bookworms gnaw (SE); tigers by the pillar shards close in when you turn your back.',
        '北東の玄狐は灯のふりで危ないところにひそみ、南西の玄豹は飛びかかり拓は入れ替わり、南東の玄蛇は巻きつき紙魚はかじる。柱の玄虎は背を向けると迫ってくる。'] },
    { t: ['根下的人', 'The one under the roots', '根の下の人'],   // v0.10.44 條目不用他的名字（假名「土正」；內文的名字由 names() 照識破了沒有換）
      b: ['管幽都的人，黃獸叫他土正。他在你頭一回走到的那條若木之根下，背對著你，過一會兒自己開口；面向他按 <kbd>E</kbd> 說話。開場白聽到「知道了」，他才說四維在哪裡；之後每繫一條維、長一棵長明株，他都有話說。還沒繫過維時他會問要不要帶路：頭一條是你手上那截地維（西北蹏通），跟著他回到地縫，面向地縫按 <kbd>E</kbd> 繫在縫邊，不要麻；路上兇物退開，跟著黃獸一樣。說不用，之後面向他選「帶我去繫維」。之後的角在別塊紙上，骨縫上的關要等塊尖的兇物倒了才開；他不再帶到結，只順著根路（不花符紙）送你到離塊尖最近的若木，剩下的路自己走。',
        'The one who keeps Youdu; the yellow beasts call him Tuzheng, the Earth Steward. He stands under the first Ruomu root you reach, his back to you, and speaks first after a moment; face him and press <kbd>E</kbd> to talk. Only once you answer “I see” to his opening does he tell you where the four cords are; after that he has something to say each time you tie a cord or a tree grows. Before you have tied any cord he offers to lead you: the first is the length in your hand (Passing Hooves, northwest), so he walks you back to the rift, where you face it and press <kbd>E</kbd> to tie it to the edge, no hemp needed. Hostiles back off on the way, as with the yellow beasts. If you say no, face him later and choose “Take me to tie a cord”. The other corners are on other plates, behind gates in the bone seams that open only once the creature at a plate’s tip has fallen; he no longer leads you to a knot, but sends you by root road (no talisman paper needed) to the Ruomu nearest the tip, and the rest of the way you walk.',
        '幽都を治める者で、黄獣は土正と呼ぶ。初めてたどり着いた若木の根の下に背を向けて立ち、しばらくすると向こうから口を開く。向いて <kbd>E</kbd> で話す。最初の話に「わかった」と答えてはじめて四維の在りかを語り、その後も維を結ぶたび、長明株が育つたびに一言ある。まだ維を結んでいなければ案内しようかとたずねる：最初の一本は手のその地維（北西の蹏通）で、ついて行けば裂け目に戻り、裂け目に向いて <kbd>E</kbd> で縁に結ぶ。麻は要らない。道中は黄獣のときと同じく敵が退く。断ったら、あとで向いて「維を結びに連れていって」を選ぶ。ほかの隅は別の板の上にあり、骨の縫い目の関は板の先の凶物が倒れるまで開かない。そこから先は結まで案内せず、根の道で（符紙は要らない）板の先にいちばん近い若木へ送るだけで、残りは自分で歩く。'],
      g: ['在第一條若木之根下；聽完開場白他說四維在哪，先帶你回地縫，把手上那截地維繫上（西北蹏通）。',
        'He waits under the first Ruomu root; after his opening he tells you where the four cords are, then walks you back to the rift to tie the length in your hand (Passing Hooves, northwest).',
        '最初の若木の根の下にいる。最初の話のあと四維の在りかを語り、まず裂け目に連れ戻して手の地維を結ばせる（北西の蹏通）。'] },
    { t: ['四維', 'The four cords', '四維'],
      b: ['地維斷成四條，在紙背的四角：東北報德、西南背陽、東南常羊、西北蹏通（《淮南子·天文訓》）。西北那一條就是你順著下來的那一截。另外三角各有一條斷了的「維」，在洞裡，有土伯守著，守結的土伯十二格內繫不了（逍遙不管）。帶麻六束（東南常羊要九束）、留十點力，面向斷維按 <kbd>E</kbd> 搓繩接上，成一個發光的「結」：膽氣加三十、交情 +3，每一朵若華多亮半格。西北那一條最先繫：回地縫面向地縫按 <kbd>E</kbd>，繫在縫邊，不要麻。之後照東北、東南、西南（斗柄從立冬起一年的走法）；紙背裂成三塊：地縫在大玄，東北在玄丘，東南、西南在大幽；另外三角在別塊紙上，要等骨縫上的關開。遠的話借根路：在若木的根下面向「根」按 <kbd>E</kbd>，挑一處點亮過的若木就到（符紙一、力十、飽八）。三角各有一件小事：東北繫上以後，石下壓著一隻狐；西南壁上有反字；東南退潮時漂來東西。',
        'The cord of the earth broke into four, one at each corner of the back: Repaid Virtue (northeast), Turned-from-Sun (southwest), Wandering Sheep (southeast) and Passing Hooves (northwest) (Huainanzi, “Celestial Patterns”). The northwest one is the length you climbed down. Each of the other three corners has a broken cord (<span data-han>維</span>) in a cave, guarded by a Tubo; you can’t tie it while its guard is within twelve tiles (except on Carefree). Bring six bundles of hemp (nine for Wandering Sheep) and keep ten stamina, face the broken cord and press <kbd>E</kbd> to twist rope and splice it into a glowing knot (<span data-han>結</span>): courage +30, trust +3, and every Ruo flower shines half a tile further. Tie the northwest one first: face the rift and press <kbd>E</kbd> to tie it to the edge, no hemp needed. Then northeast, southeast, southwest (the Dipper’s year from the start of winter); the back is split into three plates — the rift is in Daxuan, the northeast in Xuanqiu, the southeast and southwest in Dayou — so the other three corners are on other plates, behind the gates in the bone seams. For the far ones take a root road: under a Ruomu root face <span data-han>根</span> and press <kbd>E</kbd>, then pick a Ruomu you have lit (one talisman paper, ten stamina, eight food). Three corners each hold a small thing: once the northeast is tied, a fox pinned under a stone; in the southwest, reversed words on the wall; in the southeast, things washed up at the ebb.',
        '地維は四本に断たれ、紙の裏の四隅にある：北東の報徳、南西の背陽、南東の常羊、北西の蹏通（《淮南子·天文訓》）。北西の一本は伝って下りてきたその一節。ほかの三隅には断たれた維（維）が洞の中にあり、土伯が守る。守り手が十二マス以内にいるあいだは結べない（逍遥は別）。麻六束（南東の常羊は九束）を持ち、力を十残して断たれた維に向いて <kbd>E</kbd>、縄に綯って継げば光る結（結）になる：胆力三十、交情 +3、若華はみな半マス明るくなる。北西の一本を最初に結ぶ：裂け目に向いて <kbd>E</kbd>、縁に結ぶ。麻は要らない。そのあと北東・南東・南西（立冬から始まる斗柄の一年）。紙の裏は三枚に裂けている：裂け目は大玄、北東は玄丘、南東と南西は大幽。ほかの三隅は別の板の上で、骨の縫い目の関が開くのを待つ。遠ければ根の道：若木の根の下で「根」に向いて <kbd>E</kbd>、ともしたことのある若木を選べば着く（符紙一・力十・腹八）。三隅にはそれぞれ小さなことがある：北東を結ぶと石の下に狐が挟まれている。南西の壁には裏返しの字。南東では引き潮に流れ着くものがある。'],
      g: ['東北、西南、東南各一條斷維，有土伯守；帶麻六束、留十點力，面向它按 E 繫上。',
        'A broken cord at each of the northeast, southwest and southeast corners, guarded by a Tubo; bring six hemp, keep ten stamina, face it and press E to tie it.',
        '北東・南西・南東に断たれた維が一本ずつ、土伯が守る。麻六束を持ち力を十残して、向いて E で結ぶ。'] },
    { t: ['長明株', 'Ever-bright trees', '長明株'],
      b: ['在繫好的維旁、或地縫旁五格內放一朵若華（<kbd>F</kbd>），三天長成長明株（一角一棵；東南的能浮在黑水上）；長成以前摘掉就得重種。它穿過紙，把地上的天光帶下來：地上白天照七格，夜裡兩格半；面向它按 <kbd>E</kbd> 看地上這會兒是白天還是夜裡。四角都長齊，是「透」的條件之一。',
        'Set a Ruo flower (<kbd>F</kbd>) within five tiles of a tied cord or of the rift and in three days it grows into an ever-bright tree (one per corner; the southeast one can float on black water); pick it before then and you must plant again. It grows through the paper and brings the daylight down: seven tiles while it is day above, two and a half at night; face it and press <kbd>E</kbd> to see whether it is day or night up there. A tree at all four corners is one of the conditions for “Through”.',
        '結んだ維のそば、または裂け目のそば五マス以内に若華を置けば（<kbd>F</kbd>）、三日で長明株に育つ（一隅に一株。南東のものは黒水に浮かべられる）。育つ前に摘めば植え直し。紙を突き抜けて表の日の光を下ろす：表が昼なら七マス、夜は二マス半を照らす。向いて <kbd>E</kbd> で表がいま昼か夜かわかる。四隅にそろうことが「透」の条件の一つ。'],
      g: ['結旁或地縫旁五格內放若華，三天長成；把地上的天光帶下來，四角長齊才能「透」。',
        'A Ruo flower set within five tiles of a tied cord or the rift grows in three days and brings daylight down; you need all four for “Through”.',
        '結か裂け目の五マス以内に若華を置けば三日で育ち、表の光を下ろす。「透」には四隅すべてが要る。'] },
    { t: ['噎鳴與交情', 'Yeming and trust', '噎鳴と交情'],
      b: ['噎鳴是后土的兒子，替幽都數日子：面向他按 <kbd>E</kbd>，問今天是第幾日、哪個節氣、太陽出來沒有。他一件一件託你辦事：帶螢囊給他看、給他一朵若華、帶一朵地上的花、替他到長明株下看一次白天。幽都的年停在立冬：照西北、東北、東南、西南一條一條繫回去，年才轉一季（立冬、立春、立夏、立秋），前一條沒繫，後面的繫了也轉不過去；四條都繫上，才跟地上一起走。斗柄指著的那一角亮一點，噎鳴會說指著哪一條。交情：跟后土、噎鳴一天頭一回說話各 +1，每繫一條維 +3，辦成一件事 +2 或 +3，三角的小事（東北、西南、東南）各 +1；翻紙時剪一股 −5。噎鳴會照交情說后土怎麼看你；要「透」，交情得到二十。',
        'Yeming, Houtu’s son, counts the days for Youdu: face him and press <kbd>E</kbd> to ask what day it is, which solar term, and whether the sun is up. He asks favours one at a time: show him a firefly bag, give him a Ruo flower, bring him a flower from the surface, and look at daylight under an ever-bright tree for him. Youdu’s year is stuck at the Beginning of Winter: tie the cords back in the order northwest, northeast, southeast, southwest and it turns one season for each (winter, spring, summer, autumn); if one is missing, tying a later one won’t move it on. Only with all four tied does it keep time with the world above. The corner the Dipper’s handle points at shines a little brighter, and Yeming tells you which one. Trust: the first talk each day with Houtu and with Yeming is +1 each, each cord tied +3, each favour +2 or +3, the small thing at each of three corners (northeast, southwest, southeast) +1; cutting a strand while the paper turns is −5. Yeming tells you how Houtu sees you by your trust; “Through” needs 20.',
        '噎鳴は后土の子で、幽都の日を数えている。向いて <kbd>E</kbd> で、今日が何日目か、どの節気か、日が出ているかをたずねられる。頼みごとを一つずつしてくる：蛍嚢を見せる、若華を一つ渡す、表の花を一つ持ってくる、長明株の下で昼を一度見てくる。幽都の年は立冬で止まっている：北西・北東・南東・南西の順に一本ずつ結び直すと、一本ごとに季節がひとつ巡る（立冬・立春・立夏・立秋）。前の一本が欠けていれば、後ろを結んでも進まない。四本そろってはじめて表と同じに巡る。斗柄の指す隅が少し明るくなり、噎鳴がどの一本かを教えてくれる。交情：后土と噎鳴、それぞれその日初めて話すと +1、維を一本結ぶと +3、頼みごと一つで +2 か +3、三隅（北東・南西・南東）の小さなことで各 +1。紙が翻るとき縄を一本切ると −5。噎鳴は交情しだいで后土があなたをどう見ているかを話す。「透」には交情二十が要る。'],
      g: ['噎鳴替幽都數日子、一件一件託你辦事；說話、繫維、辦事都長交情，「透」要二十。',
        'Yeming counts Youdu’s days and asks favours one at a time; talking, tying cords and favours raise trust, and “Through” needs 20.',
        '噎鳴は幽都の日を数え、頼みごとを一つずつしてくる。話す・結ぶ・頼みを果たすで交情が増え、「透」には二十が要る。'] },
    { t: ['窮奇', 'Qiongqi', '窮奇'],
      b: ['四凶之一（〈左傳〉「少皞氏有不才子……謂之窮奇」）。卡在大玄塊尖的大廳裡（三點鐘那頭、靠圓心），西北蹏通繫上以後醒。命一千五起（照難度最多兩千二），一咬二十。〈海內北經〉「窮奇狀如虎，有翼，食人從首始」：挨著你時牠先縮身、你頭上冒一個紅「首」，一撲撲頭（二十六），燈帽滅十二息——手上的螢囊、地上的若華照樣亮；趁牠縮身走開，就撲空。隔著四到十六格，牠振翅飛起，壁擋不住牠，一息多以後落到你背後（你面向的反面），接著就從後面撲首：看見牠飛起來就轉身，頭上冒紅「首」就走開。牠不離開塊尖：你走遠了牠回大廳，走出四十八格牠縮回縫裡，回來時命是滿的。逍遙的窮奇不惹不動手、不飛。地縫離塊尖一千格：西北繫上以後，后土可以送你到離塊尖最近的若木根下（根路，不花符紙）；路上的「爪」痕越近大廳越新，順著走就到。斃了牠，骨頭從縫口鬆開，往東北玄丘的關就開了。',
        'One of the Four Fiends (“Shaohao had a worthless son… they called him Qiongqi”, Zuozhuan). It is wedged in the great hall at the tip of Daxuan (toward three o’clock, near the centre) and wakes once the northwest cord is tied. Life 1500 and up (at most 2200, by difficulty); a bite does 20. “Qiongqi looks like a tiger, has wings, and eats people head first”: next to you it first crouches, a red <span data-han>首</span> appears over your head, and it springs at your head (26) and puts out your lamp hat for twelve seconds — a firefly bag in hand or a Ruo flower on the ground still gives light; step away while it crouches and it misses. From four to sixteen tiles away it beats its wings and rises; walls do not stop it, and a second and more later it lands behind you (on the side you are not facing) and springs at your head from behind: when you see it rise, turn round, and step away when the red <span data-han>首</span> appears. It does not leave the tip: go far and it goes back to its hall; go more than forty-eight tiles and it shrinks back into the seam, at full life when you return. On Carefree it neither attacks nor flies unless provoked. The rift is a thousand tiles from the tip: once the northwest is tied, Houtu can take you to the Ruomu root nearest the tip (by root road, no talisman paper); on the way, claw marks (<span data-han>爪</span>) grow fresher the nearer the hall, so follow them. Slay it and its bones loosen from the seam: the gate to Xuanqiu in the northeast opens.',
        '四凶のひとつ（〈左伝〉「少皞氏に不才の子有り……之を窮奇と謂ふ」）。大玄の先の大広間（三時の方角、中心寄り）に挟まっていて、北西の蹏通を結ぶと目を覚ます。命千五百から（難易度で最大二千二百）、ひと噛み二十。〈海内北経〉「窮奇は状虎の如く、翼有り、人を食ふに首より始む」：そばにいると、まず身を縮め、お前の頭上に赤い「首」が出て、頭に飛びかかる（二十六）。灯の帽子が十二秒消える——手の螢囊、地面の若華はそのまま明るい。縮んでいるあいだに離れれば空振り。四〜十六マス離れていると羽ばたいて舞い上がる。壁では止まらず、一秒あまりでお前の背後（向いていない側）に降り、後ろから頭に飛びかかる。舞い上がったら振り向き、赤い「首」が出たら離れろ。先からは離れない：遠ざかれば大広間へ戻り、四十八マスより離れると縫い目へ引っこみ、戻ったときには命が満ちている。逍遥の窮奇は手を出さなければ襲わず、飛ばない。裂け目から先までは千マス：北西を結んだあと、后土が先にいちばん近い若木の根の下まで送ってくれる（根の道、符紙は要らない）。道の「爪」の跡は大広間に近いほど新しい。たどれば着く。倒せば骨が縫い目から緩み、北東の玄丘への関が開く。'],
      g: ['西北繫上後，大玄塊尖的窮奇醒了：一撲先撲頭、燈帽滅十二息；牠飛起來會落到你背後，轉身。斃了開往東北的關。',
        'Once the northwest is tied, Qiongqi wakes at the tip of Daxuan: it goes for your head and puts out your lamp hat; when it takes off it lands behind you, so turn round. Slay it to open the gate to the northeast.',
        '北西を結ぶと大玄の先の窮奇が目覚める：頭に飛びかかり灯の帽子を十二秒消す。舞い上がれば背後に降りる、振り向け。倒せば北東への関が開く。'] },
    { t: ['檮杌', 'Taowu', '檮杌'],
      b: ['四凶之一（〈左傳·文公十八年〉「顓頊有不才子，不可教訓，不知話言，告之則頑，舍之則嚚，傲很明德，以亂天常」）。卡在玄丘塊尖的大廳裡（十一點鐘那頭、靠圓心），東北報德繫上以後醒。命一千八起（照難度往上加），一咬二十二，走得慢。告之則頑：同一樣兵器連打，第二下只吃七成五、第三下五成、再往後兩成五；換一樣兵器就重新算——刀、劍、斧、戈輪著打。舍之則嚚：五息沒打到牠，牠就鼓起喉嚨（頭上一個紅「嚚」），一息多以後吼一聲，六格內命 −14、手上的兵器脫手，落到三格外的小囊裡，要走過去撿；一直打著牠，或趁牠鼓喉嚨時走到六格外。牠不離塊尖，走遠了縮回縫裡、回來時命是滿的。逍遙的檮杌不惹不動手、不吼。玄丘離地縫遠：東北繫上以後，后土可以送你到離塊尖最近的若木根下。斃了牠，往東南、西南大幽的關就開了。',
        'One of the Four Fiends (“Zhuanxu had a worthless son who could not be taught and did not understand speech; told, it grew stubborn, left alone, it bawled; it scorned bright virtue and threw the order of heaven into disorder”, Zuozhuan, Duke Wen 18). It is wedged in the great hall at the tip of Xuanqiu (toward eleven o’clock, near the centre) and wakes once the northeast cord, Repaid Virtue, is tied. Life 1800 and up (more by difficulty); a bite does 22; it moves slowly. Told, it grows stubborn: hit it again with the same weapon and the second blow does 75%, the third 50%, after that 25%; switch weapons and it starts over, so take turns with saber, sword, axe and dagger-axe. Left alone, it bawls: five seconds without being hit and its throat swells (a red <span data-han>嚚</span> over its head); a second and more later it roars, and within six tiles you lose 14 life and the weapon in your hand flies off into a small bag three tiles away, to be walked over and picked up. Keep hitting it, or get six tiles away while its throat swells. It does not leave the tip; go far and it shrinks back into the seam, at full life when you return. On Carefree it neither attacks nor roars unless provoked. Xuanqiu is far from the rift: once the northeast is tied, Houtu can take you to the Ruomu root nearest the tip. Slay it and the gate to Dayou, in the southeast and southwest, opens.',
        '四凶のひとつ（〈左伝·文公十八年〉「顓頊に不才の子有り、教訓すべからず、話言を知らず、之に告ぐれば則ち頑、之を舎けば則ち嚚、明徳を傲很し、以て天常を乱る」）。玄丘の先の大広間（十一時の方角、中心寄り）に挟まっていて、北東の報徳を結ぶと目を覚ます。命千八百から（難易度で上がる）、ひと噛み二十二、動きは遅い。之に告ぐれば則ち頑：同じ武器で打ち続けると、二打目は七割五分、三打目は五割、そのあとは二割五分しか効かない。武器を持ち替えれば元どおり——刀・剣・斧・戈を順に使え。之を舎けば則ち嚚：五秒打たれずにいると喉がふくらみ（頭上に赤い「嚚」）、一秒あまりで吼える。六マス以内では命 −14、手の武器が飛んで三マス先の小袋に落ちる。拾いに行け。打ち続けるか、喉がふくらむうちに六マスより離れろ。先からは離れず、遠ざかれば縫い目へ引っこみ、戻ったときには命が満ちている。逍遥の檮杌は手を出さなければ襲わず、吼えない。玄丘は裂け目から遠い：北東を結んだあと、后土が先にいちばん近い若木の根の下まで送ってくれる。倒せば南東・南西の大幽への関が開く。'],
      g: ['東北繫上後，玄丘塊尖的檮杌醒了：同一樣兵器連打越打越頑，換著打；五息不打牠就吼，兵器脫手。斃了開往大幽的關。',
        'Once the northeast is tied, Taowu wakes at the tip of Xuanqiu: the same weapon does less with every blow, so switch; leave it five seconds and it roars your weapon out of your hand. Slay it to open the gate to Dayou.',
        '北東を結ぶと玄丘の先の檮杌が目覚める：同じ武器で打つほど効かなくなる、持ち替えろ。五秒放っておけば吼えて武器を落とす。倒せば大幽への関が開く。'] },
    { t: ['饕餮', 'Taotie', '饕餮'],
      b: ['四凶之一（〈左傳·文公十八年〉「縉雲氏有不才子，貪于飲食，冒于貨賄……謂之饕餮」；《呂氏春秋·先識》「周鼎著饕餮，有首無身，食人未咽，害及其身」）。卡在大幽塊尖的大廳裡（七點鐘那頭、靠圓心），大幽的東南或西南繫上一條就醒。只有頭，不走；刀兵完全傷不了牠，砍上去只有一聲「鼎」。牠頭上寫著多餓：「飽」「饞」「饕」，人在大廳一帶就一直往上漲；越餓咬得越遠（一、二、三格）、越勤、越狠。牠咬的是你手上（囊裡選中的那一樣）的東西：土伯角、柱石、角燈這類尖的硬的，「飽」的時候嚐一口就吐出來，「饞」的時候牠傷自己一成二，「饕」的時候兩成五，你也挨半口；吃的，牠吞了就不咬你，饑也退一大截，可是傷不了牠，也不回命；別的，咬你一口，還從囊裡叼走一樣東西。大廳邊上卡著幾塊柱，帶鎬就鑿得出柱石。牠的命不回滿：走開再來，傷還在。斃了牠，叼走的東西全吐出來，往圓心的那一截骨縫也鬆了。逍遙的饕餮不惹不咬、不餓。',
        'One of the Four Fiends (“Jinyun had a worthless son, greedy for food and drink, covetous of goods and bribes… they called him Taotie”, Zuozhuan, Duke Wen 18; “the Zhou cauldrons bear the taotie: a head and no body; it eats a man, and before it can swallow, the harm reaches its own body”, Lüshi Chunqiu). It is wedged in the great hall at the tip of Dayou (toward seven o’clock, near the centre) and wakes once either Dayou cord, southeast or southwest, is tied. It is only a head and never moves; blades do nothing at all to it, only ring on it like bronze. Over its head is written how hungry it is — sated, craving, ravenous — and it climbs all the while you are near its hall; the hungrier it is, the further it bites (one, two, three tiles), the more often and the harder. It bites whatever you are holding (the thing selected in your bag). Something sharp and hard — a Tubo horn, a pillar stone, a horn lantern: when sated it tastes it and spits it out; when craving it hurts itself by 12%, when ravenous by 25%, and you take half a bite. Food: it swallows it and leaves you alone, and its hunger drops a long way, but food never hurts it and never heals it. Anything else: it bites you and snatches something from your bag. There are pillar shards at the edge of the hall; a pick chips pillar stone from them. Its life never refills: leave and come back and the wounds are still there. Slay it and everything it snatched comes back up, and the stretch of bone seam toward the centre works loose. On Carefree it neither bites nor hungers unless provoked.',
        '四凶のひとつ（〈左伝·文公十八年〉「縉雲氏に不才の子有り、飲食を貪り、貨賄を冒す……之を饕餮と謂ふ」、『呂氏春秋·先識』「周鼎に饕餮を著す、首有りて身無し、人を食らひて未だ咽まざるに、害其の身に及ぶ」）。大幽の先の大広間（七時の方角、中心寄り）に挟まり、大幽の南東か南西を一本結ぶと目を覚ます。頭だけで動かない。刃はまったく効かず、打っても「鼎」と鳴るだけ。頭上にどれほど飢えているかが出る：「飽」「饞」「饕」。大広間のあたりにいるあいだ上がり続け、飢えるほど遠くまで（一・二・三マス）、しげく、強く噛む。噛みつくのは手に持ったもの（袋で選んでいるもの）だ。土伯角・柱石・角灯のような尖った硬いもの：「飽」ならひと口かじって吐き出し、「饞」なら自分を一割二分、「饕」なら二割五分傷つけ、お前も半口噛まれる。食べ物：呑んでお前には噛みつかず、飢えも大きく下がるが、傷つけることも命を戻すこともない。そのほか：お前に噛みつき、袋から何か一つくわえていく。大広間の端に柱がいくつか挟まっていて、つるはしで柱石が削り取れる。命は戻らない：離れて戻っても傷はそのまま。倒せばくわえていったものをみな吐き出し、中心へ向かう骨の縫い目の一節も緩む。逍遥の饕餮は手を出さなければ噛まず、飢えない。'],
      g: ['大幽繫上一條，塊尖的饕餮醒了：刀兵傷不了，牠咬你手上的東西；等牠餓了，拿土伯角、柱石、角燈給牠咬，越餓傷自己越重。',
        'Once a Dayou cord is tied, the taotie wakes at its tip: blades do nothing; it bites what you hold. Let it get hungry, then hold out a Tubo horn, pillar stone or horn lantern: the hungrier it is, the worse it hurts itself.',
        '大幽の一本を結ぶと先の饕餮が目覚める：刃は効かず、手に持ったものを噛む。飢えたところで土伯角・柱石・角灯を噛ませろ。飢えるほど自分の傷が深い。'] },
    { t: ['守紙', 'Holding the paper', '紙を守る'],
      b: ['四條都繫上以後，斗柄一天一格往西北轉，三天後立冬：不管你在哪裡，都會被拉回天柱下，后土拉總繩，紙開始翻（繩一繃緊就爬不回地上）。畫面頂上一條「紙在翻」，什麼都不做六分鐘就翻滿。打：拿著兵器面向后土按 <kbd>E</kbd>，打光他的握力（八百，不打會慢慢回來），他鬆手八息：紙停住、繩不繃，這時才聽得進話；每打四下他反手一推（−10）。剪：拿刀或劍面向地縫斜出去的一股繩按 <kbd>E</kbd>，翻得慢四分之一，可是那一角的結會鬆開、交情 −5。頂：面向地縫按住 <kbd>E</kbd>，翻得慢一半，力一直掉。四股繩每十幾息一齊繃一次，先發紅：站在繩上的 −20、被甩開。說：趁他鬆手跟他說話。土伯會一波一波來攔。事先在地縫三格內立撐（柱石二、木一；柱石用鎬採柱），每根慢一成半，最多算兩根。',
        'Once all four cords are tied, the Dipper’s handle turns a notch northwest each day, and in three days it is the Beginning of Winter: wherever you are, you are pulled back beneath the Pillar, Houtu draws the headrope, and the paper begins to turn (once the rope draws tight you can’t climb back up). A “The paper is turning” bar appears at the top; left alone it turns all the way in six minutes. Strike: weapon in hand, face Houtu and press <kbd>E</kbd>; beat down his grip (800, slowly recovering if you stop) and he lets go for eight seconds — the paper stops, the strands go slack, and only then will he listen; every fourth blow he shoves you back (−10). Cut: with a saber or sword, face one of the strands running diagonally from the rift and press <kbd>E</kbd> — the turn slows by a quarter, but that corner’s knot comes loose and trust drops 5. Brace: face the rift and hold <kbd>E</kbd> — the turn halves while your stamina drains. Every dozen seconds or so all four strands snap taut together, glowing red first: anyone standing on one takes 20 and is flung aside. Speak: talk to him while he has let go. Tubo come in waves to stop you. Props (two pillar stones and one wood; mine pillar shards with a pick) stood within three tiles of the rift beforehand slow it by fifteen percent each, two at most.',
        '四本とも結ぶと、斗柄は一日一目盛り北西へ回り、三日で立冬になる。どこにいても天柱の下へ引き戻され、后土が総綱を引き、紙が翻りはじめる（縄が張れば表へは戻れない）。画面の上に「紙が翻っている」の帯が出る。何もしなければ六分で翻りきる。打つ：武器を持って后土に向いて <kbd>E</kbd>。握る力（八百、打たなければ少しずつ戻る）を打ち尽くせば八秒手を離す：紙は止まり縄はゆるみ、そのときだけ話を聞く。四回打つごとに片手で突き飛ばされる（−10）。切る：刀か剣を持ち、裂け目から斜めに伸びる縄の一本に向いて <kbd>E</kbd>。翻りは四分の一遅くなるが、その隅の結がほどけ交情 −5。支える：裂け目に向いて <kbd>E</kbd> を押し続ける。翻りは半分になり、力が減り続ける。十数秒ごとに四本の縄がいっせいに張る。先に赤くなる。縄の上にいれば −20、弾き飛ばされる。話す：手を離したすきに話しかける。土伯が波のように止めに来る。前もって裂け目の三マス以内に突っ張り（柱石二・木一。柱石は柱をつるはしで採る）を立てれば一本ごとに一割五分遅くなる（二本まで）。'],
      g: ['四條繫上後三天立冬，被拉回天柱下，根下的人拉總繩：打得他鬆手、剪、頂、說，繩發紅就走開。',
        'Three days after all four cords are tied comes the Beginning of Winter: you are pulled back, the one under the roots draws the headrope — strike until he lets go, cut, brace, talk, and step off the strands when they glow red.',
        '四本結んで三日で立冬。引き戻され、根の下の人が総綱を引く：打って手を離させ、切り、支え、話す。縄が赤くなったら離れろ。'] },
    { t: ['結局', 'Endings', '結末'],
      b: ['翻滿了是「翻」：只演一段畫面，演完回到立冬前三天，三天後再來一次。四股都剪斷是「斷」：結都鬆開、再也繫不上，地縫上下不得，改從點亮過的若木的根爬上爬下（在若木旁或根下按 <kbd>E</kbd>）。叫得出他的名字、四角的長明株長齊、交情到二十，趁他鬆手跟他說話，可以選「讓光穿過去」，是「透」（名字是他自己說的，紙一翻，地縫邊會震出半截斷碑；跟東北洞裡那半截拼齊了再叫他，也算）：紙背跟著地上有了日夜，若華長得快一倍，地縫照舊通。',
        'If it turns all the way, that is “Turned over”: a scene plays, then you are back three days before the Beginning of Winter, and it comes again in three days. Cut all four strands and it is “Severed”: the knots come loose and can never be tied again, the rift is closed both ways, and you climb up and down by the roots of the Ruomu trees you have lit instead (press <kbd>E</kbd> beside the tree or under the root). If you can call him by his name, with an ever-bright tree at all four corners and trust at 20, talk to him while he has let go and choose “Let the light through”: that is “Through” (if he had to tell you his name himself, the turning shakes half a stele loose by the rift; piece it with the half in the northeast cave and call him by it, and that counts too) — the back gets day and night with the surface, Ruo flowers grow back twice as fast, and the rift stays open.',
        '翻りきれば「翻」：場面が一つ流れ、立冬の三日前に戻り、三日後にまた来る。四本とも切れば「断」：結はみなほどけてもう結べず、裂け目は上りも下りもできない。かわりに、ともした若木の根を伝って上り下りする（若木のそばか根の下で <kbd>E</kbd>）。彼の名を呼べ、四隅に長明株がそろい、交情が二十あれば、手を離したすきに話して「光を透す」を選べる。これが「透」（名を彼自身が明かした場合は、紙がめくれると裂け目のそばに断碑の半分が揺さぶり出される。北東の洞の半分とつなげてから呼べば、それでもよい）：紙の裏にも表とともに昼と夜が来て、若華は倍の速さで戻り、裂け目はこれまでどおり通れる。'],
      g: ['翻滿是「翻」（回到立冬前三天）；四股剪斷是「斷」；叫得出名字、四角長明株齊、交情二十，趁他鬆手選「讓光穿過去」是「透」。',
        'Turned all the way is “Turned over” (back to three days before winter); all four strands cut is “Severed”; his name, four trees and 20 trust, then “Let the light through” while he has let go, is “Through”.',
        '翻りきれば「翻」（立冬の三日前に戻る）。四本とも切れば「断」。名を呼べ、四隅の長明株と交情二十で、手を離したすきに「光を透す」を選べば「透」。'] },
  ];
  const SEC = ['紙背', 'The Back of the Paper', '紙の裏'];
  const BEFORE = ['操作', 'Controls', '操作'];   // 插在這一段前面
  const LANGS = ['zh', 'en', 'ja'];
  // 專題的細類：k 是中文標題（照本體 HELP_TOPICS 的寫法）；沒插進去的條目自己略掉
  const SUBS = [
    { zh: '下去與看見', en: 'Going down and seeing', ja: '下りる・見る', k: ['紙背', '紙背的燈帽', '低頭看紙與指路', '黃獸'] },
    { zh: '紙背的生靈', en: 'Creatures below', ja: '紙の裏の生き物', k: ['土伯', '紙背的生靈'] },
    { zh: '紙背的生計', en: 'Living below', ja: '紙の裏の暮らし', k: ['紙背的生計', '螢囊', '若木之根'] },
    { zh: '四維與幽都的人', en: 'The cords and the people of Youdu', ja: '四維と幽都の人', k: ['根下的人', '四維', '長明株', '噎鳴與交情'] },
    { zh: '四凶', en: 'The Four Fiends', ja: '四凶', k: ['窮奇', '檮杌', '饕餮'] },
    { zh: '翻紙與結局', en: 'The turning and the endings', ja: '紙の翻りと結末', k: ['守紙', '結局'] },
  ];
  let done = null;
  // v0.10.44 假名：內文裡的「后土」包一層，識破以前寫土正（names() 換；back.js 每幀看一次識破了沒有）
  const nameSpans = (h, li) => String(h).replace(li === 1 ? /Houtu/g : /后土/g, m => '<span class="hou-name" data-l="' + li + '">' + m + '</span>');
  function names(named) { if (!root.document) return; document.querySelectorAll('#help .hou-name').forEach(el => { const en = el.dataset.l === '1', t = named ? (en ? 'Houtu' : '后土') : (en ? 'Tuzheng' : '土正'); if (el.textContent !== t) el.textContent = t; }); }

  function apply(mode) {
    if (done) return done.topic;
    if (!mode || mode === 'none') return null;
    const list = ENTRIES.filter(e => mode === 'full' || e.first), box = root.document && document.getElementById('help');
    if (!list.length || !box) return null;
    let at = -1;
    LANGS.forEach((L, li) => {
      const cols = box.querySelector('.cols.' + L + '-only'); if (!cols) return;
      const h = [...cols.querySelectorAll('h3')].find(x => x.textContent.trim() === BEFORE[li]); if (!h) return;
      if (li === 0) {   // 插的位置是第幾條（中文那一份照 Help.init() 一樣數）
        let n = 0;
        for (const hh of cols.querySelectorAll('h3')) { if (hh === h) break; for (let el = hh.nextElementSibling; el && el.tagName !== 'H3'; el = el.nextElementSibling) for (const it of el.tagName === 'UL' ? el.children : [el]) if (it.tagName === 'P' || it.tagName === 'LI') n++; }
        at = n;
      }
      const h3 = document.createElement('h3'); h3.textContent = SEC[li];
      const ul = document.createElement('ul');
      ul.innerHTML = list.map(e => '<li><b>' + e.t[li] + '</b>' + (li === 0 ? '：' : li === 1 ? ': ' : '：') + nameSpans(e.b[li], li) + '</li>').join('');
      h.parentNode.insertBefore(h3, h); h.parentNode.insertBefore(ul, h);
    });
    if (at < 0) return null;
    const G = root.HELP_GIST || (root.HELP_GIST = {});
    const keys = Object.keys(G).map(Number).filter(k => k >= at).sort((a, b) => b - a);   // 後面的提要往後挪（照理沒有：操作、字型不寫提要）
    for (const k of keys) { G[k + list.length] = G[k]; delete G[k]; }
    list.forEach((e, i) => { if (e.g) G[at + i] = e.g; });
    const titles = new Set(list.map(e => e.t[0]));
    const subs = SUBS.map(s => Object.assign({}, s, { k: s.k.filter(k => titles.has(k)) })).filter(s => s.k.length);
    names(false);
    done = { at, n: list.length, topic: { g: '幽', zh: SEC[0], en: 'The back of the paper', ja: SEC[2], ch2: 1, subs } };
    return done.topic;
  }
  root.CH2_HELP = { apply, names, ENTRIES, SUBS, get done() { return done; } };
})(typeof window !== 'undefined' ? window : globalThis);

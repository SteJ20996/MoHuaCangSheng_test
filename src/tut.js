// v0.9.129 開局的手把手教程（使用者：「入局可以加一個教程，手把手教玩家什麼按鈕是什麼意思，分別代表什麼操作」；
// 選了「手把手、做到才下一步」；「手柄版本和鍵盤版本可以在玩家選擇繼續教程的階段選擇，這兩種方法都要配教程」；docs/DAILY.md〈一百五十二〉）。
// 新開的局先問一聲（說話視窗：鍵盤教程／手柄教程／不用了），選了就在畫面下方掛一個小框，一步一步叫你做；做到了自己往下一步，
// 遊戲照走、不停。只看不做的兩步十四息後自己往下（手柄點不到框上的鈕）。走完、按「結束教程」或「不用了」都記在 xieyi.tut，
// v0.9.160（docs/DAILY.md〈二百一十五〉1、2）：多一套觸控的說法（touch，觸控的裝置排第一個）、最後一步教正上方的「下一步」；
// 每一步的 hl 可以照說法分（thl：觸控時閃的鈕）。
// 之後開新島不再自己問；暫停面板的「教程」隨時再走一遍。判斷做到了沒只看遊戲的狀態與計數（stats.crafted／placed／ate／picked），不在各處插教程的程式。
(function (root) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const DONE_KEY = 'xieyi.tut';   // 走完或結束過一次（值是 'kb'、'pad'、'touch' 或 'off'）
  const INFO_T = 14;              // 只看不做的那幾步：十四息後自己往下
  const K = (k) => '<kbd>' + k + '</kbd>';
  const P = (r) => '<kbd class="pad">' + (root.PAD && PAD.label ? PAD.label(r) : r.toUpperCase()) + '</kbd>';
  const W = (w) => (root.PAD && PAD.word ? PAD.word(w) : w);
  const B = (w) => '<kbd class="tp">' + w + '</kbd>';   // v0.9.160 觸控鈕（圓的）：字照那一種語言寫在鈕上的
  const hasFood = (g) => g.player.bag.some(st => { const it = st && G.item(st.n); return !!(it && it.food && it.food.eat); });

  // 每一步：title 標題、hl 要閃的 HUD（thl：觸控時改閃這個）、snap 開始時記下的、done 做到了沒（info 的只看不做）、kb／pad／touch 三套說法〔中, 英, 日〕
  const STEPS = [
    { id: 'walk', title: ['走', 'Walk', '歩く'],
      snap: (g) => ({ x: g.player.x, y: g.player.y, n: 0 }),
      done: (g, s) => { const p = g.player; if (p.x !== s.x || p.y !== s.y) { s.n++; s.x = p.x; s.y = p.y; } return s.n >= 4; },
      kb: () => ['用 ' + K('W') + K('A') + K('S') + K('D') + ' 或方向鍵走幾步。也可以用滑鼠點地面，人會自己走過去。',
        'Walk a few steps with ' + K('W') + K('A') + K('S') + K('D') + ' or the arrow keys. You can also click the ground, and you will walk there.',
        K('W') + K('A') + K('S') + K('D') + ' か矢印キーで数歩歩いてみよう。地面をクリックすれば、そこまで歩いていく。'],
      pad: () => ['推' + K(W('左搖桿')) + '走幾步。' + (root.PAD && PAD.stick && !PAD.stick() ? '這支手柄的左搖桿還讀不到，先用' + K(W('十字鍵')) + '走。' : '（左搖桿讀不到的手柄，十字鍵也能走。）'),
        'Push the ' + K(W('左搖桿')) + ' to walk a few steps.' + (root.PAD && PAD.stick && !PAD.stick() ? ' This pad’s left stick isn’t read yet; walk with the ' + K(W('十字鍵')) + ' for now.' : ' (If a pad’s left stick isn’t read, the D-pad walks too.)'),
        K(W('左搖桿')) + 'を倒して数歩歩いてみよう。' + (root.PAD && PAD.stick && !PAD.stick() ? 'このパッドの左スティックはまだ読めないので、' + K(W('十字鍵')) + 'で歩こう。' : '（左スティックが読めないパッドは、十字キーでも歩ける。）')] },
    { id: 'wood', title: ['取木', 'Take wood', '木を取る'], hl: '#msg',
      snap: (g) => ({ w: g.count('木') }),
      done: (g, s) => g.count('木') - s.w >= 3 || g.count('木') >= 3,
      kb: () => ['走到一棵「木」或「林」旁邊，面向它按 ' + K('E') + ' 取木，取三塊。' + K('E') + ' 是「取、打」：採東西、打生靈都是它。畫面最底下那一行寫著你面前是什麼、該按什麼。',
        'Walk up to a tree (木 or 林), face it and press ' + K('E') + ' to take wood; get three. ' + K('E') + ' is “take / strike”: gathering and fighting both use it. The line at the very bottom says what you face and what to press.',
        '「木」か「林」のそばまで歩き、向かって ' + K('E') + ' で木を取る。三つ取ろう。' + K('E') + ' は「取る・打つ」：採るのも生き物を打つのもこれ。いちばん下の行に、目の前に何があって何を押せばいいかが出る。'],
      pad: () => ['走到一棵「木」或「林」旁邊，面向它按 ' + P('a') + ' 取木，取三塊。' + P('a') + ' 是「取、打」：採東西、打生靈都是它。畫面最底下那一行寫著你面前是什麼、該按什麼。',
        'Walk up to a tree (木 or 林), face it and press ' + P('a') + ' to take wood; get three. ' + P('a') + ' is “take / strike”: gathering and fighting both use it. The line at the very bottom says what you face and what to press.',
        '「木」か「林」のそばまで歩き、向かって ' + P('a') + ' で木を取る。三つ取ろう。' + P('a') + ' は「取る・打つ」：採るのも生き物を打つのもこれ。いちばん下の行に、目の前に何があって何を押せばいいかが出る。'] },
    { id: 'fruit', title: ['摘果', 'Pick fruit', '果を摘む'],
      done: (g) => hasFood(g),
      kb: () => ['再找一棵結了「果」的樹，面向它按 ' + K('E') + ' 摘一顆。附近沒有的話，按「跳過這一步」。',
        'Find a tree with fruit (果), face it and press ' + K('E') + ' to pick one. If there is none nearby, press “Skip this step”.',
        '「果」のなった木を探し、向かって ' + K('E') + ' で一つ摘もう。近くになければ「この手順を飛ばす」を押す。'],
      pad: () => ['再找一棵結了「果」的樹，面向它按 ' + P('a') + ' 摘一顆。附近沒有的話，按「跳過這一步」。',
        'Find a tree with fruit (果), face it and press ' + P('a') + ' to pick one. If there is none nearby, press “Skip this step”.',
        '「果」のなった木を探し、向かって ' + P('a') + ' で一つ摘もう。近くになければ「この手順を飛ばす」を押す。'] },
    { id: 'sel', title: ['換一格', 'Switch slot', 'マスを替える'], hl: '#bagbar',
      snap: (g) => ({ n: g.stats.picked || 0, t: 0 }),
      done: (g, s, dt) => { s.t += dt; return (g.stats.picked || 0) > s.n || (g.player.bag.length < 2 && s.t > 2); },   // 換過一格（鍵、滾輪、點）才算——撿到東西時選中的那格會自己動，不能拿來判斷；囊裡不到兩樣換不了，兩息後自己往下
      kb: () => ['底下「囊」那一排，框起來的那一格是手上選中的。按 ' + K('Tab') + '、' + K('Z') + ' 或轉滾輪換一格，也可以直接點它。',
        'In the Bag row at the bottom, the framed slot is what you are holding. Press ' + K('Tab') + ' or ' + K('Z') + ', or turn the mouse wheel, to move to another slot; or just click it.',
        '下の「袋」の列で、枠で囲まれたマスが手に持っているもの。' + K('Tab') + '、' + K('Z') + '、マウスホイールで別のマスへ移る。クリックしてもいい。'],
      pad: () => ['底下「囊」那一排，框起來的那一格是手上選中的。按 ' + P('l') + '、' + P('r') + ' 往前、往後換一格。（按一下右搖桿切到「選裝備」，十字鍵也能換；再按一下切回走路。）',
        'In the Bag row at the bottom, the framed slot is what you are holding. Press ' + P('l') + ' / ' + P('r') + ' to move back or forward a slot. (Click the right stick to switch to “gear” mode, where the D-pad picks too; click it again to walk.)',
        '下の「袋」の列で、枠で囲まれたマスが手に持っているもの。' + P('l') + '・' + P('r') + ' で前後のマスへ移る。（右スティックを押しこむと「装備を選ぶ」に切り替わり、十字キーでも選べる。もう一度押すと歩きに戻る。）'] },
    { id: 'craft', title: ['製作', 'Craft', '製作'],
      snap: (g) => ({ c: g.stats.crafted }),
      done: (g, s) => g.stats.crafted > s.c,
      kb: () => ['按 ' + K('C') + ' 打開製作。三塊木做得出一扇「門」：找到它，點它的鈕或按它前面的數字。做好了按 ' + K('C') + ' 或 ' + K('Esc') + ' 合上。',
        'Press ' + K('C') + ' to open crafting. Three pieces of wood make a door (門): find it, then click its button or press its number. Press ' + K('C') + ' or ' + K('Esc') + ' to close.',
        K('C') + ' で製作を開く。木三つで「門」が作れる。見つけたらボタンを押すか、前の数字キーを押す。できたら ' + K('C') + ' か ' + K('Esc') + ' で閉じる。'],
      pad: () => ['右搖桿往上撥一下，打開製作（或按 ' + P('b') + ' 開指令盤、選「製作」）。三塊木做得出一扇「門」：用十字鍵移到它的鈕上，按 ' + P('a') + ' 做。按 ' + P('b') + ' 合上。',
        'Flick the right stick up to open crafting (or press ' + P('b') + ' for the command wheel and pick Craft). Three pieces of wood make a door (門): move to its button with the D-pad and press ' + P('a') + '. Press ' + P('b') + ' to close.',
        '右スティックを上にはじいて製作を開く（' + P('b') + ' で指令盤を開き「製作」を選んでもいい）。木三つで「門」が作れる。十字キーでそのボタンへ移り、' + P('a') + ' で作る。' + P('b') + ' で閉じる。'] },
    { id: 'place', title: ['放下', 'Set it down', '置く'], hl: '#bagbar',
      snap: (g) => ({ p: g.stats.placed || 0 }),
      done: (g, s) => (g.stats.placed || 0) > s.p,
      kb: () => ['選中做好的門，面向一格空地按 ' + K('F') + ' 放下。' + K('F') + ' 是「放、用」：擺東西、開灶開櫃、穿戴、上船都是它。',
        'Select the door, face an empty tile and press ' + K('F') + ' to set it down. ' + K('F') + ' is “place / use”: setting things down, opening stoves and chests, putting things on, boarding boats.',
        '作った門を選び、空いたマスに向かって ' + K('F') + ' で置く。' + K('F') + ' は「置く・使う」：物を置く、かまどや櫃を開ける、身につける、船に乗る、みなこれ。'],
      pad: () => ['選中做好的門，面向一格空地按 ' + P('x') + ' 放下。' + P('x') + ' 是「放、用」：擺東西、開灶開櫃、穿戴、上船都是它。',
        'Select the door, face an empty tile and press ' + P('x') + ' to set it down. ' + P('x') + ' is “place / use”: setting things down, opening stoves and chests, putting things on, boarding boats.',
        '作った門を選び、空いたマスに向かって ' + P('x') + ' で置く。' + P('x') + ' は「置く・使う」：物を置く、かまどや櫃を開ける、身につける、船に乗る、みなこれ。'] },
    { id: 'eat', title: ['吃', 'Eat', '食べる'], hl: '#vitals',
      snap: (g) => ({ a: g.stats.ate || 0 }),
      done: (g, s) => (g.stats.ate || 0) > s.a,
      kb: () => ['選中果子，按 ' + K('V') + ' 吃。左上五條是命、飽、溫、力、愜：餓了、冷了熱了、累了、心裡不舒坦，都看這裡。',
        'Select the fruit and press ' + K('V') + ' to eat. The five bars at the top left are HP, food, temperature, stamina and ease: hungry, cold or hot, tired or ill at ease, it all shows here.',
        '果を選んで ' + K('V') + ' で食べる。左上の五本は命・飽・温・力・愜：腹が減った、寒い暑い、疲れた、気が晴れない、みなここに出る。'],
      pad: () => ['選中果子，按 ' + P('y') + ' 吃。左上五條是命、飽、溫、力、愜：餓了、冷了熱了、累了、心裡不舒坦，都看這裡。',
        'Select the fruit and press ' + P('y') + ' to eat. The five bars at the top left are HP, food, temperature, stamina and ease: hungry, cold or hot, tired or ill at ease, it all shows here.',
        '果を選んで ' + P('y') + ' で食べる。左上の五本は命・飽・温・力・愜：腹が減った、寒い暑い、疲れた、気が晴れない、みなここに出る。'] },
    { id: 'map', title: ['地圖', 'Map', '地図'], hl: '#btn-map',
      snap: () => ({ opened: false }),
      done: (g, s) => { const open = !$('map').classList.contains('hidden'); if (open) s.opened = true; return s.opened && !open; },
      kb: () => ['按 ' + K('M') + ' 打開地圖，看看自己在島上哪裡；再按 ' + K('M') + ' 或 ' + K('Esc') + ' 合上。',
        'Press ' + K('M') + ' to open the map and see where you are on the island; press ' + K('M') + ' or ' + K('Esc') + ' to close it.',
        K('M') + ' で地図を開き、島のどこにいるか見てみよう。もう一度 ' + K('M') + ' か ' + K('Esc') + ' で閉じる。'],
      pad: () => ['按 ' + P('minus') + ' 打開地圖，看看自己在島上哪裡；再按 ' + P('b') + ' 合上。',
        'Press ' + P('minus') + ' to open the map and see where you are on the island; press ' + P('b') + ' to close it.',
        P('minus') + ' で地図を開き、島のどこにいるか見てみよう。' + P('b') + ' で閉じる。'] },
    { id: 'night', title: ['夜與睡', 'Night and sleep', '夜と眠り'], info: true,
      kb: (g) => ['天黑以前要有光：做「火把」拿在手上，或做「燈帽」戴著。第 ' + g.diff.ghost + ' 夜起有魄，牠們怕光。累了，在床邊按 ' + K('R') + ' 睡，一覺到天亮。',
        'Have a light before dark: a torch (火把) in your hand or a lamp hat (燈帽) on your head. Wraiths come from night ' + g.diff.ghost + ', and they fear light. When you are tired, press ' + K('R') + ' beside a bed to sleep till morning.',
        '暗くなる前に明かりを用意しよう。「松明」を手に持つか、「灯の帽子」をかぶる。' + g.diff.ghost + ' 夜目から魄が出る。魄は光を嫌う。疲れたら寝床のそばで ' + K('R') + ' を押して、朝まで眠る。'],
      pad: (g) => ['天黑以前要有光：做「火把」拿在手上，或做「燈帽」戴著。第 ' + g.diff.ghost + ' 夜起有魄，牠們怕光。累了，在床邊按十字鍵 ↓（或右搖桿往下撥）睡，一覺到天亮。',
        'Have a light before dark: a torch (火把) in your hand or a lamp hat (燈帽) on your head. Wraiths come from night ' + g.diff.ghost + ', and they fear light. When you are tired, press D-pad ↓ (or flick the right stick down) beside a bed to sleep till morning.',
        '暗くなる前に明かりを用意しよう。「松明」を手に持つか、「灯の帽子」をかぶる。' + g.diff.ghost + ' 夜目から魄が出る。魄は光を嫌う。疲れたら寝床のそばで十字キー ↓（か右スティックを下にはじく）で、朝まで眠る。'] },
    { id: 'more', title: ['換兵器與其他的鍵', 'Switching tools, and other keys', '道具の替え方とほかのキー'], info: true, hl: '#keys',
      kb: () => ['' + K('P') + ' 換武器、' + K('O') + ' 換農具、' + K('/') + ' 兩樣互換。其他的鍵都寫在畫面最底下那一排：' + K('J') + ' 見聞錄、' + K('K') + ' 農書、' + K('H') + ' 生存之道（什麼都查得到）、' + K('Esc') + ' 暫停。暫停面板裡可以再引一遍路。',
        K('P') + ' switches weapons, ' + K('O') + ' farm tools, ' + K('/') + ' swaps between them. The other keys are listed along the very bottom: ' + K('J') + ' journal, ' + K('K') + ' almanac, ' + K('H') + ' The Way to Survive (you can look anything up there), ' + K('Esc') + ' pause. The pause panel can run this tutorial again.',
        K('P') + ' で武器、' + K('O') + ' で農具を替え、' + K('/') + ' で両者を入れ替える。ほかのキーは画面のいちばん下の列に並んでいる：' + K('J') + ' 見聞録、' + K('K') + ' 農書、' + K('H') + ' 生存の道（何でも調べられる）、' + K('Esc') + ' 一時停止。一時停止画面から、この手引きをもう一度やり直せる。'],
      pad: () => [P('zl') + ' 拿出武器、再按換右邊一把，' + P('zr') + ' 是農具；按著它們把右搖桿往左右撥，一格一格換；按左搖桿兩樣互換。少用的都在 ' + P('b') + ' 的指令盤裡：見聞錄、農書、生存之道（什麼都查得到）、觀天、寫生……右搖桿往左撥是見聞錄、往右撥是農書。' + P('plus') + ' 暫停；暫停面板裡可以再引一遍路，也能調手柄。',
        P('zl') + ' takes out a weapon and, pressed again, the next one; ' + P('zr') + ' does the same for farm tools; hold either and flick the right stick left or right to step one slot; press the left stick to swap the two. Everything else is on the ' + P('b') + ' command wheel: journal, almanac, The Way to Survive (you can look anything up there), sky, sketch… Flick the right stick left for the journal, right for the almanac. ' + P('plus') + ' pauses; the pause panel can run this tutorial again and set up the pad.',
        P('zl') + ' で武器を取り出し、もう一度で右隣へ。' + P('zr') + ' は農具。押したまま右スティックを左右にはじくと一つずつ替わる。左スティック押しこみで両者を入れ替える。あまり使わないものは ' + P('b') + ' の指令盤にある：見聞録、農書、生存の道（何でも調べられる）、空を見る、写生……右スティックを左にはじくと見聞録、右にはじくと農書。' + P('plus') + ' で一時停止。一時停止画面から、この手引きのやり直しやパッドの設定ができる。'] },
    // v0.9.160（〈二百一十五〉1）最後一步教「下一步」：打開一次、合上才算（同地圖那一步）
    { id: 'next', title: ['下一步', 'Next step', '次の一歩'], hl: '#btn-next',
      snap: () => ({ opened: false }),
      done: (g, s) => { const open = !$('nextstep').classList.contains('hidden'); if (open) s.opened = true; return s.opened && !open; },
      kb: () => ['最後一件：不知道接下來做什麼，就按 ' + K('I') + ' 或點正上方的「下一步」。它照你現在的進度建議幾個方向；這是開放世界，只是建議。打開看看，再按 ' + K('I') + ' 或「知道了」合上。',
        'One last thing: when you don’t know what to do next, press ' + K('I') + ' or click “Next step” at the top. It suggests a few directions from where you are now; this is an open world, so they are only suggestions. Open it, then press ' + K('I') + ' or “Got it” to close it.',
        '最後に一つ：次に何をすればいいかわからなくなったら、' + K('I') + ' か真上の「次の一歩」を押す。いまの進み具合からいくつかの方向をすすめてくれる。オープンワールドなので、すすめにすぎない。開いてみて、' + K('I') + ' か「わかった」で閉じる。'],
      pad: () => ['最後一件：不知道接下來做什麼，就按 ' + P('b') + ' 開指令盤、選「下一步」。它照你現在的進度建議幾個方向；這是開放世界，只是建議。打開看看，再按 ' + P('b') + ' 合上。',
        'One last thing: when you don’t know what to do next, press ' + P('b') + ' for the command wheel and pick “Next step”. It suggests a few directions from where you are now; this is an open world, so they are only suggestions. Open it, then press ' + P('b') + ' to close it.',
        '最後に一つ：次に何をすればいいかわからなくなったら、' + P('b') + ' で指令盤を開き「次の一歩」を選ぶ。いまの進み具合からいくつかの方向をすすめてくれる。オープンワールドなので、すすめにすぎない。開いてみて、' + P('b') + ' で閉じる。'] },
  ];
  // v0.9.160（〈二百一十五〉2）觸控的說法：搖桿、取放吃造四顆鈕、旁邊的小鈕、點囊與點畫面上的鈕。鈕的字照那一種語言寫在鈕上的（touch.js 的 BTNS／MORE）
  const TT = {
    walk: () => ['按住' + B('搖桿') + '往要去的方向推，走幾步。也可以點地面，人會自己走過去。',
      'Hold the ' + B('stick') + ' and push it the way you want to go; walk a few steps. You can also tap the ground, and you will walk there.',
      B('スティック') + 'を押さえて行きたい方へ倒し、数歩歩いてみよう。地面をタップすれば、そこまで歩いていく。'],
    wood: () => ['走到一棵「木」或「林」旁邊，面向它點 ' + B('取') + ' 取木，取三塊。' + B('取') + ' 是「取、打」：採東西、打生靈都是它，按住就一直取。畫面最底下那一行寫著你面前是什麼。',
      'Walk up to a tree (木 or 林), face it and tap ' + B('Take') + ' to take wood; get three. ' + B('Take') + ' is “take / strike”: gathering and fighting both use it, and holding it keeps going. The line at the very bottom says what you face.',
      '「木」か「林」のそばまで歩き、向かって ' + B('取る') + ' をタップして木を取る。三つ取ろう。' + B('取る') + ' は「取る・打つ」：採るのも生き物を打つのもこれ。押さえたままなら続けて取る。いちばん下の行に、目の前に何があるかが出る。'],
    fruit: () => ['再找一棵結了「果」的樹，面向它點 ' + B('取') + ' 摘一顆。附近沒有的話，點「跳過這一步」。',
      'Find a tree with fruit (果), face it and tap ' + B('Take') + ' to pick one. If there is none nearby, tap “Skip this step”.',
      '「果」のなった木を探し、向かって ' + B('取る') + ' で一つ摘もう。近くになければ「この手順を飛ばす」をタップ。'],
    sel: () => ['底下「囊」那一排，框起來的那一格是手上選中的。點另一格，就換成拿那一樣。',
      'In the Bag row at the bottom, the framed slot is what you are holding. Tap another slot to hold that instead.',
      '下の「袋」の列で、枠で囲まれたマスが手に持っているもの。別のマスをタップすると、それに持ち替える。'],
    craft: () => ['點 ' + B('造') + ' 打開製作。三塊木做得出一扇「門」：找到它，點它的鈕。做好了點「合上」。',
      'Tap ' + B('Craft') + ' to open crafting. Three pieces of wood make a door (門): find it and tap its button. Tap “Close” when you are done.',
      B('作る') + ' をタップして製作を開く。木三つで「門」が作れる。見つけたらそのボタンをタップ。できたら「閉じる」。'],
    place: () => ['點囊裡做好的門選中它，面向一格空地（搖桿往那邊輕推一下就轉過去），點 ' + B('放') + ' 放下。' + B('放') + ' 是「放、用」：擺東西、開灶開櫃、穿戴、上船都是它。',
      'Tap the door in your bag to select it, face an empty tile (a light push on the stick turns you) and tap ' + B('Use') + ' to set it down. ' + B('Use') + ' is “place / use”: setting things down, opening stoves and chests, putting things on, boarding boats.',
      '袋の門をタップして選び、空いたマスに向く（スティックを軽く倒せば向きが変わる）。' + B('置く') + ' をタップして置く。' + B('置く') + ' は「置く・使う」：物を置く、かまどや櫃を開ける、身につける、船に乗る、みなこれ。'],
    eat: () => ['點囊裡的果子選中它，點 ' + B('吃') + ' 吃。左上五條是命、飽、溫、力、愜：餓了、冷了熱了、累了、心裡不舒坦，都看這裡。',
      'Tap the fruit in your bag, then tap ' + B('Eat') + '. The five bars at the top left are HP, food, temperature, stamina and ease: hungry, cold or hot, tired or ill at ease, it all shows here.',
      '袋の果をタップして選び、' + B('食べる') + ' をタップ。左上の五本は命・飽・温・力・愜：腹が減った、寒い暑い、疲れた、気が晴れない、みなここに出る。'],
    map: () => ['點右上的「放大地圖」，看看自己在島上哪裡；再點一次或點「合上」收起來。',
      'Tap “Map” at the top right to see where you are on the island; tap it again or tap “Close” to put it away.',
      '右上の「地図」をタップして、島のどこにいるか見てみよう。もう一度タップするか「閉じる」でしまう。'],
    night: (g) => ['天黑以前要有光：做「火把」拿在手上，或做「燈帽」戴著。第 ' + g.diff.ghost + ' 夜起有魄，牠們怕光。累了，在床邊點 ' + B('睡') + '，一覺到天亮。',
      'Have a light before dark: a torch (火把) in your hand or a lamp hat (燈帽) on your head. Wraiths come from night ' + g.diff.ghost + ', and they fear light. When you are tired, tap ' + B('Sleep') + ' beside a bed to sleep till morning.',
      '暗くなる前に明かりを用意しよう。「松明」を手に持つか、「灯の帽子」をかぶる。' + g.diff.ghost + ' 夜目から魄が出る。魄は光を嫌う。疲れたら寝床のそばで ' + B('眠る') + ' をタップして、朝まで眠る。'],
    more: () => ['四顆鈕旁邊的小鈕照情境出現：' + B('武') + ' 換武器、' + B('農') + ' 換農具、' + B('換') + ' 兩樣互換，' + B('捉') + '、' + B('天') + '（觀天）這些用得到時才有。右上的「暫停」裡有生存之道（什麼都查得到）、引路，還有「調整介面」：每顆鈕都能移、放大縮小、藏起來。',
      'The small buttons beside the four appear when they apply: ' + B('Weap') + ' switches weapons, ' + B('Tool') + ' farm tools, ' + B('Swap') + ' swaps the two; ' + B('Catch') + ', ' + B('Sky') + ' and the rest show up when you can use them. “Pause” at the top right has The Way to Survive (you can look anything up there), the tutorial, and “Arrange the screen”: every button can be moved, resized or hidden.',
      '四つのボタンの横の小さなボタンは、使えるときに出てくる：' + B('武器') + ' で武器、' + B('農具') + ' で農具を替え、' + B('替え') + ' で両者を入れ替える。' + B('捕る') + '・' + B('空') + 'なども使えるときだけ出る。右上の「一時停止」に生存の道（何でも調べられる）、手引き、「画面の配置」がある：どのボタンも動かせ、大きさを変え、隠せる。'],
    next: () => ['最後一件：不知道接下來做什麼，就點正上方的「下一步」。它照你現在的進度建議幾個方向；這是開放世界，只是建議。打開看看，再點「知道了」合上。',
      'One last thing: when you don’t know what to do next, tap “Next step” at the top. It suggests a few directions from where you are now; this is an open world, so they are only suggestions. Open it, then tap “Got it” to close it.',
      '最後に一つ：次に何をすればいいかわからなくなったら、真上の「次の一歩」をタップ。いまの進み具合からいくつかの方向をすすめてくれる。オープンワールドなので、すすめにすぎない。開いてみて、「わかった」で閉じる。'],
  };
  // v0.9.227 手機預設精簡：右上那排收在「☰」裡，地圖、最後一步照收起來的樣子說、指著「☰」
  const slim = () => document.documentElement.classList.contains('hud2'), TT0 = { map: TT.map, more: TT.more };
  TT.map = () => (slim() ? ['點右上的 ' + B('☰') + '，再點 ' + B('放大地圖') + '，看看自己在島上哪裡；點「合上」收起來。直接點小地圖也行。',
    'Tap ' + B('☰') + ' at the top right, then ' + B('Map') + ', to see where you are on the island; tap “Close” to put it away. Tapping the small map works too.',
    '右上の ' + B('☰') + ' を押して ' + B('地図') + ' を選び、島のどこにいるか見てみよう。「閉じる」でしまう。小さな地図をそのまま押してもいい。'] : TT0.map());
  TT.more = () => { const t = TT0.more(); return slim() ? [t[0].replace('右上的「暫停」裡有', '右上的「☰」裡有「暫停」，暫停面板裡有'), t[1].replace('“Pause” at the top right has', '“Pause” is under ☰ at the top right; it has'), t[2].replace('右上の「一時停止」に', '右上の「☰」の中の「一時停止」に')] : t; };
  const SHL = { map: '#hud2-menu', more: '#tp-more, #hud2-menu' }, aimAt = (st) => (T.mode === 'touch' && ((slim() && SHL[st.id]) || st.thl)) || st.hl;
  const THL = { walk: '#tp-stick', wood: '#tp-btns .tp-e', fruit: '#tp-btns .tp-e', craft: '#tp-btns .tp-c', place: '#tp-btns .tp-f', eat: '#tp-btns .tp-v', night: '#tp-more [data-k=KeyR]', more: '#tp-more, #btn-pause' };
  for (const st of STEPS) { st.touch = TT[st.id]; if (THL[st.id]) st.thl = THL[st.id]; }

  const sigNow = () => (window.EN ? EN.lang : '') + '|' + (root.PAD ? PAD.label('a') : '') + '|' + (slim() ? 1 : 0);   // v0.9.227 介面全開／精簡換了也重寫
  let T = null;   // 進行中的：{ g, mode, i, s, infoT, sig }
  const store = (v) => { try { if (v === null) localStorage.removeItem(DONE_KEY); else localStorage.setItem(DONE_KEY, v); } catch (e) { /* 存不進就算了 */ } };
  const seen = () => { try { return !!localStorage.getItem(DONE_KEY); } catch (e) { return false; } };
  const hl = (on) => { document.querySelectorAll('.tut-hl').forEach(e => e.classList.remove('tut-hl')); if (on) document.querySelectorAll(on).forEach(e => e.classList.add('tut-hl')); };

  function render() {
    if (!T) return; const st = STEPS[T.i], g = T.g, t = st[T.mode](g);
    $('tut-head').innerHTML = '<b>' + tr('引路', 'Tutorial', '手引き') + '</b><span>' + (T.i + 1) + '／' + STEPS.length + '</span><b class="tut-title">' + tr(st.title[0], st.title[1], st.title[2]) + '</b>';
    $('tut-body').innerHTML = tr(t[0], t[1], t[2]);
    $('tut-skip').classList.toggle('hidden', !!st.info);
    $('tut-next').classList.toggle('hidden', !st.info);
    $('tut-next').textContent = T.i === STEPS.length - 1 ? tr('開始玩', 'Start playing', '遊びはじめる') : tr('知道了', 'Got it', 'わかった');
    $('tut-bar').classList.toggle('hidden', !st.info);
    T.sig = sigNow();
  }
  function go(i) {
    if (!T) return;
    if (i >= STEPS.length) { finish(true); return; }
    T.i = i; const st = STEPS[i]; T.s = st.snap ? st.snap(T.g) : {}; T.infoT = 0;
    hl(aimAt(st) || null); render();
  }
  function finish(done) {
    if (!T) return; const g = T.g, mode = T.mode; T = null; hl(null);
    $('tut').classList.add('hidden'); store(mode);
    if (done && g && g.toast) g.toast(tr('引路走完了', 'Tutorial done', '手引きはおしまい'), mode === 'touch'   // v0.9.160 也指「下一步」；觸控的沒有 H、I
      ? tr('不知道做什麼，點正上方的「下一步」；忘了什麼，「暫停」裡有生存之道，也可以再引一遍路。', 'When you don’t know what to do, tap “Next step” at the top; if you forget something, “Pause” has The Way to Survive and can run the tutorial again.', '何をすればいいかわからなければ、真上の「次の一歩」をタップ。何か忘れたら、「一時停止」に生存の道があり、手引きもやり直せる。')
      : mode === 'pad' ? tr('不知道做什麼，' + P('b') + ' 指令盤裡有「下一步」；忘了哪個鍵，那裡也有生存之道。畫面上浮著提示時，' + P('b') + ' 先收最新的一張。暫停面板裡可以再走一遍。', 'When you don’t know what to do, the ' + P('b') + ' command wheel has “Next step”; if you forget a button, The Way to Survive is there too. While a notice floats on screen, ' + P('b') + ' dismisses the newest one first. The pause panel can run the tutorial again.', '何をすればいいかわからなければ、' + P('b') + ' の指令盤に「次の一歩」がある。ボタンを忘れたら、生存の道もそこに。画面に知らせが浮いているときは、' + P('b') + ' でまず一番新しいものを消す。一時停止画面からもう一度やり直せる。')
      : tr('不知道做什麼，按 I 或點正上方的「下一步」；忘了哪個鍵，按 H 看生存之道。暫停面板裡可以再走一遍。', 'When you don’t know what to do, press I or click “Next step” at the top; if you forget a key, press H for The Way to Survive. The pause panel can run the tutorial again.', '何をすればいいかわからなければ、I か真上の「次の一歩」を。キーを忘れたら H で生存の道を。一時停止画面からもう一度やり直せる。'), 8000);
  }
  function begin(g, mode) {
    T = { g, mode: mode === 'pad' || mode === 'touch' ? mode : 'kb', i: 0, s: {}, infoT: 0, sig: '' };
    if (T.mode === 'touch' && root.TOUCH && !TOUCH.pref()) TOUCH.setPref(true);   // v0.9.160 選了觸控教程：搖桿與按鈕打開（暫停面板「觸控」那一行關得掉）
    $('tut').classList.remove('hidden'); go(0);
  }
  // 新開的局先問一聲（說話視窗會停住遊戲）；manual：暫停面板叫出來的，看過也問
  function offer(g, manual) {
    if (!g || !g.talk || (!manual && seen())) return false;
    const pad = !!(root.PAD && PAD.last === 'pad') || !!(navigator.getGamepads && Array.from(navigator.getGamepads() || []).some(Boolean));
    const touch = !pad && !!(root.TOUCH && TOUCH.pref());   // v0.9.160 搖桿與按鈕開著（觸控的裝置預設開）：觸控教程排第一個
    const kb = { label: tr('鍵盤引路', 'Keyboard tutorial', 'キーボードの手引き'), fn: () => begin(g, 'kb') }, pd = { label: tr('手柄引路', 'Gamepad tutorial', 'ゲームパッドの手引き'), fn: () => begin(g, 'pad') };
    const tc = { label: tr('觸控引路', 'Touch tutorial', 'タッチの手引き'), fn: () => begin(g, 'touch') };
    g.talk(tr('引路', 'Tutorial', '手引き'), [
      tr('要不要有人引路？紅框一步一步領你走，看每個鍵是做什麼的：照著做了，才往下走。遊戲照走，隨時可以結束。', 'Would you like a tutorial? It shows you what each key does, one step at a time: do what it says and it moves on. The game keeps running, and you can stop at any time.', '手引きをやってみる？キーが何をするか、一歩ずつ教える。言われたとおりにやれば次へ進む。ゲームは止まらず、いつでもやめられる。'),
      tr('用鍵盤、滑鼠玩的選「鍵盤」，用手柄玩的選「手柄」，用手指點螢幕的選「觸控」。', 'Pick Keyboard if you play with keyboard and mouse, Gamepad if you play with a controller, Touch if you tap the screen.', 'キーボードとマウスで遊ぶなら「キーボード」、コントローラーなら「ゲームパッド」、画面をタップして遊ぶなら「タッチ」を選ぼう。'),
    ], (pad ? [pd, kb, tc] : touch ? [tc, kb, pd] : [kb, pd, tc]).concat([{ label: tr('不用了', 'No thanks', 'いらない'), fn: () => { if (T) finish(false); store('off'); if (g.toast) g.toast(tr('引路', 'Tutorial', '手引き'), tr('想看的時候，暫停面板裡有「引路」。', 'Whenever you want it, the pause panel has “Tutorial”.', 'やりたくなったら、一時停止画面に「手引き」がある。'), 5000); } }]), { obj: { x: g.player.x, y: g.player.y } });   // v0.9.175 巡檢：問引路的小籤貼著你（原本置中，手機上選項掉出畫面）
    return true;
  }
  function tick(dt) {
    if (!T) return;
    const g = T.g;
    if (!root.XIEYI || XIEYI.game !== g || !$('start').classList.contains('hidden')) { T = null; hl(null); $('tut').classList.add('hidden'); return; }   // 換了一局、回到起始頁
    const st = STEPS[T.i], halt = !!g.halted;
    if (st.info) {
      if (!halt) T.infoT += dt;
      $('tut-bar').firstElementChild.style.width = Math.max(0, 100 - T.infoT / INFO_T * 100).toFixed(1) + '%';
      if (T.infoT >= INFO_T) go(T.i + 1);
    } else if (st.done(g, T.s, dt)) go(T.i + 1);
    if (T && T.sig !== sigNow()) render();   // 換了語言、換了手柄：重寫一次
  }
  // v0.9.160 手機（矮畫面、轉橫的直拿）上框挪到上方，開著時提示排在框底下：html.tut-up 與 --tut-b（框底，版面座標，轉橫時一樣對）
  const phone = () => !!(root.matchMedia && root.matchMedia('(max-height: 500px)').matches) || document.documentElement.classList.contains('rot');
  function sync() {
    const box = $('tut'), de = document.documentElement, up = !!T && !!box && !box.classList.contains('hidden') && phone();
    if (up !== de.classList.contains('tut-up')) de.classList.toggle('tut-up', up);
    if (up) { const b = Math.round(box.offsetTop + box.offsetHeight + 6) + 'px'; if (de.style.getPropertyValue('--tut-b') !== b) de.style.setProperty('--tut-b', b); }
    aim();
  }
  // v0.9.172 使用者選庚2：引路的框擺在這一步教的介面旁邊、一條墨線連過去（底下那幾排一律擺在整塊的上方）；沒在閃的介面另畫一圈朱色虛線框。
  // v0.9.174 手機（矮畫面、直拿轉橫）與觸控也指：框留在原位（手機在上方、觸控縮小擺在底下），只從框邊畫一條虛線連過去；量的是轉過去的畫面座標（XIEYI_ROT.rect）
  const PT = { walk: '#keys', fruit: '#msg', craft: '#keys' };   // 沒有閃的介面、但說的是底下那一行或鍵列的幾步
  const coarse = () => !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
  const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('.hidden');
  const vr = (e) => (root.XIEYI_ROT && XIEYI_ROT.rect ? XIEYI_ROT.rect(e) : e.getBoundingClientRect());   // 畫面上的框（版面座標）
  const vwh = () => (root.XIEYI_ROT ? XIEYI_ROT.size() : [root.innerWidth, root.innerHeight]);
  function aim() {
    const box = $('tut'), sv = $('tut-marks'); if (!box || !sv) return;
    const st = T && STEPS[T.i], sel = st && (aimAt(st) || PT[st.id]), lite = phone() || coarse();
    const el = sel && !box.classList.contains('hidden') ? Array.from(document.querySelectorAll(sel)).find(vis) : null;
    const loose = () => { if (box.classList.contains('tut-at')) { box.classList.remove('tut-at'); box.style.left = ''; box.style.top = ''; } };
    if (!el) { loose(); if (sv.innerHTML) sv.innerHTML = ''; if (T) T.aimSig = ''; return; }
    const [W, H] = vwh(), r = vr(el), cl = (v, a, b) => Math.max(a, Math.min(b, v)), f = (v) => v.toFixed(1), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
    const draw = (B, dash) => {   // 框邊離它最近的一點 → 它外框上最近的一點；框蓋住它就只畫它的框
      const px = cl(cx, B.left, B.right), py = cl(cy, B.top, B.bottom), tx = cl(px, r.left - 4, r.right + 4), ty = cl(py, r.top - 4, r.bottom + 4);
      const over = B.left < r.right + 4 && B.right > r.left - 4 && B.top < r.bottom + 4 && B.bottom > r.top - 4;
      const frame = el.classList.contains('tut-hl') ? '' : '<rect x="' + f(r.left - 4) + '" y="' + f(r.top - 4) + '" width="' + f(r.width + 8) + '" height="' + f(r.height + 8) + '" rx="6" fill="none" stroke="#b4392a" stroke-width="2" stroke-dasharray="6 5"/>';
      sv.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      sv.innerHTML = frame + (over ? '' : '<path d="M' + f(px) + ' ' + f(py) + ' L' + f(tx) + ' ' + f(ty) + '" stroke="#1c1a17" stroke-width="2" stroke-linecap="round"' + (dash ? ' stroke-dasharray="6 6" opacity="0.8"' : '') + ' fill="none"/><circle cx="' + f(tx) + '" cy="' + f(ty) + '" r="3.5" fill="#1c1a17"/>');
    };
    if (lite) {   // 手機、觸控：框不挪，線連過去
      loose(); const B = vr(box); if (B.width < 1) { if (sv.innerHTML) sv.innerHTML = ''; T.aimSig = ''; return; }
      const sig = ['lite', B.left, B.top, B.width, B.height, r.left, r.top, r.width, r.height].map(Math.round).concat([W, H, el.classList.contains('tut-hl')]).join(',');
      if (T.aimSig !== sig) { T.aimSig = sig; draw(B, true); }
      return;
    }
    box.classList.add('tut-at');
    const gap = 22, M = 10, bw = box.offsetWidth, bh = box.offsetHeight;
    const bot = $('bottom'), bt = vis(bot) ? vr(bot).top : r.top;
    let l, t;
    if (cy > H * 0.55) { t = Math.min(r.top, bt) - gap - bh; l = cx - bw / 2; }   // 底下那幾排：擺在整塊上方，不蓋住面前那一行與囊
    else if (r.right < W * 0.3) { l = r.right + gap; t = cy - bh / 2; }   // 左邊的命條：擺在右邊
    else if (r.left > W * 0.7) { l = r.left - gap - bw; t = cy - bh / 2; }   // 右邊的鈕：擺在左邊
    else { t = r.bottom + gap; l = cx - bw / 2; }   // 上面的鈕：擺在底下
    const clX = (v) => Math.max(M, Math.min(W - bw - M, v)), clY = (v) => Math.max(M, Math.min(H - bh - M, v));
    l = clX(l); t = clY(t);
    const g = root.XIEYI && XIEYI.game, pl = g && g.player, mr = pl && g.tileRect && g.tileRect(pl.rx === undefined ? pl.x : pl.rx, pl.ry === undefined ? pl.y : pl.ry);   // 引路時遊戲照走：框別蓋住你
    if (mr) {
      const me = { l: mr.left - 26, t: mr.top - 26, r: mr.left + mr.size + 26, b: mr.top + mr.size + 26 }, hit = (a, b, c, d) => a < me.r && a + bw > me.l && b < me.b && b + bh > me.t;
      if (hit(l, t)) {
        const tg = (a, b) => a < r.right + 4 && a + bw > r.left - 4 && b < r.bottom + 4 && b + bh > r.top - 4;
        const low = cy > H * 0.55, alt = [[l, me.t - bh], [l, me.b], [me.l - bw, t], [me.r, t]].map(([a, b]) => [clX(a), clY(b)]).filter(([a, b]) => !hit(a, b) && !tg(a, b) && !(low && b + bh > bt + 1));   // 教底下那幾排：只挪到你上方或旁邊，不壓到底下那一塊
        if (alt.length) { alt.sort((u, v) => (Math.abs(u[0] - l) + Math.abs(u[1] - t)) - (Math.abs(v[0] - l) + Math.abs(v[1] - t))); [l, t] = alt[0]; }
      }
    }
    l = Math.round(l); t = Math.round(t);
    const sig = [l, t, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), W, H, el.classList.contains('tut-hl')].join(',');
    if (T.aimSig === sig) return; T.aimSig = sig;
    box.style.left = l + 'px'; box.style.top = t + 'px';
    draw({ left: l, top: t, right: l + bw, bottom: t + bh }, false);
  }
  let last = 0;
  function loop(ts) { const dt = Math.min(0.25, (ts - last) / 1000 || 0); last = ts; try { tick(dt); sync(); } catch (e) { console.error('tut', e); } requestAnimationFrame(loop); }
  function init() {
    const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
    on('tut-skip', () => { if (T) go(T.i + 1); });
    on('tut-next', () => { if (T) go(T.i + 1); });
    on('tut-end', () => finish(false));
    requestAnimationFrame(loop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  root.TUT = { STEPS, DONE_KEY, offer, begin, finish, go, seen, get on() { return !!T; }, get step() { return T ? STEPS[T.i].id : null; }, get mode() { return T ? T.mode : null; } };
})(window);

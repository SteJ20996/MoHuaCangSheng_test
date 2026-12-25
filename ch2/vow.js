// 第二章（v0.10.138）：願——把第二章的結局接回第一章在惜字亭許的那句「這張紙上的字，一個也不讓它化掉」（劇本 docs/STORY-VOW.md，使用者看過的定稿；docs/DAILY.md〈二百九十三〉）。
// 一句話：許願的人自己就化掉了一個字——共工。結局把這筆帳算出來，再回到同一座亭重許一次。
// 八場戲：一（朱髮只剩三筆）在 src/game.js；二大話（噎鳴）、三找字（后土蹲在黑水邊）、四那一行字（囟頂）、五算不算（噎鳴扳手指）、六第二次還願（惜字亭）、七三筆（后土手心的灰）、八碑的最後一行；
// 斷的那一條另有噎鳴兩句、惜字亭燒不掉的朱髮。沒先許願的人各有說法（kind()）。
// 不動的：最後一戰、三種結局的條件、結局的畫面與音樂。沒有任何好處。
// 存在 p.ch2.vow：{ boast, mud, read, kind, count, ans, hair, burnt, ash, stele, cold }，都是第幾日（kind、ans 是字）；燒掉的戰利品在 p.trophies[id].burnt。
(function (root) {
  'use strict';
  const U = root.U, G = root.G, DB = G.DB, tr = root.tr, T_ = (zh, en, ja) => tr(zh, en, ja);
  const LINE = '這張紙上的字，一個也不讓它化掉。';   // 跟 game.js 的 WISH_TEXT 同一句（冒煙測試會對）；囟頂那一行照這個寫，永遠是漢字
  const BOTH = ['「兩面的字，再不讓它化掉一個。」', '“On both sides of the paper, not one more word will I let wash away.”', '「両面の字を、もう一つも溶かさせない。」'];
  const HAIR = [['封豨', '豨牙', 'the Fengxi tusk', '封豨の牙'], ['修蛇', '修蛇骨', 'the Xiushe vertebra', '修蛇の骨'], ['大風', '風羽', 'the Dafeng plume', '大風の羽']];
  const MUD_R = 30, READ_HOLD = 2.4;   // 走到縫邊黑水多近，他蹲在那裡；第七竅開了，光先亮這麼久他才開口

  const HOU = () => T_('后土', 'Houtu', '后土'), YE = () => T_('噎鳴', 'Yeming', '噎鳴'), PAV = () => T_('惜字亭', 'Pavilion of Cherished Words', '惜字亭');
  const OK = (fn) => [{ label: T_('知道了', 'I see', 'わかった'), fn: fn || null }];
  const st = (C) => C.st(), vow = (C) => { const s = st(C); return s.vow || (s.vow = {}); }, peek = (C) => st(C).vow || {};
  const ended = (C, k) => { const e = st(C).end; return !!e && e.kind === k; };
  const wished = (g) => { const w = g.player.wish; return !w ? 'none' : w.late ? 'late' : 'early'; };   // early 打共工以前許的、late 斃了共工才補許的、none 沒許過
  const kind = (C, g) => peek(C).kind || wished(g);   // 讀到（或讀不到）那一行字時記下來，之後的說法照那時候
  const hair = (g) => { const p = g.player, t = (p.trophies || {})['共工']; return !!(p.bosses || {})['共工'] && !(t && t.burnt); };   // 朱髮還在身上（戰利品不佔囊；很舊的存檔沒記也算有）
  const days = (n) => T_(n + ' 日', root.EN.pl(n, 'day'), n + ' 日');
  const save = (g) => { if (g.save) g.save(); };

  // ---------- 二　大話：認識噎鳴以後說一次（不在頭一回見面、也不跟他說溜嘴同一回） ----------
  function yemingLines(C, g) {
    if (wished(g) === 'none' || peek(C).boast || st(C).end) return [];
    vow(C).boast = g.day();
    return [T_('「紙背的正中，有一行字是從上頭透下來的，反的。」他在空中倒著比了一筆。', '“Right in the middle of the back of the paper there’s a line of writing that has soaked through from above. It’s backwards.” He traces one stroke in the air, the wrong way round.', '「紙の裏のまんなかに、表から染みてきた字が一行あるんだ。裏返しの」彼は空中に、逆向きに一画なぞった。'),
      T_('「父親每天去看一回。我問他寫什麼，他說，是一個人說的大話。」', '“Father goes to look at it every day. I asked him what it says. He said it was somebody’s big talk.”', '「父さんは毎日見に行く。何て書いてあるのって聞いたら、だれかの大口だって」')];
  }

  // ---------- 三　找字：繫上東北、聽過他說報德以後。走到天柱下的地縫邊，他蹲在那一窪黑水旁；一直沒遇上的，四條繫齊以後在根下說 ----------
  const mudDue = (C) => { const s = st(C), h = s.houtu; return !!(h && h.heard && h.heard.NE) && !peek(C).mud && !s.end && !C.flipping(); };
  function mudAt(C, g) {   // 該蹲在哪一格：縫邊那窪黑水旁、朝著水；還不到時候、太遠、站不下就 null
    if (!mudDue(C) || !C.back || (root.CH2_GUIDE && root.CH2_GUIDE.busy(C, 'h'))) return null;
    const a = C.poolAt(), p = g.player, B = C.back, o = C.riftO(); if (!a || U.cheb(a[0], a[1], p.x, p.y) > MUD_R) return null;
    const yc = C.yellowCells(), free = (x, y) => { const ch = B.get(x, y), d = DB[ch]; return !!d && d.walk > 0 && d.kind !== 'water' && ch !== '黑' && ch !== '罅' && !C.backEnts.at(x, y) && !(p.x === x && p.y === y) && !yc.some(c => c[0] === x && c[1] === y) && !(o && Math.abs(o.x - x) <= 1 && y >= o.y); };
    let best = null, bd = Infinity;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = a[0] + dx, y = a[1] + dy; if (!free(x, y)) continue;
      const to = [[-1, 0], [0, -1], [1, 0], [0, 1]].find(([ux, uy]) => B.get(x + ux, y + uy) === '黑'); if (!to) continue;
      const d = Math.hypot(dx, dy) + (dy > 0 ? 0 : 2) + (dx > 0 ? 0 : 0.5);   // 先挑水的南邊、靠地縫的那一頭：人從縫裡下來看得到
      if (d < bd) { bd = d; best = { x, y, fx: to[0], fy: to[1] }; }
    }
    return best;
  }
  function mudTick(C, g) {   // 回 true：他在黑水邊（根下就先不請他出來）
    const E = C.backEnts, e = E.list.find(o => o.type === '后土'); if (e) return !!e.mud;
    const at = mudAt(C, g); if (!at) return false;
    E.add('后土', at.x, at.y, { moveT: 2, fx: at.fx, fy: at.fy, mud: [at.fx, at.fy] }); return true;
  }
  function mudTalk(C, g, atRoot) {   // 面對蹲在水邊的他；atRoot：四條都繫齊了還沒遇上，在根下說（換一句開頭）
    if (!mudDue(C)) return false;
    const e = C.talkEnt; if (!atRoot && !(e && e.mud && C.backEnts.list.indexOf(e) >= 0)) return false;
    vow(C).mud = g.day();
    g.talk(HOU(), [atRoot ? T_('他沒有看根。他蹲著，撈起一捧黑泥，看一看，又放回去。', 'He is not looking at the roots. He is crouched down. He scoops up a handful of black mud, looks at it, and puts it back.', '彼は根を見ていない。しゃがんで、黒い泥をひとすくい上げ、眺めては、また戻した。')
      : T_('他沒有站在根下。他蹲在黑水邊，撈起一捧泥，看一看，又放回去。', 'He is not standing under the roots. He is crouched by the black water. He scoops up a handful of mud, looks at it, and puts it back.', '彼は根の下に立っていない。黒水のほとりにしゃがみ、泥をひとすくい上げ、眺めては、また戻した。')],
    [{ label: T_('「找什麼？」', '“What are you looking for?”', '「何を探している？」'), fn: () => g.talk(HOU(), [T_('「字。」', '“Words.”', '「字だ」'), T_('「化了的字，都流到這裡。」他又撈起一捧。「認得出一個，就好。」', '“Words that wash away all drain down here.” He scoops up another handful. “If I could make out just one, that would be enough.”', '「溶けた字は、みなここへ流れてくる」彼はまたひとすくい上げた。「一つでも見分けられれば、それでいい」')], OK()) }]);
    save(g); return true;
  }

  // ---------- 四　那一行字：七竅全開，光照亮囟頂的紙 ----------
  function motive() {   // 共工為什麼撞天柱：〈天文訓〉只說「怒」，想翻紙是遊戲編的，所以由兒子說
    return [T_('「書上說他怒。他是怒。」他看著自己鬆開的手。「可是那一撞，他是想讓紙背也朝一回天。」', '“The books say he was furious. He was.” He looks at his own open hands. “But when he struck the Pillar, he wanted the back of the paper to face the sky for once.”', '「書には、怒ったとある。怒ってはいた」彼は縄を離した自分の手を見た。「だがあの一撃は、紙の裏にも一度、天を向かせたかったのだ」'),
      T_('「沒有翻過來，倒把四條維撞斷了。紙背是從那天起，才全黑的。」', '“It did not turn over. The blow snapped the four cords instead. It was from that day that the back of the paper went wholly dark.”', '「紙はめくれず、かわりに四本の維が断たれた。紙の裏がまったくの闇になったのは、その日からだ」'),
      T_('「我差一點，又撞了一次。」', '“I very nearly struck it again.”', '「私はあやうく、もう一度ぶつかるところだった」')];
  }
  const line = () => '<b>' + T_('「' + LINE + '」', '“I will not let a single word on this paper wash away.”', '「この紙の上の字は、一つも溶かさせない。」') + '</b>';
  function lineTalk(C, g, open, end) {   // open：開頭幾段（還沒說到那一行字）；end：說完做什麼
    const v = vow(C), k = v.kind = v.kind || wished(g), done = () => { v.read = v.read || g.day(); if (end) end(); else save(g); };
    if (k === 'none') { g.talk(HOU(), open.concat(motive()), OK(done)); return; }
    const w = g.player.wish || {}, n = Math.max(1, g.day() - (w.day || g.day()));
    const said = k === 'late' ? [T_('「這一行，是他化了以後才寫的。你寫的時候，已經少算了一個。」', '“This line was written after he had washed away. When you wrote it, you were already one short.”', '「この一行は、父が溶けたあとに書かれた。書いたとき、お前はもう一つ数え落としていた」')]
      : [T_('「這一行，我讀了 ' + days(n) + '。」', '“I have been reading this line for ' + days(n) + '.”', '「この一行を、私は ' + days(n) + '読んできた」'),
        T_('「你說這句話的時候，我父親還在上頭。」', '“When you said it, my father was still up there.”', '「お前がこれを口にしたとき、父はまだ表にいた」'),
        T_('「後來他化了，墨往下流，流到我這裡。我抬頭看，這一行還在。」', '“Then he washed away, and the ink ran down, down to me. I looked up, and this line was still there.”', '「やがて父は溶けた。墨は下へ流れ、私のところまで来た。見上げると、この一行はまだあった」')];
    const next = () => g.talk(HOU(), motive(), OK(done));
    g.talk(HOU(), open.concat([line(), T_('你那時只是說了一句話。在這張紙上，說出口的也會留下墨。', 'You had only said it aloud. On this paper, even what is spoken leaves ink.', 'あのときは、ただ口にしただけだった。この紙の上では、口にしたことも墨を残す。')], said),
      [{ label: T_('「我說的時候，沒有算到他。」', '“When I said it, I did not count him.”', '「口にしたとき、彼を数に入れていなかった」'), fn: next }, { label: T_('（低下頭）', '(Lower your head)', '（うつむく）'), fn: next }]);
  }
  function hundunTalk(C, g, open, end) {   // hundun.js 的 finishTalk()：接在「……我沒騙你。」之後，說完才演「透」
    lineTalk(C, g, open.concat([wished(g) === 'none' ? T_('光照亮了囟頂的紙。那裡一個字也沒有。', 'The light reaches the paper above the fontanel. There is nothing written there.', '光が囟の上の紙を照らした。そこには一字もない。')
      : T_('光照亮了囟頂的紙。一行反著的字透了出來。反著，你還是認得。', 'The light reaches the paper above the fontanel. A line of writing shows through, reversed. Reversed, and still you know it.', '光が囟の上の紙を照らした。一行の字が裏返しに透けて出る。裏返しでも、あなたにはわかる。')]), end);
  }
  function barBottom() { const e = document.getElementById('status'); if (!e || !e.offsetWidth) return 0; const r = root.XIEYI_ROT ? root.XIEYI_ROT.rect(e) : e.getBoundingClientRect(); return r.bottom || 0; }   // 狀態列的底邊（手機直拿轉橫時座標照轉過的算）
  function drawLine(C, g, R, cx, cy, T, k) {   // 囟頂那一行反字（畫布）：照亮的紙、透過來的墨，左右反、兩行；地上的字永遠是漢字（簡體照選的）
    if (kind(C, g) === 'none' || !(k > 0)) return;
    const c = R.ctx, s = R.dpr || 1, rows = [LINE.slice(0, 7), LINE.slice(7)], size = T * 0.92, top = Math.max(cy - T * 4.4, (R.cy0 ? R.cy0() : cy) - T * 5, barBottom() + size * 1.35), a0 = c.globalAlpha;   // 天頂的紙：人站得偏南時往下挪；手機上格子小，讓到狀態列底下（紙翻到一半是斜的，多讓一點）
    c.save(); c.translate(cx, top + T * 0.55); c.scale(1, 0.36);
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, T * 6.4); gr.addColorStop(0, 'rgba(244,238,220,' + (0.9 * k).toFixed(3) + ')'); gr.addColorStop(0.55, 'rgba(240,230,204,' + (0.72 * k).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(232,218,184,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, T * 6.4, 0, Math.PI * 2); c.fill(); c.restore();
    rows.forEach((t, r) => { const L = [...t], w = T * 1.02, x0 = cx + (L.length - 1) / 2 * w; L.forEach((ch, i) => {   // 頭一個字在右邊，每個字也左右反
      const x = x0 - i * w, y = top + r * T * 1.12; c.setTransform(-s, 0, 0, s, x * s, y * s); c.globalAlpha = a0 * k; c.drawImage(R.glyph(ch, '#2a2118'), -size * 0.65, -size * 0.65, size * 1.3, size * 1.3); }); });
    c.setTransform(s, 0, 0, s, 0, 0); c.globalAlpha = a0;
  }

  // ---------- 五　算不算：透了以後，跟噎鳴說話 ----------
  function hairTalk(C, g, pre) {   // 他湊過來數那綹朱髮；后土接一句，指到亭去
    const v = vow(C), k = kind(C, g);
    const last = () => { v.hair = g.day(); g.talk(HOU(), [T_('「寫過的字，不隨便丟。」他沒有伸手來拿。', '“Words once written are not to be thrown away carelessly.” He does not reach out for it.', '「書かれた字は、むやみに捨てぬものだ」彼は手を伸ばさなかった。'),
      k === 'none' ? T_('「上頭有一座亭，是做這個的。就在囟的正上方。」', '“There is a pavilion up there, made for this. It stands right above the fontanel.”', '「表に、そのための亭がある。囟の真上だ」')
        : T_('「上頭有一座亭，是做這個的。就在那一行字的正上方。」', '“There is a pavilion up there, made for this. It stands right above that line.”', '「表に、そのための亭がある。あの一行の真上だ」')], OK()); save(g); };
    g.talk(YE(), (pre || []).concat([T_('他看見你身上那綹朱髮，湊過來數。', 'He notices the lock of vermilion hair you carry, and leans in to count.', '彼はあなたの持つ朱い髪のひと房に気づき、顔を寄せて数える。'),
      T_('「一、二、三。」他數得很輕。「爺爺還有三筆。」', '“One, two, three.” He counts very softly. “Grandfather still has three strokes.”', '「一、二、三」とても小さな声で数える。「おじいちゃん、まだ三画ある」')]), OK(last));
  }
  function countTalk(C, g, open) {
    const v = vow(C), k = kind(C, g), ans = (a, L) => () => { v.count = v.count || g.day(); v.ans = a; save(g); if (hair(g)) hairTalk(C, g, [L]); else { v.hair = g.day(); g.talk(YE(), [L], OK()); } };
    g.talk(YE(), open.concat(k === 'none' ? [] : [T_('「亮了，那行字我也看得見了。」他一個字一個字念完，扳起手指。', '“Now that it’s light, I can see that line too.” He reads it out word by word, then starts counting on his fingers.', '「明るくなって、あの一行がぼくにも見えるようになった」一字ずつ読み終えると、指を折りはじめた。')], [
      T_('「狼倒下去，過幾天又有一隻。鹿也是。我數過。」', '“A wolf falls, and a few days later there’s another. Deer too. I’ve counted.”', '「狼は倒れても、何日かすればまた一匹いる。鹿も。数えたから」'),
      k === 'none' ? T_('「爺爺只有一個。」他抬頭看你。「他還會不會回來？」', '“There’s only one Grandfather.” He looks up at you. “Will he come back?”', '「おじいちゃんは一人だけ」彼はあなたを見上げた。「また戻ってくる？」')
        : T_('「爺爺只有一個。」他抬頭看你。「他算不算？」', '“There’s only one Grandfather.” He looks up at you. “Does he count?”', '「おじいちゃんは一人だけ」彼はあなたを見上げた。「おじいちゃんは、数に入る？」')]),
    [{ label: k === 'none' ? T_('「不會了。」', '“No.”', '「もう戻らない」') : T_('「算。」', '“He counts.”', '「入る」'), fn: ans('yes', T_('他點點頭，收起一根手指。「那就是少了一個。」', 'He nods and folds one finger down. “Then that’s one missing.”', '彼はうなずいて、指を一本折った。「じゃあ、一つ足りない」')) },
      { label: T_('（說不出話）', '(You cannot speak)', '（言葉が出ない）'), fn: ans('mute', T_('他等了很久，自己收起一根手指。「我先記著。少了一個。」', 'He waits a long time, then folds one finger down by himself. “I’ll keep it in mind. One missing.”', '彼は長いあいだ待ち、それから自分で指を一本折った。「ぼくが覚えておく。一つ足りない」')) }]);
  }

  // ---------- 七　三筆：燒了朱髮再下來 ----------
  function ashTalk(C, g) {
    const v = vow(C), today = v.burnt === g.day();
    g.talk(HOU(), [T_('后土攤開手。手心裡一撮灰，排成三筆。', 'Houtu opens his hand. In his palm is a pinch of ash, laid out in three strokes.', '后土が手を開いた。手のひらにひとつまみの灰が、三画に並んでいる。'),
      today ? T_('「今天落下來的。」', '“It came down today.”', '「今日、落ちてきた」') : T_('「前些天落下來的。」', '“It came down some days ago.”', '「何日か前に、落ちてきた」'),
      T_('「缺的，寫不回來了。」他把手合上。「三筆，也是他。」', '“What is missing cannot be written back.” He closes his hand. “Three strokes are still him.”', '「欠けたところは、もう書き戻せない」彼は手を閉じた。「三画でも、父だ」')],
    OK(() => { v.ash = g.day(); g.talk(YE(), [T_('「我想把爺爺的名字寫下來。父親說，寫在紙上的會化。」', '“I want to write Grandfather’s name down. Father says what’s written on paper washes away.”', '「おじいちゃんの名前を書いておきたい。父さんは、紙に書いたものは溶けるって」'),
      T_('「那就寫在心裡。」他又扳起手指。「今天是第 ' + g.day() + ' 日。」', '“Then I’ll write it in my heart.” He starts counting on his fingers again. “Today is day ' + g.day() + '.”', '「じゃあ、心に書く」彼はまた指を折りはじめた。「今日は ' + g.day() + ' 日目」')], OK()); save(g); }));
  }

  // 結局以後跟后土（h）、噎鳴（y）說話：back.js 的 endTalk() 先問這裡；回 true 就是這裡說了
  function endTalk(C, g, who, n, open) {   // n：這個人的話說到第幾句；open：頭一句原本的話（還沒說過就接在前面）
    if (!ended(C, 'tou')) return false;
    const v = vow(C);
    if (v.burnt && !v.ash) { ashTalk(C, g); return true; }
    if (who === 'h') {
      if (v.read) return false;   // v0.10.138 以前就走到透的存檔：囟頂那一段沒演過，見到他時補上
      lineTalk(C, g, wished(g) === 'none' ? [] : [T_('他抬頭望著紙背的正中。光透下來以後，那裡看得見一行反著的字。反著，你還是認得。', 'He is looking up toward the middle of the back of the paper. Now that the light comes through, a line of writing shows there, reversed. Reversed, and still you know it.', '彼は紙の裏の真ん中を見上げている。光が透るようになって、そこに裏返しの一行が見える。裏返しでも、あなたにはわかる。')]); return true;
    }
    if (v.hair) return false;
    if (v.count) { if (hair(g)) { hairTalk(C, g); return true; } return false; }   // 說到一半關了頁：從數三筆接下去
    countTalk(C, g, n ? [] : [open]); return true;
  }
  const duanLines = (g) => ({   // 斷：噎鳴多說的兩句
    why: T_('「爺爺撞柱子，是想讓紙背也朝一回天。父親也是。」他說得很小聲。「現在還是黑的。」', '“Grandfather struck the Pillar because he wanted the back of the paper to face the sky for once. So did Father.” He says it very quietly. “And it’s still dark.”', '「おじいちゃんが柱にぶつかったのは、紙の裏にも一度、天を向かせたかったから。父さんもそう」とても小さな声で言った。「いまも、暗いまま」'),
    line: wished(g) === 'none' ? '' : T_('「那行字還在。父親不去看了。」', '“That line is still there. Father doesn’t go to look at it any more.”', '「あの一行はまだある。父さんは、もう見に行かない」'),
  });
  const noTurn = (C, g) => kind(C, g) === 'none' ? T_('「原來不必翻。」他抬頭看了看。', '“It turns out it need not turn.” He glances up.', '「めくるまでもなかったのだな」彼は上を見た。') : T_('「原來不必翻。」他又看了一遍那一行字。', '“It turns out it need not turn.” He reads that line over once more.', '「めくるまでもなかったのだな」彼はあの一行をもう一度読んだ。');   // 為什麼想翻紙，囟頂那一段說過了

  // ---------- 六　惜字亭：game.js 的 wishAt() 先問這裡；回 true 就是這裡說了 ----------
  const RITE = (C, g) => { const v = peek(C); return ended(C, 'tou') && !!v.hair && !v.burnt && hair(g) && !(g.player.wish && !g.player.redeemed); };   // 許了願還沒還的，先照第一章還願
  function pavilion(C, g) {
    const p = g.player, v = peek(C); if (g.under() || !(p.bosses || {})['共工']) return false;
    if (ended(C, 'duan') && !v.cold && hair(g) && !(p.wish && !p.redeemed)) {
      vow(C).cold = g.day(); save(g);
      g.talk(PAV(), [T_('惜字亭的爐灰是涼的。火舔了朱髮一下，又縮回去。三筆燒不掉。', 'The ash in the pavilion’s burner is cold. The fire licks at the vermilion hair once, then draws back. The three strokes will not burn.', '惜字亭の香炉の灰は冷たい。火は朱い髪をひと舐めして、また引っこんだ。三画は燃えない。'),
        T_('你把它收回身上。還是燙的。', 'You tuck it away again. It is still hot.', 'それを懐に戻す。まだ熱い。')], OK(), g.pavOpt()); return true;
    }
    if (!RITE(C, g)) return false;
    g.talk(PAV(), [T_('爐灰還溫著。爐底的磚縫裡，透上來一線光。', 'The ash in the burner is still warm. Through a crack in the bricks beneath it, a thread of light comes up.', '香炉の灰はまだ温かい。炉の底の煉瓦の隙間から、ひとすじの光が上ってくる。'),
      p.wish ? T_('上一回，你以為一個字也沒有化。', 'Last time, you believed not one word had washed away.', '前に来たときは、一字も溶かさなかったと思っていた。') : ''],
    [{ label: T_('放進去', 'Put them in', '入れる'), fn: () => burn(C, g) }, { label: T_('別的事', 'Something else', 'ほかのこと'), fn: () => g.wishAt(true) }, { label: T_('先不', 'Not now', '今はやめる'), fn: null }], g.pavOpt());
    return true;
  }
  function burn(C, g) {
    const p = g.player, t = p.trophies || (p.trophies = {}), k = wished(g), had = HAIR.filter(h => (p.bosses || {})[h[0]] && !(t[h[0]] && t[h[0]].burnt)), many = had.length > 1;
    const names = T_(had.map(h => h[1]).join('，'), had.map(h => h[2]).join(', '), had.map(h => h[3]).join('、'));
    g.talk(PAV(), [had.length ? T_(names + (many ? '，一樣一樣放進去。都是倒下就不再回來的。' : '，先放進去。也是倒下就不再回來的。'), root.EN.cap(names) + (many ? ': you put them in one by one. Each comes from something that fell and will never come back.' : ' goes in first. It, too, comes from something that fell and will never come back.'), names + (many ? 'を、一つずつ入れる。どれも、倒れたらもう戻らないものだ。' : 'を先に入れる。これも、倒れたらもう戻らないものだ。')) : '',
      T_('最後是朱髮。還是燙的。', 'Last, the vermilion hair. It is still hot.', '最後に、朱い髪。まだ熱い。'),
      T_('三筆，從上往下，一筆一筆地燒。灰沒有留在爐裡，順著那一線光，往下落。', 'Three strokes, burning from the top down, one stroke at a time. The ash does not stay in the burner; it follows the thread of light and falls.', '三画が、上から下へ、一画ずつ燃えていく。灰は炉に残らず、あのひとすじの光を伝って、下へ落ちていった。'),
      k === 'early' ? T_('願沒有守住。少了一個。', 'The vow was not kept. One is missing.', '願は守れなかった。一つ足りない。') : k === 'late' ? T_('許願的時候，已經少了一個。', 'When you made the vow, one was already missing.', '願をかけたとき、もう一つ足りなかった。') : T_('你一直沒有在這裡許過願。少了一個。', 'You never made a vow here. One is missing.', 'あなたはここで願をかけたことがない。一つ足りない。')],
    [{ label: T_(BOTH[0], BOTH[1], BOTH[2]), fn: () => vowAgain(C, g, had) }], g.pavOpt());
  }
  function vowAgain(C, g, had) {
    const p = g.player, v = vow(C), day = g.day(); if (v.burnt) return;
    v.burnt = day; for (const id of had.map(h => h[0]).concat('共工')) { const t = p.trophies[id] || (p.trophies[id] = { n: id === '共工' ? '朱髮' : HAIR.find(h => h[0] === id)[1], day, shown: true }); t.burnt = day; }
    if (root.SFX && SFX.learn) SFX.learn(); if (g.renderer) g.renderer.shake = 0.3;
    g.toast(T_('又許了一個願', 'A vow, once more', 'もう一度、願を'), T_('灰順著光，落到紙背去了。后土和噎鳴在下面。', 'The ash has gone down along the light, to the back of the paper. Houtu and Yeming are below.', '灰は光を伝って、紙の裏へ落ちていった。下には后土と噎鳴がいる。'), 10000, { k: 'event', at: g.facing(), seal: '願' });
    if (!p.wish && g.redeem) { g.redeem(true, true); return; }   // 從沒許過的：這就是第一次許願，照第一章補許即還（結語照放）
    if (g.fx) g.fx.push({ type: 'float', x: p.x, y: p.y - 0.6, text: '願', color: G.INK.red, t: 0, dur: 1.6 }); save(g);
  }
  function ashNote(C) {   // 惜字亭平常那句「亭裡那爐灰還溫著。」換成什麼（''：照舊）
    const v = peek(C); if (ended(C, 'duan')) return T_('亭裡那爐灰是涼的。', 'The ash in the burner is cold. ', '香炉の灰は冷たい。');
    return ended(C, 'tou') ? T_('亭裡那爐灰還溫著，爐底的磚縫裡透上來一線光。', 'The ash in the burner is still warm, and a thread of light comes up through a crack in the bricks beneath it. ', '香炉の灰はまだ温かく、炉の底の煉瓦の隙間から、ひとすじの光が上ってくる。') : '';
  }
  function again(C, g) { const v = peek(C); return v.burnt && !(g.player.wish && g.player.wish.both) ? T_('第 ' + v.burnt + ' 日，你又許了一個：' + BOTH[0], 'On day ' + v.burnt + ' you made another vow: ' + BOTH[1], v.burnt + '日目に、もう一つ願をかけた：' + BOTH[2]) : ''; }   // 還願以後又許的那一句（惜字亭、見聞錄）

  // ---------- 八　碑的最後一行：三筆的事說完以後，天柱下的碑多了一行 ----------
  function stele(C, g) {
    const v = peek(C); if (!ended(C, 'tou') || !v.ash) return null;
    const first = !v.stele; if (first) { vow(C).stele = g.day(); save(g); }
    return { note: first ? T_('（底下多了一行，墨還沒有乾。）', '(There is a new line at the bottom. The ink is still wet.)', '（下に一行ふえている。墨はまだ乾いていない。）') : '',
      text: T_('我沒有再翻它。我把紙舉起來，對著太陽看。兩面的字疊在一起，都亮了。先生說，這樣讀不了。我說，讀得了。', 'I did not turn it over again. I held the paper up and looked at it against the sun. The words on both sides lay over one another, and all of them were bright. Teacher said it cannot be read that way. I said it can.', 'わたしはもう紙をめくらなかった。紙を持ち上げて、お日さまに透かして見た。両面の字が重なって、みんな光っていた。先生は、それでは読めないと言った。わたしは、読めると言った。') };
  }

  // ---------- 見聞錄、下一步 ----------
  function journal(C, g, li) {   // 「后土與噎鳴」底下：說過、燒過的才寫
    const v = peek(C), k = kind(C, g); let h = '';
    if (v.read && k !== 'none') h += li(T_('囟頂那一行反著的字，是你在惜字亭說過的：「' + LINE + '」（第 ' + v.read + ' 日讀到）', 'The reversed line above the fontanel is what you said at the Pavilion of Cherished Words: “I will not let a single word on this paper wash away.” (read on day ' + v.read + ')', '囟の上の裏返しの一行は、あなたが惜字亭で口にしたことだった：「この紙の上の字は、一つも溶かさせない。」（' + v.read + '日目に読んだ）'));
    if (v.hair && !v.burnt && hair(g)) h += li(T_('朱髮還剩三筆。后土說，上頭有一座亭，是做這個的。', 'Three strokes of the vermilion hair are left. Houtu says there is a pavilion up above, made for this.', '朱い髪はまだ三画残っている。后土は、表にそのための亭があると言った。'));
    if (v.burnt) h += li(T_('朱髮在惜字亭焚了（第 ' + v.burnt + ' 日），灰落到紙背。你許的是：' + BOTH[0], 'The vermilion hair was burned at the pavilion (day ' + v.burnt + ') and its ash fell to the back of the paper. Your vow: ' + BOTH[1], '朱い髪を惜字亭で焼き（' + v.burnt + '日目）、灰は紙の裏へ落ちた。かけた願：' + BOTH[2]));
    if (v.ash) h += li(T_('三筆的灰在后土手裡。噎鳴把爺爺的名字寫在心裡。', 'The ash of the three strokes is in Houtu’s hand. Yeming has written his grandfather’s name in his heart.', '三画の灰は后土の手の中にある。噎鳴はおじいちゃんの名前を心に書いた。'));
    if (v.cold) h += li(T_('惜字亭的爐灰是涼的，朱髮燒不掉，還在你身上。', 'The ash at the pavilion is cold. The vermilion hair will not burn; you still carry it.', '惜字亭の灰は冷たく、朱い髪は燃えない。まだあなたが持っている。'));
    return h;
  }
  function nextStep(C, g) {   // 一次只有一條：聽噎鳴問 → 送朱髮到亭 → 再下紙背 → 讀碑；斷的只提亭
    const p = g.player, v = peek(C), under = g.under(), s = st(C), pv = p.pavilion, gs = p.gongStele, gt = s.houtu && ((C.back && C.back.gates) || []).find(o => o.id === s.houtu.gate);
    const where = under && gt ? { at: C.whereText(gt.x, gt.y) } : {}, down = under ? '' : T_('面向天柱下的地縫按 E 下去。', ' Face the rift beneath the Pillar and press E to go down.', '天柱の下の裂け目に向いて E で下りる。');
    if (ended(C, 'duan')) return !under && !v.cold && hair(g) && pv ? { id: 'ch2-vow', cat: 'main', w: 34, help: '還願', at: C.whereText(pv.x, pv.y), t: T_('回惜字亭看看', 'Go back to the pavilion', '惜字亭に戻ってみる'), d: T_('共工的那綹朱髮還在你身上，還是燙的。面向惜字亭按 E。', 'You still carry Gonggong’s lock of vermilion hair, and it is still hot. Face the Pavilion of Cherished Words and press E.', '共工の朱い髪のひと房をまだ持っていて、まだ熱い。惜字亭に向いて E。') } : null;
    if (!ended(C, 'tou')) return null;
    if (!v.hair) return Object.assign({ id: 'ch2-vow', cat: 'main', w: 62, help: '根下的人', t: T_('去看后土和噎鳴', 'Go and see Houtu and Yeming', '后土と噎鳴に会いに行く'), d: T_('光透下來了。他們回到第一條若木的根下，噎鳴有話要問你。', 'The light has come through. They are back beneath the first Ruomu root, and Yeming has something to ask you.', '光が透った。二人は最初の若木の根の下に戻っていて、噎鳴があなたに聞きたいことがある。') + down }, where);
    if (!v.burnt) return !hair(g) ? null : Object.assign({ id: 'ch2-vow', cat: 'main', w: 62, help: '還願', t: T_('把朱髮送到惜字亭', 'Take the vermilion hair to the pavilion', '朱い髪を惜字亭へ届ける'), d: T_('寫過的字不隨便丟。惜字亭在地上、你被寫出來的地方附近：面向它按 E。', 'Words once written are not to be thrown away carelessly. The Pavilion of Cherished Words is above ground, near the place where you were written: face it and press E.', '書かれた字は、むやみに捨てない。惜字亭は表の、あなたが書かれた場所の近くにある：向かって E。') }, !under && pv ? { at: C.whereText(pv.x, pv.y) } : {});
    if (!v.ash) return Object.assign({ id: 'ch2-vow', cat: 'main', w: 62, help: '根下的人', t: T_('再下一次紙背', 'Go down to the back of the paper once more', 'もう一度、紙の裏へ下りる'), d: T_('灰順著光落下去了。后土和噎鳴在第一條若木的根下。', 'The ash fell along the light. Houtu and Yeming are beneath the first Ruomu root.', '灰は光を伝って落ちていった。后土と噎鳴は最初の若木の根の下にいる。') + down }, where);
    if (!v.stele && gs) return Object.assign({ id: 'ch2-vow', cat: 'main', w: 50, help: '地維（下一章的鑰）', t: T_('再讀一遍天柱下的碑', 'Read the stele beneath the Pillar again', '天柱の下の碑をもう一度読む'), d: T_('地縫旁那塊碑，底下多了一行。面向它按 E。', 'There is a new line at the bottom of the stele beside the rift. Face it and press E.', '裂け目のそばの碑の下に、一行ふえている。向かって E。') }, under ? {} : { at: C.whereText(gs.x, gs.y) });
    return null;
  }

  root.CH2_VOW = { LINE, BOTH, READ_HOLD, wished, kind, hair, yemingLines, mudDue, mudAt, mudTick, mudTalk, hundunTalk, drawLine, countTalk, endTalk, duanLines, noTurn, pavilion, ashNote, again, stele, journal, nextStep };
})(typeof window !== 'undefined' ? window : globalThis);

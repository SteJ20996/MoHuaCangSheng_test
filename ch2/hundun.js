// 第二章：渾敦與囟（終幕第二段；v0.10.60，使用者：「照建議」「好」，docs/DAILY.md〈一百九十八〉〈二百零八〉〈二百一十〉〈二百一十二〉）
// 天柱下立冬那一戰，「說」說動后土以後：他鬆了手，可是網已經收了——「綱舉目張」，網裡卡著的東西順著總繩往圓心去，在囟裡聚成渾敦。
// 后土帶你順總繩滑到囟（v0.10.52 網目教過「繩走得過去」），他留在囟邊握著繩，讓紙翻得慢一點。
// 引文（2026-11-27 對過維基文庫本）：
//   〈西山經〉「有神焉，其狀如黃囊，赤如丹火，六足四翼，渾敦無面目，是識歌舞，實為帝江也」
//   《莊子·應帝王》「儵與忽謀報渾沌之德，曰：『人皆有七竅，以視聽食息，此獨无有，嘗試鑿之。』日鑿一竅，七日而渾沌死。」
// 打法（三樣都是兩章的大小魔王沒有的，合「招式不重複」）：
//   無面目：沒有正面、沒有朝向的記號，招從身上任何一面出來；不走。
//   識歌舞：招落在戰鬥音樂的拍子上（game.js 的 fightClock：有音樂照音樂的拍，沒有照遊戲時間數）；地上一圈跟著拍子亮。
//     「歌」：幾道從身上射出去的直線（每一道到囟邊），拍子一到，站在線上的挨打。
//     「舞」：四翼掃兩個對角的象限（東北與西南、或西北與東南，輪著），拍子一到，站在那兩塊的挨打；兩條軸線上是空的。
//     兩下換一種（歌、歌、舞、舞……）；預告照難度提早二到三拍。
//   鑿七竅：沒有命條；刀劍打上去「沒有要害」。身上輪著亮一竅（身子邊上八格之一），繞到那一面、面向它、拿鎬鑿；
//     一竅要鑿幾下照難度（二到五），中間挨了打就要重來那一竅。七竅都開，渾敦不死——散成光，光從兩面穿過去，就是「透」。
//   紙還在翻：后土握著繩，翻得慢一半；開打時他先把紙頂回一半（最多翻到一半）。紙翻滿了算「翻」（回到立冬前三天）。
//   死在囟裡照紙背的死法；回來時紙翻到哪裡、竅開了幾個都照舊，在地縫面向「罅」按 E 可以順著總繩再滑過去。
// 結局（使用者照建議定）：「我沒騙你。」只在「透」說前半句；渾敦鑿完不死、散成光。
(function (root) {
  'use strict';
  const U = root.U, G = root.G, DB = G.DB, tr = root.tr;
  const T_ = (zh, en, ja) => tr(zh, en, ja);
  const H = {
    R: 10,   // 囟裡打開的那一塊（圓心半徑十格）；外面照舊是囟（打不碎）
    need: { story: 2, easy: 3, normal: 4, hard: 5 },   // 一竅要鑿幾下
    every: { story: 2, easy: 2, normal: 1, hard: 1 },   // 幾小節出一招
    warn: { story: 3, easy: 3, normal: 2, hard: 2 },    // 預告提早幾拍
    dmg: { story: 6, easy: 10, normal: 16, hard: 22 },
    spokes: { story: 2, easy: 3, normal: 3, hard: 4 },  // 「歌」幾道線
    flipK: 0.5, pCap: 0.5,   // 后土握著繩：翻得慢一半；開打時紙最多翻到一半
    sta: 2, cd: 0.3, bpm: 158,   // 鑿一下耗力二、隔○點三息；沒有拍子時照共工那首數
  };
  const D8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];   // 竅在身子邊上八格之一（北起順時鐘）
  const SEVEN = 7;
  // 三種地：身子（不能走、發紅光）、亮著的竅、開了的竅（天窗，白光）；字由 drawLit 畫，地上本身不寫字
  const TILE = {
    '渾': { name: '渾敦', en: 'Hundun', ja: '渾敦', light: 6, lightCol: [232, 110, 70], flavor: '渾敦：網裡卡著的東西順著總繩聚到囟裡，聚成的一團。〈西山經〉「其狀如黃囊，赤如丹火，六足四翼，渾敦無面目，是識歌舞」。', enFlavor: 'Hundun: what was caught in the net, drawn along the headrope into the fontanel and gathered into one mass. “It looks like a yellow sack, red as cinnabar fire, with six feet and four wings; Hundun has no face, and it knows song and dance” (Classic of the Western Mountains).', jaFlavor: '渾敦：網に掛かっていたものが総縄を伝って囟に集まり、ひと塊になったもの。〈西山経〉「其の状は黄嚢の如く、赤きこと丹火の如し、六足四翼、渾敦にして面目無く、是れ歌舞を識る」。' },
    '竅': { name: '竅', en: 'opening', ja: '竅', light: 3, lightCol: [255, 214, 140], flavor: '竅：渾敦身上亮著的那一處。拿鎬面向它鑿。《莊子·應帝王》「人皆有七竅，以視聽食息，此獨无有，嘗試鑿之」。', enFlavor: 'An opening: the glowing spot on Hundun. Face it with a pick and chisel. “All men have seven openings, to see, hear, eat and breathe; this one alone has none. Let us try boring them” (Zhuangzi, Fit for Emperors and Kings).', jaFlavor: '竅：渾敦の身に光っている所。つるはしを持って向かい、鑿つ。《荘子・応帝王》「人皆七竅有りて、以て視聴食息す。此れ独り有ること無し。嘗試みに之を鑿たん」。' },
    '光': { name: '天窗', en: 'skylight', ja: '天窓', light: 8, lightCol: [236, 242, 255], flavor: '天窗：鑿開的竅。光從這裡穿過紙，兩面都看得見。', enFlavor: 'A skylight: an opening chiselled through. Light passes through the paper here, seen from both sides.', jaFlavor: '天窓：鑿ち開けた竅。ここから光が紙を透り、両面から見える。' },
  };
  for (const ch in TILE) {
    const t = TILE[ch];
    DB[ch] = Object.assign({ ch, s: 9, walk: 0, kind: 'rock', vis: [0.9, 0], flam: 0, ink: '#e8794f', back: true }, t);
  }
  if (G.BACK_INK) { G.BACK_INK['渾'] = '#e8794f'; G.BACK_INK['竅'] = '#ffd68c'; G.BACK_INK['光'] = '#eef2ff'; }
  const diffOf = (g) => (g.diff && H.need[g.diff.key] !== undefined ? g.diff.key : 'normal');
  const st = (C) => C.st();
  const run = (C) => C._hundun || (C._hundun = { next: undefined, pat: null, n: 0, q: 0, flash: null, cd: 0, beat: 0 });   // 這一場的拍子與預告（不進存檔）
  const ringIn = (x, y) => Math.hypot(x, y) <= H.R;
  const body = (x, y) => Math.max(Math.abs(x), Math.abs(y)) <= 1;

  function state(C) { const s = st(C); return s.hundun || null; }
  function active(C) { const h = state(C), f = st(C).flip; return !!(h && !h.done && f && !f.done); }
  function inArena(C, g) { const p = g.player; return g.under() && ringIn(p.x, p.y); }
  function opened(h) { return h.open && h.open.length ? h.open : h.done ? [0, 1, 2, 3, 4, 5, 6] : []; }   // v0.10.80（檢查報告④）實際開了哪幾竅：地形、紙背的畫、地上的天窗都照這一份（v0.10.60 以前就透了的存檔沒有紀錄，照北起順時鐘七竅，跟 back.js 的 skyOpen() 一樣）
  function pending(C) { const h = state(C), s = st(C), f = s.flip; return !!(h && h.done && f && !f.done && !s.end); }   // v0.10.80（檢查報告①）七竅鑿完了、還沒結成「透」（后土那段話還沒按，或按之前存了檔）
  function litTile(h) { const d = D8[h.lit]; return d ? [d[0], d[1]] : null; }

  function build(C) {   // 把囟正中那一塊打開：圓心半徑十格是地，正中三乘三是渾敦的身子
    const B = C.back, h = state(C); if (!B || !h) return;
    for (let y = -H.R; y <= H.R; y++) for (let x = -H.R; x <= H.R; x++) {
      if (!ringIn(x, y)) continue;
      let ch = '白';
      if (body(x, y)) { const i = D8.findIndex(d => d[0] === x && d[1] === y); ch = i >= 0 && opened(h).indexOf(i) >= 0 ? '光' : h.done ? '白' : i === h.lit ? '竅' : '渾'; }   // v0.10.80（檢查報告④）原本鑿完了九格都寫成天窗：只有鑿開的七竅是天窗，渾敦散了的地方是空地
      if (B.get(x, y) !== ch) B.set(x, y, ch);
    }
  }
  function fixOld(C) {   // v0.10.84（檢查報告 12-01 ③）v0.10.80 以前鑿完的存檔，紙背的格把身子三乘三都存成了天窗「光」：讀檔時只留真的鑿開的七竅，其餘兩格（正中、沒鑿的那一竅）改回空地。只動身子那九格裡還是「光」的（玩家放不了「光」），別的不碰
    const B = C.back, h = state(C); if (!B || !h || !h.done) return 0;
    const op = opened(h); let n = 0;
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const i = D8.findIndex(d => d[0] === x && d[1] === y); if (i >= 0 && op.indexOf(i) >= 0) continue; if (B.get(x, y) === '光') { B.set(x, y, '白'); n++; } }
    return n;
  }
  function unbuild(C) {   // 翻了（回到立冬前三天）：囟封回去
    const B = C.back; if (!B) return;
    for (let y = -H.R; y <= H.R; y++) for (let x = -H.R; x <= H.R; x++) if (ringIn(x, y) && B.get(x, y) !== '囟') B.set(x, y, '囟');
  }
  function pickLit(h) { const left = D8.map((d, i) => i).filter(i => h.open.indexOf(i) < 0 && i !== h.lit); return left.length ? left[Math.floor(Math.random() * left.length)] : -1; }

  function begin(C, g) {   // 「說」說動了，選「讓光穿過去」：網收了，渾敦在囟裡
    const s = st(C), f = s.flip; if (!f || f.done) return;
    if (!s.hundun || s.hundun.done) s.hundun = { at: g.day(), open: [], lit: -1, hits: 0 };   // 上一回鑿完的（只有測試會再來一次）從頭來
    const h = s.hundun; if (h.lit < 0) h.lit = pickLit(h);
    f.p = Math.min(f.p, H.pCap); f.stag = 0; C.bracing = false;
    C.backEnts.list = C.backEnts.list.filter(e => !(e.type === '土伯' && e.gate === 'flip'));
    build(C);
    g.talk(T_('后土', 'Houtu', '后土'), [
      T_('他鬆了手，總繩卻還在往回收，一寸一寸，自己收。', 'He lets go, yet the headrope keeps drawing in, inch by inch, of its own accord.', '彼は手を離した。なのに総縄はひとりでに、少しずつ手繰られていく。'),
      T_('「網收了，收不回來。」他望著紙背的正中。「網裡卡著的東西，都順著繩往囟去了——聚成了一團。」', '“The net has closed; it will not open again.” He looks toward the centre of the back of the paper. “Everything caught in it is being drawn along the rope to the fontanel — gathered into one mass.”', '「網は閉じた。もう戻らない」彼は紙の裏の真ん中を見た。「網に掛かっていたものが、みな縄を伝って囟へ行った——ひと塊になって」'),
      T_('「渾敦無面目。」他把總繩遞過來。「順著它過去。我在囟邊拉住，讓紙翻得慢一點。」', '“Hundun has no face.” He holds the headrope out to you. “Follow it across. I will hold it at the edge of the fontanel and slow the turning.”', '「渾敦にして面目無し」彼は総縄を差し出した。「これを伝って行け。囟の縁で私が押さえて、紙のめくれを遅くする」'),
    ], [{ label: T_('順著總繩過去', 'Follow the headrope across', '総縄を伝って行く'), fn: () => toHub(C, g) }]);
  }
  function houtuAt(C) {   // 后土在囟邊握著繩（原本在地縫下的那一個走過來；收掉了就再請出來）
    const E = C.backEnts, x = -1, y = H.R - 1; let e = E.list.find(o => o.type === '后土');
    if (!e) e = E.add('后土', x, y, { moveT: 2 });
    else if (U.cheb(e.x, e.y, x, y) > 1) { e.x = e.rx = x; e.y = e.ry = y; }
    if (e) { e.fx = 0; e.fy = -1; }
    return e;
  }
  function hasPick(g) {   // 具欄或囊裡有沒有鎬（石鎬、鋼鎬、鎢鋼鎬）
    const p = g.player, isPick = (n) => (G.ITEMS[n] || {}).tool === '鎬';
    if ((p.tools || []).some(t => t && isPick(t.n))) return true;
    for (const n in G.ITEMS) if (isPick(n) && g.count && g.count(n) > 0) return true;
    return false;
  }
  function toHub(C, g) {
    const h = state(C); if (!h || h.done) return false;
    build(C);
    const x = 0, y = H.R - 1; C.switchTo('back', x, y); const p = g.player; p.fx = 0; p.fy = -1;
    houtuAt(C);
    run(C).next = undefined; run(C).pat = null;
    if (!hasPick(g)) g.message(T_('你身上沒有鎬，鑿不開竅。跟后土說話，順著總繩回地縫去拿。', 'You have no pick on you, so you cannot chisel the openings. Speak to Houtu and follow the headrope back to the rift to fetch one.', 'つるはしを持っていないので竅を鑿てない。后土と話し、総縄を伝って裂け目へ戻って取ってこい。'));
    if (p.creatures && p.creatures.indexOf('渾敦') < 0) p.creatures.push('渾敦');   // v0.10.73：魔物誌「幽都」的渾敦那一張照這個翻開（牠是地形，saw() 記不到）
    if (!h.tip) {
      h.tip = g.day();
      g.toast(T_('渾敦', 'Hundun', '渾敦'), T_('「渾敦無面目，是識歌舞。」牠沒有正面，招落在拍子上：聽鼓，看地上那一圈。刀劍打不著要害——拿鎬，繞到亮著的那一竅，面向它鑿。七竅都開，光就透過去。紙還在翻，別拖。', '“Hundun has no face… it knows song and dance.” It has no front, and its blows land on the beat: listen to the drums, watch the ring on the floor. Blades find nothing to strike — take a pick, go round to the opening that glows, face it and chisel. Open all seven and the light passes through. The paper is still turning; don’t dawdle.', '「渾敦にして面目無く、是れ歌舞を識る」正面がなく、技は拍子に落ちる：太鼓を聴き、床の輪を見よ。刀剣では急所に届かない——つるはしを持ち、光っている竅の側へ回り、向かって鑿て。七竅すべて開けば光が透る。紙はまだめくれている、ぐずぐずするな。'), 12000, { k: 'event', seal: '渾敦' });
    }
    return true;
  }
  function talk(C, g) {   // 翻紙中跟后土說話（地縫旁）：渾敦還在，再順著繩過去；在囟裡說話：順著繩回地縫（沒帶鎬的出路）
    if (pending(C)) { finishTalk(C, g); return true; }   // v0.10.80 鑿完了還沒結：跟他說話就是那段話
    const h = state(C); if (!active(C)) return false;
    const n = h.open.length, nTxt = n ? T_('（七竅開了 ' + n + ' 竅）', ' (' + n + ' of seven opened)', '（七竅のうち ' + n + ' 竅開いた）') : '';
    if (inArena(C, g)) {
      g.talk(T_('后土', 'Houtu', '后土'), [T_('他握著總繩，沒有回頭。「要回去，就順著繩回去；還要來，也順著它來。紙不等人。」', 'He holds the headrope and does not look round. “If you must go back, follow the rope back; to come again, follow it here. The paper won’t wait.”', '彼は総縄を握ったまま振り返らない。「戻るなら縄を伝って戻れ。また来るなら、これを伝って来い。紙は待たない」') + nTxt],
        [{ label: T_('順著總繩回地縫', 'Follow the headrope back to the rift', '総縄を伝って裂け目へ戻る'), fn: () => { const at = C.landing('back'); if (at) C.switchTo('back', at[0], at[1]); } }, { label: T_('留下', 'Stay', '残る') }]);
      return true;
    }
    g.talk(T_('后土', 'Houtu', '后土'), [T_('「渾敦還在囟裡。」他握著繩，沒有回頭。「順著繩過去。」', '“Hundun is still in the fontanel.” He holds the rope and does not look round. “Follow it across.”', '「渾敦はまだ囟にいる」彼は縄を握ったまま振り返らない。「縄を伝って行け」') + nTxt],
      [{ label: T_('順著總繩過去', 'Follow the headrope across', '総縄を伝って行く'), fn: () => toHub(C, g) }, { label: T_('先不', 'Not now', 'やめておく') }]);
    return true;
  }
  function askCrack(C, g) {   // 地縫（紙背這一面）：渾敦在的時候，翻紙中爬不上去，可以順著總繩到囟
    if (!active(C) || !g.under()) return false;
    // v0.10.95（巡檢補缺口，DAILY〈二百五十七〉）后土在囟邊握著繩、不在地縫旁：這一問是地縫的小籤，貼著你面向的那一格。原本借他的口說，標題寫后土、他又不在畫面裡，框只好置中、蓋住你
    const n = state(C).open.length, nTxt = n ? T_('（七竅開了 ' + n + ' 竅）', ' (' + n + ' of seven opened)', '（七竅のうち ' + n + ' 竅開いた）') : '';
    g.talk(T_('幽都 · 地縫', 'Youdu · the rift', '幽都 · 地の裂け目'), [T_('總繩從縫邊一直繃到囟，后土在那頭握著。渾敦還在囟裡。', 'The headrope runs taut from the edge of the rift all the way to the fontanel; Houtu holds it at the far end. Hundun is still in the fontanel.', '総縄は裂け目の縁から囟までぴんと張られ、向こうの端を后土が握っている。渾敦はまだ囟にいる。') + nTxt],
      [{ label: T_('順著總繩過去', 'Follow the headrope across', '総縄を伝って行く'), fn: () => toHub(C, g) }, { label: T_('先不', 'Not now', 'やめておく') }], { obj: g.facing() });
    return true;
  }

  function flipTick(C, g, dt) {   // 后土握著繩：照舊翻，慢一半；不剪、不頂、不攔、不繃
    const s = st(C), f = s.flip; if (pending(C)) { C.bracing = false; return true; }   // v0.10.80 鑿完了、還沒結：紙停著不翻、不拉，等后土那段話
    if (!active(C)) return false;
    C.bracing = false; f.stag = 0;
    f.p = Math.min(1, U.r4(f.p + H.flipK / 360 * dt));
    if (f.p >= 1) { C.flipOver('fan'); return true; }
    if (C.flipBar) C.flipBar();
    return true;
  }

  function barText(C, g) {   // 守紙那一條：渾敦在的時候改寫——后土握著繩、不打不剪不頂；寫鑿了幾竅、怎麼鑿
    if (!active(C)) return null;
    const f = st(C).flip, h = state(C), n = Math.floor(f.p * 10), NUM = '零一二三四五六七八九十', k = h.open.length;
    const head = T_('紙在翻：' + NUM[n] + '成（后土握著繩，慢一半）　渾敦：七竅開了' + NUM[k] + '竅', 'The paper is turning: ' + (n * 10) + '% (Houtu holds the rope; half speed) · Hundun: ' + k + ' of seven opened', '紙がめくれている：' + n + '割（后土が縄を押さえ、半分の速さ）　渾敦：七竅のうち ' + k + ' 竅開いた');
    const how = inArena(C, g) ? T_('鑿：拿鎬面向亮著的竅按 E　躲：地上發紅的地方，拍子一到就挨打', 'Chisel: pick in hand, face the glowing opening, E · Dodge: wherever the floor glows red, the beat hits', '鑿つ：つるはしを持って光る竅に向かい E　避ける：床の赤く光る所は拍子とともに打たれる')
      : T_('面向地縫按 E，或跟后土說話：順著總繩到囟', 'Face the rift and press E, or speak to Houtu: follow the headrope to the fontanel', '裂け目に向かって E、または后土と話す：総縄を伝って囟へ');
    return { head, how };
  }
  function beatNow(C, g, dt) {   // 拍子：照 game.js 的 fightClock（有音樂照音樂）；沒有就自己照遊戲時間數
    const r = run(C), clk = g.fightClock;
    if (clk && clk.kind) return clk.beat;
    r.beat = U.r4(r.beat + dt * H.bpm / 60); return r.beat;
  }
  function pattern(C, g) {   // 兩下換一種：歌、歌、舞、舞……
    const r = run(C), dk = diffOf(g), keys = new Set(), song = Math.floor(r.n / 2) % 2 === 0;
    if (song) {
      const ds = D8.map((d, i) => i).sort(() => Math.random() - 0.5).slice(0, H.spokes[dk]);
      for (const i of ds) { const d = D8[i]; for (let k = 2; k <= H.R; k++) { const x = d[0] * k, y = d[1] * k; if (ringIn(x, y)) keys.add(x + ',' + y); } }
      return { kind: 'song', keys, dirs: ds };
    }
    r.q = (r.q + 1) % 2;
    for (let y = -H.R; y <= H.R; y++) for (let x = -H.R; x <= H.R; x++) {
      if (!ringIn(x, y) || Math.max(Math.abs(x), Math.abs(y)) < 2 || !x || !y) continue;
      const ne = x > 0 && y < 0, sw = x < 0 && y > 0, nw = x < 0 && y < 0, se = x > 0 && y > 0;
      if (r.q === 0 ? ne || sw : nw || se) keys.add(x + ',' + y);
    }
    return { kind: 'dance', keys, q: r.q };
  }
  function tick(C, g, dt) {
    const h = state(C); if (!h) return;
    if (pending(C) && run(C).hold > 0) { run(C).hold = U.r4(run(C).hold - dt); if (run(C).hold > 0) return; }   // v0.10.138 第七竅開了：光先亮一會兒，囟頂那一行反字透出來，他才開口
    if (pending(C)) { if (!g.talking && !g.paused && !C.ending && !(root.CH2_END && root.CH2_END.on)) finishTalk(C, g); return; }   // v0.10.80（檢查報告①）鑿完了還沒結：把后土那段話再端出來，按了就是「透」
    if (!active(C)) return;
    const r = run(C); if (r.cd > 0) r.cd = Math.max(0, r.cd - dt);
    if (!inArena(C, g) || g.paused) return;
    if (C.back && C.back.get(0, 0) !== '渾') build(C);   // 讀檔回來（紙背的格沒存下這一團）：照竅的紀錄再聚一次
    houtuAt(C);
    const dk = diffOf(g), every = H.every[dk] * 4, warn = H.warn[dk], beat = beatNow(C, g, dt);
    if (r.next === undefined || r.next < beat - 1 || r.next > beat + every + warn + 1) { r.next = Math.ceil((beat + warn + 0.01) / 4) * 4; r.pat = null; }   // 頭一回、暫停回來、換了一首：從下一個夠早預告的小節頭算起
    if (!r.pat && beat >= r.next - warn) r.pat = pattern(C, g);
    if (r.pat && beat >= r.next) {
      const p = g.player, k = p.x + ',' + p.y;
      if (!p.dead && r.pat.keys.has(k)) {
        const d = g.hurt(H.dmg[dk], '力', { name: '渾敦', big: true });
        if (d > 0) {
          p.hurtT = 6; if (g.renderer) g.renderer.shake = 0.45;
          const lost = h.hits > 0; h.hits = 0;
          g.message(T_((r.pat.kind === 'song' ? '渾敦的歌掃過來' : '渾敦的翼掃過來') + '，命 −' + Math.round(d) + '。' + (lost ? '鑿到一半被打斷，這一竅要重來。' : ''), (r.pat.kind === 'song' ? 'Hundun’s song sweeps over you' : 'Hundun’s wings sweep over you') + '. HP −' + Math.round(d) + '.' + (lost ? ' You were interrupted mid-chisel; this opening starts over.' : ''), (r.pat.kind === 'song' ? '渾敦の歌が掃いた' : '渾敦の翼が掃いた') + '。命 −' + Math.round(d) + '。' + (lost ? '鑿つ途中で遮られ、この竅はやり直しだ。' : '')));
        }
      }
      r.flash = { pat: r.pat, at: performance.now() }; r.pat = null; r.n++; r.next += every;
    }
  }

  function gather(C, g, t, e) {   // 面向渾敦的身子按 E：亮著的竅拿鎬鑿；別的地方「沒有要害」
    if (!g.under() || e) return false;
    const ch = C.back.get(t.x, t.y); if (ch !== '渾' && ch !== '竅' && ch !== '光') return false;
    const h = state(C), p = g.player;
    if (ch === '光') { g.message(T_('這一竅開了，光從這裡穿過去。', 'This opening is through; the light passes here.', 'この竅は開いた。光がここを透る。')); return true; }
    if (!active(C)) return true;
    const tool = g.activeTool ? g.activeTool() : null, pick = !!tool && (G.ITEMS[tool.n] || {}).tool === '鎬';
    if (ch === '渾') {
      g.fx.push({ type: 'float', x: t.x, y: t.y - 0.3, text: T_('沒有要害', 'nothing to strike', '急所なし'), color: '#e8794f', t: 0, dur: 0.9 }); if (root.SFX && SFX.fail) SFX.fail();
      g.message(T_('渾敦無面目，打哪裡都沒有要害。繞到亮著的那一竅去，拿鎬鑿。', 'Hundun has no face; there is nowhere to strike. Go round to the opening that glows and chisel it with a pick.', '渾敦には面目がなく、どこを打っても急所がない。光っている竅の側へ回り、つるはしで鑿て。'));
      return true;
    }
    if (!pick) { g.message(T_('要拿鎬才鑿得開（按 O 換農具）。', 'You need a pick in hand to chisel it (press O to switch farm tools).', 'つるはしを手にしないと鑿てない（O で農具を替える）。')); if (root.SFX && SFX.fail) SFX.fail(); return true; }
    const r = run(C); if (r.cd > 0) return true;
    if (p.sta < H.sta) { g.message(T_('力不夠了，喘口氣再鑿。', 'You are out of stamina; catch your breath before chiselling again.', '力が足りない。ひと息ついてから鑿て。')); return true; }
    p.sta = U.r4(p.sta - H.sta); r.cd = H.cd; h.hits++;
    const need = H.need[diffOf(g)];
    if (g.renderer) g.renderer.shake = Math.max(g.renderer.shake || 0, 0.15); if (root.SFX && SFX.ram) SFX.ram();
    if (h.hits < need) { g.fx.push({ type: 'float', x: t.x, y: t.y - 0.3, text: T_('鑿 ', 'chisel ', '鑿 ') + h.hits + '／' + need, color: '#ffd68c', t: 0, dur: 0.7 }); return true; }
    h.open.push(h.lit); h.hits = 0;
    g.fx.push({ type: 'float', x: t.x, y: t.y - 0.4, text: T_('開', 'open', '開'), color: '#eef2ff', t: 0, dur: 1.3 }); if (root.SFX && SFX.learn) SFX.learn();
    if (h.open.length >= SEVEN) { finish(C, g); return true; }
    h.lit = pickLit(h); build(C);
    g.message(T_('開了一竅（' + h.open.length + '／七）。光從那裡漏下來。渾敦身上又亮了一處。', 'One opening is through (' + h.open.length + ' of seven). Light leaks in there. Another spot glows on Hundun.', '一竅開いた（' + h.open.length + '／七）。そこから光が漏れる。渾敦の身にまた一か所光った。'));
    return true;
  }

  function finish(C, g) {   // 七竅都開：渾敦散成光（不死），后土只說前半句，接「透」
    const h = state(C); h.done = g.day(); h.lit = -1; build(C);
    run(C).pat = null; run(C).flash = null;
    g.message(T_('第七竅開了。渾敦沒有倒下——牠散了，散成一團光，從七個竅裡穿出去。', 'The seventh opening is through. Hundun does not fall — it comes apart, into light, pouring out through the seven openings.', '第七の竅が開いた。渾敦は倒れない——ほどけて光となり、七つの竅から抜けていった。'));
    if (C.flipBar) C.flipBar();   // v0.10.138 紙不翻了，上面那一條收起來
    run(C).hold = root.CH2_VOW ? root.CH2_VOW.READ_HOLD : 0; if (!(run(C).hold > 0)) finishTalk(C, g);   // v0.10.138 接著由 tick() 端出來；這時存了檔、讀回來也一樣
  }
  function finishTalk(C, g) {   // v0.10.80（檢查報告①）后土最後那段話；按了才演「透」。拆出來給 tick() 補：按之前存了檔、讀回來，或說話框沒按就關了
    const open = [T_('他鬆開總繩，看著光從囟裡往上穿出去，很久沒說話。', 'He lets the headrope go and watches the light pour up out of the fontanel. For a long while he says nothing.', '彼は総縄を放し、光が囟から上へ抜けていくのを見つめた。長いあいだ何も言わなかった。'), T_('「……我沒騙你。」', '“…I did not lie to you.”', '「……騙してはいない」')];
    const end = () => { const at = C.landing('back'); if (at) C.switchTo('back', at[0], at[1]); C.flipOver('tou'); };
    if (root.CH2_VOW) root.CH2_VOW.hundunTalk(C, g, open, end); else g.talk(T_('后土', 'Houtu', '后土'), open, [{ label: T_('知道了', 'I see', 'わかった'), fn: end }]);   // v0.10.138 那一行字：第一章許的願，從背面讀到
  }
  function reset(C) { const s = st(C); if (s.hundun) { unbuild(C); delete s.hundun; } C._hundun = null; }   // 翻了：回到立冬前三天，渾敦也散了，囟封回去

  function bossBar(C, g) {
    const h = state(C); if (!active(C) || !g.under() || Math.hypot(g.player.x, g.player.y) > 30) return null;
    return { name: T_('渾敦', 'Hundun', '渾敦'), hp: h.open.length, max: SEVEN, cold: 1, note: T_('鑿開的竅（拿鎬）', 'openings chiselled (use a pick)', '鑿ち開けた竅（つるはし）') };
  }
  function fightKind(C, g) { return active(C) && inArena(C, g) ? 'gong' : ''; }

  function drawLit(C, g, R, ox, oy, now) {   // 畫在夜色上面：渾敦（黃囊、六足四翼、沒有臉）、亮著的竅、開了的天窗、預告、跟拍子亮的地圈
    const h = state(C); if (!h || !g.under()) return;
    const c = R.ctx, T = R.T || R.tile || 32, cx = ox + 0.5 * T, cy = oy + 0.5 * T, p = g.player;
    if (Math.hypot(p.x, p.y) > H.R + 24) return;
    const r = run(C), clk = g.fightClock, beat = clk && clk.kind ? clk.beat : r.beat, ph = beat - Math.floor(beat), down = Math.floor(beat) % 4 === 0;
    c.save();
    if (active(C)) {   // 地上一圈：每一拍亮一下，小節頭亮得最重
      c.strokeStyle = 'rgba(232,121,79,' + ((down ? 0.55 : 0.28) * (1 - ph) + 0.08).toFixed(3) + ')'; c.lineWidth = down ? 4 : 2;
      c.beginPath(); c.arc(cx, cy, (H.R + 0.3) * T, 0, Math.PI * 2); c.stroke();
      const pat = r.pat, fl = r.flash && performance.now() - r.flash.at < 320 ? r.flash.pat : null;
      const paint = (pt, col) => { for (const k of pt.keys) { const [x, y] = k.split(',').map(Number); c.fillStyle = col; c.fillRect(ox + x * T + 1, oy + y * T + 1, T - 2, T - 2); } };
      if (pat) { const dk = diffOf(g), k = Math.max(0, Math.min(1, 1 - (r.next - beat) / H.warn[dk])); paint(pat, 'rgba(220,70,50,' + (0.12 + 0.3 * k).toFixed(3) + ')'); }
      if (fl) paint(fl, 'rgba(255,140,100,0.55)');
    }
    // 身子：黃囊，赤如丹火；六足（底下三對短線）、四翼（四個斜角的弧）；沒有臉
    if (!h.done) {
      const gr = c.createRadialGradient(cx, cy, 0, cx, cy, T * 2.6); gr.addColorStop(0, 'rgba(232,121,79,0.55)'); gr.addColorStop(1, 'rgba(232,121,79,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, T * 2.6, 0, Math.PI * 2); c.fill();
      const flap = Math.sin(beat * Math.PI) * 0.25;
      c.strokeStyle = 'rgba(214,168,90,0.75)'; c.lineWidth = T * 0.1; c.lineCap = 'round';
      for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) { c.beginPath(); c.ellipse(cx + sx * T * 1.5, cy + sy * T * 1.3, T * (0.9 + flap * 0.3), T * 0.42, Math.atan2(sy, sx) + flap, 0, Math.PI * 2); c.stroke(); }
      for (let i = 0; i < 6; i++) { const a = Math.PI * (0.2 + 0.12 * i), lx = cx + Math.cos(a) * T * 1.2, ly = cy + Math.sin(a) * T * 1.2; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + Math.cos(a) * T * 0.5, ly + Math.sin(a) * T * 0.7 + (i % 2 ? flap * T * 0.3 : 0)); c.stroke(); }
      R.drawGlyph('渾', 'rgba(232,121,79,0.95)', cx, cy, T * 2.3, 0, 1);
    } else {   // v0.10.80 散成光以後：正中一團淡光（只是畫，不是天窗的格）
      const gl = c.createRadialGradient(cx, cy, 0, cx, cy, T * 2); gl.addColorStop(0, 'rgba(238,242,255,0.35)'); gl.addColorStop(1, 'rgba(238,242,255,0)'); c.fillStyle = gl; c.beginPath(); c.arc(cx, cy, T * 2, 0, Math.PI * 2); c.fill();
    }
    for (let i = 0; i < D8.length; i++) {   // 竅：亮著的那一處一閃一閃；開了的是天窗
      const d = D8[i], x = ox + (d[0] + 0.5) * T, y = oy + (d[1] + 0.5) * T;
      if (opened(h).indexOf(i) >= 0) { const g2 = c.createRadialGradient(x, y, 0, x, y, T * 0.9); g2.addColorStop(0, 'rgba(238,242,255,0.9)'); g2.addColorStop(1, 'rgba(238,242,255,0)'); c.fillStyle = g2; c.beginPath(); c.arc(x, y, T * 0.9, 0, Math.PI * 2); c.fill(); R.drawGlyph('光', '#ffffff', x, y, T * 0.7, 0, 0.95); }
      else if (i === h.lit && active(C)) { const a = 0.6 + 0.35 * Math.sin(now * 6); R.drawGlyph('竅', 'rgba(255,214,140,' + a.toFixed(3) + ')', x, y, T * 0.75, 0, 1); if (h.hits) R.drawGlyph(String(h.hits), '#ffd68c', x + T * 0.42, y - T * 0.42, T * 0.36, 0, 0.9); }
    }
    if (h.done && root.CH2_VOW) root.CH2_VOW.drawLine(C, g, R, cx, cy, T, r.hold > 0 ? U.clamp(1 - r.hold / root.CH2_VOW.READ_HOLD, 0, 1) : 1);   // v0.10.138 囟頂那一行反字
    c.restore();
  }

  root.CH2_HUNDUN = { H, D8, SEVEN, state, active, pending, opened, inArena, build, fixOld, unbuild, begin, toHub, hasPick, talk, askCrack, flipTick, barText, tick, gather, finish, reset, bossBar, fightKind, drawLit, pattern, run };
})(typeof window !== 'undefined' ? window : globalThis);

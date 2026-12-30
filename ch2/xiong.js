// 第二章：四凶（使用者定，docs/DAILY.md〈一百九十〉）。〈左傳·文公十八年〉「流四凶族，渾敦，窮奇，檮杌，饕餮，投諸四裔，以禦螭魅。」
// 地維一絕，紙背四角鬆了，四凶順著裂縫往裡滑，卡在三塊紙靠圓心的尖上：窮奇（第一塊）、檮杌（第三塊）、饕餮（第二塊）；渾敦在囟（終幕）。
// v0.10.40 先做窮奇：〈海內北經〉「窮奇狀如虎，有翼，食人從首始」；〈左傳〉「少皞氏有不才子……謂之窮奇」。
//   西北蹏通繫上，第一塊紙一繃，卡在塊尖大廳裡的窮奇被擠醒。
//   撲首（從首始）：挨近了先縮身蓄勢，一撲撲頭——燈帽滅了十幾息（手上的螢囊、地上的若華、狐燈照樣亮），躲開就撲空。
//   翼越（有翼）：隔著四到十六格，振翅飛起，壁擋不住，落到你背後，接著就從後面撲首（v0.10.51 起；原本影子落在腳下、落地震一圈、落下來愣一下，跟蠱雕重複）。
//   不離塊尖：人走遠了牠回大廳；走出四十八格牠縮回縫裡，回來時命是滿的。
//   斃了：牠的骨頭從縫口鬆開，往第三塊（東北）的關開了。
// v0.10.47 檮杌（使用者：「跟著你的建議走」，DAILY〈一百九十八〉）：〈左傳·文公十八年〉「顓頊有不才子，不可教訓，不知話言，告之則頑，舍之則嚚，傲很明德，以亂天常，天下之民謂之檮杌」。
//   東北報德繫上，玄丘這一塊紙一繃，卡在塊尖大廳裡的檮杌被擠醒。
//   告之則頑：同一樣兵器連打，一下比一下打不動（七成五、五成、兩成五），換一樣兵器就重新算（game.js 的 strike() 問 takeK()）。
//   舍之則嚚：五息沒打到牠，牠鼓起喉嚨，一息多以後吼一聲：六格內命 −14、手上的兵器抖得握不住，連按「取」那顆鍵穩住才能再出手（v0.10.147 使用者定；v0.10.51 起是脫手飛出三格，再之前是懼三息半）。
//   以亂天常：牠醒著，噎鳴說斗柄在抖；斃了，斗柄穩了（只在話裡）。斃了：往大幽（東南、西南）的關開了。
// v0.10.51 饕餮（使用者：「接著做饕餮」；招式不跟兩章的大小魔王重複，使用者 2026-11-27 定照〈二百零二〉三做）：
//   〈左傳·文公十八年〉「縉雲氏有不才子，貪于飲食，冒于貨賄，侵欲崇侈，不可盈厭，聚斂積實，不知紀極……謂之饕餮」；
//   《呂氏春秋·先識》「周鼎著饕餮，有首無身，食人未咽，害及其身，以言報更也」（兩段 2026-11-27 對過維基文庫本）。
//   東南或西南繫上，大幽這一塊紙一繃，卡在塊尖大廳裡的饕餮被擠醒。
//   有首無身：不走，不離大廳；傷了就是傷了，人走開再回來命不會回滿（命與饑記在存檔 s.tt）。
//   周鼎著饕餮：刀兵完全傷不了（takeK 回 0），砍上去只有一聲「鼎」。
//   不可盈厭：頭上的「饑」一直漲，三段（飽、饞、饕）；越餓咬得越遠（一、二、三格）、越勤（三、兩息二、一息半一口）、越狠。
//   食人未咽，害及其身：咬的是你手上（囊裡選中的那一樣）的東西——
//     土伯角、柱石、角燈這類尖的硬的：飽的時候嚐一口就吐出來（落在腳邊）；饞的時候自傷一成二、饕的時候兩成五，你也挨半口。
//     吃的：吞了，饑降六十，不咬你；不回命（封豨吃桑回命，這裡不重複）。
//     別的：咬你一口，冒于貨賄：從囊裡叼走一樣東西。聚斂積實：斃了，叼走的全吐出來還你。
//   大廳邊上卡著幾塊天柱的碎屑（柱），帶鎬就鑿得出柱石（back.js 的 backTile）。
//   斃了：往圓心的那一截骨縫鬆了。v0.10.74（使用者選甲，DAILY〈二百二十八〉）起是必經：四條都繫上了、饕餮還在，斗柄卡著不起立冬倒數（back.js 的 ttHold()），斃了才起。
(function (root) {
  'use strict';
  const U = root.U, G = root.G, DB = G.DB, tr = root.tr;
  const T_ = (zh, en, ja) => tr(zh, en, ja), tn = (n) => (root.tn ? root.tn(n) : n);
  const QQ = { hp: 1500, atk: 20, wake: 40, leash: 34, step: 0.3, headR: 1, headWind: 0.7, headDmg: 26, hatOut: 12, headCD: [3.5, 5],
    leapMin: 4, leapMax: 16, rise: 1.3, leapCD: [7, 10], barR: 30, cour: 150 };
  const TW = { hp: 1800, atk: 22, wake: 40, leash: 34, step: 0.36, wan: 0.25, wanMin: 0.25, wanCap: 3, yinIdle: 5, yinWind: 1.2, yinR: 6, yinDmg: 14, yinCD: [7, 10], shakeT: 6, shakeBack: 0.15, shakeN: { story: 5, easy: 6, normal: 8, hard: 10 }, barR: 30, cour: 170 };   // v0.10.47 檮杌：走得慢（傲很）；同一樣兵器連打每下少兩成五、最少兩成五；五息沒打到就嚚；v0.10.147 吼中了兵器抖 shakeT 息，連按 shakeN 下穩住、停手每息鬆 shakeBack
  const TT = { hp: 2400, atk: 24, wake: 40, leash: 34, barR: 30, cour: 190, rate: 4, bands: [40, 80], reach: [1, 2, 3], gap: [3, 2.2, 1.5], wind: 0.7, bite: [20, 24, 32], self: [0, 0.12, 0.25], half: 0.5, sate: 60 };   // v0.10.51 饕餮：饑每息漲四；飽、饞、饕三段的咬多遠、多久一口、多狠、咬到尖的硬的自傷幾成
  const HARD = ['土伯角', '柱石', '角燈'];   // 害及其身：咬下去會傷牠自己的（土伯角〈招魂〉「其角觺觺」；柱石是天柱的碎塊；角燈罩著角）
  const BAND = [['飽', 'sated', '飽'], ['饞', 'craving', '饞'], ['饕', 'ravenous', '饕']];
  const band = (h) => (h >= TT.bands[1] ? 2 : h >= TT.bands[0] ? 1 : 0);
  // 還沒做的凶：那一塊的凶倒之前，關先由前一角繫上來開（暫時的）；v0.10.47 起 '2-1'（往大幽）由檮杌卡著，現在沒有了
  const LATER = {};

  if (!DB['窮奇']) DB['窮奇'] = { s: 9, kind: 'beast', ink: '#8a5a3c', hp: QQ.hp, atk: QQ.atk, name: '窮奇', walk: 1, vis: [0.95, 1], flam: 0, light: 0, ch: '窮奇', back: true, en: 'Qiongqi', ja: '窮奇',
    flavor: '窮奇：四凶之一。〈海內北經〉「窮奇狀如虎，有翼，食人從首始」；〈左傳〉「少皞氏有不才子……謂之窮奇」。卡在大玄塊尖的大廳裡。一撲先撲頭，燈帽就滅；有翼，壁擋不住。',
    enFlavor: 'Qiongqi, one of the Four Fiends. “Qiongqi looks like a tiger, has wings, and eats people head first” (Classic of Regions Within the Seas, North); “Shaohao had a worthless son… they called him Qiongqi” (Zuozhuan). It is wedged in the great hall at the tip of Daxuan. It goes for your head first and puts out your lamp hat; it has wings, and walls do not stop it.',
    jaFlavor: '窮奇：四凶のひとつ。〈海内北経〉「窮奇は状虎の如く、翼有り、人を食ふに首より始む」、〈左伝〉「少皞氏に不才の子有り……之を窮奇と謂ふ」。大玄の先の大広間に挟まっている。まず頭に飛びかかり、灯の帽子を消す。翼があり、壁では止まらない。' };
  if (root.Entities && Entities.POUNCE_WARN) Entities.POUNCE_WARN['窮奇'] = 0.5;
  (G.BACK_INK || (G.BACK_INK = {}))['窮奇'] = '#e0a27a';
  if (!DB['檮杌']) DB['檮杌'] = { s: 9, kind: 'beast', ink: '#7a6a4c', hp: TW.hp, atk: TW.atk, name: '檮杌', walk: 1, vis: [0.95, 1], flam: 0, light: 0, ch: '檮杌', back: true, en: 'Taowu', ja: '檮杌',
    flavor: '檮杌：四凶之一。〈左傳〉「顓頊有不才子，不可教訓，不知話言，告之則頑，舍之則嚚」。卡在玄丘塊尖的大廳裡。同一樣兵器連打，牠越打越頑；放著牠不打，牠就吼。',
    enFlavor: 'Taowu, one of the Four Fiends. “Zhuanxu had a worthless son who could not be taught and did not understand speech; told, it grew stubborn, left alone, it bawled” (Zuozhuan). It is wedged in the great hall at the tip of Xuanqiu. Strike it again and again with the same weapon and it grows more stubborn; leave it alone and it roars.',
    jaFlavor: '檮杌：四凶のひとつ。〈左伝〉「顓頊に不才の子有り、教訓すべからず、話言を知らず、之に告ぐれば則ち頑、之を舎けば則ち嚚」。玄丘の先の大広間に挟まっている。同じ武器で打ち続けるほど頑なになり、放っておけば吼える。' };
  if (root.Entities && Entities.POUNCE_WARN) Entities.POUNCE_WARN['檮杌'] = 0.6;
  G.BACK_INK['檮杌'] = '#c9b48a';
  if (!DB['饕餮']) DB['饕餮'] = { s: 9, kind: 'beast', ink: '#6e5a34', hp: TT.hp, atk: TT.atk, name: '饕餮', walk: 1, vis: [0.95, 1], flam: 0, light: 0, ch: '饕餮', back: true, en: 'Taotie', ja: '饕餮',   // v0.10.51
    flavor: '饕餮：四凶之一。〈左傳〉「縉雲氏有不才子，貪于飲食，冒于貨賄」；《呂氏春秋》「周鼎著饕餮，有首無身，食人未咽，害及其身」。卡在大幽塊尖的大廳裡。刀兵傷不了；手上拿著什麼，牠就咬什麼。',
    enFlavor: 'The taotie, one of the Four Fiends. “Jinyun had a worthless son, greedy for food and drink, covetous of goods and bribes” (Zuozhuan); “the Zhou cauldrons bear the taotie: a head and no body; it eats a man, and before it can swallow, the harm reaches its own body” (Lüshi Chunqiu). It is wedged in the great hall at the tip of Dayou. Blades barely hurt it; it bites whatever you hold.',
    jaFlavor: '饕餮：四凶のひとつ。〈左伝〉「縉雲氏に不才の子有り、飲食を貪り、貨賄を冒す」、『呂氏春秋』「周鼎に饕餮を著す、首有りて身無し、人を食らひて未だ咽まざるに、害其の身に及ぶ」。大幽の先の大広間に挟まっている。刃はほとんど効かない。手に持ったものに噛みつく。' };
  G.BACK_INK['饕餮'] = '#c8a464';

  const rand = (a) => a[0] + Math.random() * (a[1] - a[0]);
  const st = (C) => C.st();
  const slain = (C, id) => !!((st(C).xiong || {})[id]);
  const lair = (C, z) => C.lairOf ? C.lairOf(z || 0) : null;   // z：哪一塊的塊尖（0 大玄、2 玄丘）
  const alive = (C, ty) => (C.backEnts && C.backEnts.list.find(e => e.type === (ty || '窮奇'))) || null;
  const twLoose = (C) => { const s = st(C); return C.mode !== 'first' && !!(s.knots || {}).NE && !slain(C, 'tw') && !s.flip && !s.end; };   // v0.10.47 東北繫了、檮杌還在
  const ttLoose = (C) => { const s = st(C), k = s.knots || {}; return C.mode !== 'first' && !!(k.SE || k.SW) && !slain(C, 'tt') && !s.flip && !s.end; };   // v0.10.51 大幽繫了一角、饕餮還在
  const walk = (C, x, y) => { const d = DB[C.back.get(x, y)]; return !!d && d.walk > 0 && C.back.get(x, y) !== '黑'; };
  const nearWalk = (C, x, y, r) => { for (let q = 0; q <= r; q++) for (let dy = -q; dy <= q; dy++) for (let dx = -q; dx <= q; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== q) continue; const X = x + dx, Y = y + dy; if (walk(C, X, Y) && !C.backEnts.at(X, Y)) return [X, Y]; } return null; };
  const angered = (e) => !!(e.angry || e.provoked > 0);

  // ---------- v0.10.42（劇本第十場，使用者定）送到離大廳最近的若木、往大廳的爪痕 ----------
  // 地縫靠紙邊、大廳離圓心二百三十格，兩處直線就隔了一千格（五個種子量過），這一段原本一句劇情都沒有：
  // 后土送你到第一塊裡離大廳最近的若木根下（根路，不要符紙）；路上從大廳往外五百多格，每隔幾格地上一道「爪」，越近越新。
  const CLAW = { span: 520, gap: 9, from: 12, tipR: 3, calc: 700, box: 160, cap: 700000 };   // 離大廳最近的若木量過在二百四十到四百七十格外（五個種子），爪痕拉到五百二十格，從那棵根下走不遠就看得到
  function nearRoot(C, z) {   // 那一塊（z，預設大玄）裡離大廳最近、根下站得住的若木
    z = z || 0; const B = C.back, L = lair(C, z); if (!B || !L || !C.rootFoot) return null; let best = null, bd = Infinity;
    for (const gt of B.gates || []) { if (B.plateAt(gt.x, gt.y) !== z) continue; const d = Math.hypot(gt.x - L.x, gt.y - L.y); if (d >= bd) continue; const foot = C.rootFoot(gt); if (foot) { bd = d; best = { gt, foot, d: U.r4(d) }; } }
    return best;
  }
  function sendNear(C, g, z) {   // 后土順著根路送你過去（跟他帶路一樣不要符紙、不耗力與飽）；v0.10.47 z：哪一塊
    z = z || 0; const r = nearRoot(C, z), p = g.player, L = lair(C, z); if (!r || !L) return false;
    if (C.backEnts) C.backEnts.list = C.backEnts.list.filter(e => !(e.type === '后土' && e.guide));
    p.x = p.rx = p.fromX = r.foot[0]; p.y = p.ry = p.fromY = r.foot[1]; p.moveT = 0; p.leg = null; if (g.stopWalk) g.stopWalk(); g.keys.clear();
    const R = g.renderer; if (R) { R.camInit = false; R.lastMobile = []; }
    g.fx.push({ type: 'float', x: r.foot[0], y: r.foot[1] - 0.5, text: T_('根路', 'root road', '根の道'), color: '#d6ae79', t: 0, dur: 1.2 }); if (root.SFX && SFX.learn) SFX.learn();
    g.message(T_('后土走在前頭，你跟著他順著若木的根走了很久，出來時，已經在離塊尖最近的若木根下。大廳' + C.whereText(L.x, L.y) + '。剩下的路，他沒有再送。', 'Houtu goes ahead, and you follow him along the Ruomu roots for a long time; when you come out, you are under the Ruomu root nearest the tip. The hall is ' + C.whereText(L.x, L.y) + '. The rest of the way, he does not see you.', '后土が先に立ち、若木の根をたどって長いこと歩いた。出てみると、先にいちばん近い若木の根の下だった。大広間は' + C.whereText(L.x, L.y) + '。そこから先は、彼はもう送らなかった。'));
    st(C)[z === 2 ? 'twSent' : z === 1 ? 'ttSent' : 'qqSent'] = g.day(); g.barSig = ''; if (g.save) g.save();
    return true;
  }
  function houtuOffer(C, g) {   // 西北繫了、窮奇還在：跟后土說話，他說送你過去（back.js 的 talkHoutu 在冷話之前問這裡）
    const s = st(C); if (s.flip || s.end) return false;
    const z = s.nw && !slain(C, 'qq') ? 0 : twLoose(C) ? 2 : ttLoose(C) ? 1 : -1; if (z < 0 || !nearRoot(C, z)) return false;   // v0.10.47 窮奇倒了、東北繫了：送到玄丘；v0.10.51 大幽繫了一角：送到大幽
    g.talk(T_('后土', 'Houtu', '后土'), [T_('「塊尖離這裡遠。」他沒有回頭。「離那裡最近的若木，我送你過去；剩下的，你自己走。」', '“The tip is a long way from here.” He does not turn. “I’ll take you to the Ruomu nearest it; the rest of the way, you walk.”', '「先はここから遠い」彼は振り返らない。「いちばん近い若木までは送ってやる。そこから先は、自分で歩け」')],
      [{ label: T_('送我過去', 'Take me there', '送ってもらう'), fn: () => sendNear(C, g, z) }].concat(C.canName && C.canName() ? [{ label: C.keepName(T_('「你是后土。」', '“You are Houtu.”', '「お前は后土だ」')), fn: () => C.nameHim() }] : [], [{ label: T_('不用', 'No need', 'いい') }]));   // v0.10.48 自查：這一頁每次都搶在冷話之前，拼齊了線索也叫不出名字
    return true;
  }
  const isWay = (B, x, y, near) => { const sh = B.shapeAt(x, y); if (sh === 'road' || sh === 'open' || sh === 'tun' || sh === 'water') return true; if (sh === 'gate') return !!(B.gateOpen && B.gateOpen(x, y)); return sh === 'rock' && near && B.openAt(x, y); };
  function route(B, from, to) {   // 從大廳（from）走到 to 的一條路：加權 A*、八方向、斜走不切牆角；走不到回 null
    const pad = CLAW.box, x0 = Math.min(from[0], to[0]) - pad, y0 = Math.min(from[1], to[1]) - pad, W = Math.abs(from[0] - to[0]) + pad * 2 + 1, H = Math.abs(from[1] - to[1]) + pad * 2 + 1, N = W * H;
    const gs = new Float32Array(N).fill(Infinity), par = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [];
    const id = (x, y) => (y - y0) * W + (x - x0), hx = (x, y) => { const dx = Math.abs(x - to[0]), dy = Math.abs(y - to[1]); return (Math.max(dx, dy) + 0.4142 * Math.min(dx, dy)) * 1.3; };
    const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const q = (k - 1) >> 1; if (heap[q][0] <= heap[k][0]) break; const t = heap[q]; heap[q] = heap[k]; heap[k] = t; k = q; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = k * 2 + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; const t = heap[m]; heap[m] = heap[k]; heap[k] = t; k = m; } } return top; };
    const s0 = id(from[0], from[1]), goal = id(to[0], to[1]); gs[s0] = 0; push(hx(from[0], from[1]), s0);
    const close = (x, y) => Math.max(Math.abs(x - to[0]), Math.abs(y - to[1])) <= 10 || Math.max(Math.abs(x - from[0]), Math.abs(y - from[1])) <= 10;
    let n = 0;
    while (heap.length && n++ < CLAW.cap) {
      const i = pop()[1]; if (done[i]) continue; done[i] = 1; if (i === goal) break;
      const x = x0 + i % W, y = y0 + ((i / W) | 0);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < x0 || Y < y0 || X >= x0 + W || Y >= y0 + H) continue;
        const j = id(X, Y); if (done[j]) continue; const nr = close(X, Y);
        if (!isWay(B, X, Y, nr) || (dx && dy && (!isWay(B, x + dx, y, nr) || !isWay(B, x, y + dy, nr)))) continue;
        const ng = gs[i] + (dx && dy ? 1.4142 : 1); if (ng < gs[j]) { gs[j] = ng; par[j] = i; push(ng + hx(X, Y), j); }
      }
    }
    if (!done[goal]) return null;
    const out = []; for (let i = goal; i >= 0; i = par[i]) out.push([x0 + i % W, y0 + ((i / W) | 0)]);
    return out.reverse();
  }
  const hash = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
  function clawMarks(B, P) {   // 沿一條路從大廳往外，每 CLAW.gap 格一道；k：1 最新（貼著大廳）到 0
    const out = []; let d = 0, last = -1;
    for (let i = 1; i < P.length && d <= CLAW.span; i++) {
      d += (P[i][0] !== P[i - 1][0] && P[i][1] !== P[i - 1][1]) ? 1.4142 : 1;
      const slot = Math.floor(d / CLAW.gap); if (d < CLAW.from || slot === last) continue; last = slot;
      let [x, y] = P[i]; const nx = P[Math.min(P.length - 1, i + 1)], tx = Math.sign(nx[0] - P[i - 1][0]), ty = Math.sign(nx[1] - P[i - 1][1]), side = Math.floor(hash(x, y, 1) * 3) - 1;
      if (side && isWay(B, x - ty * side, y + tx * side, false)) { x -= ty * side; y += tx * side; }
      out.push({ x, y, k: U.r4(Math.max(0, 1 - d / CLAW.span)), rot: U.r4((hash(x, y, 2) - 0.5) * 1.4) });
    }
    return out;
  }
  function claws(C) {   // 往大廳的爪痕：兩條路（從地縫來的、從離大廳最近的若木來的）各取靠大廳那一段；一張紙背算一次
    const B = C.back, L = lair(C); if (!B || !L) return [];
    if (C.claws && C.claws.B === B) return C.claws.list;
    let from = null; for (let q = 0; q <= 6 && !from; q++) for (let dy = -q; dy <= q && !from; dy++) for (let dx = -q; dx <= q; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === q && isWay(B, L.x + dx, L.y + dy, true)) { from = [L.x + dx, L.y + dy]; break; }
    const list = [], ends = [], land = C.landing && C.landing('back'), nr = nearRoot(C);
    if (land) ends.push(land); if (nr) ends.push(nr.foot);
    if (from) for (const to of ends) { const P = route(B, from, to); if (P) for (const m of clawMarks(B, P)) if (!list.some(o => Math.abs(o.x - m.x) <= 3 && Math.abs(o.y - m.y) <= 3)) list.push(m); }
    C.claws = { B, list }; return list;
  }
  const clawOn = (C, g) => { const s = st(C); return g.under() && C.mode !== 'first' && !!s.nw && !slain(C, 'qq') && !s.flip && !s.end; };

  function tick(C, g, dt) {
    if (C.hatOutT > 0) C.hatOutT = Math.max(0, U.r4(C.hatOutT - dt));
    const s = st(C), p = g.player; shakeTick(C, g, dt);
    for (const key in LATER) if (!(s.open || {})[key] && (s.knots || {})[LATER[key]]) C.openGate(key, false);   // 還沒做的凶：前一角繫上就開
    if (s.end && s.ttLoot && s.ttLoot.length) { const n0 = disgorge(g, s); if (n0) g.message(T_('紙不翻了，饕餮那顆頭鬆了口，叼走的 ' + n0 + ' 件東西掉了出來，回到你身邊。', 'The paper has stopped turning; the taotie’s jaws go slack and the ' + n0 + ' things it snatched fall out and come back to you.', '紙はもう翻らない。饕餮の口がゆるみ、くわえていった ' + n0 + ' 点が落ちて手もとに戻った。')); if (g.save) g.save(); }   // v0.10.51 有了結局還沒斃牠：叼走的一併還
    if (!g.under() || C.mode === 'first' || s.flip || s.end) return;
    if (twLoose(C)) tickTW(C, g, s, p);   // v0.10.47 檮杌
    if (ttLoose(C)) tickTT(C, g, s, p);   // v0.10.51 饕餮
    if (!s.nw || slain(C, 'qq')) return;
    const L = lair(C); if (!L) return;
    if (U.cheb(p.x, p.y, L.x, L.y) <= CLAW.calc) {   // v0.10.42 爪痕：走近了才算（算一次約兩三百毫秒）；走到三格內說一聲
      const cl = claws(C);
      if (!s.clawTip && cl.some(m => U.cheb(m.x, m.y, p.x, p.y) <= CLAW.tipR)) { s.clawTip = g.day(); g.toast(T_('爪痕', 'Claw marks', '爪痕'), T_('地上一道一道的爪痕，越往圓心越新。牠剛剛從縫裡抽出身子——順著爪痕走，就是塊尖的大廳。', 'Claw marks score the ground, one after another, fresher the nearer the centre. It has only just pulled itself out of the seam: follow the marks and you reach the hall at the tip.', '地面に爪の跡が幾筋も続いている。円の中心へ近づくほど新しい。あいつは縫い目から身を抜いたばかりだ——爪痕をたどれば、先の大広間に着く。'), 9000, { k: 'meet' }); }
    }
    let e = alive(C);
    if (!e && U.cheb(p.x, p.y, L.x, L.y) <= QQ.wake) {
      const at = nearWalk(C, L.x, L.y, 8); if (!at) return;
      const hp = g.bigHp ? g.bigHp(QQ.hp) : QQ.hp;
      e = C.backEnts.add('窮奇', at[0], at[1], { hp, max: hp, boss2: true, home: [at[0], at[1]], moveT: 1, headCD: 2, leapCD: 4, fx: -1, fy: 0 });
    }
    if (!e) return;
    if (!e.awake && U.cheb(p.x, p.y, L.x, L.y) <= QQ.leash) {
      e.awake = true;
      if (!s.qqSeen) { s.qqSeen = g.day(); g.toast(T_('窮奇', 'Qiongqi', '窮奇'), T_('塊尖的大廳裡，一隻生翼的虎從骨縫裡抽出身子。〈海內北經〉「窮奇狀如虎，有翼，食人從首始」——牠一撲先撲頭，燈帽會滅：帶著螢囊或若華。牠有翼，壁擋不住：振翅一飛，會落到你背後再撲——看見牠飛起來就轉身。', 'In the great hall at the tip, a winged tiger drags itself out of the bone seam. “Qiongqi looks like a tiger, has wings, and eats people head first.” It goes for your head and puts out your lamp hat: carry a firefly bag or a Ruo flower. It has wings and walls won’t stop it: when it takes off it lands behind you and springs again — when you see it rise, turn around.', '先の大広間で、翼のある虎が骨の縫い目から身を引き抜いた。〈海内北経〉「窮奇は状虎の如く、翼有り、人を食ふに首より始む」——まず頭に飛びかかり、灯の帽子を消す。螢囊か若華を持て。翼があり、壁では止まらない。飛び立てばお前の背後に降りてまた襲う——舞い上がったら振り向け。'), 14000, { k: 'event', seal: '窮奇' }); }
    }
  }

  function tickTW(C, g, s, p) {   // v0.10.47 檮杌：走近玄丘的塊尖才生出來；三十四格內醒
    const L = lair(C, 2); if (!L) return;
    let e = alive(C, '檮杌');
    if (!e && U.cheb(p.x, p.y, L.x, L.y) <= TW.wake) {
      const at = nearWalk(C, L.x, L.y, 8); if (!at) return;
      const hp = g.bigHp ? g.bigHp(TW.hp) : TW.hp;
      e = C.backEnts.add('檮杌', at[0], at[1], { hp, max: hp, boss2: true, home: [at[0], at[1]], moveT: 1, idle: 0, yinCD: 3, fx: 1, fy: 0 });
    }
    if (!e || e.awake || U.cheb(p.x, p.y, L.x, L.y) > TW.leash) return;
    e.awake = true; e.idle = 0;
    if (!s.twSeen) { s.twSeen = g.day(); g.toast(T_('檮杌', 'Taowu', '檮杌'), T_('玄丘塊尖的大廳裡，一隻像虎的東西從骨縫裡抬起頭，身後拖著一條長尾。〈左傳〉：「顓頊有不才子，不可教訓，不知話言，告之則頑，舍之則嚚。」同一樣兵器連打，牠一下比一下頑，刀、劍、斧、戈換著打；放著牠不打，牠就吼，吼得你的兵器在手裡抖個不停。', 'In the great hall at the tip of Xuanqiu, something like a tiger lifts its head out of the bone seam, a long tail dragging behind it. The Zuozhuan: “Zhuanxu had a worthless son who could not be taught and did not understand speech; told, it grew stubborn, left alone, it bawled.” Hit it with the same weapon again and again and it grows more stubborn each time: switch between saber, sword, axe and dagger-axe. Leave it alone and it roars, and your weapon will not stop shaking in your hand.', '玄丘の先の大広間で、虎のようなものが骨の縫い目から頭をもたげた。後ろに長い尾を引いている。〈左伝〉「顓頊に不才の子有り、教訓すべからず、話言を知らず、之に告ぐれば則ち頑、之を舎けば則ち嚚」。同じ武器で打ち続けると一打ごとに頑なになる。刀・剣・斧・戈を持ち替えて打て。放っておけば吼え、その声で手の武器が震えて止まらなくなる。'), 16000, { k: 'event', seal: '檮杌' }); }
  }
  function tickTT(C, g, s, p) {   // v0.10.51 饕餮：走近大幽的塊尖才生出來；三十四格內醒
    const L = lair(C, 1); if (!L) return;
    let e = alive(C, '饕餮');
    if (!e && U.cheb(p.x, p.y, L.x, L.y) <= TT.wake) {
      const at = nearWalk(C, L.x, L.y, 8); if (!at) return;
      const max = g.bigHp ? g.bigHp(TT.hp) : TT.hp, T0 = s.tt || {}, hp = T0.hp > 0 ? Math.min(max, T0.hp) : max;   // 傷了就是傷了：命照存檔
      e = C.backEnts.add('饕餮', at[0], at[1], { hp, max, boss2: true, home: [at[0], at[1]], moveT: 1, biteCD: 1, hu: T0.hu || 0, fx: 0, fy: 1 });
    }
    if (!e || e.awake || U.cheb(p.x, p.y, L.x, L.y) > TT.leash) return;
    e.awake = true;
    if (!s.ttSeen) { s.ttSeen = g.day(); g.toast(T_('饕餮', 'Taotie', '饕餮'), T_('大幽塊尖的大廳裡，骨縫卡著一顆好大的頭，沒有身子。《呂氏春秋》：「周鼎著饕餮，有首無身，食人未咽，害及其身。」刀兵砍在牠臉上像砍在鼎上，傷不了。牠咬的是你手上（囊裡選中的那一樣）的東西：拿著土伯角、柱石、角燈這類尖的硬的，牠一口咬下去，傷的是自己——可是牠得夠餓：頭上的「飽」「饞」「饕」越往後，咬得越遠、越狠，傷自己也越重。拿著吃的，牠吞了吃的就不咬你，也餓得慢些。什麼都沒拿，牠咬你，還從囊裡叼走東西。', 'In the great hall at the tip of Dayou, a huge head is wedged in the bone seam, with no body. “The Zhou cauldrons bear the taotie: a head and no body; it eats a man, and before it can swallow, the harm reaches its own body” (Lüshi Chunqiu). Blades on its face are like blades on bronze: they do nothing. It bites whatever you are holding (the thing selected in your bag). Hold something sharp and hard — a Tubo horn, a pillar stone, a horn lantern — and its bite hurts itself, but only if it is hungry enough: the further it goes from sated to craving to ravenous, the further and harder it bites, and the worse it hurts itself. Hold food and it swallows the food instead of you, and its hunger eases. Hold nothing of the sort and it bites you, and snatches something from your bag.', '大幽の先の大広間で、骨の縫い目に大きな頭が挟まっている。身体はない。『呂氏春秋』「周鼎に饕餮を著す、首有りて身無し、人を食らひて未だ咽まざるに、害其の身に及ぶ」。刃は鼎を斬るようで、まったく効かない。噛みつくのは手に持ったもの（袋で選んでいるもの）だ。土伯角・柱石・角灯のような尖った硬いものを持てば、噛んだ自分が傷つく——ただし十分に飢えていなければならない。頭上の「飽」「饞」「饕」が先へ進むほど、遠くまで、強く噛み、自分の傷も深い。食べ物を持てば食べ物を呑んでお前には噛みつかず、飢えも和らぐ。何も持たなければお前に噛みつき、袋から何かをくわえていく。'), 20000, { k: 'event', seal: '饕餮' }); }
  }
  function takeK(C, g, e, tool) {   // v0.10.47 game.js 的 strike() 問這裡：告之則頑——同一樣兵器連打，一下比一下打不動；換一樣兵器就重新算。打到了就不嚚
    if (e && e.type === '饕餮') {   // v0.10.51 周鼎著饕餮：刀兵完全傷不了
      g.fx.push({ type: 'float', x: e.x + 0.4, y: e.y - 0.9, text: T_('鼎', 'bronze', '鼎'), color: '#c8a464', t: 0, dur: 0.7 });
      const s = st(C); if (!s.ttHardTip) { s.ttHardTip = g.day(); g.message(T_('刀兵砍在饕餮臉上，像砍在鼎上，一點也傷不了。牠只傷得了自己：等牠餓了，拿尖的硬的讓牠咬。', 'Your blow lands on the taotie’s face like a blade on a bronze cauldron and does nothing at all. Only it can hurt itself: wait until it is hungry, then let it bite something sharp and hard.', '饕餮の顔を打っても鼎を斬るようで、まるで効かない。傷つけられるのは自分自身だけだ。飢えるのを待ち、尖った硬いものを噛ませろ。')); }
      return 0;
    }
    if (!e || e.type !== '檮杌') return 1;
    e.idle = 0; const w = e.wan || (e.wan = { t: '', n: 0 }), t = tool || '';
    if (w.t === t) w.n = Math.min(TW.wanCap, w.n + 1); else { w.t = t; w.n = 0; }
    const k = U.r4(Math.max(TW.wanMin, 1 - TW.wan * w.n));
    if (w.n > 0) {
      g.fx.push({ type: 'float', x: e.x + 0.4, y: e.y - 0.9, text: T_('頑', 'stubborn', '頑'), color: '#c9b48a', t: 0, dur: 0.8 });
      const s = st(C); if (!s.twWanTip) { s.twWanTip = g.day(); g.toast(T_('告之則頑', 'Told, it grows stubborn', '之に告ぐれば則ち頑'), T_('同一樣兵器連打，檮杌一下比一下頑：這一下只吃到' + ({ 0.75: '七成五', 0.5: '五成', 0.25: '兩成五' }[k] || Math.round(k * 100) + '%') + '。換一樣兵器，就重新算。', 'Strike Taowu with the same weapon again and it grows more stubborn each time: this blow did only ' + Math.round(k * 100) + '%. Switch to another weapon and it starts over.', '同じ武器で打ち続けると、檮杌は一打ごとに頑なになる。この一打は' + Math.round(k * 100) + '％しか効かない。武器を持ち替えれば、また元どおり。'), 9000, { warn: true }); }
    }
    return k;
  }
  function act(C, g, e, p, d) {   // 照步子走的（back.js 的 act 先問這裡）
    if (e.type === '饕餮') { e.moveT = 0.4; if (d <= 20) C.backEnts.faceTo(e, p.x, p.y); return true; }   // v0.10.51 有首無身：不走，只轉頭看著你
    if (e.type === '檮杌') {   // v0.10.47 走得慢、挨著就咬；鼓喉嚨時不走；人走遠了回大廳
      const E = C.backEnts, L = lair(C, 2) || { x: e.x, y: e.y }, home = e.home || [L.x, L.y];
      if (e.yin || e.stunT > 0) { e.moveT = 0.1; return true; }
      if (p.dead || !e.awake || U.cheb(p.x, p.y, L.x, L.y) > TW.leash) {
        if (U.cheb(e.x, e.y, home[0], home[1]) > 2) { e.moveT = TW.step; E.stepTo(e, home[0], home[1], false, true); } else { e.moveT = 0.8 + Math.random() * 0.6; if (d <= 20) E.faceTo(e, p.x, p.y); }
        return true;
      }
      if (C.calm() && !angered(e)) { e.moveT = 0.8 + Math.random() * 0.6; E.faceTo(e, p.x, p.y); return true; }   // 逍遙：不惹不動手
      if (d <= 1.5) { E.maul(e, g); e.moveT = 0.7; return true; }
      e.moveT = TW.step; E.stepTo(e, p.x, p.y, false, true); return true;
    }
    if (e.type !== '窮奇') return false;
    const E = C.backEnts, L = lair(C) || { x: e.x, y: e.y }, home = e.home || [L.x, L.y];
    if (e.head || e.leap || e.stunT > 0) { e.moveT = 0.1; return true; }
    const far = U.cheb(p.x, p.y, L.x, L.y) > QQ.leash;
    if (p.dead || !e.awake || far) {   // 不離塊尖：人走遠了回大廳
      if (U.cheb(e.x, e.y, home[0], home[1]) > 2) { e.moveT = QQ.step; E.stepTo(e, home[0], home[1], false, true); } else { e.moveT = 0.8 + Math.random() * 0.6; if (d <= 20) E.faceTo(e, p.x, p.y); }
      return true;
    }
    if (C.calm() && !angered(e)) { e.moveT = 0.8 + Math.random() * 0.6; E.faceTo(e, p.x, p.y); return true; }   // 逍遙：不惹牠不動手
    if (d <= QQ.headR + 0.5 && !(e.headCD > 0)) { E.faceTo(e, p.x, p.y); e.head = { t: QQ.headWind }; e.moveT = 0.2; if (g.pounceCue) g.pounceCue(e); return true; }   // 撲首：先縮身
    if (d <= 1.5) { E.maul(e, g); e.moveT = 0.6; return true; }
    if (!C.calm() && d >= QQ.leapMin && d <= QQ.leapMax && !(e.leapCD > 0)) {   // 翼越：飛起來，落到你背後（v0.10.51）
      e.leap = { t: QQ.rise, fromX: e.x, fromY: e.y }; e.moveT = 0.2; if (g.pounceCue) g.pounceCue(e);
      if (!st(C).qqLeapTip) { st(C).qqLeapTip = 1; g.message(T_('窮奇振翅飛起——壁擋不住牠，牠要落到你背後去。轉過身來！', 'Qiongqi beats its wings and rises — walls won’t stop it, and it means to land behind you. Turn around!', '窮奇が羽ばたいて舞い上がった——壁では止まらない。お前の背後に降りるつもりだ。振り向け！')); }
      return true;
    }
    e.moveT = QQ.step; E.stepTo(e, p.x, p.y, false, true); return true;
  }

  function etick(C, g, e, p, d, dt) {   // 不跟著步子走的：冷卻、撲首的蓄勢、翼越的飛
    if (e.type === '檮杌') { twTick(C, g, e, p, dt); return; }   // v0.10.47
    if (e.type === '饕餮') { ttTick(C, g, e, p, dt); return; }   // v0.10.51
    if (e.headCD > 0) e.headCD -= dt; if (e.leapCD > 0) e.leapCD -= dt; if (e.stunT > 0) e.stunT -= dt;
    if (e.head) {
      e.moveT = Math.max(e.moveT, 0.1); e.head.t -= dt; if (e.head.t > 0) return;
      e.head = null; e.headCD = rand(QQ.headCD);
      if (!p.dead && U.cheb(e.x, e.y, p.x, p.y) <= QQ.headR) {
        g.hit(e, QQ.headDmg); C.hatOutT = QQ.hatOut; if (g.renderer) g.renderer.shake = Math.max(g.renderer.shake || 0, 0.4);
        g.fx.push({ type: 'float', x: p.x, y: p.y - 0.8, text: T_('撲首', 'head first', '頭から'), color: G.INK.red, t: 0, dur: 1.2 });
        const s = st(C), first = !s.qqHeadTip; s.qqHeadTip = 1;
        g.message(first ? T_('窮奇「食人從首始」——一撲撲在你頭上，燈帽滅了（十幾息）。手上的螢囊、地上的若華照樣亮。', 'Qiongqi “eats people head first” — it lands on your head and your lamp hat goes out for a dozen seconds. A firefly bag in hand or a Ruo flower on the ground still gives light.', '窮奇は「人を食ふに首より始む」——頭に飛びかかられ、灯の帽子が消えた（十数秒）。手の螢囊、地面の若華はそのまま明るい。')
          : T_('窮奇撲在你頭上——燈帽又滅了。', 'Qiongqi lands on your head — your lamp hat goes out again.', '窮奇に頭を襲われた——灯の帽子がまた消えた。'));
      } else if (g.pounceMiss) g.pounceMiss(e);
      return;
    }
    const lp = e.leap; if (!lp) return;
    e.moveT = Math.max(e.moveT, 0.1); lp.t -= dt; if (lp.t > 0) return;
    const fx = p.fx || 0, fy = p.fy || (fx ? 0 : 1), bx = p.x - fx, by = p.y - fy;   // v0.10.51 落在你背後（你面向的反面那一格）；那格站不住就找旁邊的
    const at = (!p.dead && walk(C, bx, by) && !C.backEnts.at(bx, by) ? [bx, by] : null) || (!p.dead && nearWalk(C, bx, by, 1)) || [lp.fromX, lp.fromY];
    e.leap = null; e.x = at[0]; e.y = at[1]; e.leapCD = rand(QQ.leapCD);
    if (g.renderer) g.renderer.shake = Math.max(g.renderer.shake || 0, 0.25);
    if (root.SFX && SFX.ram) SFX.ram();
    if (!p.dead && U.cheb(at[0], at[1], p.x, p.y) <= QQ.headR) { C.backEnts.faceTo(e, p.x, p.y); e.head = { t: QQ.headWind, back: 1 }; e.headCD = 0; e.moveT = 0.2; if (g.pounceCue) g.pounceCue(e); }   // 從後面撲首
    else g.fx.push({ type: 'float', x: at[0], y: at[1] - 0.5, text: T_('落空', 'missed', '空振り'), color: G.INK.black, t: 0, dur: 0.9 });
  }

  // v0.10.147（使用者：「吼叫後兵器在玩家手裡抖動 玩家必須按鍵……連續快速按才能避免抖動 因為兵器掉了比較難拾起來繼續戰鬥」）：吼中了，手上的兵器抖得握不住，出不了手；
  //   連按「取」那顆鍵（鍵盤 E、手柄 A、手機「取」，改過鍵的照改過的）把它穩住。按住不放不算；停手就慢慢鬆回去；一直不按，抖滿 shakeT 息自己停。不會掉
  const pad = () => !!(root.PAD && PAD.last === 'pad'), thumb = () => !pad() && !!(root.TOUCH && TOUCH.pref && TOUCH.pref());
  const keyLab = () => (pad() ? PAD.label('a') : thumb() ? T_('取', 'Take', '取る') : (root.XIEYI_KEYS && XIEYI_KEYS.shown ? XIEYI_KEYS.shown('KeyE') : '') || 'E');   // 畫在畫面上的那顆鍵
  const mash = () => (thumb() ? T_('連按「取」', 'tap Take fast', '「取る」を連打') : T_('連按 E', 'press E fast', 'E で連打'));   // 句子裡的：E 由改鍵、手柄那一層換成實際的鍵
  function shakeArm(C, g, p) {   // 手上（具欄選中的那一樣）有東西才抖
    const t = p.tool >= 0 ? (p.tools || [])[p.tool] : null; if (!t) return null;
    p.shakeArm = { n: t.n, t: TW.shakeT, v: 0, need: TW.shakeN[(g.diff && g.diff.key) || 'normal'] || TW.shakeN.normal, at: -9 }; g.action = null; return t.n;
  }
  function shakeTick(C, g, dt) {
    const p = g.player, k = p.shakeArm; if (!k) return;
    if (p.dead || !g.under() || !alive(C, '檮杌')) { p.shakeArm = null; return; }
    k.t -= dt; if (g.world.time - k.at > 0.5) k.v = Math.max(0, U.r4(k.v - TW.shakeBack * dt));
    if (k.t <= 0) { p.shakeArm = null; g.message(T_('手慢慢不抖了。下回' + mash() + '，穩得快些。', 'Your hands slowly stop shaking. Next time, ' + mash() + ' to steady them sooner.', '手の震えがようやくおさまった。次は' + mash() + 'すれば早く止まる。')); }
  }
  function shakeKey(C, g, held) {   // game.js 的 pressGather() 先問這裡：抖著的時候，這顆鍵只管穩住兵器
    const p = g.player, k = p.shakeArm; if (!k) return false; if (held) return true;
    k.v = Math.min(1, U.r4(k.v + 1 / k.need)); k.at = g.world.time; k.hit = performance.now();
    if (root.SFX && SFX.play) SFX.play((c, o, t) => { const a = c.createOscillator(), b = c.createGain(); a.type = 'triangle'; a.frequency.setValueAtTime(190 + 260 * k.v, t); b.gain.setValueAtTime(0.0001, t); b.gain.exponentialRampToValueAtTime(0.22, t + 0.008); b.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); a.connect(b); b.connect(o); a.start(t); a.stop(t + 0.1); });
    if (k.v < 0.999) return true;
    p.shakeArm = null; g.fx.push({ type: 'float', x: p.x, y: p.y - 0.7, text: T_('穩住了', 'steady', '止まった'), color: '#e8d2a0', t: 0, dur: 1 }); if (root.SFX && SFX.fuse) SFX.fuse();
    g.message(T_(k.n + '穩住了，打！', 'Your ' + tn(k.n) + ' is steady. Strike!', tn(k.n) + 'の震えが止まった。打て！')); return true;
  }
  function shaking(C, g) {   // game.js 的 afraid() 問這裡：抖著，什麼兵器都出不了手
    const k = g.player.shakeArm; if (!k) return false; g.message(T_('兵器抖得握不住：' + mash() + '，把它穩住。', 'Your weapon is shaking too hard to use: ' + mash() + ' to steady it.', '武器が震えて使えない。' + mash() + 'して止めろ。')); return true;
  }
  function twTick(C, g, e, p, dt) {   // v0.10.47 舍之則嚚：五息沒打到牠就鼓起喉嚨，一息多以後吼
    if (e.yinCD > 0) e.yinCD -= dt; if (e.stunT > 0) e.stunT -= dt;
    if (e.yin) {
      e.moveT = Math.max(e.moveT, 0.1); e.yin.t -= dt; if (e.yin.t > 0) return;
      e.yin = null; e.yinCD = rand(TW.yinCD); e.idle = 0; e.roarAt = g.world.time;
      if (g.renderer) g.renderer.shake = Math.max(g.renderer.shake || 0, 0.45); if (root.SFX && SFX.ram) SFX.ram();
      if (!p.dead && U.cheb(e.x, e.y, p.x, p.y) <= TW.yinR) {
        g.hit(e, TW.yinDmg); const n = p.dead ? null : shakeArm(C, g, p);   // v0.10.147 嚚：一吼，手上的兵器抖得握不住（v0.10.51–v0.10.146 是脫手飛出去）
        const s = st(C), first = !s.twShakeTip;
        if (n && first) { s.twShakeTip = 1; g.toast(T_('兵器在手裡抖', 'Your weapon is shaking', '手の武器が震える'), T_(mash() + '，把' + n + '穩住才打得出去。「舍之則嚚」——放著牠不打，牠就吼；一直打著牠，牠就吼不出來。', EN.cap(mash()) + ' to steady your ' + tn(n) + '; until then you cannot strike. “Left alone, it bawled”: keep hitting it and it never gets to roar.', mash() + 'して' + tn(n) + 'の震えを止めないと打てない。「之を舎けば則ち嚚」——放っておけば吼える。打ち続けていれば吼えない。'), 9000, { k: 'event', e, seal: '嚚' }); }
        else g.message(n ? T_('檮杌又吼了，' + n + '在手裡抖：' + mash() + '！', 'Taowu roars again and your ' + tn(n) + ' shakes in your hand: ' + mash() + '!', '檮杌がまた吼え、' + tn(n) + 'が手の中で震える。' + mash() + '！') : T_('檮杌吼了一聲，震得你耳朵嗡嗡響。', 'Taowu roars, and your ears ring.', '檮杌が吼え、耳がじんじんする。'));
      } else g.fx.push({ type: 'float', x: e.x, y: e.y - 0.8, text: T_('嚚', 'roar', '嚚'), color: G.INK.black, t: 0, dur: 0.9 });
      return;
    }
    if (!e.awake || p.dead || (C.calm() && !angered(e))) return;
    if (p.shakeArm) { e.idle = 0; return; }   // 你還在穩兵器，不算舍之
    e.idle = (e.idle || 0) + dt;
    if (e.idle >= TW.yinIdle && !(e.yinCD > 0) && U.cheb(e.x, e.y, p.x, p.y) <= TW.leash) { e.yin = { t: TW.yinWind }; e.moveT = 0.2; }
  }
  // ---------- v0.10.51 饕餮：饑、咬、害及其身、叼走 ----------
  const named = (n) => (root.tn ? root.tn(n) : n);
  function ttTick(C, g, e, p, dt) {
    const s = st(C), L = lair(C, 1) || { x: e.x, y: e.y }, dd = U.cheb(e.x, e.y, p.x, p.y), near = U.cheb(p.x, p.y, L.x, L.y) <= TT.leash, idle = C.calm() && !angered(e);
    e.moveT = Math.max(e.moveT, 0.1);
    if (e.biteCD > 0) e.biteCD -= dt;
    if (e.awake && near && !p.dead && !idle) e.hu = Math.min(100, U.r4((e.hu || 0) + TT.rate * dt));   // 不可盈厭：人在大廳一帶，饑一直漲
    const b = band(e.hu || 0);
    if (e.band !== undefined && b > e.band && dd <= 20) g.fx.push({ type: 'float', x: e.x, y: e.y - 1.3, text: T_(BAND[b][0], BAND[b][1], BAND[b][2]), color: b === 2 ? '#ff6a4d' : '#e0b36a', t: 0, dur: 1.2 });
    e.band = b; s.tt = { hp: U.r4(e.hp), hu: e.hu || 0 };   // 傷了就是傷了：命與饑記在存檔裡
    if (e.bite) { e.bite.t -= dt; if (e.bite.t > 0) return; const r = e.bite.r; e.bite = null; e.biteCD = TT.gap[b]; ttBite(C, g, e, p, r, b); return; }
    if (!e.awake || p.dead || !near || idle) return;
    if (dd <= TT.reach[b] && !(e.biteCD > 0)) { e.bite = { t: TT.wind, r: TT.reach[b] }; C.backEnts.faceTo(e, p.x, p.y); if (g.pounceCue) g.pounceCue(e); }   // 張口：越餓咬得越遠
  }
  function ttBite(C, g, e, p, r, b) {   // 咬：咬的是你手上的東西
    const s = st(C), max = e.max || TT.hp;
    if (p.dead || U.cheb(e.x, e.y, p.x, p.y) > r) { g.fx.push({ type: 'float', x: e.x, y: e.y - 0.6, text: T_('咬空', 'missed', '空噛み'), color: G.INK.black, t: 0, dur: 0.9 }); if (g.pounceMiss) g.pounceMiss(e); return; }
    if (root.SFX && SFX.ram) SFX.ram(); if (g.renderer) g.renderer.shake = Math.max(g.renderer.shake || 0, 0.3 + 0.1 * b);
    const h = g.held(), n = h && h.n, dmg = TT.bite[b];
    if (n && HARD.indexOf(n) >= 0) {
      if (!TT.self[b]) {   // 飽：嚐一口就吐出來，落在腳邊
        g.removeItem(n, 1); if (g.dropSack) g.dropSack([{ n, c: 1 }], true);
        g.fx.push({ type: 'float', x: e.x, y: e.y - 0.9, text: T_('吐', 'spat out', '吐き出す'), color: '#c8a464', t: 0, dur: 1.1 });
        g.message(!s.ttSpitTip ? T_('饕餮還不餓，嚐了一口就把' + n + '吐了出來（落在你腳邊）。等牠饞了、饕了，再拿給牠咬。', 'The taotie isn’t hungry yet: it tastes the ' + named(n) + ' and spits it out (it lands at your feet). Wait until it is craving or ravenous, then let it bite.', '饕餮はまだ飢えていない。' + named(n) + 'をひと口かじって吐き出した（足もとに落ちた）。「饞」か「饕」になってから噛ませろ。')
          : T_('饕餮嚐了一口，又把' + n + '吐了出來。', 'The taotie tastes the ' + named(n) + ' and spits it out again.', '饕餮はまた' + named(n) + 'を吐き出した。'));
        s.ttSpitTip = 1; if (g.buildBag) g.buildBag(); g.barSig = ''; return;
      }
      g.removeItem(n, 1); const self = U.r4(max * TT.self[b]); e.hp = U.r4(e.hp - self); s.ttHarm = (s.ttHarm || 0) + 1; s.tt = { hp: U.r4(Math.max(0, e.hp)), hu: e.hu || 0 };   // 害及其身
      g.fx.push({ type: 'float', x: e.x, y: e.y - 1.1, text: T_('害及其身', 'harms itself', '害其の身に及ぶ'), color: G.INK.red, t: 0, dur: 1.4 });
      g.fx.push({ type: 'float', x: e.x + 0.4, y: e.y - 0.3, text: '−' + g.shown('dmg', self, e), color: G.INK.red, t: 0, dur: 0.9 });
      g.hit(e, U.r4(dmg * TT.half));
      g.message(s.ttHarm === 1 ? T_('「食人未咽，害及其身」——饕餮一口咬在' + n + '上，傷了自己。牠越餓，咬得越狠，傷自己也越重。', '“It eats a man, and before it can swallow, the harm reaches its own body” — the taotie bites down on the ' + named(n) + ' and hurts itself. The hungrier it is, the harder it bites, and the worse it hurts itself.', '「人を食らひて未だ咽まざるに、害其の身に及ぶ」——饕餮は' + named(n) + 'に噛みつき、自分を傷つけた。飢えるほど強く噛み、自分の傷も深い。')
        : T_('饕餮咬在' + n + '上，傷了自己。', 'The taotie bites the ' + named(n) + ' and hurts itself.', '饕餮は' + named(n) + 'に噛みつき、自分を傷つけた。'));
      if (g.buildBag) g.buildBag(); g.barSig = '';
      if (e.hp <= 0) { e.hp = 0; g.kill(e); }
      return;
    }
    if (h && g.isFoodStack(h)) {   // 貪于飲食：吞了吃的，不咬你；饑退一截，不回命
      g.removeItem(n, 1); e.hu = Math.max(0, U.r4((e.hu || 0) - TT.sate)); e.band = band(e.hu); s.tt = { hp: U.r4(e.hp), hu: e.hu };
      g.fx.push({ type: 'float', x: e.x, y: e.y - 0.9, text: T_('吞', 'gulp', '呑') + ' ' + named(n), color: '#c8a464', t: 0, dur: 1.2 });
      g.message(!s.ttFoodTip ? T_('「貪于飲食」——饕餮吞了你手上的' + n + '，沒咬你，饑也退了一截。吃的壓得住牠的餓，可是傷不了牠。', '“Greedy for food and drink” — the taotie swallows the ' + named(n) + ' in your hand instead of you, and its hunger eases. Food keeps its hunger down, but it cannot hurt it.', '「飲食を貪る」——饕餮は手の' + named(n) + 'を呑み、お前には噛みつかなかった。飢えも少しおさまった。食べ物で飢えは抑えられるが、傷つけることはできない。')
        : T_('饕餮吞了你手上的' + n + '。', 'The taotie swallows the ' + named(n) + ' in your hand.', '饕餮が手の' + named(n) + 'を呑んだ。'));
      s.ttFoodTip = 1; if (g.buildBag) g.buildBag(); g.barSig = ''; return;
    }
    g.hit(e, dmg);
    const bag = g.player.bag, cand = bag.filter(o => o && !o.store && !o.inf && o.n !== '麻布包' && !(g.isShip && g.isShip(o.n)));   // 冒于貨賄：從囊裡叼走一樣東西
    if (!cand.length) return;
    const o = cand[Math.floor(Math.random() * cand.length)], on = o.n, it = G.item(on), one = o.dur !== undefined || (it && it.single);
    let got;
    if (one) { bag.splice(bag.indexOf(o), 1); if (g.player.sel >= bag.length) g.player.sel = Math.max(0, bag.length - 1); got = Object.assign({}, o, { c: 1 }); }
    else { g.removeItem(on, 1); got = { n: on, c: 1 }; }
    const loot = s.ttLoot || (s.ttLoot = []), same = !one && loot.find(x => x.n === on && x.dur === undefined);
    if (same) same.c++; else loot.push(got);
    g.fx.push({ type: 'float', x: e.x, y: e.y - 0.9, text: T_('叼走', 'snatched', 'くわえた') + ' ' + named(on), color: '#c8a464', t: 0, dur: 1.3 });
    if (!s.ttLootTip) { s.ttLootTip = 1; g.message(T_('「冒于貨賄」——饕餮咬了你一口，還從囊裡叼走了' + on + '。斃了牠，叼走的都吐得出來。', '“Covetous of goods and bribes” — the taotie bites you and snatches the ' + named(on) + ' from your bag. Slay it and everything it took will come back up.', '「貨賄を冒す」——饕餮に噛まれ、袋から' + named(on) + 'までくわえていかれた。倒せば、くわえていったものはみな吐き出す。')); }
    if (g.buildBag) g.buildBag(); g.barSig = '';
  }
  function disgorge(g, s) {   // 叼走的東西照原樣（耐久等）還你：囊放不下的擱在腳邊；回還了幾件
    const loot = s.ttLoot || []; let n0 = 0;
    for (const it of loot) { const { n, c } = it, ex = {}; for (const k in it) if (k !== 'n' && k !== 'c') ex[k] = it[k]; g.giveNear(n, c, Object.keys(ex).length ? ex : undefined); n0 += c; }
    delete s.ttLoot; return n0;
  }
  function kill(C, g, e) {
    C.slainT = performance.now();   // v0.10.58 戰鬥音樂收在「贏」的那一聲（game.js 的 musicTick）
    if (e.type === '饕餮') {   // v0.10.51 斃了：往圓心的那一截骨縫鬆了；v0.10.74 起四條都繫上了的話，斗柄跟著鬆、起立冬倒數
      const hold = !!(C.ttHold && C.ttHold());   // v0.10.74：四條都繫上了、斗柄一直卡著——這一下才起倒數（winterTick 下一息起算）
      const s = st(C); s.xiong = Object.assign({}, s.xiong || {}, { tt: g.day() });
      C.backEnts.remove(e); g.stats.kills++; const got = g.addCourage(TT.cour, 'kill');
      if (C.addTrust) C.addTrust(3);
      if (g.renderer) g.renderer.shake = 0.6; if (root.SFX && SFX.fuse) SFX.fuse();
      const back = disgorge(g, s); delete s.tt;   // 聚斂積實：叼走的全吐出來
      g.toast(T_('饕餮斃', 'Taotie slain', '饕餮を倒した'), T_('那顆頭張著嘴僵住了，再也合不攏' + (back ? '，叼走的東西一件一件吐了出來' : '') + '。卡著牠的骨縫鬆開了——是往圓心的那一截。' + (hold ? '斗柄跟著鬆了，往西北轉了一格：還有三格回到西北。' : '') + '膽氣 +', 'The head freezes with its jaws open and will never close them again' + (back ? ', and everything it snatched comes back up, piece by piece' : '') + '. The bone seam that held it works loose: the stretch that runs toward the centre. ' + (hold ? 'The Dipper’s handle comes loose with it and turns a notch northwest: three notches to go. ' : '') + 'Courage +', 'その頭は口を開けたまま固まり、もう閉じない' + (back ? '。くわえていったものが一つずつ吐き出された' : '') + '。挟んでいた骨の縫い目が緩んだ——中心へ向かう一節だ。' + (hold ? '斗柄もいっしょに緩み、北西へ一目盛り回った。北西まであと三目盛り。' : '') + '胆力 +') + g.shown('cour', got), 9000, { k: 'event', at: { x: e.x, y: e.y }, seal: '饕餮' });
      g.barSig = ''; if (g.save) g.save();
      return true;
    }
    if (e.type === '檮杌') {   // v0.10.47 斃了：往大幽的關開了
      const s = st(C); s.xiong = Object.assign({}, s.xiong || {}, { tw: g.day() });
      C.backEnts.remove(e); g.stats.kills++; const got = g.addCourage(TW.cour, 'kill');
      if (C.addTrust) C.addTrust(3);
      if (g.renderer) g.renderer.shake = 0.6; if (root.SFX && SFX.fuse) SFX.fuse();
      g.toast(T_('檮杌斃', 'Taowu slain', '檮杌を倒した'), T_('拖著長尾的東西倒在塊尖上，再也吼不出聲。牠的骨頭從縫口鬆開。膽氣 +', 'The long-tailed thing falls at the tip and roars no more. Its bones loosen from the seam. Courage +', '長い尾を引くものが先に倒れ、もう吼えない。骨が縫い目から緩んでいく。胆力 +') + g.shown('cour', got), 9000, { k: 'event', at: { x: e.x, y: e.y }, seal: '檮杌' });
      C.openGate('2-1', false);
      g.barSig = ''; if (g.save) g.save();
      return true;
    }
    if (e.type !== '窮奇') return false;
    const s = st(C); s.xiong = Object.assign({}, s.xiong || {}, { qq: g.day() });
    C.backEnts.remove(e); g.stats.kills++; const got = g.addCourage(QQ.cour, 'kill');
    if (C.addTrust) C.addTrust(3);
    if (g.renderer) g.renderer.shake = 0.6; if (root.SFX && SFX.fuse) SFX.fuse();
    g.toast(T_('窮奇斃', 'Qiongqi slain', '窮奇を倒した'), T_('生翼的虎倒在塊尖上，骨頭一節一節從縫口鬆開。膽氣 +', 'The winged tiger falls at the tip, and its bones loosen from the seam one by one. Courage +', '翼ある虎が先に倒れ、骨が縫い目から一節ずつ緩んでいく。胆力 +') + g.shown('cour', got), 9000, { k: 'event', at: { x: e.x, y: e.y }, seal: '窮奇' });
    C.openGate('0-2', false);
    g.barSig = ''; if (g.save) g.save();
    return true;
  }

  function bossBar(C, g) {   // game.js 的 bossBar() 問這裡：醒著、三十格內
    if (!g.under()) return null; const p = g.player;
    const tt = alive(C, '饕餮'); if (tt && tt.awake && U.cheb(tt.x, tt.y, p.x, p.y) <= TT.barR) { const b = band(tt.hu || 0); return { name: T_('饕餮', 'Taotie', '饕餮'), hp: tt.hp, max: tt.max || TT.hp, note: T_('大幽的塊尖・' + BAND[b][0], 'the tip of Dayou · ' + BAND[b][1], '大幽の先・' + BAND[b][2]) }; }   // v0.10.51 命條旁寫牠多餓
    const tw = alive(C, '檮杌'); if (tw && tw.awake && U.cheb(tw.x, tw.y, p.x, p.y) <= TW.barR) return { name: T_('檮杌', 'Taowu', '檮杌'), hp: tw.hp, max: tw.max || TW.hp, note: T_('玄丘的塊尖', 'the tip of Xuanqiu', '玄丘の先') };   // v0.10.47
    const e = alive(C); if (!e || !e.awake || U.cheb(e.x, e.y, p.x, p.y) > QQ.barR) return null;
    return { name: T_('窮奇', 'Qiongqi', '窮奇'), hp: e.hp, max: e.max || QQ.hp, note: T_('大玄的塊尖', 'the tip of Daxuan', '大玄の先') };
  }

  function drawEnt(C, g, R, e, px, py, T, now) {
    if (e.type === '饕餮') {   // v0.10.51 獸面：一個大「饕」，上頭一對圓眼、兩道捲角（雲雷紋），沒有身子；越餓越紅，張口時發抖
      const c = R.ctx, b = band(e.hu || 0), open = e.bite ? 1 - Math.max(0, e.bite.t) / TT.wind : 0, col = e.bite ? '#ff6a4d' : ['#b59a63', '#d9a85a', '#e8794f'][b], jx = e.bite ? Math.sin(now * 50) * 1.6 : 0, ey = py - T * 0.78;
      c.save();
      const gr = c.createRadialGradient(px, py, 0, px, py, T * 1.8); gr.addColorStop(0, ['rgba(181,154,99,0.28)', 'rgba(217,168,90,0.34)', 'rgba(232,121,79,0.42)'][b]); gr.addColorStop(1, 'rgba(200,164,100,0)'); c.fillStyle = gr; c.fillRect(px - T * 1.9, py - T * 1.9, T * 3.8, T * 3.8);
      c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = T * 0.08; c.globalAlpha = 0.85;
      for (const sx of [-1, 1]) {   // 捲角：從眉上往外、往上捲一圈半
        const cx = px + jx + sx * T * 0.82, cy = ey - T * 0.2; c.beginPath();
        for (let i = 0; i <= 20; i++) { const k = i / 20, a = Math.PI + k * Math.PI * 1.6, r = T * (0.42 - 0.3 * k), x = cx - sx * Math.cos(a) * r, y = cy + Math.sin(a) * r; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
        c.stroke();
        c.beginPath(); c.arc(px + jx + sx * T * 0.36, ey, T * 0.12, 0, 7); c.fillStyle = col; c.fill();   // 圓眼
      }
      if (open > 0) { c.globalAlpha = 0.9; c.lineWidth = T * 0.1; c.beginPath(); c.arc(px + jx, py + T * 0.5, T * (0.3 + 0.35 * open), 0.1, Math.PI - 0.1); c.stroke(); }   // 張口
      c.restore();
      R.drawGlyph('饕', col, px + jx, py + T * 0.05, T * (1.45 + 0.1 * open), 0, 1);
      return true;
    }
    if (e.type === '檮杌') {   // v0.10.47 一個大「檮」，身後拖一條長尾慢慢擺；鼓喉嚨時發紅、發抖；身上一個「頑」照連打幾下變大
      const c = R.ctx, yin = !!e.yin, col = yin ? '#ff6a4d' : '#c9b48a', fx = e.fx || 1, fy = e.fy || 0, bx = px - fx * T * 0.45, by = py - fy * T * 0.45, sw = Math.sin(now * 1.6) * T * 0.8;
      c.save(); c.strokeStyle = col; c.globalAlpha = 0.75; c.lineWidth = T * 0.1; c.lineCap = 'round';
      c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx - fx * T * 1.6 - fy * sw, by - fy * T * 1.6 + fx * sw, bx - fx * T * 2.9 + fy * sw * 0.4, by - fy * T * 2.9 + T * 0.3); c.stroke();
      const gr = c.createRadialGradient(px, py, 0, px, py, T * 1.2); gr.addColorStop(0, yin ? 'rgba(255,106,77,0.4)' : 'rgba(201,180,138,0.3)'); gr.addColorStop(1, 'rgba(201,180,138,0)'); c.globalAlpha = 1; c.fillStyle = gr; c.fillRect(px - T * 1.3, py - T * 1.3, T * 2.6, T * 2.6);
      c.restore();
      R.drawGlyph('檮', col, px + (yin ? Math.sin(now * 50) * 1.6 : 0), py, T * (yin ? 1.5 : 1.4), 0, 1);
      const n = (e.wan && e.wan.n) || 0; if (n) R.drawGlyph('頑', 'rgba(232,210,160,' + (0.45 + 0.15 * n).toFixed(3) + ')', px + T * 0.75, py - T * 0.7, T * (0.3 + 0.08 * n), 0, 1);
      return true;
    }
    if (e.type !== '窮奇') return false;
    const c = R.ctx, lp = e.leap, k = lp ? 1 - Math.max(0, lp.t) / QQ.rise : 0, up = lp ? Math.sin(Math.min(1, k) * Math.PI * 0.5) * T * 1.6 : 0;
    const red = !!e.head || !!lp || e.warnT > 0, col = red ? '#ff6a4d' : '#e0a27a', flap = Math.sin(now * (lp ? 14 : 3)) * 0.35;
    c.save(); c.globalAlpha = lp ? 1 - 0.55 * k : 1;
    c.strokeStyle = col; c.lineWidth = T * 0.09; c.lineCap = 'round';   // 翼：兩邊各三根羽
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(px + sx * T * 0.35, py - up - T * 0.15); c.quadraticCurveTo(px + sx * T * (0.9 + i * 0.25), py - up - T * (0.7 + flap - i * 0.15), px + sx * T * (1.25 + i * 0.2), py - up - T * (0.1 - i * 0.22) - flap * T * 0.3); c.stroke(); }
    const gr = c.createRadialGradient(px, py - up, 0, px, py - up, T * 1.2); gr.addColorStop(0, red ? 'rgba(255,106,77,0.45)' : 'rgba(224,162,122,0.35)'); gr.addColorStop(1, 'rgba(224,162,122,0)'); c.fillStyle = gr; c.fillRect(px - T * 1.3, py - up - T * 1.3, T * 2.6, T * 2.6);
    c.restore();
    const shake = e.head ? Math.sin(now * 60) * 1.8 : 0, sz = e.head ? 1.25 : e.stunT > 0 ? 1.32 : 1.4;
    R.drawGlyph('窮', col, px + shake, py - up, T * sz, e.stunT > 0 ? Math.sin(now * 9) * 0.1 : 0, lp ? 1 - 0.5 * k : 1);
    return true;
  }

  function drawLit(C, g, R, ox, oy, now) {   // 畫在夜色上面：往大廳的爪痕（v0.10.42）、撲首的預告（頭上一個紅「首」）；v0.10.51 起翼越沒有影子
    const c = R.ctx, T = R.T || R.tile || 32, p = g.player;
    if (clawOn(C, g) && C.claws && C.claws.B === C.back) {   // 爪痕只在燈照得到的地方看得見；越近大廳越新（暗紅），越遠越淡
      const lr = Math.max(1.5, g.lightRadius ? g.lightRadius() : 6) + 0.5;
      for (const m of C.claws.list) { if (Math.hypot(m.x - p.x, m.y - p.y) > lr) continue; const a = 0.3 + 0.5 * m.k, col = m.k > 0.5 ? 'rgba(214,140,104,' + a.toFixed(3) + ')' : 'rgba(176,160,136,' + a.toFixed(3) + ')'; R.drawGlyph('爪', col, ox + (m.x + 0.5) * T, oy + (m.y + 0.5) * T, T * 0.62, m.rot, 1); }
    }
    { const tw = alive(C, '檮杌'); if (tw) {   // v0.10.47 檮杌鼓喉嚨：頭上一個越來越大的紅「嚚」；吼的那一下一圈波紋（六格）
      const sx = ox + (tw.rx + 0.5) * T, sy = oy + (tw.ry + 0.5) * T;
      if (tw.yin) { const k = 1 - Math.max(0, tw.yin.t) / TW.yinWind; R.drawGlyph('嚚', 'rgba(255,106,77,' + (0.4 + 0.55 * k).toFixed(3) + ')', sx, sy - T * 1.2, T * (0.6 + 0.4 * k), 0, 1); }
      const ra = g.world.time - (tw.roarAt === undefined ? -9 : tw.roarAt); if (ra >= 0 && ra < 0.6) { c.save(); c.strokeStyle = 'rgba(255,170,140,' + (0.7 * (1 - ra / 0.6)).toFixed(3) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(sx, sy, T * TW.yinR * (0.3 + ra / 0.6 * 0.7), 0, 7); c.stroke(); c.restore(); }
    } }
    if (p.shakeArm) {   // v0.10.147 兵器在手裡抖：越穩抖得越小；身旁一圈照穩了幾成畫滿，頭上是要連按的那顆鍵（跟著手指的節奏一縮一放）
      const k = p.shakeArm, sx = ox + (p.rx + 0.5) * T, sy = oy + (p.ry + 0.5) * T, a = 1 - k.v, wx = sx + (p.fx < 0 ? -1 : 1) * T * 0.58 + Math.sin(now * 61) * T * 0.11 * a, wy = sy - T * 0.1 + Math.sin(now * 47 + 1) * T * 0.09 * a;
      c.save(); c.translate(wx, wy); c.rotate(Math.sin(now * 53) * 0.32 * a); c.font = 'bold ' + Math.round(T * 0.76) + 'px "LXGW WenKai TC","Noto Serif TC","Kaiti TC",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const wg = root.I18N ? I18N.t(k.n.slice(-1)) : k.n.slice(-1);   // 亮字描一圈墨邊，黑底、亮底都看得清
      c.lineJoin = 'round'; c.lineWidth = Math.max(4, T * 0.16); c.strokeStyle = 'rgba(20,16,12,0.9)'; c.strokeText(wg, 0, 0); c.fillStyle = '#ffd9a8'; c.fillText(wg, 0, 0); c.restore();
      c.save(); c.lineWidth = Math.max(3, T * 0.1); c.lineCap = 'round'; c.strokeStyle = 'rgba(240,223,184,0.25)'; c.beginPath(); c.arc(sx, sy, T * 1.05, 0, 7); c.stroke();
      if (k.v > 0) { c.strokeStyle = '#ff8a66'; c.beginPath(); c.arc(sx, sy, T * 1.05, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k.v); c.stroke(); }
      const lab = keyLab(), word = T_('連按', 'tap', '連打'), fs = Math.max(14, Math.round(T * 0.42)), kt = Math.min(1, (performance.now() - (k.hit || 0)) / 120), beat = kt < 1 ? 0.82 + 0.18 * kt : 1 + 0.08 * Math.max(0, Math.sin(now * 16)), F = '"LXGW WenKai TC","Noto Serif TC","Kaiti TC",serif';
      c.font = 'bold ' + fs + 'px ' + F; c.textBaseline = 'middle'; c.textAlign = 'center'; const L1 = root.I18N ? I18N.t(word) : word, L2 = root.I18N ? I18N.t(lab) : lab, w1 = c.measureText(L1).width, w2 = Math.max(fs * 1.5, c.measureText(L2).width + fs * 0.7), gap = fs * 0.35, x0 = sx - (w1 + gap + w2) / 2, y0 = sy - T * 1.62;
      c.fillStyle = 'rgba(20,16,12,0.72)'; c.fillRect(x0 - fs * 0.4, y0 - fs * 0.95, w1 + gap + w2 + fs * 0.8, fs * 1.9); c.fillStyle = '#f0dfb8'; c.fillText(L1, x0 + w1 / 2, y0);
      c.translate(x0 + w1 + gap + w2 / 2, y0); c.scale(beat, beat); c.fillStyle = '#f0dfb8'; c.fillRect(-w2 / 2, -fs * 0.72, w2, fs * 1.44); c.fillStyle = '#b4392a'; c.fillText(L2, 0, 0); c.restore();
    }
    { const tt = alive(C, '饕餮'); if (tt && tt.awake && U.cheb(tt.x, tt.y, p.x, p.y) <= 24) {   // v0.10.51 饕餮：頭上寫牠多餓、一道弧是饑；地上一圈是牠咬得到多遠，張口時發紅
      const sx = ox + (tt.rx + 0.5) * T, sy = oy + (tt.ry + 0.5) * T, b = band(tt.hu || 0), hot = !!tt.bite, r = (tt.bite ? tt.bite.r : TT.reach[b]) + 0.5;
      c.save(); c.strokeStyle = hot ? 'rgba(255,106,77,' + (0.5 + 0.3 * Math.sin(now * 20)).toFixed(3) + ')' : ['rgba(181,154,99,0.35)', 'rgba(217,168,90,0.45)', 'rgba(232,121,79,0.55)'][b]; c.lineWidth = hot ? 3 : 2; c.setLineDash([T * 0.22, T * 0.16]); c.lineDashOffset = -now * 12;
      c.strokeRect(sx - r * T, sy - r * T, r * 2 * T, r * 2 * T); c.setLineDash([]);
      c.strokeStyle = 'rgba(232,210,160,0.7)'; c.lineWidth = 3; c.beginPath(); c.arc(sx, sy - T * 1.55, T * 0.42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, (tt.hu || 0) / 100)); c.stroke();
      c.restore();
      R.drawGlyph(BAND[b][0], b === 2 ? '#ff8a66' : '#e8d2a0', sx, sy - T * 1.55, T * 0.42, 0, 1);
    } }
    const e = alive(C); if (!e) return;
    if (e.head) { const k = 1 - Math.max(0, e.head.t) / QQ.headWind, sx = ox + (p.rx + 0.5) * T, sy = oy + (p.ry + 0.5) * T - T * 0.95; R.drawGlyph('首', 'rgba(255,106,77,' + (0.35 + 0.6 * k).toFixed(3) + ')', sx, sy, T * (0.55 + 0.25 * k), 0, 1); }
  }

  function nextStep(C, g) {   // back.js 的 nextSteps() 問這裡：西北繫了、窮奇還在
    const s = st(C);
    if (slain(C, 'qq') && twLoose(C)) { const L2 = lair(C, 2); if (L2) return { id: 'ch2-tw', cat: 'main', w: 64, at: C.whereText(L2.x, L2.y), help: '檮杌',   // v0.10.47
      t: T_('去玄丘塊尖的大廳，斃檮杌', 'Go to the hall at Xuanqiu’s tip and slay Taowu', '玄丘の先の大広間へ行き、檮杌を倒す'),
      d: T_('東北報德繫上以後，玄丘這一塊紙繃緊了，卡在塊尖（十一點鐘那頭、靠圓心）的檮杌醒了。〈左傳〉說牠「告之則頑，舍之則嚚」：同一樣兵器連打，一下比一下打不動，刀、劍、斧、戈換著打；放著牠五息不打，牠就吼，六格內兵器在手裡抖，連按「取」的鍵穩住才能再打。斃了牠，往東南、西南大幽的關就開了。', 'With the northeast cord tied Xuanqiu is taut, and Taowu, wedged at its tip (toward eleven o’clock, near the centre), has woken. “Told, it grew stubborn; left alone, it bawled”: hit it with the same weapon again and again and each blow does less, so switch between saber, sword, axe and dagger-axe; leave it five seconds and it roars, and within six tiles your weapon shakes in your hand until you steady it by pressing the Take key fast. Slay it and the gate to Dayou in the southeast and southwest opens.', '北東の報徳を結ぶと玄丘の紙が張り、先（十一時の方角、中心寄り）に挟まっていた檮杌が目を覚ました。〈左伝〉に「之に告ぐれば則ち頑、之を舎けば則ち嚚」：同じ武器で打ち続けると一打ごとに効かなくなる。刀・剣・斧・戈を持ち替えて打て。五秒放っておけば吼え、六マス以内では武器が手の中で震え、「取る」のキーを連打して止めるまで打てない。倒せば南東・南西の大幽への関が開く。') }; }
    const L = lair(C); if (!s.nw || slain(C, 'qq') || !L) return null;
    return { id: 'ch2-qq', cat: 'main', w: 64, at: C.whereText(L.x, L.y), help: '窮奇',
      t: T_('去大玄塊尖的大廳，斃窮奇', 'Go to the hall at Daxuan’s tip and slay Qiongqi', '大玄の先の大広間へ行き、窮奇を倒す'),   // v0.10.46 寫塊名
      d: T_('西北繫上以後，大玄這一塊紙繃緊了，卡在塊尖（三點鐘那頭、靠圓心）的窮奇醒了。牠一撲先撲頭、燈帽會滅：帶螢囊或若華；牠振翅飛起，會越過壁落到你背後再撲：轉過身，頭上冒紅「首」就走開。斃了牠，骨頭從縫口鬆開，往東北玄丘的關就開了。', 'With the northwest cord tied Daxuan is taut, and Qiongqi, wedged at its tip (toward three o’clock, near the centre), has woken. It goes for your head and puts out your lamp hat: bring a firefly bag or a Ruo flower. When it takes off it clears the walls and lands behind you to spring again: turn around, and step away when a red 首 appears over your head. Slay it and its bones loosen from the seam; the gate to Xuanqiu in the northeast opens.', '北西を結ぶと大玄の紙が張り、先（三時の方角、中心寄り）に挟まっていた窮奇が目を覚ました。まず頭に飛びかかり灯の帽子を消す：螢囊か若華を持て。舞い上がれば壁を越えて背後に降り、また襲う。振り向き、頭上に赤い「首」が出たら離れろ。倒せば骨が縫い目から緩み、北東の玄丘への関が開く。') };
  }

  function ttStep(C, g) {   // v0.10.51 back.js 的 nextSteps() 問這裡：大幽繫了一角、饕餮還在（另一條還鬆著也列）
    const L = lair(C, 1); if (!ttLoose(C) || twLoose(C) || !L) return null;
    const hold = !!(C.ttHold && C.ttHold());   // v0.10.74 四條都繫上了：斗柄卡著，這張排最前面
    return { id: 'ch2-tt', cat: 'main', w: hold ? 84 : 66, at: C.whereText(L.x, L.y), help: '饕餮',
      t: hold ? T_('斗柄卡住了：斃饕餮', 'The Dipper is stuck: slay the taotie', '斗柄が止まった：饕餮を倒す') : T_('去大幽塊尖的大廳，斃饕餮', 'Go to the hall at Dayou’s tip and slay the taotie', '大幽の先の大広間へ行き、饕餮を倒す'),
      d: T_((hold ? '四條維都繫上了，斗柄卻卡著不動：饕餮卡在大幽塊尖（七點鐘那頭、靠圓心），咬著往圓心那一截。斃了牠，斗柄才往西北轉，三格回到西北。' : '大幽繫上了一角，卡在塊尖（七點鐘那頭、靠圓心）的饕餮醒了。') + '牠只有頭，刀兵傷不了；牠咬的是你手上的東西。帶幾樣土伯角、柱石或角燈（大廳邊上也有柱可鑿），等牠頭上從「飽」到「饞」、「饕」，選中拿在手上讓牠咬：害及其身，越餓傷得越重。拿著吃的，牠只吞吃的、餓得慢些；什麼都沒拿，牠會叼走囊裡的東西（斃了吐出來還你）。', (hold ? 'All four cords are tied, yet the Dipper’s handle is stuck: the taotie wedged at the tip of Dayou (toward seven o’clock, near the centre) has its teeth in the stretch toward the centre. Only when it is slain will the handle turn northwest, three notches back to the northwest. ' : 'With one corner of Dayou tied, the taotie wedged at its tip (toward seven o’clock, near the centre) has woken. ') + 'It is only a head, and blades do nothing to it; it bites whatever you are holding. Bring some Tubo horns, pillar stones or horn lanterns (there are pillar shards to chip at the edge of the hall too), wait until the word over its head goes from sated to craving or ravenous, select one in your bag and let it bite: the harm reaches its own body, and the hungrier it is the worse. Hold food and it swallows only the food and grows hungry more slowly; hold nothing of the sort and it snatches something from your bag (it gives it all back when slain).', (hold ? '四本の維は結ばれたのに、斗柄が引っかかって動かない。大幽の先（七時の方角、中心寄り）に挟まった饕餮が、中心へ向かう一節に噛みついている。倒してはじめて斗柄は北西へ回り、三目盛りで北西に戻る。' : '大幽の一隅を結ぶと、先（七時の方角、中心寄り）に挟まっていた饕餮が目を覚ました。') + '頭だけで、刃はまるで効かない。噛みつくのは手に持ったものだ。土伯角・柱石・角灯をいくつか持ち（大広間の端にも削れる柱がある）、頭上が「飽」から「饞」「饕」に進んだら、袋で選んで噛ませろ。害其の身に及ぶ——飢えるほど傷は深い。食べ物を持てば食べ物だけを呑み、飢えが遅くなる。何も持たなければ袋のものをくわえていく（倒せば返ってくる）。') };
  }

  function place(C) {   // 大地圖的指路：塊尖的大廳
    const s = st(C);
    if (ttLoose(C) && !twLoose(C)) { const L1 = lair(C, 1); if (L1) return { id: 'yd-tt', back: true, name: T_('塊尖的大廳（饕餮）', 'The hall at the tip (taotie)', '先の大広間（饕餮）'), x: L1.x, y: L1.y, r: 10 }; }   // v0.10.51
    if (slain(C, 'qq') && twLoose(C)) { const L2 = lair(C, 2); if (L2) return { id: 'yd-tw', back: true, name: T_('塊尖的大廳（檮杌）', 'The hall at the tip (Taowu)', '先の大広間（檮杌）'), x: L2.x, y: L2.y, r: 10 }; }   // v0.10.47
    const L = lair(C); if (!s.nw || slain(C, 'qq') || !L) return null;
    return { id: 'yd-qq', back: true, name: T_('塊尖的大廳（窮奇）', 'The hall at the tip (Qiongqi)', '先の大広間（窮奇）'), x: L.x, y: L.y, r: 10 };
  }

  function houtuLines(C, g) {   // 斃了窮奇，后土說一回；v0.10.47 斃了檮杌，再說一回
    const s = st(C), h = s.houtu || (s.houtu = {});
    if (slain(C, 'tt') && !h.ttTold && (h.twTold || !slain(C, 'tw'))) { h.ttTold = 1; return [   // v0.10.51 斃了饕餮
      T_('「饕餮。」他沒有回頭。「縉雲氏的不才子。〈左傳〉說牠『貪于飲食，冒于貨賄……不知紀極』。」', '“The taotie.” He doesn’t turn. “Jinyun’s worthless son. The Zuozhuan says it was ‘greedy for food and drink, covetous of goods and bribes… and knew no limit’.”', '「饕餮か」彼は振り返らない。「縉雲氏の不才の子だ。〈左伝〉に『飲食を貪り、貨賄を冒す……紀極を知らず』とある」'),
      T_('「周人把牠鑄在鼎上，有首無身。」他停了一下。「鑄給吃的人看：吞得太多，傷的是自己。」', '“The Zhou cast it on their cauldrons, a head with no body.” He pauses. “Cast for those who ate from them to see: swallow too much, and it is yourself you harm.”', '「周の人はあれを鼎に鋳た。首があって身がない」少し間があった。「食う者に見せるためだ——呑みすぎれば、傷つくのは自分だと」'),
      T_('「貪的東西，以為什麼都吞得下。」他抬頭看著根，很久沒說話。「一整張紙也是。」', '“A greedy thing thinks it can swallow anything.” He looks up at the roots, and says nothing for a long while. “A whole sheet of paper, even.”', '「貪るものは、何でも呑みこめると思っている」彼は根を見上げ、長いあいだ黙っていた。「紙一枚まるごとでもな」'),   // 小破綻：翻紙也是一種吞（不說破）
      T_('「牠的骨卡在往圓心的那一截。現在鬆了。」他停了一下。「還有一個。」他沒有說是什麼。', '“Its bones were jammed in the stretch toward the centre. They are loose now.” He pauses. “One more.” He does not say what.', '「その骨が中心への一節に挟まっていた。いまは緩んだ」少し間があった。「あと一つだ」何かは言わなかった。')]; }
    if (slain(C, 'tw') && !h.twTold && (h.qqTold || !slain(C, 'qq'))) { h.twTold = 1; const kin = C.kin && C.kin(); return [
      T_('「檮杌。」他沒有回頭。「顓頊的不才子。〈左傳〉說牠『不可教訓，不知話言』。」', '“Taowu.” He doesn’t turn. “Zhuanxu’s worthless son. The Zuozhuan says it ‘could not be taught and did not understand speech’.”', '「檮杌か」彼は振り返らない。「顓頊の不才の子だ。〈左伝〉に『教訓すべからず、話言を知らず』とある」'),
      kin ? T_('「我父親跟顓頊爭過帝。」他停了很久。「爭到最後，兒子們在紙背上碰頭。」', '“My father fought Zhuanxu to be emperor.” He is silent a long while. “In the end, the sons meet on the back of the paper.”', '「父は顓頊と帝の座を争った」長いあいだ黙っていた。「争いの果てに、息子どうしが紙の裏で出会う」')
        : T_('「〈天文訓〉說，共工跟顓頊爭過帝。」說到這裡，他停住了，沒有說下去。', '“The Celestial Patterns says Gonggong fought Zhuanxu to be emperor.” There he stops, and says no more.', '「〈天文訓〉に、共工は顓頊と帝の座を争ったとある」そこで彼は口をつぐみ、先を言わなかった。'),   // 小破綻：不說破（〈一百九十五〉的規矩）
      T_('「牠的骨卡在往大幽的縫口。現在鬆了。」他停了一下。「還有兩個。」', '“Its bones were jammed in the seam toward Dayou. They are loose now.” He pauses. “Two more.”', '「その骨が大幽への縫い目に挟まっていた。いまは緩んだ」少し間があった。「あと二つだ」')]; }
    if (!slain(C, 'qq') || h.qqTold) return null; h.qqTold = 1;
    return [T_('「窮奇。」他沒有回頭。「少皞的不才子。〈左傳〉說舜把四凶丟到四邊去擋螭魅，地維一斷，牠們就順著裂縫滑進來了。」', '“Qiongqi.” He doesn’t turn. “Shaohao’s worthless son. The Zuozhuan says Shun cast the Four Fiends out to the four edges to hold back the goblins; once the cords snapped, they slid in along the cracks.”', '「窮奇か」彼は振り返らない。「少皞の不才の子だ。〈左伝〉に、舜は四凶を四方の果てへ投げて螭魅を防がせたとある。地維が断たれて、裂け目を伝って滑りこんできた」'),
      T_('「不才子。」他又說了一遍，停了很久。「做兒子的替父親做了什麼，史書就怎麼寫他。」', '“A worthless son.” He says it again, and is silent a long while. “What a son does for his father is what the histories will write of him.”', '「不才の子」彼はもう一度言って、長いあいだ黙っていた。「子が父のために何をしたか。史書はそれで子を書く」'),   // v0.10.44 小破綻：說的是窮奇，也是他自己
      T_('「牠的骨卡在往東北的縫口。現在鬆了。」他停了一下。「還有三個。」', '“Its bones were jammed in the seam toward the northeast. They are loose now.” He pauses. “Three more.”', '「その骨が北東への縫い目に挟まっていた。いまは緩んだ」彼は少し間を置いた。「あと三つだ」'),
      T_('「牠們本來是擋在外面的。」他抬頭看著根。「現在在裡面——外面是什麼在擋？」', '“They were put out there to hold something back.” He looks up at the roots. “Now they are in here. So what is holding the outside back?”', '「あいつらは、もともと外で何かを防ぐためにいた」彼は根を見上げた。「いまは内にいる——では、外は何が防いでいる？」')];   // v0.10.42 伏筆（〈左傳〉「以禦螭魅」，終幕的渾敦收）
  }

  root.CH2_XIONG = { QQ, TW, TT, HARD, LATER, CLAW, tick, act, etick, kill, bossBar, drawEnt, drawLit, nextStep, ttStep, place, houtuLines, houtuOffer, sendNear, nearRoot, route, claws, alive, slain, takeK, shakeArm, shakeTick, shakeKey, shaking, keyLab, twLoose, ttLoose, band };
})(typeof window !== 'undefined' ? window : globalThis);

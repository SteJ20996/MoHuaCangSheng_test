// 第二章：四凶（使用者定，docs/DAILY.md〈一百九十〉）。〈左傳·文公十八年〉「流四凶族，渾敦，窮奇，檮杌，饕餮，投諸四裔，以禦螭魅。」
// 地維一絕，紙背四角鬆了，四凶順著裂縫往裡滑，卡在三塊紙靠圓心的尖上：窮奇（第一塊）、檮杌（第三塊）、饕餮（第二塊）；渾敦在囟（終幕）。
// v0.10.40 先做窮奇：〈海內北經〉「窮奇狀如虎，有翼，食人從首始」；〈左傳〉「少皞氏有不才子……謂之窮奇」。
//   西北蹏通繫上，第一塊紙一繃，卡在塊尖大廳裡的窮奇被擠醒。
//   撲首（從首始）：挨近了先縮身蓄勢，一撲撲頭——燈帽滅了十幾息（手上的螢囊、地上的若華、狐燈照樣亮），躲開就撲空。
//   翼越（有翼）：隔著四到十六格，振翅飛起，影子落在你腳下；壁擋不住，落地震一圈，落下來愣一下。
//   不離塊尖：人走遠了牠回大廳；走出四十八格牠縮回縫裡，回來時命是滿的。
//   斃了：牠的骨頭從縫口鬆開，往第三塊（東北）的關開了。
(function (root) {
  'use strict';
  const U = root.U, G = root.G, DB = G.DB, tr = root.tr;
  const T_ = (zh, en, ja) => tr(zh, en, ja);
  const QQ = { hp: 1500, atk: 20, wake: 40, leash: 34, step: 0.3, headR: 1, headWind: 0.7, headDmg: 26, hatOut: 12, headCD: [3.5, 5],
    leapMin: 4, leapMax: 16, rise: 1.3, leapDmg: 32, leapCD: [7, 10], stun: 0.9, barR: 30, cour: 150 };
  // 檮杌、饕餮還沒做：那一塊的凶倒之前，關先由前一角繫上來開（暫時的，做了那一隻就改成打完才開）
  const LATER = { '2-1': 'NE' };

  if (!DB['窮奇']) DB['窮奇'] = { s: 9, kind: 'beast', ink: '#8a5a3c', hp: QQ.hp, atk: QQ.atk, name: '窮奇', walk: 1, vis: [0.95, 1], flam: 0, light: 0, ch: '窮奇', back: true, en: 'Qiongqi', ja: '窮奇',
    flavor: '窮奇：四凶之一。〈海內北經〉「窮奇狀如虎，有翼，食人從首始」；〈左傳〉「少皞氏有不才子……謂之窮奇」。卡在大玄（第一塊紙）塊尖的大廳裡。一撲先撲頭，燈帽就滅；有翼，壁擋不住。',
    enFlavor: 'Qiongqi, one of the Four Fiends. “Qiongqi looks like a tiger, has wings, and eats people head first” (Classic of Regions Within the Seas, North); “Shaohao had a worthless son… they called him Qiongqi” (Zuozhuan). It is wedged in the great hall at the tip of Daxuan, the first plate. It goes for your head first and puts out your lamp hat; it has wings, and walls do not stop it.',
    jaFlavor: '窮奇：四凶のひとつ。〈海内北経〉「窮奇は状虎の如く、翼有り、人を食ふに首より始む」、〈左伝〉「少皞氏に不才の子有り……之を窮奇と謂ふ」。大玄（一枚目の紙）の先の大広間に挟まっている。まず頭に飛びかかり、灯の帽子を消す。翼があり、壁では止まらない。' };
  if (root.Entities && Entities.POUNCE_WARN) Entities.POUNCE_WARN['窮奇'] = 0.5;
  (G.BACK_INK || (G.BACK_INK = {}))['窮奇'] = '#e0a27a';

  const rand = (a) => a[0] + Math.random() * (a[1] - a[0]);
  const st = (C) => C.st();
  const slain = (C, id) => !!((st(C).xiong || {})[id]);
  const lair = (C) => C.lairOf ? C.lairOf(0) : null;
  const alive = (C) => (C.backEnts && C.backEnts.list.find(e => e.type === '窮奇')) || null;
  const walk = (C, x, y) => { const d = DB[C.back.get(x, y)]; return !!d && d.walk > 0 && C.back.get(x, y) !== '黑'; };
  const nearWalk = (C, x, y, r) => { for (let q = 0; q <= r; q++) for (let dy = -q; dy <= q; dy++) for (let dx = -q; dx <= q; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== q) continue; const X = x + dx, Y = y + dy; if (walk(C, X, Y) && !C.backEnts.at(X, Y)) return [X, Y]; } return null; };
  const angered = (e) => !!(e.angry || e.provoked > 0);

  // ---------- v0.10.42（劇本第十場，使用者定）送到離大廳最近的若木、往大廳的爪痕 ----------
  // 地縫靠紙邊、大廳離圓心二百三十格，兩處直線就隔了一千格（五個種子量過），這一段原本一句劇情都沒有：
  // 后土送你到第一塊裡離大廳最近的若木根下（根路，不要符紙）；路上從大廳往外五百多格，每隔幾格地上一道「爪」，越近越新。
  const CLAW = { span: 520, gap: 9, from: 12, tipR: 3, calc: 700, box: 160, cap: 700000 };   // 離大廳最近的若木量過在二百四十到四百七十格外（五個種子），爪痕拉到五百二十格，從那棵根下走不遠就看得到
  function nearRoot(C) {   // 第一塊裡離大廳最近、根下站得住的若木
    const B = C.back, L = lair(C); if (!B || !L || !C.rootFoot) return null; let best = null, bd = Infinity;
    for (const gt of B.gates || []) { if (B.plateAt(gt.x, gt.y) !== 0) continue; const d = Math.hypot(gt.x - L.x, gt.y - L.y); if (d >= bd) continue; const foot = C.rootFoot(gt); if (foot) { bd = d; best = { gt, foot, d: U.r4(d) }; } }
    return best;
  }
  function sendNear(C, g) {   // 后土順著根路送你過去（跟他帶路一樣不要符紙、不耗力與飽）
    const r = nearRoot(C), p = g.player, L = lair(C); if (!r || !L) return false;
    if (C.backEnts) C.backEnts.list = C.backEnts.list.filter(e => !(e.type === '后土' && e.guide));
    p.x = p.rx = p.fromX = r.foot[0]; p.y = p.ry = p.fromY = r.foot[1]; p.moveT = 0; p.leg = null; if (g.stopWalk) g.stopWalk(); g.keys.clear();
    const R = g.renderer; if (R) { R.camInit = false; R.lastMobile = []; }
    g.fx.push({ type: 'float', x: r.foot[0], y: r.foot[1] - 0.5, text: T_('根路', 'root road', '根の道'), color: '#d6ae79', t: 0, dur: 1.2 }); if (root.SFX && SFX.learn) SFX.learn();
    g.message(T_('后土走在前頭，你跟著他順著若木的根走了很久，出來時，已經在離塊尖最近的若木根下。大廳' + C.whereText(L.x, L.y) + '。剩下的路，他沒有再送。', 'Houtu goes ahead, and you follow him along the Ruomu roots for a long time; when you come out, you are under the Ruomu root nearest the tip. The hall is ' + C.whereText(L.x, L.y) + '. The rest of the way, he does not see you.', '后土が先に立ち、若木の根をたどって長いこと歩いた。出てみると、先にいちばん近い若木の根の下だった。大広間は' + C.whereText(L.x, L.y) + '。そこから先は、彼はもう送らなかった。'));
    st(C).qqSent = g.day(); g.barSig = ''; if (g.save) g.save();
    return true;
  }
  function houtuOffer(C, g) {   // 西北繫了、窮奇還在：跟后土說話，他說送你過去（back.js 的 talkHoutu 在冷話之前問這裡）
    const s = st(C); if (!s.nw || slain(C, 'qq') || s.flip || s.end || !nearRoot(C)) return false;
    g.talk(T_('后土', 'Houtu', '后土'), [T_('「塊尖離這裡遠。」他沒有回頭。「離那裡最近的若木，我送你過去；剩下的，你自己走。」', '“The tip is a long way from here.” He does not turn. “I’ll take you to the Ruomu nearest it; the rest of the way, you walk.”', '「先はここから遠い」彼は振り返らない。「いちばん近い若木までは送ってやる。そこから先は、自分で歩け」')],
      [{ label: T_('送我過去', 'Take me there', '送ってもらう'), fn: () => sendNear(C, g) }, { label: T_('不用', 'No need', 'いい') }]);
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
    const s = st(C), p = g.player;
    for (const key in LATER) if (!(s.open || {})[key] && (s.knots || {})[LATER[key]]) C.openGate(key, false);   // 還沒做的凶：前一角繫上就開
    if (!g.under() || C.mode === 'first' || !s.nw || slain(C, 'qq') || s.flip || s.end) return;
    const L = lair(C); if (!L) return;
    if (U.cheb(p.x, p.y, L.x, L.y) <= CLAW.calc) {   // v0.10.42 爪痕：走近了才算（算一次約兩三百毫秒）；走到三格內說一聲
      const cl = claws(C);
      if (!s.clawTip && cl.some(m => U.cheb(m.x, m.y, p.x, p.y) <= CLAW.tipR)) { s.clawTip = g.day(); g.toast(T_('爪痕', 'Claw marks', '爪痕'), T_('地上一道一道的爪痕，越往圓心越新。牠剛剛從縫裡抽出身子——順著爪痕走，就是塊尖的大廳。', 'Claw marks score the ground, one after another, fresher the nearer the centre. It has only just pulled itself out of the seam: follow the marks and you reach the hall at the tip.', '地面に爪の跡が幾筋も続いている。円の中心へ近づくほど新しい。あいつは縫い目から身を抜いたばかりだ——爪痕をたどれば、先の大広間に着く。'), 9000); }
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
      if (!s.qqSeen) { s.qqSeen = g.day(); g.toast(T_('窮奇', 'Qiongqi', '窮奇'), T_('塊尖的大廳裡，一隻生翼的虎從骨縫裡抽出身子。〈海內北經〉「窮奇狀如虎，有翼，食人從首始」——牠一撲先撲頭，燈帽會滅：帶著螢囊或若華。地上看見牠的影子，就躲開。', 'In the great hall at the tip, a winged tiger drags itself out of the bone seam. “Qiongqi looks like a tiger, has wings, and eats people head first.” It goes for your head and puts out your lamp hat: carry a firefly bag or a Ruo flower. When you see its shadow on the ground, get out from under it.', '先の大広間で、翼のある虎が骨の縫い目から身を引き抜いた。〈海内北経〉「窮奇は状虎の如く、翼有り、人を食ふに首より始む」——まず頭に飛びかかり、灯の帽子を消す。螢囊か若華を持て。地面に影が見えたら、その下から逃げろ。'), 14000); }
    }
  }

  function act(C, g, e, p, d) {   // 照步子走的（back.js 的 act 先問這裡）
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
    if (!C.calm() && d >= QQ.leapMin && d <= QQ.leapMax && !(e.leapCD > 0)) {   // 翼越：影子落在你腳下
      e.leap = { t: QQ.rise, x: p.x, y: p.y, fromX: e.x, fromY: e.y }; e.moveT = 0.2; if (g.pounceCue) g.pounceCue(e);
      if (!st(C).qqLeapTip) { st(C).qqLeapTip = 1; g.message(T_('窮奇振翅飛起——地上的影子落在你腳下。走開！', 'Qiongqi beats its wings and rises — its shadow falls at your feet. Move!', '窮奇が羽ばたいて舞い上がった——影がお前の足もとに落ちる。離れろ！')); }
      return true;
    }
    e.moveT = QQ.step; E.stepTo(e, p.x, p.y, false, true); return true;
  }

  function etick(C, g, e, p, d, dt) {   // 不跟著步子走的：冷卻、撲首的蓄勢、翼越的飛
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
    const at = nearWalk(C, lp.x, lp.y, 2) || [lp.fromX, lp.fromY];
    e.leap = null; e.x = at[0]; e.y = at[1]; e.stunT = QQ.stun; e.moveT = QQ.stun; e.leapCD = rand(QQ.leapCD);
    if (g.renderer) g.renderer.shake = Math.max(g.renderer.shake || 0, 0.35);
    if (root.SFX && SFX.ram) SFX.ram();
    if (!p.dead && U.cheb(at[0], at[1], p.x, p.y) <= 1) g.hit(e, QQ.leapDmg);
    else g.fx.push({ type: 'float', x: at[0], y: at[1] - 0.5, text: T_('落空', 'missed', '空振り'), color: G.INK.black, t: 0, dur: 0.9 });
  }

  function kill(C, g, e) {
    if (e.type !== '窮奇') return false;
    const s = st(C); s.xiong = Object.assign({}, s.xiong || {}, { qq: g.day() });
    C.backEnts.remove(e); g.stats.kills++; const got = g.addCourage(QQ.cour, 'kill');
    if (C.addTrust) C.addTrust(3);
    if (g.renderer) g.renderer.shake = 0.6; if (root.SFX && SFX.fuse) SFX.fuse();
    g.toast(T_('窮奇斃', 'Qiongqi slain', '窮奇を倒した'), T_('生翼的虎倒在塊尖上，骨頭一節一節從縫口鬆開。膽氣 +', 'The winged tiger falls at the tip, and its bones loosen from the seam one by one. Courage +', '翼ある虎が先に倒れ、骨が縫い目から一節ずつ緩んでいく。胆力 +') + g.shown('cour', got), 9000);
    C.openGate('0-2', false);
    g.barSig = ''; if (g.save) g.save();
    return true;
  }

  function bossBar(C, g) {   // game.js 的 bossBar() 問這裡：醒著、三十格內
    if (!g.under()) return null; const e = alive(C), p = g.player; if (!e || !e.awake || U.cheb(e.x, e.y, p.x, p.y) > QQ.barR) return null;
    return { name: T_('窮奇', 'Qiongqi', '窮奇'), hp: e.hp, max: e.max || QQ.hp, note: T_('大玄的塊尖', 'the tip of Daxuan', '大玄の先') };
  }

  function drawEnt(C, g, R, e, px, py, T, now) {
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

  function drawLit(C, g, R, ox, oy, now) {   // 畫在夜色上面：往大廳的爪痕（v0.10.42）、撲首的預告（頭上一個紅「首」）、翼越的影子（落點三乘三格）
    const c = R.ctx, T = R.T || R.tile || 32, p = g.player;
    if (clawOn(C, g) && C.claws && C.claws.B === C.back) {   // 爪痕只在燈照得到的地方看得見；越近大廳越新（暗紅），越遠越淡
      const lr = Math.max(1.5, g.lightRadius ? g.lightRadius() : 6) + 0.5;
      for (const m of C.claws.list) { if (Math.hypot(m.x - p.x, m.y - p.y) > lr) continue; const a = 0.3 + 0.5 * m.k, col = m.k > 0.5 ? 'rgba(214,140,104,' + a.toFixed(3) + ')' : 'rgba(176,160,136,' + a.toFixed(3) + ')'; R.drawGlyph('爪', col, ox + (m.x + 0.5) * T, oy + (m.y + 0.5) * T, T * 0.62, m.rot, 1); }
    }
    const e = alive(C); if (!e) return;
    if (e.head) { const k = 1 - Math.max(0, e.head.t) / QQ.headWind, sx = ox + (p.rx + 0.5) * T, sy = oy + (p.ry + 0.5) * T - T * 0.95; R.drawGlyph('首', 'rgba(255,106,77,' + (0.35 + 0.6 * k).toFixed(3) + ')', sx, sy, T * (0.55 + 0.25 * k), 0, 1); }
    const lp = e.leap; if (!lp) return;
    const k = 1 - Math.max(0, lp.t) / QQ.rise, cx = ox + (lp.x + 0.5) * T, cy = oy + (lp.y + 0.5) * T;
    c.save();
    c.fillStyle = 'rgba(0,0,0,' + (0.25 + 0.45 * k).toFixed(3) + ')'; c.beginPath(); c.ellipse(cx, cy, T * (0.6 + 0.9 * k), T * (0.35 + 0.55 * k), 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,106,77,' + (0.35 + 0.5 * k).toFixed(3) + ')'; c.lineWidth = 2; c.setLineDash([T * 0.2, T * 0.12]); c.lineDashOffset = -now * 30; c.strokeRect(cx - T * 1.5, cy - T * 1.5, T * 3, T * 3);
    c.restore();
    R.drawGlyph('影', 'rgba(255,190,170,' + (0.3 + 0.5 * k).toFixed(3) + ')', cx, cy, T * 0.8, 0, 1);
  }

  function nextStep(C, g) {   // back.js 的 nextSteps() 問這裡：西北繫了、窮奇還在
    const s = st(C), L = lair(C); if (!s.nw || slain(C, 'qq') || !L) return null;
    return { id: 'ch2-qq', cat: 'main', w: 64, at: C.whereText(L.x, L.y), help: '窮奇',
      t: T_('去大玄塊尖的大廳，斃窮奇', 'Go to the hall at Daxuan’s tip and slay Qiongqi', '大玄の先の大広間へ行き、窮奇を倒す'),   // v0.10.46 寫塊名
      d: T_('西北繫上以後，大玄這一塊紙繃緊了，卡在塊尖（三點鐘那頭、靠圓心）的窮奇醒了。牠一撲先撲頭、燈帽會滅：帶螢囊或若華；地上看見牠的影子就走開。斃了牠，骨頭從縫口鬆開，往東北玄丘的關就開了。', 'With the northwest cord tied Daxuan, the first plate, is taut, and Qiongqi, wedged at its tip (toward three o’clock, near the centre), has woken. It goes for your head and puts out your lamp hat: bring a firefly bag or a Ruo flower. When its shadow falls on the ground, step away. Slay it and its bones loosen from the seam; the gate to Xuanqiu in the northeast opens.', '北西を結ぶと大玄の紙が張り、先（三時の方角、中心寄り）に挟まっていた窮奇が目を覚ました。まず頭に飛びかかり灯の帽子を消す：螢囊か若華を持て。地面に影が落ちたら離れろ。倒せば骨が縫い目から緩み、北東の玄丘への関が開く。') };
  }

  function place(C) {   // 大地圖的指路：塊尖的大廳
    const s = st(C), L = lair(C); if (!s.nw || slain(C, 'qq') || !L) return null;
    return { id: 'yd-qq', back: true, name: T_('塊尖的大廳（窮奇）', 'The hall at the tip (Qiongqi)', '先の大広間（窮奇）'), x: L.x, y: L.y, r: 10 };
  }

  function houtuLines(C, g) {   // 斃了窮奇，后土說一回
    const s = st(C), h = s.houtu || (s.houtu = {}); if (!slain(C, 'qq') || h.qqTold) return null; h.qqTold = 1;
    return [T_('「窮奇。」他沒有回頭。「少皞的不才子。〈左傳〉說舜把四凶丟到四邊去擋螭魅，地維一斷，牠們就順著裂縫滑進來了。」', '“Qiongqi.” He doesn’t turn. “Shaohao’s worthless son. The Zuozhuan says Shun cast the Four Fiends out to the four edges to hold back the goblins; once the cords snapped, they slid in along the cracks.”', '「窮奇か」彼は振り返らない。「少皞の不才の子だ。〈左伝〉に、舜は四凶を四方の果てへ投げて螭魅を防がせたとある。地維が断たれて、裂け目を伝って滑りこんできた」'),
      T_('「不才子。」他又說了一遍，停了很久。「做兒子的替父親做了什麼，史書就怎麼寫他。」', '“A worthless son.” He says it again, and is silent a long while. “What a son does for his father is what the histories will write of him.”', '「不才の子」彼はもう一度言って、長いあいだ黙っていた。「子が父のために何をしたか。史書はそれで子を書く」'),   // v0.10.44 小破綻：說的是窮奇，也是他自己
      T_('「牠的骨卡在往東北的縫口。現在鬆了。」他停了一下。「還有三個。」', '“Its bones were jammed in the seam toward the northeast. They are loose now.” He pauses. “Three more.”', '「その骨が北東への縫い目に挟まっていた。いまは緩んだ」彼は少し間を置いた。「あと三つだ」'),
      T_('「牠們本來是擋在外面的。」他抬頭看著根。「現在在裡面——外面是什麼在擋？」', '“They were put out there to hold something back.” He looks up at the roots. “Now they are in here. So what is holding the outside back?”', '「あいつらは、もともと外で何かを防ぐためにいた」彼は根を見上げた。「いまは内にいる——では、外は何が防いでいる？」')];   // v0.10.42 伏筆（〈左傳〉「以禦螭魅」，終幕的渾敦收）
  }

  root.CH2_XIONG = { QQ, LATER, CLAW, tick, act, etick, kill, bossBar, drawEnt, drawLit, nextStep, place, houtuLines, houtuOffer, sendNear, nearRoot, route, claws, alive, slain };
})(typeof window !== 'undefined' ? window : globalThis);

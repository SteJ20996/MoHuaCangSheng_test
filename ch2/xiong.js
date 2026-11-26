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
    flavor: '窮奇：四凶之一。〈海內北經〉「窮奇狀如虎，有翼，食人從首始」；〈左傳〉「少皞氏有不才子……謂之窮奇」。卡在第一塊紙塊尖的大廳裡。一撲先撲頭，燈帽就滅；有翼，壁擋不住。',
    enFlavor: 'Qiongqi, one of the Four Fiends. “Qiongqi looks like a tiger, has wings, and eats people head first” (Classic of Regions Within the Seas, North); “Shaohao had a worthless son… they called him Qiongqi” (Zuozhuan). It is wedged in the great hall at the tip of the first plate. It goes for your head first and puts out your lamp hat; it has wings, and walls do not stop it.',
    jaFlavor: '窮奇：四凶のひとつ。〈海内北経〉「窮奇は状虎の如く、翼有り、人を食ふに首より始む」、〈左伝〉「少皞氏に不才の子有り……之を窮奇と謂ふ」。一枚目の紙の先の大広間に挟まっている。まず頭に飛びかかり、灯の帽子を消す。翼があり、壁では止まらない。' };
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

  function tick(C, g, dt) {
    if (C.hatOutT > 0) C.hatOutT = Math.max(0, U.r4(C.hatOutT - dt));
    const s = st(C), p = g.player;
    for (const key in LATER) if (!(s.open || {})[key] && (s.knots || {})[LATER[key]]) C.openGate(key, false);   // 還沒做的凶：前一角繫上就開
    if (!g.under() || C.mode === 'first' || !s.nw || slain(C, 'qq') || s.flip || s.end) return;
    const L = lair(C); if (!L) return;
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
    return { name: T_('窮奇', 'Qiongqi', '窮奇'), hp: e.hp, max: e.max || QQ.hp, note: T_('第一塊塊尖', 'the tip of the first plate', '一枚目の先') };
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

  function drawLit(C, g, R, ox, oy, now) {   // 畫在夜色上面：撲首的預告（頭上一個紅「首」）、翼越的影子（落點三乘三格）
    const e = alive(C); if (!e) return; const c = R.ctx, T = R.T || R.tile || 32, p = g.player;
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
      t: T_('去塊尖的大廳，斃窮奇', 'Go to the hall at the plate’s tip and slay Qiongqi', '先の大広間へ行き、窮奇を倒す'),
      d: T_('西北繫上以後，第一塊紙繃緊了，卡在塊尖（三點鐘那頭、靠圓心）的窮奇醒了。牠一撲先撲頭、燈帽會滅：帶螢囊或若華；地上看見牠的影子就走開。斃了牠，骨頭從縫口鬆開，往東北那一塊的關就開了。', 'With the northwest cord tied the first plate is taut, and Qiongqi, wedged at its tip (toward three o’clock, near the centre), has woken. It goes for your head and puts out your lamp hat: bring a firefly bag or a Ruo flower. When its shadow falls on the ground, step away. Slay it and its bones loosen from the seam; the gate to the northeast plate opens.', '北西を結ぶと一枚目の紙が張り、先（三時の方角、中心寄り）に挟まっていた窮奇が目を覚ました。まず頭に飛びかかり灯の帽子を消す：螢囊か若華を持て。地面に影が落ちたら離れろ。倒せば骨が縫い目から緩み、北東の板への関が開く。') };
  }

  function place(C) {   // 大地圖的指路：塊尖的大廳
    const s = st(C), L = lair(C); if (!s.nw || slain(C, 'qq') || !L) return null;
    return { id: 'yd-qq', back: true, name: T_('塊尖的大廳（窮奇）', 'The hall at the tip (Qiongqi)', '先の大広間（窮奇）'), x: L.x, y: L.y, r: 10 };
  }

  function houtuLines(C, g) {   // 斃了窮奇，后土說一回
    const s = st(C), h = s.houtu || (s.houtu = {}); if (!slain(C, 'qq') || h.qqTold) return null; h.qqTold = 1;
    return [T_('「窮奇。」他沒有回頭。「少皞的不才子。〈左傳〉說舜把四凶丟到四邊去擋螭魅，地維一斷，牠們就順著裂縫滑進來了。」', '“Qiongqi.” He doesn’t turn. “Shaohao’s worthless son. The Zuozhuan says Shun cast the Four Fiends out to the four edges to hold back the goblins; once the cords snapped, they slid in along the cracks.”', '「窮奇か」彼は振り返らない。「少皞の不才の子だ。〈左伝〉に、舜は四凶を四方の果てへ投げて螭魅を防がせたとある。地維が断たれて、裂け目を伝って滑りこんできた」'),
      T_('「牠的骨卡在往東北的縫口。現在鬆了。」他停了一下。「還有三個。」', '“Its bones were jammed in the seam toward the northeast. They are loose now.” He pauses. “Three more.”', '「その骨が北東への縫い目に挟まっていた。いまは緩んだ」彼は少し間を置いた。「あと三つだ」')];
  }

  root.CH2_XIONG = { QQ, LATER, tick, act, etick, kill, bossBar, drawEnt, drawLit, nextStep, place, houtuLines, alive, slain };
})(typeof window !== 'undefined' ? window : globalThis);

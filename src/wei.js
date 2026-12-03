// wei.js —— 地維出現的動畫（v0.9.168，使用者定：docs/DAILY.md〈二百四十六〉）
//   斃了共工以後演一次，約三十息；Esc 按兩次（或點右下角「跳過」）跳過。演完、跳過都記在 p.wei（game.js 的 weiStart()／weiDone()）。
//   · 倒在哪裡，斷柱就落在哪裡：他倒向打倒他的人，斷柱落在你身邊（不壓在你身上）；纏在上面那截地維拖到你腳邊，遠了你就走過去拿。
//   · 斷樁、碑、地縫在不周山盆地正中：斷樁開局就在；碑與縫 gongDown 已經擺好，演到才露出來，跟遊戲裡的位置一格不差。
//   · 鏡頭：先在你身邊 → 飛到盆地正中（紙平、淖乾露出碑、另一截被拽進縫裡）→ 飛回你身邊（解下那截收好；斷柱化成墨滲進紙裡）。
//     十二格內只平移；遠的中途拉高，飛的時候蓋一層淡紙色。
//   · 旁白照遊戲的語言一個字一個字浮出來；有第二章的最後一句引向紙背，沒有的說看不見底。
//   畫在兩層：地上那一層掛在 render.js 的 cineUnder（生靈與人底下、夜色底下）；飛的淡紙與四角暗邊畫在最上面。
(function (root) {
  'use strict';
  const U = root.U, tr = (zh, en, ja) => (root.tr ? root.tr(zh, en, ja) : zh), Lc = (s) => (root.I18N && root.I18N.t ? root.I18N.t(s) : s);
  const INK = '#1f1a16', GONG = '#45204f', HAIR = '#c23b22', MUD = '#5e4a30';
  const clamp01 = (u) => Math.max(0, Math.min(1, u)), seg = (t, a, b) => clamp01((t - a) / (b - a));
  const eOut = (u) => 1 - Math.pow(1 - clamp01(u), 3), eIn = (u) => Math.pow(clamp01(u), 2.2);
  const eIO = (u) => { u = clamp01(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  const lerp = (a, b, u) => a + (b - a) * u, mix = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
  const rnd = (a, b, k) => { const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  const LEN = 30.4;   // 全長幾息
  const K = { stagger: 0.25, fall: 1.25, hit: 2.15, show: 2.7, fly1: 5.4, fly1e: 7.9, name: 8.9, level: 12.1, steleA: 12.8, steleB: 14.8, pull: 15.3, tear: 16.6, slip: 17.6, gone: 18.9, walk: 9.0, fly2: 21.3, fly2e: 23.3, unwind: 23.7, coiled: 25.5, seep: 25.2, seepE: 27.2, out: 29.6 };
  const FAR = 12, MIN_TILE = 10, PILLAR_L = 2.7, ROPE_REACH = 4.2, STEP = 0.26, ARM_MS = 2600;   // 十二格外才拉高；拉高時一格至少十點；斷柱多長；拖到你腳邊的那截最多多長；走一格幾息；Esc 按第一下後幾毫秒內再按才算
  function weiLines(ch2) {   // 旁白〔開始, 結束, 句子, 出處〕（試玩打包時整段拿掉）
    return [
      [0.5, 2.5, tr('共工倒下了。', 'Gonggong falls.', '共工が倒れた。')],
      [2.7, 5.4, tr('他扛著的，是天柱斷下來的上半截，上頭纏著一截舊麻繩。', 'What he carried was the upper half of the broken Pillar of Heaven, an old hemp cord wound around it.', '担いでいたのは、折れた天柱の上半分。古い麻縄が巻きついている。')],
      [5.7, 8.7, tr('另一截，還插在天柱的斷樁旁。', 'The other length is still stuck in the paper beside the stump of the Pillar.', 'もう一本は、折れ残った天柱の根元に刺さったままだ。')],
      [8.9, 11.9, tr('這就是地維，斷成了兩截。', 'This is the cord of the earth, snapped in two.', 'これが地維だ。二つに切れている。'), tr('〈天文訓〉：「天柱折，地維絕。」', 'Huainanzi: 「天柱折，地維絕。」 — “The Pillar of Heaven broke; the cord of the earth snapped.”', '〈天文訓〉：「天柱折れ、地維絶ゆ。」')],
      [12.1, 15.1, tr('紙慢慢平了；淖乾了，泥裡露出一塊碑。', 'The paper settles flat. The mire dries, and a stele shows through the mud.', '紙がゆっくり平らに戻る。淖が乾き、泥の中から碑が現れた。')],
      [15.3, 18.5, tr('紙底下那一截被往回拽，柱腳旁的舊縫又被扯開——', 'The length beneath the paper is dragged back down, tearing open the old rift by the pillar’s foot—', '紙の下の一本が引き戻され、柱の根元の古い裂け目がまた開いていく――')],
      [18.7, 21.3, tr('它滑進縫裡，垂向紙的背面。', 'It slips into the rift and hangs down toward the back of the paper.', '縄は裂け目へ滑り込み、紙の裏へと垂れた。')],
      [23.5, 26.5, tr('你把斷柱上那一截解下來，收在身上。', 'You unwind the length from the broken pillar and keep it.', '折れた柱に巻きついた一本をほどき、身につけた。')],
      [26.7, 29.8, ch2 ? tr('一截在你手上，一截垂在縫裡。順著它，下得到紙的背面。', 'One length in your hand, one hanging in the rift. Follow it down, and you reach the back of the paper.', '一本は手に、一本は裂け目に。それを伝えば、紙の裏へ下りられる。')
        : tr('一截在你手上，一截垂在縫裡，看不見底。', 'One length in your hand, one hanging in the rift; you cannot see the bottom.', '一本は手に、一本は裂け目に垂れている。底は見えない。')],
    ];
  }
  let S = null;

  // ---------- 位置（連續座標：整數是格的左上角，格心 +0.5） ----------
  function stage(g, rec) {
    const p = g.player, w = g.world, DB = root.G.DB, z = g.bossZone ? g.bossZone('共工') : null, s = p.stump, r = g.crackAt ? g.crackAt() : null, st = p.gongStele;
    const stump = s ? [s.x + 0.5, s.y + 0.5] : z ? [z.x + 0.5, z.y + 0.5] : [p.x + 0.5, p.y - 3.5];
    const hole = r ? [r[0] + 1.5, r[1] + 0.9] : [stump[0] + 1, stump[1] + 1.4], stele = st ? [st.x + 0.5, st.y + 0.5] : [stump[0] - 2, stump[1] + 1];
    const at = Array.isArray(rec.at) && rec.at.length === 2 ? rec.at : [p.x + 3, p.y];
    const P = { stump, hole, stele, at, feet: [at[0] + 0.5, at[1] + 1.55], pc: [p.rx + 0.5, p.ry + 0.5] };   // 腳：陸相的「工」畫在那一格中心、高一格多（render.js 的 gongGlow）
    P.G0 = [(stump[0] + hole[0] + stele[0]) / 3, (stump[1] + hole[1] + stele[1]) / 3];   // 盆地正中那一群的中心
    let ux = P.pc[0] - P.feet[0], uy = P.pc[1] - P.feet[1], d = Math.hypot(ux, uy); if (d < 0.5) { ux = 1; uy = 0; d = 1; } ux /= d; uy /= d;
    const side = rnd(at[0], at[1], 5) < 0.5 ? 1 : -1, phi = d >= PILLAR_L + 1 ? 0 : Math.asin(Math.min(1, 1 / d)) * side;   // 倒向你，但柱身不壓在你身上：近了就往旁邊偏
    P.theta = Math.atan2(ux, -uy) + phi; P.d = d;
    P.top = [P.feet[0] + Math.sin(P.theta) * PILLAR_L, P.feet[1] - Math.cos(P.theta) * PILLAR_L];
    P.FP = mix(P.feet, P.top, 0.45);   // 倒下的斷柱中段
    const reach = Math.min(Math.max(1.6, d - 0.7), ROPE_REACH), nx = -uy, ny = ux;   // 柱上那截：從柱子正中往你那頭拖在地上，斷頭散開
    P.ropeEnd = [P.feet[0] + ux * reach + nx * 0.45 * side, P.feet[1] + uy * reach + ny * 0.45 * side];
    // 遠了就走過去：走到繩頭旁那一格（走得到的才走；走不到繩頭照樣飛到手上）
    P.path = null;
    if (Math.hypot(P.ropeEnd[0] - P.pc[0], P.ropeEnd[1] - P.pc[1]) > 1.8 && g.findPath && g.nearestTile) {
      const ok = (x, y) => { const dd = DB[w.get(x, y)]; return !!dd && dd.walk > 0 && dd.kind !== 'water' && !g.ents.at(x, y) && !(x === p.x && y === p.y); };
      const tgt = g.nearestTile(Math.floor(P.ropeEnd[0] + ux * 0.6), Math.floor(P.ropeEnd[1] + uy * 0.6), ok, 3);
      const path = tgt ? g.findPath(tgt[0], tgt[1], true, true) : null; if (path && path.length && path.length <= 24) P.path = path;
    }
    const last = P.path ? P.path[P.path.length - 1] : [p.x, p.y]; P.pcE = [last[0] + 0.5, last[1] + 0.5];
    // 淖：盆地正中一圈（避開斷樁、縫、碑），碑上那一團最厚（最後四團）
    const skip = new Set([[s && s.x, s && s.y], [st && st.x, st && st.y]].filter(q => q[0] !== undefined && q[0] !== null).map(q => q[0] + ',' + q[1]));
    if (r) for (const [a, b] of [[r[0], r[1]], [r[0] + 1, r[1]], [r[0] + 2, r[1] + 1]]) skip.add(a + ',' + b);
    const land = (x, y) => { const dd = DB[w.get(x, y)]; return !!dd && dd.kind !== 'water' && !skip.has(x + ',' + y); };
    P.mud = [];
    for (let i = 0; P.mud.length < 13 && i < 90; i++) { const a = rnd(i, 1, 13) * 6.283, rr = 2.2 + 4.2 * Math.sqrt(rnd(i, 2, 13)), mx = Math.floor(P.G0[0] + Math.cos(a) * rr * 1.4), my = Math.floor(P.G0[1] + Math.sin(a) * rr * 0.75); if (Math.abs(mx + 0.5 - P.G0[0]) < 2.6 && Math.abs(my + 0.5 - P.G0[1]) < 1.6) continue; if (land(mx, my)) P.mud.push([mx, my]); }
    const sx = Math.floor(stele[0]), sy = Math.floor(stele[1]); P.mud.push([sx, sy], [sx - 1, sy], [sx, sy + 1], [sx + 1, sy]);
    P.dist = Math.hypot(P.pc[0] - P.G0[0], P.pc[1] - P.G0[1]);
    return P;
  }

  // ---------- 繩（verlet；俯看：地上有摩擦，沒有重力） ----------
  function mkRope(pts) { return { p: pts.map(q => q.slice()), o: pts.map(q => q.slice()), r: pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), pin: new Map() }; }
  function meander(a, b, n, amp, ph) { const out = [], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; for (let i = 0; i <= n; i++) { const u = i / n, s = Math.sin(u * Math.PI) * (Math.sin(u * 7.1 + ph) * amp + Math.sin(u * 15.3 + ph * 2) * amp * 0.3); out.push([a[0] + dx * u + nx * s, a[1] + dy * u + ny * s]); } return out; }
  function stepRope(R, damp) {
    const P = R.p, O = R.o, n = P.length;
    for (let i = 0; i < n; i++) { if (R.pin.has(i)) continue; const vx = (P[i][0] - O[i][0]) * damp, vy = (P[i][1] - O[i][1]) * damp; O[i][0] = P[i][0]; O[i][1] = P[i][1]; P[i][0] += vx; P[i][1] += vy; }
    for (let k = 0; k < 14; k++) {
      for (const [i, q] of R.pin) { P[i][0] = q[0]; P[i][1] = q[1]; }
      for (let i = 0; i < n - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-6, d = (L - R.r[i]) / L, pa = R.pin.has(i), pb = R.pin.has(i + 1); if (pa && pb) continue; const wa = pa ? 0 : pb ? 1 : 0.5, wb = pb ? 0 : pa ? 1 : 0.5; a[0] += dx * d * wa; a[1] += dy * d * wa; b[0] -= dx * d * wb; b[1] -= dy * d * wb; }
    }
    for (const [i, q] of R.pin) { P[i][0] = q[0]; P[i][1] = q[1]; O[i][0] = q[0]; O[i][1] = q[1]; }
  }

  // ---------- 共工與斷柱 ----------
  function gongRot(t) {   // 晃兩下，往你那頭倒（柱頂轉向你），落地彈一下
    const th = S.pos.theta, sg = th < 0 ? -1 : 1;
    if (t < K.fall) return 0.05 * Math.sin(t * 9) * seg(t, K.stagger, K.fall);
    return th * eIn(seg(t, K.fall, K.hit)) - (t >= K.hit ? sg * 0.06 * Math.exp(-(t - K.hit) * 7) * Math.sin((t - K.hit) * 30) : 0);
  }
  function onPillar(t, lx, ly) { const P = S.pos, r = gongRot(t), cs = Math.cos(r), sn = Math.sin(r), y = -1.05 + ly; return [P.feet[0] + lx * cs - y * sn, P.feet[1] + lx * sn + y * cs]; }
  const handAt = () => { const p = S.g.player; return [p.rx + 0.86, p.ry + 0.56]; };

  // ---------- 每一小步：繩、人走、聲音、該露出來的 ----------
  function sim(t) {
    const P = S.pos, dt = 1 / 120;
    while (S.simT < t) {
      const u = S.simT, Ur = S.U;
      if (u < K.unwind) Ur.pin.set(0, onPillar(u, 0, 0.12)); else if (Ur.pin.has(0)) Ur.pin.delete(0);   // 柱上那截：一頭纏在柱子正中
      if (u >= K.unwind - 0.2) {   // 斷頭那一端進了手（離手遠的，繩頭自己飛過來）；解開以後一節一節收成一圈
        const last = Ur.p.length - 1; if (!S.pinFrom) S.pinFrom = Ur.p[last].slice();
        const k = eIO(seg(u, K.unwind - 0.2, K.unwind + 0.4)), h = handAt(); Ur.pin.set(last, [lerp(S.pinFrom[0], h[0], k), lerp(S.pinFrom[1], h[1], k)]);
        if (u >= K.unwind + 0.4) { const rate = lerp(0.6, 2.6, seg(u, K.unwind + 0.4, K.coiled - 0.4)); let rm = rate * dt; while (rm > 0 && Ur.r.length > 1) { const j = Ur.r.length - 1, take = Math.min(Ur.r[j], rm); Ur.r[j] -= take; rm -= take; S.coil += take; if (Ur.r[j] <= 1e-4) { Ur.p.pop(); Ur.o.pop(); Ur.r.pop(); Ur.pin.delete(Ur.p.length); Ur.pin.set(Ur.p.length - 1, h); } } }
      }
      stepRope(Ur, u < K.hit + 0.6 ? 0.9 : 0.86);
      if (S.L) {   // 紙裡伸出來那截：一頭在洞口；紙平的時候被紙底下往回拽
        S.L.pin.set(0, P.hole);
        if (u >= K.pull) { const rate = lerp(0.12, 1.6, eIn(seg(u, K.pull, K.slip + 0.6))); let rm = rate * dt; while (rm > 0 && S.L && S.L.r.length) { const take = Math.min(S.L.r[0], rm); S.L.r[0] -= take; rm -= take; if (S.L.r[0] <= 1e-4) { S.L.p.shift(); S.L.o.shift(); S.L.r.shift(); if (!S.L.r.length) { S.L = null; break; } } } }
        if (S.L) stepRope(S.L, 0.84);
      }
      S.simT += dt;
    }
  }
  function walk(t) {   // 遠了就走過去拿繩頭（照遊戲裡走一格的快慢；鏡頭這時多半在盆地正中）
    const P = S.pos, p = S.g.player, path = P.path; if (!path) return;
    const x0 = S.from[0], y0 = S.from[1], k = (t - K.walk) / STEP;
    if (k <= 0) { p.rx = x0; p.ry = y0; p.moveT = 0; return; }
    const i = Math.min(path.length, Math.floor(k)), f = i >= path.length ? 0 : k - i, a = i === 0 ? [x0, y0] : path[i - 1], b = i >= path.length ? a : path[i];
    p.rx = lerp(a[0], b[0], f); p.ry = lerp(a[1], b[1], f); p.moveT = i < path.length ? 1 : 0; S.walked = i;
    if (i < path.length) { p.fx = Math.sign(b[0] - a[0]); p.fy = Math.sign(b[1] - a[1]); } else face();
  }
  function face() { const p = S.g.player, P = S.pos, dx = P.FP[0] - (p.rx + 0.5), dy = P.FP[1] - (p.ry + 0.5), m = Math.max(Math.abs(dx), Math.abs(dy)) || 1; p.fx = Math.round(dx / m); p.fy = Math.round(dy / m); if (!p.fx && !p.fy) p.fx = 1; }
  function cue(t) {   // 聲音與該露出來的東西：各一次
    const once = (k, at, fn) => { if (t >= at && !S.done[k]) { S.done[k] = 1; try { fn(); } catch (e) { /* 聲音失敗不影響動畫 */ } } }, F = root.SFX || {};
    once('hit', K.hit, () => F.weiThud && F.weiThud());
    once('pull', K.pull, () => F.weiRope && F.weiRope(3));
    once('tear', K.tear, () => F.weiTear && F.weiTear());
    once('unwind', K.unwind, () => F.weiRope && F.weiRope(1.6));
    once('coiled', K.coiled, () => F.learn && F.learn());
    once('phos', K.steleB + 0.3, () => { const R = S.R; for (const k of S.phosKeys) R.hide.delete(k); });   // 碑四周的燐跟著碑亮起來
  }

  // ---------- 鏡頭（飛的那兩段照距離拉高） ----------
  function camKeys() {
    const P = S.pos, G0 = P.G0, pc = P.pc, pcE = P.pcE, mid = mix(P.feet, pc, 0.5);
    return [   // 〔時間, 看哪裡, 遠近, 這一段是不是飛過去〕
      [0, [mid[0], mid[1] - 0.4], 1], [1.3, [mid[0], mid[1] - 0.4], 1.75], [K.show, mix(pc, P.FP, 0.55), 1.85], [K.fly1, mix(pc, P.FP, 0.6), 1.95, true], [K.fly1e, G0, 1.95], [K.level - 0.2, [G0[0], G0[1] + 0.1], 1.95],
      [K.steleA, mix(G0, P.stele, 0.45), 1.6], [K.pull - 0.2, mix(G0, P.stele, 0.3), 1.6], [K.tear, mix(G0, P.hole, 0.6), 2.0], [K.fly2, mix(G0, P.hole, 0.6), 2.0, true], [K.fly2e, mix(pcE, P.FP, 0.45), 1.9], [K.seepE, mix(pcE, P.FP, 0.3), 1.75], [K.out, [pcE[0] + 0.3, pcE[1] - 0.1], 1.6], [LEN, pcE, 1],
    ];
  }
  function cam(t) {
    const KS = S.keys; let i = 0; while (i < KS.length - 2 && t >= KS[i + 1][0]) i++;
    const a = KS[i], b = KS[i + 1], u = seg(t, a[0], b[0]), ue = eIO(u), q = mix(a[1], b[1], ue);
    let z = lerp(a[2], b[2], ue);
    if (a[3]) {   // 飛：中途拉高到兩處都看得到（近的不拉高，只平移）
      const d = Math.hypot(b[1][0] - a[1][0], b[1][1] - a[1][1]), zFit = Math.max(MIN_TILE / S.T0, S.R.w / (S.T0 * (d + 10)));
      if (zFit < Math.min(a[2], b[2])) { const l0 = Math.log(a[2]), l1 = Math.log(b[2]), lm = Math.log(zFit); z = Math.exp(lerp(l0, l1, ue) + (lm - (l0 + l1) / 2) * Math.sin(Math.PI * u)); }
    }
    const sh = t > K.hit && t < K.hit + 0.5 ? (1 - seg(t, K.hit, K.hit + 0.5)) * 0.09 : 0;
    return { x: q[0] + Math.sin(t * 71) * sh, y: q[1] + Math.cos(t * 59) * sh, z };
  }
  function tilt(t) { const t0 = S.tilt0; return t < K.level ? lerp(t0, -4.5, eOut(seg(t, 0, 0.5))) : -4.5 * (1 - eIO(seg(t, K.level, K.level + 3.0))); }   // 紙還斜著，平的時候慢慢回正
  function setTilt(d) {
    const R = S.R, el = document.getElementById('world'); if (!el) return;
    if (Math.abs(d) > 0.01) { const a = Math.abs(d) * Math.PI / 180, big = Math.max(R.w, R.h) / Math.max(1, Math.min(R.w, R.h)), k = Math.cos(a) + big * Math.sin(a); el.style.transform = 'rotate(' + d.toFixed(3) + 'deg) scale(' + k.toFixed(4) + ')'; } else el.style.transform = '';
  }

  // ---------- 畫的小工具 ----------
  function spr(key, size, paint) { const m = S.spr; let c = m.get(key); if (c) return c; c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size); m.set(key, c); return c; }
  const glowSpr = (rgb) => spr('g' + rgb, 128, (x, s) => { const gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.2, 'rgba(' + rgb + ',0.55)'); gr.addColorStop(0.55, 'rgba(' + rgb + ',0.14)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = gr; x.fillRect(0, 0, s, s); });
  const paperSpr = () => spr('paper', 256, (x, s) => { const gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(243,235,217,0.95)'); gr.addColorStop(0.55, 'rgba(243,235,217,0.75)'); gr.addColorStop(1, 'rgba(243,235,217,0)'); x.fillStyle = gr; x.fillRect(0, 0, s, s); });
  function lit(c, q, r, rgb, a) { if (a <= 0.003) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); c.drawImage(glowSpr(rgb), q[0] - r, q[1] - r, r * 2, r * 2); c.restore(); }
  function hush(c, q, rx, ry, a) { if (a <= 0.003) return; c.save(); c.globalAlpha = Math.min(1, a); c.drawImage(paperSpr(), q[0] - rx, q[1] - ry, rx * 2, ry * 2); c.restore(); }

  // ---------- 地上那一層（render.js 在地上的字畫完、生靈與人畫之前叫這裡） ----------
  function under(c, ox, oy, T) {
    if (!S) return;
    const t = S.t, R = S.R, P = S.pos, W = (q) => [ox + q[0] * T, oy + q[1] * T], wash = (q, r, a, rot, sy, i, rgb) => R.wash(q[0], q[1], r, a, rot, sy, i, rgb);
    const glyphAt = (ch, color, q, size, rot, alpha, kx, ky, clip) => R.glyphAt(ch, color, q[0], q[1], size, rot, alpha, kx, ky, clip);
    const fade = seg(t, 0.1, 1.0) * (1 - seg(t, K.out - 0.2, LEN));
    hush(c, W(mix(P.pc, P.FP, 0.5)), T * 6.4, T * 4.2, 0.88 * fade);   // 焦點那一塊壓淡：你身邊
    hush(c, W([P.G0[0] + 0.3, P.G0[1] - 0.1]), T * 7.0, T * 4.4, 0.88 * fade);   // 盆地正中
    // 淖：紙平的時候一片片乾成土；碑上那一團最厚，乾裂了露出碑
    for (let i = 0; i < P.mud.length; i++) {
      const [mx, my] = P.mud[i], q = W([mx + 0.5, my + 0.5]), onStele = i >= P.mud.length - 4, d0 = K.level + 0.25 + (onStele ? 0.6 : rnd(i, 4, 17) * 1.4), dry = seg(t, d0, d0 + (onStele ? 1.6 : 0.9));
      if (dry >= 1) continue;
      wash(q, T * 0.72, (onStele ? 0.5 : 0.32) * (1 - dry), 0, 0.7, i % 6, '94,74,48');
      glyphAt(dry < 0.5 ? '淖' : '泥', MUD, q, T * 0.8, 0, (onStele ? 0.7 : 0.5) * (1 - dry));
    }
    { const st = S.g.player.gongStele, sp = W(P.stele), a = seg(t, K.steleA, K.steleB), d = root.G.DB['碑'], ink = (d && d.ink) || '#3b3a40';   // 碑：從乾裂的泥裡露出來（露全了跟遊戲裡那一格一樣大、一樣斜）
      if (a > 0) {
        const h = st ? U.hash2(st.x, st.y, 99) : 0, rot = ((h & 255) / 255 - 0.5) * 0.16, sc = (0.84 + ((h >>> 8) & 255) / 255 * 0.16) * ((d && d.vis && d.vis[0]) || 1), jx = ((h >>> 16) & 255) / 255 * 4 - 2, jy = ((h >>> 24) & 255) / 255 * 4 - 2;
        R.drawGlyph('碑', ink, sp[0] + jx, sp[1] + jy, T * sc, rot, eOut(a));
        for (let i = 0; i < 6; i++) { const k = seg(t, K.steleA + 0.2 + i * 0.12, K.steleB + i * 0.1); if (k <= 0 || k >= 1) continue; const a0 = rnd(i, 1, 23) * 6.283; c.save(); c.strokeStyle = 'rgba(70,52,32,' + (0.7 * (1 - k)).toFixed(3) + ')'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(sp[0] + Math.cos(a0) * T * 0.2, sp[1] + Math.sin(a0) * T * 0.2); c.lineTo(sp[0] + Math.cos(a0) * T * (0.2 + 0.5 * k), sp[1] + Math.sin(a0) * T * (0.2 + 0.35 * k)); c.stroke(); c.restore(); wash([sp[0] + Math.cos(a0) * T * 0.5 * k, sp[1] + T * 0.3 * k * k + Math.sin(a0) * T * 0.3 * k], T * 0.18, 0.5 * (1 - k), 0, 0.8, i % 6, '94,74,48'); }
      }
      const la = a > 0.6 ? seg(t, K.steleB - 0.3, K.steleB + 0.4) * (1 - seg(t, K.pull + 0.5, K.pull + 1.2)) : 0;
      if (la > 0) { c.save(); c.globalAlpha = la; c.fillStyle = '#3a2e24'; c.font = Math.round(T * 0.34) + 'px ' + S.font; c.textAlign = 'center'; c.fillText(Lc(tr('天柱下', 'Beneath the Pillar', '天柱の下')), sp[0], sp[1] - T * 0.68); c.restore(); }
    }
    const sp = W(P.stump); R.drawStump(sp[0], sp[1], T);   // 天柱的斷樁（盆地正中，一直在；動畫演著時由這裡畫，才不被壓淡的紙蓋住）
    // 洞口、被拽時紙皺起來、舊縫被扯開、縫裡垂著的那一截
    const hole = W(P.hole), pullK = seg(t, K.pull, K.tear), now = S.now, RN = S.g.crackN ? S.g.crackN() : 3, RG = R.tearOf(RN);   // v0.9.176 這一道縫幾格（七格；擺不下才三格）
    if (t < K.slip + 0.7) { c.save(); const gr = c.createRadialGradient(hole[0], hole[1], 0, hole[0], hole[1], T * 0.14); gr.addColorStop(0, 'rgba(8,6,5,0.9)'); gr.addColorStop(1, 'rgba(8,6,5,0)'); c.fillStyle = gr; c.beginPath(); c.arc(hole[0], hole[1], T * 0.14, 0, 7); c.fill(); c.restore(); }
    if (pullK > 0 && t < K.slip + 0.6) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rnd(i, 1, 33) * 0.4, L = T * (0.25 + 0.75 * pullK) * (0.6 + 0.6 * rnd(i, 2, 33)); c.save(); c.strokeStyle = 'rgba(70,58,44,' + (0.42 * pullK * (1 - seg(t, K.tear, K.slip))).toFixed(3) + ')'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(hole[0] + Math.cos(a) * T * 0.16, hole[1] + Math.sin(a) * T * 0.1); c.quadraticCurveTo(hole[0] + Math.cos(a + 0.2) * L * 0.6, hole[1] + Math.sin(a + 0.2) * L * 0.4, hole[0] + Math.cos(a) * L, hole[1] + Math.sin(a) * L * 0.66); c.stroke(); c.restore(); }
    if (t >= K.tear) {
      const op = eOut(seg(t, K.tear, K.slip + 0.7));
      const n = RN, RV = RG.reveal;   // v0.9.176 七格：撕開的橢圓從洞口往東南的縫中段長過去
      if (op < 1) { c.save(); c.beginPath(); c.ellipse(hole[0] + RV.cx * T * op, hole[1] + RV.cy * T * op, T * (0.15 + RV.rx * op), T * (0.1 + RV.ry * op), RV.a, 0, 7); c.clip(); R.drawTear(hole[0], hole[1], T, 'front', now, n); c.restore(); }
      else R.drawTear(hole[0], hole[1], T, 'front', now, n);
      for (let i = 0; i < 16; i++) { const q = seg(t, K.tear + rnd(i, 1, 101) * 1.2, K.tear + 1.1 + rnd(i, 1, 101) * 1.4); if (q <= 0 || q >= 1) continue; const xa = hole[0] + RV.cx * T * op + (rnd(i, 2, 101) - 0.5) * T * RV.rx * 1.5 * op, ya = hole[1] + RV.cy * T * op + (rnd(i, 6, 101) - 0.5) * T * 0.4, x = xa + (rnd(i, 3, 101) - 0.5) * T * 1.2 * q, y = ya - T * 1.6 * q + T * 1.3 * q * q; c.save(); c.translate(x, y); c.rotate(q * 6 * (rnd(i, 4, 101) - 0.5)); c.globalAlpha = 0.95 * (1 - q); c.fillStyle = '#f5edda'; c.strokeStyle = 'rgba(80,66,50,0.55)'; c.lineWidth = 0.8; const s = T * (0.07 + 0.1 * rnd(i, 5, 101)); c.beginPath(); c.moveTo(-s, -s * 0.6); c.lineTo(s, -s * 0.8); c.lineTo(s * 0.7, s * 0.7); c.lineTo(-s * 0.9, s * 0.5); c.closePath(); c.fill(); c.stroke(); c.restore(); }   // 撕起來的紙屑
    }
    if (t >= K.slip) R.drawCrackCord(hole[0], hole[1], T, now, seg(t, K.slip, K.gone));
    if (t >= K.gone - 0.6) R.drawGlyph('罅', root.G.INK.black, hole[0] + T * RG.glyph[0], hole[1] + T * RG.glyph[1], T * 0.7, 0.05, 0.9 * seg(t, K.gone - 0.6, K.gone + 0.2));   // 跟遊戲裡地縫旁那個「罅」同一處
    const named = t >= K.name && t < K.level + 0.6 ? Math.sin(Math.PI * seg(t, K.name, K.level + 0.6)) : 0;
    if (S.L && S.L.p.length > 1) R.drawRope(S.L.p.map(W), T * 0.17, 1, false, true, 0.55 * named + 0.5 * seg(t, K.pull + 0.4, K.slip));

    // 共工與他扛著的斷柱（倒在你身邊）
    const fallen = t >= K.hit, rot = gongRot(t), seepA = 1 - seg(t, K.seep, K.seepE), pcs = W(onPillar(t, 0, 0)), pop = S.land ? 1 : seg(t, 0, 0.35);
    if (!fallen) {
      const fu = seg(t, K.fall, K.hit);
      for (let k = 3; k >= 0; k--) { if (k && fu <= 0.05) continue; const r2 = k ? P.theta * eIn(Math.max(0, fu - k * 0.06)) : rot, cs = Math.cos(r2), sn = Math.sin(r2), q = [P.feet[0] + 1.05 * sn, P.feet[1] - 1.05 * cs]; glyphAt('工', GONG, W(q), T * 1.25, r2, (k ? 0.15 : 1) * pop, 1.1, 2.3); }
      glyphAt('彡', HAIR, W(onPillar(t, 0, -1.75)), T * 0.8, rot, 0.95 * (1 - fu * 0.8) * pop);
      for (let i = 0; i < 3; i++) { const k = seg(t, K.fall + 0.2 + i * 0.1, K.hit + 0.5); if (k > 0) glyphAt('丿', HAIR, W([P.feet[0] + 0.4 + i * 0.4 * k, P.feet[1] - 2.8 + 2.2 * k * k]), T * 0.5, k * 3 + i, 0.9 * (1 - k)); }   // 朱髮一縷縷掉下來
    } else if (seepA > 0) {
      const k = seg(t, K.hit, K.hit + 0.9);
      if (k < 1) { lit(c, pcs, T * (0.8 + 2.2 * eOut(k)), '255,244,220', 0.5 * (1 - k)); c.save(); c.strokeStyle = 'rgba(31,26,22,' + (0.5 * (1 - k)).toFixed(3) + ')'; c.lineWidth = 3.5 * (1 - k) + 1; c.beginPath(); c.ellipse(pcs[0], pcs[1] + T * 0.2, T * (0.8 + 3.4 * eOut(k)), T * (0.3 + 1.3 * eOut(k)), 0, 0, 7); c.stroke(); c.restore(); }   // 落地：一圈墨震開
      for (let i = 0; i < 9; i++) { const q = eOut(seg(t, K.hit, K.hit + 1.2 + rnd(i, 1, 55))), a = rnd(i, 2, 55) * 6.283, r = T * (0.5 + 1.8 * rnd(i, 3, 55)) * q; hush(c, [pcs[0] + Math.cos(a) * r, pcs[1] + Math.sin(a) * r * 0.55], T * (0.25 + 0.5 * q), T * (0.2 + 0.4 * q), 0.55 * (1 - seg(t, K.hit + 0.6, K.hit + 2.2))); }   // 揚起的紙塵
      const inkA = 1 - seg(t, K.show + 1.6, K.fly1 + 0.6);
      for (let i = 0; i < 5; i++) wash([pcs[0] + (rnd(i, 1, 51) - 0.5) * T * 2.2, pcs[1] + (rnd(i, 2, 51) - 0.4) * T * 0.9], T * (0.6 + 0.9 * eOut(seg(t, K.hit, K.hit + 0.8))) * (0.7 + 0.5 * rnd(i, 3, 51)), 0.7 * inkA, rnd(i, 4, 51) * 6, 0.5, i);
      c.fillStyle = 'rgba(31,26,22,' + (0.8 * inkA).toFixed(3) + ')'; for (let i = 0; i < 24; i++) { const q = eOut(seg(t, K.hit, K.hit + 0.45 + rnd(i, 1, 53) * 0.4)), a = rnd(i, 2, 53) * 6.283, r = T * (0.6 + 2.2 * rnd(i, 3, 53)) * q; c.beginPath(); c.arc(pcs[0] + Math.cos(a) * r, pcs[1] + Math.sin(a) * r * 0.55 + T * 0.15, 1.1 + 3 * rnd(i, 4, 53), 0, 7); c.fill(); }   // 濺開的墨點
      [[-0.55, -0.4, 0.45], [0.5, -0.3, 0.38], [0.25, 0.42, 0.4], [-0.3, 0.35, 0.33]].forEach(([vx, vy, sz], i) => { const q = eOut(seg(t, K.hit, K.hit + 0.7)); glyphAt('工', GONG, [pcs[0] + vx * T * 2.2 * q, pcs[1] + vy * T * 1.2 * q], T * sz, (rnd(i, 5, 52) - 0.5) * 3 * q, 0.9 * inkA, 1.1, 1.5, (cc, s2) => { cc.rect(-s2 * 0.35, -s2 * 0.5, s2 * 0.7, s2 * 0.45); }); });   // 迸開的碎塊
      const gone = seg(t, K.hit + 0.6, K.show + 1.4);
      glyphAt('工', GONG, pcs, T * 1.25, rot, (1 - gone) * seepA, 1.1, 2.3); glyphAt('工', '#2a2320', pcs, T * 1.25, rot, gone * seepA, 1.1, 2.3);   // 共工的紫黑褪成墨：他散了，剩下的是柱子
      if (gone > 0 && gone < 1) for (let i = 0; i < 10; i++) { const q = (gone * 1.4 + rnd(i, 1, 57)) % 1, b = W(onPillar(t, (rnd(i, 2, 57) - 0.5) * 0.4, (rnd(i, 3, 57) - 0.5) * 1.6)); lit(c, [b[0], b[1] - q * T * 1.2], T * 0.16, '150,110,170', 0.6 * Math.sin(q * Math.PI) * (1 - gone)); }
      if (seepA < 1) wash(pcs, T * (0.9 + 0.9 * (1 - seepA)), 0.55 * Math.sin(Math.PI * (1 - seepA)), rot, 0.45, 1);   // 解下繩以後，斷柱化成墨滲進紙裡
      const cr = [onPillar(t, -0.06, -0.55), onPillar(t, 0.05, -0.38), onPillar(t, -0.03, -0.2)].map(W); c.save(); c.globalAlpha = seepA; c.strokeStyle = 'rgba(240,230,210,0.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(cr[0][0], cr[0][1]); cr.slice(1).forEach(q => c.lineTo(q[0], q[1])); c.stroke(); c.restore();   // 柱身的裂紋
    }
    const wraps = Math.round(4 * (1 - seg(t, K.unwind, K.coiled - 0.4)));   // 纏在柱身上的幾圈
    for (let i = 0; i < wraps; i++) { const ly = -0.18 + i * 0.14, a = W(onPillar(t, -0.27, ly - 0.05)), b = W(onPillar(t, 0.27, ly + 0.05)), m = mix(a, b, 0.5); m[1] -= T * 0.04; R.drawRope([a, m, b], T * 0.12, pop, false, false, 0.5 * named); }
    if (S.U.p.length > 1) R.drawRope(S.U.p.map(W), T * 0.17, pop, false, t < K.unwind - 0.2, 0.55 * named + 0.55 * seg(t, K.coiled - 0.6, K.coiled) * (1 - seg(t, K.out, LEN)));
    if (S.coil > 0.01) {   // 收在手上的一圈
      const hand = W(handAt()), n = Math.min(3.2, S.coil / 0.55), r0 = T * 0.2;
      for (let k = 0; k < Math.ceil(n); k++) { const frac = Math.min(1, n - k), pts = []; for (let i = 0; i <= 18 * frac; i++) { const a = -Math.PI * 0.5 + i / 18 * Math.PI * 2, rr = r0 * (1 + k * 0.08); pts.push([hand[0] + T * 0.1 + Math.cos(a) * rr * 1.2 + k * 1.5, hand[1] + T * 0.12 + Math.sin(a) * rr * 0.8]); } if (pts.length > 1) R.drawRope(pts, T * 0.13, 1, false, false, 0.4 * seg(t, K.coiled - 0.5, K.coiled)); }
      if (t > K.coiled - 0.3) { const fd = 1 - seg(t, K.out, LEN); lit(c, [hand[0] + T * 0.1, hand[1] + T * 0.1], T * 1.2, '242,206,128', 0.45 * seg(t, K.coiled - 0.3, K.coiled + 0.4) * fd); if (t > K.coiled) for (let i = 0; i < 8; i++) { const q = ((t - K.coiled) * 0.5 + rnd(i, 1, 91)) % 1; lit(c, [hand[0] + (rnd(i, 2, 91) - 0.4) * T * 1.2, hand[1] - q * T * 1.5], T * 0.15, '255,236,180', 0.8 * Math.sin(q * Math.PI) * fd); } }
    }
  }

  // ---------- 最上面一層：飛的淡紙、燐亮起來、四角暗邊 ----------
  function over(c, t) {
    const R = S.R, v = R.view, w = R.w, h = R.h, W = (q) => [v.ox + q[0] * v.T, v.oy + q[1] * v.T];
    const pk = seg(t, K.steleB + 0.3, K.steleB + 1.3); if (pk > 0 && pk < 1) for (const q of S.phos) lit(c, W([q[0] + 0.5, q[1] + 0.5]), v.T * 1.1, '232,201,122', 0.55 * Math.sin(Math.PI * pk));
    if (S.far) for (const [a, b] of [[K.fly1, K.fly1e], [K.fly2, K.fly2e]]) if (t > a && t < b) { c.save(); c.fillStyle = 'rgba(243,235,217,' + (0.45 * Math.sin(Math.PI * seg(t, a, b))).toFixed(3) + ')'; c.fillRect(0, 0, w, h); c.restore(); }   // 飛的時候蓋一層淡紙色（拉高以後滿畫面的小字太雜）
    const lb = eOut(seg(t, 0, 0.7)) * (1 - eIO(seg(t, K.out + 0.1, LEN)));
    c.save(); const vg = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.75); vg.addColorStop(0, 'rgba(30,24,18,0)'); vg.addColorStop(1, 'rgba(30,24,18,' + (0.4 * lb).toFixed(3) + ')'); c.fillStyle = vg; c.fillRect(0, 0, w, h); c.restore();
  }

  // ---------- 墨邊、旁白、跳過 ----------
  function chrome(t) {
    const lb = eOut(seg(t, 0, 0.7)) * (1 - eIO(seg(t, K.out + 0.1, LEN)));
    S.barT.style.height = (9 * lb).toFixed(2) + '%'; S.barB.style.height = (17 * lb).toFixed(2) + '%'; S.skipEl.style.opacity = (lb * (S.armed ? 1 : 0.6)).toFixed(3);
    const cur = S.lines.find(x => t >= x[0] && t < x[1]), el = S.cap;
    if (!cur) { el.style.opacity = 0; return; }
    if (el.dataset.k !== String(cur[0])) {
      el.dataset.k = String(cur[0]);
      const plain = (s) => String(s).replace(/<[^>]*>/g, ''), esc = (ch) => ch.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[m]);
      el.innerHTML = '<div class="ln">' + [...plain(cur[2])].map(ch => '<span>' + esc(ch) + '</span>').join('') + '</div>' + (cur[3] ? '<div class="src">' + esc(plain(cur[3])) + '</div>' : '');
      S.spans = [...el.querySelectorAll('.ln span')]; S.src = el.querySelector('.src');
    }
    const n = S.spans.length, per = Math.min(0.05, 1.3 / Math.max(1, n));
    S.spans.forEach((sp, i) => { sp.style.opacity = seg(t, cur[0] + 0.1 + i * per, cur[0] + 0.1 + i * per + 0.28).toFixed(3); });
    if (S.src) S.src.style.opacity = seg(t, cur[0] + 0.3 + n * per, cur[0] + 0.8 + n * per).toFixed(3);
    el.style.opacity = (1 - seg(t, cur[1] - 0.35, cur[1])).toFixed(3);
  }
  function skipLabel() {
    const html = S.armed ? tr('再按一次 <kbd>Esc</kbd> 跳過', 'Press <kbd>Esc</kbd> again to skip', 'もう一度 <kbd>Esc</kbd> でスキップ') : tr('<kbd>Esc</kbd> 跳過', '<kbd>Esc</kbd> skip', '<kbd>Esc</kbd> スキップ');
    S.skipEl.innerHTML = root.PAD && root.PAD.glyphs ? root.PAD.glyphs(html) : html; S.skipEl.classList.toggle('armed', !!S.armed);
  }
  function el(id, cls, tag) { const e = document.createElement(tag || 'div'); e.id = id; if (cls) e.className = cls; document.body.appendChild(e); return e; }

  // ---------- 一幀 ----------
  function frame(dt) {
    if (!S) return;
    if (dt > 0) S.t = Math.min(LEN, S.t + Math.min(dt, 0.05)); else if (S.drawn) return;   // 暫停、開著介面：畫面停在那一格
    const t = S.t, g = S.g, R = S.R;
    if (S.armed && performance.now() - S.armed > ARM_MS) { S.armed = 0; skipLabel(); }
    sim(t); walk(t); cue(t);
    const cm = cam(t); R.tile = Math.max(MIN_TILE, Math.round(S.T0 * cm.z)); R.camX = cm.x; R.camY = cm.y;
    setTilt(tilt(t));
    S.now = (g.animT || 0) + t;
    R.draw(g, 0, S.now);   // 地上那一層由 R.cineUnder（under()）畫
    const c = R.ctx; c.save(); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0); over(c, t); c.restore();
    chrome(t); S.drawn = true;
    if (t >= LEN) finish(false);
  }
  function finish(skipped) {
    if (!S) return; const { g, R } = S, p = g.player, P = S.pos;
    if (P.path) { const i = skipped ? Math.min(P.path.length, S.walked || 0) : P.path.length, at = i ? P.path[i - 1] : S.from; p.x = at[0]; p.y = at[1]; }   // 走到哪一格就停在哪一格（跳過的，停在跳過時走到的那一格）
    p.rx = p.x; p.ry = p.y; p.fromX = p.x; p.fromY = p.y; p.moveT = 0; if (g.ents) { g.ents.px = p.x; g.ents.py = p.y; } face();
    R.cine = false; R.hide = null; R.crackHide = false; R.cineUnder = null; R.tile = S.T0; R.camInit = false; R.shake = 0;   // v0.9.170 審查報告：斃共工那一下的震（R.shake = 1）演著時不衰減，留到演完才抖一息；演完歸零
    g.tiltDeg = 0; g.tiltK = 1; const wd = document.getElementById('world'); if (wd) wd.style.transform = '';
    [S.cap, S.barT, S.barB, S.skipEl].forEach(e => e && e.remove()); document.body.classList.remove('wei-cine');
    const done = S.onDone; S = null; if (done) done(!!skipped);
  }
  function skipKey() { if (!S) return; if (S.armed && performance.now() - S.armed <= ARM_MS) { finish(true); return; } S.armed = performance.now(); skipLabel(); }   // Esc 按第一下：右下角亮起「再按一次」；兩息多內再按才跳過

  function play(g, rec, onDone) {
    const R = g.renderer; if (!R || !rec || S) return null;
    const pos = stage(g, rec), p = g.player, key = (x, y) => U.key(x, y);
    S = { g, R, pos, onDone, T0: R.tile, t: 0, simT: 0, coil: 0, done: {}, spr: new Map(), walked: 0, from: [p.x, p.y], tilt0: g.tiltDeg || 0, land: rec.mode === 'land',
      lines: weiLines(!!g.ch2), font: getComputedStyle(document.body).fontFamily || 'serif', phos: Array.isArray(p.phos) ? p.phos.filter(q => Array.isArray(q) && q.length === 2) : [] };
    S.keys = camKeys(); S.far = pos.dist > FAR; S.phosKeys = S.phos.map(q => key(q[0], q[1]));
    try {   // 旁白與畫布上要用的字一次預載：字型每載完一批，render.js 會清掉整個字形快取重畫（loadingdone），一句一句載會一句卡一下；一起載只在開頭墨邊拉上來時卡那一下
      const txt = S.lines.map(l => (l[2] || '') + (l[3] || '')).join('') + '工彡丿丨淖泥碑罅' + tr('天柱下', 'Beneath the Pillar', '天柱の下') + tr('再按一次跳過', 'Press again to skip', 'もう一度スキップ');
      if (document.fonts && document.fonts.load) document.fonts.load('20px ' + S.font, Lc(txt)).catch(() => {});
    } catch (e) { /* 載不到照樣演 */ }
    const top0 = [pos.feet[0], pos.feet[1] - 1.05 + 0.12];   // 柱上那截：從（還站著的）柱子正中拖到你那頭
    S.U = mkRope(meander(top0, pos.ropeEnd, 18, 0.26, 1.3));
    S.L = mkRope(meander(pos.hole, [pos.hole[0] + 0.55, pos.hole[1] + 1.15], 14, 0.2, 2.1));   // 紙裡那截：從柱腳旁的洞口伸出來，往東南拖在紙上
    R.hide = new Set(S.phosKeys); if (p.gongStele) R.hide.add(key(p.gongStele.x, p.gongStele.y)); if (p.stump) R.hide.add(key(p.stump.x, p.stump.y));   // 碑、燐、斷樁先不照遊戲的畫法畫（碑、燐演到才露出來；斷樁由 under() 畫在壓淡的紙上面）
    R.crackHide = true; R.cine = true; R.shake = 0; R.cineUnder = (c, ox, oy, T) => under(c, ox, oy, T);
    S.cap = el('wei-cap'); S.cap.style.fontFamily = S.font; S.barT = el('wei-bar-t', 'wei-bar'); S.barB = el('wei-bar-b', 'wei-bar');
    S.skipEl = el('wei-skip', '', 'button'); S.skipEl.type = 'button'; S.skipEl.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); finish(true); }); skipLabel();
    document.body.classList.add('wei-cine'); face();
    return { frame, skipKey, skip: () => finish(true), get t() { return S ? S.t : LEN; } };
  }
  root.WEI = { play, LEN, K, off: false, get on() { return !!S; }, get t() { return S ? S.t : null; }, get pos() { return S ? S.pos : null; }, skip: () => finish(true) };
})(window);

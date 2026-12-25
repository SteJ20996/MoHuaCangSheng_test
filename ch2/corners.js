// 第二章（v0.10.22）：四角的小事件（docs/DAILY.md〈一百七十三〉；使用者選：東北甲「狐報德」、西南甲「反字」、東南甲「退潮」、西北不加、加丙「斗柄指維」；v0.10.86 丙拿掉了，使用者選「斗柄只當進度」，〈二百四十八〉）。
// 每一角一件、做過就不再有，各給交情 +1（「透」的門檻照舊二十，這是給剪過繩的人補回來的餘地）。網頁版只放第一段（ch2Mode first），這些都不出來。
// 根據：zh.wikisource〈淮南子/天文訓〉（oldid 7909148）。原文只給四維的名字（「東北為報德之維也……」），那一頁沒有注；
// 「報德」讀成救狐、狐來報，是照字面借題發揮。「指報德之維……立春」這一串是斗柄一年走一圈、十五日一節，所以丙只當氣氛，不當觸發。
(function (root) {
  'use strict';
  const U = root.U, G = root.G, DB = G.DB, tr = root.tr;
  const T_ = (zh, en, ja) => tr(zh, en, ja);

  // ---------- 數 ----------
  const KNOT_R = 6;   // 結那一洞的半徑（照 back.js 的 KNOT_R）
  const NE = { near: 30, pin: [3, 6], lift: 10, back: 30, region: 320, ahead: 2, lightK: 1.35, lightMin: 2.5, keep: 4, flee: 12 };   // 東北：繫上以後三十格內落石壓住一隻；徒手挪要力十；放了三十息後牠回來照路
  const SW = { near: 60, tip: 8 };   // 西南：結六十格內，把反字刻在結那一洞的壁上；八格內說一聲
  const SE = { near: 80, r: 3.5, tip: 30, coilK: 0.5, reach: 1, loot: [['鮫珠', 1], ['麻', 6]] };   // 東南：結那一洞三格半內的黑水跟著地上的潮；退潮時玄蛇只纏得到一格、纏一半久
  const NAME = { NE: ['東北', '報德', 'northeast', 'Repaid Virtue', '北東', '報徳'], SE: ['東南', '常羊', 'southeast', 'Wandering Sheep', '南東', '常羊'], SW: ['西南', '背陽', 'southwest', 'Turned-from-Sun', '南西', '背陽'], NW: ['西北', '蹏通', 'northwest', 'Passing Hooves', '北西', '蹏通'] };

  // ---------- 字 ----------
  const tile = (k, o) => { if (!DB[k]) DB[k] = Object.assign({ ch: k, vis: [0.95, 1], light: 0, flam: 0, ink: '#1c1a17', back: true }, o); };
  tile('銘', { s: 14, name: '反字', kind: 'object', walk: 0, opaque: true, ink: '#3b352d', en: 'reversed inscription', ja: '裏返しの字',
    flavor: '壁上的字：墨是從地上那一面透下來的，反著，讀不出來。拓片印在上頭，也許就正過來了。',
    enFlavor: 'Words on the wall: the ink soaked through from the side above and reads backwards, so you can’t make it out. A rubbing pressed on it might turn it the right way round.',
    jaFlavor: '壁の字：墨が表の側から染みてきて裏返しになっており、読めない。拓片を押し当てれば、正しい向きになるかもしれない。' });
  tile('漂', { s: 14, name: '漂來的東西', kind: 'object', walk: 0, ink: '#cbb98f', en: 'flotsam', ja: '漂着物',
    flavor: '退潮後擱在泥上的一包東西。〈天文訓〉「地不滿東南，故水潦塵埃歸焉」：地上流失的，都往這裡漂。面向它按 E 拾起。',
    enFlavor: 'A bundle stranded on the mud by the ebb. “The earth is not full in the southeast, so the floods and dust return there” (Tianwen): whatever is lost above drifts down here. Face it and press E to pick it up.',
    jaFlavor: '引き潮のあと泥の上に取り残された包み。〈天文訓〉「地は東南に満たず、故に水潦塵埃焉に帰す」：表で失われたものは、みなここへ漂ってくる。向かって E で拾う。' });
  Object.assign(G.BACK_INK || (G.BACK_INK = {}), { '銘': '#6f665a', '漂': '#e2d3ad' });
  if (root.EN && root.EN.add) { root.EN.add({ '銘': 'reversed inscription', '反字': 'reversed inscription', '漂': 'flotsam', '漂來的東西': 'flotsam' }); if (root.EN.addJa) root.EN.addJa({ '銘': '裏返しの字', '反字': '裏返しの字', '漂': '漂着物', '漂來的東西': '漂着物' }); }

  // ---------- 小工具 ----------
  const ev = (C) => { const s = C.st(); return s.ev || (s.ev = {}); };
  const knot = (C, id) => ((C.back && C.back.knots) || []).find(k => k.id === id);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const floor = (C, x, y) => { const d = DB[C.back.get(x, y)]; return !!d && d.walk > 0; };
  const nearEnt = (C, f) => C.backEnts.list.find(f);
  function freeCell(C, g, cx, cy, r0, r1, type) {   // 結旁 r0–r1 格內、站得住、看得見結的一格（找不到就放寬）
    const E = C.backEnts, p = g.player, out = [];
    for (let y = cy - r1; y <= cy + r1; y++) for (let x = cx - r1; x <= cx + r1; x++) {
      const d = Math.hypot(x - cx, y - cy); if (d < r0 || d > r1) continue;
      if (!E.canStand(type, x, y, true) || E.at(x, y) || (p.x === x && p.y === y) || C.back.rootAt(x, y)) continue;
      out.push([x, y, d]);
    }
    out.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);   // 照遠近、位置排：同一個種子放在同一格
    return out.length ? [out[0][0], out[0][1]] : null;
  }
  function trust(C, n) { if (C.addTrust) C.addTrust(n); }

  // ---------- 每一幀（back.js 的 tick 在紙背時呼叫） ----------
  function tick(C, g, dt) {
    if (C.mode === 'first' || !C.back || !C.backEnts) return;
    const p = g.player; if (p.dead) return;
    neTick(C, g); swTick(C, g); seTick(C, g); douTick(C, g);
  }

  // ===== 東北報德：狐報德 =====
  // 繫上東北的結，洞頂落石壓住一隻玄狐。挪開（拿鎬省力，不然力十）就放了牠；三十息後牠回來，走在你前頭學燈、替你照路；東北的玄狐從此不掃你的燈。斃了也行，就沒有這一段。
  function neTick(C, g) {
    const k = knot(C, 'NE'), s = C.st(), e0 = ev(C), p = g.player; if (!k) return;
    if ((s.knots || {}).NE && !e0.ne) {
      if (!e0.nePin) {
        if (dist(p, k) > NE.near) return;
        const at = freeCell(C, g, k.x, k.y, NE.pin[0], NE.pin[1], '玄狐'); if (!at) return;
        e0.nePin = at; C.backEnts.add('玄狐', at[0], at[1], { moveT: 99, pinned: true, fx: 0, fy: 1 });
        if (g.renderer) g.renderer.shake = 0.3;
        g.toast(T_('石下的玄狐', 'A fox under the stone', '石の下の玄狐'), T_('結一繫上，洞頂落下一塊石，壓住了一隻玄狐。牠的蓬尾還在動，學燈的那點光一明一滅。面向牠按 E 把石頭挪開（拿著鎬省力，不然要力 ' + NE.lift + '）。要救要斃，看你。', 'As the knot pulls tight, a stone drops from the cave roof and pins a black fox. Its bushy tail still twitches; the lamp-light it mimics flickers on and off. Face it and press E to shift the stone (easy with a pick, otherwise it takes ' + NE.lift + ' stamina). Save it or slay it: your call.', '結び目が締まると、洞の天井から石が落ちて玄狐を押さえつけた。ふさふさの尾はまだ動いていて、灯のまねの光がちらちらする。向かって E で石をどける（つるはしがあれば楽、なければ力 ' + NE.lift + '）。助けるも仕留めるも、お前次第だ。'), 0, { k: 'meet' });
        return;
      }
      const [x, y] = e0.nePin; if (Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) > 40) return;   // 讀檔回來（生靈的旗子不進存檔）：照記著的那一格再壓住。v0.10.28（整體糾察）照生靈收掉的量法（切比雪夫四十八格）留餘地：原本直線六十格，四十八到六十格之間每一幀收掉又加回來
      let e = nearEnt(C, o => o.type === '玄狐' && o.x === x && o.y === y);
      if (!e && !C.backEnts.at(x, y)) e = C.backEnts.add('玄狐', x, y, { moveT: 99, fx: 0, fy: 1 });
      if (e && !e.pinned) { e.pinned = true; e.moveT = 99; e.lure = false; }
      return;
    }
    if (e0.ne !== 'freed') return;
    const inside = dist(p, k) <= NE.region, fr = nearEnt(C, o => o.friend);
    if (!inside) { if (fr) C.backEnts.remove(fr); return; }
    if (fr || g.world.time - (e0.neT || 0) < NE.back) return;
    const at = freeCell(C, g, p.x, p.y, 2, 5, '玄狐'); if (!at) return;
    C.backEnts.add('玄狐', at[0], at[1], { moveT: 0.3, friend: true, fx: p.fx || 0, fy: p.fy || 1 });
    if (!e0.neBack) {
      e0.neBack = g.day();
      g.toast(T_('狐燈', 'The fox-lamp', '狐の灯'), T_('黑裡亮起一盞燈，一明一滅——是那隻玄狐。牠走在你前頭兩步，學著燈的樣子；這回不是引你，是替你照路。東北這一帶的玄狐，從此不再掃你的燈。', 'A lamp kindles in the dark, flickering — it is that black fox. It walks two steps ahead of you, doing its lamp; this time not to lure you, but to light your way. From now on the black foxes of the northeast leave your light alone.', '闇に灯がともり、ちらちらと揺れる——あの玄狐だ。お前の二歩先を歩き、灯のまねをする。今度は誘うためではなく、道を照らすために。北東の玄狐は、もうお前の灯を掃かない。'), 0, { k: 'meet' });
    }
  }
  function freeFox(C, g, e) {
    const p = g.player, held = g.activeTool ? g.activeTool() : null, pick = !!held && (G.ITEMS[held.n] || {}).tool === '鎬';   // 具欄裡拿在手上的那把
    if (!pick && p.sta < NE.lift) { g.message(T_('石頭太沉，力不夠（要 ' + NE.lift + '）。拿著鎬就省力。', 'The stone is too heavy; you haven’t the stamina (it takes ' + NE.lift + '). With a pick it’s easy.', '石が重すぎて、力が足りない（' + NE.lift + ' いる）。つるはしがあれば楽だ。')); return; }
    if (!pick) p.sta = U.r4(p.sta - NE.lift);
    const e0 = ev(C); e.pinned = false; e.freed = true; e.fleeN = NE.flee; e.moveT = 0.3; e.lure = false;
    e0.ne = 'freed'; e0.neDay = g.day(); e0.neT = U.r4(g.world.time); trust(C, 1);
    g.fx.push({ type: 'float', x: e.x, y: e.y - 0.6, text: T_('挪開', 'shifted', 'どけた'), color: '#f0d696', t: 0, dur: 1.2 });
    g.toast(T_('石下的玄狐', 'A fox under the stone', '石の下の玄狐'), T_('你把石頭挪開。玄狐抖了抖蓬尾，回頭看了你一眼，鑽進黑裡去了。', 'You shift the stone. The black fox shakes out its bushy tail, looks back at you once, and slips away into the dark.', '石をどけてやった。玄狐はふさふさの尾をひと振りし、一度だけ振り返って、闇へ消えていった。'), 0, { k: 'meet' });
    if (root.SFX && SFX.learn) SFX.learn();
    if (g.save) g.save();
  }
  // back.js 的 foxAct 先問這裡：壓著的不動；放走的跑掉；回來的那隻走在你前頭；放過牠以後東北的玄狐不掃燈、不近身
  function foxAct(C, g, e, p, d) {
    if (C.mode === 'first') return false;
    const E = C.backEnts, e0 = ev(C);
    if (e.pinned) { e.moveT = 99; e.lure = false; return true; }
    if (e.freed) { e.moveT = 0.16; E.stepTo(e, p.x, p.y, true, true); e.fleeN = (e.fleeN || 0) - 1; if (e.fleeN <= 0) E.remove(e); return true; }
    if (e.friend) {
      e.lure = false; const tx = p.x + (p.fx || 0) * NE.ahead, ty = p.y + (p.fy || 0) * NE.ahead;
      if (U.cheb(e.x, e.y, tx, ty) <= 1) { e.moveT = 0.25; e.fx = p.fx || e.fx; e.fy = p.fy || e.fy; return true; }
      if (d > 14) { const at = freeCell(C, g, p.x, p.y, 1, 3, '玄狐'); if (at) { e.x = e.rx = at[0]; e.y = e.ry = at[1]; } e.moveT = 0.2; return true; }   // 落後太遠：跟上來
      e.moveT = 0.17; E.stepTo(e, tx, ty, false, true); return true;
    }
    const k = knot(C, 'NE');
    if (e0.ne === 'freed' && k && dist(e, k) <= NE.region + 40) {   // 報德：不學燈引你、不撲、不掃；太近了就讓開
      e.lure = false; if (d < NE.keep) { e.moveT = 0.4; E.stepTo(e, p.x, p.y, true, true); } else { e.moveT = 1 + Math.random(); if (Math.random() < 0.5) E.wander(e, true, null); }
      return true;
    }
    return false;
  }
  function lightK(C, g) { const fr = C.backEnts && nearEnt(C, o => o.friend); return fr && U.cheb(fr.x, fr.y, g.player.x, g.player.y) <= 3 ? NE.lightK : 1; }
  function lightMin(C, g) { const fr = C.backEnts && nearEnt(C, o => o.friend); return fr && U.cheb(fr.x, fr.y, g.player.x, g.player.y) <= 3 ? NE.lightMin : 0; }   // 燈帽滅了，狐燈也照著
  function spare(C, e) { return e && e.friend ? T_('牠替你照著路。你放下了手。', 'It is lighting your way. You lower your hand.', '道を照らしてくれている。手を下ろした。') : ''; }
  function kill(C, g, e) { if (e && e.type === '玄狐' && e.pinned) { ev(C).ne = 'killed'; ev(C).neDay = g.day(); g.message(T_('石下的玄狐不動了。', 'The black fox under the stone lies still.', '石の下の玄狐は動かなくなった。')); } }

  // ===== 西南背陽：反字 =====
  // 結那一洞的壁上有從地上透下來的反字；拿拓片（引拓踩進黑水得的）面向它一按，正過來讀。字是后土寫的——寫在紙的正面，想讓上頭的人看見。
  function swTick(C, g) {
    const k = knot(C, 'SW'), e0 = ev(C), p = g.player; if (!k) return;
    if (!e0.swAt) {
      if (dist(p, k) > SW.near) return;
      const B = C.back; let best = null;
      for (let y = k.y - KNOT_R - 3; y <= k.y + KNOT_R + 3; y++) for (let x = k.x - KNOT_R - 3; x <= k.x + KNOT_R + 3; x++) {
        if (B.get(x, y) !== '壁') continue; const d = Math.hypot(x - k.x, y - k.y); if (d > KNOT_R + 2.5) continue;
        if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => floor(C, x + a, y + b) && Math.hypot(x + a - k.x, y + b - k.y) <= KNOT_R + 1)) continue;
        if (!best || d < best[2] || (d === best[2] && (y < best[1] || (y === best[1] && x < best[0])))) best = [x, y, d];
      }
      if (!best) return;
      e0.swAt = [best[0], best[1]]; B.set(best[0], best[1], '銘');
      return;
    }
    if (!e0.swTip && !e0.sw && dist(p, { x: e0.swAt[0], y: e0.swAt[1] }) <= SW.tip) { e0.swTip = 1; g.message(T_('壁上有字，墨是從地上那一面透下來的，反著，讀不出來。', 'There are words on the wall, the ink soaked through from the side above. They read backwards; you can’t make them out.', '壁に字がある。墨は表の側から染みてきたもので、裏返しになっていて読めない。')); }
  }
  function swLines(C) {
    return [
      T_('你把拓片按在壁上，揭下來。反著的字，在拓片上正了過來：', 'You press the rubbing to the wall and peel it away. On the sheet, the backward words come out the right way round:', '拓片を壁に押し当てて、はがした。裏返しの字が、拓片の上では正しい向きになっていた：'),
      T_('「天柱折的那一刻，我在西南，寫下這幾個字。」', '“At the moment the Pillar broke, I was in the southwest, and wrote these words.”', '「天柱が折れたそのとき、私は南西にいて、この字を書いた」'),
      C.keepName(T_('「共工生后土。」', '“Gonggong begat Houtu.”', '「共工、后土を生む」')),   // v0.10.44 線索三之二：他自己寫的（〈海內經〉「共工生后土，后土生噎鳴」）
      T_('「紙從這一角先塌：字一個一個化成泥，往低處流。」', '“The paper caved in from this corner first: word by word they melted into mud and ran downward.”', '「紙はこの隅から先に崩れた。字がひとつ、またひとつと泥になり、低いほうへ流れていった」'),
      T_('「〈天文訓〉：『日冬至，日出東南維，入西南維。』太陽落下的地方，就是最先黑的地方。」', '“The Tianwen says: ‘At the winter solstice the sun rises at the southeast cord and sets at the southwest cord.’ Where the sun goes down is where it goes dark first.”', '「〈天文訓〉に『日冬至、日は東南の維に出で、西南の維に入る』とある。日の沈むところが、いちばん先に暗くなるところだ」'),
      T_('字到這裡斷了。墨的筆勢很慢，像有人一筆一筆壓著寫。', 'The words break off there. The strokes are slow, as if someone pressed down on every one.', '字はそこで途切れていた。筆の運びは遅く、一画ずつ押しつけるように書かれている。'),
    ];
  }
  function readWall(C, g) {
    const e0 = ev(C), ttl = T_('壁上的反字', 'The reversed inscription', '壁の裏返しの字'), ok = { label: T_('知道了', 'I see', 'わかった') };
    if (e0.sw) { g.talk(ttl, swLines(C).slice(1), [ok], { obj: g.facing() }); return; }
    if (g.count('拓片') < 1) { g.message(T_('反著的字，讀不出來。拓片——拓影化在黑水裡留下的那張——印在上頭，也許就正過來了。', 'The words are reversed; you can’t read them. A rubbing — the sheet a rubbing leaves when it dissolves in black water — pressed on them might turn them the right way round.', '裏返しの字で、読めない。拓片——拓が黒水に溶けて残すあの紙——を押し当てれば、正しく読めるかもしれない。')); return; }
    g.removeItem('拓片', 1); e0.sw = g.day(); trust(C, 1); g.barSig = ''; if (g.buildBag) g.buildBag();
    if (root.SFX && SFX.learn) SFX.learn();
    g.talk(ttl, swLines(C), [ok], { obj: g.facing() });
    if (g.save) g.save();
  }

  // ===== 東南常羊：退潮 =====
  // 結那一洞三格半內的黑水跟著地上的潮：地上退潮，這裡退成泥，露出一包漂來的東西（一次）；漲潮又淹回黑水。退潮時玄蛇纏得近、纏得短。
  function seTick(C, g) {
    const k = knot(C, 'SE'), e0 = ev(C), p = g.player, B = C.back; if (!k) return;
    const dk = dist(p, k); if (dk > SE.near && !e0.seCells) return;
    if (!e0.seCells) {
      const cells = []; for (let y = Math.floor(k.y - SE.r); y <= Math.ceil(k.y + SE.r); y++) for (let x = Math.floor(k.x - SE.r); x <= Math.ceil(k.x + SE.r); x++) { if ((x === k.x && y === k.y) || Math.hypot(x - k.x, y - k.y) > SE.r) continue; if (B.get(x, y) === '黑') cells.push([x, y]); }
      e0.seCells = cells;
      const cand = cells.filter(([x, y]) => { const d = Math.hypot(x - k.x, y - k.y); return d >= 2 && d <= 3; }).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      if (cand.length) e0.seDrift = cand[0];
    }
    const low = lowTide(C, g); if (e0.seLow === low) return;
    e0.seLow = low;
    for (const [x, y] of e0.seCells) { const ch = B.get(x, y); if (ch === '黑' || ch === '泥') B.set(x, y, low ? '泥' : '黑'); }   // 別的東西（蠹吃白了的、擺上去的）不動
    const dr = e0.seDrift; if (dr && !e0.se) { const ch = B.get(dr[0], dr[1]); if (low && (ch === '泥' || ch === '黑')) B.set(dr[0], dr[1], '漂'); else if (!low && ch === '漂') B.set(dr[0], dr[1], '黑'); }
    if (low && !e0.seTip && dk <= SE.tip) {
      e0.seTip = g.day(); e0.seSeen = 1;
      g.toast(T_('退潮', 'The ebb', '引き潮'), T_('東南的黑水退了一截，露出泥來。〈天文訓〉：「地不滿東南，故水潦塵埃歸焉。」這裡的水跟著地上的潮走——地上退潮，這裡也退；漲潮又淹回來。退潮時水淺，玄蛇纏不久。', 'The black water of the southeast has drawn back, baring mud. “The earth is not full in the southeast, so the floods and dust return there” (Tianwen). The water here follows the tide above: when the sea up there ebbs, so does this; at high tide it floods back. At low tide the water is shallow and the black snakes cannot hold you long.', '南東の黒水がひと退きし、泥があらわになった。〈天文訓〉「地は東南に満たず、故に水潦塵埃焉に帰す」。ここの水は表の潮に従う——表が引き潮ならここも引き、満ち潮でまた浸かる。引き潮のあいだは水が浅く、玄蛇も長くは巻きつけない。'), 0, { k: 'event', seal: '潮' });
    }
    if (dk <= SE.near) e0.seSeen = 1;
  }
  function lowTide(C, g) { const w = C.back || g.world; return !!(w && w.tideLow && w.tideLow()); }
  function seLow(C, g) {   // back.js 的 snakeAct 問這裡：東南那一帶退潮時，纏得到的距離與時間
    if (C.mode === 'first') return null; const k = knot(C, 'SE'); if (!k || !lowTide(C, g) || dist(g.player, k) > SE.near) return null;
    return { reach: SE.reach, coilK: SE.coilK };
  }
  function takeDrift(C, g, x, y) {
    const e0 = ev(C), got = [];
    for (const [n, c] of SE.loot) { const at = g.giveNear(n, c); got.push(at ? T_(n + '（囊滿，擱在' + at.where + '）', n + ' (bag full, left ' + at.where + ')', n + '（袋がいっぱいで、' + at.where + 'に置いた）') : n); }
    e0.se = g.day(); trust(C, 1); C.back.set(x, y, lowTide(C, g) ? '泥' : '黑');
    g.toast(T_('漂來的東西', 'Flotsam', '漂着物'), T_('退潮後擱在泥上的一包東西，用麻纏著：裡頭一顆鮫珠，還有六束麻。不知道是誰在地上丟的，漂了多久才漂到這裡。', 'A bundle stranded on the mud by the ebb, wrapped in hemp: inside, a jiaoren pearl and six bundles of hemp. Who lost it up above, and how long it drifted to get here, there is no telling.', '引き潮のあと泥の上に取り残された包み。麻でくるんである。中には鮫珠がひとつと、麻が六束。表で誰が失くしたのか、どれだけ漂ってここへ着いたのかは分からない。'));
    if (root.SFX && SFX.learn) SFX.learn();
    g.barSig = ''; if (g.buildBag) g.buildBag(); if (g.save) g.save();
  }

  // ===== 斗柄 =====
  // v0.10.86（使用者 2026-12-02 選「斗柄只當進度」，DAILY〈二百四十八〉）：斗柄指著下一條該繫的維，照 guide.js 的 KNOT_ORDER（西北、東北、東南、西南）。
  // 一開始停在西北（維斷了，它就轉不動；幽都停在立冬）；繫上一條就轉到下一角；四條繫齊、饕餮也斃了，一天一格轉回西北，三天後立冬（back.js 的 winterTick）。
  // 原本 v0.10.42 幽都有自己的年（繫一條轉一季：立冬、立春、立夏、立秋；繫齊了跟地上的節氣走）、v0.10.22 的丙照地上的節氣指維，兩樣都拿掉了。
  const NUMZH = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'], DAYS_EN = (n) => n + (n === 1 ? ' day' : ' days');
  const NUMW = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], NOTCH_EN = (n) => (NUMW[n] || n) + (n === 1 ? ' notch' : ' notches'), CAP = (s) => s.charAt(0).toUpperCase() + s.slice(1);   // v0.10.88 倒數照斗柄的格數說
  const PLATE_OF = { NE: ['玄丘', 'Xuanqiu', '玄丘'], SE: ['大幽', 'Dayou', '大幽'], SW: ['大幽', 'Dayou', '大幽'] };   // v0.10.88 東北在玄丘，東南、西南在大幽
  const GUARD = { qq: ['大玄塊尖的窮奇', 'Qiongqi at the tip of Daxuan', '大玄の先の窮奇', '大玄', 'Daxuan'], tw: ['玄丘塊尖的檮杌', 'Taowu at the tip of Xuanqiu', '玄丘の先の檮杌', '玄丘', 'Xuanqiu'] };   // 把關的那一隻（斃了才開關）
  function sealedBy(C, id) {   // v0.10.88 照建議（〈二百四十九〉乙）：斗柄指著的那一角在別塊紙上、關還封著：回把關的那一隻（qq 窮奇開往玄丘的關，tw 檮杌開往大幽的關）；走得到回 null
    if (!id || id === 'NW') return null; const B = C.back; if (!B || !C.plateOpen) return null;
    const k = (B.knots || []).find(q => q.id === id); if (!k || C.plateOpen(k)) return null;
    const o = C.st().open || {}; return !o['0-2'] ? 'qq' : 'tw';
  }
  const YEAR = ['NW', 'NE', 'SE', 'SW'];   // 斗柄走的順序（同 KNOT_ORDER）
  function youdu(C) {   // n：繫上了幾條；id：斗柄指著的那一角（下一條該繫的；四條齊了是西北）；next：下一條（四條齊了 null）；stuck：西北還沒繫；free：四條都繫上了
    const s = C.st(), kn = s.knots || {}, tied = (id) => id === 'NW' ? !!s.nw : !!kn[id], next = YEAR.find(id => !tied(id)) || null;
    return { n: YEAR.filter(tied).length, id: next || 'NW', next, stuck: !tied('NW'), free: !next };
  }
  function yearText(C, g) {   // 見聞錄「后土與噎鳴」的一行：斗柄指著哪裡
    const y = youdu(C), nm = NAME[y.id];
    { const wl = C.winterLeft ? C.winterLeft() : null; if (y.free && wl === 0 && !(C.flipping && C.flipping()) && !C.st().end) return T_('斗柄：立冬到了，指著西北。后土在天柱下等著拉總繩。', 'The Dipper’s handle: the Start of Winter has come, and it points northwest. Houtu waits beneath the Pillar to haul on the headrope.', '斗柄：立冬が来て、北西を指している。后土は天柱の下で総綱を引くのを待っている。');   // v0.10.48 自查：立冬到了還在等（人在船上、游泳）
      if (y.free && C.ttHold && C.ttHold()) return T_('斗柄：四條都繫上了，卻卡在西北前面不轉：大幽塊尖的饕餮還咬著。', 'The Dipper’s handle: all four cords are tied, but it is stuck short of the northwest: the taotie at the tip of Dayou still has its teeth in.', '斗柄：四本の維は結ばれたが、北西の手前で止まって回らない。大幽の先の饕餮がまだ噛みついている。');   // v0.10.74
      if (y.free && wl > 0) return T_('斗柄：四條都繫上了，一天一格往西北轉：' + (wl === 1 ? '再一格就回到西北' : '還有' + NUMZH[wl] + '格回到西北') + '。', 'The Dipper’s handle: all four cords are tied, and it turns a notch northwest each day: ' + (wl === 1 ? 'one more notch and it is back at the northwest' : NOTCH_EN(wl) + ' to the northwest') + '.', '斗柄：四本とも結ばれ、一日一目盛り北西へ回る：' + (wl === 1 ? 'あと一目盛りで北西' : '北西まであと' + wl + '目盛り') + '。'); }   // v0.10.45 立冬倒數
    if (y.free) return T_('斗柄：四條都繫上了，又轉起來了。', 'The Dipper’s handle: all four cords are tied, and it is turning again.', '斗柄：四本とも結ばれ、また回りはじめた。');
    if (y.stuck) return T_('斗柄：指著西北，停在立冬。維斷了，它就轉不動；西北那一條繫上，它才動。', 'The Dipper’s handle: it points northwest, stuck at the Start of Winter. With the cords snapped it cannot turn; once the northwest one is tied, it moves.', '斗柄：北西を指したまま、立冬で止まっている。維が絶たれて回らない。北西の一本が結ばれれば動く。');
    const sb = sealedBy(C, y.id), pl = PLATE_OF[y.id], gd = sb && GUARD[sb];   // v0.10.88 那一塊還封著：說先得過哪一關
    return T_('斗柄：指著' + nm[0] + '的' + nm[1] + '之維，下一條要繫的就是它（四條已繫' + NUMZH[y.n] + '條）' + (sb ? '；可是' + pl[0] + '還封著，先得斃了' + gd[0] : '') + '。', 'The Dipper’s handle: it points to the ' + nm[3] + ' cord in the ' + nm[2] + ', the next one to tie (' + y.n + ' of the four tied)' + (sb ? '; but ' + pl[1] + ' is still sealed, and first ' + gd[1] + ' must be slain' : '') + '.', '斗柄：' + nm[4] + 'の' + nm[5] + 'の維を指している。次に結ぶのはこの一本（四本のうち' + y.n + '本結んだ）' + (sb ? '。だが' + pl[2] + 'はまだ封じられている。先に' + gd[2] + 'を倒すこと' : '') + '。');
  }
  function douTick(C, g) { const y = youdu(C), s = C.st(); C.dou = s.end || (y.free && C.ttHold && C.ttHold()) || sealedBy(C, y.id) ? null : y.id; }   // v0.10.88 照建議（〈二百四十九〉乙丁）：那一塊還封著、饕餮卡著斗柄時都不亮   // 斗柄指著的那一角亮一點：下一條該繫的維；四條齊了是西北（地縫），結局以後不亮
  function douSpot(C, id) {   // 那一角亮的地方：長成的長明株，不然是結（西北是地縫）
    const s = C.st(), t = (s.trees || {})[id]; if (t && t.grown) return [t.x, t.y];
    if (id === 'NW') { const o = C.riftO && C.riftO(); return o ? [o.x, o.y] : null; }
    const k = knot(C, id); return k ? [k.x, k.y] : null;
  }

  // ---------- E：back.js 的 gather 問這裡 ----------
  function gather(C, g, t, e) {
    if (C.mode === 'first' || !C.back) return false;
    if (e && e.type === '玄狐' && e.pinned) { freeFox(C, g, e); return true; }
    const ch = C.back.get(t.x, t.y);
    if (ch === '銘') { readWall(C, g); return true; }
    if (ch === '漂') { takeDrift(C, g, t.x, t.y); return true; }
    return false;
  }

  // ---------- 后土、噎鳴多說的話 ----------
  function houtuLines(C, g) {   // 做過的小事，后土各說一回（照做的先後）
    const e0 = ev(C), told = e0.told || (e0.told = {});
    if (e0.ne === 'freed' && !told.ne) { told.ne = 1; return [
      T_('「你救了那隻玄狐。」他沒有回頭。「石頭是你繫結時震下來的，你倒肯回頭去挪。」', '“You saved that black fox.” He does not turn. “It was your knot that shook the stone loose, and still you went back to shift it.”', '「あの玄狐を助けたのか」彼は振り返らない。「石を揺り落としたのはお前の結び目だ。それでもわざわざ戻ってどけてやった」'),
      T_('「報德。」他停了一下。「紙背的東西記性好，牠會記得。」', '“Repaid Virtue.” He pauses. “Things on the back of the paper have long memories. It will remember.”', '「報徳か」少し間があった。「紙の裏のものは物覚えがいい。あれは覚えているだろう」')]; }
    if (e0.sw && !told.sw) { told.sw = 1; return [
      T_('「你讀到了。」他沉默了很久。「那是我寫的。寫在紙的正面，想讓上頭的人看見。」', '“You read it.” He is silent a long while. “I wrote that. On the front of the paper, hoping someone above would see.”', '「読んだのか」長い沈黙。「あれは私が書いた。紙の表に、上の誰かが見てくれればと思って」'),
      T_('「沒有人看見。墨透過來，反著在這一面等了這些年。」', '“No one did. The ink soaked through, and has waited on this side, backwards, all these years.”', '「誰も見なかった。墨は裏へ染みて、こちら側で裏返しのまま、ずっと待っていた」')]; }
    if (e0.se && !told.se) { told.se = 1; return [
      T_('「東南退潮了？」他望著那個方向。「地上流失的，都往那裡去。' + (C.kin && !C.kin() ? '共工' : '父親') + '撞斷天柱那天以後，一直是這樣。」', '“The southeast has ebbed?” He looks that way. “Whatever is lost above ends up there. It has been so ever since the day ' + (C.kin && !C.kin() ? 'Gonggong' : 'my father') + ' broke the Pillar.”', '「南東が引いたか」彼はそちらを眺めた。「表で失われたものは、みなあそこへ行く。' + (C.kin && !C.kin() ? '共工が' : '父が') + '天柱を折ったあの日から、ずっとそうだ」')]; }
    return null;
  }
  function yemingLines(C, g, daily) {   // v0.10.86 斗柄只當進度：停在西北、動了一格、指著下一條；四條齊了往西北倒數（立冬）
    if (C.mode === 'first') return [];
    const out = [], e0 = ev(C), s = C.st(), ym = s.yeming || (s.yeming = { job: 0 }), y = youdu(C), told = ym.yd;
    const wl = C.winterLeft ? C.winterLeft() : null;
    if (y.free && wl === 0 && !(C.flipping && C.flipping()) && !s.end) {   // v0.10.48 自查：立冬到了、還在等
      out.push(T_('「立冬到了。」他扳著手指，不再往下數。「斗柄指著西北。父親在天柱下等你。」', '“It is the Start of Winter.” He holds his fingers still and counts no further. “The handle points northwest. Father is waiting for you beneath the Pillar.”', '「立冬だ」彼は指を折るのをやめ、それ以上数えなかった。「斗柄は北西を指してる。父さんが天柱の下で待ってる」'));
    } else if (y.free && C.ttHold && C.ttHold()) {   // v0.10.74 四條都繫上了、饕餮還在：斗柄卡住
      ym.held = 1;   // 斃了饕餮、轉起來那天再說一次「轉起來了」
      out.push(T_('「斗柄卡住了。」他摸了摸自己的喉嚨。「四條都繫上了，它卻不轉——往圓心那頭有東西咬著，不鬆口。」', '“The Dipper’s handle is stuck.” He touches his own throat. “All four are tied, and still it will not turn. Something toward the centre has its teeth in, and will not let go.”', '「斗柄が止まった」彼は自分の喉に触れた。「四本とも結ばれたのに、回らない。中心のほうで何かが噛みついて、放さない」'));
    } else if (y.free && wl > 0) {   // v0.10.45 立冬倒數：斗柄往西北轉，一天一格
      if (told !== 4 || ym.held === 1) { ym.held = 2; out.push(T_('「四條都繫上了，斗柄又轉起來了——」他扳著手指，扳到一半停住了。「它往西北轉。一天一格。」', '“All four cords are tied, and the Dipper’s handle is turning again —” He counts on his fingers and stops halfway. “It is turning northwest. One notch a day.”', '「四本とも結ばれて、斗柄がまた回りだした——」指を折りかけて、途中で止まった。「北西へ回ってる。一日に一目盛り」')); }
      out.push(wl === 1 ? T_('「再一格，就回到西北了。」他小聲說。「回到西北，就是立冬。天柱斷的那天，也是立冬。」', '“One more notch and it is back at the northwest,” he says quietly. “Back at the northwest it is the Start of Winter. The day the Pillar broke was the Start of Winter too.”', '「あと一目盛りで、北西に戻る」彼は小さな声で言った。「北西に戻れば立冬だ。天柱が折れた日も、立冬だった」') : T_('「還有' + NUMZH[wl] + '格，就回到西北。」', '“' + CAP(NOTCH_EN(wl)) + ' more, and it is back at the northwest.”', '「あと' + wl + '目盛りで、北西に戻る」'));
    } else if (y.free) {   // 四條都繫上了、沒在倒數（結局以後）
      if (told !== 4) out.push(T_('「斗柄又轉起來了。」他扳著手指，數得很慢。「它不再卡在立冬了。」', '“The Dipper’s handle is turning again.” He counts on his fingers, slowly. “It isn’t stuck at the Start of Winter any more.”', '「斗柄がまた回りだした」彼はゆっくりと指を折る。「もう立冬で止まってはいない」'));
    } else if (y.stuck) {
      if (told === undefined || daily) out.push(T_('「斗柄指著西北，指了好久了。這裡一直是立冬——維斷了，它就轉不動。西北那一條繫上，它才動得了。」', '“The Dipper’s handle has pointed northwest for a long, long time. Down here it is always the Start of Winter: with the cords snapped, it cannot turn. Tie the northwest one, and it can move again.”', '「斗柄はずっと北西を指したままだ。ここはずっと立冬——維が絶たれて、回らないんだ。北西の一本が結ばれれば、動けるようになる」'));
    } else {
      const legacy = ym.ydId === undefined && told !== undefined, nm = NAME[y.id], moved = !legacy && told !== undefined && told < y.n && ym.ydId !== y.id;   // v0.10.87 審查報告：舊存檔（沒有 ydId）的 yd 是從西北數連著繫了幾條，跟現在的條數不同，不拿來說「動了」
      const steps = moved ? Math.max(1, YEAR.indexOf(y.id) - YEAR.indexOf(ym.ydId || 'NW')) : 0, first = (ym.ydId || 'NW') === 'NW', NUMEN = ['', 'One', 'Two', 'Three'], NUMJA = ['', 'ひと', 'ふた', 'み'];   // 兩次說話之間繫了兩條：一下挪兩格   // 繫的不是它指著的那一條（先繫了後面的），斗柄不動，照平常說
      if (moved) out.push(T_('「斗柄動了。」他抬起頭，像聽見了什麼。「' + (steps > 1 ? (first ? '一下挪了' : '一下又挪了') + NUMZH[steps] + '格' : first ? '一格' : '又一格') + '，指著' + nm[0] + '。下一條在那裡。」', '“The Dipper’s handle moved.” He looks up as if he has heard something. “' + (steps > 1 ? NUMEN[steps] + ' notches at once' : first ? 'One notch' : 'Another notch') + ' — it points ' + nm[2] + ' now. The next cord is there.”', '「斗柄が動いた」何かを聞きつけたように、彼は顔を上げた。「' + (steps > 1 ? '一度に' + NUMJA[steps] + '目盛り' : first ? 'ひと目盛り' : 'もうひと目盛り') + '、' + nm[4] + 'を指した。次の一本はあそこだ」'));
      else if (told === undefined || told !== y.n || daily) out.push(T_('「斗柄指著' + nm[0] + '的' + nm[1] + '之維。那一條繫上，它才轉得過去。」', '“The Dipper’s handle points to the ' + nm[3] + ' cord in the ' + nm[2] + '. Once that one is tied, it can turn on.”', '「斗柄は' + nm[4] + 'の' + nm[5] + 'の維を指している。あの一本が結ばれれば、先へ回れる」'));
      { const sb = sealedBy(C, y.id), pl = PLATE_OF[y.id], gd = sb && GUARD[sb];   // v0.10.88 照建議（〈二百四十九〉乙）：那一塊還封著，照實說先得過哪一關（不點名，只說塊尖那東西）
        if (sb && (moved || told === undefined || told !== y.n || daily)) out.push(T_('「往' + pl[0] + '的路還封著。」他把扳著的手指收回去。「' + gd[3] + '塊尖那東西還守著，先得過牠那一關。」', '“The way to ' + pl[1] + ' is still sealed.” He folds his counting fingers away. “The thing at the tip of ' + gd[4] + ' still keeps it. You have to get past that one first.”', '「' + pl[2] + 'への道はまだ封じられている」彼は折っていた指を引っこめた。「' + gd[3] + 'の先のあいつがまだ守っている。まずあいつの関を越えないと」')); }
      const qq = root.CH2_XIONG && root.CH2_XIONG.slain(C, 'qq');
      if (qq && y.id === 'NE' && !ym.qqTold) { ym.qqTold = 1; out.push(T_('「窮奇倒了，往東北的關也開了。」他扳著手指。「斗柄指著的那一條，叫報德。」', '“Qiongqi is down, and the way to the northeast is open.” He counts on his fingers. “The cord the handle points to is called Repaid Virtue.”', '「窮奇が倒れて、北東への関も開いた」彼は指を折る。「斗柄が指してる一本は、報徳という」')); }   // 劇本第十二場（v0.10.86 改：原本說「還不到立春」）
    }
    { const XI = root.CH2_XIONG; if (XI && XI.twLoose && XI.twLoose(C) && !ym.twTold) { ym.twTold = 1; out.push(T_('「斗柄在抖。」他扳著手指，數一數又停下來。「指不穩，一會兒偏這邊，一會兒又偏回去。玄丘塊尖那東西醒了——〈左傳〉說牠『以亂天常』。」', '“The Dipper’s handle is trembling.” He counts on his fingers, then stops. “It won’t hold still — it leans one way, then slips back. The thing at Xuanqiu’s tip has woken. The Zuozhuan says it ‘threw the order of heaven into disorder’.”', '「斗柄が震えてる」指を折りかけて、止まった。「定まらない。片方へ傾いたかと思うと、またずれ戻る。玄丘の先のあいつが目を覚ましたんだ——〈左伝〉に『以て天常を乱る』って」')); }
      else if (XI && XI.slain && XI.slain(C, 'tw') && !ym.twDone) { ym.twDone = 1; if (ym.twTold && !y.free) out.push(T_('「斗柄穩了。」他鬆了一口氣。', '“The Dipper’s handle has steadied.” He lets out a breath.', '「斗柄が落ち着いた」ほっと息をついた。')); } }   // v0.10.47 檮杌「以亂天常」：只在話裡；v0.10.79 沒聽他說過斗柄在抖、或四條已經齊了（倒數）就不補說
    { const XI = root.CH2_XIONG; if (XI && XI.ttLoose && XI.ttLoose(C) && !ym.ttTold) { ym.ttTold = 1; out.push(T_('「大幽那邊有東西在吃。」他把扳著的手指縮回去，像怕被咬。「該長的、該收的，牠全都要——〈左傳〉說牠『不可盈厭』。」', '“Something over in Dayou is eating.” He pulls back the fingers he was counting on, as if afraid they’ll be bitten. “What should grow, what should be gathered — it wants all of it. The Zuozhuan says it ‘could never be sated’.”', '「大幽のほうで何かが食べている」数えていた指を、噛まれるのを恐れるように引っこめた。「伸びるものも、穫れるものも、みんな欲しがる——〈左伝〉に『盈厭すべからず』とある」')); }   // v0.10.51 饕餮「不可盈厭」
      else if (XI && XI.slain && XI.slain(C, 'tt') && !ym.ttDone) { ym.ttDone = 1; if (ym.ttTold) out.push(T_('「牠是噎死的？」他想了想，摸了摸自己的喉嚨。「我的名字也是這個噎字。」', '“Did it choke to death?” He thinks about it and touches his own throat. “My name has that word in it too — ye, to choke.”', '「あいつ、むせて死んだの？」少し考えて、自分の喉にさわった。「自分の名前にも、その噎の字がある」')); } }
    ym.yd = y.n; ym.ydId = y.id;
    if (e0.seSeen) { const low = lowTide(C, g); out.push(low ? T_('「地上的海這會兒正在退潮。東南的黑水也跟著退。」', '“Up above, the sea is ebbing just now. The black water in the southeast is ebbing with it.”', '「表の海はいま引き潮だ。南東の黒水もいっしょに引いている」') : T_('「地上的海這會兒正在漲潮。東南的黑水也跟著漲。」', '“Up above, the sea is at high tide just now. The black water in the southeast is high with it.”', '「表の海はいま満ち潮だ。南東の黒水もいっしょに満ちている」')); }
    return out;
  }
  function journal(C, g) {   // 見聞錄「幽都」：做過的小事（沒做的不寫，免得劇透）
    const e0 = ev(C), li = []; if (C.mode === 'first') return '';
    if (e0.ne === 'freed') li.push(T_('東北：挪開石頭，放了石下的玄狐（第 ' + e0.neDay + ' 日）' + (e0.neBack ? '；牠回來替你照路' : ''), 'Northeast: shifted the stone and freed the black fox beneath it (day ' + e0.neDay + ')' + (e0.neBack ? '; it came back to light your way' : ''), '北東：石をどけて、下敷きの玄狐を放した（' + e0.neDay + '日目）' + (e0.neBack ? '。あとで道を照らしに戻ってきた' : '')));
    else if (e0.ne === 'killed') li.push(T_('東北：斃了石下的玄狐（第 ' + e0.neDay + ' 日）', 'Northeast: slew the black fox under the stone (day ' + e0.neDay + ')', '北東：石の下の玄狐を仕留めた（' + e0.neDay + '日目）'));
    if (e0.se) li.push(T_('東南：退潮時拾到漂來的東西（第 ' + e0.se + ' 日）', 'Southeast: picked up flotsam at low tide (day ' + e0.se + ')', '南東：引き潮に漂着物を拾った（' + e0.se + '日目）'));
    if (e0.sw) li.push(T_('西南：用拓片讀了壁上的反字（第 ' + e0.sw + ' 日）', 'Southwest: read the reversed inscription with a rubbing (day ' + e0.sw + ')', '南西：拓片で壁の裏返しの字を読んだ（' + e0.sw + '日目）'));
    if (!li.length) return '';
    return '<h3>' + T_('四角的小事', 'Small things at the corners', '四隅の小さなこと') + '</h3><ul>' + li.map(x => '<li>' + x + '</li>').join('') + '</ul>';
  }

  // ---------- 畫在夜色上面的（back.js 的 drawLit 最後呼叫） ----------
  function drawLit(C, g, R, ox, oy, x0, x1, y0, y1, now) {
    if (C.mode === 'first' || !C.back || !C.backEnts) return;
    const c = R.ctx, T = R.T || R.tile || 32, p = g.player, lr = Math.max(1.5, g.lightRadius()), seen = (x, y) => Math.hypot(x - p.x, y - p.y) <= lr + 0.5, inView = (x, y, m) => x >= x0 - m && x <= x1 + m && y >= y0 - m && y <= y1 + m;
    c.save();
    for (const e of C.backEnts.list) {
      if (e.type !== '玄狐' || !inView(e.x, e.y, 2)) continue;
      const sx = ox + (e.rx + 0.5) * T, sy = oy + (e.ry + 0.5) * T;
      if (e.pinned && seen(e.x, e.y)) {   // 壓著的：身上一塊「石」，旁邊落著碎屑
        R.drawGlyph('石', '#b9b0a0', sx + T * 0.08, sy - T * 0.18, T * 0.72, -0.15, 0.95);
        c.fillStyle = 'rgba(200,190,170,0.5)'; for (let i = 0; i < 4; i++) { const a = i * 1.7 + e.x; c.beginPath(); c.arc(sx + Math.cos(a) * T * 0.42, sy + T * 0.3 + Math.sin(a) * T * 0.06, T * 0.035, 0, 7); c.fill(); }
      }
      if (e.friend) {   // 回來的那隻：身上一圈暖黃的燈光，一明一暗像燭火
        const fl = 0.85 + 0.15 * Math.sin(now * 9 + e.x), rr = T * 1.6 * fl;
        const gr = c.createRadialGradient(sx, sy, 0, sx, sy, rr); gr.addColorStop(0, 'rgba(255,214,140,0.55)'); gr.addColorStop(0.4, 'rgba(255,192,96,0.2)'); gr.addColorStop(1, 'rgba(255,192,96,0)'); c.fillStyle = gr; c.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
      }
    }
    const e0 = ev(C);
    if (e0.swAt && inView(e0.swAt[0], e0.swAt[1], 1) && seen(e0.swAt[0], e0.swAt[1])) {   // 反字：沒讀過是左右反的「銘」，讀過了正過來
      const sx = ox + (e0.swAt[0] + 0.5) * T, sy = oy + (e0.swAt[1] + 0.5) * T;
      R.drawGlyph('銘', e0.sw ? '#e6dcc4' : '#b8ad98', sx, sy, T * 0.82, 0, 0.9, e0.sw ? 1 : -1);   // v0.10.138 修：drawGlyph 自己定座標，外面的 translate、scale 不算數——原本這個字畫到了畫面左上角、也沒有反
    }
    if (e0.seDrift && !e0.se && C.back.get(e0.seDrift[0], e0.seDrift[1]) === '漂' && inView(e0.seDrift[0], e0.seDrift[1], 1)) {   // 漂來的東西：泥上一點一閃
      const sx = ox + (e0.seDrift[0] + 0.5) * T, sy = oy + (e0.seDrift[1] + 0.5) * T, a = 0.35 + 0.3 * Math.max(0, Math.sin(now * 2.2));
      const gr = c.createRadialGradient(sx, sy, 0, sx, sy, T * 0.9); gr.addColorStop(0, 'rgba(240,226,190,' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(240,226,190,0)'); c.fillStyle = gr; c.fillRect(sx - T, sy - T, T * 2, T * 2);
    }
    const id = C.dou, at = id && douSpot(C, id);
    if (at && inView(at[0], at[1], 4)) {   // 斗柄指著的那一角（下一條該繫的維；四條齊了是西北），結（或長明株）外面多一圈慢慢呼吸的光
      const sx = ox + (at[0] + 0.5) * T, sy = oy + (at[1] + 0.5) * T, k = 0.5 + 0.5 * Math.sin(now * 1.1), rr = T * (3.2 + 0.6 * k);
      const gr = c.createRadialGradient(sx, sy, T * 0.5, sx, sy, rr); gr.addColorStop(0, 'rgba(244,226,170,' + (0.22 + 0.12 * k).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(244,226,170,0)'); c.fillStyle = gr; c.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
    }
    c.restore();
  }

  root.CH2_CORNERS = { tick, gather, foxAct, lightK, lightMin, spare, kill, seLow, houtuLines, yemingLines, journal, drawLit, youdu, yearText, lowTide, NE, SW, SE, YEAR };
})(window);

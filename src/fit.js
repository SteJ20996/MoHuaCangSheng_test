// fit.js —— 照畫面排觸控鈕（v0.9.182）
// 使用者：「手機版字體大小很好，就是我們手機版能做到根據不同類型手機屏幕大小和型號（特別是 iphone duo 等短屏）而調整鍵位位置的能力」。
// 原本觸控鈕照幾個固定門檻排（高 500、330 以下算手機；觸控、高 500 以上算平板與大手機），量過二十六種畫面：長屏的手機開局都不相壓，
// 但情境小鈕一多（帶著武器、農具、神兵、彈弓……），兩行小鈕往左長，幾乎每支手機都蓋到「面前」那一行，16:9 的 iPhone SE、直拿轉橫的 iPhone
// 再蓋到具欄；折疊機的外螢幕（788×308）右上那排鈕壓到四顆鈕、搖桿壓到具欄。瀏覽器分不出手機的型號（iPhone 只報 iPhone），
// 所以不照型號，照量到的空間排——觸控鈕露出來、畫面大小或方向變了、情境鈕變了、換了語言、調整介面改了，就重排一次（check／schedule）：
//   一、搖桿、四顆鈕壓到別的東西：上下挪到最近的空處。大小一律不動。
//   二、情境小鈕（#tp-more）：試一到五行、貼四顆鈕左邊或上面、從四顆鈕的底一路抬到具欄、「面前」那一行之上，照「壓到多少 × 權重」挑。
//   三、「面前」那一行（#msg）限寬：寬度只到兩旁的鈕為止，字多就折行（往上長）；中間站不下就挪到空處置中。
//   四、挪過還壓到底下那排（具欄、囊）：那一排整排左右平移，讓到搖桿與鈕之間（站得下才挪；加左右留白會讓它折成兩行、整欄往上推，不用）。
// 怎麼算「好」（score）：鈕與鈕、鈕與介面壓到最重（W_HARD），再來是出畫面、蓋到人周圍兩格半；「面前」照一行 MSG_DESIGN 點寬估它折幾行、
// 往上長到哪裡，壓到東西一樣算；然後才是挪了多遠、折了幾行、改了幾行。排完照實際量到的再算一次，沒比原本的排法好就不排（原本就不相壓的畫面不動）。
// 玩家在「調整介面」挪過的那一顆照玩家的（layout.js 標 data-lay、行內樣式），只當障礙。結果記在 FIT.last（冒煙測試看）。
// v0.9.183 使用者選乙：怎麼排都還壓到東西（score 的 o：鈕與鈕、鈕與介面、「面前」那一行壓到，或出畫面；離人近不算）時，再試把不常用的情境鈕
// （TOUCH.RARE：神、彈、艙、餵，露著的兩顆以上）收進一顆「⋯」（TOUCH.fold），收了以後壓到的少一成以上才收；空間夠的畫面一律不收。小鈕伸出畫面的排法一律不用（點不到）。
// 觀星（只剩「低頭」）、調整介面開著、觸控鈕收著時不排。
// v0.9.185 使用者選乙（最小的手機放大字擺不下）：字級選 115%／130% 時，先照最壞的情形（十一顆情境鈕全亮；v0.9.205 多了扔）一級一級試（worst()），擺不下就讓畫面四周的介面
// 只放大到擺得下的那一級（XIEYI_TEXT.hud()；說話、提示、面板照選的）；換了畫面大小、方向、語言、字級才重試（capKey()）。之後真的排完還壓到（不算玩家自己挪的鈕），
// 再降一級、不往回升（同一個畫面裡字不會忽大忽小）。差兩三點才放得下時，情境小鈕之間的間距收窄（GAP_TIGHT）。
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const HTML = document.documentElement;
  const M = 1;          // 量壓到時把框各撐開幾點（貼著不算壓）
  const GAP = 6;        // 挪動時離障礙留幾點
  const EDGE = 4;       // 離畫面邊至少幾點
  const ZONE = 2.5;     // 人周圍幾格不該被鈕蓋住
  const MSG_MIN = 240, MSG_DESIGN = 300, MSG_FLOOR = 150;   // 「面前」那一行：限寬時至少留多寬才照原本的中心放；估折行時當它有多寬；最窄限到多寬
  const LIFT_ONCE = 10;   // v0.9.227 精簡時小鈕離開四顆鈕底邊那一條的扣分：那一行字讓一讓就好的，不為它把鈕抬離拇指
  const STAY = 6;   // v0.9.227 精簡時，新算的位置跟現在差幾點以內就不挪
  const UPS = [0, 1, 2];   // 排「面前」那一行時，試讓開它往上多長幾行的那一段（v0.9.183）
  const GAP_TIGHT = 3;     // v0.9.185 情境小鈕之間最窄收到幾點（原本 5–8 點；差兩三點才放得下時才收，多算 W_TIGHT）
  // v0.9.185 試字級時「面前」那一句當它不折行有多寬（100% 時的點）：每一種都要擺得下。照手機上把字庫裡一百二十三種東西擺到面前、手上拿著木量的（844×390；
  // 空手短一截）：中文一半在 173 點以下、九成 295、林那一句 310；英文 321／509、林 512；日文 244／418、林 401。鼎、灶那種帶一段說明的長句（英文 1651）不算：擺不下照舊折行
  const MSG_TRY = { '': [MSG_DESIGN, 320], en: [MSG_DESIGN, 420, 520], ja: [MSG_DESIGN, 420] };
  const SLIM_LONG = { '': MSG_DESIGN, en: 520, ja: 440 };   // v0.9.227 精簡時一開始就當「面前」這麼寬去排（不寫鍵盤字母以後，常見的句子最寬：中文 263、日文 452、英文 544，九成在 247、419、503 以內）
  const MSG_SLACK = 3;     // v0.9.185 估「面前」往上長到哪裡時頂上多留幾點：量過 667×375 130% 英文估的頂比實際低 2 點，就擦到暫停那排 3×4 點
  const MSG_FILL = 0.85;   // v0.9.185 估折行時每一行只排得滿八成五（括號、按鍵框前後斷不開，實際常比照寬度除的多一行；量過 553×375 130% 中文林那一句估兩行、實際三行）
  const FOLD_GAIN = 0.9;   // 收進「⋯」要把看得出來的壓到減到原本的幾成以下才收（至少少一成：多一步操作要換到看得出來的差別）
  const O_OFF = 10;        // 算「看得出來的壓到」（score 的 o）時，伸出畫面的那一塊算幾倍：點不到，比壓到更糟
  const W_HARD = 10, W_ZONE = 3, W_OFF = 20, W_LINE = 40, W_SHIFT = 0.2, W_LIFT = 0.3, W_ROWS = 15, W_ABOVE = 30, W_MOVE = 0.5, W_REACH = 0.02, W_TIGHT = 20;   // W_REACH：小鈕伸過畫面中線、往搖桿那邊去（右手拇指搆不到）每點²
  const HUD = ['#seal', '#worn', '#hud2-worn', '#status', '#btn-next', '#jingbeads', '#soulring', '#courlabel', '#topright .hudbtns', '#companions', '#totemswitch', '#bars-top:not(.left)', '#debuffs', '#hold'];   // 鈕要讓開的介面；別處加的用 FIT.hud(選擇器) 登記。命條擺在左上時（v0.9.230）由它讓搖桿，搖桿不動：打起來鈕不能跳
  const ROWS = ['#bars', '#toolbar', '#bagbar'];   // 底下那一欄（#bottom）裡硬的幾排；「面前」（#msg）另算
  const VARS = ['--fit-stick-b', '--fit-btns-b', '--fit-more-r', '--fit-more-b', '--fit-more-tr', '--fit-more-gap', '--fit-msg-w', '--fit-msg-dx', '--fit-row-dx'];
  const CLS = ['fit-stick', 'fit-btns', 'fit-more', 'fit-gap', 'fit-msg', 'fit-row'];
  const S = { pending: false, sig: '', last: null, botTry: null, tried: null, trace: null, msgWide: 0, msgText: null, msgKey: '', capKey: '', capTry: null };   // msgWide：v0.9.184 看過最寬的「面前」（不折行，v0.9.185 起記成 100% 時的點）；capKey、capTry：v0.9.185 字級封頂

  const viewSize = () => (window.XIEYI_ROT && window.XIEYI_ROT.size ? window.XIEYI_ROT.size() : [window.innerWidth, window.innerHeight]);
  const vr = (el) => { const b = window.XIEYI_ROT && window.XIEYI_ROT.rect ? window.XIEYI_ROT.rect(el) : el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
  const seen = (el) => { if (!el || !el.getClientRects().length) return false; const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden'; };
  const placed = (el) => !!(el && el.dataset && el.dataset.lay && el.style.position === 'fixed');   // 玩家在調整介面挪過位置的
  const grow = (r, m) => [r[0] - m, r[1] - m, r[2] + m, r[3] + m];
  const area = (a, b) => { const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return w > 1 && h > 1 ? w * h : 0; };
  const union = (rs) => rs.reduce((u, b) => (u ? [Math.min(u[0], b[0]), Math.min(u[1], b[1]), Math.max(u[2], b[2]), Math.max(u[3], b[3])] : b.slice()), null);
  const shift = (r, dx, dy) => [r[0] + dx, r[1] + dy, r[2] + dx, r[3] + dy];
  const zoomOf = (e) => { let z = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) z *= parseFloat(getComputedStyle(n).zoom) || 1; return z || 1; };
  const r1 = (v) => Math.round(v * 10) / 10;
  const hardOn = (R, obs) => obs.reduce((s, o) => s + area(grow(R, M), o.r) * (o.w || 1), 0);
  const HEAVY = { '#topright .hudbtns': 3, '#btn-next': 2 };   // 右上那排（觸控時「暫停」是回到設定唯一的路）、「下一步」：蓋到加倍算
  const offOf = (R, W, H, e = EDGE) => { const w = R[2] - R[0], h = R[3] - R[1]; const iw = Math.max(0, Math.min(R[2], W - e) - Math.max(R[0], e)), ih = Math.max(0, Math.min(R[3], H - e) - Math.max(R[1], e)); return Math.max(0, w * h - iw * ih); };
  const deep = (a, b) => { const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return w > 2 && h > 2 ? w * h : 0; };   // 看得出來的壓到：兩邊都深過 2 點（跟冒煙測試量的一樣；貼著、擦過一兩點不算）

  // v0.9.185 囊那一排：手機上不設 860 點上限（style.css；英文的 food、items 一行就超過，原本折成兩行頂到搖桿與鈕），擺得下就一行；
  // 擺不下要折成兩行以上時，每一行排一樣長（不折行的總寬除以行數，再多一格的寬），不讓第一行拉滿整個畫面、最後一行只剩幾格（八個荷包時第一行橫過搖桿與右下的鈕）
  function balanceBag() {
    const bag = $('bagbar'); if (!bag) return;
    bag.style.maxWidth = ''; if (!seen(bag) || placed(bag) || !bag.children.length) return;
    const z = zoomOf(bag) || 1, rl = bag.parentElement; if (!rl) return;
    if (parseFloat(getComputedStyle(bag).maxWidth) > 0) return;   // 有上限（電腦、平板）照原本的
    const wd = (el) => { const r = vr(el); return r[2] - r[0]; };   // 版面上的寬（直拿轉橫時螢幕座標寬高對調，照 XIEYI_ROT 轉回來量）
    const w0 = bag.style.width; bag.style.width = 'max-content'; const full = wd(bag) / z; bag.style.width = w0;
    const avail = wd(rl) / z - 2; if (!(full > avail)) return;
    const item = Math.max(...[...bag.children].map(e => wd(e) / z)), lines = Math.ceil(full / avail);
    bag.style.maxWidth = Math.ceil(Math.min(avail, full / lines + item)) + 'px';
  }
  function reset() { for (const c of CLS) HTML.classList.remove(c); for (const v of VARS) HTML.style.removeProperty(v); if (window.TOUCH && window.TOUCH.fold) window.TOUCH.fold(null); }
  function ready() { const pad = $('touchpad'); return !!pad && !pad.classList.contains('hidden') && !pad.classList.contains('gazing') && !HTML.classList.contains('layedit') && seen(pad); }
  function zoneOf(W, H) {   // 人周圍 ZONE 格（照 game.js placeBars() 的算法找人在版面上的哪裡）
    const g = window.XIEYI && window.XIEYI.game, R = g && g.renderer, v = R && R.view, p = g && g.player, cv = $('world');
    if (!v || !p || !cv || !R.w || !R.cy0) return [W / 2 - 60, H / 2 - 60, W / 2 + 60, H / 2 + 60];
    const c = vr(cv), k = (c[2] - c[0]) / (R.w || (c[2] - c[0]) || 1), T = v.T * k, px = c[0] + (R.w || 0) / 2 * k, py = c[1] + R.cy0() * k;   // v0.9.227 照鏡頭對準的那一點，不照這一刻人畫在哪裡：走路時鏡頭慢半格，剛好那時重排，小手機上小鈕會整排跳開又跳回來
    return [px - ZONE * T, py - ZONE * T, px + ZONE * T, py + ZONE * T];
  }
  const rowsNow = () => ROWS.map(q => document.querySelector(q)).filter(e => seen(e) && !placed(e)).map(e => ({ k: '#' + e.id, r: vr(e) }));
  function controls() {   // 觸控鈕現在的框：搖桿、四顆鈕（沒挪過的那幾顆）、小鈕（沒挪過的那幾顆，照容器）
    const st = $('tp-stick'), o = {};
    o.stick = seen(st) && !placed(st) ? vr(st) : null;
    const bf = [...document.querySelectorAll('#tp-btns button')].filter(b => seen(b) && !placed(b)); o.btns = bf.length ? union(bf.map(vr)) : null;
    const mf = [...document.querySelectorAll('#tp-more > button')].filter(b => seen(b) && !placed(b)); o.more = mf.length ? vr($('tp-more')) : null;
    return o;
  }
  function measure() {
    { const g = window.XIEYI && window.XIEYI.game; if (g && g.placeWorn) g.placeWorn(); }   // v0.9.186 五維直排：衣甲照五維現在多寬多高擺好再量（試字級時 #hud 的 --fs 剛換，HUD 還沒重畫）
    const [W, H] = viewSize(), m = { W, H, hud: [], fixed: [] };
    for (const sel of HUD) for (const el of document.querySelectorAll(sel)) if (seen(el) && !(el.closest && el.closest('#touchpad'))) m.hud.push({ k: sel, r: vr(el), w: HEAVY[sel] || 1 });
    { let u = null; document.querySelectorAll('#vitals, #vitals *').forEach(el => { if (seen(el)) { const b = vr(el); if (b[2] - b[0] > 1) u = union([u, b].filter(Boolean)); } }); if (u) m.hud.push({ k: '#vitals', r: u }); }
    m.rows = rowsNow();
    for (const sel of ROWS) { const el = document.querySelector(sel); if (seen(el) && placed(el)) m.fixed.push({ k: sel, r: vr(el), own: true }); }
    const msg = $('msg'); m.msg = seen(msg) && !placed(msg) ? { r: vr(msg), z: zoomOf(msg) } : null;
    if (m.msg) {   // 一行多高、最寬多寬（照 MSG_DESIGN 估）、左右內距與框線（折行時字只排得進框裡面那一段）
      const r = m.msg.r, cs = getComputedStyle(msg), pad = (parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth)) * m.msg.z;
      const lh = (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2) * m.msg.z;   // 多折一行多高（不是整個框再疊一次，框的上下內距只有一份）
      const all = HTML.classList.contains('fit-all'); let pb = null; if (all) { pb = document.createElement('kbd'); pb.textContent = 'X'; msg.appendChild(pb); }   // v0.9.227 精簡：照「帶按鍵小框的那種句子」量高（帶小框的一行高三點），不看這一刻剛好是哪一句，鈕才不會換了句子就挪
      const ws = msg.style.whiteSpace; msg.style.whiteSpace = 'nowrap'; const one = vr(msg); msg.style.whiteSpace = ws; if (pb) pb.remove();   // v0.9.185 一行多高照不折行量：這一句長到滿寬也折兩行時，原本把兩行當一行、估出來多一行
      m.msg.cx = (r[0] + r[2]) / 2; m.msg.h1 = all ? one[3] - one[1] : Math.min(r[3] - r[1], one[3] - one[1]); m.msg.lh = Math.min(lh, m.msg.h1 > r[3] - r[1] ? m.msg.h1 : r[3] - r[1]); m.msg.pad = pad || 0; m.msg.wm = Math.min(0.9 * W, worstMsg ? worstMsg * fsK() : Math.max(all ? 0 : r[2] - r[0], MSG_DESIGN * fsK(), (S.msgWide || 0) * fsK()));   // v0.9.184 照字級放大、也照看過最寬的那一句估（v0.9.185 那一句記成 100% 的寬、乘回這一級；試字級時照 MSG_TRY 那一種）
      const w0 = msg.style.width; msg.style.width = 'min-content'; const mc = vr(msg); msg.style.width = w0; m.msg.minw = all ? Math.min(MSG_FLOOR, 110 * fsK()) : mc[2] - mc[0];   // 再窄也折不下去的寬（一串不斷行的字、按鍵框）：限得比它窄，字會伸出框外
      if (all) {   // v0.9.227 精簡：框也照「長的那一句」估（一行時的框、折一到三行各多高），不拿這一刻那一句的框當準
        const w = m.msg.wm, cx = m.msg.cx, b = r[3], h = m.msg.h1; m.msg.r = [cx - w / 2, b - h, cx + w / 2, b];
        m.msg.tops = [0, 1, 2].map(i => ({ r: [cx - w / 2, b - h - i * m.msg.lh - (i ? MSG_SLACK : 0), cx + w / 2, b] }));
      }
    }
    for (const el of document.querySelectorAll('#tp-stick, #tp-btns button, #tp-more > button')) if (seen(el) && placed(el)) m.fixed.push({ k: 'placed', r: vr(el), own: true });   // own：玩家自己挪的（v0.9.185 壓到它不算字級擺不下）
    const c = controls(); m.c0 = c;
    m.btnsBox = seen($('tp-btns')) ? vr($('tp-btns')) : null;
    const mf = [...document.querySelectorAll('#tp-more > button')].filter(b => seen(b) && !placed(b));
    if (mf.length) { const gs = getComputedStyle($('tp-more')), b0 = vr(mf[0]); m.more = { codes: mf.map(b => b.dataset.k), n: mf.length, b: Math.max(b0[2] - b0[0], b0[3] - b0[1]), g: parseFloat(gs.columnGap) || parseFloat(gs.gap) || 6, rows: (gs.gridTemplateRows || '').split(' ').filter(Boolean).length || 2 }; }
    m.zone = zoneOf(W, H);
    m.lines = rowLines();
    return m;
  }
  function rowLines() {   // 底下那排（#bottom > .rowline）照子元素的高低分成幾行（具欄一行、囊一行……），回每一行的框；玩家挪過、收著就回 null
    const rl = document.querySelector('#bottom > .rowline'); if (!rl || !seen(rl) || placed(rl)) return null;
    const lines = [];
    for (const b of [...rl.children].flatMap(x => x.classList.contains('rowgrp') ? [...x.children] : [x]).filter(e => seen(e) && !placed(e)).map(vr).filter(b => b[2] - b[0] > 1).sort((a, c) => a[1] - c[1])) {   // v0.9.205 玩家挪過、拉過邊的具欄或囊不在這一排了（另算 m.fixed）
      const L = lines.find(l => Math.min(l[3], b[3]) - Math.max(l[1], b[1]) > (b[3] - b[1]) / 2);
      if (L) { L[0] = Math.min(L[0], b[0]); L[1] = Math.min(L[1], b[1]); L[2] = Math.max(L[2], b[2]); L[3] = Math.max(L[3], b[3]); } else lines.push(b.slice());
    }
    return lines.length ? lines : null;
  }
  // 底下那排整排左右平移多少才讓得開這幾塊（每一行都要讓開擋在它那一條上的鈕）；讓不開回 null。先照 GAP 留空，差一兩點再照 2 點
  function rowDx(m, blocks) {
    if (!m.lines) return 0;
    const bs = blocks.filter(Boolean);
    if (!m.lines.some(l => bs.some(b => area(grow(l, M), b)))) return 0;
    for (const gap of [GAP, 2]) {
      let lo = -Infinity, hi = Infinity, ok = true;
      for (const l of m.lines) {
        const on = bs.filter(b => Math.min(b[3], l[3]) - Math.max(b[1], l[1]) > 1), cx = (l[0] + l[2]) / 2;
        const Lb = Math.max(EDGE, ...on.filter(b => (b[0] + b[2]) / 2 < cx).map(b => b[2] + gap)), Rb = Math.min(m.W - EDGE, ...on.filter(b => (b[0] + b[2]) / 2 >= cx).map(b => b[0] - gap));
        if (l[2] - l[0] > Rb - Lb) { ok = false; break; }
        lo = Math.max(lo, Lb - l[0]); hi = Math.min(hi, Rb - l[2]);
      }
      if (ok && lo <= hi) return lo > 0 ? lo : hi < 0 ? hi : 0;
    }
    return null;
  }
  // 「面前」那一行在兩旁這幾塊之間站得下多寬：回 { w, dx }（版面上的點；整行 90vw 都站得下回 null）。
  // up：折行以後往上長多高也要讓開（v0.9.183：iPhone SE 一代折成兩三行就頂到左上的衣甲，那一段也算進去、連介面一起讓）
  function msgFit(m, blocks, up) {
    if (!m.msg) return null;
    const r = m.msg.r, cx = m.msg.cx, band = [r[1] - 2 - (up || 0), r[3] + 2], ivs = [];
    for (const b of up ? blocks.concat(m.hud.map(o => o.r)) : blocks) if (b && Math.min(b[3], band[1]) > Math.max(b[1], band[0])) ivs.push([b[0], b[2]]);
    ivs.sort((a, b) => a[0] - b[0]);
    const free = []; let x = EDGE; for (const [a, b] of ivs) { if (a - GAP > x) free.push([x, a - GAP]); x = Math.max(x, b + GAP); } if (m.W - EDGE > x) free.push([x, m.W - EDGE]);
    if (!free.length) return { w: MSG_FLOOR, dx: 0 };
    const [L, R] = free.find(f => f[0] <= cx && cx <= f[1]) || free.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a));
    const full = 0.9 * m.W;
    if (cx - full / 2 >= L && cx + full / 2 <= R) return null;
    const half = Math.min(cx - L, R - cx);
    if (2 * half >= MSG_MIN) return { w: 2 * half, dx: 0 };
    const w = Math.max(MSG_FLOOR, R - L); return { w, dx: (L + R) / 2 - cx };
  }
  function msgRect(m, f) {   // 照一行 wm 點寬估：限寬以後折幾行、往上長到哪裡
    if (!m.msg) return null;
    const wm = m.msg.wm, pd = m.msg.pad, lines = f ? Math.ceil((wm - pd) / Math.max(1, (f.w - pd) * MSG_FILL) - 0.02) : 1, w = f ? Math.max(Math.min(wm, f.w), m.msg.minw || 0) : wm, cx = m.msg.cx + (f ? f.dx : 0), b = m.msg.r[3];
    return { r: [cx - w / 2, b - m.msg.h1 - (lines - 1) * m.msg.lh - MSG_SLACK, cx + w / 2, b], lines };   // v0.9.185 頂上多留 MSG_SLACK 點（估的跟實際差一兩點，就擦到上面那排）
  }
  // 一種排法的分數（越小越好）：L = { stick, btns, more, msg（限寬，null 是不限）, rows（底下那兩排的框）, pref（挪動的偏好分）}
  // 回 { s 總分, h 硬分數（壓到、出畫面、蓋到人，不含偏好）, o 看得出來的壓到有幾平方點＋出畫面的 O_OFF 倍（不含蓋到人；要不要收進「⋯」看它）}；
  // tr 是陣列時把每一項記進去（FIT.explain()；方括號裡是 o 的那一份）
  function score(m, L, tr) {
    const { W, H } = m, hard = m.hud.concat(L.rows || m.rows).concat(m.fixed), nm = ['stick', 'btns', 'more'], ctrls = [L.stick, L.btns, L.more];
    let h = 0, o = 0, own = 0, om = 0, soft = L.pref || 0;
    const add = (k, v, see, mine, msg) => { if (see > 0) { o += see; if (mine) own += see; else if (msg) om += see; } if (!(v > 0) && !(see > 0)) return; h += v; if (tr) tr.push(k + ' ' + Math.round(v) + (see > 0 ? ' [' + Math.round(see) + ']' : '')); };
    const hit = (k, a, b, w, mine, msg) => add(k, area(grow(a, M), b) * (w || 1) * W_HARD, deep(a, b), mine, msg);
    const out = (k, r) => add(k + ' off', offOf(r, W, H) * W_OFF, offOf(r, W, H, 0) * O_OFF);
    ctrls.forEach((r, i) => {
      if (!r) return;
      for (const b of hard) hit(nm[i] + '×' + b.k, r, b.r, b.w, b.own);
      for (let j = i + 1; j < ctrls.length; j++) if (ctrls[j]) hit(nm[i] + '×' + nm[j], r, ctrls[j]);
      add(nm[i] + '×zone', area(r, m.zone) * W_ZONE, 0); out(nm[i], r);
    });
    const mr = msgRect(m, L.msg);
    if (mr) {
      for (const b of m.hud.concat(m.fixed)) hit('msg×' + b.k, mr.r, b.r, b.w, b.own, true);
      ctrls.forEach((r, i) => { if (r) hit('msg×' + nm[i], mr.r, r, 1, false, true); });
      add('msg×zone', area(mr.r, m.zone) * W_ZONE, 0); add('msg off', offOf(mr.r, W, H) * W_OFF, offOf(mr.r, W, H, 0) * O_OFF, false, true);
      soft += (mr.lines - 1) * W_LINE + (L.msg ? Math.abs(L.msg.dx) * W_SHIFT : 0);
      if (tr) tr.push('msg ' + mr.r.map(Math.round).join(',') + ' (' + mr.lines + ')');
    }
    return { s: h + soft, h, o, own, om };   // own：o 裡壓到玩家自己挪的那一份；om：「面前」那一行壓到的（不算玩家挪的）
  }
  // 上下挪一塊（搖桿或四顆鈕）：在畫面裡找壓得最少、離原處最近的位置；回挪了幾點（往下為正）
  function slide(r, obs, W, H) {
    const cost = (R) => hardOn(R, obs) * W_HARD + offOf(R, W, H) * W_OFF;
    const c0 = cost(r); if (c0 <= 0) return 0;
    let best = 0, bc = c0;
    const up = r[1] - EDGE, down = H - EDGE - r[3];
    for (let d = 1; d <= Math.max(up, down); d++) for (const dy of [d, -d]) {
      if ((dy > 0 && dy > down) || (dy < 0 && -dy > up)) continue;
      const c = cost(shift(r, 0, dy)) + Math.abs(dy) * W_MOVE;
      if (c < bc - 0.5) { bc = c; best = dy; }
    }
    return best;
  }
  function apply(m, P) {   // P = { stickDy, btnsDy, more: { R, rows } | null, msg, row, fold（收進「⋯」的那幾顆）}
    reset();
    if (P.fold && window.TOUCH && window.TOUCH.fold) window.TOUCH.fold(P.fold);
    if (P.stickDy) { HTML.style.setProperty('--fit-stick-b', r1(m.H - m.c0.stick[3] - P.stickDy) + 'px'); HTML.classList.add('fit-stick'); }
    if (P.btnsDy && m.btnsBox) { HTML.style.setProperty('--fit-btns-b', r1(m.H - m.btnsBox[3] - P.btnsDy) + 'px'); HTML.classList.add('fit-btns'); }
    if (P.more && m.more) {
      HTML.style.setProperty('--fit-more-r', r1(m.W - P.more.R[2]) + 'px'); HTML.style.setProperty('--fit-more-b', r1(m.H - P.more.R[3]) + 'px');
      HTML.style.setProperty('--fit-more-tr', 'repeat(' + P.more.rows + ', ' + r1(m.more.b) + 'px)'); HTML.classList.add('fit-more');
      if (P.more.g != null) { HTML.style.setProperty('--fit-more-gap', r1(P.more.g) + 'px'); HTML.classList.add('fit-gap'); }   // v0.9.185 收窄的間距
    }
    if (P.msg && m.msg) { HTML.style.setProperty('--fit-msg-w', r1(P.msg.w / m.msg.z) + 'px'); HTML.style.setProperty('--fit-msg-dx', r1(P.msg.dx / m.msg.z) + 'px'); HTML.classList.add('fit-msg'); }
    if (P.row) { const rl = document.querySelector('#bottom > .rowline'); if (rl) { HTML.style.setProperty('--fit-row-dx', r1(P.row / zoomOf(rl)) + 'px'); HTML.classList.add('fit-row'); } }
    void HTML.offsetWidth;
  }
  function live(m, P) { const c = controls(); return { stick: c.stick, btns: c.btns, more: c.more, msg: P.msg, rows: rowsNow(), pref: P.pref || 0 }; }

  // 照量到的排一次，還沒套上去：回 { base, P0, L0, s0, bestP, bestS, bestL }（v0.9.185 從 run 拆出來，試字級時也用）
  function plan(m) {
    const { W, H } = m, c0 = m.c0; S.tried = null;
    const baseL = { stick: c0.stick, btns: c0.btns, more: c0.more, msg: null };
    const base = score(m, baseL).s;
    // 原本的排法只限寬「面前」（中心不動）也算原本的
    const f0 = msgFit(m, [c0.stick, c0.btns, c0.more].concat(m.fixed.map(o => o.r)));
    const P0 = { msg: f0 && !f0.dx ? f0 : null }, L0 = Object.assign({}, baseL, { msg: P0.msg }), s0 = score(m, L0).s;
    let bestP = P0, bestS = Math.min(base, s0), bestL = null;
    if (s0 > 0.5) {
      // 一、搖桿、四顆鈕：只讓硬的東西（介面、底下那兩排、玩家挪過的鈕）
      const hard = m.hud.concat(m.rows).concat(m.fixed);
      const stickDy = c0.stick ? slide(c0.stick, hard.concat(c0.btns ? [{ r: c0.btns }] : []), W, H) : 0, stickR = c0.stick ? shift(c0.stick, 0, stickDy) : null;
      const btnsDy = c0.btns ? slide(c0.btns, hard.concat(stickR ? [{ r: stickR }] : []), W, H) : 0, btnsR = c0.btns ? shift(c0.btns, 0, btnsDy) : null;
      const movePref = (Math.abs(stickDy) + Math.abs(btnsDy)) * W_MOVE;
      // 二、情境小鈕：n 顆的候選排法（預設那一種跟著四顆鈕挪）
      const gen = (n, withDef) => {
        const cands = [];
        if (withDef && c0.more) cands.push({ R: shift(c0.more, 0, btnsDy), rows: m.more.rows, pref: 0, def: true });
        if (m.more && btnsR && n > 0) {
          const { b, g } = m.more, gap0 = Math.max(GAP, c0.btns[0] - c0.more[2]);
          for (let r = 1; r <= Math.min(5, n); r++) for (const gg of (g > GAP_TIGHT ? [g, GAP_TIGHT] : [g])) {   // v0.9.185 另試間距收窄的（多算 W_TIGHT）
            const cols = Math.ceil(n / r), w = cols * b + (cols - 1) * gg, h = r * b + (r - 1) * gg, rp = Math.abs(r - m.more.rows) * W_ROWS + (gg < g ? W_TIGHT : 0), G = gg < g ? gg : null;
            const xr = btnsR[0] - gap0, bots = new Set([btnsR[3]]);
            const tight = new Set();   // 只隔 2 點的那一種：空間差一兩點才用（多算 W_TIGHT）
            for (const o of m.rows.concat(m.msg ? m.msg.tops || [{ r: m.msg.r }] : [])) if (Math.min(o.r[2], xr) > Math.max(o.r[0], xr - w) && o.r[1] - GAP < btnsR[3]) { bots.add(o.r[1] - GAP); tight.add(o.r[1] - 2); }
            const once = m.msg && m.msg.tops ? LIFT_ONCE : 0;
            for (const yb of bots) cands.push({ R: [xr - w, yb - h, xr, yb], rows: r, pref: rp + (btnsR[3] - yb) * W_LIFT + (yb < btnsR[3] - 1 ? once : 0), kind: 'L', g: G });
            for (const yb of tight) if (!bots.has(yb)) cands.push({ R: [xr - w, yb - h, xr, yb], rows: r, pref: rp + (btnsR[3] - yb) * W_LIFT + W_TIGHT + once, kind: 'L', g: G });
            cands.push({ R: [btnsR[2] - w, btnsR[1] - gap0 - h, btnsR[2], btnsR[1] - gap0], rows: r, pref: rp + W_ABOVE, kind: 'A', g: G });
          }
        }
        const inside = cands.filter(cd => cd.def || !cd.R || offOf(cd.R, W, H, 0) <= 0);   // 伸出畫面的排法不用：出去的那幾顆點不到（v0.9.183）
        if (!inside.length) inside.push({ R: null, rows: 0, pref: 0, def: true });
        return inside;
      };
      const pick = (cands, fold) => {   // 挑分數最低的一種（收進「⋯」的那一輪先比壓到多少、再比總分）
        let best = null;
        for (const cd of cands) {
          const blocks = [stickR, btnsR, cd.R].concat(m.fixed.map(o => o.r));
          const reach = cd.R ? Math.max(0, Math.min(cd.R[2], W / 2) - cd.R[0]) * (cd.R[3] - cd.R[1]) * W_REACH : 0;
          const dxr = rowDx(m, blocks) || 0;   // 底下那排讓得開就一起算（平移了的那幾排當障礙）
          const rows = dxr ? m.rows.map(o => (o.k === '#bars' ? o : { k: o.k, r: shift(o.r, dxr, 0) })) : m.rows;
          const tried = new Set();
          for (const up of UPS) {   // 「面前」那一行：照原本那一條讓開兩旁，或連它折行以後往上長的那一段也讓開
            const f = msgFit(m, blocks, up * (m.msg ? m.msg.lh : 0)), fk = f ? Math.round(f.w) + ',' + Math.round(f.dx) : '-';
            if (tried.has(fk)) continue; tried.add(fk);
            const L = { stick: stickR, btns: btnsR, more: cd.R, msg: f, rows, pref: movePref + cd.pref + reach + Math.abs(dxr) * W_SHIFT }, sc = score(m, L);
            const better = !best || (fold ? sc.o < best.o - 0.5 || (sc.o <= best.o + 0.5 && sc.s < best.s - 0.5) : sc.s < best.s - 0.5);
            if (better) best = { s: sc.s, h: sc.h, o: sc.o, L, P: { stickDy, btnsDy, more: cd.def && !btnsDy ? null : (cd.R ? { R: cd.R, rows: cd.rows, kind: cd.kind || 'def', g: cd.g == null ? null : cd.g } : null), msg: f, pref: L.pref, fold, row: dxr || 0 } };
          }
        }
        return best;
      };
      let pk = pick(gen(m.more ? m.more.n : 0, true), null);
      // 三、怎麼排都還壓到東西（只算看得出來的壓到、出畫面；離人近不算）：把露著的不常用情境鈕（兩顆以上）收進一顆「⋯」再排一次（v0.9.183 使用者選乙）。
      //     收了以後壓到的少一成以上（FOLD_GAIN）才收：多半是全排開（iPhone SE 一代、直拿的 SE）；Flip 6 外螢幕那種整個介面都放不下的，收了也只少一點
      const rare = m.more && window.TOUCH && window.TOUCH.RARE ? m.more.codes.filter(k => window.TOUCH.RARE.indexOf(k) >= 0) : [];
      if (pk && pk.o > 0.5 && rare.length >= 2) {
        const pf = pick(gen(m.more.n - rare.length + 1, false), rare);
        S.tried = { o: r1(pk.o), fo: pf ? r1(pf.o) : null };
        if (pf && pf.o <= Math.max(0.5, pk.o * FOLD_GAIN)) pk = pf;
      } else S.tried = null;
      if (pk && pk.s < bestS - 0.5) { bestS = pk.s; bestL = pk.L; bestP = pk.P; }
    }
    return { base, P0, L0, s0, bestP, bestS, bestL };
  }
  // v0.9.227 精簡介面（手機預設）不畫囊與具欄的空格：排鈕時照「格子全露著」量（html.fit-all），囊慢慢裝滿時搖桿與鈕都不換位置；排完再照真正露著的格子把「面前」那一行擺一次
  const slim = () => HTML.classList.contains('hud2') && !HTML.classList.contains('layedit');
  function full(fn) { const on = slim(), rl = document.querySelector('#bottom > .rowline'); if (rl && rl.style.maxWidth) rl.style.maxWidth = ''; if (on) HTML.classList.add('fit-all'); try { return fn(); } finally { if (on) HTML.classList.remove('fit-all'); } }
  function refitMsg() {
    HTML.classList.remove('fit-msg'); HTML.style.removeProperty('--fit-msg-w'); HTML.style.removeProperty('--fit-msg-dx'); balanceBag(); void HTML.offsetWidth;
    // 格子少了，具欄與囊會併成一行；併起來那一行太寬、碰到搖桿或鈕（Z Fold 外螢幕的英文）就照「格子全露著」那時的寬折回兩行
    const rl = document.querySelector('#bottom > .rowline'); if (rl) rl.style.maxWidth = '';
    let m = measure(); const cs = [m.c0.stick, m.c0.btns, m.c0.more].filter(Boolean);
    if (rl && S.rowW && m.rows.some(o => cs.some(c => deep(o.r, c)))) { rl.style.maxWidth = Math.ceil(S.rowW / zoomOf(rl) + 2) + 'px'; balanceBag(); void HTML.offsetWidth; m = measure(); }
    if (!m.msg) return null;
    const c = m.c0, blocks = [c.stick, c.btns, c.more].concat(m.fixed.map(o => o.r)); let best = null;
    for (const up of UPS) { const f = msgFit(m, blocks, up * m.msg.lh), s = score(m, { stick: c.stick, btns: c.btns, more: c.more, msg: f, rows: m.rows }).s; if (!best || s < best.s - 0.5) best = { s, f }; }
    if (best && best.f) { HTML.style.setProperty('--fit-msg-w', r1(best.f.w / m.msg.z) + 'px'); HTML.style.setProperty('--fit-msg-dx', r1(best.f.dx / m.msg.z) + 'px'); HTML.classList.add('fit-msg'); }
    void HTML.offsetWidth; const el = $('msg'), ar = vr(el); let real = 0;   // 擺好以後照實際的框再看一次：還壓到（字級放大、句子長）就跟平常一樣，把四周的介面降一級
    if (seen(el)) for (const o of m.hud.concat([c.stick, c.btns, c.more].filter(Boolean).map(r => ({ r })))) real += deep(ar, o.r);
    if (!S.hold && real > 0.5) {
      if ((S.msgNow || 0) > longest() + 1) { if (S.msgNow > S.msgWide + 1) { S.msgWide = S.msgNow; schedule(); } }   // 少見的長句子（船、魔王那種）真的壓到了才照它重排
      else if (lower()) schedule();
    }
    return best ? best.f : null;
  }
  function run() { S.pending = false; full(() => { runAll(); const L = rowLines(); S.rowW = L ? Math.max(...L.map(l => l[2] - l[0])) : 0; }); if (slim() && ready()) { const f = refitMsg(); if (S.last) S.last.slimMsg = f ? { w: Math.round(f.w), dx: Math.round(f.dx) } : null; } }
  function runAll() {
    if (!window.TOUCH || !window.TOUCH.pref || !window.TOUCH.pref()) { capOff(); return; }   // v0.9.185 觸控關著（用鍵盤、手柄）：字級不封頂。暫停、開面板時觸控鈕只是收起來，封頂照舊（面板底下的介面不跳回大字）
    if (!ready()) return;
    if (!S.hold) capCheck();
    reset(); balanceBag(); void HTML.offsetWidth;
    const m = measure(), { W } = m, pl = plan(m), { base, P0, s0 } = pl;
    let { bestP, bestL } = pl;
    // v0.9.227 精簡：上次的排法照新量到的看，沒有真的壓到東西、分數也沒差多少（或只差幾點），就留在原處——天氣的圖示高一點、句子高一點，不為這種事挪鈕
    const at = [Math.round(W), Math.round(m.H), lang(), fsK(), m.more ? m.more.codes.join() : ''].join('|'), q = S.stay && S.stay.at === at && S.stay.P;
    if (slim() && q && bestL && !q.fold && !bestP.fold && bestP !== P0) {
      const c = m.c0, L = { stick: c.stick && shift(c.stick, 0, q.stickDy || 0), btns: c.btns && shift(c.btns, 0, q.btnsDy || 0), more: q.more ? q.more.R : c.more, msg: q.msg, rows: q.row ? m.rows.map(o => (o.k === '#bars' ? o : { k: o.k, r: shift(o.r, q.row, 0) })) : m.rows, pref: q.pref || 0 };
      const a = score(m, L), b = score(m, bestL), zone = (l) => [l.stick, l.btns, l.more].reduce((n, r) => n + (r ? area(r, m.zone) : 0), 0);
      const near = q.more && bestP.more && ['rows', 'g', 'kind'].every(k => q.more[k] === bestP.more[k]) && q.stickDy === bestP.stickDy && q.btnsDy === bestP.btnsDy && q.more.R.every((v, i) => Math.abs(v - bestP.more.R[i]) <= STAY);
      if (a.o <= Math.max(0.5, b.o) && zone(L) <= zone(bestL) + 1 && (near || a.s - a.h <= b.s + STAY)) { bestL = L; bestP = q; }
    }
    apply(m, bestP);
    // 四、挪過還壓到底下那排（具欄、囊）：整排左右平移到搖桿與鈕之間；站不下或沒比較好就不挪
    if (bestL) {
      const rl = document.querySelector('#bottom > .rowline'), L1 = live(m, bestP), s1 = score(m, L1).s;
      if (rl && seen(rl) && !placed(rl)) {
        const rr = vr(rl), band = [rr[1], rr[3]], ctr = [L1.stick, L1.btns, L1.more].filter(Boolean).filter(b => Math.min(b[3], band[1]) > Math.max(b[1], band[0]) + 1);
        const hit = ctr.some(b => area(grow(rr, M), b));
        if (hit) {
          const cx = (rr[0] + rr[2]) / 2, lefts = ctr.filter(b => (b[0] + b[2]) / 2 < cx), rights = ctr.filter(b => (b[0] + b[2]) / 2 >= cx);
          const Lb = Math.max(EDGE, ...lefts.map(b => b[2] + GAP)), Rb = Math.min(W - EDGE, ...rights.map(b => b[0] - GAP));
          if (rr[2] - rr[0] <= Rb - Lb) {
            const dx = rr[0] < Lb ? Lb - rr[0] : rr[2] > Rb ? Rb - rr[2] : 0;
            if (dx) {
              const P2 = Object.assign({}, bestP, { row: dx }); apply(m, P2); const s2 = score(m, live(m, P2)).s; S.botTry = { s1: r1(s1), s2: r1(s2), dx: Math.round(dx) };
              if (s2 < s1 - 0.5) bestP = P2; else apply(m, bestP);
            }
          }
        }
      }
      // 排完照實際量到的再算一次：沒比原本好就回到原本的排法
      const sF = score(m, live(m, bestP)).s;
      if (sF >= s0 - 0.5) { bestP = P0; apply(m, bestP); }
    }
    S.stay = { at, P: bestP };
    const tr = [], fin = score(m, live(m, bestP), tr); S.trace = tr;
    S.last = { W: Math.round(W), H: Math.round(m.H), base: r1(base), score: r1(fin.s), hard: r1(fin.h), hit: r1(fin.o), stick: bestP.stickDy || 0, btns: bestP.btnsDy || 0, more: bestP.more ? { kind: bestP.more.kind, rows: bestP.more.rows, gap: bestP.more.g == null ? null : bestP.more.g } : null,
      msg: bestP.msg ? { w: Math.round(bestP.msg.w), dx: Math.round(bestP.msg.dx) } : null, row: bestP.row ? Math.round(bestP.row) : 0, fold: bestP.fold ? bestP.fold.slice() : null, tried: S.tried,
      cap: window.XIEYI_TEXT && XIEYI_TEXT.cap ? XIEYI_TEXT.cap() : null, capTry: S.capTry };
    // 五、v0.9.185 真的排完還壓到（不算玩家自己挪的鈕）：畫面四周的介面再降一級、重排；不往回升
    const longMsg = m.msg && m.msg.wm > Math.max(...(MSG_TRY[lang()] || MSG_TRY[''])) * fsK() + 1;   // 鼎、灶那種帶一段說明的長句：降一級也擺不下，不為它降
    let real = 0;   // 「面前」實際的框（估的行數可能少一行）壓到介面、觸控鈕的
    const el = $('msg'); if (m.msg && !longMsg && seen(el)) { const ar = vr(el), L2 = live(m, bestP); for (const b of m.hud) real += deep(ar, b.r); for (const c of [L2.stick, L2.btns, L2.more]) if (c) real += deep(ar, c); }
    S.last.msgHit = r1(real);
    if (!S.hold && (fin.o - fin.own - (longMsg ? fin.om : 0) > 0.5 || real > 0.5) && lower()) { S.last.lowered = true; (S.lowLog = S.lowLog || []).push({ o: r1(fin.o), om: r1(fin.om), real: r1(real), tr: tr.slice(), more: m.more ? m.more.codes.join() : '', msg: ($('msg') || {}).textContent }); schedule(); }
  }
  // ---------- v0.9.185 字級封頂（使用者選乙） ----------
  let worstMsg = 0;   // 試字級時「面前」當它多寬（MSG_TRY 的一種；0 是照常估）
  const lang = () => (window.EN && window.EN.lang) || '', longest = () => SLIM_LONG[lang()] || SLIM_LONG[''];
  function capKey() {   // 換了這幾樣才重試：畫面大小、方向、語言、選的字級、玩家挪過的鈕、具欄與囊幾格、在紙的哪一面（第二章下到紙背，狀態列多一段，右上那一列整個往下挪）
    const [W, H] = viewSize(), q = (s) => document.querySelectorAll(s).length, g = window.XIEYI && window.XIEYI.game, under = g && typeof g.under === 'function' && g.under() ? 1 : 0;
    const lay = [...document.querySelectorAll('[data-lay]')].map(e => (e.id || e.dataset.k || e.className) + (e.style.position === 'fixed' ? '@' + e.style.left + ',' + e.style.top : '') + (e.style.scale || '') + (e.classList.contains('lay-hide') ? '-' : '') + (e.style.getPropertyValue('--lay-w') || '') + (e.style.getPropertyValue('--lay-h') || '')).join(',');   // v0.9.205 拉過邊的寬高也算
    return [Math.round(W), Math.round(H), HTML.classList.contains('rot') ? 1 : 0, lang(), window.XIEYI_TEXT ? XIEYI_TEXT.pref() : 100, q('#bagbar .slot'), q('#toolbar .slot'), lay, under, HTML.classList.contains('hud2') ? 1 : 0].join('|');   // v0.9.200 精簡介面：四周的介面變小，字級可能放得大一級
  }
  // 這一級擺不擺得下：照現在這幾顆情境小鈕排一次，再把藏著的（不算玩家在調整介面收起來的）全露出來排一次（十一顆全亮），「面前」照 MSG_TRY 每一種都試；
  // 回看得出來的壓到（不算玩家自己挪的）。鈕少的時候排版器會把「面前」排寬、往上長到衣甲那排，不比十一顆全亮好擺，所以兩種都要試。同一個工作裡做完，畫面不會閃
  function worst() {
    const hid = [...document.querySelectorAll('#tp-more > button.off')].filter(b => b.dataset.k && b.dataset.k !== 'Fold');
    let o = 0, shown = false;
    const each = () => { for (const w of (MSG_TRY[lang()] || MSG_TRY[''])) { worstMsg = w; const m = measure(), pl = plan(m), sc = score(m, pl.bestL || pl.L0); o = Math.max(o, sc.o - sc.own); if (o > 0.5) return; } };
    try {
      reset(); balanceBag(); void HTML.offsetWidth; each();
      if (o <= 0.5 && hid.length) { for (const b of hid) b.classList.remove('off'); shown = true; reset(); void HTML.offsetWidth; each(); }
    } finally { worstMsg = 0; if (shown) for (const b of hid) b.classList.add('off'); reset(); }
    return o;
  }
  function capCheck() {   // 換了畫面、語言、字級：從選的那一級往下試，最壞的情形擺得下就停在那一級
    const T = window.XIEYI_TEXT; if (!T || !T.hud) return;
    const key = capKey(); if (key === S.capKey) return; S.capKey = key;
    const want = T.pref(); if (want <= 100) { T.hud(null); S.capTry = null; return; }
    const tries = T.SIZES.filter(v => v <= want && v >= 100).sort((a, b) => b - a), log = []; let got = 100;   // v0.9.189：80、90 是玩家選的縮小，封頂只試到 100
    for (const v of tries) { T.hud(v === want ? null : v); const o = worst(); log.push(v + ':' + Math.round(o)); if (o <= 0.5) { got = v; break; } }
    T.hud(got === want ? null : got); S.capTry = log;
  }
  function lower() {   // 畫面四周的介面降一級（到 100 為止）；降了回 true
    const T = window.XIEYI_TEXT; if (!T || !T.hud || !T.hudScale) return false;
    const now = Math.round(T.hudScale() * 100), next = T.SIZES.filter(v => v < now && v >= 100).pop();   // v0.9.189：降到 100 為止
    if (!next) return false;
    T.hud(next >= T.pref() ? null : next); return true;
  }
  function capOff() { if (!S.capKey) return; S.capKey = ''; S.capTry = null; if (window.XIEYI_TEXT && XIEYI_TEXT.hud) XIEYI_TEXT.hud(null); }
  // 暫停面板裡換了字級：觸控鈕這時收著量不到，暫時露出來重試一次（同一個工作裡收回，畫面不會閃），暫停面板那一句當場就對；回到遊戲再照常排
  function recheck() {
    if (!window.TOUCH || !window.TOUCH.pref || !window.TOUCH.pref()) { capOff(); return; }
    const pad = $('touchpad'); if (!pad) return;
    const hid = pad.classList.contains('hidden'); if (hid) pad.classList.remove('hidden');
    try { if (ready()) { S.capKey = ''; full(capCheck); } } finally { if (hid) pad.classList.add('hidden'); reset(); }
    schedule();
  }
  const explain = () => (S.trace || []).slice();   // 除錯用：現在這個排法每一項扣了幾分（「面前」那一行照估的框；冒煙測試沒過時印出來看）
  function schedule() { if (S.pending) return; S.pending = true; requestAnimationFrame(() => requestAnimationFrame(run)); }
  function sig() {   // 便宜的指紋：變了才重排（TOUCH.tick 每 0.15 息問一次）
    const [W, H] = viewSize(), pad = $('touchpad'), q = (s) => document.querySelectorAll(s).length, vis = (id) => (seen($(id)) ? 1 : 0);
    const lay = [...document.querySelectorAll('[data-lay]')].map(e => (e.id || e.dataset.k || e.className) + (e.style.position === 'fixed' ? '@' + e.style.left + ',' + e.style.top : '') + (e.style.scale || '') + (e.style.getPropertyValue('--lay-w') || '') + (e.style.getPropertyValue('--lay-h') || '')).join(',');
    return [Math.round(W), Math.round(H), HTML.classList.contains('rot') ? 1 : 0, (window.EN && window.EN.lang) || '', pad && pad.classList.contains('hidden') ? 0 : 1, pad && pad.classList.contains('gazing') ? 1 : 0,
      HTML.classList.contains('layedit') ? 1 : 0, [...document.querySelectorAll('#tp-more > button:not(.off)')].map(b => b.dataset.k).filter(k => k !== 'Fold').join(','), q('#bagbar .slot'), q('#toolbar .slot'), vis('bars'), vis('bars-top'), vis('debuffs'), vis('hold'), q('#companions > *'),
      EXTRA.map(x => (seen(document.querySelector(x)) ? 1 : 0)).join(''), lay, fsK(), Math.round((S.msgWide || 0) / 24), trBottom(), HTML.classList.contains('hud2') ? 1 : 0, slim() ? rowsTop() + (rowsHit() ? '!' : '') + (msgHits() ? '?' : '') : 0].join('|');   // v0.9.227 精簡時底下那兩排現在多高（格子多了折成兩行，「面前」那一行跟著抬）   // v0.9.200 精簡介面開關（攤開那一塊不算：攤開只是暫時浮在上面）   // v0.9.184 字級、看過最寬的「面前」（每寬 24 點重排一次）、右上那一列的底（v0.9.185）
  }
  const fsK = () => (window.XIEYI_TEXT && window.XIEYI_TEXT.hudScale ? window.XIEYI_TEXT.hudScale() : 1);   // v0.9.184 字級（1、1.15、1.3）；v0.9.185 起是畫面四周的介面那一級（封頂了照封頂的）
  // v0.9.184 「面前」這一句不折行有多寬：字變了才量一次，記下看過最寬的（換語言、換字級重記）。v0.9.183 只照一行 MSG_DESIGN 點估，
  // 排完那一句變長（例如「石・E 取石（鎬更快）・F 放「木」」）就多折一行、往上蓋到衣甲；看過更寬的就重排一次，之後照它估
  function msgSeen() {   // v0.9.185 記成 100% 時的寬（量到的除以這一級），換字級、封頂不必重記
    const el = $('msg'); if (!seen(el)) return;
    const key = lang() + (slim() ? '|1' : ''); if (key !== S.msgKey) { S.msgKey = key; S.msgWide = slim() ? longest() : 0; S.msgText = null; }   // v0.9.227 精簡：一開始就照長的那種句子排（longest()），之後不為句子長短挪鈕——原本頭一回走到樹林、句子一長，鈕就跳一次
    const k = fsK() || 1, t = el.textContent; if (t + '|' + k === S.msgText) return; S.msgText = t + '|' + k; if (!t.trim()) return;
    const w0 = el.style.width, m0 = el.style.maxWidth; el.style.maxWidth = 'none'; el.style.width = 'max-content'; const r = vr(el); el.style.width = w0; el.style.maxWidth = m0;
    const w = Math.min(0.9 * viewSize()[0], r[2] - r[0]) / k; S.msgNow = w; if (!slim() && w > S.msgWide + 1) S.msgWide = w;
  }
  // v0.10.102（第二章那條線先有，v0.9.185 帶到第一章）右上那一列（狀態列、珠、魂環、膽氣、暫停那排鈕）的底，每 8 點一格：狀態列折成兩行（英文、字放大）整列往下挪，壓到排好的情境鈕；原本指紋裡沒有介面的位置，不會重排
  const trBottom = () => { const t = $('topright'); return seen(t) ? Math.round(vr(t)[3] / 8) : 0; };
  const rowsTop = () => { const rl = document.querySelector('#bottom > .rowline'); return seen(rl) ? Math.round(vr(rl)[1] / 6) : 0; };
  const rowsHit = () => { const rs = ROWS.slice(1).map(q => document.querySelector(q)).filter(e => seen(e) && !placed(e)).map(vr), cs = [$('tp-stick'), $('tp-btns')].filter(e => seen(e)).map(vr); return rs.some(a => cs.some(c => deep(a, c))); };   // 格子一多，那一行長到碰到搖桿或鈕：重排
  const msgHits = () => { const el = $('msg'); if (!seen(el) || placed(el)) return false; const a = vr(el); return ['#wornwrap', '#vitals', '#btn-next', '#tp-stick', '#tp-btns'].some(q => { const e = document.querySelector(q); return seen(e) && deep(a, vr(e)) > 0; }); };   // 「面前」換了一句長的、往上長到碰到別的：也重排一次
  function check() { msgSeen(); const s = sig(); if (s !== S.sig) { S.sig = s; schedule(); } }
  window.addEventListener('resize', schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  const EXTRA = [];
  function hud(sel) { if (sel && HUD.indexOf(sel) < 0) { HUD.push(sel); EXTRA.push(sel); S.sig = ''; } }   // 別的檔（例如第二章）加的介面也要讓開：登記選擇器，露出來、收起來都重排
  window.FIT = { run, schedule, check, reset, hud, get last() { return S.last; }, get botTry() { return S.botTry; }, explain, recheck, get capTry() { return S.capTry; }, get lowLog() { return S.lowLog; }, hold: (on) => { S.hold = !!on; } };   // hold：冒煙測試、除錯用，不試字級、不降級
})();

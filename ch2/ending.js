// 第二章（v0.10.16）：三種結局的畫面——翻、斷、透（docs/DAILY.md〈一百三十一〉三、〈一百六十四〉、〈一百七十〉）。
// 使用者定：結局做「透」「斷」兩個，「翻」只演畫面、演完回到后土拉繩之前（v0.10.39；v0.10.45 起是回到立冬前三天）；斷之後從若木的根爬上去；透之後紙背從此有淡天光。
// 跟 descent.js 一樣是一張蓋在遊戲上的畫布、遊戲停著；Esc、Enter、空白（手柄任一鍵）跳過。畫在 1920×1080 的座標上、照畫面蓋滿縮放。
// 美術（使用者：「美術需要優化」）：紙用遊戲的紙紋（renderer.makePaper），紙面上是這一局真的地圖——地縫四周的字，地上一張、紙背一張，開演時先畫好；
// 繩、根、地層用毛筆的筆觸；夜色裡有墨雲與浮塵；整張蓋一層紙紋顆粒與暗角；結尾大字配朱印。
// 畫布上只畫字形（地上的字永遠是漢字，簡體照 I18N.t()）；字幕與大字用頁面上的字：英日照 tr()、簡體由 i18n 的 MutationObserver 轉。
// play(g, kind, swap, done)：swap 在換場那一刻改遊戲的狀態（翻：回到立冬前三天；斷：爬回地上；透：記下結局），done 在演完或跳過以後。
(function (root) {
  'use strict';
  const FONT = '"LXGW WenKai TC", "BiauKai", "Kaiti TC", "KaiTi", "Noto Serif TC", "Noto Serif CJK TC", serif', W = 1920, H = 1080;
  const T_ = (zh, en, ja) => (root.tr ? root.tr(zh, en, ja) : zh), L = (s) => (root.I18N ? root.I18N.t(s) : s);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, eOut = (v) => { v = clamp(v); return 1 - Math.pow(1 - v, 3); };
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const win = (t, a, b, f) => { f = f || 0.5; return ease(Math.min((t - a) / f, (b - t) / f)); };   // 一段時間裡淡入、停著、淡出
  const hash = (x, y, k) => { let h = Math.imul(x * 374761393 + y * 668265263 + k * 2147483647, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return (h ^ (h >>> 16)) >>> 0; };
  const rnd = (x, y, k) => (hash(x, y, k) & 65535) / 65535;
  const PAPER = '#efe5cf', BLACK = '#0c0b0a', INK = '#2a2420', GOLD = '242,217,138', AMBER = '246,184,78', SKY = '214,226,238', RED = '#b4392a';
  let dc = null;   // 正在畫的那一張

  // ---------- 字形（照 descent.js：字下墊一層滲墨或光暈） ----------
  const atlas = new Map();
  function glyph(ch, color, glow) {
    const key = ch + color + (glow || ''); let c = atlas.get(key); if (c) return c;
    const S = 160; c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    x.font = Math.round(128 * 0.72) + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (glow) { x.fillStyle = glow; x.filter = 'blur(9px)'; x.globalAlpha = 0.9; x.fillText(ch, S / 2, S / 2 + 4); x.fillText(ch, S / 2, S / 2 + 4); x.filter = 'blur(2px)'; x.globalAlpha = 0.6; x.fillText(ch, S / 2, S / 2 + 4); }
    else { x.fillStyle = color; x.filter = 'blur(3px)'; x.globalAlpha = 0.4; x.fillText(ch, S / 2, S / 2 + 4); }
    x.filter = 'none'; x.globalAlpha = 1; x.fillStyle = color; x.fillText(ch, S / 2, S / 2 + 4);
    atlas.set(key, c); return c;
  }
  function put(ch, color, px, py, size, rot, alpha, glow, ctx) {   // 一個字（size 是字高，跟著當下的座標）
    const c = ctx || dc; if (alpha <= 0.004) return; c.save(); c.translate(px, py); if (rot) c.rotate(rot); c.globalAlpha *= Math.min(1, alpha);
    const k = size * 1.3 * 160 / 128; c.drawImage(glyph(L(ch), color, glow), -k / 2, -k / 2, k, k); c.restore();
  }
  function word(s, color, px, py, size, alpha, glow) { const n = [...s]; n.forEach((ch, i) => put(ch, color, px + (i - (n.length - 1) / 2) * size * 0.98, py, size, 0, alpha, glow)); }   // 兩個字的名字橫著排
  function bloom(px, py, r, rgb, a, ctx) { const c = ctx || dc; if (a <= 0.003 || r <= 0) return; const gr = c.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.35, 'rgba(' + rgb + ',0.45)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); c.save(); c.globalAlpha *= Math.min(1, a); c.fillStyle = gr; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); c.restore(); }

  // ---------- 筆觸：一條中線照寬度兩邊撐開，頭尾收尖，再壓幾道飛白 ----------
  function brush(pts, w, color, alpha, seed, dry) {
    if (pts.length < 2 || alpha <= 0.003) return; const n = pts.length, A = [], B = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, u = i / (n - 1);
      const ww = w * Math.pow(Math.sin(Math.PI * clamp(u * 0.92 + 0.04)), 0.45) * (0.85 + 0.3 * rnd(i, seed, 61)) / 2;
      A.push([pts[i][0] - dy / d * ww, pts[i][1] + dx / d * ww]); B.push([pts[i][0] + dy / d * ww, pts[i][1] - dx / d * ww]);
    }
    dc.save(); dc.globalAlpha *= alpha; dc.fillStyle = color; dc.beginPath(); dc.moveTo(A[0][0], A[0][1]);
    for (let i = 1; i < n; i++) dc.lineTo(A[i][0], A[i][1]); for (let i = n - 1; i >= 0; i--) dc.lineTo(B[i][0], B[i][1]); dc.closePath(); dc.fill();
    if (dry) { dc.strokeStyle = dry; dc.lineCap = 'round'; dc.lineWidth = Math.max(1, w * 0.06); for (let k = 0; k < 3; k++) { const off = (rnd(k, seed, 62) - 0.5) * 0.7, s0 = Math.floor(n * (0.2 + 0.5 * rnd(k, seed, 63))); dc.globalAlpha = alpha * 0.35; dc.beginPath(); for (let i = s0; i < n; i++) { const x = lerp(A[i][0], B[i][0], 0.5 + off), y = lerp(A[i][1], B[i][1], 0.5 + off); if (i === s0) dc.moveTo(x, y); else dc.lineTo(x, y); } dc.stroke(); } }
    dc.restore();
  }
  const curve = (a, b, c, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return [s * s * a[0] + 2 * s * t * b[0] + t * t * c[0], s * s * a[1] + 2 * s * t * b[1] + t * t * c[1]]; });   // 二次曲線取點
  function rope(a, b, sag, k, seed, glow) {   // 地維：麻搓的繩，赭色、一節一節擰著；繃緊時發亮
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag], pts = curve(a, m, b, 24);
    if (glow > 0) { dc.save(); dc.globalAlpha *= glow * k; dc.strokeStyle = 'rgba(' + GOLD + ',0.55)'; dc.lineWidth = 16; dc.filter = 'blur(6px)'; dc.beginPath(); pts.forEach((p, i) => i ? dc.lineTo(p[0], p[1]) : dc.moveTo(p[0], p[1])); dc.stroke(); dc.restore(); }
    brush(pts, 11, '#b8925a', k, seed, 'rgba(60,40,20,0.9)');
    dc.save(); dc.globalAlpha *= 0.55 * k; dc.strokeStyle = '#5a4026'; dc.lineWidth = 1.6;   // 擰的紋
    for (let i = 2; i < pts.length - 2; i++) { const [x, y] = pts[i], [x2, y2] = pts[i + 1], dx = x2 - x, dy = y2 - y, d = Math.hypot(dx, dy) || 1; dc.beginPath(); dc.moveTo(x - dy / d * 4, y + dx / d * 4); dc.lineTo(x + dx * 0.6 + dy / d * 4, y + dy * 0.6 - dx / d * 4); dc.stroke(); }
    dc.restore();
  }

  // ---------- 底：夜裡的墨雲、浮塵；蓋在最上面的紙紋顆粒與暗角 ----------
  const CLOUDS = Array.from({ length: 8 }, (_, i) => ({ x: rnd(i, 1, 41) * W, y: rnd(i, 2, 41) * H, r: 320 + rnd(i, 3, 41) * 420, a: 0.05 + rnd(i, 4, 41) * 0.08, v: (rnd(i, 5, 41) - 0.5) * 14 }));
  const MOTES = Array.from({ length: 70 }, (_, i) => ({ x: rnd(i, 1, 42) * W, y: rnd(i, 2, 42) * H, s: 1 + rnd(i, 3, 42) * 2.4, v: 6 + rnd(i, 4, 42) * 16, p: rnd(i, 5, 42) * 6.28 }));
  function night(t, motes) {
    dc.fillStyle = '#050507'; dc.fillRect(0, 0, W, H);
    for (const c of CLOUDS) bloom(((c.x + c.v * t) % W + W) % W, c.y, c.r, '40,36,32', c.a);
    if (motes) { dc.fillStyle = 'rgb(' + GOLD + ')'; for (const m of MOTES) { const y = ((m.y - m.v * t) % H + H) % H, x = m.x + 12 * Math.sin(t * 0.6 + m.p); dc.globalAlpha = motes * (0.25 + 0.25 * Math.sin(t * 1.3 + m.p)); dc.beginPath(); dc.arc(x, y, m.s, 0, 7); dc.fill(); } }
    dc.globalAlpha = 1;
  }
  let GRAIN = null;
  function grain(k) {   // 紙紋顆粒＋暗角，最後蓋一層
    if (!GRAIN) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), im = x.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { const v = rnd(i, 3, 44) < 0.5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = rnd(i, 4, 44) * 40; } x.putImageData(im, 0, 0); GRAIN = c; }
    dc.save(); dc.globalAlpha = 0.5 * k; dc.fillStyle = dc.createPattern(GRAIN, 'repeat'); dc.fillRect(0, 0, W, H); dc.restore();
    const v = dc.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,' + (0.55 * k) + ')'); dc.fillStyle = v; dc.fillRect(0, 0, W, H);
  }

  // ---------- 紙的兩面：開演時把這一局地縫四周的字畫進去（地上一張、紙背一張） ----------
  const N = 26, TX = 1024, B_CH = '土石根泥岩苔菌礫壁', F_CH = '山水木田禾竹石草花雲';
  function sample(g) {   // 地縫（沒有就是人）四周 N×N 格的字
    const C = g.ch2, c = C && C.crack ? C.crack('front') : null, cx = c ? c[0] + 1 : g.player.x, cy = c ? c[1] : g.player.y, F = [], B = [];
    const cb = C && C.crack ? C.crack('back') : null, bx0 = cb ? cb[0] + 1 : cx, by0 = cb ? cb[1] : cy;   // v0.10.39 紙背左右對調：紙背那一張照紙背的地縫取
    const front = g.front || g.world, back = C && C.back, R = g.renderer, DB = root.G ? root.G.DB : {};
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = cx - N / 2 + i, y = cy - N / 2 + j;
      let ch = front ? front.get(x, y) : null, d = DB[ch];
      if (ch && ch !== '白' && d) F.push({ i, j, ch, ink: d.ink || INK, lit: (d.light || 0) > 0 || d.kind === 'fire' });
      if (back) { const bx = bx0 - N / 2 + i, by = by0 - N / 2 + j; ch = back.get(bx, by); d = DB[ch]; if (ch === '壁' && back.openAt && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => back.openAt(bx + u, by + v))) ch = null;   // v0.10.39 壁外（四鄰沒有空處）不畫，只留洞的壁緣；寬道的坦跟白一樣是地，不畫
        if (ch && ch !== '白' && ch !== '坦' && d) B.push({ i, j, ch, ink: R && R.backInk ? R.backInk(ch, d.ink || '#cfc4ad') : '#e8dcc4', lit: (d.light || 0) > 0 || ch === '罅' }); }
      else if (rnd(i, j, 77) < 0.45) B.push({ i, j, ch: B_CH[Math.floor(rnd(i, j, 78) * B_CH.length)], ink: '#cfc2a6', lit: false });
    }
    if (!F.length) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (rnd(i, j, 79) < 0.5) F.push({ i, j, ch: F_CH[Math.floor(rnd(i, j, 80) * F_CH.length)], ink: INK, lit: false });
    return { F, B };
  }
  function faceTex(g, back, cells) {
    const c = document.createElement('canvas'); c.width = c.height = TX; const x = c.getContext('2d'), R = g.renderer;
    const pap = R && R.makePaper ? R.makePaper(back) : null;
    x.fillStyle = back ? BLACK : PAPER; x.fillRect(0, 0, TX, TX); if (pap) { x.save(); x.scale(1.5, 1.5); x.fillStyle = x.createPattern(pap, 'repeat'); x.fillRect(0, 0, TX, TX); x.restore(); }
    const cs = TX / N;
    for (const q of cells) if (q.lit) bloom((q.i + 0.5) * cs, (q.j + 0.5) * cs, cs * 2.4, back ? GOLD : AMBER, back ? 0.55 : 0.4, x);
    for (const q of cells) put(q.ch, q.ink, (q.i + 0.5) * cs, (q.j + 0.5) * cs, cs * 0.8, 0, back ? 0.92 : 0.95, back && q.lit ? 'rgba(' + GOLD + ',0.9)' : null, x);
    const m = TX / 2;   // 地縫：正中撕開的一道
    x.save(); x.strokeStyle = back ? 'rgba(239,230,210,0.9)' : 'rgba(20,16,12,0.9)'; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); x.moveTo(m - 46, m - 34); x.lineTo(m - 12, m - 6); x.lineTo(m - 22, m + 14); x.lineTo(m + 18, m + 30); x.lineTo(m + 44, m + 52); x.stroke(); x.restore();
    const e = x.createRadialGradient(TX / 2, TX / 2, TX * 0.3, TX / 2, TX / 2, TX * 0.74); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, back ? 'rgba(0,0,0,0.6)' : 'rgba(110,80,40,0.35)'); x.fillStyle = e; x.fillRect(0, 0, TX, TX);   // 紙邊舊一點
    return c;
  }
  const CORNER = { NE: [0.1, 0.1], SE: [0.1, 0.9], SW: [0.9, 0.9], NW: [0.9, 0.1] }, KIDS = ['NE', 'SE', 'SW', 'NW'];
  // 紙繞著南北的中線翻 th（0 正面朝上；π 紙背朝上；v0.10.39 跟遊戲裡的紙背一樣左右對調，原本繞東北—西南的對角線），整張再斜 tilt（弧度），中心 (cx, cy)、半邊長 half、透視 F；CORNER 是紙背上的位置（東北在左上）
  function sheetPts(th, cx, cy, half, tilt, F) {
    const k = [0, 1], c = Math.cos(th), s = Math.sin(th);
    const rot = ([x, y, z]) => { const d = k[0] * x + k[1] * y; return [x * c + k[1] * z * s + k[0] * d * (1 - c), y * c - k[0] * z * s + k[1] * d * (1 - c), z * c + (k[0] * y - k[1] * x) * s]; };
    const FF = F || 2400, ct = Math.cos(tilt), st = Math.sin(tilt);
    const pr = ([x, y, z]) => { const m = FF / (FF - z * half), X = x * half * m, Y = y * half * m; return [cx + X * ct - Y * st, cy + X * st + Y * ct]; };
    const out = {}; for (const [n, v] of [['NW', [-1, -1, 0]], ['NE', [1, -1, 0]], ['SE', [1, 1, 0]], ['SW', [-1, 1, 0]]]) out[n] = pr(rot(v));
    out.up = rot([0, 0, 1])[2] >= 0;
    return out;
  }
  const at = (P, u, v) => [P.NW[0] * (1 - u) * (1 - v) + P.NE[0] * u * (1 - v) + P.SW[0] * (1 - u) * v + P.SE[0] * u * v, P.NW[1] * (1 - u) * (1 - v) + P.NE[1] * u * (1 - v) + P.SW[1] * (1 - u) * v + P.SE[1] * u * v];   // 正面的 (u, v) 在畫面上哪
  const atB = (P, u, v) => at(P, 1 - u, v);   // 紙背翻上來以後的 (u, v)：東北在左上（v0.10.39）
  function sheet(P, S, extra) {   // 照四角把那一面貼上去（仿射，取三個角）；extra(back) 在單位正方形裡多畫的
    const back = !P.up, path = () => { dc.beginPath(); dc.moveTo(P.NW[0], P.NW[1]); dc.lineTo(P.NE[0], P.NE[1]); dc.lineTo(P.SE[0], P.SE[1]); dc.lineTo(P.SW[0], P.SW[1]); dc.closePath(); };
    dc.save(); path(); dc.shadowColor = 'rgba(0,0,0,0.7)'; dc.shadowBlur = 60; dc.shadowOffsetY = 18; dc.fillStyle = back ? BLACK : PAPER; dc.fill(); dc.restore();
    dc.save(); path(); dc.clip();
    const o0 = back ? P.NE : P.NW, a = back ? P.NW : P.NE, b = back ? P.SE : P.SW;   // 正面：西北是原點；翻過來以後東北到了左上、西北到了右上（v0.10.39 繞南北的中線翻），紙背就是正的
    dc.transform(a[0] - o0[0], a[1] - o0[1], b[0] - o0[0], b[1] - o0[1], o0[0], o0[1]);
    dc.drawImage(back ? S.texB : S.texF, 0, 0, 1, 1);
    if (extra) extra(back);
    dc.restore();
    dc.save(); path(); dc.strokeStyle = back ? 'rgba(239,227,200,0.16)' : 'rgba(110,85,50,0.45)'; dc.lineWidth = 2; dc.stroke(); dc.restore();
  }
  function snapFx(p, u, dir, seed) {   // 繩斷那一下：麻絲往外炸、濺幾點朱墨（u 演完停在 1：墨點留在紙上）
    if (u <= 0) return;
    dc.save(); dc.strokeStyle = '#c8a46c'; dc.lineWidth = 1.5; dc.globalAlpha = 1 - u;
    for (let i = 0; i < 16; i++) { const a = dir + (rnd(i, seed, 91) - 0.5) * 2.4, r = (160 + rnd(i, seed, 92) * 380) * eOut(u), x = p[0] + Math.cos(a) * r, y = p[1] + Math.sin(a) * r + 120 * u * u; dc.beginPath(); dc.moveTo(x, y); dc.lineTo(x - Math.cos(a) * 18, y - Math.sin(a) * 18); dc.stroke(); }
    dc.fillStyle = RED; dc.globalAlpha = 0.85 * (1 - u * 0.6);
    for (let i = 0; i < 9; i++) { const a = dir + Math.PI + (rnd(i, seed, 93) - 0.5) * 1.6, r = (60 + rnd(i, seed, 94) * 200) * eOut(u * 1.6), s = 3 + rnd(i, seed, 95) * 9; dc.beginPath(); dc.ellipse(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, s, s * 0.7, a, 0, 7); dc.fill(); }
    dc.restore(); bloom(p[0], p[1], 220 * (1 - u), '255,120,90', 0.7 * (1 - u));
  }

  // ---------- 三種結局 ----------
  // caps：[起, 迄, 字幕 html, 樣式]；title：[起, 迄, 大字, 小字, 樣式]；swap：換場的時刻；len：多長
  const SAY = (who, line) => '<span class="who">' + who + '</span>' + line, SRC = (s) => '<span class="src">' + s + '</span>';
  const ZUO = () => SRC(T_('《左傳·隱公元年》', 'Zuozhuan, Duke Yin, year one', '『左伝』隠公元年'));
  const RAIN = Array.from({ length: 70 }, (_, i) => ({ u: rnd(i, 1, 51) * 0.55, v: rnd(i, 2, 51) * 0.55, t0: 2.6 + rnd(i, 3, 51) * 3.6, vx: (rnd(i, 4, 51) - 0.5) * 120, vy: 40 + rnd(i, 5, 51) * 160, r: (rnd(i, 6, 51) - 0.5) * 3, q: rnd(i, 7, 51) }));
  const SCENES = {
    fan: () => ({
      len: 13.5, swap: 10.6,
      caps: [
        [2.4, 7.0, T_('后土拉緊了總繩。四條維一起往西北收，紙翻了過去。', 'Houtu hauls on the headrope. All four cords draw in towards the northwest, and the paper turns over.', '后土が総縄を引きしぼる。四本の維がそろって北西へ収まり、紙がめくり返った。')],
        [7.3, 10.2, T_('地上的光沉到底下，幽都翻到了上面。', 'The light above sinks to the bottom; Youdu rises to the top.', '表の光は底に沈み、幽都が上になる。')],
        [10.9, 13.4, T_('一回神，你又站在地縫旁，手上那截地維還沒接上。', 'When you come to, you are standing by the rift again, the cord in your hand not yet spliced.', '我に返ると、また裂け目のそばに立っていて、手の地維はまだ継いでいない。'), 'ink'],
      ],
      title: [7.6, 10.3, '翻', T_('', 'Turned over', '')],
      draw(t, S) {
        const th = Math.PI * ease(seg(t, 2.0, 7.4)), tilt = lerp(-S.tilt, -S.tilt * 1.8, ease(seg(t, 2.0, 7.4))) * Math.PI / 180, sink = ease(seg(t, 5.2, 9));
        night(t, 0.5 + 0.5 * seg(t, 7, 9));
        const P = sheetPts(th, W / 2, H / 2 + 30, 440, tilt, 1700);
        bloom(W / 2, H / 2 + 160 + 260 * sink, 760, AMBER, 0.55 * sink);   // 地上的光沉到底下：從紙下漏出來
        for (const id of KIDS) rope(P[id], [W / 2 + (P[id][0] - W / 2) * 0.2, H + 140], 0, 0.9 * (1 - seg(t, 8.4, 9.6)), id.charCodeAt(0) + id.charCodeAt(1), 0.4);   // 四條維往紙下收
        sheet(P, S, (back) => { if (back) for (const id of KIDS) { const [u, v] = CORNER[id]; bloom(u, v, 0.08, GOLD, 0.6 + 0.4 * Math.sin(t * 2 + u * 9)); } });
        const edge = Math.exp(-Math.pow((th - Math.PI / 2) / 0.22, 2));
        if (edge > 0.02) { dc.save(); dc.globalAlpha = edge; dc.strokeStyle = 'rgba(255,244,214,0.95)'; dc.lineWidth = 6; dc.filter = 'blur(3px)'; dc.beginPath(); dc.moveTo(P.NE[0], P.NE[1]); dc.lineTo(P.SW[0], P.SW[1]); dc.stroke(); dc.restore(); bloom(W / 2, H / 2, 820, '255,241,200', 0.35 * edge); }   // 翻到側面那一下
        for (const r of RAIN) {   // 翻起來的那一角，字一個一個掉下去
          const u = t - r.t0; if (u < 0 || u > 3 || !S.F.length) continue;
          const P0 = sheetPts(Math.PI * ease(seg(r.t0, 2.0, 7.4)), W / 2, H / 2 + 30, 440, tilt, 1700), p0 = at(P0, r.u, r.v), q = S.F[Math.floor(r.q * S.F.length)];
          put(q.ch, q.ink, p0[0] + r.vx * u, p0[1] + r.vy * u + 260 * u * u, 26, r.r * u, 0.9 * (1 - u / 3));
        }
        grain(1);
      },
      lead: [0, 2.4], white: [9.4, 10.6, 13.3],
    }),
    duan: () => ({
      len: 15.8, swap: 12.9,
      caps: [
        [4.6, 8.3, T_('四股都斷了。紙落回原位，四角的結也都鬆了，若華一朵一朵暗回去。', 'All four strands are cut. The paper drops back into place; the knots at all four corners come loose, and the Ruo flowers dim one by one.', '四本とも切れた。紙はもとの位置に落ち、四隅の結び目もみなゆるみ、若華がひとつずつ暗くなっていく。')],
        [8.4, 11.1, SAY(T_('后土', 'Houtu', '后土'), T_('他背過身去：「不及黃泉，無相見也。」', 'He turns his back: “Until the Yellow Springs, we shall not meet again.”', '彼は背を向けた。「黄泉に及ばずんば、相見ること無からん」')) + ZUO()],
        [12.3, 14.4, T_('縫邊的地維斷了，爬不上去。你順著若木的根，爬回地上。', 'The cord at the rift is cut; there is no climbing it. You climb back up along a Ruomu root.', '裂け目の地維は切れて、もう上れない。若木の根を伝って、表へ這い上がる。'), 'ink'],
      ],
      title: [13.3, 15.6, T_('斷', '斷', '断'), T_('', 'Severed', ''), 'ink'],
      draw(t, S) {
        if (t >= 12.9) { beige(S, t); return; }
        const SNAP = [1.8, 2.4, 3.0, 3.6], fall = ease(seg(t, 4.0, 4.6)), bu = seg(t, 4.55, 5.3), bounce = Math.sin(Math.PI * bu) * (1 - bu), up = ease(seg(t, 10.9, 12.9));
        night(t, 0.35);
        const tilt = (-S.tilt * (1 - fall) + 1.4 * bounce) * Math.PI / 180, half = 470 * (1 + 0.025 * bounce), cy = H / 2 + 1150 * up;   // 往上爬：紙往下退
        const P = sheetPts(Math.PI, W / 2, cy, half, tilt), C0 = atB(P, 0.5, 0.5), dim = {};
        KIDS.forEach((id, i) => { dim[id] = 1 - seg(t, 5.8 + i * 0.6, 6.6 + i * 0.6); });
        sheet(P, S, () => { for (const id of KIDS) { const [u, v] = CORNER[id]; bloom(u, v, 0.1, GOLD, 0.75 * dim[id]); put('華', '#ffffff', u, v, 0.04, 0, 0.3 + 0.7 * dim[id], dim[id] > 0.2 ? 'rgba(' + GOLD + ',0.9)' : null); } });
        KIDS.forEach((id, i) => {   // 四股繩從地縫拉到四角；一股一股斷
          const a = atB(P, CORNER[id][0], CORNER[id][1]), c = seg(t, SNAP[i], SNAP[i] + 0.45), seed = 7 + i;
          if (c <= 0) { const sh = t > SNAP[i] - 0.5 ? (rnd(Math.floor(t * 60), i, 97) - 0.5) * 4 : 0; rope([a[0] + sh, a[1]], C0, 0, 1, seed, 0.6 + 0.4 * Math.sin(t * 9)); return; }
          const m = [lerp(C0[0], a[0], 0.5), lerp(C0[1], a[1], 0.5)], r = 0.5 * eOut(c);
          rope(a, [lerp(m[0], a[0], r), lerp(m[1], a[1], r) + 30 * c], 40 * c, 1 - 0.3 * c, seed, 0);
          rope(C0, [lerp(m[0], C0[0], r), lerp(m[1], C0[1], r) + 30 * c], 40 * c, 1 - 0.3 * c, seed + 20, 0);
          snapFx(m, seg(t, SNAP[i], SNAP[i] + 1.1), Math.atan2(a[1] - C0[1], a[0] - C0[0]), seed);
        });
        if (t > 4.5 && t < 6.2) { const u = seg(t, 4.55, 6.2); for (let i = 0; i < 40; i++) { const a = rnd(i, 1, 81) * Math.PI * 2, r = half * 1.05 + 300 * eOut(u) * (0.4 + rnd(i, 2, 81)); put('土石礫塵'[i % 4], '#7a6e5e', W / 2 + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, 20 + 14 * rnd(i, 3, 81), a + u * 3, 0.75 * (1 - u)); } }   // 紙落回去，揚起的土
        const turn = ease(seg(t, 9.4, 11.6)), hx = C0[0], hy = C0[1] - 150, live1 = seg(t, 0.6, 1.6);   // 后土說完那句才背過身去，暈開、暗下去
        bloom(hx, hy, 230, '217,192,138', 0.5 * (1 - turn) * live1);
        dc.save(); dc.translate(hx, hy); dc.scale(1 - 0.55 * turn, 1); if (turn > 0) dc.filter = 'blur(' + (turn * 4).toFixed(1) + 'px)'; word('后土', '#d9c08a', 0, 0, 66, (1 - 0.6 * turn) * live1, '#8d7a5a'); dc.restore();
        word('噎鳴', '#cfdcb4', hx + 210, hy - 70, 44, (1 - 0.5 * seg(t, 6, 9)) * live1, 'rgba(120,140,100,0.8)');
        if (up > 0) climb(t, up);
        grain(1);
      },
      lead: [0, 1.4], shake: [0, 1.1], shake2: [4.5, 5.2], out: [14.9, 15.8],
    }),
    tou: () => ({
      len: 17.2, swap: 16.0,
      caps: [
        [1.8, 5.5, T_('光從囟裡往上穿，四角的長明株跟著亮了。紙沒有翻過去，兩面都亮著。', 'Light rises up through the fontanel, and the ever-bright trees at the four corners light up after it. The paper does not turn over; both sides are lit.', '光が囟から上へ抜け、四隅の長明株がそれに続いて灯った。紙はめくり返らず、両面とも明るい。')],   // v0.10.74（使用者選甲，DAILY〈二百二十八〉）：后土鑿完七竅那一下已經鬆手，光是從囟往上穿；畫面不動
        [6.8, 9.3, T_('「若闕地及泉，隧而相見，其誰曰不然？」', '“If you dig down to the springs and meet in a tunnel, who will say you have broken your word?”', '「若し地を闕ちて泉に及び、隧して相見えば、其れ誰か然らずと曰はん」') + ZUO()],
        [9.4, 11.1, SAY(T_('后土', 'Houtu', '后土'), T_('「大隧之中，其樂也融融。」', '“Within the great tunnel, the joy is warm and full.”', '「大隧の中、其の楽しみや融融たり」'))],
        [11.2, 12.9, SAY(T_('你', 'You', 'お前'), T_('「大隧之外，其樂也洩洩。」', '“Outside the great tunnel, the joy flows free.”', '「大隧の外、其の楽しみや洩洩たり」'))],
        [13.3, 15.8, T_('從此紙背跟著地上的晝夜：地上白天，紙背也透著淡淡的天光。', 'From now on the back of the paper keeps the days above: when it is day up there, faint daylight comes through down here too.', 'これより紙の裏は表の昼夜とともにある。表が昼なら、紙の裏にも淡い天の光が透ってくる。')],
      ],
      title: [14.5, 16.6, '透', T_('', 'Through', '')],
      draw(t, S) {
        const sc = 1 - seg(t, 5.5, 6.5), tun = win(t, 5.7, 13.1, 0.9), day = ease(seg(t, 12.7, 14.4)), a = Math.max(sc, day);
        night(t, 0.6);
        if (a > 0) {
          const lit = ease(seg(t, 1.2, 5.0)), tilt = -S.tilt * (1 - ease(seg(t, 1.8, 4.6))) * Math.PI / 180, P = sheetPts(Math.PI, W / 2, H / 2, 450, tilt), C0 = atB(P, 0.5, 0.5);
          dc.save(); dc.globalAlpha = a;
          if (day > 0) { const gr = dc.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(' + SKY + ',' + (0.35 * day) + ')'); gr.addColorStop(1, 'rgba(' + SKY + ',0)'); dc.fillStyle = gr; dc.fillRect(0, 0, W, H); }   // 淡天光從上頭下來
          for (const id of KIDS) beam(atB(P, CORNER[id][0], CORNER[id][1]), 0.25 + 0.75 * lit, t);
          sheet(P, S, () => {   // 透：像燈籠紙從背後打亮——紙亮起來，正面的墨字反著透出來，四角的株最亮
            const th = lit * (day > 0 ? 0.8 : 1);
            if (th > 0) {
              const gl = dc.createRadialGradient(0.5, 0.5, 0.05, 0.5, 0.5, 0.75); gl.addColorStop(0, 'rgba(246,236,212,1)'); gl.addColorStop(1, 'rgba(226,214,190,1)');
              dc.save(); dc.globalAlpha *= 0.82 * th; dc.fillStyle = gl; dc.fillRect(0, 0, 1, 1); dc.restore();
              dc.save(); dc.globalCompositeOperation = 'multiply'; dc.globalAlpha *= 0.85 * th; dc.translate(1, 0); dc.scale(-1, 1); dc.drawImage(S.texF, 0, 0, 1, 1); dc.restore();
              dc.save(); dc.globalAlpha *= 0.35 * th; dc.globalCompositeOperation = 'multiply'; dc.drawImage(S.texB, 0, 0, 1, 1); dc.restore();   // 紙背自己的字淡淡壓在上面
            }
            dc.save(); dc.globalCompositeOperation = 'screen'; for (const id of KIDS) { const [u, v] = CORNER[id]; bloom(u, v, 0.1 + 0.45 * lit, day > 0 ? SKY : '255,240,205', 0.55 + 0.35 * lit); } dc.restore();
            for (const id of KIDS) { const [u, v] = CORNER[id]; put('株', th > 0.5 ? '#5a6a78' : '#eef4fa', u, v, 0.05, 0, 1, th > 0.5 ? null : 'rgba(159,179,200,0.9)'); }
            if (day > 0) { dc.save(); dc.globalCompositeOperation = 'multiply'; dc.globalAlpha *= 0.3 * day; dc.fillStyle = 'rgb(' + SKY + ')'; dc.fillRect(0, 0, 1, 1); dc.restore(); }
          });
          for (const id of KIDS) rope(atB(P, CORNER[id][0], CORNER[id][1]), C0, 130 * ease(seg(t, 1.8, 4.6)), 0.85, id.charCodeAt(0), 0.3 * (1 - lit));   // 繩鬆了，垂下來
          if (day > 0) { word('噎鳴', '#dfe8c8', C0[0] + 120, C0[1] - 110, 48, day, 'rgba(160,190,210,0.9)'); bloom(C0[0] + 120, C0[1] - 230, 260, SKY, 0.45 * day); }
          dc.restore();
        }
        if (tun > 0) tunnel(t, tun);
        grain(0.9);
      },
      lead: [0, 1.4], out: [16.4, 17.2],
    }),
  };
  function beam(p, k, t) {   // 長明株把地上的天光帶下來：一道從頂上斜下來的光，光裡浮著塵
    dc.save(); dc.globalAlpha *= 0.5 * k; const top = [p[0] + (p[0] - W / 2) * 0.25, -80], wTop = 220, wBot = 70;
    const gr = dc.createLinearGradient(top[0], top[1], p[0], p[1]); gr.addColorStop(0, 'rgba(' + SKY + ',0)'); gr.addColorStop(0.6, 'rgba(' + SKY + ',0.35)'); gr.addColorStop(1, 'rgba(' + SKY + ',0.7)');
    dc.fillStyle = gr; dc.filter = 'blur(10px)'; dc.beginPath(); dc.moveTo(top[0] - wTop, top[1]); dc.lineTo(top[0] + wTop, top[1]); dc.lineTo(p[0] + wBot, p[1]); dc.lineTo(p[0] - wBot, p[1]); dc.closePath(); dc.fill(); dc.filter = 'none';
    dc.fillStyle = 'rgb(' + SKY + ')'; const a0 = dc.globalAlpha;
    for (let i = 0; i < 10; i++) { const f = (rnd(i, Math.round(p[0]), 33) + t * 0.08) % 1, x = lerp(top[0], p[0], f) + (rnd(i, 2, 34) - 0.5) * lerp(wTop, wBot, f), y = lerp(top[1], p[1], f); dc.globalAlpha = a0 * 2 * Math.sin(Math.PI * f); dc.beginPath(); dc.arc(x, y, 1.8, 0, 7); dc.fill(); }
    dc.restore();
  }
  function beige(S, t) {   // 斷的最後：回到地上的紙
    dc.fillStyle = PAPER; dc.fillRect(0, 0, W, H);
    dc.save(); dc.globalAlpha = 0.5 * (1 - seg(t, 14.6, 15.8)); const k = 1.9; dc.drawImage(S.texF, W / 2 - TX * k / 2, H / 2 - TX * k / 2, TX * k, TX * k); dc.restore();
    const e = dc.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.9); e.addColorStop(0, 'rgba(239,229,207,0.85)'); e.addColorStop(1, 'rgba(239,229,207,0.2)'); dc.fillStyle = e; dc.fillRect(0, 0, W, H);
    grain(0.5);
  }
  const ROOT = [[W / 2 - 30, H + 80], [W / 2 + 70, H * 0.68], [W / 2 - 60, H * 0.32], [W / 2 + 20, -80]];
  function climb(t, up) {   // 斷：順著若木的根往上爬；紙背的黑往下退，地上的米色像墨暈一樣從頂上化開
    const edge = lerp(-260, H + 260, up), R = 1300;
    dc.save(); dc.globalAlpha = clamp(up * 2.5);
    for (let i = 0; i < 9; i++) { const x = (i + 0.5) * W / 9 + (rnd(i, 1, 71) - 0.5) * 120, y = edge - R * 0.9 - rnd(i, 2, 71) * 160; const gr = dc.createRadialGradient(x, y, R * 0.6, x, y, R); gr.addColorStop(0, PAPER); gr.addColorStop(1, 'rgba(239,229,207,0)'); dc.fillStyle = gr; dc.beginPath(); dc.arc(x, y, R, 0, 7); dc.fill(); }
    dc.restore();
    const off = up * 900, base = curve(ROOT[0], [lerp(ROOT[1][0], ROOT[2][0], 0.5), lerp(ROOT[1][1], ROOT[2][1], 0.5)], ROOT[3], 40), pts = base.map((q, i) => [q[0] + 30 * Math.sin(i / 40 * 9 + off / 200), q[1]]);
    const rk = clamp(up * 4) * (1 - seg(up, 0.9, 1)), idx = (y) => Math.round(clamp(1 - (y + 80) / (H + 160)) * 40);
    brush(pts, 54, '#6e5234', rk, 5, 'rgba(30,20,10,0.9)');
    for (let i = 0; i < 7; i++) { const p = pts[Math.round((0.1 + i * 0.12) * 40)], dir = i % 2 ? 1 : -1, len = 90 + rnd(i, 1, 72) * 120; brush(curve(p, [p[0] + dir * len * 0.6, p[1] + 20], [p[0] + dir * len, p[1] + 70 + rnd(i, 2, 72) * 60], 10), 12, '#7d6040', rk * 0.9, 20 + i); }   // 鬚根
    for (let i = 0; i < 8; i++) { const y = ((i * 170 + off) % 1360) - 140, p = pts[idx(y)]; put('根', '#e0c08e', p[0] + 52, y, 30, 0, 0.6 * rk); }
    const py = lerp(H * 0.86, H * 0.4, ease(up)), px = pts[idx(py)][0] - 46, dark = up > 0.55;
    bloom(px, py - 40, 120, GOLD, 0.7); put('人', dark ? INK : '#ffffff', px, py, 64, 0, 1, dark ? null : 'rgba(' + GOLD + ',0.9)');
    dc.fillStyle = '#fff1bf'; dc.beginPath(); dc.ellipse(px, py - 42, 5, 10, 0, 0, 7); dc.fill();
  }
  const EARTH = Array.from({ length: 80 }, (_, i) => ({ x: rnd(i, 1, 91) * W, y: rnd(i, 2, 91) * H, ch: '土石根泥岩礫'[i % 6], s: 24 + rnd(i, 3, 91) * 22, r: (rnd(i, 4, 91) - 0.5) * 0.5 }));
  const STRATA = [[0.08, '#1d1914'], [0.2, '#231e18'], [0.31, '#1a1612'], [0.69, '#1c1814'], [0.8, '#252019'], [0.92, '#1a1612']];
  const wavy = (y0, amp, seed) => Array.from({ length: 25 }, (_, i) => [i / 24 * (W + 200) - 100, y0 + amp * Math.sin(i * 0.9 + seed) + amp * 0.5 * Math.sin(i * 2.3 + seed * 2)]);
  function tunnel(t, a) {   // 透：「隧而相見」——地層裡掘開一條隧，人從左邊（地上的天光）、后土從右邊（若華的光）走進來，在當中相見
    dc.save(); dc.globalAlpha = a;
    dc.fillStyle = '#14110e'; dc.fillRect(0, 0, W, H);
    STRATA.forEach(([y, col], i) => { const pts = wavy(y * H, 18, i * 1.7); dc.fillStyle = col; dc.beginPath(); dc.moveTo(-100, y < 0.5 ? -10 : H + 10); pts.forEach(p => dc.lineTo(p[0], p[1])); dc.lineTo(W + 100, y < 0.5 ? -10 : H + 10); dc.closePath(); dc.fill(); brush(pts, 6, 'rgba(90,78,62,0.6)', 0.6, 40 + i); });
    for (const q of EARTH) if (Math.abs(q.y - H / 2) > 200) put(q.ch, '#5f554a', q.x, q.y, q.s, q.r, 0.55);
    for (let i = 0; i < 6; i++) { const x = 220 + i * 300 + rnd(i, 1, 96) * 80, len = 300 + rnd(i, 2, 96) * 140; brush(curve([x, -20], [x + (rnd(i, 3, 96) - 0.5) * 120, len * 0.5], [x + (rnd(i, 4, 96) - 0.5) * 80, len], 14), 18 + rnd(i, 5, 96) * 14, '#3b2e20', 0.9, 50 + i, 'rgba(10,8,6,0.8)'); }   // 頂上垂下的若木根
    const top = wavy(H / 2 - 150, 22, 3.1), bot = wavy(H / 2 + 150, 22, 5.3);   // 隧：上下兩道起伏的壁
    const gr = dc.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#5a5650'); gr.addColorStop(0.18, '#2b241c'); gr.addColorStop(0.82, '#2e251a'); gr.addColorStop(1, '#6a5a3a');
    dc.fillStyle = gr; dc.beginPath(); top.forEach((p, i) => i ? dc.lineTo(p[0], p[1]) : dc.moveTo(p[0], p[1])); for (let i = bot.length - 1; i >= 0; i--) dc.lineTo(bot[i][0], bot[i][1]); dc.closePath(); dc.fill();
    brush(top, 9, '#0d0b09', 0.9, 61, 'rgba(120,100,80,0.6)'); brush(bot, 9, '#0d0b09', 0.9, 62, 'rgba(120,100,80,0.6)');
    const walk = ease(seg(t, 6.3, 9.0)), meet = ease(seg(t, 8.8, 11.6)), y = H / 2 + 60, bob = (k) => Math.abs(Math.sin(k * 7)) * 6 * (1 - walk);
    const px = lerp(240, W / 2 - 150, walk), hx = lerp(W - 260, W / 2 + 160, walk);
    bloom(0, y - 40, 520, SKY, 0.55); bloom(W, y - 40, 520, GOLD, 0.5);   // 兩頭：地上的天光、地下的若華
    bloom(W / 2, y - 40, 160 + 620 * meet, '255,236,190', 0.75 * meet);
    if (meet > 0.4) { dc.save(); dc.globalAlpha *= (meet - 0.4) * 0.6; dc.strokeStyle = 'rgba(255,236,190,0.35)'; dc.lineWidth = 3; for (let i = 0; i < 14; i++) { const ang = i / 14 * Math.PI * 2 + t * 0.05; dc.beginPath(); dc.moveTo(W / 2 + Math.cos(ang) * 120, y - 40 + Math.sin(ang) * 60); dc.lineTo(W / 2 + Math.cos(ang) * 520, y - 40 + Math.sin(ang) * 220); dc.stroke(); } dc.restore(); }
    dc.save(); dc.fillStyle = 'rgba(0,0,0,0.45)'; dc.filter = 'blur(6px)'; for (const [x0, w0] of [[px, 46], [hx, 80]]) { dc.beginPath(); dc.ellipse(x0, y + 62, w0, 9, 0, 0, 7); dc.fill(); } dc.restore();   // 腳下的影子
    bloom(px, y - 60, 160, GOLD, 0.7); put('人', '#ffffff', px, y - bob(t), 98, 0, 1, 'rgba(' + GOLD + ',0.9)');
    dc.fillStyle = '#fff1bf'; dc.beginPath(); dc.ellipse(px, y - 66 - bob(t), 7, 14, 0, 0, 7); dc.fill();
    bloom(hx, y - 30, 190, '217,192,138', 0.55); word('后土', '#e2c993', hx, y - bob(t + 0.4), 80, 1, '#8d7a5a');
    dc.restore();
  }

  // ---------- 放：疊在遊戲上的一張畫布＋一層字幕 ----------
  let S = null;
  const size = () => window.XIEYI_ROT ? XIEYI_ROT.size() : [innerWidth, innerHeight];   // 手機直拿轉成橫向時寬高對調（v0.10.5）
  function live(g, z, a, rot) {   // 遊戲畫面（停著，換場以後是另一面）照 z 倍、多轉 rot 度畫在畫面正中；畫面斜著（tiltTick 用 CSS 轉 #world）時照樣斜
    const wc = document.getElementById('world'), R = g.renderer; if (!wc || !R || a <= 0) return;
    const D = devicePixelRatio || 1, [vw, vh] = size(), r = (g.tiltDeg || 0) + (rot || 0); z *= g.tiltDeg ? g.tiltK || 1 : 1;
    dc.save(); dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalAlpha = a; dc.translate(vw * D / 2, vh * D / 2); if (r) dc.rotate(r * Math.PI / 180); dc.scale(z, z); dc.drawImage(wc, -R.w * D / 2, -R.h * D / 2, R.w * D, R.h * D); dc.restore();
  }
  function frame(now) {
    if (!S) return;
    const g = S.g, sc = S.sc, t = (now - S.t0) / 1000, D = devicePixelRatio || 1, [vw, vh] = size(), cv = S.cv;
    if (cv.width !== Math.round(vw * D) || cv.height !== Math.round(vh * D)) { cv.width = Math.round(vw * D); cv.height = Math.round(vh * D); }
    dc = S.dc; dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalAlpha = 1; dc.filter = 'none'; dc.fillStyle = '#000'; dc.fillRect(0, 0, cv.width, cv.height);
    if (t >= sc.swap && !S.swapped) { S.swapped = true; try { S.swap(); } catch (e) { console.error(e); } }
    const k = Math.max(vw * D / W, vh * D / H), shk = (r) => r && t >= r[0] && t < r[1] ? 16 * (1 - seg(t, r[0], r[1])) : 0, sh = shk(sc.shake) + shk(sc.shake2), j = (n) => sh ? (rnd(Math.floor(t * 60), n, 99) - 0.5) * sh * k : 0;
    dc.setTransform(k, 0, 0, k, (vw * D - W * k) / 2 + j(1), (vh * D - H * k) / 2 + j(2));
    sc.draw(t, S);
    if (sc.lead) { const a = 1 - ease(seg(t, sc.lead[0] + (sc.lead[1] - sc.lead[0]) * 0.45, sc.lead[1])); if (a > 0) live(g, 1 + 0.25 * seg(t, sc.lead[0], sc.lead[1]), a, -0.6 * S.tilt * seg(t, sc.lead[0], sc.lead[1])); }   // 從遊戲畫面接過來：再斜一點、推近、淡出
    if (sc.white) { const [a0, a1, a2] = sc.white, wa = t < a1 ? ease(seg(t, a0, a1)) : 1 - ease(seg(t, a1 + 0.3, a2)); if (t >= a1) live(g, 1, 1, 0); dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalAlpha = clamp(wa); dc.fillStyle = PAPER; dc.fillRect(0, 0, cv.width, cv.height); dc.globalAlpha = 1; }   // 一回神：漸白再退回遊戲
    if (sc.out) { const a = ease(seg(t, sc.out[0], sc.out[1])); if (a > 0) live(g, 1, a, 0); }   // 退回遊戲畫面
    for (const c of S.caps) c.el.style.opacity = String(win(t, c.a, c.b, 0.5));
    if (S.ttl) { S.ttl.style.opacity = String(win(t, S.ttlA, S.ttlB, 0.7)); S.ttl.style.transform = 'scale(' + (1.08 - 0.08 * ease(seg(t, S.ttlA, S.ttlA + 1.2))).toFixed(4) + ')'; }
    if (t >= sc.len) { stop(false); return; }
    requestAnimationFrame(frame);
  }
  function stop(skip) {
    if (!S) return; const s = S; S = null;
    if (!s.swapped) { s.swapped = true; try { s.swap(); } catch (e) { console.error(e); } }
    s.cv.remove(); s.box.remove(); window.removeEventListener('keydown', s.key, true); document.body.classList.remove('ch2cut');
    s.g.paused = s.wasPaused; s.g.keys.clear(); if (skip && root.END_MUSIC && root.END_MUSIC.toCoda) root.END_MUSIC.toCoda();   // v0.10.78 跳過畫面：音樂直接接到尾聲
    if (s.done) s.done(skip);
  }
  const CSS = '#ch2end-text{position:fixed;left:0;top:0;width:calc(100 * var(--vw, 1vw));height:calc(100 * var(--vh, 1vh));z-index:9001;pointer-events:none;font-family:' + FONT.replace(/"/g, "'") + ';color:#efe6d2}'
    + '#ch2end-text .cap{position:absolute;left:0;right:0;bottom:6%;padding:1.1em 12% 1.2em;text-align:center;font-size:clamp(17px,2.4vmin + 7px,32px);line-height:1.65;letter-spacing:0.06em;text-shadow:0 0 6px #000,0 0 16px #000;opacity:0;background:radial-gradient(ellipse 60% 100% at 50% 60%,rgba(0,0,0,0.55),rgba(0,0,0,0) 72%)}'
    + '#ch2end-text .cap.ink{color:#2a2420;text-shadow:0 0 8px #f6efdf,0 0 20px #f6efdf;background:radial-gradient(ellipse 60% 100% at 50% 60%,rgba(246,239,223,0.75),rgba(246,239,223,0) 72%)}'
    + '#ch2end-text .who{display:block;font-size:0.66em;letter-spacing:0.5em;opacity:0.78;margin-bottom:0.25em}'
    + '#ch2end-text .who::before,#ch2end-text .who::after{content:"";display:inline-block;width:2.2em;height:1px;background:currentColor;opacity:0.5;vertical-align:middle;margin:0 0.8em}'
    + '#ch2end-text .src{display:block;font-size:0.6em;letter-spacing:0.2em;opacity:0.62;margin-top:0.45em}'
    + '#ch2end-text .ttl{position:absolute;left:0;right:0;top:22%;text-align:center;opacity:0;transform-origin:50% 40%}'
    + '#ch2end-text .ttl .mk{position:relative;display:inline-block}'
    + '#ch2end-text .ttl b{display:block;font-weight:normal;font-size:clamp(110px,26vmin,300px);line-height:1;color:#f3ead6;text-shadow:0 0 2px rgba(243,234,214,0.8),0 0 30px rgba(242,217,138,0.55),0 6px 26px rgba(0,0,0,0.8)}'
    + '#ch2end-text .ttl.ink b{color:#221c17;text-shadow:0 0 2px rgba(34,28,23,0.7),0 0 22px rgba(80,60,40,0.35),0 0 60px rgba(246,239,223,0.9)}'
    + '#ch2end-text .ttl .seal{position:absolute;right:-0.95em;bottom:0.3em;padding:0.2em 0.16em;background:#b4392a;color:#f6ead8;border-radius:0.12em;font-size:clamp(16px,3.4vmin,38px);line-height:1.05;writing-mode:vertical-rl;letter-spacing:0.05em;box-shadow:0 0 0 2px rgba(180,57,42,0.35);transform:rotate(-4deg);text-shadow:none;opacity:0.92}'
    + '#ch2end-text .ttl small{display:block;font-size:clamp(14px,2vmin + 5px,26px);letter-spacing:0.5em;opacity:0.82;margin-top:0.5em}';
  function play(g, kind, swap, done) {
    if (S || !SCENES[kind]) return false;
    if (root.CH2_CUT && root.CH2_CUT.on) return false;
    const sc = SCENES[kind](), cv = document.createElement('canvas'); cv.id = 'ch2end';
    cv.style.cssText = 'position:fixed;left:0;top:0;width:calc(100 * var(--vw, 1vw));height:calc(100 * var(--vh, 1vh));z-index:9000;background:#000';
    const box = document.createElement('div'); box.id = 'ch2end-text';
    if (!document.getElementById('ch2end-css')) { const st = document.createElement('style'); st.id = 'ch2end-css'; st.textContent = CSS; document.head.appendChild(st); }
    const caps = sc.caps.map(([a, b, html, cls]) => { const el = document.createElement('div'); el.className = 'cap' + (cls ? ' ' + cls : ''); el.innerHTML = html; box.appendChild(el); return { a, b, el }; });
    let ttl = null; if (sc.title) { ttl = document.createElement('div'); ttl.className = 'ttl' + (sc.title[4] ? ' ' + sc.title[4] : ''); ttl.innerHTML = '<span class="mk"><b data-han>' + sc.title[2] + '</b><span class="seal" data-han>結局</span></span>' + (sc.title[3] ? '<small>' + sc.title[3] + '</small>' : ''); box.appendChild(ttl); }
    const cells = sample(g), f = g.ch2 && g.ch2.st ? g.ch2.st().flip : null, tilt = f ? -9 * Math.min(1, f.p || 0) : 0;   // v0.10.39 紙背左右對調：遊戲裡往西北（右上）歪是正號，這裡跟著反過來
    S = { g, kind, sc, cv, box, dc: cv.getContext('2d'), caps, ttl, ttlA: sc.title ? sc.title[0] : 0, ttlB: sc.title ? sc.title[1] : 0, t0: performance.now(), swap, done, swapped: false, wasPaused: !!g.paused, tilt: Math.max(4, tilt), F: cells.F, texF: faceTex(g, false, cells.F), texB: faceTex(g, true, cells.B) };
    document.body.appendChild(cv); document.body.appendChild(box); document.body.classList.add('ch2cut');
    g.paused = true; g.keys.clear(); g.action = null; if (g.stopWalk) g.stopWalk();
    S.key = (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); if (!ev.repeat && (ev.code === 'Escape' || ev.code === 'Enter' || ev.code === 'Space') && performance.now() - (S ? S.t0 : 0) > 600) stop(true); };   // 結局裡別的鍵都不給遊戲；開頭六成息內不給跳（免得剪繩、說話那一下連按跳掉）
    window.addEventListener('keydown', S.key, true);
    const SFX = root.SFX; if (SFX && SFX.ctx && !SFX.muted) sounds(kind, S);
    if (g.musicOn !== false && root.END_MUSIC && root.END_MUSIC.game) root.END_MUSIC.game(kind);   // v0.10.78 結局的音樂（ch2/endmusic.js；演完還有一段尾聲帶回遊戲）
    requestAnimationFrame(frame);
    return true;
  }
  function sounds(kind, me) {   // 幾下聲音：照遊戲裡現成的（沒有就不出聲）
    const SFX = root.SFX, cue = (sec, fn) => setTimeout(() => { if (S === me && fn) try { fn.call(SFX); } catch (e) { /* 沒聲音 */ } }, Math.max(0, sec) * 1000);   // v0.10.77 自查：原本是 fn()，SFX.ram／learn／fuse 裡的 this 是 undefined（sfx.js 是嚴格模式），一丟錯就被吞掉——v0.10.16 起三種結局的提示聲其實都沒響
    if (kind === 'fan') { cue(2.0, SFX.fuse); cue(4.7, SFX.ram); cue(7.4, SFX.ram); cue(10.6, SFX.learn); }
    else if (kind === 'duan') { const R = root.CH2_ROPE; [1.8, 2.4, 3.0, 3.6].forEach((s, i) => { if (R) cue(s - R.STRAIN[i], () => R.snap(i)); else cue(s, SFX.ram); }); cue(4.55, SFX.ram); cue(12.9, SFX.learn); }   // v0.10.77 四股斷照粗麻繩（ch2/rope.js；繃緊從斷前半息起，斷那一下對著畫面）
    else { cue(1.6, SFX.learn); cue(8.8, SFX.learn); cue(14.5, SFX.learn); }
  }
  root.CH2_END = { play, stop: () => stop(true), seek: (sec) => { if (S) S.t0 = performance.now() - sec * 1000; }, get on() { return !!S; }, get kind() { return S ? S.kind : null; }, len: (k) => SCENES[k] ? SCENES[k]().len : 0, caps: (k) => SCENES[k] ? SCENES[k]().caps.map((c) => c[2]) : [] };   // seek 給測試跳到第幾息
})(window);

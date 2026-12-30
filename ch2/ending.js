// 第二章（v0.10.16）：三種結局的畫面——翻、斷、透（docs/DAILY.md〈一百三十一〉三、〈一百六十四〉、〈一百七十〉）。
// 使用者定：結局做「透」「斷」兩個，「翻」只演畫面、演完回到后土拉繩之前（v0.10.39；v0.10.45 起是回到立冬前三天）；斷之後從若木的根爬上去；透之後紙背從此有淡天光。
// 跟 descent.js 一樣是一張蓋在遊戲上的畫布、遊戲停著；Esc、Enter、空白（手柄任一鍵）跳過。畫在 1920×1080 的座標上、照畫面蓋滿縮放。
// 美術（使用者：「美術需要優化」）：紙用遊戲的紙紋（renderer.makePaper），紙面上是這一局真的地圖——地縫四周的字，地上一張、紙背一張，開演時先畫好；
// 繩、根、地層用毛筆的筆觸；夜色裡有墨雲與浮塵；整張蓋一層紙紋顆粒與暗角；結尾大字配朱印。
// v0.10.81（使用者：「终局视频可以做得更生动一些 漂亮一些」）：鏡頭會推、會晃、出事時震一下；光、墨暈、花瓣、螢、光束都先畫成小圖再貼；大字像一筆寫出來、朱印蓋上去；時間點全照舊。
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

  // ---------- v0.10.81 美術第二版（使用者：「终局视频可以做得更生动一些 漂亮一些」，DAILY〈二百四十二〉）----------
  // 光、墨暈、花瓣、光束都先畫成小圖，每一格只貼圖、不在每一格算模糊（Steam Deck 也跑得動）；隨機的東西都照 rnd() 的雜湊，同一刻畫出來一樣（錄影不抖）。
  const SPR = new Map();
  function spr(key, size, paint) { let c = SPR.get(key); if (c) return c; c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size); SPR.set(key, c); return c; }
  const glowSpr = (rgb) => spr('g' + rgb, 128, (x, s) => { const gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.18, 'rgba(' + rgb + ',0.6)'); gr.addColorStop(0.5, 'rgba(' + rgb + ',0.16)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = gr; x.fillRect(0, 0, s, s); });
  function lit(px, py, r, rgb, a, sx) {   // 疊加的一團光（越疊越亮）；sx 橫著拉長（鏡頭的光暈）
    if (a <= 0.003 || r <= 0) return; dc.save(); dc.globalCompositeOperation = 'lighter'; dc.globalAlpha *= Math.min(1, a); const w = r * (sx || 1); dc.drawImage(glowSpr(rgb), px - w, py - r, w * 2, r * 2); dc.restore();
  }
  const inkSpr = (i, rgb) => spr('i' + i + '|' + rgb, 256, (x, s) => { for (let k = 0; k < 40; k++) { const a = rnd(k, i, 301) * 6.283, d = Math.pow(rnd(k, i, 302), 0.8) * s * 0.28, cx = s / 2 + Math.cos(a) * d, cy = s / 2 + Math.sin(a) * d * 0.8, r = s * (0.07 + 0.15 * rnd(k, i, 303)), gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(' + rgb + ',0.2)'); gr.addColorStop(0.65, 'rgba(' + rgb + ',0.09)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); } });
  function wash(i, rgb, px, py, r, a, rot, sy, op) {   // 一團暈開的墨（或紙色、霧色）：六種形狀輪著用
    if (a <= 0.003 || r <= 0) return; dc.save(); if (op) dc.globalCompositeOperation = op; dc.globalAlpha *= Math.min(1, a); dc.translate(px, py); if (rot) dc.rotate(rot); if (sy) dc.scale(1, sy); dc.drawImage(inkSpr(((i % 6) + 6) % 6, rgb), -r, -r, r * 2, r * 2); dc.restore();
  }
  const raySpr = (rgb) => spr('r' + rgb, 128, (x, s) => { const gr = x.createLinearGradient(0, 0, s, 0); gr.addColorStop(0, 'rgba(' + rgb + ',0)'); gr.addColorStop(0.5, 'rgba(' + rgb + ',1)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = gr; x.fillRect(0, 0, s, s); x.globalCompositeOperation = 'destination-in'; const g2 = x.createLinearGradient(0, 0, 0, s); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.35, 'rgba(0,0,0,0.55)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(0, 0, s, s); });
  function ray(px, py, ang, len, w, rgb, a) {   // 一道光束：從 (px, py) 往 ang 射出去，越遠越淡
    if (a <= 0.003 || len <= 0) return; dc.save(); dc.globalCompositeOperation = 'lighter'; dc.globalAlpha *= Math.min(1, a); dc.translate(px, py); dc.rotate(ang - Math.PI / 2); dc.drawImage(raySpr(rgb), -w / 2, 0, w, len); dc.restore();
  }
  function ring(px, py, r, w, rgb, a, sy) { if (a <= 0.003 || r <= 0 || w <= 0) return; dc.save(); dc.globalCompositeOperation = 'lighter'; dc.globalAlpha *= Math.min(1, a); dc.strokeStyle = 'rgb(' + rgb + ')'; dc.lineWidth = w; dc.beginPath(); dc.ellipse(px, py, r, r * (sy || 1), 0, 0, 7); dc.stroke(); dc.restore(); }   // 震開的一圈
  const petalSpr = (tone) => spr('p' + tone, 64, (x, s) => { const gr = x.createLinearGradient(0, s * 0.1, 0, s * 0.9); if (tone) { gr.addColorStop(0, 'rgba(160,150,140,1)'); gr.addColorStop(1, 'rgba(90,82,76,1)'); } else { gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(1, 'rgba(240,150,92,1)'); } x.fillStyle = gr; x.beginPath(); x.moveTo(s / 2, s * 0.06); x.bezierCurveTo(s * 0.95, s * 0.3, s * 0.8, s * 0.88, s / 2, s * 0.95); x.bezierCurveTo(s * 0.2, s * 0.88, s * 0.05, s * 0.3, s / 2, s * 0.06); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(s / 2, s * 0.2); x.quadraticCurveTo(s * 0.54, s * 0.55, s / 2, s * 0.86); x.stroke(); });
  function petal(px, py, size, rot, a, turn, dim) {   // 若華的一片花瓣；turn 在 -1…1 之間（翻著飄）；dim 是暗下去的灰瓣
    if (a <= 0.003) return; dc.save(); dc.globalAlpha *= Math.min(1, a); dc.translate(px, py); dc.rotate(rot); dc.scale(1, turn == null ? 1 : (Math.abs(turn) < 0.12 ? (turn < 0 ? -0.12 : 0.12) : turn)); dc.drawImage(petalSpr(dim ? 1 : 0), -size / 2, -size / 2, size, size); dc.restore();
  }
  const FLY = Array.from({ length: 46 }, (_, i) => ({ x: rnd(i, 1, 311), y: rnd(i, 2, 311), p: rnd(i, 3, 311) * 6.283, s: 0.6 + rnd(i, 4, 311) * 0.9, v: 0.4 + rnd(i, 5, 311) * 0.9 }));
  function flies(t, a, box, rgb) {   // 螢：一明一滅、慢慢往上飄（紙背第一個看見的東西）
    if (a <= 0.01) return; const [x0, y0, x1, y1] = box || [-60, -60, W + 60, H + 60], c = rgb || '255,226,150';
    for (const f of FLY) {
      const blink = 0.5 + 0.5 * Math.sin(t * (1.4 + f.v) + f.p); if (blink < 0.12) continue;
      const x = x0 + (x1 - x0) * ((f.x + 0.05 * Math.sin(t * 0.45 * f.v + f.p) + 1) % 1), y = y0 + (y1 - y0) * ((f.y - 0.018 * t * f.v + 0.03 * Math.cos(t * 0.7 + f.p) + 10) % 1);
      lit(x, y, 30 * f.s, c, a * blink * 0.55); lit(x, y, 5 * f.s, '255,250,230', a * blink);
    }
  }
  function nocturne(t, o) {   // 墨夜：上深下淺的底、三層慢慢飄的墨雲（遠的慢、近的快）、腳下一抹霧、螢
    o = o || {}; const gr = dc.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, o.top || '#040407'); gr.addColorStop(1, o.bot || '#110e0c'); dc.fillStyle = gr; dc.fillRect(-200, -200, W + 400, H + 400);
    const cl = o.clouds == null ? 1 : o.clouds;
    if (cl > 0) for (let L = 0; L < 3; L++) for (let i = 0; i < 5; i++) { const sp = (5 + L * 8) * (rnd(i, L, 321) < 0.5 ? -1 : 1), r = 360 + L * 140 + rnd(i, L, 322) * 260, span = W + 2 * r, x = ((rnd(i, L, 323) * span + sp * t) % span + span) % span - r, y = H * (0.08 + 0.84 * rnd(i, L, 324)); wash(i + L * 2, o.cloud || '62,56,50', x, y, r, (0.28 + 0.22 * L) * cl, rnd(i, L, 325) * 3, 0.55); }
    if (o.mist) for (let i = 0; i < 7; i++) wash(i, o.mistRgb || '120,112,100', ((i * 340 + t * 16) % (W + 700)) - 350, H * 0.88 + 30 * Math.sin(i + t * 0.2), 430, 0.32 * o.mist, 0, 0.32);
    if (o.fly) flies(t, o.fly, null, o.flyRgb);
  }
  function scrap(ch, ink, px, py, size, rot, a, glow) {   // 從紙上剝下來的一小片紙，上頭帶著字
    if (a <= 0.004) return; dc.save(); dc.translate(px, py); dc.rotate(rot); dc.globalAlpha *= Math.min(1, a); dc.fillStyle = PAPER; dc.beginPath(); const s = size * 0.62; dc.moveTo(-s, -s * 0.9); dc.lineTo(s * 0.95, -s); dc.lineTo(s, s * 0.85); dc.lineTo(-s * 0.9, s); dc.closePath(); dc.fill(); dc.restore();
    put(ch, ink, px, py, size * 0.78, rot, a, glow);
  }
  let GRAIN = null;
  function grain(k) {   // 紙紋顆粒＋暗角，最後蓋一層（鏡頭會推、會晃，蓋得比畫面大一圈）
    if (!GRAIN) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), im = x.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { const v = rnd(i, 3, 44) < 0.5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = rnd(i, 4, 44) * 40; } x.putImageData(im, 0, 0); GRAIN = c; }
    dc.save(); dc.globalAlpha = 0.5 * k; dc.fillStyle = dc.createPattern(GRAIN, 'repeat'); dc.fillRect(-200, -200, W + 400, H + 400); dc.restore();
    const v = dc.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,' + (0.55 * k) + ')'); dc.fillStyle = v; dc.fillRect(-200, -200, W + 400, H + 400);
  }
  function tint(rgb, a, op) { if (a <= 0.003) return; dc.save(); dc.globalCompositeOperation = op || 'soft-light'; dc.globalAlpha = Math.min(1, a); dc.fillStyle = 'rgb(' + rgb + ')'; dc.fillRect(-200, -200, W + 400, H + 400); dc.restore(); }   // 整片調色
  function stroke(pts, u, w, color, a, seed, dry) { if (u <= 0) return; const n = Math.max(2, Math.round(pts.length * clamp(u))); brush(pts.slice(0, n), w, color, a, seed, dry); }   // 一筆寫到 u（0…1）
  const punch = (t, at, k, d) => (t > at ? k * Math.exp(-(t - at) * (d || 6)) : 0);   // 鏡頭被震一下：那一刻推近、很快鬆回來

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
  // v0.10.83（使用者：「三种结局的这个地图大棋盘有没有优化方向」→「跟著你的建議走，第一點選丙」，DAILY〈二百四十四〉）
  // 紙的兩面畫成這一局真的地圖（整張紙，中心是紙心＝紙背的囟；三角的結落在三個角、西北就是地縫）：走過的照大地圖畫成水墨輿圖——
  // 地上：陸地淡墨、林深一點、山石最濃、岸一道濃墨、海留白、田赭、屋朱；紙背：只畫洞與洞壁（壁外的實心石不畫）、黑水深藍、骨縫白、坦淺。
  // 走過的地方每一小格寫一個那裡的字（像用字寫成的輿圖）；地標寫名字：結、株、囟、三塊、家、去過的地方、天柱下的地縫。
  // 沒走過的地方（丙）：很淡的水墨遠山（地上）、淡赭的岩脈（紙背），紙才不空。走得太少（三百格以內）照舊用身邊的字（faceTex）。
  // 很花時間（走得多的存檔要好幾秒），所以翻紙時在背景裡一點一點畫（prep()，每格最多 MAP_BUDGET 毫秒），結局一開演就有；沒畫完、剩得不多就當場畫完，剩得多就先用身邊的字。
  const MAP_BUDGET = 3, MAP_SYNC = 160000, MAP_MIN = 300;
  const MAPK = {
    F: { water: [96, 120, 136, 0.1], coast: [36, 34, 32, 0.85], rock: [34, 30, 26, 0.78], plant: [58, 66, 52, 0.55], crop: [132, 110, 60, 0.5], built: [140, 56, 38, 0.8], land: [96, 86, 72, 0.3] },
    B: { black: [22, 40, 60, 0.95], wall: [118, 100, 76, 0.62], deep: [0, 0, 0, 0], bone: [232, 220, 196, 0.78], road: [214, 190, 144, 0.6], open: [176, 154, 116, 0.42], lit: [250, 218, 152, 0.95] },
  };
  const N4E = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const POP = (() => { const a = new Uint8Array(256); for (let i = 1; i < 256; i++) a[i] = (i & 1) + a[i >> 1]; return a; })();   // 一個位元組裡有幾格走過
  function mapClass(ch, d, back) {
    if (back) { if (ch === '黑') return 'black'; if (ch === '骨') return 'bone'; if (ch === '坦') return 'road'; if (ch === '結' || ch === '株' || ch === '華' || ch === '囟' || ch === '罅') return 'lit'; return d && d.walk > 0 && ch !== '壁' ? 'open' : 'wall'; }
    if (!d) return 'land'; if (d.kind === 'water') return 'water'; if (d.crop || ch === '田') return 'crop'; if ('磚門墟甓床灶窯櫃窗'.indexOf(ch) >= 0) return 'built'; if (d.kind === 'rock' || !(d.walk > 0)) return 'rock'; if (d.kind === 'plant' || d.kind === 'tree') return 'plant'; return 'land';
  }
  function mapJob(g, back) {   // 一張地圖的工作：先數走過幾格、定範圍，之後 mapStep() 一塊一塊塗
    const C = g.ch2, U = root.U, w = back ? (C && C.back) : (g.front || g.world); if (!w || !w.explored || !U || !w.get) return null;
    let n = 0; for (const bits of w.explored.values()) for (const v of bits) n += POP[v];
    if (n < MAP_MIN) return null;
    const knots = back && w.knots ? w.knots : [];
    let R = back ? ((w.P && w.P.R) || 0) : ((root.G && root.G.WORLD_R) || 0); for (const K of knots) R = Math.max(R, Math.abs(K.x) * 1.22, Math.abs(K.y) * 1.22); R = Math.ceil((R || 1250) * 1.02);
    const M = 2 * R + 1, Bn = Math.min(M, 1024), stride = Math.max(1, Math.floor(M / Bn));   // 縮小時隔幾格取一格（一個點蓋好幾格，不必格格都看）
    return { g, back, w, keys: [...w.explored.keys()], i: 0, n, R, M, Bn, s: Bn / M, stride, im: new ImageData(Bn, Bn), pc: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], done: false, map: null };
  }
  function mapStep(J, budget) {   // 塗到時間用完（budget 毫秒）；塗完就合成。回傳做完了沒
    if (J.done) return true;
    const U = root.U, DB = root.G ? root.G.DB : {}, w = J.w, back = J.back, pal = back ? MAPK.B : MAPK.F, D = J.im.data, plate = back && w.P && w.P.plateAt ? w.P.plateAt : null, t0 = Date.now(), CHK = 16, st = J.stride;
    while (J.i < J.keys.length) {
      const bits = w.explored.get(J.keys[J.i]), [ci, cj] = U.unkey(J.keys[J.i]), x0 = ci * CHK, y0 = cj * CHK; J.i++;
      if (bits) for (let yy = (st - ((y0 % st) + st) % st) % st; yy < CHK; yy += st) for (let xx = (st - ((x0 % st) + st) % st) % st; xx < CHK; xx += st) {
        const i = yy * CHK + xx; if (!((bits[i >> 3] >> (i & 7)) & 1)) continue;
        const x = x0 + xx, y = y0 + yy, u = x + J.R, v = y + J.R; if (u < 0 || v < 0 || u >= J.M || v >= J.M) continue;
        const ch = w.get(x, y); let cls = mapClass(ch, DB[ch], back);
        if (back && cls === 'wall') { let edge = false; for (const [ex, ey] of N4E) { const c2 = w.get(x + ex * st, y + ey * st), d2 = DB[c2]; if (c2 !== '壁' && d2 && d2.walk > 0) { edge = true; break; } } if (!edge) cls = 'deep'; }   // 壁外的實心石不畫
        else if (!back && cls !== 'water') { for (const [ex, ey] of N4E) { const d2 = DB[w.get(x + ex * st, y + ey * st)]; if (d2 && d2.kind === 'water') { cls = 'coast'; break; } } }   // 岸：挨著水的陸地
        const col = pal[cls]; if (!col[3]) continue; const p = (((v * J.s) | 0) * J.Bn + ((u * J.s) | 0)) * 4;
        D[p] = col[0]; D[p + 1] = col[1]; D[p + 2] = col[2]; D[p + 3] = Math.max(D[p + 3], Math.round(col[3] * 255));
        if (plate) { const q = plate(x, y); if (q >= 0 && q < 3) { J.pc[q][0] += x; J.pc[q][1] += y; J.pc[q][2]++; } }
      }
      if (Date.now() - t0 > budget) return false;
    }
    while (!J.done) { if (Date.now() - t0 > budget) return false; mapFinish(J); }   // 塗完再合成，一格做一段
    return true;
  }
  function vista(back) {   // 丙：沒走過的地方很淡的意象——地上幾道遠山（下濃上淡、山腳一抹霧），紙背幾道淡赭的岩脈與墨暈
    const c = document.createElement('canvas'); c.width = c.height = TX; const v = c.getContext('2d');
    if (!back) {
      for (let r = 0; r < 8; r++) {
        const y0 = TX * (0.1 + r * 0.115), amp = 26 + 46 * rnd(r, 1, 521), ph = rnd(r, 2, 521) * 6, gr = v.createLinearGradient(0, y0 - amp, 0, y0 + 80); gr.addColorStop(0, 'rgba(58,52,44,0.2)'); gr.addColorStop(1, 'rgba(58,52,44,0)');
        v.fillStyle = gr; v.beginPath(); v.moveTo(0, y0 + 80); for (let i = 0; i <= 48; i++) v.lineTo(i / 48 * TX, y0 - amp * Math.pow(Math.abs(Math.sin(i * 0.42 + ph)), 1.6) * (0.55 + 0.45 * Math.sin(i * 0.13 + r))); v.lineTo(TX, y0 + 80); v.closePath(); v.fill();
      }
      for (let i = 0; i < 10; i++) { v.globalAlpha = 0.5; v.drawImage(inkSpr(i % 6, '250,246,236'), rnd(i, 3, 522) * TX - 200, rnd(i, 4, 522) * TX - 60, 400, 120); }   // 霧
    } else {
      for (let i = 0; i < 30; i++) { v.globalAlpha = 0.3; const r = 90 + 150 * rnd(i, 1, 523); v.save(); v.translate(rnd(i, 2, 523) * TX, rnd(i, 3, 523) * TX); v.rotate((rnd(i, 8, 523) - 0.5) * 0.5); v.drawImage(inkSpr(i % 6, '96,80,60'), -r, -r * 0.28, r * 2, r * 0.56); v.restore(); }   // 一層一層的岩層（扁的淡赭）
      v.globalAlpha = 1; v.strokeStyle = 'rgba(160,134,100,0.2)'; v.lineCap = 'round'; v.lineJoin = 'round';
      for (let i = 0; i < 22; i++) { let x = rnd(i, 4, 524) * TX, y = rnd(i, 5, 524) * TX, a = rnd(i, 6, 524) * 6.283; v.lineWidth = 1 + 2 * rnd(i, 7, 524); v.beginPath(); v.moveTo(x, y); for (let k = 0; k < 14; k++) { a += (rnd(i, k, 525) - 0.5) * 0.9; x += Math.cos(a) * 26; y += Math.sin(a) * 26; v.lineTo(x, y); } v.stroke(); }   // 岩脈
    }
    return c;
  }
  function mapFinish(J) {   // 合成（分四格做，免得立冬之戰裡頓一下）：紙 → 沒走過那裡的淡山水 → 暈開的墨＋實的墨 → 地圖上的字 → 地標 → 地縫 → 紙邊
    const g = J.g, C = g.ch2, w = J.w, back = J.back, DB = root.G ? root.G.DB : {}, R = J.R, M = J.M;
    if (!J.ph) {   // 第一格：紙、沒走過那裡的淡山水（先畫好）
      const cv = document.createElement('canvas'); cv.width = cv.height = J.Bn; cv.getContext('2d').putImageData(J.im, 0, 0);
      const t = document.createElement('canvas'); t.width = t.height = TX; const x = t.getContext('2d'), Rr = g.renderer, pap = Rr && Rr.makePaper ? Rr.makePaper(back) : null;
      x.fillStyle = back ? BLACK : PAPER; x.fillRect(0, 0, TX, TX); if (pap) { x.save(); x.scale(1.5, 1.5); x.fillStyle = x.createPattern(pap, 'repeat'); x.fillRect(0, 0, TX, TX); x.restore(); }
      J.vs = vista(back); J.cv = cv; J.t = t; J.ph = 1; return;
    }
    if (J.ph === 1) {   // 第二格：走過的地方把淡山水挖掉、邊上暈開（在小圖上暈開再放大，省功）
      const MK = 256, mk = document.createElement('canvas'); mk.width = mk.height = MK; const m = mk.getContext('2d'), vs = J.vs, v = vs.getContext('2d');
      m.imageSmoothingQuality = 'high'; m.filter = 'blur(2.5px)'; m.drawImage(J.cv, 0, 0, MK, MK); m.drawImage(J.cv, 0, 0, MK, MK); m.filter = 'none';
      v.globalCompositeOperation = 'destination-out'; v.globalAlpha = 1; v.imageSmoothingEnabled = true; v.drawImage(mk, 0, 0, TX, TX); v.drawImage(mk, 0, 0, TX, TX);
      J.t.getContext('2d').drawImage(vs, 0, 0); J.vs = null; J.ph = 2; return;
    }
    const cv = J.cv, t = J.t, x = t.getContext('2d');
    const at2 = (X, Y) => [(X + R + 0.5) / M * TX, (Y + R + 0.5) / M * TX];
    if (J.ph === 2) {   // 第三格：兩層墨、地圖上的字
      x.imageSmoothingEnabled = true; x.save(); x.filter = 'blur(4px)'; x.globalAlpha = 0.8; x.drawImage(cv, 0, 0, TX, TX); x.restore(); x.save(); x.globalAlpha = 0.85; x.drawImage(cv, 0, 0, TX, TX); x.restore();   // 一層暈開的墨，一層實的
      { const GN = 56, step = M / GN, fs = TX / GN * 0.78;   // 地圖上的字：走過的地方，每一小格寫一個那裡的字
        for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
          const X = Math.round(-R + (i + 0.5) * step + (rnd(i, j, 511) - 0.5) * step * 0.5), Y = Math.round(-R + (j + 0.5) * step + (rnd(i, j, 512) - 0.5) * step * 0.5); if (!w.isSeen(X, Y)) continue;
          const ch = w.get(X, Y), d = DB[ch]; if (!ch || ch === '白' || ch === '坦' || !d) continue; const k = mapClass(ch, d, back); if (back && k === 'wall') continue;
          const col = back ? (k === 'black' ? '#7fa2c4' : '#e6d6b4') : (k === 'water' ? 'rgba(70,96,116,0.55)' : k === 'built' ? '#8a3424' : '#3a2e24');
          const [px, py] = at2(X, Y); put(ch, col, px, py, fs * (0.8 + 0.4 * rnd(i, j, 513)), (rnd(i, j, 514) - 0.5) * 0.3, back ? 0.62 : 0.68, null, x);
        } }
      J.ph = 3; return;
    }
    // 第四格：地標、地縫、紙邊
    const label = (str, px, py, size, col, a) => { const arr = [...str]; arr.forEach((ch, i) => put(ch, col, px + (i - (arr.length - 1) / 2) * size * 0.98, py, size, 0, a, null, x)); };
    const corner = {}, c = C && C.crack ? C.crack(back ? 'back' : 'front') : null;
    if (back) {
      const st = C.st ? C.st() : {}, NAMES = ['大玄', '大幽', '玄丘'];
      J.pc.forEach(([sx, sy, nn], i) => { if (nn < 400 / (J.stride * J.stride)) return; const [px, py] = at2(sx / nn, sy / nn); label(NAMES[i], px, py, 30, 'rgba(216,201,168,0.9)', 0.55); });   // 三塊的名字（走過的才寫）
      const [hx, hy] = at2(0, 0); bloom(hx, hy, 40, '194,97,74', 0.5, x); put('囟', '#e08a6e', hx, hy, 26, 0, 0.9, null, x);
      for (const K of w.knots || []) { const [px, py] = at2(K.x, K.y); corner[K.id] = [clamp(px / TX, 0.05, 0.95), clamp(py / TX, 0.05, 0.95)]; bloom(px, py, 34, GOLD, 0.45, x); put('結', '#f0d696', px, py, 22, 0, 0.9, null, x); }
      for (const id in (st.trees || {})) { const T0 = st.trees[id]; if (!T0 || !T0.grown || T0.x == null) continue; const [px, py] = at2(T0.x, T0.y); bloom(px, py, 30, SKY, 0.5, x); put('株', '#e6eef6', px + 18, py - 14, 18, 0, 0.9, null, x); }
    } else {
      const p = g.player, zs = root.G && root.G.zones ? root.G.zones(w.seed) : [];
      for (const z of zs) { if (!(p.zones || {})[z.id]) continue; const [px, py] = at2(z.x, z.y); if (px < 20 || py < 20 || px > TX - 20 || py > TX - 20) continue; label(z.name, px, py, 20, 'rgba(110,44,30,0.85)', 0.85); }   // 去過的地方
      if (p.bed) { const [px, py] = at2(p.bed.x, p.bed.y); if (px > 0 && py > 0 && px < TX && py < TX) { bloom(px, py, 26, AMBER, 0.45, x); put('家', '#7a2e20', px, py, 22, 0, 0.95, null, x); } }
    }
    let rift = [0.5, 0.5]; if (c) { const [rx, ry] = at2(c[0] + 1, c[1]); rift = [rx / TX, ry / TX]; if (back) corner.NW = [clamp(rift[0], 0.05, 0.95), clamp(rift[1], 0.05, 0.95)];   // 地縫（天柱下）在它真的位置撕開一道；紙背的西北就是這裡（手上那截繫在縫邊）
      x.save(); x.translate(rx, ry); x.strokeStyle = back ? 'rgba(239,230,210,0.9)' : 'rgba(20,16,12,0.9)'; x.lineWidth = 4; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-26, -18); x.lineTo(-7, -3); x.lineTo(-12, 8); x.lineTo(10, 17); x.lineTo(24, 29); x.stroke(); x.restore(); if (!back) put('柱', '#3a2c22', rx, ry - 34, 22, 0, 0.9, null, x); }
    const e = x.createRadialGradient(TX / 2, TX / 2, TX * 0.3, TX / 2, TX / 2, TX * 0.74); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, back ? 'rgba(0,0,0,0.6)' : 'rgba(110,80,40,0.35)'); x.fillStyle = e; x.fillRect(0, 0, TX, TX);   // 紙邊舊一點
    J.map = { tex: t, corner, rift }; J.done = true; J.im = null; J.cv = null; J.t = null; J.vs = null;
  }
  const MAP_STALE = 15 * 60 * 1000;   // 背景裡畫好的地圖，翻紙時過了這麼久（真的時間）就重畫一次（走過的地方多了）
  const MAPB = { g: null, t: 0, F: undefined, B: undefined };   // 背景裡畫的兩張（F 地上、B 紙背；null＝走得太少、不畫）
  const mapReset = (g) => { MAPB.g = g; MAPB.t = Date.now(); MAPB.F = undefined; MAPB.B = undefined; };
  function prep(g) {   // back.js 在翻紙時每一格叫一次：先地上、再紙背，各自塗到時間用完就停
    if (MAPB.g !== g || Date.now() - MAPB.t > MAP_STALE) mapReset(g);
    try {
      if (MAPB.F === undefined) { MAPB.F = mapJob(g, false); return; } if (MAPB.F && !MAPB.F.done) { mapStep(MAPB.F, MAP_BUDGET); return; }
      if (MAPB.B === undefined) { MAPB.B = mapJob(g, true); return; } if (MAPB.B && !MAPB.B.done) mapStep(MAPB.B, MAP_BUDGET);
    } catch (e) { console.error(e); MAPB.F = MAPB.F && MAPB.F.done ? MAPB.F : null; MAPB.B = MAPB.B && MAPB.B.done ? MAPB.B : null; }
  }
  function getMap(g, back) {   // 開演時：背景裡畫好的就拿來用；沒畫完、剩得不多（MAP_SYNC 格以內）就當場畫完；剩得多先用身邊的字
    if (MAPB.g !== g) mapReset(g);
    const slot = back ? 'B' : 'F';
    try {
      if (MAPB[slot] === undefined) MAPB[slot] = mapJob(g, back);
      const J = MAPB[slot]; if (!J) return null;
      if (!J.done) { const left = (J.keys.length - J.i) * 256 / (J.stride * J.stride); if (left > MAP_SYNC) return null; mapStep(J, 1e9); }
      return J.map;
    } catch (e) { console.error(e); MAPB[slot] = null; return null; }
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
  // caps：[起, 迄, 字幕 html, 樣式]；title：[起, 迄, 大字, 小字, 樣式]；swap：換場的時刻；len：多長；cam(t)：鏡頭（v0.10.81：推近、慢慢晃、出事那一下震一震）
  // v0.10.81 只換畫面：字幕的時間、換場、提示聲、結局音樂（ch2/endmusic.js 的 SCENES.marks）都照原本的點
  const SAY = (who, line) => '<span class="who">' + who + '</span>' + line, SRC = (s) => '<span class="src">' + s + '</span>';
  const ZUO = () => SRC(T_('《左傳·隱公元年》', 'Zuozhuan, Duke Yin, year one', '『左伝』隠公元年'));
  const RAIN = Array.from({ length: 110 }, (_, i) => ({ u: rnd(i, 1, 51) * 0.55, v: rnd(i, 2, 51) * 0.55, t0: 2.6 + rnd(i, 3, 51) * 3.6, vx: (rnd(i, 4, 51) - 0.5) * 120, vy: 40 + rnd(i, 5, 51) * 160, r: (rnd(i, 6, 51) - 0.5) * 3, q: rnd(i, 7, 51) }));
  function snapBurst(p, t0, t, dir) {   // 繩斷那一刻：一道白光順著繩炸開、一圈震開的光
    const u = seg(t, t0, t0 + 1.3); if (u <= 0 || u >= 1) return; const f = 1 - u;
    lit(p[0], p[1], 110 + 320 * eOut(u), '255,232,206', 0.9 * f * f);
    ray(p[0], p[1], dir, 60 + 560 * eOut(u), 26, '255,240,222', 0.85 * f * f); ray(p[0], p[1], dir + Math.PI, 60 + 560 * eOut(u), 26, '255,240,222', 0.85 * f * f);
    ring(p[0], p[1], 30 + 230 * eOut(u), 6 * f, '255,210,186', 0.45 * f, 0.8);   // v0.10.83（乙）收小，不跨出紙外
  }
  const SCENES = {
    fan: () => ({
      len: 13.5, swap: 10.6,
      caps: [
        [2.4, 7.0, T_('后土拉緊了總繩。四條維一起往西北收，紙翻了過去。', 'Houtu hauls on the headrope. All four cords draw in towards the northwest, and the paper turns over.', '后土が総縄を引きしぼる。四本の維がそろって北西へ収まり、紙がめくり返った。')],
        [7.3, 10.2, T_('地上的光沉到底下，幽都翻到了上面。', 'The light above sinks to the bottom; Youdu rises to the top.', '表の光は底に沈み、幽都が上になる。')],
        [10.9, 13.4, T_('一回神，你又站在地縫旁，四條維都還繫著，回到了立冬前三天。', 'When you come to, you are standing by the rift again, all four cords still tied: three days before the Start of Winter.', '我に返ると、また裂け目のそばに立っていて、四本の維は結ばれたまま。立冬の三日前に戻っている。'), 'ink'],
      ],
      title: [7.6, 10.3, '翻', T_('', 'Turned over', '')],
      cam: (t) => ({ z: 1.03 + 0.06 * ease(seg(t, 2.0, 6.2)) - 0.04 * ease(seg(t, 6.2, 10.4)) + punch(t, 4.7, 0.035), r: 0.006 * Math.sin(t * 0.6), x: 14 * Math.sin(t * 0.31), y: 9 * Math.cos(t * 0.37) }),
      draw(t, S) {
        const flip = ease(seg(t, 2.0, 7.4)), th = Math.PI * flip, tilt = lerp(-S.tilt, -S.tilt * 1.8, flip) * Math.PI / 180, sink = ease(seg(t, 5.2, 9)), rise = ease(seg(t, 6.6, 9.4)), gone = 1 - seg(t, 9.2, 10.4);
        nocturne(t, { fly: 0.12 + 0.75 * rise, mist: 0.7, flyRgb: '255,214,140' });
        const pool = [W / 2, H / 2 + 140 + 460 * sink];   // 地上的光沉到底下：一池金光往畫面底下落、往上射幾道光
        lit(pool[0], pool[1], 820, AMBER, 0.5 * (0.35 + 0.65 * sink) * gone, 1.5);
        for (let i = 0; i < 7; i++) ray(pool[0] + (i - 3) * 80, pool[1] + 60, -Math.PI / 2 + (i - 3) * 0.14 + 0.04 * Math.sin(t * 0.8 + i), 1000, 150, AMBER, 0.16 * sink * gone);
        const P = sheetPts(th, W / 2, H / 2 + 30, 440, tilt, 1700);
        if (rise > 0) for (let i = 0; i < 6; i++) wash(i, '6,6,10', W / 2 + Math.cos(i * 1.05 + t * 0.1) * 320 * rise, H / 2 + Math.sin(i * 1.05) * 220 * rise, 420 + 620 * rise, 0.55 * rise);   // 幽都的暗從紙背那頭漫上來
        const pull = win(t, 2.0, 8.6, 0.6);
        for (const id of KIDS) {   // 四條維往西北收；金光一節一節順著繩往紙那頭跑
          const a = P[id], b = [W / 2 + (a[0] - W / 2) * 0.2, H + 140], k = 0.9 * (1 - seg(t, 8.4, 9.6)), s = id.charCodeAt(0) + id.charCodeAt(1);
          rope(a, b, 0, k, s, 0.35 + 0.65 * pull);
          for (let j = 0; j < 3; j++) { const f = (t * 0.85 + j / 3 + s * 0.013) % 1; lit(lerp(b[0], a[0], f), lerp(b[1], a[1], f), 54, GOLD, 0.85 * k * pull * Math.sin(Math.PI * f)); }
        }
        for (let i = 0; i < 10; i++) {   // 風：幾筆乾墨從右下掃向左上（翻的方向）
          const t0 = 2.1 + i * 0.4, u = seg(t, t0, t0 + 1.4); if (u <= 0 || u >= 1) continue;
          const x0 = W * (0.72 + 0.32 * rnd(i, 2, 331)), y0 = H * (0.22 + 0.7 * rnd(i, 1, 331)), Ln = 620 + 520 * rnd(i, 3, 331), dx = -Ln * 0.93, dy = -Ln * 0.37, s0 = eOut(u), s1 = eOut(clamp(u * 1.6 - 0.45));
          brush(curve([x0 + dx * s1, y0 + dy * s1], [x0 + dx * (s0 + s1) / 2, y0 + dy * (s0 + s1) / 2 - 50], [x0 + dx * s0, y0 + dy * s0], 16), 8 + 16 * rnd(i, 4, 331), '#d8c8a6', 0.2 * Math.sin(Math.PI * u), 340 + i, 'rgba(0,0,0,0.5)');
        }
        sheet(P, S, (back) => { if (back) for (const id of KIDS) { const [u, v] = S.corner[id]; bloom(u, v, 0.08, GOLD, 0.6 + 0.4 * Math.sin(t * 2 + u * 9)); } });
        if (rise > 0 && t >= 6.6) for (const id of KIDS) {   // 幽都的螢從四角升起來
          const c = atB(P, S.corner[id][0], S.corner[id][1]); lit(c[0], c[1], 160, GOLD, 0.35 * rise * (0.7 + 0.3 * Math.sin(t * 2.2 + c[0])));
          for (let j = 0; j < 5; j++) { const f = ((t - 6.6) * 0.35 + j / 5 + id.charCodeAt(1) * 0.07) % 1, x = c[0] + 40 * Math.sin(f * 9 + j), y = c[1] - f * 420; lit(x, y, 22, '255,226,150', rise * Math.sin(Math.PI * f) * 0.9); lit(x, y, 4, '255,250,230', rise * Math.sin(Math.PI * f)); }
        }
        const edge = Math.exp(-Math.pow((th - Math.PI / 2) / 0.22, 2));   // 翻到側面那一下：一道白光、橫著的光暈
        if (edge > 0.02) { dc.save(); dc.globalAlpha = edge; dc.strokeStyle = 'rgba(255,244,214,0.95)'; dc.lineWidth = 6; dc.beginPath(); dc.moveTo(P.NE[0], P.NE[1]); dc.lineTo(P.SW[0], P.SW[1]); dc.stroke(); dc.restore(); lit(W / 2, H / 2 + 30, 160, '255,246,222', 0.9 * edge, 7); lit(W / 2, H / 2, 820, '255,241,200', 0.4 * edge); }
        { const u = seg(t, 4.7, 6.4); if (u > 0 && u < 1) { ring(W / 2, H / 2 + 30, 160 + 1000 * eOut(u), 14 * (1 - u), '255,232,190', 0.55 * (1 - u), 0.5); ring(W / 2, H / 2 + 30, 80 + 700 * eOut(u), 6 * (1 - u), '255,250,235', 0.4 * (1 - u), 0.5); } }   // 一圈震開的光
        for (const r of RAIN) {   // 翻起來的那一角：字一片一片剝下來，有的被風捲走、有的朝鏡頭飛過來
          const u = t - r.t0; if (u < 0 || u > 3.4 || !S.F.length) continue;
          const P0 = sheetPts(Math.PI * ease(seg(r.t0, 2.0, 7.4)), W / 2, H / 2 + 30, 440, tilt, 1700), p0 = at(P0, r.u, r.v), q = S.F[Math.floor(r.q * S.F.length)], near = r.q > 0.8, fade = 1 - u / 3.4;
          const x = p0[0] + r.vx * u * (near ? 2.4 : 1.2) - (r.q > 0.4 ? 160 * u * u : 0) + Math.sin(u * 2.4 + r.q * 9) * 50 * u, y = p0[1] + (near ? r.vy * 0.5 * u - 60 * u : r.vy * u + 200 * u * u);
          scrap(q.ch, q.ink, x, y, near ? 30 + 40 * u : 24 + 6 * r.q, r.r * u * 1.4, 0.92 * fade * (near ? clamp(1.3 - u * 0.6) : 1), q.lit ? 'rgba(' + AMBER + ',0.8)' : null);
        }
        { const u = eOut(seg(t, 7.7, 8.9)), a = win(t, 7.6, 10.3, 0.7);   // 「翻」：一筆金色的圓相繞過大字
          if (a > 0 && u > 0) { const n = 48, pts = Array.from({ length: n + 1 }, (_, i) => { const ang = -2.2 + i / n * Math.PI * 1.86, rr = S.tR * (1.45 + 0.06 * Math.sin(i * 0.7)); return [W / 2 + Math.cos(ang) * rr, S.tY + Math.sin(ang) * rr * 0.96]; }); stroke(pts, u, 22, '#d8b062', 0.75 * a, 351, 'rgba(60,40,10,0.6)'); lit(W / 2, S.tY, S.tR * 2.4, GOLD, 0.28 * a); } }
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
      cam: (t) => t >= 12.9 ? { z: 1.02 + 0.03 * ease(seg(t, 12.9, 15.8)), x: 6 * Math.sin(t * 0.4), y: 0 }
        : { z: 1.03 + 0.05 * ease(seg(t, 0.4, 4.4)) - 0.04 * ease(seg(t, 6, 10.5)) + [1.8, 2.4, 3.0, 3.6].reduce((s, a) => s + punch(t, a, 0.022, 9), 0) + punch(t, 4.55, 0.04, 5), r: 0.004 * Math.sin(t * 0.5), x: 10 * Math.sin(t * 0.29), y: 8 * Math.cos(t * 0.33) },
      draw(t, S) {
        if (t >= 12.9) { beige(S, t); return; }
        const SNAP = [1.8, 2.4, 3.0, 3.6], fall = ease(seg(t, 4.0, 4.6)), bu = seg(t, 4.55, 5.3), bounce = Math.sin(Math.PI * bu) * (1 - bu), up = ease(seg(t, 10.9, 12.9));
        nocturne(t, { top: '#03050a', bot: '#0b0d11', cloud: '54,60,68', mist: 0.5, mistRgb: '96,104,114', fly: 0.3 * (1 - seg(t, 5, 9)) });
        const tilt = (-S.tilt * (1 - fall) + 1.4 * bounce) * Math.PI / 180, half = 470 * (1 + 0.025 * bounce), cy = H / 2 + 1150 * up;   // 往上爬：紙往下退
        const P = sheetPts(Math.PI, W / 2, cy, half, tilt), C0 = atB(P, 0.5, 0.5), dim = {};
        KIDS.forEach((id, i) => { dim[id] = 1 - seg(t, 5.8 + i * 0.6, 6.6 + i * 0.6); });
        if (t > 4.5 && t < 7.2) { const u = seg(t, 4.55, 7.2); for (let i = 0; i < 14; i++) { const ang = i / 14 * 6.283 + rnd(i, 5, 81), r0 = half + 380 * eOut(u) * (0.5 + rnd(i, 6, 81)); wash(i, '96,90,82', W / 2 + Math.cos(ang) * r0 * 1.2, cy + Math.sin(ang) * r0 * 0.75, 140 + 220 * u, 0.5 * (1 - u), ang, 0.6); } }   // 紙落回去，四邊揚起一圈塵
        sheet(P, S, () => { for (const id of KIDS) { const [u, v] = S.corner[id]; bloom(u, v, 0.1, GOLD, 0.75 * dim[id]); put('華', '#ffffff', u, v, 0.04, 0, 0.3 + 0.7 * dim[id], dim[id] > 0.2 ? 'rgba(' + GOLD + ',0.9)' : null); } });
        KIDS.forEach((id, i) => {   // 若華暗下去：花瓣一片片掉、冒一縷煙
          const a = atB(P, S.corner[id][0], S.corner[id][1]), t0 = 5.8 + i * 0.6, u = seg(t, t0, t0 + 2.6); if (u <= 0 || u >= 1) return;
          for (let j = 0; j < 6; j++) { const w = clamp(u * 1.5 - j * 0.08); if (w <= 0 || w >= 1) continue; petal(a[0] + (rnd(j, i, 361) - 0.5) * 60 + Math.sin(w * 5 + j) * 40, a[1] + w * (220 + 160 * rnd(j, i, 362)), 22 + 10 * rnd(j, i, 363), w * 4 + j, (1 - w) * 0.9, Math.cos(w * 7 + j), w > 0.35); }
          wash(i + 1, '150,150,150', a[0] + 30 * Math.sin(u * 4), a[1] - 140 * u, 50 + 90 * u, 0.45 * Math.sin(Math.PI * u), 0.2 * Math.sin(u * 3), 1.9);
        });
        KIDS.forEach((id, i) => {   // 四股繩從地縫拉到四角；一股一股斷（斷前繃得發亮、發抖）
          const a = atB(P, S.corner[id][0], S.corner[id][1]), c = seg(t, SNAP[i], SNAP[i] + 0.45), seed = 7 + i, m = [lerp(C0[0], a[0], 0.5), lerp(C0[1], a[1], 0.5)], dir = Math.atan2(a[1] - C0[1], a[0] - C0[0]);
          if (c <= 0) { const sh = t > SNAP[i] - 0.5 ? (rnd(Math.floor(t * 60), i, 97) - 0.5) * 4 : 0; rope([a[0] + sh, a[1]], C0, 0, 1, seed, 0.6 + 0.4 * Math.sin(t * 9)); lit(m[0], m[1], 70, '255,200,160', 0.8 * seg(t, SNAP[i] - 0.5, SNAP[i])); return; }
          const r = 0.5 * eOut(c);
          rope(a, [lerp(m[0], a[0], r), lerp(m[1], a[1], r) + 30 * c], 40 * c, 1 - 0.3 * c, seed, 0);
          rope(C0, [lerp(m[0], C0[0], r), lerp(m[1], C0[1], r) + 30 * c], 40 * c, 1 - 0.3 * c, seed + 20, 0);
          snapBurst(m, SNAP[i], t, dir); snapFx(m, seg(t, SNAP[i], SNAP[i] + 1.1), dir, seed);
        });
        if (t > 4.5 && t < 6.2) { const u = seg(t, 4.55, 6.2); for (let i = 0; i < 40; i++) { const a = rnd(i, 1, 81) * Math.PI * 2, r = half * 1.05 + 300 * eOut(u) * (0.4 + rnd(i, 2, 81)); put('土石礫塵'[i % 4], '#7a6e5e', W / 2 + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, 20 + 14 * rnd(i, 3, 81), a + u * 3, 0.75 * (1 - u)); } }   // 揚起的土
        const turn = ease(seg(t, 9.4, 11.6)), RP = atB(P, S.rift[0], S.rift[1]), atRift = Math.hypot(S.rift[0] - 0.5, S.rift[1] - 0.5) > 0.08, hx = atRift ? RP[0] - 40 : C0[0], hy = atRift ? RP[1] + 90 : C0[1] - 150, live1 = seg(t, 0.6, 1.6);   // v0.10.83 后土站在天柱下（地縫真的位置）   // 后土說完那句才背過身去，暈開、散成一點一點的光
        wash(2, '4,4,6', hx, hy, 150, 0.9 * live1 * (1 - 0.6 * turn), 0, 0.55); wash(4, '4,4,6', hx + 210, hy - 70, 105, 0.85 * live1 * (1 - 0.5 * seg(t, 6, 9)), 0, 0.6);   // v0.10.83（乙）名字底下墊一團墨，不跟底下的地圖疊在一起
        lit(hx, hy, 230, '217,192,138', 0.5 * (1 - turn) * live1);
        dc.save(); dc.translate(hx, hy); dc.scale(1 - 0.55 * turn, 1); word('后土', '#d9c08a', 0, 0, 66, (1 - 0.7 * turn) * live1, '#8d7a5a'); dc.restore();
        if (turn > 0) for (let i = 0; i < 36; i++) { const d = clamp(turn * 1.3 - rnd(i, 1, 371) * 0.3); if (d <= 0 || d >= 1) continue; lit(hx + (rnd(i, 2, 371) - 0.5) * 120 + d * (180 + 260 * rnd(i, 3, 371)), hy + (rnd(i, 4, 371) - 0.5) * 60 - d * (60 + 140 * rnd(i, 5, 371)), 9 + 10 * rnd(i, 6, 371), '217,192,138', 0.85 * (1 - d) * live1); }
        word('噎鳴', '#cfdcb4', hx + 210, hy - 70, 44, (1 - 0.5 * seg(t, 6, 9)) * live1, 'rgba(120,140,100,0.8)');
        { const ak = seg(t, 4.3, 5.6) * (1 - up); if (ak > 0) { dc.save(); dc.fillStyle = '#9a968e'; for (let i = 0; i < 60; i++) { const f = (rnd(i, 1, 451) + (t - 4.3) * (0.05 + 0.05 * rnd(i, 2, 451))) % 1, x = rnd(i, 3, 451) * W + 50 * Math.sin(t * 0.6 + i), y = f * (H + 80) - 40, z = 0.6 + rnd(i, 4, 451); dc.globalAlpha = ak * 0.5 * Math.sin(Math.PI * f) * z; dc.beginPath(); dc.ellipse(x, y, 2.4 * z, 1.4 * z, t + i, 0, 7); dc.fill(); } dc.restore(); } }   // 紙落回去以後，灰一點一點往下飄
        if (up > 0) climb(t, up);
        tint('120,140,172', 0.25 * (1 - up));   // 斷：整片偏冷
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
      cam: (t) => { const tun = win(t, 5.7, 13.1, 0.9); return { z: 1.03 + 0.05 * ease(seg(t, 0.4, 5.4)) * (1 - tun) + 0.02 * tun + 0.035 * tun * ease(seg(t, 8.6, 10.6)) + 0.03 * ease(seg(t, 12.7, 17)), x: tun * (lerp(24, -24, seg(t, 5.7, 9.2)) + 150 * ease(seg(t, 11.3, 13.1))) + 10 * Math.sin(t * 0.3), y: 8 * Math.cos(t * 0.34), r: 0.003 * Math.sin(t * 0.45) }; },
      draw(t, S) {
        const sc = 1 - seg(t, 5.5, 6.5), tun = win(t, 5.7, 13.1, 0.9), day = ease(seg(t, 12.7, 14.4)), a = Math.max(sc, day);
        nocturne(t, { fly: 0.7 * (1 - day), mist: 0.5 });
        if (day > 0) dawn(t, day);
        if (a > 0) {
          const lit1 = ease(seg(t, 1.2, 5.0)), tilt = -S.tilt * (1 - ease(seg(t, 1.8, 4.6))) * Math.PI / 180, P = sheetPts(Math.PI, W / 2, H / 2, 450, tilt), C0 = atB(P, 0.5, 0.5);
          dc.save(); dc.globalAlpha = a;
          for (const id of KIDS) beam(atB(P, S.corner[id][0], S.corner[id][1]), 0.25 + 0.75 * lit1, t);
          sheet(P, S, () => {   // 透：像燈籠紙從背後打亮——紙亮起來，正面的墨字反著透出來，四角的株最亮
            const th = lit1 * (day > 0 ? 0.8 : 1);
            if (th > 0) {
              const gl = dc.createRadialGradient(0.5, 0.5, 0.05, 0.5, 0.5, 0.75); gl.addColorStop(0, 'rgba(246,236,212,1)'); gl.addColorStop(1, 'rgba(226,214,190,1)');
              dc.save(); dc.globalAlpha *= 0.82 * th; dc.fillStyle = gl; dc.fillRect(0, 0, 1, 1); dc.restore();
              dc.save(); dc.globalCompositeOperation = 'multiply'; dc.globalAlpha *= 0.85 * th; dc.translate(1, 0); dc.scale(-1, 1); dc.drawImage(S.texF, 0, 0, 1, 1); dc.restore();
              dc.save(); dc.globalAlpha *= 0.35 * th; dc.globalCompositeOperation = 'multiply'; dc.drawImage(S.texB, 0, 0, 1, 1); dc.restore();   // 紙背自己的字淡淡壓在上面
            }
            dc.save(); dc.globalCompositeOperation = 'screen'; for (const id of KIDS) { const [u, v] = S.corner[id]; bloom(u, v, 0.1 + 0.45 * lit1, day > 0 ? SKY : '255,240,205', 0.55 + 0.35 * lit1); } dc.restore();
            for (const id of KIDS) { const [u, v] = S.corner[id]; put('株', th > 0.5 ? '#5a6a78' : '#eef4fa', u, v, 0.05, 0, 1, th > 0.5 ? null : 'rgba(159,179,200,0.9)'); }
            if (day > 0) { dc.save(); dc.globalCompositeOperation = 'multiply'; dc.globalAlpha *= 0.3 * day; dc.fillStyle = 'rgb(' + SKY + ')'; dc.fillRect(0, 0, 1, 1); dc.restore(); }
          });
          S.seven.forEach(([u, v], i) => {   // 七竅：一竅一竅亮起來，各射一道光往上穿
            const p = atB(P, u, v), k = ease(seg(t, 1.2 + i * 0.22, 2.2 + i * 0.22));
            lit(p[0], p[1], 64, '255,246,224', 0.9 * k); lit(p[0], p[1], 9, '255,255,250', k);
            ray(p[0], p[1], -Math.PI / 2 + (u - 0.5) * 1.6 + 0.03 * Math.sin(t * 0.9 + i), 1100, 80 + 50 * k, '255,244,214', 0.3 * k);
          });
          lit(C0[0], C0[1], 380, '255,240,205', 0.42 * lit1);
          for (const id of KIDS) rope(atB(P, S.corner[id][0], S.corner[id][1]), C0, 130 * ease(seg(t, 1.8, 4.6)), 0.85, id.charCodeAt(0), 0.3 * (1 - lit1));   // 繩鬆了，垂下來
          if (t > 1.6) for (let i = 0; i < 34; i++) {   // 若華的花瓣順著光往上飄
            const f = ((t - 1.6) * 0.14 + rnd(i, 1, 401)) % 1, x = C0[0] + (rnd(i, 2, 401) - 0.5) * 380 + Math.sin(t * 0.8 + i) * 60, y = C0[1] + 140 - f * 980;
            petal(x, y, 16 + 14 * rnd(i, 3, 401), t * 1.2 + i, Math.sin(Math.PI * f) * 0.85 * lit1 * (1 - 0.4 * day), Math.cos(t * 2.3 + i));
          }
          if (day > 0) { word('噎鳴', '#46523a', C0[0] + 120, C0[1] - 110, 48, day, 'rgba(255,252,236,0.95)'); lit(C0[0] + 120, C0[1] - 230, 260, SKY, 0.4 * day); }
          dc.restore();
        }
        if (tun > 0) tunnel(t, tun);
        { const fl = ease(seg(t, 12.0, 12.9)) * (1 - ease(seg(t, 13.0, 14.3))); if (fl > 0) { lit(W * 0.15, H / 2, 1700, '255,255,255', 0.8 * fl, 1.3); dc.save(); dc.globalAlpha = 0.85 * fl; dc.fillStyle = 'rgb(244,246,248)'; dc.fillRect(-200, -200, W + 400, H + 400); dc.restore(); } }   // v0.10.82 洩洩：隧口的天光漫成一片白，再退成天亮（獨立一層，不跟著隧淡掉）
        { const ta = win(t, 14.5, 16.6, 0.7); if (ta > 0) {   // 「透」：大字後頭一圈天光、幾道慢慢轉的光
          lit(W / 2, S.tY, S.tR * 3, '255,246,224', 0.35 * ta);
          for (let i = 0; i < 12; i++) ray(W / 2, S.tY, i / 12 * 6.283 + t * 0.06, S.tR * (3 + rnd(i, 1, 411) * 1.5), 40, '255,244,214', 0.12 * ta);
          ring(W / 2, S.tY, S.tR * (1.6 + 0.4 * seg(t, 14.5, 16.6)), 3, '255,244,214', 0.35 * ta, 1);
        } }
        grain(0.9 - 0.4 * day);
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
  function dawn(t, k) {   // 透以後：天亮了——淡藍到米白的天，白霧一團一團飄，天光從上頭斜下來
    dc.save(); dc.globalAlpha = k; const gr = dc.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#9fb3c6'); gr.addColorStop(0.55, '#d9dcd6'); gr.addColorStop(1, '#efe5cf'); dc.fillStyle = gr; dc.fillRect(-200, -200, W + 400, H + 400);
    for (let i = 0; i < 9; i++) { const sp = 10 + rnd(i, 1, 421) * 16, r = 300 + rnd(i, 2, 421) * 300, span = W + 2 * r, x = ((rnd(i, 3, 421) * span + sp * t) % span) - r, y = H * (0.15 + 0.75 * rnd(i, 4, 421)); wash(i, '255,255,252', x, y, r, 0.7, 0, 0.45); }
    for (let i = 0; i < 6; i++) ray(W * (0.1 + i * 0.13), -100, Math.PI / 2 - 0.35, 1500, 200, '255,250,235', 0.14);
    dc.restore();
  }
  function beige(S, t) {   // 斷的最後：回到地上的紙；紙邊一圈舊墨暈，「斷」字後頭一筆朱砂斜斬
    dc.fillStyle = PAPER; dc.fillRect(-200, -200, W + 400, H + 400);
    dc.save(); dc.globalAlpha = 0.5 * (1 - seg(t, 14.6, 15.8)); const k = 1.9; dc.drawImage(S.texF, W / 2 - TX * k / 2, H / 2 - TX * k / 2, TX * k, TX * k); dc.restore();
    const e = dc.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.9); e.addColorStop(0, 'rgba(239,229,207,0.85)'); e.addColorStop(1, 'rgba(239,229,207,0.2)'); dc.fillStyle = e; dc.fillRect(-200, -200, W + 400, H + 400);
    for (let i = 0; i < 12; i++) { const ang = i / 12 * 6.283 + 0.3, r0 = 1150 + 60 * Math.sin(t * 0.5 + i); wash(i, '90,74,58', W / 2 + Math.cos(ang) * r0, H / 2 + Math.sin(ang) * r0 * 0.62, 520, 0.35, ang); }
    const u = eOut(seg(t, 13.25, 13.6)), a = win(t, 13.2, 15.6, 0.6);
    if (u > 0 && a > 0) {
      const R = S.tR, c = [W / 2, S.tY], pts = curve([c[0] - R * 2.6, c[1] + R * 1.5], [c[0], c[1] + R * 0.1], [c[0] + R * 2.7, c[1] - R * 1.6], 30);
      stroke(pts, u, R * 0.34, RED, 0.55 * a, 381, 'rgba(255,230,210,0.5)');
      dc.save(); dc.fillStyle = RED; for (let i = 0; i < 9; i++) { const f = rnd(i, 1, 382), q = pts[Math.round(f * 30)], d = (rnd(i, 2, 382) - 0.5) * R * 1.2; dc.globalAlpha = 0.5 * a * clamp(u * 3 - 2); dc.beginPath(); dc.ellipse(q[0] + d * 0.4, q[1] + d, 4 + 10 * rnd(i, 3, 382), 3 + 6 * rnd(i, 4, 382), f * 6, 0, 7); dc.fill(); } dc.restore();
    }
    grain(0.5);
  }
  const ROOT = [[W / 2 - 30, H + 80], [W / 2 + 70, H * 0.68], [W / 2 - 60, H * 0.32], [W / 2 + 20, -80]];
  function climb(t, up) {   // 斷：順著若木的根往上爬；紙背的黑往下退，地上的米色像墨暈一樣從頂上化開；土裡的字一遠一近往下滑，頂上的天光越爬越亮
    const edge = lerp(-260, H + 260, up), R = 1300, fadeIn = clamp(up * 4) * (1 - seg(up, 0.85, 1));
    for (let L = 0; L < 2; L++) for (let i = 0; i < 16; i++) { const sp = L ? 1500 : 650, y = ((rnd(i, L, 391) * (H + 300) + up * sp) % (H + 300)) - 150, x = rnd(i, L + 2, 391) * W, s = L ? 64 + 30 * rnd(i, 5, 391) : 22 + 10 * rnd(i, 6, 391); put('土石泥礫根岩'[(i + L) % 6], L ? '#4a4036' : '#5f554a', x, y, s, (rnd(i, 7, 391) - 0.5) * 0.6, (L ? 0.35 : 0.5) * fadeIn); }
    lit(W / 2, -60, 700 + 600 * up, '246,236,210', 0.6 * up, 1.6); for (let i = 0; i < 5; i++) ray(W / 2 + (i - 2) * 180, -80, Math.PI / 2 + (i - 2) * 0.12, 900 + 400 * up, 180, '246,236,210', 0.12 * up);
    dc.save(); dc.globalAlpha = clamp(up * 2.5);
    for (let i = 0; i < 9; i++) { const x = (i + 0.5) * W / 9 + (rnd(i, 1, 71) - 0.5) * 120, y = edge - R * 0.9 - rnd(i, 2, 71) * 160; const gr = dc.createRadialGradient(x, y, R * 0.6, x, y, R); gr.addColorStop(0, PAPER); gr.addColorStop(1, 'rgba(239,229,207,0)'); dc.fillStyle = gr; dc.beginPath(); dc.arc(x, y, R, 0, 7); dc.fill(); }
    dc.restore();
    const off = up * 900, base = curve(ROOT[0], [lerp(ROOT[1][0], ROOT[2][0], 0.5), lerp(ROOT[1][1], ROOT[2][1], 0.5)], ROOT[3], 40), pts = base.map((q, i) => [q[0] + 30 * Math.sin(i / 40 * 9 + off / 200), q[1]]);
    const rk = clamp(up * 4) * (1 - seg(up, 0.9, 1)), idx = (y) => Math.round(clamp(1 - (y + 80) / (H + 160)) * 40);
    brush(pts, 54, '#6e5234', rk, 5, 'rgba(30,20,10,0.9)');
    for (let i = 0; i < 7; i++) { const p = pts[Math.round((0.1 + i * 0.12) * 40)], dir = i % 2 ? 1 : -1, len = 90 + rnd(i, 1, 72) * 120; brush(curve(p, [p[0] + dir * len * 0.6, p[1] + 20], [p[0] + dir * len, p[1] + 70 + rnd(i, 2, 72) * 60], 10), 12, '#7d6040', rk * 0.9, 20 + i); }   // 鬚根
    for (let i = 0; i < 8; i++) { const y = ((i * 170 + off) % 1360) - 140, p = pts[idx(y)]; put('根', '#e0c08e', p[0] + 52, y, 30, 0, 0.6 * rk); }
    const py = lerp(H * 0.86, H * 0.4, ease(up)), px = pts[idx(py)][0] - 46, dark = up > 0.55;
    lit(px, py - 40, 130, GOLD, 0.7); put('人', dark ? INK : '#ffffff', px, py, 64, 0, 1, dark ? null : 'rgba(' + GOLD + ',0.9)');
    dc.fillStyle = '#fff1bf'; dc.beginPath(); dc.ellipse(px, py - 42, 5, 10, 0, 0, 7); dc.fill();
  }
  const EARTH = Array.from({ length: 80 }, (_, i) => ({ x: rnd(i, 1, 91) * W, y: rnd(i, 2, 91) * H, ch: '土石根泥岩礫'[i % 6], s: 24 + rnd(i, 3, 91) * 22, r: (rnd(i, 4, 91) - 0.5) * 0.5 }));
  const STRATA = [[0.08, '#1f1a14'], [0.2, '#261f18'], [0.31, '#1c1712'], [0.69, '#1e1914'], [0.8, '#28211a'], [0.92, '#1c1712']];
  const wavy = (y0, amp, seed) => Array.from({ length: 25 }, (_, i) => [i / 24 * (W + 200) - 100, y0 + amp * Math.sin(i * 0.9 + seed) + amp * 0.5 * Math.sin(i * 2.3 + seed * 2)]);
  const wavyS = (y0, amp, seed) => Array.from({ length: 81 }, (_, i) => { const u = i / 80 * 24; return [i / 80 * (W + 200) - 100, y0 + amp * Math.sin(u * 0.9 + seed) + amp * 0.5 * Math.sin(u * 2.3 + seed * 2)]; });   // v0.10.82 隧壁：同一條起伏、取八十段，不再一折一折
  const bez3 = (a, b, c, d, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0], v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1]]; });
  function tunnel(t, a) {   // 透：「闕地及泉，隧而相見」（v0.10.82 重畫，使用者：「透结局的这个部分动画可不可以优化一下」，DAILY〈二百四十三〉）
    // 地裡先是一道發亮的縫，裂開成隧，隧底滲出泉；人（燈帽的光）從左邊、后土（手上一朵若華）從右邊走進來，在當中相見；
    // 「融融」兩團光合成一團、花瓣慢慢浮起來；「洩洩」兩人一起往左邊（地上的天光）走出去，天光漫開，接天亮。光只照在隧裡，壁與土留著暗。
    dc.save(); dc.globalAlpha = a;
    const pan = Math.max(0, t - 5.7) * 14, op = ease(seg(t, 5.8, 7.1)), walk = ease(seg(t, 6.4, 9.0)), meet = ease(seg(t, 8.7, 10.0)), warm = win(t, 9.0, 12.4, 0.8), out = ease(seg(t, 11.3, 13.1)), flood = ease(seg(t, 12.0, 13.1));
    const yc = H / 2 + 10, th = Math.max(2, 150 * op), top = wavyS(yc - th, 16 * op, 3.1), bot = wavyS(yc + th, 14 * op, 5.3), wy = yc + th * 0.62, feet = wy - 4;
    const go = -560 * out, px = lerp(190, W / 2 - 92, walk) + go, hx = lerp(W - 210, W / 2 + 104, walk) + go * 0.97, mid = (px + hx) / 2;
    const moving = (k) => (k > 0.001 && k < 0.999 ? 1 : 0), stepping = Math.max(moving(walk), moving(out)), bobP = 6 * stepping * Math.abs(Math.sin(t * 7)), bobH = 6 * stepping * Math.abs(Math.sin((t + 0.4) * 7));
    const gyP = feet - 46 - bobP, gyH = feet - 40 - bobH;
    // 土：深底、一團團墨暈、土層的乾筆、嵌在土裡的字（遠的慢慢往旁邊移）
    dc.fillStyle = '#0f0c09'; dc.fillRect(-200, -200, W + 400, H + 400);
    for (let i = 0; i < 18; i++) { const span = W + 700, x = ((rnd(i, 1, 461) * span - pan * (0.4 + 0.3 * rnd(i, 2, 461))) % span + span) % span - 350, y = rnd(i, 3, 461) < 0.5 ? H * (0.04 + 0.28 * rnd(i, 4, 461)) : H * (0.7 + 0.28 * rnd(i, 4, 461)); wash(i, i % 3 ? '46,38,30' : '6,5,4', x, y, 240 + 220 * rnd(i, 5, 461), 0.55, rnd(i, 6, 461) * 3, 0.5); }
    for (let i = 0; i < 14; i++) { const y0 = i % 2 ? H * (0.72 + 0.24 * rnd(i, 1, 501)) : H * (0.05 + 0.24 * rnd(i, 1, 501)); if (Math.abs(y0 - yc) < th + 50) continue; const x0 = ((rnd(i, 2, 501) * (W + 600) - pan * 0.5) % (W + 600) + W + 600) % (W + 600) - 300, Ln = 260 + 420 * rnd(i, 3, 501); brush(curve([x0, y0], [x0 + Ln / 2, y0 + (rnd(i, 4, 501) - 0.5) * 40], [x0 + Ln, y0 + (rnd(i, 5, 501) - 0.5) * 30], 12), 4 + 4 * rnd(i, 6, 501), 'rgb(84,70,54)', 0.3, 500 + i, 'rgba(0,0,0,0.6)'); }   // 土層：一段一段斷續的乾筆（不畫整條橫線，免得跟根排成格子）
    for (const q of EARTH) { const x = ((q.x - pan * 0.6) % (W + 80) + W + 80) % (W + 80) - 40; if (Math.abs(q.y - yc) > th + 70) put(q.ch, '#544a3e', x, q.y, q.s, q.r, 0.45); }
    // 若木的根從頂上垂到隧頂：深墨、收尖、幾根鬚；靠隧的那一截被光描出一道亮邊
    for (let i = 0; i < 6; i++) {   // 根：彎的、粗細長短不一，只有幾根垂到隧頂（那幾根靠隧的一截被光描一道亮邊）
      const reach = rnd(i, 8, 96) < 0.6, x = 210 + i * 300 + rnd(i, 1, 96) * 110 - pan * 0.3, endY = reach ? yc - th + 6 + 20 * rnd(i, 6, 96) : (yc - th) * (0.4 + 0.42 * rnd(i, 6, 96)), sw = 12 * Math.sin(t * 0.5 + i), w = 12 + rnd(i, 5, 96) * 14;
      const pts = bez3([x, -30], [x + (rnd(i, 3, 96) - 0.5) * 220 + sw, endY * 0.35], [x + (rnd(i, 4, 96) - 0.5) * 180 + sw * 1.3, endY * 0.75], [x + (rnd(i, 9, 96) - 0.5) * 80 + sw * 1.6, endY], 22);
      brush(pts, w, '#1b140e', 0.95, 50 + i, 'rgba(70,56,40,0.6)');
      for (let j = 0; j < 3; j++) { const p = pts[13 + j * 3], d = (j + i) % 2 ? 1 : -1, Ln = 30 + 46 * rnd(i, 7 + j, 96); brush(curve(p, [p[0] + d * Ln * 0.6, p[1] + 10], [p[0] + d * Ln, p[1] + 30 + 24 * rnd(i, 10 + j, 96)], 8), 5, '#1b140e', 0.9, 70 + i * 3 + j); }
      if (reach && op > 0) { dc.save(); dc.globalCompositeOperation = 'lighter'; dc.globalAlpha *= 0.4 * op; dc.strokeStyle = 'rgb(' + (x < W / 2 ? SKY : GOLD) + ')'; dc.lineWidth = 2; dc.beginPath(); for (let k = 13; k < pts.length; k++) { const q = pts[k], dx = x < W / 2 ? -w * 0.32 : w * 0.32; if (k === 13) dc.moveTo(q[0] + dx, q[1]); else dc.lineTo(q[0] + dx, q[1]); } dc.stroke(); dc.restore(); }
    }
    // 闕地：先是一道發亮的縫，土塊從縫的上沿往下掉
    { const k = seg(t, 5.7, 6.0) * (1 - op); if (k > 0.01) { ray(W / 2, yc, 0, W * 0.62, 14, '255,238,205', 0.9 * k); ray(W / 2, yc, Math.PI, W * 0.62, 14, '255,238,205', 0.9 * k); lit(W / 2, yc, 260, '255,236,200', 0.6 * k, 4); } }
    if (op > 0.02 && t < 7.8) for (let i = 0; i < 24; i++) { const u = clamp(seg(t, 5.8, 7.6) * 1.4 - rnd(i, 2, 471) * 0.4); if (u <= 0 || u >= 1) continue; const x0 = W * (0.06 + 0.88 * rnd(i, 1, 471)); put('土石礫泥'[i % 4], '#6a5d4c', x0 + (rnd(i, 3, 471) - 0.5) * 30, yc - th + 210 * u * u, 18 + 12 * rnd(i, 4, 471), u * 4 * (rnd(i, 5, 471) - 0.5), 0.85 * (1 - u)); }
    // 隧裡（只在隧裡打光）
    const path = () => { dc.beginPath(); top.forEach((p, i) => i ? dc.lineTo(p[0], p[1]) : dc.moveTo(p[0], p[1])); for (let i = bot.length - 1; i >= 0; i--) dc.lineTo(bot[i][0], bot[i][1]); dc.closePath(); };
    dc.save(); path(); dc.clip();
    { const gr = dc.createLinearGradient(0, yc - th, 0, yc + th); gr.addColorStop(0, '#2c261f'); gr.addColorStop(0.6, '#1e1914'); gr.addColorStop(1, '#141210'); dc.fillStyle = gr; dc.fillRect(-200, yc - th - 40, W + 400, th * 2 + 80); }
    lit(-40, yc - 20, 560 + 900 * flood, SKY, 0.5 + 0.5 * out, 1.6); ray(-60, yc - 20, 0, W * (0.55 + 0.4 * out), 260, SKY, 0.16 + 0.2 * out);   // 左邊地上的天光：越走越亮
    lit(W + 40, yc - 20, 560, GOLD, 0.45 * (1 - out), 1.6); ray(W + 60, yc - 20, Math.PI, W * 0.55, 260, GOLD, 0.16 * (1 - out));   // 右邊地下若華的光：后土走了就淡
    { // 泉：隧底滲出一道水，倒映兩頭的光與兩個人；走路、相見都漾開一圈
      const wh = yc + th + 24 - wy, gw = dc.createLinearGradient(0, wy, 0, wy + wh); gw.addColorStop(0, 'rgba(32,38,46,0.92)'); gw.addColorStop(1, 'rgba(10,12,16,0.96)'); dc.fillStyle = gw; dc.fillRect(-200, wy, W + 400, wh);
      for (const [x, gy, ch, col, glow, sz] of [[px, gyP, '人', '#ffffff', 'rgba(' + GOLD + ',0.9)', 96], [hx, gyH, null, '#e2c993', '#8d7a5a', 84]]) {
        dc.save(); dc.globalAlpha *= 0.26; dc.translate(x + 4 * Math.sin(t * 3 + x * 0.01), wy + (wy - gy) * 0.8); dc.scale(1, -0.8); if (ch) put(ch, col, 0, 0, sz, 0, 1, glow); else word('后土', col, 0, 0, sz, 1, glow); dc.restore();
      }
      dc.save(); dc.globalCompositeOperation = 'lighter'; dc.lineWidth = 1.6;
      for (let i = 0; i < 70; i++) {
        const x = ((rnd(i, 1, 481) * W + t * 12 * (rnd(i, 2, 481) - 0.5)) % W + W) % W, y = wy + 3 + Math.pow(rnd(i, 3, 481), 1.5) * (wh - 6), len = 20 + 60 * rnd(i, 4, 481);
        const near = Math.max(Math.exp(-Math.pow((x - px) / 160, 2)), Math.exp(-Math.pow((x - hx) / 160, 2))), ends = Math.max(Math.exp(-x / 320) * (1 + out), Math.exp(-(W - x) / 320) * (1 - out)), b = 0.15 + 0.85 * Math.min(1, Math.max(near, ends * 0.8, warm * Math.exp(-Math.pow((x - mid) / 260, 2))));
        dc.strokeStyle = 'rgba(' + (near > 0.3 ? '255,226,170' : x < W / 2 ? SKY : GOLD) + ',' + (0.5 * b * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.7))).toFixed(3) + ')'; dc.beginPath(); dc.moveTo(x - len / 2, y); dc.lineTo(x + len / 2, y); dc.stroke();
      }
      dc.restore();
      for (let j = 0; j < 3; j++) { const u = (t * 1.1 + j / 3) % 1; ring(px, wy + 8, 20 + 120 * u, 2 * (1 - u), '255,230,190', 0.5 * (1 - u) * stepping, 0.14); ring(hx, wy + 8, 20 + 120 * u, 2 * (1 - u), '255,220,160', 0.5 * (1 - u) * stepping, 0.14); }
      const ru = seg(t, 9.3, 11.0); if (ru > 0 && ru < 1) { ring(mid, wy + 8, 40 + 520 * eOut(ru), 3 * (1 - ru), '255,236,200', 0.6 * (1 - ru), 0.14); ring(mid, wy + 8, 20 + 300 * eOut(ru), 2 * (1 - ru), '255,246,226', 0.5 * (1 - ru), 0.14); }
    }
    flies(t, 0.45, [0, yc - th, W, wy], '255,226,150');
    if (meet > 0 || warm > 0) {   // 相見：兩團光合成一團（不再是兩人中間一團白），幾道很淡、慢慢轉的光；「融融」時花瓣慢慢往上浮
      const gy = (gyP + gyH) / 2 - 24; lit(mid, gy, 220 + 260 * meet, '255,236,196', 0.42 * meet + 0.22 * warm, 1.3);
      for (let i = 0; i < 8; i++) ray(mid, gy, i / 8 * 6.283 + t * 0.06, 260 + 200 * meet, 50, '255,236,196', 0.07 * meet);
      for (let i = 0; i < 18; i++) { const f = ((t - 9.0) * 0.22 + rnd(i, 1, 491)) % 1; if (t < 9.0) break; petal(mid + (rnd(i, 2, 491) - 0.5) * 220 + Math.sin(t * 0.9 + i) * 30, gy + 40 - f * 230, 14 + 10 * rnd(i, 3, 491), t * 1.1 + i, Math.sin(Math.PI * f) * 0.85 * warm, Math.cos(t * 2.1 + i)); }
    }
    dc.restore();
    // 隧壁：墨線，靠隧那一側被兩頭的光描一道亮邊（左冷右暖）
    brush(top, 10, '#0a0806', op, 61, 'rgba(110,92,70,0.5)'); brush(bot, 10, '#0a0806', op, 62, 'rgba(110,92,70,0.5)');
    { const rim = dc.createLinearGradient(0, 0, W, 0); rim.addColorStop(0, 'rgba(' + SKY + ',1)'); rim.addColorStop(0.5, 'rgba(255,236,200,0.5)'); rim.addColorStop(1, 'rgba(' + GOLD + ',' + (1 - out).toFixed(3) + ')');
      dc.save(); dc.globalCompositeOperation = 'lighter'; dc.globalAlpha *= 0.32 * op; dc.strokeStyle = rim; dc.lineWidth = 2; for (const [L, d] of [[top, 7], [bot, -7]]) { dc.beginPath(); L.forEach((p, i) => i ? dc.lineTo(p[0], p[1] + d) : dc.moveTo(p[0], p[1] + d)); dc.stroke(); } dc.restore(); }
    // 兩個人：人頂著燈帽的光；后土手上一朵若華
    if (op > 0.3) {
      const fa = clamp((op - 0.3) / 0.4);
      dc.save(); dc.globalAlpha *= fa; dc.fillStyle = 'rgba(0,0,0,0.45)'; for (const [x0, w0] of [[px, 42], [hx, 74]]) { dc.beginPath(); dc.ellipse(x0, feet + 4, w0, 7, 0, 0, 7); dc.fill(); } dc.restore();
      lit(px, gyP - 68, 150, '255,226,160', 0.7 * fa); put('人', '#ffffff', px, gyP, 96, 0, fa, 'rgba(' + GOLD + ',0.9)');
      dc.save(); dc.globalAlpha *= fa; dc.fillStyle = '#fff1bf'; dc.beginPath(); dc.ellipse(px, gyP - 64, 7, 14, 0, 0, 7); dc.fill(); dc.restore();
      const fx = hx - 70, fy = gyH + 4 + 3 * Math.sin(t * 1.7); lit(hx, gyH - 10, 170, '217,192,138', 0.45 * fa); lit(fx, fy, 110, GOLD, 0.75 * fa); word('后土', '#e2c993', hx, gyH, 84, fa, '#8d7a5a'); put('華', '#fff4d6', fx, fy, 30, 0, fa, 'rgba(' + GOLD + ',0.95)');
    }
    if (flood > 0) { lit(-120, yc, 600 + 2400 * flood, '236,242,248', flood, 1.4); lit(-120, yc, 400 + 1200 * flood, '255,255,255', 0.6 * flood, 1.4); dc.save(); dc.globalAlpha *= 0.82 * flood * flood; dc.fillStyle = 'rgb(240,244,248)'; dc.fillRect(-200, -200, W + 400, H + 400); dc.restore(); }   // 洩洩：天光漫開，接天亮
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
    const k = Math.max(vw * D / W, vh * D / H), shk = (r) => r && t >= r[0] && t < r[1] ? 16 * (1 - seg(t, r[0], r[1])) : 0, sh = root.XIEYI_STYLE && root.XIEYI_STYLE.quake === false ? 0 : shk(sc.shake) + shk(sc.shake2), j = (n) => sh ? (rnd(Math.floor(t * 60), n, 99) - 0.5) * sh * k : 0;
    { const f = clamp(0.26 * Math.min(vw, vh), 110, 300), yC = 0.22 * vh + f * 0.5; S.tY = (yC * D - (vh * D - H * k) / 2) / k; S.tR = f * 0.5 * D / k; }   // v0.10.81 大字在畫布上的位置（大字是頁面上的字，畫布照它的位置在後頭墊一筆）
    dc.setTransform(k, 0, 0, k, (vw * D - W * k) / 2 + j(1), (vh * D - H * k) / 2 + j(2));
    const cam = sc.cam ? sc.cam(t) : null;   // v0.10.81 鏡頭：繞著畫面正中推近、平移、微微轉
    if (cam) { dc.translate(W / 2 + (cam.x || 0), H / 2 + (cam.y || 0)); if (cam.r) dc.rotate(cam.r); dc.scale(cam.z || 1, cam.z || 1); dc.translate(-W / 2, -H / 2); }
    sc.draw(t, S);
    if (sc.lead) { const a = 1 - ease(seg(t, sc.lead[0] + (sc.lead[1] - sc.lead[0]) * 0.45, sc.lead[1])); if (a > 0) live(g, 1 + 0.25 * seg(t, sc.lead[0], sc.lead[1]), a, -0.6 * S.tilt * seg(t, sc.lead[0], sc.lead[1])); }   // 從遊戲畫面接過來：再斜一點、推近、淡出
    if (sc.white) {   // 一回神：紙色像墨暈一樣從正中化開蓋滿，再一團一團退回遊戲（v0.10.81；原本是整片漸白）
      const [a0, a1, a2] = sc.white, wa = clamp(t < a1 ? ease(seg(t, a0, a1)) : 1 - ease(seg(t, a1 + 0.3, a2))); if (t >= a1) live(g, 1, 1, 0);
      if (wa > 0) { dc.setTransform(k, 0, 0, k, (vw * D - W * k) / 2, (vh * D - H * k) / 2); dc.globalAlpha = 1; for (let i = 0; i < 10; i++) { const ang = i * 0.63 + 0.4; wash(i, '239,229,207', W / 2 + Math.cos(ang) * 420 * wa, H / 2 + Math.sin(ang) * 260 * wa, 260 + 1500 * wa, 1.6 * wa, ang); }
        dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalAlpha = clamp((wa - 0.5) / 0.5); dc.fillStyle = PAPER; dc.fillRect(0, 0, cv.width, cv.height); dc.globalAlpha = 1; }
    }
    if (sc.out) { const a = ease(seg(t, sc.out[0], sc.out[1])); if (a > 0) live(g, 1, a, 0); }   // 退回遊戲畫面
    for (const c of S.caps) c.el.style.opacity = String(win(t, c.a, c.b, 0.5));
    if (S.ttl) {
      S.ttl.style.opacity = String(win(t, S.ttlA, S.ttlB, 0.7)); S.ttl.style.transform = 'scale(' + (1.08 - 0.08 * ease(seg(t, S.ttlA, S.ttlA + 1.2))).toFixed(4) + ')';
      const rv = eOut(seg(t, S.ttlA, S.ttlA + 1.0)), m = rv >= 1 ? 'none' : 'linear-gradient(118deg, #000 ' + (rv * 150 - 40).toFixed(1) + '%, rgba(0,0,0,0) ' + (rv * 150 - 10).toFixed(1) + '%)';   // v0.10.81 大字像一筆從左上往右下寫出來
      if (S.ttlEl) { S.ttlEl.style.webkitMaskImage = m; S.ttlEl.style.maskImage = m; }
      if (S.sealEl) { const su = seg(t, S.ttlA + 0.75, S.ttlA + 1.05); S.sealEl.style.opacity = String(0.92 * clamp(su * 3)); S.sealEl.style.transform = 'rotate(-4deg) scale(' + (1 + 0.55 * (1 - eOut(su))).toFixed(3) + ')'; }   // 朱印隨後蓋下去
    }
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
    + '#ch2end-text .who{display:block;font-size:max(13px,0.66em);letter-spacing:0.5em;opacity:0.78;margin-bottom:0.25em}'
    + '#ch2end-text .who::before,#ch2end-text .who::after{content:"";display:inline-block;width:2.2em;height:1px;background:currentColor;opacity:0.5;vertical-align:middle;margin:0 0.8em}'
    + '#ch2end-text .src{display:block;font-size:max(13px,0.6em);letter-spacing:0.2em;opacity:0.62;margin-top:0.45em}'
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
    const cells = sample(g), f = g.ch2 && g.ch2.st ? g.ch2.st().flip : null, tilt = f ? -9 * Math.min(1, f.p || 0) : 0;
    const mF = getMap(g, false), mB = getMap(g, true);   // v0.10.83 甲：這一局真的地圖（翻紙時在背景裡畫好；走得太少、或還剩很多沒畫，照舊用身邊的字）
    const HU = root.CH2_HUNDUN, hd = g.ch2 && g.ch2.st ? g.ch2.st().hundun : null, D8 = HU && HU.D8 ? HU.D8 : [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]], open = HU && HU.opened && hd ? HU.opened(hd) : [0, 1, 2, 3, 4, 5, 6];   // v0.10.81 透：鑿開的七竅（紙背上的排法）   // v0.10.39 紙背左右對調：遊戲裡往西北（右上）歪是正號，這裡跟著反過來
    S = { g, kind, sc, cv, box, dc: cv.getContext('2d'), caps, ttl, ttlA: sc.title ? sc.title[0] : 0, ttlB: sc.title ? sc.title[1] : 0, t0: performance.now(), swap, done, swapped: false, wasPaused: !!g.paused, tilt: Math.max(4, tilt), F: cells.F, texF: mF ? mF.tex : faceTex(g, false, cells.F), texB: mB ? mB.tex : faceTex(g, true, cells.B), mapF: !!mF, mapB: !!mB, corner: Object.assign({}, CORNER, mB ? mB.corner : {}), rift: mB ? mB.rift : [0.5, 0.5], seven: open.map((i) => [0.5 + D8[i][0] * 0.05, 0.5 + D8[i][1] * 0.05]), tY: H * 0.3, tR: 120, ttlEl: ttl ? ttl.querySelector('b') : null, sealEl: ttl ? ttl.querySelector('.seal') : null };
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
  root.CH2_END = { play, prep, mapClear: () => { MAPB.g = null; MAPB.F = undefined; MAPB.B = undefined; }, mapReady: () => ({ F: MAPB.F === null ? 'none' : MAPB.F && MAPB.F.done ? 'done' : MAPB.F ? 'part' : '', B: MAPB.B === null ? 'none' : MAPB.B && MAPB.B.done ? 'done' : MAPB.B ? 'part' : '' }), get maps() { return S ? { F: !!S.mapF, B: !!S.mapB, corner: S.corner, rift: S.rift } : null; }, stop: () => stop(true), seek: (sec) => { if (S) S.t0 = performance.now() - sec * 1000; }, get on() { return !!S; }, get kind() { return S ? S.kind : null; }, len: (k) => SCENES[k] ? SCENES[k]().len : 0, caps: (k) => SCENES[k] ? SCENES[k]().caps.map((c) => c[2]) : [] };   // seek 給測試跳到第幾息
})(window);

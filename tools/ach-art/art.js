// 成就圖示：字有其性（v0.9.58 草稿）
// 共用的底：一張紙、一圈細框；沒拿到的只有雙鉤（字的輪廓），拿到的填了墨，再加這個字自己的樣子（火有火苗、旦是日出地平線……）。
// 每個畫法收 (x, g, t)：x 是 256×256 的畫布、g 是這個字的遮罩與範圍、t 是時間（Steam 的圖是 t = 0 的一格；遊戲裡可以照時間動）。
(function () {
  'use strict';
  const S = 256, PAPER = '#efe5cf', INK = '#1c1a17', RED = '#b4392a';
  const FONT = (px) => `700 ${px}px "LXGW WenKai TC"`;
  const mk = (w = S, h = S) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rngOf = (str) => { let a = [...String(str)].reduce((h, s) => (h * 31 + s.codePointAt(0)) >>> 0, 7); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ── 字的遮罩：照墨跡置中，記下範圍 ──
  const glyphCache = {};
  // 有字型輪廓（window.GLYPHS，產生器從霞鶩文楷的字型檔讀出來）就照輪廓畫，偏旁才能整塊挑；沒有就照 fillText
  const area = (c) => { const p = c.pts || []; let a = 0; for (let i = 0; i < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length]; a += x0 * y1 - x1 * y0; } return a / 2; };
  const scanBox = (c) => { const x = c.getContext('2d'), p = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, x1 = -1, y0 = c.height, y1 = -1; for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) if (p[(yy * c.width + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; } return x1 < 0 ? null : { x0, x1: x1 + 1, y0, y1: y1 + 1 }; };
  const glyph = (ch, px = 160, cx = S / 2, cy = S / 2) => {
    const key = ch + px + ',' + cx + ',' + cy; if (glyphCache[key]) return glyphCache[key];
    const D = window.GLYPHS && window.GLYPHS[ch], f = FONT(px), c = mk(), x = c.getContext('2d'); let g;
    if (D) {
      const k = px / D.upm; let X0 = 1e9, X1 = -1e9, Y0 = 1e9, Y1 = -1e9; D.contours.forEach((q) => { X0 = Math.min(X0, q.x0); X1 = Math.max(X1, q.x1); Y0 = Math.min(Y0, q.y0); Y1 = Math.max(Y1, q.y1); });
      let tx = cx - (X0 + X1) / 2 * k, ty = cy + (Y0 + Y1) / 2 * k;
      const paint = (cv, list) => { const xx = cv.getContext('2d'), P = new Path2D(); list.forEach((q) => P.addPath(new Path2D(q.d))); xx.save(); xx.setTransform(k, 0, 0, -k, tx, ty); xx.fill(P); xx.restore(); };
      const probe = mk(); paint(probe, D.contours); const bx = scanBox(probe);   // 控制點會把範圍撐大，照實際畫出來的墨跡再挪一次
      if (bx) { tx += cx - (bx.x0 + bx.x1) / 2; ty += cy - (bx.y0 + bx.y1) / 2; }
      paint(c, D.contours);
      // 哪些是洞（跟外框反方向），洞跟著包著它的最小外框走
      const cs = D.contours.map((q, i) => ({ q, i, a: q.area !== undefined ? q.area : area(q), w: (q.x1 - q.x0) * (q.y1 - q.y0), cx: tx + (q.x0 + q.x1) / 2 * k, cy: ty - (q.y0 + q.y1) / 2 * k }));
      const outerSign = Math.sign(cs.reduce((m, o) => (Math.abs(o.a) > Math.abs(m.a) ? o : m), cs[0]).a);
      cs.forEach((o) => { if (Math.sign(o.a) === outerSign) return; let best = null; cs.forEach((p) => { if (Math.sign(p.a) !== outerSign) return; if (p.q.x0 <= o.q.x0 && p.q.x1 >= o.q.x1 && p.q.y0 <= o.q.y0 && p.q.y1 >= o.q.y1 && (!best || p.w < best.w)) best = p; }); o.parent = best ? best.i : -1; });
      g = { ch, c, f, cs, paint };
    } else {
      x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, cx, cy);
      const bx = scanBox(c); if (bx) { x.clearRect(0, 0, S, S); x.fillText(ch, cx + cx - (bx.x0 + bx.x1) / 2, cy + cy - (bx.y0 + bx.y1) / 2); }
      g = { ch, c, f };
    }
    const bx = scanBox(c) || { x0: cx, x1: cx, y0: cy, y1: cy };
    g.bb = { x0: bx.x0, y0: bx.y0, x1: bx.x1, y1: bx.y1, w: bx.x1 - bx.x0, h: bx.y1 - bx.y0 }; g.at = [cx, cy];
    const a = c.getContext('2d').getImageData(0, 0, S, S).data; g.alpha = new Uint8Array(S * S); for (let i = 0; i < S * S; i++) g.alpha[i] = a[i * 4 + 3];
    return (glyphCache[key] = g);
  };
  // 拆字：中心落在方框（字範圍的比例）裡的那幾塊外框連同它們的洞是偏旁，其餘是剩下的；兩邊各自照輪廓畫，疊著的地方兩邊都有
  const split = (g, fx0, fy0, fx1, fy1) => {
    const b = g.bb, X0 = b.x0 + b.w * fx0, X1 = b.x0 + b.w * fx1, Y0 = b.y0 + b.h * fy0, Y1 = b.y0 + b.h * fy1;
    if (!g.cs) { const rad = radical(g, fx0, fy0, fx1, fy1); return { rad, rest: minus(g.c, rad) }; }
    const pick = {}; g.cs.forEach((o) => { if (o.parent === undefined) pick[o.i] = o.cx >= X0 && o.cx <= X1 && o.cy >= Y0 && o.cy <= Y1; });
    const inRad = (o) => (o.parent === undefined ? pick[o.i] : o.parent >= 0 ? pick[o.parent] : false);
    const rad = mk(), rest = mk(); g.paint(rad, g.cs.filter(inRad).map((o) => o.q)); g.paint(rest, g.cs.filter((o) => !inRad(o)).map((o) => o.q));
    return { rad, rest };
  };
  const on = (g, x, y) => x >= 0 && y >= 0 && x < S && y < S && g.alpha[(y | 0) * S + (x | 0)] > 110;
  // 字裡一塊（照範圍的比例裁）：拿來給偏旁另上顏色
  const part = (g, fx0, fy0, fx1, fy1) => {
    const c = mk(), x = c.getContext('2d'), b = g.bb; x.drawImage(g.c, 0, 0); x.globalCompositeOperation = 'destination-in';
    x.fillRect(b.x0 + b.w * fx0, b.y0 + b.h * fy0, b.w * (fx1 - fx0), b.h * (fy1 - fy0)); return c;
  };
  // 字的連通塊（八鄰接）：偏旁照「整塊筆畫」分，不照方框切——方框會把伸進來的別的筆畫（曉的堯那一撇、燭的火那一捺）切成兩色
  const blobs = (g) => {
    if (g.lab) return g.lab;
    const A = g.alpha, lab = new Int32Array(S * S), sizes = [0]; let n = 0; const st = [];
    for (let i = 0; i < S * S; i++) if (A[i] > 60 && !lab[i]) {
      n++; let cnt = 0; lab[i] = n; st.push(i);
      while (st.length) { const j = st.pop(), jx = j % S, jy = (j / S) | 0; cnt++;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = jx + dx, yy = jy + dy; if (xx < 0 || yy < 0 || xx >= S || yy >= S) continue; const k = yy * S + xx; if (!lab[k] && A[k] > 60) { lab[k] = n; st.push(k); } } }
      sizes.push(cnt);
    }
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < S * S; i++) if (A[i] && !lab[i]) { const ix = i % S, iy = (i / S) | 0; for (let dy = -1; dy <= 1 && !lab[i]; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = ix + dx, yy = iy + dy; if (xx < 0 || yy < 0 || xx >= S || yy >= S) continue; const v = lab[yy * S + xx]; if (v) { lab[i] = v; break; } } }
    return (g.lab = { lab, n, sizes });
  };
  // 偏旁：落在方框（字範圍的比例）裡超過一半的那幾塊筆畫，整塊拿出來
  const radical = (g, fx0, fy0, fx1, fy1, pick = 0.5) => {
    const { lab, n, sizes } = blobs(g), b = g.bb, rx0 = b.x0 + b.w * fx0, rx1 = b.x0 + b.w * fx1, ry0 = b.y0 + b.h * fy0, ry1 = b.y0 + b.h * fy1, inside = new Array(n + 1).fill(0);
    for (let i = 0; i < S * S; i++) { const v = lab[i]; if (!v || g.alpha[i] <= 60) continue; const x = i % S, y = (i / S) | 0; if (x >= rx0 && x <= rx1 && y >= ry0 && y <= ry1) inside[v]++; }
    const keep = inside.map((c, v) => v && c / sizes[v] > pick);
    const c = mk(), x = c.getContext('2d'), img = x.createImageData(S, S);
    for (let i = 0; i < S * S; i++) if (keep[lab[i]]) img.data[i * 4 + 3] = g.alpha[i];
    x.putImageData(img, 0, 0); return c;
  };
  const splitBy = (g, pred) => { const inRad = (o) => (o.parent === undefined ? pred(o) : o.parent >= 0 ? pred(g.cs[o.parent]) : false); const rad = mk(), rest = mk(); g.paint(rad, g.cs.filter(inRad).map((o) => o.q)); g.paint(rest, g.cs.filter((o) => !inRad(o)).map((o) => o.q)); return { rad, rest }; };
  const minus = (a, b) => { const c = mk(), x = c.getContext('2d'); x.drawImage(a, 0, 0); x.globalCompositeOperation = 'destination-out'; x.drawImage(b, 0, 0); return c; };
  const fillMask = (m, paint) => { const c = mk(), x = c.getContext('2d'); x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = paint; x.fillRect(0, 0, S, S); return c; };
  // 一行一行看：字中間空著的橫縫（旦的日與一之間）
  const rowGap = (g) => {
    let best = null, run = 0, start = 0;
    for (let y = Math.ceil(g.bb.y0); y <= g.bb.y1; y++) {
      let any = false; for (let x = Math.floor(g.bb.x0); x <= g.bb.x1; x++) if (g.alpha[y * S + x] > 40) { any = true; break; }
      if (!any) { if (!run) start = y; run++; } else { if (run && (!best || run > best.n)) best = { y: start + run / 2, n: run }; run = 0; }
    }
    return best;
  };
  // 每一筆的上緣：火苗從這裡冒
  const tops = (g, gap = 7) => {
    const pts = []; const b = g.bb;
    for (let x = Math.floor(b.x0); x <= b.x1; x += 1) for (let y = Math.floor(b.y0); y <= b.y1; y++) if (on(g, x, y) && !on(g, x, y - 4)) pts.push([x, y]);
    pts.sort((p, q) => p[1] - q[1]); const keep = [];
    for (const p of pts) if (keep.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > gap)) keep.push(p);
    return keep;
  };

  // ── 紙與框 ──
  const paper = (x, seed, base = PAPER) => {
    const r = rngOf('紙' + seed); x.fillStyle = base; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 1400; i++) { x.fillStyle = r() < 0.55 ? `rgba(120,96,60,${0.03 + r() * 0.05})` : `rgba(255,252,240,${0.05 + r() * 0.08})`; x.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
    x.lineWidth = 0.7; for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(110,88,55,${0.04 + r() * 0.05})`; x.beginPath(); let px = r() * S, py = r() * S; x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 22; py += (r() - 0.5) * 22; x.lineTo(px, py); } x.stroke(); }
    const g = x.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S * 0.75); g.addColorStop(0, 'rgba(120,90,50,0)'); g.addColorStop(1, 'rgba(120,90,50,.16)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  };
  const IN = 14;   // 內框：紙邊留這麼寬，框裡是這個字的天地
  const frame = (x, a = 0.28) => { x.strokeStyle = `rgba(60,50,40,${a})`; x.lineWidth = 1.5; x.strokeRect(IN - 3.5, IN - 3.5, S - 2 * IN + 7, S - 2 * IN + 7); };
  const field = (x, paint) => { x.save(); x.beginPath(); x.rect(IN, IN, S - 2 * IN, S - 2 * IN); x.clip(); paint(); x.restore(); };
  // 墨：邊上一點暈、字裡一點濃淡
  const ink = (x, m, seed, color = INK, bleed = 0.45, noise = 1) => {
    const r = rngOf('墨' + seed);
    x.save(); x.shadowColor = `rgba(28,26,23,${bleed})`; x.shadowBlur = 2.4; x.drawImage(fillMask(m, color), 0, 0); x.restore();
    const t = mk(), tx = t.getContext('2d'); tx.drawImage(m, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = 'rgba(0,0,0,0)'; tx.fillRect(0, 0, S, S);
    tx.globalCompositeOperation = 'source-over'; for (let i = 0; i < 220; i++) { tx.fillStyle = `rgba(${r() < 0.5 ? '120,110,100' : '0,0,0'},${(0.04 + r() * 0.1) * noise})`; tx.beginPath(); tx.arc(r() * S, r() * S, 2 + r() * 9, 0, 7); tx.fill(); }
    tx.globalCompositeOperation = 'destination-in'; tx.drawImage(m, 0, 0); x.drawImage(t, 0, 0);
  };
  const glow = (x, cx, cy, r, color, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  const halo = (x, m, color, blur, times = 1) => { x.save(); x.shadowColor = color; x.shadowBlur = blur; for (let i = 0; i < times; i++) x.drawImage(fillMask(m, color), 0, 0); x.restore(); };

  // 沒拿到：雙鉤
  const outline = (x, g, a = 0.72) => {   // 雙鉤：照外框描一圈，裡面挖空（筆畫疊著的地方不描出交線）
    const edge = mk(), ex = edge.getContext('2d'); ex.drawImage(g.c, 0, 0); ex.globalCompositeOperation = 'source-in'; ex.fillStyle = `rgba(40,34,28,${a})`; ex.fillRect(0, 0, S, S);
    const o = mk(), ox = o.getContext('2d'); for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2; ox.drawImage(edge, Math.cos(t) * 1.5, Math.sin(t) * 1.5); }
    ox.globalCompositeOperation = 'destination-out'; const inner = mk(), ix = inner.getContext('2d'); ix.drawImage(g.c, 0, 0); ix.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2; ix.drawImage(g.c, Math.cos(t) * 1.6, Math.sin(t) * 1.6); }
    ox.drawImage(inner, 0, 0); x.drawImage(o, 0, 0);
  };

  // ── 小東西 ──
  const flame = (x, cx, by, w, h, sway, a = 1) => {
    const gr = x.createLinearGradient(0, by, 0, by - h);
    gr.addColorStop(0, `rgba(176,44,18,${0.95 * a})`); gr.addColorStop(0.35, `rgba(226,104,32,${0.9 * a})`); gr.addColorStop(0.75, `rgba(250,188,84,${0.7 * a})`); gr.addColorStop(1, 'rgba(255,226,150,0)');
    x.fillStyle = gr; x.beginPath(); x.moveTo(cx - w / 2, by);
    x.bezierCurveTo(cx - w / 2, by - h * 0.45, cx - w * 0.18 + sway * 0.45, by - h * 0.72, cx + sway, by - h);
    x.bezierCurveTo(cx + w * 0.22 + sway * 0.4, by - h * 0.68, cx + w / 2, by - h * 0.4, cx + w / 2, by); x.closePath(); x.fill();
  };
  const feather = (x, cx, cy, len, ang, seed, col = [92, 64, 40]) => {
    const r = rngOf('羽' + seed); x.save(); x.translate(cx, cy); x.rotate(ang);
    for (let i = 0; i < 26; i++) { const t = i / 25, px = -len / 2 + len * t, w = Math.sin(Math.PI * Math.min(1, t * 1.15)) * len * 0.2 * (t < 0.15 ? t / 0.15 : 1);
      for (const s of [-1, 1]) { x.strokeStyle = `rgba(${col[0] + t * 60},${col[1] + t * 50},${col[2] + t * 40},${0.75 - t * 0.2})`; x.lineWidth = 1.1; x.beginPath(); x.moveTo(px, 0); x.quadraticCurveTo(px + w * 0.35, s * w * 0.5, px + w * 0.55 + r() * 1.5, s * w); x.stroke(); } }
    x.strokeStyle = `rgba(${col[0] - 30},${col[1] - 25},${col[2] - 20},.85)`; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-len / 2 - len * 0.12, 0); x.quadraticCurveTo(0, -len * 0.04, len / 2, 0); x.stroke();
    x.restore();
  };
  const wisp = (x, pts, w, color, a) => {   // 一縷煙：沿著幾個點的軟筆
    for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; for (let k = 0; k < 8; k++) { const t = k / 8, px = ax + (bx - ax) * t, py = ay + (by - ay) * t, f = (i + t) / (pts.length - 1); glow(x, px, py, w * (1 - f * 0.6), color, a * (1 - f)); } }
  };

  // 被光照著的墨：離光近的筆畫透暖色，朝光那一面的筆邊亮一線，越遠越回墨色（曉的堯、讀的言、丹）
  const litInk = (x, m, seed, lx, ly, R, near, mid, rimRGB, rimA = 0.95) => {
    const lit = x.createRadialGradient(lx, ly, 12, lx, ly, R); lit.addColorStop(0, near); lit.addColorStop(0.35, mid); lit.addColorStop(0.7, INK); lit.addColorStop(1, INK);
    ink(x, m, seed, lit);
    // 朝光的那一面：字往背光的方向挪一點，挖掉剩下的就是朝光的邊
    const d = Math.hypot(S / 2 - lx, S / 2 - ly) || 1, dx = (S / 2 - lx) / d * 2.4, dy = (S / 2 - ly) / d * 2.4;
    const sh = mk(); sh.getContext('2d').drawImage(m, dx, dy);
    const rim = x.createRadialGradient(lx, ly, 12, lx, ly, R * 0.9); rim.addColorStop(0, `rgba(${rimRGB},${rimA})`); rim.addColorStop(0.5, `rgba(${rimRGB},${rimA * 0.5})`); rim.addColorStop(1, `rgba(${rimRGB},0)`);
    x.drawImage(fillMask(minus(m, sh), rim), 0, 0);
  };
  const holes = (g, pick) => { const c = mk(); if (!g.cs) return c; g.paint(c, g.cs.filter((o) => o.parent !== undefined && o.parent >= 0 && pick(o)).map((o) => o.q)); return c; };
  const water = (x, top, seed, t, tint = '120,160,190') => {   // 一片淺水：從水線往下慢慢深，幾道水紋
    const r = rngOf('水' + seed); const gr = x.createLinearGradient(0, top - 8, 0, S); gr.addColorStop(0, `rgba(${tint},0)`); gr.addColorStop(0.18, `rgba(${tint},.2)`); gr.addColorStop(1, `rgba(${tint},.4)`); x.fillStyle = gr; x.fillRect(0, top - 8, S, S - top + 8);
    x.strokeStyle = 'rgba(70,110,140,.35)'; x.lineWidth = 1; for (let i = 0; i < 9; i++) { const y = top + 5 + r() * (S - top - 10), x0 = r() * S, w = 14 + r() * 40, o = Math.sin(t * 1.2 + i) * 3; x.beginPath(); x.moveTo(x0 + o, y); x.quadraticCurveTo(x0 + w / 2 + o, y - 2, x0 + w + o, y); x.stroke(); }
  };

  // ── 每個字自己的樣子 ──
  const ART = {};
  // 破曉：日旁是一輪初升的朱日，底下漫上一層晨光
  ART.DAWN = (x, g, t, seed) => {
    field(x, () => { const gr = x.createLinearGradient(0, S - IN, 0, S * 0.35); gr.addColorStop(0, 'rgba(244,160,80,.42)'); gr.addColorStop(0.5, 'rgba(246,196,120,.18)'); gr.addColorStop(1, 'rgba(246,196,120,0)'); x.fillStyle = gr; x.fillRect(0, 0, S, S); });
    const { rad: sun, rest } = split(g, 0, 0, 0.36, 1), b = g.bb, sx = b.x0 + b.w * 0.16, sy = b.y0 + b.h * 0.5;
    field(x, () => { x.save(); x.globalAlpha = 0.5; for (let i = 0; i < 9; i++) { const a = Math.PI * (0.62 + i * 0.095) + Math.sin(t * 0.7 + i) * 0.01; x.strokeStyle = 'rgba(240,150,70,.28)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(sx + Math.cos(a) * 30, sy + Math.sin(a) * 30); x.lineTo(sx + Math.cos(a) * 110, sy + Math.sin(a) * 110); x.stroke(); } x.restore(); });
    glow(x, sx, sy, 58, '246,150,70', 0.55);
    halo(x, sun, 'rgba(240,120,50,.9)', 12, 2);
    // 堯被日照著：離日近的筆畫透一點暖褐，朝日的那一面筆邊亮一線，越遠越淡（同燭裡火照蜀）
    litInk(x, rest, seed, sx, sy, 150, '#6a2f19', '#3e2419', '255,176,96');
    const gr = x.createLinearGradient(0, b.y0, 0, b.y1); gr.addColorStop(0, '#d9562c'); gr.addColorStop(1, '#a8301f'); x.drawImage(fillMask(sun, gr), 0, 0);
  };
  // 始作：字是剛刻成的一塊木頭——木紋、刀口的亮邊與暗邊，腳邊兩捲刨花
  ART.CRAFT = (x, g, t, seed) => {
    const r = rngOf('作' + seed), b = g.bb;
    const sh = (dx, dy) => { const c = mk(), cx = c.getContext('2d'); cx.drawImage(g.c, dx, dy); return c; };
    x.save(); x.shadowColor = 'rgba(70,45,20,.45)'; x.shadowBlur = 5; x.shadowOffsetX = 2; x.shadowOffsetY = 3; x.drawImage(fillMask(g.c, '#8a5a30'), 0, 0); x.restore();
    const wood = mk(), wx = wood.getContext('2d'); wx.fillStyle = '#b98550'; wx.fillRect(0, 0, S, S);
    for (let i = 0; i < 70; i++) { const y0 = b.y0 - 10 + i * (b.h + 20) / 70, amp = 2 + r() * 3, ph = r() * 6; wx.strokeStyle = r() < 0.5 ? `rgba(110,66,30,${0.18 + r() * 0.25})` : `rgba(230,190,130,${0.12 + r() * 0.18})`; wx.lineWidth = 0.8 + r() * 1.4; wx.beginPath(); for (let xx = b.x0 - 10; xx <= b.x1 + 10; xx += 4) { const yy = y0 + Math.sin(xx * 0.035 + ph) * amp + Math.sin(xx * 0.11 + ph * 2) * 0.8; xx === b.x0 - 10 ? wx.moveTo(xx, yy) : wx.lineTo(xx, yy); } wx.stroke(); }
    for (let k = 0; k < 2; k++) { const kx = b.x0 + b.w * (0.3 + r() * 0.4), ky = b.y0 + b.h * (0.3 + r() * 0.4); for (let q = 0; q < 6; q++) { wx.strokeStyle = `rgba(100,58,26,${0.35 - q * 0.04})`; wx.lineWidth = 1; wx.beginPath(); wx.ellipse(kx, ky, 3 + q * 3.2, 1.6 + q * 1.5, 0, 0, 7); wx.stroke(); } }
    wx.globalCompositeOperation = 'destination-in'; wx.drawImage(g.c, 0, 0); x.drawImage(wood, 0, 0);
    x.drawImage(fillMask(minus(g.c, sh(1.6, 1.6)), 'rgba(255,232,190,.75)'), 0, 0);
    x.drawImage(fillMask(minus(g.c, sh(-1.6, -1.6)), 'rgba(70,40,15,.6)'), 0, 0);
    const curl = (cx, cy, rr, rot, turns) => { x.save(); x.translate(cx, cy); x.rotate(rot); x.lineCap = 'round'; const n = 60; for (let k = 0; k < n; k++) { const u = k / n, a = u * Math.PI * 2 * turns, rad = rr * (1 - u * 0.75); const a2 = (k + 1) / n * Math.PI * 2 * turns, rad2 = rr * (1 - (k + 1) / n * 0.75); x.strokeStyle = Math.cos(a) > 0 ? 'rgba(214,170,108,1)' : 'rgba(168,118,64,1)'; x.lineWidth = 4.2 - u * 2.4; x.beginPath(); x.moveTo(Math.cos(a) * rad, Math.sin(a) * rad * 0.7); x.lineTo(Math.cos(a2) * rad2, Math.sin(a2) * rad2 * 0.7); x.stroke(); } x.restore(); };
    curl(206, 212, 15, 0.35, 1.6); curl(182, 226, 9, -0.5, 1.3);
    for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(190,146,90,${0.4 + r() * 0.4})`; x.fillRect(168 + r() * 64, 200 + r() * 36, 1.4 + r(), 1.4 + r()); }
  };
  // 舉火：字的上緣冒出火苗，筆畫裡透著紅，幾點火星
  ART.FIRE = (x, g, t, seed) => {
    const r = rngOf('火' + seed), b = g.bb;
    field(x, () => glow(x, S / 2, b.y1 - b.h * 0.25, 120, '255,140,60', 0.28));
    halo(x, g.c, 'rgba(240,110,40,.75)', 10, 2);
    const flames = tops(g, 7).slice(0, 18);
    flames.forEach(([fx, fy], i) => { const up = 1 - (fy - b.y0) / b.h, h = 12 + up * 20 + r() * 8, w = 7 + r() * 5, sway = Math.sin(t * 6 + i * 1.7) * 3 + (r() - 0.5) * 4; flame(x, fx, fy + 4, w, h, sway, 0.8 + up * 0.2); });
    const gr = x.createLinearGradient(0, b.y1, 0, b.y0); gr.addColorStop(0, INK); gr.addColorStop(0.5, '#3b1a12'); gr.addColorStop(1, '#8e2a17');
    ink(x, g.c, seed, gr, 0.3);
    for (let i = 0; i < 12; i++) {
      const [fx, fy] = flames[i % flames.length], life = (r() + t * 0.35) % 1, ex = fx + (r() - 0.5) * 16 + Math.sin(t * 3 + i) * 3, ey = fy - 12 - life * 30;
      if (ey < IN + 4) continue; const a = 1 - life;
      glow(x, ex, ey, 4.2, '255,160,60', 0.9 * a); x.fillStyle = `rgba(255,226,150,${0.95 * a})`; x.fillRect(ex - 1.1, ey - 1.1, 2.2, 2.2);
    }
  };
  // 容膝：一圈磚圍成的小屋（磚照遊戲裡的實底），底下留一道門，屋裡一盞燈的暖光
  ART.SHELTER = (x, g, t, seed) => {
    const r = rngOf('膝' + seed), x0 = IN, x1 = S - IN, BH = 11, door = [S / 2 - 20, S / 2 + 20];
    field(x, () => {
      const fl = 1 + Math.sin(t * 7) * 0.04 + Math.sin(t * 13.3) * 0.03; glow(x, S * 0.7, S * 0.7, 150 * fl, '255,196,110', 0.42); glow(x, S * 0.74, S * 0.74, 26 * fl, '255,226,160', 0.7);
      const brick = (bx, by, bw, bh) => { const v = (r() - 0.5) * 14; x.fillStyle = `rgb(${220 + v},${194 + v},${162 + v})`; x.fillRect(bx, by, bw, bh); x.strokeStyle = 'rgba(110,66,44,.42)'; x.lineWidth = 1.2; x.strokeRect(bx + 0.6, by + 0.6, bw - 1.2, bh - 1.2); };
      for (let row = 0; row < 2; row++) for (let bx = x0 - (row ? 13 : 0); bx < x1; bx += 26) { brick(bx, x0 + row * BH, 26, BH); if (bx + 26 <= door[0] || bx >= door[1]) brick(bx, x1 - 2 * BH + row * BH, 26, BH); else { if (bx < door[0]) brick(bx, x1 - 2 * BH + row * BH, door[0] - bx, BH); if (bx + 26 > door[1]) brick(door[1], x1 - 2 * BH + row * BH, bx + 26 - door[1], BH); } }
      for (let col = 0; col < 2; col++) for (let by = x0 + 2 * BH - (col ? 13 : 0); by < x1 - 2 * BH; by += 26) { const h = Math.min(26, x1 - 2 * BH - by), y = Math.max(by, x0 + 2 * BH); brick(x0 + col * BH, y, BH, h - (y - by)); brick(x1 - 2 * BH + col * BH, y, BH, h - (y - by)); }
      x.fillStyle = 'rgba(110,70,40,.5)'; x.fillRect(door[0], x1 - 2 * BH, 2, 2 * BH); x.fillRect(door[1] - 2, x1 - 2 * BH, 2, 2 * BH);
    });
    ink(x, g.c, seed);
  };
  // 燭幽：夜裡，火旁亮著，照得字發暖光；一縷魄在光邊散成火星
  ART.GHOST = (x, g, t, seed) => {
    const r = rngOf('燭' + seed), b = g.bb, { rad: fire, rest } = split(g, 0, 0, 0.4, 1), fx = b.x0 + b.w * 0.17, fy = b.y0 + b.h * 0.42;
    field(x, () => {
      x.fillStyle = '#1e2234'; x.fillRect(0, 0, S, S);
      glow(x, fx, fy, 150, '255,180,96', 0.55); glow(x, fx, fy, 60, '255,214,150', 0.45);
      const wx = 212 + Math.sin(t * 0.8) * 3, wy = 62 + Math.cos(t * 0.6) * 2;
      for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = r() * 18; glow(x, wx + Math.cos(a) * d + 6, wy + Math.sin(a) * d * 1.3, 9 + r() * 8, '150,140,200', 0.1); }
      for (let i = 0; i < 16; i++) { const u = r(), px = wx - 14 - u * 26 + (r() - 0.5) * 10, py = wy + 10 + u * 22 + (r() - 0.5) * 12, tw = 0.5 + 0.5 * Math.sin(t * 5 + i * 2); x.fillStyle = `rgba(255,${170 + r() * 60},90,${(0.35 + r() * 0.5) * tw})`; x.fillRect(px, py, 1.7, 1.7); }
    });
    const lit = x.createLinearGradient(fx, 0, b.x1, 0); lit.addColorStop(0, '#f6dcae'); lit.addColorStop(1, '#a89a86');
    halo(x, fire, 'rgba(255,150,60,.95)', 14, 2);
    halo(x, rest, 'rgba(255,190,110,.35)', 6);
    x.drawImage(fillMask(rest, lit), 0, 0);
    const fg = x.createLinearGradient(0, b.y1, 0, b.y0); fg.addColorStop(0, '#e2672a'); fg.addColorStop(1, '#ffd27a'); x.drawImage(fillMask(fire, fg), 0, 0);
  };
  // 待旦：旦本來就是日出地平線——夜空退到天邊一抹晨光，十三顆星還沒退完
  ART.NIGHT13 = (x, g, t, seed) => {
    const r = rngOf('旦' + seed), b = g.bb, gap = rowGap(g), hy = gap ? gap.y : b.y0 + b.h * 0.8;
    const { rad: sun, rest: line } = split(g, 0, 0, 1, (hy - b.y0) / b.h);
    field(x, () => {
      const sky = x.createLinearGradient(0, IN, 0, hy + 14); sky.addColorStop(0, '#1d2440'); sky.addColorStop(0.55, '#5a4a6a'); sky.addColorStop(0.85, '#d9895a'); sky.addColorStop(1, '#f3c27e');
      x.fillStyle = sky; x.fillRect(0, 0, S, hy + 14); x.fillStyle = '#efe5cf'; x.fillRect(0, hy + 14, S, S);
      const gr = x.createLinearGradient(0, hy + 14, 0, S); gr.addColorStop(0, 'rgba(120,90,60,.35)'); gr.addColorStop(1, 'rgba(120,90,60,0)'); x.fillStyle = gr; x.fillRect(0, hy + 14, S, S);
      for (let i = 0; i < 13; i++) { const sx = IN + 8 + r() * (S - 2 * IN - 16), sy = IN + 6 + r() * (hy - IN - 70); const a = clamp(1 - (sy - IN) / (hy - IN), 0.2, 1) * (0.55 + 0.45 * Math.sin(t * 2 + i)); glow(x, sx, sy, 4, '255,250,230', 0.7 * a); x.fillStyle = `rgba(255,252,240,${a})`; x.fillRect(sx - 0.9, sy - 0.9, 1.8, 1.8); }
      glow(x, S / 2, hy + 4, 120, '255,190,110', 0.5);
    });
    halo(x, sun, 'rgba(255,150,70,.95)', 16, 2);
    const sg = x.createLinearGradient(0, b.y0, 0, hy); sg.addColorStop(0, '#e05a2c'); sg.addColorStop(1, '#f39a3e'); x.drawImage(fillMask(sun, sg), 0, 0);
    ink(x, line, seed);
  };
  // 臂鷹：一陣風；字往右一撲、身後留一道淡影；兩根落羽
  ART.EAGLE = (x, g, t, seed) => {
    field(x, () => {
      x.lineCap = 'round';
      [[34, 0.3, 1], [52, 0.2, 0.7], [70, 0.12, 0.5], [196, 0.22, 0.9], [214, 0.16, 0.7], [230, 0.1, 0.5]].forEach(([yy, a, k], i) => { x.strokeStyle = `rgba(90,110,130,${a})`; x.lineWidth = 2.2 * k; x.beginPath(); const o = Math.sin(t * 1.5 + i) * 4; x.moveTo(IN + 4 + o, yy + 10); x.bezierCurveTo(70, yy - 10, 150, yy + 14, S - IN - 8 + o, yy - 6); x.stroke(); });
    });
    const gr = x.createLinearGradient(0, g.bb.y0, 0, g.bb.y1); gr.addColorStop(0, INK); gr.addColorStop(0.5, '#2a1f17'); gr.addColorStop(1, '#4e331f');
    ink(x, g.c, seed, gr);
    feather(x, 58, 210, 74, -0.6, seed + 'a'); feather(x, 206, 50, 44, 2.5, seed + 'b', [120, 86, 52]);
  };
  // 魂兮歸來：四散的魂一縷一縷飄回字裡（帶尾巴的光點），字帶一層冷光
  ART.REVIVE = (x, g, t, seed) => {
    const r = rngOf('魂' + seed), b = g.bb;
    field(x, () => {
      glow(x, S / 2, S / 2, 110, '150,175,230', 0.22);
      for (let i = 0; i < 16; i++) {
        const a0 = (i / 16) * Math.PI * 2 + r() * 0.3, d0 = 150, d1 = 64 + r() * 20, head = 0.5 + ((r() * 0.45 + t * 0.12) % 0.45), spin = 0.9;
        const pt = (u) => { const d = d0 + (d1 - d0) * u, a = a0 + u * spin; return [S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d * 0.95]; };
        const n = 18; for (let k = 0; k < n; k++) { const u0 = head - 0.5 + k / n * 0.5, u1 = u0 + 0.5 / n; if (u0 < 0) continue; const [ax, ay] = pt(u0), [bx, by] = pt(u1); const f = k / n; x.strokeStyle = `rgba(170,194,240,${0.05 + f * 0.5})`; x.lineWidth = 0.6 + f * 2.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); }
        const [hx, hy] = pt(head); glow(x, hx, hy, 6, '210,226,255', 0.9); x.fillStyle = 'rgba(240,246,255,.95)'; x.beginPath(); x.arc(hx, hy, 1.5, 0, 7); x.fill();
      }
    });
    halo(x, g.c, 'rgba(140,170,230,.8)', 9, 2);
    const gr = x.createLinearGradient(0, b.y0, 0, b.y1); gr.addColorStop(0, '#3a3f5c'); gr.addColorStop(0.55, INK); gr.addColorStop(1, INK);
    ink(x, g.c, seed, gr);
  };

  // ── 第二批：耕讀漁樵 ──
  // 垂綸：字下是一片淺水；右上垂下一根釣絲，浮子在水上點出漣漪
  ART.ANGLE = (x, g, t, seed) => {
    const b = g.bb, wl = b.y1 + 6;
    field(x, () => {
      water(x, wl, seed, t);
      const fx = 196, fy = wl + 16 + Math.sin(t * 2.2) * 1.2;
      for (let k = 0; k < 3; k++) { const rr = 7 + k * 7 + ((t * 6) % 7); x.strokeStyle = `rgba(60,100,130,${0.4 - k * 0.12})`; x.lineWidth = 1; x.beginPath(); x.ellipse(fx, fy + 2, rr, rr * 0.32, 0, 0, 7); x.stroke(); }
      x.strokeStyle = 'rgba(40,34,28,.6)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(S - IN, IN + 8); x.quadraticCurveTo(S - IN - 26, fy - 70, fx, fy - 4); x.stroke();
      x.fillStyle = '#c0392b'; x.beginPath(); x.ellipse(fx, fy - 3, 2.6, 4.2, 0, 0, 7); x.fill(); x.fillStyle = '#f2ead8'; x.beginPath(); x.ellipse(fx, fy + 1.5, 2.6, 2, 0, 0, Math.PI); x.fill();
    });
    ink(x, g.c, seed);
  };
  // 稼穡：整個字長成一叢稻——筆畫是稻稈（下青上黃、直紋、稈節），筆頭結出沉甸甸往下垂的穗，旁邊抽幾片葉
  ART.HARVEST = (x, g, t, seed) => {
    const r = rngOf('穡' + seed), b = g.bb;
    field(x, () => { const gr = x.createLinearGradient(0, S - IN - 40, 0, S - IN); gr.addColorStop(0, 'rgba(150,170,90,0)'); gr.addColorStop(1, 'rgba(150,170,90,.28)'); x.fillStyle = gr; x.fillRect(0, S - IN - 40, S, 40); });
    // 葉：從筆畫邊上往外抽，先畫，壓在字底下
    const leaves = []; for (let k = 0; k < 400 && leaves.length < 6; k++) { const px = b.x0 + r() * b.w, py = b.y0 + b.h * (0.35 + r() * 0.6); if (on(g, px, py) && !on(g, px + 5, py) && px > S / 2) leaves.push([px, py, 1]); else if (on(g, px, py) && !on(g, px - 5, py) && px < S / 2) leaves.push([px, py, -1]); }
    leaves.forEach(([px, py, d], i) => { const sw = Math.sin(t * 1.5 + i) * 2, L = 24 + r() * 14; x.fillStyle = `rgba(${96 + r() * 30},${128 + r() * 20},${52 + r() * 10},.85)`; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + d * L * 0.5, py - 10 - r() * 6, px + d * L + sw, py - 4 + r() * 10); x.quadraticCurveTo(px + d * L * 0.45, py - 3, px, py + 3); x.closePath(); x.fill(); });
    const straw = mk(), sx = straw.getContext('2d'), sg = sx.createLinearGradient(0, b.y1, 0, b.y0); sg.addColorStop(0, '#4f6a26'); sg.addColorStop(0.45, '#8f7a26'); sg.addColorStop(1, '#b8892a'); sx.fillStyle = sg; sx.fillRect(0, 0, S, S);
    for (let i = 0; i < 170; i++) { const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h; sx.strokeStyle = r() < 0.5 ? `rgba(110,80,25,${0.18 + r() * 0.2})` : `rgba(255,236,170,${0.15 + r() * 0.2})`; sx.lineWidth = 0.8; sx.beginPath(); sx.moveTo(px, py); sx.lineTo(px + (r() - 0.5) * 1.5, py + 6 + r() * 12); sx.stroke(); }
    for (let i = 0; i < 22; i++) { const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h; sx.fillStyle = 'rgba(100,70,20,.45)'; sx.fillRect(px - 4, py, 8, 1.4); }   // 稈節
    sx.globalCompositeOperation = 'destination-in'; sx.drawImage(g.c, 0, 0);
    x.save(); x.shadowColor = 'rgba(60,44,12,.6)'; x.shadowBlur = 2.2; x.drawImage(fillMask(g.c, '#4a3a14'), 0, 0); x.restore(); x.drawImage(straw, 0, 0);
    { const inner = mk(), ix = inner.getContext('2d'); ix.drawImage(g.c, 0, 0); ix.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ix.drawImage(g.c, Math.cos(a) * 1.4, Math.sin(a) * 1.4); } x.drawImage(fillMask(minus(g.c, inner), 'rgba(60,44,14,.7)'), 0, 0); }
    const sh = mk(); sh.getContext('2d').drawImage(g.c, 1.3, 1.3); x.drawImage(fillMask(minus(g.c, sh), 'rgba(255,240,190,.6)'), 0, 0);
    // 穗：從最高的幾個筆頭冒出，先往上一點再沉沉往下垂
    tops(g, 16).slice(0, 8).forEach(([fx, fy], i) => {
      const d = fx < S / 2 ? -1 : 1, sw = Math.sin(t * 1.6 + i * 1.3) * 1.5, up = [fx + d * 3, fy - 10], tip = [fx + d * (16 + r() * 6) + sw, fy + 4 + r() * 6];
      x.strokeStyle = 'rgba(150,112,40,.9)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(fx, fy + 3); x.quadraticCurveTo(up[0], up[1] - 4, tip[0], tip[1]); x.stroke();
      for (let k = 0; k < 9; k++) { const u = 0.25 + k / 12, qx = (1 - u) * (1 - u) * fx + 2 * (1 - u) * u * up[0] + u * u * tip[0], qy = (1 - u) * (1 - u) * (fy + 3) + 2 * (1 - u) * u * (up[1] - 4) + u * u * tip[1];
        x.fillStyle = `rgba(${204 + r() * 30},${150 + r() * 25},${46 + r() * 20},.95)`; x.strokeStyle = 'rgba(120,80,20,.8)'; x.lineWidth = 0.6; x.beginPath(); x.ellipse(qx + d * 1.5, qy + 2, 1.9, 3.1, d * 0.6, 0, 7); x.fill(); x.stroke(); x.strokeStyle = 'rgba(170,120,40,.6)'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(qx + d * 1.5, qy + 4.5); x.lineTo(qx + d * 3, qy + 9); x.stroke(); }
    });
  };
  // 調和：口是一碗熱飯，冒著熱氣；禾旁是新穀的青黃
  ART.HARMONY = (x, g, t, seed) => {
    const r = rngOf('和' + seed), { rad: he, rest: kou } = split(g, 0, 0, 0.55, 1), b = g.bb;
    let kx0 = S, kx1 = 0, ky0 = S; { const a = kou.getContext('2d').getImageData(0, 0, S, S).data; for (let i = 0; i < S * S; i++) if (a[i * 4 + 3] > 60) { const xx = i % S, yy = (i / S) | 0; kx0 = Math.min(kx0, xx); kx1 = Math.max(kx1, xx); ky0 = Math.min(ky0, yy); } }
    const cx = (kx0 + kx1) / 2;
    field(x, () => { glow(x, cx, ky0 + 30, 70, '255,190,110', 0.3);
      for (let i = 0; i < 3; i++) { const sx = cx - 14 + i * 14, ph = t * 1.4 + i * 2.1; for (let k = 0; k < 22; k++) { const u = k / 21, px = sx + Math.sin(ph + u * 6) * (2 + u * 7), py = ky0 - 4 - u * 70; glow(x, px, py, 4 + u * 7, '140,130,120', 0.2 * (1 - u)); } } });
    const bowl = holes(g, (o) => o.cx > b.x0 + b.w * 0.55);
    const rice = mk(), rx = rice.getContext('2d'); rx.fillStyle = '#f6f0e0'; rx.fillRect(0, 0, S, S);
    for (let i = 0; i < 160; i++) { const px = kx0 + r() * (kx1 - kx0), py = ky0 + r() * 90; rx.fillStyle = 'rgba(255,255,250,.95)'; rx.strokeStyle = 'rgba(150,140,120,.55)'; rx.lineWidth = 0.6; rx.beginPath(); rx.ellipse(px, py, 1.4, 2.6, r() * 3, 0, 7); rx.fill(); rx.stroke(); }
    rx.globalCompositeOperation = 'destination-in'; rx.drawImage(bowl, 0, 0); x.drawImage(rice, 0, 0);
    ink(x, kou, seed, '#4a3020');
    const gg = x.createLinearGradient(0, b.y0, 0, b.y1); gg.addColorStop(0, '#5e8c34'); gg.addColorStop(1, '#a8902e'); ink(x, he, seed + '禾', gg, 0.25, 0.35);
  };
  // 埏埴：字是一件剛出窯的陶——陶土的紅褐、細砂點、一層釉光；底下窯火映上來
  ART.KILN = (x, g, t, seed) => {
    const r = rngOf('埴' + seed), b = g.bb;
    field(x, () => { const fl = 1 + Math.sin(t * 5) * 0.05 + Math.sin(t * 11.7) * 0.03; glow(x, S / 2, S - IN + 10, 130 * fl, '255,130,50', 0.42); glow(x, S / 2, S - IN + 4, 60 * fl, '255,190,90', 0.4); });
    x.save(); x.shadowColor = 'rgba(90,40,20,.4)'; x.shadowBlur = 5; x.shadowOffsetY = 2; x.drawImage(fillMask(g.c, '#8a4326'), 0, 0); x.restore();
    const clay = mk(), cx2 = clay.getContext('2d'), cg = cx2.createLinearGradient(0, b.y0, 0, b.y1); cg.addColorStop(0, '#b8693e'); cg.addColorStop(1, '#93492a'); cx2.fillStyle = cg; cx2.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) { cx2.fillStyle = r() < 0.5 ? `rgba(70,30,15,${0.2 + r() * 0.3})` : `rgba(240,200,160,${0.15 + r() * 0.25})`; cx2.fillRect(b.x0 + r() * b.w, b.y0 + r() * b.h, 1 + r() * 1.2, 1 + r() * 1.2); }
    for (let i = 0; i < 14; i++) { const yy = b.y0 + b.h * (i / 14) + r() * 4; cx2.strokeStyle = 'rgba(80,35,18,.12)'; cx2.lineWidth = 1; cx2.beginPath(); cx2.moveTo(b.x0, yy); cx2.bezierCurveTo(b.x0 + b.w * 0.3, yy - 2, b.x0 + b.w * 0.7, yy + 2, b.x1, yy); cx2.stroke(); }   // 拉坯的指痕
    const gl = cx2.createLinearGradient(b.x0, b.y0, b.x1, b.y1); gl.addColorStop(0, 'rgba(255,240,220,.28)'); gl.addColorStop(0.35, 'rgba(255,240,220,0)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); cx2.fillStyle = gl; cx2.fillRect(0, 0, S, S);
    cx2.globalCompositeOperation = 'destination-in'; cx2.drawImage(g.c, 0, 0); x.drawImage(clay, 0, 0);
    const sh = (dx, dy) => { const c = mk(); c.getContext('2d').drawImage(g.c, dx, dy); return c; };
    x.drawImage(fillMask(minus(g.c, sh(1.4, 1.4)), 'rgba(255,226,196,.55)'), 0, 0);   // 釉光：左上一線亮
    const under = x.createLinearGradient(0, b.y1, 0, b.y0); under.addColorStop(0, 'rgba(255,150,70,.85)'); under.addColorStop(0.5, 'rgba(255,150,70,0)');
    x.drawImage(fillMask(minus(g.c, sh(0, -2.2)), under), 0, 0);   // 窯火從下面映上來：筆畫的下緣透橘
  };
  // 狸奴：整個字是一隻狸貓的背影——全身虎斑毛，里的頂上冒一對貓耳，右下甩出一條帶環紋的尾巴
  ART.CAT = (x, g, t, seed) => {
    const r = rngOf('狸' + seed), b = g.bb, { rest: li } = split(g, 0, 0, 0.36, 1);
    let lx0 = S, lx1 = 0, ly0 = S; { const a = li.getContext('2d').getImageData(0, 0, S, S).data; for (let i = 0; i < S * S; i++) if (a[i * 4 + 3] > 100) { const xx = i % S, yy = (i / S) | 0; lx0 = Math.min(lx0, xx); lx1 = Math.max(lx1, xx); ly0 = Math.min(ly0, yy); } }
    const FUR = (gx, x0, y0, x1, y1) => { const gg = gx.createLinearGradient(0, y0, 0, y1); gg.addColorStop(0, '#a3713f'); gg.addColorStop(1, '#6f4524'); gx.fillStyle = gg; gx.fillRect(0, 0, S, S); };
    // 尾巴：先畫，壓在字底下
    const tw = Math.sin(t * 1.4) * 4, tail = [[b.x1 - 18, b.y1 - 6], [b.x1 + 22, b.y1 + 10], [b.x1 + 30 + tw, b.y1 - 46], [b.x1 + 12 + tw, b.y1 - 66]];
    const at = (u) => { const [p0, p1, p2, p3] = tail, m = 1 - u; return [m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0], m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1]]; };
    x.lineCap = 'round'; for (let k = 0; k < 40; k++) { const u0 = k / 40, u1 = (k + 1) / 40, [ax, ay] = at(u0), [bx, by] = at(u1), band = Math.floor(u0 * 9) % 2; x.strokeStyle = u0 > 0.86 ? '#2a1a10' : band ? '#5b371c' : '#9c6a3a'; x.lineWidth = 13 - u0 * 7; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); }
    // 貓耳：在里的頂上兩角
    const ear = (ex, ey, d) => { x.fillStyle = '#7a4c28'; x.beginPath(); x.moveTo(ex - 11, ey + 4); x.lineTo(ex + d * 3, ey - 20); x.lineTo(ex + 11, ey + 4); x.closePath(); x.fill(); x.fillStyle = 'rgba(214,150,140,.85)'; x.beginPath(); x.moveTo(ex - 5, ey + 2); x.lineTo(ex + d * 2, ey - 12); x.lineTo(ex + 5, ey + 2); x.closePath(); x.fill(); x.fillStyle = '#2a1a10'; x.beginPath(); x.moveTo(ex + d * 3 - 3, ey - 15); x.lineTo(ex + d * 3, ey - 21); x.lineTo(ex + d * 3 + 3, ey - 15); x.closePath(); x.fill(); };
    const ew = (lx1 - lx0); ear(lx0 + ew * 0.2, ly0 + 2, -1); ear(lx1 - ew * 0.2, ly0 + 2, 1);
    // 全身的毛：底色、一道道背上的斑紋、細毛
    const fur = mk(), fx = fur.getContext('2d'); FUR(fx, b.x0, b.y0, b.x1, b.y1);
    fx.strokeStyle = 'rgba(40,24,12,.7)'; fx.lineCap = 'round'; for (let i = 0; i < 11; i++) { const yy = b.y0 + i * b.h / 10 + r() * 4; fx.lineWidth = 3 + r() * 2.5; fx.beginPath(); fx.moveTo(b.x0 - 4, yy + 4); fx.quadraticCurveTo(S / 2, yy - 8 - r() * 4, b.x1 + 4, yy + 4); fx.stroke(); }
    for (let i = 0; i < 700; i++) { fx.strokeStyle = `rgba(${r() < 0.5 ? '232,196,150' : '50,30,15'},${0.12 + r() * 0.2})`; fx.lineWidth = 0.7; const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h; fx.beginPath(); fx.moveTo(px, py); fx.lineTo(px + (r() - 0.5) * 3, py + 2 + r() * 3); fx.stroke(); }
    fx.globalCompositeOperation = 'destination-in'; fx.drawImage(g.c, 0, 0);
    x.save(); x.shadowColor = 'rgba(28,26,23,.4)'; x.shadowBlur = 2.4; x.drawImage(fur, 0, 0); x.restore();
    const sh = mk(); sh.getContext('2d').drawImage(g.c, 1.3, 1.3); x.drawImage(fillMask(minus(g.c, sh), 'rgba(250,220,180,.45)'), 0, 0);   // 毛邊的光
  };
  // 安居：雪夜裡的一間屋——字就是屋，雪積在每一橫的上緣，字裡兩個空處亮著窗燈，字頂冒一縷炊煙，地上的雪映著燈光
  ART.HOME = (x, g, t, seed) => {
    const r = rngOf('居' + seed), b = g.bb, win = holes(g, () => true);
    let wx = 0, wy = 0, wn = 0; { const a = win.getContext('2d').getImageData(0, 0, S, S).data; for (let i = 0; i < S * S; i++) if (a[i * 4 + 3] > 100) { wx += i % S; wy += (i / S) | 0; wn++; } } wx /= wn || 1; wy /= wn || 1;
    const gy = b.y1 + 1;
    field(x, () => {
      const sky = x.createLinearGradient(0, IN, 0, gy); sky.addColorStop(0, '#2c3550'); sky.addColorStop(1, '#4d5672'); x.fillStyle = sky; x.fillRect(0, 0, S, gy);
      const sn = x.createLinearGradient(0, gy, 0, S); sn.addColorStop(0, '#d9dde6'); sn.addColorStop(1, '#bfc6d4'); x.fillStyle = sn; x.fillRect(0, gy, S, S);
      glow(x, wx, gy + 6, 90, '255,190,110', 0.45);   // 窗光落在雪地上
      // 炊煙：從字最高的那一點往上飄
      const [sx, sy] = tops(g, 10).find((p) => p[0] > S / 2) || [b.x1 - 20, b.y0];
      for (let i = 0; i < 28; i++) { const u = i / 27, px = sx + Math.sin(u * 5 + t * 0.9) * (2 + u * 9) + u * 12, py = sy - 4 - u * (sy - IN - 4); glow(x, px, py, 4 + u * 9, '200,200,210', 0.2 * (1 - u * 0.7)); }
    });
    // 屋：深色的字
    x.save(); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 3; x.drawImage(fillMask(g.c, '#231b17'), 0, 0); x.restore();
    // 窗燈
    const fl = 1 + Math.sin(t * 6) * 0.06 + Math.sin(t * 13) * 0.04;
    x.save(); x.shadowColor = `rgba(255,170,80,${0.95 * fl})`; x.shadowBlur = 16; x.drawImage(fillMask(win, 'rgba(255,200,110,.95)'), 0, 0); x.restore();
    const wg = x.createRadialGradient(wx, wy, 2, wx, wy, 60); wg.addColorStop(0, '#ffe6a8'); wg.addColorStop(1, '#f0a04a'); x.drawImage(fillMask(win, wg), 0, 0);
    // 積雪：字往上挪幾點，多出來的那一條就是每一橫上緣的雪；邊上一點藍影
    const up = mk(), ux = up.getContext('2d'); for (let k = 1; k <= 5; k++) ux.drawImage(g.c, 0, -k);
    const cap = minus(up, g.c), lumpy = mk(), lx = lumpy.getContext('2d'); lx.drawImage(cap, 0, 0); lx.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 120; i++) { lx.beginPath(); lx.arc(r() * S, b.y0 - 6 + r() * (b.h + 6), 1 + r() * 2.2, 0, 7); lx.fill(); }
    x.save(); x.shadowColor = 'rgba(120,140,180,.6)'; x.shadowBlur = 2; x.shadowOffsetY = 1; x.drawImage(fillMask(lumpy, '#f4f6fb'), 0, 0); x.restore();
    // 飄雪
    field(x, () => { for (let i = 0; i < 46; i++) { const px = (r() * S + Math.sin(t * 0.8 + i) * 6) % S, py = IN + ((r() * S + t * 18) % (S - 2 * IN)), rr = 0.8 + r() * 1.4; x.fillStyle = `rgba(250,252,255,${0.55 + r() * 0.4})`; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill(); } });
  };
  // 題匾：字題在一塊漆木匾上，描金
  ART.PLAQUE = (x, g, t, seed) => {
    const r = rngOf('匾' + seed), b = g.bb, x0 = IN + 4, y0 = IN + 18, x1 = S - IN - 4, y1 = S - IN - 18;
    field(x, () => {
      x.save(); x.shadowColor = 'rgba(40,20,10,.5)'; x.shadowBlur = 8; x.shadowOffsetY = 4; x.fillStyle = '#2a1a14'; x.fillRect(x0, y0, x1 - x0, y1 - y0); x.restore();
      const lg = x.createLinearGradient(0, y0, 0, y1); lg.addColorStop(0, '#3b241b'); lg.addColorStop(0.5, '#2a1912'); lg.addColorStop(1, '#22140e'); x.fillStyle = lg; x.fillRect(x0, y0, x1 - x0, y1 - y0);
      for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '90,60,40' : '20,10,6'},${0.12 + r() * 0.15})`; x.lineWidth = 0.8; const yy = y0 + r() * (y1 - y0); x.beginPath(); x.moveTo(x0, yy); x.bezierCurveTo(x0 + 60, yy + r() * 4 - 2, x1 - 60, yy + r() * 4 - 2, x1, yy); x.stroke(); }
      x.strokeStyle = '#b8862e'; x.lineWidth = 2.5; x.strokeRect(x0 + 6, y0 + 6, x1 - x0 - 12, y1 - y0 - 12); x.strokeStyle = 'rgba(184,134,46,.55)'; x.lineWidth = 1; x.strokeRect(x0 + 11, y0 + 11, x1 - x0 - 22, y1 - y0 - 22);
      x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(x0, y0, x1 - x0, (y1 - y0) * 0.3);
      x.strokeStyle = 'rgba(60,40,30,.6)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(x0 + 30, y0); x.lineTo(S / 2, IN + 2); x.lineTo(x1 - 30, y0); x.stroke();
    });
    const gold = x.createLinearGradient(b.x0, b.y0, b.x1, b.y1); gold.addColorStop(0, '#f7dc8a'); gold.addColorStop(0.45, '#d4a240'); gold.addColorStop(0.7, '#b07a22'); gold.addColorStop(1, '#e8c060');
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 3; x.shadowOffsetY = 1.5; x.drawImage(fillMask(g.c, gold), 0, 0); x.restore();
    const sh = mk(); sh.getContext('2d').drawImage(g.c, 1.2, 1.2); x.drawImage(fillMask(minus(g.c, sh), 'rgba(255,248,215,.75)'), 0, 0);
    const sweep = ((t * 0.25) % 1.6) - 0.3, sg = x.createLinearGradient(b.x0, b.y0, b.x1, b.y1); sg.addColorStop(clamp(sweep - 0.08, 0, 1), 'rgba(255,255,240,0)'); sg.addColorStop(clamp(sweep, 0, 1), 'rgba(255,255,240,.35)'); sg.addColorStop(clamp(sweep + 0.08, 0, 1), 'rgba(255,255,240,0)');
    if (sweep > -0.2 && sweep < 1.2) x.drawImage(fillMask(g.c, sg), 0, 0);
  };
  // 晴耕雨讀：右上一扇格子窗，窗外下著雨；字下攤著一本線裝書；左下一盞油燈照著字，言旁離燈最近、透暖光
  ART.READ = (x, g, t, seed) => {
    const r = rngOf('讀' + seed), b = g.bb, lx = IN + 24, ly = S - IN - 34;
    const wx0 = S - IN - 72, wy0 = IN + 4, wx1 = S - IN - 4, wy1 = IN + 66;
    field(x, () => {
      // 窗：窗外的雨天、雨絲，木框與窗櫺
      x.save(); x.beginPath(); x.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); x.clip(); const sky = x.createLinearGradient(0, wy0, 0, wy1); sky.addColorStop(0, '#7c8a98'); sky.addColorStop(1, '#a7b1b9'); x.fillStyle = sky; x.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
      x.strokeStyle = 'rgba(230,236,242,.75)'; x.lineWidth = 1; for (let i = 0; i < 26; i++) { const px = wx0 + r() * (wx1 - wx0 + 20), py = wy0 + ((r() * 90 + t * 120) % 96) - 12, len = 7 + r() * 7; x.beginPath(); x.moveTo(px, py); x.lineTo(px - len * 0.3, py + len); x.stroke(); } x.restore();
      x.strokeStyle = '#5a3e2b'; x.lineWidth = 4; x.strokeRect(wx0, wy0, wx1 - wx0, wy1 - wy0); x.lineWidth = 2; x.beginPath(); for (let k = 1; k < 3; k++) { x.moveTo(wx0 + (wx1 - wx0) * k / 3, wy0); x.lineTo(wx0 + (wx1 - wx0) * k / 3, wy1); x.moveTo(wx0, wy0 + (wy1 - wy0) * k / 3); x.lineTo(wx1, wy0 + (wy1 - wy0) * k / 3); } x.stroke();
      // 燈光
      const fl = 1 + Math.sin(t * 7) * 0.05 + Math.sin(t * 12.3) * 0.04; glow(x, lx, ly, 150 * fl, '255,186,100', 0.48); glow(x, lx, ly, 40 * fl, '255,220,150', 0.65);
      // 線裝書：攤開的兩頁有弧度（外緣翹、往中縫凹下去），中縫有影；底下看得到書頁的厚度與藍色的書衣；書底在案上投影
      const cx = S / 2 + 18, cy = S - IN - 22, W = 148, D = 30, rot = -0.04;
      x.save(); x.translate(cx, cy); x.rotate(rot);
      x.fillStyle = 'rgba(60,40,20,.28)'; x.beginPath(); x.ellipse(2, D / 2 + 4, W / 2 + 4, 6, 0, 0, 7); x.fill();
      const page = (d) => { const o = d * W / 2; const P = new Path2D(); P.moveTo(0, -D / 2 + 5); P.quadraticCurveTo(o * 0.45, -D / 2 - 6, o, -D / 2 + 1); P.lineTo(o + d * 2, D / 2 - 3); P.quadraticCurveTo(o * 0.5, D / 2 - 6, 0, D / 2); P.closePath(); return P; };
      for (const d of [-1, 1]) {   // 書衣與書頁的厚度
        x.fillStyle = '#2f4a6a'; x.save(); x.translate(d * 1.5, 5); x.fill(page(d)); x.restore();
        for (let k = 3; k >= 1; k--) { x.fillStyle = k % 2 ? '#e2d6bc' : '#efe6d0'; x.save(); x.translate(0, k * 1.2); x.fill(page(d)); x.restore(); }
        const pg = x.createLinearGradient(0, 0, d * W / 2, 0); pg.addColorStop(0, '#d8ccb0'); pg.addColorStop(0.18, '#f3ead6'); pg.addColorStop(1, '#f7f0df'); x.fillStyle = pg; x.fill(page(d));
        // 朱絲欄與小字：順著頁面的弧度
        x.save(); x.clip(page(d));
        for (let k = 1; k <= 6; k++) { const u = k / 7, px = d * W / 2 * u, sag = -D / 2 + 5 + (Math.sin(u * Math.PI * 0.5) * -7 + u * 4); x.strokeStyle = 'rgba(180,57,42,.28)'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(px, sag + 2); x.lineTo(px + d * 1.2, D / 2 - 4); x.stroke();
          if (k < 6) { const qx = d * W / 2 * (u + 0.5 / 7); x.fillStyle = 'rgba(40,34,28,.45)'; for (let j2 = 0; j2 < 4; j2++) x.fillRect(qx - 1.1, sag + 5 + j2 * 4.6, 2.2, 2.4); } }
        x.restore();
      }
      const gut = x.createLinearGradient(-10, 0, 10, 0); gut.addColorStop(0, 'rgba(90,70,40,0)'); gut.addColorStop(0.5, 'rgba(90,70,40,.35)'); gut.addColorStop(1, 'rgba(90,70,40,0)'); x.fillStyle = gut; x.fillRect(-10, -D / 2, 20, D);
      x.restore();
    });
    const { rad: yan, rest } = split(g, 0, 0, 0.36, 1);
    litInk(x, yan, seed, lx, ly, 150, '#86401c', '#52301c', '255,184,104');
    litInk(x, rest, seed + 'r', lx, ly, 190, '#4a2a1a', '#2e2219', '255,180,100', 0.55);
    x.fillStyle = '#5a3e2b'; x.beginPath(); x.moveTo(lx - 11, ly + 8); x.quadraticCurveTo(lx, ly + 17, lx + 11, ly + 8); x.closePath(); x.fill(); x.fillStyle = '#7a5638'; x.beginPath(); x.ellipse(lx, ly + 8, 11, 3, 0, 0, 7); x.fill();
    flame(x, lx + 3, ly + 7, 8, 20 + Math.sin(t * 9) * 1.8, Math.sin(t * 4) * 1.4, 1);
  };
  // 丹成：丹裡那一點是一粒煉成的丹——朱紅、圓潤、有光，照得四周的筆畫泛紅
  ART.PILL = (x, g, t, seed) => {
    const r = rngOf('丹' + seed), b = g.bb, { rad: dot, rest } = split(g, 0.3, 0.05, 0.75, 0.45);
    let px = 0, py = 0, n = 0; { const a = dot.getContext('2d').getImageData(0, 0, S, S).data; for (let i = 0; i < S * S; i++) if (a[i * 4 + 3] > 100) { px += i % S; py += (i / S) | 0; n++; } } px /= n || 1; py /= n || 1;
    const pulse = 1 + Math.sin(t * 2.2) * 0.06;
    field(x, () => { glow(x, px, py, 110 * pulse, '235,90,50', 0.3);
      x.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a0 = t * 0.8 + i * 2.1, rr = 30 + i * 9; x.strokeStyle = `rgba(200,80,50,${0.22 - i * 0.05})`; x.lineWidth = 1.6; x.beginPath(); x.ellipse(px, py, rr, rr * 0.42, -0.3, a0, a0 + 2.2); x.stroke(); }
      for (let i = 0; i < 10; i++) { const a = r() * 7 + t * 0.6, d = 26 + r() * 40; x.fillStyle = `rgba(255,210,140,${0.5 + 0.4 * Math.sin(t * 3 + i)})`; x.fillRect(px + Math.cos(a) * d, py + Math.sin(a) * d * 0.6, 1.6, 1.6); } });
    litInk(x, rest, seed, px, py, 130, '#6e2418', '#3e1f18', '255,120,80', 0.7);
    const R = Math.sqrt(n / Math.PI) * 1.12 * pulse;
    glow(x, px, py, R * 2.6, '255,90,50', 0.55);
    const pg = x.createRadialGradient(px - R * 0.35, py - R * 0.4, R * 0.1, px, py, R); pg.addColorStop(0, '#ffb08a'); pg.addColorStop(0.35, '#e0442a'); pg.addColorStop(1, '#8e1c12');
    x.fillStyle = pg; x.beginPath(); x.arc(px, py, R, 0, 7); x.fill(); x.fillStyle = 'rgba(255,245,230,.85)'; x.beginPath(); x.ellipse(px - R * 0.38, py - R * 0.42, R * 0.22, R * 0.14, -0.6, 0, 7); x.fill();
  };

  // ── 第三批：渡海 ──
  const woodTex = (m, b, seed, c0, c1, dark = '110,66,30', lite = '230,190,130') => {   // 木紋：一條條起伏的紋、一兩個樹結
    const r = rngOf('木' + seed), c = mk(), wx = c.getContext('2d'), gg = wx.createLinearGradient(0, b.y0, 0, b.y1); gg.addColorStop(0, c0); gg.addColorStop(1, c1); wx.fillStyle = gg; wx.fillRect(0, 0, S, S);
    for (let i = 0; i < 70; i++) { const y0 = b.y0 - 10 + i * (b.h + 20) / 70, amp = 2 + r() * 3, ph = r() * 6; wx.strokeStyle = r() < 0.5 ? `rgba(${dark},${0.18 + r() * 0.25})` : `rgba(${lite},${0.1 + r() * 0.16})`; wx.lineWidth = 0.8 + r() * 1.3; wx.beginPath(); for (let xx = b.x0 - 10; xx <= b.x1 + 10; xx += 4) { const yy = y0 + Math.sin(xx * 0.035 + ph) * amp; xx === b.x0 - 10 ? wx.moveTo(xx, yy) : wx.lineTo(xx, yy); } wx.stroke(); }
    wx.globalCompositeOperation = 'destination-in'; wx.drawImage(m, 0, 0); return c;
  };
  const bevel = (x, m, lite, dark, d = 1.5) => { const a = mk(); a.getContext('2d').drawImage(m, d, d); x.drawImage(fillMask(minus(m, a), lite), 0, 0); const z = mk(); z.getContext('2d').drawImage(m, -d, -d); x.drawImage(fillMask(minus(m, z), dark), 0, 0); };
  const bold = (m, R) => { const c = mk(), cx = c.getContext('2d'); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; for (const k of [0.5, 1]) cx.drawImage(m, Math.cos(a) * R * k, Math.sin(a) * R * k); } cx.drawImage(m, 0, 0); return c; };   // 字加粗：往四周描一圈
  const shift = (m, dx, dy) => { const c = mk(); c.getContext('2d').drawImage(m, dx, dy); return c; };
  const rows = (m, y0, y1) => { const c = mk(), cx = c.getContext('2d'); cx.drawImage(m, 0, 0); cx.globalCompositeOperation = 'destination-in'; cx.fillRect(0, y0, S, y1 - y0); return c; };
  // 刳木為舟：舟本來就是一條船——整個字是刳成的木船，揚著一面朱紅的帆（同起始頁標誌浪裡那一葉孤帆），帆鼓著風，船尾拖一道白浪
  ART.SHIP = (x, g, t, seed) => {
    const r = rngOf('舟' + seed), b = g.bb, bob = Math.sin(t * 1.6) * 1.4, sway = Math.sin(t * 1.6 + 0.6) * 0.03;
    // 風：幾道淡淡的弧線從左吹來
    field(x, () => { x.lineCap = 'round'; [[40, 0.28], [62, 0.18], [190, 0.2], [212, 0.14]].forEach(([yy, a], i) => { const o = ((t * 30 + i * 40) % 60) - 30; x.strokeStyle = `rgba(90,110,130,${a})`; x.lineWidth = 1.6; x.beginPath(); x.moveTo(IN + 6 + o, yy); x.bezierCurveTo(70 + o, yy - 8, 120 + o, yy + 6, 150 + o, yy - 2); x.stroke(); }); });
    // 帆：桅從舟頂那一點往上立，帆在右上鼓起來
    const mx = b.x0 + b.w * 0.52, my = b.y0 + 10 + bob, top = IN + 6, Hs = my - top;   // 桅從舟頂立起，帆往右鼓
    x.save(); x.translate(mx, my); x.rotate(sway);
    x.strokeStyle = '#5a3e2b'; x.lineWidth = 3.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 6); x.lineTo(0, -Hs); x.stroke();
    x.lineWidth = 2.4; x.beginPath(); x.moveTo(-4, -Hs + 6); x.lineTo(70, -Hs + 14); x.stroke();   // 帆桁
    const fl = Math.sin(t * 3) * 3, sail = new Path2D(); sail.moveTo(3, -Hs + 8); sail.lineTo(68, -Hs + 15); sail.quadraticCurveTo(84 + fl, -Hs * 0.5, 64 + fl * 0.6, -6); sail.lineTo(3, -4); sail.quadraticCurveTo(16 + fl * 0.4, -Hs * 0.5, 3, -Hs + 8); sail.closePath();
    x.save(); x.shadowColor = 'rgba(80,20,10,.35)'; x.shadowBlur = 4; x.shadowOffsetY = 2; const sg = x.createLinearGradient(0, 0, 66, 0); sg.addColorStop(0, '#8e2a1c'); sg.addColorStop(0.5, '#c0392b'); sg.addColorStop(1, '#a8301f'); x.fillStyle = sg; x.fill(sail); x.restore();
    x.save(); x.clip(sail); x.strokeStyle = 'rgba(60,15,8,.4)'; x.lineWidth = 1.2; for (let k = 1; k < 6; k++) { const yy = -Hs + 8 + k * (Hs - 12) / 6; x.beginPath(); x.moveTo(2, yy); x.quadraticCurveTo(44 + fl, yy + 4, 90, yy + 2); x.stroke(); } x.restore();
    x.restore();
    // 船：木
    const hull = shift(g.c, 0, bob), hb = { x0: b.x0, x1: b.x1, y0: b.y0 + bob, y1: b.y1 + bob, w: b.w, h: b.h };
    x.save(); x.shadowColor = 'rgba(50,30,15,.4)'; x.shadowBlur = 3; x.shadowOffsetY = 2; x.drawImage(woodTex(hull, hb, seed, '#9a6436', '#6a3f20'), 0, 0); x.restore();
    bevel(x, hull, 'rgba(255,226,180,.55)', 'rgba(60,34,14,.5)');
    // 船尾的白浪：幾道往後拖的白線
    x.lineCap = 'round'; for (let k = 0; k < 4; k++) { const e = ((t * 0.7 + k / 4) % 1), yy = hb.y1 + 2 + k * 2; x.strokeStyle = `rgba(110,150,170,${0.5 * (1 - e)})`; x.lineWidth = 1.4; x.beginPath(); x.moveTo(hb.x0 + 10 - e * 30, yy + e * 3); x.quadraticCurveTo(S / 2, yy + 4, hb.x1 - 6 + e * 10, yy); x.stroke(); }
  };
  // 乘桴：海上一片竹筏——整個字是竹子紮的（青黃竹色、竹節、細紋、麻繩），遠處海天線上一座島，兩隻海鷗
  ART.ISLE = (x, g, t, seed) => {
    const r = rngOf('桴' + seed), b = g.bb, hy = IN + 64, bob = Math.sin(t * 1.3) * 1.6;
    field(x, () => {
      const sky = x.createLinearGradient(0, IN, 0, hy); sky.addColorStop(0, 'rgba(160,190,205,.25)'); sky.addColorStop(1, 'rgba(240,226,190,.35)'); x.fillStyle = sky; x.fillRect(0, 0, S, hy);
      const sea = x.createLinearGradient(0, hy, 0, S); sea.addColorStop(0, '#7fa3ac'); sea.addColorStop(0.3, '#4f7f8e'); sea.addColorStop(1, '#2c5666'); x.fillStyle = sea; x.fillRect(0, hy, S, S);
      x.fillStyle = 'rgba(80,100,95,.55)'; x.beginPath(); x.moveTo(S - IN - 80, hy); x.quadraticCurveTo(S - IN - 62, hy - 14, S - IN - 50, hy - 20); x.quadraticCurveTo(S - IN - 40, hy - 12, S - IN - 30, hy - 9); x.quadraticCurveTo(S - IN - 20, hy - 4, S - IN - 10, hy); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(60,80,70,.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(S - IN - 48, hy - 19); x.lineTo(S - IN - 48, hy - 27); x.stroke(); x.fillStyle = 'rgba(60,90,60,.6)'; x.beginPath(); x.ellipse(S - IN - 48, hy - 28, 4, 2, 0, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 1.2; for (let i = 0; i < 22; i++) { const wy = hy + 6 + r() * (S - hy - 10), wx = r() * S, w = 10 + r() * 26 * (wy - hy) / 100, o = Math.sin(t * 1.2 + i) * 3; x.beginPath(); x.moveTo(wx + o, wy); x.quadraticCurveTo(wx + w / 2 + o, wy - 3, wx + w + o, wy); x.stroke(); }
      x.strokeStyle = 'rgba(60,60,60,.55)'; x.lineWidth = 1.2; [[IN + 30, IN + 22, 6], [IN + 46, IN + 30, 4.5]].forEach(([gx, gy2, w], i) => { const f = Math.sin(t * 4 + i) * 1.5; x.beginPath(); x.moveTo(gx - w, gy2 - f); x.quadraticCurveTo(gx - w / 2, gy2 - 3, gx, gy2); x.quadraticCurveTo(gx + w / 2, gy2 - 3, gx + w, gy2 - f); x.stroke(); });
    });
    const raft = shift(g.c, 0, bob), rb = { x0: b.x0, x1: b.x1, y0: b.y0 + bob, y1: b.y1 + bob, w: b.w, h: b.h };
    const bam = mk(), bx = bam.getContext('2d'), bg = bx.createLinearGradient(rb.x0, 0, rb.x1, 0); bg.addColorStop(0, '#b7a456'); bg.addColorStop(0.5, '#cdb86a'); bg.addColorStop(1, '#a8944a'); bx.fillStyle = bg; bx.fillRect(0, 0, S, S);
    for (let i = 0; i < 120; i++) { const px = rb.x0 + r() * rb.w, py = rb.y0 + r() * rb.h; bx.strokeStyle = `rgba(${r() < 0.5 ? '120,100,40' : '240,230,170'},${0.15 + r() * 0.2})`; bx.lineWidth = 0.7; bx.beginPath(); bx.moveTo(px, py); bx.lineTo(px, py + 8 + r() * 10); bx.stroke(); }
    for (let k = 0; k < 7; k++) { const ny = rb.y0 + rb.h * (k + 0.5) / 7 + (r() - 0.5) * 6; bx.fillStyle = 'rgba(110,90,30,.55)'; bx.fillRect(rb.x0, ny, rb.w, 2.2); bx.fillStyle = 'rgba(250,240,190,.45)'; bx.fillRect(rb.x0, ny + 2.2, rb.w, 1.2); }
    bx.globalCompositeOperation = 'destination-in'; bx.drawImage(raft, 0, 0);
    x.save(); x.shadowColor = 'rgba(30,50,60,.45)'; x.shadowBlur = 3; x.shadowOffsetY = 2; x.drawImage(bam, 0, 0); x.restore();
    bevel(x, raft, 'rgba(255,250,210,.5)', 'rgba(80,64,20,.45)', 1.2);
    { const inner = mk(), ix = inner.getContext('2d'); ix.drawImage(raft, 0, 0); ix.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ix.drawImage(raft, Math.cos(a) * 1.4, Math.sin(a) * 1.4); } x.drawImage(fillMask(minus(raft, inner), 'rgba(70,56,18,.75)'), 0, 0); }
    const fy = rb.y1 - 6; x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(rb.x0 - 6, fy + 4); x.quadraticCurveTo(S / 2, fy + 9, rb.x1 + 6, fy + 4); x.stroke();
  };
  // 山海衣：整個字是一件繡袍——深藍的緞，袍腳是海水江崖（立水斜紋、平水浪、海上的山），上頭金線祥雲，滾一道金邊
  ART.TOTEM = (x, g0, t, seed) => {
    const r = rngOf('衣' + seed), M = bold(g0.c, 5.5), g = { ...g0, c: M }, b = { x0: g0.bb.x0 - 5, y0: g0.bb.y0 - 5, x1: g0.bb.x1 + 5, y1: g0.bb.y1 + 5, w: g0.bb.w + 10, h: g0.bb.h + 10 }, c = mk(), cx = c.getContext('2d');
    cx.fillStyle = '#1f2c58'; cx.fillRect(0, 0, S, S);
    const lw = b.y0 + b.h * 0.74, pw = b.y0 + b.h * 0.6;   // 立水、平水的界
    const cols = ['#2f6db0', '#efe7d2', '#3a9a8a', '#d6a640', '#b8423a', '#efe7d2'];
    cx.save(); cx.beginPath(); cx.rect(0, lw, S, S); cx.clip(); for (let i = -40; i < 60; i++) { cx.strokeStyle = cols[((i % 6) + 6) % 6]; cx.lineWidth = 5.2; cx.beginPath(); cx.moveTo(b.x0 + i * 6, S); cx.lineTo(b.x0 + i * 6 + 60, lw - 4); cx.stroke(); } cx.restore();
    cx.save(); cx.beginPath(); cx.rect(0, pw, S, lw - pw); cx.clip(); cx.fillStyle = '#25407a'; cx.fillRect(0, pw, S, lw - pw);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 20; i++) { const wx = b.x0 - 10 + i * 12 + (row % 2) * 6, wy = pw + 6 + row * 8; cx.strokeStyle = row % 2 ? 'rgba(239,231,210,.9)' : 'rgba(120,180,220,.9)'; cx.lineWidth = 1.4; cx.beginPath(); cx.arc(wx, wy, 6, Math.PI, Math.PI * 2); cx.stroke(); } cx.restore();
    [[0.5, 0.36, 22], [0.32, 0.46, 13], [0.7, 0.46, 14]].forEach(([fx, fy, w]) => { const px = b.x0 + b.w * fx, py = b.y0 + b.h * fy; cx.fillStyle = '#d6a640'; cx.beginPath(); cx.moveTo(px - w, pw + 4); cx.lineTo(px - w * 0.3, py + 6); cx.lineTo(px, py); cx.lineTo(px + w * 0.35, py + 8); cx.lineTo(px + w, pw + 4); cx.closePath(); cx.fill(); cx.strokeStyle = 'rgba(120,80,20,.7)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(px, py + 2); cx.lineTo(px - w * 0.2, pw + 2); cx.moveTo(px + w * 0.2, py + 10); cx.lineTo(px + w * 0.45, pw + 2); cx.stroke(); });
    for (let i = 0; i < 9; i++) { const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h * 0.42, s2 = 3 + r() * 3; cx.strokeStyle = 'rgba(214,166,64,.85)'; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(px, py, s2, 0.3, Math.PI * 1.7); cx.stroke(); cx.beginPath(); cx.arc(px + s2 * 1.6, py + 1, s2 * 0.7, Math.PI * 1.2, Math.PI * 2.6); cx.stroke(); }
    const sheen = cx.createLinearGradient(b.x0, b.y0, b.x1, b.y1); sheen.addColorStop(0, 'rgba(255,255,255,.14)'); sheen.addColorStop(0.4, 'rgba(255,255,255,0)'); sheen.addColorStop(0.75, 'rgba(255,255,255,.08)'); sheen.addColorStop(1, 'rgba(0,0,0,.1)'); cx.fillStyle = sheen; cx.fillRect(0, 0, S, S);
    cx.globalCompositeOperation = 'destination-in'; cx.drawImage(g.c, 0, 0);
    x.save(); x.shadowColor = 'rgba(20,20,40,.45)'; x.shadowBlur = 3; x.shadowOffsetY = 1.5; x.drawImage(c, 0, 0); x.restore();
    const inner = mk(), ix = inner.getContext('2d'); ix.drawImage(g.c, 0, 0); ix.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ix.drawImage(g.c, Math.cos(a) * 2, Math.sin(a) * 2); }
    const gold = x.createLinearGradient(b.x0, b.y0, b.x1, b.y1); gold.addColorStop(0, '#f2d27a'); gold.addColorStop(0.5, '#c8962e'); gold.addColorStop(1, '#e8c060'); x.drawImage(fillMask(minus(g.c, inner), gold), 0, 0);
  };
  // 神兵：整個字是剛出爐、還燒得通紅的鍛件——上頭暗紅、越往下越亮越燙（底下兩點近白熱），錘痕一點點、表皮剝落的鐵鱗；砧上濺起火星，右上一點神光
  ART.GOD = (x, g, t, seed) => {
    const r = rngOf('兵' + seed), b = g.bb, pulse = 1 + Math.sin(t * 2.4) * 0.04;
    field(x, () => { glow(x, S / 2, b.y1 - b.h * 0.2, 130 * pulse, '255,110,40', 0.32); glow(x, S / 2, b.y1 + 4, 70, '255,170,70', 0.35);
      for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.4, life = (r() + t * 0.8) % 1, d = 10 + life * (50 + r() * 60), px = S / 2 + (r() - 0.5) * 30 + Math.cos(a) * d, py = b.y1 + 4 + Math.sin(a) * d + life * life * 30; if (py < IN + 2 || py > S - IN) continue; const a2 = 1 - life; x.strokeStyle = `rgba(255,${170 + r() * 60},80,${0.95 * a2})`; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(px - Math.cos(a) * 8, py - Math.sin(a) * 8); x.stroke(); glow(x, px, py, 4, '255,200,100', 0.6 * a2); } });
    halo(x, g.c, `rgba(255,90,30,${0.75 * pulse})`, 14, 2);
    const hot = mk(), hx = hot.getContext('2d'), hg = hx.createLinearGradient(0, b.y0, 0, b.y1); hg.addColorStop(0, '#7a1e12'); hg.addColorStop(0.35, '#b8301a'); hg.addColorStop(0.7, '#ef6a22'); hg.addColorStop(0.9, '#ffb446'); hg.addColorStop(1, '#fff0b8'); hx.fillStyle = hg; hx.fillRect(0, 0, S, S);
    for (let i = 0; i < 70; i++) { const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h, rr = 2 + r() * 4, up = 1 - (py - b.y0) / b.h; hx.fillStyle = `rgba(50,10,5,${(0.12 + r() * 0.2) * (0.4 + up)})`; hx.beginPath(); hx.ellipse(px, py, rr, rr * 0.6, r() * 3, 0, 7); hx.fill(); }   // 錘痕與鐵鱗：上頭冷一點，看得多
    for (let i = 0; i < 40; i++) { const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h; hx.fillStyle = `rgba(255,220,140,${0.15 + r() * 0.2})`; hx.fillRect(px, py, 1.5, 1.5); }
    hx.globalCompositeOperation = 'destination-in'; hx.drawImage(g.c, 0, 0);
    x.drawImage(hot, 0, 0);
    bevel(x, g.c, 'rgba(255,230,160,.65)', 'rgba(60,10,5,.45)', 1.3);
    const tw = 0.6 + 0.4 * Math.sin(t * 3), gx = b.x1 - b.w * 0.12, gy2 = b.y0 + b.h * 0.12; x.save(); x.translate(gx, gy2); x.fillStyle = `rgba(255,236,170,${0.9 * tw})`; x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? 2 : 9 * tw; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); x.restore();
  };
  // 通衢：十處傳送點在紙上連成一張網，一處一處亮起；字是其中最亮的一處——氵是水邊的津渡，聿透金光
  ART.GATES = (x, g, t, seed) => {
    const r = rngOf('津' + seed), b = g.bb, { rad: shui, rest } = split(g, 0, 0, 0.3, 1);
    const nodes = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2 + (r() - 0.5) * 0.3, d = 96 + r() * 12; nodes.push([S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d * 0.96]); }
    field(x, () => {
      glow(x, S / 2, S / 2, 120, '240,190,90', 0.25);
      x.setLineDash([3, 4]); x.lineWidth = 1.1; for (let i = 0; i < 10; i++) { const [ax, ay] = nodes[i], [bx2, by2] = nodes[(i + 1) % 10]; x.strokeStyle = 'rgba(150,110,40,.45)'; x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo((ax + bx2) / 2 + (S / 2 - (ax + bx2) / 2) * 0.12, (ay + by2) / 2 + (S / 2 - (ay + by2) / 2) * 0.12, bx2, by2); x.stroke(); }
      for (let i = 0; i < 10; i += 3) { const [ax, ay] = nodes[i]; x.strokeStyle = 'rgba(150,110,40,.25)'; x.beginPath(); x.moveTo(ax, ay); x.lineTo(S / 2 + (ax - S / 2) * 0.55, S / 2 + (ay - S / 2) * 0.55); x.stroke(); } x.setLineDash([]);
      nodes.forEach(([nx, ny], i) => { const lit = 0.55 + 0.45 * clamp(Math.sin(t * 1.4 - i * 0.6), 0, 1); glow(x, nx, ny, 10, '255,200,90', 0.8 * lit); x.fillStyle = `rgba(255,230,150,${lit})`; x.beginPath(); x.arc(nx, ny, 2.6, 0, 7); x.fill(); x.strokeStyle = 'rgba(150,100,30,.7)'; x.lineWidth = 0.8; x.stroke(); });
    });
    halo(x, rest, 'rgba(240,180,70,.8)', 12, 2);
    const blue = x.createLinearGradient(0, b.y0, 0, b.y1); blue.addColorStop(0, '#3f7fa8'); blue.addColorStop(1, '#2a5a7e'); ink(x, shui, seed + '水', blue, 0.3, 0.4);
    let k = 0; g.cs && g.cs.forEach((o) => { if (o.parent !== undefined || o.cx > b.x0 + b.w * 0.3) return; const e = ((t * 0.7 + k * 0.33) % 1); x.strokeStyle = `rgba(63,127,168,${0.6 * (1 - e)})`; x.lineWidth = 1; x.beginPath(); x.ellipse(o.cx, o.cy + 6, 6 + e * 10, 2 + e * 3, 0, 0, 7); x.stroke(); k++; });
    const gold = x.createLinearGradient(b.x0, b.y0, b.x1, b.y1); gold.addColorStop(0, '#6b4a12'); gold.addColorStop(0.5, '#3a2a10'); gold.addColorStop(1, '#22180c'); ink(x, rest, seed, gold, 0.3, 0.5);
    bevel(x, rest, 'rgba(255,214,120,.8)', 'rgba(0,0,0,0)', 1.3);
  };
  // 八荒：一面八方的羅盤淡淡鋪在底下；荒字頭上的艸長出草，底下的川流著水
  ART.ZONES = (x, g, t, seed) => {
    const r = rngOf('荒' + seed), b = g.bb, { rad: cao } = split(g, 0, 0, 1, 0.28), { rad: chuan } = split(g, 0, 0.62, 1, 1), { rad: wang } = split(g, 0, 0.28, 1, 0.62);
    field(x, () => {
      x.save(); x.translate(S / 2, S / 2);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, L = i % 2 ? 98 : 112; x.strokeStyle = `rgba(90,70,45,${i % 2 ? 0.16 : 0.24})`; x.lineWidth = i % 2 ? 1 : 1.5; x.beginPath(); x.moveTo(Math.cos(a) * 22, Math.sin(a) * 22); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.stroke();
        x.fillStyle = `rgba(150,90,40,${i % 2 ? 0.3 : 0.45})`; x.save(); x.translate(Math.cos(a) * L, Math.sin(a) * L); x.rotate(a + Math.PI / 2); x.beginPath(); x.moveTo(0, -5); x.lineTo(3, 0); x.lineTo(0, 5); x.lineTo(-3, 0); x.closePath(); x.fill(); x.restore(); }
      x.strokeStyle = 'rgba(90,70,45,.18)'; x.lineWidth = 1; x.beginPath(); x.arc(0, 0, 104, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 70, 0, 7); x.stroke();
      x.restore();
    });
    ink(x, wang, seed);
    // 草：從艸的上緣冒出細葉
    const grass = x.createLinearGradient(0, b.y0 - 10, 0, b.y0 + b.h * 0.3); grass.addColorStop(0, '#5f8a34'); grass.addColorStop(1, '#3f5e26');
    const cg = { ...g, c: cao, alpha: (() => { const a = cao.getContext('2d').getImageData(0, 0, S, S).data, o = new Uint8Array(S * S); for (let i = 0; i < S * S; i++) o[i] = a[i * 4 + 3]; return o; })() };
    tops(cg, 5).slice(0, 16).forEach(([fx, fy], i) => { const sw = Math.sin(t * 2 + i) * 2, h = 8 + r() * 10, d = (r() - 0.5) * 8; x.strokeStyle = 'rgba(80,120,50,.85)'; x.lineWidth = 1.3; x.lineCap = 'round'; x.beginPath(); x.moveTo(fx, fy + 2); x.quadraticCurveTo(fx + d * 0.3, fy - h * 0.6, fx + d + sw, fy - h); x.stroke(); });
    ink(x, cao, seed + '艸', grass, 0.3, 0.4);
    // 川：水色，裡頭一道道往下流的亮紋
    const wv = mk(), wx2 = wv.getContext('2d'), wg = wx2.createLinearGradient(0, b.y0 + b.h * 0.6, 0, b.y1); wg.addColorStop(0, '#3a78a0'); wg.addColorStop(1, '#25557a'); wx2.fillStyle = wg; wx2.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) { const px = b.x0 + r() * b.w, py = b.y0 + b.h * 0.6 + ((r() * 60 + t * 22) % 64); wx2.strokeStyle = 'rgba(220,240,255,.7)'; wx2.lineWidth = 1.2; wx2.beginPath(); wx2.moveTo(px, py); wx2.lineTo(px + 1, py + 5); wx2.stroke(); }
    wx2.globalCompositeOperation = 'destination-in'; wx2.drawImage(chuan, 0, 0); x.save(); x.shadowColor = 'rgba(20,40,60,.45)'; x.shadowBlur = 2.4; x.drawImage(wv, 0, 0); x.restore();
  };
  // 五方：五色土的格局，四邊各是一幅從中間往外看出去的風景——北是雪山（夜、飄雪）、南是火山（熔岩、往上飄的火星）、東是青山（綠野、樹、草）、西是沙丘（大漠、日頭），中黃是川原、一道河流過；方字立在正中
  ART.REGIONS = (x, g, t, seed) => {
    const r = rngOf('方' + seed), H = S / 2, Ci = 58, Co = H - IN;   // 中格半寬、外框半寬
    const band = (rot, paint) => { x.save(); x.translate(H, H); x.rotate(rot); const P = new Path2D(); P.moveTo(-Co, -Co); P.lineTo(Co, -Co); P.lineTo(Ci, -Ci); P.lineTo(-Ci, -Ci); P.closePath(); x.save(); x.clip(P); paint(); x.restore(); x.strokeStyle = 'rgba(40,30,20,.35)'; x.lineWidth = 1; x.stroke(P); x.restore(); };
    const sky = (c0, c1) => { const gr = x.createLinearGradient(0, -Ci, 0, -Co); gr.addColorStop(0, c0); gr.addColorStop(1, c1); x.fillStyle = gr; x.fillRect(-Co, -Co, Co * 2, Co - Ci); };
    const ridge = (base, peaks, fill) => { x.fillStyle = fill; x.beginPath(); x.moveTo(-Co, -Ci + 1); peaks.forEach(([px, py]) => x.lineTo(px, py)); x.lineTo(Co, -Ci + 1); x.closePath(); x.fill(); };
    // 北：雪山
    band(0, () => { sky('#4a5170', '#1f2436'); ridge(0, [[-90, -70], [-62, -96], [-40, -74], [-12, -104], [16, -78], [44, -100], [70, -72], [96, -88]], '#5b6480');
      x.fillStyle = '#eef2f8'; [[-62, -96], [-12, -104], [44, -100]].forEach(([px, py]) => { x.beginPath(); x.moveTo(px - 10, py + 12); x.lineTo(px, py); x.lineTo(px + 10, py + 12); x.lineTo(px + 4, py + 9); x.lineTo(px, py + 13); x.lineTo(px - 5, py + 9); x.closePath(); x.fill(); });
      for (let i = 0; i < 24; i++) { const px = -Co + r() * Co * 2, py = -Co + ((r() * 60 + t * 12) % (Co - Ci)); x.fillStyle = `rgba(250,252,255,${0.6 + r() * 0.4})`; x.beginPath(); x.arc(px, py, 0.8 + r() * 1.1, 0, 7); x.fill(); } });
    // 南：火山
    band(Math.PI, () => { sky('#b8462a', '#4a1a12'); x.fillStyle = '#2e1c18'; x.beginPath(); x.moveTo(-60, -Ci + 1); x.lineTo(-14, -98); x.lineTo(14, -98); x.lineTo(60, -Ci + 1); x.closePath(); x.fill();
      glow(x, 0, -99, 22, '255,150,60', 0.8); x.strokeStyle = '#ff8a2a'; x.lineWidth = 2.4; x.lineCap = 'round'; [[-6, -96, -26, -70], [5, -96, 22, -72]].forEach(([a0, b0, a1, b1]) => { x.beginPath(); x.moveTo(a0, b0); x.quadraticCurveTo((a0 + a1) / 2 + 4, (b0 + b1) / 2, a1, b1); x.stroke(); });
      for (let i = 0; i < 18; i++) { const life = (r() + t * 0.5) % 1, px = (r() - 0.5) * 30 + Math.sin(t + i) * 4, py = -100 - life * 14; x.fillStyle = `rgba(255,${180 + r() * 50},90,${1 - life})`; x.fillRect(px, py, 1.6, 1.6); } });
    // 東：青山
    band(Math.PI / 2, () => { sky('#d4e8c8', '#a9cbe0'); ridge(0, [[-95, -80], [-55, -92], [-15, -78], [25, -94], [65, -80], [100, -88]], '#6f9c5a'); ridge(0, [[-100, -70], [-40, -76], [10, -66], [60, -74], [100, -68]], '#4f8040');
      [[-30, -66], [34, -64], [-70, -64]].forEach(([px, py], i) => { x.fillStyle = '#5a3e2b'; x.fillRect(px - 1, py, 2, 6); x.fillStyle = i % 2 ? '#3d6e32' : '#477a38'; x.beginPath(); x.arc(px, py - 2, 5 + Math.sin(t * 1.5 + i) * 0.3, 0, 7); x.fill(); });
      x.strokeStyle = 'rgba(200,240,170,.7)'; x.lineWidth = 0.9; for (let i = 0; i < 14; i++) { const px = -Ci + r() * Ci * 2, py = -Ci - 2 - r() * 4, sw = Math.sin(t * 2 + i) * 1.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + sw, py - 4); x.stroke(); } });
    // 西：沙丘
    band(-Math.PI / 2, () => { sky('#f4e3bc', '#ead2a0'); glow(x, 46, -96, 16, '255,220,140', 0.9); x.fillStyle = '#fff2c8'; x.beginPath(); x.arc(46, -96, 7, 0, 7); x.fill();
      [['#e2b86a', -82, 0.0], ['#d3a356', -72, 1.4], ['#c08e44', -64, 2.6]].forEach(([c, y0, ph]) => { x.fillStyle = c; x.beginPath(); x.moveTo(-Co, -Ci + 1); for (let xx = -Co; xx <= Co; xx += 6) x.lineTo(xx, y0 + Math.sin(xx * 0.05 + ph + t * 0.2) * 6); x.lineTo(Co, -Ci + 1); x.closePath(); x.fill(); });
      x.strokeStyle = 'rgba(140,100,50,.35)'; x.lineWidth = 0.8; for (let i = 0; i < 6; i++) { const yy = -64 + i * 1.2; x.beginPath(); x.moveTo(-40 + i * 8, yy); x.quadraticCurveTo(-20 + i * 8, yy - 3, i * 8, yy); x.stroke(); } });
    // 中：川原
    x.save(); x.beginPath(); x.rect(H - Ci, H - Ci, Ci * 2, Ci * 2); x.clip(); x.fillStyle = '#dcbc62'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(150,170,70,${0.2 + r() * 0.2})`; x.fillRect(H - Ci + r() * Ci * 2, H - Ci + r() * Ci * 2, 3, 1.4); }
    const river = new Path2D(); river.moveTo(H - Ci - 2, H - Ci + 26); river.bezierCurveTo(H - 16, H - Ci + 4, H + 4, H + Ci - 18, H + Ci + 2, H + Ci - 30);
    x.strokeStyle = '#4f8db0'; x.lineWidth = 8; x.lineCap = 'round'; x.stroke(river); x.strokeStyle = 'rgba(220,240,255,.7)'; x.lineWidth = 1.2; x.setLineDash([4, 6]); x.lineDashOffset = -t * 12; x.stroke(river); x.setLineDash([]); x.restore();
    x.strokeStyle = 'rgba(40,30,20,.4)'; x.lineWidth = 1; x.strokeRect(H - Ci, H - Ci, Ci * 2, Ci * 2);
    ink(x, g.c, seed);
  };

  // ── 第四批：斬妖、四象 ──
  const edge = (x, m, color, w = 1.4) => { const inner = mk(), ix = inner.getContext('2d'); ix.drawImage(m, 0, 0); ix.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ix.drawImage(m, Math.cos(a) * w, Math.sin(a) * w); } x.drawImage(fillMask(minus(m, inner), color), 0, 0); };
  const texture = (m, paint) => { const c = mk(), cx = c.getContext('2d'); paint(cx); cx.globalCompositeOperation = 'destination-in'; cx.drawImage(m, 0, 0); return c; };
  const rotMask = (m, a, cx = S / 2, cy = S / 2) => { const c = mk(), x = c.getContext('2d'); x.translate(cx, cy); x.rotate(a); x.drawImage(m, -cx, -cy); return c; };
  // 破蜃樓：辰是一枚大蛤的殼——珍珠母的虹光；字上頭浮著一座海市蜃樓，一邊晃一邊碎成霧；腳下一層海霧
  ART.SHEN = (x, g, t, seed) => {
    const r = rngOf('蜃' + seed), b = g.bb, { rad: chong, rest: chen } = split(g, 0.2, 0.62, 0.85, 1);
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, 'rgba(150,180,200,.35)'); sk.addColorStop(0.5, 'rgba(200,215,220,.15)'); sk.addColorStop(1, 'rgba(150,180,200,.3)'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      // 蜃樓：一排樓閣的剪影，橫著一條一條晃，右半邊碎成點點霧
      const city = mk(), cc = city.getContext('2d'), hy = IN + 50; cc.fillStyle = 'rgba(110,140,170,.8)';
      const roof = (cx0, y, w) => { cc.beginPath(); cc.moveTo(cx0 - w / 2 - 6, y + 1); cc.quadraticCurveTo(cx0 - w / 2, y - 1, cx0 - w / 2 + 3, y - 5); cc.lineTo(cx0 + w / 2 - 3, y - 5); cc.quadraticCurveTo(cx0 + w / 2, y - 1, cx0 + w / 2 + 6, y + 1); cc.closePath(); cc.fill(); };
      const hall = (cx0, w, floors) => { let y = hy; cc.fillRect(cx0 - w / 2 - 2, y - 3, w + 4, 3); for (let f = 0; f < floors; f++) { const ww = w - f * 5; cc.fillRect(cx0 - ww / 2 + 2, y - 10, ww - 4, 7); roof(cx0, y - 10, ww); y -= 14; } cc.fillRect(cx0 - 0.8, y - 4, 1.6, 6); };
      [[34, 22, 1], [62, 18, 3], [96, 28, 2], [128, 14, 4], [156, 26, 2], [186, 18, 3], [212, 20, 1]].forEach(([cx0, w, f]) => hall(cx0, w, f));
      cc.fillRect(IN, hy, S - 2 * IN, 2);
      cc.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { const px = 120 + r() * 110, py = hy - 50 + r() * 54, k = (px - 120) / 110; if (r() < k) { cc.beginPath(); cc.arc(px, py, 1 + r() * 3.5, 0, 7); cc.fill(); } }
      for (let y = 0; y < hy + 4; y += 2) { const off = Math.sin(y * 0.25 + t * 2.2) * 2.4; x.globalAlpha = 0.55; x.drawImage(city, 0, y, S, 2, off, y, S, 2); } x.globalAlpha = 1;
      for (let i = 0; i < 30; i++) { const px = 150 + r() * 80 + t * 6 % 20, py = IN + 8 + r() * 44; glow(x, px, py, 3 + r() * 5, '200,215,230', 0.35); }
      for (let i = 0; i < 26; i++) { const px = r() * S + Math.sin(t * 0.5 + i) * 6, py = b.y1 - 8 + r() * 30; glow(x, px, py, 14 + r() * 14, '240,244,248', 0.35); }
    });
    const nacre = texture(chen, (cx) => { const gg = cx.createLinearGradient(b.x0, b.y0, b.x1, b.y1); gg.addColorStop(0, '#e8e3ea'); gg.addColorStop(0.25, '#d6c3d8'); gg.addColorStop(0.45, '#bcd8dc'); gg.addColorStop(0.65, '#e6d6c0'); gg.addColorStop(0.85, '#c8c4e0'); gg.addColorStop(1, '#dcd2d8'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S);
      for (let i = 0; i < 22; i++) { cx.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '150,130,170'},${0.25 + r() * 0.25})`; cx.lineWidth = 1 + r() * 1.5; cx.beginPath(); cx.arc(b.x0 + b.w * 0.5, b.y1 + 20, 30 + i * 7, Math.PI * 1.1, Math.PI * 1.9); cx.stroke(); } });
    x.save(); x.shadowColor = 'rgba(60,70,90,.4)'; x.shadowBlur = 3; x.drawImage(nacre, 0, 0); x.restore(); edge(x, chen, 'rgba(70,70,100,.7)', 1.3);
    const flesh = x.createLinearGradient(0, b.y0 + b.h * 0.6, 0, b.y1); flesh.addColorStop(0, '#6a3a4a'); flesh.addColorStop(1, '#3a2230'); ink(x, chong, seed, flesh, 0.35, 0.5);
  };
  // 誅鑿齒：背後一面青銅圓盾，從中裂成兩半；字是一副獸牙——骨白、牙縫、一道裂紋
  ART.TOOTH = (x, g, t, seed) => {
    const r = rngOf('齒' + seed), b = g.bb, cx0 = S / 2, cy0 = S / 2, R = 104, gap = 5 + Math.sin(t * 1.2) * 1;
    field(x, () => { [[-1, -gap], [1, gap]].forEach(([side, d]) => { x.save(); x.translate(d * 0.7, d * 0.7); x.beginPath(); x.moveTo(cx0 - R, cy0 + R); x.lineTo(cx0 + R, cy0 - R); x.lineTo(side < 0 ? cx0 - R * 2 : cx0 + R * 2, side < 0 ? cy0 - R * 2 : cy0 + R * 2); x.closePath(); x.clip();
      const bg = x.createRadialGradient(cx0 - 30, cy0 - 30, 10, cx0, cy0, R); bg.addColorStop(0, '#b08a4a'); bg.addColorStop(0.7, '#7a5a2c'); bg.addColorStop(1, '#4e3a1c'); x.fillStyle = bg; x.beginPath(); x.arc(cx0, cy0, R, 0, 7); x.fill();
      x.strokeStyle = 'rgba(40,60,50,.55)'; x.lineWidth = 3; for (const rr of [R - 6, R - 18, 40]) { x.beginPath(); x.arc(cx0, cy0, rr, 0, 7); x.stroke(); }
      x.fillStyle = 'rgba(60,90,70,.45)'; for (let i = 0; i < 40; i++) { const a = r() * 7, rr = r() * R; x.beginPath(); x.arc(cx0 + Math.cos(a) * rr, cy0 + Math.sin(a) * rr, 2 + r() * 5, 0, 7); x.fill(); }   // 銅綠
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; x.fillStyle = '#c8a058'; x.beginPath(); x.arc(cx0 + Math.cos(a) * (R - 12), cy0 + Math.sin(a) * (R - 12), 3, 0, 7); x.fill(); }
      x.restore(); });
      x.strokeStyle = 'rgba(30,20,10,.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx0 - R - 4, cy0 + R + 4); x.lineTo(cx0 + R + 4, cy0 - R - 4); x.stroke(); });
    const bone = texture(g.c, (cx) => { const gg = cx.createLinearGradient(0, b.y0, 0, b.y1); gg.addColorStop(0, '#f4ead2'); gg.addColorStop(1, '#cdb88c'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S); for (let i = 0; i < 300; i++) { cx.fillStyle = `rgba(140,110,60,${0.1 + r() * 0.15})`; cx.fillRect(b.x0 + r() * b.w, b.y0 + r() * b.h, 1, 2 + r() * 3); } });
    x.save(); x.shadowColor = 'rgba(20,10,0,.6)'; x.shadowBlur = 4; x.shadowOffsetY = 2; x.drawImage(bone, 0, 0); x.restore();
    edge(x, g.c, 'rgba(60,40,20,.85)', 1.6); bevel(x, g.c, 'rgba(255,255,245,.7)', 'rgba(90,70,40,.35)', 1.2);
    const crack = mk(), ck = crack.getContext('2d'); ck.strokeStyle = 'rgba(70,50,30,.8)'; ck.lineWidth = 1.2; ck.beginPath(); let px = b.x0 + b.w * 0.6, py = b.y0 + 2; ck.moveTo(px, py); for (let k = 0; k < 8; k++) { px += (r() - 0.6) * 9; py += b.h / 8; ck.lineTo(px, py); } ck.stroke(); ck.globalCompositeOperation = 'destination-in'; ck.drawImage(g.c, 0, 0); x.drawImage(crack, 0, 0);
  };
  // 落蠱雕：風暴的夜空，雲縫裡打下一道光；字是一隻被打落的鳥——深灰帶紫光的羽、整個字往下斜，身上冒出幾縷散掉的紫色蠱氣；一支矰拖著青光從左下射進字裡（同青冥落羽），絲繩泛青，中箭處一閃，羽毛炸開
  ART.HARPY = (x, g, t, seed) => {
    const r = rngOf('雕' + seed), b = g.bb, ang = 0.18 + Math.sin(t * 2) * 0.02, fall = Math.sin(t * 1.5) * 2;
    const hx = b.x0 + b.w * 0.42, hy = b.y0 + b.h * 0.5 + fall, a = -0.62, L = 92, tx = hx - Math.cos(a) * L, ty = hy - Math.sin(a) * L;
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, '#1c1830'); sk.addColorStop(0.55, '#3a2e4e'); sk.addColorStop(1, '#241e30'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 30; i++) { const cx0 = r() * S + Math.sin(t * 0.4 + i) * 6, cy0 = IN + r() * 70, rr = 14 + r() * 22; glow(x, cx0, cy0, rr, r() < 0.5 ? '90,80,120' : '50,44,70', 0.45); }   // 風暴雲
      const beam = x.createLinearGradient(S * 0.7, IN, hx, hy); beam.addColorStop(0, 'rgba(230,220,255,.4)'); beam.addColorStop(1, 'rgba(230,220,255,0)'); x.fillStyle = beam; x.beginPath(); x.moveTo(S * 0.62, IN); x.lineTo(S * 0.82, IN); x.lineTo(hx + 50, hy + 60); x.lineTo(hx - 40, hy + 40); x.closePath(); x.fill();
      x.lineCap = 'round'; for (let i = 0; i < 9; i++) { const px = b.x0 + 10 + i * (b.w - 20) / 8, len = 26 + r() * 30, y0 = IN + 4 + r() * 20; x.strokeStyle = `rgba(200,190,230,${0.18 + r() * 0.15})`; x.lineWidth = 1.4; x.beginPath(); x.moveTo(px - 6, y0); x.lineTo(px, y0 + len); x.stroke(); }
      for (let i = 0; i < 5; i++) { const u = (i / 5 + t * 0.15) % 1, px = S / 2 + Math.cos(i * 1.3) * 90, py = IN + 20 + u * 120; for (let k = 0; k < 10; k++) { const v = k / 9; glow(x, px + Math.sin(v * 5 + t + i) * 8, py - v * 30, 4 + v * 6, '170,90,200', 0.18 * (1 - v)); } }   // 蠱氣
      // 青冥：矰飛來的那一道青光、絲繩
      const tr = x.createLinearGradient(IN, S - IN, tx, ty); tr.addColorStop(0, 'rgba(120,230,240,0)'); tr.addColorStop(1, 'rgba(150,240,250,.6)'); x.strokeStyle = tr; x.lineWidth = 7; x.beginPath(); x.moveTo(IN - 10, S - IN + 30); x.lineTo(tx, ty); x.stroke();
      x.strokeStyle = 'rgba(170,240,250,.85)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(tx, ty); x.bezierCurveTo(tx - 20, ty + 30 + Math.sin(t * 2) * 4, IN + 30, S - IN - 30, IN + 2, S - IN - 4); x.stroke();
    });
    const m = shift(rotMask(g.c, ang), 4, 6 + fall);
    halo(x, m, 'rgba(170,110,220,.6)', 12, 1);
    const plume = texture(m, (cx) => { const gg = cx.createLinearGradient(b.x0, b.y0, b.x1, b.y1); gg.addColorStop(0, '#d8cce8'); gg.addColorStop(0.5, '#a090bc'); gg.addColorStop(1, '#7a6a98'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S);
      for (let i = 0; i < 500; i++) { const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h; cx.strokeStyle = `rgba(${r() < 0.5 ? '250,245,255' : '50,36,70'},${0.18 + r() * 0.25})`; cx.lineWidth = 0.7; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px + 3, py + 2); cx.stroke(); } });
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 5; x.shadowOffsetY = 3; x.drawImage(plume, 0, 0); x.restore(); bevel(x, m, 'rgba(255,250,255,.75)', 'rgba(30,20,50,.5)', 1.2); edge(x, m, 'rgba(40,26,60,.85)', 1.3);
    // 中箭處一閃、羽毛炸開一圈
    glow(x, hx, hy, 26, '200,250,255', 0.75); glow(x, hx, hy, 10, '255,255,255', 0.9);
    for (let i = 0; i < 12; i++) { const d = 14 + r() * 26 + (t * 6 % 6), aa = r() * Math.PI * 2; feather(x, hx + Math.cos(aa) * d * 1.3, hy + Math.sin(aa) * d, 10 + r() * 6, aa + r(), seed + 'h' + i, [110, 96, 130]); }
    x.save(); x.translate(hx, hy); x.rotate(a);
    x.strokeStyle = '#6b4a2f'; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(-L, 0); x.lineTo(-6, 0); x.stroke();
    x.fillStyle = '#5a5f68'; x.beginPath(); x.moveTo(-8, -4); x.lineTo(4, 0); x.lineTo(-8, 4); x.closePath(); x.fill();
    x.fillStyle = '#b4392a'; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(-L + 2, 0); x.lineTo(-L + 14, sd * 1); x.lineTo(-L + 18, sd * 7); x.lineTo(-L + 6, sd * 6); x.closePath(); x.fill(); }
    x.restore();
  };
  // 止訛火：畢方「其狀如鶴，一足，赤文青質而白喙」（〈西山經〉），住在火島——暮色的火山岩上飄著火星，地上幾處訛火，有的還燒著、有的剛撲滅冒煙；字是青質赤文，一處喙點白，字頂的訛火正被撲滅；字底下立著一條細細的鶴腳（一足）
  ART.BIFANG = (x, g, t, seed) => {
    const r = rngOf('畢' + seed), b = g.bb, tp = tops(g, 9).slice(0, 9), gy = b.y1 + 22;
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, '#3a2a2e'); sk.addColorStop(0.6, '#6a3426'); sk.addColorStop(1, '#2a1a16'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      x.fillStyle = '#231816'; x.beginPath(); x.moveTo(0, gy); for (let xx = 0; xx <= S; xx += 12) x.lineTo(xx, gy + Math.sin(xx * 0.08) * 3 + (r() - 0.5) * 3); x.lineTo(S, S); x.lineTo(0, S); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(255,110,40,.6)'; x.lineWidth = 1.2; for (let i = 0; i < 6; i++) { let px = r() * S, py = gy + 6 + r() * 12; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 3; k++) { px += (r() - 0.5) * 18; py += r() * 4; x.lineTo(px, py); } x.stroke(); }   // 岩縫裡的熔岩
      // 地上的訛火：兩處燒著、一處剛滅冒煙
      [[IN + 28, gy + 6, 1], [S - IN - 30, gy + 8, 1], [IN + 70, gy + 10, 0]].forEach(([fx, fy, burning], i) => { if (burning) { glow(x, fx, fy - 6, 22, '255,130,50', 0.5); for (let k = 0; k < 3; k++) flame(x, fx - 6 + k * 6, fy, 7, 14 + 6 * Math.sin(t * 6 + i + k), Math.sin(t * 4 + k) * 2, 0.9); } else { for (let k = 0; k < 12; k++) { const u = k / 11; glow(x, fx + Math.sin(u * 4 + t) * 4 * u, fy - 4 - u * 40, 3 + u * 7, '140,140,150', 0.22 * (1 - u)); } x.fillStyle = 'rgba(40,30,28,.8)'; x.beginPath(); x.ellipse(fx, fy, 8, 2.5, 0, 0, 7); x.fill(); } });
      for (let i = 0; i < 26; i++) { const life = (r() + t * 0.3) % 1, px = r() * S + Math.sin(t + i) * 5, py = gy - life * (gy - IN); x.fillStyle = `rgba(255,${150 + r() * 80},70,${0.85 * (1 - life)})`; x.fillRect(px, py, 1.6, 1.6); }
      tp.forEach(([fx, fy], i) => { for (let k = 0; k < 14; k++) { const u = k / 13, px = fx + Math.sin(u * 4 + t * 1.2 + i) * (2 + u * 7), py = fy - 10 - u * 50; if (py < IN + 4) continue; glow(x, px, py, 3 + u * 7, '170,170,180', 0.16 * (1 - u)); } });
      // 一足：鶴腳從字底下伸到地上，三趾
      const lx = S / 2 + 4; x.strokeStyle = '#8e2a1c'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(lx, b.y1 - 4); x.lineTo(lx + 2, b.y1 + 9); x.lineTo(lx - 1, gy - 1); x.stroke(); x.fillStyle = '#8e2a1c'; x.beginPath(); x.arc(lx + 2, b.y1 + 9, 2.6, 0, 7); x.fill();
      x.lineWidth = 2; [[-9, 1], [0, 3], [9, 1]].forEach(([dx, dy]) => { x.beginPath(); x.moveTo(lx - 1, gy - 1); x.lineTo(lx - 1 + dx, gy + dy); x.stroke(); });
    });
    halo(x, g.c, 'rgba(120,220,240,.45)', 10, 1);
    const body = texture(g.c, (cx) => { const gg = cx.createLinearGradient(0, b.y0, 0, b.y1); gg.addColorStop(0, '#3a8ea2'); gg.addColorStop(1, '#1f5466'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S);
      for (let i = 0; i < 300; i++) { const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h; cx.strokeStyle = `rgba(${r() < 0.5 ? '180,230,240' : '10,40,50'},${0.15 + r() * 0.2})`; cx.lineWidth = 0.7; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px + 2.5, py + 1.5); cx.stroke(); }
      for (let i = 0; i < 70; i++) { const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h, rr = 1.6 + r() * 2.6; cx.fillStyle = `rgba(${200 + r() * 30},${50 + r() * 30},40,.9)`; cx.beginPath(); cx.ellipse(px, py, rr * 1.4, rr, r() * 3, 0, 7); cx.fill(); } });
    x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 4; x.drawImage(body, 0, 0); x.restore(); bevel(x, g.c, 'rgba(200,240,250,.55)', 'rgba(0,20,30,.4)', 1.2);
    const [wx2, wy2] = tp[tp.length - 1] || [b.x0, b.y0]; x.fillStyle = '#f6f2e6'; x.beginPath(); x.ellipse(wx2, wy2 + 3, 3.4, 2.6, 0, 0, 7); x.fill();   // 白喙
    tp.forEach(([fx, fy], i) => { const k = 0.55 + 0.3 * Math.sin(t * 3 + i * 1.7); flame(x, fx, fy + 3, 8, 18 * k + 5, Math.sin(t * 5 + i) * 1.5, 0.85); });
  };
  // 博物：魔物誌十二張翻開了——十二枚小卡片繞著字排一圈，每張寫一頭魔物的字（蜃齒雕畢，龍虎雀龜，蛇豨風，共）
  ART.CODEX = (x, g, t, seed) => {
    const list = '蜃齒雕畢龍虎雀龜蛇豨風共', tint = ['#6a4a2a', '#6a4a2a', '#6a4a2a', '#6a4a2a', '#2a6f7a', '#4a4f5c', '#b4392a', '#2a2a2a', '#3a5a2a', '#5a3e2b', '#4a5a7a', '#6a2a6a'];
    field(x, () => { x.strokeStyle = 'rgba(120,90,50,.25)'; x.lineWidth = 1; x.beginPath(); x.arc(S / 2, S / 2, 96, 0, 7); x.stroke(); });
    [...list].forEach((ch, i) => { const a = i / 12 * Math.PI * 2 - Math.PI / 2 + Math.sin(t * 0.4) * 0.02, px = S / 2 + Math.cos(a) * 96, py = S / 2 + Math.sin(a) * 96, w = 27;
      x.save(); x.translate(px, py); x.rotate(Math.sin(i * 2.3) * 0.12); x.shadowColor = 'rgba(60,40,20,.35)'; x.shadowBlur = 3; x.shadowOffsetY = 1.5; x.fillStyle = '#f6eedb'; x.fillRect(-w / 2, -w / 2, w, w); x.shadowColor = 'transparent';
      x.strokeStyle = tint[i]; x.lineWidth = 1.4; x.strokeRect(-w / 2 + 2, -w / 2 + 2, w - 4, w - 4); x.fillStyle = tint[i]; x.font = FONT(19); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 0, 1); x.restore(); });
    const { rad: yan, rest: zhi } = split(g, 0, 0, 0.36, 1);
    ink(x, zhi, seed); ink(x, yan, seed + '言', '#4a3020');
  };
  // 龍魂：「雲從龍」——深青的海天裡層層如意祥雲（鑲金邊、捲著雲頭、拖一道雲尾），雲縫偶爾閃一下雷光；龍就是字本身：青鱗、金邊、一圈青光；右上一顆火珠（龍戲珠），腳下捲起海浪
  ART.AZURE = (x, g, t, seed) => {
    const r = rngOf('龍' + seed), b = g.bb, px = S - IN - 30, py = IN + 30 + Math.sin(t * 1.3) * 3;
    const ruyi = (cx0, cy0, k, a, flip) => {   // 如意雲：三個捲起的雲頭、一道往後拖的雲尾
      x.save(); x.translate(cx0, cy0); x.scale(k * (flip ? -1 : 1), k);
      const P = new Path2D(); P.moveTo(-34, 6); P.quadraticCurveTo(-30, -6, -18, -6); P.arc(-10, -6, 8, Math.PI, Math.PI * 2); P.arc(6, -12, 10, Math.PI, Math.PI * 2); P.arc(22, -4, 8, Math.PI * 1.1, Math.PI * 2.3); P.quadraticCurveTo(26, 8, 10, 8); P.lineTo(-20, 8); P.quadraticCurveTo(-46, 10, -62, 2); P.quadraticCurveTo(-44, 6, -34, 6); P.closePath();
      const gg = x.createLinearGradient(0, -22, 0, 10); gg.addColorStop(0, `rgba(220,245,240,${a})`); gg.addColorStop(1, `rgba(120,190,190,${a * 0.7})`); x.fillStyle = gg; x.fill(P);
      x.strokeStyle = `rgba(226,180,76,${a})`; x.lineWidth = 1.6 / k; x.stroke(P);
      x.strokeStyle = `rgba(60,130,130,${a})`; x.lineWidth = 1.2 / k; [[-10, -6, 4], [6, -12, 5], [22, -4, 4]].forEach(([qx, qy, rr]) => { x.beginPath(); x.arc(qx, qy, rr, Math.PI * 0.9, Math.PI * 2.4); x.stroke(); });
      x.restore(); };
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, '#0e2e34'); sk.addColorStop(0.6, '#1a5256'); sk.addColorStop(1, '#0f3a40'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      const fl = Math.max(0, Math.sin(t * 0.9) - 0.92) * 12; if (fl > 0) glow(x, IN + 70, IN + 50, 70, '220,240,255', 0.5 * fl);   // 雲縫裡的雷光
      [[IN + 54, IN + 40, 1.0, 0.75, 0], [S - IN - 70, S / 2 + 6, 0.9, 0.6, 1], [IN + 44, S / 2 + 34, 0.75, 0.5, 0], [S / 2 + 20, IN + 26, 0.6, 0.45, 1], [S - IN - 46, S - IN - 64, 0.7, 0.5, 0]].forEach(([cx0, cy0, k, a, f], i) => ruyi(cx0 + Math.sin(t * 0.5 + i * 1.7) * 6, cy0, k, a, f));
      glow(x, px, py, 46, '255,200,120', 0.6); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + t * 1.5; flame(x, px + Math.cos(a) * 11, py + Math.sin(a) * 11, 7, 12 + 4 * Math.sin(t * 4 + k), 0, 0.7); }
      const pg = x.createRadialGradient(px - 3, py - 3, 1, px, py, 12); pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.5, '#ffe8c0'); pg.addColorStop(1, '#e0a050'); x.fillStyle = pg; x.beginPath(); x.arc(px, py, 12, 0, 7); x.fill();
      for (let row = 0; row < 3; row++) for (let i = 0; i < 12; i++) { const wx = IN - 10 + i * 22 + (row % 2) * 11, wy = S - IN - 6 - row * 9 + Math.sin(t * 1.5 + i) * 1.5; x.strokeStyle = `rgba(210,245,240,${0.7 - row * 0.15})`; x.lineWidth = 1.6; x.beginPath(); x.arc(wx, wy, 9, Math.PI, Math.PI * 1.85); x.stroke(); x.beginPath(); x.arc(wx + 4, wy - 2, 3, Math.PI * 0.8, Math.PI * 2); x.stroke(); }
    });
    halo(x, g.c, 'rgba(120,230,210,.65)', 14, 1);
    const scale = texture(g.c, (cx) => { const gg = cx.createLinearGradient(0, b.y0, 0, b.y1); gg.addColorStop(0, '#45c0a8'); gg.addColorStop(1, '#1f7a6e'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S);
      for (let row = 0; row < 32; row++) for (let col = 0; col < 34; col++) { const sx = b.x0 - 6 + col * 5.4 + (row % 2) * 2.7, sy = b.y0 - 4 + row * 4.8; cx.strokeStyle = 'rgba(10,50,45,.6)'; cx.lineWidth = 0.9; cx.beginPath(); cx.arc(sx, sy, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); cx.stroke(); cx.strokeStyle = 'rgba(220,250,235,.45)'; cx.beginPath(); cx.arc(sx, sy - 0.8, 2.8, 0.25 * Math.PI, 0.6 * Math.PI); cx.stroke(); } });
    x.save(); x.shadowColor = 'rgba(0,20,20,.6)'; x.shadowBlur = 4; x.drawImage(scale, 0, 0); x.restore(); edge(x, g.c, '#e2b44c', 1.6);
  };
  // 虎魄：「風從虎」——暮色、一輪月，一陣陣銀白的風捲著秋葉（白虎屬西、屬秋）；字是一頭白虎：白毛黑紋、額上隱隱一個王字紋，一圈銀光；一聲虎嘯，聲浪往兩邊盪開
  ART.TIGER = (x, g, t, seed) => {
    const r = rngOf('虎' + seed), b = g.bb;
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, '#1e2230'); sk.addColorStop(0.6, '#3a3e52'); sk.addColorStop(1, '#2a2a36'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      glow(x, S - IN - 40, IN + 40, 50, '230,236,250', 0.35); x.fillStyle = '#eef2fa'; x.beginPath(); x.arc(S - IN - 40, IN + 40, 18, 0, 7); x.fill(); x.fillStyle = 'rgba(180,190,210,.5)'; [[-5, -4, 4], [6, 5, 3], [-2, 8, 2]].forEach(([dx, dy, rr]) => { x.beginPath(); x.arc(S - IN - 40 + dx, IN + 40 + dy, rr, 0, 7); x.fill(); });
      // 風：一道道銀白的弧，捲著落葉
      x.lineCap = 'round'; for (let i = 0; i < 9; i++) { const yy = IN + 20 + i * 24, o = ((t * 40 + i * 37) % 120) - 60, a = 0.25 + (i % 3) * 0.1; x.strokeStyle = `rgba(220,226,240,${a})`; x.lineWidth = 1.6 + (i % 2); x.beginPath(); x.moveTo(IN + o, yy + 6); x.bezierCurveTo(IN + 60 + o, yy - 14, S - IN - 80 + o, yy + 14, S - IN + o * 0.3, yy - 4); x.stroke(); }
      for (let i = 0; i < 9; i++) { const px = ((r() * S + t * 50) % (S - 2 * IN)) + IN, py = IN + r() * (S - 2 * IN) + Math.sin(t * 2 + i) * 6; x.save(); x.translate(px, py); x.rotate(t * 2 + i); x.fillStyle = r() < 0.5 ? '#d6a640' : '#c0602a'; x.beginPath(); x.ellipse(0, 0, 4.5, 2.2, 0, 0, 7); x.fill(); x.restore(); }
      for (let k = 0; k < 4; k++) { const e = ((t * 0.5 + k / 4) % 1), rr = 50 + e * 75; x.strokeStyle = `rgba(230,236,250,${0.5 * (1 - e)})`; x.lineWidth = 2.6 - e * 1.5; x.beginPath(); x.arc(S / 2, S / 2, rr, -0.55, 0.55); x.stroke(); x.beginPath(); x.arc(S / 2, S / 2, rr, Math.PI - 0.55, Math.PI + 0.55); x.stroke(); }
    });
    halo(x, g.c, 'rgba(220,230,255,.75)', 14, 2);
    const fur = texture(g.c, (cx) => { const gg = cx.createLinearGradient(0, b.y0, 0, b.y1); gg.addColorStop(0, '#ffffff'); gg.addColorStop(1, '#dcd8d0'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S);
      cx.fillStyle = '#1e1c1c'; for (let i = 0; i < 34; i++) { const yy = b.y0 + 20 + (i % 17) * (b.h - 20) / 16 + r() * 4, x0 = b.x0 - 6 + (i < 17 ? 0 : b.w * 0.5) + r() * b.w * 0.3, w = 22 + r() * 34, th = 2.6 + r() * 2.6; cx.beginPath(); cx.moveTo(x0, yy); cx.quadraticCurveTo(x0 + w / 2, yy - th - 3, x0 + w, yy + 2); cx.quadraticCurveTo(x0 + w / 2, yy + th - 1, x0, yy); cx.fill(); }
      const wx0 = b.x0 + b.w * 0.42, wy0 = b.y0 + 4; cx.fillRect(wx0, wy0, 22, 3.4); cx.fillRect(wx0 + 2, wy0 + 7, 18, 3); cx.fillRect(wx0, wy0 + 14, 22, 3.4); cx.fillRect(wx0 + 9.5, wy0, 3, 17);   // 額上的王字紋
      for (let i = 0; i < 400; i++) { cx.strokeStyle = `rgba(${r() < 0.6 ? '150,145,140' : '255,255,255'},${0.15 + r() * 0.2})`; cx.lineWidth = 0.6; const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px + 1, py + 3); cx.stroke(); } });
    x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 4; x.drawImage(fur, 0, 0); x.restore(); edge(x, g.c, 'rgba(70,68,66,.85)', 1.3);
  };
  // 鳳翎：字是朱雀——朱紅到金的羽色、細細的羽絲，字裡的鳥透金光，字邊竄出羽狀的火舌；字後扇開五根長長的鳳翎，翎尾各一隻翎眼，跟著擺；火星滿天
  ART.PHOENIX = (x, g, t, seed) => {
    const r = rngOf('鳳' + seed), b = g.bb, { rad: niao, rest: ji } = split(g, 0.25, 0.25, 0.8, 0.95);
    const plume = (P, w0, k) => { const at = (u) => { const m2 = 1 - u; return [0, 1].map((q) => m2 * m2 * m2 * P[0][q] + 3 * m2 * m2 * u * P[1][q] + 3 * m2 * u * u * P[2][q] + u * u * u * P[3][q]); };
      for (let i = 0; i < 110; i++) { const u = i / 110, [ax, ay] = at(u), [bx2, by2] = at(u + 1 / 110), w = (2 + Math.sin(Math.PI * Math.min(1, u * 1.1)) * w0) * (u > 0.85 ? (1 - u) / 0.15 * 0.6 + 0.4 : 1); const nx = -(by2 - ay), ny = bx2 - ax, L = Math.hypot(nx, ny) || 1;
        x.strokeStyle = `rgba(${215 + u * 40},${60 + u * 150},${30 + u * 40},.85)`; x.lineWidth = 1.3; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo(ax + nx / L * w * sd * 0.6, ay + ny / L * w * sd * 0.6, ax + nx / L * w * sd + (bx2 - ax) * 3, ay + ny / L * w * sd + (by2 - ay) * 3); x.stroke(); } }
      x.strokeStyle = 'rgba(150,40,20,.8)'; x.lineWidth = 1.2; x.beginPath(); for (let i = 0; i <= 30; i++) { const [px, py] = at(i / 30); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
      const [ex, ey] = at(1); glow(x, ex, ey, 12, '255,200,90', 0.6); x.fillStyle = '#2a6f7a'; x.beginPath(); x.ellipse(ex, ey, 6 * k, 4.6 * k, 0.4, 0, 7); x.fill(); x.fillStyle = '#e8b040'; x.beginPath(); x.ellipse(ex, ey, 3.5 * k, 2.6 * k, 0.4, 0, 7); x.fill(); x.fillStyle = '#1c1a17'; x.beginPath(); x.arc(ex, ey, 1.4 * k, 0, 7); x.fill(); };
    field(x, () => {
      // 丹穴之山（〈南山經〉）：深紅到金的天、字後一輪大日、底下山的剪影；右邊一枝梧桐（鳳「非梧桐不止」，《莊子·秋水》）
      const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, '#3a0c12'); sk.addColorStop(0.5, '#8a2418'); sk.addColorStop(0.85, '#d8702a'); sk.addColorStop(1, '#e89a3a'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      glow(x, S / 2 + 6, S / 2 - 6, 110, '255,210,120', 0.55); const sun = x.createRadialGradient(S / 2 + 6, S / 2 - 6, 4, S / 2 + 6, S / 2 - 6, 62); sun.addColorStop(0, 'rgba(255,248,215,.95)'); sun.addColorStop(0.75, 'rgba(255,214,140,.75)'); sun.addColorStop(1, 'rgba(255,190,110,0)'); x.fillStyle = sun; x.beginPath(); x.arc(S / 2 + 6, S / 2 - 6, 62, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,214,140,.3)'; x.lineWidth = 1.3; for (let k = 0; k < 4; k++) { const yy = IN + 30 + k * 16; x.beginPath(); x.moveTo(IN, yy); x.bezierCurveTo(70, yy - 10, 150, yy + 10, S - IN, yy - 4); x.stroke(); }   // 霞
      [['#5a1612', [[IN, S - IN - 30], [IN + 40, S - IN - 60], [IN + 70, S - IN - 44], [IN + 110, S - IN - 78], [IN + 150, S - IN - 50], [IN + 190, S - IN - 66], [S - IN, S - IN - 40]]], ['#2e0a0c', [[IN, S - IN - 14], [IN + 50, S - IN - 34], [IN + 96, S - IN - 22], [IN + 140, S - IN - 40], [IN + 180, S - IN - 24], [S - IN, S - IN - 30]]]].forEach(([c, pts]) => { x.fillStyle = c; x.beginPath(); x.moveTo(IN, S); pts.forEach(([px, py]) => x.lineTo(px, py)); x.lineTo(S, S); x.closePath(); x.fill(); });
      // 梧桐：一枝從右邊伸進來，幾片大掌葉
      x.strokeStyle = '#2a0e0c'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(S - IN + 4, IN + 70); x.quadraticCurveTo(S - IN - 30, IN + 74, S - IN - 52, IN + 96); x.stroke(); x.lineWidth = 2; x.beginPath(); x.moveTo(S - IN - 24, IN + 74); x.lineTo(S - IN - 30, IN + 56); x.stroke();
      const leaf = (lx, ly, a, k) => { x.save(); x.translate(lx, ly); x.rotate(a + Math.sin(t * 1.3 + lx) * 0.06); x.scale(k, k); x.fillStyle = '#2a0e0c'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-10, -6, -9, -16); x.quadraticCurveTo(-4, -12, 0, -20); x.quadraticCurveTo(4, -12, 9, -16); x.quadraticCurveTo(10, -6, 0, 0); x.fill(); x.restore(); };
      leaf(S - IN - 30, IN + 56, -0.2, 1); leaf(S - IN - 52, IN + 96, 0.6, 0.9); leaf(S - IN - 12, IN + 72, 2.6, 0.8); leaf(S - IN - 40, IN + 84, 2.9, 0.7);
      const ox = b.x0 + b.w * 0.3, oy = b.y1 - 6;   // 五根翎從字的左下根部扇開
      [[-2.3, 1.0], [-1.95, 1.05], [-1.6, 1.1], [-1.25, 1.0], [-0.95, 0.9]].forEach(([ang, k], i) => { const sw = Math.sin(t * 1.4 + i * 0.7) * 0.08, a = ang + sw, L = 150 * k, c1 = [ox + Math.cos(a - 0.5) * L * 0.4, oy + Math.sin(a - 0.5) * L * 0.4], c2 = [ox + Math.cos(a - 0.15) * L * 0.75, oy + Math.sin(a - 0.15) * L * 0.75], e = [ox + Math.cos(a) * L, oy + Math.sin(a) * L];
        plume([[ox, oy], c1, c2, [clamp(e[0], IN + 10, S - IN - 10), clamp(e[1], IN + 10, S - IN - 10)]], 11 + i, 0.95 + 0.1 * (i % 2)); });
      for (let i = 0; i < 28; i++) { const life = (r() + t * 0.4) % 1, px = b.x0 - 10 + r() * (b.w + 20) + Math.sin(t * 2 + i) * 4, py = b.y1 - life * (b.h + 40); if (py < IN + 2) continue; glow(x, px, py, 3, '255,190,90', 0.7 * (1 - life)); x.fillStyle = `rgba(255,${190 + r() * 60},110,${0.95 * (1 - life)})`; x.fillRect(px - 1, py - 1, 2, 2); } });
    // 字邊的火舌：從字的上緣竄出、像羽
    tops(g, 7).slice(0, 14).forEach(([fx, fy], i) => flame(x, fx, fy + 4, 6 + (i % 3), 10 + 6 * (0.5 + 0.5 * Math.sin(t * 5 + i * 1.3)), Math.sin(t * 4 + i) * 2, 0.8));
    const feathers = (m, c0, c1) => texture(m, (cx) => { const gg = cx.createLinearGradient(0, b.y1, 0, b.y0); gg.addColorStop(0, c0); gg.addColorStop(1, c1); cx.fillStyle = gg; cx.fillRect(0, 0, S, S); for (let i = 0; i < 360; i++) { const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h; cx.strokeStyle = `rgba(${r() < 0.5 ? '255,220,150' : '120,20,10'},${0.15 + r() * 0.2})`; cx.lineWidth = 0.7; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px + 2.5, py - 2); cx.stroke(); } });
    halo(x, niao, 'rgba(255,190,80,.85)', 10, 1);
    x.save(); x.shadowColor = 'rgba(90,20,10,.4)'; x.shadowBlur = 3; x.drawImage(feathers(ji, '#8e1e14', '#d0442a'), 0, 0); x.drawImage(feathers(niao, '#cf5a1e', '#f6c050'), 0, 0); x.restore();
    edge(x, g.c, 'rgba(50,8,6,.85)', 1.5);
  };
  // 惜字：惜字亭——寫過字的紙要送到亭裡燒，不隨地丟。亭身是墨，口那一格是爐口透火光，寫了字的紙片從亭頂化成灰飄走；底下淡淡一層玄武的龜甲紋
  ART.XUAN = (x, g, t, seed) => {
    const r = rngOf('亭' + seed), b = g.bb, { rad: kou } = split(g, 0.2, 0.25, 0.8, 0.45);
    let kx = 0, ky = 0, kn = 0; { const a = kou.getContext('2d').getImageData(0, 0, S, S).data; for (let i = 0; i < S * S; i++) if (a[i * 4 + 3] > 100) { kx += i % S; ky += (i / S) | 0; kn++; } } kx /= kn || 1; ky /= kn || 1;
    field(x, () => { x.strokeStyle = 'rgba(50,60,55,.09)'; x.lineWidth = 1.1; const R = 17; for (let row = -1; row < 10; row++) for (let col = -1; col < 10; col++) { const hx = IN + col * R * 1.5, hy = IN + row * R * 1.732 + (col % 2) * R * 0.866; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; x.lineTo(hx + Math.cos(a) * R, hy + Math.sin(a) * R); } x.closePath(); x.stroke(); }
      glow(x, kx, ky, 60, '255,160,70', 0.35);
      for (let i = 0; i < 12; i++) { const life = (r() + t * 0.18) % 1, px = S / 2 + (r() - 0.5) * 120 + Math.sin(life * 6 + i) * 10, py = b.y0 + 30 - life * (b.y0 + 30 - IN) * 1.05; if (py < IN + 6) continue; const burn = clamp(life * 1.4, 0, 1), w = 15 - life * 5;
        x.save(); x.translate(px, py); x.rotate(Math.sin(t + i) * 0.6 + i); x.fillStyle = `rgba(${246 - burn * 150},${238 - burn * 150},${220 - burn * 140},${1 - life})`; x.fillRect(-w / 2, -w * 0.65, w, w * 1.3); if (burn < 0.7) { x.fillStyle = `rgba(30,26,22,${0.7 * (1 - burn)})`; x.fillRect(-2, -w * 0.45, 4, 2.4); x.fillRect(-2.5, -w * 0.1, 5, 2.4); x.fillRect(-2, w * 0.25, 4, 2.4); } x.strokeStyle = `rgba(255,140,60,${0.8 * (1 - burn) * (life > 0.1 ? 1 : 0)})`; x.lineWidth = 1; x.strokeRect(-w / 2, -w * 0.65, w, w * 1.3); x.restore(); } });
    ink(x, g.c, seed);
    const fl = 1 + Math.sin(t * 6) * 0.06; const kh = holes(g, (o) => o.cy > b.y0 + b.h * 0.25 && o.cy < b.y0 + b.h * 0.45);
    x.save(); x.shadowColor = `rgba(255,140,60,${0.9 * fl})`; x.shadowBlur = 12; x.drawImage(fillMask(kh, '#ffb050'), 0, 0); x.restore();
  };
  // 許願：喜慶的夜——一串紅燈籠（金穗子）從上頭垂下、遠處幾盞往上升的天燈，兩朵金色的煙花，幾條紅綢飄著；字描金，燈光照著它
  ART.WISH = (x, g, t, seed) => {
    const r = rngOf('願' + seed), b = g.bb;
    field(x, () => { const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, '#2a1a3a'); sk.addColorStop(0.55, '#5a2236'); sk.addColorStop(1, '#8a3a2a'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      // 煙花：一圈圈金色的光絲往外散
      [[S - IN - 52, IN + 40, 30, 0], [IN + 46, IN + 30, 22, 0.45]].forEach(([fx, fy, R, ph]) => { const e = ((t * 0.45 + ph) % 1), rr = R * (0.35 + e * 0.75), a0 = 1 - e;
        for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; x.strokeStyle = `rgba(255,${200 + (k % 3) * 18},${110 + (k % 2) * 60},${0.85 * a0})`; x.lineWidth = 1.3; x.beginPath(); x.moveTo(fx + Math.cos(a) * rr * 0.55, fy + Math.sin(a) * rr * 0.55); x.lineTo(fx + Math.cos(a) * rr, fy + Math.sin(a) * rr + e * 4); x.stroke(); x.fillStyle = `rgba(255,240,180,${a0})`; x.fillRect(fx + Math.cos(a) * rr - 1, fy + Math.sin(a) * rr + e * 4 - 1, 2, 2); } glow(x, fx, fy, R * 0.6, '255,200,120', 0.25 * a0); });
      // 遠處的天燈
      [[IN + 92, IN + 52], [S / 2 + 30, IN + 22], [IN + 22, IN + 80]].forEach(([px, py], i) => { const y2 = py - ((t * 4 + i * 7) % 10); glow(x, px, y2, 10, '255,170,80', 0.6); x.fillStyle = '#ffb060'; x.fillRect(px - 3, y2 - 4, 6, 8); });
      // 紅綢
      for (let k = 0; k < 3; k++) { const y0 = S - IN - 22 - k * 16, ph = t * 2 + k; x.strokeStyle = k % 2 ? 'rgba(200,40,30,.75)' : 'rgba(230,70,40,.7)'; x.lineWidth = 5 - k; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 20; i++) { const xx = IN + i * (S - 2 * IN) / 20, yy = y0 + Math.sin(i * 0.6 + ph) * 5; i ? x.lineTo(xx, yy) : x.moveTo(xx, yy); } x.stroke(); }
    });
    // 一串紅燈籠：從頂上垂下
    const lantern = (lx, ly, k, i) => { const sw = Math.sin(t * 1.5 + i) * 0.06; x.save(); x.translate(lx, IN); x.rotate(sw); const yy = ly - IN;
      x.strokeStyle = '#8a6a2a'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, yy - 13 * k); x.stroke();
      glow(x, 0, yy, 30 * k, '255,120,60', 0.55);
      x.fillStyle = '#c62a1e'; x.beginPath(); x.ellipse(0, yy, 13 * k, 11 * k, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,200,120,.6)'; x.lineWidth = 0.8; for (const q of [-0.6, 0, 0.6]) { x.beginPath(); x.ellipse(0, yy, 13 * k * Math.abs(Math.cos(q * 1.3)) + 0.1, 11 * k, 0, 0, 7); x.stroke(); }
      x.fillStyle = '#d8a83a'; x.fillRect(-6 * k, yy - 13 * k, 12 * k, 3 * k); x.fillRect(-6 * k, yy + 10 * k, 12 * k, 3 * k);
      x.strokeStyle = '#e8b84a'; x.lineWidth = 1; for (let q = -2; q <= 2; q++) { x.beginPath(); x.moveTo(q * 1.6 * k, yy + 13 * k); x.lineTo(q * 2 * k, yy + 24 * k); x.stroke(); }
      x.restore(); };
    lantern(S - IN - 30, IN + 38, 1, 0); lantern(S - IN - 62, IN + 26, 0.75, 1);
    const gold = x.createLinearGradient(b.x0, b.y0, b.x1, b.y1); gold.addColorStop(0, '#fff0b8'); gold.addColorStop(0.4, '#f2c052'); gold.addColorStop(0.7, '#c8902a'); gold.addColorStop(1, '#f0c860');
    halo(x, g.c, 'rgba(255,150,70,.6)', 12, 1);
    x.save(); x.shadowColor = 'rgba(60,10,10,.6)'; x.shadowBlur = 3; x.shadowOffsetY = 1.5; x.drawImage(fillMask(g.c, gold), 0, 0); x.restore();
    bevel(x, g.c, 'rgba(255,250,220,.8)', 'rgba(120,60,10,.5)', 1.2);
  };

  // ── 第五批：大魔王 ──
  const halfPlane = (m, ax, ay, bx, by, side) => { const c = mk(), cx = c.getContext('2d'); cx.drawImage(m, 0, 0); cx.globalCompositeOperation = 'destination-in'; const dx = bx - ax, dy = by - ay, nx = -dy * side, ny = dx * side; cx.beginPath(); cx.moveTo(ax - dx * 4, ay - dy * 4); cx.lineTo(bx + dx * 4, by + dy * 4); cx.lineTo(bx + dx * 4 + nx * 8, by + dy * 4 + ny * 8); cx.lineTo(ax - dx * 4 + nx * 8, ay - dy * 4 + ny * 8); cx.closePath(); cx.fill(); return c; };
  const starsBg = (x, n, seed, t, top = IN, bottom = S) => { const r = rngOf('星' + seed); for (let i = 0; i < n; i++) { const px = r() * S, py = top + r() * (bottom - top), a = 0.4 + 0.5 * Math.abs(Math.sin(t * 1.5 + i * 2.1)); x.fillStyle = `rgba(255,250,235,${a})`; x.fillRect(px, py, 1.4, 1.4); } };
  // 取經：影子散成墨煙；一幅掛軸垂下來（錦裱、天杆、地軸），字寫在絹心上，透一圈金光
  ART.JING = (x, g, t, seed) => {
    const r = rngOf('經' + seed), x0 = 62, x1 = S - 62, y0 = IN + 18, y1 = S - IN - 14;
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, '#2a2826'); sk.addColorStop(1, '#45403a'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 40; i++) { const side = i % 2 ? -1 : 1, life = (r() + t * 0.15) % 1, px = S / 2 + side * (50 + life * 90) + (r() - 0.5) * 30, py = IN + 20 + r() * (S - 60) - life * 20; glow(x, px, py, 8 + life * 18, '8,8,10', 0.55 * (1 - life)); }
      for (let i = 0; i < 30; i++) { const side = i % 2 ? -1 : 1, life = (r() + t * 0.25) % 1, px = S / 2 + side * (60 + life * 70), py = IN + 30 + r() * 180; x.fillStyle = `rgba(10,10,12,${0.8 * (1 - life)})`; x.beginPath(); x.arc(px, py, 1 + r() * 2.5, 0, 7); x.fill(); }
      // 掛軸：掛繩、天杆、錦裱、絹心、地軸
      x.strokeStyle = '#8a6a3a'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(S / 2 - 26, y0); x.lineTo(S / 2, IN + 4); x.lineTo(S / 2 + 26, y0); x.stroke();
      x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 8; x.shadowOffsetY = 4; x.fillStyle = '#2c3a5a'; x.fillRect(x0, y0, x1 - x0, y1 - y0); x.restore();
      x.fillStyle = 'rgba(214,170,64,.5)'; for (let yy = y0 + 4; yy < y1; yy += 8) for (let xx = x0 + 4; xx < x1; xx += 8) if ((xx + yy) % 16 < 8) { x.beginPath(); x.arc(xx, yy, 1.2, 0, 7); x.fill(); }
      const silk = x.createLinearGradient(0, y0 + 26, 0, y1 - 26); silk.addColorStop(0, '#f2e8cc'); silk.addColorStop(1, '#e4d6b2'); x.fillStyle = silk; x.fillRect(x0 + 10, y0 + 26, x1 - x0 - 20, y1 - y0 - 52);
      x.strokeStyle = 'rgba(214,170,64,.8)'; x.lineWidth = 1; x.strokeRect(x0 + 10, y0 + 26, x1 - x0 - 20, y1 - y0 - 52);
      x.fillStyle = '#5a3e2b'; x.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, 6); x.fillRect(x0 - 8, y1 - 2, x1 - x0 + 16, 8); x.fillStyle = '#d8b06a'; x.beginPath(); x.ellipse(x0 - 10, y1 + 2, 4, 5, 0, 0, 7); x.ellipse(x1 + 10, y1 + 2, 4, 5, 0, 0, 7); x.fill();
      glow(x, S / 2, S / 2 + 4, 70, '255,210,120', 0.35);
    });
    halo(x, g.c, 'rgba(240,190,80,.6)', 10, 1);
    ink(x, g.c, seed);
  };
  // 禽封豨：暮色的桑林（桑樹、桑葉、紫黑的桑葚），林間透一片光；字是封豨的一身鬃毛皮、上緣豎起一排鬃，腳下揚起豕突的塵土、撞落的桑葉；字的下緣兩側長出一對往上翹的獠牙
  ART.FENGXI = (x, g, t, seed) => {
    const r = rngOf('豨' + seed), b = g.bb;
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, '#2a3a24'); sk.addColorStop(0.55, '#55683a'); sk.addColorStop(1, '#22281a'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      [[IN + 10, 10], [IN + 70, 7], [S - IN - 60, 9], [S - IN - 14, 12], [S / 2 + 10, 6]].forEach(([tx2, w]) => { x.fillStyle = '#1e1a12'; x.fillRect(tx2 - w / 2, IN, w, S); });
      for (let i = 0; i < 70; i++) { const px = r() * S, py = IN + r() * (S * 0.65), a = r() * 7 + Math.sin(t + i) * 0.1, k = 0.7 + r() * 0.7; x.save(); x.translate(px, py); x.rotate(a); x.scale(k, k); x.fillStyle = r() < 0.5 ? '#4e7a3a' : '#3a5e2c'; x.beginPath(); x.moveTo(0, 8); x.bezierCurveTo(-9, 2, -7, -8, 0, -4); x.bezierCurveTo(7, -8, 9, 2, 0, 8); x.fill(); x.restore(); }
      for (let i = 0; i < 26; i++) { const px = r() * S, py = IN + r() * (S * 0.6); x.fillStyle = r() < 0.5 ? '#4a1630' : '#2a0e1e'; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(px + (k % 2) * 2.2, py + k * 1.8, 1.6, 0, 7); x.fill(); } }
      x.fillStyle = 'rgba(30,26,16,.6)'; x.fillRect(0, S - IN - 30, S, 30);
      glow(x, S / 2, S / 2, 120, '240,226,170', 0.6); glow(x, S / 2, S / 2, 60, '255,246,210', 0.45);   // 林間空地透下來的光
    });
    const hide = texture(g.c, (cx) => { const gg = cx.createLinearGradient(0, b.y0, 0, b.y1); gg.addColorStop(0, '#5a4030'); gg.addColorStop(1, '#2a1c14'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S);
      for (let i = 0; i < 900; i++) { const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h, L2 = 3 + r() * 4; cx.strokeStyle = `rgba(${r() < 0.4 ? '190,150,110' : '15,10,8'},${0.25 + r() * 0.3})`; cx.lineWidth = 0.8; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px + (r() - 0.5) * 2, py - L2); cx.stroke(); } });
    halo(x, g.c, 'rgba(230,200,140,.35)', 8, 1);
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 4; x.drawImage(hide, 0, 0); x.restore(); bevel(x, g.c, 'rgba(240,210,170,.55)', 'rgba(0,0,0,.4)', 1.2);
    // 鬃：字的上緣豎起一排粗硬的鬃毛
    tops(g, 4).slice(0, 40).forEach(([fx, fy], i) => { const h = 6 + r() * 7, lean = (r() - 0.5) * 4 + Math.sin(t * 3 + i) * 0.8; x.strokeStyle = `rgba(${30 + r() * 30},${20 + r() * 20},14,.95)`; x.lineWidth = 1.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(fx, fy + 2); x.lineTo(fx + lean, fy - h); x.stroke(); });
    // 豕突：腳下揚起塵土、撞落的桑葉
    for (let i = 0; i < 18; i++) { const px = b.x0 + r() * b.w, py = b.y1 + 2 + r() * 14 - ((t * 8 + i * 3) % 10); glow(x, px, py, 9 + r() * 10, '200,180,140', 0.4); }
    for (let i = 0; i < 6; i++) { const life = (r() + t * 0.25) % 1, px = b.x0 - 10 + r() * (b.w + 20) + Math.sin(t * 2 + i) * 8, py = IN + 10 + life * (S - 2 * IN - 20); x.save(); x.translate(px, py); x.rotate(t * 2 + i); x.fillStyle = 'rgba(78,122,58,.9)'; x.beginPath(); x.moveTo(0, 6); x.bezierCurveTo(-7, 1, -5, -6, 0, -3); x.bezierCurveTo(5, -6, 7, 1, 0, 6); x.fill(); x.restore(); }
    // 獠牙：從字的下緣兩側長出、往外往上翹的一對彎牙——牙根粗、牙尖細，象牙色帶一道亮線
    const tusk = (bx, by, d) => { const tipx = bx + d * 34, tipy = by - 40, ctl = [bx + d * 30, by + 6], ctl2 = [bx + d * 20, by - 2];
      const tg = x.createLinearGradient(bx, by, tipx, tipy); tg.addColorStop(0, '#c8b48a'); tg.addColorStop(0.5, '#efe4c8'); tg.addColorStop(1, '#fffaf0');
      x.save(); x.shadowColor = 'rgba(20,10,0,.55)'; x.shadowBlur = 3; x.shadowOffsetY = 1.5; x.fillStyle = tg; x.beginPath(); x.moveTo(bx - d * 6, by - 2); x.quadraticCurveTo(ctl[0], ctl[1] + 4, tipx, tipy); x.quadraticCurveTo(ctl2[0], ctl2[1], bx + d * 6, by - 9); x.closePath(); x.fill(); x.restore();
      x.strokeStyle = 'rgba(70,50,30,.85)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(bx - d * 6, by - 2); x.quadraticCurveTo(ctl[0], ctl[1] + 4, tipx, tipy); x.quadraticCurveTo(ctl2[0], ctl2[1], bx + d * 6, by - 9); x.stroke();
      x.strokeStyle = 'rgba(255,255,250,.85)'; x.lineWidth = 1; x.beginPath(); x.moveTo(bx + d * 2, by - 5); x.quadraticCurveTo(ctl2[0] + d * 3, ctl2[1] + 3, tipx - d * 2, tipy + 5); x.stroke();
      x.fillStyle = 'rgba(60,30,24,.9)'; x.beginPath(); x.ellipse(bx, by - 5, 7, 4, d * 0.4, 0, 7); x.fill(); };
    tusk(b.x0 + b.w * 0.24, b.y1 - 6, -1); tusk(b.x0 + b.w * 0.76, b.y1 - 6, 1);
  };
  // 斷修蛇：洞庭的月夜——一輪月、一道月影落在湖上、遠處君山；字是修蛇的一身暗鱗，被一刀從中斬斷，兩截錯開，刀口一線白光
  ART.XIUSHE = (x, g, t, seed) => {
    const r = rngOf('蛇' + seed), b = g.bb, wl = S - IN - 54;
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, wl); sk.addColorStop(0, '#101828'); sk.addColorStop(1, '#2a3a52'); x.fillStyle = sk; x.fillRect(0, 0, S, wl);
      starsBg(x, 30, seed, t, IN, wl - 20);
      glow(x, IN + 44, IN + 36, 40, '230,236,250', 0.35); x.fillStyle = '#eef2fa'; x.beginPath(); x.arc(IN + 44, IN + 36, 15, 0, 7); x.fill();
      x.fillStyle = '#1a2436'; x.beginPath(); x.moveTo(S - IN - 90, wl); x.quadraticCurveTo(S - IN - 60, wl - 22, S - IN - 30, wl - 10); x.quadraticCurveTo(S - IN - 14, wl - 4, S - IN, wl); x.closePath(); x.fill();
      const wt = x.createLinearGradient(0, wl, 0, S); wt.addColorStop(0, '#24344a'); wt.addColorStop(1, '#141c2a'); x.fillStyle = wt; x.fillRect(0, wl, S, S);
      for (let i = 0; i < 14; i++) { const yy = wl + 4 + i * 3.2, w = 8 + i * 1.6, o = Math.sin(t * 2 + i) * 3; x.fillStyle = `rgba(230,236,250,${0.5 - i * 0.03})`; x.fillRect(IN + 44 - w / 2 + o, yy, w, 1.2); }
      x.strokeStyle = 'rgba(160,180,210,.3)'; x.lineWidth = 1; for (let i = 0; i < 12; i++) { const yy = wl + 6 + r() * 40, xx = r() * S, w = 10 + r() * 30; x.beginPath(); x.moveTo(xx, yy); x.quadraticCurveTo(xx + w / 2, yy - 2, xx + w, yy); x.stroke(); }
    });
    const ax = b.x0 - 10, ay = b.y1 - b.h * 0.25, bx2 = b.x1 + 10, by2 = b.y0 + b.h * 0.25, dx = bx2 - ax, dy = by2 - ay, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, gap = 3.5;
    const sc = texture(g.c, (cx) => { const gg = cx.createLinearGradient(0, b.y0, 0, b.y1); gg.addColorStop(0, '#7aa86a'); gg.addColorStop(1, '#3a6a44'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S);
      for (let row = 0; row < 32; row++) for (let col = 0; col < 34; col++) { const sx = b.x0 - 6 + col * 5.4 + (row % 2) * 2.7, sy = b.y0 - 4 + row * 4.8; cx.strokeStyle = 'rgba(5,20,12,.7)'; cx.lineWidth = 0.9; cx.beginPath(); cx.arc(sx, sy, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); cx.stroke(); cx.strokeStyle = 'rgba(200,220,150,.3)'; cx.beginPath(); cx.arc(sx, sy - 0.8, 2.8, 0.25 * Math.PI, 0.6 * Math.PI); cx.stroke(); } });
    const A = halfPlane(sc, ax, ay, bx2, by2, 1), B = halfPlane(sc, ax, ay, bx2, by2, -1), MA = halfPlane(g.c, ax, ay, bx2, by2, 1), MB = halfPlane(g.c, ax, ay, bx2, by2, -1);
    halo(x, g.c, 'rgba(200,230,200,.55)', 12, 2);
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 4; x.drawImage(A, nx * gap, ny * gap); x.drawImage(B, -nx * gap, -ny * gap); x.restore();
    edge(x, shift(MA, nx * gap, ny * gap), 'rgba(210,230,170,.6)', 1.1); edge(x, shift(MB, -nx * gap, -ny * gap), 'rgba(210,230,170,.6)', 1.1);
    // 刀光：兩端尖、中間粗、帶一點弧，像一道刀鋒閃過
    const fl = 0.75 + 0.25 * Math.sin(t * 3), sx0 = ax - 10, sy0 = ay + 5, sx1 = bx2 + 10, sy1 = by2 - 5, N = 40, edgeP = (side, w0, bow) => { const P = []; for (let i = 0; i <= N; i++) { const u = i / N, w = w0 * Math.pow(Math.sin(Math.PI * u), 1.6), c = Math.sin(Math.PI * u) * bow; P.push([sx0 + (sx1 - sx0) * u + nx * (c + side * w), sy0 + (sy1 - sy0) * u + ny * (c + side * w)]); } return P; };
    const blade = (w0, bow, fill) => { const A2 = edgeP(1, w0, bow), B2 = edgeP(-1, w0, bow).reverse(); x.fillStyle = fill; x.beginPath(); A2.concat(B2).forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath(); x.fill(); };
    x.save(); x.shadowColor = `rgba(190,235,255,${fl})`; x.shadowBlur = 16; blade(5.5, 5, `rgba(190,230,255,${0.35 * fl})`); blade(2.4, 5, `rgba(250,253,255,${fl})`); x.restore();
  };
  // 繳大風：青丘之澤——風暴的天、一圈圈捲起的雲、澤上的蘆葦被吹彎；字是一團風，一條泛青光的絲繩（繳）從左下飛進來、斜斜纏一圈半，繩尾繫在插進字裡的矰上；羽毛被吹散
  ART.DAFENG = (x, g, t, seed) => {
    const r = rngOf('風' + seed), b = g.bb, cx0 = S / 2, cy0 = S / 2 + 2, wl = S - IN - 34;
    // 繳：一條絲繩從左下飛進來，在字上斜斜纏一圈半（每圈斜度不同），有的繞到字後、有的壓在字前，繩尾繫在插進字裡的矰上
    const sway = Math.sin(t * 1.2) * 3, pts = [[IN - 6, S - IN + 4, 0], [b.x0 - 18, b.y1 - 6 + sway, 0], [S / 2, b.y1 + 8, 1], [b.x1 + 16, b.y0 + b.h * 0.68 + sway, 0], [S / 2 + 6, b.y0 + b.h * 0.5, 0], [b.x0 - 14, b.y0 + b.h * 0.42 - sway, 1], [S / 2 - 4, b.y0 + b.h * 0.22, 1], [b.x1 + 12, b.y0 + b.h * 0.12 + sway, 0], [b.x1 - b.w * 0.2, b.y0 + b.h * 0.24, 0]];
    const cr = (p0, p1, p2, p3, u) => [0, 1].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u));
    const cord = (front) => { x.save(); x.lineCap = 'round'; for (let k = 0; k < pts.length - 1; k++) { if (!!pts[k + 1][2] !== front) continue; const p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(pts.length - 1, k + 2)];
      x.strokeStyle = front ? 'rgba(180,246,250,.95)' : 'rgba(110,180,190,.55)'; x.lineWidth = front ? 2 : 1.5; if (front) { x.shadowColor = 'rgba(150,240,250,.8)'; x.shadowBlur = 5; } x.beginPath(); for (let i = 0; i <= 20; i++) { const [px, py] = cr(p0, p1, p2, p3, i / 20); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); } x.restore(); };
    const arrow = () => { const [ax, ay] = pts[pts.length - 1]; x.save(); x.translate(ax, ay); x.rotate(-2.4); x.strokeStyle = '#6b4a2f'; x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0); x.lineTo(34, 0); x.stroke(); x.fillStyle = '#b4392a'; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(26, 0); x.lineTo(36, sd * 1); x.lineTo(39, sd * 6); x.lineTo(30, sd * 5); x.closePath(); x.fill(); } x.restore(); };
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, '#26332f'); sk.addColorStop(0.6, '#4a5c55'); sk.addColorStop(1, '#2a3632'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      for (let k = 0; k < 4; k++) { const sx = IN + 30 + k * 60, sy = IN + 26 + (k % 2) * 16, rot = t * 0.6 * (k % 2 ? 1 : -1); x.strokeStyle = 'rgba(200,215,210,.28)'; x.lineWidth = 1.6; x.beginPath(); for (let i = 0; i <= 50; i++) { const a = i / 50 * Math.PI * 3.2 + rot, rr = 3 + i * 0.45; i ? x.lineTo(sx + Math.cos(a) * rr * 1.4, sy + Math.sin(a) * rr * 0.7) : x.moveTo(sx + Math.cos(a) * rr * 1.4, sy + Math.sin(a) * rr * 0.7); } x.stroke(); }
      const wt = x.createLinearGradient(0, wl, 0, S); wt.addColorStop(0, '#3e5650'); wt.addColorStop(1, '#22302c'); x.fillStyle = wt; x.fillRect(0, wl, S, S);
      for (let i = 0; i < 40; i++) { const px = r() * S, base = wl + 4 + r() * 20, h = 18 + r() * 22, bend = 8 + Math.sin(t * 2 + i) * 4; x.strokeStyle = 'rgba(140,150,100,.8)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, base); x.quadraticCurveTo(px + bend * 0.3, base - h * 0.6, px + bend, base - h); x.stroke(); x.fillStyle = 'rgba(170,150,110,.8)'; x.beginPath(); x.ellipse(px + bend, base - h, 1.6, 3.6, 0.6, 0, 7); x.fill(); }
      for (let i = 0; i < 6; i++) feather(x, ((r() * S + t * 40) % (S - 2 * IN)) + IN, IN + 30 + r() * 150, 12 + r() * 6, t + i, seed + 'f' + i, [150, 150, 150]);
      cord(false);
    });
    const wind = texture(g.c, (cx) => { const gg = cx.createLinearGradient(0, b.y0, 0, b.y1); gg.addColorStop(0, '#eef4f4'); gg.addColorStop(1, '#9fb0b4'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S); for (let i = 0; i < 80; i++) { const yy = b.y0 + r() * b.h, xx = b.x0 + r() * b.w; cx.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '90,110,115'},${0.25 + r() * 0.3})`; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(xx, yy); cx.lineTo(xx + 10 + r() * 16, yy - 1); cx.stroke(); } });
    x.save(); x.globalAlpha = 0.18; x.drawImage(wind, -10, 0); x.globalAlpha = 0.3; x.drawImage(wind, -5, 0); x.restore();
    x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 4; x.drawImage(wind, 0, 0); x.restore(); edge(x, g.c, 'rgba(30,44,46,.85)', 1.3);
    cord(true); arrow();
  };
  // 獨力：曠野的夜，一輪大月，天上幾點星；字獨自站著，被月光從右上照亮，一道長長的影子拖在地上——形單影隻
  ART.SOLO = (x, g, t, seed) => {
    const r = rngOf('獨' + seed), b = g.bb, gy = b.y1 + 2, mx = S - IN - 36, my = IN + 34;
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, gy); sk.addColorStop(0, '#0c1222'); sk.addColorStop(1, '#2a3650'); x.fillStyle = sk; x.fillRect(0, 0, S, gy);
      starsBg(x, 40, seed, t, IN, gy - 30);
      glow(x, mx, my, 60, '230,236,250', 0.4); x.fillStyle = '#f2f4fa'; x.beginPath(); x.arc(mx, my, 20, 0, 7); x.fill(); x.fillStyle = 'rgba(190,198,215,.55)'; [[-6, -4, 4], [7, 6, 3], [-3, 9, 2.4]].forEach(([dx, dy, rr]) => { x.beginPath(); x.arc(mx + dx, my + dy, rr, 0, 7); x.fill(); });
      const gd = x.createLinearGradient(0, gy, 0, S); gd.addColorStop(0, '#2a3040'); gd.addColorStop(1, '#151a24'); x.fillStyle = gd; x.fillRect(0, gy, S, S);
      x.save(); x.beginPath(); x.rect(0, gy, S, S); x.clip(); x.globalAlpha = 0.55; x.setTransform(1, 0, 0.9, -0.32, -0.9 * gy, gy + 0.32 * gy); x.drawImage(fillMask(g.c, '#05070c'), 0, 0); x.restore();   // 長影：往左下拖
      for (let i = 0; i < 5; i++) { const px = ((r() * S + t * 30) % S), py = gy - 10 - r() * 60; x.save(); x.translate(px, py); x.rotate(t * 3 + i); x.fillStyle = 'rgba(180,160,120,.7)'; x.beginPath(); x.ellipse(0, 0, 3.5, 1.6, 0, 0, 7); x.fill(); x.restore(); }
    });
    const lit = x.createRadialGradient(mx, my, 10, mx, my, 230); lit.addColorStop(0, '#f6f8fc'); lit.addColorStop(0.5, '#c0c8d8'); lit.addColorStop(1, '#6a7488');
    halo(x, g.c, 'rgba(200,215,240,.45)', 10, 1);
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 4; x.drawImage(fillMask(g.c, lit), 0, 0); x.restore(); edge(x, g.c, 'rgba(20,26,40,.85)', 1.3);
  };
  // 無經（闖）：闖＝門裡一匹馬，馬撞破了門——門的左右兩扇都是朱漆釘金門釘，被撞出裂紋、缺了角；裡頭的馬是墨，往前衝出來（略大一點、身後幾道疾線、腳下揚塵）；門裡往外炸開一團光和塵土，木片四散
  ART.NOJING = (x, g, t, seed) => {
    const r = rngOf('闖' + seed), b = g.bb, k0 = 160 / (window.GLYPHS['闖'] || { upm: 1000 }).upm, tall = (o) => (o.q.y1 - o.q.y0) * k0 > b.h * 0.7, { rad: L } = splitBy(g, (o) => tall(o) && o.cx < S / 2), { rad: R } = splitBy(g, (o) => tall(o) && o.cx >= S / 2), { rad: ma } = splitBy(g, (o) => !tall(o)), cx0 = S / 2, cy0 = b.y0 + b.h * 0.58;
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, '#d8c6a0'); sk.addColorStop(1, '#b89a6a'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      const pulse = 0.85 + 0.15 * Math.sin(t * 4); glow(x, cx0, cy0, 120 * pulse, '255,236,190', 0.6); glow(x, cx0, cy0, 50, '255,250,230', 0.6);
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + 0.1, L2 = 90 + (k % 3) * 20; x.strokeStyle = 'rgba(255,240,200,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx0 + Math.cos(a) * 30, cy0 + Math.sin(a) * 30); x.lineTo(cx0 + Math.cos(a) * L2, cy0 + Math.sin(a) * L2); x.stroke(); }
      for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, life = (r() + t * 0.5) % 1, d = 30 + life * 90; glow(x, cx0 + Math.cos(a) * d, cy0 + Math.sin(a) * d * 0.8 + 20, 10 + r() * 14, '226,206,166', 0.45 * (1 - life)); }
    });
    // 門：兩扇朱漆、金門釘、撞出的裂紋、缺角
    const door = (m) => { const bit = mk(), bx2 = bit.getContext('2d'); bx2.drawImage(m, 0, 0); bx2.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) { const px = cx0 + (r() < 0.5 ? -1 : 1) * (b.w * (0.22 + r() * 0.1)), py = b.y0 + r() * b.h; bx2.beginPath(); bx2.moveTo(px, py); bx2.lineTo(px + (r() - 0.5) * 12, py + 5 + r() * 6); bx2.lineTo(px + (r() - 0.5) * 12, py - 5 - r() * 6); bx2.closePath(); bx2.fill(); }
      const lac = texture(bit, (cx) => { const gg = cx.createLinearGradient(0, b.y0, 0, b.y1); gg.addColorStop(0, '#b8402c'); gg.addColorStop(1, '#7a2418'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S); for (let yy = b.y0 + 3; yy < b.y1; yy += 8) for (let xx = b.x0 + 3; xx < b.x1; xx += 8) { cx.fillStyle = '#e8b84a'; cx.beginPath(); cx.arc(xx, yy, 1.7, 0, 7); cx.fill(); }
        cx.strokeStyle = 'rgba(30,8,4,.85)'; cx.lineWidth = 1.2; for (let i = 0; i < 6; i++) { let px = cx0 + (i % 2 ? 1 : -1) * b.w * (0.18 + r() * 0.08), py = b.y0 + r() * b.h; cx.beginPath(); cx.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (i % 2 ? 1 : -1) * (4 + r() * 8); py += (r() - 0.5) * 12; cx.lineTo(px, py); } cx.stroke(); } });
      x.save(); x.shadowColor = 'rgba(40,10,5,.55)'; x.shadowBlur = 4; x.shadowOffsetY = 2; x.drawImage(lac, 0, 0); x.restore(); edge(x, bit, 'rgba(40,10,5,.9)', 1.2); };
    door(L); door(R);
    // 木片：從門裡往外飛
    for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, life = (r() + t * 0.6) % 1, d = 26 + life * 100, px = cx0 + Math.cos(a) * d, py = cy0 + Math.sin(a) * d * 0.8 - life * 10; x.save(); x.translate(px, py); x.rotate(t * 5 + i * 1.3); x.fillStyle = `rgba(${130 + r() * 40},${50 + r() * 20},30,${1 - life * 0.7})`; x.fillRect(-6, -1.6, 12, 3.2); x.fillStyle = `rgba(232,184,74,${0.8 * (1 - life)})`; x.fillRect(-1, -1, 2, 2); x.restore(); }
    // 馬：往前衝出來
    const k = 1.07 + Math.sin(t * 8) * 0.01, mm = mk(), mx2 = mm.getContext('2d'); mx2.translate(cx0, cy0); mx2.scale(k, k); mx2.translate(-cx0, -cy0); mx2.drawImage(ma, 0, Math.sin(t * 8) * 1.2);
    x.lineCap = 'round'; for (let i = 0; i < 8; i++) { const yy = b.y0 + b.h * (0.3 + i * 0.08), len = 14 + r() * 22, xx = cx0 + (i % 2 ? 1 : -1) * (b.w * 0.2); x.strokeStyle = `rgba(40,30,20,${0.25 + r() * 0.2})`; x.lineWidth = 1.6; x.beginPath(); x.moveTo(xx + (i % 2 ? len : -len), yy); x.lineTo(xx, yy); x.stroke(); }
    halo(x, mm, 'rgba(255,240,200,.7)', 8, 1);
    ink(x, mm, seed);
  };
  // 立四極：「斷鼇足以立四極」（《淮南子·覽冥訓》）——天上幾塊五色石把破處補上，四根鼇足化成的天柱撐在四方；字描金立在正中
  ART.GONG = (x, g, t, seed) => {
    const r = rngOf('極' + seed), b = g.bb, gy = S - IN - 28;
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, gy); sk.addColorStop(0, '#0e1430'); sk.addColorStop(1, '#2c2452'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      starsBg(x, 40, seed, t, IN, gy);
      // 五色石：青赤黃白黑
      [['80,180,170', IN + 40, IN + 30], ['220,80,60', S / 2 - 6, IN + 18], ['240,200,90', S - IN - 44, IN + 36], ['235,235,240', IN + 76, IN + 56], ['70,60,90', S - IN - 82, IN + 60]].forEach(([c, px, py], i) => { const pulse = 0.7 + 0.3 * Math.sin(t * 2 + i); glow(x, px, py, 22, c, 0.55 * pulse); x.fillStyle = `rgb(${c})`; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + i, rr = 7 + (k % 2) * 3; x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } x.closePath(); x.fill(); x.strokeStyle = 'rgba(255,240,200,.6)'; x.lineWidth = 1; x.stroke(); });
      x.fillStyle = '#1a1428'; x.fillRect(0, gy, S, S);
      // 四根天柱：前兩根大、後兩根小，一節一節像鼇足
      const pillar = (px, w, top, k) => { const pg = x.createLinearGradient(px - w / 2, 0, px + w / 2, 0); pg.addColorStop(0, '#3a4a40'); pg.addColorStop(0.5, '#7a8a72'); pg.addColorStop(1, '#2e3a32'); x.fillStyle = pg; x.fillRect(px - w / 2, top, w, gy - top + 4); x.strokeStyle = `rgba(20,30,24,${0.6 * k})`; x.lineWidth = 1.2; for (let yy = top + 8; yy < gy; yy += 10 * k + 4) { x.beginPath(); x.ellipse(px, yy, w / 2, 2.5 * k, 0, 0, Math.PI); x.stroke(); } x.fillStyle = '#4a5a50'; x.beginPath(); x.ellipse(px, top, w / 2 + 2, 3 * k, 0, 0, 7); x.fill(); glow(x, px, top, 14 * k, '255,230,170', 0.4); };
      pillar(IN + 50, 9, IN + 70, 0.7); pillar(S - IN - 50, 9, IN + 70, 0.7); pillar(IN + 14, 16, IN + 6, 1); pillar(S - IN - 14, 16, IN + 6, 1);
    });
    const gold = x.createLinearGradient(b.x0, b.y0, b.x1, b.y1); gold.addColorStop(0, '#fff0b8'); gold.addColorStop(0.45, '#e8b84a'); gold.addColorStop(0.75, '#b8862a'); gold.addColorStop(1, '#f0c860');
    halo(x, g.c, 'rgba(255,210,120,.7)', 14, 1);
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 4; x.drawImage(fillMask(g.c, gold), 0, 0); x.restore(); bevel(x, g.c, 'rgba(255,250,220,.8)', 'rgba(110,70,10,.55)', 1.2);
  };
  // 擎天：一柱擎天——厚重的雲像一床被子從上壓下來，兩邊垂得比字還低，只有字頂著的地方被撐起一道拱；字頂碰到雲處漏出幾道金光裂縫、雲的下緣被字的光映亮，兩側掉下雲屑碎石；字是一根青銅的柱
  ART.MASTER = (x, g, t, seed) => {
    const r = rngOf('擎' + seed), b = g.bb;
    // 字的上緣輪廓（往外放寬一點），外側往下垂
    const top = new Float32Array(S); for (let xx = 0; xx < S; xx++) { top[xx] = 1e9; for (let yy = Math.floor(b.y0); yy < b.y1; yy++) if (g.alpha[yy * S + xx] > 60) { top[xx] = yy; break; } }
    const env = new Float32Array(S), sideY = b.y0 + b.h * 0.62; for (let xx = 0; xx < S; xx++) { let m = 1e9; for (let d = -14; d <= 14; d++) { const q = xx + d; if (q >= 0 && q < S) m = Math.min(m, top[q] + Math.abs(d) * 0.35); } const out = Math.max(0, Math.max(b.x0 - xx, xx - b.x1)); env[xx] = Math.min(sideY, (m < 1e8 ? m : b.y0 + out * 1.6 + 6) + out * 1.2) - 3 + Math.sin(xx * 0.15 + t) * 0.8; }
    const ceil = new Path2D(); ceil.moveTo(0, 0); ceil.lineTo(0, env[0]); for (let xx = 2; xx < S; xx += 2) ceil.lineTo(xx, env[xx]); ceil.lineTo(S, env[S - 1]); ceil.lineTo(S, 0); ceil.closePath();
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, '#3a3644'); sk.addColorStop(0.5, '#6a6070'); sk.addColorStop(1, '#a08a70'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      for (let k = 0; k < 9; k++) { const a = Math.PI * (0.18 + k * 0.08), L2 = 220; x.fillStyle = `rgba(255,236,190,${0.07 + (k % 2) * 0.05})`; x.beginPath(); x.moveTo(S / 2, b.y0 + 10); x.lineTo(S / 2 + Math.cos(a) * L2 - 9, b.y0 + 10 + Math.sin(a) * L2); x.lineTo(S / 2 + Math.cos(a) * L2 + 9, b.y0 + 10 + Math.sin(a) * L2); x.closePath(); x.fill(); }
      x.fillStyle = '#2a2632'; x.fillRect(0, S - IN - 16, S, 16);
    });
    const bronze = texture(g.c, (cx) => { const gg = cx.createLinearGradient(b.x0, 0, b.x1, 0); gg.addColorStop(0, '#6a4a22'); gg.addColorStop(0.45, '#c8a050'); gg.addColorStop(0.55, '#e8c878'); gg.addColorStop(1, '#5a3e1c'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S); for (let i = 0; i < 60; i++) { cx.fillStyle = `rgba(60,110,90,${0.2 + r() * 0.25})`; cx.beginPath(); cx.arc(b.x0 + r() * b.w, b.y0 + r() * b.h, 1.5 + r() * 4, 0, 7); cx.fill(); } });
    halo(x, g.c, 'rgba(255,220,150,.55)', 12, 1);
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 5; x.drawImage(bronze, 0, 0); x.restore(); bevel(x, g.c, 'rgba(255,240,200,.7)', 'rgba(40,24,8,.55)', 1.3);
    // 壓下來的雲：畫在字前面，下緣照字頂的拱
    field(x, () => { x.save(); x.clip(ceil); const cg = x.createLinearGradient(0, IN, 0, sideY); cg.addColorStop(0, '#1e1c26'); cg.addColorStop(1, '#3a3646'); x.fillStyle = cg; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 60; i++) { const px = r() * S + Math.sin(t * 0.4 + i) * 4, py = IN + r() * (sideY - IN), rr = 10 + r() * 18; glow(x, px, py, rr, r() < 0.5 ? '80,76,96' : '30,28,40', 0.55); }
      x.restore();
      x.strokeStyle = 'rgba(255,214,140,.75)'; x.lineWidth = 2.2; x.shadowColor = 'rgba(255,200,120,.9)'; x.shadowBlur = 8; x.beginPath(); for (let xx = Math.floor(b.x0 - 20); xx < b.x1 + 20; xx += 2) { const yy = env[xx]; xx === Math.floor(b.x0 - 20) ? x.moveTo(xx, yy) : x.lineTo(xx, yy); } x.stroke(); x.shadowBlur = 0;   // 雲的下緣被字的光映亮
      for (let k = 0; k < 6; k++) { let px = b.x0 + b.w * (0.12 + k * 0.15), py = env[Math.round(px)] - 1, f = 0.6 + 0.4 * Math.sin(t * 3 + k); x.strokeStyle = `rgba(255,226,160,${0.85 * f})`; x.lineWidth = 1.4; x.shadowColor = 'rgba(255,210,130,.9)'; x.shadowBlur = 6; x.beginPath(); x.moveTo(px, py); for (let q = 0; q < 4; q++) { px += (r() - 0.5) * 10; py -= 6 + r() * 8; x.lineTo(px, py); } x.stroke(); x.shadowBlur = 0; }   // 漏光的裂縫
      for (let i = 0; i < 10; i++) { const side = i % 2 ? 1 : -1, life = (r() + t * 0.5) % 1, px = (side < 0 ? b.x0 - 14 - r() * 30 : b.x1 + 14 + r() * 30), py = sideY + life * 60; x.fillStyle = `rgba(60,56,70,${1 - life})`; x.beginPath(); x.ellipse(px, py, 2 + r() * 3, 1.6 + r() * 2, r() * 3, 0, 7); x.fill(); } });
  };
  // 還願：雪停了的清晨——淡粉金的天、遠山覆雪，遠處山頭一隻玄武臥著很久沒有動，一座小亭；雪地上一串腳印沿著辶走進字裡；字被晨光從右上照著
  ART.REDEEM = (x, g, t, seed) => {
    const r = rngOf('還' + seed), b = g.bb, gy = S - IN - 40, lx = S - IN - 20, ly = IN + 10;
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, gy); sk.addColorStop(0, '#b8c6e0'); sk.addColorStop(0.7, '#f2d8c8'); sk.addColorStop(1, '#f8e6c8'); x.fillStyle = sk; x.fillRect(0, 0, S, gy);
      glow(x, lx, ly + 20, 90, '255,226,180', 0.6);
      x.fillStyle = '#dfe6f0'; x.beginPath(); x.moveTo(0, gy); [[IN + 10, gy - 30], [IN + 60, gy - 52], [IN + 110, gy - 34], [S / 2 + 30, gy - 48], [S - IN - 40, gy - 30], [S, gy - 40]].forEach(([px, py]) => x.lineTo(px, py)); x.lineTo(S, gy); x.closePath(); x.fill();
      x.fillStyle = 'rgba(120,130,150,.6)'; x.beginPath(); x.ellipse(IN + 58, gy - 53, 9, 5, 0, Math.PI, Math.PI * 2); x.fill(); x.beginPath(); x.ellipse(IN + 69, gy - 52, 3, 2.2, 0, 0, 7); x.fill();   // 玄武臥在山頭
      x.fillStyle = 'rgba(110,100,110,.7)'; const px0 = S - IN - 46, py0 = gy - 34; x.fillRect(px0 - 1, py0 - 8, 2, 8); x.fillRect(px0 + 7, py0 - 8, 2, 8); x.beginPath(); x.moveTo(px0 - 6, py0 - 8); x.quadraticCurveTo(px0 + 4, py0 - 16, px0 + 14, py0 - 8); x.closePath(); x.fill();   // 小亭
      const sn = x.createLinearGradient(0, gy, 0, S); sn.addColorStop(0, '#f6f4f2'); sn.addColorStop(1, '#dfe2ea'); x.fillStyle = sn; x.fillRect(0, gy, S, S);
      for (let i = 0; i < 9; i++) { const u = i / 8, px = IN + 10 + u * (b.x0 + b.w * 0.25 - IN - 10), py = S - IN - 8 - u * 18 + (i % 2 ? -4 : 3); x.fillStyle = `rgba(120,130,150,${0.35 + u * 0.3})`; x.beginPath(); x.ellipse(px, py, 3.2, 1.8, -0.3, 0, 7); x.fill(); }
    });
    litInk(x, g.c, seed, lx, ly, 260, '#7a3a2a', '#4a2a24', '255,200,150', 0.8);
  };

  // ── 第六批：天地、隱藏 ──
  // 普通日常的（魚譜、物候、觀星、泣珠、飛蝗、雷擊）照前幾批鋪在紙上、不加背景；圖南、扶搖、服了是大成就，畫滿
  const left = (g, f) => splitBy(g, (o) => o.cx < g.bb.x0 + g.bb.w * f);
  const above = (g, f) => splitBy(g, (o) => o.cy < g.bb.y0 + g.bb.h * f);
  const rgba = (c, a) => `rgba(${c},${a})`;
  const bbOf = (m) => { const a = m.getContext('2d').getImageData(0, 0, S, S).data; let x0 = S, y0 = S, x1 = 0, y1 = 0, sx = 0, sy = 0, n = 0, tx = 0, ty = S; for (let i = 0; i < S * S; i++) if (a[i * 4 + 3] > 110) { const px = i % S, py = (i / S) | 0; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); sx += px; sy += py; n++; if (py < ty) { ty = py; tx = px; } } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: sx / (n || 1), cy: sy / (n || 1), tx, ty }; };
  // 一根羽：羽片照 base→tip 漸層，中間一道羽軸
  const quill = (x, px, py, ang, len, wid, base, tip, a, line, rachis, barb, bend = 0) => { x.save(); x.translate(px, py); x.rotate(ang);
    const gr = x.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, rgba(base, a)); gr.addColorStop(1, rgba(tip, a)); x.fillStyle = gr;
    const f = new Path2D(); f.moveTo(0, -wid * 0.42); f.quadraticCurveTo(len * 0.55, -wid * 0.62 + bend, len, -wid * 0.04 + bend * 1.6); f.quadraticCurveTo(len * 0.96, wid * 0.22 + bend * 1.6, len * 0.88, wid * 0.3 + bend * 1.4); f.quadraticCurveTo(len * 0.5, wid * 0.6 + bend, 0, wid * 0.42); f.closePath(); x.fill(f);
    if (barb) { x.save(); x.clip(f); x.strokeStyle = rgba(barb, a * 0.4); x.lineWidth = 0.55; for (let u = 0.08; u < 0.95; u += 0.055) { const cy = bend * 1.6 * u * u; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(len * u, cy); x.lineTo(len * u + wid * 0.32, cy + sd * wid * 0.55); x.stroke(); } } x.restore(); }
    if (line) { x.strokeStyle = rgba(line, a * 0.6); x.lineWidth = 0.7; x.stroke(f); }
    if (rachis) { x.strokeStyle = rgba(rachis, a * 0.7); x.lineWidth = 0.8; x.beginPath(); x.moveTo(len * 0.02, 0); x.quadraticCurveTo(len * 0.5, -wid * 0.08 + bend * 0.5, len * 0.9, bend * 1.3); x.stroke(); }
    x.restore(); };
  // 一扇鳥翼：翼根在 (rx, ry)，d 是左右；初級飛羽在腕上張開、次級飛羽沿著臂往下垂、覆羽蓋在根上
  const wing = (x, rx, ry, d, span, h, flap, st) => {
    x.save(); x.translate(rx, ry); x.scale(d, 1); x.rotate(-0.08 - flap * 0.2 + (st.tilt || 0));
    const wx = span * 0.44, wy = -h * 0.62;
    for (let i = 0; i < 9; i++) { const u = i / 8, len = span * (0.6 - u * 0.2); quill(x, wx - u * span * 0.06, wy + u * h * 0.12, -0.8 + u * 1.45, len, len * 0.2, st.base, st.tip, st.a, st.line, st.rachis, st.barb); }
    for (let i = 0; i < 11; i++) { const u = i / 10, len = h * (0.85 - u * 0.2); quill(x, 6 + (wx - 6) * u * 0.92, -4 + wy * u * 0.92 - Math.sin(u * Math.PI) * h * 0.06, 1.45 - u * 0.75, len, len * 0.26, st.base, st.tip, st.a, st.line, st.rachis, st.barb); }
    for (let i = 0; i < 12; i++) { const u = i / 11, len = h * (0.42 - u * 0.12); quill(x, 4 + (wx + span * 0.04 - 4) * u, -6 + (wy - 2) * u, 1.2 - u * 0.9, len, len * 0.42, st.cov || st.base, st.base, st.a, st.line, null, st.barb); }
    x.strokeStyle = rgba(st.edge || st.base, st.a); x.lineWidth = Math.max(2, h * 0.08); x.lineCap = 'round'; x.beginPath(); x.moveTo(0, -4); x.quadraticCurveTo(wx * 0.5, wy * 0.95 - h * 0.08, wx + span * 0.05, wy - 2); x.stroke();
    x.restore();
  };
  const crescent = (x, cx, cy, R, color) => { const c = mk(), cx2 = c.getContext('2d'); cx2.fillStyle = color; cx2.beginPath(); cx2.arc(cx, cy, R, 0, 7); cx2.fill(); cx2.globalCompositeOperation = 'destination-out'; cx2.beginPath(); cx2.arc(cx + R * 0.5, cy - R * 0.22, R * 0.9, 0, 7); cx2.fill(); x.drawImage(c, 0, 0); };
  const pearlDot = (x, px, py, rr, a = 1) => {
    x.fillStyle = `rgba(90,80,70,${0.22 * a})`; x.beginPath(); x.ellipse(px + rr * 0.25, py + rr * 0.9, rr * 0.9, rr * 0.3, 0, 0, 7); x.fill();
    const pg = x.createRadialGradient(px - rr * 0.35, py - rr * 0.4, rr * 0.1, px, py, rr); pg.addColorStop(0, `rgba(255,255,255,${a})`); pg.addColorStop(0.45, `rgba(238,232,240,${a})`); pg.addColorStop(0.8, `rgba(206,214,226,${a})`); pg.addColorStop(1, `rgba(150,150,172,${a})`);
    x.fillStyle = pg; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill(); x.strokeStyle = `rgba(90,90,112,${0.55 * a})`; x.lineWidth = 0.8; x.stroke();
    x.fillStyle = `rgba(240,200,214,${0.35 * a})`; x.beginPath(); x.arc(px + rr * 0.35, py + rr * 0.4, rr * 0.45, 0, 7); x.fill();
    x.fillStyle = `rgba(255,255,255,${0.95 * a})`; x.beginPath(); x.arc(px - rr * 0.38, py - rr * 0.42, rr * 0.22, 0, 7); x.fill(); };
  const sparkle = (x, px, py, rr, color) => { x.fillStyle = color; x.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, q = k % 2 ? rr * 0.22 : rr; x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } x.closePath(); x.fill(); };
  const inside = (m, n, seed) => { const a = m.getContext('2d').getImageData(0, 0, S, S).data, r = rngOf('點' + seed), out = []; let guard = 0; while (out.length < n && guard++ < 20000) { const px = (r() * S) | 0, py = (r() * S) | 0; let ok = true; for (const [dx, dy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (a[((py + dy) * S + px + dx) * 4 + 3] < 200) ok = false; if (ok && out.every(([qx, qy]) => Math.hypot(qx - px, qy - py) > 22)) out.push([px, py]); } return out; };

  // 山海魚譜：文鰩「狀如鯉魚，魚身而鳥翼，蒼文而白首赤喙……以夜飛」（〈西山經〉）——字從水裡躍起，背後張一對淡墨帶蒼的鳥翼（右邊那扇略高，像斜斜滑翔）；魚旁蒼文白首、喙點一點朱；右上一彎細月；水面濺起一圈水花、漣漪盪開
  ART.FISHLOG = (x, g, t, seed) => {
    const r = rngOf('鰩' + seed), b = g.bb, wl = b.y1 + 16, { rad: yu, rest } = left(g, 0.45), ub = bbOf(yu), flap = Math.sin(t * 4) * 0.5 + 0.5, wy = b.y0 + b.h * 0.42;
    const WING = { base: '84,124,134', tip: '168,198,204', cov: '112,150,158', a: 0.46, rachis: '56,84,94', edge: '76,112,124', barb: '52,82,92', tilt: 0.12 };
    field(x, () => {
      glow(x, S - IN - 22, IN + 22, 24, '210,218,232', 0.35); crescent(x, S - IN - 22, IN + 22, 11, 'rgba(96,108,132,.55)');
      wing(x, S / 2 - 12, wy + 2, -1, 88, 42, flap, WING);
      wing(x, S / 2 + 12, wy - 2, 1, 92, 44, Math.min(1, flap + 0.15), { ...WING, tilt: 0.04 });
      for (let k = 0; k < 3; k++) { const e = ((t * 0.5 + k / 3) % 1); x.strokeStyle = `rgba(60,96,118,${0.42 * (1 - e)})`; x.lineWidth = 1.1; x.beginPath(); x.ellipse(S / 2, wl, 22 + e * 70, 3 + e * 6, 0, 0, 7); x.stroke(); }
      x.strokeStyle = 'rgba(60,96,118,.3)'; x.lineWidth = 1; for (let i = 0; i < 6; i++) { const y0 = wl + 8 + i * 4, x0 = IN + 16 + r() * 150, w = 16 + r() * 34, o = Math.sin(t * 1.2 + i) * 3; x.beginPath(); x.moveTo(x0 + o, y0); x.quadraticCurveTo(x0 + w / 2 + o, y0 - 2, x0 + w + o, y0); x.stroke(); }
      for (let i = 0; i < 12; i++) { const life = (r() + t * 0.8) % 1, a0 = -Math.PI / 2 + (r() - 0.5) * 2.2, v = 14 + r() * 16, px = S / 2 + (r() - 0.5) * 40 + Math.cos(a0) * v * life, py = wl + Math.sin(a0) * v * life + life * life * 26; if (py > wl + 2) continue; x.fillStyle = `rgba(60,100,124,${0.75 * (1 - life)})`; x.beginPath(); x.ellipse(px, py, 1.2, 2, 0, 0, 7); x.fill(); }
      for (let i = 0; i < 7; i++) { const life = (r() + t * 0.7) % 1, px = b.x0 + 12 + r() * (b.w - 24), py = b.y1 - 4 + life * (wl - b.y1 + 2); x.fillStyle = `rgba(60,100,124,${0.7 * (1 - life)})`; x.beginPath(); x.ellipse(px, py, 1.3, 2.3, 0, 0, 7); x.fill(); }
    });
    halo(x, g.c, 'rgba(244,238,222,.95)', 5, 2);
    const body = texture(yu, (cx) => { const gg = cx.createLinearGradient(0, ub.y0, 0, ub.y1); gg.addColorStop(0, '#f6f4ec'); gg.addColorStop(0.24, '#e4e8e2'); gg.addColorStop(0.34, '#6f9ea0'); gg.addColorStop(1, '#2f5d68'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S);
      cx.strokeStyle = 'rgba(20,52,58,.55)'; cx.lineWidth = 1.1; for (let i = 0; i < 18; i++) { const yy = ub.y0 + ub.h * 0.36 + i * 5.2; cx.beginPath(); for (let xx = ub.x0 - 4; xx < ub.x1 + 4; xx += 3) cx.lineTo(xx, yy + Math.sin(xx * 0.28 + i * 1.3) * 2.2); cx.stroke(); } });
    x.save(); x.shadowColor = 'rgba(28,26,23,.45)'; x.shadowBlur = 2.4; x.drawImage(body, 0, 0); x.restore(); edge(x, yu, 'rgba(28,40,44,.8)', 1.2);
    x.fillStyle = '#c0392b'; x.beginPath(); x.arc(ub.tx + 1, ub.ty + 2.5, 3.6, 0, 7); x.fill(); x.fillStyle = 'rgba(255,220,200,.8)'; x.beginPath(); x.arc(ub.tx, ub.ty + 1.4, 1.1, 0, 7); x.fill();
    ink(x, rest, seed);
  };
  // 七十二候：一圈曆輪——七十二格照四季上色（春青、夏赤、秋黃、冬白），二十四節氣的格長一點，一根晷針慢慢走；四角是四季的物候：桃花、荷、楓葉、雪花
  ART.WUHOU = (x, g, t, seed) => {
    const R1 = 92, R2 = 108, cx0 = S / 2, cy0 = S / 2;
    field(x, () => {
      const cols = ['126,176,90', '208,110,70', '214,170,70', '150,170,200'];
      for (let i = 0; i < 72; i++) { const a0 = i / 72 * Math.PI * 2 - Math.PI / 2, a1 = (i + 0.82) / 72 * Math.PI * 2 - Math.PI / 2, c = cols[Math.floor(i / 18)], term = i % 3 === 0, ro = term ? R2 + 4 : R2; x.fillStyle = `rgba(${c},${term ? 0.92 : 0.62})`; x.beginPath(); x.arc(cx0, cy0, ro, a0, a1); x.arc(cx0, cy0, R1, a1, a0, true); x.closePath(); x.fill(); }
      x.strokeStyle = 'rgba(90,70,45,.5)'; x.lineWidth = 1; x.beginPath(); x.arc(cx0, cy0, R1 - 3, 0, 7); x.stroke();
      const a = t * 0.25 - Math.PI / 2; x.strokeStyle = 'rgba(60,40,20,.7)'; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx0 + Math.cos(a) * (R1 - 10), cy0 + Math.sin(a) * (R1 - 10)); x.lineTo(cx0 + Math.cos(a) * (R2 + 8), cy0 + Math.sin(a) * (R2 + 8)); x.stroke();
      const bloom = (px, py) => { for (let k = 0; k < 5; k++) { const aa = k / 5 * Math.PI * 2 + t * 0.2; x.fillStyle = '#f2a0b0'; x.beginPath(); x.ellipse(px + Math.cos(aa) * 4, py + Math.sin(aa) * 4, 3.4, 2.2, aa, 0, 7); x.fill(); } x.fillStyle = '#e8c050'; x.beginPath(); x.arc(px, py, 1.6, 0, 7); x.fill(); };
      const lotus = (px, py) => { x.fillStyle = '#4e8a5a'; x.beginPath(); x.ellipse(px, py + 3, 9, 3, 0, 0, 7); x.fill(); x.fillStyle = '#e88aa0'; for (const d of [-4, 0, 4]) { x.beginPath(); x.ellipse(px + d, py - 2, 2.4, 5.4, d * 0.1, 0, 7); x.fill(); } };
      const maple = (px, py) => { x.save(); x.translate(px, py); x.rotate(Math.sin(t) * 0.2); x.fillStyle = '#c8502a'; x.beginPath(); for (let k = 0; k < 10; k++) { const aa = k / 10 * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? 3 : 8; x.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } x.closePath(); x.fill(); x.restore(); };
      const flake = (px, py) => { x.strokeStyle = '#7a9ac8'; x.lineWidth = 1.4; for (let k = 0; k < 3; k++) { const aa = k / 3 * Math.PI; x.beginPath(); x.moveTo(px - Math.cos(aa) * 7, py - Math.sin(aa) * 7); x.lineTo(px + Math.cos(aa) * 7, py + Math.sin(aa) * 7); x.stroke(); } };
      bloom(IN + 14, IN + 14); lotus(S - IN - 14, IN + 16); maple(S - IN - 14, S - IN - 14); flake(IN + 14, S - IN - 14);
    });
    ink(x, g.c, seed);
  };
  // 二十八宿：紙上一幅墨線的圓星圖——內外兩規、二十八道經線分出二十八宿，每宿幾顆星連成形，星點照敦煌星圖的三家（朱、墨、黃）；外圈四段淡淡照四象（東青、南朱、西白、北玄）；字是靛墨，裡頭閃著幾點金星
  ART.XIU = (x, g, t, seed) => {
    const r = rngOf('宿' + seed), cx0 = S / 2, cy0 = S / 2, R0 = 108, R1 = 96, R2 = 72;
    field(x, () => {
      [['70,150,130', 0], ['196,74,52', 1], ['150,146,136', 2], ['44,44,58', 3]].forEach(([c, q]) => { const a0 = -Math.PI / 4 + q * Math.PI / 2, a1 = a0 + Math.PI / 2; x.strokeStyle = rgba(c, 0.4); x.lineWidth = 8; x.beginPath(); x.arc(cx0, cy0, (R0 + R1) / 2, a0 + 0.03, a1 - 0.03); x.stroke(); });
      x.strokeStyle = 'rgba(60,48,36,.55)'; x.lineWidth = 1; for (const rr of [R0, R1, R2]) { x.beginPath(); x.arc(cx0, cy0, rr, 0, 7); x.stroke(); }
      const dots = ['180,52,42', '40,36,32', '196,150,48'];
      for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; x.strokeStyle = 'rgba(60,48,36,.3)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(cx0 + Math.cos(a) * R2, cy0 + Math.sin(a) * R2); x.lineTo(cx0 + Math.cos(a) * R1, cy0 + Math.sin(a) * R1); x.stroke();
        const am = a + Math.PI / 28, n = 2 + Math.floor(r() * 4), pts = []; for (let k = 0; k < n; k++) { const aa = am + (r() - 0.5) * 0.15, rr = R2 + 5 + r() * (R1 - R2 - 10); pts.push([cx0 + Math.cos(aa) * rr, cy0 + Math.sin(aa) * rr]); }
        x.strokeStyle = 'rgba(60,48,36,.45)'; x.lineWidth = 0.7; x.beginPath(); pts.forEach(([px, py], k) => (k ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke();
        const c = dots[i % 3]; pts.forEach(([px, py], k) => { const tw = 1 + 0.25 * Math.sin(t * 2 + i + k); x.fillStyle = rgba(c, 0.95); x.beginPath(); x.arc(px, py, 1.7 * tw, 0, 7); x.fill(); }); }
    });
    ink(x, g.c, seed, '#1e2846');
    inside(g.c, 6, seed).forEach(([px, py], i) => { const tw = 0.7 + 0.3 * Math.sin(t * 2.4 + i * 1.7); glow(x, px, py, 7 * tw, '255,214,120', 0.55); sparkle(x, px, py, 5.5 * tw, '#f6d47a'); });
  };
  // 圖南：「北冥有魚，其名為鯤。鯤之大，不知其幾千里也」——不畫鯤的形，只畫牠有多大：北冥的夜，極光一幕幕掛在天上；整片海底沉著一大團看不見邊的黑影，影上隱約一片片極大的鱗；海面被牠頂得一圈圈盪開、大得出了框；遠處一葉孤帆、幾隻海鳥，才看得出這一片有多大。字浮在海上，被極光照成銀綠
  ART.TUNAN = (x, g, t, seed) => {
    const r = rngOf('鯤' + seed), b = g.bb, { rad: yu } = left(g, 0.45), hz = 96, cy = 186;
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, hz); sk.addColorStop(0, '#02050d'); sk.addColorStop(0.6, '#081a2c'); sk.addColorStop(1, '#173a50'); x.fillStyle = sk; x.fillRect(0, 0, S, hz);
      starsBg(x, 50, seed, t, IN, hz - 14);
      x.save(); x.globalCompositeOperation = 'lighter';
      [['90,255,176', 52, 10, 1.3], ['70,210,255', 68, 8, 1], ['170,110,255', 38, 6, 0.7]].forEach(([col, base, amp, k0], k) => { for (let px = IN; px < S - IN; px += 1.5) { const yc = base + Math.sin(px * 0.022 + k * 2 + t * 0.35) * amp + Math.sin(px * 0.061 + k + t * 0.6) * 4, hh = 30 + Math.sin(px * 0.05 + k * 3 + t * 0.5) * 10, a = (0.18 + 0.11 * Math.sin(px * 0.13 + t * 1.3 + k)) * k0;
        const gr = x.createLinearGradient(0, yc - hh, 0, yc + 6); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.82, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); x.fillStyle = gr; x.fillRect(px, yc - hh, 1.6, hh + 6); } });
      x.restore();
      const sea = x.createLinearGradient(0, hz, 0, S); sea.addColorStop(0, '#16384c'); sea.addColorStop(0.35, '#0a2232'); sea.addColorStop(1, '#03090f'); x.fillStyle = sea; x.fillRect(0, hz, S, S);
      x.save(); x.beginPath(); x.rect(0, hz, S, S); x.clip();
      // 海底的黑影：看不見邊，只覺得整片海底都是牠
      const sh = x.createRadialGradient(S / 2, cy + 10, 10, S / 2, cy + 10, 190); sh.addColorStop(0, 'rgba(0,3,8,.9)'); sh.addColorStop(0.55, 'rgba(0,3,8,.62)'); sh.addColorStop(1, 'rgba(0,3,8,0)'); x.fillStyle = sh; x.fillRect(0, hz, S, S);
      // 影上隱約一片片極大的鱗（照透視壓扁、越遠越淡）
      x.save(); x.translate(S / 2, cy); x.scale(1, 0.42); const sd = (t * 4) % 34;
      for (let row = -7; row < 6; row++) for (let col = -7; col <= 7; col++) { const sx2 = col * 34 + (row % 2 ? 17 : 0), sy2 = row * 30 + sd, dd = Math.hypot(sx2, sy2 * 1.4), a = 0.28 * Math.max(0, 1 - dd / 210); if (a < 0.01) continue; x.strokeStyle = `rgba(120,230,210,${a})`; x.lineWidth = 2.4; x.beginPath(); x.arc(sx2, sy2, 22, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); }
      x.restore();
      // 海面被頂得一圈圈盪開
      for (let k = 0; k < 7; k++) { const e = (t * 0.07 + k / 7) % 1, rr = 18 + e * 300; x.strokeStyle = `rgba(170,245,230,${0.42 * (1 - e)})`; x.lineWidth = 1 + (1 - e) * 1.2; x.beginPath(); x.ellipse(S / 2, cy, rr, rr * 0.2, 0, 0, 7); x.stroke(); }
      x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 30; i++) { const yy = hz + 2 + i * 3, w = 14 + r() * 44, px = r() * S; x.fillStyle = `rgba(90,255,190,${0.1 * (1 - i / 30)})`; x.fillRect(px + Math.sin(t + i) * 4, yy, w, 1.1); }
      x.restore();
      // 遠處一葉孤帆、幾隻海鳥
      const bx = IN + 34 + Math.sin(t * 0.4) * 1.5, by = hz + 5; x.fillStyle = '#02060c'; x.beginPath(); x.moveTo(bx - 5, by); x.lineTo(bx + 5, by); x.lineTo(bx + 3.5, by + 2); x.lineTo(bx - 3.5, by + 2); x.closePath(); x.fill(); x.beginPath(); x.moveTo(bx, by - 1); x.lineTo(bx, by - 10); x.lineTo(bx + 5, by - 2); x.closePath(); x.fill(); x.strokeStyle = 'rgba(150,240,220,.35)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(bx - 9, by + 3); x.lineTo(bx + 9, by + 3); x.stroke();
      x.strokeStyle = 'rgba(2,6,12,.85)'; x.lineWidth = 1; [[S - IN - 60, hz - 22], [S - IN - 50, hz - 27], [S - IN - 44, hz - 19]].forEach(([px, py], i) => { const f = Math.sin(t * 5 + i) * 1.2; x.beginPath(); x.moveTo(px - 3.5, py - 1 - f); x.quadraticCurveTo(px - 1.5, py - 1.5, px, py); x.quadraticCurveTo(px + 1.5, py - 1.5, px + 3.5, py - 1 - f); x.stroke(); });
    });
    halo(x, g.c, 'rgba(150,250,215,.65)', 14, 2);
    const silver = x.createLinearGradient(0, b.y0, 0, b.y1); silver.addColorStop(0, '#eefff6'); silver.addColorStop(0.5, '#c2dce2'); silver.addColorStop(1, '#88a8bc');
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 4; x.drawImage(fillMask(g.c, silver), 0, 0); x.restore();
    x.drawImage(texture(yu, (cx) => { for (let row = 0; row < 34; row++) for (let col = 0; col < 36; col++) { const sx2 = b.x0 - 6 + col * 5.6 + (row % 2) * 2.8, sy2 = b.y0 - 4 + row * 5; cx.strokeStyle = 'rgba(30,70,90,.3)'; cx.lineWidth = 0.8; cx.beginPath(); cx.arc(sx2, sy2, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); cx.stroke(); } }), 0, 0);
    edge(x, g.c, 'rgba(6,18,30,.9)', 1.2);
  };
  // 鵬的一對翼（不畫身）：翼根藏在字後，翼根窄、翼中寬，後緣一排次級飛羽的齒，腕外六根初級飛羽張成「指」、指尖往上翹；整對翼往上揚
  const pengWings = (c, cx, cy, k, flap, gap, lift, marks) => {
    c.save(); c.translate(cx, cy); c.fillStyle = '#000';
    for (const d of [-1, 1]) { c.save(); c.scale(d, 1); c.translate(gap, 0); c.scale(k, k); c.rotate(-lift - flap * 0.08);
      if (marks) { c.lineWidth = 1.1; c.strokeStyle = 'rgba(255,200,120,.3)'; for (const [x0, y0, x1, y1, n, rr] of [[2, 4, 74, -10, 9, 5], [8, 16, 82, 4, 9, 6]]) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, px = x0 + (x1 - x0) * u, py = y0 + (y1 - y0) * u; c.beginPath(); c.arc(px, py, rr, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke(); }
        c.strokeStyle = 'rgba(255,210,140,.35)'; c.lineWidth = 0.9; for (let i = 0; i < 6; i++) { const u = i / 5, a = -0.4 + u * 0.66 + flap * 0.03, len = 42 - Math.abs(u - 0.25) * 20; c.beginPath(); c.moveTo(77 + u * 9, -19 + u * 22); c.lineTo(77 + u * 9 + Math.cos(a) * len * 0.85, -19 + u * 22 + Math.sin(a) * len * 0.85); c.stroke(); }
        c.restore(); continue; }
      const W = new Path2D(); W.moveTo(-10, -12); W.bezierCurveTo(26, -21, 52, -25, 74, -23); W.lineTo(82, -17); W.lineTo(90, 6); W.bezierCurveTo(76, 23, 46, 31, 24, 27); W.bezierCurveTo(6, 25, -6, 19, -10, 14); W.closePath(); c.fill(W);
      for (let i = 0; i < 8; i++) { const u = i / 7, px = 16 + u * 66, py = 26 + Math.sin(u * Math.PI) * 4 - u * u * 14; c.beginPath(); c.ellipse(px, py, 5, 3.2, 0.25 + u * 0.5, 0, 7); c.fill(); }
      for (let i = 0; i < 6; i++) { const u = i / 5; quill(c, 77 + u * 9, -19 + u * 22, -0.4 + u * 0.66 + flap * 0.03, 42 - Math.abs(u - 0.25) * 20, 9, '0,0,0', '0,0,0', 1, null, null, null, -2.2); }
      c.restore(); }
    c.restore(); };
  // 扶搖：「怒而飛，其翼若垂天之雲……摶扶搖而上者九萬里」——字就是鵬，兩邊張開一對逆著日的巨翼（不畫鵬身），翼尖幾乎碰到框、翼緣透著金；日正在字後頭，光芒四射；腳下雲海捲成大渦（扶搖），雲頂鍍金
  ART.FUYAO = (x, g, t, seed) => {
    const r = rngOf('鵬' + seed), b = g.bb, sx0 = (b.x0 + b.x1) / 2, sy0 = b.y0 + b.h * 0.42, cy0 = S - IN - 20, flap = Math.sin(t * 1.4) * 0.5 + 0.5;
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, S); sk.addColorStop(0, '#0a1842'); sk.addColorStop(0.42, '#2e5694'); sk.addColorStop(0.78, '#d6a46a'); sk.addColorStop(1, '#f2d8a8'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      glow(x, sx0, sy0, 170, '255,214,140', 0.55); glow(x, sx0, sy0, 70, '255,246,220', 0.95);
      x.save(); x.globalCompositeOperation = 'lighter'; for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2 + t * 0.04, w = 0.022 + (k % 3) * 0.012; x.fillStyle = `rgba(255,214,140,${0.05 + (k % 2) * 0.05})`; x.beginPath(); x.moveTo(sx0, sy0); x.lineTo(sx0 + Math.cos(a - w) * 280, sy0 + Math.sin(a - w) * 280); x.lineTo(sx0 + Math.cos(a + w) * 280, sy0 + Math.sin(a + w) * 280); x.closePath(); x.fill(); } x.restore();
      for (let i = 0; i < 44; i++) { const px = r() * S, py = cy0 - 20 + r() * 44, rr = 14 + r() * 16; glow(x, px + Math.sin(t * 0.2 + i) * 3, py, rr, r() < 0.5 ? '255,236,200' : '214,222,240', 0.75); }
      x.save(); x.translate(S / 2, cy0); x.scale(1, 0.26);
      const basin = x.createRadialGradient(0, 0, 4, 0, 0, 124); basin.addColorStop(0, 'rgba(60,80,130,.8)'); basin.addColorStop(0.6, 'rgba(140,150,190,.35)'); basin.addColorStop(1, 'rgba(140,150,190,0)'); x.fillStyle = basin; x.beginPath(); x.arc(0, 0, 124, 0, 7); x.fill();
      for (let k = 0; k < 4; k++) for (let i = 0; i <= 50; i++) { const s2 = i / 50, a = k * Math.PI / 2 + s2 * Math.PI * 2.1 + t * 0.35, rr = 10 + s2 * 116; glow(x, Math.cos(a) * rr, Math.sin(a) * rr, 7 + s2 * 13, '255,246,226', 0.5 * (0.4 + s2 * 0.6)); }
      x.restore();
      for (let k = 0; k < 5; k++) { let prev = null; for (let i = 0; i <= 40; i++) { const s2 = i / 40, a = k * 1.26 + s2 * Math.PI * 1.6 + t * 0.9, rr = 10 + s2 * 50, px = S / 2 + Math.cos(a) * rr, py = cy0 - 6 - s2 * (cy0 - b.y1 + 4) + Math.sin(a) * rr * 0.22; if (prev) { x.strokeStyle = `rgba(255,250,236,${0.42 * (1 - s2) * (Math.sin(a) > 0 ? 1 : 0.45)})`; x.lineWidth = 3.4 * (1 - s2 * 0.7); x.lineCap = 'round'; x.beginPath(); x.moveTo(prev[0], prev[1]); x.lineTo(px, py); x.stroke(); } prev = [px, py]; } }
      const sil = mk(); pengWings(sil.getContext('2d'), sx0, sy0 + 4, 0.92, flap, b.w * 0.36, 0.3);
      x.save(); x.filter = 'blur(7px)'; x.globalCompositeOperation = 'lighter'; x.drawImage(fillMask(sil, 'rgba(255,190,90,.95)'), 0, 0); x.restore();
      x.drawImage(fillMask(sil, '#0b1020'), 0, 0);
      x.drawImage(texture(sil, (cx) => { const tg = cx.createLinearGradient(0, sy0 - 40, 0, sy0 + 30); tg.addColorStop(0, 'rgba(255,190,110,0)'); tg.addColorStop(1, 'rgba(255,190,110,.2)'); cx.fillStyle = tg; cx.fillRect(0, 0, S, S); pengWings(cx, sx0, sy0 + 4, 0.92, flap, b.w * 0.36, 0.3, true); }), 0, 0);
      edge(x, sil, 'rgba(255,206,120,.75)', 1.1);
    });
    halo(x, g.c, 'rgba(255,240,210,.85)', 10, 2);
    const plume = texture(g.c, (cx) => { const gg = cx.createLinearGradient(0, b.y0, 0, b.y1); gg.addColorStop(0, '#2c3a5c'); gg.addColorStop(1, '#121a2c'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S);
      for (let i = 0; i < 700; i++) { const px = b.x0 - 4 + r() * (b.w + 8), py = b.y0 - 4 + r() * (b.h + 8); cx.strokeStyle = `rgba(130,152,192,${0.1 + r() * 0.16})`; cx.lineWidth = 0.6; cx.beginPath(); cx.moveTo(px, py); cx.quadraticCurveTo(px - 1.2, py + 2.4, px - 3, py + 4); cx.stroke(); } });
    x.save(); x.shadowColor = 'rgba(10,14,30,.55)'; x.shadowBlur = 3; x.drawImage(plume, 0, 0); x.restore();
    const sh = mk(); sh.getContext('2d').drawImage(g.c, 0, 2.2); const rim = x.createLinearGradient(0, b.y0, 0, b.y1); rim.addColorStop(0, 'rgba(255,226,150,1)'); rim.addColorStop(1, 'rgba(255,200,110,.6)'); x.drawImage(fillMask(minus(g.c, sh), rim), 0, 0);
    edge(x, g.c, 'rgba(10,14,28,.6)', 1);
  };
  // 一筆：起筆圓、收筆尖，墨由濃到淡，尾端幾道飛白
  const brush = (x, px, py, ang, len, w, a, seed, curl = 0, col = '24,22,20') => {
    const r = rngOf('筆' + seed); x.save(); x.translate(px, py); x.rotate(ang);
    const P = new Path2D(), N = 18, top = [], bot = [];
    for (let i = 0; i <= N; i++) { const u = i / N, cx = u * len, cy = curl * u * u * len, ww = w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.92)), 0.55) * (1 - u * 0.45); top.push([cx, cy - ww / 2]); bot.push([cx, cy + ww / 2]); }
    P.moveTo(top[0][0], top[0][1]); top.forEach((q) => P.lineTo(q[0], q[1])); bot.reverse().forEach((q) => P.lineTo(q[0], q[1])); P.closePath();
    const gr = x.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.65, `rgba(${col},${a * 0.85})`); gr.addColorStop(1, `rgba(${col},${a * 0.3})`); x.fillStyle = gr; x.fill(P);
    x.save(); x.clip(P); for (let k = 0; k < 6; k++) { const off = (r() - 0.5) * w * 0.8, st = len * (0.35 + r() * 0.4); x.strokeStyle = `rgba(239,229,207,${0.3 + r() * 0.35})`; x.lineWidth = 0.6 + r() * 0.8; x.beginPath(); x.moveTo(st, off + curl * (st / len) ** 2 * len); x.lineTo(len, off * 1.3 + curl * len); x.stroke(); } x.restore();
    x.restore(); };
  // 一根羽（水墨）：外羽片窄、內羽片寬，墨由根往尖淡下去、邊上積一線濃墨，中間一道留白的羽軸、極淡的羽枝；curl 讓羽尖往下垂
  const inkFeather = (x, px, py, ang, len, wid, tone, curl = 0, soft = false) => {
    x.save(); x.translate(px, py); x.rotate(ang);
    const f = new Path2D(); f.moveTo(0, -wid * 0.16); f.bezierCurveTo(len * 0.3, -wid * 0.4, len * 0.74, -wid * 0.36 + curl * 0.6, len, curl); f.bezierCurveTo(len * 0.8, wid * 0.56 + curl * 0.7, len * 0.3, wid * 0.62, 0, wid * 0.2); f.closePath();
    const gr = x.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, `rgba(20,18,16,${tone})`); gr.addColorStop(0.65, `rgba(30,28,25,${tone * 0.82})`); gr.addColorStop(1, `rgba(46,43,40,${tone * 0.5})`);
    x.save(); x.shadowColor = `rgba(20,18,16,${tone * 0.35})`; x.shadowBlur = 1.6; x.fillStyle = gr; x.fill(f); x.restore();
    if (!soft) { x.strokeStyle = `rgba(10,9,8,${tone * 0.55})`; x.lineWidth = 0.8; x.stroke(f); }
    x.save(); x.clip(f); x.lineWidth = 0.45; x.strokeStyle = 'rgba(239,229,207,.13)'; for (let u = 0.14; u < 0.92; u += 0.06) { const sx2 = len * u, sy2 = curl * u * u; x.beginPath(); x.moveTo(sx2, sy2); x.lineTo(sx2 + wid * 0.5, sy2 + wid * 0.55); x.moveTo(sx2, sy2); x.lineTo(sx2 + wid * 0.36, sy2 - wid * 0.36); x.stroke(); } x.restore();
    x.strokeStyle = `rgba(239,229,207,${soft ? 0.22 : 0.5})`; x.lineWidth = 0.8; x.beginPath(); x.moveTo(len * 0.03, 0); x.quadraticCurveTo(len * 0.5, curl * 0.25 - wid * 0.05, len * 0.92, curl * 0.88); x.stroke();
    x.restore(); };
  // 水墨的一扇翼（照鵰的翼）：先一層淡墨鋪出翼形；初級飛羽七根從腕上張開成「指」、次級飛羽九根沿臂垂下、大覆羽一排疊在上頭、小覆羽一片濃墨小點，前緣一道濃墨的骨；每根濃淡不一
  const inkWing = (x, rx, ry, d, k, flap, seed) => {
    // 照鵰展翼翱翔的樣子：翼幾乎平伸、微微上反；臂從肩往外、肘微微前凸、到腕；內翼（近身）最寬，次級飛羽與三級飛羽往後垂；手上八根初級飛羽往外張開、略往後掠，外側幾根分成「指」
    const r = rngOf('翼' + seed); x.save(); x.translate(rx, ry); x.scale(d * k, k); x.rotate(-0.1 - flap * 0.07);
    const PL = [46, 56, 60, 58, 52, 46, 41, 37];
    for (let i = 0; i < 8; i++) { const u = i / 7; inkFeather(x, 64 + u * 8, -12 + u * 9, -0.16 + u * 0.92 + flap * 0.02, PL[i], 12 + u * 2, 0.6 + r() * 0.18, 2 + u * 2.5); }
    for (let i = 0; i < 4; i++) { const u = i / 3; inkFeather(x, -2 + u * 8, 4 + u * 1, 1.85 - u * 0.25, 44 - u * 2, 15, 0.45 + r() * 0.14, -1.5); }
    for (let i = 11; i >= 0; i--) { const u = i / 11; inkFeather(x, 6 + u * 60, 3 - u * 6, 1.55 - u * 0.4, 46 - u * 7, 15, 0.46 + r() * 0.16, 2); }
    for (let i = 11; i >= 0; i--) { const u = i / 11; inkFeather(x, 2 + u * 64, -4 - u * 6, 1.45 - u * 0.45, 24 - u * 5, 14, 0.68 + r() * 0.14, 1.2); }
    for (let i = 10; i >= 0; i--) { const u = i / 10; inkFeather(x, 0 + u * 64, -9 - u * 5, 1.3 - u * 0.45, 14 - u * 3, 11, 0.8 + r() * 0.12, 0.6); }
    for (let i = 0; i < 28; i++) { const u = i / 27, px = -2 + u * 68 + (r() - 0.5) * 3, py = -11 - Math.sin(u * Math.PI) * 4 - u * 2 + (r() - 0.5) * 2.5; x.fillStyle = `rgba(14,12,10,${0.7 + r() * 0.25})`; x.beginPath(); x.ellipse(px, py, 3.8 + r() * 1.4, 2.4, 0.2, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(14,12,10,.85)'; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(-4, -12); x.bezierCurveTo(20, -18, 44, -20, 66, -15); x.stroke();
    x.restore(); };
  // 一筆弧：照橢圓走、兩頭尖中間粗（淡墨的雲渦用）
  const arcBrush = (x, cx, cy, rx, ry, a0, a1, w, alpha, col = '30,30,36') => { const N = 48, top = [], bot = []; for (let i = 0; i <= N; i++) { const u = i / N, a = a0 + (a1 - a0) * u, ww = w * Math.pow(Math.sin(Math.PI * u), 0.7), nx = Math.cos(a), ny = Math.sin(a); top.push([cx + nx * (rx + ww / 2), cy + ny * (ry + ww * 0.18)]); bot.push([cx + nx * (rx - ww / 2), cy + ny * (ry - ww * 0.18)]); } x.beginPath(); top.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); bot.reverse().forEach((q) => x.lineTo(q[0], q[1])); x.closePath(); x.fillStyle = `rgba(${col},${alpha})`; x.fill(); };
  // 一根剪紙般的羽：沿一道微彎的羽軸長——根部是細細的羽管、往外張成羽片、到尖收成一個略圓的尖；外羽片窄、內羽片寬；濃墨的外框（根粗尖細），中間留白一道（兩頭尖、隨著羽彎），留白裡一層極淡的墨和一絲羽軸
  const cutFeather = (x, px, py, ang, len, wid, tone, bend = 0) => {
    const N = 30, cl = (u) => [u * len, bend * Math.pow(u, 1.6)], nrm = (u) => { const a = cl(Math.max(0, u - 0.002)), b2 = cl(Math.min(1, u + 0.002)), tx = b2[0] - a[0], ty = b2[1] - a[1], l = Math.hypot(tx, ty) || 1; return [-ty / l, tx / l]; };
    const W = (u) => (u < 0.3 ? wid * (0.28 + 0.72 * Math.sqrt(u / 0.3)) : u < 0.66 ? wid : wid * Math.pow(Math.max(0, (1 - u) / 0.34), 0.6));
    const path = (sc, u0, u1, off, env) => { const P = new Path2D(), top = [], bot = []; for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N, [cx, cy] = cl(u), [nx, ny] = nrm(u), e = env ? Math.pow(Math.sin(Math.PI * i / N), 0.5) : 1, w = W(u) * sc * e, o = W(u) * off; top.push([cx - nx * (w * 0.42 - o), cy - ny * (w * 0.42 - o)]); bot.push([cx + nx * (w * 0.58 + o), cy + ny * (w * 0.58 + o)]); } P.moveTo(top[0][0], top[0][1]); top.forEach((q) => P.lineTo(q[0], q[1])); bot.reverse().forEach((q) => P.lineTo(q[0], q[1])); P.closePath(); return P; };
    x.save(); x.translate(px, py); x.rotate(ang);
    const gr = x.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, `rgba(18,16,14,${tone})`); gr.addColorStop(1, `rgba(34,31,28,${tone * 0.86})`);
    x.save(); x.shadowColor = `rgba(20,18,16,${tone * 0.3})`; x.shadowBlur = 1.2; x.fillStyle = gr; x.fill(path(1, 0, 1, 0, false)); x.restore();
    const inner = path(0.52, 0.16, 0.94, 0.06, true); x.fillStyle = 'rgba(239,229,207,.88)'; x.fill(inner); x.fillStyle = `rgba(60,58,54,${tone * 0.13})`; x.fill(inner);
    x.strokeStyle = `rgba(30,28,25,${tone * 0.35})`; x.lineWidth = 0.6; x.beginPath(); for (let i = 0; i <= 20; i++) { const u = 0.18 + 0.7 * i / 20, [cx, cy] = cl(u), [nx, ny] = nrm(u), o = W(u) * 0.06; i ? x.lineTo(cx + nx * o, cy + ny * o) : x.moveTo(cx + nx * o, cy + ny * o); } x.stroke();
    x.restore(); };
  // 一扇翼（照剪紙鳥的樣子）：臂從肩往外往上揚，飛羽沿著臂一根根長出來——近肩的往下往外垂、短，越往腕越往上翹、越長，腕外那幾根最長；臂上一排短的覆羽；臂與肩是一道濃墨
  const fanWing = (x, sx, sy, d, k, flap, seed, armOnly) => {
    const r = rngOf('扇' + seed); x.save(); x.translate(sx, sy); x.scale(d * k, k); x.rotate(-flap * 0.05);
    const AX = Math.cos(-0.78), AY = Math.sin(-0.78), ARM = 60, N = 16;
    const at = (u) => [AX * ARM * u, AY * ARM * u];
    if (!armOnly) {
    for (let i = 0; i < N; i++) { const u = i / (N - 1), [bx, by] = at(u), a = 1.28 - u * 2.1, L = (46 + u * 50) * (u > 0.85 ? 1 - (u - 0.85) * 0.9 : 1); cutFeather(x, bx, by, a, L, 13, 0.8 + r() * 0.12, L * (0.07 + u * 0.04)); }
    for (let i = 0; i < 12; i++) { const u = i / 11 * 0.92, [bx, by] = at(u), a = 1.2 - u * 2.05; cutFeather(x, bx - AY * 2, by + AX * 2, a, 22 + u * 16, 12, 0.9, (22 + u * 16) * 0.08); }
    }
    x.save(); x.beginPath(); x.moveTo(-6, 8); x.lineTo(-5, -5); x.quadraticCurveTo(AX * ARM * 0.5 - 3, AY * ARM * 0.5 - 4, AX * ARM + 1, AY * ARM - 1); x.quadraticCurveTo(AX * ARM * 0.5 + 4, AY * ARM * 0.5 + 4, 6, 10); x.closePath(); x.fillStyle = 'rgba(18,16,14,.9)'; x.fill(); x.restore();
    x.restore(); };
  // 一把扇尾：羽往下放射開，中間的最長，上頭一排短的尾上覆羽
  const fanTail = (x, tx, ty, k, t) => {
    x.save(); x.translate(tx, ty); x.scale(k, k); const sp = 0.5 + Math.sin(t * 1.4) * 0.02;
    for (let i = 0; i < 11; i++) { const u = i / 10, a = Math.PI / 2 - sp + 2 * sp * u, L = 78 - Math.abs(u - 0.5) * 18; cutFeather(x, Math.cos(a) * 6, Math.sin(a) * 4, a, L, 14, 0.82, (u - 0.5) * 2 * L * 0.07); }
    for (let i = 0; i < 7; i++) { const u = i / 6, a = Math.PI / 2 - 0.5 + 1.0 * u; cutFeather(x, Math.cos(a) * 2, Math.sin(a) * 2, a, 28, 12, 0.9, (u - 0.5) * 2 * 2); }
    x.restore(); };
  // 扶搖（乙，水墨剪紙）：字就是鵬的身子（拉高一點，像鳥身），兩扇翼從肩上沿著臂一根根長出來、往上揚，底下一把扇尾；羽是濃墨外框、中間留白，像剪紙又像水墨；兩翼之間一輪朱紅的日；四角幾團淡墨的雲、底下兩邊風捲的雲（扶搖）
  ART.FUYAO_B = (x, g, t, seed) => {
    const r = rngOf('鵬乙' + seed), flap = Math.sin(t * 1.4) * 0.5 + 0.5, cx0 = S / 2, cyB = g.at[1];
    const tall = glyph(g.ch, 84, cx0, cyB), body = mk(), bc = body.getContext('2d'); bc.imageSmoothingQuality = 'high'; bc.translate(cx0, cyB); bc.scale(0.78, 1); bc.drawImage(tall.c, -cx0, -cyB); const bb = bbOf(body);
    // 接點：兩肩取字最外側的筆畫（字高三成上下找最外的那一點），尾取字底靠中間最低的那一點
    const A = body.getContext('2d').getImageData(0, 0, S, S).data, ink2 = (px, py) => A[(py * S + px) * 4 + 3] > 120;
    const side = (d) => { let best = null; for (let py = Math.round(bb.y0 + bb.h * 0.22); py <= Math.round(bb.y0 + bb.h * 0.42); py++) { for (let k = 0; k < bb.w / 2; k++) { const px = d < 0 ? bb.x0 + k : bb.x1 - k; if (ink2(px, py)) { if (!best || (d < 0 ? px < best[0] : px > best[0])) best = [px, py]; break; } } } return best || [d < 0 ? bb.x0 : bb.x1, bb.y0 + bb.h * 0.3]; };
    const L = side(-1), R = side(1); let T = [cx0, bb.y1]; { let by = -1; for (let px = Math.round(cx0 - 14); px <= cx0 + 14; px++) for (let py = bb.y1; py > bb.y0 + bb.h * 0.6; py--) if (ink2(px, py)) { if (py > by || (py === by && Math.abs(px - cx0) < Math.abs(T[0] - cx0))) { by = py; T = [px, py]; } break; } }
    const PL = [L[0] - 7, L[1] - 3], PR = [R[0] + 7, R[1] - 3], PT = [cx0, T[1] + 6];
    field(x, () => {
      const sk = x.createLinearGradient(0, IN, 0, S * 0.6); sk.addColorStop(0, 'rgba(56,66,84,.16)'); sk.addColorStop(1, 'rgba(56,66,84,0)'); x.fillStyle = sk; x.fillRect(0, 0, S, S);
      const sun = x.createRadialGradient(cx0, IN + 30, 3, cx0, IN + 30, 20); sun.addColorStop(0, 'rgba(206,64,40,.92)'); sun.addColorStop(0.85, 'rgba(196,58,38,.85)'); sun.addColorStop(1, 'rgba(196,58,38,0)'); x.fillStyle = sun; x.beginPath(); x.arc(cx0, IN + 30, 20, 0, 7); x.fill();
      for (const [px, py] of [[IN + 20, S - IN - 30], [S - IN - 20, S - IN - 30]]) for (let i = 0; i < 8; i++) glow(x, px + (r() - 0.5) * 40, py + (r() - 0.5) * 24, 14 + r() * 12, '50,54,64', 0.1);
      for (const d of [-1, 1]) [[16, 0.3, 5], [28, 0.22, 7]].forEach(([rx, al, w], k) => { const a0 = t * 0.5 * d + k * 1.4; arcBrush(x, cx0 + d * 84, S - IN - 24, rx, rx * 0.34, a0, a0 + Math.PI * 1.3, w, al); });
      fanTail(x, PT[0], PT[1], 0.84, t);
      fanWing(x, PL[0], PL[1], -1, 0.82, flap, seed + 'L'); fanWing(x, PR[0], PR[1], 1, 0.82, flap, seed + 'R');
    });
    halo(x, body, 'rgba(239,229,207,1)', 5, 2);
    // 接上：從字的筆畫拉一道濃墨到翼的臂與尾根（根粗、往外略收），臂在留白之後補畫，翼與尾就長在字上
    const bridge = (a, b2, w0, w1) => { const dx = b2[0] - a[0], dy = b2[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; x.beginPath(); x.moveTo(a[0] + nx * w0 / 2, a[1] + ny * w0 / 2); x.quadraticCurveTo((a[0] + b2[0]) / 2 + nx * w0 * 0.3, (a[1] + b2[1]) / 2 + ny * w0 * 0.3, b2[0] + nx * w1 / 2, b2[1] + ny * w1 / 2); x.lineTo(b2[0] - nx * w1 / 2, b2[1] - ny * w1 / 2); x.quadraticCurveTo((a[0] + b2[0]) / 2 - nx * w0 * 0.3, (a[1] + b2[1]) / 2 - ny * w0 * 0.3, a[0] - nx * w0 / 2, a[1] - ny * w0 / 2); x.closePath(); x.fillStyle = 'rgba(18,16,14,.92)'; x.fill(); x.beginPath(); x.arc(a[0], a[1], w0 / 2, 0, 7); x.fill(); };
    bridge([L[0] + 2, L[1]], PL, 7, 9); bridge([R[0] - 2, R[1]], PR, 7, 9); bridge([T[0], T[1] - 3], [PT[0], PT[1] + 4], 9, 18);
    fanWing(x, PL[0], PL[1], -1, 0.82, flap, seed + 'L', true); fanWing(x, PR[0], PR[1], 1, 0.82, flap, seed + 'R', true);
    ink(x, body, seed);
  };
  // 泣珠：鮫人「其眼泣則能出珠」（《博物志》）——字兩旁一滴一滴的淚往下落，落著落著化成珍珠，底下淡藍的浪紋邊已經攢了幾顆；王（玉）旁是珍珠母，朱是朱紅（珠＝玉＋朱）
  ART.PEARL = (x, g, t, seed) => {
    const r = rngOf('珠' + seed), b = g.bb, { rad: yu, rest: zhu } = left(g, 0.4), wl = S - IN - 22;
    field(x, () => {
      x.strokeStyle = 'rgba(70,110,140,.35)'; x.lineWidth = 1.2; for (let row = 0; row < 3; row++) { const yy = wl + 6 + row * 6; x.beginPath(); for (let xx = IN; xx <= S - IN; xx += 3) x.lineTo(xx, yy + Math.sin(xx * 0.12 + row * 1.6 + t * 1.4) * 2); x.stroke(); }
      [[S / 2 - 34, 5], [S / 2 - 18, 6.5], [S / 2 + 2, 5.2], [S / 2 + 20, 7], [S / 2 + 38, 4.8]].forEach(([px, rr]) => pearlDot(x, px, wl - rr + 2, rr));
      for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, life = (r() + t * 0.28) % 1, px = side < 0 ? IN + 12 + r() * (b.x0 - IN - 24) : b.x1 + 12 + r() * (S - IN - b.x1 - 24), py = IN + 16 + life * (wl - IN - 30), rr = 2.6 + life * 3;
        if (life < 0.5) { x.fillStyle = 'rgba(170,206,226,.75)'; x.strokeStyle = 'rgba(60,96,120,.7)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(px, py - rr * 2.4); x.quadraticCurveTo(px + rr, py, px, py + rr); x.quadraticCurveTo(px - rr, py, px, py - rr * 2.4); x.fill(); x.stroke(); }
        else pearlDot(x, px, py, rr, Math.min(1, (life - 0.5) * 6)); }
    });
    const nacre = texture(yu, (cx) => { const gg = cx.createLinearGradient(b.x0, b.y0, b.x0 + b.w * 0.45, b.y1); gg.addColorStop(0, '#fbfaff'); gg.addColorStop(0.3, '#cfc6e0'); gg.addColorStop(0.55, '#a9bfca'); gg.addColorStop(0.8, '#d4bccb'); gg.addColorStop(1, '#9a96b4'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S); });
    x.save(); x.shadowColor = 'rgba(40,40,60,.55)'; x.shadowBlur = 3; x.drawImage(nacre, 0, 0); x.restore(); edge(x, yu, 'rgba(44,44,70,.9)', 1.4); bevel(x, yu, 'rgba(255,255,255,.95)', 'rgba(90,80,120,.4)', 1.2);
    const red = x.createLinearGradient(0, b.y0, 0, b.y1); red.addColorStop(0, '#d8553a'); red.addColorStop(1, '#a02a1c'); x.save(); x.shadowColor = 'rgba(40,10,6,.45)'; x.shadowBlur = 2.4; x.drawImage(fillMask(zhu, red), 0, 0); x.restore(); edge(x, zhu, 'rgba(70,14,8,.75)', 1.1);
  };
  // 服了？服了！（隱藏）：第一章最難拿的一條——一片墨黑上金光四射，一圈金環、環上四顆珠（四珠合玄）；字是金子打的「服！」，邊上一線亮、一道光慢慢掃過，金屑往上飄
  ART.FU = (x, g, t, seed) => {
    const r = rngOf('服' + seed), cx0 = S / 2, cy0 = S / 2, R = 100, ex = glyph('！', 118, g.bb.x1 + 26, g.at[1] + 2), m = mk(), mx = m.getContext('2d'); mx.drawImage(g.c, 0, 0); mx.drawImage(ex.c, 0, 0);
    const b = { x0: g.bb.x0, y0: Math.min(g.bb.y0, ex.bb.y0), x1: ex.bb.x1, y1: Math.max(g.bb.y1, ex.bb.y1) };
    field(x, () => {
      x.fillStyle = '#0e0c0a'; x.fillRect(0, 0, S, S);
      for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2 + t * 0.15; x.fillStyle = `rgba(255,214,120,${k % 2 ? 0.05 : 0.11})`; x.beginPath(); x.moveTo(cx0, cy0); x.lineTo(cx0 + Math.cos(a - 0.06) * 200, cy0 + Math.sin(a - 0.06) * 200); x.lineTo(cx0 + Math.cos(a + 0.06) * 200, cy0 + Math.sin(a + 0.06) * 200); x.closePath(); x.fill(); }
      glow(x, cx0, cy0, 110, '255,200,100', 0.35);
      x.strokeStyle = '#d8a83a'; x.lineWidth = 3; x.beginPath(); x.arc(cx0, cy0, R, 0, 7); x.stroke(); x.strokeStyle = 'rgba(255,230,160,.5)'; x.lineWidth = 1; x.beginPath(); x.arc(cx0, cy0, R - 5, 0, 7); x.stroke();
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 - Math.PI / 2 + Math.sin(t * 0.8) * 0.04, px = cx0 + Math.cos(a) * R, py = cy0 + Math.sin(a) * R; glow(x, px, py, 14, '255,220,140', 0.8); const pg = x.createRadialGradient(px - 2, py - 2, 0.5, px, py, 7); pg.addColorStop(0, '#fff8d8'); pg.addColorStop(1, '#c8902a'); x.fillStyle = pg; x.beginPath(); x.arc(px, py, 7, 0, 7); x.fill(); }
      for (let i = 0; i < 40; i++) { const life = (r() + t * 0.2) % 1, px = r() * S, py = S - IN - life * (S - 2 * IN); const tw = 0.5 + 0.5 * Math.sin(t * 4 + i); x.fillStyle = `rgba(255,${210 + r() * 40},120,${0.9 * (1 - life) * tw})`; x.fillRect(px, py, 1.6, 1.6); }
    });
    const gold = x.createLinearGradient(b.x0, b.y0, b.x1, b.y1); gold.addColorStop(0, '#fff4c0'); gold.addColorStop(0.35, '#f0c050'); gold.addColorStop(0.6, '#b8801c'); gold.addColorStop(0.8, '#f6d070'); gold.addColorStop(1, '#a87018');
    halo(x, m, 'rgba(255,210,110,.85)', 16, 2);
    x.save(); x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 4; x.drawImage(fillMask(m, gold), 0, 0); x.restore(); bevel(x, m, 'rgba(255,252,230,.9)', 'rgba(90,50,0,.6)', 1.3);
    const sw = ((t * 0.3) % 1.6) - 0.3, sg = x.createLinearGradient(b.x0, b.y0, b.x1, b.y1); sg.addColorStop(clamp(sw - 0.08, 0, 1), 'rgba(255,255,240,0)'); sg.addColorStop(clamp(sw, 0, 1), 'rgba(255,255,240,.5)'); sg.addColorStop(clamp(sw + 0.08, 0, 1), 'rgba(255,255,240,0)'); if (sw > -0.2 && sw < 1.2) x.drawImage(fillMask(m, sg), 0, 0);
  };
  // 一隻蝗：飛著的剪影（兩對翅撲著、後腿收著、觸角）
  const hopper = (x, px, py, a, k, al, ph) => { const fl = Math.sin(ph) * 0.35; x.save(); x.translate(px, py); x.rotate(a); x.scale(k, k);
    x.fillStyle = `rgba(70,62,40,${al * 0.45})`; for (const s2 of [-1, 1]) { x.beginPath(); x.ellipse(0.5, s2 * 3.2, 4.6, 1.5, s2 * (0.5 + fl), 0, 7); x.fill(); x.beginPath(); x.ellipse(-1.5, s2 * 2.8, 3.4, 1.3, s2 * (0.9 + fl), 0, 7); x.fill(); }
    x.fillStyle = `rgba(40,36,24,${al})`; x.beginPath(); x.ellipse(0, 0, 5.4, 1.5, 0, 0, 7); x.fill(); x.beginPath(); x.arc(5, 0, 1.5, 0, 7); x.fill();
    x.strokeStyle = `rgba(40,36,24,${al})`; x.lineWidth = 0.7; x.beginPath(); x.moveTo(6, -0.6); x.quadraticCurveTo(8.5, -2.5, 10, -2); x.moveTo(6, 0.6); x.quadraticCurveTo(8.5, 2.5, 10, 2); x.moveTo(-1, -1); x.lineTo(-4, -3.2); x.lineTo(-7.5, -1.6); x.moveTo(-1, 1); x.lineTo(-4, 3.2); x.lineTo(-7.5, 1.6); x.stroke(); x.restore(); };
  // 隱藏成就沒拿到時，「？」旁邊一點點小提示（v0.9.58 使用者定）：服是四顆淡金的珠、蝗是一隻被石子打著的雀與兩隻蝗、雷是一道小閃電與幾絲雨
  const LOCK_HINT = {
    FU: (x) => { const R = 86; x.strokeStyle = 'rgba(184,140,50,.3)'; x.lineWidth = 1; x.beginPath(); x.arc(S / 2, S / 2, R, 0, 7); x.stroke(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 - Math.PI / 2, px = S / 2 + Math.cos(a) * R, py = S / 2 + Math.sin(a) * R; glow(x, px, py, 10, '230,180,80', 0.4); x.fillStyle = 'rgba(196,146,48,.85)'; x.beginPath(); x.arc(px, py, 3.8, 0, 7); x.fill(); } },
    LOCUST: (x, g, t) => { const bx = IN + 40, by = IN + 40; x.save(); x.translate(bx, by); x.rotate(0.35 + Math.sin(t * 2) * 0.05); x.fillStyle = 'rgba(60,52,40,.6)'; x.beginPath(); x.ellipse(0, 0, 8, 4.4, 0, 0, 7); x.fill(); x.beginPath(); x.arc(7, -3, 3.4, 0, 7); x.fill(); x.beginPath(); x.moveTo(-6, -1); x.lineTo(-15, -4); x.lineTo(-14, 2); x.closePath(); x.fill(); x.beginPath(); x.moveTo(1, -2); x.quadraticCurveTo(-4, -12, -10, -10); x.quadraticCurveTo(-4, -4, 2, 1); x.fill(); x.fillStyle = 'rgba(170,110,40,.8)'; x.beginPath(); x.moveTo(10, -3.6); x.lineTo(13.5, -2.6); x.lineTo(10, -1.6); x.fill(); x.restore();
      x.fillStyle = 'rgba(60,56,50,.7)'; x.beginPath(); x.arc(bx + 26, by + 18, 2.2, 0, 7); x.fill(); x.strokeStyle = 'rgba(60,56,50,.35)'; x.lineWidth = 0.8; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(bx + 30 + k * 3, by + 20 + k * 2); x.lineTo(bx + 42 + k * 3, by + 27 + k * 2); x.stroke(); }
      hopper(x, S - IN - 48, S - IN - 40, 0.4, 1.1, 0.55, t * 30); hopper(x, S - IN - 30, S - IN - 56, 0.2, 0.9, 0.45, t * 30 + 2); },
    BOLT: (x, g, t) => { const px = S - IN - 40, py = IN + 22; x.strokeStyle = 'rgba(60,80,130,.6)'; x.lineWidth = 2.2; x.lineJoin = 'round'; x.beginPath(); x.moveTo(px + 6, py - 6); x.lineTo(px - 4, py + 10); x.lineTo(px + 4, py + 12); x.lineTo(px - 6, py + 30); x.stroke(); glow(x, px, py + 12, 16, '120,160,230', 0.18);
      x.strokeStyle = 'rgba(80,110,150,.35)'; x.lineWidth = 0.9; const rr = rngOf('雷提示'); for (let i = 0; i < 9; i++) { const qx = S - IN - 70 + rr() * 50, qy = IN + 30 + ((rr() * 60 + t * 40) % 60); x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx - 1.5, qy + 6); x.stroke(); } },
  };
  // 飛蝗（隱藏）：蝗群從左上一股一股撲下來（墨畫的剪影，近的濃、遠的淡），底下的田只剩一排被啃得參差的殘梗；虫旁是一隻蝗的身子（青褐、一節一節），皇是墨
  ART.LOCUST = (x, g, t, seed) => {
    const r = rngOf('蝗' + seed), b = g.bb, { rad: chong, rest: huang } = left(g, 0.35), gy = S - IN - 20;
    const loc = (...q) => hopper(x, ...q);
    field(x, () => {
      x.fillStyle = 'rgba(150,120,70,.16)'; x.fillRect(IN, gy + 2, S - 2 * IN, S - gy);
      for (let i = 0; i < 46; i++) { const px = IN + 4 + i * 4.9 + r() * 2, hgt = 4 + r() * 10, bent = (r() - 0.5) * 3; x.strokeStyle = `rgba(${r() < 0.3 ? '120,110,60' : '70,60,40'},.75)`; x.lineWidth = 1; x.beginPath(); x.moveTo(px, gy + 8); x.lineTo(px + bent, gy + 8 - hgt); x.stroke(); if (r() < 0.2) { x.beginPath(); x.moveTo(px + bent, gy + 8 - hgt * 0.6); x.quadraticCurveTo(px + bent + 4, gy + 8 - hgt * 0.7, px + bent + 6, gy + 8 - hgt * 0.4); x.stroke(); } }
      for (let i = 0; i < 110; i++) { const depth = r(), sp = 26 + depth * 40, ox = r() * S * 1.5, oy = r(); const px = ((ox + t * sp) % (S * 1.3)) - S * 0.15, py = IN + oy * (gy - IN - 6) * 0.9 + px * 0.18 + Math.sin(t * 3 + i) * 2; loc(px, py, 0.32 + Math.sin(i * 1.7) * 0.15, 0.55 + depth * 0.5, 0.25 + depth * 0.45, t * 30 + i); }
    });
    const body = texture(chong, (cx) => { const gg = cx.createLinearGradient(0, b.y0, 0, b.y1); gg.addColorStop(0, '#8a9a4a'); gg.addColorStop(1, '#565626'); cx.fillStyle = gg; cx.fillRect(0, 0, S, S); cx.strokeStyle = 'rgba(40,40,15,.55)'; cx.lineWidth = 1.2; for (let yy = b.y0; yy < b.y1; yy += 6) { cx.beginPath(); cx.moveTo(b.x0, yy); cx.lineTo(b.x0 + b.w * 0.4, yy + 2); cx.stroke(); } });
    halo(x, g.c, 'rgba(244,238,222,.95)', 5, 2);
    x.save(); x.shadowColor = 'rgba(28,26,23,.45)'; x.shadowBlur = 2.4; x.drawImage(body, 0, 0); x.restore(); edge(x, chong, 'rgba(30,30,10,.8)', 1.2);
    ink(x, huang, seed);
    for (let i = 0; i < 7; i++) { const side = i % 2 ? 1 : -1, px = side < 0 ? IN + 8 + r() * (b.x0 - IN - 8) : b.x1 + r() * (S - IN - b.x1 - 8), py = IN + 14 + r() * (b.y1 - IN); loc(px, py + Math.sin(t * 3 + i) * 2, 0.3 + r() * 0.3, 1.25, 0.9, t * 34 + i); }
  };
  // 雷擊不死（隱藏）：右上一團濃淡墨的雷雲，一道雷繞過雨字頭，正打在田上；雨字頭是一片藍墨的雨雲、底下落雨，田被劈得發藍白的電光、冒電絲
  ART.BOLT = (x, g, t, seed) => {
    const r = rngOf('雷' + seed), b = g.bb, { rad: yu, rest: tian } = above(g, 0.55), fl = Math.max(0, Math.sin(t * 2.2)) ** 6, yb = bbOf(yu), tb = bbOf(tian);
    const ends = [[S - IN - 10, IN - 6], [Math.max(yb.x1 + 12, S - IN - 34), yb.y1 - 2], [tb.x1 - 3, tb.y0 + tb.h * 0.32]], pts = [ends[0]];
    for (let s = 0; s < 2; s++) { const [ax, ay] = ends[s], [bx2, by2] = ends[s + 1], n = 4, nx = -(by2 - ay), ny = bx2 - ax, nl = Math.hypot(nx, ny) || 1; for (let k = 1; k <= n; k++) { const u = k / n, j = k === n ? 0 : (r() - 0.5) * 14; pts.push([ax + (bx2 - ax) * u + nx / nl * j, ay + (by2 - ay) * u + ny / nl * j]); } }
    const path = () => { x.beginPath(); pts.forEach(([a1, b1], k) => (k ? x.lineTo(a1, b1) : x.moveTo(a1, b1))); };
    field(x, () => {
      for (let i = 0; i < 18; i++) { const px = S - IN - 34 + (r() - 0.35) * 76, py = IN + 2 + r() * 20, rr = 12 + r() * 15; glow(x, px, py, rr, '40,44,60', 0.5); }
      x.strokeStyle = 'rgba(80,110,150,.32)'; x.lineWidth = 0.9; for (let i = 0; i < 36; i++) { const px = r() * S, py = IN + ((r() * S + t * 120) % (S - 2 * IN)), len = 7 + r() * 6; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 2, py + len); x.stroke(); }
      glow(x, tb.x1 - 3, tb.y0 + tb.h * 0.32, 46, '150,190,255', 0.35 + 0.35 * fl);
      x.lineJoin = 'round'; x.lineCap = 'round'; x.save(); x.shadowColor = 'rgba(120,170,255,.9)'; x.shadowBlur = 16; path(); x.strokeStyle = 'rgba(30,44,96,.92)'; x.lineWidth = 8; x.stroke(); x.restore();
      x.save(); x.shadowColor = 'rgba(150,190,255,1)'; x.shadowBlur = 10; path(); x.strokeStyle = `rgba(246,250,255,${0.9 + 0.1 * fl})`; x.lineWidth = 3.4; x.stroke(); x.restore();
      x.lineWidth = 1.2; for (let k = 2; k < pts.length - 2; k += 3) { const [a1, b1] = pts[k], ex = a1 + 10 + r() * 14, ey = b1 + 8 + r() * 14; x.strokeStyle = 'rgba(30,44,96,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(a1, b1); x.lineTo((a1 + ex) / 2 + 3, (b1 + ey) / 2 - 2); x.lineTo(ex, ey); x.stroke(); x.strokeStyle = 'rgba(246,250,255,.95)'; x.lineWidth = 1.1; x.stroke(); }
    });
    for (let i = 0; i < 14; i++) { const px = yb.x0 + 14 + r() * (yb.w - 28), life = (r() + t * 1.2) % 1, py = yb.y1 + 2 + life * (tb.y0 - yb.y1 + 6); x.strokeStyle = `rgba(70,110,170,${0.75 * (1 - life)})`; x.lineWidth = 1.1; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 1, py + 4); x.stroke(); }
    const blue = x.createLinearGradient(0, b.y0, 0, b.y1); blue.addColorStop(0, '#46689c'); blue.addColorStop(1, '#2a3e66');
    x.save(); x.shadowColor = 'rgba(28,26,23,.45)'; x.shadowBlur = 2.4; x.drawImage(fillMask(yu, blue), 0, 0); x.restore(); edge(x, yu, 'rgba(14,22,44,.8)', 1.1);
    halo(x, tian, `rgba(120,170,255,${0.75 + 0.25 * fl})`, 12, 2);
    const hot = x.createRadialGradient(tb.x1 - 3, tb.y0 + tb.h * 0.32, 2, tb.x1 - 3, tb.y0 + tb.h * 0.32, 70); hot.addColorStop(0, '#ffffff'); hot.addColorStop(0.45, '#d8e6ff'); hot.addColorStop(1, '#8aa6d8'); x.drawImage(fillMask(tian, hot), 0, 0); edge(x, tian, 'rgba(20,34,80,.85)', 1.3);
    for (let k = 0; k < 6; k++) { let px = tb.x0 + r() * tb.w, py = tb.y0 + r() * tb.h; x.beginPath(); x.moveTo(px, py); for (let q = 0; q < 3; q++) { px += (r() - 0.5) * 12; py += (r() - 0.5) * 12; x.lineTo(px, py); } x.strokeStyle = 'rgba(30,50,110,.7)'; x.lineWidth = 2.2; x.stroke(); x.strokeStyle = 'rgba(240,248,255,.95)'; x.lineWidth = 0.9; x.stroke(); }
  };
  const ART_SIZE = { WUHOU: 120, XIU: 104, FU: 122, FISHLOG: 128, TUNAN: 116, FUYAO: 68, FUYAO_B: 66, PEARL: 134, LOCUST: 136, JING: 112, MASTER: 144, FENGXI: 150, XIUSHE: 150, DAFENG: 148, SOLO: 140, GONG: 138, REDEEM: 140, CODEX: 112, WISH: 146, REGIONS: 100, TOTEM: 158, SHIP: 130, ISLE: 140, SHELTER: 132, NIGHT13: 150, GHOST: 156, ANGLE: 150, PLAQUE: 132, READ: 138, HOME: 144, CAT: 150, HARVEST: 150 };
  const ART_AT = { FISHLOG: [S / 2, S / 2 - 14], TUNAN: [S / 2, S / 2 + 14], FUYAO: [S / 2, S / 2 + 4], FUYAO_B: [S / 2, S / 2 - 8], FU: [S / 2 - 20, S / 2 + 2], PEARL: [S / 2, S / 2 - 8], LOCUST: [S / 2, S / 2 - 8], JING: [S / 2, S / 2 + 6], SOLO: [S / 2 - 8, S / 2 - 6], GONG: [S / 2, S / 2 + 10], MASTER: [S / 2, S / 2 + 24], REDEEM: [S / 2 + 8, S / 2 - 6], FENGXI: [S / 2, S / 2 - 12], XIUSHE: [S / 2, S / 2 - 10], DAFENG: [S / 2, S / 2 - 8], WISH: [S / 2 - 14, S / 2 + 12], SHEN: [S / 2, S / 2 + 12], ISLE: [S / 2, S / 2 + 22], SHIP: [S / 2 - 22, S / 2 + 30], ANGLE: [S / 2, S / 2 - 14], READ: [S / 2 - 12, S / 2 - 8], HOME: [S / 2, S / 2 + 10], CAT: [S / 2 - 12, S / 2 + 8], HARVEST: [S / 2, S / 2 + 10] };
  // 畫一枚
  const draw = (x, a, got, t = 0) => {
    const ch = a.hidden && !got ? '？' : a.ch, at = (got && ART_AT[a.id]) || [S / 2, S / 2], g = glyph(ch, (got && ART_SIZE[a.id]) || 160, at[0], at[1]), seed = a.id;
    paper(x, seed); frame(x);
    if (!got) { outline(x, g); if (a.hidden && LOCK_HINT[a.id]) LOCK_HINT[a.id](x, g, t, seed); return; }
    (ART[a.id] || ((xx, gg) => ink(xx, gg.c, seed)))(x, g, t, seed);
  };
  window.ACH_ART = { draw, ART, S, glyph, blobs, radical, split, splitBy };
})();

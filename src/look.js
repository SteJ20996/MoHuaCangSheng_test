// look.js —— 畫風（v0.9.190；原本是分支 claude/xieyi-style-demo 上的「畫風試做」，2026-12-05 使用者：「6 都要搬」）
// 試做時照樣稿（claude.ai 的「墨畫蒼生 介面樣稿」）挑的那一組：以甲「宣紙水墨」為底，借乙的地形淡彩（調淡、可以開關），借丙的「按鍵說明平常收起來」；
// 另加三樣：介面照視窗高度放大（1080 的螢幕上原本只有 1 倍）、起始頁分兩步（先選單、點「新的一局」才出難度與種子）、灰字加深。
// 試做時使用者一路挑定的：左上角五維是一排五個圈環（乙），跟六甲、身上的數、山海衣開關併成一張紙籤；紅印擱左下角（像畫上的壓角章）；
// 右上那四顆鈕併到四顆珠正上方；右下角一張小籤寫難度與存檔；暫停面板「一 中卡分頁」；初見名籤點一下就收；英文的命寫 HP。
// 搬進遊戲時拿掉的：試做用來比較的開關（畫風 試做／原本、五維 圈環／直條／橫條、印 五種擺法）——一律是挑定的那一種；
// 留下的玩家偏好：淡彩 開／關（xieyi.sdwash）、截圖蓋印 開／關（xieyi.sdshot）。鍵名照舊（sd 是 style demo 的縮寫，改了舊設定讀不到）。
// html.sd 這個 class 一律掛著（style.css 照它換畫法），html.sd-start 是起始頁的新版面，html.sd-ring 是五維的圈環。
(function () {
  'use strict';
  const KEY = 'xieyi.sd', WKEY = 'xieyi.sdwash';
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v === '1'; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch (e) { /* 無痕 */ } };
  const html = document.documentElement;
  const T3 = (zh, en, ja) => (window.tr ? window.tr(zh, en, ja) : zh);
  const getS = (k, d, ok) => { try { const v = localStorage.getItem(k); return ok.indexOf(v) >= 0 ? v : d; } catch (e) { return d; } };
  const putS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 無痕 */ } };
  // hbar：左上角五維排成橫條（2026-12-04 使用者：「我主要想調整遊戲內部的左上區域」；接著「保持縱向也行」，預設改回直條）
  // seal：紅印怎麼擺（使用者：「但是印章這個能不能改」）——bl 左下角（預設，使用者：「印章可不可以換到左下角」，像畫上的壓角章）、corner 小印蓋在五維紙籤右上角、sign 挪到右下角當落款、none 不要、orig 原樣
  const SEALS = ['bl', 'corner', 'sign', 'none', 'orig'];
  // vmode：五維怎麼畫——ring 圈環（預設；使用者：「我喜歡乙的左上角圈環替代長條的表現形式」，照樣稿乙：五個圈一排、字在圈心、數在圈下）、col 直條、row 橫條
  const VMODES = ['ring', 'col', 'row'];
  // 2026-12-04 使用者：「其他類似類型遊戲的介面有出現遊戲名嗎……如果合適並能優化整個介面，我們就不需要這個印章了」——
  // 同類的生存建造遊戲（Don't Starve、Terraria、Valheim、Stardew Valley、Minecraft）遊戲中的介面都不放遊戲名；會放遊戲名的是拍照模式與截圖，
  // 而且多半做成可以關的選項（一律自動蓋上、又蓋得大的，玩家會嫌）。所以截圖時蓋一方小印（shotSeal，可關）；介面上那方印後來使用者要擺在左下角（bl），截圖的印跟著蓋在同一角。
  const S = window.XIEYI_STYLE = { on: true, wash: get(WKEY, true), vmode: 'ring', seal: 'bl', shotSeal: get('xieyi.sdshot', true), quake: get('xieyi.shake', true), keysOpen: false };   // v0.9.190：畫風、五維、印都是挑定的那一種

  // —— 地上的字：草、沙、礫、路淡成淡墨、小一點（〔不透明倍數, 大小倍數〕）；樹林、山石照舊濃墨
  S.light = { '草': [0.55, 0.92], '沙': [0.6, 0.92], '礫': [0.62, 0.92], '路': [0.72, 0.95] };

  // —— 宣紙：比原本多纖維、多幾塊深淺（四邊接得起來，紙隨世界滾動時看不出接縫）
  S.paper = function (U) {
    const S0 = 512, c = document.createElement('canvas'); c.width = c.height = S0;
    const x = c.getContext('2d'), rnd = U.mulberry32(11);
    x.fillStyle = '#f1e8d4'; x.fillRect(0, 0, S0, S0);
    const wrap = (fn) => { for (const ox of [-S0, 0, S0]) for (const oy of [-S0, 0, S0]) { x.save(); x.translate(ox, oy); fn(); x.restore(); } };
    for (let i = 0; i < 22; i++) {   // 幾塊極淡的深淺（第一版太重，像髒的雲影：2026-12-04 截圖看過改淡）
      const cx = rnd() * S0, cy = rnd() * S0, r = 70 + rnd() * 140, dark = rnd() < 0.5, a = 0.012 + rnd() * 0.02;
      wrap(() => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, dark ? 'rgba(190,168,128,' + a + ')' : 'rgba(255,252,242,' + (a * 1.6) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); });
    }
    const img = x.getImageData(0, 0, S0, S0), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.8; }
    x.putImageData(img, 0, 0);
    x.lineCap = 'round';
    for (let i = 0; i < 1100; i++) {   // 纖維：細、長短不一、淡
      const ax = rnd() * S0, ay = rnd() * S0, a = rnd() * Math.PI, l = 5 + rnd() * 26, w = 0.4 + rnd() * 0.7, al = 0.025 + rnd() * 0.06, bend = (rnd() - 0.5) * 6;
      wrap(() => { x.strokeStyle = 'rgba(118,96,62,' + al + ')'; x.lineWidth = w; x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo(ax + Math.cos(a) * l * 0.5 + bend, ay + Math.sin(a) * l * 0.5 - bend, ax + Math.cos(a) * l, ay + Math.sin(a) * l); x.stroke(); });
    }
    for (let i = 0; i < 90; i++) { const px = rnd() * S0, py = rnd() * S0, r = 0.6 + rnd() * 1.6; x.fillStyle = 'rgba(90,70,40,' + (0.03 + rnd() * 0.06) + ')'; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
    return c;
  };

  // —— 地形淡彩（乙，調淡）：一格一點的小圖，放大時兩格之間自己暈開；用「乘」疊在紙上，字照舊寫在上面
  // 只染幾種「成片」的地：樹林淡綠、水淡藍、山淡青灰、田淡黃、雪、沼；草地、沙、石照舊是紙（第一版連草也染，整張紙髒成一片，2026-12-04 截圖看過改掉）
  const WASH = {
    '木': [222, 236, 214], '果': [222, 236, 214], '竹': [216, 234, 210], '柘': [222, 236, 214], '茶': [224, 236, 214], '林': [210, 230, 204], '森': [198, 222, 194],
    '水': [212, 228, 240], '淼': [196, 216, 236], '山': [222, 226, 234], '田': [244, 238, 206], '苗': [238, 240, 206], '秀': [238, 240, 206], '稻': [244, 236, 200], '黍': [244, 236, 200],
    '雪': [244, 247, 250], '沼': [230, 232, 210],
  };
  // —— 四季的樹（v0.9.212，2026-12-14 使用者：「秋季要不要把樹設計成黃色，冬季無色，春季淺綠，夏季深綠」→「跟著你的建議走」，docs/DAILY.md〈二百八十五〉）
  //    季節放在淡彩這一層：春嫩綠、夏照舊（上面的 WASH）、秋赭黃夾幾株赭紅、冬不上色（紙的本色）；字的墨只跟著微微偏（春稍亮、秋赭褐、冬灰黑）。
  //    照字面把字換成淺綠、黃、灰的話，米色紙上的對比只剩 1.6–1.8 比 1，讀不清（對照圖量的）；這樣偏，最淡的秋天還有 6 比 1 以上。
  //    時候照七十二候、一天一天漸變：立春起抽出一點嫩綠，雨水三候「草木萌動」轉成春綠，穀雨到立夏轉成夏綠，白露起轉色，
  //    霜降二候「草木黃落」最黃，立冬起光禿；大寒二候起又冒一點芽，接回立春（新局、試玩都從立春開始，第一眼不是一片光禿）。
  //    常綠的不在表上（竹、茶、大漠的棗與棠，四季照舊）；紙背不動（幽都沒有自己的季節）。新加落葉的樹就在 LEAF 加一列，不加就是常綠。
  //    每一列：wash〔春, 秋, 秋裡偏紅的那幾株〕（夏照 WASH、冬不上色）、red 偏紅的幾成、ink〔春, 秋, 冬〕（夏照字庫的墨；null 不換：果樹的字是紅果子）、
  //    mini〔春, 秋, 冬〕（小地圖與大地圖；夏照 render.js 的 MINI；樹林照舊比田與熟了的穀深，秋天的林子才不會跟田混在一起）
  const LEAF = {
    '木': { wash: [[228, 242, 206], [247, 224, 176], [246, 206, 174]], red: 0.18, ink: ['#2f4529', '#5c4424', '#34332f'], mini: ['#9cbc72', '#b0814e', '#a39684'] },
    '柘': { wash: [[228, 242, 206], [247, 224, 176], [246, 206, 174]], red: 0.18, ink: ['#466630', '#604522', '#3e3c36'], mini: ['#9cbc72', '#b0814e', '#a39684'] },
    '果': { wash: [[228, 242, 206], [247, 224, 176], [246, 206, 174]], red: 0.18, ink: null, mini: null },
    '林': { wash: [[218, 238, 200], [243, 212, 164], [242, 198, 164]], red: 0.22, ink: ['#233520', '#4e3a20', '#2b2a27'], mini: ['#6f9c5a', '#94693c', '#857a68'] },
    '森': { wash: [[208, 231, 192], [237, 200, 152], [236, 188, 158]], red: 0.15, ink: ['#1c2a1a', '#41311d', '#232220'], mini: ['#4a7040', '#6e4c2e', '#605648'] },
  };
  // 一年裡的節點：第幾節（可帶小數：立春 0、雨水 1……大寒 23，24 接回立春；一節三候）與那時春、夏、秋、冬各佔幾成，節點之間照日子平均漸變
  const LEAF_KEYS = [
    [0, [0.7, 0, 0, 0.3]],          // 立春：抽出嫩綠（開局與試玩都在這幾天，第一眼要看得出是綠的：四成時試過，太淡、像光禿）
    [1 + 2 / 3, [1, 0, 0, 0]],      // 雨水三候「草木萌動」
    [5, [1, 0, 0, 0]],              // 穀雨
    [6, [0, 1, 0, 0]],              // 立夏
    [14, [0, 1, 0, 0]],             // 白露起轉色
    [17 + 1 / 3, [0, 0, 1, 0]],     // 霜降二候「草木黃落」
    [18, [0, 0, 0, 1]],             // 立冬：光禿
    [23 + 1 / 3, [0, 0, 0, 1]],     // 大寒二候起冒芽
    [24, [0.7, 0, 0, 0.3]],
  ];
  const LEAF_STEP = 8;   // 墨與小地圖照八分之一一級換：字形按顏色快取（render.js 的 glyph()），一級一級換，一年下來每種樹也只多三十來張
  S.LEAF = LEAF; S.LEAF_KEYS = LEAF_KEYS; S.LEAF_STEP = LEAF_STEP;
  S.leafMix = function (day, step) {   // 第幾日（0 起）春、夏、秋、冬各幾成；給了 step 就照那一級湊整
    const C = window.CAL; if (!C) return [0, 1, 0, 0];
    const p = (((C.sunLon(day + 0.5) - 315) % 360) + 360) % 360 / 15;
    let i = 0; while (i < LEAF_KEYS.length - 2 && p >= LEAF_KEYS[i + 1][0]) i++;
    const [p0, a] = LEAF_KEYS[i], [p1, b] = LEAF_KEYS[i + 1];
    let u = Math.max(0, Math.min(1, (p - p0) / (p1 - p0)));
    if (step) u = Math.round(u * step) / step;
    return a.map((v, j) => v + (b[j] - v) * u);
  };
  const hexRgb = (s) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const rgbHex = (c) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mix4 = (w, cs) => [0, 1, 2].map(j => w[0] * cs[0][j] + w[1] * cs[1][j] + w[2] * cs[2][j] + w[3] * cs[3][j]);
  const BARE = [255, 255, 255];
  let leafDay = null, leafTab = null;   // 這一天的淡彩、墨、小地圖（一天算一次）
  function leafToday(day) {
    if (leafDay === day && leafTab) return leafTab;
    const w = S.leafMix(day), q = S.leafMix(day, LEAF_STEP), DB = window.G && G.DB, out = { wash: {}, ink: {}, mini: null, q };
    for (const ch in LEAF) {
      const L = LEAF[ch], su = WASH[ch] || BARE;
      out.wash[ch] = [mix4(w, [L.wash[0], su, L.wash[1], BARE]), mix4(w, [L.wash[0], su, L.wash[2], BARE]), L.red];
      if (L.ink && DB && DB[ch]) out.ink[ch] = rgbHex(mix4(q, [hexRgb(L.ink[0]), hexRgb(DB[ch].ink), hexRgb(L.ink[1]), hexRgb(L.ink[2])]));
    }
    leafDay = day; leafTab = out; return out;
  }
  S.leafToday = leafToday;
  S.leafInk = function (R, g) {   // 地上的字：今天落葉的樹用什麼墨（{ 木: '#…', … }）；紙背、還沒開局時 null
    if (!S.on || !g || !g.world || (R && R.back) || (g.under && g.under())) return null;   // 紙背不畫季節（v0.10.127：小地圖、大地圖在紙背也是 null）
    return leafToday(g.world.dayIdx()).ink;
  };
  S.leafMini = function (R, g, MINI) {   // 小地圖、大地圖：今天落葉的樹畫什麼色（夏照 MINI）
    if (!S.on || !g || !g.world || (R && R.back) || (g.under && g.under())) return null;
    const t = leafToday(g.world.dayIdx());
    if (!t.mini) { t.mini = {}; for (const ch in LEAF) { const L = LEAF[ch]; if (L.mini && MINI[ch]) t.mini[ch] = rgbHex(mix4(t.q, [hexRgb(L.mini[0]), hexRgb(MINI[ch]), hexRgb(L.mini[1]), hexRgb(L.mini[2])])); } }
    return t.mini;
  };

  let wc = null, wx = null, wimg = null;
  S.drawWash = function (R, g, ox, oy, x0, x1, y0, y1) {
    if (!S.on || !S.wash) return;
    const W = x1 - x0 + 1, H = y1 - y0 + 1, T = R.tile, world = g.world; if (W <= 0 || H <= 0) return;
    if (!wc || wc.width !== W || wc.height !== H) { wc = document.createElement('canvas'); wc.width = W; wc.height = H; wx = wc.getContext('2d'); wimg = wx.createImageData(W, H); }
    const d = wimg.data, DB = window.G && G.DB, LT = R.back || (g.under && g.under()) || !world.dayIdx ? null : leafToday(world.dayIdx()).wash;   // 四季的樹（v0.9.212）
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = world.get(x0 + x, y0 + y); let c = WASH[ch];
      const lf = LT && LT[ch]; if (lf) c = lf[2] && U.rand2(x0 + x, y0 + y, 31) < lf[2] ? lf[1] : lf[0];   // 秋天有幾株偏紅（每株固定）
      if (!c && DB && DB[ch] && DB[ch].kind === 'water') c = WASH['水'];
      const i = (y * W + x) * 4, h = ((((x0 + x) * 73856093) ^ ((y0 + y) * 19349663)) >>> 0) % 997 / 997, k = 1 - 0.02 * h;
      if (c) { d[i] = c[0] * k; d[i + 1] = c[1] * k; d[i + 2] = c[2] * k; } else { d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; }
      d[i + 3] = 255;
    }
    wx.putImageData(wimg, 0, 0);
    const ctx = R.ctx; ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.7; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(wc, 0, 0, W, H, ox + x0 * T, oy + y0 * T, W * T, H * T); ctx.restore();
  };

  // —— 介面照視窗高度放大：原本照 720 高排，1080 的螢幕上看起來小；滑鼠鍵盤的電腦才放（觸控另有一套縮放）
  // 起始頁照 1920×1080 排，整塊照視窗縮放（--sdz）；最小 0.8，最小的字（17 點）縮了還有 13.6 點
  function hudScale() {
    const fine = window.matchMedia && matchMedia('(pointer: fine)').matches, z = fine ? Math.max(1, Math.min(1.3, innerHeight / 830)) : 1;
    html.style.setProperty('--hudz', z.toFixed(3)); html.style.setProperty('--hudzb', Math.min(z, 1.12).toFixed(3)); html.style.setProperty('--pz', (fine ? Math.max(1, Math.min(1.25, innerHeight / 880)) : 1).toFixed(3));   // 底下那排（具欄＋囊）本來就寬，放大少一點，不撞左下角的開關
    const k = Math.max(0.8, Math.min(1.8, Math.min(innerHeight / 1080, innerWidth / 1920)));
    sdBase = k; html.style.setProperty('--sdz', k.toFixed(3)); fitStart();
  }
  // 起始頁還放不下就再縮（v0.9.190 搬進遊戲時量到的：英文、日文、字級 115%／130%、1152×648 這類較小的視窗會捲）：從上面那一級往下縮，
  // 縮到最小的字（17 點）還有 13 點為止（字級選了 80%、90% 的照 100% 算）；窄的畫面（手機）不照 --sdz 縮，照舊可以捲
  let sdBase = 1;
  function fitStart() {
    const st = document.getElementById('start'), pn = st && st.querySelector(':scope > .panel.title');
    if (!pn || st.classList.contains('hidden') || !html.classList.contains('sd-start')) return;
    if (html.style.getPropertyValue('--sdz') !== sdBase.toFixed(3)) html.style.setProperty('--sdz', sdBase.toFixed(3));
    if (Math.abs((parseFloat(getComputedStyle(pn).zoom) || 1) - sdBase) > 0.002) return;
    const fs = Math.max(1, parseFloat(getComputedStyle(html).getPropertyValue('--fs')) || 1), kmin = Math.min(sdBase, 13 / (17 * fs));
    let k = sdBase;
    for (let i = 0; i < 5 && pn.scrollHeight - pn.clientHeight > 1 && k > kmin + 1e-3; i++) { k = Math.max(kmin, k * pn.clientHeight / pn.scrollHeight - 0.004); html.style.setProperty('--sdz', k.toFixed(3)); }
  }

  // 山海衣開關（使用者要印擱左下角之後，左下只留印）：試做的電腦畫面上收進左邊那一列、接在衣甲的數底下；關掉試做或觸控時放回原處（#hud 裡、「下一步」前面）
  function placeTotem() {
    const ts = document.getElementById('totemswitch'), ww = document.getElementById('wornwrap'), hud = document.getElementById('hud'); if (!ts || !ww || !hud) return;
    const fine = window.matchMedia && matchMedia('(pointer: fine)').matches, want = S.on && fine;
    if (want && ts.parentNode !== ww) ww.appendChild(ts);
    else if (!want && ts.parentNode === ww) hud.insertBefore(ts, document.getElementById('btn-next'));
  }
  // v0.9.229（使用者看了樣稿：「好，電腦版照這張樣稿做」，〈三百零五〉）：衣甲平常只列穿著的；滑鼠指著、手柄選到身上那幾格或整理身上時才攤開六格、身上的數、山海衣開關（#wornwrap.open）。
  //   指過去停一下才開、離開一下才收（路過不閃）；調整介面裡照平常收著的樣子挪
  //   只管電腦那一種排法：手機、平板、開著「精簡」的觸控介面有自己的「衣」（#hud2-worn），一概不碰
  let wornT = 0, wornHover = false; const deskWorn = () => { const c = html.classList; return c.contains('sd') && c.contains('sd-ring') && !c.contains('rot') && !c.contains('hud2') && !!window.matchMedia && matchMedia('(pointer: fine)').matches; };
  function wornOpen() {
    const ww = document.getElementById('wornwrap'); if (!ww) return; const b = document.body.classList;
    const want = deskWorn() && !html.classList.contains('layedit') && (wornHover || b.contains('padgear') || (b.contains('padequip') && !!ww.querySelector('.padcat')));
    if (want === ww.classList.contains('open')) return;
    const a = ww.getBoundingClientRect(), rest = ww.dataset.lay ? '0px' : ''; ww.style.margin = rest; ww.classList.toggle('open', want); { const g = window.XIEYI && XIEYI.game; if (g) g.barsAt = 0; } if (!want) return;   // v0.9.230 命條在這一塊底下：攤開、收起時馬上跟著挪
    const r = ww.getBoundingClientRect(), z = parseFloat(getComputedStyle(ww).zoom) || 1, at = (p, n, max) => Math.max(14, Math.min(p, max - 14 - n));   // 左上角留在原地（挪過的照中心擺，攤開會往兩邊長），出了畫面才往回讓
    const dx = Math.round((at(a.left, r.width, innerWidth) - r.left) / z), dy = Math.round((at(a.top, r.height, innerHeight) - r.top) / z);
    if (dx || dy) ww.style.margin = dy + 'px 0 0 ' + dx + 'px';
  }
  function hookWorn() {
    const ww = document.getElementById('wornwrap'); if (!ww || ww.__wx) return; ww.__wx = true; let aim = false;
    const go = (v, ms) => { aim = v; clearTimeout(wornT); wornT = setTimeout(() => { wornHover = v; wornOpen(); }, ms); }; let eat = false;
    // 看滑鼠現在指著誰，不靠進出事件：格子一秒重畫好幾回，指著的那一格被換掉時「離開」有時不來，就收不回去了
    const point = (v) => { if (v !== aim) { aim = v; go(v, v ? 90 : 220); } };
    window.addEventListener('pointermove', (ev) => { if (ev.pointerType !== 'touch') point(ww.contains(ev.target)); }, { capture: true, passive: true }); html.addEventListener('pointerleave', (ev) => { if (ev.pointerType !== 'touch') point(false); });   // 手指一離開螢幕也算「離開」：不理，不然剛攤開就收回去
    // 有觸控螢幕的筆電：頭一下只攤開（不當成脫下），點別處收起
    document.addEventListener('pointerdown', (ev) => { eat = false; if (ev.pointerType !== 'touch') return; const inn = ww.contains(ev.target); if (inn && !ww.classList.contains('open') && deskWorn()) { eat = true; go(true, 0); } else if (!inn && wornHover) go(false, 0); }, true);
    for (const k of ['mousedown', 'click']) ww.addEventListener(k, (ev) => { if (eat) { ev.stopPropagation(); ev.preventDefault(); } }, true);
    if (window.MutationObserver) { const mo = new MutationObserver(wornOpen), o = { attributes: true, attributeFilter: ['class'] }; mo.observe(document.body, o); mo.observe(html, o); mo.observe(ww, { ...o, subtree: true }); }
  }
  // 「按鍵說明」那顆小鈕收到右下角、自動存檔那一行上面（原本在囊底下，底下那兩排因此可以往下靠）；觸控照舊放回原處
  function placeKeys() {
    const kc = document.getElementById('sd-keys'), bt = document.getElementById('bottom'); if (!kc || !bt) return;
    const sv = S.on && window.matchMedia && matchMedia('(pointer: fine)').matches ? saveChip() : null;
    if (sv) { if (kc.parentNode !== sv) sv.insertBefore(kc, sv.firstChild); } else if (kc.parentNode !== bt) bt.appendChild(kc);
  }
  function applyOn() {
    html.classList.toggle('sd', S.on); placeTotem(); placeKeys(); hookWorn();
    const g = window.XIEYI && XIEYI.game, R = g && g.renderer; if (R && R.makePaper) { R.paper = R.makePaper(); R.pattern = null; }
    if (g) { g.hudSig = ''; g.nextY = null; }
    rows();
  }
  function rows() {
    const seg = (id, v) => { const b = document.getElementById(id); if (!b) return; for (const x of b.querySelectorAll('button')) x.classList.toggle('on', (x.dataset.v === '1') === v); };
    seg('sd-style', S.on); seg('sd-wash', S.wash); seg('sd-wash-start', S.wash);
    { const b = document.getElementById('sd-vit'); if (b) for (const x of b.querySelectorAll('button')) x.classList.toggle('on', x.dataset.v === S.vmode); }
    { const b = document.getElementById('sd-seal'); if (b) for (const x of b.querySelectorAll('button')) x.classList.toggle('on', x.dataset.v === S.seal); }
    seg('sd-shot', S.shotSeal); seg('pause-quake', S.quake);
  }
  S.set = function (on) { S.on = !!on; put(KEY, S.on); applyOn(); };
  S.setWash = function (on) { S.wash = !!on; put(WKEY, S.wash); rows(); };
  S.hbar = S.vmode === 'row';
  S.setQuake = function (on) { S.quake = !!on; put('xieyi.shake', S.quake); rows(); };   // v0.9.225 使用者定：畫面震動可以關（受擊、雷、撞牆時鏡頭晃的那幾下；紅閃、聲音照舊）
  S.setShotSeal = function (on) { S.shotSeal = !!on; put('xieyi.sdshot', S.shotSeal); rows(); };
  // 截圖蓋印：一方朱文小印（紅字紅框，墨畫在右、蒼生在左），照截圖的短邊取大小，斜斜蓋在右下角（介面的印擺左下角時蓋在左下角）；石章的崩口用幾百個小點擦掉；「乘」上去像印泥
  S.stampShot = function (cv) {
    if (!S.on || !S.shotSeal || !cv || !cv.width) return;
    const x = cv.getContext('2d'), s = Math.max(44, Math.round(Math.min(cv.width, cv.height) * 0.07)), m = Math.round(s * 0.42);
    const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'), red = '#b0362a', bw = Math.max(2, Math.round(s * 0.065));
    g.strokeStyle = red; g.lineWidth = bw; g.lineJoin = 'round';
    g.beginPath(); if (g.roundRect) g.roundRect(bw / 2, bw / 2, s - bw, s - bw, [s * 0.06, s * 0.12, s * 0.05, s * 0.1]); else g.rect(bw / 2, bw / 2, s - bw, s - bw); g.stroke();
    g.fillStyle = red; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + Math.round(s * 0.37) + 'px "LXGW WenKai TC", "BiauKai", "Kaiti TC", serif';
    const at = [['墨', 0.715, 0.29], ['畫', 0.715, 0.71], ['蒼', 0.285, 0.29], ['生', 0.285, 0.71]];
    for (const [ch, ax, ay] of at) g.fillText(ch, s * ax, s * ay + s * 0.02);
    let seed = 9; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < s * 4; i++) { g.globalAlpha = 0.35 + r() * 0.65; g.beginPath(); g.arc(r() * s, r() * s, 0.3 + r() * s * 0.011, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const left = S.seal === 'bl';
    x.save(); x.translate(left ? m + s / 2 : cv.width - m - s / 2, cv.height - m - s / 2); x.rotate(left ? 0.06 : -0.07); x.globalAlpha = 0.92; x.globalCompositeOperation = 'multiply'; x.drawImage(c, -s / 2, -s / 2); x.restore();
  };
  S.setSeal = function (v) { if (SEALS.indexOf(v) < 0) return; S.seal = v; putS('xieyi.sdseal2', v); html.dataset.sdseal = v; rows(); const g = window.XIEYI && XIEYI.game; if (g) g.hudSig = ''; corners(); };
  S.setVit = function (v) { if (VMODES.indexOf(v) < 0) return; S.vmode = v; S.hbar = v === 'row'; putS('xieyi.sdvit', v); html.classList.toggle('sd-hbar', v === 'row'); html.classList.toggle('sd-ring', v === 'ring'); rows(); vitH(); const g = window.XIEYI && XIEYI.game; if (g) g.hudSig = ''; };
  S.setHbar = function (on) { S.setVit(on ? 'row' : 'col'); };   // 舊的開關（測試還用）
  // 左上角：衣甲接在五維那張紙籤底下，紙籤多高（字級、語言、上限都會變）量了寫進 --vit-h（五維自己的點數，跟衣甲同一個 zoom）
  function vitH() { const v = document.getElementById('vitals'); if (!v) return; const cs = getComputedStyle(v), h = Math.ceil(parseFloat(cs.height) || 0), w = Math.ceil(parseFloat(cs.width) || 0); if (h > 0) html.style.setProperty('--vit-h', h + 'px'); if (w > 0) html.style.setProperty('--vit-wr', w + 'px'); }   // --vit-wr：圈環那張紙籤多寬，衣甲照著排

  // —— 右下角一張小籤（使用者：「右下角標上目前的難度等級，以及遊戲進度儲存情況」）：難度與四級裡第幾級；自動存檔（每十息寫開始頁的「繼續遊戲」，v0.9.41 起不寫八格）；
  //    存檔點（暫停面板「存到」最近存進去的那一格，game.mark）。存檔照舊由遊戲自己存，這裡只包一層 save() 記下時刻與成敗
  const LV = { story: 1, easy: 2, normal: 3, hard: 4 }, CN = ['', '一', '二', '三', '四', '五', '六', '七', '八'];
  const hm = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  let svEl = null, svSig = '';
  function saveChip() {
    if (svEl) return svEl; const hud = document.getElementById('hud'); if (!hud) return null;
    svEl = document.createElement('div'); svEl.id = 'sd-save'; svEl.setAttribute('aria-live', 'polite');
    svEl.innerHTML = '<div class="sv-diff"><span class="sv-k"></span><b></b><i class="sv-lv" aria-hidden="true"><s></s><s></s><s></s><s></s></i></div><div class="sv-auto"><span class="sv-dot" aria-hidden="true"></span><span class="sv-t"></span></div><div class="sv-mark"></div>';
    hud.appendChild(svEl); return svEl;
  }
  function hookSave(g) {
    if (!g || g.__sdSave) return; g.__sdSave = true; const orig = g.save;
    g.save = function (slot) {
      const r = orig.apply(this, arguments);
      if (!slot && r !== undefined) { S.autoAt = Date.now(); S.autoOk = r === true; const d = svEl && svEl.querySelector('.sv-dot'); if (d && r === true) { d.classList.add('flash'); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.remove('flash'))); } }
      svSig = ''; chip(); return r;
    };
  }
  function chip() {
    const g = window.XIEYI && XIEYI.game, el = saveChip(); if (!el) return;
    if (!g || !g.diff) { el.classList.add('sv-off'); return; } el.classList.remove('sv-off'); hookSave(g);
    const lv = LV[g.diff.key] || 0, name = tn(g.diff.name); let auto, bad = false;
    if (g.tabGone || (g.ownsSave && !g.ownsSave())) { auto = tr('別的分頁接手了，這裡不再存', 'Another tab took over: not saving here', '別のタブが引き継いだ：ここでは保存しない'); bad = true; }
    else if (S.autoOk === false) { auto = tr('存不進去', 'Couldn’t save', '保存できない'); bad = true; }
    else if (S.autoAt) auto = tr('自動存檔 ' + hm(S.autoAt), 'Saved ' + hm(S.autoAt), '自動保存 ' + hm(S.autoAt));
    else auto = tr('自動存檔：每十息', 'Autosave: every 10 s', '自動保存：十秒ごと');
    const m = g.mark && g.mark.n;   // 存檔點的時刻寫在暫停面板「存到」那幾格上，這裡只寫哪一格（英文不然太寬，1024 寬的畫面會擠到底下那排）
    const mark = g.test ? tr('測試格', 'Test slot', 'テストスロット') : m ? tr('存檔點：第' + CN[m] + '格', 'Save point: slot ' + m, 'セーブ地点：スロット' + m) : tr('存檔點：還沒有', 'No save point yet', 'セーブ地点：まだない');
    const sig = [lv, name, auto, bad, mark, !!m, (window.EN && EN.lang === 'en' ? '' : tr('難度', 'Difficulty', '難易度'))].join('|'); if (sig === svSig) { corners(); return; } svSig = sig;
    el.querySelector('.sv-k').textContent = (window.EN && EN.lang === 'en' ? '' : tr('難度', 'Difficulty', '難易度')); el.querySelector('.sv-diff b').textContent = name;   // 英文只寫名字與四格（Mortal Realm 已經夠長）
    el.querySelectorAll('.sv-lv s').forEach((x, i) => x.classList.toggle('on', i < lv));
    el.querySelector('.sv-t').textContent = auto; el.querySelector('.sv-auto').classList.toggle('bad', bad);
    const mk = el.querySelector('.sv-mark'); mk.textContent = mark; mk.classList.toggle('none', !m && !g.test);
    corners();
  }
  // 底下那排（具欄＋囊）在 1500–1700 寬的畫面上一排拉到快碰兩邊：照左下的印、右下的小籤量了留出兩角（--sd-padL／--sd-padR），排不下就折成兩行
  // v0.9.210（使用者看 Steam 截圖：「這個地方重疊了」）：右下角排成一疊，彼此不壓——
  //   一、底下那排照舊只讓左下的印、右下的小籤（--sd-padL／--sd-padR），先照這樣排好、量它的格子實際伸到哪（.rowline 撐滿整排寬，量裡面的）
  //   二、船艙（#hold，原本離底 44 點，壓著這張小籤、也壓著底下那排的右端）疊在小籤正上方（--hold-b）；這樣會壓到底下那排，就抬到那排上面（底下那排不用讓、不折行）；
  //       抬上去頂著右上那一欄（小地圖、膽氣）時，才疊回小籤上、改由底下那排讓開它；疊在小籤上也頂著那一欄，小籤先收起（.sv-yield），船艙坐小籤的位置
  //   三、紅框（#debuffs：落水、倦）照舊離底 260 點；壓到這一疊或頂著右上那一欄，就改疊在這一疊正上方；還擺不下，擺到這一疊左邊、底下那一疊（命條、面前、具欄、囊）上面（--db-r）
  //   四、底下那排右邊留的寬：照舊只讓小籤；船艙沒抬上去、紅框擺到跟它同高時，才連那幾塊一起讓（照伸得最左的那塊）
  //   船艙與紅框照視窗高度放大（style.css 三的 --hudz），離底、離右的點數也跟著放大：寫進去之前先除掉縮放
  const zoomOf = (el) => parseFloat(getComputedStyle(el).zoom) || 1;
  const setVar = (k, v) => { if (v == null) { if (html.style.getPropertyValue(k)) html.style.removeProperty(k); } else if (html.style.getPropertyValue(k) !== v) html.style.setProperty(k, v); };
  const GAP = 10;
  const shown = (el) => !!el && !el.classList.contains('hidden') && el.getClientRects().length > 0;
  const rowBoxes = () => {   // 底下那排（具欄＋囊）每一塊的外框：標籤、具欄、囊（折兩行時各自量）
    const out = [];
    for (const rl of document.querySelectorAll('#bottom > .rowline')) if (shown(rl)) for (const k of [...rl.children].flatMap(x => x.classList.contains('rowgrp') ? [...x.children] : [x])) { if (!k.getClientRects().length) continue; const q = k.getBoundingClientRect(); if (q.width > 1 && q.height > 1) out.push(q); }
    return out;
  };
  function corners() {
    const fine = window.matchMedia && matchMedia('(pointer: fine)').matches; if (!fine || !S.on) { for (const k of ['--sd-padL', '--sd-padR', '--hold-b', '--db-b', '--db-r']) html.style.removeProperty(k); if (svEl) svEl.classList.remove('sv-yield'); return; }
    html.classList.toggle('sd-asym', innerWidth >= 1800);   // 寬的畫面兩角各留各的（底下那排照舊一排排得下，不折兩行）；窄的兩邊留一樣寬，「面前」那一行才在正中、不往左邊那一列擠。先定好，底下那排才量得準
    const seal = document.getElementById('seal'), sr = S.seal === 'bl' && seal && seal.getClientRects().length && getComputedStyle(seal).display !== 'none' ? seal.getBoundingClientRect() : null;
    if (svEl) svEl.classList.remove('sv-yield');   // 先照常露出來量，擺不下才再收
    let vr = svEl && svEl.getClientRects().length && !svEl.classList.contains('sv-off') ? svEl.getBoundingClientRect() : null;
    const tr = document.getElementById('topright'), cp = document.getElementById('companions');
    const colB = Math.max(shown(tr) ? tr.getBoundingClientRect().bottom : 0, shown(cp) ? cp.getBoundingClientRect().bottom : 0) + 8;   // 右上那一欄（狀態列、鈕、珠、小地圖、膽氣、同伴）的底，再留八點
    // 一、底下那排先照「只讓印與小籤」排
    const L = sr ? Math.ceil(sr.right + 14) : 16, R0 = vr ? Math.ceil(innerWidth - vr.left + 14) : 16;
    setVar('--sd-padL', L + 'px'); setVar('--sd-padR', R0 + 'px');
    const rows = rowBoxes();   // 寫了 --sd-padR 再量，量到的是照舊排的
    // 二、船艙
    const hold = document.getElementById('hold'), db = document.getElementById('debuffs');
    let hr = null, yieldRows = false;
    if (hold) {
      const hz = zoomOf(hold), put = (b) => setVar('--hold-b', b == null ? null : Math.ceil(b / hz) + 'px');
      put(vr ? innerHeight - vr.top + GAP : null);   // 疊在小籤正上方；藏著時也先擺好，露出來那一下不疊
      if (shown(hold)) {
        hr = hold.getBoundingClientRect();   // 寫了 --hold-b 再讀外框，讀到的是挪過的
        const col = rows.filter(q => q.right + GAP > hr.left && q.left < hr.right + GAP);   // 底下那排跟船艙左右疊著的那幾塊
        if (col.some(q => q.bottom + GAP > hr.top && q.top < hr.bottom + GAP)) {
          const up = innerHeight - Math.min(...col.map(q => q.top)) + GAP;   // 抬到那幾塊上面
          if (innerHeight - up - hr.height >= colB) { put(up); hr = hold.getBoundingClientRect(); } else yieldRows = true;
        }
        if (hr.top < colB && vr) { svEl.classList.add('sv-yield'); put(innerHeight - vr.bottom); hr = hold.getBoundingClientRect(); vr = null; yieldRows = true; }
      }
    }
    const base = hr || vr;   // 這一疊最上面那一塊
    // 三、紅框
    let dr = null;
    if (db) {
      const dz = zoomOf(db); let b = null, r = null;
      if (base) {
        const above = innerHeight - base.top + GAP, dft = 260 * dz;   // 疊在這一疊上面的離底點數；紅框原本的離底點數
        if (shown(db)) {
          const dh = db.getBoundingClientRect().height, fits = (bt) => innerHeight - bt - dh >= colB;
          if (dft >= above && fits(dft)) b = null;   // 原位既不壓這一疊、也不頂著右上那一欄：照舊
          else if (fits(above)) b = above;
          else { const tops = [...document.querySelectorAll('#bottom > *')].filter(shown).map(e => e.getBoundingClientRect().top), bt = tops.length ? Math.min(...tops) : base.top; b = innerHeight - Math.min(bt, base.bottom) + GAP; r = innerWidth - base.left + GAP; }
        } else if (dft < above) b = above;   // 藏著時先照「不壓這一疊」擺好；露出來時 game.js 會再叫一次這裡
      }
      setVar('--db-b', b == null ? null : Math.ceil(b / dz) + 'px'); setVar('--db-r', r == null ? null : Math.ceil(r / dz) + 'px');
      dr = shown(db) ? db.getBoundingClientRect() : null;
    }
    // 四、底下那排右邊留的寬
    const rowTop = rows.length ? Math.min(...rows.map(q => q.top)) : innerHeight;
    let left = Infinity; for (const q of [vr, yieldRows ? hr : null, dr]) if (q && q.bottom > rowTop) left = Math.min(left, q.left);   // 跟底下那排同高的才要讓
    setVar('--sd-padR', Math.max(R0, left < Infinity ? Math.ceil(innerWidth - left + 14) : 16) + 'px');
  }
  S.corners = corners;   // v0.9.210：船艙一露出來、行數一變（game.js 的 buildHold()），不等下一回合的 tick 就重排

  // —— 起始頁：先只給選單；點「新的一局」才出難度、種子、落筆（還沒有存檔時直接攤開）
  function startPage() {
    const card = document.getElementById('sd-card'), btn = document.getElementById('sd-new'), live = document.getElementById('live'), start = document.getElementById('start'); if (!card || !btn) return;
    const hasSave = () => !!live && !live.classList.contains('empty');
    const isOpen = () => card.classList.contains('sd-open');
    const show = (v) => { card.classList.toggle('sd-open', v); btn.classList.toggle('on', v); btn.setAttribute('aria-expanded', v ? 'true' : 'false'); if (start) start.classList.toggle('sd-open', v); fitStart(); };
    let touched = false;   // 玩家自己開合過就不再替他開合；沒動過時照「有沒有存檔」（存檔那格比這裡晚畫出來，畫好了再對一次）
    show(!hasSave());
    btn.addEventListener('click', () => { touched = true; show(!isOpen()); if (isOpen()) { const b = document.getElementById('btn-new'); if (b) b.focus({ preventScroll: true }); } });
    if (window.MutationObserver && live) new MutationObserver(() => { if (!hasSave()) { if (!isOpen()) show(true); } else if (!touched && isOpen()) show(false); }).observe(live, { attributes: true, attributeFilter: ['class'] });
    // 「繼續遊戲」整條都點得到（大字就是原本的「繼續遊戲」鈕，底下那行摘要也算）
    if (live) live.addEventListener('click', (ev) => { if (ev.target.closest('button, a')) return; const go = live.querySelector('.live-go'); if (go && !go.disabled) go.click(); });
    // 起始頁：Enter 照舊（v0.9.62 起）——有「繼續遊戲」就接著玩，沒有存檔時這張本來就攤著、Enter 是落筆；攤開時 Esc 收起（還沒有存檔時一直攤著）。
    //   v0.9.190：試做時 Enter 先攤開「新的一局」，有存檔的人按 Enter 就不再接著玩；搬進遊戲時改回老規矩
    const alone = () => { if (!start || start.classList.contains('hidden') || (window.XIEYI && XIEYI.game)) return false; for (const o of document.querySelectorAll('.overlay')) if (o !== start && !o.classList.contains('hidden') && getComputedStyle(o).display !== 'none') return false; return true; };
    window.addEventListener('keydown', (ev) => {
      if (!alone()) return;
      if (ev.code === 'Escape' && isOpen() && hasSave()) { ev.preventDefault(); ev.stopImmediatePropagation(); touched = true; show(false); btn.focus({ preventScroll: true }); }
    }, true);
  }

  // —— 下一步：鈕上直接寫出最建議的那一步；按鍵說明：平常收起來，引路教著的時候照舊攤開
  let lastNext = '';
  function tick() {
    const g = window.XIEYI && XIEYI.game, nt = document.getElementById('sd-next-t');
    if (g && nt && g.nextSteps && !g.paused) {
      let t = ''; try { const s = g.nextPick ? g.nextPick() : g.nextSteps(); t = s && s[0] ? (s[0].t || '') : ''; } catch (e) { t = ''; }
      if (t !== lastNext) { lastNext = t; nt.textContent = t; }
    }
    const tut = !!(window.TUT && TUT.step);
    html.classList.toggle('sd-keys', S.keysOpen || tut);
    const kc = document.getElementById('sd-keys'); if (kc) kc.setAttribute('aria-expanded', S.keysOpen ? 'true' : 'false');
    chip();
  }

  // —— 暫停面板照「一 中卡分頁」（2026-12-05 使用者：「跟著你的建議走」）：原本的元素一個不少，只包進左欄（#sd-prail）與三頁（.sd-page：存到、設定、難度）；
  //    試做關掉時包裝層是 display: contents、新加的東西藏起來（style.css 十一），排法照舊。換頁記在 xieyi.sdppage（第一次是存到）；
  //    手柄 L1／R1 換頁借 pad.js 的 tabStep：三顆換頁鈕單獨一排、亮著的那顆是面板裡第一顆 .on
  const PPAGES = ['save', 'set', 'diff'];
  S.ppage = getS('xieyi.sdppage', 'save', PPAGES);
  function pauseUI() {
    const $ = (id) => document.getElementById(id), pn = document.querySelector('#pause > .panel'); if (!pn || $('sd-prail') || !$('pause-resume')) return;
    const mk = (tag, attrs, inner) => { const e = document.createElement(tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (inner != null) e.innerHTML = inner; return e; };
    const wrap = (first, last, box) => { if (!first || !last) return null; pn.insertBefore(box, first); let n = first; while (n) { const nx = n.nextElementSibling; box.appendChild(n); if (n === last) break; n = nx; } return box; };
    const h1 = pn.querySelector(':scope > h1'), acts = $('pause-resume').parentElement;
    wrap(h1, acts, mk('div', { id: 'sd-prail' }));
    const nav = mk('div', { id: 'sd-pnav', role: 'tablist' });
    for (const [k, zh, en, ja] of [['save', '存到', 'Save to', 'ここに保存'], ['set', '設定', 'Settings', '設定'], ['diff', '難度', 'Difficulty', '難易度']])
      nav.appendChild(mk('button', { type: 'button', class: 'ghost', 'data-pg': k, role: 'tab' }, '<span data-en="' + en + '" data-ja="' + ja + '">' + zh + '</span>' + (k === 'diff' ? '<small id="sd-pdiff"></small>' : '')));
    $('pause-resume').after(nav); nav.after(mk('i', { class: 'sd-psep', 'aria-hidden': 'true' }));
    const setPg = wrap($('pause-langs'), $('pause-totem-row'), mk('div', { id: 'sd-pg-set', class: 'sd-page', 'data-pg': 'set' }));
    const diffPg = wrap($('pause-lhb'), $('pause-idle-note'), mk('div', { id: 'sd-pg-diff', class: 'sd-page', 'data-pg': 'diff' }));
    const savePg = wrap($('pause-next').previousElementSibling, $('pause-export').parentElement, mk('div', { id: 'sd-pg-save', class: 'sd-page', 'data-pg': 'save' }));
    if (!setPg || !diffPg || !savePg) return;
    const head = (zh, en, ja) => mk('div', { class: 'sd-ph' }, '<h2 data-en="' + en + '" data-ja="' + ja + '">' + zh + '</h2><span class="esc" data-en="<kbd>Esc</kbd> back to the game" data-ja="<kbd>Esc</kbd> でゲームに戻る"><kbd>Esc</kbd> 回到遊戲</span>');
    setPg.prepend(head('設定', 'Settings', '設定')); diffPg.prepend(head('難度', 'Difficulty', '難易度')); savePg.prepend(head('存到', 'Save to', 'ここに保存'));
    for (const [g, zh, en, ja] of [['view', '畫面', 'Display', '画面'], ['sound', '聲音', 'Sound', '音'], ['ctl', '操作', 'Controls', '操作'], ['style', '畫風', 'Art style', '画風']])
      setPg.appendChild(mk('div', { class: 'sd-gt', 'data-g': g, 'data-en': en, 'data-ja': ja }, zh));
    // 文字：四種排一排（照起始頁那一組的 data-lang／data-enlang／data-jalang，點了就換、亮哪顆由 i18n.js、en.js 管）
    setPg.appendChild(mk('div', { class: 'row', id: 'sd-langs' }, '<span class="dim lab" data-en="Text" data-ja="言語">文字</span><span class="seg" data-noconv data-han><button type="button" data-lang="hant">繁體</button><button type="button" data-lang="hans">简体</button><button type="button" data-enlang="en">English</button><button type="button" data-jalang="ja" lang="ja">日本語</button></span>'));
    // 手柄：從左欄搬進「操作」（點了就是原本那顆 #pause-pad）
    const padRow = mk('div', { class: 'row', id: 'sd-padrow' }, '<span class="dim lab" data-en="Gamepad" data-ja="パッド">手柄</span><button type="button" class="ghost" data-en="Gamepad setup…" data-ja="パッドの設定…">手柄設定…</button>');
    padRow.querySelector('button').addEventListener('click', () => { const b = $('pause-pad'); if (b) b.click(); });
    setPg.appendChild(padRow);
    // 觸控：「搖桿與按鈕：開／關」那顆換成開、關兩格（跟聲音一樣）
    const touchSync = () => { const sg = $('sd-touch'); if (!sg || !window.TOUCH) return; const on = !!TOUCH.pref(); for (const x of sg.querySelectorAll('button')) x.classList.toggle('on', (x.dataset.v === '1') === on); };
    { const tp = $('pause-touch'); if (tp) { const sg = mk('span', { class: 'seg', id: 'sd-touch' }, '<button type="button" data-v="1" data-en="On" data-ja="オン">開</button><button type="button" data-v="0" data-en="Off" data-ja="オフ">關</button>'); tp.after(sg);
      sg.addEventListener('click', (ev) => { const x = ev.target.closest('button'); if (!x || !window.TOUCH) return; TOUCH.setPref(x.dataset.v === '1'); touchSync(); }); } }
    // 說明列：指到（滑鼠）、停在（手柄、Tab）、點一下的那一行，就說那一行；那一行原本的說明照語言換好了，直接拿
    const note = mk('div', { id: 'sd-pnote', 'aria-live': 'polite' }); setPg.appendChild(note);
    const NOTES = {
      'sd-langs': ['隨時能換，這台機器記得選了哪一種。', 'Change it any time; this device remembers your choice.', 'いつでも変えられ、この端末が選んだものを覚えている。'],
      'sd-padrow': ['手柄的讀數、按鈕布局，再教一遍。', 'Gamepad readout and layout, and a short setup.', 'ゲームパッドの読み取り値と配置、設定のやり直し。'],
    };   // v0.9.190：淡彩、截圖蓋印那兩行的說明照它們自己那一句（.dim.small）
    let cur = null;
    const show = (row) => {
      cur = row || null; for (const r of setPg.querySelectorAll(':scope > .row')) r.classList.toggle('sd-f', r === cur);
      note.textContent = ''; if (!cur) { note.textContent = T3('指到哪一行，這裡就說那一行。', 'Point at a row to see what it does.', '行を指すと、ここに説明が出る。'); return; }
      const lab = cur.querySelector('.lab'), n = cur.querySelector(':scope > .dim.small:not(.lab):not(#pause-textsize-cap):not(.vol-val)');
      let t = n ? n.textContent.trim() : ''; if (!t) { const a = cur.querySelector('input[type=range]'); t = a ? a.title : ''; }
      if (!t && NOTES[cur.id]) t = T3.apply(null, NOTES[cur.id]);
      const b = document.createElement('b'); b.textContent = lab ? lab.textContent : ''; note.appendChild(b); note.appendChild(document.createTextNode(t));
    };
    const pick = (ev) => { const r = ev.target.closest && ev.target.closest('#sd-pg-set > .row'); if (r && r !== cur) show(r); };
    setPg.addEventListener('pointerover', pick); setPg.addEventListener('focusin', pick); setPg.addEventListener('pointerdown', pick);
    // 換頁
    const setPage = (k) => { if (PPAGES.indexOf(k) < 0) k = 'save'; S.ppage = k; putS('xieyi.sdppage', k);
      for (const pg of pn.querySelectorAll('.sd-page')) pg.classList.toggle('on', pg.dataset.pg === k);
      for (const b of nav.querySelectorAll('button')) { const on = b.dataset.pg === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); } };
    nav.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-pg]'); if (b) setPage(b.dataset.pg); });
    S.setPage = setPage; setPage(S.ppage);
    // 打開暫停時：左欄「難度」後面寫這一局的難度、觸控那兩格對上、說明列回到提示
    const refresh = () => { const g = window.XIEYI && XIEYI.game, d = $('sd-pdiff'); if (d) d.textContent = g && g.diff ? (window.tn ? tn(g.diff.name) : g.diff.name) : ''; touchSync(); show(cur); };
    new MutationObserver(() => { if (!$('pause').classList.contains('hidden')) refresh(); }).observe($('pause'), { attributes: true, attributeFilter: ['class'] });
    if (window.EN && EN.onChange) EN.onChange(refresh);
    if (window.EN && EN.apply && EN.on) EN.apply(pn);   // 新加的字照現在的語言換
    if (window.I18N && I18N.sync) I18N.sync(); if (window.EN && EN.sync) EN.sync();
    refresh(); S.pauseRefresh = refresh;
  }

  function wire() {
    hudScale(); window.addEventListener('resize', () => { hudScale(); corners(); });
    // 右上那四顆鈕（暫停、地圖、農書、吐槽）跟四顆珠合成一塊（使用者：「放到四顆珠正上方並優化表現形式」）：#sd-dock 包住 .hudbtns 與 #jingbeads，鈕在上、珠在下；
    // 試做關掉或觸控時 #sd-dock 是 display: contents，排法照舊（鈕照舊排在右上那一欄最後，style.css 的 order: 9）
    { const top = document.getElementById('topright'), hb = top && top.querySelector('.hudbtns'), jb = document.getElementById('jingbeads');
      if (top && hb && jb && !document.getElementById('sd-dock')) { const d = document.createElement('div'); d.id = 'sd-dock'; top.insertBefore(d, jb); d.appendChild(hb); d.appendChild(jb); } }
    applyOn(); startPage(); pauseUI();
    for (const [id, fn] of [['sd-wash', S.setWash], ['sd-wash-start', S.setWash], ['sd-shot', S.setShotSeal], ['pause-quake', S.setQuake]]) { const b = document.getElementById(id); if (b) b.addEventListener('click', (ev) => { const x = ev.target.closest('button'); if (x) fn(x.dataset.v === '1'); }); }   // v0.9.190：留下玩家用得到的兩個開關
    const kc = document.getElementById('sd-keys'); if (kc) kc.addEventListener('click', () => { S.keysOpen = !S.keysOpen; tick(); });
    setInterval(() => { tick(); fitStart(); }, 700); tick();
    if (window.EN && EN.onChange) EN.onChange(() => setTimeout(fitStart, 0));   // 換語言：英文、日文較長，起始頁再量一次
    if (document.fonts) { document.fonts.ready.then(() => fitStart()); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => fitStart()); }   // 字型晚一點載完，字變寬：再量
    if (window.MutationObserver) new MutationObserver(() => fitStart()).observe(html, { attributes: true, attributeFilter: ['lang', 'data-fs'] });   // 語言、字級一換就量（--sdz 寫在 style，不在這裡面，不會自己叫自己）
    for (const ms of [120, 400]) setTimeout(fitStart, ms);
    { const v = document.getElementById('vitals'); if (v && window.ResizeObserver) new ResizeObserver(vitH).observe(v, { box: 'border-box' }); vitH(); }
    // buff 四行排在六甲右邊，字放大時「打獸（山海衣）」要折行：只在「（」前面折（style.css 讓中文不在字與字之間折），不折成「打獸（山海／衣）」
    { const ws = document.getElementById('wornstats'), wbr = () => { for (const sp of ws.querySelectorAll('div > span')) { if (sp.querySelector('wbr')) continue; const h = sp.innerHTML, h2 = h.replace(/([\u3041-\u3096])([\u30a1-\u30fa\u30fc])/g, '$1<wbr>$2').replace(/(.)（/, '$1<wbr>（'); if (h2 !== h) sp.innerHTML = h2; } };   // 只在「（」前、日文平假名接片假名處（受ける｜ダメージ）折
      if (ws && window.MutationObserver) { new MutationObserver(wbr).observe(ws, { childList: true, subtree: true, characterData: true }); wbr(); } }   // 量外框：字級只放大內距時內容不變，量內容會漏掉
  }
  html.classList.add('sd-start'); if (S.on) html.classList.add('sd'); html.classList.toggle('sd-hbar', S.vmode === 'row'); html.classList.toggle('sd-ring', S.vmode === 'ring'); html.dataset.sdseal = S.seal;
  if (window.XIEYI_SD_BG) html.style.setProperty('--sd-bg', 'url("' + window.XIEYI_SD_BG + '")');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  S.T = T3;
})();

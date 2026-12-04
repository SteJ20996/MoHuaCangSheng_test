// style-demo.js —— 畫風試做（2026-12-04 使用者：「好照你的建議 做一版demo」）
// 照樣稿（claude.ai 的「墨畫蒼生 介面樣稿」）裡建議的那一組：以甲「宣紙水墨」為底，借乙的地形淡彩（調淡、可以開關），借丙的「按鍵說明平常收起來」；
// 另加三樣不管哪種畫風都該做的：介面照視窗高度放大（1080 的螢幕上原本只有 1 倍）、起始頁分兩步（先選單、點「新的一局」才出難度與種子）、灰字加深。
// 這一份只在試做的分支（claude/xieyi-style-demo），不合進 ch1／main；遊戲的規則一樣不動，只換畫法與介面。
// 暫停面板「畫風：試做／原本」可以當場切回原本的畫法比較（起始頁一律是試做的樣子）；「淡彩：開／關」只管地形底下那一層顏色。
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
  // seal：紅印怎麼擺（使用者：「但是印章這個能不能改」）——corner 小印蓋在五維紙籤右上角（預設）、sign 挪到右下角當落款、none 不要、orig 原樣
  const SEALS = ['corner', 'sign', 'none', 'orig'];
  // 2026-12-04 使用者：「其他類似類型遊戲的介面有出現遊戲名嗎……如果合適並能優化整個介面，我們就不需要這個印章了」——
  // 同類的生存建造遊戲（Don't Starve、Terraria、Valheim、Stardew Valley、Minecraft）遊戲中的介面都不放遊戲名；會放遊戲名的是拍照模式與截圖，
  // 而且多半做成可以關的選項（一律自動蓋上、又蓋得大的，玩家會嫌）。所以介面上預設不要印，改成截圖時在右下角蓋一方小印（shotSeal，可關）。
  const S = window.XIEYI_STYLE = { on: get(KEY, true), wash: get(WKEY, true), hbar: get('xieyi.sdhbar', false), seal: getS('xieyi.sdseal', 'none', SEALS), shotSeal: get('xieyi.sdshot', true), keysOpen: false };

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

  // —— 「人」外面一圈乾筆圓相：起筆重、收筆飛白，一格大小變了才重畫
  let ensoC = null, ensoT = 0;
  function makeEnso(T) {
    const R0 = T * 0.8, P = Math.ceil(R0 + 8), c = document.createElement('canvas'); c.width = c.height = P * 2;
    const x = c.getContext('2d'); let seed = 5; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const N = 120; x.fillStyle = '#1c1a17';
    for (let i = 0; i < N; i++) {
      const f = i / N, a = -0.42 * Math.PI + f * 1.84 * Math.PI, rr = R0 * (1 + 0.035 * Math.sin(f * 9));
      x.globalAlpha = (0.55 - 0.4 * f) * (r() < 0.06 + f * 0.5 ? 0.25 : 1);
      x.beginPath(); x.arc(P + Math.cos(a) * rr, P + Math.sin(a) * rr, T * (0.075 * (1 - 0.7 * f)) + 0.5, 0, Math.PI * 2); x.fill();
    }
    ensoC = c; ensoT = T;
  }
  S.enso = function (ctx, px, py, T) {
    if (!S.on) return; if (!ensoC || ensoT !== T) makeEnso(T);
    ctx.save(); ctx.globalAlpha = 0.85; ctx.drawImage(ensoC, px - ensoC.width / 2, py - ensoC.height / 2); ctx.restore();
  };

  // —— 地形淡彩（乙，調淡）：一格一點的小圖，放大時兩格之間自己暈開；用「乘」疊在紙上，字照舊寫在上面
  // 只染幾種「成片」的地：樹林淡綠、水淡藍、山淡青灰、田淡黃、雪、沼；草地、沙、石照舊是紙（第一版連草也染，整張紙髒成一片，2026-12-04 截圖看過改掉）
  const WASH = {
    '木': [222, 236, 214], '果': [222, 236, 214], '竹': [216, 234, 210], '柘': [222, 236, 214], '茶': [224, 236, 214], '林': [210, 230, 204], '森': [198, 222, 194],
    '水': [212, 228, 240], '淼': [196, 216, 236], '山': [222, 226, 234], '田': [244, 238, 206], '苗': [238, 240, 206], '秀': [238, 240, 206], '稻': [244, 236, 200], '黍': [244, 236, 200],
    '雪': [244, 247, 250], '沼': [230, 232, 210],
  };
  let wc = null, wx = null, wimg = null;
  S.drawWash = function (R, g, ox, oy, x0, x1, y0, y1) {
    if (!S.on || !S.wash) return;
    const W = x1 - x0 + 1, H = y1 - y0 + 1, T = R.tile, world = g.world; if (W <= 0 || H <= 0) return;
    if (!wc || wc.width !== W || wc.height !== H) { wc = document.createElement('canvas'); wc.width = W; wc.height = H; wx = wc.getContext('2d'); wimg = wx.createImageData(W, H); }
    const d = wimg.data, DB = window.G && G.DB;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = world.get(x0 + x, y0 + y); let c = WASH[ch];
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
    html.style.setProperty('--sdz', k.toFixed(3));
  }

  function applyOn() {
    html.classList.toggle('sd', S.on);
    const g = window.XIEYI && XIEYI.game, R = g && g.renderer; if (R && R.makePaper) { R.paper = R.makePaper(); R.pattern = null; }
    if (g) { g.hudSig = ''; g.nextY = null; }
    rows();
  }
  function rows() {
    const seg = (id, v) => { const b = document.getElementById(id); if (!b) return; for (const x of b.querySelectorAll('button')) x.classList.toggle('on', (x.dataset.v === '1') === v); };
    seg('sd-style', S.on); seg('sd-wash', S.wash); seg('sd-wash-start', S.wash); seg('sd-vit', S.hbar);
    { const b = document.getElementById('sd-seal'); if (b) for (const x of b.querySelectorAll('button')) x.classList.toggle('on', x.dataset.v === S.seal); }
    seg('sd-shot', S.shotSeal);
  }
  S.set = function (on) { S.on = !!on; put(KEY, S.on); applyOn(); };
  S.setWash = function (on) { S.wash = !!on; put(WKEY, S.wash); rows(); };
  S.setShotSeal = function (on) { S.shotSeal = !!on; put('xieyi.sdshot', S.shotSeal); rows(); };
  // 截圖蓋印：一方朱文小印（紅字紅框，墨畫在右、蒼生在左），照截圖的短邊取大小，斜斜蓋在右下角；石章的崩口用幾百個小點擦掉；「乘」上去像印泥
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
    x.save(); x.translate(cv.width - m - s / 2, cv.height - m - s / 2); x.rotate(-0.07); x.globalAlpha = 0.92; x.globalCompositeOperation = 'multiply'; x.drawImage(c, -s / 2, -s / 2); x.restore();
  };
  S.setSeal = function (v) { if (SEALS.indexOf(v) < 0) return; S.seal = v; putS('xieyi.sdseal', v); html.dataset.sdseal = v; rows(); const g = window.XIEYI && XIEYI.game; if (g) g.hudSig = ''; };
  S.setHbar = function (on) { S.hbar = !!on; put('xieyi.sdhbar', S.hbar); html.classList.toggle('sd-hbar', S.hbar); rows(); vitH(); const g = window.XIEYI && XIEYI.game; if (g) g.hudSig = ''; };
  // 左上角：衣甲接在五維那張紙籤底下，紙籤多高（字級、語言、上限都會變）量了寫進 --vit-h（五維自己的點數，跟衣甲同一個 zoom）
  function vitH() { const v = document.getElementById('vitals'); if (!v) return; const h = Math.ceil(parseFloat(getComputedStyle(v).height) || 0); if (h > 0) html.style.setProperty('--vit-h', h + 'px'); }

  // —— 起始頁：先只給選單；點「新的一局」才出難度、種子、落筆（還沒有存檔時直接攤開）
  function startPage() {
    const card = document.getElementById('sd-card'), btn = document.getElementById('sd-new'), live = document.getElementById('live'), start = document.getElementById('start'); if (!card || !btn) return;
    const hasSave = () => !!live && !live.classList.contains('empty');
    const isOpen = () => card.classList.contains('sd-open');
    const show = (v) => { card.classList.toggle('sd-open', v); btn.classList.toggle('on', v); btn.setAttribute('aria-expanded', v ? 'true' : 'false'); if (start) start.classList.toggle('sd-open', v); };
    let touched = false;   // 玩家自己開合過就不再替他開合；沒動過時照「有沒有存檔」（存檔那格比這裡晚畫出來，畫好了再對一次）
    show(!hasSave());
    btn.addEventListener('click', () => { touched = true; show(!isOpen()); if (isOpen()) { const b = document.getElementById('btn-new'); if (b) b.focus({ preventScroll: true }); } });
    if (window.MutationObserver && live) new MutationObserver(() => { if (!hasSave()) { if (!isOpen()) show(true); } else if (!touched && isOpen()) show(false); }).observe(live, { attributes: true, attributeFilter: ['class'] });
    // 「繼續遊戲」整條都點得到（大字就是原本的「繼續遊戲」鈕，底下那行摘要也算）
    if (live) live.addEventListener('click', (ev) => { if (ev.target.closest('button, a')) return; const go = live.querySelector('.live-go'); if (go && !go.disabled) go.click(); });
    // 起始頁只露著選單時：Enter 先攤開「新的一局」（攤開了才是落筆）；攤開時 Esc 收起（還沒有存檔時一直攤著）
    const alone = () => { if (!start || start.classList.contains('hidden') || (window.XIEYI && XIEYI.game)) return false; for (const o of document.querySelectorAll('.overlay')) if (o !== start && !o.classList.contains('hidden') && getComputedStyle(o).display !== 'none') return false; return true; };
    window.addEventListener('keydown', (ev) => {
      if (!alone()) return;
      const tgt = ev.target, onCtl = tgt && tgt !== document.body && tgt.closest && tgt.closest('button, a[href], select, summary, input, textarea');
      if (ev.code === 'Enter' && !isOpen() && !onCtl) { ev.preventDefault(); ev.stopImmediatePropagation(); touched = true; show(true); const b = document.getElementById('btn-new'); if (b) b.focus({ preventScroll: true }); }
      else if (ev.code === 'Escape' && isOpen() && hasSave()) { ev.preventDefault(); ev.stopImmediatePropagation(); touched = true; show(false); btn.focus({ preventScroll: true }); }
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
    const chip = document.getElementById('sd-keys'); if (chip) chip.setAttribute('aria-expanded', S.keysOpen ? 'true' : 'false');
  }

  function wire() {
    hudScale(); window.addEventListener('resize', hudScale);
    applyOn(); startPage();
    { const b = document.getElementById('sd-seal'); if (b) b.addEventListener('click', (ev) => { const x = ev.target.closest('button'); if (x) S.setSeal(x.dataset.v); }); }
    for (const [id, fn] of [['sd-style', S.set], ['sd-wash', S.setWash], ['sd-wash-start', S.setWash], ['sd-vit', S.setHbar], ['sd-shot', S.setShotSeal]]) { const b = document.getElementById(id); if (b) b.addEventListener('click', (ev) => { const x = ev.target.closest('button'); if (x) fn(x.dataset.v === '1'); }); }
    const chip = document.getElementById('sd-keys'); if (chip) chip.addEventListener('click', () => { S.keysOpen = !S.keysOpen; tick(); });
    setInterval(tick, 700); tick();
    { const v = document.getElementById('vitals'); if (v && window.ResizeObserver) new ResizeObserver(vitH).observe(v); vitH(); }
  }
  html.classList.add('sd-start'); if (S.on) html.classList.add('sd'); if (S.hbar) html.classList.add('sd-hbar'); html.dataset.sdseal = S.seal;
  if (window.XIEYI_SD_BG) html.style.setProperty('--sd-bg', 'url("' + window.XIEYI_SD_BG + '")');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  S.T = T3;
})();

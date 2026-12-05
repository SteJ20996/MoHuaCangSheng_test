// textsize.js —— 字級（v0.9.184）
// 使用者：「上線 然後做下一步」（下一步＝〈二百六十三〉之後建議的字級設定）。暫停面板加一排 100%／115%／130%，每台裝置各記各的（xieyi.textsize）。
// v0.9.189 使用者：「整個遊戲需要增加 90% 和 80% 字體大小的選項」——多兩級縮小的（80%、90%）。13 點的下限是 100% 的（〈二百五十九〉）；玩家自己選小的，就照選的縮。
//   畫面四周擺不下時的封頂（hud()）只管放大的那幾級，不會替玩家縮到 100% 以下。
// 為什麼：同樣是 13 點，英文看起來比漢字小一截（介面字型的大寫字母約 0.73 個字高、小寫 x 約 0.52，13 點的大寫約 9.5 像素）；Valve 的 Steam Deck
// 相容性審查在 1280×800 下要最小的字至少 9 像素高、建議 12 像素，並建議讓玩家自己調字級（見 docs/DAILY.md〈二百六十四〉）；接電視、眼力不好的人 13 點也吃力。
// 做法：只放大字。載入時把樣式表裡每一條字級裡的點數（px）改寫成「原值 × var(--fs)」，換字級只改 :root 的 --fs，不必重排每一條。
//   - 不跟著放大的：框是固定大小、字放大了會出框的那幾塊，在 style.css 把 --fs 設回 1（觸控鈕、格子、紅印、魂環、珠）；地圖與地上的字畫在畫布上，本來就不受影響。
//   - 行高多是倍數或 em，字放大，行距跟著放大；寫在簡寫裡的點數行高（生存之道專題卡的大字）跟字級一起乘；珠的問號寫死行高，但珠整塊不放大。
//   - 簡寫 font: 裡帶 var() 的（樣式表裡有一百多條），font-size 讀不到，改寫整條簡寫（v0.9.184 量的時候抓到：電腦上「面前」、狀態列原本沒跟著放大）。
//   - 框裝不下照舊：說話照實際高度分頁（talkFit），其餘小框照 ASK_PG 分頁；觸控鈕照畫面重排（FIT）。
//   - v0.9.185 使用者選乙：最小的手機（iPhone SE 一代橫拿、直拿轉橫的 SE）放大了擺不下時，畫面四周常駐的介面（#hud：命條、狀態列、
//     底下那排、「面前」）只放大到擺得下的那一級（hud(cap)，fit.js 照畫面量了來叫），說話、警告、面板、紙籤、提示照選的字級
//     （:root 的 --fs、--fs-text；style.css 讓 #hud 裡浮著讀的 #marks、#toasts、#achpops 照 --fs-text）。暫停面板那一排底下註明。
// 跨網域的樣式表（Google 字型）讀不到規則，略過；那裡面只有 @font-face。
(function () {
  'use strict';
  const KEY = 'xieyi.textsize', SIZES = [80, 90, 100, 115, 130], DECK = 130;   // DECK：Steam Deck 上沒選過時的預設。130% 時英文大寫約 12.3 像素（Valve 建議 12）、小寫 x 約 8.8，1280×800 中英都排得開；115% 大寫只有 10.9（〈二百六十四〉）
  const PX = /(\d*\.?\d+)px/g;
  let prepped = false, done = 0, shorts = 0;   // 改寫了幾條（字級幾條、簡寫幾條；冒煙測試與文件用）
  let cap = null;   // v0.9.185 畫面四周的介面封頂在幾級（100、115；null 是不封頂，照選的）；只封放大的，不低於 100
  const T = (zh, en, ja) => (window.tr ? window.tr(zh, en, ja) : zh);
  function saved() { let v = null; try { v = parseInt(localStorage.getItem(KEY), 10); } catch (e) { v = null; } return SIZES.indexOf(v) >= 0 ? v : null; }
  function deflt() {   // 沒選過：Steam Deck 上預設大一號（殼說是 Deck 才算；網頁版、電腦、手機都是 100%）
    try { const s = window.XIEYI_STEAM; if (s && typeof s.deck === 'function' && s.deck()) return DECK; } catch (e) { /* ignore */ }
    return 100;
  }
  function pref() { return saved() || deflt(); }
  const scaled = (v) => !!v && v.indexOf('px') >= 0 && v.indexOf('--fs') < 0;
  const times = (v) => v.replace(PX, 'calc($1px * var(--fs, 1))');
  function rewrite(rules) {
    for (const r of rules) {
      if (r.cssRules && !r.style) { rewrite(r.cssRules); continue; }   // @media、@supports 裡面的
      const st = r.style; if (!st) continue;
      const v = st.getPropertyValue('font-size');
      if (v) { if (scaled(v)) { st.setProperty('font-size', times(v), st.getPropertyPriority('font-size')); done++; } continue; }
      // 簡寫 font: 裡帶 var()（例如 font: 16px/1.5 var(--font)）時，瀏覽器要到算值才拆，font-size 讀出來是空的：整條簡寫一起改（簡寫裡的點數是字級與行高，一起乘，行距跟著放大）
      const f = st.getPropertyValue('font'); if (scaled(f)) { st.setProperty('font', times(f), st.getPropertyPriority('font')); shorts++; }
    }
  }
  function prep() {
    if (prepped) return; prepped = true;
    for (const sh of Array.from(document.styleSheets)) { let rules = null; try { rules = sh.cssRules; } catch (e) { rules = null; } if (rules) rewrite(rules); }
  }
  // 之後才加進來的樣式表（第二章結局那一張是執行時才塞進 <head>）：加進來就改寫。只看 <head>、<body> 的直接子元素，不看整棵樹（介面每一幀都在換字）
  function watch() {
    if (!window.MutationObserver) return;
    const one = (n) => { const go = () => { let rules = null; try { rules = n.sheet && n.sheet.cssRules; } catch (e) { rules = null; } if (rules) rewrite(rules); }; if (n.sheet) go(); else n.addEventListener('load', go, { once: true }); };
    const mo = new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.tagName === 'STYLE' || (n.tagName === 'LINK' && /stylesheet/i.test(n.rel || ''))) one(n); });
    if (document.head) mo.observe(document.head, { childList: true });
    const body = () => { if (document.body) mo.observe(document.body, { childList: true }); };
    if (document.body) body(); else document.addEventListener('DOMContentLoaded', body);
  }
  function apply(v) {
    prep();
    const h = document.documentElement; h.style.setProperty('--fs', String(v / 100)); h.style.setProperty('--fs-text', String(v / 100)); h.dataset.fs = String(v);
    hudSet();
  }
  // v0.9.185 封頂的字級寫在 #hud 上（裡面浮著讀的紙籤、提示、成就，style.css 讓它們照 --fs-text 回到選的）；選的比封頂小或一樣就不封
  function hudSet() {
    const hud = document.getElementById('hud'), h = document.documentElement, c = cap && cap < pref() ? cap : null;
    if (hud) { if (c) hud.style.setProperty('--fs', String(c / 100)); else hud.style.removeProperty('--fs'); }
    if (c) h.dataset.hudfs = String(c); else delete h.dataset.hudfs;
  }
  function hud(v) {   // fit.js 叫：畫面四周的介面只放大到 v（100、115）；null 回到選的。變了才動
    const c = SIZES.indexOf(v) >= 0 && v >= 100 && v < pref() ? v : null;   // v0.9.189：不封到 100 以下（80、90 是玩家自己選的縮小）
    if (c === cap) return false; cap = c; hudSet(); rows();
    const g = window.XIEYI && window.XIEYI.game; if (g) g.hudSig = '';
    return true;
  }
  const hudNow = () => (cap && cap < pref() ? cap : pref());   // 畫面四周的介面現在是幾級
  function set(v) {
    if (SIZES.indexOf(v) < 0) return;
    try { if (v === deflt()) localStorage.removeItem(KEY); else localStorage.setItem(KEY, String(v)); } catch (e) { /* ignore */ }
    apply(v); rows();
    const g = window.XIEYI && window.XIEYI.game; if (g) { g.hudSig = ''; if (g.updateHUD) g.updateHUD(); }
    if (window.FIT && window.FIT.recheck) window.FIT.recheck(); else if (window.FIT && window.FIT.schedule) window.FIT.schedule();   // 字大了，觸控鈕照畫面重排（v0.9.185 先重試四周的介面放得到幾級）
  }
  function rows() {   // 暫停面板那一排「字級：100% 115% 130%」；v0.9.187 起始頁也有（電腦上右上角 #start-textsize、手機上最下一行 #start-textsize-foot，同一個設定）
    const cur = pref();
    for (const id of ['pause-textsize', 'start-textsize', 'start-textsize-foot']) {
      const box = document.getElementById(id); if (!box) continue;
      if (id === 'start-textsize') { stepper(box, cur); continue; }   // v0.9.189 起始頁右上角擺不下五顆：小一號、大一號兩顆夾著現在幾級
      if (!box.firstElementChild) for (const v of SIZES) { const b = document.createElement('button'); b.type = 'button'; b.dataset.fs = String(v); b.setAttribute('data-noconv', ''); b.addEventListener('click', () => set(v)); box.appendChild(b); }
      for (const b of box.children) { const v = parseInt(b.dataset.fs, 10); b.textContent = v + '%'; b.classList.toggle('on', v === cur); b.title = v === 100 ? T('原本的大小', 'The usual size', '標準の大きさ') : v < 100 ? T('字縮小到 ' + v + '%', 'Words at ' + v + '%', '文字を ' + v + '% に') : T('字放大到 ' + v + '%', 'Words at ' + v + '%', '文字を ' + v + '% に'); }
    }
    const note = document.getElementById('pause-textsize-cap'); if (!note) return;   // v0.9.185 封頂了就註明（數字連著百分號不拆）
    const c = hudNow(), pc = (v) => '<span class="nobr">' + v + '%</span>';
    note.classList.toggle('hidden', c >= cur);
    note.innerHTML = c >= cur ? '' : T('這個畫面擺不下：四周的介面只放到 ' + pc(c) + '，說話、提示、面板照 ' + pc(cur),
      'This screen is too small: the HUD around the edges stays at ' + pc(c) + '; talk, notes and panels use ' + pc(cur),
      'この画面には収まらないため、周りの表示は ' + pc(c) + '、会話・お知らせ・パネルは ' + pc(cur));
  }
  // v0.9.189 起始頁右上角（電腦上字標旁邊那一小塊）放五顆會壓到字標：改成「−　100%　＋」，一次換一級；手機最下一行、暫停面板照舊五顆
  function stepper(box, cur) {
    if (!box.querySelector('.tsval')) {
      box.textContent = ''; box.classList.add('tsstep');
      const mk = (d) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.step = String(d); b.textContent = d < 0 ? '−' : '＋'; b.setAttribute('data-noconv', '');
        b.addEventListener('click', () => { const i = SIZES.indexOf(pref()) + d; if (i >= 0 && i < SIZES.length) set(SIZES[i]); }); return b; };
      const v = document.createElement('span'); v.className = 'tsval'; box.append(mk(-1), v, mk(1));
    }
    const i = SIZES.indexOf(cur), lo = box.querySelector('[data-step="-1"]'), hi = box.querySelector('[data-step="1"]');
    box.querySelector('.tsval').innerHTML = '<span class="nobr">' + cur + '%</span>';
    lo.disabled = i <= 0; hi.disabled = i >= SIZES.length - 1;
    lo.title = T('字小一號', 'Smaller words', '文字を小さく'); hi.title = T('字大一號', 'Bigger words', '文字を大きく');
  }
  apply(pref()); watch();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { apply(pref()); rows(); }); else rows();
  if (window.EN && window.EN.onChange) window.EN.onChange(rows);
  window.XIEYI_TEXT = { KEY, SIZES, DECK, pref, set, apply, rows, hud, scale: () => pref() / 100, hudScale: () => hudNow() / 100, cap: () => (cap && cap < pref() ? cap : null), count: () => ({ sizes: done, shorts }) };
})();

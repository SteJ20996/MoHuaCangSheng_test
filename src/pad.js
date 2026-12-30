// 手柄（v0.9.74，測試服試做）。瀏覽器的 Gamepad API → 照遊戲現在的狀態發成鍵盤事件、或點面板上的鈕；遊戲本體只多一行（提示列換成手柄的鍵）。
// v0.15–v0.26 那一套（二十步精靈、自訂每一顆鍵，封存在 archive/gamepad/）這回不搬回來，改成：
//  1. 標準對應（mapping === 'standard'：Xbox、Switch Pro、DualSense、Steam 輸入模擬出來的 Xbox 手柄）直接用，不問。
//  2. 非標準的：鍵 0–11 照標準的位置讀（Switch 手柄在 DirectInput 的順序本來就是 B A Y X L R ZL ZR − ＋ LS RS）；
//     值超出 ±1 的軸是帽子軸（閒置 1.2857 或 3.2857），自動當十字鍵——上回使用者那支「Wireless Gamepad（0e6f）」錄到的軸 9 閒置 1.29 就是它，
//     沒有初始化握手的 Switch 類手柄常把左搖桿也報成這根帽子軸，認得它就走得動。
//  3. 只讀一支：Steam 輸入同時露出模擬的與實體的兩支時，認先動的那支；同時動的認標準的，免得一按算兩下。
//  4. 認不準時，暫停面板、指令盤、起始頁都開得到「手柄」頁：讀數（可複製）、布局（任天堂／Xbox／PlayStation）、六步「教一遍」。
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const STORE = 'xieyi.pad2';   // v0.15–v0.26 的 xieyi.pad 不沿用（多半是學錯的）
  const DZ = 0.35, DZ_RAW = 0.45;   // 搖桿死區：標準對應的照 Chrome 校過的值；非標準的扣掉閒置值再看
  const FLICK = 0.6, FLICK_OFF = 0.3;   // 右搖桿撥一下：過 0.6 算一下，回到 0.3 以內才算放開
  const REPEAT_WAIT = 340, REPEAT_GAP = 110;   // 面板裡按著方向：第一下立刻，按著 0.34 息後每 0.11 息一格
  const HAT_V = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];   // 帽子軸 0–7：北、東北、東……；閒置是 8（1.2857）或 15（3.2857）
  const POS = { xbox: { a: 0, b: 1, x: 2, y: 3 }, ps: { a: 0, b: 1, x: 2, y: 3 }, nintendo: { a: 1, b: 0, x: 3, y: 2 } };   // 標準對應的鍵號照位置：0 下、1 右、2 左、3 上
  const OTHER = { l: 4, r: 5, zl: 6, zr: 7, minus: 8, plus: 9, ls: 10, rs: 11 };
  const ROLES = ['a', 'b', 'x', 'y', 'l', 'r', 'zl', 'zr', 'minus', 'plus', 'ls', 'rs'];
  // v0.9.162 鍵位設定第三步：手柄改鍵（docs/DAILY.md〈二百二十一〉）。跟電腦改鍵（keys.js）同一個想法：整顆鍵搬家——read() 讀出各顆實體鍵以後，
  // 照目前這一套換成它頂替的那顆，之後走路、面板、指令盤、組合鍵（L1＋R1＋Y）都吃換過的；PAD.label() 寫那顆實體鍵上的字。
  // 一套是一張一對一的對照（換過的那顆 → 實體鍵），存在 xieyi.keys 手柄那五套（pad.sets[i].keys），跟「調整介面」的手柄五套是同一套。
  // ＋（暫停，回到設定的那條路）、十字鍵、兩根搖桿不給改。改鍵的面板按一顆鍵時，那一下由 capture() 截走，不送進遊戲。
  const PAD_ROLES = ROLES.filter(r => r !== 'plus');
  let mapRaw, mapC = null, mapT = -1e9;
  function padMap(force) {   // 換過的鍵 → 實體鍵；原樣（或壞了、不是一對一）回 null。每幀叫好幾次：三分之一息才重讀一次（面板改了用 force）
    const now = performance.now(); if (!force && now - mapT < 300) return mapC; mapT = now;
    let raw = null; try { raw = localStorage.getItem('xieyi.keys'); } catch (e) { raw = null; }
    if (raw === mapRaw) return mapC; mapRaw = raw; mapC = null;
    let o = null; try { o = JSON.parse(raw || 'null'); } catch (e) { o = null; }
    const b = o && o.v === 2 && o.pad, set = b && Array.isArray(b.sets) && b.sets[Math.max(0, Math.min(4, b.cur | 0))], k = set && set.keys;
    if (!k || typeof k !== 'object') return null;
    const m = {}; for (const r of PAD_ROLES) m[r] = PAD_ROLES.indexOf(k[r]) >= 0 ? k[r] : r;
    const seen = new Set(PAD_ROLES.map(r => m[r])); if (seen.size !== PAD_ROLES.length || PAD_ROLES.every(r => m[r] === r)) return null;
    m.plus = 'plus'; mapC = m; return m;
  }
  const LBL = {
    nintendo: { a: 'A', b: 'B', x: 'X', y: 'Y', l: 'L', r: 'R', zl: 'ZL', zr: 'ZR', minus: '−', plus: '＋', ls: 'LS', rs: 'RS' },
    xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', l: 'LB', r: 'RB', zl: 'LT', zr: 'RT', minus: 'View', plus: 'Menu', ls: 'LS', rs: 'RS' },
    ps: { a: '✕', b: '○', x: '□', y: '△', l: 'L1', r: 'R1', zl: 'L2', zr: 'R2', minus: 'Create', plus: 'Options', ls: 'L3', rs: 'R3' },
  };
  const FAMILY_NAME = { nintendo: '任天堂布局（A 在右、B 在下）', xbox: 'Xbox 布局（A 在下、B 在右）', ps: 'PlayStation 布局（✕ 在下、○ 在右）' };
  const FAMILY_EN = { nintendo: 'Nintendo layout (A on the right, B at the bottom)', xbox: 'Xbox layout (A at the bottom, B on the right)', ps: 'PlayStation layout (✕ at the bottom, ○ on the right)' };   // v0.9.86 英文
  const FAMILY_JA = { nintendo: '任天堂の配置（A が右、B が下）', xbox: 'Xbox の配置（A が下、B が右）', ps: 'PlayStation の配置（✕ が下、○ が右）' };   // v0.9.97 日文
  const famName = (k) => tr(FAMILY_NAME[k], FAMILY_EN[k], FAMILY_JA[k]);
  // 沒開面板時的對應（照按鍵上印的字：A 取／打、X 放／用、Y 吃；布局只決定 A 在哪個位置）
  const WORLD = { a: 'KeyE', x: 'KeyF', y: 'KeyV', l: 'BracketLeft', r: 'BracketRight', zl: 'KeyP', zr: 'KeyO', minus: 'KeyM', plus: 'Escape', ls: 'Slash' };   // v0.9.130 使用者定：LS 改成武器、農具互換（原本拿出神兵，神兵留在指令盤）；L R ZL ZR 另見 shoulders()
  const LONG = 400;   // v0.9.130：L1／R1 按滿這麼多毫秒算長按   // RS 不在這裡：按下切換走路／選裝備（v0.9.80）；彈弓挪到指令盤
  // v0.9.80 使用者提：右搖桿按下一下，方向（左搖桿與十字鍵）在「走路」與「選裝備」之間切換。選裝備時人站著，← → 換囊格（[ ]）、↑ 換武器（P）、↓ 換農具（O），按著連換；
  // 其餘的鍵照舊。使用者那支讀不到左搖桿、只能十字鍵走，換裝備原本只能靠 L R ZL ZR，這樣十字鍵也能挑
  const EQUIP = { l: 'BracketLeft', r: 'BracketRight', u: 'KeyP', d: 'KeyO' };
  const FLICKS = { u: 'KeyC', d: 'KeyR', l: 'KeyJ', r: 'KeyK' };   // 右搖桿撥一下：上製作、下睡、左見聞錄、右農書
  // v0.9.79 使用者定：走路歸左搖桿，十字鍵另作他用——↑觀天（抬頭）、↓睡（躺下）、←縮小 →放大（畫面遠近）。
  // v0.9.205 使用者要「扔掉」鍵（手柄也要）：十二顆鍵都有用處，十字鍵 ↓ 改成扔（送 U）；睡照舊在右搖桿往下撥與指令盤。L1＋R1＋Y 照舊也是扔。
  // 左搖桿讀不到的手柄（非標準、還沒看到軸 0／1 動、也沒教過）十字鍵照舊走路，免得整支不能走；一推得動左搖桿就換過來
  const DPAD = { u: 'KeyT', d: 'KeyU', l: 'NumpadSubtract', r: 'NumpadAdd' }, DPAD_GAZE = { u: 'KeyT', d: 'KeyT', l: 'Minus', r: 'Equal' };
  const MENU = [   // B：指令盤（少用的都在這裡；括號裡是鍵盤的鍵）；第三欄英文（v0.9.86）、第四欄日文（v0.9.97）
    ['製作', 'KeyC', 'Craft', '製作'], ['睡', 'KeyR', 'Sleep', '眠る'], ['見聞錄', 'KeyJ', 'Journal', '見聞録'], ['農書', 'KeyK', 'Almanac', '農書'],
    ['地圖', 'KeyM', 'Map', '地図'], ['餵', 'KeyQ', 'Feed', '餌をやる'], ['捉', 'Equal', 'Catch', '捕まえる'], ['觀天', 'KeyT', 'Look at the sky', '空を見る'],
    ['寫生', 'KeyX', 'Sketch', '写生'], ['船艙換一艘', 'KeyB', 'Next boat in hold', '船倉の次の船'], ['整理身上', 'gear', 'Arrange gear', '持ち物を整える'], ['扔掉', 'KeyU', 'Discard', '捨てる'], ['換武器', 'KeyP', 'Next weapon', '武器を替える'], ['換農具', 'KeyO', 'Next farm tool', '農具を替える'],
    ['神兵', 'KeyL', 'Divine arms', '神兵'], ['彈弓', 'KeyY', 'Slingshot', 'パチンコ'], ['生存之道', 'KeyH', 'The Way to Survive', '生存の道'], ['下一步', 'KeyI', 'Next step', '次の一歩'],   // v0.9.147 下一步
     ['截圖', 'Backslash', 'Screenshot', 'スクリーンショット'],
    ['畫面放大', 'NumpadAdd', 'Zoom in', '画面を拡大'], ['畫面縮小', 'NumpadSubtract', 'Zoom out', '画面を縮小'], ['靜音', 'KeyN', 'Mute', '消音'], ['山海衣開關', 'totem', 'Raiment on/off', '山海衣のオンオフ'],
    ['手柄', 'pad', 'Gamepad', 'ゲームパッド'], ['吐槽', 'say', 'Feedback', 'ご意見'],   // v0.9.136：右上角的吐槽原本手柄點不到
  ];
  const KB_LABEL = { KeyU: 'U', KeyI: 'I', KeyC: 'C', KeyR: 'R', KeyJ: 'J', KeyK: 'K', KeyM: 'M', KeyQ: 'Q', Equal: '=', KeyT: 'T', KeyX: 'X', KeyB: 'B', KeyP: 'P', KeyO: 'O', KeyL: 'L', KeyY: 'Y', KeyH: 'H', Backslash: '\\', NumpadAdd: '＋', NumpadSubtract: '−', KeyN: 'N' };
  const SEL = 'button, .slot, .save-card, .hrow[data-i], [data-pad], a[href], select, input[type=checkbox], input[type=radio], input[type=text], input[type=search], summary';   // v0.9.118：文字框（生存之道的檢索、世界種子）與目錄的 <summary> 也選得到
  const LEARN = [
    { k: 'lx', t: '把左搖桿推到最右邊，按住別放', en: 'Push the left stick all the way right and hold it there', ja: '左スティックを右いっぱいまで倒して、そのまま押さえて' },
    { k: 'ly', t: '把左搖桿推到最下面，按住別放', en: 'Push the left stick all the way down and hold it there', ja: '左スティックを下いっぱいまで倒して、そのまま押さえて' },
    { k: 'a', t: '按一下你要當「A」的鍵（取／打、確定）', en: 'Press the button you want as “A” (take/hit, confirm)', ja: '「A」にしたいボタンを一度押して（取る／打つ、決定）' },
    { k: 'b', t: '按一下你要當「B」的鍵（返回、指令盤、收提示）', en: 'Press the button you want as “B” (back, command wheel, dismiss notices)', ja: '「B」にしたいボタンを一度押して（戻る、コマンド盤、知らせを消す）' },
    { k: 'x', t: '按一下你要當「X」的鍵（放／用）', en: 'Press the button you want as “X” (place/use)', ja: '「X」にしたいボタンを一度押して（置く／使う）' },
    { k: 'y', t: '按一下你要當「Y」的鍵（吃、用）', en: 'Press the button you want as “Y” (eat, use)', ja: '「Y」にしたいボタンを一度押して（食べる、使う）' },
  ];

  const S = {
    on: true, cur: null, prev: new Map(), rest: {}, hats: {}, live: {}, wake: false,
    held: new Set(), sent: {}, down: {}, flick: '', last: 'kb', mode: '',
    focus: null, scope: null, focusIdx: 0, rep: { k: '', next: 0 },
    arm: {}, lr: {}, lrDone: {},   // v0.9.130 L2／R2 按著時撥過右搖桿了沒；L1／R1 按下的時刻、長按做過了沒
    learn: null, cfg: load(), liveText: '', note: 0, lastSeen: 0, keysHtml: null, startKeys: null,
  };
  { const k = $('keys'), sk = document.querySelector('#start .footrow .keys'); S.keysHtml = k ? k.innerHTML : null; S.startKeys = sk ? sk.innerHTML : null; }   // 按鍵列的原文趁轉簡體之前記下（pad.js 在 i18n.js 前面載入）
  function load() { try { const c = JSON.parse(localStorage.getItem(STORE) || 'null'); if (c && c.v === 1) return Object.assign({ layout: 'auto', pads: {} }, c); } catch (e) { /* 讀不到就用預設 */ } return { v: 1, layout: 'auto', pads: {} }; }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S.cfg)); } catch (e) { /* 存不進去就只在這一回有效 */ } }
  const game = () => (window.XIEYI && window.XIEYI.game) || null;
  const hidden = (el) => !el || el.classList.contains('hidden');
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };

  // ---------- 發鍵 ----------
  function keyOf(code) {
    let m = /^Key([A-Z])$/.exec(code); if (m) return m[1].toLowerCase();
    m = /^Digit([0-9])$/.exec(code); if (m) return m[1];
    return { Escape: 'Escape', Enter: 'Enter', Space: ' ', BracketLeft: '[', BracketRight: ']', Equal: '=', Minus: '-', Slash: '/', Backslash: '\\', NumpadAdd: '+', NumpadSubtract: '-' }[code] || code;
  }
  function send(type, code, repeat) { S.sending = true; try { document.dispatchEvent(new KeyboardEvent(type, { code, key: keyOf(code), bubbles: true, cancelable: true, repeat: !!repeat })); } finally { S.sending = false; } }
  function tap(code) { send('keydown', code); send('keyup', code); }
  function hold(codes) {   // 按著這幾顆（走路、開船、轉頭）：多的放開、少的按下；遊戲自己清掉的（開面板、被擊退）照樣再按回去
    const g = game(), want = new Set(codes);
    for (const c of S.held) if (!want.has(c)) { send('keyup', c); S.held.delete(c); }
    const now = performance.now(), again = now - (S.reassert || 0) > 220;   // 遊戲自己清掉了（開過面板、被擊退）：隔一會兒再按一次，不每幀狂發
    for (const c of want) if (!S.held.has(c) || (again && g && g.keys && !g.keys.has(c) && !g.gaze)) { S.held.add(c); send('keydown', c); S.reassert = now; }
  }
  function releaseAll() {
    for (const c of S.held) send('keyup', c); S.held.clear();
    for (const r in S.sent) { if (S.sent[r]) send('keyup', S.sent[r]); } S.sent = {};
  }

  // ---------- 選一支手柄 ----------
  const keyOfPad = (gp) => gp.index + '|' + gp.id;
  function family(id) {
    const o = S.cfg.layout; if (o && o !== 'auto' && LBL[o]) return o;
    const s = String(id || '').toLowerCase();
    if (/057e|nintendo|pro controller|joy-con|switch|wireless gamepad/.test(s)) return 'nintendo';
    if (/054c|playstation|dualshock|dualsense|wireless controller/.test(s)) return 'ps';
    return 'xbox';
  }
  function pressedNow(gp) { return gp.buttons.map(b => !!b && (b.pressed || b.value > 0.5)); }
  function stirred(gp) {   // 這一幀有沒有人碰：新按下的鍵，或搖桿離閒置超過 0.5（帽子軸離開閒置）
    const k = keyOfPad(gp), pv = S.prev.get(k), bt = pressedNow(gp), rest = S.rest[gp.id];
    let edge = false;
    bt.forEach((d, i) => { if (d && !(pv && pv.bt[i])) edge = true; });
    if (!edge && rest) gp.axes.forEach((v, i) => { if (!Number.isFinite(v)) return; const r = rest[i] || 0, was = pv ? Math.abs((pv.ax[i] || 0) - r) : 0;
      const isHat = Math.abs(r) > 1.05; const now = isHat ? (Math.abs(v) <= 1.05 ? 1 : 0) : Math.abs(v - r); const before = isHat ? (pv && Math.abs(pv.ax[i]) <= 1.05 ? 1 : 0) : was;
      if (now > 0.5 && before <= 0.5) edge = true; });
    S.prev.set(k, { bt, ax: gp.axes.slice() });
    return edge;
  }
  function busy(gp) { if (pressedNow(gp).some(Boolean)) return true; const rest = S.rest[gp.id] || []; return gp.axes.some((v, i) => Number.isFinite(v) && (Math.abs(rest[i] || 0) > 1.05 ? Math.abs(v) <= 1.05 : Math.abs(v - (rest[i] || 0)) > DZ_RAW)); }
  function pads() { let g; try { g = navigator.getGamepads ? navigator.getGamepads() : null; } catch (e) { return []; } return g ? Array.from(g).filter(p => p && p.connected !== false && p.buttons && p.axes) : []; }
  function noteRest(gp, force) {
    if (S.rest[gp.id] && !force) return;
    const std = gp.mapping === 'standard';
    S.rest[gp.id] = gp.axes.map(v => !Number.isFinite(v) ? 0 : std ? 0 : v);
    const h = S.hats[gp.id] || (S.hats[gp.id] = new Set()); gp.axes.forEach((v, i) => { if (!std && Math.abs(v) > 1.05) h.add(i); });
  }
  function choose() {
    const list = pads(); const edges = new Map();
    for (const gp of list) { noteRest(gp); const h = S.hats[gp.id]; if (gp.mapping !== 'standard') gp.axes.forEach((v, i) => { if (Math.abs(v) > 1.05) h.add(i); }); edges.set(gp, stirred(gp)); }
    S.count = list.length; S.list = list;
    if (S.cur) {
      const c = list.find(p => keyOfPad(p) === S.cur);
      if (c) { const o = list.find(p => p !== c && edges.get(p) && !edges.get(c) && !busy(c)); if (!o) return c; use(o, true); return o; }   // 換到另一支：那支有人按、這支沒有（Steam 的模擬與實體同時動，不換）
      S.cur = null; releaseAll(); S.down = {}; note(tr('手柄不見了，換回鍵盤。', 'Gamepad gone; back to the keyboard.', 'ゲームパッドが外れた。キーボードに戻る。')); setLast('kb');
    }
    const cs = list.filter(p => edges.get(p)); if (!cs.length) return null;
    const p = cs.find(x => x.mapping === 'standard') || cs[0]; use(p, false); return p;
  }
  function use(gp, swap) {
    releaseAll(); S.cur = keyOfPad(gp); S.down = {}; S.wake = true; S.flick = '';
    const f = family(gp.id), L = LBL[f];
    if (window.EN && EN.ja) note((swap ? 'このゲームパッドに切り替えた：' : 'ゲームパッドがつながった：') + shortId(gp.id) + '（' + (gp.mapping === 'standard' ? '標準の割り当て' : '非標準の割り当て') + '、' + famName(f) + '）。' + (stickOk(gp) ? '左スティックで歩き、十字キーは ↑空を見る ↓捨てる ←→遠近。' : '左スティックがまだ読めないので、ひとまず十字キーで歩く。左スティックを一度倒せば、読めれば切り替わる。') + L.rs + ' で歩きと装備選びを切り替え、' + L.b + ' でコマンド盤。合わなければ「ゲームパッド」ページで読み取り値を見るか、配置を替えて。');   // v0.9.98 日文
    else if (window.EN && EN.on) note((swap ? 'Switched to this gamepad: ' : 'Gamepad connected: ') + shortId(gp.id) + ' (' + (gp.mapping === 'standard' ? 'standard mapping' : 'non-standard mapping') + ', ' + famName(f) + '). ' + (stickOk(gp) ? 'Left stick walks; d-pad ↑ sky, ↓ discard, ←→ zoom. ' : 'Left stick not read yet, so the d-pad walks for now; push the left stick once and it takes over if it can be read. ') + 'Press ' + L.rs + ' to switch between walking and choosing gear; ' + L.b + ' opens the command wheel. If something is off, see the readout on the Gamepad page or change the layout.');   // v0.9.86 英文
    else note((swap ? '換成這支手柄：' : '手柄連上了：') + shortId(gp.id) + '（' + (gp.mapping === 'standard' ? '標準對應' : '非標準對應') + '，' + famName(f) + '）。' + (stickOk(gp) ? '左搖桿走，十字鍵 ↑觀天 ↓扔 ←→遠近。' : '左搖桿還沒讀到，十字鍵先管走路；推一下左搖桿，讀得到就換過來。') + L.rs + ' 按下切換走路與選裝備，' + L.b + ' 開指令盤；不對的話到「手柄」頁看讀數、換布局。');
    setLast('pad');
  }
  const shortId = (id) => String(id || '').replace(/\s*\((STANDARD GAMEPAD|Vendor:[^)]*)\)\s*/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 48) || tr('手柄', 'Gamepad', 'ゲームパッド');

  // ---------- 讀成一樣的格式 ----------
  function stickOk(gp) {   // 左搖桿讀不讀得到（v0.9.79）：標準對應一定讀得到；非標準的要教過、或看過軸 0／1 推過一半以上
    if (!gp) return false; if (gp.mapping === 'standard') return true;
    const m = S.cfg.pads[gp.id] || {}; if (Array.isArray(m.lx) && Array.isArray(m.ly)) return true;
    const lv = S.live[gp.id]; return !!lv && (lv.has(0) || lv.has(1));
  }
  function read(gp) {
    const std = gp.mapping === 'standard', f = family(gp.id), m = S.cfg.pads[gp.id] || {}, rest = S.rest[gp.id] || [], hats = S.hats[gp.id] || new Set();
    const P = Object.assign({}, POS[f], OTHER); for (const r of ['a', 'b', 'x', 'y']) if (Number.isInteger(m[r])) P[r] = m[r];
    const B = (i) => { const b = gp.buttons[i]; return !!b && (b.pressed || b.value > 0.5); };
    const btn = {}; for (const r of ROLES) btn[r] = B(P[r]);
    let dx = 0, dy = 0;
    if (std) { if (B(12)) dy -= 1; if (B(13)) dy += 1; if (B(14)) dx -= 1; if (B(15)) dx += 1; }
    else for (const i of hats) { const v = gp.axes[i]; if (Number.isFinite(v) && Math.abs(v) <= 1.05) { const h = HAT_V[Math.max(0, Math.min(7, Math.round((v + 1) * 3.5)))]; dx = h[0]; dy = h[1]; break; } }
    const ax = (i) => { const v = gp.axes[i]; if (!Number.isFinite(v) || hats.has(i)) return 0; return Math.max(-1, Math.min(1, v - (rest[i] || 0))); };
    let lx, ly;
    if (Array.isArray(m.lx) && Array.isArray(m.ly)) { lx = ax(m.lx[0]) * m.lx[1]; ly = ax(m.ly[0]) * m.ly[1]; }
    else { lx = ax(0); ly = ax(1); }
    let rx = 0, ry = 0;
    if (std) { rx = ax(2); ry = ax(3); }
    else { const used = new Set(Array.isArray(m.lx) ? [m.lx[0], m.ly[0]] : [0, 1]), lv = S.live[gp.id] || new Set();
      const pairs = [[2, 5], [3, 4], [2, 3]].filter(q => q.every(i => i < gp.axes.length && !hats.has(i) && !used.has(i)));
      const pr = pairs.find(q => q.some(i => lv.has(i))) || pairs[0]; if (pr) { rx = ax(pr[0]); ry = ax(pr[1]); } }
    const lv = S.live[gp.id] || (S.live[gp.id] = new Set()); gp.axes.forEach((v, i) => { if (Number.isFinite(v) && !hats.has(i) && Math.abs(v - (rest[i] || 0)) > 0.5) lv.add(i); });
    const M = padMap(), lb = M ? {} : btn; if (M) for (const r of ROLES) lb[r] = btn[M[r]];   // v0.9.162 改鍵：btn 是換過的（遊戲照這個走），pbtn 是實體的（改鍵時截鍵用）
    return { btn: lb, pbtn: btn, dx, dy, lx, ly, rx, ry, dz: std ? DZ : DZ_RAW, std, fam: f, P, stick: stickOk(gp) };
  }
  // v0.9.109 使用者用 PS5 手柄實測：有時換不了方向、甚至一秒後才換得過來。病根是 dir8 的角度差沒繞回來（見下面那一行）；另外原本八個方向各 45°，遲滯又寬（離原方向的中心要過 30.5° 才換）：
  // 從東北推往上，拇指得推到離正上方 14.5° 以內才算「北」——拇指往上推偏個十五到二十度很常見，就一直斜著走。改成正四方各 54°、斜四方各 36°（CARD_HALF），
  // 遲滯只留 HYST（4°）防邊界抖：斜著時推到離正方 23° 以內就轉成正方
  const CARD_HALF = Math.PI * 27 / 180, HYST = 0.07;   // v0.9.182 扇區的算法搬到 util.js（U.sector8／U.dir8），觸控搖桿共用；手柄照舊正方 ±27°、遲滯 4°
  const dir8 = (x, y, dz, prev) => window.U.dir8(x, y, dz, prev, HYST, CARD_HALF);   // 搖桿 → 八方向（偏向正方，帶一點遲滯免得在兩向之間抖）
  const SEC_V = window.U.SEC_V;   // atan2 的扇區（y 往下為正）：0 東、1 東南、2 南……
  function moveVec(st, useStick, noPad) {   // noPad：十字鍵不算（左搖桿讀得到時，走路只看左搖桿）
    if (useStick) { S.sec = dir8(st.lx, st.ly, st.dz, S.sec); if (S.sec !== null) return SEC_V[S.sec]; }
    else S.sec = null;
    if (!noPad && (st.dx || st.dy)) return [st.dx, st.dy];
    return null;
  }
  function padDir(st) { return st.dy < 0 ? 'u' : st.dy > 0 ? 'd' : st.dx < 0 ? 'l' : st.dx > 0 ? 'r' : ''; }
  function dpadTap(st, map) {   // 十字鍵按下那一下發一次（按著不連發；換方向算新的一下）
    const d = padDir(st); if (d && d !== S.dpad) tap(map[d]); S.dpad = d;
  }
  const WASD = (v) => !v ? [] : [v[0] < 0 ? 'KeyA' : v[0] > 0 ? 'KeyD' : '', v[1] < 0 ? 'KeyW' : v[1] > 0 ? 'KeyS' : ''].filter(Boolean);
  const ARROWS = (v) => !v ? [] : [v[0] < 0 ? 'ArrowLeft' : v[0] > 0 ? 'ArrowRight' : '', v[1] < 0 ? 'ArrowUp' : v[1] > 0 ? 'ArrowDown' : ''].filter(Boolean);
  const SAIL = (v) => !v ? [] : [v[0] < 0 ? 'Digit1' : v[0] > 0 ? 'Digit4' : '', v[1] < 0 ? 'Digit2' : v[1] > 0 ? 'Digit3' : ''].filter(Boolean);

  // ---------- 現在是哪一種狀態 ----------
  function topOverlay() {
    let best = null, bz = -1e9;
    for (const el of document.querySelectorAll('.overlay')) {
      if (el.classList.contains('hidden') || el.classList.contains('soft') || !el.getClientRects().length) continue;
      const z = parseInt(getComputedStyle(el).zIndex, 10) || 0; if (z >= bz) { bz = z; best = el; }
    }
    return best;
  }
  function modeNow() {
    const g = game(), top = topOverlay();
    if (S.gear) { if (top || !g || !g.player || g.player.dead || g.flight || g.gaze || !hidden($('start'))) setGear(false); else return { k: 'gear' }; }   // v0.9.124：整理身上（開了別的視窗、倒下、回到起始頁就收起）
    if (top) return { k: 'panel', el: top };
    if (!g) return { k: 'idle' };
    if (g.gaze) return { k: 'gaze' };
    if (g.flight || (g.player && (g.player.dead || g.player.knock > 0))) return { k: 'idle' };
    if (g.qin && !g.userPaused) return { k: 'qin' };
    if (g.player && g.player.sailing) return { k: 'sail' };
    return { k: 'world' };
  }

  // ---------- 面板裡的焦點 ----------
  function cands(scope) { return Array.from(scope.querySelectorAll(SEL)).filter(el => !el.disabled && !el.closest('.hidden') && !el.closest('[data-nopad]') && visible(el)); }
  function setFocus(el) {
    if (S.focus === el) return; if (S.focus) S.focus.classList.remove('padfocus');
    S.focus = el || null; if (!el) return; el.classList.add('padfocus');
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* 舊瀏覽器 */ }
  }
  function firstOf(scope, cs) {
    const pref = scope.id === 'start' ? ['#live button:not([disabled])', '#btn-new'] : ['[data-padfirst]'];
    for (const q of pref) { const e = scope.querySelector(q); if (e && cs.indexOf(e) >= 0) return e; }
    return cs[0] || null;
  }
  function keepFocus(scope) {   // 換了面板就重找；面板重畫了（櫃、製作欄）就停在原來的序號
    if (S.scope !== scope) { S.scope = scope; setFocus(null); }
    if (S.last !== 'pad') { if (S.focus) setFocus(null); return; }
    if (S.focus && S.focus.isConnected && scope.contains(S.focus) && !S.focus.disabled && !S.focus.closest('.hidden') && visible(S.focus)) { return; }
    const cs = cands(scope); if (!cs.length) { setFocus(null); return; }
    setFocus(S.focus && !S.focus.isConnected ? cs[Math.min(S.focusIdx, cs.length - 1)] : firstOf(scope, cs));
  }
  function nav(scope, v) {
    const cs = cands(scope); if (!cs.length) return;
    if (v[1] === 0 && S.focus && cs.indexOf(S.focus) >= 0 && S.focus.matches('input[type=range]')) {   // v0.9.225：停在滑桿上（音效、背景聲），左右是調大小，上下照舊換一格
      const el = S.focus, was = el.value, st = +el.step || 1; el.value = +el.value + v[0] * st;
      if (el.value !== was) { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
      return;
    }
    if (window.XIEYI_ROT) v = XIEYI_ROT.dir(v);   // v0.9.131 手機直拿轉成橫向：畫面上的「右」在螢幕上是「下」
    if (!S.focus || cs.indexOf(S.focus) < 0) { setFocus(firstOf(scope, cs)); S.focusIdx = cs.indexOf(S.focus); return; }
    const a = S.focus.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = Infinity;
    for (const c of cs) { if (c === S.focus || c.contains(S.focus) || S.focus.contains(c)) continue;
      const r = c.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay;
      const along = dx * v[0] + dy * v[1]; if (along <= 4) continue;
      const perp = Math.abs(dx * v[1] - dy * v[0]), s = along + perp * 2.2; if (s < bs) { bs = s; best = c; } }
    if (!best && v[1] === 0) { const i = cs.indexOf(S.focus); best = cs[i + v[0]] || null; }   // 一列到底了：照畫面上的順序接到下一個
    if (best) { setFocus(best); S.focusIdx = cs.indexOf(best); }
  }
  function activate(el) {
    if (el.matches('input[type=text], input[type=search]')) { openKb(el); return; }   // v0.9.118：手柄打字用螢幕鍵盤
    if (el.matches('.slot, .hrow')) { const o = { bubbles: true, cancelable: true, button: 0 }; el.dispatchEvent(new MouseEvent('mousedown', o)); el.dispatchEvent(new MouseEvent('mouseup', o)); }
    else el.click();
  }
  function tabStep(scope, k) {   // L／R：面板裡有一排頁籤（帶 .on 的那顆）就換到上一頁、下一頁
    const on = Array.from(scope.querySelectorAll('button.on')).find(b => visible(b) && b.parentElement && b.parentElement.querySelectorAll(':scope > button').length > 1);
    if (!on) return false;
    const sib = Array.from(on.parentElement.querySelectorAll(':scope > button')).filter(b => visible(b) && !b.disabled), nx = sib[sib.indexOf(on) + k];
    if (nx) { nx.click(); return true; } return false;
  }
  // v0.9.187 右搖桿捲面板：原本只捲外框，面板裡自己會捲的那一塊（見聞錄、農書、成就、龍虎榜、改鍵、製作欄的清單）捲不到——字放大時電腦與 Steam Deck 上
  //   那幾個面板外框不捲、只捲那一塊（Deck 沒選過就是 130%）。照順序挑還捲得動的：手柄框停在的那一塊 → 外框 → 看得到、最大的那一塊
  function scrollPanel(scope, dy) {
    const pn = scope.querySelector('.panel') || scope;
    const room = (el) => (dy > 0 ? el.scrollHeight - el.clientHeight - el.scrollTop : el.scrollTop) > 0.5;
    const box = (el) => { if (el.scrollHeight - el.clientHeight < 2) return false; const oy = getComputedStyle(el).overflowY; return oy === 'auto' || oy === 'scroll'; };
    let to = null;
    for (let el = S.focus && pn.contains(S.focus) ? S.focus.parentElement : null; el && el !== pn; el = el.parentElement) if (box(el) && room(el)) { to = el; break; }
    if (!to && room(pn)) to = pn;
    if (!to) { let best = 0; for (const el of pn.querySelectorAll('div, ul, ol')) { if (!box(el) || !room(el) || !visible(el)) continue; const r = el.getBoundingClientRect(), a = r.width * r.height; if (a > best) { best = a; to = el; } } }
    (to || pn).scrollTop += dy;
  }

  // ---------- 每一幀 ----------
  function edge(st, r) { const d = !!st.btn[r], was = !!S.down[r]; S.down[r] = d; return d && !was ? 1 : !d && was ? -1 : 0; }
  function edges(st) { const e = {}; for (const r of ROLES) e[r] = edge(st, r); return e; }
  function press(e, r, code) { if (e[r] === 1) { send('keydown', code); S.sent[r] = code; } else if (e[r] === -1 && S.sent[r]) { send('keyup', S.sent[r]); S.sent[r] = null; } }   // 按著才算的（A＝E 連著採）
  function flickOf(st) {   // 右搖桿撥一下：推過 0.6 算一下，回到 0.3 以內才能再撥
    const m = Math.hypot(st.rx, st.ry);
    if (m < FLICK_OFF) { S.flick = ''; return ''; }
    if (S.flick || m < FLICK) return '';
    S.flick = Math.abs(st.rx) > Math.abs(st.ry) ? (st.rx > 0 ? 'r' : 'l') : (st.ry > 0 ? 'd' : 'u'); return S.flick;
  }
  function repeatDir(v, now, fn) {   // 面板裡的方向：第一下立刻，按著再連
    const k = v ? v.join(',') : '';
    if (!k) { S.rep.k = ''; return; }
    if (k !== S.rep.k) { S.rep.k = k; S.rep.next = now + REPEAT_WAIT; fn(v, false); return; }
    if (now >= S.rep.next) { S.rep.next = now + REPEAT_GAP; fn(v, true); }
  }

  function route(st, now) {
    const md = modeNow(), mk = md.k + (md.el ? ':' + md.el.id : '');
    if (mk !== S.mode) { releaseAll(); S.mode = mk; S.rep.k = ''; S.sec = null; S.dpad = padDir(st); if (Math.hypot(st.rx, st.ry) >= FLICK_OFF) S.flick = 'x'; if (md.el && md.el.id === 'start') S.equip = false; }   // 換了狀態：還按著的十字鍵不算新的一下；回到起始頁就回到走路。v0.9.137 使用者回報：船上用右搖桿走、走上岸換成走路時，還推著的右搖桿被當成撥了一下，每次下船都開農書——換了狀態時推著的右搖桿要先回中間才算撥
    if (S.wake) { S.wake = false; for (const r of ROLES) S.down[r] = !!st.btn[r]; S.flick = Math.hypot(st.rx, st.ry) >= FLICK_OFF ? 'x' : ''; S.dpad = padDir(st); S.stick = st.stick; if (md.el) keepFocus(md.el); return; }   // 頭一下只是叫醒手柄，不當成按了什麼
    if (st.stick !== S.stick) { S.stick = st.stick; S.dpad = padDir(st); if (st.stick && !st.std) note(tr('讀到左搖桿了：走路改用左搖桿，十字鍵換成 ↑觀天、↓扔、←→畫面遠近。', 'Left stick found: it walks now, and the d-pad becomes ↑ sky, ↓ discard, ←→ zoom.', '左スティックを認識した：歩くのは左スティックに、十字キーは ↑空を見る、↓捨てる、←→画面の遠近になる。')); refreshHints(); }
    const e = edges(st);
    if (md.k === 'panel') { panel(md.el, st, e, now); return; }
    if (md.k === 'gear') { gearTick(st, e, now); return; }
    if (md.k === 'idle') { hold([]); return; }
    if (md.k === 'gaze') {
      hold(WASD(moveVec(st, true, st.stick))); if (st.stick) dpadTap(st, DPAD_GAZE); else S.dpad = '';   // 左搖桿轉頭；十字鍵 ↑↓ 低頭、←→ 遠近
      if (e.a === 1) tap('Space'); if (e.b === 1 || e.plus === 1) tap('Escape'); if (e.l === 1) tap('Minus'); if (e.r === 1) tap('Equal');
      return;
    }
    if (md.k === 'qin') {   // 撫琴：十字鍵 1–4，Y X A 5–7，L R ZR 8 9 0；B 停；推搖桿就是走開（琴自己停）
      hold(WASD(st.lx * st.lx + st.ly * st.ly > st.dz * st.dz ? moveVec(st, true) : null));
      const dk = st.dx || st.dy ? (st.dy < 0 ? 'Digit1' : st.dx > 0 ? 'Digit2' : st.dy > 0 ? 'Digit3' : 'Digit4') : '';
      if (dk && dk !== S.qinDir) tap(dk); S.qinDir = dk;
      const N = { y: 'Digit5', x: 'Digit6', a: 'Digit7', l: 'Digit8', r: 'Digit9', zr: 'Digit0' };
      for (const r in N) if (e[r] === 1) tap(N[r]);
      if (e.b === 1 || e.plus === 1) tap('Escape');
      return;
    }
    if (e.rs === 1) {   // v0.9.80：右搖桿按下，走路／選裝備切換。v0.9.136 使用者定：陸上五格、海上三格內有敵對的生靈（g.padFoeNear()）就是打，按著連打（跟 A 一樣）；選裝備時一律回到走路
      const g = game();
      if (!S.equip && g && g.padFoeNear && g.canAct && g.canAct() && g.padFoeNear()) { send('keydown', 'KeyE'); S.sent.rs = 'KeyE'; }
      else setEquip(!S.equip);
    } else if (e.rs === -1 && S.sent.rs) { send('keyup', S.sent.rs); S.sent.rs = null; }
    if (S.equip) {   // 選裝備：人站著。v0.9.136 使用者定：L2／R2 換大類（CATS：襯褲甲盔靴帽、山海衣開關、具、囊、船艙），左搖桿或十字鍵在這一類裡挑（←↑ 往前、→↓ 往後，按著連換）；右搖桿撥一下照舊
      hold([]);
      if (e.zl === 1) stepCat(-1); if (e.zr === 1) stepCat(1);
      const v = moveVec(st, true), d = !v ? '' : v[0] && v[1] ? (Math.abs(st.lx) >= Math.abs(st.ly) && (st.lx || st.ly) ? (v[0] < 0 ? 'l' : 'r') : (v[1] < 0 ? 'u' : 'd')) : v[0] < 0 ? 'l' : v[0] > 0 ? 'r' : v[1] < 0 ? 'u' : 'd';
      repeatDir(d ? [d] : null, now, (vv) => { const g = game(); if (!(g && g.padPick && g.canAct && g.canAct())) return; if (curCat() === 'bag' && (vv[0] === 'u' || vv[0] === 'd') && g.padBagRow) { g.padBagRow(vv[0] === 'u' ? -1 : 1); return; } g.padPick(curCat(), vv[0] === 'l' || vv[0] === 'u' ? -1 : 1); });   // v0.9.140：囊裡 ↑ ↓ 換排
      markCat();
      S.dpad = padDir(st);   // 回到走路時，還按著的十字鍵不算新的一下
      if (md.k === 'world') flickTap(st);
    } else {
      if (md.k === 'sail') {   // 船上：左搖桿開船（讀不到左搖桿時十字鍵開），右搖桿在船上走（走上岸就下船）
        const rv = dir8(st.rx, st.ry, st.dz, null); hold(SAIL(moveVec(st, true, st.stick)).concat(WASD(rv === null ? null : SEC_V[rv])));
      } else {
        hold(WASD(moveVec(st, true, st.stick)));
        flickTap(st);
      }
      if (st.stick) dpadTap(st, DPAD); else S.dpad = '';   // v0.9.79：十字鍵 ↑觀天 ↓睡 ←→遠近（v0.9.205 ↓ 改扔）
    }
    press(e, 'a', 'KeyE');
    for (const r of ['x', 'y', 'minus', 'plus', 'ls']) if (e[r] === 1) { if (r === 'y' && st.btn.l && st.btn.r) { const g = game(); if (g && g.openToss) g.openToss(); continue; } tap(WORLD[r]); }   // v0.9.141 使用者定：按住 L1 R1 再按 Y 是扔（Y 單按照舊是吃）
    shoulders(st, e, now);
    if (e.b === 1 && !shutNote()) { const g = game(); if (g && g.ch2 && g.ch2.look && g.ch2.look.dir > 0) g.ch2.lookDown(); else openMenu(); }   // v0.10.133 紙背低頭看紙時 B 是抬頭（跟觀星一樣）
  }
  // v0.9.200 使用者（〈二百七十七〉手柄收不掉提示：「2要」）：畫面上浮著提示（紙籤、名籤、題字、正上方的提示、成就小籤）時，B 先收最新的一張（game.js 的 padShut()），
  // 沒有提示才開指令盤；剛跳出來不到 0.4 息的不算（那一下多半是要開指令盤）。手柄引路的時候 B 照舊只開指令盤：引路教的就是「按 B 開指令盤」，路上撿東西的紙籤一直跳。
  // B 本來就是「返回、收起」（面板裡返回、觀星時低頭、撫琴時停），收提示順著這個意思；其餘的鍵在走路時都有事做（取放吃、換囊格、武農、地圖、暫停、右搖桿……）
  function shutNote() { const g = game(); if (!g || !g.padShut || (window.TUT && TUT.on && TUT.mode === 'pad')) return false; return !!g.padShut(); }
  // v0.9.130 使用者（測手柄時提）：L2 單按拿出武器、拿著的就換右邊下一把；按住 L2 撥右搖桿左右，往左右換一格（R2 是農具，一樣）。
  // L1／R1 單按照舊換囊格（放開時才換，好分出長按）；按滿 LONG 毫秒跳到另一類（物品 ⇄ 吃的）最近的一格，L1 往左找、R1 往右找
  function shoulders(st, e, now) {
    const g = game(), ok = () => g && !g.paused && g.canAct && g.canAct();
    for (const [r, grp] of [['zl', 'weapon'], ['zr', 'farm']]) {
      if (S.equip) { S.arm[r] = true; continue; }   // v0.9.136：選裝備時 L2／R2 是換大類，放開不拿武器農具
      if (e[r] === 1) S.arm[r] = false;
      else if (e[r] === -1) { if (!S.arm[r] && ok() && g.padArms) g.padArms(grp); S.arm[r] = false; }
    }
    if (st.btn.l && st.btn.r) { S.lrDone.l = true; S.lrDone.r = true; }   // v0.9.141：L1 R1 一起按著是要扔（再按 Y），放開時不換物品、不跳大類
    // v0.9.143（整體糾察）先按住一邊過了 LONG 才按另一邊：長按已經跳了大類，湊成 L1＋R1 時把選著的那一格放回去，扔的是按下去以前選著的那一格
    if ((e.l === 1 || e.r === 1) && st.btn.l && st.btn.r && S.preJump != null && g && g.player && g.player.bag[S.preJump]) { g.player.sel = S.preJump; if (g.buildBag) g.buildBag(); }
    for (const [r, d] of [['l', -1], ['r', 1]]) {
      if (e[r] === 1) { S.lr[r] = now; S.lrDone[r] = false; if (st.btn.l && st.btn.r) S.lrDone[r] = true; }
      else if (st.btn[r] && S.lr[r] && !S.lrDone[r] && now - S.lr[r] >= LONG) { S.lrDone[r] = true; if (ok() && g.jumpKind) { S.preJump = g.player ? g.player.sel : null; g.jumpKind(d); } }
      if (e[r] === -1) { if (S.lr[r] && !S.lrDone[r]) tap(WORLD[r]); S.lr[r] = 0; S.lrDone[r] = false; }
    }
    if (!st.btn.l && !st.btn.r) S.preJump = null;
  }
  function flickTap(st) {   // 右搖桿撥一下：按著 L2／R2 時撥左右是換武器／農具（上下不作數），沒按著照舊（上製作、下睡、左見聞、右農書）
    const f = flickOf(st); if (!f) return;
    const r = S.equip ? '' : st.btn.zl ? 'zl' : st.btn.zr ? 'zr' : '';
    if (!r) { tap(FLICKS[f]); return; }
    S.arm[r] = true; const g = game();
    if ((f === 'l' || f === 'r') && g && !g.paused && g.canAct && g.canAct() && g.stepArms) g.stepArms(r === 'zl' ? 'weapon' : 'farm', f === 'l' ? -1 : 1);
  }
  function panel(scope, st, e, now) {
    keepFocus(scope);
    const id = scope.id, pan = id === 'map' || id === 'xie';
    if (id === 'padkb') {   // v0.9.118 螢幕鍵盤
      const v = moveVec(st, true); repeatDir(v ? (v[0] && v[1] ? [v[0], 0] : v) : null, now, (vv) => nav(scope, vv));
      if (e.a === 1 && S.focus && scope.contains(S.focus)) activate(S.focus);
      if (e.x === 1) kbBack(); if (e.y === 1) kbType(' '); if (e.b === 1 || e.plus === 1) kbClose();
      return;
    }
    if (id === 'toss') {   // v0.9.141 使用者定：扔多少用右搖桿撥（左右一個、上下十個；按著連調）
      const g = game(), ax = Math.abs(st.rx) >= Math.abs(st.ry) ? st.rx : 0, ay = ax ? 0 : st.ry, d = ax > 0.5 ? 1 : ax < -0.5 ? -1 : ay < -0.5 ? 10 : ay > 0.5 ? -10 : 0;
      if (!d) S.tossRep = null; else if (!S.tossRep || S.tossRep.d !== d) { S.tossRep = { d, t: now + 380 }; if (g && g.tossStep) g.tossStep(d); }
      else if (now >= S.tossRep.t) { S.tossRep.t = now + 70; if (g && g.tossStep) g.tossStep(d); }
    }
    if (pan) { const v = dir8(st.lx, st.ly, st.dz, null); repeatDir(v === null ? null : SEC_V[v], now, (vv, rep) => { for (const c of ARROWS(vv)) send('keydown', c, rep); for (const c of ARROWS(vv)) send('keyup', c); });
      if (st.dx || st.dy) { if (S.rep.d !== st.dx + ',' + st.dy) { S.rep.d = st.dx + ',' + st.dy; const g = game(); if (!(id === 'map' && g && !g.guideOn && g.mapPickStep && g.mapPickStep(st.dx, st.dy))) nav(scope, [st.dx, st.dy]); } } else S.rep.d = ''; }   // v0.9.203 大地圖：十字鍵在點亮過的遁門之間跳（指路開著照舊挪焦點）
    else { const v = moveVec(st, true); repeatDir(v ? (v[0] && v[1] ? [v[0], 0] : v) : null, now, (vv) => nav(scope, vv)); }
    if (Math.abs(st.ry) > 0.3 && id !== 'toss') scrollPanel(scope, st.ry * 16);
    const gm = id === 'map' ? game() : null;   // v0.9.203 大地圖選了一處遁門：A 遁、B 不遁
    if (e.a === 1) { if (gm && gm.mapPick) gm.dunGo(); else if (S.focus && scope.contains(S.focus)) activate(S.focus); else tap('Enter'); }
    if (e.b === 1) { if (gm && gm.mapPick) gm.mapPickClear(); else if (id === 'padmenu') closeMenu(); else if (id === 'padset') closePadset(); else tap('Escape'); }
    if (e.plus === 1) { if (id === 'padmenu') closeMenu(); else if (id === 'padset') closePadset(); else tap('Escape'); }
    if (id === 'map') { if (e.l === 1) tap('Minus'); if (e.r === 1) tap('Equal'); if (e.minus === 1) tap('KeyM'); if (e.x === 1) tap('KeyG'); return; }
    if (id === 'xie') { if (e.l === 1) tap('Minus'); if (e.r === 1) tap('Equal'); if (e.y === 1) tap('KeyY'); if (e.x === 1) tap('KeyT'); return; }
    if (e.l === 1 || e.r === 1) { const d = e.l === 1 ? -1 : 1, g2 = game(); if (!(g2 && g2.pageStep && g2.pageStep(id, d))) tabStep(scope, d); }   // v0.9.179 分頁的框（說話、警告、出海、霧障、拆下、讀物）：L1／R1 上一頁、下一頁；沒有分頁照舊換頁籤
    if (id === 'craft' && (e.zl === 1 || e.zr === 1) && !scope.querySelector('#craft-pop:not(.hidden)')) craftCat(scope, e.zl === 1 ? -1 : 1);   // v0.9.136 使用者定：製作欄裡 L2 往上、R2 往下換左邊那一列的種類
  }
  function craftCat(scope, k) {   // 換到上一類／下一類（到頭就停），換過的那一類捲進看得到的地方
    const box = scope.querySelector('#craft-cats'); if (!box || !tabStep(box, k)) return false;
    const on = box.querySelector('button.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' }); return true;
  }

  // ---------- 走路／選裝備（v0.9.80；v0.9.136 分大類） ----------
  const CATS = ['襯', '褲', '甲', '盔', '靴', '帽', 'totem', 'tool', 'bag', 'hold'];   // v0.9.136 使用者定的順序：身上六格、山海衣開關、具、囊、船艙
  function catOk(c) { const g = game(), p = g && g.player; if (!p) return c === 'bag'; if (c === 'hold') return (p.hold || []).length > 0; if (c === 'totem') { const t = $('totemswitch'); return !!t && !(g.demo && g.demo()) && t.getClientRects().length > 0; } return true; }   // 船艙空著、看不到山海衣開關（試玩）就跳過
  function curCat() { if (!(S.cat >= 0) || !catOk(CATS[S.cat])) S.cat = CATS.indexOf('bag'); return CATS[S.cat]; }
  function stepCat(d) { for (let k = 1; k <= CATS.length; k++) { const i = ((S.cat + d * k) % CATS.length + CATS.length) % CATS.length; if (catOk(CATS[i])) { S.cat = i; break; } } markCat(); refreshHints(); }
  function catName(c) { return c === 'totem' ? tr('山海衣開關', 'Raiment switch', '山海衣のスイッチ') : c === 'tool' ? tr('具', 'tool belt', '道具欄') : c === 'bag' ? tr('囊', 'bag', '袋') : c === 'hold' ? tr('船艙', 'hold', '船倉') : tr('身上・' + c, 'worn: ' + ({ '襯': 'undershirt', '褲': 'trousers', '甲': 'armour', '盔': 'helmet', '靴': 'boots', '帽': 'lamp hat' })[c], '身に着ける・' + c); }
  function catEls(c) { return c === 'totem' ? [$('totemswitch')] : c === 'tool' ? [$('toolbar')] : c === 'bag' ? [$('bagbar')] : c === 'hold' ? [$('hold')] : [document.querySelector('#worn .slot[data-slot="' + c + '"]')]; }
  function markCat() {   // 選中的那一類框紅（身上的格子每次重畫，所以每幀補上）
    const want = S.equip && S.last === 'pad' ? catEls(curCat()).filter(Boolean) : [];
    for (const el of document.querySelectorAll('.padcat')) if (want.indexOf(el) < 0) el.classList.remove('padcat');
    for (const el of want) if (!el.classList.contains('padcat')) el.classList.add('padcat');
  }
  function equipText() { return tr('選裝備：' + lbl('zl') + lbl('zr') + ' 換大類（身上六格、山海衣開關、具、囊、船艙），← → ↑ ↓ 在這一類裡挑 · ' + lbl('rs') + ' 回到走路', 'Choosing gear: ' + lbl('zl') + '/' + lbl('zr') + ' switch category (six worn slots, Raiment switch, tool belt, bag, hold), ← → ↑ ↓ pick within it · ' + lbl('rs') + ' back to walking', '装備を選ぶ：' + lbl('zl') + lbl('zr') + ' で種類（身の六つ、山海衣のスイッチ、道具欄、袋、船倉）、← → ↑ ↓ でその中から選ぶ · ' + lbl('rs') + ' で歩きに戻る'); }
  function setEquip(on) {
    S.equip = !!on; S.rep.k = ''; S.sec = null; hold([]); S.cat = CATS.indexOf('bag'); markCat();   // 每回從囊開始
    if (on && !S.equipTold) { S.equipTold = true; note(equipText() + tr('。框紅的那一類就是現在挑的。', '. The category framed in red is the one you are picking from.', '。赤く囲まれた種類がいま選んでいるもの。')); }   // 頭一回說一聲，之後看框紅的囊與具欄、按鍵一覽最前面那一段
    syncBadge(); refreshHints();
  }
  function syncBadge() {   // 選裝備時：囊與具欄框紅（body.padequip），按鍵一覽最前面寫「選裝備中」；只在走路的畫面、手柄是最後用的時候
    const show = !!S.equip && S.last === 'pad' && /^(world|sail)/.test(S.mode || '');
    if (show !== document.body.classList.contains('padequip')) document.body.classList.toggle('padequip', show);
  }

  // ---------- 整理身上（v0.9.124 使用者定「照推薦」：衣甲脫下、具欄卸下、船艙點選，原本只有滑鼠碰得到） ----------
  // 指令盤裡的「整理身上」：紅框在囊、具欄、身上的衣甲、船艙、山海衣開關之間走（左搖桿或十字鍵），
  // A 等於滑鼠左鍵（脫下、拿在手上／收起、選這艘、移進具欄），X 等於右鍵（衣甲修補、具欄移回囊），B 好了。開著時遊戲停住，跟別的面板一樣
  const GEAR_SEL = '#bagbar .slot:not(.empty), #toolbar .slot:not(.empty), #worn .slot:not(.empty), #hold:not(.hidden) .hrow[data-i], #totemswitch';
  function gearCands() { return Array.from(document.querySelectorAll(GEAR_SEL)).filter(el => visible(el)); }
  function setGear(on) {
    on = !!on; if (on === !!S.gear) return;
    S.gear = on; S.rep.k = ''; S.gearSig = ''; hold([]); setFocus(null); S.scope = null;
    if (on) { S.equip = false; const cs = gearCands(), f = document.querySelector('#toolbar .slot.sel') || document.querySelector('#bagbar .slot.sel'); setFocus(f && cs.indexOf(f) >= 0 ? f : cs[0] || null); S.focusIdx = Math.max(0, cs.indexOf(S.focus)); }
    document.body.classList.toggle('padgear', on);
    if (on && !S.gearTold) { S.gearTold = true; note(tr('整理身上：紅框在囊、具欄、衣甲、船艙之間走；' + lbl('a') + ' 等於滑鼠左鍵、' + lbl('x') + ' 等於右鍵、' + lbl('b') + ' 好了。整理時遊戲停著。', 'Arranging gear: the red frame moves over the bag, tool belt, clothes and armour, and the hold; ' + lbl('a') + ' is a left click, ' + lbl('x') + ' a right click, ' + lbl('b') + ' when you are done. The game waits while you arrange.', '持ち物を整える：赤い枠が袋、道具欄、衣と鎧、船倉のあいだを動く。' + lbl('a') + ' は左クリック、' + lbl('x') + ' は右クリック、' + lbl('b') + ' で終わり。整えるあいだゲームは止まる。')); }
    syncBadge(); refreshHints();
  }
  function navList(cs, v) {   // 照畫面上的位置挑下一格（跟面板裡的紅框同一套）
    if (!cs.length) return;
    if (window.XIEYI_ROT) v = XIEYI_ROT.dir(v);   // v0.9.131
    if (!S.focus || cs.indexOf(S.focus) < 0) { setFocus(cs[Math.min(S.focusIdx || 0, cs.length - 1)]); S.focusIdx = cs.indexOf(S.focus); return; }
    const a = S.focus.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = Infinity;
    for (const c of cs) { if (c === S.focus) continue;
      const r = c.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay;
      const along = dx * v[0] + dy * v[1]; if (along <= 4) continue;
      const perp = Math.abs(dx * v[1] - dy * v[0]), sc = along + perp * 2.2; if (sc < bs) { bs = sc; best = c; } }
    if (!best && v[1] === 0) { const i = cs.indexOf(S.focus); best = cs[i + v[0]] || null; }
    if (best) { setFocus(best); S.focusIdx = cs.indexOf(best); }
  }
  function gearKind(el) { return !el ? '' : el.id === 'totemswitch' ? 'totem' : el.matches('.hrow') ? 'hold' : el.matches('.worn') ? 'worn' : el.matches('.tool') ? 'tool' : 'bag'; }
  function gearClick(el, button) {
    const k = gearKind(el);
    if (button === 2 && k !== 'worn' && k !== 'tool') return;   // 右鍵只有衣甲（修補）與具欄（移回囊）有事做
    if (k === 'totem') { el.click(); return; }
    const o = { bubbles: true, cancelable: true, button }; el.dispatchEvent(new MouseEvent('mousedown', o)); el.dispatchEvent(new MouseEvent('mouseup', o));
  }
  function gearTick(st, e, now) {
    const cs = gearCands(); if (!cs.length) { setGear(false); return; }
    if (!S.focus || !S.focus.isConnected || cs.indexOf(S.focus) < 0) { setFocus(cs[Math.min(S.focusIdx || 0, cs.length - 1)]); }   // 按下去之後囊、具欄重畫了：停在原來的序號
    S.focusIdx = cs.indexOf(S.focus);
    const v = moveVec(st, true); repeatDir(v ? (v[0] && v[1] ? [v[0], 0] : v) : null, now, (vv) => navList(cs, vv));
    if (e.a === 1 && S.focus) gearClick(S.focus, 0);
    if (e.x === 1 && S.focus) gearClick(S.focus, 2);
    if (e.b === 1 || e.plus === 1 || e.rs === 1) { setGear(false); return; }
    const sig = gearHint(); if (sig !== S.gearSig) { S.gearSig = sig; refreshHints(); }
  }
  function gearHint() {   // 紅框停在哪一格，按鍵一覽就寫 A、X 這一下會做什麼
    const el = S.focus, k = gearKind(el), g = game(), nm = el && el.querySelector('.ch') ? el.querySelector('.ch').textContent : '';
    let a = '', x = '';
    if (k === 'worn') { a = tr('脫下', 'take off', '脱ぐ'); x = tr('修補', 'mend', '繕う'); }
    else if (k === 'tool') { a = el.classList.contains('sel') ? tr('收起（空手）', 'put away (empty hands)', 'しまう（素手）') : tr('拿在手上', 'hold it', '手に持つ'); x = tr('移回囊', 'back to the bag', '袋へ戻す'); }
    else if (k === 'hold') { a = el.classList.contains('sel') ? tr('不選', 'deselect', '選ぶのをやめる') : tr('選這艘', 'select this boat', 'この船を選ぶ'); }
    else if (k === 'totem') a = tr('山海衣開關', 'Raiment on/off', '山海衣のオンオフ');
    else if (k === 'bag') a = g && g.isTool && nm && g.isTool(nm) ? tr('移進具欄', 'move to the tool belt', '道具欄へ移す') : tr('選中', 'select', '選ぶ');
    return k + '|' + nm + '|' + a + '|' + x;
  }
  function gearKeys() {
    const p = (S.gearSig || '').split('|'), a = p[2] || '', x = p[3] || '';
    return '<b class="padeq">' + tr('整理身上：', 'Arranging gear: ', '持ち物を整える：') + K('←') + K('→') + K('↑') + K('↓') + tr(' 換格', ' move', ' マスを移る') + (a ? ' · ' + K(lbl('a')) + ' ' + a : '') + (x ? ' · ' + K(lbl('x')) + ' ' + x : '') + ' · ' + K(lbl('b')) + tr(' 好了', ' done', ' 終わる') + '</b>' + tr('（遊戲停著）', ' (the game waits)', '（ゲームは止まっている）');
  }

  // ---------- 指令盤 ----------
  function openMenu() {
    const m = $('padmenu'); if (!m) return; releaseAll();
    const A = lbl('a'), B = lbl('b');   // v0.9.162 改鍵：寫換過以後的那顆
    $('padmenu-note').textContent = tr(A + ' 選、' + B + ' 收起；括號裡是鍵盤的鍵。少用的都在這裡。', A + ' picks, ' + B + ' closes; the keyboard key is shown beside each. Everything you need less often is here.', A + ' で選ぶ、' + B + ' で閉じる。かっこ内はキーボードのキー。あまり使わないものはみなここに。');
    m.classList.remove('hidden'); S.focus = null; S.scope = null;
  }
  function closeMenu() { const m = $('padmenu'); if (m) m.classList.add('hidden'); }
  function menuPick(code) {
    closeMenu();
    if (code === 'pad') { openPadset(); return; }
    if (code === 'say') { const b = $('btn-say2'); if (b) b.click(); return; }   // v0.9.136 吐槽（右上角那顆鈕）
    if (code === 'totem') { const t = $('totemswitch'); if (t) t.click(); return; }   // 山海衣只有那顆開關，手柄點不到它
    if (code === 'gear') { setGear(true); return; }   // v0.9.124：衣甲、具欄、船艙
    tap(code);
  }

  // ---------- 手柄頁 ----------
  function openPadset() { const el = $('padset'); if (!el) return; el.classList.remove('hidden'); S.liveText = ''; drawLayout(); msg(''); renderLive(); }
  function closePadset() { const el = $('padset'); if (el) el.classList.add('hidden'); if (S.learn) { S.learn = null; } }
  function msg(t) { const m = $('padset-msg'); if (m) m.textContent = t; }
  function drawLayout() {
    const row = $('padset-layout'); if (!row) return;
    row.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.lay === (S.cfg.layout || 'auto')));
  }
  function setLayout(k) { S.cfg.layout = k; save(); drawLayout(); S.fam = null; refreshHints(); msg(tr('布局：', 'Layout: ', '配置：') + (k === 'auto' ? tr('自動（照手柄的名字猜）', 'automatic (guessed from the gamepad’s name)', '自動（ゲームパッドの名前から推測）') : famName(k))); }
  function curPad() { return (S.list || []).find(p => keyOfPad(p) === S.cur) || null; }
  function readout(gp) {
    if (!gp) return tr('還沒看到手柄。按一下手柄上任一鍵（瀏覽器要按過鍵才把手柄交給頁面）。', 'No gamepad seen yet. Press any button on it (the browser only hands a gamepad to the page after a button press).', 'まだゲームパッドが見えない。ゲームパッドのボタンをどれか押そう（ブラウザはボタンが押されてからゲームパッドをページに渡す）。');
    const st = read(gp), rest = S.rest[gp.id] || [], hats = S.hats[gp.id] || new Set(), m = S.cfg.pads[gp.id] || {};
    const bt = pressedNow(gp).map((d, i) => d ? i : -1).filter(i => i >= 0);
    const axs = gp.axes.map((v, i) => i + ':' + (Number.isFinite(v) ? v.toFixed(2) : '?') + (hats.has(i) ? tr('帽', 'h', 'ハット') : Math.abs(v - (rest[i] || 0)) > 0.3 ? '★' : '')).join(' ');
    const L = LBL[st.fam], down = ROLES.filter(r => st.pbtn[r]).map(r => L[r]);   // v0.9.162：讀數寫實體鍵（改過鍵也照手柄上印的）
    const v = moveVec(st, true), dirName = v ? (window.EN && EN.ja ? ['北西', '北', '北東', '西', '', '東', '南西', '南', '南東'] : window.EN && EN.on ? ['NW', 'N', 'NE', 'W', '', 'E', 'SW', 'S', 'SE'] : ['西北', '北', '東北', '西', '', '東', '西南', '南', '東南'])[(v[1] + 1) * 3 + v[0] + 1] : tr('不動', 'still', '静止');
    const others = (S.list || []).filter(p => p !== gp).map(p => shortId(p.id) + (p.mapping === 'standard' ? tr('（標準）', ' (standard)', '（標準）') : tr('（非標準）', ' (non-standard)', '（非標準）')));
    if (window.EN && EN.on) return [   // v0.9.86 英文的讀數（貼給開發的人也看得懂）
      'InkWild gamepad readout v1 · ' + (window.XIEYI_VER || ''),
      'Gamepad: ' + gp.id,
      'Mapping: ' + (gp.mapping === 'standard' ? 'standard' : 'non-standard') + ' · ' + gp.buttons.length + ' buttons ' + gp.axes.length + ' axes · ' + famName(st.fam) + (S.cfg.layout === 'auto' ? ' (auto)' : ' (manual)'),
      'Buttons held: ' + (bt.length ? bt.join(',') : 'none') + ' → ' + (down.length ? down.join(' ') : 'none'),
      'Axes: ' + (axs || 'none'),
      'Reading: walk ' + dirName + ' · right stick ' + st.rx.toFixed(2) + ',' + st.ry.toFixed(2) + (st.dx || st.dy ? ' · d-pad/hat ' + st.dx + ',' + st.dy : ''),
      'Left stick: ' + (stickOk(gp) ? 'read → the left stick walks; d-pad ↑ sky ↓ discard ←→ zoom' : 'not read yet → the d-pad walks for now. Push the left stick and see which axis above gets a ★; if none does, the browser cannot read it: use “Teach it” or start from Steam (Steam Input)'),
      'Right stick press: ' + (S.equip ? 'choosing gear now (L2/R2 category, left stick and d-pad pick within it; you stand still)' : 'walking now') + '; with no foe near, a press switches; with a foe within 5 tiles on land or 3 at sea, it hits',
      'Walking uses: ' + (Array.isArray(m.lx) ? 'taught axes ' + m.lx[0] + '/' + m.ly[0] : 'axes 0/1') + (hats.size ? ', hat axes ' + Array.from(hats).join(', ') + ' as d-pad' : '') + (Number.isInteger(m.a) ? ' · taught A=' + m.a + ' B=' + m.b + ' X=' + m.x + ' Y=' + m.y : ''),
      'Other gamepads: ' + (others.length ? others.join('; ') + ' (only the one above is read; to switch, press a button on another)' : 'none'),
    ].join('\n');
    return [
      '墨畫蒼生手柄讀數 v1 · ' + (window.XIEYI_VER || ''),
      '手柄：' + gp.id,
      '對應：' + (gp.mapping === 'standard' ? '標準' : '非標準') + ' · ' + gp.buttons.length + ' 鍵 ' + gp.axes.length + ' 軸 · ' + famName(st.fam) + (S.cfg.layout === 'auto' ? '（自動）' : '（手動）'),
      '按著的鍵號：' + (bt.length ? bt.join(',') : '無') + ' → ' + (down.length ? down.join(' ') : '無'),
      '軸：' + (axs || '無'),
      '判定：走 ' + dirName + ' · 右搖桿 ' + st.rx.toFixed(2) + ',' + st.ry.toFixed(2) + (st.dx || st.dy ? ' · 十字鍵／帽子 ' + st.dx + ',' + st.dy : ''),
      '左搖桿：' + (stickOk(gp) ? '讀得到 → 走路歸左搖桿，十字鍵 ↑觀天 ↓扔 ←→遠近' : '還沒讀到 → 十字鍵先管走路。推一推左搖桿，看上面「軸」哪一根標★；都沒★就是瀏覽器讀不到，按「教一遍」或從 Steam 開（Steam 輸入）'),
      '右搖桿按下：' + (S.equip ? '現在是選裝備（L2／R2 換類，左搖桿、十字鍵在類裡挑，人站著）' : '現在是走路') + '；近處沒有敵時按一下切換，陸上五格、海上三格內有敵就是打',
      '走路照：' + (Array.isArray(m.lx) ? '教過的軸 ' + m.lx[0] + '／' + m.ly[0] : '軸 0／1') + (hats.size ? '，帽子軸 ' + Array.from(hats).join('、') + ' 當十字鍵' : '') + (Number.isInteger(m.a) ? ' · 教過的 A=' + m.a + ' B=' + m.b + ' X=' + m.x + ' Y=' + m.y : ''),
      '其他手柄：' + (others.length ? others.join('；') + '（只讀上面這一支；要換，按另一支的鍵）' : '沒有'),
    ].join('\n');
  }
  function renderLive() {
    const el = $('padset-live'); if (!el) return;
    const gp = curPad() || (S.list || [])[0] || null, t = readout(gp);
    if (t !== S.liveText) { S.liveText = t; el.textContent = t; }
    const who = $('padset-who'); if (who) { const s = gp ? shortId(gp.id) + ' · ' + famName(family(gp.id)) : tr('還沒看到手柄', 'No gamepad seen yet', 'まだゲームパッドが見えない'); if (who.textContent !== s) who.textContent = s; }
  }
  function copyLive() {
    const t = S.liveText || readout(curPad());
    const done = () => msg(tr('讀數複製好了，貼給開發的人就能對症。', 'Readout copied. Paste it to the developer and they can see what is wrong.', '読み取り値をコピーした。開発者に貼りつければ、原因がわかる。'));
    const fail = () => msg(tr('複製不了：請選取上面的讀數自己複製。', 'Could not copy: select the readout above and copy it yourself.', 'コピーできない：上の読み取り値を選んで自分でコピーしてほしい。'));
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fail); else fail(); } catch (e) { fail(); }
  }
  function recenter() { const gp = curPad(); if (!gp) { msg(tr('還沒看到手柄。', 'No gamepad seen yet.', 'まだゲームパッドが見えない。')); return; } noteRest(gp, true); msg(tr('中點校好了：放開搖桿時的位置當作不動。', 'Centre set: wherever the sticks rest now counts as still.', '中心を合わせた：スティックを離したときの位置を静止とみなす。')); }
  function resetPad() { const gp = curPad(); if (gp) delete S.cfg.pads[gp.id]; S.cfg.layout = 'auto'; save(); drawLayout(); S.fam = null; refreshHints(); msg(tr('改回預設了。', 'Back to the defaults.', '初期設定に戻した。')); }
  // 教一遍：六步，每步先等放開、靜下來
  function startLearn() { const gp = curPad(); if (!gp) { msg(tr('先按一下手柄上任一鍵，讓瀏覽器看到它。', 'Press any button on the gamepad first so the browser can see it.', 'まずゲームパッドのボタンをどれか押して、ブラウザに見せよう。')); return; } releaseAll(); S.learn = { i: 0, phase: 'calm', t: 0, got: {}, id: gp.id }; learnMsg(); }
  function learnMsg(extra) { const L = S.learn; if (!L) return; const s = LEARN[L.i]; msg(tr('教一遍 ', 'Teach it ', '教える ') + (L.i + 1) + tr('／', '/', '／') + LEARN.length + tr('：', ': ', '：') + (L.phase === 'calm' ? tr('先放開，等一下……', 'Let go and wait a moment…', 'いったん離して、少し待って……') : tr(s.t, s.en, s.ja || s.en)) + (extra ? tr('　', ' ', '　') + extra : '') + tr('（鍵盤 Esc 取消、空白鍵略過這一步）', ' (Esc on the keyboard cancels, Space skips this step)', '（キーボードの Esc で取り消し、スペースでこの手順を飛ばす）')); }
  function learnSkip() { const L = S.learn; if (!L) return; L.i++; L.phase = 'calm'; L.t = 0; if (L.i >= LEARN.length) learnDone(); else learnMsg(tr('略過了。', 'Skipped.', '飛ばした。')); }
  function learnDone() {
    const L = S.learn; S.learn = null; if (!L) return;
    const m = {}; const g = L.got;
    if (g.lx && g.ly) { m.lx = g.lx; m.ly = g.ly; }
    for (const r of ['a', 'b', 'x', 'y']) if (Number.isInteger(g[r])) m[r] = g[r];
    S.cfg.pads[L.id] = m; save(); S.down = {}; S.wake = true;
    msg(tr('學好了' + (g.hat ? '：左搖桿報成帽子軸（八個方向），照十字鍵讀' : '') + (g.none ? '：推搖桿時瀏覽器沒看到任何軸在動，左搖桿可能讀不到；先用十字鍵走，或從 Steam 啟動、開 Steam 輸入' : '') + '。存在這個瀏覽器裡。', 'Learned' + (g.hat ? ': the left stick reports as a hat axis (eight directions), so it is read like the d-pad' : '') + (g.none ? ': the browser saw no axis move when you pushed the stick, so the left stick may not be readable; walk with the d-pad for now, or start from Steam with Steam Input on' : '') + '. Saved in this browser.', '覚えた' + (g.hat ? '：左スティックはハット軸（八方向）として届くので、十字キーと同じように読む' : '') + (g.none ? '：スティックを倒してもブラウザはどの軸の動きも見ていない。左スティックは読めないかもしれない。まず十字キーで歩くか、Steam から起動して Steam 入力をオンにしよう' : '') + '。このブラウザに保存した。'));
  }
  function learnTick(gp, now) {
    const L = S.learn, step = LEARN[L.i]; if (!step) { learnDone(); return; }
    const bt = pressedNow(gp), hats = S.hats[gp.id] || new Set();
    const hatOn = Array.from(hats).some(i => Math.abs(gp.axes[i]) <= 1.05);
    if (L.phase === 'calm') {
      const base = L.base || gp.axes.slice(), quiet = !bt.some(Boolean) && !hatOn && gp.axes.every((v, i) => hats.has(i) || !Number.isFinite(v) || Math.abs(v - (base[i] || 0)) < 0.06);
      if (!quiet || !L.base) { L.base = gp.axes.slice(); L.t = now; return; }
      if (now - L.t > 260) { L.phase = 'go'; L.t = 0; L.pick = null; L.bt0 = bt; learnMsg(); }
      return;
    }
    if (step.k === 'lx' || step.k === 'ly') {
      if (hatOn) { if (!L.t) L.t = now; if (now - L.t > 300) { L.got.hat = true; L.i = 2; L.phase = 'calm'; L.base = null; learnMsg(tr('看到的是帽子軸（八方向）。', 'That is a hat axis (eight directions).', 'これはハット軸（八方向）だ。')); } return; }
      let bi = -1, bv = 0; gp.axes.forEach((v, i) => { if (hats.has(i) || !Number.isFinite(v)) return; if (step.k === 'ly' && L.got.lx && i === L.got.lx[0]) return; const d = v - (L.base[i] || 0); if (Math.abs(d) > Math.abs(bv)) { bv = d; bi = i; } });
      if (bi >= 0 && Math.abs(bv) > 0.5) { if (!L.pick || L.pick[0] !== bi) { L.pick = [bi, bv > 0 ? 1 : -1]; L.t = now; } else if (now - L.t > 300) { L.got[step.k] = L.pick; L.i++; L.phase = 'calm'; L.base = null; learnMsg(tr('收到：軸 ' + bi + '。', 'Got it: axis ' + bi + '.', '受け取った：軸 ' + bi + '。')); } }
      else { L.pick = null; if (!L.wait) L.wait = now; if (now - L.wait > 8000) { L.wait = 0; L.got.none = true; L.i = 2; L.phase = 'calm'; L.base = null; learnMsg(tr('八息沒看到搖桿動，先跳過。', 'No stick movement for eight seconds; skipping for now.', '八秒のあいだスティックが動かなかったので、ひとまず飛ばす。')); } return; }
      L.wait = 0; return;
    }
    const i = bt.findIndex((d, k) => d && !L.bt0[k]);
    if (i >= 0) { const dup = ['a', 'b', 'x', 'y'].find(r => r !== step.k && L.got[r] === i); if (dup) { learnMsg(tr('這顆已經當「' + dup.toUpperCase() + '」了，換一顆。', 'That button is already “' + dup.toUpperCase() + '”; pick another.', 'このボタンはもう「' + dup.toUpperCase() + '」になっている。別のボタンを。')); L.bt0 = bt; return; } L.got[step.k] = i; L.i++; L.phase = 'calm'; L.base = null; if (L.i >= LEARN.length) learnDone(); else learnMsg(tr('收到：鍵 ' + i + '。', 'Got it: button ' + i + '.', '受け取った：ボタン ' + i + '。')); }
  }

  // ---------- 鍵盤還是手柄：按鍵說明與提示列換字 ----------
  function setLast(k) {
    if (S.last === k) return; S.last = k; syncBadge(); document.body.classList.toggle('padlast', k === 'pad');
    if (k !== 'pad' && S.focus) setFocus(null);
    refreshHints();
  }
  function lbl(r) { const M = padMap(); return LBL[S.fam || 'xbox'][M && M[r] ? M[r] : r]; }   // v0.9.162 改鍵：寫那顆實體鍵上的字
  const K = (t) => '<kbd class="pad">' + t + '</kbd>';
  function padKeys() {
    if (S.gear) return gearKeys();   // v0.9.124
    const ok = stickOk(curPad());
    if (window.EN && EN.ja) return (S.equip ? '<b class="padeq">装備を選んでいる（' + catName(curCat()) + '）：' + K(lbl('zl')) + K(lbl('zr')) + ' 種類 · ' + K('←') + K('→') + K('↑') + K('↓') + ' 選ぶ · ' + K(lbl('rs')) + ' で歩きに戻る</b> · ' : '') + (ok ? K('左スティック') + ' 歩く · ' + K('十字キー') + ' ↑空を見る ↓捨てる ←→遠近 · ' : K('十字キー') + ' 歩く（左スティックはまだ読めない） · ') + K(lbl('a')) + ' 取る／打つ · ' + K(lbl('x')) + ' 置く／使う · ' + K(lbl('y')) + ' 食べる · ' + K(lbl('l')) + K(lbl('r')) + ' 袋のマス（長押し：物 ⇄ 食べ物） · ' + K(lbl('zl')) + ' 武器 · ' + K(lbl('zr')) + ' 農具（押しながら右スティック←→で一つずつ） · ' + K('右スティック') + ' ↑製作 ↓眠る ←見聞録 →農書 · ' + K(lbl('rs')) + ' 近くに敵がいれば打つ、いなければ歩き／装備選び · ' + K(lbl('ls')) + ' 武器 ⇄ 農具 · ' + K(lbl('minus')) + ' 地図 · ' + K(lbl('plus')) + ' 一時停止 · ' + K(lbl('b')) + ' コマンド（持ち物を整える、神兵、餌、捕まえる、パチンコ、写生、船倉……。知らせが浮いていれば、まず一番新しいものを消す）· 船の上では ' + K(ok ? '左スティック' : '十字キー') + ' で船を進め、' + K('右スティック') + ' で甲板を歩く';   // v0.9.98 日文
    if (window.EN && EN.on) return (S.equip ? '<b class="padeq">Choosing gear (' + catName(curCat()) + '): ' + K(lbl('zl')) + K(lbl('zr')) + ' category · ' + K('←') + K('→') + K('↑') + K('↓') + ' pick · ' + K(lbl('rs')) + ' back to walking</b> · ' : '') + (ok ? K('L-stick') + ' move · ' + K('D-pad') + ' ↑sky ↓discard ←→zoom · ' : K('D-pad') + ' move (left stick not read yet) · ') + K(lbl('a')) + ' take/hit · ' + K(lbl('x')) + ' place/use · ' + K(lbl('y')) + ' eat · ' + K(lbl('l')) + K(lbl('r')) + ' bag slot (hold: items ⇄ food) · ' + K(lbl('zl')) + ' weapon · ' + K(lbl('zr')) + ' farm tool (hold + R-stick ←→ to step) · ' + K('R-stick') + ' ↑craft ↓sleep ←journal →almanac · ' + K(lbl('rs')) + ' hit if a foe is near, else walk / choose gear · ' + K(lbl('ls')) + ' weapon ⇄ farm tool · ' + K(lbl('minus')) + ' map · ' + K(lbl('plus')) + ' pause · ' + K(lbl('b')) + ' commands (arrange gear, divine arms, feed, catch, slingshot, sketch, hold…; with a notice floating, it dismisses the newest first) · afloat ' + K(ok ? 'L-stick' : 'D-pad') + ' sails, ' + K('R-stick') + ' walks the deck';   // v0.9.82 英文
    return (S.equip ? '<b class="padeq">選裝備中（' + catName(curCat()) + '）：' + K(lbl('zl')) + K(lbl('zr')) + ' 換類 · ' + K('←') + K('→') + K('↑') + K('↓') + ' 挑 · ' + K(lbl('rs')) + ' 回到走路</b> · ' : '') + (ok ? K('左搖桿') + ' 走 · ' + K('十字鍵') + ' ↑觀天 ↓扔 ←→遠近 · ' : K('十字鍵') + ' 走（左搖桿還沒讀到） · ') + K(lbl('a')) + ' 取／打 · ' + K(lbl('x')) + ' 放／用 · ' + K(lbl('y')) + ' 吃 · ' + K(lbl('l')) + K(lbl('r')) + ' 換囊格（長按：物品⇄吃的） · ' + K(lbl('zl')) + ' 武器 · ' + K(lbl('zr')) + ' 農具（按著撥右搖桿←→換一格） · ' + K('右搖桿') + ' ↑製作 ↓睡 ←見聞 →農書 · ' + K(lbl('rs')) + ' 近處有敵是打，沒有是走路／選裝備 · ' + K(lbl('ls')) + ' 武器⇄農具 · ' + K(lbl('minus')) + ' 地圖 · ' + K(lbl('plus')) + ' 暫停 · ' + K(lbl('b')) + ' 指令（整理身上、神兵、餵、捉、彈弓、寫生、船艙……；畫面上浮著提示時先收最新的一張）· 船上 ' + K(ok ? '左搖桿' : '十字鍵') + ' 開船、' + K('右搖桿') + ' 船上走';
  }
  function refreshHints() {
    const gp = curPad(); S.fam = gp ? family(gp.id) : (S.fam || 'xbox');
    const k = $('keys'), sk = document.querySelector('#start .footrow .keys');
    if (k && S.keysHtml !== null) k.innerHTML = S.last === 'pad' ? padKeys() : S.keysHtml;
    if (sk && S.startKeys !== null) sk.innerHTML = S.last === 'pad' ? tr('手柄：左搖桿或十字鍵選、' + lbl('a') + ' 按下、' + lbl('b') + ' 返回', 'Gamepad: left stick or d-pad to choose, ' + lbl('a') + ' to press, ' + lbl('b') + ' to go back', 'ゲームパッド：左スティックか十字キーで選び、' + lbl('a') + ' で決定、' + lbl('b') + ' で戻る') : S.startKeys;   // v0.9.81：起始頁那行原文帶著中英兩段（.zh-only／.en-only）
    panelHints();
    const g = game(); if (g) g.lastMsg = null;
  }
  // v0.9.118：面板標題旁的按鍵說明（「點一下就做 · E/F/Esc 離開」）——手柄是最後用的時候藏起來，換成「A 按下 · B 返回」（CSS 的 body.padlast）
  function panelHints() {
    const t = tr('手柄：' + K(lbl('a')) + ' 按下 · ' + K(lbl('b')) + ' 返回 · ' + K(lbl('l')) + K(lbl('r')) + ' 換頁', 'Gamepad: ' + K(lbl('a')) + ' press · ' + K(lbl('b')) + ' back · ' + K(lbl('l')) + K(lbl('r')) + ' tabs', 'ゲームパッド：' + K(lbl('a')) + ' で決定 · ' + K(lbl('b')) + ' で戻る · ' + K(lbl('l')) + K(lbl('r')) + ' でページ');
    const tc = t + tr(' · ' + K(lbl('zl')) + K(lbl('zr')) + ' 上下換類', ' · ' + K(lbl('zl')) + K(lbl('zr')) + ' category up/down', ' · ' + K(lbl('zl')) + K(lbl('zr')) + ' で種類を上下');   // v0.9.136 製作欄多一句
    for (const sp of document.querySelectorAll('.maphead span')) {
      if (sp.classList.contains('padhint') || !sp.querySelector(':scope > kbd')) continue;
      let h = sp.nextElementSibling; if (!h || !h.classList.contains('padhint')) { h = document.createElement('span'); h.className = 'padhint dim'; sp.after(h); }
      const want = sp.closest('#craft') ? tc : t; if (h.innerHTML !== want) h.innerHTML = want;
    }
  }

  // ---------- 螢幕鍵盤（v0.9.118，Steam Deck 認證要的：要打字的地方手柄也打得了）----------
  // 遊戲裡要打字的只有兩處：生存之道的檢索框、起始頁的世界種子（兩樣都不打也照玩）。手柄選到文字框按 A：
  //  1. 桌面版、在 Steam Deck 上：叫 Steam 的浮動鍵盤（steamworks.js 的 utils.showFloatingGamepadTextInput），中日文都打得了；
  //  2. 叫不出來（網頁版、電腦上、Steam 沒開）：開遊戲自己的鍵盤——種子是數字與字母；檢索框是生存之道目錄裡的條目名（中日文用手柄拼不出字，挑一個詞就好），英文另有字母。
  //  A 按下、X 退一格、Y 空白、B 或＋ 打完
  const KB_DIGITS = '1234567890', KB_LETTERS = 'QWERTYUIOPASDFGHJKLZXCVBNM';
  function kbOpenNow() { const o = $('padkb'); return !!o && !o.classList.contains('hidden'); }
  function kbBuild() {
    let ov = $('padkb'); if (ov) return ov;
    ov = document.createElement('div'); ov.id = 'padkb'; ov.className = 'overlay hidden';
    ov.innerHTML = '<div class="panel padkb"><h2 id="padkb-title"></h2><div id="padkb-val" class="padkb-val"></div><div id="padkb-words" class="padkb-words"></div><div id="padkb-keys" class="padkb-keys"></div>'
      + '<div class="row padkb-row"><button id="padkb-bs" class="ghost"></button><button id="padkb-sp" class="ghost"></button><button id="padkb-clr" class="ghost"></button><button id="padkb-ok"></button></div><p id="padkb-help" class="dim small"></p></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', (ev) => {
      if (ev.target === ov) { kbClose(); return; }
      const b = ev.target.closest('button'); if (!b) return;
      if (b.id === 'padkb-bs') kbBack(); else if (b.id === 'padkb-sp') kbType(' '); else if (b.id === 'padkb-clr') kbSet(''); else if (b.id === 'padkb-ok') kbClose();
      else if (b.dataset.ch !== undefined) kbType(b.dataset.ch); else if (b.dataset.word !== undefined) { kbSet(b.dataset.word); kbClose(); }
    });
    return ov;
  }
  function kbSet(v) {
    const el = S.kb && S.kb.el; if (!el) return;
    const max = el.maxLength > 0 ? el.maxLength : 64; el.value = String(v).slice(0, max);
    el.dispatchEvent(new Event('input', { bubbles: true })); kbShow();
  }
  function kbType(ch) { const el = S.kb && S.kb.el; if (el) kbSet(el.value + ch); }
  function kbBack() { const el = S.kb && S.kb.el; if (el) kbSet(Array.from(el.value).slice(0, -1).join('')); }
  function kbShow() { const el = S.kb && S.kb.el, v = $('padkb-val'); if (el && v) v.textContent = el.value || tr('（空的）', '(empty)', '（空）'); }
  function kbWords() {   // 檢索框：照這個語言的生存之道目錄挑條目名（目錄裡沒有的詞，檢索也多半找不到）
    const seen = new Set(), out = [];
    for (const a of document.querySelectorAll('#help-toc a[data-go]:not(.toch)')) { const t = a.textContent.trim(); if (t && t.length <= 24 && !seen.has(t)) { seen.add(t); out.push(t); } }
    return out.slice(0, 140);
  }
  function kbOpenOwn(el) {
    const ov = kbBuild(), seed = el.id === 'seed', words = seed ? [] : kbWords(), latin = !!(window.EN && EN.on && !EN.ja);   // 英文介面的檢索另有字母（中日文用手柄拼不出字，只挑條目）
    S.kb = { el, back: S.focus };
    $('padkb-title').textContent = seed ? tr('世界種子', 'World seed', 'ワールドシード') : tr('檢索生存之道', 'Search The Way to Survive', '生存の道を検索');
    const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    $('padkb-words').innerHTML = words.length ? '<p class="dim small">' + tr('挑一個條目：', 'Pick an entry:', '項目を一つ選ぶ：') + '</p>' + words.map(w => '<button class="ghost" data-word="' + esc(w) + '">' + esc(w) + '</button>').join('') : '';
    const keys = seed ? KB_DIGITS + KB_LETTERS : latin ? KB_LETTERS.toLowerCase() : '';
    $('padkb-keys').innerHTML = Array.from(keys).map(c => '<button class="ghost" data-ch="' + c + '" data-han>' + c + '</button>').join('');
    $('padkb-bs').textContent = tr('⌫ 退一格', '⌫ Back', '⌫ 一字消す'); $('padkb-sp').textContent = tr('空白', 'Space', '空白');
    $('padkb-clr').textContent = tr('清空', 'Clear', '全部消す'); $('padkb-ok').textContent = tr('打完了', 'Done', '入力終わり');
    $('padkb-sp').classList.toggle('hidden', seed);
    $('padkb-help').innerHTML = tr(K(lbl('a')) + ' 按下 · ' + K(lbl('x')) + ' 退一格 · ' + K(lbl('y')) + ' 空白 · ' + K(lbl('b')) + ' 打完', K(lbl('a')) + ' press · ' + K(lbl('x')) + ' back · ' + K(lbl('y')) + ' space · ' + K(lbl('b')) + ' done', K(lbl('a')) + ' で決定 · ' + K(lbl('x')) + ' で一字消す · ' + K(lbl('y')) + ' で空白 · ' + K(lbl('b')) + ' で終わり');
    ov.classList.remove('hidden'); kbShow(); S.scope = null;
  }
  async function openKb(el) {
    const SK = window.XIEYI_STEAM;
    if (SK && typeof SK.keyboard === 'function') {   // Steam Deck：Steam 自己的浮動鍵盤，打的字直接進文字框（中日文也行）
      try {
        el.focus(); const r = el.getBoundingClientRect(), d = window.devicePixelRatio || 1;
        const res = await SK.keyboard(0, Math.round(r.left * d), Math.round(r.top * d), Math.round(r.width * d), Math.round(r.height * d));
        if (res === 'ok') { S.steamKb = res; return; }
        S.steamKb = res;
      } catch (e) { S.steamKb = 'err'; }
    }
    kbOpenOwn(el);
  }
  function kbClose() {
    const ov = $('padkb'), k = S.kb; if (!ov) return;
    ov.classList.add('hidden'); S.kb = null;
    if (k && k.el && k.el.isConnected) { const sc = k.el.closest('.overlay'); if (sc) { S.scope = sc; setFocus(k.el); } }
  }
  const GLY = { E: 'a', Space: 'a', F: 'x', V: 'y', '[': 'l', ']': 'r', P: 'zl', O: 'zr', M: 'minus', Esc: 'plus', '/': 'ls' };   // v0.9.130：LS 是 /（武器、農具互換），神兵（L）改在指令盤
  const FLICK_GLY = { C: '右搖桿↑', R: '右搖桿↓', J: '右搖桿←', K: '右搖桿→' };
  const MENU_GLY = { L: '神兵', B: '船艙', Q: '餵', '=': '捉', T: '觀天', X: '寫生', H: '生存之道', N: '靜音', Y: '彈弓', '7': '神兵', '8': '神兵', '9': '神兵' };
  const MENU_GLY_JA = { L: '神兵', B: '船倉', Q: '餌', '=': '捕る', T: '空', X: '写生', H: '生存の道', N: '消音', Y: 'パチンコ', '7': '神兵', '8': '神兵', '9': '神兵' };   // v0.9.98 日文
  const MENU_GLY_EN = { L: 'divine arms', B: 'hold', Q: 'feed', '=': 'catch', T: 'sky', X: 'sketch', H: 'manual', N: 'mute', Y: 'slingshot', '7': 'divine arms', '8': 'divine arms', '9': 'divine arms' };   // v0.9.87 英文
  const PADW = (zh) => (window.EN && EN.ja ? { '右搖桿': '右スティック', '左搖桿': '左スティック', '十字鍵': '十字キー' }[zh] || zh : window.EN && EN.on ? { '右搖桿': 'R-stick', '左搖桿': 'L-stick', '十字鍵': 'D-pad' }[zh] || zh : zh);
  function glyph(k, sail) {
    const ok = stickOk(curPad());
    if (GLY[k]) return lbl(GLY[k]);
    if (ok && (k === 'T' || k === 'R')) return PADW('十字鍵') + (k === 'T' ? '↑' : '↓');   // v0.9.79
    if (FLICK_GLY[k]) return PADW('右搖桿') + FLICK_GLY[k].slice(-1);
    if (k === 'WASD') return PADW(sail ? '右搖桿' : ok ? '左搖桿' : '十字鍵');
    if (k === '1' || k === '2' || k === '3' || k === '4') return PADW(ok ? '左搖桿' : '十字鍵') + { 1: '←', 2: '↑', 3: '↓', 4: '→' }[k];
    if (MENU_GLY[k]) return lbl('b') + '·' + (window.EN && EN.ja ? MENU_GLY_JA[k] : window.EN && EN.on ? MENU_GLY_EN[k] : MENU_GLY[k]);
    if (k === 'Enter') return lbl('a');
    return '';
  }
  // v0.9.118（Steam Deck 認證要看的：說明裡的按鍵字要跟著手柄）：提示列以外，小框提示、說話視窗、教程裡的句子多半把鍵寫在字裡——
  // 中文「按 F」「按住 E」、英文「press F」「hold E」、日文「F で」「E を押す」。手柄是最後用的，就把認得的鍵換成手柄上的字；認不得的（例如荷包的 A 全取）照舊
  const KT = '(Esc|Enter|Space|WASD|[A-Z]|[0-9]|=|/)(?![A-Za-z0-9])';
  const RE_ZH = new RegExp('(按住?|長按) ?' + KT, 'g'), RE_EN = new RegExp('\\b([Pp]ress|[Hh]old) ' + KT, 'g'), RE_JA = new RegExp('(?<![A-Za-z0-9>/])' + KT + ' ?(?=(?:キー)?(?:で|を押|を長押))', 'g');
  function glyphs(s) {   // 提示列：手柄是最後用的就把 <kbd>E</kbd> 換成 A
    if (S.last !== 'pad' || typeof s !== 'string') return s;
    const sail = S.mode === 'sail', sw = (k) => { const t = glyph(k === 'Space' ? 'Space' : k, sail); return t ? K(t) : ''; };
    if (s.indexOf('<kbd>') >= 0) s = s.replace(/<kbd>([^<]{1,8})<\/kbd>/g, (m0, k) => sw(k) || m0);
    return s.replace(RE_ZH, (m0, pre, k) => { const t = sw(k); return t ? pre + ' ' + t : m0; })
      .replace(RE_EN, (m0, pre, k) => { const t = sw(k); return t ? pre + ' ' + t : m0; })
      .replace(RE_JA, (m0, k) => { const t = sw(k); return t ? t + ' ' : m0; });
  }

  // ---------- 小提示 ----------
  function note(t) {
    const g = game(); if (g && g.toast && $('start') && hidden($('start'))) { g.toast(tr('手柄', 'Gamepad', 'ゲームパッド'), t, 6000, { k: 'sys' }); return; }   // v0.9.173 接上、拔掉手柄是介面的事：照舊排在正上方
    let el = $('padnote'); if (!el) return; el.textContent = t; el.classList.remove('hidden'); clearTimeout(S.noteT); S.noteT = setTimeout(() => el.classList.add('hidden'), 6000);
  }

  // ---------- 主迴圈 ----------
  function frame(now) {
    requestAnimationFrame(frame);
    if (!S.on || document.hidden) return;
    let gp; try { gp = choose(); } catch (e) { return; }
    if (!$('padset') || hidden($('padset'))) { /* 不畫讀數 */ } else renderLive();
    if (!gp) return;
    if (S.learn) { learnTick(gp, now); return; }
    const st = read(gp); S.fam = st.fam;
    if (window.CH2_CUT && CH2_CUT.on) { const b = ROLES.some(r => st.btn[r]); if (S.cutWas && b && !S.cutHeld) CH2_CUT.stop(); S.cutHeld = b; S.cutWas = true; return; }   // v0.10.0：地維的過場裡按手柄任一鍵就跳過（進過場那一下還按著的不算）
    S.cutWas = false;
    const any = ROLES.some(r => st.btn[r]) || st.dx || st.dy || Math.hypot(st.lx, st.ly) > st.dz || Math.hypot(st.rx, st.ry) > st.dz;
    if (any) setLast('pad');
    if (S.cap) { capTick(st); syncBadge(); return; }   // v0.9.162 改鍵的面板在等一顆鍵：這一下歸它，不送進遊戲
    try { route(st, now); } catch (e) { if (!S.errs) S.errs = 0; if (S.errs++ < 5) console.error(e); }
    syncBadge();
  }
  // v0.9.162 改鍵：等下一顆新按下去的實體鍵（開始時已經按著的要先放開；＋是取消）。拿到以後下一幀當成剛叫醒，還按著的鍵不算新的一下
  function capTick(st) {
    const C = S.cap; if (!C.prev) { C.prev = Object.assign({}, st.pbtn); return; }
    const p = ROLES.find(r => st.pbtn[r] && !C.prev[r]); C.prev = Object.assign({}, st.pbtn); if (!p) return;
    S.cap = null; S.wake = true; releaseAll();
    try { C.fn(p === 'plus' ? null : p); } catch (e) { console.error(e); }
  }
  function init() {
    kbBuild();   // v0.9.118：螢幕鍵盤先建好（遊戲的 panelOpen() 第一次就記下有哪些面板）
    const grid = $('padmenu-grid');
    const fill = () => { if (grid) grid.innerHTML = MENU.map(([t, c, en, ja]) => '<button data-code="' + c + '">' + tr(t, en, ja || en) + (KB_LABEL[c] ? ' <kbd>' + KB_LABEL[c] + '</kbd>' : '') + '</button>').join(''); };
    fill(); if (window.EN) EN.onChange(fill);   // v0.9.86：換語言重畫指令盤
    if (grid) grid.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-code]'); if (b) menuPick(b.dataset.code); });
    const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
    on('padmenu-close', closeMenu); on('padset-close', closePadset); on('padset-learn', startLearn); on('padset-center', recenter); on('padset-reset', resetPad); on('padset-copy', copyLive);
    on('btn-pad', openPadset); on('pause-pad', openPadset);
    const row = $('padset-layout'); if (row) row.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-lay]'); if (b) setLayout(b.dataset.lay); });
    window.addEventListener('keydown', (ev) => {   // 指令盤、手柄頁開著：鍵盤的鍵歸它們（Esc 收起、教一遍時空白鍵略過），不給遊戲
      if (ev.code === 'Escape' && kbOpenNow()) { kbClose(); ev.preventDefault(); ev.stopImmediatePropagation(); return; }   // v0.9.118
      if (S.sending) return;
      if (ev.isTrusted) setLast('kb');
      const pm = $('padmenu'), ps = $('padset');
      if (ps && !hidden(ps)) { if (ev.code === 'Escape') { if (S.learn) { S.learn = null; msg(tr('取消了。', 'Cancelled.', '取り消した。')); } else closePadset(); } else if (ev.code === 'Space' && S.learn) learnSkip(); ev.preventDefault(); ev.stopImmediatePropagation(); return; }
      if (pm && !hidden(pm)) { if (ev.code === 'Escape') closeMenu(); ev.preventDefault(); ev.stopImmediatePropagation(); }
    }, true);
    window.addEventListener('mousedown', (ev) => { if (ev.isTrusted) setLast('kb'); }, true);
    requestAnimationFrame(frame);
  }

  window.PAD = {
    glyphs, openPadset, closePadset, openMenu, closeMenu, setLayout,
    openKb, closeKb: kbClose, focusOn: (el) => { S.scope = el && el.closest('.overlay'); setFocus(el); }, get steamKb() { return S.steamKb; },   // v0.9.118 螢幕鍵盤（focusOn 給測試用）
    get last() { return S.last; }, get mode() { return S.mode; }, get equip() { return !!S.equip; }, get cat() { return S.equip ? curCat() : ''; }, get gear() { return !!S.gear; }, setGear, get focus() { return S.focus; }, get cur() { return S.cur; },
    readout: () => readout(curPad()), family, _S: S, scrollPanel,   // v0.9.187 右搖桿捲面板（測試用）
    label: (r) => lbl(r), word: (w) => PADW(w), stick: () => stickOk(curPad()),   // v0.9.129 教程的手柄版：照手柄的家族寫鈕上的字、照語言寫「左搖桿／十字鍵」、左搖桿讀不讀得到
    ROLES: PAD_ROLES, map: () => padMap(true), physLabel: (p) => LBL[S.fam || 'xbox'][p] || p,   // v0.9.162 改鍵：能改的鍵、目前這一套（換過的 → 實體）、實體鍵上的字
    capture(fn) { releaseAll(); let prev = null; try { const gp = curPad(); if (gp) prev = Object.assign({}, read(gp).pbtn); } catch (e) { prev = null; } S.cap = { fn, prev }; }, cancel() { if (S.cap) { S.cap = null; S.wake = true; } }, get capturing() { return !!S.cap; },   // 改鍵：開始時就記下按著的鍵（用手柄按下那一列時，那一下不算）
    enable(v) { S.on = v !== false; if (!S.on) releaseAll(); },
  };
  if (window.EN) EN.onChange(() => { refreshHints(); if ($('padset') && !hidden($('padset'))) { S.liveText = ''; renderLive(); } });   // v0.9.82：換語言時手柄的按鍵一覽跟著換
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

// ach.js —— 成就（v0.9.54 使用者定：Steam 遊戲都要有）
// 成就跟著「人」不跟著「局」：記在 localStorage 的 xieyi.ach（桌面版由 disk.js 寫成 xieyi.ach.sav，跟著 Steam Cloud），
// 哪一格、哪一局拿到的都算；測試格（無敵）拿不到。桌面版另經 preload 的 window.XIEYI_STEAM 報給 Steam（試玩版不報，
// 留在本機，完整版第一次開會一併補報）。清單的 id 就是 Steamworks 後台的 API 名稱，定了就別改。
// 每一條：ch 印上的字、name／desc 繁中、en／enDesc 英文（Steamworks 的英文欄）、g 哪一組、hidden 隱藏（解鎖前只寫「？？？」）、hint 隱藏成就沒拿到時的一句小提示（v0.9.58；enHint 是英文；v0.9.59 起 Steam 上不勾 Hidden、說明欄填提示，v0.9.60 起帶 steamHidden 的（飛蝗、雷擊不死：名字本身就說了答案）在 Steam 照舊勾 Hidden，只有「服了？服了！」露提示）、demo 試玩範圍裡拿得到。
(function () {
  'use strict';
  const KEY = 'xieyi.ach';
  const GROUPS = [   // [代號, 中文, 英文（v0.9.81）]
    ['first', '初入紙中', 'Into the Paper'], ['life', '耕讀漁樵', 'Plough, Book, Line and Axe'], ['sea', '渡海', 'Across the Sea'], ['beast', '斬妖', 'Slaying Demons'], ['four', '四象', 'The Four Symbols'], ['boss', '大魔王', 'Great Demons'], ['sky', '天地', 'Heaven and Earth'], ['hidden', '隱藏', 'Hidden'],
  ];
  const LIST = [
    // 初入紙中：試玩裡都拿得到（v0.9.73 起試玩照難度到魄來的頭一夜過完，宗師最短，第九夜）
    { id: 'DAWN', g: 'first', ch: '曉', name: '破曉', desc: '活過第一夜，看見第二日的天亮。', en: 'Daybreak', enDesc: 'Live through the first night and see the next dawn.', demo: 1 },
    { id: 'CRAFT', g: 'first', ch: '作', name: '始作', desc: '在製作欄做出第一樣東西。', en: 'First Making', enDesc: 'Craft your first item.', demo: 1 },
    { id: 'FIRE', g: 'first', ch: '火', name: '舉火', desc: '在灶裡（或鼎下）生起第一把火。', en: 'Kindling', enDesc: 'Light your first fire in a stove or under a cauldron.', demo: 1 },
    { id: 'SHELTER', g: 'first', ch: '膝', name: '容膝', desc: '睡在磚、甓、門、窗圍起來、三十八格以內的屋裡。「審容膝之易安。」', en: 'Room Enough', enDesc: 'Sleep in a room of at most 38 tiles walled in with bricks, fired bricks, doors and windows.', demo: 1 },
    { id: 'GHOST', g: 'first', ch: '燭', name: '燭幽', desc: '讓一隻魄在地上的燈火裡煙滅。', en: 'Light in the Dark', enDesc: 'Let a wraith burn away in a lamp or fire on the ground.', demo: 1 },
    { id: 'NIGHT13', g: 'first', ch: '旦', name: '待旦', desc: '熬過魄來的頭一夜，看見天亮（逍遙第十八、初履第十五、人間第十二、宗師第九夜）。', en: 'Waiting for Dawn', enDesc: 'Survive the first night the wraiths walk and see the dawn (night 18, 15, 12 or 9, from Carefree to Grandmaster).', demo: 1 },   // v0.9.62：原本寫「魄頭一回出來的那一夜」，只有人間對（初履第二十一夜、宗師第九夜）
    { id: 'EAGLE', g: 'first', ch: '鷹', name: '臂鷹', desc: '馴服一隻鷹。', en: 'Eagle on the Arm', enDesc: 'Tame an eagle.', demo: 1 },
    { id: 'REVIVE', g: 'first', ch: '魂', name: '魂兮歸來', desc: '頭一回死了又活過來。', en: 'Soul, Come Back', enDesc: 'Die for the first time and rise again.', demo: 1 },
    // 耕讀漁樵
    { id: 'ANGLE', g: 'life', ch: '綸', name: '垂綸', desc: '用釣竿釣上一條魚。', en: 'Casting the Line', enDesc: 'Catch a fish with a rod.', demo: 1 },
    { id: 'HARVEST', g: 'life', ch: '穡', name: '稼穡', desc: '收成一畦自己種下的穀。', en: 'Sowing and Reaping', enDesc: 'Harvest grain you planted yourself.' },
    { id: 'HARMONY', g: 'life', ch: '和', name: '調和', desc: '吃一頓調和的飯：五穀的菜，配一樣配菜。', en: 'In Harmony', enDesc: 'Eat a harmonised meal: a grain dish with a side dish.', demo: 1 },   // v0.9.62：試玩裡拿得到（野生的穗、釜甑、配菜都有）
    { id: 'KILN', g: 'life', ch: '埴', name: '埏埴', desc: '在窯裡燒成第一件陶器。「埏埴以為器。」', en: 'Shaping Clay', enDesc: 'Fire your first pottery in a kiln.', demo: 1 },
    { id: 'CAT', g: 'life', ch: '狸', name: '狸奴', desc: '一隻狸肯留下來，守你的田。', en: 'A Cat for the Fields', enDesc: 'A wildcat agrees to stay and guard your fields.' },
    { id: 'HOME', g: 'life', ch: '居', name: '安居', desc: '睡在一間居裡：三十八格以內的屋子，屋裡有床、有灶、有櫃或甕。', en: 'Settled', enDesc: 'Sleep in a proper home: a room of at most 38 tiles with a bed, a stove and a chest or storage jar.', demo: 1 },
    { id: 'PLAQUE', g: 'life', ch: '匾', name: '題匾', desc: '在自己屋子的門上掛一塊匾。', en: 'Naming the Hall', enDesc: 'Hang a plaque over the door of your house.', demo: 1 },
    { id: 'READ', g: 'life', ch: '讀', name: '晴耕雨讀', desc: '雨雪天或冬夜，在屋裡燈下讀書。', en: 'Plough by Sun, Read by Rain', enDesc: 'Read by lamplight indoors on a day of rain or snow, or a winter night.', demo: 1 },
    { id: 'PILL', g: 'life', ch: '丹', name: '丹成', desc: '在鼎裡煉成一顆丹。', en: 'The Elixir', enDesc: 'Refine an elixir in the cauldron.', demo: 1 },
    // 渡海
    { id: 'SHIP', g: 'sea', ch: '舟', name: '刳木為舟', desc: '造一艘船，放下水。', en: 'Hollowing Wood for a Boat', enDesc: 'Build a boat and put it in the water.' },
    { id: 'ISLE', g: 'sea', ch: '桴', name: '乘桴', desc: '登上本島以外、有名字的陸塊（四百格以上；地界的島、無名的孤嶼不算）。「乘桴浮于海。」', en: 'Afloat on a Raft', enDesc: 'Set foot on a named landmass beyond your home island (400 tiles or more; territory islands and nameless islets do not count).' },
    { id: 'TOTEM', g: 'sea', ch: '衣', name: '山海衣', desc: '穿上山海衣：膽氣十六重、五件衣甲穿齊、至少一件鎢鋼。', en: 'Raiment of Mountains and Seas', enDesc: 'Wear the Raiment: courage tier 16, all five pieces worn, at least one of tungsten steel.' },
    { id: 'GOD', g: 'sea', ch: '兵', name: '神兵', desc: '鑄成一件神兵。', en: 'Divine Weapon', enDesc: 'Forge a divine weapon.' },
    { id: 'GATES', g: 'sea', ch: '津', name: '通衢', desc: '點亮十處傳送點。', en: 'Crossroads', enDesc: 'Light ten waypoints.' },
    { id: 'ZONES', g: 'sea', ch: '荒', name: '八荒', desc: '到過紙上八處地界。有大魔王的四處要應戰、走進去才算；不周山要先集齊三個魂環。', en: 'The Eight Wilds', enDesc: 'Reach all eight territories on the paper. The four great demons’ territories count only once you accept the fight and step in; Buzhou Mountain also needs all three soul rings first.' },
    { id: 'REGIONS', g: 'sea', ch: '方', name: '五方', desc: '走過大漠、火山、川原、雪原、青野。', en: 'Five Quarters', enDesc: 'Walk through desert, volcano, river plain, snowfield and green wild.' },
    // 斬妖：小魔王
    { id: 'SHEN', g: 'beast', ch: '蜃', name: '破蜃樓', desc: '斃一頭蜃。', en: 'Mirage Breaker', enDesc: 'Slay a Shen, the mirage-breathing clam of the deep.' },
    { id: 'TOOTH', g: 'beast', ch: '齒', name: '誅鑿齒', desc: '斃一隻鑿齒。「誅鑿齒於疇華之野。」', en: 'Chisel-Tooth Slain', enDesc: 'Slay a Zaochi.' },
    { id: 'HARPY', g: 'beast', ch: '雕', name: '落蠱雕', desc: '斃一隻蠱雕。', en: 'Gudiao Downed', enDesc: 'Bring down a Gudiao.' },
    { id: 'BIFANG', g: 'beast', ch: '畢', name: '止訛火', desc: '斃一隻畢方。', en: 'False Fire Quenched', enDesc: 'Slay a Bifang.' },
    { id: 'CODEX', g: 'beast', ch: '誌', name: '博物', desc: '魔物誌十二張全部翻開。', en: 'Natural History', enDesc: 'Fill all twelve pages of the Bestiary.' },
    // 四象
    { id: 'AZURE', g: 'four', ch: '龍', name: '龍魂', desc: '帶著蜃珠，向東海青龍求教。', en: 'Dragon Soul', enDesc: 'Bring a mirage pearl and learn from the Azure Dragon of the East Sea.' },
    { id: 'TIGER', g: 'four', ch: '虎', name: '虎魄', desc: '帶著虎符，向白虎求教。', en: 'Tiger Spirit', enDesc: 'Bring a tiger tally and learn from the White Tiger.' },
    { id: 'PHOENIX', g: 'four', ch: '鳳', name: '鳳翎', desc: '帶著朱羽，向朱雀求教。', en: 'Phoenix Plume', enDesc: 'Bring a vermilion plume and learn from the Vermilion Bird.' },
    { id: 'XUAN', g: 'four', ch: '亭', name: '惜字', desc: '見到玄武，惜字亭立了起來。', en: 'Cherish the Written Word', enDesc: 'Meet the Black Tortoise; the Pavilion of Cherished Words rises.' },
    { id: 'WISH', g: 'four', ch: '願', name: '許願', desc: '在惜字亭許一個願。', en: 'A Vow', enDesc: 'Make a vow at the pavilion.' },
    // 大魔王
    { id: 'JING', g: 'boss', ch: '經', name: '取經', desc: '從影子身上取到一卷經。', en: 'The Scroll', enDesc: 'Win a scroll from a shadow.' },
    { id: 'FENGXI', g: 'boss', ch: '豨', name: '禽封豨', desc: '斃封豨。「禽封豨於桑林。」', en: 'The Great Boar Taken', enDesc: 'Defeat Fengxi in the Mulberry Forest.' },
    { id: 'XIUSHE', g: 'boss', ch: '蛇', name: '斷修蛇', desc: '斃修蛇。「斷修蛇於洞庭。」', en: 'The Long Serpent Severed', enDesc: 'Defeat Xiushe at Dongting.' },
    { id: 'DAFENG', g: 'boss', ch: '風', name: '繳大風', desc: '斃大風。「繳大風於青丘之澤。」', en: 'The Great Wind Bound', enDesc: 'Defeat Dafeng over the marsh of Qingqiu.' },
    { id: 'SOLO', g: 'boss', ch: '獨', name: '獨力', desc: '不靠神獸護駕，斃一隻大魔王。', en: 'Alone', enDesc: 'Defeat a great demon without help from a guardian beast.' },
    { id: 'NOJING', g: 'boss', ch: '闖', name: '無經', desc: '沒拿牠的經卷，斃一隻大魔王。這一層加成不會消：往後的大魔王與共工都更強。', en: 'Without Scripture', enDesc: 'Defeat a great demon without its scroll. The extra strength this adds never fades: every later great demon, and Gonggong, will be stronger.' },
    { id: 'GONG', g: 'boss', ch: '極', name: '立四極', desc: '斃共工。「斷鼇足以立四極。」', en: 'Setting Up the Four Pillars', enDesc: 'Defeat Gonggong.' },
    { id: 'MASTER', g: 'boss', ch: '擎', name: '擎天', desc: '在宗師難度斃共工。', en: 'Holding Up the Sky', enDesc: 'Defeat Gonggong on Grandmaster difficulty.' },
    { id: 'REDEEM', g: 'boss', ch: '還', name: '還願', desc: '斃了共工，回惜字亭還願。', en: 'Vow Fulfilled', enDesc: 'After defeating Gonggong, return to the pavilion and fulfil your vow.' },
    // 天地
    { id: 'FISHLOG', g: 'sky', ch: '鰩', name: '山海魚譜', desc: '釣齊《山海經》的七種魚：何羅、鰼鰼、冉遺、鯥、赤鱬、文鰩、陵魚。', en: 'Classic of Fishes', enDesc: 'Catch all seven fishes of the Classic of Mountains and Seas: Heluo, Xixi, Ranyi, Lu, Chiru, Wenyao and Ling.' },
    { id: 'WUHOU', g: 'sky', ch: '候', name: '七十二候', desc: '物候冊的七十二候都記上。', en: 'Seventy-Two Pentads', enDesc: 'Fill in all 72 pentads in the Almanac’s nature log.' },
    { id: 'XIU', g: 'sky', ch: '宿', name: '二十八宿', desc: '抬頭觀星，記齊二十八宿。', en: 'Twenty-Eight Mansions', enDesc: 'Record all 28 lunar mansions by stargazing.' },
    { id: 'TUNAN', g: 'sky', ch: '鯤', name: '圖南', desc: '看著北冥的鯤化而為鵬。', en: 'Bound for the South', enDesc: 'Watch the Kun of the Northern Darkness become the Peng.' },
    { id: 'FUYAO', g: 'sky', ch: '鵬', name: '扶搖', desc: '乘鵬從北冥飛到南冥。', en: 'On the Whirlwind', enDesc: 'Ride the Peng from the Northern to the Southern Darkness.' },
    { id: 'PEARL', g: 'sky', ch: '珠', name: '泣珠', desc: '得到鮫人的淚珠。', en: 'Pearl Tears', enDesc: 'Receive a pearl wept by the jiaoren.' },
    // 隱藏：解鎖前只寫「？？？」
    { id: 'FU', g: 'hidden', ch: '服', name: '服了？服了！', desc: '從頭到尾宗師、誰也不靠，斃了共工。', en: 'Convinced? Convinced!', hint: '第一章最難的一條。始終如一，不假外力。', enHint: 'The hardest one in Chapter One. Hold the course, and lean on nothing.', enDesc: 'From first day to last on Grandmaster, relying on no one, defeat Gonggong.', hidden: 1 },
    { id: 'LOCUST', g: 'hidden', ch: '蝗', name: '飛蝗', desc: '雀打得太兇，招來一場蝗。', hint: '螳螂捕蟬，黃雀在後。', enHint: 'The mantis stalks the cicada, unaware of the sparrow behind.', steamHidden: 1, en: 'Locust Plague', enDesc: 'Shoot so many sparrows that locusts descend on your fields.', hidden: 1 },
    { id: 'BOLT', g: 'hidden', ch: '雷', name: '雷擊不死', desc: '挨了一記落雷，還站著。', hint: '天有不測風雲。', enHint: 'Wind and cloud keep no schedule.', steamHidden: 1, en: 'Thunderstruck', enDesc: 'Get struck by lightning and live.', hidden: 1 },
  ];
  const BY = {}; for (const a of LIST) BY[a.id] = a;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let mem = null;   // 讀進來的紀錄；localStorage 壞了或不給用時就只記在這裡
  const read = () => {
    if (mem) return mem;
    let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; }
    if (!o || typeof o !== 'object' || !o.got || typeof o.got !== 'object') o = { v: 1, got: {} };
    for (const k of Object.keys(o.got)) if (!BY[k] || !o.got[k] || typeof o.got[k] !== 'object') delete o.got[k];   // 不認得的、壞掉的丟掉
    return (mem = o);
  };
  const write = () => {   // v0.9.62：寫之前把 localStorage 裡現有的併進來（別的分頁拿到的不被這裡整份蓋掉）
    try {
      let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; }
      if (o && o.got && typeof o.got === 'object') for (const k of Object.keys(o.got)) if (BY[k] && o.got[k] && typeof o.got[k] === 'object' && !mem.got[k]) mem.got[k] = o.got[k];
      localStorage.setItem(KEY, JSON.stringify(mem)); return true;
    } catch (e) { return false; }
  };
  try { window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) mem = null; }); } catch (e) { /* ignore */ }   // 別的分頁寫了：下次重讀
  const demo = () => { const S = window.XIEYI_SERVER || {}; return !!S.demo || /[?&]demo=1\b/.test(location.search || ''); };
  const steam = () => { const s = window.XIEYI_STEAM; return s && typeof s.unlock === 'function' && !demo() ? s : null; };   // 試玩版不報 Steam（試玩是另一個 App）
  const A = {
    KEY, LIST, GROUPS, BY,
    has(id) { return !!read().got[id]; },
    count() { return Object.keys(read().got).length; },
    got(id) { return read().got[id] || null; },
    // 解鎖：新拿到的回 true（叫的人去跳通知）；info 記第幾日、難度、版號
    unlock(id, info) {
      if (!BY[id]) return false;
      const o = read(); if (o.got[id]) return false;
      o.got[id] = Object.assign({ t: Date.now() }, info || {}); write();
      const s = steam(); if (s) try { s.unlock(id); } catch (e) { /* Steam 沒開也不礙事 */ }
      return true;
    },
    // 開遊戲時把本機記著的都報一次給 Steam（離線、網頁版、試玩裡拿到的，在完整版補上）
    sync() { const s = steam(); if (!s) return 0; const ids = Object.keys(read().got); try { if (typeof s.sync === 'function') s.sync(ids); else ids.forEach(id => s.unlock(id)); } catch (e) { return 0; } return ids.length; },
    reload() { mem = null; return read(); },
    // v0.9.76 使用者定：連上 Steam 時遊戲裡不另跳成就通知（Steam 的覆蓋層自己會跳，兩個疊著重複）；見聞錄照記。試玩、網頁版、Steam 沒開照舊跳
    steamOn() { const s = steam(); if (!s || typeof s.state !== 'function') return false; try { return s.state() === 'on'; } catch (e) { return false; } },
    // 小印（v0.9.59 使用者定：遊戲裡的小印換成「字有其性」的圖，src/ach-art.js 照 Steam 那一套畫）：先寫一張空畫布，A.paint(root) 再一張一張畫上去；
    // 每一枚（拿到、沒拿到各一）只畫一次 256 的，存起來縮著貼；一幀畫幾張，打開清單不卡。沒有畫法（ach-art.js 沒載進來）就照舊寫字
    seal(id, got, ch) {
      if (!window.ACH_ART) return '<span class="ach-seal" data-han>' + esc(ch) + '</span>';
      return '<canvas class="ach-seal art" width="' + SEAL_PX + '" height="' + SEAL_PX + '" data-seal="' + esc(id) + '" data-got="' + (got ? 1 : 0) + '" aria-label="' + esc(ch) + '"></canvas>';
    },
    paint(root) {
      if (!window.ACH_ART || !root) return;
      const todo = [...root.querySelectorAll('canvas[data-seal]:not([data-done])')]; if (!todo.length) return;
      const step = () => {
        const t0 = performance.now();
        while (todo.length && performance.now() - t0 < 12) {   // 一幀最多畫十來毫秒
          const c = todo.shift(), a = BY[c.dataset.seal]; if (!a || !c.isConnected) continue;
          const art = sealArt(a, c.dataset.got === '1'), x = c.getContext('2d');
          x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, c.width, c.height); x.drawImage(art, 0, 0, c.width, c.height); c.dataset.done = '1';
        }
        if (todo.length) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);   // v0.9.62：頭一張也等下一幀才畫（原本斃鑿齒那一幀當場畫，一張要一兩百毫秒，跟斃敵擠在同一幀）
    },
    // 清單的 HTML：見聞錄的「成就」與起始頁的成就面板共用
    html() {
      const o = read(), n = Object.keys(o.got).length, isDemo = demo(), E = !!(window.EN && window.EN.on), T = (zh, en) => (E ? en : zh);   // v0.9.81：英文時寫 en／enDesc（Steamworks 的英文欄）
      let h = '<p class="ach-sum">' + T('已得 <b>' + n + '</b>／' + LIST.length, '<b>' + n + '</b> / ' + LIST.length + ' earned') + '<span class="dim small">' + T('　成就跟著人走：哪一格、哪一局拿到的都算；測試格拿不到。' + (isDemo ? '試玩裡拿到的記在這台機器上，完整版開起來一併補上。' : ''), ' — achievements belong to you, not to a save: whichever slot or game you earn them in, they count; the test slot earns none.' + (isDemo ? ' What you earn in the demo is kept on this machine and added when you open the full game.' : '')) + '</span></p>';
      for (const [g, label, labelEn] of GROUPS) {
        const rows = LIST.filter(a => a.g === g); if (!rows.length) continue;
        const k = rows.filter(a => o.got[a.id]).length;
        h += '<h3 class="ach-h">' + T(label, labelEn) + T('　', ' ') + '<span class="dim small">' + k + T('／', ' / ') + rows.length + '</span></h3><ul class="ach-list">';
        for (const a of rows) {
          const r = o.got[a.id], veil = a.hidden && !r, dn = r && r.diffName ? (E && window.tn ? window.tn(r.diffName) : r.diffName) : '';
          const when = r ? (r.day ? T('第 ' + r.day + ' 日', 'day ' + r.day) : '') + (r.diff ? T('　', ' · ') + esc(dn) : '') : (isDemo && !a.demo ? T('完整版', 'full game') : '');
          h += '<li class="ach' + (r ? ' got' : '') + (veil ? ' veil' : '') + '" data-ach="' + a.id + '">' + A.seal(a.id, !!r, veil ? '？' : a.ch) + '<span class="ach-text"><b>' + (veil ? '？？？' : esc(T(a.name, a.en || a.name))) + '</b><span>' + (veil ? (a.hint ? T('隱藏成就。' + esc(a.hint), 'Hidden achievement. ' + esc(a.enHint || a.hint)) : T('隱藏成就，拿到才知道是什麼。', 'Hidden achievement: you will know what it is once you earn it.')) : esc(T(a.desc, a.enDesc || a.desc))) + '</span></span><span class="ach-when dim small">' + when + '</span></li>';
        }
        h += '</ul>';
      }
      return h;
    },
  };
  const SEAL_PX = 96, sealCache = new Map();   // 小印畫布 96 點見方（顯示三四十點，高解析螢幕也清楚）
  function sealArt(a, got) {
    const k = a.id + (got ? '|1' : '|0'); let c = sealCache.get(k); if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = window.ACH_ART.S;
    try { window.ACH_ART.draw(c.getContext('2d'), a, got, 0); } catch (e) { /* 畫壞了就留白，不擋清單 */ }
    sealCache.set(k, c); return c;
  }
  window.ACH = A;
})();

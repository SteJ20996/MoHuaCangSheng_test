// en.js —— 英文介面（v0.9.81 起；方案在 docs/DAILY.md〈六十六〉，使用者定「照推薦」）。
// 照《力透紙背》的 en.js：選擇存在系列共用的 xieyi.lang，值是 'en'。i18n.js（兩款同一份）只認 'hans'、其餘當繁體，所以它不必改；
// 繁簡切換仍歸它管：按「繁體」「简体」時這裡先退出英文，再由 i18n.js 轉字。
//   - 程式裡給人看的字寫 tr(繁體, 英文)：兩種寫在說話的那一行，以後改中文時英文就在旁邊。英文時 i18n 的簡體轉換是關著的。
//   - 名字（難度、魔王、地名……）照中文名查 tn(中文)；沒有英文的照舊寫中文（冒煙測試會抓出來）。
//     （不叫 nm：game.js 裡很多地方拿 nm 當區域變數，全域的函式會被蓋掉。）
//   - 頁面上的固定字：元素加 data-en（英文時整個 innerHTML 換掉、原文記在 data-zh）、data-en-title、data-en-ph（placeholder）；
//     大段的用 .zh-only／.en-only，CSS 照 html.lang-en 切。
//   - 地上的字、物品的字、印、選語言的「繁體」「简体」永遠是漢字（使用者定）：那些元素標 data-han，冒煙測試查英文時跳過。
// 預設語言（使用者定）：沒選過的人，系統語言（桌面版先看 Steam 的遊戲語言）不是中文就預設英文、是中文照舊繁體；選過的照選的。
//   AUTO：v0.9.81–v0.9.85 關著（英文還沒做完）；v0.9.86 英文試玩做完，打開。
(function () {
  'use strict';
  const KEY = 'xieyi.lang';
  const AUTO = true;
  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) { /* ignore */ }

  // 系統語言：Steam 的遊戲語言（english、tchinese、schinese……）優先，其次瀏覽器的語言；中文以外都算英文
  function guess() {
    let st = ''; try { const s = window.XIEYI_STEAM; if (s && typeof s.lang === 'function') st = String(s.lang() || ''); } catch (e) { st = ''; }
    if (st) return /chinese/i.test(st) ? '' : 'en';
    const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']).filter(Boolean);
    if (!langs.length) return '';
    return /^zh\b/i.test(langs[0]) ? '' : 'en';
  }
  function initial() {
    if (saved === 'en') return 'en';
    if (saved) return '';                  // 選過繁體或簡體
    return AUTO ? guess() : '';
  }

  // 名字對照：專名照 Steam 成就已經用的英文（DAILY〈六十六〉第五節第 2 條）。字庫、物品的名字第二步起寫在 glyphs.js 的表上
  const NAMES = {
    // 難度（v0.9.67 起的名字；舊存檔裡的舊名也認）
    '逍遙': 'Carefree', '初履': 'First Steps', '人間': 'Mortal Realm', '宗師': 'Grandmaster',
    '入門': 'First Steps', '資深': 'Mortal Realm', '大師': 'Grandmaster', '簡單': 'First Steps', '一般': 'Mortal Realm', '困難': 'Grandmaster',
    // 哪一服
    '正式服': 'live', '測試服': 'test server', '試玩': 'demo',
    // 大魔王與共工、他們的地方
    '封豨': 'Fengxi', '修蛇': 'Xiushe', '大風': 'Dafeng', '共工': 'Gonggong',
    '桑林': 'the Mulberry Forest', '洞庭': 'Dongting', '青丘': 'Qingqiu', '不周山': 'Buzhou Mountain',
    // 四象
    '青龍': 'the Azure Dragon', '白虎': 'the White Tiger', '朱雀': 'the Vermilion Bird', '玄武': 'the Black Tortoise',
    // 下一章的鑰
    '地維': 'the Earth Cord',
    // 節令（v0.9.82）
    '上元': 'Lantern Festival', '端午': 'Dragon Boat Festival', '七夕': 'Qixi', '中秋': 'Mid-Autumn Festival', '重陽': 'Double Ninth', '除夕': 'New Year’s Eve',
    // 地方（v0.9.82）
    '村': 'village', '北冥': 'the Northern Darkness', '南冥': 'the Southern Darkness', '孤嶼': 'islet', '本島': 'home island',
    // 經卷、影子、戰績、魂環（v0.9.82；戰績照 Steam 成就的英文）
    '封豨卷': 'Fengxi Scroll', '修蛇卷': 'Xiushe Scroll', '大風卷': 'Dafeng Scroll', '立極卷': 'Pillar Scroll',
    '豨影': 'Fengxi’s shadow', '豕影': 'swine shadow', '蛇影': 'Xiushe’s shadow', '風影': 'Dafeng’s shadow', '共工影': 'Gonggong’s shadow', '毒蛛': 'venomous spider',
    '禽封豨於桑林': 'The Great Boar Taken', '斷修蛇於洞庭': 'The Long Serpent Severed', '繳大風於青丘之澤': 'The Great Wind Bound', '立四極': 'Setting Up the Four Pillars',
    '龍魂': 'Dragon Soul', '鳳翎': 'Phoenix Plume', '虎魄': 'Tiger Spirit',
    // v0.9.83：地界、地域、外島、傳送點的樹、琴曲、窯裡的東西、小囊擱在哪
    '龍淵': 'the Dragon Abyss', '虎嶺': 'Tiger Ridge', '丹穴': 'the Cinnabar Cave', '玄洲': 'Xuan Isle', '東海': 'the East Sea',
    '大漠': 'desert', '火山': 'volcano', '川原': 'river plain', '雪原': 'snowfield', '青野': 'green wild',
    '漠島': 'desert isle', '火島': 'fire isle', '川島': 'river isle', '雪島': 'snow isle', '青島': 'green isle',
    '建木': 'Jianmu', '扶桑': 'Fusang', '若木': 'Ruomu',
    '鹿鳴': 'Deer Cry', '流水': 'Flowing Water', '平沙落雁': 'Wild Geese Alight on the Sands', '梅花三弄': 'Plum Blossom in Three Refrains', '鷗鷺忘機': 'Gulls and Egrets Forget Their Cares',
    '原點': 'the origin', '無名之地': 'a nameless land', '海上': 'at sea', '湖上': 'on the lake', '地界': 'the territory',
    '陶燈': 'clay lamp', '床邊': 'by your bed', '出生的地方附近': 'near where you started', '腳邊': 'at your feet', '最近的空地上': 'on the nearest open ground',
    // 魔王的招式（提示寫成「Fengxi: Boar Rush」）
    '撞': 'Ram', '咬': 'Bite', '拱地': 'Rooting Quake', '豕突': 'Boar Rush', '荐食': 'Gorging', '頭觸': 'Head Butt', '從水底撞上來': 'Ramming Up from Below', '長蛇纏舟': 'Serpent Coils the Boat', '吞象': 'Swallowing the Elephant',
    '撲下來一抓': 'Swooping Claw', '扶搖': 'Whirlwind Ascent', '摧屋拔木': 'Tearing Roofs, Uprooting Trees', '飛沙走石': 'Flying Sand and Stones',
    '從你腳下鑽出來（入地如入水）': 'Bursting Up Beneath You (Into Earth as Into Water)', '鑽出來翻身一撞': 'Breaching Slam', '的隕石砸下來': 'Falling Meteors', '的淖': 'Mire', '燒焦的地': 'Scorched Ground', '力壓千鈞': 'Crushing Weight', '星移斗轉': 'Turning Stars',
  };

  let byName = null;   // 字庫裡帶 name 欄的（野豬、野牛、鑿齒……）照 name 反查
  // 古籍地名（v0.9.85 使用者定：Buzhou Mountain (不周山, …)）：glyphs.js 的 NAME_EN／ZONE_NAME_EN 是〔英文名, 一句說明〕，字頭字尾拼的照 HEAD_EN／TAIL_EN
  function placeEn(zh, combo) { const G = window.G; if (!G || typeof zh !== 'string') return null; const r = (G.ZONE_NAME_EN && G.ZONE_NAME_EN[zh]) || (G.NAME_EN && G.NAME_EN[zh]); if (r) return r; if (!combo) return null;   // 字頭字尾拼的最後才試（青島、青野是別的東西）
    if (zh.length === 2 && G.HEAD_EN && G.TAIL_EN && G.HEAD_EN[zh[0]] && G.TAIL_EN[zh[1]]) return [G.HEAD_EN[zh[0]] + ' ' + G.TAIL_EN[zh[1]], ''];
    const m = /^(海津|建木|新洲)(.+)$/.exec(zh); if (m) return [{ '海津': 'Sea Ford', '建木': 'Jianmu', '新洲': 'New Isle' }[m[1]] + ' ' + ('二三四五六七八九十'.indexOf(m[2]) + 2 || m[2]), ''];
    return null; }
  function lookup(zh, tileFirst) {
    const pe = placeEn(zh); if (pe) return pe[0];
    const v = NAMES[zh]; if (v !== undefined) return v;
    const G = window.G; if (!G) return zh;
    const d = G.DB && G.DB[zh], it = G.ITEMS && G.ITEMS[zh];
    const a = tileFirst ? (d && d.en) || (it && it.en) : (it && it.en) || (d && (d.enItem || d.en)); if (a) return a;
    if (!byName && G.DB) { byName = {}; for (const k in G.DB) if (G.DB[k].name && G.DB[k].en) byName[G.DB[k].name] = G.DB[k].en; }
    if (byName && byName[zh]) return byName[zh];
    const c = compound(zh, tileFirst); if (c !== zh) return c;
    const pc = placeEn(zh, true); return pc ? pc[0] : zh;
  }
  // 拼起來的地名（傳送點的位置存成中文，v0.9.84）：某某外、某某外的海上、某某上、海上，原點某方約 n 格
  const DIR_EN = { '東': 'east', '東南': 'southeast', '南': 'south', '西南': 'southwest', '西': 'west', '西北': 'northwest', '北': 'north', '東北': 'northeast' };
  function compound(zh, tileFirst) {
    let m = /^海上，原點(東南|東北|西南|西北|東|南|西|北)方?約 (\d+) 格$/.exec(zh); if (m) return 'at sea, about ' + m[2] + ' tiles ' + DIR_EN[m[1]] + ' of the origin';
    m = /^(.+)外的海上$/.exec(zh); if (m) return 'the sea outside ' + lookup(m[1], tileFirst);
    m = /^(.+)外$/.exec(zh); if (m) return 'outside ' + lookup(m[1], tileFirst);
    m = /^(.+)上$/.exec(zh); if (m && m[1].length > 1) return 'on ' + lookup(m[1], tileFirst);
    return zh;
  }
  const EN = {
    lang: initial(),
    get on() { return this.lang === 'en'; },
    ready: false, listeners: [],
    tr(zh, en) { return this.lang === 'en' && en !== undefined ? en : zh; },
    // 名字：先查這裡的 NAMES，再查 glyphs.js 的物品（ITEM_EN）、字庫（DB_EN，含野豬這類 name 欄）；tnT() 是地上的字優先（鐵：礦脈）
    nm(zh) { if (this.lang !== 'en' || typeof zh !== 'string') return zh; return lookup(zh, false); },
    nmT(zh) { if (this.lang !== 'en' || typeof zh !== 'string') return zh; return lookup(zh, true); },
    cap(s) { return typeof s === 'string' && s ? s.charAt(0).toUpperCase() + s.slice(1) : s; },
    has(zh) { return Object.prototype.hasOwnProperty.call(NAMES, zh); },
    add(o) { for (const k in o) NAMES[k] = o[k]; },   // 之後各表自己補名字
    names: NAMES, guess, AUTO,
    // 英文的第幾：1st 2nd 3rd 4th
    nth(n) { n = Math.floor(n); const t = n % 100, d = n % 10; return n + (t >= 11 && t <= 13 ? 'th' : d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th'); },
    // 資料表成對的欄：EN.f(o, 'flavor') 英文時給 o.enFlavor（沒有就退回 o.flavor）；name 的英文欄叫 en（v0.9.84）
    f(o, k) { if (!o) return ''; if (this.lang === 'en') { const e = o[k === 'name' ? 'en' : 'en' + k.charAt(0).toUpperCase() + k.slice(1)]; if (e !== undefined && e !== null) return e; } return o[k]; },
    // 地名的完整寫法：Buzhou Mountain (不周山, the mountain Gonggong struck)；取名、初到、見聞錄用，其餘只寫英文名（v0.9.85）
    full(zh) { if (this.lang !== 'en') return zh; const r = this.nm(zh) === zh || placeEn(zh) ? placeEn(zh, true) : null; if (!r) return this.nm(zh); return r[0] + ' (<span data-han>' + zh + '</span>' + (r[1] ? ', ' + r[1] : '') + ')'; },
    gloss(zh) { const r = placeEn(zh); return r ? r[1] : ''; },   // 只有古籍地名有說明
    // a／an
    a(w) { return (/^[aeiou]/i.test(String(w)) ? 'an ' : 'a ') + w; },
    // 一個、兩個：單複數
    pl(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); },
    set(lang) {
      lang = lang === 'en' ? 'en' : '';
      if (lang && window.I18N && I18N.hans) I18N.set('hant');   // 先轉回繁體，記下的原文才是繁體
      try { if (lang) localStorage.setItem(KEY, 'en'); else if (localStorage.getItem(KEY) === 'en') localStorage.setItem(KEY, 'hant'); } catch (e) { /* ignore */ }
      if (lang === this.lang && this.ready) { this.sync(); return; }
      this.lang = lang; this.apply();
    },
    toggle() { this.set(this.on ? '' : 'en'); },
    swap(el, from, to, store, on) {   // 一個屬性換成英文（from 的值寫進 to，原文記在 data-<store>）或換回原文
      const en = el.getAttribute(from); if (en === null) return;
      if (on) { if (el.dataset[store] === undefined) el.dataset[store] = el.getAttribute(to) || ''; el.setAttribute(to, en); }
      else if (el.dataset[store] !== undefined) el.setAttribute(to, el.dataset[store]);
    },
    apply(root) {
      this.ready = true;
      const html = document.documentElement, on = this.on, base = root || document;
      if (!root) {
        html.classList.toggle('lang-en', on); html.lang = on ? 'en' : window.I18N && I18N.hans ? 'zh-CN' : 'zh-TW';
        if (this.zhTitle === undefined) this.zhTitle = document.title;   // v0.9.86：分頁標題（build-single.py 會加「 · 測試服」「 · 試玩」）
        document.title = on ? this.zhTitle.replace('墨畫蒼生', 'InkWild').replace('字裡行間', 'Between the Lines').replace('一紙之島', 'An Island of Paper').replace('測試服', 'Test Server').replace('試玩', 'Demo') : this.zhTitle;
      }
      base.querySelectorAll('[data-en]').forEach(el => {
        if (on) { if (el.dataset.zh === undefined) el.dataset.zh = el.innerHTML; el.innerHTML = el.dataset.en; }
        else if (el.dataset.zh !== undefined) el.innerHTML = el.dataset.zh;
      });
      base.querySelectorAll('[data-en-title]').forEach(el => this.swap(el, 'data-en-title', 'title', 'zhTitle', on));
      base.querySelectorAll('[data-en-ph]').forEach(el => this.swap(el, 'data-en-ph', 'placeholder', 'zhPh', on));
      if (root) return;
      this.sync();
      for (const f of this.listeners) { try { f(this.lang); } catch (e) { console.error(e); } }
    },
    // 選項的樣子：英文時只亮 English 那一顆；暫停面板那顆寫要切去的那一種
    sync() {
      document.querySelectorAll('[data-enlang]').forEach(b => b.classList.toggle('on', this.on));
      if (this.on) document.querySelectorAll('[data-lang]').forEach(b => b.classList.remove('on'));
      const p = document.getElementById('pause-en'); if (p) p.textContent = this.on ? '中文' : 'English';
      const q = document.getElementById('pause-lang'); if (q) q.classList.toggle('hidden', this.on);   // 英文時繁簡那顆收起來（按「中文」回繁體）
    },
    onChange(f) { this.listeners.push(f); },
  };
  window.EN = EN;
  window.tr = (zh, en) => EN.tr(zh, en);
  window.tn = (zh) => EN.nm(zh);
  window.tnT = (zh) => EN.nmT(zh);   // v0.9.82：地上的字優先
  window.tf = (o, k) => EN.f(o, k);   // v0.9.84：資料表成對的欄

  // en.js 比 i18n.js 先載入，所以這個監聽先跑：按繁體／简体（或暫停面板的繁簡鈕）時先退出英文，i18n.js 接著轉字
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-lang], [data-enlang], #pause-lang, #pause-en'); if (!b) return;
    if (b.hasAttribute('data-enlang')) EN.set('en');
    else if (b.id === 'pause-en') EN.set(EN.on ? '' : 'en');
    else EN.set('');
  });
  // 靜態的字等所有程式載完再換（game.js 先照 EN.on 畫好動態的部分，換完再請它重畫一次）
  const init = () => { if (EN.on) EN.apply(); else { EN.ready = true; EN.sync(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();

// sky.js —— 觀星（v0.9.16 使用者定）：按 T 抬頭，畫面從俯視地面轉成仰望天空；白天只有太陽，夜裡照天文。
// 星的位置、星等、顏色照真的星表（src/stars.js）；天怎麼轉照遊戲的日子與時辰：太陽的黃經照節氣（立春 315°），
// 恆星時 = 太陽赤經 + 太陽時角，所以夏夜看得到織女、牛郎與銀河，冬夜看得到參宿與天狼。人站在北緯 25.034 度（台北 101；v0.9.16 是 34 度，v0.9.17–v0.9.124 跟晝長一起是 32 度，v0.9.125 使用者定改照台北 101，`CAL.LAT`），北極星高 25 度；太陽照節氣的赤緯走，夏天高、冬天低，日出日落跟遊戲的晝夜一致。
// 遊戲的晝夜是固定的（卯正天亮、酉正天黑，晝夜跟季節變還沒做），所以畫出來的太陽照赤緯 0 走——卯正從正東升起、酉正在正西落下，
// 跟地上的天光一致；星與月照真的黃道算。月相照曆法：初一朔、十五夜裡望。
(function () {
  'use strict';
  const U = window.U, CAL = window.CAL, D2R = Math.PI / 180, LAT = CAL.LAT * D2R, EPS = 23.4393 * D2R, SP = Math.sin(LAT), CP = Math.cos(LAT);
  const L = (s) => (window.I18N ? window.I18N.t(s) : s);
  const FONT = '"LXGW WenKai TC", "BiauKai", "DFKai-SB", "標楷體", "Kaiti TC", "Kaiti SC", "STKaiti", "KaiTi", "Noto Serif TC", "Noto Serif SC", serif';
  const HALF_FOV = 52 * D2R, ZOOM_MAX = 4, ALT_MIN = 4 * D2R, ALT_MAX = 89.5 * D2R;
  // 銀道 → 赤道（J2000）：赤道座標乘這個矩陣得銀道座標，反過來用它的轉置
  const GAL = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]];
  const SIXIANG = [['東方蒼龍', [94, 196, 172]], ['北方玄武', [150, 162, 226]], ['西方白虎', [232, 234, 244]], ['南方朱雀', [240, 118, 90]]];
  const GOLD = [236, 204, 128], WESTC = [158, 188, 255], MINOR = [196, 200, 214];   // MINOR：v0.9.125 補上的星官（不在二十八宿、三垣、有名的那幾個裡）
  // 星的顏色照色指數（B−V）分八檔：藍白到橙紅
  const BV = [-0.3, 0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8], BVC = [[160, 186, 255], [196, 212, 255], [232, 236, 255], [255, 248, 236], [255, 233, 202], [255, 214, 164], [255, 194, 134], [255, 172, 112]];
  const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')', COLS = BVC.map(c => rgba(c, 1));
  // 五星（v0.9.75）：《史記·天官書》的名字——歲星（木）、熒惑（火）、填星（土）、太白（金）、辰星（水）。
  // 算法照平均軌道根數（J2000）走圓軌道，加一項中心差（2e·sinM），不算軌道傾角，所以都落在黃道上；地球照遊戲的太陽（太陽黃經 +180°、距離 1）。
  // 遊戲第 0 日（立春正月初一）當成 2027 年 2 月 4 日，離 J2000 有 PLANET_T0 日；遊戲一回歸年是 CAL.SOLAR（365）日，照實際的 365.256 日換算。
  // 誤差：水星、火星偏心率大，位置差到十度上下；這是遊戲裡的天，不拿來推算真的星曆。
  // a 半長軸（天文單位）、e 偏心率、L0 J2000 平黃經、dm 每日平均走幾度、pi 近日點黃經、H 絕對星等、ph 相位係數（每度變暗幾等）、col 顏色（BVC 的格）
  const PLANETS = [
    { n: '辰星', w: '水星', a: 0.3871, e: 0.2056, L0: 252.2509, dm: 4.0923344, pi: 77.456, H: -0.42, ph: 0.038, col: 3 },
    { n: '太白', w: '金星', a: 0.7233, e: 0.0068, L0: 181.9798, dm: 1.6021302, pi: 131.53, H: -4.4, ph: 0.013, col: 3 },
    { n: '熒惑', w: '火星', a: 1.5237, e: 0.0934, L0: 355.4330, dm: 0.5240207, pi: 336.04, H: -1.52, ph: 0.016, col: 7 },
    { n: '歲星', w: '木星', a: 5.2026, e: 0.0484, L0: 34.3515, dm: 0.0830853, pi: 14.75, H: -9.4, ph: 0.005, col: 4 },
    { n: '填星', w: '土星', a: 9.5549, e: 0.0555, L0: 50.0774, dm: 0.0334442, pi: 92.43, H: -8.88, ph: 0, col: 5 },
  ];
  const PLANET_T0 = 9896.5, PLANET_DAY = 365.256 / 365;
  // 英文（v0.9.86）：西方八十八星座照 IAU 的拉丁名；星官照通行的英譯，旁邊附原字；亮星寫西名、附中文名；五星寫西名、附原名與意思
  const EN_ON = () => !!(window.EN && EN.on);
  const WEST_EN = { '仙女座': 'Andromeda', '唧筒座': 'Antlia', '天燕座': 'Apus', '寶瓶座': 'Aquarius', '天鷹座': 'Aquila', '天壇座': 'Ara', '白羊座': 'Aries', '御夫座': 'Auriga', '牧夫座': 'Boötes', '鵰具座': 'Caelum', '鹿豹座': 'Camelopardalis', '巨蟹座': 'Cancer', '獵犬座': 'Canes Venatici', '大犬座': 'Canis Major', '小犬座': 'Canis Minor', '摩羯座': 'Capricornus', '船底座': 'Carina', '仙后座': 'Cassiopeia', '半人馬座': 'Centaurus', '仙王座': 'Cepheus', '鯨魚座': 'Cetus', '蝘蜒座': 'Chamaeleon', '圓規座': 'Circinus', '天鴿座': 'Columba', '後髮座': 'Coma Berenices', '南冕座': 'Corona Australis', '北冕座': 'Corona Borealis', '烏鴉座': 'Corvus', '巨爵座': 'Crater', '南十字座': 'Crux', '天鵝座': 'Cygnus', '海豚座': 'Delphinus', '劍魚座': 'Dorado', '天龍座': 'Draco', '小馬座': 'Equuleus', '波江座': 'Eridanus', '天爐座': 'Fornax', '雙子座': 'Gemini', '天鶴座': 'Grus', '武仙座': 'Hercules', '時鐘座': 'Horologium', '長蛇座': 'Hydra', '水蛇座': 'Hydrus', '印第安座': 'Indus', '蠍虎座': 'Lacerta', '獅子座': 'Leo', '小獅座': 'Leo Minor', '天兔座': 'Lepus', '天秤座': 'Libra', '豺狼座': 'Lupus', '天貓座': 'Lynx', '天琴座': 'Lyra', '山案座': 'Mensa', '顯微鏡座': 'Microscopium', '麒麟座': 'Monoceros', '蒼蠅座': 'Musca', '矩尺座': 'Norma', '南極座': 'Octans', '蛇夫座': 'Ophiuchus', '獵戶座': 'Orion', '孔雀座': 'Pavo', '飛馬座': 'Pegasus', '英仙座': 'Perseus', '鳳凰座': 'Phoenix', '繪架座': 'Pictor', '雙魚座': 'Pisces', '南魚座': 'Piscis Austrinus', '船尾座': 'Puppis', '羅盤座': 'Pyxis', '網罟座': 'Reticulum', '天箭座': 'Sagitta', '人馬座': 'Sagittarius', '天蠍座': 'Scorpius', '玉夫座': 'Sculptor', '盾牌座': 'Scutum', '巨蛇座': 'Serpens', '六分儀座': 'Sextans', '金牛座': 'Taurus', '望遠鏡座': 'Telescopium', '三角座': 'Triangulum', '南三角座': 'Triangulum Australe', '杜鵑座': 'Tucana', '大熊座': 'Ursa Major', '小熊座': 'Ursa Minor', '船帆座': 'Vela', '處女座': 'Virgo', '飛魚座': 'Volans', '狐狸座': 'Vulpecula' };
  const CN_EN = { '角宿': 'Horn', '亢宿': 'Neck', '氐宿': 'Root', '房宿': 'Room', '心宿': 'Heart', '尾宿': 'Tail', '箕宿': 'Winnowing Basket', '斗宿': 'Dipper', '牛宿': 'Ox', '女宿': 'Girl', '虛宿': 'Emptiness', '危宿': 'Rooftop', '室宿': 'Encampment', '壁宿': 'Wall', '奎宿': 'Legs', '婁宿': 'Bond', '胃宿': 'Stomach', '昴宿': 'Hairy Head', '畢宿': 'Net', '觜宿': 'Turtle Beak', '參宿': 'Three Stars', '井宿': 'Well', '鬼宿': 'Ghost', '柳宿': 'Willow', '星宿': 'Star', '張宿': 'Extended Net', '翼宿': 'Wings', '軫宿': 'Chariot', '北斗': 'Northern Dipper', '勾陳': 'Curved Array', '織女': 'Weaving Girl', '河鼓': 'River Drum', '天津': 'Celestial Ford', '軒轅': 'Xuanyuan', '五車': 'Five Chariots', '北河': 'North River', '南河': 'South River', '弧矢': 'Bow and Arrow', '王良': 'Wang Liang', '天船': 'Celestial Boat', '天狼': 'Wolf', '老人': 'Old Man', '大角': 'Great Horn', '北落師門': 'North Gate of the Camp' };
  const STAR_EN = { '勾陳一（北極星）': 'Polaris', '天樞': 'Dubhe', '天璇': 'Merak', '天璣': 'Phecda', '天權': 'Megrez', '玉衡': 'Alioth', '開陽': 'Mizar', '搖光': 'Alkaid' };
  const PREFIX_EN = Object.assign({ '十字架': 'Cross', '南船': 'Southern Boat', '鶴': 'Crane', '天社': 'Altar of the Earth God', '海石': 'Sea Rock', '三角形': 'Triangle', '孔雀': 'Peacock', '軍市': 'Soldiers’ Market' }, CN_EN);   // 指著的星：不在連線裡的星官也認
  const PLANET_EN = { '辰星': ['Mercury', 'the Hour Star'], '太白': ['Venus', 'the Great White'], '熒惑': ['Mars', 'the Dazzling Deceiver'], '歲星': ['Jupiter', 'the Year Star'], '填星': ['Saturn', 'the Settling Star'] };
  const DIR_EN = { '北': 'N', '東北': 'NE', '東': 'E', '東南': 'SE', '南': 'S', '西南': 'SW', '西': 'W', '西北': 'NW' };
  const SIXIANG_EN = ['Azure Dragon of the East', 'Black Tortoise of the North', 'White Tiger of the West', 'Vermilion Bird of the South'];
  // 日文（v0.9.98）：西方星座照日本的學名（ひらがな、カタカナ），星官照漢字（新字體），亮星寫片假名、附漢名，五星寫水金火木土星
  const JA_ON = () => !!(window.EN && EN.ja), KJ = (t) => (window.EN && EN.kanji ? EN.kanji(t) : t);
  const WEST_JA = {"仙女座": "アンドロメダ座", "唧筒座": "ポンプ座", "天燕座": "ふうちょう座", "寶瓶座": "みずがめ座", "天鷹座": "わし座", "天壇座": "さいだん座", "白羊座": "おひつじ座", "御夫座": "ぎょしゃ座", "牧夫座": "うしかい座", "鵰具座": "ちょうこくぐ座", "鹿豹座": "きりん座", "巨蟹座": "かに座", "獵犬座": "りょうけん座", "大犬座": "おおいぬ座", "小犬座": "こいぬ座", "摩羯座": "やぎ座", "船底座": "りゅうこつ座", "仙后座": "カシオペヤ座", "半人馬座": "ケンタウルス座", "仙王座": "ケフェウス座", "鯨魚座": "くじら座", "蝘蜒座": "カメレオン座", "圓規座": "コンパス座", "天鴿座": "はと座", "後髮座": "かみのけ座", "南冕座": "みなみのかんむり座", "北冕座": "かんむり座", "烏鴉座": "からす座", "巨爵座": "コップ座", "南十字座": "みなみじゅうじ座", "天鵝座": "はくちょう座", "海豚座": "いるか座", "劍魚座": "かじき座", "天龍座": "りゅう座", "小馬座": "こうま座", "波江座": "エリダヌス座", "天爐座": "ろ座", "雙子座": "ふたご座", "天鶴座": "つる座", "武仙座": "ヘルクレス座", "時鐘座": "とけい座", "長蛇座": "うみへび座", "水蛇座": "みずへび座", "印第安座": "インディアン座", "蠍虎座": "とかげ座", "獅子座": "しし座", "小獅座": "こじし座", "天兔座": "うさぎ座", "天秤座": "てんびん座", "豺狼座": "おおかみ座", "天貓座": "やまねこ座", "天琴座": "こと座", "山案座": "テーブルさん座", "顯微鏡座": "けんびきょう座", "麒麟座": "いっかくじゅう座", "蒼蠅座": "はえ座", "矩尺座": "じょうぎ座", "南極座": "はちぶんぎ座", "蛇夫座": "へびつかい座", "獵戶座": "オリオン座", "孔雀座": "くじゃく座", "飛馬座": "ペガスス座", "英仙座": "ペルセウス座", "鳳凰座": "ほうおう座", "繪架座": "がか座", "雙魚座": "うお座", "南魚座": "みなみのうお座", "船尾座": "とも座", "羅盤座": "らしんばん座", "網罟座": "レチクル座", "天箭座": "や座", "人馬座": "いて座", "天蠍座": "さそり座", "玉夫座": "ちょうこくしつ座", "盾牌座": "たて座", "巨蛇座": "へび座", "六分儀座": "ろくぶんぎ座", "金牛座": "おうし座", "望遠鏡座": "ぼうえんきょう座", "三角座": "さんかく座", "南三角座": "みなみのさんかく座", "杜鵑座": "きょしちょう座", "大熊座": "おおぐま座", "小熊座": "こぐま座", "船帆座": "ほ座", "處女座": "おとめ座", "飛魚座": "とびうお座", "狐狸座": "こぎつね座"};
  const STAR_JA = {"Capella": "カペラ", "Pollux": "ポルックス", "Fomalhaut": "フォーマルハウト", "Mimosa": "ミモザ", "Acrux": "アクルックス", "Procyon": "プロキオン", "Rigil Kentaurus": "リギル・ケンタウルス", "Rigel": "リゲル", "Betelgeuse": "ベテルギウス", "Arcturus": "アークトゥルス", "Deneb": "デネブ", "Sirius": "シリウス", "Adhara": "アダーラ", "Antares": "アンタレス", "Achernar": "アケルナル", "Altair": "アルタイル", "Aldebaran": "アルデバラン", "Vega": "ベガ", "Canopus": "カノープス", "Spica": "スピカ", "Regulus": "レグルス", "Hadar": "ハダル"};
  const PLANET_JA = { '辰星': '水星', '太白': '金星', '熒惑': '火星', '歲星': '木星', '填星': '土星' };
  const DIR_JA = { '東北': '北東', '東南': '南東', '西南': '南西', '西北': '北西' };
  const CN_NUM = '一二三四五六七八九';
  function numOf(t) { if (!t) return 0; if (t === '十') return 10; const m = /^([一二三四五六七八九])?十([一二三四五六七八九])?$/.exec(t); if (m) return (m[1] ? CN_NUM.indexOf(m[1]) + 1 : 1) * 10 + (m[2] ? CN_NUM.indexOf(m[2]) + 1 : 0); return t.length === 1 && CN_NUM.indexOf(t) >= 0 ? CN_NUM.indexOf(t) + 1 : 0; }
  function asterEn(n, e) { if (JA_ON()) return WEST_JA[n] || KJ(n); if (!EN_ON()) return L(n); if (WEST_EN[n]) return WEST_EN[n]; const t = CN_EN[n] || e; return t ? t + ' · ' + n : n; }   // 星官／星座的標籤（e：v0.9.125 起星表帶的英文名，照 Stellarium；CN_EN 有的照 CN_EN）
  function starEn(nm) {   // 指著的星：「天狼 · Sirius」→ Sirius (天狼)；「尾宿八」→ Tail 8 (尾宿八)；認不出的照原字
    if (!EN_ON()) return L(nm);
    if (JA_ON()) { const i = nm.indexOf(' · '); if (i > 0) { const w = nm.slice(i + 3); return (STAR_JA[w] || w) + '（' + KJ(nm.slice(0, i).replace(/（.*）/, '')) + '）'; } return KJ(nm); }
    const i = nm.indexOf(' · '); if (i > 0) return nm.slice(i + 3) + ' (' + nm.slice(0, i).replace(/（.*）/, '') + ')';
    if (STAR_EN[nm]) return STAR_EN[nm] + ' (' + nm.replace(/（.*）/, '') + ')';
    for (const k in PREFIX_EN) if (nm.indexOf(k) === 0) { const n = numOf(nm.slice(k.length).replace(/（.*）/, '')); if (n) return PREFIX_EN[k] + ' ' + n + ' (' + nm.replace(/（.*）/, '') + ')'; }
    return nm;
  }

  const mixc = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  class Sky {
    constructor(cv) {
      this.cv = cv; this.ctx = cv.getContext('2d');
      const S = window.STARS; this.S = S;
      const n = S.n, bin = atob(S.data);
      this.n = n; this.x = new Float32Array(n); this.y = new Float32Array(n); this.z = new Float32Array(n); this.mag = new Float32Array(n); this.col = new Uint8Array(n); this.ph = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const o = i * 6, ra = ((bin.charCodeAt(o) << 8) | bin.charCodeAt(o + 1)) / 65535 * 2 * Math.PI, de = (((bin.charCodeAt(o + 2) << 8) | bin.charCodeAt(o + 3)) / 65535 * 180 - 90) * D2R;
        this.x[i] = Math.cos(de) * Math.cos(ra); this.y[i] = Math.cos(de) * Math.sin(ra); this.z[i] = Math.sin(de);
        this.mag[i] = bin.charCodeAt(o + 4) / 20 - 2;
        const bv = bin.charCodeAt(o + 5) / 100 - 0.5; let best = 0; for (let k = 1; k < BV.length; k++) if (Math.abs(BV[k] - bv) < Math.abs(BV[best] - bv)) best = k;
        this.col[i] = best; this.ph[i] = (U.hash2(i, 31, 7) & 1023) / 1023 * 6.2832;
      }
      this.names = S.names || {};
      this.sx = new Float32Array(n); this.sy = new Float32Array(n); this.su = new Float32Array(n); this.vis = new Uint8Array(n);
      this.makeSprites(); this.makeMilky();
      this.meteors = []; this.meteorT = 6; this.cloudA = 0; this.rainA = 0; this.snowA = 0;
      this.mwC = document.createElement('canvas'); this.mwX = this.mwC.getContext('2d'); this.mwKey = null; this.mwT = -1;   // 銀河畫在半解析度的一層，轉夠了才重畫
      const rr = U.mulberry32(9); this.ridgeP = [0, 1, 2].map(() => [rr() * 6.28, rr() * 6.28, rr() * 6.28, rr() * 6.28]);   // 遠山三層的起伏
    }
    makeSprites() {   // 每種星色一張光暈，亮星與銀河共用
      this.glow = BVC.map(c => {
        const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, rgba(c, 0.9)); gr.addColorStop(0.35, rgba(c, 0.28)); gr.addColorStop(1, rgba(c, 0));
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return k;
      });
      const m = document.createElement('canvas'); m.width = m.height = 64; const g = m.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(205,214,255,1)'); gr.addColorStop(0.5, 'rgba(190,200,245,0.45)'); gr.addColorStop(1, 'rgba(180,190,240,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); this.mwSprite = m;
      const d = document.createElement('canvas'); d.width = d.height = 64; const h = d.getContext('2d'), dr = h.createRadialGradient(32, 32, 0, 32, 32, 32);
      dr.addColorStop(0, 'rgba(0,0,0,1)'); dr.addColorStop(1, 'rgba(0,0,0,0)'); h.fillStyle = dr; h.fillRect(0, 0, 64, 64); this.dustSprite = d;
    }
    // 銀河：照銀道座標撒一千八百團淡光，越近銀心（人馬座）越亮越厚；天鵝座到人馬座之間的暗帶（大裂縫）另外壓暗
    makeMilky() {
      const rnd = U.mulberry32(20260), pts = [], dust = [];
      const toEq = (l, b) => { const gx = Math.cos(b) * Math.cos(l), gy = Math.cos(b) * Math.sin(l), gz = Math.sin(b); return [GAL[0][0] * gx + GAL[1][0] * gy + GAL[2][0] * gz, GAL[0][1] * gx + GAL[1][1] * gy + GAL[2][1] * gz, GAL[0][2] * gx + GAL[1][2] * gy + GAL[2][2] * gz]; };
      const gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += rnd(); return (s - 2) * 1.73; };
      const grain = [];
      for (let i = 0; i < 1500; i++) {
        const l = rnd() * 360, dl = Math.min(Math.abs(l), 360 - Math.abs(l)), core = Math.exp(-((dl / 55) ** 2)), cyg = Math.exp(-((((l - 78 + 540) % 360 - 180) / 22) ** 2));
        const sig = 3 + 6 * Math.exp(-((dl / 35) ** 2)), b = gauss() * sig, w = 0.3 + 0.7 * core + 0.35 * cyg;
        pts.push({ v: toEq(l * D2R, b * D2R), w: w * (0.55 + 0.45 * rnd()), r: (1.6 + 2.4 * rnd() + 2.6 * core) * D2R });
      }
      for (let i = 0; i < 3200; i++) {   // 顆粒：數不清的暗星，貼著銀道
        const l = rnd() * 360, dl = Math.min(Math.abs(l), 360 - Math.abs(l)), core = Math.exp(-((dl / 60) ** 2)), b = gauss() * (2.5 + 5 * Math.exp(-((dl / 35) ** 2)));
        grain.push({ v: toEq(l * D2R, b * D2R), w: (0.35 + 0.65 * core) * (0.4 + 0.6 * rnd()) });
      }
      for (let i = 0; i < 300; i++) { const l = 6 + rnd() * 76, b = 0.6 + gauss() * 1.5; dust.push({ v: toEq(l * D2R, b * D2R), w: 0.5 + 0.5 * rnd(), r: (1.2 + 2 * rnd()) * D2R }); }   // 大裂縫：天鵝座到人馬座那道暗帶
      this.mw = pts; this.mwDust = dust; this.mwGrain = grain;
    }
    resize(w, h, dpr) { if (this.cv.width !== Math.floor(w * dpr) || this.cv.height !== Math.floor(h * dpr)) { this.cv.width = Math.floor(w * dpr); this.cv.height = Math.floor(h * dpr); } this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; this.dpr = dpr; }
    // 鏡頭：看向方位 az（北起往東）、仰角 alt；zoom 放大。立體投影（stereographic），形狀不歪
    setView(az, alt, zoom) {
      this.az = az; this.alt = alt; this.zoom = zoom || 1;
      const W = this.cv.width, H = this.cv.height; this.W = W; this.H = H; this.cx = W / 2; this.cy = H / 2;
      this.F = (W / 2) / (2 * Math.tan(HALF_FOV / this.zoom / 2));
      const ca = Math.cos(az), sa = Math.sin(az), cl = Math.cos(alt), sl = Math.sin(alt);
      this.f = [cl * ca, cl * sa, sl]; this.r = [-sa, ca, 0]; this.u = [-sl * ca, -sl * sa, cl];   // 前、右、上（以北、東、天頂為軸）
    }
    altStart() { return 2 * Math.atan(-this.cy / (2 * this.F)); }   // 俯視時：地平線剛好在畫面最上緣
    horizonY(alt) { return this.cy + 2 * this.F * Math.tan(alt / 2); }
    proj(N, E, Up, out) {   // 地平座標（北、東、天頂）的單位向量 → 畫面；在背後就回 false
      const f = this.f, r = this.r, u = this.u, z = N * f[0] + E * f[1] + Up * f[2]; if (z < -0.35) return false;
      const k = 2 * this.F / (1 + z); out[0] = this.cx + k * (N * r[0] + E * r[1]); out[1] = this.cy - k * (N * u[0] + E * u[1] + Up * u[2]); out[2] = k; return true;
    }
    // 赤道 → 地平：恆星時 theta（弧度）
    hor(x, y, z, th, out) { const c = x * Math.cos(th) + y * Math.sin(th), s = x * Math.sin(th) - y * Math.cos(th); out[0] = CP * z - SP * c; out[1] = -s; out[2] = SP * z + CP * c;
      if (this.tilt) { const ct = Math.cos(this.tilt), st = Math.sin(this.tilt), N = out[0], E = out[1]; out[0] = N * ct + E * st; out[1] = -N * st + E * ct; }   // v0.10.50 天傾西北（〈天文訓〉「天傾西北，故日月星辰移焉」）：o.tilt 弧度，天球繞天頂轉，北辰從正北偏向西北
      return out; }
    // 二十八宿此刻在哪（v0.9.21 見聞錄記當季看過的宿）：各宿星的平均方向換成地平座標；alt 高度（度）、south 在南半天、mer 離子午線多遠（東西分量，越小越接近中天）
    xiuNow(g) {
      const E = this.ephem(g), out = [], tmp = [0, 0, 0];
      for (const a of this.S.cn) { if (!(a.g >= 0) || !a.s || !a.s.length) continue; let x = 0, y = 0, z = 0; for (const i of a.s) { x += this.x[i]; y += this.y[i]; z += this.z[i]; }
        const n = Math.hypot(x, y, z) || 1; this.hor(x / n, y / n, z / n, E.th, tmp); const dec = Math.asin(Math.max(-1, Math.min(1, z / n))) / D2R;
        out.push({ n: a.n, g: a.g, alt: Math.asin(Math.max(-1, Math.min(1, tmp[2]))) / D2R, top: 90 - Math.abs(CAL.LAT - dec), south: tmp[0] < 0, mer: Math.abs(tmp[1]) }); }   // top：這一宿一夜最高升到幾度（v0.9.54：尾宿在北緯 32° 最高 18.5°，過不了 25°）
      return out;
    }
    // v0.9.169 鋪墊丙：北斗在不在眼前——七星有五顆以上在地平線上、斗的中心落在畫面中間八成裡。用的是這一幀 draw() 投影好的位置，畫完才問
    douInView() {
      if (this.dou === undefined) this.dou = (this.S.cn || []).find(a => a.n === '北斗') || null;
      const a = this.dou; if (!a || !a.s) return false;
      const W = this.cv.width, H = this.cv.height; let n = 0, X = 0, Y = 0;
      for (const i of a.s) if (this.vis[i] && this.su[i] > 0.05) { n++; X += this.sx[i]; Y += this.sy[i]; }
      if (n < 5) return false; X /= n; Y /= n;
      return X > W * 0.1 && X < W * 0.9 && Y > H * 0.1 && Y < H * 0.9;
    }
    // 天上的位置：太陽黃經、恆星時、太陽、月（v0.9.17 起太陽照真的赤緯；時角照遊戲的時辰，正午在正南）
    ephem(g) {
      const w = g.world, DAY = window.XIEYI ? window.XIEYI.DAY : 360, t = w.time / DAY, dayT = g.dayT();
      const lam = CAL.sunLon(t) * D2R, raSun = Math.atan2(Math.cos(EPS) * Math.sin(lam), Math.cos(lam)), Hs = (dayT - 0.5) * 2 * Math.PI;
      const th = raSun + Hs, age = CAL.moonAge(t), lm = lam + age * 2 * Math.PI;
      const sun = this.hor(Math.cos(lam), Math.cos(EPS) * Math.sin(lam), Math.sin(EPS) * Math.sin(lam), th, [0, 0, 0]);   // 太陽在黃道上：夏至正午高 81.4°、冬至 34.6°
      const moon = this.hor(Math.cos(lm), Math.cos(EPS) * Math.sin(lm), Math.sin(EPS) * Math.sin(lm), th, [0, 0, 0]);
      return { th, sun, moon, age, illum: (1 - Math.cos(age * 2 * Math.PI)) / 2, lam, t };
    }
    // 五星此刻在天上哪裡（v0.9.75）：回赤道單位向量、星等、離太陽幾度（elong）
    planets(E) {
      const Le = E.lam + Math.PI, ex = Math.cos(Le), ey = Math.sin(Le), days = PLANET_T0 + E.t * PLANET_DAY, out = [];
      for (const P of PLANETS) {
        const Lp = (P.L0 + P.dm * days) * D2R, M = Lp - P.pi * D2R, v = Lp + 2 * P.e * Math.sin(M), r = P.a * (1 - P.e * Math.cos(M));
        const px = r * Math.cos(v) - ex, py = r * Math.sin(v) - ey, dist = Math.hypot(px, py) || 1e-6, lon = Math.atan2(py, px);
        const ca = Math.max(-1, Math.min(1, (r * r + dist * dist - 1) / (2 * r * dist))), alpha = Math.acos(ca) / D2R;   // 相位角：日—星—地
        const mag = Math.max(-4.7, P.H + 5 * Math.log10(r * dist) + P.ph * alpha);
        let el = Math.abs(lon - E.lam) % (2 * Math.PI); if (el > Math.PI) el = 2 * Math.PI - el;
        out.push({ P, x: Math.cos(lon), y: Math.cos(EPS) * Math.sin(lon), z: Math.sin(EPS) * Math.sin(lon), mag, elong: el / D2R, lon: (lon / D2R + 360) % 360 });
      }
      return out;
    }

    draw(g, o) {
      this.tilt = o.tilt || 0;
      const ctx = this.ctx, W = this.cv.width, H = this.cv.height, dpr = this.dpr || 1, now = o.now, dt = o.dt;
      this.setView(o.az, o.alt, o.zoom);
      const E = this.ephem(g), w = g.world, dayK = g.daylight(), night = 1 - dayK, tw = 1 - Math.abs(2 * dayK - 1);
      const lerp = (a, b, t) => a + (b - a) * t, k1 = Math.min(1, dt * 0.8);
      const wx = g.wxHere ? g.wxHere() : (w.precip() ? w.wx : '');   // 人站的這一格的天氣（v0.9.17：乾地上雨雪不下，乾雷有雲沒雨）
      this.cloudA = lerp(this.cloudA, wx ? 1 : 0, k1); this.rainA = lerp(this.rainA, wx === 'rain' || wx === 'thunder' ? 1 : 0, k1); this.snowA = lerp(this.snowA, wx === 'snow' ? 1 : 0, k1);
      const clear = 1 - this.cloudA, sunUp = E.sun[2], moonUp = E.moon[2] > 0 && night > 0.5, moonK = moonUp ? E.illum * night * clear : 0;
      const Yh = this.horizonY(this.alt), tmp = [0, 0, 0];
      // —— 天色：天頂到地平線一層漸層；白天藍、黃昏地平線暖、夜裡深藍近黑；陰天往灰裡收
      const zen = mixc(mixc([4, 6, 16], [42, 104, 178], dayK), [24, 34, 66], tw * 0.5), hzn = mixc(mixc([16, 26, 46], [186, 212, 234], dayK), [232, 150, 96], tw * 0.75);
      const gz = mixc(zen, mixc([12, 14, 18], [150, 158, 166], dayK), this.cloudA * 0.85), gh = mixc(hzn, mixc([22, 24, 28], [176, 182, 188], dayK), this.cloudA * 0.85);
      const Yz = this.cy - 2 * this.F * Math.tan((Math.PI / 2 - this.alt) / 2);
      const sky = ctx.createLinearGradient(0, Math.min(Yz, Yh - 1), 0, Yh); sky.addColorStop(0, rgba(gz, 1)); sky.addColorStop(0.7, rgba(mixc(gz, gh, 0.45), 1)); sky.addColorStop(1, rgba(gh, 1));
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      const sunP = [0, 0, 0], sunOn = this.proj(E.sun[0], E.sun[1], E.sun[2], sunP);
      if (sunOn && sunUp > -0.2 && clear > 0.05) {   // 太陽附近（與晨昏時那一側的地平線）亮一團
        const R = H * (0.55 + 0.4 * tw), gr = ctx.createRadialGradient(sunP[0], sunP[1], 0, sunP[0], sunP[1], R), wc = tw > 0.3 ? [255, 176, 110] : [255, 248, 228];
        gr.addColorStop(0, rgba(wc, 0.55 * clear * Math.max(dayK, tw))); gr.addColorStop(1, rgba(wc, 0)); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      }
      // —— 星能看到多暗：天越黑越多；月亮越圓越少；陰天全遮
      const lim = (-1.5 + 7.6 * sm(0.35, 1, night) - 1.7 * moonK) * clear + (clear < 0.08 ? -9 : 0);
      const th = E.th, fade = (u) => sm(-0.01, 0.22, u);   // 近地平線大氣厚，星淡
      // 全部的星先投影一次（連線、名字、指著時都用）
      for (let i = 0; i < this.n; i++) {
        this.hor(this.x[i], this.y[i], this.z[i], th, tmp); this.su[i] = tmp[2];
        this.vis[i] = tmp[2] > -0.02 && this.proj(tmp[0], tmp[1], tmp[2], tmp) && tmp[0] > -40 && tmp[1] > -40 && tmp[0] < W + 40 && tmp[1] < H + 40 ? 1 : 0;
        this.sx[i] = tmp[0]; this.sy[i] = tmp[1];
      }
      // —— 銀河：夜裡、沒月亮、晴才看得清
      const mwK = sm(0.6, 1, night) * clear * (1 - Math.min(1, moonK * 1.4));   // 月亮一圓，銀河就看不見了
      if (mwK > 0.01) {
        const key = [th + this.tilt * 3, this.az, this.alt, this.zoom, W, H], k0 = this.mwKey, moved = !k0 ? 9 : Math.abs(key[0] - k0[0]) + Math.abs(key[1] - k0[1]) + Math.abs(key[2] - k0[2]) + Math.abs(key[3] - k0[3]) * 0.05 + (key[4] !== k0[4] || key[5] !== k0[5] ? 9 : 0);
        if (moved > 1e-7 || now < this.mwT) { this.drawMilky(th); this.mwKey = key; this.mwT = now; }   // v0.9.64：天一轉、頭一轉就跟著重畫（原本每 0.12 息才畫一次，星每幀動、銀河一格一格跳；量過畫一次不到 1 毫秒）；完全沒動照舊用存著的那張
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = mwK; ctx.imageSmoothingEnabled = true; ctx.drawImage(this.mwC, 0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
      }
      // —— 星：暗的是一點，亮的帶光暈；近地平線閃得厲害、也偏紅偏淡
      const zs = Math.sqrt(this.zoom), bright = [];
      if (lim > -1.5) {
        for (let i = 0; i < this.n; i++) {
          const m = this.mag[i]; if (m > lim) break;
          if (!this.vis[i] || this.su[i] <= 0) continue;
          const up = this.su[i], twk = 0.1 + 0.45 * (1 - up) * (1 - up), sc = 1 - twk * (0.5 + 0.5 * Math.sin(now * (2.3 + (i % 7) * 0.37) + this.ph[i]));
          const a = Math.min(1, (lim - m) / 1.6 + 0.08) * fade(up) * sc; if (a < 0.02) continue;
          if (m < 3.1) { bright.push(i, a); continue; }
          const sz = Math.max(1, (1.0 + (4.6 - Math.min(4.6, m)) * 0.45) * zs * dpr);
          ctx.globalAlpha = a; ctx.fillStyle = COLS[this.col[i]]; ctx.fillRect(this.sx[i] - sz / 2, this.sy[i] - sz / 2, sz, sz);
        }
        ctx.globalCompositeOperation = 'lighter';
        for (let j = 0; j < bright.length; j += 2) {
          const i = bright[j], a = bright[j + 1], m = this.mag[i], r = (1.3 + (3.1 - m) * 0.9) * zs * dpr, X = this.sx[i], Y = this.sy[i];
          ctx.globalAlpha = a * 0.85; ctx.drawImage(this.glow[this.col[i]], X - r * 4, Y - r * 4, r * 8, r * 8);
          if (m < 0.6) {   // 最亮的幾顆：細細的十字光芒
            ctx.globalAlpha = a * 0.35; ctx.strokeStyle = rgba(BVC[this.col[i]], 1); ctx.lineWidth = dpr; ctx.beginPath(); const L2 = r * (7 + 3 * Math.sin(now * 1.7 + i)); ctx.moveTo(X - L2, Y); ctx.lineTo(X + L2, Y); ctx.moveTo(X, Y - L2); ctx.lineTo(X, Y + L2); ctx.stroke();
          }
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      // —— 五星（v0.9.75）：不閃（行星是個小圓面，不像恆星一點光那樣跳）；白天看不見，黃昏起太白最先出來；離太陽太近的被日光蓋掉
      this.pl = [];
      if (clear > 0.05) {
        ctx.globalCompositeOperation = 'lighter';
        for (const q of this.planets(E)) {
          this.hor(q.x, q.y, q.z, th, tmp); const up = tmp[2]; if (up <= 0) continue;
          if (!this.proj(tmp[0], tmp[1], tmp[2], tmp)) continue; const X = tmp[0], Y = tmp[1]; if (X < -40 || Y < -40 || X > W + 40 || Y > H + 40) continue;
          const dark = q.P.n === '太白' ? sm(0.12, 0.5, night) : sm(0.25, 0.7, night), glare = sm(8, 16, q.elong);
          const a = Math.min(1, (lim + 1.2 - q.mag) / 1.6 + 0.1) * fade(up) * dark * glare * clear; if (a < 0.03) continue;
          const r = (1.6 + (3.1 - Math.max(-4.7, q.mag)) * 0.75) * zs * dpr;
          ctx.globalAlpha = a * 0.9; ctx.drawImage(this.glow[q.P.col], X - r * 4, Y - r * 4, r * 8, r * 8);
          ctx.globalAlpha = a; ctx.fillStyle = COLS[q.P.col]; ctx.beginPath(); ctx.arc(X, Y, Math.max(1.2 * dpr, r * 0.42), 0, 6.2832); ctx.fill();
          this.pl.push({ X, Y, q, a });
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      // —— 七夕（v0.9.66）：織女一（4）與河鼓二（牽牛，11）都在天上，就在兩顆星之間搭一道鵲橋（一串小小的「鵲」）
      let qixi = false;
      if (o.qixi && this.vis[4] && this.vis[11] && this.su[4] > 0 && this.su[11] > 0 && night > 0.6 && clear > 0.4) {
        qixi = true; const ax = this.sx[4], ay = this.sy[4], bx = this.sx[11], by = this.sy[11], mx = (ax + bx) / 2, my = (ay + by) / 2, dx = bx - ax, dy = by - ay, L0 = Math.hypot(dx, dy) || 1, nx = -dy / L0, ny = dx / L0, bow = L0 * 0.22 * (ny < 0 ? 1 : -1);
        const cx = mx + nx * bow, cy = my + ny * bow, n = Math.max(8, Math.min(26, Math.round(L0 / (26 * dpr)))), fs = Math.round(Math.max(11, Math.min(18, L0 / n * 0.75 / dpr)) * dpr);
        ctx.font = fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f2e6c4';
        for (let i = 1; i < n; i++) { const u = i / n, x = (1 - u) * (1 - u) * ax + 2 * u * (1 - u) * cx + u * u * bx, y = (1 - u) * (1 - u) * ay + 2 * u * (1 - u) * cy + u * u * by;
          ctx.globalAlpha = (0.55 + 0.35 * Math.sin(now * 2 + i)) * Math.min(1, (night - 0.6) * 3); ctx.fillText(L('鵲'), x, y + Math.sin(now * 3 + i * 0.7) * 1.5 * dpr); }
        ctx.globalAlpha = 1;
      }
      // —— 月：照月相畫亮面，暗面有一點地照
      if (moonUp && clear > 0.05) {
        const mp = [0, 0, 0];
        if (this.proj(E.moon[0], E.moon[1], E.moon[2], mp)) {
          const r = Math.max(7 * dpr, 0.55 * D2R * mp[2] * 1.6) * Math.min(2, zs), ang = Math.atan2(sunP[1] - mp[1], sunP[0] - mp[0]), il = E.illum, a = clear * sm(0.5, 0.9, night) * fade(E.moon[2]);
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (0.25 + 0.5 * il);
          const halo = ctx.createRadialGradient(mp[0], mp[1], r * 0.8, mp[0], mp[1], r * 7); halo.addColorStop(0, 'rgba(230,236,255,0.5)'); halo.addColorStop(1, 'rgba(230,236,255,0)'); ctx.fillStyle = halo; ctx.fillRect(mp[0] - r * 7, mp[1] - r * 7, r * 14, r * 14);
          ctx.globalCompositeOperation = 'source-over';
          ctx.save(); ctx.translate(mp[0], mp[1]); ctx.rotate(ang); ctx.globalAlpha = a;
          ctx.fillStyle = 'rgba(70,78,98,0.85)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.fill();   // 暗面
          ctx.fillStyle = '#f1efe4'; ctx.beginPath(); ctx.moveTo(0, -r); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
          const ex = r * Math.abs(1 - 2 * il); ctx.ellipse(0, 0, Math.max(0.01, ex), r, 0, Math.PI / 2, -Math.PI / 2, il < 0.5); ctx.fill();
          ctx.globalAlpha = a * 0.25; ctx.fillStyle = 'rgba(150,150,140,1)'; for (const [dx, dy, rr] of [[0.25, -0.2, 0.22], [-0.1, 0.25, 0.16], [0.4, 0.3, 0.12]]) { ctx.beginPath(); ctx.arc(dx * r, dy * r, rr * r, 0, 6.2832); ctx.fill(); }   // 月面的海，一點斑
          ctx.restore();
        }
      }
      // —— 流星：夜裡晴天，二三十息一顆
      if (night > 0.75 && clear > 0.7 && o.live) {
        this.meteorT -= dt;
        if (this.meteorT <= 0) {
          this.meteorT = 12 + Math.random() * 26;
          const az = Math.random() * 6.2832, al = (30 + Math.random() * 50) * D2R, s0 = [Math.cos(al) * Math.cos(az), Math.cos(al) * Math.sin(az), Math.sin(al)];
          let t0 = [Math.random() - 0.5, Math.random() - 0.5, -0.6 - Math.random() * 0.5]; const dd = t0[0] * s0[0] + t0[1] * s0[1] + t0[2] * s0[2]; t0 = [t0[0] - dd * s0[0], t0[1] - dd * s0[1], t0[2] - dd * s0[2]]; const nn = Math.hypot(t0[0], t0[1], t0[2]); t0 = t0.map(v => v / nn);
          this.meteors.push({ s: s0, t: t0, len: (10 + Math.random() * 18) * D2R, dur: 0.6 + Math.random() * 0.7, age: 0 });
        }
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.meteors.length - 1; i >= 0; i--) {
        const mt = this.meteors[i]; mt.age += dt; if (mt.age > mt.dur) { this.meteors.splice(i, 1); continue; }
        const q = mt.age / mt.dur, head = mt.len * q, tail = Math.max(0, head - mt.len * 0.45), pt = (d) => { const c = Math.cos(d), s = Math.sin(d); return [mt.s[0] * c + mt.t[0] * s, mt.s[1] * c + mt.t[1] * s, mt.s[2] * c + mt.t[2] * s]; };
        const A = pt(tail), B = pt(head), pa = [0, 0, 0], pb = [0, 0, 0];
        if (!this.proj(A[0], A[1], A[2], pa) || !this.proj(B[0], B[1], B[2], pb)) continue;
        const gr = ctx.createLinearGradient(pa[0], pa[1], pb[0], pb[1]); gr.addColorStop(0, 'rgba(255,250,235,0)'); gr.addColorStop(1, 'rgba(255,250,235,' + (0.9 * Math.sin(q * Math.PI)).toFixed(3) + ')');
        ctx.globalAlpha = 1; ctx.strokeStyle = gr; ctx.lineWidth = 1.6 * dpr; ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      // —— 太陽：白天亮晃晃一團（陰天看不到）
      if (sunOn && sunUp > -0.03 && clear > 0.05) {
        const r = Math.max(14 * dpr, 0.55 * D2R * sunP[2] * 2.2), c = tw > 0.4 ? [255, 196, 130] : [255, 252, 240];
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clear;
        const gr = ctx.createRadialGradient(sunP[0], sunP[1], 0, sunP[0], sunP[1], r * 6); gr.addColorStop(0, rgba(c, 1)); gr.addColorStop(0.16, rgba(c, 0.9)); gr.addColorStop(0.22, rgba(c, 0.35)); gr.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = gr; ctx.fillRect(sunP[0] - r * 6, sunP[1] - r * 6, r * 12, r * 12);
        const g2 = ctx.createRadialGradient(sunP[0], sunP[1], r * 2, sunP[0], sunP[1], r * 16); g2.addColorStop(0, rgba(c, 0.22)); g2.addColorStop(1, rgba(c, 0));   // 外面一大圈柔光
        ctx.fillStyle = g2; ctx.fillRect(sunP[0] - r * 16, sunP[1] - r * 16, r * 32, r * 32);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = clear; ctx.fillStyle = rgba(mixc(c, [255, 255, 255], 0.7), 1); ctx.beginPath(); ctx.arc(sunP[0], sunP[1], r * 0.9, 0, 6.2832); ctx.fill();
      }
      // —— 星官／星座的連線與名字
      const lineK = sm(0.62, 0.95, night) * clear;   // 星出來了才連線寫名
      this.labels = [];
      if (o.culture !== 'none' && lineK > 0.02) {
        const set = o.culture === 'west' ? this.S.west : this.S.cn;
        // v0.9.125：星官照通行星圖補齊三百多個。二十八宿、三垣與有名的（k 1）照舊；其餘的線細、淡、偏素，名字小一號，免得蓋過星
        // 線跟著星：連到看不見的暗星（比這一刻看得到的極限暗）就跟著淡掉，月亮亮的夜裡只剩看得見的星官；線頭在星前留一點空，不壓在星上（v0.9.125）
        ctx.lineCap = 'round'; const seen = (i) => Math.max(0, Math.min(1, (lim + 0.6 - this.mag[i]) / 1.2)), LV = [0.25, 0.5, 0.75, 1], bucket = [[], [], [], []];
        for (const a of set) {
          const west = o.culture === 'west', major = west || a.k !== 0, c = west ? WESTC : a.g >= 0 ? SIXIANG[a.g][1] : major ? GOLD : MINOR, l = a.l;
          for (const b of bucket) b.length = 0;
          for (let j = 0; j < l.length; j += 2) {
            const p = l[j], q = l[j + 1]; if (this.su[p] <= 0 || this.su[q] <= 0 || (!this.vis[p] && !this.vis[q])) continue;
            const v = Math.min(seen(p), seen(q)); if (v < 0.08) continue; bucket[Math.min(3, Math.floor(v * 4))].push(p, q);
          }
          ctx.lineWidth = (major ? 1.1 : 0.85) * dpr; const drawn = bucket.some(b => b.length);
          for (let bi = 0; bi < 4; bi++) {
            const bl = bucket[bi]; if (!bl.length) continue;
            ctx.strokeStyle = rgba(c, (major ? 0.5 : 0.3) * lineK * LV[bi]); ctx.beginPath();
            for (let j = 0; j < bl.length; j += 2) {
              const p = bl[j], q = bl[j + 1], x0 = this.sx[p], y0 = this.sy[p], x1 = this.sx[q], y1 = this.sy[q], len = Math.hypot(x1 - x0, y1 - y0);
              const g0 = (2.5 + Math.max(0, 3.5 - this.mag[p]) * 1.3) * zs * dpr, g1 = (2.5 + Math.max(0, 3.5 - this.mag[q]) * 1.3) * zs * dpr;
              if (len <= g0 + g1 + 2 * dpr) continue; const ux = (x1 - x0) / len, uy = (y1 - y0) / len;
              ctx.moveTo(x0 + ux * g0, y0 + uy * g0); ctx.lineTo(x1 - ux * g1, y1 - uy * g1);
            }
            ctx.stroke();
          }
          const mem = a.s || l; let X = 0, Y = 0, k = 0, sv = 0; for (const i of mem) if (this.su[i] > 0.02 && this.vis[i]) { X += this.sx[i]; Y += this.sy[i]; k++; sv = Math.max(sv, seen(i)); }
          if (k && k >= Math.min(2, mem.length) * 0.5 && (drawn || (!l.length && (sv > 0.3 || this.mag[mem[0]] > 9)))) this.labels.push({ x: X / k, y: Y / k, n: a.n, e: a.e, c, major, cn: !west });   // 連線一條都畫不出來的星官不寫名字（只有一顆星的照那顆看不看得見；星團照寫）
        }
        // 名字：主要的先寫，寫不下（跟寫過的疊到）的就不寫；四象大字排在主要的名字之後、次要的之前（v0.9.125：大字避開主要的名字，次要的讓大字）
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const placed = [], hit = (box) => placed.some(r => r[0] < box[2] && box[0] < r[2] && r[1] < box[3] && box[1] < r[3]);
        this.labels.sort((p, q) => q.major - p.major);
        const label = (b) => {
          const fs = (b.major ? 14 : 13) * dpr, txt = asterEn(b.n, b.e), y = b.y - (b.major ? 16 : 13) * dpr;   // v0.9.181 次要的星官名 11 → 13 點 ctx.font = Math.round(fs) + 'px ' + FONT;
          const hw = ctx.measureText(txt).width / 2 + 3 * dpr, hh = fs * 0.62, box = [b.x - hw, y - hh, b.x + hw, y + hh];
          if (hit(box)) { b.hidden = true; return; }
          placed.push(box); b.box = box; ctx.globalAlpha = (b.major ? 0.85 : 0.6) * lineK; ctx.fillStyle = rgba(b.c, 1); ctx.fillText(txt, b.x, y);
        };
        for (const b of this.labels) if (b.major) label(b);
        this.sixiang = [];
        if (o.culture === 'cn') {   // 四象：二十八宿七宿一象，象名大字寫在那七宿中間；疊到主要的名字就上下挪一挪
          ctx.font = Math.round(30 * dpr) + 'px ' + FONT;
          for (let gq = 0; gq < 4; gq++) {
            let vx = 0, vy = 0, vz = 0; for (const a of this.S.cn) if (a.g === gq) for (const i of a.s) { vx += this.x[i]; vy += this.y[i]; vz += this.z[i]; }
            this.hor(vx, vy, vz, th, tmp); const nn = Math.hypot(tmp[0], tmp[1], tmp[2]) || 1; if (tmp[2] / nn < 0.05) continue;
            if (!this.proj(tmp[0] / nn, tmp[1] / nn, tmp[2] / nn, tmp)) continue;
            const txt = JA_ON() ? KJ(SIXIANG[gq][0]) : EN_ON() ? SIXIANG_EN[gq] : L(SIXIANG[gq][0]), hw = ctx.measureText(txt).width / 2 + 4 * dpr, hh = 18 * dpr;
            let y = tmp[1], box = null;
            for (const dy of [0, -1, 1, -2, 2, -3, 3]) { const yy = tmp[1] + dy * 26 * dpr, bx = [tmp[0] - hw, yy - hh, tmp[0] + hw, yy + hh]; if (!hit(bx)) { y = yy; box = bx; break; } }
            if (!box) box = [tmp[0] - hw, y - hh, tmp[0] + hw, y + hh];
            placed.push(box); this.sixiang.push({ g: gq, x: tmp[0], y, box });
            ctx.globalAlpha = 0.32 * lineK; ctx.fillStyle = rgba(SIXIANG[gq][1], 1); ctx.fillText(txt, tmp[0], y);
          }
        }
        for (const b of this.labels) if (!b.major) label(b);
        ctx.font = Math.round(14 * dpr) + 'px ' + FONT;
      }
      // —— 地：地平線以下是剛才俯視的那張地，照透視壓扁；抬頭時慢慢沉下去
      if (Yh < H + 60 * dpr) {
        o.glint = moonUp && clear > 0.3 ? { on: true, az: Math.atan2(E.moon[1], E.moon[0]), k: 0.4 + 0.6 * E.illum, day: false } : sunUp > 0 && clear > 0.3 ? { on: true, az: Math.atan2(E.sun[1], E.sun[0]), k: 0.6, day: true } : null;
        if (o.ground && o.groundA > 0.01) this.drawGround(o.ground, Yh, o, gh);
        this.drawHorizon(o, night, dayK, tw, gh);
      }
      // —— 方位：地平線上寫東南西北
      if (Yh < H + 40 * dpr) {
        ctx.font = Math.round(15 * dpr) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        const dirs = [['北', 0], ['東北', 45], ['東', 90], ['東南', 135], ['南', 180], ['西南', 225], ['西', 270], ['西北', 315]];
        for (const [nm, deg] of dirs) { const a = deg * D2R, al = 1.5 * D2R; if (!this.proj(Math.cos(al) * Math.cos(a), Math.cos(al) * Math.sin(a), Math.sin(al), tmp)) continue; ctx.globalAlpha = nm.length === 1 ? 0.8 : 0.45; ctx.fillStyle = night > 0.5 ? '#d8dcea' : '#33405a'; ctx.fillText(JA_ON() ? (DIR_JA[nm] || nm) : EN_ON() ? DIR_EN[nm] : L(nm), tmp[0], tmp[1]); }
      }
      // —— 雨、雪、雷：仰頭看，雨絲雪花從天頂往四面落下來；雷雨天一閃一閃
      if (this.rainA > 0.02 || this.snowA > 0.02) {
        const zp = [0, 0, 0]; this.proj(0, 0, 1, zp); const R = Math.hypot(W, H);
        ctx.globalAlpha = 1; ctx.lineCap = 'round';
        if (this.rainA > 0.02) {
          ctx.strokeStyle = night > 0.5 ? 'rgba(200,210,230,' + (0.35 * this.rainA).toFixed(3) + ')' : 'rgba(70,84,110,' + (0.35 * this.rainA).toFixed(3) + ')'; ctx.lineWidth = 1.2 * dpr; ctx.beginPath();
          for (let i = 0; i < 160; i++) { const h = U.hash2(i, 11, 3), a = (h & 1023) / 1023 * 6.2832, sp = 0.6 + ((h >>> 10) & 255) / 255, d = ((now * 0.9 * sp + ((h >>> 18) & 255) / 255) % 1); const r0 = d * d * R, r1 = r0 + (8 + 40 * d) * dpr; ctx.moveTo(zp[0] + Math.cos(a) * r0, zp[1] + Math.sin(a) * r0); ctx.lineTo(zp[0] + Math.cos(a) * r1, zp[1] + Math.sin(a) * r1); }
          ctx.stroke();
        }
        if (this.snowA > 0.02) {
          ctx.fillStyle = 'rgba(245,247,252,' + (0.85 * this.snowA).toFixed(3) + ')'; ctx.beginPath();
          for (let i = 0; i < 220; i++) { const h = U.hash2(i, 17, 5), a = (h & 1023) / 1023 * 6.2832 + Math.sin(now * 0.7 + i) * 0.05, sp = 0.4 + ((h >>> 10) & 255) / 255 * 0.5, d = ((now * 0.12 * sp + ((h >>> 18) & 255) / 255) % 1), r0 = d * d * R, rr = (0.8 + 3.2 * d) * dpr; const X = zp[0] + Math.cos(a) * r0, Y = zp[1] + Math.sin(a) * r0; ctx.moveTo(X + rr, Y); ctx.arc(X, Y, rr, 0, 6.2832); }
          ctx.fill();
        }
      }
      if (this.cloudA > 0.02) {   // 雲：一層灰，幾團慢慢飄
        ctx.globalAlpha = 0.55 * this.cloudA; ctx.fillStyle = night > 0.5 ? '#0d0f13' : '#8c949c'; ctx.fillRect(0, 0, W, Math.max(0, Math.min(H, Yh)));
        for (let i = 0; i < 18; i++) { const h = U.hash2(i, 5, 9), X = ((h & 1023) / 1023 * W * 1.6 + now * (8 + (h >>> 20 & 15)) * dpr) % (W * 1.6) - W * 0.3, Y = ((h >>> 10) & 1023) / 1023 * Math.min(H, Yh), s = (120 + ((h >>> 3) & 127)) * dpr; ctx.globalAlpha = 0.18 * this.cloudA; ctx.drawImage(night > 0.5 ? this.dustSprite : this.mwSprite, X - s, Y - s * 0.5, s * 2, s); }
      }
      if (g.renderer && g.renderer.flash > 0) { ctx.globalAlpha = Math.min(0.6, g.renderer.flash); ctx.fillStyle = '#f6f6f0'; ctx.fillRect(0, 0, W, H); }
      // —— 指著哪顆星：寫名字（亮星多半有名）
      ctx.globalAlpha = 1; this.pick = null;
      if (o.mouse && lineK + night > 0.3) {
        const mx = o.mouse[0] * dpr, my = o.mouse[1] * dpr; let best = -1, bd = 14 * dpr, bp = null;
        for (const pl of this.pl || []) { const d = Math.hypot(pl.X - mx, pl.Y - my) - 4 * dpr; if (d < bd) { bd = d; bp = pl; } }   // 五星先挑（v0.9.75）
        if (!bp) for (let i = 0; i < this.n && this.mag[i] <= Math.max(lim, 1); i++) { if (!this.vis[i] || this.su[i] <= 0) continue; const d = Math.hypot(this.sx[i] - mx, this.sy[i] - my) - (3 - Math.min(3, this.mag[i])) * dpr; if (d < bd) { bd = d; best = i; } }
        if (bp) {
          const P = bp.q.P, nm = o.culture === 'west' ? P.w : P.n + '（' + P.w + '）'; this.pick = { planet: P.n, name: nm, mag: bp.q.mag };
          ctx.strokeStyle = 'rgba(240,226,180,0.8)'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.arc(bp.X, bp.Y, 10 * dpr, 0, 6.2832); ctx.stroke();
          const txt = JA_ON() ? (PLANET_JA[P.n] ? KJ(P.n) + '（' + PLANET_JA[P.n] + '）' : KJ(nm)) + '　惑星　等級 ' + bp.q.mag.toFixed(1) : EN_ON() ? PLANET_EN[P.n][0] + ' (' + P.n + ', ' + PLANET_EN[P.n][1] + ') · planet · mag ' + bp.q.mag.toFixed(1) : L(nm) + '　' + L('行星') + '　' + L('星等 ') + bp.q.mag.toFixed(1);
          ctx.font = Math.round(14 * dpr) + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const tw2 = ctx.measureText(txt).width;
          ctx.fillStyle = 'rgba(10,12,20,0.7)'; ctx.fillRect(bp.X + 14 * dpr, bp.Y - 12 * dpr, tw2 + 12 * dpr, 24 * dpr); ctx.fillStyle = '#efe6cc'; ctx.fillText(txt, bp.X + 20 * dpr, bp.Y);
        } else if (best >= 0) {
          const nm = this.names[best] || ''; this.pick = { i: best, name: nm, mag: this.mag[best] };
          const X = this.sx[best], Y = this.sy[best];
          ctx.strokeStyle = 'rgba(240,226,180,0.8)'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.arc(X, Y, 9 * dpr, 0, 6.2832); ctx.stroke();
          const en = this.S.en && this.S.en[best], enNm = nm && en && nm.indexOf(' · ') < 0 && !STAR_EN[nm] ? en + ' (' + nm.replace(/（.*）/, '') + ')' : nm ? starEn(nm) : '';   // v0.9.125：星官裡的星照星表的英文名（Stellarium）
          const txt = JA_ON() ? (nm ? starEn(nm) + '　' : '') + '等級 ' + this.mag[best].toFixed(1) : EN_ON() ? (nm ? enNm + ' · ' : '') + 'mag ' + this.mag[best].toFixed(1) : (nm ? L(nm) + '　' : '') + L('星等 ') + this.mag[best].toFixed(1);
          ctx.font = Math.round(14 * dpr) + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const tw2 = ctx.measureText(txt).width;
          ctx.fillStyle = 'rgba(10,12,20,0.7)'; ctx.fillRect(X + 13 * dpr, Y - 12 * dpr, tw2 + 12 * dpr, 24 * dpr); ctx.fillStyle = '#efe6cc'; ctx.fillText(txt, X + 19 * dpr, Y);
        }
      }
      ctx.globalAlpha = 1;
      return { lim, moonK, illum: E.illum, age: E.age, qixi, planets: (this.pl || []).map(pl => pl.q.P.n) };
    }
    drawMilky(th) {   // 銀河一層（半解析度）：一團團淡光、細細的顆粒，再挖掉大裂縫
      const c = this.mwC, x = this.mwX, W = Math.ceil(this.W / 2), H = Math.ceil(this.H / 2), tmp = [0, 0, 0];
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
      const fade = (u) => sm(-0.01, 0.25, u);
      for (const b of this.mw) { this.hor(b.v[0], b.v[1], b.v[2], th, tmp); const up = tmp[2]; if (up < -0.05 || !this.proj(tmp[0], tmp[1], tmp[2], tmp)) continue; const X = tmp[0] / 2, Y = tmp[1] / 2, s = b.r * tmp[2] / 2; if (X < -s || Y < -s || X > W + s || Y > H + s) continue; x.globalAlpha = 0.055 * b.w * fade(up); x.drawImage(this.mwSprite, X - s, Y - s, s * 2, s * 2); }
      x.fillStyle = '#cfd6f2';
      for (const b of this.mwGrain) { this.hor(b.v[0], b.v[1], b.v[2], th, tmp); const up = tmp[2]; if (up < 0 || !this.proj(tmp[0], tmp[1], tmp[2], tmp)) continue; const X = tmp[0] / 2, Y = tmp[1] / 2; if (X < 0 || Y < 0 || X > W || Y > H) continue; x.globalAlpha = 0.22 * b.w * fade(up); x.fillRect(X, Y, 1, 1); }
      x.globalCompositeOperation = 'destination-out';
      for (const b of this.mwDust) { this.hor(b.v[0], b.v[1], b.v[2], th, tmp); if (tmp[2] < -0.05 || !this.proj(tmp[0], tmp[1], tmp[2], tmp)) continue; const s = b.r * tmp[2] / 2; x.globalAlpha = 0.5 * b.w; x.drawImage(this.dustSprite, tmp[0] / 2 - s, tmp[1] / 2 - s, s * 2, s * 2); }
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    }
    // 抬頭的路上：地平線以下是剛才俯視的那張地，越近地平線壓得越扁、越暗、越霧（寬不縮，免得兩邊空出來）
    drawGround(src, Yh, o, hazeC) {
      const ctx = this.ctx, W = this.W, H = this.H, k = o.groundK, y0 = Math.max(0, Math.floor(Yh)), span = H - Yh, sw = src.width, shh = src.height, step = Math.max(1, Math.round(this.dpr || 1));
      const vOf = (t) => { if (k <= 1.0001) return t; const z = 1 / (t * (1 - 1 / k) + 1 / k); return 1 - (z - 1) / (k - 1); };
      ctx.globalAlpha = o.groundA; ctx.globalCompositeOperation = 'source-over';
      for (let y = y0; y < H; y += step) {
        const v0 = vOf(Math.max(0, (y - Yh) / span)), v1 = vOf(Math.min(1, (y + step - Yh) / span));
        ctx.drawImage(src, 0, Math.max(0, Math.min(shh - 1, v0 * shh)), sw, Math.max(1, (v1 - v0) * shh), 0, y, W, step);
      }
      const hz = ctx.createLinearGradient(0, Yh, 0, Yh + span * 0.6);   // 遠處罩一層霧
      hz.addColorStop(0, rgba(hazeC, 0.95)); hz.addColorStop(1, rgba(hazeC, 0)); ctx.fillStyle = hz; ctx.fillRect(0, y0, W, span * 0.6 + 2);
      ctx.globalAlpha = 1;
    }
    // 地平線：陸上三層水墨遠山（遠的淡、近的濃，山腳一抹霧），海上是一片平平的海與月光（日光）的倒影。
    // 山只畫在地平線上那一條；地平線以下，抬頭的路上是剛才那張地（drawGround），抬到頂了才換成實的地或海（groundA 越小越實）
    drawHorizon(o, night, dayK, tw, hazeC) {
      const ctx = this.ctx, W = this.W, H = this.H, dpr = this.dpr || 1, tmp = [0, 0, 0], a0 = o.horizonA === undefined ? 1 : o.horizonA, solid = 1 - (o.groundA || 0);
      const step = 1.5 * D2R, span = 110 * D2R / Math.min(2, this.zoom), azs = []; for (let a = this.az - span; a <= this.az + span + 1e-9; a += step) azs.push(a);
      const line = (hFn) => { const pts = []; for (const a of azs) { const h = hFn(a); if (this.proj(Math.cos(h) * Math.cos(a), Math.cos(h) * Math.sin(a), Math.sin(h), tmp)) pts.push(tmp[0], tmp[1]); else pts.push(NaN, NaN); } return pts; };
      const band = (top, bot, col, al) => {   // top、bot 兩條線之間填起來（bot 為 null 就填到畫面底）
        if (al <= 0.01) return; ctx.globalAlpha = al; ctx.fillStyle = rgba(col, 1); ctx.beginPath(); let open = false;
        for (let i = 0; i < top.length; i += 2) { if (isNaN(top[i])) continue; if (!open) { ctx.moveTo(top[i], top[i + 1]); open = true; } else ctx.lineTo(top[i], top[i + 1]); }
        if (!open) return;
        if (bot) { for (let i = bot.length - 2; i >= 0; i -= 2) if (!isNaN(bot[i])) ctx.lineTo(bot[i], bot[i + 1]); }
        else { let lx = 0, fx = 0; for (let i = top.length - 2; i >= 0; i -= 2) if (!isNaN(top[i])) { lx = top[i]; break; } for (let i = 0; i < top.length; i += 2) if (!isNaN(top[i])) { fx = top[i]; break; } ctx.lineTo(lx, H + 10 * dpr); ctx.lineTo(fx, H + 10 * dpr); }
        ctx.closePath(); ctx.fill();
      };
      const dusk = [92, 64, 86], ground = line(() => -0.4 * D2R);
      if (o.sea) {   // 海：一條平的海平線，底下一片海
        const sea = mixc(mixc([10, 18, 30], [70, 104, 136], dayK), dusk, tw * 0.4);
        band(line(() => 0), null, sea, solid);
        const lit = o.glint; if (lit && lit.on && solid > 0.05) {   // 月光（日光）在海上鋪一條碎銀，越近越寬
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lit.day ? 'rgb(255,236,190)' : 'rgb(214,222,255)';
          for (let i = 0; i < 70; i++) { const h = U.hash2(i, 77, 3), d = (i + 0.5) / 70, al = -Math.pow(d, 1.6) * 30 * D2R; if (!this.proj(Math.cos(lit.az) * Math.cos(al), Math.sin(lit.az) * Math.cos(al), Math.sin(al), tmp)) continue; const w2 = (4 + 70 * d * d) * dpr * (0.4 + ((h & 255) / 255)), ph = Math.sin(o.now * 2.2 + i * 1.7); ctx.globalAlpha = solid * lit.k * 0.35 * (0.4 + 0.6 * (0.5 + 0.5 * ph)) * (1 - d * 0.5); ctx.fillRect(tmp[0] - w2 / 2 + ph * 5 * dpr * d, tmp[1], w2, (1 + 2 * d) * dpr); }
          ctx.globalCompositeOperation = 'source-over';
        }
        ctx.globalAlpha = 1; return;
      }
      const P = this.ridgeP, ridge = (a, p, amp, base) => (base + amp * (0.55 * Math.sin(a * 3 + p[0]) + 0.3 * Math.sin(a * 7 + p[1]) + 0.17 * Math.sin(a * 13 + p[2]) + 0.08 * Math.sin(a * 29 + p[3]))) * D2R;
      const far = mixc(mixc([30, 38, 58], [150, 168, 188], dayK), dusk, tw * 0.5), mid = mixc(mixc([19, 25, 38], [108, 126, 146], dayK), dusk, tw * 0.35), near = mixc(mixc([9, 12, 19], [64, 76, 90], dayK), dusk, tw * 0.2);
      band(ground, null, near, solid);   // 實的地
      band(line((a) => Math.max(0.3 * D2R, ridge(a, P[0], 2.2, 2.6))), ground, far, 0.85 * a0);
      band(line((a) => Math.max(0.2 * D2R, ridge(a, P[1], 1.2, 1.0))), ground, mixc(far, hazeC, 0.5), 0.5 * a0);   // 山腳的一抹霧
      band(line((a) => Math.max(0.2 * D2R, ridge(a, P[1], 1.5, 1.4))), ground, mid, 0.95 * a0);
      band(line((a) => Math.max(0.1 * D2R, ridge(a, P[2], 1.0, 0.5))), ground, near, a0);
      ctx.globalAlpha = 1;
    }
  }
  window.Sky = Sky;
})();

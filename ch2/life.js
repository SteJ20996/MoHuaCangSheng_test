// 第二章（v0.10.17）：紙背的生計——採、掉、做（docs/DAILY.md〈一百七十一〉）。
// 使用者定：紙背留著冷（永遠是夜裡、屋外），地下給柴與衣；做出來的東西帶得上地面、照設定走（角燈裡亮的是若華，離了紙背就不亮）。
// 採：菌（生吃填一點、灶上烤了頂飽）、苔、朽（坑道邊倒著的老根，採了是木，地下也生得了火）。掉：土伯掉角、玄狐玄豹掉玄皮、玄蛇掉蛇肉。
// 做：角燈（明角燈）、玄裘（內襯，紙背的冷再減一半）；灶上烤菌。東西都只在這裡定義（DLC 那一塊）；沒有第二章時，存檔裡的這些照 v0.10.8 先收著。
(function (root) {
  'use strict';
  const G = root.G, DB = G.DB, ITEMS = G.ITEMS, tr = root.tr, DAY = 480;   // 一晝夜 480 息（v0.9.100 起一律）
  const T_ = (zh, en, ja) => tr(zh, en, ja);

  // ---------- 採：紙背的字多了取得下來的 ----------
  const more = (ch, o, f) => { const d = DB[ch]; if (!d) return; Object.assign(d, o); d.flavor += f[0]; d.enFlavor += f[1]; d.jaFlavor += f[2]; };
  more('菌', { yield: { '菌': 1 }, time: 0.6, regrow: 2 * DAY, food: { eat: 6 } },
    ['採得下來：生吃填一點肚子（飽 +6），灶上烤了才頂飽。採過的兩日後再長。', ' You can pick it: eaten raw it takes the edge off (food +6); grilled on a stove it fills you. It grows back two days after picking.', '採れる。生で食べれば少し腹の足し（飽 +6）、竈で焼けば腹にたまる。採ったところは二日でまた生える。']);
  more('苔', { yield: { '苔': 1 }, time: 0.5, regrow: 2 * DAY },
    ['採得下來：絮在玄裘裡擋冷。採過的兩日後再長。', ' You can gather it: padded into a black fur lining it keeps out the cold. It grows back two days after gathering.', '採れる。玄裘に詰めれば寒さを防ぐ。採ったところは二日でまた生える。']);
  if (!DB['朽']) DB['朽'] = { s: 6, ch: '朽', name: '朽根', walk: 0.7, kind: 'plant', flam: 0.5, ink: '#1c1a17', vis: [0.88, 0.7], light: 0, back: true, yield: { '木': 1 }, time: 1.4, fast: '斧',
    en: 'rotten root', ja: '朽ちた根',
    flavor: '朽：從前斷下來的若木老根，倒在坑道邊，乾透了。《論語·公冶長》「朽木不可雕也」——雕不了，燒得了。採下來是木（拿斧快一倍），地下也生得了火。',
    enFlavor: 'A rotten root: an old Ruomu root that broke off long ago and lies dried out along the tunnel wall. “Rotten wood cannot be carved” (Analects, Gongye Chang) — but it burns. It gathers as wood (twice as fast with an axe), so you can light a fire underground too.',
    jaFlavor: '朽：むかし折れた若木の古い根が坑道の脇に倒れ、からからに乾いている。『論語』公冶長「朽木は雕るべからず」——雕れはしないが、燃えはする。採れば木になり（斧なら倍の速さ）、地下でも火がおこせる。' };
  if (G.BACK_INK) Object.assign(G.BACK_INK, { '朽': '#c8ab7e', '菌': G.BACK_INK['菌'] || '#d9cfb8' });

  // ---------- 東西 ----------
  const add = (k, o) => { if (!ITEMS[k]) ITEMS[k] = Object.assign({ ch2: true }, o); };
  add('烤菌', { s: 22, kind: 'food', food: { eat: 24, warm: 3, side: true },   // v0.10.122 溫：原本暖 +6，折成溫 +3（只暖到舒適偏暖）
    flavor: '灶上烤的菌。飽 +24、溫 +3。紙背吃得最多的就是這個。', enFlavor: 'Fungus grilled on a stove. Food +24, temperature +3. The staple of the back of the paper.', jaFlavor: '竈で焼いた茸。飽 +24、温 +3。紙の裏でいちばんよく食べるのがこれ。' });
  add('土伯角', { s: 17, kind: 'item',
    flavor: '土伯的角。〈招魂〉「其角觺觺些」。熬軟了壓得薄，透光——明角燈的燈罩就是這樣做的。',
    enFlavor: 'A Tubo’s horn. “Its horns are sharp, sharp” (Summons of the Soul). Boiled soft and pressed thin, it lets light through: that is how a horn lantern’s shade is made.',
    jaFlavor: '土伯の角。〈招魂〉「其の角觺觺たり」。煮て柔らかくし薄く押せば光を透す——明角灯の火袋はこうして作る。' });
  add('玄皮', { s: 10, kind: 'item',
    flavor: '玄狐、玄豹的皮，黑得看不見毛。三張加苔與麻布，做得出一件玄裘。',
    enFlavor: 'The pelt of a black fox or black leopard, so dark you cannot see the fur. Three of them, with moss and hemp cloth, make a black fur lining.',
    jaFlavor: '玄狐や玄豹の皮。黒すぎて毛が見えない。三枚に苔と麻布を足せば玄裘ができる。' });
  add('角燈', { s: 23, kind: 'tool', light: 3.5, life: 2 * DAY, spent: '土伯角', backOnly: true, noDim: true, lightCol: [250, 226, 160],
    outMsg: ['角燈裡的若華謝了，剩下角做的燈罩。再放一朵若華、一塊麻布，又是一盞。', 'The Ruo flower in the horn lantern has withered, leaving the horn shade. Another flower and piece of hemp cloth make it a lantern again.', '角灯の中の若華がしおれ、角の火袋だけが残った。若華と麻布をもう一度入れれば、また灯になる。'],
    flavor: '角燈：土伯角熬薄當燈罩，裡頭放一朵若華。拿在手上照三格半，不燒蠟燭。罩子是角做的，硬：饕餮咬下去，傷的是牠自己。拿著兩日若華就謝，剩下角。若華離了紙背不亮，帶到地上是暗的。',
    enFlavor: 'A horn lantern: a Tubo’s horn boiled thin for a shade, with a Ruo flower inside. Held, it lights three and a half tiles and burns no candle. The shade is horn, and hard: if the taotie bites it, it is the taotie that gets hurt. After two days held the flower withers and the horn is left. A Ruo flower does not shine away from the back of the paper, so above ground the lantern is dark.',
    jaFlavor: '角灯：土伯の角を薄くして火袋にし、中に若華を一輪入れる。手に持てば三マス半を照らし、蝋燭はいらない。火袋は角で硬く、饕餮が噛めば傷つくのは饕餮のほうだ。持って二日で若華はしおれ、角が残る。若華は紙の裏を離れると光らないので、表へ持って出ると暗い。' });
  add('玄裘', { s: 18, kind: 'wear', slot: '襯', red: 0.02, warm: true, backCold: 0.5,
    flavor: '玄裘：玄皮三張、裡頭絮苔，當內襯穿。禦寒減半、受傷減二分；在紙背，冷再減一半。',
    enFlavor: 'A black fur lining: three black pelts padded with moss, worn as an undershirt. It halves the cold and cuts injuries by 2%; on the back of the paper, it halves the cold again.',
    jaFlavor: '玄裘：玄皮三枚に苔を詰め、肌着として着る。寒さ半減、傷を二分減らす。紙の裏では寒さがさらに半分になる。' });
  if (root.EN && root.EN.add) {
    root.EN.add({ '菌': 'fungus', '苔': 'moss', '朽': 'rotten root', '朽根': 'rotten root', '烤菌': 'grilled fungus', '土伯角': 'Tubo horn', '玄皮': 'black pelt', '角燈': 'horn lantern', '玄裘': 'black fur lining' });
    if (root.EN.addJa) root.EN.addJa({ '菌': '茸', '朽': '朽ちた根', '朽根': '朽ちた根', '烤菌': '焼き茸', '角燈': '角灯' });
  }

  // ---------- 做 ----------
  const been = (g) => !!(g.ch2 && g.player.ch2 && g.player.ch2.been);   // 下去過紙背才列（第一章的配方欄不多出看不懂的東西）
  if (!G.RECIPES.some(r => r.id === 'jiaodeng')) G.RECIPES.push(
    { id: 'jiaodeng', out: '角燈', n: 1, need: { '土伯角': 1, '華': 1, '麻布': 1 }, sta: 3, cat: '燈火', ch2: true, when: been,
      note: '明角燈：照三格半、不燒蠟燭，角罩硬；兩日若華就謝。在地上是暗的', enNote: 'Horn lantern: lights 3.5 tiles, burns no candle, its horn shade is hard; the flower withers in two days. Dark above ground', jaNote: '明角灯：三マス半を照らし蝋燭いらず、角の火袋は硬い。若華は二日でしおれる。表では暗い' },
    { id: 'xuanqiu', out: '玄裘', n: 1, need: { '玄皮': 3, '苔': 2, '麻布': 1 }, sta: 5, cat: '衣甲', ch2: true, when: been,
      note: '內襯：禦寒減半；在紙背冷再減一半', enNote: 'Undershirt: halves the cold; on the back of the paper, halves it again', jaNote: '肌着：寒さ半減。紙の裏ではさらに半分' });
  if (G.COOK && !G.COOK['菌']) G.COOK['菌'] = { out: '烤菌' };

  // ---------- 掉、哪裡來（back.js 的 kill()、game.js 的 sourcesOf() 問這裡） ----------
  const DROPS = { '土伯': ['土伯角', 1], '玄狐': ['玄皮', 1], '玄豹': ['玄皮', 1], '玄蛇': ['蛇肉', 1] };
  function drop(g, e) {
    const d = DROPS[e.type]; if (!d) return;
    const at = g.giveNear(d[0], d[1]); g.fx.push({ type: 'float', x: e.x, y: e.y - 0.8, text: root.tn ? root.tn(d[0]) : d[0], color: G.INK.black, t: 0, dur: 1.1 });
    if (at) g.message(T_('囊滿了，' + d[0] + '用小囊包著擱在' + at.where + '。', 'Your bag is full; the ' + (root.tn ? root.tn(d[0]) : d[0]) + ' is left in a small bag ' + at.where + '.', '袋がいっぱいなので、' + (root.tn ? root.tn(d[0]) : d[0]) + 'は小袋に包んで' + at.where + 'に置いた。'));
  }
  function sourcesOf(g, n) {   // 紙背的來處（只給下去過的人看）
    if (!been(g)) return [];
    const out = [], L = (ch) => '「' + ch + '」', tn = root.tn || ((s) => s);
    const tiles = Object.keys(DB).filter(ch => DB[ch].back && DB[ch].yield && DB[ch].yield[n]);
    if (tiles.length) out.push({ k: 'gather', text: T_('在紙背採：面向' + tiles.map(L).join('') + '按 E' + (tiles.some(ch => DB[ch].fast === '斧') ? '（朽拿斧快一倍）' : '') + '。', 'Gather it on the back of the paper: face ' + tiles.map(ch => tn(DB[ch].name || ch)).join(', ') + ' and press E' + (tiles.some(ch => DB[ch].fast === '斧') ? ' (an axe is twice as fast on rotten roots)' : '') + '.', '紙の裏で採る：' + tiles.map(L).join('') + 'に向かって E' + (tiles.some(ch => DB[ch].fast === '斧') ? '（朽は斧で倍速）' : '') + '。') });
    const by = Object.keys(DROPS).filter(t => DROPS[t][0] === n);
    if (by.length) out.push({ k: 'hunt', text: T_('在紙背斃了' + by.map(L).join('') + '掉的。', 'Dropped on the back of the paper by ' + by.map(t => tn(t)).join(', ') + ' when slain.', '紙の裏で' + by.map(L).join('') + 'を倒すと落とす。') });
    return out;
  }
  function coldK(g) {   // 紙背的冷：穿著玄裘再減一半
    if (!g.under || !g.under()) return 1; const s = g.player.worn && g.player.worn['襯'], it = s && ITEMS[s.n];
    return it && it.backCold ? it.backCold : 1;
  }
  root.CH2_LIFE = { drop, sourcesOf, coldK, DROPS };
})(window);

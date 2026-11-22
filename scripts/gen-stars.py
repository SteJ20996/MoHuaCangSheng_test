#!/usr/bin/env python3
"""產生 src/stars.js（v0.9.16 觀星用的星表、星官、西洋星座、星名；v0.9.125 星官改照通行星圖）。

    python3 scripts/gen-stars.py <d3-celestial 資料夾> <Stellarium chinese 資料夾>

<d3-celestial 資料夾> 裡要有 d3-celestial（https://github.com/ofrohn/d3-celestial，BSD-3-Clause）data/ 底下的
  stars.6.json（星的位置、星等、色指數，源自 XHIP／依巴谷星表）、stars.8.json（八等以內，補星官用得到、暗過六等的星）、
  starnames.json（拜耳名、西名）、constellations.json、constellations.lines.json（八十八星座的中文名與連線），與 LICENSE。
<Stellarium chinese 資料夾> 裡要有 Stellarium 的 skycultures/chinese/index.json 與 description.md
  （https://github.com/Stellarium/stellarium/tree/master/skycultures/chinese，CC BY-SA 4.0）：三百多個星官的連線、三千多個中國星名。
要 `pip install opencc-python-reimplemented`（星官名與星名從簡體轉繁體）。

v0.9.125 使用者定：星官照通行的星圖（伊世同《中西對照恆星圖表》、《儀象考成》），用 Stellarium 的資料，
所以 stars.js 裡的星官與中國星名照 CC BY-SA 4.0 授權（檔頭寫明出處與改動）；v0.9.16–v0.9.124 是本作自己連的四十四個。
"""
import json, sys, math, re, base64, pathlib, itertools
import opencc

src = pathlib.Path(sys.argv[1]); cs = pathlib.Path(sys.argv[2])
root = pathlib.Path(__file__).resolve().parent.parent
_s2t = opencc.OpenCC('s2t').convert
FIX = {'鬥': '斗', '三臺': '三台', '東鹹': '東咸', '西鹹': '西咸', '八谷': '八穀', '捲舌': '卷舌', '倖臣': '幸臣', '女牀': '女床', '天牀': '天床', '槓': '杠'}   # OpenCC 轉錯的星官名（v0.9.125 查過全部三百一十二個）：斗不是鬥、咸不是鹹、八穀是穀、卷舌不是捲、幸臣不是倖；牀照臺灣寫床
def s2t(t):
    t = _s2t(t)
    for a, b in FIX.items(): t = t.replace(a, b)
    return t
load = lambda f: json.loads((src / f).read_text(encoding='utf-8'))

# —— 星：照星等由亮到暗排，第幾顆就是索引
stars = []
for f in load('stars.6.json')['features']:
    lon, dec = f['geometry']['coordinates']
    ra = lon if lon >= 0 else lon + 360
    try: bv = float(f['properties'].get('bv') or 0.6)
    except ValueError: bv = 0.6
    stars.append({'hip': str(f['id']), 'ra': ra, 'dec': dec, 'mag': f['properties']['mag'], 'bv': bv})
stars.sort(key=lambda s: s['mag'])
idx = {s['hip']: i for i, s in enumerate(stars)}
names = load('starnames.json')

def pack():   # 一顆六個位元組：赤經、赤緯各兩個（0.0055°）、星等一個（0.05 等）、色指數一個（0.01）
    b = bytearray()
    for s in stars:
        r = round(s['ra'] / 360 * 65535) % 65536; d = round((s['dec'] + 90) / 180 * 65535)
        m = max(0, min(255, round((s['mag'] + 2) * 20))); c = max(0, min(255, round((s['bv'] + 0.5) * 100)))
        b += bytes([r >> 8, r & 255, d >> 8, d & 255, m, c])
    return base64.b64encode(bytes(b)).decode()

# —— 星官（v0.9.125 使用者定：照通行星圖補齊）：連線與星官、星名取自 Stellarium 的「中國」星空（skycultures/chinese/index.json），
#    照伊世同《中西對照恆星圖表 1950.0》與《儀象考成》畫，CC BY-SA 4.0（Karrie Berglund 初版、孫書偉補齊兩百多個星官與三千多個星名）。
#    本作的改動：簡體轉繁體、只用星表裡有的星（暗過六等的另從 stars.8.json 補）、三個星團補成不畫的點、一顆蓋亞星表的星不畫、星官名去掉括號裡的「附某宿」、分主次。
XIU = '角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫'
MAJOR = set('北斗 北極 勾陳 織女 河鼓 天津 軒轅 五車 北河 南河 弧矢 王良 天船 天狼 老人 大角 北落師門 紫微左垣 紫微右垣 太微左垣 太微右垣 天市左垣 天市右垣'.split())
ALIAS = {'80763': '心宿二（大火）', '11767': '勾陳一（北極星）', '97649': '河鼓二（牛郎）', '91262': '織女一（織女星）'}   # 幾顆亮星照俗名
cul = json.loads((cs / 'index.json').read_text(encoding='utf-8'))
s8 = {str(f['id']): f for f in load('stars.8.json')['features']}
need = {str(h) for c in cul['constellations'] for l in c['lines'] for h in l}
extra = []
for h in sorted(need - set(idx)):
    f = s8.get(h)
    if not f: continue
    lon, dec = f['geometry']['coordinates']
    try: bv = float(f['properties'].get('bv') or 0.6)
    except ValueError: bv = 0.6
    extra.append({'hip': h, 'ra': lon if lon >= 0 else lon + 360, 'dec': dec, 'mag': f['properties']['mag'], 'bv': bv})
extra.sort(key=lambda s: s['mag'])
base_n = len(stars)
for s in extra: idx[s['hip']] = len(stars); stars.append(s)   # 接在最後：亮星的索引不變（七夕的織女、牛郎照索引找）
# 星官裡的三個星團（積屍＝鬼星團 M44、神宮＝NGC 6231、魚＝M7）：補成看不見的點（星等記 9.9，不畫星），只拿來寫星官名、指得到
for h, ra, dec in (('DSO:NGC2632', 130.10, 19.67), ('DSO:NGC6231', 253.54, -41.83), ('DSO:NGC6475', 268.46, -34.79)):
    idx[h] = len(stars); stars.append({'hip': h, 'ra': ra, 'dec': dec, 'mag': 9.9, 'bv': 0.6})

# —— 連線交叉的檢查與重連（v0.9.125）：在星官中心的切平面上量；十字架本來就交叉
CROSS_OK = {'十字架'}
RING = {'天牢'}   # 圍成一圈的（牢）；其餘照最短的一筆連過去
def _vec(i):
    r, d = math.radians(stars[i]['ra']), math.radians(stars[i]['dec']); return (math.cos(d) * math.cos(r), math.cos(d) * math.sin(r), math.sin(d))
def _plane(ids):
    c = [sum(_vec(i)[k] for i in ids) for k in range(3)]; nn = math.sqrt(sum(x * x for x in c)); c = [x / nn for x in c]
    e = (-c[1], c[0], 0); en = math.hypot(*e) or 1; e = tuple(x / en for x in e); nr = (c[1] * e[2] - c[2] * e[1], c[2] * e[0] - c[0] * e[2], c[0] * e[1] - c[1] * e[0])
    out = {}
    for i in ids:
        v = _vec(i); d = sum(a * b for a, b in zip(v, c)); out[i] = (sum(a * b for a, b in zip(v, e)) / d, sum(a * b for a, b in zip(v, nr)) / d)
    return out
def _x(a, b, c, d):
    o = lambda p, q, r: (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    return o(a, b, c) * o(a, b, d) < 0 and o(c, d, a) * o(c, d, b) < 0
def crossings(lines):
    seg = [(lines[k], lines[k + 1]) for k in range(0, len(lines), 2)]
    if len(seg) < 2: return 0
    P = _plane({i for sg in seg for i in sg}); n = 0
    for x in range(len(seg)):
        for y in range(x + 1, len(seg)):
            (a, b), (c, d) = seg[x], seg[y]
            if len({a, b, c, d}) == 4 and _x(P[a], P[b], P[c], P[d]): n += 1
    return n
def uncross(name, ids, lines):
    P = _plane(ids); L = lambda a, b: math.dist(P[a], P[b])
    if len(ids) <= 9:   # 九顆以內：把每一種順序都試一遍，取最短的（最短的一筆或一圈一定不交叉）
        best = None
        for perm in itertools.permutations(ids[1:]):
            order = [ids[0], *perm]
            if name in RING: tot = sum(L(a, b) for a, b in zip(order, order[1:] + order[:1]))
            else:
                if order[1] > order[-1]: continue
                tot = sum(L(a, b) for a, b in zip(order, order[1:]))
            if best is None or tot < best[0]: best = (tot, order)
        order = best[1]; pairs = list(zip(order, order[1:] + (order[:1] if name in RING else [])))
        if name not in RING:   # 不圍成一圈的也試試從每一顆起頭（上面固定了第一顆）
            best2 = None
            for perm in itertools.permutations(ids):
                if perm[0] > perm[-1]: continue
                tot = sum(L(a, b) for a, b in zip(perm, perm[1:]))
                if best2 is None or tot < best2[0]: best2 = (tot, perm)
            pairs = list(zip(best2[1], best2[1][1:]))
        return [i for pr in pairs for i in pr]
    # 一條長鏈（螣蛇）：照原本的順序，哪兩段交叉就把中間那一截倒過來（2-opt），直到不交叉
    seg = [(lines[k], lines[k + 1]) for k in range(0, len(lines), 2)]; order = [seg[0][0]] + [b for a, b in seg]
    changed = True
    while changed:
        changed = False
        for x in range(len(order) - 1):
            for y in range(x + 2, len(order) - 1):
                if _x(P[order[x]], P[order[x + 1]], P[order[y]], P[order[y + 1]]): order[x + 1:y + 1] = order[x + 1:y + 1][::-1]; changed = True
    return [i for pr in zip(order, order[1:]) for i in pr]
fixed = []
# 三個最有名的照本作原本的傳統畫法（v0.9.125 使用者：「有些星星的連線沒有章法」）：北斗的斗魁、南斗的斗口封起來；參宿照兩肩兩足圍框、中間橫過三星（Stellarium 是兩條斜線在腰帶交叉成 X）
byname = {}
for key, v in cul.get('common_names', {}).items():
    if key.startswith('HIP ') and v and key[4:] in idx: byname[v[0].get('native', '')] = idx[key[4:]]
SHAPE = {'北斗': ('北斗', [[1, 2, 3, 4, 1], [4, 5, 6, 7]]), '斗宿': ('斗宿', [[3, 2, 1, 4, 5, 6, 1]]), '參宿': ('参宿', [[4, 5], [5, 3, 2, 1, 4], [1, 6], [3, 7], [6, 7]])}
CNNUM = '零一二三四五六七八九十'
def shaped(n):
    pre, chains = SHAPE[n]; out = []
    for ch in chains:
        for a, b in zip(ch, ch[1:]):
            p, q = byname.get(pre + CNNUM[a]), byname.get(pre + CNNUM[b])
            if p is None or q is None: raise SystemExit(n + '：找不到 ' + pre + CNNUM[a if p is None else b])
            out += [p, q]
    return out
cn_ast, warn = [], []
short = lambda nm: re.sub(r'[(（].*?[)）]', '', s2t(nm)).strip()
for c in cul['constellations']:
    cm = c['common_name']; full = s2t(cm['native']); n = short(cm['native'])
    lines, mem = [], set()
    for line in c['lines']:
        pts = [idx.get(str(h)) for h in line]
        for h, i in zip(line, pts):
            if i is None: warn.append(full + '：少了 ' + str(h))
            else: mem.add(i)
        for p, q in zip(pts, pts[1:]):
            if p is not None and q is not None and p != q: lines += [p, q]
    if not mem: warn.append(full + '：一顆星都沒有'); continue
    if n in SHAPE: lines = shaped(n); mem |= set(lines)
    elif n not in CROSS_OK and crossings(lines):   # v0.9.125 使用者：「有些星星的連線沒有章法」——Stellarium 原圖自己交叉的七個（天牢、市樓、八穀、芻藁、內階、天床、螣蛇）重連成不交叉的
        lines = uncross(n, sorted(mem), lines); fixed.append(n)
    g = XIU.index(n[0]) // 7 if len(n) == 2 and n[1] == '宿' and n[0] in XIU else -1
    o = {'n': n, 'g': g, 'k': 1 if (g >= 0 or n in MAJOR) else 0, 's': sorted(mem), 'l': lines, 'e': re.sub(r'\s*\(.*?\)', '', cm.get('english', '')).strip()}   # 英文名也去掉括號裡的附註（跟中文名一樣）
    if full != n: o['f'] = full
    cn_ast.append(o)
# —— 八十八星座：連線的頂點對到最近的星（0.1° 內），名字用中文
cell = {}
for i, s in enumerate(stars): cell.setdefault((int(s['ra']), int(s['dec'] + 90)), []).append(i)
def nearest(ra, dec):
    ra %= 360; best, bd = None, 0.1
    for dr in (-1, 0, 1):
        for dd in (-1, 0, 1):
            for i in cell.get((int(ra + dr) % 360, int(dec + 90) + dd), []):
                s = stars[i]; d = math.hypot((s['ra'] - ra + 180) % 360 - 180, s['dec'] - dec)
                if d < bd: best, bd = i, d
    return best
zh = {f['id']: s2t(f['properties'].get('zh', f['id'])) for f in load('constellations.json')['features']}
west, miss = [], 0
for f in load('constellations.lines.json')['features']:
    lines = []
    for line in f['geometry']['coordinates']:
        pts = [nearest(lon if lon >= 0 else lon + 360, dec) for lon, dec in line]
        for a, b in zip(pts, pts[1:]):
            if a is None or b is None: miss += 1; continue
            lines += [a, b]
    if lines: west.append({'n': zh.get(f['id'], f['id']), 'l': lines})

# —— 星名（指著時寫）：星官裡的每一顆、三等半以上有名的星（Stellarium 中國星名，同上的授權）；一等半以上的另附西名
member = {i for a in cn_ast for i in a['s']}
label, label_en = {}, {}
for key, v in cul.get('common_names', {}).items():
    if not key.startswith('HIP '): continue
    hip = key[4:]
    if hip not in idx or not v: continue
    i = idx[hip]; nm = v[0].get('native', '')
    if not nm or (i not in member and stars[i]['mag'] > 3.5): continue
    label[i] = ALIAS.get(hip) or s2t(nm)
    if v[0].get('english'): label_en[i] = v[0]['english']
for hip, v in names.items():
    if hip in idx and stars[idx[hip]]['mag'] <= 1.5 and v.get('name'):
        i = idx[hip]; label[i] = (label[i] + ' · ' if i in label else '') + v['name']
label = {k: v for k, v in label.items() if v}

LICENSE = (src / 'LICENSE').read_text(encoding='utf-8').strip() if (src / 'LICENSE').exists() else ''
desc = (cs / 'description.md').read_text(encoding='utf-8')
assert 'CC BY-SA 4.0' in desc, 'Stellarium chinese 的授權不是 CC BY-SA 4.0 了，先看 description.md'
out = ('// stars.js —— 觀星用的星表（v0.9.16；v0.9.125 星官照通行星圖）。由 scripts/gen-stars.py 產生，不要手改。\n'
       '//\n'
       '// 一、星的位置、星等、色指數與八十八星座的連線（data、west、names 裡的西名）取自 d3-celestial（Olaf Frohn，源自 XHIP／依巴谷星表、IAU），\n'
       '//    依其 BSD-3-Clause 授權轉用，原授權全文在下面。\n'
       '// 二、星官（cn）與中國星名（names、en）取自 Stellarium 的「中國」星空（skycultures/chinese）：\n'
       '//    Karrie Berglund（Digitalis Education Solutions）依香港太空館星圖初編，孫書偉依伊世同《中西對照恆星圖表 1950.0》補齊，\n'
       '//    https://github.com/Stellarium/stellarium/tree/master/skycultures/chinese ，授權 CC BY-SA 4.0（https://creativecommons.org/licenses/by-sa/4.0/）。\n'
       '//    本作的改動：簡體轉成繁體、星官名去掉括號裡的「附某宿」、只用這份星表裡有的星（暗過六等的另從 d3-celestial 補）、\n'
       '//    北斗、南斗（斗宿）、參宿照傳統畫法（斗魁、斗口封起來；參宿兩肩兩足圍框、中間橫過三星）、原圖連線自己交叉的七個（天牢連成一圈；市樓、八穀、芻藁、內階、天床照最短的一筆；螣蛇拆開交叉那一段）重連成不交叉的、積屍（鬼宿）、神宮、魚三個星團補成不畫的點（只寫名字）、海山的一顆蓋亞星表的星與傳舍一顆暗過八等的星不畫、分出主要的星官、幾顆亮星的名字附俗名。\n'
       '//    這兩部分（cn、names 的中國星名、en）照 CC BY-SA 4.0 授權給任何人使用、改作，須同樣署名並以同一授權發佈。\n'
       '//\n'
       '// d3-celestial 的授權全文：\n'
       + ''.join('// ' + l + '\n' for l in LICENSE.splitlines()) +
       'window.STARS = ' + json.dumps({'n': len(stars), 'base': base_n, 'data': pack(), 'cn': cn_ast, 'west': west, 'names': {str(k): v for k, v in sorted(label.items())},
                                       'en': {str(k): v for k, v in sorted(label_en.items())}},
                                      ensure_ascii=False, separators=(',', ':')) + ';\n')
(root / 'src' / 'stars.js').write_text(out, encoding='utf-8')
print('wrote src/stars.js', len(out.encode('utf-8')), 'bytes;', len(stars), 'stars (', len(stars) - base_n, '顆補的),', len(cn_ast), '星官（主要', sum(a['k'] for a in cn_ast), '）,', sum(len(a['l']) // 2 for a in cn_ast), '條連線,', len(west), '星座,', len(label), 'names; 星座頂點沒對上', miss)
for w in warn: print('  注意：' + w)
print('  重連成不交叉的：' + '、'.join(fixed))

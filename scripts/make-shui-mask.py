"""起始頁「水」字標的寫字遮罩（v0.9.50，照使用者手畫的筆順）：
  ① 蜃身（中間那一長撇，v0.9.51 起從右上到左下：從頂上那一層的尖起筆、沿頭頂那一道弧往左、過頸往左下撇到尾）→ ② 浪頂（左上的橫撇）→ ③ 浪身（豎折，內捲跟著帶一筆）
  → ④ 船底 → ⑤ 桅杆（從船底往上立）→ ⑥ 帆（沿桅杆升上去，掛帆）→ ⑦ 蜃頭（從頭頂那道弧底下接著往右下到顎、再沿內弧收回來，眼睛跟著出來）收筆。
浪的墨線本來就是幾塊各自分開的形狀（同一條 path 的十個子路徑），每一筆只在自己那一塊裡描（clipPath 就用那一塊的形狀），
描完那一塊立刻收齊（.shui-f 鋪滿那一塊），不會等到最後才補；蜃身與蜃頭是同一個子路徑，用一塊多邊形切開：蜃身一筆寫完，連頭頂那一道弧也是它的，蜃頭只寫弧底下那一團。
最後一格照舊跟原圖逐點相同（game.js 在 .shui-bleed 的 animationend 加 inked 拿掉遮罩）。時間在 style.css。
用法：python3 scripts/make-shui-mask.py index.html        （網站那份：python3 scripts/make-shui-mask.py <SteJoy>/tools/site/logo.html）
"""
import re, sys

# 子路徑的編號（照原檔 InkWild-Water-H.svg 浪那一條 path 的順序）：
# 0 浪身（左邊往下、沿底部往右）、1 浪身左下的小缺口、2 內捲、3 船（船底＋桅杆）、4 蜃（身＋頭＋內弧）、5–8 蜃頭上的眼與幾道白縫（挖空的）、9 浪頂的鉤
BODY, CREST, BOAT, SHEN = [0, 1, 2], [9], [3], [4]
T = 'translate(0.9898 12.8274) scale(0.187817)'   # 跟畫浪那一組的 transform 一樣（下面的座標都是遮罩的座標）
# 蜃身：中間那一長撇連同頭頂那一道弧（照點陣一欄一欄量的）：左邊在頸以下走蜃身與內弧之間那道白縫，
# 頭頂下面走那條白舌（x 112–139），白舌尖（139, 82.7）與頭頂缺口尖（141.3, 66.4）之間微微外凸地切開，再沿缺口往右到頂上那一層的尖（160, 70）
BAND = ('-5,40 170,40 163,72.5 160,72.7 158,72.2 156,71.4 155,71.0 153,70.1 151,69.0 150,68.5 148,67.8 146,67.2 144,66.8 142,66.4 141.3,66.4 '
        '142.6,70 143,74.5 142.2,79 139.2,82.7 138,82.75 136,82.9 134,83.15 132,83.45 130,83.8 128,84.2 126,84.65 124,85.2 122,85.8 120,86.5 '
        '118,86.1 116,86.7 114,87.5 112,88.3 110,89.3 108,90.4 104,92.8 100,95.6 96,98.8 92,102.6 88,107 84,112 80,118 76,127 72,150 70,200 -5,200')
SAIL = 'x="147" y="151" width="38" height="36.5"'   # 帆的範圍（這時船底、桅杆已經寫好，蜃頭還沒出來，這一塊裡沒有別的墨）
PEN = 'fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" filter="url(#shui-soft)"'
FULL = 'x="-10" y="20" width="250" height="225" fill="#fff"'

def stroke(cls, width, d):
    return f'<path class="shui-w {cls}" pathLength="1" stroke-width="{width}" d="{d}"/>'

def part(clip, strokes, fill):
    return f'<g clip-path="url(#{clip})"><g {PEN}>' + ''.join(strokes) + f'</g>{fill}</g>'

def build(subs):
    clip = lambda idx: ' '.join(subs[i] for i in idx)
    return ('<defs><filter id="shui-soft" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="1.4"/></filter>'
        f'<clipPath id="shui-cbody"><path transform="{T}" d="{clip(BODY)}"/></clipPath>'
        f'<clipPath id="shui-ccrest"><path transform="{T}" d="{clip(CREST)}"/></clipPath>'
        f'<clipPath id="shui-cboat"><path transform="{T}" d="{clip(BOAT)}"/></clipPath>'
        f'<clipPath id="shui-cshen"><path transform="{T}" d="{clip(SHEN)}"/></clipPath>'
        f'<clipPath id="shui-cband"><polygon points="{BAND}"/></clipPath>'
        '<mask id="shui-ink" maskUnits="userSpaceOnUse" x="0" y="20" width="240" height="225">'
        # ① 蜃身：中間那一長撇，從右上到左下（v0.9.51 使用者定）——從頂上那一層的尖起筆、沿頭頂那一道弧往左、過頸往左下撇到尾（蜃那一塊再用 BAND 切出來）
        '<g clip-path="url(#shui-cshen)">'
        + part('shui-cband', [stroke('shui-band', 32, 'M160.5 70.5C156 68 151 66 146 66C141 69 137 72 132 72C122 72 113 74 104 80'
                                                    'C92 88 80 98 66 109C54 118 42 121 32 126C22 132 15 144 8 159')],
               f'<rect class="shui-f shui-fband" {FULL}/>')
        + '</g>'
        # ② 浪頂：橫撇，先往右一橫、在鉤頭折下，再往左下撇出去
        + part('shui-ccrest', [stroke('shui-crest', 32, 'M64 47Q88 34 106 41Q115 50 104 60Q80 71 55 80Q35 88 21 101')],
               f'<rect class="shui-f shui-fcrest" {FULL}/>')
        # ③ 浪身：豎折，從浪尖往左下壓、到底再沿底部往右拖；內捲跟著帶一筆
        + part('shui-cbody', [stroke('shui-body', 84, 'M92 108C72 132 44 162 31 192C25 208 22 216 22 221C80 228 150 225 232 213'),
                              stroke('shui-body shui-curl', 34, 'M88 148C85 168 91 185 108 194C128 203 150 206 170 204')],
               f'<rect class="shui-f shui-fbody" {FULL}/>')
        # ④ 船底（由左往右）、⑤ 桅杆（從船底往上立）
        + part('shui-cboat', [stroke('shui-hull', 10, 'M131 187C146 191 160 193.5 176 192.5C188 191.5 197 188 207 183.5'),
                              stroke('shui-mast', 6, 'M187 189L174.5 146.5')],
               f'<rect class="shui-f shui-fboat" {FULL}/>')
        # ⑥ 帆：這一塊亮起來，帆自己沿桅杆升上去（style.css 的 shui-hoist）
        + f'<rect class="shui-sailm" {SAIL} fill="#fff"/>'
        # ⑦ 蜃頭：從頭頂那一道弧底下接著寫，往右下到顎，再沿頭的內側收回來、順著內弧往下（一個圈，眼睛跟著出來），收筆
        + part('shui-cshen', [stroke('shui-head', 40, 'M138 78C156 78 176 88 186 104C193 117 193 132 190 146C184 128 172 116 156 110'
                                                    'C138 104 118 100 102 110C90 118 82 132 80 150C79 160 81 166 84 172')],
               f'<rect class="shui-f shui-fhead" {FULL}/>')
        # 收尾：整塊鋪滿（每一塊都已經齊了，看不出變化；它的 animationend 就是拿掉遮罩的時候）
        + f'<rect class="shui-bleed" {FULL}/>'
        '</mask></defs>')

def main(path):
    s = open(path, encoding='utf-8').read()
    i = s.index('<svg id="title-logo"'); j = s.index('</svg>', i)
    svg = s[i:j]
    g = svg[svg.index('<g class="shui"'):]
    d = re.search(r'<path[^>]* d="([^"]*)"', g).group(1)
    subs = [x.strip() for x in re.split(r'(?=M)', d) if x.strip()]
    assert len(subs) == 10, len(subs)
    a, b = svg.index('<defs>'), svg.index('</defs>') + len('</defs>')
    svg2 = svg[:a] + build(subs) + svg[b:]
    open(path, 'w', encoding='utf-8').write(s[:i] + svg2 + s[j:])
    print(path, 'mask', len(svg[a:b]), '→', len(svg2) - len(svg) + (b - a))

if __name__ == '__main__':
    for p in sys.argv[1:]: main(p)

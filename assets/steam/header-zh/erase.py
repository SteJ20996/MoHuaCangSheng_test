# 頁首圖中文版（2026-12-13）第一步：把英文版頁首圖（store/header_capsule_920x430.png，使用者定稿）上的
# 「InkWild／墨畫蒼生」兩行字擦掉，標誌（浪與帆）不動，字底下的暗紋補回去。
#
# 暗紋是每 30 點一格的淡字（山、石、草……，比底色暗），字標後面還壓著一圈暗角。補法是整格搬：
# 被字蓋到的每一格，挑最近、整格乾淨（沒有標誌、字、燈光）的一格整個搬過來；暗角照兩處的底色比例縮放。
# 格線在 x、y 都是 30 的倍數（字落在每格的第 6–24 點），所以整格搬不會把兩個字拼成一個。
#
# 用法（在庫的根目錄）：python3 assets/steam/header-zh/erase.py [輸出檔]
#   預設寫到 assets/steam/header-zh/erased.png（中間產物，不收進庫）；接著跑同一個資料夾的 render.mjs。
import os, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'store', 'header_capsule_920x430.png')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'erased.png')

im = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float64)
H, W, _ = im.shape
L = im @ [0.299, 0.587, 0.114]

# 字標所在的框（英文版：InkWild 在 x 152–431、y 156–195，墨畫蒼生在 x 243–340、y 208–230；標誌在 x < 140，不動）
X0, X1, Y0, Y1 = 143, 452, 132, 248
P = 30                                   # 暗紋一格幾點

def dilate(m, n):
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(n))) > 0

M = np.zeros((H, W), bool)
M[Y0:Y1, X0:X1] = L[Y0:Y1, X0:X1] > 30   # 字（米色，比底亮得多）
M = dilate(M, 5)                          # 連反鋸齒的邊一起
M[:, :X0] = False
BR = dilate(L > 30, 7)                    # 所有亮的東西：標誌、字、燈光、魄
INBOX = np.zeros((H, W), bool); INBOX[Y0:Y1, X0:X1] = True
OTHER = BR & ~INBOX                       # 字以外的亮東西（標誌）

def blur(a, r):
    k = np.arange(-3 * r, 3 * r + 1); g = np.exp(-k * k / (2 * r * r)); g /= g.sum()
    p = np.pad(a, ((3 * r, 3 * r), (3 * r, 3 * r)), mode='edge')
    t = np.apply_along_axis(lambda v: np.convolve(v, g, 'valid'), 1, p)
    return np.apply_along_axis(lambda v: np.convolve(v, g, 'valid'), 0, t)

# 底色（含暗角）：把亮的東西排除後做大範圍的模糊
w = (~BR).astype(np.float64)
B = np.stack([blur(im[..., c] * w, 12) / np.maximum(blur(w, 12), 1e-6) for c in range(3)], -1)

out = im.copy()
def cell(i, j): return slice(j * P, min(H, (j + 1) * P)), slice(i * P, min(W, (i + 1) * P))
def clean(i, j):
    if i < 0 or j < 0 or (i + 1) * P > W or (j + 1) * P > H: return False
    sy, sx = cell(i, j); return not BR[sy, sx].any()
# 先找同一列（橫著走）的，再找上下列的
offs = sorted([(di, dj) for di in range(-6, 7) for dj in range(-4, 5) if (di, dj) != (0, 0)],
              key=lambda t: (abs(t[1]) * 1.6 + abs(t[0]), t))
used = {}
for j in range(H // P + 1):
    for i in range(W // P + 1):
        sy, sx = cell(i, j)
        if not M[sy, sx].any(): continue
        for di, dj in offs:                       # 同一格最多搬兩次，免得一排都是同一個字
            if clean(i + di, j + dj) and used.get((i + di, j + dj), 0) < 2: break
        used[(i + di, j + dj)] = used.get((i + di, j + dj), 0) + 1
        qy, qx = cell(i + di, j + dj)
        src = im[qy, qx] * B[sy, sx] / np.maximum(B[qy, qx], 1e-6)
        if OTHER[sy, sx].any():                   # 這一格有標誌：只補字的那幾點
            m = M[sy, sx]; out[sy, sx][m] = src[m]
        else:                                     # 整格搬
            out[sy, sx] = src
Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)).save(OUT)
print('寫好', OUT, '（補了', sum(used.values()), '格）')

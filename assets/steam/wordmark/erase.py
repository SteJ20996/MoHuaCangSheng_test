# 商店圖換字標（2026-12-13 使用者選乙：中文字標一律用霞鶩文楷粗，跟遊戲起始頁、品牌字標同一種字）第一步：擦字。
#
# 把各張圖上原本思源宋體的「墨畫蒼生」擦掉（做中文版頁首的 header 是把英文版頁首的整個字標擦掉）、底補回去，寫到 work/<名>.png，
# 第二步 render.mjs 在擦好的底上寫霞鶩文楷。底圖一律從 BASE_REV 那一版取（換字以前的原圖），
# 所以 store/、library/ 裡的圖被換掉以後，照樣重跑得出一樣的結果。
#
# 三種底：
#   grid  英文版頁首圖：深色底上每 30 點一格的淡字，字標後面壓著暗角。被字蓋到的格，挑最近、整格乾淨
#         （沒有標誌、字、燈光）的一格整格搬過來，暗角照兩處的底色比例縮放。格線在 30 的倍數上，整格搬不會拼出半個字。
#   light 淺色、平滑的底（雲霧與紙色，細紋很淡）：原圖的字四周有一圈淡淡的亮暈，只擦字會留下字影，
#         所以字往外長十點左右一起擦，洞裡從洞外的底平滑接過來（上下左右一起接；小封面字後面有條橫的亮海平線，
#         改成一行一行左右接），再補上跟附近一樣淡的細紋（亂數種子跟著名字走，每次一樣）。
#   alpha 透明底的遊戲庫標誌：框裡的字整個清成透明。
#
# 用法（在庫的根目錄）：python3 assets/steam/wordmark/erase.py [名…]（不給名就全做）
import io, os, subprocess, sys, zlib
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
WORK = os.path.join(HERE, 'work')
BASE_REV = 'bea28d1'        # 換字以前的最後一版（測試庫 main，PR #475 合併）

# 名：(底圖, 底的種類, 要擦的字所在的框 x0, y0, x1, y1, 選項)；框只圍住要換的那一行字，不碰標誌、InkWild 與別的字
JOBS = {
    'header':   ('assets/steam/store/header_capsule_920x430.png', 'grid', (143, 132, 452, 248), {}),
    'main_zh':  ('assets/steam/store/main_capsule_1232x706_zh.png', 'light', (305, 98, 628, 186), {'grow': (10, 8)}),
    'small':    ('assets/steam/store/small_capsule_462x174.png', 'light', (150, 96, 315, 139), {'fill': 'rows', 'grow': (10, 3)}),
    'vertical': ('assets/steam/store/vertical_capsule_748x896.png', 'light', (255, 172, 497, 236), {}),
    'libcap':   ('assets/steam/library/library_capsule_600x900.png', 'light', (200, 162, 404, 218), {}),
    'logo_zh':  ('assets/steam/library/library_logo_zh_1280.png', 'alpha', (560, 50, 1280, 245), {}),
    'logo_en':  ('assets/steam/library/library_logo_en_1280.png', 'alpha', (600, 170, 1050, 275), {}),
    # 2026-12-13 使用者說好：定稿的英文版頁首與輪播封面，底下那行小字也換（InkWild 與標誌不動）
    'header_en': ('assets/steam/store/header_capsule_920x430.png', 'grid', (236, 200, 350, 238), {}),
    # 小字壓在淡淡的遠山上：只擦字與字邊三點，字與字之間的山照原圖留著
    'main_en':  ('assets/steam/store/main_capsule_1232x706.png', 'light', (360, 190, 526, 240), {'grow': (3, 3)}),
    # 2026-12-28 大字標（big.mjs）：後台上傳時要確認標誌佔圖的三分之一以上，整個字標連標誌一起擦掉，重排成直疊的大字標
    'header_big':   ('assets/steam/store/header_capsule_920x430.png', 'grid', (30, 125, 460, 250), {}),
    'main_big':     ('assets/steam/store/main_capsule_1232x706.png', 'light', (55, 95, 680, 245), {'grow': (8, 8)}),
    'vertical_big': ('assets/steam/store/vertical_capsule_748x896.png', 'light', (40, 50, 715, 240), {}),
    'libcap_big':   ('assets/steam/library/library_capsule_600x900.png', 'light', (25, 55, 575, 222), {}),
}

def base(path):
    raw = subprocess.run(['git', '-C', ROOT, 'show', BASE_REV + ':' + path], check=True, capture_output=True).stdout
    return Image.open(io.BytesIO(raw))

def dilate(m, n):
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(n))) > 0

def grow_mask(m, gx, gy):
    """往左右各長 gx 點、上下各長 gy 點（長方形的筆刷，不繞到另一邊）"""
    out = m.copy()
    for dx in range(1, gx + 1):
        out[:, dx:] |= m[:, :-dx]; out[:, :-dx] |= m[:, dx:]
    m2 = out.copy()
    for dy in range(1, gy + 1):
        out[dy:, :] |= m2[:-dy, :]; out[:-dy, :] |= m2[dy:, :]
    return out

def blur(a, r):
    k = np.arange(-3 * r, 3 * r + 1); g = np.exp(-k * k / (2 * r * r)); g /= g.sum()
    p = np.pad(a, ((3 * r, 3 * r), (3 * r, 3 * r)), mode='edge')
    t = np.apply_along_axis(lambda v: np.convolve(v, g, 'valid'), 1, p)
    return np.apply_along_axis(lambda v: np.convolve(v, g, 'valid'), 0, t)

def luma(a):
    return a[..., :3] @ [0.299, 0.587, 0.114]

def erase_grid(im, box):
    im = np.asarray(im.convert('RGB')).astype(np.float64)
    H, W, _ = im.shape
    L = luma(im)
    X0, Y0, X1, Y1 = box
    P = 30                                   # 暗紋一格幾點
    M = np.zeros((H, W), bool)
    M[Y0:Y1, X0:X1] = L[Y0:Y1, X0:X1] > 30   # 字（米色，比底亮得多）
    M = dilate(M, 5)                          # 連反鋸齒的邊一起
    M[:, :X0] = False
    BR = dilate(L > 30, 7)                    # 所有亮的東西：標誌、字、燈光、魄
    INBOX = np.zeros((H, W), bool); INBOX[Y0:Y1, X0:X1] = True
    OTHER = BR & ~INBOX                       # 字以外的亮東西（標誌）
    w = (~BR).astype(np.float64)              # 底色（含暗角）：排除亮的東西，大範圍模糊
    B = np.stack([blur(im[..., c] * w, 12) / np.maximum(blur(w, 12), 1e-6) for c in range(3)], -1)
    out = im.copy()
    def cell(i, j): return slice(j * P, min(H, (j + 1) * P)), slice(i * P, min(W, (i + 1) * P))
    def clean(i, j):
        if i < 0 or j < 0 or (i + 1) * P > W or (j + 1) * P > H: return False
        sy, sx = cell(i, j); return not BR[sy, sx].any()
    offs = sorted([(di, dj) for di in range(-6, 7) for dj in range(-4, 5) if (di, dj) != (0, 0)],
                  key=lambda t: (abs(t[1]) * 1.6 + abs(t[0]), t))   # 先找同一列的，再找上下列的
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
    return Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8))

def erase_light(im, box, seed, fill='harmonic', grow=(10, 10)):
    """淺色平滑的底。原圖的字四周有一圈很淡的亮暈（亮 2–5 級，約十點寬），只擦字會留下淡淡的字影，
    所以連亮暈一起擦：字往外長 grow（橫、直）點都算要補的洞。洞裡用洞外的底補：
    harmonic＝上下左右一起平滑接過來（雲霧與紙色）；rows＝一行一行左右接（小封面字後面有一條橫的亮海平線，要保住）。
    最後補上跟附近一樣淡的細紋（亂數種子固定）。"""
    a = np.asarray(im.convert('RGB')).astype(np.float64)
    H, W, _ = a.shape
    x0, y0, x1, y1 = box
    gx, gy = grow
    pad = max(gx, gy) + 24
    X0, Y0, X1, Y1 = max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)
    sub = a[Y0:Y1, X0:X1]
    L = luma(sub)
    w0 = (L > np.percentile(L, 40) - 25).astype(np.float64)       # 大略的底色：只拿亮的點（底 170–220，墨 30–40）
    bg = blur(L * w0, 10) / np.maximum(blur(w0, 10), 1e-6)
    inbox = np.zeros(L.shape, bool); inbox[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] = True
    text = (L < bg - 8) & inbox
    hole = grow_mask(text, gx, gy)
    u = sub.copy()
    if fill == 'rows':
        for y in range(u.shape[0]):
            xs = np.where(hole[y])[0]
            if not len(xs): continue
            runs = np.split(xs, np.where(np.diff(xs) > 1)[0] + 1)
            for r in runs:
                l, rr = r[0] - 1, r[-1] + 1
                ys = slice(max(0, y - 1), y + 2)                    # 兩端各取上下三點、左右三點的平均，免得一行一行跳
                lv = sub[ys, max(0, l - 2):l + 1].reshape(-1, 3).mean(0)
                rv = sub[ys, rr:rr + 3].reshape(-1, 3).mean(0)
                t = (r - l)[:, None] / (rr - l)
                u[y, r] = lv * (1 - t) + rv * t
    else:
        w = (~hole).astype(np.float64)                             # 先用洞外的點加權抹一個起點，再反覆取上下左右的平均
        est = np.stack([blur(sub[..., c] * w, 12) for c in range(3)], -1) / np.maximum(blur(w, 12), 1e-6)[..., None]
        u[hole] = est[hole]
        for it in range(6000):
            nb = (np.roll(u, 1, 0) + np.roll(u, -1, 0) + np.roll(u, 1, 1) + np.roll(u, -1, 1)) / 4
            d = np.abs(nb[hole] - u[hole]).max()
            u[hole] = nb[hole]
            if d < 0.002: break
    hp = sub - np.stack([blur(sub[..., c], 1) for c in range(3)], -1)   # 細紋：量洞外附近的底
    ring = dilate(hole, 25) & ~dilate(hole, 3) & (L > bg - 8)
    sd = 1.4826 * np.median(np.abs(hp[ring] - np.median(hp[ring], 0)), 0) if ring.any() else np.zeros(3)   # 用中位數量，不被山、字的邊拉高
    n = np.random.default_rng(seed).normal(0, 1, L.shape)
    n = n - blur(n, 1)
    n /= max(n.std(), 1e-6)
    patch = u + n[..., None] * sd[None, None, :]
    out = a.copy()
    out[Y0:Y1, X0:X1][hole] = patch[hole]
    return Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)), int(hole.sum())

def erase_alpha(im, box):
    a = np.array(im.convert('RGBA'))
    x0, y0, x1, y1 = box
    n = int((a[y0:y1, x0:x1, 3] > 0).sum())
    a[y0:y1, x0:x1, 3] = 0
    return Image.fromarray(a), n

if __name__ == '__main__':
    os.makedirs(WORK, exist_ok=True)
    names = sys.argv[1:] or list(JOBS)
    for name in names:
        src, kind, box, opt = JOBS[name]
        im = base(src)
        if kind == 'grid':
            out, msg = erase_grid(im, box), ''
        elif kind == 'light':
            out, n = erase_light(im, box, seed=zlib.crc32(name.encode()), **opt)   # 種子跟著名字走，單做一張也一樣
            msg = '，補了 %d 點' % n
        else:
            out, n = erase_alpha(im, box)
            msg = '，清掉 %d 點' % n
        dst = os.path.join(WORK, name + '.png')
        out.save(dst)
        print('寫好', os.path.relpath(dst, ROOT), '（' + kind + msg + '）')

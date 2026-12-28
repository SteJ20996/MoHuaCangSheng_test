# 遊戲庫標誌的米白版：疊在 Library Hero 的海面上用（深色那版在暗的海面上看不清楚）。
# 讀 library_logo_*_1280.png（透明底、墨色＋紅帆），墨色換成米白、紅帆提亮一點、背後加一圈柔的暗影，寬照舊 1280。
# 用法：python3 assets/steam/wordmark/light-logo.py   → ../library/library_logo_*_light_1280.png
import os
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.join(HERE, '..', 'library')
CREAM, SAIL, SHADE = (246, 238, 219), (206, 62, 45), (16, 15, 14)
W, PAD = 1280, 40          # 四邊留給暗影的寬
for k in ('en', 'zh', 'zh-Hans'):
    a = np.array(Image.open(os.path.join(LIB, f'library_logo_{k}_1280.png')).convert('RGBA')).astype(float)
    red = np.clip((a[..., 0] - a[..., 1] - 20) / 90, 0, 1)[..., None]      # 紅帆與墨色交界照比例混，不留硬邊
    a[..., :3] = np.array(SAIL) * red + np.array(CREAM) * (1 - red)
    logo = Image.fromarray(a.round().astype('uint8'), 'RGBA')
    logo = logo.crop(logo.getchannel('A').getbbox())
    w = W - 2 * PAD
    logo = logo.resize((w, round(logo.height * w / logo.width)), Image.LANCZOS)
    size = (W, logo.height + 2 * PAD)
    alpha = Image.new('L', size, 0)
    alpha.paste(logo.getchannel('A'), (PAD, PAD))
    soft = np.array(alpha.filter(ImageFilter.GaussianBlur(12))).astype(float) * 1.15
    tight = np.array(alpha.filter(ImageFilter.GaussianBlur(3))).astype(float) * 0.55
    sh = Image.fromarray(np.clip(np.maximum(soft, tight), 0, 215).astype('uint8'), 'L')
    out = Image.new('RGBA', size, SHADE + (0,))
    out.putalpha(sh)
    out.alpha_composite(logo, (PAD, PAD))
    p = os.path.join(LIB, f'library_logo_{k}_light_1280.png')
    out.save(p, optimize=True)
    edge = np.array(out.getchannel('A'))
    print(os.path.basename(p), out.size, '四邊最濃', max(edge[0].max(), edge[-1].max(), edge[:, 0].max(), edge[:, -1].max()))

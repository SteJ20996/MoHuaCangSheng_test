# python3 sheet.py <批次資料夾> <標題> <說明.json> — 產出審閱用的樣張頁 <批次>-sheet.html
import json, sys, os
from PIL import Image
d, title, fxf = sys.argv[1], sys.argv[2], sys.argv[3]
L = json.load(open(f'{d}/list.json', encoding='utf8')); fx = json.load(open(fxf, encoding='utf8'))
os.makedirs(f'{d}/s64', exist_ok=True)
for a in L:
  for suf in ['', '_locked']:
    Image.open(f'{d}/{a["id"]}{suf}.png').convert('RGB').resize((64, 64), Image.LANCZOS).save(f'{d}/s64/{a["id"]}{suf}.png')
h = ['<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="file:///home/user/shanhaiyouxing_test/desktop/node_modules/@fontsource/lxgw-wenkai-tc/700.css"><link rel="stylesheet" href="file:///home/user/shanhaiyouxing_test/desktop/node_modules/@fontsource/lxgw-wenkai-tc/400.css">',
 '<style>body{margin:0;padding:22px 26px;background:#e9e1cf;font-family:"LXGW WenKai TC";color:#1c1a17;width:1240px}h1{font-size:24px;margin:0 0 4px}.lead{font-size:14px;color:#5a5048;margin:0 0 14px;line-height:1.6}',
 '.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px 22px}.it{display:grid;grid-template-columns:200px 1fr;gap:12px;background:rgba(255,255,255,.35);padding:10px;border-radius:6px}',
 '.it>img{width:200px;height:200px;display:block}.t b{font-size:19px}.t code{font-size:11px;color:#8a7f74;margin-left:6px}.t .d{font-size:12.5px;color:#5a5048;margin:2px 0 6px}.t .fx{font-size:13.5px;line-height:1.55;margin-bottom:8px}',
 '.sm{display:flex;gap:8px;align-items:flex-end;background:#1b2838;padding:8px;border-radius:4px;width:max-content}.sm img{display:block}.sm span{color:#c6d4df;font-size:10px;margin-right:2px}.lock{width:96px;height:96px}</style>',
 f'<h1>{title}</h1><div class="lead">同第一批：沒拿到的只鉤出字的輪廓；拿到的填墨，加這個字自己的樣子。每枚右下是沒拿到的樣子、Steam 實際的 64 點與 32 點。</div><div class="grid">']
for a in L:
  i = a['id']
  h.append(f'<div class="it"><img src="{d}/{i}.png"><div class="t"><b>{a["name"]}</b><code>{i}</code><div class="d">{a["desc"]}</div><div class="fx">{fx[i]}</div>'
           f'<div class="sm"><img class="lock" src="{d}/{i}_locked.png"><span>64</span><img src="{d}/s64/{i}.png" width="64" height="64"><span>32</span><img src="{d}/s64/{i}.png" width="32" height="32"></div></div></div>')
h.append('</div>')
open(f'{d}-sheet.html', 'w', encoding='utf8').write(''.join(h))

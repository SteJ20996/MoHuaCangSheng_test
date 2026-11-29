#!/usr/bin/env python3
# 紙背聲景試聽頁（v0.10.75）：把 src/amb.js 與 ch2/amb.js（v0.10.76 從這裡的 scenes.js 搬過去）塞進 page.tpl.html 的 /*AMBIENCE*/，寫成 dist/ambience-ch2.html（發佈到 Artifact）
import pathlib
here = pathlib.Path(__file__).resolve().parent
root = here.parent.parent
tpl = (here / 'page.tpl.html').read_text(encoding='utf-8')
code = (root / 'src' / 'amb.js').read_text(encoding='utf-8') + '\n' + (root / 'ch2' / 'amb.js').read_text(encoding='utf-8')
assert tpl.count('/*AMBIENCE*/') == 1
out = root / 'dist' / 'ambience-ch2.html'
out.parent.mkdir(exist_ok=True)
out.write_text(tpl.replace('/*AMBIENCE*/', code), encoding='utf-8')
print('wrote', out, out.stat().st_size, 'bytes')

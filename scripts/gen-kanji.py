#!/usr/bin/env python3
"""日文介面的名字用漢字：把遊戲裡用到的繁體字轉成日本的新字體（v0.9.93）。

用 OpenCC 的 t2jp（要 `pip install opencc`，不是 opencc-python-reimplemented），
只收遊戲原始碼裡出現過、一字對一字、而且跟繁體不同的字，寫進 src/en.js 的 JA_KANJI。
加了很多新字時重跑：python3 scripts/gen-kanji.py
"""
import glob, re, opencc
c = opencc.OpenCC('t2jp')
SKIP = set('彎勻龍')   # 彎→弯、勻→匀是中文簡化字的寫法；龍日文照用（青龍）
chars = set()
for f in glob.glob('src/*.js') + ['index.html']:
    if f.endswith(('hans.js', 'stars.js', 'ach-glyphs.js')): continue
    chars |= set(re.findall(r'[㐀-鿿]', open(f, encoding='utf-8').read()))
pairs = ''.join(a + b for a in sorted(chars) if a not in SKIP for b in [c.convert(a)] if b != a and len(b) == 1)
p = 'src/en.js'; s = open(p, encoding='utf-8').read()
s2 = re.sub(r"const JA_KANJI = '[^']*';", "const JA_KANJI = '" + pairs + "';", s)
if s2 == s and "const JA_KANJI = '" + pairs + "';" not in s: raise SystemExit('src/en.js 找不到 JA_KANJI')
open(p, 'w', encoding='utf-8').write(s2); print(len(pairs) // 2, '字')

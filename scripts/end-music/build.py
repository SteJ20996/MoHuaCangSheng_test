#!/usr/bin/env python3
# 結局音樂試聽頁（2026-11-29，DAILY〈二百三十一〉）：src/sfx.js（遊戲原有的提示聲）、src/fightmusic.js（樂器）、這裡的 scores.js（三段曲子）塞進 page.tpl.html 的 /*SCRIPTS*/，
# capture.cjs 錄好的三段畫面（mp4）塞進 /*VIDEOS*/，寫成 dist/end-music.html（發佈到 Artifact）。
# python3 scripts/end-music/build.py 錄好的畫面所在的資料夾（裡頭要有 fan.mp4、duan.mp4、tou.mp4）
import base64, json, pathlib, sys
here = pathlib.Path(__file__).resolve().parent
root = here.parent.parent
vdir = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')
tpl = (here / 'page.tpl.html').read_text(encoding='utf-8')
code = '\n'.join((root / p).read_text(encoding='utf-8') for p in ['src/sfx.js', 'src/fightmusic.js', 'ch2/rope.js', 'scripts/end-music/scores.js'])
vids = {k: 'data:video/mp4;base64,' + base64.b64encode((vdir / (k + '.mp4')).read_bytes()).decode() for k in ['fan', 'duan', 'tou']}
assert tpl.count('/*SCRIPTS*/') == 1 and tpl.count('/*VIDEOS*/') == 1
out = root / 'dist' / 'end-music.html'
out.parent.mkdir(exist_ok=True)
out.write_text(tpl.replace('/*SCRIPTS*/', code.replace('</script', '<\\/script')).replace('/*VIDEOS*/', json.dumps(vids)), encoding='utf-8')
print('wrote', out, out.stat().st_size, 'bytes')

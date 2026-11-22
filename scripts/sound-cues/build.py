# 把 src/sfx.js、src/amb.js 與這裡的 cues.js 填進 page.tpl.html，產出試聽頁（python3 build.py 輸出路徑）
import sys, pathlib
here = pathlib.Path(__file__).resolve().parent; root = here.parent.parent
t = (here / 'page.tpl.html').read_text(encoding='utf8')
for k, f in (('/*SFX*/', root / 'src/sfx.js'), ('/*AMB*/', root / 'src/amb.js'), ('/*CUES*/', here / 'cues.js')):
    t = t.replace(k, f.read_text(encoding='utf8').replace('</script>', '<\\/script>'))
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else here / 'page.html'); out.write_text(t, encoding='utf8'); print(out, len(t.encode('utf8')))

# 把 src/sfx.js、src/amb.js 填進 page.tpl.html，產出試聽頁（python3 build.py 輸出路徑）
# v0.9.123 起提示聲在 src/sfx.js 的 SFX.cue、遠洋在 src/amb.js 的 SCENES，這裡不再另有 cues.js
import sys, pathlib
here = pathlib.Path(__file__).resolve().parent; root = here.parent.parent
t = (here / 'page.tpl.html').read_text(encoding='utf8')
SHIM = "window.CUES = Object.assign({}, SFX.cue, { OPEN_SEA: AMB.SCENES.find(s => s.id === 'opensea') });"
for k, f in (('/*SFX*/', root / 'src/sfx.js'), ('/*AMB*/', root / 'src/amb.js')):
    t = t.replace(k, f.read_text(encoding='utf8').replace('</script>', '<\\/script>'))
t = t.replace('/*CUES*/', SHIM)
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else here / 'page.html'); out.write_text(t, encoding='utf8'); print(out, len(t.encode('utf8')))

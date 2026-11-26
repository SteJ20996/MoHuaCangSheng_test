# 把 ch2/murmur.js（v0.10.43 起在遊戲裡）填進 page.tpl.html，產出試聽頁（python3 build.py 輸出路徑）
import sys, pathlib
here = pathlib.Path(__file__).resolve().parent
t = (here / 'page.tpl.html').read_text(encoding='utf8')
t = t.replace('/*MURMUR*/', (here.parent.parent / 'ch2' / 'murmur.js').read_text(encoding='utf8').replace('</script>', '<\\/script>'))
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else here / 'page.html'); out.write_text(t, encoding='utf8'); print(out, len(t.encode('utf8')))

#!/usr/bin/env python3
"""把遊戲打包成一個單文件 HTML（樣式與腳本全部內聯），便於發佈為 claude.ai Artifact 或單文件分發。

    python3 scripts/build-single.py            # 輸出 dist/xieyi.html（無 doctype/html/body 外殼，Artifact 發佈時會自動包一層）
    python3 scripts/build-single.py --page     # 輸出 dist/index.html（完整頁面，可直接雙擊打開）
    python3 scripts/build-single.py --demo     # 輸出 dist/xieyi-demo.html：試玩版（v0.9.38；server.js 換成試玩服，只有本島、到魄來的頭一夜過完，v0.9.73 起照難度）

v0.10.8 第二章另放一塊（Steam 上是 DLC 的 depot，docs/DAILY.md〈一百六十〉）：平常那一次另外寫
    dist/xieyi-base.html   本體：ch2/ 的腳本換成一小段載入（殼說有第二章才載），給桌面版
    dist/ch2/ch2.js        第二章：ch2/ 的腳本照 index.html 的順序接成一份
網頁版（Artifact）照舊發佈 dist/xieyi.html（第二章整份內嵌，正式服新連結由遊戲自己擋在第一段）；試玩版不帶第二章。
"""
import re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text(encoding='utf-8')
css = (root / 'style.css').read_text(encoding='utf-8')
head = html[html.index('<head>') + 6: html.index('</head>')]
body = html[html.index('<body>') + 6: html.index('</body>')]

font_links = '\n'.join(l.strip() for l in head.splitlines() if 'fonts.g' in l)
DEMO = '--demo' in sys.argv
DEMO_SKIP = ['src/fightmusic.js']   # v0.10.58 試玩版不帶的檔（試玩沒有大魔王，戰鬥音樂用不到；game.js 沒有它照遊戲時間數拍）
DEMO_SERVER = "// 試玩版（v0.9.38，build-single.py --demo 換上的）：只有本島，玩到魄來的頭一夜過完（v0.9.73 照難度：逍遙十八、初履十五、人間十二、宗師九夜）；沒有測試格。\nwindow.XIEYI_SERVER = { name: '試玩', test: [], demo: {} };"
def script(m):
    src = DEMO_SERVER if DEMO and m.group(1) == 'src/server.js' else (root / m.group(1)).read_text(encoding='utf-8')
    return ('<script data-src="' + m.group(1) + '">\n' if DEMO else '<script>\n') + src + '\n</script>'   # v0.9.135：試玩時標上檔名，scripts/demo/build.mjs 照檔名剪
SCRIPT = r'<script src="([^"]+)"></script>'
CH2 = [s for s in re.findall(SCRIPT, body) if s.startswith('ch2/')]
# v0.10.8：本體那一份，ch2/ 的第一個腳本換成載入，其餘拿掉；殼（desktop/preload.js 的 XIEYI_DLC）給得出第二章的程式才載，讀頁時同步寫進去
CH2_LOADER = ("<script>\n// v0.10.8 第二章另放（Steam 上是 DLC）：殼給得出 ch2 的程式才載進來；沒有就照舊只有地上\n"
              "(function () { var D = window.XIEYI_DLC, src = D && D.code ? D.code('ch2') : ''; if (!src) return; var s = document.createElement('script'); s.text = src; (document.head || document.documentElement).appendChild(s); })();\n</script>")   # v0.10.8 自查：DOM 插入的 script 插進去就同步執行，不經 HTML 解析
def base_script(m):
    if not m.group(1).startswith('ch2/'): return script(m)
    return CH2_LOADER if m.group(1) == CH2[0] else ''
base_body = re.sub(SCRIPT, base_script, body) if CH2 else None
body = re.sub(SCRIPT, (lambda m: '' if m.group(1).startswith('ch2/') or m.group(1) in DEMO_SKIP else script(m)) if DEMO else script, body)   # 試玩版不帶第二章（v0.10.8）、不帶戰鬥音樂（v0.10.58，試玩沒有大魔王）
# v0.8.10：測試服的單檔，標題後面加「測試服」，Artifact 的畫廊裡分得出來（正式服照舊只寫遊戲名；v0.9.37 從山海有形改名墨畫蒼生）
srv = root / 'src' / 'server.js'
m = re.search(r"XIEYI_SERVER\s*=\s*\{\s*name:\s*'([^']*)'", srv.read_text(encoding='utf-8')) if srv.exists() else None
title = '墨畫蒼生' + (' · 試玩' if DEMO else ' · ' + m.group(1) if m and m.group(1) and m.group(1) != '正式服' else '')
def frag_of(b): return ('<title>' + title + '</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n' + font_links +
            '\n<style>\n' + css + '\n</style>\n' + b.strip() + '\n')
fragment = frag_of(body)

out_dir = root / 'dist'; out_dir.mkdir(exist_ok=True)
if '--page' in sys.argv:
    page = ('<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
            '<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}'
            'body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style>\n'
            '</head>\n<body>\n' + fragment + '</body>\n</html>\n')
    (out_dir / 'index.html').write_text(page, encoding='utf-8'); print('wrote dist/index.html', len(page), 'bytes')
elif DEMO:   # v0.9.135：試玩單獨打包——先寫未剪的 xieyi-demo.raw.html，再由 scripts/demo/build.mjs 剪成只有試玩的東西（剪不乾淨就停下、不寫 xieyi-demo.html）
    import subprocess
    raw = out_dir / 'xieyi-demo.raw.html'; raw.write_text(fragment, encoding='utf-8'); out = out_dir / 'xieyi-demo.html'
    if out.exists(): out.unlink()
    r = subprocess.run(['node', str(root / 'scripts' / 'demo' / 'build.mjs'), str(raw), str(out)])
    if r.returncode != 0: sys.exit('試玩打包失敗：見上面 scripts/demo/build.mjs 的訊息')
    print('wrote dist/xieyi-demo.html', out.stat().st_size, 'bytes')
else:
    (out_dir / 'xieyi.html').write_text(fragment, encoding='utf-8'); print('wrote dist/xieyi.html', len(fragment), 'bytes')
    if base_body is not None:   # v0.10.8 本體與第二章兩塊（給桌面版；Steam 上第二章是 DLC 的 depot）
        base = frag_of(base_body); (out_dir / 'xieyi-base.html').write_text(base, encoding='utf-8')
        (out_dir / 'ch2').mkdir(exist_ok=True)
        code = ''.join('// ---- ' + f + ' ----\n' + (root / f).read_text(encoding='utf-8') + '\n' for f in CH2)
        (out_dir / 'ch2' / 'ch2.js').write_text(code, encoding='utf-8')
        print('wrote dist/xieyi-base.html', len(base), 'bytes; dist/ch2/ch2.js', len(code), 'bytes (' + ', '.join(CH2) + ')')

// 把單檔遊戲 dist/xieyi.html 複製成殼要載的 app/index.html（先在專案根目錄跑 python3 scripts/build-single.py），字型抄進 app/fonts（v0.9.43）
// dist/xieyi.html 是給 Artifact 的片段，沒有 doctype 與 <meta charset>（發佈時才包一層）；殼直接開本機檔案，沒宣告編碼的話
// Chromium 只能用猜的，v0.8.3 起猜成了俄文的編碼、中文全成亂碼。所以這裡包成完整的頁面，明寫 UTF-8（v0.8.5 修）
//
//   node copy-game.mjs                  # 平常：dist/xieyi.html（哪一服都行，CI 的桌面冒煙測試用這個）
//   node copy-game.mjs --demo           # 試玩：dist/xieyi-demo.html（build-single.py --demo 產的）
//   node copy-game.mjs --steam [--demo] # 要上 Steam 的那一份（v0.9.39 使用者定：能上線的只有試玩版與正式版，測試服不能給到 Steam）
//
// --steam 的三道關：這個庫的 src/server.js 要是正式服、沒有測試格（測試庫一律不給打，連試玩也不行：測試庫的程式還沒上線）；
// 包進去的那一份也要是正式服（或 --demo 時是試玩服）、沒有測試格。不合就停下、不寫 app/index.html。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), DEMO = args.includes('--demo'), STEAM = args.includes('--steam');
// v0.10.8 第二章另放（Steam 上是 DLC 的 depot，docs/DAILY.md〈一百六十〉）：正式版（與測試服的桌面版）用不帶第二章的本體 dist/xieyi-base.html，
// dist/ch2/ch2.js 抄成 app/ch2/ch2.js（pack.mjs 把它放到 asar 外的 resources/ch2/，就是那個 depot）；殼給得出它，頁面才載第二章。試玩版沒有第二章
const BASE = !DEMO && fs.existsSync(path.join(here, '..', 'dist', 'xieyi-base.html')) && fs.existsSync(path.join(here, '..', 'dist', 'ch2', 'ch2.js'));
const file = DEMO ? 'xieyi-demo.html' : BASE ? 'xieyi-base.html' : 'xieyi.html';
const src = path.join(here, '..', 'dist', file);
if (!fs.existsSync(src)) { console.error('找不到 dist/' + file + '：先在專案根目錄跑 python3 scripts/build-single.py' + (DEMO ? ' --demo' : '')); process.exit(1); }
const frag = fs.readFileSync(src, 'utf8');

// 讀 window.XIEYI_SERVER = { name: '…', test: […] … }：只認名字與測試格，夠判斷是哪一服
function serverOf(text) {
  const m = /XIEYI_SERVER\s*=\s*\{\s*name:\s*'([^']*)'\s*,\s*test:\s*\[([^\]]*)\]/.exec(text || '');
  return m ? { name: m[1], test: m[2].split(',').map(s => s.trim()).filter(Boolean), demo: /demo:\s*\{/.test(text.slice(m.index, m.index + 200)) } : null;
}
if (STEAM) {
  const stop = (why) => { console.error('不打 Steam 的版本：' + why + '\n能上 Steam 的只有正式版與試玩版，要在正式庫（src/server.js 是正式服、沒有測試格）打。'); process.exit(2); };
  const repoFile = path.join(here, '..', 'src', 'server.js');
  const repo = serverOf(fs.existsSync(repoFile) ? fs.readFileSync(repoFile, 'utf8') : '');
  if (!repo) stop('讀不到這個庫的 src/server.js。');
  if (repo.name !== '正式服' || repo.test.length) stop('這個庫是「' + repo.name + '」' + (repo.test.length ? '（測試格 ' + repo.test.join('、') + '）' : '') + '，不是正式庫。');
  const built = serverOf(frag);
  if (!built) stop('dist/' + file + ' 裡找不到 XIEYI_SERVER。');
  if (built.test.length) stop('dist/' + file + ' 帶著測試格（' + built.test.join('、') + '）。');
  if (DEMO ? (built.name !== '試玩' || !built.demo) : (built.name !== '正式服' || built.demo)) stop('dist/' + file + ' 是「' + built.name + '」，不是' + (DEMO ? '試玩版' : '正式版') + '。');
}

// v0.9.43 字型跟著打包：網頁版從 Google Fonts 載霞鶩文楷與思源宋體（Noto Serif），桌面版沒網路就只剩系統字型。
// 這裡把 Fontsource 的套件（npm 的 devDependencies，就是 Google Fonts 切好的 woff2，原檔不改）抄進 app/fonts，
// 照它的 CSS 寫一份本機的 fonts.css（unicode-range 分片，用到哪片才載哪片），頁面裡的 Google Fonts 連結換成它。
// 字型都是 SIL OFL 1.1，授權全文跟著抄（app/fonts/*-LICENSE.txt）。粗細照網頁版：霞鶩文楷 400，思源宋體 400、700；
// 簡體的思源宋體 SC 也帶著（src/i18n.js 的 loadScFont() 看到本機字型就不去網路載）。
const FONTS = [['lxgw-wenkai-tc', [400]], ['noto-serif-tc', [400, 700]], ['noto-serif-sc', [400, 700]]];
function packFonts() {
  const out = path.join(here, 'app', 'fonts');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  let css = '/* 《墨畫蒼生》桌面版的字型（v0.9.43）：Fontsource 套件裡 Google Fonts 的 woff2 分片，原檔未改；SIL OFL 1.1，授權全文在同一資料夾 */\n';
  let files = 0, bytes = 0;
  for (const [pkg, weights] of FONTS) {
    const dir = path.join(here, 'node_modules', '@fontsource', pkg);
    if (!fs.existsSync(dir)) { console.error('缺字型套件 @fontsource/' + pkg + '：先在 desktop/ 跑 npm ci'); process.exit(1); }
    fs.copyFileSync(path.join(dir, 'LICENSE'), path.join(out, pkg + '-LICENSE.txt'));
    for (const w of weights) {
      const one = fs.readFileSync(path.join(dir, w + '.css'), 'utf8')
        .replace(/src:\s*url\(\.\/files\/([^)]+\.woff2)\)\s*format\('woff2'\)(?:\s*,\s*url\([^)]*\)\s*format\('woff'\))?/g, (m, f) => {
          fs.copyFileSync(path.join(dir, 'files', f), path.join(out, f));
          files++; bytes += fs.statSync(path.join(out, f)).size;
          return "src: url(" + f + ") format('woff2')";
        });
      if (/\.\/files\//.test(one)) { console.error('@fontsource/' + pkg + ' 的 ' + w + '.css 有沒認得的寫法，字型沒抄齊'); process.exit(1); }
      css += one;
    }
  }
  fs.writeFileSync(path.join(out, 'fonts.css'), css, 'utf8');
  return { files, bytes };
}
const LOCAL_FONTS = '<link rel="stylesheet" href="fonts/fonts.css" data-local-fonts>';
const body = frag.replace(/<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\s*/g, '');
if (/<link[^>]*fonts\.(googleapis|gstatic)/.test(body)) { console.error('頁面裡還有 Google Fonts 的連結沒換掉'); process.exit(1); }
const page = /^\s*<!doctype/i.test(body) ? body.replace(/<\/head>/i, LOCAL_FONTS + '\n</head>')
  : '<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' + LOCAL_FONTS + '\n</head>\n<body>\n' + body + '</body>\n</html>\n';
fs.mkdirSync(path.join(here, 'app'), { recursive: true });
const ft = packFonts();
fs.writeFileSync(path.join(here, 'app', 'index.html'), page, 'utf8');
fs.rmSync(path.join(here, 'app', 'ch2'), { recursive: true, force: true });   // v0.10.8：上一次打的第二章先清掉（試玩版不帶）
if (BASE) { fs.mkdirSync(path.join(here, 'app', 'ch2'), { recursive: true }); fs.copyFileSync(path.join(here, '..', 'dist', 'ch2', 'ch2.js'), path.join(here, 'app', 'ch2', 'ch2.js')); console.log('app/ch2/ch2.js ← dist/ch2/ch2.js（第二章，' + fs.statSync(path.join(here, 'app', 'ch2', 'ch2.js')).size + ' 位元組；Steam 上是 DLC 的 depot）'); }
console.log('app/index.html ← dist/' + file + '（' + Buffer.byteLength(page) + ' 位元組，包成完整頁面、明寫 UTF-8' + (STEAM ? '；查過：' + (DEMO ? '試玩版' : '正式版') + '、沒有測試格，可以上 Steam' : '') + '）');
console.log('app/fonts ← 字型 ' + ft.files + ' 個分片，' + (ft.bytes / 1048576).toFixed(1) + ' MB（霞鶩文楷 TC、思源宋體 TC／SC），頁面不再連 Google Fonts');

// 把單檔遊戲 dist/xieyi.html 複製成殼要載的 app/index.html（先在專案根目錄跑 python3 scripts/build-single.py）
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
const file = DEMO ? 'xieyi-demo.html' : 'xieyi.html';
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

const page = /^\s*<!doctype/i.test(frag) ? frag
  : '<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n</head>\n<body>\n' + frag + '</body>\n</html>\n';
fs.mkdirSync(path.join(here, 'app'), { recursive: true });
fs.writeFileSync(path.join(here, 'app', 'index.html'), page, 'utf8');
console.log('app/index.html ← dist/' + file + '（' + Buffer.byteLength(page) + ' 位元組，包成完整頁面、明寫 UTF-8' + (STEAM ? '；查過：' + (DEMO ? '試玩版' : '正式版') + '、沒有測試格，可以上 Steam' : '') + '）');

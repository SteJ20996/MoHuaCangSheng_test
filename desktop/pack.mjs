// 打包桌面版（v0.9.43 起取代 package.json 裡一長串 electron-packager 指令）
//   node pack.mjs win|linux [--steam] [--demo]
// 兩件事是這一版加的（使用者定）：
//   1. 執行檔叫 InkWild（InkWild.exe、資料夾 InkWild-win32-x64）。存檔資料夾照舊固定 xieyi-shanhai（main.js），舊存檔讀得到。
//   2. exe 的版本號照遊戲的 GAME_VER（src/game.js）：v0.9.43 → FileVersion／ProductVersion 0.9.43。原本跟著 package.json 的 version，
//      一直停在 0.26.0；現在不用另外記得改，package.json 的 version 不再拿來當 exe 的版本。
// 先跑 copy-game.mjs（同樣的參數）：--steam 擋測試服、--demo 用試玩版，字型抄進 app/fonts。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { packager } from '@electron/packager';
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const platform = { win: 'win32', linux: 'linux' }[args[0]];
if (!platform) { console.error('用法：node pack.mjs win|linux [--steam] [--demo]'); process.exit(1); }
const STEAM = args.includes('--steam'), DEMO = args.includes('--demo');

const m = /GAME_VER\s*=\s*'v(\d+\.\d+\.\d+)'/.exec(fs.readFileSync(path.join(here, '..', 'src', 'game.js'), 'utf8'));
if (!m) { console.error('src/game.js 裡找不到 GAME_VER'); process.exit(1); }
const ver = m[1];

try { execFileSync(process.execPath, [path.join(here, 'copy-game.mjs'), ...args.slice(1)], { stdio: 'inherit' }); }
catch (e) { process.exit(e.status || 1); }   // copy-game 不給打（例如測試庫打 Steam 版是 2）就停在這裡

const out = path.join(here, 'out', STEAM ? (DEMO ? 'steam-demo' : 'steam') : '');
const paths = await packager({
  dir: here, name: 'InkWild', platform, arch: 'x64', out, overwrite: true, asar: true,
  appVersion: ver, buildVersion: ver, appCopyright: 'Copyright © 2026 SteJoy',
  ...(platform === 'win32' ? { icon: path.join(here, 'icon.ico') } : {}),
  ignore: [/^\/out(\/|$)/, /^\/node_modules(\/|$)/, /^\/smoke/, /^\/README/, /^\/copy-game/, /^\/pack\.mjs/, /^\/\.gitignore/]
});
console.log('打好了：' + paths.join('、') + '（InkWild ' + ver + (STEAM ? (DEMO ? '，Steam 試玩版' : '，Steam 正式版') : '') + '）');

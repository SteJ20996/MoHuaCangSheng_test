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

const STEAM_MODS = /^\/node_modules(\/(steamworks\.js|koffi)(\/.*)?)?$/;   // 打包時要留下的套件（連 node_modules 這一層本身）
// v0.9.209 兩個套件裝進來了（接手清單 B4）：只帶這個平台要的原生檔。koffi 2.16.4 帶了十八個平台（26 MB）、steamworks.js 三個平台，
// 都只會載入自己那一份（koffi 的 index.js 照 platform_arch 挑、steamworks.js 照 platform 挑）；另外原始碼、安裝時才用的、文件、連結用的 .lib 也不帶
const NATIVE = platform === 'win32' ? { sw: 'win64', kf: 'win32_x64' } : { sw: 'linux64', kf: 'linux_x64' };
const otherNative = (p) => {
  let m = /^\/node_modules\/steamworks\.js\/dist\/([^/]+)(\/|$)/.exec(p); if (m && m[1] !== NATIVE.sw) return true;
  if (/^\/node_modules\/steamworks\.js\/dist\/[^/]+\/[^/]+\.lib$/.test(p)) return true;
  m = /^\/node_modules\/koffi\/build\/koffi\/([^/]+)(\/|$)/.exec(p); if (m && m[1] !== NATIVE.kf) return true;
  return /^\/node_modules\/koffi\/(src|vendor|doc)(\/|$)/.test(p);
};
const out = path.join(here, 'out', STEAM ? (DEMO ? 'steam-demo' : 'steam') : '');
const paths = await packager({
  dir: here, name: 'InkWild', platform, arch: 'x64', out, overwrite: true,
  asar: { unpack: '**/*.{node,dll,so,dylib}' },   // v0.9.104：原生檔（steamworks.js 的 .node 與 steam_api、koffi 的 .node）要放在 asar 外面才載得進來
  appVersion: ver, buildVersion: ver, appCopyright: 'Copyright © 2026 SteJoy',
  ...(platform === 'win32' ? { icon: path.join(here, 'icon.ico') } : {}),
  // v0.9.104：node_modules 只收 Steam 要用的兩個套件（steamworks.js 報成就、koffi 接世界榜；拿到 App ID 那天才裝，沒裝就什麼也不收），其餘照舊不包
  ...(fs.existsSync(path.join(here, 'app', 'ch2')) ? { extraResource: [path.join(here, 'app', 'ch2')] } : {}),   // v0.10.8 第二章放在 asar 外的 resources/ch2/（Steam 上另一個 depot＝DLC）
  ignore: (p) => /^\/app\/ch2(\/|$)/.test(p) || /^\/out(\/|$)/.test(p) || (/^\/node_modules(\/|$)/.test(p) && !STEAM_MODS.test(p)) || otherNative(p) || /^\/smoke/.test(p) || /^\/steam-mock/.test(p) || /^\/README/.test(p) || /^\/copy-game/.test(p) || /^\/pack\.mjs/.test(p) || /^\/\.gitignore/.test(p)
});
console.log('打好了：' + paths.join('、') + '（InkWild ' + ver + (STEAM ? (DEMO ? '，Steam 試玩版' : '，Steam 正式版') : '') + '）');

// v0.9.146 存檔照 Steam 帳號分（使用者 2026-11-25 定，docs/DAILY.md〈一百八十二〉；第一章這邊沒有 DAILY，見 docs/CHANGELOG.md v0.9.146）。
// 原本一台電腦（一個系統使用者）只有一個 userData：換一個 Steam 帳號開遊戲，看到的還是前一個帳號的存檔與成就，
// 開遊戲時 ACH.sync() 還把它們補報給現在登入的帳號。現在：
//   - 存檔資料夾 saves/<64 位 SteamID>/，Steam Cloud 的 Auto-Cloud 子資料夾寫 xieyi-shanhai/saves/{64BitSteamID}（docs/STEAM-RELEASE.md 5.2）；
//   - localStorage 也分開：第一個在這台電腦登入的帳號用預設的那一份（升級前的存檔就在裡面），其他帳號各用一個 persist:steam-<id> 分區；
//   - 舊的 saves/*.sav（升級前、或 Steam 沒開時寫的）交給第一個登入的帳號：搬進它的資料夾（使用者：「可以」）；
//   - Steam 沒開著時（直接點 exe、沒有 App ID）放「第一格」，就是第一個登入的帳號那一格（使用者：「放第一格」）；
//     這台電腦還沒有人用 Steam 登入過，就照舊用 saves/ 本身，等第一個登入的帳號來接。
// 誰是第一個記在 userData/steam-first.json（只在本機、不在 saves 裡、不上雲）。
// 這個檔只用 fs 與 path，不碰 Electron，冒煙測試直接 require 它試（desktop/smoke.mjs）。
'use strict';
const fs = require('fs');
const path = require('path');

const idOk = (s) => typeof s === 'string' && /^[1-9]\d{4,19}$/.test(s);   // 64 位的 SteamID 寫成十進位（個人帳號是 7656119 開頭的十七位）
const savOk = (f) => /^xieyi\.[A-Za-z0-9._-]+\.sav$/.test(f) && !f.includes('..');   // 跟 main.js 的 keyOk() 同一套，多一個 .sav
const FIRST = 'steam-first.json';

function readFirst(userData) {
  try { const o = JSON.parse(fs.readFileSync(path.join(userData, FIRST), 'utf8')); return o && idOk(o.id) ? o.id : ''; } catch (e) { return ''; }
}
function writeFirst(userData, id) {
  const file = path.join(userData, FIRST), tmp = file + '.tmp';
  fs.mkdirSync(userData, { recursive: true });
  fs.writeFileSync(tmp, JSON.stringify({ id, at: new Date().toISOString() }), 'utf8');
  fs.renameSync(tmp, file);
}
// 把 saves/ 本身的 .sav 搬進 saves/<id>/。那邊已經有同名的檔（Steam Cloud 從別台電腦帶來的）就不蓋：
// 這邊那份抄進 saves-backup/<id>/ 再刪；localStorage 裡還是這邊那份，開機時 src/disk.js 照存檔時刻比、成就與龍虎榜兩邊併。
// 回 { moved, kept, failed }，搬不動的留著，下回開機再搬。
function sweep(userData, id) {
  const root = path.join(userData, 'saves'), dest = path.join(root, id), bak = path.join(userData, 'saves-backup', id);
  const out = { moved: 0, kept: 0, failed: 0 };
  let names = [];
  try { names = fs.readdirSync(root, { withFileTypes: true }).filter(d => d.isFile() && savOk(d.name)).map(d => d.name); } catch (e) { return out; }
  if (!names.length) return out;
  try { fs.mkdirSync(dest, { recursive: true }); } catch (e) { out.failed = names.length; return out; }
  for (const f of names) {
    const from = path.join(root, f), to = path.join(dest, f);
    try {
      if (fs.existsSync(to)) {
        const a = fs.readFileSync(from, 'utf8'), b = fs.readFileSync(to, 'utf8');
        if (a !== b) { fs.mkdirSync(bak, { recursive: true }); fs.writeFileSync(path.join(bak, f.slice(0, -4) + '.' + new Date().toISOString().replace(/[:.]/g, '-') + '.sav'), a, 'utf8'); out.kept++; }
        fs.rmSync(from, { force: true });
      } else { fs.renameSync(from, to); out.moved++; }
    } catch (e) { out.failed++; }
  }
  return out;
}
// 照現在登入的 SteamID（Steam 沒開就是空字串）定這一回用哪一格。回：
//   id        這一格是誰的（空字串＝還沒有人登入過，用 saves/ 本身）
//   dir       存檔資料夾；backup 備份資料夾
//   partition 給 BrowserWindow 的 webPreferences.partition（空字串＝預設那一份 localStorage）
//   mode      first（第一次有人登入、舊存檔交給他）／first-again（第一個登入的那位）／other（別的帳號）／offline（Steam 沒開，放第一格）／legacy（沒人登入過）
//   sweep     搬舊檔的結果
function pick(userData, steamId) {
  const saves = path.join(userData, 'saves'), backups = path.join(userData, 'saves-backup');
  let first = readFirst(userData), mode;
  const now = idOk(steamId) ? steamId : '';
  if (!now) {
    if (!first) return { id: '', dir: saves, backup: backups, partition: '', mode: 'legacy', sweep: null };
    mode = 'offline';
  } else if (!first) {
    try { writeFirst(userData, now); first = now; mode = 'first'; }
    catch (e) { return { id: '', dir: saves, backup: backups, partition: '', mode: 'legacy', sweep: null }; }   // 記不下來就照舊用 saves/ 本身，下回再試，免得兩回認成兩個不同的第一位
  } else mode = now === first ? 'first-again' : 'other';
  const id = mode === 'other' ? now : first;
  const res = { id, dir: path.join(saves, id), backup: path.join(backups, id), partition: mode === 'other' ? 'persist:steam-' + id : '', mode, sweep: null };
  if (mode !== 'other') res.sweep = sweep(userData, id);   // 用預設那一份 localStorage 的（第一位、Steam 沒開）才收 saves/ 本身留下的檔
  return res;
}
module.exports = { pick, idOk, readFirst, sweep, FIRST };

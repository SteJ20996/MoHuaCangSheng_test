// Steamworks「Bulk Import/Export」用的成就檔（2026-12-28）：官方的成就編輯器能整批匯入，不用一條一條建
// NODE_PATH=$(npm root -g) node scripts/make-ach-csv.mjs [輸出資料夾，預設 dist/steam-ach]
// 產出（照 src/ach.js 與 assets/achievements/，不要手改）：
//   5995160-achievements-definitions.csv    每條一列：API 名、誰能解鎖、要不要藏（spoiler）
//   5995160-achievements-localization.csv   每條兩列（name、description）× 英、繁、簡、日
//   <API名>_ACHIEVED.png、<API名>_UNACHIEVED.png   圖示照官方的命名，匯入時自己對上
// 欄名與規則照官方文件 https://partner.steamgames.com/doc/features/achievements/ach_guide 的 Bulk Import/Export 一節；後台的成就語言要先設好英、繁、簡、日，欄才對得上
// 藏不藏照 docs/ACHIEVEMENTS.md：帶 steamHidden 的（飛蝗、雷擊不死）spoiler=true、說明寫真正的條件；其他隱藏的（服了）spoiler=false、說明寫提示
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.resolve(process.argv[2] || path.join(root, 'dist/steam-ach')), art = path.join(root, 'assets/achievements'), APP = '5995160';
const tmp = path.join(root, '.ach-csv.html'), src = (f) => pathToFileURL(path.join(root, f)).href;
fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><script src="${src('src/hans.js')}"></script><script src="${src('src/i18n.js')}"></script><script src="${src('src/ach.js')}"></script>`);
let list; const browser = await chromium.launch();
try { const page = await browser.newPage(); await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  list = await page.evaluate(() => ACH.LIST.map(a => { const h = !!(a.hidden && a.hint && !a.steamHidden), d = h ? a.hint : a.desc;
    return { id: a.id, spoiler: !!(a.hidden && !h), name: { english: a.en, tchinese: a.name, schinese: I18N.toHans(a.name), japanese: a.ja }, description: { english: h ? a.enHint : a.enDesc, tchinese: d, schinese: I18N.toHans(d), japanese: h ? a.jaHint : a.jaDesc } }; }));
} finally { await browser.close(); fs.rmSync(tmp, { force: true }); }
const LANG = ['english', 'tchinese', 'schinese', 'japanese'], bad = [];
if (new Set(list.map(a => a.id)).size !== list.length) bad.push('API 名重複');
for (const a of list) { for (const f of ['name', 'description']) for (const l of LANG) if (typeof a[f][l] !== 'string' || !a[f][l].trim()) bad.push(a.id + ' 缺 ' + f + ' ' + l);
  for (const s of ['', '_locked']) if (!fs.existsSync(path.join(art, a.id + s + '.png'))) bad.push(a.id + ' 缺圖 ' + a.id + s + '.png'); }
if (bad.length) { console.error('不寫檔：\n' + bad.join('\n')); process.exit(1); }
const q = (s) => /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s, csv = (rows) => rows.map(r => r.map(c => q(String(c))).join(',')).join('\r\n') + '\r\n';
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, APP + '-achievements-definitions.csv'), csv([['api_name', 'setid', 'permission', 'spoiler', 'archived', 'progress_stat_name', 'progress_stat_min', 'progress_stat_max'], ...list.map(a => [a.id, '', 'Client', a.spoiler, false, '', '', ''])]));
fs.writeFileSync(path.join(out, APP + '-achievements-localization.csv'), csv([['api_name', 'field', ...LANG], ...list.flatMap(a => ['name', 'description'].map(f => [a.id, f, ...LANG.map(l => a[f][l])]))]));
for (const a of list) { fs.copyFileSync(path.join(art, a.id + '.png'), path.join(out, a.id + '_ACHIEVED.png')); fs.copyFileSync(path.join(art, a.id + '_locked.png'), path.join(out, a.id + '_UNACHIEVED.png')); }
console.log(list.length + ' 條、' + list.length * 2 + ' 張圖 → ' + out + '；藏起來的：' + list.filter(a => a.spoiler).map(a => a.id).join('、'));

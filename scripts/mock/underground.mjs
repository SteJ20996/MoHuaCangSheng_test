// 第二章地下樣張（DAILY〈一百三十四〉）：開 underground.html 畫兩張 1920×1080，乾淨的一張、標註的一張。
// 用法：NODE_PATH=$(npm root -g) node scripts/mock/underground.mjs [輸出資料夾]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), out = process.argv[2] || path.join(here, '..', '..', 'docs', 'mock');
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const fs = await import('node:fs'); fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, locale: 'zh-TW' });
for (const [q, name] of [['', 'underground.png'], ['?ann=1', 'underground-notes.png'], ['?t=1', 'underground-t.png'], ['?t=1&ann=1', 'underground-t-notes.png']]) {   // ?t=1：低頭看紙（〈一百四十二〉）
  await page.goto('file://' + path.join(here, 'underground.html') + q);
  await page.waitForFunction(() => window.READY === true, null, { timeout: 30000 });
  await page.locator('#c').screenshot({ path: path.join(out, name) });
  console.log('wrote', path.join(out, name));
}
await browser.close();

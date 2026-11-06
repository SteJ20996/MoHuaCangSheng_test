// node anim.cjs <id,...> <out.mp4> [秒] — 遊戲裡會動的樣子（四乘二）
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'); const { execFileSync } = require('child_process');
const here = __dirname, GAME = '/home/user/shanhaiyouxing_test', FS = GAME + '/desktop/node_modules/@fontsource/lxgw-wenkai-tc/';
const ids = process.argv[2].split(','), out = process.argv[3], SEC = Number(process.argv[4] || 4), FPS = 24;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 600 } });
  await p.goto(pathToFileURL(path.join(here, 'page.html')).href);
  await p.evaluate(async () => { await document.fonts.load('700 100px "LXGW WenKai TC"', ACH.LIST.map((a) => a.ch).join('') + '？'); });
  const dir = path.join(here, 'frames'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  for (let f = 0; f < SEC * FPS; f++) {
    const data = await p.evaluate(({ ids, t }) => { const W = 266, COLS = Math.min(5, ids.length), c = document.createElement('canvas'); c.width = COLS * W + 2; c.height = Math.ceil(ids.length / COLS) * W + 2; const x = c.getContext('2d'); x.fillStyle = '#1b2838'; x.fillRect(0, 0, c.width, c.height);
      ids.forEach((id, i) => { const k = document.createElement('canvas'); k.width = k.height = 256; ACH_ART.draw(k.getContext('2d'), ((k, v) => { const a = ACH.LIST.find((q) => q.id === k); return v ? { ...a, id: k + '_' + v } : a; })(...id.split('@')), true, t); x.drawImage(k, (i % COLS) * W + 6, Math.floor(i / COLS) * W + 6); });
      return c.toDataURL('image/png').split(',')[1]; }, { ids, t: f / FPS });
    fs.writeFileSync(path.join(dir, String(f).padStart(4, '0') + '.png'), Buffer.from(data, 'base64'));
  }
  await b.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%04d.png'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out]);
})();

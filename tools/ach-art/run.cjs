// node run.cjs <批次名> <id,id,...> [t]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const here = __dirname, GAME = '/home/user/shanhaiyouxing_test', FS = GAME + '/desktop/node_modules/@fontsource/lxgw-wenkai-tc/';
const batch = process.argv[2], ids = process.argv[3].split(','), T = Number(process.argv[4] || 0);
(async () => {
  { const all = require('fs').readFileSync(GAME + '/src/ach.js', 'utf8').match(/ch: '([^']+)'/g).map((m) => m.slice(5, -1)).join('') + '？！'; fs.writeFileSync(path.join(here, 'glyphs-data.js'), 'window.GLYPHS=' + JSON.stringify(require('./glyphdata.cjs')(all)) + ';'); }
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 400, height: 400 } });
  fs.writeFileSync(path.join(here, 'page.html'), `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${pathToFileURL(FS + '700.css').href}"><script src="${pathToFileURL(GAME + '/src/ach.js').href}"></script><script src="glyphs-data.js"></script><script src="art.js"></script><body></body>`);
  await p.goto(pathToFileURL(path.join(here, 'page.html')).href);
  const list = await p.evaluate((ids) => ids.map((id) => { const [k, v] = id.split('@'); const a = ACH.LIST.find((q) => q.id === k); return v ? { ...a, id: k + '_' + v } : a; }), ids);
  await p.evaluate(async (t) => { await document.fonts.load('700 100px "LXGW WenKai TC"', t); }, list.map((a) => a.ch).join('') + '？雀龜共');
  const dir = path.join(here, batch); fs.mkdirSync(dir, { recursive: true });
  for (const a of list) for (const got of [true, false]) {
    const data = await p.evaluate(({ a, got, T }) => { const c = document.createElement('canvas'); c.width = c.height = 256; ACH_ART.draw(c.getContext('2d'), a, got, T); return c.toDataURL('image/png').split(',')[1]; }, { a, got, T });
    fs.writeFileSync(path.join(dir, a.id + (got ? '' : '_locked') + '.png'), Buffer.from(data, 'base64'));
  }
  fs.writeFileSync(path.join(dir, 'list.json'), JSON.stringify(list));
  await b.close();
})();

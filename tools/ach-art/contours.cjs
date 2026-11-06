// node contours.cjs 字... — 每塊外框（連同它的洞）上不同顏色、標號，看偏旁怎麼拆
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); await p.goto(pathToFileURL(path.join(__dirname, 'page.html')).href);
  const chars = process.argv[2];
  const data = await p.evaluate((chars) => { const W = 256, c = document.createElement('canvas'); c.width = W * chars.length; c.height = W; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, W);
    const pal = ['#dc3228', '#2878dc', '#1ea050', '#c88c14', '#963cc8', '#14aaaa', '#e65aaa', '#6e6e6e', '#a05a28', '#000'];
    const info = [];
    [...chars].forEach((ch, k) => { const g = ACH_ART.glyph(ch, 160); if (!g.cs) return; let col = 0; const outers = g.cs.filter((o) => o.parent === undefined);
      outers.forEach((o) => { const t = document.createElement('canvas'); t.width = t.height = W; g.paint(t, g.cs.filter((q) => q === o || q.parent === o.i).map((q) => q.q)); const tx = t.getContext('2d'); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = pal[col++ % pal.length]; tx.fillRect(0, 0, W, W); x.globalAlpha = 0.75; x.drawImage(t, k * W, 0); x.globalAlpha = 1; x.fillStyle = '#000'; x.font = '11px sans-serif'; x.fillText(o.i, k * W + o.cx, o.cy); });
      info.push(ch + ' bb ' + JSON.stringify(g.bb) + ' outers ' + outers.map((o) => o.i + '@' + Math.round((o.cx - g.bb.x0) / g.bb.w * 100) / 100 + ',' + Math.round((o.cy - g.bb.y0) / g.bb.h * 100) / 100).join(' ')); });
    return { png: c.toDataURL().split(',')[1], info }; }, chars);
  fs.writeFileSync(path.join(__dirname, 'contours.png'), Buffer.from(data.png, 'base64')); console.log(data.info.join('\n')); await b.close(); })();

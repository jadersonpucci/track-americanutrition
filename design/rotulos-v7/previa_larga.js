// prévia PNG de um SVG de qualquer largura (fontes substitutas como no kit). uso: node previa_larga.js <svg> <png> <largura_viewBox>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [, , ent, sai, WS] = process.argv; const dir = __dirname, W = +WS, w = Math.round(W / 2), h = 992;
(async () => {
  const svg = fs.readFileSync(ent, 'utf8').replace(/^<\?xml[^>]*>/, '');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face{font-family:'Condor-Medium';src:url(${path.join(dir, 'fonts/Barlow-Condensed-500.ttf')})}
    @font-face{font-family:'MyriadPro-Regular';src:url(${path.join(dir, 'fonts/SourceSans3-400.ttf')})}
    @font-face{font-family:'MyriadPro-Black';src:url(${path.join(dir, 'fonts/SourceSans3-900.ttf')})}
    html,body{margin:0;background:#fff}svg{display:block;width:${w}px;height:${h}px}</style></head><body>${svg}</body></html>`;
  const hp = path.resolve(sai + '.html'); fs.writeFileSync(hp, html);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto('file://' + hp, { timeout: 180000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
  await p.screenshot({ path: sai, timeout: 180000 }); await b.close(); fs.unlinkSync(hp);
})();

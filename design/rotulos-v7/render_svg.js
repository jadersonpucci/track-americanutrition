const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const [, , ent, sai, W] = process.argv; const svg = fs.readFileSync(ent, 'utf8').replace(/^<\?xml[^>]*>/, '');
  const vb = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number); const w = +W, h = Math.round(w * vb[3] / vb[2]);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: w, height: h } });
  const css = "@font-face{font-family:'Condor-Medium';font-weight:100 900;src:url(/tmp/claude-0/s/877610281874/scratchpad/oficial/fonts/Condor-Medium.woff2) format('woff2')}@font-face{font-family:'Condor';font-weight:100 900;src:url(/tmp/claude-0/s/877610281874/scratchpad/oficial/fonts/Condor-Medium.woff2) format('woff2')}@font-face{font-family:'MyriadPro-Black';src:url(/tmp/claude-0/s/877610281874/scratchpad/oficial/fonts/SourceSans3-900.ttf)}@font-face{font-family:'Myriad Pro';src:url(/tmp/claude-0/s/877610281874/scratchpad/oficial/fonts/SourceSans3-900.ttf)}";
  fs.writeFileSync('/tmp/claude-0/s/877610281874/scratchpad/_r.html', '<html><head><meta charset="utf-8"><style>' + css + 'html,body{margin:0;background:#fff}svg{display:block;width:' + w + 'px;height:' + h + 'px}</style></head><body>' + svg + '</body></html>');
  await p.goto('file:///tmp/claude-0/s/877610281874/scratchpad/_r.html', { timeout: 180000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  await p.screenshot({ path: sai, timeout: 180000 }); await b.close(); })();

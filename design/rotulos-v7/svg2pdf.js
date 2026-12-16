const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const [, , ent, sai, wmm, hmm] = process.argv; const svg = fs.readFileSync(ent, 'utf8').replace(/^<\?xml[^>]*>/, '');
  const F='/tmp/claude-0/s/877610281874/scratchpad/oficial/fonts/';
  const css = `@font-face{font-family:'Condor-Medium';font-weight:100 900;src:url(${F}Condor-Medium.woff2)}@font-face{font-family:'Condor';font-weight:100 900;src:url(${F}Condor-Medium.woff2)}@font-face{font-family:'MyriadPro-Black';src:url(${F}SourceSans3-900.ttf)}@font-face{font-family:'Myriad Pro';src:url(${F}SourceSans3-900.ttf)}@page{size:${wmm}mm ${hmm}mm;margin:0}html,body{margin:0}svg{display:block;width:${wmm}mm;height:${hmm}mm}`;
  fs.writeFileSync('/tmp/claude-0/s/877610281874/scratchpad/_p.html', '<html><head><meta charset="utf-8"><style>'+css+'</style></head><body>'+svg+'</body></html>');
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file:///tmp/claude-0/s/877610281874/scratchpad/_p.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  await p.pdf({ path: sai, width: wmm+'mm', height: hmm+'mm', printBackground: true, preferCSSPageSize: true }); await b.close(); })();

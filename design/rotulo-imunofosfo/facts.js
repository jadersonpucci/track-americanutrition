// Supplement Facts (sem a linha de fosfoetanolamina) -> PDF editável, PDF vetorizado e SVG vetorizado
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const dir = __dirname;
const BLUE = '#1E3F8C';

const rows = [
  ['Calories', '0', ''],
  ['Calcium (as Calcium-2-Aminoethyl Phosphate)', '299.2 mg', '23 %'],
  ['Phosphorus', '288.1 mg', '23 %'],
  ['Magnesium (as Magnesium Oxide)', '55 mg', '13 %'],
  ['Zinc (as Zinc Sulfate)', '7.70 mg', '70 %'],
];
const ff = [400, 600, 700, 900].map(w => `@font-face{font-family:'InterT';font-weight:${w};src:url(fonts/Inter-${w}.ttf)}`).join('');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>${ff}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:transparent;font-family:'InterT',sans-serif;color:${BLUE};-webkit-font-smoothing:antialiased}
.sf{width:580px;padding:6px 8px 10px}
h1{font-weight:900;font-size:58px;letter-spacing:-1.2px;line-height:1}
.srv{margin-top:8px;font-weight:700;font-size:15px;line-height:1.3}
.bar{height:9px;background:${BLUE};margin-top:6px}
.grid{display:grid;grid-template-columns:1fr 100px 80px;align-items:center}
.hdr{padding:8px 0 8px;border-bottom:1.5px solid ${BLUE}}
.hdr .pb{font-size:15px;font-weight:400}
.hdr .c{font-size:12.5px;font-weight:700;text-align:right;line-height:1.15}
.row{padding:7px 0;border-bottom:1px solid #9FB0D6;font-size:15px;white-space:nowrap}
.row span:nth-child(n+2){text-align:right}
.gap{height:14px;border-bottom:1.5px solid ${BLUE}}
.end{height:6px;background:${BLUE};margin-top:-1px}
</style></head><body><div class="sf">
<h1>Supplement Facts</h1>
<div class="srv">Serving Size: 3 Capsules<br>Servings per Container: 30</div>
<div class="bar"></div>
<div class="grid hdr"><span class="pb">Proprietary blend: 650 mg per caps</span><span class="c">Amount<br>Per Capsule</span><span class="c">% Daily<br>Value</span></div>
<div class="gap"></div>
${rows.map(r => `<div class="grid row"><span>${r[0]}</span><span>${r[1]}</span><span>${r[2]}</span></div>`).join('')}
<div class="end"></div>
</div></body></html>`;

(async () => {
  const f = path.join(dir, 'facts.html'); fs.writeFileSync(f, html);
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + f); await p.evaluate(() => document.fonts.ready);
  const r = await p.$eval('.sf', e => { const x = e.getBoundingClientRect(); return { w: Math.ceil(x.width), h: Math.ceil(x.height) }; });
  await p.addStyleTag({ content: `@page{size:${r.w}px ${r.h}px;margin:0}html,body{width:${r.w}px;height:${r.h}px;overflow:hidden}` });
  const ed = path.join(dir, 'supplement_facts_editavel.pdf');
  await p.pdf({ path: ed, width: r.w + 'px', height: r.h + 'px', printBackground: true, pageRanges: '1' });
  await p.setViewportSize({ width: r.w, height: r.h }); await p.screenshot({ path: path.join(dir, 'facts_prev.png'), omitBackground: false });
  // vetoriza: PDF -> SVG (glifos em contorno) -> achata <use> -> PDF
  const svgRaw = path.join(dir, 'facts_outl.svg');
  execFileSync('pdftocairo', ['-svg', ed, svgRaw]);
  let s = fs.readFileSync(svgRaw, 'utf8');
  const g = {}; s.replace(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"\/>\s*<\/g>/g, (m, id, d) => (g[id] = d, m));
  s = s.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([^"]+)" y="([^"]+)"\/>/g, (m, id, x, y) => g[id] !== undefined ? `<path transform="translate(${x},${y})" d="${g[id]}"/>` : '');
  s = s.replace(/<g id="glyph-[\d-]+">[\s\S]*?<\/g>/g, '');
  if (/<use /.test(s)) throw new Error('sobrou <use>');
  fs.writeFileSync(path.join(dir, 'supplement_facts_vetorizado.svg'), s);
  const p2 = await b.newPage();
  await p2.setContent(`<!doctype html><style>@page{size:${r.w}px ${r.h}px;margin:0}html,body{margin:0}svg{display:block;width:${r.w}px;height:${r.h}px}</style>${s.replace(/^<\?xml[^>]*>/, '')}`);
  await p2.pdf({ path: path.join(dir, 'supplement_facts_vetorizado.pdf'), width: r.w + 'px', height: r.h + 'px', printBackground: true, pageRanges: '1' });
  await b.close(); console.log('ok', r);
})();

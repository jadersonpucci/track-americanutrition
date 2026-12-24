// Reduz o bloco do nome (textos em Condor de corpo grande) em torno do proprio centro.
// uso: node reduz_nome.js entrada.svg saida.svg fator minFontSize
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [, , ent, sai, f, minfs] = process.argv; let svg = fs.readFileSync(ent, 'utf8');
  const b = await chromium.launch(); const p = await b.newPage();
  const css="@font-face{font-family:'Condor-Medium';font-weight:100 900;src:url(/tmp/claude-0/s/877610281874/scratchpad/oficial/fonts/Condor-Medium.woff2)}@font-face{font-family:'Condor';font-weight:100 900;src:url(/tmp/claude-0/s/877610281874/scratchpad/oficial/fonts/Condor-Medium.woff2)}";
  await p.setContent('<html><head><style>'+css+'</style></head><body>'+svg.replace(/^<\?xml[^>]*>/,'')+'</body></html>');
  await p.evaluate(() => document.fonts.ready);
  const bb = await p.evaluate((minfs) => { let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,n=0;
    document.querySelectorAll('text').forEach(t => { if(!/Condor/.test(t.getAttribute('font-family')||'')) return; if(+t.getAttribute('font-size')<minfs) return;
      const r=t.getBBox(); const m=t.getCTM(); const svgm=t.ownerSVGElement.getCTM();
      const pt=(x,y)=>{const q=t.ownerSVGElement.createSVGPoint();q.x=x;q.y=y;return q.matrixTransform(svgm.inverse().multiply(m));};
      [pt(r.x,r.y),pt(r.x+r.width,r.y+r.height)].forEach(q=>{x0=Math.min(x0,q.x);y0=Math.min(y0,q.y);x1=Math.max(x1,q.x);y1=Math.max(y1,q.y);}); n++; });
    return {x0,y0,x1,y1,n}; }, +minfs);
  await b.close();
  const cx=(bb.x0+bb.x1)/2, cy=(bb.y0+bb.y1)/2; console.log(JSON.stringify(bb), 'centro', cx.toFixed(2), cy.toFixed(2));
  let k=0;
  svg = svg.replace(/<text\b[^>]*>[\s\S]*?<\/text>/g, (t) => {
    if (!/font-family="Condor/.test(t)) return t; const fs_=+((t.match(/font-size="([^"]+)"/)||[])[1]); if (fs_<+minfs) return t; k++;
    return `<g transform="translate(${cx} ${cy}) scale(${f}) translate(${-cx} ${-cy})">${t}</g>`; });
  console.log('textos reduzidos', k); fs.writeFileSync(sai, svg);
})();

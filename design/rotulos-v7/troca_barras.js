// Troca o código de barras de um rótulo V7 já finalizado (SVG do Illustrator), na mesma posição do kit.
// uso: node troca_barras.js <entrada.svg> <saida.svg> <UPC12 ou EAN13>
const { chromium } = require('playwright'); const fs = require('fs'); const opentype = require('opentype.js');
const [, , ENT, SAI, COD] = process.argv;
function barcode(code) {
  const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const R = L.map(s => s.split('').map(c => c === '1' ? '0' : '1').join('')), G = R.map(s => s.split('').reverse().join(''));
  const PAR = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
  const d = code.split('').map(Number); let bits = '101', left, right, lead, trail = '';
  if (d.length === 13) { const par = PAR[d[0]]; d.slice(1, 7).forEach((x, i) => bits += (par[i] === 'L' ? L : G)[x]); left = d.slice(1, 7).join(''); lead = d[0]; }
  else { d.slice(0, 6).forEach(x => bits += L[x]); left = d.slice(1, 6).join(''); lead = d[0]; trail = d[11]; }
  bits += '01010'; (d.length === 13 ? d.slice(7) : d.slice(6)).forEach(x => bits += R[x]); bits += '101';
  right = d.length === 13 ? d.slice(7).join('') : d.slice(6, 11).join('');
  return { bits, left, right, lead, trail, ean: d.length === 13 };
}
const ok = c => { const d = c.split('').map(Number), n = d.length; let s = 0; for (let i = 0; i < n - 1; i++) s += d[i] * ((n === 13 ? (i % 2 ? 3 : 1) : (i % 2 ? 1 : 3))); return (10 - s % 10) % 10 === d[n - 1]; };
if (!ok(COD)) throw new Error('dígito verificador inválido: ' + COD);
const bc = barcode(COD), font = opentype.loadSync(__dirname + '/fonts/Inter-600.ttf');
const m = (bc.ean ? 446 : 413) / 95, x0 = 3339, y0 = 1263.6, hb = 176, hg = 189, dy = y0 + 213, FS = 25;
const guard = new Set([0,1,2,45,46,47,48,49,92,93,94]); if (!bc.ean) for (let i = 3; i < 10; i++) { guard.add(i); guard.add(i + 82); }
let novo = '<g id="codigo_barras">';
for (let i = 0; i < 95; i++) if (bc.bits[i] === '1') novo += `<rect x="${(x0 + i * m).toFixed(2)}" y="${y0}" width="${m.toFixed(3)}" height="${guard.has(i) ? hg : hb}"/>`;
const dig = (x, s, a) => { s = String(s); const w = font.getAdvanceWidth(s, FS); const xx = a === 'end' ? x - w : a === 'middle' ? x - w / 2 : x; return `<path d="${font.getPath(s, xx, dy, FS).toPathData(2)}"/>`; };
novo += dig(x0 - 14, bc.lead, 'end') + dig(x0 + 24 * m, bc.left, 'middle') + dig(x0 + 70 * m, bc.right, 'middle') + (bc.trail !== '' ? dig(x0 + 95 * m + 14, bc.trail, 'start') : '') + '</g>';
(async () => {
  const svg = fs.readFileSync(ENT, 'utf8').replace(/^<\?xml[^>]*>/, '');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 4252, height: 1985 } });
  await p.setContent(`<html><body style="margin:0">${svg}</body></html>`, { timeout: 180000 });
  const r = await p.evaluate((NOVO) => {
    const root = document.querySelector('svg'); const w0 = root.getAttribute('width'), h0 = root.getAttribute('height');
    root.setAttribute('width', '4251.97'); root.setAttribute('height', '1984.25');
    const Z = [3290, 1240, 3805, 1497], kill = [];
    for (const el of root.querySelectorAll('path, rect, polygon, use, line, polyline')) {
      if (el.closest('defs, clipPath, mask, pattern, symbol')) continue; const q = el.getBoundingClientRect(); if (!(q.width || q.height)) continue;
      if (q.left >= Z[0] && q.top >= Z[1] && q.right <= Z[2] && q.bottom <= Z[3]) kill.push(el); }
    kill.forEach(el => el.remove());
    const g = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${NOVO}</svg>`, 'image/svg+xml').documentElement.firstChild;
    const ng = document.importNode(g, true); ng.setAttribute('fill', '#000000'); root.appendChild(ng);
    if (w0) root.setAttribute('width', w0); else root.removeAttribute('width'); if (h0) root.setAttribute('height', h0); else root.removeAttribute('height');
    return { removidos: kill.length };
  }, novo);
  const out = await p.evaluate(() => new XMLSerializer().serializeToString(document.querySelector('svg')));
  fs.writeFileSync(SAI, '<?xml version="1.0" encoding="UTF-8"?>\n' + out); console.log('troca_barras:', COD, r); await b.close();
})();

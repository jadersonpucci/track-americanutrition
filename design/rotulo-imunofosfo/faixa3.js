// Faixa SUPERIOR do rótulo (espelho da faixa ondulada de baixo) + faixa de baixo com molécula abstrata
// Tudo em SVG puro (sem texto). Periódico em W: as pontas se encontram na emenda do frasco.
const fs = require('fs'), path = require('path');
const dir = __dirname;
const W = 2000;
const sin = Math.sin, PI = Math.PI;

function hexes(H, cols = 50) {
  const w = W / cols, r = w / Math.sqrt(3); let p = '';
  for (let row = -2; row * r * 1.5 < H + r; row++) for (let col = -1; col <= cols; col++) {
    const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * r * 1.5;
    p += `<polygon points="${[...Array(6)].map((_, k) => { const a = PI / 180 * (60 * k - 30); return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' ')}"/>`;
  } return p;
}
const DEFS = (H) => `
  <linearGradient id="t_base" x1="0" x2="1"><stop offset="0" stop-color="#081634"/><stop offset=".22" stop-color="#0C2152"/><stop offset=".5" stop-color="#1A4699"/><stop offset=".78" stop-color="#0C2152"/><stop offset="1" stop-color="#081634"/></linearGradient>
  <radialGradient id="t_glow" gradientUnits="userSpaceOnUse" cx="${W / 2}" cy="${H * .35}" r="${W * .3}"><stop offset="0" stop-color="#4A7FE6" stop-opacity=".55"/><stop offset="1" stop-color="#4A7FE6" stop-opacity="0"/></radialGradient>`;

// borda de baixo da faixa superior: onda suave + "aba" central (lembra o trapézio do rótulo atual)
function borda(base, amp, aba, ph) {
  const pts = [];
  for (let x = 0; x <= W; x += 8) {
    const t = (x - W / 2) / 190;
    const y = base + amp * sin(2 * PI * 2 * x / W + ph) + amp * .3 * sin(2 * PI * 5 * x / W + ph * 1.6) + aba * Math.exp(-t * t);
    pts.push([x, y]);
  }
  return pts;
}
const toPath = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1].toFixed(1)).join('');

function faixaTopo({ aba = true, estilo = 'dupla' }) {
  const H = 84;
  const A = aba ? 38 : 0;
  const main = borda(15, 3.5, A, .9), back = borda(22, 4.5, A * .92, 2.1);
  const shape = pts => `M0,0L${W},0` + toPath(pts.slice().reverse()).replace('M', 'L') + 'Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>${DEFS(H)}<clipPath id="t_clip"><path d="${shape(main)}"/></clipPath></defs>
${estilo === 'dupla' ? `<path id="onda_fundo" d="${shape(back)}" fill="#2A5BD7" fill-opacity=".35"/>` : ''}
<g clip-path="url(#t_clip)">
  <g id="degrade"><rect width="${W}" height="${H}" fill="url(#t_base)"/><rect width="${W}" height="${H}" fill="url(#t_glow)"/></g>
  <g id="hexagonos" fill="none" stroke="#FFFFFF" stroke-opacity=".06" stroke-width="1">${hexes(H)}</g>
  <path id="onda_interna" d="${toPath(borda(8, 2, A * .5, 2.4))}" fill="none" stroke="#9DB8F0" stroke-opacity=".3" stroke-width="1"/>
</g>
${estilo === 'linha' ? `<path id="linha_vermelha" d="${toPath(main)}" fill="none" stroke="#E1283F" stroke-width="3"/>` : ''}
<path id="brilho_borda" d="${toPath(main.map(p => [p[0], p[1] - 3]))}" fill="none" stroke="#9DB8F0" stroke-opacity=".45" stroke-width="1.2"/>
</svg>`;
}

// molécula abstrata (anéis hexagonais fundidos + ramificações) — não é nenhuma substância real
function abstrata(x, y, s, op) {
  const ring = (cx, cy) => [...Array(6)].map((_, k) => { const a = PI / 180 * (60 * k - 30); return [cx + s * Math.cos(a), cy + s * Math.sin(a)]; });
  const dx = s * Math.sqrt(3);
  const rings = [ring(x, y), ring(x + dx, y), ring(x + dx / 2, y - s * 1.5)];
  let g = `<g fill="none" stroke="#FFFFFF" stroke-opacity="${op}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">`;
  rings.forEach(r => g += `<polygon points="${r.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`);
  const tails = [[rings[1][0], [rings[1][0][0] + s * 1.1, rings[1][0][1] + s * .2]], [rings[0][3], [rings[0][3][0] - s * 1.0, rings[0][3][1] + s * .4]], [rings[2][4], [rings[2][4][0] + s * .6, rings[2][4][1] - s * .7]]];
  tails.forEach(([a, b]) => g += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`);
  g += `</g>`;
  const nodes = []; rings.forEach(r => r.forEach(p => nodes.push(p))); tails.forEach(t => nodes.push(t[1]));
  const seen = new Set();
  nodes.forEach(p => { const k = p.map(v => Math.round(v)).join(','); if (seen.has(k)) return; seen.add(k);
    g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="#9DB8F0" fill-opacity="${Math.min(1, op + .3)}"/>`; });
  return g;
}

fs.mkdirSync(path.join(dir, 'faixa'), { recursive: true });
fs.writeFileSync(path.join(dir, 'faixa', 'faixa_topo_dupla_aba.svg'), faixaTopo({ aba: true, estilo: 'dupla' }));
fs.writeFileSync(path.join(dir, 'faixa', 'faixa_topo_dupla_reta.svg'), faixaTopo({ aba: false, estilo: 'dupla' }));
fs.writeFileSync(path.join(dir, 'faixa', 'faixa_topo_linha_vermelha_aba.svg'), faixaTopo({ aba: true, estilo: 'linha' }));

// faixa de baixo (dupla) com molécula abstrata no lugar da fórmula
let baixo = fs.readFileSync(path.join(dir, 'faixa', 'faixa_ondulada_dupla.svg'), 'utf8');
baixo = baixo.replace(/<g id="formula_1">[\s\S]*?<\/g>(?=\s*<g id="formula_2">)/, `<g id="molecula_abstrata_1">${abstrata(700, 70, 20, .26)}</g>`)
             .replace(/<g id="formula_2">[\s\S]*?<\/g>(?=\s*<g id="sombra_borda">)/, `<g id="molecula_abstrata_2">${abstrata(1360, 70, 20, .26)}</g>`);
if (/formula_/.test(baixo)) throw new Error('fórmula não foi trocada');
fs.writeFileSync(path.join(dir, 'faixa', 'faixa_ondulada_dupla_sem_formula.svg'), baixo);
console.log('ok');

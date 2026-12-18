// Faixa azul do rótulo com degradê + fórmula da fosfoetanolamina — SVG 100% vetor (texto em contorno)
// Proporção da faixa do arquivo do Jaderson: ~13,2 : 1 (1812 x 138 na tela). Saída 2000 x 152, escalável.
const fs = require('fs'), path = require('path'), opentype = require('opentype.js');
const dir = __dirname;
const W = 2000, H0 = 152, TOP = 28, H = H0 + TOP;
const F6 = opentype.loadSync(path.join(dir, 'fonts/Inter-600.ttf'));
const F8 = opentype.loadSync(path.join(dir, 'fonts/Inter-800.ttf'));
const txt = (font, s, x, y, size, attrs, anchor = 'start') => {
  const w = font.getAdvanceWidth(s, size);
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return `<path ${attrs} d="${font.getPath(s, x0, y, size).toPathData(2)}"/>`;
};

// ondas periódicas em W (emenda invisível se a faixa der a volta no frasco)
function wave(y0, amp, k, ph) { let d = ''; for (let x = 0; x <= W; x += 8) { const y = y0 + amp * Math.sin(2 * Math.PI * k * x / W + ph) + amp * .35 * Math.sin(2 * Math.PI * (k * 2 + 1) * x / W + ph * 1.7); d += (x ? 'L' : 'M') + x + ',' + y.toFixed(1); } return d; }
function ribbon(yT, yB, amp, k, ph) { let b = ''; for (let x = W; x >= 0; x -= 8) { const y = yB + amp * .8 * Math.sin(2 * Math.PI * k * x / W + ph + .5) + amp * .3 * Math.sin(2 * Math.PI * (k * 2 + 1) * x / W + ph); b += 'L' + x + ',' + y.toFixed(1); } return wave(yT, amp, k, ph) + b + 'Z'; }
function hexes() {
  const cols = 50, w = W / cols, r = w / Math.sqrt(3); let p = '';
  for (let row = -2; row * r * 1.5 < H0 + r; row++) for (let col = -1; col <= cols; col++) {
    const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * r * 1.5;
    p += `<polygon points="${[...Array(6)].map((_, k) => { const a = Math.PI / 180 * (60 * k - 30); return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' ')}"/>`;
  } return p;
}

// Fosfoetanolamina: H2N–CH2–CH2–O–P(=O)(OH)2  (fórmula estrutural em traço)
function molecula(x, y, s, op) {
  const N = [x, y], C1 = [x + s * .87, y - s * .5], C2 = [x + s * 1.73, y], O1 = [x + s * 2.6, y - s * .5], P = [x + s * 3.46, y];
  const Od = [P[0], P[1] - s * 1.0], OH1 = [P[0] + s * .87, P[1] + s * .5], OH2 = [P[0] - s * .1, P[1] + s * 1.0];
  const gap = s * .26; // folga das ligações perto dos rótulos de átomo
  const seg = (a, b, ga, gb) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    return `<line x1="${(a[0] + ux * ga).toFixed(1)}" y1="${(a[1] + uy * ga).toFixed(1)}" x2="${(b[0] - ux * gb).toFixed(1)}" y2="${(b[1] - uy * gb).toFixed(1)}"/>`; };
  let g = `<g fill="none" stroke="#FFFFFF" stroke-opacity="${op}" stroke-width="1.8" stroke-linecap="round">`;
  g += seg(N, C1, gap * 1.3, 0) + seg(C1, C2, 0, 0) + seg(C2, O1, 0, gap) + seg(O1, P, gap, gap);
  // P=O dupla
  g += `<line x1="${P[0] - 3}" y1="${P[1] - gap}" x2="${Od[0] - 3}" y2="${Od[1] + gap}"/><line x1="${P[0] + 3}" y1="${P[1] - gap}" x2="${Od[0] + 3}" y2="${Od[1] + gap}"/>`;
  g += seg(P, OH1, gap, gap * 1.1) + seg(P, OH2, gap, gap);
  g += `</g>`;
  // vértices de carbono com brilho
  g += [C1, C2].map(c => `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="3.2" fill="#9DB8F0" fill-opacity="${Math.min(1, op + .25)}"/>`).join('');
  const lab = (s2, p, anchor, dy = 0) => txt(F6, s2, p[0], p[1] + s * .2 + dy, s * .5, `fill="#FFFFFF" fill-opacity="${Math.min(1, op + .3)}"`, anchor);
  g += lab('H₂N', [N[0] + s * .12, N[1]], 'end') + lab('O', O1, 'middle') + lab('P', P, 'middle') + lab('O', Od, 'middle') + lab('OH', [OH1[0] - s * .1, OH1[1]], 'start') + lab('OH', [OH2[0], OH2[1] + s * .12], 'middle');
  return g;
}

function topo(base, amp, k, ph) { let d = ''; for (let x = 0; x <= W; x += 8) { const y = base + amp * Math.sin(2 * Math.PI * k * x / W + ph) + amp * .3 * Math.sin(2 * Math.PI * (k * 2 + 1) * x / W + ph * 1.6); d += (x ? 'L' : 'M') + x + ',' + y.toFixed(1); } return d; }
const forma = (base, amp, k, ph) => topo(base, amp, k, ph) + `L${W},${H}L0,${H}Z`;
function faixa(forte, estilo) {
  const op = forte ? .42 : .26;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
  <linearGradient id="fx_base" x1="0" x2="1"><stop offset="0" stop-color="#081634"/><stop offset=".22" stop-color="#0C2152"/><stop offset=".5" stop-color="#1A4699"/><stop offset=".78" stop-color="#0C2152"/><stop offset="1" stop-color="#081634"/></linearGradient>
  <radialGradient id="fx_glow" cx="50%" cy="45%" r="34%" gradientTransform="translate(0 0) scale(1 1)"><stop offset="0" stop-color="#4A7FE6" stop-opacity=".55"/><stop offset="1" stop-color="#4A7FE6" stop-opacity="0"/></radialGradient>
  <linearGradient id="fx_v" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".25" stop-color="#000" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
  <linearGradient id="fx_silk" x1="0" x2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".02"/><stop offset=".5" stop-color="#FFFFFF" stop-opacity=".10"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".02"/></linearGradient>
  <linearGradient id="fx_red" x1="0" x2="1"><stop offset="0" stop-color="#D7263D" stop-opacity=".5"/><stop offset=".5" stop-color="#FF3B55"/><stop offset="1" stop-color="#D7263D" stop-opacity=".5"/></linearGradient>
<clipPath id="fx_clip"><path d="${forma(TOP + 10, 14, 2, .9)}"/></clipPath>
</defs>
${estilo === 'dupla' ? `<path id="onda_fundo" d="${forma(TOP - 4, 16, 2, 2.1)}" fill="#2A5BD7" fill-opacity=".35"/>` : ''}
<g clip-path="url(#fx_clip)"><g id="conteudo" transform="translate(0 ${TOP})">
<g id="degrade"><rect y="-${TOP}" width="${W}" height="${H}" fill="url(#fx_base)"/><rect y="-${TOP}" width="${W}" height="${H}" fill="url(#fx_glow)"/></g>
<g id="hexagonos" fill="none" stroke="#FFFFFF" stroke-opacity=".06" stroke-width="1">${hexes()}</g>
<g id="ondas">
  <path d="${ribbon(92, 132, 12, 3, 1.1)}" fill="url(#fx_silk)"/>
  <path d="${ribbon(104, 146, 10, 2, 2.3)}" fill="#FFFFFF" fill-opacity=".04"/>
  <path d="${wave(108, 12, 3, 1.1)}" fill="none" stroke="url(#fx_red)" stroke-width="2.4"/>
  <path d="${wave(118, 10, 2, 2.3)}" fill="none" stroke="#9DB8F0" stroke-opacity=".5" stroke-width="1.2"/>
  <path d="${wave(128, 8, 3, .2)}" fill="none" stroke="#FFFFFF" stroke-opacity=".2" stroke-width="1"/>
  <path d="${wave(14, 6, 2, .4)}" fill="none" stroke="#9DB8F0" stroke-opacity=".3" stroke-width="1"/>
</g>
<g id="formula_1">${molecula(640, 64, 38, op)}</g>
<g id="formula_2">${molecula(1320, 62, 38, op)}</g>
<g id="sombra_borda"><rect width="${W}" height="${H0}" fill="url(#fx_v)"/></g>
</g></g>
${estilo === 'dupla' ? '' : `<path id="linha_vermelha_topo" d="${topo(TOP + 10, 14, 2, .9)}" fill="none" stroke="#E1283F" stroke-width="3"/>`}
<path id="brilho_borda" d="${topo(TOP + 13, 14, 2, .9)}" fill="none" stroke="#9DB8F0" stroke-opacity=".45" stroke-width="1.2"/>
</svg>`;
}

fs.mkdirSync(path.join(dir, 'faixa'), { recursive: true });
fs.writeFileSync(path.join(dir, 'faixa', 'faixa_ondulada_linha_vermelha.svg'), faixa(false, 'linha'));
fs.writeFileSync(path.join(dir, 'faixa', 'faixa_ondulada_dupla.svg'), faixa(false, 'dupla'));
console.log('ok');

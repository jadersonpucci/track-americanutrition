// Faixa de baixo do D3 Vitamin with K2 and A (traço fino, estilo V7):
//  vaga 1: fórmula estrutural do colecalciferol (vitamina D3) — anéis C/D, trieno 5,7,10(19), anel A com 3-OH, cadeia lateral;
//  vaga 2: sol estilizado (raios finos, um em vermelho) com arcos de horizonte e brilhos.
const rad = d => d * Math.PI / 180;

function colecalciferol(L = 40) {
  const add = (p, a, l = L) => [p[0] + l * Math.cos(rad(a)), p[1] + l * Math.sin(rad(a))];
  const hx = (c, a) => [c[0] + L * Math.cos(rad(a)), c[1] + L * Math.sin(rad(a))];
  // anel C (hexágono) e D (pentágono, fundido na aresta C13–C14)
  const cC = [0, 0];
  const C13 = hx(cC, 330), C14 = hx(cC, 30), C8 = hx(cC, 90), C9 = hx(cC, 150), C11 = hx(cC, 210), C12 = hx(cC, 270);
  const R5 = L / (2 * Math.sin(rad(36))), r5 = L / (2 * Math.tan(rad(36))), cD = [C13[0] + r5, 0];
  const p5 = a => [cD[0] + R5 * Math.cos(rad(a)), R5 * Math.sin(rad(a))];
  const C15 = p5(72), C16 = p5(0), C17 = p5(-72);
  const C18 = add(C13, -90);
  // cadeia lateral em C17: C20(–C21) –C22–C23–C24–C25(–C26)(–C27)
  const C20 = add(C17, -60), C21 = add(C20, -120), C22 = add(C20, 0), C23 = add(C22, -60), C24 = add(C23, 0), C25 = add(C24, -60), C26 = add(C25, 0), C27 = add(C25, -120);
  // trieno: C8=C7–C6=C5 ; anel A
  const C7 = add(C8, 90), C6 = add(C7, 150), C5 = add(C6, 90);
  const cA = [C5[0] - L * Math.cos(rad(30)), C5[1] + L / 2];
  const C4 = hx(cA, 30), C3 = hx(cA, 90), C2 = hx(cA, 150), C1 = hx(cA, 210), C10 = hx(cA, 270);
  const C19 = add(C10, -150), O3 = add(C3, 90);
  const lig = (a, b, d = 0) => ({ a, b, d });
  const bonds = [
    lig(C8, C9), lig(C9, C11), lig(C11, C12), lig(C12, C13), lig(C13, C14), lig(C14, C8),
    lig(C14, C15), lig(C15, C16), lig(C16, C17), lig(C17, C13), lig(C13, C18),
    lig(C17, C20), lig(C20, C21), lig(C20, C22), lig(C22, C23), lig(C23, C24), lig(C24, C25), lig(C25, C26), lig(C25, C27),
    lig(C8, C7, 1), lig(C7, C6), lig(C6, C5, -1),
    lig(C5, C4), lig(C4, C3), lig(C3, C2), lig(C2, C1), lig(C1, C10), lig(C10, C5), lig(C10, C19, 1), lig(C3, O3),
  ];
  const nos = [C8, C9, C11, C12, C13, C14, C15, C16, C17, C20, C22, C23, C24, C25, C7, C6, C5, C4, C3, C2, C1, C10].map(p => ({ p, t: 'c' }))
    .concat([C18, C21, C26, C27, C19].map(p => ({ p, t: 'pq' }))).concat([{ p: O3, t: 'O' }]);
  return { bonds, nos };
}
function desenhaD3(cor, red, giro = 38) {
  const m = colecalciferol();
  const cx = m.nos.reduce((s, n) => s + n.p[0], 0) / m.nos.length, cy = m.nos.reduce((s, n) => s + n.p[1], 0) / m.nos.length;
  const rot = p => { const a = rad(giro), x = p[0] - cx, y = p[1] - cy; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
  const line = (a, b, off = 0, enc = 0) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, ox = -uy * off, oy = ux * off;
    return `<line x1="${(a[0] + ox + ux * enc).toFixed(1)}" y1="${(a[1] + oy + uy * enc).toFixed(1)}" x2="${(b[0] + ox - ux * enc).toFixed(1)}" y2="${(b[1] + oy - uy * enc).toFixed(1)}"/>`; };
  let g = `<g fill="none" stroke="${cor}" stroke-width="2.6" stroke-linecap="round">`;
  m.bonds.forEach(({ a, b, d }) => { const A = rot(a), B = rot(b); g += line(A, B); if (d) g += line(A, B, 6.5 * d, 4); });
  g += '</g>';
  const pts = m.nos.map(n => ({ p: rot(n.p), t: n.t }));
  pts.forEach(({ p, t }) => { const [x, y] = p.map(v => v.toFixed(1));
    if (t === 'O') g += `<circle cx="${x}" cy="${y}" r="7" fill="${red}"/>`;
    else if (t === 'pq') g += `<circle cx="${x}" cy="${y}" r="3.4" fill="none" stroke="${cor}" stroke-width="1.8"/>`;
    else g += `<circle cx="${x}" cy="${y}" r="4.4" fill="${cor}"/>`; });
  const xs = pts.map(n => n.p[0]), ys = pts.map(n => n.p[1]);
  return { g, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
}
function brilho(x, y, s, cor, op) {
  return `<path d="M${x},${y - s} Q${x + s * 0.18},${y - s * 0.18} ${x + s},${y} Q${x + s * 0.18},${y + s * 0.18} ${x},${y + s} Q${x - s * 0.18},${y + s * 0.18} ${x - s},${y} Q${x - s * 0.18},${y - s * 0.18} ${x},${y - s}Z" fill="${cor}" opacity="${op}"/>`;
}
function sol(cx, cy, r, cor, red) {
  // halos concêntricos
  let g = '';
  [[2.7, .07], [2.25, .11], [1.85, .16]].forEach(([f, op]) => g += `<circle cx="${cx}" cy="${cy}" r="${(r * f).toFixed(1)}" fill="${cor}" opacity="${op}"/>`);
  // raios em triângulo afinado (como no logo do sol do produto), alternando longos e curtos; um vermelho
  const n = 20;
  for (let i = 0; i < n; i++) {
    const a = rad(360 / n * i - 90), longo = i % 2 === 0, w = rad(longo ? 5.2 : 4.2), r1 = r * 1.22, r2 = r * (longo ? 2.35 : 1.8);
    const p = (ang, rr) => `${(cx + rr * Math.cos(ang)).toFixed(1)},${(cy + rr * Math.sin(ang)).toFixed(1)}`;
    g += `<path d="M${p(a - w, r1)} L${p(a, r2)} L${p(a + w, r1)} Q${p(a, r1 * 0.97)} ${p(a - w, r1)}Z" fill="${i === 6 ? red : cor}" opacity="${i === 6 ? .95 : longo ? .85 : .6}"/>`;
  }
  // núcleo: anel + disco
  g += `<circle cx="${cx}" cy="${cy}" r="${(r * 1.06).toFixed(1)}" fill="none" stroke="${cor}" stroke-width="2.2" opacity=".9"/>`;
  g += `<circle cx="${cx}" cy="${cy}" r="${(r * 0.86).toFixed(1)}" fill="${cor}" opacity=".95"/>`;
  return g;
}
function faixaD3(vagas, cor = '#FFFFFF', red = '#FF4D63') {
  const [a0, a1] = vagas[0], cxa = (a0 + a1) / 2;
  const m = desenhaD3(cor, red), [bx0, by0, bx1, by1] = m.box;
  const alt = 92, k = Math.min(alt / (by1 - by0), (a1 - a0 - 40) / (bx1 - bx0)), larg = (bx1 - bx0) * k;
  const tx = cxa - larg / 2 - bx0 * k, ty = 57 - ((by0 + by1) / 2) * k;
  let g1 = `<g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${k.toFixed(4)})" opacity=".62">${m.g}</g>`;
  const [b0, b1] = vagas[1], cxb = (b0 + b1) / 2;
  let g2 = sol(cxb, 56, 20, cor, red);
  // arcos de horizonte e brilhos
  [[0.40, .35], [0.62, .22]].forEach(([f, op]) => { const w = (b1 - b0) * f; g2 += `<path d="M${(cxb - w).toFixed(1)},${(92).toFixed(1)} Q${cxb},${(62).toFixed(1)} ${(cxb + w).toFixed(1)},${(92).toFixed(1)}" fill="none" stroke="${cor}" stroke-width="1.4" opacity="${op}"/>`; });
  [[b0 + 40, 30, 7, .6], [b0 + 90, 78, 5, .45], [b1 - 60, 28, 6, .55], [b1 - 30, 74, 8, .7]].forEach(([x, y, s, op]) => g2 += brilho(x, y, s, cor, op));
  return [g1, g2];
}
// sol para marca-d'água (um único path, cor chapada)
function marcaSol(cx, cy, r, cor) {
  const n = 16; let d = '';
  for (let i = 0; i < n; i++) { const a = rad(360 / n * i - 90), w = rad(7), r1 = r * 1.18, r2 = r * (i % 2 ? 1.55 : 1.85);
    d += `M${(cx + r1 * Math.cos(a - w)).toFixed(1)},${(cy + r1 * Math.sin(a - w)).toFixed(1)} L${(cx + r2 * Math.cos(a)).toFixed(1)},${(cy + r2 * Math.sin(a)).toFixed(1)} L${(cx + r1 * Math.cos(a + w)).toFixed(1)},${(cy + r1 * Math.sin(a + w)).toFixed(1)}Z `; }
  d += `M${cx - r},${cy} A${r},${r} 0 1 0 ${cx + r},${cy} A${r},${r} 0 1 0 ${cx - r},${cy}Z`;
  return `<path id="marca_dagua_sol" d="${d}" fill="${cor}"/>`;
}
module.exports = { faixaD3, marcaSol, colecalciferol };

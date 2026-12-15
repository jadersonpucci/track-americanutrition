// Faixa de baixo do Life Hair (traço fino, estilo V7):
//  vaga 1: fórmula estrutural da biotina (vitamina B7) — anel ureído + anel tiolano + cadeia do ácido valérico;
//  vaga 2: fios de cabelo ondulados (um em vermelho de destaque) com brilhos.
const rad = d => d * Math.PI / 180;

function biotina(L = 40) {
  const R = L / (2 * Math.sin(rad(36))), r = L / (2 * Math.tan(rad(36)));
  const P = (cx, a) => [cx + R * Math.cos(rad(a)), R * Math.sin(rad(a))];
  // anel da esquerda (ureído): C3a, N3, C2, N1, C6a ; anel da direita (tiolano): C3a, C4, S, C6, C6a
  const C3a = P(-r, -36), C6a = P(-r, 36), N3 = P(-r, -108), C2 = P(-r, 180), N1 = P(-r, 108);
  const C4r = [r + R * Math.cos(rad(-72)), R * Math.sin(rad(-72))], S = [r + R, 0], C6 = [r + R * Math.cos(rad(72)), R * Math.sin(rad(72))];
  const add = (p, a) => [p[0] + L * Math.cos(rad(a)), p[1] + L * Math.sin(rad(a))];
  const O2 = add(C2, 180);
  const c1 = add(C4r, -30), c2 = add(c1, 30), c3 = add(c2, -30), c4 = add(c3, 30), Cc = add(c4, -30), Od = add(Cc, -90), Oh = add(Cc, 30);
  const bonds = [
    { a: C3a, b: N3 }, { a: N3, b: C2 }, { a: C2, b: N1 }, { a: N1, b: C6a }, { a: C6a, b: C3a },
    { a: C3a, b: C4r }, { a: C4r, b: S }, { a: S, b: C6 }, { a: C6, b: C6a },
    { a: C2, b: O2, dupla: true, lado: 1 },
    { a: C4r, b: c1 }, { a: c1, b: c2 }, { a: c2, b: c3 }, { a: c3, b: c4 }, { a: c4, b: Cc }, { a: Cc, b: Od, dupla: true, lado: -1 }, { a: Cc, b: Oh },
  ];
  const nos = [
    ...[C3a, C6a, C2, C4r, C6, c1, c2, c3, c4, Cc].map(p => ({ p, tipo: 'c' })),
    { p: N3, tipo: 'N' }, { p: N1, tipo: 'N' }, { p: S, tipo: 'S' }, { p: O2, tipo: 'O' }, { p: Od, tipo: 'O' }, { p: Oh, tipo: 'O' },
  ];
  return { bonds, nos };
}
function desenhaBiotina(cor, red) {
  const m = biotina(); let g = `<g fill="none" stroke="${cor}" stroke-width="2.6" stroke-linecap="round">`;
  const line = (a, b, off = 0, enc = 0) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, ox = -uy * off, oy = ux * off;
    return `<line x1="${(a[0] + ox + ux * enc).toFixed(1)}" y1="${(a[1] + oy + uy * enc).toFixed(1)}" x2="${(b[0] + ox - ux * enc).toFixed(1)}" y2="${(b[1] + oy - uy * enc).toFixed(1)}"/>`; };
  m.bonds.forEach(({ a, b, dupla, lado }) => { g += line(a, b); if (dupla) g += line(a, b, 6.5 * (lado || 1), 4); });
  g += '</g>';
  m.nos.forEach(({ p, tipo }) => {
    const [x, y] = p.map(v => v.toFixed(1));
    if (tipo === 'O') g += `<circle cx="${x}" cy="${y}" r="7" fill="${red}"/>`;
    else if (tipo === 'N') g += `<circle cx="${x}" cy="${y}" r="7.5" fill="#FFFFFF" fill-opacity="0"/><circle cx="${x}" cy="${y}" r="6.6" fill="none" stroke="${cor}" stroke-width="2.4"/><circle cx="${x}" cy="${y}" r="2.4" fill="${cor}"/>`;
    else if (tipo === 'S') g += `<circle cx="${x}" cy="${y}" r="8.5" fill="${cor}"/><circle cx="${x}" cy="${y}" r="4" fill="none" stroke="${red}" stroke-width="2"/>`;
    else g += `<circle cx="${x}" cy="${y}" r="4.4" fill="${cor}"/>`;
  });
  const xs = m.nos.map(n => n.p[0]), ys = m.nos.map(n => n.p[1]);
  return { g, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
}
function brilho(x, y, s, cor, op) {
  return `<path d="M${x},${y - s} Q${x + s * 0.18},${y - s * 0.18} ${x + s},${y} Q${x + s * 0.18},${y + s * 0.18} ${x},${y + s} Q${x - s * 0.18},${y + s * 0.18} ${x - s},${y} Q${x - s * 0.18},${y - s * 0.18} ${x},${y - s}Z" fill="${cor}" opacity="${op}"/>`;
}
// fios de cabelo: ondas suaves, espessura afinando nas pontas (vários traços sobrepostos)
function fios(x0, x1, cor, red) {
  let g = '';
  const n = 9, W = x1 - x0;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y0 = 30 + t * 52, fase = i * 0.55, amp = 14 + 6 * Math.sin(i * 1.7);
    let d = ''; const pts = 40;
    for (let j = 0; j <= pts; j++) { const u = j / pts, x = x0 + W * u, y = y0 + amp * Math.sin(2 * Math.PI * (u * 1.15) + fase) * Math.sin(Math.PI * (0.15 + 0.85 * u)) - 10 * u;
      d += (j ? ' L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1); }
    const destaque = i === 5;
    const op = destaque ? 0.95 : (0.28 + 0.5 * Math.abs(Math.sin(i * 1.3)));
    g += `<path d="${d}" fill="none" stroke="${destaque ? red : cor}" stroke-width="${destaque ? 2 : 1.3 + 0.9 * Math.abs(Math.cos(i))}" stroke-linecap="round" opacity="${op.toFixed(2)}"/>`;
  }
  [[0.18, 28, 9, .8], [0.42, 92, 6, .55], [0.63, 22, 7, .7], [0.86, 70, 10, .85], [0.95, 34, 5, .5]].forEach(([u, y, s, op]) => g += brilho(x0 + W * u, y, s, cor, op));
  return g;
}
function faixaLifeHair(vagas, cor = '#FFFFFF', red = '#FF4D63') {
  const [a0, a1] = vagas[0], cx = (a0 + a1) / 2;
  const m = desenhaBiotina(cor, red), [bx0, by0, bx1, by1] = m.box;
  const alt = 86, k = alt / (by1 - by0), larg = (bx1 - bx0) * k;
  const tx = cx - larg / 2 - bx0 * k, ty = 56 - ((by0 + by1) / 2) * k;
  let g1 = `<g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${k.toFixed(4)})" opacity=".62">${m.g}</g>`;
  [[a0 + 40, 30, 7, .6], [a0 + 70, 84, 5, .4], [a1 - 50, 26, 6, .55], [a1 - 25, 80, 8, .7]].forEach(([x, y, s, op]) => g1 += brilho(x, y, s, cor, op));
  const [b0, b1] = vagas[1];
  return [g1, fios(b0 + 10, b1 - 10, cor, red)];
}
module.exports = { faixaLifeHair, biotina };

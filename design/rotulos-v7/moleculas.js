// Fórmulas estruturais (traço 2D, estilo V7) dos ativos de cada produto, para a faixa de baixo.
// Carbono = vértice do zigue-zague; O = nó vermelho; ligação dupla = traço paralelo interno.
const L = 40, DX = L * Math.cos(Math.PI / 6), DY = L / 2;

// ácido graxo: carboxila (C1) + cadeia com duplas nas posições dadas (numeradas a partir do C1)
function acidoGraxo(nC, duplas) {
  const C = []; for (let i = 0; i < nC; i++) C.push([i * DX, i % 2 ? -DY : 0]);   // C1 em baixo, C2 em cima...
  const O1 = [C[0][0], C[0][1] - L];             // C1=O (para cima)
  const O2 = [C[0][0] - DX, C[0][1] + DY];        // C1–OH (para baixo/esquerda)
  const bonds = []; for (let i = 0; i < nC - 1; i++) bonds.push([C[i], C[i + 1], duplas.includes(i + 1)]);
  bonds.push([C[0], O1, true]); bonds.push([C[0], O2, false]);
  const nos = C.map((p, i) => ({ p, tipo: (duplas.includes(i + 1) || duplas.includes(i)) ? 'cheio' : 'peq' }));
  nos.push({ p: O1, tipo: 'O' }, { p: O2, tipo: 'O' });
  return { bonds, nos, centro: [(nC - 1) * DX / 2 - DX / 2, 0] };
}
const ESTRUTURAS = {
  EPA: () => acidoGraxo(20, [5, 8, 11, 14, 17]),      // 20:5 ômega-3
  DHA: () => acidoGraxo(22, [4, 7, 10, 13, 16, 19]),  // 22:6 ômega-3
};

function desenha(nome, cor = '#FFFFFF', red = '#FF4D63') {
  const m = ESTRUTURAS[nome](); let g = '';
  const line = (a, b, off = 0, enc = 0) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, ox = -uy * off, oy = ux * off;
    return `<line x1="${(a[0] + ox + ux * enc).toFixed(1)}" y1="${(a[1] + oy + uy * enc).toFixed(1)}" x2="${(b[0] + ox - ux * enc).toFixed(1)}" y2="${(b[1] + oy - uy * enc).toFixed(1)}"/>`; };
  g += `<g fill="none" stroke="${cor}" stroke-width="2.6" stroke-linecap="round">`;
  m.bonds.forEach(([a, b, dupla]) => {
    g += line(a, b);
    if (dupla) { // traço interno: para o lado de dentro do zigue-zague (abaixo se a ligação sobe, acima se desce)
      const lado = (b[1] < a[1] || (b[0] === a[0])) ? 6 : -6; g += line(a, b, lado, 7); }
  });
  g += `</g>`;
  m.nos.forEach(({ p, tipo }) => {
    if (tipo === 'O') g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="7" fill="${red}"/>`;
    else if (tipo === 'cheio') g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.6" fill="${cor}"/>`;
    else g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.4" fill="none" stroke="${cor}" stroke-width="1.8"/>`;
  });
  const xs = m.nos.map(n => n.p[0]), ys = m.nos.map(n => n.p[1]);
  return { g, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
}
module.exports = { desenha, ESTRUTURAS };

// Fórmulas estruturais (traço 2D, estilo V7) dos ativos de cada produto, para a faixa de baixo.
// Ácidos graxos ômega-3 desenhados em conformação "em ondas": toda ligação dupla é cis (a cadeia dobra nela),
// como nos desenhos de livro-texto. Carbono = vértice; O = nó vermelho; dupla = traço paralelo do lado de dentro.
const L = 40, R60 = Math.PI / 3;

// giros (±60°) em cada carbono interno C2..C(n-1); escolhidos por busca (sem cruzar, forma aberta, duplas cis)
const CONF = {
  EPA: { n: 20, duplas: [5, 8, 11, 14, 17], giros: [1, 1, -1, -1, -1, 1, 1, 1, -1, -1, -1, 1, 1, 1, -1, -1, -1, 1] },
  DHA: { n: 22, duplas: [4, 7, 10, 13, 16, 19], giros: [1, 1, -1, -1, -1, 1, 1, 1, -1, -1, -1, 1, 1, 1, -1, -1, -1, 1, 1, -1] },
};

function acidoGraxo({ n, duplas, giros }) {
  const C = [[0, 0]]; let a = -30 * Math.PI / 180; const a0 = a;
  for (let i = 1; i < n; i++) { const p = C[i - 1]; C.push([p[0] + L * Math.cos(a), p[1] + L * Math.sin(a)]); if (i < n - 1) a += giros[i - 1] * R60; }
  // carboxila no C1: C=O para cima/esquerda, OH para baixo
  const Od = [C[0][0] + L * Math.cos(a0 + Math.PI + R60), C[0][1] + L * Math.sin(a0 + Math.PI + R60)];
  const Oh = [C[0][0] + L * Math.cos(a0 + Math.PI - R60), C[0][1] + L * Math.sin(a0 + Math.PI - R60)];
  const bonds = [];
  for (let i = 0; i < n - 1; i++) {
    const dupla = duplas.includes(i + 1);
    // lado de dentro da dupla cis = lado onde estão os vizinhos (C[i-1] e C[i+2])
    let lado = 0;
    if (dupla) { const viz = C[i - 1] || C[i + 2]; const mx = (C[i][0] + C[i + 1][0]) / 2, my = (C[i][1] + C[i + 1][1]) / 2;
      const dx = C[i + 1][0] - C[i][0], dy = C[i + 1][1] - C[i][1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
      lado = ((viz[0] - mx) * nx + (viz[1] - my) * ny) > 0 ? 1 : -1; }
    bonds.push({ a: C[i], b: C[i + 1], dupla, lado });
  }
  bonds.push({ a: C[0], b: Od, dupla: true, lado: 1, carbonila: true });
  bonds.push({ a: C[0], b: Oh, dupla: false });
  const sp2 = new Set(); duplas.forEach(k => { sp2.add(k - 1); sp2.add(k); }); sp2.add(0);
  const nos = C.map((p, i) => ({ p, tipo: sp2.has(i) ? 'cheio' : 'peq' }));
  nos.push({ p: Od, tipo: 'O' }, { p: Oh, tipo: 'O' });
  return { bonds, nos };
}

function desenha(nome, cor = '#FFFFFF', red = '#FF4D63') {
  const m = acidoGraxo(CONF[nome]); let g = '';
  const line = (a, b, off = 0, enc = 0) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, ox = -uy * off, oy = ux * off;
    return `<line x1="${(a[0] + ox + ux * enc).toFixed(1)}" y1="${(a[1] + oy + uy * enc).toFixed(1)}" x2="${(b[0] + ox - ux * enc).toFixed(1)}" y2="${(b[1] + oy - uy * enc).toFixed(1)}"/>`; };
  g += `<g fill="none" stroke="${cor}" stroke-width="2.6" stroke-linecap="round">`;
  m.bonds.forEach(({ a, b, dupla, lado }) => { g += line(a, b); if (dupla) g += line(a, b, 6.5 * lado, 8); });
  g += `</g>`;
  m.nos.forEach(({ p, tipo }) => {
    if (tipo === 'O') g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="7" fill="${red}"/>`;
    else if (tipo === 'cheio') g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.6" fill="${cor}"/>`;
    else g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.4" fill="none" stroke="${cor}" stroke-width="1.8"/>`;
  });
  const xs = m.nos.map(n => n.p[0]), ys = m.nos.map(n => n.p[1]);
  return { g, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
}
module.exports = { desenha, CONF };

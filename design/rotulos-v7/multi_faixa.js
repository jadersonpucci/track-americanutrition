// Faixa de baixo do Vitamins & Minerals Premium:
//  vaga 1: fórmula estrutural do ácido ascórbico (vitamina C) — anel de lactona de 5 membros, enodiol, cadeia lateral com 2 OH;
//  vaga 2: fica livre no SVG (os "ladrilhos" de minerais Ca, Mg, Fe, Zn, Se entram pelo html_extra, para o texto virar contorno).
const { desenhaMolecula } = require('./propolis_faixa.js');
const rad = d => d * Math.PI / 180;
function ascorbico(L = 40) {
  const R = L / (2 * Math.sin(rad(36))), c = [0, 0];
  const V = a => [R * Math.cos(rad(a)), R * Math.sin(rad(a))];
  const O1 = V(270), C2 = V(342), C3 = V(54), C4 = V(126), C5 = V(198);
  const ext = (p, a) => [p[0] + L * Math.cos(rad(a)), p[1] + L * Math.sin(rad(a))];
  const O2 = ext(C2, 342), O3 = ext(C3, 54), O4 = ext(C4, 126);
  const C6 = ext(C5, 228), O6 = ext(C6, 168), C7 = ext(C6, 288 - 60), O7 = ext(C7, 168);
  const bonds = [
    { a: O1, b: C2 }, { a: C2, b: C3 }, { a: C3, b: C4, dupla: true, dentro: true, c }, { a: C4, b: C5 }, { a: C5, b: O1 },
    { a: C2, b: O2, dupla: true, lado: 1 }, { a: C3, b: O3 }, { a: C4, b: O4 },
    { a: C5, b: C6 }, { a: C6, b: O6 }, { a: C6, b: C7 }, { a: C7, b: O7 }
  ];
  const nos = [C2, C3, C4, C5, C6, C7].map(p => ({ p, tipo: 'cheio' })).concat([O1, O2, O3, O4, O6, O7].map(p => ({ p, tipo: 'O' })));
  // gira para ficar deitada (cadeia lateral para a esquerda, carbonila para a direita)
  const t = rad(-18), Rt = q => [q[0] * Math.cos(t) - q[1] * Math.sin(t), q[0] * Math.sin(t) + q[1] * Math.cos(t)];
  const m = new Map(), r = q => { if (!m.has(q)) m.set(q, Rt(q)); return m.get(q); };
  return { bonds: bonds.map(b => ({ ...b, a: r(b.a), b: r(b.b), c: b.c && r(b.c) })), nos: nos.map(n => ({ ...n, p: r(n.p) })), centro: r(c) };
}
function faixaMulti(vagas, cor = '#FFFFFF', red = '#FF4D63') {
  const [x0, x1] = vagas[0], cx = (x0 + x1) / 2;
  const m = desenhaMolecula(ascorbico(), cor, red), [bx0, by0, bx1, by1] = m.box;
  const alt = 96, k = alt / (by1 - by0), larg = (bx1 - bx0) * k;
  const tx = cx - larg / 2 - bx0 * k + 10, ty = 58 - ((by0 + by1) / 2) * k;
  return [`<g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${k.toFixed(4)})" opacity=".62">${m.g}</g>`, ''];
}
// ladrilhos de minerais (HTML absoluto em coordenadas da página, pt = px). Cores chapadas (sem opacidade) por causa do Illustrator.
function ladrilhosHTML({ x0 = 2420, x1 = 3230, cy = 1702, lado = 88, borda = '#CFCBEC', texto = '#FFFFFF', sub = '#DCD9F2', red = '#FF4D63', linha = '#A9A3D6' } = {}) {
  const el = [['20', 'Ca', 'CALCIUM'], ['12', 'Mg', 'MAGNESIUM'], ['26', 'Fe', 'IRON'], ['30', 'Zn', 'ZINC'], ['34', 'Se', 'SELENIUM']];
  const n = el.length, passo = (x1 - x0 - lado) / (n - 1), dy = [10, -12, 10, -12, 10];
  const pos = el.map((_, i) => [x0 + i * passo, cy - lado / 2 + dy[i]]);
  let svg = `<svg style="position:absolute;left:0;top:0;width:4252px;height:1985px;overflow:visible" viewBox="0 0 4252 1985">`;
  for (let i = 0; i < n - 1; i++) { const [ax, ay] = pos[i], [bx, by] = pos[i + 1];
    svg += `<line x1="${ax + lado + 6}" y1="${ay + lado / 2}" x2="${bx - 6}" y2="${by + lado / 2}" stroke="${linha}" stroke-width="2.2" stroke-dasharray="2 8" stroke-linecap="round"/>`; }
  svg += `</svg>`;
  const tiles = el.map(([z, s, nome], i) => { const [x, y] = pos[i], cB = i === 3 ? red : borda;
    return `<div style="position:absolute;left:${x}px;top:${y}px;width:${lado}px;height:${lado}px;box-sizing:border-box;border:2.6px solid ${cB};border-radius:12px;color:${texto};font-family:Inter">` +
      `<div style="position:absolute;left:8px;top:5px;font-size:14px;font-weight:600;color:${sub}">${z}</div>` +
      `<div style="position:absolute;left:0;right:0;top:22px;text-align:center;font-size:42px;font-weight:700;line-height:1">${s}</div>` +
      `<div style="position:absolute;left:0;right:0;bottom:7px;text-align:center;font-size:11.5px;font-weight:600;letter-spacing:1.2px;color:${sub}">${nome}</div></div>`; }).join('');
  return svg + tiles;
}
module.exports = { faixaMulti, ascorbico, ladrilhosHTML };

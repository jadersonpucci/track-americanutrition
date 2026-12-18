// Desenho da faixa de baixo do Green Propolis (traço fino, estilo V7):
//  vaga 1: fórmula estrutural do artepillin C (ácido 3,5-diprenil-4-hidroxicinâmico) entre alvéolos de favo;
//  vaga 2: ramos de alecrim-do-campo (Baccharis dracunculifolia, origem botânica da própolis verde),
//          abelhas em voo com trilha pontilhada e gotas de resina.
// Coordenadas = unidades do conteúdo da faixa (a faixa já desloca 28 para baixo).
const R60 = Math.PI / 3, rad = d => d * Math.PI / 180;

// ---------- artepillin C ----------
function artepilina(L = 40) {
  // anel com C1 à direita (0°) e C4 à esquerda (180°); prenilas em C3 (120°) e C5 (240°), OH em C4
  const P = a => [L * Math.cos(rad(a)), L * Math.sin(rad(a))];
  const anel = [0, 60, 120, 180, 240, 300].map(P);           // C1..C6
  const add = (p, ang) => [p[0] + L * Math.cos(rad(ang)), p[1] + L * Math.sin(rad(ang))];
  const bonds = [], nos = [];
  // anel aromático: duplas alternadas (C1=C2, C3=C4, C5=C6) desenhadas por dentro
  for (let i = 0; i < 6; i++) bonds.push({ a: anel[i], b: anel[(i + 1) % 6], dupla: i % 2 === 0, dentro: true });
  // cadeia propenoica em C1: C1–Ca=Cb–C(=O)OH, zigue-zague para a direita
  const Ca = add(anel[0], -30), Cb = add(Ca, 30), Cc = add(Cb, -30), Od = add(Cc, -90), Oh = add(Cc, 30);
  bonds.push({ a: anel[0], b: Ca }, { a: Ca, b: Cb, dupla: true, lado: 1 }, { a: Cb, b: Cc }, { a: Cc, b: Od, dupla: true, lado: -1 }, { a: Cc, b: Oh });
  // OH em C4
  const O4 = add(anel[3], 180); bonds.push({ a: anel[3], b: O4 });
  // prenila: –CH2–CH=C(CH3)2 ; em C3 desce/para a esquerda, em C5 sobe/para a esquerda (espelhada)
  const prenila = (c, s) => { const p1 = add(c, s * 120), p2 = add(p1, s * 180 === 180 ? 180 : -180), p3 = add(p2, s * 120), m1 = add(p3, 180), m2 = add(p3, s * 60);
    bonds.push({ a: c, b: p1 }, { a: p1, b: p2 }, { a: p2, b: p3, dupla: true, lado: s }, { a: p3, b: m1 }, { a: p3, b: m2 });
    return [p1, p2, p3, m1, m2]; };
  const pr1 = prenila(anel[2], 1), pr2 = prenila(anel[4], -1);
  anel.forEach(p => nos.push({ p, tipo: 'cheio' }));
  [Ca, Cb, Cc].forEach(p => nos.push({ p, tipo: 'cheio' }));
  [...pr1, ...pr2].forEach((p, i) => nos.push({ p, tipo: i % 5 === 2 || i % 5 === 1 ? 'cheio' : 'peq' }));
  [Od, Oh, O4].forEach(p => nos.push({ p, tipo: 'O' }));
  return { bonds, nos, centro: [0, 0] };
}


// ---------- crisina (5,7-di-hidroxiflavona): flavonoide marcador da própolis de álamo (própolis amarela/marrom) ----------
function crisina(L = 40) {
  const P = (c, a) => [c[0] + L * Math.cos(rad(a)), c[1] + L * Math.sin(rad(a))];
  const cA = [0, 0], cC = [L * Math.sqrt(3), 0];
  const C8 = P(cA, -90), C8a = P(cA, -30), C4a = P(cA, 30), C5 = P(cA, 90), C6 = P(cA, 150), C7 = P(cA, 210);
  const O1 = P(cC, -90), C2 = P(cC, -30), C3 = P(cC, 30), C4 = P(cC, 90);
  const C1b = P(C2, -30), cB = P(C1b, -30);
  const B = [150, 210, 270, 330, 30, 90].map(a => P(cB, a));          // B[0] = C1'
  const O4 = P(C4, 90), O5 = P(C5, 90), O7 = P(C7, 210);
  const bonds = [
    { a: C4a, b: C5 }, { a: C5, b: C6, dupla: true, dentro: true, c: cA }, { a: C6, b: C7 }, { a: C7, b: C8, dupla: true, dentro: true, c: cA }, { a: C8, b: C8a },
    { a: C8a, b: C4a, dupla: true, dentro: true, c: cA },
    { a: C8a, b: O1 }, { a: O1, b: C2 }, { a: C2, b: C3, dupla: true, dentro: true, c: cC }, { a: C3, b: C4 }, { a: C4, b: C4a },
    { a: C4, b: O4, dupla: true, lado: 1 }, { a: C5, b: O5 }, { a: C7, b: O7 }, { a: C2, b: B[0] }
  ];
  for (let i = 0; i < 6; i++) bonds.push({ a: B[i], b: B[(i + 1) % 6], dupla: i % 2 === 0, dentro: true, c: cB });
  const nos = [];
  [C8, C8a, C4a, C5, C6, C7, C2, C3, C4, ...B].forEach(p => nos.push({ p, tipo: 'cheio' }));
  [O1, O4, O5, O7].forEach(p => nos.push({ p, tipo: 'O' }));
  // gira 15° (forma mais achatada: cabe na altura da faixa sem o anel B encostar na borda ondulada)
  const t = rad(15), R = q => [q[0] * Math.cos(t) - q[1] * Math.sin(t), q[0] * Math.sin(t) + q[1] * Math.cos(t)];
  const mapa = new Map(); const rot = q => { if (!mapa.has(q)) mapa.set(q, R(q)); return mapa.get(q); };
  return { bonds: bonds.map(b => ({ ...b, a: rot(b.a), b: rot(b.b), c: b.c && rot(b.c) })), nos: nos.map(n => ({ ...n, p: rot(n.p) })), centro: rot(cA) };
}

function desenhaMolecula(m, cor, red) {
  const line = (a, b, off = 0, enc = 0) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, ox = -uy * off, oy = ux * off;
    return `<line x1="${(a[0] + ox + ux * enc).toFixed(1)}" y1="${(a[1] + oy + uy * enc).toFixed(1)}" x2="${(b[0] + ox - ux * enc).toFixed(1)}" y2="${(b[1] + oy - uy * enc).toFixed(1)}"/>`; };
  let g = `<g fill="none" stroke="${cor}" stroke-width="2.6" stroke-linecap="round">`;
  m.bonds.forEach(({ a, b, dupla, lado, dentro, c }) => {
    g += line(a, b);
    if (!dupla) return;
    let s = lado || 1;
    if (dentro) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      const cc = c || m.centro; s = ((cc[0] - mx) * (-dy / l) + (cc[1] - my) * (dx / l)) > 0 ? 1 : -1; }
    g += line(a, b, 6.5 * s, 8);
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

// ---------- favo ----------
function hex(cx, cy, r) { return Array.from({ length: 6 }, (_, i) => { const a = rad(60 * i + 30); return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' '); }
function favo(cx, cy, r, celulas, cor, sw) {
  // celulas: [[q, r, opacidade, cheio?]] em coordenadas axiais
  const w = Math.sqrt(3) * r;
  return celulas.map(([q, s, op, cheio]) => { const x = cx + w * (q + s / 2), y = cy + 1.5 * r * s;
    return `<polygon points="${hex(x, y, r * 0.9)}" fill="${cheio ? cor : 'none'}" fill-opacity="${cheio ? (op * 0.35).toFixed(2) : 0}" stroke="${cor}" stroke-width="${sw}" stroke-opacity="${op}" stroke-linejoin="round"/>`; }).join('');
}

function favoGrade(celulas, cor) {
  const r = 40 / Math.sqrt(3);
  return celulas.map(([c, l, op, cheio]) => { const x = 40 * c + (l % 2 ? 20 : 0), y = 34.641 * l;
    return `<polygon points="${hex(x, y, r)}" fill="${cheio ? cor : 'none'}" fill-opacity="${cheio ? (op * 0.35).toFixed(2) : 0}" stroke="${cor}" stroke-width="1.3" stroke-opacity="${op}" stroke-linejoin="round"/>`; }).join('');
}

// ---------- abelha ----------
function abelha(x, y, s, ang, cor, sw, op = 1) {
  const w = (sw / s).toFixed(3);
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang}) scale(${s})" opacity="${op}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">` +
    `<ellipse cx="-0.3" cy="-1.12" rx="0.42" ry="0.58" transform="rotate(-28 -0.3 -0.62)"/>` +            // asa de trás
    `<ellipse cx="0.22" cy="-1.08" rx="0.36" ry="0.5" transform="rotate(14 0.22 -0.62)"/>` +              // asa da frente
    `<ellipse cx="0" cy="0" rx="1.05" ry="0.62"/>` +                                                     // abdômen+tórax
    `<path d="M-0.35,-0.55 Q-0.45,0 -0.35,0.55 M0.05,-0.62 Q-0.05,0 0.05,0.62 M-0.72,-0.4 Q-0.8,0 -0.72,0.4"/>` + // listras
    `<circle cx="1.32" cy="-0.05" r="0.34"/>` +                                                          // cabeça
    `<path d="M1.5,-0.32 Q1.75,-0.75 2.05,-0.8 M1.42,-0.36 Q1.55,-0.85 1.8,-1"/>` +                      // antenas
    `<path d="M-1.05,0 L-1.4,0.05"/>` +                                                                  // ferrão
    `</g>`;
}

// ---------- ramo de alecrim-do-campo (folhas estreitas, alternadas) ----------
function ramo(x, y, comp, ang, cor, sw, op, seed = 1, espelho = false) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const n = 9; let g = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang})${espelho ? ' scale(-1 1)' : ''}" opacity="${op}" fill="none" stroke="${cor}" stroke-width="${sw}" stroke-linecap="round">`;
  const curva = t => [comp * t, -comp * 0.12 * Math.sin(Math.PI * t)];
  g += `<path d="M0,0 Q${(comp * 0.5).toFixed(1)},${(-comp * 0.24).toFixed(1)} ${comp.toFixed(1)},0"/>`;
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1), [px, py] = curva(t), lado = i % 2 ? -1 : 1, lf = comp * (0.2 - 0.1 * t) * (0.85 + r() * 0.3);
    const a = rad(lado * (38 + r() * 10)) , ex = px + lf * Math.cos(a), ey = py + lf * Math.sin(a);
    const cx1 = px + lf * 0.5 * Math.cos(a) - lado * lf * 0.12 * Math.sin(a), cy1 = py + lf * 0.5 * Math.sin(a) + lado * lf * 0.12 * Math.cos(a);
    const cx2 = px + lf * 0.5 * Math.cos(a) + lado * lf * 0.12 * Math.sin(a), cy2 = py + lf * 0.5 * Math.sin(a) - lado * lf * 0.12 * Math.cos(a);
    g += `<path d="M${px.toFixed(1)},${py.toFixed(1)} Q${cx1.toFixed(1)},${cy1.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} Q${cx2.toFixed(1)},${cy2.toFixed(1)} ${px.toFixed(1)},${py.toFixed(1)}"/>`;
  }
  const [tx, ty] = curva(1); g += `<path d="M${tx.toFixed(1)},${ty.toFixed(1)} q${(comp * 0.09).toFixed(1)},${(-comp * 0.05).toFixed(1)} ${(comp * 0.14).toFixed(1)},${(-comp * 0.01).toFixed(1)} q${(-comp * 0.05).toFixed(1)},${(comp * 0.05).toFixed(1)} ${(-comp * 0.14).toFixed(1)},${(comp * 0.01).toFixed(1)}"/>`;
  return g + '</g>';
}
function gota(x, y, h, cor, op, cheia) {
  const w = h * 0.62;
  return `<path d="M${x},${(y - h / 2).toFixed(1)} C${(x + w * 0.15).toFixed(1)},${(y - h * 0.2).toFixed(1)} ${(x + w / 2).toFixed(1)},${(y + h * 0.05).toFixed(1)} ${(x + w / 2).toFixed(1)},${(y + h * 0.2).toFixed(1)} A${(w / 2).toFixed(1)},${(w / 2).toFixed(1)} 0 0 1 ${(x - w / 2).toFixed(1)},${(y + h * 0.2).toFixed(1)} C${(x - w / 2).toFixed(1)},${(y + h * 0.05).toFixed(1)} ${(x - w * 0.15).toFixed(1)},${(y - h * 0.2).toFixed(1)} ${x},${(y - h / 2).toFixed(1)}Z" fill="${cheia ? cor : 'none'}" stroke="${cor}" stroke-width="1.4" opacity="${op}"/>`;
}


// gota pendurada (escorrendo de um alvéolo): pescoço fino e bulbo redondo
function gotaPend(x, y0, Lg, wd, cor, op) {
  const rb = wd * 0.95, yb = y0 + Lg - rb, f = v => v.toFixed(1);
  return `<path d="M${f(x - wd)},${f(y0)} C${f(x - wd * 0.35)},${f(y0 + Lg * 0.15)} ${f(x - wd * 0.3)},${f(yb - rb * 1.2)} ${f(x - rb)},${f(yb)} ` +
    `A${f(rb)},${f(rb)} 0 0 0 ${f(x + rb)},${f(yb)} C${f(x + wd * 0.3)},${f(yb - rb * 1.2)} ${f(x + wd * 0.35)},${f(y0 + Lg * 0.15)} ${f(x + wd)},${f(y0)}Z" fill="${cor}" fill-opacity="${op}"/>`;
}
// vaga 2 alternativa: uma abelha em voo (trilha pontilhada) indo para um favo com própolis escorrendo
function vagaFavoMel(x0, x1, cor, red) {
  let g = '';
  const fc = x0 + (x1 - x0) * 0.6;                       // centro do favo
  const c0 = Math.round((fc - 60) / 40) + 2;                 // coluna inicial na grade da faixa (passo 40)
  const r = 40 / Math.sqrt(3);
  // linha 1 (y 34.6, deslocada 20) com 4 alvéolos; linha 2 (y 69.3) com 3 — encaixados na grade do fundo
  const cel = [[c0 - 1, 1, .5], [c0, 1, .7, 1], [c0 + 1, 1, .6], [c0 + 2, 1, .45, 1], [c0, 2, .55, 1], [c0 + 1, 2, .6], [c0 + 2, 2, .35]];
  g += favoGrade(cel, cor);
  const px = (c, l) => 40 * c + (l % 2 ? 20 : 0), py = l => 34.641 * l + r;   // vértice de baixo do alvéolo
  g += gotaPend(px(c0 - 1, 1), py(1) - 2, 34, 6, cor, .5);
  g += gotaPend(px(c0 + 2, 1) + 0, py(1) - 2, 26, 5, cor, .42);
  // abelha grande, única, voando em direção ao favo
  const bx = x0 + 120, by = 62;
  g += `<path d="M${x0 + 4},96 C${x0 + 30},74 ${bx - 70},90 ${bx - 30},70" fill="none" stroke="${cor}" stroke-width="1.6" stroke-dasharray="1.5 7" stroke-linecap="round" opacity=".55"/>`;
  g += abelha(bx, by, 18, -10, cor, 1.8, .92);
  return g;
}

function faixaPropolis(vagas, cor = '#FFFFFF', red = '#FF4D63', molecula = 'artepilina', vaga2 = 'ramos') {
  const out = [];
  // ---- vaga 1: favo à esquerda + artepillin C + favo à direita
  {
    const [x0, x1] = vagas[0], cx = (x0 + x1) / 2;
    const m = desenhaMolecula(molecula === 'crisina' ? crisina() : artepilina(), cor, red), [bx0, by0, bx1, by1] = m.box;
    const alt = molecula === 'crisina' ? 92 : 112, k = alt / (by1 - by0), larg = (bx1 - bx0) * k;
    const tx = cx - larg / 2 - bx0 * k + 20, ty = (molecula === 'crisina' ? 72 : 56) - ((by0 + by1) / 2) * k;
    let g = `<g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${k.toFixed(4)})" opacity=".62">${m.g}</g>`;
    // alvéolos destacados encaixados EXATAMENTE na grade de hexágonos do fundo da faixa (r 23.094, passo 40 × 34.641)
    const esq = [[9, 1, .55], [10, 1, .4, 1], [9, 2, .45], [10, 2, .3], [8, 2, .22], [11, 1, .2]];
    const dir = [[21, 1, .35], [21, 2, .25, 1], [22, 2, .18]];
    g += favoGrade(esq, cor) + favoGrade(dir, cor);
    out.push(g);
  }
  if (vaga2 === 'favo_mel') { out.push(vagaFavoMel(vagas[1][0], vagas[1][1], cor, red)); return out; }
  // ---- vaga 2: ramos + abelhas em voo + gotas de resina
  {
    const [x0, x1] = vagas[1];
    let g = '';
    g += ramo(x0 + 8, 100, 150, -20, cor, 1.4, .55, 7);
    g += ramo(x1 - 8, 98, 145, 20, cor, 1.4, .5, 11, true);
    // trilha de voo pontilhada entre as abelhas
    const ax = x0 + 205, bx = x1 - 200;
    g += `<path d="M${ax + 22},56 C${ax + 80},22 ${ax + 120},92 ${(ax + bx) / 2},58 S${bx - 70},22 ${bx - 24},40" fill="none" stroke="${cor}" stroke-width="1.3" stroke-dasharray="1.5 6" stroke-linecap="round" opacity=".5"/>`;
    g += abelha(ax, 62, 13, -14, cor, 1.5, .85);
    g += abelha(bx, 44, 15, 10, red, 1.6, .95);
    g += abelha((ax + bx) / 2 + 18, 84, 8.5, -8, cor, 1.2, .45);
    [[x0 + 120, 36, 12, .45, 1], [x0 + 150, 58, 8, .32, 0], [x1 - 112, 34, 11, .42, 0], [x1 - 138, 60, 8, .3, 1]].forEach(([x, y, h, op, ch]) => g += gota(x, y, h, cor, op, ch));
    out.push(g);
  }
  return out;
}
// marca-d'água central: favo com própolis escorrendo (um único path, para não ser apagado pelas zonas do kit)
function marcaFavo(cx, top, alt, cor) {
  const r = 112, w3 = Math.sqrt(3) * r, h = 1.5 * r, d = [];
  const cel = (x, y) => { const pts = Array.from({ length: 6 }, (_, i) => { const a = rad(60 * i + 30); return [x + r * 0.93 * Math.cos(a), y + r * 0.93 * Math.sin(a)]; });
    d.push('M' + pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' L') + 'Z'); };
  const y1 = top + r, linhas = [[-0.5, 0.5], [-1, 0, 1], [-0.5, 0.5]];
  const centros = [];
  linhas.forEach((ln, j) => ln.forEach(q => { const x = cx + q * w3, y = y1 + j * h; cel(x, y); centros.push([x, y, j]); }));
  const gota = (x, y0, Lg, wd) => { const rb = wd * 0.78, yb = y0 + Lg, f = v => v.toFixed(1);
    d.push(`M${f(x - wd)},${f(y0)} L${f(x + wd)},${f(y0)} C${f(x + wd * 0.7)},${f(y0 + Lg * 0.22)} ${f(x + wd * 0.34)},${f(y0 + Lg * 0.45)} ${f(x + wd * 0.36)},${f(yb - rb * 1.5)} ` +
      `C${f(x + wd * 0.4)},${f(yb - rb * 1.05)} ${f(x + rb)},${f(yb - rb * 0.7)} ${f(x + rb)},${f(yb)} A${f(rb)},${f(rb)} 0 0 1 ${f(x - rb)},${f(yb)} ` +
      `C${f(x - rb)},${f(yb - rb * 0.7)} ${f(x - wd * 0.4)},${f(yb - rb * 1.05)} ${f(x - wd * 0.36)},${f(yb - rb * 1.5)} C${f(x - wd * 0.34)},${f(y0 + Lg * 0.45)} ${f(x - wd * 0.7)},${f(y0 + Lg * 0.22)} ${f(x - wd)},${f(y0)}Z`); };
  // gotas saindo dos vértices de baixo dos alvéolos da base e de um alvéolo lateral
  const base = centros.filter(c => c[2] === 2), meio = centros.filter(c => c[2] === 1);
  gota(base[0][0], base[0][1] + r * 0.6, 250, 46); gota(base[1][0], base[1][1] + r * 0.6, 160, 40);
  return `<path id="marca_dagua_favo" d="${d.join(' ')}" fill="${cor}" fill-rule="nonzero"/>`;
}
module.exports = { marcaFavo, faixaPropolis, artepilina, crisina, desenhaMolecula, abelha };

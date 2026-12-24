// 18/12/2026 — ImunoFosfo Liquid, Kids e ImunoPet: tabela nova e textos (auditoria oficiais/AUDITORIA_2026-12-18.md).
// Decisões do Jaderson (18/12): minerais só do complexo de 2-aminoethyl phosphate, na mesma proporção do ImunoFosfo
// (650 mg ≙ Ca 93,9 · P 90,3 · Mg 5,06 · Zn 0,93 mg); niacina = niacinamide, B12 = methylcobalamin; Liquid 2× ao dia
// (niacina 33,6 mg/dia, abaixo do UL de 35 mg); Kids "4 years and older"; letra do mesmo tamanho; "Store away" vai para a
// faixa de baixo onde faltar espaço. A origem dos nutrientes fica na lista de ingredientes (21 CFR 101.36(d)), porque
// não cabe dentro da tabela nesses rótulos pequenos.
// Uso: node ajusta_liquidos.js [slug]   -> oficiais/ajustados/<slug>.svg
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const dir = __dirname, OF = path.join(dir, 'oficiais'), OUT = path.join(OF, 'ajustados'), TMP = path.join(dir, '_tmp_liq');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });

const porMg = { Ca: 78 / 540, P: 75 / 540, Mg: 4.2 / 540, Zn: 0.77 / 540 }, DV = { Ca: 1300, P: 1250, Mg: 420, Zn: 11 };
const mg = (v) => (v >= 10 ? Math.round(v) : (Math.round(v * 10) / 10).toFixed(1)) + ' mg';
function minerais(complexo, comDV) {
  const q = Object.fromEntries(Object.entries(porMg).map(([k, v]) => [k, v * complexo]));
  const r = (v) => (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
  const pc = (k) => Math.round(r(q[k]) / DV[k] * 100);
  const L = [['Calcium', mg(q.Ca), pc('Ca') + ' %'], ['Phosphorus', mg(q.P), pc('P') + ' %']];
  if (!comDV || pc('Mg') >= 2) L.push(['Magnesium', mg(q.Mg), pc('Mg') + ' %']);   // < 2 % VD não se declara (101.36(b)(2)(i))
  L.push(['Zinc', mg(q.Zn), pc('Zn') + ' %']);
  return L.map(l => comDV ? l : l.slice(0, 2));
}
const INGR = (sabor) => `Purified water, 2-aminoethyl phosphate complex (calcium, magnesium & zinc salts), glycerin, niacinamide,${sabor ? ' tangerine flavor,' : ''} potassium sorbate (preservative), methylcobalamin.`;

const CFG = {
  imunofosfo_liquid: {
    src: 'imunofosfo_liquid_oficial.svg', esc: 1,
    caixa: { d0: 'M2.77,72.14', v: 'v63.89', q: 'Q2.77,72.24,2.77,72.14', base: 72.14, fundo: 74.2 },
    tabela: { x: [5.8, 95.8], topo: 28.18, f: 3.82, nav: '#1D3E82', linha: '#C9D5EC', apagar: [4, 28.3, 97.5, 74.5],
      linhas: [['Niacin', '16.8 mg', '105 %'], ['Vitamin B12', '5 mcg', '208 %'], ...minerais(700, true), ['2-Aminoethyl Phosphate Complex', '700 mg', '†']],
      nota: '† Daily Value not established.' },
    mover: [{ reg: [3, 76, 52, 80], alvo: 'titulo' }],          // "— OTHER INGREDIENTS" (desce junto com a caixa)
    apagar: [[3, 81, 99, 86.5, 'texto'], [3, 88.2, 100, 97, 'armazenamento']],
    ingredientes: { x: 4, w: 94, f: 3.4, cor: '#22304F', texto: INGR(false) },
    armaz: { x: 14.6, y: [109.0, 112.25], f: 2.6, cor: '#FFFFFF', sol: { cx: 9.3, cy: 110.4, r: 1.05, raio: 2.65 },
      linhas: ['STORE AWAY FROM LIGHT, HEAT AND MOISTURE.', 'ONCE OPENED, CONSUME WITHIN 60 DAYS.'] },
    troca_digito: { faixa: [224, 11, 322, 15], de_indice: 18, molde_indice: 7 },   // "3 times" -> "2 times" (copia o "2" de "20 drops")
    limite_texto: 99, ingr_topo: 81.6
  },
  // ImunoPet: unidades do viewBox 5070,85 (×15,556 pt). Sem %VD (produto animal). Armazenamento já está na faixa.
  // A tabela encolhe (passo menor), e o título e os ingredientes sobem junto, para os 3 linhas caberem acima da faixa.
  imunopet: {
    src: 'imunopet_oficial.svg', M: 1, encolher: true,
    caixa: { abs: true, prefixo: 'M 73.00148 1238', limiar: 800, fundo: 1268.6 },
    tabela: { x: [120.2, 1519.8], topo: 553.8, f: 61.3, nav: '#006050', linha: '#C3DBD3', apagar: [100, 554.5, 1540, 1262], cab2: 'per mL',
      linhas: [['Niacin', '12 mg'], ['Vitamin B12', '3.6 mcg'], ...minerais(500, false).filter(l => l[0] !== 'Magnesium'), ['2-Aminoethyl Phosphate Complex', '500 mg']] },
    mover: [{ reg: [60, 1295, 800, 1350], alvo: 'titulo', extra: 14 }],
    apagar: [[60, 1370, 1580, 1440, 'texto']],
    ingredientes: { x: 75, w: 1482, f: 53.7, cor: '#1E3A34', texto: INGR(false) },
    // 18/12 (Jaderson): "Store away" mais baixo, até perto da linha vermelha, letra um pouco menor (igual ao Liquid)
    apagar_tudo: [[140, 1640, 245, 1750]],
    apagar_extra: [[270, 1630, 1600, 1756]],
    armaz: { x: 286, y: [1702, 1753], f: 41, cor: '#FFFFFF', sol: { cx: 190, cy: 1714, r: 19, raio: 42, traco: 6 },
      linhas: ['STORE AWAY FROM LIGHT, HEAT AND MOISTURE.', 'ONCE OPENED, CONSUME WITHIN 60 DAYS.'] },
    limite_texto: 1515, ingr_topo: 1368
  },
  // Kids: unidades em pt (11,5 × 4,5 cm). Sem Mg (1 % VD < 2 %). "4 years and older" (o "4" vem do telefone, mesma fonte).
  // O cartão do QR "scan for more info" encolhe (âncora no canto de baixo à esquerda) para os ingredientes caberem.
  imunofosfo_kids_2026: {
    src: 'imunofosfo_kids_2026_oficial.svg',
    caixa: { d0: 'M12.37,60.85', v: 'v52.83', q: 'Q12.37,60.93,12.37,60.85', base: 60.85, fundo: 62.5, clip: 'clippath-3' },
    tabela: { x: [14.9, 89.3], topo: 24.5, f: 3.26, nav: '#6083BB', linha: '#C9D5EC', apagar: [13, 24.6, 91, 62.2],
      linhas: [['Niacin', '12 mg', '75 %'], ['Vitamin B12', '3.6 mcg', '150 %'], ...minerais(500, true), ['2-Aminoethyl Phosphate Complex', '500 mg', '†']],
      nota: '† Daily Value not established.' },
    mover: [{ reg: [11, 63.5, 60, 67.2], alvo: 'titulo' }],
    apagar: [[11, 67.3, 92, 75.2, 'texto']],
    ingredientes: { x: 12.3, w: 79.4, f: 2.84, cor: '#6083BB', texto: INGR(true) },
    cartao: { reg: [0, 73.5, 47, 123.5], ancora: [5, 122.5], escala: 0.78 },
    troca_digito: { faixa: [224, 14, 322, 18.6], de_indice: 8, molde_faixa: [224, 64.4, 322, 68.6], molde_indice: 4 },
    limite_texto: 98, ingr_topo: 67.9
  }
};

const fontes = [400, 700, 800].map(w => `@font-face{font-family:'InterT';font-weight:${w};src:url(file://${dir}/fonts/Inter-${w}.ttf)}`).join('');

async function contorno(b, slug, W, H, M, montar, args) {
  const hf = path.join(TMP, slug + '.html');
  fs.writeFileSync(hf, `<html><head><meta charset="utf-8"><style>${fontes}html,body{margin:0;background:transparent}</style></head><body><canvas id="c" style="display:none"></canvas><svg id="s" xmlns="http://www.w3.org/2000/svg" width="${W * M}" height="${H * M}" viewBox="0 0 ${W * M} ${H * M}" style="position:absolute;left:0;top:0"></svg></body></html>`);
  const pg = await b.newPage({ viewport: { width: Math.ceil(W * M), height: Math.ceil(H * M) } });
  await pg.goto('file://' + hf); await pg.evaluate(() => Promise.all([400, 700, 800].map(w => document.fonts.load(`${w} 30px InterT`))));
  const info = await pg.evaluate(montar, args);
  const pdf = path.join(TMP, slug + '.pdf');
  await pg.pdf({ path: pdf, width: Math.ceil(W * M) + 'px', height: Math.ceil(H * M) + 'px', printBackground: false, pageRanges: '1' }); await pg.close();
  const raw = pdf.replace(/\.pdf$/, '.raw.svg'); execFileSync('pdftocairo', ['-svg', pdf, raw]);
  let s = fs.readFileSync(raw, 'utf8'); const g = {};
  s.replace(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"\/>\s*<\/g>/g, (m, id, d) => (g[id] = d, m));
  s = s.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([^"]+)" y="([^"]+)"\/>/g, (m, id, x, y) => g[id] !== undefined ? `<path transform="translate(${x},${y})" d="${g[id]}"/>` : '');
  s = s.replace(/<g id="glyph-[\d-]+">[\s\S]*?<\/g>/g, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  s = s.replace(/id="([^"]+)"/g, `id="n_${slug}_$1"`).replace(/url\(#([^)]+)\)/g, `url(#n_${slug}_$1)`).replace(/href="#([^"]+)"/g, `href="#n_${slug}_$1"`);
  return { svg: `<g id="novo_2026_12_18" transform="scale(${(4 / 3 / M).toFixed(6)})">${s}</g>`, info };
}

// desenha (no navegador) a tabela, os ingredientes e o armazenamento; M = fator de ampliação para o Chromium
function montar({ C, M, dy }) {
  const ctx = document.getElementById('c').getContext('2d');
  const w = (t, px, peso) => { ctx.font = `${peso} ${px}px InterT`; return ctx.measureText(t).width; };
  const T = (x, y, t, px, peso, anc, cor) => `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-family="InterT" font-weight="${peso}" font-size="${px.toFixed(3)}" fill="${cor}"${anc ? ` text-anchor="${anc}"` : ''}>${t.replace(/&/g, '&amp;')}</text>`;
  let s = '';
  const Tb = C.tabela, f = Tb.f * M, k = f / 30.5, fh = 0.826 * f, fn = 0.787 * f, cap = 0.727 * f, gap = 22 * k;
  const xL = Tb.x[0] * M, xR = Tb.x[1] * M, y0 = Tb.topo * M;
  const R = (y, h, cor) => `<rect x="${xL.toFixed(2)}" y="${y.toFixed(2)}" width="${(xR - xL).toFixed(2)}" height="${h.toFixed(2)}" fill="${cor}"/>`;
  const comDV = Tb.linhas[0].length === 3;
  const dvW = comDV ? Math.max(w('% Daily', fh, 700), w('Value', fh, 700), ...Tb.linhas.map(r => w(r[2], f, 400))) : 0;
  const amW = Math.max(w('Amount', fh, 700), w(Tb.cab2 || 'Per Serving', fh, 700), ...Tb.linhas.map(r => w(r[1], f, 400)));
  const xDV = xR, xAm = comDV ? xR - dvW - gap * 1.6 : xR, nomeMax = xAm - amW - gap * 1.4 - xL;
  const quebra = (t) => { if (w(t, f, 400) <= nomeMax) return [t]; const ps = t.split(' '); let a = ''; const o = []; for (const p of ps) { const c = a ? a + ' ' + p : p; if (w(c, f, 400) > nomeMax && a) { o.push(a); a = p; } else a = c; } o.push(a); return o; };
  const L = Tb.linhas.map(r => ({ nome: quebra(r[0]), q: r[1], dv: r[2] }));
  const hdrB1 = y0 + 14 * k + 0.727 * fh, hdrB2 = hdrB1 + 1.15 * fh, regra1 = hdrB2 + 12 * k;
  s += T(xAm, hdrB1, 'Amount', fh, 700, 'end', Tb.nav) + T(xAm, hdrB2, Tb.cab2 || 'Per Serving', fh, 700, 'end', Tb.nav);
  if (comDV) s += T(xDV, hdrB1, '% Daily', fh, 700, 'end', Tb.nav) + T(xDV, hdrB2, 'Value', fh, 700, 'end', Tb.nav);
  s += R(regra1, 2.3 * k, Tb.nav);
  const p = (C.passo || 1.25) * f;
  let y = regra1 + 2.3 * k;
  L.forEach((r, i) => { const h = p + (r.nome.length - 1) * 1.18 * f, lh = cap + (r.nome.length - 1) * 1.18 * f; const b = y + (h - lh) / 2 + cap;
    r.nome.forEach((t, j) => { s += T(xL + 3 * k, b + j * 1.18 * f, t, f, 400, '', Tb.nav); });
    s += T(xAm, b, r.q, f, 400, 'end', Tb.nav); if (comDV) s += T(xDV, b, r.dv, f, 400, 'end', Tb.nav);
    y += h; if (i < L.length - 1) s += R(y - 1.15 * k, 2.3 * k, Tb.linha); });
  const barra = 11.5 * k; s += R(y - 1.15 * k, barra, Tb.nav); y += barra - 1.15 * k;
  if (Tb.nota) { const nb = y + 9 * k + 0.727 * fn; s += T(xL + 3 * k, nb, Tb.nota, fn, 400, '', Tb.nav); y = nb + 0.3 * fn; }
  const fimTabela = y + 10 * k;   // borda de baixo da caixa
  // ingredientes (abaixo do título, que desce junto com a caixa)
  const I = C.ingredientes, fi = I.f * M, larg = I.w * M; const pal = I.texto.split(' '); let a = ''; const li = [];
  for (const p2 of pal) { const c = a ? a + ' ' + p2 : p2; if (w(c, fi, 400) > larg && a) { li.push(a); a = p2; } else a = c; } li.push(a);
  const iy0 = (C.ingr_y0 + dy) * M; li.forEach((t, j) => { s += T(I.x * M, iy0 + 0.727 * fi + j * 1.3 * fi, t, fi, 400, '', I.cor); });
  const fimIngr = iy0 + 0.727 * fi + (li.length - 1) * 1.3 * fi + 0.25 * fi;
  if (C.armaz) { const A = C.armaz; A.linhas.forEach((t, j) => { s += T(A.x * M, A.y[j] * M, t, A.f * M, 800, '', A.cor); });
    if (A.sol) { const S = A.sol, cx = S.cx * M, cy = S.cy * M; let raios = '';
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r1 = (S.r + 0.75) * M, r2 = S.raio * M;
        raios += `M${(cx + r1 * Math.cos(a)).toFixed(1)} ${(cy + r1 * Math.sin(a)).toFixed(1)}L${(cx + r2 * Math.cos(a)).toFixed(1)} ${(cy + r2 * Math.sin(a)).toFixed(1)}`; }
      s += `<circle cx="${cx}" cy="${cy}" r="${S.r * M}" fill="${A.cor}"/><path d="${raios}" stroke="${A.cor}" stroke-width="${(S.traco || 0.42) * M}" stroke-linecap="round" fill="none"/>`; } }
  document.getElementById('s').innerHTML = s;
  return { fimTabela: fimTabela / M, fimIngr: fimIngr / M, linhasIngr: li.length, nomes: L.map(r => r.nome.length) };
}

(async () => {
  const so = process.argv[2]; const b = await chromium.launch();
  for (const [slug, C] of Object.entries(CFG)) { if (so && so !== slug) continue;
    const txt = fs.readFileSync(path.join(OF, C.src), 'utf8').replace(/^<\?xml[^>]*>\s*/, '');
    const vb = txt.match(/viewBox="([^"]+)"/)[1].split(/[\s,]+/).map(Number), W = vb[2], H = vb[3], M = C.M || 20;
    // 1ª passada: mede onde a tabela termina (para saber quanto a caixa cresce)
    C.ingr_y0 = C.ingr_topo;
    let r1 = await contorno(b, slug, W, H, M, montar, { C, M, dy: 0 });
    const dy = C.encolher ? r1.info.fimTabela - C.caixa.fundo : Math.max(0, r1.info.fimTabela - C.caixa.fundo);
    const r = await contorno(b, slug, W, H, M, montar, { C, M, dy });
    const pg = await b.newPage({ viewport: { width: 1400, height: 600 } });
    await pg.setContent('<html><body style="margin:0">' + txt + '</body></html>', { timeout: 300000 });
    const out = await pg.evaluate(({ C, dy, NOVO }) => {
      const s = document.querySelector('svg'), vb = s.viewBox.baseVal, rr = s.getBoundingClientRect(), q = vb.width / rr.width;
      const folhas = () => [...s.querySelectorAll('path,use,rect,line,polyline,polygon,circle,ellipse,text,image')].filter(e => !e.closest('defs,clipPath,mask,symbol,pattern'));
      const bb = (e) => { const b = e.getBoundingClientRect(); return { x: (b.left - rr.left) * q, y: (b.top - rr.top) * q, w: b.width * q, h: b.height * q }; };
      const dentro = (b, z) => b.x >= z[0] && b.y >= z[1] && b.x + b.w <= z[2] && b.y + b.h <= z[3];
      const log = {};
      const desloca = (e, tx, ty) => { const t = e.getAttribute('transform') || ''; e.setAttribute('transform', `translate(${tx} ${ty}) ${t}`.trim()); };
      // ícone do armazenamento: guarda antes de apagar a região
      let icones = [];
      if (C.armaz && C.armaz.icone) { const z = C.armaz.icone.reg; icones = folhas().filter(e => { const b = bb(e); return (b.w > 0 || b.h > 0) && dentro(b, z); });
        const x0 = Math.min(...icones.map(e => bb(e).x)), y0 = Math.min(...icones.map(e => bb(e).y));
        icones.forEach(e => { desloca(e, C.armaz.icone.x - x0, C.armaz.icone.y - y0); if ((e.getAttribute('fill') || '') !== 'none') e.setAttribute('fill', C.armaz.cor); if (e.getAttribute('stroke') && e.getAttribute('stroke') !== 'none') e.setAttribute('stroke', C.armaz.cor); e.dataset.manter = '1'; }); log.icone = icones.length; }
      // troca de dígito: copia um glifo da mesma linha (mesma fonte) para o lugar do outro
      if (C.troca_digito) { const z = C.troca_digito.faixa; const gl = folhas().filter(e => { const b = bb(e); return b.w > 0 && dentro(b, z) && b.h > 1; }).sort((a, b2) => bb(a).x - bb(b2).x);
        const z2 = C.troca_digito.molde_faixa || z; const gm = folhas().filter(e => { const b = bb(e); return b.w > 0 && dentro(b, z2) && b.h > 1; }).sort((a, b2) => bb(a).x - bb(b2).x);
        const velho = gl[C.troca_digito.de_indice], molde = gm[C.troca_digito.molde_indice]; const bv = bb(velho), bm = bb(molde);
        const k2 = bv.h / bm.h; const novo = molde.cloneNode(true);
        const t0 = novo.getAttribute('transform') || ''; novo.setAttribute('transform', `translate(${bv.x} ${bv.y + bv.h}) scale(${k2.toFixed(4)}) translate(${-bm.x} ${-(bm.y + bm.h)}) ${t0}`.trim());
        velho.parentNode.insertBefore(novo, velho); velho.remove(); log.digito = 'ok ' + k2.toFixed(3); }
      if (C.cartao) { const Z = C.cartao; const [ax, ay] = Z.ancora; let nc = 0;
        folhas().forEach(e => { const b = bb(e); if ((b.w || b.h) && dentro(b, Z.reg)) { const t = e.getAttribute('transform') || ''; e.setAttribute('transform', `translate(${ax} ${ay}) scale(${Z.escala}) translate(${-ax} ${-ay}) ${t}`.trim()); e.dataset.manter = '1'; nc++; } });
        log.cartao = nc; }
      // apaga tabela antiga, texto dos ingredientes e armazenamento
      let n = 0; const regs = [C.tabela.apagar, ...C.apagar.map(a => a.slice(0, 4)), ...(C.apagar_extra || [])];
      folhas().forEach(e => { const b = bb(e); if ((b.w || b.h) && (C.apagar_tudo || []).some(z => dentro(b, z))) { e.remove(); n++; } });
      folhas().forEach(e => { if (e.dataset.manter) return; const b = bb(e); if (!b.w && !b.h) return; if (regs.some(z => dentro(b, z)) && (e.getAttribute('fill') || '') !== 'none') { e.remove(); n++; } });
      log.apagados = n;
      // desce o título "OTHER INGREDIENTS"
      for (const m of C.mover) { folhas().forEach(e => { const b = bb(e); if (b.w && dentro(b, m.reg) && (e.getAttribute('fill') || '') !== 'none') desloca(e, 0, dy + (m.extra || 0)); }); }
      // estica a caixa da tabela
      if (C.caixa.abs) { const cx = [...s.querySelectorAll('path')].find(e => (e.getAttribute('d') || '').startsWith(C.caixa.prefixo));
        if (cx) { const nums = cx.getAttribute('d').replace(/([MLCZ])/g, ' $1 ').trim().split(/[\s,]+/); let cmd = '', i = 0, out = [];
          for (const t of nums) { if (/^[A-Za-z]$/.test(t)) { cmd = t; i = 0; out.push(t); continue; } let v = parseFloat(t); if (i % 2 === 1 && v > C.caixa.limiar) v += dy; out.push(v.toFixed(4)); i++; }
          cx.setAttribute('d', out.join(' ')); log.caixa = 'ajustada ' + dy.toFixed(1); } }
      if (C.caixa.clip) { const rc = s.querySelector('clipPath#' + C.caixa.clip + ' rect'); if (rc) rc.setAttribute('height', (parseFloat(rc.getAttribute('height')) + dy).toFixed(2)); }
      const cxs = C.caixa.d0 ? [...s.querySelectorAll('path')].filter(e => (e.getAttribute('d') || '').startsWith(C.caixa.d0)) : [];
      for (const cx of cxs) { const d = cx.getAttribute('d'); const yb = C.caixa.base + dy;
        cx.setAttribute('d', d.replace(C.caixa.d0, C.caixa.d0.split(',')[0] + ',' + yb.toFixed(2)).replace(C.caixa.v, 'v' + (parseFloat(C.caixa.v.slice(1)) + dy).toFixed(2))
          .replace(C.caixa.q, C.caixa.q.replace(/,([\d.]+),([\d.]+),([\d.]+)$/, (m0, a, x2, y2) => `,${(parseFloat(a) + dy).toFixed(2)},${x2},${(parseFloat(y2) + dy).toFixed(2)}`)));
        log.caixa = 'esticada ' + dy.toFixed(2); }
      const fr = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${NOVO}</svg>`, 'image/svg+xml').documentElement;
      [...fr.childNodes].forEach(c => s.appendChild(document.importNode(c, true)));
      icones.forEach(e => delete e.dataset.manter); s.querySelectorAll('[data-manter]').forEach(e => e.removeAttribute('data-manter'));
      return { log, svg: new XMLSerializer().serializeToString(s) }; }, { C, dy, NOVO: r.svg });
    await pg.close();
    fs.writeFileSync(path.join(OUT, slug + '.svg'), '<?xml version="1.0" encoding="UTF-8"?>\n' + out.svg);
    console.log(slug, JSON.stringify(out.log), '| tabela termina', r.info.fimTabela.toFixed(1), '| caixa +', dy.toFixed(1), '| ingredientes', r.info.linhasIngr, 'linhas, terminam em', r.info.fimIngr.toFixed(1), '(limite', C.limite_texto + ')', '| linhas por nome', r.info.nomes.join(','));
  }
  await b.close();
})();

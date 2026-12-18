// 18/12/2026 — rótulos V7 (cápsulas/softgels 150 × 70 mm): troca a tabela Supplement Facts, refaz o parágrafo de
// ingredientes quando preciso e acrescenta "Distributed by:" (auditoria oficiais/AUDITORIA_2026-12-18.md).
// Mesmo método do ajusta_omega3.js, com uma configuração por produto.
// Uso: node ajusta_v7.js <slug>   -> oficiais/ajustados/<slug>.svg
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const dir = __dirname, OF = path.join(dir, 'oficiais'), OUT = path.join(OF, 'ajustados'), TMP = path.join(dir, '_tmp_v7');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });

const CFG = {
  // Vitamins & Minerals: tabela em duas colunas, mais compacta (passo 42); mcg RAE e mg NE; a origem dos 21 nutrientes
  // vai para a lista de ingredientes (101.36(d)), com as formas comuns escolhidas pelo Jaderson (18/12).
  // Ordem por peso ESTIMADA pelas quantidades da tabela: conferir com o fabricante.
  multivitamin: { src: 'multivitamin_oficial.svg', nav: '#100E26', linha: '#CCCAEB', txt: '#1B1839',
    tab: { split: true, x: [118, 1338], cols: [[118, 714], [772, 1338]], divisor: [741, 2], topo: 323, fundoOrig: 1037, passo: 40, f: 28,
      apagar: [100, 321.5, 1360, 1070],
      linhas: [[['Vitamin A', '155 mcg RAE', '17 %'], ['Vitamin C', '40 mg', '44 %'], ['Vitamin D', '3.3 mcg', '17 %'], ['Vitamin E', '6.7 mg', '45 %'],
          ['Thiamin', '0.93 mg', '78 %'], ['Riboflavin', '1.1 mg', '85 %'], ['Niacin', '12 mg NE', '75 %'], ['Vitamin B6', '1.3 mg', '76 %'],
          ['Folate (132 mcg folic acid)', '224 mcg DFE', '56 %'], ['Vitamin B12', '2 mcg', '83 %'], ['Biotin', '30 mcg', '100 %'], ['Pantothenic acid', '4 mg', '80 %']],
        [['Calcium', '564 mg', '43 %'], ['Iron', '9.2 mg', '51 %'], ['Iodine', '100 mcg', '67 %'], ['Magnesium', '200 mg', '48 %'], ['Zinc', '7 mg', '64 %'],
          ['Selenium', '34 mcg', '62 %'], ['Copper', '0.9 mg', '100 %'], ['Manganese', '2.2 mg', '96 %'], ['Chromium', '35 mcg', '100 %'], ['Molybdenum', '45 mcg', '100 %']]] },
    caixa: [{ prefixo: 'M 1.996094 719.226562', limiar: 400, escala: 1.333333 }, { prefixo: 'M 0.998904 478.998767', limiar: 250, escala: 2.0 }],
    ingr: { x: 80.5, topo: 1143.3, w: 1285, f: 27.9, passo: 37.5, linhasOrig: 1, apagar: [60, 1135, 1380, 1180],
      partes: [['Calcium carbonate, magnesium oxide, microcrystalline cellulose, gelatin (capsule), ferrous bisglycinate, ascorbic acid, silicon dioxide, zinc bisglycinate, niacinamide, d-alpha tocopheryl acetate, manganese sulfate, copper gluconate, calcium pantothenate, pyridoxine hydrochloride, thiamine mononitrate, riboflavin, retinyl palmitate, chromium picolinate, folic acid, potassium iodide, sodium molybdate, sodium selenite, D-biotin, cholecalciferol, cyanocobalamin.', 400]] },
    blocos: [{ reg: [60, 1085, 700, 1125], fixo: true }, { reg: [60, 1190, 1300, 1280], aperta: 6 }, { reg: [60, 1285, 1380, 1500], aperta: 12 }],
    clips: [['c_clip-4', 1300]],   // o recorte do conteúdo terminava em y 1467 e cortava a advertência deslocada
    nome: [3060, 1000, 3600, 1070], dist: 'AUTO' },
  // Propolis Extract: formas comuns (Jaderson, 18/12) para os nutrientes sem origem; mcg RAE e mg NE. Valores iguais.
  propolis_extract: { src: 'propolis_extract_oficial.svg', nav: '#2F2207', linha: '#ECE0C9', txt: '#3B301A',
    tab: { x: [117.4, 1161.5], topo: 319.5, fundoRegras: 1038.5, f: 23.6, apagar: [100, 320.2, 1185, 1105],
      linhas: [['Vitamin A (as retinol)', '600 mcg RAE', '67 %'], ['Vitamin C (as ascorbic acid)', '90 mg', '100 %'],
        ['Vitamin D3 (as cholecalciferol)', '50 mcg (2,000 IU)', '250 %'], ['Vitamin E (as tocopherol)', '5 mg', '33 %'],
        ['Thiamin (as thiamine mononitrate)', '1.2 mg', '100 %'], ['Riboflavin', '1.3 mg', '100 %'],
        ['Niacin (as niacinamide)', '8 mg NE', '50 %'], ['Vitamin B6 (as pyridoxine)', '1.3 mg', '76 %'],
        ['Folate (240 mcg folic acid)', '400 mcg DFE', '100 %'], ['Vitamin B12 (as cobalamin)', '2.4 mcg', '100 %'],
        ['Biotin (as D-biotin)', '30 mcg', '100 %'], ['Pantothenic Acid (as calcium pantothenate)', '2.5 mg', '50 %'],
        ['Zinc (as zinc bisglycinate)', '7 mg', '64 %'], ['Selenium (as sodium selenite)', '34 mcg', '62 %'],
        ['Propolis Extract', '650 mg', '†'], ['  Total Phenolic Compounds', '100 mg', '†']],
      nota: '† Daily Value not established.' },
    nome: [3060, 1000, 3600, 1070], dist: 'AUTO' },
  // Green Propolis: tabela já certa (vitamina E = 10 mg de vitamina E ativa, confirmado pelo Jaderson; riboflavina é a
  // própria fonte). Só o "Distributed by:".
  green_propolis: { src: 'green_propolis_oficial.svg', nome: [3060, 1000, 3600, 1070], dist: 'AUTO' },
  // Life Hair: formas "comuns" escolhidas pelo Jaderson (18/12) para os nutrientes sem origem; niacina em mg NE e
  // vitamina A em mcg RAE (101.9(c)(8)(iv)). Valores e %VD iguais.
  lifehair: { src: 'lifehair_oficial.svg', nav: '#200B2A', linha: '#E2C9EC', txt: '#3B2B44',
    tab: { x: [117.4, 1161.5], topo: 319.5, fundoRegras: 999.1, f: 23.6, apagar: [100, 320.2, 1185, 1066],
      linhas: [['Vitamin A (as retinol)', '600 mcg RAE', '67 %'], ['Vitamin C (as ascorbic acid)', '45 mg', '50 %'],
        ['Vitamin E (as d-alpha tocopherol)', '10 mg', '67 %'], ['Thiamin (as thiamine mononitrate)', '1.2 mg', '100 %'],
        ['Riboflavin', '1.3 mg', '100 %'], ['Niacin (as niacinamide)', '16 mg NE', '100 %'], ['Vitamin B6 (as pyridoxine)', '1.3 mg', '76 %'],
        ['Folate (240 mcg folic acid)', '400 mcg DFE', '100 %'], ['Vitamin B12 (as cobalamin)', '2.4 mcg', '100 %'],
        ['Biotin (as D-biotin)', '30 mcg', '100 %'], ['Pantothenic Acid (as calcium pantothenate)', '5 mg', '100 %'],
        ['Iron (as ferrous bisglycinate)', '7 mg', '39 %'], ['Zinc (as zinc bisglycinate)', '7 mg', '64 %'],
        ['Selenium (as sodium selenite)', '34 mcg', '62 %'], ['Silicon (as silicon dioxide)', '1 mg', '†']],
      nota: '† Daily Value not established.' },
    nome: [3060, 1000, 3600, 1070], dist: 'AUTO' },
  // D3: vitamina A em mcg RAE (101.9(c)(8)(iv)); resto igual. Sem nota (todos os nutrientes têm %VD).
  d3k2a: { src: 'd3k2a_oficial.svg', nav: '#391C09', linha: '#ECD7C9', txt: '#472F1F',
    tab: { x: [123.8, 1154.3], topo: 356.9, fundoRegras: 624.9, f: 30.5, apagar: [100, 357.5, 1180, 664],
      linhas: [['Vitamin A (as retinol)', '600 mcg RAE', '67 %'], ['Vitamin D3 (as cholecalciferol)', '50 mcg (2,000 IU)', '250 %'],
        ['Vitamin K2 (as menaquinone)', '65 mcg', '54 %']] },
    nome: [3060, 1000, 3600, 1070], dist: '#805234' }
};
const SLUG = process.argv[2]; const C = CFG[SLUG]; if (!C) throw new Error('slug? ' + Object.keys(CFG).join(', '));
const SRC = path.join(OF, C.src);

const fontes = [400, 700].map(w => `@font-face{font-family:'InterT';font-weight:${w};src:url(file://${dir}/fonts/Inter-${w}.ttf)}`).join('');

(async () => {
  const b = await chromium.launch();
  const txt = fs.readFileSync(SRC, 'utf8').replace(/^<\?xml[^>]*>\s*/, '');
  const vb = txt.match(/viewBox="([^"]+)"/)[1].split(/[\s,]+/).map(Number), W = vb[2], H = vb[3];
  // posição do nome da empresa
  const pg = await b.newPage({ viewport: { width: 1600, height: 800 } });
  await pg.setContent('<html><body style="margin:0">' + txt + '</body></html>', { timeout: 300000 });
  const nome = await pg.evaluate((z) => { const s = document.querySelector('svg'), vb = s.viewBox.baseVal, r = s.getBoundingClientRect(), q = vb.width / r.width;
    let x = 1e9, y = 1e9, h = 0; s.querySelectorAll('path,use').forEach(e => { if (e.closest('defs,clipPath,mask,symbol,pattern')) return; const b = e.getBoundingClientRect(); if (!b.width) return;
      const bx = (b.left - r.left) * q, by = (b.top - r.top) * q, bw = b.width * q, bh = b.height * q;
      if (bx >= z[0] && by >= z[1] && bx + bw <= z[2] && by + bh <= z[3]) { x = Math.min(x, bx); y = Math.min(y, by); h = Math.max(h, bh); } });
    let cor = ''; s.querySelectorAll('path,use').forEach(e => { if (cor || e.closest('defs,clipPath,mask,symbol,pattern')) return; const b = e.getBoundingClientRect(); if (!b.width) return;
      const by = (b.top - r.top) * q, bx = (b.left - r.left) * q; if (bx >= z[0] && bx < z[2] && by > y + h * 1.8 && by < y + h * 4) cor = getComputedStyle(e).fill; });
    return { x, y, h, cor }; }, C.nome);
  if (C.dist === 'AUTO') C.dist = nome.cor || '#333333';

  // conteúdo novo (tabela, ingredientes, "Distributed by:") -> contorno
  const hf = path.join(TMP, 'om.html');
  fs.writeFileSync(hf, `<html><head><meta charset="utf-8"><style>${fontes}html,body{margin:0}</style></head><body><canvas id="c" style="display:none"></canvas><svg id="s" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0"></svg></body></html>`);
  const pc = await b.newPage({ viewport: { width: Math.ceil(W), height: Math.ceil(H) } }); await pc.goto('file://' + hf);
  await pc.evaluate(() => Promise.all([400, 700].map(w => document.fonts.load(`${w} 30px InterT`))));
  const info = await pc.evaluate(({ C, nome }) => {
    const ctx = document.getElementById('c').getContext('2d');
    const w = (t, px, peso) => { ctx.font = `${peso} ${px}px InterT`; return ctx.measureText(t).width; };
    const T = (x, y, t, px, peso, anc, cor) => `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-family="InterT" font-weight="${peso}" font-size="${px.toFixed(3)}" fill="${cor}"${anc ? ` text-anchor="${anc}"` : ''}>${t.replace(/&/g, '&amp;')}</text>`;
    let s = '';
    let p = 0, L = [];
    let tabShift = 0;
    if (C.tab && C.tab.split) {
      // tabela em duas colunas (Vitamins & Minerals): cabeçalho em cada coluna, passo fixo, a caixa encolhe/estica
      const Tb = C.tab, f = Tb.f, k = f / 30.5, fh = 25.2 * k, cap = 0.727 * f, gap = 22 * k, y0 = Tb.topo;
      const quebra = (t, max) => { if (w(t, f, 400) <= max) return [t]; const i = t.indexOf(' ('); if (i > 0) return [t.slice(0, i), t.slice(i + 1)]; return [t]; };
      let fim = 0; const hdrB1 = y0 + 14 * k + 0.727 * fh, hdrB2 = hdrB1 + 1.15 * fh, regra1 = hdrB2 + 12 * k, regra2 = regra1 + 2.3 * k + 9 * k, ini = regra2 + 2.3 * k;
      Tb.cols.forEach(([xL, xR], ci) => { const LL = Tb.linhas[ci];
        const R = (y, h, cor) => `<rect x="${xL}" y="${y.toFixed(2)}" width="${(xR - xL).toFixed(2)}" height="${h.toFixed(2)}" fill="${cor}"/>`;
        const dvW = Math.max(w('% Daily', fh, 700), w('Value', fh, 700), ...LL.map(r => w(r[2], f, 400)));
        const amW = Math.max(w('Amount', fh, 700), w('Per Serving', fh, 700), ...LL.map(r => w(r[1], f, 400)));
        const xDV = xR, xAm = xR - dvW - gap * 1.2, nomeMax = xAm - amW - gap - xL;
        s += T(xAm, hdrB1, 'Amount', fh, 700, 'end', C.nav) + T(xAm, hdrB2, 'Per Serving', fh, 700, 'end', C.nav);
        s += T(xDV, hdrB1, '% Daily', fh, 700, 'end', C.nav) + T(xDV, hdrB2, 'Value', fh, 700, 'end', C.nav);
        s += R(regra1, 2.3 * k, C.nav) + R(regra2, 2.3 * k, C.nav);
        let y = ini; LL.forEach((r, i) => { const nm = quebra(r[0], nomeMax); const h = Tb.passo + (nm.length - 1) * 1.18 * f, lh = cap + (nm.length - 1) * 1.18 * f, bl = y + (h - lh) / 2 + cap;
          nm.forEach((t, j) => { s += T(xL + 3 * k + (j ? 18 * k : 0), bl + j * 1.18 * f, t, f, 400, '', C.nav); });
          s += T(xAm, bl, r[1], f, 400, 'end', C.nav) + T(xDV, bl, r[2], f, 400, 'end', C.nav); y += h; s += R(y - 1.15 * k, 2.3 * k, C.linha); L.push({ nome: nm }); });
        fim = Math.max(fim, y); });
      const fimBarra = fim - 1.15 * k;
      s += `<rect x="${Tb.x[0]}" y="${fimBarra.toFixed(2)}" width="${(Tb.x[1] - Tb.x[0]).toFixed(2)}" height="${(10 * k).toFixed(2)}" fill="${C.nav}"/>`;
      s += `<rect x="${Tb.divisor[0]}" y="${y0.toFixed(2)}" width="${Tb.divisor[1]}" height="${(fimBarra - y0).toFixed(2)}" fill="${C.nav}"/>`;
      tabShift = fimBarra - Tb.fundoOrig; p = Tb.passo;
    } else if (C.tab) {
    // ---- tabela ----
    const Tb = C.tab, f = Tb.f, k = f / 30.5, fh = 25.2 * k, fn = 24 * k, cap = 0.727 * f, gap = 22 * k;
    const xL = Tb.x[0], xR = Tb.x[1], y0 = Tb.topo;
    const R = (y, h, cor) => `<rect x="${xL}" y="${y.toFixed(2)}" width="${(xR - xL).toFixed(2)}" height="${h.toFixed(2)}" fill="${cor}"/>`;
    const dvW = Math.max(w('% Daily', fh, 700), w('Value', fh, 700), ...Tb.linhas.map(r => w(r[2], f, 400)));
    const amW = Math.max(w('Amount', fh, 700), w('Per Serving', fh, 700), ...Tb.linhas.map(r => w(r[1], f, 400)));
    const xDV = xR, xAm = xR - dvW - gap * 1.6, nomeMax = xAm - amW - gap * 1.4 - xL;
    const ind = 34 * k;
    const quebra = (t, max) => { if (w(t, f, 400) <= max) return [t]; const i = t.indexOf(' ('); if (i > 0 && w(t.slice(0, i), f, 400) <= max && w(t.slice(i + 1), f, 400) <= max) return [t.slice(0, i), t.slice(i + 1)];
      const ps = t.split(' '); let a = ''; const o = []; for (const p of ps) { const c = a ? a + ' ' + p : p; if (w(c, f, 400) > max && a) { o.push(a); a = p; } else a = c; } o.push(a); return o; };
    L = Tb.linhas.map(r => { const sub = /^\s{2}/.test(r[0]); const t = r[0].trim(); return { sub, nome: quebra(t, nomeMax - (sub ? ind : 0)), q: r[1], dv: r[2] }; });
    const hdrB1 = y0 + 14 * k + 0.727 * fh, hdrB2 = hdrB1 + 1.15 * fh, regra1 = hdrB2 + 12 * k, regra2 = regra1 + 2.3 * k + 9 * k;
    s += T(xAm, hdrB1, 'Amount', fh, 700, 'end', C.nav) + T(xAm, hdrB2, 'Per Serving', fh, 700, 'end', C.nav);
    s += T(xDV, hdrB1, '% Daily', fh, 700, 'end', C.nav) + T(xDV, hdrB2, 'Value', fh, 700, 'end', C.nav);
    s += R(regra1, 2.3 * k, C.nav) + R(regra2, 2.3 * k, C.nav);
    const extra = L.reduce((a, r) => a + r.nome.length - 1, 0) * 1.18 * f, ini = regra2 + 2.3 * k;
    p = (Tb.fundoRegras - ini - extra) / L.length;
    let y = ini;
    L.forEach((r, i) => { const h = p + (r.nome.length - 1) * 1.18 * f, lh = cap + (r.nome.length - 1) * 1.18 * f, bl = y + (h - lh) / 2 + cap;
      r.nome.forEach((t, j) => { s += T(xL + 3 * k + (r.sub ? ind : 0), bl + j * 1.18 * f, t, f, 400, '', C.nav); });
      s += T(xAm, bl, r.q, f, 400, 'end', C.nav) + T(xDV, bl, r.dv, f, 400, 'end', C.nav);
      y += h; if (i < L.length - 1) s += R(y - 1.15 * k, 2.3 * k, C.linha); });
    s += R(y - 1.15 * k, 11.5 * k, C.nav);
    if (Tb.nota) { const nb = y - 1.15 * k + 11.5 * k + 9 * k + 0.727 * fn; s += T(xL + 3 * k, nb, Tb.nota, fn, 400, '', C.nav); }
    }
    // ---- ingredientes (texto corrido com um trecho em negrito) ----
    let linhas = []; if (C.ingr) { const I = C.ingr; const pal = []; I.partes.forEach(([t, peso]) => t.split(' ').forEach(p2 => pal.push([p2, peso])));
    let cur = [], lw = 0; const sp = w(' ', I.f, 400);
    for (const [p2, peso] of pal) { const ww = w(p2, I.f, peso); if (cur.length && lw + sp + ww > I.w) { linhas.push(cur); cur = []; lw = 0; } lw += (cur.length ? sp : 0) + ww; cur.push([p2, peso]); }
    linhas.push(cur);
    linhas.forEach((ln, j) => { let x = I.x; const yb = I.topo + tabShift + 0.727 * I.f + j * I.passo;
      ln.forEach(([p2, peso], i) => { if (i) x += sp; s += T(x, yb, p2, I.f, peso, '', peso === 700 ? C.nav : C.txt); x += w(p2, I.f, peso); }); }); }
    // ---- Distributed by ----
    const fd = nome.h * 0.98; s += T(nome.x, nome.y - fd * 0.55, 'Distributed by:', fd, 400, '', C.dist);
    document.getElementById('s').innerHTML = s;
    return { p, tabShift, linhasIngr: linhas.length, nomeLinhas: L.map(r => r.nome.length) };
  }, { C, nome });
  const pdf = path.join(TMP, 'om.pdf'); await pc.pdf({ path: pdf, width: Math.ceil(W) + 'px', height: Math.ceil(H) + 'px', pageRanges: '1' }); await pc.close();
  const raw = pdf.replace(/\.pdf$/, '.raw.svg'); execFileSync('pdftocairo', ['-svg', pdf, raw]);
  let s = fs.readFileSync(raw, 'utf8'); const g = {};
  s.replace(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"\/>\s*<\/g>/g, (m, id, d) => (g[id] = d, m));
  s = s.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([^"]+)" y="([^"]+)"\/>/g, (m, id, x, y) => g[id] !== undefined ? `<path transform="translate(${x},${y})" d="${g[id]}"/>` : '');
  s = s.replace(/<g id="glyph-[\d-]+">[\s\S]*?<\/g>/g, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
    .replace(/id="([^"]+)"/g, `id="${SLUG}_$1"`).replace(/url\(#([^)]+)\)/g, `url(#${SLUG}_$1)`).replace(/href="#([^"]+)"/g, `href="#${SLUG}_$1"`);
  const NOVO = `<g id="novo_2026_12_18" transform="scale(${(4 / 3).toFixed(6)})">${s}</g>`;
  const desce = C.ingr ? Math.max(0, (info.linhasIngr - (C.ingr.linhasOrig || 3)) * C.ingr.passo) : 0, ts = info.tabShift || 0;

  const out = await pg.evaluate(({ C, NOVO, desce, ts }) => {
    const s = document.querySelector('svg'), vb = s.viewBox.baseVal, rr = s.getBoundingClientRect(), q = vb.width / rr.width;
    const folhas = () => [...s.querySelectorAll('path,use,rect,line,polyline,polygon,circle,ellipse,text,image')].filter(e => !e.closest('defs,clipPath,mask,symbol,pattern'));
    const bb = (e) => { const b = e.getBoundingClientRect(); return { x: (b.left - rr.left) * q, y: (b.top - rr.top) * q, w: b.width * q, h: b.height * q }; };
    const dentro = (b, z) => b.x >= z[0] && b.y >= z[1] && b.x + b.w <= z[2] && b.y + b.h <= z[3];
    const desloca = (e, ty) => { const t = e.getAttribute('transform') || ''; const k = e.parentElement.getScreenCTM().d / s.getScreenCTM().d; e.setAttribute('transform', `translate(0 ${ty / k}) ${t}`.trim()); };  // ty em unidades do viewBox -> unidades locais
    // blocos de baixo: marca antes de mexer (as regiões se baseiam nas posições originais)
    // move o grupo com clip-path inteiro quando ele cabe na região (senão o clip esconde o elemento deslocado)
    const alvo = (e, z) => { let t = e, a = e.parentElement; while (a && a !== s) { if (a.hasAttribute('clip-path') && dentro(bb(a), z)) t = a; a = a.parentElement; } return t; };
    const marcados = (C.blocos || []).map(B => { const set = new Set(); folhas().forEach(e => { const b = bb(e); if ((b.w || b.h) && dentro(b, B.reg)) set.add(alvo(e, B.reg)); });
      return [...set].filter(e => ![...set].some(o => o !== e && o.contains(e))); });
    let n = 0; folhas().forEach(e => { const b = bb(e); if ((b.w || b.h) && ((C.tab && dentro(b, C.tab.apagar)) || (C.ingr && dentro(b, C.ingr.apagar))) && (e.getAttribute('fill') || '') !== 'none') { e.remove(); n++; } });
    const desl = (C.blocos || []).map((B, i) => B.fixo ? ts : ts + Math.max(0, desce - B.aperta));
    marcados.forEach((es, i) => desl[i] && es.forEach(e => e.isConnected && desloca(e, desl[i])));
    // caixa da tabela: encolhe/estica (caminhos absolutos do pdftocairo, cada um na sua escala local)
    if (C.caixa && ts) for (const cx0 of C.caixa) { const cx = [...s.querySelectorAll('path')].find(e => !e.closest('defs,clipPath,mask,symbol,pattern') && (e.getAttribute('d') || '').trim().startsWith(cx0.prefixo)); if (!cx) continue;
      const tk = cx.getAttribute('d').replace(/([MLCZ])/g, ' $1 ').trim().split(/[\s,]+/); let i = 0; const o = [];
      for (const t of tk) { if (/^[A-Za-z]$/.test(t)) { i = 0; o.push(t); continue; } let v = parseFloat(t); if (i % 2 === 1 && v > cx0.limiar) v += ts / cx0.escala; o.push(v.toFixed(4)); i++; }
      cx.setAttribute('d', o.join(' ')); }
    const fr = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${NOVO}</svg>`, 'image/svg+xml').documentElement;
    [...fr.childNodes].forEach(c => s.appendChild(document.importNode(c, true)));
    (C.clips || []).forEach(([id, h]) => { const r0 = s.querySelector('clipPath#' + id + ' rect'); if (r0) r0.setAttribute('height', h); });
    return { n, desl, ts, svg: new XMLSerializer().serializeToString(s) }; }, { C, NOVO, desce, ts });
  await pg.close(); await b.close();
  fs.writeFileSync(path.join(OUT, SLUG + '.svg'), '<?xml version="1.0" encoding="UTF-8"?>\n' + out.svg);
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(SLUG + ' | apagados', out.n, '| passo', info.p.toFixed(1), '| linhas por nome', info.nomeLinhas.join(','), '| ingredientes', info.linhasIngr, 'linhas | blocos descem', out.desl.map(v => v.toFixed(0)).join(','));
})();

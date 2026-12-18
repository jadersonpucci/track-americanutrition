// 18/12/2026 — troca a tabela Supplement Facts dos rótulos ImunoFosfo em cápsula e acrescenta "Distributed by:".
// Pedido do Jaderson depois da auditoria (oficiais/AUDITORIA_2026-12-18.md, itens A2, A3 e A4):
//   - valores por PORÇÃO (não por cápsula), sem "Calories 0", minerais fora do blend;
//   - origem de cada mineral no estilo da tabela de referência (2-aminoethyl phosphate), sem a palavra "phosphoethanolamine";
//   - quantidades: 650 mg de complexo por cápsula, na proporção da referência (540 mg: Ca 6 %, P 6 %, Mg 1 %, Zn 7 % VD,
//     lidos com os VD atuais da FDA) × 650/540;
//   - "Distributed by:" acima de AMERICA NUTRITION L.S. LLC (21 CFR 101.5(c)).
// O tamanho da letra da tabela fica igual ao do rótulo (decisão do Jaderson).
// Uso: node ajusta_tabela_imuno.js            -> oficiais/ajustados/<slug>.svg + .png (prévia)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const dir = __dirname, OF = path.join(dir, 'oficiais'), OUT = path.join(OF, 'ajustados'), TMP = path.join(dir, '_tmp_tabela');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });

// ---- quantidades por cápsula (650 mg de complexo) ----
const K = 650 / 540, DV = { Ca: 1300, P: 1250, Mg: 420, Zn: 11 };
const capsula = { Ca: 78 * K, P: 75 * K, Mg: 4.2 * K, Zn: 0.77 * K };   // mg por cápsula
const fmtMg = (v) => (v >= 10 ? Math.round(v).toLocaleString('en-US') : (Math.round(v * 10) / 10).toFixed(1)) + ' mg';
function linhas(n) {   // n = cápsulas por porção
  const q = Object.fromEntries(Object.entries(capsula).map(([k, v]) => [k, +(v * n >= 10 ? Math.round(v * n) : (Math.round(v * n * 10) / 10))]));
  const pc = (k) => Math.round(q[k] / DV[k] * 100) + ' %';
  return [
    ['Calcium (as calcium 2-aminoethyl phosphate)', fmtMg(q.Ca), pc('Ca')],
    ['Phosphorus (from 2-aminoethyl phosphate)', fmtMg(q.P), pc('P')],
    ['Magnesium (as magnesium 2-aminoethyl phosphate)', fmtMg(q.Mg), pc('Mg')],
    ['Zinc (as zinc 2-aminoethyl phosphate)', fmtMg(q.Zn), pc('Zn')],
    ['2-Aminoethyl Phosphate Complex', (650 * n).toLocaleString('en-US') + ' mg', '†']
  ];
}

// ---- geometria de cada arquivo (unidades do viewBox; medidas com bbox) ----
// k = escala da letra em relação ao 60 cápsulas (Inter 30,5 un.); M = fator para montar em unidades "grandes" (Plus é 1:1 em pt)
const V7 = { inner: [123.8, 1154.3], bar: 356.9, limite: 772, k: 1, nav: '#0A1A3F', linha: '#C9D5EC', nome: [3060, 1000, 3600, 1070], dist: '#1F2F4D' };
const ARQ = [
  { slug: 'imunofosfo_60caps', src: 'imunofosfo_60caps_oficial.svg', ...V7, n: 3 },
  { slug: 'imunofosfo_phase1', src: 'imunofosfo_phase1_oficial.svg', ...V7, n: 6 },
  { slug: 'imunofosfo_vegan', src: 'imunofosfo_vegan_oficial.svg', ...V7, n: 3 },
  { slug: 'imunofosfo_90caps', src: 'imunofosfo_90caps_oficial.pdf', ...V7, inner: [122, 1156.6], bar: 334.7, limite: 788, k: 31.9 / 30.5, nav: '#161F39', linha: '#A3B2D5', n: 3 },
  { slug: 'imunofosfo_plus', src: 'imunofosfo_plus_oficial.svg', inner: [14, 184.9], bar: 42.3, limite: 93.2, k: 3.71 / 30.5, nav: '#0A1A3F', linha: '#C9D5EC', nome: [390, 128, 600, 140], dist: '#1F2F4D', n: 3, M: 10 }
];

const fontes = [400, 600, 700].map(w => `@font-face{font-family:'InterT';font-weight:${w};src:url(file://${dir}/fonts/Inter-${w}.ttf)}`).join('');

// monta a tabela nova como SVG (texto vivo em Inter) e devolve o conteúdo em contorno, nas unidades do arquivo
async function tabelaContorno(b, A, W, H, distY) {
  const M = A.M || 1, k = A.k * M;
  const pg = await b.newPage({ viewport: { width: Math.ceil(W * M), height: Math.ceil(H * M) } });
  const hf = path.join(TMP, A.slug + '.html');
  fs.writeFileSync(hf, `<html><head><meta charset="utf-8"><style>${fontes}html,body{margin:0;background:transparent}</style></head><body><canvas id="c" style="display:none"></canvas>
    <svg id="s" xmlns="http://www.w3.org/2000/svg" width="${W * M}" height="${H * M}" viewBox="0 0 ${W * M} ${H * M}" style="position:absolute;left:0;top:0"></svg></body></html>`);
  await pg.goto('file://' + hf);
  await pg.evaluate(() => document.fonts.load("400 30px InterT").then(() => document.fonts.load("700 30px InterT")));
  const info = await pg.evaluate(({ A, M, k, rows, distY }) => {
    const ctx = document.getElementById('c').getContext('2d');
    const w = (t, px, peso) => { ctx.font = `${peso} ${px}px InterT`; return ctx.measureText(t).width; };
    const f = 30.5 * k, fh = 25.2 * k, fn = 24 * k, cap = 0.727 * f, gap = 22 * k;
    const xL = A.inner[0] * M, xR = A.inner[1] * M, y0 = A.bar * M, lim = A.limite * M;
    const dvW = Math.max(w('% Daily', fh, 700), w('Value', fh, 700), ...rows.map(r => w(r[2], f, 400)));
    const amW = Math.max(w('Amount', fh, 700), w('Per Serving', fh, 700), ...rows.map(r => w(r[1], f, 400)));
    const xDV = xR, xAm = xR - dvW - gap * 1.6, nomeMax = xAm - amW - gap * 1.4 - xL;
    // quebra de linha do nome, se não couber (antes do parêntese, depois por palavra)
    const quebra = (t) => { if (w(t, f, 400) <= nomeMax) return [t];
      const i = t.indexOf(' ('); if (i > 0 && w(t.slice(0, i), f, 400) <= nomeMax && w(t.slice(i + 1), f, 400) <= nomeMax) return [t.slice(0, i), t.slice(i + 1)];
      const ps = t.split(' '); let a = ''; const out = []; for (const p of ps) { const c = a ? a + ' ' + p : p; if (w(c, f, 400) > nomeMax && a) { out.push(a); a = p; } else a = c; } out.push(a); return out; };
    const L = rows.map(r => ({ nome: quebra(r[0]), q: r[1], dv: r[2] }));
    const extra = L.reduce((s, r) => s + r.nome.length - 1, 0) * 1.2 * f;
    const hdrB1 = y0 + 14 * k + 0.727 * fh, hdrB2 = hdrB1 + 1.15 * fh, regra1 = hdrB2 + 12 * k, regra2 = regra1 + 2.3 * k + 9 * k;
    const notaH = 9 * k + fn * 1.05, barra = 11.5 * k;
    const disp = lim - (regra2 + 2.3 * k) - barra - notaH;
    const p = Math.min(55 * k, (disp - extra) / L.length);
    let s = '';
    const T = (x, y, t, px, peso, anc, cor) => `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-family="InterT" font-weight="${peso}" font-size="${px.toFixed(3)}" fill="${cor}"${anc ? ` text-anchor="${anc}"` : ''}>${t.replace(/&/g, '&amp;')}</text>`;
    const R = (y, h, cor) => `<rect x="${xL.toFixed(2)}" y="${y.toFixed(2)}" width="${(xR - xL).toFixed(2)}" height="${h.toFixed(2)}" fill="${cor}"/>`;
    s += T(xAm, hdrB1, 'Amount', fh, 700, 'end', A.nav) + T(xAm, hdrB2, 'Per Serving', fh, 700, 'end', A.nav);
    s += T(xDV, hdrB1, '% Daily', fh, 700, 'end', A.nav) + T(xDV, hdrB2, 'Value', fh, 700, 'end', A.nav);
    s += R(regra1, 2.3 * k, A.nav) + R(regra2, 2.3 * k, A.nav);
    let y = regra2 + 2.3 * k;
    L.forEach((r, i) => { const h = p + (r.nome.length - 1) * 1.2 * f; const linhasH = cap + (r.nome.length - 1) * 1.2 * f;
      let b = y + (h - linhasH) / 2 + cap;
      r.nome.forEach((t, j) => { s += T(xL + 3 * k, b + j * 1.2 * f, t, f, 400, '', A.nav); });
      s += T(xAm, b, r.q, f, 400, 'end', A.nav) + T(xDV, b, r.dv, f, 400, 'end', A.nav);
      y += h; if (i < L.length - 1) s += R(y - 1.15 * k, 2.3 * k, A.linha); });
    s += R(y - 1.15 * k, barra, A.nav);
    const notaB = y - 1.15 * k + barra + 9 * k + 0.727 * fn;
    s += T(xL + 3 * k, notaB, '† Daily Value not established.', fn, 400, '', A.nav);
    // "Distributed by:" acima do nome da empresa
    if (distY) s += T(distY.x * M, distY.y * M, 'Distributed by:', distY.f * M, 400, '', A.dist);
    document.getElementById('s').innerHTML = s;
    return { p: p / k, minimo: 1.55 * f / k, fim: (notaB + 0.25 * fn) / M, lim: lim / M, linhasNome: L.map(r => r.nome.length) };
  }, { A, M, k, rows: linhas(A.n), distY });
  const pdf = path.join(TMP, A.slug + '.pdf');
  await pg.pdf({ path: pdf, width: Math.ceil(W * M) + 'px', height: Math.ceil(H * M) + 'px', printBackground: false, pageRanges: '1' });
  await pg.close();
  const raw = pdf.replace(/\.pdf$/, '.raw.svg'); execFileSync('pdftocairo', ['-svg', pdf, raw]);
  let s = fs.readFileSync(raw, 'utf8');
  const g = {}; s.replace(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"\/>\s*<\/g>/g, (m, id, d) => (g[id] = d, m));
  s = s.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([^"]+)" y="([^"]+)"\/>/g, (m, id, x, y) => g[id] !== undefined ? `<path transform="translate(${x},${y})" d="${g[id]}"/>` : '');
  s = s.replace(/<g id="glyph-[\d-]+">[\s\S]*?<\/g>/g, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  s = s.replace(/id="([^"]+)"/g, `id="t_${A.slug}_$1"`).replace(/url\(#([^)]+)\)/g, `url(#t_${A.slug}_$1)`).replace(/href="#([^"]+)"/g, `href="#t_${A.slug}_$1"`);
  return { svg: `<g id="tabela_nova_2026_12_18" transform="scale(${(4 / 3 / M).toFixed(6)})">${s}</g>`, info };
}

(async () => {
  const b = await chromium.launch();
  for (const A of ARQ) {
    let src = path.join(OF, A.src);
    if (src.endsWith('.pdf')) { const s2 = path.join(TMP, A.slug + '_base.svg'); execFileSync('pdftocairo', ['-svg', src, s2]); src = s2; }
    const svgTxt = fs.readFileSync(src, 'utf8').replace(/^<\?xml[^>]*>\s*/, '');
    const vb = svgTxt.match(/viewBox="([^"]+)"/)[1].split(/[\s,]+/).map(Number); const W = vb[2], H = vb[3];
    const pg = await b.newPage({ viewport: { width: 1600, height: 800 } });
    await pg.setContent('<html><body style="margin:0">' + svgTxt + '</body></html>', { timeout: 300000 });
    // 1) posição do nome da empresa (para o "Distributed by:")
    const nome = await pg.evaluate((z) => { const s = document.querySelector('svg'), vb = s.viewBox.baseVal, r = s.getBoundingClientRect(), q = vb.width / r.width;
      let x = 1e9, y = 1e9, h = 0; s.querySelectorAll('path,use').forEach(e => { if (e.closest('defs,clipPath,mask,symbol,pattern')) return; const b = e.getBoundingClientRect(); if (!b.width) return;
        const bx = (b.left - r.left) * q, by = (b.top - r.top) * q, bw = b.width * q, bh = b.height * q;
        if (bx >= z[0] && by >= z[1] && bx + bw <= z[2] && by + bh <= z[3]) { x = Math.min(x, bx); y = Math.min(y, by); h = Math.max(h, bh); } });
      return { x, y, h }; }, A.nome);
    const fDist = nome.h * 0.98;   // mesmo corpo do endereço (altura da maiúscula do nome ≈ 0,72 do corpo)
    const distY = { x: nome.x + 1 * (A.k), y: nome.y - fDist * 0.55, f: fDist };
    // 2) tabela nova em contorno
    const { svg: NOVA, info } = await tabelaContorno(b, A, W, H, distY);
    // 3) apaga a tabela antiga (tudo dentro da caixa, abaixo da barra grossa) e insere a nova
    const reg = [A.inner[0] - 8 * A.k, A.bar + 0.6 * A.k, A.inner[1] + 8 * A.k, A.limite + 4 * A.k];
    const out = await pg.evaluate(({ reg, NOVA }) => {
      const s = document.querySelector('svg'), vb = s.viewBox.baseVal, r = s.getBoundingClientRect(), q = vb.width / r.width; let n = 0;
      [...s.querySelectorAll('path,use,rect,line,polyline,polygon,circle,ellipse,text,image')].forEach(e => { if (e.closest('defs,clipPath,mask,symbol,pattern')) return;
        const b = e.getBoundingClientRect(); if (!b.width && !b.height) return;
        const bx = (b.left - r.left) * q, by = (b.top - r.top) * q, bw = b.width * q, bh = b.height * q;
        if (bx >= reg[0] && by >= reg[1] && bx + bw <= reg[2] && by + bh <= reg[3]) { e.remove(); n++; } });
      const fr = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${NOVA}</svg>`, 'image/svg+xml').documentElement;
      [...fr.childNodes].forEach(c => s.appendChild(document.importNode(c, true)));
      return { n, svg: new XMLSerializer().serializeToString(s) }; }, { reg, NOVA });
    await pg.close();
    const dest = path.join(OUT, A.slug + '.svg');
    fs.writeFileSync(dest, '<?xml version="1.0" encoding="UTF-8"?>\n' + out.svg);
    console.log(A.slug, '| apagados', out.n, '| passo da linha', info.p.toFixed(1), '(mín.', info.minimo.toFixed(1) + ')', '| linhas por nome', info.linhasNome.join(','), '| fim', info.fim.toFixed(1), '/ limite', info.lim, '| distributed by em y', distY.y.toFixed(1));
  }
  await b.close();
})();

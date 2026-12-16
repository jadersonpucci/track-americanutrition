// Recompõe um rótulo V7 já alargado (alarga.js) para ocupar a largura: colunas maiores + centro ampliado.
//  - coluna esquerda, "Why" e aviso FDA são refeitos em HTML na largura final (tabela em cima, blocos em 2 colunas);
//  - rede pontilhada encolhe (uniforme) para caber entre as colunas; centro amplia (uniforme);
//  - ícones se espalham na largura nova; empresa e caixa do código ficam lado a lado embaixo.
// uso: node refaz_largo.js <alargado.svg> <_conteudo_slug.html> <saida.svg> [config.json]
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const [, , ENT, HTML, SAI, CFGF] = process.argv;
const dir = __dirname;
const CFG = Object.assign({
  W: 5555.9,
  esq: { x: 78, y: 89, w: 1700, s: 2.62, colgap: 26 },        // coluna esquerda (unidades finais)
  dir: { x0: 3860, x1: 5470 },                                  // coluna direita
  why: { s: 2.62, cols: 3, y: 86 },
  disc: { s: 2.62 },
  centro: { s: 1.09, ay: 925, x0: 1850, x1: 3720, y0: 120, y1: 1460 },
  rede: { s: 0.80, ay: 86 },
  icones: { s: 1.18, cx: [4480, 4687, 4896, 5103, 5310], y0: 590, y1: 800 },
  empresa: { s: 1.12, box: [4330, 1005, 5490, 1236] },
  codigo: { s: 1.0, box: [4560, 1236, 5400, 1580] },
  divisores: [565, 830],
  pe: 1560,
  moleculas: { d: 900 },
}, CFGF ? JSON.parse(fs.readFileSync(CFGF, 'utf8')) : {});

const strip = s => s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
function outline(pdfIn, pre) {   // mesmo contorno do v7kit (glifos -> path), ids com prefixo próprio
  const raw = pdfIn.replace(/\.pdf$/, '.raw.svg'); execFileSync('pdftocairo', ['-svg', pdfIn, raw]);
  let s = fs.readFileSync(raw, 'utf8'); fs.unlinkSync(raw);
  const g = {}; s.replace(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"\/>\s*<\/g>/g, (m, id, d) => (g[id] = d, m));
  s = s.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([^"]+)" y="([^"]+)"\/>/g, (m, id, x, y) => g[id] !== undefined ? `<path transform="translate(${x},${y})" d="${g[id]}"/>` : '');
  s = s.replace(/<g id="glyph-[\d-]+">[\s\S]*?<\/g>/g, '');
  if (/<image/.test(s)) throw new Error('conteúdo com <image> sobrando');
  s = s.replace(/id="([^"]+)"/g, `id="${pre}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${pre}$1)`).replace(/href="#([^"]+)"/g, `href="#${pre}$1"`);
  return strip(s);
}

(async () => {
  const b = await chromium.launch();
  const Wpx = Math.ceil(CFG.W);
  // ---------- 1) HTML novo (coluna esquerda + why + aviso) na largura final ----------
  const ph = await b.newPage({ viewport: { width: Wpx, height: 1985 } });
  await ph.goto('file://' + path.resolve(HTML)); await ph.evaluate(() => document.fonts.ready);
  const med = await ph.evaluate((C) => {
    document.documentElement.style.width = document.body.style.width = C.Wpx + 'px';
    const esq = document.getElementById('col_esq');
    const claims = document.querySelector('.claims').parentElement, disc = document.querySelector('.disc').parentElement;
    for (const el of [...document.body.children]) if (![esq, claims, disc].includes(el) && el.tagName !== 'STYLE') el.remove();
    // esquerda: tabela em cima (largura toda), blocos em 2 colunas
    const E = C.esq; Object.assign(esq.style, { left: E.x + 'px', top: E.y + 'px', width: (E.w / E.s) + 'px', transform: `scale(${E.s})` });
    const col = esq.querySelector('.col'); const store = col.querySelector('.store'); const blocos = [...col.children].filter(el => !el.classList.contains('sf') && el !== store);
    const grade = document.createElement('div'); grade.style.cssText = `display:grid;grid-template-columns:1fr 1fr;column-gap:${E.colgap}px;align-items:start`;
    const a = document.createElement('div'), z = document.createElement('div'); a.className = z.className = 'col';
    const metade = Math.ceil(blocos.length / 2); blocos.forEach((el, i) => (i < metade ? a : z).appendChild(el));
    grade.append(a, z); col.appendChild(grade); if (store) col.appendChild(store);
    // why: 3 colunas na largura da coluna direita
    const D = C.dir, RW = D.x1 - D.x0;
    Object.assign(claims.style, { left: D.x0 + 'px', top: C.why.y + 'px', width: (RW / C.why.s) + 'px', transform: `scale(${C.why.s})` });
    claims.querySelector('ul').style.gridTemplateColumns = `repeat(${C.why.cols}, 1fr)`;
    Object.assign(disc.style, { left: D.x0 + 'px', width: (RW / C.disc.s) + 'px', transform: `scale(${C.disc.s})` });
    const r = el => { const q = el.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height, b: q.bottom, r: q.right }; };
    return { esq: r(esq), why: r(claims), discH: r(disc).h };
  }, { ...CFG, Wpx });
  // layout vertical da coluna direita
  // espaço que sobra até o pé (faixa) é dividido igualmente entre os vãos
  const icH = (CFG.icones.y1 - CFG.icones.y0) * CFG.icones.s;
  const baseH = Math.max((CFG.empresa.box[3] - CFG.empresa.box[1]) * CFG.empresa.s, 324 * CFG.codigo.s);
  const g = (CFG.pe - med.why.b - icH - med.discH - baseH) / 4.6;
  const L = {}; L.div1 = med.why.b + g; L.icY = L.div1 + g; L.div2 = L.icY + icH + g * .6; L.discY = L.div2 + g; L.baseY = L.discY + med.discH + g;
  await ph.evaluate((y) => { document.querySelector('.disc').parentElement.style.top = y + 'px'; }, L.discY);
  console.log('medidas:', JSON.stringify({ esq_fim: Math.round(med.esq.b), why_fim: Math.round(med.why.b), L }));
  const pdf = path.join(dir, '_largo.pdf');
  await ph.pdf({ path: pdf, width: Wpx + 'px', height: '1985px', printBackground: true, pageRanges: '1' });
  const NOVO = `<g id="conteudo_largo" transform="scale(${(4 / 3).toFixed(6)})">${outline(pdf, 'n_')}</g>`; fs.unlinkSync(pdf);

  // ---------- 2) mexe no SVG alargado ----------
  const svg = fs.readFileSync(ENT, 'utf8').replace(/^<\?xml[^>]*>/, '');
  const pg = await b.newPage({ viewport: { width: Wpx, height: 1985 } });
  await pg.setContent(`<html><body style="margin:0">${svg}</body></html>`, { timeout: 180000 });
  const res = await pg.evaluate(({ C, L, NOVO }) => {
    const root = document.querySelector('svg'); root.setAttribute('width', C.W); root.setAttribute('height', 1984.25);
    const PULA = new Set(['defs', 'clipPath', 'mask', 'style', 'filter', 'linearGradient', 'radialGradient', 'symbol', 'title', 'metadata', 'pattern']);
    const FOLHA = new Set(['path', 'use', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'image']);
    const FIXOS = ['faixa_topo', 'faixa_baixo', 'fundo_pontilhado_central', 'tarja'].map(i => document.getElementById(i)).filter(Boolean);
    const CINZA = [...root.children].filter(g => g.tagName === 'g' && g.getAttribute('opacity') && g.children.length === 1 && g.children[0].tagName === 'use' && g.getBBox().width > 3000);
    FIXOS.push(...CINZA);
    const dentro = (x, y, z) => x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3];
    const D = C.dir, RW = D.x1 - D.x0;
    const zona = (el) => {
      const q = el.getBoundingClientRect(); if (!(q.width > 0 || q.height > 0)) return null;
      const cx = q.left + q.width / 2, cy = q.top + q.height / 2, conteudo = !!el.closest('#conteudo_produto');
      if (conteudo && cx < 1500 && cy < 1580) return 'DEL';                                  // coluna esquerda antiga
      if (conteudo && cx > 4250 && cy < 1000) return 'DEL';                                  // why + aviso antigos
      if (dentro(cx, cy, C.codigo.box)) return 'K';
      if (dentro(cx, cy, C.empresa.box)) return 'EMP';
      if (q.height < 12 && q.width > 600 && cx > 4250) { const k = C.divisores.findIndex(v => Math.abs(cy - v) < 25); if (k >= 0) return 'DV' + k; }
      if (cx > 4250 && cy >= C.icones.y0 && cy <= C.icones.y1) { let k = 0, d = 1e9; C.icones.cx.forEach((v, i) => { if (Math.abs(cx - v) < d) { d = Math.abs(cx - v); k = i; } }); return 'IC' + k; }
      if (cx >= C.centro.x0 && cx <= C.centro.x1 && cy >= C.centro.y0 && cy <= C.centro.y1) return 'C';
      return 'F';   // fica
    };
    const reg = new Map();
    const classe = (el) => {
      if (reg.has(el)) return reg.get(el); let rg = null;
      if (FIXOS.includes(el)) rg = 'X';
      else if (FOLHA.has(el.tagName)) rg = zona(el);
      else { const s = new Set(); for (const c of el.children) { if (PULA.has(c.tagName)) continue; const v = classe(c); if (v) s.add(v); } rg = s.size === 0 ? null : s.size === 1 ? [...s][0] : 'M'; }
      reg.set(el, rg); return rg;
    };
    const M = (a, b, c, d, e, f) => new DOMMatrix([a, b, c, d, e, f]);
    const T = (x, y) => M(1, 0, 0, 1, x, y), Sc = (sx, sy, ax, ay) => T(ax, ay).multiply(M(sx, 0, 0, sy, 0, 0)).multiply(T(-ax, -ay));
    const mtx = m => `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map(v => +v.toFixed(6)).join(' ')})`;
    const prePagina = (el, X) => { const P = (el.parentNode && el.parentNode.getCTM ? el.parentNode.getCTM() : null) || new DOMMatrix();
      const Pm = M(P.a, P.b, P.c, P.d, P.e, P.f); const t = el.getAttribute('transform'); el.setAttribute('transform', mtx(Pm.inverse().multiply(X).multiply(Pm)) + (t ? ' ' + t : '')); };
    // transformações (coordenadas da página)
    const X = {};
    X.C = Sc(C.centro.s, C.centro.s, C.W / 2, C.centro.ay);
    // ícones: cada um no centro de 1/5 da largura nova, ampliado a partir do topo
    C.icones.cx.forEach((cx, i) => { const nx = D.x0 + (i + .5) * RW / C.icones.cx.length; X['IC' + i] = T(nx - cx, L.icY - C.icones.y0).multiply(Sc(C.icones.s, C.icones.s, cx, C.icones.y0)); });
    // divisores: esticam na largura nova
    const DV_X0 = 4374, DV_X1 = 5415; C.divisores.forEach((v, i) => { const ny = i === 0 ? L.div1 : L.div2; X['DV' + i] = T(D.x0 - DV_X0, ny - v).multiply(Sc(RW / (DV_X1 - DV_X0), 1, DV_X0, v)); });
    const e = C.empresa.box, k = C.codigo.box;
    X.EMP = T(D.x0 - e[0], L.baseY - e[1]).multiply(Sc(C.empresa.s, C.empresa.s, e[0], e[1]));
    X.K = T(D.x1 - k[2], L.baseY - 10 - k[1]).multiply(Sc(C.codigo.s, C.codigo.s, k[2], k[1]));
    const n = {}; const estreitos = [];
    const aplica = (el) => {
      if (PULA.has(el.tagName)) return; const rg = classe(el);
      if (!rg || rg === 'X' || rg === 'F') return;
      if (rg === 'DEL') { el.remove(); n.DEL = (n.DEL || 0) + 1; return; }
      if (rg !== 'M') { prePagina(el, X[rg]); n[rg] = (n[rg] || 0) + 1; return; }
      if (el.getAttribute('clip-path') || el.getAttribute('mask')) estreitos.push(el.id || el.tagName);
      for (const c of [...el.children]) aplica(c);
    };
    for (const c of [...root.children]) aplica(c);
    // sobras (decoração da base que ficou parada) dentro das áreas de texto
    const sobras = [];
    for (const el of root.querySelectorAll('path, use, rect, circle, ellipse, line, polyline, polygon')) {
      if (el.closest('defs, clipPath, mask, pattern, symbol, #faixa_topo, #faixa_baixo, #fundo_pontilhado_central, #conteudo_produto, #conteudo_largo')) continue;
      if (reg.get(el) !== 'F') continue; const q = el.getBoundingClientRect(); if (!(q.width || q.height)) continue;
      const cx = q.left + q.width / 2, cy = q.top + q.height / 2;
      if (cy < 1580 && cy > 70 && (cx > D.x0 - 120 || cx < C.esq.x + C.esq.w + 120)) sobras.push([Math.round(cx), Math.round(cy), Math.round(q.width), Math.round(q.height)]);
    }
    for (const id of ['molecula_1', 'molecula_2']) { const el = document.getElementById(id); if (!el || !C.moleculas) continue;
      const q = el.getBoundingClientRect(), cx = q.left + q.width / 2, alvo = C.W / 2 + (id === 'molecula_1' ? -1 : 1) * C.moleculas.d;
      prePagina(el, T(alvo - cx, 0)); n[id] = Math.round(alvo - cx); }
    // rede: encolhe uniforme a partir do centro/topo
    const rede = document.getElementById('fundo_pontilhado_central'); if (rede) { const q = rede.getBoundingClientRect(), mg = C.rede.margem || 90;
      const xa = C.esq.x + C.esq.w + mg, xb = D.x0 - mg, cx = (xa + xb) / 2;               // cabe entre as colunas, com folga
      const s = Math.min(C.rede.s, (xb - xa) / q.width), ox = q.left + q.width / 2;
      const XR = T(cx - ox, 0).multiply(Sc(s, s, ox, C.rede.ay)); prePagina(rede, XR); CINZA.forEach(g => prePagina(g, XR)); n.rede = +s.toFixed(3); n.cinza = CINZA.length; }
    // conteúdo novo
    const fr = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${NOVO}</svg>`, 'image/svg+xml').documentElement;
    const ref = document.getElementById('conteudo_produto'); [...fr.childNodes].forEach(nd => ref.parentNode.insertBefore(document.importNode(nd, true), ref.nextSibling));
    return { sobras: sobras.length, sobrasEx: sobras.slice(0, 12), n, estreitos: estreitos.slice(0, 20), nEstreitos: estreitos.length };
  }, { C: CFG, L, NOVO });
  console.log('refaz:', JSON.stringify(res));
  const out = await pg.evaluate(() => new XMLSerializer().serializeToString(document.querySelector('svg')));
  fs.writeFileSync(SAI, '<?xml version="1.0" encoding="UTF-8"?>\n' + out.replace(/(<svg[^>]*?) width="[^"]*"/, "$1 width=\"595.276\"").replace(/(<svg[^>]*?) height="[^"]*"/, "$1 height=\"212.598\""));
  await b.close();
})();

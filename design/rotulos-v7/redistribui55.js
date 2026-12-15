// V7 IDÊNTICO redistribuído para o formato real 17 × 5,5 cm — 15/12/2026
// Entrada: a arte V7 do produto gerada pelo v7kit.js (150 × 70 cm, proporção 2,1:1).
// 1) escala tudo para 55 mm de altura; 2) a largura que sobra (V7 escalado = 117,9 mm) é distribuída:
//    coluna esquerda fica, frente (centro) vai para o meio, coluna direita encosta na borda direita;
// 3) faixas e fundos de largura total são esticados na horizontal; o favo do fundo da faixa e os desenhos
//    (moléculas/peixes/abelhas) são refeitos na largura nova, sem deformar; a tarja ganha repetições.
// Uso: node redistribui55.js produtos/propolis.json
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const dir = __dirname;
const P = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const IN = path.join(dir, 'saida', P.slug, `rotulo_${P.slug}_v7.svg`);
const OUT = path.join(dir, 'saida', P.slug + '_17x55'); fs.mkdirSync(OUT, { recursive: true });
const MM = 72 / 25.4, W0 = 4251.97, H0 = 1984.25, Wf = 170 * MM, Hf = 55 * MM;
const k = Hf / H0, W1 = Wf / k, E = W1 - W0, sx = W1 / W0;          // W1 = largura nova em unidades V7
const LIM_ESQ = 1300, LIM_DIR = 2900;                                // fronteiras das colunas (unidades V7)
const DESLOC = { esq: 0, meio: E / 2, dir: E };
const BS = 2.126;                                                     // escala da faixa (unidades da faixa -> V7)

// grade de hexágonos do fundo da faixa, refeita para a largura nova (mesma do asset: r 23.094, passo 40 × 34.641)
function grade(larguraU) {
  const r = 40 / Math.sqrt(3); let s = '';
  for (let l = -3; l <= 6; l++) for (let c = -1; c <= Math.ceil(larguraU / 40) + 1; c++) { const x = 40 * c + (l % 2 ? 20 : 0), y = 34.641 * l;
    s += `<polygon points="${Array.from({ length: 6 }, (_, i) => { const a = (60 * i + 30) * Math.PI / 180; return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(' ')}"/>`; }
  return s;
}
// desenhos da faixa na largura nova (coordenadas "não esticadas": u = x_V7 / 2.126)
function desenhos() {
  const qr = (2150 + DESLOC.meio) / BS, larg = W1 / BS;   // centro do cartão QR (unidades da faixa)
  const v1 = [335, qr - 150], v2 = [qr + 150, P.html_extra || P.selo_faixa ? (3501 + E) / BS - 40 : larg - 120];
  if (P.faixa_desenho === 'propolis') { const { faixaPropolis } = require('./propolis_faixa.js'); const g = faixaPropolis([v1, v2]); return `<g id="artepillin_c">${g[0]}</g><g id="abelhas_baccharis">${g[1]}</g>`; }
  if (P.faixa_desenho === 'cardume') { const { cardume } = require('./cardume.js');
    return [v1, v2].map(([x0, x1], i) => `<g id="cardume_${i + 1}" opacity=".85">${cardume(x0 + 10, x1 - 10, 18, 88, i ? 29 : 11, { n: Math.round((x1 - x0) / 45), fase: i ? 1.2 : 0.3, vermelhoPos: i ? 4 : 1 })}</g>`).join(''); }
  return null;
}

(async () => {
  const svgIn = fs.readFileSync(IN, 'utf8');
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 4252, height: 1985 } });
  await pg.goto('file://' + IN, { timeout: 180000 });
  const res = await pg.evaluate(({ k, sx, E, LIM_ESQ, LIM_DIR, DESLOC, W1, BS, GRADE, DESENHOS, REP }) => {
    const root = document.querySelector('svg'); const NS = 'http://www.w3.org/2000/svg';
    const pre = (el, t) => el.setAttribute('transform', t + ' ' + (el.getAttribute('transform') || ''));
    const ctmPai = el => { const p = el.parentNode; return p.getCTM ? p.getCTM() : root.getCTM(); };
    const mover = (el, dx) => { if (!dx) return; const m = ctmPai(el); pre(el, `translate(${(dx / m.a).toFixed(3)} 0)`); };
    const esticar = el => { const m = ctmPai(el); const t = (sx - 1) * m.e / m.a; pre(el, `translate(${t.toFixed(3)} 0) scale(${sx.toFixed(6)} 1)`); };
    const cont = { esticados: 0, movidos: { esq: 0, meio: 0, dir: 0 }, clipsTirados: 0 };
    // --- faixa de baixo: grade e desenhos refeitos num grupo "não esticado" dentro da faixa esticada
    const fb = document.getElementById('faixa_baixo');
    if (fb) { const hex = fb.querySelector('#hexagonos'); const conteudoF = hex ? hex.parentNode : null;
      if (hex) { hex.innerHTML = GRADE; hex.setAttribute('transform', `scale(${(1 / sx).toFixed(6)} 1)`); }
      if (DESENHOS && conteudoF) { ['artepillin_c', 'abelhas_baccharis', 'cardume_1', 'cardume_2', 'molecula_1', 'molecula_2'].forEach(id => { const e = fb.querySelector('#' + id); if (e) e.remove(); });
        const g = document.createElementNS(NS, 'g'); g.setAttribute('id', 'desenhos_faixa'); g.setAttribute('transform', `scale(${(1 / sx).toFixed(6)} 1)`);
        g.innerHTML = DESENHOS; const sombra = conteudoF.querySelector('#sombra_borda'); conteudoF.insertBefore(g, sombra || null); } }
    // --- tarja: mais repetições
    const tj = document.getElementById('tarja'); if (tj) { const ts = [...tj.children]; const par = ts.slice(0, 2); for (let i = ts.length / 2; i < REP; i++) par.forEach(t => tj.appendChild(t.cloneNode(true))); }
    // --- percorre e redistribui
    const ESPECIAIS_ESTICA = new Set(['faixa_topo', 'faixa_baixo', 'fundo_branco']);
    const visit = el => {
      if (el.nodeType !== 1 || /^(defs|clipPath|mask|pattern|symbol|style|title|metadata|linearGradient|radialGradient)$/i.test(el.tagName)) return;
      if (el.id === 'tarja') return;
      const r = el.getBoundingClientRect(); if (r.width === 0 && r.height === 0) return;
      if (ESPECIAIS_ESTICA.has(el.id)) { esticar(el); cont.esticados++; return; }
      const largo = r.width > 2600;
      if (largo) {
        const filhos = [...el.children].filter(c => c.nodeType === 1);
        if (el.tagName === 'g' && filhos.length && !el.getAttribute('mask')) { if (el.getAttribute('clip-path')) { el.removeAttribute('clip-path'); cont.clipsTirados++; } filhos.forEach(visit); return; }
        esticar(el); cont.esticados++; return;                     // fundo de largura total (folha)
      }
      const cx = r.left + r.width / 2; const z = cx < LIM_ESQ ? 'esq' : cx > LIM_DIR ? 'dir' : 'meio';
      mover(el, DESLOC[z]); cont.movidos[z]++;
    };
    [...root.children].forEach(visit);
    // --- escala final para 170 × 55 mm
    const g = document.createElementNS(NS, 'g'); g.setAttribute('id', 'rotulo_17x55'); g.setAttribute('transform', `scale(${k.toFixed(7)})`);
    [...root.childNodes].filter(n => !(n.nodeType === 1 && n.tagName === 'defs')).forEach(n => g.appendChild(n)); root.appendChild(g);
    root.setAttribute('width', '170mm'); root.setAttribute('height', '55mm'); root.setAttribute('viewBox', `0 0 ${(W1 * k).toFixed(2)} ${(1984.25 * k).toFixed(2)}`);
    return cont;
  }, { k, sx, E, LIM_ESQ, LIM_DIR, DESLOC, W1, BS, GRADE: grade((W1 / BS)), DESENHOS: desenhos(), REP: Math.ceil((P.tarja_rep || 14) * sx) + 1 });
  console.log('redistribuição:', res, 'largura V7 escalada:', (W0 * k / MM).toFixed(1) + 'mm', 'extra:', (E * k / MM).toFixed(1) + 'mm');
  const svgFinal = '<?xml version="1.0" encoding="UTF-8"?>\n' + await pg.evaluate(() => new XMLSerializer().serializeToString(document.documentElement));
  const f = path.join(OUT, `rotulo_${P.slug}_17x55.svg`); fs.writeFileSync(f, svgFinal);
  // prévia com fontes substitutas (Condor -> Barlow Condensed, Myriad -> Source Sans 3)
  const prev = path.join(OUT, '_previa.html');
  fs.writeFileSync(prev, `<html><head><meta charset="utf-8"><style>@font-face{font-family:Condor;src:url(${path.join(dir, 'fonts/Barlow-Condensed-500.ttf')})}@font-face{font-family:'Condor-Medium';src:url(${path.join(dir, 'fonts/Barlow-Condensed-500.ttf')})}@font-face{font-family:'Myriad Pro';font-weight:900;src:url(${path.join(dir, 'fonts/SourceSans3-900.ttf')})}@font-face{font-family:'MyriadPro-Black';src:url(${path.join(dir, 'fonts/SourceSans3-900.ttf')})}@font-face{font-family:'Arial Black';src:url(${path.join(dir, 'fonts/Inter-900.ttf')})}@font-face{font-family:'Arial-Black';src:url(${path.join(dir, 'fonts/Inter-900.ttf')})}body{margin:0;background:#fff}</style></head><body>${svgFinal.replace(/^<\?xml[^>]*>/, '').replace('width="170mm" height="55mm"', 'width="3400" height="1100"')}</body></html>`);
  const p2 = await b.newPage({ viewport: { width: 3400, height: 1100 } }); await p2.goto('file://' + prev, { timeout: 180000 }); await p2.waitForTimeout(1000);
  await p2.screenshot({ path: path.join(OUT, `previa_${P.slug}_17x55.png`), timeout: 180000 });
  await b.close(); fs.unlinkSync(prev);
  console.log('ok', f);
})().catch(e => { console.error(e); process.exit(1); });

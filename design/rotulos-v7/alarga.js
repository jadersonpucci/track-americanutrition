// Alarga um rótulo V7 (4251.97 × 1984.25) para outra proporção, sem distorcer o conteúdo:
//  - coluna esquerda fica onde está; o centro anda metade do acréscimo; a coluna direita anda o acréscimo todo;
//  - fundo e faixas (topo/baixo) esticam na horizontal; os desenhos dentro da faixa são "desesticados" (não deformam);
//  - grupos mistos descem a recursão; clip de página inteira de um grupo misto estica junto.
// uso: node alarga.js <entrada.svg> <saida.svg> <largura_viewBox> <largura_final> <altura_final> [ids,desenhos,da,faixa]
const { chromium } = require('playwright'); const fs = require('fs');
const [, , ent, sai, WS, WF, HF, IDS] = process.argv;
(async () => {
  const W = +WS, svg = fs.readFileSync(ent, 'utf8').replace(/^<\?xml[^>]*>/, '');
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 4252, height: 1985 } });
  await pg.setContent(`<html><body style="margin:0">${svg}</body></html>`, { timeout: 180000 });
  const r = await pg.evaluate(({ W, IDS, LIML, DCX }) => {
    const root = document.querySelector('svg'); root.setAttribute('width', '4251.97'); root.setAttribute('height', '1984.25');
    const LIM_L = LIML || 1300; const W0 = 4251.97, sx = W / W0, dC = DCX || (W - W0) / 2, dR = W - W0;
    const desenhos = new Set((IDS || 'molecula_1,molecula_2').split(','));
    const FOLHA = new Set(['path', 'use', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'image']);
    const PULA = new Set(['defs', 'clipPath', 'mask', 'style', 'filter', 'linearGradient', 'radialGradient', 'symbol', 'title', 'metadata']);
    const regiao = new Map();
    const classe = (el) => {
      if (regiao.has(el)) return regiao.get(el);
      let rg = null;
      if (FOLHA.has(el.tagName)) { const q = el.getBoundingClientRect(); if (q.width > 0 || q.height > 0) { const cx = q.left + q.width / 2; rg = q.width > 2600 ? 'W' : cx < LIM_L ? 'L' : cx < 2950 ? 'C' : 'R'; } }
      else { const s = new Set(); for (const c of el.children) { if (PULA.has(c.tagName)) continue; const v = classe(c); if (v) s.add(v); } rg = s.size === 0 ? null : s.size === 1 ? [...s][0] : 'M'; }
      regiao.set(el, rg); return rg;
    };
    const pre = (el, t) => el.setAttribute('transform', t + (el.getAttribute('transform') ? ' ' + el.getAttribute('transform') : ''));
    // aplica X (em coordenadas da página) num elemento cujo pai tem matriz P até a página: novo = P⁻¹·X·P (prefixado ao transform do elemento)
    const mtx = m => `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map(v => +v.toFixed(6)).join(' ')})`;
    const prePagina = (el, X, P) => { P = P || (el.parentNode && el.parentNode.getCTM ? el.parentNode.getCTM() : null) || new DOMMatrix();
      const Pm = new DOMMatrix([P.a, P.b, P.c, P.d, P.e, P.f]); pre(el, mtx(Pm.inverse().multiply(X).multiply(Pm))); };
    const T = d => new DOMMatrix([1, 0, 0, 1, d, 0]), S = k => new DOMMatrix([k, 0, 0, 1, 0, 0]);
    const n = { C: 0, R: 0, W: 0, clip: 0, desenho: 0 };
    // faixas: estica a matriz; desenhos dentro dela voltam à proporção
    for (const id of ['faixa_topo', 'faixa_baixo']) { const g = document.getElementById(id); if (!g) continue;
      const m = g.getAttribute('transform').match(/matrix\(([^)]+)\)/)[1].split(/[\s,]+/).map(Number); m[0] *= sx; g.setAttribute('transform', `matrix(${m.join(' ')})`); regiao.set(g, 'X'); }
    document.querySelectorAll('#faixa_baixo g[id]').forEach(g => { if (!desenhos.has(g.id)) return; const bb = g.getBBox(); const cx = bb.x + bb.width / 2;
      pre(g, `translate(${cx.toFixed(2)} 0) scale(${(1 / sx).toFixed(5)} 1) translate(${(-cx).toFixed(2)} 0)`); n.desenho++; });
    const tarja = document.getElementById('tarja'); if (tarja) regiao.set(tarja, 'X');
    // rede pontilhada central (arte vetorial + camada cinza da V7, um <g opacity> com um <use> de página inteira): anda inteira com o centro
    const redes = [document.getElementById('fundo_pontilhado_central'), ...[...root.children].filter(g => g.tagName === 'g' && g.getAttribute('opacity') && g.children.length === 1 && g.children[0].tagName === 'use' && g.getBBox().width > 3000)].filter(Boolean);
    redes.forEach(g => regiao.set(g, 'C')); n.redes = redes.length;
    const aplica = (el) => {
      if (PULA.has(el.tagName)) return;
      const rg = classe(el);
      if (rg === 'X' || rg === 'L' || rg === null) return;
      if (rg === 'C') { prePagina(el, T(dC)); n.C++; return; }
      if (rg === 'R') { prePagina(el, T(dR)); n.R++; return; }
      if (rg === 'W') { prePagina(el, S(sx)); n.W++; return; }
      // misto: se tiver clip de página inteira, o clip estica; depois desce
      const cp = (el.getAttribute('clip-path') || '').match(/url\(#([^)]+)\)/);
      if (cp) { const c = document.getElementById(cp[1]); if (c) { let w = 0; for (const k of c.children) { try { w = Math.max(w, k.getBBox().width); } catch (e) {} } if (w > 3000) { const E = el.getCTM(); for (const k of c.children) prePagina(k, S(sx), E); n.clip++; } else { const q = c.getBoundingClientRect ? null : null; (n.estreitos = n.estreitos || []).push(cp[1] + ' w=' + w.toFixed(0) + ' regs=' + [...new Set([...el.querySelectorAll('*')].map(x => regiao.get(x)).filter(Boolean))].join('')); } } }
      for (const c of [...el.children]) aplica(c);
    };
    for (const c of [...root.children]) aplica(c);
    return n;
  }, { W, IDS, LIML: +process.env.LIM_L || 0, DCX: +process.env.DC || 0 });
  console.log('alarga:', r);
  let out = await pg.evaluate(() => new XMLSerializer().serializeToString(document.querySelector('svg')));
  out = out.replace(/<svg([^>]*?) width="[^"]*" height="[^"]*" viewBox="[^"]*"/, `<svg$1 width="${WF}" height="${HF}" viewBox="0 0 ${W} 1984.25"`);
  fs.writeFileSync(sai, '<?xml version="1.0" encoding="UTF-8"?>\n' + out);
  await b.close();
})();

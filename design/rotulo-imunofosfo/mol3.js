// Molécula A — versão 2D para fundo: traço limpo, nós chapados (alguns vazados), um anel fino nos nós
// principais, um nó vermelho de destaque e poucas partículas. Sem esferas, reflexos ou sombras. Só vetor.
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const out = path.join(__dirname, 'moleculas');
const N = [[0, 0], [52, -30], [104, 0], [156, -30], [208, 0], [208, -64], [260, 30], [312, 0], [364, 30], [312, -60]];
const BONDS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 6], [6, 7], [7, 8], [7, 9]];
const DOUBLE = [[4, 5]];
const BIG = new Set([4, 7]), HOLLOW = new Set([1, 3, 8]);
const TEMAS = { branca: { c: '#FFFFFF', red: '#FF4D63' }, azul: { c: '#07388E', red: '#E1283F' } };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function svg(tema) {
  const t = TEMAS[tema]; seed = 11;
  const pad = 40, xs = N.map(n => n[0]), ys = N.map(n => n[1]);
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, w = Math.max(...xs) - x0 + pad, h = Math.max(...ys) - y0 + pad;
  const L = (a, b, k = 0) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ox = -dy / l * k, oy = dx / l * k;
    return `<line x1="${(a[0] + ox).toFixed(1)}" y1="${(a[1] + oy).toFixed(1)}" x2="${(b[0] + ox).toFixed(1)}" y2="${(b[1] + oy).toFixed(1)}"/>`; };
  let g = `<g id="ligacoes" fill="none" stroke="${t.c}" stroke-width="2.6" stroke-linecap="round">`;
  BONDS.forEach(([a, b]) => g += L(N[a], N[b]));
  DOUBLE.forEach(([a, b]) => g += L(N[a], N[b], 4) + L(N[a], N[b], -4));
  g += `</g><g id="aneis" fill="none" stroke="${t.c}" stroke-opacity=".45" stroke-width="1.2">`;
  BIG.forEach(i => g += `<circle cx="${N[i][0]}" cy="${N[i][1]}" r="16"/>`);
  g += `</g><g id="atomos">`;
  N.forEach((n, i) => {
    const r = BIG.has(i) ? 8 : 5.5, cor = i === 7 ? t.red : t.c;
    g += HOLLOW.has(i)
      ? `<circle cx="${n[0]}" cy="${n[1]}" r="${r}" fill="none" stroke="${cor}" stroke-width="2.2"/>`
      : `<circle cx="${n[0]}" cy="${n[1]}" r="${r}" fill="${cor}"/>`;
  });
  g += `</g><g id="particulas" fill="${t.c}">`;
  for (let i = 0; i < 12; i++) {
    const px = Math.min(...xs) + rnd() * 364, py = -70 + rnd() * 110;
    if (N.some(n => Math.hypot(n[0] - px, n[1] - py) < 22)) continue;
    g += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(1.2 + rnd() * 1.6).toFixed(1)}" fill-opacity="${(.3 + rnd() * .4).toFixed(2)}"/>`;
  }
  g += `</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${w}" height="${h}">${g}</svg>`;
}

(async () => {
  const b = await chromium.launch(); const cells = [];
  for (const tema of ['branca', 'azul']) {
    const s = svg(tema), fn = `molecula_A_2d_${tema}`;
    fs.writeFileSync(path.join(out, fn + '.svg'), s);
    const [, , , w, h] = s.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/);
    const W = Math.ceil(+w), H = Math.ceil(+h); const p = await b.newPage();
    await p.setContent(`<style>@page{size:${W}px ${H}px;margin:0}html,body{margin:0}svg{display:block;width:${W}px;height:${H}px}</style>${s}`);
    await p.pdf({ path: path.join(out, fn + '.pdf'), width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' }); await p.close();
    cells.push(`<div class="c ${tema}">${s.replace('<svg ', '<svg style="width:80%;height:auto" ')}</div>`);
  }
  // aplicada na faixa de baixo, como fundo (opacidade ~35%)
  const faixa = fs.readFileSync(path.join(__dirname, 'faixa', 'faixa_ondulada_dupla_sem_formula.svg'), 'utf8')
    .replace(/<g id="molecula_abstrata_1">[\s\S]*?<\/g>(?=\s*<g id="molecula_abstrata_2">)/, '').replace(/<g id="molecula_abstrata_2">[\s\S]*?<\/g>(?=\s*<g id="sombra_borda">)/, '');
  const mol = svg('branca').replace(/<svg[^>]*>/, '').replace('</svg>', '');
  const f2 = faixa.replace('<g id="sombra_borda">', `<g id="molecula_1" transform="translate(600 80) scale(.62)" opacity=".38">${mol}</g><g id="molecula_2" transform="translate(1270 78) scale(.62)" opacity=".38">${mol}</g><g id="sombra_borda">`);
  fs.writeFileSync(path.join(__dirname, 'faixa', 'faixa_ondulada_dupla_molecula_2d.svg'), f2);
  const p = await b.newPage({ viewport: { width: 1400, height: 600 } });
  await p.setContent(`<style>body{margin:0;padding:14px;background:#eee}.g{display:grid;grid-template-columns:1fr 1fr;gap:12px}.c{height:260px;display:grid;place-items:center;border-radius:12px}.branca{background:linear-gradient(90deg,#0C2152,#1A4699)}.azul{background:#fff;border:1px solid #ccc}.f{margin-top:12px}.f svg{width:100%;height:auto;display:block}</style><div class="g">${cells.join('')}</div><div class="f">${f2}</div>`);
  await p.screenshot({ path: path.join(out, 'previa_2d.png'), fullPage: true }); await b.close(); console.log('ok');
})();

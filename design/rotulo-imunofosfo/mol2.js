// Molécula A "trabalhada": bola-e-vareta com esferas em degradê, halo, ligações com brilho,
// eco de profundidade, órbitas e partículas. Genérica (não é substância real), sem texto, só vetor.
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const out = path.join(__dirname, 'moleculas'); fs.mkdirSync(out, { recursive: true });

// esqueleto da molécula A (mesmo desenho da versão simples)
const N = [[0, 0], [52, -30], [104, 0], [156, -30], [208, 0], [208, -64], [260, 30], [312, 0], [364, 30], [312, -60]];
const BONDS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 6], [6, 7], [7, 8], [7, 9], [4, 5]];
const DOUBLE = [[4, 5]];
const BIG = new Set([4, 7]), MID = new Set([0, 2, 6, 9, 5]);
const R = i => BIG.has(i) ? 13 : MID.has(i) ? 10 : 8;

// pseudo-aleatório fixo (sempre o mesmo desenho)
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const TEMAS = {
  branca: { bond: '#FFFFFF', bondGlow: '#9DB8F0', hi: '#FFFFFF', s0: '#FFFFFF', s1: '#CFE0FF', s2: '#7FA6F2', halo: '#BFD3FF', orb: '#9DB8F0', dot: '#FFFFFF', red: '#FF4D63' },
  azul:   { bond: '#07388E', bondGlow: '#7FA6F2', hi: '#9DB8F0', s0: '#8FB2F5', s1: '#2A5BD7', s2: '#06215A', halo: '#2A5BD7', orb: '#2A5BD7', dot: '#07388E', red: '#E1283F' },
};

function svg(tema) {
  const t = TEMAS[tema]; seed = 7;
  const pad = 90;
  const xs = N.map(n => n[0]), ys = N.map(n => n[1]);
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, w = Math.max(...xs) - x0 + pad, h = Math.max(...ys) - y0 + pad;
  const id = s => `m${tema}_${s}`;
  let d = `<defs>
  <radialGradient id="${id('esfera')}" cx="35%" cy="32%" r="70%"><stop offset="0" stop-color="${t.s0}"/><stop offset=".45" stop-color="${t.s1}"/><stop offset="1" stop-color="${t.s2}"/></radialGradient>
  <radialGradient id="${id('esferaV')}" cx="35%" cy="32%" r="70%"><stop offset="0" stop-color="#FFC2CB"/><stop offset=".45" stop-color="${t.red}"/><stop offset="1" stop-color="#8E1023"/></radialGradient>
  <radialGradient id="${id('halo')}"><stop offset="0" stop-color="${t.halo}" stop-opacity=".55"/><stop offset=".45" stop-color="${t.halo}" stop-opacity=".18"/><stop offset="1" stop-color="${t.halo}" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id('lig')}" x1="0" x2="1"><stop offset="0" stop-color="${t.bond}" stop-opacity=".55"/><stop offset=".5" stop-color="${t.bond}"/><stop offset="1" stop-color="${t.bond}" stop-opacity=".55"/></linearGradient>
</defs>`;
  const line = (a, b, extra) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" ${extra}/>`;
  const off = (a, b, k) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L * k, (b[0] - a[0]) / L * k]; };

  // órbitas em volta do centro da molécula
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  let g = `<g id="orbitas" fill="none" stroke="${t.orb}" stroke-width="1.2">
    <ellipse cx="${cx}" cy="${cy}" rx="${(Math.max(...xs) - Math.min(...xs)) * .6}" ry="${(Math.max(...ys) - Math.min(...ys)) * .62}" transform="rotate(-12 ${cx} ${cy})" stroke-opacity=".28"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${(Math.max(...xs) - Math.min(...xs)) * .54}" ry="${(Math.max(...ys) - Math.min(...ys)) * .4}" transform="rotate(16 ${cx} ${cy})" stroke-opacity=".2" stroke-dasharray="2 7" stroke-linecap="round"/>
  </g>`;

  // partículas
  g += `<g id="particulas" fill="${t.dot}">`;
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2, r = .45 + rnd() * .55;
    const px = cx + Math.cos(a) * (Math.max(...xs) - Math.min(...xs)) * .6 * r, py = cy + Math.sin(a) * (Math.max(...ys) - Math.min(...ys)) * .75 * r;
    g += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(1 + rnd() * 2.2).toFixed(1)}" fill-opacity="${(.2 + rnd() * .45).toFixed(2)}"/>`;
  }
  g += `</g>`;

  // eco de profundidade (cópia deslocada, bem suave)
  g += `<g id="eco" transform="translate(16 14)" stroke="${t.bond}" stroke-opacity=".12" stroke-width="3" stroke-linecap="round" fill="${t.bond}" fill-opacity=".1">`;
  BONDS.forEach(([a, b]) => g += line(N[a], N[b], ''));
  N.forEach((n, i) => g += `<circle cx="${n[0]}" cy="${n[1]}" r="${R(i) * .8}" stroke="none"/>`);
  g += `</g>`;

  // ligações: brilho largo + núcleo + fio de luz
  g += `<g id="ligacoes" stroke-linecap="round" fill="none">`;
  BONDS.forEach(([a, b]) => {
    const dbl = DOUBLE.some(e => e[0] === a && e[1] === b);
    const pairs = dbl ? [off(N[a], N[b], 5), off(N[a], N[b], -5)] : [[0, 0]];
    pairs.forEach(([ox, oy]) => {
      const A = [N[a][0] + ox, N[a][1] + oy], B = [N[b][0] + ox, N[b][1] + oy];
      g += line(A, B, `stroke="${t.bondGlow}" stroke-opacity=".22" stroke-width="${dbl ? 7 : 11}"`);
      g += line(A, B, `stroke="${t.bond}" stroke-width="${dbl ? 3 : 4.2}"`);
      const [hx, hy] = off(A, B, -1.2);
      g += line([A[0] + hx, A[1] + hy], [B[0] + hx, B[1] + hy], `stroke="${t.hi}" stroke-opacity=".55" stroke-width="1"`);
    });
  });
  g += `</g>`;

  // átomos: halo + esfera em degradê + reflexo. Um átomo em vermelho (cor da marca) como destaque.
  g += `<g id="atomos">`;
  N.forEach((n, i) => {
    const r = R(i), red = i === 7;
    g += `<circle cx="${n[0]}" cy="${n[1]}" r="${(r * 2.8).toFixed(1)}" fill="url(#${id('halo')})"/>`;
    g += `<circle cx="${n[0]}" cy="${n[1]}" r="${r}" fill="url(#${id(red ? 'esferaV' : 'esfera')})"/>`;
    g += `<ellipse cx="${(n[0] - r * .32).toFixed(1)}" cy="${(n[1] - r * .38).toFixed(1)}" rx="${(r * .38).toFixed(1)}" ry="${(r * .24).toFixed(1)}" transform="rotate(-30 ${(n[0] - r * .32).toFixed(1)} ${(n[1] - r * .38).toFixed(1)})" fill="#FFFFFF" fill-opacity=".75"/>`;
  });
  g += `</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${w}" height="${h}">${d}${g}</svg>`;
}

(async () => {
  const b = await chromium.launch(); const cells = [];
  for (const tema of ['branca', 'azul']) {
    const s = svg(tema), fn = `molecula_A_trabalhada_${tema}`;
    fs.writeFileSync(path.join(out, fn + '.svg'), s);
    const [, , , w, h] = s.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/);
    const W = Math.ceil(+w), H = Math.ceil(+h);
    const p = await b.newPage();
    await p.setContent(`<style>@page{size:${W}px ${H}px;margin:0}html,body{margin:0}svg{display:block;width:${W}px;height:${H}px}</style>${s}`);
    await p.pdf({ path: path.join(out, fn + '.pdf'), width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' });
    await p.close();
    cells.push(`<div class="c ${tema}">${s.replace('<svg ', '<svg style="width:92%;height:auto" ')}</div>`);
  }
  // prévia também sobre a faixa azul de verdade
  const faixa = fs.readFileSync(path.join(__dirname, 'faixa', 'faixa_ondulada_dupla_sem_formula.svg'), 'utf8')
    .replace(/<g id="molecula_abstrata_1">[\s\S]*?<\/g>(?=\s*<g id="molecula_abstrata_2">)/, '').replace(/<g id="molecula_abstrata_2">[\s\S]*?<\/g>(?=\s*<g id="sombra_borda">)/, '');
  const molB = svg('branca').replace(/<svg[^>]*>/, '').replace('</svg>', '');
  const faixaComMol = faixa.replace('<g id="sombra_borda">', `<g transform="translate(560 96) scale(.55)" opacity=".9">${molB}</g><g transform="translate(1240 94) scale(.55)" opacity=".9">${molB.replace(/mbranca_/g, 'mbranca2_')}</g><g id="sombra_borda">`);
  fs.writeFileSync(path.join(__dirname, 'faixa', 'faixa_ondulada_dupla_molecula_A.svg'), faixaComMol);
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  await p.setContent(`<style>body{margin:0;padding:14px;font:13px sans-serif;background:#eee}.g{display:grid;grid-template-columns:1fr 1fr;gap:12px}.c{height:330px;display:grid;place-items:center;border-radius:12px}.branca{background:linear-gradient(90deg,#0C2152,#1A4699)}.azul{background:#fff;border:1px solid #ccc}.f{margin-top:12px}.f svg{width:100%;height:auto;display:block}</style><div class="g">${cells.join('')}</div><div class="f">${faixaComMol.replace('<svg ', '<svg preserveAspectRatio="none" ')}</div>`);
  await p.screenshot({ path: path.join(out, 'previa_trabalhada.png'), fullPage: true });
  await b.close(); console.log('ok');
})();

// Kit do padrão V7 (ImunoFosfo) para gerar os outros rótulos — 15/12/2026
// Base = V7 oficial convertida para SVG (pdftocairo). O script:
//   1) apaga da V7 tudo que é do produto (coluna esquerda, alegações, nome, pílula, cards, código, tarja, faixas, imagens rasterizadas);
//   2) troca a cor da marca (azul) pela cor do produto (giro de matiz), preservando o selo Made in USA;
//   3) encaixa as faixas vetoriais (as mesmas da V7, recoloridas) nas posições medidas da V7;
//   4) gera os blocos do produto (Inter em contorno) e os textos que na V7 são fonte viva (Condor / Myriad Pro).
// Uso: node v7kit.js produtos/omega3.json
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright'); const QR = require('qrcode');
const dir = __dirname;
const P = JSON.parse(fs.readFileSync(process.argv[2] || path.join(dir, 'produtos/omega3.json'), 'utf8'));
P.validade = P.validade || '12/2028';   // padrão da linha (15/12/2026): EXP 12/2028, só o lote muda
const OUT = path.join(dir, 'saida', P.slug); fs.mkdirSync(OUT, { recursive: true });
const W = 4251.97, H = 1984.25;

// ---------- cor: gira matiz azul -> cor do produto ----------
function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); }
function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; }
function hsl2rgb(h, s, l) { h /= 360; const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
  if (s === 0) return [l, l, l].map(v => Math.round(v * 255)); const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map(v => Math.round(v * 255)); }
const C = P.cor; // { hue, escurece, satMax }
function recolor(r, g, b) {
  const [h, s, l] = rgb2hsl(r, g, b);
  if (C.identidade || h < 190 || h > 255 || s < .12) return [r, g, b];   // identidade: produto azul da própria V7 (ImunoFosfo)
  const lmin = recolor.faixa ? (C.lmin_faixa || 0) : recolor.base ? (C.lmin_base || 0) : 0;   // faixas: clareia os tons escuros (ex.: laranja não vira marrom)
  const l2 = l < .6 ? lmin + (1 - lmin) * l * C.escurece : l, s2 = Math.min(s, C.satMax);
  return hsl2rgb(C.hue, s2, l2);
}
const toHex = a => '#' + a.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
const rc = h => toHex(recolor(...hex2rgb(h)));
function recolorText(s) {
  return s.replace(/#([0-9a-fA-F]{6})\b/g, m => rc(m)).replace(/rgb\(\s*([\d.]+)%?,\s*([\d.]+)%?,\s*([\d.]+)%?\s*\)/g, (m, a, b, c) => {
    const pct = m.includes('%'); const v = [a, b, c].map(x => pct ? Math.round(+x * 2.55) : +x); return toHex(recolor(...v)); });
}
// paleta do produto (mesmos tons da V7, girados)
const PAL = { NAVY: rc('#0A1A3F'), BRAND: rc('#07388E'), BLUE: rc('#1E4FC2'), MUTE: rc('#4A5B80'), LINE: rc('#C9D5EC'), TEXT: rc('#22304F'), NOME: toHex(recolor(31, 67, 146)), RED: '#E1283F' };

// ---------- faixas (as da V7, recoloridas) ----------
const strip = s => s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
recolor.faixa = true;
const faixaTopo = recolorText(strip(fs.readFileSync(path.join(dir, 'assets/faixa_topo_dupla_reta.svg'), 'utf8')));
const faixaBaixo = recolorText(strip(fs.readFileSync(path.join(dir, 'assets/faixa_ondulada_dupla_molecula_2d.svg'), 'utf8')));
recolor.faixa = false;
// moléculas do produto na faixa de baixo (no lugar das genéricas da V7)
let faixaBaixoProd = faixaBaixo;
if (P.faixa_desenho === 'cardume') {
  const { cardume } = require('./cardume.js');
  const vagas = [[335, 900], [1118, 1640]];
  vagas.forEach(([x0, x1], i) => {
    const grupo = `<g id="molecula_${i + 1}" opacity=".85">${cardume(x0 + 10, x1 - 10, 18, 88, i ? 29 : 11, { n: i ? 13 : 12, fase: i ? 1.2 : 0.3, vermelhoPos: i ? 4 : 1 })}</g>`;
    const re = i === 0 ? /<g id="molecula_1"[\s\S]*?(?=<g id="molecula_2")/ : /<g id="molecula_2"[\s\S]*?(?=<g id="sombra_borda")/;
    faixaBaixoProd = faixaBaixoProd.replace(re, grupo.replace(`id="molecula_${i + 1}"`, `id="cardume_${i + 1}"`));
  });
} else if (P.faixa_desenho === 'd3' || P.faixa_desenho === 'd3_semana') {
  const { faixaD3, faixaD3Semana } = require('./d3_faixa.js');
  const gs = (P.faixa_desenho === 'd3' ? faixaD3 : faixaD3Semana)(P.vagas_faixa || [[335, 900], [1118, 1640]]);
  faixaBaixoProd = faixaBaixoProd.replace(/<g id="molecula_1"[\s\S]*?(?=<g id="molecula_2")/, `<g id="colecalciferol">${gs[0]}</g>`)
    .replace(/<g id="molecula_2"[\s\S]*?(?=<g id="sombra_borda")/, `<g id="sol">${gs[1]}</g>`);
} else if (P.faixa_desenho === 'lifehair') {
  const { faixaLifeHair } = require('./lifehair_faixa.js');
  const gs = faixaLifeHair(P.vagas_faixa || [[335, 900], [1118, 1640]]);
  faixaBaixoProd = faixaBaixoProd.replace(/<g id="molecula_1"[\s\S]*?(?=<g id="molecula_2")/, `<g id="biotina">${gs[0]}</g>`)
    .replace(/<g id="molecula_2"[\s\S]*?(?=<g id="sombra_borda")/, `<g id="fios_cabelo">${gs[1]}</g>`);
} else if (P.faixa_desenho === 'multi') {
  const { faixaMulti } = require('./multi_faixa.js');
  const gs = faixaMulti(P.vagas_faixa || [[335, 900], [1118, 1640]]);
  faixaBaixoProd = faixaBaixoProd.replace(/<g id="molecula_1"[\s\S]*?(?=<g id="molecula_2")/, `<g id="acido_ascorbico">${gs[0]}</g>`)
    .replace(/<g id="molecula_2"[\s\S]*?(?=<g id="sombra_borda")/, `<g id="minerais_vaga">${gs[1]}</g>`);
} else if (P.faixa_desenho === 'propolis') {
  const { faixaPropolis } = require('./propolis_faixa.js');
  const gs = faixaPropolis(P.vagas_faixa || [[335, 900], [1118, 1640]], '#FFFFFF', '#FF4D63', P.faixa_molecula || 'artepilina', P.faixa_vaga2 || 'ramos');
  faixaBaixoProd = faixaBaixoProd.replace(/<g id="molecula_1"[\s\S]*?(?=<g id="molecula_2")/, `<g id="${P.faixa_molecula === 'crisina' ? 'crisina' : 'artepillin_c'}">${gs[0]}</g>`)
    .replace(/<g id="molecula_2"[\s\S]*?(?=<g id="sombra_borda")/, `<g id="${P.faixa_vaga2 === 'favo_mel' ? 'abelha_favo_mel' : 'abelhas_baccharis'}">${gs[1]}</g>`);
} else if (P.moleculas && P.moleculas.length) {
  const { desenha } = require('./moleculas.js');
  const vagas = [[335, 900], [1118, 1640]];               // espaços livres (unidades da faixa): entre a chama e o QR, e entre o QR e o selo
  P.moleculas.slice(0, 2).forEach((nome, i) => {
    const { g, box } = desenha(nome, '#FFFFFF', '#FF4D63');
    const largura = P.molecula_largura || 360, cx = (vagas[i][0] + vagas[i][1]) / 2, x0 = cx - largura / 2, k = largura / (box[2] - box[0]), cy = 56;   // cy em coordenadas do conteúdo da faixa (já deslocado 28 para baixo)
    const tx = x0 - box[0] * k, ty = cy - ((box[1] + box[3]) / 2) * k;
    const grupo = `<g id="molecula_${i + 1}" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${k.toFixed(4)})" opacity=".55">${g}</g>`;
    const re = i === 0 ? /<g id="molecula_1"[\s\S]*?(?=<g id="molecula_2")/ : /<g id="molecula_2"[\s\S]*?(?=<g id="sombra_borda")/;
    if (!re.test(faixaBaixoProd)) throw new Error('marcador da molécula não encontrado');
    faixaBaixoProd = faixaBaixoProd.replace(re, grupo);
  });
}
const BANDS = `<g id="faixa_topo" transform="matrix(2.126 0 0 3 0 0.5)">${faixaTopo}</g><g id="faixa_baixo" transform="matrix(2.126 0 0 2.126 0 1538.5)">${faixaBaixoProd}</g>`;

// ---------- selo/logo do produto na faixa (lugar do Nano Technology) ----------
const CHAMA = fs.readFileSync(path.join(dir, 'assets/flame_vec.svg'), 'utf8');
const CHAMA_B = `<g id="chama_faixa" transform="translate(${(554 - 733 * 0.1857 / 2).toFixed(1)} 1671) scale(0.1857)" fill-opacity=".55">${strip(CHAMA).replace(/currentColor/g, '#FFFFFF')}</g>`;
const CHAMA_MARCA = `<g id="marca_chama" transform="translate(${(2153.5 - 733 * (1060 / 1163) / 2).toFixed(1)} 356) scale(${(1060 / 1163).toFixed(5)})" fill="__COR__">${strip(CHAMA).replace(/fill="currentColor"/g, '')}</g>`;
let BADGE = '';
let ICONE = '', MARCA = '', FUNDO = '';
{ // fundo central pontilhado (arte vetorial do Jaderson) no lugar dos ladrilhos mascarados da V7, que o Illustrator não mostra
  const f = path.join(dir, P.fundo_central || 'assets/fundo_pontilhado_central.svg');
  if (P.fundo_central !== false && fs.existsSync(f)) {
    let a = fs.readFileSync(f, 'utf8'); const css = {}; (a.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1].replace(/([^{}]+)\{([^}]*)\}/g, (m, sel, body) => { sel.split(',').forEach(c => { c = c.trim().replace(/^\./, ''); css[c] = (css[c] || '') + body; }); return m; });
    // cor chapada (sem transparência): cinza #878787 a 20% × opacidade de cada classe, sobre branco
    const base = P.cor_rede ? [0, 2, 4].map(i => parseInt(P.cor_rede.replace('#', '').substr(i, 2), 16)) : [135, 135, 135], A = P.opacidade_rede || .2;
    const chapa = op => '#' + base.map(v => Math.round(255 - (255 - v) * A * op).toString(16).padStart(2, '0')).join('').toUpperCase();
    a = a.replace(/<\?xml[^>]*>/, '').replace(/<defs>[\s\S]*?<\/defs>/, '').replace(/class="([^"]+)"/g, (m, cl) => { let op = 1, temFill = false;
      cl.split(/\s+/).forEach(c => { const css_ = css[c] || ''; const o = css_.match(/(?:^|[;\s])opacity:\s*([\d.]+)/); if (o && c !== 'cls-9') op *= +o[1]; if (/fill:/.test(css_)) temFill = true; });
      return temFill ? `fill="${chapa(op)}"` : ''; });
    FUNDO = `<g id="fundo_pontilhado_central" transform="translate(${P.fundo_central_x ?? 1202} ${P.fundo_central_y ?? 52})">${strip(a).replace(/data-name="[^"]*"/g, '')}</g>`;
  }
}
if (P.icone_faixa) {   // ícone do produto na faixa, no lugar da chama da V7
  const s = fs.readFileSync(path.join(dir, P.icone_faixa.svg), 'utf8'); const vb = s.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const h = P.icone_faixa.altura || 210, k = h / vb[3], w = vb[2] * k, cx = P.icone_faixa.cx || 554, cy = P.icone_faixa.cy || 1780;
  ICONE = `<g id="icone_faixa" transform="translate(${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)}) scale(${k.toFixed(4)})" fill="#FFFFFF" fill-opacity="${P.icone_faixa.opacidade || .55}">${strip(s).replace(/<metadata>[\s\S]*?<\/metadata>/, '').replace(/fill="#000000"/g, '')}</g>`;
}
if (P.marca_dagua === 'sol') { const { marcaSol } = require('./d3_faixa.js'); MARCA = marcaSol(2159, P.marca_cy || 760, P.marca_r || 300, P.cor_marca || '#FBEBDD'); }
else if (P.marca_dagua && typeof P.marca_dagua === 'object') {   // marca-d'água a partir de um SVG (potrace), em cor chapada clara
  const m = P.marca_dagua, sv = fs.readFileSync(path.join(dir, m.svg), 'utf8'); const vb = sv.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const w = m.largura || 900, kk = w / vb[2];
  MARCA = `<g id="marca_dagua" transform="translate(${(m.cx || 2159) - w / 2} ${m.top || 300}) scale(${kk.toFixed(5)})" fill="${m.cor || '#EEE6F1'}">${strip(sv).replace(/<metadata>[\s\S]*?<\/metadata>/, '').replace(/fill="#000000"/g, '')}</g>`;
} else if (P.marca_dagua === 'favo') { const { marcaFavo } = require('./propolis_faixa.js'); MARCA = marcaFavo(2159, 380, 1000, P.cor_marca || '#E4EFE7'); }
if (P.selo_faixa) {
  const s = fs.readFileSync(path.join(dir, P.selo_faixa.svg), 'utf8');
  const vb = s.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const w = P.selo_faixa.largura, k = w / vb[2], h = vb[3] * k;
  const x = P.selo_faixa.cx - w / 2, y = P.selo_faixa.cy - h / 2;
  BADGE = `<g id="selo_faixa" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(4)})" fill="#FFFFFF">${strip(s).replace(/fill="#000000"/g, 'fill="#FFFFFF"')}</g>`;
}

// ---------- código de barras EAN-13 / UPC-A (vetor) ----------
function barcode(code) {
  const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const R = L.map(s => s.split('').map(c => c === '1' ? '0' : '1').join('')), G = R.map(s => s.split('').reverse().join(''));
  const PAR = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
  const d = code.split('').map(Number); let bits = '101', left, right, lead, trail = '';
  if (d.length === 13) { const par = PAR[d[0]]; d.slice(1, 7).forEach((x, i) => bits += (par[i] === 'L' ? L : G)[x]); left = d.slice(1, 7).join(''); lead = d[0]; }
  else { d.slice(0, 6).forEach(x => bits += L[x]); left = d.slice(1, 6).join(''); lead = d[0]; trail = d[11]; }
  bits += '01010'; (d.length === 13 ? d.slice(7) : d.slice(6)).forEach(x => bits += R[x]); bits += '101';
  right = d.length === 13 ? d.slice(7).join('') : d.slice(6, 11).join('');
  return { bits, left, right, lead, trail, ean: d.length === 13 };
}
function checkDigitOk(code) { const d = code.split('').map(Number), n = d.length; let s = 0;
  for (let i = 0; i < n - 1; i++) s += d[i] * ((n === 13 ? (i % 2 ? 3 : 1) : (i % 2 ? 1 : 3))); return (10 - s % 10) % 10 === d[n - 1]; }


const RC_SRC = `(() => { const C = ${JSON.stringify(C)};
  ${hex2rgb.toString()} ${rgb2hsl.toString()} ${hsl2rgb.toString()} ${recolor.toString()}
  recolor.base = true;
  const toHex = a => '#' + a.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  window.__rc = c => { const m = String(c).match(/rgba?\\(([\\d.]+)(%?),\\s*([\\d.]+)%?,\\s*([\\d.]+)%?/); if (m) { const k = m[2] ? 2.55 : 1; return toHex(recolor(Math.round(+m[1] * k), Math.round(+m[3] * k), Math.round(+m[4] * k))); }
    if (/^#[0-9a-f]{6}$/i.test(c)) return toHex(recolor(...hex2rgb(c))); return c; }; })()`;

const ff = [[200,'Inter-200'],[400,'Inter-400'],[500,'Inter-500'],[600,'Inter-600'],[700,'Inter-700'],[800,'Inter-800'],[900,'Inter-900']]
  .map(([w, f]) => `@font-face{font-family:'InterT';font-weight:${w};src:url(fonts/${f}.ttf)}`).join('');

function conteudoHTML(qrSvg, bc) {
  const T = PAL;
  const check = `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9"/><path d="M6 10.5l2.6 2.6L14 7.5"/></svg>`;
  const sun = `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="8"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/></svg>`;
  const f = P.facts;
  const linha = r => { const ind = /^\s{2}/.test(r[0]); return `<div class="g row${ind ? ' ind' : ''}"><span>${r[0].trim()}</span><span>${r[1]}</span><span>${r[2]}</span></div>`; };
  const rows = f.linhas.map(linha).join('');
  const hdrHtml = `<div class="g hdr"><span class="pb">${f.cabecalho_esq}</span><span class="c">${P.facts_col_titulo || 'Amount<br>Per Serving'}</span><span class="c">% Daily<br>Value</span></div>`;
  // facts_dividir = N: tabela em duas colunas lado a lado (linhas 0..N-1 | N..fim), cada uma com o seu cabeçalho (formato "split" para muitos nutrientes)
  const corpoFacts = P.facts_dividir
    ? `<div class="split"><div>${hdrHtml}<div class="gap"></div>${f.linhas.slice(0, P.facts_dividir).map(linha).join('')}</div><div>${hdrHtml}<div class="gap"></div>${f.linhas.slice(P.facts_dividir).map(linha).join('')}</div></div>`
    : `${hdrHtml}<div class="gap"></div>${rows}`;
  // código de barras
  const m = (bc.ean ? 446 : 413) / 95, x0 = 3339, y0 = 1263.6, hb = 176, hg = 189;   // UPC-A na largura do V7 oficial (dígito final cabe antes do QR)
  const guard = new Set([0,1,2,45,46,47,48,49,92,93,94]);
  if (!bc.ean) for (let i = 3; i < 10; i++) { guard.add(i); guard.add(i + 82); }      // UPC-A: barras do 1º e do último dígito também são longas
  let bars = ''; for (let i = 0; i < 95; i++) if (bc.bits[i] === '1') bars += `<rect x="${(x0 + i * m).toFixed(2)}" y="${y0}" width="${m.toFixed(3)}" height="${guard.has(i) ? hg : hb}"/>`;
  const dy = y0 + 213, dig = (x, s, a) => `<text x="${x.toFixed(1)}" y="${dy}" text-anchor="${a}">${s}</text>`;
  const digits = dig(x0 - 14, bc.lead, 'end') + dig(x0 + 24 * m, bc.left, 'middle') + dig(x0 + 70 * m, bc.right, 'middle') + (bc.trail !== '' ? dig(x0 + 95 * m + 14, bc.trail, 'start') : '');
  const qr = qrSvg.replace('<svg ', '<svg x="3815" y="1265" width="208" height="208" ');
  const cardX = [1729, 2043, 2334];
  return `<!doctype html><html><head><meta charset="utf-8"><style>${ff}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:4252px;height:1985px;background:transparent;font-family:'InterT';color:${T.NAVY};-webkit-font-smoothing:antialiased}
.abs{position:absolute;transform-origin:0 0}
.sf{background:#fff;border:2px solid ${T.NAVY};border-radius:14px;padding:14px 18px 12px}
.sf h3{font-weight:900;font-size:42px;letter-spacing:-1px;line-height:1}
.sf .srv{font-size:14.5px;font-weight:700;margin-top:6px;line-height:1.3}
.sf .bar{height:8px;background:${T.NAVY};margin-top:7px}
.sf .g{display:grid;grid-template-columns:1fr ${P.facts_col_qtd || 86}px ${P.facts_col_dv || 66}px;align-items:center}
.sf .split{display:grid;grid-template-columns:1fr 1fr;column-gap:14px}
.sf .split>div+div{border-left:1.5px solid ${T.NAVY};padding-left:14px}
.sf .hdr{padding:6px 0;border-bottom:1.5px solid ${T.NAVY}}
.sf .hdr .pb{font-size:13.5px}
.sf .hdr .c{font-size:11px;font-weight:700;text-align:right;line-height:1.15}
.sf .gap{height:8px;border-bottom:1.5px solid ${T.NAVY}}
.sf .row{padding:${P.facts_pad ?? 3.5}px 0;border-bottom:1px solid ${T.LINE};font-size:${P.facts_fonte || 13}px;white-space:nowrap}
.sf .row.ind span:first-child{padding-left:14px}
.sf .row span:nth-child(n+2){text-align:right}
.sf .end{height:5px;background:${T.NAVY};margin-top:-1px}
.sf .nota{font-size:10.5px;line-height:1.3;margin-top:4px}
.col{display:flex;flex-direction:column;gap:${P.gap_esq || 17}px}
.blk h4,.claims h4{font-size:13px;font-weight:800;letter-spacing:3px;text-transform:uppercase;color:${T.BRAND};margin-bottom:6px;display:flex;align-items:center;gap:10px}
.blk h4::before,.claims h4::before{content:'';width:18px;height:3px;background:${T.RED};border-radius:2px}
.blk p{font-size:14px;line-height:1.4;color:${T.TEXT}}
.blk b{font-weight:700;color:${T.NAVY}}
.store{display:flex;gap:12px;align-items:center;border:1px solid ${T.LINE};border-radius:12px;padding:10px 14px;background:#fff}
.store svg{width:30px;height:30px;flex:none;fill:none;stroke:${T.BRAND};stroke-width:2.4;stroke-linecap:round}
.store p{font-size:13.5px;line-height:1.4;color:${T.TEXT}}
.claims ul{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:${P.why_gap ?? 18}px;margin-top:6px}
.claims li{display:flex;gap:10px;align-items:flex-start}
.claims li svg{width:24px;height:24px;flex:none;margin-top:1px;fill:none;stroke:${T.BLUE};stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.claims li b{display:block;font-size:16px;font-weight:800;text-transform:uppercase;letter-spacing:.4px;line-height:1.2}
.claims li span{display:block;font-size:14px;color:${T.MUTE};margin-top:3px;line-height:1.25}
.disc{font-size:12.6px;line-height:1.5;color:${T.TEXT};border-left:3px solid ${T.RED};padding:2px 0 2px 12px}
.card{position:absolute;top:1300px;width:244px;height:121px;border:2px solid ${T.LINE};border-radius:21px;background:#fff;text-align:center;padding-top:20px}
.card .v{font-weight:800;font-size:53px;line-height:1;letter-spacing:-.7px;color:${T.NAVY}}
.card .v small{font-size:26px;font-weight:600;margin-left:4px;color:${P.cor_mg || P.cor_nome || PAL.NOME}}
.card .k{margin-top:8px;font-size:16.5px;font-weight:700;letter-spacing:3.4px;text-transform:uppercase;color:${T.MUTE}}
.pill{position:absolute;left:${2147 - (P.pilula_largura || 540) / 2}px;top:1098px;width:${P.pilula_largura || 540}px;height:78px;border-radius:39px;background:${T.BRAND}}
.codebox{position:absolute;left:3294px;top:1243px;width:753px;height:317px;border:3px solid ${T.LINE};border-radius:30px;background:#fff}
.svgabs{position:absolute;left:0;top:0;width:4252px;height:1985px}
</style></head><body>
<div class="abs" id="col_esq" style="left:78px;top:89px;width:${((P.largura_esq || 490 * 2.29) / (P.escala_esq || 2.29)).toFixed(1)}px;transform:scale(${P.escala_esq || 2.29})"><div class="col">
  <div class="sf"><h3>Supplement Facts</h3><div class="srv">${f.porcao}<br>${f.porcoes}</div><div class="bar"></div>
    ${corpoFacts}<div class="end"></div>${f.notas.map(n => `<div class="nota">${n}</div>`).join('')}</div>
  ${P.blocos.map(b => `<div class="blk"><h4>${b.titulo}</h4><p>${b.texto}</p></div>`).join('')}
  ${P.armazenamento_faixa ? '' : `<div class="store">${sun}<p>${P.armazenamento}</p></div>`}
</div></div>
<div class="abs" style="left:3072px;top:84px;width:490px;transform:scale(2.29)"><div class="claims"><h4>${P.why_titulo}</h4><ul>${P.why.map(([a, b]) => `<li>${check}<div><b>${a}</b><span>${b}</span></div></li>`).join('')}</ul></div></div>
<div class="abs" style="left:3072px;top:850px;width:470px;transform:scale(2.29)"><p class="disc">${P.aviso}</p></div>
${P.cards.map((c, i) => `<div class="card" style="left:${cardX[i]}px"><div class="v">${c.v}${c.u ? `<small>${c.u}</small>` : ''}</div><div class="k">${c.k}</div></div>`).join('')}
${P.pilula_html || '<div class="pill"></div>'}
<div class="codebox"></div>
${P.html_extra || ''}
<svg class="svgabs" viewBox="0 0 4252 1985"><g fill="#000000">${bars}</g><g fill="#000000" font-family="InterT" font-weight="600" font-size="25">${digits}</g>${qr}</svg>
</body></html>`;
}

function outline(pdfIn) {
  const raw = pdfIn.replace(/\.pdf$/, '.raw.svg'); execFileSync('pdftocairo', ['-svg', pdfIn, raw]);
  let s = fs.readFileSync(raw, 'utf8'); fs.unlinkSync(raw);
  const g = {}; s.replace(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"\/>\s*<\/g>/g, (m, id, d) => (g[id] = d, m));
  s = s.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([^"]+)" y="([^"]+)"\/>/g, (m, id, x, y) => g[id] !== undefined ? `<path transform="translate(${x},${y})" d="${g[id]}"/>` : '');
  s = s.replace(/<g id="glyph-[\d-]+">[\s\S]*?<\/g>/g, '');
  if (/<image/.test(s)) throw new Error('conteúdo com <image> sobrando');
  s = s.replace(/id="([^"]+)"/g, 'id="c_$1"').replace(/url\(#([^)]+)\)/g, 'url(#c_$1)').replace(/href="#([^"]+)"/g, 'href="#c_$1"');
  return strip(s);
}

const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function textosVivos() {
  const N = PAL.NOME, L = P.nome_linhas;
  let s = `<g id="textos_vivos">`;
  const TN = P.nome_tamanho || [264.2, 264.2], NC = P.cor_nome || N;
  // nome_contorno: traço na cor do nome para encorpar a Condor Medium (continua texto vivo no Illustrator)
  const NOME_TRACO = P.nome_contorno ? ` stroke="${NC}" stroke-width="${P.nome_contorno}" stroke-linejoin="round"` : '';
  // nome_cores: [[cor por letra da linha 1], [linha 2]] -> uma tspan por letra (ex.: Kids, letras coloridas)
  const linhaNome = (i) => { const txt = L[i], cs = P.nome_cores && P.nome_cores[i];
    return cs ? [...txt].map((ch, j) => `<tspan fill="${cs[j % cs.length]}">${esc(ch)}</tspan>`).join('') : esc(txt); };
  const NY = P.nome_y || [778, 1013];
  s += `<text id="nome_linha_1" x="2159" y="${NY[0]}" text-anchor="middle" font-family="Condor-Medium, Condor" font-weight="500" font-size="${TN[0]}" fill="${NC}"${NOME_TRACO}>${linhaNome(0)}</text>`;
  if (L[1]) s += `<text id="nome_linha_2" x="2159" y="${NY[1]}" text-anchor="middle" font-family="Condor-Medium, Condor" font-weight="500" font-size="${TN[1]}" fill="${NC}"${NOME_TRACO}>${linhaNome(1)}</text>`;
  if (!P.pilula_html) s += `<text id="pilula_texto" x="2147" y="1155" text-anchor="middle" font-family="${P.pilula_fonte || "MyriadPro-Black, 'Myriad Pro'"}" font-weight="${P.pilula_peso || 800}" font-size="${P.pilula_tamanho || 56.9}" fill="#F2F2F2">${esc(P.pilula)}</text>`;
  const FM = `font-family="MyriadPro-Black, 'Myriad Pro Black', 'Myriad Pro', Arial" font-weight="900"`;
  s += `<text id="exp" x="${P.exp_x || 3332}" y="1528" ${FM} font-size="${P.exp_fonte || 31.3}" fill="#000000">EXP: ${esc(P.validade)}</text>`;
  s += `<text id="lote" x="${P.lote_x || 3560}" y="1528" ${FM} font-size="${P.exp_fonte || 31.3}" fill="#000000">LOT#: ${esc(P.lote)}</text>`;
  s += `<text id="scan_1" x="3919" y="1509" text-anchor="middle" ${FM} font-size="27.8" fill="#000000">SCAN TO VERIFY</text>`;
  s += `<text id="scan_2" x="3919" y="1542" text-anchor="middle" ${FM} font-size="27.8" fill="#000000">YOUR BATCH</text>`;
  const rep = P.tarja_rep || 14; let t = "";
  for (let i = 0; i < rep; i++) t += `<tspan>${esc(P.tarja)}</tspan><tspan fill="${PAL.RED}" font-family="Arial-Black, 'Arial Black'" font-weight="800">  ●  </tspan>`;
  s += `<text id="tarja" x="60" y="1964" font-family="Condor-Medium, Condor" font-weight="500" font-size="36.4" letter-spacing=".14em" fill="${P.cor_tarja || N}" xml:space="preserve">${t}</text>`;
  return s + `</g>`;
}

(async () => {
  if (/^00\d{12}$/.test(P.codigo_barras)) P.codigo_barras = P.codigo_barras.slice(2);   // GTIN-14 da GS1 US ('00' + UPC-A)
  if (!checkDigitOk(P.codigo_barras)) throw new Error('dígito verificador inválido: ' + P.codigo_barras);
  const qrSvg = await QR.toString(P.qr_lote_url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#0000' } });
  const bc = barcode(P.codigo_barras);
  const QRMEIO = await QR.toString(P.qr_meio_url || 'https://qrco.de/befV62', { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#0000' } });
  const b = await chromium.launch();

  // conteúdo do produto -> PDF -> contorno
  const html = conteudoHTML(qrSvg, bc); const hf = path.join(dir, `_conteudo_${P.slug}.html`); fs.writeFileSync(hf, html);
  const pc = await b.newPage({ viewport: { width: 4252, height: 1985 } }); await pc.goto('file://' + hf); await pc.evaluate(() => document.fonts.ready);
  const altura = await pc.evaluate(() => { const c = document.querySelector('.col'); const r = c.getBoundingClientRect(); return r.bottom; });
  console.log('coluna esquerda termina em', Math.round(altura), 'pt (limite 1528)');
  const pdfC = path.join(OUT, '_conteudo.pdf'); await pc.pdf({ path: pdfC, width: '4252px', height: '1985px', printBackground: true, pageRanges: '1' });
  const CONTEUDO = `<g id="conteudo_produto" transform="scale(${(4 / 3).toFixed(6)})">${outline(pdfC)}</g>`;
  { const n = (CONTEUDO.match(/mask=/g) || []).length; if (n) console.warn('ATENÇÃO: ' + n + ' máscaras no conteúdo (transparência no HTML) — o Illustrator não mostra; use cor chapada'); } // mascaras no conteúdo
  fs.unlinkSync(pdfC);

  // base V7 -> apaga produto -> recolore -> encaixa faixas, conteúdo, selo e textos
  const pg = await b.newPage({ viewport: { width: 4252, height: 1985 } });
  await pg.goto('file://' + path.join(dir, 'v7.svg'));
  await pg.evaluate(RC_SRC);
  const res = await pg.evaluate(({ BANDS, CONTEUDO, BADGE, CHAMA_B, TEXTOS, QRMEIO, ICONE, MARCA, FUNDO, MANTER_NANO, CHAMA_MARCA, COR_LOGO, COR_E, APAGA }) => {
    const NS = 'http://www.w3.org/2000/svg'; const root = document.querySelector('svg');
    const Z = { left: [60, 80, 1215, 1535], why: [3060, 75, 4130, 532], disc: [3060, 840, 4130, 1000], code: [3285, 1235, 4056, 1566],
      name: [1715, 585, 2605, 1022], pill: [1870, 1090, 2425, 1186], cards: [1720, 1290, 2588, 1432],
      qrcard: [1880, 1430, 2420, 1910], chama: [440, 1640, 670, 1910], nano: [3540, 1620, 3980, 1910], selo: [1435, 175, 1630, 368], logo: [1740, 180, 2560, 380] };
    const inside = (bb, z) => bb.x >= z[0] && bb.y >= z[1] && bb.x + bb.w <= z[2] && bb.y + bb.h <= z[3];
    const lum = c => { const m = String(c).match(/rgb\((\d+), (\d+), (\d+)/); return m ? (.299 * m[1] + .587 * m[2] + .114 * m[3]) / 255 : 1; };
    const leafs = [...root.querySelectorAll('path, use, image, rect, circle, ellipse, line, polyline, polygon')].filter(el => !el.closest('defs, symbol, clipPath, mask, pattern'));
    if (MARCA) { const fr = new DOMParser().parseFromString(`<svg xmlns="${NS}">${MARCA}</svg>`, 'image/svg+xml').documentElement;
      for (const u of root.querySelectorAll('use')) { if (u.closest('defs, mask, clipPath, pattern, symbol')) continue; const r = u.getBoundingClientRect();
        if (Math.abs(r.width - 619) < 6 && Math.abs(r.height - 1060) < 6 && Math.abs(r.left - 1844) < 6) { const alvo = u.parentNode.getAttribute('mask') ? u.parentNode : u;
          [...fr.childNodes].forEach(n => alvo.parentNode.insertBefore(document.importNode(n, true), alvo)); alvo.remove(); break; } } }
    // elementos da V7 com máscara (o Illustrator não mostra máscara): chama-marca-d'água vira vetor chapado, selo Nano perde a máscara, filete do topo sai
    // máscara de alfa constante (pdftocairo: <mask><g filter><rect fill-opacity=X/></g></mask>) -> opacity=X, idêntico ao original
    const alfaMascara = el => { const id = (el.getAttribute('mask') || '').match(/url\(#([^)]+)\)/); const mk = id && document.getElementById(id[1]); if (!mk) return null;
      const rs = mk.querySelectorAll('rect'); if (rs.length !== 1 || mk.querySelectorAll('path, use, image, circle, polygon').length) return null;
      return +(rs[0].getAttribute('fill-opacity') || 1); };
    root.querySelectorAll('[mask]').forEach(el => { if (el.closest('defs, mask')) return; const r = el.getBoundingClientRect();
      if (r.width > 4000 && r.height < 40 && r.top < 60) { el.remove(); return; }
      if (!(MARCA && Math.abs(r.width - 619) < 8 && Math.abs(r.left - 1844) < 8)) { const a = alfaMascara(el); if (a != null) { el.removeAttribute('mask'); el.setAttribute('opacity', String(+a.toFixed(4))); return; } }
      if (!MARCA && Math.abs(r.width - 619) < 8 && Math.abs(r.left - 1844) < 8 && Math.abs(r.height - 1060) < 8) {
        const fr = new DOMParser().parseFromString(`<svg xmlns="${NS}">${CHAMA_MARCA.replace(/__COR__/g, window.__rc('#E0E6F3'))}</svg>`, 'image/svg+xml').documentElement;
        [...fr.childNodes].forEach(n => el.parentNode.insertBefore(document.importNode(n, true), el)); el.remove(); return; }
      if (r.left >= 3540 && r.right <= 3980 && r.top >= 1620 && r.bottom <= 1910) { el.removeAttribute('mask'); el.setAttribute('opacity', '0.7'); return; }   // máscara-1024 = alfa constante 0,7
      if (r.width > 4000 && r.height < 40 && r.top < 60) { el.remove(); return; }
      if (Math.abs(r.left - 487) < 8 && Math.abs(r.top - 1671) < 8 && Math.abs(r.height - 216) < 8) { if (!ICONE) { const fr = new DOMParser().parseFromString(`<svg xmlns="${NS}">${CHAMA_B}</svg>`, 'image/svg+xml').documentElement;
        [...fr.childNodes].forEach(n => el.parentNode.insertBefore(document.importNode(n, true), el)); } el.remove(); return; }
      if (r.height < 8 && r.width < 120) { el.removeAttribute('mask'); return; } });
    const kill = []; let rec = 0, lastBg = null;
    for (const el of leafs) {
      const r = el.getBoundingClientRect(); const bb = { x: r.left, y: r.top, w: r.width, h: r.height };
      if (el.tagName === 'image') { if (+el.getAttribute('width') !== 300) kill.push(el); continue; }
      if (FUNDO && el.tagName === 'use' && el.parentElement && el.parentElement.getAttribute('mask') && el.closest('[clip-path]') && bb.w > 60 && bb.w < 110 && bb.h > 80 && bb.h < 150) { kill.push(el); continue; }
      const cs = getComputedStyle(el);
      if (bb.w > 4000 && bb.h > 1800) { lastBg = el; continue; }
      let k = (bb.y >= 1528 && !inside(bb, Z.qrcard) && (ICONE || !inside(bb, Z.chama)) && !(MANTER_NANO && inside(bb, Z.nano))) || (bb.y < 4 && bb.w > 1500 && bb.h < 260);
      for (const z of ['left', 'why', 'disc', 'code', 'pill', 'cards']) if (inside(bb, Z[z])) k = true;
      for (const z of APAGA) if (inside(bb, z)) k = true;   // apagar_zonas: [[x0,y0,x1,y1]] da V7 (ex.: trocar um ícone da fileira)
      if (inside(bb, Z.name) && lum(cs.fill) < .6) k = true;
      if (k) { kill.push(el); continue; }
      // cor_logo: AMERICA NUTRITION na cor do nome do produto; as barras vermelhas do E ficam vermelhas
      // cor_e_logo: as barras vermelhas do E do AMERICA em outra cor (ex.: verde no Vegan)
      if (COR_E && inside(bb, Z.logo)) { const m = (cs.fill || '').match(/rgb\((\d+), (\d+), (\d+)/); if (m && +m[1] > 150 && +m[2] < 110 && +m[3] < 110) { el.setAttribute('fill', COR_E); el.setAttribute('data-manter-cor', '1'); continue; } }
      if (COR_LOGO && inside(bb, Z.logo)) { const m = (cs.fill || '').match(/rgb\((\d+), (\d+), (\d+)/); const verm = m && +m[1] > 150 && +m[2] < 110 && +m[3] < 110;
        if (!verm) el.setAttribute('fill', COR_LOGO); el.setAttribute('data-manter-cor', '1'); continue; }
      if (inside(bb, Z.selo) && !/^rgb\(38, 70, 14[47]\)$/.test(cs.fill)) { el.setAttribute('data-manter-cor', '1'); continue; }   // selo: bandeira mantém as cores; o texto PREMIUM QUALITY / MADE IN USA vai na cor do frasco
      for (const prop of ['fill', 'stroke']) { const v = cs[prop]; if (v && v.startsWith('rgb')) { const nv = window.__rc(v); if (nv.toUpperCase() !== v.toUpperCase()) { el.setAttribute(prop, nv); rec++; } } }
    }
    kill.forEach(el => el.remove());
    // cores que o pdftocairo guardou em defs (grupos reutilizados, ex.: chama-marca-d'água)
    root.querySelectorAll('[fill]:not([data-manter-cor]), [stroke]:not([data-manter-cor])').forEach(e => { for (const a of ['fill', 'stroke']) { const v = e.getAttribute(a); if (v && /^(rgb|#)/.test(v)) e.setAttribute(a, window.__rc(v)); } });
    root.querySelectorAll('stop').forEach(s => { const c = getComputedStyle(s).stopColor; if (c) s.setAttribute('stop-color', window.__rc(c)); });
    // remove grupos vazios
    let rem; do { rem = 0; root.querySelectorAll('g').forEach(g => { if (!g.closest('defs') && !g.querySelector('path, use, image, rect, circle, ellipse, line, polyline, polygon, text')) { g.remove(); rem++; } }); } while (rem);
    const frag = s => { const d = new DOMParser().parseFromString(`<svg xmlns="${NS}" xmlns:xlink="http://www.w3.org/1999/xlink">${s}</svg>`, 'image/svg+xml'); return [...d.documentElement.childNodes].map(n => document.importNode(n, true)); };
    // faixas no fundo de tudo (logo depois dos defs)
    let ref = root.firstChild; while (ref && (ref.nodeType !== 1 || ref.tagName === 'defs')) ref = ref.nextSibling;
    frag(BANDS).forEach(n => root.insertBefore(n, ref));
    if (FUNDO) {   // a rede original da V7 é um grupo de página inteira com máscara de luminosidade (o Illustrator não mostra): sai, entra a arte vetorial
      root.querySelectorAll('[mask]').forEach(el => { if (el.closest('defs, mask')) return; const r = el.getBoundingClientRect(); if (r.width > 5000 && r.height > 2400) el.remove(); });
      const depoisFaixa = document.getElementById('faixa_baixo').nextSibling; frag(FUNDO).forEach(n => root.insertBefore(n, depoisFaixa)); }
    // selo da faixa, conteúdo e textos por cima de tudo
    [ICONE, BADGE, CONTEUDO, TEXTOS].forEach(s => frag(s).forEach(n => root.appendChild(n)));
    // desdobra <use> de grupos (pdftocairo) em grupos comuns, para o Illustrator abrir como objetos normais
    let usos = 0;
    root.querySelectorAll('#conteudo_produto use').forEach(u => {
      const id = (u.getAttribute('xlink:href') || u.getAttribute('href') || '').slice(1); const alvo = document.getElementById(id);
      if (!alvo) return; const g = document.createElementNS(NS, 'g'); const t = u.getAttribute('transform'); if (t) g.setAttribute('transform', t);
      const c = alvo.cloneNode(true); c.removeAttribute('id'); g.appendChild(c); u.replaceWith(g); usos++; });
    root.querySelectorAll('[data-manter-cor]').forEach(e => e.removeAttribute('data-manter-cor'));
    // QR do meio (na V7 é imagem) -> QR vetorial com o mesmo link
    let qrTrocado = false;
    for (const u of root.querySelectorAll('use')) {
      const t = document.getElementById((u.getAttribute('xlink:href') || u.getAttribute('href') || '').slice(1));
      const img = t && (t.tagName === 'image' ? t : t.querySelector && t.querySelector('image'));
      if (!img || +img.getAttribute('width') !== 300) continue;
      const r = u.getBoundingClientRect(); const ins = r.width * 9 / 300, w = r.width - 2 * ins;
      const d = new DOMParser().parseFromString(QRMEIO, 'image/svg+xml').documentElement; const vb = d.getAttribute('viewBox').split(' ').map(Number);
      const g = document.createElementNS(NS, 'g'); g.setAttribute('id', 'qr_scan_for_more_info');
      g.setAttribute('transform', `translate(${(r.left + ins).toFixed(2)} ${(r.top + ins).toFixed(2)}) scale(${(w / vb[2]).toFixed(5)})`);
      [...d.childNodes].forEach(n => g.appendChild(document.importNode(n, true)));
      u.parentNode.insertBefore(g, u); u.remove(); qrTrocado = true; break;
    }
    // limpa o que ficou órfão: máscaras sem uso -> <use> dentro delas -> imagens rasterizadas das faixas da V7
    let imgs = 0;
    // brilhos/texturas das faixas antigas: retângulos de página inteira mascarados por imagens-faixa (largura >= 4000)
    root.querySelectorAll('image').forEach(im => { if (+im.getAttribute('width') < 4000) return;
      [...root.querySelectorAll('use')].filter(u => (u.getAttribute('xlink:href') || '') === '#' + im.id).forEach(u => { const mk = u.closest('mask'); if (!mk) return;
        root.querySelectorAll(`[mask="url(#${mk.id})"]`).forEach(o => o.remove()); }); });
    for (let volta = 0; volta < 4; volta++) {
      const usadas = new Set(); root.querySelectorAll('[mask], [clip-path], [fill], [filter]').forEach(e => { for (const a of ['mask', 'clip-path', 'fill', 'filter']) { const m = (e.getAttribute(a) || '').match(/url\(#([^)]+)\)/); if (m) usadas.add(m[1]); } });
      root.querySelectorAll('defs mask').forEach(mk => { if (!usadas.has(mk.id)) mk.remove(); });
      const refs = new Set([...root.querySelectorAll('use')].map(u => (u.getAttribute('xlink:href') || u.getAttribute('href') || '').slice(1)));
      root.querySelectorAll('image').forEach(im => { if (!refs.has(im.id)) { im.remove(); imgs++; } });
      root.querySelectorAll('defs > g[id^="source-"]').forEach(g => { if (!refs.has(g.id)) g.remove(); });
    }
    // opacidade de traço/preenchimento definida no GRUPO: o Illustrator não herda -> empurra para cada elemento (multiplicando)
    root.querySelectorAll('g[stroke-opacity], g[fill-opacity]').forEach(g => { for (const a of ['stroke-opacity', 'fill-opacity']) { const v = g.getAttribute(a); if (v == null) continue;
      g.querySelectorAll('path, polygon, polyline, line, circle, ellipse, rect, use').forEach(el => { const own = el.getAttribute(a); el.setAttribute(a, String(+((own == null ? 1 : +own) * +v).toFixed(4))); });
      g.removeAttribute(a); } });
    return { apagados: kill.length, recoloridos: rec, usos, imagensRemovidas: imgs, imagensRestantes: root.querySelectorAll('image').length };
  }, { BANDS, CONTEUDO, BADGE, CHAMA_B, TEXTOS: textosVivos(), QRMEIO, ICONE, MARCA, FUNDO, MANTER_NANO: !!P.manter_nano, CHAMA_MARCA, COR_LOGO: P.cor_logo || '', COR_E: P.cor_e_logo || '', APAGA: P.apagar_zonas || [] });
  console.log('base:', res);
  const svgFinal = '<?xml version="1.0" encoding="UTF-8"?>\n' + await pg.evaluate(() => new XMLSerializer().serializeToString(document.documentElement));
  const fFinal = path.join(OUT, `rotulo_${P.slug}_v7.svg`); fs.writeFileSync(fFinal, svgFinal);

  // prévia (fontes substitutas só para visualizar: Condor -> Barlow Condensed, Myriad -> Source Sans 3)
  const prevHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face{font-family:'Condor-Medium';src:url(${path.join(dir, 'fonts/Barlow-Condensed-500.ttf')})}
    @font-face{font-family:'MyriadPro-Regular';src:url(${path.join(dir, 'fonts/SourceSans3-400.ttf')})}
    @font-face{font-family:'MyriadPro-Black';src:url(${path.join(dir, 'fonts/SourceSans3-900.ttf')})}
    html,body{margin:0;background:#fff}svg{display:block;width:2126px;height:992.5px}</style></head><body>${svgFinal.replace(/^<\?xml[^>]*>/, '')}</body></html>`;
  const hp = path.join(OUT, '_previa.html'); fs.writeFileSync(hp, prevHtml);
  const pp = await b.newPage({ viewport: { width: 2126, height: 993 } }); await pp.goto('file://' + hp, { timeout: 180000 }); await pp.evaluate(() => document.fonts.ready); await pp.waitForTimeout(800);
  await pp.screenshot({ path: path.join(OUT, `previa_${P.slug}.png`), timeout: 180000 });
  await b.close(); if (!process.env.KEEP_HTML) fs.unlinkSync(hf);
  console.log('ok', fFinal);
})();

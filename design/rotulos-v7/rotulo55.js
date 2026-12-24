// Rótulo V7 no formato REAL de impressão: 170 × 55 mm (todos os produtos, 15/12/2026).
// Tipos dentro da regra da FDA para embalagem intermediária (12–40 pol²): Supplement Facts ≥ 6 pt (21 CFR 101.36(i)(2)(ii)).
// Fundo (faixas, rede pontilhada, marca-d'água) vai direto em SVG; o conteúdo é HTML -> PDF -> SVG em contorno (sem fonte);
// nome, tarja e EXP/LOT ficam como texto vivo (editáveis no Illustrator).
// Uso: node rotulo55.js produtos/propolis.json
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright'); const QR = require('qrcode');
const dir = __dirname;
const P = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
P.validade = P.validade || '12/2028';
const OUT = path.join(dir, 'saida', P.slug + '_17x55'); fs.mkdirSync(OUT, { recursive: true });
const MM = 72 / 25.4, Wmm = 170, Hmm = 55, W = Wmm * MM, H = Hmm * MM;
const f2 = v => (+v).toFixed(2);

// ---------- cor (mesma rotação de matiz da V7) ----------
function hex2rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); }
function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; }
function hsl2rgb(h, s, l) { h /= 360; const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
  if (s === 0) return [l, l, l].map(v => Math.round(v * 255)); const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map(v => Math.round(v * 255)); }
const C = P.cor;
function recolor(r, g, b) { const [h, s, l] = rgb2hsl(r, g, b); if (h < 190 || h > 255 || s < .12) return [r, g, b]; return hsl2rgb(C.hue, Math.min(s, C.satMax), l < .6 ? l * C.escurece : l); }
const toHex = a => '#' + a.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
const rc = h => toHex(recolor(...hex2rgb(h)));
const recolorText = s => s.replace(/#([0-9a-fA-F]{6})\b/g, m => rc(m)).replace(/rgb\(\s*([\d.]+)%?,\s*([\d.]+)%?,\s*([\d.]+)%?\s*\)/g, (m, a, b, c) => {
  const pct = m.includes('%'); return toHex(recolor(...[a, b, c].map(x => pct ? Math.round(+x * 2.55) : +x))); });
const T = { NAVY: rc('#0A1A3F'), BRAND: rc('#07388E'), BLUE: rc('#1E4FC2'), MUTE: rc('#4A5B80'), LINE: rc('#C9D5EC'), TEXT: rc('#22304F'), RED: '#E1283F', NOME: P.cor_nome || rc('#1F4392'), TARJA: P.cor_tarja || rc('#1F4392') };

// ---------- utilidades SVG ----------
const strip = s => s.replace(/<\?xml[^>]*>/, '').replace(/<!DOCTYPE[^>]*>/, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const prefixIds = (s, p) => s.replace(/id="([^"]+)"/g, `id="${p}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`).replace(/href="#([^"]+)"/g, `href="#${p}$1"`);
function encaixa(file, x, y, w, opts = {}) {   // insere um SVG (viewBox) na posição/largura em pt
  let s = fs.readFileSync(path.join(dir, file), 'utf8'); const vb = s.match(/viewBox="([^"]+)"/)[1].split(/[\s,]+/).map(Number);
  if (opts.recolor) s = recolorText(s);
  const k = w / vb[2]; const h = vb[3] * k;
  return { svg: `<g id="${opts.id}" transform="translate(${f2(x)} ${f2(y)}) scale(${k.toFixed(5)}) translate(${-vb[0]} ${-vb[1]})">${prefixIds(strip(s), opts.id + '_')}</g>`, h };
}

// ---------- fundo pontilhado central (arte do Jaderson) em cor chapada (sem transparência) ----------
function fundoPontilhado(x, y, w) {
  let a = fs.readFileSync(path.join(dir, 'assets/fundo_pontilhado_central.svg'), 'utf8'); const css = {};
  (a.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1].replace(/([^{}]+)\{([^}]*)\}/g, (m, sel, body) => { sel.split(',').forEach(c => { c = c.trim().replace(/^\./, ''); css[c] = (css[c] || '') + body; }); return m; });
  const base = P.cor_rede ? hex2rgb(P.cor_rede) : [135, 135, 135], A = P.opacidade_rede || .2;
  const chapa = op => toHex(base.map(v => Math.round(255 - (255 - v) * A * op)));
  a = a.replace(/<defs>[\s\S]*?<\/defs>/, '').replace(/class="([^"]+)"/g, (m, cl) => { let op = 1; cl.split(/\s+/).forEach(c => { const o = (css[c] || '').match(/(?:^|;|\s)opacity:\s*([\d.]+)/); if (o && c !== 'cls-9') op *= +o[1]; }); return `fill="${chapa(op)}"`; });
  const k = w / 1855.09;
  return `<g id="fundo_pontilhado_central" transform="translate(${f2(x)} ${f2(y)}) scale(${k.toFixed(5)})">${strip(a).replace(/data-name="[^"]*"/g, '').replace(/class="[^"]*"/g, '')}</g>`;
}

// ---------- código de barras ----------
function barcode(code) {
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const R = L.map(s => s.split('').map(c => c === '1' ? '0' : '1').join('')), G = R.map(s => s.split('').reverse().join(''));
  const PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  const d = code.split('').map(Number); let bits = '101';
  if (d.length === 13) { const par = PAR[d[0]]; d.slice(1, 7).forEach((x, i) => bits += (par[i] === 'L' ? L : G)[x]); } else d.slice(0, 6).forEach(x => bits += L[x]);
  bits += '01010'; (d.length === 13 ? d.slice(7) : d.slice(6)).forEach(x => bits += R[x]); bits += '101';
  return { bits, d, ean: d.length === 13 };
}
const checkOk = c => { const d = c.split('').map(Number), n = d.length; let s = 0; for (let i = 0; i < n - 1; i++) s += d[i] * (n === 13 ? (i % 2 ? 3 : 1) : (i % 2 ? 1 : 3)); return (10 - s % 10) % 10 === d[n - 1]; };

// ---------- layout (mm) ----------
const L = {
  esq: [2.6, 60.4], meio: [62, 108], dir: [110, 167.4],
  topo: 2.7, faixaTopoH: 2.2, conteudoFim: 43.4,
  faixaBaixoTopo: 41.3, tarja: 51.9,
};

function html(qrLote, qrMeio, bc) {
  const f = P.facts, R = P.r55 || {};
  const ff = [[400, 'BSC-400'], [500, 'BSC-500'], [600, 'BSC-600'], [700, 'BSC-700'], [800, 'BSC-800'], [900, 'BSC-900']].map(([w, n]) => `@font-face{font-family:'BSC';font-weight:${w};src:url(fonts/${n}.ttf)}`).join('')
    + [[500, 'BC-500'], [600, 'BC-600'], [700, 'BC-700'], [800, 'BC-800']].map(([w, n]) => `@font-face{font-family:'BC';font-weight:${w};src:url(fonts/${n}.ttf)}`).join('');
  const rows = f.linhas.map(r => { const ind = /^\s{2}/.test(r[0]); return `<tr class="${ind ? 'ind' : ''}"><td>${r[0].trim()}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`; }).join('');
  const blk = (t, x) => `<p><b>${t}:</b> ${x}</p>`;
  // código de barras em mm
  const m = (R.barcode_mm || 29.8) / 95, bx = 0, guard = new Set([0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94]);
  if (!bc.ean) for (let i = 3; i < 10; i++) { guard.add(i); guard.add(i + 82); }
  const hb = R.barras_mm || 7.2, hg = hb + 1.2;
  let bars = ''; for (let i = 0; i < 95; i++) if (bc.bits[i] === '1') bars += `<rect x="${(bx + i * m).toFixed(3)}" y="0" width="${m.toFixed(3)}" height="${guard.has(i) ? hg : hb}"/>`;
  const dg = bc.d; const dy = hb + 2.15;
  const dig = bc.ean ? `<text x="-0.6" y="${dy}" text-anchor="end">${dg[0]}</text><text x="${24 * m}" y="${dy}" text-anchor="middle">${dg.slice(1, 7).join('')}</text><text x="${70 * m}" y="${dy}" text-anchor="middle">${dg.slice(7).join('')}</text>`
    : `<text x="-0.6" y="${dy}" text-anchor="end">${dg[0]}</text><text x="${24 * m}" y="${dy}" text-anchor="middle">${dg.slice(1, 6).join('')}</text><text x="${70 * m}" y="${dy}" text-anchor="middle">${dg.slice(6, 11).join('')}</text><text x="${95 * m + 0.6}" y="${dy}">${dg[11]}</text>`;
  const cardsHtml = P.cards.map(c => `<div class="card"><div class="v">${c.v}${c.u ? `<small>${c.u}</small>` : ''}</div><div class="k">${c.k}</div></div>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${ff}
@page{size:${Wmm}mm ${Hmm}mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${Wmm}mm;height:${Hmm}mm;background:transparent;font-family:'BSC';color:${T.NAVY};-webkit-font-smoothing:antialiased;overflow:hidden}
.abs{position:absolute}
/* Supplement Facts — corpo 6.5 pt, cabeçalhos/rodapé 6 pt (mín. FDA 6 pt) */
.sf{position:absolute;left:${L.esq[0]}mm;top:${L.topo}mm;width:${L.esq[1] - L.esq[0]}mm;background:#fff;border:0.6pt solid ${T.NAVY};border-radius:1.4mm;padding:0.8mm 1.4mm 0.7mm;font-family:'BC'}
.sf .tit{display:flex;justify-content:space-between;align-items:flex-end}.sf h3{font-family:'BSC';font-weight:900;font-size:12.5pt;line-height:0.95;letter-spacing:-0.2pt}
.sf .srv{font-size:6.2pt;font-weight:600;line-height:1.08;text-align:right}
.sf .bar{height:1.5pt;background:${T.NAVY};margin-top:0.35mm}
.sf table{width:100%;border-collapse:collapse;font-size:6.2pt;line-height:1.0;font-weight:500}
.sf th{font-size:6pt;font-weight:700;text-align:right;padding:0.25mm 0 0.2mm;border-bottom:0.7pt solid ${T.NAVY};line-height:1.05;white-space:nowrap;padding-left:1.2mm}
.sf th:first-child{text-align:left}
.sf td{padding:0.12mm 0;border-bottom:0.35pt solid ${T.LINE};vertical-align:top}
.sf td:nth-child(2),.sf td:nth-child(3){text-align:right;white-space:nowrap;padding-left:1.2mm}
.sf tr.ind td:first-child{padding-left:2.2mm}
.sf tr:last-child td{border-bottom:none}
.sf .end{height:1.2pt;background:${T.NAVY}}
.sf .nota{font-size:6pt;line-height:1.1;margin-top:0.25mm}
.txt p{font-family:'BC';font-weight:500;font-size:6.2pt;line-height:1.08;color:${T.TEXT};margin-bottom:0.35mm}
.txt b{font-weight:800;color:${T.NAVY};text-transform:uppercase;letter-spacing:0.15pt}
.oi{position:absolute;left:${L.esq[0] + 0.3}mm;width:${L.esq[1] - L.esq[0] - 0.3}mm}
.dir{position:absolute;left:${L.dir[0]}mm;top:${L.topo}mm;width:${L.dir[1] - L.dir[0]}mm}
.empresa{font-family:'BC';font-weight:500;font-size:6.2pt;line-height:1.08;color:${T.TEXT}}
.empresa b{font-weight:800;color:${T.NAVY}}
.codebox{position:absolute;left:${L.dir[0]}mm;width:${L.dir[1] - L.dir[0]}mm;height:${R.codebox_h || 14.4}mm;border:0.6pt solid ${T.LINE};border-radius:1.6mm;background:#fff}
.codebox svg{position:absolute;overflow:visible}
.scan{position:absolute;font-weight:800;font-size:5.1pt;line-height:1.05;text-align:center;color:#000;white-space:nowrap}
.ds{position:absolute;left:${L.meio[0]}mm;width:${L.meio[1] - L.meio[0]}mm;text-align:center;font-weight:600;font-size:5.4pt;letter-spacing:1.5pt;color:${T.NAVY};white-space:nowrap}
.ds span{display:inline-block;vertical-align:middle;width:4mm;height:0.4pt;background:${T.MUTE};margin:0 1.4mm}
.cards{position:absolute;left:${L.meio[0] + 1}mm;width:${L.meio[1] - L.meio[0] - 2}mm;display:flex;gap:1.6mm;justify-content:center}
.card{flex:1;max-width:15mm;height:5.6mm;border:0.5pt solid ${T.LINE};border-radius:1.4mm;background:#fff;text-align:center;padding-top:0.45mm}
.card .v{font-weight:800;font-size:9pt;line-height:1;color:${T.NAVY}}
.card .v small{font-size:5pt;font-weight:700;margin-left:0.3mm;color:${T.BLUE}}
.card .k{font-weight:700;font-size:4.4pt;letter-spacing:0.5pt;text-transform:uppercase;color:${T.MUTE};margin-top:0.25mm;white-space:nowrap}
.qrcard{position:absolute;background:#ECECEC;border-radius:1.2mm;text-align:center}
.qrcard .cap{font-size:4.3pt;font-weight:600;color:#333;letter-spacing:0.1pt;white-space:nowrap}
.netq{position:absolute;color:#fff;text-align:center;font-weight:800;line-height:1}
</style></head><body>
<div class="sf"><div class="tit"><h3>Supplement Facts</h3><div class="srv">${f.porcao}<br>${f.porcoes}</div></div><div class="bar"></div>
  <table><tr><th>${f.cabecalho_esq || ''}</th><th>Amount Per Serving</th><th>% Daily Value</th></tr>${rows}</table><div class="end"></div>
  ${f.notas.map(n => `<div class="nota">${n}</div>`).join('')}</div>
<div class="oi txt" id="oi">${blk(P.blocos[0].titulo, P.blocos[0].texto)}</div>
<div class="dir txt" id="dir">${P.blocos.slice(1).map(b => blk(b.titulo, b.texto)).join('')}${blk('Storage', P.armazenamento)}
  <div class="empresa"><b>${R.empresa_titulo || 'Distributed by'}:</b> America Nutrition L.S. LLC · 169 Madison Avenue, New York, NY 10016 · USA · +1 (347) 222-5493 · americanutrition.com</div></div>
<div class="codebox" id="codebox">
  <svg style="left:4.2mm;top:1.1mm" width="${(95 * m).toFixed(2)}mm" height="${(hb + 3.2).toFixed(2)}mm" viewBox="0 0 ${(95 * m).toFixed(3)} ${(hb + 3.2).toFixed(3)}"><g fill="#000">${bars}</g><g fill="#000" font-family="BSC" font-weight="600" font-size="2.05">${dig}</g></svg>
  <div style="position:absolute;right:2mm;top:1.1mm;width:${R.qr_lote_mm || 8.6}mm;height:${R.qr_lote_mm || 8.6}mm">${qrLote.replace('<svg ', '<svg width="100%" height="100%" ')}</div>
  <div class="scan" style="right:0.3mm;width:${(R.qr_lote_mm || 8.6) + 5}mm;top:${(R.qr_lote_mm || 8.6) + 1.5}mm">SCAN TO VERIFY<br>YOUR BATCH</div>
</div>
<div class="ds" id="ds" style="top:${R.ds_top || 11.6}mm"><span></span>DIETARY SUPPLEMENT<span></span></div>
${P.pilula_html55 || ''}
<div class="cards" id="cards" style="top:${R.cards_top || 34.1}mm">${cardsHtml}</div>
<div class="qrcard" id="qrcard" style="left:${85 - (R.qrcard_w || 15) / 2}mm;top:${R.qrcard_top || 40.4}mm;width:${R.qrcard_w || 15}mm;height:${R.qrcard_h || 10.5}mm;padding-top:0.9mm">
  <div style="width:${R.qrmeio_mm || 7.6}mm;height:${R.qrmeio_mm || 7.6}mm;margin:0 auto">${qrMeio.replace('<svg ', '<svg width="100%" height="100%" ')}</div><div class="cap" style="margin-top:0.45mm">SCAN FOR MORE INFO</div></div>
${R.netq_html || ''}
</body></html>`;
}

function outline(pdfIn) {
  const raw = pdfIn.replace(/\.pdf$/, '.raw.svg'); execFileSync('pdftocairo', ['-svg', pdfIn, raw]);
  let s = fs.readFileSync(raw, 'utf8'); fs.unlinkSync(raw);
  const g = {}; s.replace(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"\/>\s*<\/g>/g, (m, id, d) => (g[id] = d, m));
  s = s.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([^"]+)" y="([^"]+)"\/>/g, (m, id, x, y) => g[id] !== undefined ? `<path transform="translate(${x},${y})" d="${g[id]}"/>` : '');
  s = s.replace(/<g id="glyph-[\d-]+">[\s\S]*?<\/g>/g, '');
  if (/<image/.test(s)) throw new Error('conteúdo com <image> sobrando');
  return prefixIds(strip(s), 'c_');
}

const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function textosVivos() {
  const R = P.r55 || {}, x = 85 * MM, Ln = P.nome_linhas, TN = R.nome_pt || [20, 18.5];
  let s = `<g id="textos_vivos">`;
  s += `<text id="nome_linha_1" x="${f2(x)}" y="${f2((R.nome_y || [19.4, 26.5])[0] * MM)}" text-anchor="middle" font-family="Condor-Medium, Condor" font-weight="500" font-size="${TN[0]}" fill="${T.NOME}">${esc(Ln[0])}</text>`;
  if (Ln[1]) s += `<text id="nome_linha_2" x="${f2(x)}" y="${f2((R.nome_y || [19.4, 26.5])[1] * MM)}" text-anchor="middle" font-family="Condor-Medium, Condor" font-weight="500" font-size="${TN[1]}" fill="${T.NOME}">${esc(Ln[1])}</text>`;
  const FM = `font-family="MyriadPro-Black, 'Myriad Pro Black', 'Myriad Pro', Arial" font-weight="900"`;
  const cbTop = R.codebox_top_mm, cbL = L.dir[0];
  s += `<text id="exp" x="${f2((cbL + 4.2) * MM)}" y="${f2((cbTop + 13.15) * MM)}" ${FM} font-size="6.5" fill="#000000">EXP: ${esc(P.validade)}</text>`;
  s += `<text id="lote" x="${f2((cbL + 18.5) * MM)}" y="${f2((cbTop + 13.15) * MM)}" ${FM} font-size="6.5" fill="#000000">LOT#: ${esc(P.lote)}</text>`;
  const rep = R.tarja_rep || 9; let t = '';
  for (let i = 0; i < rep; i++) t += `<tspan>${esc(P.tarja)}</tspan><tspan fill="${T.RED}" font-family="Arial-Black, 'Arial Black'" font-weight="800">  ●  </tspan>`;
  s += `<text id="tarja" x="${f2(3 * MM)}" y="${f2(54.1 * MM)}" font-family="Condor-Medium, Condor" font-weight="500" font-size="6.6" letter-spacing=".14em" fill="${T.TARJA}" xml:space="preserve">${t}</text>`;
  return s + `</g>`;
}

(async () => {
  const R = P.r55 = P.r55 || {};
  let code = P.codigo_barras; if (/^00\d{12}$/.test(code)) code = code.slice(2); if (!checkOk(code)) throw new Error('dígito verificador inválido: ' + code);
  const dark = R.cor_qr || T.NAVY;
  const qrLote = await QR.toString(P.qr_lote_url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#0000' } });
  const qrMeio = await QR.toString(P.qr_meio_url || 'https://qrco.de/befV62', { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark, light: '#0000' } });
  const b = await chromium.launch();
  // 1) mede o conteúdo e posiciona os blocos que dependem de altura
  const hf = path.join(dir, `_c55_${P.slug}.html`);
  let pg = await b.newPage({ viewport: { width: Math.ceil(Wmm * 96 / 25.4), height: Math.ceil(Hmm * 96 / 25.4) } });
  const px2mm = 25.4 / 96;
  const montar = async () => { fs.writeFileSync(hf, html(qrLote, qrMeio, barcode(code))); await pg.goto('file://' + hf); await pg.evaluate(() => document.fonts.ready); };
  R.codebox_top_mm = R.codebox_top_mm || 25; await montar();
  const med = async () => pg.evaluate(() => { const r = id => { const e = document.querySelector(id); if (!e) return null; const b = e.getBoundingClientRect(); return [b.top, b.bottom, b.left, b.right]; }; return { sf: r('.sf'), dir: r('#dir'), cb: r('#codebox') }; });
  let mm = await med();
  const sfBottom = mm.sf[1] * px2mm; const dirBottom = mm.dir[1] * px2mm;
  await pg.evaluate(([a, c]) => { document.querySelector('#oi').style.top = a + 'mm'; document.querySelector('#codebox').style.top = c + 'mm'; }, [sfBottom + 1.0, dirBottom + 0.6]);
  R.codebox_top_mm = dirBottom + 0.6;
  fs.writeFileSync(hf, (await pg.content()));
  mm = await pg.evaluate(() => { const r = id => { const b = document.querySelector(id).getBoundingClientRect(); return b.bottom; }; return { oi: r('#oi'), cb: r('#codebox'), sf: r('.sf') }; });
  const limites = { esquerda_fim_mm: +(mm.oi * px2mm).toFixed(2), direita_fim_mm: +(mm.cb * px2mm).toFixed(2), facts_fim_mm: +(mm.sf * px2mm).toFixed(2), limite_mm: L.conteudoFim };
  console.log('alturas:', limites);
  const pdfC = path.join(OUT, '_conteudo.pdf');
  await pg.pdf({ path: pdfC, width: Wmm + 'mm', height: Hmm + 'mm', printBackground: true, preferCSSPageSize: true, pageRanges: '1' });
  const CONTEUDO = `<g id="conteudo_produto">${outline(pdfC)}</g>`; fs.unlinkSync(pdfC);

  // 2) fundo e peças vetoriais
  const topo = fs.readFileSync(path.join(dir, 'assets/faixa_topo_dupla_reta.svg'), 'utf8');
  const FTOPO = `<g id="faixa_topo" transform="scale(${(W / 2000).toFixed(5)} ${(L.faixaTopoH * MM / 84).toFixed(5)})">${prefixIds(recolorText(strip(topo)), 'ft_')}</g>`;
  let baixo = recolorText(strip(fs.readFileSync(path.join(dir, 'assets/faixa_ondulada_dupla_molecula_2d.svg'), 'utf8')));
  if (P.faixa_desenho === 'propolis') { const { faixaPropolis } = require('./propolis_faixa.js'); const gs = faixaPropolis(R.vagas || [[150, 760], [1240, 1800]]);
    baixo = baixo.replace(/<g id="molecula_1"[\s\S]*?(?=<g id="molecula_2")/, `<g id="artepillin_c">${gs[0]}</g>`).replace(/<g id="molecula_2"[\s\S]*?(?=<g id="sombra_borda")/, `<g id="abelhas_baccharis">${gs[1]}</g>`); }
  const kb = W / 2000, yb = L.faixaBaixoTopo * MM;
  const FBAIXO = `<clipPath id="clip_faixa"><rect x="0" y="0" width="${f2(W)}" height="${f2(L.tarja * MM)}"/></clipPath><g clip-path="url(#clip_faixa)"><g id="faixa_baixo" transform="translate(0 ${f2(yb)}) scale(${kb.toFixed(5)})">${prefixIds(baixo, 'fb_')}</g></g>`;
  const REDE = fundoPontilhado((R.rede_x || 54) * MM, (R.rede_y || 1.2) * MM, (R.rede_w || 62) * MM);
  let MARCA = ''; if (P.marca_dagua === 'favo') { const { marcaFavo } = require('./propolis_faixa.js'); const k = (R.marca_h || 27) * MM / 1000;
    MARCA = `<g id="marca_dagua" transform="translate(${f2(85 * MM)} ${f2((R.marca_y || 9) * MM)}) scale(${k.toFixed(5)}) translate(-2159 -380)">${marcaFavo(2159, 380, 1000, P.cor_marca || '#E4EFE7')}</g>`; }
  const logo = encaixa('assets/logo_america.svg', (R.logo_x || 70.2) * MM, (R.logo_y || 4.0) * MM, (R.logo_w || 29) * MM, { id: 'logo', recolor: true });
  const selo = encaixa('assets/selo_usa.svg', (R.selo_x || 61.6) * MM, (R.selo_y || 3.6) * MM, (R.selo_w || 7.4) * MM, { id: 'selo' });
  let ICONE = ''; if (P.icone_faixa) { const s = fs.readFileSync(path.join(dir, P.icone_faixa.svg), 'utf8'); const vb = s.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
    const h = (R.icone_h || 6.4) * MM, k = h / vb[3], w = vb[2] * k, cx = (R.icone_x || 7) * MM, cy = (R.icone_y || 47.2) * MM;
    ICONE = `<g id="icone_faixa" transform="translate(${f2(cx - w / 2)} ${f2(cy - h / 2)}) scale(${k.toFixed(5)})" fill="#FFFFFF" fill-opacity="${P.icone_faixa.opacidade || .6}">${strip(s).replace(/<metadata>[\s\S]*?<\/metadata>/, '').replace(/fill="#000000"/g, '')}</g>`; }
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${Wmm}mm" height="${Hmm}mm" viewBox="0 0 ${f2(W)} ${f2(H)}">
<rect id="fundo_branco" width="${f2(W)}" height="${f2(H)}" fill="#FFFFFF"/>
${REDE}${MARCA}${FTOPO}${FBAIXO}${ICONE}${logo.svg}${selo.svg}${CONTEUDO}${textosVivos()}
</svg>`;
  const fFinal = path.join(OUT, `rotulo_${P.slug}_17x55.svg`); fs.writeFileSync(fFinal, svg);
  fs.writeFileSync(path.join(OUT, 'medidas.json'), JSON.stringify(limites, null, 2));
  // 3) prévia (fontes substitutas para Condor/Myriad)
  const prev = path.join(OUT, '_previa.html');
  fs.writeFileSync(prev, `<html><head><meta charset="utf-8"><style>@font-face{font-family:Condor;src:url(${path.join(dir, 'fonts/Barlow-Condensed-500.ttf')})}@font-face{font-family:'Myriad Pro';font-weight:900;src:url(${path.join(dir, 'fonts/SourceSans3-900.ttf')})}@font-face{font-family:'Arial Black';src:url(${path.join(dir, 'fonts/Inter-900.ttf')})}body{margin:0;background:#fff}</style></head><body>${svg.replace(/^<\?xml[^>]*>/, '').replace(/width="170mm" height="55mm"/, 'width="2550" height="825"')}</body></html>`);
  pg = await b.newPage({ viewport: { width: 2550, height: 825 } }); await pg.goto('file://' + prev, { timeout: 120000 }); await pg.waitForTimeout(800);
  await pg.screenshot({ path: path.join(OUT, `previa_${P.slug}_17x55.png`) });
  await b.close(); fs.unlinkSync(hf);
  console.log('ok', fFinal);
})().catch(e => { console.error(e); process.exit(1); });

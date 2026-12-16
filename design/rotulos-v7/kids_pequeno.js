// Rótulo PEQUENO no estilo V7 (ImunoFosfo Kids, 11,5 × 4,5 cm): composição própria, letra legível no tamanho real.
// Unidades internas: viewBox 5070,85 × 1984,25 (1 unidade = 0,0643 pt no tamanho final) -> 62 u ≈ 4 pt.
// Tudo em HTML -> PDF (Chromium) -> SVG (pdftocairo) com texto em contorno; nome (Condor) e EXP/LOTE ficam como texto vivo.
// uso: node kids_pequeno.js produtos/imunofosfo_kids_p.json
const fs = require('fs'), path = require('path'); const { execFileSync } = require('child_process');
const { chromium } = require('playwright'); const QR = require('qrcode');
const dir = __dirname, P = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const W = 5070.85, H = 1984.25, WF = P.largura_final || 325.984, HF = P.altura_final || 127.559;
const OUT = path.join(dir, 'saida', P.slug); fs.mkdirSync(OUT, { recursive: true });
const C = Object.assign({ NAVY: '#1D3E82', TEXT: '#22304F', BB: '#6083BB', BBL: '#C7D7EF', LINE: '#C9D5EC', RED: '#E1283F', MARCA: '#DCE6F6' }, P.cores || {});
const strip = s => s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------- faixas da V7 em azul bebê ----------
const MAPA = Object.assign({ '#081634': '#4E6EA8', '#0C2152': '#5878B3', '#1A4699': '#7896CF', '#2A5BD7': '#8DA8DC', '#4A7FE6': '#A3BAE6', '#9DB8F0': '#CCDAF2' }, P.mapa_faixa || {});
const azulBebe = s => s.replace(/#[0-9A-Fa-f]{6}\b/g, m => MAPA[m.toUpperCase()] || m);
let fTopo = azulBebe(strip(fs.readFileSync(path.join(dir, 'assets/faixa_topo_dupla_reta.svg'), 'utf8')));
let fBaixo = azulBebe(strip(fs.readFileSync(path.join(dir, 'assets/faixa_ondulada_dupla_molecula_2d.svg'), 'utf8')))
  .replace(/<g id="molecula_1"[\s\S]*?(?=<g id="molecula_2")/, '').replace(/<g id="molecula_2"[\s\S]*?(?=<g id="sombra_borda")/, '');

// ---------- rede pontilhada central (mesma conversão do kit: cor chapada, sem transparência) ----------
let REDE = '';
{ let a = fs.readFileSync(path.join(dir, 'assets/fundo_pontilhado_central.svg'), 'utf8'); const css = {};
  (a.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1].replace(/([^{}]+)\{([^}]*)\}/g, (m, sel, body) => { sel.split(',').forEach(c => { c = c.trim().replace(/^\./, ''); css[c] = (css[c] || '') + body; }); return m; });
  const base = [135, 135, 135], A = P.opacidade_rede || .2;
  const chapa = op => '#' + base.map(v => Math.round(255 - (255 - v) * A * op).toString(16).padStart(2, '0')).join('').toUpperCase();
  a = a.replace(/<\?xml[^>]*>/, '').replace(/<defs>[\s\S]*?<\/defs>/, '').replace(/class="([^"]+)"/g, (m, cl) => { let op = 1, temFill = false;
    cl.split(/\s+/).forEach(c => { const s = css[c] || ''; const o = s.match(/(?:^|[;\s])opacity:\s*([\d.]+)/); if (o && c !== 'cls-9') op *= +o[1]; if (/fill:/.test(s)) temFill = true; });
    return temFill ? `fill="${chapa(op)}"` : ''; });
  const vb = (fs.readFileSync(path.join(dir, 'assets/fundo_pontilhado_central.svg'), 'utf8').match(/viewBox="([^"]+)"/) || [0, '0 0 1855 862'])[1];
  const k = P.rede_escala || 1.25, vw = +vb.split(/\s+/)[2], vh = +vb.split(/\s+/)[3];
  const vx = +vb.split(/\s+/)[0], vy = +vb.split(/\s+/)[1];
  REDE = `<g id="fundo_pontilhado_central" transform="translate(${(W / 2 - vw * k / 2).toFixed(1)} ${P.rede_top || 120}) scale(${k}) translate(${-vx} ${-vy})">${strip(a).replace(/data-name="[^"]*"/g, '')}</g>`;
}
const svgAsset = (f, css, troca) => { let s = fs.readFileSync(path.join(dir, f), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/<!DOCTYPE[^>]*>/, '').replace(/<metadata>[\s\S]*?<\/metadata>/, '');
  if (troca) s = troca(s); return s.replace(/<svg /, `<svg style="${css}" `); };

// ---------- código de barras (UPC-A) ----------
function barcode(code) {
  const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const R = L.map(s => s.split('').map(c => c === '1' ? '0' : '1').join(''));
  const d = code.split('').map(Number); let bits = '101'; d.slice(0, 6).forEach(x => bits += L[x]); bits += '01010'; d.slice(6).forEach(x => bits += R[x]); bits += '101';
  return { bits, lead: d[0], left: d.slice(1, 6).join(''), right: d.slice(6, 11).join(''), trail: d[11] };
}
const checkOk = c => { const d = c.split('').map(Number); let s = 0; for (let i = 0; i < 11; i++) s += d[i] * (i % 2 ? 1 : 3); return (10 - s % 10) % 10 === d[11]; };

(async () => {
  let upc = P.codigo_barras; if (/^00\d{12}$/.test(upc)) upc = upc.slice(2); if (!checkOk(upc)) throw new Error('UPC inválido');
  const bc = barcode(upc);
  const qrLote = await QR.toString(P.qr_lote_url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#0000' } });
  const qrInfo = await QR.toString(P.qr_meio_url || 'https://qrco.de/befV62', { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#0000' } });
  const qr = (s, x, y, w) => s.replace('<svg ', `<svg style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${w}px" `);

  // geometria
  const L0 = 70, LW = P.col_esq || 1500, RX = P.col_dir_x || 3470, RW = W - RX - 70;
  const topoH = 170, baixoY = P.faixa_y || 1515, baixoH = H - 92 - baixoY, tarjaY = H - 92;
  const F = Object.assign({ corpo: 60, tit: 50, facts: 64, factsTit: 160, srv: 62, nota: 46 }, P.fontes || {});
  const sun = `<svg viewBox="0 0 48 48" style="width:120px;height:120px;flex:none;fill:none;stroke:#FFFFFF;stroke-width:2.4;stroke-linecap:round"><circle cx="24" cy="24" r="8"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/></svg>`;
  const f = P.facts;
  const rows = f.linhas.map(r => `<div class="g row"><span>${r[0]}</span><span>${r[1]}</span>${P.sem_dv ? '' : `<span>${r[2]}</span>`}</div>`).join('');
  const blk = (t, x) => `<div class="blk"><h4>${t}</h4><p>${x}</p></div>`;
  // código: caixa branca com barras + QR do lote + EXP/LOTE (texto vivo depois)
  const CY = P.codigo_y || 1225;
  const CXB = P.codigo_caixa ? { x: RX, y: CY - 40, w: RW, h: P.caixa_h || 330 } : null;   // caixa com borda clara (padrão Kids oficial)
  const bw = P.barras_largura || 820, m = bw / 95, bx = RX + (CXB ? 60 : 30), by = CY, bh = P.barras_h || 178, bhg = bh + 22;
  const guard = new Set([0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94]); for (let i = 3; i < 10; i++) { guard.add(i); guard.add(i + 82); }
  let bars = ''; for (let i = 0; i < 95; i++) if (bc.bits[i] === '1') bars += `<rect x="${(bx + i * m).toFixed(2)}" y="${by}" width="${m.toFixed(3)}" height="${guard.has(i) ? bhg : bh}"/>`;
  const dy = by + bhg + 42, dig = (x, s, a) => `<text x="${x.toFixed(1)}" y="${dy}" text-anchor="${a}">${s}</text>`;
  const digits = dig(bx - 16, bc.lead, 'end') + dig(bx + 24 * m, bc.left, 'middle') + dig(bx + 70 * m, bc.right, 'middle') + dig(bx + 95 * m + 16, bc.trail, 'start');
  const QW = P.qr_lado || 262, qx = bx + bw + (CXB ? 60 : 70), qy = CY - 8;

  const nomeCx = W / 2;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${[[400, 'Inter-400'], [500, 'Inter-500'], [600, 'Inter-600'], [700, 'Inter-700'], [800, 'Inter-800'], [900, 'Inter-900']].map(([w, n]) => `@font-face{font-family:'InterT';font-weight:${w};src:url(fonts/${n}.ttf)}`).join('')}
@font-face{font-family:'BC';font-weight:600;src:url(fonts/BC-600.ttf)}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;background:transparent;font-family:'InterT';color:${C.TEXT};-webkit-font-smoothing:antialiased;overflow:hidden}
.a{position:absolute}
.sf{background:#fff;border:6px solid ${C.NAVY};border-radius:34px;padding:30px 44px 26px}
.sf h3{font-weight:900;font-size:${F.factsTit}px;letter-spacing:-3px;line-height:1;color:${C.NAVY}}
.sf .srv{font-size:${F.srv}px;font-weight:700;margin-top:12px;line-height:1.25;color:${C.NAVY}}
.sf .bar{height:20px;background:${C.NAVY};margin-top:16px}
.sf .g{display:grid;grid-template-columns:1fr ${P.col_qtd || 300}px${P.sem_dv ? '' : ` ${P.col_dv || 210}px`};align-items:center}
.sf .hdr{padding:12px 0;border-bottom:4px solid ${C.NAVY}}
.sf .hdr span{font-size:${F.nota}px;font-weight:800;text-align:right;line-height:1.1;color:${C.NAVY}}
.sf .hdr .pb{text-align:left;font-weight:600;font-size:${F.blend || 50}px}
.sf .row{padding:${P.facts_pad ?? 12}px 0;border-bottom:3px solid ${C.LINE};font-size:${F.facts}px;white-space:nowrap;color:${C.NAVY}}
.sf .row span:nth-child(n+2){text-align:right}
.sf .end{height:14px;background:${C.NAVY};margin-top:-3px}
.sf .nota{font-size:${F.nota}px;margin-top:10px;color:${C.TEXT}}
.blk h4{font-size:${F.tit}px;font-weight:800;letter-spacing:9px;text-transform:uppercase;color:${C.NAVY};margin-bottom:12px;display:flex;align-items:center;gap:22px}
.blk h4::before{content:'';width:44px;height:8px;background:${C.RED};border-radius:4px}
.blk p{font-size:${F.corpo}px;line-height:1.32;color:${C.TEXT}}
.blk b{font-weight:800;color:${C.NAVY}}
.col{display:flex;flex-direction:column;gap:${P.gap || 44}px}
.branco{color:#FFFFFF}
</style></head><body>
<!-- tarja -->
<div class="a" style="left:0;top:${tarjaY}px;width:${W}px;height:92px;background:#fff;white-space:nowrap;overflow:hidden;font-family:BC;font-weight:600;font-size:58px;letter-spacing:10px;color:${C.BB};line-height:92px;padding-left:40px">${Array.from({ length: 16 }, () => `${esc(P.tarja)}<span style="color:${C.RED};font-family:InterT;font-weight:900;font-size:40px;margin:0 34px;vertical-align:4px">●</span>`).join('')}</div>

<!-- coluna esquerda -->
<div class="a col" style="left:${L0}px;top:${topoH + 40}px;width:${LW}px">
  <div class="sf"><h3>${P.facts_titulo || 'Supplement Facts'}</h3><div class="srv">${f.porcao}<br>${f.porcoes}</div><div class="bar"></div>
    <div class="g hdr"><span class="pb">${f.cabecalho_esq || ''}</span><span>${P.facts_col_titulo || 'Amount<br>Per Serving'}</span>${P.sem_dv ? '' : '<span>% Daily<br>Value</span>'}</div>${rows}<div class="end"></div>
    ${(f.notas || []).map(n => `<div class="nota">${n}</div>`).join('')}</div>
  ${(P.blocos_esq || []).map(b => blk(b.titulo, b.texto)).join('')}
</div>
<!-- centro -->
${svgAsset('assets/selo_usa.svg', `position:absolute;left:${(nomeCx - 760).toFixed(0)}px;top:${topoH + 40}px;width:250px;height:auto`, s => s.replace(/rgb\(14\.851379%, 27\.49939%, 56\.608582%\)|rgb\(19\.172668%, 34\.127808%, 68\.659973%\)/g, C.NAVY))}
${svgAsset('assets/logo_america.svg', `position:absolute;left:${(nomeCx - 460).toFixed(0)}px;top:${topoH + 50}px;width:1000px;height:auto`, s => s.replace(/rgb\(14\.851379%, 27\.49939%, 56\.608582%\)/g, C.NAVY))}
<div class="a" style="left:${nomeCx - 800}px;top:${topoH + 330}px;width:1600px;display:flex;align-items:center;gap:36px;justify-content:center">
  <div style="flex:1;height:4px;background:#8C97AD"></div><div style="font-size:58px;font-weight:600;letter-spacing:22px;color:${C.TEXT}">${P.categoria || 'DIETARY SUPPLEMENT'}</div><div style="flex:1;height:4px;background:#8C97AD"></div></div>
<!-- pílula -->
<div class="a" style="left:${nomeCx - 620}px;top:${P.pilula_y || 1240}px;width:1240px;height:130px;border-radius:65px;background:${C.NAVY};display:flex;align-items:center;overflow:hidden">
  <div style="height:100%;padding:0 70px 0 64px;display:flex;align-items:center;background:#FFFFFF;border-radius:65px 0 0 65px;clip-path:polygon(0 0,100% 0,86% 100%,0 100%);box-shadow:inset 0 0 0 6px ${C.NAVY}">
    ${P.pilula_esq_html || `<span style="font-weight:900;font-size:76px;letter-spacing:6px;line-height:1">${[...'KIDS'].map((l, i) => `<span style="color:${['#E31F52', '#35A9DE', '#FDC90A', '#2EAA62'][i]}">${l}</span>`).join('')}</span>`}</div>
  <div style="flex:1;text-align:center;font-weight:800;font-size:52px;letter-spacing:5px;color:#FFFFFF;padding-right:20px">${esc(P.pilula_dir || 'TANGERINE FLAVOR · DROPS')}</div></div>
<div class="a" style="left:${nomeCx - 800}px;top:${(P.pilula_y || 1240) + 160}px;width:1600px;text-align:center;font-size:66px;font-weight:800;letter-spacing:3px;color:${C.NAVY}">${esc(P.conteudo_liquido || 'NET 1 FL OZ (30 mL)')}</div>

<!-- faixa: armazenamento + destaque central -->
<div class="a branco" style="left:${L0 + 60}px;top:${baixoY + 110}px;width:1500px;display:flex;gap:34px;align-items:center">${sun}<div style="font-size:52px;font-weight:700;line-height:1.3;letter-spacing:1px">${esc(P.armazenamento).toUpperCase()}</div></div>
<div class="a branco" style="left:${nomeCx - 760}px;top:${baixoY + 118}px;width:1520px;text-align:center;font-size:56px;font-weight:700;letter-spacing:3px;line-height:1.35">${P.faixa_centro || ''}</div>

<!-- coluna direita -->
<div class="a col" style="left:${RX}px;top:${topoH + 40}px;width:${RW}px">${(P.blocos_dir || []).map(b => blk(b.titulo, b.texto)).join('')}</div>
<!-- código: barras + QR do lote -->
${CXB ? `<div class="a" style="left:${CXB.x}px;top:${CXB.y}px;width:${CXB.w}px;height:${CXB.h}px;background:#fff;border:6px solid ${C.LINE};border-radius:40px"></div>` : ''}
<svg class="a" style="left:0;top:0;width:${W}px;height:${H}px" viewBox="0 0 ${W} ${H}"><g fill="#000000">${bars}</g><g fill="#000000" font-family="InterT" font-weight="600" font-size="40">${digits}</g></svg>
${qr(qrLote, qx, qy, QW)}
<div class="a" style="left:${qx + QW + 34}px;top:${qy + 40}px;width:${RX + RW - (qx + QW + 34)}px;font-size:40px;font-weight:900;line-height:1.18;color:${C.NAVY}">SCAN TO<br>VERIFY YOUR<br>BATCH</div>
</body></html>`;

  const hf = path.join(dir, '_kp.html'); fs.writeFileSync(hf, html);
  const b = await chromium.launch(); const pc = await b.newPage({ viewport: { width: Math.ceil(W), height: Math.ceil(H) } });
  await pc.goto('file://' + hf); await pc.evaluate(() => document.fonts.ready); await pc.waitForTimeout(500);
  // medidas para conferir sobreposição
  const med = await pc.evaluate(() => [...document.querySelectorAll('.col')].map(e => Math.round(e.getBoundingClientRect().bottom)));
  console.log('colunas terminam em', med.join(' / '), '| código começa em', CY, '| faixa em', baixoY);
  // SVG só da tabela (Supplement Facts), no mesmo tamanho real do rótulo
  { const sfHtml = await pc.evaluate(() => document.querySelector('.sf').outerHTML);
    const sfW = await pc.evaluate(() => Math.ceil(document.querySelector('.sf').getBoundingClientRect().width));
    const TC = P.tabela_cor || C.NAVY;   // cor da tabela avulsa (ex.: #6083BB, o azul do Kids original)
    const estilo = html.match(/<style>[\s\S]*?<\/style>/)[0].split(C.NAVY).join(TC).split(C.TEXT).join(TC);
    const ingr = P.tabela_com_ingredientes ? (P.blocos_esq || []).map(b => `<div class="blk" style="margin-top:${P.gap || 30}px"><h4>${b.titulo}</h4><p>${b.texto}</p></div>`).join('') : '';
    const ht = `<!doctype html><html><head><meta charset="utf-8">${estilo}<style>html,body{width:${sfW}px;height:auto;background:transparent;overflow:visible}</style></head><body><div id="tab" style="width:${sfW}px">${sfHtml}${ingr}</div></body></html>`;
    const ft = path.join(dir, '_kt.html'); fs.writeFileSync(ft, ht);
    const pt = await b.newPage({ viewport: { width: sfW, height: 1200 } }); await pt.goto('file://' + ft); await pt.evaluate(() => document.fonts.ready); await pt.waitForTimeout(300);
    const sfH = await pt.evaluate(() => Math.ceil(document.getElementById('tab').getBoundingClientRect().height));
    const pdfT = path.join(OUT, '_kt.pdf'); await pt.pdf({ path: pdfT, width: sfW + 'px', height: sfH + 'px', printBackground: true, pageRanges: '1' });
    const rawT = pdfT.replace(/\.pdf$/, '.raw.svg'); execFileSync('pdftocairo', ['-svg', pdfT, rawT]);
    let t = fs.readFileSync(rawT, 'utf8'); fs.unlinkSync(rawT); fs.unlinkSync(pdfT); fs.unlinkSync(ft);
    const gt = {}; t.replace(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"\/>\s*<\/g>/g, (m0, id, d) => (gt[id] = d, m0));
    t = t.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([^"]+)" y="([^"]+)"\/>/g, (m0, id, x, y) => gt[id] !== undefined ? `<path transform="translate(${x},${y})" d="${gt[id]}"/>` : '').replace(/<g id="glyph-[\d-]+">[\s\S]*?<\/g>/g, '');
    if (/<image/.test(t)) throw new Error('tabela com <image>');
    const tvb = t.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number), tk = sfW / tvb[2], u2pt = WF / W;
    const svgT = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${(sfW * u2pt).toFixed(3)}" height="${(sfH * u2pt).toFixed(3)}" viewBox="0 0 ${sfW} ${sfH}"><g id="supplement_facts" transform="scale(${tk.toFixed(6)})">${strip(t)}</g></svg>`;
    fs.writeFileSync(path.join(OUT, `tabela_${P.slug}.svg`), svgT); await pt.close();
    console.log('tabela:', (sfW * u2pt * 25.4 / 72).toFixed(1), 'x', (sfH * u2pt * 25.4 / 72).toFixed(1), 'mm'); }
  const pdf = path.join(OUT, '_kp.pdf'); await pc.pdf({ path: pdf, width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' });
  // PDF -> SVG com glifos em contorno
  const raw = pdf.replace(/\.pdf$/, '.raw.svg'); execFileSync('pdftocairo', ['-svg', pdf, raw]);
  let s = fs.readFileSync(raw, 'utf8'); fs.unlinkSync(raw); fs.unlinkSync(pdf);
  const g = {}; s.replace(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"\/>\s*<\/g>/g, (m0, id, d) => (g[id] = d, m0));
  s = s.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([^"]+)" y="([^"]+)"\/>/g, (m0, id, x, y) => g[id] !== undefined ? `<path transform="translate(${x},${y})" d="${g[id]}"/>` : '');
  s = s.replace(/<g id="glyph-[\d-]+">[\s\S]*?<\/g>/g, '');
  if (/<image/.test(s)) throw new Error('sobrou <image> no SVG');
  // pdftocairo usa pt (px*0,75): devolve para unidades da arte
  const vb = s.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number), k = W / vb[2];
  let corpo = strip(s);
  // texto vivo: nome (Condor, letras coloridas) + EXP / LOTE
  const TN = P.nome_tamanho || 400, NY = P.nome_y || [905, 1215];
  const linha = (i) => [...P.nome_linhas[i]].map((ch, j) => `<tspan fill="${P.nome_cores[i][j % P.nome_cores[i].length]}">${esc(ch)}</tspan>`).join('');
  const FM = `font-family="MyriadPro-Black, 'Myriad Pro Black', 'Myriad Pro', Arial" font-weight="900"`;
  const vivos = `<g id="textos_vivos">` +
    `<text id="nome_linha_1" x="${nomeCx}" y="${NY[0]}" text-anchor="middle" font-family="Condor-Medium, Condor" font-weight="500" font-size="${TN}">${linha(0)}</text>` +
    `<text id="nome_linha_2" x="${nomeCx}" y="${NY[1]}" text-anchor="middle" font-family="Condor-Medium, Condor" font-weight="500" font-size="${TN}">${linha(1)}</text>` +
    (CXB ? `<text id="exp" x="${bx + (P.exp_x_cx || 80)}" y="${dy + 60}" ${FM} font-size="${P.exp_fonte || 50}" fill="#000000">EXP: ${esc(P.validade)}</text>` +
      `<text id="lote" x="${bx + (P.lote_x_cx || 420)}" y="${dy + 60}" ${FM} font-size="${P.exp_fonte || 50}" fill="#000000">LOT#: ${esc(P.lote)}</text></g>`
    : `<text id="exp" x="${RX + 30}" y="${baixoY + (P.exp_dy || 190)}" ${FM} font-size="58" fill="#FFFFFF">EXP: ${esc(P.validade)}</text>` +
      `<text id="lote" x="${RX + 30 + (P.lote_dx || 560)}" y="${baixoY + (P.exp_dy || 190)}" ${FM} font-size="58" fill="#FFFFFF">LOT#: ${esc(P.lote)}</text></g>`);
  const cri = fs.readFileSync(path.join(dir, P.marca_svg || 'assets/kids_criancas.svg'), 'utf8'), cvb = cri.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const cw = P.marca_largura || 1500, ck = cw / cvb[2], cx0 = P.marca_cx || W / 2, ch = cvb[3] * ck, cyTop = (P.marca_base || baixoY + 70) - ch;
  const CRIANCAS = `<g id="criancas_fundo" transform="translate(${(cx0 - cw / 2).toFixed(1)} ${cyTop.toFixed(1)}) scale(${ck.toFixed(4)})">${strip(cri).replace(/fill="#000000"|fill="currentColor"/g, `fill="${C.MARCA}"`)}</g>`;
  // patinhas na faixa de baixo (ImunoPet): vetor da pata do rótulo antigo, cor chapada
  let PATAS = '';
  if (P.patas && P.patas.length) { const ps = fs.readFileSync(path.join(dir, P.pata_svg || 'assets/pet_pata.svg'), 'utf8'), pvb = ps.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
    const inner = strip(ps).replace(/<metadata>[\s\S]*?<\/metadata>/, '').replace(/fill="#000000"/g, '');
    PATAS = `<g id="patas" fill="${P.pata_cor || '#3A8071'}">` + P.patas.map(([x, y, t, r]) => { const k = t / pvb[2];
      return `<g transform="translate(${x} ${y}) rotate(${r || 0}) scale(${k.toFixed(4)}) translate(${(-pvb[2] / 2).toFixed(1)} ${(-pvb[3] / 2).toFixed(1)})">${inner}</g>`; }).join('') + `</g>`; }
  const final = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${WF}" height="${HF}" viewBox="0 0 ${W} ${H}">` +
    `<rect id="fundo_branco" x="0" y="0" width="${W}" height="${H}" fill="#FFFFFF"/>${REDE}` +
    `<g id="faixa_topo" transform="scale(${(W / 2000).toFixed(5)} ${(topoH / 84).toFixed(5)})">${fTopo}</g>` +
    `${CRIANCAS}<g id="faixa_baixo" transform="translate(0 ${baixoY}) scale(${(W / 2000).toFixed(5)} ${(baixoH / 180).toFixed(5)})">${fBaixo}</g>${PATAS}` +
    `<g id="arte" transform="scale(${k.toFixed(6)})">${corpo}</g>${vivos}</svg>`;
  const fo = path.join(OUT, `rotulo_${P.slug}.svg`); fs.writeFileSync(fo, final);
  { const u2pt = WF / W, FH = P.faixa_sup_h || 56;   // faixa superior avulsa, no tamanho real (corta o canvas na altura do desenho)
    fs.writeFileSync(path.join(OUT, `faixa_superior_${P.slug}.svg`), `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${WF}" height="${(FH * u2pt).toFixed(3)}" viewBox="0 0 ${W} ${FH}"><g id="faixa_topo" transform="scale(${(W / 2000).toFixed(5)} ${(topoH / 84).toFixed(5)})">${fTopo}</g></svg>`);
    console.log('faixa superior:', (WF * 25.4 / 72).toFixed(1), 'x', (FH * u2pt * 25.4 / 72).toFixed(2), 'mm'); }

  // prévia (Condor -> Barlow Condensed, Myriad -> Source Sans 3, só para visualizar)
  const prev = `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face{font-family:'Condor-Medium';src:url(${path.join(dir, 'fonts/Barlow-Condensed-500.ttf')})}
    @font-face{font-family:'MyriadPro-Black';src:url(${path.join(dir, 'fonts/SourceSans3-900.ttf')})}
    html,body{margin:0;background:#fff}svg{display:block;width:${Math.round(W / 2)}px;height:${Math.round(H / 2)}px}</style></head><body>${final.replace(/^<\?xml[^>]*>/, '')}</body></html>`;
  const hp = path.join(OUT, '_prev.html'); fs.writeFileSync(hp, prev);
  const pp = await b.newPage({ viewport: { width: Math.round(W / 2), height: Math.round(H / 2) } }); await pp.goto('file://' + hp); await pp.evaluate(() => document.fonts.ready); await pp.waitForTimeout(600);
  await pp.screenshot({ path: path.join(OUT, `previa_${P.slug}.png`) }); fs.unlinkSync(hp); fs.unlinkSync(hf);
  await b.close(); console.log('ok', fo);
})();

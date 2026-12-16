// Rótulo PEQUENO (ImunoFosfo Kids, 11,5 × 4,5 cm): disposição do rótulo Kids original + acabamento V7, letra legível no real.
//  esquerda: Supplement Facts V7, QR do lote (cartão por cima da faixa), Other ingredients
//  centro: logo + selo, DIETARY SUPPLEMENT, nome colorido (texto vivo), pílula, KIDS colorido, crianças ao fundo
//  direita: caixas Suggested use / Warning / Distributed by + código de barras
//  faixa de baixo (V7 em azul bebê): molécula, destaques do produto, armazenamento, caixa EXP/LOTE (texto vivo)
// Unidades: viewBox 5070,85 × 1984,25 (1 u = 0,0643 pt no tamanho final; 56 u ≈ 3,6 pt).
// uso: node kids_pequeno.js produtos/imunofosfo_kids_p.json
const fs = require('fs'), path = require('path'); const { execFileSync } = require('child_process');
const { chromium } = require('playwright'); const QR = require('qrcode');
const dir = __dirname, P = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const W = 5070.85, H = 1984.25, WF = P.largura_final || 325.984, HF = P.altura_final || 127.559;
const OUT = path.join(dir, 'saida', P.slug); fs.mkdirSync(OUT, { recursive: true });
const C = Object.assign({ NAVY: '#1D3E82', TEXT: '#22304F', BB: '#6083BB', LINE: '#C9D5EC', RED: '#E1283F', MARCA: '#D6E1F3' }, P.cores || {});
const strip = s => s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------- faixas da V7 em azul bebê (com a profundidade do degradê da V7) ----------
const MAPA = Object.assign({ '#081634': '#3D5C97', '#0C2152': '#4A6AA6', '#1A4699': '#6F8FCB', '#2A5BD7': '#88A5DC', '#4A7FE6': '#A0B8E6', '#9DB8F0': '#CCDAF2' }, P.mapa_faixa || {});
const azulBebe = s => s.replace(/#[0-9A-Fa-f]{6}\b/g, m => MAPA[m.toUpperCase()] || m);
const topoH = P.topo_h || 150, baixoY = P.faixa_y || 1567, tarjaH = 92, tarjaY = H - tarjaH, baixoH = tarjaY - baixoY;
const sxB = W / 2000, syB = baixoH / 180;
const fTopo = azulBebe(strip(fs.readFileSync(path.join(dir, 'assets/faixa_topo_dupla_reta.svg'), 'utf8')));
let fBaixo = azulBebe(strip(fs.readFileSync(path.join(dir, 'assets/faixa_ondulada_dupla_molecula_2d.svg'), 'utf8')));
{ // molécula 1 da V7 reposicionada (sem deformar: compensa o esticão horizontal da faixa); molécula 2 sai
  const mx = (P.molecula_x || 1080) / sxB, k = P.molecula_escala || .9;
  fBaixo = fBaixo.replace(/<g id="molecula_1" transform="[^"]*"/, `<g id="molecula_1" transform="translate(${mx.toFixed(1)} ${P.molecula_y || 92}) scale(${(k * syB / sxB).toFixed(4)} ${k})"`)
    .replace(/<g id="molecula_2"[\s\S]*?(?=<g id="sombra_borda")/, '');
}
// ---------- rede pontilhada central (cor chapada) ----------
let REDE = '';
{ const src = fs.readFileSync(path.join(dir, 'assets/fundo_pontilhado_central.svg'), 'utf8'); let a = src; const css = {};
  (a.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1].replace(/([^{}]+)\{([^}]*)\}/g, (m, sel, body) => { sel.split(',').forEach(c => { c = c.trim().replace(/^\./, ''); css[c] = (css[c] || '') + body; }); return m; });
  const base = [135, 135, 135], A = P.opacidade_rede || .2;
  const chapa = op => '#' + base.map(v => Math.round(255 - (255 - v) * A * op).toString(16).padStart(2, '0')).join('').toUpperCase();
  a = a.replace(/<\?xml[^>]*>/, '').replace(/<defs>[\s\S]*?<\/defs>/, '').replace(/class="([^"]+)"/g, (m, cl) => { let op = 1, temFill = false;
    cl.split(/\s+/).forEach(c => { const s = css[c] || ''; const o = s.match(/(?:^|[;\s])opacity:\s*([\d.]+)/); if (o && c !== 'cls-9') op *= +o[1]; if (/fill:/.test(s)) temFill = true; });
    return temFill ? `fill="${chapa(op)}"` : ''; });
  const vb = (src.match(/viewBox="([^"]+)"/) || [0, '0 0 1855 862'])[1].split(/\s+/).map(Number), k = P.rede_escala || 1.2;
  REDE = `<g id="fundo_pontilhado_central" transform="translate(${((P.centro_x || 2690) - vb[2] * k / 2).toFixed(1)} ${P.rede_top || 110}) scale(${k}) translate(${-vb[0]} ${-vb[1]})">${strip(a).replace(/data-name="[^"]*"/g, '')}</g>`;
}
const svgAsset = (f, css, troca) => { let s = fs.readFileSync(path.join(dir, f), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/<!DOCTYPE[^>]*>/, '').replace(/<metadata>[\s\S]*?<\/metadata>/, '');
  if (troca) s = troca(s); return s.replace(/<svg /, `<svg style="${css}" `); };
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
  const qrAbs = (s, x, y, w) => s.replace('<svg ', `<svg style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${w}px" `);
  const F = Object.assign({ corpo: 52, tit: 44, facts: 60, factsTit: 122, srv: 56, nota: 42, faixa: 52 }, P.fontes || {});
  const CX = P.centro_x || 2690;
  const L0 = 93, LW = P.col_esq || 1520, top0 = topoH + 28;
  const QRC = { x: 138, y: P.qr_y || 1215, w: 520, h: 640 };
  const RX = P.col_dir_x || 3806, RW = W - RX - 72;
  const f = P.facts;
  const rows = f.linhas.map(r => `<div class="g row"><span>${r[0]}</span><span>${r[1]}</span><span>${r[2]}</span></div>`).join('');
  const sun = `<svg viewBox="0 0 48 48" style="width:96px;height:96px;flex:none;fill:none;stroke:#FFFFFF;stroke-width:2.4;stroke-linecap:round"><circle cx="24" cy="24" r="8"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/></svg>`;
  const caixa = (t, x, extra) => `<div class="cx"><h4>${t}</h4><p>${x}</p>${extra || ''}</div>`;
  const EXPB = { x: P.exp_x || 4378, y: baixoY + 58, w: W - (P.exp_x || 4378) - 72, h: 236 };

  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${[[400, 'Inter-400'], [500, 'Inter-500'], [600, 'Inter-600'], [700, 'Inter-700'], [800, 'Inter-800'], [900, 'Inter-900']].map(([w, n]) => `@font-face{font-family:'InterT';font-weight:${w};src:url(fonts/${n}.ttf)}`).join('')}
@font-face{font-family:'BC';font-weight:600;src:url(fonts/BC-600.ttf)}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;background:transparent;font-family:'InterT';color:${C.TEXT};-webkit-font-smoothing:antialiased;overflow:hidden}
.a{position:absolute}
.sf{background:#fff;border:6px solid ${C.NAVY};border-radius:34px;padding:26px 42px 22px}
.sf h3{font-weight:900;font-size:${F.factsTit}px;letter-spacing:-3px;line-height:1;color:${C.NAVY}}
.sf .srv{font-size:${F.srv}px;font-weight:700;margin-top:10px;line-height:1.22;color:${C.NAVY}}
.sf .bar{height:18px;background:${C.NAVY};margin-top:14px}
.sf .g{display:grid;grid-template-columns:1fr ${P.col_qtd || 290}px ${P.col_dv || 200}px;align-items:center}
.sf .hdr{padding:10px 0;border-bottom:4px solid ${C.NAVY}}
.sf .hdr span{font-size:${F.nota}px;font-weight:800;text-align:right;line-height:1.1;color:${C.NAVY}}
.sf .row{padding:${P.facts_pad ?? 10}px 0;border-bottom:3px solid ${C.LINE};font-size:${F.facts}px;white-space:nowrap;color:${C.NAVY}}
.sf .row span:nth-child(n+2){text-align:right}
.sf .end{height:14px;background:${C.NAVY};margin-top:-3px}
.sf .nota{font-size:${F.nota}px;margin-top:8px}
h4{font-size:${F.tit}px;font-weight:800;letter-spacing:8px;text-transform:uppercase;color:${C.NAVY};margin-bottom:10px;display:flex;align-items:center;gap:20px}
h4::before{content:'';width:40px;height:8px;background:${C.RED};border-radius:4px;flex:none}
p{font-size:${F.corpo}px;line-height:1.3}
b{font-weight:800;color:${C.NAVY}}
.cx{border:5px solid ${C.LINE};border-radius:28px;padding:22px 30px 24px;background:#fff}
.dir{display:flex;flex-direction:column;gap:${P.gap_dir || 26}px}
.branco{color:#FFFFFF}
</style></head><body>
${svgAsset('assets/kids_criancas.svg', `position:absolute;left:${(CX - (P.marca_largura || 1080) / 2).toFixed(0)}px;top:${P.marca_top || 860}px;width:${P.marca_largura || 1080}px;height:auto`, s => s.replace(/fill="#000000"/g, `fill="${C.MARCA}"`))}
<div class="a" style="left:0;top:${tarjaY}px;width:${W}px;height:${tarjaH}px;background:#fff;white-space:nowrap;overflow:hidden;font-family:BC;font-weight:600;font-size:58px;letter-spacing:10px;color:${C.BB};line-height:${tarjaH}px;padding-left:40px">${Array.from({ length: 16 }, () => `${esc(P.tarja)}<span style="color:${C.RED};font-family:InterT;font-weight:900;font-size:40px;margin:0 34px;vertical-align:4px">●</span>`).join('')}</div>

<div class="a" id="facts" style="left:${L0}px;top:${top0}px;width:${LW}px">
  <div class="sf"><h3>Supplement Facts</h3><div class="srv">${f.porcao}<br>${f.porcoes}</div><div class="bar"></div>
    <div class="g hdr"><span></span><span>Amount<br>Per Serving</span><span>% Daily<br>Value</span></div>${rows}<div class="end"></div>
    ${(f.notas || []).map(n => `<div class="nota">${n}</div>`).join('')}</div></div>
<div class="a" id="outros" style="left:${QRC.x + QRC.w + 60}px;top:${QRC.y + 10}px;width:${L0 + LW - (QRC.x + QRC.w + 60)}px">${(P.blocos_esq || []).map(b => `<h4>${b.titulo}</h4><p>${b.texto}</p>`).join('')}</div>
<div class="a" style="left:${QRC.x}px;top:${QRC.y}px;width:${QRC.w}px;height:${QRC.h}px;background:#fff;border:6px solid ${C.LINE};border-radius:36px"></div>
${qrAbs(qrLote, QRC.x + 50, QRC.y + 48, 420)}
<div class="a" style="left:${QRC.x}px;top:${QRC.y + 492}px;width:${QRC.w}px;text-align:center;font-size:44px;font-weight:900;line-height:1.12;color:#000">SCAN TO VERIFY<br>YOUR BATCH</div>

${svgAsset('assets/logo_america.svg', `position:absolute;left:${(CX - 475).toFixed(0)}px;top:${topoH + 40}px;width:950px;height:auto`, s => s.replace(/rgb\(14\.851379%, 27\.49939%, 56\.608582%\)/g, C.NAVY))}
${svgAsset('assets/selo_usa.svg', `position:absolute;left:${(CX + 560).toFixed(0)}px;top:${topoH + 18}px;width:250px;height:auto`, s => s.replace(/rgb\(14\.851379%, 27\.49939%, 56\.608582%\)|rgb\(19\.172668%, 34\.127808%, 68\.659973%\)/g, C.NAVY))}
<div class="a" style="left:${CX - 760}px;top:${topoH + 300}px;width:1520px;display:flex;align-items:center;gap:34px;justify-content:center">
  <div style="flex:1;height:4px;background:#8C97AD"></div><div style="font-size:50px;font-weight:600;letter-spacing:20px;color:${C.TEXT}">DIETARY SUPPLEMENT</div><div style="flex:1;height:4px;background:#8C97AD"></div></div>
<div class="a" style="left:${CX - 640}px;top:${P.pilula_y || 1090}px;width:1280px;height:116px;border-radius:58px;background:${C.NAVY};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:50px;letter-spacing:5px;color:#FFFFFF">${esc(P.pilula || 'PHOSPHOETHANOLAMINE · BIOIDENTICAL')}</div>
<div class="a" style="left:${P.kids_x || CX + 380}px;top:${P.kids_y || 1235}px;transform:rotate(-9deg);transform-origin:0 0;font-weight:900;font-size:${P.kids_tam || 170}px;letter-spacing:6px;line-height:1">${[...'KIDS'].map((l, i) => `<span style="color:${['#E31F52', '#35A9DE', '#FDC90A', '#2EAA62'][i]};display:inline-block;transform:rotate(${[-4, 3, -3, 5][i]}deg)">${l}</span>`).join('')}</div>

<div class="a dir" id="dir" style="left:${RX}px;top:${top0}px;width:${RW}px">
  ${(P.blocos_dir || []).map((b, i, arr) => caixa(b.titulo, b.texto, i === arr.length - 1 ? `<div id="vaga_barras" style="height:${P.barras_h || 300}px;margin-top:18px"></div>` : '')).join('')}
</div>

<div class="a branco" style="left:${P.faixa_centro_x || 2080}px;top:${baixoY + (P.faixa_centro_dy || 100)}px;width:${P.faixa_centro_w || 1120}px;text-align:center;font-size:${F.faixa}px;font-weight:700;letter-spacing:3px;line-height:1.3">${P.faixa_centro || ''}</div>
<div class="a branco" style="left:${P.armaz_x || 3200}px;top:${baixoY + (P.armaz_dy || 96)}px;width:${P.armaz_w || 1140}px;display:flex;gap:24px;align-items:center">${sun}<div style="font-size:${P.armaz_fonte || 40}px;font-weight:700;line-height:1.15;letter-spacing:1px">${esc(P.armazenamento).toUpperCase()}</div></div>
<div class="a" style="left:${EXPB.x}px;top:${EXPB.y}px;width:${EXPB.w}px;height:${EXPB.h}px;background:#fff;border:6px solid ${C.LINE};border-radius:36px"></div>
<svg class="a" id="barras" style="left:0;top:0;width:${W}px;height:${H}px" viewBox="0 0 ${W} ${H}"></svg>
</body></html>`;

  const hf = path.join(dir, '_kp.html'); fs.writeFileSync(hf, html);
  const b = await chromium.launch(); const pc = await b.newPage({ viewport: { width: Math.ceil(W), height: Math.ceil(H) } });
  await pc.goto('file://' + hf); await pc.evaluate(() => document.fonts.ready); await pc.waitForTimeout(400);
  const med = await pc.evaluate(({ bits, lead, left, right, trail }) => {
    const v = document.getElementById('vaga_barras').getBoundingClientRect();
    const bw = Math.min(900, v.width - 90), m = bw / 95, bx = v.left + (v.width - bw) / 2, by = v.top, bh = v.height - 70, bhg = bh + 26;
    const g = new Set([0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94]); for (let i = 3; i < 10; i++) { g.add(i); g.add(i + 82); }
    let s = '<g fill="#000000">'; for (let i = 0; i < 95; i++) if (bits[i] === '1') s += `<rect x="${(bx + i * m).toFixed(2)}" y="${by}" width="${m.toFixed(3)}" height="${g.has(i) ? bhg : bh}"/>`;
    const dy = by + bhg + 40, t = (x, c, a) => `<text x="${x.toFixed(1)}" y="${dy}" text-anchor="${a}">${c}</text>`;
    s += `</g><g fill="#000000" font-family="InterT" font-weight="600" font-size="42">${t(bx - 16, lead, 'end')}${t(bx + 24 * m, left, 'middle')}${t(bx + 70 * m, right, 'middle')}${t(bx + 95 * m + 16, trail, 'start')}</g>`;
    document.getElementById('barras').innerHTML = s;
    const fb = id => Math.round(document.getElementById(id).getBoundingClientRect().bottom);
    return { facts: fb('facts'), outros: fb('outros'), dir: fb('dir'), barras_mm: (bw * 0.06429 * 25.4 / 72).toFixed(1), bx: Math.round(bx), by: Math.round(by), bw: Math.round(bw) };
  }, bc);
  console.log(JSON.stringify(Object.assign(med, { faixa: baixoY, qr: QRC })));
  const pdf = path.join(OUT, '_kp.pdf'); await pc.pdf({ path: pdf, width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' });
  const raw = pdf.replace(/\.pdf$/, '.raw.svg'); execFileSync('pdftocairo', ['-svg', pdf, raw]);
  let s = fs.readFileSync(raw, 'utf8'); fs.unlinkSync(raw); fs.unlinkSync(pdf);
  const gl = {}; s.replace(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"\/>\s*<\/g>/g, (m0, id, d) => (gl[id] = d, m0));
  s = s.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([^"]+)" y="([^"]+)"\/>/g, (m0, id, x, y) => gl[id] !== undefined ? `<path transform="translate(${x},${y})" d="${gl[id]}"/>` : '');
  s = s.replace(/<g id="glyph-[\d-]+">[\s\S]*?<\/g>/g, '');
  if (/<image/.test(s)) throw new Error('sobrou <image> no SVG');
  s = s.replace(/id="([^"]+)"/g, 'id="c_$1"').replace(/url\(#([^)]+)\)/g, 'url(#c_$1)').replace(/href="#([^"]+)"/g, 'href="#c_$1"');
  const vb = s.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number), k = W / vb[2];
  const TN = P.nome_tamanho || 300, NY = P.nome_y || [790, 1048];
  const linha = i => [...P.nome_linhas[i]].map((ch, j) => `<tspan fill="${P.nome_cores[i][j % P.nome_cores[i].length]}">${esc(ch)}</tspan>`).join('');
  const FM = `font-family="MyriadPro-Black, 'Myriad Pro Black', 'Myriad Pro', Arial" font-weight="900"`;
  const ecx = EXPB.x + EXPB.w / 2;
  const vivos = `<g id="textos_vivos">` +
    `<text id="nome_linha_1" x="${CX}" y="${NY[0]}" text-anchor="middle" font-family="Condor-Medium, Condor" font-weight="500" font-size="${TN}">${linha(0)}</text>` +
    `<text id="nome_linha_2" x="${CX}" y="${NY[1]}" text-anchor="middle" font-family="Condor-Medium, Condor" font-weight="500" font-size="${TN}">${linha(1)}</text>` +
    `<text id="exp" x="${ecx}" y="${EXPB.y + 100}" text-anchor="middle" ${FM} font-size="60" fill="#000000">EXP: ${esc(P.validade)}</text>` +
    `<text id="lote" x="${ecx}" y="${EXPB.y + 184}" text-anchor="middle" ${FM} font-size="60" fill="#000000">LOT#: ${esc(P.lote)}</text></g>`;
  const final = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${WF}" height="${HF}" viewBox="0 0 ${W} ${H}">` +
    `<rect id="fundo_branco" x="0" y="0" width="${W}" height="${H}" fill="#FFFFFF"/>${REDE}` +
    `<g id="faixa_topo" transform="scale(${sxB.toFixed(5)} ${(topoH / 84).toFixed(5)})">${fTopo}</g>` +
    `<g id="faixa_baixo" transform="translate(0 ${baixoY}) scale(${sxB.toFixed(5)} ${syB.toFixed(5)})">${fBaixo}</g>` +
    `<g id="conteudo" transform="scale(${k.toFixed(6)})">${strip(s)}</g>${vivos}</svg>`;
  const fo = path.join(OUT, `rotulo_${P.slug}.svg`); fs.writeFileSync(fo, final);
  const prev = `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face{font-family:'Condor-Medium';src:url(${path.join(dir, 'fonts/Barlow-Condensed-500.ttf')})}
    @font-face{font-family:'MyriadPro-Black';src:url(${path.join(dir, 'fonts/SourceSans3-900.ttf')})}
    html,body{margin:0;background:#fff}svg{display:block;width:${Math.round(W / 2)}px;height:${Math.round(H / 2)}px}</style></head><body>${final.replace(/^<\?xml[^>]*>/, '')}</body></html>`;
  const hp = path.join(OUT, '_prev.html'); fs.writeFileSync(hp, prev);
  const pp = await b.newPage({ viewport: { width: Math.round(W / 2), height: Math.round(H / 2) } }); await pp.goto('file://' + hp); await pp.evaluate(() => document.fonts.ready); await pp.waitForTimeout(600);
  await pp.screenshot({ path: path.join(OUT, `previa_${P.slug}.png`) }); fs.unlinkSync(hp); fs.unlinkSync(hf);
  await b.close(); console.log('ok', fo);
})();

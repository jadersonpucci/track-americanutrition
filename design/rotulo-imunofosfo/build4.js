// Rótulo ImunoFosfo v3 — versão CLARA, wrap contínuo, 100% vetor, separado por camadas
// Saídas: rotulo_claro.png (prévia), rotulo_claro_editavel.pdf, rotulo_claro_vetorizado.pdf/.svg,
//         camadas/NN_nome.pdf (+ .svg) — mesma prancheta, alinhadas (colar no lugar: Cmd+Shift+V)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const dir = __dirname;
const W = 2140, H = 1000;
const NAVY = '#0A1A3F', BRAND = '#07388E', BLUE = '#1E4FC2', RED = '#E1283F', MUTE = '#4A5B80', LINE = '#C9D5EC';

const svgBody = f => { const s = fs.readFileSync(path.join(dir, f), 'utf8'); return s.slice(s.indexOf('<g'), s.lastIndexOf('</svg>')); };
const LOGO = `<svg class="logo" data-part="11_logo" viewBox="0 0 2400 502">${svgBody('vec/logo_vec.svg')}</svg>`;
const FLAME = `<svg class="flame" data-part="10_chama_marca_dagua" viewBox="0 0 733 1163">${svgBody('vec/flame_vec.svg')}</svg>`;
const QR = fs.readFileSync(path.join(dir, 'qr.svg'), 'utf8').replace('<svg', '<svg class="qrsvg"');

function upc(code) {
  const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const R = L.map(s => s.split('').map(c => c === '1' ? '0' : '1').join(''));
  const d = code.split('').map(Number);
  let bits = '101'; d.slice(0, 6).forEach(x => bits += L[x]); bits += '01010'; d.slice(6).forEach(x => bits += R[x]); bits += '101';
  const m = 1.9, h = 74, ext = 9, ox = 14;
  const g = new Set([0,1,2,45,46,47,48,49,92,93,94]); for (let i = 3; i < 10; i++) g.add(i); for (let i = 85; i < 92; i++) g.add(i);
  let r = ''; for (let i = 0; i < 95; i++) if (bits[i] === '1') r += `<rect x="${(i*m+ox).toFixed(2)}" y="0" width="${m}" height="${g.has(i)?h+ext:h}"/>`;
  const w = 95*m + ox*2, t = (x, s) => `<text x="${x}" y="${h+20}" text-anchor="middle">${s}</text>`;
  return `<svg viewBox="0 0 ${w} ${h+24}" width="${w}" height="${h+24}" fill="${NAVY}" font-family="InterT" font-size="13" font-weight="600">${r}${t(6,d[0])}${t(ox+24*m,d.slice(1,6).join(''))}${t(ox+70*m,d.slice(6,11).join(''))}${t(w-6,d[11])}</svg>`;
}
const ic = {
  usa: `<svg viewBox="0 0 48 48"><rect x="6" y="11" width="36" height="26" rx="3"/><rect x="6" y="11" width="15" height="12" class="f"/><path d="M21 16h21M21 21h21M6 27h36M6 32h36"/></svg>`,
  gmp: `<svg viewBox="0 0 48 48"><path d="M24 5l16 6v11c0 10-7 18-16 21C15 40 8 32 8 22V11z"/><path d="M17 24l5 5 9-10"/></svg>`,
  lab: `<svg viewBox="0 0 48 48"><path d="M19 6h10M21 6v13L10 38a3 3 0 0 0 3 4h22a3 3 0 0 0 3-4L27 19V6"/><path d="M15 30h18"/></svg>`,
  sugar: `<svg viewBox="0 0 48 48"><path d="M24 7l14 8v18l-14 8-14-8V15z"/><path d="M10 15l14 8 14-8M24 23v18"/><path d="M7 41L41 7" class="x"/></svg>`,
  gluten: `<svg viewBox="0 0 48 48"><path d="M24 42V14"/><path d="M24 20c-5 0-8-3-8-7 5 0 8 3 8 7zM24 20c5 0 8-3 8-7-5 0-8 3-8 7zM24 29c-5 0-8-3-8-7 5 0 8 3 8 7zM24 29c5 0 8-3 8-7-5 0-8 3-8 7zM24 12c-2-2-2-5 0-7 2 2 2 5 0 7z"/><path d="M7 41L41 7" class="x"/></svg>`,
  sun: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="8"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/></svg>`,
  phone: `<svg viewBox="0 0 48 48"><path d="M14 6l6 9-4 4c2 5 6 9 11 11l4-4 9 6-3 7C23 40 8 25 7 9z"/></svg>`,
  check: `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9"/><path d="M6 10.5l2.6 2.6L14 7.5"/></svg>`,
};

// ---------- fundo (tudo periódico em W => emenda invisível) ----------
function wave(y0, amp, k, ph) { let d = ''; for (let x = 0; x <= W; x += 10) { const y = y0 + amp*Math.sin(2*Math.PI*k*x/W + ph) + amp*.35*Math.sin(2*Math.PI*(k*2+1)*x/W + ph*1.7); d += (x ? 'L' : 'M') + x + ',' + y.toFixed(1); } return d; }
function ribbon(yT, yB, amp, k, ph) { let b = ''; for (let x = W; x >= 0; x -= 10) { const y = yB + amp*.8*Math.sin(2*Math.PI*k*x/W + ph + .5) + amp*.3*Math.sin(2*Math.PI*(k*2+1)*x/W + ph); b += 'L' + x + ',' + y.toFixed(1); } return wave(yT, amp, k, ph) + b + 'Z'; }
function hexes() { const cols = 36, w = W/cols, r = w/Math.sqrt(3); let p = '';
  for (let row = -1; row*r*1.5 < H + r; row++) for (let col = -1; col <= cols; col++) {
    const cx = col*w + (row % 2 ? w/2 : 0), cy = row*r*1.5;
    p += `<polygon points="${[...Array(6)].map((_, k) => { const a = Math.PI/180*(60*k-30); return `${(cx+r*Math.cos(a)).toFixed(1)},${(cy+r*Math.sin(a)).toFixed(1)}`; }).join(' ')}"/>`;
    if (((row+7)*5 + (col+3)*3) % 7 === 0) p += `<circle cx="${cx.toFixed(1)}" cy="${(cy-r).toFixed(1)}" r="2.6" fill="${BRAND}" fill-opacity=".18" stroke="none"/>`;
  } return p; }
function molecule(x, y, s) {
  const pts = [[0,0],[1,-.58],[2,0],[3,-.58],[4,0]].map(([a,b]) => [x+a*s, y+b*s]); const P = pts[4];
  let g = `<polyline points="${pts.map(p => p.join(',')).join(' ')}"/><line x1="${P[0]}" y1="${P[1]}" x2="${P[0]+s*.9}" y2="${P[1]-s*.52}"/><line x1="${P[0]}" y1="${P[1]}" x2="${P[0]+s*.9}" y2="${P[1]+s*.52}"/><line x1="${P[0]}" y1="${P[1]}" x2="${P[0]}" y2="${P[1]+s}"/><line x1="${P[0]+6}" y1="${P[1]}" x2="${P[0]+6}" y2="${P[1]+s}"/>`;
  pts.forEach(p => g += `<circle cx="${p[0]}" cy="${p[1]}" r="5"/>`);
  const t = (tx, ty, z) => `<text x="${tx}" y="${ty}" stroke="none" fill="${BRAND}" fill-opacity=".22">${z}</text>`;
  return g + t(pts[0][0]-44, pts[0][1]+6, 'H₂N') + t(pts[3][0]-8, pts[3][1]-14, 'O') + t(P[0]-8, P[1]-14, 'P') + t(P[0]+s*.95, P[1]-s*.5, 'OH') + t(P[0]+s*.95, P[1]+s*.62, 'OH') + t(P[0]-8, P[1]+s+24, 'O');
}
const svgOpen = id => `<svg class="layer" data-layer="${id}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
const L_FUNDO = `${svgOpen('01_fundo')}
  <defs><linearGradient id="base" x1="0" x2="1"><stop offset="0" stop-color="#D9E3F4"/><stop offset=".25" stop-color="#EEF3FB"/><stop offset=".5" stop-color="#FFFFFF"/><stop offset=".75" stop-color="#EEF3FB"/><stop offset="1" stop-color="#D9E3F4"/></linearGradient>
  <radialGradient id="glow" cx="50%" cy="42%" r="36%"><stop offset="0" stop-color="#7FA6F2" stop-opacity=".22"/><stop offset="1" stop-color="#7FA6F2" stop-opacity="0"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#base)"/><rect width="${W}" height="${H}" fill="url(#glow)"/></svg>`;
const L_TEXTURA = `${svgOpen('02_textura')}
  <g fill="none" stroke="${BRAND}" stroke-opacity=".06" stroke-width="1.1">${hexes()}</g>
  <line x1="590" y1="80" x2="590" y2="790" stroke="${BRAND}" stroke-opacity=".14"/><line x1="${W-590}" y1="80" x2="${W-590}" y2="790" stroke="${BRAND}" stroke-opacity=".14"/></svg>`;
const L_ONDAS = `${svgOpen('03_ondas')}
  <defs><linearGradient id="silk" x1="0" x2="1"><stop offset="0" stop-color="${BRAND}" stop-opacity=".09"/><stop offset=".5" stop-color="${BRAND}" stop-opacity=".03"/><stop offset="1" stop-color="${BRAND}" stop-opacity=".09"/></linearGradient></defs>
  <path d="${ribbon(40, 86, 14, 2, .4)}" fill="url(#silk)"/>
  <path d="${wave(54, 14, 2, .4)}" fill="none" stroke="${BLUE}" stroke-opacity=".35" stroke-width="1.2"/>
  <path d="${ribbon(846, 932, 22, 3, 1.1)}" fill="url(#silk)"/>
  <path d="${ribbon(874, 962, 18, 2, 2.3)}" fill="${BRAND}" fill-opacity=".05"/>
  <path d="${wave(870, 22, 3, 1.1)}" fill="none" stroke="${RED}" stroke-width="3"/>
  <path d="${wave(884, 18, 2, 2.3)}" fill="none" stroke="${BLUE}" stroke-opacity=".55" stroke-width="1.4"/>
  <path d="${wave(898, 14, 3, .2)}" fill="none" stroke="${NAVY}" stroke-opacity=".25" stroke-width="1"/></svg>`;

const P_SVG = (inner) => `<svg class="layer" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${inner}</svg>`;
const SILK = `<defs><linearGradient id="silk" x1="0" x2="1"><stop offset="0" stop-color="${BRAND}" stop-opacity=".09"/><stop offset=".5" stop-color="${BRAND}" stop-opacity=".03"/><stop offset="1" stop-color="${BRAND}" stop-opacity=".09"/></linearGradient></defs>`;
const DIRECT = {
  '01_fundo_degrade': L_FUNDO,
  '02_textura_hexagonos': P_SVG(`<g fill="none" stroke="${BRAND}" stroke-opacity=".06" stroke-width="1.1">${hexes()}</g>`),
  '03_linhas_divisorias': P_SVG(`<line x1="590" y1="80" x2="590" y2="790" stroke="${BRAND}" stroke-opacity=".14"/><line x1="${W-590}" y1="80" x2="${W-590}" y2="790" stroke="${BRAND}" stroke-opacity=".14"/>`),
  '04_ondas_topo': P_SVG(SILK + `<path d="${ribbon(40, 86, 14, 2, .4)}" fill="url(#silk)"/><path d="${wave(54, 14, 2, .4)}" fill="none" stroke="${BLUE}" stroke-opacity=".35" stroke-width="1.2"/>`),
  '05_ondas_base': P_SVG(SILK.replace('id="silk"','id="silk2"') + `<path d="${ribbon(846, 932, 22, 3, 1.1)}" fill="url(#silk2)"/><path d="${ribbon(874, 962, 18, 2, 2.3)}" fill="${BRAND}" fill-opacity=".05"/><path d="${wave(870, 22, 3, 1.1)}" fill="none" stroke="${RED}" stroke-width="3"/><path d="${wave(884, 18, 2, 2.3)}" fill="none" stroke="${BLUE}" stroke-opacity=".55" stroke-width="1.4"/><path d="${wave(898, 14, 3, .2)}" fill="none" stroke="${NAVY}" stroke-opacity=".25" stroke-width="1"/>`),
};
const facts = [['Calories','0',''],['Calcium (as Calcium-2-Aminoethyl Phosphate)','299.2 mg','23 %'],['Phosphorus','288.1 mg','23 %'],['Magnesium (as Magnesium Oxide)','55 mg','13 %'],['Zinc (as Zinc Sulfate)','7.70 mg','70 %']];
const claims = [['Bioidentical formula','1,950 mg per serving'],['Original synthesis','Developed with the original method'],['Nano-micronized','High-purity raw material'],['Purity report','For every batch'],['Made in the USA','GMP-certified facility'],['3 capsules a day','Part of your daily routine']];
const ff = [200,400,500,600,700,800,900].map(w => `@font-face{font-family:'InterT';font-weight:${w};src:url(fonts/Inter-${w}.ttf)}`).join('');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>${ff}
* { box-sizing:border-box; margin:0; padding:0 }
html,body { width:${W}px; height:${H}px; background:transparent; font-family:'InterT',sans-serif; color:${NAVY}; -webkit-font-smoothing:antialiased }
.label { position:relative; width:${W}px; height:${H}px; overflow:hidden }
.layer { position:absolute; left:0; top:0 }
body.only .layer, body.only [data-part] { visibility:hidden } ${'' /* preenchido por camada */}
.cols { position:absolute; inset:0 0 70px 0; display:grid; grid-template-columns:590px 1fr 590px }
.cols > section { position:relative }

.left { padding:70px 40px 0 60px; display:flex; flex-direction:column; gap:20px }
.sf { background:#fff; border:2px solid ${NAVY}; border-radius:14px; padding:14px 18px 12px }
.sf h3 { font-weight:900; font-size:44px; letter-spacing:-1px; line-height:1 }
.sf .srv { font-size:14.5px; font-weight:700; margin-top:6px; line-height:1.3 }
.sf .bar { height:8px; background:${NAVY}; margin:7px 0 0 }
.sf .g { display:grid; grid-template-columns:1fr 86px 66px; align-items:center }
.sf .hdr { padding:6px 0; border-bottom:1.5px solid ${NAVY} }
.sf .hdr .pb { font-size:13.5px }
.sf .hdr .c { font-size:11px; font-weight:700; text-align:right; line-height:1.15 }
.sf .gap { height:8px; border-bottom:1.5px solid ${NAVY} }
.sf .row { padding:5px 0; border-bottom:1px solid #AEBBD8; font-size:13.5px; white-space:nowrap }
.sf .row span:nth-child(n+2) { text-align:right }
.sf .end { height:5px; background:${NAVY}; margin-top:-1px }
.blk h4, .claims h4 { font-size:13px; font-weight:800; letter-spacing:3px; text-transform:uppercase; color:${BRAND}; margin-bottom:6px; display:flex; align-items:center; gap:10px }
.blk h4::before, .claims h4::before { content:''; width:18px; height:3px; background:${RED}; border-radius:2px }
.blk p { font-size:15px; line-height:1.45; color:#22304F }
.store { display:flex; gap:12px; align-items:center; border:1px solid ${LINE}; border-radius:12px; padding:10px 14px; background:#fff }
.store svg { width:30px; height:30px; flex:none; fill:none; stroke:${BRAND}; stroke-width:2.4; stroke-linecap:round }
.store p { font-size:13.5px; line-height:1.4; color:#22304F }

.center { text-align:center; display:flex; flex-direction:column; align-items:center; padding-top:66px }
.flame { position:absolute; left:50%; top:150px; width:470px; height:746px; transform:translateX(-50%); color:${BRAND} } .flame path { fill-opacity:.06 }
.logo { width:300px; height:62.75px; position:relative }
.eyebrow { margin-top:54px; font-size:16px; font-weight:600; letter-spacing:8px; text-transform:uppercase; color:${MUTE}; display:flex; align-items:center; gap:18px }
.eyebrow i { width:46px; height:1.5px; background:rgba(7,56,142,.35); display:block }
.name { margin-top:12px; line-height:.86; text-transform:uppercase; position:relative }
.name .a { display:block; font-weight:200; font-size:170px; letter-spacing:24px; margin-right:-24px; color:${NAVY} }
.name .b { display:block; font-weight:900; font-size:176px; letter-spacing:6px; margin-right:-6px; color:${BRAND} }
.pill { margin-top:30px; display:inline-flex; align-items:center; gap:12px; background:${RED}; color:#fff; border-radius:999px; padding:12px 30px; font-size:19px; font-weight:800; letter-spacing:4.5px; text-transform:uppercase }
.pill i { width:7px; height:7px; border-radius:50%; background:#fff; display:block }
.tag { margin-top:40px; font-size:15px; font-weight:500; letter-spacing:5px; text-transform:uppercase; color:${MUTE} }
.stats { margin-top:30px; display:flex; gap:14px }
.stat { min-width:186px; padding:14px 18px 15px; border-radius:16px; background:#fff; border:1.5px solid ${LINE} }
.stat .v { font-weight:800; font-size:40px; line-height:1; letter-spacing:-.5px; color:${NAVY} }
.stat .v small { font-size:20px; font-weight:600; margin-left:3px; color:${BLUE} }
.stat .k { margin-top:6px; font-size:12.5px; font-weight:700; letter-spacing:2.6px; text-transform:uppercase; color:${MUTE} }

.right { padding:74px 60px 0 40px; display:flex; flex-direction:column; gap:22px }
.claims ul { list-style:none; display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-top:6px }
.claims li { display:flex; gap:10px; align-items:flex-start }
.claims li svg { width:24px; height:24px; flex:none; margin-top:1px; fill:none; stroke:${BLUE}; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round }
.claims li b { display:block; font-size:16px; font-weight:800; text-transform:uppercase; letter-spacing:.4px; line-height:1.2 }
.claims li span { display:block; font-size:14px; color:${MUTE}; margin-top:3px; line-height:1.25 }
.icons { display:grid; grid-template-columns:repeat(5,1fr); padding:18px 0; border-top:1px solid ${LINE}; border-bottom:1px solid ${LINE} }
.icons div { text-align:center }
.icons svg { width:44px; height:44px; fill:none; stroke:${BRAND}; stroke-width:2.1; stroke-linecap:round; stroke-linejoin:round }
.icons svg .f { fill:${BRAND} } .icons svg .x { stroke:${RED} }
.icons span { display:block; font-size:11.5px; font-weight:800; letter-spacing:1px; text-transform:uppercase; margin-top:5px; line-height:1.2 }
.disc { font-size:13.5px; line-height:1.5; color:#22304F; border-left:3px solid ${RED}; padding:2px 0 2px 12px }
.co { font-size:13.5px; line-height:1.5; color:#22304F }
.co b { font-size:14.5px; color:${NAVY}; letter-spacing:.3px }
.co .ct { margin-top:6px; display:flex; gap:8px }
.co .ct svg { width:16px; height:16px; flex:none; margin-top:3px; fill:${BRAND} }
.codecard { align-self:flex-start; background:#fff; border:1.5px solid ${LINE}; border-radius:14px; padding:12px 16px; display:flex; gap:18px; align-items:center }
.codecard .q { width:92px; text-align:center }
.codecard .qrsvg { width:92px; height:92px; display:block }
.codecard .q span { display:block; font-size:9px; font-weight:800; letter-spacing:.6px; margin-top:4px; text-transform:uppercase; line-height:1.15 }
.codecard .lot { font-size:11.5px; font-weight:700; line-height:1.5; margin-top:4px; text-align:center }

.tape { position:absolute; left:0; right:0; bottom:0; height:40px; background:${NAVY}; display:flex; align-items:center; justify-content:space-around }
.tape span { font-size:13.5px; font-weight:700; letter-spacing:7px; color:#fff }
.tape i { width:5px; height:5px; border-radius:50%; background:${RED}; display:block }
</style><style id="only"></style></head><body>
<div class="label">
  ${L_FUNDO}${L_TEXTURA}${L_ONDAS}
  <div class="cols">
    <section class="left" data-layer="05_lateral_esquerda">
      <div class="sf" data-part="20_supplement_facts">
        <h3>Supplement Facts</h3>
        <div class="srv">Serving Size: 3 Capsules<br>Servings per Container: 30</div>
        <div class="bar"></div>
        <div class="g hdr"><span class="pb">Proprietary blend: 650 mg per caps</span><span class="c">Amount<br>Per Capsule</span><span class="c">% Daily<br>Value</span></div>
        <div class="gap"></div>
        ${facts.map(r => `<div class="g row"><span>${r[0]}</span><span>${r[1]}</span><span>${r[2]}</span></div>`).join('')}
        <div class="end"></div>
      </div>
      <div class="blk" data-part="21_other_ingredients"><h4>Other ingredients</h4><p>Microcrystalline cellulose (stabilizer), gelatin (capsule), silicon dioxide (anti-caking agent).</p></div>
      <div class="blk" data-part="22_suggested_use"><h4>Suggested use</h4><p>Adults: take 3 capsules per day. Use only as recommended by the company. Do not exceed the suggested amount.</p></div>
      <div class="blk" data-part="23_warning"><h4>Warning</h4><p>Consult your healthcare professional before taking this supplement if you are pregnant, lactating, taking any medication or have any medical condition. Keep out of reach of children.</p></div>
      <div class="store" data-part="24_armazenamento">${ic.sun}<p>Store away from light, heat and moisture. Once opened, consume within 60 days.</p></div>
    </section>

    <section class="center" data-layer="04_frente">
      ${FLAME}
      ${LOGO}
      <div class="eyebrow" data-part="12_dietary_supplement"><i></i>Dietary Supplement<i></i></div>
      <div class="name"><span class="a" data-part="13_imuno">Imuno</span><span class="b" data-part="14_fosfo">Fosfo</span></div>
      <div class="pill" data-part="15_pilula_nano_micronized"><i></i>Nano Micronized<i></i></div>
      <div class="tag" data-part="16_slogan">Science on the side of your life</div>
      <div class="stats">
        <div class="stat" data-part="17_card_90_capsules"><div class="v">90</div><div class="k">Capsules</div></div>
        <div class="stat" data-part="18_card_650mg"><div class="v">650<small>mg</small></div><div class="k">Per capsule</div></div>
        <div class="stat" data-part="19_card_1950mg"><div class="v">1,950<small>mg</small></div><div class="k">Per serving</div></div>
      </div>
    </section>

    <section class="right">
      <div data-layer="06_lateral_direita" style="display:flex;flex-direction:column;gap:22px">
        <div class="claims" data-part="30_why_imunofosfo"><h4>Why ImunoFosfo</h4><ul>${claims.map(([a,b]) => `<li>${ic.check}<div><b>${a}</b><span>${b}</span></div></li>`).join('')}</ul></div>
        <div class="icons" data-part="31_icones_selos">
          <div>${ic.usa}<span>Made<br>in USA</span></div><div>${ic.gmp}<span>GMP<br>certified</span></div>
          <div>${ic.lab}<span>Lab tested<br>every batch</span></div><div>${ic.sugar}<span>Sugar<br>free</span></div><div>${ic.gluten}<span>Gluten<br>free</span></div>
        </div>
        <p class="disc" data-part="32_aviso_fda">These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease. It should not be used as a substitute for a varied diet.</p>
        <div class="co" data-part="33_empresa_contato"><b>AMERICA NUTRITION L.S. LLC</b><br>169 Madison Avenue · New York, NY 10016 · USA
          <div class="ct">${ic.phone}<div>+1 (347) 222-5493 · contact@americanutrition.us<br>americanutrition.com · americanutrition.us</div></div></div>
      </div>
      <div class="codecard" data-part="40_codigo_barras_lote">
        <div>${upc('199284665736')}<div class="lot">EXP: 11/2028 · LOT#: 9821US</div></div>
        <div class="q" data-part="41_qr_code">${QR}<span>Scan to verify<br>your batch</span></div>
      </div>
    </section>
  </div>
  <div class="tape" data-part="50_tarja_imunofosfo">${Array.from({ length: 12 }, () => '<span>IMUNOFOSFO</span><i></i>').join('')}</div>
</div></body></html>`;


function outline(pdfIn, prefix) { // PDF -> SVG com glifos em contorno, ids únicos
  const raw = pdfIn.replace(/\.pdf$/, '.raw.svg');
  execFileSync('pdftocairo', ['-svg', pdfIn, raw]);
  let s = fs.readFileSync(raw, 'utf8'); fs.unlinkSync(raw);
  const g = {}; s.replace(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"\/>\s*<\/g>/g, (m, id, d) => (g[id] = d, m));
  s = s.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([^"]+)" y="([^"]+)"\/>/g, (m, id, x, y) => g[id] !== undefined ? `<path transform="translate(${x},${y})" d="${g[id]}"/>` : '');
  s = s.replace(/<g id="glyph-[\d-]+">[\s\S]*?<\/g>/g, '');
  if (/<use /.test(s)) throw new Error('sobrou <use> em ' + pdfIn);
  s = s.replace(/id="([^"]+)"/g, `id="${prefix}_$1"`).replace(/url\(#([^)]+)\)/g, `url(#${prefix}_$1)`).replace(/href="#([^"]+)"/g, `href="#${prefix}_$1"`);
  return s;
}
async function svgToPdf(b, svg, out) {
  const p = await b.newPage();
  await p.setContent(`<!doctype html><style>@page{size:${W}px ${H}px;margin:0}html,body{margin:0;background:transparent}svg{display:block;width:${W}px;height:${H}px}</style>${svg.replace(/^<\?xml[^>]*>/, '')}`);
  await p.pdf({ path: out, width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' });
  await p.close();
}

(async () => {
  const f = path.join(dir, 'rotulo_claro.html'); fs.writeFileSync(f, html);
  
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await p.goto('file://' + f); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(dir, 'rotulo_claro.png') });
  const ed = path.join(dir, 'rotulo_claro_editavel.pdf');
  await p.pdf({ path: ed, width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' });

  const GROUPS = [['fundo', ['01_fundo_degrade','02_textura_hexagonos','03_linhas_divisorias','04_ondas_topo','05_ondas_base']],
    ['frente', ['10_chama_marca_dagua','11_logo','12_dietary_supplement','13_imuno','14_fosfo','15_pilula_nano_micronized','16_slogan','17_card_90_capsules','18_card_650mg','19_card_1950mg']],
    ['lateral_esquerda', ['20_supplement_facts','21_other_ingredients','22_suggested_use','23_warning','24_armazenamento']],
    ['lateral_direita', ['30_why_imunofosfo','31_icones_selos','32_aviso_fda','33_empresa_contato']],
    ['codigos', ['40_codigo_barras_lote','41_qr_code']],
    ['tarja', ['50_tarja_imunofosfo']]];
  for (const d of ['partes_alinhadas', 'partes_recortadas']) { fs.rmSync(path.join(dir, d), { recursive: true, force: true }); fs.mkdirSync(path.join(dir, d)); }
  const K = 0.75; // px -> pt (o pdftocairo trabalha em pt)
  const groupsOut = [];
  for (const [gname, ids] of GROUPS) {
    const inner = [];
    for (const id of ids) {
      let svg, box = null;
      if (DIRECT[id]) {
        svg = '<?xml version="1.0" encoding="UTF-8"?>\n' + DIRECT[id].replace(' class="layer"', ' xmlns="http://www.w3.org/2000/svg"');
      } else {
        box = await p.evaluate(id => {
          const st = document.getElementById('only');
          document.body.classList.add('only');
          st.textContent = `body.only [data-part="${id}"], body.only [data-part="${id}"] * { visibility:visible } body.only [data-part="${id}"] [data-part], body.only [data-part="${id}"] [data-part] * { visibility:hidden }`;
          const r = document.querySelector(`[data-part="${id}"]`).getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width, h: r.height };
        }, id);
        const tmp = path.join(dir, 'partes_alinhadas', id + '.tmp.pdf');
        await p.pdf({ path: tmp, width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' });
        svg = outline(tmp, 'P' + id.slice(0, 2)); fs.unlinkSync(tmp);
      }
      fs.writeFileSync(path.join(dir, 'partes_alinhadas', id + '.svg'), svg);
      // recortada: mesmo desenho, viewBox justo em volta da parte
      let crop = svg;
      if (box) {
        const pad = 2, x = Math.max(0, box.x * K - pad), y = Math.max(0, box.y * K - pad), w = box.w * K + pad * 2, h = box.h * K + pad * 2;
        crop = svg.replace(/<svg([^>]*?) width="[^"]+" height="[^"]+" viewBox="[^"]+"/, `<svg$1 width="${w.toFixed(2)}pt" height="${h.toFixed(2)}pt" viewBox="${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}"`);
      }
      fs.writeFileSync(path.join(dir, 'partes_recortadas', id + '.svg'), crop);
      const body = svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>'));
      inner.push(DIRECT[id] ? `<g id="${id}"><g transform="scale(0.75)">${body}</g></g>` : `<g id="${id}">${body}</g>`);
      console.log('parte', id);
    }
    groupsOut.push(`<g id="${gname}">\n${inner.join('\n')}\n</g>`);
  }
  const vb = fs.readFileSync(path.join(dir, 'partes_alinhadas', '11_logo.svg'), 'utf8').match(/<svg[^>]*>/)[0];
  const all = `<?xml version="1.0" encoding="UTF-8"?>\n${vb}\n${groupsOut.join('\n')}\n</svg>`;
  fs.writeFileSync(path.join(dir, 'rotulo_claro_partes.svg'), all);
  await svgToPdf(b, all, path.join(dir, 'rotulo_claro_vetorizado.pdf'));
  await b.close(); console.log('ok');
})();

// Rótulo ImunoFosfo v2 — peça contínua para frasco cilíndrico (wrap 360°)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const dir = __dirname;
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(path.join(dir, f)).toString('base64');
const qr = fs.readFileSync(path.join(dir, 'qr.svg'), 'utf8');
const W = 2140, H = 1000;

// ---------- UPC-A real ----------
function upc(code) {
  const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const R = L.map(s => s.split('').map(c => c === '1' ? '0' : '1').join(''));
  const d = code.split('').map(Number);
  let bits = '101'; d.slice(0, 6).forEach(x => bits += L[x]); bits += '01010'; d.slice(6).forEach(x => bits += R[x]); bits += '101';
  const m = 1.9, h = 74, ext = 9, ox = 14;
  const g = new Set([0,1,2,45,46,47,48,49,92,93,94]); for (let i = 3; i < 10; i++) g.add(i); for (let i = 85; i < 92; i++) g.add(i);
  let r = ''; for (let i = 0; i < 95; i++) if (bits[i] === '1') r += `<rect x="${(i*m+ox).toFixed(2)}" y="0" width="${m}" height="${g.has(i)?h+ext:h}"/>`;
  const w = 95*m + ox*2, t = (x, s) => `<text x="${x}" y="${h+20}" text-anchor="middle">${s}</text>`;
  return `<svg viewBox="0 0 ${w} ${h+24}" width="${w}" height="${h+24}" fill="#0A1A3F" font-family="Inter" font-size="13" font-weight="600">${r}${t(6,d[0])}${t(ox+24*m,d.slice(1,6).join(''))}${t(ox+70*m,d.slice(6,11).join(''))}${t(w-6,d[11])}</svg>`;
}

// ---------- ícones ----------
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

// ---------- fundo contínuo (seamless: tudo periódico em W) ----------
function wave(y0, amp, k, ph, x0 = 0, x1 = W) {
  let d = ''; for (let x = x0; x <= x1; x += 10) {
    const y = y0 + amp * Math.sin(2 * Math.PI * k * x / W + ph) + amp * .35 * Math.sin(2 * Math.PI * (k * 2 + 1) * x / W + ph * 1.7);
    d += (x === x0 ? 'M' : 'L') + x + ',' + y.toFixed(1);
  } return d;
}
function ribbon(yTop, yBot, amp, k, ph) { // faixa preenchida entre duas ondas
  const top = wave(yTop, amp, k, ph);
  let bot = ''; for (let x = W; x >= 0; x -= 10) {
    const y = yBot + amp * .8 * Math.sin(2 * Math.PI * k * x / W + ph + .5) + amp * .3 * Math.sin(2 * Math.PI * (k * 2 + 1) * x / W + ph);
    bot += 'L' + x + ',' + y.toFixed(1);
  } return top + bot + 'Z';
}
function hexes() {
  const cols = 36, w = W / cols, r = w / Math.sqrt(3);
  let p = '';
  for (let row = -1; row * r * 1.5 < H + r; row++) for (let col = -1; col <= cols; col++) {
    const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * r * 1.5;
    const pts = [...Array(6)].map((_, k) => { const a = Math.PI / 180 * (60 * k - 30); return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
    p += `<polygon points="${pts}"/>`;
    if (((row + 7) * 5 + (col + 3) * 3) % 7 === 0) p += `<circle cx="${cx.toFixed(1)}" cy="${(cy - r).toFixed(1)}" r="2.6" class="n"/>`;
  } return p;
}
// fosfoetanolamina em linha (decorativo): H2N–CH2–CH2–O–PO3H2
function molecule(x, y, s) {
  const pts = [[0,0],[1,-.58],[2,0],[3,-.58],[4,0]].map(([a,b]) => [x + a*s, y + b*s]);
  const P = pts[4];
  let g = `<polyline points="${pts.map(p=>p.join(',')).join(' ')}"/>`;
  g += `<line x1="${P[0]}" y1="${P[1]}" x2="${P[0]+s*.9}" y2="${P[1]-s*.52}"/><line x1="${P[0]}" y1="${P[1]}" x2="${P[0]+s*.9}" y2="${P[1]+s*.52}"/><line x1="${P[0]}" y1="${P[1]}" x2="${P[0]}" y2="${P[1]+s}"/><line x1="${P[0]+6}" y1="${P[1]}" x2="${P[0]+6}" y2="${P[1]+s}"/>`;
  pts.forEach(p => g += `<circle cx="${p[0]}" cy="${p[1]}" r="5"/>`);
  const t = (tx, ty, s2) => `<text x="${tx}" y="${ty}">${s2}</text>`;
  g += t(pts[0][0]-44, pts[0][1]+6, 'H₂N') + t(pts[3][0]-8, pts[3][1]-14, 'O') + t(P[0]-8, P[1]-14, 'P') + t(P[0]+s*.95, P[1]-s*.5, 'OH') + t(P[0]+s*.95, P[1]+s*.62, 'OH') + t(P[0]-8, P[1]+s+24, 'O');
  return g;
}

const bg = `<svg class="bg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="none">
  <defs>
    <linearGradient id="base" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#081634"/><stop offset=".22" stop-color="#0C2152"/>
      <stop offset=".5" stop-color="#16408F"/><stop offset=".78" stop-color="#0C2152"/><stop offset="1" stop-color="#081634"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="40%" r="38%"><stop offset="0" stop-color="#3D74E0" stop-opacity=".55"/><stop offset="1" stop-color="#3D74E0" stop-opacity="0"/></radialGradient>
    <linearGradient id="vfade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".18" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
    <linearGradient id="silk" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".02"/><stop offset=".5" stop-color="#fff" stop-opacity=".10"/><stop offset="1" stop-color="#fff" stop-opacity=".02"/></linearGradient>
    <linearGradient id="redl" x1="0" x2="1"><stop offset="0" stop-color="#D7263D" stop-opacity=".55"/><stop offset=".5" stop-color="#FF3B55"/><stop offset="1" stop-color="#D7263D" stop-opacity=".55"/></linearGradient>
    <radialGradient id="hexmask" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".6" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></radialGradient>
    <mask id="hm"><rect width="${W}" height="${H}" fill="url(#hexmask)"/></mask>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#base)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <g mask="url(#hm)" fill="none" stroke="#fff" stroke-opacity=".065" stroke-width="1.1">${hexes()}</g>
  <style>.n{fill:#fff;fill-opacity:.2;stroke:none}</style>
  <!-- ondas superiores -->
  <path d="${ribbon(46, 92, 16, 2, .4)}" fill="url(#silk)"/>
  <path d="${wave(60, 16, 2, .4)}" fill="none" stroke="#9DB8F0" stroke-opacity=".35" stroke-width="1.2"/>
  <!-- ondas inferiores (dão a volta no frasco) -->
  <path d="${ribbon(842, 930, 22, 3, 1.1)}" fill="url(#silk)"/>
  <path d="${ribbon(872, 960, 18, 2, 2.3)}" fill="#fff" fill-opacity=".045"/>
  <path d="${wave(868, 22, 3, 1.1)}" fill="none" stroke="url(#redl)" stroke-width="3"/>
  <path d="${wave(882, 18, 2, 2.3)}" fill="none" stroke="#9DB8F0" stroke-opacity=".5" stroke-width="1.4"/>
  <path d="${wave(896, 14, 3, .2)}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1"/>
  <rect width="${W}" height="${H}" fill="url(#vfade)"/>
  <g fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="2" font-family="Inter" font-size="18" font-weight="600">
    <g fill="#fff" fill-opacity=".0">${molecule(150, 800, 34)}</g>
  </g>
</svg>`;

const claims = [
  ['Bioidentical formula', '1,950 mg per serving'],
  ['Original synthesis', 'Developed with the original method'],
  ['Nano-micronized', 'High-purity raw material'],
  ['Purity report', 'For every batch'],
  ['Made in the USA', 'GMP-certified facility'],
  ['3 capsules a day', 'Part of your daily routine'],
];

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size:${W}px ${H}px; margin:0 }
* { box-sizing:border-box; margin:0; padding:0 }
:root { --navy:#0A1A3F; --ice:#C9D8F7; --mute:#9FB3DC; --red:#E1283F }
html,body { width:${W}px; height:${H}px; background:#081634; font-family:'Inter',sans-serif; color:#fff; -webkit-font-smoothing:antialiased }
.label { position:relative; width:${W}px; height:${H}px; overflow:hidden }
.bg { position:absolute; inset:0 }
.bg text { fill:#fff; fill-opacity:.16; stroke:none }
.cols { position:absolute; inset:0 0 70px 0; display:grid; grid-template-columns:590px 1fr 590px }
.sep { position:absolute; top:70px; bottom:150px; width:1px; background:linear-gradient(180deg,transparent,rgba(255,255,255,.22) 25%,rgba(255,255,255,.22) 75%,transparent) }

/* esquerda */
.left { padding:78px 40px 40px 60px; display:flex; flex-direction:column; gap:26px }
.sf { background:#fff; color:#0A1A3F; border-radius:16px; padding:18px 22px 14px; box-shadow:0 10px 30px rgba(0,0,0,.25) }
.sf h3 { font-family:'Inter Display'; font-weight:900; font-size:46px; letter-spacing:-1px; line-height:1 }
.sf .srv { font-size:17px; margin-top:8px; line-height:1.35 }
.sf .bar { height:10px; background:#0A1A3F; margin:10px 0 6px }
.sf .hdr,.sf .row { display:grid; grid-template-columns:1fr 110px 96px; align-items:end }
.sf .hdr { font-weight:700; font-size:12.5px; padding-bottom:6px; border-bottom:1.5px solid #0A1A3F }
.sf .hdr span:nth-child(n+2),.sf .row span:nth-child(n+2) { text-align:right }
.sf .row { font-size:18px; padding:10px 0; border-bottom:6px solid #0A1A3F }
.sf .foot { font-size:12.5px; margin-top:7px }
.blk h4,.claims h4 { font-size:13.5px; font-weight:800; letter-spacing:3px; text-transform:uppercase; color:var(--ice); margin-bottom:7px; display:flex; align-items:center; gap:10px }
.blk h4::before,.claims h4::before { content:''; width:18px; height:3px; background:var(--red); border-radius:2px }
.blk p { font-size:16px; line-height:1.5; color:#E3EAF9 }
.store { display:flex; gap:14px; align-items:center; border:1px solid rgba(255,255,255,.22); border-radius:14px; padding:13px 16px; background:rgba(255,255,255,.05) }
.store svg { width:34px; height:34px; flex:none; fill:none; stroke:#fff; stroke-width:2.4; stroke-linecap:round }
.store p { font-size:14.5px; line-height:1.4; color:#E3EAF9 }

/* centro */
.center { position:relative; text-align:center; display:flex; flex-direction:column; align-items:center; padding-top:66px }
.flame { position:absolute; left:50%; top:150px; width:470px; transform:translateX(-50%); opacity:.09; filter:blur(.3px) }
.logo { width:290px; position:relative }
.eyebrow { margin-top:56px; font-size:16px; font-weight:600; letter-spacing:8px; text-transform:uppercase; color:var(--ice); display:flex; align-items:center; gap:18px }
.eyebrow::before,.eyebrow::after { content:''; width:46px; height:1.5px; background:linear-gradient(90deg,transparent,rgba(255,255,255,.6)) }
.eyebrow::after { transform:scaleX(-1) }
.name { margin-top:12px; font-family:'Inter Display'; line-height:.86; text-transform:uppercase; position:relative }
.name .a { display:block; font-weight:200; font-size:170px; letter-spacing:24px; margin-right:-24px; color:#fff }
.name .b { display:block; font-weight:900; font-size:176px; letter-spacing:6px; margin-right:-6px;
  background:linear-gradient(180deg,#FFFFFF 0%,#FFFFFF 38%,#B9CBF0 52%,#FFFFFF 70%,#DCE6FA 100%); -webkit-background-clip:text; color:transparent;
  filter:drop-shadow(0 6px 18px rgba(0,0,0,.35)) }
.pill { margin-top:30px; display:inline-flex; align-items:center; gap:12px; background:linear-gradient(180deg,#F0384F,#C81F35); color:#fff; border-radius:999px;
  padding:12px 30px; font-size:19px; font-weight:800; letter-spacing:4.5px; text-transform:uppercase; box-shadow:0 8px 26px rgba(225,40,63,.45), inset 0 1px 0 rgba(255,255,255,.35) }
.pill i { width:7px; height:7px; border-radius:50%; background:#fff; display:block }
.tag { margin-top:40px; font-size:15px; font-weight:500; letter-spacing:5px; text-transform:uppercase; color:var(--mute) }
.stats { margin-top:30px; display:flex; gap:14px }
.stat { min-width:186px; padding:14px 18px 15px; border-radius:16px; background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,.04)); border:1px solid rgba(255,255,255,.2); box-shadow:inset 0 1px 0 rgba(255,255,255,.18) }
.stat .v { font-family:'Inter Display'; font-weight:800; font-size:40px; line-height:1 }
.stat .v small { font-size:20px; font-weight:600; margin-left:3px; color:var(--ice) }
.stat .k { margin-top:6px; font-size:12.5px; font-weight:700; letter-spacing:2.6px; text-transform:uppercase; color:var(--mute) }

/* direita */
.right { padding:74px 60px 40px 40px; display:flex; flex-direction:column; gap:22px }
.claims ul { list-style:none; display:grid; grid-template-columns:1fr 1fr; gap:18px 18px; margin-top:6px }
.claims li { display:flex; gap:10px; align-items:flex-start }
.claims li svg { width:24px; height:24px; flex:none; margin-top:1px; fill:none; stroke:#7FA6F2; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round }
.claims li b { display:block; font-size:16px; font-weight:800; text-transform:uppercase; letter-spacing:.4px; line-height:1.2 }
.claims li span { display:block; font-size:14px; color:var(--mute); margin-top:3px; line-height:1.25 }
.icons { display:grid; grid-template-columns:repeat(5,1fr); padding:18px 0; border-top:1px solid rgba(255,255,255,.18); border-bottom:1px solid rgba(255,255,255,.18) }
.icons div { text-align:center }
.icons svg { width:44px; height:44px; fill:none; stroke:#fff; stroke-width:2.1; stroke-linecap:round; stroke-linejoin:round }
.icons svg .f { fill:#fff } .icons svg .x { stroke:var(--red) }
.icons span { display:block; font-size:11.5px; font-weight:800; letter-spacing:1px; text-transform:uppercase; margin-top:5px; line-height:1.2; color:#E3EAF9 }
.disc { font-size:13.5px; line-height:1.5; color:#E3EAF9; border-left:3px solid var(--red); padding:2px 0 2px 12px }
.foot2 { display:flex; flex-direction:column; gap:16px }
.co { font-size:13.5px; line-height:1.5; color:#E3EAF9 }
.co b { font-size:14.5px; color:#fff; letter-spacing:.3px }
.co .ct { margin-top:6px; display:flex; gap:8px }
.co .ct svg { width:16px; height:16px; flex:none; margin-top:3px; fill:#fff }
.codecard { align-self:flex-start; background:#fff; border-radius:14px; padding:12px 16px; display:flex; gap:18px; align-items:center; color:#0A1A3F; box-shadow:0 10px 30px rgba(0,0,0,.25) }
.codecard .q { width:92px; text-align:center }
.codecard .q svg { width:92px; height:92px; display:block }
.codecard .q span { display:block; font-size:9px; font-weight:800; letter-spacing:.6px; margin-top:4px; text-transform:uppercase; line-height:1.15 }
.codecard .lot { font-size:11.5px; font-weight:700; line-height:1.5; margin-top:4px; text-align:center }

/* tarja contínua */
.tape { position:absolute; left:0; right:0; bottom:0; height:40px; background:rgba(4,11,28,.75); display:flex; align-items:center; justify-content:space-around; border-top:1px solid rgba(255,255,255,.12) }
.tape span { font-family:'Inter Display'; font-size:13.5px; font-weight:700; letter-spacing:7px; color:rgba(255,255,255,.8) }
.tape i { width:5px; height:5px; border-radius:50%; background:var(--red); display:block }
</style></head><body>
<div class="label">
  ${bg}
  <div class="sep" style="left:590px"></div><div class="sep" style="left:${W-590}px"></div>
  <div class="cols">
    <section class="left">
      <div class="sf">
        <h3>Supplement Facts</h3>
        <div class="srv">Serving Size: 3 Capsules<br>Servings per Container: 30</div>
        <div class="bar"></div>
        <div class="hdr"><span></span><span>Amount<br>Per Serving</span><span>% Daily<br>Value</span></div>
        <div class="row"><span><b>Phosphoethanolamine</b></span><span>1,950 mg</span><span>*</span></div>
        <div class="foot">* Daily Value not established.</div>
      </div>
      <div class="blk"><h4>Other ingredients</h4><p>Microcrystalline cellulose (stabilizer), anti-caking agent, gelatin and purified alkaline water.</p></div>
      <div class="blk"><h4>Suggested use</h4><p>Adults: take 3 capsules per day. Use only as recommended by the company. Do not exceed the suggested amount.</p></div>
      <div class="blk"><h4>Warning</h4><p>Consult your healthcare professional before taking this supplement if you are pregnant, lactating, taking any medication or have any medical condition. Keep out of reach of children.</p></div>
      <div class="store">${ic.sun}<p>Store away from light, heat and moisture. Once opened, consume within 60 days.</p></div>
    </section>

    <section class="center">
      <img class="flame" src="${b64('emblema.png')}">
      <img class="logo" src="${b64('logo_branco.png')}">
      <div class="eyebrow">Dietary Supplement</div>
      <div class="name"><span class="a">Imuno</span><span class="b">Fosfo</span></div>
      <div class="pill"><i></i>Nano Micronized<i></i></div>
      <div class="tag">Science on the side of your life</div>
      <div class="stats">
        <div class="stat"><div class="v">90</div><div class="k">Capsules</div></div>
        <div class="stat"><div class="v">650<small>mg</small></div><div class="k">Per capsule</div></div>
        <div class="stat"><div class="v">1,950<small>mg</small></div><div class="k">Per serving</div></div>
      </div>
    </section>

    <section class="right">
      <div class="claims"><h4>Why ImunoFosfo</h4><ul>
        ${claims.map(([a,b]) => `<li>${ic.check}<div><b>${a}</b><span>${b}</span></div></li>`).join('')}
      </ul></div>
      <div class="icons">
        <div>${ic.usa}<span>Made<br>in USA</span></div><div>${ic.gmp}<span>GMP<br>certified</span></div>
        <div>${ic.lab}<span>Lab tested<br>every batch</span></div><div>${ic.sugar}<span>Sugar<br>free</span></div><div>${ic.gluten}<span>Gluten<br>free</span></div>
      </div>
      <p class="disc">These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease. It should not be used as a substitute for a varied diet.</p>
      <div class="foot2">
        <div class="co"><b>AMERICA NUTRITION L.S. LLC</b><br>169 Madison Avenue · New York, NY 10016 · USA
          <div class="ct">${ic.phone}<div>+1 (347) 222-5493 · contact@americanutrition.us<br>americanutrition.com · americanutrition.us</div></div></div>
        <div class="codecard">
          <div>${upc('199284665736')}<div class="lot">EXP: 11/2028 · LOT#: 9821US</div></div>
          <div class="q">${qr}<span>Scan to verify<br>your batch</span></div>
        </div>
      </div>
    </section>
  </div>
  <div class="tape">${Array.from({ length: 12 }, () => '<span>IMUNOFOSFO</span><i></i>').join('')}</div>
</div></body></html>`;

(async () => {
  fs.writeFileSync(path.join(dir, 'rotulo_v2.html'), html);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await p.setContent(html, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(dir, 'rotulo_v2.png') });
  await p.pdf({ path: path.join(dir, 'rotulo_v2.pdf'), width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' });
  await b.close();
  console.log('ok');
})();

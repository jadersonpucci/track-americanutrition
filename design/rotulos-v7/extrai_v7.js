// Extrai peças vetoriais da V7 oficial (logo, selo, ícones) como SVGs independentes — 15/12/2026
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const ZONAS = { logo_america: [1745, 190, 2545, 385], selo_usa: [1435, 175, 1630, 368], icones_v7: [3100, 590, 4115, 795] };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 4252, height: 1985 } });
  for (const [nome, z] of Object.entries(ZONAS)) {
    await pg.goto('file://' + path.join(__dirname, 'v7.svg'), { timeout: 120000 });
    const svg = await pg.evaluate((z) => {
      const root = document.querySelector('svg');
      const inside = r => r.left >= z[0] - 1 && r.top >= z[1] - 1 && r.right <= z[2] + 1 && r.bottom <= z[3] + 1;
      const leafs = [...root.querySelectorAll('path, use, image, rect, circle, ellipse, line, polyline, polygon')].filter(el => !el.closest('defs, symbol, clipPath, mask, pattern'));
      for (const el of leafs) { const r = el.getBoundingClientRect();
        const tile = el.tagName === 'use' && el.parentElement && el.parentElement.getAttribute('mask');
        if (el.tagName === 'image' || tile || !inside(r) || r.width * r.height < 0.5) el.remove(); }
      let rem; do { rem = 0; root.querySelectorAll('g').forEach(g => { if (!g.closest('defs') && !g.querySelector('path, use, rect, circle, ellipse, line, polyline, polygon')) { g.remove(); rem++; } }); } while (rem);
      // poda defs: só o que é alcançável a partir do conteúdo visível
      const refsDe = e => { const out = []; [e, ...e.querySelectorAll('*')].forEach(x => { for (const a of x.getAttributeNames()) { const v = x.getAttribute(a); (v.match(/url\(#([^)]+)\)/g) || []).forEach(m => out.push(m.slice(5, -1))); if (/href$/.test(a) && v.startsWith('#')) out.push(v.slice(1)); } }); return out; };
      const vivos = new Set(); const fila = []; [...root.children].filter(c => c.tagName !== 'defs').forEach(c => fila.push(...refsDe(c)));
      while (fila.length) { const id = fila.pop(); if (vivos.has(id)) continue; vivos.add(id); const el = document.getElementById(id); if (el) fila.push(...refsDe(el)); }
      root.querySelectorAll('defs [id]').forEach(d => { if (!vivos.has(d.id) && !d.closest('[id]:not(#' + CSS.escape(d.id) + ')')?.matches?.('x')) { if (!vivos.has(d.id) && ![...d.querySelectorAll('[id]')].some(x => vivos.has(x.id))) d.remove(); } });
      let r2; do { r2 = 0; root.querySelectorAll('defs g:not([id])').forEach(g => { if (!g.children.length) { g.remove(); r2++; } }); } while (r2);
      root.setAttribute('viewBox', `${z[0]} ${z[1]} ${z[2] - z[0]} ${z[3] - z[1]}`); root.setAttribute('width', z[2] - z[0]); root.setAttribute('height', z[3] - z[1]);
      return new XMLSerializer().serializeToString(root);
    }, z);
    fs.writeFileSync(path.join(__dirname, 'assets', nome + '.svg'), svg); console.log(nome, (svg.length / 1024).toFixed(0) + 'KB');
  }
  await b.close();
})();

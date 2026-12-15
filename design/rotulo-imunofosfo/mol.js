// Moléculas decorativas (genéricas, não representam nenhuma substância) — SVG/PDF vetoriais, sem texto
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const out = path.join(__dirname, 'moleculas'); fs.mkdirSync(out, { recursive: true });
const PI = Math.PI;

function build(bonds, doubles, nodes, cor, op) {
  const xs = nodes.map(n => n[0]), ys = nodes.map(n => n[1]);
  const pad = 14, x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, w = Math.max(...xs) - x0 + pad, h = Math.max(...ys) - y0 + pad;
  let g = `<g fill="none" stroke="${cor}" stroke-opacity="${op}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">`;
  bonds.forEach(([a, b]) => g += `<line x1="${nodes[a][0].toFixed(1)}" y1="${nodes[a][1].toFixed(1)}" x2="${nodes[b][0].toFixed(1)}" y2="${nodes[b][1].toFixed(1)}"/>`);
  doubles.forEach(([a, b]) => { const [x1, y1] = nodes[a], [x2, y2] = nodes[b]; const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L * 7, ny = (x2 - x1) / L * 7;
    g += `<line x1="${(x1 + nx + (x2 - x1) * .15).toFixed(1)}" y1="${(y1 + ny + (y2 - y1) * .15).toFixed(1)}" x2="${(x2 + nx - (x2 - x1) * .15).toFixed(1)}" y2="${(y2 + ny - (y2 - y1) * .15).toFixed(1)}"/>`; });
  g += `</g><g fill="${cor}" fill-opacity="${Math.min(1, op + .15)}">`;
  nodes.forEach((n, i) => g += `<circle cx="${n[0].toFixed(1)}" cy="${n[1].toFixed(1)}" r="${i % 3 === 0 ? 7 : 5}"/>`);
  g += `</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}">${g}</svg>`;
}
const S = 60, dx = S * Math.sqrt(3);
const hexPts = (cx, cy) => [...Array(6)].map((_, k) => { const a = PI / 180 * (60 * k - 30); return [cx + S * Math.cos(a), cy + S * Math.sin(a)]; });

// A — cadeia em zigue-zague com ramificações (silhueta "de fórmula", genérica)
function A() {
  const n = [[0, 0], [52, -30], [104, 0], [156, -30], [208, 0], [208, -64], [260, 30], [312, 0], [364, 30], [312, -60]];
  const b = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 6], [6, 7], [7, 8], [7, 9]];
  return { nodes: n, bonds: b, doubles: [[4, 5]], extra: [[4, 5]] };
}
// B — rede de quatro anéis (faixa tipo grafeno), genérica
function B() {
  const rings = [hexPts(0, 0), hexPts(dx, 0), hexPts(dx / 2, -S * 1.5), hexPts(dx * 1.5, -S * 1.5)];
  const n = [], idx = p => { const k = n.findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1); if (k >= 0) return k; n.push(p); return n.length - 1; };
  const b = [];
  rings.forEach(r => r.forEach((p, i) => { const a = idx(p), c = idx(r[(i + 1) % 6]); if (!b.some(e => (e[0] === a && e[1] === c) || (e[0] === c && e[1] === a))) b.push([a, c]); }));
  const tail = (p, q) => { b.push([idx(p), idx(q)]); };
  tail(rings[3][0], [rings[3][0][0] + 60, rings[3][0][1] - 20]);
  tail(rings[0][2], [rings[0][2][0], rings[0][2][1] + 56]);
  return { nodes: n, bonds: b, doubles: [] };
}
// C — três anéis fundidos (rede)
function C() {
  const rings = [hexPts(0, 0), hexPts(dx, 0), hexPts(dx / 2, -S * 1.5)];
  const n = [], idx = p => { const k = n.findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1); if (k >= 0) return k; n.push(p); return n.length - 1; };
  const b = [];
  rings.forEach(r => r.forEach((p, i) => { const a = idx(p), c = idx(r[(i + 1) % 6]); if (!b.some(e => (e[0] === a && e[1] === c) || (e[0] === c && e[1] === a))) b.push([a, c]); }));
  const tail = (p, q) => { const a = idx(p), c = idx(q); b.push([a, c]); };
  tail(rings[1][0], [rings[1][0][0] + 66, rings[1][0][1] + 12]);
  tail(rings[0][3], [rings[0][3][0] - 62, rings[0][3][1] + 24]);
  return { nodes: n, bonds: b, doubles: [] };
}

(async () => {
  const b = await chromium.launch(); const sheet = [];
  for (const [nome, f] of [['A_cadeia', A], ['B_rede', B], ['C_aneis', C]]) {
    const m = f(); const bonds = m.bonds.filter(e => !(m.extra || []).some(x => x[0] === e[0] && x[1] === e[1]));
    if (m.extra) bonds.push(...m.extra);
    for (const [cor, hex] of [['branca', '#FFFFFF'], ['azul', '#07388E']]) {
      const svg = build(bonds, m.doubles, m.nodes, hex, 1);
      const fn = `molecula_${nome}_${cor}`;
      fs.writeFileSync(path.join(out, fn + '.svg'), svg);
      const [, , , w, h] = svg.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/);
      const W = Math.ceil(+w), H = Math.ceil(+h);
      const p = await b.newPage();
      await p.setContent(`<style>@page{size:${W}px ${H}px;margin:0}html,body{margin:0}svg{display:block;width:${W}px;height:${H}px}</style>${svg}`);
      await p.pdf({ path: path.join(out, fn + '.pdf'), width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' });
      await p.close();
      sheet.push(`<div class="c ${cor}"><div>${svg.replace('<svg ', '<svg style="max-width:90%;max-height:150px" ')}</div><span>${fn}</span></div>`);
    }
  }
  const p = await b.newPage({ viewport: { width: 1200, height: 700 } });
  await p.setContent(`<style>body{margin:0;padding:12px;display:grid;grid-template-columns:repeat(2,1fr);gap:10px;font:13px sans-serif}.c{height:200px;display:grid;grid-template-rows:1fr auto;place-items:center;border-radius:10px;padding:8px}.branca{background:linear-gradient(90deg,#0C2152,#1A4699);color:#fff}.azul{background:#fff;border:1px solid #ccc;color:#333}</style>${sheet.join('')}`);
  await p.screenshot({ path: path.join(out, 'previa.png'), fullPage: true });
  await b.close(); console.log('ok');
})();

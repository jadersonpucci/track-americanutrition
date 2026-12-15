// Cardume (sardinhas/anchovas) em traço fino, estilo V7, para a faixa de baixo.
// Peixes esguios com cauda bifurcada e dorsal; formação em curva; profundidade por tamanho + opacidade;
// um peixe vermelho de destaque; bolhas vazadas.
function peixe(x, y, comp, ang, cor, sw, op) {
  const s = comp / 2.5;
  const w = (sw / s).toFixed(3);
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${s.toFixed(3)})" opacity="${op.toFixed(2)}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M-1,0 C-0.55,-0.34 0.45,-0.4 1.05,-0.02 C0.45,0.3 -0.55,0.27 -1,0 Z"/>` +   // corpo esguio
    `<path d="M-0.96,0 L-1.42,-0.36 Q-1.24,0 -1.42,0.36 Z"/>` +                         // cauda bifurcada
    `<path d="M-0.28,-0.3 Q-0.05,-0.52 0.18,-0.34"/>` +                                 // dorsal
    `<path d="M0.55,-0.22 Q0.63,-0.02 0.55,0.2"/>` +                                    // guelra
    `<circle cx="0.8" cy="-0.08" r="0.055" fill="${cor}" stroke="none"/>` +             // olho
    `</g>`;
}
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function cardume(x0, x1, y0, y1, seed, opts = {}) {
  const r = rnd(seed), cor = opts.cor || '#FFFFFF', red = opts.red || '#FF4D63';
  const n = opts.n || 12, sw = opts.sw || 1.5, fase = opts.fase || 0;
  const W = x1 - x0, mid = (y0 + y1) / 2, A = (y1 - y0) * 0.22;
  const ps = [];
  for (let i = 0; i < n; i++) {
    const t = Math.min(0.98, Math.max(0.02, (i + 0.5) / n + (r() - 0.5) * 0.06));
    const cx = x0 + W * t;
    const cy = mid + A * Math.sin(2 * Math.PI * t * 0.85 + fase);
    const dydx = A * 2 * Math.PI * 0.85 * Math.cos(2 * Math.PI * t * 0.85 + fase) / W;      // inclinação da trajetória
    const dist = Math.sin(Math.PI * t);                                                    // mais denso no meio
    const off = (r() - 0.5) * (y1 - y0) * 0.55 * (0.4 + dist);
    const prof = r();                                                                        // 0 = fundo, 1 = frente
    const comp = 22 + prof * 30;
    const cand = { x: cx, y: cy + off, comp, ang: Math.atan(dydx) * 180 / Math.PI + (r() - 0.5) * 10, op: 0.35 + prof * 0.6, prof };
    // não deixa peixes se sobreporem (caixa aproximada de cada peixe)
    const bate = ps.some(q => Math.abs(q.x - cand.x) < (q.comp + cand.comp) * 0.55 && Math.abs(q.y - cand.y) < (q.comp + cand.comp) * 0.2);
    if (bate) { let ok = false; for (let k = 0; k < 12 && !ok; k++) { cand.y = y0 + 6 + r() * (y1 - y0 - 12); ok = !ps.some(q => Math.abs(q.x - cand.x) < (q.comp + cand.comp) * 0.55 && Math.abs(q.y - cand.y) < (q.comp + cand.comp) * 0.2); } if (!ok) continue; }
    ps.push(cand);
  }
  ps.sort((a, b) => a.prof - b.prof);                      // fundo primeiro
  const iv = ps.length - 1 - (opts.vermelhoPos ?? 2);      // um dos peixes da frente em vermelho
  let g = '';
  ps.forEach((p, i) => g += peixe(p.x, p.y, p.comp, p.ang, i === iv ? red : cor, sw, i === iv ? 0.95 : p.op));
  for (let i = 0; i < (opts.bolhas ?? 7); i++) {
    const p = ps[Math.floor(r() * ps.length)];
    const bx = p.x + p.comp * 0.5 + 4 + r() * 10, by = p.y - 6 - r() * 18, br = 1.4 + r() * 2.2;
    g += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${br.toFixed(1)}" fill="none" stroke="${cor}" stroke-width="${(sw * 0.8).toFixed(2)}" opacity=".6"/>`;
  }
  return g;
}
module.exports = { cardume, peixe };

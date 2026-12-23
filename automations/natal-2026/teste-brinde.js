// node teste-brinde.js : confere a regra do brinde de Natal com pedidos falsos (nao chama nada)
const fs = require('fs'); const cod = fs.readFileSync(__dirname + '/../brindes/nodes/filtrar.js', 'utf8');
const P = (id, createdAt, x) => Object.assign({ id: 'gid://TESTE/' + id, name: 'T-' + id, createdAt, tags: [], customer: { id: 'c', displayName: 'Teste', tags: [] }, shippingAddress: { zip: '01310-100' }, lineItems: { nodes: [{ variant: { id: 'gid://shopify/ProductVariant/43843399712940' } }] } }, x);
const nodes = [P('natal-omega', '2026-12-25T13:00:00Z'), P('natal-0h', '2026-12-25T03:00:00Z'), P('natal-2359', '2026-12-26T02:59:59Z'), P('vespera', '2026-12-25T02:59:59Z'), P('dia26', '2026-12-26T03:00:00Z'),
  P('doacao', '2026-12-25T13:00:00Z', { tags: ['DOAÇÃO'] }), P('assinatura', '2026-12-25T13:00:00Z', { tags: ['ASSINATURA'] }), P('eua', '2026-12-25T13:00:00Z', { shippingAddress: { zip: '33101' } }),
  P('ja-incluido', '2026-12-25T13:00:00Z', { tags: ['BRINDE INCLUIDO: AN-1'] }), P('cancelado', '2026-12-25T13:00:00Z', { cancelledAt: 'x' })];
(async () => { const f = new Function('$input', 'return (async function(){' + cod + '}).call({helpers:{httpRequest:async()=>({})}})');
  const r = await f({ first: () => ({ json: { data: { orders: { nodes } } } }) }); console.log(r.map((x) => [x.json.venda, x.json.brinde, x.json.draft.lineItems[0].variantId.split('/').pop()].join(' | ')).join('\n'));
  const ok = r.map((x) => x.json.venda).join() === 'T-natal-omega,T-natal-0h,T-natal-2359,T-assinatura'; console.log(ok ? 'OK' : 'FALHOU'); process.exit(ok ? 0 : 1); })();

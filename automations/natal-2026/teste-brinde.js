// node teste-brinde.js : confere a regra do brinde de Natal com pedidos falsos (nao chama nada)
const fs = require('fs'); const cod = fs.readFileSync(__dirname + '/../brindes/nodes/filtrar.js', 'utf8');
const P = (id, createdAt, x) => Object.assign({ id: 'gid://TESTE/' + id, name: 'T-' + id, createdAt, tags: [], customer: { id: 'c', displayName: 'Teste', tags: [] }, shippingAddress: { zip: '01310-100' }, lineItems: { nodes: [{ variant: { id: 'gid://shopify/ProductVariant/44436756234412' } }] } }, x);
const V = (id, v) => P(id, '2026-12-25T13:00:00Z', { lineItems: { nodes: [{ variant: { id: 'gid://shopify/ProductVariant/' + v } }] } });
const nodes = [P('natal-90', '2026-12-25T13:00:00Z'), P('natal-0h', '2026-12-25T03:00:00Z'), P('natal-2359', '2026-12-26T02:59:59Z'), P('vespera', '2026-12-25T02:59:59Z'), P('dia26', '2026-12-26T03:00:00Z'),
  P('doacao', '2026-12-25T13:00:00Z', { tags: ['DOAÇÃO'] }), P('assinatura', '2026-12-25T13:00:00Z', { tags: ['ASSINATURA'] }), P('eua', '2026-12-25T13:00:00Z', { shippingAddress: { zip: '33101' } }),
  P('ja-incluido', '2026-12-25T13:00:00Z', { tags: ['BRINDE INCLUIDO: AN-1'] }), V('natal-180', '46173112041644'), V('natal-vegana', '44436756267180'), V('sessenta', '44511284920492'), V('quarenta-dois', '45198538277036'), V('liquido', '45522481643692'), P('cancelado', '2026-12-25T13:00:00Z', { cancelledAt: 'x' })];
(async () => { const f = new Function('$input', 'return (async function(){' + cod + '}).call({helpers:{httpRequest:async()=>({})}})');
  const r = await f({ first: () => ({ json: { data: { orders: { nodes } } } }) }); console.log(r.map((x) => [x.json.venda, x.json.brinde, x.json.draft.lineItems[0].variantId.split('/').pop()].join(' | ')).join('\n'));
  const ok = r.map((x) => x.json.venda).join() === 'T-natal-90,T-natal-0h,T-natal-2359,T-assinatura,T-natal-180,T-natal-vegana'; console.log(ok ? 'OK' : 'FALHOU'); process.exit(ok ? 0 : 1); })();

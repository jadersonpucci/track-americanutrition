// AN - AppMax (Provedor), no "Montar Pedido": com o cliente criado, monta a chamada do pedido.
const r = $input.first().json || {};
const P = r._in || {};
const cid = r.ok && r.data && r.data.customer ? r.data.customer.id : null;
if (!P.seguir) return [{ json: Object.assign({}, P, { path: '' }) }];
if (!cid) return [{ json: Object.assign({}, P, { seguir: false, tecnico: true, erro: 'cliente: ' + (r.erro || 'sem id') + (r.erros ? ' ' + JSON.stringify(r.erros).slice(0, 200) : ''), path: '' }) }];
return [{ json: Object.assign({}, P, { customer_id: cid, method: 'POST', path: '/v1/orders', body: { customer_id: cid, products: P.pedido.products, shipping_value: P.pedido.shipping_value } }) }];

// AN - AppMax (Provedor), no "Montar Pagamento": com o pedido criado, monta a chamada do pagamento do metodo.
const r = $input.first().json || {};
const P = r._in || {};
const oid = r.ok && r.data && r.data.order ? r.data.order.id : null;
if (!P.seguir) return [{ json: Object.assign({}, P, { path: '' }) }];
if (!oid) return [{ json: Object.assign({}, P, { seguir: false, tecnico: true, erro: 'pedido: ' + (r.erro || 'sem id') + (r.erros ? ' ' + JSON.stringify(r.erros).slice(0, 200) : ''), path: '' }) }];
const pg = P.pagamento || {};
const pd = {};
if (pg.credit_card) pd.credit_card = pg.credit_card;
if (pg.pix) pd.pix = pg.pix;
if (pg.boleto) pd.boleto = pg.boleto;
const body = { order_id: oid, payment_data: pd };
if (pg.credit_card) body.customer_id = P.customer_id;
return [{ json: Object.assign({}, P, { appmax_order_id: oid, method: 'POST', path: pg.path, body }) }];

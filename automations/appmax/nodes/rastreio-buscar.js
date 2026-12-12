// AN - AppMax (Provedor), cron "Rastreio" (a cada 30 min). Para produto fisico a AppMax so libera o SAQUE depois de
// receber o codigo de rastreio (POST /v1/orders/shipping-tracking-code). Aqui: acha o pedido da Shopify de cada venda
// AppMax paga (note_attribute pagarme_order = amx_<n>, filtrando por e-mail), guarda o numero do pedido e, quando ja
// existe rastreio no fulfillment, monta a chamada para a AppMax.
const out = [];
for (const it of $input.all()) {
  const row = it.json || {};
  if (!row.id) continue;
  let pedido = null;
  try {
    const r = await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/shopify-admin', json: true, timeout: 20000,
      body: { acao: 'consultar', endpoint: 'orders.json', params: { email: row.email, status: 'any', limit: 20, created_at_min: new Date(new Date(row.criado_em).getTime() - 86400000).toISOString(), fields: 'id,name,note_attributes,fulfillments' } } });
    const ords = (r && r.dados && r.dados.orders) || [];
    pedido = ords.find((o) => (o.note_attributes || []).some((a) => a && a.name === 'pagarme_order' && String(a.value) === row.id)) || null;
  } catch (e) { pedido = null; }
  let codigo = '';
  if (pedido) for (const f of (pedido.fulfillments || [])) { const n = f.tracking_number || (f.tracking_numbers || [])[0]; if (n) { codigo = String(n); break; } }
  out.push({ json: { id: row.id, env: row.ambiente, shopify_order_id: pedido ? String(pedido.id) : null, shopify_order_name: pedido ? pedido.name : null, codigo,
    method: 'POST', path: codigo && !row.rastreio_enviado_em ? '/v1/orders/shipping-tracking-code' : '', body: codigo ? { order_id: Number(row.appmax_order_id), shipping_tracking_code: codigo } : null, erro: codigo ? '' : 'sem rastreio ainda' } });
}
return out;

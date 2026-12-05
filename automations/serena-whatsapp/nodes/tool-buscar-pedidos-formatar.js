// No "Formatar pedidos" das ferramentas [Serena Tool] Buscar Pedidos por Telefone (csYqm7kmdeRK126i) e por Email (r37h1fbdsBAwH7fA).
// 05/12/2026 (caso AN-16610): pedido enviado e depois reembolsado aparecia como "Enviado", e a Serena disse a cliente
// que nao havia cancelamento. Agora cancelado/reembolsado vem antes de enviado, com data e valor do reembolso.
const respPedidos = $input.first().json;
const clienteInput = $('Avaliar resposta cliente').first().json;
const cliente = clienteInput.cliente;

if (!respPedidos || respPedidos.errors) {
  return [{ json: {
    erro_shopify: true,
    encontrado: false,
    mensagem: 'Encontrei seu cadastro mas nao consegui buscar seus pedidos agora. Tente novamente.',
    payload_shopify: respPedidos,
    customer_id: cliente.id
  }}];
}

const orders = respPedidos.orders || [];
const brl = v => 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',');
const dataBr = iso => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (m[3] + '/' + m[2] + '/' + m[1]) : null; };

if (orders.length === 0) {
  return [{ json: {
    encontrado: true,
    customer_id: cliente.id,
    cliente_nome: ((cliente.first_name || '') + ' ' + (cliente.last_name || '')).trim(),
    cliente_email: cliente.email,
    cliente_telefone: cliente.phone || null,
    total_pedidos: 0,
    mensagem: 'Cliente cadastrado mas sem pedidos.'
  }}];
}

const pedidosFormatados = orders.map(o => {
  const itens = (o.line_items || []).map(i => i.quantity + 'x ' + i.title).join(', ');
  const fulfillment = (o.fulfillments && o.fulfillments[0]) || {};
  const fin = String(o.financial_status || '');
  const enviado = o.fulfillment_status === 'fulfilled' || o.fulfillment_status === 'partial';
  const reembolsos = (o.refunds || []).map(r => ({
    data: dataBr(r.created_at),
    valor: (r.transactions || []).filter(t => t.kind === 'refund' && t.status === 'success').reduce((s, t) => s + parseFloat(t.amount || 0), 0)
  })).filter(r => r.valor > 0);
  const totalReemb = reembolsos.reduce((s, r) => s + r.valor, 0);
  const ultimoReemb = reembolsos.length ? reembolsos[reembolsos.length - 1].data : null;

  let statusPt = 'Aguardando';
  if (o.cancelled_at) statusPt = 'Cancelado' + (fin === 'refunded' || totalReemb > 0 ? ' e reembolsado' : '');
  else if (fin === 'refunded') statusPt = 'Reembolsado' + (enviado ? ' (o pedido tinha sido enviado e o valor foi devolvido)' : '');
  else if (fin === 'partially_refunded') statusPt = 'Reembolsado em parte' + (enviado ? ', enviado' : '');
  else if (o.fulfillment_status === 'fulfilled') statusPt = 'Enviado';
  else if (o.fulfillment_status === 'partial') statusPt = 'Envio parcial';
  else if (fin === 'paid') statusPt = 'Pago, em separacao';
  else if (fin === 'pending') statusPt = 'Aguardando pagamento';

  return {
    numero: o.name,
    data: o.created_at ? o.created_at.substring(0, 10) : null,
    status: statusPt,
    valor_total: brl(o.total_price),
    itens: itens,
    rastreio: fulfillment.tracking_number || null,
    transportadora: fulfillment.tracking_company || null,
    link_rastreio: (fulfillment.tracking_urls && fulfillment.tracking_urls[0]) || null,
    pagamento: (o.payment_gateway_names || []).join(', ') || null,
    reembolso: totalReemb > 0 ? { valor: brl(totalReemb), data: ultimoReemb, integral: totalReemb >= parseFloat(o.total_price || 0) - 0.01 } : null
  };
});

return [{ json: {
  encontrado: true,
  customer_id: cliente.id,
  cliente_nome: ((cliente.first_name || '') + ' ' + (cliente.last_name || '')).trim(),
  cliente_email: cliente.email,
  cliente_telefone: cliente.phone || null,
  total_pedidos: pedidosFormatados.length,
  pedidos: pedidosFormatados,
  nota_serena: pedidosFormatados.some(p => p.reembolso) ? 'Ha pedido reembolsado nesta lista: diga a data e o valor do reembolso; para os codigos do estorno e o comprovante, chame consultar_status_pedido com o numero do pedido.' : undefined
}}];

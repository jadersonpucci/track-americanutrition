// No "Formatar pedidos" das ferramentas [Serena Tool] Buscar Pedidos por Telefone (csYqm7kmdeRK126i) e por Email (r37h1fbdsBAwH7fA).
// 05/12/2026 (caso AN-16610): pedido enviado e depois reembolsado aparecia como "Enviado", e a Serena disse a cliente
// que nao havia cancelamento. Agora cancelado/reembolsado vem antes de enviado, com data e valor do reembolso.
// 11/12/2026 (caso AN-17243): a ferramenta nao trazia a forma de envio e a Serena deduziu pelo valor (R$ 22,07 x R$ 35,03
// cotados antes) que o pedido nao era Sedex, e era. Agora sai frete.modalidade (titulo da linha de frete) e o valor.
const respPedidos = $input.first().json;
const clienteInput = $('Avaliar resposta cliente').first().json;
const cliente = clienteInput.cliente;
// Busca por CPF ou nome+CEP (so na ferramenta de email; via_cpf vale para as duas): quem digitou pode nao ser o dono. Email e telefone saem mascarados.
let viaCpf = false;
try { viaCpf = $('Validar email').first().json.via_cpf === true; } catch (e) { viaCpf = false; }
// numero ligado pela Serena (ferramenta de telefone): mesma mascara
try { if ($('Avaliar resposta cliente').first().json.via_ligacao === true) viaCpf = true; } catch (e) { /* sem ligacao */ }
const mascEmail = e => { const m = String(e || '').match(/^(.)([^@]*)(@.*)$/); return m ? m[1] + '***' + m[3] : null; };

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
    cliente_email: viaCpf ? mascEmail(cliente.email) : cliente.email,
    cliente_telefone: viaCpf ? (cliente.phone ? '***' + String(cliente.phone).slice(-4) : null) : (cliente.phone || null),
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
    frete: (o.shipping_lines && o.shipping_lines[0]) ? { modalidade: o.shipping_lines[0].title || o.shipping_lines[0].code || null, valor: brl(o.shipping_lines[0].discounted_price != null ? o.shipping_lines[0].discounted_price : o.shipping_lines[0].price) } : null,
    reembolso: totalReemb > 0 ? { valor: brl(totalReemb), data: ultimoReemb, integral: totalReemb >= parseFloat(o.total_price || 0) - 0.01 } : null
  };
});

const notas = [];
if (viaCpf) notas.push('Cadastro achado por CPF, por nome e CEP ou por numero ligado a este cliente: confirme o primeiro nome com o cliente antes de dar detalhes dos pedidos. Nao diga o email nem o telefone completos.');
if (pedidosFormatados.some(p => p.frete)) notas.push('frete.modalidade e a forma de envio escolhida no pedido (ex.: Sedex, PAC, Frete Gratis). O valor do frete muda conforme a cotacao do momento: nunca deduza a modalidade pela diferenca de valor.');
if (pedidosFormatados.some(p => p.reembolso)) notas.push('Ha pedido reembolsado nesta lista: diga a data e o valor do reembolso; para os codigos do estorno e o comprovante, chame consultar_status_pedido com o numero do pedido.');

return [{ json: {
  encontrado: true,
  busca_por_cpf: viaCpf || undefined,
  customer_id: cliente.id,
  cliente_nome: ((cliente.first_name || '') + ' ' + (cliente.last_name || '')).trim(),
  cliente_email: viaCpf ? mascEmail(cliente.email) : cliente.email,
  cliente_telefone: viaCpf ? (cliente.phone ? '***' + String(cliente.phone).slice(-4) : null) : (cliente.phone || null),
  total_pedidos: pedidosFormatados.length,
  pedidos: pedidosFormatados,
  nota_serena: notas.length ? notas.join(' ') : undefined
}}];

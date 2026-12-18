// AppMax · Atualizar pedido, no "Precisa consultar?": decide se chama GET /v1/orders/{id} na AppMax.
// Sem force: no maximo 1 consulta a cada 12 s por pedido (o checkout faz polling) e nada para status final.
const E = $('Montar leitura').first().json;
const L = $input.first().json || {};
const row = L.row || null;
const cfg = L.cfg || {};
if (!row) return [{ json: { id: E.id, row: { id: null }, cfg, path: '', erro: 'pedido nao encontrado' } }];
const FINAL = ['refunded', 'chargeback', 'expired', 'failed'];
const idade = row.consultado_em ? (Date.now() - new Date(row.consultado_em).getTime()) / 1000 : 1e9;
let consultar = true;
if (!E.force) {
  if (FINAL.indexOf(row.status) >= 0) consultar = false;
  if (row.status === 'paid' && row.confirmado_shopify_em) consultar = false;
  if (idade < 12) consultar = false;
}
return [{ json: { id: E.id, row, cfg, env: row.ambiente, method: 'GET', path: consultar && row.appmax_order_id ? '/v1/orders/' + row.appmax_order_id : '', erro: consultar ? '' : 'sem necessidade' } }];

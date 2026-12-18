// AN - AppMax (Provedor), POST /webhook/appmax-estorno { order_id: 'amx_<n>', valor_centavos?, motivo? }
// header x-an-interno = checkout_config.appmax_interno_token. Chamado pelo "AN - Estorno Automatico (Shopify)" quando
// o pedido veio da AppMax. Sem valor (ou valor >= total) = estorno total. Boleto nao estorna pela API (so no painel).
const w = $('Estorno (interno)').first().json || {};
const L = $input.first().json || {};
const cfg = L.cfg || {};
const row = L.row || null;
const b = w.body || {};
const fim = (resposta) => [{ json: { resposta, path: '', erro: resposta.erro || '' } }];
if (!cfg.appmax_interno_token || String((w.headers || {})['x-an-interno'] || '') !== cfg.appmax_interno_token) return fim({ ok: false, erro: 'nao autorizado' });
if (!row) return fim({ ok: false, erro: 'pedido AppMax nao encontrado' });
if (row.metodo === 'boleto') return fim({ ok: false, manual: true, erro: 'boleto da AppMax so estorna pelo painel (pede os dados bancarios do cliente)' });
if (['paid', 'authorized'].indexOf(row.status) < 0) return fim({ ok: false, erro: 'pedido nao esta pago (status ' + row.status + ')' });
const total = Number(row.valor_centavos) || 0;
const v = Math.round(Number(b.valor_centavos) || 0);
const parcial = v > 0 && v < total;
const body = { order_id: Number(row.appmax_order_id), type: parcial ? 'partial' : 'total' };
if (parcial) body.value = v;
return [{ json: { env: row.ambiente, method: 'POST', path: '/v1/orders/refund-request', body, id: row.id, parcial, valor_centavos: parcial ? v : total } }];

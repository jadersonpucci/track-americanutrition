// AN - AppMax (Provedor), GET /webhook/appmax-status?order_id=amx_<n>: mesmo contrato do /pix-inter-status
// ({ order_id, status, paid, order_number }), consumido pelo /pagarme-status (prefixo amx_) e pelo polling do checkout.
const linha = ($input.first().json || {}).row || null;
const id = $('Status: id').first().json.id;
if (!linha) return [{ json: { order_id: id, status: 'not_found', paid: false, order_number: null } }];
const MAP = { paid: 'paid', pending: 'pending', authorized: 'pending', failed: 'failed', expired: 'canceled', canceled: 'canceled', refunded: 'refunded', chargeback: 'chargeback' };
const st = MAP[linha.status] || 'pending';
return [{ json: { order_id: id, status: st, paid: st === 'paid', order_number: linha.shopify_order_name || null, amount_cents: linha.valor_centavos, email: linha.email } }];

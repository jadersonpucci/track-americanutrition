// AN - AppMax (Provedor), no "Preparar" do POST /webhook/checkout-appmax-criar.
// Recebe o MESMO corpo que o checkout manda para /checkout-criar-pedido (o "Roteador" repassa) e monta as 3 chamadas da
// AppMax: cliente -> pedido -> pagamento. So segue se o provedor do metodo estiver em 'appmax' no checkout_config
// (card_provider / pix_provider / boleto_provider); senao devolve motivo e o Roteador segue o caminho de hoje.
// Juros do parcelamento: mesma tabela do Pagar.me (o cliente paga o mesmo valor nos dois gateways).
const w = $('Criar (checkout)').first().json || {};
const h = w.headers || {};
let b = w.body || {};
if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
const cfg = ($('Config').first().json || {}).cfg || {};
const d = (s) => String(s || '').replace(/[^0-9]/g, '');
const sai = (motivo, extra) => [{ json: Object.assign({ seguir: false, motivo, erro: motivo, env: 'sandbox', path: '' }, extra || {}) }];

if (!cfg.appmax_interno_token || String(h['x-an-interno'] || '') !== cfg.appmax_interno_token) return sai('nao autorizado');
const pm = String(b.payment_method || '');
const prov = pm === 'credit_card' ? cfg.card_provider : pm === 'pix' ? cfg.pix_provider : pm === 'boleto' ? cfg.boleto_provider : '';
if (prov !== 'appmax' && !b._forcar_appmax) return sai('appmax desligado para ' + (pm || 'metodo vazio'));
const env = cfg.appmax_env === 'producao' ? 'producao' : 'sandbox';

const c = b.customer || {};
const s = b.shipping || {};
const doc = d(c.document);
const nome = String(c.name || '').trim().replace(/\s+/g, ' ');
const partes = nome.split(' ');
const first = partes.shift() || 'Cliente';
const last = partes.join(' ') || first;
const fone = (d(c.ddd) + d(c.phone)).replace(/^55(?=\d{10,11}$)/, '').slice(-11);
const ip = String(b.appmax_ip || b._client_ip || '').split(',')[0].trim();
if (!c.email || !doc || fone.length < 10) return sai('dados do cliente incompletos', { tecnico: true });
if (!ip) return sai('sem ip do comprador', { tecnico: true });
if (pm === 'credit_card' && !b.appmax_card_token) return sai('sem token de cartao da AppMax', { tecnico: true });

const produtos = (Array.isArray(b.items) ? b.items : []).map((it) => ({
  sku: String(it.code || 'ITEM').slice(0, 60), name: String(it.description || 'Produto').slice(0, 120),
  quantity: Math.max(1, parseInt(it.quantity || 1) || 1), unit_value: Math.max(0, Math.round(Number(it.amount) || 0)), type: 'physical'
}));
if (!produtos.length) return sai('sem itens', { tecnico: true });
const fr = b.freight || {};
const frete = Math.max(0, Math.round(Number(fr.price_cents) || 0));

const TAXAS = { A: { 4: 6.81, 5: 7.8, 6: 8.79, 7: 9.93, 8: 10.92, 9: 11.91, 10: 12.9, 11: 13.89, 12: 14.88 }, B: { 4: 9.55, 5: 10.54, 6: 11.53, 7: 12.52, 8: 13.51, 9: 14.5, 10: 15.49, 11: 16.48, 12: 17.47 } };
const parcelas = pm === 'credit_card' ? Math.min(12, Math.max(1, parseInt(b.installments || 1) || 1)) : 1;
const brand = String(b.brand || '').toLowerCase();
const grupo = (brand === 'amex' || brand === 'elo' || brand === 'hipercard') ? 'B' : 'A';
let juros = 0;
const baseItens = produtos.reduce((a, p) => a + p.unit_value * p.quantity, 0) + frete;
if (pm === 'credit_card' && parcelas >= 4) {
  const taxa = TAXAS[grupo][parcelas];
  if (taxa) juros = Math.max(0, Math.round(baseItens / (1 - taxa / 100)) - baseItens);
}
if (juros > 0) produtos.push({ sku: 'JUROS', name: 'Juros de parcelamento (' + parcelas + 'x)', quantity: 1, unit_value: juros, type: 'digital' });
const total = baseItens + juros;

const cliente = { first_name: first.slice(0, 60), last_name: last.slice(0, 80), email: String(c.email).trim().toLowerCase(), phone: fone, ip: ip.slice(0, 45), document_number: doc,
  address: { postcode: d(s.zip), street: String(s.street || '').slice(0, 120), number: String(s.number || 'S/N').slice(0, 20), complement: String(s.complement || '').slice(0, 80),
    district: String(s.neighborhood || '').slice(0, 80), city: String(s.city || '').slice(0, 80), state: String(s.state || '').toUpperCase().slice(0, 2) },
  products: produtos.map((p) => ({ sku: p.sku, name: p.name, quantity: p.quantity, unit_value: p.unit_value, type: p.type })) };
const utm = {};
['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach((k) => { if (b[k]) utm[k] = String(b[k]).slice(0, 100); });
if (Object.keys(utm).length) cliente.tracking = utm;

// checkout sem dados de cartao (nunca guardar token)
const guardar = Object.assign({}, b);
delete guardar.appmax_card_token; delete guardar.card_token; delete guardar.card; delete guardar.cvv;

const validadeMin = Math.max(15, parseInt(cfg.appmax_pix_validade_min || '1440') || 1440);
const exp = new Date(Date.now() + validadeMin * 60000 - 3 * 3600000).toISOString().replace('T', ' ').slice(0, 19); // America/Sao_Paulo (UTC-3)

return [{ json: {
  seguir: true, env, metodo: pm, parcelas, juros, total, frete, doc, nome, order_ref: String(b.order_ref || ''), email: cliente.email,
  pedido: { products: produtos, shipping_value: frete },
  pagamento: pm === 'credit_card'
    ? { path: '/v1/payments/credit-card', credit_card: { token: String(b.appmax_card_token), holder_document_number: doc, holder_name: String(b.card_holder_name || nome).slice(0, 60), installments: parcelas, soft_descriptor: 'AMERICANUTRI' } }
    : pm === 'pix' ? { path: '/v1/payments/pix', pix: { document_number: doc, expiration_date: exp } }
    : { path: '/v1/payments/boleto', boleto: { document_number: doc } },
  checkout: guardar,
  // chamada 1: cliente
  method: 'POST', path: '/v1/customers', body: cliente
} }];

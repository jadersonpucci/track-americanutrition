// AppMax · Atualizar pedido, no "Criar pedido (order.paid)". So roda depois da trava (update ... where
// confirmado_shopify_em is null returning id): sem id devolvido, outro processo ja confirmou e nada e enviado.
// Reaproveita o "Pagar.me — Confirmacao Pago -> Shopify" (/webhook/pagarme-pago) mandando um order.paid no mesmo
// formato do Pagar.me, igual ao provedor do Inter. metadata.gateway = 'AppMax' vira o note_attribute Gateway.
const claimed = ($input.first().json || {}).id;
const A = $('Aplicar').first().json || {};
const P = $('Precisa consultar?').first().json || {};
const row = A.row || {};
const cfg = P.cfg || {};
const lit = (v) => v == null || v === '' ? 'null' : "'" + String(v).replace(/'/g, "''") + "'";
if (!claimed) return [{ json: { ja_confirmado: true, finSql: 'select 1' } }];

let b = row.checkout || {};
if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
const d = (s) => String(s || '').replace(/[^0-9]/g, '');
const c = b.customer || {};
const items = (Array.isArray(b.items) ? b.items : []).map((it) => ({ code: String(it.code), description: String(it.description || ''), quantity: parseInt(it.quantity || 1) || 1, amount: Math.round(Number(it.amount) || 0) }));
const fr = b.freight || {};
const freteCents = Number(fr.price_cents) > 0 ? Math.round(Number(fr.price_cents)) : 0;
if (freteCents > 0) items.push({ code: 'FRETE', description: 'Frete - ' + (fr.label || ''), quantity: 1, amount: freteCents });
const juros = Number(row.juros_centavos) || 0;
if (juros > 0) items.push({ code: 'JUROS', description: 'Juros de parcelamento (' + row.parcelas + 'x)', quantity: 1, amount: juros });
const total = Number(row.valor_centavos) || items.reduce((a, it) => a + it.amount * it.quantity, 0);
const doc = d(c.document || row.documento);
const pm = row.metodo === 'credit_card' ? 'credit_card' : row.metodo;
const lastTx = { transaction_type: pm, status: 'paid' };
if (pm === 'credit_card') lastTx.installments = Number(row.parcelas) || 1;
if (pm === 'boleto') lastTx.line = row.boleto_linha || '';
const payload = { type: 'order.paid', data: {
  id: row.id, code: row.order_ref || '', status: 'paid', amount: total, currency: 'BRL',
  customer: { name: c.name || '', email: c.email || row.email || '', document: doc, document_type: doc.length === 14 ? 'cnpj' : 'cpf', type: doc.length === 14 ? 'company' : 'individual',
    phones: { mobile_phone: { country_code: '55', area_code: d(c.ddd), number: d(c.phone) } } },
  items,
  charges: [{ id: row.id, amount: total, status: 'paid', payment_method: pm, paid_at: row.pago_em || new Date().toISOString(), last_transaction: lastTx }],
  metadata: {
    shipping: JSON.stringify(b.shipping || {}), freight: JSON.stringify(fr), shopify_items: JSON.stringify(b.shopify_items || []),
    customer_name: c.name || '', customer_email: c.email || '', juros_cents: String(juros), installments: String(Number(row.parcelas) || 1),
    card_brand: String(row.cartao_bandeira || b.brand || ''), ref: String(b.ref || ''),
    payment_method: pm, gateway: 'AppMax', appmax_order_id: String(row.appmax_order_id || ''), appmax_ambiente: String(row.ambiente || '')
  }
} };
if (doc.length === 14) payload.data.metadata.pessoa_juridica = 'sim';
try {
  const ex = b._metadata_extra;
  if (ex && typeof ex === 'object') {
    const PROT = ['payment_method', 'gateway', 'appmax_order_id', 'appmax_ambiente'];
    for (const k of Object.keys(ex)) { if (PROT.indexOf(k) < 0 && ex[k] != null) payload.data.metadata[k] = typeof ex[k] === 'string' ? ex[k] : JSON.stringify(ex[k]); }
  }
} catch (eMx) {}

// Sandbox nunca cria pedido de verdade na Shopify: so registra o que seria enviado.
let erro = '';
const sandbox = row.ambiente !== 'producao';
if (!sandbox) {
  try { await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/pagarme-pago', json: true, timeout: 30000, body: payload }); }
  catch (e) { erro = String(e && e.message || e).slice(0, 300); }
}

// Financeiro: venda bruta na conta AppMax (+ taxa estimada, se configurada em appmax_taxa_*).
const EMP = "'6b2e7c1a-0f4d-4a1e-9c3b-2d5e8f7a9b10'";
const conta = cfg.appmax_fin_conta, cli = cfg.appmax_fin_cliente, forn = cfg.appmax_fin_fornecedor;
const sqls = ['update appmax_pedidos set resposta = coalesce(resposta, \'{}\'::jsonb) || ' + lit(JSON.stringify({ pedido_enviado: !sandbox, erro_pedido: erro || null, payload_sandbox: sandbox ? payload : null })) + '::jsonb where id = ' + lit(row.id)];
if (!sandbox && conta && cli) {
  const dia = String(row.pago_em || new Date().toISOString()).slice(0, 10);
  const rotulo = pm === 'credit_card' ? 'cartão ' + (Number(row.parcelas) || 1) + 'x' : pm;
  const v = (total / 100).toFixed(2);
  const bx = (val) => "jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'data', " + lit(dia) + ", 'valor', " + val + ", 'conta_id', " + lit(conta) + ", 'juros', 0, 'multa', 0, 'desconto', 0))";
  const cols = '(empresa_id, tipo, descricao, valor, vencimento, competencia, categoria_id, contato_id, conta_id, forma_pagamento, status, baixas, referencia, origem, origem_ref, rateio_centros)';
  const centro = "'[{\"percent\":100,\"centro_id\":\"3e202c13-5fd6-4781-944f-3a796e567962\"}]'::jsonb";
  sqls.push('insert into lancamentos ' + cols + ' values (' + [EMP, "'receber'", lit('Venda AppMax · ' + rotulo + ' · ' + (row.order_ref || row.id)), v, lit(dia), 'date_trunc(\'month\', ' + lit(dia) + '::date)::date', "'8e84ca07-6cb4-42d3-8abf-7b7c9913aa38'", lit(cli), lit(conta), lit(pm === 'credit_card' ? 'cartao' : pm), "'aberto'", bx(v), lit(row.id), "'appmax'", lit('amx:' + row.id + ':rec'), centro].join(', ') + ') on conflict (empresa_id, origem, origem_ref) where origem_ref is not null do nothing');
  const pct = Number(String(pm === 'credit_card' ? cfg.appmax_taxa_cartao_pct : pm === 'pix' ? cfg.appmax_taxa_pix_pct : '').replace(',', '.')) || 0;
  const fixa = Number(String(pm === 'credit_card' ? cfg.appmax_taxa_cartao_fixa : pm === 'boleto' ? cfg.appmax_taxa_boleto_fixa : '').replace(',', '.')) || 0;
  const taxa = Math.round(total * pct / 100 + fixa * 100) / 100;
  if (taxa > 0 && forn) {
    sqls.push('insert into lancamentos ' + cols + ' values (' + [EMP, "'pagar'", lit('Taxa AppMax · ' + rotulo + ' · ' + (row.order_ref || row.id) + ' (estimada)'), taxa.toFixed(2), lit(dia), 'date_trunc(\'month\', ' + lit(dia) + '::date)::date', "'9b6549f6-4e4b-460e-937a-a3e8ad83b0e0'", lit(forn), lit(conta), "'outro'", "'aberto'", bx(taxa.toFixed(2)), lit(row.id), "'appmax'", lit('amx:' + row.id + ':taxa'), centro].join(', ') + ') on conflict (empresa_id, origem, origem_ref) where origem_ref is not null do nothing');
  }
}
return [{ json: { confirmado_agora: true, sandbox, erro, finSql: sqls.join(';\n') } }];

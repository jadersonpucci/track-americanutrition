// AppMax · Atualizar pedido, no "Decidir": depois de gravar o status, decide (1) se cria o pedido na Shopify
// (pago e ainda nao confirmado: a trava e o update ... where confirmado_shopify_em is null do passo seguinte),
// (2) o lancamento de estorno/chargeback no financeiro e (3) o alerta no Telegram.
const A = $('Aplicar').first().json || {};
const P = $('Precisa consultar?').first().json || {};
const row = A.row || {};
const cfg = P.cfg || {};
const lit = (v) => v == null || v === '' ? 'null' : "'" + String(v).replace(/'/g, "''") + "'";
const EMP = "'6b2e7c1a-0f4d-4a1e-9c3b-2d5e8f7a9b10'";
const conta = cfg.appmax_fin_conta, forn = cfg.appmax_fin_fornecedor;
const confirmar = !!row.id && A.novo === 'paid' && !row.confirmado_shopify_em;
let finSql = 'select 1';
const virouEstorno = (A.novo === 'refunded' || A.novo === 'chargeback') && A.antes !== A.novo && row.pago_em && row.ambiente === 'producao';
if (virouEstorno && conta && forn) {
  const v = (Number(row.valor_centavos) / 100).toFixed(2);
  const rot = A.novo === 'chargeback' ? 'Chargeback' : 'Estorno';
  const bx = "jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'data', current_date, 'valor', " + v + ", 'conta_id', " + lit(conta) + ", 'juros', 0, 'multa', 0, 'desconto', 0))";
  finSql = 'insert into lancamentos (empresa_id, tipo, descricao, valor, vencimento, competencia, categoria_id, contato_id, conta_id, forma_pagamento, status, baixas, referencia, origem, origem_ref) values ('
    + [EMP, "'pagar'", lit(rot + ' AppMax · ' + (row.shopify_order_name || row.id)), v, 'current_date', "date_trunc('month', current_date)::date", "'613fbd95-0991-48aa-8af7-7a28367f85ab'", lit(forn), lit(conta), "'outro'", "'aberto'", bx, lit(row.id), "'appmax'", lit('amx:' + row.id + ':' + A.novo)].join(', ')
    + ') on conflict (empresa_id, origem, origem_ref) where origem_ref is not null do nothing';
}
let alerta = null;
if (A.alerta === 'recusa_risco') alerta = '⚠️ <b>AppMax</b>: o antifraude RECUSOU um cartão que já tinha passado no banco.\nPedido ' + row.id + ' · R$ ' + (Number(row.valor_centavos) / 100).toFixed(2) + (row.ambiente !== 'producao' ? ' (SANDBOX)' : '') + '\nO cliente viu a tela de sucesso, mas o pedido NÃO foi criado na Shopify. Falar com o cliente: ' + (row.email || '');
if (A.alerta === 'chargeback') alerta = '🚨 <b>AppMax</b>: chargeback no pedido ' + (row.shopify_order_name || row.id) + ' · R$ ' + (Number(row.valor_centavos) / 100).toFixed(2) + (row.ambiente !== 'producao' ? ' (SANDBOX)' : '');
return [{ json: { id: row.id, confirmar, finSql, alerta, temAlerta: !!alerta, novo: A.novo } }];

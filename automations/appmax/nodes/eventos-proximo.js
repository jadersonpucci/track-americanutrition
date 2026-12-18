// AN - AppMax (Provedor), no "Eventos: proximo passo": so reconsulta pedidos que existem em appmax_pedidos e eventos
// novos (reenvio duplicado nao devolve linha no insert). Estorno parcial valido vira lancamento no financeiro.
const V = $('Eventos: validar').first().json || {};
const g = $input.first().json || {};
const pedido = g.pedido || null;
const lit = (v) => v == null || v === '' ? 'null' : "'" + String(v).replace(/'/g, "''") + "'";
let finSql = 'select 1';
if (pedido && V.parcial && V.assinaturaOk === true && Number(V.valor) > 0) {
  const v = Number(String(V.valor).replace(',', '.'));
  const valor = (v > 1000 && Number.isInteger(v) ? v / 100 : v).toFixed(2); // webhook manda reais; centavos por garantia
  finSql = "insert into lancamentos (empresa_id, tipo, descricao, valor, vencimento, competencia, categoria_id, contato_id, conta_id, forma_pagamento, status, baixas, referencia, origem, origem_ref) "
    + "select '6b2e7c1a-0f4d-4a1e-9c3b-2d5e8f7a9b10', 'pagar', 'Estorno parcial AppMax · ' || coalesce(p.shopify_order_name, p.id), " + valor + ", current_date, date_trunc('month', current_date)::date, '613fbd95-0991-48aa-8af7-7a28367f85ab', "
    + "(select valor::uuid from checkout_config where chave = 'appmax_fin_fornecedor'), (select valor::uuid from checkout_config where chave = 'appmax_fin_conta'), 'outro', 'aberto', "
    + "jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'data', current_date, 'valor', " + valor + ", 'conta_id', (select valor from checkout_config where chave = 'appmax_fin_conta'), 'juros', 0, 'multa', 0, 'desconto', 0)), p.id, 'appmax', 'amx:' || p.id || ':parcial:' || " + lit(String(g.id)) + " "
    + "from appmax_pedidos p where p.id = " + lit(pedido) + " and p.ambiente = 'producao' on conflict (empresa_id, origem, origem_ref) where origem_ref is not null do nothing";
}
return [{ json: { id: pedido, force: true, origem: 'evento ' + V.ev, reconsultar: !!(g.id && pedido), finSql } }];

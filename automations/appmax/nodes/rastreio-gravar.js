// AN - AppMax (Provedor), no "Rastreio: gravar": guarda o pedido da Shopify e marca o rastreio enviado.
const lit = (v) => v == null || v === '' ? 'null' : "'" + String(v).replace(/'/g, "''") + "'";
const sqls = [];
for (const it of $input.all()) {
  const r = it.json || {};
  const P = r._in || {};
  if (!P.id) continue;
  const sets = ['atualizado_em = now()'];
  if (P.shopify_order_name) sets.push('shopify_order_name = coalesce(shopify_order_name, ' + lit(P.shopify_order_name) + ')', 'shopify_order_id = coalesce(shopify_order_id, ' + lit(P.shopify_order_id) + ')');
  if (P.codigo && r.ok) sets.push('rastreio_codigo = ' + lit(P.codigo), 'rastreio_enviado_em = now()');
  if (P.codigo && !r.ok && !r.pulado) sets.push("resposta = coalesce(resposta, '{}'::jsonb) || " + lit(JSON.stringify({ rastreio_erro: r.erro, rastreio_tentado_em: new Date().toISOString() })) + '::jsonb');
  sqls.push('update appmax_pedidos set ' + sets.join(', ') + ' where id = ' + lit(P.id));
}
return [{ json: { sql: sqls.length ? sqls.join(';\n') : 'select 1' } }];

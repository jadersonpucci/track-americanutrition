// AN - AppMax (Provedor), no "Estorno: resposta". A AppMax so ACEITA a solicitacao; a confirmacao chega pelo evento
// OrderRefund / OrderPartialRefund (ou pela reconsulta do cron), que atualiza o status e o financeiro.
const r = $input.first().json || {};
const P = r._in || {};
if (P.resposta) return [{ json: { resposta: P.resposta, sql: 'select 1' } }];
const lit = (v) => v == null || v === '' ? 'null' : "'" + String(v).replace(/'/g, "''") + "'";
const ok = !!r.ok;
const nota = { estorno_solicitado_em: new Date().toISOString(), estorno_valor_centavos: P.valor_centavos, estorno_parcial: P.parcial, estorno_ok: ok, estorno_erro: r.erro || null };
return [{ json: { resposta: { ok, status: ok ? 'solicitado' : 'erro', order_id: P.id, valor_centavos: P.valor_centavos, parcial: P.parcial, erro: r.erro || null, detalhe: r.erros || null },
  sql: 'update appmax_pedidos set resposta = coalesce(resposta, \'{}\'::jsonb) || ' + lit(JSON.stringify(nota)) + '::jsonb, atualizado_em = now() where id = ' + lit(P.id) } }];

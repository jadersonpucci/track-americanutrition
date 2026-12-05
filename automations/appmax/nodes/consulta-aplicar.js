// AppMax · Atualizar pedido (sub-workflow), no "Aplicar": recebe o GET /v1/orders/{id} normalizado (r._in = linha de
// appmax_pedidos) e decide o novo status. Usado pelo /appmax-status (polling do checkout), pelos eventos da AppMax e
// pelo cron de conferencia, entao o pagamento confirma mesmo se um webhook se perder.
const r = $input.first().json || {};
const inn = r._in || {};
const row = inn.row || {};
const lit = (v) => v == null || v === '' ? 'null' : "'" + String(v).replace(/'/g, "''") + "'";
if (!row.id) return [{ json: { ok: false, erro: 'sem pedido', sql: 'select 1', row } }];
if (r.pulado) return [{ json: { ok: true, pulado: true, sql: 'select 1', row, novo: row.status, antes: row.status, mudou: false, st: row.status_appmax, alerta: null } }];
if (!r.ok) return [{ json: { ok: false, erro: r.erro, sql: 'update appmax_pedidos set consultado_em = now() where id = ' + lit(row.id), row, novo: row.status, antes: row.status, mudou: false, alerta: null } }];
const data = r.data || {};
const o = data.order || {};
const pay = data.payment || {};
const ref = data.refund || {};
const st = String(o.status || '').toLowerCase();
const MAPA = { aprovado: 'paid', integrado: 'paid', pendente_integracao: 'paid', pendente_integracao_em_analise: 'paid', autorizado: 'authorized', pendente: 'pending',
  cancelado: row.metodo === 'pix' ? 'expired' : 'failed', recusado_por_risco: 'failed', estornado: 'refunded',
  chargeback_em_tratativa: 'chargeback', chargeback_em_disputa: 'chargeback', chargeback_perdido: 'chargeback', chargeback_vencido: 'paid' };
let novo = MAPA[st] || row.status;
if (novo === 'paid' && ref.refunded_at) novo = 'refunded';
const antes = row.status;
const mudou = novo !== antes;
const card = pay.card || {};
const sets = ['status = ' + lit(novo), 'status_appmax = ' + lit(st), 'consultado_em = now()', 'atualizado_em = now()'];
if (novo === 'paid') sets.push("pago_em = coalesce(pago_em, " + (pay.paid_at ? lit(pay.paid_at) + "::timestamp at time zone 'America/Sao_Paulo'" : 'now()') + ')');
if (card.brand) sets.push('cartao_bandeira = ' + lit(card.brand));
if (card.number) sets.push('cartao_final = ' + lit(String(card.number).replace(/\D/g, '').slice(-4)));
if (st === 'recusado_por_risco') sets.push("motivo_recusa = 'recusado pelo antifraude da AppMax'");
return [{ json: { ok: true, sql: 'update appmax_pedidos set ' + sets.join(', ') + ' where id = ' + lit(row.id), row, novo, antes, mudou, st,
  alerta: (st === 'recusado_por_risco' && antes !== 'failed') ? 'recusa_risco' : (novo === 'chargeback' && antes !== 'chargeback') ? 'chargeback' : null } }];

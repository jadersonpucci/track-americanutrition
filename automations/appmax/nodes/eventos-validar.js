// AN - AppMax (Provedor), POST /webhook/appmax-eventos (cadastrar no painel da AppMax: API -> Webhooks, com secret).
// Nada no corpo e confiavel: o evento so dispara a reconsulta do pedido (GET /v1/orders/{id}) no "AppMax · Atualizar
// pedido". A assinatura (HMAC-SHA256 do corpo cru com appmax_webhook_secret, header Signature) e conferida e gravada;
// o estorno PARCIAL (que nao muda o status do pedido) so entra no financeiro com assinatura valida.
const crypto = require('crypto');
const it = $('Eventos (AppMax)').first();
const w = it.json || {};
const cfg = ($('Eventos: config').first().json || {}).cfg || {};
let raw = '';
try { const buf = await this.helpers.getBinaryDataBuffer(0, 'data'); raw = buf.toString('utf8'); } catch (e) { raw = ''; }
let body = w.body || {};
if (raw) { try { body = JSON.parse(raw); } catch (e) {} }
if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
const sig = String((w.headers || {})['signature'] || '').trim().toLowerCase();
const secret = String(cfg.appmax_webhook_secret || '');
let assinaturaOk = null;
if (secret && raw) {
  const calc = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  assinaturaOk = sig.length === calc.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(calc));
}
const ev = String(body.event || '');
const data = body.data || {};
const oid = Number(data.id || data.order_id || (data.order && data.order.id) || 0) || null;
const valor = data.refund_value || data.value || data.total || null;
const chave = (ev + ':' + (oid || '') + ':' + (data.status || '') + ':' + (ev === 'OrderPartialRefund' ? String(valor || '') : '')).slice(0, 200);
const lit = (v) => v == null || v === '' ? 'null' : "'" + String(v).replace(/'/g, "''") + "'";
const q = 'insert into appmax_eventos (evento, appmax_order_id, chave, assinatura_ok, payload) values (' + [lit(ev), oid || 'null', lit(chave), assinaturaOk === null ? 'null' : String(assinaturaOk), lit(JSON.stringify(body)) + '::jsonb'].join(', ')
  + ') on conflict (chave) do nothing returning id, appmax_order_id, (select id from appmax_pedidos where appmax_order_id = ' + (oid || 0) + ' limit 1) as pedido';
return [{ json: { query: q, ev, oid, assinaturaOk, secretConfigurado: !!secret, parcial: ev === 'OrderPartialRefund', valor } }];

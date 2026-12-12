// AN - AppMax (Provedor), no "Formatar": traduz a resposta do pagamento para o MESMO formato que o
// "Formatar Resposta" do Pagar.me devolve ao checkout (order_id, status, pix_qr_code, boleto_url...) e monta o
// insert em appmax_pedidos. order_id volta como 'amx_<id>' (o /pagarme-status roteia por esse prefixo, como faz com inter_).
// recusado=true: o banco/antifraude recusou o cartao (o Roteador NAO tenta outro gateway).
// tecnico=true: falha de integracao (o Roteador cai no caminho de hoje: Pagar.me / Inter).
const r = $input.first().json || {};
const P = r._in || {};
const lit = (v) => v == null || v === '' ? 'null' : "'" + String(v).replace(/'/g, "''") + "'";
const j = (v) => "'" + JSON.stringify(v == null ? {} : v).replace(/'/g, "''") + "'::jsonb";
if (!P.seguir && !P.appmax_order_id) {
  return [{ json: { resposta: { via_appmax: false, tecnico: !!P.tecnico || P.motivo !== undefined, motivo: String(P.erro || P.motivo || 'falha').slice(0, 200) }, sql: 'select 1' } }];
}
const data = r.data || {};
const ord = data.order || {};
const pay = data.payment || {};
const bol = data.boleto || {};
const pix = data.pix || {};
const stAppmax = String(ord.status || '').toLowerCase();
const PAGO = ['aprovado', 'integrado', 'pendente_integracao', 'pendente_integracao_em_analise'];
const msg = String(r.erro || '');
let status = 'pending', recusado = false, tecnico = false;
if (P.metodo === 'credit_card') {
  if (r.ok && PAGO.indexOf(stAppmax) >= 0) status = 'paid';
  // 'autorizado' = aprovado pelo banco, em analise antifraude. O checkout so aceita 'paid' no cartao (nao faz polling),
  // entao a tela de sucesso aparece ja aqui; o pedido na Shopify so nasce quando a AppMax confirma (aprovado), e uma
  // recusa do antifraude depois disso vira alerta no Telegram para a equipe falar com o cliente.
  else if (r.ok && stAppmax === 'autorizado') status = 'paid';
  else if (r.ok && (stAppmax === 'pendente' || !stAppmax)) status = 'pending';
  else if (/not authorized|nao autorizado|não autorizado|recusad|declin/i.test(msg) || ['cancelado', 'recusado_por_risco'].indexOf(stAppmax) >= 0) { status = 'failed'; recusado = true; }
  else { status = 'failed'; tecnico = true; }
} else if (!r.ok) { status = 'failed'; tecnico = true; }

const emv = pay.pix_emv || pix.emv_code || pix.qr_code || null;
const png = pay.pix_qrcode || pix.qr_code_base64 || null;
const expira = pay.pix_expiration_date || pix.expires_at || null;
const linha = bol.digitable_line || pay.digitable_line || null;
const pdf = bol.pdf_url || pay.pdf_url || null;
const venc = bol.due_date || pay.due_date || null;
if (P.metodo === 'pix' && r.ok && !emv) tecnico = true;
if (P.metodo === 'boleto' && r.ok && !linha) tecnico = true;
const id = 'amx_' + P.appmax_order_id;
const gm = recusado ? 'Pagamento não autorizado. Confira os dados ou tente outro cartão.' : (tecnico ? 'Não foi possível processar agora.' : null);
const resposta = {
  via_appmax: !tecnico, recusado, tecnico, motivo: tecnico ? msg.slice(0, 200) : null,
  order_id: id, status, payment_method: P.metodo,
  pix_qr_code: emv, pix_qr_code_url: png ? (String(png).indexOf('data:') === 0 ? png : 'data:image/png;base64,' + png) : null, pix_expires_at: expira,
  boleto_url: pdf, boleto_pdf: pdf, boleto_line: linha, boleto_barcode: null, boleto_due_at: venc,
  acquirer_message: recusado ? msg.slice(0, 200) : null, acquirer_return_code: null, gateway_message: gm, tx_status: stAppmax || null,
  installments: P.parcelas, amount_cents: P.total
};
const sql = 'insert into appmax_pedidos (id, appmax_order_id, appmax_customer_id, ambiente, metodo, status, status_appmax, valor_centavos, juros_centavos, parcelas, order_ref, email, documento, pix_emv, pix_expira_em, boleto_linha, boleto_pdf, boleto_vencimento, checkout, resposta, motivo_recusa, pago_em) values ('
  + [lit(id), Number(P.appmax_order_id) || 'null', Number(P.customer_id) || 'null', lit(P.env), lit(P.metodo), lit(tecnico ? 'failed' : (stAppmax === 'autorizado' ? 'authorized' : status)), lit(stAppmax), Number(P.total) || 0, Number(P.juros) || 0, Number(P.parcelas) || 1,
     lit(P.order_ref), lit(P.email), lit(P.doc), lit(emv), expira ? lit(expira) + "::timestamp at time zone 'America/Sao_Paulo'" : 'null', lit(linha), lit(pdf), venc ? lit(String(venc).slice(0, 10)) + '::date' : 'null',
     j(P.checkout), j({ status: r.status, data: r.data, erro: r.erro, erros: r.erros }), lit(recusado || tecnico ? msg.slice(0, 300) : null), PAGO.indexOf(stAppmax) >= 0 ? 'now()' : 'null'].join(', ')
  + ') on conflict (id) do update set status = excluded.status, status_appmax = excluded.status_appmax, resposta = excluded.resposta, atualizado_em = now()';
return [{ json: { resposta, sql, pago: PAGO.indexOf(stAppmax) >= 0, id } }];

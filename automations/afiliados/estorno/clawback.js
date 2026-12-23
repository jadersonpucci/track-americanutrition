// [Afiliados - Clawback Estorno] no "Processar Clawback" (refunds/create da Shopify -> POST /webhook/aff-clawback).
// Estorno total (>= 95% dos produtos) cancela as comissoes do pedido (nivel 1 e 2); parcial reduz na proporcao.
// 23/12/2026: comissao JA PAGA vira debito (afiliado_debitos) e e abatida sozinha das proximas comissoes
// (af_aplicar_debitos -> afiliado_conversoes.desconto), como diz o termo (clausula 4.3). A comissao paga nao tem o
// valor alterado (o pagamento aconteceu). Se a comissao estornada ainda nao paga carregava desconto de debito, esse
// desconto volta para o debito e vai para a proxima. A chave vira marcador no repositorio.
const root = $input.first().json;
const body = root.body || root;
const refundId = body.id, orderId = body.order_id;
if (!refundId || !orderId) { return []; }
const sd = $getWorkflowStaticData('global');
sd.refunds = sd.refunds || {};
if (sd.refunds[refundId]) { return []; }
sd.refunds[refundId] = new Date().toISOString();

const SB = 'https://supabase.americanutrition.com/rest/v1/';
const KEY = '<<SUPABASE_SERVICE_KEY>>';
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
const get = (p) => this.helpers.httpRequest({ method: 'GET', url: SB + p, headers: H, json: true });
const patch = (p, b) => this.helpers.httpRequest({ method: 'PATCH', url: SB + p, headers: Object.assign({ Prefer: 'return=minimal' }, H), body: b, json: true });
const post = (p, b) => this.helpers.httpRequest({ method: 'POST', url: SB + p, headers: Object.assign({ Prefer: 'return=minimal' }, H), body: b, json: true });
const rpc = (n, b) => this.helpers.httpRequest({ method: 'POST', url: SB + 'rpc/' + n, headers: H, body: b, json: true });
const r2 = (v) => Math.round(Number(v || 0) * 100) / 100;

const convs = await get('afiliado_conversoes?order_id=eq.' + encodeURIComponent(String(orderId)) + '&status=in.(pending,approved,paid)&select=id,afiliado_id,nivel,comissao_valor,desconto,desconto_motivo,order_value,order_number,status,origem');
if (!convs || !convs.length) { return []; }

// valor reembolsado de PRODUTOS (sem frete)
let reemb = 0;
const rlis = Array.isArray(body.refund_line_items) ? body.refund_line_items : [];
for (const r of rlis) {
  const v = Number(r && r.subtotal);
  if (isFinite(v) && v > 0) { reemb += v; }
  else { const li = (r && r.line_item) || {}; reemb += (Number(li.price) || 0) * (Number(r && r.quantity) || 0); }
}
if (reemb <= 0) {
  const txs = Array.isArray(body.transactions) ? body.transactions : [];
  for (const t of txs) { if (t && t.kind === 'refund') { reemb += Number(t.amount) || 0; } }
}
if (reemb <= 0) { return []; }

const n1 = convs.find(c => Number(c.nivel) === 1) || convs[0];
const base = Number(n1.order_value) || 0;
const pct = base > 0 ? Math.min(1, reemb / base) : 1;
const total = pct >= 0.95;
const fmtBR = (v) => Number(v || 0).toFixed(2).replace('.', ',');
const NL = String.fromCharCode(10);
const ped = n1.order_number ? ('#' + String(n1.order_number).replace(/^#/, '')) : String(orderId);
const doDebito = (m) => /j[aá] paga/i.test(String(m || ''));
const linhas = [];
const afIds = [];
let debitado = 0;
const novoDebito = async (c, valor, motivo) => {
  valor = r2(valor); if (valor <= 0) return;
  await post('afiliado_debitos', { afiliado_id: c.afiliado_id, order_id: String(orderId), order_number: String(n1.order_number || ''), conversao_id: Number(c.id), valor, saldo: valor, motivo });
  debitado = r2(debitado + valor);
};
for (const c of convs) {
  let nomeAf = String(c.afiliado_id);
  try { const afArr = await get('afiliados?id=eq.' + encodeURIComponent(String(c.afiliado_id)) + '&select=nome&limit=1'); if (afArr && afArr[0] && afArr[0].nome) nomeAf = afArr[0].nome; } catch (e) {}
  const com = Number(c.comissao_valor) || 0, dsc = Number(c.desconto) || 0;
  const motivo = 'Estorno do pedido ' + ped + ' (comissão já paga)';
  if (c.status === 'paid') {
    const devido = total ? com - dsc : com * pct;
    if (total) await patch('afiliado_conversoes?id=eq.' + Number(c.id), { status: 'cancelled' });
    await novoDebito(c, devido, motivo);
    linhas.push('\u2022 ' + nomeAf + ' (n\u00edvel ' + c.nivel + '): comiss\u00e3o J\u00c1 PAGA de R$ ' + fmtBR(com) + (total ? ' \u2192 CANCELADA' : '') + ' \u2192 d\u00e9bito de R$ ' + fmtBR(devido));
  } else if (total) {
    await patch('afiliado_conversoes?id=eq.' + Number(c.id), { status: 'cancelled' });
    if (dsc > 0 && doDebito(c.desconto_motivo)) await novoDebito(c, dsc, c.desconto_motivo);
    linhas.push('\u2022 ' + nomeAf + ' (n\u00edvel ' + c.nivel + '): R$ ' + fmtBR(com) + ' \u2192 CANCELADA');
  } else {
    const nova = r2(com * (1 - pct));
    const b = { comissao_valor: nova };
    if (dsc > nova) { b.desconto = nova; if (doDebito(c.desconto_motivo)) await novoDebito(c, dsc - nova, c.desconto_motivo); }
    await patch('afiliado_conversoes?id=eq.' + Number(c.id), b);
    linhas.push('\u2022 ' + nomeAf + ' (n\u00edvel ' + c.nivel + '): R$ ' + fmtBR(com) + ' \u2192 R$ ' + fmtBR(nova));
  }
  if (afIds.indexOf(c.afiliado_id) < 0) afIds.push(c.afiliado_id);
}
for (const id of afIds) {
  try { await rpc('af_aplicar_debitos', { p_afiliado_id: id }); } catch (e) {}
  try { await rpc('recalc_saldos', { p_afiliado_id: id }); } catch (e) {}
}
let txt = '\ud83e\uddf2 CLAWBACK DE COMISS\u00c3O (estorno)' + NL + NL + 'Pedido: ' + ped + NL + 'Reembolso de produtos: R$ ' + fmtBR(reemb) + (total ? ' (total)' : ' (' + Math.round(pct * 100) + '% do pedido)') + NL + NL + linhas.join(NL) + NL + NL + 'Saldos recalculados automaticamente.';
if (debitado > 0) {
  let resta = 0;
  try { const ds = await get('afiliado_debitos?order_id=eq.' + encodeURIComponent(String(orderId)) + '&select=saldo'); resta = r2((ds || []).reduce((s, d) => s + (Number(d.saldo) || 0), 0)); } catch (e) {}
  txt += NL + NL + '\ud83d\udcb8 Comiss\u00e3o j\u00e1 paga: R$ ' + fmtBR(debitado) + ' lan\u00e7ado como d\u00e9bito e abatido automaticamente das pr\u00f3ximas comiss\u00f5es' +
    (resta > 0 ? ' (R$ ' + fmtBR(r2(debitado - resta)) + ' j\u00e1 abatido; R$ ' + fmtBR(resta) + ' entra nas pr\u00f3ximas vendas).' : ' (j\u00e1 abatido por inteiro).') +
    ' Aparece como desconto no PIX do m\u00eas.';
}
return [{ json: { texto: txt } }];

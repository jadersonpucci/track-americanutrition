// [Serena] Video premiado (pagina) · no "Avisar Equipe": diz se a pessoa ja recebeu pedido e manda o aviso no Telegram.
const NL = String.fromCharCode(10);
const v = ($input.first().json || {}).r || {};
if (!v.id) return [{ json: { id: 0, elegivel: '' } }]; // repetido: a equipe ja foi avisada
let ok = (Array.isArray(v.pedidos) ? v.pedidos : []).filter(p => p && p.pagamento !== 'estornado' && p.pagamento !== 'pagamento cancelado')
  .map(p => ({ n: p.numero, e: !!((p.rastreio && p.rastreio.entregue) || p.shopify_entregue) }));
if (!ok.length) {
  try {
    const r = await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/shopify-admin', json: true, timeout: 30000,
      body: { acao: 'atualizar_pedido', endpoint: 'graphql.json', metodo: 'POST', payload: { query: 'query($q:String){ orders(first:5, sortKey:CREATED_AT, reverse:true, query:$q){ nodes{ name cancelledAt fulfillments(first:3){ displayStatus } } } }',
        variables: { q: 'email:' + v.email + ' financial_status:paid -tag:BONIFICACAO' } } } });
    ok = (((((r.dados || {}).data || {}).orders || {}).nodes) || []).filter(o => !o.cancelledAt).map(o => ({ n: o.name, e: (o.fulfillments || []).some(f => f.displayStatus === 'DELIVERED') }));
  } catch (e) {}
}
const ent = ok.filter(p => p.e);
const el = v.ja_premiado ? 'ja premiado' : ent.length ? 'sim: ja recebeu ' + ent.slice(0, 2).map(p => p.n).join(', ')
  : ok.length ? 'conferir: tem pedido pago (' + ok.slice(0, 2).map(p => p.n).join(', ') + '), sem entrega confirmada' : 'conferir: nao achei pedido com esse WhatsApp ou e-mail';
const texto = '🎬 *Vídeo novo pela página "Mande seu vídeo"*' + NL + NL + '*Cliente:* ' + v.nome + ' · +' + v.telefone + NL
  + '*Pode ganhar?* ' + (v.ja_premiado ? '❌ JÁ GANHOU antes (1 por pessoa)' : (ent.length ? '✅ ' : '⚠️ ') + el) + NL + '*Autorização:* assinada na página ✅' + NL + NL
  + '▶️ Assistir e aprovar ou recusar: https://n8n.americanutrition.com/webhook/video-premiado?id=' + v.id + '&t=' + v.token + '&acao=ver';
try { await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 15000, body: { chave: 'video-premio-' + v.id, texto, minutos: 1 } }); } catch (e) {}
return [{ json: { id: v.id, elegivel: el } }];

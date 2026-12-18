// No "Limpar Aviso" do workflow "[Serena] Painel API" (YDUxkTRfg6uTucHB), entre "Formatar" e "Responder API".
// 04/12/2026: o Formatar avisava "ainda nao existe adaptador de saida para o canal whatsapp" em todo envio pelo
// Inbox, porque a mensagem nasce com entregue=false. Mas WhatsApp e Telegram tem entrega automatica
// ("Saida Painel -> Samuel" e "Telegram Entregar Inbox"), entao o aviso era alarme falso. Aqui ele some para esses canais.
// Envio na hora: em mensagem de WhatsApp dispara o webhook serena-inbox-enviar-agora (o cron de 1 min fica de reserva;
// a fila trava cada mensagem com entrega_erro='enviando@<epoch>', entao nao sai em dobro).
const itens = $input.all().map(function (it) { return it.json || {}; });
let disparar = false;
for (const j of itens) {
  if (j.acao === 'enviar' && j.dados && ['whatsapp', 'telegram'].indexOf(String(j.dados.canal || '')) >= 0) {
    j.aviso = null;
    if (String(j.dados.canal) === 'whatsapp') disparar = true;
  }
}
if (disparar) {
  try { await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-inbox-enviar-agora', json: true, body: {}, timeout: 4000 }); } catch (e) {}
}
return itens.map(function (j) { return { json: j }; });

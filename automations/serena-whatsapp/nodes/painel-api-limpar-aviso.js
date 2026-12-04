// No "Limpar Aviso" do workflow "[Serena] Painel API" (YDUxkTRfg6uTucHB), entre "Formatar" e "Responder API".
// 04/12/2026: o Formatar avisava "ainda nao existe adaptador de saida para o canal whatsapp" em todo envio pelo
// Inbox, porque a mensagem nasce com entregue=false. Mas WhatsApp e Telegram tem entrega automatica a cada minuto
// ("Saida Painel -> Samuel" e "Telegram Entregar Inbox"), entao o aviso era alarme falso. Aqui ele some para esses canais.
return $input.all().map(function (it) {
  const j = it.json || {};
  if (j.acao === 'enviar' && j.aviso && j.dados && ['whatsapp', 'telegram'].indexOf(String(j.dados.canal || '')) >= 0) j.aviso = null;
  return { json: j };
});

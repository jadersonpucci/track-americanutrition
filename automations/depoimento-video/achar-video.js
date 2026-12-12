// [Serena] Video premiado · no "Achar o Video" (um item por video). A Evolution guarda o video do cliente no chat @lid
// (o telefone vem em key.remoteJidAlt), nao no telefone@s.whatsapp.net. Por isso a busca traz os ultimos videos recebidos
// e aqui escolhemos o do cliente: mesmo telefone (8 ultimos digitos, tolera o nono digito) e mais perto da hora em que a
// Serena registrou a transcricao (de 30 min antes a 5 min depois). Sem telefone que bata, fica o video 1:1 mais proximo.
const v = $('Videos para o Telegram').item.json;
const r = $json || {};
const recs = (r.messages && Array.isArray(r.messages.records)) ? r.messages.records : (Array.isArray(r.records) ? r.records : (Array.isArray(r) ? r : []));
const fim = s => String(s || '').replace(/\D/g, '').slice(-8);
const tel = fim(v.telefone);
let melhor = null, melhorTel = false, dist = 1e12;
for (const m of recs) {
  if (!m || !m.key || m.key.fromMe) continue;
  const jid = String(m.key.remoteJid || '');
  if (jid.endsWith('@g.us') || jid.endsWith('@broadcast')) continue;
  const ehVideo = m.messageType === 'videoMessage' || (m.message && m.message.videoMessage);
  if (!ehVideo) continue;
  const dd = v.ts - Number(m.messageTimestamp || 0);
  if (dd < -300 || dd > 1800) continue;
  const bate = !!tel && [m.key.remoteJidAlt, m.key.senderPn, m.key.participantAlt, jid].some(x => fim(x) === tel);
  if ((bate && !melhorTel) || (bate === melhorTel && Math.abs(dd) < dist)) { melhor = m; melhorTel = bate; dist = Math.abs(dd); }
}
const NL = String.fromCharCode(10);
const LINK = 'https://n8n.americanutrition.com/webhook/video-premiado?id=' + v.id + '&t=' + v.token + '&acao=';
const caption = '🎬 Vídeo de ' + (v.nome || v.telefone) + ' (campanha "Mande seu vídeo")' + (melhor && !melhorTel ? NL + '⚠️ Achei pelo horário, confira se é a pessoa certa.' : '') + NL + NL
  + '✅ Aprovar e mandar o frasco: ' + LINK + 'aprovar' + NL + '❌ Recusar: ' + LINK + 'recusar';
return { json: { id: v.id, achou: !!melhor, key: melhor ? { remoteJid: melhor.key.remoteJid, fromMe: false, id: melhor.key.id } : null, caption,
  video_tg: melhor ? '' : 'nao achado na Evolution' } };

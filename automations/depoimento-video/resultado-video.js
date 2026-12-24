// [Serena] Video premiado · no "Resultado do Envio" (um item por video): o que gravar em video_tg.
const a = $('Achar o Video').item.json;
const r = $json || {};
const ok = r.ok === true || !!(r.result && r.result.message_id);
return { json: { id: a.id, video_tg: ok ? 'enviado' : ('erro: ' + String(r.description || r.error && r.error.message || JSON.stringify(r)).slice(0, 200)) } };

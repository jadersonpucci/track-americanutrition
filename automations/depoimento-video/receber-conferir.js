// [Serena] Video premiado (pagina) · no "Conferir no Site". O aviso traz so {id, k}; os dados saem do proprio site com a
// assinatura k, entao um POST falso neste webhook nao registra nada.
const b = ($input.first().json.body) || {};
const id = String(b.id || ''), k = String(b.k || '');
if (!/^[a-f0-9]{24}$/.test(id) || !/^[a-f0-9]{32}$/.test(k)) throw new Error('envio invalido');
const base = 'https://avaliacoes.americanutrition.com/video/api.php?id=' + id + '&k=' + k + '&acao=';
const r = await this.helpers.httpRequest({ method: 'GET', url: base + 'dados', json: true, timeout: 20000 });
if (!r || !r.ok || !r.dados || r.dados.id !== id) throw new Error('envio nao confere');
return [{ json: { payload: JSON.stringify(Object.assign({}, r.dados, { video_url: base + 'ver' })) } }];

// [Serena] Video premiado · no "Avaliar e Avisar".
// Para cada video novo: o Haiku le a fala transcrita (e a conversa antes) e diz se e um depoimento sobre o ImunoFosfo e
// se ha algo que impede publicar (promessa de cura, parar tratamento, outra marca). Depoimento vira 'pendente' e a equipe
// recebe no Telegram (serena-alerta, topico 289) o resumo, a elegibilidade e os links de aprovar e recusar.
// Video que nao e depoimento (duvida, foto de rotulo, embalagem) vira 'descartado', sem aviso.
// Nada vai para o cliente aqui: a Serena responde na conversa pelo adendo da campanha.
const NL = String.fromCharCode(10);
const CLAUDE = 'https://n8n.americanutrition.com/webhook/claude-call';
const ALERTA = 'https://n8n.americanutrition.com/webhook/serena-alerta';
const LINK = 'https://n8n.americanutrition.com/webhook/video-premiado';
const SYS = 'Voce avalia videos que clientes da America Nutrition (suplementos; carro-chefe ImunoFosfo, fosfoetanolamina) mandaram pelo WhatsApp. '
  + 'Voce recebe a fala transcrita do video e as mensagens anteriores da conversa. A campanha da um frasco de ImunoFosfo a quem manda um video contando a propria experiencia com o produto. '
  + 'Responda SOMENTE JSON valido: {"depoimento": true|false, "resumo": "...", "alertas": ["..."]}. '
  + 'depoimento = true se a pessoa conta a propria experiencia (ou de alguem que ela cuida) usando o ImunoFosfo, mesmo curta ou informal. '
  + 'false se o video e outra coisa: duvida, reclamacao, mostrar embalagem ou rotulo, video sem fala, assunto sem relacao. '
  + 'resumo = uma frase (ate 200 caracteres) com o que a pessoa contou. '
  + 'alertas = lista curta, so do que existir de fato no video: "promete cura", "fala em parar ou trocar tratamento medico", "cita outra marca", '
  + '"nao fala do ImunoFosfo", "fala de outro produto", "audio ruim ou curto demais". Lista vazia se nada disso aparecer.';

const fone = d => { const s = String(d || '').replace(/\D/g, ''); const m = s.match(/^55(\d{2})(\d{4,5})(\d{4})$/); return m ? '+55 ' + m[1] + ' ' + m[2] + '-' + m[3] : (s ? '+' + s : 'sem telefone'); };
const limpa = t => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
const fala = t => limpa(String(t || '').replace(/^\[Video do cliente, fala transcrita\]:\s*/i, ''));

function elegibilidade(pedidos) {
  if (!Array.isArray(pedidos) || !pedidos.length) return { v: 'conferir', txt: 'sem historico de pedidos na Serena: conferir na Shopify' };
  const ok = pedidos.filter(p => p && p.pagamento !== 'estornado' && p.pagamento !== 'pagamento cancelado');
  const entregue = ok.filter(p => (p.rastreio && p.rastreio.entregue) || p.shopify_entregue);
  if (entregue.length) return { v: 'sim', txt: 'ja recebeu pedido (' + entregue.slice(0, 2).map(p => p.numero).join(', ') + ')' };
  if (ok.length) return { v: 'conferir', txt: 'tem pedido pago (' + ok.slice(0, 2).map(p => p.numero).join(', ') + '), mas sem entrega confirmada' };
  return { v: 'nao', txt: 'nenhum pedido pago' };
}

const lista = ($input.first().json || {}).lista || [];
const out = [];
for (const c of lista) {
  const conversa = (Array.isArray(c.msgs) ? c.msgs : []).map(m => (m.p === 'cliente' ? 'CLIENTE' : (m.p === 'humano' ? 'EQUIPE' : 'SERENA')) + ': ' + limpa(m.t)).join(NL);
  let j = null;
  try {
    const r = await this.helpers.httpRequest({ method: 'POST', url: CLAUDE, json: true, timeout: 60000,
      body: { model: 'claude-haiku-5-5', max_tokens: 500, output_config: { effort: 'low' }, system: SYS,
        messages: [{ role: 'user', content: 'CONVERSA ANTES DO VIDEO:' + NL + (conversa || '(nenhuma)') + NL + NL + 'FALA DO VIDEO:' + NL + (fala(c.transcricao) || '(sem fala)') }] } });
    const txt = ((r && r.content) || []).filter(x => x.type === 'text').map(x => x.text).join('');
    const m = txt.match(/\{[\s\S]*\}/);
    j = m ? JSON.parse(m[0]) : null;
  } catch (e) { j = null; }
  const el = elegibilidade(c.pedidos);
  const alertas = j && Array.isArray(j.alertas) ? j.alertas.map(limpa).filter(Boolean).slice(0, 5) : [];
  const resumo = j && typeof j.resumo === 'string' ? limpa(j.resumo).slice(0, 240) : '';
  // sem resposta do modelo: manda para a equipe mesmo assim (melhor olhar do que perder um video)
  const ehDep = !j || j.depoimento === true;
  if (!ehDep) { out.push({ id: c.id, status: 'descartado', resumo, alertas: alertas.join('; '), elegivel: el.v, detalhe: 'nao e depoimento' }); continue; }
  const trecho = fala(c.transcricao);
  const texto = '🎬 *Vídeo para a campanha "Mande seu vídeo"*' + NL + NL
    + '*Cliente:* ' + (limpa(c.nome) || 'sem nome') + ' · ' + fone(c.telefone) + NL
    + '*Pode ganhar?* ' + (c.ja_premiado ? '❌ JÁ GANHOU antes (1 por pessoa)' : (el.v === 'sim' ? '✅ ' : (el.v === 'nao' ? '❌ ' : '⚠️ ')) + el.txt) + NL
    + (resumo ? '*Resumo:* ' + resumo + NL : (j ? '' : '*Resumo:* avaliação automática falhou, assista ao vídeo' + NL))
    + (alertas.length ? '*Atenção:* ' + alertas.join('; ') + NL : '')
    + NL + '*Fala:* "' + (trecho.length > 700 ? trecho.slice(0, 700) + '…' : (trecho || 'sem fala')) + '"' + NL + NL
    + 'O vídeo vem logo abaixo (se não vier, está na conversa dela no WhatsApp da Serena).' + NL + NL
    + '✅ Aprovar e mandar o frasco: ' + LINK + '?id=' + c.id + '&t=' + c.token + '&acao=aprovar' + NL
    + '❌ Recusar: ' + LINK + '?id=' + c.id + '&t=' + c.token + '&acao=recusar';
  let detalhe = '';
  try {
    await this.helpers.httpRequest({ method: 'POST', url: ALERTA, json: true, timeout: 15000, body: { chave: 'video-premio-' + c.id, texto: texto, minutos: 1 } });
  } catch (e) { detalhe = 'aviso falhou: ' + String(e.message || e).slice(0, 200); }
  out.push({ id: c.id, status: 'pendente', resumo, alertas: alertas.join('; '), elegivel: c.ja_premiado ? 'ja premiado' : el.v, detalhe });
}
return [{ json: { payload: JSON.stringify(out), lidos: lista.length } }];

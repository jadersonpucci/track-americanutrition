// [Serena] Ficha do Cliente · no "Gerar Fichas".
// Resume fatos soltos (serena_fatos), pedidos e as ultimas 40 mensagens numa ficha curta por contato (serena_fichas).
// O Core le a ficha no lugar dos fatos automaticos que ela ja cobre (core-carregar-contexto.sql).
const CLAUDE = 'https://n8n.americanutrition.com/webhook/claude-call';
const MODELO = 'claude-haiku-5-5';
const NL = String.fromCharCode(10);
const SYS = 'Voce resume o historico de um cliente da America Nutrition (suplementos; atendimento pela assistente Serena no WhatsApp) numa FICHA curta que a Serena le antes de responder. Use SO o que esta nos dados (fatos, pedidos, mensagens). Nao deduza, nao invente e nao escreva recomendacao nem instrucao para a Serena: so fatos. Portugues, texto simples sem markdown (sem asterisco, sem #, sem titulo), estilo telegrafico, no maximo 900 caracteres. Use exatamente estas linhas, cada uma comecando pelo rotulo, e omita a linha sem informacao:' + NL
  + 'Quem e: para quem compra e a relacao (ex.: compra para a mae), cidade/UF se o cliente disse.' + NL
  + 'Saude relatada: condicao e de quem, do jeito que o cliente contou.' + NL
  + 'Uso: produto, versao, dose e desde quando, se dito.' + NL
  + 'Compras: quantos pedidos, ultimo produto e data, status do ultimo.' + NL
  + 'Preferencias: forma de pagamento, canal, horario, jeito de falar.' + NL
  + 'Combinados e pendencias: o que ficou combinado ou prometido e ainda vale, com a data (ex.: "disse que compra no fim do mes (03/12)", "equipe ficou de responder sobre a cobranca (02/12)"). Tire o que ja foi resolvido.' + NL
  + 'Atencao: reclamacao, reembolso, irritacao, pediu para nao insistir, pediu humano, etc.' + NL
  + 'Nao inclua CPF, endereco, e-mail, telefone, codigos de cupom nem promocoes que ja acabaram. Se houver fatos contraditorios, fique com o mais recente. Se nao houver nada util, responda so: Sem informacoes relevantes. Responda so a ficha.';
const itens = $input.all().map(i => i.json || {});
const out = [];
let falhas = 0;
async function fazer(c) {
  const fatos = (Array.isArray(c.fatos) ? c.fatos : []).map(f => '- [' + f.em + ', ' + f.o + '] ' + f.k + ': ' + String(f.v || '').replace(/\s+/g, ' ')).join(NL);
  const ped = c.pedidos && Array.isArray(c.pedidos.pedidos) ? c.pedidos.pedidos.slice(0, 5).map(p => '- ' + p.numero + ' (' + p.data + '): ' + p.itens + ', ' + p.valor + ', ' + p.status).join(NL) : '';
  const msgs = (Array.isArray(c.msgs) ? c.msgs : []).map(m => '[' + m.q + '] ' + (m.p === 'cliente' ? 'CLIENTE' : (m.p === 'humano' ? 'EQUIPE' : 'SERENA')) + ': ' + String(m.t || '').replace(/\s+/g, ' ')).join(NL);
  const user = 'HOJE: ' + c.hoje + NL + 'NOME: ' + (c.nome || 'sem nome') + NL + NL
    + 'FICHA ANTERIOR:' + NL + (c.ficha_anterior || '(nenhuma)') + NL + NL
    + 'FATOS ANOTADOS:' + NL + (fatos || '(nenhum)') + NL + NL
    + 'PEDIDOS NA LOJA' + (c.pedidos ? ' (' + c.pedidos.total + ' no total)' : '') + ':' + NL + (ped || '(nenhum encontrado)') + NL + NL
    + 'ULTIMAS MENSAGENS (antigas -> recentes):' + NL + (msgs || '(nenhuma)');
  try {
    const r = await this.helpers.httpRequest({ method: 'POST', url: CLAUDE, json: true, timeout: 60000,
      body: { model: MODELO, max_tokens: 2000, output_config: { effort: 'low' }, system: SYS, messages: [{ role: 'user', content: user }] } });
    const txt = ((r && r.content) || []).filter(x => x.type === 'text').map(x => x.text).join('').trim();
    if (!txt) { falhas++; return; }
    let ficha = txt.replace(/\*\*/g, '').replace(/^#+\s*/gm, '').trim();
    if (ficha.length > 1300) { const corte = ficha.lastIndexOf(NL, 1300); ficha = ficha.slice(0, corte > 600 ? corte : 1300).trim(); }
    out.push({ contato_id: c.contato_id, ficha: ficha, fonte_ate: c.ultima, modelo: MODELO });
  } catch (e) { falhas++; }
}
for (let i = 0; i < itens.length; i += 6) await Promise.all(itens.slice(i, i + 6).map(c => fazer.call(this, c)));
return [{ json: { payload: JSON.stringify(out), geradas: out.length, falhas: falhas, lidas: itens.length } }];

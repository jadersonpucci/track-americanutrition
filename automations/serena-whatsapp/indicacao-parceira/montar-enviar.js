// [Serena] Aviso de Indicacao a Parceira · no "Montar e Enviar".
// Para cada contato que recebeu o link da Marilin ha 15+ min: o Haiku le a conversa e diz (1) se a pessoa recusou que
// passassem o contato dela e (2) o motivo da indicacao em uma frase. Se nao recusou, manda para a Marilin, pelo
// WhatsApp da Serena (/webhook/serena-samuel-enviar), a mensagem automatica com nome, telefone e motivo.
const NL = String.fromCharCode(10);
const CLAUDE = 'https://n8n.americanutrition.com/webhook/claude-call';
const ENVIAR = 'https://n8n.americanutrition.com/webhook/serena-samuel-enviar';
const SYS = 'Voce le uma conversa de WhatsApp entre um cliente e a Serena (assistente da America Nutrition, suplementos). '
  + 'Nela a Serena indicou a Marilin Leal, naturopata ortomolecular parceira, e avisou que passaria o nome e o telefone do cliente para ela. '
  + 'Responda SOMENTE JSON valido: {"recusou": true|false, "motivo": "..."}. '
  + 'recusou = true so se o cliente disse claramente que nao quer que passem o contato dele (ou que nao quer a indicacao). '
  + 'motivo = uma frase curta (ate 220 caracteres), em portugues, dizendo para quem e o acompanhamento e o que a pessoa busca, '
  + 'do jeito que o cliente contou (ex.: "Para a mae, 72 anos, em quimioterapia para cancer de mama; quer montar um protocolo com o ImunoFosfo e alimentacao."). '
  + 'Use so o que esta na conversa, nao invente diagnostico, nao inclua CPF, endereco, e-mail nem dados de pedido ou pagamento.';

const fone = d => { const s = String(d || '').replace(/\D/g, ''); const m = s.match(/^55(\d{2})(\d{4,5})(\d{4})$/); return m ? '+55 ' + m[1] + ' ' + m[2] + '-' + m[3] : '+' + s; };
const limpaNome = n => String(n || '').replace(/[*_~]/g, '').replace(/\s+/g, ' ').trim();

const itens = $input.all().map(i => i.json || {}).filter(c => c.contato_id && c.telefone && c.tel_parceira);
const out = [];
for (const c of itens) {
  const conversa = (Array.isArray(c.msgs) ? c.msgs : []).map(m => '[' + m.q + '] ' + (m.p === 'cliente' ? 'CLIENTE' : (m.p === 'humano' ? 'EQUIPE' : 'SERENA')) + ': ' + String(m.t || '').replace(/\s+/g, ' ')).join(NL);
  const base = { contato_id: c.contato_id, telefone: c.telefone, link_em: c.link_em, nome: limpaNome(c.nome_cadastro || c.nome_contato) || null };
  let j = null;
  try {
    const r = await this.helpers.httpRequest({ method: 'POST', url: CLAUDE, json: true, timeout: 60000,
      body: { model: 'claude-haiku-5-5', max_tokens: 600, output_config: { effort: 'low' }, system: SYS,
        messages: [{ role: 'user', content: 'FICHA DO CLIENTE:' + NL + (c.ficha || '(sem ficha)') + NL + NL + 'CONVERSA (antigas -> recentes):' + NL + conversa }] } });
    const txt = ((r && r.content) || []).filter(x => x.type === 'text').map(x => x.text).join('');
    const m = txt.match(/\{[\s\S]*\}/);
    j = m ? JSON.parse(m[0]) : null;
  } catch (e) { j = null; }
  if (!j || typeof j.motivo !== 'string') { out.push(Object.assign(base, { status: 'erro', detalhe: 'sem resposta do modelo' })); continue; }
  const motivo = String(j.motivo).replace(/\s+/g, ' ').trim().slice(0, 300);
  if (j.recusou === true) { out.push(Object.assign(base, { status: 'recusou', motivo: motivo })); continue; }
  const texto = '*Mensagem automática de indicação* · America Nutrition' + NL + NL
    + '*Nome:* ' + (base.nome || 'não informado') + NL
    + '*Telefone:* ' + fone(c.telefone) + NL
    + '*Por que indicamos:* ' + motivo + NL + NL
    + 'A pessoa recebeu o link do seu WhatsApp pela Serena, nossa assistente, e pode te chamar a qualquer momento.';
  try {
    const r = await this.helpers.httpRequest({ method: 'POST', url: ENVIAR, json: true, timeout: 30000, body: { number: c.tel_parceira, text: texto, delay: 1200, autor: 'indicacao:marilin' } });
    const ok = r && (r.ok === true || r.message_id);
    out.push(Object.assign(base, { status: ok ? 'enviado' : 'erro', motivo: motivo, detalhe: ok ? String(r.message_id || '') : JSON.stringify(r).slice(0, 300) }));
  } catch (e) { out.push(Object.assign(base, { status: 'erro', motivo: motivo, detalhe: String(e.message || e).slice(0, 300) })); }
}
return [{ json: { payload: JSON.stringify(out), lidos: itens.length, enviados: out.filter(x => x.status === 'enviado').length } }];

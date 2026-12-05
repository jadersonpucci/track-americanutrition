// Manda o aviso da proposta pelo /webhook/serena-alerta (Telegram, topico 289, HTML). Nada novo: nao avisa.
const r = $input.first().json || {};
const NL = String.fromCharCode(10);
const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const link = (id, token) => 'https://n8n.americanutrition.com/webhook/serena-base-proposta?t=' + encodeURIComponent(token) + '&id=' + id + '&acao=ver';
let texto = '';
if (r.acao === 'lembrete') {
  texto = '⏳ <b>A proposta ' + r.id + ' da base (de ' + esc(r.dia) + ') ainda espera aprovação.</b>' + NL + 'Se ela ficar 6 dias sem resposta, a próxima rodada refaz a proposta com o que ainda valer.' + NL + '<a href="' + link(r.id, r.token) + '">Ver e aprovar</a>';
} else if (r.acao === 'nova') {
  const ICON = { novo: '➕', ajuste: '✏️', pergunta: '❓' };
  const itens = Array.isArray(r.itens) ? r.itens : [];
  const c = r.contagem || {};
  texto = '📚 <b>Proposta ' + r.id + ' de atualização da base</b>' + NL + esc(r.resumo) + NL + NL
    + 'Leu ' + (c.lacunas || 0) + ' perguntas sem resposta, ' + (c.correcoes || 0) + ' correções, ' + (c.auditorias || 0) + ' conversas com problema na auditoria'
    + (c.antigos ? ' e ' + c.antigos + ' itens não aprovados da proposta anterior' : '') + '.' + NL + NL
    + itens.map(it => (ICON[it.tipo] || '•') + ' ' + it.n + '. ' + esc(it.titulo)).join(NL) + NL + NL
    + '❓ = a equipe precisa definir a informação. Nada entra na base sem aprovação.' + NL
    + '<a href="' + link(r.id, r.token) + '">Ver o texto completo e aprovar</a>';
} else if (r.acao === 'erro') {
  texto = '⚠️ <b>A proposta semanal da base falhou</b>' + NL + esc(r.motivo);
}
if (!texto) return [{ json: { avisado: false, acao: r.acao, motivo: r.motivo || null } }];
try {
  await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 20000,
    body: { chave: 'base_proposta_' + (r.id || 'x') + '_' + r.acao + '_' + new Date().toISOString().slice(0, 10), texto: texto.slice(0, 3900), minutos: 600 } });
} catch (e) { return [{ json: { avisado: false, erro: String(e.message || e).slice(0, 200), acao: r.acao, id: r.id } }]; }
return [{ json: { avisado: true, acao: r.acao, id: r.id, itens: Array.isArray(r.itens) ? r.itens.length : 0, substituidas: r.substituidas, lacunas_fechadas: r.lacunas_fechadas } }];

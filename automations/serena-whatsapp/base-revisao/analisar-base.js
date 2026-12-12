// Analise da base de treinamento + adendos da Serena, em duas chamadas paralelas (o repasse claude-call corta em 120 s):
// (1) contradicoes; (2) trechos desatualizados e repetidos. Nao muda nada: grava em serena_config.base_revisao_20261205.
const d = $input.first().json || {};
const CLAUDE = 'https://n8n.americanutrition.com/webhook/claude-call';
const NL = String.fromCharCode(10);
const CTX = 'Acima estao dois textos da Serena, assistente de atendimento da America Nutrition (WhatsApp, suplementos): BASE DE TREINAMENTO (documento principal) e ADENDOS APROVADOS (regras posteriores aprovadas pela equipe; quando conflitam com a base, o adendo mais recente vale). Hoje e ' + d.hoje + '. Cite trechos curtos e literais (ate 140 caracteres) e diga onde estao (BASE + titulo ou secao mais proxima, ou ADENDO + data e titulo). So liste o que conseguir mostrar com citacao. Nao opine sobre conteudo de saude. Responda SOMENTE JSON valido, sem markdown, conciso.';
const P1 = CTX + NL + 'Tarefa: CONTRADICOES, trechos que mandam fazer coisas diferentes ou dao fatos diferentes (preco, dose, prazo, link, politica, quem atende, quando escalar). Diga qual parece valer (pela regra do mais recente) e se a equipe precisa decidir. Maximo 15, as mais graves primeiro. Formato: {"contradicoes":[{"assunto":"","a":{"onde":"","trecho":""},"b":{"onde":"","trecho":""},"vale":"a|b|equipe decide","porque":"ate 160 caracteres","gravidade":"alta|media|baixa"}]}';
const P2 = CTX + NL + 'Tarefa: (1) DESATUALIZADOS: trechos com data, promocao, preco, link, nome de produto ou regra que ja nao vale hoje ou foi substituida por adendo (maximo 15). (2) REPETIDOS: o mesmo assunto explicado em varios lugares com redacao diferente, que valeria juntar (maximo 10). Formato: {"desatualizados":[{"onde":"","trecho":"","porque":"","sugestao":"remover|atualizar: ..."}],"repetidos":[{"assunto":"","onde":["",""],"sugestao":""}]}';
const sys = t => [
  { type: 'text', text: 'BASE DE TREINAMENTO:' + NL + String(d.base || ''), cache_control: { type: 'ephemeral' } },
  { type: 'text', text: 'ADENDOS APROVADOS:' + NL + String(d.sp || '') },
  { type: 'text', text: t }
];
const chamar = async (instr) => {
  const corpo = { model: 'claude-opus-5-5', max_tokens: 12000, system: sys(instr), output_config: { effort: 'low' }, messages: [{ role: 'user', content: 'Faca a revisao e devolva o JSON.' }] };
  let r = null, erro = null;
  try { r = await this.helpers.httpRequest({ method: 'POST', url: CLAUDE, json: true, timeout: 130000, body: corpo }); } catch (e) { erro = String(e.message || e).slice(0, 200); }
  const txt = ((r && r.content) || []).filter(x => x.type === 'text').map(x => x.text).join('').trim();
  let j = null; const m = txt.match(/\{[\s\S]*\}/);
  if (m) { try { j = JSON.parse(m[0]); } catch (e) { j = null; } }
  return { j, erro: erro || (r && r.error ? JSON.stringify(r.error).slice(0, 200) : null), stop: r && r.stop_reason, uso: r && r.usage, bruto: j ? null : txt.slice(0, 1500) };
};
const [a, b] = await Promise.all([chamar(P1), chamar(P2)]);
const revisao = { contradicoes: (a.j && a.j.contradicoes) || [], desatualizados: (b.j && b.j.desatualizados) || [], repetidos: (b.j && b.j.repetidos) || [] };
return [{ json: { payload: JSON.stringify({ ok: !!(a.j && b.j), revisao, diag: [{ erro: a.erro, stop: a.stop, uso: a.uso, bruto: a.bruto }, { erro: b.erro, stop: b.stop, uso: b.uso, bruto: b.bruto }] }) } }];

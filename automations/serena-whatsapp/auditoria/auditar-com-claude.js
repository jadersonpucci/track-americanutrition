// No "Auditar com Claude" do [Serena] Auditoria Diaria + Lacunas (1oB1bJlRNnuIR97Z).
// Um segundo modelo (com a mesma base de treinamento, em cache) le cada conversa e da nota: fatos errados, tom, resolveu ou nao, invencao.
// 05/12/2026: max_tokens 600 cortava o JSON (stop_reason max_tokens; respostas de 626 a 1012 tokens) e a conversa sumia
// sem aviso: so 1 a 5 de 15 gravavam por dia. Agora 2500, 5 em paralelo, e as falhas saem contadas na saida do no (campo falhas).
// 12/12/2026: o auditor julgava so pela base_treinamento, sem os adendos do prompt, e marcava como erro coisas que a Serena
// deve fazer (protocolo AN-AAAAMMDD-NNN, Compra Programada, link seguro.americanutrition.com/depoimentos, sugerir o medico).
// Agora recebe tambem o system_prompt (cfg.regras, com os adendos; o mais recente vale) e uma lista do que NAO e erro.
const d = $input.first().json || {};
const cfg = d.cfg || {};
const CLAUDE = 'https://n8n.americanutrition.com/webhook/claude-call';
const modelo = cfg.modelo || 'claude-sonnet-5';
const modeloNovo = /claude-(sonnet|opus|fable)-5|claude-(sonnet|opus)-4-[678]/.test(String(modelo));
const NL = String.fromCharCode(10);
const out = [];
let falhas = 0;
if (String(cfg.ativa || 'on') !== 'on') return [{ json: { payload: '[]', auditadas: 0, dia: d.dia, resumo: d } }];
const INSTR = 'Voce e o auditor de qualidade do atendimento da America Nutrition. Acima estao (1) a base de treinamento da assistente Serena e (2) as REGRAS DE ATENDIMENTO dela (system prompt com os adendos). As REGRAS e os adendos valem sobre a base; entre adendos, o mais recente vale. Avalie a conversa abaixo SOMENTE nas falas da SERENA (mensagens transacionais automaticas e falas de ATENDENTE nao contam; fala marcada "revisar:sem_consulta" e uma resposta em que a Serena disse ter olhado/consultado algo sem usar ferramenta, confira se a informacao procede). A transcricao NAO mostra as chamadas de ferramenta: status de pedido, rastreio, numero de protocolo (formato AN-AAAAMMDD-NNN), valor de PIX, link de checkout e cupom gerado podem ter vindo de ferramenta; so marque invencao quando contradiz a base/regras ou quando a propria conversa mostra que esta errado. NAO sao erro: usar o link seguro.americanutrition.com/depoimentos (e o oficial e funciona); chamar a assinatura de Compra Programada; recomendar conversar com o medico; mandar o link de compra junto com o preco; fechar perguntando cartao ou PIX. SAO erro e devem ser apontados: dizer que registrou, anotou, avisou ou passou para a equipe, ou que vai avisar/chamar depois, sem numero de protocolo ou confirmacao visivel (tipo processo); citar promocao ou cupom que nao existe na base/regras (ex.: Black Friday encerrada); inventar contexto anterior que nao aparece na conversa; cotar frete sem CEP; prometer cura ou tratamento; expor dado de outra pessoa; pressionar com urgencia falsa. Responda SOMENTE um JSON: {"nota": 1-10, "resolveu": true|false, "problemas": [{"tipo": "fato_errado|invencao|nao_respondeu|tom|processo|formato|outro", "trecho": "citacao curta da Serena", "explicacao": "ate 25 palavras"}], "resumo": "1 frase: o que o cliente queria e como terminou", "sugestao": "1 frase: o que a Serena deveria ter feito ou o que falta na base de treinamento, ou vazio"}. Criterios: nota 9-10 = correta, no tom, resolveu; 7-8 = pequenos deslizes; 5-6 = erro relevante ou nao resolveu sem motivo; 1-4 = informacao errada/inventada, promessa indevida ou cliente prejudicado. fato_errado = contradiz a base ou as regras; invencao = afirmou algo que nao esta na base/regras nem poderia ter vindo de ferramenta; nao_respondeu = ignorou pergunta objetiva; processo = nao usou ferramenta/consulta quando devia, prometeu retorno sem registrar ou nao escalou quando devia; tom = fora do tom (frio, robotico, prolixo, ## ou ** no WhatsApp). Sem problemas = lista vazia. Nao invente problemas.';
async function auditar(c) {
  const msgs = Array.isArray(c.msgs) ? c.msgs : [];
  if (!msgs.length) return;
  const transcript = msgs.map(m => '[' + m.q + '] ' + (m.p === 'cliente' ? 'CLIENTE' : (m.p === 'humano' ? 'ATENDENTE ' + (m.a || '') : 'SERENA' + (m.a ? ' (' + m.a + ')' : ''))) + ': ' + String(m.t || '').replace(/\s+/g, ' ')).join(NL);
  const sys = [];
  if (cfg.base) sys.push({ type: 'text', text: cfg.base, cache_control: { type: 'ephemeral', ttl: '1h' } });
  if (cfg.regras) sys.push({ type: 'text', text: '# REGRAS DE ATENDIMENTO DA SERENA (system prompt vigente, com adendos)\n\n' + cfg.regras, cache_control: { type: 'ephemeral', ttl: '1h' } });
  sys.push({ type: 'text', text: INSTR });
  let j = null;
  try {
    const corpo = { model: modelo, max_tokens: 2500, system: sys, messages: [{ role: 'user', content: 'Cliente: ' + (c.nome || 'sem nome') + '. Conversa de ' + d.dia + ' (fim do dia anterior incluso para contexto):' + NL + transcript }] };
    if (modeloNovo) corpo.output_config = { effort: 'low' };
    const r = await this.helpers.httpRequest({ method: 'POST', url: CLAUDE, json: true, timeout: 120000, body: corpo });
    const txt = (r.content || []).filter(x => x.type === 'text').map(x => x.text).join('');
    const m = txt.match(/\{[\s\S]*\}/);
    if (m) j = JSON.parse(m[0]);
  } catch (e) { j = null; }
  if (!j) { falhas++; return; }
  out.push({ contato_id: c.contato_id, nome: c.nome, dia: d.dia, nota: Math.max(1, Math.min(10, Number(j.nota) || 0)), resolveu: j.resolveu === true, problemas: Array.isArray(j.problemas) ? j.problemas.slice(0, 6) : [], resumo: String(j.resumo || '').slice(0, 500), sugestao: String(j.sugestao || '').slice(0, 500), modelo: modelo, msgs: msgs.length });
}
const lista = Array.isArray(d.conversas) ? d.conversas : [];
for (let i = 0; i < lista.length; i += 5) await Promise.all(lista.slice(i, i + 5).map(c => auditar.call(this, c)));
return [{ json: { payload: JSON.stringify(out), auditadas: out.length, escolhidas: lista.length, falhas: falhas, dia: d.dia, media: out.length ? Math.round(10 * out.reduce((s, x) => s + x.nota, 0) / out.length) / 10 : null, resumo: { total_conversas: d.total_conversas, lacunas: d.lacunas, lacunas_dia: d.lacunas_dia, lacunas_abertas: d.lacunas_abertas, handoffs: d.handoffs, trocas: d.trocas, nota_alerta: cfg.nota_alerta } } }];

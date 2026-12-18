// [Serena] Proposta Semanal da Base v2 · no "Gerar Proposta".
// Junta lacunas abertas, correcoes da equipe e problemas que a auditoria diaria achou na semana, e pede ate 8 adendos.
// Diferencas da v1 (05/12/2026): le as auditorias; proposta pendente ha 6+ dias e substituida (os itens dela entram de novo
// para reavaliacao) em vez de travar a rotina; sem chave nenhuma no codigo:
// o banco e pelo no Postgres e o aviso sai pelo /webhook/serena-alerta. O repasse claude-call corta em 120 s, por isso
// effort low, ate 8 itens e textos curtos (a v1 usava effort high e saia cortada).
const d = $input.first().json || {};
const cfg = d.cfg || {};
const NL = String.fromCharCode(10);
if (String(cfg.ativo || 'on') !== 'on') return [{ json: { payload: JSON.stringify({ acao: 'nada', motivo: 'base_proposta=off' }) } }];
const pend = d.pendente || null;
if (pend && Number(pend.idade_dias) < 6) return [{ json: { payload: JSON.stringify({ acao: 'lembrete', id: pend.id, token: pend.token, dia: pend.dia }) } }];
const lacunas = Array.isArray(d.lacunas) ? d.lacunas : [];
const correcoes = Array.isArray(d.correcoes) ? d.correcoes : [];
const auditorias = Array.isArray(d.auditorias) ? d.auditorias : [];
const antigos = pend ? (Array.isArray(pend.itens) ? pend.itens : []).filter(it => it && it.status !== 'aplicado') : [];
if (!lacunas.length && !correcoes.length && !auditorias.length && !antigos.length) return [{ json: { payload: JSON.stringify({ acao: 'nada', motivo: 'nada novo na semana' }) } }];

const INSTR = 'Voce e o editor da base de treinamento da Serena, assistente de atendimento da America Nutrition (WhatsApp, suplementos). Acima estao a BASE e os ADENDOS ja aprovados (o adendo mais recente vale). Sua tarefa: propor ADENDOS prontos para a equipe aprovar, a partir de: LACUNAS (perguntas que a Serena nao soube responder), CORRECOES da equipe, PROBLEMAS DA AUDITORIA (um segundo modelo leu conversas e apontou erros) e ITENS NAO APROVADOS da proposta anterior.' + NL
  + 'Regras:' + NL
  + '1) So proponha o que a base e os adendos NAO cobrem. Se ja cobrem e a Serena errou mesmo assim, proponha um ajuste curto que deixe a regra mais clara (tipo "ajuste"), citando o adendo ou trecho.' + NL
  + '2) Estilo da base: direto, operacional, portugues do Brasil, 2 a 8 linhas, pronto para colar.' + NL
  + '3) NUNCA invente fato sobre produto, saude, dose, prazo, preco, link ou politica. Faltou informacao: item tipo "pergunta" dizendo o que a equipe precisa definir e como a Serena age ENQUANTO isso (ex.: encaminhar para a equipe). Todo texto que orienta sobre saude (dose para uma condicao, efeito, interacao, sintoma) que nao esteja literalmente na base vira "pergunta".' + NL
  + '4) Agrupe casos parecidos num item so. Itens antigos: mantenha se ainda fazem sentido (pode reescrever), descarte se ficaram velhos (promocao vencida, assunto ja coberto por adendo novo).' + NL
  + '5) Sem nome, telefone ou dado de cliente nos textos.' + NL
  + '6) No maximo 8 itens, os mais frequentes ou graves primeiro. Seja conciso.' + NL
  + 'Responda SOMENTE um JSON valido, sem markdown: {"resumo":"2 frases sobre a semana","itens":[{"titulo":"...","tipo":"novo|ajuste|pergunta","secao":"tema da base onde entra","texto":"texto pronto do adendo","motivo":"por que (ate 200 caracteres)","lacunas":[ids das lacunas cobertas]}],"lacunas_ruido":[ids de lacunas que sao ruido ou ja estao cobertas]}';
const fmtLac = lacunas.map(l => '- id ' + l.id + ' [' + (l.tema || '') + '] ' + l.pergunta + (l.resposta_serena ? ' | Serena respondeu: "' + String(l.resposta_serena).replace(/\s+/g, ' ') + '"' : '')).join(NL);
const fmtCor = correcoes.map(c => '- Serena disse: "' + String(c.texto_serena || '').replace(/\s+/g, ' ') + '" -> Correto (' + (c.autor || 'equipe') + '): ' + c.correcao).join(NL);
const fmtAud = auditorias.map(a => '- conversa de ' + a.dia + ', nota ' + a.nota + ': ' + (Array.isArray(a.problemas) ? a.problemas : []).map(p => p.tipo + ' ("' + String(p.trecho || '').slice(0, 160) + '") ' + String(p.explicacao || '')).join(' | ') + (a.sugestao ? ' | sugestao do auditor: ' + a.sugestao : '')).join(NL);
const fmtAnt = antigos.map(it => '- [' + it.tipo + '] ' + it.titulo + ': ' + String(it.texto || '').replace(/\s+/g, ' ').slice(0, 900)).join(NL);
const user = 'LACUNAS ABERTAS (' + lacunas.length + '):' + NL + (fmtLac || '(nenhuma)') + NL + NL
  + 'CORRECOES DA EQUIPE NA SEMANA (' + correcoes.length + '):' + NL + (fmtCor || '(nenhuma)') + NL + NL
  + 'PROBLEMAS DA AUDITORIA NA SEMANA (' + auditorias.length + ' conversas):' + NL + (fmtAud || '(nenhum)') + NL + NL
  + 'ITENS NAO APROVADOS DA PROPOSTA ' + (pend ? pend.id + ' (de ' + pend.dia + ')' : '') + ' (' + antigos.length + '):' + NL + (fmtAnt || '(nenhum)');
const corpo = { model: cfg.modelo || 'claude-opus-5-5', max_tokens: 16000, output_config: { effort: 'low' },
  system: [{ type: 'text', text: 'BASE DE TREINAMENTO:' + NL + String(cfg.base || '') }, { type: 'text', text: 'ADENDOS APROVADOS:' + NL + String(cfg.adendos || '') }, { type: 'text', text: INSTR }],
  messages: [{ role: 'user', content: user }] };
let r = null;
try { r = await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/claude-call', json: true, timeout: 130000, body: corpo }); }
catch (e) { return [{ json: { payload: JSON.stringify({ acao: 'erro', motivo: 'Claude: ' + String(e.message || e).slice(0, 200) }) } }]; }
const txt = ((r && r.content) || []).filter(c => c.type === 'text').map(c => c.text).join('').trim();
let j = null;
const m = txt.match(/\{[\s\S]*\}/);
if (m) { try { j = JSON.parse(m[0]); } catch (e) { j = null; } }
if (!j || !Array.isArray(j.itens)) return [{ json: { payload: JSON.stringify({ acao: 'erro', motivo: 'resposta sem JSON (' + (r && r.stop_reason) + ')' }) } }];
const idsLac = new Set(lacunas.map(l => Number(l.id)));
const itens = j.itens.slice(0, 8).map((it, i) => ({ n: i + 1, titulo: String(it.titulo || 'Adendo ' + (i + 1)).slice(0, 120),
  tipo: ['novo', 'ajuste', 'pergunta'].indexOf(it.tipo) >= 0 ? it.tipo : 'novo', secao: String(it.secao || '').slice(0, 120),
  texto: String(it.texto || '').trim(), motivo: String(it.motivo || '').slice(0, 300),
  lacunas: (Array.isArray(it.lacunas) ? it.lacunas : []).map(Number).filter(x => idsLac.has(x)), status: 'pendente' })).filter(it => it.texto);
const ligadas = new Set(itens.flatMap(it => it.lacunas));
const ruido = (Array.isArray(j.lacunas_ruido) ? j.lacunas_ruido : []).map(Number).filter(x => idsLac.has(x) && !ligadas.has(x));
if (!itens.length) return [{ json: { payload: JSON.stringify({ acao: 'nada', motivo: 'o modelo nao propos itens', resumo: j.resumo, sem_item: ruido }) } }];
const token = 'pb-' + Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join('');
return [{ json: { payload: JSON.stringify({ acao: 'nova', resumo: String(j.resumo || '') + (r.stop_reason === 'max_tokens' ? ' (resposta cortada no limite)' : ''),
  itens, token, substituir: pend ? pend.id : null, sem_item: ruido,
  contagem: { lacunas: lacunas.length, correcoes: correcoes.length, auditorias: auditorias.length, antigos: antigos.length } }) } }];

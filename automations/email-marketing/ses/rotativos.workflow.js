// n8n "[Email] Rotativos (ter e sex)": a cada hora no minuto 30 chama email_rotativo_agendar() (rotativos.sql).
// A funcao decide: so ter/sex (horario de Brasilia), uma vez por dia, a partir de email_config.rotativo_inicio.
// Os emails ficam na email_fila para as 10h-11h59 e saem pelo despachante de sempre (y6lJyKkXGLnLOuqX).
// Se a rodada for segurada por bounce alto, avisa no Telegram (/webhook/serena-alerta).
import { workflow, node, trigger, expr } from '@n8n/workflow-sdk';

const PG = { postgres: { id: 'wXEAOLDYpG7MuiLL', name: 'Postgres account' } };

const cron = trigger({ type: 'n8n-nodes-base.scheduleTrigger', version: 1.2, config: { name: 'De hora em hora', parameters: { rule: { interval: [{ field: 'cronExpression', expression: '30 * * * *' }] } } } });

const agendar = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Agendar rotativos', parameters: { operation: 'executeQuery', query: 'select email_rotativo_agendar(false) as r', options: {} }, credentials: PG } });

const filtrar = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Precisa avisar?', parameters: { jsCode: `// Avisa quando agendou (resumo) ou quando segurou por bounce. Nos outros casos nao faz nada.
const r = $input.first().json.r || {};
if (r.ok) return [{ json: { chave: 'rotativo-' + r.ref, minutos: 600, texto: '📧 Emails rotativos agendados (' + r.ref + '): ' + r.agendados + ' para as 10h. Lote ' + r.lote + (r.rodada_anterior ? ', bounce da rodada anterior ' + r.taxa_bounce_anterior + '%' : '') + '.' } }];
if (String(r.motivo || '').startsWith('segurado')) return [{ json: { chave: 'rotativo-segurado', minutos: 600, texto: '⚠️ Emails rotativos SEGURADOS: bounce de ' + r.taxa + '% na rodada ' + r.rodada + ' (' + r.bounces + ' de ' + r.enviados + '). Nada foi agendado hoje.' } }];
return [];` } } });

const alerta = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'Avisar Telegram', parameters: { method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', sendBody: true, specifyBody: 'json', jsonBody: expr('{{ JSON.stringify({ chave: $json.chave, texto: $json.texto, minutos: $json.minutos }) }}'), options: {} }, onError: 'continueRegularOutput' } });

export default workflow('email-rotativos', '[Email] Rotativos (ter e sex)')
  .add(cron).to(agendar).to(filtrar).to(alerta);

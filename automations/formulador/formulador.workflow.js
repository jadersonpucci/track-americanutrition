// n8n: "AN - Formulador (site + API)". GET /webhook/formulador entrega a pagina (formulador_config.html);
// POST /webhook/formulador-api chama formulador_api(jsonb): senha (hash em formulador_config), listar, salvar, excluir,
// comp_salvar, comp_reset. Tabelas: formulador_formulas, formulador_composicoes (RLS ligado, sem policies).
import { workflow, node, trigger } from '@n8n/workflow-sdk';

const PG = { postgres: { id: 'wXEAOLDYpG7MuiLL', name: 'Postgres account' } };

const wPag = trigger({ type: 'n8n-nodes-base.webhook', version: 2.1, config: { name: 'Pagina', parameters: { httpMethod: 'GET', path: 'formulador', responseMode: 'responseNode', options: {} } } });
const lerHtml = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Ler HTML', credentials: PG, parameters: { operation: 'executeQuery', query: "select valor as html from formulador_config where chave = 'html'", options: {} } } });
const rPag = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.4, config: { name: 'Responder pagina', parameters: { respondWith: 'text', responseBody: '={{ $json.html }}', options: { responseHeaders: { entries: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }, { name: 'Cache-Control', value: 'no-store' }, { name: 'X-Robots-Tag', value: 'noindex' }] } } } } });

const wApi = trigger({ type: 'n8n-nodes-base.webhook', version: 2.1, config: { name: 'API', parameters: { httpMethod: 'POST', path: 'formulador-api', responseMode: 'responseNode', options: { allowedOrigins: '*' } } } });
const api = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'formulador_api', credentials: PG, parameters: { operation: 'executeQuery', query: 'select formulador_api($1::jsonb) as r', options: { queryReplacement: '={{ [JSON.stringify($json.body || {})] }}' } } } });
const rApi = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.4, config: { name: 'Responder API', parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify($json.r) }}', options: { responseHeaders: { entries: [{ name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Cache-Control', value: 'no-store' }] } } } } });

export default workflow('an-formulador', 'AN - Formulador (site + API)', { settings: { executionOrder: 'v1' } })
  .add(wPag).to(lerHtml).to(rPag)
  .add(wApi).to(api).to(rApi);

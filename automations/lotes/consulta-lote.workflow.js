// [Lotes] Consulta de lote (QR Code do rótulo) — 15/12/2026
// GET /webhook/lote?l=9821US&o=qr  →  JSON do lote (lote_consulta() em automations/lotes/lotes.sql).
// Chamado pela página americanutrition.com/pages/lote (template page.lote do tema).
// Cada chamada fica registrada em lote_consultas (codigo, encontrado, origem, user-agent).
import { workflow, node, trigger } from '@n8n/workflow-sdk';

const PG = { postgres: { id: 'wXEAOLDYpG7MuiLL', name: 'Postgres account' } };

const hook = trigger({ type: 'n8n-nodes-base.webhook', version: 2.1, config: { name: 'GET /lote', parameters: {
  httpMethod: 'GET', path: 'lote', responseMode: 'lastNode', responseData: 'firstEntryJson',
  options: { allowedOrigins: '*', ignoreBots: true, responseHeaders: { entries: [{ name: 'Cache-Control', value: 'no-store' }] } } } },
  output: [{ query: { l: '9821US', o: 'qr' }, headers: { 'user-agent': 'x' } }] });

const consulta = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Consultar lote', credentials: PG, parameters: {
  operation: 'executeQuery', query: 'select lote_consulta($1, $2, $3) as r',
  options: { queryReplacement: "={{ [String($json.query.l || '').slice(0, 40), ($json.query.o === 'digitado' ? 'digitado' : 'qr'), String(($json.headers || {})['user-agent'] || '').slice(0, 300)] }}" } } },
  output: [{ r: { ok: true } }] });

const saida = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Resposta', parameters: { mode: 'runOnceForAllItems',
  jsCode: "const r = ($input.first() || { json: {} }).json.r;\nreturn [{ json: r || { ok: false, motivo: 'erro' } }];" } },
  output: [{ ok: true }] });

export default workflow('lotes-consulta', '[Lotes] Consulta de lote (QR do rótulo)')
  .add(hook).to(consulta).to(saida);

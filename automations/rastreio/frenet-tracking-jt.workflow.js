// [Rastreio] Frenet tracking J&T (12/12/2026). POST /webhook/rastreio/frenet-jt { codigo } com header x-an-interno.
// Etiqueta J&T emitida pela Frenet (codigo 888 + 12 digitos) nao existe na conta do Envia, e o motor do rastreio
// (America Nutrition - Rastreio Personalizado v3, Pobps91zvSWe9wCA) caia nos Correios: a pagina mostrava
// "Correios / Em processamento" para pacote ja entregue (AN-16377, entregue em 10/11 em Guarabira/PB) e o Rastreio
// Proativo avisava a cliente todo dia que o pedido estava parado. Este fluxo consulta a API de rastreio da Frenet
// (credencial "Frenet API" do n8n; o token nao entra no codigo) e devolve a resposta crua; quem normaliza e o v3.
// Chamado so pelo v3 (no "Frenet - Tracking J&T"). O header x-an-interno so evita chamada de fora; o dado e o mesmo
// que o site da J&T mostra.
import { workflow, node, trigger, ifElse } from '@n8n/workflow-sdk';

const FR = { httpCustomAuth: { id: '0mnc1tIhYQSmh8L6', name: 'Frenet API' } };

const entrada = trigger({ type: 'n8n-nodes-base.webhook', version: 2, config: { name: 'Webhook', parameters: { httpMethod: 'POST', path: 'rastreio/frenet-jt', responseMode: 'responseNode', options: {} } } });

const validar = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Validar', parameters: { mode: 'runOnceForAllItems', jsCode: `
const w = $input.first().json;
const h = w.headers || {};
const b = w.body || {};
const codigo = String(b.codigo || '').replace(/\\s+/g, '').trim();
const ok = String(h['x-an-interno'] || '') === '<X_AN_INTERNO>' && /^888\\d{12}$/.test(codigo);
return [{ json: { ok, codigo } }];
` } } });

const pode = ifElse({ version: 2.2, config: { name: 'Pode consultar?', parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [{ id: 'c1', leftValue: '={{ $json.ok }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {} } } });

const frenet = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'Frenet - Tracking', credentials: FR, onError: 'continueRegularOutput', parameters: { method: 'POST', url: 'https://api.frenet.com.br/tracking/trackinginfo', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth', sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ ShippingServiceCode: 'JTE_INT', TrackingNumber: $json.codigo }) }}", options: { response: { response: { neverError: true } }, timeout: 12000 } } } });

const responder = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1, config: { name: 'Resposta', parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify($json || {}) }}', options: {} } } });

const recusar = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1, config: { name: 'Recusa', parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify({ erro: "nao autorizado ou codigo invalido" }) }}', options: { responseCode: 403 } } } });

export default workflow('rastreio-frenet-jt', '[Rastreio] Frenet tracking J&T')
  .add(entrada).to(validar).to(pode.onTrue(frenet.to(responder)).onFalse(recusar));

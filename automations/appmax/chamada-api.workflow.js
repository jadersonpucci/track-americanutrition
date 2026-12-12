// AppMax · Chamada API (sub-workflow). Unico lugar que fala com a API da AppMax.
// Entrada (passthrough): { env: 'sandbox'|'producao', method: 'GET'|'POST'|'PATCH', path: '/v1/...', body?: {...} }.
// Sem path (passo anterior falhou) devolve { ok:false, pulado:true, erro } sem chamar nada.
// Credenciais OAuth2 (client_credentials) ficam no n8n: "AppMax Sandbox" e "AppMax Producao" (tipo OAuth2 API,
// Grant Type Client Credentials, Access Token URL https://auth[.sandbox]appmax.com.br/oauth2/token, Authentication: Body).
// Saida: { ok, status, data, erro, erros, raw, _in } (raw = corpo da resposta; _in = a entrada, para o proximo passo).
import { workflow, node, trigger, ifElse, newCredential } from '@n8n/workflow-sdk';

const entrada = trigger({ type: 'n8n-nodes-base.executeWorkflowTrigger', version: 1.2, config: { name: 'Entrada', parameters: { inputSource: 'passthrough' } } });

const preparar = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Preparar', parameters: { jsCode: `
const j = $input.first().json || {};
const env = j.env === 'producao' ? 'producao' : 'sandbox';
const base = env === 'producao' ? 'https://api.appmax.com.br' : 'https://api.sandboxappmax.com.br';
const path = String(j.path || '');
const metodo = String(j.method || 'GET').toUpperCase();
return [{ json: { env, url: path ? base + path : '', metodo, temCorpo: metodo !== 'GET' && j.body != null, corpo: j.body == null ? {} : j.body, chamar: !!path && /^\\/v1\\//.test(path), _in: j } }];
` } } });

const vaiChamar = ifElse({ version: 2.2, config: { name: 'Chamar?', parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [{ leftValue: '={{ $json.chamar }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {} } } });

const ehProd = ifElse({ version: 2.2, config: { name: 'Producao?', parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [{ leftValue: '={{ $json.env }}', rightValue: 'producao', operator: { type: 'string', operation: 'equals' } }], combinator: 'and' }, options: {} } } });

const httpParams = {
  method: '={{ $json.metodo }}',
  url: '={{ $json.url }}',
  authentication: 'genericCredentialType',
  genericAuthType: 'oAuth2Api',
  sendHeaders: true,
  headerParameters: { parameters: [{ name: 'Accept', value: 'application/json' }] },
  sendBody: '={{ $json.temCorpo }}',
  contentType: 'json',
  specifyBody: 'json',
  jsonBody: '={{ JSON.stringify($json.corpo) }}',
  options: { response: { response: { fullResponse: true, neverError: true } }, timeout: 45000 }
};
const httpProd = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'AppMax Producao', credentials: { oAuth2Api: newCredential('AppMax Producao') }, parameters: httpParams, onError: 'continueRegularOutput' } });
const httpSand = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'AppMax Sandbox', credentials: { oAuth2Api: newCredential('AppMax Sandbox') }, parameters: httpParams, onError: 'continueRegularOutput' } });

const normalizar = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Normalizar', parameters: { jsCode: `
const r = $input.first().json || {};
const inn = $('Preparar').first().json._in || {};
const status = Number(r.statusCode || 0);
let b = r.body;
if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = { texto: b.slice(0, 500) }; } }
b = b || {};
const err = b.error || {};
const erro = r.error ? String(r.error.message || r.error).slice(0, 300) : (status >= 300 || !status ? String(err.message || b.message || ('HTTP ' + status)).slice(0, 300) : null);
return [{ json: { ok: status >= 200 && status < 300, status, data: b.data !== undefined ? b.data : b, erro, erros: b.errors || err.errors || null, raw: b, _in: inn } }];
` } } });

const pulado = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Pulado', parameters: { jsCode: `
const p = $input.first().json || {};
const inn = p._in || {};
return [{ json: { ok: false, pulado: true, status: 0, data: null, erro: String(inn.erro || 'passo anterior falhou'), erros: null, raw: null, _in: inn } }];
` } } });

export default workflow('appmax-chamada-api', 'AppMax · Chamada API')
  .add(entrada)
  .to(preparar)
  .to(vaiChamar
    .onTrue(ehProd.onTrue(httpProd.to(normalizar)).onFalse(httpSand.to(normalizar)))
    .onFalse(pulado));

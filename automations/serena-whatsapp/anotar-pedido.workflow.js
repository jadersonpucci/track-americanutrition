// [Serena Tool] Anotar Pedido (30/11/2026, pedido do Jaderson). POST /webhook/serena-anotar-pedido, via ROUTER (acao anotar_pedido).
// Workflow n8n hjPWAwK7zSLUvvKn (publicado em 30/11/2026).
// Pedido simples do cliente sobre um pedido que ainda nao saiu (avisar antes da entrega, ligar antes, deixar na portaria,
// ponto de referencia, horario) a Serena mesma registra na nota do pedido, sem passar para a equipe.
// Caso que originou: cliente pediu "avisar no WhatsApp antes da entrega"; a Serena encaminhou para a equipe, pausou 12h
// e ninguem respondeu.
// Regras: acha o pedido pelo numero (AN-xxxxx); nao anota em pedido cancelado ou ja enviado (a nota nao chega mais na
// expedicao; a Serena explica e, se precisar, escala). Acrescenta uma linha na nota (nao apaga o que existe), poe a tag
// OBS CLIENTE e avisa a equipe no Telegram (serena-alerta).
import { workflow, node, trigger, ifElse, expr } from '@n8n/workflow-sdk';

const SHOP = { httpHeaderAuth: { id: 'PfA2Ma8qJgHpsO2e', name: 'Shopify API Token' } };
const GQL = 'https://39c4f8-2.myshopify.com/admin/api/2026-04/graphql.json';

const entrada = trigger({ type: 'n8n-nodes-base.webhook', version: 2, config: { name: 'Webhook', parameters: { httpMethod: 'POST', path: 'serena-anotar-pedido', responseMode: 'responseNode', options: {} } } });

const buscar = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'Buscar pedido', credentials: SHOP, parameters: { method: 'POST', url: GQL, authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendBody: true, specifyBody: 'json',
  jsonBody: expr("{{ JSON.stringify({ query: 'query($q:String){ orders(first:3, query:$q){ nodes{ id name note tags cancelledAt displayFulfillmentStatus displayFinancialStatus } } }', variables: { q: 'name:AN-' + ((String((($json.body || $json).numero_pedido) || (($json.body || $json).pedido) || '').match(/\\d{4,6}/) || ['0'])[0]) } }) }}"), options: { timeout: 20000 } } } });

const decidir = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Decidir', parameters: { mode: 'runOnceForAllItems', jsCode: `
const w = $('Webhook').first().json;
const b = w.body || w;
const obs = String(b.observacao || b.obs || b.nota || b.motivo || '').replace(/\\s+/g, ' ').trim().slice(0, 300);
const dig = (String(b.numero_pedido || b.pedido || '').match(/\\d{4,6}/) || [])[0] || '';
const nodes = ((($input.first().json.data || {}).orders || {}).nodes) || [];
const o = nodes.find((n) => n && n.name === 'AN-' + dig) || null;
let ok = false, resultado = '';
if (!dig) resultado = 'Faltou o numero do pedido (AN-xxxxx). Busque o pedido pelo telefone (buscar_pedido_telefone) ou pergunte ao cliente, e chame anotar_pedido de novo.';
else if (!obs) resultado = 'Faltou o texto da observacao (campo observacao).';
else if (!o) resultado = 'Nao achei o pedido AN-' + dig + '. Confira o numero com o cliente.';
else if (o.cancelledAt) resultado = 'O pedido ' + o.name + ' esta cancelado; nao da para anotar.';
else if (/^(FULFILLED|IN_TRANSIT|OUT_FOR_DELIVERY|DELIVERED|ATTEMPTED_DELIVERY)$/.test(String(o.displayFulfillmentStatus || ''))) resultado = 'O pedido ' + o.name + ' ja foi enviado: a observacao nao chega mais na expedicao nem na transportadora. Explique isso ao cliente com gentileza; so use escalar_humano se ele precisar de algo que a equipe resolva.';
else ok = true;
const br = new Date(Date.now() - 3 * 3600000).toISOString();
const quando = br.slice(8, 10) + '/' + br.slice(5, 7) + ' ' + br.slice(11, 16);
const linha = 'Cliente pediu (WhatsApp, via Serena, ' + quando + '): ' + obs;
const ja = !!(o && o.note && o.note.indexOf(obs) >= 0);
const note = (o && o.note) ? (o.note + String.fromCharCode(10) + linha) : linha;
return [{ json: { ok: ok && !ja, ja_anotado: ok && ja, resultado: ok && ja ? ('Essa observacao ja estava anotada no pedido ' + o.name + '. Pode confirmar ao cliente que esta registrado.') : resultado, id: o ? o.id : null, pedido: o ? o.name : ('AN-' + dig), status: o ? o.displayFulfillmentStatus : null, obs, note } }];
` } } });

const pode = ifElse({ version: 2.2, config: { name: 'Pode anotar?', parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [{ id: 'c1', leftValue: '={{ $json.ok }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: { looseTypeValidation: true } } } });

const gravar = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'Gravar nota', credentials: SHOP, parameters: { method: 'POST', url: GQL, authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendBody: true, specifyBody: 'json',
  jsonBody: expr("{{ JSON.stringify({ query: 'mutation($id:ID!,$note:String!,$tags:[String!]!){ a: orderUpdate(input:{id:$id, note:$note}){ order{ id } userErrors{ field message } } b: tagsAdd(id:$id, tags:$tags){ userErrors{ message } } }', variables: { id: $json.id, note: $json.note, tags: ['OBS CLIENTE'] } }) }}"), options: { timeout: 20000 } } } });

const confirmar = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Confirmar e avisar', parameters: { mode: 'runOnceForAllItems', jsCode: `
const d = $('Decidir').first().json;
const r = $input.first().json || {};
const erros = ((((r.data || {}).a || {}).userErrors) || []).concat((((r.data || {}).b || {}).userErrors) || []).concat(r.errors || []);
const ok = !!(((r.data || {}).a || {}).order) && !erros.length;
const texto = ok
  ? '📝 A Serena anotou no pedido ' + d.pedido + ' a pedido do cliente: "' + d.obs + '". Ja esta na nota do pedido (tag OBS CLIENTE).'
  : '⚠️ A Serena tentou anotar no pedido ' + d.pedido + ' e falhou: "' + d.obs + '". Anotar a mao. ' + JSON.stringify(erros).slice(0, 300);
try { await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 8000, body: { chave: 'obs-' + d.pedido + '-' + Date.now(), minutos: 1, texto } }); } catch (e) {}
return [{ json: ok
  ? { sucesso: true, pedido: d.pedido, resultado: 'Anotei no pedido ' + d.pedido + ': "' + d.obs + '". A equipe de separacao e expedicao le essa observacao antes de enviar. Confirme ao cliente que ficou registrado, sem prometer o que depende da transportadora.' }
  : { sucesso: false, pedido: d.pedido, resultado: 'Nao consegui gravar agora. A equipe ja foi avisada e vai anotar; diga ao cliente que ficou registrado com a equipe.' } }];
` } } });

const responderOk = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1, config: { name: 'Resposta', parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify($json) }}', options: {} } } });
const responderNao = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1, config: { name: 'Resposta sem anotar', parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify({ sucesso: !!$json.ja_anotado, pedido: $json.pedido, resultado: $json.resultado }) }}', options: {} } } });

export default workflow('serena-anotar-pedido', '[Serena Tool] Anotar Pedido')
  .add(entrada).to(buscar).to(decidir).to(pode.onTrue(gravar.to(confirmar).to(responderOk)).onFalse(responderNao));

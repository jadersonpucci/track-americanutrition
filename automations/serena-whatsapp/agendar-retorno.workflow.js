// [Serena Tool] Agendar Retorno (12/12/2026, Fase 2 do plano "Serena vendedora"). POST /webhook/serena-agendar-retorno,
// via ROUTER (acao agendar_retorno). A acao entra no enum da ferramenta pelo passthrough (nodes/passthrough-preparar-req.js).
// Por que existe: a Serena prometia "te chamo amanha", "te aviso dia 15" e o cliente dizia "recebo dia 5, ai compro",
// mas nada guardava a data. No estudo de 09-11/2026 so 22% das promessas de retorno foram cumpridas e 12% das datas
// ditas pelo cliente viraram contato. Aqui a data vira um agendamento em serena_retornos; quem manda a mensagem no dia
// e o "[Serena] Retornos agendados" (retornos-agendados.workflow.js), pelo Core proativo e pelo envio do Samuel.
// Dados (campo dados da ferramenta): { telefone: "+55...", quando: "AAAA-MM-DD" ou "AAAA-MM-DD HH:MM", motivo: "..." }.
// Seguranca: so agenda para um contato que mandou mensagem nas ultimas 6 horas (a conversa que esta acontecendo);
// numero de teste do sandbox (+5500000000...) grava com status 'teste' e nunca e enviado.
import { workflow, node, trigger } from '@n8n/workflow-sdk';

const PG = { postgres: { id: 'wXEAOLDYpG7MuiLL', name: 'Postgres account' } };

const entrada = trigger({ type: 'n8n-nodes-base.webhook', version: 2, config: { name: 'Webhook', parameters: { httpMethod: 'POST', path: 'serena-agendar-retorno', responseMode: 'responseNode', options: {} } } });

const validar = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Validar', parameters: { mode: 'runOnceForAllItems', jsCode: `
const w = $input.first().json;
const b = w.body || w;
const E = (v) => "'" + String(v).replace(/'/g, "''") + "'";
const erro = (msg) => [{ json: { sql: 'select jsonb_build_object(' + E('sucesso') + ', false, ' + E('resultado') + ', ' + E(msg) + ') as r' } }];
const tel = String(b.telefone || b.whatsapp || '').replace(/\\D/g, '');
const motivo = String(b.motivo || b.observacao || '').replace(/\\s+/g, ' ').trim().slice(0, 300);
const canal = String(b.canal || '').slice(0, 20);
if (!tel || tel.length < 10) return erro('Falta o telefone. Passe em telefone exatamente o numero da linha "Telefone do cliente" do contexto. Sem telefone (conversa fora do WhatsApp) nao da para agendar: diga ao cliente que e so chamar aqui quando quiser.');
if (motivo.length < 5) return erro('Falta o motivo (campo motivo): o que foi combinado, em uma frase. Ex.: "cliente recebe o salario dia 5 e quer fechar o ImunoFosfo 90".');
// data: AAAA-MM-DD [HH:MM], DD/MM[/AAAA] [HH:MM ou HHh], "amanha"
const q = String(b.quando || b.data || '').trim().toLowerCase();
const agoraBR = new Date(Date.now() - 3 * 3600000);
let y = agoraBR.getUTCFullYear(), m = 0, d = 0, h = 10, mi = 0, temHora = false, mt;
if ((mt = q.match(/^(\\d{4})-(\\d{1,2})-(\\d{1,2})(?:[ t]+(\\d{1,2})(?:[:h](\\d{2}))?)?/))) { y = +mt[1]; m = +mt[2]; d = +mt[3]; if (mt[4]) { h = +mt[4]; mi = +(mt[5] || 0); temHora = true; } }
else if ((mt = q.match(/^(\\d{1,2})\\/(\\d{1,2})(?:\\/(\\d{2,4}))?(?:\\s+(?:as\\s+|às\\s+)?(\\d{1,2})(?:[:h](\\d{2})?)?)?/))) { d = +mt[1]; m = +mt[2]; if (mt[3]) y = (+mt[3] < 100 ? 2000 + +mt[3] : +mt[3]); else if (Date.UTC(y, m - 1, d) < Date.UTC(y, agoraBR.getUTCMonth(), agoraBR.getUTCDate())) y++; if (mt[4]) { h = +mt[4]; mi = +(mt[5] || 0); temHora = true; } }
else if (/^amanh/.test(q)) { const t = new Date(agoraBR.getTime() + 86400000); y = t.getUTCFullYear(); m = t.getUTCMonth() + 1; d = t.getUTCDate(); const hh = q.match(/(\\d{1,2})(?:[:h](\\d{2}))?/); if (hh) { h = +hh[1]; mi = +(hh[2] || 0); temHora = true; } }
if (!m || !d || m > 12 || d > 31) return erro('Nao entendi a data. Passe quando no formato AAAA-MM-DD (ou AAAA-MM-DD HH:MM), usando a data de HOJE do contexto como referencia.');
// so manda das 9h as 19h59 (horario de Brasilia)
if (h < 9) { h = 9; mi = 0; }
if (h >= 20) { h = 19; mi = 30; }
const ts = Date.UTC(y, m - 1, d, h + 3, mi);
const dt = new Date(ts);
if (dt.getUTCDate() !== new Date(Date.UTC(y, m - 1, d)).getUTCDate() || isNaN(ts)) return erro('Data invalida. Passe quando no formato AAAA-MM-DD.');
if (ts < Date.now() + 20 * 60000) return erro('Essa data ou horario ja passou (ou e daqui a menos de 20 minutos). Se o cliente quer falar agora, siga a conversa; senao, combine outra data.');
if (ts > Date.now() + 62 * 86400000) return erro('Data longe demais (mais de 60 dias). Combine uma data mais proxima ou diga que e so chamar aqui quando quiser.');
const DIAS = ['domingo', 'segunda-feira', 'terca-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sabado'];
const br = new Date(ts - 3 * 3600000);
const rotulo = DIAS[br.getUTCDay()] + ', ' + String(br.getUTCDate()).padStart(2, '0') + '/' + String(br.getUTCMonth() + 1).padStart(2, '0') + (temHora ? ' por volta das ' + br.getUTCHours() + 'h' + (br.getUTCMinutes() ? String(br.getUTCMinutes()).padStart(2, '0') : '') : '');
const okMsg = 'Retorno agendado para ' + rotulo + '. Diga ao cliente, em uma frase, que voce chama ele nesse dia' + (temHora ? '' : ' (sem prometer horario exato)') + '. Nao gere link nem PIX agora so por causa do retorno.';
const iso = new Date(ts).toISOString();
// sandbox: numeros +5500000000... gravam como teste e nunca sao enviados
if (/^5500000000/.test(tel)) return [{ json: { sql: 'with ins as (insert into serena_retornos (telefone, nome, quando, motivo, canal, status, detalhe) values (' + [E(tel), E('Sandbox'), E(iso) + '::timestamptz', E(motivo), E(canal || 'site'), E('teste'), E('numero de teste do sandbox')].join(', ') + ') returning id) select jsonb_build_object(' + E('sucesso') + ', true, ' + E('teste') + ', true, ' + E('resultado') + ', ' + E(okMsg) + ') as r from ins' } }];
let alt = '';
if (/^55\\d{2}9\\d{8}$/.test(tel)) alt = tel.slice(0, 4) + tel.slice(5);
else if (/^55\\d{2}\\d{8}$/.test(tel)) alt = tel.slice(0, 4) + '9' + tel.slice(4);
const tels = [E(tel)].concat(alt ? [E(alt)] : []).join(', ');
const sql = 'with c as (select ct.id, ct.nome from serena_contatos ct where regexp_replace(coalesce(ct.telefone, ' + E('') + '), ' + E('\\\\D') + ', ' + E('') + ', ' + E('g') + ') in (' + tels + ') and exists (select 1 from serena_mensagens m where m.contato_id = ct.id and m.papel = ' + E('cliente') + ' and m.criado_em > now() - interval ' + E('6 hours') + ') order by (select max(m2.criado_em) from serena_mensagens m2 where m2.contato_id = ct.id) desc nulls last limit 1), ' +
  'sub as (update serena_retornos set status = ' + E('substituido') + ', detalhe = ' + E('novo retorno agendado na conversa') + ' where status = ' + E('agendado') + ' and telefone in (' + tels + ') and exists (select 1 from c) returning id), ' +
  'ins as (insert into serena_retornos (contato_id, telefone, nome, quando, motivo, canal) select c.id, ' + E(tel) + ', c.nome, ' + E(iso) + '::timestamptz, ' + E(motivo) + ', ' + E(canal || 'whatsapp') + ' from c returning id) ' +
  'select case when exists (select 1 from ins) then jsonb_build_object(' + E('sucesso') + ', true, ' + E('id') + ', (select id from ins), ' + E('substituiu') + ', (select count(*) from sub), ' + E('resultado') + ', ' + E(okMsg) + ') ' +
  'else jsonb_build_object(' + E('sucesso') + ', false, ' + E('resultado') + ', ' + E('Nao achei esta conversa pelo telefone informado. Passe em telefone exatamente o numero da linha "Telefone do cliente" do contexto. Se nao der, nao prometa retorno: diga que e so chamar aqui quando quiser.') + ') end as r';
return [{ json: { sql } }];
` } } });

const gravar = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Gravar', credentials: PG, parameters: { operation: 'executeQuery', query: '={{ $json.sql }}', options: {} } } });

const responder = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1, config: { name: 'Resposta', parameters: { respondWith: 'json', responseBody: "={{ JSON.stringify($json.r || { sucesso: false, resultado: 'Nao consegui agendar agora. Nao prometa retorno: diga que e so chamar aqui quando quiser.' }) }}", options: {} } } });

export default workflow('serena-agendar-retorno', '[Serena Tool] Agendar Retorno')
  .add(entrada).to(validar).to(gravar).to(responder);

// [Terapeutas] Cadastro de parceiros (01/12/2026, pedido do Jaderson). Workflow n8n: ver README.md desta pasta.
// GET  /webhook/terapeutas          -> pagina (HTML em paginas_html, slug 'terapeutas'; fonte em pagina.html)
// POST /webhook/terapeutas-cadastro -> valida, grava em terapeutas_cadastro, bloqueia o WhatsApp do terapeuta para a Serena
//                                      (serena_wpp_bloqueados) e manda no Telegram (grupo Alertas) o card com os botoes
//                                      Aprovar / Recusar (callback "ter:ap:<id>" / "ter:rc:<id>")
// POST /webhook/terapeutas-botao    -> recebe o clique repassado pelo "Serena | Telegram" (no "Botao Terapeuta"): decide,
//                                      ao aprovar cria o afiliado e manda o link no WhatsApp do terapeuta (Envio Samuel),
//                                      responde o clique e edita o card com o resultado
// GET  /webhook/terapeutas-decidir  -> reserva pela web (?id&t&acao, &ok=1 executa), mesmo efeito do botao
// cron 5 min                        -> terapeuta cadastrado escreveu no WhatsApp: avisa a equipe (a Serena nao responde)
// <TER_BTN_TOKEN> = segredo compartilhado com o no "Botao Terapeuta"; o valor real fica so no n8n.
import { workflow, node, trigger, ifElse } from '@n8n/workflow-sdk';

const PG = { postgres: { id: 'wXEAOLDYpG7MuiLL', name: 'Postgres account' } };
const TG = { telegramApi: { id: '5FInpXVy62zrG60P', name: 'Telegram account' } };
const ALERTAS_CHAT = '-1003766435449';
const ALERTAS_TOPICO = 289;
const HTML_HEADERS = { entries: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }, { name: 'Cache-Control', value: 'no-store' }] };

// SQL da decisao, usado pelo botao e pela web. $1 id, $2 token (ou '__botao__'), $3 acao, $4 '1' executa
const SQL_DECIDIR = "with t as (select * from terapeutas_cadastro where id = $1::bigint and ($2 = '__botao__' or token_decisao::text = $2)), arr as (select regexp_split_to_array(trim(upper(regexp_replace(translate(t.nome, 'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ', 'aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN'), '[^A-Za-z ]', '', 'g'))), '\\s+') a, regexp_split_to_array(trim(t.nome), '\\s+') n from t), base as (select left(a[1] || case when array_length(a, 1) > 1 then a[array_length(a, 1)] else '' end, 14) b, n[1] || case when array_length(n, 1) > 1 then ' ' || n[array_length(n, 1)] else '' end nome_curto from arr), ref as (select coalesce((select b from base where not exists (select 1 from afiliados where upper(ref_code) = (select b from base))), (select (select b from base) || g from generate_series(2, 99) g where not exists (select 1 from afiliados where upper(ref_code) = (select b from base) || g) order by g limit 1)) r), email_dup as (select exists (select 1 from afiliados a, t where lower(a.email) = lower(t.email)) d), pode as (select t.* from t where t.status = 'pendente' and $4 = '1'), ins as (insert into afiliados (nome, nome_completo, email, telefone, ref_code, cupom_code, cupom_percentual, tag_afiliado, comissao_tipo, comissao_valor, tier, status, is_super, observacoes) select (select nome_curto from base), p.nome, lower(p.email), null, (select r from ref), null, 0, left('AF: ' || p.nome, 60), 'percent', 0, 'bronze', 'active', false, 'Terapeuta parceiro(a) aprovado(a) pelo cadastro /terapeutas (#' || p.id || ', ' || to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY') || '). Sem cupom, comissao 0% (ajustar caso a caso). WhatsApp ' || p.whatsapp || ' fora do campo telefone para nao receber os avisos automaticos de comissao.' from pode p where $3 = 'aprovar' and not (select d from email_dup) returning id, ref_code), up as (update terapeutas_cadastro c set status = case when $3 = 'aprovar' then 'aprovado' else 'recusado' end, afiliado_id = (select id from ins), ref_code = (select ref_code from ins), decidido_em = now() from pode where c.id = pode.id and ($3 = 'recusar' or exists (select 1 from ins)) returning c.status) select (select row_to_json(t) from t) as cad, (select status from up) as novo_status, (select ref_code from ins) as ref, (select d from email_dup) as email_dup, (select r from ref) as ref_sugerido";

// mensagem aprovada pelo Jaderson (01/12/2026), enviada pelo WhatsApp da America Nutrition ao aprovar
const JS_WHATS = `
async function mandarWhats(self, c, ref) {
  const primeiro = String(c.nome || '').split(' ')[0];
  const NL2 = String.fromCharCode(10, 10);
  const text = 'Olá, ' + primeiro + '! Aqui é da America Nutrition. Seu cadastro de terapeuta parceiro(a) foi aprovado. 🎉' + NL2
    + 'Este é o seu link exclusivo para indicar nossos produtos: https://www.americanutrition.com/?ref=' + ref + NL2
    + 'Para indicar um produto específico, abra a página dele no site e acrescente ?ref=' + ref + ' no fim do endereço. Qualquer dúvida, fale com a gente por aqui.';
  try {
    const r = await self.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-samuel-enviar', json: true, timeout: 60000, body: { number: c.whatsapp, text, delay: 1200, autor: 'terapeutas' } });
    return { ok: !!(r && r.ok), text, erro: (r && r.ok) ? '' : JSON.stringify(r || {}).slice(0, 160) };
  } catch (e) { return { ok: false, text, erro: String(e.message || e).slice(0, 160) }; }
}
`;

// ---------- pagina ----------
const getPagina = trigger({ type: 'n8n-nodes-base.webhook', version: 2, config: { name: 'GET terapeutas', parameters: { httpMethod: 'GET', path: 'terapeutas', responseMode: 'responseNode', options: {} } } });
const lerPagina = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Ler pagina', credentials: PG, parameters: { operation: 'executeQuery', query: "select html from paginas_html where slug = 'terapeutas' limit 1" } } });
const respPagina = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.1, config: { name: 'Responder pagina', parameters: { respondWith: 'text', responseBody: '={{ $json.html }}', options: { responseHeaders: HTML_HEADERS } } } });

// ---------- cadastro ----------
const postCad = trigger({ type: 'n8n-nodes-base.webhook', version: 2, config: { name: 'POST cadastro', parameters: { httpMethod: 'POST', path: 'terapeutas-cadastro', responseMode: 'responseNode', options: {} } } });
const validar = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Validar', parameters: { mode: 'runOnceForAllItems', jsCode: `
const w = $input.first().json; const b = w.body || {}; const h = w.headers || {};
const dig = (s) => String(s || '').replace(/\\D/g, '');
const txt = (s, n) => String(s == null ? '' : s).replace(/[\\u0000-\\u001f]/g, ' ').replace(/\\s+/g, ' ').trim().slice(0, n);
function cpfOk(c) { c = dig(c); if (c.length !== 11 || /^(\\d)\\1+$/.test(c)) return false;
  for (let t = 9; t < 11; t++) { let s = 0; for (let i = 0; i < t; i++) s += +c[i] * (t + 1 - i); if (+c[t] !== ((10 * s) % 11) % 10) return false; } return true; }
const d = {
  nome: txt(b.nome, 120), email: txt(b.email, 160).toLowerCase(), whatsapp: dig(b.whatsapp).slice(0, 13), cpf: dig(b.cpf),
  instagram: txt(b.instagram, 60).replace(/^@?/, '@').replace(/^@$/, ''), especialidade: txt(b.especialidade, 60), conselho: txt(b.conselho, 20),
  registro: txt(b.registro, 30), cidade: txt(b.cidade, 80), uf: txt(b.uf, 2).toUpperCase(), atendimento: txt(b.atendimento, 30), mensagem: txt(b.mensagem, 800),
  ip: txt(h['cf-connecting-ip'] || h['x-real-ip'] || h['x-forwarded-for'] || '', 60), ua: txt(h['user-agent'], 300)
};
let erro = '';
if (txt(b.site, 50)) return [{ json: { valido: false, robo: true, erro: '' } }];
if (d.nome.split(' ').length < 2 || d.nome.length < 5) erro = 'Informe seu nome completo.';
else if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(d.email)) erro = 'E-mail inválido.';
else if (d.whatsapp.length < 10) erro = 'Informe o WhatsApp com DDD.';
else if (!cpfOk(d.cpf)) erro = 'CPF inválido.';
else if (!d.especialidade || d.especialidade === 'Outra' || d.especialidade === 'Outra:') erro = 'Informe sua especialidade.';
else if (d.conselho && !d.registro) erro = 'Informe o número do registro no conselho.';
else if (!d.cidade || !/^[A-Z]{2}$/.test(d.uf)) erro = 'Informe cidade e UF.';
else if (!d.atendimento) erro = 'Escolha como você atende.';
else if (b.aceite !== true) erro = 'Para enviar, marque a autorização de uso dos dados.';
if (d.whatsapp.length >= 10 && d.whatsapp.length <= 11) d.whatsapp = '55' + d.whatsapp;
return [{ json: { valido: !erro, robo: false, erro, p: JSON.stringify(d), d } }];
` } } });
const ehValido = ifElse({ version: 2.2, config: { name: 'Valido?', parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [{ id: 'v1', leftValue: '={{ $json.valido }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: { looseTypeValidation: true } } } });
const gravar = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Gravar cadastro', credentials: PG, parameters: { operation: 'executeQuery',
  query: "with d as (select $1::jsonb j), lim as (select count(*) n from terapeutas_cadastro c, d where coalesce(d.j->>'ip', '') <> '' and c.ip = d.j->>'ip' and c.criado_em > now() - interval '1 hour'), ins as (insert into terapeutas_cadastro (nome, email, whatsapp, cpf, instagram, conselho, registro, especialidade, cidade, uf, atendimento, mensagem, aceite_termos, ip, user_agent) select j->>'nome', j->>'email', j->>'whatsapp', j->>'cpf', nullif(j->>'instagram', ''), nullif(j->>'conselho', ''), nullif(j->>'registro', ''), j->>'especialidade', j->>'cidade', j->>'uf', j->>'atendimento', nullif(j->>'mensagem', ''), true, nullif(j->>'ip', ''), nullif(j->>'ua', '') from d, lim where lim.n < 5 on conflict do nothing returning id, whatsapp), bloq as (insert into serena_wpp_bloqueados (telefone, motivo, criado_por, criado_em, detalhe) select ins.whatsapp, 'terapeuta parceiro', 'terapeutas', now(), 'cadastro de terapeuta #' || ins.id || ': a Serena nao responde; a equipe e avisada no Telegram' from ins where not exists (select 1 from serena_wpp_bloqueados b where b.telefone = ins.whatsapp) returning 1) select (select id from ins) as id, (select count(*) from bloq) as bloqueado, (select n from lim) as n_ip, exists (select 1 from terapeutas_cadastro c, d where c.cpf = d.j->>'cpf' and c.status in ('pendente', 'aprovado')) as cpf_existe",
  options: { queryReplacement: '={{ [$json.p] }}' } } } });
const montarCard = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Montar card', parameters: { mode: 'runOnceForAllItems', jsCode: `
const r = $input.first().json || {}; const d = $('Validar').first().json.d || {};
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const NL = String.fromCharCode(10);
let resposta;
if (r.id) resposta = { ok: true, mensagem: 'Obrigado! Nossa equipe vai analisar seu cadastro e falar com você pelo WhatsApp.' };
else if (r.cpf_existe) resposta = { ok: true, mensagem: 'Já recebemos um cadastro com este CPF. Nossa equipe vai falar com você pelo WhatsApp.' };
else resposta = { ok: false, erro: 'Muitas tentativas seguidas. Tente de novo mais tarde.' };
const texto = r.id ? ('🩺 <b>Novo cadastro de terapeuta</b> (#' + r.id + ')' + NL + NL
  + '<b>' + esc(d.nome) + '</b>' + NL + esc(d.especialidade) + (d.conselho ? ' · ' + esc(d.conselho) + ' ' + esc(d.registro) : '') + NL
  + esc(d.cidade) + '/' + esc(d.uf) + ' · ' + esc(d.atendimento) + NL
  + 'WhatsApp: +' + esc(d.whatsapp) + NL + 'E-mail: ' + esc(d.email) + (d.instagram ? NL + 'Instagram: ' + esc(d.instagram) : '')
  + (d.mensagem ? NL + NL + '“' + esc(d.mensagem.slice(0, 400)) + '”' : '')
  + NL + NL + 'Ao aprovar, ele recebe o link no WhatsApp na hora. A Serena não responde este número.') : '';
return [{ json: { novo: !!r.id, id: String(r.id || ''), texto, resposta } }];
` } } });
const temNovo = ifElse({ version: 2.2, config: { name: 'Cadastro novo?', parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [{ id: 'n1', leftValue: '={{ $json.novo }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: { looseTypeValidation: true } } } });
const enviarCard = node({ type: 'n8n-nodes-base.telegram', version: 1.2, config: { name: 'Enviar card', credentials: TG, parameters: { resource: 'message', operation: 'sendMessage', chatId: ALERTAS_CHAT, text: '={{ $json.texto }}', replyMarkup: 'inlineKeyboard',
  inlineKeyboard: { rows: [{ row: { buttons: [{ text: '✅ Aprovar', additionalFields: { callback_data: '={{ "ter:ap:" + $json.id }}' } }, { text: '❌ Recusar', additionalFields: { callback_data: '={{ "ter:rc:" + $json.id }}' } }] } }] },
  additionalFields: { appendAttribution: false, parse_mode: 'HTML', disable_web_page_preview: true, message_thread_id: ALERTAS_TOPICO } }, onError: 'continueRegularOutput' } });
const respCad = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.1, config: { name: 'Responder cadastro', parameters: { respondWith: 'json', responseBody: "={{ JSON.stringify($('Montar card').first().json.resposta) }}", options: {} } } });
const respCad2 = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.1, config: { name: 'Responder sem card', parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify($json.resposta) }}', options: {} } } });
const respInval = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.1, config: { name: 'Responder invalido', parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify($json.robo ? { ok: true } : { ok: false, erro: $json.erro }) }}', options: {} } } });

// ---------- botao do Telegram ----------
const postBotao = trigger({ type: 'n8n-nodes-base.webhook', version: 2, config: { name: 'POST botao', parameters: { httpMethod: 'POST', path: 'terapeutas-botao', responseMode: 'responseNode', options: {} } } });
const lerClique = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Ler clique', parameters: { mode: 'runOnceForAllItems', jsCode: `
const b = ($input.first().json.body) || {};
if (String(b.t || '') !== '<TER_BTN_TOKEN>') return [{ json: { valido: false } }];
const cq = b.callback || {}; const m = String(cq.data || '').match(/^ter:(ap|rc):(\\d+)$/);
if (!m) return [{ json: { valido: false } }];
const msg = cq.message || {};
return [{ json: { valido: true, id: m[2], acao: m[1] === 'ap' ? 'aprovar' : 'recusar', quem: String((cq.from && (cq.from.first_name || cq.from.username)) || 'equipe').slice(0, 40),
  cqId: String(cq.id || ''), chatId: String((msg.chat && msg.chat.id) || ''), msgId: String(msg.message_id || ''), textoOriginal: String(msg.text || '').slice(0, 3500) } }];
` } } });
const cliqueValido = ifElse({ version: 2.2, config: { name: 'Clique valido?', parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [{ id: 'c1', leftValue: '={{ $json.valido }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: { looseTypeValidation: true } } } });
const decidirBotao = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Decidir (botao)', credentials: PG, parameters: { operation: 'executeQuery', query: SQL_DECIDIR,
  options: { queryReplacement: "={{ [$json.id, '__botao__', $json.acao, '1'] }}" } } } });
const executarBotao = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Executar (botao)', parameters: { mode: 'runOnceForAllItems', jsCode: JS_WHATS + `
const k = $('Ler clique').first().json; const r = $input.first().json || {}; const c = r.cad || null;
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const NL = String.fromCharCode(10);
let aviso, linha;
if (!c) { aviso = 'Cadastro não encontrado.'; linha = '⚠️ Cadastro não encontrado.'; }
else if (r.novo_status === 'aprovado') {
  const w = await mandarWhats(this, c, r.ref);
  aviso = w.ok ? 'Aprovado. Link enviado no WhatsApp.' : 'Aprovado, mas o WhatsApp falhou.';
  linha = '✅ <b>Aprovado por ' + esc(k.quem) + '</b>: link ?ref=' + esc(r.ref) + (w.ok ? ' enviado no WhatsApp.' : '. ⚠️ O WhatsApp não foi enviado (' + esc(w.erro) + '); mandar à mão.');
} else if (r.novo_status === 'recusado') { aviso = 'Recusado.'; linha = '❌ <b>Recusado por ' + esc(k.quem) + '</b>. O terapeuta não recebe aviso.'; }
else if (k.acao === 'aprovar' && r.email_dup && c.status === 'pendente') { aviso = 'Já existe representante com este e-mail.'; linha = '⚠️ Já existe um representante com este e-mail; nada foi criado.'; }
else { aviso = 'Este cadastro já foi ' + c.status + '.'; linha = 'ℹ️ Já estava ' + esc(c.status) + (c.ref_code ? ' (?ref=' + esc(c.ref_code) + ')' : '') + '.'; }
return [{ json: { cqId: k.cqId, chatId: k.chatId, msgId: k.msgId, aviso, texto: esc(k.textoOriginal) + NL + NL + linha } }];
` } } });
const responderClique = node({ type: 'n8n-nodes-base.telegram', version: 1.2, config: { name: 'Responder clique', credentials: TG, parameters: { resource: 'callback', operation: 'answerQuery', queryId: '={{ $json.cqId }}', additionalFields: { text: '={{ $json.aviso }}' } }, onError: 'continueRegularOutput' } });
const editarCard = node({ type: 'n8n-nodes-base.telegram', version: 1.2, config: { name: 'Editar card', credentials: TG, parameters: { resource: 'message', operation: 'editMessageText', messageType: 'message', chatId: "={{ $('Executar (botao)').first().json.chatId }}", messageId: "={{ $('Executar (botao)').first().json.msgId }}", text: "={{ $('Executar (botao)').first().json.texto }}", replyMarkup: 'none', additionalFields: { parse_mode: 'HTML', disable_web_page_preview: true } }, onError: 'continueRegularOutput' } });
const respBotao = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.1, config: { name: 'Responder botao', parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify({ ok: true }) }}', options: {} } } });
const respBotaoInv = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.1, config: { name: 'Responder botao invalido', parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify({ ok: false }) }}', options: { responseCode: 403 } } } });

// ---------- decisao pela web (reserva) ----------
const getDec = trigger({ type: 'n8n-nodes-base.webhook', version: 2, config: { name: 'GET decidir', parameters: { httpMethod: 'GET', path: 'terapeutas-decidir', responseMode: 'responseNode', options: {} } } });
const prep = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Ler parametros', parameters: { mode: 'runOnceForAllItems', jsCode: `
const q = ($input.first().json.query) || {};
const id = String(q.id || '').replace(/\\D/g, '').slice(0, 12) || '0';
const t = String(q.t || '').toLowerCase().replace(/[^0-9a-f-]/g, '').slice(0, 36) || 'x';
const acao = q.acao === 'recusar' ? 'recusar' : 'aprovar';
const ok = q.ok === '1' ? '1' : '0';
return [{ json: { id, t, acao, ok } }];
` } } });
const decidirWeb = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Decidir (web)', credentials: PG, parameters: { operation: 'executeQuery', query: SQL_DECIDIR,
  options: { queryReplacement: '={{ [$json.id, $json.t, $json.acao, $json.ok] }}' } } } });
const pagDec = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Pagina da decisao', parameters: { mode: 'runOnceForAllItems', jsCode: JS_WHATS + `
const p = $('Ler parametros').first().json; const r = $input.first().json || {}; const c = r.cad || null;
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const SITE = 'https://www.americanutrition.com';
function pagina(titulo, corpo) {
  return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + esc(titulo) + '</title>'
    + '<style>body{margin:0;background:#F6F8FC;color:#0C1A30;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}.w{max-width:620px;margin:0 auto;padding:22px 16px}'
    + 'h1{font-size:1.45rem;margin:0 0 12px}.c{background:#fff;border:1px solid #DCE5F2;border-radius:16px;padding:18px;margin-bottom:14px}.m{color:#5A6B86;font-size:.92rem}'
    + 'a.b{display:block;width:100%;box-sizing:border-box;text-align:center;border:0;border-radius:12px;padding:14px;font-weight:700;font-size:1rem;text-decoration:none;margin-top:10px}'
    + '.ap{background:#127A33;color:#fff}.rc{background:#B42318;color:#fff}.wa{background:#25D366;color:#fff}'
    + 'code{background:#F1F4F9;border-radius:6px;padding:2px 6px;word-break:break-all}dl{margin:0}dt{font-weight:700;margin-top:8px}dd{margin:0;color:#3A4A66}</style></head><body><div class="w">' + corpo + '</div></body></html>';
}
function ficha(x) {
  return '<div class="c"><dl><dt>' + esc(x.nome) + '</dt><dd>' + esc(x.especialidade) + (x.conselho ? ' · ' + esc(x.conselho) + ' ' + esc(x.registro) : '') + '</dd>'
    + '<dd>' + esc(x.cidade) + '/' + esc(x.uf) + ' · ' + esc(x.atendimento) + '</dd><dd>WhatsApp +' + esc(x.whatsapp) + ' · ' + esc(x.email) + (x.instagram ? ' · ' + esc(x.instagram) : '') + '</dd>'
    + (x.mensagem ? '<dd class="m">“' + esc(x.mensagem) + '”</dd>' : '') + '</dl></div>';
}
let html;
if (!c) html = pagina('Link inválido', '<h1>Link inválido ou expirado</h1>');
else if (p.ok !== '1' && c.status === 'pendente') {
  const url = 'https://n8n.americanutrition.com/webhook/terapeutas-decidir?id=' + c.id + '&t=' + p.t + '&acao=' + p.acao + '&ok=1';
  html = pagina('Confirmar', '<h1>' + (p.acao === 'aprovar' ? 'Aprovar' : 'Recusar') + ' este terapeuta?</h1>' + ficha(c)
    + (p.acao === 'aprovar' ? '<p class="m">Ao aprovar, ele vira representante com o link <code>?ref=' + esc(r.ref_sugerido || '') + '</code> (sem cupom, comissão 0%) e recebe o link no WhatsApp na hora.</p>' + (r.email_dup ? '<p style="color:#B42318"><b>Atenção:</b> já existe um representante com este e-mail.</p>' : '') : '')
    + '<a class="b ' + (p.acao === 'aprovar' ? 'ap' : 'rc') + '" href="' + esc(url) + '">Confirmar: ' + (p.acao === 'aprovar' ? 'aprovar' : 'recusar') + '</a>');
} else if (r.novo_status === 'aprovado' || (c.status === 'aprovado' && c.ref_code)) {
  const ref = r.ref || c.ref_code; let w = null;
  if (r.novo_status === 'aprovado') {
    w = await mandarWhats(this, c, ref);
    try { await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 10000, body: { chave: 'terapeuta-ok-' + c.id, minutos: 1, texto: '✅ Terapeuta aprovado pela web: <b>' + esc(c.nome) + '</b>, ?ref=' + esc(ref) + (w.ok ? ' (link enviado no WhatsApp).' : ' (⚠️ WhatsApp falhou, mandar à mão).') } }); } catch (e) {}
  }
  html = pagina('Aprovado', '<h1>✅ ' + esc(c.nome) + ' aprovado</h1>' + ficha(c)
    + '<div class="c"><b>Link do site</b><br><code>' + SITE + '/?ref=' + esc(ref) + '</code>'
    + '<p class="m">' + (w ? (w.ok ? 'O link foi enviado no WhatsApp dele.' : '⚠️ O WhatsApp não foi enviado: mande à mão.') : 'Aprovado antes.') + '</p></div>');
} else if (r.novo_status === 'recusado' || c.status === 'recusado') {
  html = pagina('Recusado', '<h1>Cadastro recusado</h1>' + ficha(c));
} else if (p.ok === '1' && r.email_dup) {
  html = pagina('Já existe', '<h1>Já existe um representante com este e-mail</h1>' + ficha(c));
} else html = pagina('Status', '<h1>Este cadastro já foi ' + esc(c.status) + '</h1>' + ficha(c));
return [{ json: { html } }];
` } } });
const respDec = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.1, config: { name: 'Responder decisao', parameters: { respondWith: 'text', responseBody: '={{ $json.html }}', options: { responseHeaders: HTML_HEADERS } } } });

// ---------- terapeuta escreveu no WhatsApp ----------
const cron = trigger({ type: 'n8n-nodes-base.scheduleTrigger', version: 1.3, config: { name: 'A cada 5 min', parameters: { rule: { interval: [{ field: 'minutes', minutesInterval: 5 }] } } } });
const msgsTer = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Mensagens de terapeutas', credentials: PG, parameters: { operation: 'executeQuery',
  query: "select c.id::text as contato_id, tc.nome, tc.status, tc.whatsapp, string_agg(left(m.texto, 300), ' | ' order by m.criado_em) as texto, max(m.criado_em) as ultima from serena_mensagens m join serena_contatos c on c.id = m.contato_id join terapeutas_cadastro tc on right(regexp_replace(coalesce(c.telefone, ''), '\\D', '', 'g'), 8) = right(tc.whatsapp, 8) where m.papel = 'cliente' and m.criado_em > now() - interval '6 minutes' and tc.status in ('pendente', 'aprovado') group by 1, 2, 3, 4" }, alwaysOutputData: false } });
const avisarMsg = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Avisar equipe', parameters: { mode: 'runOnceForAllItems', jsCode: `
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const NL = String.fromCharCode(10); let n = 0;
for (const it of $input.all()) {
  const r = it.json; if (!r.contato_id) continue;
  const texto = '💬 <b>Terapeuta ' + (r.status === 'aprovado' ? 'parceiro' : '(cadastro pendente)') + ' escreveu no WhatsApp</b>' + NL + esc(r.nome) + ' (+' + esc(r.whatsapp) + ')' + NL + NL
    + '“' + esc(String(r.texto || '').slice(0, 600)) + '”' + NL + NL + 'A Serena não responde terapeutas. Responder pelo Inbox:' + NL
    + 'https://n8n.americanutrition.com/webhook/serena-inbox?t=an-serena-9Kx4Lm2Q&c=' + r.contato_id;
  try { await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 10000, body: { chave: 'ter-msg-' + r.contato_id, minutos: 30, texto } }); n++; } catch (e) {}
}
return [{ json: { avisados: n } }];
` } } });

export default workflow('terapeutas-cadastro', '[Terapeutas] Cadastro de parceiros')
  .add(getPagina).to(lerPagina).to(respPagina)
  .add(postCad).to(validar).to(ehValido.onTrue(gravar.to(montarCard).to(temNovo.onTrue(enviarCard.to(respCad)).onFalse(respCad2))).onFalse(respInval))
  .add(postBotao).to(lerClique).to(cliqueValido.onTrue(decidirBotao.to(executarBotao).to(responderClique).to(editarCard).to(respBotao)).onFalse(respBotaoInv))
  .add(getDec).to(prep).to(decidirWeb).to(pagDec).to(respDec)
  .add(cron).to(msgsTer).to(avisarMsg);

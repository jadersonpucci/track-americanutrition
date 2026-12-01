// [Terapeutas] Cadastro de parceiros (01/12/2026, pedido do Jaderson). Workflow n8n SNMe0bWES46pNnvo (publicado).
// GET  /webhook/terapeutas          -> pagina (HTML em paginas_html, slug 'terapeutas'; fonte em pagina.html)
// POST /webhook/terapeutas-cadastro -> valida, grava em terapeutas_cadastro e avisa a equipe no Telegram (serena-alerta)
//                                      com os links Aprovar / Recusar
// GET  /webhook/terapeutas-decidir  -> ?id=&t=<token>&acao=aprovar|recusar mostra a confirmacao; com &ok=1 executa.
//      Aprovar cria o afiliado (sem cupom, comissao 0%, ajustar caso a caso no painel) com ref_code gerado do nome e mostra
//      os links + botao para a equipe mandar pelo WhatsApp do proprio celular (o numero da Serena nao manda proativo).
import { workflow, node, trigger, ifElse } from '@n8n/workflow-sdk';

const PG = { postgres: { id: 'wXEAOLDYpG7MuiLL', name: 'Postgres account' } };
const HTML_HEADERS = { entries: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }, { name: 'Cache-Control', value: 'no-store' }] };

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
else if (!d.especialidade) erro = 'Selecione sua especialidade.';
else if (d.conselho && !d.registro) erro = 'Informe o número do registro no conselho.';
else if (!d.cidade || !/^[A-Z]{2}$/.test(d.uf)) erro = 'Informe cidade e UF.';
else if (!d.atendimento) erro = 'Escolha como você atende.';
else if (b.aceite !== true) erro = 'Para enviar, marque a autorização de uso dos dados.';
if (d.whatsapp.length >= 10 && d.whatsapp.length <= 11) d.whatsapp = '55' + d.whatsapp;
return [{ json: { valido: !erro, robo: false, erro, p: JSON.stringify(d), d } }];
` } } });
const ehValido = ifElse({ version: 2.2, config: { name: 'Valido?', parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [{ id: 'v1', leftValue: '={{ $json.valido }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: { looseTypeValidation: true } } } });
const gravar = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Gravar cadastro', credentials: PG, parameters: { operation: 'executeQuery',
  query: "with d as (select $1::jsonb j), lim as (select count(*) n from terapeutas_cadastro c, d where coalesce(d.j->>'ip', '') <> '' and c.ip = d.j->>'ip' and c.criado_em > now() - interval '1 hour'), ins as (insert into terapeutas_cadastro (nome, email, whatsapp, cpf, instagram, conselho, registro, especialidade, cidade, uf, atendimento, mensagem, aceite_termos, ip, user_agent) select j->>'nome', j->>'email', j->>'whatsapp', j->>'cpf', nullif(j->>'instagram', ''), nullif(j->>'conselho', ''), nullif(j->>'registro', ''), j->>'especialidade', j->>'cidade', j->>'uf', j->>'atendimento', nullif(j->>'mensagem', ''), true, nullif(j->>'ip', ''), nullif(j->>'ua', '') from d, lim where lim.n < 5 on conflict do nothing returning id, token_decisao::text as token) select (select id from ins) as id, (select token from ins) as token, (select n from lim) as n_ip, exists (select 1 from terapeutas_cadastro c, d where c.cpf = d.j->>'cpf' and c.status in ('pendente', 'aprovado')) as cpf_existe",
  options: { queryReplacement: '={{ [$json.p] }}' } } } });
const avisar = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Avisar equipe', parameters: { mode: 'runOnceForAllItems', jsCode: `
const r = $input.first().json || {}; const d = $('Validar').first().json.d || {};
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const NL = String.fromCharCode(10);
if (r.id) {
  const base = 'https://n8n.americanutrition.com/webhook/terapeutas-decidir?id=' + r.id + '&t=' + r.token;
  const texto = '🩺 <b>Novo cadastro de terapeuta</b> (#' + r.id + ')' + NL + NL
    + '<b>' + esc(d.nome) + '</b>' + NL + esc(d.especialidade) + (d.conselho ? ' · ' + esc(d.conselho) + ' ' + esc(d.registro) : '') + NL
    + esc(d.cidade) + '/' + esc(d.uf) + ' · ' + esc(d.atendimento) + NL
    + 'WhatsApp: +' + esc(d.whatsapp) + NL + 'E-mail: ' + esc(d.email) + (d.instagram ? NL + 'Instagram: ' + esc(d.instagram) : '')
    + (d.mensagem ? NL + NL + '“' + esc(d.mensagem.slice(0, 400)) + '”' : '') + NL + NL
    + '<a href="' + base + '&acao=aprovar">✅ Aprovar</a>   ·   <a href="' + base + '&acao=recusar">❌ Recusar</a>';
  try { await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 10000, body: { chave: 'terapeuta-' + r.id, minutos: 1, texto } }); } catch (e) {}
  return [{ json: { ok: true, mensagem: 'Obrigado! Nossa equipe vai analisar seu cadastro e falar com você pelo WhatsApp.' } }];
}
if (r.cpf_existe) return [{ json: { ok: true, mensagem: 'Já recebemos um cadastro com este CPF. Nossa equipe vai falar com você pelo WhatsApp.' } }];
return [{ json: { ok: false, erro: 'Muitas tentativas seguidas. Tente de novo mais tarde.' } }];
` } } });
const respCad = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.1, config: { name: 'Responder cadastro', parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify($json) }}', options: {} } } });
const respInval = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.1, config: { name: 'Responder invalido', parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify($json.robo ? { ok: true } : { ok: false, erro: $json.erro }) }}', options: {} } } });

// ---------- decisao ----------
const getDec = trigger({ type: 'n8n-nodes-base.webhook', version: 2, config: { name: 'GET decidir', parameters: { httpMethod: 'GET', path: 'terapeutas-decidir', responseMode: 'responseNode', options: {} } } });
const prep = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Ler parametros', parameters: { mode: 'runOnceForAllItems', jsCode: `
const q = ($input.first().json.query) || {};
const id = String(q.id || '').replace(/\\D/g, '').slice(0, 12) || '0';
const t = String(q.t || '').toLowerCase().replace(/[^0-9a-f-]/g, '').slice(0, 36);
const acao = q.acao === 'recusar' ? 'recusar' : 'aprovar';
const ok = q.ok === '1' ? '1' : '0';
return [{ json: { id, t, acao, ok } }];
` } } });
const decidir = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Decidir', credentials: PG, parameters: { operation: 'executeQuery',
  query: "with t as (select * from terapeutas_cadastro where id = $1::bigint and token_decisao::text = $2), arr as (select regexp_split_to_array(trim(upper(regexp_replace(translate(t.nome, 'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ', 'aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN'), '[^A-Za-z ]', '', 'g'))), '\\s+') a, regexp_split_to_array(trim(t.nome), '\\s+') n from t), base as (select left(a[1] || case when array_length(a, 1) > 1 then a[array_length(a, 1)] else '' end, 14) b, n[1] || case when array_length(n, 1) > 1 then ' ' || n[array_length(n, 1)] else '' end nome_curto from arr), ref as (select coalesce((select b from base where not exists (select 1 from afiliados where upper(ref_code) = (select b from base))), (select (select b from base) || g from generate_series(2, 99) g where not exists (select 1 from afiliados where upper(ref_code) = (select b from base) || g) order by g limit 1)) r), email_dup as (select exists (select 1 from afiliados a, t where lower(a.email) = lower(t.email)) d), pode as (select t.* from t where t.status = 'pendente' and $4 = '1'), ins as (insert into afiliados (nome, nome_completo, email, telefone, ref_code, cupom_code, cupom_percentual, tag_afiliado, comissao_tipo, comissao_valor, tier, status, is_super, observacoes) select (select nome_curto from base), p.nome, lower(p.email), null, (select r from ref), null, 0, left('AF: ' || p.nome, 60), 'percent', 0, 'bronze', 'active', false, 'Terapeuta parceiro(a) aprovado(a) pelo cadastro /terapeutas (#' || p.id || ', ' || to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY') || '). Sem cupom, comissao 0% (ajustar caso a caso). WhatsApp ' || p.whatsapp || ' fora do campo telefone para nao receber os avisos automaticos de comissao.' from pode p where $3 = 'aprovar' and not (select d from email_dup) returning id, ref_code), up as (update terapeutas_cadastro c set status = case when $3 = 'aprovar' then 'aprovado' else 'recusado' end, afiliado_id = (select id from ins), ref_code = (select ref_code from ins), decidido_em = now() from pode where c.id = pode.id and ($3 = 'recusar' or exists (select 1 from ins)) returning c.status) select (select row_to_json(t) from t) as cad, (select status from up) as novo_status, (select ref_code from ins) as ref, (select d from email_dup) as email_dup, (select r from ref) as ref_sugerido",
  options: { queryReplacement: '={{ [$json.id, $json.t, $json.acao, $json.ok] }}' } } } });
const pagDec = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Pagina da decisao', parameters: { mode: 'runOnceForAllItems', jsCode: `
const p = $('Ler parametros').first().json; const r = $input.first().json || {}; const c = r.cad || null;
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const SITE = 'https://www.americanutrition.com';
function pagina(titulo, corpo) {
  return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + esc(titulo) + '</title>'
    + '<style>body{margin:0;background:#F6F8FC;color:#0C1A30;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}.w{max-width:620px;margin:0 auto;padding:22px 16px}'
    + 'h1{font-size:1.45rem;margin:0 0 12px}.c{background:#fff;border:1px solid #DCE5F2;border-radius:16px;padding:18px;margin-bottom:14px}.m{color:#5A6B86;font-size:.92rem}'
    + 'a.b,button{display:block;width:100%;box-sizing:border-box;text-align:center;border:0;border-radius:12px;padding:14px;font-weight:700;font-size:1rem;text-decoration:none;cursor:pointer;margin-top:10px}'
    + '.ap{background:#127A33;color:#fff}.rc{background:#B42318;color:#fff}.wa{background:#25D366;color:#fff}.cl{background:#E7F0FF;color:#07388E}'
    + 'code{background:#F1F4F9;border-radius:6px;padding:2px 6px;word-break:break-all}dl{margin:0}dt{font-weight:700;margin-top:8px}dd{margin:0;color:#3A4A66}</style></head><body><div class="w">' + corpo + '</div></body></html>';
}
function ficha(x) {
  return '<div class="c"><dl><dt>' + esc(x.nome) + '</dt><dd>' + esc(x.especialidade) + (x.conselho ? ' · ' + esc(x.conselho) + ' ' + esc(x.registro) : '') + '</dd>'
    + '<dd>' + esc(x.cidade) + '/' + esc(x.uf) + ' · ' + esc(x.atendimento) + '</dd><dd>WhatsApp +' + esc(x.whatsapp) + ' · ' + esc(x.email) + (x.instagram ? ' · ' + esc(x.instagram) : '') + '</dd>'
    + (x.mensagem ? '<dd class="m">“' + esc(x.mensagem) + '”</dd>' : '') + '</dl></div>';
}
let html;
if (!c) html = pagina('Link inválido', '<h1>Link inválido ou expirado</h1><p class="m">Confira se abriu o link inteiro do aviso do Telegram.</p>');
else if (p.ok !== '1' && c.status === 'pendente') {
  const url = 'https://n8n.americanutrition.com/webhook/terapeutas-decidir?id=' + c.id + '&t=' + p.t + '&acao=' + p.acao + '&ok=1';
  html = pagina('Confirmar', '<h1>' + (p.acao === 'aprovar' ? 'Aprovar' : 'Recusar') + ' este terapeuta?</h1>' + ficha(c)
    + (p.acao === 'aprovar' ? '<p class="m">Ao aprovar, ele vira representante com o link <code>?ref=' + esc(r.ref_sugerido || '') + '</code>, sem cupom e com comissão 0% (dá para ajustar depois no painel de afiliados).</p>' + (r.email_dup ? '<p style="color:#B42318"><b>Atenção:</b> já existe um representante com este e-mail. A aprovação não vai criar outro cadastro.</p>' : '') : '')
    + '<a class="b ' + (p.acao === 'aprovar' ? 'ap' : 'rc') + '" href="' + esc(url) + '">Confirmar: ' + (p.acao === 'aprovar' ? 'aprovar' : 'recusar') + '</a>');
} else if (r.novo_status === 'aprovado' || (c.status === 'aprovado' && c.ref_code)) {
  const ref = r.ref || c.ref_code; const primeiro = String(c.nome).split(' ')[0];
  const msg = 'Olá, ' + primeiro + '! Aqui é da America Nutrition. Seu cadastro de terapeuta parceiro(a) foi aprovado. 🎉' + String.fromCharCode(10, 10)
    + 'Este é o seu link exclusivo para indicar nossos produtos: ' + SITE + '/?ref=' + ref + String.fromCharCode(10, 10)
    + 'Para indicar um produto específico, abra a página dele no site e acrescente ?ref=' + ref + ' no fim do endereço. Qualquer dúvida, fale com a gente por aqui.';
  if (r.novo_status === 'aprovado') {
    try { await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 10000, body: { chave: 'terapeuta-ok-' + c.id, minutos: 1, texto: '✅ Terapeuta aprovado: <b>' + esc(c.nome) + '</b>, link ?ref=' + esc(ref) + '. Falta mandar o link para ele pelo WhatsApp (botão na página de aprovação).' } }); } catch (e) {}
  }
  html = pagina('Aprovado', '<h1>✅ ' + esc(c.nome) + ' aprovado</h1>' + ficha(c)
    + '<div class="c"><b>Link do site</b><br><code>' + SITE + '/?ref=' + esc(ref) + '</code><br><br><b>ImunoFosfo</b><br><code>' + SITE + '/products/imunofosfo-fosfoetanolamina-phospho?ref=' + esc(ref) + '</code>'
    + '<p class="m">Qualquer página do site aceita <code>?ref=' + esc(ref) + '</code> no fim. Comissão começa em 0%: para mudar, ajuste no painel de afiliados.</p></div>'
    + '<a class="b wa" href="https://wa.me/' + esc(c.whatsapp) + '?text=' + encodeURIComponent(msg) + '">Mandar o link pelo WhatsApp</a>');
} else if (r.novo_status === 'recusado' || c.status === 'recusado') {
  if (r.novo_status === 'recusado') { try { await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 10000, body: { chave: 'terapeuta-rec-' + c.id, minutos: 1, texto: '❌ Cadastro de terapeuta recusado: ' + esc(c.nome) + ' (#' + c.id + ').' } }); } catch (e) {} }
  html = pagina('Recusado', '<h1>Cadastro recusado</h1>' + ficha(c) + '<p class="m">Nada foi criado. O terapeuta não recebe aviso automático.</p>');
} else if (p.ok === '1' && r.email_dup) {
  html = pagina('Já existe', '<h1>Já existe um representante com este e-mail</h1>' + ficha(c) + '<p class="m">Nada foi criado. Confira o cadastro existente no painel de afiliados.</p>');
} else html = pagina('Status', '<h1>Este cadastro já foi ' + esc(c.status) + '</h1>' + ficha(c));
return [{ json: { html } }];
` } } });
const respDec = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.1, config: { name: 'Responder decisao', parameters: { respondWith: 'text', responseBody: '={{ $json.html }}', options: { responseHeaders: HTML_HEADERS } } } });

export default workflow('terapeutas-cadastro', '[Terapeutas] Cadastro de parceiros')
  .add(getPagina).to(lerPagina).to(respPagina)
  .add(postCad).to(validar).to(ehValido.onTrue(gravar.to(avisar).to(respCad)).onFalse(respInval))
  .add(getDec).to(prep).to(decidir).to(pagDec).to(respDec);

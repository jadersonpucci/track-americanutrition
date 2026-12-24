// [Serena] Retornos agendados (12/12/2026, Fase 2 do plano "Serena vendedora").
// A cada 15 min, das 9h as 19h59 (Brasilia): pega os retornos de serena_retornos que venceram (gravados pela acao
// agendar_retorno, workflow XMRwzcay456cJS6Q) e manda a mensagem combinada: a Serena escreve pelo Core proativo
// (tipo_proativo retorno_agendado, com o historico do cliente) e o Samuel envia (serena-samuel-enviar, que aplica o
// limite global de proativos, o SAIR e a trava de nota interna).
// Nao envia (e marca): quem comprou depois de combinar (comprou), opt-out ou bloqueado (cancelado), numero da equipe,
// quem voltou a conversar mais de 2 horas depois de combinar (pulado: a conversa ja seguiu) e retorno vencido ha mais
// de 2 dias (expirado). Humano atendendo (pausa) ou conversa acontecendo agora (mensagem nos ultimos 30 min): tenta
// na proxima rodada. No maximo 6 por rodada, com 20 a 35 s entre um e outro.
// Kill switch: serena_config retorno_ativo = off (a ferramenta continua agendando; so o envio para).
import { workflow, node, trigger } from '@n8n/workflow-sdk';

const PG = { postgres: { id: 'wXEAOLDYpG7MuiLL', name: 'Postgres account' } };

const cron = trigger({ type: 'n8n-nodes-base.scheduleTrigger', version: 1.3, config: { name: 'A cada 15 min', parameters: { rule: { interval: [{ field: 'minutes', minutesInterval: 15 }] } } }, output: [{ timestamp: '2026-01-01T13:00:00Z' }] });

const buscar = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Buscar vencidos', credentials: PG, parameters: { operation: 'executeQuery',
  query: "with cfg as (select coalesce((select valor from serena_config where chave = 'retorno_ativo'), 'on') as ativo, extract(hour from now() at time zone 'America/Sao_Paulo')::int as hora), expira as (update serena_retornos set status = 'expirado', detalhe = 'passou 2 dias da data sem enviar' where status = 'agendado' and quando < now() - interval '2 days' returning id), base as (select r.*, case when length(r.telefone) = 13 then left(r.telefone, 4) || substr(r.telefone, 6) else left(r.telefone, 4) || '9' || substr(r.telefone, 5) end as tel_alt from serena_retornos r, cfg where r.status = 'agendado' and r.quando <= now() and r.quando >= now() - interval '2 days' and cfg.ativo = 'on' and cfg.hora between 9 and 19 order by r.quando limit 6), prontos as (select b.id, b.contato_id, b.telefone, b.nome, b.motivo, b.criado_em, b.quando, (exists (select 1 from scheduled_messages s where s.template_name = 'pedido_pago_confirmado' and regexp_replace(coalesce(s.phone, ''), '\\D', '', 'g') in (b.telefone, b.tel_alt) and s.send_at > b.criado_em) or exists (select 1 from serena_mensagens m where m.contato_id = b.contato_id and coalesce(m.autor, '') like 'transacional:pedido_pago%' and m.criado_em > b.criado_em)) as comprou, exists (select 1 from disparos_wpp d where d.numero in (b.telefone, b.tel_alt) and d.optout) as optout, exists (select 1 from serena_wpp_bloqueados x where x.telefone in (b.telefone, b.tel_alt)) as bloqueado, exists (select 1 from serena_wpp_pausas p where p.telefone in (b.telefone, b.tel_alt) and p.ate > now()) as pausada, (select max(m.criado_em) from serena_mensagens m where m.contato_id = b.contato_id and m.papel = 'cliente') as ult_cliente, (select max(m.criado_em) from serena_mensagens m where m.contato_id = b.contato_id) as ult_msg from base b) select (select row_to_json(cfg) from cfg) as cfg, (select count(*) from expira)::int as expirados, coalesce((select jsonb_agg(row_to_json(prontos) order by prontos.quando) from prontos), '[]'::jsonb) as prontos",
  options: { queryBatching: 'single' } } },
  output: [{ cfg: { ativo: 'on', hora: 10 }, expirados: 0, prontos: [] }] });

const enviar = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Escrever e enviar', parameters: { mode: 'runOnceForAllItems', jsCode: `
const CORE = 'https://n8n.americanutrition.com/webhook/serena-core';
const ENVIAR = 'https://n8n.americanutrition.com/webhook/serena-samuel-enviar';
const EQUIPE = ['5513981885555', '16464270203', '13472225493', '18583083916', '5511959275555'];
const d = $input.first().json || {};
const prontos = Array.isArray(d.prontos) ? d.prontos : [];
const out = [];
const agora = Date.now();
const ddmm = (t) => { const x = new Date(new Date(t).getTime() - 3 * 3600000); return String(x.getUTCDate()).padStart(2, '0') + '/' + String(x.getUTCMonth() + 1).padStart(2, '0'); };
let enviados = 0;
for (const r of prontos) {
  const fim = (status, detalhe, texto) => out.push({ id: r.id, status: status, detalhe: detalhe || null, texto: texto || null });
  if (r.comprou) { fim('comprou', 'comprou depois de combinar o retorno'); continue; }
  if (r.optout) { fim('cancelado', 'optout'); continue; }
  if (r.bloqueado) { fim('cancelado', 'bloqueado'); continue; }
  if (EQUIPE.indexOf(String(r.telefone)) >= 0) { fim('cancelado', 'numero da equipe'); continue; }
  if (r.ult_cliente && new Date(r.ult_cliente).getTime() > new Date(r.criado_em).getTime() + 2 * 3600000) { fim('pulado', 'cliente voltou a conversar depois de combinar'); continue; }
  if (r.pausada) continue; // humano atendendo: tenta na proxima rodada
  if (r.ult_msg && agora - new Date(r.ult_msg).getTime() < 30 * 60000) continue; // conversa acontecendo agora
  if (enviados > 0) await new Promise((ok) => setTimeout(ok, 20000 + Math.floor(Math.random() * 15000)));
  const instr = 'RETORNO COMBINADO: em ' + ddmm(r.criado_em) + ' voce combinou com o cliente de falar com ele hoje. O que foi combinado: "' + String(r.motivo || '').slice(0, 300) + '". Escreva UMA mensagem curta e calorosa (ate 400 caracteres) retomando exatamente esse ponto (ex.: perguntar como foi a consulta, ou se ja da para fechar o pedido) e termine com uma pergunta simples. Se havia um produto escolhido, diga que pode mandar o link ou gerar o PIX agora. Nao invente desconto, promocao nem urgencia, nao fale de saude alem do que foi conversado e nao diga que e uma mensagem automatica.';
  let texto = '';
  try {
    const c = await this.helpers.httpRequest({ method: 'POST', url: CORE, json: true, timeout: 150000, body: { canal: 'whatsapp', telefone: r.telefone, nome: r.nome || '', modo: 'proativo', tipo_proativo: 'retorno_agendado', instrucao: instr } });
    if (c && c.pausada) continue;
    texto = (c && c.ok && c.resposta) ? String(c.resposta).trim() : '';
  } catch (e) { fim('falha', 'core: ' + String(e.message).slice(0, 150)); continue; }
  if (texto.length < 20 || texto.length > 900 || /^\\s*\\[/.test(texto)) { fim('falha', 'core sem texto valido', texto.slice(0, 900)); continue; }
  try {
    const s = await this.helpers.httpRequest({ method: 'POST', url: ENVIAR, json: true, timeout: 60000, body: { number: r.telefone, text: texto, delay: 2500 } });
    if (s && s.ok) { enviados++; fim('enviado', null, texto); }
    else if (s && s.erro === 'optout_sair') fim('cancelado', 'optout_sair', texto);
    else fim('falha', 'envio: ' + JSON.stringify(s).slice(0, 200), texto);
  } catch (e) { fim('falha', 'envio: ' + String(e.message).slice(0, 150), texto); }
}
return [{ json: { payload: JSON.stringify(out), processados: out.length, enviados: enviados, expirados: d.expirados || 0 } }];
` } }, output: [{ payload: '[]', processados: 0, enviados: 0, expirados: 0 }] });

const gravar = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Gravar', credentials: PG, parameters: { operation: 'executeQuery',
  query: "with p as (select $1::jsonb j) update serena_retornos r set status = x->>'status', detalhe = x->>'detalhe', texto = coalesce(x->>'texto', r.texto), enviado_em = case when x->>'status' = 'enviado' then now() else r.enviado_em end from p, jsonb_array_elements(p.j) x where r.id = (x->>'id')::bigint and r.status = 'agendado' returning r.id, r.status",
  options: { queryReplacement: '={{ [$json.payload] }}', queryBatching: 'single' } }, alwaysOutputData: true } });

export default workflow('serena-retornos-agendados', '[Serena] Retornos agendados')
  .add(cron).to(buscar).to(enviar).to(gravar);

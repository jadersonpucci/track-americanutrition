// [Serena] Venda parada no handoff (12/12/2026, Fase 2 do plano "Serena vendedora").
// A cada 10 min, das 8h as 20h59 (Brasilia): conversa encaminhada para a equipe (serena_atribuicoes aberta), sem
// resposta humana ha mais de handoff_venda_espera_min (30) minutos, com uma compra na mesa de pelo menos
// handoff_venda_min (R$ 300): PIX gerado e nao pago, ou link de checkout mandado pela Serena (valor estimado pela
// tabela produtos). Manda UM aviso de prioridade no Telegram (via /webhook/serena-alerta, topico 289) por
// encaminhamento, com valor, espera, o resumo do caso e o link do Inbox. O aviso geral de fila parada
// (klTuJjVCATqxxJfp) continua igual; este so separa o que tem dinheiro parado.
// Por que: no estudo de 09-11/2026, 66% dos encaminhamentos ficaram sem resposta humana e cerca de R$ 1,6 mil/mes em
// compras esperavam a equipe. Kill switch: serena_config handoff_venda_alerta = off.
import { workflow, node, trigger } from '@n8n/workflow-sdk';

const PG = { postgres: { id: 'wXEAOLDYpG7MuiLL', name: 'Postgres account' } };

const cron = trigger({ type: 'n8n-nodes-base.scheduleTrigger', version: 1.3, config: { name: 'A cada 10 min', parameters: { rule: { interval: [{ field: 'minutes', minutesInterval: 10 }] } } }, output: [{ timestamp: '2026-01-01T13:00:00Z' }] });

const buscar = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Buscar vendas paradas', credentials: PG, parameters: { operation: 'executeQuery',
  query: "with cfg as (select coalesce((select valor from serena_config where chave = 'handoff_venda_alerta'), 'on') as ativo, coalesce((select valor from serena_config where chave = 'handoff_venda_min'), '300')::numeric as minimo, coalesce((select valor from serena_config where chave = 'handoff_venda_espera_min'), '30')::int as espera, extract(hour from now() at time zone 'America/Sao_Paulo')::int as hora), ab as (select a.contato_id, a.agente, a.motivo, a.atribuido_em, left(coalesce(a.resumo, ''), 300) as resumo, c.nome, regexp_replace(coalesce(c.telefone, ''), '\\D', '', 'g') as tel from serena_atribuicoes a join serena_contatos c on c.id = a.contato_id, cfg where a.status = 'aberto' and cfg.ativo = 'on' and cfg.hora between 8 and 20 and a.atribuido_em < now() - make_interval(mins => cfg.espera) and a.atribuido_em > now() - interval '24 hours' and not exists (select 1 from serena_mensagens m where m.contato_id = a.contato_id and m.papel = 'humano' and m.criado_em > a.atribuido_em) and not exists (select 1 from serena_alerta_venda v where v.contato_id = a.contato_id and v.atribuido_em = a.atribuido_em)), ab2 as (select ab.*, case when length(tel) = 13 then left(tel, 4) || substr(tel, 6) when length(tel) = 12 then left(tel, 4) || '9' || substr(tel, 5) else tel end as tel_alt from ab), val as (select ab2.*,   (select max(p.total_reais) from serena_pix_links p where regexp_replace(coalesce(p.telefone, ''), '\\D', '', 'g') in (ab2.tel, ab2.tel_alt) and not coalesce(p.pago, false) and p.criado_em > ab2.atribuido_em - interval '48 hours') as pix,   (select max(t.v) from (select l.slug, sum(q.qtd * pr.preco) as v from serena_mensagens m cross join lateral regexp_matches(coalesce(m.texto, ''), 'seguro\\.americanutrition\\.com/([A-Za-z0-9_-]{4,12})', 'g') s join anl_links l on l.slug = s[1] cross join lateral (select mm[1] as vid, mm[2]::int as qtd from regexp_matches(coalesce(l.destino, ''), '([0-9]{10,})(?::|%3A|%3a)([0-9]+)', 'g') mm) q join lateral (select p2.preco from produtos p2 where p2.variant_id = q.vid limit 1) pr on true where m.contato_id = ab2.contato_id and m.papel = 'serena' and m.criado_em > ab2.atribuido_em - interval '48 hours' group by l.slug) t) as link_valor,   (select left(m.texto, 200) from serena_mensagens m where m.contato_id = ab2.contato_id and m.papel = 'cliente' order by m.criado_em desc limit 1) as ultima   from ab2) select (select row_to_json(cfg) from cfg) as cfg, coalesce((select jsonb_agg(row_to_json(x) order by x.valor desc) from (select val.*, greatest(coalesce(val.pix, 0), coalesce(val.link_valor, 0)) as valor, round(extract(epoch from now() - val.atribuido_em) / 60) as minutos from val) x, cfg where x.valor >= cfg.minimo), '[]'::jsonb) as lista ",
  options: { queryBatching: 'single' } } },
  output: [{ cfg: { ativo: 'on', minimo: 300, espera: 30, hora: 10 }, lista: [] }] });

const avisar = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Avisar equipe', parameters: { mode: 'runOnceForAllItems', jsCode: `
const d = $input.first().json || {};
const lista = Array.isArray(d.lista) ? d.lista : [];
if (!lista.length) return [{ json: { payload: '[]', avisados: 0 } }];
const NL = String.fromCharCode(10);
const INBOX = 'https://n8n.americanutrition.com/webhook/serena-inbox?t=an-serena-9Kx4Lm2Q';
const limpa = (s) => String(s == null ? '' : s).replace(/[<>]/g, '').replace(/\\s+/g, ' ').trim();
const brl = (v) => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tempo = (m) => { const n = Number(m) || 0; return n < 60 ? n + ' min' : (Math.floor(n / 60) + 'h' + (n % 60 ? String(n % 60).padStart(2, '0') : '')); };
const linhas = lista.slice(0, 8).map((x) => {
  const origem = x.pix ? 'PIX gerado e nao pago' : 'link de compra enviado (valor estimado)';
  return '💰 ' + limpa(x.nome || 'Cliente') + ' (+' + x.tel + ') - ' + brl(x.valor) + ', ' + origem + NL +
    '   Esperando a equipe ha ' + tempo(x.minutos) + (x.agente ? ' (com ' + limpa(x.agente) + ')' : '') + NL +
    (x.resumo ? '   Caso: ' + limpa(x.resumo).slice(0, 220) + NL : '') +
    '   Ultima msg: "' + limpa(x.ultima).slice(0, 140) + '"' + NL +
    '   ' + INBOX + '&c=' + x.contato_id;
});
const total = lista.reduce((s, x) => s + Number(x.valor || 0), 0);
const texto = '🚨 Venda parada esperando a equipe: ' + lista.length + ' cliente(s), ' + brl(total) + ' na mesa' + NL + NL + linhas.join(NL + NL) + NL + NL + 'Responder primeiro estes: o cliente ja quer comprar.';
let ok = false;
try {
  const r = await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 15000, body: { chave: 'venda-parada-' + lista.map((x) => String(x.contato_id).slice(0, 8)).join('-'), minutos: 1, texto: texto.slice(0, 3900) } });
  ok = true;
} catch (e) { return [{ json: { payload: '[]', avisados: 0, erro: String(e.message).slice(0, 200) } }]; }
return [{ json: { payload: JSON.stringify(lista.map((x) => ({ contato_id: x.contato_id, atribuido_em: x.atribuido_em, valor: x.valor }))), avisados: lista.length, texto: texto } }];
` } }, output: [{ payload: '[]', avisados: 0 }] });

const gravar = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Gravar avisados', credentials: PG, parameters: { operation: 'executeQuery',
  query: "with p as (select $1::jsonb j) insert into serena_alerta_venda (contato_id, atribuido_em, valor) select (x->>'contato_id')::uuid, (x->>'atribuido_em')::timestamptz, (x->>'valor')::numeric from p, jsonb_array_elements(p.j) x on conflict do nothing returning contato_id",
  options: { queryReplacement: '={{ [$json.payload] }}', queryBatching: 'single' } }, alwaysOutputData: true } });

export default workflow('serena-venda-parada-handoff', '[Serena] Venda parada no handoff')
  .add(cron).to(buscar).to(avisar).to(gravar);

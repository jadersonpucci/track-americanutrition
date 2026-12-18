// [Afiliados] Venda da Serena com afiliado do WhatsApp (14/12/2026).
// Caso AN-17284 (Vivian/PROMO5): a cliente veio pelo link da Vivian, tocou no botao do WhatsApp do site e fechou com a
// Serena; o link da Serena abriu no navegador do WhatsApp, sem o cookie do afiliado, e a venda ficou sem representante.
// O Gerar Checkout ja poe o afiliado no link quando a Serena passa o telefone; esta e a rede de seguranca, que tambem
// cobre PIX e boleto gerados pela Serena.
//
// A cada 15 min: pedidos pagos dos ultimos 3 dias com a tag SERENA (feitos ha mais de 10 min, para o registro
// automatico de comissao rodar antes), sem nenhuma conversao de afiliado ativa. Para cada um, af_afiliado_por_telefone
// (telefone do cliente ou da entrega, na hora da compra) procura o clique de afiliado que levou a pessoa ao WhatsApp nos
// 30 dias anteriores. Achou: registrar_conversao_manual (mesma regra de comissao do painel; aparece como "manual", com a
// nota no campo produtos). Avisa so a equipe (serena-alerta); o afiliado NAO recebe aviso automatico.
// Conversao antiga da propria Serena (afiliada desativada em 09/11, comissao R$ 0) nao bloqueia o credito.
// Fora: pedidos cancelados, de teste e com tag excluida do programa (DOACAO, COMERCIAL etc.).
// Kill switch: serena_config afiliado_wpp_auto = off.
import { workflow, node, trigger } from '@n8n/workflow-sdk';

const PG = { postgres: { id: 'wXEAOLDYpG7MuiLL', name: 'Postgres account' } };
const SHOP = { httpHeaderAuth: { id: 'PfA2Ma8qJgHpsO2e', name: 'Shopify API Token' } };

const cron = trigger({ type: 'n8n-nodes-base.scheduleTrigger', version: 1.3, config: { name: 'A cada 15 min', parameters: { rule: { interval: [{ field: 'minutes', minutesInterval: 15 }] } } }, output: [{ timestamp: '2026-01-01T13:00:00Z' }] });

const buscar = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'Pedidos da Serena (3 dias)', credentials: SHOP, parameters: {
  method: 'POST', url: 'https://39c4f8-2.myshopify.com/admin/api/2026-04/graphql.json',
  authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
  sendBody: true, specifyBody: 'json',
  jsonBody: "={{ JSON.stringify({ query: 'query($q:String){ orders(first:150, sortKey:CREATED_AT, reverse:true, query:$q){ nodes{ legacyResourceId name createdAt cancelledAt test tags phone customer{ firstName lastName phone } shippingAddress{ name phone } currentSubtotalPriceSet{ shopMoney{ amount } } lineItems(first:20){ nodes{ title quantity } } } } }', variables: { q: \"created_at:>='\" + new Date(Date.now() - 3*86400000).toISOString() + \"' AND tag:SERENA AND financial_status:paid\" } }) }}",
  options: {} } }, output: [{ data: { orders: { nodes: [] } } }] });

const montar = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Montar lista', parameters: { mode: 'runOnceForAllItems', jsCode: `
const r = $input.first().json || {};
const nodes = (((r.data || {}).orders || {}).nodes) || [];
const EXCL = ['DOACAO', 'COMERCIAL', 'VENDA COMERCIAL', 'MERCADO LIVRE', 'REPRESENTANTES', 'MARACAJU'];
const lista = [];
for (const o of nodes) {
  if (!o || o.cancelledAt || o.test) continue;
  const tags = (o.tags || []).map((t) => String(t).toUpperCase());
  if (tags.some((t) => EXCL.indexOf(t) >= 0)) continue;
  const c = o.customer || {}; const s = o.shippingAddress || {};
  const valor = Number((((o.currentSubtotalPriceSet || {}).shopMoney) || {}).amount || 0);
  if (!(valor > 0)) continue;
  const itens = (((o.lineItems || {}).nodes) || []).map((l) => l.title + ' x' + l.quantity).join(', ');
  lista.push({ order_id: String(o.legacyResourceId), numero: o.name, criado: o.createdAt, valor: valor,
    cliente: ((c.firstName || '') + ' ' + (c.lastName || '')).trim() || s.name || '',
    produtos: itens.slice(0, 300), tel1: c.phone || o.phone || '', tel2: s.phone || '' });
}
return [{ json: { payload: JSON.stringify(lista), n: lista.length } }];
` } }, output: [{ payload: '[]', n: 0 }] });

const registrar = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Creditar afiliado', credentials: PG, parameters: { operation: 'executeQuery',
  query: "with cfg as (select coalesce((select valor from serena_config where chave = 'afiliado_wpp_auto'), 'on') as ativo), o as (select x->>'order_id' as oid, x->>'numero' as num, (x->>'criado')::timestamptz as criado, (x->>'valor')::numeric as valor, x->>'cliente' as cliente, x->>'produtos' as produtos, x->>'tel1' as tel1, x->>'tel2' as tel2 from jsonb_array_elements($1::jsonb) x, cfg where cfg.ativo = 'on'), livres as (select o.* from o where o.criado < now() - interval '10 minutes' and not exists (select 1 from afiliado_conversoes c where c.status not in ('cancelled', 'refunded') and upper(coalesce(c.ref_code, '')) not like 'SERENA%' and (c.order_id = o.oid or (regexp_replace(o.num, '\\D', '', 'g') <> '' and regexp_replace(coalesce(c.order_number, ''), '\\D', '', 'g') = regexp_replace(o.num, '\\D', '', 'g'))))), alvo as (select l.*, coalesce(af_afiliado_por_telefone(l.tel1, l.criado), af_afiliado_por_telefone(l.tel2, l.criado)) as af from livres l), reg as (select a.num, a.valor, a.cliente, a.af, r.id as conv_id, r.comissao_valor from alvo a cross join lateral registrar_conversao_manual((a.af->>'afiliado_id')::uuid, a.oid, a.num, a.cliente, a.valor, 0, null, a.criado, left(coalesce(a.produtos, '') || ' | veio pelo link do afiliado ao WhatsApp da Serena (clique ' || coalesce(a.af->>'codigo', '?') || '), lancado pelo cron', 500), false) r where a.af is not null) select num, valor, cliente, af->>'nome' as afiliado, af->>'ref_code' as ref, af->>'codigo' as clique, comissao_valor, conv_id from reg",
  options: { queryReplacement: '={{ [$json.payload] }}', queryBatching: 'single' } }, alwaysOutputData: true } });

const avisar = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Avisar equipe', parameters: { mode: 'runOnceForAllItems', jsCode: `
const rows = $input.all().map((i) => i.json).filter((x) => x && x.conv_id);
if (!rows.length) return [{ json: { creditados: 0 } }];
const NL = String.fromCharCode(10);
const brl = (v) => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const linhas = rows.map((x) => '• ' + x.num + ' (' + brl(x.valor) + ', ' + String(x.cliente || '').slice(0, 40) + ') → ' + x.afiliado + ' (' + x.ref + '), comissao ' + brl(x.comissao_valor) + ', conversao ' + x.conv_id);
const texto = '🤝 Venda da Serena creditada ao afiliado que trouxe o cliente ao WhatsApp:' + NL + linhas.join(NL) + NL + NL + 'O afiliado nao recebeu aviso automatico.';
try { await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 15000, body: { chave: 'afiliado-wpp-' + rows.map((x) => x.conv_id).join('-'), minutos: 1, texto: texto.slice(0, 3900) } }); } catch (e) {}
return [{ json: { creditados: rows.length, texto: texto } }];
` } }, output: [{ creditados: 0 }] });

export default workflow('afiliados-venda-serena-wpp', '[Afiliados] Venda da Serena com afiliado do WhatsApp')
  .add(cron).to(buscar).to(montar).to(registrar).to(avisar);

// No "Montar URL checkout" do workflow [Serena Tool] Gerar Checkout (GkMR4X0cFIs8u694), POST /webhook/gerar-checkout.
// Entrada: no "Afiliado do cliente" (Postgres: select af_afiliado_por_telefone(telefone) as af). Os itens vem do "Tem erro itens?".
//
// 14/12/2026 (caso AN-17284, Vivian/PROMO5): cliente que chegou ao WhatsApp por um link de afiliado (botao do site,
// clique em wpp_cliques) fechava pelo link da Serena, que abre no navegador do WhatsApp sem o cookie do afiliado, e a
// venda ficava sem representante. Agora, se a Serena passa o telefone do cliente e ha clique de afiliado nos ultimos
// 30 dias, o link sai com ref=<afiliado>&origem=<ref da Serena>: o checkout credita o afiliado e mantem a tag de
// canal (WPP / SERENA-IG / SERENA-MSG). Se o link de origem trazia o cupom (?d= ou &discount=), o cupom do afiliado
// tambem vai, como o cliente teria no site; um cupom pedido pela Serena tem prioridade.
const dados = $('Tem erro itens?').first().json;
const BASE = 'https://checkout.americanutrition.com/';

const itens = dados.itens_norm || [];
if (!itens.length) {
  return [{ json: { erro: true, motivo: 'sem_itens', mensagem: 'Nenhum item para montar o checkout.' }}];
}

// Canal da conversa (vem do Core via Router). Define o ref do link e, la na frente,
// a tag do pedido na Shopify: serena => WPP, serena-ig => SERENA-IG, serena-msg => SERENA-MSG.
let canal = '';
try { const wb = $('Webhook').first().json; const b = wb.body || wb; canal = String(b.canal || '').toLowerCase().trim(); } catch (e) { canal = ''; }
const REF_POR_CANAL = { whatsapp: 'serena', instagram: 'serena-ig', messenger: 'serena-msg' };
const refSerena = REF_POR_CANAL[canal] || 'serena';

// afiliado do ultimo clique que trouxe o cliente (null quando nao ha)
let af = null;
try { const r = $input.first().json || {}; af = r.af && typeof r.af === 'object' ? r.af : (typeof r.af === 'string' ? JSON.parse(r.af) : null); } catch (e) { af = null; }
const afRef = af && af.ref_code ? String(af.ref_code) : '';

// items=variant_id:quantidade (checkout busca o preco sozinho)
const segs = itens.map(i => i.variant_id + ':' + (i.quantity || 1));
let url = BASE + '?items=' + segs.join(',');
url += afRef ? '&ref=' + encodeURIComponent(afRef) + '&origem=' + refSerena : '&ref=' + refSerena;

// cupom: o que a Serena pediu; senao o do afiliado, quando o link de origem ja dava o cupom
let cupom = (dados.cupom || '').toString().trim();
if (!cupom && af && af.com_desconto && af.cupom_code) cupom = String(af.cupom_code);
if (cupom) { url += '&discount=' + encodeURIComponent(cupom); }

return [{ json: {
  erro: false,
  checkout_url: url,
  cupom: cupom || null,
  canal: canal || 'whatsapp',
  ref: afRef || refSerena,
  afiliado: af ? { nome: af.nome, ref: afRef, clique: af.codigo } : null,
  itens_norm: itens,
  fallback_aplicado: dados.fallback_aplicado === true,
  variant_resolvida: dados.variant_resolvida,
  nome_buscado_fallback: dados.nome_buscado_fallback,
  estrategia_match: dados.estrategia_match || ''
}}];

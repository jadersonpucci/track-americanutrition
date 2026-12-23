
// [Brindes] Brinde pendente -> pedido de bonificacao (28/11/2026, pedido do Jaderson). Fonte: automations/brindes/nodes/filtrar.js
// Cliente com a tag "BRINDE PENDENTE: <qtd> <produto>" (ex.: "BRINDE PENDENTE: 1 ImunoFosfo 90"): no proximo pedido pago,
// sai um pedido de R$ 0 com a tag BONIFICACAO (NF-e de bonificacao), marcado para ir junto com a venda.
// PROMOCOES (06/12/2026): pedido pago criado dentro da janela, com uma das variantes gatilho, ganha o brinde da promocao
// no mesmo pedido de bonificacao (1 por pedido). Fora da janela nao faz nada.
// Mapa nome do brinde (minusculo, sem acento) -> variant id da Shopify. Para brinde novo, acrescentar aqui.
const PRODUTOS = { 'imunofosfo 90': '44436756234412', 'life hair': '44852610826412', 'propolis extract': '43843418259628' };
const PROMOCOES = [
  { nome: 'Dia do Presente 06/12', tag: 'DIA DO PRESENTE', ini: Date.parse('2026-12-06T00:00:00-03:00'), fim: Date.parse('2026-12-07T00:00:00-03:00'),
    gatilho: ['44436756234412', '44436756267180'], brinde: { vid: '44852610826412', nome: 'Life Hair', qtd: 1 } },
  // Natal 2026 (Jaderson, 23/12): ImunoFosfo a partir de 90 capsulas (90 tradicional, 90 vegana, 180 tradicional)
  { nome: 'Natal 25/12', tag: 'NATAL 2026', ini: Date.parse('2026-12-25T00:00:00-03:00'), fim: Date.parse('2026-12-26T00:00:00-03:00'),
    gatilho: ['44436756234412', '44436756267180', '46173112041644'], brinde: { vid: '43843418259628', nome: 'Propolis Extract', qtd: 1 } }
];
// pedidos que nao sao venda de cliente (e entrega fora do Brasil) nao ganham brinde de promocao
const FORA = /^(DOACAO|COMERCIAL|BONIFICACAO|BRINDE)\b/i;
const sem = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const vidNum = (g) => String(g || '').replace(/\D/g, '');
const r = ($input.first().json || {});
const pedidos = (((r.data || {}).orders || {}).nodes) || [];
const out = [];
for (const o of pedidos) {
  if (!o || o.cancelledAt) continue;
  if ((o.tags || []).some((t) => /^BRINDE INCLUIDO/i.test(t))) continue;
  const itens = [];
  const nomes = [];
  const tagsExtra = [];
  // 1) brinde combinado com o cliente (tag no cadastro)
  const tagC = o.customer ? (o.customer.tags || []).find((t) => /^BRINDE PENDENTE:/i.test(t)) : null;
  if (tagC) {
    const m = tagC.match(/^BRINDE PENDENTE:\s*(\d+)\s+(.+)$/i);
    const qtd = m ? Math.max(1, Math.min(5, parseInt(m[1], 10))) : 0;
    const vid = m ? PRODUTOS[sem(m[2])] : null;
    if (vid) { itens.push({ variantId: 'gid://shopify/ProductVariant/' + vid, quantity: qtd }); nomes.push(tagC.replace(/^BRINDE PENDENTE:\s*/i, '')); }
    else {
      try { await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 8000,
        body: { chave: 'brinde-' + o.name, minutos: 1440, texto: '🎁 Brinde pendente sem produto conhecido: cliente ' + o.customer.displayName + ', pedido ' + o.name + ', tag "' + tagC + '". Incluir o brinde a mao.' } }); } catch (e) {}
    }
  }
  // 2) promocao com brinde (janela pela data de criacao do pedido)
  const criado = Date.parse(o.createdAt || '');
  const vids = ((o.lineItems || {}).nodes || []).map((li) => vidNum(li && li.variant && li.variant.id));
  for (const p of PROMOCOES) {
    if (!(criado >= p.ini && criado < p.fim)) continue;
    if (!vids.some((v) => p.gatilho.indexOf(v) >= 0)) continue;
    if ((o.tags || []).some((t) => FORA.test(sem(t))) || !/^\d{5}-?\d{3}$/.test(String((o.shippingAddress || {}).zip || '').trim())) continue;
    if ((o.tags || []).some((t) => String(t).toUpperCase() === p.tag)) continue;
    if (!o.customer) {
      try { await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 8000,
        body: { chave: 'promo-sem-cliente-' + o.name, minutos: 1440, texto: '🎁 ' + p.nome + ': pedido ' + o.name + ' tem direito a ' + p.brinde.qtd + ' ' + p.brinde.nome + ', mas esta sem cliente na Shopify. Incluir o brinde a mao.' } }); } catch (e) {}
      continue;
    }
    itens.push({ variantId: 'gid://shopify/ProductVariant/' + p.brinde.vid, quantity: p.brinde.qtd });
    nomes.push(p.brinde.qtd + ' ' + p.brinde.nome + ' (' + p.nome + ')');
    tagsExtra.push(p.tag);
  }
  if (!itens.length) continue;
  const at = (k) => { const a = (o.customAttributes || []).find((x) => String(x.key).toLowerCase() === k); return a ? String(a.value || '') : ''; };
  const cpf = at('cpf');
  const s = o.shippingAddress || {};
  const draft = {
    email: o.email || undefined,
    phone: o.phone || s.phone || undefined,
    note: 'BRINDE: ' + nomes.join(' + ') + '. Enviar JUNTO com o pedido ' + o.name + (tagC ? ' (motivo na nota do cliente).' : '.'),
    tags: ['BONIFICACAO', 'BRINDE', 'BRINDE DE: ' + o.name].concat(tagsExtra),
    lineItems: itens,
    appliedDiscount: { valueType: 'PERCENTAGE', value: 100, title: 'Brinde', description: 'Brinde enviado junto com ' + o.name },
    shippingLine: { title: 'Envio junto com ' + o.name, priceWithCurrency: { amount: '0.00', currencyCode: 'BRL' } },
    shippingAddress: { firstName: s.firstName, lastName: s.lastName, address1: s.address1, address2: s.address2, city: s.city, province: s.provinceCode, zip: s.zip, country: 'Brazil', phone: s.phone || undefined }
  };
  if (cpf) draft.localizationExtensions = [{ key: 'TAX_CREDENTIAL_BR', value: cpf }];
  out.push({ json: { teste: /TESTE/.test(String(o.id)), venda_id: o.id, venda: o.name, cliente_id: o.customer.id, cliente: o.customer.displayName,
    tag_cliente: tagC || 'BRINDE PENDENTE: nenhum', brinde: nomes.join(' + ').replace(/,/g, ' '), draft } });
}
return out;

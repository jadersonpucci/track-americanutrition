// Pagar.me — Criar Pedido (Fluxo A, DHeud8c0Qkb0EDwS), no "Roteador AppMax" (entre "Roteador PIX (Inter?)" e "PIX via Inter?").
// 04/12/2026: provedor AppMax atras do checkout_config (card_provider / pix_provider / boleto_provider = 'appmax').
// Roda DEPOIS do AN-PRECO-GUARD e do Inter. Se o item ja vai ser respondido (preco invalido ou cobranca do Inter), passa
// direto. Senao, com o metodo ligado na AppMax, cria a cobranca no "AN - AppMax (Provedor)":
//  - sucesso ou cartao RECUSADO: responde ao checkout (recusa nao tenta outro gateway);
//  - falha tecnica (AppMax fora, credencial, sem token AppMax do navegador): segue para o Pagar.me como sempre.
// Voltar atras = trocar o provedor no checkout_config (painel /webhook/appmax-painel). Nada aqui muda com tudo desligado.
const entrada = $input.first().json || {};
if (entrada.via_inter === true) return [{ json: entrada }];
let pcfg = {};
try { pcfg = $('Buscar Catalogo').first().json.pcfg || {}; if (typeof pcfg === 'string') pcfg = JSON.parse(pcfg); } catch (e) { pcfg = {}; }
const root = $('Checkout Recebido').first().json;
const b = root.body || root || {};
const pm = String(b.payment_method || '');
const prov = pm === 'credit_card' ? pcfg.card_provider : pm === 'pix' ? pcfg.pix_provider : pm === 'boleto' ? pcfg.boleto_provider : '';
if (prov !== 'appmax' || !pcfg.appmax_interno_token) return [{ json: entrada }];
if (pm === 'credit_card' && !b.appmax_card_token) return [{ json: Object.assign({}, entrada, { appmax_pulado: 'sem token AppMax do navegador' }) }];
try {
  const r = await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/checkout-appmax-criar', json: true, timeout: 60000, body: b, headers: { 'x-an-interno': pcfg.appmax_interno_token } });
  if (r && (r.via_appmax === true || r.recusado === true)) return [{ json: Object.assign({ via_inter: true, via_appmax: true }, r) }];
  return [{ json: Object.assign({}, entrada, { appmax_pulado: String((r && r.motivo) || 'resposta incompleta').slice(0, 200) }) }];
} catch (e) {
  return [{ json: Object.assign({}, entrada, { appmax_pulado: String(e && e.message || e).slice(0, 200) }) }];
}

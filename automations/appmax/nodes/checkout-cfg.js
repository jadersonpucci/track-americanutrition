// GET /webhook/appmax-checkout-cfg: o checkout pergunta, ao abrir, se o cartao vai pela AppMax. So dados publicos
// (provedor, External ID da loja e URL do script). Com card_provider diferente de 'appmax' o checkout nem carrega a AppMax.
const c = ($input.first().json || {}).cfg || {};
const prod = c.appmax_env === 'producao';
const ext = prod ? c.appmax_external_id_producao : c.appmax_external_id_sandbox;
const on = c.card_provider === 'appmax' && !!ext;
return [{ json: { card_provider: on ? 'appmax' : 'pagarme', external_id: on ? ext : null, script: on ? (prod ? 'https://scripts.appmax.com.br/appmax.min.js' : 'https://scripts.sandboxappmax.com.br/appmax.min.js') : null } }];

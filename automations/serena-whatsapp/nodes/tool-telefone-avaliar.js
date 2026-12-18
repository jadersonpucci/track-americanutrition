// No "Avaliar resposta cliente" do [Serena Tool] Buscar Pedidos por Telefone (csYqm7kmdeRK126i).
// 05/12/2026: se a Shopify nao acha o telefone, usa o cadastro que a Serena ligou a este numero (no "Cadastro ligado").
// Nesse caso a resposta sai com via_ligacao e o "Formatar pedidos" mascara email e telefone.
const respCliente = $('Buscar cliente Shopify').first().json;
const prepInput = $('Normalizar telefone').first().json;
let ligado = null;
try { ligado = ($('Cadastro ligado').first().json || {}).customer_id_ligado || null; } catch (e) { ligado = null; }

if (!respCliente || respCliente.errors) {
  return [{ json: {
    erro_shopify: true,
    encontrado: false,
    mensagem: 'Nao consegui consultar agora. Tente novamente.',
    payload_shopify: respCliente,
    variacoes_telefone: prepInput.variacoes,
    telefone_original: prepInput.original
  }}];
}

const customers = respCliente.customers || [];
if (customers.length) {
  return [{ json: { encontrado: true, customer_id: customers[0].id, cliente: customers[0] } }];
}

if (ligado) {
  let r = null;
  try {
    r = await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/shopify-admin', json: true, timeout: 20000,
      body: { acao: 'consultar', endpoint: 'customers/' + String(ligado).replace(/\D/g, '') + '.json' } });
  } catch (e) { r = null; }
  const cli = r && r.dados && r.dados.customer;
  if (cli && cli.id) return [{ json: { encontrado: true, customer_id: cli.id, cliente: cli, via_ligacao: true } }];
}

return [{ json: {
  encontrado: false,
  mensagem: 'Nao encontrei nenhum cadastro com esse telefone. Pode me informar o numero do pedido ou o email usado na compra?',
  variacoes_telefone: prepInput.variacoes
}}];

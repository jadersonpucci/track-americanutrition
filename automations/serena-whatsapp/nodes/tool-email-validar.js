// No "Validar email" do [Serena Tool] Buscar Pedidos por Email (r37h1fbdsBAwH7fA). POST /webhook/buscar-cliente-email.
// 05/12/2026: aceita {"email"}, {"cpf"} (tambem "documento", ou o CPF digitado no campo email) ou {"nome", "cep"}.
// Com CPF, o no "Email por CPF" acha o email da compra mais recente (Pagar.me, Pix/boleto Inter, AppMax, vendas manuais).
// Com nome e CEP, o no "Email por nome e CEP" acha o cliente na Shopify.
const body = $('Webhook').first().json.body || $('Webhook').first().json || {};
const achado = $input.first().json || {};
let email = String(body.email || '').trim().toLowerCase();
const cpfNoEmail = email && !email.includes('@') && /^[\d.\-\/\s]+$/.test(email);
const temCpf = !!String(body.cpf || body.documento || '').replace(/\D/g, '') || cpfNoEmail;

if (!email || cpfNoEmail) {
  if (temCpf) {
    if (!achado.cpf_busca) return [{ json: { erro: true, encontrado: false, mensagem: 'Esse CPF parece incompleto. Pode conferir os 11 numeros?' } }];
    if (!achado.email_cpf) return [{ json: { erro: true, encontrado: false, mensagem: 'Nao encontrei compra com esse CPF. Pode me passar o email usado na compra ou o numero do pedido?' } }];
    return [{ json: { email_busca: achado.email_cpf, via_cpf: true, erro: false } }];
  }
  if (achado.nome_busca) {
    if (achado.cep_invalido || !String(body.cep || body.zip || '').replace(/\D/g, '')) return [{ json: { erro: true, encontrado: false, mensagem: 'Para achar pelo nome eu preciso tambem do CEP de entrega (8 numeros). Pode me passar?' } }];
    if (achado.nome_ambiguo) return [{ json: { erro: true, encontrado: false, mensagem: 'Encontrei mais de um cadastro com esse nome e CEP. Pode me passar o email ou o CPF usado na compra?' } }];
    if (!achado.email_nome) return [{ json: { erro: true, encontrado: false, mensagem: 'Nao encontrei compra com esse nome e CEP. Pode me passar o email, o CPF ou o numero do pedido?' } }];
    return [{ json: { email_busca: achado.email_nome, via_cpf: true, via_nome_cep: true, erro: false } }];
  }
  return [{ json: { erro: true, encontrado: false, mensagem: 'Email nao informado. Pode me passar o email, o CPF ou o nome completo com o CEP da compra?' } }];
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  return [{ json: { erro: true, encontrado: false, mensagem: 'Email invalido. Pode confirmar o endereco completo?' } }];
}
return [{ json: { email_busca: email, via_cpf: false, erro: false } }];

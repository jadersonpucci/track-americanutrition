// No "Validar email" do [Serena Tool] Buscar Pedidos por Email (r37h1fbdsBAwH7fA). POST /webhook/buscar-cliente-email.
// 05/12/2026: aceita {"email"} ou {"cpf"} (tambem "documento", ou o CPF digitado no campo email).
// Com CPF, o no "Email por CPF" acha o email da compra mais recente (Pagar.me, Pix/boleto Inter, AppMax, vendas manuais).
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
  return [{ json: { erro: true, encontrado: false, mensagem: 'Email nao informado. Pode me passar o email ou o CPF da compra?' } }];
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  return [{ json: { erro: true, encontrado: false, mensagem: 'Email invalido. Pode confirmar o endereco completo?' } }];
}
return [{ json: { email_busca: email, via_cpf: false, erro: false } }];

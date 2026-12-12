// Node "Validar dados" do workflow "[Serena Tool] Gerar Boleto" (n8n gBgvM4y3bYzbnrE5).
// Valida itens e dados obrigatorios do cliente para emissao de boleto. Mesma regra de frete do Gerar PIX.
const body = $input.first().json.body || $input.first().json;

let itens = [];
if (body.itens_str) {
  for (const par of body.itens_str.split(',')) {
    const [vid, qty] = par.split(':').map(s => (s || '').trim());
    if (vid && qty) itens.push({ variant_id: parseInt(vid), quantity: parseInt(qty) || 1 });
  }
} else if (Array.isArray(body.itens)) {
  itens = body.itens.map(i => ({ variant_id: parseInt(i.variant_id), quantity: parseInt(i.quantity) || 1 }));
}

if (!itens.length) {
  return [{ json: { erro: true, mensagem: 'Nenhum item informado para o pedido.' } }];
}

const nome = (body.nome || body.nome_cliente || '').toString().trim();
// 08/12/2026, pedido do Jaderson: aceita CNPJ (14 digitos) alem de CPF. A Serena manda em cnpj (ou no proprio cpf/documento).
// Com CNPJ, a IE vem em ie/inscricao_estadual; sem IE (ou 'isento'), vai ISENTO, igual ao checkout do site (shipping.ie).
const cpfRaw = (body.cnpj || body.cpf || body.documento || '').toString().replace(/\D/g, '');
const ehCnpj = cpfRaw.length === 14;
const ieInformada = (body.ie || body.inscricao_estadual || body.inscricao || '').toString().trim();
const email = (body.email || '').toString().trim();
const telefoneRaw = (body.telefone || '').toString().replace(/\D/g, '');

const rua = (body.rua || body.endereco || '').toString().trim();
const numero = (body.numero || 'S/N').toString().trim();
const bairro = (body.bairro || '').toString().trim();
const cidade = (body.cidade || '').toString().trim();
const estado = (body.estado || body.uf || '').toString().trim().toUpperCase();
const cepRaw = (body.cep || '').toString().replace(/\D/g, '');
const complemento = (body.complemento || '').toString().trim();


// CPF (19/09/2026). So contar 11 digitos deixava passar CPF com digito trocado: em 19/09 o Emerson mandou
// 116.485.317-54 (digito verificador errado), a Shopify recusou o draft com "Enter a valid CPF/CNPJ" e a
// Serena respondeu "instabilidade" em vez de pedir o CPF de novo. Agora o digito e conferido aqui e a
// mensagem diz exatamente o que a Serena deve pedir ao cliente.
function cpfValido(c) {
  c = String(c || '').replace(/\D/g, '');
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  for (const n of [9, 10]) {
    let s = 0; for (let i = 0; i < n; i++) s += parseInt(c[i], 10) * (n + 1 - i);
    if (((s * 10) % 11) % 10 !== parseInt(c[n], 10)) return false;
  }
  return true;
}
const faltando = [];
if (!nome || nome.split(' ').length < 2) faltando.push('nome completo');
if (cpfRaw.length !== 11 && cpfRaw.length !== 14) faltando.push('CPF ou CNPJ valido');
if (!email || !email.includes('@')) faltando.push('email');
if (telefoneRaw.length < 10) faltando.push('telefone');
if (!rua) faltando.push('rua');
if (!bairro) faltando.push('bairro');
if (!cidade) faltando.push('cidade');
if (estado.length !== 2) faltando.push('estado (UF)');
if (cepRaw.length !== 8) faltando.push('CEP');

if (faltando.length) {
  return [{ json: {
    erro: true,
    mensagem: 'Para gerar o boleto preciso de: ' + faltando.join(', ') + '.'
  }}];
}
function cnpjValido(c) {
  c = String(c || '').replace(/\D/g, '');
  if (c.length !== 14 || /^(\d)\1{13}$/.test(c)) return false;
  const dv = (base, pesos) => { const s = base.split('').reduce((a, n, i) => a + Number(n) * pesos[i], 0); const r = s % 11; return r < 2 ? 0 : 11 - r; };
  const p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2], p2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  return dv(c.slice(0, 12), p1) === Number(c[12]) && dv(c.slice(0, 13), p2) === Number(c[13]);
}
const cnpjFmt = (c) => c.slice(0, 2) + '.' + c.slice(2, 5) + '.' + c.slice(5, 8) + '/' + c.slice(8, 12) + '-' + c.slice(12, 14);
if (ehCnpj && !cnpjValido(cpfRaw)) {
  const cf = cnpjFmt(cpfRaw);
  return [{ json: {
    erro: true,
    motivo: 'cnpj_invalido',
    cpf_recebido: cf,
    mensagem: 'O CNPJ ' + cf + ' nao e valido (o digito verificador nao confere), entao o boleto nao pode ser gerado com ele. NAO fale em instabilidade: diga ao cliente que o CNPJ parece ter um numero trocado ou faltando e peca para ele conferir e mandar de novo. Quando vier o CNPJ correto, chame gerar_boleto outra vez com os mesmos dados.'
  }}];
}
// IE so existe para CNPJ: numero (2 a 14 digitos) ou ISENTO (padrao quando nao vem nada).
let ie = '';
if (ehCnpj) {
  const ieDig = ieInformada.replace(/\D/g, '');
  ie = (/isent/i.test(ieInformada) || ieDig.length < 2 || ieDig.length > 14) ? 'ISENTO' : ieDig;
}
if (!ehCnpj && !cpfValido(cpfRaw)) {
  const cf = cpfRaw.slice(0,3) + '.' + cpfRaw.slice(3,6) + '.' + cpfRaw.slice(6,9) + '-' + cpfRaw.slice(9,11);
  return [{ json: {
    erro: true,
    motivo: 'cpf_invalido',
    cpf_recebido: cf,
    mensagem: 'O CPF ' + cf + ' nao e valido (o digito verificador nao confere), entao o boleto nao pode ser gerado com ele. NAO fale em instabilidade: diga ao cliente que o CPF parece ter um numero trocado e peca para ele conferir e mandar de novo. Quando vier o CPF correto, chame gerar_boleto outra vez com os mesmos dados.'
  }}];
}

let telefone = telefoneRaw;
if (telefone.startsWith('55') && telefone.length >= 12) {
  telefone = telefone.slice(2);
}
const ddd = telefone.slice(0, 2);
const numeroTel = telefone.slice(2);

const cpfFmt = ehCnpj ? cnpjFmt(cpfRaw) : (cpfRaw.slice(0,3) + '.' + cpfRaw.slice(3,6) + '.' + cpfRaw.slice(6,9) + '-' + cpfRaw.slice(9,11));


// FRETE (13/09/2026). O Gerar Boleto aceitava frete opcional, mas se a Serena nao mandasse o boleto
// saia so com o produto, o mesmo erro do Pix. Em 12/09 a Eliane (pedido de R$ 197, abaixo do minimo de frete
// gratis) perguntou "cade o frete", a Serena prometeu "gero um novo com o frete" e chamou a mesma
// ferramenta com os mesmos dados: saiu outro Pix de R$ 197. Ela nao tinha como acertar.
// Agora o frete e responsabilidade da ferramenta, nao da memoria da Serena:
//   1) frete_valor (+ frete_titulo) informado pela Serena e respeitado como veio (cliente escolheu SEDEX etc.);
//   2) frete_gratis=true pula a linha de frete (cliente escolheu a opcao gratis acima de R$ 250);
//   3) sem nada disso, a ferramenta cota no calcular-frete com o CEP e os itens: acima de R$ 250 sai gratis,
//      abaixo entra a opcao mais barata. Se a cotacao falhar, NAO gera Pix sem frete: devolve erro pedindo
//      para a Serena chamar calcular_frete e repetir com frete_valor/frete_titulo.
const COTAR = 'https://n8n.americanutrition.com/webhook/calcular-frete';
let freteValor = 0;
const freteRaw = (body.frete != null ? body.frete : (body.valor_frete != null ? body.valor_frete : (body.frete_valor != null ? body.frete_valor : ''))).toString().trim();
if (freteRaw) {
  let limpo = freteRaw.replace(/[^0-9,.\-]/g, '');
  if (limpo.indexOf(',') > -1) limpo = limpo.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(limpo);
  if (!isNaN(n) && n > 0) freteValor = Math.round(n * 100) / 100;
}
let freteTitulo = ((body.frete_titulo || body.transportadora || '').toString().trim()).slice(0, 80);
let freteOrigem = freteValor > 0 ? 'informado' : '';
let fretePrazo = '';
let subtotalCotado = null;
// 26/11/2026, pedido do Jaderson: na Black NAO tem frete gratis. De 26/11 20h ate 30/11 23h59 (Brasilia) o frete_gratis
// pedido pela Serena e ignorado e o frete e cotado normalmente (o calcular-frete tambem devolve elegivel=false). Volta sozinho depois.
const BLACK_SEM_FRETE_GRATIS = Date.now() >= Date.parse('2026-11-26T20:00:00-03:00') && Date.now() <= Date.parse('2026-11-30T23:59:59-03:00');
const freteGratisPedido = !BLACK_SEM_FRETE_GRATIS && /^(1|true|sim|gratis|grátis)$/i.test(String(body.frete_gratis == null ? '' : body.frete_gratis).trim());
if (freteValor > 0 && !freteTitulo) freteTitulo = 'Frete';
if (freteValor <= 0) {
  const itensStr = itens.map(i => i.variant_id + ':' + i.quantity).join(',');
  let cot = null;
  try {
    cot = await this.helpers.httpRequest({ method: 'POST', url: COTAR, json: true, timeout: 40000, headers: { 'Content-Type': 'application/json' }, body: { cep: cepRaw, itens_str: itensStr } });
  } catch (e) { cot = null; }
  const cotOk = !!(cot && cot.sucesso === true);
  if (cotOk && isFinite(Number(cot.subtotal))) subtotalCotado = Number(cot.subtotal);
  const elegivelGratis = cotOk ? (cot.elegivel_frete_gratis === true) : null;
  if (freteGratisPedido || elegivelGratis === true) {
    freteOrigem = 'gratis'; freteTitulo = 'Frete grátis'; freteValor = 0;
  } else if (cotOk && cot.menor_preco && Number(cot.menor_preco.valor) > 0) {
    const m = cot.menor_preco;
    freteValor = Math.round(Number(m.valor) * 100) / 100;
    fretePrazo = String(m.prazo || '').trim();
    const prazoTxt = fretePrazo ? (fretePrazo + (/dias?$/i.test(fretePrazo) ? ' úteis' : '')) : '';
    freteTitulo = (String(m.transportadora || 'Frete').trim() + (prazoTxt ? ' (' + prazoTxt + ')' : '')).slice(0, 80);
    freteOrigem = 'cotado';
  } else {
    return [{ json: {
      erro: true,
      mensagem: 'Nao consegui calcular o frete para o CEP ' + cepRaw + ' agora, e sem frete o boleto sairia errado. Chame calcular_frete com este CEP e itens_str, escolha a opcao com o cliente e repita gerar_boleto passando frete_valor e frete_titulo. Se o pedido passa de R$ 250 e o cliente quer a opcao gratis, repita com frete_gratis=true.'
    }}];
  }
}

// DESCONTO (11/11/2026): igual ao Gerar PIX. Antes o boleto ignorava desconto_pct e saia sempre no valor cheio
// (07/11: sete boletos do Esquenta a R$ 654,00 em vez de R$ 555,90). desconto_valor (R$) vale no lugar do desconto_pct.
const cupom = (body.cupom || '').toString().trim().toUpperCase().slice(0, 40);
let descontoPct = Number(body.desconto_pct != null ? body.desconto_pct : (body.desconto != null ? body.desconto : body.desconto_percentual));
if (!isFinite(descontoPct) || descontoPct <= 0) descontoPct = 0;
descontoPct = Math.min(50, Math.round(descontoPct * 100) / 100);
let descontoValor = Number(String(body.desconto_valor == null ? '' : body.desconto_valor).replace(',', '.'));
if (!isFinite(descontoValor) || descontoValor <= 0) descontoValor = 0;
descontoValor = Math.round(descontoValor * 100) / 100;
if (descontoValor > 0) descontoPct = 0;

return [{ json: {
  erro: false,
  itens: itens,
  cupom: cupom,
  desconto_pct: descontoPct,
  desconto_valor: descontoValor,
  frete: { valor: freteValor, titulo: freteTitulo, origem: freteOrigem, prazo: fretePrazo, subtotal_cotado: subtotalCotado },
  cliente: {
    nome: nome,
    cpf: cpfRaw,
    cpf_formatado: cpfFmt,
    tipo_documento: ehCnpj ? 'CNPJ' : 'CPF',
    email: email,
    ddd: ddd,
    numero_telefone: numeroTel,
    telefone_full: '55' + telefone
  },
  endereco: {
    rua: rua,
    numero: numero,
    bairro: bairro,
    cidade: cidade,
    estado: estado,
    cep: cepRaw,
    complemento: complemento,
    ie: ie
  }
}}];

// No "Consolidar" do [Serena Tool] Consultar Status Pedido (84YAdtnfbX1Iscxa). Decide: responder direto ou seguir para rastreio.
// 05/12/2026 (caso AN-16610): pedido reembolsado com rastreio seguia para o rastreio e a Serena dizia "foi entregue"
// e oferecia recompra. Agora reembolso e cancelamento respondem aqui mesmo, com os dados do estorno e o comprovante.
const cfg = $('Config').first().json;
const raw = $input.first().json || {};
const busca = raw.body || raw;
const NL = String.fromCharCode(10);
const E_BOX = String.fromCodePoint(0x1F4E6);
const E_DNA = String.fromCodePoint(0x1F9EC);
const E_BACK = String.fromCodePoint(0x1F4B8);

// Caso 1: codigo de rastreio veio direto
if (cfg.codigo_direto) {
  return [{ json: { _final: false, codigo: cfg.codigo_direto, pedido: null } }];
}

// Caso 2: nem codigo nem numero de pedido
if (!cfg.numero_pedido) {
  return [{ json: { _final: true, sucesso: false, resultado: 'Para consultar o status eu preciso do numero do pedido (ex: AN-12345) ou do codigo de rastreio. Voce tem um deles ai?' } }];
}

// Caso 3: buscou pedido por numero
if (!busca || busca.encontrado !== true || !busca.pedido) {
  return [{ json: { _final: true, sucesso: false, resultado: 'Nao encontrei o pedido ' + cfg.numero_pedido + ' aqui. Pode confirmar o numero pra mim?' } }];
}

const p = busca.pedido;

// Caso 4: reembolsado (total ou parcial) -> dados do estorno + comprovante, sem rastreio
if (p.reembolso) {
  let r = null;
  try {
    r = await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-reembolso', json: true, timeout: 30000, body: { numero_pedido: p.numero } });
  } catch (e) { r = null; }
  if (r && r.reembolsado) {
    const msg = E_BACK + ' *Pedido ' + p.numero + '*' + NL + NL + '*Status:* ' + p.status + NL + NL + r.resultado;
    return [{ json: { _final: true, sucesso: true, resultado: msg, nota_serena: r.nota_serena, pedido_numero: p.numero, pedido_status: p.status, reembolsado: true,
      reembolso: { valor: r.valor, integral: r.integral, data: r.data, cartao: r.cartao, parcelas: r.parcelas, autorizacao: r.autorizacao, nsu: r.nsu, codigo_estorno: r.codigo_estorno, comprovante_url: r.comprovante_url } } }];
  }
  const msg = E_BACK + ' *Pedido ' + p.numero + '*' + NL + NL + '*Status:* ' + p.status + NL + 'Reembolso de ' + p.reembolso.valor + ' feito em ' + p.reembolso.data + '.';
  return [{ json: { _final: true, sucesso: true, resultado: msg, pedido_numero: p.numero, pedido_status: p.status, reembolsado: true,
    nota_serena: 'O reembolso JA FOI FEITO: nao diga que esta pendente. Se o cliente pedir comprovante, chame escalar_humano.' } }];
}

// Caso 5: cancelado sem reembolso registrado
if (/^cancelad/i.test(String(p.status || ''))) {
  const msg = E_BOX + ' *Pedido ' + p.numero + '*' + NL + NL + '*Status:* ' + p.status + NL + (p.data ? '*Data do pedido:* ' + p.data + NL : '');
  return [{ json: { _final: true, sucesso: true, resultado: msg, pedido_numero: p.numero, pedido_status: p.status, cancelado: true,
    nota_serena: 'Pedido CANCELADO: nao fale de entrega nem de rastreio. Se o cliente perguntar pelo dinheiro e nao houver reembolso registrado, chame escalar_humano.' } }];
}

if (!p.rastreio) {
  let msg = E_BOX + ' *Pedido ' + p.numero + '*' + NL + NL;
  msg += '*Status:* ' + (p.status || 'Em processamento') + NL;
  if (p.itens) msg += '*Itens:* ' + p.itens + NL;
  if (p.data) msg += '*Data do pedido:* ' + p.data + NL;
  msg += NL + 'Ainda nao ha codigo de rastreio: assim que o pedido for postado, o codigo chega automaticamente. ' + E_DNA;
  return [{ json: { _final: true, sucesso: true, resultado: msg, pedido_numero: p.numero, pedido_status: p.status, sem_rastreio: true } }];
}

return [{ json: { _final: false, codigo: String(p.rastreio).toUpperCase().trim().replace(/\s+/g,''), pedido: { numero: p.numero, status: p.status, itens: p.itens, transportadora: p.transportadora } } }];

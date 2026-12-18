// No "Montar" do [Serena Tool] Detalhes do Reembolso. POST /webhook/serena-reembolso {numero_pedido}.
// 05/12/2026 (caso AN-16610): a Serena nao tinha como dar os dados do estorno e a cliente pediu protocolo 8 vezes.
// Junta Shopify (status, valor e data do reembolso), Pagar.me (autorizacao, NSU, cartao, codigo do estorno) e o
// estornos_log (Pix pelo Inter), e devolve o link do comprovante (/webhook/comprovante-estorno?p=&k=).
const P = $('Pedido').first().json || {};
const p = P.pedido || null;
const o = $('Pagar.me pedido').first().json || {};
const pay = $('Recebiveis').first().json || {};
const g = $input.first().json || {};
const fmt = iso => { if (!iso) return null; try { return new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return null; } };

if (!p) return [{ json: { encontrado: false, reembolsado: false, sucesso: false, resultado: 'Nao encontrei esse pedido. Pode confirmar o numero (AN-XXXXX)?' } }];
if (!p.reembolso) return [{ json: { encontrado: true, reembolsado: false, sucesso: true, pedido: p.numero, status: p.status, resultado: 'O pedido ' + p.numero + ' nao tem reembolso registrado. Situacao atual: ' + p.status + '.' } }];

const ch = (Array.isArray(o.charges) && o.charges[0]) || null;
const tx = (ch && ch.last_transaction) || {};
const card = tx.card || {};
const lista = Array.isArray(pay.data) ? pay.data : [];
const estornos = lista.filter(x => x && (x.type === 'refund' || x.type === 'chargeback'));
const codEstorno = (estornos.find(x => x.originator_model_id) || {}).originator_model_id || null;
const estornoEm = (ch && ch.canceled_at) || (estornos[0] && estornos[0].created_at) || null;
const log = g.estorno_log || null;
const parcelas = parseInt(String(p.parcelas || tx.installments || '1').replace(/\D/g, ''), 10) || 1;
const cartao = card.last_four_digits ? ((card.brand || 'Cartao') + ' final ' + card.last_four_digits) : null;
const ePix = !cartao && (/pix/i.test(String(p.forma_pagamento || '')) || /inter/i.test(String(p.pagamento || '')) || (log && /inter|pix/i.test(String(log.rota || log.gateway || ''))));
const link = g.token ? ('https://n8n.americanutrition.com/webhook/comprovante-estorno?p=' + encodeURIComponent(p.numero) + '&k=' + g.token) : null;

const campos = {
  pedido: p.numero,
  valor: p.reembolso.valor,
  integral: !!p.reembolso.integral,
  data: fmt(estornoEm) || p.reembolso.data,
  forma: ePix ? 'Pix' : (p.forma_pagamento || p.pagamento || null),
  parcelas: parcelas,
  cartao: cartao,
  autorizacao: tx.acquirer_auth_code || null,
  nsu: tx.acquirer_nsu || null,
  codigo_estorno: codEstorno,
  pix_referencia: ePix && log ? (log.referencia || null) : null,
  situacao_processador: ch ? ch.status : null
};

const linhas = [];
linhas.push('Reembolso do pedido ' + campos.pedido + ': ' + campos.valor + (campos.integral ? ' (valor integral)' : '') + ', feito em ' + campos.data + '.');
if (cartao) linhas.push('Devolvido no cartao ' + cartao + (parcelas > 1 ? ', compra em ' + parcelas + 'x' : '') + '.');
if (ePix) linhas.push('Devolvido por Pix para a conta que pagou.');
if (campos.autorizacao) linhas.push('Codigo de autorizacao da compra: ' + campos.autorizacao + '.');
if (campos.nsu) linhas.push('NSU: ' + campos.nsu + '.');
if (campos.codigo_estorno) linhas.push('Codigo do estorno: ' + campos.codigo_estorno + '.');
if (campos.pix_referencia) linhas.push('Identificador da devolucao Pix: ' + campos.pix_referencia + '.');
if (link) linhas.push('Comprovante: ' + link);

const nota = ['O reembolso JA FOI FEITO: nao diga que esta pendente nem em analise.',
  'Passe ao cliente a data, o valor, a forma de devolucao, os codigos acima e o link do comprovante (o link abre uma pagina que pode ser salva em PDF).',
  parcelas > 1 && cartao ? 'Compra parcelada no cartao: explique que o banco continua lancando as parcelas na fatura e lanca tambem o credito do estorno, que cobre o valor total; o credito aparece na fatura atual ou na seguinte, conforme o fechamento do cartao. Se nao aparecer, o banco localiza pelo codigo de autorizacao e pelo NSU.' : (cartao ? 'Compra no cartao: o credito aparece na fatura atual ou na seguinte, conforme o fechamento do cartao.' : 'Devolucao por Pix: o valor cai na hora na conta que fez o pagamento.')].join(' ');

return [{ json: Object.assign({ encontrado: true, reembolsado: true, sucesso: true, resultado: linhas.join('\n'), nota_serena: nota, comprovante_url: link, cliente_nome: p.cliente_nome || null }, campos) }];

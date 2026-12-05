// No "Aplicar Regras" do [Serena] Core (5Z5MdXAiatwnjc73), entre o Protocolo e o Salvar Conversa.
// Recebe a decisao do "Regras de Atendimento" e o numero do "Protocolo" e devolve a saida do Cerebro ajustada
// (resposta, payload com historico/handoff/etiquetas). O Montar Resposta le daqui.
const c0 = $('Cerebro Serena').first().json || {};
const R = ($('Regras de Atendimento').first().json || {}).regras || {};
const prot = ($input.first().json || {}).protocolo || null;
const ent = ($('Normalizar').first().json || {}).entrada || {};
let ctx = {};
try { ctx = $('Carregar Contexto').first().json || {}; } catch (e) { ctx = {}; }
if (!R.ativo) return [{ json: c0 }];

const c = Object.assign({}, c0);
let payload = null;
try { payload = JSON.parse(c0.payload || '{}'); } catch (e) { payload = null; }
if (!payload || typeof payload !== 'object') return [{ json: c0 }];

const original = c0.resposta == null ? '' : String(c0.resposta);
let resp = original;
let anexoProt = '';
const nome = String(ctx.nome || ent.nome || '').trim().split(/\s+/)[0] || '';
const linhaProt = p => 'Seu número de protocolo é *' + p + '*.';

if (R.juridico || R.protRepetido) {
  // Passa para a equipe na hora: a Serena nao discute justica nem fica repetindo protocolo.
  resp = (nome ? nome + ', e' : 'E') + 'ntendo, e peço desculpas pelo transtorno. \u{1F499} Passei agora o seu atendimento para a nossa equipe, que vai te responder por aqui mesmo.' + (prot ? '\n\n' + linhaProt(prot) : '');
  c.lista = null; c.arquivo = null;
  if (!c0.handoff) {
    try {
      await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-escalar', json: true, timeout: 20000,
        body: { tipo: 'escalonamento', nome_cliente: ctx.nome || ent.nome || 'Cliente',
          motivo: (R.juridico ? '\u{1F6A8} URGENTE: cliente falou em justica, Procon, Reclame Aqui ou advogado' : 'Cliente pediu protocolo de novo') + (prot ? ' | protocolo ' + prot : '') + (R.pedido ? ' | pedido ' + R.pedido : ''),
          tentado: 'Ultima mensagem do cliente: "' + String(ent.texto || '').slice(0, 300) + '". A Serena parou de responder e passou para a equipe.',
          telefone: String(ent.telefone || '').replace(/\D/g, ''), contato_id: c0.contato_id, canal: ent.canal } });
    } catch (e) { /* o handoff abaixo ja abre a fila e pausa */ }
  }
  c.handoff = true;
  c.motivo_handoff = R.juridico ? 'juridico' : 'protocolo';
  payload.handoff = true;
  payload.motivo_handoff = c.motivo_handoff;
  payload.pausa_min = Number(ctx.pausa_handoff_min || 720);
  payload.tags = Array.from(new Set([].concat(payload.tags || [], ['humano', 'urgente', R.juridico ? 'juridico' : 'protocolo'])));
  c.tags = payload.tags;
} else {
  // Modo suporte: tira as frases que oferecem compra nova quando o cliente nao pediu.
  // Tambem quando a propria resposta AFIRMA que algo foi reembolsado/estornado/cancelado (05/12: cliente so respondeu o
  // nome e a Serena, depois de contar do reembolso, ofereceu montar pedido novo). Falar de politica ("tem devolucao",
  // "pode ser cancelada") numa venda nao conta.
  const suporteResp = /\b(foi|foram|j[aá] foi|est[aá]|est[aã]o|ficou)\s+(\S+\s+)?[*_]?(reembolsad|estornad|cancelad|devolvid)|\b(reembolsad|estornad)[oa]s?[*_]?\s+(integral|em\s|no valor|de\s)/i.test(original);
  if ((R.suporte || suporteResp) && !R.querComprar && !R.vendeu && resp) {
    const OFERTA = /(novo pedido|pedido novo|nova compra|comprar (de novo|novamente)|link de pagamento|ger(ar|o|e) (o |seu |um )?(link|pix|boleto)|(deixe|deixar|deixo|monte|montar|monto|prepare|preparar|preparo|repita|repetir|repito) (um |o |esse |seu )?(novo |mesmo )?pedido|quer que eu (monte|deixe|prepare|gere|repita)|aproveit\w* (o |um |esse )?(desconto|cupom)|quer (receber|comprar|levar|pedir) (de novo |novamente )?(os |o |as |a |mais )?(\d+ )?(frascos?|potes?|unidades?|produtos?|itens?|kits?)|quer (fazer|refazer) (o |um |outro )?pedido)/i;
    const paragrafos = resp.split(/\n{2,}/).map(par => {
      const frases = par.split(/(?<=[.!?…])\s+/);
      const ficam = frases.filter(f => !OFERTA.test(f));
      return ficam.join(' ').trim();
    }).filter(p => p);
    const limpo = paragrafos.join('\n\n').trim();
    if (limpo && limpo !== resp) { resp = limpo; c.oferta_removida = true; }
  }
  if (prot && resp) {
    resp = resp.replace(/(protocolo[^\n#]{0,40})#\s?\d{1,6}\b/gi, '$1' + prot).replace(/\bcaso\s*#\s?\d{1,6}\b/gi, 'protocolo ' + prot);
    if (resp.indexOf(prot) < 0) {
      // termina em pergunta? o protocolo entra antes dela, para a mensagem continuar fechando com a pergunta
      const pars = resp.split(/\n{2,}/);
      if (pars.length > 1 && /\?\s*$/.test(pars[pars.length - 1])) { pars.splice(pars.length - 1, 0, linhaProt(prot)); resp = pars.join('\n\n'); }
      else resp += '\n\n' + linhaProt(prot);
      anexoProt = '\n\n' + linhaProt(prot);
    }
  }
}

if (resp !== original) {
  const msgs = Array.isArray(payload.msgs) ? payload.msgs : [];
  let ultima = null;
  for (let i = msgs.length - 1; i >= 0; i--) { if (msgs[i] && msgs[i].p === 'serena') { ultima = msgs[i]; break; } }
  if (ultima) {
    if (R.juridico || R.protRepetido || String(ultima.t) === original) ultima.t = resp;
    else if (anexoProt) ultima.t = String(ultima.t) + anexoProt;
  } else if (resp) {
    msgs.push({ c: c0.contato_id, p: 'serena', t: resp, ca: ent.canal, ts: Date.now() / 1000 + 0.001, au: String(ent.modo || '') === 'reprocessar' ? 'reprocessado' : null });
    payload.msgs = msgs;
  }
  c.resposta = resp;
}
if (prot) c.protocolo = prot;
c.payload = JSON.stringify(payload);
return [{ json: c }];

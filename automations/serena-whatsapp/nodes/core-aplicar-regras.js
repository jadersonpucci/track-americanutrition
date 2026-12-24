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
  // ---- 05/12/2026 (auditorias de nov/26) ----
  const ferrA = Array.isArray(c0.ferramentas) ? c0.ferramentas : [];
  const usou = re => ferrA.some(f => re.test(String(f)));
  const nz = t => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const temUrl = f => /https?:\/\/|seguro\.americanutrition\.com|\d{20,}/i.test(f);
  // tira frases que batem em `ruim`; nunca esvazia a resposta
  const filtrar = (t, ruim) => {
    const ps = t.split(/\n{2,}/).map(par => par.split(/(?<=[.!?…])\s+/).filter(f => !ruim(f)).join(' ').trim()).filter(x => x);
    const r = ps.join('\n\n').trim();
    return r || t;
  };
  const maiuscula = t => t.replace(/(^|[.!?]\s+|\n)([a-zà-ú])/g, (m, a, b) => a + b.toUpperCase());

  // (2) despedida em loop: o cliente so agradeceu depois da despedida -> nao responde (fica registrado como silencio)
  if (R.silenciar) { resp = ''; c.silencio = true; c.lista = null; c.arquivo = null; }

  if (resp) {
    // (1a) "passei para a equipe" / "registrei a devolucao" sem ter chamado a ferramenta -> passa de verdade
    const ESCALOU = /(passei|encaminhei|repassei|transferi|enviei|direcionei|acionei)\s+(o |a |seu |sua |o seu |a sua )?(atendimento|caso|pedido|solicitacao|reclamacao|historico|mensagem|conversa|demanda|duvida)?\s*(para|pra|a|com)\s+(a |o )?(nossa |nosso )?(equipe|time|setor|atendimento humano|responsavel|financeiro|logistica|suporte)|(registrei|abri)\s+(a |o |sua |seu )?(devolucao|reclamacao|solicitacao|chamado|ocorrencia)/;
    const jaDisseAntes = (Array.isArray(ctx.historico) ? ctx.historico : []).filter(h => h && h.papel === 'serena').slice(0, 6).some(h => ESCALOU.test(nz(h.texto)));
    if (!c0.handoff && !usou(/escalar_humano|registrar_troca/) && !jaDisseAntes && ESCALOU.test(nz(resp))) {
      try {
        await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-escalar', json: true, timeout: 20000,
          body: { tipo: 'escalonamento', nome_cliente: ctx.nome || ent.nome || 'Cliente',
            motivo: 'A Serena disse ao cliente que passou o atendimento para a equipe' + (R.pedido ? ' | pedido ' + R.pedido : ''),
            tentado: 'Ultima mensagem do cliente: "' + String(ent.texto || '').slice(0, 300) + '". Resposta da Serena: "' + String(resp).slice(0, 300) + '"',
            telefone: String(ent.telefone || '').replace(/\D/g, ''), contato_id: c0.contato_id, canal: ent.canal } });
      } catch (e) { /* o handoff abaixo ja abre a fila e pausa */ }
      c.handoff = true; c.motivo_handoff = 'handoff'; c.escalado_pela_regra = true;
      payload.handoff = true; payload.motivo_handoff = 'handoff';
      payload.pausa_min = Number(ctx.pausa_handoff_min || 720);
      payload.tags = Array.from(new Set([].concat(payload.tags || [], ['humano'])));
      c.tags = payload.tags;
    }
    // (1b) prazo inventado para a equipe ("responde em ate 1 dia util")
    const PRAZO = /\s*,?\s*(em at[eé]|dentro de|no prazo de|em no m[aá]ximo|em)\s+(\d+|um|uma|dois|duas|tr[eê]s|quatro|cinco)\s*(dias?|horas?|h)\b(\s+[uú](teis|til))?|\s*,?\s*(ainda hoje|at[eé] amanh[aã]|hoje mesmo)/gi;
    // a ferramenta de troca define "equipe responde em ate 1 dia util" (troca-devolucao.workflow.js): ai o prazo e oficial
    const semPrazo = usou(/registrar_troca/) ? resp : resp.split(/\n{2,}/).map(par => par.split(/(?<=[.!?…])\s+/).map(f => /equipe|\btime\b|setor|financeiro|log[ií]stica|\beles\b/i.test(f) ? f.replace(PRAZO, '') : f).join(' ')).join('\n\n');
    if (semPrazo !== resp) { resp = semPrazo; c.prazo_removido = true; }
    // (1c) "olhei/consultei/verifiquei" sem ter consultado nada neste turno: tira o "olhei" e marca para a auditoria
    if (!usou(/buscar_pedido|consultar_status|rastrear|consultar_estrelas|gerenciar_assinatura|consultar_memoria|consultar_produto|calcular_frete|consultar_frete/)) {
      const VERBO = /\b(olhei|consultei|verifiquei|chequei|conferi)\b/i;
      if (VERBO.test(resp)) {
        let t = resp;
        t = t.replace(/\b(?:acabei de |j[aá] )?(?:olhei|consultei|verifiquei|chequei|conferi)\s+((?:o |a )?(?:seu |sua )?(?:pedido|pagamento|rastreio|cadastro)(?:\s+\*?AN-?\d{4,6}(?:-BR)?\*?)?)(?:\s+(?:aqui|agora|no sistema))*\s*,?\s*e\s+(?:ele|ela)\s+/gi, '$1 ');
        t = t.replace(/\b(?:acabei de |j[aá] )?(?:olhei|consultei|verifiquei|chequei|conferi)(?:\s+(?:aqui|agora|no sistema|rapidinho))*\s*(?:,\s*|:\s*|\s+e\s+)/gi, '');
        t = maiuscula(t.replace(/,\s*,/g, ',').replace(/ {2,}/g, ' '));
        if (t !== resp) resp = t;
        c.alegacao_sem_consulta = true;
      }
    }
    // (3) insistencia: so quando o cliente nao pediu para comprar
    if (!R.querComprar) {
      const antes = resp;
      const OFERECE = /(se preferir|prefere|caso (prefira|queira)|tamb[eé]m (posso|d[aá]|tem|aceita)|quer que eu (gere|mande|envie)|outra op[cç][aã]o|mais r[aá]pid|na hora|alternativa)/i;
      const OUTROS = { boleto: /\bpix\b|cart[aã]o|cr[eé]dito/i, pix: /boleto|cart[aã]o|cr[eé]dito/i, cartao: /\bpix\b|boleto/i };
      if (R.metodo && OUTROS[R.metodo]) resp = filtrar(resp, f => !temUrl(f) && OUTROS[R.metodo].test(f) && OFERECE.test(f));
      const NOVO_LINK = /((posso|consigo|quer que eu|se quiser,? (eu )?|tamb[eé]m posso)\s*(te\s+)?(gerar|mandar|enviar|criar|fazer|gero|mando|envio)\s+(um |outro |o )?(novo |outro )?(link|pix|boleto))|((gero|mando|crio) (um )?(outro|novo) link)|(novo link (agora|pra|para))/i;
      if (R.linkJaEnviado && !R.linkProblema && !R.vendeu) resp = filtrar(resp, f => !temUrl(f) && NOVO_LINK.test(f));
      const PEDE_CEP = /qual (é |e )?(o )?seu cep|me (passa|manda|diz|informa) (o )?(seu )?cep|passar (só )?o cep/i;
      const OFERTA2 = /(link de pagamento|ger(ar|o|e) (o |seu |um )?(link|pix|boleto)|(mand|envi)(ar|o|e) o link|monte|montar|monto|prepare|preparar|novo pedido|pedido novo|quer que eu (monte|gere|mande|prepare))/i;
      if (R.adiou && !R.vendeu) resp = filtrar(resp, f => !temUrl(f) && !/\bquando\b/i.test(f) && (PEDE_CEP.test(f) || OFERTA2.test(f)));
      const BORDAO = /(é só me chamar|e so me chamar|pode me chamar|qualquer dúvida|qualquer duvida|estou por aqui|tô por aqui|to por aqui|fico à disposição|fico a disposicao|estou à (sua )?disposição)/i;
      if (R.bordaoAntes) resp = filtrar(resp, f => BORDAO.test(f) && f.length < 140);
      if (resp !== antes) c.insistencia_removida = true;
    }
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

if (resp !== original || c.alegacao_sem_consulta) {
  const msgs = Array.isArray(payload.msgs) ? payload.msgs : [];
  let ultima = null;
  for (let i = msgs.length - 1; i >= 0; i--) { if (msgs[i] && msgs[i].p === 'serena') { ultima = msgs[i]; break; } }
  // silencio: fica registrado (texto vazio, autor 'silencio') para a rotina de sem-resposta nao reprocessar
  if (c.silencio) {
    if (ultima) { ultima.t = null; ultima.au = 'silencio'; }
    else { msgs.push({ c: c0.contato_id, p: 'serena', t: null, ca: ent.canal, ts: Date.now() / 1000 + 0.001, au: 'silencio' }); payload.msgs = msgs; }
  }
  // alegou consulta sem consultar: marca para a auditoria olhar
  else if (c.alegacao_sem_consulta && ultima && !ultima.au) ultima.au = 'revisar:sem_consulta';
  if (c.silencio) { /* ja tratado */ }
  else if (ultima) {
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

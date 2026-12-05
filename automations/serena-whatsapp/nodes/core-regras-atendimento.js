// No "Regras de Atendimento" do [Serena] Core (5Z5MdXAiatwnjc73), entre o Cerebro Serena e o Protocolo.
// 05/12/2026, caso AN-16610 (cliente pediu protocolo 8 vezes, falou em justica e recebeu oferta de compra 3 vezes).
// So decide; quem muda a resposta e o "Aplicar Regras", depois que o "Protocolo" devolve o numero.
//  - juridico: justica, Procon, Reclame Aqui, advogado... -> passa para a equipe na hora, com protocolo.
//  - protocolo repetido: pediu protocolo de novo -> passa para a equipe.
//  - modo suporte: reembolso, cancelamento, atraso, troca, reclamacao -> sem oferta de compra, salvo pedido explicito.
//  - protocolo: quem pede, quem e escalado e quem abre troca recebe AN-AAAAMMDD-NNN (serena_protocolo_obter).
//  - 05/12 (auditorias): silenciar despedida em loop; sinais de insistencia (metodo escolhido, link ja enviado, compra adiada, bordao).
const c = $input.first().json || {};
const ent = ($('Normalizar').first().json || {}).entrada || {};
let ctx = {};
try { ctx = $('Carregar Contexto').first().json || {}; } catch (e) { ctx = {}; }
const norm = t => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const ativo = !c.pausada && !c.desligado && !c.sugestao && !c.erro && String(ent.modo || '') !== 'proativo';

const hist = Array.isArray(ctx.historico) ? ctx.historico : [];   // mais recente primeiro
const cliHist = hist.filter(h => h && h.papel === 'cliente').slice(0, 8).map(h => norm(h.texto));
const txt = norm(ent.texto);

const JURIDICO = /(justica|processar\b|processo judicial|procon|reclame ?aqui|advogad|juizado|pequenas causas|danos morais|consumidor\.gov|acao judicial|orgao de defesa do consumidor)/;
const pedeProt = t => /\bprotocolo\b/.test(t);
const SUPORTE = /(reembols|estorn|cancel|devolu|devolv|nao (recebi|chegou|chegaram|veio)|atras|reclama|defeit|errad|quebrad|vazad|vencid|protocolo|troca\b|trocar|cobrad|cobranca indevida)/;
const QUER_COMPRAR = /(quero (comprar|pedir|encomendar|fazer (um |o )?(novo )?pedido)|comprar (de novo|novamente|outro|outra|mais)|novo pedido|pedido novo|mand(a|ar|e) (o |um )?link|link (de|pra|para) (pagamento|compra|comprar)|ger(a|ar|e) (o |um )?(pix|boleto|link)|quero (o |um |pagar no )?(pix|boleto|link|cartao))/;

const juridico = ativo && JURIDICO.test(txt);
const nProt = (pedeProt(txt) ? 1 : 0) + cliHist.filter(pedeProt).length;
const protRepetido = ativo && pedeProt(txt) && nProt >= 2;
const etiquetas = (Array.isArray(ctx.etiquetas) ? ctx.etiquetas : []).map(norm);
const suporte = ativo && (SUPORTE.test(txt) || cliHist.slice(0, 4).some(t => SUPORTE.test(t))
  || (Array.isArray(ctx.trocas) && ctx.trocas.length > 0)
  || etiquetas.some(e => /reembolso|troca|reclamacao|juridico/.test(e)));
const querComprar = QUER_COMPRAR.test(txt);
const ferr = Array.isArray(c.ferramentas) ? c.ferramentas : [];
const vendeu = ferr.some(f => /^gerar_|cupom/.test(String(f)));

const achaPedido = t => { const m = String(t || '').match(/\bAN-?\s?(\d{4,6})(-BR)?\b/i); return m ? ('AN-' + m[1] + (m[2] ? m[2].toUpperCase() : '')) : null; };
let pedido = achaPedido(ent.texto) || achaPedido(c.resposta);
for (let i = 0; !pedido && i < hist.length && i < 12; i++) pedido = achaPedido(hist[i] && hist[i].texto);

const precisaProt = ativo && (pedeProt(txt) || juridico || protRepetido || c.handoff === true || ferr.indexOf('registrar_troca') >= 0);
const tipo = juridico ? 'juridico' : (ferr.indexOf('registrar_troca') >= 0 ? 'troca' : (c.handoff ? 'escalonamento' : (suporte ? 'suporte' : 'atendimento')));

// ---- 05/12/2026 (auditorias de nov/26): despedida em loop e insistencia ----
// Despedida: a ultima fala da Serena ja se despediu (sem pergunta no fim) e o cliente so agradeceu/confirmou -> silencio.
const serHist = hist.filter(h => h && h.papel === 'serena');
const ultSerena = norm((serHist[0] || {}).texto);
const DESPEDIDA = /(e so me chamar|pode me chamar|me chama|qualquer duvida|fico (a|aqui a) disposicao|estou a (sua )?disposicao|disponha|ate (mais|logo|breve|amanha|a proxima)|bom dia|boa tarde|boa noite|otimo dia|otima semana|bom descanso|boa recuperacao|fique com deus|deus (te |a |o )?abencoe|abraco|beijo|por nada|imagina|tenha um)/;
const serenaDespediu = !!ultSerena && !/\?[^a-z0-9]*$/.test(ultSerena) && DESPEDIDA.test(ultSerena.slice(-160));
const OK_PALAVRAS = new Set(('ok okay okey oki ta tah bom boa beleza blz show otimo otima perfeito perfeita certo certinho combinado entendi entendido valeu vlw obrigado obrigada obrigados obg brigado brigada muito muitissimo demais mesmo viu grato grata gratidao amem senhor deus te a o abencoe abencoa igualmente voce vc tambem tb pra para dia noite tarde tchau ate mais logo isso sim top maravilha serena querida flor tmj ja eu e de nada imagina sucesso amanha').split(' '));
const palavras = txt.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
const sobra = palavras.filter(w => !OK_PALAVRAS.has(w));
// precisa de agradecimento/confirmacao de verdade (ou so emoji): "Bom dia" no dia seguinte e conversa nova, nao despedida
const ACK = /^(ok|okay|okey|oki|beleza|blz|show|otimo|otima|perfeito|perfeita|certo|certinho|combinado|entendi|entendido|valeu|vlw|obrigado|obrigada|obrigados|obg|brigado|brigada|grato|grata|gratidao|amem|abencoe|abencoa|igualmente|tchau|top|maravilha|tmj)$/;
const soAgradece = txt.length <= 80 && txt.indexOf('?') < 0 && sobra.length === 0 && (palavras.length === 0 || palavras.some(w => ACK.test(w)));
const silenciar = ativo && serenaDespediu && soAgradece && ferr.length === 0 && c.handoff !== true && !juridico && !protRepetido;
// Insistencia: forma de pagamento ja escolhida, link ja enviado (sem problema relatado), compra adiada, bordao repetido.
const METODO = t => { const m = t.match(/(?:vou (?:pagar|fazer|querer)|prefiro|quero|pode ser|vai ser|faco|pago|escolhi|fico com|melhor|opto por)(?: (?:no|na|o|a|pelo|pela|por|com|em|de))? (boleto|pix|cartao|credito)/) || t.match(/^(?:no |pelo |de |via )?(boleto|pix|cartao|credito)\W*$/); return m ? (m[1] === 'credito' ? 'cartao' : m[1]) : null; };
let metodo = null;
for (const t of [txt].concat(cliHist.slice(0, 4))) { metodo = METODO(t); if (metodo) break; }
const linkProblema = /(nao (abre|abriu|carrega|carregou|consigo|consegui|funciona|funcionou|foi|deu|aparece|gerou)|deu erro|\berro\b|expir|vencid|venceu|invalid|travou)/.test([txt].concat(cliHist.slice(0, 1)).join(' | '));
const linkJaEnviado = serHist.slice(0, 6).some(h => /seguro\.americanutrition\.com\/(?!depoimentos|avaliar)[a-z0-9]{6,9}\b|\/checkout|\/cart\//.test(norm(h.texto)));
const adiou = !querComprar && /(fim do mes|final do mes|mes que vem|proximo mes|semana que vem|depois (eu )?(compro|vejo|faco|peco|te chamo|te falo)|vou pensar|mais (pra|para) frente|quando (receber|cair|sair|entrar)|agora nao|outro dia|amanha (eu )?(vejo|compro|continuo|faco|te chamo)|continuidade amanha)/.test([txt].concat(cliHist.slice(0, 2)).join(' | '));
const bordaoAntes = /(e so me chamar|pode me chamar|qualquer duvida|estou por aqui|to por aqui|fico (a|aqui a) disposicao|estou a (sua )?disposicao)/.test(ultSerena);

return [{ json: {
  regras: { ativo, juridico, protRepetido, pedeProt: ativo && pedeProt(txt), suporte, querComprar, vendeu, precisaProt, tipo, pedido,
    silenciar, serenaDespediu, metodo, linkProblema, linkJaEnviado, adiou, bordaoAntes },
  proto_payload: JSON.stringify({ precisa: precisaProt ? 'true' : 'false', contato_id: c.contato_id || '', telefone: String(ent.telefone || '').replace(/\D/g, ''), tipo: tipo, pedido: pedido || '', resumo: String(ent.texto || '').slice(0, 300) })
} }];

// No "Regras de Atendimento" do [Serena] Core (5Z5MdXAiatwnjc73), entre o Cerebro Serena e o Protocolo.
// 05/12/2026, caso AN-16610 (cliente pediu protocolo 8 vezes, falou em justica e recebeu oferta de compra 3 vezes).
// So decide; quem muda a resposta e o "Aplicar Regras", depois que o "Protocolo" devolve o numero.
//  - juridico: justica, Procon, Reclame Aqui, advogado... -> passa para a equipe na hora, com protocolo.
//  - protocolo repetido: pediu protocolo de novo -> passa para a equipe.
//  - modo suporte: reembolso, cancelamento, atraso, troca, reclamacao -> sem oferta de compra, salvo pedido explicito.
//  - protocolo: quem pede, quem e escalado e quem abre troca recebe AN-AAAAMMDD-NNN (serena_protocolo_obter).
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

return [{ json: {
  regras: { ativo, juridico, protRepetido, pedeProt: ativo && pedeProt(txt), suporte, querComprar, vendeu, precisaProt, tipo, pedido },
  proto_payload: JSON.stringify({ precisa: precisaProt ? 'true' : 'false', contato_id: c.contato_id || '', telefone: String(ent.telefone || '').replace(/\D/g, ''), tipo: tipo, pedido: pedido || '', resumo: String(ent.texto || '').slice(0, 300) })
} }];

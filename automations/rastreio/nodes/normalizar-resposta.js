// No "Normalizar Resposta" do "America Nutrition - Rastreio Personalizado v3" (Pobps91zvSWe9wCA), POST /webhook/rastreio/buscar
// (track.americanutrition.com, Serena, Rastreio Proativo). Copia do que esta no ar em 12/12/2026.

// Frase nova para pedido pronto aguardando coleta
const FRASE_AGUARDANDO_COLETA = 'Seu pedido foi separado, embalado e está em nosso CDI aguardando a coleta da transportadora';

// Tradução de status que vêm das transportadoras para textos mais amigáveis
function traduzirStatus(texto, detalhe) {
  let outTexto = texto;
  let outDetalhe = detalhe;

  // Traduz o detalhe de forma independente (não depende de o status casar antes)
  if (detalhe) {
    const dNorm = String(detalhe).toLowerCase().trim();
    if (dNorm.includes('aguardando postagem pelo remetente')) {
      outDetalhe = FRASE_AGUARDANDO_COLETA;
    }
  }

  // Traduz o texto principal (título do evento)
  if (texto) {
    const tNorm = String(texto).trim().toLowerCase();
    const traducoes = [
      { match: ['aguardando postagem pelo remetente'], texto: FRASE_AGUARDANDO_COLETA },
      { match: ['etiqueta emitida'], texto: 'Remessa preparada' },
    ];
    for (const tr of traducoes) {
      for (const m of tr.match) {
        if (tNorm === m || tNorm.includes(m)) {
          outTexto = tr.texto;
          break;
        }
      }
    }
  }

  return { texto: outTexto, detalhe: outDetalhe };
}

// Normalizador combinado: Envia (dados do pedido + destino) + PacoteVício (eventos ricos com cidade)
// v3.1: mascara origem real + oculta cidade no evento de coleta + substitui link Medallia pelo de avaliação da America Nutrition
const input = $('Preparar chamada Envia').first().json;
const enviaResp = $('Envia.com - Tracking').first().json;
const pacoteResp = $('PacoteVício - Tracking').first().json;

let itemEnvia = (enviaResp && enviaResp.data && enviaResp.data[0]) || {};

// 12/12/2026: etiqueta J&T emitida pela FRENET (codigo 888...) nao existe na conta do Envia, e o Correios (PacoteVicio)
// nao conhece o codigo: a pagina mostrava "Correios / Em processamento" para pacote ja entregue (caso AN-16377,
// entregue em 10/11 em Guarabira/PB). Quando o Envia nao traz eventos, usa o rastreio da Frenet (no "Frenet - Tracking
// J&T", so roda para codigo 888) no mesmo formato de texto da J&T, e o normalizador J&T abaixo trata igual.
let frenetResp = null;
try { frenetResp = $('Frenet - Tracking J&T').first().json; } catch (e) { frenetResp = null; }
const frenetEventos = (frenetResp && Array.isArray(frenetResp.TrackingEvents)) ? frenetResp.TrackingEvents : [];
if (!(itemEnvia.eventHistory && itemEnvia.eventHistory.length) && frenetEventos.length) {
  // codigo de scan como o Envia manda para a J&T (100 entregue, 94 saiu para entrega, 90 chegada, 50 saida, 10 coleta)
  const scanJT = (e) => { const t = String(e.EventDescription || '').toLowerCase(); const ty = String(e.EventType || ''); if (ty === '9' || /assinado|entregue/.test(t)) return '100'; if (ty === '5' || /est[áa] enviando a encomenda|saiu para entrega/.test(t)) return '94'; if (/retirou a encomenda|coletad/.test(t)) return '10'; if (/sa[íi]da/.test(t)) return '50'; if (/chegada/.test(t)) return '90'; return '1'; };
  const evs = frenetEventos.map(e => ({ event: '', description: scanJT(e), location: String(e.EventDescription || '').trim(), date: String(e.EventDateTime || '').replace('T', ' ').slice(0, 19) }));
  const ent = frenetEventos.find(e => String(e.EventType) === '9' || /assinado|entregue/i.test(String(e.EventDescription || '')));
  itemEnvia = Object.assign({}, itemEnvia, {
    trackingNumber: frenetResp.TrackingNumber || input.codigo,
    carrierDescription: 'jtexpress',
    serviceDescription: 'J&T Express',
    status: ent ? 'Delivered' : 'In transit',
    deliveredAt: ent ? String(ent.EventDateTime).replace('T', ' ').slice(0, 19) : null,
    trackUrlSite: 'https://www.jtexpress.com.br/',
    eventHistory: evs
  });
}
const dest = itemEnvia.destination || {};

// =========================
// Configuração de mascaramento de origem
// =========================
const ORIGEM_REAL = 'SANTOS/SP';
const ORIGEM_MASCARADA = 'Centro de Distribuição America Nutrition Brasil';

function mascararOrigem(local) {
  if (!local) return local;
  // Cobre formato Correios (SANTOS/SP) e formato Loggi (Santos, sem UF)
  const norm = String(local).toUpperCase().trim();
  if (norm === ORIGEM_REAL || norm === 'SANTOS' || norm === 'SANTOS / SP') return ORIGEM_MASCARADA;
  return local;
}

// v3.1: evento de COLETA nao deve exibir cidade (protege a origem real do envio).
// As atualizacoes seguintes (bases, transferencias, entrega) continuam mostrando cidade.
// Evento de coleta propriamente dito (recebe chave picked_up)
function ehColetaRealizada(descricaoLower) {
  return /coleta do pacote foi feita|pacote foi coletado|coleta foi feita/.test(descricaoLower || '');
}
// Qualquer evento na fase de origem (coleta + etiqueta/pronto para coleta) -> ocultar cidade
function ehEventoColeta(descricaoLower) {
  return ehColetaRealizada(descricaoLower) || /pronto para a coleta|etiqueta de envio|coletado/.test(descricaoLower || '');
}

// =========================
// Entrega x nao-entrega: "Objeto nao entregue - carteiro nao atendido" contem "entregue",
// entao a checagem de falha vem SEMPRE antes da de entrega.
// =========================
const RE_NAO_ENTREGUE = /n[ãa]o entregue|n[ãa]o foi entregue|tentativa de entrega|n[ãa]o atendido|destinat[áa]rio ausente|ausente|endere[çc]o incorreto|endere[çc]o insuficiente|recusad|aguardando retirada|dispon[íi]vel para retirada|n[ãa]o procurado|n[ãa]o foi poss[íi]vel/;
const RE_DEVOLUCAO = /devolvid|devolu[çc][ãa]o|entregue ao remetente|retorn(ou|ando) ao remetente/;
function chaveEntrega(descLower) {
  const d = descLower || '';
  if (RE_DEVOLUCAO.test(d)) return 'returned';
  if (RE_NAO_ENTREGUE.test(d)) return 'exception';
  if (/entregue/.test(d)) return 'delivered';
  return '';
}

// =========================
// Substituição do link de pesquisa dos Correios pelo nosso
// =========================
const LINK_AVALIACAO = 'https://seguro.americanutrition.com/avaliar_entrega';
const MSG_AVALIACAO = `[AVALIACAO_CARD]${LINK_AVALIACAO}`;

// =========================
// Remessa de importação (fixa por bimestre)
// =========================
function gerarRemessaBimestre(dataRef) {
  const d = dataRef ? new Date(dataRef) : new Date();
  const ano = d.getFullYear();
  const bimestre = Math.ceil((d.getMonth() + 1) / 2);
  const seed = `ANB-USA-IMP-${ano}-Q${bimestre}-SHIPMENT`;
  let hash1 = 0, hash2 = 0;
  for (let i = 0; i < seed.length; i++) {
    const c = seed.charCodeAt(i);
    hash1 = ((hash1 << 5) - hash1) + c;
    hash2 = ((hash2 << 7) + hash2) ^ c;
    hash1 |= 0; hash2 |= 0;
  }
  const combined = Math.abs(hash1 * 31 + hash2);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let sufixo = '';
  let h = combined;
  for (let i = 0; i < 4; i++) {
    sufixo += chars[h % chars.length];
    h = Math.floor(h / chars.length);
  }
  return `ANB-USA-${ano}-${bimestre}-${sufixo}`;
}

function substituirLinkPesquisa(detalhe, chaveStatus) {
  if (!detalhe) return detalhe;
  // Quando for evento de entrega e contiver link de pesquisa Medallia/Correios
  if (chaveStatus === 'delivered' && /medallia|survey/i.test(detalhe)) {
    return MSG_AVALIACAO;
  }
  return detalhe;
}

// =========================
// Transportadora: nome amigavel (Envia devolve "jtexpress", "loggi"...)
// =========================
const CARRIER_NOMES = { jtexpress: 'J&T Express', jt: 'J&T Express', loggi: 'Loggi', correios: 'Correios', fedex: 'FedEx', dhl: 'DHL', ups: 'UPS', usps: 'USPS' };
function nomeTransportadora(c) {
  const k = String(c || '').toLowerCase().replace(/[^a-z]/g, '');
  return CARRIER_NOMES[k] || c || 'Correios';
}

// =========================
// J&T Express via Envia: o evento vem "torto":
//   description = codigo numerico do scan (10 coleta, 50 saida, 90/92 chegada, 94/60 saiu p/ entrega, 100 entregue)
//   event       = status generico em ingles ("Shipped", "Picked Up")
//   location    = texto em portugues com as bases entre colchetes
//   ex.: "[Guarulhos] Saída da encomenda expressa [SP GRU] enviada para [RS NSR]"
// =========================
const EVENT_MAPA = { 'picked up': 'picked_up', 'pickedup': 'picked_up', 'shipped': 'in_transit', 'in transit': 'in_transit', 'out for delivery': 'out_for_delivery', 'delivered': 'delivered', 'exception': 'exception', 'returned': 'returned', 'created': 'created', 'pending': 'created', 'label created': 'created' };
const CIDADES_ORIGEM = /^(santos|s[ãa]o vicente|praia grande|cubat[ãa]o|guaruj[áa])$/i;

function ehFormatoJT(e) {
  return /^\d{1,3}$/.test(String(e.description || '').trim()) || /^\[[^\]]+\]/.test(String(e.location || ''));
}

const UFS = new Set(['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO']);
const UF_NOME = { AC:'Acre', AL:'Alagoas', AP:'Amapá', AM:'Amazonas', BA:'Bahia', CE:'Ceará', DF:'Distrito Federal', ES:'Espírito Santo', GO:'Goiás', MA:'Maranhão', MT:'Mato Grosso', MS:'Mato Grosso do Sul', MG:'Minas Gerais', PA:'Pará', PB:'Paraíba', PR:'Paraná', PE:'Pernambuco', PI:'Piauí', RJ:'Rio de Janeiro', RN:'Rio Grande do Norte', RS:'Rio Grande do Sul', RO:'Rondônia', RR:'Roraima', SC:'Santa Catarina', SP:'São Paulo', SE:'Sergipe', TO:'Tocantins' };

// codigo de base J&T ("SP GRU", "CAM -BA", "SVT 02-SP") -> UF
function ufDoCodigo(codigoBase) {
  const toks = String(codigoBase || '').toUpperCase().split(/[^A-Z]+/).filter(Boolean);
  return toks.find(t => t.length === 2 && UFS.has(t)) || '';
}
// Um codigo de base parece codigo (e nao um texto como "Assinar pelo próprio")
function ehCodigoBase(txt) { return /^[A-Z0-9 -]{2,12}$/.test(String(txt || '').trim()) && /[A-Z]{2}/.test(txt); }

function cidadeFmtJT(cidade, uf) {
  if (!cidade) return '';
  if (cidade === ORIGEM_MASCARADA) return cidade;
  return uf ? `${cidade}/${uf}` : cidade;
}

// Passo 1: le o evento cru da J&T e extrai cidade, codigo da base, destino e texto limpo
function lerEventoJT(e) {
  const loc = String(e.location || '').trim();
  const brackets = [...loc.matchAll(/\[([^\]]+)\]/g)].map(m => m[1].trim());
  const codigo = String(e.description || '').trim();
  // cidade = primeiro colchete que NAO e codigo de base
  const cidadeRaw = brackets.find(b => !ehCodigoBase(b)) || '';
  const codigosBase = brackets.filter(b => ehCodigoBase(b));
  const baseAtual = codigosBase[0] || '';
  // "enviada para [XYZ]" -> destino
  const mDest = loc.match(/enviad[ao] para\s*\[([^\]]+)\]/i);
  const baseDestino = mDest ? mDest[1].trim() : '';
  const textoLimpo = loc.replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
  return { codigo, cidadeRaw, baseAtual, baseDestino, textoLimpo, tl: textoLimpo.toLowerCase(), brackets, event: String(e.event || '').toLowerCase().trim(), date: e.date };
}

// Passo 2: classifica e monta o evento final (usa o mapa codigo->cidade construido com todos os eventos)
function montarEventoJT(r, mapaBases, destPedido, mapaUfCidade) {
  let cidade = r.cidadeRaw;
  const semAcento = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const uf = ufDoCodigo(r.baseAtual) || (mapaUfCidade && mapaUfCidade[r.cidadeRaw]) || (destPedido && destPedido.state && r.cidadeRaw && semAcento(destPedido.city) === semAcento(r.cidadeRaw) ? destPedido.state : '');
  const mascarada = CIDADES_ORIGEM.test(cidade);
  if (mascarada) cidade = ORIGEM_MASCARADA;
  const aqui = cidadeFmtJT(cidade, uf);
  const tl = r.tl, codigo = r.codigo;
  let chave = EVENT_MAPA[r.event] || '';
  let status = '', detalhe = '', unidade = '', localDestino = '', transf = false;

  // destino (para saidas): cidade conhecida pelo codigo, senao o estado
  function nomeDestino(baseDestino) {
    if (!baseDestino) return '';
    const c = mapaBases[baseDestino];
    const ufD = ufDoCodigo(baseDestino);
    if (c && !CIDADES_ORIGEM.test(c)) return cidadeFmtJT(c, ufD);
    if (ufD && destPedido && destPedido.state === ufD && destPedido.city) return `${destPedido.city}/${ufD}`;
    if (ufD) return UF_NOME[ufD] || ufD;
    return '';
  }

  if (RE_DEVOLUCAO.test(tl)) { chave = 'returned'; status = 'Pacote em devolução'; detalhe = r.textoLimpo; unidade = aqui; }
  else if (RE_NAO_ENTREGUE.test(tl) || /n[ãa]o entregue|falha na entrega|entrega n[ãa]o realizada/.test(tl)) { chave = 'exception'; status = 'Tentativa de entrega sem sucesso'; detalhe = r.textoLimpo; unidade = aqui; }
  else if (codigo === '100' || /assinado|assinatura|entregue|delivered/.test(tl) || r.event === 'delivered') {
    chave = 'delivered'; status = 'Pacote entregue'; unidade = aqui;
    // "O signatário é [Assinar pelo próprio]" / "[NOME]"
    const sig = r.brackets.find(b => !ehCodigoBase(b) && b !== r.cidadeRaw) || '';
    if (/pr[óo]prio/i.test(sig)) detalhe = 'Recebido pelo próprio destinatário';
    else if (/^outros?$/i.test(sig)) detalhe = 'Recebido por outra pessoa no endereço';
    else if (sig) detalhe = 'Recebido por ' + sig;
  }
  else if (codigo === '94' || codigo === '60' || /est[áa] enviando a encomenda|saiu para entrega|em rota de entrega|out for delivery/.test(tl) || r.event === 'out for delivery') {
    chave = 'out_for_delivery'; status = 'Saiu para entrega'; unidade = aqui; detalhe = 'Entregador a caminho do seu endereço. Deixe alguém pra receber.';
  }
  else if (codigo === '10' || /retirou a encomenda|coletad|picked up/.test(tl) || r.event === 'picked up') {
    chave = 'picked_up'; status = 'Pacote coletado'; unidade = ''; // origem sensivel: sem cidade
  }
  else if (codigo === '50' || /sa[íi]da|enviad[ao] para|despachad/.test(tl)) {
    chave = 'in_transit';
    status = mascarada ? 'Saiu do nosso centro de distribuição' : (cidade ? `Saiu de ${cidade}` : 'Saiu da base');
    localDestino = nomeDestino(r.baseDestino);
    transf = !!localDestino;
    unidade = mascarada ? '' : aqui;
  }
  else if (codigo === '92') { chave = 'in_transit'; status = 'Chegou na base de entrega'; unidade = mascarada ? '' : aqui; }
  else if (codigo === '90' || /chegada|chegou|recebid/.test(tl)) { chave = 'in_transit'; status = mascarada ? 'Chegou no nosso centro de distribuição' : 'Chegou na base de triagem'; unidade = mascarada ? '' : aqui; }
  else if (codigo === '70' || /problema|falha|ocorr[êe]ncia|extraviad|avari|recusad/.test(tl) || r.event === 'exception') { chave = 'exception'; status = 'Precisa de atenção'; detalhe = r.textoLimpo; unidade = aqui; }
  else { status = r.textoLimpo || r.event || '—'; if (!chave) chave = 'in_transit'; unidade = aqui; }

  // Nunca expor nome do entregador / telefone da filial (texto interno da J&T)
  if (detalhe && /entregador|ligue para|filial|0800/i.test(detalhe) && !/^Entregador a caminho/.test(detalhe)) detalhe = '';

  return {
    data: r.date ? r.date.replace(' ', 'T') + '-03:00' : null,
    status, status_chave: chave, detalhe,
    unidade,
    local_origem: aqui && chave !== 'picked_up' ? aqui.toUpperCase() : '',
    local_destino: localDestino,
    eh_transferencia: transf,
    _dedupe: `${codigo}|${cidade}|${status}`
  };
}

// Passo 3: lista completa -> mapa de bases, monta, e junta scans repetidos (a J&T repete o mesmo scan varias vezes)
function normalizarEventosJT(lista, destPedido) {
  const lidos = lista.map(lerEventoJT);
  const mapaBases = {};
  const mapaUfCidade = {};
  for (const r of lidos) if (r.baseAtual && r.cidadeRaw) { mapaBases[r.baseAtual] = r.cidadeRaw; const u = ufDoCodigo(r.baseAtual); if (u) mapaUfCidade[r.cidadeRaw] = u; }
  const out = [];
  for (const r of lidos) {
    const ev = montarEventoJT(r, mapaBases, destPedido, mapaUfCidade);
    const ant = out[out.length - 1];
    if (ant && ant._dedupe === ev._dedupe) continue; // consecutivo igual: fica o mais recente (lista vem do mais novo pro mais antigo)
    out.push(ev);
  }
  return out.map(ev => { delete ev._dedupe; return ev; });
}

// =========================
// 1) Eventos: prioriza PacoteVício (tem cidade), fallback pro Envia
// =========================
let eventos = [];

if (pacoteResp && Array.isArray(pacoteResp.eventos) && pacoteResp.eventos.length > 0) {
  eventos = pacoteResp.eventos.map(e => {
    const u = e.unidade || {};
    const ud = e.unidadeDestino || {};
    const enderecoOrigem = u.endereco || {};
    const enderecoDestino = ud.endereco || {};

    const localOrigemRaw = [enderecoOrigem.cidade, enderecoOrigem.uf].filter(Boolean).join('/').toUpperCase();
    const localDestinoRaw = [enderecoDestino.cidade, enderecoDestino.uf].filter(Boolean).join('/').toUpperCase();

    // Aplica mascaramento
    const localOrigem = mascararOrigem(localOrigemRaw);
    const localDestino = mascararOrigem(localDestinoRaw);

    const descricaoLower = (e.descricao || '').toLowerCase();
    let chave = chaveEntrega(descricaoLower);
    if (chave) { /* delivered / exception / returned ja decidido */ }
    else if (/saiu para entrega/.test(descricaoLower)) chave = 'out_for_delivery';
    else if (/postado/.test(descricaoLower)) chave = 'picked_up';
    else if (/etiqueta emitida/.test(descricaoLower)) chave = 'created';
    else if (/transfer[êe]ncia|tr[âa]nsito|expedido/.test(descricaoLower)) chave = 'in_transit';
    else if (/corre[çc][ãa]o de rota|mal encaminhado/.test(descricaoLower)) chave = 'exception';

    let dataIso = null;
    if (e.dtHrCriado && e.dtHrCriado.date) {
      dataIso = e.dtHrCriado.date.split('.')[0].replace(' ', 'T') + '-03:00';
    }

    // Substitui link de pesquisa quando for entrega
    const detalheEvento = substituirLinkPesquisa(e.detalhe || '', chave);

    // v3.1: no evento de coleta, oculta a cidade (origem sensivel)
    const ehColeta = ehEventoColeta(descricaoLower);
    if (!chave && ehColetaRealizada(descricaoLower)) chave = 'picked_up';

    return {
      data: dataIso,
      status: e.descricao || '—',
      status_chave: chave,
      detalhe: detalheEvento,
      unidade: u.tipo || '',
      local_origem: ehColeta ? '' : (localOrigem || ''),
      local_destino: ehColeta ? '' : (localDestino || ''),
      eh_transferencia: ehColeta ? false : !!(localDestino && localDestino !== localOrigem)
    };
  });
} else {
  // Fallback: eventos do Envia (Correios/Loggi no formato descritivo; J&T no formato codigo+location)
  const listaEnvia = itemEnvia.eventHistory || [];
  const ehJT = listaEnvia.length > 0 && listaEnvia.every(ehFormatoJT);
  eventos = ehJT ? normalizarEventosJT(listaEnvia, dest) : listaEnvia.map(e => {
    const desc = e.description || '';
    const descLower = desc.toLowerCase();
    let chave = chaveEntrega(descLower);
    if (chave) { /* delivered / exception / returned ja decidido */ }
    else if (/saiu para entrega/.test(descLower)) chave = 'out_for_delivery';
    else if (/postado|etiqueta emitida/.test(descLower)) chave = 'created';
    else if (/transfer|trânsito|transito/.test(descLower)) chave = 'in_transit';

    // v3.1: no evento de coleta, oculta a cidade (origem sensivel)
    const ehColeta = ehEventoColeta(descLower);
    if (!chave && ehColetaRealizada(descLower)) chave = 'picked_up';

    return {
      data: e.date ? e.date.replace(' ', 'T') + '-03:00' : null,
      status: e.description || '—',
      status_chave: chave,
      detalhe: '',
      unidade: e.event || '',
      local_origem: ehColeta ? '' : mascararOrigem(e.location || ''),
      local_destino: '',
      eh_transferencia: false
    };
  });
}

// Quem recebeu (J&T informa no evento de entrega) - capturado antes do card de avaliacao trocar o detalhe
const recebidoPorEvento = (eventos.find(ev => ev.status_chave === 'delivered' && /^Recebido por /.test(ev.detalhe || '')) || { detalhe: '' }).detalhe.replace(/^Recebido por /, '');
const recebidoProprio = eventos.some(ev => ev.status_chave === 'delivered' && /pr[óo]prio destinat/.test(ev.detalhe || ''));

// =========================
// 1b) Card de avaliacao em TODA entrega, independente da transportadora.
//     (Correios ja vem via link Medallia substituido; J&T/Loggi nao mandam link nenhum.)
// =========================
for (const ev of eventos) {
  if (ev.status_chave === 'delivered' && !/\[AVALIACAO_CARD\]/.test(ev.detalhe || '')) {
    ev.detalhe = MSG_AVALIACAO;
  }
}

// =========================
// 7) Evento sintético "Importado dos EUA" (12 dias antes da postagem)
// =========================
const dataPostagem = itemEnvia.pickupDate
  ? new Date(itemEnvia.pickupDate.replace(' ', 'T'))
  : (eventos.length > 0 && eventos[eventos.length - 1].data ? new Date(eventos[eventos.length - 1].data) : null);

if (dataPostagem && !isNaN(dataPostagem)) {
  const dataImportacao = new Date(dataPostagem);
  dataImportacao.setDate(dataImportacao.getDate() - 12);
  const dataImportacaoIso = dataImportacao.toISOString().split('.')[0] + '-03:00';
  const remessa = gerarRemessaBimestre(dataPostagem);

  eventos.push({
    data: dataImportacaoIso,
    status: 'Importação Concluída (Estados Unidos)',
    status_chave: 'imported',
    detalhe: `Remessa ${remessa} desembarcou no Brasil`,
    unidade: 'America Nutrition USA',
    local_origem: 'ESTADOS UNIDOS',
    local_destino: 'BRASIL',
    eh_transferencia: true,
    eh_importacao: true
  });
}

// =========================
// 2) Status atual
// =========================
const statusMapa = {
  'pending': 'created', 'created': 'created', 'label_created': 'created',
  'picked_up': 'picked_up', 'shipped': 'in_transit', 'in_transit': 'in_transit',
  'out_for_delivery': 'out_for_delivery', 'delivered': 'delivered',
  'exception': 'exception', 'returned': 'returned', 'cancelled': 'exception'
};
const statusEnvia = (itemEnvia.status || '').toLowerCase().replace(/\s+/g, '_');
let statusChave = statusMapa[statusEnvia] || 'in_transit';
let statusAtual = itemEnvia.informationDetail || itemEnvia.status || 'Em processamento';
let detalheAtual = '';

if (eventos.length > 0 && eventos[0].status_chave) {
  statusChave = eventos[0].status_chave;
  statusAtual = eventos[0].status;
  detalheAtual = eventos[0].detalhe || '';
}

// =========================
// 3) Atrasado?
// =========================
const atrasado = !!(pacoteResp && pacoteResp.atrasado === true);

// =========================
// 4) Última atualização
// =========================
const ultimaAtualizacao = (eventos[0] && eventos[0].data)
  || (itemEnvia.shippedAt ? itemEnvia.shippedAt.replace(' ', 'T') + '-03:00' : null)
  || new Date().toISOString();

// =========================
// 5) Endereço do destinatário (Envia)
// =========================
const cidadeDestino = [dest.city, dest.state].filter(Boolean).join('/');
const enderecoCompleto = [
  dest.street && dest.number ? `${dest.street}, ${dest.number}` : dest.street,
  dest.district,
  cidadeDestino,
  dest.postalCode ? `CEP ${dest.postalCode}` : null
].filter(Boolean).join(' · ');

// =========================
// 6) Previsão de entrega
// =========================
let previsao = itemEnvia.estimatedDelivery ? itemEnvia.estimatedDelivery.split(' ')[0] : null;
if (pacoteResp && pacoteResp.dtPrevista) {
  const m = pacoteResp.dtPrevista.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) previsao = `${m[3]}-${m[2]}-${m[1]}`;
}

const payload = {
  sucesso: true,
  pedido: input.pedido || null,
  rastreio: {
    codigo: itemEnvia.trackingNumber || input.codigo,
    transportadora: nomeTransportadora(itemEnvia.carrierDescription),
    servico: itemEnvia.serviceDescription || (pacoteResp && pacoteResp.tipoPostal && pacoteResp.tipoPostal.categoria) || null,
    status_atual: statusAtual,
    status_chave: statusChave,
    detalhe_atual: detalheAtual,
    atrasado: atrasado,
    previsao_entrega: previsao,
    entregue_em: itemEnvia.deliveredAt || null,
    recebido_por: itemEnvia.signedBy || recebidoPorEvento || (recebidoProprio ? 'o próprio destinatário' : null),
    postado_em: itemEnvia.pickupDate || null,
    ultima_atualizacao: ultimaAtualizacao,
    track_url_correios: itemEnvia.trackUrlSite || `https://rastreamento.correios.com.br/app/index.php?${itemEnvia.trackingNumber || input.codigo}`,
    destino: {
      nome: dest.name || null,
      cidade: cidadeDestino || null,
      bairro: dest.district || null,
      cep: dest.postalCode || null,
      endereco_completo: enderecoCompleto || null
    },
    eventos
  }
};


// Pós-processamento: traduz textos vindos das transportadoras
if (payload.rastreio && Array.isArray(payload.rastreio.eventos)) {
  for (const ev of payload.rastreio.eventos) {
    const trad = traduzirStatus(ev.status, ev.detalhe);
    ev.status = trad.texto;
    ev.detalhe = trad.detalhe;
  }
}
// Atualiza status_atual e detalhe_atual
if (payload.rastreio) {
  const tradAtual = traduzirStatus(payload.rastreio.status_atual, payload.rastreio.detalhe_atual);
  payload.rastreio.status_atual = tradAtual.texto;
  payload.rastreio.detalhe_atual = tradAtual.detalhe;
}

return [{ json: payload }];

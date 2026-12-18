// [Serena] Historico de Pedidos · no "Montar Historico".
// Para cada contato: acha os pedidos pelo telefone (/webhook/buscar-pedidos-telefone), le os pedidos completos na
// Shopify (pagamento, cancelamento, estorno, envio) e, para os que tem rastreio, o motor do track
// (/webhook/rastreio/buscar): postagem, ultimo evento e local, previsao, entrega. Monta um texto curto que o Core
// coloca no contexto da Serena (core-carregar-contexto.sql). Rastreio ja entregue fica guardado e nao e consultado de novo.
const NL = String.fromCharCode(10);
const N8N = 'https://n8n.americanutrition.com/webhook/';
const TZ = 'America/Sao_Paulo';
const MAX_RASTREIO = 8;      // consultas ao motor por contato por rodada
const DIAS_RASTREIO = 365;   // so consulta rastreio de pedido dos ultimos N dias
const MAX_LINHAS = 8;        // pedidos detalhados no texto

const hojeISO = new Date().toLocaleDateString('en-CA', { timeZone: TZ });
const diaNum = s => { const m = String(s == null ? '' : s).match(/(\d{4})-(\d{2})-(\d{2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; };
const hojeNum = diaNum(hojeISO);
const diaBR = s => { if (!s) return null; const d = new Date(s); if (isNaN(d)) return null; return d.toLocaleDateString('en-CA', { timeZone: TZ }); };
const dm = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '';
const dmy = iso => iso ? dm(iso) + '/' + iso.slice(0, 4) : '';
const diasAtras = iso => { const n = diaNum(iso); return n === null ? null : Math.round((hojeNum - n) / 86400000); };
const reais = v => 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',');
const limpa = t => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();

const PAG = { paid: 'pago', pending: 'aguardando pagamento', authorized: 'pagamento autorizado', partially_paid: 'pago em parte',
  refunded: 'estornado', partially_refunded: 'estorno parcial', voided: 'pagamento cancelado' };

async function post(url, body, timeout) {
  return this.helpers.httpRequest({ method: 'POST', url: url, json: true, timeout: timeout || 20000, body: body });
}

function itensTxt(o) {
  return (o.line_items || []).map(l => {
    const v = l.variant_title && l.variant_title !== 'Default Title' ? ' (' + l.variant_title + ')' : '';
    return l.quantity + 'x ' + limpa(l.title) + v;
  }).join(', ');
}

function lerRastreio(r) {
  const body = r && (Array.isArray(r) ? r[0] : r);
  const rs = body && (body.body || body).rastreio;
  if (!rs) return null;
  const ev = (Array.isArray(rs.eventos) ? rs.eventos : []).filter(e => e && e.data).sort((a, b) => String(b.data).localeCompare(String(a.data)));
  const ult = ev[0] || null;
  const entregueEv = ev.find(e => e.status_chave === 'delivered');
  const local = e => !e ? '' : (e.eh_transferencia && e.local_destino ? limpa(e.local_origem) + ' -> ' + limpa(e.local_destino) : limpa(e.local_origem || e.unidade || ''));
  const entregue = rs.status_chave === 'delivered' || !!entregueEv;
  return {
    chave: rs.status_chave || null,
    status: limpa(rs.status_atual),
    transportadora: rs.transportadora || null,
    servico: rs.servico || null,
    // postagem = evento "Objeto postado" (picked_up); a "Importacao concluida" e a "Remessa preparada" vem antes e nao contam
    postado: diaBR((ev.filter(e => e.status_chave === 'picked_up').pop() || {}).data) || diaBR(rs.postado_em)
      || diaBR((ev.filter(e => e.status_chave !== 'imported' && e.status_chave !== 'created').pop() || {}).data),
    ultimo_em: ult ? diaBR(ult.data) : diaBR(rs.ultima_atualizacao),
    ultimo_local: local(ult),
    previsao: rs.previsao_entrega ? String(rs.previsao_entrega).slice(0, 10) : null,
    entregue: entregue,
    entregue_em: entregue ? (diaBR(rs.entregue_em) || (entregueEv ? diaBR(entregueEv.data) : null)) : null,
    entregue_local: entregue ? local(entregueEv || ult) : null,
    recebido_por: (rs.comprovante && rs.comprovante.recebido_por) || rs.recebido_por || null,
    eventos: ev.length,
    consultado_em: new Date().toISOString()
  };
}

function linha(p) {
  const partes = [p.numero, 'pedido ' + dmy(p.data), p.itens || '?', p.valor];
  if (p.cancelado_em) partes.push('CANCELADO em ' + dm(p.cancelado_em) + (p.pagamento === 'estornado' ? ', estornado' : ''));
  else partes.push(p.pagamento + (p.forma ? ' (' + p.forma + ')' : ''));
  if (!p.cancelado_em) {
    const r = p.rastreio;
    if (!p.codigo && !p.enviado_em) {
      if (p.pagamento === 'pago' || p.pagamento === 'pagamento autorizado') partes.push('AINDA NAO ENVIADO (pago, em separacao)');
    } else {
      const transp = (r && r.transportadora) || p.transportadora;
      const env = 'enviado ' + (r && r.postado ? 'postado em ' + dm(r.postado) : (p.enviado_em ? 'em ' + dm(p.enviado_em) : ''))
        + (transp ? ' via ' + ((r && r.servico && r.servico.toLowerCase().indexOf(transp.toLowerCase().split(' ')[0]) === 0) ? r.servico : transp + (r && r.servico ? ' ' + r.servico : '')) : '')
        + (p.codigo ? ', codigo ' + p.codigo : '');
      partes.push(env.replace('enviado postado', 'postado'));
      const idade = diasAtras(p.data);
      const parado0 = r && r.ultimo_em ? diasAtras(r.ultimo_em) : null;
      if (r && !r.entregue && p.shopify_entregue) partes.push('ENTREGUE (segundo a Shopify; data exata so no rastreio)');
      else if (r && !r.entregue && idade !== null && idade > 60 && parado0 !== null && parado0 > 30)
        // pedido antigo com rastreio parado: o motor nao tem os eventos finais; nao tratar como extravio
        partes.push('rastreio sem atualizacao desde ' + dm(r.ultimo_em) + ' (pedido antigo; nao afirme entrega nem atraso sem chamar consultar_status_pedido)');
      else if (r && r.entregue) partes.push('ENTREGUE' + (r.entregue_em ? ' em ' + dm(r.entregue_em) : '') + (r.entregue_local ? ' (' + r.entregue_local + ')' : '') + (r.recebido_por ? ', recebido por ' + r.recebido_por : ''));
      else if (r) {
        const parado = r.ultimo_em ? diasAtras(r.ultimo_em) : null;
        let t = 'EM TRANSITO: ultimo evento ' + (r.ultimo_em ? dm(r.ultimo_em) : '?') + ' "' + r.status + '"' + (r.ultimo_local ? ' ' + r.ultimo_local : '');
        if (parado !== null && parado >= 3) t += ' (' + parado + ' dias sem movimentacao)';
        if (r.previsao) {
          const pn = diaNum(r.previsao);
          t += pn < hojeNum ? '; previsao era ' + dm(r.previsao) + ', PRAZO VENCIDO' : (pn === hojeNum ? '; previsao de entrega HOJE' : '; previsao ' + dm(r.previsao) + ' (no prazo)');
        }
        partes.push(t);
      } else if (p.shopify_entregue) partes.push('ENTREGUE (data exata so no rastreio)');
      else partes.push(diasAtras(p.data) > DIAS_RASTREIO ? 'pedido antigo, sem dado de entrega no sistema' : 'situacao do rastreio nao consultada');
    }
  }
  return '- ' + partes.filter(Boolean).join(' · ');
}

async function fazer(c) {
  const anterior = {};
  (Array.isArray(c.anterior) ? c.anterior : []).forEach(p => { if (p && p.numero && p.rastreio && p.rastreio.entregue) anterior[p.numero] = p.rastreio; });
  let rp;
  try { rp = await post.call(this, N8N + 'buscar-pedidos-telefone', { telefone: c.telefone }, 15000); } catch (e) { return { erro: 'telefone' }; }
  if (!rp || !rp.encontrado) return { contato_id: c.contato_id, telefone: c.telefone, texto: '', pedidos: [], total: 0, ultimo_pedido_em: null };

  let shop = [];
  if (rp.customer_id) {
    try {
      const ro = await post.call(this, N8N + 'shopify-admin', { acao: 'consultar', endpoint: 'customers/' + rp.customer_id + '/orders.json',
        params: { status: 'any', limit: 50, fields: 'id,name,created_at,financial_status,fulfillment_status,cancelled_at,total_price,payment_gateway_names,line_items,fulfillments' } }, 20000);
      shop = (ro && ro.dados && Array.isArray(ro.dados.orders)) ? ro.dados.orders : [];
    } catch (e) { shop = []; }
  }
  const pedidos = shop.map(o => {
    const fs = (o.fulfillments || []).filter(f => f && f.status !== 'cancelled');
    const f = fs.find(x => x.tracking_number) || fs[0] || null;
    return {
      numero: o.name, data: diaBR(o.created_at), criado_em: o.created_at, itens: itensTxt(o), valor: reais(o.total_price),
      pagamento: PAG[o.financial_status] || o.financial_status || '?', forma: (o.payment_gateway_names || []).join('/') || null,
      cancelado_em: o.cancelled_at ? diaBR(o.cancelled_at) : null,
      enviado_em: f ? diaBR(f.created_at) : null, codigo: f ? (f.tracking_number || null) : null,
      transportadora: f && f.tracking_company && f.tracking_company !== 'Frenet' ? f.tracking_company : null,
      shopify_entregue: fs.some(x => x.shipment_status === 'delivered'), rastreio: null
    };
  });
  // pedidos que a busca por telefone achou fora do cadastro do cliente (pedido como convidado etc.)
  const tem = new Set(pedidos.map(p => p.numero));
  (rp.pedidos || []).forEach(p => {
    if (!p || tem.has(p.numero)) return;
    pedidos.push({ numero: p.numero, data: p.data, criado_em: p.data, itens: p.itens, valor: p.valor_total, pagamento: p.reembolso ? 'estornado' : 'pago',
      forma: p.pagamento || null, cancelado_em: null, enviado_em: null, codigo: p.rastreio || null,
      transportadora: p.transportadora && p.transportadora !== 'Frenet' ? p.transportadora : null, shopify_entregue: false, rastreio: null });
  });
  pedidos.sort((a, b) => String(b.criado_em || '').localeCompare(String(a.criado_em || '')));

  const consultar = [];
  for (const p of pedidos) {
    if (anterior[p.numero]) { p.rastreio = anterior[p.numero]; continue; }
    if (!p.codigo || p.cancelado_em) continue;
    const idade = diasAtras(p.data);
    if (idade !== null && idade > DIAS_RASTREIO) continue;
    if (consultar.length < MAX_RASTREIO) consultar.push(p);
  }
  await Promise.all(consultar.map(async p => {
    try { p.rastreio = lerRastreio(await post.call(this, N8N + 'rastreio/buscar', { modo: 'codigo', codigo: p.codigo }, 25000)); } catch (e) { p.rastreio = null; }
  }));

  const total = Math.max(pedidos.length, Number(rp.total_pedidos || 0));
  if (!pedidos.length) return { contato_id: c.contato_id, telefone: c.telefone, texto: '', pedidos: [], total: total, ultimo_pedido_em: null };
  const ult = pedidos[0];
  const primeiro = pedidos[pedidos.length - 1];
  const ha = diasAtras(ult.data);
  const validos = pedidos.filter(p => !p.cancelado_em);
  let texto = 'Resumo: ' + total + (total === 1 ? ' pedido' : ' pedidos') + (validos.length < pedidos.length ? ' (' + (pedidos.length - validos.length) + ' cancelado)' : '')
    + '; ultimo ' + ult.numero + ' em ' + dmy(ult.data) + (ha !== null ? (ha === 0 ? ' (hoje)' : ' (ha ' + ha + (ha === 1 ? ' dia)' : ' dias)')) : '')
    + (pedidos.length > 1 ? '; primeiro em ' + dmy(primeiro.data) : '') + '. Mais recentes primeiro:' + NL
    + pedidos.slice(0, MAX_LINHAS).map(linha).join(NL);
  if (pedidos.length > MAX_LINHAS) texto += NL + '- e mais ' + (pedidos.length - MAX_LINHAS) + ' pedidos anteriores a ' + dmy(pedidos[MAX_LINHAS - 1].data);
  // guarda so o necessario (o rastreio entregue evita consultar de novo)
  const guardar = pedidos.slice(0, 20).map(p => ({ numero: p.numero, data: p.data, codigo: p.codigo, rastreio: p.rastreio }));
  return { contato_id: c.contato_id, telefone: c.telefone, texto: texto, pedidos: guardar, total: total, ultimo_pedido_em: ult.criado_em || null };
}

const itens = $input.all().map(i => i.json || {}).filter(c => c.contato_id && c.telefone);
const out = [];
let falhas = 0;
for (let i = 0; i < itens.length; i += 5) {
  const r = await Promise.all(itens.slice(i, i + 5).map(c => fazer.call(this, c).catch(() => ({ erro: 'excecao' }))));
  r.forEach(x => { if (x && x.contato_id) out.push(x); else falhas++; });
}
return [{ json: { payload: JSON.stringify(out), montados: out.length, com_pedidos: out.filter(x => x.texto).length, falhas: falhas, lidos: itens.length } }];

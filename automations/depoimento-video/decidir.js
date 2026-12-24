// [Serena] Video premiado (aprovar) · no "Decidir e Executar".
// Link do Telegram: ?id=&t=&acao=ver|aprovar|recusar|simular.
// ver: pagina com o video (quando veio pela pagina avaliacoes.americanutrition.com/video), dados, autorizacao e botoes.
// Premio (24/12/2026): 1 ImunoFosfo 60. Quem recebeu a oferta antiga (e-mail 8.12 ou video antes da troca) ganha o de 90.
// aprovar: cria o pedido de R$ 0 de bonificacao (1 ImunoFosfo, NF-e de bonificacao pela tag BONIFICACAO) com o
//   endereco e o CPF do ultimo pedido pago do cliente, avisa o cliente pelo WhatsApp da Serena e a equipe no Telegram.
// recusar: so marca (o cliente nao recebe mensagem automatica; a equipe responde pelo Inbox se quiser).
// simular: mostra o que seria criado, sem escrever nada (para teste).
// Shopify pela ponte /webhook/shopify-admin (GraphQL), sem credencial neste workflow.
const SHOP = 'https://n8n.americanutrition.com/webhook/shopify-admin';
const ALERTA = 'https://n8n.americanutrition.com/webhook/serena-alerta';
const ENVIAR = 'https://n8n.americanutrition.com/webhook/serena-samuel-enviar';
const NL = String.fromCharCode(10);
const q = ($('Link').first().json.query) || {};
const acao = String(q.acao || '');
const d = ($input.first().json || {}).r || {};
const row = d.row || null;
const CAPS = d.oferta_90 ? '90' : '60';
const VARIANTE = 'gid://shopify/ProductVariant/' + (d.oferta_90 ? '44436756234412' : '44511284920492'); // ImunoFosfo Tradicional
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pagina = (titulo, texto, cor) => '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(titulo) + '</title></head>'
  + '<body style="margin:0;font-family:system-ui,-apple-system,sans-serif;background:#f4f6fa;color:#0f1b33"><div style="max-width:520px;margin:40px auto;padding:28px;background:#fff;border-radius:16px;border-top:6px solid ' + (cor || '#07388E') + '">'
  + '<h1 style="font-size:22px;margin:0 0 12px">' + esc(titulo) + '</h1><div style="font-size:15px;line-height:1.6">' + texto + '</div></div></body></html>';
const fim = (html, upd) => [{ json: { html, upd: upd ? JSON.stringify(upd) : JSON.stringify({}) } }];
const primeiro = n => String(n || '').trim().split(/\s+/)[0] || '';
async function gql(query, variables) {
  const r = await this.helpers.httpRequest({ method: 'POST', url: SHOP, json: true, timeout: 30000,
    body: { acao: 'atualizar_pedido', endpoint: 'graphql.json', metodo: 'POST', payload: { query, variables: variables || {} } } });
  return (r && r.dados) || {};
}
const call = gql.bind(this);
async function alerta(chave, texto) {
  try { await this.helpers.httpRequest({ method: 'POST', url: ALERTA, json: true, timeout: 15000, body: { chave, texto, minutos: 1 } }); } catch (e) {}
}
const avisar = alerta.bind(this);

if (!row) return fim(pagina('Link inválido', 'Esse link não confere. Use o link do aviso no Telegram.', '#AD0404'));
const quem = esc(row.nome || row.telefone || ('vídeo ' + row.id));

if (acao === 'ver') {
  const u = 'https://n8n.americanutrition.com/webhook/video-premiado?id=' + row.id + '&t=' + encodeURIComponent(String(q.t || '')) + '&acao=';
  const a = row.autorizacao || {};
  const li = (k, v) => v ? '<p style="margin:0 0 6px"><b>' + k + ':</b> ' + esc(v) + '</p>' : '';
  const bt = (href, t, cor) => '<a href="' + esc(href) + '" style="display:block;text-align:center;text-decoration:none;color:#fff;background:' + cor + ';padding:14px;border-radius:10px;font-weight:700;margin-top:10px">' + t + '</a>';
  const video = row.video_url ? '<video controls playsinline preload="metadata" style="width:100%;max-height:70vh;background:#0b1530;border-radius:12px" src="' + esc(row.video_url) + '"></video><p style="margin:8px 0 18px"><a href="' + esc(row.video_url) + '&amp;baixar=1">Baixar o vídeo</a></p>' : '<p>O vídeo está na conversa do WhatsApp e no Telegram.</p>';
  const aut = a.em ? 'termo ' + a.termo + ', aceito em ' + String(a.em).slice(0, 16).replace('T', ' ') + ' UTC (imagem, voz e informações de saúde)' : 'pelo WhatsApp, sem termo assinado. Peça o envio pela página antes de publicar.';
  return fim(pagina('Vídeo de ' + (row.nome || row.telefone || row.id), video + li('WhatsApp', row.telefone) + li('E-mail', row.email) + li('Usa há', a.tempo_uso) + li('Mostrar', a.credito)
    + li('Autorização', aut) + li('Pode ganhar?', d.ja_premiado ? 'NÃO, já ganhou antes' : row.elegivel) + li('Atenção', row.alertas)
    + li('Prêmio', '1 ImunoFosfo ' + CAPS + (d.oferta_90 ? ' (recebeu a oferta antiga)' : '')) + li('Status', row.status) + li('Pedido do brinde', row.pedido_brinde)
    + (row.status === 'pendente' ? '<p style="background:#fff7e0;padding:12px;border-radius:10px;margin-top:16px">Antes de aprovar, confira: não promete cura, não fala em parar tratamento e não mostra outra marca, exame ou criança.</p>' + bt(u + 'aprovar', 'Aprovar e mandar o frasco', '#16A34A') + bt(u + 'recusar', 'Recusar', '#6b7587') : '')));
}
if (acao === 'recusar') {
  if (['pendente', 'descartado', 'avaliando'].indexOf(row.status) < 0) return fim(pagina('Nada mudou', 'Esse vídeo já estava como <b>' + esc(row.status) + '</b>.'));
  return fim(pagina('Vídeo recusado', 'O vídeo de ' + quem + ' foi marcado como recusado. O cliente não recebe mensagem automática; se quiser explicar, responda pelo Inbox.', '#8A94A6'),
    { id: row.id, status: 'recusado', detalhe: 'recusado pela equipe' });
}
if (acao !== 'aprovar' && acao !== 'simular') return fim(pagina('Ação desconhecida', 'Use os links de aprovar ou recusar do aviso.', '#AD0404'));
if (acao === 'aprovar' && !d.travou) return fim(pagina('Nada mudou', 'Esse vídeo está como <b>' + esc(row.status) + '</b>. Se acabou de clicar, o primeiro clique já está cuidando dele.'));
if (acao === 'simular' && row.status !== 'pendente') return fim(pagina('Simulação', 'Status atual: <b>' + esc(row.status) + '</b>.'));
const volta = det => (acao === 'aprovar' ? { id: row.id, status: 'pendente', detalhe: det } : null);
if (d.ja_premiado) return fim(pagina('Já ganhou antes', quem + ' já recebeu o prêmio em outro vídeo. A regra é 1 por pessoa, então nada foi criado.', '#F5A524'),
  acao === 'aprovar' ? { id: row.id, status: 'duplicado', detalhe: 'ja premiado em outro video' } : null);

// pedido de referencia: o mais recente pago e nao cancelado, com endereco
const nums = (Array.isArray(d.pedidos) ? d.pedidos : []).filter(p => p && p.numero && p.pagamento !== 'estornado' && p.pagamento !== 'pagamento cancelado')
  .sort((a, b) => String(b.criado_em || '').localeCompare(String(a.criado_em || ''))).map(p => p.numero).slice(0, 4);
const CAMPOS = 'id name cancelledAt displayFinancialStatus email phone customer{ id } shippingAddress{ firstName lastName address1 address2 city provinceCode zip phone } customAttributes{ key value }';
let ped = null;
try {
  for (const n of nums) {
    const r = await call('query($q:String){ orders(first:1, query:$q){ nodes{ ' + CAMPOS + ' } } }', { q: 'name:' + n });
    const o = (((r.data || {}).orders || {}).nodes || [])[0];
    if (o && !o.cancelledAt && o.shippingAddress && o.shippingAddress.address1) { ped = o; break; }
  }
  if (!ped && row.email) {
    const r = await call('query($q:String){ orders(first:5, sortKey:CREATED_AT, reverse:true, query:$q){ nodes{ ' + CAMPOS + ' } } }', { q: 'email:' + row.email + ' financial_status:paid -tag:BONIFICACAO' });
    ped = ((((r.data || {}).orders || {}).nodes) || []).find(o => !o.cancelledAt && o.shippingAddress && o.shippingAddress.address1) || null;
  }
  if (!ped && row.telefone) {
    const r = await call('query($q:String){ customers(first:3, query:$q){ nodes{ orders(first:5, sortKey:CREATED_AT, reverse:true, query:"financial_status:paid -tag:BONIFICACAO"){ nodes{ ' + CAMPOS + ' } } } } }', { q: 'phone:+' + row.telefone });
    for (const c of ((((r.data || {}).customers || {}).nodes) || [])) { ped = ped || ((c.orders || {}).nodes || []).find(o => !o.cancelledAt && o.shippingAddress && o.shippingAddress.address1) || null; }
  }
} catch (e) { ped = null; }
if (!ped) {
  if (acao === 'aprovar') await avisar('video-premio-erro-' + row.id, '⚠️ Vídeo de ' + (row.nome || row.telefone) + ' aprovado, mas não achei pedido com endereço. Criar o brinde à mão (1 ImunoFosfo ' + CAPS + ', tag BONIFICACAO).');
  return fim(pagina('Não achei o endereço', 'Não encontrei um pedido pago com endereço para ' + quem + '. Nada foi criado. Crie o brinde à mão (1 ImunoFosfo ' + CAPS + ' com a tag BONIFICACAO) ou peça o endereço pelo Inbox.', '#AD0404'),
    volta('sem pedido com endereco'));
}
const s = ped.shippingAddress;
const cpf = ((ped.customAttributes || []).find(x => String(x.key).toLowerCase() === 'cpf') || {}).value || '';
const draft = {
  email: ped.email || undefined, phone: ped.phone || s.phone || undefined,
  note: 'PRÊMIO: depoimento em vídeo aprovado (campanha Mande seu vídeo). Envio avulso, endereço do pedido ' + ped.name + '.',
  tags: ['BONIFICACAO', 'BRINDE', 'DEPOIMENTO VIDEO'],
  lineItems: [{ variantId: VARIANTE, quantity: 1 }],
  appliedDiscount: { valueType: 'PERCENTAGE', value: 100, title: 'Prêmio depoimento', description: 'Depoimento em vídeo aprovado' },
  shippingLine: { title: 'Envio do prêmio (depoimento em vídeo)', priceWithCurrency: { amount: '0.00', currencyCode: 'BRL' } },
  shippingAddress: { firstName: s.firstName, lastName: s.lastName, address1: s.address1, address2: s.address2, city: s.city, province: s.provinceCode, zip: s.zip, country: 'Brazil', phone: s.phone || undefined }
};
if (cpf) draft.localizationExtensions = [{ key: 'TAX_CREDENTIAL_BR', value: cpf }];
const destino = esc((s.city || '') + (s.provinceCode ? '/' + s.provinceCode : ''));
if (acao === 'simular') return fim(pagina('Simulação: nada foi criado', 'Seria criado 1 ImunoFosfo ' + CAPS + ' por R$ 0 para ' + quem + ', com o endereço do pedido <b>' + esc(ped.name) + '</b> (' + destino + ')' + (cpf ? ', com CPF' : ', <b>sem CPF</b>') + '.'));

let nome = '', erro = '';
try {
  const c = await call('mutation($input: DraftOrderInput!){ draftOrderCreate(input:$input){ draftOrder{ id name } userErrors{ field message } } }', { input: draft });
  const dc = (c.data || {}).draftOrderCreate || {};
  if (!dc.draftOrder) throw new Error(JSON.stringify(dc.userErrors || c.errors || c).slice(0, 300));
  const f = await call('mutation($id: ID!){ draftOrderComplete(id:$id, paymentPending:false){ draftOrder{ order{ id name } } userErrors{ field message } } }', { id: dc.draftOrder.id });
  const fo = (((f.data || {}).draftOrderComplete || {}).draftOrder || {}).order || null;
  if (!fo) throw new Error('rascunho ' + dc.draftOrder.name + ' criado, mas nao finalizou: ' + JSON.stringify(((f.data || {}).draftOrderComplete || {}).userErrors || f.errors || f).slice(0, 250));
  nome = fo.name;
} catch (e) { erro = String(e.message || e).slice(0, 400); }
if (!nome) {
  await avisar('video-premio-erro-' + row.id, '⚠️ Vídeo de ' + (row.nome || row.telefone) + ': falhou ao criar o brinde (' + erro + '). Criar à mão.');
  return fim(pagina('Não consegui criar o pedido', 'Erro na Shopify: ' + esc(erro) + '<br><br>Nada foi mandado ao cliente. O vídeo voltou para pendente.', '#AD0404'), volta('erro ao criar: ' + erro));
}
const pn = primeiro(row.nome);
const msg = 'Oi' + (pn ? ', ' + pn : '') + '! 🎉 Seu vídeo foi aprovado. Muito obrigado por contar a sua experiência com o ImunoFosfo, isso ajuda muita gente que está começando agora.' + NL + NL
  + 'Já separamos o seu prêmio: 1 frasco de ImunoFosfo ' + CAPS + ' cápsulas, sem custo, no pedido ' + nome + '. Ele vai para o mesmo endereço do seu último pedido, e o código de rastreio chega por aqui.';
let enviado = false;
if (row.telefone) {
  try { const r = await this.helpers.httpRequest({ method: 'POST', url: ENVIAR, json: true, timeout: 30000, body: { number: row.telefone, text: msg, delay: 1200, autor: 'video-premiado' } }); enviado = !!(r && (r.ok === true || r.message_id)); } catch (e) { enviado = false; }
}
await avisar('video-premio-ok-' + row.id, '✅ Vídeo de ' + (row.nome || row.telefone) + ' aprovado: brinde ' + nome + ' (1 ImunoFosfo ' + CAPS + ', R$ 0) para ' + (s.city || '') + '. Cliente avisado: ' + (enviado ? 'sim' : 'NÃO, avisar pelo Inbox') + '.');
return fim(pagina('Aprovado ✅', 'Criado o pedido <b>' + esc(nome) + '</b>: 1 ImunoFosfo ' + CAPS + ' por R$ 0 para ' + quem + ' (' + destino + '), com NF-e de bonificação.<br><br>'
  + (enviado ? 'O cliente foi avisado pelo WhatsApp da Serena.' : '<b>Não consegui avisar o cliente pelo WhatsApp</b>: avise pelo Inbox.'), '#16A34A'),
  { id: row.id, status: 'aprovado', pedido_brinde: nome, pedido_referencia: ped.name, detalhe: enviado ? 'cliente avisado' : 'cliente NAO avisado', contato_id: row.contato_id, msg: enviado ? msg : '' });

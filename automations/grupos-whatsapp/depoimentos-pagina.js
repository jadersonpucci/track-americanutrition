// No "Gerar card" do workflow [Depoimentos] Reenviar antigos no grupo (tMZybjkR7osgMTJF).
// 07/12/2026, pedido do Jaderson: o grupo so recebe o que esta na pagina de depoimentos do site
// (americanutrition.com/pages/depoimentos), que mostra os metaobjects "depoimento" da Shopify (prints e videos de
// clientes). Antes saiam cards da tabela reviews, onde a base importada tinha o mesmo texto com centenas de nomes.
// Entrada: { ok, enviados[] } do "Escolher depoimento" (ok = e hora de mandar; enviados = metaobjects ja enviados).
// Sai um item { p } para o "Agendar no grupo", ou nada.
const ent = $input.first().json || {};
if (!ent.ok) return [];
const enviados = new Set((ent.enviados || []).map(String));
const ADM = 'https://n8n.americanutrition.com/webhook/shopify-admin';
const VIDEO_MAX_MS = 120000;
const self = this;

async function gql(query, variables) {
  const r = await self.helpers.httpRequest({ method: 'POST', url: ADM, json: true, timeout: 60000,
    body: { acao: 'atualizar_pedido', endpoint: 'graphql.json', metodo: 'POST', payload: { query: query, variables: variables || {} } } });
  if (!r || !r.dados || !r.dados.data) throw new Error('Shopify: ' + JSON.stringify(r).slice(0, 300));
  return r.dados.data;
}

const Q = 'query($c:String){ metaobjects(type:"depoimento", first:250, after:$c){ pageInfo{ hasNextPage endCursor } nodes{ id'
  + ' tipo: field(key:"tipo"){ value }'
  + ' produto: field(key:"produto"){ reference{ ... on Product{ title } } }'
  + ' midia: field(key:"midia"){ reference{ __typename ... on MediaImage{ image{ url } } ... on Video{ duration sources{ url mimeType height } } } } } } }';
const todos = [];
let cursor = null;
for (let i = 0; i < 10; i++) {
  const m = (await gql(Q, { c: cursor })).metaobjects;
  todos.push(...m.nodes);
  if (!m.pageInfo.hasNextPage) break;
  cursor = m.pageInfo.endCursor;
}

const cands = [];
for (const n of todos) {
  if (enviados.has(n.id)) continue;
  const ref = (n.midia && n.midia.reference) || {};
  let url = '', mime = '', tipo = '';
  if (ref.__typename === 'MediaImage' && ref.image && ref.image.url) {
    url = ref.image.url; tipo = 'image';
    mime = /\.png(\?|$)/i.test(url) ? 'image/png' : (/\.webp(\?|$)/i.test(url) ? 'image/webp' : 'image/jpeg');
  } else if (ref.__typename === 'Video' && Number(ref.duration || 0) <= VIDEO_MAX_MS) {
    const mp4 = (ref.sources || []).filter((s) => s.mimeType === 'video/mp4').sort((a, b) => a.height - b.height);
    const s = mp4.find((x) => x.height >= 480) || mp4[0];
    if (s) { url = s.url; tipo = 'video'; mime = 'video/mp4'; }
  }
  if (!url) continue;
  const produto = String((((n.produto || {}).reference) || {}).title || '').split(' - ')[0].trim();
  cands.push({ id: n.id, url: url, mime: mime, tipo: tipo, produto: produto });
}
if (!cands.length) return [];
const c = cands[Math.floor(Math.random() * cands.length)];

const bin = await self.helpers.httpRequest({ method: 'GET', url: c.url, encoding: 'arraybuffer', timeout: 120000 });
const b64 = Buffer.from(bin).toString('base64');
if (b64.length < 1000) return [];

const NL = String.fromCharCode(10);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const hBR = Number(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false })) % 24;
const saud = hBR < 12 ? 'Bom dia' : (hBR < 18 ? 'Boa tarde' : 'Boa noite');
const link = 'seguro.americanutrition.com/depoimentos';
const p = c.produto;
const modelos = p ? [
  () => '*Quem usa, aprova* ' + pick(['✨', '💙']) + NL + 'Relato de cliente sobre o _' + p + '_',
  () => 'Olha o que nos contaram sobre o *' + p + '* ' + pick(['💙', '✨', '🙌']),
  () => 'Depoimento de cliente 💬' + NL + '_' + p + '_',
  () => '*Mais um relato de quem usa o ' + p + '* ' + pick(['💙', '⭐', '🙏']),
  () => pick([saud, saud, 'Olá']) + ', pessoal! Hoje trazemos mais um relato sobre o *' + p + '* 💙',
  () => '*' + p + '*: palavra de quem usa ' + pick(['💬', '✨'])
] : [
  () => '*Quem usa, aprova* ' + pick(['✨', '💙']),
  () => 'Depoimento de cliente 💬',
  () => '*Mais um relato de quem usa* ' + pick(['💙', '⭐', '🙏']),
  () => pick([saud, saud, 'Olá']) + ', pessoal! Hoje trazemos mais um relato de cliente 💙',
  () => 'Palavra de quem usa ' + pick(['💬', '✨'])
];
let caption = pick(modelos)();
if (Math.random() < 0.5) caption += NL + NL + pick(['Mais depoimentos: ', 'Veja outros relatos: ', 'Outros depoimentos em ']) + link;
const curto = c.id.split('/').pop();
const ext = c.tipo === 'video' ? 'mp4' : (c.mime === 'image/png' ? 'png' : (c.mime === 'image/webp' ? 'webp' : 'jpg'));
const out = { id: c.id, nome: 'Depoimento da pagina (' + curto + ')', caption: caption.replace(/\$/g, ''), b64: b64, mime: c.mime,
  media_tipo: c.tipo, arquivo: 'depoimento_' + curto + '.' + ext };
return [{ json: { p: JSON.stringify(out), legenda: out.caption, tipo: c.tipo, restantes: cands.length - 1 } }];

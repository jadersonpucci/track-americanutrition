// No "Fallback e-mail" do workflow "[Serena Tool] Assinatura" (n8n WfxlFkDA9U9yYeR7), entre "Fidelidade 30%" e "Resposta".
// 04/12/2026 (caso de um assinante): a assinatura estava gravada com o WhatsApp truncado e o contato nao
// tinha e-mail salvo. Em 06/10 ele pediu para cancelar e passou o e-mail na conversa, mas o Core so repassa a esta
// ferramenta o e-mail do cadastro: ela nao achou nada, devolveu "Este cliente NAO tem Compra Programada" e a Serena
// garantiu que nenhuma cobranca ia se repetir. Vieram mais duas renovacoes (R$ 882,90 cada).
// Agora, quando o "Gerenciar" nao acha a assinatura, este no tenta de novo com:
//   1) e-mails que o cliente escreveu na conversa (ultimos 120 dias);
//   2) o e-mail do cliente na Shopify achado pelo telefone (webhook buscar-pedidos-telefone).
// Se achar, refaz a chamada desta mesma ferramenta com aquele e-mail (a resposta e a acao saem normais, inclusive
// cancelar/pausar com confirmado). Se nao achar mas houver pedido com a tag ASSINATURA nesses e-mails, manda a Serena
// escalar em vez de negar a assinatura.
const out = $input.first().json || {};
if (out.encontrado !== false) return [{ json: out }];
let body = {};
try { body = $('Webhook').first().json.body || {}; } catch (e) { body = {}; }
if (body._fallback) return [{ json: out }];

const _fonteChaves = String((($('Chaves (não apagar)').params) || {}).jsCode || '');
function _chave(k) { const m = _fonteChaves.match(new RegExp('const ' + k + " = '([^']*)'")); return m ? m[1] : ''; }
const SK = _chave('SK');
const self = this;
async function req(o) { try { return await self.helpers.httpRequest(o); } catch (e) { return null; } }
async function sql(q) { const r = await req({ method: 'POST', url: 'https://supabase.americanutrition.com/pg/query', headers: { apikey: SK, Authorization: 'Bearer ' + SK, 'Content-Type': 'application/json' }, body: { query: q }, json: true, timeout: 20000 }); return Array.isArray(r) ? r : []; }
function E(v) { return "'" + String(v == null ? '' : v).replace(/'/g, "''").slice(0, 300) + "'"; }

const jaTentado = String(body.email || '').trim().toLowerCase();
const emails = [];
function add(e) {
  const x = String(e || '').trim().toLowerCase().replace(/[.,;:]+$/, '');
  if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(x) && x !== jaTentado && emails.indexOf(x) === -1) emails.push(x);
}
add(body.email_cliente);
const cid = String(body.contato_id || '');
if (/^[0-9a-f-]{36}$/i.test(cid)) {
  const rows = await sql("select texto from serena_mensagens where contato_id = " + E(cid) + "::uuid and papel = 'cliente' and texto ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}' and criado_em > now() - interval '120 days' order by criado_em desc limit 20");
  for (const r of rows) { const m = String(r.texto || '').match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) || []; m.forEach(add); }
}
const tel = String(body.telefone || '').replace(/\D/g, '');
if (tel.length >= 10) {
  const rp = await req({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/buscar-pedidos-telefone', json: true, timeout: 15000, body: { telefone: tel } });
  if (rp) add(rp.cliente_email || (rp.body && rp.body.cliente_email));
}

for (const em of emails.slice(0, 4)) {
  const r = await req({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-assinatura', json: true, timeout: 60000, body: Object.assign({}, body, { email: em, _fallback: true }) });
  if (r && r.encontrado !== false && (r.assinatura || r.sucesso)) {
    r.achada_por = 'e-mail ' + em;
    r.nota_serena = String(r.nota_serena || '') + ' (Assinatura localizada pelo e-mail ' + em + ': o telefone do cadastro dela estava diferente.)';
    return [{ json: r }];
  }
}

const tagueados = [];
for (const em of [jaTentado].concat(emails).filter(Boolean).slice(0, 4)) {
  const r = await req({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/shopify-admin', json: true, timeout: 20000, body: { acao: 'consultar', endpoint: 'orders.json', params: { email: em, status: 'any', limit: 20, fields: 'name,tags,created_at,total_price' } } });
  const ords = (r && r.dados && r.dados.orders) || [];
  for (const o of ords) if (/\bASSINATURA\b/i.test(String(o.tags || ''))) tagueados.push(o.name + ' (' + String(o.created_at || '').slice(0, 10).split('-').reverse().join('/') + ', R$ ' + o.total_price + ')');
}
if (tagueados.length) {
  return [{ json: { sucesso: false, encontrado: false, pedidos_assinatura: tagueados, resultado: 'Nao localizei a assinatura no cadastro, MAS este cliente tem pedidos com a tag ASSINATURA: ' + tagueados.join('; ') + '. Isso e renovacao de assinatura com dados diferentes no cadastro.', nota_serena: 'NAO diga que ele nao tem assinatura nem que a compra foi avulsa. Chame escalar_humano com motivo "assinatura nao localizada, pedidos com tag ASSINATURA: ' + tagueados.slice(0, 3).join(', ') + '" e diga ao cliente que a equipe confirma e resolve por aqui (cancelar ou pausar). Nao prometa prazo.' } }];
}
out.nota_serena = 'Nao localizei Compra Programada pelo telefone nem pelos e-mails conhecidos deste cliente. Isso NAO prova que ela nao existe: os dados do cadastro podem estar diferentes. Se ele diz que e cobrado ou recebe pedido todo mes, NAO garanta que nada vai se repetir: peca o e-mail usado na compra ou o numero de um pedido recorrente e, se ainda assim nao aparecer, chame escalar_humano com motivo "possivel assinatura nao localizada".';
out.emails_tentados = [jaTentado].concat(emails).filter(Boolean);
return [{ json: out }];

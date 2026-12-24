// [Afiliados - Cadastro + Termo] no "Aprovar": pagina de aprovacao do link do Telegram.
// GET  /webhook/aff-cadastro-aprovar?id=&k=  -> mostra o cadastro com os botoes Aprovar e Recusar (nao muda nada:
//      assim a previa de link do Telegram nunca aprova sozinha).
// POST /webhook/aff-cadastro-decidir (form id, k, decisao) -> aprovar: status 'active' e manda as boas-vindas no
//      WhatsApp do representante (aff-whats); recusar: status 'inactive'. So age em cadastro 'pending'.
// k = HMAC do id (mesmo segredo do api-cadastro.js). Segredos so no n8n (marcadores <<...>> no repositorio).
const crypto = require('crypto');
const SB = 'https://supabase.americanutrition.com/rest/v1/';
const SK = '<<SUPABASE_SERVICE_KEY>>';
const APROVAR_SECRET = '<<APROVAR_SECRET>>';
const AFW_URL = 'https://n8n.americanutrition.com/webhook/aff-whats';
const AFW_KEY = '<<AFW_KEY>>';
const DECIDIR_URL = 'https://n8n.americanutrition.com/webhook/aff-cadastro-decidir';

const root = $input.first().json || {};
const q = Object.assign({}, root.query || {}, root.body || {});
const post = !!(root.body && root.body.decisao);
const http = (o) => this.helpers.httpRequest(o);
const enc = encodeURIComponent;
const NL = String.fromCharCode(10);
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sb = (method, path, body, prefer) => {
  const headers = { apikey: SK, Authorization: 'Bearer ' + SK, 'Content-Type': 'application/json' };
  if (prefer) headers.Prefer = prefer;
  return http({ method, url: SB + path, headers, body: body == null ? undefined : body, json: true, timeout: 20000 });
};
const assinatura = (id) => crypto.createHmac('sha256', APROVAR_SECRET).update(String(id)).digest('hex').slice(0, 24);
const pagina = (titulo, corpo) => [{ json: { html: '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + esc(titulo) + '</title><style>body{margin:0;background:#f4f6fa;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0e1726;padding:20px 14px}.c{max-width:560px;margin:0 auto;background:#fff;border-radius:14px;box-shadow:0 8px 24px rgba(7,56,142,.08);padding:22px 20px}h1{font-size:20px;color:#07388E;margin:0 0 14px}table{width:100%;border-collapse:collapse;font-size:14.5px}td{padding:7px 4px;border-bottom:1px solid #e6eaf0;vertical-align:top}td:first-child{color:#5b6677;width:38%}.b{display:flex;gap:10px;margin-top:18px}.b button{flex:1;border:0;border-radius:10px;padding:13px;font-size:16px;font-weight:700;cursor:pointer}.ap{background:#0e8a4f;color:#fff}.re{background:#fbeeee;color:#AD0404}.st{display:inline-block;padding:3px 10px;border-radius:99px;font-size:13px;font-weight:700;background:#eef3fb;color:#07388E}.ok{color:#0e8a4f}.er{color:#AD0404}p{line-height:1.5}</style></head><body><div class="c">' + corpo + '</div></body></html>' } }];

const id = String(q.id || '');
if (!/^[0-9a-f-]{36}$/i.test(id) || String(q.k || '') !== assinatura(id)) return pagina('Link inválido', '<h1 class="er">Link inválido</h1><p>Este link de aprovação não é válido. Use o link do alerta no Telegram.</p>');
const arr = await sb('GET', 'afiliados?id=eq.' + enc(id) + '&select=id,nome,nome_completo,email,telefone,ref_code,pix_tipo,pix_chave,status,observacoes,created_at&limit=1');
const a = arr && arr[0];
if (!a) return pagina('Não encontrado', '<h1 class="er">Cadastro não encontrado</h1>');
let obs = {}; try { obs = JSON.parse(a.observacoes || '{}') || {}; } catch (e) {}
const cad = obs.cadastro || {}, termo = obs.termo || {};
const ST = { pending: 'Aguardando aprovação', active: 'Aprovado (ativo)', inactive: 'Recusado / inativo', suspended: 'Suspenso' };
const cpfFmt = String(cad.cpf || '').replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
const dataBR = (d) => { try { return new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }); } catch (e) { return String(d || ''); } };
const tabela = '<table>' +
  '<tr><td>Nome</td><td><b>' + esc(a.nome_completo || a.nome) + '</b></td></tr>' +
  '<tr><td>CPF</td><td>' + esc(cpfFmt) + '</td></tr>' +
  '<tr><td>WhatsApp</td><td>+' + esc(a.telefone) + '</td></tr>' +
  '<tr><td>E-mail</td><td>' + esc(a.email) + '</td></tr>' +
  '<tr><td>Cidade</td><td>' + esc(cad.cidade) + '/' + esc(cad.uf) + '</td></tr>' +
  '<tr><td>Onde divulga</td><td>' + esc(cad.pagina || '-') + '</td></tr>' +
  '<tr><td>PIX</td><td>' + esc(a.pix_tipo) + ': ' + esc(a.pix_chave) + '</td></tr>' +
  '<tr><td>Código</td><td><b>' + esc(a.ref_code) + '</b> · comissão 20%</td></tr>' +
  '<tr><td>Termo</td><td>v' + esc(termo.versao) + ' aceito em ' + esc(dataBR(termo.aceito_em)) + (termo.ip ? ' · IP ' + esc(termo.ip) : '') + '</td></tr>' +
  '<tr><td>Situação</td><td><span class="st">' + esc(ST[a.status] || a.status) + '</span></td></tr>' +
  '</table>';

if (!post) {
  if (a.status !== 'pending') return pagina('Cadastro', '<h1>Cadastro de representante</h1>' + tabela + '<p>Este cadastro já foi decidido.</p>');
  const form = (dec, cls, rot, conf) => '<form method="post" action="' + DECIDIR_URL + '" style="flex:1;display:flex" onsubmit="return confirm(\'' + conf + '\')"><input type="hidden" name="id" value="' + esc(id) + '"><input type="hidden" name="k" value="' + esc(q.k) + '"><input type="hidden" name="decisao" value="' + dec + '"><button class="' + cls + '">' + rot + '</button></form>';
  return pagina('Aprovar representante', '<h1>Novo cadastro de representante</h1>' + tabela +
    '<p style="font-size:14px;color:#5b6677">Ao aprovar, o cadastro fica ativo, o link passa a contar vendas e o representante recebe as boas-vindas no WhatsApp com o código e o acesso ao painel.</p>' +
    '<div class="b">' + form('recusar', 're', 'Recusar', 'Recusar este cadastro?') + form('aprovar', 'ap', 'Aprovar', 'Aprovar e enviar as boas-vindas no WhatsApp?') + '</div>');
}

// ---------- POST: decisao ----------
if (a.status !== 'pending') return pagina('Cadastro', '<h1>Cadastro de representante</h1>' + tabela + '<p>Nada foi alterado: este cadastro já tinha sido decidido.</p>');
const agora = new Date().toISOString();
if (q.decisao === 'recusar') {
  obs.decisao = { status: 'recusado', em: agora };
  await sb('PATCH', 'afiliados?id=eq.' + enc(id) + '&status=eq.pending', { status: 'inactive', observacoes: JSON.stringify(obs) }, 'return=minimal');
  return pagina('Recusado', '<h1 class="er">Cadastro recusado</h1><p>' + esc(a.nome_completo || a.nome) + ' ficou como inativo. Nenhuma mensagem foi enviada.</p>');
}
if (q.decisao !== 'aprovar') return pagina('Erro', '<h1 class="er">Decisão inválida</h1>');

obs.decisao = { status: 'aprovado', em: agora };
await sb('PATCH', 'afiliados?id=eq.' + enc(id) + '&status=eq.pending', { status: 'active', observacoes: JSON.stringify(obs) }, 'return=minimal');

const primeiro = String(a.nome_completo || a.nome || '').trim().split(' ')[0] || 'tudo bem';
const msg = 'Oi, ' + primeiro + '! Tudo bem? 😊' + NL + NL +
  'Seu cadastro no *Programa de Representantes da America Nutrition* foi aprovado. Seja bem-vindo(a)! Vou te explicar rapidinho como funciona:' + NL + NL +
  '*1. Seu link exclusivo*' + NL + 'https://americanutrition.com/?ref=' + a.ref_code + NL + 'Toda compra feita por ele fica registrada no seu nome.' + NL + NL +
  '*2. Sua comissão: 20%*' + NL + 'Você ganha *20% sobre o valor dos produtos* de cada venda (o frete não entra na conta). Em campanhas promocionais, a comissão segue a regra da campanha.' + NL + NL +
  '*3. Você não precisa de estoque*' + NL + 'O cliente compra direto no site. A America Nutrition recebe o pagamento, separa e envia com rastreio. Você só indica e acompanha.' + NL + NL +
  '*4. Painel do Parceiro*' + NL + 'https://representantes.americanutrition.com' + NL + 'Entre com seu e-mail ou o código *' + a.ref_code + '* e a senha que você criou no cadastro. Lá você vê suas vendas, sua comissão, links prontos para copiar e os pagamentos recebidos.' + NL + NL +
  '*5. Aviso de venda no WhatsApp*' + NL + 'A cada venda você recebe um aviso aqui, e toda semana chega um resumo das suas vendas.' + NL + NL +
  '*6. Pagamento*' + NL + 'A comissão é paga por *PIX*, uma vez por mês, na chave cadastrada no seu perfil, referente às vendas aprovadas do mês anterior.' + NL + NL +
  '*Dica:* ao divulgar, fale da qualidade e da procedência dos produtos. Não prometa cura nem resultado de saúde, nem sugira que o produto substitui tratamento médico. Compras para uso próprio pelo seu link não geram comissão.' + NL + NL +
  'Qualquer dúvida, é só chamar aqui! Bem-vindo(a) ao time 🚀';
let enviado = false, erroEnvio = '';
try {
  await http({ method: 'POST', url: AFW_URL, headers: { 'Content-Type': 'application/json' }, body: { key: AFW_KEY, number: String(a.telefone || '').replace(/\D/g, ''), text: msg }, json: true, timeout: 20000 });
  enviado = true;
} catch (e) { erroEnvio = String((e && e.message) || e).slice(0, 160); }
return pagina('Aprovado', '<h1 class="ok">Cadastro aprovado ✓</h1><p><b>' + esc(a.nome_completo || a.nome) + '</b> está ativo com o código <b>' + esc(a.ref_code) + '</b>.</p>' +
  (enviado ? '<p>As boas-vindas foram enviadas no WhatsApp +' + esc(a.telefone) + '.</p>' : '<p class="er">Não consegui enviar as boas-vindas no WhatsApp (' + esc(erroEnvio) + '). Mande manualmente.</p>'));

// No "Email por nome e CEP" do [Serena Tool] Buscar Pedidos por Email (r37h1fbdsBAwH7fA), depois do "Email por CPF".
// 05/12/2026: com {"nome", "cep"} (sem email e sem CPF), busca clientes pelo nome na Shopify (via /webhook/shopify-admin)
// e fica so com quem tem esse CEP em algum endereco. A busca da Shopify nao filtra CEP, por isso o filtro e feito aqui.
const body = $('Webhook').first().json.body || $('Webhook').first().json || {};
const cpf = $input.first().json || {};
const out = Object.assign({}, cpf);
const temEmail = String(body.email || '').includes('@');
const temCpf = !!String(body.cpf || body.documento || '').replace(/\D/g, '') || (!!body.email && !temEmail);
const nome = String(body.nome || body.nome_cliente || body.name || '').replace(/[^\p{L}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim();
const cep = String(body.cep || body.zip || '').replace(/\D/g, '');
if (temEmail || temCpf || !nome) return [{ json: out }];

out.nome_busca = nome;
if (cep.length !== 8) { out.cep_invalido = true; return [{ json: out }]; }

const sem = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const partes = sem(nome).split(' ').filter(p => p.length > 1 && !['de', 'da', 'do', 'dos', 'das', 'e'].includes(p));
const buscas = [nome];
if (partes.length > 2) buscas.push(partes[0] + ' ' + partes[partes.length - 1]);
if (partes.length > 1) buscas.push(partes[partes.length - 1]);

const achados = {};
for (const q of buscas) {
  let r = null;
  try {
    r = await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/shopify-admin', json: true, timeout: 20000,
      body: { acao: 'consultar', endpoint: 'customers/search.json', params: { query: q, limit: 50, fields: 'id,email,first_name,last_name,addresses,default_address' } } });
  } catch (e) { r = null; }
  const lista = (r && r.dados && Array.isArray(r.dados.customers)) ? r.dados.customers : [];
  for (const c of lista) {
    const ceps = [].concat(c.addresses || [], c.default_address ? [c.default_address] : []).map(a => String((a && a.zip) || '').replace(/\D/g, ''));
    const nomeC = sem((c.first_name || '') + ' ' + (c.last_name || ''));
    const casaNome = partes.length ? partes.every(p => nomeC.includes(p)) || (partes[0] && nomeC.startsWith(partes[0]) && nomeC.includes(partes[partes.length - 1])) : false;
    if (c.email && ceps.includes(cep) && casaNome) achados[String(c.email).toLowerCase()] = true;
  }
  if (Object.keys(achados).length) break;
}
const emails = Object.keys(achados);
if (emails.length === 1) out.email_nome = emails[0];
else if (emails.length > 1) out.nome_ambiguo = emails.length;
return [{ json: out }];

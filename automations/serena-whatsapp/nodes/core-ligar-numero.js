// No "Ligar numero" do [Serena] Core (5Z5MdXAiatwnjc73), depois do "Responder Core" (nao atrasa a resposta).
// 05/12/2026: cliente que escreve de outro numero e se identifica (email, CPF ou nome + CEP) fica ligado ao cadastro da
// Shopify: o shopify_customer_id vai para serena_contatos (o no "Gravar ligacao" faz o update) e a ferramenta de pedidos
// por telefone passa a achar os pedidos por ele.
// Para nao ligar ao cliente errado: o dado sai do que O PROPRIO CLIENTE escreveu nesta conversa (nada vem do Cerebro),
// a busca e refeita aqui, so liga com cadastro unico e depois que o cliente escreveu o primeiro nome do titular. Numero de pedido nao liga (e sequencial, da para chutar).
// O email do contato NAO e mexido: assinatura e Estrelas continuam so com o que ja estava no cadastro.
const c = $('Aplicar Regras').first().json || {};
const ctx = $('Carregar Contexto').first().json || {};
const ent = ($('Normalizar').first().json || {}).entrada || {};
const nada = m => [{ json: { ligar: false, motivo: m } }];
const ferr = Array.isArray(c.ferramentas) ? c.ferramentas : [];
if (!c.contato_id) return nada('sem contato');
if (String(ctx.email || '').includes('@')) return nada('contato ja tem email no cadastro');
const hist = Array.isArray(ctx.historico) ? ctx.historico : [];
// roda no turno em que a Serena buscou o cadastro e no seguinte, quando ela pediu para o cliente confirmar o nome
const ultSerena = hist.find(h => h && h.papel === 'serena');
const pediuNome = !!ultSerena && /primeiro nome|nome do titular|nome completo|confirm\w* (o |seu )?nome/i.test(String(ultSerena.texto || ''));
if (ferr.indexOf('buscar_pedido_email') < 0 && !pediuNome) return nada('Serena nao buscou por email, CPF ou nome');

const tudo = [String(ent.texto || '')].concat(hist.filter(h => h && h.papel === 'cliente').slice(0, 8).map(h => String(h.texto || ''))).join('\n');
const email = (tudo.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/) || [])[0];
const cpfM = tudo.match(/(?<!\d)(\d{3}\.?\d{3}\.?\d{3}-?\d{2})(?!\d)/);
const cepM = tudo.match(/(?<!\d)(\d{5}-?\d{3})(?!\d)/);
const nomeM = tudo.match(/(?:meu nome (?:é|e)|me chamo|nome(?: completo)?\s*(?:é|e|:))\s*([A-Za-zÀ-ÿ' ]{5,60})/i);

const sem = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const tentativas = [];
if (email) tentativas.push(['email', { email: email.toLowerCase() }]);
if (cpfM) tentativas.push(['cpf', { cpf: cpfM[1] }]);
if (nomeM && cepM) tentativas.push(['nome_cep', { nome: nomeM[1].trim(), cep: cepM[1] }]);
if (!tentativas.length) return nada('cliente nao escreveu email, CPF ou nome com CEP');

for (const [via, body] of tentativas) {
  let r = null;
  try { r = await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/buscar-cliente-email', json: true, timeout: 30000, body }); }
  catch (e) { r = null; }
  if (r && r.encontrado === true && r.customer_id) {
    // so liga depois que o proprio cliente escreveu o primeiro nome do titular (a Serena pede essa confirmacao)
    const primeiro = sem(String(r.cliente_nome || '').trim().split(/\s+/)[0] || '');
    if (!primeiro || primeiro.length < 2 || !new RegExp('(^|[^a-z])' + primeiro + '([^a-z]|$)').test(sem(tudo))) return nada('aguardando o cliente confirmar o nome do titular');
    return [{ json: { ligar: true, contato_id: c.contato_id, shopify_customer_id: String(r.customer_id), via: via, total_pedidos: r.total_pedidos || 0 } }];
  }
}
return nada('busca refeita nao achou cadastro unico');

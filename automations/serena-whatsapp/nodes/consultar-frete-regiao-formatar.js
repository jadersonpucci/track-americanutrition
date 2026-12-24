// No "Formatar resposta" do workflow [Serena Tool] Consultar Frete Regiao (T7bwQw2NJXQTqpoC), POST /webhook/consultar-frete-regiao.
// Pacote padrao: 1 frasco (~300 g, valor declarado R$ 197).
//
// 14/12/2026, pedido do Jaderson: "Serena esta cotando JT, por enquanto ainda nao e pra cotar".
// A trava de 23/11 (JT_OFF) so tinha entrado no Calcular Frete; esta ferramenta seguia cotando J&T direto na Envia,
// com o preco da Envia (diferente do checkout). Agora:
//  1) usa a MESMA cotacao do checkout (/webhook/frete-cotacao, Frenet, que ja tira a J&T no no "Sem J&T (23/11)");
//  2) se o checkout nao devolver nada, cai na Envia (no "Cotar Correios"), +2% como no checkout;
//  3) J&T fica fora nos dois caminhos enquanto JT_OFF = true (o no "Cotar J&T" continua rodando, mas e ignorado).
const JT_OFF = true;
const MARGEM = 0.02;
const COTACAO_CHECKOUT = 'https://n8n.americanutrition.com/webhook/frete-cotacao';
const base = $('Validar CEP').first().json;
const cep = base.cep;
const respCorreios = $('Cotar Correios').first().json;
const respJT = $('Cotar J&T').first().json;
const fmt = (v) => 'R$ ' + Number(v).toFixed(2).replace('.', ',');
const ehJT = (s) => /j\s*&?\s*t\b|jtexpress|jt_|j&t/i.test(String(s || ''));

function traduzirPrazo(prazo) {
  if (!prazo) return 'Consultar prazo';
  const p = prazo.toString().trim();
  const baixo = p.toLowerCase();
  if (baixo.includes('mismo') || baixo.includes('mesmo')) return 'no mesmo dia';
  if (baixo.includes('proximo') || baixo.includes('próximo') || baixo === 'next day') return '1 dia util';
  const intervalo = p.match(/(\d+)\s*[-a]\s*(\d+)/);
  if (intervalo) return intervalo[1] + ' a ' + intervalo[2] + ' dias uteis';
  const unico = p.match(/(\d+)/);
  if (unico) { const n = parseInt(unico[1], 10); return n <= 1 ? '1 dia util' : n + ' dias uteis'; }
  return p;
}

const opcoes = [];

// ---------- 1) mesma cotacao do checkout ----------
try {
  const r = await this.helpers.httpRequest({ method: 'POST', url: COTACAO_CHECKOUT, json: true, timeout: 25000,
    body: { cep: cep, qty: 1, subtotal: Number(base.valor_declarado) || 197 } });
  for (const o of ((r && r.options) || [])) {
    if (!o || !(Number(o.price) > 0)) continue;
    const jt = ehJT(o.carrier) || ehJT(o.service) || ehJT(o.id);
    if (JT_OFF && jt) continue;
    const svc = jt ? 'J&T Express' : (/sedex/i.test(o.service) ? 'SEDEX' : (/pac/i.test(o.service) ? 'PAC' : String(o.service || 'Correios')));
    opcoes.push({ transportadora: jt ? 'J&T Express' : 'Correios', servico: svc, valor: Number(o.price), valor_fmt: fmt(o.price),
      prazo: o.eta || 'Consultar prazo', fonte: o.fonte || 'checkout' });
  }
} catch (e) {}

// ---------- 2) reserva: Envia, +2% ----------
const mais = (p) => Math.round(Number(p) * (1 + MARGEM) * 100) / 100;
function coletar(resp, transportadora, prazoFallback) {
  if (!(resp && Array.isArray(resp.data))) return;
  for (const cot of resp.data) {
    if (!cot.totalPrice) continue;
    if (String(cot.service || '').toLowerCase() === 'sedex_hoje') continue;
    const v = mais(cot.totalPrice);
    opcoes.push({ transportadora: transportadora, servico: cot.serviceDescription || cot.service || transportadora,
      valor: v, valor_fmt: fmt(v), prazo: traduzirPrazo(cot.deliveryEstimate || prazoFallback), fonte: 'envia' });
  }
}
if (!opcoes.length) {
  coletar(respCorreios, 'Correios', '3 a 5 dias uteis');
  if (!JT_OFF) coletar(respJT, 'J&T Express', '5 a 8 dias uteis');
}

if (opcoes.length === 0) {
  return [{ json: { sucesso: false,
    resultado: 'Nao consegui calcular o frete pra esse CEP agora. Pode tentar de novo daqui a pouco?' } }];
}

opcoes.sort((a, b) => a.valor - b.valor);
const cepFmt = cep.replace(/(\d{5})(\d{3})/, '$1-$2');
let msg = 'Frete estimado para o CEP ' + cepFmt + ' (Correios):\n\n';
for (const op of opcoes) msg += '- ' + op.servico + ' (' + op.transportadora + '): ' + op.valor_fmt + ', ' + op.prazo + '\n';
msg += '\nEm compras acima de R$ 250 aparece a opcao de frete gratis no checkout (o cliente escolhe).';

return [{ json: {
  sucesso: true,
  cep: cepFmt,
  opcoes: opcoes,
  menor_preco: opcoes[0],
  frete_gratis_acima: 250,
  jt_desligada: JT_OFF,
  resultado: msg
} }];

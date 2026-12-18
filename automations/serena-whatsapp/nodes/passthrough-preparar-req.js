// Workflow "[Serena] Claude Passthrough" (pFGLkmnCizme9s7u), no "Preparar Req". POST /webhook/claude-call.
// 26/11/2026: este webhook nao tinha senha e qualquer um que soubesse o endereco podia gastar o credito da
// Anthropic. Agora so aceita chamada do proprio servidor do n8n: pela Cloudflare (x-real-ip de um IP da Cloudflare
// e cf-connecting-ip = IP do servidor) ou pela rede interna. Recusa avisa no Telegram (serena-alerta, 1x a cada 30 min).
const SERVIDOR = ['31.97.99.177'];
const h = $input.first().json.headers || {};
const ip4 = s => { const m = String(s || '').match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/); return m ? ((+m[1] << 24) >>> 0) + (+m[2] << 16) + (+m[3] << 8) + (+m[4]) : null; };
const naFaixa = (ip, cidr) => { const [base, bits] = cidr.split('/'); const a = ip4(ip), b = ip4(base); if (a === null) return false; const mask = bits === '0' ? 0 : (0xFFFFFFFF << (32 - +bits)) >>> 0; return ((a & mask) >>> 0) === ((b & mask) >>> 0); };
const CF4 = ['173.245.48.0/20','103.21.244.0/22','103.22.200.0/22','103.31.4.0/22','141.101.64.0/18','108.162.192.0/18','190.93.240.0/20','188.114.96.0/20','197.234.240.0/22','198.41.128.0/17','162.158.0.0/15','104.16.0.0/13','104.24.0.0/14','172.64.0.0/13','131.0.72.0/22'];
const CF6 = ['2400:cb00:','2606:4700:','2803:f800:','2405:b500:','2405:8100:','2a06:98c','2c0f:f248:'];
const PRIV4 = ['127.0.0.0/8','10.0.0.0/8','172.16.0.0/12','192.168.0.0/16'];
const real = String(h['x-real-ip'] || '').trim();
const ehCF = CF4.some(c => naFaixa(real, c)) || CF6.some(p => real.toLowerCase().indexOf(p) === 0);
const ehInterno = PRIV4.some(c => naFaixa(real, c)) || real === '::1';
const origem = String(h['cf-connecting-ip'] || '').trim();
const liberado = (ehCF && SERVIDOR.indexOf(origem) >= 0) || (!h['cf-connecting-ip'] && ehInterno);
if (!liberado) {
  try {
    await this.helpers.httpRequest({ method: 'POST', url: 'https://n8n.americanutrition.com/webhook/serena-alerta', json: true, timeout: 8000,
      body: { chave: 'claude-call-recusado', minutos: 30, texto: '⚠️ claude-call recusou uma chamada de fora do servidor (origem ' + (origem || real || '?') + '). Se for um sistema nosso, liberar o IP no no Preparar Req do [Serena] Claude Passthrough.' } });
  } catch (e) {}
  throw new Error('origem nao autorizada');
}
const b = $input.first().json.body || $input.first().json;
if (!b.model || !Array.isArray(b.messages)) { throw new Error('model e messages sao obrigatorios'); }
// 26/11/2026: chamadas da Serena sem ferramentas (modo proativo do Core: carrinho, retomada, lembretes) chegavam sem
// 'tools'. As ferramentas entram antes do system no prefixo do cache, entao essas chamadas nao reaproveitavam o cache
// da base (~178 mil tokens) e regravavam tudo (cerca de US$ 0,71 cada). Aqui elas recebem as MESMAS ferramentas da
// conversa normal, com tool_choice none (o modelo nao chama ferramenta), e passam a ler o cache (~US$ 0,02).
// Se o Core mudar a definicao da ferramenta, copie a nova aqui (senao so volta o custo antigo; nada quebra).
const TOOLS_SERENA = [{"name":"consultar_sistema","description":"Unica ferramenta para interagir com o sistema da America Nutrition: produtos, precos, estoque, frete, pedidos, rastreio, checkout, PIX, boleto, endereco, escalonamento, abertura de troca/devolucao (registrar_troca) assinatura recorrente (gerenciar_assinatura: consultar, pausar, cancelar, reativar) e Clube America (consultar_estrelas para ver o saldo, resgatar_estrelas para trocar Estrelas por cupom). Sempre use esta ferramenta em vez de inventar dados.","input_schema":{"type":"object","properties":{"acao":{"type":"string","enum":["consultar_produto","calcular_frete","consultar_frete_regiao","buscar_pedido_numero","buscar_pedido_telefone","buscar_pedido_email","consultar_status_pedido","rastrear_pedido","gerar_checkout","gerar_pix","gerar_boleto","alterar_endereco","escalar_humano","consultar_memoria","gerar_cupom_ig","carrinho_cupom_ig","finalizar_cupom_ig","registrar_troca","gerenciar_assinatura","consultar_estrelas","resgatar_estrelas"],"description":"A acao a executar"},"dados":{"type":"string","description":"JSON em texto com os parametros da acao"}},"required":["acao","dados"]}}];
const s0 = Array.isArray(b.system) && b.system[0] && typeof b.system[0].text === 'string' ? b.system[0] : null;
if (!b.tools && s0 && s0.cache_control && s0.text.indexOf('Serena: Base de Treinamento') === 0) {
  b.tools = TOOLS_SERENA;
  b.tool_choice = { type: 'none' };
}
// 30/11/2026, pedido do Jaderson: acao nova anotar_pedido ([Serena Tool] Anotar Pedido, via ROUTER). Pedido simples do
// cliente (avisar antes da entrega, portaria, referencia) vira nota no pedido, sem encaminhar para a equipe. O Core manda
// a lista de acoes dele; a acao nova entra aqui em TODA chamada da Serena que tem a ferramenta consultar_sistema
// (conversa e proativo), sempre igual, para o prefixo do cache continuar o mesmo entre as duas.
if (Array.isArray(b.tools)) {
  b.tools = b.tools.map(t => {
    if (!t || t.name !== 'consultar_sistema') return t;
    const c = JSON.parse(JSON.stringify(t));
    const en = (((c.input_schema || {}).properties || {}).acao || {}).enum;
    if (Array.isArray(en) && en.indexOf('anotar_pedido') < 0 && en.indexOf('escalar_humano') >= 0) {
      en.push('anotar_pedido');
      c.description = String(c.description || '') + ' Pedido simples do cliente sobre um pedido que ainda nao saiu (avisar por WhatsApp antes da entrega, ligar antes, deixar na portaria ou com vizinho, ponto de referencia, horario): use anotar_pedido com dados {"numero_pedido":"AN-xxxxx","observacao":"texto curto"}; fica na nota do pedido e a equipe e avisada, sem encaminhar.';
    }
    // 12/12/2026: acao nova agendar_retorno ([Serena Tool] Agendar Retorno, XMRwzcay456cJS6Q, via ROUTER). Data combinada
    // com o cliente vira agendamento em serena_retornos e o "[Serena] Retornos agendados" manda a mensagem no dia.
    if (Array.isArray(en) && en.indexOf('agendar_retorno') < 0 && en.indexOf('escalar_humano') >= 0) {
      en.push('agendar_retorno');
      c.description = String(c.description || '') + ' Quando combinar com o cliente de retomar a conversa numa data (ele compra quando receber, vai falar com o medico ou a familia, ou pediu para voce chamar depois), use agendar_retorno com dados {"telefone":"numero da linha Telefone do cliente","quando":"AAAA-MM-DD ou AAAA-MM-DD HH:MM","motivo":"o que foi combinado, em uma frase"}; no dia voce manda a mensagem. So diga que vai chamar depois que a ferramenta confirmar.';
    }
    // 14/12/2026 (caso AN-17284, Vivian/PROMO5): o link do checkout passa a creditar o representante que trouxe o cliente
    // ao WhatsApp, achado pelo telefone ([Serena Tool] Gerar Checkout, no "Afiliado do cliente"). Para isso a Serena
    // manda o telefone na chamada. Sem telefone o link sai como antes (ref=serena).
    if (Array.isArray(en) && en.indexOf('gerar_checkout') >= 0 && String(c.description || '').indexOf('representante que indicou') < 0) {
      c.description = String(c.description || '') + ' Em gerar_checkout inclua sempre em dados tambem "telefone" com o numero da linha Telefone do cliente (o link sai com o representante que indicou o cliente).';
    }
    return c;
  });
}
// 30/11/2026, pedido do Jaderson: a Serena so recebia a DATA (no contexto cacheado) e nao a hora; respondia "boa noite"
// de manha e nao sabia se ja tinha passado um horario. A hora entra aqui, num bloco de system DEPOIS do bloco cacheado
// da base: o prefixo do cache (ferramentas + base) nao muda, entao a leitura do cache continua valendo.
if (s0 && s0.text.indexOf('Serena: Base de Treinamento') === 0) {
  const br = new Date(Date.now() - 3 * 3600000);
  const hh = br.getUTCHours(), mm = String(br.getUTCMinutes()).padStart(2, '0');
  const sauda = (hh >= 5 && hh < 12) ? 'bom dia' : (hh >= 12 && hh < 18) ? 'boa tarde' : 'boa noite';
  b.system = b.system.concat([{ type: 'text', text: 'HORA AGORA: ' + String(hh).padStart(2, '0') + 'h' + mm + ' (horario de Brasilia). Cumprimento certo agora: "' + sauda + '" (bom dia das 5h ao meio-dia, boa tarde do meio-dia as 18h, boa noite depois das 18h). Se o cliente cumprimentar de outro jeito (outro fuso), acompanhe o cumprimento dele. Use esta hora para tudo o que depende do horario do dia (prazos, corte de postagem das 12h, inicio e fim de promocao).' }]);
}
return [{ json: { req: b } }];

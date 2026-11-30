// Workflow "[Serena] Claude Passthrough" (pFGLkmnCizme9s7u), no "Preparar Req". POST /webhook/claude-call.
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

# Cadastro de terapeutas parceiros (01/12/2026)

Endereço para divulgar: **seguro.americanutrition.com/terapeutas** (encurtador `anl_links`) → `n8n.americanutrition.com/webhook/terapeutas`.

Decisões do Jaderson: equipe aprova cada cadastro; comissão definida caso a caso (começa em 0%); página separada da loja;
campos nome, e-mail, WhatsApp, CPF, Instagram, especialidade, conselho/registro, cidade/UF, atendimento.

## Peças

| Peça | Onde |
| --- | --- |
| Página | `pagina.html` → gravada em `paginas_html` (slug `terapeutas`) |
| Workflow | `[Terapeutas] Cadastro de parceiros` (`MjBIRQnqPNGpnhJZ`, fonte `terapeutas.workflow.js`; o antigo `SNMe0bWES46pNnvo` foi arquivado) |
| Botões do Telegram | node `Botao Terapeuta` no `Serena \| Telegram` (`GwreSR7VN3bfSqaO`), em paralelo ao `Botao Social`: repassa `callback_query` com `ter:` para `POST /webhook/terapeutas-botao` |
| Tabela | `terapeutas_cadastro` (status `pendente`/`aprovado`/`recusado`, `token_decisao` para os links do Telegram) |

## Fluxo (automático desde 01/12/2026)

1. `POST /webhook/terapeutas-cadastro`: valida de novo no servidor (CPF com dígito, e-mail, WhatsApp, aceite LGPD),
   campo-isca contra robô, no máximo 5 envios por IP por hora, um cadastro pendente/aprovado por CPF (índice único parcial).
   Na mesma gravação o WhatsApp entra em `serena_wpp_bloqueados` (motivo `terapeuta parceiro`, `criado_por = terapeutas`):
   **a Serena não responde terapeutas**.
2. Card no grupo Alertas (tópico 289) pelo bot da Serena, com os botões **✅ Aprovar** / **❌ Recusar**
   (`callback_data` `ter:ap:<id>` / `ter:rc:<id>`).
3. O toque chega no webhook do bot (`Serena | Telegram`), o node `Botao Terapeuta` repassa para `/terapeutas-botao`
   (token só no n8n). Lá:
   - **aprovar**: cria o afiliado com `ref_code` = primeiro + último nome sem acento (até 14 letras; número no fim se já
     existir), sem cupom, comissão `percent/0`, telefone fora do campo (vai em `observacoes`, para não receber os avisos
     automáticos de comissão R$ 0) e **manda o link no WhatsApp do terapeuta na hora** pelo número da Serena
     (`serena-samuel-enviar`). Se o e-mail já for de um representante, não cria outro e avisa no card.
   - **recusar**: só marca `recusado`; o terapeuta não recebe aviso.
   - O card é editado com quem decidiu e o resultado, e os botões somem. Um segundo toque responde "já foi …".
4. Cron de 5 min: se um terapeuta (pendente ou aprovado) escrever no WhatsApp, a equipe recebe um aviso com o link do
   Inbox (dedupe de 30 min por contato), porque a Serena não responde e o número bloqueado não gera outro alerta.
5. `GET /webhook/terapeutas-decidir?id&t&acao` (link antigo, por token) continua funcionando como alternativa pela web,
   com página de confirmação; ao aprovar também manda o WhatsApp.

Mensagem de aprovação (texto aprovado pelo Jaderson): "Olá, <nome>! Aqui é da America Nutrition. Seu cadastro de
terapeuta parceiro(a) foi aprovado. 🎉 / Este é o seu link exclusivo … ?ref=<REF> / Para indicar um produto específico,
abra a página dele no site e acrescente ?ref=<REF> no fim do endereço. Qualquer dúvida, fale com a gente por aqui."

## Mudar a página

Editar `pagina.html` e regravar em `paginas_html` (slug `terapeutas`). O receptor temporário usado em 01/12 foi
arquivado de propósito: um webhook aberto que grava HTML permitiria trocar a página.

## Teste (01/12/2026)

Página 200 em 390 e 1280 px, sem erro de JS e sem rolagem lateral; envio vazio marca os campos; sem aceite é barrado;
envio completo grava (IP incluso) e avisa; token errado → "link inválido"; CPF repetido → "já recebemos"; CPF inválido →
erro; aprovar cria `TESTECLAUDE` (comissão 0, sem cupom, sem telefone) e o botão de WhatsApp; abrir de novo não duplica.
Cadastro e afiliado de teste apagados.

## Teste da automação (01/12/2026)

Cadastro de teste → card com botões no tópico 289 e número bloqueado para a Serena; toque em Recusar simulado →
cadastro `recusado`, card editado sem botões, nenhum WhatsApp; token errado → 403. O caminho de aprovar usa o mesmo SQL
testado na v1 e o envio padrão `serena-samuel-enviar`; não foi disparado para não mandar WhatsApp a um número falso.
Cadastro, bloqueio e card de teste apagados.

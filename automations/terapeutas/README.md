# Cadastro de terapeutas parceiros (01/12/2026)

Endereço para divulgar: **seguro.americanutrition.com/terapeutas** (encurtador `anl_links`) → `n8n.americanutrition.com/webhook/terapeutas`.

Decisões do Jaderson: equipe aprova cada cadastro; comissão definida caso a caso (começa em 0%); página separada da loja;
campos nome, e-mail, WhatsApp, CPF, Instagram, especialidade, conselho/registro, cidade/UF, atendimento.

## Peças

| Peça | Onde |
| --- | --- |
| Página | `pagina.html` → gravada em `paginas_html` (slug `terapeutas`) |
| Workflow | `[Terapeutas] Cadastro de parceiros` (`SNMe0bWES46pNnvo`, fonte `terapeutas.workflow.js`) |
| Tabela | `terapeutas_cadastro` (status `pendente`/`aprovado`/`recusado`, `token_decisao` para os links do Telegram) |

## Fluxo

1. `POST /webhook/terapeutas-cadastro`: valida de novo no servidor (CPF com dígito, e-mail, WhatsApp, aceite LGPD),
   campo-isca contra robô, no máximo 5 envios por IP por hora, um cadastro pendente/aprovado por CPF (índice único parcial).
2. Aviso no Telegram (`serena-alerta`, tópico de alertas) com os dados e os links **Aprovar** / **Recusar**.
3. `GET /webhook/terapeutas-decidir?id&t&acao` mostra a ficha e um botão de confirmação (a prévia de link do Telegram não
   aprova nada sozinha); com `&ok=1` executa:
   - **aprovar**: cria o afiliado com `ref_code` = primeiro + último nome sem acento (até 14 letras; número no fim se já
     existir), sem cupom, `comissao_tipo/valor = percent/0`, telefone fora do campo (vai em `observacoes`, para não receber
     os avisos automáticos de comissão R$ 0). Se o e-mail já for de um representante, não cria outro. A página mostra os
     links e um botão **Mandar o link pelo WhatsApp** (abre o WhatsApp de quem aprovou; o número da Serena não manda
     mensagem ativa).
   - **recusar**: só marca `recusado`; o terapeuta não recebe aviso automático.

## Mudar a página

Editar `pagina.html` e regravar em `paginas_html` (slug `terapeutas`). O receptor temporário usado em 01/12 foi
arquivado de propósito: um webhook aberto que grava HTML permitiria trocar a página.

## Teste (01/12/2026)

Página 200 em 390 e 1280 px, sem erro de JS e sem rolagem lateral; envio vazio marca os campos; sem aceite é barrado;
envio completo grava (IP incluso) e avisa; token errado → "link inválido"; CPF repetido → "já recebemos"; CPF inválido →
erro; aprovar cria `TESTECLAUDE` (comissão 0, sem cupom, sem telefone) e o botão de WhatsApp; abrir de novo não duplica.
Cadastro e afiliado de teste apagados.

# Dia do ImunoPet (quarta, 09/12/2026)

Pedido do Jaderson em 06/12: só na quarta, ImunoPet Cápsulas (60 cáps, variante `45211644461228`) de R$ 247 por R$ 157.
Só o ImunoPet Cápsulas; o Líquido (já R$ 157) e o resto da loja não mudam.

| Peça | Onde | Estado |
| --- | --- | --- |
| Preço | Desconto automático Shopify "Dia do ImunoPet - R$ 157" (`gid://shopify/DiscountAutomaticNode/1517429489836`): R$ 90 por unidade, só a variante, 09/12 00:00 a 23:59:59 (BRT), não soma com outros descontos de produto/pedido, soma com frete | agendado |
| Site | `snippets/an-dia-imunopet.liquid` (fonte `automations/site/an-dia-imunopet.liquid`), render no `layout/theme.liquid`: faixa fixa no topo com relógio + card no topo e na caixa de compra da página do ImunoPet. Só aparece em 09/12; prévia `?imunopet=preview` | no ar (escondido até 09/12) |
| Arte | `an-dia-imunopet-post.jpg` (1080×1350, grupos/WhatsApp) e `an-dia-imunopet-email.jpg` (1200×760) nos assets do tema 155877212332; fontes em `arte/` | pronto |
| E-mail | modelo `7.5-dia-imunopet` (`padrao.py`), `email-marketing/ses/campanha-imunopet.sql`: base inteira de inscritos, qua 09/12 8h às 9h40, rampa do dia 11.000 | **ligado em 06/12** (aprovado pelo Jaderson): 9.370 e-mails na fila, 8h às 9h39 |
| Grupos | `broadcasts_grupos` 306, qua 09/12 10h, 6 grupos de avisos (os mesmos da Black), menção a todos, arte + `legenda-grupos.txt` | **agendado em 06/12** (aprovado); cancelar: `update broadcasts_grupos set status = 'cancelado' where id = 306` |
| WhatsApp (envio manual) | `texto-whatsapp.md` + arte do post | pronto |
| Serena | `adendo-serena.md` no `system_prompt`, logo antes do adendo do Dia do Presente | **aplicado em 06/12** |

Os e-mails rotativos 8.x começam só na sex 11/12 para a regra de 44h não adiar este e-mail.
Desfazer depois do dia: tirar o render `an-dia-imunopet` do `layout/theme.liquid` e o adendo da Serena (o desconto e a faixa
terminam sozinhos).

## Fechamento (10/12/2026, 00:20)

Desfeito:
- `layout/theme.liquid` do tema 155877212332: tirados o comentário e o `{% render 'an-dia-imunopet' %}` (checksum conferido
  depois do upload). O snippet `an-dia-imunopet.liquid` continua no tema, sem render.
- Adendo temporário tirado do `system_prompt` da Serena (713 caracteres; nenhuma menção ao Dia do ImunoPet ficou).
- Desconto automático 1517429489836: `EXPIRED` desde 09/12 23:59:59.
- E-mail: 66 que ainda estavam `pendente` na fila viraram `pulado` ("campanha encerrada"), para não saírem com a promoção vencida.

Resultado de 09/12:
- **ImunoPet Cápsulas: nenhum pedido.** Nos 30 dias anteriores foram 5 unidades (1 a cada 6 dias). No dia saíram 2 ImunoPet
  Líquida (R$ 157 cada). A loja teve 29 pedidos no dia (R$ 9.786,25).
- E-mail (`dia-imunopet-2026`): 9.210 enviados, 8.935 entregues, 977 pessoas abriram (≈11%), 32 pessoas clicaram (158
  cliques), 113 bounces, 7 descadastros.
- Grupos: post 306 enviado. Serena: 2 clientes falaram de pet no dia.

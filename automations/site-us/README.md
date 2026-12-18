# Site internacional (americanutrition.us)

A landing e o checkout dos EUA são HTML guardado no banco (`paginas_html`, slugs `lp` e `checkout`) e servido pelo
workflow n8n `LP ImunoFosfo US (teste)` (`rdAhh1kom0VIHFZ2`): `GET /webhook/lp-imunofosfo` (é o que o americanutrition.us
mostra) e `GET /webhook/checkout-us`. O pagamento é em dólar pela Stripe (`POST /webhook/stripe-pi`, 5990 centavos por frasco).

## Preço aparecendo como "R$" (30/11/2026)

Um cliente brasileiro abriu a landing com o Chrome em português e viu "R$ 59,90" e "Nutrição Americana": era a
**tradução automática do Chrome**, que troca "$59.90" por "R$ 59,90". O site tem tradução própria (botão PT/EN), que
mantinha o "$", mas só abria em inglês.

Correções gravadas direto no banco (backups `lp__bak_20261130` e `checkout__bak_20261130`):

| | landing (`lp`) | checkout (`checkout`) |
| --- | --- | --- |
| Bloqueio da tradução do Chrome | `<html translate="no">` e `<meta name="google" content="notranslate">` | o mesmo |
| Moeda explícita | todos os preços como `US$ 59.90` / `US$ 69.90`, inclusive o total que muda com a quantidade e o dicionário PT | `money()` devolve `US$ 0.00` |
| Idioma inicial | abre em português quando o celular está em português (`navigator.language` começa com `pt`) e o visitante ainda não escolheu; a escolha no botão continua valendo | — |
| Botão do topo | `.pill{white-space:nowrap}`: "COMPRAR · US$ 59.90" numa linha só até em tela de 360 px | — |

Conferido no navegador (pt-BR e en-US, 360 e 390 px): `translate="no"`, preços com `US$`, total com 2 frascos `US$ 119.80`,
sem erro de JavaScript, sem rolagem lateral. Valor cobrado não mudou.

Para desfazer: copiar o `html` do slug `__bak_20261130` de volta para `lp` / `checkout`.

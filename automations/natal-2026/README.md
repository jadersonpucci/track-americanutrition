# Natal 2026 e virada (pedido do Jaderson em 23/12)

Estado em 23/12, 20h: **aprovado ("Agendar tudo") e agendado.** Brinde e validador publicados, faixa no tema (`snippets/an-natal-2026.liquid`,
chamada no `layout/theme.liquid`), adendo da Serena gravado (backup `serena_config.system_prompt_bak_20261223d`), e-mails na fila, cupom `2027`
criado (vale de 29/12 00:00 a 31/12 23:59; testado no carrinho: 2 frascos R$ 654 -> R$ 588,60; 1 frasco não aplica).
O validador do checkout (`rIOXH8eJm1Yb2t21`, nó Guardas) ganhou `MINIMOS` porque não conferia valor mínimo.

Falta: 26/12 tirar a faixa e o adendo; 31/12 cedo rodar `select email_campanha_2027_lembrete();`.

1. **25/12, presente:** pedido do dia com ImunoFosfo a partir de 90 cápsulas (90 tradicional, 90 vegano ou 180) leva 1 Propolis Extract
   (R$ 67; 70 un. no CD em 23/12), 1 por pedido.
   - Regra em `../brindes/nodes/filtrar.js` (fluxo `JCUNAiZTB65Mx9eH`). Teste: `node teste-brinde.js`. Ficam fora doação, comercial, bonificação e CEP fora do Brasil.
   - Faixa do site: `../site/an-natal-2026.liquid` (só 25/12; prévia `?natal=preview`).
   - Serena: `adendo-serena.md` (tirar em 26/12).
   - E-mail `7.6-natal-propolis`: 9.352 pessoas, 8h às 9h39. O rotativo de 25/12 e 29/12 não sai e volta em 01/01.
2. **29 a 31/12, cupom `2027`:** 10% acima de R$ 400 (só na compra a partir desse valor).
   - E-mail `7.7-comece-2027`: 3.053 compradores do último ano, 29/12 10h.
   - Lembrete `7.8`: 31/12 10h, só quem abriu ou clicou e não comprou.

Agendamento e cancelamento: `../email-marketing/ses/campanha-natal-2026.sql`. Artes em `arte/` (natal 1200x860, 2027 1200x760; fundo gerado por IA, frascos recortados das fotos oficiais), publicar no tema como
`an-natal-2026-email.jpg` e `an-comece-2027-email.jpg`.

# Natal 2026 e virada (pedido do Jaderson em 23/12)

Estado em 23/12, 20h: **aprovado ("Agendar tudo") e agendado.** Brinde e validador publicados, faixa no tema (`snippets/an-natal-2026.liquid`,
chamada no `layout/theme.liquid`), adendo da Serena gravado (backup `serena_config.system_prompt_bak_20261223d`), e-mails na fila, cupom `2027`
criado (vale de 29/12 00:00 a 31/12 23:59; testado no carrinho: 2 frascos R$ 654 -> R$ 588,60; 1 frasco não aplica).
O validador do checkout (`rIOXH8eJm1Yb2t21`, nó Guardas) ganhou `MINIMOS` porque não conferia valor mínimo.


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

## Fechamento (26/12/2026, 08:24)

- Faixa tirada do `layout/theme.liquid` (o snippet `an-natal-2026.liquid` ficou no tema, sem uso). Adendo tirado do `system_prompt`
  (backup `system_prompt_bak_20261226`).
- 25/12: 6 pedidos pagos, R$ 3.138,80, 8 frascos de ImunoFosfo; 6 presentes criados, nenhum faltando. Propolis no CD: 70 -> 64.
- 24 e 25/12: 14 pedidos, R$ 7.036,81 (2025: 9 pedidos, R$ 6.659).
- E-mail: 7.078 enviados, 445 aberturas e 90 cliques no período, sem reclamação. 2.272 pulados (quase todos sem engajamento), 2 expirados.
- Post nos 7 grupos: 25/12 14h41 (`broadcasts_grupos` 391).
- Falta: cupom `2027` e e-mail de 29/12 (agendados) e lembrete de 31/12.

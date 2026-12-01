# Black Friday 2026

Decisões do Jaderson (22/11/2026):

| Item | Decisão |
| --- | --- |
| Período | quinta 26/11 20h (acesso antecipado dos cadastrados do Esquenta) até segunda 30/11 23h59 (Brasília) |
| Desconto | progressivo por frascos no carrinho: 1 = 20%, 2 = 30%, 3 = 35%, 4+ = 40% |
| Soma com outros descontos | não. Nenhum cupom ou desconto atual soma com o da Black |
| Cupom de afiliado | vale com 0% (só marca a venda para a representante) |
| Comissão | metade da taxa do programa sobre o valor pago, sem o corte por desconto (30% → 15%) |
| Paulo | só tráfego pago e sem representante (regra já em vigor desde 01/09/2026) |
| Custo | R$ 70 por frasco de ImunoFosfo 90 |
| Canal | tudo pelo checkout próprio (checkout.americanutrition.com) |

## O que está configurado

- **Shopify:** 4 descontos automáticos agendados ("Black Friday 20/30/35/40% OFF", ids 1514985029804, 1514985062572,
  1514985095340, 1514985128108), 26/11 23:00Z a 01/12 02:59:59Z, mínimo de 1/2/3/4 itens, mesmos produtos do PACK +
  ImunoFosfo Liquid (sem o ImunoFosfo USA), sem combinar com outros descontos de produto/pedido. O PACK 3+/6+ continua
  ligado (pausar foi recusado); como não combina, a Shopify aplica o maior, que é o da Black.
- **Checkout próprio:** calcula pelo carrinho da Shopify (`/webhook/carrinho-calcular`), então os descontos automáticos
  entram sozinhos. Teste 22/11: 6 frascos + PROMO5 → aplicou o PACK 6+ (10%), o maior.
- **Cupons:** nó `Black: cupons` no `Shopify — Validar Cupom` (`checkout/nodes/cupom-black-friday.js`) + verificador
  `POST /webhook/afiliado-cupom` (`t3JGmaZZc4OeUzPo`). Na janela: cupom de afiliado = 0%; outros = recusados com
  "Na Black Friday o desconto já está aplicado no carrinho e não soma com cupons.". Teste com `teste_black: 'sim'`.
- **Comissão:** nó `Black: comissão metade` no `Afiliados - Registrar Comissão` (`afiliados/black-comissao-metade.md`).
- **Nome real do desconto no pedido:** nó `Nome do Desconto` no `Pagar.me — Confirmação Pago → Shopify`
  (`checkout/nodes/confirmacao-nome-desconto.js`), entre `Truncar Tags (max 40)` e `Criar Pedido Shopify`. O pedido
  saía com "DESCONTO" quando o desconto era automático; agora grava o nome que a Shopify aplicou no carrinho
  ("PACK 6+", "Kit Mensal", "Black Friday 40% OFF"). Cupom de verdade continua com o próprio código. A representante
  segue identificada pela anotação "Cupom usado". Testes (22/11) contra o cálculo real: AN-16725 → "Kit Mensal";
  6 frascos → "PACK 6+"; ESQ15-U5E → mantém; PROMO5 + 6 frascos → "PACK 6+"; valor que não bate → mantém "DESCONTO".

## Comunicação (textos aprovados em 22/11/2026)

- **E-mails** (`email-marketing/ses/campanha-black.sql`, modelos `7.2-black-antecipado` e `7.3-black-friday` em
  `padrao.py`): 162 cadastrados do Esquenta (bf + landing) na qui 26/11 20h; 8.442 inscritos na base, 4.700 na sex 27/11 8h
  e 3.742 no sáb 28/11 10h (limite 5.000/dia). Botão para `/products/imunofosfo` com utm `black-friday-2026`.
  Cancelar o que falta: `update email_fila set status = 'pulado', motivo = 'campanha cancelada' where ref = 'black-2026' and status = 'pendente'`.
- **Grupos** (`broadcasts_grupos` 263 e 264, avisos 1 e 2, só texto): abertura sex 27/11 8h (com menção a todos) e
  "último dia" seg 30/11 10h. Cancelar: `update broadcasts_grupos set status = 'cancelado' where id in (263, 264)`.
- **Serena:** `adendo-serena.md` no `system_prompt` (vale de 26/11 20h a 30/11 23h59; antes, avisa que começa quinta 20h).
- **Representantes:** `texto-representantes.md` (o Jaderson envia).
- Nada sai pelo WhatsApp da Serena de forma proativa (restrição do número).

## Artes (aprovadas em 22/11/2026)

Estilo da "Black Progressiva" de 2025 (fundo preto com fumaça, faixa azul), agora com a linha toda e as faixas de 2026.
Arquivos na Shopify (Conteúdo → Arquivos):
- `an-black-2026-post.jpg`: post dos grupos de 27/11 08h (broadcast 263), etiqueta "TODOS OS PRODUTOS".
- `an-black-2026-ultimo-dia.jpg`: post de 30/11 10h (broadcast 264), etiqueta "ÚLTIMO DIA", rodapé "*Só até hoje, 23h59".
- `an-black-2026-email-antecipado.jpg`: topo do e-mail 7.2 (Esquenta, 26/11 20h).
- `an-black-2026-email.jpg`: topo do e-mail 7.3 (27 e 28/11).
Os broadcasts 263/264 receberam a imagem em base64 (lida do CDN da Shopify por um fluxo temporário no n8n, já arquivado).
Os e-mails usam `topo_arte()` em `email-marketing/ses/padrao.py`; md5 do banco = arquivos em `templates/`.

## Cyber Monday e grupos (26/11/2026)

Aprovado pelo Jaderson em 26/11.

- **E-mail 7.4** (`email-marketing/ses/campanha-cyber.sql`, modelo `7.4-cyber-monday` em `padrao.py`): arte
  `an-cyber-monday-2026-email.jpg` no topo, para a base inteira de inscritos com consentimento, seg 30/11 das 8h às
  9h40. O limite de 30/11 subiu para 9.000 em `envio_rampa`. Botão com utm `cyber-monday-2026`. Cancelar o que falta:
  `update email_fila set status = 'pulado', motivo = 'campanha cancelada' where ref = 'cyber-2026' and status = 'pendente'`.
- **Grupos** (`broadcasts_grupos`, todos com menção a todos e imagem). Seis grupos: avisos 1 e 2, #3, Diabetes
  (anúncios da comunidade), Connect e USA.

| id | Quando | Arte | Status |
| --- | --- | --- | --- |
| 263 | sex 27/11 08h | `an-black-2026-post.jpg` | agendado |
| 276 | sáb 28/11 10h | `an-black-2026-sabado.jpg` ("Faltam 3 dias") | agendado (texto aprovado em 26/11) |
| 277 | dom 29/11 10h | `an-black-2026-domingo.jpg` ("Faltam 2 dias") | agendado (texto aprovado em 26/11) |
| 264 | seg 30/11 09h | `an-cyber-monday-2026-post.jpg` | agendado |
| 278 | seg 30/11 19h | `an-cyber-monday-2026-ultimas-horas.jpg` | agendado |


As artes estão na Shopify (Conteúdo → Arquivos). Os posts levam a imagem em base64, baixada da Shopify por um fluxo
temporário do n8n, já arquivado.

## Sem frete grátis na Black (26/11/2026)

Pedido do Jaderson: na Black não tem frete grátis. De 26/11 20h a 30/11 23h59 (Brasília) a regra "frete grátis acima de
R$ 250" fica desligada e volta sozinha depois (cada nó confere a data):

| Onde | Workflow | Nó | O que muda na janela |
|---|---|---|---|
| Checkout (e Serena, que usa a mesma cotação) | `lszlpy1Pl4dnHW2w` | `Sem J&T (23/11)` ([`cotacao-sem-jt.js`](../frete/cotacao-sem-jt.js)) | tira a opção "Frete Grátis" e devolve `free_shipping: false` |
| Serena · calcular_frete | `D1l2l3IUrk4Lf9O1` | `Calcular peso e subtotal` | `elegivel_frete_gratis: false`, `falta_frete_gratis: 0` (a mensagem não fala de frete grátis) |
| Serena · gerar_pix | `SkETGTmcqtlTR0Lp` | `Validar dados` | ignora `frete_gratis=true` e cota o frete |
| Serena · gerar_boleto | `gBgvM4y3bYzbnrE5` | `Validar dados` | idem |
| Serena · prompt | `serena_config.system_prompt` | adendo da Black | linha nova: não tem frete grátis, não prometer |

Ficou de fora: o link da Stripe (`UB5FxiyKs4r4GWnL`) continua com frete grátis acima de R$ 250. Ele só sai por pedido no
chat; na Black, criar o link com frete. 
**Tema `Concept 6.0.2 · Black 2026` (160629719212), 26/11:** frete grátis tirado em 22 arquivos, via Asset API
(webhook `shopify-admin`): aviso "Frete Grátis nas compras acima de R$ 250,00" desligado (`header-group.json`,
`announcement-1` com `disabled`); rodapé "Entrega Rápida Grátis" virou "Entrega Rápida · Pedidos até as 12h são enviados
no mesmo dia" (`footer-group.json`); barra de frete grátis do carrinho e da gaveta desligadas (`templates/cart.json`,
`overlay-group.json`); item "Frete grátis acima de R$ 250" da coleção removido (`an-colecao.liquid`); nas 16 páginas
de produto (`snippets/*-lp.liquid`, `lp-*.liquid`) saiu o selo `vbadge`, a barra "Faltam R$ X" ficou escondida,
`FREE=999999999` (o "Frete" fica "a calcular") e `free:false` nos pacotes; no `product.imunofosfo_capsulas_cima.json`
`FREE_SHIP=999999999` e a barra `an-ship` escondida. O tema que está no ar (`Concept 6.0.2`) não foi mexido.

**Cupons de frete grátis (26/11):** `fretezero`, `OMEGA_UP_F`, `FRETEGRATIS` (link leve2pague1) e `FRETEGRATIS-QYYDCG`
ficaram com início em 01/12/2026 00h (Brasília): estão "agendados" e voltam a valer sozinhos depois da Black.

**Aviso extra nos grupos (26/11, pedido do Jaderson):** broadcast 281, sex 27/11 0h, mesma imagem e mesmos 6 grupos do 263,
texto "COMEÇOU A BLACK FRIDAY" (cópia do 263), sem menção a todos (meia-noite). Cancelar:
`update broadcasts_grupos set status = 'cancelado' where id = 281`.

## Fim da Black (30/11/2026, 23h40): o que volta sozinho e o que não

| Item | Situação |
| --- | --- |
| Descontos 20/30/35/40% | terminam sozinhos 01/12 02:59:59Z (23h59 BRT) |
| Cupons recusados / afiliado 0% | nó `Black: cupons` só age até 01/12 03:00Z |
| Frete grátis ≥ R$ 250 (checkout, Serena, PIX, boleto) | cada nó confere a data, volta sozinho |
| Cupons de frete grátis | agendados para 01/12 03:00Z |
| Comissão | Black até 04/12 só com desconto da Black (ver `afiliados/black-comissao-metade.md`) |
| Serena | o adendo já diz "depois de 30/11 23h59, preços normais" e ela recebe a hora |
| E-mail Cyber Monday | 60 que sairiam 01/12 03h foram cancelados (`status = 'pulado'`) |
| **Tema** | **não volta sozinho**: `Concept 6.0.2 · Black 2026` está publicado; publicar `America Nutrition - Concept 6.0.2` (155877212332) no admin. O MCP da Shopify não publica tema. |

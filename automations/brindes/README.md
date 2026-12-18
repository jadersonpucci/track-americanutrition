# Brindes

## Brinde pendente → pedido de bonificação automático (28/11/2026)

Workflow `[Brindes] Brinde pendente -> pedido de bonificacao` (`JCUNAiZTB65Mx9eH`), código em
[`brinde-pendente.workflow.js`](brinde-pendente.workflow.js). Pedido do Jaderson: brinde combinado com cliente não pode
passar batido.

**Como usar:** no cadastro do cliente na Shopify, colocar a tag `BRINDE PENDENTE: <qtd> <produto>`
(ex.: `BRINDE PENDENTE: 1 ImunoFosfo 90`) e escrever o motivo na nota do cliente.

**O que acontece no próximo pedido pago dele** (o fluxo roda a cada 15 min e olha pedidos pagos atualizados nas últimas 3 h):
1. Sai um pedido de R$ 0 com o produto, 100% de desconto, frete R$ 0, mesmo endereço e CPF, tags `BONIFICACAO`, `BRINDE` e
   `BRINDE DE: <pedido>`. A NF-e sai como remessa em bonificação (ver `automations/nfe/README.md`).
2. O pedido de venda ganha a tag `BRINDE INCLUIDO: <pedido do brinde>`.
3. A tag do cliente vira `BRINDE ENVIADO: ...` (não repete).
4. Aviso no Telegram (serena-alerta): "Brinde incluído... mandar JUNTO com o pedido X (mesma caixa)".

Produtos conhecidos (mapa `PRODUTOS` no nó Filtrar): `ImunoFosfo 90` → variante 44436756234412. Produto fora do mapa
ou erro na criação: só avisa no Telegram (1x por dia) para incluir à mão; a tag do cliente fica até resolver.

Primeiro caso: cliente do Esquenta (pedido AN-16608), tag colocada em 27/11/2026.

## Primeiro uso real (30/11/2026, 23h19)

Venda AN-17031 (4 frascos, paga 23h16) → brinde AN-17032 (1 ImunoFosfo 90, R$ 0, BONIFICACAO), tags nos dois pedidos e
aviso no Telegram. Defeito achado: a tag do cliente tinha vírgula ("..., junto com ...") e a Shopify quebrou em duas tags.
Corrigida no cliente e no nó `Marcar tags` (sem vírgula); workflow republicado.

## Promoções com brinde: Dia do Presente (06/12/2026)

Pedido do Jaderson: domingo 06/12, o dia todo, quem compra ImunoFosfo 90 cápsulas ganha 1 Life Hair, sem mexer no preço.

- **Filtrar** (`nodes/filtrar.js`) ganhou a lista `PROMOCOES`: pedido pago **criado** entre 06/12 00:00 e 23:59 (Brasília), com
  a variante 44436756234412 (Tradicional 90) ou 44436756267180 (Vegano 90), gera 1 Life Hair (variante 44852610826412) no
  mesmo pedido de bonificação R$ 0 (tags `BONIFICACAO`, `BRINDE`, `DIA DO PRESENTE`), 1 por pedido. Pedido sem cliente na
  Shopify só avisa no Telegram. `PRODUTOS` ganhou `life hair`. A busca (`nodes/buscar-jsonbody.txt`) passou a trazer os itens.
  Testado com pedidos falsos (só o de domingo com 90 cápsulas entrou). Publicado 05/12 23h20.
- **Site:** snippet `snippets/an-dia-presente.liquid` (fonte `automations/site/an-dia-presente.liquid`) no tema
  155877212332, chamado no `layout/theme.liquid` logo depois do `an-nav`. Faixa no topo com relógio e card "Presente de
  hoje: 1 Life Hair" acima da caixa de compra da página do ImunoFosfo. Só aparece no dia 06/12; prévia com `?presente=preview`.
- **Serena:** adendo temporário no fim do `system_prompt` ("Dia do Presente, SOMENTE em 06/12/2026").
- **Encerrado em 07/12 00:20:** adendo da Serena removido (só o bloco do Presente, 829 caracteres; o do ImunoPet, logo
  antes, ficou) e `{% render 'an-dia-presente' %}` tirado do `layout/theme.liquid` (conferido pelo md5). O snippet continua
  no tema, sem uso. A regra do Filtrar fica (só vale para pedido criado em 06/12).
- **Resultado (pedidos pagos, criados no dia, em 07/12 00:20):** 11 Life Hair de brinde (11 pedidos de bonificação). Pedidos
  com ImunoFosfo 90: 11 (média dos domingos 08, 15 e 22/11: 10); frascos de 90: 15 (média 12,7); faturamento do dia
  R$ 7.664,67 (média R$ 7.365,49). O domingo 29/11 (fim de semana da Black Friday: 34 pedidos com 90, R$ 24.746,51) ficou
  fora da média.
- Ponto de atenção: o Life Hair sai com NF-e de bonificação (remessa em brinde), como os outros brindes; estoque 135.

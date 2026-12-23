# Site (tema da Shopify)

## Black Friday 2026 no site (24/11/2026)
O tema rascunho de 05/11 não será usado (decisão do Jaderson). A Black entra por um único arquivo numa cópia do tema
atual, **Concept 6.0.2 · Black 2026** (`160629719212`), feita em 24/11 a partir do publicado (`155877212332`):
`snippets/an-esquenta-popup.liquid` passou a ter o conteúdo de [`an-black-2026.liquid`](an-black-2026.liquid). Com isso o popup
do Esquenta sai e a Black entra em todas as páginas.
- Liga sozinho de qui 26/11 20h até seg 30/11 23h59 (Brasília). Fora disso não aparece nada, então a cópia pode ser
  publicada antes.
- Prévia: `?preview_theme_id=160629719212&black=preview`.
- Barra preta no topo com contagem; faixa da Black no começo da home.
- Páginas de produto da Black (mesma lista dos descontos automáticos): a caixa de compra calcula 20/30/35/40% pela
  quantidade de frascos, contando o Ômega 3 adicionado junto, igual ao carrinho. Mostra o preço cheio riscado, a linha
  "Black −X%", "3x sem juros · em até 12x" e esconde o campo de cupom.
- Edição direta do tema publicado ficou bloqueada (o conector da Shopify não liberou a edição de temas). Por isso a
  mudança foi feita na cópia, que o Jaderson publica.

## Black Friday 2026 (05/11/2026)
- Tema rascunho **Black Friday 2026 (rascunho)** (`159845712044`), cópia do tema publicado
  `America Nutrition - Concept 6.0.2` (`155877212332`) feita em 05/11. O tema publicado não foi alterado.
- Prévia: https://www.americanutrition.com/?preview_theme_id=159845712044
- `an-black-friday.liquid` → `sections/an-black-friday.liquid` do rascunho. Seção "AN · Black Friday" no topo da
  home (`templates/index.json`, antes do hero rotativo): topo azul com contagem, kits do ImunoFosfo (1, 3 e 6
  frascos = 1, 3 e 6 meses de manutenção), ofertas da linha (blocos de produto: foto, nome e preço atual vêm da
  loja; preço da campanha e selo vêm do bloco) e calendário Esquenta / Black Friday / Cyber Monday.
- Tudo editável no editor do tema (datas, preços, textos, produtos). Aparece entre "Mostrar a partir de" e o fim da
  campanha; no editor aparece sempre. Imagem do frasco recortada em `assets/an-bf-frasco.png`.
- Barra do topo (`sections/header-group.json`): a contagem "countdown-condensed" de 2025 foi religada no rascunho
  com o texto e a data de 2026 (30/11 23:59).
- Preços e descontos são proposta (ainda não existem descontos automáticos na Shopify): 1 frasco R$ 259,
  Kit 3 R$ 687, Kit 6 R$ 1.194; linha completa com 20 a 26%. Os botões levam à página do produto.
- Atenção: a loja tem 20 temas (o limite da Shopify). Para criar outro tema, apague um antigo antes.

## Foto do produto nas LPs (05/12/2026)

`snippets/an-pdp-foto.liquid` ([`an-pdp-foto.liquid`](an-pdp-foto.liquid)), renderizado no `layout/theme.liquid` logo depois do
`an-esquenta-popup`. Deixa a foto de `#anlp .offer-br-vis` no tamanho natural (não estica até a altura da coluna de preços),
fixa ao rolar no computador e com no máximo 360 px no celular. A correção de 24/11 estava dentro do bloco da Black 2026 e
saiu junto com ele; agora mora num arquivo próprio. Caixa da foto no computador: 1.175 px antes, 442 px depois.

## Galeria de depoimentos: cards em branco no desktop (07/12/2026)

`sections/depoimentos-galeria.liquid` (cópia em `depoimentos-galeria.liquid`), usada pela página /pages/depoimentos
(template `page.depoimentos-2`). No desktop (4 colunas com CSS `columns`) alguns cards apareciam em branco; no celular
(1 coluna) estava tudo certo. Causa provável: o Safari não pinta bem item com `transform`/animação dentro de `columns`.
Correção só de CSS: `.depoimento-card`, `.depoimento-cta-card` e `.depoimento-skeleton` viraram `inline-block` com
`width: 100%`, a animação de entrada ficou só fade (sem `translateY`) e o hover não levanta mais o card (só a sombra).
Conferido no tema pelo md5 e no Chromium em 1440 px (60 cards, nenhum sem imagem).
- **Segunda correção (mesmo dia):** o Jaderson confirmou que só o Safari do computador não mostrava (Chrome e celular
  ok). O sintoma (card com altura, mas em branco) é o card preso em `opacity: 0`: a animação de entrada não rodava nos
  cards das colunas 2 a 4. Agora o card não começa invisível (`animation: dep-fadeIn ... backwards`, sem `opacity: 0`
  fixo; vale também para o card de CTA) e a galeria virou **grade** (`display: grid`, 4/3/1 colunas) em vez de CSS
  `columns`. As linhas ficam alinhadas (sobra um espaço embaixo do card mais curto da linha). Conferido no tema pelo md5
  e no Chromium (desktop: 4 colunas; iPhone 13: 1 coluna; opacity 1).

## Páginas antigas fora do Google (23/12/2026)

Aprovado pelo Jaderson. 11 páginas receberam o metafield `seo.hidden = 1` (`number_integer`): a Shopify as tira do sitemap e põe
`noindex,nofollow`. Nada foi apagado, e elas seguem abrindo por link. O sitemap de páginas foi de 31 para 20.

`order-tracking-form`, `tracking`, `rastreamento-america-nutrition`, `esquenta`, `dia-do-consumidor-america-nutrition`,
`live-21-08-13h00-fosfoetanolamina`, `dep`, `ir`, `bundles`, `collection-bundle`, `claim-request`.

`rastrear` ficou visível. Para desfazer: apagar o metafield `seo.hidden` da página. Se alguma voltar a ser usada em campanha
(ex.: `esquenta` na próxima Black Friday), lembrar de desfazer antes.

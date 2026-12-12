# Checkout US (Stripe → Shopify → etiqueta)

Workflow n8n `Jh6gs4OwUo7kUS7p` — *Checkout US — Stripe Webhook*.
`payment_intent.*` do Stripe → `carrinhos_us` → pedido na Shopify com a tag `USA` →
`fulfillmentOrderMove` para o local **Estados Unidos** (`gid://shopify/Location/73805234348`,
Nokomis/FL) → compra da etiqueta pelo Shopify Shipping → aviso no WhatsApp do Paulo com o PDF.

Todos os pedidos usam a variante única `gid://shopify/ProductVariant/46382792933548`
(ImunoFosfo (USA)). Caixa padrão 22 × 13,7 × 4,2 cm, 50 g vazia, 0,32 kg por frasco.

Nós versionados aqui:

| Arquivo | Nó no n8n |
| --- | --- |
| `nodes/agendar-etiqueta-us.js` | `Agendar Etiqueta` |
| `nodes/etiqueta-us.js` | `Etiqueta US` |
| `nodes/msg-aviso-us.js` | `Msg Aviso US` |

## Etiqueta com espera de 20 a 60 minutos (20/10/2026)

A etiqueta era comprada no mesmo minuto do pagamento e a Shopify mandava ao cliente o e-mail
de envio com o rastreio (`notifyCustomer: true`) logo junto da confirmação do pedido: o
processo inteiro parecia automático demais. Agora:

```
Mover p/ Estados Unidos → Agendar Etiqueta → Esperar Etiqueta (Wait até liberar_em) → Etiqueta US → Msg Aviso US
```

- O pedido continua sendo criado e movido para o local Estados Unidos na hora; só a compra da
  etiqueta, o e-mail de envio e o aviso do Paulo ficam para depois.
- `Agendar Etiqueta` sorteia uma espera de **20 a 60 minutos**, a qualquer hora do dia
  (`ESPERA_MIN` e `ESPERA_MAX` no topo do nó). A primeira versão esperava 2 a 4 horas e
  respeitava o horário comercial da Flórida; o Jaderson preferiu só os 20 a 60 minutos.
- A Stripe recebe o 200 na hora (o webhook responde ao receber), então a espera não causa
  reenvio do evento.
- Depois da espera, o `Etiqueta US` só compra se ainda houver envio em aberto. Pedido enviado à
  mão, cancelado ou reembolsado nesse intervalo não gera etiqueta, e o aviso do Paulo diz o motivo.

## Envio internacional: código SH e país de origem (22/09/2026)

Pedido `AN-15573` (Valéria, Paris/FR) foi o primeiro envio **internacional** saindo do
local dos Estados Unidos. A compra da etiqueta falhou com:

```
Missing harmonized system code. | Missing country of origin.
```

Para envio doméstico nos EUA a USPS não pede declaração alfandegária, então os pedidos
anteriores passaram sem esses campos. Para fora do país a Shopify exige, em cada
`inventoryItem`, o **código do Sistema Harmonizado** e o **país de origem** — e ela lê isso
da ficha do produto, não do payload da etiqueta.

O que foi feito:

- `InventoryItem/48477762388140` (ImunoFosfo (USA)) agora tem `harmonizedSystemCode = 210690`
  e `countryCodeOfOrigin = US`. **2106.90** é "food preparations not elsewhere specified or
  included", a posição dos suplementos alimentares (na tarifa americana completa,
  2106.90.9998); a Shopify aceita os 6 dígitos, que valem internacionalmente. Origem `US`
  porque o ImunoFosfo é fabricado nos EUA.
- O nó `Etiqueta US` passou a checar isso **antes** de comprar: quando o país de entrega não
  é os Estados Unidos, ele lê o `inventoryItem` da variante e preenche os padrões
  (`HS_PADRAO = '210690'`, `ORIGEM_PADRAO = 'US'`) se algum estiver vazio, em vez de deixar a
  etiqueta falhar. Só preenche o que está faltando; nunca sobrescreve um código já cadastrado.
- Quando preenche, o aviso do Paulo ganha a linha `🛃 dados alfandegários preenchidos
  automaticamente (HS ..., origem ...) - confira na ficha do produto`, para ninguém descobrir
  a classificação errada só na alfândega.

Classificação fiscal é responsabilidade do exportador: 2106.90 é o código padrão do setor
para suplemento, mas produto novo com outra natureza precisa do código próprio
(ex.: suplemento para pets é 2309.90, proteína em pó é 2106.10).

### Preenchimento de todos os produtos (22/09/2026)

Para não depender da rede de segurança, os 24 `inventoryItem` da loja receberam código SH e
origem `US` (todos são fabricados nos EUA; as fichas do Green Propolis e do Carvão Vegetal
dizem "produzido/encapsulado nos Estados Unidos"):

| Produtos | Código SH |
| --- | --- |
| Suplementos humanos (ImunoFosfo e linha, Ômega 3, D3, Propólis, Creatina, Life Gummy, Vitamins, Life Hair, Carvão) | `210690` |
| ImunoPet (líquida e cápsulas) | `230990` — preparações para alimentação animal |
| Life Protein | `210610` — concentrados de proteína |

Se algum produto novo tiver natureza diferente, cadastre o código dele na ficha antes do
primeiro envio internacional; a rede de segurança só preenche o padrão de suplemento.

### Etiqueta do AN-15573

Emitida em 22/09/2026 depois da correção. Saiu pela **UPS** (`1Z212B906703820225`), com o
formulário alfandegário anexo — a Shopify gerou os dois PDFs (etiqueta + customs form).

A cliente pagou *USPS First Class Package International Service* no checkout e a etiqueta
saiu **UPS**: a compra não informava preferência de transportadora, então a Shopify escolheu
a tarifa dela. Corrigido abaixo.

## Etiqueta na transportadora que o cliente escolheu (22/09/2026)

`ShippingLabelPurchaseInput` aceita `preferredRateSelection { carrierCode, serviceCode }`.
O nó `Etiqueta US` agora deriva a transportadora do título do frete que o cliente pagou
(`shipping_lines[0].title`, que o `Build Row` já monta com o nome do serviço do checkout):

| Serviço pago contém | `carrierCode` |
| --- | --- |
| `usps`, `first class`, `priority mail`, `parcel select`, `ground advantage`, `media mail`, `retail ground` | `usps` |
| `dhl` | `dhl_express` |
| `fedex` | `fedex` |
| `ups` (palavra isolada) | `ups_shipping` |

A compra e o polling viraram a função `comprar(carrier)`. Se a tarifa da transportadora
pedida não existir para o pacote, a função é chamada de novo **sem preferência** — a etiqueta
nunca deixa de sair por causa da preferência — e o aviso do Paulo ganha a linha
`🚚 sem tarifa <carrier> para este pacote (...); comprei a tarifa padrão da Shopify - confira o custo`.

Não passamos `serviceCode`: os códigos exatos de serviço não estão documentados na API e um
código inválido só apareceria como falha na compra. Com o `carrierCode` a Shopify já escolhe
dentro da transportadora certa.

## Peso do item no pedido (11/12/2026)

O `Build Row` montava o pedido (REST `orders.json`) sem `grams` no item, então todo pedido dos EUA nascia com
**peso 0**. A etiqueta automática não sentia (o `Etiqueta US` calcula o peso sozinho: 0,32 kg por frasco + 50 g da
caixa), mas a etiqueta feita à mão no admin da Shopify falhava: no AN-17103 apareceu "o valor orçado originalmente
para esta etiqueta não correspondeu ao preço recalculado no momento da compra". Agora o item vai com `grams: 320`
(0,32 kg por frasco, o mesmo do `Etiqueta US`). Nó versionado em `nodes/build-row-us.js`. Pedidos criados antes
continuam com peso 0: na etiqueta manual, preencher o peso do pacote à mão.

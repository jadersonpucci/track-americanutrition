# Comissão paga e depois estornada (23/12/2026)

Pedido do Jaderson: "em caso de cancelamento do pedido, com comissão paga, será abatido nas próximas comissões".

Antes, o workflow **Afiliados - Clawback Estorno** (`ubfHja1WP0MmFGqr`) só cancelava a comissão e avisava no Telegram para
alguém descontar à mão. Agora:

1. Estorno na Shopify (`refunds/create`) de pedido com comissão **já paga** cria um débito em `afiliado_debitos`
   (total: a comissão líquida paga; parcial: a mesma proporção do reembolso).
2. `af_aplicar_debitos()` lança o débito como desconto (`afiliado_conversoes.desconto` e `desconto_motivo`) nas comissões ainda
   não pagas, da mais antiga para a mais nova, sem passar do valor de cada uma.
3. O que não couber fica em `saldo` e entra nas vendas seguintes: roda no estorno e de hora em hora.
4. O painel, o PIX do mês, os saldos e o financeiro já descontavam esse campo; não precisou mudar nada neles.

Comissão ainda não paga continua como antes (cancela ou reduz). Se ela carregava desconto de débito, o desconto volta para o débito.

**Limites:** só vale para estornos daqui para frente. Excluir uma comissão à mão no painel ("cancelar conversão") não gera débito, e
apaga o desconto que ela carregava.

**Testes:** função em transação desfeita, e ponta a ponta com representante fictício (total, repetido, sobra na venda seguinte,
parcial), apagado no final. O teste deixou 2 avisos "TESTE ESTORNO" no tópico Estornos.

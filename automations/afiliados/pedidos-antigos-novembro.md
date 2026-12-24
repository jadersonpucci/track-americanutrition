# Pedidos antigos lançados como venda de novembro (corrigido em 02/12/2026)

## O que aconteceu

Em 18/11/2026, por volta de 01h47 (Brasília), 123 pedidos antigos da Shopify (de 26/02/2024 a 24/02/2026,
IF#1031 até AN-11503-BR) foram alterados em massa. O `Vendas Safety Net` (`L2Qa1CcERVUKqn63`) varre a cada 5 min os
pedidos pagos **alterados** nas últimas 3 h e reenvia ao gatilho `venda-liquido` os que faltam na tabela `vendas`.
Como a tabela só existe desde 06/2026, todos foram reenviados como venda nova:

- entraram em `vendas` com data de 18/11 (mais o AN-11471-BR, de fev/2026, em 10/11): 124 pedidos, R$ 49.069,63;
- viraram comissão do Paulo: a regra "só tráfego pago" (`trafego_config.override_so_trafego_pago`) vale para pedido
  a partir de 01/09/2026, então pedido anterior caiu no override. 100 aprovadas (R$ 3.876,14) e 23 já estornadas.

A conferência de 02/12 cruzou todo o mês: fora o dia 18, nenhuma comissão de novembro tem pedido antigo; as 179
comissões restantes do Paulo têm registro de Google/Meta Ads, sem cupom de representante, sem duplicata, 10% exato;
das 56 atribuições de tráfego pago sem comissão do Paulo, 54 não viraram pedido e 2 tinham cupom de representante.

## Correção aplicada

1. As 100 comissões aprovadas do Paulo viraram `cancelled` (motivo em `desconto_motivo`); `recalc_saldos` rodado.
   Novembro do Paulo: 179 vendas, R$ 77.561,99, comissão R$ 7.756,31.
2. Os 124 pedidos de `vendas` voltaram para a data real da Shopify (`data_pedido` = `created_at`), saindo de novembro.
   Novembro passou a 696 pedidos e R$ 311.385,94.
3. Fechamento de novembro gerado de novo para aprovação (`fechamento_aprovacao` id 13). O id 11, com os números
   inflados, já tinha sido aprovado e enviado à diretoria em 01/12.

## Trava

- `Vendas Safety Net`: só considera pedidos **criados** nos últimos 60 dias (`created_at_min` na consulta e checagem
  antes de reenviar).
- `registrar_conversao` (banco): pedido com `p_order_created` mais antigo que 60 dias não gera comissão nova
  (retorna null logo depois da checagem de conversão existente).

Agosto e setembro têm 1 pedido antigo cada em `vendas` (R$ 327,00 e R$ 567,15); ficaram como estavam porque os
fechamentos desses meses já foram aprovados.

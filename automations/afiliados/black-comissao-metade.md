# Comissão da Black Friday 2026 (metade da taxa, sem o corte por desconto)

Decisão do Jaderson (22/11/2026): na Black, representante e afiliado recebem **metade da taxa do programa sobre o
valor pago** (produtos sem frete), **sem** a regra de promoção (taxa − % de desconto), que zeraria a comissão a partir
de 2 frascos. Programa de 30% → 15%; 20% → 10%; 10% → 5%. O Paulo (super, override) não muda: ele só recebe de
tráfego pago e quando não há representante (`trafego_config.override_so_trafego_pago = on`, desde 01/09/2026).
Nível 2 (indicador do vendedor) segue como está.

## Onde

Workflow `Afiliados - Registrar Comissão` (`PNAFMdGMpTr8GSfU`), nó Postgres novo **"Black: comissão metade"**, ligado
na saída do "Registrar Conversao", em paralelo ao "Alinhar Tag Afiliado". Ele roda depois do corte de promoção
(que fica dentro do "Registrar Conversao") e grava por cima.

## Como reconhece pedido da Black

O checkout próprio grava o desconto automático como "DESCONTO" (manual), sem o nome da Black. Então:
- pedido criado entre 26/11 20h e 04/12 23h59 (Brasília; os dias depois de 30/11 são para boleto/PIX pago depois), e
- desconto / valor dos produtos = 20%, 30%, 35% ou 40% (tolerância de 0,6 ponto).

## Parâmetros do nó

```
$1 = String($json.resp.id)            -- conversão criada pelo Registrar Conversao
$2 = 'sim' | 'nao'                     -- regra acima, a partir do corpo do webhook
```

```sql
with alvo as (
  select c.id, c.afiliado_id, c.order_value,
         (select e.valor from af_comissao_efetiva(c.afiliado_id) e where e.tipo = 'percent') as taxa
    from afiliado_conversoes c join afiliados a on a.id = c.afiliado_id
   where c.id::text = $1 and $2 = 'sim' and c.nivel = 1 and not coalesce(a.is_super, false)
), up as (
  update afiliado_conversoes c set comissao_valor = round(alvo.order_value * alvo.taxa / 200.0, 2)
    from alvo where c.id = alvo.id and alvo.taxa is not null
  returning c.id, c.afiliado_id, c.order_value, c.comissao_valor
)
select up.id, up.order_value, up.comissao_valor, recalc_saldos(up.afiliado_id)::text as saldos from up
```

Teste (22/11, com rollback): conversão 2690 (Vix, R$ 310,65): 93,20 → 46,60.

## Correção de 30/11/2026: juros do parcelamento

Pedido no cartão parcelado leva a linha "Juros de parcelamento (Nx)" como item. A regra dividia o desconto pelo
`total_line_items_price` (com os juros), a conta não batia com 20/30/35/40% e caía no corte por promoção (comissão 0).
Agora o valor dos produtos é a soma dos itens sem a linha de juros. Corrigidos à mão: AN-16970 (0 → 117,72) e
AN-16955 (0 → 73,22), ambos da Vivian.

Pedidos com o código `TblIGzsGbX` (`bg_ref`, app de indicação) chegam com o preço da Black já no item e
`total_discounts` = 0; a regra não os reconhecia e pagou 30% cheio. Corrigidos para 15% (Jaderson, 30/11): AN-16890
(143,28 → 71,64) e AN-16948 (137,34 → 68,67) da Vivian; AN-16905 (137,34 → 68,67) e AN-16906 (191,30 → 95,65) da
Lilian. A regra passou a tratar como Black, dentro da janela, o pedido sem desconto que tem esse código ou o `bg_ref`.

## Depois da Black (30/11/2026, 23h40)

A janela até 04/12 existe para boleto/PIX da Black pago depois, mas a regra do `bg_ref` sem desconto valeria também para
pedido normal de indicação a preço cheio entre 01 e 04/12 (pagaria 15% em vez de 30%). Agora:
- até 30/11 23h59: faixa 20/30/35/40% **ou** preço embutido (`TblIGzsGbX` / `bg_ref`), como antes;
- de 01/12 a 04/12: só faixa **e** desconto com nome da Black (o nó `Nome do Desconto` grava "Black Friday N% OFF") ou o
  nome genérico "DESCONTO". Cupom de representante com 20/30% nesse período segue a regra normal.
Testado com 7 pedidos de exemplo (Black, indicação na Black, indicação cheia em 01/12, boleto pago 02/12, cupom 20% em
02/12, pedido 06/12).

# Representante só para identificar vendas (sem comissão, sem cupom)

Caso de 01/12/2026: naturopata parceira cadastrada para identificar no site as visitas e vendas que ela traz, sem
comissão e sem cupom (decisão do Jaderson).

Como foi cadastrada (direto na tabela `afiliados`, que é o mesmo que a ação `criar` do `aff-api` faz):

| Campo | Valor | Por quê |
| --- | --- | --- |
| `ref_code` | `DRAMARILIN` | link `?ref=DRAMARILIN` |
| `cupom_code` | vazio | sem cupom: a ação `criar` cria cupom de 5% na Shopify quando há código, por isso não foi usada |
| `comissao_tipo` / `comissao_valor` | `percent` / `0` | sobrepõe o programa; `af_comissao_efetiva` devolve 0 |
| `programa_id` | vazio | |
| `tag_afiliado` | `AF: <nome>` | etiqueta nos pedidos dela |
| `telefone` | vazio | o número fica em `observacoes`: com telefone, o sistema manda resumo semanal e aviso de venda por WhatsApp (com comissão R$ 0) |
| `email` | provisório `@sem-email.invalid` | coluna obrigatória; trocar quando houver o e-mail dela |

Teste: abrir o site com `?ref=DRAMARILIN` grava o clique (`afiliado_cliques`, `ref_code`) e os cookies `an_ref` /
`an_aff`; o painel de afiliados conta o clique. O clique de teste foi apagado. Os cliques de todas as representantes
ficam com `afiliado_id` vazio: o painel conta pelo `ref_code`.

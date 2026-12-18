# Relatório Mensal · Fechamento (n8n `eFZFxn6jt8VWQ7FV`, `GET /webhook/relatorio?mes=AAAA-MM&key=...`)

Entradas vêm de `/webhook/vendas-dados` (receita, líquido e lucro já descontam `vendas.taxa_pagamento`); saídas vêm do
Financeiro (`v_lancamentos`, nó `Saidas Nibo`), agrupadas em sete blocos no nó `Montar Relatorio`.

## 01/12/2026: taxa da Pagar.me contada duas vezes

O Financeiro passou a gerar uma despesa por venda para a taxa da Pagar.me (origem `pagarme`, categoria "Taxas de gateway e
cartão") e o fechamento as somava às contas pagas, embora a entrada líquida e o lucro já viessem sem essa taxa. Em
novembro: 305 taxas, R$ 9.437,55 descontados duas vezes; no drill aparecia "Pagar.me · 314 pagamentos" misturando taxas
e estornos.

No nó `Saidas Nibo`:
- fica de fora a taxa automática (`origem = 'pagarme'` e categoria "Taxas de gateway%"); a mensalidade do gateway lançada à
  mão continua;
- o estorno automático (categoria "Chargebacks%") aparece como "Estornos Pagar.me". Ele continua como despesa porque o
  pedido estornado segue contado na receita (`vendas.status = fechado`).

Novembro/2026, antes → depois: contas pagas R$ 195.832 → R$ 186.394; lucro operacional R$ 107.818 → R$ 117.255;
"Demais despesas" R$ 21.115 → R$ 11.678; linhas "Estornos Pagar.me · 8 · R$ 3.984,00" e "Pagar.me · R$ 172,20".

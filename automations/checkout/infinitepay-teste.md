# InfinitePay: teste do checkout integrado (05/12/2026)

Pedido do Jaderson: ver como ficaria o checkout da InfinitePay de verdade, com a InfiniteTag da conta de teste.

## Como funciona (documentação + teste real)
- `POST https://api.checkout.infinitepay.io/links` com `handle` (InfiniteTag sem `$`), `items` (preço em centavos),
  `order_nsu`, `redirect_url`, `webhook_url`; `customer` e `address` opcionais. Criar link não pede chave. A resposta traz `url`.
- O cliente sai do nosso checkout e paga na página da InfinitePay (`checkout.infinitepay.io/<tag>`). Não dá para embutir
  (iframe/modal), não tem checkout transparente, tokenização, cor ou domínio próprio. Não há sandbox: o teste é compra real
  (mínimo R$ 1,00) e estorno pelo app. Estorno pela API não existe; status por `POST /payment_check` e webhook sem assinatura.
- Com `customer` e `address` preenchidos, a página abre direto em Pagamento (Crédito ou Pix). Sem eles, pede contato e
  entrega de novo.

## O que apareceu no teste
- A página mostra o dono da InfiniteTag (nome da empresa e CNPJ), não America Nutrition. Na conta usada no teste aparece
  outra empresa: precisaria de uma conta InfinitePay no CNPJ da America Nutrition.
- Parcelas de um item de R$ 327,00: 1x de R$ 341,34 e 12x de R$ 32,70 (R$ 392,40). A conta está repassando a taxa ao
  comprador em todas as parcelas; o preço à vista fica maior que o do site. Muda com `options.assured_installments`
  (pede chave de API) ou na configuração da conta.

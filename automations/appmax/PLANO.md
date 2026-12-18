# Migração de pagamentos para a AppMax (cartão, Pix e boleto)

Preparado em 04/12/2026. O mapeamento do que depende do Pagar.me está em `inventario-pagarme.md`. A API da AppMax (resumo da
documentação oficial, docs.appmax.com.br) está na seção "AppMax: o que importa" abaixo.

## Situação hoje (últimos 30 dias)

| Meio | Gateway | Volume |
|---|---|---|
| Cartão | Pagar.me | 287 vendas, ~R$ 150 mil |
| Boleto | Pagar.me | 1 |
| Pix | Banco Inter (`checkout_config.pix_provider = inter`) | 494 cobranças geradas |
| Boleto | Banco Inter (`boleto_provider = inter`) | 31 |

Assinaturas: 19 ativas + 12 pausadas no cartão (cartão salvo no Pagar.me: `assinaturas.pagarme_customer_id/pagarme_card_id`),
15 ativas + 65 pausadas no Pix (Inter, Pix automático).

## AppMax: o que importa

- OAuth2 client_credentials (`POST auth.appmax.com.br/oauth2/token`, token de 1h, sem refresh). Credenciais do merchant geradas no painel
  (menu API → Credenciais; o secret aparece uma vez). Sandbox separado (`*.sandboxappmax.com.br`, External ID próprio).
- Fluxo: `POST /v1/customers` (exige `ip` coletado pelo Appmax JS, inclusive em Pix/boleto) → `POST /v1/orders` (valores em centavos,
  juros do parcelamento já embutidos) → `POST /v1/payments/credit-card | pix | boleto`.
- Cartão: tokenização no navegador pelo `appmax.min.js` (campos com `name` fixos). Resposta `autorizado` e confirmação assíncrona
  (`aprovado` + webhook). Sem captura/void documentados, sem 3DS, antifraude próprio sem parâmetros.
- Pix: `pix_emv` (copia e cola), `pix_qrcode` (PNG base64 sem prefixo), `expiration_date` opcional.
- Boleto: `pdf_url`, `digitable_line`, `due_date`. Sem parâmetro de vencimento. Estorno de boleto só pelo painel.
- Webhooks cadastrados só no painel. Corpo `{environment, event, data}`, assinatura HMAC-SHA256 do corpo no header `Signature`,
  4 tentativas (10s, 100s, 1000s). Eventos: OrderPaid, OrderApproved, OrderPaidByPix, OrderPixExpired, OrderBilletCreated,
  OrderBilletOverdue, OrderRefund, OrderPartialRefund, OrderChargeBack*, OrderRefusedByRisk, PaymentNotAuthorized, *Subscription,
  ChargeSuccess/ChargeFailed. Webhook manda valores em reais; a API recebe centavos.
- Estorno: `POST /v1/orders/refund-request` (total/parcial, assíncrono, confirmado por webhook).
- Sem cartão salvo para cobrança avulsa. Recorrência só pelo módulo de assinaturas deles (beta), troca de cartão com permissão liberada
  pela AppMax.
- Sem endpoint de listagem de pedidos/extrato. Saldo e líquido por pedido (`/v1/balances`, `/v1/orders/total-liquid/{id}`) usam outra
  chave, não documentada.
- **Saque de produto físico só libera com código de rastreio** enviado em `POST /v1/orders/shipping-tracking-code`.
- Sem chave de idempotência documentada.

## Perguntas para a AppMax (antes de codar)

1. Pix e boleto pela API sem o IP do Appmax JS (Pix gerado pela Serena no WhatsApp, venda manual)?
2. Taxas contratadas (cartão por parcela, Pix, boleto, saque, antecipação) e prazo de recebimento.
3. Migração dos cartões salvos do Pagar.me para assinaturas AppMax; liberar a permissão `subscription-payment-method`.
4. Chave para `/v1/balances` e `/v1/orders/total-liquid`; relatório/extrato por API.
5. Idempotência; status de produção do `/v1/orders/unified-order`.
6. Vencimento do boleto configurável? Expiração padrão do Pix?

## Decisões do negócio

- Pix e boleto saem mesmo do Inter? O Inter liquida o Pix na hora e quase sem custo; na AppMax o dinheiro fica com eles até o saque.
  O checkout já escolhe o provedor por `checkout_config` (`pix_provider`, `boleto_provider`), então dá para migrar só o cartão primeiro.
- Assinaturas no cartão: (a) migrar para o módulo de assinaturas da AppMax, (b) pedir que cada cliente cadastre o cartão de novo pelo
  portal, ou (c) deixar as atuais no Pagar.me até acabarem e só as novas na AppMax.
- O Pagar.me fica aberto por pelo menos 6 meses depois da virada (estornos e chargebacks de pedidos antigos, saque do saldo).

## Etapas

**Status 04/12/2026:** etapas 1 a 7 e o painel de virada estao prontos e publicados, desligados (ver README.md). Faltam as
credenciais, o teste no sandbox, as decisoes de Pix/assinaturas e as ferramentas da Serena (gerar Pix/boleto pelo chat
continuam no Inter/Pagar.me; dependem da resposta da AppMax sobre o IP).


1. **Base (sandbox).** Credencial OAuth da AppMax no n8n (nunca no código). Workflow `AppMax API` com cache do token e ações
   cliente/pedido/pagamento/consulta/estorno/rastreio. Tabela de pagamentos neutra (gateway + ids) no lugar de `pagarme_orders`, ou
   `appmax_orders` espelhando as mesmas colunas, para os relatórios, lembretes e painéis não quebrarem.
2. **Webhook de eventos.** `/webhook/appmax-eventos` valida o HMAC, deduplica por `event + data.id`, confirma com
   `GET /v1/orders/{id}` e publica o mesmo evento interno de pago que o Inter já publica em `/webhook/pagarme-pago` (a criação do pedido
   na Shopify, confirmação, NF-e e assinatura continuam iguais). Estorno, chargeback e recusa alimentam `estornos_log`, financeiro e
   alertas no Telegram.
3. **Checkout.** Carregar `appmax.min.js` (IP + tokenização), chave `card_provider` em `checkout_config` com fallback para Pagar.me,
   parcelas e juros pela AppMax, polling de status pelo `/pagarme-status` (que passa a rotear ids da AppMax, como já faz com `inter_`).
   Order bump: sem cartão salvo, o bump pós-compra precisa de novo fluxo.
4. **Pix e boleto (se a decisão for sair do Inter).** Novo provedor `appmax` nas tools da Serena (gerar Pix/boleto), página do Pix,
   boleto personalizado (beneficiário deixa de ser o Pagar.me), lembretes e follow-ups que leem `pagarme_orders`.
5. **Estorno.** Um workflow só no `refunds/create` da Shopify (hoje há dois, ver inventário, Dúvida 1), roteando por gateway.
6. **Rastreio.** Ao gerar o código de rastreio, enviar para a AppMax. Sem isso o saque não libera.
7. **Financeiro.** Conta "AppMax" (tipo gateway). Venda, taxa e estorno entram pelo webhook + líquido por pedido; saque vira
   transferência AppMax → banco. Fechamento mensal, comissões e taxa de reconciliação passam a ler a tabela neutra.
8. **Assinaturas.** Conforme a decisão acima.
9. **Virada.** Testes no sandbox com os cartões de teste e CPF de pendência; em produção começar com venda manual e equipe, depois
   ligar `card_provider = appmax` no checkout com o Pagar.me como reserva por alguns dias; acompanhar recusas e aprovação.
10. **Desligar.** Tirar os webhooks do Pagar.me, desativar crons de sync e auditoria, manter só estorno de pedidos antigos.

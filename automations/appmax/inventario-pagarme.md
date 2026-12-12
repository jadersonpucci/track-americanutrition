# Inventário n8n: dependências do Pagar.me (migração para AppMax)

Instância: n8n.americanutrition.com. Levantamento só de leitura em 04/12/2026, com `get_workflow_details` (nenhum workflow foi alterado, publicado, executado ou testado).
Segredos foram omitidos. Quando um nó guarda chave ou token no próprio código, o texto diz "chave em <nó>".
Todos os nós `api.pagar.me` usam autenticação `httpBasicAuth` (a credencial Pagar.me). A resposta do `get_workflow_details` não mostra o id da credencial, então não deu para confirmar que é a `vZTCQBBG2C1GNg7Z`.

## Cobertura (ler antes)

- O `n8n-ativos.tsv` tem 177 linhas porque é só a 1ª página (os 200 mais recentes) do `search_workflows`. A instância tem **389 workflows, 339 ativos**. Ficaram fora do TSV pelo menos 8 workflows ativos que dependem do Pagar.me: `1gTQlcjAjOAXVNBP`, `kH4pJlxpfzhUE22B`, `E5f2vH8eiHs3XuDf`, `i6UaPEwMZxqL30h8`, `qBP6QzeI2KxCdvu5`, `Yk6gzrOIB2ClKHse`, `NhWfSiqEUPQ1Nf9S`, `DxKmnxM6afuay8gE`, além de `AW9QQoFCsunFLsQh` (o servidor do checkout).
- Inspecionei 89 workflows em detalhe (41 na 1ª rodada, 15 na 2ª e 33 na 3ª), escolhidos por nome, descrição e referências cruzadas. Os ativos que não abri estão em "Dúvidas". A lista de ativos com descrição completa está em (notas de trabalho, fora do repo), e as notas por workflow em (notas de trabalho, fora do repo).

---

## A. Chamam a API do Pagar.me diretamente (api.pagar.me/core/v5)

### 1. DHeud8c0Qkb0EDwS · Pagar.me — Criar Pedido (Fluxo A)
- **Gatilho:** `POST /webhook/checkout-criar-pedido` (chamado pelo Checkout Gate, pela Venda Manual e pela Serena Gerar PIX).
- **Endpoints:** `POST /core/v5/orders`
  - PIX com `expires_in` de 24h.
  - Boleto com `due_at` em 3 dias e `customer.address`.
  - Cartão com `card_token`, `auth_and_capture`, `installments` (juros de 4x a 12x por bandeira), `statement_descriptor` AMERICANUTRI, ip/session_id para antifraude.
- **Função:** cria a cobrança do checkout próprio (cartão, PIX e boleto).
- **Integrações:**
  - Antes de criar, consulta `/webhook/pix-provedor`. Se o provedor for Inter, desvia para `/webhook/checkout-pix-inter-criar` ou `/webhook/checkout-boleto-inter-criar`.
  - Também chama `/webhook/checar-estoque` e `/webhook/shopify-admin`.
  - Para boleto, devolve a URL `/webhook/boleto?l=...` (AN - Boleto Personalizado).
- **Dados:**
  - `metadata` da order: shipping, freight, shopify_items, customer_name/email, juros_cents, installments, card_brand, ref, pessoa_juridica, price_alert. A Confirmação depende desse formato.
  - O antifraude grava `pagamento_tentativas`, `turnstile_log`, `ip_blocklist` e `antifraude_config`, e conta as recusas em `pagarme_orders`.
  - Token do Telegram no código.

### 2. ptFsaSZoYY7dMwD7 · Pagar.me — Consultar Status
- **Gatilho:** `GET /webhook/pagarme-status?order_id=` (polling do checkout).
- **Endpoints:** `GET /core/v5/orders/{order_id}`.
- **Função:** informa se a order foi paga e devolve o `order_number` da Shopify (casando e-mail e valor).
- **Integrações:** ids `inter_` vão para `/webhook/pix-inter-status`, ids `interb_` para `/webhook/boleto-inter-status`.

### 3. JYZw8b5uWvskhl28 · AN - Pagar.me Estorno
- **Gatilho:** `POST /webhook/pagarme-estorno` com `{t, order_id|charge_id, amount_centavos, motivo, pedido, cliente}`. O token fica no nó Validar.
- **Endpoints:**
  - `GET /core/v5/orders/{or_}` ou `GET /core/v5/charges/{ch_}`
  - `DELETE /core/v5/charges/{ch_}` com `{amount}` (estorno parcial ou total)
- **Função:** API interna de estorno de cartão.
- **Chamado por:** Estorno Automático (iRJF). A Serena Tool Assinatura só cita este webhook no texto do Telegram.
- **Avisos:** Telegram, tópico 98 (token em "Avisar Telegram").

### 4. i6UaPEwMZxqL30h8 · AN Estorno Shopify -> Pagar.me (fora do TSV)
- **Gatilho:** `POST /webhook/shopify-refund` (webhook refunds/create da Shopify).
- **Endpoints:**
  - `GET /core/v5/orders/{or_}`, usando o note_attribute `pagarme_order`
  - ou `GET /core/v5/orders?created_since&created_until&size=60`, casando e-mail e valor
  - `DELETE /core/v5/charges/{ch_}`
- **Função:** estorno automático do cartão. Boleto vira aviso manual.
- **Dados:** idempotência em staticData. Avisos no Telegram, tópico 13.
- **DESLIGADO em 05/12/2026** (pedido do Jaderson). Duplicava o iRJF: no AN-16610 os dois rodaram, este estornou primeiro e o
  iRJF gravou `erro` no `estornos_log`. Fica só o iRJF, que estorna cartão e Pix e grava `estornos_log`. Diferença: quando o
  iRJF não acha o pagamento de origem, o caso fica `manual` (este ainda tentava casar por e-mail e valor).

### 5. 1gTQlcjAjOAXVNBP · AN - Pagar.me Sync (Supabase) (fora do TSV)
- **Gatilho:** cron de 15 min (janela de 6h, mais um passe de 15 dias uma vez por hora) e `POST /webhook/pagarme-sync {since,until}`.
- **Endpoints:** `GET /core/v5/orders?created_since&created_until&size=100&page=N`.
- **Função:** espelha as orders na tabela **`pagarme_orders`**. A chave Supabase fica no nó Upsert Supabase.
- **Colunas:**
  - pagarme_order_id (PK), order_code, pagarme_charge_id, pagarme_transaction_id, payment_method, status
  - amount_total, paid_amount, paid_at
  - pix_qr_code(_url), pix_expires_at, end_to_end_id
  - boleto_url, boleto_line, boleto_barcode, boleto_due_at
  - card_brand, card_last_digits, installments, acquirer_tid, acquirer_nsu, authorization_code
  - customer_*, itens, metadata
- **Quem lê:** antifraude do Fluxo A, Pagar.me → Nibo e, provavelmente, `fin_sync_staging`.

### 6. kH4pJlxpfzhUE22B · Auditoria Pagar.me x Shopify (fora do TSV)
- **Gatilho:** cron diário às 9h e `POST /webhook/auditoria-pagarme {since,until}`.
- **Endpoints:** `GET /core/v5/orders?status=paid&created_since&created_until` (paginado).
- **Função:** encontra pagamentos sem pedido na Shopify. Casa pelo note_attribute `pagarme_order` ou por e-mail e valor, e ignora `metadata.platform_integration=Shopify-V3` e code `pl_`.
- **Integrações:** `/webhook/shopify-admin`. Avisos no Telegram, tópico 13.

### 7. E5f2vH8eiHs3XuDf · Pagarme Taxa Reconciliacao (fora do TSV)
- **Gatilho:** cron de 1h.
- **Endpoints:**
  - `GET /core/v5/orders/{or_}`
  - `GET /core/v5/payables?charge_id={ch_}&size=100`
- **Função:** soma `fee` e `anticipation_fee` e grava a taxa real da venda.
- **Dados:** lê `vendas.pagarme_transaction_id` (que guarda o or_) e faz update de `vendas.taxa_pagamento`. A chave Supabase fica no código.

### 8. IWx3rt35j6slic77 · AN - Pagar.me → Nibo
- **Gatilhos:**
  - `POST /webhook/pagarme-api`: proxy genérico `GET /core/v5/{path}`, exige `pix_admin_token`
  - `GET /webhook/pagarme-nibo-setup`
  - `GET /webhook/pagarme-nibo-sync`, também em cron de 30 min
  - `GET /webhook/pagarme-nibo-conferir`, também em cron diário às 9h05
  - `GET /webhook/pagarme-nibo` (painel)
- **Endpoints:**
  - `GET /core/v5/payables` (por período)
  - `GET /core/v5/recipients?size=20`
  - `GET /core/v5/recipients/{re_}/balance` (saldo disponível e valor transferido, usado para detectar saques)
- **Função:** lança no Nibo, na conta "Pagar.me", os recebimentos brutos, as taxas, os estornos e os saques. Faz uma conferência diária pelo Telegram.
- **Dados:**
  - Tabela `pagarme_nibo_lancamentos` (chave, tipo, charge_id, referencia, valor, taxas, liquido, data, descricao, detalhes, status).
  - Join com `pagarme_orders.pagarme_charge_id`.
  - Config `pgm_recipient_id`.
  - Chama `/webhook/nibo-api`.

### 9. bhm7az355bAhIoUf · AN - Assinaturas Cron Cobranca
- **Gatilho:** cron diário às 9h.
- **Endpoints:** `POST /core/v5/orders` com `customer_id`, `credit_card.card_id` (cartão salvo), `billing_address` e AMERICANUTRI. Usa `metadata.source=assinatura`, `subscription_id`, `ciclo_ref`, `tipo=assinatura_renovacao(_premio)` e `code ASSIN-...`.
- **Função:** renovação da Compra Programada no cartão (recorrência própria, não usa as subscriptions do Pagar.me).
- **Dados:**
  - Lê `assinaturas.pagarme_customer_id` e `pagarme_card_id`.
  - Grava `assinatura_cobrancas.pagarme_order_id` e `erro`.
  - Faz o dunning (status inadimplente ou pausada).
  - O pedido da Shopify nasce pelo webhook `order.paid` na Confirmação, que põe a tag ASSINATURA.

### 10. ZkCJD7EQcD77KBHm · AN - Assinatura Criar (Checkout)
- **Gatilho:** `POST /webhook/assinatura-criar` (via Checkout Gate quando `assinatura=true`).
- **Endpoints:** `POST /core/v5/orders`
  - Cartão com `card_token`. A resposta traz `customer.id` e `card.id`.
  - PIX de 24h como fallback. O PIX tenta primeiro o Inter, via `/webhook/checkout-pix-inter-criar`.
- **Função:** primeira compra da assinatura e cadastro do cartão.
- **Dados:**
  - Grava `assinaturas`: pagarme_customer_id, pagarme_card_id, card_brand, card_last4, card_fingerprint.
  - Grava também `assinatura_elegibilidade` (que tem card_fingerprint) e `assinatura_cobrancas`.
  - Envia evento ao Klaviyo, WhatsApp pelo Samuel e `/webhook/respond-set-link`.
  - O nó "Chaves" está com o placeholder COLE_AQUI, e a versão ativa tem a chave no código.

### 11. JxJZZhSVAR2UeEM0 · AN - Portal Assinatura API (cliente)
- **Gatilho:** `POST /webhook/minha-assinatura-api` (página minha-assinatura).
- **Endpoints:**
  - `POST /core/v5/customers/{cus_}/cards` com `{token}`, para trocar o cartão
  - `POST /core/v5/orders` (PIX, `expires_in` 777600, `tipo=assinatura_renovacao_pix`), para antecipar a renovação
- **Função:** autoatendimento da assinatura.
- **Dados:**
  - Update de `assinaturas.pagarme_card_id`, card_brand, card_last4 e card_fingerprint.
  - Grava `assinatura_cobrancas.pix_order_id`, `pix_qr` e `pix_link`.
  - WhatsApp via `/webhook/wpp-avulso`.
  - Chave no nó "Chaves (não apagar)".

### 12. VxyloA6hZtppGEja · AN - Assinaturas Cron PIX
- **Gatilho:** cron diário às 10h e `POST /webhook/assinatura-pix-avulso`.
- **Endpoints:** `POST /core/v5/orders` com `customer_id`, PIX `expires_in` 777600, `tipo=assinatura_renovacao_pix(_premio)`, `subscription_id` e `ciclo_ref`. Este é o fallback: primeiro tenta o Inter (`/checkout-pix-inter-criar`, `/pix-auto-cobr-criar`, `/pix-auto-migrar`).
- **Função:** renovação por PIX da Compra Programada, com lembretes e pausa.
- **Dados:**
  - Grava `assinatura_cobrancas.pix_order_id`, `pix_qr` e `pix_link`.
  - Grava `serena_pix_links` (pagarme_order_id, pagarme_charge_id).
  - Página `/webhook/pix?t=`.

### 13. NhWfSiqEUPQ1Nf9S · AN Checkout Bump v2.1 (fora do TSV)
- **Gatilho:** `POST /webhook/checkout-bump` com `{order_id or_, action offer|charge|check|set_catalog|get_catalog}`. O front do checkout chama esse webhook.
- **Endpoints:**
  - `GET /core/v5/orders/{or_}`
  - `POST /core/v5/orders`. Reaproveita o `customer_id` e o **`card_id` do cartão usado na compra principal** (one-click), ou PIX de 1800s.
  - A metadata é copiada da order principal, com `bump_of=or_pai` e `source=checkout-bump`.
- **Função:** order bump de 1 clique depois do pagamento.
- **Dados:** staticData (bumps, catálogo). A admin_key fica no código. O pedido da Shopify nasce pela Confirmação, com o note_attribute "Order Bump de".

### 14. gBgvM4y3bYzbnrE5 · [Serena Tool] Gerar Boleto
- **Gatilho:** `POST /webhook/serena-gerar-boleto` (ferramenta da Serena, via `/webhook/serena-router`).
- **Endpoints:** `POST /core/v5/orders` (boleto com vencimento em 3 dias). A metadata leva `shopify_draft_id`, `shopify_draft_numero` e `origem=serena_whatsapp`.
- **Função:** gera boleto no WhatsApp. Antes de gerar, cria uma Draft Order por GraphQL na loja `39c4f8-2.myshopify.com`.
- **Integrações:**
  - Se `checkout_config.boleto_provider=inter`, usa `/webhook/checkout-boleto-inter-criar`.
  - Usa `/webhook/boleto?l=` e `/webhook/encurtar-url`.
  - O pagamento é confirmado pelo `Yk6gzrOIB2ClKHse`.

### 15. SkETGTmcqtlTR0Lp · [Serena Tool] Gerar PIX
- **Gatilho:** `POST /webhook/serena-gerar-pix`.
- **Endpoints:** `POST /core/v5/orders` (PIX de 1800s com metadata do draft). Só é usado quando `serena_config.serena_pix_provider=pagarme`.
- **Função:** PIX no WhatsApp. O padrão atual é o Inter, que entra via `/webhook/checkout-criar-pedido` com pix_provider=inter.
- **Dados:** grava `serena_pix_links` (pagarme_order_id, pagarme_charge_id, qr_code). Página `/webhook/pix?t=`. Aviso no Telegram, tópico 98.

## B. Recebem eventos (webhooks) do Pagar.me

### 16. dtDYBZJuAbFZV3cB · Pagar.me — Confirmação Pago → Shopify
- **Gatilho:** `POST /webhook/pagarme-pago`. Recebe o evento **order.paid** do Pagar.me e também o evento sintético enviado pelos fluxos do Inter, com id `inter_`/`interb_`.
- **Função:** cria o pedido na Shopify (`POST orders.json`, `financial_status=paid`, transação com gateway "Pagar.me" ou "Banco Inter"). É o coração do pós-venda.
- **Ignora:** `metadata.platform_integration=Shopify-V3` e drafts da Serena (`metadata.shopify_draft_id`).
- **Dados gravados na Shopify:**
  - note_attributes: CPF, WhatsApp opt-in (+ data), Pagamento, Parcelas, Cupom usado, aff_ref, **pagarme_order** (or_...), Gateway, Pix E2E, Order Bump de, bg_ref, IE
  - metafields: `an_fiscal.cpf_cnpj` e `an_fiscal.ie`
  - tags: canal, ASSINATURA, Order Bump, tag_extra da venda manual
- **Dados no banco:** update de `vendas_manuais.status='pago'`, pelo `metadata.shipping.vm_token`.
- **Chama:**
  - `/webhook/shopify-pedido-pago-respondio`, `/pedido-pago`, `/convite-grupo-agendar`, `/shopify-phone-sync`
  - `/registrar-comissao`, `/capi-purchase`, `/carrinho-calcular`
  - **`/assinatura-pix-confirmar`**, repassando a order do Pagar.me
- **Também:** faz uma checagem de divergência de valor entre Shopify e Pagar.me.

### 17. Yk6gzrOIB2ClKHse · [Serena Tool] Confirmar Pagamento (fora do TSV)
- **Gatilho:** `POST /webhook/pagarme-boleto-pago`. Recebe o evento **charge.paid**.
- **Função:** filtra `metadata.origem=serena_whatsapp` e completa a Draft Order (`PUT draft_orders/{id}/complete`, loja 39c4f8-2, credencial shopifyAccessTokenApi).
- **Avisos:** Telegram, tópico 98 (token do bot em "Avisar Telegram").

### 18. qBP6QzeI2KxCdvu5 · Pagar.me → Telegram Alertas Internos (fora do TSV)
- **Gatilhos:**
  - `POST /webhook/pagarme-chargeback`: charge.chargedback, charge.refunded, charge.refund_failed
  - `POST /webhook/pagarme-alertas`: charge.payment_failed, charge.antifraud_reproved, order.canceled, order.payment_failed
  - Os crons das 8h (diário e dia 1) são resumos da Shopify e dos carrinhos, sem Pagar.me.
- **Função:** alertas de chargeback, estorno, recusa e antifraude no Telegram. Não chama a API.

### 19. 82sA0cxUG3JrTtb5 · AN - Assinatura PIX Confirmar
- **Gatilho:** `POST /webhook/assinatura-pix-confirmar`, chamado pela Confirmação com o objeto order do Pagar.me.
- **Função:**
  - Com `source=assinatura_pix`, cria a assinatura (`pagarme_customer_id = order.customer.id`, método pix).
  - Com `tipo=*renovacao_pix*`, marca o ciclo como pago e avança.
- **Dados:** `assinaturas`, `assinatura_cobrancas.pagarme_order_id`, `assinatura_elegibilidade`. Envia ao Klaviyo, WhatsApp, `/pix-auto-migrar` e `/respond-set-link`.
- **Atenção:** a versão ativa é diferente do rascunho e tem a chave no código.

## C. Dependem de wrappers internos ou de ids e formato do Pagar.me (sem chamar a API)

| id | nome | gatilho | dependência |
|---|---|---|---|
| htUp2uQx0LpaCwCk | AN Checkout Gate (idempotência) | `POST /webhook/checkout-gate` (front do checkout) | Repassa para `/checkout-criar-pedido` ou `/assinatura-criar`. Grava `trafego_atribuicao.order_id` (or_ / inter_) e deduplica em staticData. |
| AW9QQoFCsunFLsQh | Deploy / Servir Checkout | `GET /webhook/checkout`, `POST /webhook/checkout-deploy` (x-deploy-key em "Gravar HTML") | Serve o HTML do checkout (staticData). O HTML tokeniza o cartão em `api.pagar.me/core/v5/tokens?appId=<chave pública>` e chama os webhooks Pagar.me. Precisa ser reescrito. |
| z18gprrjyTy8noJC | AN - PIX Banco Inter (Provedor) | ~30 webhooks (`/pix-provedor`, `/checkout-pix-inter-criar`, `/pix-inter-*`, `/checkout-boleto-inter-criar`, `/boleto-inter-*`, `/pix-auto-*`, `/inter-nibo-*`, `/inter-api`) + crons | Monta evento no formato **order.paid** e posta em `/webhook/pagarme-pago`. `/pix-inter-status` é chamado pelo `/pagarme-status`. `checkout_config.pix_provider` / `boleto_provider` = pagarme\|inter, com fallback "volta ao Pagar.me". |
| iRJFQgEn3xPpEkre | AN - Estorno Automático (Shopify) | `POST /webhook/shopify-refund-9Kp2Wx` | Busca `trafego_atribuicao.order_id`. Com `or_`, chama `/webhook/pagarme-estorno` (token no código). Com `inter_`, chama `/inter-api`. Grava `estornos_log`. |
| FI9qw9YKgQ4KugKP | AN - Venda Manual (Gerador PIX + Link) | `GET /webhook/venda-manual`, `POST /webhook/venda-manual-api`, `GET /webhook/pix-venda?t=`, `POST /webhook/venda-manual-aberto` | Usa `/checkout-criar-pedido`. Grava `vendas_manuais.pagarme_order_id`, pix_*, boleto_*. |
| DxKmnxM6afuay8gE | Vendas Liquido Real (fora do TSV) | `POST /webhook/venda-liquido` (Shopify orders/paid) | Grava `vendas.pagarme_transaction_id` a partir do note_attribute `pagarme_order`. A Taxa Reconciliação lê esse campo. |
| xSQfwvXC5sS55o5X | [Tráfego] Conciliador Shopify x Atribuição v2 | cron de 5 min | Casa os note_attributes `or_`/`inter_`/`interb_` com `trafego_atribuicao.shopify_order_id`. |
| zOsI8eaGtYIJQl3T | Financeiro · Sync (Pagar.me + Inter) | cron de 10 min | Só chama `fin_sync_staging()` / `fin_rotina()` no Postgres. A descrição diz que espelha os eventos do Pagar.me (provavelmente a partir de `pagarme_orders` / `pagarme_nibo_lancamentos`). |
| 5Z5MdXAiatwnjc73 | [Serena] Core | `POST /webhook/serena-core` | Indireto: chama `/webhook/serena-router` (ferramentas gerar_pix, gerar_boleto, gerar_checkout) e lê `carrinhos_abandonados` (recusa_cartao, boleto_pendente, boleto_line). |
| BoFxdqRhkm3ZK9iX | AN - Dunning Assinatura | cron de 30 min | Indireto: avisa as cobranças falhas de cartão do cron Pagar.me e manda o cliente para o portal de troca de cartão. |
| YimLSOs5CJqkrPTz | AN - Boleto Personalizado | `GET /webhook/boleto?l=` (página e PDF do boleto, usada pelo checkout, Fluxo A, Serena e Venda Manual) | Lê ao vivo a situação em **`pagarme_orders`** (boleto, documento e valor). O beneficiário impresso é fixo, "Pagar.me Pagamentos S/A" (CNPJ, agência e conta da Pagar.me), quando o boleto não é do Inter. Precisa de novo layout e nova fonte de status para a AppMax. |
| d8xacawAcoWtppWh | [Serena] Página do Pix | `GET /webhook/pix?t=`, `GET /webhook/pix-status?t=` | Lê `serena_pix_links.pagarme_order_id` e `draft_id`. O status depende do fluxo antigo (draft completado pela confirmação `charge.paid`), de `/pix-inter-status` ou de `assinatura_cobrancas.pix_order_id` (renovação PIX do Pagar.me). |
| WRSLtOLFFYsxB3Vy | [Serena WhatsApp] Lembrete de pagamento (2h e 24h) | cron de 15 min, `GET /webhook/lembrete-pagamento` | Consulta **`pagarme_orders`** (status paid/pending por e-mail) para não lembrar quem já pagou. |
| wEMFgRsMoAbZqMoQ | [Carrinho] 2º toque PIX e Cartão | cron de 15 min | Seleciona PIX pendentes em **`pagarme_orders`** (payment_method=pix, status=pending, `metadata.source`/`origem`) e exclui quem já pagou (paid). |
| ZIjjSbycPOtiPTQp | Pedido Pago - Confirmação Imediata | `POST /webhook/pedido-pago` (chamado pela Confirmação) | Lê o note_attribute `pagarme_order` e o compara com `assinatura_cobrancas.pagarme_order_id`/`pix_order_id` para separar 1ª compra de renovação. É uma dependência fraca, de formato de id. |
| u3ncnK8gZ8Lr7qmz | AN - Painel Assinaturas | `GET /webhook/painel-assinaturas?t=` (painel interno) | O histórico mostra `assinatura_cobrancas.pagarme_order_id`. A ação "antecipar" chama `/webhook/minha-assinatura-api`, que cria order PIX no Pagar.me. |
| ZWOcLQn0OangZisZ | AN - Alerta 1ª Renovação PIX (one-shot) | cron diário | Só olha `assinatura_cobrancas.pix_order_id`. Dependência fraca e já desarmada depois do 1º alerta. |
| GkMR4X0cFIs8u694 | [Serena Tool] Gerar Checkout | `POST /webhook/gerar-checkout` | Monta o link do checkout com `ref=serena`. O pagamento acontece no checkout (Fluxo A). Dependência indireta. |
| WfxlFkDA9U9yYeR7 | [Serena Tool] Assinatura | `POST /webhook/serena-assinatura` | Só lê dados do cartão da assinatura e cita `/webhook/pagarme-estorno` no aviso de estorno manual. |
| LYIcMY3mtyhRfG0C | AN - Portal Assinatura UI (cliente) | `GET /webhook/minha-assinatura` | Serve o HTML do portal da assinatura (lido de `web_assets`, path minha-assinatura). Esse front chama `/webhook/minha-assinatura-api` (trocar-cartao com card_token e antecipar PIX, ambos no Pagar.me). O HTML não foi aberto; provavelmente tokeniza o cartão no Pagar.me como o checkout. |

## D. Webhooks internos que os front-ends chamam para chegar ao Pagar.me

- **Checkout HTML** (servido em `/webhook/checkout`; cópia local de 07/11 em `scratchpad/co.html`):
  - `POST /webhook/checkout-gate`, que leva a `/checkout-criar-pedido` ou `/assinatura-criar`
  - `GET /webhook/pagarme-status`
  - `POST /webhook/checkout-bump`
  - `/webhook/assinatura-elegivel`
  - tokenização direta em `https://api.pagar.me/core/v5/tokens?appId=...` (chave pública)
  - A página de boleto `/webhook/boleto?l=` é montada pela linha digitável.
- **Área do cliente e portal da assinatura:** `POST /webhook/minha-assinatura-api` (trocar-cartao e antecipar usam o Pagar.me). A página é servida por `/webhook/minha-assinatura`.
- **Serena (tools):**
  - `POST /webhook/serena-gerar-pix`, `POST /webhook/serena-gerar-boleto`, via `/webhook/serena-router`
  - A confirmação chega em `/webhook/pagarme-boleto-pago`.
  - A Serena Assinatura orienta usar `/webhook/pagarme-estorno`.
- **Painel / admin / operação:**
  - Venda Manual: `/webhook/venda-manual-api` e `/webhook/venda-manual-aberto`, que levam a `/checkout-criar-pedido`
  - Estorno: `/webhook/pagarme-estorno`
  - Financeiro: `/webhook/pagarme-nibo`, `/pagarme-nibo-sync`, `/pagarme-nibo-conferir`, `/pagarme-nibo-setup`, `/pagarme-api`
  - Auditoria e backfill: `/webhook/auditoria-pagarme`, `/webhook/pagarme-sync`
  - Provedor PIX/boleto: `/webhook/pix-provedor?t=`
  - O admin central (`adm_live.html`) também tem uma chamada a `api.pagar.me/core/v5/tokens`.
- **Webhooks que o Pagar.me chama (precisam ser recadastrados na AppMax):**
  - `/webhook/pagarme-pago` (order.paid)
  - `/webhook/pagarme-boleto-pago` (charge.paid)
  - `/webhook/pagarme-chargeback`
  - `/webhook/pagarme-alertas`

## E. Dados com ids ou formato do Pagar.me (impacto da migração)

- **Tabelas:**
  - `pagarme_orders` (espelho completo)
  - `pagarme_nibo_lancamentos`
  - `vendas.pagarme_transaction_id` (guarda or_) e `vendas.taxa_pagamento`
  - `assinaturas.pagarme_customer_id`, `pagarme_card_id`, `card_fingerprint`
  - `assinatura_cobrancas.pagarme_order_id`, `pix_order_id`
  - `assinatura_elegibilidade.card_fingerprint`
  - `serena_pix_links.pagarme_order_id` e `pagarme_charge_id`
  - `vendas_manuais.pagarme_order_id`
  - `trafego_atribuicao.order_id` (or_ / inter_ / interb_)
  - `estornos_log.referencia`
  - `checkout_config` (pix_provider, boleto_provider, pix_admin_token)
  - `pagamento_tentativas` (antifraude, conta recusas em pagarme_orders)
- **Shopify:**
  - note_attribute `pagarme_order` (lido pela Auditoria, pelo Estorno Shopify->Pagar.me, pelo Vendas Líquido e pelo Conciliador)
  - note_attributes "Gateway", "Pagamento", "Parcelas", "Order Bump de"
  - transação com gateway "Pagar.me" (o Estorno i6Ua filtra por `payment_gateway_names` contendo "pagar")
  - tags ASSINATURA e Order Bump
- **Metadata Pagar.me usada como contrato entre fluxos:** shopify_items, shipping, freight, source (assinatura, assinatura_pix, checkout-bump), tipo, subscription_id, ciclo_ref, assinatura_dados, bump_of, shopify_draft_id, origem, platform_integration, gateway, inter_e2e.

## Não dependem

Abertos com `get_workflow_details` e sem nenhuma dependência do Pagar.me (nem API, nem eventos, nem tabelas/colunas pagarme_*, nem ids or_/ch_, nem wrappers internos). Os verificados nas rodadas anteriores estão também em Dúvidas, item 7.

- `8X0BiIbEIqN7NO7X` Salvar Contato + Carrinho (2ª rodada)
- `COYdlYOezv9ARE0x` AN - Assinatura Elegível (pre-check) (2ª rodada)
- `lTFoEnXNyHleQR7z` AN - Assinatura Antecipação (pular ciclo) (2ª rodada)
- `3YtUgRaeZoFLGi8V` Aviso Fidelidade (2ª rodada)
- `L2Qa1CcERVUKqn63` Vendas Safety Net (2ª rodada)
- `81QBV2qtFHl8A4JW` Order Bump Inteligente (`/bump-sugerir`) (2ª rodada)
- `i0HnViaTcB3XEUih` Dashboard Checkout (2ª rodada)
- `hzG2ead98lSapV0Y` AN - Assinaturas Ajuste Dia Fixo (cron diário; só realinha assinaturas.proximo_ciclo)
- `VSrRalderq7PjzI1` AN - Clube Indicou Ganhou (cron 15 min; cupom INDICA- em pedidos Shopify)
- `5Dli6Wo8Qp8ECFtp` AN - Marcar Pedidos Recuperados (cron 15 min; tags Shopify via checkout_eventos/carrinhos)
- `4dLLB1ADZiIm3fQL` AN - Relatorio de Resgates (Telegram) (cron diário; só carrinhos_abandonados)
- `aBqaIv3QVIWwxKPk` AN - Respond Set Link (assinatura) (`POST /webhook/respond-set-link`; link do portal no Respond.io)
- `8XpF8Myvud8mps6p` AN - Tag SERENA nas vendas da Serena (cron 15 min; tags Shopify GraphQL)
- `LIM9ViCJqUABinew` AN Klaviyo Carrinho Abandonado (cron 10 min; evento Klaviyo; usa carrinhos_abandonados.boleto_line e link /webhook/boleto, sem id Pagar.me)
- `qIT7XyHRMc11ublg` AN Links - Click Webhook (`POST /webhook/anlinks-click`; só normaliza clique)
- `IRt0HC1j4C4kH5HL` AN · NF-e Vigia (cron hora + `GET /webhook/nfe-vigia`; nfe_emissoes)
- `Zwlp6umKtJHgrkQn` Afiliados - Alerta Cliente Recorrente (`POST /webhook/aff-cliente-antigo`; Shopify + afiliado_conversoes)
- `s1JHMJosqDcEeWbr` AN · NF-e Focus (emitir e anexar) (cron + webhooks nfe-*; Focus NFe + Shopify)
- `ubfHja1WP0MmFGqr` Afiliados - Clawback Estorno (`POST /webhook/aff-clawback`, Shopify refunds/create; só comissões)
- `shW9e6dppsor8nFE` Afiliados - Resumo Semanal (cron segunda; WhatsApp)
- `PNAFMdGMpTr8GSfU` Afiliados - Registrar Comissão (`POST /webhook/registrar-comissao`, chamado pela Confirmação Pago com o pedido Shopify; RPC registrar_conversao)
- `u09To2vJygtef55o` Afiliados - WhatsApp Sender (`POST /webhook/aff-whats`; Evolution)
- `NTY7l448X6qYpBKt` Checkout — Funil de Eventos (`POST /webhook/checkout-evento`; grava checkout_eventos, sem ids Pagar.me)
- `881vTAxFJx2MWXrt` Checkout — Ping Sessão (`POST /webhook/checkout-ping`; sessoes_checkout)
- `LXCfUsXUhLB5cPB4` Clube — Crédito de Estrelas (cron 15 min; pedidos Shopify pagos)
- `zS7qwCe7nTiO7g8A` Clube — Estorno de Estrelas (cron 15 min; refunds Shopify)
- `iR2HWGlU6U4wDPcd` Clube — Área do Membro (`GET /webhook/clube-area`)
- `4lequzupecvlxZKU` Comissao Reconciliacao (cron 1h; vendas x afiliado_conversoes)
- `MqCaAfZt6PIVat1R` Dispatcher Carrinho Abandonado (cron 1 min; WhatsApp; só usa os campos recusa_cartao/boleto_pendente/boleto_line de carrinhos_abandonados e o link /webhook/boleto, sem id Pagar.me)
- `fWi3Oi8RR6PVB5e0` ERP Financeiro · API Gateway (`POST /webhook/fin-api`; tabelas lancamento/parcela do ERP)
- `Gth1ofxlXw5cCDuA` ERP Financeiro · Front Host (`GET /webhook/fin-app`; serve HTML de app_assets)
- `IgUUOmECBLRdGUo2` Financeiro · Backup diário (cron 03:40; dump das tabelas do Financeiro, sem tabelas pagarme_*)
- `wvlNYYCCBuwjUkjV` Financeiro · Boleto pelo Telegram (sub-workflow; lê boleto a pagar com IA e cria conta a pagar)
- `gi0RF37ZqFjq2em2` Financeiro · Classificar com IA (cron 1h; categorias de lançamentos)
- `7kEbFz6FUD5XeS3D` Financeiro · Extrato Inter (cron 1h; API de extrato do Inter -> extrato_itens)
- `YziaSfJUqWV5VBlM` Financeiro · Inter Extrato · Credenciais (formulário; grava credenciais do Inter em checkout_config)
- `mN94leOIRB3gs4TO` Financeiro · Ler boleto (anexo) v2 (`POST /webhook/financeiro-boleto`; lê boleto a pagar)
- `SFKUuIXrSv1zV0El` Frete Envia Reconciliacao (cron 1h; frete real via Envia/Frenet)
- `g1LkE32TfoOjKAl9` ML - Vendas para Shopify (`POST /webhook/ml-notifications`; Mercado Livre -> pedido Shopify)

## Dúvidas

1. **Estorno duplicado (verificado só em parte).** Os dois workflows estão ativos no n8n: `i6UaPEwMZxqL30h8` (`/shopify-refund`) e `iRJFQgEn3xPpEkre` (`/shopify-refund-9Kp2Wx`).
   - **Registro na Shopify: não deu para confirmar.**
     - O `search_executions` não tem nenhuma execução guardada para nenhum dos dois.
     - A Admin API da loja conectada (`39c4f8-2.myshopify.com`) lista 0 `webhookSubscriptions`, e 0 para REFUNDS_CREATE. A API só mostra os webhooks do próprio app. Os criados em Configurações → Notificações → Webhooks, ou por outro app, não aparecem.
     - Precisa conferir manualmente no admin da Shopify.
   - **Guardas contra estorno duplo:**
     - `i6Ua`: idempotência só no próprio staticData, por refund_id. Antes do `DELETE /charges/{id}`, lê a order no Pagar.me e não estorna se `charge.status` for `refunded` ou `canceled` (manda aviso manual). Não consulta `estornos_log`.
     - `iRJF`: idempotência em `estornos_log` (`shopify_refund_id`, com `on conflict do nothing`). Estorna via `/webhook/pagarme-estorno` (JYZw), que só estorna charge com `status='paid'` e limita o valor ao `paid_amount`. Não conhece o staticData do i6Ua.
     - Nenhum dos dois olha o registro do outro.
   - **Risco:**
     - Estorno **total**: o segundo a rodar encontra a charge já `refunded` e não estorna de novo. Fica protegido, salvo se os dois rodarem ao mesmo tempo, antes de o primeiro DELETE ser processado.
     - Estorno **parcial**: depois do primeiro DELETE parcial, a charge continua `paid`, então os dois estornam e **o cliente pode receber em dobro**.
   - Recomendação: manter só um dos dois cadastrado no refunds/create, de preferência o iRJF, que também cobre PIX do Inter e grava `estornos_log`.
2. **`zOsI8eaGtYIJQl3T`** e **`e9liHxqegSt1yeDI` (Financeiro · API, `fin_api`)**: a lógica está em funções SQL (`fin_sync_staging`, `fin_rotina`, `fin_api`) e não fica visível no n8n. Verificar se leem `pagarme_orders` ou `pagarme_nibo_lancamentos`.
3. **Loja Shopify `39c4f8-2.myshopify.com`** (Serena Boleto e Confirmar Pagamento) é diferente de `imunofosfo.myshopify.com` (Confirmação e Estorno). Confirmar se é a mesma loja (domínio interno) antes de migrar.
4. **`82sA0cxUG3JrTtb5` e `ZkCJD7EQcD77KBHm`:** a versão publicada é diferente do rascunho. O rascunho tem o nó "Chaves" com COLE_AQUI, e a publicada tem a chave no código.
5. **Credencial:** a saída de `get_workflow_details` não mostra o id da credencial. Todos os nós api.pagar.me usam httpBasicAuth genérica. Não deu para confirmar que todos usam a `vZTCQBBG2C1GNg7Z`. Conferir no n8n (Credenciais → uso).
6. **Varredura dos 81 de (notas de trabalho, fora do repo): incompleta.** 3ª rodada abriu 33 dos 66 pendentes (resultado nas seções C e "Não dependem"). **Ainda NÃO abertos (33)**, lista igual a (notas de trabalho, fora do repo): `x8JSSVglhHBSPvkW` Nibo - Lancar Comissao Afiliado; `gruw99xTInY0QYXy` Nibo MCP — Conector financeiro; `1WOEkufRc5tDkyRQ` Painel Extras (Gestão); `LxWandazccxGXNYt` Painel Recompra (Clientes); `PjvVZh9Qu5nHv3Yi` Painel Vendas Dados; `TrDuq9hqQK9Bt1tv` Painel Vendas Web; `WVQT4gvRGKrZ2PTb` Redirect Carrinho Abandonado; `v3Sc8sNsXDv5fIii` Relatório Internacional · USA; `eFZFxn6jt8VWQ7FV` Relatório Mensal · Fechamento; `s1dSpp6OjwiaMl4R` Shopify orders/paid -> Respond.io (perfil completo v3); `rIOXH8eJm1Yb2t21` Shopify — Validar Cupom; `blyVDKn7gdX3jfxA` Venda Editar Manual; `vQwxILm2Ech0WBJ4` [Ads Meta] Auditoria de Conversoes; `JCUNAiZTB65Mx9eH` [Brindes] Brinde pendente -> pedido de bonificacao; `9FO5sxD9qR2LgUYt` [Carrinho] Alerta Telegram; `ZVbEox3td4zeJmyx` [Email] Eventos SES; `LKMxgsM9gd5MZGX2` [Email] Marcar vendas na Shopify; `M3em7RCOHKjzJffe` [Email] Sincronizar Shopify e agendar fluxos; `yvhZL3Onb8s3l9hC` [Financeiro] Estorno Pix -> comprovante no pedido; `0QcbRYOFIVnAvfyC` [Financeiro] Pix na chave -> aviso + pedido; `OHHd28pz032E48oY` [Financeiro] Pix pago sem pedido; `TvldjPWt0CFUOf0C` [Financeiro] Venda Manual · Pix na chave (API); `zSGSc4T1P8rhWS24` [Pixel Meta] CAPI + Painel; `vzmhY9lCvOnBXlA0` [Rastreio] Comprovante Correios (Frenet); `Py5EArJafr069iTL` [Serena Tool] Adicionar ao Pedido; `pENiiK4JvuowUEqn` [Serena Tool] Escalar Humano; `S9dhrGnafRbKMgOI` [Serena WhatsApp] Follow-up de Link aberto sem pagamento; `oL5sdxV2bQWGzUeC` [Serena WhatsApp] Follow-up de Link nao aberto; `mvJEsISnaksvHNrZ` [Serena] CAPI Purchase Sync; `q5k2YZtlOwnzIRTI` [Serena] Painel Origem e Vendas; `zwchhPYGzK73hFPd` [Serena] Relatorio Diario de Vendas; `MjBIRQnqPNGpnhJZ` [Terapeutas] Cadastro de parceiros; `WXncUehLXyuIMoSm` [Transacional] Dispatcher Samuel v3 (pago + enviado + entregue + pos-entrega)
7. **Verificados, sem Pagar.me:** `BTJBa03LiBillfHy`, `YDUxkTRfg6uTucHB`, `tMZybjkR7osgMTJF`, `PQpcMivb7NabvzrO`, `k0rSmjNa6o7QI4NO` (Área Cliente API), `7FkSltbs9XDtZMpd` (Painel Diretoria), `LwNHA9VIDMheWbQ8`, `GwreSR7VN3bfSqaO`, `9KXACZ6PK3Vr7kHZ`, `zeJ8nScEpt7TckFb`.

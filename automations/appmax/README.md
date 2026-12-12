# AppMax (cartão, Pix e boleto) — pronto para virar com as chaves

Preparado em 04/12/2026, em paralelo à operação. **Tudo nasce desligado**: com `card_provider = pagarme`, `pix_provider = inter`
e `boleto_provider = inter` (checkout_config) nada muda para o cliente. Plano e decisões: `PLANO.md`. O que dependia do
Pagar.me: `inventario-pagarme.md`.

## Como funciona

A AppMax entra como mais um **provedor**, no mesmo padrão do Pix do Inter:

```
checkout → /checkout-gate → /checkout-criar-pedido (Fluxo A)
   AN-PRECO-GUARD → Roteador PIX (Inter?) → Roteador AppMax → (sem resposta) Pagar.me
                                               │
                                               └─ provedor do método = 'appmax' → POST /webhook/checkout-appmax-criar
```

- **Falha técnica** (AppMax fora, credencial, sem token do navegador): a venda segue no caminho de hoje (Pagar.me).
- **Cartão recusado** pela AppMax: responde a recusa; não tenta outro gateway (evita cobrar duas vezes/teste de cartão).
- order_id devolvido ao checkout: `amx_<id>`. O `/pagarme-status` roteia `amx_` para `/webhook/appmax-status`.
- **Pago** (evento da AppMax, polling do checkout ou cron de 10 min): trava `confirmado_shopify_em` e manda o mesmo
  `order.paid` que o Inter manda para `/webhook/pagarme-pago` (cria o pedido na Shopify, NF-e, WhatsApp, comissão).
  `metadata.gateway = 'AppMax'`. **Em sandbox o pedido não é criado na Shopify**: o payload fica em `appmax_pedidos.resposta`.
- Cartão `autorizado` (passou no banco, antifraude em análise) mostra sucesso ao cliente; o pedido na Shopify só nasce com
  `aprovado`. Recusa posterior do antifraude vira alerta no Telegram para a equipe falar com o cliente.
- **Estorno**: reembolso na Shopify → "AN - Estorno Automático (Shopify)" detecta pedido AppMax (nó "Origem AppMax?") e chama
  `/webhook/appmax-estorno` (total ou parcial). Boleto da AppMax só estorna pelo painel deles (aviso no Telegram).
- **Rastreio** (cron 30 min): manda o código do fulfillment da Shopify para a AppMax (`shipping-tracking-code`). Sem isso a
  AppMax não libera o saque de produto físico.
- **Financeiro**: conta "AppMax" (gateway). Venda bruta entra como receber pago na conta AppMax; taxa estimada pelas taxas
  do painel (`appmax_taxa_*`); estorno/chargeback viram saída (Chargebacks e estornos). Saque = transferência AppMax → banco
  (manual, a AppMax não tem extrato por API).
- **Checkout (navegador)**: pergunta `/webhook/appmax-checkout-cfg`; só com cartão em AppMax carrega o Appmax JS (coleta IP
  e tokeniza num form escondido) e manda `appmax_card_token` junto do token do Pagar.me. Assinatura continua no Pagar.me.

## Workflows (n8n)

| Workflow | ID | Papel |
|---|---|---|
| AppMax · Chamada API | `iQQ9hZ6hh2bi6iS4` | único que fala com a API (OAuth2: credenciais "AppMax Sandbox" / "AppMax Producao") |
| AppMax · Atualizar pedido | `VBIQW0UauXebjyrY` | consulta o pedido, atualiza status, cria pedido Shopify, financeiro, alertas |
| AN - AppMax (Provedor) | `a91hRDMM9Ka7TE4T` | `/checkout-appmax-criar`, `/appmax-status`, `/appmax-eventos`, `/appmax-estorno`, `/appmax-checkout-cfg`, crons |
| AN - AppMax (Painel) | `23k6WPmDmxsDuz6R` | `/webhook/appmax-painel` (token = o do painel de provedor do Pix) |

Alterados (com a AppMax desligada se comportam igual a antes): Fluxo A `DHeud8c0Qkb0EDwS` (nó "Roteador AppMax" e
`pcfg` no "Buscar Catalogo"), `/pagarme-status` `ptFsaSZoYY7dMwD7` (prefixo `amx_`), Estorno Automático
`iRJFQgEn3xPpEkre` (desvio AppMax antes do "Processar Estorno"), Conciliador `xSQfwvXC5sS55o5X` (`amx_`), checkout
(HTML, trechos em `web/checkout-appmax.js`). Código dos nós: `nodes/`; `build.py` gera os `*.workflow.js`.

## Virada (quando chegarem as chaves)

1. Painel da AppMax (sandbox) → menu API → Credenciais → gerar. Anotar Client ID, Client Secret (aparece uma vez) e External ID.
2. n8n → Credentials → New → **OAuth2 API**, nome exato **AppMax Sandbox**: Grant Type *Client Credentials*, Access Token URL
   `https://auth.sandboxappmax.com.br/oauth2/token`, Client ID/Secret, Authentication *Send credentials in body*. Depois é
   só avisar: a credencial é ligada ao nó "AppMax Sandbox" do workflow de chamada.
3. Painel `/webhook/appmax-painel`: salvar External ID sandbox, **Testar conexão**.
4. Painel da AppMax → API → Webhooks: URL `https://n8n.americanutrition.com/webhook/appmax-eventos`, todos os eventos de
   pedido, com secret (32 a 64 caracteres); salvar o mesmo secret no painel.
5. Testar no sandbox (Pix/boleto aprovam sozinhos em ~5 s; cartão `4000000000000010` aprova, `4000000000000002` recusa).
6. Produção: repetir 1 a 4 com a credencial **AppMax Producao** (`https://auth.appmax.com.br/oauth2/token`), trocar o
   ambiente para Produção, testar conexão, preencher as taxas e ligar Cartão/Pix/Boleto em AppMax um de cada vez.

## Voltar atrás

Painel → **Voltar tudo** (cartão Pagar.me, Pix e boleto Inter). Vale na hora para novas vendas; pedidos AppMax já criados
continuam sendo acompanhados (status, estorno, rastreio). O checkout tem backup automático da versão anterior
(`/checkout-deploy` `{"action":"rollback"}`).

## Removida por enquanto (06/12/2026)

Decisão do Jaderson: não vamos usar a AppMax por enquanto. Ela nunca chegou a vender (nenhum pedido em `appmax_pedidos`;
`card_provider = pagarme`, `pix_provider = inter`, `boleto_provider = inter`). Despublicados: `AN - AppMax (Provedor)`
`a91hRDMM9Ka7TE4T` (webhooks e crons), `AN - AppMax (Painel)` `23k6WPmDmxsDuz6R`, `AppMax · Atualizar pedido`
`VBIQW0UauXebjyrY` e `AppMax · Chamada API` `iQQ9hZ6hh2bi6iS4`. O checkout chama `/appmax-checkout-cfg` ao abrir; com o
webhook fora, a chamada falha em silêncio e o Appmax JS não carrega (conferido no navegador: checkout normal, sem erro).
Os desvios nos fluxos do Pagar.me (Roteador AppMax, prefixo `amx_`) ficam inertes. Para voltar: republicar os quatro e
seguir "Virada" acima.

## Conta AppMax tirada do financeiro (06/12/2026)

Pedido do Jaderson: tirar a AppMax das contas do sistema financeiro. A AppMax nunca entrou em produção (`appmax_env = sandbox`,
cartão no Pagar.me, Pix e boleto no Inter) e a conta "AppMax" (`contas.id = 5a6df28b-04d9-4df9-a64e-02e0e5409253`, tipo
gateway) estava vazia: 0 lançamentos e 0 baixas.

- A conta ficou `arquivada = true` e `deletado_em` preenchido (sai da lista; nada foi apagado de verdade).
- `checkout_config.appmax_fin_conta` ficou vazio: os nós `atualizar-criar-pedido.js`, `atualizar-decidir.js` e
  `eventos-proximo.js` só lançam no financeiro com essa chave preenchida, então se a AppMax for ligada um dia não cai nada
  numa conta apagada. Cliente e fornecedor "AppMax" do financeiro continuam cadastrados.
- Desfazer: `update contas set arquivada = false, deletado_em = null where id = '5a6df28b-04d9-4df9-a64e-02e0e5409253';`
  e `update checkout_config set valor = '5a6df28b-04d9-4df9-a64e-02e0e5409253' where chave = 'appmax_fin_conta';`

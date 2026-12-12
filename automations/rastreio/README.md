# Rastreio (track.americanutrition.com)

- Página: `index.html` no branch `main` (Vercel, projetos `track-americanutrition` e `americanutrition-track`).
- Motor: n8n `America Nutrition - Rastreio Personalizado v3` (`Pobps91zvSWe9wCA`), `POST /webhook/rastreio/buscar`
  `{modo:'codigo', codigo}` ou `{modo:'pedido', pedido, validacao}`. Fontes: Envia (todas as transportadoras) e a
  API dos Correios na RapidAPI (só códigos no formato AB123456789CD).

## Extravio pela transportadora (18/10/2026)

**O problema.** A J&T marca o extravio no próprio site, mas pela Envia chega só um scan `110` com
`event: "Information"` e sem texto. A página mostrava "information". Caso real: um lote de 24 pacotes saiu de
São Vicente para Guarulhos em 06/10 às 16:33 e levou o 110 em 17/10 às 14:06:10, todos no mesmo segundo
(AN-15790 a AN-15839, 26 pedidos).

**O 110 da J&T** é "problema" em geral: endereço, recusa e avaria também. Por isso só conta como extravio quando
é o último scan, vem sem descrição e chega depois de 5 ou mais dias parado. Também conta o texto "extraviado"
no evento mais recente (Correios, Loggi).

**Nó `Detectar Extravio`** (`nodes/detectar-extravio.js`, entre `Ajustar Previsao +2d` e `Responder Sucesso`):
- marca `rastreio.extraviado = true` e `rastreio.extravio = {data, fonte, reenvio_codigo, reenvio_url}`;
- devolve `status_chave: 'exception'`, para a página antiga continuar funcionando;
- `status_atual` vira "Pacote extraviado pela transportadora", e `detalhe_atual` leva a mensagem combinada: o
  pedido saiu daqui normalmente, quem extraviou foi a transportadora, e a America Nutrition reenvia sem custo;
- tira a previsão de entrega antiga;
- na linha do tempo, o evento 110 vira "Extraviado pela transportadora";
- **reenvio:** outro rastreio no mesmo pedido da Shopify (o reenvio entra como segundo fulfillment). O motor só
  enxerga os 250 pedidos enviados mais recentes; para os mais antigos vale a tabela abaixo;
- 110 que não é extravio deixa de aparecer como "information" e vira "Ocorrência registrada pela transportadora".

**Tabela `rastreio_extravios`** (`codigo` pk, `extraviado`, `novo_codigo`, `nota`): manda sobre a detecção.
`extraviado=false` desmarca um falso positivo, `extraviado=true` marca à mão um extravio que a transportadora
não sinalizou, e `novo_codigo` aponta o reenvio. O lote de 17/10 foi cadastrado: 24 códigos, todos com o
reenvio (16 pela J&T e 8 pelos Correios, postados em 14 e 15/10).

**Página** (`site-index-extravio.patch`, contra o `index.html` do `main`):
- título "Extraviado pela J&T", a mensagem acima e a frase do reenvio sem custo em destaque;
- botão "Acompanhar o reenvio" quando há código novo;
- etiqueta "Reenvio sem custo" e, no cartão, "Já reenviado" ou "Reenvio sem custo" no lugar da previsão.

Publicado no `main` em 18/10 (commit `f4b7bbd`). Sem ele, a página mostrava a mesma mensagem no estado
"Precisa de atenção".

**Serena:** a ferramenta `consultar_status_pedido` repassa a situação e a mensagem. A base
(`serena_config.base_treinamento`, "Regras importantes do rastreio") ganhou a regra: explicar que o extravio
foi da transportadora, que o reenvio é sempre sem custo, passar o rastreio novo quando houver, e acionar
`escalar_humano` quando ainda não houver reenvio.

**Aviso aos clientes do lote (18/10).** Todos os 26 pedidos já tinham sido reenviados. Atenção ao conferir: parte
dos reenvios saiu pelos Correios, então procurar só códigos `888…` da J&T deixa esses de fora. Os 8 pacotes
reenviados pelos Correios (AN-15790, AN-15791, AN-15792, AN-15797, AN-15812 com AN-15831, AN-15814, AN-15832)
receberam da Serena, pelo WhatsApp, a explicação do extravio e o código novo, registrada na conversa. O AN-15816
(Laercio) ficou de fora porque o reenvio já tinha sido entregue em 15/10.

## Retirada nos Correios (26/10/2026)

**O problema.** Quando os Correios não entregam (área sem entrega, restrição, ninguém em casa), o último evento vira
"Objeto aguardando retirada no endereço indicado". A API dos Correios na RapidAPI manda o endereço da unidade em
`eventos[0].unidade.endereco` (logradouro, número, bairro, cidade, UF) e `rota: "RETIRADA"`, mas o `Normalizar
Resposta` só guardava a cidade. Caso real: AN-16159, `AE059939994BR`, Avenida Sete de Setembro, 486, Centro,
Diadema/SP.

**Nó `Detectar Retirada`** (`nodes/detectar-retirada.js`, entre `Detectar Extravio` e `Responder Sucesso`):
- `rastreio.retirada = {aguardando, endereco, logradouro, numero, bairro, cidade, uf, cep, unidade, motivo, desde,
  prazo_ate, prazo_estimado, maps_url, documentos}`;
- `status_atual` vira "Aguardando retirada nos Correios" e `detalhe_atual` traz o endereço, o que levar e o prazo
  (a página e a Serena já mostram esse campo);
- prazo: `dataLimiteRetirada` quando a API manda; senão 7 dias corridos a partir do evento (`prazo_estimado: true`);
- na linha do tempo, o evento de retirada ganha "Endereço para retirada: ...".

**Página (13/11/2026):** a página não lia `rastreio.retirada` e seguia mostrando "Tá chegando" com a previsão antiga
(caso AN-16285, `AP678058035BR`, agência de São Pedro do Iguaçu/PR). `site-index-retirada.patch` (contra o `index.html`
do `main`) cria o estado "Pronto pra retirar": endereço da agência, o que levar, prazo ("Retire até 18 de nov"), botão
"Ver a agência no mapa", selo "Retirada nos Correios" e etapa 4 de 5 "Aguardando retirada". Testado com o motor real
(sem erro de JS). Publicar no `main` só com autorização.

**Aviso pelo WhatsApp:** `[Serena] Aviso de Retirada` (`automations/serena-whatsapp/retirada-aviso.workflow.js`).

## Comprovante de entrega na página (26/10/2026)

O comprovante da J&T aparecia como miniatura de 88px cortada. Pedido do Jaderson: deixar legível e mostrar todas
as fotos. A mudança está no `index.html` da branch `main` (Vercel, commit 299aa4e):

- A primeira foto aparece inteira e grande no card (`object-fit: contain`, fundo branco), com "Toque para ampliar".
- Com mais de uma foto, aparecem miniaturas e um contador. A tela cheia tem setas, swipe e teclado (← → Esc).
- A imagem da tela cheia é posicionada com `position: absolute` e não como item de flex, para não encolher no Safari.

As fotos vêm de `rastreio.comprovante`, montado no nó "Ajustar Previsao +2d": `url` sai de `podFile` e
`evidencias` sai de `podEvidences` do Envia (até 6). Para a J&T, o Envia hoje manda só **um** arquivo, a imagem
com a assinatura e os dados do recebedor, e `podEvidences` vem vazio. As outras fotos da J&T (pacote na porta) ficam
no sistema da própria J&T. O site deles tem captcha, então só daria para buscar com a API oficial (JMS), liberada ao
cliente pelo comercial da J&T.

## Tentativa de entrega e devolução da J&T (03/11/2026)

**O problema.** AN-16220 (`888031005427277`, Maringá/PR): a página mostrava um evento "1" em 30/10 09:38, e o status
atual era "Saiu de Maringá", em trânsito.

Pela Envia, a J&T tinha mandado esta sequência:
- **30/10 07:22, código 94:** saiu para entrega.
- **30/10 09:38, código 110:** "Information", com `location: "1"`, que é o código de motivo da ocorrência. O
  `Normalizar Resposta` usava o texto cru como status.
- **31/10 16:29, código 172:** "Return problem", o pacote devolvido.
- **31/10 16:52, código 50:** saída de Maringá para a base de SP, ou seja, a volta para nós.

**Correção** no nó `Detectar Extravio` (`nodes/detectar-extravio.js`), só quando não é extravio:
- 110 logo depois de um 94 (sem entrega no meio) vira "Tentativa de entrega sem sucesso" (`exception`), com "O
  entregador não conseguiu entregar o pacote neste dia.";
- outro 110 com texto que é só número ou vazio vira "Ocorrência registrada pela transportadora";
- status só numérico na linha do tempo nunca aparece;
- **depois de um evento de devolução**, os eventos seguintes viram `returned`: "Em devolução: saiu de …" e
  "Em devolução: chegou …", e uma entrega vira "Pacote devolvido à America Nutrition". O rastreio fica com
  `status_chave: returned`, "Pacote em devolução" (ou "devolvido") e a mensagem para falar no WhatsApp e combinar o
  reenvio, sem previsão de entrega;
- o detalhe do 172 ("o esscaneador é [nome]") vira "A transportadora registrou a devolução do pacote.".

A página já tinha o estado `returned` ("Voltou pra gente"). O rastreio proativo trata `returned` como encerrado e
não manda mensagem.

**Testado** no código acima. Os Correios recentes saíram iguais a antes.

## Rastreio dos EUA pela Shopify (03/11/2026)

**O problema.** Para código dos EUA (UPS `1Z…` ou USPS `9…`), `/webhook/rastreio/buscar` respondia vazio
(AN-16353, `1Z212B90YW25124077`). Havia duas causas:
- **A fonte nunca foi alimentada.** A rota EUA lia `rastreios_logistica`, que a Shippo alimentaria, mas a tabela só
  tem linhas de teste de junho. As etiquetas dos EUA são compradas pelo Shopify Shipping, e o fluxo antigo do
  checkout US (`carrinhos_us`) só gerou 2 etiquetas, em junho.
- **O fluxo parava sem resposta.** O `alwaysOutputData` do nó `Supabase - Buscar Rastreio USA` estava dentro dos
  parâmetros, onde não vale. Sem linha na tabela, o fluxo parava ali.

**Correção:**
- `alwaysOutputData` agora está nas configurações do nó.
- `Normalizar USA` (`nodes/normalizar-usa.js`): sem linha na tabela, lê o fulfillment da Shopify que tem o código
  (`displayStatus`, `events`, `estimatedDeliveryAt`, `deliveredAt`) e traduz os status: etiqueta criada, coletado,
  em trânsito, saiu para entrega, tentativa, não entregue, entregue e etiqueta cancelada.
- O pedido é buscado pelo número quando ele vem do início do fluxo. Sem número (a busca por código só enxerga os
  250 pedidos enviados mais recentes), procura entre os pedidos com a tag `USA`, até 200 pedidos. Nesse caso
  também monta número, data e produtos para a página.
- Na etiqueta não aparece cidade, porque a Shopify põe a cidade da cliente. A previsão vem de `estimatedDeliveryAt`,
  menos 6h (fim do dia em UTC), e o "+2 dias" de exibição continua valendo. Com problema na entrega, a previsão
  some e aparece a orientação de falar no WhatsApp.

**Teste:** os 16 códigos dos EUA de agosto a novembro respondem com o mesmo status da Shopify, em cerca de 1
segundo.

## Código com espaços e link de rastreio na Shopify (04/11/2026)

- Desde 26/10 a equipe lança o código na Shopify com espaços (`AP 694 051 291 BR`). A busca por código
  ("Casar Tracking com Pedido") comparava o texto exato, não achava o pedido e a página ficava sem os frascos reais
  (aparecia a garrafa genérica "pedido"). Agora `Validar Input`, `Casar Tracking com Pedido` e
  `Validar Pedido e Extrair Tracking` comparam só letras e números.
- Workflow **AN - Link de rastreio na Shopify** (`LvVcylwv0syHUeS9`, `link-rastreio-shopify.workflow.js`, nó em
  `nodes/link-rastreio-shopify.js`): a cada 5 min, nos pedidos atualizados nas últimas 3 h, tira os espaços do código e
  troca o link do envio por `https://track.americanutrition.com/CODIGO` (antes vinha correios.com.br, Frenet, UPS, USPS),
  sem avisar a cliente. Correção retroativa feita em 04/11 nos envios desde 20/09 (187 envios).
- O e-mail de envio da Shopify sai na hora em que a equipe marca o pedido como enviado, antes da correção. Para o
  e-mail também levar o nosso link, o modelo **Confirmação de envio** (e **Atualização de envio**) em
  Configurações > Notificações usa `track.americanutrition.com` + o código sem espaços (ver trecho na conversa de 04/11).

## Etiqueta Frenet -> Shopify (05/11/2026)
- n8n `[Rastreio] Etiqueta Frenet -> Shopify` (`uotvaGJaWQ9EOpas`, `frenet-etiqueta-shopify.workflow.js`), a cada 1 min.
  Memória do workflow (static data): envio já conferido não consulta a Shopify de novo. Webhook da Frenet não serve:
  não vale para pedidos da integração Shopify nem para etiquetas geradas no painel.
- Lê os 100 envios mais novos da Frenet (`GET whitelabel.apifrenet.com.br/v1/shipments?page=0&per_page=100`;
  **a página começa em 0**: `page=1` pula os 100 mais novos), headers `token` + `x-partner-token`
  na credencial **Frenet API** do tipo Custom Auth no n8n; os tokens não entram no repositório).
- Etiqueta (`volumes[].labelId`) de pedido da Shopify (`orderId` numérico) que ainda não foi enviado → `fulfillmentCreate`
  com o código, o link `https://track.americanutrition.com/CODIGO`, a transportadora (COR → Correios) e
  `notifyCustomer: true` (o cliente recebe o email de envio na hora, sem esperar o app da Frenet).
- Segurança: ignora status 1 (aguardando pagamento), 7 e 9 (cancelado), pedidos cancelados, já enviados, em espera
  (ON_HOLD), parcialmente enviados e com mais de 20 dias; no máximo 15 por rodada. `SIMULAR = true` só lista.
- Pedidos com `orderId` UUID na Frenet (não vieram da integração da Shopify) ficam de fora.
- Na Frenet: status 1 = aguardando pagamento, 5 = postado (visto nos dados); 7 e 9 = cancelado/estornado.

## Comprovante de entrega dos Correios via painel da Frenet (06/11/2026)

O comprovante (assinatura do recebedor) dos envios dos Correios feitos pela Frenet agora aparece na página de
rastreio, no mesmo cartão "Comprovante de entrega" da J&T.

- A Frenet não tem API para o comprovante; ele só existe no painel (`/Order/DocumentCarrier?shippingOrderID=`),
  que devolve um PDF com a imagem da assinatura. O fluxo usa a sessão do painel guardada na credencial
  **Frenet Painel (sessão)** (Header Auth, header `Cookie`). O login tem reCAPTCHA e não é automatizado.
- **[Rastreio] Comprovante Correios (Frenet)** (`vzmhY9lCvOnBXlA0`, `comprovante-correios-frenet.workflow.js`),
  a cada 30 min: escolhe até 25 envios dos Correios, confere no rastreio da Frenet quem foi entregue, baixa o PDF,
  tira a assinatura (PNG, inflate/deflate em JS puro porque o Code node bloqueia `zlib`) e grava em
  `rastreio_comprovantes` (`comprovante-correios.sql`). Espera de 1h a 6h entre tentativas, até 40 por código.
- `GET /webhook/rastreio/comprovante-correios?codigo=...` serve a imagem (cache de 1 dia); `&check=1` responde `{ok}`.
- O motor (`Pobps91zvSWe9wCA`, nó "Ajustar Previsao +2d", `nodes/ajustar-previsao-comprovante.js`) usa esse
  comprovante quando o código é dos Correios, está entregue e não veio POD de outra fonte.
- **Sessão vencida:** chega alerta no Telegram (1 por dia). Para voltar: entrar no painel da Frenet, copiar o cookie
  de novo (DevTools → Network → DocumentCarrier → Headers → cookie) e atualizar a credencial no n8n.

- **08/11/2026:** a busca passou de 200 para os **500 envios** mais novos da Frenet (o AE069586903BR, entregue em 27/10,
  já tinha saído da janela). Constante `PRIORIDADE` no nó "Escolher envios": códigos pedidos pela equipe entram primeiro
  na rodada. O Envia não tem comprovante de etiqueta feita na Frenet ("No shipments found").

## CPF/CNPJ para a Frenet: metafield do pedido (09/11/2026)

O app da Frenet na Shopify só lê o CPF/CNPJ de um **metafield do pedido** (tela "Metacampos de Pedido": campos
"CPF ou CNPJ" e "Nota fiscal"). O CPF dos nossos pedidos ficava no campo fiscal da Shopify (`localizationExtensions`,
TAX) e no atributo `CPF`, que a Frenet não enxerga. Por isso as etiquetas saíam sem CPF.

- **Metafield** `an_fiscal.cpf_cnpj` ("CPF/CNPJ do cliente", texto, só números, fixado no pedido). Definição
  `gid://shopify/MetafieldDefinition/514743861420`.
- **Na criação:** no `Pagar.me — Confirmação Pago → Shopify` (`dtDYBZJuAbFZV3cB`), o corpo do nó
  `Criar Pedido Shopify` passou a incluir `order.metafields` com o CPF/CNPJ (vem do `cpf` do `Montar Pedido Shopify`).
  Sem documento válido (11 ou 14 dígitos), o pedido sai como antes.
- **Rede de segurança:** `[Frenet] CPF no metafield do pedido` (`a4Ro3xzPIFyKZaY6`, `frenet-cpf-metafield.js`), a cada
  5 min, preenche os pedidos dos últimos 2 dias que ainda não têm (PIX, draft da Serena, venda manual).
- **Retroativo:** 538 pedidos dos últimos 30 dias preenchidos em 09/11 (os 8 restantes não têm documento, ex.: EUA).
- **No app da Frenet:** Metacampos de Pedido → CPF ou CNPJ = `an_fiscal:cpf_cnpj`; Nota fiscal = `nfe:chave`;
  Salvar e Sincronizar.

## Previsão de entrega só em dias úteis (09/11/2026)

Regra do Jaderson: previsão de entrega conta só dia útil; sábado, domingo e feriado não contam.

- **Motor** (`Pobps91zvSWe9wCA`, nó "Ajustar Previsao +2d", `nodes/ajustar-previsao-comprovante.js`): os +2 dias de
  exibição viraram **+2 dias úteis**, e a data final nunca cai em fim de semana ou feriado. Vale para a página
  track.americanutrition.com e para tudo que lê o motor (Serena, alertas de rastreio).
- **Feriados:** nacionais fixos (01/01, 21/04, 01/05, 07/09, 12/10, 02/11, 15/11, 20/11, 25/12) e móveis pela Páscoa
  (Carnaval segunda e terça, Sexta-feira Santa, Corpus Christi). Feriado estadual e municipal não entra.
- **Serena** (`[Serena Tool] Consultar Status Pedido`, `84YAdtnfbX1Iscxa`, `serena-whatsapp/nodes/status-pedido-resumir.js`):
  "faltam N dias úteis" e "o prazo passou há N dias úteis" (hoje/amanhã/ontem continuam no calendário); campo novo
  `dias_uteis_para_previsao`.
- Conferido depois de publicar: previsões no ar caindo só em dia útil; AP706147431BR com previsão 19/11 → "faltam 8
  dias úteis" em 09/11.

## J&T emitida pela Frenet aparecia como Correios (12/12/2026)

**O problema.** Caso Veronica, AN-16377: a etiqueta J&T (código `888…`) foi emitida pela Frenet, então não existe na
conta do Envia. O motor do rastreio (`Pobps91zvSWe9wCA`) não achava nada no Envia, caía no Correios (PacoteVício) e
mostrava "Correios / Em processamento", sem nenhum evento. O Rastreio Proativo avisava a cliente todo dia que o pedido
estava parado, a Serena disse que ele "nunca teve movimentação" e o caso foi para a equipe como urgente. Na verdade,
o pacote foi **entregue em 10/11 às 12h52 em Guarabira/PB**, assinado por terceiro (a Shopify já marcava entregue).

**A correção.**
- Novo `[Rastreio] Frenet tracking J&T` (`yoEQUXngmkUyUZ09`, `frenet-tracking-jt.workflow.js`):
  `POST /webhook/rastreio/frenet-jt` `{ codigo }` com o header `x-an-interno` (valor só no n8n; no repositório aparece
  como `<X_AN_INTERNO>`). Consulta `api.frenet.com.br/tracking/trackinginfo` com a credencial **Frenet API** do n8n.
  Só aceita código `888` + 12 dígitos; sem o header responde 403.
- No v3: nó `J&T da Frenet?` (código 888 e Envia sem eventos) → `Frenet - Tracking J&T` (chama o webhook acima) →
  `Normalizar Resposta`. Os outros códigos seguem direto, como antes.
- `Normalizar Resposta` ([`nodes/normalizar-resposta.js`](nodes/normalizar-resposta.js)): quando o Envia não traz
  eventos e a Frenet traz, monta os eventos no formato da J&T (o texto da Frenet é o mesmo da J&T no Envia, com as
  bases entre colchetes) e passa pelo normalizador J&T de sempre (origem mascarada, sem nome de entregador). Signatário
  `[outros]` vira "Recebido por outra pessoa no endereço".
- Testado: J&T da Frenet (agora "J&T Express / Pacote entregue", 11 eventos); Correios e J&T do Envia saem iguais ao
  código antigo (comparação local dos 3 casos e execução no n8n).

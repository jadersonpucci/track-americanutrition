# Encurtador AN Links (seguro.americanutrition.com)

Workflow n8n **Encurtador de URL - AN Links** (`wF0BxqnZkjKrXXzn`), `POST /webhook/encurtar-url {url}`.
Grava o link na API própria (links.americanutrition.com, tabela `anl_links`).

## Prévia automática (11/12/2026)

Pedido do Jaderson: o link curto `4EJmkwW` (D3 50.000 UI) não mostrava imagem no WhatsApp. O redirecionador só
entrega prévia própria quando o link tem `og_*`; sem isso faz 302, e o WhatsApp tinha de seguir
seguro → americanutrition.com → www.americanutrition.com e às vezes desistia.

Novo nó **Preparar previa** (`nodes/preparar-previa.js`), entre o Webhook e o HTTP Request:
- `americanutrition.com` sem www vira `www.americanutrition.com` (um salto a menos);
- lê `og:image`, título e `og:description` da página de destino (5 s; se falhar, o link sai como antes) e grava
  em `og_title`/`og_description`/`og_image`. Na loja o título vem do `<title>` (o `og:title` de produto às vezes
  vem em inglês); no checkout vem do `og:title` ("ImunoFosfo 90 caps — Finalize sua compra");
- não mexe em PDF, na ação `og` (quem chama já manda a prévia) nem no checkout só com o ImunoFosfo Vegano, que
  ganha a arte vegana pelo gatilho `anl_links_og_vegano` (só age sem `og_image`).

Testado: produto (Life Hair), checkout ImunoFosfo 90 e checkout Vegano: WhatsApp recebe a prévia certa e a pessoa
continua indo direto (302) para o destino. O link `4EJmkwW` foi corrigido à mão pela ação `og`.
Links criados antes de 11/12: ver abaixo.

## Prévia nos links do último mês (11/12/2026)

Pedido do Jaderson. Dos 947 links ativos (não arquivados) criados nos 30 dias anteriores sem `og_image`, 722 ganharam
a prévia da página de destino, lida com a mesma lógica do nó (270 destinos diferentes; 268 com prévia). Os 13 que
apontavam para `americanutrition.com` sem www passaram a apontar para o www. Checkout só com o Vegano recebeu a arte
vegana. Ficaram sem prévia 223 links de PDF/boleto (webhook do n8n, sem página) e 2 do americanutrition.us, que não
tem `og:image`. Conferido em amostra: WhatsApp recebe a prévia e a pessoa continua indo direto (302) para o destino.

## Prévia do link da área do Clube (14/12/2026)

Pedido do Jaderson: a mensagem "Clube America - Minha area" chegava sem imagem. O link curto já entregava `og:image`
(`og-clube.jpg`) ao robô do WhatsApp, mas quem monta a prévia da mensagem é o remetente (Evolution/Samuel), que abre o
link como navegador e recebe a própria página da área (`Clube — Área do Membro`, `iR2HWGlU6U4wDPcd`,
`/webhook/clube-area`), sem tag de prévia. O nó "Responder HTML" passou a trocar o `<title>` por título novo
("Clube America ⭐ Minha área de recompensas") + `og:title`, `og:description`, `og:image`
(`https://cdn.americanutrition.com/imagens/og/og-clube.jpg`, 1200×630) e `twitter:card`. O código da área ("Servir
Area") não mudou. Conferido: navegador, axios e o webhook direto devolvem as tags (inclusive na tela de link inválido).

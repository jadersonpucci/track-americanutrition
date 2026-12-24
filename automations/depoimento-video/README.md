# Campanha "Mande seu vídeo"

## Versão de 24/12/2026: página com autorização e prêmio de 60 cápsulas

Pedido do Jaderson: página para enviar vídeo com autorização de uso (grupos, Facebook, Instagram, TikTok), prêmio de **1 ImunoFosfo 60**,
e-mail, Serena convidando clientes antigos e aviso nos grupos do ImunoFosfo.

| Peça | Onde | Estado em 24/12 |
|---|---|---|
| Página | https://avaliacoes.americanutrition.com/video/ (`pagina/index.html`, `pagina/api.php`, Hostinger) | no ar, `noindex` |
| Registro e aviso | `[Serena] Video premiado: receber da pagina` (`RLJ7Z4YR4fDXgWI2`): `receber-conferir.js`, `receber-registrar.sql`, `receber-avisar.js` | publicado |
| Aprovação | `zIKVCwL8GWKbus3q`, agora com `acao=ver` (assistir, dados, termo, botões) e prêmio 60 ou 90 | publicado |
| E-mail | `7.9` qui 24/12 9h, `7.10` dom 03/01 10h, `7.11` qui 28/01 10h; `8.12-video` novo no rotativo; `../email-marketing/ses/campanha-video-depoimento.sql` | **agendado** (ok do Jaderson em 24/12) |
| Serena | `adendo-serena.md` na seção "Mande seu video" do `system_prompt` (backup `system_prompt_bak_20261224`) | **ligado em 24/12** |
| Grupos | `broadcasts_grupos` 379 a 383: 24/12, 28/12, 05/01, 15/01 e 28/01, 10h, 7 grupos, menção a todos só em 24/12, 05/01 e 28/01 (379, 381 e 383; pedido do Jaderson); textos em `posts-grupos.json` | **agendado** |

**Vídeo:** sobe em pedaços de 6 MB, retoma se a internet cair, até 1 GB. Fica em `videos-privados/` (fora do `public_html`), só abre com link
assinado. Para apagar (cliente cancelou a autorização): `POST api.php?acao=apagar&id=&k=` (id e k estão em `depoimento_video_premio.video_url`).
**Autorização:** três caixas (imagem e voz; informações de saúde, LGPD art. 11; maior de idade e terceiros). Data, IP, navegador e versão do termo
ficam em `depoimento_video_premio.autorizacao`. Ao mudar o texto do termo, suba `TERMO` no `api.php`.
**Prêmio antigo:** 841 pessoas receberam o e-mail que prometia 90. Elas continuam com o de 90 (`oferta_90` em `carregar.sql`).
**Vídeo pelo WhatsApp** não tem termo assinado: pedir o envio pela página antes de publicar.

**`email_proximos`** mudou em 24/12: o e-mail de Natal aceita 12 h de intervalo (o normal é 44 h) e expira às 21h de 25/12; convite e reforços
de vídeo são pulados para quem já mandou.
**Desligar:** `update broadcasts_grupos set status='cancelado' where id between 379 and 383 and status='agendado'` e o cancelamento no SQL do e-mail.
Em 01/02/2027: tirar a seção da Serena e o `8.12-video` do rotativo.

---

## Versão de 06/12/2026 (WhatsApp, prêmio de 90)

Pedido do Jaderson: voltar a pedir avaliações em vídeo, sobre o ImunoFosfo, com prêmio de 1 ImunoFosfo 90 cápsulas, 1 por pessoa.
Divulgação: e-mail rotativo `8.12-video` (`email-marketing/ses`), que leva para o WhatsApp da Serena.

## Regras (criadas por mim, aprovadas junto com os e-mails)

- Prêmio: 1 frasco de ImunoFosfo 90 cápsulas, sem custo, enviado para o endereço do último pedido.
- 1 prêmio por pessoa (telefone ou e-mail).
- Só para quem já recebeu um pedido da America Nutrition.
- Vídeo de 30 s a 2 min contando a própria experiência (ou de quem a pessoa cuida) com o ImunoFosfo.
- Não é aprovado se promete cura, fala em parar ou trocar tratamento médico ou cita outras marcas.
- Ao mandar, a pessoa autoriza o uso no site, nas redes e em anúncios.
- A equipe avalia em até 5 dias úteis. Vale até 31/01/2027.

## Como funciona

1. **Serena** (adendo `adendo-serena.md` no `system_prompt`, seção "ADENDOS NOVOS"): explica as regras, pede o vídeo no WhatsApp,
   agradece quando ele chega e diz que a equipe vai avaliar. Nunca diz que já está aprovado.
2. **`[Serena] Video premiado: detectar e avisar`** (`g2opK1FZtQ9ChWfs`, a cada 10 min; `detectar.workflow.js`): pega os vídeos de
   cliente da campanha em `serena_mensagens` (`[Video do cliente, fala transcrita]`), registra em `depoimento_video_premio`, e o
   Haiku diz se é depoimento e aponta problemas (cura, parar tratamento, outra marca). Depoimento → aviso no Telegram (tópico
   289) com cliente, se pode ganhar (pedido entregue? já ganhou?), resumo, a fala e os links **Aprovar** e **Recusar**.
   Vídeo que não é depoimento vira `descartado`, sem aviso.
3. **`[Serena] Video premiado: aprovar`** (`zIKVCwL8GWKbus3q`, `GET /webhook/video-premiado?id=&t=&acao=`; `aprovar.workflow.js`):
   - **aprovar**: trava o registro (dois cliques não criam dois brindes), pega o último pedido pago com endereço, cria o pedido de
     R$ 0 (1 ImunoFosfo 90, 100% de desconto, frete R$ 0, CPF do pedido, tags `BONIFICACAO`, `BRINDE`, `DEPOIMENTO VIDEO`: a NF-e
     sai como bonificação), avisa o cliente pelo WhatsApp da Serena e a equipe no Telegram. Já ganhou antes → `duplicado`, nada criado.
   - **recusar**: só marca; o cliente não recebe mensagem automática.
   - **simular**: mostra o que seria criado, sem escrever nada.
   Shopify pela ponte `/webhook/shopify-admin` (GraphQL); nenhuma chave nova nos workflows.

4. **`[Serena] Video premiado: video ao Telegram`** (`L7Y9VsDRtBlvYjJK`, a cada 10 min; `video-telegram.workflow.js`): para cada vídeo
   pendente, busca os últimos vídeos recebidos na Evolution (instância Samuel), escolhe o do cliente pelo telefone
   (`key.remoteJidAlt`, 8 últimos dígitos) e pelo horário, baixa (`getBase64FromMediaMessage`) e manda o arquivo no tópico 289,
   com os links de aprovar e recusar na legenda. Marca `video_tg` (enviado, não achado ou erro) e não tenta de novo.
   Por que não busca pelo chat do telefone: na Evolution, o que o cliente manda fica no chat `@lid`; no `telefone@s.whatsapp.net`
   só ficam as nossas mensagens. Credenciais do n8n (Evolution Samuel, Telegram account), sem token no código.
   Testado em 06/12 com o vídeo real mais recente (03/12): achou pelo telefone e chegou no Telegram. O registro de teste foi apagado.

Baixe o vídeo do Telegram para usar no site ou em anúncio.

Mensagem ao cliente quando aprova: "Oi, {nome}! 🎉 Seu vídeo foi aprovado. Muito obrigado por contar a sua experiência com o
ImunoFosfo, isso ajuda muita gente que está começando agora. Já separamos o seu prêmio: 1 frasco de ImunoFosfo 90 cápsulas, sem
custo, no pedido {AN-…}. Ele vai para o mesmo endereço do seu último pedido, e o código de rastreio chega por aqui."

**Desligar:** `update serena_config set valor = 'off' where chave = 'video_premio';` (e tirar o adendo da Serena).

Testado em 06/12 com um registro falso (telefone 000): avaliação do Haiku e aviso no Telegram, simulação (achou pedido com
endereço e CPF), link com token errado recusado, recusa, aprovar depois de recusado sem efeito. A aprovação de verdade não foi
testada para não gerar pedido e NF-e reais; os campos do rascunho são os do fluxo de brindes, que já está em produção.

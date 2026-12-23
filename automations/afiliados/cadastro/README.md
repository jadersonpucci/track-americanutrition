# Cadastro de Representantes + Termo de Adesão (23/12/2026)

Qualquer pessoa pode pedir para ser representante pelo Painel do Parceiro. O pedido entra como pendente e a equipe
aprova ou recusa pelo Telegram.

- Cadastro: https://representantes.americanutrition.com/cadastro/ (também pelo link "Cadastre-se" na tela de login)
- Termo em tela cheia, com opção de imprimir ou salvar em PDF: https://representantes.americanutrition.com/#termo

## Como funciona

1. A pessoa preenche nome, CPF, WhatsApp, e-mail, cidade/UF, onde vai divulgar (opcional), chave PIX, código desejado
   (opcional) e senha, e marca o aceite do termo (o texto aparece na própria tela).
2. `POST /webhook/aff-cadastro` (workflow **Afiliados - Cadastro + Termo**, `ZlWCJhh5e77Sa1m0`) valida tudo de novo e:
   - recusa e-mail ou CPF que já tenham cadastro, e código já usado como `ref_code`, `cupom_code` ou `vanity_slug`;
   - sem código escolhido, gera um a partir do primeiro nome (ex.: MARIA, MARIA37);
   - grava em `afiliados` com `status = 'pending'`, programa **America Nutrition 20%** (`600ee580-…`), sem cupom
     (`cupom_percentual = 0`), `tag_afiliado = 'AF: <nome completo>'` e a senha com scrypt (mesmo formato do aff-api);
   - CPF, cidade, UF, página e o **registro do aceite** (versão do termo, data, IP e navegador) ficam em
     `afiliados.observacoes` (JSON). Não dá para criar colunas novas: o usuário do n8n não é dono da tabela.
   - campo escondido "empresa" contra robôs e limite de 5 envios por IP por hora.
3. Alerta no Telegram (grupo de alertas, tópico 553 "Afiliados") com o link **Ver cadastro e aprovar ou recusar**.
4. O link (`GET /webhook/aff-cadastro-aprovar?id=&k=`, `k` = HMAC do id) só mostra os dados. A decisão é um botão
   (`POST /webhook/aff-cadastro-decidir`), para a prévia de link do Telegram nunca aprovar sozinha. Só age em pendente.
   - **Aprovar**: `status = 'active'` e envia as boas-vindas no WhatsApp do representante (via `aff-whats`) com o link
     `?ref=`, a comissão de 20%, o painel e a regra de uso próprio.
   - **Recusar**: `status = 'inactive'`, sem mensagem.
   - A decisão (aprovado/recusado e a data) também fica em `observacoes`.

Enquanto está pendente, a pessoa não entra no painel (o login só aceita `active`).

## Termo

`termo-v1.html` é a fonte única do texto (versão 1.0). Pontos principais: comissão de 20% sobre produtos (sem frete
nem juros), ajuste em campanhas, estorno em cancelamento/devolução, pagamento mensal por PIX até o dia 10 (confirmado pelo Jaderson em 23/12) em chave do
próprio CPF, **cláusula 6 (uso próprio proibido: comissão cancelada e cadastro pode ser suspenso)**, regras de
divulgação (sem promessa de saúde, sem spam, sem se passar por canal oficial, sem anúncio com a marca), LGPD,
encerramento a qualquer momento e aceite eletrônico com data/hora/IP.

Para mudar o texto: edite `termo-v1.html` (ou crie `termo-v2.html`), suba `TERMO_VERSAO` em
`cadastro-overlay.html` e `api-cadastro.js`, refaça o build e publique os dois (painel e workflow). Quem já aceitou
continua com a versão gravada em `observacoes.termo.versao`.

## Arquivos

| Arquivo | O que é |
|---|---|
| `termo-v1.html` | texto do termo |
| `cadastro-overlay.html` | tela de cadastro, tela do termo e JS (injetados no painel) |
| `api-cadastro.js` | nó "Cadastrar" |
| `aprovar.js` | nó "Aprovar" (página e decisão) |
| `cadastro.workflow.js` | workflow gerado pelo build, com os segredos trocados por `<<...>>` |
| `build.py` | monta o workflow e o painel |

## Build e deploy

```bash
# workflow (SEGREDOS.json fora do repo: SUPABASE_SERVICE_KEY, APROVAR_SECRET, AFW_KEY)
python3 build.py workflow SEGREDOS.json /tmp/wf.js        # cole no n8n (update do ZlWCJhh5e77Sa1m0)
python3 build.py workflow - cadastro.workflow.js            # versão sem segredos para o repo

# painel: parte do HTML que está no ar e reinjeta o cadastro (pode rodar de novo, não duplica)
curl -s https://n8n.americanutrition.com/webhook/afiliados -o atual.html
python3 build.py painel atual.html novo.html
# publicar: POST /webhook/afiliados-deploy {token, html} (chave no nó "Gravar" do tfb360N5SfkpwyuY)
```

O build tira as tags de prévia (Open Graph) que o nó "Servir" injeta na hora de servir, então o HTML gravado continua
igual ao de antes, só com o cadastro a mais.

## Testes feitos (23/12)

- CORS do painel para `aff-cadastro` (preflight 204), CPF inválido (400), robô (200 sem gravar), link de aprovação
  inválido.
- Cadastro real de teste (gravou pendente, programa 20%, senha com hash, aceite em `observacoes`) e alerta no Telegram
  (aparece uma mensagem "Teste Claude Silva" no tópico de afiliados); CPF repetido e código em uso (409); página de
  aprovação; Recusar (ficou inativo); decisão repetida não muda nada; assinatura errada recusada. O cadastro de teste
  foi apagado depois. O Aprovar não foi testado de ponta a ponta para não mandar WhatsApp a um número de teste.
- Tela no navegador (computador e iPhone 13): link no login, validação, máscaras de CPF/WhatsApp, chave PIX preenchida
  pelo tipo, código em maiúsculas, aceite obrigatório, tela de sucesso, termo em tela cheia, voltar ao login, sem
  rolagem lateral e sem erro de JS. Conferido também no ar.

## Ajustes de 23/12/2026 (mesmo dia, antes do primeiro aceite)

- **Endereço próprio:** `https://representantes.americanutrition.com/cadastro/` (`hostinger-cadastro-index.php`, em `public_html/cadastro/index.php`).
  É o mesmo painel, aberto no cadastro, com prévia própria no WhatsApp ("Seja um representante", imagem
  `assets/representante-cadastro-og.jpg` do tema, fonte `og-cadastro.html`). `#cadastro` continua funcionando.
- **Serena** manda esse endereço (backup `system_prompt_bak_20261223c`).
- **Termo, cláusula 4.3:** comissão já paga de pedido cancelado é abatida automaticamente das próximas. O sistema faz isso
  de verdade: ver `../estorno/README.md`.
- **Termo, cláusula 6:** análise das vendas com IA, bloqueio e suspensão automáticos, com direito a revisão por uma pessoa
  (LGPD, art. 20). O texto diz "pode usar": hoje o sistema só avisa a equipe, não suspende sozinho.

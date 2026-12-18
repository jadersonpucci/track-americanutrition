# Consulta de lote (QR Code do rótulo) — 15/12/2026

Cada lote impresso tem um QR que abre **https://americanutrition.com/pages/batch?l=CODIGO**
(no site o termo é "batch" desde 15/12/2026; `/pages/lote?l=` continua funcionando, mesmo template).
A página também tem campo para digitar o código (LOT# do rótulo).

## Peças

| Peça | Onde |
|---|---|
| Tabelas `lotes`, `lote_consultas` + função `lote_consulta()` | `lotes.sql` (Supabase, RLS ligado: só o n8n acessa) |
| Webhook `GET /webhook/lote?l=CODIGO&o=qr\|digitado` | n8n `FYDR4YGuAow1zTp2` — `consulta-lote.workflow.js` |
| Página | Shopify page `batch` (id 144813654188) e `lote` (id 144791699628, antiga), ambas com template `page.lote.json` → snippet `an-lote.liquid` |
| QR do lote | `design/rotulo-imunofosfo/qr_lote.js CODIGO` (gera o SVG e troca o `qr.svg` usado pelo rótulo) |

## O que a página mostra

- **Lote encontrado** (verde): produto, lote, fabricação (se houver), validade (mês/ano), situação, laudo.
- **Laudo de pureza**: tabela `analises` e/ou botão para o PDF (`laudo_url`). Sem nenhum dos dois,
  botão "Pedir o laudo pelo WhatsApp" (Serena, 16462068419) com o lote na mensagem.
- **Vencido** (amarelo), **em análise** (amarelo), **recolhido/bloqueado** (vermelho, "não consuma").
- **Não encontrado** (vermelho): pede para conferir o código e falar no WhatsApp antes de consumir.
- `observacao` aparece num quadro quando preenchida (ex.: aviso de recolhimento).

## Cadastrar um lote novo

```sql
insert into lotes (codigo, produto, fabricado_em, validade, status, laudo_url, analises)
values ('1234US', 'ImunoFosfo 90 cápsulas', '2026-12-01', '2028-12-31', 'liberado',
        'https://cdn.americanutrition.com/laudos/1234US.pdf',
        '[{"ensaio":"Pureza (HPLC)","especificacao":"≥ 98%","resultado":"99,2%","ok":true},
          {"ensaio":"Metais pesados","especificacao":"< 10 ppm","resultado":"< 1 ppm","ok":true}]');
```

Recolher: `update lotes set status = 'recolhido', observacao = '...' where codigo = '1234US';`

Consultas por lote: `select codigo, encontrado, count(*) from lote_consultas group by 1,2 order by 3 desc;`
Muitas consultas de um código inexistente podem indicar rótulo falsificado circulando.

## Lotes cadastrados
- 9821US — ImunoFosfo 90 cápsulas, validade 11/2028
- 10326US — ImunoFosfo 90 cápsulas, validade 12/2028 (QR em `design/rotulo-imunofosfo/qr_lote_10326US_*.svg`)

## Ficha do produto no portal (15/12/2026)
Cada lote aponta para um produto (`lotes.produto_slug`) e a página mostra a ficha completa em português:
foto, nome, descrição, tabela nutricional (Supplement Facts), destaques, ingredientes e alérgicos,
modo de uso, advertências, conservação, aviso e link para a loja. Fichas em `fichas/<slug>.json`,
gravadas em `produtos_portal`.

Padrão dos rótulos novos: **EXP 12/2028** para todos; só o número do lote muda.

Lotes: 9821US e 10326US → imunofosfo; 5687US → omega3 (validade 12/2028); 8547US → propolis (validade 12/2028).
Teste do webhook: use um user-agent de navegador — o nó tem `ignoreBots` e responde 403 "Authorization data is wrong!" para curl/robôs.

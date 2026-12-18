# Etiqueta avulsa pela Envia (envelope, documento, envio fora da Shopify)

Workflow n8n **`[Util] Envia passthrough (manual)`** (`rbGbkeMoeJBIZ0pV`): gatilho manual → HTTP Request com a
credencial *Envia.com Token* (`VcgyuJPGoKhxaAPf`). Sem webhook público; roda só por `test_workflow` com pinData:

```json
{ "Start": [ { "json": { "url": "<endpoint>", "method": "POST", "body": { ... } } } ] }
```

A resposta vem em `body` (fullResponse + neverError: erro da Envia não derruba a execução; ler com `get_execution`).

## Passo a passo (validado em 16/12/2026)

1. **Cotar** — `POST https://api.envia.com/ship/rate/` com `origin`, `destination`, `packages`
   (envelope de documento: `type: "envelope"`, 24×16×1 cm, 0,1 kg) e `shipment: { carrier: "correios", type: 1 }`.
   Devolve SEDEX, PAC e Mini Envios.
2. **DC-e** (obrigatória no Brasil sem NF-e; sem ela o generate volta erro 1129) —
   `POST https://queries.envia.com/dce/autorizar`:
   - `ide: { uf }` do remetente; `emit` e `dest` com `CPF` (ou `CNPJ`), `xNome` e `endereco`
     (`logradouro`, `numero`, `bairro`, `municipio`, `uf`, `cep`, `telefone`), em maiúsculas sem acento;
   - `produtos: [{ xProd, NCM, qCom, vUnCom, vProd }]` — **todos string** (`qCom: "1"`, `vProd: "1.00"`);
     documento: `DOCUMENTOS`, NCM `49119900`, R$ 1,00;
   - `transp: { carrierName: "correios" }`, `infAdic: "DOCUMENTOS SEM VALOR COMERCIAL"`.
   - Resposta `cStat: "100"` traz `dceNumber`, `dceSerie`, `dceDate`, `dceKey`, `dceValue`.
3. **Gerar** — `POST https://api.envia.com/ship/generate/` igual à cotação, com `shipment.service` (`sedex`/`pac`/`mini`),
   `identificationNumber` (CPF) em origem e destino, e em cada pacote:
   - `items: [{ name, description, quantity, price, sku, productCode, weight }]` (sem isso: "Pacote sem itens");
   - `xmlData: [{ documentType: "dce", dceNumber, dceSerie, dceDate, dceKey, dceValue }]` (copiado do passo 2);
   - `settings: { printFormat: "PDF", printSize: "PAPER_4X6", currency: "BRL" }`.
   - Resposta: `trackingNumber`, `label` (PDF da etiqueta) e `additionalFiles[0]` (DACE, vai junto do envelope).
   O valor sai do saldo da Envia na hora.

## Cancelamento

- Etiqueta: `POST https://api.envia.com/ship/cancel/`.
- DC-e sem uso **precisa** ser cancelada (Sefaz): `POST https://queries.envia.com/dce/cancelar`
  com `{ dceKey, justificativa }` (justificativa de 15 a 255 caracteres); sucesso = `cStat: "135"`.

Frenet: a emissão do painel (`AN - Frenet Etiquetas`) só funciona a partir de um pedido da Shopify e exige o token
de parceiro whitelabel; para envio avulso, usar a Envia.

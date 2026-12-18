# Rótulo ImunoFosfo 90 caps — v2 (wrap contínuo, 15/12/2026)

Rótulo desenhado em código (HTML/SVG) para o frasco cilíndrico: o fundo,
as ondas e a textura de hexágonos são periódicos na largura, então as duas
pontas se encontram na emenda sem marca.

- `build2.js` — gera `rotulo_v2.png` (4280×2000) e `rotulo_v2.pdf` (vetorial, abre no Illustrator).
- `bottle.html` + `shot3d.js` — simulação 3D do frasco (three.js) em frente, laterais e costas.
- Proporção 2,14 : 1 (a mesma da arte anterior). Confirmar a medida real com a gráfica.
- Fonte: Inter / Inter Display (Google Fonts, gratuita).
- Logo e chama são os PNGs do site; trocar pelos vetores na arte final.
- O QR aponta para americanutrition.com (trocar pelo link de verificação de lote).
- UPC 1 99284 66573 6 (dígito verificador conferido), LOT/EXP copiados da arte anterior.

Textos seguem as regras já combinadas: sem logo da FDA, sem "patented",
sem "all natural"/"no side effects", aviso DSHEA completo.

Como gerar (precisa de `npm i playwright qrcode three@0.160.0` na pasta):

    node build2.js && node shot3d.js

## v3 — versão clara, 100% vetor, em camadas (15/12/2026)

- `build3.js` gera `rotulo_claro.png` (prévia), `rotulo_claro_vetorizado.pdf`,
  `rotulo_claro_camadas.svg` (grupos nomeados) e `camadas/NN_nome.pdf|svg`.
  As camadas têm a mesma prancheta: no Illustrator, colar no lugar (Cmd+Shift+V).
  Camadas: 01_fundo, 02_textura, 03_ondas, 04_frente, 05_lateral_esquerda,
  06_lateral_direita, 07_codigos, 08_tarja.
- Texto em contorno (sem fontes no PDF): PDF do Chromium → `pdftocairo -svg` →
  glifos achatados em `<path>` → PDF de novo. Degradês das camadas 01/03 vão direto
  do SVG (o pdftocairo rasterizaria a transparência).
- Logo e chama vetorizados com potrace (`vec/`), cores da marca #07388E / #AD0404.
- Supplement Facts por cápsula, % DV pela tabela atual da FDA (Ca 1300, P 1250,
  Mg 420, Zn 11 mg). Sem a linha/molécula da fosfoetanolamina.
- Other ingredients: microcrystalline cellulose (stabilizer), gelatin (capsule),
  silicon dioxide (anti-caking agent). Água removida.
- `facts.js`, `why.js`, `ing.js`: blocos avulsos (tabela, Why ImunoFosfo, ingredientes).
- Fontes Inter (OFL) em `fonts/`.

## v4 — versão clara em SVG parte por parte (15/12/2026)

`build4.js` exporta 27 partes, todas em contorno (sem fonte, sem imagem):
- `partes_recortadas/NN_nome.svg` — cada parte com a prancheta justa em volta.
- `partes_alinhadas/NN_nome.svg` — prancheta do rótulo inteiro, na posição certa (colar no lugar).
- `rotulo_claro_partes.svg` — rótulo inteiro com grupos nomeados: fundo, frente, lateral_esquerda,
  lateral_direita, codigos, tarja, e dentro de cada um as partes (01_fundo_degrade … 50_tarja_imunofosfo).
- `sheet.js` monta a folha de conferência (`partes_folha.png`).

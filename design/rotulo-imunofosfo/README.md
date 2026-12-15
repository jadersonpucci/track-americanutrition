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

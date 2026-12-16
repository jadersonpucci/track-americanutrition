# Mockups de frasco com os rótulos oficiais (16/12/2026)

Renderizados em 3D (three.js) a partir dos rótulos oficiais de `design/rotulos-v7/oficiais/` — o rótulo é a arte real
enrolada no frasco, nada gerado por IA. 2000×2000, fundo branco, mesmo padrão das fotos atuais da loja.

- Cápsulas: frasco na cor do produto, tampa prateada canelada. Plus 180 usa o rótulo 21×7,5 cm.
- Líquidos (Liquid, Kids, ImunoPet): conta-gotas na cor do rótulo.
- Para refazer: copiar as texturas (PNG 4800 px dos rótulos) para `tex/` ao lado de `frasco.html`, ter `node_modules/three`
  e rodar `node shot.js '<json com out,tipo,cor,tex,ratio>'` (ver lista de cores/ratios no histórico do commit).

Ainda NÃO estão na loja: substituir as fotos dos produtos depende de OK.

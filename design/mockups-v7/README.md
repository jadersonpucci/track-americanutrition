# Mockups com os rótulos oficiais V7 (16/12/2026)

Base: os mockups do Jaderson em TIFF (Photoshop, 4000×4000 e 5000×5000, com rótulo antigo). O rótulo oficial de
`design/rotulos-v7/oficiais/` é aplicado por mapeamento cilíndrico e recebe a luz do próprio mockup. Nada gerado por IA.

- Geometria das cápsulas calibrada no mockup "ImunoFosfo Cápsulas V7", que já tinha o rótulo V7 aplicado pelo
  Photoshop (correlação de bordas 0,84): `calib_caps.npy` = cx, R, topo, base, curvatura topo/base, volta, fase.
  Luz (multiplicador + soma por coluna e por canal) medida no mesmo mockup: `luz_caps.npy`.
- ImunoFosfo 42, 60, Plus 180 e vegano usam o frame V7 (frasco azul), como pediu o Jaderson. Plus: rótulo 21×7,5 cm,
  então dá mais que uma volta (sem achatar o texto).
- Conta-gotas (Kids, Liquid, Pets): geometria medida na foto (`calib_drop.npy`), luz das cápsulas redimensionada.
- Arquivos para o site: `mockup-*.jpg` (2000×2000). Os PNG 4000×4000 ficaram no scratchpad.
- Refazer: `aplica.py` / `warp.py` (numpy + opencv). Os TIFFs com camadas que o ImageMagick não abre são lidos com
  `tifffile` (página 0 = imagem composta).

Ainda não estão na loja: trocar as fotos dos produtos depende de OK.

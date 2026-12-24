# Padrão V7 — gerador dos rótulos da linha (15/12/2026)

Base oficial: `base/rotulo_imunofosfo_V7.pdf` (Illustrator, 1500 × 700 mm = escala 10× do rótulo).

## Como gerar um rótulo
```
pdftocairo -svg base/rotulo_imunofosfo_V7.pdf v7.svg     # uma vez
npm i playwright qrcode pngjs                            # uma vez
node v7kit.js produtos/omega3.json                        # -> saida/omega3/rotulo_omega3_v7.svg + previa_omega3.png
```

## O que o script faz
1. Abre a V7 e apaga o que é do produto: coluna esquerda (tabela, ingredientes, uso, advertência, armazenamento),
   alegações "Why", aviso FDA, nome, pílula, cards, cartão do código de barras, tarja, selo da faixa e as faixas.
2. Gira a cor da marca (azul) para a cor do produto (`cor.hue`), mantendo o selo Made in USA com a bandeira.
3. Encaixa as faixas vetoriais (as mesmas da V7) nas posições medidas:
   faixa de cima = `assets/faixa_topo_dupla_reta.svg` × (2,126; 3) em y 0,5;
   faixa de baixo = `assets/faixa_ondulada_dupla_molecula_2d.svg` × 2,126 em y 1538,5 (erro do ajuste 0,4 pt).
4. Gera os blocos do produto em Inter (contorno) nas mesmas posições/escala da V7 (2,29×).
5. Código de barras EAN-13/UPC-A em vetor (confere o dígito verificador), QR do lote em vetor.
6. Textos que na V7 são fonte viva continuam vivos no SVG: nome e tarja (Condor-Medium),
   pílula (MyriadPro-Regular), EXP/LOT e "Scan to verify" (MyriadPro-Black). Abrir no Illustrator com as fontes instaladas.
7. Resultado sem nenhuma imagem raster (só vetor).

A prévia PNG usa fontes substitutas (Barlow Condensed no lugar da Condor, Source Sans 3 no lugar da Myriad),
só para conferência.

## Produtos
- `produtos/omega3.json` — Ômega 3 (verde), lote 5687US, EAN 7898670102512.
- `produtos/propolis.json` — Green Propolis (verde), lote 8547US, EXP 12/2028. UPC 1 99284 38184 1 (GTIN 00199284381841); excipiente: celulose microcristalina (padrão q.s.p.).
  Faixa de baixo `faixa_desenho: "propolis"` (`propolis_faixa.js`): artepillin C (ácido 3,5-diprenil-4-hidroxicinâmico) entre alvéolos de favo
  + ramos de alecrim-do-campo (Baccharis dracunculifolia), abelhas em voo e gotas de resina. Marca-d'água central `marca_dagua: "favo"`
  (favo escorrendo, um único path), ícone da abelha/favo na faixa (`icone_faixa`, vetorizado do .ai em `assets/abelha_favo.svg`),
  selo de texto à direita via `html_extra`. Fenólicos: 120 mg por cápsula (informado pelo Jaderson) = 240 mg por porção. Alvéolos destacados da faixa encaixados na grade de hexágonos do fundo (favoGrade).
  Opções novas do kit: `pilula_tamanho`, `pilula_largura`, `pilula_html` (faixa custom em contorno; Propolis = "duas cores" dourado+verde), `tarja_rep`, `icone_faixa`, `marca_dagua`, `html_extra`.

## Moléculas da faixa de baixo
Cada produto mostra a fórmula estrutural dos seus ativos (`"moleculas"` no JSON; desenhos em `moleculas.js`,
estilo 2D da V7: carbono = vértice, oxigênio = nó vermelho, ligação dupla = traço interno).
- Ômega 3: EPA (20 carbonos, 5 duplas: Δ5, 8, 11, 14, 17) e DHA (22 carbonos, 6 duplas: Δ4, 7, 10, 13, 16, 19),
  em conformação "em ondas" (duplas cis, como nos livros), com o mesmo tamanho (`molecula_largura`, padrão 360) e
  centralizadas nos espaços da faixa.
Sem `"moleculas"`, ficam as moléculas genéricas da V7.

## Arte final aprovada — Ômega 3 (15/12/2026)
`finais/rotulo_omega3_FINAL.svg` (exportada do Illustrator pelo Jaderson). Referência para os próximos:
- Fundo central com as linhas de circuito pontilhadas da V7 em TODOS os rótulos (parte fixa da base).
- Nome em Condor Medium (linha 1 pode ser menor, ex.: 237 pt no Ômega); cor do nome por produto.
- Pílula em Myriad Pro Black; tarja com espaçamento 0,14 em e pontos vermelhos em Arial Black.
- Marca-d'água central e ícone do canto da faixa podem ser do produto (Ômega: gota com peixe).
- EXP 12/2028 em todos; o lote muda por produto.

## Fundo central pontilhado (15/12/2026)
Na V7 a rede pontilhada vinha como ~400 ladrilhos mascarados (pdftocairo) — aparecem no navegador mas NÃO no Illustrator,
e os do meio eram apagados junto com o nome. O kit agora apaga esses ladrilhos e insere a arte vetorial do Jaderson
(`assets/fundo_pontilhado_central.svg`, 1855×862) em translate(1202 52), escala 1 (alinhamento conferido por busca de subimagem).
EXP e LOT viraram dois textos simples (`#exp`, `#lote`), com fontes de reserva, igual ao "SCAN TO VERIFY".

## Formato real de impressão: 17 × 5,5 cm (15/12/2026) — `rotulo55.js`
Todos os rótulos são impressos em 170 × 55 mm. A arte V7 (150 × 70 cm, proporção 2,1:1) não serve: reduzida, a tabela
ficaria com ~2,3 pt. O `rotulo55.js` monta o rótulo em tamanho real (SVG width=170mm height=55mm):
- Supplement Facts ≥ 6 pt (21 CFR 101.36(i)(2)(ii): embalagem intermediária, 12–40 pol²; o rótulo tem ~14,5 pol²).
  Corpo 6,2 pt em Barlow Condensed (OFL, `fonts/BC-*`), título 12,5 pt; serving size ao lado do título (formato tabular p/ embalagem pequena).
- Painéis: esquerda 2,6–60,4 mm (Facts + Other ingredients logo abaixo), centro 62–108 mm (frente), direita 110–167,4 mm
  (uso, advertências, armazenamento, distribuidor, caixa do código de barras + QR do lote + EXP/LOT).
- Quantidade líquida ("60 CAPSULES") também em branco na faixa, no terço inferior do painel frontal (exigência da FDA).
- UPC a 80% (29,8 mm), barras truncadas a 7,2 mm; dígitos 6 pt.
- Logo, selo Made in USA e ícones extraídos em vetor da V7 com `extrai_v7.js` (assets/logo_america.svg, selo_usa.svg, icones_v7.svg).
- Fundo pontilhado e marca-d'água em cor chapada (sem transparência); faixas em SVG direto.
- Sem o bloco "Why" e o aviso DSHEA (não cabem a 6 pt): sem alegação de estrutura/função no rótulo, o aviso não é exigido.
- Texto vivo: nome (Condor), tarja, EXP e LOT. O resto é contorno.
- Config por produto em `r55` (posições, faixa, `netq_html`) e `pilula_html55`.
Uso: `node rotulo55.js produtos/propolis.json` → saida/<slug>_17x55/.

## Escolhido (15/12/2026): V7 IDÊNTICO redistribuído em 17 × 5,5 cm — `redistribui55.js`
Fluxo: `node v7kit.js produtos/X.json` (arte V7 150×70) → `node redistribui55.js produtos/X.json` → saida/X_17x55/.
- Escala tudo para 55 mm de altura (k = 0,07857); a sobra de largura (52 mm) é distribuída: coluna esquerda fica,
  frente vai para o centro (+26 mm), coluna direita encosta na borda (+52 mm). Fronteiras: x < 1300 e x > 2900 (unidades V7).
- Faixas/fundos de largura total são esticados na horizontal; a grade de hexágonos e os desenhos da faixa
  (artepillin/abelhas, cardume, moléculas) são refeitos na largura nova dentro de um grupo "não esticado" (sem deformar).
- Rede pontilhada: a original da V7 era um grupo de página inteira com máscara de luminosidade (o Illustrator não mostra);
  o kit agora remove esse grupo e põe a arte vetorial do Jaderson em cor chapada (sem transparência), atrás de tudo.
- ATENÇÃO (o Jaderson escolheu manter o V7 idêntico): nesse tamanho a tabela Supplement Facts fica com ~2,3 pt
  (FDA pede ≥ 6 pt para 12–40 pol²) e o código de barras com 11,4 mm de largura (GS1 recomenda ≥ 29,8 mm, 80%).
  A alternativa com tipos legais é o `rotulo55.js` (layout próprio).

## 15/12/2026 — 17 × 5,5 cm DESCARTADO
O Jaderson descartou o formato 17 × 5,5 (não fica bom nessa proporção). Volta o padrão V7 150 × 70 (v7kit.js).
`rotulo55.js` e `redistribui55.js` ficam só como histórico — não usar.

- Selo Made in USA: o texto PREMIUM QUALITY / MADE IN USA sai sempre na cor do frasco; só a bandeira mantém as cores (15/12/2026).
- Nada de opacity/rgba no HTML do produto: vira máscara no SVG e o Illustrator não mostra (o kit avisa). Use cor chapada.

## Life Hair (15/12/2026) — `produtos/lifehair.json`
Roxo (hue 282), lote 3547LFUS, UPC 1 99874 82593 9 (GTIN 00199874825939). Faixa `faixa_desenho: "lifehair"` (`lifehair_faixa.js`):
biotina (vitamina B7: anel ureído + tiolano + cadeia valérica) e fios de cabelo ondulados com brilhos. Ícone e marca-d'água = borboleta-rostos
do .ai vetorizada (`assets/lh_borboleta.svg`; `marca_dagua` agora aceita {svg, largura, cx, top, cor}).
Tabela com 15 nutrientes em nomes/ordem FDA e %VD pelos valores diários da FDA (o .ai tinha %VD da Anvisa).
Advertência obrigatória do ferro (21 CFR 101.17(e)). Armazenamento foi para a faixa (`armazenamento_faixa`) e a coluna esquerda
usa `escala_esq` 1,97 + `facts_fonte` 12 para caber.

## D3 Vitamin with K2 and A (15/12/2026) — `produtos/d3k2a.json`
Laranja (hue 24). UPC 1 99284 99124 8 (GTIN 00199284991248). Faixa `faixa_desenho: "d3"` (`d3_faixa.js`): colecalciferol (vitamina D3)
e sol estilizado; marca-d'água `marca_dagua: "sol"`; ícone da faixa = logo de sol do .ai vetorizado (`assets/d3_sol_logo.svg`).
Cor: laranja escuro vira marrom, então `cor.lmin_faixa` (faixas) e `cor.lmin_base` (logo/ícones da V7) clareiam os tons escuros.
`facts_col_qtd` alarga a coluna de quantidade ("50 mcg (2,000 IU)"). Lote 2453DUS (portal: slug d3k2a).

## Padrão de "Other ingredients" (15/12/2026, Jaderson): cápsula igual à do ImunoFosfo em TODOS os próximos
"Microcrystalline cellulose (stabilizer), gelatin (capsule), silicon dioxide (anti-caking agent)."
(Exceções já aprovadas antes da regra: Life Hair "Gelatin (capsule) and microcrystalline cellulose"; Green Propolis com glicerina.)

## ImunoFosfo Phase One (15/12/2026) — `produtos/imunofosfo_phase1.json`
Mesmo V7 oficial do ImunoFosfo (cores originais: `cor.identidade`), 42 cápsulas, 6/dia, 7 porções, 3.900 mg/porção,
faixa "PHASE ONE | 7-DAY PROTOCOL" (vermelho + azul, escudo), selo Nano Technology mantido (`manter_nano`),
coluna "Amount Per Capsule" (`facts_col_titulo`). UPC = o mesmo do ImunoFosfo (00199284665736). Lote 10254US (portal: imunofosfo_phase1).
Kit: elementos da V7 com máscara (chama-marca-d'água, chama da faixa, selo Nano, filete do topo, filetes do DIETARY SUPPLEMENT)
agora viram vetor chapado / perdem a máscara — o SVG final sai com 0 máscaras (o Illustrator não mostra máscara).
- Máscaras da V7 (15/12/2026, revisão): todas são de alfa constante (<mask><rect fill-opacity=X>) → o kit troca por opacity=X
  no próprio elemento (idêntico ao original e o Illustrator entende). Opacidade de traço/preenchimento definida em grupo
  é empurrada para cada elemento. Resultado: 0 máscaras no SVG final.

## ImunoFosfo 90 cápsulas (15/12/2026) — `produtos/imunofosfo90.json`
Refeito do V7 oficial (cores originais), com as correções do kit (rede pontilhada vetorial, 0 máscaras, selo na cor do frasco).
90 cápsulas, 3/dia, 30 porções, 650 mg/cápsula, 1.950 mg/porção; faixa "NANO MICRONIZED" em Myriad Pro Regular
(`pilula_fonte`/`pilula_peso`, novas opções do kit). UPC 00199284665736. Lote 10327US (portal: slug imunofosfo, ficha já existente).

## ImunoFosfo 60 cápsulas (15/12/2026) — `produtos/imunofosfo60.json`
Igual ao de 90 (mesmo kit e correções), só muda: 60 cápsulas, 20 porções. UPC 00199284665736. Lote 10328US
(portal: slug imunofosfo60, ficha própria com foto do frasco de 60 e "Porções por embalagem: 20").

## Propolis Extract (15/12/2026) — `produtos/propolis_extract.json`
Própolis "amarela" (não é a Green Propolis). Cor âmbar/mel (hue 40), faixa com crisina (5,7-di-hidroxiflavona, flavonoide
típico da própolis de álamo — nova opção `faixa_molecula: "crisina"` em propolis_faixa.js); à direita, `faixa_vaga2: "favo_mel"`: uma abelha só, em voo, indo para um favo (na grade da faixa) com própolis escorrendo — substitui ramos + 2 abelhas (Jaderson: "isso não está legal"). Armazenamento na faixa. (15/12: o mesmo desenho `favo_mel` foi aplicado na Green Propolis, a pedido.)
Correções de compliance em relação ao .ai antigo: %VD recalculados (C 90 mg = 100 %, D 50 **mcg** = 250 %, E 5 mg = 33 %,
B6 76 %, zinco 64 %, selênio 34 **mcg** = 62 %, A 67 %), ordem e nomes FDA, folato em DFE, fenólicos como subitem do extrato,
sem "Calories 0", sem logo da FDA, sem "prevent infections / anti-inflammatory / higher absorption", excipientes padrão ImunoFosfo,
aviso de alergia a produtos das abelhas. Lote 5124PEUS (portal: slug propolis_extract).
**Código de barras PROVISÓRIO:** 7898670102512 (EAN brasileiro do rótulo antigo) — Propolis Extract não está na lista da GS1.

## Vitamins & Minerals Premium (15/12/2026) — `produtos/multivitamin.json`
Cor lavanda (hue 244). Símbolo flor-da-vida vetorizado do .ai (assets/mv_flor.svg: marca-d'água + ícone da faixa).
Faixa (`faixa_desenho: "multi"`, multi_faixa.js): ácido ascórbico (vitamina C) na vaga 1; na vaga 2, "ladrilhos" de tabela
periódica Ca · Mg · Fe · Zn · Se ligados por pontilhado (HTML → contorno; Zn com borda vermelha de destaque); armazenamento na faixa.
Correções: o .ai tinha %VD pelos valores da **Anvisa (RDC 269)** e unidades erradas (A "155 mg", D "3.3 mg", B12 "2.0 mg").
Agora %VD da FDA: A 155 mcg 17 %, C 40 mg 44 %, D 3.3 mcg (132 IU) 17 %, E 6.7 mg 45 %, folato 224 mcg DFE (132 mcg ác. fólico) 56 %,
cálcio 43 %, ferro 51 %, iodo 67 %, magnésio 48 %, zinco 64 %, selênio 62 %; folato antes da B12 (ordem FDA); aviso de ferro
(21 CFR 101.17(e)); sem logo da FDA, sem "higher absorption", "ultra concentrated" e "chelated minerals"; "nanotechnology" com grafia certa.
Selo Nano da faixa removido (lugar do armazenamento) — a nanotecnologia está na pílula. UPC 00199284974982. Lote 65814VMUS (slug multivitamin).
- 15/12 (Jaderson: tabela "praticamente ilegível"): Supplement Facts em **duas colunas** (`facts_dividir: 13` → vitaminas | minerais,
  cada lado com seu cabeçalho Amount/%DV, separados por fio) e coluna esquerda mais larga (`largura_esq: 1300`). Fonte da tabela
  28 pt na arte (antes 20,6). Nomes curtos permitidos pela FDA (Thiamin, Riboflavin, Niacin) e Vitamin D sem o "(132 IU)" opcional.
- 15/12: logo AMERICA NUTRITION na cor do nome do produto (`cor_logo`, nova opção do kit: pinta a zona do logo, menos as barras vermelhas do E).

## ImunoFosfo Kids (16/12/2026) — `produtos/imunofosfo_kids.json` — **formato próprio 11,5 × 4,5 cm**
Mesmo estilo V7, na proporção do rótulo Kids (2,556:1). Fluxo em duas etapas:
1. `node v7kit.js produtos/imunofosfo_kids.json` → rótulo V7 normal (4251,97 × 1984,25);
2. `LIM_L=1490 node alarga.js <v7.svg> <saida.svg> 5070.85 325.984 127.559` → alarga para viewBox 5070,85 × 1984,25 e
   tamanho final 325,984 × 127,559 pt (11,5 × 4,5 cm). A coluna esquerda fica; o centro anda metade do acréscimo; a direita anda
   tudo; fundo e faixas esticam na horizontal e os desenhos da faixa (molecula_1/2) são "desesticados". Cada deslocamento é feito
   em coordenadas da página (P⁻¹·X·P), por isso funciona dentro de grupos escalados e com clip. `LIM_L` = fronteira esquerda/centro
   (1490 quando `largura_esq` passa de ~1300). Prévia: `node previa_larga.js <svg> <png> 5070.85`.
Kit: `nome_cores` (uma cor por letra, IMUNO/FOSFO nas cores da marca Kids), `nome_y`; marca-d'água = silhueta das crianças
(assets/kids_criancas.svg, extraída do vetor do .ai). Pílula KIDS colorida | TANGERINE FLAVOR · DROPS.
Dados: 1 mL (20 gotas)/dia = 10 + 10 gotas, 30 porções (o .ai dizia 20), a partir de 3 anos, sabor tangerina. Facts: niacin 12 mg 75 %,
B12 **3.6 mcg** 150 % (o .ai dizia "3,6 mg 100 %"), zinc 6 mg 55 % (Jaderson: zinco é 6 mg; o .ai dizia 14 mg 200 %),
phosphoethanolamine 500 mg †. Removidos: "Seal the cells membrane integrity", "Liquid food", calorias/gordura/sódio zerados.
**Pendente:** "Other ingredients" da fórmula líquida (no rótulo está "[A CONFIRMAR]"). %VD pelos valores de adulto/4+ anos.
UPC 00199874024929. Lote 10235KUS (portal: slug imunofosfo_kids).
- **16/12 — substituído pela versão "pequena"** (Jaderson: "o rótulo é bem pequeno, precisamos adaptar os textos para serem legíveis;
  a parte de baixo precisa seguir o tom original, mais azul bebê"). O V7 alargado dava texto de ~2 pt no tamanho real.
  Novo gerador `kids_pequeno.js` (`node kids_pequeno.js produtos/imunofosfo_kids_p.json`): composição própria para 11,5 × 4,5 cm no
  visual V7 (faixas da V7 recoloridas em azul bebê, rede pontilhada, logo, selo, caixa de facts, títulos com traço vermelho,
  caixa branca do código). Tamanhos no real: tabela 4,1 pt, texto corrido 3,6 pt (o .ai original ~3,5–4 pt), código de barras
  20,4 mm de largura (o original tinha ~13 mm), QR do lote 7,5 mm. Saiu o QR "scan for more info" (o QR do lote já abre o portal
  com a ficha completa), a lista "Why", os ícones, os cards e o selo Nano. Nome e EXP/LOTE em texto vivo. 0 máscaras, 0 imagens.
- 16/12 (Jaderson: "não gostei do visual" → perdeu a cara do V7 + organização ruim; base = layout do Kids original):
  `kids_pequeno.js` refeito na **disposição do Kids original** — facts V7 à esquerda com o QR do lote num cartão por cima da
  faixa e "Other ingredients" ao lado; no centro logo + selo, DIETARY SUPPLEMENT, IMUNO FOSFO colorido, pílula
  PHOSPHOETHANOLAMINE · BIOIDENTICAL, KIDS colorido inclinado e as crianças no morrinho ao fundo; à direita caixas
  Suggested use / Warning / Distributed by (com o código de barras dentro); faixa V7 (ondas, hexágonos, linha vermelha,
  molécula) em azul bebê com degradê, destaques no meio, armazenamento e caixa branca EXP/LOTE (texto vivo). Versão anterior
  guardada como kids_pequeno_v1.js (só no rascunho).
- 16/12 (Jaderson preferiu o visual da 1ª versão pequena; a disposição "Kids original" foi descartada): `kids_pequeno.js` volta à
  1ª versão com 3 ajustes — (1) QR e código de barras sem caixa branca, alinhados na coluna direita abaixo do distribuidor, e
  EXP/LOTE em branco dentro da faixa (texto vivo); (2) crianças como vetor ANTES da faixa, descidas para o morro "sair" da faixa
  (sem branco entre eles e a faixa); (3) nome IMUNO FOSFO em azul-marinho do V7 (#1F4392), o colorido fica só no KIDS da pílula.
- 16/12 (Jaderson: "fosfoetanolamina tem que colocar na tabela o mesmo do ImunoFosfo, sem citar fosfoetanolamina — cálcio,
  fósforo, zinco e magnésio"): tabela do Kids = blend de 500 mg/mL na mesma proporção do ImunoFosfo (650 mg = Ca 299,2 +
  P 288,1 + Mg 55 + Zn 7,7) × 500/650 → Ca 230,2 mg 18 %, P 221,6 mg 18 %, Mg (as oxide) 42,3 mg 10 %, Zn 6 mg 55 % (bate com os
  6 mg informados), + niacina 12 mg 75 % e B12 3,6 mcg 150 %. Cabeçalho "Proprietary blend: 500 mg per mL". Faixa: "Bioidentical
  formula · 500 mg per mL". Ficha do portal atualizada sem citar fosfoetanolamina.
- 16/12: Other ingredients (Jaderson): "Purified water, glycerin, tangerine flavor, potassium sorbate (preservative)." — sai o
  "[A CONFIRMAR]"; ficha do portal com os mesmos ingredientes. `kids_pequeno.js` também exporta `tabela_<slug>.svg`: só a caixa
  do Supplement Facts, vetor, no mesmo tamanho real do rótulo (34,0 × 24,1 mm).
- 16/12: tabela avulsa refeita em **#6083BB** (azul do Kids original; `tabela_cor`) com o "Other ingredients" embaixo
  (`tabela_com_ingredientes`), 34,0 × 29,4 mm. Nova saída `faixa_superior_<slug>.svg`: só a faixa de cima, 115 × 1,27 mm
  (canvas cortado na altura do desenho; `faixa_sup_h`). O rótulo completo continua com a tabela em azul-marinho.

## ImunoFosfo Kids — VERSÃO OFICIAL (finalizada pelo Jaderson no Illustrator, 16/12/2026)
`oficiais/imunofosfo_kids_2026_oficial.ai` (+ `.png` de prévia). 11,5 × 4,5 cm. Base de referência para o Kids daqui em diante.
Montagem: layout do Kids original (morros/nuvens azul bebê, crianças, nome colorido com confetes, KIDS inclinado, QR "scan for
more info" no cartão azul à esquerda, faixa azul #6083BB embaixo) + peças geradas aqui: tabela em #6083BB com Other ingredients,
faixa superior V7 azul bebê, coluna direita Suggested use / Warning / Distributed by, código de barras + QR do lote sem caixa.
Conferido no arquivo: QR do lote → batch?l=10235KUS; QR esquerdo → qrco.de/befV62; UPC lê 199874024929.
Pontos levantados (16/12): sem EXP/LOTE impresso no arquivo; "NET WEIGHT 1 OZ (30 ML)" em líquido deveria ser "NET 1 FL OZ (30 mL)".

## ImunoFosfo Liquid (16/12/2026) — `produtos/imunofosfo_liquid_p.json` — 11,5 × 4,5 cm (mesma proporção do Kids)
Gerado com `kids_pequeno.js` (novas opções: `marca_svg`/`marca_largura`/`marca_cx`, `pilula_esq_html`, `mapa_faixa` identidade =
faixas no azul-marinho original da V7). Chama da V7 como marca-d'água atrás do nome; pílula "💧 LIQUID | NANO MICRONIZED".
Tabela igual à do Kids (mesma fórmula 500 mg/mL: Ca 230,2 · P 221,6 · Mg 42,3 · Zn 6 mg · niacina 12 mg · B12 3,6 mcg) — o .ai
antigo dizia zinco 14 mg 200 % e B12 "3,6 mg". Uso: adultos, 20 gotas (1 mL) 3× ao dia depois das refeições (base Serena/Samuel).
Other ingredients ASSUMIDO = Kids sem o aroma (água purificada, glicerina, sorbato de potássio) — confirmar com o Jaderson.
Removidos: logo FDA, "Seal the cells membrane integrity", "Liquid food", "Vitamin source", calorias/gordura/sódio zerados,
"Net weight" (líquido = NET 1 FL OZ (30 mL)). UPC 00199874735573. Lote 10573IFLUS (portal: slug imunofosfo_liquid).
- 16/12: caixa do código igual à que o Jaderson fez no Kids oficial (`codigo_caixa: true`): borda clara #C9D5EC arredondada,
  barras + dígitos, EXP e LOT (texto vivo, preto) embaixo das barras, QR do lote + "SCAN TO VERIFY YOUR BATCH" à direita.
- 16/12: "Niacin (vitamin B3)" no Kids e no Liquid (rótulo, tabela avulsa e portal). **Liquid = Kids + 40 % de cada ingrediente**
  (Jaderson): blend 700 mg/mL; niacina 16,8 mg 105 %, B12 5 mcg 208 %, Ca 322,3 mg 25 %, P 310,2 mg 25 %, Mg 59,2 mg 14 %,
  Zn 8,4 mg 76 %; faixa "700 mg per mL". Nome IMUNO/FOSFO = Condor Medium (texto vivo `Condor-Medium, Condor`, peso 500).

## ImunoPet (16/12/2026) — `produtos/imunopet_p.json` — 11,5 × 4,5 cm (mesma proporção do Kids/Liquid)
Verde #006050 (faixas V7 recoloridas em verde via `mapa_faixa`), cão + gato vetorizados do .ai (assets/pet_caes_gato.svg) como
marca-d'água, pílula "💧 LIQUID | NANO MICRONIZED", "PET SUPPLEMENT" no lugar de DIETARY SUPPLEMENT (`categoria`), tabela
"Pet Supplement Facts" SEM coluna de %VD (`sem_dv`; os valores diários são humanos, não valem para animais), "Amount per mL".
Fórmula ASSUMIDA = Kids (500 mg/mL; o .ai antigo tinha a mesma composição do Kids antigo) e other ingredients = Liquid — confirmar.
Uso: 1 gota/kg/dia para pets até 15 kg, máx. 15 gotas/dia. "For animal use only." UPC 00199874444666. Lote 6224IPUS (slug imunopet).
- 16/12: patinhas na faixa de baixo do ImunoPet (`patas` [x, y, tamanho, rotação], `pata_cor` #3A8071 chapado): vetor da pata do
  rótulo antigo (assets/pet_pata.svg, potrace do render — no .ai elas estão dentro de máscaras), em duas fileiras alternadas
  acima da linha vermelha, no espaço livre à direita e entre o armazenamento e o texto central.

## ImunoFosfo Vegan 90 cápsulas (16/12/2026) — `produtos/imunofosfo_vegan.json` — V7 150 × 70
Igual ao ImunoFosfo 90 (mesma tabela, cards 90 / 650 mg / 1.950 mg, selo Nano), trocando: cápsula vegetal HPMC no Other
ingredients, pílula verde "🌿 VEGAN | NANO MICRONIZED", "Vegan capsule · Plant-based (HPMC)" no Why. Removidos do .ai antigo:
logo FDA, "Encapsulated in Nulab, an FDA-certified laboratory" (a FDA não certifica laboratórios), "caps with patented exclusive
formula", "Seal the cells membrane integrity", "All natural", "Phosphoethanolamine 1950 mg" na tabela. Kit: `exp_fonte`/`exp_x`
(EXP/LOTE menores para lote longo). UPC 00199284295551. Lote 10223IMVUS (portal: slug imunofosfo_vegan).
- 16/12: E do logo em verde (`cor_e_logo`, nova opção do kit: troca só as barras vermelhas do E) e selo redondo "100% VEGAN"
  inclinado ao lado do nome (html_extra: folha + VEGAN / CAPSULES, texto curvo "PLANT-BASED • GELATIN-FREE • 100% VEGAN •"),
  no lugar da pílula verde; pílula volta a "NANO MICRONIZED" como no 90.
- 16/12 (Jaderson: selo "grosseiro"): selo refeito em traço fino — círculo branco com aro verde duplo fino, folha em linha,
  "VEGAN / CAPSULES" e texto curvo "PLANT-BASED · GELATIN-FREE · HPMC CAPSULE ·", menor (260 pt) e sem inclinação.
- 16/12 (Jaderson): selo saiu; centro volta à 1ª versão (pílula verde "🌿 VEGAN | NANO MICRONIZED"); na fileira de ícones,
  "MADE IN USA" (repetido no selo do logo e no Why) virou "VEGAN CAPSULES" com folha em traço fino verde — nova opção do kit
  `apagar_zonas` [[x0,y0,x1,y1]] apaga elementos da V7 numa área (aqui o 1º ícone + legenda) e o html_extra desenha o novo.
- 16/12 (Jaderson): o "mg" dos cards do centro passa a usar o azul do nome do produto (`cor_mg` → `cor_nome` → PAL.NOME;
  antes era PAL.BLUE, mais claro). Vale para os próximos rótulos gerados pelo kit.

## ImunoFosfo Plus 180 cápsulas (16/12/2026) — `produtos/imunofosfo_plus.json` — **21 × 7,5 cm** (2,8:1)
V7 do ImunoFosfo 90 com 180 cápsulas / 60 porções, pílula "+PLUS (vermelho) | NANO MICRONIZED", Why "180 capsules · 60 servings".
Fluxo: `node v7kit.js produtos/imunofosfo_plus.json` (coluna esquerda `largura_esq` 1350 — não passa do selo do logo em 1435)
→ `LIM_L=1430 node alarga.js <v7.svg> <saida.svg> 5555.9 595.276 212.598` (novo env `DC` opcional para o deslocamento do centro)
→ `node previa_larga.js <svg> <png> 5555.9`. `tarja_rep` 19 para a faixa de texto chegar ao fim.
Removidos do .ai antigo: lista de alegações ("No side effects, safe for continuous use", "Immune balance…", "Enhances natural
energy…"), logo FDA, "Encapsulated in Nulab, an FDA-certified laboratory", "patented", "Seal the cells…", "All natural",
"Phosphoethanolamine 1950 mg". UPC 00199284665736 (todas as variantes em cápsula). Lote 10184IMFPUS (slug imunofosfo_plus).
**Recomposição larga (16/12/2026, pedido "colunas e centro maiores").** Depois do `alarga.js`, rodar
`KEEP_HTML=1 node v7kit.js produtos/imunofosfo_plus.json` (guarda `_conteudo_<slug>.html`) e
`node refaz_largo.js <alargado.svg> _conteudo_imunofosfo_plus.html <saida_21x7.svg> produtos/plus_largo.json`:
coluna esquerda refeita na largura (tabela em cima ×2,62, blocos em 2 colunas), Why em 3 colunas ×2,75, aviso FDA em largura
total, ícones espalhados ×1,18, empresa e caixa do código lado a lado, centro ×1,09, rede pontilhada ×0,74 (continua centralizada).
Vãos da coluna direita são distribuídos até `pe` (1560). Conferido: QR lote/meio, UPC 199284665736, 0 máscaras visíveis, 0 imagens.
Ajustes (16/12/2026): armazenamento embaixo em largura total; moléculas da faixa simétricas ao QR (`moleculas.d` 900);
`alarga.js` agora move a rede pontilhada inteira com o centro (antes rasgava a arte vetorial em L/C/R e esticava 30% a camada
cinza da V7 — um `<g opacity>` com `<use>` de página inteira); no `refaz_largo.js` as duas camadas recebem a mesma transformação
e a rede se ajusta sozinha ao vão entre as colunas (`rede.margem` 150).

## D3 with K2, A and E 50,000 IU (18/12/2026) — `produtos/d3_50000.json`
Feito a partir do D3 diário (mesma cor, faixa e marca-d'água). Rótulo antigo de referência em `oficiais/d3_50000_antigo.svg`.
Saída: `saida/d3_50000/rotulo_d3_50000_v7.svg` + `previa_d3_50000.png`. UPC 1 99874 84347 6 (GTIN 00199874843476, lista GS1),
lote 5845D50US, EXP 12/2028. Ícone da faixa = selo "D3 VITAMIN with K2, A and E" do rótulo antigo vetorizado (`assets/d3_50000_sol_logo.svg`).
Decisões do Jaderson: **12 cápsulas** (o antigo dizia 30; Shopify e Serena já diziam 12), vitamina E **536 mg** mantida.
Correções em relação ao antigo:
- "UI" → "IU"; "50.000" → "50,000". Vitamina A e E só em unidades métricas (3,000 mcg RAE; 536 mg). A FDA só aceita UI
  opcional entre parênteses para a vitamina D.
- Saíram o "500 mg per caps" (não fecha com 536 mg de vitamina E por cápsula), o "Higher absorption", o logo da FDA e a
  nota "Percent Daily values are based on a 2,000 calorie diet" (só vale quando a tabela tem macronutrientes).
- Alegações de estrutura/função com asterisco e o aviso DSHEA completo ("These statements have not been evaluated…").
- "Distribuited by" → "Distributed by:". Telefone e e-mail no padrão dos V7: +1 (347) 222-5493, contact@americanutrition.us.
- Other ingredients no padrão da cápsula. O antigo citava "colorant", mas a cápsula não tem corante (Jaderson,
  18/12), então a lista padrão está certa.
- Advertência própria de dose alta semanal: não tomar todo dia, não somar com outra vitamina D, cuidado com anticoagulantes (vitamina K).
- Ajustes pedidos pelo Jaderson (18/12): nome mais encorpado com `nome_contorno: 7` (traço na cor do nome; a Condor
  Medium continua texto vivo no Illustrator); `why_gap: 11` para o "GMP-certified facility" não encostar na linha;
  faixa própria `faixa_desenho: "d3_semana"` (`faixaD3Semana` em `d3_faixa.js`): α-tocoferol (vitamina E, cromanol
  + cauda fitila) à esquerda e "uma por semana" (7 dias numa linha, o do meio é um sol) à direita.

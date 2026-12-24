# Auditoria dos 14 rótulos oficiais (18/12/2026)

Conferidos os arquivos desta pasta (os 14 da tabela do `README.md`), renderizados em alta resolução. Base: FDA,
21 CFR 101.36 (Supplement Facts), 101.5 (nome do responsável) e 101.17(e) (ferro), conferida no texto da norma
(Cornell LII). Também GS1 e FALCPA (alergênicos). Não é parecer jurídico. Os pontos de Anvisa, MAPA e do
ingrediente principal pedem um consultor regulatório.

## O que está certo em todos

- %VD batem com os valores da FDA em todas as tabelas (todas as linhas recalculadas).
- Ordem dos nutrientes no padrão FDA (A, C, D, E, tiamina... cálcio, ferro, iodo, magnésio, zinco...).
- Dígito verificador de todos os UPC confere, e os números impressos batem com os arquivos.
- EXP 12/2028 e lote em todos.
- Advertência do ferro (Life Hair, Vitamins & Minerals) com o texto da 101.17(e).
- Alergia a produtos das abelhas nas duas própolis.
- Aviso da FDA (DSHEA) presente onde há alegação com asterisco.
- Quantidade líquida no painel frontal.
- Endereço e telefone nos EUA (exigido para relato de evento adverso).

## A. Corrigir antes de imprimir

### A1. Letra da tabela abaixo do mínimo (todos os 14)

Medido no tamanho real de impressão (altura da maiúscula, margem de erro de uns 15%):

| Rótulo | Tamanho real | Área aprox. | Mínimo FDA | Medido |
|---|---|---|---|---|
| ImunoFosfo 90/60/Phase One/Vegan, D3, Omega 3, Green Propolis | 150 × 70 mm | 16,3 pol² | 6 pt | 3,1 a 3,3 pt |
| Life Hair (15 ingredientes), Propolis Extract (16), Vitamins & Minerals (22) | 150 × 70 mm | 16,3 pol² | 4,5 pt (mais de 8 ingredientes e menos de 20 pol²) | 2,5 a 3,0 pt |
| ImunoFosfo Plus | 210 × 75 mm | 24,4 pol² | 6 pt | 3,9 pt |
| Kids, Liquid, ImunoPet | 115 × 45 mm | 8,0 pol² | 4,5 pt | cerca de 4,1 pt |

Regra: 101.36(e) (8 pt) e (i)(2) (pacotes pequenos). A área conta toda a superfície que pode ter rótulo; o rótulo foi
usado como aproximação. Para chegar ao mínimo, a tabela precisa de cerca do dobro do tamanho atual nos rótulos V7.

### A2. Tabela do ImunoFosfo em cápsulas (90, 60, Phase One, Vegan, Plus)

- Valores **por cápsula** com porção de 3 (ou 6) cápsulas. A FDA exige "Amount Per Serving"; por cápsula só como
  coluna extra à direita (101.36(b)(2)(i)(A) e (e)(9)(i)). Por porção de 3 cápsulas: cálcio 897,6 mg 69%,
  fósforo 864,3 mg 69%, magnésio 165 mg 39%, zinco 23,1 mg 210%. Phase One (6 cápsulas): o dobro.
- "Calories 0" não pode aparecer (101.36(b)(2)(i): nutriente que pode ser declarado como zero não é declarado).
- "Proprietary blend: 650 mg per caps": vitaminas e minerais com %VD ficam fora do blend, na lista normal
  (101.36(c)(1)). Do jeito que está, a tabela é uma lista de minerais com um título de blend.

### A3. Origem dos ingredientes não declarada

Cada nutriente precisa da fonte, na tabela ("as ...") ou na lista de ingredientes (101.36(d)). Faltam:
- **Linha ImunoFosfo** (cápsulas, Kids, Liquid, Pet): de onde vêm o cálcio e o fósforo (nas líquidas também a niacina e
  a B12). O ingrediente que fornece cálcio e fósforo não aparece em nenhum lugar do rótulo.
- **Vitamins & Minerals:** só o folato tem fonte (ácido fólico). Os outros 21 nutrientes não têm.
- **Life Hair:** tiamina, riboflavina, niacina, biotina, ferro, zinco, selênio, silício.
- **Propolis Extract:** tiamina, riboflavina, niacina, biotina, zinco, selênio.
- **Green Propolis:** riboflavina.

### A4. Falta "Distributed by" (11 rótulos)

Nos rótulos V7 (ImunoFosfo 90/60/Phase One/Vegan/Plus, D3, Life Hair, Omega 3, Green Propolis, Propolis Extract,
Vitamins & Minerals) aparece só "AMERICA NUTRITION L.S. LLC". Quem não fabrica precisa da qualificação
("Distributed by" ou "Manufactured for"), pela 101.5(c). Kids, Liquid e ImunoPet já têm.

### A5. Omega 3: espécie do peixe

"Contains: fish" precisa nomear a espécie (ex.: "Contains: fish (anchovy, sardine)"), pela FALCPA.

### A6. Doses acima do limite seguro (UL)

- **Phase One:** 6 cápsulas por dia = **46,2 mg de zinco por dia** (UL de adulto: 40 mg).
- **Liquid:** 3 mL por dia = **50,4 mg de niacina por dia** (UL de niacina suplementar: 35 mg).
- **Kids:** "3 anos ou mais", mas os %VD são de adulto e 4+ anos. Para quem tem 3 anos a FDA pede a coluna de
  1 a 3 anos (101.36(b)(2)(iii)), e 12 mg de niacina passam do UL de 1 a 3 anos (10 mg). Caminho mais simples:
  "Children 4 years and older".

### A7. Mesmo código de barras para quantidades diferentes

ImunoFosfo 42, 60, 90 e 180 cápsulas usam o mesmo UPC 199284665736. Pela GS1, quantidade líquida diferente pede
GTIN diferente (o caixa e os marketplaces tratam como o mesmo item). Vegan já tem o próprio.

**Decisão (18/12/2026):** o Jaderson decidiu manter os códigos de barras como estão. O item fica fechado. Se um dia
entrar em varejo físico ou marketplace que exija GTIN por item, ele volta a valer.

## B. Ajustes menores

- Unidades da FDA: vitamina A em **mcg RAE** (D3, Life Hair, Propolis Extract, Vitamins & Minerals); niacina em
  **mg NE** (Life Hair, Propolis Extract, Vitamins & Minerals, Kids, Liquid).
- Green Propolis: "10 mg vitamin E (as dl-alpha tocopheryl acetate)" dá 67% só se os 10 mg forem de alfa-tocoferol.
  Se forem 10 mg do composto sintético, equivalem a cerca de 4,5 mg (30%). Conferir com o fornecedor.
- Liquid: "ONCE OPENED ,CONSUME" (espaço antes da vírgula) e falta o ponto depois de "MOISTURE". O Kids também está
  sem o ponto depois de "MOISTURE".
- Kids: "60 DAYs." e "Niacin(Vitamin B3)" (mantidos por decisão de 16/12).
- ImunoFosfo Plus: a fórmula é idêntica à do 90 (650 mg por cápsula, mesma tabela). "Plus" sugere fórmula reforçada.
- Códigos do Omega 3 (199877010257) e do Propolis Extract (199284325487): o último dígito foi calculado aqui.
  Confirmar na GS1 que esses GTINs estão cadastrados.
- Logo MEG-3 no Omega 3: é marca de um fornecedor de óleo de peixe. Usar só se o óleo for MEG-3 e houver autorização.
- "GMP certified", "Lab tested every batch", "Purity report for every batch", "Nano micronized/Nanotechnology",
  "Made in USA" (regra da FTC: tudo ou quase tudo nos EUA): ter os documentos que comprovam.
- Alegações com asterisco (D3, Life Hair, Omega 3, Green Propolis, Propolis Extract, Vitamins & Minerals): a FDA pede
  notificação em até 30 dias depois de começar a vender (101.93).

## C. Fora da arte: decisões regulatórias

- **Anvisa:** os rótulos estão em inglês, no padrão americano. Para venda a partir de estoque no Brasil, a Anvisa
  pede rótulo em português, tabela nutricional brasileira, dados do importador e só ingredientes e alegações da lista
  permitida para suplementos. A fosfoetanolamina não está nessa lista. Isso não se resolve no desenho do rótulo.
- **ImunoPet:** nos EUA, suplemento animal não é "dietary supplement" (DSHEA vale só para humanos) e "Pet Supplement
  Facts" não é formato oficial (referência: NASC e AAFCO). No Brasil, produto para animais é com o MAPA.
- **Ingrediente principal da linha ImunoFosfo:** a tabela mostra cálcio, fósforo, magnésio e zinco e não diz de que
  ingrediente vêm cálcio e fósforo (A3). Pela FDA, todo ingrediente dietético precisa ser declarado. Se for
  fosfoetanolamina, ela precisa aparecer, e pode exigir notificação de novo ingrediente (NDI).

## Correções aplicadas

### 18/12/2026 — ImunoFosfo em cápsula (90, 60, Phase One, Vegan, Plus): itens A2, A3 e A4

Arquivos em `ajustados/` (SVG + prévia PNG), gerados por `../ajusta_tabela_imuno.js` a partir dos oficiais. Os
originais ficaram intactos. **Replicar no Illustrator antes de imprimir.**

- Tabela por porção ("Amount Per Serving"), sem "Calories 0" e sem "Proprietary blend". Origem de cada mineral no
  estilo da tabela de referência, sem a palavra "phosphoethanolamine" (decisão do Jaderson).
- Quantidades: 650 mg de complexo por cápsula (Jaderson), na proporção da referência (540 mg: Ca 6 %, P 6 %, Mg 1 %,
  Zn 7 % VD, lidos com os VD atuais da FDA) × 650/540.

| | 3 cápsulas (90, 60, Vegan, Plus) | 6 cápsulas (Phase One) |
|---|---|---|
| Calcium (as calcium 2-aminoethyl phosphate) | 282 mg · 22 % | 563 mg · 43 % |
| Phosphorus (from 2-aminoethyl phosphate) | 271 mg · 22 % | 542 mg · 43 % |
| Magnesium (as magnesium 2-aminoethyl phosphate) | 15 mg · 4 % | 30 mg · 7 % |
| Zinc (as zinc 2-aminoethyl phosphate) | 2.8 mg · 25 % | 5.6 mg · 51 % |
| 2-Aminoethyl Phosphate Complex | 1,950 mg · † | 3,900 mg · † |

- Com esses valores, o Phase One fica em 5,6 mg de zinco por dia (o item A6, zinco acima do UL, deixou de existir).
- "Distributed by:" acima de AMERICA NUTRITION L.S. LLC nos 5.
- Tamanho da letra da tabela mantido como no rótulo (decisão do Jaderson); o item A1 continua como risco registrado.
- Os valores de minerais são calculados a partir da tabela de referência. A FDA cobra que o produto tenha pelo menos o
  declarado: uma análise de minerais de um lote confirma.

### 18/12/2026 — Kids, Liquid e ImunoPet: itens A2, A3, A6 e ajustes menores

Arquivos em `ajustados/` (SVG + prévia PNG), gerados por `../ajusta_liquidos.js` a partir dos oficiais. **Replicar no
Illustrator antes de imprimir.** Decisões do Jaderson: minerais só do complexo (mesma proporção do ImunoFosfo),
niacina = niacinamide, B12 = methylcobalamin, Liquid 2× ao dia, "Store away" para a faixa onde faltar espaço.

| Por mL | Kids (500 mg) | Liquid (700 mg) | ImunoPet (500 mg, sem %VD) |
|---|---|---|---|
| Niacin | 12 mg · 75 % | 16.8 mg · 105 % | 12 mg |
| Vitamin B12 | 3.6 mcg · 150 % | 5 mcg · 208 % | 3.6 mcg |
| Calcium | 72 mg · 6 % | 101 mg · 8 % | 72 mg |
| Phosphorus | 69 mg · 6 % | 97 mg · 8 % | 69 mg |
| Zinc | 0.7 mg · 6 % | 1.0 mg · 9 % | 0.7 mg |
| 2-Aminoethyl Phosphate Complex | 500 mg · † | 700 mg · † | 500 mg |

- Magnésio fora da tabela: dá 1 % do VD, e abaixo de 2 % a FDA manda não declarar (101.36(b)(2)(i)). No Pet saiu
  também, para a tabela caber. O magnésio continua citado nos ingredientes (sais do complexo).
- A origem dos nutrientes foi para "Other ingredients" (cabe só assim nesses rótulos; 101.36(d) permite):
  "Purified water, 2-aminoethyl phosphate complex (calcium, magnesium & zinc salts), glycerin, niacinamide,
  [tangerine flavor,] potassium sorbate (preservative), methylcobalamin." **Ordem por peso a confirmar com o fabricante.**
- Liquid: "20 drops (1 mL) **2 times** a day" (niacina 33,6 mg/dia, abaixo do UL de 35 mg); "Store away" foi para a
  faixa de baixo, em branco, já sem o erro de vírgula; caixa da tabela 3,4 pt mais alta.
- Kids: "Children **4 years** and older" (para 3 anos a FDA pediria a coluna de 1 a 3 anos, e a niacina passaria do UL);
  caixa da tabela 4,1 pt mais alta; cartão do QR "scan for more info" a 78 % (canto de baixo à esquerda fixo).
- ImunoPet: tabela mais compacta (a caixa ficou 4 pt mais baixa); título e ingredientes subiram.
- **A mudar fora do rótulo (pedir OK antes):** a Serena e o site ainda falam Liquid 3× ao dia e Kids a partir de 3 anos.

### 18/12/2026 — Omega 3: itens A3, A4 e A5

`ajustados/omega3.svg` (+ PNG), gerado por `../ajusta_omega3.js`. **Replicar no Illustrator antes de imprimir.**
- Tabela: "Vitamin E (as d-alpha tocopherol)" (Jaderson) e "Fish Oil (from anchovies, sardines, mackerel, and herring)"
  (referência do Jaderson), EPA e DHA recuados como antes. Valores iguais.
- Alergênico (FALCPA): "**Contains: fish (anchovy, sardine, mackerel, herring).**" O parágrafo ganhou uma linha, e os
  blocos de baixo desceram 27, 15 e 5 un. (os vãos entre eles ficaram menores), sem encostar na faixa.
- "Distributed by:" acima de AMERICA NUTRITION L.S. LLC.
- Logo MEG-3 mantido: o Jaderson confirmou que o óleo é MEG-3 e há autorização.

### 18/12/2026 — D3 Vitamin with K2 and A: unidade e item A4

`ajustados/d3k2a.svg` (+ PNG), gerado por `../ajusta_v7.js d3k2a` (versão genérica do script do Omega 3).
- Vitamina A em "600 mcg RAE" (unidade da FDA). Os outros valores não mudaram.
- "Distributed by:" acima de AMERICA NUTRITION L.S. LLC.

### 18/12/2026 — Life Hair: itens A3, A4 e unidades

`ajustados/lifehair.svg` (+ PNG), `../ajusta_v7.js lifehair`.
- Origem dos nutrientes que faltavam, com as formas mais comuns (Jaderson, sem ficha do fabricante — **conferir com a
  ficha quando chegar**): thiamine mononitrate, niacinamide, D-biotin, ferrous bisglycinate, zinc bisglycinate,
  sodium selenite, silicon dioxide. Riboflavina não precisa ("riboflavin" é a própria fonte).
- Unidades: vitamina A em mcg RAE, niacina em mg NE. Valores e %VD iguais.
- "Distributed by:" acima de AMERICA NUTRITION L.S. LLC.
- Na Green Propolis, "Riboflavin" também já está certo (a fonte é a própria riboflavina): o item A3 dela cai.

### 18/12/2026 — Green Propolis: item A4

`ajustados/green_propolis.svg` (+ PNG), `../ajusta_v7.js green_propolis`. Só o "Distributed by:". A tabela já estava
certa: vitamina E = 10 mg de vitamina E ativa (Jaderson), riboflavina é a própria fonte.

### 18/12/2026 — Propolis Extract + Vitamins & Minerals: itens A3, A4 e unidades

`ajustados/propolis_extract.svg` (+ PNG), `../ajusta_v7.js propolis_extract`.
- Origem dos nutrientes com as formas da lista (Jaderson; **conferir com a ficha do fabricante**): retinol, ascorbic
  acid, cholecalciferol, tocopherol, thiamine mononitrate, niacinamide, pyridoxine, cobalamin, D-biotin, calcium
  pantothenate, zinc bisglycinate, sodium selenite.
- Vitamina A em mcg RAE, niacina em mg NE. Valores e %VD iguais.
- "Distributed by:" acima de AMERICA NUTRITION L.S. LLC.

### 18/12/2026 — Vitamins & Minerals: itens A3, A4 e unidades

`ajustados/multivitamin.svg` (+ PNG), `../ajusta_v7.js multivitamin`.
- A tabela em duas colunas não cabe a origem de cada nutriente na mesma linha. Por isso a origem foi para a lista de
  ingredientes (101.36(d) permite as duas formas). Ela traz as formas da lista do Jaderson: ferrous bisglycinate, zinc
  bisglycinate, niacinamide, d-alpha tocopheryl acetate, retinyl palmitate, cholecalciferol, cyanocobalamin, etc.
  **A ordem dos ingredientes é estimada pelo peso de cada um: confirmar com o fabricante.**
- Unidades: vitamina A em mcg RAE, niacina em mg NE e folato em mcg DFE (com "132 mcg folic acid"). Valores e %VD
  iguais.
- A tabela ficou mais baixa (linhas com passo fixo), a caixa encolheu junto. Os ingredientes passaram de 1 para 5
  linhas e os blocos de baixo desceram um pouco, com a advertência do ferro inteira acima da faixa.
- "Distributed by:" acima de AMERICA NUTRITION L.S. LLC.

Com isso os 14 rótulos estão ajustados. Continuam abertos (A7 foi fechado por decisão do Jaderson): a confirmação GS1 do
Omega 3 e do Propolis Extract, as fichas dos fabricantes (formas e ordem dos ingredientes) e os itens da parte C.
Antes de imprimir, cada mudança tem de ser repetida no arquivo do Illustrator.

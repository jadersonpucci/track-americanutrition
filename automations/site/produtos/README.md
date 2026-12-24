# Páginas de produto: suplemento, não remédio (14/12/2026)

Pedido do Jaderson, na sequência da página inicial (`../home/`). Tema publicado "America Nutrition - Concept 6.0.2"
(155877212332). As páginas de produto são landings próprias: o texto fica nos snippets `snippets/<produto>-lp.liquid`
(o `main-product` está desligado nos templates). Cada snippet tem um dicionário EN→PT que só traduz texto que esteja em
inglês no HTML; as trocas foram feitas em todas as ocorrências da frase (HTML e dicionário).

**ImunoFosfo Healing saiu da venda (14/12, pedido do Jaderson):** produto 8010080518316 em rascunho (some do site, das
coleções e da busca; estoque e histórico ficam; para voltar, status ativo). A Serena ganhou um adendo no prompt para
não oferecer nem gerar link (`../../serena-whatsapp/nodes/serena-config-adendos-prompt.md`). Sandbox: "não está
disponível no momento… procure um profissional de saúde".

**Pendente:** ImunoFosfo Diabetes (`lp-diabetes`), posicionado para diabetes; reposicionar ou tirar da venda.

## O que mudou

- **ImunoFosfo, Liquid e Kids** ([`rep_imuno.py`](rep_imuno.py)): mecanismo "Identifica · Elimina (apoptose) ·
  Reequilibra" virou "Natural · Pura · Diária"; "Como funciona" sem apoptose nem "células que não funcionam"; história
  sem "a pílula do câncer", sem o item da Lei 13.269/2016 e com título "A molécula que nasceu na USP"; protocolo
  "Preventivo" virou "Leve", sem "comorbidade" nem "Prevenir"; "Sem efeitos colaterais" e "Sem contraindicações"
  saíram (viraram "Sem excipientes" e uma orientação de procurar profissional); "Laboratório credenciado FDA" virou
  "Certificação GMP"; FAQ sem "imunomoduladoras", "modulação do sistema imunológico", "Ômega 3 potencializa";
  "única marca" virou afirmação simples. Kids: sem "sisteminha de defesa"/"imunidade infantil"; FAQ diz 3 anos para o
  Kids e 7 para as cápsulas (antes dizia só 7).
- **Demais** ([`rep_outros.py`](rep_outros.py)): Ômega 3 com a alegação aprovada de triglicerídeos (sem colesterol,
  coração, memória, imunidade); Green Propolis sem "escudo"/"defesa natural" (imunidade só pelas vitaminas C/E, zinco e
  selênio); Propolis Extract sem nenhuma alegação de imunidade (não tem vitaminas); Life Hair sem "queda de cabelo"
  (FAQ manda procurar dermatologista se a queda for intensa); Creatina/Gummy sem "coração e equilíbrio inflamatório";
  D3 com "se complementam" no lugar de "se potencializam" e sem "cuida do coração"; Vitamins & Minerals com as
  alegações de vitamina no formato permitido; ImunoPet sem "defesas"/"combate radicais livres"; "Turbine sua
  imunidade" virou "Complete sua rotina" em todos.
- **Descrições cadastradas e Google** ([`upd_prod.py`](upd_prod.py)): ImunoPet sem "Ação Antitumoral… câncer";
  Kids reescrita (sem "ficam frequentemente doentes", "sem efeitos colaterais"); Liquid sem "credenciado pelo FDA" e
  "sem efeitos colaterais"; Green Propolis sem "livre de efeitos colaterais"; Creatina reescrita com a alegação
  permitida de desempenho; Life Hair (estava "Zion Hair" e "estimula o crescimento capilar"); descrições do Google de
  ImunoFosfo, Liquid, Kids, Ômega 3, Propolis Extract, Creatina, Life Gummy, V&M e Life Hair.

Mantido de propósito: os avisos "não se destina a diagnosticar, tratar, curar ou prevenir"; alegações aprovadas de
vitamina D/C/A, zinco e selênio para o sistema imune; o depoimento citado na página da D3.

## Conferência

Antes de subir: contagem de `{% %}`, `{{ }}`, `<script>`/`<style>` igual e tags abertas/fechadas com a mesma diferença
de antes (só o item de 2016 saiu). No ar, as 14 páginas responderam 200, sem "Liquid error", com os textos novos e sem
nenhuma das frases antigas. Print no celular da história e do mecanismo do ImunoFosfo.

## Voltar atrás

`antes-20261214/snippets/` tem os 14 snippets como estavam e `antes-20261214/descricoes/` as descrições e os
metacampos de SEO (`global.description_tag` / `title_tag`). Para restaurar um snippet: PUT do asset
`snippets/<nome>.liquid` no tema 155877212332 com o conteúdo do arquivo.

## Cápsula tradicional não é vegana (15/12/2026)

O rótulo do ImunoFosfo lista "GELATIN" e a pergunta "O ImunoFosfo tem glúten ou lactose?" das landings do ImunoFosfo,
Liquid e Kids dizia "não contém ingredientes de origem animal, adequado para vegano". Agora: "não contém glúten nem
lactose. As cápsulas tradicionais são de gelatina, de origem animal. Para quem segue uma alimentação vegana, temos o
ImunoFosfo em cápsulas veganas." Conferido no ar nas três páginas. A Serena já dizia certo (gelatina no tradicional,
HPMC no Vegano). Creatina e Life Protein seguem como "veganas" (falam do próprio produto).

## Tabelas e doses alinhadas aos rótulos oficiais (16/12/2026)

- A seção "O que tem dentro" (`id="facts"`) de 10 LPs (ImunoFosfo, Kids, Liquid, ImunoPet, D3+K2+A, Vitamins & Minerals,
  Propolis Extract, Life Hair, Omega 3, Green Propolis) trocou o print antigo pelo recorte do rótulo oficial
  (tabela + Other Ingredients + uso sugerido + advertência). Imagens em `design/rotulos-v7/oficiais/tabelas_site/`,
  hospedadas como assets do tema (`assets/tabela-*.webp`). Os snippets **não interpretam Liquid** nesse trecho
  (um `{{ ... | asset_url }}` saiu cru e quebrou a imagem); por isso a URL do CDN vai absoluta no script.
- Doses corrigidas para o que está no rótulo:
  - Vitamins & Minerals: 2 → **3 cápsulas/dia**, frasco = **30 dias** (LP).
  - Propolis Extract: "1 a 2" → **2 cápsulas/dia**, texto cita 650 mg de própolis + vitaminas e minerais (LP e descrição).
  - ImunoPet líquido: "1 gota/kg até 12 kg, 12 gotas acima de 13 kg" → **1 gota/kg/dia até 15 kg, máx. 15 gotas** (LP e descrição).
  - D3+K2+A: descrição do produto 1 → **2 cápsulas/dia** (a LP já dizia 2).
- Protocolo das LPs do ImunoFosfo (cápsulas e Liquid) alinhado à base da Serena (Jaderson, 16/12): **Reforço**
  (6 cápsulas/dia ou 20 gotas a cada 3h, por 7 dias, "quando precisar", depois manutenção), **Manutenção** (3/dia ou
  20 gotas 3x ao dia, a dose do dia a dia) e **Leve** (2/dia ou 20 gotas 2x; a "Preventiva" da Serena, nome mantido
  da revisão de 14/12). Saíram "Choque", "Inicial", "Primeiros 7 dias" e "uma primeira semana para criar o hábito":
  o reforço deixou de aparecer como início obrigatório, igual à Serena (casos gerais começam na manutenção/leve).
  O reforço vale para qualquer versão; o rótulo do Phase One já diz "6 capsules per day for 7 days", os de cápsulas
  dizem "Use only as recommended by the company" e o do **Liquid não tem** essa frase (incluir na próxima impressão).
- Texto "1.950 mg de fosfoetanolamina" não mexido.
- Script: `troca_tabelas_doses.py` (pares com assert). Antes/depois em `antes-20261216/` e `depois-20261216/`.

## Doses do Liquid e idade do Kids pelos rótulos novos (18/12/2026)

Decisões do Jaderson, junto com a revisão dos rótulos (`design/rotulos-v7/oficiais/AUDITORIA_2026-12-18.md`):
- **Liquid:** manutenção = **20 gotas 2x ao dia** (era 3x). A niacina fica em 33,6 mg/dia, abaixo do limite seguro de
  35 mg. A fase **Leve** saiu, porque era igual (20 gotas 2x). O protocolo da LP ficou com 2 cartões (Reforço e
  Manutenção, classe `phases duas`, 2 colunas no computador e 1 no celular). O **reforço continua** (20 gotas a cada 3h
  por 7 dias), por decisão dele. Frasco = **~15 dias** (era ~10). Kits: Avulso ~15 dias, Kit 3 frascos ~45, Kit
  Trimestral (6) ~90, Kit 9 frascos ~135. Os nomes "Mensal/Bimestral" saíram porque não batiam mais com a duração.
- **Kids:** "a partir de **4 anos**" (era 3) na LP, na descrição do produto e no SEO.
- A pergunta "Quem pode tomar" do Liquid continua dizendo crianças a partir de 7 anos (não mexido).
- Script: `doses_rotulo_novo_20261218.py` (pares com assert). Antes/depois em `antes-20261218/` e `depois-20261218/`.
  Conferido no ar: 200, sem "Liquid error", sem "3x ao dia", "10 dias", "Rotina leve" nem "a partir de 3 anos".

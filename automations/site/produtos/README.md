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

# Auditoria: texto do site que pode ser lido como alegação de medicamento (16/12/2026)

Varredura de tudo que está público em americanutrition.com: 404 arquivos do tema publicado, 19 produtos,
37 páginas e 185 posts do blog. O ImunoFosfo Diabetes ficou de fora, a pedido. Script: `auditoria_alegacoes_scan.py`
(termos: câncer, tumor, quimio, tratar/tratamento, cura, combate, prevenção de doença, anti-inflamatório,
antitumoral, apoptose, "sem efeitos colaterais/contraindicações", nomes de doença etc.). Nada foi alterado.

## Feito em 16/12 (OK do Jaderson)

- `/pages/imunofosfo-combate-ao-cancer-existe` **despublicada** + redirecionamento 301 para `/products/imunofosfo-fosfoetanolamina-phospho`
  (redirect id 611676356780). Backup da página em `produtos/antes-20261216/pagina_combate_cancer.json`.
- **Phase One** reescrito (`produtos/reescreve_phaseone.py`, antes/depois em `produtos/antes|depois-20261216/`):
  sem câncer, "prevenção de doenças", "mais que um tratamento", "anti-inflamatória", "sem efeitos colaterais",
  "laboratório certificado pelo FDA" (virou certificação GMP) e "Protocolo de Choque" (virou Fase de Reforço).
  FAQ trocado pelo texto já revisado da LP do ImunoFosfo (inclusive a resposta errada "não contém ingredientes de
  origem animal / adequado para vegana" — as cápsulas são de gelatina). Desativados o contador aleatório
  "XXX pessoas comprando agora" e o countdown "Sale end in" (urgência falsa). Descrição do produto corrigida
  (42 cápsulas, 6/dia por 7 dias; antes dizia 90 cápsulas e 2 a 3/dia) e SEO sem "choque imunológico".
  Não conferido: o conteúdo do vídeo da seção "Sobre a fosfoetanolamina".

## Grave e no ar (situação original)

| Onde | Status | O que diz |
|---|---|---|
| `/pages/imunofosfo-combate-ao-cancer-existe` (template `page.imunofosfo-black`) | publicada, 200 | "A esperança para o combate ao câncer existe!", "combate direto às células cancerígenas", "prevenção e o suporte no tratamento do câncer", "sem efeitos colaterais… auxilia no combate ao câncer", "A combinação mais potente e única para o combate ao câncer". O próprio endereço já é a alegação. |
| `/products/imunofosfo-phase-one` (template `product.imunofosfo_phaseone`) | não listado, mas abre pelo link (noindex) | Mesmo texto da página acima + "Prevenção de doenças, inclusive o câncer", "Mais que um tratamento, o Protocolo Phase One…", "Antioxidante e anti-inflamatória", "sem tratamento doloroso, sem queda de cabelos, sem enjoos". |
| Blog (3 blogs, 185 posts publicados e no sitemap) | indexado | 83 posts citam câncer/tumor/quimio, vários ligando o ImunoFosfo ao câncer: "Câncer: o que é, como prevenir e o papel do ImunoFosfo como aliado", "Suplemento para apoio oncológico complementar seguro", "Suplemento para paciente oncológico", "Apoio nutricional em tratamento oncológico", "Suplementos interferem em quimioterapia?", "Feridas frequentes? Conheça o suplemento que acelera a cicatrização". Lista completa abaixo. |

## Médio e no ar

| Onde | O que diz |
|---|---|
| `/pages/fosfoetanolamina` | Seção "Fosfoetanolamina e câncer" + FAQ estruturado (Google) "Por que 'fosfoetanolamina câncer' é tão buscado?". E uma nota interna que vazou para a página: "Dica de SEO interna: crie um 'Hub de Estudos'…". |
| `/pages/ciencia-do-imunofosfo` | "Apoia o mecanismo natural pelo qual o organismo reconhece e recicla células disfuncionais"; "não possui contraindicações ou efeitos colaterais conhecidos". |
| 8 páginas de combo (`combo-*`, `kit-longevidade-premium`) | "Favorece a apoptose de células disfuncionais", "sem contraindicações conhecidas"; no Protocolo Intenso: "O combo de quem leva o tratamento a sério" / "Tratamento sério". |
| `/pages/imunofosfo` (template `page.imunofosfo-lp`) | Selo "Sem efeitos colaterais" e depoimentos "sinto a eficácia no meu sistema imunológico", "Tomo por prevenção". |
| Descrição do Vitamins & Minerals | "Fortalecimento do sistema imunológico", "reforço extra para o sistema imunológico" (vitaminas e minerais têm alegação aceita de "funcionamento normal do sistema imune"; vale só suavizar). |

## Ok

As LPs de produto revisadas em 14/12 só citam "tratar/curar" dentro do aviso "não se destina a diagnosticar,
tratar, curar ou prevenir qualquer doença". Ômega 3 usa a alegação aprovada de triglicerídeos. Creatina,
D3, Propolis, Life Hair, Green Propolis: sem problema.

## Fora do ar (não aparece, mas está no tema/loja)

Template antigo `product.2025-imunopet` ("ação antitumoral", "luta contra doenças") — o ImunoPet usa o 2026;
Carvão Ativado e ImunoFosfo Healing (rascunhos); barra "Dia Mundial de Combate ao Câncer" (desativada);
landing `imunofosfo_landing` (oculta, redireciona) com "o tratamento mais completo… para você se curar".

## Posts do blog que citam câncer, tumor ou quimio
| Menções | URL | Título |
|---|---|---|
| 43 | /blogs/fosfoetanolamina/cancer-o-que-e-como-prevenir | Câncer: o que é, como prevenir e o papel do ImunoFosfo como aliado |
| 42 | /blogs/blog-america-nutrition/principais-tipos-de-tratamentos-de-cancer | Principais tipos de tratamentos de câncer e como fortalecer a imunidade durante essa jornada |
| 34 | /blogs/fosfoetanolamina/cancer-o-que-como-prevenir-e-como-o-imunofosfo-pode-ser-um-aliado-fundamental | Câncer: O Que é, Como Prevenir e Como o ImunoFosfo Pode Ser um Aliado Fundamental |
| 27 | /blogs/blog-america-nutrition/cancer-de-pulmao-prevencao-sintomas-e-fatores-de-risco | Dia Mundial de Combate ao Câncer de Pulmão: prevenção, sintomas e fatores de risco |
| 22 | /blogs/fosfoetanolamina/suplementos-interferem-em-quimioterapia | Suplementos interferem em quimioterapia? Entenda |
| 22 | /blogs/fosfoetanolamina/cancer-colorretal-fatores-de-risco-e-prevencao | Câncer colorretal: conheça os fatores de risco e como se prevenir de um dos tipos mais comuns no Brasil |
| 22 | /blogs/blog-america-nutrition/cancer-de-ovario-sintomas-prevencao | Câncer de Ovário: o que você precisa saber sobre sinais, prevenção e cuidados |
| 19 | /blogs/fosfoetanolamina/suplemento-para-apoio-oncologico-complementar-seguro | Suplemento para apoio oncológico complementar seguro |
| 17 | /blogs/blog-america-nutrition/prevencao-cancer-bucal-fatores-de-risco-sintomas | Semana de Prevenção do Câncer Bucal: fatores de risco, sintomas e hábitos de cuidado diário |
| 17 | /blogs/blog-america-nutrition/envelhecimento-no-brasil-longevidade | O Brasil vai viver mais. E agora? Como se preparar para a longevidade? |
| 16 | /blogs/fosfoetanolamina/suplemento-para-paciente-oncologico | Suplemento para paciente oncológico: quando usar, por que é importante e como escolher o ideal |
| 16 | /blogs/fosfoetanolamina/marco-lilas-prevencao-do-cancer-de-colo-do-utero | Março Lilás alerta as mulheres para a prevenção do câncer de colo do útero |
| 15 | /blogs/blog-america-nutrition/suplementos-para-tratamento-oncologico | 5 suplementos que podem contribuir para o suporte ao organismo durante o tratamento oncológico |
| 15 | /blogs/blog-america-nutrition/novembro-azul-saude-masculina | Novembro Azul sem preconceito: O guia completo para o autocuidado e a saúde masculina |
| 15 | /blogs/blog-america-nutrition/inca-estima-781-mil-novos-casos-de-cancer-por-ano-ate-2028 | INCA estima 781 mil novos casos de câncer por ano até 2028: como investir em prevenção e cuidado integral |
| 13 | /blogs/fosfoetanolamina/apoio-nutricional-em-tratamento-oncologico | Apoio nutricional em tratamento oncológico |
| 11 | /blogs/fosfoetanolamina/fosfoetanolamina-precisa-de-receita | Fosfoetanolamina precisa de receita médica? |
| 10 | /blogs/fosfoetanolamina/mamografia-quando-fazer | Mamografia: em que fase da vida o exame se torna indispensável para a saúde da mulher |
| 10 | /blogs/fosfoetanolamina/cancer-em-caes-e-gatos-e-como-cuidar-do-seu-pet | Câncer em cães e gatos: 5 sinais de alerta e como cuidar do seu pet |
| 10 | /blogs/blog-america-nutrition/outubro-rosa-autocuidado | Outubro Rosa: autocuidado, alimentação e hábitos que fazem parte de uma vida mais saudável |
| 9 | /blogs/fosfoetanolamina/suplemento-com-fosfoetanolamina | Suplemento com fosfoetanolamina: o que é, para que serve e como escolher o ideal para você |
| 9 | /blogs/fosfoetanolamina/outubro-rosa-5-passos-na-prevencao-do-cancer-de-mama | Outubro Rosa: 5 passos simples na prevenção do câncer de mama |
| 7 | /blogs/blog-america-nutrition/combate-ao-cancer-infantil | Combate ao Câncer Infantil: como identificar alterações silenciosas em crianças? |
| 6 | /blogs/blog-america-nutrition/como-a-fosfoetanolamina-age-no-organismo-em-nivel-molecular | Como a fosfoetanolamina age no organismo? Entenda seu funcionamento em nível molecular |
| 3 | /blogs/fosfoetanolamina/suplementos-america-nutrition | Tudo sobre a América Nutrition e por que escolher seus suplementos |
| 3 | /blogs/fosfoetanolamina/suplemento-celular-precisa-receita-medica | Suplemento celular precisa receita médica? |
| 3 | /blogs/fosfoetanolamina/review-de-suplementos-americanos | Review de suplementos americanos com critérios claros |
| 3 | /blogs/fosfoetanolamina/dia-internacional-da-mulher-fortalecer-corpo-e-mente | Dia Internacional da Mulher: 8 atitudes para fortalecer corpo, mente e bem-estar |
| 2 | /blogs/fosfoetanolamina/testemunhos-suplemento-antioxidante | Testemunhos sobre suplemento antioxidante |
| 2 | /blogs/fosfoetanolamina/suplementos-interferem-em-medicamentos | Suplementos interferem em medicamentos? Entenda |
| 2 | /blogs/fosfoetanolamina/review-suplemento-premium-imunidade | Review de suplemento premium de imunidade |
| 2 | /blogs/fosfoetanolamina/quando-usar-vitamina-para-imunidade | Quando usar vitamina para imunidade com segurança |
| 2 | /blogs/fosfoetanolamina/guia-sobre-estresse-oxidativo | Guia sobre estresse oxidativo e saúde celular |
| 2 | /blogs/fosfoetanolamina/guia-para-microbiota-intestinal | Guia para microbiota intestinal e equilíbrio diário |
| 2 | /blogs/fosfoetanolamina/guia-de-imunonutricao-clinica | Guia de imunonutrição clínica para cuidar do corpo |
| 2 | /blogs/fosfoetanolamina/exemplo-protocolo-antioxidante-seguro | Exemplo de protocolo antioxidante seguro |
| 2 | /blogs/fosfoetanolamina/compostos-funcionais-para-longevidade-diaria | Compostos funcionais para longevidade diária |
| 2 | /blogs/fosfoetanolamina/como-apoiar-barreira-intestinal | Como apoiar a barreira intestinal com equilíbrio |
| 2 | /blogs/fosfoetanolamina/beneficios-do-omega-3 | 5 benefícios do Ômega 3 que seu corpo precisa (mesmo que você ainda não saiba) |
| 2 | /blogs/fosfoetanolamina/antioxidantes-versus-imunomoduladores | Antioxidantes versus imunomoduladores: qual escolher? |
| 2 | /blogs/blog-america-nutrition/envelhecimento-e-genetica | Genética não é tudo: o que realmente influencia quem envelhece melhor? |
| 1 | /blogs/fosfoetanolamina/vitaminas-para-imunidade | Vitaminas para imunidade: quais fazem diferença? |
| 1 | /blogs/fosfoetanolamina/vitaminas-para-apoio-metabolico-diario | Vitaminas para apoio metabólico diário e vitalidade |
| 1 | /blogs/fosfoetanolamina/vitamina-d3-versus-d2 | Vitamina D3 versus D2: qual escolher? |
| 1 | /blogs/fosfoetanolamina/vitamina-d-versus-zinco | Vitamina D versus zinco: qual suporte faz sentido? |
| 1 | /blogs/fosfoetanolamina/suplemento-para-vitalidade-e-disposicao-funciona | Suplemento para vitalidade e disposição funciona? |
| 1 | /blogs/fosfoetanolamina/suplemento-importado-ou-nacional | Suplemento importado ou nacional: como escolher? |
| 1 | /blogs/fosfoetanolamina/suplementacao-continua-para-adultos-maduros | Suplementação Contínua para Adultos Maduros |
| 1 | /blogs/fosfoetanolamina/sintomas-de-baixa-imunidade-frequente | Sintomas de baixa imunidade frequente: como identificar |
| 1 | /blogs/fosfoetanolamina/saude-mitocondrial | Saúde mitocondrial: energia que sustenta você |
| 1 | /blogs/fosfoetanolamina/saude-masculina-neste-novembro-azul | Do check-up à alimentação: 5 passos para blindar sua saúde masculina neste Novembro Azul |
| 1 | /blogs/fosfoetanolamina/sarcopenia-como-evitar-a-perda-de-forca-muscular | Sarcopenia tem solução? Entenda os riscos e como evitar a perda de força muscular |
| 1 | /blogs/fosfoetanolamina/quem-pode-tomar-imunofosfo | Quem pode tomar ImunoFosfo? |
| 1 | /blogs/fosfoetanolamina/qualidade-de-vida-e-bem-estar-na-terceira-idade | Qualidade de vida e bem-estar na terceira idade: 8 atitudes que melhoram a rotina após os 60 |
| 1 | /blogs/fosfoetanolamina/protocolo-de-7-dias-do-imunofosfo | Imunidade ativada em uma semana! Entenda como funciona o protocolo de 7 dias do ImunoFosfo |
| 1 | /blogs/fosfoetanolamina/propolis-para-que-serve | Própolis faz bem? Descubra para que serve e quando suplementar |
| 1 | /blogs/fosfoetanolamina/onde-comprar-imunofosfo-original | Onde comprar ImunoFosfo original com segurança e qualidade comprovada |
| 1 | /blogs/fosfoetanolamina/nutrientes-para-longevidade | Nutrientes para longevidade que valem prioridade |
| 1 | /blogs/fosfoetanolamina/melhores-vitaminas-para-imunidade-masculina | Melhores vitaminas para imunidade masculina |
| 1 | /blogs/fosfoetanolamina/melhores-suplementos-para-caes-idosos | Melhores suplementos para cães idosos: escolha certa |
| 1 | /blogs/fosfoetanolamina/melhor-suplemento-para-cachorro | Como escolher o melhor suplemento para cachorro? Dicas para fortalecer a imunidade e a saúde do seu pet |
| 1 | /blogs/fosfoetanolamina/massa-muscular | Como saber se você está perdendo massa muscular? Veja os principais sintomas e como prevenir |
| 1 | /blogs/fosfoetanolamina/imunofosfo-a-fosfoetanolamina-que-esta-transformando-a-saude-dos-brasileiros | ImunoFosfo: A Fosfoetanolamina que Está Transformando a Saúde dos Brasileiros |
| 1 | /blogs/fosfoetanolamina/imunidade-alta-2026 | Comece 2026 com a imunidade em alta: 5 hábitos simples e poderosos para mais saúde e energia |
| 1 | /blogs/fosfoetanolamina/habitos-para-envelhecer-melhor | Hábitos para envelhecer melhor todos os dias |
| 1 | /blogs/fosfoetanolamina/guia-suplementacao-feminina-seguranca | Guia de suplementação feminina com segurança |
| 1 | /blogs/fosfoetanolamina/guia-suplementacao-bem-estar | Guia de suplementação para bem-estar diário |
| 1 | /blogs/fosfoetanolamina/guia-de-vitaminas-para-adultos | Guia de vitaminas para adultos com segurança |
| 1 | /blogs/fosfoetanolamina/fosfoetanolamina-versus-antioxidantes | Fosfoetanolamina versus antioxidantes na saúde |
| 1 | /blogs/fosfoetanolamina/exemplo-alimentacao-anti-inflamatoria | Exemplo de alimentação anti-inflamatória na prática |
| 1 | /blogs/fosfoetanolamina/como-tomar-imunofosfo-em-capsulas | Como tomar ImunoFosfo em cápsulas com segurança |
| 1 | /blogs/fosfoetanolamina/como-ler-rotulos-de-suplementos | Como ler rótulos de suplementos sem cair em promessas |
| 1 | /blogs/fosfoetanolamina/como-escolher-vitaminas-para-uso-recorrente | Como escolher vitaminas para uso recorrente |
| 1 | /blogs/fosfoetanolamina/como-escolher-probiotico-adequado | Como escolher probiótico adequado com segurança |
| 1 | /blogs/fosfoetanolamina/como-biodisponibilidade-altera-resultados-nutricionais | Como a biodisponibilidade altera resultados nutricionais |
| 1 | /blogs/fosfoetanolamina/como-avaliar-pureza-de-suplementos | Como avaliar pureza de suplementos com segurança |
| 1 | /blogs/fosfoetanolamina/como-apoiar-energia-celular-diariamente | Como apoiar a energia celular diariamente |
| 1 | /blogs/fosfoetanolamina/causas-da-imunidade-baixa | Causas da imunidade baixa: 5 motivos que você precisa conhecer (e como fortalecê-la) |
| 1 | /blogs/fosfoetanolamina/avancos-biodisponibilidade-nutricional | Avanços em Biodisponibilidade Nutricional |
| 1 | /blogs/fosfoetanolamina/analise-multivitaminico-premium | Análise de multivitamínico premium: o que avaliar |
| 1 | /blogs/fosfoetanolamina/analise-coenzima-q10-beneficios-cuidados | Análise da coenzima Q10: benefícios e cuidados |
| 1 | /blogs/fosfoetanolamina/7-melhores-suplementos-para-imunidade-madura | 7 melhores suplementos para imunidade madura |
| 1 | /blogs/fosfoetanolamina/7-melhores-nutrientes-para-saude-celular | 7 melhores nutrientes para saúde celular |
| 1 | /blogs/blog-america-nutrition/imunofosfo-composicao-beneficios | ImunoFosfo: composição, benefícios e tudo o que você precisa saber |
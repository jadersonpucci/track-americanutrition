# Reescrita de posts do blog — America Nutrition (16/12/2026)

Os posts são do blog da America Nutrition, uma marca de suplementos alimentares (ImunoFosfo = fosfoetanolamina
sintética bioidêntica; também ImunoPet, Ômega 3, Propolis, D3, Vitamins & Minerals etc.). No Brasil a
fosfoetanolamina é conhecida como "pílula do câncer", então qualquer ligação entre os produtos e câncer vira
alegação de medicamento (Anvisa/Conar). O dono pediu: **não remover os posts, reescrever para ajustar.**

## Objetivo
Manter o post útil e no mesmo tema, no mesmo endereço, mas sem nenhuma alegação de que um produto ou
suplemento trata, cura, previne, combate, controla ou ajuda em câncer ou em qualquer doença.

## Regras (obrigatórias)
1. **Nunca ligar produto/suplemento a câncer, tumor, metástase, quimio/radioterapia, "apoio oncológico",
   "paciente oncológico", "tratamento".** Nada de "aliado", "suporte durante o tratamento", "ajuda a enfrentar",
   "fortalece a imunidade de quem tem câncer". Isso vale para ImunoFosfo, fosfoetanolamina, ImunoPet,
   própolis, ômega 3, vitaminas, "suplementos" em geral.
2. **Sem alegação de doença em nenhum produto:** nada de tratar, curar, prevenir/combater doença,
   antitumoral, anti-inflamatório (como efeito de produto), "apoptose", "células cancerígenas/defeituosas/
   doentes/disfuncionais", "imunomodulador", "desintoxica", "regenera", "sem efeitos colaterais",
   "sem contraindicações", "100% seguro", "comprovado", "milagre", "resultados em X dias",
   "imunidade blindada", "ativa o sistema imunológico".
3. **Pode manter informação geral de saúde** quando o tema do post é uma campanha ou doença (Outubro Rosa,
   Novembro Azul, câncer de pulmão, INCA etc.): o que é, fatores de risco, sinais de alerta, exames de
   rastreio, hábitos saudáveis (alimentação, atividade física, não fumar, sono), sempre reforçando procurar o
   médico. Tom informativo e acolhedor. Não invente números: só mantenha dados que já estão no texto e que
   tenham fonte citada (INCA, OMS, Ministério da Saúde); na dúvida, tire o número.
4. **Produto no post:** se o post tinha CTA/menção de produto ligada ao tema de câncer, remova a ligação.
   Pode deixar, no máximo, uma menção neutra no fim, separada do tema da doença, do tipo
   "Para a sua rotina de suplementação, conheça a linha America Nutrition" — sem prometer efeito.
   Em post cujo tema central era "produto X para paciente oncológico", reescreva o tema para algo honesto
   e no mesmo assunto (ex.: "Suplementos e tratamento de saúde: por que conversar com o médico antes"),
   deixando claro que suplemento alimentar não trata doença e que qualquer uso durante tratamento deve ser
   decidido com a equipe médica.
5. Para pets (ImunoPet, "câncer em cães e gatos"): mesma lógica — sinais de alerta, levar ao veterinário,
   sem ligar o produto a câncer/tumor.
6. **Sem urgência falsa**, sem "única marca", sem "laboratório certificado pelo FDA" (o correto é
   "fabricado nos EUA com certificação GMP").
7. **Mantenha:** a estrutura HTML (h2/h3/p/ul/li/strong), imagens (`<img>` com o mesmo src), links internos
   que não apontem para conteúdo de câncer, e o tamanho aproximado do texto (pode encurtar o que sair).
   Remova links para páginas/posts sobre ImunoFosfo + câncer. Não use markdown no HTML. Português do Brasil,
   natural, sem cara de texto de IA (sem travessão em excesso, sem "não é só X, é Y").
8. **Título, resumo e SEO:** reescreva `title`, `summary_html`, `seo_title` e `seo_description` quando ligarem
   produto a câncer ou fizerem alegação. Se estiverem ok, mantenha iguais. `seo_description` até ~155
   caracteres. Não mude o endereço (handle).
9. Se o post já tiver aviso legal, mantenha um aviso curto no fim: "Este conteúdo é informativo e não
   substitui a orientação de um profissional de saúde."

## Entrada e saída
- Entrada: `in/<id>.json` com `id, blog_id, url, title, summary_html, seo_title, seo_description, tags, body_html`.
- Saída: `out/<id>.json` com exatamente: `id, title, summary_html, seo_title, seo_description, body_html,
  notas` (`notas` = 1–2 frases dizendo o que mudou, em português).
- Escreva o JSON com um script Python (json.dump, ensure_ascii=False) para não quebrar aspas.
- Depois de escrever, confira: rode
  `python3 -c "import json,re,sys;d=json.load(open(sys.argv[1]));t=re.sub('<[^>]+>',' ',d['body_html']+d['title']+d['summary_html']+d['seo_description']);print(re.findall(r'(?i)[^.]{0,80}(imunofosfo|fosfoetanolamina|imunopet|suplement|própolis|ômega)[^.]{0,80}(c[aâ]ncer|tumor|quimio|oncol|tratamento)[^.]{0,40}',t))" out/<id>.json`
  e leia o texto final: nenhuma frase pode ligar produto/suplemento a câncer ou tratamento.

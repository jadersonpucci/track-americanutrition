# Formulador AN

Página publicada: https://claude.ai/artifact/YZD1JRy38ry9RzuKNqQ9Vz (privada; compartilhar pelo menu Share).

Composição dos 18 produtos e montagem de protocolos para a naturopata:
- composição por porção e por unidade (cápsula, gota, goma, g), ingredientes e uso indicado;
- fórmulas com fases (nome, dias), produtos com dose por tomada, tomadas por dia, dias da semana, horários e frasco;
- balanço diário de nutrientes somando todos os produtos, contra referência e limite máximo de adultos (NAM/IOM; EPA+DHA: EFSA), faixas da fosfoetanolamina (preventiva 1300, manutenção 1950, choque 3900 mg/dia);
- agenda do dia, frascos necessários e custo pelo preço da loja;
- fórmulas salvas no banco do artefato (`formulas/<id>`), ajustes de composição em `composicoes/<produto>` (valem para todos).

Fontes: `base_conhecimento` (seção Portfólio de Produtos) e produtos da Shopify (preços), dez/2026.
Rótulos com unidade trocada (mg x mcg, g x mg) foram corrigidos pelo %VD e marcados no produto.

Para regenerar: salvar a lista de produtos da Shopify como `produtos-shopify.json`, rodar `python3 catalogo.py`
e substituir `/*CATALOGO*/[]` do `template.html` pelo conteúdo de `catalogo.json` (com `<` como `<`).

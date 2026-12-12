# Composição dos produtos (Formulador AN)

**Uso atual (11/12/2026):** a página mostra a tabela atual de cada produto e uma coluna para a naturopata escrever a quantidade ideal de cada componente (com nota por linha, componentes novos e observações do produto). Unidade da coluna Ideal pode ser trocada (mcg/mg/g e UI para vitaminas A, D e E; a diferença em % converte). Cada componente pode ser marcado para remover. Salva sozinha e tem botão Salvar; a aba "Resumo das alterações" mostra tudo o que foi salvo, por produto, com data e "Copiar tudo". Produtos: 10 (sem ImunoFosfo, ImunoPet e Carvão). Não monta mais fórmulas; as ações de fórmula da API ficaram sem uso.
Os ajustes ficam em `formulador_composicoes` (site) ou na coleção `revisao` (versão no Claude), no formato `{ideais: {componente: {q, u, nota, remover}}, extras: [{nome, u, q, nota}], notas, editado_em}`.

**Site:** https://seguro.americanutrition.com/formulador (redireciona para https://n8n.americanutrition.com/webhook/formulador). Acesso por senha da equipe (a senha não fica no repositório).
**Versão no Claude:** https://claude.ai/artifact/YZD1JRy38ry9RzuKNqQ9Vz (mesma página; lá guarda no banco do artefato).

Produtos: vitaminas e minerais, Ômega 3, própolis, D3, linha esportiva e Carvão (rascunho). A linha ImunoFosfo e o ImunoPet ficam de fora (filtro em `build.py`).

O que faz:
- composição por porção e por unidade, ingredientes, uso indicado; composição editável (vale para todos);
- fórmulas com fases, dose por tomada, tomadas por dia, dias da semana, horários e frasco;
- balanço diário de nutrientes somando todos os produtos contra referência e limite máximo de adultos (NAM/IOM; EPA+DHA: EFSA);
- agenda do dia, frascos e custo pelo preço da loja; copiar o texto do protocolo.

Peças:
- n8n `AN - Formulador (site + API)` (`OvVctWEwJYrX04kI`, `formulador.workflow.js`): GET `/webhook/formulador` lê `formulador_config.html`; POST `/webhook/formulador-api` chama `formulador_api(jsonb)`.
- Supabase (`schema.sql`): `formulador_config`, `formulador_formulas` (exclusão lógica), `formulador_composicoes`; RLS ligado e sem policies (só o n8n acessa).
- Encurtador: `anl_links` slug `formulador` em seguro.americanutrition.com, com prévia.

Publicar uma versão nova da página:
1. editar `template.html` (e `catalogo.json`, gerado por `catalogo.py` a partir da base e da Shopify);
2. `python3 build.py` gera `index.html` (catálogo filtrado + logo embutido);
3. envolver em `<!doctype html>...<body>` e gravar em `formulador_config` chave `html` (via SQL helper com `$html$`); conferir o md5.
O Cloudflare acrescenta um script de verificação no fim da página servida; o resto é idêntico.

Unidades de rótulo trocadas (mg/mcg, g/mg) foram corrigidas pelo %VD e estão marcadas no produto.

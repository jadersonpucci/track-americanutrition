# Reenvio de depoimentos antigos no grupo "Depoimentos sobre ImunoFosfo" (03/12/2026)

Workflow `[Depoimentos] Reenviar antigos no grupo` (`tMZybjkR7osgMTJF`). Decisão do Jaderson: **2 por dia**, todos
os depoimentos 5 estrelas (sem filtro de alegação de saúde).

## Como funciona

- Cron `7 9-20 * * *` (de hora em hora, minuto 7). Um envio na janela da manhã (9h-13h) e um na da tarde (16h-20h),
  em hora sorteada: em cada hora da janela a chance é 1/(horas restantes), então a última hora garante o envio.
- Escolhe em `reviews` um depoimento `aprovado`/`destaque`, nota 5, texto de 80 a 700 caracteres, com nome, que
  **nunca foi ao grupo** (`grupos_em is null`). ImunoFosfo primeiro, depois os outros produtos, em ordem aleatória.
  Em 03/12 havia 12.977 na fila (1.868 de ImunoFosfo).
- Gera o card chamando `POST /webhook/reviews-grupos {id, preview:true}` (o mesmo card do botão do painel de reviews,
  sem enviar, sem Telegram e sem publicar no site).
- Grava em `broadcasts_grupos` (`criado_por = 'depoimento_antigo'`, `enviar_telegram = false`, só o grupo
  `120363426145445382@g.us`) e marca `reviews.grupos_em` / `grupos_broadcast_id`, para nunca repetir. O Dispatcher
  do Samuel envia em até 1 minuto.

## Legenda (03/12/2026)

A legenda é sorteada entre 10 modelos para não parecer padronizada (ex.: "*★★★★★ Depoimento real de cliente*",
"Olha o que Maria S. contou sobre o *ImunoFosfo* 💙", "Boa tarde, pessoal! Hoje trazemos o relato de…" com saudação
conforme a hora, "*Quem usa, aprova* ✨ / Relato de… sobre o _ImunoFosfo_"), com emoji sorteado. Em metade dos envios
entra o link `seguro.americanutrition.com/depoimentos` com uma de três chamadas. O produto vai sem o sufixo depois de
" - " (ImunoPet, não "ImunoPet - Fosfo para Pets"). O card é o mesmo do painel, mas **sem a data da avaliação** no rodapé (só o produto): o reenvio chama
`reviews-grupos` com `sem_data: true` (opção criada em 03/12 no `Entrada`/`Montar Card` do `PQpcMivb7NabvzrO`; o
botão do painel continua com data).

## Ligar / desligar

`serena_config.depoimentos_antigos` = `on` (padrão) ou `off`.

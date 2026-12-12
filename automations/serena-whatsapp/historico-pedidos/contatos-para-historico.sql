-- Quem precisa de historico novo: (1) contato que falou nas ultimas 6 h e cujo historico e mais velho que a
-- ultima mensagem dele (e tem 10+ min) ou mais velho que 3 h; (2) carga inicial: falou nos ultimos 45 dias e nunca teve.
with cfg as (select coalesce((select valor from serena_config where chave = 'historico_pedidos_ativo'), 'on') as ativa,
  coalesce((select valor from serena_config where chave = 'historico_pedidos_lote'), '30')::int as lote),
ult as (select contato_id, max(criado_em) as ultima from serena_mensagens
  where papel = 'cliente' and criado_em > now() - interval '45 days' group by contato_id),
cand as (select u.contato_id, u.ultima, ps.atualizado_em,
    case when u.ultima > now() - interval '6 hours' then 0 else 1 end as prio
  from ult u join serena_contatos c on c.id = u.contato_id
  left join serena_pedidos_status ps on ps.contato_id = u.contato_id, cfg
  where cfg.ativa = 'on' and length(regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g')) >= 10
    and ((u.ultima > now() - interval '6 hours' and (ps.contato_id is null
          or (u.ultima > ps.atualizado_em and ps.atualizado_em < now() - interval '10 minutes')
          or ps.atualizado_em < now() - interval '3 hours'))
      or ps.contato_id is null)
  order by prio, u.ultima desc limit (select lote from cfg))
select cd.contato_id, regexp_replace(c.telefone, '\D', '', 'g') as telefone,
  coalesce((select ps.pedidos from serena_pedidos_status ps where ps.contato_id = cd.contato_id), '[]'::jsonb) as anterior
from cand cd join serena_contatos c on c.id = cd.contato_id

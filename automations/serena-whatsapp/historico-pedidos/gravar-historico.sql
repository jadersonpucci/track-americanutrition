with p as (select $1::jsonb as j),
up as (insert into serena_pedidos_status (contato_id, telefone, texto, pedidos, total, ultimo_pedido_em, atualizado_em)
  select (x->>'contato_id')::uuid, x->>'telefone', nullif(x->>'texto', ''), coalesce(x->'pedidos', '[]'::jsonb),
    coalesce((x->>'total')::int, 0), (x->>'ultimo_pedido_em')::timestamptz, now()
  from p, jsonb_array_elements(p.j) x
  on conflict (contato_id) do update set telefone = excluded.telefone, texto = excluded.texto, pedidos = excluded.pedidos,
    total = excluded.total, ultimo_pedido_em = excluded.ultimo_pedido_em, atualizado_em = now()
  returning 1)
select count(*)::int as gravados from up

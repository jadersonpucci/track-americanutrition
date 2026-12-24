with p as (select $1::jsonb as j),
up as (insert into serena_fichas (contato_id, ficha, fonte_ate, atualizado_em, modelo)
  select (x->>'contato_id')::uuid, x->>'ficha', (x->>'fonte_ate')::timestamptz, now(), x->>'modelo' from p, jsonb_array_elements(p.j) x
  on conflict (contato_id) do update set ficha = excluded.ficha, fonte_ate = excluded.fonte_ate, atualizado_em = now(), modelo = excluded.modelo
  returning 1)
select count(*)::int as gravadas from up

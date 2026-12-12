-- No "Cadastro ligado" do [Serena Tool] Buscar Pedidos por Telefone (csYqm7kmdeRK126i). $1 = variacoes do telefone (+55...), separadas por virgula.
-- Devolve o shopify_customer_id ligado a este numero, ou null. Vale a ligacao feita pela Serena (core-ligar-numero.js,
-- custom_fields.ligacao, tem preferencia) e, desde 05/12/2026 (pedido do Jaderson), tambem os 6.284 ids antigos de importacao
-- (ate 03/09/2026): amostra de 12 conferida, 12 com o mesmo email do cadastro da Shopify.
select (select c.shopify_customer_id from serena_contatos c
         where regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g') = any (select regexp_replace(x, '\D', '', 'g') from unnest(string_to_array($1, ',')) x)
           and coalesce(c.shopify_customer_id, '') <> ''
         order by (c.custom_fields ? 'ligacao') desc, c.atualizado_em desc nulls last limit 1) as customer_id_ligado

-- No "Cadastro ligado" do [Serena Tool] Buscar Pedidos por Telefone (csYqm7kmdeRK126i). $1 = variacoes do telefone (+55...), separadas por virgula.
-- Devolve o shopify_customer_id que a Serena ligou a este numero (core-ligar-numero.js), ou null. So vale ligacao feita pela
-- Serena (custom_fields.ligacao): os 6.284 ids antigos de importacao (ate 03/09/2026) nao entram.
select (select c.shopify_customer_id from serena_contatos c
         where regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g') = any (select regexp_replace(x, '\D', '', 'g') from unnest(string_to_array($1, ',')) x)
           and coalesce(c.shopify_customer_id, '') <> ''
           and c.custom_fields ? 'ligacao'
         order by c.atualizado_em desc nulls last limit 1) as customer_id_ligado

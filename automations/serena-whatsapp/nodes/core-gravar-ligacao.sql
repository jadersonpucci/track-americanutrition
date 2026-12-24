-- No "Gravar ligacao" do [Serena] Core, depois do "Ligar numero". $1 = saida do "Ligar numero".
-- So grava se o contato ainda nao tem cadastro ligado; guarda como foi ligado em custom_fields.ligacao.
with e as (select $1::jsonb as j)
update serena_contatos c
   set shopify_customer_id = e.j->>'shopify_customer_id',
       custom_fields = coalesce(c.custom_fields, '{}'::jsonb) || jsonb_build_object('ligacao', jsonb_build_object('via', e.j->>'via', 'em', now(), 'origem', 'serena')),
       atualizado_em = now()
  from e
 where coalesce(e.j->>'ligar', 'false') = 'true'
   and c.id = (e.j->>'contato_id')::uuid
   and coalesce(c.shopify_customer_id, '') = ''
returning c.id::text as contato_id, c.shopify_customer_id

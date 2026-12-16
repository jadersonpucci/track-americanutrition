-- [Serena WhatsApp] Entrada Samuel (zeJ8nScEpt7TckFb), no "Origem: gravar" (Postgres, $1 = json do "Origem: extrair"
-- + meta = {name, campaign{id,name}, adset{id,name}} do Graph quando houver anuncio). 16/12/2026.
-- Botao do site: casa o codigo [AN-XXXXXX] com wpp_cliques (so o primeiro casamento) e grava canal 'site',
-- no mesmo formato que o Respond.io gravava (ad_id 'site:<codigo>', ad_nome 'Botao WhatsApp do site').
-- Anuncio de WhatsApp: grava canal 'whatsapp' com id do anuncio, campanha, conjunto e ctwa_clid.
-- O [Serena] CAPI Purchase Sync continua igual: casa serena_origem com pedido pago por telefone e marca capi_enviado_em.
with e as (select $1::jsonb j),
t as (select coalesce(nullif(e.j->>'telefone',''), (select w.telefone from wa_identidades w where nullif(e.j->>'lid','') is not null and w.lid = e.j->>'lid' limit 1)) as tel, e.j from e),
cl as (update wpp_cliques w set telefone = t.tel, casado_em = now() from t
        where t.tel is not null and nullif(t.j->>'codigo','') is not null and w.codigo = t.j->>'codigo' and w.casado_em is null
        returning w.*),
site as (insert into serena_origem (telefone, contato_nome, ad_id, ad_nome, campanha_id, campanha_nome, adset_nome, primeira_msg, ad_url, canal, fbclid, fbc, payload_bruto)
          select t.tel, t.j->>'nome', 'site:' || cl.codigo, 'Botao WhatsApp do site', coalesce(cl.utm_campaign,''), coalesce(cl.utm_campaign,''),
                 coalesce(cl.utm_source,'') || '/' || coalesce(cl.utm_medium,''), t.j->>'texto', cl.page_url, 'site', cl.fbclid, cl.fbc,
                 (t.j->'bruto') || jsonb_build_object('utm_content', cl.utm_content, 'utm_term', cl.utm_term, 'referrer', cl.referrer)
            from t, cl
          on conflict (telefone, ad_id) do nothing returning id),
ctwa as (insert into serena_origem (telefone, contato_nome, ad_id, ad_nome, campanha_id, campanha_nome, adset_id, adset_nome, primeira_msg, ad_url, canal, ctwa_clid, payload_bruto)
          select t.tel, t.j->>'nome', t.j->>'ad_id', coalesce(nullif(t.j#>>'{meta,name}',''), t.j->>'ad_title', ''),
                 coalesce(t.j#>>'{meta,campaign,id}',''), coalesce(t.j#>>'{meta,campaign,name}',''), coalesce(t.j#>>'{meta,adset,id}',''), coalesce(t.j#>>'{meta,adset,name}',''),
                 t.j->>'texto', t.j->>'ad_url', 'whatsapp', nullif(t.j->>'ctwa_clid',''), t.j->'bruto'
            from t where t.tel is not null and nullif(t.j->>'ad_id','') is not null
          on conflict (telefone, ad_id) do update set ctwa_clid = coalesce(excluded.ctwa_clid, serena_origem.ctwa_clid)
          returning id)
select (select tel from t) as telefone, (select count(*) from cl) as cliques_casados, (select count(*) from site) as origem_site, (select count(*) from ctwa) as origem_whatsapp;

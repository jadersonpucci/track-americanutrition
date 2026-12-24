-- Video-depoimento (pedido do Jaderson em 24/12/2026): e-mail 7.9 para clientes antigos. So agenda quando chamada:
--   select email_campanha_video();   -- qui 07/01/2027, 10h as 11h29
-- Publico: inscrito que ja comprou, ultimo pedido ha 30 dias ou mais, sem quem recebeu o 8.12 antigo (oferta de 90) e sem quem ja mandou video.
-- Cancelar: update email_fila set status = 'pulado', motivo = 'campanha cancelada' where ref = 'video-depoimento' and status = 'pendente';
create or replace function email_campanha_video() returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  with r as (select b.email, row_number() over (order by b.ult desc, b.email) rn from email_natal_base() b
     where b.ult > '1900-01-02' and b.ult < now() - interval '30 days'
       and not exists (select 1 from email_fila f where f.email = b.email and f.slug = '8.12-video' and f.status = 'enviado')
       and not exists (select 1 from depoimento_video_premio d where lower(d.email) = lower(b.email) and d.status in ('pendente', 'aprovado'))),
  ins as (insert into email_fila (email, slug, fluxo, ref, enviar_em, prioridade)
    select email, '7.9-video-depoimento', 'campanha', 'video-depoimento', email_dia(date '2027-01-07', 10) + (rn % 90) * interval '1 minute', 2 from r
    on conflict do nothing returning 1)
  select count(*) into n from ins;
  update email_config set valor = (valor::jsonb || jsonb_build_object('2027-01-07', n + 800))::text where chave = 'envio_rampa';
  return jsonb_build_object('video', n);
end $$;
revoke all on function email_campanha_video() from public, anon, authenticated;

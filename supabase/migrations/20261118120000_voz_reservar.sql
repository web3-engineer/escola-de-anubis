-- Revisão final: a cota de voz por membro passa a ser atômica (pedidos paralelos não furam o limite),
-- conta também os pedidos servidos do cache (ninguém esgota o tráfego do mês sozinho) e não cresce para sempre.

alter table public.voz_pedidos add column novo boolean not null default true;

-- Reserva um pedido de voz: 'ok', ou qual limite barrou ('total' = pedidos por minuto, 'minuto'/'dia' = sínteses novas).
-- O advisory lock por membro serializa a contagem e a inserção (sem corrida entre pedidos paralelos).
create or replace function public.voz_reservar(uid uuid, novo boolean, total_min int, por_min int, por_dia int) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('voz:' || uid::text));
  if (select count(*) from public.voz_pedidos p where p.user_id = uid and p.criado_em > now() - interval '1 minute') >= total_min then
    return 'total';
  end if;
  if novo then
    if (select count(*) from public.voz_pedidos p where p.user_id = uid and p.novo and p.criado_em > now() - interval '1 minute') >= por_min then
      return 'minuto';
    end if;
    if (select count(*) from public.voz_pedidos p where p.user_id = uid and p.novo and p.criado_em > now() - interval '1 day') >= por_dia then
      return 'dia';
    end if;
  end if;
  insert into public.voz_pedidos (user_id, novo) values (uid, voz_reservar.novo);
  delete from public.voz_pedidos p where p.user_id = uid and p.criado_em < now() - interval '2 days';
  return 'ok';
end $$;
revoke execute on function public.voz_reservar(uuid, boolean, int, int, int) from public, anon, authenticated;
grant execute on function public.voz_reservar(uuid, boolean, int, int, int) to service_role;

-- Parágrafos longos (>13 mil caracteres) passam de 5 MB em MP3.
update storage.buckets set file_size_limit = 20971520 where id = 'voz';

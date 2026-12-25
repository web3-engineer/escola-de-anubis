-- O baralho abre até 12 vezes por dia local (antes: uma, com 18 horas de descanso). O número também está em lib/ritual/limite.ts.
alter table public.ritual_tiragens drop constraint ritual_tiragens_user_id_dia_key;
create index ritual_tiragens_dia on public.ritual_tiragens (user_id, dia desc, criado_em desc);

create or replace function public.ritual_tirar(p_entropia text, p_dia date, p_fuso text, p_ceu jsonb)
returns table (
  id uuid, user_id uuid, dia date, fuso_iana text, baralho text, carta smallint, invertida boolean,
  ceu jsonb, nota text, criado_em timestamptz, nova boolean
)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  hoje_utc date := (now() at time zone 'utc')::date;
  existente public.ritual_tiragens;
  h bytea;
  sorteada smallint;
  inv boolean;
begin
  if uid is null then
    raise exception 'ritual_sem_sessao' using errcode = '28000';
  end if;
  -- Como reservar_pergunta: só quem terminou o rito e não está suspenso. Isso também mantém quem foi suspenso fora das preferências.
  if not public.eh_membro() then
    raise exception 'ritual_nao_autorizado' using errcode = '42501';
  end if;

  if p_fuso is null or p_fuso !~ '^[A-Za-z0-9_+/-]{1,64}$' then
    raise exception 'ritual_fuso_invalido';
  end if;
  begin
    perform now() at time zone p_fuso;
  exception when others then
    raise exception 'ritual_fuso_invalido';
  end;

  if p_dia is null or p_dia < hoje_utc - 1 or p_dia > hoje_utc + 1 then
    raise exception 'ritual_dia_invalido';
  end if;

  -- Serializa por membro: duas chamadas paralelas (duplo toque, duas abas) veem a mesma tiragem.
  perform pg_advisory_xact_lock(hashtext('ritual:' || uid::text));

  -- Toque duplo ou reenvio: a carta que acabou de sair volta, sem gastar outra.
  select t.* into existente from public.ritual_tiragens t
    where t.user_id = uid and t.dia = p_dia and t.criado_em > now() - interval '3 seconds'
    order by t.criado_em desc limit 1;
  if found then
    return query select existente.id, existente.user_id, existente.dia, existente.fuso_iana, existente.baralho,
      existente.carta, existente.invertida, existente.ceu, existente.nota, existente.criado_em, false;
    return;
  end if;

  if (select count(*) from public.ritual_tiragens t where t.user_id = uid and t.dia = p_dia) >= 12 then
    raise exception 'ritual_limite';
  end if;

  h := sha256(convert_to(gen_random_uuid()::text || ':' || coalesce(p_entropia, ''), 'utf8'));
  sorteada := ((get_byte(h, 0)::bigint * 16777216 + get_byte(h, 1) * 65536 + get_byte(h, 2) * 256 + get_byte(h, 3)) % 22)::smallint;
  inv := get_byte(h, 4) % 2 = 1;

  return query
    with nova_linha as (
      insert into public.ritual_tiragens (user_id, dia, fuso_iana, carta, invertida, ceu)
      values (uid, p_dia, p_fuso, sorteada, inv, coalesce(p_ceu, '{}'::jsonb))
      returning *
    )
    select n.id, n.user_id, n.dia, n.fuso_iana, n.baralho, n.carta, n.invertida, n.ceu, n.nota, n.criado_em, true
    from nova_linha n;

  insert into public.notificacao_preferencias (user_id, fuso_iana) values (uid, p_fuso)
  on conflict on constraint notificacao_preferencias_pkey do update set fuso_iana = excluded.fuso_iana, atualizado_em = now();
end $$;
revoke execute on function public.ritual_tirar(text, date, text, jsonb) from public, anon;
grant execute on function public.ritual_tirar(text, date, text, jsonb) to authenticated;

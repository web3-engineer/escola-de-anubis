-- Convites dos membros: quem completou o rito e não está suspenso gera até 12 convites por ano do calendário
-- (São Paulo). Gastam saldo os convites do ano usados ou ainda utilizáveis; expirado ou cancelado sem uso devolve.
-- Membros não tocam a tabela invites: listam, criam e cancelam só por estas funções (a listagem não entrega usado_por).

-- Convite de quem está suspenso não vale. Convite sem criador (conta apagada) continua valendo.
create or replace function public.convite_criador_ativo(criador uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select criador is null or not exists (select 1 from public.profiles p where p.id = criador and p.suspenso);
$$;
revoke execute on function public.convite_criador_ativo(uuid) from public, anon, authenticated;

-- Quantos convites do membro gastam saldo no ano corrente de São Paulo.
create or replace function public.convites_gastos(membro uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.invites i
   where i.criado_por = membro
     and (i.criado_em at time zone 'America/Sao_Paulo') >= date_trunc('year', now() at time zone 'America/Sao_Paulo')
     and (i.usado_por is not null or (not i.revogado and (i.expira_em is null or i.expira_em > now())));
$$;
revoke execute on function public.convites_gastos(uuid) from public, anon, authenticated;

create or replace function public.convites_restantes() returns integer
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'convite_nao_autorizado' using errcode = '42501'; end if;
  return greatest(0, 12 - public.convites_gastos(auth.uid()));
end $$;

create or replace function public.convite_criar(nota text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
  novo text;
  tentativa int := 0;
begin
  -- Trava o perfil: dois pedidos ao mesmo tempo esperam um pelo outro e o limite vale.
  perform 1 from public.profiles p
   where p.id = auth.uid() and p.rito_etapa = 'completo' and not p.suspenso
   for update;
  if auth.uid() is null or not found then
    raise exception 'convite_nao_autorizado' using errcode = '42501';
  end if;
  if public.convites_gastos(auth.uid()) >= 12 then
    raise exception 'convite_sem_saldo' using errcode = 'P0001';
  end if;
  loop
    tentativa := tentativa + 1;
    bytes := extensions.gen_random_bytes(12);
    novo := 'ANUBIS-';
    for k in 0..11 loop
      novo := novo || substr(alfabeto, (get_byte(bytes, k) % 32) + 1, 1);
    end loop;
    begin
      insert into public.invites (codigo, criado_por, nota, expira_em)
      values (novo, auth.uid(), left(nullif(btrim(convite_criar.nota), ''), 120), now() + interval '14 days');
      return novo;
    exception when unique_violation then
      if tentativa >= 3 then raise; end if;
    end;
  end loop;
end $$;

create or replace function public.convite_cancelar(codigo text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'convite_nao_autorizado' using errcode = '42501'; end if;
  update public.invites i set revogado = true
   where i.codigo = upper(btrim(convite_cancelar.codigo)) and i.criado_por = auth.uid()
     and i.usado_por is null and not i.revogado;
  return found;
end $$;

create or replace function public.meus_convites()
returns table (codigo text, nota text, estado text, expira_em timestamptz, usado_em timestamptz, criado_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'convite_nao_autorizado' using errcode = '42501'; end if;
  return query
    select i.codigo, i.nota,
           case when i.usado_por is not null then 'usado'
                when i.revogado then 'cancelado'
                when i.expira_em is not null and i.expira_em <= now() then 'expirado'
                else 'esperando' end,
           i.expira_em, i.usado_em, i.criado_em
      from public.invites i
     where i.criado_por = auth.uid()
     order by i.criado_em desc
     limit 200;
end $$;

revoke execute on function public.convites_restantes() from public, anon;
revoke execute on function public.convite_criar(text) from public, anon;
revoke execute on function public.convite_cancelar(text) from public, anon;
revoke execute on function public.meus_convites() from public, anon;
grant execute on function public.convites_restantes() to authenticated;
grant execute on function public.convite_criar(text) to authenticated;
grant execute on function public.convite_cancelar(text) to authenticated;
grant execute on function public.meus_convites() to authenticated;

-- As três portas que consomem convite passam a recusar o de quem está suspenso.
create or replace function public.convite_valido(codigo text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.invites i
    where i.codigo = upper(trim(convite_valido.codigo)) and i.usado_por is null and not i.revogado
      and (i.expira_em is null or i.expira_em > now())
      and public.convite_criador_ativo(i.criado_por)
  );
$$;

create or replace function public.usar_convite(codigo text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  ok boolean;
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from public.profiles where id = auth.uid() and rito_etapa <> 'convite') then return true; end if;
  update public.invites i set usado_por = auth.uid(), usado_em = now()
   where i.codigo = upper(trim(usar_convite.codigo)) and i.usado_por is null and not i.revogado
     and (i.expira_em is null or i.expira_em > now())
     and public.convite_criador_ativo(i.criado_por);
  ok := found;
  if ok then
    update public.profiles set rito_etapa = 'nascimento', maior_18_em = now() where id = auth.uid();
  end if;
  return ok;
end $$;

create or replace function public.entregar_convite(codigo text, alvo uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.invites i set usado_por = alvo, usado_em = now()
   where i.codigo = upper(trim(entregar_convite.codigo)) and i.usado_por is null and not i.revogado
     and (i.expira_em is null or i.expira_em > now())
     and public.convite_criador_ativo(i.criado_por);
  if not found then return false; end if;
  update public.profiles set rito_etapa = 'nascimento', maior_18_em = now() where id = alvo and rito_etapa = 'convite';
  return true;
end $$;

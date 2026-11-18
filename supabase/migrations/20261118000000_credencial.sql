-- Login por codinome + senha (sem e-mail, sem Google). O servidor cria a conta com service role e identificador
-- interno <codinome>@membros.anubis.invalid (lib/rito/credencial.ts); o codinome sai daí, na mesma inserção.

alter table public.profiles add column codinome text unique check (codinome ~ '^[a-z0-9][a-z0-9._-]{2,23}$');

-- Nome inicial "Centelha" para quem nasce por codinome: o codinome é privado e não pode vazar no Fórum.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  avatar text := new.raw_user_meta_data ->> 'avatar_url';
  cod text := case when new.email like '%@membros.anubis.invalid' then split_part(new.email, '@', 1) end;
begin
  insert into public.profiles (id, nome_exibicao, avatar_url, codinome)
  values (
    new.id,
    case when cod is not null then 'Centelha'
         else left(coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1), 'Centelha'), 60) end,
    case when public.avatar_permitido(avatar, new.id) then avatar end,
    cod
  );
  return new;
end $$;

-- O membro não troca o próprio codinome (é a credencial dele).
create or replace function public.proteger_perfil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and not public.eh_admin() then
    new.papel := old.papel;
    new.alquimia_status := old.alquimia_status;
    new.alquimia_salas := old.alquimia_salas;
    new.suspenso := old.suspenso;
    new.maior_18_em := old.maior_18_em;
    new.codinome := old.codinome;
    if old.rito_etapa = 'convite' then
      new.rito_etapa := 'convite';
    end if;
    if old.suspenso then
      new.nome_exibicao := old.nome_exibicao;
      new.avatar_url := old.avatar_url;
    end if;
    if not public.avatar_permitido(new.avatar_url, old.id) then
      new.avatar_url := old.avatar_url;
    end if;
  end if;
  return new;
end $$;

-- Consome o convite em nome de uma conta recém-criada pelo servidor. Só o service role chama.
create or replace function public.entregar_convite(codigo text, alvo uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.invites i set usado_por = alvo, usado_em = now()
   where i.codigo = upper(trim(entregar_convite.codigo)) and i.usado_por is null and not i.revogado
     and (i.expira_em is null or i.expira_em > now());
  if not found then return false; end if;
  update public.profiles set rito_etapa = 'nascimento', maior_18_em = now() where id = alvo and rito_etapa = 'convite';
  return true;
end $$;
revoke execute on function public.entregar_convite(text, uuid) from public, anon, authenticated;
grant execute on function public.entregar_convite(text, uuid) to service_role;

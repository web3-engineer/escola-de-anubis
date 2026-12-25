-- Um ADM pode ficar fora do feed da Escola: o que ele publica aparece só no perfil dele e para quem o segue.
alter table public.profiles add column fora_do_feed boolean not null default false;

create or replace function public.proteger_perfil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') then
    -- Nem o admin muda por fora: as vozes da casa e quem é ADM se decidem no servidor.
    new.voz := old.voz;
    new.testemunha := old.testemunha;
    new.nefertite := old.nefertite;
    new.papel := old.papel;
    new.fora_do_feed := old.fora_do_feed;
    if not (old.voz or old.testemunha or old.nefertite) and new.nome_exibicao is distinct from old.nome_exibicao and public.nome_da_casa(new.nome_exibicao) then
      raise exception 'nome reservado' using errcode = 'P0001';
    end if;
  end if;
  if current_user in ('authenticated', 'anon') and not public.eh_admin() then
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
      new.bio := old.bio;
      new.interesses := old.interesses;
      new.links := old.links;
    end if;
    if not public.avatar_permitido(new.avatar_url, old.id) then
      new.avatar_url := old.avatar_url;
    end if;
  end if;
  return new;
end $$;

create or replace function public.vozes_do_feed() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.profiles where ((papel = 'admin' and not fora_do_feed) or voz or testemunha or nefertite) and not suspenso and public.eh_membro();
$$;

-- p_quem é o ADM que está no painel. Ninguém decide isso sobre si mesmo, e as vozes da casa sempre falam no feed.
create function public.definir_fora_do_feed(p_id uuid, p_fora boolean, p_quem uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = p_quem and papel = 'admin' and not suspenso) then raise exception 'só ADM' using errcode = '42501'; end if;
  if p_id = p_quem then raise exception 'a própria conta' using errcode = 'P0001'; end if;
  update public.profiles set fora_do_feed = p_fora where id = p_id and papel = 'admin' and not voz and not testemunha and not nefertite;
  if not found then raise exception 'conta indisponível' using errcode = 'P0002'; end if;
end $$;
revoke execute on function public.definir_fora_do_feed(uuid, boolean, uuid) from public, anon, authenticated;
grant execute on function public.definir_fora_do_feed(uuid, boolean, uuid) to service_role;

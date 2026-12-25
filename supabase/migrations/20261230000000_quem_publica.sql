-- O feed é de quem cuida da Escola: só ADM publica no Fórum, e um ADM pode tornar outra pessoa ADM pelo painel.
-- Nefertite entra como a terceira voz da casa: não tem quem entre com ela, os ADMs publicam em seu nome.

-- ───────────────────────── Nefertite ─────────────────────────
alter table public.profiles add column nefertite boolean not null default false;
create unique index profiles_uma_nefertite on public.profiles (nefertite) where nefertite;
alter table public.profiles drop constraint profiles_uma_voz_por_conta;
alter table public.profiles add constraint profiles_uma_voz_por_conta check (voz::int + testemunha::int + nefertite::int <= 1);

create or replace function public.nome_da_casa(nome text) returns boolean
language sql immutable set search_path = '' as $$
  select regexp_replace(translate(lower(coalesce(nome, '')), 'áàâãäéèêëúùûüíìîï', 'aaaaaeeeeuuuuiiii'), '[^a-z0-9]', '', 'g')
    in ('anubis', 'anubisoficial', 'oficialanubis', 'deusanubis', 'atestemunha', 'atestemunhaoficial', 'testemunhaoficial',
        'nefertite', 'nefertiteoficial', 'oficialnefertite', 'rainhanefertite', 'nefertiti', 'nefertitioficial', 'rainhanefertiti');
$$;

create or replace function public.proteger_perfil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') then
    -- Nem o admin muda por fora: as vozes da casa e quem é ADM se decidem no servidor.
    new.voz := old.voz;
    new.testemunha := old.testemunha;
    new.nefertite := old.nefertite;
    new.papel := old.papel;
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

-- A conta que o servidor acabou de criar passa a ser Nefertite. Ela não é ADM: quem age é o ADM que publica por ela.
create function public.definir_nefertite(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.profiles where nefertite and id <> p_id) then raise exception 'já existe' using errcode = 'P0002'; end if;
  update public.profiles set nefertite = true, nome_exibicao = 'Nefertite', rito_etapa = 'completo', maior_18_em = coalesce(maior_18_em, now())
   where id = p_id and papel = 'membro' and not voz and not testemunha and rito_etapa = 'convite';
  if not found then raise exception 'conta indisponível' using errcode = 'P0002'; end if;
end $$;
revoke execute on function public.definir_nefertite(uuid) from public, anon, authenticated;
grant execute on function public.definir_nefertite(uuid) to service_role;

-- Ninguém lê a caixa dela: uma mensagem ficaria sem resposta para sempre.
create function public.conferir_conversa() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.profiles where id in (new.a, new.b) and nefertite) then raise exception 'indisponivel' using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger conferir_conversa before insert on public.conversas for each row execute function public.conferir_conversa();
revoke execute on function public.conferir_conversa() from public, anon, authenticated;

-- ───────────────────────── quem é ADM ─────────────────────────
-- p_quem é o ADM que está no painel. Ninguém tira a si mesmo (a Escola nunca fica sem ADM), nem a conta Anúbis.
create function public.definir_admin(p_id uuid, p_ligar boolean, p_quem uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = p_quem and papel = 'admin' and not suspenso) then raise exception 'só ADM' using errcode = '42501'; end if;
  if p_id = p_quem then raise exception 'a própria conta' using errcode = 'P0001'; end if;
  -- Dois ADMs que se tiram ao mesmo tempo não deixam a Escola sem nenhum.
  perform pg_advisory_xact_lock(hashtext('quem é adm'));
  if not exists (select 1 from public.profiles where id = p_quem and papel = 'admin') then raise exception 'só ADM' using errcode = '42501'; end if;
  if p_ligar then
    update public.profiles set papel = 'admin' where id = p_id and papel = 'membro' and rito_etapa = 'completo' and not suspenso and not nefertite;
  else
    update public.profiles set papel = 'membro' where id = p_id and papel = 'admin' and not voz;
  end if;
  if not found then raise exception 'conta indisponível' using errcode = 'P0002'; end if;
  if p_ligar then
    insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
    values (p_id, 'conta', 'Você agora é ADM da Escola', 'O Painel ADM está no seu menu, e você já pode publicar no feed.', '/admin', (now() at time zone 'America/Sao_Paulo')::date)
    on conflict do nothing;
  else
    delete from public.notificacoes where user_id = p_id and tipo = 'conta' and href = '/admin';
  end if;
end $$;
revoke execute on function public.definir_admin(uuid, boolean, uuid) from public, anon, authenticated;
grant execute on function public.definir_admin(uuid, boolean, uuid) to service_role;

-- ───────────────────────── quem publica no feed ─────────────────────────
create function public.publica_no_feed(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = p_id and (papel = 'admin' or voz or testemunha or nefertite) and not suspenso);
$$;
revoke execute on function public.publica_no_feed(uuid) from public, anon;
grant execute on function public.publica_no_feed(uuid) to authenticated, service_role;

-- As salas da Alquimia continuam como eram; o Fórum é de quem cuida.
drop policy "posts: membro publica" on public.posts;
create policy "posts: ADM publica no feed, a sala publica na sala" on public.posts for insert with check (
  autor = auth.uid() and public.pode_ver_espaco(espaco) and not oculto and (espaco <> 'forum' or public.publica_no_feed(auth.uid()))
);

-- O feed principal: todos os ADMs e as vozes da casa.
create or replace function public.vozes_do_feed() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.profiles where (papel = 'admin' or voz or testemunha or nefertite) and not suspenso and public.eh_membro();
$$;

-- `casa`: quem fala no feed. É o que acende o Olho ao lado do nome.
drop function public.perfil_publico(uuid);
create function public.perfil_publico(uid uuid)
returns table (id uuid, nome_exibicao text, avatar_url text, bio text, interesses text[], links jsonb, sol text, lua text, asc_signo text, capitulo smallint, publicacoes int, seguidores int, seguindo int, casa boolean, nefertite boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.nome_exibicao, p.avatar_url, p.bio, p.interesses, p.links,
    case when (p.visibilidade ->> 'sol')::boolean then c.dados -> 'corpos' -> 'sol' ->> 'signo' end,
    case when (p.visibilidade ->> 'lua')::boolean then c.dados -> 'corpos' -> 'lua' ->> 'signo' end,
    case when (p.visibilidade ->> 'asc')::boolean then c.dados ->> 'ascSigno' end,
    case when (p.visibilidade ->> 'capitulo')::boolean and not p.nefertite then p.capitulo end,
    (select count(*)::int from public.posts x where x.autor = p.id and x.espaco = 'forum' and not x.oculto),
    (select count(*)::int from public.follows f where f.seguido = p.id),
    (select count(*)::int from public.follows f where f.seguidor = p.id),
    public.publica_no_feed(p.id), p.nefertite
  from public.profiles p
  left join public.charts c on c.user_id = p.id
  where p.id = uid and public.eh_membro();
$$;
revoke execute on function public.perfil_publico(uuid) from public, anon;
grant execute on function public.perfil_publico(uuid) to authenticated;

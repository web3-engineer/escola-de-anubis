-- O feed principal passa a ser a voz de Anúbis (uma conta só, a da cuidadora), cada pessoa ganha stories de 24 horas, e o
-- perfil leva os links que a pessoa quiser.

-- ───────────────────────── a conta Anúbis ─────────────────────────
alter table public.profiles add column voz boolean not null default false;
create unique index profiles_uma_voz on public.profiles (voz) where voz;

-- "Anúbis", "ANUBIS", " a n u b i s ": o nome da casa é só da conta da casa.
create function public.nome_da_casa(nome text) returns boolean
language sql immutable set search_path = '' as $$
  select regexp_replace(translate(lower(coalesce(nome, '')), 'áàâãäúùûüíìîï', 'aaaaauuuuiiii'), '[^a-z0-9]', '', 'g') in ('anubis', 'anubisoficial', 'oficialanubis', 'deusanubis');
$$;

-- ───────────────────────── links do perfil ─────────────────────────
create function public.links_validos(l jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(l) <> 'array' then false else
    jsonb_array_length(l) <= 8 and not exists (
      select 1 from jsonb_array_elements(l) i
       where jsonb_typeof(i) <> 'object' or coalesce(i ->> 'url', '') !~ '^https?://[^[:space:]"<>]+$' or char_length(i ->> 'url') > 400
          or char_length(coalesce(i ->> 'texto', '')) > 40) end;
$$;
alter table public.profiles add column links jsonb not null default '[]' check (public.links_validos(links));

create or replace function public.proteger_perfil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') then
    -- Nem o admin muda por fora: a conta Anúbis se liga pelo painel, no servidor.
    new.voz := old.voz;
    if not old.voz and new.nome_exibicao is distinct from old.nome_exibicao and public.nome_da_casa(new.nome_exibicao) then
      raise exception 'nome reservado' using errcode = 'P0001';
    end if;
  end if;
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

create function public.conta_anubis() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.profiles where voz and public.eh_membro();
$$;
revoke execute on function public.conta_anubis() from public, anon;
grant execute on function public.conta_anubis() to authenticated;

-- Liga a voz de Anúbis a uma conta, e só a ela. Quem falava antes volta a usar o próprio codinome.
create function public.definir_anubis(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set voz = false, nome_exibicao = coalesce(codinome, 'Centelha') where voz and id <> p_id;
  update public.profiles set voz = true, papel = 'admin', nome_exibicao = 'Anúbis' where id = p_id and not suspenso;
  if not found then raise exception 'conta indisponível' using errcode = 'P0002'; end if;
end $$;
revoke execute on function public.definir_anubis(uuid) from public, anon, authenticated;
grant execute on function public.definir_anubis(uuid) to service_role;

drop function public.perfil_publico(uuid);
create function public.perfil_publico(uid uuid)
returns table (id uuid, nome_exibicao text, avatar_url text, bio text, interesses text[], links jsonb, sol text, lua text, asc_signo text, capitulo smallint, publicacoes int, seguidores int, seguindo int)
language sql stable security definer set search_path = '' as $$
  select p.id, p.nome_exibicao, p.avatar_url, p.bio, p.interesses, p.links,
    case when (p.visibilidade ->> 'sol')::boolean then c.dados -> 'corpos' -> 'sol' ->> 'signo' end,
    case when (p.visibilidade ->> 'lua')::boolean then c.dados -> 'corpos' -> 'lua' ->> 'signo' end,
    case when (p.visibilidade ->> 'asc')::boolean then c.dados ->> 'ascSigno' end,
    case when (p.visibilidade ->> 'capitulo')::boolean then p.capitulo end,
    (select count(*)::int from public.posts x where x.autor = p.id and x.espaco = 'forum' and not x.oculto),
    (select count(*)::int from public.follows f where f.seguido = p.id),
    (select count(*)::int from public.follows f where f.seguidor = p.id)
  from public.profiles p
  left join public.charts c on c.user_id = p.id
  where p.id = uid and public.eh_membro();
$$;
revoke execute on function public.perfil_publico(uuid) from public, anon;
grant execute on function public.perfil_publico(uuid) to authenticated;

-- ───────────────────────── publicações ─────────────────────────
-- pergunta: Anúbis pergunta, a tribo responde nos comentários.
alter table public.posts drop constraint posts_tipo_check;
alter table public.posts add constraint posts_tipo_check check (tipo in ('momento', 'relato3h', 'sonho', 'avistamento', 'reflexao', 'caderno', 'pergunta'));

-- Um aviso por dia, no máximo, para cada pessoa: o índice "um por dia" segura os outros.
create function public.avisar_do_anubis(p_post uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
  select q.id, 'forum', case when p.tipo = 'pergunta' then 'Anúbis fez uma pergunta' else 'Anúbis publicou no Fórum' end,
         coalesce(nullif(left(regexp_replace(p.texto, '\s+', ' ', 'g'), 140), ''), 'Toque para ver.'), '/forum/p/' || p.id, (now() at time zone 'America/Sao_Paulo')::date
    from public.posts p join public.profiles v on v.id = p.autor and v.voz
    cross join public.profiles q
   where p.id = p_post and not p.oculto and q.id <> v.id and q.rito_etapa = 'completo' and not q.suspenso and not public.ha_bloqueio(q.id, v.id)
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.avisar_do_anubis(uuid) from public, anon, authenticated;
grant execute on function public.avisar_do_anubis(uuid) to service_role;
drop index public.notificacoes_sem_push;
create index notificacoes_sem_push on public.notificacoes (criada_em)
  where tipo in ('estudo', 'mensagem', 'comentario', 'seguidor', 'live', 'forum') and push_em is null;

-- Publicação apagada leva junto os avisos que apontavam para ela, os de quem publicou e os de toda a tribo.
create or replace function public.limpar_avisos_do_post() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notificacoes where tipo in ('comentario', 'forum') and href = '/forum/p/' || old.id;
  return old;
end $$;

-- ───────────────────────── stories ─────────────────────────
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references public.profiles on delete cascade,
  -- Uma foto (caminho no bucket "fotos") ou um vídeo curto.
  foto text unique,
  midia_id uuid unique references public.midias on delete cascade,
  legenda text not null default '' check (char_length(legenda) <= 200),
  criado_em timestamptz not null default now(),
  -- Depois disso só o admin vê, e só se houver denúncia aberta: a limpeza de hora em hora apaga o resto (lib/stories/faxina.ts).
  expira_em timestamptz not null default now() + interval '24 hours',
  check ((foto is null) <> (midia_id is null))
);
create index on public.stories (autor, criado_em);
create index on public.stories (expira_em);

create table public.story_vistos (
  story_id uuid not null references public.stories on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  gostei boolean not null default false,
  visto_em timestamptz not null default now(),
  primary key (story_id, user_id)
);
create index on public.story_vistos (user_id);

alter table public.stories enable row level security;
alter table public.story_vistos enable row level security;
revoke all on public.stories, public.story_vistos from anon, authenticated;
grant select, delete on public.stories to authenticated;
grant insert (autor, foto, midia_id, legenda) on public.stories to authenticated;
grant select on public.story_vistos to authenticated;

-- As mesmas pessoas que podem ver uma live podem ver um story: membros, sem bloqueio entre os dois, autor não suspenso.
create policy "stories: membros veem por 24 horas" on public.stories for select to authenticated using (
  public.eh_admin() or (expira_em > now() and (autor = auth.uid() or public.pode_ver_live(autor)))
);
create policy "stories: cada um publica o seu" on public.stories for insert to authenticated with check (autor = auth.uid() and public.eh_membro());
create policy "stories: autor ou admin apaga" on public.stories for delete to authenticated using (autor = auth.uid() or public.eh_admin());
-- Quem viu: a própria pessoa sabe de si; quem publicou sabe de todos.
create policy "vistos: o próprio ou quem publicou" on public.story_vistos for select to authenticated using (
  user_id = auth.uid() or exists (select 1 from public.stories s where s.id = story_id and s.autor = auth.uid())
);

create function public.conferir_story() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.foto is not null and new.foto !~ ('^' || new.autor || '/story-[0-9a-f-]{36}\.jpg$') then
    raise exception 'foto indisponível' using errcode = '42501';
  end if;
  if new.midia_id is not null and not exists (
    select 1 from public.midias m where m.id = new.midia_id and m.dono = new.autor and m.tipo = 'video' and m.estado = 'pronta' and m.duracao <= 61
      and not exists (select 1 from public.post_images i where i.midia_id = m.id) and not exists (select 1 from public.lives l where l.midia_id = m.id)) then
    raise exception 'vídeo indisponível' using errcode = '42501';
  end if;
  -- Um por vez de cada pessoa: dois pedidos juntos não furam o limite.
  perform pg_advisory_xact_lock(hashtext('story:' || new.autor::text));
  if (select count(*) from public.stories s where s.autor = new.autor and s.expira_em > now()) >= 30 then
    raise exception 'muitos stories' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger conferir_story before insert on public.stories for each row execute function public.conferir_story();
-- O mesmo cuidado das publicações: story apagado leva o vídeo.
create trigger levar_midia after delete on public.stories for each row execute function public.levar_midia();
revoke execute on function public.conferir_story() from public, anon, authenticated;

drop policy "mídias: dono ou quem vê a publicação" on public.midias;
create policy "mídias: dono ou quem vê a publicação" on public.midias for select to authenticated using (
  dono = auth.uid() or exists (select 1 from public.post_images pi where pi.midia_id = midias.id) or exists (select 1 from public.stories st where st.midia_id = midias.id)
);
create policy "fotos: quem vê o story" on storage.objects for select to authenticated using (
  bucket_id = 'fotos' and name like '%/story-%' and exists (select 1 from public.stories st where st.foto = name)
);

-- Marca que a pessoa viu e, se ela disser, que gostou. Só vale para o que ela pode ver.
create function public.story_ver(p_story uuid, p_gostei boolean default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.stories s where s.id = p_story and s.expira_em > now() and s.autor <> auth.uid() and public.pode_ver_live(s.autor)) then return; end if;
  insert into public.story_vistos as v (story_id, user_id, gostei) values (p_story, auth.uid(), coalesce(p_gostei, false))
  on conflict (story_id, user_id) do update set gostei = coalesce(p_gostei, v.gostei);
end $$;

-- A roda: quem tem story agora. Primeiro o que eu ainda não vi, com Anúbis e quem eu sigo na frente.
create function public.roda_de_stories() returns table (id uuid, nome_exibicao text, avatar_url text, novos int, total int)
language sql stable security definer set search_path = '' as $$
  with ativos as (
    select s.autor, count(*)::int as total, count(*) filter (where v.user_id is null)::int as novos, max(s.criado_em) as ultimo
      from public.stories s left join public.story_vistos v on v.story_id = s.id and v.user_id = auth.uid()
     where s.expira_em > now() and (s.autor = auth.uid() or public.pode_ver_live(s.autor))
     group by s.autor
  )
  select p.id, p.nome_exibicao, p.avatar_url, case when p.id = auth.uid() then 0 else a.novos end, a.total
    from ativos a join public.profiles p on p.id = a.autor
   where public.eh_membro()
   order by (p.id = auth.uid()) desc, (a.novos > 0) desc, p.voz desc,
            exists (select 1 from public.follows f where f.seguidor = auth.uid() and f.seguido = p.id) desc, a.ultimo desc
   limit 80;
$$;
revoke execute on function public.story_ver(uuid, boolean), public.roda_de_stories() from public, anon;
grant execute on function public.story_ver(uuid, boolean), public.roda_de_stories() to authenticated;

-- ───────────────────────── denúncias ─────────────────────────
alter table public.reports drop constraint reports_alvo_tipo_check;
alter table public.reports add constraint reports_alvo_tipo_check check (alvo_tipo in ('post', 'comment', 'membro', 'mensagem', 'live', 'live_comentario', 'story'));
create or replace function public.completar_denuncia() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.trecho := null;
  new.alvo_autor := null;
  if new.alvo_tipo = 'mensagem' then
    select m.texto, m.autor into new.trecho, new.alvo_autor from public.mensagens m
     where m.id = new.alvo_id and m.autor <> new.autor and public.participa(m.conversa_id);
    if new.alvo_autor is null then raise exception 'mensagem indisponível' using errcode = '42501'; end if;
  elsif new.alvo_tipo = 'live' then
    select coalesce(nullif(l.titulo, ''), 'Transmissão sem título'), l.dono into new.trecho, new.alvo_autor from public.lives l
     where l.id = new.alvo_id and l.estado <> 'preparando' and l.dono <> new.autor;
    if new.alvo_autor is null then raise exception 'live indisponível' using errcode = '42501'; end if;
  elsif new.alvo_tipo = 'live_comentario' then
    select c.texto, c.autor into new.trecho, new.alvo_autor from public.live_comentarios c where c.id = new.alvo_id and c.autor <> new.autor;
    if new.alvo_autor is null then raise exception 'comentário indisponível' using errcode = '42501'; end if;
  elsif new.alvo_tipo = 'story' then
    select case when s.foto is null then 'Story em vídeo' else 'Story com foto' end || coalesce(': ' || nullif(s.legenda, ''), ''), s.autor into new.trecho, new.alvo_autor from public.stories s
     where s.id = new.alvo_id and s.autor <> new.autor and s.expira_em > now() and public.pode_ver_live(s.autor);
    if new.alvo_autor is null then raise exception 'story indisponível' using errcode = '42501'; end if;
  end if;
  return new;
end $$;

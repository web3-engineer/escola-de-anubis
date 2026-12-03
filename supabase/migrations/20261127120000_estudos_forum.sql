-- Conteúdo editorial e leitura individual das novidades do canal.
create table public.estudo_modulos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 120),
  descricao text not null default '' check (char_length(descricao) <= 400),
  conteudo text not null default '' check (char_length(conteudo) <= 30000),
  tipo text not null check (tipo in ('curso', 'leitura', 'video', 'transmissao')),
  youtube_id text check (youtube_id is null or youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  ordem integer not null default 0,
  publicado boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.estudo_modulos enable row level security;
create policy "estudos: membros leem publicados" on public.estudo_modulos for select to authenticated using (
  exists (select 1 from public.profiles where id=auth.uid() and rito_etapa='completo' and not suspenso)
  and (publicado or exists (select 1 from public.profiles where id=auth.uid() and papel='admin' and not suspenso))
);
create policy "estudos: admin insere" on public.estudo_modulos for insert to authenticated with check (
  exists (select 1 from public.profiles where id=auth.uid() and papel='admin' and rito_etapa='completo' and not suspenso)
);
create policy "estudos: admin edita" on public.estudo_modulos for update to authenticated using (
  exists (select 1 from public.profiles where id=auth.uid() and papel='admin' and rito_etapa='completo' and not suspenso)
) with check (exists (select 1 from public.profiles where id=auth.uid() and papel='admin' and rito_etapa='completo' and not suspenso));
revoke all on public.estudo_modulos from anon, authenticated;
grant select, insert, update on public.estudo_modulos to authenticated;

create table public.youtube_videos_lidos (
  user_id uuid not null references public.profiles on delete cascade,
  video_id text not null check (video_id ~ '^[A-Za-z0-9_-]{11}$'),
  lido_em timestamptz not null default now(),
  primary key(user_id, video_id)
);
alter table public.youtube_videos_lidos enable row level security;
create policy "youtube: dono le" on public.youtube_videos_lidos for select to authenticated using (user_id=auth.uid());
create policy "youtube: dono marca" on public.youtube_videos_lidos for insert to authenticated with check (user_id=auth.uid());
revoke all on public.youtube_videos_lidos from anon, authenticated;
grant select, insert on public.youtube_videos_lidos to authenticated;

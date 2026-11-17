-- Escola de Anúbis — esquema base (v0). Toda tabela com RLS.

-- ───────────────────────── perfis ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nome_exibicao text not null default 'Centelha' check (char_length(nome_exibicao) between 1 and 60),
  avatar_url text,
  papel text not null default 'membro' check (papel in ('membro', 'admin')),
  alquimia_status text not null default 'nenhum' check (alquimia_status in ('nenhum', 'pendente', 'aprovado', 'recusado')),
  rito_etapa text not null default 'convite' check (rito_etapa in ('convite', 'nascimento', 'perguntas', 'completo')),
  capitulo smallint check (capitulo between 1 and 7),
  respostas_desperto smallint[],
  visibilidade jsonb not null default '{}'::jsonb,
  maior_18_em timestamptz,
  suspenso boolean not null default false,
  criado_em timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.eh_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and papel = 'admin');
$$;

create or replace function public.eh_membro() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and rito_etapa <> 'convite' and not suspenso);
$$;

create or replace function public.alquimia_aprovado() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and (alquimia_status = 'aprovado' or papel = 'admin') and not suspenso);
$$;

create policy "perfil: dono lê" on public.profiles for select using (id = auth.uid() or public.eh_admin());
create policy "perfil: dono altera" on public.profiles for update using (id = auth.uid() or public.eh_admin());

-- Campos que só o admin (ou funções do sistema) mudam.
create or replace function public.proteger_perfil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and not public.eh_admin() then
    new.papel := old.papel;
    new.alquimia_status := old.alquimia_status;
    new.suspenso := old.suspenso;
    new.maior_18_em := old.maior_18_em;
    if old.rito_etapa = 'convite' then
      new.rito_etapa := 'convite';
    end if;
  end if;
  return new;
end $$;
create trigger proteger_perfil before update on public.profiles
  for each row execute function public.proteger_perfil();

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nome_exibicao, avatar_url)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1), 'Centelha'), 60),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── nascimento e mapa ─────────────────────────
create table public.birth_data (
  user_id uuid primary key references public.profiles on delete cascade,
  data date not null,
  hora time,
  cidade text not null,
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180),
  fuso_iana text not null,
  atualizado_em timestamptz not null default now()
);
alter table public.birth_data enable row level security;
create policy "nascimento: só o dono" on public.birth_data for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.charts (
  user_id uuid primary key references public.profiles on delete cascade,
  dados jsonb not null,
  versao smallint not null default 1,
  calculado_em timestamptz not null default now()
);
alter table public.charts enable row level security;
create policy "mapa: só o dono" on public.charts for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Perfil público: só o que a pessoa liberou em `visibilidade` (padrão: nada do mapa).
create or replace function public.perfil_publico(uid uuid)
returns table (id uuid, nome_exibicao text, avatar_url text, sol text, lua text, asc_signo text, capitulo smallint, seguidores_visiveis boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.nome_exibicao, p.avatar_url,
    case when (p.visibilidade ->> 'sol')::boolean then c.dados -> 'corpos' -> 'sol' ->> 'signo' end,
    case when (p.visibilidade ->> 'lua')::boolean then c.dados -> 'corpos' -> 'lua' ->> 'signo' end,
    case when (p.visibilidade ->> 'asc')::boolean then c.dados ->> 'ascSigno' end,
    case when (p.visibilidade ->> 'capitulo')::boolean then p.capitulo end,
    false
  from public.profiles p
  left join public.charts c on c.user_id = p.id
  where p.id = uid and public.eh_membro();
$$;

-- ───────────────────────── convites ─────────────────────────
create table public.invites (
  codigo text primary key check (codigo ~ '^[A-Z0-9-]{6,32}$'),
  criado_por uuid references public.profiles on delete set null,
  nota text,
  usado_por uuid references public.profiles on delete set null,
  usado_em timestamptz,
  expira_em timestamptz,
  revogado boolean not null default false,
  criado_em timestamptz not null default now()
);
alter table public.invites enable row level security;
create policy "convites: admin" on public.invites for all using (public.eh_admin()) with check (public.eh_admin());

create or replace function public.convite_valido(codigo text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.invites i
    where i.codigo = upper(trim(convite_valido.codigo)) and i.usado_por is null and not i.revogado
      and (i.expira_em is null or i.expira_em > now())
  );
$$;
grant execute on function public.convite_valido(text) to anon, authenticated;

-- Consome o convite e libera a pessoa para o resto do rito. Exige confirmação de 18+.
create or replace function public.usar_convite(codigo text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  ok boolean;
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from public.profiles where id = auth.uid() and rito_etapa <> 'convite') then return true; end if;
  update public.invites i set usado_por = auth.uid(), usado_em = now()
   where i.codigo = upper(trim(usar_convite.codigo)) and i.usado_por is null and not i.revogado
     and (i.expira_em is null or i.expira_em > now());
  ok := found;
  if ok then
    update public.profiles set rito_etapa = 'nascimento', maior_18_em = now() where id = auth.uid();
  end if;
  return ok;
end $$;
revoke execute on function public.usar_convite(text) from anon;

-- ───────────────────────── oráculo ─────────────────────────
create table public.oracle_threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  titulo text not null default 'Pergunta das três',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.oracle_threads enable row level security;
create policy "oráculo: só o dono" on public.oracle_threads for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.oracle_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.oracle_threads on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  papel text not null check (papel in ('user', 'assistant')),
  conteudo jsonb not null,
  texto text,
  links_validos jsonb not null default '[]'::jsonb,
  tokens_entrada int,
  tokens_saida int,
  criado_em timestamptz not null default now()
);
alter table public.oracle_messages enable row level security;
create policy "mensagens: só o dono" on public.oracle_messages for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create index on public.oracle_messages (thread_id, criado_em);
create index on public.oracle_messages (user_id, criado_em) where papel = 'user';

-- ───────────────────────── fórum e alquimia ─────────────────────────
create table public.blocks (
  bloqueador uuid not null references public.profiles on delete cascade,
  bloqueado uuid not null references public.profiles on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (bloqueador, bloqueado)
);
alter table public.blocks enable row level security;
create policy "bloqueios: só o dono" on public.blocks for all using (bloqueador = auth.uid()) with check (bloqueador = auth.uid());

create or replace function public.bloqueado_por_mim(outro uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where bloqueador = auth.uid() and bloqueado = outro);
$$;

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references public.profiles on delete cascade,
  espaco text not null default 'forum' check (espaco in ('forum', 'alquimia_a', 'alquimia_b')),
  tipo text not null check (tipo in ('relato3h', 'sonho', 'avistamento', 'reflexao', 'caderno')),
  texto text not null check (char_length(texto) between 1 and 8000),
  caderno jsonb,
  ocorrido_em timestamptz,
  local_texto text check (char_length(local_texto) <= 120),
  oculto boolean not null default false,
  criado_em timestamptz not null default now()
);
alter table public.posts enable row level security;
create index on public.posts (espaco, criado_em desc);
create index on public.posts (autor, criado_em desc);

create or replace function public.pode_ver_espaco(espaco text) returns boolean
language sql stable set search_path = '' as $$
  select public.eh_membro() and (espaco = 'forum' or public.alquimia_aprovado());
$$;

create policy "posts: membros leem" on public.posts for select using (
  public.eh_admin()
  or autor = auth.uid()
  or (public.pode_ver_espaco(espaco) and not oculto and not public.bloqueado_por_mim(autor))
);
create policy "posts: membro publica" on public.posts for insert with check (
  autor = auth.uid() and public.pode_ver_espaco(espaco) and not oculto
);
create policy "posts: autor edita" on public.posts for update using (autor = auth.uid() or public.eh_admin());
create policy "posts: autor ou admin apaga" on public.posts for delete using (autor = auth.uid() or public.eh_admin());

create or replace function public.proteger_post() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and not public.eh_admin() then
    new.oculto := old.oculto;
    new.autor := old.autor;
    new.espaco := old.espaco;
  end if;
  return new;
end $$;
create trigger proteger_post before update on public.posts for each row execute function public.proteger_post();

create table public.post_images (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts on delete cascade,
  autor uuid not null references public.profiles on delete cascade,
  path text not null unique,
  ordem smallint not null default 0 check (ordem between 0 and 3)
);
alter table public.post_images enable row level security;
create policy "imagens: quem vê o post" on public.post_images for select using (
  exists (select 1 from public.posts p where p.id = post_id)
);
create policy "imagens: autor do post" on public.post_images for insert with check (
  autor = auth.uid() and exists (select 1 from public.posts p where p.id = post_id and p.autor = auth.uid())
);
create policy "imagens: autor apaga" on public.post_images for delete using (autor = auth.uid() or public.eh_admin());

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts on delete cascade,
  autor uuid not null references public.profiles on delete cascade,
  texto text not null check (char_length(texto) between 1 and 3000),
  oculto boolean not null default false,
  criado_em timestamptz not null default now()
);
alter table public.comments enable row level security;
create index on public.comments (post_id, criado_em);
create policy "comentários: quem vê o post" on public.comments for select using (
  exists (select 1 from public.posts p where p.id = post_id)
  and (public.eh_admin() or autor = auth.uid() or (not oculto and not public.bloqueado_por_mim(autor)))
);
create policy "comentários: membro comenta" on public.comments for insert with check (
  autor = auth.uid() and public.eh_membro() and not oculto
  and exists (select 1 from public.posts p where p.id = post_id)
);
create policy "comentários: autor ou admin apaga" on public.comments for delete using (autor = auth.uid() or public.eh_admin());
create policy "comentários: admin oculta" on public.comments for update using (public.eh_admin());

create table public.reactions (
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.reactions enable row level security;
create policy "ressoa: quem vê o post" on public.reactions for select using (exists (select 1 from public.posts p where p.id = post_id));
create policy "ressoa: o próprio" on public.reactions for insert with check (
  user_id = auth.uid() and public.eh_membro() and exists (select 1 from public.posts p where p.id = post_id)
);
create policy "ressoa: desfaz o próprio" on public.reactions for delete using (user_id = auth.uid());

create table public.follows (
  seguidor uuid not null references public.profiles on delete cascade,
  seguido uuid not null references public.profiles on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (seguidor, seguido),
  check (seguidor <> seguido)
);
alter table public.follows enable row level security;
-- Sem contador público de seguidores: cada um só vê quem ele mesmo segue.
create policy "seguir: o próprio" on public.follows for all using (seguidor = auth.uid()) with check (seguidor = auth.uid() and public.eh_membro());

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references public.profiles on delete cascade,
  alvo_tipo text not null check (alvo_tipo in ('post', 'comment', 'membro')),
  alvo_id uuid not null,
  motivo text not null check (char_length(motivo) between 1 and 1000),
  status text not null default 'aberta' check (status in ('aberta', 'resolvida')),
  criado_em timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "denúncias: membro denuncia" on public.reports for insert with check (autor = auth.uid() and public.eh_membro() and status = 'aberta');
create policy "denúncias: autor ou admin lê" on public.reports for select using (autor = auth.uid() or public.eh_admin());
create policy "denúncias: admin resolve" on public.reports for update using (public.eh_admin());

create table public.alquimia_applications (
  user_id uuid primary key references public.profiles on delete cascade,
  motivacao text not null check (char_length(motivacao) between 20 and 3000),
  trilhas text[] not null check (trilhas <@ array['a', 'b'] and cardinality(trilhas) between 1 and 2),
  maior_18 boolean not null check (maior_18),
  aceite_termo_em timestamptz not null default now(),
  status text not null default 'pendente' check (status in ('pendente', 'aprovado', 'recusado')),
  decidido_por uuid references public.profiles on delete set null,
  decidido_em timestamptz,
  criado_em timestamptz not null default now()
);
alter table public.alquimia_applications enable row level security;
create policy "candidatura: dono envia" on public.alquimia_applications for insert with check (user_id = auth.uid() and public.eh_membro() and status = 'pendente');
create policy "candidatura: dono ou admin lê" on public.alquimia_applications for select using (user_id = auth.uid() or public.eh_admin());

create or replace function public.candidatura_enviada() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set alquimia_status = 'pendente' where id = new.user_id and alquimia_status in ('nenhum', 'recusado');
  return new;
end $$;
create trigger candidatura_enviada after insert on public.alquimia_applications for each row execute function public.candidatura_enviada();

create or replace function public.decidir_candidatura(alvo uuid, aprovar boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'só o admin decide'; end if;
  update public.alquimia_applications
     set status = case when aprovar then 'aprovado' else 'recusado' end, decidido_por = auth.uid(), decidido_em = now()
   where user_id = alvo;
  update public.profiles set alquimia_status = case when aprovar then 'aprovado' else 'recusado' end where id = alvo;
end $$;

-- Recusada pode tentar de novo: apaga a candidatura antiga.
create policy "candidatura: dono refaz se recusada" on public.alquimia_applications for delete using (user_id = auth.uid() and status = 'recusado');

-- ───────────────────────── storage ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do nothing;

create policy "fotos: dono envia na sua pasta" on storage.objects for insert to authenticated with check (
  bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text and public.eh_membro()
);
create policy "fotos: dono ou quem vê o post" on storage.objects for select to authenticated using (
  bucket_id = 'fotos' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or (name like '%/avatar-%' and public.eh_membro())
    or exists (select 1 from public.post_images pi where pi.path = name)
  )
);
create policy "fotos: dono apaga" on storage.objects for delete to authenticated using (
  bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text
);

-- ───────────────────────── tempo real ─────────────────────────
alter publication supabase_realtime add table public.posts;

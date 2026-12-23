-- Vídeo e áudio nas publicações, transmissões ao vivo, e todos os membros encontráveis do mesmo jeito.

-- ───────────────────────── vídeo e áudio ─────────────────────────
-- O arquivo mora no servidor da Escola (MIDIAS_DIR/<dono>/<id>); aqui fica o registro. Só o servidor escreve.
create table public.midias (
  id uuid primary key default gen_random_uuid(),
  dono uuid not null references public.profiles on delete cascade,
  tipo text not null check (tipo in ('video', 'audio')),
  origem text not null default 'envio' check (origem in ('envio', 'live')),
  estado text not null default 'subindo' check (estado in ('subindo', 'preparando', 'pronta', 'falhou')),
  tamanho bigint not null check (tamanho > 0),
  duracao real,
  largura int,
  altura int,
  -- A altura de cada traço do desenho do som, de 0 a 100.
  onda smallint[],
  erro text,
  criada_em timestamptz not null default now()
);
create index on public.midias (dono, criada_em desc);
alter table public.midias enable row level security;
revoke all on public.midias from anon, authenticated;
grant select on public.midias to authenticated;

alter table public.post_images add column midia_id uuid unique references public.midias on delete cascade;
-- Até quatro fotos ou vídeos, e um áudio.
alter table public.post_images drop constraint post_images_ordem_check;
alter table public.post_images add constraint post_images_ordem_check check (ordem between 0 and 4);

create policy "mídias: dono ou quem vê a publicação" on public.midias for select to authenticated using (
  dono = auth.uid() or exists (select 1 from public.post_images pi where pi.midia_id = midias.id)
);

-- Cada um só publica a mídia que ele mesmo enviou e já está pronta (a foto da própria pasta, a política já confere).
create function public.conferir_anexo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m public.midias;
begin
  if new.midia_id is null then return new; end if;
  select * into m from public.midias where id = new.midia_id and dono = new.autor and estado = 'pronta';
  if m.id is null then raise exception 'mídia indisponível' using errcode = '42501'; end if;
  new.path := new.autor || '/midia-' || m.id;
  new.proporcao := case when m.tipo = 'video' and m.altura > 0 then least(5, greatest(0.2, m.largura::real / m.altura)) end;
  return new;
end $$;
create trigger conferir_anexo before insert on public.post_images for each row execute function public.conferir_anexo();
revoke execute on function public.conferir_anexo() from public, anon, authenticated;

-- A publicação saiu (apagada por quem fez, pela moderação ou com a conta): a mídia dela sai também, e o servidor limpa o disco.
create function public.levar_midia() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.midia_id is not null then delete from public.midias where id = old.midia_id; end if;
  return old;
end $$;
create trigger levar_midia after delete on public.post_images for each row execute function public.levar_midia();
revoke execute on function public.levar_midia() from public, anon, authenticated;

-- ───────────────────────── ao vivo ─────────────────────────
create table public.lives (
  id uuid primary key default gen_random_uuid(),
  dono uuid not null references public.profiles on delete cascade,
  titulo text not null default '' check (char_length(titulo) <= 100),
  -- preparando: a câmera está ligada, mas ninguém foi avisado ainda.
  estado text not null default 'preparando' check (estado in ('preparando', 'ao_vivo', 'encerrada')),
  comentarios_abertos boolean not null default true,
  fixado uuid,
  gravar boolean not null default true,
  egress_id text,
  midia_id uuid references public.midias on delete set null,
  criada_em timestamptz not null default now(),
  comecou_em timestamptz,
  terminou_em timestamptz
);
create unique index lives_uma_por_pessoa on public.lives (dono) where estado <> 'encerrada';
create index lives_ao_vivo on public.lives (comecou_em desc) where estado = 'ao_vivo';

-- À parte de `lives`, que o Fórum escuta em tempo real: um coração não pode atualizar a tela de todo mundo.
create table public.live_numeros (
  live_id uuid primary key references public.lives on delete cascade,
  pico int not null default 0,
  coracoes int not null default 0
);
alter table public.live_numeros enable row level security;
revoke all on public.live_numeros from anon, authenticated;

-- Quem passou pela live. palco: o caminho de quem entra com a própria câmera, sempre com o sim dos dois lados.
create table public.live_presencas (
  live_id uuid not null references public.lives on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  palco text not null default 'plateia' check (palco in ('plateia', 'pediu', 'convidado', 'no_palco')),
  retirada boolean not null default false,
  entrou_em timestamptz not null default now(),
  primary key (live_id, user_id)
);
create index on public.live_presencas (user_id);

create table public.live_comentarios (
  id uuid primary key default gen_random_uuid(),
  live_id uuid not null references public.lives on delete cascade,
  autor uuid not null references public.profiles on delete cascade,
  texto text not null check (char_length(texto) between 1 and 300),
  criado_em timestamptz not null default clock_timestamp()
);
create index on public.live_comentarios (live_id, criado_em desc);
create index on public.live_comentarios (autor);
alter table public.lives add foreign key (fixado) references public.live_comentarios on delete set null;

alter table public.lives enable row level security;
alter table public.live_presencas enable row level security;
alter table public.live_comentarios enable row level security;
revoke all on public.lives, public.live_presencas, public.live_comentarios from anon, authenticated;
-- egress_id é assunto do servidor.
grant select (id, dono, titulo, estado, comentarios_abertos, fixado, gravar, midia_id, criada_em, comecou_em, terminou_em) on public.lives to authenticated;
grant select on public.live_comentarios to authenticated;

create function public.pode_ver_live(p_dono uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.eh_membro() and not public.ha_bloqueio(auth.uid(), p_dono)
     and not exists (select 1 from public.profiles p where p.id = p_dono and p.suspenso);
$$;
revoke execute on function public.pode_ver_live(uuid) from public, anon;
grant execute on function public.pode_ver_live(uuid) to authenticated;

create policy "lives: membros veem" on public.lives for select to authenticated using (
  dono = auth.uid() or public.eh_admin() or (estado <> 'preparando' and public.pode_ver_live(dono))
);
create policy "comentários da live: quem vê a live" on public.live_comentarios for select to authenticated using (
  exists (select 1 from public.lives l where l.id = live_id) and not public.bloqueado_por_mim(autor)
);
create policy "presenças: a própria" on public.live_presencas for select to authenticated using (user_id = auth.uid());
grant select on public.live_presencas to authenticated;

create function public.live_entrou(p_live uuid, p_user uuid, p_agora int) returns void
language sql security definer set search_path = '' as $$
  insert into public.live_presencas (live_id, user_id) values (p_live, p_user) on conflict do nothing;
  insert into public.live_numeros as n (live_id, pico) select id, greatest(p_agora, 0) from public.lives where id = p_live and estado = 'ao_vivo'
  on conflict (live_id) do update set pico = greatest(n.pico, excluded.pico);
$$;
create function public.live_somar_coracoes(p_live uuid, p_n int) returns void
language sql security definer set search_path = '' as $$
  insert into public.live_numeros as n (live_id, coracoes) select id, least(greatest(p_n, 0), 60) from public.lives where id = p_live and estado = 'ao_vivo'
  on conflict (live_id) do update set coracoes = n.coracoes + excluded.coracoes;
$$;
revoke execute on function public.live_entrou(uuid, uuid, int), public.live_somar_coracoes(uuid, int) from public, anon, authenticated;
grant execute on function public.live_entrou(uuid, uuid, int), public.live_somar_coracoes(uuid, int) to service_role;

alter publication supabase_realtime add table public.lives;

-- ───────────────────────── avisos ─────────────────────────
alter table public.notificacoes drop constraint notificacoes_tipo_check;
alter table public.notificacoes add constraint notificacoes_tipo_check
  check (tipo in ('ritual','ceu','forum','loja','comunicado','balanca','conta','recuperacao','afiliados','estudo','mensagem','comentario','seguidor','live'));
drop index public.notificacoes_um_por_dia;
create unique index notificacoes_um_por_dia on public.notificacoes (user_id, tipo, dia)
  where tipo not in ('comunicado', 'estudo', 'mensagem', 'comentario', 'seguidor', 'live');
drop index public.notificacoes_sem_push;
create index notificacoes_sem_push on public.notificacoes (criada_em)
  where tipo in ('estudo', 'mensagem', 'comentario', 'seguidor', 'live') and push_em is null;

-- Quem segue é avisado quando começa; quando acaba, o aviso some: ninguém é chamado para uma live que já terminou.
create function public.avisar_live() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    delete from public.notificacoes where tipo = 'live' and href = '/live/' || old.id;
    return old;
  end if;
  if new.estado = 'ao_vivo' and old.estado = 'preparando' then
    insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
    select f.seguidor, 'live', q.nome_exibicao || ' está ao vivo', coalesce(nullif(new.titulo, ''), 'Entre para assistir.'), '/live/' || new.id, (now() at time zone 'America/Sao_Paulo')::date
      from public.follows f join public.profiles q on q.id = new.dono
     where f.seguido = new.dono and not public.ha_bloqueio(f.seguidor, new.dono);
  elsif new.estado = 'encerrada' and old.estado <> 'encerrada' then
    delete from public.notificacoes where tipo = 'live' and href = '/live/' || new.id;
  end if;
  return new;
end $$;
create trigger avisar_live after update of estado or delete on public.lives for each row execute function public.avisar_live();
revoke execute on function public.avisar_live() from public, anon, authenticated;

-- ───────────────────────── denúncias ─────────────────────────
alter table public.reports drop constraint reports_alvo_tipo_check;
alter table public.reports add constraint reports_alvo_tipo_check check (alvo_tipo in ('post', 'comment', 'membro', 'mensagem', 'live', 'live_comentario'));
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
  end if;
  return new;
end $$;

-- ───────────────────────── todos os perfis ─────────────────────────
-- Todo membro com o rito completo é encontrado e sugerido, tenha ou não foto e bio. Quem já se apresentou vem antes.
create or replace function public.membros_da_tribo(p_termo text default null, p_limite int default 12)
returns table (id uuid, nome_exibicao text, avatar_url text, interesses text[], em_comum int)
language sql stable security definer set search_path = '' as $$
  with eu as (select e.id, e.interesses from public.profiles e where e.id = auth.uid()),
  termo as (select nullif(replace(replace(replace(trim(coalesce(p_termo, '')), '\', '\\'), '%', '\%'), '_', '\_'), '') as t)
  select p.id, p.nome_exibicao, p.avatar_url, p.interesses,
         (select count(*)::int from unnest(p.interesses) i where i = any (eu.interesses))
    from public.profiles p, eu, termo
   where public.eh_membro() and p.id <> eu.id and not p.suspenso and p.rito_etapa = 'completo'
     and not public.ha_bloqueio(eu.id, p.id)
     and case when termo.t is null
              then not exists (select 1 from public.follows f where f.seguidor = eu.id and f.seguido = p.id)
              else p.nome_exibicao ilike '%' || termo.t || '%' end
   order by 5 desc, (p.avatar_url is not null)::int + (p.bio is not null)::int + (cardinality(p.interesses) > 0)::int desc,
            (select max(x.criado_em) from public.posts x where x.autor = p.id and x.espaco = 'forum') desc nulls last, p.criado_em desc
   limit least(greatest(coalesce(p_limite, 12), 1), 30);
$$;

-- A Testemunha: a segunda voz do feed principal. Conta o que o mundo vive, com fonte, e nada sai sem alguém do painel aprovar.

alter table public.profiles add column testemunha boolean not null default false;
create unique index profiles_uma_testemunha on public.profiles (testemunha) where testemunha;
alter table public.profiles add constraint profiles_uma_voz_por_conta check (not (voz and testemunha));

create or replace function public.nome_da_casa(nome text) returns boolean
language sql immutable set search_path = '' as $$
  select regexp_replace(translate(lower(coalesce(nome, '')), 'áàâãäúùûüíìîï', 'aaaaauuuuiiii'), '[^a-z0-9]', '', 'g')
    in ('anubis', 'anubisoficial', 'oficialanubis', 'deusanubis', 'atestemunha', 'atestemunhaoficial', 'testemunhaoficial');
$$;

create or replace function public.proteger_perfil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') then
    -- Nem o admin muda por fora: as duas vozes da casa se ligam no servidor.
    new.voz := old.voz;
    new.testemunha := old.testemunha;
    if not (old.voz or old.testemunha) and new.nome_exibicao is distinct from old.nome_exibicao and public.nome_da_casa(new.nome_exibicao) then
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

-- Quem fala no feed principal.
create function public.vozes_do_feed() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.profiles where (voz or testemunha) and not suspenso and public.eh_membro();
$$;
revoke execute on function public.vozes_do_feed() from public, anon;
grant execute on function public.vozes_do_feed() to authenticated;

create or replace function public.definir_anubis(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set voz = false, nome_exibicao = coalesce(codinome, 'Centelha') where voz and id <> p_id;
  update public.profiles set voz = true, testemunha = false, papel = 'admin', nome_exibicao = 'Anúbis' where id = p_id and not suspenso;
  if not found then raise exception 'conta indisponível' using errcode = 'P0002'; end if;
end $$;

-- A conta Anúbis não pode ser também A Testemunha: são duas vozes.
create function public.definir_testemunha(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = p_id and not suspenso and not voz and rito_etapa = 'completo') then
    raise exception 'conta indisponível' using errcode = 'P0002';
  end if;
  update public.profiles set testemunha = false, nome_exibicao = coalesce(codinome, 'Centelha') where testemunha and id <> p_id;
  update public.profiles set testemunha = true, nome_exibicao = 'A Testemunha' where id = p_id;
end $$;
revoke execute on function public.definir_testemunha(uuid) from public, anon, authenticated;
grant execute on function public.definir_testemunha(uuid) to service_role;

-- ───────────────────────── publicações com fonte ─────────────────────────
create function public.fontes_validas(f jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(f) <> 'array' then false else
    jsonb_array_length(f) <= 8 and not exists (
      select 1 from jsonb_array_elements(f) i
       where jsonb_typeof(i) <> 'object' or coalesce(i ->> 'url', '') !~ '^https?://[^[:space:]"<>]+$' or char_length(i ->> 'url') > 1000
          or char_length(coalesce(i ->> 'titulo', '')) not between 1 and 300 or char_length(coalesce(i ->> 'veiculo', '')) not between 1 and 80) end;
$$;
alter table public.posts add column fontes jsonb not null default '[]' check (public.fontes_validas(fontes));
alter table public.posts drop constraint posts_tipo_check;
alter table public.posts add constraint posts_tipo_check check (tipo in ('momento', 'relato3h', 'sonho', 'avistamento', 'reflexao', 'caderno', 'pergunta', 'mundo'));

-- "O mundo hoje" e as fontes só saem de um rascunho aprovado, pelo servidor: ninguém forja uma notícia com selo de fonte.
create function public.proteger_fontes() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    if new.tipo = 'mundo' or new.fontes <> '[]'::jsonb then raise exception 'só pelo painel' using errcode = '42501'; end if;
  else
    new.fontes := old.fontes;
    if new.tipo = 'mundo' and old.tipo <> 'mundo' then raise exception 'só pelo painel' using errcode = '42501'; end if;
  end if;
  return new;
end $$;
create trigger proteger_fontes before insert or update on public.posts for each row execute function public.proteger_fontes();

-- ───────────────────────── rascunhos ─────────────────────────
create table public.testemunha_rascunhos (
  id uuid primary key default gen_random_uuid(),
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date,
  automatico boolean not null,
  estado text not null default 'escrevendo' check (estado in ('escrevendo', 'rascunho', 'publicado', 'descartado', 'falhou')),
  texto text not null default '' check (char_length(texto) <= 8000),
  fontes jsonb not null default '[]' check (public.fontes_validas(fontes)),
  post_id uuid references public.posts on delete set null,
  decidido_por uuid references public.profiles on delete set null,
  tokens_entrada int not null default 0,
  tokens_saida int not null default 0,
  criado_em timestamptz not null default now(),
  decidido_em timestamptz
);
create index on public.testemunha_rascunhos (criado_em desc);
create unique index testemunha_um_por_vez on public.testemunha_rascunhos (estado) where estado = 'escrevendo';
alter table public.testemunha_rascunhos enable row level security;
revoke all on public.testemunha_rascunhos from anon, authenticated;
grant select on public.testemunha_rascunhos to authenticated;
create policy "rascunhos: só o painel" on public.testemunha_rascunhos for select to authenticated using (public.eh_admin());

-- Reserva a vez antes de gastar com a IA. O automático: um por dia, para na terceira falha e enquanto houver três esperando leitura.
create function public.reservar_rascunho(p_automatico boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date; novo uuid;
begin
  perform pg_advisory_xact_lock(hashtext('testemunha'));
  if not exists (select 1 from public.profiles where testemunha and not suspenso) then return null; end if;
  -- Quem ficou no meio (o servidor caiu) não tranca a vez para sempre.
  update public.testemunha_rascunhos set estado = 'falhou' where estado = 'escrevendo' and criado_em < now() - interval '15 minutes';
  if exists (select 1 from public.testemunha_rascunhos where estado = 'escrevendo') then return null; end if;
  if p_automatico then
    if exists (select 1 from public.testemunha_rascunhos where dia = hoje and estado <> 'falhou')
       or (select count(*) from public.testemunha_rascunhos where dia = hoje and automatico) >= 3
       or (select count(*) from public.testemunha_rascunhos where estado = 'rascunho') >= 3 then return null; end if;
  elsif (select count(*) from public.testemunha_rascunhos where dia = hoje) >= 8 then
    raise exception 'limite do dia' using errcode = 'P0001';
  end if;
  insert into public.testemunha_rascunhos (automatico) values (p_automatico) returning id into novo;
  return novo;
end $$;

create function public.guardar_rascunho(p_id uuid, p_texto text, p_fontes jsonb, p_entrada int, p_saida int) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_array_length(p_fontes) = 0 or btrim(p_texto) = '' then raise exception 'rascunho sem fonte' using errcode = '23514'; end if;
  update public.testemunha_rascunhos set estado = 'rascunho', texto = p_texto, fontes = p_fontes, tokens_entrada = p_entrada, tokens_saida = p_saida
   where id = p_id and estado = 'escrevendo';
  if not found then return false; end if;
  insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
  select id, 'rascunho', 'A Testemunha escreveu', 'Há um rascunho esperando a sua leitura.', '/admin/testemunha', (now() at time zone 'America/Sao_Paulo')::date
    from public.profiles where papel = 'admin' and rito_etapa = 'completo' and not suspenso
  on conflict do nothing;
  return true;
end $$;

-- Publica como A Testemunha. Tudo junto: dois toques no botão não viram duas publicações.
create function public.publicar_rascunho(p_id uuid, p_texto text, p_fontes jsonb, p_quem uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare r public.testemunha_rascunhos; quem_fala uuid; novo uuid;
begin
  select * into r from public.testemunha_rascunhos where id = p_id for update;
  if r.id is null or r.estado <> 'rascunho' then raise exception 'rascunho já decidido' using errcode = 'P0002'; end if;
  select id into quem_fala from public.profiles where testemunha and not suspenso;
  if quem_fala is null then raise exception 'sem testemunha' using errcode = 'P0002'; end if;
  -- As fontes são as que a busca trouxe: dá para tirar, nunca para pôr outra.
  if btrim(p_texto) = '' or jsonb_array_length(p_fontes) = 0 or not (r.fontes @> p_fontes) then raise exception 'rascunho sem fonte' using errcode = '23514'; end if;
  insert into public.posts (autor, espaco, tipo, texto, fontes) values (quem_fala, 'forum', 'mundo', btrim(p_texto), p_fontes) returning id into novo;
  update public.testemunha_rascunhos set estado = 'publicado', texto = btrim(p_texto), fontes = p_fontes, post_id = novo, decidido_por = p_quem, decidido_em = now() where id = p_id;
  if not exists (select 1 from public.testemunha_rascunhos where estado = 'rascunho') then delete from public.notificacoes where tipo = 'rascunho'; end if;
  return novo;
end $$;

create function public.descartar_rascunho(p_id uuid, p_quem uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.testemunha_rascunhos set estado = 'descartado', decidido_por = p_quem, decidido_em = now() where id = p_id and estado = 'rascunho';
  if not found then return false; end if;
  if not exists (select 1 from public.testemunha_rascunhos where estado = 'rascunho') then delete from public.notificacoes where tipo = 'rascunho'; end if;
  return true;
end $$;
revoke execute on function public.reservar_rascunho(boolean), public.guardar_rascunho(uuid, text, jsonb, int, int), public.publicar_rascunho(uuid, text, jsonb, uuid), public.descartar_rascunho(uuid, uuid), public.proteger_fontes() from public, anon, authenticated;
grant execute on function public.reservar_rascunho(boolean), public.guardar_rascunho(uuid, text, jsonb, int, int), public.publicar_rascunho(uuid, text, jsonb, uuid), public.descartar_rascunho(uuid, uuid) to service_role;

-- ───────────────────────── avisos ─────────────────────────
alter table public.notificacoes drop constraint notificacoes_tipo_check;
alter table public.notificacoes add constraint notificacoes_tipo_check
  check (tipo in ('ritual','ceu','forum','loja','comunicado','balanca','conta','recuperacao','afiliados','estudo','mensagem','comentario','seguidor','live','rascunho'));
drop index public.notificacoes_sem_push;
create index notificacoes_sem_push on public.notificacoes (criada_em)
  where tipo in ('estudo', 'mensagem', 'comentario', 'seguidor', 'live', 'forum', 'rascunho') and push_em is null;

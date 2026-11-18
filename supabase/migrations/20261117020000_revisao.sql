-- Correções da revisão independente (17/11).

-- ───────────── 1. Oráculo: histórico só-leitura + cota diária atômica ─────────────
drop policy "oráculo: só o dono" on public.oracle_threads;
drop policy "mensagens: só o dono" on public.oracle_messages;
create policy "oráculo: dono lê" on public.oracle_threads for select using (user_id = auth.uid());
create policy "oráculo: dono abre" on public.oracle_threads for insert with check (user_id = auth.uid() and public.eh_membro());
create policy "oráculo: dono marca atualização" on public.oracle_threads for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mensagens: dono lê" on public.oracle_messages for select using (user_id = auth.uid());
create policy "mensagens: dono grava" on public.oracle_messages for insert with check (
  user_id = auth.uid() and exists (select 1 from public.oracle_threads t where t.id = thread_id and t.user_id = auth.uid())
);
-- Sem update/delete: a pessoa não apaga perguntas para zerar a cota. Apagar a conta remove tudo em cascata.

-- Pergunta recusada fica visível na conversa, mas não volta para o modelo.
alter table public.oracle_messages add column no_historico boolean not null default true;

create table public.config (chave text primary key, valor text not null);
alter table public.config enable row level security;
create policy "config: admin" on public.config for all using (public.eh_admin()) with check (public.eh_admin());
insert into public.config (chave, valor) values ('oraculo_limite_diario', '20');

-- Uma linha por pergunta, gravada só pela função abaixo (append-only; ninguém apaga).
create table public.oracle_uso (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  criado_em timestamptz not null default now()
);
create index on public.oracle_uso (user_id, criado_em);
alter table public.oracle_uso enable row level security;
create policy "uso: dono lê" on public.oracle_uso for select using (user_id = auth.uid());

-- Confere e reserva a vaga ANTES de chamar o Claude, com trava por usuário (sem corrida entre pedidos paralelos).
-- Devolve as perguntas restantes depois desta (-1 = sem limite), ou null se a cota acabou.
create or replace function public.reservar_pergunta() returns int
language plpgsql security definer set search_path = '' as $$
declare
  limite int := coalesce((select valor::int from public.config where chave = 'oraculo_limite_diario'), 20);
  inicio timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  usadas int;
begin
  if auth.uid() is null or not public.eh_membro() then return null; end if;
  perform pg_advisory_xact_lock(hashtext('oraculo:' || auth.uid()::text));
  if public.eh_admin() then
    insert into public.oracle_uso (user_id) values (auth.uid());
    return -1;
  end if;
  select count(*) into usadas from public.oracle_uso where user_id = auth.uid() and criado_em >= inicio;
  if usadas >= limite then return null; end if;
  insert into public.oracle_uso (user_id) values (auth.uid());
  return limite - usadas - 1;
end $$;
revoke execute on function public.reservar_pergunta() from public, anon;
grant execute on function public.reservar_pergunta() to authenticated;

create or replace function public.restantes_hoje() returns int
language sql stable security definer set search_path = '' as $$
  select case when public.eh_admin() then -1 else greatest(0,
    coalesce((select valor::int from public.config where chave = 'oraculo_limite_diario'), 20)
    - (select count(*)::int from public.oracle_uso where user_id = auth.uid()
         and criado_em >= date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')) end;
$$;
revoke execute on function public.restantes_hoje() from public, anon;
grant execute on function public.restantes_hoje() to authenticated;

-- Painel do admin: totais por dia de todos os membros, sem expor o texto das conversas.
create or replace function public.uso_oraculo(desde timestamptz)
returns table (dia date, perguntas int, tokens_entrada bigint, tokens_saida bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'só o admin'; end if;
  return query
    select d.dia, coalesce(u.n, 0)::int, coalesce(m.ent, 0)::bigint, coalesce(m.sai, 0)::bigint
    from (select distinct (criado_em at time zone 'America/Sao_Paulo')::date as dia from public.oracle_uso where criado_em >= desde) d
    left join (select (criado_em at time zone 'America/Sao_Paulo')::date as dia, count(*) as n from public.oracle_uso where criado_em >= desde group by 1) u using (dia)
    left join (select (criado_em at time zone 'America/Sao_Paulo')::date as dia, sum(tokens_entrada) as ent, sum(tokens_saida) as sai
               from public.oracle_messages where criado_em >= desde and papel = 'assistant' group by 1) m using (dia)
    order by d.dia desc;
end $$;
revoke execute on function public.uso_oraculo(timestamptz) from public, anon;
grant execute on function public.uso_oraculo(timestamptz) to authenticated;

-- ───────────── 2. Alquimia: aprovação por sala ─────────────
alter table public.profiles add column alquimia_salas text[] not null default '{}' check (alquimia_salas <@ array['a', 'b']);
update public.profiles p set alquimia_salas = a.trilhas
  from public.alquimia_applications a where a.user_id = p.id and p.alquimia_status = 'aprovado';

create or replace function public.pode_ver_espaco(espaco text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.eh_membro() and (
    espaco = 'forum'
    or public.eh_admin()
    or (public.alquimia_aprovado() and exists (
      select 1 from public.profiles p where p.id = auth.uid() and right(espaco, 1) = any (p.alquimia_salas)))
  );
$$;

create or replace function public.decidir_candidatura(alvo uuid, aprovar boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'só o admin decide'; end if;
  update public.alquimia_applications
     set status = case when aprovar then 'aprovado' else 'recusado' end, decidido_por = auth.uid(), decidido_em = now()
   where user_id = alvo;
  update public.profiles
     set alquimia_status = case when aprovar then 'aprovado' else 'recusado' end,
         alquimia_salas = case when aprovar then coalesce((select trilhas from public.alquimia_applications where user_id = alvo), '{}') else '{}' end
   where id = alvo;
end $$;

-- ───────────── 3. Perfil: suspenso congela; avatar só de origem confiável ─────────────
create or replace function public.avatar_permitido(url text, dono uuid) returns boolean
language sql immutable set search_path = '' as $$
  select url is null
      or url like 'https://lh3.googleusercontent.com/%'
      or url like 'fotos/' || dono::text || '/avatar-%';
$$;

create or replace function public.proteger_perfil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and not public.eh_admin() then
    new.papel := old.papel;
    new.alquimia_status := old.alquimia_status;
    new.alquimia_salas := old.alquimia_salas;
    new.suspenso := old.suspenso;
    new.maior_18_em := old.maior_18_em;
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

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  avatar text := new.raw_user_meta_data ->> 'avatar_url';
begin
  insert into public.profiles (id, nome_exibicao, avatar_url)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1), 'Centelha'), 60),
    case when public.avatar_permitido(avatar, new.id) then avatar end
  );
  return new;
end $$;

-- ───────────── 4. Posts e fotos: suspenso não edita; foto só da própria pasta ─────────────
drop policy "posts: autor edita" on public.posts;
create policy "posts: autor edita" on public.posts for update using ((autor = auth.uid() and public.eh_membro()) or public.eh_admin());

drop policy "imagens: autor do post" on public.post_images;
create policy "imagens: autor do post" on public.post_images for insert with check (
  autor = auth.uid() and public.eh_membro()
  and split_part(path, '/', 1) = auth.uid()::text
  and exists (select 1 from public.posts p where p.id = post_id and p.autor = auth.uid())
);

-- ───────────── 5. Convites: usar_convite só para logados ─────────────
revoke execute on function public.usar_convite(text) from public, anon;
grant execute on function public.usar_convite(text) to authenticated;

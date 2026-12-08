-- Programa de Afiliados: cadastro, histórico de períodos, links por produto e cliques.
-- Membros só leem o que é seu; toda escrita passa pelas funções abaixo.

-- ───────── CPF ─────────
create or replace function public.cpf_valido(p text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  soma int;
  resto int;
begin
  if p is null or p !~ '^[0-9]{11}$' or p ~ '^(.)\1{10}$' then return false; end if;
  for n in 9..10 loop
    soma := 0;
    for i in 1..n loop
      soma := soma + substr(p, i, 1)::int * (n + 2 - i);
    end loop;
    resto := (soma * 10) % 11;
    if resto = 10 then resto := 0; end if;
    if resto <> substr(p, n + 1, 1)::int then return false; end if;
  end loop;
  return true;
end $$;

-- ───────── Tabelas ─────────
create table public.afiliados (
  id uuid primary key default gen_random_uuid(),
  -- Conta apagada: o cadastro fica (sem dono) para o pagamento final e a guarda fiscal.
  user_id uuid unique references public.profiles(id) on delete set null,
  codigo text not null unique check (codigo ~ '^[A-HJ-NP-Z2-9]{8}$'),
  nome_completo text check (nome_completo is null or char_length(nome_completo) between 5 and 120),
  cpf text check (cpf is null or public.cpf_valido(cpf)),
  pix_tipo text check (pix_tipo is null or pix_tipo in ('cpf', 'email', 'telefone', 'aleatoria')),
  pix_chave text check (pix_chave is null or char_length(pix_chave) between 1 and 140),
  termos_versao int not null check (termos_versao >= 1),
  termos_aceitos_em timestamptz not null,
  dados_autorizados_em timestamptz not null,
  ultimo_pagamento_em timestamptz,
  dados_apagados_em timestamptz,
  criado_em timestamptz not null default now(),
  check (dados_apagados_em is not null
         or (nome_completo is not null and cpf is not null and pix_tipo is not null and pix_chave is not null))
);
-- Um CPF por conta existente. O cadastro de uma conta apagada guarda o CPF sem impedir que a pessoa volte.
create unique index afiliados_cpf_unico on public.afiliados (cpf) where cpf is not null and user_id is not null;

create table public.afiliados_periodos (
  id bigint generated always as identity primary key,
  afiliado_id uuid references public.afiliados(id) on delete cascade,
  tipo text not null check (tipo in ('participacao', 'suspensao', 'abertura')),
  inicio timestamptz not null default now(),
  fim timestamptz,
  check (fim is null or fim >= inicio),
  check ((tipo = 'abertura') = (afiliado_id is null))
);
create unique index afiliados_periodo_aberto on public.afiliados_periodos
  (coalesce(afiliado_id, '00000000-0000-0000-0000-000000000000'::uuid), tipo) where fim is null;
create index on public.afiliados_periodos (afiliado_id, tipo, inicio);

create table public.afiliados_links (
  id uuid primary key default gen_random_uuid(),
  afiliado_id uuid not null references public.afiliados(id) on delete cascade,
  produto_id uuid references public.loja_produtos(id) on delete set null,
  ref text not null unique check (ref ~ '^[A-HJ-NP-Z2-9]{8}$'),
  link_curto text check (link_curto is null
    or (link_curto ~ '^https://([a-z0-9-]+\.)*shopee\.com\.br/[^[:space:]]+$' and char_length(link_curto) <= 300)),
  criado_em timestamptz not null default now(),
  unique (afiliado_id, produto_id)
);

create table public.afiliados_cliques (
  id bigint generated always as identity primary key,
  link_id uuid not null references public.afiliados_links(id) on delete cascade,
  dia date not null,
  visitante text not null check (visitante ~ '^[0-9a-f]{64}$'),
  criado_em timestamptz not null default now(),
  unique (link_id, dia, visitante)
);

alter table public.afiliados enable row level security;
alter table public.afiliados_periodos enable row level security;
alter table public.afiliados_links enable row level security;
alter table public.afiliados_cliques enable row level security;

create policy "afiliados: dono ou admin lê" on public.afiliados for select
  using (user_id = auth.uid() or public.eh_admin());
create policy "afiliados_periodos: admin lê" on public.afiliados_periodos for select
  using (public.eh_admin());
create policy "afiliados_links: dono ou admin lê" on public.afiliados_links for select
  using (public.eh_admin() or exists (select 1 from public.afiliados a where a.id = afiliado_id and a.user_id = auth.uid()));

revoke all on public.afiliados, public.afiliados_periodos, public.afiliados_links, public.afiliados_cliques from anon, authenticated;
grant select on public.afiliados, public.afiliados_periodos, public.afiliados_links to authenticated;

insert into public.config (chave, valor) values
  ('afiliados_porcentagem', '50'),
  ('afiliados_minimo_centavos', '5000')
on conflict (chave) do nothing;

alter table public.notificacoes drop constraint notificacoes_tipo_check;
alter table public.notificacoes add constraint notificacoes_tipo_check
  check (tipo in ('ritual','ceu','forum','loja','comunicado','balanca','conta','recuperacao','afiliados'));

-- ───────── Períodos ─────────
create or replace function public.afiliados_aberto() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.afiliados_periodos where tipo = 'abertura' and fim is null);
$$;

create or replace function public.afiliado_ativo(p_afiliado uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.afiliados_periodos
                  where afiliado_id = p_afiliado and tipo = 'participacao' and fim is null);
$$;

create or replace function public.afiliado_suspenso(p_afiliado uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.afiliados_periodos
                  where afiliado_id = p_afiliado and tipo = 'suspensao' and fim is null);
$$;

revoke execute on function public.afiliados_aberto() from public, anon, authenticated;
revoke execute on function public.afiliado_ativo(uuid) from public, anon, authenticated;
revoke execute on function public.afiliado_suspenso(uuid) from public, anon, authenticated;

-- Uma compra credita só se aconteceu com o membro participando, o programa aberto e fora de suspensão.
create or replace function public.afiliado_creditavel(p_afiliado uuid, p_em timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_em is not null
     and exists (select 1 from public.afiliados_periodos
                  where afiliado_id = p_afiliado and tipo = 'participacao'
                    and inicio <= p_em and (fim is null or p_em < fim))
     and exists (select 1 from public.afiliados_periodos
                  where afiliado_id is null and tipo = 'abertura'
                    and inicio <= p_em and (fim is null or p_em < fim))
     and not exists (select 1 from public.afiliados_periodos
                      where afiliado_id = p_afiliado and tipo = 'suspensao'
                        and inicio <= p_em and (fim is null or p_em < fim));
$$;
revoke execute on function public.afiliado_creditavel(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.afiliado_creditavel(uuid, timestamptz) to service_role;

-- ───────── Leitura ─────────
create or replace function public.afiliados_estado()
returns table (aberto boolean, porcentagem int, minimo_centavos int, conexao_ok boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  return query select
    public.afiliados_aberto(),
    coalesce((select valor::int from public.config where chave = 'afiliados_porcentagem'), 50),
    coalesce((select valor::int from public.config where chave = 'afiliados_minimo_centavos'), 5000),
    exists (select 1 from public.config where chave = 'afiliados_conexao_ok_em');
end $$;

create or replace function public.meu_afiliado()
returns table (id uuid, codigo text, nome_completo text, cpf text, pix_tipo text, pix_chave text,
               termos_versao int, ativo boolean, suspenso boolean, entrou_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  return query
    select a.id, a.codigo, a.nome_completo, a.cpf, a.pix_tipo, a.pix_chave, a.termos_versao,
           public.afiliado_ativo(a.id), public.afiliado_suspenso(a.id),
           (select max(p.inicio) from public.afiliados_periodos p where p.afiliado_id = a.id and p.tipo = 'participacao')
      from public.afiliados a
     where a.user_id = auth.uid();
end $$;

-- ───────── Cadastro ─────────
-- Os dados chegam já normalizados pelo app; aqui o banco confere o formato de novo.
create or replace function public.afiliado_dados_validos(p_nome text, p_cpf text, p_pix_tipo text, p_pix_chave text)
returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(
    char_length(btrim(p_nome)) between 5 and 120
    and public.cpf_valido(p_cpf)
    and case p_pix_tipo
          when 'cpf' then public.cpf_valido(p_pix_chave)
          when 'email' then p_pix_chave ~ '^[^[:space:]@A-Z]+@[^[:space:]@A-Z]+\.[^[:space:]@A-Z]+$' and char_length(p_pix_chave) <= 77
          when 'telefone' then p_pix_chave ~ '^\+55[1-9]{2}[0-9]{8,9}$'
          when 'aleatoria' then p_pix_chave ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          else false
        end, false);
$$;
revoke execute on function public.afiliado_dados_validos(text, text, text, text) from public, anon, authenticated;

create or replace function public.afiliado_entrar(p_nome text, p_cpf text, p_pix_tipo text, p_pix_chave text, p_termos_versao int)
returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
  novo text;
  tentativa int := 0;
  restricao text;
  v_af public.afiliados;
begin
  -- Trava o perfil: dois cliques ao mesmo tempo não criam dois cadastros.
  perform 1 from public.profiles p
   where p.id = auth.uid() and p.rito_etapa = 'completo' and not p.suspenso
   for update;
  if auth.uid() is null or not found then
    raise exception 'afiliado_nao_autorizado' using errcode = '42501';
  end if;
  if not public.afiliados_aberto() then
    raise exception 'afiliados_fechado' using errcode = 'P0001';
  end if;
  if not public.afiliado_dados_validos(p_nome, p_cpf, p_pix_tipo, p_pix_chave)
     or p_termos_versao is null or p_termos_versao < 1 then
    raise exception 'afiliado_dados_invalidos' using errcode = '22023';
  end if;
  if exists (select 1 from public.afiliados a
              where a.cpf = p_cpf and a.user_id is not null and a.user_id <> auth.uid()) then
    raise exception 'afiliado_cpf_em_uso' using errcode = '23505';
  end if;

  select * into v_af from public.afiliados a where a.user_id = auth.uid() for update;
  if not found then
    loop
      tentativa := tentativa + 1;
      bytes := extensions.gen_random_bytes(8);
      novo := '';
      for k in 0..7 loop
        novo := novo || substr(alfabeto, (get_byte(bytes, k) % 32) + 1, 1);
      end loop;
      begin
        insert into public.afiliados (user_id, codigo, nome_completo, cpf, pix_tipo, pix_chave,
                                      termos_versao, termos_aceitos_em, dados_autorizados_em)
        values (auth.uid(), novo, btrim(p_nome), p_cpf, p_pix_tipo, p_pix_chave, p_termos_versao, now(), now())
        returning * into v_af;
        exit;
      exception when unique_violation then
        get stacked diagnostics restricao = constraint_name;
        if restricao = 'afiliados_cpf_unico' then
          raise exception 'afiliado_cpf_em_uso' using errcode = '23505';
        end if;
        if tentativa >= 3 then raise; end if;
      end;
    end loop;
  else
    update public.afiliados a
       set nome_completo = btrim(p_nome), cpf = p_cpf, pix_tipo = p_pix_tipo, pix_chave = p_pix_chave,
           termos_versao = greatest(a.termos_versao, p_termos_versao), termos_aceitos_em = now(),
           dados_autorizados_em = now(), dados_apagados_em = null
     where a.id = v_af.id;
  end if;

  if not public.afiliado_ativo(v_af.id) then
    insert into public.afiliados_periodos (afiliado_id, tipo) values (v_af.id, 'participacao');
  end if;
  return v_af.codigo;
end $$;

-- O dono corrige os dados a qualquer momento, mesmo fora do programa ou com ele fechado.
create or replace function public.afiliado_atualizar_dados(p_nome text, p_cpf text, p_pix_tipo text, p_pix_chave text)
returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.afiliados where user_id = auth.uid()) then
    raise exception 'afiliado_nao_autorizado' using errcode = '42501';
  end if;
  if not public.afiliado_dados_validos(p_nome, p_cpf, p_pix_tipo, p_pix_chave) then
    raise exception 'afiliado_dados_invalidos' using errcode = '22023';
  end if;
  if exists (select 1 from public.afiliados a
              where a.cpf = p_cpf and a.user_id is not null and a.user_id <> auth.uid()) then
    raise exception 'afiliado_cpf_em_uso' using errcode = '23505';
  end if;
  update public.afiliados
     set nome_completo = btrim(p_nome), cpf = p_cpf, pix_tipo = p_pix_tipo, pix_chave = p_pix_chave,
         dados_apagados_em = null
   where user_id = auth.uid();
exception when unique_violation then
  raise exception 'afiliado_cpf_em_uso' using errcode = '23505';
end $$;

create or replace function public.afiliado_aceitar_termos(p_versao int) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.afiliados where user_id = auth.uid()) then
    raise exception 'afiliado_nao_autorizado' using errcode = '42501';
  end if;
  if p_versao is null or p_versao < 1 then
    raise exception 'afiliado_dados_invalidos' using errcode = '22023';
  end if;
  update public.afiliados
     set termos_versao = p_versao, termos_aceitos_em = now()
   where user_id = auth.uid() and termos_versao <= p_versao;
end $$;

create or replace function public.afiliado_sair() returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  update public.afiliados_periodos p set fim = now()
   where p.tipo = 'participacao' and p.fim is null
     and p.afiliado_id = (select a.id from public.afiliados a where a.user_id = auth.uid());
end $$;

-- ───────── Links ─────────
create or replace function public.afiliado_link(p_produto uuid)
returns table (codigo text, ref text, link_curto text)
language plpgsql volatile security definer set search_path = '' as $$
declare
  alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
  novo text;
  tentativa int := 0;
  v_af public.afiliados;
begin
  select * into v_af from public.afiliados a where a.user_id = auth.uid();
  if auth.uid() is null or not found or not public.eh_membro()
     or not public.afiliados_aberto() or not public.afiliado_ativo(v_af.id) or public.afiliado_suspenso(v_af.id)
     or not exists (select 1 from public.loja_produtos lp where lp.id = p_produto and lp.publicado) then
    raise exception 'afiliado_link_recusado' using errcode = 'P0001';
  end if;

  loop
    return query select v_af.codigo, l.ref, l.link_curto from public.afiliados_links l
                  where l.afiliado_id = v_af.id and l.produto_id = p_produto;
    if found then return; end if;
    tentativa := tentativa + 1;
    bytes := extensions.gen_random_bytes(8);
    novo := '';
    for k in 0..7 loop
      novo := novo || substr(alfabeto, (get_byte(bytes, k) % 32) + 1, 1);
    end loop;
    begin
      -- Dois pedidos ao mesmo tempo: o segundo não insere e lê a linha do primeiro na volta do laço.
      insert into public.afiliados_links (afiliado_id, produto_id, ref)
      values (v_af.id, p_produto, novo)
      on conflict (afiliado_id, produto_id) do nothing;
    exception when unique_violation then
      if tentativa >= 3 then raise; end if;
    end;
    if tentativa >= 4 then
      raise exception 'afiliado_link_recusado' using errcode = 'P0001';
    end if;
  end loop;
end $$;

create or replace function public.afiliado_link_salvar(p_ref text, p_link_curto text) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  update public.afiliados_links l set link_curto = p_link_curto
   where l.ref = p_ref and l.link_curto is null
     and l.afiliado_id = (select a.id from public.afiliados a where a.user_id = auth.uid());
end $$;

create or replace function public.meus_cliques()
returns table (link_id uuid, produto_id uuid, cliques bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  return query
    select l.id, l.produto_id, count(c.id)
      from public.afiliados_links l
      join public.afiliados a on a.id = l.afiliado_id and a.user_id = auth.uid()
      left join public.afiliados_cliques c on c.link_id = l.id
     group by l.id, l.produto_id;
end $$;

revoke execute on function public.afiliados_estado() from public, anon;
revoke execute on function public.meu_afiliado() from public, anon;
revoke execute on function public.afiliado_entrar(text, text, text, text, int) from public, anon;
revoke execute on function public.afiliado_atualizar_dados(text, text, text, text) from public, anon;
revoke execute on function public.afiliado_aceitar_termos(int) from public, anon;
revoke execute on function public.afiliado_sair() from public, anon;
revoke execute on function public.afiliado_link(uuid) from public, anon;
revoke execute on function public.afiliado_link_salvar(text, text) from public, anon;
revoke execute on function public.meus_cliques() from public, anon;
grant execute on function public.afiliados_estado() to authenticated;
grant execute on function public.meu_afiliado() to authenticated;
grant execute on function public.afiliado_entrar(text, text, text, text, int) to authenticated;
grant execute on function public.afiliado_atualizar_dados(text, text, text, text) to authenticated;
grant execute on function public.afiliado_aceitar_termos(int) to authenticated;
grant execute on function public.afiliado_sair() to authenticated;
grant execute on function public.afiliado_link(uuid) to authenticated;
grant execute on function public.afiliado_link_salvar(text, text) to authenticated;
grant execute on function public.meus_cliques() to authenticated;

-- ───────── Suspensão e conta apagada ─────────
create or replace function public.afiliados_suspensao_mudou() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.suspenso and not old.suspenso then
    insert into public.afiliados_periodos (afiliado_id, tipo)
    select a.id, 'suspensao' from public.afiliados a where a.user_id = new.id
    on conflict do nothing;
  elsif old.suspenso and not new.suspenso then
    update public.afiliados_periodos p set fim = now()
     where p.tipo = 'suspensao' and p.fim is null
       and p.afiliado_id in (select a.id from public.afiliados a where a.user_id = new.id);
  end if;
  return new;
end $$;
revoke execute on function public.afiliados_suspensao_mudou() from public, anon, authenticated;
create trigger afiliados_suspensao after update of suspenso on public.profiles
  for each row execute function public.afiliados_suspensao_mudou();

-- Conta apagada encerra a participação. A suspensão aberta fica: o saldo de quem foi suspenso segue retido.
create or replace function public.afiliados_conta_apagada() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.afiliados_periodos p set fim = now()
   where p.tipo = 'participacao' and p.fim is null
     and p.afiliado_id in (select a.id from public.afiliados a where a.user_id = old.id);
  return old;
end $$;
revoke execute on function public.afiliados_conta_apagada() from public, anon, authenticated;
create trigger afiliados_conta_apagada before delete on public.profiles
  for each row execute function public.afiliados_conta_apagada();

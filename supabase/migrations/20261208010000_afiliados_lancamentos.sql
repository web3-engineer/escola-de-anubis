-- Programa de Afiliados: vendas vindas da Shopee, descontos, pagamentos por Pix e guarda dos dados fiscais.
-- Uma venda liberada nunca muda de valor: correções posteriores viram linhas de desconto (ou acréscimo).

create table public.afiliados_pagamentos (
  id uuid primary key default gen_random_uuid(),
  afiliado_id uuid not null references public.afiliados(id),
  valor_centavos bigint not null check (valor_centavos > 0),
  pago_em timestamptz not null default now(),
  pago_por uuid references public.profiles(id) on delete set null
);
create index on public.afiliados_pagamentos (afiliado_id, pago_em);

create table public.afiliados_vendas (
  id uuid primary key default gen_random_uuid(),
  afiliado_id uuid not null references public.afiliados(id),
  link_id uuid references public.afiliados_links(id) on delete set null,
  conversao_id text not null check (char_length(conversao_id) between 1 and 100),
  pedido_id text not null check (char_length(pedido_id) between 1 and 100),
  item_id text not null check (char_length(item_id) between 1 and 100),
  item_nome text check (item_nome is null or char_length(item_nome) <= 300),
  compra_em timestamptz,
  estado text not null check (estado in ('a_confirmar', 'liberada', 'cancelada')),
  porcentagem smallint not null check (porcentagem between 1 and 100),
  comissao_escola_centavos bigint not null check (comissao_escola_centavos >= 0),
  comissao_centavos bigint not null check (comissao_centavos >= 0),
  liberada_em timestamptz,
  ajustado_centavos bigint not null default 0,
  pagamento_id uuid references public.afiliados_pagamentos(id),
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now(),
  unique (conversao_id, pedido_id, item_id)
);
create index on public.afiliados_vendas (afiliado_id, compra_em);

create table public.afiliados_ajustes (
  id uuid primary key default gen_random_uuid(),
  afiliado_id uuid not null references public.afiliados(id),
  venda_id uuid references public.afiliados_vendas(id),
  valor_centavos bigint not null check (valor_centavos <> 0),
  motivo text not null check (char_length(motivo) between 1 and 200),
  pagamento_id uuid references public.afiliados_pagamentos(id),
  criado_em timestamptz not null default now()
);
create index on public.afiliados_ajustes (afiliado_id);

create table public.afiliados_buscas (
  id bigint generated always as identity primary key,
  inicio timestamptz not null default now(),
  fim timestamptz,
  conversoes int,
  itens int,
  erro text check (erro is null or char_length(erro) <= 500)
);

alter table public.afiliados_pagamentos enable row level security;
alter table public.afiliados_vendas enable row level security;
alter table public.afiliados_ajustes enable row level security;
alter table public.afiliados_buscas enable row level security;

create policy "afiliados_pagamentos: dono ou admin lê" on public.afiliados_pagamentos for select
  using (public.eh_admin() or exists (select 1 from public.afiliados a where a.id = afiliado_id and a.user_id = auth.uid()));
create policy "afiliados_vendas: dono ou admin lê" on public.afiliados_vendas for select
  using (public.eh_admin() or exists (select 1 from public.afiliados a where a.id = afiliado_id and a.user_id = auth.uid()));
create policy "afiliados_ajustes: dono ou admin lê" on public.afiliados_ajustes for select
  using (public.eh_admin() or exists (select 1 from public.afiliados a where a.id = afiliado_id and a.user_id = auth.uid()));
create policy "afiliados_buscas: admin lê" on public.afiliados_buscas for select using (public.eh_admin());

revoke all on public.afiliados_pagamentos, public.afiliados_vendas, public.afiliados_ajustes, public.afiliados_buscas
  from anon, authenticated;
grant select on public.afiliados_pagamentos, public.afiliados_vendas, public.afiliados_ajustes, public.afiliados_buscas
  to authenticated;

-- ───────── Saldo ─────────
create or replace function public.afiliado_saldo(p_afiliado uuid) returns table (liberado bigint, a_confirmar bigint)
language sql stable security definer set search_path = '' as $$
  select
    coalesce((select sum(v.comissao_centavos) from public.afiliados_vendas v
               where v.afiliado_id = p_afiliado and v.liberada_em is not null and v.pagamento_id is null), 0)::bigint
    + coalesce((select sum(j.valor_centavos) from public.afiliados_ajustes j
                 where j.afiliado_id = p_afiliado and j.pagamento_id is null), 0)::bigint,
    coalesce((select sum(v.comissao_centavos) from public.afiliados_vendas v
               where v.afiliado_id = p_afiliado and v.estado = 'a_confirmar' and v.liberada_em is null), 0)::bigint;
$$;
revoke execute on function public.afiliado_saldo(uuid) from public, anon, authenticated;

create or replace function public.meu_saldo() returns table (liberado bigint, a_confirmar bigint)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  select a.id into v_id from public.afiliados a where a.user_id = auth.uid();
  if v_id is null then
    return query select 0::bigint, 0::bigint;
  else
    return query select s.liberado, s.a_confirmar from public.afiliado_saldo(v_id) s;
  end if;
end $$;
revoke execute on function public.meu_saldo() from public, anon;
grant execute on function public.meu_saldo() to authenticated;

-- "R$ 1.234,56" para o texto do aviso.
create or replace function public.afiliados_reais(p_centavos bigint) returns text
language sql immutable set search_path = '' as $$
  select 'R$ ' || translate(to_char(p_centavos / 100.0, 'FM999,999,999,990.00'), ',.', '.,');
$$;
revoke execute on function public.afiliados_reais(bigint) from public, anon, authenticated;

-- ───────── Busca diária (service_role) ─────────
create or replace function public.afiliados_registrar_conexao() returns void
language sql volatile security definer set search_path = '' as $$
  insert into public.config (chave, valor) values ('afiliados_conexao_ok_em', now()::text)
  on conflict (chave) do update set valor = excluded.valor;
$$;

create or replace function public.afiliados_registrar_itens(p_itens jsonb) returns int
language plpgsql volatile security definer set search_path = '' as $$
declare
  it jsonb;
  v_af uuid;
  v_link uuid;
  v_venda public.afiliados_vendas;
  v_pct int := coalesce((select valor::int from public.config where chave = 'afiliados_porcentagem'), 50);
  v_estado text;
  v_escola bigint;
  v_compra timestamptz;
  v_efetivo bigint;
  v_delta bigint;
  v_motivo text;
  gravados int := 0;
begin
  for it in select value from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) loop
    v_estado := it->>'estado';
    if v_estado is null or v_estado not in ('a_confirmar', 'liberada', 'cancelada')
       or coalesce(it->>'conversao_id', '') = '' or coalesce(it->>'pedido_id', '') = '' or coalesce(it->>'item_id', '') = ''
       or coalesce(it->>'comissao_escola_centavos', '') !~ '^[0-9]{1,15}$' then
      continue;
    end if;
    v_escola := (it->>'comissao_escola_centavos')::bigint;
    v_compra := (it->>'compra_em')::timestamptz;

    -- Trava o cadastro: um pagamento em curso espera o registro terminar (e vice-versa).
    select a.id into v_af from public.afiliados a where a.codigo = it->>'codigo' for update;
    if v_af is null then continue; end if;
    select l.id into v_link from public.afiliados_links l where l.afiliado_id = v_af and l.ref = it->>'ref';

    select * into v_venda from public.afiliados_vendas v
     where v.conversao_id = it->>'conversao_id' and v.pedido_id = it->>'pedido_id' and v.item_id = it->>'item_id'
     for update;

    if not found then
      if not public.afiliado_creditavel(v_af, v_compra) then continue; end if;
      insert into public.afiliados_vendas (afiliado_id, link_id, conversao_id, pedido_id, item_id, item_nome, compra_em,
                                           estado, porcentagem, comissao_escola_centavos, comissao_centavos, liberada_em)
      values (v_af, v_link, it->>'conversao_id', it->>'pedido_id', it->>'item_id', left(it->>'item_nome', 300), v_compra,
              v_estado, v_pct, v_escola, floor(v_escola * v_pct / 100.0)::bigint,
              case when v_estado = 'liberada' then now() end)
      on conflict (conversao_id, pedido_id, item_id) do nothing;
      if found then gravados := gravados + 1; end if;
    elsif v_venda.liberada_em is null then
      update public.afiliados_vendas
         set estado = v_estado, comissao_escola_centavos = v_escola,
             comissao_centavos = floor(v_escola * v_venda.porcentagem / 100.0)::bigint,
             liberada_em = case when v_estado = 'liberada' then now() end,
             item_nome = coalesce(left(it->>'item_nome', 300), item_nome), atualizada_em = now()
       where id = v_venda.id;
      gravados := gravados + 1;
    else
      -- Já liberada: o valor fica; a diferença vira desconto (ou acréscimo) com o motivo.
      v_efetivo := case when v_estado = 'cancelada' then 0 else floor(v_escola * v_venda.porcentagem / 100.0)::bigint end;
      v_delta := v_efetivo - (v_venda.comissao_centavos + v_venda.ajustado_centavos);
      update public.afiliados_vendas
         set estado = case when v_estado = 'cancelada' then 'cancelada' else 'liberada' end,
             comissao_escola_centavos = v_escola, ajustado_centavos = ajustado_centavos + v_delta, atualizada_em = now()
       where id = v_venda.id;
      if v_delta <> 0 then
        v_motivo := case
          when v_estado = 'cancelada' and it->>'motivo' = 'fraude' then 'Venda barrada pela Shopee por suspeita de fraude.'
          when v_estado = 'cancelada' then 'Pedido cancelado na Shopee.'
          when v_delta < 0 and coalesce((it->>'reembolso')::boolean, false) then 'Reembolso parcial informado pela Shopee.'
          when v_delta < 0 then 'Comissão reduzida pela Shopee.'
          else 'Correção da comissão informada pela Shopee.'
        end;
        insert into public.afiliados_ajustes (afiliado_id, venda_id, valor_centavos, motivo)
        values (v_af, v_venda.id, v_delta, v_motivo);
      end if;
      gravados := gravados + 1;
    end if;
  end loop;
  return gravados;
end $$;

-- Apaga nome, CPF e Pix 5 anos depois do último pagamento ou do fim da participação (o que vier depois).
create or replace function public.afiliados_apagar_dados_vencidos() returns int
language plpgsql volatile security definer set search_path = '' as $$
declare
  n int;
begin
  update public.afiliados a
     set nome_completo = null, cpf = null, pix_tipo = null, pix_chave = null, dados_apagados_em = now()
   where a.dados_apagados_em is null
     and not public.afiliado_ativo(a.id)
     and not exists (select 1 from public.afiliados_vendas v
                      where v.afiliado_id = a.id and v.estado = 'a_confirmar' and v.liberada_em is null)
     and greatest(a.ultimo_pagamento_em,
                  (select max(p.fim) from public.afiliados_periodos p where p.afiliado_id = a.id and p.tipo = 'participacao'))
         < now() - interval '5 years';
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.afiliados_registrar_conexao() from public, anon, authenticated;
revoke execute on function public.afiliados_registrar_itens(jsonb) from public, anon, authenticated;
revoke execute on function public.afiliados_apagar_dados_vencidos() from public, anon, authenticated;
grant execute on function public.afiliados_registrar_conexao() to service_role;
grant execute on function public.afiliados_registrar_itens(jsonb) to service_role;
grant execute on function public.afiliados_apagar_dados_vencidos() to service_role;

-- ───────── Admin ─────────
create or replace function public.afiliados_config_salvar(p_porcentagem int, p_minimo_centavos int) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  if p_porcentagem is null or p_porcentagem not between 1 and 100
     or p_minimo_centavos is null or p_minimo_centavos not between 0 and 10000000 then
    raise exception 'afiliado_dados_invalidos' using errcode = '22023';
  end if;
  insert into public.config (chave, valor) values
    ('afiliados_porcentagem', p_porcentagem::text), ('afiliados_minimo_centavos', p_minimo_centavos::text)
  on conflict (chave) do update set valor = excluded.valor;
end $$;

create or replace function public.afiliados_abrir(p_abrir boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  if p_abrir then
    if not exists (select 1 from public.config where chave = 'afiliados_conexao_ok_em') then
      raise exception 'afiliados_sem_conexao' using errcode = 'P0001';
    end if;
    insert into public.afiliados_periodos (tipo) values ('abertura') on conflict do nothing;
  else
    update public.afiliados_periodos set fim = now() where tipo = 'abertura' and fim is null;
  end if;
end $$;

create or replace function public.afiliados_resumo()
returns table (afiliado_id uuid, codinome text, entrou_em timestamptz, situacao text,
               liberado bigint, a_confirmar bigint, cliques bigint, vendas bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  return query
    select a.id, pr.codinome,
           (select max(p.inicio) from public.afiliados_periodos p where p.afiliado_id = a.id and p.tipo = 'participacao'),
           case when a.user_id is null then 'conta_apagada'
                when public.afiliado_suspenso(a.id) then 'suspenso'
                when public.afiliado_ativo(a.id) then 'ativo'
                else 'saiu' end,
           s.liberado, s.a_confirmar,
           (select count(*) from public.afiliados_cliques c join public.afiliados_links l on l.id = c.link_id
             where l.afiliado_id = a.id),
           (select count(*) from public.afiliados_vendas v where v.afiliado_id = a.id and v.estado <> 'cancelada')
      from public.afiliados a
      left join public.profiles pr on pr.id = a.user_id
      cross join lateral public.afiliado_saldo(a.id) s
     order by 3 desc nulls last;
end $$;

create or replace function public.afiliados_a_pagar()
returns table (afiliado_id uuid, codinome text, nome_completo text, cpf text, pix_tipo text, pix_chave text,
               valor_centavos bigint, motivo text)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_minimo bigint := coalesce((select valor::bigint from public.config where chave = 'afiliados_minimo_centavos'), 5000);
begin
  if not public.eh_admin() then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  return query
    select * from (
      select a.id, pr.codinome, a.nome_completo, a.cpf, a.pix_tipo, a.pix_chave, s.liberado,
             case when a.user_id is null then 'conta_apagada'
                  when not public.afiliado_ativo(a.id) then 'saida'
                  when s.liberado >= v_minimo then 'minimo' end as motivo
        from public.afiliados a
        left join public.profiles pr on pr.id = a.user_id
        cross join lateral public.afiliado_saldo(a.id) s
       where s.liberado > 0 and a.dados_apagados_em is null and not public.afiliado_suspenso(a.id)
    ) t
    where t.motivo is not null
    order by t.liberado desc;
end $$;

create or replace function public.afiliados_marcar_pago(p_afiliado uuid, p_valor bigint) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_af public.afiliados;
  v_liberado bigint;
  v_pagamento uuid;
begin
  if not public.eh_admin() then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  -- Trava o cadastro: um segundo clique espera este terminar e encontra o saldo já zerado.
  select * into v_af from public.afiliados a where a.id = p_afiliado for update;
  if not found then raise exception 'afiliados_valor_mudou' using errcode = 'P0001'; end if;
  select s.liberado into v_liberado from public.afiliado_saldo(p_afiliado) s;
  if p_valor is null or p_valor <= 0 or v_liberado <> p_valor or public.afiliado_suspenso(p_afiliado) then
    raise exception 'afiliados_valor_mudou' using errcode = 'P0001';
  end if;

  insert into public.afiliados_pagamentos (afiliado_id, valor_centavos, pago_por)
  values (p_afiliado, p_valor, auth.uid()) returning id into v_pagamento;
  update public.afiliados_vendas set pagamento_id = v_pagamento
   where afiliado_id = p_afiliado and liberada_em is not null and pagamento_id is null;
  update public.afiliados_ajustes set pagamento_id = v_pagamento
   where afiliado_id = p_afiliado and pagamento_id is null;
  update public.afiliados set ultimo_pagamento_em = now() where id = p_afiliado;

  if v_af.user_id is not null then
    insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
    values (v_af.user_id, 'afiliados', 'Comissão paga',
            'Enviamos ' || public.afiliados_reais(p_valor) || ' para a sua chave Pix.',
            '/afiliados/resultados', (now() at time zone 'America/Sao_Paulo')::date)
    on conflict do nothing;
  end if;
  return v_pagamento;
end $$;

revoke execute on function public.afiliados_config_salvar(int, int) from public, anon;
revoke execute on function public.afiliados_abrir(boolean) from public, anon;
revoke execute on function public.afiliados_resumo() from public, anon;
revoke execute on function public.afiliados_a_pagar() from public, anon;
revoke execute on function public.afiliados_marcar_pago(uuid, bigint) from public, anon;
grant execute on function public.afiliados_config_salvar(int, int) to authenticated;
grant execute on function public.afiliados_abrir(boolean) to authenticated;
grant execute on function public.afiliados_resumo() to authenticated;
grant execute on function public.afiliados_a_pagar() to authenticated;
grant execute on function public.afiliados_marcar_pago(uuid, bigint) to authenticated;

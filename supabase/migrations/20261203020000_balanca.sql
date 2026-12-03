-- Balança: pesagem diária do coração. 3 declarações por pesagem, 14 pesagens por ciclo (ver lib/balanca).
-- Toda escrita passa por funções; o cliente só lê e apaga as próprias pesagens antigas.

create table public.pesagens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  dia date not null,
  fuso_iana text not null,
  ciclo_pos smallint not null check (ciclo_pos between 0 and 13),
  respostas jsonb not null,
  leitura text check (char_length(leitura) <= 4000),
  leituras_no_dia smallint not null default 0 check (leituras_no_dia between 0 and 3),
  -- Reserva da leitura (uma por vez, no máximo 6 tentativas por dia, cada uma com validade de 2 minutos).
  leitura_em_andamento_ate timestamptz,
  tentativas_no_dia smallint not null default 0 check (tentativas_no_dia between 0 and 6),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, dia)
);
alter table public.pesagens enable row level security;
create policy "balança: dono lê" on public.pesagens for select using (user_id = auth.uid());
-- Só se apaga pesagem de dia local anterior: apagar a de hoje reabriria a pesagem e a leitura do dia.
create policy "balança: dono apaga as antigas" on public.pesagens for delete
  using (user_id = auth.uid() and dia < (now() at time zone fuso_iana)::date);
revoke all on public.pesagens from anon, authenticated;
grant select, delete on public.pesagens to authenticated;

-- Quantas pesagens a pessoa já fez (nunca diminui): define a posição no ciclo. Sem acesso direto.
create table public.balanca_estado (
  user_id uuid primary key references public.profiles on delete cascade,
  pesagens_feitas int not null default 0 check (pesagens_feitas >= 0)
);
alter table public.balanca_estado enable row level security;
revoke all on public.balanca_estado from anon, authenticated;

-- ───────────────────────── avisos ─────────────────────────
alter table public.notificacoes drop constraint notificacoes_tipo_check;
alter table public.notificacoes add constraint notificacoes_tipo_check
  check (tipo in ('ritual','ceu','forum','loja','comunicado','balanca'));

-- ───────────────────────── validação das respostas ─────────────────────────
-- Devolve as respostas normalizadas (linha aparada, vazia vira null) ou recusa.
-- A posição p_pos usa as declarações 3·p_pos+1 .. 3·p_pos+3, na ordem (mesmo mapa de lib/balanca/ciclo.ts).
create or replace function public._balanca_respostas(p_respostas jsonb, p_pos int)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  item jsonb;
  i int;
  esperado int;
  linha text;
  bruto jsonb;
  saida jsonb := '[]'::jsonb;
begin
  if p_respostas is null or jsonb_typeof(p_respostas) <> 'array' or jsonb_array_length(p_respostas) <> 3 then
    raise exception 'balanca_respostas_invalidas';
  end if;
  for i in 0..2 loop
    item := p_respostas -> i;
    esperado := 3 * p_pos + i + 1;
    if jsonb_typeof(item) <> 'object'
       or jsonb_typeof(item -> 'n') is distinct from 'number'
       or (item ->> 'n')::numeric <> esperado
       or jsonb_typeof(item -> 'peso') is distinct from 'string'
       or (item ->> 'peso') not in ('leve', 'pesa') then
      raise exception 'balanca_respostas_invalidas';
    end if;
    bruto := item -> 'linha';
    if bruto is null or bruto = 'null'::jsonb then
      linha := null;
    elsif jsonb_typeof(bruto) = 'string' then
      linha := nullif(btrim(item ->> 'linha', E' \t\r\n'), '');
      if char_length(linha) > 280 then
        raise exception 'balanca_respostas_invalidas';
      end if;
    else
      raise exception 'balanca_respostas_invalidas';
    end if;
    saida := saida || jsonb_build_array(jsonb_build_object('n', esperado, 'peso', item ->> 'peso', 'linha', linha));
  end loop;
  return saida;
end $$;
revoke execute on function public._balanca_respostas(jsonb, int) from public, anon, authenticated;

-- ───────────────────────── gravar ─────────────────────────
-- Primeira gravação do dia: fixa o ciclo_pos (pesagens_feitas % 14) e soma 1 ao estado.
-- Gravações seguintes do mesmo dia só atualizam as respostas, validadas contra o ciclo_pos gravado.
create or replace function public.pesagem_gravar(p_dia date, p_fuso text, p_respostas jsonb)
returns public.pesagens
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  hoje_utc date := (now() at time zone 'utc')::date;
  existente public.pesagens;
  feitas int;
  pos int;
  resultado public.pesagens;
begin
  if uid is null then
    raise exception 'balanca_sem_sessao' using errcode = '28000';
  end if;
  if not public.eh_membro() then
    raise exception 'balanca_nao_autorizado' using errcode = '42501';
  end if;

  if p_fuso is null or p_fuso !~ '^[A-Za-z0-9_+/-]{1,64}$' then
    raise exception 'balanca_fuso_invalido';
  end if;
  begin
    perform now() at time zone p_fuso;
  exception when others then
    raise exception 'balanca_fuso_invalido';
  end;

  if p_dia is null or p_dia < hoje_utc - 1 or p_dia > hoje_utc + 1 then
    raise exception 'balanca_dia_invalido';
  end if;

  -- Serializa por membro: duplo toque ou duas abas veem o mesmo estado.
  perform pg_advisory_xact_lock(hashtext('balanca:' || uid::text));

  select p.* into existente from public.pesagens p where p.user_id = uid and p.dia = p_dia;
  if found then
    update public.pesagens p
      set respostas = public._balanca_respostas(p_respostas, existente.ciclo_pos), atualizado_em = now()
      where p.id = existente.id
      returning p.* into resultado;
    return resultado;
  end if;

  -- Pesagem nova: só o dia local de hoje, e no máximo uma a cada 12 horas (qualquer dia/fuso).
  -- Sem isso, dias e fusos diferentes dentro de ±1 dia UTC dariam várias pesagens (e leituras) por dia.
  if p_dia <> (now() at time zone p_fuso)::date then
    raise exception 'balanca_dia_invalido';
  end if;
  if exists (select 1 from public.pesagens p where p.user_id = uid and p.criado_em > now() - interval '12 hours') then
    raise exception 'balanca_intervalo';
  end if;

  insert into public.balanca_estado (user_id) values (uid) on conflict do nothing;
  select e.pesagens_feitas into feitas from public.balanca_estado e where e.user_id = uid;
  pos := feitas % 14;

  insert into public.pesagens (user_id, dia, fuso_iana, ciclo_pos, respostas)
  values (uid, p_dia, p_fuso, pos, public._balanca_respostas(p_respostas, pos))
  returning * into resultado;

  update public.balanca_estado e set pesagens_feitas = e.pesagens_feitas + 1 where e.user_id = uid;
  return resultado;
end $$;
revoke execute on function public.pesagem_gravar(date, text, jsonb) from public, anon;
grant execute on function public.pesagem_gravar(date, text, jsonb) to authenticated;

-- ───────────────────────── reservar a leitura ─────────────────────────
-- Antes de chamar o modelo: só a pesagem do dia local da própria pessoa, 3 leituras por dia, uma leitura de cada vez
-- e no máximo 6 tentativas por dia (falhas e recusas gastam tentativa, não leitura). Devolve as leituras que restam.
create or replace function public.pesagem_reservar_leitura(p_id uuid)
returns smallint
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  linha public.pesagens;
begin
  if uid is null then
    raise exception 'balanca_sem_sessao' using errcode = '28000';
  end if;
  if not public.eh_membro() then
    raise exception 'balanca_nao_autorizado' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext('balanca:' || uid::text));

  select p.* into linha from public.pesagens p
    where p.id = p_id and p.user_id = uid and p.dia = (now() at time zone p.fuso_iana)::date;
  if not found then
    raise exception 'balanca_pesagem_nao_encontrada';
  end if;
  if linha.leituras_no_dia >= 3 then
    raise exception 'balanca_limite_leituras';
  end if;
  if linha.leitura_em_andamento_ate is not null and linha.leitura_em_andamento_ate > now() then
    raise exception 'balanca_leitura_em_andamento';
  end if;
  if linha.tentativas_no_dia >= 6 then
    raise exception 'balanca_limite_tentativas';
  end if;

  update public.pesagens p
    set tentativas_no_dia = p.tentativas_no_dia + 1, leitura_em_andamento_ate = now() + interval '2 minutes'
    where p.id = linha.id;
  return (3 - linha.leituras_no_dia)::smallint;
end $$;
revoke execute on function public.pesagem_reservar_leitura(uuid) from public, anon;
grant execute on function public.pesagem_reservar_leitura(uuid) to authenticated;

-- ───────────────────────── liberar a reserva ─────────────────────────
-- Recusa do modelo, falha ou desconexão antes de guardar: solta a reserva para a pessoa poder tentar de novo na hora,
-- sem esperar os 2 minutos. Só a pesagem de hoje da própria pessoa; em qualquer outra linha não faz nada.
-- A tentativa gasta continua contada (o limite de 6 por dia segue valendo).
create or replace function public.pesagem_liberar_leitura(p_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'balanca_sem_sessao' using errcode = '28000';
  end if;
  if not public.eh_membro() then
    raise exception 'balanca_nao_autorizado' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext('balanca:' || uid::text));

  update public.pesagens p
    set leitura_em_andamento_ate = null
    where p.id = p_id and p.user_id = uid and p.dia = (now() at time zone p.fuso_iana)::date
      and p.leitura_em_andamento_ate is not null;
end $$;
revoke execute on function public.pesagem_liberar_leitura(uuid) from public, anon;
grant execute on function public.pesagem_liberar_leitura(uuid) to authenticated;

-- ───────────────────────── guardar a leitura ─────────────────────────
-- Até 3 leituras por pesagem; só a pesagem do dia local da própria pessoa. Devolve quantas leituras o dia tem agora.
create or replace function public.pesagem_guardar_leitura(p_id uuid, p_texto text)
returns smallint
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  linha public.pesagens;
  total smallint;
begin
  if uid is null then
    raise exception 'balanca_sem_sessao' using errcode = '28000';
  end if;
  if not public.eh_membro() then
    raise exception 'balanca_nao_autorizado' using errcode = '42501';
  end if;
  if p_texto is null or char_length(btrim(p_texto)) = 0 or char_length(p_texto) > 4000 then
    raise exception 'balanca_leitura_invalida';
  end if;

  perform pg_advisory_xact_lock(hashtext('balanca:' || uid::text));

  select p.* into linha from public.pesagens p
    where p.id = p_id and p.user_id = uid and p.dia = (now() at time zone p.fuso_iana)::date;
  if not found then
    raise exception 'balanca_pesagem_nao_encontrada';
  end if;
  if linha.leituras_no_dia >= 3 then
    raise exception 'balanca_limite_leituras';
  end if;

  update public.pesagens p
    set leitura = p_texto, leituras_no_dia = p.leituras_no_dia + 1, leitura_em_andamento_ate = null, atualizado_em = now()
    where p.id = linha.id
    returning p.leituras_no_dia into total;
  return total;
end $$;
revoke execute on function public.pesagem_guardar_leitura(uuid, text) from public, anon;
grant execute on function public.pesagem_guardar_leitura(uuid, text) to authenticated;

-- ───────────────────────── contagem ─────────────────────────
create or replace function public.balanca_pesagens_feitas()
returns int
language sql stable security definer set search_path = '' as $$
  select coalesce((select e.pesagens_feitas from public.balanca_estado e where e.user_id = auth.uid()), 0);
$$;
revoke execute on function public.balanca_pesagens_feitas() from public, anon;
grant execute on function public.balanca_pesagens_feitas() to authenticated;

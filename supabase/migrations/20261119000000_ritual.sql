-- Ritual diário (Tarô de Anúbis) e notificações. Toda tabela com RLS.

-- ───────────────────────── tiragens ─────────────────────────
-- Uma por pessoa por dia local. O INSERT só acontece pela função ritual_tirar (sem policy de insert).
create table public.ritual_tiragens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  dia date not null,
  fuso_iana text not null,
  baralho text not null default 'anubis',
  carta smallint not null check (carta between 0 and 21),
  invertida boolean not null,
  ceu jsonb not null default '{}'::jsonb,
  nota text check (char_length(nota) <= 2000),
  criado_em timestamptz not null default now(),
  unique (user_id, dia)
);
alter table public.ritual_tiragens enable row level security;
create policy "ritual: dono lê" on public.ritual_tiragens for select using (user_id = auth.uid());
create policy "ritual: dono anota" on public.ritual_tiragens for update using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Tiragem de menos de 24 horas não se apaga: apagar a de hoje liberaria uma segunda carta no mesmo dia.
create policy "ritual: dono apaga as antigas" on public.ritual_tiragens for delete
  using (user_id = auth.uid() and criado_em < now() - interval '24 hours');
revoke all on public.ritual_tiragens from anon, authenticated;
grant select, delete on public.ritual_tiragens to authenticated;
grant update (nota) on public.ritual_tiragens to authenticated;

-- ───────────────────────── preferências de aviso ─────────────────────────
create table public.notificacao_preferencias (
  user_id uuid primary key references public.profiles on delete cascade,
  fuso_iana text not null,
  lembrete_ativo boolean not null default false,
  lembrete_hora time not null default '09:00',
  silencio_inicio time not null default '22:00',
  silencio_fim time not null default '08:00',
  ceu_ativo boolean not null default false,
  forum_ativo boolean not null default false,
  atualizado_em timestamptz not null default now()
);
alter table public.notificacao_preferencias enable row level security;
create policy "preferências de aviso: só o dono" on public.notificacao_preferencias for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.notificacao_preferencias from anon;

-- ───────────────────────── inscrições de push ─────────────────────────
create table public.push_inscricoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  falhas smallint not null default 0,
  criado_em timestamptz not null default now(),
  ultimo_envio_em timestamptz
);
alter table public.push_inscricoes enable row level security;
create policy "inscrições: dono lê" on public.push_inscricoes for select using (user_id = auth.uid());
create policy "inscrições: dono apaga" on public.push_inscricoes for delete using (user_id = auth.uid());
revoke all on public.push_inscricoes from anon, authenticated;
-- Sem INSERT para o cliente: a inscrição é registrada só pela Server Action (service role), que valida o endpoint
-- contra a lista de serviços de push e aplica o limite de aparelhos por pessoa.
grant select, delete on public.push_inscricoes to authenticated;

-- ───────────────────────── caixa de avisos ─────────────────────────
-- Só o servidor (service role) cria avisos; o dono lê e marca como lido.
create table public.notificacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  tipo text not null check (tipo in ('ritual', 'ceu', 'forum')),
  titulo text not null,
  corpo text not null,
  href text,
  dia date not null,
  criada_em timestamptz not null default now(),
  lida_em timestamptz,
  push_em timestamptz
);
-- Um aviso de cada tipo por dia local: impede duplicata quando o cron roda duas vezes.
create unique index notificacoes_um_por_dia on public.notificacoes (user_id, tipo, dia);
create index on public.notificacoes (user_id, criada_em desc);
alter table public.notificacoes enable row level security;
create policy "avisos: dono lê" on public.notificacoes for select using (user_id = auth.uid());
create policy "avisos: dono marca como lido" on public.notificacoes for update using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.notificacoes from anon, authenticated;
grant select on public.notificacoes to authenticated;
grant update (lida_em) on public.notificacoes to authenticated;

-- ───────────────────────── sorteio ─────────────────────────
-- Tira (ou devolve) a carta do dia. O chamador (Server Action) calcula p_dia (data local) e p_ceu em TypeScript.
-- O sorteio mistura um UUID aleatório do banco à entropia do gesto; o cliente sozinho não decide a carta.
create or replace function public.ritual_tirar(p_entropia text, p_dia date, p_fuso text, p_ceu jsonb)
returns table (
  id uuid, user_id uuid, dia date, fuso_iana text, baralho text, carta smallint, invertida boolean,
  ceu jsonb, nota text, criado_em timestamptz, nova boolean
)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  hoje_utc date := (now() at time zone 'utc')::date;
  existente public.ritual_tiragens;
  ultima timestamptz;
  h bytea;
  sorteada smallint;
  inv boolean;
begin
  if uid is null then
    raise exception 'ritual_sem_sessao' using errcode = '28000';
  end if;
  -- Como reservar_pergunta: só quem terminou o rito e não está suspenso. Isso também mantém quem foi suspenso fora das preferências.
  if not public.eh_membro() then
    raise exception 'ritual_nao_autorizado' using errcode = '42501';
  end if;

  if p_fuso is null or p_fuso !~ '^[A-Za-z0-9_+/-]{1,64}$' then
    raise exception 'ritual_fuso_invalido';
  end if;
  begin
    perform now() at time zone p_fuso;
  exception when others then
    raise exception 'ritual_fuso_invalido';
  end;

  if p_dia is null or p_dia < hoje_utc - 1 or p_dia > hoje_utc + 1 then
    raise exception 'ritual_dia_invalido';
  end if;

  -- Serializa por membro: duas chamadas paralelas (duplo toque, duas abas) veem a mesma tiragem.
  perform pg_advisory_xact_lock(hashtext('ritual:' || uid::text));

  select t.* into existente from public.ritual_tiragens t where t.user_id = uid and t.dia = p_dia;
  if found then
    return query select existente.id, existente.user_id, existente.dia, existente.fuso_iana, existente.baralho,
      existente.carta, existente.invertida, existente.ceu, existente.nota, existente.criado_em, false;
    return;
  end if;

  -- O DETAIL leva o instante (UTC) em que o baralho reabre, para a tela dizer a hora certa.
  select max(t.criado_em) into ultima from public.ritual_tiragens t where t.user_id = uid and t.criado_em > now() - interval '18 hours';
  if ultima is not null then
    raise exception 'ritual_intervalo' using detail = to_char((ultima + interval '18 hours') at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  end if;

  h := sha256(convert_to(gen_random_uuid()::text || ':' || coalesce(p_entropia, ''), 'utf8'));
  sorteada := ((get_byte(h, 0)::bigint * 16777216 + get_byte(h, 1) * 65536 + get_byte(h, 2) * 256 + get_byte(h, 3)) % 22)::smallint;
  inv := get_byte(h, 4) % 2 = 1;

  return query
    with nova_linha as (
      insert into public.ritual_tiragens (user_id, dia, fuso_iana, carta, invertida, ceu)
      values (uid, p_dia, p_fuso, sorteada, inv, coalesce(p_ceu, '{}'::jsonb))
      returning *
    )
    select n.id, n.user_id, n.dia, n.fuso_iana, n.baralho, n.carta, n.invertida, n.ceu, n.nota, n.criado_em, true
    from nova_linha n;

  insert into public.notificacao_preferencias (user_id, fuso_iana) values (uid, p_fuso)
  on conflict on constraint notificacao_preferencias_pkey do update set fuso_iana = excluded.fuso_iana, atualizado_em = now();
end $$;
revoke execute on function public.ritual_tirar(text, date, text, jsonb) from public, anon;
grant execute on function public.ritual_tirar(text, date, text, jsonb) to authenticated;

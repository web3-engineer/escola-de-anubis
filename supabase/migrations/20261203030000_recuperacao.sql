-- Recuperação de acesso: frase de recuperação, pedidos ao admin e limite de tentativas.
-- Tudo isso só é lido/escrito pelo servidor (service_role), exceto os pedidos, que o admin lê e resolve.

-- ───────────────────────── frases ─────────────────────────
-- Guarda só o hash (sha256 hex) da frase normalizada; a frase em si nunca é gravada.
create table public.recuperacao_frases (
  user_id uuid primary key references public.profiles on delete cascade,
  frase_hash text not null unique,
  criada_em timestamptz not null default now()
);
alter table public.recuperacao_frases enable row level security;
revoke all on public.recuperacao_frases from anon, authenticated;

-- ───────────────────────── tentativas ─────────────────────────
create table public.recuperacao_tentativas (
  id bigserial primary key,
  chave text not null,
  tipo text not null check (tipo in ('frase', 'pedido')),
  criada_em timestamptz not null default now()
);
create index recuperacao_tentativas_tipo_idx on public.recuperacao_tentativas (tipo, criada_em);
create index recuperacao_tentativas_chave_idx on public.recuperacao_tentativas (chave, tipo, criada_em);
alter table public.recuperacao_tentativas enable row level security;
revoke all on public.recuperacao_tentativas from anon, authenticated;

-- ───────────────────────── pedidos ─────────────────────────
create table public.recuperacao_pedidos (
  id uuid primary key default gen_random_uuid(),
  codinome text check (char_length(codinome) <= 24),
  contato text check (char_length(contato) <= 120),
  mensagem text check (char_length(mensagem) <= 500),
  criado_em timestamptz not null default now(),
  resolvido_em timestamptz,
  resolvido_por uuid references public.profiles on delete set null,
  -- Resolver apaga contato e mensagem; enquanto aberto, o contato é obrigatório.
  check (resolvido_em is not null or contato is not null)
);
alter table public.recuperacao_pedidos enable row level security;
create policy "pedidos: admin lê" on public.recuperacao_pedidos for select using (public.eh_admin());
create policy "pedidos: admin altera" on public.recuperacao_pedidos for update using (public.eh_admin()) with check (public.eh_admin());
revoke all on public.recuperacao_pedidos from anon, authenticated;
grant select, update on public.recuperacao_pedidos to authenticated;

-- ───────────────────────── limite de tentativas ─────────────────────────
-- Devolve true e registra a tentativa, ou false (sem registrar) se algum limite já foi atingido.
-- frase: 5 por chave (IP) e 1.000 no total por hora; pedido: 3 por chave e 50 no total por dia.
create or replace function public.recuperacao_registrar(p_chave text, p_tipo text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_janela interval;
  v_max_chave int;
  v_max_total int;
begin
  if p_tipo = 'frase' then
    v_janela := interval '1 hour'; v_max_chave := 5; v_max_total := 1000;
  elsif p_tipo = 'pedido' then
    v_janela := interval '1 day'; v_max_chave := 3; v_max_total := 50;
  else
    raise exception 'tipo de tentativa inválido: %', p_tipo;
  end if;

  -- Serializa por tipo: duas chamadas ao mesmo tempo não furam o limite.
  perform pg_advisory_xact_lock(hashtext('recuperacao:' || p_tipo));
  delete from public.recuperacao_tentativas where criada_em < now() - interval '1 day';

  if (select count(*) from public.recuperacao_tentativas where tipo = p_tipo and chave = p_chave and criada_em >= now() - v_janela) >= v_max_chave
     or (select count(*) from public.recuperacao_tentativas where tipo = p_tipo and criada_em >= now() - v_janela) >= v_max_total then
    return false;
  end if;

  insert into public.recuperacao_tentativas (chave, tipo) values (p_chave, p_tipo);
  return true;
end;
$$;
revoke all on function public.recuperacao_registrar(text, text) from public, anon, authenticated;
grant execute on function public.recuperacao_registrar(text, text) to service_role;

-- ───────────────────────── avisos ─────────────────────────
alter table public.notificacoes drop constraint notificacoes_tipo_check;
alter table public.notificacoes add constraint notificacoes_tipo_check
  check (tipo in ('ritual','ceu','forum','loja','comunicado','balanca','conta','recuperacao'));

-- Aviso único para quem já está na Escola: gerar a frase de recuperação (só contas com codinome têm frase).
insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
select id, 'conta', 'Guarde uma frase de recuperação',
  'Ela devolve o seu acesso se você esquecer a senha. Gere e anote em lugar seguro.',
  '/conta#frase', current_date
from public.profiles
where rito_etapa = 'completo' and not suspenso and codinome is not null
on conflict do nothing;

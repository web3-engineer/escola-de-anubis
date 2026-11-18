-- Voz dos livros (Leda, Gemini-TTS): MP3 por parágrafo, gerado na primeira escuta e guardado aqui.
-- Tudo só pelo service role (a rota /api/voz confere o membro): sem políticas para anon/authenticated.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voz', 'voz', false, 5242880, array['audio/mpeg'])
on conflict (id) do nothing;

create table public.voz_cache (
  chave text primary key,
  obra text not null,
  ancora text not null,
  bytes int not null check (bytes > 0),
  criado_em timestamptz not null default now(),
  ultimo_uso timestamptz not null default now()
);
create index voz_cache_ultimo_uso on public.voz_cache (ultimo_uso);

create table public.voz_trafego (
  mes text primary key check (mes ~ '^\d{4}-\d{2}$'),
  bytes bigint not null default 0
);

create table public.voz_pedidos (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  criado_em timestamptz not null default now()
);
create index voz_pedidos_user_criado on public.voz_pedidos (user_id, criado_em);

alter table public.voz_cache enable row level security;
alter table public.voz_trafego enable row level security;
alter table public.voz_pedidos enable row level security;

-- Soma bytes servidos no mês, de forma atômica; devolve o total do mês.
create or replace function public.voz_somar_trafego(m text, b bigint) returns bigint
language sql security definer set search_path = '' as $$
  insert into public.voz_trafego as t (mes, bytes) values (m, b)
  on conflict (mes) do update set bytes = t.bytes + excluded.bytes
  returning bytes;
$$;
revoke execute on function public.voz_somar_trafego(text, bigint) from public, anon, authenticated;
grant execute on function public.voz_somar_trafego(text, bigint) to service_role;

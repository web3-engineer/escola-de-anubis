-- Caderno do estudante: páginas particulares. Só o dono lê e escreve (nem o admin enxerga).

create table public.caderno_paginas (
  -- O id nasce no aparelho (crypto.randomUUID) para o rascunho offline ter chave estável.
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  -- Vazio só de passagem: a página esvaziada é removida quando o membro sai dela.
  texto text not null default '' check (char_length(texto) <= 20000),
  -- Onde a página foi escrita (verbete, livro, capítulo ou trecho). Montado no servidor e fixo depois de criado.
  contexto jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.caderno_paginas enable row level security;
create index on public.caderno_paginas (user_id, criado_em desc);
create index on public.caderno_paginas (user_id, (contexto->>'tipo'), (contexto->>'slug'));

create policy "caderno: dono lê" on public.caderno_paginas for select using (user_id = auth.uid());
create policy "caderno: dono escreve" on public.caderno_paginas for insert with check (user_id = auth.uid());
create policy "caderno: dono edita" on public.caderno_paginas for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "caderno: dono arranca" on public.caderno_paginas for delete using (user_id = auth.uid());

revoke all on public.caderno_paginas from anon, authenticated;
grant select, insert, delete on public.caderno_paginas to authenticated;
-- Depois de criada, só o texto muda (contexto e dono ficam).
grant update (texto) on public.caderno_paginas to authenticated;

create or replace function public.caderno_carimbar() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end $$;
create trigger caderno_carimbar before update on public.caderno_paginas for each row execute function public.caderno_carimbar();

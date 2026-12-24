-- Livros que a própria pessoa coloca na Biblioteca. Só ela vê (nem o admin). O texto mora no disco do servidor.

create table public.livros_pessoais (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 200),
  autor text not null default '' check (char_length(autor) <= 200),
  idioma text not null default 'pt' check (idioma ~ '^[a-z]{2}$'),
  -- De onde veio: um arquivo da pessoa ou o acervo livre (domínio público), com o número do livro lá.
  origem text not null check (origem in ('arquivo', 'acervo')),
  origem_id text check (origem_id ~ '^[0-9]{1,7}$'),
  sumario jsonb not null check (jsonb_typeof(sumario) = 'array'),
  palavras int not null default 0 check (palavras >= 0),
  criado_em timestamptz not null default now(),
  check ((origem = 'acervo') = (origem_id is not null)),
  -- O mesmo livro do acervo entra uma vez só em cada estante.
  unique (user_id, origem_id)
);
alter table public.livros_pessoais enable row level security;
create index on public.livros_pessoais (user_id, criado_em desc);

create policy "livros: dono lê" on public.livros_pessoais for select using (user_id = auth.uid());
create policy "livros: dono renomeia" on public.livros_pessoais for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "livros: dono tira" on public.livros_pessoais for delete using (user_id = auth.uid());

-- Quem põe um livro é o servidor, depois de guardar o texto (app/api/livros).
revoke all on public.livros_pessoais from anon, authenticated;
grant select, delete on public.livros_pessoais to authenticated;
grant update (titulo, autor) on public.livros_pessoais to authenticated;

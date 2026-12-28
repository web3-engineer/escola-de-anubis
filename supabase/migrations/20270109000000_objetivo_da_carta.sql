-- Cada tiragem tem a sua prática: nasce pendente e só o próprio membro pode marcá-la.
alter table public.ritual_tiragens add column pratica_concluida boolean not null default false;
grant update (pratica_concluida) on public.ritual_tiragens to authenticated;

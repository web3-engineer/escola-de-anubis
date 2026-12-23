-- Os cuidados do dia a dia (beber água, meditar…) que a pessoa confere no Templo. O dia é o do aparelho dela.
create table public.cuidados_feitos (
  user_id uuid not null references public.profiles on delete cascade,
  dia date not null,
  cuidado text not null check (cuidado ~ '^[a-z-]{1,30}$'),
  feito_em timestamptz not null default now(),
  primary key (user_id, dia, cuidado)
);
alter table public.cuidados_feitos enable row level security;
create policy "cuidados: dono lê" on public.cuidados_feitos for select to authenticated using (user_id = auth.uid());
-- Um dia de folga para cada lado cobre todos os fusos; fora disso, ninguém marca passado nem futuro.
create policy "cuidados: dono marca" on public.cuidados_feitos for insert to authenticated with check (
  user_id = auth.uid() and dia between (now() at time zone 'utc')::date - 1 and (now() at time zone 'utc')::date + 1
);
create policy "cuidados: dono desmarca" on public.cuidados_feitos for delete to authenticated using (user_id = auth.uid());
revoke all on public.cuidados_feitos from anon, authenticated;
grant select, insert, delete on public.cuidados_feitos to authenticated;

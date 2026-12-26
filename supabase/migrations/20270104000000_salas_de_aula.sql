-- Salas privadas: associação explícita; nenhuma publicação vaza para o fórum.
create table public.salas_aula (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(trim(nome)) between 1 and 100),
  criada_em timestamptz not null default now()
);
create table public.salas_aula_membros (
  sala_id uuid not null references public.salas_aula on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  papel text not null check (papel in ('professor', 'aluno')),
  primary key (sala_id, user_id)
);
create table public.salas_aula_posts (
  id uuid primary key default gen_random_uuid(),
  sala_id uuid not null references public.salas_aula on delete cascade,
  autor uuid not null references public.profiles on delete cascade,
  texto text not null check (char_length(trim(texto)) between 1 and 8000),
  criado_em timestamptz not null default now()
);
create index on public.salas_aula_posts (sala_id, criado_em desc);
create table public.salas_aula_respostas (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.salas_aula_posts on delete cascade,
  autor uuid not null references public.profiles on delete cascade,
  texto text not null check (char_length(trim(texto)) between 1 and 2000),
  criado_em timestamptz not null default now()
);
create index on public.salas_aula_respostas (post_id, criado_em);
alter table public.salas_aula enable row level security;
alter table public.salas_aula_membros enable row level security;
alter table public.salas_aula_posts enable row level security;
alter table public.salas_aula_respostas enable row level security;
revoke all on public.salas_aula, public.salas_aula_membros, public.salas_aula_posts, public.salas_aula_respostas from anon, authenticated;
grant select on public.salas_aula, public.salas_aula_membros, public.salas_aula_posts, public.salas_aula_respostas to authenticated;
grant insert on public.salas_aula_posts, public.salas_aula_respostas to authenticated;

create function public.pertence_sala_aula(sala uuid, professor boolean default false) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.eh_membro() and exists (
    select 1 from public.salas_aula_membros m join public.profiles p on p.id = m.user_id
    where m.sala_id = sala and m.user_id = auth.uid() and not p.suspenso
      and (not professor or m.papel = 'professor')
  );
$$;
revoke all on function public.pertence_sala_aula(uuid, boolean) from public, anon;
grant execute on function public.pertence_sala_aula(uuid, boolean) to authenticated;
create policy "salas: participantes" on public.salas_aula for select to authenticated using (public.pertence_sala_aula(id));
create policy "matriculas: a propria" on public.salas_aula_membros for select to authenticated using (user_id = auth.uid() and public.pertence_sala_aula(sala_id));
create policy "aula posts: participantes" on public.salas_aula_posts for select to authenticated using (public.pertence_sala_aula(sala_id));
create policy "aula posts: professor" on public.salas_aula_posts for insert to authenticated with check (autor = auth.uid() and public.pertence_sala_aula(sala_id, true));
create policy "aula respostas: participantes" on public.salas_aula_respostas for select to authenticated using (exists (select 1 from public.salas_aula_posts p where p.id = post_id and public.pertence_sala_aula(p.sala_id)));
create policy "aula respostas: participante" on public.salas_aula_respostas for insert to authenticated with check (autor = auth.uid() and exists (select 1 from public.salas_aula_posts p where p.id = post_id and public.pertence_sala_aula(p.sala_id)));

-- Quem conduz a turma pode matricular membros pelo codinome, sem conceder papel de professor.
create function public.matricular_na_sala_aula(sala uuid, nome text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare aluno uuid;
begin
  if not public.pertence_sala_aula(sala, true) then return false; end if;
  select p.id into aluno from public.profiles p
    where lower(p.codinome) = lower(trim(nome)) and not p.suspenso and p.rito_etapa = 'completo';
  if aluno is null then return false; end if;
  insert into public.salas_aula_membros (sala_id, user_id, papel) values (sala, aluno, 'aluno')
  on conflict (sala_id, user_id) do nothing;
  return true;
end $$;
revoke all on function public.matricular_na_sala_aula(uuid, text) from public, anon;
grant execute on function public.matricular_na_sala_aula(uuid, text) to authenticated;

-- A conta identificada de Cristine conduz a primeira turma.
with professora as (select id from public.profiles where codinome = 'cristine.batista'),
nova as (insert into public.salas_aula (nome) select 'Turma da Cristine' from professora returning id)
insert into public.salas_aula_membros (sala_id, user_id, papel)
select nova.id, professora.id, 'professor' from nova cross join professora;

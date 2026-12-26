begin;
-- A conta da professora fica vinculada à sua turma; o cliente não escolhe a privacidade.
create table public.salas_aula_transmissoes (
  professor uuid primary key references public.profiles on delete cascade,
  sala_id uuid not null references public.salas_aula on delete restrict
);
alter table public.salas_aula_transmissoes enable row level security;
revoke all on public.salas_aula_transmissoes from anon, authenticated;
grant select on public.salas_aula_transmissoes to authenticated;
create policy "professora vê sua configuração" on public.salas_aula_transmissoes for select to authenticated using (professor = auth.uid());
insert into public.salas_aula_transmissoes (professor, sala_id)
select m.user_id, m.sala_id from public.salas_aula_membros m
where m.user_id = 'bfd9a159-0a1c-4192-bbaa-5137e421acda' and m.papel = 'professor';
lock table public.lives in access exclusive mode;
do $$ begin
  if exists (select 1 from public.profiles where id = 'bfd9a159-0a1c-4192-bbaa-5137e421acda') and not exists (select 1 from public.salas_aula_transmissoes where professor = 'bfd9a159-0a1c-4192-bbaa-5137e421acda') then
    raise exception 'turma da professora não encontrada';
  end if;
  if exists (select 1 from public.lives where dono = 'bfd9a159-0a1c-4192-bbaa-5137e421acda' and estado <> 'encerrada') then
    raise exception 'encerre a live aberta antes de ativar a privacidade';
  end if;
end $$;

alter table public.lives add column sala_aula_id uuid references public.salas_aula on delete restrict;
grant select (sala_aula_id) on public.lives to authenticated;
create function public.definir_privacidade_live() returns trigger
language plpgsql security definer set search_path = '' as $$
declare turma uuid;
begin
  if tg_op = 'INSERT' then
    select sala_id into turma from public.salas_aula_transmissoes where professor = new.dono;
    if turma is not null then new.sala_aula_id := turma; new.gravar := false; end if;
  elsif old.sala_aula_id is not null then
    new.sala_aula_id := old.sala_aula_id;
    new.gravar := false;
  end if;
  return new;
end $$;
create trigger definir_privacidade_live before insert or update on public.lives for each row execute function public.definir_privacidade_live();
revoke all on function public.definir_privacidade_live() from public, anon, authenticated;

drop policy "lives: membros veem" on public.lives;
create policy "lives: membros ou turma" on public.lives for select to authenticated using (
  (sala_aula_id is null and (dono = auth.uid() or public.eh_admin() or (estado <> 'preparando' and public.pode_ver_live(dono))))
  or (sala_aula_id is not null and (dono = auth.uid() or (estado <> 'preparando' and public.pertence_sala_aula(sala_aula_id) and public.pode_ver_live(dono))))
);
-- A professora pode ver a lista de matrículas da própria turma.
create policy "matriculas: professora da turma" on public.salas_aula_membros for select to authenticated using (public.pertence_sala_aula(sala_id, true));

-- Para lives privadas, avisos são enviados apenas às pessoas matriculadas.
create or replace function public.avisar_live() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    delete from public.notificacoes where tipo = 'live' and href = '/live/' || old.id;
    return old;
  end if;
  if new.estado = 'ao_vivo' and old.estado = 'preparando' then
    if new.sala_aula_id is not null then
      insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
      select m.user_id, 'live', q.nome_exibicao || ' está ao vivo', coalesce(nullif(new.titulo, ''), 'Entre para assistir.'), '/live/' || new.id, (now() at time zone 'America/Sao_Paulo')::date
      from public.salas_aula_membros m join public.profiles q on q.id = new.dono join public.profiles aluno on aluno.id = m.user_id
      where m.sala_id = new.sala_aula_id and m.user_id <> new.dono and not aluno.suspenso and not public.ha_bloqueio(m.user_id, new.dono);
    else
      insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
      select f.seguidor, 'live', q.nome_exibicao || ' está ao vivo', coalesce(nullif(new.titulo, ''), 'Entre para assistir.'), '/live/' || new.id, (now() at time zone 'America/Sao_Paulo')::date
      from public.follows f join public.profiles q on q.id = new.dono
      where f.seguido = new.dono and not public.ha_bloqueio(f.seguidor, new.dono);
    end if;
  elsif new.estado = 'encerrada' and old.estado <> 'encerrada' then
    delete from public.notificacoes where tipo = 'live' and href = '/live/' || new.id;
  end if;
  return new;
end $$;

commit;

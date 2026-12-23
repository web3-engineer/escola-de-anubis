-- O estudo deixa de ser só um texto no Fórum: tem etapas (ler um livro da Biblioteca, escrever no caderno…), entra no
-- caminho de todos e avisa cada aluno uma vez.
alter table public.estudo_modulos
  add column etapas jsonb not null default '[]'::jsonb
    check (jsonb_typeof(etapas) = 'array' and jsonb_array_length(etapas) <= 12 and pg_column_size(etapas) <= 20000),
  add column avisado_em timestamptz,
  add column avisados integer not null default 0;
-- Quem avisa é a função abaixo; o admin edita o conteúdo, não o registro do envio.
revoke insert, update on public.estudo_modulos from authenticated;
grant insert (titulo, descricao, conteudo, tipo, youtube_id, ordem, publicado, etapas, atualizado_em) on public.estudo_modulos to authenticated;
grant update (titulo, descricao, conteudo, tipo, youtube_id, ordem, publicado, etapas, atualizado_em) on public.estudo_modulos to authenticated;

-- O que cada pessoa já cumpriu. Só ela vê: nem o admin enxerga.
create table public.estudo_etapas_feitas (
  user_id uuid not null references public.profiles on delete cascade,
  estudo_id uuid not null references public.estudo_modulos on delete cascade,
  etapa text not null check (etapa ~ '^[a-z0-9-]{1,40}$'),
  feito_em timestamptz not null default now(),
  primary key (user_id, estudo_id, etapa)
);
alter table public.estudo_etapas_feitas enable row level security;
create policy "etapas: dono lê" on public.estudo_etapas_feitas for select to authenticated using (user_id = auth.uid());
-- O estudo precisa ser visível para quem marca (a regra de estudo_modulos vale aqui dentro).
create policy "etapas: dono marca" on public.estudo_etapas_feitas for insert to authenticated with check (
  user_id = auth.uid() and exists (select 1 from public.estudo_modulos e where e.id = estudo_id)
);
create policy "etapas: dono desmarca" on public.estudo_etapas_feitas for delete to authenticated using (user_id = auth.uid());
revoke all on public.estudo_etapas_feitas from anon, authenticated;
grant select, insert, delete on public.estudo_etapas_feitas to authenticated;

alter table public.notificacoes drop constraint notificacoes_tipo_check;
alter table public.notificacoes add constraint notificacoes_tipo_check
  check (tipo in ('ritual','ceu','forum','loja','comunicado','balanca','conta','recuperacao','afiliados','estudo'));
-- Podem sair dois estudos no mesmo dia.
drop index public.notificacoes_um_por_dia;
create unique index notificacoes_um_por_dia on public.notificacoes (user_id, tipo, dia) where tipo not in ('comunicado', 'estudo');
create index notificacoes_estudo_sem_push on public.notificacoes (criada_em) where tipo = 'estudo' and push_em is null;

-- Avisa todos os alunos de um estudo publicado, uma única vez. Devolve quantos foram avisados (0 se já tinha avisado).
create function public.avisar_estudo(p_id uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  estudo public.estudo_modulos;
  total integer;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and papel = 'admin' and not suspenso) then
    raise exception 'não autorizado' using errcode = '42501';
  end if;
  update public.estudo_modulos set avisado_em = now()
   where id = p_id and publicado and avisado_em is null
   returning * into estudo;
  if estudo.id is null then return 0; end if;
  insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
    select id, 'estudo', 'Novo estudo no seu caminho', estudo.titulo, '/caminho/estudo/' || estudo.id, (now() at time zone 'America/Sao_Paulo')::date
      from public.profiles where not suspenso and rito_etapa = 'completo';
  get diagnostics total = row_count;
  update public.estudo_modulos set avisados = total where id = p_id;
  return total;
end $$;
revoke all on function public.avisar_estudo(uuid) from public, anon;
grant execute on function public.avisar_estudo(uuid) to authenticated;

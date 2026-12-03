-- Conteúdos editáveis por administradores ativos, independentemente da etapa do próprio rito.
drop policy "estudos: membros leem publicados" on public.estudo_modulos;
drop policy "estudos: admin insere" on public.estudo_modulos;
drop policy "estudos: admin edita" on public.estudo_modulos;
create policy "estudos: membros leem publicados" on public.estudo_modulos for select to authenticated using (
  exists (select 1 from public.profiles where id=auth.uid() and not suspenso and (papel='admin' or (rito_etapa='completo' and publicado)))
);
create policy "estudos: admin insere" on public.estudo_modulos for insert to authenticated with check (
  exists (select 1 from public.profiles where id=auth.uid() and papel='admin' and not suspenso)
);
create policy "estudos: admin edita" on public.estudo_modulos for update to authenticated using (
  exists (select 1 from public.profiles where id=auth.uid() and papel='admin' and not suspenso)
) with check (exists (select 1 from public.profiles where id=auth.uid() and papel='admin' and not suspenso));

alter table public.notificacoes drop constraint notificacoes_tipo_check;
alter table public.notificacoes add constraint notificacoes_tipo_check check (tipo in ('ritual','ceu','forum','loja','comunicado'));
drop index public.notificacoes_um_por_dia;
create unique index notificacoes_um_por_dia on public.notificacoes(user_id,tipo,dia) where tipo <> 'comunicado';

create table public.comunicados_admin (
  id uuid primary key,
  autor uuid not null references public.profiles(id),
  titulo text not null check (char_length(titulo) between 1 and 120),
  corpo text not null check (char_length(corpo) between 1 and 1000),
  criada_em timestamptz not null default now(),
  destinatarios integer not null default 0
);
alter table public.comunicados_admin enable row level security;
create policy "comunicados: admins ativos leem" on public.comunicados_admin for select to authenticated using (
  exists (select 1 from public.profiles where id=auth.uid() and papel='admin' and not suspenso)
);
revoke all on public.comunicados_admin from public, anon, authenticated;
grant select on public.comunicados_admin to authenticated;

create function public.enviar_comunicado(p_id uuid, p_titulo text, p_corpo text) returns integer
language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); total integer; novo uuid;
begin
  if uid is null or not exists (select 1 from public.profiles where id=uid and papel='admin' and not suspenso) then
    raise exception 'não autorizado' using errcode='42501';
  end if;
  if p_id is null or p_titulo is null or p_corpo is null or char_length(trim(p_titulo)) not between 1 and 120 or char_length(trim(p_corpo)) not between 1 and 1000 then
    raise exception 'comunicado inválido' using errcode='22023';
  end if;
  insert into public.comunicados_admin(id, autor, titulo, corpo)
    values(p_id, uid, trim(p_titulo), trim(p_corpo)) on conflict(id) do nothing returning id into novo;
  if novo is null then
    select destinatarios into total from public.comunicados_admin where id=p_id and autor=uid and titulo=trim(p_titulo) and corpo=trim(p_corpo);
    if total is null then raise exception 'não autorizado' using errcode='42501'; end if;
    return total;
  end if;
  insert into public.notificacoes(user_id,tipo,titulo,corpo,href,dia)
    select id,'comunicado',trim(p_titulo),trim(p_corpo),'/avisos',(now() at time zone 'America/Fortaleza')::date
    from public.profiles where not suspenso;
  get diagnostics total = row_count;
  update public.comunicados_admin set destinatarios=total where id=p_id;
  return total;
end $$;
revoke all on function public.enviar_comunicado(uuid,text,text) from public, anon;
grant execute on function public.enviar_comunicado(uuid,text,text) to authenticated;

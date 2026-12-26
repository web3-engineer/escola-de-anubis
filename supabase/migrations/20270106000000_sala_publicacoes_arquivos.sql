begin;
-- Publicações e arquivos pertencem à turma e nunca ao fórum público.
alter table public.salas_aula_posts add column tipo text not null default 'recado' check (tipo in ('recado','anotacao','arquivo'));
alter table public.salas_aula_posts add column arquivo_caminho text unique;
alter table public.salas_aula_posts add column arquivo_nome text;
alter table public.salas_aula_posts add column arquivo_tamanho bigint;
alter table public.salas_aula_posts drop constraint salas_aula_posts_texto_check;
alter table public.salas_aula_posts add constraint salas_aula_posts_conteudo_check check (
  char_length(texto) <= 8000 and
  ((tipo = 'arquivo' and arquivo_caminho is not null and arquivo_nome is not null and arquivo_tamanho is not null and char_length(arquivo_nome) between 1 and 180 and arquivo_tamanho between 1 and 10485760)
   or (tipo in ('recado','anotacao') and char_length(trim(texto)) >= 1 and arquivo_caminho is null and arquivo_nome is null and arquivo_tamanho is null))
);
drop policy "aula posts: professor" on public.salas_aula_posts;
create policy "aula posts: participante publica" on public.salas_aula_posts for insert to authenticated with check (autor=auth.uid() and public.pertence_sala_aula(sala_id));

insert into storage.buckets (id,name,public,file_size_limit) values ('sala-aula','sala-aula',false,10485760);
create function public.pasta_propria_sala(caminho text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare partes text[]; sala uuid;
begin
  partes := string_to_array(caminho, '/');
  if coalesce(array_length(partes,1),0) <> 3 or partes[1] !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' or partes[2] <> auth.uid()::text or partes[3] !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return false; end if;
  sala := partes[1]::uuid;
  return public.pertence_sala_aula(sala);
end $$;
revoke all on function public.pasta_propria_sala(text) from public, anon;
grant execute on function public.pasta_propria_sala(text) to authenticated;
create policy "arquivos da sala: participante envia" on storage.objects for insert to authenticated with check (bucket_id='sala-aula' and public.pasta_propria_sala(name));
create policy "arquivos da sala: autor ou turma" on storage.objects for select to authenticated using (
  bucket_id='sala-aula' and (public.pasta_propria_sala(name) or exists (select 1 from public.salas_aula_posts p where p.arquivo_caminho=name and public.pertence_sala_aula(p.sala_id)))
);
create policy "arquivos da sala: limpar envio" on storage.objects for delete to authenticated using (
  bucket_id='sala-aula' and public.pasta_propria_sala(name) and not exists (select 1 from public.salas_aula_posts p where p.arquivo_caminho=name)
);
create function public.conferir_arquivo_sala() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.tipo='arquivo' and (
    new.arquivo_caminho not like new.sala_id::text || '/' || new.autor::text || '/%'
    or not public.pasta_propria_sala(new.arquivo_caminho)
    or not exists (select 1 from storage.objects o where o.bucket_id='sala-aula' and o.name=new.arquivo_caminho)
  ) then raise exception 'arquivo indisponível' using errcode='42501'; end if;
  return new;
end $$;
create trigger conferir_arquivo_sala before insert on public.salas_aula_posts for each row execute function public.conferir_arquivo_sala();
revoke all on function public.conferir_arquivo_sala() from public, anon, authenticated;
alter publication supabase_realtime add table public.salas_aula_posts, public.salas_aula_respostas;
commit;

begin;
-- Assuntos explícitos das publicações, sem inferir nem alterar os textos antigos.
alter table public.posts add column temas text[] not null default '{}';
alter table public.posts add constraint posts_temas_validos check (
  cardinality(temas) <= 3 and array_position(temas, null) is null and temas <@ array[
    'astrologia','tarot','egito','hermetismo','cabala','alquimia','sonhos','meditacao',
    'numerologia','ervas','cristais','rituais','ancestralidade','cristianismo-mistico',
    'energia','yoga','geometria-sagrada','astronomia','ceu','filosofia','psicologia',
    'historia','livros','arte','musica','escrita','natureza'
  ]::text[]
);
create index posts_temas_idx on public.posts using gin(temas);
-- A bio já é pública a membros em perfil_publico; esta leitura em lote evita uma consulta por postagem.
create function public.bios_dos_autores(ids uuid[]) returns table (id uuid, bio text)
language sql stable security definer set search_path = '' as $$
  select p.id,p.bio from public.profiles p where p.id = any(ids) and public.eh_membro();
$$;
revoke all on function public.bios_dos_autores(uuid[]) from public, anon;
grant execute on function public.bios_dos_autores(uuid[]) to authenticated;
commit;

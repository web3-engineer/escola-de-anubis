-- Nome e avatar dos autores para o feed. Cada um só lê o próprio perfil (RLS); isto expõe só o que é público.
create or replace function public.autores_publicos(ids uuid[])
returns table (id uuid, nome_exibicao text, avatar_url text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.nome_exibicao, p.avatar_url
  from public.profiles p
  where p.id = any(ids) and public.eh_membro();
$$;
grant execute on function public.autores_publicos(uuid[]) to authenticated;

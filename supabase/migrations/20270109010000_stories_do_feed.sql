-- A roda do feed mostra só o próprio story, os de quem sigo e os das vozes administrativas da casa.
-- A roda geral continua disponível para quem abre um perfil diretamente.
create function public.roda_de_stories_feed() returns table (id uuid, nome_exibicao text, avatar_url text, novos int, total int)
language sql stable security definer set search_path = '' as $$
  with ativos as (
    select s.autor, count(*)::int as total, count(*) filter (where v.user_id is null)::int as novos, max(s.criado_em) as ultimo
      from public.stories s
      left join public.story_vistos v on v.story_id = s.id and v.user_id = auth.uid()
      join public.profiles p on p.id = s.autor
     where s.expira_em > now() and (s.autor = auth.uid() or public.pode_ver_live(s.autor))
       and (s.autor = auth.uid() or p.papel = 'admin' or p.nefertite or exists (
         select 1 from public.follows f where f.seguidor = auth.uid() and f.seguido = s.autor
       ))
     group by s.autor
  )
  select p.id, p.nome_exibicao, p.avatar_url, case when p.id = auth.uid() then 0 else a.novos end, a.total
    from ativos a join public.profiles p on p.id = a.autor
   where public.eh_membro()
   order by (p.id = auth.uid()) desc, (a.novos > 0) desc, (p.papel = 'admin' or p.nefertite) desc, a.ultimo desc
   limit 80;
$$;
revoke execute on function public.roda_de_stories_feed() from public, anon;
grant execute on function public.roda_de_stories_feed() to authenticated;

-- ADM fora do feed é interno: na Escola ele aparece como qualquer membro, sem o Olho ao lado do nome.
create or replace function public.perfil_publico(uid uuid)
returns table (id uuid, nome_exibicao text, avatar_url text, bio text, interesses text[], links jsonb, sol text, lua text, asc_signo text, capitulo smallint, publicacoes int, seguidores int, seguindo int, casa boolean, nefertite boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.nome_exibicao, p.avatar_url, p.bio, p.interesses, p.links,
    case when (p.visibilidade ->> 'sol')::boolean then c.dados -> 'corpos' -> 'sol' ->> 'signo' end,
    case when (p.visibilidade ->> 'lua')::boolean then c.dados -> 'corpos' -> 'lua' ->> 'signo' end,
    case when (p.visibilidade ->> 'asc')::boolean then c.dados ->> 'ascSigno' end,
    case when (p.visibilidade ->> 'capitulo')::boolean and not p.nefertite then p.capitulo end,
    (select count(*)::int from public.posts x where x.autor = p.id and x.espaco = 'forum' and not x.oculto),
    (select count(*)::int from public.follows f where f.seguido = p.id),
    (select count(*)::int from public.follows f where f.seguidor = p.id),
    ((p.papel = 'admin' and not p.fora_do_feed) or p.voz or p.testemunha or p.nefertite) and not p.suspenso, p.nefertite
  from public.profiles p
  left join public.charts c on c.user_id = p.id
  where p.id = uid and public.eh_membro();
$$;

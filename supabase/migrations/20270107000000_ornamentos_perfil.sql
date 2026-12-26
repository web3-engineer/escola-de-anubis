begin;
-- Os ornamentos indicam apenas as três contas escolhidas, sem alterar permissões internas.
create function public.perfil_ornamentado(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.eh_membro() and exists (
    select 1 from public.profiles p
    where p.id = uid and not p.suspenso
      and (p.id = 'bfd9a159-0a1c-4192-bbaa-5137e421acda' or p.voz or p.nefertite)
  );
$$;
revoke all on function public.perfil_ornamentado(uuid) from public, anon;
grant execute on function public.perfil_ornamentado(uuid) to authenticated;
commit;

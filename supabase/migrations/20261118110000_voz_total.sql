-- Total guardado da voz (a API REST devolve no máximo 1000 linhas; a limpeza precisa do total real).
create or replace function public.voz_total_bytes() returns bigint
language sql security definer set search_path = '' stable as $$
  select coalesce(sum(bytes), 0)::bigint from public.voz_cache;
$$;
revoke execute on function public.voz_total_bytes() from public, anon, authenticated;
grant execute on function public.voz_total_bytes() to service_role;

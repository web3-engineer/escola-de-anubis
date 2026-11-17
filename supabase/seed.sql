-- Convite inicial para o primeiro acesso local.
insert into public.invites (codigo, nota) values ('ANUBIS-INICIO', 'Convite inicial (seed)') on conflict do nothing;

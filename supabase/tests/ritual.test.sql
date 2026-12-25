begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

-- Usuários: A (tira cartas), B (dono dos dados que A não pode ver), C (tirou ontem à noite)
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@t.dev', '{}');
update public.profiles set rito_etapa = 'completo';
-- D ainda não terminou o rito (convite); E é membro suspenso
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000d', 'd@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000e', 'e@t.dev', '{}');
update public.profiles set rito_etapa = 'completo', suspenso = true where id = '00000000-0000-0000-0000-00000000000e';

-- Dados semeados como dono do banco (service role)
insert into public.ritual_tiragens (id, user_id, dia, fuso_iana, carta, invertida, ceu, criado_em) values
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', ((now() at time zone 'utc')::date - 5), 'America/Fortaleza', 7, false, '{}', now() - interval '25 hours'),
  ('30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000b', ((now() at time zone 'utc')::date - 5), 'America/Fortaleza', 3, true, '{}', now() - interval '25 hours'),
  ('30000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000000c', ((now() at time zone 'utc')::date - 1), 'America/Fortaleza', 9, false, '{}', now() - interval '10 hours');
insert into public.notificacao_preferencias (user_id, fuso_iana) values ('00000000-0000-0000-0000-00000000000b', 'America/Sao_Paulo');
insert into public.push_inscricoes (user_id, endpoint, p256dh, auth) values
  ('00000000-0000-0000-0000-00000000000a', 'https://fcm.googleapis.com/a', 'p', 'a'),
  ('00000000-0000-0000-0000-00000000000b', 'https://fcm.googleapis.com/b', 'p', 'a');
insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia) values
  ('00000000-0000-0000-0000-00000000000a', 'ritual', 'Escola de Anúbis', 'Seu ritual de hoje está pronto.', '/ritual', '2026-01-01'),
  ('00000000-0000-0000-0000-00000000000b', 'ritual', 'Escola de Anúbis', 'Seu ritual de hoje está pronto.', '/ritual', '2026-01-01');

-- ───────── Como A ─────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

create temp table t1 as select * from public.ritual_tirar('x', (now() at time zone 'utc')::date, 'America/Fortaleza', '{}'::jsonb);
select ok((select nova from t1) and (select carta from t1) between 0 and 21, 'A tira uma carta entre 0 e 21 e ela é nova');

create temp table t2 as select * from public.ritual_tirar('y', (now() at time zone 'utc')::date, 'America/Fortaleza', '{}'::jsonb);
select is((select id from t2), (select id from t1), 'o toque duplo devolve a mesma tiragem');
select is((select nova from t2), false, 'o toque duplo não é uma tiragem nova');

-- Passado o toque duplo, o mesmo dia aceita até 12 cartas.
reset role;
update public.ritual_tiragens set criado_em = now() - interval '1 minute' where id = (select id from t1);
insert into public.ritual_tiragens (user_id, dia, fuso_iana, carta, invertida, criado_em)
  select '00000000-0000-0000-0000-00000000000a', (now() at time zone 'utc')::date, 'America/Fortaleza', g, false, now() - interval '2 minutes' from generate_series(1, 10) g;
set local role authenticated;
create temp table t12 as select * from public.ritual_tirar('z', (now() at time zone 'utc')::date, 'America/Fortaleza', '{}'::jsonb);
select ok((select nova from t12) and (select id from t12) <> (select id from t1), 'a 12ª carta do dia sai, e é outra tiragem');
reset role;
update public.ritual_tiragens set criado_em = now() - interval '1 minute' where id = (select id from t12);
set local role authenticated;
select throws_ok(
  $$ select * from public.ritual_tirar('z', (now() at time zone 'utc')::date, 'America/Fortaleza', '{}'::jsonb) $$,
  'P0001', 'ritual_limite', 'a 13ª carta do dia é recusada'
);
select ok((select nova from public.ritual_tirar('z', (now() at time zone 'utc')::date + 1, 'America/Fortaleza', '{}'::jsonb)), 'no dia seguinte o baralho reabre');

select throws_ok(
  $$ select * from public.ritual_tirar('x', (now() at time zone 'utc')::date + 2, 'America/Fortaleza', '{}'::jsonb) $$,
  'P0001', 'ritual_dia_invalido', 'p_dia fora de ±1 dia é recusado'
);
select throws_ok(
  $$ select * from public.ritual_tirar('x', (now() at time zone 'utc')::date, 'Marte/Fobos', '{}'::jsonb) $$,
  'P0001', 'ritual_fuso_invalido', 'fuso desconhecido é recusado'
);
select is((select fuso_iana from public.notificacao_preferencias where user_id = '00000000-0000-0000-0000-00000000000a'), 'America/Fortaleza', 'a tiragem grava o fuso do aparelho nas preferências');

select is((select count(*)::int from public.ritual_tiragens where user_id = '00000000-0000-0000-0000-00000000000b'), 0, 'A não lê as tiragens de B');
select is((select count(*)::int from public.notificacao_preferencias where user_id = '00000000-0000-0000-0000-00000000000b'), 0, 'A não lê as preferências de B');
select is((select count(*)::int from public.push_inscricoes where user_id = '00000000-0000-0000-0000-00000000000b'), 0, 'A não lê as inscrições de B');
select is((select count(*)::int from public.notificacoes where user_id = '00000000-0000-0000-0000-00000000000b'), 0, 'A não lê os avisos de B');

select throws_ok(
  $$ insert into public.ritual_tiragens (user_id, dia, fuso_iana, carta, invertida, ceu) values ('00000000-0000-0000-0000-00000000000a', '2030-01-01', 'America/Fortaleza', 1, false, '{}') $$,
  '42501', null, 'A não insere tiragem direto'
);

select throws_ok(
  $$ insert into public.push_inscricoes (user_id, endpoint, p256dh, auth) values ('00000000-0000-0000-0000-00000000000a', 'https://fcm.googleapis.com/direto', 'p', 'a') $$,
  '42501', null, 'A não insere inscrição de push direto (só o servidor valida e registra)'
);

update public.ritual_tiragens set nota = 'sonhei com isso' where id = (select id from t1);
select is((select nota from public.ritual_tiragens where id = (select id from t1)), 'sonhei com isso', 'A anota a própria tiragem');
select throws_ok(
  $$ update public.ritual_tiragens set carta = 3 where id = (select id from t1) $$,
  '42501', null, 'A não altera a carta sorteada'
);
select throws_ok(
  $$ update public.ritual_tiragens set nota = repeat('a', 2001) where id = (select id from t1) $$,
  '23514', null, 'nota acima de 2000 caracteres é recusada'
);

delete from public.ritual_tiragens where id = '30000000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.ritual_tiragens where id = '30000000-0000-0000-0000-000000000001'), 0, 'A apaga uma tiragem de mais de 24 horas');
delete from public.ritual_tiragens where id = (select id from t1);
select is((select count(*)::int from public.ritual_tiragens where id = (select id from t1)), 1, 'a tiragem recente não se apaga');

-- ───────── Como C (tiragem de 10 horas atrás, no dia anterior) ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select ok((select nova from public.ritual_tirar('x', (now() at time zone 'utc')::date, 'America/Fortaleza', '{}'::jsonb)), 'quem tirou ontem à noite tira hoje sem esperar');
select is((select count(*)::int from public.ritual_tiragens), 2, 'a de ontem continua no diário');

-- ───────── Como D (rito incompleto) e E (suspenso) ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}';
select throws_ok(
  $$ select * from public.ritual_tirar('x', (now() at time zone 'utc')::date, 'America/Fortaleza', '{}'::jsonb) $$,
  '42501', 'ritual_nao_autorizado', 'quem ainda não terminou o rito não tira carta'
);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000e","role":"authenticated"}';
select throws_ok(
  $$ select * from public.ritual_tirar('x', (now() at time zone 'utc')::date, 'America/Fortaleza', '{}'::jsonb) $$,
  '42501', 'ritual_nao_autorizado', 'membro suspenso não tira carta'
);

-- ───────── Como anônimo ─────────
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok(
  $$ select * from public.ritual_tirar('x', (now() at time zone 'utc')::date, 'America/Fortaleza', '{}'::jsonb) $$,
  '42501', null, 'anônimo não tira carta'
);

-- ───────── Como dono do banco ─────────
reset role;
select throws_ok(
  $$ insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia) values ('00000000-0000-0000-0000-00000000000a', 'ritual', 'x', 'y', '/ritual', '2026-01-01') $$,
  '23505', null, 'dois avisos do mesmo tipo no mesmo dia violam o índice único'
);

delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is((select count(*)::int from public.ritual_tiragens where user_id = '00000000-0000-0000-0000-00000000000a'), 0, 'apagar a conta remove as tiragens');
select is((select count(*)::int from public.notificacao_preferencias where user_id = '00000000-0000-0000-0000-00000000000a'), 0, 'apagar a conta remove as preferências');
select is((select count(*)::int from public.push_inscricoes where user_id = '00000000-0000-0000-0000-00000000000a'), 0, 'apagar a conta remove as inscrições de push');
select is((select count(*)::int from public.notificacoes where user_id = '00000000-0000-0000-0000-00000000000a'), 0, 'apagar a conta remove os avisos');

select * from finish();
rollback;

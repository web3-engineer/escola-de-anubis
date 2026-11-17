begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

-- Usuários: A (membro), B (membro), C (membro aprovado na alquimia), D (sem convite), Admin
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000ad', 'adm@t.dev', '{}');
update public.profiles set rito_etapa = 'completo' where id <> '00000000-0000-0000-0000-00000000000d';
update public.profiles set alquimia_status = 'aprovado' where id = '00000000-0000-0000-0000-00000000000c';
update public.profiles set papel = 'admin' where id = '00000000-0000-0000-0000-0000000000ad';

insert into public.birth_data (user_id, data, hora, cidade, lat, lon, fuso_iana)
values ('00000000-0000-0000-0000-00000000000b', '1990-01-01', '10:00', 'Baturité', -4.3, -38.9, 'America/Fortaleza');
insert into public.oracle_threads (id, user_id) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b');
insert into public.oracle_messages (thread_id, user_id, papel, conteudo)
values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'user', '"sonhei"');
insert into public.posts (id, autor, espaco, tipo, texto) values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000c', 'alquimia_b', 'caderno', 'relato de pesquisa'),
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000b', 'forum', 'relato3h', 'vi uma luz em Baturité');
insert into public.invites (codigo) values ('TESTE-123');

-- Como A
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select is((select count(*)::int from public.birth_data), 0, 'A não lê o nascimento de B');
select is((select count(*)::int from public.oracle_messages), 0, 'A não lê o Oráculo de B');
select is((select count(*)::int from public.posts where espaco = 'alquimia_b' and autor::text like '00000000-%'), 0, 'A (não aprovado) não lê a Sala B');
select is((select count(*)::int from public.posts where espaco = 'forum' and autor::text like '00000000-%'), 1, 'A lê o fórum');
select throws_ok(
  $$ insert into public.posts (autor, espaco, tipo, texto) values ('00000000-0000-0000-0000-00000000000a', 'alquimia_a', 'caderno', 'x') $$,
  '42501', null, 'A não publica na Alquimia'
);
update public.profiles set alquimia_status = 'aprovado', papel = 'admin' where id = '00000000-0000-0000-0000-00000000000a';
select is((select alquimia_status || '/' || papel from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'nenhum/membro', 'A não se autoaprova nem vira admin');
select is((select count(*)::int from public.invites), 0, 'A não lista convites');

-- Bloqueio esconde posts de quem foi bloqueado
insert into public.blocks (bloqueador, bloqueado) values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.posts where espaco = 'forum' and autor::text like '00000000-%'), 0, 'A não vê posts de quem bloqueou');

-- Como C (aprovado)
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select is((select count(*)::int from public.posts where espaco = 'alquimia_b' and autor::text like '00000000-%'), 1, 'C (aprovado) lê a Sala B');

-- Como D (sem convite)
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}';
select is((select count(*)::int from public.posts where autor::text like '00000000-%'), 0, 'D sem convite não lê nada do fórum');
update public.profiles set rito_etapa = 'completo' where id = '00000000-0000-0000-0000-00000000000d';
select is((select rito_etapa from public.profiles where id = '00000000-0000-0000-0000-00000000000d'), 'convite', 'D não pula o convite');
select is(public.usar_convite('teste-123'), true, 'D usa o convite');
select is((select rito_etapa from public.profiles where id = '00000000-0000-0000-0000-00000000000d'), 'nascimento', 'convite libera o nascimento');

-- Convite já usado não serve para outro
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select is(public.convite_valido('TESTE-123'), false, 'convite usado não é mais válido');

select * from finish();
rollback;

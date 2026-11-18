begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- Usuários: A (membro), B (membro), C (membro aprovado na alquimia), D (sem convite), Admin
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000ad', 'adm@t.dev', '{}');
update public.profiles set rito_etapa = 'completo' where id <> '00000000-0000-0000-0000-00000000000d';
update public.profiles set alquimia_status = 'aprovado', alquimia_salas = '{b}' where id = '00000000-0000-0000-0000-00000000000c';
-- E: aprovado só na Sala A
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-00000000000e', 'e@t.dev', '{"avatar_url":"https://atacante.example/p.png"}');
update public.profiles set rito_etapa = 'completo', alquimia_status = 'aprovado', alquimia_salas = '{a}' where id = '00000000-0000-0000-0000-00000000000e';
update public.config set valor = '2' where chave = 'oraculo_limite_diario';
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

-- Como E (aprovado só na A): não lê a B; avatar externo do cadastro foi descartado
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000e","role":"authenticated"}';
select is((select count(*)::int from public.posts where espaco = 'alquimia_b' and autor::text like '00000000-%'), 0, 'E (aprovado só na A) não lê a Sala B');
select is((select avatar_url from public.profiles where id = '00000000-0000-0000-0000-00000000000e'), null, 'avatar de domínio estranho no cadastro é descartado');
update public.profiles set avatar_url = 'https://atacante.example/x.png' where id = '00000000-0000-0000-0000-00000000000e';
select is((select avatar_url from public.profiles where id = '00000000-0000-0000-0000-00000000000e'), null, 'avatar de domínio estranho não é aceito');

-- Como B: cota do Oráculo (limite 2 no teste) e histórico que não se apaga
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select is(public.reservar_pergunta(), 1, '1ª pergunta reservada, resta 1');
select is(public.reservar_pergunta(), 0, '2ª pergunta reservada, resta 0');
select is(public.reservar_pergunta(), null, '3ª pergunta barrada');
delete from public.oracle_uso;
delete from public.oracle_messages;
select is(public.restantes_hoje(), 0, 'apagar não devolve a cota');
select is((select count(*)::int from public.oracle_messages), 1, 'B não apaga o próprio histórico do Oráculo');

-- B suspenso não edita relato nem anexa foto de outra pasta
reset role;
update public.profiles set suspenso = true where id = '00000000-0000-0000-0000-00000000000b';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
update public.posts set texto = 'editado' where id = '20000000-0000-0000-0000-000000000002';
reset role;
select is((select texto from public.posts where id = '20000000-0000-0000-0000-000000000002'), 'vi uma luz em Baturité', 'suspenso não edita o relato');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
insert into public.posts (id, autor, espaco, tipo, texto) values ('20000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000000a', 'forum', 'sonho', 'meu');
select throws_ok(
  $$ insert into public.post_images (post_id, autor, path) values ('20000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b/foto.jpg') $$,
  '42501', null, 'foto de outra pasta não entra no relato'
);

select * from finish();
rollback;

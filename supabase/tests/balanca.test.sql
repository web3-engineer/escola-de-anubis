begin;
create extension if not exists pgtap with schema extensions;
select plan(60);

-- A (grava), B (dono dos dados que A não vê), D (rito incompleto), E (suspenso), F (apaga a de ontem), G (fim do ciclo)
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000e', 'e@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000f', 'f@t.dev', '{}'),
  ('00000000-0000-0000-0000-000000000010', 'g@t.dev', '{}'),
  ('00000000-0000-0000-0000-000000000011', 'h@t.dev', '{}'),
  ('00000000-0000-0000-0000-000000000012', 'j@t.dev', '{}');
update public.profiles set rito_etapa = 'completo' where id <> '00000000-0000-0000-0000-00000000000d';
update public.profiles set suspenso = true where id = '00000000-0000-0000-0000-00000000000e';

-- Auxiliares do teste: data local de Fortaleza / Kiritimati e respostas válidas a partir da declaração n = base + 1
create function public._hoje_f() returns date language sql as $$ select (now() at time zone 'America/Fortaleza')::date $$;
create function public._hoje_k() returns date language sql as $$ select (now() at time zone 'Pacific/Kiritimati')::date $$;
create function public._resp(base int, peso text default 'leve', linha text default null) returns jsonb language sql as $$
  select jsonb_build_array(
    jsonb_build_object('n', base + 1, 'peso', peso, 'linha', linha),
    jsonb_build_object('n', base + 2, 'peso', 'leve', 'linha', null),
    jsonb_build_object('n', base + 3, 'peso', 'pesa', 'linha', null));
$$;

-- Dados semeados como dono do banco
insert into public.pesagens (id, user_id, dia, fuso_iana, ciclo_pos, respostas, criado_em) values
  ('40000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', public._hoje_f() - 5, 'America/Fortaleza', 3, public._resp(9), now() - interval '30 hours'),
  ('40000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000b', public._hoje_f(), 'America/Fortaleza', 0, public._resp(0), now()),
  -- H: pesagem de ontem criada há 13 horas (já pode pesar de novo); J: criada há 1 hora (ainda não)
  ('40000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000011', public._hoje_f() - 1, 'America/Fortaleza', 0, public._resp(0), now() - interval '13 hours'),
  ('40000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000012', public._hoje_f() - 1, 'America/Fortaleza', 0, public._resp(0), now() - interval '1 hour'),
  ('40000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-00000000000f', public._hoje_k() - 1, 'Pacific/Kiritimati', 0, public._resp(0), now() - interval '13 hours');
insert into public.balanca_estado (user_id, pesagens_feitas) values
  ('00000000-0000-0000-0000-000000000010', 14),
  ('00000000-0000-0000-0000-000000000011', 1),
  ('00000000-0000-0000-0000-000000000012', 1),
  ('00000000-0000-0000-0000-00000000000f', 1);

-- Reservas em andamento em linhas que A não pode liberar (de B, e de A num dia anterior)
update public.pesagens set leitura_em_andamento_ate = now() + interval '2 minutes'
  where id in ('40000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002');

select lives_ok(
  $$ insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia) values ('00000000-0000-0000-0000-00000000000a', 'balanca', 'x', 'y', '/balanca', '2026-01-01') $$,
  'notificacoes aceita o tipo balanca');

-- ───────── Como A ─────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select is(public.balanca_pesagens_feitas(), 0, 'sem linha de estado, pesagens_feitas é 0');

create temp table t1 as select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0));
select is((select ciclo_pos from t1), 0::smallint, 'a primeira pesagem tem ciclo_pos 0');
select is(public.balanca_pesagens_feitas(), 1, 'a primeira gravação do dia sobe pesagens_feitas para 1');

create temp table t2 as select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0, 'pesa'));
select is((select id from t2), (select id from t1), 'gravar o mesmo dia devolve a mesma linha');
select is(public.balanca_pesagens_feitas(), 1, 'gravar o mesmo dia de novo não sobe pesagens_feitas');
select is((select respostas->0->>'peso' from public.pesagens where id = (select id from t1)), 'pesa', 'regravar atualiza as respostas');
reset role;
update public.pesagens set atualizado_em = now() - interval '2 hours' where id = (select id from t1);
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
create temp table t2b as select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0, 'pesa'));
select ok((select atualizado_em from t2b) > now() - interval '1 hour', 'regravar atualiza atualizado_em');

select is(
  (select respostas from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0, 'leve', '  sonhei  '))) -> 0 ->> 'linha',
  'sonhei', 'a linha é aparada');
select is(
  (select respostas from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0, 'leve', '   '))) -> 0 -> 'linha',
  'null'::jsonb, 'linha vazia vira null');

select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0, 'leve', repeat('a', 281))) $$,
  'P0001', 'balanca_respostas_invalidas', 'linha com mais de 280 caracteres é recusada');
select lives_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0, 'leve', repeat('a', 280))) $$,
  'linha de 280 caracteres é aceita');
select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0) - 2) $$,
  'P0001', 'balanca_respostas_invalidas', 'dois itens são recusados');
select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(3)) $$,
  'P0001', 'balanca_respostas_invalidas', 'n fora da posição gravada é recusado');
select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0, 'talvez')) $$,
  'P0001', 'balanca_respostas_invalidas', 'peso diferente de leve/pesa é recusado');
select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', '{"n":1}'::jsonb) $$,
  'P0001', 'balanca_respostas_invalidas', 'respostas que não são lista são recusadas');
select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', null) $$,
  'P0001', 'balanca_respostas_invalidas', 'respostas nulas são recusadas');

select throws_ok($$ select * from public.pesagem_gravar((now() at time zone 'utc')::date + 2, 'America/Fortaleza', public._resp(0)) $$,
  'P0001', 'balanca_dia_invalido', 'p_dia fora de ±1 dia é recusado');
select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'Marte/Fobos', public._resp(0)) $$,
  'P0001', 'balanca_fuso_invalido', 'fuso desconhecido é recusado');

-- Dia de amanhã (no fuso informado) não abre pesagem nova
select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f() + 1, 'America/Fortaleza', public._resp(3)) $$,
  'P0001', 'balanca_dia_invalido', 'pesagem nova só no dia local de hoje');

-- Leituras
select throws_ok($$ select public.pesagem_guardar_leitura((select id from t1), '') $$,
  'P0001', 'balanca_leitura_invalida', 'leitura vazia é recusada');
select throws_ok($$ select public.pesagem_guardar_leitura((select id from t1), repeat('a', 4001)) $$,
  'P0001', 'balanca_leitura_invalida', 'leitura acima de 4000 caracteres é recusada');
-- Reserva
select throws_ok($$ select public.pesagem_reservar_leitura('40000000-0000-0000-0000-000000000001') $$,
  'P0001', 'balanca_pesagem_nao_encontrada', 'reserva em pesagem de outro dia é recusada');
select throws_ok($$ select public.pesagem_reservar_leitura('40000000-0000-0000-0000-000000000002') $$,
  'P0001', 'balanca_pesagem_nao_encontrada', 'reserva em pesagem de outro membro é recusada');
select is(public.pesagem_reservar_leitura((select id from t1)), 3::smallint, 'a primeira reserva devolve 3 leituras restantes');
select throws_ok($$ select public.pesagem_reservar_leitura((select id from t1)) $$,
  'P0001', 'balanca_leitura_em_andamento', 'segunda reserva enquanto a primeira está em andamento é recusada');
-- Liberar (recusa ou falha do modelo): a reserva some e a pessoa pode tentar de novo na hora
select lives_ok($$ select public.pesagem_liberar_leitura((select id from t1)) $$, 'liberar a própria reserva de hoje funciona');
select is((select leitura_em_andamento_ate from public.pesagens where id = (select id from t1)), null, 'liberar limpa a reserva');
select is(public.pesagem_reservar_leitura((select id from t1)), 3::smallint, 'depois de liberar, uma nova reserva é aceita');
select lives_ok($$ select public.pesagem_liberar_leitura('40000000-0000-0000-0000-000000000002') $$, 'liberar a pesagem de outro membro não falha');
select lives_ok($$ select public.pesagem_liberar_leitura('40000000-0000-0000-0000-000000000001') $$, 'liberar uma pesagem de outro dia não falha');
reset role;
select is((select count(*)::int from public.pesagens where id in ('40000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002') and leitura_em_andamento_ate is not null), 2,
  'liberar não mexe na pesagem de outro membro nem na de outro dia');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is(public.pesagem_guardar_leitura((select id from t1), 'primeira'), 1::smallint, 'primeira leitura do dia devolve 1');
select is((select leitura_em_andamento_ate from public.pesagens where id = (select id from t1)), null, 'guardar a leitura libera a reserva');
-- tentativas: leva a pesagem a 5 tentativas (como dono do banco), reserva a 6ª e recusa a 7ª
reset role;
update public.pesagens set tentativas_no_dia = 5, leitura_em_andamento_ate = null where id = (select id from t1);
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is(public.pesagem_reservar_leitura((select id from t1)), 2::smallint, 'a 6ª tentativa do dia é aceita');
reset role;
update public.pesagens set leitura_em_andamento_ate = null where id = (select id from t1);
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select throws_ok($$ select public.pesagem_reservar_leitura((select id from t1)) $$,
  'P0001', 'balanca_limite_tentativas', 'a 7ª tentativa do dia é recusada');
select is(public.pesagem_guardar_leitura((select id from t1), 'segunda'), 2::smallint, 'segunda leitura devolve 2');
select is(public.pesagem_guardar_leitura((select id from t1), 'terceira'), 3::smallint, 'terceira leitura devolve 3');
select throws_ok($$ select public.pesagem_guardar_leitura((select id from t1), 'quarta') $$,
  'P0001', 'balanca_limite_leituras', 'a quarta leitura no mesmo dia é recusada');
select throws_ok($$ select public.pesagem_reservar_leitura((select id from t1)) $$,
  'P0001', 'balanca_limite_leituras', 'reservar com 3 leituras no dia é recusado');
select is((select leitura from public.pesagens where id = (select id from t1)), 'terceira', 'a leitura guardada é a última');
select is((select leituras_no_dia from public.pesagens where id = (select id from t1)), 3::smallint, 'leituras_no_dia conta 3');
select throws_ok($$ select public.pesagem_guardar_leitura('40000000-0000-0000-0000-000000000001', 'x') $$,
  'P0001', 'balanca_pesagem_nao_encontrada', 'leitura em pesagem de outro dia é recusada');
select throws_ok($$ select public.pesagem_guardar_leitura('40000000-0000-0000-0000-000000000002', 'x') $$,
  'P0001', 'balanca_pesagem_nao_encontrada', 'leitura em pesagem de outro membro é recusada');

-- RLS
select is((select count(*)::int from public.pesagens where user_id = '00000000-0000-0000-0000-00000000000b'), 0, 'A não lê as pesagens de B');
select throws_ok($$ insert into public.pesagens (user_id, dia, fuso_iana, ciclo_pos, respostas) values ('00000000-0000-0000-0000-00000000000a', '2030-01-01', 'America/Fortaleza', 0, '[]') $$,
  '42501', null, 'A não insere pesagem direto');
select throws_ok($$ update public.pesagens set respostas = '[]' where id = (select id from t1) $$,
  '42501', null, 'A não altera pesagem direto');
select throws_ok($$ select * from public.balanca_estado $$, '42501', null, 'A não lê balanca_estado');

delete from public.pesagens where id = '40000000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.pesagens where id = '40000000-0000-0000-0000-000000000001'), 0, 'A apaga a pesagem de um dia anterior');
delete from public.pesagens where id = (select id from t1);
select is((select count(*)::int from public.pesagens where id = (select id from t1)), 1, 'a pesagem de hoje não se apaga');

-- ───────── Como F (apaga a de ontem; a próxima mantém o ciclo_pos) ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000f","role":"authenticated"}';
delete from public.pesagens where id = '40000000-0000-0000-0000-000000000005';
select is((select count(*)::int from public.pesagens where user_id = '00000000-0000-0000-0000-00000000000f'), 0, 'F apagou a pesagem de ontem');
select is((select ciclo_pos from public.pesagem_gravar(public._hoje_k(), 'Pacific/Kiritimati', public._resp(3))), 1::smallint, 'apagar a pesagem de ontem não muda o ciclo_pos da próxima');

-- ───────── Como H (pesagem de ontem criada há 13 horas) ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000011","role":"authenticated"}';
create temp table th as select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(3));
select is((select ciclo_pos from th), 1::smallint, 'com a anterior de mais de 12 horas, a pesagem de hoje entra com ciclo_pos 1');
select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0)) $$,
  'P0001', 'balanca_respostas_invalidas', 'regravar valida contra o ciclo_pos gravado');

-- ───────── Como J (pesagem criada há 1 hora) ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000012","role":"authenticated"}';
select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(3)) $$,
  'P0001', 'balanca_intervalo', 'segunda pesagem nova em menos de 12 horas é recusada');

-- ───────── Como G (14 pesagens feitas: o ciclo recomeça) ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000010","role":"authenticated"}';
select is((select ciclo_pos from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0))), 0::smallint, 'depois de 14 pesagens o ciclo_pos volta a 0');

-- ───────── Como D (rito incompleto) e E (suspenso) ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}';
select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0)) $$,
  '42501', 'balanca_nao_autorizado', 'quem não terminou o rito não grava');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000e","role":"authenticated"}';
select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0)) $$,
  '42501', 'balanca_nao_autorizado', 'membro suspenso não grava');

-- ───────── Como anônimo ─────────
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$ select * from public.pesagem_gravar(public._hoje_f(), 'America/Fortaleza', public._resp(0)) $$,
  '42501', null, 'anônimo não grava');
select throws_ok($$ select public.pesagem_liberar_leitura('40000000-0000-0000-0000-000000000002') $$,
  '42501', null, 'anônimo não libera reserva');

select * from finish();
rollback;

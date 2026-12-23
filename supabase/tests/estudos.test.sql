begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'ea@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000a2', 'eb@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000a3', 'ec@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000a9', 'eadm@t.dev', '{}');
update public.profiles set rito_etapa = 'completo' where id in ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000a9');
update public.profiles set papel = 'admin' where id = '00000000-0000-0000-0000-0000000000a9';
update public.profiles set rito_etapa = 'completo', suspenso = true where id = '00000000-0000-0000-0000-0000000000a3';
insert into public.estudo_modulos (id, titulo, tipo, publicado, etapas) values
  ('30000000-0000-0000-0000-000000000001', 'Os sete princípios', 'leitura', true, '[{"id":"livro"}]'),
  ('30000000-0000-0000-0000-000000000002', 'Rascunho', 'leitura', false, '[]');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok($$ select public.avisar_estudo('30000000-0000-0000-0000-000000000001') $$, '42501', null, 'aluno não avisa');
select throws_ok($$ insert into public.estudo_modulos (titulo, tipo) values ('x', 'curso') $$, '42501', null, 'aluno não cria estudo');
select is((select count(*)::int from public.estudo_modulos where titulo = 'Rascunho'), 0, 'aluno não vê rascunho');
select lives_ok($$ insert into public.estudo_etapas_feitas (user_id, estudo_id, etapa) values ('00000000-0000-0000-0000-0000000000a1', '30000000-0000-0000-0000-000000000001', 'livro') $$, 'aluno marca a etapa');
select throws_ok($$ insert into public.estudo_etapas_feitas (user_id, estudo_id, etapa) values ('00000000-0000-0000-0000-0000000000a1', '30000000-0000-0000-0000-000000000002', 'livro') $$, '42501', null, 'não marca em rascunho');
select throws_ok($$ insert into public.estudo_etapas_feitas (user_id, estudo_id, etapa) values ('00000000-0000-0000-0000-0000000000a2', '30000000-0000-0000-0000-000000000001', 'livro') $$, '42501', null, 'não marca por outra pessoa');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a9","role":"authenticated"}';
select is((select count(*)::int from public.estudo_etapas_feitas), 0, 'nem o admin vê o que cada um cumpriu');
select throws_ok($$ update public.estudo_modulos set avisado_em = null $$, '42501', null, 'o admin não reabre o aviso à mão');
select is(public.avisar_estudo('30000000-0000-0000-0000-000000000002'), 0, 'rascunho não avisa ninguém');
select cmp_ok(public.avisar_estudo('30000000-0000-0000-0000-000000000001'), '>=', 3, 'avisa os alunos ativos');
select is(public.avisar_estudo('30000000-0000-0000-0000-000000000001'), 0, 'avisa uma vez só');

reset role;
select is((select count(*)::int from public.notificacoes where tipo = 'estudo' and user_id = '00000000-0000-0000-0000-0000000000a1'), 1, 'cada aluno recebe um aviso');
select is((select count(*)::int from public.notificacoes where tipo = 'estudo' and user_id = '00000000-0000-0000-0000-0000000000a3'), 0, 'conta suspensa não recebe');
select is((select href from public.notificacoes where tipo = 'estudo' and user_id = '00000000-0000-0000-0000-0000000000a1'), '/caminho/estudo/30000000-0000-0000-0000-000000000001', 'o aviso leva ao estudo');
select * from finish();
rollback;

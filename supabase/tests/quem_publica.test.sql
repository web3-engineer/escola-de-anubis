begin;
create extension if not exists pgtap with schema extensions;
select plan(29);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000f1', 'qa@t.dev', '{}'), ('00000000-0000-0000-0000-0000000000f2', 'qb@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000f3', 'qc@t.dev', '{}'), ('00000000-0000-0000-0000-0000000000f4', 'qd@t.dev', '{}');
update public.profiles set voz = false, testemunha = false, nefertite = false, papel = 'membro';
update public.profiles set rito_etapa = 'completo' where id::text like '00000000-0000-0000-0000-0000000000f_' and id::text not like '%f4';
create function pg_temp.id(n text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create function pg_temp.sou(n text) returns void language sql as $$ select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000' || n || '","role":"authenticated"}', true) $$;
grant execute on function pg_temp.sou(text), pg_temp.id(text) to authenticated;
update public.profiles set papel = 'admin' where id = pg_temp.id('f1');

-- Nefertite
select public.definir_nefertite(pg_temp.id('f4'));
select is((select nome_exibicao || '/' || papel || '/' || rito_etapa from public.profiles where nefertite), 'Nefertite/membro/completo', 'ganha o nome, não ganha poder');
select throws_ok($$ select public.definir_nefertite(pg_temp.id('f3')) $$, 'P0002', null, 'há uma só');
select throws_ok($$ update public.profiles set voz = true where nefertite $$, '23514', null, 'e ela não é outra voz');

-- quem publica
set local role authenticated;
select pg_temp.sou('f2');
select throws_ok($$ insert into public.posts (autor, tipo, texto) values (auth.uid(), 'momento', 'oi') $$, '42501', null, 'membro não publica no feed');
select throws_ok($$ insert into public.posts (autor, tipo, texto) values (pg_temp.id('f4'), 'momento', 'oi') $$, '42501', null, 'nem em nome dela');
select set_eq($$ select public.vozes_do_feed() $$, array[pg_temp.id('f1'), pg_temp.id('f4')], 'o feed é dos ADMs e de Nefertite');
select throws_ok($$ update public.profiles set nome_exibicao = 'Nefertíte' where id = auth.uid() $$, 'P0001', null, 'ninguém mais usa o nome');
update public.profiles set papel = 'admin', nefertite = true where id = auth.uid();
select is((select papel || nefertite::text from public.profiles where id = auth.uid()), 'membrofalse', 'ninguém se liga sozinho');
select throws_ok($$ select public.definir_admin(auth.uid(), true, pg_temp.id('f1')) $$, '42501', null, 'nem pela função');
select throws_ok($$ select public.definir_nefertite(auth.uid()) $$, '42501', null, 'nem vira Nefertite');
select throws_ok($$ select public.mensagem_enviar(pg_temp.id('f4'), 'oi') $$, 'P0001', 'indisponivel', 'ela não recebe mensagem');
select lives_ok($$ select public.mensagem_enviar(pg_temp.id('f3'), 'oi') $$, 'as outras pessoas recebem');
select is((select casa from public.perfil_publico(pg_temp.id('f1'))), true, 'o ADM tem o Olho');
select is((select casa from public.perfil_publico(pg_temp.id('f4'))), true, 'ela também');
select is((select casa from public.perfil_publico(pg_temp.id('f3'))), false, 'o membro não');
select pg_temp.sou('f1');
select lives_ok($$ insert into public.posts (id, autor, tipo, texto) values ('70000000-0000-0000-0000-000000000001', auth.uid(), 'momento', 'oi') $$, 'ADM publica');
select throws_ok($$ insert into public.posts (autor, tipo, texto) values (pg_temp.id('f4'), 'momento', 'oi') $$, '42501', null, 'em nome dela, só pelo servidor');
update public.profiles set papel = 'admin' where id = pg_temp.id('f2');
select is((select papel from public.profiles where id = pg_temp.id('f2')), 'membro', 'quem é ADM só muda pelo painel');
select pg_temp.sou('f2');
select lives_ok($$ insert into public.comments (post_id, autor, texto) values ('70000000-0000-0000-0000-000000000001', auth.uid(), 'oi') $$, 'membro comenta');
select lives_ok($$ insert into public.reactions (post_id, user_id) values ('70000000-0000-0000-0000-000000000001', auth.uid()) $$, 'e ressoa');
reset role;

-- quem é ADM
select throws_ok($$ select public.definir_admin(pg_temp.id('f3'), true, pg_temp.id('f2')) $$, '42501', null, 'membro não faz ADM');
select throws_ok($$ select public.definir_admin(pg_temp.id('f1'), false, pg_temp.id('f1')) $$, 'P0001', null, 'ninguém tira a si mesmo');
select throws_ok($$ select public.definir_admin(pg_temp.id('f4'), true, pg_temp.id('f1')) $$, 'P0002', null, 'Nefertite não vira ADM');
select public.definir_admin(pg_temp.id('f2'), true, pg_temp.id('f1'));
select is((select count(*)::int from public.notificacoes where user_id = pg_temp.id('f2') and href = '/admin'), 1, 'a pessoa é avisada');
set local role authenticated;
select pg_temp.sou('f2');
select lives_ok($$ insert into public.posts (autor, tipo, texto) values (auth.uid(), 'momento', 'agora sim') $$, 'e já publica');
reset role;
select public.definir_admin(pg_temp.id('f2'), false, pg_temp.id('f1'));
select is((select papel from public.profiles where id = pg_temp.id('f2')), 'membro', 'deixa de ser');
select is((select count(*)::int from public.notificacoes where user_id = pg_temp.id('f2') and href = '/admin'), 0, 'e o aviso sai junto');
update public.profiles set papel = 'admin', voz = true where id = pg_temp.id('f3');
select throws_ok($$ select public.definir_admin(pg_temp.id('f3'), false, pg_temp.id('f1')) $$, 'P0002', null, 'a conta Anúbis continua ADM');
update public.profiles set suspenso = true where id = pg_temp.id('f1');
select throws_ok($$ select public.definir_admin(pg_temp.id('f2'), true, pg_temp.id('f1')) $$, '42501', null, 'suspenso não faz ADM');
select * from finish();
rollback;

begin;
create extension if not exists pgtap with schema extensions;
select plan(31);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000f1', 'ta@t.dev', '{}'), ('00000000-0000-0000-0000-0000000000f2', 'tb@t.dev', '{}'), ('00000000-0000-0000-0000-0000000000f3', 'tc@t.dev', '{}');
update public.profiles set voz = false, testemunha = false where voz or testemunha;
delete from public.testemunha_rascunhos;
update public.profiles set rito_etapa = 'completo', codinome = 'quem.' || right(id::text, 2) where id::text like '00000000-0000-0000-0000-0000000000f_';
create function pg_temp.id(n text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create function pg_temp.sou(n text) returns void language sql as $$ select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000' || n || '","role":"authenticated"}', true) $$;
grant execute on function pg_temp.sou(text), pg_temp.id(text) to authenticated;

-- a conta
select is(public.reservar_rascunho(true), null, 'sem a conta, a IA não é chamada');
select public.definir_anubis(pg_temp.id('f2'));
select throws_ok($$ select public.definir_testemunha(pg_temp.id('f2')) $$, 'P0002', null, 'Anúbis não vira A Testemunha');
select public.definir_testemunha(pg_temp.id('f1'));
select is((select nome_exibicao || '/' || papel from public.profiles where testemunha), 'A Testemunha/membro', 'ganha o nome, não ganha poder');
update public.profiles set papel = 'admin' where id = pg_temp.id('f1');
set local role authenticated;
select pg_temp.sou('f3');
select set_eq($$ select public.vozes_do_feed() $$, array[pg_temp.id('f1'), pg_temp.id('f2')], 'o feed tem duas vozes');
select is(public.conta_anubis(), pg_temp.id('f2'), 'Anúbis continua sendo um só');
select throws_ok($$ update public.profiles set nome_exibicao = 'A Testemunha' where id = auth.uid() $$, 'P0001', null, 'ninguém mais usa o nome');
update public.profiles set testemunha = true where id = auth.uid();
select is((select testemunha from public.profiles where id = auth.uid()), false, 'ninguém se liga sozinho');
select throws_ok($$ insert into public.posts (autor, tipo, texto) values (auth.uid(), 'mundo', 'x') $$, '42501', null, 'ninguém forja uma notícia');
select throws_ok($$ insert into public.posts (autor, tipo, texto, fontes) values (auth.uid(), 'momento', 'x', '[{"titulo":"a","veiculo":"b","url":"https://a.b"}]') $$, '42501', null, 'nem põe fonte por fora');
select throws_ok($$ select public.reservar_rascunho(false) $$, '42501', null, 'membro não chama a IA');
select throws_ok($$ select public.definir_testemunha(auth.uid()) $$, '42501', null, 'nem troca a conta');
reset role;

-- a vez
create temp table v (n int, id uuid);
grant select on v to authenticated;
insert into v values (1, public.reservar_rascunho(true));
select isnt((select id from v where n = 1), null, 'reserva a vez do dia');
select is(public.reservar_rascunho(false), null, 'um por vez');
select throws_ok($$ select public.guardar_rascunho((select id from v where n = 1), 'texto', '[]', 1, 1) $$, '23514', null, 'sem fonte não há rascunho');
select ok(public.guardar_rascunho((select id from v where n = 1), 'O mundo chora.', '[{"titulo":"A","veiculo":"ONU","url":"https://a.b/1"},{"titulo":"B","veiculo":"EBC","url":"https://a.b/2"}]', 10, 5), 'guarda');
select ok(not public.guardar_rascunho((select id from v where n = 1), 'Outro', '[{"titulo":"A","veiculo":"ONU","url":"https://a.b/1"}]', 1, 1), 'só uma vez');
select is((select count(*)::int from public.notificacoes where tipo = 'rascunho' and user_id = pg_temp.id('f1')), 1, 'avisa quem cuida');
select is((select count(*)::int from public.notificacoes where tipo = 'rascunho' and user_id = pg_temp.id('f3')), 0, 'e só quem cuida');
select is(public.reservar_rascunho(true), null, 'um automático por dia');
set local role authenticated;
select pg_temp.sou('f3');
select is((select count(*)::int from public.testemunha_rascunhos), 0, 'membro não vê rascunho');
select pg_temp.sou('f1');
select is((select count(*)::int from public.testemunha_rascunhos), 1, 'o painel vê');
reset role;

-- a decisão
select throws_ok($$ select public.publicar_rascunho((select id from v where n = 1), 'x', '[{"titulo":"Z","veiculo":"Z","url":"https://z.z"}]', pg_temp.id('f1')) $$, '23514', null, 'não troca a fonte por outra');
select isnt(public.publicar_rascunho((select id from v where n = 1), ' O mundo chora, e eu fico. ', '[{"titulo":"A","veiculo":"ONU","url":"https://a.b/1"}]', pg_temp.id('f2')), null, 'publica');
select is((select autor::text || tipo || texto || jsonb_array_length(fontes) from public.posts where tipo = 'mundo'), pg_temp.id('f1') || 'mundoO mundo chora, e eu fico.1', 'sai no nome dela, com o texto corrigido e a fonte que ficou');
select throws_ok($$ select public.publicar_rascunho((select id from v where n = 1), 'x', '[{"titulo":"A","veiculo":"ONU","url":"https://a.b/1"}]', pg_temp.id('f1')) $$, 'P0002', null, 'dois toques não publicam duas vezes');
select is((select count(*)::int from public.notificacoes where tipo = 'rascunho'), 0, 'o aviso some depois da decisão');
insert into v values (2, public.reservar_rascunho(false));
select public.guardar_rascunho((select id from v where n = 2), 'Outro', '[{"titulo":"A","veiculo":"ONU","url":"https://a.b/1"}]', 1, 1);
select ok(public.descartar_rascunho((select id from v where n = 2), pg_temp.id('f1')), 'descarta');
select throws_ok($$ select public.publicar_rascunho((select id from v where n = 2), 'x', '[{"titulo":"A","veiculo":"ONU","url":"https://a.b/1"}]', pg_temp.id('f1')) $$, 'P0002', null, 'descartado não volta');
insert into v values (3, public.reservar_rascunho(false));
update public.testemunha_rascunhos set criado_em = now() - interval '20 minutes' where id = (select id from v where n = 3);
select isnt(public.reservar_rascunho(false), null, 'quem parou no meio não tranca a vez');
select is((select estado from public.testemunha_rascunhos where id = (select id from v where n = 3)), 'falhou', 'e fica marcado');
insert into public.testemunha_rascunhos (automatico, estado) select false, 'falhou' from generate_series(1, 8);
update public.testemunha_rascunhos set estado = 'falhou' where estado = 'escrevendo';
select throws_ok($$ select public.reservar_rascunho(false) $$, 'P0001', null, 'há um limite por dia');
select * from finish();
rollback;

begin;
create extension if not exists pgtap with schema extensions;
select plan(44);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', 'sa@t.dev', '{}'), ('00000000-0000-0000-0000-0000000000e2', 'sb@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000e3', 'sc@t.dev', '{}'), ('00000000-0000-0000-0000-0000000000e4', 'sd@t.dev', '{}');
update public.profiles set voz = false where voz;
update public.profiles set rito_etapa = 'completo', nome_exibicao = 'Quem ' || right(id::text, 2) where id::text like '00000000-0000-0000-0000-0000000000e_';
create function pg_temp.id(n text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create function pg_temp.sou(n text) returns void language sql as $$ select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000' || n || '","role":"authenticated"}', true) $$;
grant execute on function pg_temp.sou(text), pg_temp.id(text) to authenticated;
insert into public.follows (seguidor, seguido) values (pg_temp.id('e2'), pg_temp.id('e1'));
insert into public.blocks (bloqueador, bloqueado) values (pg_temp.id('e3'), pg_temp.id('e1'));
insert into public.midias (id, dono, tipo, estado, tamanho, duracao, largura, altura) values
  ('00000000-0000-0000-0000-00000000ea01', pg_temp.id('e1'), 'video', 'pronta', 10, 20, 720, 1280),
  ('00000000-0000-0000-0000-00000000ea02', pg_temp.id('e1'), 'video', 'pronta', 10, 90, 720, 1280),
  ('00000000-0000-0000-0000-00000000ea03', pg_temp.id('e2'), 'video', 'pronta', 10, 20, 720, 1280),
  ('00000000-0000-0000-0000-00000000ea04', pg_temp.id('e1'), 'audio', 'pronta', 10, 20, null, null);

-- a conta Anúbis
update public.profiles set voz = true, nome_exibicao = 'Anúbis', papel = 'admin' where id = pg_temp.id('e4');
select throws_ok($$ update public.profiles set voz = true where id = pg_temp.id('e1') $$, '23505', null, 'uma conta Anúbis só');
select ok(public.nome_da_casa(' ANÚBIS ') and public.nome_da_casa('a.n.u.b.i.s') and not public.nome_da_casa('Anubis Tarot da Lua'), 'reconhece o nome da casa');
set local role authenticated;
select pg_temp.sou('e1');
select is(public.conta_anubis(), pg_temp.id('e4'), 'todos sabem qual é a conta');
select throws_ok($$ update public.profiles set nome_exibicao = 'Anúbis' where id = auth.uid() $$, 'P0001', null, 'ninguém mais usa o nome');
update public.profiles set voz = true where id = auth.uid();
select is((select voz from public.profiles where id = auth.uid()), false, 'ninguém se liga sozinho');
select throws_ok($$ select public.avisar_do_anubis(pg_temp.id('e1')) $$, '42501', null, 'só o servidor avisa');
select pg_temp.sou('e4');
select lives_ok($$ update public.profiles set bio = 'Eu guardo.' where id = auth.uid() $$, 'a conta Anúbis edita o próprio perfil');
update public.profiles set voz = false where id = auth.uid();
select is((select voz from public.profiles where id = auth.uid()), true, 'nem ela se desliga por fora');
insert into public.posts (id, autor, tipo, texto) values ('00000000-0000-0000-0000-00000000eb01', auth.uid(), 'pergunta', 'O que te   acordou hoje?');
reset role;
select is((select count(*)::int from public.notificacoes where tipo = 'forum' and href = '/forum/p/00000000-0000-0000-0000-00000000eb01'), 0, 'sem pedir, ninguém é avisado');
select cmp_ok(public.avisar_do_anubis('00000000-0000-0000-0000-00000000eb01'), '>=', 3, 'avisa a tribo');
select is((select titulo || '/' || corpo from public.notificacoes where tipo = 'forum' and user_id = pg_temp.id('e1')), 'Anúbis fez uma pergunta/O que te acordou hoje?', 'o aviso leva a pergunta');
select is((select count(*)::int from public.notificacoes where tipo = 'forum' and user_id = pg_temp.id('e4')), 0, 'Anúbis não avisa a si');
insert into public.posts (id, autor, tipo, texto) values ('00000000-0000-0000-0000-00000000eb02', pg_temp.id('e4'), 'momento', 'De novo'), ('00000000-0000-0000-0000-00000000eb03', pg_temp.id('e1'), 'momento', 'Eu');
select is(public.avisar_do_anubis('00000000-0000-0000-0000-00000000eb02'), 0, 'um aviso por dia');
select is(public.avisar_do_anubis('00000000-0000-0000-0000-00000000eb03'), 0, 'publicação de outra pessoa não avisa a tribo');
delete from public.posts where id = '00000000-0000-0000-0000-00000000eb01';
select is((select count(*)::int from public.notificacoes where href = '/forum/p/00000000-0000-0000-0000-00000000eb01'), 0, 'apagar a publicação apaga os avisos de todos');

select lives_ok($$ select public.definir_anubis(pg_temp.id('e2')) $$, 'o servidor passa a voz a outra conta');
select is((select array_agg(right(id::text, 2) || ':' || nome_exibicao) from public.profiles where voz), array['e2:Anúbis'], 'fica uma só');
update public.profiles set voz = false, papel = 'membro', nome_exibicao = 'Quem e2' where id = pg_temp.id('e2');
set local role authenticated;
select throws_ok($$ select public.definir_anubis(pg_temp.id('e1')) $$, '42501', null, 'ninguém passa a voz por fora');
reset role;

-- links
set local role authenticated;
select pg_temp.sou('e1');
select lives_ok($$ update public.profiles set links = '[{"url":"https://wa.me/5585999990000","texto":"Agendamento"},{"url":"https://youtube.com/@x"}]' where id = auth.uid() $$, 'links próprios');
select throws_ok($$ update public.profiles set links = '[{"url":"javascript:alert(1)"}]' where id = auth.uid() $$, '23514', null, 'só endereços da web');
select throws_ok($$ update public.profiles set links = '{"url":"https://a.b"}' where id = auth.uid() $$, '23514', null, 'só uma lista');
select throws_ok($$ update public.profiles set links = (select jsonb_agg(jsonb_build_object('url', 'https://a.b/' || g)) from generate_series(1, 9) g) where id = auth.uid() $$, '23514', null, 'até oito');
select pg_temp.sou('e2');
select is((select jsonb_array_length(links) from public.perfil_publico(pg_temp.id('e1'))), 2, 'os outros veem os links');

-- stories
select pg_temp.sou('e1');
select lives_ok($$ insert into public.stories (autor, midia_id, legenda) values (auth.uid(), '00000000-0000-0000-0000-00000000ea01', 'Oi') $$, 'publica um vídeo curto');
select lives_ok($$ insert into public.stories (autor, foto) values (auth.uid(), auth.uid() || '/story-00000000-0000-0000-0000-0000000000aa.jpg') $$, 'publica uma foto');
select throws_ok($$ insert into public.stories (autor, midia_id) values (auth.uid(), '00000000-0000-0000-0000-00000000ea02') $$, '42501', null, 'vídeo longo não entra');
select throws_ok($$ insert into public.stories (autor, midia_id) values (auth.uid(), '00000000-0000-0000-0000-00000000ea03') $$, '42501', null, 'vídeo de outra pessoa não entra');
select throws_ok($$ insert into public.stories (autor, midia_id) values (auth.uid(), '00000000-0000-0000-0000-00000000ea04') $$, '42501', null, 'áudio não entra');
select throws_ok($$ insert into public.stories (autor, foto) values (auth.uid(), pg_temp.id('e2') || '/story-00000000-0000-0000-0000-0000000000ab.jpg') $$, '42501', null, 'foto da pasta de outra pessoa não entra');
select throws_ok($$ insert into public.stories (autor, foto) values (pg_temp.id('e2'), pg_temp.id('e2') || '/story-00000000-0000-0000-0000-0000000000ac.jpg') $$, '42501', null, 'ninguém publica por outra pessoa');
select throws_ok($$ insert into public.stories (autor, foto, expira_em) values (auth.uid(), auth.uid() || '/story-00000000-0000-0000-0000-0000000000ad.jpg', now() + interval '1 year') $$, '42501', null, 'ninguém estica as 24 horas');
select pg_temp.sou('e2');
select is((select array[novos, total] from public.roda_de_stories() where id = pg_temp.id('e1')), array[2, 2], 'aparece na roda como novo');
select is((select count(*)::int from public.midias where id = '00000000-0000-0000-0000-00000000ea01'), 1, 'quem vê o story abre o vídeo');
select public.story_ver((select id from public.stories where autor = pg_temp.id('e1') and foto is null));
select public.story_ver((select id from public.stories where autor = pg_temp.id('e1') and foto is null), true);
select public.story_ver((select id from public.stories where autor = pg_temp.id('e1') and foto is null));
select is((select array[novos, total] from public.roda_de_stories() where id = pg_temp.id('e1')), array[1, 2], 'o visto sai da conta');
select is((select gostei from public.story_vistos), true, 'rever não desfaz o coração');
select pg_temp.sou('e3');
select is((select count(*)::int from public.stories where autor = pg_temp.id('e1')), 0, 'com bloqueio, não vê');
select is((select count(*)::int from public.roda_de_stories() where id = pg_temp.id('e1')), 0, 'nem na roda');
select pg_temp.sou('e1');
select is((select count(*)::int from public.story_vistos), 1, 'quem publicou sabe quem viu');
select pg_temp.sou('e2');
select lives_ok($$ insert into public.reports (autor, alvo_tipo, alvo_id, motivo) select auth.uid(), 'story', id, 'teste' from public.stories where foto is null and autor = pg_temp.id('e1') $$, 'denuncia um story');
delete from public.stories where autor = pg_temp.id('e1');
reset role;
select is((select count(*)::int from public.stories where autor = pg_temp.id('e1')), 2, 'só quem publicou (ou o admin) apaga');
select is((select trecho from public.reports where alvo_tipo = 'story' and autor = pg_temp.id('e2')), 'Story em vídeo: Oi', 'a denúncia guarda o que era');
update public.stories set expira_em = now() - interval '1 minute' where foto is not null and autor = pg_temp.id('e1');
set local role authenticated;
select is((select count(*)::int from public.stories where autor = pg_temp.id('e1')), 1, 'depois de 24 horas some');
select pg_temp.sou('e1');
delete from public.stories where midia_id = '00000000-0000-0000-0000-00000000ea01';
select is((select count(*)::int from public.midias where id = '00000000-0000-0000-0000-00000000ea01'), 0, 'apagar o story apaga o vídeo');
select is((select count(*)::int from public.stories where autor = auth.uid()), 0, 'nem quem publicou vê o que venceu');
select * from finish();
rollback;

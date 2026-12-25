begin;
create extension if not exists pgtap with schema extensions;
select plan(35);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000b1', 'la@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000b2', 'lb@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000b3', 'lc@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000b4', 'ld@t.dev', '{}');
update public.profiles set rito_etapa = 'completo', nome_exibicao = 'Quem ' || right(id::text, 2) || ' Teste-Live' where id::text like '00000000-0000-0000-0000-0000000000b_';
create function pg_temp.id(n text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create function pg_temp.sou(n text) returns void language sql as $$ select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000' || n || '","role":"authenticated"}', true) $$;
grant execute on function pg_temp.sou(text), pg_temp.id(text) to authenticated;
insert into public.midias (id, dono, tipo, estado, tamanho, duracao, largura, altura) values
  ('00000000-0000-0000-0000-00000000aa01', pg_temp.id('b1'), 'video', 'pronta', 10, 5, 720, 1280),
  ('00000000-0000-0000-0000-00000000aa02', pg_temp.id('b1'), 'audio', 'preparando', 10, null, null, null),
  ('00000000-0000-0000-0000-00000000aa03', pg_temp.id('b2'), 'video', 'pronta', 10, 5, 1280, 720);
insert into public.follows (seguidor, seguido) values (pg_temp.id('b2'), pg_temp.id('b1')), (pg_temp.id('b3'), pg_temp.id('b1'));
insert into public.blocks (bloqueador, bloqueado) values (pg_temp.id('b3'), pg_temp.id('b1'));

-- mídias
insert into public.posts (id, autor, tipo, texto) values ('00000000-0000-0000-0000-00000000bb01', pg_temp.id('b1'), 'momento', '');
set local role authenticated;
select pg_temp.sou('b1');
select lives_ok($$ insert into public.post_images (post_id, autor, path, ordem, midia_id) values ('00000000-0000-0000-0000-00000000bb01', auth.uid(), 'x', 0, '00000000-0000-0000-0000-00000000aa01') $$, 'publica o próprio vídeo');
select is((select path from public.post_images where midia_id = '00000000-0000-0000-0000-00000000aa01'), pg_temp.id('b1') || '/midia-00000000-0000-0000-0000-00000000aa01', 'o caminho é o banco que escreve');
select is((select round(proporcao::numeric, 4) from public.post_images where midia_id = '00000000-0000-0000-0000-00000000aa01'), 0.5625, 'a proporção vem do vídeo');
select throws_ok($$ insert into public.post_images (post_id, autor, path, ordem, midia_id) values ('00000000-0000-0000-0000-00000000bb01', auth.uid(), 'x', 1, '00000000-0000-0000-0000-00000000aa02') $$, '42501', null, 'mídia que ainda prepara não entra');
select throws_ok($$ insert into public.post_images (post_id, autor, path, ordem, midia_id) values ('00000000-0000-0000-0000-00000000bb01', auth.uid(), 'x', 1, '00000000-0000-0000-0000-00000000aa03') $$, '42501', null, 'mídia de outra pessoa não entra');
select throws_ok($$ insert into public.post_images (post_id, autor, path, ordem) values ('00000000-0000-0000-0000-00000000bb01', auth.uid(), pg_temp.id('b2') || '/a.jpg', 1) $$, '42501', null, 'foto da pasta de outra pessoa não entra');
select lives_ok($$ insert into public.post_images (post_id, autor, path, ordem) values ('00000000-0000-0000-0000-00000000bb01', auth.uid(), auth.uid() || '/a.jpg', 4) $$, 'foto própria entra, até a quinta posição');
select throws_ok($$ insert into public.midias (dono, tipo, tamanho) values (auth.uid(), 'video', 1) $$, '42501', null, 'ninguém cria mídia direto');
select throws_ok($$ update public.midias set estado = 'pronta' $$, '42501', null, 'nem muda o estado');
select pg_temp.sou('b2');
select is((select count(*)::int from public.midias where dono = pg_temp.id('b1')), 1, 'os outros veem só a mídia publicada');
select pg_temp.sou('b1');
delete from public.posts where id = '00000000-0000-0000-0000-00000000bb01';
select is((select count(*)::int from public.midias where id = '00000000-0000-0000-0000-00000000aa01'), 0, 'apagar a publicação apaga a mídia');

-- lives
reset role;
insert into public.lives (id, dono, titulo) values ('00000000-0000-0000-0000-00000000cc01', pg_temp.id('b1'), 'Lua nova');
select throws_ok($$ insert into public.lives (dono) values (pg_temp.id('b1')) $$, '23505', null, 'uma live aberta por pessoa');
set local role authenticated;
select pg_temp.sou('b2');
select is((select count(*)::int from public.lives), 0, 'a live em preparo não aparece');
select throws_ok($$ insert into public.lives (dono) values (auth.uid()) $$, '42501', null, 'ninguém abre live direto no banco');
reset role;
update public.lives set estado = 'ao_vivo', comecou_em = now() where id = '00000000-0000-0000-0000-00000000cc01';
select is((select count(*)::int from public.notificacoes where tipo = 'live' and user_id = pg_temp.id('b2')), 1, 'quem segue é avisado');
select is((select count(*)::int from public.notificacoes where tipo = 'live' and user_id = pg_temp.id('b3')), 0, 'quem bloqueou não é');
select is((select titulo || '/' || corpo from public.notificacoes where tipo = 'live' and user_id = pg_temp.id('b2')), 'Quem b1 Teste-Live está ao vivo/Lua nova', 'o aviso diz quem e o título');
insert into public.live_comentarios (id, live_id, autor, texto) values
  ('00000000-0000-0000-0000-00000000dd01', '00000000-0000-0000-0000-00000000cc01', pg_temp.id('b4'), 'Salve!'),
  ('00000000-0000-0000-0000-00000000dd02', '00000000-0000-0000-0000-00000000cc01', pg_temp.id('b2'), 'Boa noite');
select public.live_entrou('00000000-0000-0000-0000-00000000cc01', pg_temp.id('b2'), 7);
select public.live_entrou('00000000-0000-0000-0000-00000000cc01', pg_temp.id('b2'), 3);
select is((select pico from public.live_numeros where live_id = '00000000-0000-0000-0000-00000000cc01'), 7, 'o pico guarda o maior número');
select public.live_somar_coracoes('00000000-0000-0000-0000-00000000cc01', 9999);
select is((select coracoes from public.live_numeros where live_id = '00000000-0000-0000-0000-00000000cc01'), 60, 'cada leva de corações tem teto');
set local role authenticated;
select pg_temp.sou('b2');
select is((select count(*)::int from public.lives), 1, 'membro vê a live no ar');
select is((select count(*)::int from public.live_comentarios), 2, 'e os comentários');
select throws_ok($$ insert into public.live_comentarios (live_id, autor, texto) values ('00000000-0000-0000-0000-00000000cc01', auth.uid(), 'oi') $$, '42501', null, 'comentário só pelo servidor');
select throws_ok($$ select public.live_entrou('00000000-0000-0000-0000-00000000cc01', auth.uid(), 900) $$, '42501', null, 'ninguém infla a audiência');
select is((select count(*)::int from public.live_presencas), 1, 'cada um lê só a própria presença');
select lives_ok($$ insert into public.reports (autor, alvo_tipo, alvo_id, motivo) values (auth.uid(), 'live', '00000000-0000-0000-0000-00000000cc01', 'x') $$, 'denuncia a live');
select lives_ok($$ insert into public.reports (autor, alvo_tipo, alvo_id, motivo) values (auth.uid(), 'live_comentario', '00000000-0000-0000-0000-00000000dd01', 'x') $$, 'denuncia um comentário da live');
select pg_temp.sou('b3');
select is((select count(*)::int from public.lives), 0, 'com bloqueio, a live não aparece');
select is((select count(*)::int from public.live_comentarios), 0, 'nem os comentários');
reset role;
select is((select string_agg(trecho, ',' order by trecho) from public.reports where autor = pg_temp.id('b2')), 'Lua nova,Salve!', 'a denúncia guarda o que foi dito');
update public.lives set estado = 'encerrada', terminou_em = now() where id = '00000000-0000-0000-0000-00000000cc01';
select is((select count(*)::int from public.notificacoes where tipo = 'live'), 0, 'acabou: o aviso some');
select lives_ok($$ insert into public.lives (dono) values (pg_temp.id('b1')) $$, 'encerrada, a pessoa pode abrir outra');

-- todos os perfis
set local role authenticated;
select pg_temp.sou('b2');
select is((select count(*)::int from public.membros_da_tribo('Teste-Live')), 3, 'todo membro é encontrado, com ou sem foto e bio');
select is((select count(*)::int from public.membros_da_tribo('%')), 0, 'curinga continua sem listar todo mundo');
reset role;
update public.profiles set suspenso = true where id = pg_temp.id('b4');
set local role authenticated;
select is((select count(*)::int from public.membros_da_tribo('Teste-Live')), 2, 'quem está suspenso não');
reset role;
delete from auth.users where id = pg_temp.id('b1');
select is((select count(*)::int from public.midias where dono = pg_temp.id('b1')) + (select count(*)::int from public.lives where dono = pg_temp.id('b1')), 0, 'apagar a conta leva mídias e lives');
select * from finish();
rollback;

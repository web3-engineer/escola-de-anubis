begin;
create extension if not exists pgtap with schema extensions;
select plan(46);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'ta@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000a2', 'tb@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000a3', 'tc@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000a4', 'td@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000a5', 'te@t.dev', '{}');
update public.profiles set rito_etapa = 'completo' where id::text like '00000000-0000-0000-0000-0000000000a_';
update public.profiles set nome_exibicao = 'Ísis Teste-Tribo', bio = 'Leio o céu.', interesses = '{astrologia,sonhos}' where id = '00000000-0000-0000-0000-0000000000a2';
update public.profiles set nome_exibicao = 'Quieto Teste-Tribo' where id = '00000000-0000-0000-0000-0000000000a3';
update public.profiles set papel = 'admin' where id = '00000000-0000-0000-0000-0000000000a4';
create function pg_temp.sou(n text) returns void language sql as $$ select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000' || n || '","role":"authenticated"}', true) $$;
create function pg_temp.id(n text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
grant execute on function pg_temp.sou(text), pg_temp.id(text) to authenticated;
set local role authenticated;

-- perfil
select pg_temp.sou('a1');
select lives_ok($$ update public.profiles set bio = 'oi', interesses = '{astrologia}' where id = auth.uid() $$, 'a pessoa escreve a bio e os interesses');
select throws_ok($$ update public.profiles set interesses = '{"Texto Livre"}' where id = auth.uid() $$, '23514', null, 'interesse fora do formato é recusado');
select throws_ok($$ update public.profiles set interesses = (select array_agg('i' || g) from generate_series(1, 13) g) where id = auth.uid() $$, '23514', null, 'no máximo doze interesses');
select is((select bio || '/' || interesses[1] from public.perfil_publico(pg_temp.id('a2'))), 'Leio o céu./astrologia', 'os outros veem bio e interesses');
select is((select em_comum from public.membros_da_tribo('Ísis Teste-Tribo')), 1, 'a busca acha quem se apresentou, com os interesses em comum');
select is((select count(*)::int from public.membros_da_tribo('Quieto Teste')), 1, 'quem ainda não se apresentou também é encontrado');
select is((select count(*)::int from public.membros_da_tribo('%')), 0, 'curinga não lista todo mundo');

-- seguir e comentar avisam
insert into public.follows (seguidor, seguido) values (auth.uid(), pg_temp.id('a2'));
select is((select seguidores from public.perfil_publico(pg_temp.id('a2'))), 1, 'o perfil conta os seguidores');
select is((select count(*)::int from public.follows where seguido = pg_temp.id('a2') and seguidor <> auth.uid()), 0, 'mas não diz quem são');
select pg_temp.sou('a2');
select is((select href from public.notificacoes where tipo = 'seguidor'), '/membro/00000000-0000-0000-0000-0000000000a1', 'quem foi seguido recebe um aviso');
-- Publicar é dos ADMs (quem_publica.test.sql); aqui a publicação já existe, e quem publicou é um membro comum.
reset role;
select lives_ok($$ insert into public.posts (id, autor, tipo, texto) values ('20000000-0000-0000-0000-0000000000f1', auth.uid(), 'momento', '') $$, 'uma foto pode ir sem legenda');
set local role authenticated;
select pg_temp.sou('a1');
insert into public.comments (id, post_id, autor, texto) values ('30000000-0000-0000-0000-0000000000f1', '20000000-0000-0000-0000-0000000000f1', auth.uid(), 'um'), ('30000000-0000-0000-0000-0000000000f2', '20000000-0000-0000-0000-0000000000f1', auth.uid(), 'dois');
select pg_temp.sou('a2');
select is((select count(*)::int from public.notificacoes where tipo = 'comentario'), 1, 'dois comentários, um aviso só');
delete from public.comments where id = '30000000-0000-0000-0000-0000000000f1';
select is((select count(*)::int from public.comments where post_id = '20000000-0000-0000-0000-0000000000f1'), 1, 'quem publicou apaga um comentário da própria publicação');
select pg_temp.sou('a5');
delete from public.comments where id = '30000000-0000-0000-0000-0000000000f2';
select is((select count(*)::int from public.comments where id = '30000000-0000-0000-0000-0000000000f2'), 1, 'outra pessoa não apaga');
select pg_temp.sou('a2');
delete from public.posts where id = '20000000-0000-0000-0000-0000000000f1';
select is((select count(*)::int from public.notificacoes where tipo = 'comentario'), 0, 'apagar a publicação leva o aviso junto');

-- pedido de conversa: a2 não segue a1
select pg_temp.sou('a1');
select lives_ok($$ select public.mensagem_enviar(pg_temp.id('a2'), 'Salve') $$, 'manda o primeiro recado');
select throws_ok($$ select public.mensagem_enviar(pg_temp.id('a2'), 'Oi?') $$, 'P0001', 'aguardando', 'até a pessoa aceitar, cabe uma mensagem só');
select throws_ok($$ insert into public.mensagens (conversa_id, autor, texto) select id, auth.uid(), 'x' from public.minhas_conversas() $$, '42501', null, 'não dá para escrever direto na tabela');
select throws_ok($$ select * from public.conversas $$, '42501', null, 'nem ler a tabela de conversas');
select is((select estado || comecei::text from public.minhas_conversas()), 'pendentetrue', 'quem começou vê o pedido como pendente');
select throws_ok($$ select public.mensagem_enviar(auth.uid(), 'eu') $$, 'P0001', 'indisponivel', 'não conversa consigo');
select throws_ok($$ select public.mensagem_enviar(pg_temp.id('a3'), '   ') $$, 'P0001', 'tamanho', 'mensagem vazia não vai');
select is(public.conversa_responder((select id from public.minhas_conversas()), true), false, 'quem pediu não aceita o próprio pedido');

select pg_temp.sou('a2');
select is((select nao_lidas from public.minhas_conversas()), 1, 'quem recebeu tem uma não lida');
select is((select titulo from public.notificacoes where tipo = 'mensagem'), 'Alguém quer conversar com você', 'e um aviso');
select ok((select corpo not like '%Salve%' from public.notificacoes where tipo = 'mensagem'), 'o aviso não revela o texto');
select is(public.conversa_responder((select id from public.minhas_conversas()), false), true, 'recusa');
select is((select count(*)::int from public.minhas_conversas()), 0, 'a recusada sai da lista de quem recusou');
select pg_temp.sou('a1');
select is((select estado from public.minhas_conversas()), 'pendente', 'quem pediu não fica sabendo da recusa');
select throws_ok($$ select public.mensagem_enviar(pg_temp.id('a2'), 'Oi?') $$, 'P0001', 'aguardando', 'e recebe a mesma resposta');

select pg_temp.sou('a2');
select lives_ok($$ select public.mensagem_enviar(pg_temp.id('a1'), 'Mudei de ideia') $$, 'responder é aceitar');
select pg_temp.sou('a1');
select lives_ok($$ select public.mensagem_enviar(pg_temp.id('a2'), 'Que bom') $$, 'aceita, a conversa flui');
select is((select count(*)::int from public.mensagens), 3, 'os dois leem tudo');
select public.conversa_vista((select id from public.minhas_conversas()));
select is((select nao_lidas from public.minhas_conversas()), 0, 'abrir a conversa zera as não lidas');
select is((select count(*)::int from public.notificacoes where tipo = 'mensagem' and lida_em is null), 0, 'e apaga o aviso');

-- terceiros
select pg_temp.sou('a3');
select is((select count(*)::int from public.mensagens), 0, 'outra pessoa não lê');
select pg_temp.sou('a4');
select is((select count(*)::int from public.mensagens), 0, 'nem o admin');

-- denúncia
select pg_temp.sou('a3');
reset role;
create temp table alvo as select m.id from public.mensagens m where m.texto = 'Que bom';
grant select on alvo to authenticated;
set local role authenticated;
select throws_ok($$ insert into public.reports (autor, alvo_tipo, alvo_id, motivo) select auth.uid(), 'mensagem', id, 'x' from alvo $$, '42501', null, 'quem está fora não denuncia a mensagem');
select pg_temp.sou('a2');
insert into public.reports (autor, alvo_tipo, alvo_id, motivo, trecho) select auth.uid(), 'mensagem', id, 'ofensa', 'texto inventado' from alvo;
select is((select trecho from public.reports where autor = auth.uid()), 'Que bom', 'a denúncia leva o texto verdadeiro');

-- desfazer e bloquear
select pg_temp.sou('a1');
delete from public.mensagens where texto in ('Que bom', 'Mudei de ideia');
select is((select string_agg(texto, ',' order by criada_em) from public.mensagens), 'Salve,Mudei de ideia', 'cada um só desfaz o que escreveu');
insert into public.blocks (bloqueador, bloqueado) values (auth.uid(), pg_temp.id('a2'));
select is((select count(*)::int from public.minhas_conversas()), 0, 'bloquear tira a conversa da lista');
select pg_temp.sou('a2');
select throws_ok($$ select public.mensagem_enviar(pg_temp.id('a1'), 'oi') $$, 'P0001', 'indisponivel', 'quem foi bloqueado não escreve');
select is((select count(*)::int from public.membros_da_tribo('ta')) , 0, 'nem encontra quem bloqueou');

-- quem é seguido pela pessoa entra direto; suspenso não age
select pg_temp.sou('a3');
insert into public.follows (seguidor, seguido) values (auth.uid(), pg_temp.id('a5'));
select pg_temp.sou('a5');
select public.mensagem_enviar(pg_temp.id('a3'), 'oi');
select is((select estado from public.minhas_conversas()), 'aceita', 'para quem já me segue, a conversa abre sem pedido');
reset role;
update public.profiles set suspenso = true where id = pg_temp.id('a5');
set local role authenticated;
select throws_ok($$ select public.mensagem_enviar(pg_temp.id('a3'), 'oi') $$, '42501', null, 'conta suspensa não escreve');
set local role anon;
select throws_ok($$ select * from public.mensagens $$, '42501', null, 'visitante não lê');
select * from finish();
rollback;

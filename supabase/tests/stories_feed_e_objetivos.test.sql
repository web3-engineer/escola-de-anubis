begin;
create extension if not exists pgtap with schema extensions;
select plan(13);
insert into auth.users (id, email, raw_user_meta_data) values
 ('a7410000-0000-0000-0000-000000000001', 'teste1@exemplo.invalid', '{}'),
 ('a7410000-0000-0000-0000-000000000002', 'teste2@exemplo.invalid', '{}'),
 ('a7410000-0000-0000-0000-000000000003', 'teste3@exemplo.invalid', '{}'),
 ('a7410000-0000-0000-0000-000000000004', 'teste4@exemplo.invalid', '{}'),
 ('a7410000-0000-0000-0000-000000000005', 'teste5@exemplo.invalid', '{}');
update public.profiles set rito_etapa = 'completo' where id::text like 'a7410000-%';
update public.profiles set papel = 'admin' where id = 'a7410000-0000-0000-0000-000000000003';
insert into public.follows (seguidor, seguido) values
 ('a7410000-0000-0000-0000-000000000001', 'a7410000-0000-0000-0000-000000000002'),
 ('a7410000-0000-0000-0000-000000000001', 'a7410000-0000-0000-0000-000000000005');
insert into public.blocks (bloqueador, bloqueado) values ('a7410000-0000-0000-0000-000000000001','a7410000-0000-0000-0000-000000000005');
insert into public.stories (autor, foto) select id, id::text || '/story-11111111-1111-1111-1111-111111111111.jpg' from public.profiles where id::text like 'a7410000-%';
insert into public.ritual_tiragens (id, user_id, dia, fuso_iana, carta, invertida, ceu) values
 ('b7410000-0000-0000-0000-000000000001', 'a7410000-0000-0000-0000-000000000001', current_date, 'UTC', 1, false, '{}'),
 ('b7410000-0000-0000-0000-000000000002', 'a7410000-0000-0000-0000-000000000002', current_date, 'UTC', 2, false, '{}');
update public.ritual_tiragens set criado_em = now() - interval '1 minute' where id in ('b7410000-0000-0000-0000-000000000001', 'b7410000-0000-0000-0000-000000000002');
set local role authenticated;
set local request.jwt.claims = '{"sub":"a7410000-0000-0000-0000-000000000001","role":"authenticated"}';
select ok(exists(select 1 from public.roda_de_stories_feed() where id = 'a7410000-0000-0000-0000-000000000001'), 'a pessoa vê seu story');
select ok(exists(select 1 from public.roda_de_stories_feed() where id = 'a7410000-0000-0000-0000-000000000002'), 'vê story de quem segue');
select ok(exists(select 1 from public.roda_de_stories_feed() where id = 'a7410000-0000-0000-0000-000000000003'), 'vê story de admin mesmo sem seguir');
select ok(not exists(select 1 from public.roda_de_stories_feed() where id = 'a7410000-0000-0000-0000-000000000004'), 'não mostra no feed quem não segue');
select ok(not exists(select 1 from public.roda_de_stories_feed() where id = 'a7410000-0000-0000-0000-000000000005'), 'bloqueio prevalece');
select ok(exists(select 1 from public.roda_de_stories() where id = 'a7410000-0000-0000-0000-000000000004'), 'o acesso pelo perfil permanece');
select is((select pratica_concluida from public.ritual_tiragens where id = 'b7410000-0000-0000-0000-000000000001'), false, 'objetivo nasce pendente');
create temporary table nova_tiragem as select * from public.ritual_tirar('teste', current_date, 'UTC', '{}'::jsonb);
select ok((select nova from nova_tiragem), 'o sorteio continua funcionando com a nova coluna');
select is((select pratica_concluida from public.ritual_tiragens where id = (select id from nova_tiragem)), false, 'a carta sorteada gera objetivo pendente');
update public.ritual_tiragens set pratica_concluida = true where id = 'b7410000-0000-0000-0000-000000000001';
select is((select pratica_concluida from public.ritual_tiragens where id = 'b7410000-0000-0000-0000-000000000001'), true, 'pode concluir a própria prática');
update public.ritual_tiragens set pratica_concluida = true where id = 'b7410000-0000-0000-0000-000000000002';
reset role;
select is((select pratica_concluida from public.ritual_tiragens where id = 'b7410000-0000-0000-0000-000000000002'), false, 'não altera a prática de outra pessoa');
set local role authenticated;
select throws_ok($$update public.ritual_tiragens set carta = 2 where id = 'b7410000-0000-0000-0000-000000000001'$$, '42501', null, 'não pode alterar a carta');
reset role;
set local role anon;
select throws_ok($$select * from public.roda_de_stories_feed()$$, '42501', null, 'visitantes não acessam a roda');
reset role;
select * from finish();
rollback;

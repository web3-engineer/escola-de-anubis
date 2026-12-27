begin;
create extension if not exists pgtap with schema extensions;
select plan(7);
insert into auth.users (id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000e1','autor-temas@t.dev','{}'),
 ('00000000-0000-0000-0000-0000000000e2','leitor-temas@t.dev','{}');
update public.profiles set rito_etapa='completo' where id in ('00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000e2');
update public.profiles set bio='Estudos de mitologia' where id='00000000-0000-0000-0000-0000000000e1';
insert into public.posts (id,autor,espaco,tipo,texto,temas) values
 ('10000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000e1','forum','momento','Um texto',array['tarot','egito']),
 ('10000000-0000-0000-0000-0000000000e2','00000000-0000-0000-0000-0000000000e1','forum','momento','Texto antigo','{}');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000e1',true);
set local role authenticated;
select is((select bio from public.bios_dos_autores(array['00000000-0000-0000-0000-0000000000e1'::uuid])), 'Estudos de mitologia', 'a bio pública aparece para membros');
select is((select count(*)::int from public.posts where id='10000000-0000-0000-0000-0000000000e1' and temas @> array['tarot']::text[]),1,'o filtro encontra o tema escolhido');
select is((select cardinality(temas) from public.posts where id='10000000-0000-0000-0000-0000000000e2'),0,'publicação antiga permanece sem temas inventados');
select lives_ok($$ update public.posts set temas=array['livros'] where id='10000000-0000-0000-0000-0000000000e2' $$,'autor organiza uma publicação antiga');
select throws_ok($$ update public.posts set temas=array['desconhecido'] where id='10000000-0000-0000-0000-0000000000e2' $$,'23514',null,'o banco recusa temas desconhecidos');
select throws_ok($$ update public.posts set temas=array['tarot','egito','livros','sonhos'] where id='10000000-0000-0000-0000-0000000000e2' $$,'23514',null,'o banco limita a três temas');
reset role;
set local role anon;
select throws_ok($$ select * from public.bios_dos_autores(array['00000000-0000-0000-0000-0000000000e1'::uuid]) $$,'42501',null,'anônimos não podem ler bios pelo feed');
select * from finish();
rollback;

begin;
create extension if not exists pgtap with schema extensions;
select plan(9);
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000b1','prof-arquivo@t.dev','{}'),
 ('00000000-0000-0000-0000-0000000000b2','aluno-arquivo@t.dev','{}'),
 ('00000000-0000-0000-0000-0000000000b3','fora-arquivo@t.dev','{}');
update public.profiles set rito_etapa='completo' where id in ('00000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-0000000000b2','00000000-0000-0000-0000-0000000000b3');
update public.profiles set papel='admin' where id='00000000-0000-0000-0000-0000000000b3';
insert into public.salas_aula (id,nome) values ('10000000-0000-0000-0000-0000000000b1','Sala de teste');
insert into public.salas_aula_membros (sala_id,user_id,papel) values
 ('10000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-0000000000b1','professor'),
 ('10000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-0000000000b2','aluno');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000b2',true);
select lives_ok($$ insert into public.salas_aula_posts (sala_id,autor,texto,tipo) values ('10000000-0000-0000-0000-0000000000b1',auth.uid(),'Minha anotação','anotacao') $$,'aluno publica anotação');
select lives_ok($$ insert into storage.objects (bucket_id,name) values ('sala-aula','10000000-0000-0000-0000-0000000000b1/00000000-0000-0000-0000-0000000000b2/20000000-0000-0000-0000-0000000000b1') $$,'aluno envia à própria pasta');
select lives_ok($$ insert into public.salas_aula_posts (id,sala_id,autor,texto,tipo,arquivo_caminho,arquivo_nome,arquivo_tamanho) values ('30000000-0000-0000-0000-0000000000b1','10000000-0000-0000-0000-0000000000b1',auth.uid(),'','arquivo','10000000-0000-0000-0000-0000000000b1/00000000-0000-0000-0000-0000000000b2/20000000-0000-0000-0000-0000000000b1','material.pdf',100) $$,'aluno publica arquivo sem recado');
select throws_ok($$ insert into public.salas_aula_posts (sala_id,autor,texto,tipo,arquivo_caminho,arquivo_nome,arquivo_tamanho) values ('10000000-0000-0000-0000-0000000000b1',auth.uid(),'','arquivo','10000000-0000-0000-0000-0000000000b1/00000000-0000-0000-0000-0000000000b2/20000000-0000-0000-0000-0000000000b2','inexistente.pdf',100) $$,'42501',null,'não publica arquivo inexistente');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000b1',true);
select is((select count(*)::int from public.salas_aula_posts where id='30000000-0000-0000-0000-0000000000b1'),1,'professora vê a publicação');
select is((select count(*)::int from storage.objects where bucket_id='sala-aula' and name='10000000-0000-0000-0000-0000000000b1/00000000-0000-0000-0000-0000000000b2/20000000-0000-0000-0000-0000000000b1'),1,'professora acessa o arquivo');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000b3',true);
select is((select count(*)::int from public.salas_aula_posts where id='30000000-0000-0000-0000-0000000000b1'),0,'quem está fora não vê o post');
select is((select count(*)::int from storage.objects where bucket_id='sala-aula' and name='10000000-0000-0000-0000-0000000000b1/00000000-0000-0000-0000-0000000000b2/20000000-0000-0000-0000-0000000000b1'),0,'quem está fora não acessa o arquivo');
select throws_ok($$ insert into public.salas_aula_posts (sala_id,autor,texto,tipo) values ('10000000-0000-0000-0000-0000000000b1',auth.uid(),'Oi','recado') $$,'42501',null,'quem está fora não publica');
select * from finish();
rollback;

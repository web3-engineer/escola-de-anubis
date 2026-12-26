begin;
create extension if not exists pgtap with schema extensions;
select plan(10);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'prof-aula@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000a2', 'aluno-aula@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000a3', 'fora-aula@t.dev', '{}');
update public.profiles set rito_etapa='completo' where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000a3');
update public.profiles set papel='admin' where id='00000000-0000-0000-0000-0000000000a3';
insert into public.salas_aula (id, nome) values ('10000000-0000-0000-0000-0000000000a1', 'Turma de teste');
insert into public.salas_aula_membros (sala_id,user_id,papel) values
  ('10000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a1','professor'),
  ('10000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2','aluno');
insert into public.salas_aula_transmissoes (professor,sala_id) values ('00000000-0000-0000-0000-0000000000a1','10000000-0000-0000-0000-0000000000a1');
insert into public.lives (id,dono,titulo,gravar) values ('20000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a1','Teste',true);
select is((select sala_aula_id from public.lives where id='20000000-0000-0000-0000-0000000000a1'), '10000000-0000-0000-0000-0000000000a1'::uuid, 'a turma é atribuída no servidor');
select is((select gravar from public.lives where id='20000000-0000-0000-0000-0000000000a1'), false, 'a aula privada não é gravada');
update public.lives set estado='ao_vivo', comecou_em=now() where id='20000000-0000-0000-0000-0000000000a1';
insert into public.live_comentarios (live_id,autor,texto) values ('20000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a1','Olá');
select is((select count(*)::int from public.notificacoes where user_id='00000000-0000-0000-0000-0000000000a2' and href='/live/20000000-0000-0000-0000-0000000000a1'), 1, 'aluno recebe aviso');
select is((select count(*)::int from public.notificacoes where user_id='00000000-0000-0000-0000-0000000000a3' and href='/live/20000000-0000-0000-0000-0000000000a1'), 0, 'administrador de fora não recebe aviso');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',true);
select is((select count(*)::int from public.lives where id='20000000-0000-0000-0000-0000000000a1'),1,'professora vê a live');
select is((select count(*)::int from public.salas_aula_membros where sala_id='10000000-0000-0000-0000-0000000000a1'),2,'professora vê a turma');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a2',true);
select is((select count(*)::int from public.lives where id='20000000-0000-0000-0000-0000000000a1'),1,'aluno vê a live');
select is((select count(*)::int from public.live_comentarios where live_id='20000000-0000-0000-0000-0000000000a1'),1,'aluno vê comentários');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a3',true);
select is((select count(*)::int from public.lives where id='20000000-0000-0000-0000-0000000000a1'),0,'administrador de fora não vê a live');
select is((select count(*)::int from public.live_comentarios where live_id='20000000-0000-0000-0000-0000000000a1'),0,'administrador de fora não vê comentários');
select * from finish();
rollback;

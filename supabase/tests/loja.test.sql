begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

-- M é membro; A é administrador; E é membro suspenso
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'm@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000a2', 'adm@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000a3', 'e@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000a4', 'adm-suspenso@t.dev', '{}');
update public.profiles set rito_etapa = 'completo' where id in ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-0000000000a4');
update public.profiles set papel = 'admin' where id in ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000a4');
update public.profiles set suspenso = true where id = '00000000-0000-0000-0000-0000000000a4';
update public.profiles set suspenso = true where id = '00000000-0000-0000-0000-0000000000a3';

select is((select count(*)::int from public.loja_produtos), 100, 'os 100 produtos da lista antiga foram importados');
select is((select count(*)::int from public.loja_produtos where publicado), 79, 'os 79 com foto entram publicados');

-- ───────── Como membro ─────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from public.loja_produtos), 79, 'membro vê só os publicados');
select throws_ok($$ insert into public.loja_produtos (nome, categoria, link) values ('X', 'Y', 'https://exemplo.com') $$, '42501', null, 'membro não cria produto');
select is_empty($$ update public.loja_produtos set nome = 'mudado' returning id $$, 'membro não altera produto');
select is_empty($$ delete from public.loja_produtos returning id $$, 'membro não apaga produto');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('loja', 'produtos/x.webp') $$, '42501', null, 'membro não envia foto da loja');

-- ───────── Como suspenso ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select is((select count(*)::int from public.loja_produtos), 0, 'suspenso não vê a loja');

-- ───────── Como administrador suspenso ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}';
select throws_ok($$ insert into public.loja_produtos (nome, categoria, link) values ('X', 'Y', 'https://exemplo.com') $$, '42501', null, 'admin suspenso não cria produto');

-- ───────── Como administrador ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select is((select count(*)::int from public.loja_produtos), 100, 'admin vê também os rascunhos');
select lives_ok($$ insert into public.loja_produtos (id, nome, categoria, link, imagens, publicado) values ('40000000-0000-0000-0000-000000000001', 'Novo', 'Velas', 'https://loja.exemplo.com/p/1', array['https://cdn.exemplo.com/a.webp'], true) $$, 'admin cria produto');
select throws_ok($$ insert into public.loja_produtos (nome, categoria, link) values ('Sem https', 'Velas', 'http://loja.exemplo.com') $$, '23514', null, 'link precisa ser https');
select throws_ok($$ insert into public.loja_produtos (nome, categoria, link, imagens) values ('Foto ruim', 'Velas', 'https://loja.exemplo.com', array['javascript:alert(1)']) $$, '23514', null, 'foto precisa ser endereço https');
select throws_ok($$ insert into public.loja_produtos (nome, categoria, link, imagens) values ('Foto http', 'Velas', 'https://loja.exemplo.com', array['http://cdn.exemplo.com/a.webp']) $$, '23514', null, 'foto de fora em http é recusada');
select lives_ok($$ insert into public.loja_produtos (nome, categoria, link, imagens) values ('Foto local', 'Velas', 'https://loja.exemplo.com', array['http://127.0.0.1:54321/storage/v1/object/public/loja/produtos/a.png']) $$, 'foto do armazenamento local em http é aceita');
select throws_ok($$ insert into public.loja_produtos (nome, categoria, link, publicado) values ('Sem foto', 'Velas', 'https://loja.exemplo.com', true) $$, '23514', null, 'produto sem foto não pode ser publicado');
select isnt_empty($$ update public.loja_produtos set publicado = false where id = '40000000-0000-0000-0000-000000000001' returning id $$, 'admin altera produto');
select isnt_empty($$ delete from public.loja_produtos where id = '40000000-0000-0000-0000-000000000001' returning id $$, 'admin apaga produto');

select * from finish();
rollback;

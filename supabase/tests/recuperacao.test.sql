begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- M é membro; A é administrador; S é administrador suspenso
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000b1', 'm@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000b2', 'adm@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000b3', 'adm-suspenso@t.dev', '{}');
update public.profiles set rito_etapa = 'completo' where id in ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000b3');
update public.profiles set papel = 'admin' where id in ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000b3');
update public.profiles set suspenso = true where id = '00000000-0000-0000-0000-0000000000b3';

insert into public.recuperacao_frases (user_id, frase_hash) values ('00000000-0000-0000-0000-0000000000b1', 'hash-de-teste');
insert into public.recuperacao_pedidos (id, codinome, contato, mensagem) values ('50000000-0000-0000-0000-000000000001', 'sombra', 'sombra@exemplo.com', 'perdi a senha');

-- ───────── Como membro ─────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select throws_ok($$ select * from public.recuperacao_frases $$, '42501', null, 'membro não lê as frases');
select throws_ok($$ select * from public.recuperacao_tentativas $$, '42501', null, 'membro não lê as tentativas');
select is_empty($$ select id from public.recuperacao_pedidos $$, 'membro não lê pedidos');
select throws_ok($$ insert into public.recuperacao_pedidos (contato) values ('x@y.com') $$, '42501', null, 'membro não insere pedido');
select throws_ok($$ select public.recuperacao_registrar('ip1', 'frase') $$, '42501', null, 'membro não executa recuperacao_registrar');

-- ───────── Como administrador suspenso ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b3","role":"authenticated"}';
select is_empty($$ select id from public.recuperacao_pedidos $$, 'admin suspenso não lê pedidos');
select is_empty($$ update public.recuperacao_pedidos set resolvido_em = now() returning id $$, 'admin suspenso não resolve pedidos');

-- ───────── Como administrador ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select isnt_empty($$ select id from public.recuperacao_pedidos $$, 'admin lê pedidos');
select isnt_empty($$ update public.recuperacao_pedidos set resolvido_em = now(), resolvido_por = '00000000-0000-0000-0000-0000000000b2', contato = null, mensagem = null where id = '50000000-0000-0000-0000-000000000001' returning id $$, 'admin resolve pedido');
select throws_ok($$ insert into public.recuperacao_pedidos (contato) values ('x@y.com') $$, '42501', null, 'nem admin insere pedido pelo cliente');

-- ───────── Limite de tentativas (service_role) ─────────
reset role;
set local role service_role;
select is((select array_agg(public.recuperacao_registrar('ip1', 'frase')) from generate_series(1, 5)), array[true, true, true, true, true], 'frase: 5 tentativas por IP passam');
select is(public.recuperacao_registrar('ip1', 'frase'), false, 'frase: a 6ª do mesmo IP é recusada');
select is(public.recuperacao_registrar('ip2', 'frase'), true, 'frase: outro IP passa');
select is((select array_agg(public.recuperacao_registrar('ip1', 'pedido')) from generate_series(1, 3)), array[true, true, true], 'pedido: 3 por IP passam');
select is(public.recuperacao_registrar('ip1', 'pedido'), false, 'pedido: o 4º do mesmo IP é recusado');
select throws_ok($$ select public.recuperacao_registrar('ip1', 'outro') $$, null, null, 'tipo desconhecido dá erro');

reset role;
insert into public.recuperacao_tentativas (chave, tipo, criada_em) values ('velha', 'frase', now() - interval '2 days');
set local role service_role;
select public.recuperacao_registrar('ip3', 'frase');
reset role;
select is((select count(*)::int from public.recuperacao_tentativas where chave = 'velha'), 0, 'tentativa com mais de 1 dia é apagada na checagem');

-- teto global: 1.000 por hora (já há 7 de frase na última hora)
insert into public.recuperacao_tentativas (chave, tipo) select 'lote' || g, 'frase' from generate_series(1, 993) g;
set local role service_role;
select is(public.recuperacao_registrar('ip-novo', 'frase'), false, 'frase: teto global de 1.000 por hora');
reset role;

-- ───────── Restrições e tipos de aviso ─────────
select throws_ok($$ insert into public.recuperacao_pedidos (contato, mensagem) values (null, 'sem contato') $$, '23514', null, 'pedido aberto exige contato');
select lives_ok($$ insert into public.notificacoes (user_id, tipo, titulo, corpo, dia) values ('00000000-0000-0000-0000-0000000000b1', 'conta', 't', 'c', current_date) $$, 'avisos aceitam o tipo conta');
select lives_ok($$ insert into public.notificacoes (user_id, tipo, titulo, corpo, dia) values ('00000000-0000-0000-0000-0000000000b2', 'recuperacao', 't', 'c', current_date) $$, 'avisos aceitam o tipo recuperacao');

select * from finish();
rollback;

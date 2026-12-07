begin;
create extension if not exists pgtap with schema extensions;
select plan(37);

-- A e B completos, D rito incompleto, E completo e suspenso, F admin, G conta nova (etapa convite), H conta nova
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000e', 'e@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000f', 'f@t.dev', '{}'),
  ('00000000-0000-0000-0000-000000000010', 'g@t.dev', '{}'),
  ('00000000-0000-0000-0000-000000000011', 'h@t.dev', '{}');
update public.profiles set rito_etapa = 'completo'
  where id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b',
               '00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-00000000000f');
update public.profiles set suspenso = true where id = '00000000-0000-0000-0000-00000000000e';
update public.profiles set papel = 'admin' where id = '00000000-0000-0000-0000-00000000000f';

-- Início do ano corrente em São Paulo, como timestamptz
create function public._inicio_ano() returns timestamptz language sql as $$
  select date_trunc('year', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'
$$;

-- Convites semeados como dono do banco
insert into public.invites (codigo, criado_por, usado_por, usado_em, expira_em, revogado, criado_em) values
  -- de A, neste ano: usado (gasta), cancelado sem uso (não gasta), expirado sem uso (não gasta)
  ('ANUBIS-USADO0000001', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b', now(), now() + interval '5 days', false, now()),
  ('ANUBIS-CANCEL000001', '00000000-0000-0000-0000-00000000000a', null, null, now() + interval '5 days', true, now()),
  ('ANUBIS-EXPIRA000001', '00000000-0000-0000-0000-00000000000a', null, null, now() - interval '1 day', false, now()),
  -- de A, usado, criado às 23h do último dia do ano passado em São Paulo (conta para o ano passado)
  ('ANUBIS-ANOPASSADO01', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000e', now(), now() + interval '5 days', false, public._inicio_ano() - interval '1 hour'),
  -- de B, esperando uso
  ('ANUBIS-DEB000000001', '00000000-0000-0000-0000-00000000000b', null, null, now() + interval '5 days', false, now()),
  -- de E (suspenso) e do admin, esperando uso
  ('ANUBIS-DEE000000001', '00000000-0000-0000-0000-00000000000e', null, null, now() + interval '5 days', false, now()),
  ('ANUBIS-DEF000000001', '00000000-0000-0000-0000-00000000000f', null, null, now() + interval '5 days', false, now()),
  ('ANUBIS-DEF000000002', '00000000-0000-0000-0000-00000000000f', null, null, now() + interval '5 days', false, now());

-- ───────── Como A ─────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select is(public.convites_restantes(), 11, 'só o convite usado deste ano gasta saldo');

create temp table novo1 as select public.convite_criar('  Ana  ') as codigo;
select matches((select codigo from novo1), '^ANUBIS-[A-HJ-NP-Z2-9]{12}$', 'o código segue o formato');
create temp table novo2 as select public.convite_criar('') as codigo;
select is(public.convites_restantes(), 9, 'cada convite criado gasta um');
select is(public.convite_cancelar((select codigo from novo2)), true, 'cancela o próprio convite não usado');
select is(public.convites_restantes(), 10, 'o cancelado devolve o saldo');
select is(public.convite_cancelar((select codigo from novo2)), false, 'cancelar de novo não faz nada');
select is(public.convite_cancelar('ANUBIS-USADO0000001'), false, 'não cancela convite usado');
select is(public.convite_cancelar('ANUBIS-DEB000000001'), false, 'não cancela convite de outro membro');

select is(
  (select array_agg(estado order by codigo) from public.meus_convites() where codigo like 'ANUBIS-%0001' or codigo = 'ANUBIS-ANOPASSADO01'),
  array['usado', 'cancelado', 'expirado', 'usado']::text[],
  'meus_convites dá os estados dos convites semeados');
select is((select estado from public.meus_convites() where codigo = (select codigo from novo1)), 'esperando', 'o novo espera uso');
select is((select estado from public.meus_convites() where codigo = (select codigo from novo2)), 'cancelado', 'o cancelado aparece cancelado');
select is((select count(*)::int from public.meus_convites()), 6, 'meus_convites só traz os convites de A');
select is(
  pg_get_function_result('public.meus_convites()'::regprocedure),
  'TABLE(codigo text, nota text, estado text, expira_em timestamp with time zone, usado_em timestamp with time zone, criado_em timestamp with time zone)',
  'meus_convites não entrega quem usou');

select is((select count(*)::int from public.invites), 0, 'membro não lê a tabela de convites');
select throws_ok($$ insert into public.invites (codigo, criado_por) values ('ANUBIS-FORJADO00001', '00000000-0000-0000-0000-00000000000a') $$,
  '42501', null, 'membro não insere convite direto');

-- gasta o resto do saldo: 10 restantes
select public.convite_criar(null) from generate_series(1, 10);
select is(public.convites_restantes(), 0, 'gastou os 12 do ano');
select throws_ok($$ select public.convite_criar(null) $$, 'P0001', 'convite_sem_saldo', 'o 13º convite é recusado');

reset role;

-- conferências como dono: nota, criador, validade
select is((select nota from public.invites where codigo = (select codigo from novo1)), 'Ana', 'a nota é guardada sem espaços nas pontas');
select is((select nota from public.invites where codigo = (select codigo from novo2)), null, 'nota vazia vira nula');
select is((select criado_por from public.invites where codigo = (select codigo from novo1)), '00000000-0000-0000-0000-00000000000a'::uuid, 'o criador é A');
select ok((select expira_em between now() + interval '13 days 23 hours' and now() + interval '14 days 1 hour' from public.invites where codigo = (select codigo from novo1)),
  'o convite vale 14 dias');

-- ───────── Quem não pode convidar ─────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}';
select throws_ok($$ select public.convite_criar(null) $$, '42501', 'convite_nao_autorizado', 'rito incompleto não convida');
select is(public.convites_restantes(), 12, 'convites_restantes não depende de poder convidar');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000e","role":"authenticated"}';
select throws_ok($$ select public.convite_criar(null) $$, '42501', 'convite_nao_autorizado', 'suspenso não convida');

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$ select public.convite_criar(null) $$, '42501', null, 'anônimo não convida');
select throws_ok($$ select public.convites_restantes() $$, '42501', null, 'anônimo não consulta saldo');
select throws_ok($$ select * from public.meus_convites() $$, '42501', null, 'anônimo não lista convites');
select throws_ok($$ select public.convite_cancelar('ANUBIS-DEB000000001') $$, '42501', null, 'anônimo não cancela');

-- ───────── Convites de quem foi suspenso ─────────
select is(public.convite_valido('ANUBIS-DEE000000001'), false, 'convite de suspenso não é válido');
select is(public.convite_valido('ANUBIS-DEF000000001'), true, 'convite do admin continua válido');
select is(public.convite_valido('ANUBIS-DEB000000001'), true, 'convite de membro ativo é válido');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000010","role":"authenticated"}';
select is(public.usar_convite('ANUBIS-DEE000000001'), false, 'usar_convite recusa convite de suspenso');
select is(public.usar_convite('ANUBIS-DEB000000001'), true, 'usar_convite aceita convite de membro ativo');

reset role;
set local role service_role;
select is(public.entregar_convite('ANUBIS-DEE000000001', '00000000-0000-0000-0000-000000000011'), false, 'entregar_convite recusa convite de suspenso');
select is(public.entregar_convite('ANUBIS-DEF000000002', '00000000-0000-0000-0000-000000000011'), true, 'entregar_convite aceita convite do admin');
reset role;
select is((select rito_etapa from public.profiles where id = '00000000-0000-0000-0000-000000000011'), 'nascimento', 'quem recebeu o convite segue o rito');
select is((select usado_por from public.invites where codigo = 'ANUBIS-DEE000000001'), null, 'o convite do suspenso ficou sem uso');

select * from finish();
rollback;

begin;
create extension if not exists pgtap with schema extensions;
select plan(8);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', 'ca@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000c2', 'cb@t.dev', '{}');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select lives_ok($$ insert into public.cuidados_feitos (user_id, dia, cuidado) values (auth.uid(), (now() at time zone 'utc')::date, 'agua') $$, 'marca o próprio cuidado de hoje');
select throws_ok($$ insert into public.cuidados_feitos (user_id, dia, cuidado) values (auth.uid(), (now() at time zone 'utc')::date - 5, 'agua') $$, '42501', null, 'não marca dia antigo');
select throws_ok($$ insert into public.cuidados_feitos (user_id, dia, cuidado) values (auth.uid(), (now() at time zone 'utc')::date + 5, 'agua') $$, '42501', null, 'não marca o futuro');
select throws_ok($$ insert into public.cuidados_feitos (user_id, dia, cuidado) values ('00000000-0000-0000-0000-0000000000c2', (now() at time zone 'utc')::date, 'agua') $$, '42501', null, 'não marca por outra pessoa');
select throws_ok($$ insert into public.cuidados_feitos (user_id, dia, cuidado) values (auth.uid(), (now() at time zone 'utc')::date, 'Texto livre!') $$, '23514', null, 'só aceita o nome curto do cuidado');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
select is((select count(*)::int from public.cuidados_feitos), 0, 'ninguém vê os cuidados de outra pessoa');
delete from public.cuidados_feitos;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is((select count(*)::int from public.cuidados_feitos), 1, 'nem apaga');
set local role anon;
select throws_ok($$ select * from public.cuidados_feitos $$, '42501', null, 'visitante não lê');
select * from finish();
rollback;

begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

-- Usuários: A (dono), B (outro membro), Admin
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000ad', 'adm@t.dev', '{}');
update public.profiles set rito_etapa = 'completo';
update public.profiles set papel = 'admin' where id = '00000000-0000-0000-0000-0000000000ad';

-- Página de B semeada como dono do banco
insert into public.caderno_paginas (id, user_id, texto) values
  ('40000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'segredo de B');

-- ───────── Como A ─────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select lives_ok(
  $$ insert into public.caderno_paginas (id, user_id, texto, contexto) values ('40000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'sonho das 3h', '{"tipo":"verbete","slug":"golden-dawn"}') $$,
  'A escreve uma página própria'
);
select is((select count(*)::int from public.caderno_paginas), 1, 'A só enxerga as próprias páginas');
select is((select texto from public.caderno_paginas), 'sonho das 3h', 'a página que A vê é a dela');
select throws_ok(
  $$ insert into public.caderno_paginas (user_id, texto) values ('00000000-0000-0000-0000-00000000000b', 'forjada') $$,
  '42501', null, 'A não escreve no caderno de B'
);
select is_empty($$ update public.caderno_paginas set texto = 'x' where id = '40000000-0000-0000-0000-00000000000b' returning id $$, 'A não altera página de B');
select is_empty($$ delete from public.caderno_paginas where id = '40000000-0000-0000-0000-00000000000b' returning id $$, 'A não arranca página de B');
select throws_ok(
  $$ update public.caderno_paginas set contexto = '{}' where id = '40000000-0000-0000-0000-00000000000a' $$,
  '42501', null, 'contexto não muda depois de criado'
);
select throws_ok(
  $$ update public.caderno_paginas set user_id = '00000000-0000-0000-0000-00000000000b' where id = '40000000-0000-0000-0000-00000000000a' $$,
  '42501', null, 'dono não muda'
);
select throws_ok(
  $$ update public.caderno_paginas set texto = repeat('a', 20001) where id = '40000000-0000-0000-0000-00000000000a' $$,
  '23514', null, 'texto acima de 20000 caracteres é recusado'
);
select lives_ok(
  $$ update public.caderno_paginas set texto = '' where id = '40000000-0000-0000-0000-00000000000a' $$,
  'página pode ficar vazia enquanto aberta'
);

-- ───────── Como admin ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}';
select is((select count(*)::int from public.caderno_paginas), 0, 'nem o admin lê o caderno dos outros');

-- ───────── Como anônimo ─────────
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$ select count(*) from public.caderno_paginas $$, '42501', null, 'anônimo não lê nada');

-- ───────── Como dono do banco ─────────
reset role;
update public.caderno_paginas set atualizado_em = '2000-01-01' where id = '40000000-0000-0000-0000-00000000000a';
update public.caderno_paginas set texto = 'de novo' where id = '40000000-0000-0000-0000-00000000000a';
select ok((select atualizado_em from public.caderno_paginas where id = '40000000-0000-0000-0000-00000000000a') > '2000-01-02', 'atualizado_em acompanha cada gravação');
select is((select texto from public.caderno_paginas where id = '40000000-0000-0000-0000-00000000000b'), 'segredo de B', 'a página de B continua intacta');
select is((select count(*)::int from public.caderno_paginas where user_id = '00000000-0000-0000-0000-00000000000a'), 1, 'A tem uma página');
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is((select count(*)::int from public.caderno_paginas where user_id = '00000000-0000-0000-0000-00000000000a'), 0, 'apagar a conta remove o caderno');

select * from finish();
rollback;

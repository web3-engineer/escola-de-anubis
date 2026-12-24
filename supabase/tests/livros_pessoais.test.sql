begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000ad', 'adm@t.dev', '{}');
update public.profiles set rito_etapa = 'completo';
update public.profiles set papel = 'admin' where id = '00000000-0000-0000-0000-0000000000ad';

insert into public.livros_pessoais (id, user_id, titulo, origem, origem_id, sumario) values
  ('50000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'Livro de A', 'arquivo', null, '["Início"]'),
  ('50000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'Livro de B', 'acervo', '14209', '["Início"]');
select throws_ok($$ insert into public.livros_pessoais (user_id, titulo, origem, origem_id, sumario) values ('00000000-0000-0000-0000-00000000000b', 'De novo', 'acervo', '14209', '[]') $$, '23505', null, 'o mesmo livro do acervo entra uma vez só');
select throws_ok($$ insert into public.livros_pessoais (user_id, titulo, origem, sumario) values ('00000000-0000-0000-0000-00000000000b', 'Sem número', 'acervo', '[]') $$, '23514', null, 'livro do acervo leva o número dele');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is((select array_agg(titulo) from public.livros_pessoais), array['Livro de A'], 'A só enxerga os próprios livros');
select throws_ok($$ insert into public.livros_pessoais (user_id, titulo, origem, sumario) values ('00000000-0000-0000-0000-00000000000a', 'Direto', 'arquivo', '[]') $$, '42501', null, 'ninguém insere sem passar pelo servidor');
select lives_ok($$ update public.livros_pessoais set titulo = 'Novo nome', autor = 'Eu' where id = '50000000-0000-0000-0000-00000000000a' $$, 'A renomeia o próprio livro');
select throws_ok($$ update public.livros_pessoais set user_id = '00000000-0000-0000-0000-00000000000b' where id = '50000000-0000-0000-0000-00000000000a' $$, '42501', null, 'dono não muda');
select throws_ok($$ update public.livros_pessoais set titulo = '  ' where id = '50000000-0000-0000-0000-00000000000a' $$, '23514', null, 'livro sem título não existe');
select is_empty($$ update public.livros_pessoais set titulo = 'x' where id = '50000000-0000-0000-0000-00000000000b' returning id $$, 'A não renomeia livro de B');
select is_empty($$ delete from public.livros_pessoais where id = '50000000-0000-0000-0000-00000000000b' returning id $$, 'A não tira livro de B');
select isnt_empty($$ delete from public.livros_pessoais where id = '50000000-0000-0000-0000-00000000000a' returning id $$, 'A tira o próprio livro');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}';
select is_empty($$ select 1 from public.livros_pessoais $$, 'nem o admin vê os livros dos outros');
set local role anon;
select throws_ok($$ select 1 from public.livros_pessoais $$, '42501', null, 'visitante não lê nada');
select * from finish();
rollback;

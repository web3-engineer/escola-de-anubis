begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@t.dev', '{}'),
  ('00000000-0000-0000-0000-0000000000ad', 'adm@t.dev', '{}');
update public.profiles set rito_etapa = 'completo' where id <> '00000000-0000-0000-0000-00000000000c';
update public.profiles set papel = 'admin' where id = '00000000-0000-0000-0000-0000000000ad';

insert into public.livros_pessoais (id, user_id, titulo, origem, origem_id, sumario, estante) values
  ('50000000-0000-0000-0000-00000000000e', null, 'Livro da Escola', 'acervo', '14209', '["Início"]', 'hermetismo'),
  ('50000000-0000-0000-0000-0000000000ad', '00000000-0000-0000-0000-0000000000ad', 'Livro do admin', 'arquivo', null, '["Início"]', null);
select throws_ok($$ insert into public.livros_pessoais (titulo, origem, sumario) values ('Sem estante', 'arquivo', '[]') $$, '23514', null, 'livro da Escola tem estante');
select throws_ok($$ insert into public.livros_pessoais (user_id, titulo, origem, sumario, estante) values ('00000000-0000-0000-0000-00000000000a', 'Com estante', 'arquivo', '[]', 'magia') $$, '23514', null, 'livro pessoal não tem estante da Escola');
select throws_ok($$ insert into public.livros_pessoais (titulo, origem, origem_id, sumario, estante) values ('De novo', 'acervo', '14209', '[]', 'magia') $$, '23505', null, 'o mesmo livro do acervo entra uma vez só');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is((select array_agg(titulo) from public.livros_pessoais), array['Livro da Escola'], 'o membro lê o da Escola, e não o que é só do admin');
select is_empty($$ update public.livros_pessoais set titulo = 'x' returning id $$, 'o membro não renomeia');
select is_empty($$ delete from public.livros_pessoais returning id $$, 'o membro não tira');
select throws_ok($$ insert into public.livros_pessoais (titulo, origem, sumario, estante) values ('Direto', 'arquivo', '[]', 'magia') $$, '42501', null, 'ninguém insere sem passar pelo servidor');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select is_empty($$ select 1 from public.livros_pessoais $$, 'quem não entrou na Escola não lê');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}';
select isnt_empty($$ update public.livros_pessoais set titulo = 'Outro nome', estante = 'magia' where user_id is null returning id $$, 'o admin acerta o nome e a estante');
select throws_ok($$ update public.livros_pessoais set user_id = null where id = '50000000-0000-0000-0000-0000000000ad' $$, '42501', null, 'dar o livro à Escola passa pelo servidor');
select isnt_empty($$ delete from public.livros_pessoais where user_id is null returning id $$, 'o admin tira');
set local role anon;
select throws_ok($$ select 1 from public.livros_pessoais $$, '42501', null, 'visitante não lê nada');
select * from finish();
rollback;

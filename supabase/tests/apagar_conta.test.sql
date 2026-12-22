begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-4000-8000-0000000000aa', 'apagar@t.dev', '{}');
insert into public.comunicados_admin (id, autor, titulo, corpo) values ('00000000-0000-4000-8000-0000000000bb', '00000000-0000-4000-8000-0000000000aa', 't', 'c');

select lives_ok($$delete from auth.users where id = '00000000-0000-4000-8000-0000000000aa'$$, 'quem enviou comunicado consegue apagar a conta');
select is((select count(*)::int from public.profiles where id = '00000000-0000-4000-8000-0000000000aa'), 0, 'o perfil sai junto');
select ok((select autor is null from public.comunicados_admin where id = '00000000-0000-4000-8000-0000000000bb'), 'o comunicado fica, sem autor');

select * from finish();
rollback;

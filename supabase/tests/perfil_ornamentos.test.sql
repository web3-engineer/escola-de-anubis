begin;
create extension if not exists pgtap with schema extensions;
select plan(6);
insert into auth.users (id,email,raw_user_meta_data) values
 ('bfd9a159-0a1c-4192-bbaa-5137e421acda','cristine-ornamento@t.dev','{}'),
 ('00000000-0000-0000-0000-0000000000d1','anubis-ornamento@t.dev','{}'),
 ('00000000-0000-0000-0000-0000000000d2','nefertite-ornamento@t.dev','{}'),
 ('00000000-0000-0000-0000-0000000000d3','outro-admin-ornamento@t.dev','{}')
on conflict (id) do nothing;
update public.profiles set voz=false where voz;
update public.profiles set nefertite=false where nefertite;
update public.profiles set rito_etapa='completo',suspenso=false where id in ('bfd9a159-0a1c-4192-bbaa-5137e421acda','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000d2','00000000-0000-0000-0000-0000000000d3');
update public.profiles set voz=true where id='00000000-0000-0000-0000-0000000000d1';
update public.profiles set nefertite=true where id='00000000-0000-0000-0000-0000000000d2';
update public.profiles set papel='admin' where id='00000000-0000-0000-0000-0000000000d3';
select set_config('request.jwt.claim.sub','bfd9a159-0a1c-4192-bbaa-5137e421acda',true);
set local role authenticated;
select ok(public.perfil_ornamentado('bfd9a159-0a1c-4192-bbaa-5137e421acda'),'Cristine recebe ornamentos');
select ok(public.perfil_ornamentado('00000000-0000-0000-0000-0000000000d1'),'Anúbis recebe ornamentos');
select ok(public.perfil_ornamentado('00000000-0000-0000-0000-0000000000d2'),'Nefertite recebe ornamentos');
select ok(not public.perfil_ornamentado('00000000-0000-0000-0000-0000000000d3'),'outro administrador não recebe ornamentos');
select ok(not public.perfil_ornamentado('00000000-0000-0000-0000-000000000000'),'perfil inexistente não recebe ornamentos');
reset role;
update public.profiles set suspenso=true where id='00000000-0000-0000-0000-0000000000d1';
set local role authenticated;
select ok(not public.perfil_ornamentado('00000000-0000-0000-0000-0000000000d1'),'conta suspensa não recebe ornamentos');
select * from finish();
rollback;

begin;
create extension if not exists pgtap with schema extensions;
select plan(50);

-- Começa sem dados do programa, mesmo num banco local já usado (o rollback do fim devolve tudo).
truncate public.afiliados, public.afiliados_periodos cascade;
delete from public.config where chave like 'afiliados\_%';

-- A e B completos, D rito incompleto, E completo e suspenso, F admin
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000e', 'e@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000f', 'f@t.dev', '{}');
update public.profiles set rito_etapa = 'completo'
  where id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b',
               '00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-00000000000f');
update public.profiles set rito_etapa = 'nascimento' where id = '00000000-0000-0000-0000-00000000000d';
update public.profiles set suspenso = true where id = '00000000-0000-0000-0000-00000000000e';
update public.profiles set papel = 'admin' where id = '00000000-0000-0000-0000-00000000000f';

insert into public.loja_produtos (id, nome, categoria, link, imagens, publicado) values
  ('00000000-0000-0000-0000-0000000000c1'::uuid, 'Incenso', 'Rituais', 'https://s.shopee.com.br/abc', array['https://down-br.img.susercontent.com/file/x.jpg'], true),
  ('00000000-0000-0000-0000-0000000000c2'::uuid, 'Rascunho', 'Rituais', 'https://s.shopee.com.br/def', '{}', false);

-- ───────── CPF ─────────
select ok(public.cpf_valido('52998224725'), 'CPF válido');
select ok(not public.cpf_valido('11111111111'), 'todos iguais não vale');
select ok(not public.cpf_valido('52998224726'), 'dígito errado não vale');

-- ───────── Programa fechado ─────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select throws_ok($$ select public.afiliado_entrar('Ana Maria Souza', '52998224725', 'email', 'ana@exemplo.com', 1) $$,
  'P0001', 'afiliados_fechado', 'com o programa fechado ninguém entra');
select is((select aberto from public.afiliados_estado()), false, 'o estado mostra fechado');

reset role;
insert into public.afiliados_periodos (tipo, inicio) values ('abertura', now() - interval '30 days');

-- ───────── Entrada ─────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
create temp table cod_a as select public.afiliado_entrar('Ana Maria Souza', '52998224725', 'email', 'ana@exemplo.com', 1) as codigo;
select matches((select codigo from cod_a), '^[A-HJ-NP-Z2-9]{8}$', 'o código segue o formato');
select is((select ativo from public.meu_afiliado()), true, 'A está participando');
select is((select termos_versao from public.meu_afiliado()), 1, 'A aceitou a versão 1 dos Termos');
select is((select aberto from public.afiliados_estado()), true, 'o estado mostra aberto');
select is((select porcentagem from public.afiliados_estado()), 50, 'porcentagem padrão 50');
select is((select minimo_centavos from public.afiliados_estado()), 5000, 'mínimo padrão R$ 50');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}';
select throws_ok($$ select public.afiliado_entrar('Davi Lima Costa', '11144477735', 'email', 'd@exemplo.com', 1) $$,
  '42501', 'afiliado_nao_autorizado', 'quem não completou o rito não entra');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000e","role":"authenticated"}';
select throws_ok($$ select public.afiliado_entrar('Eva Lima Costa', '11144477735', 'email', 'e@exemplo.com', 1) $$,
  '42501', 'afiliado_nao_autorizado', 'quem está suspenso não entra');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select throws_ok($$ select public.afiliado_entrar('Bruno Alves Reis', '52998224725', 'email', 'b@exemplo.com', 1) $$,
  '23505', 'afiliado_cpf_em_uso', 'o CPF de outro afiliado é recusado');
select throws_ok($$ select public.afiliado_entrar('Bruno Alves Reis', '12345678900', 'email', 'b@exemplo.com', 1) $$,
  '22023', 'afiliado_dados_invalidos', 'CPF inválido é recusado');
select throws_ok($$ select public.afiliado_entrar('Bruno Alves Reis', '11144477735', 'boleto', 'b@exemplo.com', 1) $$,
  '22023', 'afiliado_dados_invalidos', 'tipo de Pix desconhecido é recusado');
select throws_ok($$ select public.afiliado_entrar('Bruno Alves Reis', '11144477735', 'telefone', '98765-4321', 1) $$,
  '22023', 'afiliado_dados_invalidos', 'chave Pix fora do formato é recusada');
select lives_ok($$ select public.afiliado_entrar('Bruno Alves Reis', '11144477735', 'telefone', '+5511987654321', 1) $$,
  'B entra com os próprios dados');

-- ───────── Quem lê o quê ─────────
select is((select count(*)::int from public.afiliados), 1, 'B só vê o próprio cadastro');
select throws_ok($$ update public.afiliados set pix_chave = 'x' $$, '42501', null, 'B não altera o cadastro direto');
select throws_ok($$ insert into public.afiliados_links (afiliado_id, ref) select id, 'ZZZZZZZZ' from public.afiliados $$,
  '42501', null, 'B não cria link direto');
select throws_ok($$ select count(*) from public.afiliados_cliques $$, '42501', null, 'B não lê cliques direto');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000f","role":"authenticated"}';
select is((select count(*)::int from public.afiliados), 2, 'o admin vê os dois cadastros');

-- ───────── Links ─────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
create temp table link_a as select * from public.afiliado_link('00000000-0000-0000-0000-0000000000c1'::uuid);
select matches((select ref from link_a), '^[A-HJ-NP-Z2-9]{8}$', 'o ref segue o formato');
select is((select codigo from link_a), (select codigo from cod_a), 'o link traz o código de A');
select is((select link_curto from link_a), null, 'o link curto ainda não existe');
select is((select ref from public.afiliado_link('00000000-0000-0000-0000-0000000000c1'::uuid)), (select ref from link_a),
  'pedir de novo devolve o mesmo ref');
select throws_ok($$ select * from public.afiliado_link('00000000-0000-0000-0000-0000000000c2'::uuid) $$,
  'P0001', 'afiliado_link_recusado', 'produto não publicado não tem link');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select public.afiliado_link_salvar((select ref from link_a), 'https://s.shopee.com.br/deB');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is((select l.link_curto from public.afiliados_links l where l.ref = (select ref from link_a)), null,
  'B não grava no link de A');
select public.afiliado_link_salvar((select ref from link_a), 'https://s.shopee.com.br/deA');
select public.afiliado_link_salvar((select ref from link_a), 'https://s.shopee.com.br/outro');
select is((select l.link_curto from public.afiliados_links l where l.ref = (select ref from link_a)), 'https://s.shopee.com.br/deA',
  'A grava uma vez e a segunda não troca');

-- ───────── Suspensão ─────────
reset role;
update public.profiles set suspenso = true where id = '00000000-0000-0000-0000-00000000000a';
select is((select count(*)::int from public.afiliados_periodos p join public.afiliados a on a.id = p.afiliado_id
            where a.user_id = '00000000-0000-0000-0000-00000000000a' and p.tipo = 'suspensao' and p.fim is null), 1,
  'suspender abre um período de suspensão');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select throws_ok($$ select * from public.afiliado_link('00000000-0000-0000-0000-0000000000c1'::uuid) $$,
  'P0001', 'afiliado_link_recusado', 'suspenso não pega link');
reset role;
update public.profiles set suspenso = false where id = '00000000-0000-0000-0000-00000000000a';
select is((select count(*)::int from public.afiliados_periodos p join public.afiliados a on a.id = p.afiliado_id
            where a.user_id = '00000000-0000-0000-0000-00000000000a' and p.tipo = 'suspensao' and p.fim is null), 0,
  'tirar a suspensão fecha o período');

-- ───────── Crédito ─────────
create temp table id_a as select id from public.afiliados where user_id = '00000000-0000-0000-0000-00000000000a';
grant select on id_a to public;
-- Participação de A recuada para cobrir a suspensão passada de teste.
update public.afiliados_periodos set inicio = now() - interval '20 days'
 where afiliado_id = (select id from id_a) and tipo = 'participacao';
insert into public.afiliados_periodos (afiliado_id, tipo, inicio, fim)
values ((select id from id_a), 'suspensao', now() - interval '10 days', now() - interval '5 days');
set local role service_role;
select ok(public.afiliado_creditavel((select id from id_a), now()), 'compra agora credita');
select ok(not public.afiliado_creditavel((select id from id_a), now() - interval '7 days'), 'compra durante a suspensão passada não credita');
select ok(not public.afiliado_creditavel((select id from id_a), now() - interval '25 days'), 'compra antes da entrada não credita');
reset role;

-- ───────── Programa fechado com afiliados ─────────
update public.afiliados_periodos set fim = now() where tipo = 'abertura' and fim is null;
set local role service_role;
select ok(not public.afiliado_creditavel((select id from id_a), now()), 'com o programa fechado a compra não credita');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select throws_ok($$ select * from public.afiliado_link('00000000-0000-0000-0000-0000000000c1'::uuid) $$,
  'P0001', 'afiliado_link_recusado', 'programa fechado não dá link novo');
select is((select count(*)::int from public.meu_afiliado()), 1, 'o afiliado continua vendo o cadastro');
select lives_ok($$ select public.afiliado_atualizar_dados('Ana Maria Souza', '52998224725', 'cpf', '52998224725') $$,
  'o afiliado corrige os dados com o programa fechado');
select is((select pix_tipo from public.meu_afiliado()), 'cpf', 'os dados mudaram');

-- ───────── Saída e volta ─────────
select public.afiliado_sair();
select is((select ativo from public.meu_afiliado()), false, 'A saiu');
reset role;
insert into public.afiliados_periodos (tipo) values ('abertura');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is(public.afiliado_entrar('Ana Maria Souza', '52998224725', 'cpf', '52998224725', 1), (select codigo from cod_a),
  'ao voltar A mantém o código');
select is((select ativo from public.meu_afiliado()), true, 'A voltou a participar');

-- ───────── Cliques ─────────
reset role;
insert into public.afiliados_cliques (link_id, dia, visitante)
select l.id, current_date, v from public.afiliados_links l, (values (repeat('a', 64)), (repeat('b', 64))) as t(v)
 where l.ref = (select ref from link_a);
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is((select cliques from public.meus_cliques()), 2::bigint, 'A vê os dois cliques');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select is((select count(*)::int from public.meus_cliques()), 0, 'B não vê os cliques de A');

-- ───────── Anônimo ─────────
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$ select * from public.meu_afiliado() $$, '42501', null, 'anônimo não lê cadastro');

-- ───────── Conta apagada ─────────
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is((select user_id from public.afiliados where id = (select id from id_a)), null, 'o cadastro fica sem dono');
select is((select count(*)::int from public.afiliados_periodos where afiliado_id = (select id from id_a)
            and tipo = 'participacao' and fim is null), 0, 'a participação foi encerrada');

-- ───────── Aviso ─────────
select lives_ok($$ insert into public.notificacoes (user_id, tipo, titulo, corpo, dia)
                   values ('00000000-0000-0000-0000-00000000000b', 'afiliados', 'Comissão paga', 'x', current_date) $$,
  'o tipo de aviso afiliados existe');

select * from finish();
rollback;

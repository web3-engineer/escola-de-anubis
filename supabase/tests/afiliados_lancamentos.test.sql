begin;
create extension if not exists pgtap with schema extensions;
select plan(53);

-- Começa sem dados do programa, mesmo num banco local já usado (o rollback do fim devolve tudo).
truncate public.afiliados, public.afiliados_periodos cascade;
delete from public.config where chave like 'afiliados\_%';

-- A ativo, B saiu, C ativo, S suspenso, N ativo com saldo negativo, F admin
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@t.dev', '{}'),
  ('00000000-0000-0000-0000-000000000005', 's@t.dev', '{}'),
  ('00000000-0000-0000-0000-000000000006', 'n@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000f', 'f@t.dev', '{}');
update public.profiles set rito_etapa = 'completo';
update public.profiles set papel = 'admin' where id = '00000000-0000-0000-0000-00000000000f';
update public.profiles set codinome = 'ana.a' where id = '00000000-0000-0000-0000-00000000000a';

create function pg_temp.af(codigo text, usuario uuid, cpf text) returns uuid language sql as $$
  insert into public.afiliados (user_id, codigo, nome_completo, cpf, pix_tipo, pix_chave, termos_versao, termos_aceitos_em, dados_autorizados_em)
  values (usuario, codigo, 'Pessoa de Teste', cpf, 'cpf', cpf, 1, now(), now()) returning id;
$$;
create temp table ids (nome text primary key, id uuid);
grant select on ids to public;
insert into ids values
  ('A', pg_temp.af('AAAAAAAA', '00000000-0000-0000-0000-00000000000a', '12345678909')),
  ('B', pg_temp.af('BBBBBBBB', '00000000-0000-0000-0000-00000000000b', '98765432100')),
  ('C', pg_temp.af('CCCCCCCC', '00000000-0000-0000-0000-00000000000c', '13579246828')),
  ('S', pg_temp.af('SSSSSSSS', '00000000-0000-0000-0000-000000000005', '24681357928')),
  ('N', pg_temp.af('NNNNNNNN', '00000000-0000-0000-0000-000000000006', '31415926590')),
  ('G', pg_temp.af('GGGGGGGG', null, '27182818205')),
  ('P1', pg_temp.af('PPPPPPP2', null, '52998224725')),
  ('P2', pg_temp.af('PPPPPPP3', null, '52998224725')),
  ('P3', pg_temp.af('PPPPPPP4', null, '52998224725'));
create function pg_temp.id(n text) returns uuid language sql as $$ select id from ids where nome = n $$;

insert into public.afiliados_periodos (afiliado_id, tipo, inicio, fim) values
  (null, 'abertura', now() - interval '60 days', null),
  (pg_temp.id('A'), 'participacao', now() - interval '50 days', null),
  (pg_temp.id('A'), 'suspensao', now() - interval '30 days', now() - interval '25 days'),
  (pg_temp.id('B'), 'participacao', now() - interval '50 days', now() - interval '10 days'),
  (pg_temp.id('C'), 'participacao', now() - interval '50 days', null),
  (pg_temp.id('S'), 'participacao', now() - interval '50 days', null),
  (pg_temp.id('N'), 'participacao', now() - interval '50 days', null),
  (pg_temp.id('G'), 'participacao', now() - interval '50 days', now() - interval '1 day'),
  (pg_temp.id('P1'), 'participacao', now() - interval '8 years', now() - interval '6 years'),
  (pg_temp.id('P2'), 'participacao', now() - interval '8 years', now() - interval '6 years'),
  (pg_temp.id('P3'), 'participacao', now() - interval '8 years', now() - interval '6 years');
update public.afiliados set ultimo_pagamento_em = now() - interval '5 years 1 day' where id = pg_temp.id('P1');
update public.afiliados set ultimo_pagamento_em = now() - interval '4 years' where id = pg_temp.id('P2');
update public.afiliados set ultimo_pagamento_em = now() - interval '6 years' where id = pg_temp.id('P3');

insert into public.loja_produtos (id, nome, categoria, link, imagens, publicado) values
  ('00000000-0000-0000-0000-0000000000c1', 'Incenso', 'Rituais', 'https://s.shopee.com.br/abc', array['https://down-br.img.susercontent.com/file/x.jpg'], true);
insert into public.afiliados_links (afiliado_id, produto_id, ref) values
  (pg_temp.id('A'), '00000000-0000-0000-0000-0000000000c1', 'AAAAREF2');

-- Um item no formato que o app envia.
create function pg_temp.item(conv text, codigo text, estado text, escola bigint, compra timestamptz,
                             motivo text default null, reembolso boolean default false) returns jsonb
language sql as $$
  select jsonb_build_object('conversao_id', conv, 'pedido_id', 'P-' || conv, 'item_id', 'I-' || conv,
    'item_nome', 'Incenso', 'compra_em', compra, 'codigo', codigo, 'ref', 'AAAAREF2', 'estado', estado,
    'motivo', motivo, 'comissao_escola_centavos', escola, 'reembolso', reembolso);
$$;
create function pg_temp.registrar(itens jsonb) returns int language plpgsql as $$
declare n int;
begin
  set local role service_role;
  n := public.afiliados_registrar_itens(itens);
  reset role;
  return n;
end $$;
create function pg_temp.saldo(n text) returns text language sql as $$
  select liberado || '/' || a_confirmar from public.afiliado_saldo(pg_temp.id(n));
$$;

-- ───────── Registro das vendas ─────────
select is(pg_temp.registrar(jsonb_build_array(pg_temp.item('X0', 'ZZZZZZZZ', 'a_confirmar', 1000, now()))), 0,
  'código inexistente é ignorado');
select is((select count(*)::int from public.afiliados_vendas), 0, 'nenhuma venda gravada');

select is(pg_temp.registrar(jsonb_build_array(pg_temp.item('X1', 'AAAAAAAA', 'a_confirmar', 1001, now() - interval '1 day'))), 1,
  'a venda de A é gravada');
select is((select comissao_centavos from public.afiliados_vendas where conversao_id = 'X1'), 500::bigint, '50% de 1001 centavos = 500');
select is((select link_id from public.afiliados_vendas where conversao_id = 'X1'),
          (select id from public.afiliados_links where ref = 'AAAAREF2'), 'a venda aponta para o link');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is((select liberado || '/' || a_confirmar from public.meu_saldo()), '0/500', 'A vê 500 a confirmar');
reset role;

select pg_temp.registrar(jsonb_build_array(pg_temp.item('X2', 'AAAAAAAA', 'a_confirmar', 1, now() - interval '1 day')));
select is((select comissao_centavos from public.afiliados_vendas where conversao_id = 'X2'), 0::bigint, '50% de 1 centavo arredonda para 0');

update public.config set valor = '30' where chave = 'afiliados_porcentagem';
select pg_temp.registrar(jsonb_build_array(pg_temp.item('X1', 'AAAAAAAA', 'a_confirmar', 1001, now() - interval '1 day')));
select is((select count(*)::int from public.afiliados_vendas where conversao_id = 'X1'), 1, 'reenviar não duplica');
select is((select porcentagem || '/' || comissao_centavos from public.afiliados_vendas where conversao_id = 'X1'), '50/500',
  'a porcentagem fica a da primeira vez');
update public.config set valor = '50' where chave = 'afiliados_porcentagem';

select pg_temp.registrar(jsonb_build_array(pg_temp.item('X1', 'AAAAAAAA', 'liberada', 1001, now() - interval '1 day')));
select isnt((select liberada_em from public.afiliados_vendas where conversao_id = 'X1'), null, 'a venda foi liberada');
select is(pg_temp.saldo('A'), '500/0', 'A tem 500 liberados');

select pg_temp.registrar(jsonb_build_array(pg_temp.item('X1', 'AAAAAAAA', 'cancelada', 1001, now() - interval '1 day', 'fraude')));
select is((select valor_centavos || ' ' || motivo from public.afiliados_ajustes
            where venda_id = (select id from public.afiliados_vendas where conversao_id = 'X1')),
  '-500 Venda barrada pela Shopee por suspeita de fraude.', 'fraude depois de liberada vira desconto');
select is(pg_temp.saldo('A'), '0/0', 'o desconto zera o saldo');
select is((select comissao_centavos from public.afiliados_vendas where conversao_id = 'X1'), 500::bigint,
  'o valor liberado da venda não muda');

select pg_temp.registrar(jsonb_build_array(pg_temp.item('X3', 'AAAAAAAA', 'liberada', 1001, now() - interval '2 days')));
select pg_temp.registrar(jsonb_build_array(pg_temp.item('X3', 'AAAAAAAA', 'liberada', 601, now() - interval '2 days', null, true)));
select is((select valor_centavos || ' ' || motivo from public.afiliados_ajustes
            where venda_id = (select id from public.afiliados_vendas where conversao_id = 'X3')),
  '-200 Reembolso parcial informado pela Shopee.', 'reembolso parcial vira desconto da diferença');
select pg_temp.registrar(jsonb_build_array(pg_temp.item('X3', 'AAAAAAAA', 'liberada', 601, now() - interval '2 days', null, true)));
select is((select count(*)::int from public.afiliados_ajustes
            where venda_id = (select id from public.afiliados_vendas where conversao_id = 'X3')), 1,
  'reenviar igual não cria outro desconto');
select is(pg_temp.saldo('A'), '300/0', 'A fica com 300');

-- ───────── Compras que não creditam ─────────
select is(pg_temp.registrar(jsonb_build_array(pg_temp.item('Y1', 'AAAAAAAA', 'a_confirmar', 1000, now() - interval '55 days'))), 0,
  'compra antes da entrada não credita');
select is(pg_temp.registrar(jsonb_build_array(pg_temp.item('Y2', 'AAAAAAAA', 'a_confirmar', 1000, now() - interval '27 days'))), 0,
  'compra durante a suspensão não credita');
select is(pg_temp.registrar(jsonb_build_array(pg_temp.item('Y3', 'BBBBBBBB', 'a_confirmar', 1000, now() - interval '5 days'))), 0,
  'compra depois da saída não credita');
select is(pg_temp.registrar(jsonb_build_array(pg_temp.item('Y4', 'AAAAAAAA', 'a_confirmar', 1000, null))), 0,
  'compra sem data não credita');

-- ───────── Lista de pagamento ─────────
create function pg_temp.venda(n text, conv text, valor bigint) returns void language sql as $$
  insert into public.afiliados_vendas (afiliado_id, conversao_id, pedido_id, item_id, item_nome, compra_em, estado,
                                       porcentagem, comissao_escola_centavos, comissao_centavos, liberada_em)
  values (pg_temp.id(n), conv, 'P-' || conv, 'I-' || conv, 'Item', now() - interval '3 days', 'liberada', 50, valor * 2, valor, now());
$$;
select pg_temp.venda('A', 'V-A', 5700);
select pg_temp.venda('B', 'V-B', 4000);
select pg_temp.venda('C', 'V-C', 4000);
select pg_temp.venda('S', 'V-S', 6000);
select pg_temp.venda('G', 'V-G', 1000);
insert into public.afiliados_ajustes (afiliado_id, valor_centavos, motivo) values (pg_temp.id('N'), -300, 'Pedido cancelado na Shopee.');
update public.profiles set suspenso = true where id = '00000000-0000-0000-0000-000000000005';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000f","role":"authenticated"}';
create temp table lista as select * from public.afiliados_a_pagar();
select is((select valor_centavos || ' ' || motivo from lista where afiliado_id = pg_temp.id('A')), '6000 minimo',
  'A aparece com 6000 pelo mínimo');
select is((select count(*)::int from lista where afiliado_id = pg_temp.id('C')), 0, 'abaixo do mínimo não aparece');
select is((select valor_centavos || ' ' || motivo from lista where afiliado_id = pg_temp.id('B')), '4000 saida',
  'quem saiu recebe abaixo do mínimo');
select is((select valor_centavos || ' ' || motivo from lista where afiliado_id = pg_temp.id('G')), '1000 conta_apagada',
  'conta apagada recebe abaixo do mínimo');
select is((select count(*)::int from lista where afiliado_id = pg_temp.id('S')), 0, 'suspenso não aparece');
select is((select count(*)::int from lista where afiliado_id = pg_temp.id('N')), 0, 'saldo negativo não aparece');
select is((select codinome from lista where afiliado_id = pg_temp.id('A')), 'ana.a', 'a lista traz o codinome');
select is((select cpf from lista where afiliado_id = pg_temp.id('A')), '12345678909', 'a lista traz o CPF para o admin');

-- ───────── Pagamento ─────────
select isnt(public.afiliados_marcar_pago(pg_temp.id('A'), 6000), null, 'o pagamento é registrado');
reset role;
select is(pg_temp.saldo('A'), '0/0', 'o saldo de A zera');
select is((select count(*)::int from public.afiliados_vendas where afiliado_id = pg_temp.id('A')
            and liberada_em is not null and pagamento_id is null), 0, 'as vendas liberadas ficam pagas');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000f","role":"authenticated"}';
select throws_ok($$ select public.afiliados_marcar_pago(pg_temp.id('A'), 6000) $$, 'P0001', 'afiliados_valor_mudou',
  'clicar duas vezes não paga em dobro');
reset role;
select pg_temp.venda('B', 'V-B2', 100);
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000f","role":"authenticated"}';
select throws_ok($$ select public.afiliados_marcar_pago(pg_temp.id('B'), 4000) $$, 'P0001', 'afiliados_valor_mudou',
  'valor desatualizado é recusado');
reset role;
select is((select corpo from public.notificacoes where user_id = '00000000-0000-0000-0000-00000000000a' and tipo = 'afiliados'),
  'Enviamos R$ 60,00 para a sua chave Pix.', 'A recebe o aviso do pagamento');
select isnt((select ultimo_pagamento_em from public.afiliados where id = pg_temp.id('A')), null, 'a data do último pagamento é gravada');

-- Venda paga e depois cancelada: desconto pendente e saldo negativo.
reset role;
select pg_temp.registrar(jsonb_build_array(pg_temp.item('X3', 'AAAAAAAA', 'cancelada', 601, now() - interval '2 days')));
select is(pg_temp.saldo('A'), '-300/0', 'cancelamento depois do pagamento deixa saldo negativo');
select is((select motivo from public.afiliados_ajustes where pagamento_id is null and afiliado_id = pg_temp.id('A')),
  'Pedido cancelado na Shopee.', 'com o motivo do cancelamento');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000f","role":"authenticated"}';
select is((select count(*)::int from public.afiliados_a_pagar() where afiliado_id = pg_temp.id('A')), 0, 'A sai da lista');

-- ───────── Resumo ─────────
select is((select string_agg(situacao, ',' order by afiliado_id) from public.afiliados_resumo()
            where afiliado_id in (pg_temp.id('A'), pg_temp.id('B'), pg_temp.id('S'), pg_temp.id('G'))),
  (select string_agg(s, ',' order by i) from (values (pg_temp.id('A'), 'ativo'), (pg_temp.id('B'), 'saiu'),
     (pg_temp.id('S'), 'suspenso'), (pg_temp.id('G'), 'conta_apagada')) as t(i, s)),
  'o resumo mostra a situação de cada um');

-- ───────── Configurações e abertura ─────────
select throws_ok($$ select public.afiliados_config_salvar(0, 5000) $$, '22023', null, 'porcentagem 0 é recusada');
select lives_ok($$ select public.afiliados_config_salvar(40, 2000) $$, 'o admin salva as configurações');
select is((select porcentagem || '/' || minimo_centavos from public.afiliados_estado()), '40/2000', 'o estado reflete');
select lives_ok($$ select public.afiliados_abrir(false) $$, 'o admin fecha o programa');
select throws_ok($$ select public.afiliados_abrir(true) $$, 'P0001', 'afiliados_sem_conexao', 'sem conexão não abre');
reset role;
set local role service_role;
select public.afiliados_registrar_conexao();
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000f","role":"authenticated"}';
select public.afiliados_abrir(true);
select public.afiliados_abrir(true);
select is((select aberto::text || '/' || conexao_ok::text from public.afiliados_estado()), 'true/true', 'abre depois do teste de conexão');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select throws_ok($$ select * from public.afiliados_a_pagar() $$, '42501', null, 'membro comum não vê a lista');
select throws_ok($$ select public.afiliados_marcar_pago(pg_temp.id('A'), 1) $$, '42501', null, 'membro comum não paga');
reset role;

-- ───────── Guarda dos dados ─────────
select pg_temp.venda('P1', 'V-P1', 100);
update public.afiliados_vendas set pagamento_id = null where conversao_id = 'V-P1';
insert into public.afiliados_vendas (afiliado_id, conversao_id, pedido_id, item_id, compra_em, estado, porcentagem,
                                     comissao_escola_centavos, comissao_centavos)
values (pg_temp.id('P3'), 'V-P3', 'P-V-P3', 'I-V-P3', now() - interval '10 days', 'a_confirmar', 50, 200, 100);
set local role service_role;
select is(public.afiliados_apagar_dados_vencidos(), 1, 'só um cadastro venceu');
reset role;
select is((select coalesce(nome_completo, '') || coalesce(cpf, '') || coalesce(pix_chave, '') from public.afiliados
            where id = pg_temp.id('P1')), '', 'nome, CPF e Pix de P1 foram apagados');
select is((select count(*)::int from public.afiliados_vendas where afiliado_id = pg_temp.id('P1')), 1, 'as vendas de P1 ficam');
select is((select count(*)::int from public.afiliados where id in (pg_temp.id('P2'), pg_temp.id('P3')) and cpf is not null), 2,
  'quem recebeu há 4 anos e quem tem venda recente a confirmar ficam');

-- ───────── Programa fechado: compra não credita ─────────
update public.afiliados_periodos set fim = now() where tipo = 'abertura' and fim is null;
select is(pg_temp.registrar(jsonb_build_array(pg_temp.item('Y5', 'AAAAAAAA', 'a_confirmar', 1000, now()))), 0,
  'compra depois do fechamento não credita');

select * from finish();
rollback;

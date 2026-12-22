begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

truncate public.afiliados, public.afiliados_periodos cascade;
delete from public.config where chave like 'afiliados\_%';

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@t.dev', '{}'),
  ('00000000-0000-0000-0000-00000000000f', 'f@t.dev', '{}');
update public.profiles set rito_etapa = 'completo';
update public.profiles set papel = 'admin' where id = '00000000-0000-0000-0000-00000000000f';

create function pg_temp.af(codigo text, usuario uuid, cpf text) returns uuid language sql as $$
  insert into public.afiliados (user_id, codigo, nome_completo, cpf, pix_tipo, pix_chave, termos_versao, termos_aceitos_em, dados_autorizados_em)
  values (usuario, codigo, 'Pessoa de Teste', cpf, 'cpf', cpf, 1, now(), now()) returning id;
$$;
create temp table ids (nome text primary key, id uuid);
grant select on ids to public;
insert into ids values
  ('A', pg_temp.af('AAAAAAAA', '00000000-0000-0000-0000-00000000000a', '12345678909')),
  ('B', pg_temp.af('BBBBBBBB', '00000000-0000-0000-0000-00000000000b', '98765432100')),
  ('V', pg_temp.af('VVVVVVVV', null, '52998224725')),
  ('R', pg_temp.af('RRRRRRRR', null, '11144477735'));
create function pg_temp.id(n text) returns uuid language sql as $$ select id from ids where nome = n $$;
insert into public.afiliados_periodos (afiliado_id, tipo, inicio, fim) values
  (null, 'abertura', now() - interval '60 days', null),
  (pg_temp.id('A'), 'participacao', now() - interval '50 days', null),
  (pg_temp.id('B'), 'participacao', now() - interval '50 days', now() - interval '1 day'),
  (pg_temp.id('V'), 'participacao', now() - interval '8 years', now() - interval '6 years'),
  (pg_temp.id('R'), 'participacao', now() - interval '8 years', now() - interval '6 years');

insert into public.loja_produtos (id, nome, categoria, link, imagens, publicado) values
  ('00000000-0000-0000-0000-0000000000c1', 'Incenso', 'Rituais', 'https://s.shopee.com.br/abc', array['https://down-br.img.susercontent.com/file/x.jpg'], true),
  ('00000000-0000-0000-0000-0000000000c2', 'Livro', 'Rituais', 'https://outra.com.br/livro', array['https://down-br.img.susercontent.com/file/x.jpg'], true);
insert into public.afiliados_links (afiliado_id, produto_id, ref) values
  (pg_temp.id('A'), '00000000-0000-0000-0000-0000000000c1', 'AAAAREF2'),
  (pg_temp.id('A'), '00000000-0000-0000-0000-0000000000c2', 'AAAAREF3'),
  (pg_temp.id('B'), '00000000-0000-0000-0000-0000000000c1', 'BBBBREF2');
create function pg_temp.curto(r text) returns text language sql as $$ select link_curto from public.afiliados_links where ref = r $$;

-- ───────── O link curto só é gravado pelo servidor ─────────
select is(has_function_privilege('authenticated', 'public.afiliado_link_salvar(text, text, text)', 'execute'), false, 'membro não grava link curto');
select is(has_function_privilege('anon', 'public.afiliado_link_salvar(text, text, text)', 'execute'), false, 'visitante não grava link curto');
select hasnt_function('public', 'afiliado_link_salvar', array['text', 'text'], 'a versão aberta ao membro sumiu');

set local role service_role;
select is((select string_agg(codigo || ' ' || ref || ' ' || produto_link, ',') from public.afiliados_links_pendentes(50)),
  'AAAAAAAA AAAAREF2 https://s.shopee.com.br/abc', 'pendente: só afiliado ativo e produto da Shopee');
select is(public.afiliado_link_salvar('AAAAREF2', 'https://s.shopee.com.br/velho', 'https://s.shopee.com.br/outro'), false,
  'link gerado para um endereço antigo do produto não entra');
select is(public.afiliado_link_salvar('AAAAREF2', 'https://s.shopee.com.br/deA', 'https://s.shopee.com.br/abc'), true, 'o servidor grava');
select is(public.afiliado_link_salvar('AAAAREF2', 'https://s.shopee.com.br/dois', 'https://s.shopee.com.br/abc'), true, 'segundo pedido encontra pronto');
reset role;
select is(pg_temp.curto('AAAAREF2'), 'https://s.shopee.com.br/deA', 'e o primeiro link vale');
select is((select count(*)::int from public.afiliados_links_pendentes(50)), 0, 'nada pendente');

-- ───────── Trocar o link do produto na Loja ─────────
update public.loja_produtos set nome = 'Incenso novo' where id = '00000000-0000-0000-0000-0000000000c1';
select is(pg_temp.curto('AAAAREF2'), 'https://s.shopee.com.br/deA', 'mudar só o nome mantém o link');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000f","role":"authenticated"}';
update public.loja_produtos set link = 'https://s.shopee.com.br/novo' where id = '00000000-0000-0000-0000-0000000000c1';
reset role;
select is(pg_temp.curto('AAAAREF2'), null, 'mudar o endereço derruba o link antigo');
select is((select produto_link from public.afiliados_links_pendentes(50)), 'https://s.shopee.com.br/novo', 'e ele volta para a fila com o endereço novo');

-- ───────── Pix enviado antes de o saldo mudar ─────────
create function pg_temp.venda(n text, conv text, valor bigint) returns void language sql as $$
  insert into public.afiliados_vendas (afiliado_id, conversao_id, pedido_id, item_id, item_nome, compra_em, estado,
                                       porcentagem, comissao_escola_centavos, comissao_centavos, liberada_em)
  values (pg_temp.id(n), conv, 'P-' || conv, 'I-' || conv, 'Item', now() - interval '3 days', 'liberada', 50, valor * 2, valor, now());
$$;
create function pg_temp.saldo(n text) returns bigint language sql as $$ select liberado from public.afiliado_saldo(pg_temp.id(n)) $$;
select pg_temp.venda('A', 'V1', 5000);
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000f","role":"authenticated"}';
select is((select valor_centavos || '/' || pagamentos from public.afiliados_a_pagar() where afiliado_id = pg_temp.id('A')), '5000/0',
  'a lista diz quantos pagamentos já existem');
reset role;
insert into public.afiliados_ajustes (afiliado_id, valor_centavos, motivo) values (pg_temp.id('A'), -50, 'Reembolso parcial informado pela Shopee.');

set local role authenticated;
select throws_ok($$ select public.afiliados_marcar_pago(pg_temp.id('A'), 5000, 0) $$, 'P0001', 'afiliados_valor_mudou', 'sem a confirmação do envio, recusa');
select throws_ok($$ select public.afiliados_marcar_pago(pg_temp.id('A'), 5000, null, true) $$, '22023', null, 'já enviado exige a contagem');
select isnt(public.afiliados_marcar_pago(pg_temp.id('A'), 5000, 0, true), null, 'com a confirmação, registra o que foi enviado');
select throws_ok($$ select public.afiliados_marcar_pago(pg_temp.id('A'), 5000, 0, true) $$, 'P0001', 'afiliados_ja_registrado', 'clicar de novo não registra outro');
reset role;
select is(pg_temp.saldo('A'), -50::bigint, 'a diferença fica para o próximo saldo');
select is((select valor_centavos from public.afiliados_pagamentos where afiliado_id = pg_temp.id('A')), 5000::bigint, 'o pagamento guarda o valor enviado');
select is((select count(*)::int from public.afiliados_ajustes where afiliado_id = pg_temp.id('A')), 1,
  'sem linha extra: vendas mais descontos menos pagamentos fecham com o saldo');

select pg_temp.venda('A', 'V2', 6050);
set local role authenticated;
select throws_ok($$ select public.afiliados_marcar_pago(pg_temp.id('A'), 6000, 0) $$, 'P0001', 'afiliados_ja_registrado', 'lista antiga é recusada');
select isnt(public.afiliados_marcar_pago(pg_temp.id('A'), 6000, 1), null, 'o pagamento seguinte já desconta a diferença');
reset role;
select is(pg_temp.saldo('A'), 0::bigint, 'e o saldo zera');

-- Saldo que subiu depois do Pix: a sobra continua a receber.
select pg_temp.venda('A', 'V3', 7000);
set local role authenticated;
select isnt(public.afiliados_marcar_pago(pg_temp.id('A'), 5500, 2, true), null, 'Pix menor que o saldo');
reset role;
select is(pg_temp.saldo('A'), 1500::bigint, 'a sobra continua no saldo');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select throws_ok($$ select public.afiliados_marcar_pago(pg_temp.id('A'), 1500, 3, true) $$, '42501', null, 'membro comum não registra pagamento');
reset role;

-- ───────── Venda esquecida a confirmar não segura o CPF para sempre ─────────
insert into public.afiliados_vendas (afiliado_id, conversao_id, pedido_id, item_id, compra_em, estado, porcentagem, comissao_escola_centavos, comissao_centavos) values
  (pg_temp.id('V'), 'VV', 'P', 'I', now() - interval '6 years', 'a_confirmar', 50, 200, 100),
  (pg_temp.id('R'), 'RR', 'P', 'I', now() - interval '30 days', 'a_confirmar', 50, 200, 100);
set local role service_role;
select is(public.afiliados_apagar_dados_vencidos(), 1, 'só o cadastro com venda antiga vence');
reset role;
select is((select cpf from public.afiliados where id = pg_temp.id('V')), null, 'o CPF dele foi apagado');
select isnt((select cpf from public.afiliados where id = pg_temp.id('R')), null, 'venda recente a confirmar ainda segura');

select * from finish();
rollback;

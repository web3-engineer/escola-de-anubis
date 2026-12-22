-- Correções da revisão do Programa de Afiliados: link curto só pelo servidor, troca de link na Loja,
-- Pix enviado antes de o saldo mudar e guarda do CPF com venda esquecida a confirmar.

-- ───────── Link curto: só o servidor grava ─────────
-- Aberta ao membro, a função deixava pôr um link próprio atrás da página da Escola.
drop function public.afiliado_link_salvar(text, text);

-- Grava só se o produto ainda tem o link usado para gerar. Devolve se há um link curto valendo para esse endereço.
create function public.afiliado_link_salvar(p_ref text, p_link_curto text, p_produto_link text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  -- Segura o produto: quem estiver trocando o link termina antes, e a comparação vê o valor novo.
  perform 1 from public.loja_produtos lp
    where lp.id = (select l.produto_id from public.afiliados_links l where l.ref = p_ref) and lp.link = p_produto_link
    for share;
  if not found then return false; end if;
  update public.afiliados_links set link_curto = p_link_curto where ref = p_ref and link_curto is null;
  return true;
end $$;

-- Links sem o endereço curto, de afiliados que creditam agora. A ordem sorteada não deixa um link com defeito travar a fila.
create function public.afiliados_links_pendentes(p_limite int default 50)
returns table (codigo text, ref text, produto_link text)
language sql volatile security definer set search_path = '' as $$
  select a.codigo, l.ref, lp.link
    from public.afiliados_links l
    join public.afiliados a on a.id = l.afiliado_id
    join public.loja_produtos lp on lp.id = l.produto_id
   where l.link_curto is null and lp.publicado
     and lp.link ~ '^https://([a-z0-9-]+\.)*shopee\.com\.br/'
     and public.afiliado_creditavel(a.id, now())
   order by random()
   limit p_limite;
$$;

revoke execute on function public.afiliado_link_salvar(text, text, text) from public, anon, authenticated;
revoke execute on function public.afiliados_links_pendentes(int) from public, anon, authenticated;
grant execute on function public.afiliado_link_salvar(text, text, text) to service_role;
grant execute on function public.afiliados_links_pendentes(int) to service_role;

-- O link do produto mudou na Loja: os links curtos dele apontam para o anúncio antigo e são refeitos pelo agendador.
create function public.afiliados_produto_mudou() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.afiliados_links set link_curto = null where produto_id = new.id and link_curto is not null;
  return new;
end $$;
revoke execute on function public.afiliados_produto_mudou() from public, anon, authenticated;
create trigger afiliados_produto_mudou after update of link on public.loja_produtos
  for each row when (old.link is distinct from new.link) execute function public.afiliados_produto_mudou();

-- ───────── Pagamentos ─────────
-- Saldo = vendas liberadas + descontos − pagamentos. Um Pix diferente do saldo da hora deixa a diferença no saldo,
-- e as linhas que o membro vê somam exatamente o que ele tem.
create or replace function public.afiliado_saldo(p_afiliado uuid) returns table (liberado bigint, a_confirmar bigint)
language sql stable security definer set search_path = '' as $$
  select
    (coalesce((select sum(v.comissao_centavos) from public.afiliados_vendas v
                where v.afiliado_id = p_afiliado and v.liberada_em is not null), 0)
     + coalesce((select sum(j.valor_centavos) from public.afiliados_ajustes j where j.afiliado_id = p_afiliado), 0)
     - coalesce((select sum(g.valor_centavos) from public.afiliados_pagamentos g where g.afiliado_id = p_afiliado), 0))::bigint,
    coalesce((select sum(v.comissao_centavos) from public.afiliados_vendas v
               where v.afiliado_id = p_afiliado and v.estado = 'a_confirmar' and v.liberada_em is null), 0)::bigint;
$$;

-- `pagamentos` = quantos já existiam quando a lista foi aberta: é o que impede registrar o mesmo Pix duas vezes.
drop function public.afiliados_a_pagar();
create function public.afiliados_a_pagar()
returns table (afiliado_id uuid, codinome text, nome_completo text, cpf text, pix_tipo text, pix_chave text,
               valor_centavos bigint, motivo text, pagamentos int)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_minimo bigint := coalesce((select valor::bigint from public.config where chave = 'afiliados_minimo_centavos'), 5000);
begin
  if not public.eh_admin() then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  return query
    select * from (
      select a.id, pr.codinome, a.nome_completo, a.cpf, a.pix_tipo, a.pix_chave, s.liberado,
             case when a.user_id is null then 'conta_apagada'
                  when not public.afiliado_ativo(a.id) then 'saida'
                  when s.liberado >= v_minimo then 'minimo' end as motivo,
             (select count(*)::int from public.afiliados_pagamentos g where g.afiliado_id = a.id)
        from public.afiliados a
        left join public.profiles pr on pr.id = a.user_id
        cross join lateral public.afiliado_saldo(a.id) s
       where s.liberado > 0 and a.dados_apagados_em is null and not public.afiliado_suspenso(a.id)
    ) t
    where t.motivo is not null
    order by t.liberado desc;
end $$;

-- Normal: o valor precisa ser o saldo exato. Com p_ja_enviado, o Pix já saiu do banco: registra o que foi enviado
-- e a diferença para o saldo de agora (para mais ou para menos) fica para o próximo pagamento.
drop function public.afiliados_marcar_pago(uuid, bigint);
create function public.afiliados_marcar_pago(p_afiliado uuid, p_valor bigint, p_pagamentos int default null,
                                             p_ja_enviado boolean default false) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_af public.afiliados;
  v_liberado bigint;
  v_pagamento uuid;
begin
  if not public.eh_admin() then raise exception 'afiliado_nao_autorizado' using errcode = '42501'; end if;
  if p_valor is null or p_valor <= 0 or p_ja_enviado is null or (p_ja_enviado and p_pagamentos is null) then
    raise exception 'afiliado_dados_invalidos' using errcode = '22023';
  end if;
  -- Trava o cadastro: um segundo clique espera este terminar e encontra o pagamento já contado.
  select * into v_af from public.afiliados a where a.id = p_afiliado for update;
  if not found then raise exception 'afiliados_valor_mudou' using errcode = 'P0001'; end if;
  if p_pagamentos is not null
     and p_pagamentos <> (select count(*) from public.afiliados_pagamentos g where g.afiliado_id = p_afiliado) then
    raise exception 'afiliados_ja_registrado' using errcode = 'P0001';
  end if;
  select s.liberado into v_liberado from public.afiliado_saldo(p_afiliado) s;
  if not p_ja_enviado and (v_liberado <> p_valor or public.afiliado_suspenso(p_afiliado)) then
    raise exception 'afiliados_valor_mudou' using errcode = 'P0001';
  end if;

  insert into public.afiliados_pagamentos (afiliado_id, valor_centavos, pago_por)
  values (p_afiliado, p_valor, auth.uid()) returning id into v_pagamento;
  update public.afiliados_vendas set pagamento_id = v_pagamento
   where afiliado_id = p_afiliado and liberada_em is not null and pagamento_id is null;
  update public.afiliados_ajustes set pagamento_id = v_pagamento
   where afiliado_id = p_afiliado and pagamento_id is null;
  update public.afiliados set ultimo_pagamento_em = now() where id = p_afiliado;

  if v_af.user_id is not null then
    insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
    values (v_af.user_id, 'afiliados', 'Comissão paga',
            'Enviamos ' || public.afiliados_reais(p_valor) || ' para a sua chave Pix.',
            '/afiliados/resultados', (now() at time zone 'America/Sao_Paulo')::date)
    on conflict do nothing;
  end if;
  return v_pagamento;
end $$;

revoke execute on function public.afiliados_a_pagar() from public, anon;
revoke execute on function public.afiliados_marcar_pago(uuid, bigint, int, boolean) from public, anon;
grant execute on function public.afiliados_a_pagar() to authenticated;
grant execute on function public.afiliados_marcar_pago(uuid, bigint, int, boolean) to authenticated;

-- ───────── Guarda dos dados ─────────
-- A busca só alcança 90 dias: uma venda a confirmar mais antiga que um ano nunca mais muda e não pode segurar o CPF.
create or replace function public.afiliados_apagar_dados_vencidos() returns int
language plpgsql volatile security definer set search_path = '' as $$
declare
  n int;
begin
  update public.afiliados a
     set nome_completo = null, cpf = null, pix_tipo = null, pix_chave = null, dados_apagados_em = now()
   where a.dados_apagados_em is null
     and not public.afiliado_ativo(a.id)
     and not exists (select 1 from public.afiliados_vendas v
                      where v.afiliado_id = a.id and v.estado = 'a_confirmar' and v.liberada_em is null
                        and coalesce(v.compra_em, v.criada_em) > now() - interval '1 year')
     and greatest(a.ultimo_pagamento_em,
                  (select max(p.fim) from public.afiliados_periodos p where p.afiliado_id = a.id and p.tipo = 'participacao'))
         < now() - interval '5 years';
  get diagnostics n = row_count;
  return n;
end $$;

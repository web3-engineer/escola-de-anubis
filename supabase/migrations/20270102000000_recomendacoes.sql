-- A Loja vira Recomendações. Membros e empresas vendem o que é deles depois de passar pela curadoria, que é uma
-- conversa entre a pessoa e os ADMs. A venda acontece direto entre quem compra e quem vende: a Escola não recebe nada.

-- ───────────────────────── quem vende ─────────────────────────
create table public.vendedores (
  user_id uuid primary key references public.profiles on delete cascade,
  tipo text not null check (tipo in ('pessoa', 'empresa')),
  nome text not null check (char_length(btrim(nome)) between 2 and 60 and not public.nome_da_casa(nome)
    and translate(lower(nome), 'áàâãäéèêëíìîïóòôõöúùûü ._-', 'aaaaaeeeeiiiiooooouuuu') !~ 'escoladeanubis'),
  cnpj text check (cnpj ~ '^[0-9A-Z]{12}[0-9]{2}$'),
  estado text not null default 'conversa' check (estado in ('conversa', 'aceito', 'recusado')),
  decidido_em timestamptz,
  decidido_por uuid references public.profiles on delete set null,
  criado_em timestamptz not null default now(),
  check ((tipo = 'empresa') = (cnpj is not null))
);
alter table public.vendedores enable row level security;
create policy "vendedores: a própria pessoa e os ADMs" on public.vendedores for select to authenticated
  using ((user_id = auth.uid() and public.eh_membro()) or public.eh_admin());
revoke all on public.vendedores from anon, authenticated;
-- Quem decidiu não sai pela API: a resposta é da Escola, não de um ADM.
grant select (user_id, tipo, nome, cnpj, estado, decidido_em, criado_em) on public.vendedores to authenticated;

create table public.vendedor_mensagens (
  id uuid primary key default gen_random_uuid(),
  vendedor uuid not null references public.vendedores on delete cascade,
  autor uuid references public.profiles on delete set null,
  da_escola boolean not null,
  texto text not null check (char_length(btrim(texto)) between 1 and 4000),
  criada_em timestamptz not null default clock_timestamp()
);
create index on public.vendedor_mensagens (vendedor, criada_em desc);
create index on public.vendedor_mensagens (autor, criada_em desc);
-- Sem nenhuma regra de leitura: só se lê por curadoria_mensagens, que não conta à pessoa qual ADM escreveu.
alter table public.vendedor_mensagens enable row level security;
revoke all on public.vendedor_mensagens from anon, authenticated;

create function public.vendedor_ativo(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.vendedores v join public.profiles p on p.id = v.user_id
                  where v.user_id = p_id and v.estado = 'aceito' and not p.suspenso);
$$;

-- O que a vitrine mostra de quem vende.
create function public.vendedores_publicos() returns table (user_id uuid, nome text, tipo text, cnpj text)
language sql stable security definer set search_path = '' as $$
  select v.user_id, v.nome, v.tipo, v.cnpj from public.vendedores v
   where public.eh_membro() and public.vendedor_ativo(v.user_id) and not public.ha_bloqueio(auth.uid(), v.user_id);
$$;

-- ───────────────────────── avisos ─────────────────────────
alter table public.notificacoes drop constraint notificacoes_tipo_check;
alter table public.notificacoes add constraint notificacoes_tipo_check
  check (tipo in ('ritual','ceu','forum','loja','comunicado','balanca','conta','recuperacao','afiliados','estudo','mensagem','comentario','seguidor','live','rascunho','curadoria'));
drop index public.notificacoes_um_por_dia;
create unique index notificacoes_um_por_dia on public.notificacoes (user_id, tipo, dia)
  where tipo not in ('comunicado', 'estudo', 'mensagem', 'comentario', 'seguidor', 'live', 'curadoria');
create unique index notificacoes_uma_curadoria on public.notificacoes (user_id, tipo, href) where lida_em is null and tipo = 'curadoria';
drop index public.notificacoes_sem_push;
create index notificacoes_sem_push on public.notificacoes (criada_em)
  where tipo in ('estudo', 'mensagem', 'comentario', 'seguidor', 'live', 'forum', 'rascunho', 'curadoria') and push_em is null;
update public.notificacoes set href = '/recomendacoes' || substr(href, 6) where href = '/loja' or href like '/loja?%';

create function public.avisar_curadoria(p_para uuid, p_titulo text, p_corpo text, p_href text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
  values (p_para, 'curadoria', p_titulo, p_corpo, p_href, (now() at time zone 'America/Sao_Paulo')::date)
  on conflict (user_id, tipo, href) where lida_em is null and tipo = 'curadoria'
    do update set titulo = excluded.titulo, corpo = excluded.corpo, criada_em = now();
$$;

-- ───────────────────────── a conversa ─────────────────────────
create function public.curadoria_escrever(p_vendedor uuid, p_texto text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  escola boolean := p_vendedor is distinct from auth.uid();
  v public.vendedores;
  m uuid;
begin
  if not public.eh_membro() or (escola and not public.eh_admin()) then raise exception 'indisponivel' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_texto, ''))) not between 1 and 4000 then raise exception 'tamanho' using errcode = 'P0001'; end if;
  select * into v from public.vendedores where user_id = p_vendedor for update;
  if not found then raise exception 'indisponivel' using errcode = '42501'; end if;
  if v.estado = 'recusado' then raise exception 'encerrada' using errcode = 'P0001'; end if;
  if (select count(*) from public.vendedor_mensagens x where x.autor = eu and x.criada_em > now() - interval '1 minute') >= 20 then
    raise exception 'devagar' using errcode = 'P0001';
  end if;
  insert into public.vendedor_mensagens (vendedor, autor, da_escola, texto) values (p_vendedor, eu, escola, btrim(p_texto)) returning id into m;
  if escola then
    perform public.avisar_curadoria(p_vendedor, 'A curadoria respondeu', 'Há uma mensagem da Escola sobre o seu pedido para vender.', '/recomendacoes/vender/conversa');
  else
    perform public.avisar_curadoria(p.id, 'Curadoria: ' || v.nome, 'Há uma mensagem de quem quer vender na Escola.', '/admin/curadoria/' || p_vendedor)
      from public.profiles p where p.papel = 'admin' and not p.suspenso and p.id <> eu;
  end if;
  return m;
end $$;

-- O pedido abre a conversa. Depois, a mesma função muda o cadastro (de pessoa para empresa, por exemplo), e a curadoria fica sabendo.
create function public.vender_cadastro(p_tipo text, p_nome text, p_cnpj text, p_texto text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  antes public.vendedores;
begin
  if not public.eh_membro() then raise exception 'indisponivel' using errcode = '42501'; end if;
  select * into antes from public.vendedores where user_id = eu for update;
  if not found then
    if char_length(btrim(coalesce(p_texto, ''))) < 10 then raise exception 'tamanho' using errcode = 'P0001'; end if;
    insert into public.vendedores (user_id, tipo, nome, cnpj) values (eu, p_tipo, btrim(p_nome), p_cnpj);
    perform public.curadoria_escrever(eu, p_texto);
    return;
  end if;
  if antes.estado = 'recusado' then raise exception 'encerrada' using errcode = 'P0001'; end if;
  if (antes.tipo, antes.nome, antes.cnpj) is not distinct from (p_tipo, btrim(p_nome), p_cnpj) then return; end if;
  update public.vendedores set tipo = p_tipo, nome = btrim(p_nome), cnpj = p_cnpj where user_id = eu;
  perform public.curadoria_escrever(eu, 'Mudei o meu cadastro de "' || antes.nome || '" para "' || btrim(p_nome) || '"'
    || case when p_tipo = 'empresa' then ', empresa, CNPJ ' || p_cnpj else ', pessoa' end || '.');
end $$;

create function public.curadoria_mensagens(p_vendedor uuid) returns table (id uuid, da_escola boolean, autor text, texto text, criada_em timestamptz)
language sql stable security definer set search_path = '' as $$
  select m.id, m.da_escola, case when m.da_escola and public.eh_admin() and p_vendedor <> auth.uid() then p.nome_exibicao end, m.texto, m.criada_em
    from public.vendedor_mensagens m left join public.profiles p on p.id = m.autor
   where m.vendedor = p_vendedor and ((p_vendedor = auth.uid() and public.eh_membro()) or public.eh_admin())
   order by m.criada_em;
$$;

create function public.curadoria_lista() returns table (user_id uuid, nome text, tipo text, cnpj text, estado text, criado_em timestamptz, nome_exibicao text, avatar_url text, ultimo_texto text, ultima_em timestamptz, esperando boolean)
language sql stable security definer set search_path = '' as $$
  select v.user_id, v.nome, v.tipo, v.cnpj, v.estado, v.criado_em, p.nome_exibicao, p.avatar_url, u.texto, u.criada_em, v.estado <> 'recusado' and not u.da_escola
    from public.vendedores v join public.profiles p on p.id = v.user_id
    left join lateral (select m.texto, m.criada_em, m.da_escola from public.vendedor_mensagens m where m.vendedor = v.user_id order by m.criada_em desc limit 1) u on true
   where public.eh_admin()
   order by (v.estado = 'conversa') desc, u.criada_em desc;
$$;

create function public.curadoria_decidir(p_vendedor uuid, p_estado text) returns void
language plpgsql security definer set search_path = '' as $$
declare antes text;
begin
  if not public.eh_admin() then raise exception 'indisponivel' using errcode = '42501'; end if;
  if p_vendedor = auth.uid() then raise exception 'propria' using errcode = 'P0001'; end if;
  select estado into antes from public.vendedores where user_id = p_vendedor for update;
  if not found or p_estado not in ('conversa', 'aceito', 'recusado') then raise exception 'indisponivel' using errcode = 'P0001'; end if;
  if antes = p_estado then return; end if;
  update public.vendedores set estado = p_estado, decidido_em = now(), decidido_por = auth.uid() where user_id = p_vendedor;
  perform public.avisar_curadoria(p_vendedor,
    case p_estado when 'aceito' then 'A curadoria aceitou você' when 'recusado' then case antes when 'aceito' then 'Você não vende mais na Escola' else 'A curadoria respondeu ao seu pedido' end else 'A curadoria reabriu a conversa' end,
    case p_estado when 'aceito' then 'Você já pode pôr os seus produtos em Recomendações.' when 'recusado' then case antes when 'aceito' then 'Os seus produtos saíram de Recomendações.' else 'Desta vez o pedido não foi aceito.' end else 'Dá para continuar a conversa de onde parou.' end,
    '/recomendacoes/vender/conversa');
end $$;

-- ───────────────────────── os produtos deles ─────────────────────────
alter table public.loja_produtos
  add column vendedor uuid references public.vendedores on delete cascade,
  add column preco_centavos integer check (preco_centavos between 1 and 100000000),
  -- Tirado do ar por um ADM: quem vende não consegue pôr de volta.
  add column barrado boolean not null default false;
create index on public.loja_produtos (vendedor, criado_em desc) where vendedor is not null;

create function public.guardar_produto() returns trigger
language plpgsql set search_path = '' as $$
declare eu uuid := auth.uid();
begin
  if current_user <> 'authenticated' then return new; end if;
  if tg_op = 'UPDATE' then new.vendedor := old.vendedor;
  elsif new.vendedor is not null and new.vendedor <> eu then raise exception 'indisponivel' using errcode = '42501';
  end if;
  if public.eh_admin() then return new; end if;
  new.legado_id := null; new.botao := null; new.ordem := 0;
  if tg_op = 'UPDATE' then
    new.barrado := old.barrado; new.criado_em := old.criado_em;
  else
    new.barrado := false; new.criado_em := now();
    perform pg_advisory_xact_lock(hashtext('produto:' || eu::text));
    if (select count(*) from public.loja_produtos where vendedor = eu) >= 30 then raise exception 'muitos_produtos' using errcode = 'P0001'; end if;
  end if;
  if exists (select 1 from unnest(new.imagens) u where strpos(u, '/storage/v1/object/public/loja/vendedores/' || eu || '/') = 0) then
    raise exception 'foto_de_fora' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger guardar_produto before insert or update on public.loja_produtos for each row execute function public.guardar_produto();

drop policy "loja: membro vê publicados" on public.loja_produtos;
create policy "loja: membro vê publicados" on public.loja_produtos for select to authenticated using (
  public.eh_admin() or (public.eh_membro() and (vendedor = auth.uid() or (publicado and not barrado and (vendedor is null or public.vendedor_ativo(vendedor))))));
create policy "loja: quem vende cria" on public.loja_produtos for insert to authenticated with check (vendedor = auth.uid() and public.eh_membro() and public.vendedor_ativo(vendedor));
create policy "loja: quem vende altera" on public.loja_produtos for update to authenticated using (vendedor = auth.uid() and public.vendedor_ativo(vendedor)) with check (vendedor = auth.uid());
create policy "loja: quem vende apaga" on public.loja_produtos for delete to authenticated using (vendedor = auth.uid() and public.eh_membro());

create policy "loja: quem vende lê as suas fotos" on storage.objects for select to authenticated using (bucket_id = 'loja' and name like 'vendedores/' || auth.uid() || '/%');
create policy "loja: quem vende envia fotos" on storage.objects for insert to authenticated with check (bucket_id = 'loja' and name like 'vendedores/' || auth.uid() || '/%' and public.eh_membro() and public.vendedor_ativo(auth.uid()));
create policy "loja: quem vende apaga as suas fotos" on storage.objects for delete to authenticated using (bucket_id = 'loja' and name like 'vendedores/' || auth.uid() || '/%');

-- ───────────────────────── o Pix da Escola ─────────────────────────
create function public.pix_da_escola() returns table (tipo text, chave text, nome text)
language sql stable security definer set search_path = '' as $$
  select t.valor, c.valor, n.valor from public.config t join public.config c on c.chave = 'pix_chave' join public.config n on n.chave = 'pix_nome'
   where t.chave = 'pix_tipo' and public.eh_membro();
$$;
-- Todo ADM fica sabendo quando a chave que recebe as doações muda, e quem mudou.
create function public.definir_pix(p_tipo text, p_chave text, p_nome text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'indisponivel' using errcode = '42501'; end if;
  if p_chave is not null and (p_tipo is null or char_length(p_chave) not between 5 and 77 or char_length(btrim(coalesce(p_nome, ''))) not between 2 and 80) then
    raise exception 'invalido' using errcode = 'P0001';
  end if;
  if p_chave is not distinct from (select valor from public.config where chave = 'pix_chave')
     and btrim(p_nome) is not distinct from (select valor from public.config where chave = 'pix_nome') then return; end if;
  delete from public.config where chave in ('pix_tipo', 'pix_chave', 'pix_nome');
  if p_chave is not null then
    insert into public.config (chave, valor) values ('pix_tipo', p_tipo), ('pix_chave', p_chave), ('pix_nome', btrim(p_nome));
  end if;
  perform public.avisar_curadoria(p.id, case when p_chave is null then 'A chave Pix da Escola saiu do ar' else 'A chave Pix da Escola mudou' end,
      eu.nome_exibicao || ' mudou a chave que recebe as doações. Confira se está certa.', '/admin/recomendacoes')
    from public.profiles p, public.profiles eu where eu.id = auth.uid() and p.papel = 'admin' and not p.suspenso and p.id <> eu.id;
end $$;

revoke execute on function public.avisar_curadoria(uuid, text, text, text) from public, anon, authenticated;
revoke execute on function public.vendedor_ativo(uuid), public.vendedores_publicos(), public.curadoria_escrever(uuid, text), public.vender_cadastro(text, text, text, text),
  public.curadoria_mensagens(uuid), public.curadoria_lista(), public.curadoria_decidir(uuid, text), public.pix_da_escola(), public.definir_pix(text, text, text) from public, anon;
grant execute on function public.vendedor_ativo(uuid), public.vendedores_publicos(), public.curadoria_escrever(uuid, text), public.vender_cadastro(text, text, text, text),
  public.curadoria_mensagens(uuid), public.curadoria_lista(), public.curadoria_decidir(uuid, text), public.pix_da_escola(), public.definir_pix(text, text, text) to authenticated;

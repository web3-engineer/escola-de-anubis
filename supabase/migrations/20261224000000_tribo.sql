-- O Fórum vira a rede da tribo: perfil com interesses, publicações com foto, avisos de quem comentou ou seguiu, e
-- conversas de duas pessoas que só as duas leem.

-- ───────────────────────── perfil: bio e interesses ─────────────────────────
create function public.interesses_validos(lista text[]) returns boolean
language sql immutable set search_path = '' as $$
  select cardinality(lista) <= 12 and not exists (select 1 from unnest(lista) i where i is null or i !~ '^[a-z0-9-]{1,30}$');
$$;
alter table public.profiles
  add column bio text check (char_length(bio) <= 300),
  add column interesses text[] not null default '{}' check (public.interesses_validos(interesses));

-- Quem está suspenso também não troca a bio nem os interesses.
create or replace function public.proteger_perfil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and not public.eh_admin() then
    new.papel := old.papel;
    new.alquimia_status := old.alquimia_status;
    new.alquimia_salas := old.alquimia_salas;
    new.suspenso := old.suspenso;
    new.maior_18_em := old.maior_18_em;
    new.codinome := old.codinome;
    if old.rito_etapa = 'convite' then
      new.rito_etapa := 'convite';
    end if;
    if old.suspenso then
      new.nome_exibicao := old.nome_exibicao;
      new.avatar_url := old.avatar_url;
      new.bio := old.bio;
      new.interesses := old.interesses;
    end if;
    if not public.avatar_permitido(new.avatar_url, old.id) then
      new.avatar_url := old.avatar_url;
    end if;
  end if;
  return new;
end $$;

drop function public.perfil_publico(uuid);
create function public.perfil_publico(uid uuid)
returns table (id uuid, nome_exibicao text, avatar_url text, bio text, interesses text[], sol text, lua text, asc_signo text, capitulo smallint, publicacoes int, seguidores int, seguindo int)
language sql stable security definer set search_path = '' as $$
  select p.id, p.nome_exibicao, p.avatar_url, p.bio, p.interesses,
    case when (p.visibilidade ->> 'sol')::boolean then c.dados -> 'corpos' -> 'sol' ->> 'signo' end,
    case when (p.visibilidade ->> 'lua')::boolean then c.dados -> 'corpos' -> 'lua' ->> 'signo' end,
    case when (p.visibilidade ->> 'asc')::boolean then c.dados ->> 'ascSigno' end,
    case when (p.visibilidade ->> 'capitulo')::boolean then p.capitulo end,
    (select count(*)::int from public.posts x where x.autor = p.id and x.espaco = 'forum' and not x.oculto),
    (select count(*)::int from public.follows f where f.seguido = p.id),
    (select count(*)::int from public.follows f where f.seguidor = p.id)
  from public.profiles p
  left join public.charts c on c.user_id = p.id
  where p.id = uid and public.eh_membro();
$$;
revoke execute on function public.perfil_publico(uuid) from public, anon;
grant execute on function public.perfil_publico(uuid) to authenticated;

create function public.ha_bloqueio(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where (bloqueador = a and bloqueado = b) or (bloqueador = b and bloqueado = a));
$$;
revoke execute on function public.ha_bloqueio(uuid, uuid) from public, anon, authenticated;

-- Quem a pessoa pode encontrar. Só aparece quem já se apresentou (foto, bio, interesses ou publicação no Fórum): o nome
-- de quem apenas entrou na Escola não é listado. Sem termo, sugere quem ela ainda não segue, por interesses em comum.
create function public.membros_da_tribo(p_termo text default null, p_limite int default 12)
returns table (id uuid, nome_exibicao text, avatar_url text, interesses text[], em_comum int)
language sql stable security definer set search_path = '' as $$
  with eu as (select e.id, e.interesses from public.profiles e where e.id = auth.uid()),
  termo as (select nullif(replace(replace(replace(trim(coalesce(p_termo, '')), '\', '\\'), '%', '\%'), '_', '\_'), '') as t)
  select p.id, p.nome_exibicao, p.avatar_url, p.interesses,
         (select count(*)::int from unnest(p.interesses) i where i = any (eu.interesses))
    from public.profiles p, eu, termo
   where public.eh_membro() and p.id <> eu.id and not p.suspenso and p.rito_etapa = 'completo'
     and (p.avatar_url is not null or p.bio is not null or cardinality(p.interesses) > 0
          or exists (select 1 from public.posts x where x.autor = p.id and x.espaco = 'forum' and not x.oculto))
     and not public.ha_bloqueio(eu.id, p.id)
     and case when termo.t is null
              then not exists (select 1 from public.follows f where f.seguidor = eu.id and f.seguido = p.id)
              else p.nome_exibicao ilike '%' || termo.t || '%' end
   order by 5 desc, (select max(x.criado_em) from public.posts x where x.autor = p.id and x.espaco = 'forum') desc nulls last, p.criado_em desc
   limit least(greatest(coalesce(p_limite, 12), 1), 30);
$$;
revoke execute on function public.membros_da_tribo(text, int) from public, anon;
grant execute on function public.membros_da_tribo(text, int) to authenticated;

-- ───────────────────────── publicações ─────────────────────────
-- Uma foto pode falar sozinha: a legenda deixa de ser obrigatória (o servidor exige texto ou foto).
alter table public.posts drop constraint posts_texto_check;
alter table public.posts add constraint posts_texto_check check (char_length(texto) <= 8000);
alter table public.posts drop constraint posts_tipo_check;
alter table public.posts add constraint posts_tipo_check check (tipo in ('momento', 'relato3h', 'sonho', 'avistamento', 'reflexao', 'caderno'));
-- Largura ÷ altura, para a página guardar o lugar da foto antes de ela chegar.
alter table public.post_images add column proporcao real check (proporcao between 0.2 and 5);

-- Quem publicou cuida da própria conversa: pode apagar comentários dela.
create policy "comentários: dono da publicação apaga" on public.comments for delete using (
  public.eh_membro() and exists (select 1 from public.posts p where p.id = post_id and p.autor = auth.uid())
);

-- ───────────────────────── conversas ─────────────────────────
create table public.conversas (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references public.profiles on delete cascade,
  b uuid not null references public.profiles on delete cascade,
  iniciada_por uuid not null,
  -- pendente: quem recebeu ainda não disse se quer conversar. recusada: não quer.
  estado text not null default 'pendente' check (estado in ('pendente', 'aceita', 'recusada')),
  criada_em timestamptz not null default now(),
  ultima_em timestamptz not null default now(),
  vista_a timestamptz,
  vista_b timestamptz,
  check (a < b),
  check (iniciada_por in (a, b)),
  unique (a, b)
);
create index on public.conversas (b, ultima_em desc);
create index on public.conversas (a, ultima_em desc);
alter table public.conversas enable row level security;
-- Ninguém lê a tabela direto: quem começou não pode descobrir ali que foi recusado. Tudo passa pelas funções abaixo.
revoke all on public.conversas from anon, authenticated;

create table public.mensagens (
  id uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references public.conversas on delete cascade,
  autor uuid not null references public.profiles on delete cascade,
  texto text not null check (char_length(btrim(texto)) >= 1 and char_length(texto) <= 4000),
  criada_em timestamptz not null default clock_timestamp()
);
create index on public.mensagens (conversa_id, criada_em desc);
create index on public.mensagens (autor, criada_em desc);
alter table public.mensagens enable row level security;

create function public.participa(p_conversa uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.eh_membro() and exists (select 1 from public.conversas c where c.id = p_conversa and auth.uid() in (c.a, c.b));
$$;
revoke execute on function public.participa(uuid) from public, anon;
grant execute on function public.participa(uuid) to authenticated;

-- Só as duas pessoas leem: nem o admin. Escrever é só por mensagem_enviar.
create policy "mensagens: só os dois leem" on public.mensagens for select to authenticated using (public.participa(conversa_id));
create policy "mensagens: autor desfaz" on public.mensagens for delete to authenticated using (autor = auth.uid());
revoke all on public.mensagens from anon, authenticated;
grant select, delete on public.mensagens to authenticated;
alter publication supabase_realtime add table public.mensagens;

-- Envia para uma pessoa, abrindo a conversa se for a primeira vez. Quem não é seguido por ela manda um pedido: uma
-- mensagem só, até ela aceitar. Os erros saem com um nome curto que o servidor traduz.
create function public.mensagem_enviar(p_para uuid, p_texto text)
returns table (id uuid, conversa_id uuid, criada_em timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  c public.conversas;
  m public.mensagens;
begin
  if eu is null or not public.eh_membro() then raise exception 'sem_acesso' using errcode = '42501'; end if;
  if p_para is null or p_para = eu
     or not exists (select 1 from public.profiles p where p.id = p_para and not p.suspenso and p.rito_etapa = 'completo')
     or public.ha_bloqueio(eu, p_para) then
    raise exception 'indisponivel' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_texto, ''))) = 0 or char_length(p_texto) > 4000 then raise exception 'tamanho' using errcode = 'P0001'; end if;
  -- Um envio por vez de cada pessoa: os limites abaixo não podem ser furados por pedidos paralelos.
  perform pg_advisory_xact_lock(hashtext('mensagem:' || eu::text));
  if (select count(*) from public.mensagens x where x.autor = eu and x.criada_em > now() - interval '1 minute') >= 30 then
    raise exception 'devagar' using errcode = 'P0001';
  end if;

  select * into c from public.conversas x where x.a = least(eu, p_para) and x.b = greatest(eu, p_para) for update;
  if c.id is null then
    if (select count(*) from public.conversas x where x.iniciada_por = eu and x.criada_em > now() - interval '1 day') >= 20 then
      raise exception 'muitas_conversas' using errcode = 'P0001';
    end if;
    insert into public.conversas (a, b, iniciada_por, estado)
    values (least(eu, p_para), greatest(eu, p_para), eu,
            case when exists (select 1 from public.follows f where f.seguidor = p_para and f.seguido = eu) then 'aceita' else 'pendente' end)
    on conflict (a, b) do update set ultima_em = excluded.ultima_em
    returning * into c;
  end if;
  if c.estado <> 'aceita' then
    if c.iniciada_por = eu then
      -- Pendente ou recusada: a resposta é a mesma, para a recusa não ser anunciada.
      if exists (select 1 from public.mensagens x where x.conversa_id = c.id and x.autor = eu) then raise exception 'aguardando' using errcode = 'P0001'; end if;
      if c.estado = 'recusada' then raise exception 'aguardando' using errcode = 'P0001'; end if;
    else
      -- Quem recebeu respondeu: isso já é aceitar.
      update public.conversas x set estado = 'aceita' where x.id = c.id;
    end if;
  end if;

  insert into public.mensagens (conversa_id, autor, texto) values (c.id, eu, p_texto) returning * into m;
  update public.conversas x
     set ultima_em = m.criada_em,
         vista_a = case when x.a = eu then m.criada_em else x.vista_a end,
         vista_b = case when x.b = eu then m.criada_em else x.vista_b end
   where x.id = c.id returning * into c;
  -- Se a pessoa está com a conversa aberta agora, não há o que avisar.
  if coalesce(case when c.a = p_para then c.vista_a else c.vista_b end, '-infinity') < now() - interval '45 seconds' then
    insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
    select p_para, 'mensagem', case when c.estado = 'pendente' then 'Alguém quer conversar com você' else 'Mensagem nova' end,
           p.nome_exibicao || ' te escreveu.', '/mensagens/' || c.id, (now() at time zone 'America/Sao_Paulo')::date
      from public.profiles p where p.id = eu
    on conflict (user_id, tipo, href) where lida_em is null and tipo in ('mensagem', 'comentario', 'seguidor')
      do update set criada_em = now();
  end if;
  return query select m.id, m.conversa_id, m.criada_em;
end $$;

-- As conversas da pessoa, com a última mensagem e quantas ela não leu. Para quem começou, "recusada" aparece como pendente.
create function public.minhas_conversas(p_conversa uuid default null, p_com uuid default null)
returns table (id uuid, outro uuid, nome_exibicao text, avatar_url text, estado text, comecei boolean, bloqueada boolean, ultima_em timestamptz, ultimo_texto text, ultima_minha boolean, nao_lidas int, vista_pelo_outro timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id, o.id, o.nome_exibicao, o.avatar_url,
         case when c.estado = 'recusada' and c.iniciada_por = auth.uid() then 'pendente' else c.estado end,
         c.iniciada_por = auth.uid(), public.ha_bloqueio(c.a, c.b), c.ultima_em, left(u.texto, 140), u.autor = auth.uid(),
         (select count(*)::int from public.mensagens x where x.conversa_id = c.id and x.autor <> auth.uid()
            and x.criada_em > coalesce(case when c.a = auth.uid() then c.vista_a else c.vista_b end, '-infinity')),
         case when c.estado = 'aceita' then case when c.a = auth.uid() then c.vista_b else c.vista_a end end
    from public.conversas c
    join public.profiles o on o.id = case when c.a = auth.uid() then c.b else c.a end
    left join lateral (select x.texto, x.autor from public.mensagens x where x.conversa_id = c.id order by x.criada_em desc limit 1) u on true
   where public.eh_membro() and auth.uid() in (c.a, c.b)
     and (p_conversa is null or c.id = p_conversa) and (p_com is null or o.id = p_com)
     -- A lista geral esconde o que a pessoa recusou ou bloqueou, e conversa sem nenhuma mensagem.
     and (p_conversa is not null or p_com is not null
          or (u.autor is not null and not public.bloqueado_por_mim(o.id) and (c.estado <> 'recusada' or c.iniciada_por = auth.uid())))
   order by c.ultima_em desc
   limit 100;
$$;

create function public.conversa_vista(p_conversa uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.participa(p_conversa) then return; end if;
  update public.conversas c
     set vista_a = case when c.a = auth.uid() then clock_timestamp() else c.vista_a end,
         vista_b = case when c.b = auth.uid() then clock_timestamp() else c.vista_b end
   where c.id = p_conversa;
  update public.notificacoes set lida_em = now()
   where user_id = auth.uid() and tipo = 'mensagem' and href = '/mensagens/' || p_conversa and lida_em is null;
end $$;

-- Só quem recebeu o pedido responde a ele.
create function public.conversa_responder(p_conversa uuid, p_aceitar boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.participa(p_conversa) then return false; end if;
  update public.conversas c set estado = case when p_aceitar then 'aceita' else 'recusada' end
   where c.id = p_conversa and c.iniciada_por <> auth.uid() and c.estado <> 'aceita';
  if not found then return false; end if;
  update public.notificacoes set lida_em = now()
   where user_id = auth.uid() and tipo = 'mensagem' and href = '/mensagens/' || p_conversa and lida_em is null;
  return true;
end $$;
revoke execute on function public.mensagem_enviar(uuid, text), public.minhas_conversas(uuid, uuid), public.conversa_vista(uuid), public.conversa_responder(uuid, boolean) from public, anon;
grant execute on function public.mensagem_enviar(uuid, text), public.minhas_conversas(uuid, uuid), public.conversa_vista(uuid), public.conversa_responder(uuid, boolean) to authenticated;

-- "Digitando…": um sinal que passa pelo canal da conversa e não é guardado. Só as duas pessoas entram no canal.
create policy "conversa: ouvir o canal" on realtime.messages for select to authenticated using (
  extension = 'broadcast' and realtime.topic() ~ '^conversa:[0-9a-f-]{36}$' and public.participa(substr(realtime.topic(), 10)::uuid)
);
create policy "conversa: sinalizar no canal" on realtime.messages for insert to authenticated with check (
  extension = 'broadcast' and realtime.topic() ~ '^conversa:[0-9a-f-]{36}$' and public.participa(substr(realtime.topic(), 10)::uuid)
);

-- ───────────────────────── avisos ─────────────────────────
alter table public.notificacoes drop constraint notificacoes_tipo_check;
alter table public.notificacoes add constraint notificacoes_tipo_check
  check (tipo in ('ritual','ceu','forum','loja','comunicado','balanca','conta','recuperacao','afiliados','estudo','mensagem','comentario','seguidor'));
drop index public.notificacoes_um_por_dia;
create unique index notificacoes_um_por_dia on public.notificacoes (user_id, tipo, dia)
  where tipo not in ('comunicado', 'estudo', 'mensagem', 'comentario', 'seguidor');
-- Dez comentários na mesma publicação, ou dez mensagens na mesma conversa, são um aviso só até a pessoa abrir.
create unique index notificacoes_um_por_assunto on public.notificacoes (user_id, tipo, href)
  where lida_em is null and tipo in ('mensagem', 'comentario', 'seguidor');
drop index public.notificacoes_estudo_sem_push;
create index notificacoes_sem_push on public.notificacoes (criada_em)
  where tipo in ('estudo', 'mensagem', 'comentario', 'seguidor') and push_em is null;

create function public.avisar_comentario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
  select p.autor, 'comentario', 'Comentaram na sua publicação', q.nome_exibicao || ' comentou.', '/forum/p/' || p.id, (now() at time zone 'America/Sao_Paulo')::date
    from public.posts p join public.profiles q on q.id = new.autor
   where p.id = new.post_id and p.autor <> new.autor and not public.ha_bloqueio(p.autor, new.autor)
  on conflict (user_id, tipo, href) where lida_em is null and tipo in ('mensagem', 'comentario', 'seguidor')
    do update set corpo = excluded.corpo, criada_em = now();
  return new;
end $$;
create trigger avisar_comentario after insert on public.comments for each row execute function public.avisar_comentario();

create function public.avisar_seguidor() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notificacoes (user_id, tipo, titulo, corpo, href, dia)
  select new.seguido, 'seguidor', 'Alguém começou a te seguir', q.nome_exibicao || ' agora segue você.', '/membro/' || new.seguidor, (now() at time zone 'America/Sao_Paulo')::date
    from public.profiles q
   where q.id = new.seguidor and not public.ha_bloqueio(new.seguido, new.seguidor)
     -- Seguir, deixar de seguir e seguir de novo não vira uma chuva de avisos.
     and not exists (select 1 from public.notificacoes n where n.user_id = new.seguido and n.tipo = 'seguidor'
                       and n.href = '/membro/' || new.seguidor and n.criada_em > now() - interval '7 days')
  on conflict (user_id, tipo, href) where lida_em is null and tipo in ('mensagem', 'comentario', 'seguidor') do nothing;
  return new;
end $$;
create trigger avisar_seguidor after insert on public.follows for each row execute function public.avisar_seguidor();

-- Publicação apagada leva junto o aviso que apontava para ela.
create function public.limpar_avisos_do_post() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notificacoes where user_id = old.autor and tipo = 'comentario' and href = '/forum/p/' || old.id;
  return old;
end $$;
create trigger limpar_avisos_do_post after delete on public.posts for each row execute function public.limpar_avisos_do_post();
revoke execute on function public.avisar_comentario(), public.avisar_seguidor(), public.limpar_avisos_do_post() from public, anon, authenticated;

-- A opção existia no banco sem nunca ter aparecido na tela: ninguém a desligou. Fica desligada só para quem desligou tudo.
alter table public.notificacao_preferencias alter column forum_ativo set default true;
update public.notificacao_preferencias set forum_ativo = true where lembrete_ativo or ceu_ativo or loja_ativo;

-- ───────────────────────── denúncia de mensagem ─────────────────────────
-- A denúncia leva o texto e o autor: o cuidador julga sem abrir a conversa, e desfazer a mensagem não apaga a prova.
alter table public.reports drop constraint reports_alvo_tipo_check;
alter table public.reports add constraint reports_alvo_tipo_check check (alvo_tipo in ('post', 'comment', 'membro', 'mensagem'));
alter table public.reports add column trecho text, add column alvo_autor uuid references public.profiles on delete set null;
create function public.completar_denuncia() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.trecho := null;
  new.alvo_autor := null;
  if new.alvo_tipo = 'mensagem' then
    select m.texto, m.autor into new.trecho, new.alvo_autor from public.mensagens m
     where m.id = new.alvo_id and m.autor <> new.autor and public.participa(m.conversa_id);
    if new.alvo_autor is null then raise exception 'mensagem indisponível' using errcode = '42501'; end if;
  end if;
  return new;
end $$;
create trigger completar_denuncia before insert on public.reports for each row execute function public.completar_denuncia();
revoke execute on function public.completar_denuncia() from public, anon, authenticated;

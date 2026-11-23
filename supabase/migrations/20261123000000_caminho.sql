-- O Caminho do Desperto: provas marcadas e travessias (Pesagem do Coração). Só o dono lê; nem o admin enxerga.
-- Sem placar, sem sequência, sem comparação entre pessoas.

-- ───────────────────────── provas ─────────────────────────
-- O conteúdo das provas vive no código (lib/caminho/portas.ts); aqui fica só o que a pessoa marcou.
create table public.caminho_provas (
  user_id uuid not null references public.profiles on delete cascade,
  capitulo smallint not null check (capitulo between 1 and 7),
  prova text not null check (prova ~ '^[a-z0-9-]{1,40}$'),
  feito_em timestamptz not null default now(),
  primary key (user_id, capitulo, prova)
);
alter table public.caminho_provas enable row level security;
create policy "caminho provas: dono lê" on public.caminho_provas for select using (user_id = auth.uid());
create policy "caminho provas: dono marca" on public.caminho_provas for insert with check (user_id = auth.uid());
create policy "caminho provas: dono desmarca" on public.caminho_provas for delete using (user_id = auth.uid());
revoke all on public.caminho_provas from anon, authenticated;
grant select, insert, delete on public.caminho_provas to authenticated;

-- ───────────────────────── travessias ─────────────────────────
-- Uma por porta. O INSERT só acontece por caminho_atravessar (sem policy de insert).
create table public.caminho_travessias (
  user_id uuid not null references public.profiles on delete cascade,
  capitulo smallint not null check (capitulo between 1 and 7),
  -- As três respostas da Pesagem, em ordem.
  respostas jsonb not null check (jsonb_typeof(respostas) = 'array' and jsonb_array_length(respostas) = 3 and pg_column_size(respostas) <= 20000),
  atravessado_em timestamptz not null default now(),
  primary key (user_id, capitulo)
);
alter table public.caminho_travessias enable row level security;
create policy "caminho travessias: dono lê" on public.caminho_travessias for select using (user_id = auth.uid());
create policy "caminho travessias: dono apaga" on public.caminho_travessias for delete using (user_id = auth.uid());
revoke all on public.caminho_travessias from anon, authenticated;
grant select, delete on public.caminho_travessias to authenticated;

-- Grava a Pesagem e abre a porta seguinte num passo só.
-- `de` precisa ser o capítulo atual: um segundo envio (duplo clique, aba antiga) não pula duas portas.
-- As provas são conferidas pela Server Action; quem chamar a função direto não ganha nada que já não tenha,
-- porque o próprio membro pode mudar o capítulo no perfil (spec §7.2.2).
create or replace function public.caminho_atravessar(de smallint, respostas jsonb) returns smallint
language plpgsql security definer set search_path = '' as $$
declare
  atual smallint;
begin
  if auth.uid() is null then raise exception 'caminho_nao_autorizado'; end if;
  select coalesce(p.capitulo, 1) into atual
    from public.profiles p
   where p.id = auth.uid() and p.rito_etapa = 'completo' and not p.suspenso
   for update;
  if not found then raise exception 'caminho_nao_autorizado'; end if;
  if atual <> de then raise exception 'caminho_fora_de_lugar'; end if;

  begin
    insert into public.caminho_travessias (user_id, capitulo, respostas) values (auth.uid(), de, respostas);
  exception when unique_violation then
    raise exception 'caminho_ja_atravessada';
  end;

  if de < 7 then
    update public.profiles set capitulo = de + 1 where id = auth.uid();
  end if;
  -- As provas da porta pesada ficam no histórico do membro, mas não importam mais.
  return least(de + 1, 7)::smallint;
end $$;
revoke execute on function public.caminho_atravessar(smallint, jsonb) from public, anon;
grant execute on function public.caminho_atravessar(smallint, jsonb) to authenticated;

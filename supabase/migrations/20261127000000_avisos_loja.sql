-- Recomendações da loja são opcionais e nunca ativadas automaticamente.
alter table public.notificacao_preferencias add column loja_ativo boolean not null default false;
alter table public.notificacoes drop constraint notificacoes_tipo_check;
alter table public.notificacoes add constraint notificacoes_tipo_check check (tipo in ('ritual', 'ceu', 'forum', 'loja'));

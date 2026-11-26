-- Novas preferências recebem sugestões por padrão; uma escolha explícita continua valendo.
alter table public.notificacao_preferencias alter column loja_ativo set default true;
-- Estas linhas são anteriores ao lançamento da opção e, portanto, ainda não refletem uma escolha dela.
update public.notificacao_preferencias
set loja_ativo = true
where loja_ativo = false and atualizado_em < '2026-11-26 20:18:58+00'::timestamptz;

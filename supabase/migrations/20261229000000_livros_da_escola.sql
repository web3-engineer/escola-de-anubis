-- Livros da Escola: o admin põe um livro na Biblioteca e todos os membros leem.
-- Um livro sem dono (user_id nulo) é da Escola: não some se a conta de quem o colocou for apagada.
alter table public.livros_pessoais alter column user_id drop not null;
-- A prateleira da Biblioteca (lib/biblioteca/estantes.ts). Só os livros da Escola têm uma.
alter table public.livros_pessoais add column estante text check (estante ~ '^[a-z]{2,20}$');
alter table public.livros_pessoais add constraint livros_escola_tem_estante check ((user_id is null) = (estante is not null));
-- O mesmo livro do acervo entra uma vez só na Biblioteca de todos.
create unique index livros_escola_acervo on public.livros_pessoais (origem_id) where user_id is null;

create policy "livros: membro lê os da Escola" on public.livros_pessoais for select using (user_id is null and public.eh_membro());
create policy "livros: admin acerta os da Escola" on public.livros_pessoais for update using (user_id is null and public.eh_admin()) with check (user_id is null and public.eh_admin());
create policy "livros: admin tira os da Escola" on public.livros_pessoais for delete using (user_id is null and public.eh_admin());
grant update (estante) on public.livros_pessoais to authenticated;

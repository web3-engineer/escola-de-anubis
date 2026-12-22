-- Administrador que já enviou comunicado também pode apagar a própria conta: o comunicado fica, sem autor.
alter table public.comunicados_admin alter column autor drop not null;
alter table public.comunicados_admin drop constraint comunicados_admin_autor_fkey;
alter table public.comunicados_admin add constraint comunicados_admin_autor_fkey
  foreign key (autor) references public.profiles(id) on delete set null;

import Link from "next/link";
import { EditarPerfil } from "@/components/forum/EditarPerfil";
import { meuAutor } from "@/lib/forum/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Editar perfil" };

export default async function Editar() {
  const s = await exigirMembro();
  const eu = await meuAutor(s);
  return (
    <div className="mx-auto max-w-[34rem]">
      <Link href={`/membro/${eu.id}`} className="text-sm text-cinza hover:text-pergaminho">← Meu perfil</Link>
      <h1 className="mt-3 mb-6 font-titulo text-[1.9rem] text-ouro">Editar perfil</h1>
      <EditarPerfil eu={eu} bio={s.perfil.bio ?? ""} interesses={s.perfil.interesses ?? []} links={s.perfil.links ?? []} />
    </div>
  );
}

import Link from "next/link";
import { Pessoas } from "@/components/forum/Pessoas";
import { pessoasDaTribo } from "@/lib/forum/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Gente da tribo" };

export default async function PaginaPessoas() {
  const s = await exigirMembro();
  const sugestoes = await pessoasDaTribo(s, undefined, 30);
  const meus = s.perfil.interesses ?? [];
  return (
    <div className="mx-auto max-w-[34rem]">
      <Link href="/forum" className="text-sm text-cinza hover:text-pergaminho">← Fórum</Link>
      <h1 className="mt-3 mb-5 font-titulo text-[1.9rem] text-ouro">Gente da tribo</h1>
      {meus.length === 0 && <p className="mb-5 font-leitura text-lg text-pergaminho/95"><Link href="/perfil/editar" className="text-ouro underline underline-offset-4">Conte o que você ama estudar</Link> e as sugestões passam a combinar com você.</p>}
      <Pessoas sugestoes={sugestoes} meus={meus} />
    </div>
  );
}

import Link from "next/link";
import { EstudosForum } from "@/components/estudos/EstudosForum";
import { modulos, videosCanal } from "@/lib/estudos/consultas";
import { podePublicar } from "@/lib/forum/casa";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Aulas e vídeos" };

export default async function Aulas({ searchParams }: PageProps<"/forum/aulas">) {
  const s = await exigirMembro();
  const { video } = await searchParams;
  const [estudos, videos] = await Promise.all([modulos(s.supabase), videosCanal()]);
  return (
    <div>
      <Link href="/forum" className="text-sm text-cinza hover:text-pergaminho">← Fórum</Link>
      <h1 className="mt-3 mb-6 font-titulo text-[1.9rem] text-ouro">Aulas e vídeos</h1>
      <EstudosForum publica={podePublicar(s.perfil)} modulos={estudos} videos={videos} videoSelecionado={typeof video === "string" ? video : undefined} />
    </div>
  );
}

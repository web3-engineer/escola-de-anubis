import Link from "next/link";
import { Editor } from "@/components/forum/Editor";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Novo relato" };

export default async function Novo({ searchParams }: { searchParams: Promise<{ tipo?: string; texto?: string }> }) {
  const s = await exigirMembro();
  const { tipo, texto } = await searchParams;
  return (
    <div>
      <Link href="/forum" className="text-sm text-cinza hover:text-pergaminho">← Fórum</Link>
      <h1 className="mt-3 mb-6 font-titulo text-[1.9rem] tracking-[0.04em] text-ouro">Novo relato</h1>
      <Editor userId={s.user.id} tipos={["relato3h", "sonho", "avistamento", "reflexao"]} inicial={{ tipo, texto: texto?.slice(0, 2000) }} />
    </div>
  );
}

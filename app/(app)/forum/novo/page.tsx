import Link from "next/link";
import { Editor } from "@/components/forum/Editor";
import { lerPagina } from "@/lib/caderno/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Novo relato" };

export default async function Novo({ searchParams }: { searchParams: Promise<{ tipo?: string; texto?: string; de?: string }> }) {
  const s = await exigirMembro();
  const { tipo, texto, de } = await searchParams;
  // "Levar ao Fórum" do caderno: o texto vem do banco (página do próprio membro), inteiro e nunca pela URL.
  const pagina = de && /^[0-9a-f-]{36}$/i.test(de) ? await lerPagina(s.supabase, s.user.id, de) : null;
  const inicial = pagina ? { tipo: "reflexao", texto: pagina.texto } : { tipo, texto: texto?.slice(0, 2000) };
  return (
    <div>
      <Link href="/forum" className="text-sm text-cinza hover:text-pergaminho">← Fórum</Link>
      <h1 className="mt-3 mb-6 font-titulo text-[1.9rem] tracking-[0.04em] text-ouro">Novo relato</h1>
      <Editor userId={s.user.id} tipos={["relato3h", "sonho", "avistamento", "reflexao"]} inicial={inicial} />
    </div>
  );
}

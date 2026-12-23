import Link from "next/link";
import { Publicar } from "@/components/forum/Publicar";
import { lerPagina } from "@/lib/caderno/consultas";
import { meuAutor } from "@/lib/forum/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Publicar" };

export default async function Novo({ searchParams }: { searchParams: Promise<{ tipo?: string; texto?: string; de?: string }> }) {
  const s = await exigirMembro();
  const { tipo, texto, de } = await searchParams;
  // "Levar ao Fórum" do caderno: o texto vem do banco (página do próprio membro), inteiro e nunca pela URL.
  const [pagina, eu] = await Promise.all([de && /^[0-9a-f-]{36}$/i.test(de) ? lerPagina(s.supabase, s.user.id, de) : null, meuAutor(s)]);
  const inicial = pagina ? { tipo: "reflexao", texto: pagina.texto } : { tipo, texto: texto?.slice(0, 2000) };
  return (
    <div>
      <div className="mx-auto max-w-[34rem]">
        <Link href="/forum" className="text-sm text-cinza hover:text-pergaminho">← Fórum</Link>
        <h1 className="mt-3 mb-5 font-titulo text-[1.9rem] text-ouro">Publicar</h1>
      </div>
      <Publicar eu={eu} inicial={inicial} />
    </div>
  );
}

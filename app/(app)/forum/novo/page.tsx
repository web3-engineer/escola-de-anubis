import Link from "next/link";
import { redirect } from "next/navigation";
import { Publicar } from "@/components/forum/Publicar";
import { lerPagina } from "@/lib/caderno/consultas";
import { falaNoFeed, podePublicar } from "@/lib/forum/casa";
import { meuAutor } from "@/lib/forum/consultas";
import { liveLigada } from "@/lib/live/servidor";
import { contaNefertite } from "@/lib/nefertite/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Publicar" };

export default async function Novo({ searchParams }: { searchParams: Promise<{ tipo?: string; texto?: string; de?: string }> }) {
  const s = await exigirMembro();
  if (!podePublicar(s.perfil)) redirect("/forum");
  if (s.perfil.voz) redirect("/admin/mural");
  const { tipo, texto, de } = await searchParams;
  // "Levar ao Fórum" do caderno: o texto vem do banco (página do próprio membro), inteiro e nunca pela URL.
  const [pagina, eu, nefertite] = await Promise.all([de && /^[0-9a-f-]{36}$/i.test(de) ? lerPagina(s.supabase, s.user.id, de) : null, meuAutor(s), contaNefertite(s)]);
  const inicial = pagina ? { tipo: "reflexao", texto: pagina.texto } : { tipo, texto: texto?.slice(0, 2000) };
  return (
    <div>
      <div className="mx-auto max-w-[34rem]">
        <Link href="/forum" className="text-sm text-cinza hover:text-pergaminho">← Fórum</Link>
        <div className="mt-3 mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-titulo text-[1.9rem] text-ouro">Publicar</h1>
          {liveLigada() && !s.perfil.suspenso && <Link href="/live/nova" className="flex h-11 items-center rounded-full border border-bronze/50 px-4 font-titulo text-[0.95rem] text-pergaminho hover:border-ouro hover:text-ouro">Fazer uma live</Link>}
        </div>
        <p className="-mt-2 mb-5 text-[0.95rem] text-cinza">{falaNoFeed(s.perfil) ? "Vai para o feed principal, que toda a tribo vê, com o seu nome." : "Vai para o seu perfil e para quem te segue. Não aparece no feed da Escola."}{nefertite && <> <Link href="/admin/nefertite" className="text-ouro underline-offset-4 hover:underline">Publicar como Nefertite</Link></>}</p>
      </div>
      <Publicar eu={eu} inicial={inicial} />
    </div>
  );
}

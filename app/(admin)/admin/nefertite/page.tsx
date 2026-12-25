import Link from "next/link";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { Feed } from "@/components/forum/Feed";
import { Publicar } from "@/components/forum/Publicar";
import { CriarNefertite } from "@/components/nefertite/CriarNefertite";
import { EditarNefertite } from "@/components/nefertite/EditarNefertite";
import { Painel } from "@/components/ui/Painel";
import { carregarFeed, meuAutor } from "@/lib/forum/consultas";
import { contaNefertite } from "@/lib/nefertite/consultas";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Nefertite · Admin" };

/** Nefertite não tem senha que alguém saiba: qualquer ADM fala por ela daqui. */
export default async function Nefertite() {
  const s = await exigirAdmin();
  const ela = await contaNefertite(s);
  const [eu, posts] = ela ? await Promise.all([meuAutor(s), carregarFeed(s, { espaco: "forum", autor: ela.id })]) : [null, []];
  return (
    <div>
      <h1 className="mb-6 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Nefertite</h1>
      <NavAdmin atual="/admin/nefertite" />
      <p className="mb-8 max-w-[60ch] font-leitura text-xl text-pergaminho/95">Qualquer ADM publica aqui em nome de Nefertite. Sai no feed principal do Fórum com o nome e a foto dela, sem dizer quem escreveu.</p>
      {!ela || !eu ? <CriarNefertite /> : (
        <>
          {ela.suspenso ? <Painel><p className="font-leitura text-lg text-pergaminho/95">A conta Nefertite está suspensa e não publica.</p></Painel> : <Publicar eu={eu} voz={{ nome: "Nefertite", ela }} />}
          <div className="mx-auto mt-12 max-w-[34rem]">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-titulo text-xl text-ouro">O perfil dela</h2>
              <Link href={`/membro/${ela.id}`} className="py-1 text-ouro underline-offset-4 hover:underline">Ver como a tribo vê</Link>
            </div>
            <EditarNefertite pasta={s.user.id} avatar={ela.avatar_url} bio={ela.bio ?? ""} />
          </div>
          <h2 className="mx-auto mt-12 mb-5 max-w-[34rem] font-titulo text-xl text-ouro">Já publicado</h2>
          <Feed posts={posts} espaco="forum" autor={ela.id} vazio="Nefertite ainda não publicou." />
        </>
      )}
    </div>
  );
}

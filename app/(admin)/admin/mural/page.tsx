import Link from "next/link";
import { ContaAnubis } from "@/components/admin/ContaAnubis";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { Feed } from "@/components/forum/Feed";
import { Publicar } from "@/components/forum/Publicar";
import { Painel } from "@/components/ui/Painel";
import { carregarFeed, meuAutor } from "@/lib/forum/consultas";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Mural do Anúbis · Admin" };

/** De onde Anúbis fala à tribo. */
export default async function Mural() {
  const s = await exigirAdmin();
  const { data: voz } = await s.supabase.from("profiles").select("id, codinome, rito_etapa").eq("voz", true).maybeSingle<{ id: string; codinome: string | null; rito_etapa: string }>();
  const souEu = voz?.id === s.user.id;
  const pronto = souEu && s.perfil.rito_etapa === "completo";
  const [eu, posts] = pronto ? await Promise.all([meuAutor(s), carregarFeed(s, { espaco: "forum", autor: s.user.id })]) : [null, []];
  return (
    <div>
      <h1 className="mb-6 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Mural do Anúbis</h1>
      <NavAdmin atual="/admin/mural" />
      <p className="mb-8 max-w-[60ch] font-leitura text-xl text-pergaminho/95">O que Anúbis publica aqui sai no feed principal do Fórum, e a tribo recebe um aviso. A tribo lê, ressoa e comenta; publicar lá é só dos ADMs, d’A Testemunha e de Nefertite.</p>
      {!voz && <ContaAnubis euSou={s.perfil.codinome ?? s.perfil.nome_exibicao} existe={false} />}
      {voz && !souEu && (
        <>
          <Painel><p className="font-leitura text-lg text-pergaminho/95">Quem fala como Anúbis é a conta <strong>{voz.codinome}</strong>. Entre com ela para publicar.</p></Painel>
          <details className="mt-6"><summary className="cursor-pointer py-2 text-cinza hover:text-pergaminho">Trocar a conta Anúbis</summary><div className="mt-4"><ContaAnubis euSou={s.perfil.codinome ?? s.perfil.nome_exibicao} existe /></div></details>
        </>
      )}
      {souEu && !pronto && <Painel><p className="font-leitura text-lg text-pergaminho/95">Falta o rito desta conta (o céu do nascimento) para Anúbis publicar.</p><Link href="/rito/nascimento" className="mt-3 inline-block text-ouro hover:underline">Fazer o rito agora</Link></Painel>}
      {pronto && eu && (
        <>
          <Publicar eu={eu} voz={{ nome: "Anúbis" }} />
          <p className="mx-auto mt-3 max-w-[34rem] text-center text-sm text-cinza">A tribo recebe um aviso por dia, no máximo.</p>
          <h2 className="mx-auto mt-12 mb-5 max-w-[34rem] font-titulo text-xl text-ouro">Já publicado</h2>
          <Feed posts={posts} espaco="forum" autor={s.user.id} vazio="Nada publicado ainda." />
        </>
      )}
    </div>
  );
}

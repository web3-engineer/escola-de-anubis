import Link from "next/link";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { Estante } from "@/components/biblioteca/Estante";
import { AcervoLivre } from "@/components/livros/AcervoLivre";
import { ColocarLivro } from "@/components/livros/ColocarLivro";
import { porEstante } from "@/lib/biblioteca/estantes";
import { livrosDaEscola, meusLivros } from "@/lib/livros/obra";
import { naBiblioteca, naEstante } from "@/lib/livros/tipos";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Admin · Livros" };

/** O admin põe livros na Biblioteca de todos: um arquivo dele ou um do acervo livre. */
export default async function AdminLivros({ searchParams }: PageProps<"/admin/livros">) {
  const sp = await searchParams;
  const s = await exigirAdmin();
  const [postos, meus] = await Promise.all([livrosDaEscola(s.supabase), meusLivros(s.supabase, s.user.id)]);
  return (
    <div>
      <h1 className="mb-6 font-titulo text-3xl text-ouro">Livros da Biblioteca</h1>
      <NavAdmin atual="/admin/livros" />
      <div className="space-y-12">
        <section aria-label="Pôr um livro na Biblioteca">
          <p className="mb-5 font-leitura text-lg text-pergaminho/90">O livro que você puser aqui fica na <Link href="/biblioteca#livros" className="text-ouro underline underline-offset-4">Biblioteca</Link>, e todos os membros podem ler e ouvir.</p>
          <ColocarLivro escola />
        </section>

        {meus.length > 0 && (
          <section>
            <p className="mb-5 font-leitura text-lg text-pergaminho/90">Estes estão só na sua estante. Toque no nome do livro para pô-lo na Biblioteca de todos.</p>
            <Estante nome="Só você vê" livros={meus.map(naEstante)} />
          </section>
        )}

        <AcervoLivre sp={sp} raiz="/admin/livros" jaTem={postos} escola />

        {postos.length > 0 && (
          <section>
            <h2 className="font-titulo text-[1.4rem] text-ouro">Já na Biblioteca</h2>
            <p className="mt-1 mb-6 font-leitura text-lg text-pergaminho/95 italic">Toque no nome do livro para acertar o título, mudar de estante ou tirar.</p>
            <div className="space-y-10">
              {porEstante(postos.map(naBiblioteca)).map((e) => <Estante key={e.slug} nome={e.nome} livros={e.livros} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

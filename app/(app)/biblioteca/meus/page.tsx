import Link from "next/link";
import { Estante } from "@/components/biblioteca/Estante";
import { AcervoLivre } from "@/components/livros/AcervoLivre";
import { ColocarLivro } from "@/components/livros/ColocarLivro";
import { meusLivros } from "@/lib/livros/obra";
import { naEstante } from "@/lib/livros/tipos";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Meus livros" };

export default async function MeusLivros({ searchParams }: PageProps<"/biblioteca/meus">) {
  const sp = await searchParams;
  const s = await exigirMembro();
  const meus = await meusLivros(s.supabase, s.user.id);
  return (
    <div className="space-y-12">
      <header>
        <Link href="/biblioteca" className="text-sm text-cinza hover:text-pergaminho">← Biblioteca</Link>
        <h1 className="mt-2 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Meus livros</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">Leia, ouça e anote os seus livros aqui, como os da Escola.</p>
      </header>

      <section aria-label="Colocar um livro">
        <ColocarLivro />
        <p className="mt-3 text-sm text-cinza">Só você vê os livros que coloca aqui. Use os que são seus ou de domínio público.</p>
        {s.perfil.papel === "admin" && <p className="mt-2 text-pergaminho">Para todos lerem, <Link href="/admin/livros" className="text-ouro underline underline-offset-4">ponha o livro na Biblioteca da Escola</Link>.</p>}
      </section>

      {meus.length > 0 && <Estante nome="Na sua estante" livros={meus.map(naEstante)} />}

      <AcervoLivre sp={sp} raiz="/biblioteca/meus" jaTem={meus} />
    </div>
  );
}

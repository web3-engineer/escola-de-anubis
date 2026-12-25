import Link from "next/link";
import { IndiceNotas } from "@/components/caderno/IndiceNotas";
import { NovaNota } from "@/components/caderno/NovaNota";
import { notasDeCartas, todasAsPaginas } from "@/lib/caderno/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Meu caderno" };

export default async function MeuCaderno() {
  const s = await exigirMembro();
  const [paginas, cartas] = await Promise.all([todasAsPaginas(s.supabase, s.user.id), notasDeCartas(s.supabase, s.user.id)]);
  const notas = [...paginas, ...cartas];
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm">
            <Link href="/selo" className="text-cinza hover:text-pergaminho">← Meu Mapa Astral</Link>
          </p>
          <h1 className="mt-2 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Meu caderno</h1>
          <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">O que você escreveu nos livros, nas cartas e fora deles. Só você lê.</p>
        </div>
        <NovaNota />
      </header>
      {notas.length === 0 ? <p className="font-leitura text-lg text-cinza italic">Seu caderno está em branco. Escreva a primeira nota.</p> : <IndiceNotas notas={notas} />}
    </div>
  );
}

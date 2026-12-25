import Link from "next/link";
import { TresCartas } from "@/components/jogos/TresCartas";
import { listarCartas } from "@/lib/conteudo/tarot";
import { cartasTiradas } from "@/lib/ritual/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Tiragem de três cartas" };

/** Passado, presente e futuro, no jogo em Unity. É livre: não conta como o ritual do dia nem abre cartas no Códice. */
export default async function TresCartasPage() {
  const s = await exigirMembro();
  const tiradas = await cartasTiradas(s.supabase);
  const cartas = listarCartas().map(({ n, slug, titulo, arte }) => ({ n, slug, titulo, arte }));
  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm">
          <Link href="/oraculo" className="text-cinza hover:text-pergaminho">← Oráculo</Link>
        </p>
        <h1 className="mt-2 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Tiragem de três cartas</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95">Passado, presente e futuro. Tire quantas vezes quiser: o ritual do dia continua à parte.</p>
      </header>
      <TresCartas cartas={cartas} noCodice={[...tiradas.keys()]} />
    </div>
  );
}

import Link from "next/link";
import { CartaArte } from "@/components/mesa/CartaArte";
import { Estrela8 } from "@/components/ornamentos/Estrela8";
import { listarCartas } from "@/lib/conteudo/tarot";
import { cartasTiradas } from "@/lib/ritual/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Códice do Tarô de Anúbis" };

/** As 22 cartas. As que já saíram aparecem inteiras; as demais, em silhueta, sem nome nem texto. */
export default async function Codice() {
  const s = await exigirMembro();
  const tiradas = await cartasTiradas(s.supabase);
  const cartas = listarCartas();
  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm">
          <Link href="/ritual" className="text-cinza hover:text-pergaminho">← Ritual de hoje</Link>
        </p>
        <h1 className="mt-2 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Códice</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">
          {tiradas.size} de {cartas.length} cartas reveladas. Cada uma aparece quando sai no seu ritual.
        </p>
      </header>

      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {cartas.map((c) =>
          tiradas.has(c.n) ? (
            <li key={c.n}>
              <Link href={`/ritual/codice/${c.n}`} className="group block">
                <div className="aspect-[2/3] border border-ouro/60 bg-carvao transition-colors group-hover:border-ouro">
                  <CartaArte carta={c} />
                </div>
                <p className="mt-1.5 text-center font-titulo text-[0.7rem] tracking-[0.08em] text-pergaminho/95">{c.titulo}</p>
              </Link>
            </li>
          ) : (
            <li key={c.n} aria-label="Carta ainda não revelada">
              <div className="flex aspect-[2/3] items-center justify-center border border-bronze/25 bg-carvao/60 text-bronze/30">
                <Estrela8 tamanho={26} />
              </div>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

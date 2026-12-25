"use client";

import Link from "next/link";
import { useState } from "react";
import { CartaArte } from "@/components/mesa/CartaArte";
import { Botao } from "@/components/ui/Botao";
import { NOME_DA_CASA, type CartaDaTiragem } from "@/lib/jogos/tarot";
import type { CartaPublica } from "@/lib/ritual/leitura";
import { tituloDaCarta } from "@/lib/ritual/titulo";
import { JogoTarot } from "./JogoTarot";

type CartaDaMesa = Pick<CartaPublica, "n" | "slug" | "titulo" | "arte">;

/**
 * A porta da tiragem de três cartas. O jogo só é baixado quando a pessoa toca em abrir. A leitura acontece dentro dele;
 * ao sair, ficam aqui as três cartas, com caminho para o Códice das que já saíram no ritual da pessoa.
 */
export function TresCartas({ cartas, noCodice }: { cartas: CartaDaMesa[]; noCodice: number[] }) {
  const [aberto, setAberto] = useState(false);
  const [tiragem, setTiragem] = useState<CartaDaTiragem[] | null>(null);

  return (
    <div className="space-y-8 text-center">
      <div>
        <Botao type="button" onClick={() => setAberto(true)}>{tiragem ? "Abrir a mesa outra vez" : "Abrir a mesa"}</Botao>
        <p className="mt-3 text-sm text-cinza">Abre em tela cheia, com som. Na primeira vez, baixa cerca de 15 MB.</p>
      </div>

      {tiragem && !aberto && (
        <section aria-label="Sua última tiragem">
          <h2 className="mb-4 font-titulo text-[1.15rem] tracking-[0.05em] text-ouro">As suas três cartas</h2>
          <ul className="mx-auto grid max-w-xl grid-cols-3 gap-3 sm:gap-6">
            {tiragem.map(({ posicao, n, invertida }) => {
              const carta = cartas.find((c) => c.n === n);
              if (!carta) return null;
              return (
                <li key={posicao}>
                  <p className="mb-2 font-titulo text-[0.75rem] tracking-[0.12em] text-bronze">{NOME_DA_CASA[posicao]}</p>
                  <div className="aspect-[3/5] border border-ouro/60 bg-carvao"><CartaArte carta={carta} className={invertida ? "rotate-180" : ""} /></div>
                  <p className="mt-2 font-titulo text-[0.8rem] text-pergaminho">{tituloDaCarta(carta.titulo, invertida)}</p>
                  {noCodice.includes(n) && <Link href={`/ritual/codice/${n}`} className="inline-block py-2 text-sm text-ouro underline-offset-4 hover:underline">Ver no Códice</Link>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {aberto && <JogoTarot onTiragem={setTiragem} onSair={() => setAberto(false)} />}
    </div>
  );
}

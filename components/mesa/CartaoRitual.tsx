"use client";

import Image from "next/image";
import Link from "next/link";
import { useDiaLocal } from "./useDiaLocal";

/** O ritual com a mesa já aberta. Quem já tirou todas as cartas do dia vê isso na página, sem o jogo. */
export const ABRIR_MESA = "/ritual?mesa=1";

/**
 * O ritual do baralho no Templo: o título e a carta, e o cartão inteiro é o toque que abre a mesa. Depois do ritual, a
 * última carta que saiu hoje, e o toque abre a mesa para outra. O "hoje" vem do fuso do aparelho.
 */
export function CartaoRitual({ ultima }: { ultima: { dia: string; titulo: string; arte: string; invertida: boolean } | null }) {
  const local = useDiaLocal();
  const feita = local !== null && ultima !== null && ultima.dia === local.hoje ? ultima : null;
  return (
    <Link href={ABRIR_MESA} className="vidro group flex items-center gap-5 p-5 transition-colors hover:border-ouro/50!">
      <h2 className="min-w-0 flex-1 font-titulo text-[1.3rem] leading-snug text-balance text-ouro">
        {feita ? feita.titulo : "O baralho espera"}
      </h2>
      <span aria-hidden className="relative block h-32 w-24 shrink-0 transition-transform duration-300 group-hover:scale-105 sm:mr-6">
        {feita ? (
          <Image src={feita.arte} alt="" fill sizes="6rem" className={`object-contain ${feita.invertida ? "rotate-180" : ""}`} />
        ) : (
          [-1, 0, 1].map((i) => <span key={i} className="verso" style={{ transform: `rotate(${i * 11}deg) translateX(${i * 9}%)` }} />)
        )}
      </span>
    </Link>
  );
}

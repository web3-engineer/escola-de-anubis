"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Estrela8 } from "@/components/ornamentos/Estrela8";
import { BotaoLink } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { useDiaLocal } from "./useDiaLocal";

type Ultima = { dia: string; titulo: string } | null;

/** A carta de hoje (se já saiu) ou o convite para o ritual. O "hoje" vem do fuso do aparelho. */
export function ConviteRitual({ ultima, arte }: { ultima: Ultima; arte?: ReactNode }) {
  const local = useDiaLocal();
  const feito = local !== null && ultima !== null && ultima.dia === local.hoje;
  return (
    <>
      <div className="flex items-center gap-5">
        <div className="min-w-0 flex-1">
          <h3 className="font-titulo text-[1.15rem] text-ouro">{feito ? ultima.titulo : "O baralho espera"}</h3>
          <p className="mt-1 font-leitura text-lg leading-snug text-pergaminho/95">
            {feito ? "Sua carta de hoje. Releia a leitura com o céu do dia." : "Corte o baralho e ouça o que a carta e o céu de hoje têm a dizer."}
          </p>
        </div>
        {arte}
      </div>
      <BotaoLink href="/ritual" variante={feito ? "sutil" : "ritual"} className="mt-4 w-full sm:w-auto">{feito ? "Reler a leitura" : "Cortar o baralho"}</BotaoLink>
    </>
  );
}

/** O ritual do baralho no Templo: três versos em leque ou, depois do corte, a carta que saiu hoje. */
export function CartaoRitual({ ultima }: { ultima: (NonNullable<Ultima> & { arte: string; invertida: boolean }) | null }) {
  const local = useDiaLocal();
  const feito = local !== null && ultima !== null && ultima.dia === local.hoje;
  return (
    <Painel as="article" className="overflow-hidden p-5!">
      <ConviteRitual
        ultima={ultima}
        arte={
          <div aria-hidden className="relative h-32 w-24 shrink-0 sm:mr-6">
            {feito ? (
              <Image src={ultima.arte} alt="" fill sizes="6rem" className={`object-contain ${ultima.invertida ? "rotate-180" : ""}`} />
            ) : (
              [-1, 0, 1].map((i) => <span key={i} className="verso" style={{ transform: `rotate(${i * 11}deg) translateX(${i * 9}%)` }}><Estrela8 tamanho={22} /></span>)
            )}
          </div>
        }
      />
    </Painel>
  );
}

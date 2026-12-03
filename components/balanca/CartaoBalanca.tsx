"use client";

import { BotaoLink } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { useDiaLocal } from "@/components/mesa/useDiaLocal";

/** Card do Templo: a pesagem de hoje (se já foi feita) ou o convite. O "hoje" vem do fuso do aparelho. */
export function CartaoBalanca({ ultima }: { ultima: { dia: string } | null }) {
  const local = useDiaLocal();
  const feito = local !== null && ultima !== null && ultima.dia === local.hoje;
  return (
    <Painel as="article">
      <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">A BALANÇA</p>
      <h2 className="mt-1 font-titulo text-[1.35rem] text-ouro">{feito ? "Pesado hoje" : "O coração espera"}</h2>
      <p className="mt-2 font-leitura text-lg text-pergaminho/95">
        {feito ? "Seu coração já foi à balança hoje. Releia a pesagem ou corrija suas respostas até a meia-noite." : "Três declarações, leve ou pesa, e a leitura de Anúbis. Leva cerca de um minuto."}
      </p>
      <div className="mt-4">
        <BotaoLink href="/balanca" variante={feito ? "sutil" : "ritual"}>{feito ? "Pesado hoje · ver" : "Pesar o coração hoje"}</BotaoLink>
      </div>
    </Painel>
  );
}

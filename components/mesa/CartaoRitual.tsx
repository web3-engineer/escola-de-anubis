"use client";

import { BotaoLink } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { useDiaLocal } from "./useDiaLocal";

/** Card do Templo: a carta de hoje (se já saiu) ou o convite para o ritual. O "hoje" vem do fuso do aparelho. */
export function CartaoRitual({ ultima }: { ultima: { dia: string; titulo: string } | null }) {
  const local = useDiaLocal();
  const feito = local !== null && ultima !== null && ultima.dia === local.hoje;
  return (
    <Painel as="article">
      <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">RITUAL DE HOJE</p>
      <h2 className="mt-1 font-titulo text-[1.35rem] text-ouro">{feito ? ultima.titulo : "O baralho espera"}</h2>
      <p className="mt-2 font-leitura text-lg text-pergaminho/95">
        {feito ? "Sua carta de hoje. Releia a leitura com o céu do dia." : "Corte o baralho e veja o que a carta e o céu de hoje têm a dizer. Leva cerca de um minuto."}
      </p>
      <div className="mt-4">
        <BotaoLink href="/ritual" variante={feito ? "sutil" : "ritual"}>
          {feito ? "Reler a leitura" : "Abrir o ritual"}
        </BotaoLink>
      </div>
    </Painel>
  );
}

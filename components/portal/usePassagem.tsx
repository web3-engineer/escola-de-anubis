"use client";

import { useRouter } from "next/navigation";
import { useState, type MouseEvent } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { Passagem } from "@/components/rito/Passagem";
import { cruzarLimiar } from "@/lib/rito/limiar";
import { tocarMusica } from "@/lib/som/musica";

export const COMECAR = "/rito/convite";

/** Abrir em outra aba continua valendo. */
export const outraAba = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

/**
 * Todo botão que leva ao rito passa por aqui: o clique abre a passagem e, no fim dela, o primeiro cartão.
 * O link leva `prefetch={true}`: o cartão já está carregado quando o Olho se desfaz, e não há espera entre um e outro.
 */
export function usePassagem() {
  const router = useRouter();
  const calmo = useMenosMovimento();
  const [indo, setIndo] = useState(false);
  const aoClicar = (e: MouseEvent<HTMLAnchorElement>) => {
    if (outraAba(e)) return;
    tocarMusica(); // o navegador só libera o som dentro de um toque
    if (calmo) return cruzarLimiar();
    e.preventDefault();
    setIndo(true);
  };
  const cena = indo && (
    <Passagem
      aoTerminar={() => {
        cruzarLimiar();
        router.push(COMECAR);
      }}
    />
  );
  return { aoClicar, cena };
}

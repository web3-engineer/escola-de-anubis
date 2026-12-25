"use client";

import { useEffect, useRef, useState } from "react";

/** Quanto tempo ele espera, fica à vista e fica recolhido, em milissegundos. */
export const RITMO = {
  /** Em silêncio: aparece depois de o portal se abrir e volta de vez em quando. */
  calado: { chega: 2400, fica: 8000, some: 11000 },
  /** Pensando ou respondendo: vem logo e quase não sai. */
  pensando: { chega: 350, fica: 9000, some: 2600 },
};

/** Se o rosto de Anúbis está à vista no portal. Quando ele termina de responder, aparece de novo na hora. */
export function usePresenca(pensando: boolean, calmo: boolean) {
  const [visivel, setVisivel] = useState(false);
  const respondeu = useRef(false);
  useEffect(() => {
    if (calmo) return;
    const r = pensando ? RITMO.pensando : RITMO.calado;
    let espera: ReturnType<typeof setTimeout>;
    const surgir = () => { setVisivel(true); espera = setTimeout(recolher, r.fica); };
    const recolher = () => { setVisivel(false); espera = setTimeout(surgir, r.some); };
    espera = setTimeout(surgir, !pensando && respondeu.current ? 0 : r.chega);
    respondeu.current = pensando;
    return () => clearTimeout(espera);
  }, [pensando, calmo]);
  return calmo || visivel;
}

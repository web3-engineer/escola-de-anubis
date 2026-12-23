"use client";

import { useRef, useState } from "react";
import { Abertura } from "@/components/rito/Abertura";
import { Despertar } from "@/components/rito/Despertar";

/** De fora para dentro: o olhar de Anúbis e, do escuro que ele deixa, a abertura do rito. Quem pede menos movimento não a vê. */
export function Passagem({ aoTerminar }: { aoTerminar: () => void }) {
  const [olhou, setOlhou] = useState(false);
  const acabou = useRef(false);
  const encerrar = () => {
    if (acabou.current) return;
    acabou.current = true;
    aoTerminar();
  };
  return olhou ? <Abertura aoTerminar={encerrar} /> : <Despertar aoTerminar={() => setOlhou(true)} aoPular={encerrar} />;
}

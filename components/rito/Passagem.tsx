"use client";

import { useState } from "react";
import { Abertura } from "@/components/rito/Abertura";
import { Despertar } from "@/components/rito/Despertar";

/** De fora para dentro: o olhar de Anúbis e, do escuro que ele deixa, a abertura do rito. Quem pede menos movimento não a vê. */
export function Passagem({ aoTerminar }: { aoTerminar: () => void }) {
  const [olhou, setOlhou] = useState(false);
  return olhou ? <Abertura aoTerminar={aoTerminar} /> : <Despertar aoTerminar={() => setOlhou(true)} />;
}

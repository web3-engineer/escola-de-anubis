"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type MouseEvent } from "react";
import { Abertura } from "@/components/rito/Abertura";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { cruzarLimiar } from "@/lib/rito/limiar";

const DESTINO = "/rito/convite";

/** O botão da entrada: apaga a tela, abre o rito e só então leva ao primeiro cartão. */
export function IniciarRito() {
  const router = useRouter();
  const calmo = useMenosMovimento();
  const [abrindo, setAbrindo] = useState(false);

  function iniciar(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // abrir em outra aba continua valendo
    if (calmo) return cruzarLimiar();
    e.preventDefault();
    setAbrindo(true);
  }

  return (
    <>
      <Link
        href={DESTINO}
        onClick={iniciar}
        className="group relative inline-flex items-center gap-3 border border-ouro/70 bg-sangue/30 px-9 py-3.5 font-titulo text-[0.95rem] tracking-[0.12em] text-ouro transition-colors duration-500 hover:bg-sangue/60"
      >
        Iniciar o rito
      </Link>
      {abrindo && (
        <Abertura
          aoTerminar={() => {
            cruzarLimiar();
            router.push(DESTINO);
          }}
        />
      )}
    </>
  );
}

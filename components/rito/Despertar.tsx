"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Olhos } from "@/components/landing/Olhos";

/** Quanto dura o olhar, em ms (o mesmo de --olhar em globals.css). */
export const DURACAO_OLHAR = 3400;
/** Se a arte demorar, a cena começa sem ela. */
const ESPERA_ARTE = 1000;

/**
 * Quem começa vê Anúbis olhar de volta: tudo em volta se apaga, os olhos se acendem com força, ele some e os olhos ficam
 * por último. A figura nasce no mesmo lugar da página de entrada, para uma cena continuar a outra.
 */
export function Despertar({ aoTerminar, aoPular }: { aoTerminar: () => void; aoPular: () => void }) {
  const [pronto, setPronto] = useState(false);
  const pularRef = useRef<HTMLButtonElement>(null);
  const terminar = useRef(aoTerminar);
  const pular = useRef(aoPular);
  useEffect(() => {
    terminar.current = aoTerminar;
    pular.current = aoPular;
  }, [aoTerminar, aoPular]);

  useEffect(() => {
    pularRef.current?.focus({ preventScroll: true });
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") pular.current();
      if (e.key === "Tab") e.preventDefault(); // "Pular" é o único controle: o foco não vai para a página coberta
    };
    window.addEventListener("keydown", tecla);
    const espera = setTimeout(() => setPronto(true), ESPERA_ARTE);
    return () => {
      clearTimeout(espera);
      window.removeEventListener("keydown", tecla);
      document.body.style.overflow = rolagem;
    };
  }, []);

  useEffect(() => {
    if (!pronto) return;
    const t = setTimeout(() => terminar.current(), DURACAO_OLHAR);
    return () => clearTimeout(t);
  }, [pronto]);

  // No <body>, para cobrir tudo: barra, botão de tema, avisos.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Anúbis olha para você" data-pronto={pronto} className="despertar fixed inset-0 z-[100] overflow-hidden">
      <div aria-hidden className="despertar-noite absolute inset-0 bg-noite" />
      <div aria-hidden className="cena-anubis despertar-anubis absolute">
        <Image src="/arte/anubis-guardiao.webp" alt="" width={1122} height={1402} loading="eager" sizes="(min-width: 768px) 46rem, 115vw" onLoad={() => setPronto(true)} className="despertar-figura h-full w-full" />
        <Olhos />
      </div>
      <button ref={pularRef} type="button" onClick={aoPular} className="absolute right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] bg-noite/70 px-4 py-3 text-sm text-pergaminho/90 underline underline-offset-4 hover:text-ouro">
        Pular
      </button>
    </div>,
    document.body,
  );
}

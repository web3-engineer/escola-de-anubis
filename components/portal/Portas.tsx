"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { Abertura } from "@/components/rito/Abertura";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { BotaoLink } from "@/components/ui/Botao";
import { cruzarLimiar } from "@/lib/rito/limiar";

const COMECAR = "/rito/convite";
const ENTRAR = "/rito/entrar";

/** As duas portas da entrada: quem chega vê o rito se abrir; quem já é da casa vê a tela se apagar antes de entrar. */
export function Portas() {
  const router = useRouter();
  const calmo = useMenosMovimento();
  const [indo, setIndo] = useState<"comecar" | "entrar">();

  const ir = (para: "comecar" | "entrar") => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // abrir em outra aba continua valendo
    if (calmo) return para === "comecar" ? cruzarLimiar() : undefined;
    e.preventDefault();
    setIndo(para);
  };

  return (
    <>
      <BotaoLink href={COMECAR} onClick={ir("comecar")} className="porta-comecar w-full max-w-72">Iniciar meus estudos</BotaoLink>
      <Link href={ENTRAR} onClick={ir("entrar")} className="porta-entrar w-full max-w-72 border border-bronze/60 bg-noite/40 px-7 py-3 text-center font-titulo text-[0.92rem] tracking-[0.1em] text-pergaminho transition-colors duration-300 hover:border-ouro/70 hover:text-ouro">
        Já sou aluno
      </Link>
      {indo === "comecar" && (
        <Abertura
          aoTerminar={() => {
            cruzarLimiar();
            router.push(COMECAR);
          }}
        />
      )}
      {indo === "entrar" && <Apagar aoTerminar={() => router.push(ENTRAR)} />}
    </>
  );
}

/** A tela se apaga devagar; a próxima se acende a partir do mesmo escuro. */
function Apagar({ aoTerminar }: { aoTerminar: () => void }) {
  const [terminar] = useState(() => aoTerminar);
  useEffect(() => {
    const t = setTimeout(terminar, 700);
    return () => clearTimeout(t);
  }, [terminar]);
  return createPortal(<div aria-hidden className="tela-apaga fixed inset-0 z-[100] bg-noite" />, document.body);
}

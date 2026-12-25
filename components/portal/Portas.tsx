"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { COMECAR, outraAba, usePassagem } from "@/components/portal/usePassagem";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { BotaoLink } from "@/components/ui/Botao";
import type { Volta } from "@/lib/paginaInicial";

const ENTRAR = "/rito/entrar";

/** As duas portas da entrada: quem chega vê Anúbis olhar de volta e o rito se abrir; quem já é da casa vê a tela se apagar antes de entrar. Quem já está logado só tem o caminho de volta. */
export function Portas({ voltar }: { voltar?: Volta }) {
  const router = useRouter();
  const calmo = useMenosMovimento();
  const passagem = usePassagem();
  const [entrando, setEntrando] = useState(false);

  const entrar = (e: MouseEvent<HTMLAnchorElement>) => {
    if (outraAba(e) || calmo) return;
    e.preventDefault();
    setEntrando(true);
  };

  if (voltar) return <BotaoLink href={voltar.href} className="porta-comecar w-full max-w-72">{voltar.nome}</BotaoLink>;
  return (
    <>
      <BotaoLink href={COMECAR} prefetch={true} onClick={passagem.aoClicar} className="porta-comecar w-full max-w-72">Iniciar meus estudos</BotaoLink>
      <Link href={ENTRAR} onClick={entrar} className="porta-entrar w-full max-w-72 border border-bronze/60 bg-noite/40 px-7 py-3 text-center font-titulo text-[0.92rem] tracking-[0.1em] text-pergaminho transition-colors duration-300 hover:border-ouro/70 hover:text-ouro">
        Já sou aluno
      </Link>
      {passagem.cena}
      {entrando && <Apagar aoTerminar={() => router.push(ENTRAR)} />}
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

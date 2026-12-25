"use client";

import Link from "next/link";
import { useState } from "react";
import { Logo } from "@/components/marca/Logo";
import type { Pendencias } from "@/lib/avisos/areas";
import { BotaoDaTerra } from "@/components/ressonancia/TocadorDaTerra";
import { IconeBusca, IconeMenu } from "./icones";
import { Menu } from "./Menu";

/** Cabeçalho do celular: ☰ | logo e nome | 🔍. No computador quem faz esse papel é a barra lateral. */
export function Cabecalho({ pendencias, alquimia, afiliados = false, admin = false }: { pendencias: Pendencias; alquimia: boolean; afiliados?: boolean; admin?: boolean }) {
  const naoLidas = pendencias.total;
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 border-b border-bronze/20 bg-noite/92 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
        <div className="grid h-[4.75rem] grid-cols-[3rem_1fr_3rem] items-center pr-[calc(0.5rem+env(safe-area-inset-right))] pl-[calc(0.5rem+env(safe-area-inset-left))]">
          <button
            type="button"
            data-lapis
            aria-label={naoLidas > 0 ? `Abrir menu, ${naoLidas} ${naoLidas === 1 ? "aviso não lido" : "avisos não lidos"}` : "Abrir menu"}
            aria-haspopup="dialog"
            aria-expanded={aberto}
            onClick={() => setAberto(true)}
            className="relative flex h-11 w-11 items-center justify-center text-ouro"
          >
            <IconeMenu tamanho={26} />
            {naoLidas + (pendencias.areas["/mensagens"] ?? 0) > 0 && <span data-aviso aria-hidden className="bolinha absolute top-2 right-1" />}
          </button>
          <Link href="/templo" aria-label="Escola de Anúbis, ir ao Templo" className="flex min-w-0 flex-col items-center gap-1">
            <Logo pequena prioridade className="h-10 w-auto" />
            <span className="font-titulo text-[0.58rem] whitespace-nowrap tracking-[0.3em] text-pergaminho min-[360px]:text-[0.62rem]">ESCOLA DE ANÚBIS</span>
          </Link>
          <div className="relative justify-self-end">
            <BotaoDaTerra lugar="absolute top-0 right-11" className="h-11 w-11" />
            <Link href="/biblioteca?buscar=1" aria-label="Buscar na Biblioteca" className="flex h-11 w-11 items-center justify-center text-ouro">
              <IconeBusca tamanho={24} />
            </Link>
          </div>
        </div>
      </header>
      <Menu aberto={aberto} aoFechar={() => setAberto(false)} pendencias={pendencias} alquimia={alquimia} afiliados={afiliados} admin={admin} />
    </>
  );
}

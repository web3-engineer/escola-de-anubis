"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Sino } from "@/components/avisos/Sino";
import { Bolinha } from "@/components/avisos/Bolinha";
import { SEM_PENDENCIAS, type Area, type Pendencias } from "@/lib/avisos/areas";
import { Logo } from "@/components/marca/Logo";
import { FormSair } from "@/components/perfil/BotaoSair";
import { Porta } from "@/components/ornamentos/Porta";
import { IconeAfiliados, IconeBalanca, IconeConvite, IconeForum, IconeIgreja, IconeLivro, IconeOraculo, IconeSacola, IconeSelo, IconeTemplo } from "./icones";

/**
 * `tambem`: outros caminhos que também deixam o item ativo (o Oráculo cobre o ritual diário).
 * `acende`: as áreas cujas novidades acendem a bolinha do item (o Templo é a porta do Caminho e da Balança).
 * `soDesktop`: no celular o item fica no menu ☰, não na barra inferior.
 */
type Item = { href: string; nome: string; icone: ReactNode; tambem?: string[]; acende?: Area[]; soDesktop?: boolean };

const ITENS: Item[] = [
  { href: "/templo", nome: "Templo", acende: ["/caminho", "/balanca"], icone: <IconeTemplo /> },
  { href: "/oraculo", nome: "Oráculo", tambem: ["/ritual"], acende: ["/ritual"], icone: <IconeOraculo /> },
  { href: "/biblioteca", nome: "Biblioteca", acende: ["/biblioteca"], icone: <IconeLivro /> },
  { href: "/forum", nome: "Fórum", acende: ["/forum"], icone: <IconeForum /> },
  { href: "/loja", nome: "Loja", acende: ["/loja"], icone: <IconeSacola /> },
  { href: "/igreja", nome: "Igreja", acende: ["/igreja"], icone: <IconeIgreja />, soDesktop: true },
  { href: "/selo", nome: "Selo", icone: <IconeSelo />, soDesktop: true },
];

const AFILIADOS: Item = { href: "/afiliados", nome: "Afiliados", acende: ["/afiliados"], icone: <IconeAfiliados /> };

/** Barra inferior no celular, barra lateral no desktop. */
export function Navegacao({ pendencias = SEM_PENDENCIAS, afiliados = false }: { pendencias?: Pendencias; afiliados?: boolean }) {
  const caminho = usePathname();
  // A aba de afiliados entra depois da Loja só para quem pode ver o programa.
  const itens = afiliados ? ITENS.flatMap((i) => (i.href === "/loja" ? [i, AFILIADOS] : [i])) : ITENS;
  const novas = (areas: Area[] = []) => areas.reduce((n, a) => n + (pendencias.areas[a] ?? 0), 0);
  const ativo = (href: string, tambem: string[] = []) => [href, ...tambem].some((h) => caminho === h || caminho.startsWith(`${h}/`));
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-bronze/30 bg-noite/92 pb-[env(safe-area-inset-bottom)] backdrop-blur md:inset-y-0 md:right-auto md:w-[calc(14rem+env(safe-area-inset-left))] md:overflow-y-auto md:overscroll-contain md:border-t-0 md:border-r md:pb-4 md:pl-[env(safe-area-inset-left)]"
    >
      <Link href="/templo" aria-label="Escola de Anúbis, ir ao Templo" className="hidden flex-col items-center gap-2 px-6 pt-8 pb-8 md:flex">
        <Logo className="h-16 w-auto" />
        <span className="font-titulo text-[0.7rem] tracking-[0.3em] text-pergaminho">ESCOLA DE ANÚBIS</span>
      </Link>
      {/* No celular, 5 (ou 6, com Afiliados) colunas iguais: cabem em 320px. */}
      <ul className={`grid ${afiliados ? "grid-cols-6" : "grid-cols-5"} md:flex md:flex-col md:gap-1 md:px-3`}>
        {itens.map((i) => (
          <li key={i.href} className={`min-w-0 ${i.soDesktop ? "hidden md:block" : ""}`}>
            <Link
              href={i.href}
              aria-current={ativo(i.href, i.tambem) ? "page" : undefined}
              className={`relative flex flex-col items-center gap-1 px-0.5 pt-2.5 pb-2 font-titulo ${afiliados ? "text-[0.5rem] tracking-normal min-[380px]:text-[0.56rem] min-[440px]:text-[0.62rem] min-[440px]:tracking-[0.06em]" : "text-[0.56rem] tracking-[0.04em] min-[380px]:text-[0.62rem] min-[380px]:tracking-[0.1em]"} whitespace-nowrap uppercase transition-colors md:flex-row md:gap-3 md:px-3 md:py-2.5 md:text-[0.95rem] md:tracking-[0.06em] md:normal-case ${
                ativo(i.href, i.tambem) ? "text-ouro md:bg-sangue/30" : "text-cinza hover:text-pergaminho"
              }`}
            >
              {i.icone}
              <span className="titulo-chamas">{i.nome}</span>
              <Bolinha quantos={novas(i.acende)} className="absolute top-2 left-[calc(50%+.5rem)] md:left-[1.9rem]" />
            </Link>
          </li>
        ))}
      </ul>
      {/* Só no desktop: no celular estes ficam no menu ☰. */}
      <div className="hidden md:mt-4 md:block md:px-3">
        <Link
          href="/caminho"
          aria-current={ativo("/caminho") ? "page" : undefined}
          className={`flex items-center gap-3 px-3 py-2 text-[0.95rem] transition-colors ${ativo("/caminho") ? "bg-sangue/30 text-ouro" : "text-cinza hover:text-pergaminho"}`}
        >
          <Porta tamanho={22} />
          <span className="titulo-chamas font-titulo">O Caminho</span>
          <Bolinha quantos={novas(["/caminho"])} className="ml-auto" />
        </Link>
        <Link
          href="/balanca"
          aria-current={ativo("/balanca") ? "page" : undefined}
          className={`mt-1 flex items-center gap-3 px-3 py-2 text-[0.95rem] transition-colors ${ativo("/balanca") ? "bg-sangue/30 text-ouro" : "text-cinza hover:text-pergaminho"}`}
        >
          <IconeBalanca tamanho={22} />
          <span className="titulo-chamas font-titulo">A Balança</span>
          <Bolinha quantos={novas(["/balanca"])} className="ml-auto" />
        </Link>
        <Link
          href="/convites"
          aria-current={ativo("/convites") ? "page" : undefined}
          className={`mt-1 flex items-center gap-3 px-3 py-2 text-[0.95rem] transition-colors ${ativo("/convites") ? "bg-sangue/30 text-ouro" : "text-cinza hover:text-pergaminho"}`}
        >
          <IconeConvite tamanho={22} />
          <span className="titulo-chamas font-titulo">Meus convites</span>
          <Bolinha quantos={novas(["/convites"])} className="ml-auto" />
        </Link>
      </div>
      <div className="hidden md:mt-2 md:block">
        <Sino naoLidas={pendencias.total} comRotulo className="px-6 py-2 text-[0.95rem]" />
      </div>
      <Link href="/perfil" aria-current={ativo("/perfil") ? "page" : undefined} className={`hidden px-6 py-2 text-sm md:mt-6 md:block ${ativo("/perfil") ? "text-ouro" : "text-cinza hover:text-pergaminho"}`}>
        Perfil e privacidade
      </Link>
      <div className="hidden md:block">
        <FormSair>
          <button type="submit" className="w-full px-6 py-2 text-left text-sm text-cinza hover:text-pergaminho">Sair da conta</button>
        </FormSair>
      </div>
    </nav>
  );
}

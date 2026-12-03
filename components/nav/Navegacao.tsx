"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Sino } from "@/components/avisos/Sino";
import { Ankh } from "@/components/ornamentos/Ankh";
import { Porta } from "@/components/ornamentos/Porta";

const Icone = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
    {children}
  </svg>
);

/** `tambem`: outros caminhos que também deixam o item ativo (o Oráculo cobre o ritual diário). */
const ITENS: { href: string; nome: string; icone: ReactNode; tambem?: string[] }[] = [
  { href: "/templo", nome: "Templo", icone: <Ankh tamanho={22} /> },
  {
    href: "/oraculo",
    nome: "Oráculo",
    tambem: ["/ritual"],
    icone: (
      <Icone>
        <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
        <circle cx="12" cy="12" r="2.6" />
        <path d="M12 18v3.5M9 21.5h6" />
      </Icone>
    ),
  },
  {
    href: "/biblioteca",
    nome: "Biblioteca",
    icone: (
      <Icone>
        <path d="M4 5.5c2.8-1.2 5.5-1.2 8 .6 2.5-1.8 5.2-1.8 8-.6v13c-2.8-1.2-5.5-1.2-8 .6-2.5-1.8-5.2-1.8-8-.6v-13Z" />
        <path d="M12 6.1v13" />
      </Icone>
    ),
  },
  {
    href: "/forum",
    nome: "Fórum",
    icone: (
      <Icone>
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="7.5" r="1.4" />
        <circle cx="7.6" cy="14.4" r="1.4" />
        <circle cx="16.4" cy="14.4" r="1.4" />
      </Icone>
    ),
  },
  {
    href: "/selo",
    nome: "Selo",
    icone: (
      <Icone>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5.5" />
        <path d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21M5.6 5.6l2.5 2.5M15.9 15.9l2.5 2.5M18.4 5.6l-2.5 2.5M8.1 15.9l-2.5 2.5" />
      </Icone>
    ),
  },
];

/** Barra inferior no celular, barra lateral no desktop. */
export function Navegacao({ naoLidas = 0 }: { naoLidas?: number }) {
  const caminho = usePathname();
  const ativo = (href: string, tambem: string[] = []) => [href, ...tambem].some((h) => caminho === h || caminho.startsWith(`${h}/`));
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-bronze/30 bg-noite/92 pb-[env(safe-area-inset-bottom)] backdrop-blur md:inset-y-0 md:right-auto md:w-[calc(14rem+env(safe-area-inset-left))] md:overflow-y-auto md:overscroll-contain md:border-t-0 md:border-r md:pb-4 md:pl-[env(safe-area-inset-left)]"
    >
      <p className="hidden px-6 pt-8 pb-10 font-titulo text-lg tracking-[0.12em] text-ouro md:block">Escola de Anúbis</p>
      {/* No celular, 5 colunas iguais: cabe em 320px sem empurrar "Selo" para fora da tela. */}
      <ul className="grid grid-cols-5 md:flex md:flex-col md:gap-1 md:px-3">
        {ITENS.map((i) => (
          <li key={i.href} className="min-w-0">
            <Link
              href={i.href}
              aria-current={ativo(i.href, i.tambem) ? "page" : undefined}
              className={`flex flex-col items-center gap-1 px-0.5 py-2.5 text-[0.62rem] tracking-[0.02em] whitespace-nowrap transition-colors min-[380px]:text-[0.7rem] min-[380px]:tracking-[0.06em] md:flex-row md:gap-3 md:px-3 md:text-[0.95rem] ${
                ativo(i.href, i.tambem) ? "text-ouro md:bg-sangue/30" : "text-cinza hover:text-pergaminho"
              }`}
            >
              {i.icone}
              <span className="titulo-chamas font-titulo">{i.nome}</span>
            </Link>
          </li>
        ))}
      </ul>
      {/* Só no desktop: no celular o Caminho abre pelo Templo, e o perfil e o sino ficam no topo. */}
      <div className="hidden md:mt-4 md:block md:px-3">
        <Link
          href="/caminho"
          aria-current={ativo("/caminho") ? "page" : undefined}
          className={`flex items-center gap-3 px-3 py-2 text-[0.95rem] transition-colors ${ativo("/caminho") ? "bg-sangue/30 text-ouro" : "text-cinza hover:text-pergaminho"}`}
        >
          <Porta tamanho={22} />
          <span className="titulo-chamas font-titulo">O Caminho</span>
        </Link>
        <Link
          href="/balanca"
          aria-current={ativo("/balanca") ? "page" : undefined}
          className={`mt-1 flex items-center gap-3 px-3 py-2 text-[0.95rem] transition-colors ${ativo("/balanca") ? "bg-sangue/30 text-ouro" : "text-cinza hover:text-pergaminho"}`}
        >
          <Icone>
            <path d="M12 4v15M7 20h10M4 8h16" />
            <path d="M5 8 2.5 14h5L5 8ZM19 8l-2.5 6h5L19 8Z" />
          </Icone>
          <span className="titulo-chamas font-titulo">A Balança</span>
        </Link>
      </div>
      <Link href="/loja" aria-current={ativo("/loja") ? "page" : undefined} className={`hidden px-6 py-2 text-sm md:block ${ativo("/loja") ? "text-ouro" : "text-cinza hover:text-pergaminho"}`}>
        Loja
      </Link>
      <div className="hidden md:mt-2 md:block">
        <Sino naoLidas={naoLidas} comRotulo className="px-6 py-2 text-[0.95rem]" />
      </div>
      <Link href="/perfil" aria-current={ativo("/perfil") ? "page" : undefined} className={`hidden px-6 py-2 text-sm md:mt-6 md:block ${ativo("/perfil") ? "text-ouro" : "text-cinza hover:text-pergaminho"}`}>
        Perfil e privacidade
      </Link>
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Bolinha } from "@/components/avisos/Bolinha";
import { DO_PERFIL, DO_PERFIL_COM_AVISO, SEM_PENDENCIAS, type Area, type Pendencias } from "@/lib/avisos/areas";
import { PAGINA_INICIAL } from "@/lib/paginaInicial";
import { Logo } from "@/components/marca/Logo";
import { FormSair } from "@/components/perfil/BotaoSair";
import { IconeAfiliados, IconeBarra, IconeConvite, IconeForum, IconeGuia, IconeIgreja, IconeLivro, IconeMensagens, IconeOraculo, IconePainel, IconePerfil, IconePortao, IconeSacola, IconeSair, IconeSino, IconeTemplo, IconeTerra } from "./icones";
import { useBarra } from "./useBarra";

/**
 * `tambem`: outros caminhos que também deixam o item ativo (o Oráculo cobre o ritual diário).
 * `acende`: as áreas cujas novidades acendem a bolinha do item (o Templo mostra os estudos do Caminho).
 * `soDesktop`: no celular o item fica no menu ☰, não na barra inferior.
 */
type Item = { href: string; nome: string; icone: ReactNode; tambem?: string[]; acende?: Area[]; soDesktop?: boolean };

const ITENS: Item[] = [
  { href: "/templo", nome: "Templo", acende: ["/caminho"], icone: <IconeTemplo /> },
  { href: "/oraculo", nome: "Oráculo", tambem: ["/ritual"], acende: ["/ritual"], icone: <IconeOraculo /> },
  { href: "/biblioteca", nome: "Biblioteca", acende: ["/biblioteca"], icone: <IconeLivro /> },
  { href: "/escola", nome: "Sala de aula", icone: <IconeLivro />, soDesktop: true },
  { href: "/forum", nome: "Fórum", tambem: ["/membro"], acende: ["/forum"], icone: <IconeForum /> },
  { href: "/mensagens", nome: "Mensagens", acende: ["/mensagens"], icone: <IconeMensagens />, soDesktop: true },
  { href: "/recomendacoes", nome: "Recomendações", acende: ["/recomendacoes"], icone: <IconeSacola />, soDesktop: true },
  { href: "/igreja", nome: "Igreja", acende: ["/igreja"], icone: <IconeIgreja />, soDesktop: true },
  { href: "/ressonancia", nome: "Terra", icone: <IconeTerra />, soDesktop: true },
];

const AFILIADOS: Item = { href: "/afiliados", nome: "Afiliados", acende: ["/afiliados"], icone: <IconeAfiliados />, soDesktop: true };

/** Só no desktop: no celular estes ficam no menu ☰. O Selo, o Caminho e a Balança moram dentro do perfil. */
const PAINEL: Item = { href: "/admin", nome: "Painel ADM", icone: <IconePainel /> };
const GUIA: Item = { href: "/inicio", nome: "Como funciona", icone: <IconeGuia /> };
const CONVITES: Item = { href: "/convites", nome: "Meus convites", acende: ["/convites"], icone: <IconeConvite /> };
const PAGINA: Item = { href: PAGINA_INICIAL, nome: "Página inicial", icone: <IconePortao /> };
const PERFIL: Item = { href: "/perfil", nome: "Meu perfil", tambem: DO_PERFIL, acende: ["/perfil", ...DO_PERFIL_COM_AVISO], icone: <IconePerfil /> };
const ESTILO_LADO = "barra-item relative flex w-full items-center gap-3 px-3 py-2.5 text-left font-titulo text-[0.95rem] tracking-[0.06em] whitespace-nowrap transition-colors";

/** Barra inferior no celular; no tablet em pé, coluna fina com ícone e nome; na tela larga, barra lateral aberta (que se recolhe e fica só com os ícones). As medidas moram em globals.css. */
export function Navegacao({ pendencias = SEM_PENDENCIAS, afiliados = false, admin = false }: { pendencias?: Pendencias; afiliados?: boolean; admin?: boolean }) {
  const caminho = usePathname();
  const { fina, alternar } = useBarra();
  // A aba de afiliados entra depois de Recomendações só para quem pode ver o programa.
  const itens = afiliados ? ITENS.flatMap((i) => (i.href === "/recomendacoes" ? [i, AFILIADOS] : [i])) : ITENS;
  const novas = (areas: Area[] = []) => areas.reduce((n, a) => n + (pendencias.areas[a] ?? 0), 0);
  const ativo = (href: string, tambem: string[] = []) => [href, ...tambem].some((h) => caminho === h || caminho.startsWith(`${h}/`));
  const dica = (nome: string) => (fina ? nome : undefined);
  const cor = (aceso: boolean) => (aceso ? "bg-sangue/30 text-ouro" : "text-cinza hover:text-pergaminho");
  const avisos = pendencias.total > 0 ? `Avisos, ${pendencias.total} ${pendencias.total === 1 ? "não lido" : "não lidos"}` : "Avisos";
  const daPessoa = (i: Item) => (
    <Link href={i.href} title={dica(i.nome)} aria-current={ativo(i.href, i.tambem) ? "page" : undefined} className={`${ESTILO_LADO} ${cor(ativo(i.href, i.tambem))}`}>
      <span className="shrink-0">{i.icone}</span>
      <span className="barra-rotulo titulo-chamas">{i.nome}</span>
      <Bolinha quantos={novas(i.acende)} className="absolute top-2 left-[1.9rem] barra-sinal" />
    </Link>
  );
  return (
    <nav
      aria-label="Principal"
      className="barra-lateral fixed inset-x-0 bottom-0 z-40 border-t border-bronze/30 bg-noite/92 pb-[env(safe-area-inset-bottom)] backdrop-blur md:inset-y-0 md:right-auto md:w-[calc(var(--barra)+env(safe-area-inset-left))] md:overflow-x-hidden md:overflow-y-auto md:overscroll-contain md:border-t-0 md:border-r md:pb-4 md:pl-[env(safe-area-inset-left)]"
    >
      <div className="barra-topo hidden px-3 pt-4 md:flex">
        <button type="button" onClick={alternar} aria-expanded={!fina} aria-label={fina ? "Abrir a barra lateral" : "Recolher a barra lateral"} title={fina ? "Abrir a barra lateral" : "Recolher a barra lateral"} className="flex h-10 w-12 items-center justify-center rounded-lg text-cinza transition-colors hover:bg-sangue/20 hover:text-ouro">
          <IconeBarra tamanho={22} />
        </button>
      </div>
      <Link href="/templo" aria-label="Escola de Anúbis, ir ao Templo" className="barra-marca hidden flex-col items-center gap-2 pb-6 md:flex">
        <Logo className="barra-logo w-auto" />
        <span className="barra-nome font-titulo text-[0.7rem] tracking-[0.3em] whitespace-nowrap text-pergaminho">ESCOLA DE ANÚBIS</span>
      </Link>
      {/* No celular, só os quatro lugares do dia a dia; o resto mora no menu ☰. */}
      <ul className={`grid grid-cols-4 md:flex md:flex-col md:gap-1 md:px-3`}>
        {itens.map((i) => (
          <li key={i.href} className={`min-w-0 ${i.soDesktop ? "hidden md:block" : ""}`}>
            <Link
              href={i.href}
              title={dica(i.nome)}
              aria-current={ativo(i.href, i.tambem) ? "page" : undefined}
              className={`barra-item relative flex flex-col items-center gap-0.5 px-0.5 pt-2 pb-1.5 font-titulo text-[0.6rem] tracking-[0.08em] min-[380px]:text-[0.64rem] whitespace-nowrap uppercase transition-colors [&_svg]:size-[1.35rem] md:flex-row md:gap-3 md:px-3 md:py-2.5 md:text-[0.95rem] md:[&_svg]:size-6 md:tracking-[0.06em] md:normal-case ${
                ativo(i.href, i.tambem) ? "text-ouro md:bg-sangue/30" : "text-cinza hover:text-pergaminho"
              }`}
            >
              <span className="shrink-0">{i.icone}</span>
              <span className="barra-rotulo titulo-chamas">{i.nome}</span>
              <Bolinha quantos={novas(i.acende)} className="absolute top-1.5 left-[calc(50%+.5rem)] md:top-2 md:left-[1.9rem] barra-sinal" />
            </Link>
          </li>
        ))}
      </ul>
      <div aria-hidden className="barra-filete mx-6 my-3 hidden h-px bg-bronze/25 md:block" />
      <div className="hidden flex-col gap-1 px-3 md:flex">
        {admin && daPessoa(PAINEL)}
        {daPessoa(GUIA)}
        {daPessoa(CONVITES)}
        <Link href="/avisos" title={dica("Avisos")} aria-label={avisos} aria-current={ativo("/avisos") ? "page" : undefined} className={`${ESTILO_LADO} ${cor(ativo("/avisos"))}`}>
          <span className="shrink-0"><IconeSino /></span>
          <span className="barra-rotulo titulo-chamas">Avisos</span>
          {pendencias.total > 0 && (
            <span aria-hidden className="barra-sinal absolute top-1.5 left-[1.7rem] flex h-4 min-w-4 items-center justify-center rounded-full bg-brasa px-1 font-leitura text-[0.7rem] leading-none tracking-normal text-noite">
              {pendencias.total > 99 ? "99+" : pendencias.total}
            </span>
          )}
        </Link>
        {daPessoa(PERFIL)}
        {daPessoa(PAGINA)}
        <FormSair>
          <button type="submit" title={dica("Sair da conta")} className={`${ESTILO_LADO} ${cor(false)}`}>
            <span className="shrink-0"><IconeSair /></span>
            <span className="barra-rotulo titulo-chamas">Sair da conta</span>
          </button>
        </FormSair>
      </div>
    </nav>
  );
}

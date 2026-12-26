"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { useCaderno } from "@/components/caderno/CadernoProvider";
import { Logo } from "@/components/marca/Logo";
import { FormSair } from "@/components/perfil/BotaoSair";
import { Bolinha } from "@/components/avisos/Bolinha";
import { DO_PERFIL, DO_PERFIL_COM_AVISO, type Area, type Pendencias } from "@/lib/avisos/areas";
import { PAGINA_INICIAL } from "@/lib/paginaInicial";
import { useTema } from "@/components/tema/AlternarTema";
import { IconeAfiliados, IconeAlquimia, IconeConvite, IconeGuia, IconeIgreja, IconeLivro, IconeLapis, IconeLua, IconeMensagens, IconePainel, IconePerfil, IconePortao, IconeSacola, IconeSair, IconeSino, IconeSol, IconeTerra } from "./icones";

const ESTILO_ITEM = "flex w-full items-center gap-4 px-6 py-3.5 text-left font-titulo text-[0.95rem] tracking-[0.06em] transition-colors";

/** A gaveta do ☰ (só no celular): o que não cabe na barra inferior. */
export function Menu({ aberto, aoFechar, pendencias, alquimia, afiliados, admin }: { aberto: boolean; aoFechar: () => void; pendencias: Pendencias; alquimia: boolean; afiliados: boolean; admin: boolean }) {
  const naoLidas = pendencias.total;
  const ref = useRef<HTMLDialogElement>(null);
  const caminho = usePathname();
  const { abrir: abrirCaderno } = useCaderno();
  const { tema, alternar } = useTema();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  // O perfil fica marcado também nas páginas que moram nele.
  const ativo = (href: string) => [href, ...(href === "/perfil" ? DO_PERFIL : [])].some((h) => caminho === h || caminho.startsWith(`${h}/`));
  const contador = naoLidas > 99 ? "99+" : String(naoLidas);

  const item = (href: string, nome: string, icone: ReactNode, extra?: ReactNode, rotulo?: string) => (
    <li key={href}>
      <Link
        href={href}
        onClick={aoFechar}
        aria-label={rotulo}
        aria-current={ativo(href) ? "page" : undefined}
        className={`${ESTILO_ITEM} ${ativo(href) ? "bg-sangue/30 text-ouro" : "text-pergaminho hover:text-ouro"}`}
      >
        <span className="text-ouro">{icone}</span>
        <span>{nome}</span>
        {extra ?? <Bolinha quantos={pendencias.areas[href as Area]} className="ml-auto" />}
      </Link>
    </li>
  );

  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      className="menu-gaveta fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(20rem,86vw)] max-w-none border-r border-bronze/30 bg-noite p-0 text-pergaminho"
      onCancel={(e) => {
        e.preventDefault();
        aoFechar();
      }}
      onClose={() => {
        if (aberto) aoFechar();
      }}
      onClick={(e) => {
        // O toque no fundo escurecido cai no próprio <dialog>: fecha.
        if (e.target === e.currentTarget) aoFechar();
      }}
    >
      <div className="flex h-full flex-col overflow-y-auto pt-[env(safe-area-inset-top)] pb-[calc(1rem+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)]">
        <div className="flex items-center justify-between px-6 pt-5 pb-6">
          <span className="flex items-center gap-3">
            <Logo pequena className="h-10 w-auto" />
            <span className="font-titulo text-[0.7rem] tracking-[0.3em] text-pergaminho">ESCOLA DE ANÚBIS</span>
          </span>
          <button type="button" onClick={aoFechar} aria-label="Fechar menu" className="-mr-2 flex h-10 w-10 items-center justify-center text-cinza hover:text-pergaminho">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div aria-hidden className="mx-6 mb-2 h-px shrink-0 bg-gradient-to-r from-ouro/50 to-transparent" />
        <ul>
          {admin && item("/admin", "Painel ADM", <IconePainel />)}
          {item("/inicio", "Como funciona", <IconeGuia />)}
          {item("/perfil", "Meu perfil", <IconePerfil />, <Bolinha quantos={(["/perfil", ...DO_PERFIL_COM_AVISO] as Area[]).reduce((n, a) => n + (pendencias.areas[a] ?? 0), 0)} className="ml-auto" />)}
          {item("/escola", "Sala de aula", <IconeLivro />)}
          {item("/mensagens", "Mensagens", <IconeMensagens />)}
          {item("/igreja", "Igreja", <IconeIgreja />)}
          {item("/ressonancia", "O coração da Terra", <IconeTerra />)}
          {item("/recomendacoes", "Recomendações", <IconeSacola />)}
          {afiliados && item("/afiliados", "Afiliados", <IconeAfiliados />)}
          <li>
            <button
              type="button"
              onClick={() => {
                aoFechar();
                abrirCaderno();
              }}
              className={`${ESTILO_ITEM} text-pergaminho hover:text-ouro`}
            >
              <span className="text-ouro"><IconeLapis /></span>
              <span>Caderno</span>
            </button>
          </li>
          {item("/convites", "Meus convites", <IconeConvite />)}
          {item(
            "/avisos",
            "Avisos",
            <IconeSino />,
            naoLidas > 0 ? (
              <span aria-hidden className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-brasa px-1.5 font-leitura text-[0.75rem] leading-none text-noite">
                {contador}
              </span>
            ) : undefined,
            naoLidas > 0 ? `Avisos, ${naoLidas} ${naoLidas === 1 ? "não lido" : "não lidos"}` : undefined,
          )}
          {alquimia && item("/alquimia", "Alquimia Real", <IconeAlquimia />)}
          {item(PAGINA_INICIAL, "Página inicial", <IconePortao />)}
          <li>
            <button type="button" onClick={alternar} className={`${ESTILO_ITEM} text-pergaminho hover:text-ouro`}>
              <span className="text-ouro">{tema === "escuro" ? <IconeSol /> : <IconeLua />}</span>
              <span>{tema === "escuro" ? "Modo claro" : "Modo escuro"}</span>
            </button>
          </li>
        </ul>
        <div aria-hidden className="mx-6 my-2 h-px shrink-0 bg-gradient-to-r from-ouro/30 to-transparent" />
        <FormSair>
          <button type="submit" className={`${ESTILO_ITEM} text-pergaminho hover:text-ouro`}>
            <span className="text-ouro"><IconeSair /></span>
            <span>Sair da conta</span>
          </button>
        </FormSair>
        <Link href="/perfil#apagar-conta" onClick={aoFechar} className="px-6 py-3 text-sm text-cinza hover:text-pergaminho">
          Apagar minha conta
        </Link>
      </div>
    </dialog>
  );
}

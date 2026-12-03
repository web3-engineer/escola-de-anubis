import Link from "next/link";
import { AtualizarVideos } from "@/components/estudos/AtualizarVideos";
import { Sino } from "@/components/avisos/Sino";
import { InicializarAvisos } from "@/components/avisos/InicializarAvisos";
import { CadernoProvider } from "@/components/caderno/CadernoProvider";
import { Lapis } from "@/components/caderno/Lapis";
import { TransicaoPagina } from "@/components/transicao/TransicaoPagina";
import { Navegacao } from "@/components/nav/Navegacao";
import { contarNaoLidas } from "@/lib/avisos/consultas";
import { exigirMembro } from "@/lib/sessao";

function Sacola({ className }: { className: string }) {
  return (
    <Link href="/loja" aria-label="Abrir loja" title="Loja" className={className}>
      <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 8h14l1 12H4L5 8Z" />
        <path d="M9 9V6a3 3 0 0 1 6 0v3" />
      </svg>
    </Link>
  );
}

export default async function LayoutMembro({ children }: LayoutProps<"/">) {
  const s = await exigirMembro();
  const naoLidas = await contarNaoLidas(s.supabase);
  const inicial = [...s.perfil.nome_exibicao.trim()][0]?.toLocaleUpperCase("pt-BR") ?? "☥";
  return (
    <CadernoProvider dono={s.user.id}>
      <InicializarAvisos />
      <AtualizarVideos />
      <div className="relative z-10 min-h-dvh md:pl-[calc(14rem+env(safe-area-inset-left))]">
        {/* No celular o lápis, o sino e o perfil ficam no topo (fora da barra inferior, que desfoca o fundo e prende elementos fixos). */}
        <div className="fixed top-[calc(0.5rem+env(safe-area-inset-top))] right-[calc(0.75rem+env(safe-area-inset-right))] z-30 flex gap-2 md:hidden">
          <Lapis className="h-9 w-9 justify-center rounded-full bg-noite/70" />
          <Sino naoLidas={naoLidas} className="h-9 w-9 justify-center rounded-full bg-noite/70" />
          <Sacola className="flex h-9 w-9 items-center justify-center rounded-full border border-bronze/40 bg-noite/70 text-ouro hover:bg-sangue/40" />
          <Link
            href="/perfil"
            aria-label="Perfil e privacidade"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-ouro/50 bg-sangue/40 font-titulo text-[0.95rem] text-ouro hover:bg-sangue/60"
          >
            {inicial}
          </Link>
        </div>
        {/* No computador o sino fica na barra lateral; o lápis, no canto de cima. */}
        <div className="fixed top-[calc(1rem+env(safe-area-inset-top))] right-[calc(1.5rem+env(safe-area-inset-right))] z-30 hidden items-center gap-2 md:flex">
          <Sacola className="flex h-10 w-10 items-center justify-center rounded-full border border-bronze/40 bg-noite/80 text-ouro hover:bg-sangue/40" />
          <Lapis className="h-10 w-10 justify-center rounded-full border border-bronze/40 bg-noite/80" />
        </div>
        <Navegacao naoLidas={naoLidas} />
        {/* Celular: o topo começa abaixo do lápis e do sino. Desktop: folga à direita até a tela ser larga o bastante para o lápis não cobrir o texto. */}
        <main className="mx-auto w-full max-w-3xl px-5 pt-[calc(3.5rem+env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-10 md:pt-10 md:pr-20 md:pb-16 min-[1120px]:pr-10"><TransicaoPagina>{children}</TransicaoPagina></main>
      </div>
    </CadernoProvider>
  );
}

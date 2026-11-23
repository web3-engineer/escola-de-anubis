import { Sino } from "@/components/avisos/Sino";
import { CadernoProvider } from "@/components/caderno/CadernoProvider";
import { Lapis } from "@/components/caderno/Lapis";
import { Navegacao } from "@/components/nav/Navegacao";
import { contarNaoLidas } from "@/lib/avisos/consultas";
import { exigirMembro } from "@/lib/sessao";

export default async function LayoutMembro({ children }: LayoutProps<"/">) {
  const s = await exigirMembro();
  const naoLidas = await contarNaoLidas(s.supabase);
  return (
    <CadernoProvider dono={s.user.id}>
      <div className="relative z-10 min-h-dvh md:pl-[calc(14rem+env(safe-area-inset-left))]">
        {/* No celular o sino e o lápis ficam no topo (fora da barra inferior, que desfoca o fundo e prende elementos fixos). */}
        <div className="fixed top-[calc(0.5rem+env(safe-area-inset-top))] right-[calc(0.75rem+env(safe-area-inset-right))] z-30 flex gap-2 md:hidden">
          <Lapis className="h-9 w-9 justify-center rounded-full bg-noite/70" />
          <Sino naoLidas={naoLidas} className="h-9 w-9 justify-center rounded-full bg-noite/70" />
        </div>
        {/* No computador o sino fica na barra lateral; o lápis, no canto de cima. */}
        <div className="fixed top-[calc(1rem+env(safe-area-inset-top))] right-[calc(1.5rem+env(safe-area-inset-right))] z-30 hidden md:block">
          <Lapis className="h-10 w-10 justify-center rounded-full border border-bronze/40 bg-noite/80" />
        </div>
        <Navegacao naoLidas={naoLidas} />
        {/* Celular: o topo começa abaixo do lápis e do sino. Desktop: folga à direita até a tela ser larga o bastante para o lápis não cobrir o texto. */}
        <main className="mx-auto w-full max-w-3xl px-5 pt-[calc(3.5rem+env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-10 md:pt-10 md:pr-20 md:pb-16 min-[1120px]:pr-10">{children}</main>
      </div>
    </CadernoProvider>
  );
}

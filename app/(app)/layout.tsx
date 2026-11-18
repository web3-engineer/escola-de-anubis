import { Sino } from "@/components/avisos/Sino";
import { Navegacao } from "@/components/nav/Navegacao";
import { contarNaoLidas } from "@/lib/avisos/consultas";
import { exigirMembro } from "@/lib/sessao";

export default async function LayoutMembro({ children }: LayoutProps<"/">) {
  const s = await exigirMembro();
  const naoLidas = await contarNaoLidas(s.supabase);
  return (
    <div className="relative z-10 min-h-dvh md:pl-56">
      {/* No celular o sino fica no topo (fora da barra inferior, que desfoca o fundo e prende elementos fixos). */}
      <div className="fixed top-2 right-3 z-30 md:hidden">
        <Sino naoLidas={naoLidas} className="h-9 w-9 justify-center rounded-full bg-noite/70" />
      </div>
      <Navegacao naoLidas={naoLidas} />
      <main className="mx-auto w-full max-w-3xl px-5 pt-10 pb-28 md:px-10 md:pb-16">{children}</main>
    </div>
  );
}

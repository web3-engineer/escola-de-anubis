import type { ReactNode } from "react";
import { Fumaca } from "@/components/fundo/Fumaca";
import { FundoRito } from "@/components/rito/FundoRito";
import { PalcoCeu } from "@/components/rito/PalcoCeu";

export default function LayoutRito({ children }: { children: ReactNode }) {
  return (
    <main className="relative z-10 flex min-h-dvh flex-col items-center overflow-clip px-5 pt-[max(4.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Fumaca intensidade={0.6} />
      <FundoRito />
      <PalcoCeu />
      <div className="relative my-auto w-full max-w-xl">{children}</div>
      <a href="/conta" className="relative mt-8 px-3 py-2 text-xs text-cinza hover:text-pergaminho">Minha conta</a>
    </main>
  );
}

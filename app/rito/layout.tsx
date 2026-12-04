import type { ReactNode } from "react";
import { Circulo } from "@/components/ornamentos/Circulo";
import { Estrela8 } from "@/components/ornamentos/Estrela8";
import { Fumaca } from "@/components/fundo/Fumaca";

export default function LayoutRito({ children }: { children: ReactNode }) {
  return (
    <main className="relative z-10 flex min-h-dvh flex-col items-center overflow-x-clip px-6 pt-14 pb-16">
      <Fumaca intensidade={0.6} />
      <div className="relative mb-10 h-16 w-16 text-ouro">
        <Circulo marcas={false} className="absolute inset-0" />
        <Estrela8 tamanho={22} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
      </div>
      <div className="relative w-full max-w-xl">{children}</div>
      <a href="/conta" className="relative mt-12 text-xs text-cinza hover:text-pergaminho">Minha conta</a>
    </main>
  );
}

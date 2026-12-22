import type { CSSProperties } from "react";
import { Fumaca } from "@/components/fundo/Fumaca";
import { Palco } from "@/components/portal/Palco";
import { Portas } from "@/components/portal/Portas";
import { Aviso18 } from "@/components/ui/Aviso18";
import { portaAberta } from "@/lib/rito/porta";

const NOME = "Escola de Anúbis";

export function Portal() {
  return (
    <Palco>
      <Fumaca />

      {/* Reserva a altura da cena; o título entra sobre a base da balança, onde a arte já se apagou. */}
      <div aria-hidden className="h-[calc(var(--cena)*1.25)] shrink-0" />

      <h1 aria-label={NOME} className="relative -mt-[calc(var(--cena)*0.05)] text-center font-titulo text-[clamp(1.5rem,8vw,3.4rem)] leading-tight font-medium tracking-[0.08em] text-ouro">
        {/* O nome se escreve letra a letra; as palavras não se partem no fim da linha. */}
        {NOME.split(" ").map((palavra, p, todas) => {
          const antes = todas.slice(0, p).join(" ").length;
          return (
            <span key={palavra} aria-hidden>
              <span className="inline-block whitespace-nowrap">
                {[...palavra].map((letra, i) => <span key={i} className="palco-letra" style={{ "--i": antes + i } as CSSProperties}>{letra}</span>)}
              </span>{" "}
            </span>
          );
        })}
      </h1>

      <div className="palco-portas relative mt-6 flex w-full flex-col items-center gap-3"><Portas /></div>
      <div className="palco-aviso relative my-auto pt-7"><Aviso18 porConvite={!portaAberta()} /></div>
    </Palco>
  );
}

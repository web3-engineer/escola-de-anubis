import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Fumaca } from "@/components/fundo/Fumaca";

/**
 * Largura da cena do julgamento (retrato 4:5). Ocupa a largura do celular, mas encolhe
 * em telas baixas para o título e os botões caberem sem rolar.
 */
const CENA = { "--cena": "min(100vw, 30rem, calc(62dvh * 0.8))" } as CSSProperties;

/** Funde as bordas da cena no fundo da página; embaixo, some antes do título. */
const MASCARA: CSSProperties = {
  maskImage: "linear-gradient(to bottom, transparent, #000 10%, #000 60%, transparent 94%), linear-gradient(to right, transparent, #000 14%, #000 86%, transparent)",
  maskComposite: "intersect",
  WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 10%, #000 60%, transparent 94%), linear-gradient(to right, transparent, #000 14%, #000 86%, transparent)",
  WebkitMaskComposite: "source-in",
};

export function Portal() {
  return (
    <main style={CENA} className="relative z-10 flex min-h-dvh flex-col items-center overflow-hidden px-6 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      {/* A Pesagem do Coração ao fundo: Anúbis na balança, Osíris no trono, Thoth escrevendo, Ammit à espera. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
        {/* O preto da arte foi convertido em transparência no próprio arquivo: a cena pousa sobre o fundo da página sem retângulo. */}
        <div style={MASCARA} className="surgir relative aspect-[4/5] w-(--cena)">
          <Image src="/arte/julgamento.webp" alt="" fill priority sizes="(max-width: 480px) 100vw, 480px" className="object-cover" />
        </div>
      </div>
      <Fumaca />

      {/* Reserva a altura da cena; o título entra sobre a base da balança, onde a arte já se apagou. */}
      <div aria-hidden className="h-(--cena) shrink-0" />

      <h1
        className="surgir relative -mt-[calc(var(--cena)*0.04)] text-center font-titulo text-[clamp(2rem,6vw,3.4rem)] font-medium tracking-[0.08em] text-ouro"
        style={{ animationDelay: "0.8s" }}
      >
        Escola de Anúbis
      </h1>
      <p
        className="surgir relative mt-3 max-w-[34ch] text-center font-leitura text-xl leading-snug text-pergaminho/95 italic"
        style={{ animationDelay: "1.2s" }}
      >
        Para quem acorda às três da manhã e não tem com quem falar sobre isso.
      </p>

      <div className="surgir relative mt-8 flex flex-col items-center gap-4" style={{ animationDelay: "1.6s" }}>
        <Link
          href="/rito"
          className="group relative inline-flex items-center gap-3 border border-ouro/70 bg-sangue/30 px-9 py-3.5 font-titulo text-[0.95rem] tracking-[0.12em] text-ouro transition-colors duration-500 hover:bg-sangue/60"
        >
          Iniciar o rito
        </Link>
        <Link href="/rito/entrar" className="py-1 text-sm text-cinza underline-offset-4 hover:text-pergaminho hover:underline">
          Já sou da Escola — entrar
        </Link>
      </div>

      <p className="surgir relative mt-auto pt-10 text-center text-xs text-cinza" style={{ animationDelay: "2s" }}>
        Escola fechada, por convite. Para maiores de 18 anos.
      </p>
    </main>
  );
}

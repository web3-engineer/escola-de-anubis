"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

/**
 * Largura da cena do julgamento (retrato 4:5). Ocupa a largura do celular, mas encolhe
 * em telas baixas para o título, os botões e o aviso caberem sem rolar.
 */
const CENA = { "--cena": "min(100vw, 30rem, calc(56dvh * 0.8))" } as CSSProperties;

/** Funde as bordas da cena no fundo da página; embaixo, some antes do título. */
const MASCARA: CSSProperties = {
  maskImage: "linear-gradient(to bottom, transparent, #000 10%, #000 60%, transparent 94%), linear-gradient(to right, transparent, #000 14%, #000 86%, transparent)",
  maskComposite: "intersect",
  WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 10%, #000 60%, transparent 94%), linear-gradient(to right, transparent, #000 14%, #000 86%, transparent)",
  WebkitMaskComposite: "source-in",
};

/** Depois disto o CSS já mostrou tudo por conta própria (ver .palco em globals.css): recomeçar faria a tela piscar. */
const PRAZO = 3500;

/**
 * O palco da entrada: escuro até a arte chegar, e só então a imagem, o nome da Escola e as portas se acendem, nesta ordem.
 * Numa conexão lenta ninguém fica preso no escuro: passado o prazo, tudo aparece mesmo sem a arte.
 */
export function Palco({ children }: { children: ReactNode }) {
  const [pronto, setPronto] = useState(false);
  const chegou = () => performance.now() < PRAZO && setPronto(true);
  useEffect(() => {
    // Quem volta à entrada por dentro do site: o relógio da página já passou do prazo, mas a cena acabou de começar.
    const t = setTimeout(() => setPronto(true), performance.now() < PRAZO ? 2500 : 0);
    return () => clearTimeout(t);
  }, []);
  return (
    <main style={CENA} data-pronto={pronto} className="palco relative z-10 flex min-h-dvh flex-col items-center overflow-hidden px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {/* A Pesagem do Coração ao fundo: Anúbis na balança, Osíris no trono, Thoth escrevendo, Ammit à espera. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
        {/* O preto da arte foi convertido em transparência no próprio arquivo: a cena pousa sobre o fundo da página sem retângulo. */}
        <div style={MASCARA} className="palco-arte relative aspect-[4/5] w-(--cena)">
          <Image src="/arte/julgamento.webp" alt="" fill priority sizes="(max-width: 480px) 100vw, 480px" className="object-cover" onLoad={chegou} onError={chegou} />
        </div>
      </div>
      {children}
    </main>
  );
}

import Image from "next/image";
import type { ReactNode } from "react";

type Imagem = { src: string; alt: string; largura: number; altura: number };

/**
 * Topo das páginas principais: título em maiúsculas espaçadas, subtítulo em itálico, filete dourado e a ilustração
 * em largura total, que se dissolve no fundo pelas bordas.
 */
export function TopoPagina({ titulo, subtitulo, imagem, children }: { titulo: string; subtitulo: string; imagem?: Imagem; children?: ReactNode }) {
  return (
    <header className="text-center">
      <h1 className="pl-[0.22em] font-titulo text-[clamp(1.45rem,7vw,2.5rem)] leading-tight tracking-[0.22em] text-balance text-pergaminho uppercase">
        {titulo}
      </h1>
      <p className="mt-1.5 font-leitura text-[1.15rem] text-balance text-pergaminho/85 italic md:text-[1.3rem]">{subtitulo}</p>
      <div aria-hidden className="mx-auto mt-4 h-px w-16 bg-ouro/70" />
      {imagem && (
        <Image
          src={imagem.src}
          alt={imagem.alt}
          width={imagem.largura}
          height={imagem.altura}
          preload
          sizes="(min-width: 768px) 42rem, 100vw"
          className="arte-topo -mx-5 mt-3 h-auto w-[calc(100%+2.5rem)] max-w-none md:mx-auto md:w-full md:max-w-[43rem]"
        />
      )}
      {children}
    </header>
  );
}

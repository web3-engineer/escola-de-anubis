import Image from "next/image";
import { Circulo } from "@/components/ornamentos/Circulo";
import { Estrela8 } from "@/components/ornamentos/Estrela8";
import type { CartaPublica } from "@/lib/ritual/leitura";
import { romano } from "@/lib/ritual/romano";

/**
 * Imagem central da carta. Com `arte: true` usa /arte/tarot/{slug}.webp; enquanto a arte final não existe,
 * mostra um placeholder ornamental (círculo, estrela e numeral) na identidade da Escola.
 */
export function CartaArte({ carta, className = "" }: { carta: Pick<CartaPublica, "slug" | "n" | "titulo" | "arte">; className?: string }) {
  if (carta.arte) {
    return (
      <div className={`relative h-full w-full overflow-hidden ${className}`}>
        <Image src={`/arte/tarot/${carta.slug}.webp`} alt={carta.titulo} fill sizes="(max-width: 768px) 60vw, 260px" className="object-cover" />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={carta.titulo}
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,rgb(126_26_23/.55),rgb(11_7_7)_72%)] ${className}`}
    >
      <Circulo className="absolute inset-[6%] h-[88%] w-[88%] text-ouro/45" />
      <Estrela8 tamanho={38} className="relative text-ouro/85" />
      <span className="relative mt-3 font-titulo text-2xl tracking-[0.12em] text-ouro">{romano(carta.n)}</span>
    </div>
  );
}

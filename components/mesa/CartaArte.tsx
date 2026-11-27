import Image from "next/image";
import type { CartaPublica } from "@/lib/ritual/leitura";

/** A arte própria, quando marcada no conteúdo, tem prioridade; o baralho clássico usa PNGs substituíveis por número. */
export function CartaArte({ carta, className = "" }: { carta: Pick<CartaPublica, "slug" | "n" | "titulo" | "arte">; className?: string }) {
  const src = carta.arte ? `/arte/tarot/${carta.slug}.webp` : `/arte/tarot/${String(carta.n).padStart(2, "0")}.png`;
  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      <Image src={src} alt={carta.titulo} fill sizes="(max-width: 768px) 70vw, 280px" className="object-contain" />
    </div>
  );
}

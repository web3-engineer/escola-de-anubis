import Link from "next/link";
import type { ReactNode } from "react";

/** Um cartão de cristal: a peça em relevo em cima, o nome e uma frase embaixo. Com `href`, o cartão inteiro leva à sala. */
export function Sala({ titulo, texto, className = "", href, children }: { titulo: string; texto: string; className?: string; href?: string; children: ReactNode }) {
  return (
    <article data-parada-mobile="" data-surge="" className={`cristal flex flex-col ${className}`}>
      <div aria-hidden className="sala-palco">{children}</div>
      <div className="px-7 pb-7">
        <h3 className="font-titulo text-[1.4rem]">{href ? <Link href={href} className="after:absolute after:inset-0 after:rounded-[inherit]">{titulo}</Link> : titulo}</h3>
        <p className="mt-1 font-leitura text-[1.25rem] leading-snug text-pergaminho/95">{texto}</p>
      </div>
    </article>
  );
}

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { IconeSeta } from "@/components/nav/icones";

/** Cartão horizontal do Templo: arte à esquerda, filete, título e texto, seta. O cartão inteiro é o link. */
export function CartaoTemplo({ href, arte, titulo, largo = false, children }: { href: string; arte: string; titulo: string; /** Na tela larga, ocupa a linha toda. */ largo?: boolean; children: ReactNode }) {
  return (
    <Link href={href} className={`vidro group flex min-h-[7.5rem] items-stretch overflow-hidden transition-colors hover:border-ouro/50! ${largo ? "lg:col-span-2" : ""}`}>
      <span className="arte-painel flex w-[38%] shrink-0 md:w-52 lg:w-44 items-center">
        <span className="relative block aspect-[3/2] w-full">
          <Image src={arte} alt="" fill sizes="(min-width: 768px) 16rem, 38vw" className="arte-cartao object-cover" />
        </span>
      </span>
      <span aria-hidden className="my-4 w-px shrink-0 bg-bronze/40" />
      <span className="flex min-w-0 flex-1 items-center gap-2 py-4 pr-3 pl-4">
        <span className="min-w-0 flex-1">
          <span className="block font-titulo text-[0.95rem] leading-snug tracking-[0.12em] text-pergaminho uppercase max-[340px]:text-[0.8rem] max-[340px]:tracking-[0.05em] min-[380px]:text-[1.05rem]">{titulo}</span>
          <span className="mt-1 block font-leitura text-[1rem] leading-snug text-pergaminho/85 italic">{children}</span>
        </span>
        <span className="shrink-0 text-ouro transition-transform group-hover:translate-x-0.5"><IconeSeta /></span>
      </span>
    </Link>
  );
}

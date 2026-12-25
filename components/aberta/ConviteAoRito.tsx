import Link from "next/link";
import type { ReactNode } from "react";
import { LinkComecar } from "@/components/portal/LinkComecar";

/** O fim do que se lê sem conta: a porta da Escola. */
export function ConviteAoRito({ titulo, children, botao = "Fazer o rito de entrada" }: { titulo: string; children: ReactNode; botao?: string }) {
  return (
    <section aria-labelledby="convite" className="cristal mt-14 px-6 py-9 text-center md:px-12">
      <h2 id="convite" className="font-titulo text-[clamp(1.5rem,6vw,2rem)] leading-tight text-balance text-ouro">{titulo}</h2>
      <p className="mx-auto mt-3 max-w-[44ch] font-leitura text-[1.25rem] leading-snug text-balance text-pergaminho/95">{children}</p>
      <div className="mt-6 flex flex-col items-center gap-2">
        <LinkComecar className="landing-botao inline-flex min-h-12 items-center rounded-full px-6 py-3 font-titulo text-[1rem] whitespace-nowrap">{botao}</LinkComecar>
        <Link href="/rito/entrar" className="px-3 py-2 text-pergaminho/90 underline-offset-4 hover:text-ouro hover:underline">Já sou da Escola</Link>
      </div>
      <p className="mt-2 text-cinza">Entrar e estudar não custa nada.</p>
    </section>
  );
}

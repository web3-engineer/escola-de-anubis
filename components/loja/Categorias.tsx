import Image from "next/image";
import Link from "next/link";
import { IconeSeta } from "@/components/nav/icones";
import type { CategoriaVitrine } from "@/lib/loja/categorias";

/** Grade de categorias da Loja (só as que têm produto publicado). Cada cartão filtra a vitrine abaixo. */
export function Categorias({ categorias, ativa }: { categorias: CategoriaVitrine[]; ativa?: string }) {
  return (
    <nav aria-label="Categorias das recomendações">
      <ul className="grid grid-cols-2 gap-3 sm:gap-4">
        {categorias.map((c) => {
          const marcada = c.chave === ativa;
          return (
            <li key={c.chave} className="min-w-0">
              <Link
                href={`/recomendacoes?categoria=${encodeURIComponent(c.nome)}#vitrine`}
                aria-current={marcada ? "true" : undefined}
                className={`vidro group flex h-full flex-col overflow-hidden transition-colors hover:border-ouro/50! ${marcada ? "border-ouro/80!" : ""}`}
              >
                <span className="arte-painel relative block aspect-[2/1] w-full">
                  {c.arte ? (
                    <Image src={c.arte} alt="" fill sizes="(min-width: 768px) 20rem, 46vw" className="arte-cartao object-cover" />
                  ) : (
                    <span aria-hidden className="flex h-full items-center justify-center font-leitura text-5xl text-[#dfc181]/75">✧</span>
                  )}
                </span>
                <span className="flex flex-1 flex-col justify-end px-3 pt-1 pb-3.5 sm:px-4">
                  <span className="block font-titulo text-[0.78rem] tracking-[0.08em] text-pergaminho uppercase hyphens-auto [overflow-wrap:anywhere] min-[380px]:text-[0.95rem] min-[380px]:tracking-[0.14em]">{c.nome}</span>
                  <span className="flex items-end gap-1">
                    <span className="min-w-0 flex-1 font-leitura text-[0.92rem] leading-snug text-pergaminho/80 italic min-[380px]:text-[1rem]">{c.subtitulo}</span>
                    <span className="shrink-0 pb-0.5 text-ouro transition-transform group-hover:translate-x-0.5"><IconeSeta tamanho={18} /></span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

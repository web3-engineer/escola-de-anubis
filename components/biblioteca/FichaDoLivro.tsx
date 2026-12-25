import Image from "next/image";
import type { ReactNode } from "react";
import type { Texto } from "@/lib/biblioteca/carregar";
import { CapaDesenhada } from "./CapaDesenhada";
import { SeloNatureza } from "./SeloNatureza";

/** O alto da ficha: a capa, quem escreveu e os botões de quem a mostra. */
export function CabecaDoLivro({ t, children }: { t: Texto; children?: ReactNode }) {
  return (
    <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-end">
      <figure className="shrink-0">
        <div data-capa="ficha" className="relative aspect-[5/7] w-40 overflow-hidden rounded-[2px_4px_4px_2px] shadow-[8px_10px_18px_rgb(0_0_0/.6)] ring-1 ring-black/40" style={{ background: t.capaCor ?? "#3a2a2a" }}>
          {t.capa ? (
            <>
              <Image src={t.capa} alt={`Capa de ${t.titulo}`} fill sizes="160px" priority className="object-cover" />
              {t.capaTitulo && (
                <span className="absolute inset-0 block">
                  <CapaDesenhada titulo={t.titulo} cor={t.capaCor ?? "#3a2a2a"} sobreCapaReal />
                </span>
              )}
            </>
          ) : (
            <CapaDesenhada titulo={t.titulo} autor={t.autor} cor={t.capaCor ?? "#3a2a2a"} />
          )}
        </div>
        <figcaption className="mt-2 max-w-40 text-[0.7rem] leading-snug text-cinza">
          {t.capa && t.capaFonte ? (
            <>
              Capa de edição antiga em domínio público,{" "}
              <a href={t.capaFonte} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-pergaminho">via Internet Archive</a>.
            </>
          ) : (
            "Capa desenhada pela Escola."
          )}
        </figcaption>
      </figure>
      <div>
        <h1 className="font-titulo text-[2rem] leading-tight tracking-[0.03em] text-ouro">{t.titulo}</h1>
        <p className="mt-1 text-cinza">
          {t.autor}, {t.ano}
          {t.tradutor ? ` · tradução inglesa de ${t.tradutor}` : ""}
          {t.paginasAprox ? ` · cerca de ${t.paginasAprox} páginas` : ""}
        </p>
        <div className="mt-3"><SeloNatureza natureza={t.natureza} /></div>
        {children}
      </div>
    </div>
  );
}

/** Do que o livro trata, de que edição veio e quem traduziu. */
export function SobreOLivro({ t }: { t: Texto }) {
  return (
    <>
      {t.imagem && (
        // eslint-disable-next-line @next/next/no-img-element -- prancha estática do próprio app
        <img src={t.imagem} alt={`Prancha de ${t.titulo}`} className="mt-6 w-full border border-bronze/40 bg-carvao/60" loading="lazy" />
      )}
      {t.resumo && <p className="mt-5 font-leitura text-xl leading-relaxed text-pergaminho/95 italic">{t.resumo}</p>}
      {t.avisoEditorial && <p className="mt-5 border-l-2 border-brasa/70 pl-3 text-[0.95rem] text-pergaminho/95">{t.avisoEditorial}</p>}
      <p className="mt-5 border-l-2 border-bronze/50 pl-3 text-sm text-pergaminho/95">
        {t.nota ?? "Original em domínio público. Tradução da Escola (feita com IA e revisada), não oficial."}
        {t.edicao ? ` Edição usada: ${t.edicao.replace(/\.$/, "")}.` : ""}
        {t.fonte && (
          <>
            {" "}
            <a href={t.fonte} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-pergaminho">Fonte do original</a>.
          </>
        )}
      </p>
    </>
  );
}

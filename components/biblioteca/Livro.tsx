import Image from "next/image";
import { espessuraLombada, tituloCurto } from "@/lib/biblioteca/capa";
import type { ObraResumo } from "@/lib/biblioteca/carregar";
import { CapaDesenhada } from "./CapaDesenhada";
import { LinkLeitura } from "./LinkLeitura";

export type LivroNaEstante = Pick<ObraResumo, "obra" | "titulo" | "autor" | "capa" | "capaCor" | "capaTitulo" | "paginasAprox">;

/** Livro em pé (3D em CSS): capa real quando existe, lombada gerada, folhas na lateral. Tocado, ele se abre na leitura. */
export function Livro({ o, raiz }: { o: LivroNaEstante; raiz: string }) {
  const cor = o.capaCor ?? "#3a2a2a";
  const curto = tituloCurto(o.titulo);
  return (
    <LinkLeitura href={`${raiz}/${o.obra}`} livro={{ titulo: o.titulo, autor: o.autor, capa: o.capa, cor, capaTitulo: o.capaTitulo }} aria-label={`Abrir ${o.titulo}`} title={`Abrir ${o.titulo}`} className="livro-cena group block outline-none">
      <span className="livro" style={{ "--d": `${espessuraLombada(o.paginasAprox)}px`, "--cor": cor } as React.CSSProperties}>
        <span data-capa className="livro-face livro-frente" style={{ background: cor }}>
          {o.capa ? (
            <>
              <Image src={o.capa} alt="" fill sizes="120px" className="object-cover" />
              {o.capaTitulo && (
                <span className="absolute inset-0 block">
                  <CapaDesenhada titulo={o.titulo} cor={cor} sobreCapaReal />
                </span>
              )}
            </>
          ) : (
            <CapaDesenhada titulo={o.titulo} autor={o.autor} cor={cor} />
          )}
        </span>
        <span className="livro-face livro-costas" />
        <span className="livro-face livro-lombada">
          <span className="livro-lombada-texto">{curto}</span>
        </span>
        <span className="livro-face livro-folhas" />
      </span>
    </LinkLeitura>
  );
}

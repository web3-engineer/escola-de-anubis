import type { ReactNode } from "react";

const ETAPAS = ["Convite", "Credencial", "Nascimento", "Perguntas", "Selo"];

/** Cabeçalho de cada etapa do rito. É uma sequência real, por isso numerada; sem `n` (a volta de quem já é da casa), sem trilha. */
export function Etapa({ n, titulo, children }: { n?: number; titulo: string; children?: ReactNode }) {
  return (
    <header className="mb-8 text-center">
      {n !== undefined && (
        <ol className="mb-6 flex justify-center gap-2" aria-label={`Etapa ${n} de ${ETAPAS.length}`}>
          {ETAPAS.map((e, i) => (
            <li
              key={e}
              title={e}
              className={`h-1 w-8 ${i + 1 < n ? "bg-ouro/70" : i + 1 === n ? "bg-brasa" : "bg-bronze/30"}`}
            />
          ))}
        </ol>
      )}
      <h1 className="font-titulo text-[1.9rem] leading-tight tracking-[0.04em] text-ouro">{titulo}</h1>
      {children && <div className="mx-auto mt-3 max-w-[46ch] font-leitura text-lg text-pergaminho/95 italic">{children}</div>}
    </header>
  );
}

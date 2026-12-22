import ReactMarkdown from "react-markdown";
import type { ReactNode } from "react";

/** Uma seção de leitura do Selo: rótulo pequeno, título dourado e o texto em Cormorant. */
export function Leitura({ rotulo, titulo, subtitulo, texto, children }: { rotulo: string; titulo: string; subtitulo?: string; texto?: string; children?: ReactNode }) {
  return (
    <section className="border-t border-bronze/25 py-8">
      <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa uppercase">{rotulo}</p>
      <h2 className="mt-1 font-titulo text-[1.45rem] tracking-[0.03em] text-ouro">{titulo}</h2>
      {subtitulo && <p className="mt-1 text-[0.95rem] text-cinza">{subtitulo}</p>}
      {texto ? (
        <div className="leitura mt-4 space-y-4 font-leitura text-[1.18rem] leading-relaxed text-pergaminho/95">
          <ReactMarkdown>{texto}</ReactMarkdown>
        </div>
      ) : (
        <p className="mt-4 text-cinza italic">Esta leitura ainda está sendo escrita.</p>
      )}
      {children}
    </section>
  );
}

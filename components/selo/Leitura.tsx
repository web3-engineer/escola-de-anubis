import ReactMarkdown from "react-markdown";
import type { ReactNode } from "react";

/** Uma leitura do mapa: título dourado e o texto em Cormorant. */
export function Leitura({ titulo, subtitulo, texto, children }: { titulo: string; subtitulo?: string; texto?: string; children?: ReactNode }) {
  return (
    <section className="vidro p-6">
      <h2 className="font-titulo text-[1.5rem] leading-tight text-ouro">{titulo}</h2>
      {subtitulo && <p className="mt-1 text-[0.95rem] text-cinza">{subtitulo}</p>}
      {texto ? (
        <div className="leitura mt-4 space-y-4 font-leitura text-[1.22rem] leading-relaxed text-pergaminho/95">
          <ReactMarkdown>{texto}</ReactMarkdown>
        </div>
      ) : (
        <p className="mt-4 text-cinza italic">Esta leitura ainda está sendo escrita.</p>
      )}
      {children}
    </section>
  );
}

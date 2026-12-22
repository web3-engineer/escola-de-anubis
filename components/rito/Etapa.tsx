import type { ReactNode } from "react";

/** Cabeçalho das telas de quem já é da casa (entrar, recuperar o acesso). */
export function Etapa({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className="mb-8 text-center">
      <h1 className="font-titulo text-[1.9rem] leading-tight tracking-[0.04em] text-ouro">{titulo}</h1>
      {children && <div className="mx-auto mt-3 max-w-[46ch] font-leitura text-lg text-pergaminho/95 italic">{children}</div>}
    </header>
  );
}

import type { ComponentProps, ReactNode } from "react";

export function Rotulo({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block font-leitura text-lg text-pergaminho/90">
      {children}
    </label>
  );
}

const estiloCampo =
  "w-full border-0 border-b border-bronze/60 bg-transparent px-0 py-2 text-lg text-pergaminho placeholder:text-cinza/70 focus:border-ouro focus:ring-0 focus:outline-none";

export function Entrada(p: ComponentProps<"input">) {
  return <input {...p} className={`${estiloCampo} ${p.className ?? ""}`} />;
}

export function AreaTexto(p: ComponentProps<"textarea">) {
  return <textarea {...p} className={`${estiloCampo} min-h-32 resize-y border border-bronze/40 px-3 ${p.className ?? ""}`} />;
}

export function Ajuda({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 text-sm text-cinza">{children}</p>;
}

export function Erro({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-3 border-l-2 border-brasa pl-3 text-[0.95rem] text-[#e9a297]">
      {children}
    </p>
  );
}

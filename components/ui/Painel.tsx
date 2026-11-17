import type { ReactNode } from "react";

/** Superfície da Escola: carvão com fio dourado interno, cantos marcados com um ponto. */
export function Painel({ children, className = "", as: Tag = "section" }: { children: ReactNode; className?: string; as?: "section" | "article" | "div" }) {
  return (
    <Tag className={`relative border border-bronze/35 bg-carvao/80 p-6 backdrop-blur-[2px] ${className}`}>
      <span aria-hidden className="pointer-events-none absolute inset-1.5 border border-ouro/10" />
      {children}
    </Tag>
  );
}

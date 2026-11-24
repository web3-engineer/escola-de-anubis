import type { ReactNode } from "react";

/** Superfície da Escola: carvão com fio dourado interno, cantos marcados com um ponto. */
export function Painel({ children, className = "", as: Tag = "section" }: { children: ReactNode; className?: string; as?: "section" | "article" | "div" }) {
  return (
    <Tag className={`vidro relative p-6 ${className}`}>
      {children}
    </Tag>
  );
}

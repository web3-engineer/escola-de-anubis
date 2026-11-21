"use client";

import type { ReactNode } from "react";
import { useCaderno } from "./CadernoProvider";

/** Botão que abre o caderno numa página específica (listas "Suas notas sobre isto" e "Meu caderno"). */
export function AbrirNoCaderno({ id, children, className = "" }: { id: string; children: ReactNode; className?: string }) {
  const { abrir } = useCaderno();
  return (
    <button type="button" onClick={() => abrir(id)} className={`block w-full text-left ${className}`}>
      {children}
    </button>
  );
}

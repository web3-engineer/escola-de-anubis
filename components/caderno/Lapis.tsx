"use client";

import { useCaderno } from "./CadernoProvider";

/** O lápis do caderno: sempre no topo, em toda tela do membro. */
export function Lapis({ className = "" }: { className?: string }) {
  const { aberto, abrir, fechar } = useCaderno();
  return (
    <button
      data-lapis
      type="button"
      aria-label={aberto ? "Fechar caderno" : "Abrir caderno"}
      aria-expanded={aberto}
      onClick={() => (aberto ? fechar() : abrir())}
      className={`flex items-center text-cinza hover:text-pergaminho ${aberto ? "text-ouro" : ""} ${className}`}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
        <path d="M4 20l1.2-4.6L15.6 5a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8 4 20Z" />
        <path d="M14 6.6l3.4 3.4" />
      </svg>
    </button>
  );
}

import type { ReactNode } from "react";

/** Ícones dourados da faixa do topo do Programa de Afiliados (decorativos: o texto ao lado dá o nome). */
function Ouro({ children, largura = 40 }: { children: ReactNode; largura?: number }) {
  return (
    <svg viewBox="0 0 40 32" width={largura} height={(largura * 32) / 40} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="text-ouro">
      {children}
    </svg>
  );
}

export const IconeMoedas = () => (
  <Ouro>
    <ellipse cx="23" cy="7" rx="7.5" ry="2.8" />
    <path d="M15.5 7v4c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V7M15.5 11v4c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-4M30.5 15v4c0 1.5-3.4 2.8-7.5 2.8" />
    <ellipse cx="15" cy="17.5" rx="7.5" ry="2.8" />
    <path d="M7.5 17.5v4c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-4M7.5 21.5v4c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-4" />
  </Ouro>
);

export const IconePorcentagem = () => (
  <Ouro>
    <circle cx="20" cy="16" r="13" />
    <path d="M25 10.5 15 21.5" />
    <circle cx="15.6" cy="11.6" r="2.1" />
    <circle cx="24.4" cy="20.4" r="2.1" />
  </Ouro>
);

export const IconeInfinito = () => (
  <Ouro largura={48}>
    <path d="M20 16c-3.2-4.2-5.6-6.3-9-6.3a6.3 6.3 0 0 0 0 12.6c3.4 0 5.8-2.1 9-6.3Zm0 0c3.2 4.2 5.6 6.3 9 6.3a6.3 6.3 0 0 0 0-12.6c-3.4 0-5.8 2.1-9 6.3Z" />
  </Ouro>
);

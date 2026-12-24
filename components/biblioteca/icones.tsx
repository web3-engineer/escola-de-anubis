import type { ReactNode } from "react";

/** Ícones da leitura. Sempre decorativos: o nome vem do botão. */
const Cheio = ({ children, tamanho = 18 }: { children: ReactNode; tamanho?: number }) => (
  <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>{children}</svg>
);
type P = { tamanho?: number };
export const IconeTocar = ({ tamanho }: P) => <Cheio tamanho={tamanho}><path d="M8 5.5v13l10.5-6.5L8 5.5Z" /></Cheio>;
export const IconePausar = ({ tamanho }: P) => <Cheio tamanho={tamanho}><path d="M7.5 6h2.6v12H7.5zM13.9 6h2.6v12h-2.6z" /></Cheio>;
export const IconeAnterior = ({ tamanho }: P) => <Cheio tamanho={tamanho}><path d="M18 6.5v11L9.5 12 18 6.5ZM6.5 6.5v11" /></Cheio>;
export const IconeProximo = ({ tamanho }: P) => <Cheio tamanho={tamanho}><path d="M6 6.5v11l8.5-5.5L6 6.5ZM17.5 6.5v11" /></Cheio>;

/** A bandeira redonda do inglês, nos tons da Escola. */
export const IconeIngles = ({ tamanho = 18 }: P) => (
  <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} aria-hidden className="shrink-0 overflow-hidden rounded-full">
    <path fill="#24406f" d="M0 0h24v24H0z" />
    <path stroke="#f6eedb" strokeWidth="4.6" d="m0 0 24 24M24 0 0 24" />
    <path stroke="#b23a2e" strokeWidth="1.7" d="m0 0 24 24M24 0 0 24" />
    <path stroke="#f6eedb" strokeWidth="7.4" d="M12 0v24M0 12h24" />
    <path stroke="#b23a2e" strokeWidth="4.2" d="M12 0v24M0 12h24" />
  </svg>
);

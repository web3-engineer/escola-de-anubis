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

const Traco = ({ children, tamanho = 20 }: { children: ReactNode; tamanho?: number }) => (
  <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);
/** Um rosto que fala. */
export const IconeVoz = ({ tamanho }: P) => <Traco tamanho={tamanho}><path d="M9.5 20v-2.6H7a1.5 1.5 0 0 1-1.5-1.5v-2.2L4 12.8l1.6-2.6C5.6 6.6 7.8 4 11 4c1.6 0 2.9.6 3.8 1.6M14 9.5c1 1.4 1 3.6 0 5M16.8 7.5c2 2.6 2 6.4 0 9M19.6 5.5c2.9 3.8 2.9 9.2 0 13" /></Traco>;
export const IconeVolume = ({ tamanho, mudo = false }: P & { mudo?: boolean }) => <Traco tamanho={tamanho}><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5Z" />{mudo ? <path d="m15.5 9.8 4.6 4.6m0-4.6-4.6 4.6" /> : <path d="M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.6a7.6 7.6 0 0 1 0 10.8" />}</Traco>;
export const IconeCompartilhar = ({ tamanho }: P) => <Traco tamanho={tamanho}><path d="M12 14.5V3.8M8.2 7.2 12 3.5l3.8 3.7M8 10.5H6v10h12v-10h-2" /></Traco>;
export const IconeNota = ({ tamanho, cheio = false }: P & { cheio?: boolean }) => <Traco tamanho={tamanho}><path d="M4 20l1.2-4.6L15.6 5a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8 4 20Z" fill={cheio ? "currentColor" : "none"} />{!cheio && <path d="M14 6.6l3.4 3.4" />}</Traco>;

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

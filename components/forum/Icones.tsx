import type { ReactNode } from "react";

const Traco = ({ children, cheio = false }: { children: ReactNode; cheio?: boolean }) => (
  <svg viewBox="0 0 24 24" width="25" height="25" fill={cheio ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);
export const IconeCoracao = ({ cheio }: { cheio?: boolean }) => <Traco cheio={cheio}><path d="M12 20.3S3.6 15.4 3.6 9.3A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.4 2.6c0 6.1-8.4 11-8.4 11Z" /></Traco>;
export const IconeComentario = () => <Traco><path d="M20.4 11.6a8.1 8.1 0 0 1-11.9 7.2L3.8 20.2l1.4-4.6a8.1 8.1 0 1 1 15.2-4Z" /></Traco>;
export const IconeEnviar = () => <Traco><path d="M20.5 3.5 10.2 13.8M20.5 3.5 14 20.5l-3.8-6.7-6.7-3.8 17-6.5Z" /></Traco>;
export const IconeFoto = () => <Traco><path d="M3.5 5h17v14h-17z" /><circle cx="8.7" cy="9.7" r="1.6" /><path d="m4 17.5 5.2-4.6 3.3 2.8 4-3.9 4 4" /></Traco>;
export const IconeVarias = () => <Traco><path d="M8 4h12v12H8z" /><path d="M16 16v4H4V8h4" /></Traco>;
export const IconeMais = () => <Traco><path d="M12 5v14M5 12h14" /></Traco>;
export const IconePontos = () => <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>;
export const IconeVoltar = () => <Traco><path d="m14.5 5-7 7 7 7" /></Traco>;

import type { ReactNode } from "react";

const Traco = ({ children, cheio = false, tamanho = 24 }: { children: ReactNode; cheio?: boolean; tamanho?: number }) => (
  <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} fill={cheio ? "currentColor" : "none"} stroke={cheio ? "none" : "currentColor"} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);
export const IconeTocar = ({ tamanho }: { tamanho?: number }) => <Traco cheio tamanho={tamanho}><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5a.8.8 0 0 0-1.2.7Z" /></Traco>;
export const IconePausa = ({ tamanho }: { tamanho?: number }) => <Traco cheio tamanho={tamanho}><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" /></Traco>;
export const IconeComSom = ({ tamanho }: { tamanho?: number }) => <Traco tamanho={tamanho}><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5Z" /><path d="M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.6a7.6 7.6 0 0 1 0 10.8" /></Traco>;
export const IconeSemSom = ({ tamanho }: { tamanho?: number }) => <Traco tamanho={tamanho}><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5Z" /><path d="m15.5 9.8 4.6 4.6m0-4.6-4.6 4.6" /></Traco>;
export const IconeTelaCheia = ({ tamanho }: { tamanho?: number }) => <Traco tamanho={tamanho}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></Traco>;
export const IconeMicrofone = ({ cortado, tamanho }: { cortado?: boolean; tamanho?: number }) => <Traco tamanho={tamanho}><rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />{cortado && <path d="m4 4 16 16" />}</Traco>;
export const IconeVideo = ({ cortado, tamanho }: { cortado?: boolean; tamanho?: number }) => <Traco tamanho={tamanho}><rect x="3" y="6.5" width="12.5" height="11" rx="2" /><path d="m15.5 11 5-3v8l-5-3" />{cortado && <path d="m4 3.5 16 17" />}</Traco>;

import type { ReactNode } from "react";

const Traco = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>;
export const IconeVirar = () => <Traco><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5" /></Traco>;
export const IconeTela = () => <Traco><rect x="3" y="4.5" width="18" height="12" rx="1.5" /><path d="M8.5 20h7M12 13.5V8m0 0L9.6 10.4M12 8l2.4 2.4" /></Traco>;
export const IconeMao = () => <Traco><path d="M8 12V5.6a1.4 1.4 0 0 1 2.8 0V11m0-6.4a1.4 1.4 0 0 1 2.8 0V11m0-5a1.4 1.4 0 0 1 2.8 0v6.5m0-4a1.4 1.4 0 0 1 2.8 0V14c0 4-2.5 6.7-6.2 6.7-3 0-4.6-1.2-6-3.6L4.7 13.300a1.400 1.400 0 0 1 2.300-1.500L8 13" /></Traco>;
export const IconeGente = () => <Traco><circle cx="9" cy="8.500" r="3.200" /><path d="M3 19c.4-3.300 2.700-5.200 6-5.200s5.600 1.900 6 5.200M15.500 5.600a3.200 3.200 0 0 1 0 5.800M17.500 14.200c2 .7 3.200 2.400 3.500 4.800" /></Traco>;
export const IconeCompartilhar = () => <Traco><path d="M12 15V4m0 0L8 8m4-4 4 4M5 12.500V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6.500" /></Traco>;
export const IconeFechar = () => <Traco><path d="m6 6 12 12M18 6 6 18" /></Traco>;
export const IconeAlfinete = () => <Traco><path d="M9 4h6l-.8 6 2.800 3H7l2.800-3L9 4ZM12 13v7" /></Traco>;
export const IconeOlho = () => <Traco><path d="M2.500 12S6 5.800 12 5.800 21.500 12 21.500 12 18 18.200 12 18.200 2.500 12 2.500 12Z" /><circle cx="12" cy="12" r="2.800" /></Traco>;

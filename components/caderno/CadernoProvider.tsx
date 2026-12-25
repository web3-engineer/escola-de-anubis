"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { PainelCaderno } from "./PainelCaderno";

/** Onde o caderno abre: numa nota (`id`), nas notas de um trecho da página (`ancora`) ou na lista toda. */
export type Alvo = { id?: string; ancora?: string; pedido: number };
type Caderno = { aberto: boolean; abrir: (onde?: string | { ancora: string }) => void; fechar: () => void };
const Contexto = createContext<Caderno | null>(null);

export function useCaderno(): Caderno {
  const c = useContext(Contexto);
  if (!c) throw new Error("useCaderno fora do CadernoProvider");
  return c;
}

/** Guarda o estado do caderno no layout do membro: o painel continua aberto enquanto se navega. */
export function CadernoProvider({ dono, publica = false, children }: { dono: string; /** Quem publica no feed pode levar uma nota para lá. */ publica?: boolean; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [alvo, setAlvo] = useState<Alvo>({ pedido: 0 });
  const abrir = useCallback((onde?: string | { ancora: string }) => {
    setAlvo((a) => ({ ...(typeof onde === "string" ? { id: onde } : onde), pedido: a.pedido + 1 }));
    setAberto(true);
  }, []);
  // O painel registra aqui o próprio fechamento (que grava o pendente antes de sumir).
  const fechamento = useRef<(() => Promise<void>) | null>(null);
  const finalizar = useCallback(() => {
    setAberto(false);
    // Há um lápis por tamanho de tela; o foco volta ao que está visível.
    [...document.querySelectorAll<HTMLButtonElement>("[data-lapis]")].find((b) => b.offsetParent !== null)?.focus();
  }, []);
  const registrar = useCallback((f: (() => Promise<void>) | null) => {
    fechamento.current = f;
  }, []);
  const fechar = useCallback(() => {
    if (fechamento.current) void fechamento.current();
    else finalizar();
  }, [finalizar]);
  const valor = useMemo(() => ({ aberto, abrir, fechar }), [aberto, abrir, fechar]);
  return (
    <Contexto.Provider value={valor}>
      {children}
      {aberto && <PainelCaderno dono={dono} publica={publica} alvo={alvo} aoFechar={finalizar} registrar={registrar} />}
    </Contexto.Provider>
  );
}

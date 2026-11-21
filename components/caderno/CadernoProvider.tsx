"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { PainelCaderno } from "./PainelCaderno";

type Caderno = { aberto: boolean; abrir: (idPagina?: string) => void; fechar: () => void };
const Contexto = createContext<Caderno | null>(null);

export function useCaderno(): Caderno {
  const c = useContext(Contexto);
  if (!c) throw new Error("useCaderno fora do CadernoProvider");
  return c;
}

/** Guarda o estado do caderno no layout do membro: o painel continua aberto enquanto se navega. */
export function CadernoProvider({ dono, children }: { dono: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [alvo, setAlvo] = useState<{ id: string | null; pedido: number }>({ id: null, pedido: 0 });
  const abrir = useCallback((idPagina?: string) => {
    setAlvo((a) => ({ id: idPagina ?? null, pedido: a.pedido + 1 }));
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
      {aberto && <PainelCaderno dono={dono} alvo={alvo} aoFechar={finalizar} registrar={registrar} />}
    </Contexto.Provider>
  );
}

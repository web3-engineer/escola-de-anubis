"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DURACAO, lugar, PASSOS, TOTAL, type Passo } from "@/lib/ritual/embaralhar";
import { criarColetor } from "@/lib/ritual/entropia";
import { EncantoMesa } from "./EncantoMesa";

const CARTAS = Array.from({ length: TOTAL }, (_, i) => i);
const FALAS: Record<Passo, string> = {
  pronto: "Respire e toque no baralho.",
  corte: "O baralho se divide…",
  cascata: "As cartas se misturam…",
  corte2: "O baralho se divide outra vez…",
  cascata2: "As cartas se misturam…",
  leque: "As cartas se abrem diante de você…",
  escolhida: "A sua carta vem ao seu encontro…",
};

/**
 * O baralho já em tamanho grande, com as cartas juntas. Um toque basta: ele se corta, se mistura duas vezes, abre em
 * leque e a carta do dia vem para a frente. O sorteio é do servidor e corre enquanto as cartas se mexem.
 */
export function Baralho({ onCortar, desabilitado = false, cartaSorteada, onSelecionada }: { onCortar: (entropia: string) => void; desabilitado?: boolean; cartaSorteada?: number; onSelecionada?: () => void }) {
  const reduzir = useReducedMotion();
  const coletor = useRef(criarColetor());
  const mostrarCarta = useRef(onSelecionada);
  const [passo, setPasso] = useState<Passo>("pronto");
  const [largura, setLargura] = useState(260);
  const palco = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false);

  useEffect(() => { mostrarCarta.current = onSelecionada; }, [onSelecionada]);

  useEffect(() => {
    const el = palco.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const o = new ResizeObserver(() => { if (el.offsetWidth) setLargura(el.offsetWidth); });
    o.observe(el);
    return () => o.disconnect();
  }, []);

  // Um passo chama o outro; o leque espera a resposta do servidor, se ela ainda não chegou.
  useEffect(() => {
    if (passo === "pronto" || passo === "escolhida") return;
    const t = window.setTimeout(() => {
      if (passo === "leque") setAberto(true);
      else setPasso(PASSOS[PASSOS.indexOf(passo) + 1]!);
    }, reduzir ? 0 : DURACAO[passo]);
    return () => window.clearTimeout(t);
  }, [passo, reduzir]);

  const chegou = aberto && cartaSorteada !== undefined;
  const agora: Passo = chegou ? "escolhida" : passo;

  useEffect(() => {
    if (!chegou) return;
    const t = window.setTimeout(() => mostrarCarta.current?.(), reduzir ? 0 : 900);
    return () => window.clearTimeout(t);
  }, [chegou, reduzir]);

  function embaralhar() {
    if (passo !== "pronto" || desabilitado) return;
    onCortar(coletor.current.resultado());
    setPasso(reduzir ? "leque" : "corte");
  }

  return (
    <div className="relative flex w-full flex-col items-center gap-4">
      <EncantoMesa fase={chegou ? "revelacao" : passo === "pronto" ? "calmo" : "ritual"} />
      <div ref={palco} className="relative aspect-[2/3] w-full max-w-[260px]">
        <button
          type="button"
          onClick={embaralhar}
          onPointerDown={(e) => coletor.current.registrar(e.clientX, e.clientY, e.timeStamp)}
          onPointerMove={(e) => { if (passo === "pronto") coletor.current.registrar(e.clientX, e.clientY, e.timeStamp); }}
          disabled={desabilitado || passo !== "pronto"}
          aria-label="Embaralhar as cartas"
          className={`baralho ${passo === "pronto" ? "baralho-espera" : ""}`}
        >
          {CARTAS.map((i) => {
            const l = lugar(i, agora, cartaSorteada);
            return (
              <motion.span
                key={i}
                aria-hidden
                className="carta-verso"
                initial={false}
                style={{ zIndex: l.z }}
                animate={{ x: l.x * largura, y: l.y * largura, rotate: l.rotate, scale: l.scale, opacity: l.opacity }}
                transition={reduzir ? { duration: 0 } : { duration: agora === "escolhida" ? 0.8 : agora === "leque" ? 0.6 : 0.42, delay: l.atraso, ease: [0.22, 1, 0.36, 1] }}
              />
            );
          })}
        </button>
      </div>
      <p className="relative min-h-7 text-center font-leitura text-xl text-pergaminho" role="status">{FALAS[agora]}</p>
    </div>
  );
}

"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Circulo } from "@/components/ornamentos/Circulo";
import { Estrela8 } from "@/components/ornamentos/Estrela8";
import { Botao } from "@/components/ui/Botao";
import { criarColetor } from "@/lib/ritual/entropia";
import { EncantoMesa } from "./EncantoMesa";

type Fase = "pronto" | "cortando" | "misturando" | "abrindo" | "aguardando";
const CARTAS = Array.from({ length: 22 }, (_, i) => i);

/** O sorteio continua no servidor. Cada verso representa o arcano com o mesmo número. */
export function Baralho({ onCortar, desabilitado = false, cartaSorteada, onSelecionada }: { onCortar: (entropia: string) => void; desabilitado?: boolean; cartaSorteada?: number; onSelecionada?: () => void }) {
  const reduzir = useReducedMotion();
  const coletor = useRef(criarColetor());
  const gestoAtivo = useRef(false);
  const entropia = useRef("");
  const chamarSorteio = useRef(onCortar);
  const mostrarCarta = useRef(onSelecionada);
  const [fase, setFase] = useState<Fase>("pronto");

  useEffect(() => { chamarSorteio.current = onCortar; }, [onCortar]);
  useEffect(() => { mostrarCarta.current = onSelecionada; }, [onSelecionada]);

  useEffect(() => {
    if (fase === "pronto" || fase === "aguardando") return;
    const duracao = reduzir ? 0 : fase === "cortando" ? 650 : fase === "misturando" ? 1650 : 900;
    const timer = window.setTimeout(() => {
      if (fase === "cortando") setFase("misturando");
      else if (fase === "misturando") setFase("abrindo");
      else {
        setFase("aguardando");
        chamarSorteio.current(entropia.current);
      }
    }, duracao);
    return () => window.clearTimeout(timer);
  }, [fase, reduzir]);

  useEffect(() => {
    if (fase !== "aguardando" || cartaSorteada === undefined) return;
    const timer = window.setTimeout(() => mostrarCarta.current?.(), reduzir ? 0 : 1100);
    return () => window.clearTimeout(timer);
  }, [fase, cartaSorteada, reduzir]);

  function cortar() {
    if (fase !== "pronto" || desabilitado) return;
    entropia.current = coletor.current.resultado();
    setFase("cortando");
  }

  const espalhadas = fase === "abrindo" || fase === "aguardando";
  const sorteioPronto = fase === "aguardando" && cartaSorteada !== undefined;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="relative h-[320px] w-full max-w-[620px] [perspective:900px] sm:h-[370px]">
        <EncantoMesa fase={sorteioPronto ? "revelacao" : fase === "pronto" ? "calmo" : "ritual"} />
        <motion.div
          drag={fase === "pronto" && !desabilitado ? "x" : false}
          dragConstraints={{ left: -110, right: 110 }}
          dragElastic={0.2}
          dragSnapToOrigin
          onPointerDown={() => { gestoAtivo.current = true; }}
          onPointerUp={() => { gestoAtivo.current = false; }}
          onPointerCancel={() => { gestoAtivo.current = false; }}
          onPointerMove={(e) => { if (gestoAtivo.current) coletor.current.registrar(e.clientX, e.clientY, e.timeStamp); }}
          onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 65) cortar(); }}
          className={`absolute inset-0 touch-pan-y ${fase === "pronto" ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"}`}
          aria-label="Baralho. Arraste para o lado ou use o botão para cortar."
        >
          {CARTAS.map((i) => {
            const metade = i < 11 ? -1 : 1;
            const escolhida = cartaSorteada === i;
            const fanLeft = `${13 + i * (74 / 21)}%`;
            const borda = (21 - i) * 0.65;
            let alvo: Record<string, string | number | number[]> = { left: "50%", top: "50%", x: -42 + borda, y: -69 - borda, rotate: 0, scale: 1, opacity: 1 };
            if (fase === "cortando") alvo = { ...alvo, x: -42 + borda + metade * 55, rotate: metade * 5 };
            if (fase === "misturando") alvo = { ...alvo, x: [metade * 60 - 42, -metade * 52 - 42, metade * 40 - 42, -42], rotate: [metade * 8, -metade * 10, metade * 5, 0] };
            if (espalhadas) alvo = { ...alvo, left: fanLeft, top: "50%", rotate: 0, scale: 0.9 };
            if (sorteioPronto) alvo = escolhida
              ? { ...alvo, left: "50%", top: "50%", rotate: 0, scale: 2.5, opacity: 1 }
              : { ...alvo, opacity: 0.08, scale: 0.72 };
            return (
              <motion.div key={i} aria-hidden style={{ zIndex: sorteioPronto && escolhida ? 30 : i }}
                className="absolute h-[138px] w-[84px] overflow-hidden rounded-[7px] border border-ouro/60 bg-carvao bg-[radial-gradient(ellipse_at_50%_40%,rgb(126_26_23/.65),rgb(11_7_7)_75%)] shadow-[0_5px_14px_rgba(0,0,0,.55),0_0_16px_rgba(210,153,74,.12)]"
                initial={false} animate={alvo}
                transition={reduzir ? { duration: 0 } : fase === "misturando" ? { duration: 1.5, ease: "easeInOut" } : { duration: sorteioPronto ? 0.95 : 0.65, ease: [0.22, 1, 0.36, 1] }}>
                <span className="pointer-events-none absolute inset-1.5 border border-ouro/25" />
                <Circulo className="absolute inset-[10%] h-[80%] w-[80%] text-ouro/50" />
                <div className="absolute inset-0 flex items-center justify-center text-ouro/85"><Estrela8 tamanho={28} /></div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
      <p className="min-h-7 text-center font-leitura text-lg text-pergaminho/95 italic" role="status">
        {sorteioPronto ? "Sua carta se revela…" : fase === "aguardando" ? "O baralho aguarda sua carta…" : fase === "abrindo" ? "As cartas se abrem diante de você…" : fase === "misturando" ? "O baralho se mistura…" : fase === "cortando" ? "O baralho se divide…" : "Respire e corte o baralho."}
      </p>
      {fase === "pronto" && <Botao type="button" variante="sutil" onClick={cortar} disabled={desabilitado}>Cortar o baralho</Botao>}
    </div>
  );
}

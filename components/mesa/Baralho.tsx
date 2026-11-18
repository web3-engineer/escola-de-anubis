"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import { Circulo } from "@/components/ornamentos/Circulo";
import { Estrela8 } from "@/components/ornamentos/Estrela8";
import { Botao } from "@/components/ui/Botao";
import { criarColetor } from "@/lib/ritual/entropia";

/**
 * O baralho de costas. Arrastar para o lado corta o baralho; o botão "Cortar" faz o mesmo por teclado ou toque simples.
 * O movimento do gesto vira a entropia entregue a `onCortar` (o sorteio em si é do banco).
 */
export function Baralho({ onCortar, desabilitado = false }: { onCortar: (entropia: string) => void; desabilitado?: boolean }) {
  const coletor = useRef(criarColetor());
  const arrastando = useRef(false);
  const [cortado, setCortado] = useState(false);

  function cortar() {
    if (cortado || desabilitado) return;
    setCortado(true);
    onCortar(coletor.current.resultado());
  }

  const verso = "absolute inset-0 border border-ouro/60 bg-carvao bg-[radial-gradient(ellipse_at_50%_40%,rgb(126_26_23/.55),rgb(11_7_7)_75%)]";

  return (
    <div className="flex flex-col items-center gap-5">
      <motion.div
        drag={cortado || desabilitado ? false : "x"}
        dragConstraints={{ left: -140, right: 140 }}
        dragElastic={0.25}
        dragSnapToOrigin
        onPointerDown={() => {
          arrastando.current = true;
        }}
        onPointerUp={() => {
          arrastando.current = false;
        }}
        onPointerMove={(e) => {
          if (arrastando.current) coletor.current.registrar(e.clientX, e.clientY, performance.now());
        }}
        onDragEnd={(_, info) => {
          if (Math.abs(info.offset.x) > 80) cortar();
        }}
        className="relative h-56 w-36 cursor-grab touch-pan-y active:cursor-grabbing"
        aria-label="Baralho de costas. Arraste para o lado para cortar."
      >
        {[2, 1, 0].map((i) => (
          <div key={i} className={verso} style={{ transform: `translate(${i * 3}px, ${i * -3}px)` }}>
            {i === 0 && (
              <>
                <span aria-hidden className="pointer-events-none absolute inset-1.5 border border-ouro/20" />
                <Circulo className="absolute inset-[10%] h-[80%] w-[80%] text-ouro/50" />
                <div className="absolute inset-0 flex items-center justify-center text-ouro/85">
                  <Estrela8 tamanho={40} />
                </div>
              </>
            )}
          </div>
        ))}
      </motion.div>
      <p className="font-leitura text-lg text-pergaminho/95 italic">Respire e corte o baralho.</p>
      <Botao type="button" variante="sutil" onClick={cortar} disabled={cortado || desabilitado}>
        Cortar
      </Botao>
    </div>
  );
}

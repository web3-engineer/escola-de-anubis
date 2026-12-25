"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

/** Vira a carta inteira: de um lado a imagem, do outro o significado. A altura acompanha o lado que está à vista. */
export function DuasFaces({ verso, carta, significado }: { verso: boolean; carta: ReactNode; significado: ReactNode }) {
  const calmo = useReducedMotion();
  const de = verso ? -90 : 90;
  return (
    <div className="duas-faces">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={verso ? "significado" : "carta"}
          initial={calmo ? { opacity: 0 } : { rotateY: de, opacity: 0.4 }}
          animate={calmo ? { opacity: 1 } : { rotateY: 0, opacity: 1, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } }}
          exit={calmo ? { opacity: 0 } : { rotateY: verso ? -90 : 90, opacity: 0.4, transition: { duration: 0.3, ease: [0.6, 0, 0.9, 0.4] } }}
        >
          {verso ? significado : carta}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

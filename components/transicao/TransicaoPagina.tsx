"use client";

import { motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

/** Só a entrada é animada: a página que sai não segura a que chega. A primeira já vem visível do servidor, sem esperar o JavaScript. */
export function TransicaoPagina({ children }: { children: ReactNode }) {
  const caminho = usePathname();
  const [primeira] = useState(caminho);
  const reduzir = useReducedMotion();
  return (
    <motion.div key={caminho} initial={reduzir || caminho === primeira ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: "easeOut" }}>
      {children}
    </motion.div>
  );
}

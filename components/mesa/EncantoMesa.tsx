"use client";

import { motion, useReducedMotion } from "motion/react";

/** Luzes decorativas compartilham o ritmo da tiragem e nunca interceptam gestos. */
export function EncantoMesa({ fase }: { fase: "calmo" | "ritual" | "revelacao" }) {
  const reduzir = useReducedMotion();
  const ativo = fase !== "calmo";
  const revelar = fase === "revelacao";
  const brilhos = Array.from({ length: 18 }, (_, i) => ({
    x: 8 + (i * 37) % 84,
    y: 10 + (i * 53) % 78,
    tamanho: i % 5 === 0 ? 4 : 2,
    atraso: (i % 7) * 0.22,
  }));

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_52%,rgba(191,118,45,0.24),rgba(84,36,91,0.12)_35%,transparent_70%)]"
        initial={false}
        animate={{ opacity: revelar ? 1 : ativo ? 0.82 : 0.45, scale: revelar ? 1.16 : 1 }}
        transition={{ duration: reduzir ? 0 : 0.8 }}
      />
      <motion.div
        className="absolute left-1/2 top-1/2 h-[230px] w-[230px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#dfbc75]/25 shadow-[0_0_45px_rgba(220,152,70,0.13),inset_0_0_35px_rgba(220,152,70,0.08)] sm:h-[285px] sm:w-[285px]"
        animate={reduzir ? { opacity: 0.35 } : { opacity: revelar ? 0.75 : ativo ? 0.55 : 0.3, rotate: ativo ? 90 : 0, scale: revelar ? 1.12 : 1 }}
        transition={{ duration: revelar ? 1 : 3, ease: "easeInOut" }}
      >
        <div className="absolute inset-3 rounded-full border border-dashed border-[#e7c784]/25" />
        <div className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#e2c17d] shadow-[0_0_14px_#e8c27d]" />
        <div className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#e2c17d] shadow-[0_0_14px_#e8c27d]" />
      </motion.div>
      {!reduzir && brilhos.map((p, i) => (
        <motion.span key={i} className="absolute rounded-full bg-[#ffe5a6] shadow-[0_0_10px_2px_rgba(239,189,103,0.7)]"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.tamanho, height: p.tamanho }}
          initial={{ opacity: 0 }}
          animate={{ opacity: ativo ? [0.08, 0.9, 0.15] : [0.08, 0.38, 0.08], y: ativo ? [8, -12, -25] : [0, -6, 0], scale: revelar ? [1, 1.8, 0.8] : [0.7, 1.2, 0.7] }}
          transition={{ duration: 2.4 + (i % 4) * 0.35, delay: p.atraso, repeat: Infinity, ease: "easeInOut" }} />
      ))}
    </div>
  );
}

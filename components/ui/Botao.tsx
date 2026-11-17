import Link from "next/link";
import type { ComponentProps } from "react";

const base =
  "inline-flex items-center justify-center gap-2 border font-titulo tracking-[0.1em] transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50";
const variantes = {
  ritual: "border-ouro/70 bg-sangue/35 px-7 py-3 text-[0.92rem] text-ouro hover:bg-sangue/60",
  sutil: "border-bronze/50 px-5 py-2.5 text-[0.85rem] text-pergaminho/90 hover:border-ouro/70 hover:text-ouro",
};

type Variante = keyof typeof variantes;

export function Botao({ variante = "ritual", className = "", ...p }: ComponentProps<"button"> & { variante?: Variante }) {
  return <button {...p} className={`${base} ${variantes[variante]} ${className}`} />;
}

export function BotaoLink({ variante = "ritual", className = "", ...p }: ComponentProps<typeof Link> & { variante?: Variante }) {
  return <Link {...p} className={`${base} ${variantes[variante]} ${className}`} />;
}

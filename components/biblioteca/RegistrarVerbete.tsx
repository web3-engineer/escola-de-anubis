"use client";

import { useEffect } from "react";
import { gravarUltimoVerbete } from "@/lib/biblioteca/preferencias";

/** Lembra, no aparelho, o último verbete aberto (para o "Retomar estudos" do Templo). Não desenha nada. */
export function RegistrarVerbete({ slug }: { slug: string }) {
  useEffect(() => gravarUltimoVerbete(slug), [slug]);
  return null;
}

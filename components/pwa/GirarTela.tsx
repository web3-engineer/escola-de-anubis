"use client";

import { useEffect } from "react";
import { girarComoOAparelho, type Tela } from "@/lib/pwa/girar";
import { useInstalar } from "@/lib/pwa/instalar";

/** Nada na tela: deixa o app instalado girar com o tablet. */
export function GirarTela() {
  const estado = useInstalar();
  useEffect(() => girarComoOAparelho(window.screen as Tela, estado === "instalado"), [estado]);
  return null;
}

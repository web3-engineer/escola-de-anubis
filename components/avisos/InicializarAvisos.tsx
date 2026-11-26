"use client";

import { useEffect } from "react";
import { inicializarAvisosPadrao } from "@/lib/avisos/acoes";

/** Na primeira visita, registra o fuso do aparelho sem sobrescrever preferências já existentes. */
export function InicializarAvisos() {
  useEffect(() => {
    const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (fuso) void inicializarAvisosPadrao(fuso).catch(() => {});
  }, []);
  return null;
}

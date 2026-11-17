"use client";

import { useEffect } from "react";
import { ehModo3am } from "@/lib/tempo/modo3am";

/** Marca <html data-modo="3am"> entre 0h e 5h, rechecando a cada minuto. */
export function Modo3am() {
  useEffect(() => {
    const aplicar = () => {
      document.documentElement.dataset.modo = ehModo3am(new Date()) ? "3am" : "noite";
    };
    aplicar();
    const id = setInterval(aplicar, 60_000);
    return () => clearInterval(id);
  }, []);
  return null;
}

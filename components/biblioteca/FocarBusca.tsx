"use client";

import { useEffect } from "react";

/** Vindo da lupa do cabeçalho (`?buscar=1`): a página abre no modo busca e o campo já chega focado. */
export function FocarBusca() {
  useEffect(() => {
    document.getElementById("busca")?.focus();
  }, []);
  return null;
}

"use client";

import { Botao } from "@/components/ui/Botao";
import { useCaderno } from "./CadernoProvider";

export function NovaNota() {
  const { abrir } = useCaderno();
  return <Botao type="button" variante="sutil" onClick={() => abrir("nova")}>Escrever uma nota</Botao>;
}

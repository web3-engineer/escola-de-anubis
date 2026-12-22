"use client";

import { useEffect } from "react";
import { avisarInstalar, conviteInstalarCumprido } from "@/lib/avisos/instalar";
import { useInstalar } from "@/lib/pwa/instalar";

/**
 * Nada na tela. Uma vez por pessoa e aparelho: se a Escola dá para instalar, deixa o convite nas notificações (inclusive de quem já
 * era membro); se já está aberta como app, dá o convite por lido.
 */
export function CuidarInstalacao({ dono }: { dono: string }) {
  const estado = useInstalar();
  useEffect(() => {
    if (estado === null || estado === "android" || estado === "computador") return;
    const feito = estado === "instalado" ? "instalado" : "convidado";
    const chave = `anubis:instalar:${dono}`;
    try {
      const antes = localStorage.getItem(chave);
      if (antes === feito || antes === "instalado") return;
    } catch {
      return; // sem armazenamento, repetiria a cada página
    }
    const acao = feito === "instalado" ? conviteInstalarCumprido : avisarInstalar;
    acao()
      .then(() => localStorage.setItem(chave, feito))
      .catch(() => {});
  }, [estado, dono]);
  return null;
}

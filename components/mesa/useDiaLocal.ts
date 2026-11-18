"use client";

import { useMemo, useSyncExternalStore } from "react";
import { diaLocal } from "@/lib/ritual/dia";

const semAssinatura = () => () => {};
const fusoDoAparelho = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * Fuso e dia local do aparelho. O servidor não conhece o fuso da pessoa, então no servidor (e na hidratação)
 * devolve null e só depois do cliente montar traz o valor, sem diferença de HTML entre os dois.
 */
export function useDiaLocal(): { fuso: string; hoje: string } | null {
  const fuso = useSyncExternalStore(semAssinatura, fusoDoAparelho, () => null);
  return useMemo(() => (fuso ? { fuso, hoje: diaLocal(new Date(), fuso) } : null), [fuso]);
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Atualiza o sino periodicamente sem depender de interação; feed do servidor tem cache de cinco minutos. */
export function AtualizarVideos() {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 5 * 60_000);
    const aoVoltar = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", aoVoltar); };
  }, [router]);
  return null;
}

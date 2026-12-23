"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { abrirCeu } from "@/lib/ceu/palco";

/** Só para /dev/rito?etapa=ceu: &data=1990-03-12&hora=21:30&lat=-3.73&lon=-38.52&fuso=America/Fortaleza&cidade=Fortaleza */
export function PreviaCeu() {
  const p = useSearchParams();
  useEffect(() => {
    void abrirCeu({ data: p.get("data") ?? "1990-03-12", hora: p.get("hora") ?? "21:30", lat: Number(p.get("lat") ?? -3.73), lon: Number(p.get("lon") ?? -38.52), fuso: p.get("fuso") ?? "America/Fortaleza" }, p.get("cidade") ?? "Fortaleza");
  }, [p]);
  return null;
}

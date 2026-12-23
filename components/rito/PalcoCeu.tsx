"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { CeuDoNascimento } from "@/components/rito/CeuDoNascimento";
import { fecharCeu, useCeuEmCena } from "@/lib/ceu/palco";

/** Mora no layout do rito: o céu começa no cartão da cidade e só se despede com o cartão seguinte já pronto por baixo. */
export function PalcoCeu() {
  const ceu = useCeuEmCena();
  const caminho = usePathname();
  useEffect(() => fecharCeu, []);
  return ceu && <CeuDoNascimento key={`${ceu.momento.data}${ceu.momento.hora}${ceu.cidade}`} ceu={ceu} chegou={caminho !== ceu.de} aoSair={fecharCeu} />;
}

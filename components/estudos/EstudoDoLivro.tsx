"use client";

import { useState } from "react";
import type { EtapaDoLivro } from "@/lib/estudos/trabalho";
import { EtapaItem } from "./EtapaItem";

/** No fim do capítulo, o estudo da Escola que pediu este livro: a pessoa conclui sem voltar ao Templo. */
export function EstudoDoLivro({ etapas }: { etapas: EtapaDoLivro[] }) {
  // O que já estava feito não aparece; o que se marca agora continua à vista, para poder desmarcar.
  const [abertas] = useState(() => new Set(etapas.filter((e) => !e.feita).map((e) => `${e.estudo}/${e.etapa}`)));
  const mostrar = etapas.filter((e) => abertas.has(`${e.estudo}/${e.etapa}`));
  if (mostrar.length === 0) return null;
  return (
    <section className="vidro mt-10 p-5">
      <h2 className="font-titulo text-[1.1rem] text-ouro">Terminou esta leitura?</h2>
      <ul className="mt-1">
        {mostrar.map((e) => <EtapaItem key={`${e.estudo}/${e.etapa}`} estudo={e.estudo} etapa={e.etapa} texto={e.texto} onde={null} feita={e.feita} />)}
      </ul>
    </section>
  );
}

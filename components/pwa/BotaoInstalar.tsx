"use client";

import { useState } from "react";
import { ComoInstalar } from "@/components/pwa/ComoInstalar";
import { Botao, BotaoLink } from "@/components/ui/Botao";
import { pedirInstalacao, useInstalar } from "@/lib/pwa/instalar";

/** Conteúdo de /instalar, para onde leva o convite do sino. */
export function BotaoInstalar() {
  const estado = useInstalar();
  const [ocupado, setOcupado] = useState(false);
  if (estado === null) return null;
  if (estado === "instalado") {
    return (
      <div className="space-y-6 text-center">
        <p role="status" className="font-leitura text-xl text-pergaminho">A Escola já está instalada neste aparelho.</p>
        <BotaoLink href="/templo">Voltar ao Templo</BotaoLink>
      </div>
    );
  }
  if (estado === "pronto") {
    return (
      <div className="text-center">
        <Botao
          type="button"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            await pedirInstalacao().catch(() => false);
            setOcupado(false);
          }}
        >
          Instalar a Escola
        </Botao>
      </div>
    );
  }
  return <ComoInstalar estado={estado} />;
}

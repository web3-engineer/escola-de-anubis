"use client";

import { useState } from "react";
import { sairDoPrograma } from "@/lib/afiliados/acoes";
import { Botao } from "@/components/ui/Botao";

export function SairDoPrograma() {
  const [confirmar, setConfirmar] = useState(false);
  return (
    <div className="space-y-3">
      <p className="font-leitura text-[1.05rem] text-pergaminho/90">
        Ao sair, seus links passam a levar ao link normal da Escola. Vendas feitas antes continuam sendo acompanhadas e o saldo liberado entra no próximo pagamento, mesmo abaixo do mínimo.
      </p>
      {confirmar ? (
        <form action={sairDoPrograma} className="flex flex-wrap gap-3">
          <Botao type="submit">Confirmar saída</Botao>
          <Botao type="button" variante="sutil" onClick={() => setConfirmar(false)}>Ficar no programa</Botao>
        </form>
      ) : (
        <Botao type="button" variante="sutil" onClick={() => setConfirmar(true)}>Sair do programa</Botao>
      )}
    </div>
  );
}

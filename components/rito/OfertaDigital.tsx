"use client";

import { useState } from "react";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { foiCancelamento, useDigitalDisponivel } from "@/lib/rito/digital";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

/** Depois da frase: oferece ativar a digital deste aparelho. "Agora não" some com a oferta. */
export function OfertaDigital() {
  const disponivel = useDigitalDisponivel();
  const [estado, setEstado] = useState<"oferta" | "feita" | "dispensada">("oferta");
  const [erro, setErro] = useState<string>();
  const [ocupado, setOcupado] = useState(false);
  if (!disponivel || estado === "dispensada") return null;
  if (estado === "feita") return <p className="text-center text-ouro">Digital ativada neste aparelho.</p>;

  async function ativar() {
    setErro(undefined);
    setOcupado(true);
    try {
      const { error } = await criarClienteNavegador().auth.registerPasskey();
      if (!error) setEstado("feita");
      else if (!foiCancelamento(error)) setErro("Não consegui ativar a digital agora. Você pode tentar em Minha conta.");
    } catch (e) {
      if (!foiCancelamento(e)) setErro("Não consegui ativar a digital agora. Você pode tentar em Minha conta.");
    }
    setOcupado(false);
  }

  return (
    <div className="space-y-4 border-t border-bronze/40 pt-6 text-center">
      <p className="font-leitura text-lg text-pergaminho/95">Quer entrar com a digital deste aparelho, sem digitar a senha?</p>
      <Erro>{erro}</Erro>
      <div className="flex justify-center gap-3">
        <Botao type="button" variante="sutil" disabled={ocupado} onClick={ativar}>
          Ativar a digital neste aparelho
        </Botao>
        <Botao type="button" variante="sutil" onClick={() => setEstado("dispensada")}>
          Agora não
        </Botao>
      </div>
    </div>
  );
}

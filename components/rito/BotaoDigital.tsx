"use client";

import { useState } from "react";
import { Entrando } from "@/components/rito/Chegada";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { foiCancelamento, useDigitalDisponivel } from "@/lib/rito/digital";
import { SESSAO_NAO_ABRIU } from "@/lib/rito/mensagens";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

/** Entrar com a digital deste aparelho. Some onde não há suporte; cancelar o pedido do sistema não é erro. */
export function BotaoDigital() {
  const disponivel = useDigitalDisponivel();
  const [erro, setErro] = useState<string>();
  const [enviando, setEnviando] = useState(false);
  const [entrou, setEntrou] = useState(false);
  if (!disponivel) return null;

  const naoAbriu = () => {
    setEntrou(false);
    setEnviando(false);
    setErro(SESSAO_NAO_ABRIU);
  };

  async function entrar() {
    setErro(undefined);
    setEnviando(true);
    try {
      const { error } = await criarClienteNavegador().auth.signInWithPasskey();
      if (error) {
        if (!foiCancelamento(error)) setErro("Não consegui entrar com a digital. Use o nome e a senha.");
        setEnviando(false);
        return;
      }
      setEntrou(true);
    } catch (e) {
      if (!foiCancelamento(e)) setErro("Não consegui entrar com a digital. Use o nome e a senha.");
      setEnviando(false);
    }
  }

  return (
    <div className="mb-7 text-center">
      <Botao type="button" variante="sutil" disabled={enviando} onClick={entrar}>
        {enviando ? "Aguardando…" : "Entrar com a digital"}
      </Botao>
      <Erro>{erro}</Erro>
      {entrou && <Entrando aoFalhar={naoAbriu} />}
    </div>
  );
}

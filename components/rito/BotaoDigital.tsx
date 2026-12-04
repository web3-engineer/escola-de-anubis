"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { depoisDeEntrar } from "@/app/rito/acoes";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { foiCancelamento, useDigitalDisponivel } from "@/lib/rito/digital";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

/** Entrar com a digital deste aparelho. Some onde não há suporte; cancelar o pedido do sistema não é erro. */
export function BotaoDigital() {
  const router = useRouter();
  const disponivel = useDigitalDisponivel();
  const [erro, setErro] = useState<string>();
  const [enviando, setEnviando] = useState(false);
  if (!disponivel) return null;

  async function entrar() {
    setErro(undefined);
    setEnviando(true);
    try {
      const { error } = await criarClienteNavegador().auth.signInWithPasskey();
      if (error) {
        if (!foiCancelamento(error)) setErro("Não consegui entrar com a digital. Use o codinome e a senha.");
        setEnviando(false);
        return;
      }
      router.replace(await depoisDeEntrar());
      router.refresh();
    } catch (e) {
      if (!foiCancelamento(e)) setErro("Não consegui entrar com a digital. Use o codinome e a senha.");
      setEnviando(false);
    }
  }

  return (
    <div className="mb-7 text-center">
      <Botao type="button" variante="sutil" disabled={enviando} onClick={entrar}>
        {enviando ? "Aguardando…" : "Entrar com a digital"}
      </Botao>
      <Erro>{erro}</Erro>
    </div>
  );
}

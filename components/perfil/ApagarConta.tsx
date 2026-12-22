"use client";

import { useActionState } from "react";
import { limparCacheLocal } from "@/components/pwa/RegistrarSW";
import { limparDadosDoAparelho } from "@/lib/perfil/aparelho";
import { confirmou } from "@/lib/perfil/confirmar";
import { apagarConta, type EstadoApagar } from "@/lib/perfil/acoes";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Erro, Rotulo } from "@/components/ui/Campo";

export function ApagarConta() {
  const [estado, agir, enviando] = useActionState<EstadoApagar, FormData>(apagarConta, {});
  return (
    <form action={agir} onSubmit={(e) => {
        // Sem a palavra certa a conta continua: os rascunhos do aparelho também.
        if (!confirmou(new FormData(e.currentTarget).get("confirmacao"))) return;
        limparCacheLocal();
        limparDadosDoAparelho();
      }} className="space-y-3">
      <p className="font-leitura text-lg text-pergaminho/95">
        Apaga para sempre seu perfil, nascimento, Selo, conversas com o Oráculo, relatos, comentários e fotos. Não dá para desfazer.
      </p>
      <Rotulo htmlFor="confirmacao">Para confirmar, digite APAGAR</Rotulo>
      <Entrada id="confirmacao" name="confirmacao" autoComplete="off" />
      <Erro>{estado.erro}</Erro>
      <Botao type="submit" variante="sutil" disabled={enviando} className="border-brasa/70 text-[#e9a297]">{enviando ? "Apagando…" : "Apagar minha conta"}</Botao>
    </form>
  );
}

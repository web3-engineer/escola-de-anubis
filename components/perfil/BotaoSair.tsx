"use client";

import { limparCacheLocal } from "@/components/pwa/RegistrarSW";
import { Botao } from "@/components/ui/Botao";
import { sair } from "@/lib/perfil/acoes";
import { limparDadosDoAparelho } from "@/lib/perfil/aparelho";

/** Sair também apaga o Selo, as páginas guardadas no aparelho, os rascunhos do caderno e o rastro de leitura. */
export function BotaoSair() {
  return (
    <form action={sair} onSubmit={() => {
        limparCacheLocal();
        limparDadosDoAparelho();
      }}>
      <Botao type="submit" variante="sutil">Sair</Botao>
    </form>
  );
}

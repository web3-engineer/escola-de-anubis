"use client";

import { limparCacheLocal } from "@/components/pwa/RegistrarSW";
import { Botao } from "@/components/ui/Botao";
import { sair } from "@/lib/perfil/acoes";

/** Sair também apaga o Selo e as páginas guardadas no aparelho. */
export function BotaoSair() {
  return (
    <form action={sair} onSubmit={() => limparCacheLocal()}>
      <Botao type="submit" variante="sutil">Sair</Botao>
    </form>
  );
}

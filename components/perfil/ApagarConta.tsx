"use client";

import { useActionState } from "react";
import { limparCacheLocal } from "@/components/pwa/RegistrarSW";
import { limparDadosDoAparelho } from "@/lib/perfil/aparelho";
import { confirmou } from "@/lib/perfil/confirmar";
import { apagarConta, type EstadoApagar } from "@/lib/perfil/acoes";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Erro, Rotulo } from "@/components/ui/Campo";

export function ApagarConta({ afiliado = false, suspenso = false }: { afiliado?: boolean; suspenso?: boolean }) {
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
      {afiliado && (
        <p className="font-leitura text-lg text-pergaminho/95">
          Você participa do Programa de Afiliados. Ao apagar a conta, seu nome completo, CPF, chave Pix e o histórico de vendas ficam guardados por 5 anos depois do último pagamento, por obrigação fiscal.{" "}
          {suspenso
            ? "Sua conta está suspensa: o saldo está retido e não será pago enquanto a suspensão valer."
            : "O saldo liberado será pago na chave Pix cadastrada, mesmo abaixo do mínimo."}
        </p>
      )}
      <Rotulo htmlFor="confirmacao">Para confirmar, digite APAGAR</Rotulo>
      <Entrada id="confirmacao" name="confirmacao" autoComplete="off" />
      <Erro>{estado.erro}</Erro>
      <Botao type="submit" variante="sutil" disabled={enviando} className="border-brasa/70 text-[#e9a297]">{enviando ? "Apagando…" : "Apagar minha conta"}</Botao>
    </form>
  );
}

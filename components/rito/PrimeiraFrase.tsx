"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MostrarFrase } from "@/components/rito/MostrarFrase";
import { OfertaDigital } from "@/components/rito/OfertaDigital";
import { Seguir } from "@/components/rito/Seguir";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { ERRO_CONEXAO } from "@/lib/rito/mensagens";
import { gerarFraseInicial, type EstadoFraseInicial } from "@/lib/rito/recuperar";

/**
 * Etapa /rito/frase: a frase nasce no clique, nunca ao renderizar. Recarregar, pré-carregar ou o refetch depois do
 * redirect da credencial não gastam a frase sem que a pessoa a veja.
 */
export function PrimeiraFrase({ destino }: { destino: string }) {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoFraseInicial>();
  const [erro, setErro] = useState<string>();
  const [gerando, setGerando] = useState(false);

  async function mostrar() {
    if (gerando) return;
    setErro(undefined);
    setGerando(true);
    try {
      const r = await gerarFraseInicial();
      if (r.irParaConta) {
        router.replace("/conta#frase");
        return;
      }
      setEstado(r);
    } catch {
      setErro(ERRO_CONEXAO);
    }
    setGerando(false);
  }

  if (estado?.frase) {
    return (
      <div className="space-y-8">
        <p className="text-center font-leitura text-lg text-pergaminho/95 italic">Anote em lugar seguro: estas palavras aparecem só desta vez.</p>
        <MostrarFrase frase={estado.frase} seguir={{ href: destino }} />
        <OfertaDigital />
      </div>
    );
  }

  if (estado) {
    return (
      <div className="space-y-6 text-center">
        <p className="font-leitura text-lg text-pergaminho/95">
          {estado.jaTem ? "Sua frase já foi gerada. Se não anotou, gere outra em Minha conta." : "Não consegui gerar sua frase agora; gere em Minha conta."}
        </p>
        <Seguir href={destino} />
      </div>
    );
  }

  return (
    <div className="space-y-6 text-center">
      <p className="font-leitura text-lg text-pergaminho/95">Tenha papel e caneta à mão: as palavras aparecem uma única vez.</p>
      <Erro>{erro}</Erro>
      <Botao type="button" disabled={gerando} onClick={mostrar}>
        {gerando ? "Gerando…" : "Mostrar minha frase"}
      </Botao>
    </div>
  );
}

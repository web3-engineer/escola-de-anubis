"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MostrarFrase } from "@/components/rito/MostrarFrase";
import { OfertaDigital } from "@/components/rito/OfertaDigital";
import { Seguir } from "@/components/rito/Seguir";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { ERRO_CONEXAO } from "@/lib/rito/mensagens";
import { fraseAnotada, gerarFraseInicial, type EstadoFraseInicial } from "@/lib/rito/recuperar";

/**
 * Etapa /rito/frase: a frase nasce no clique, nunca ao renderizar. Recarregar, pré-carregar ou o refetch depois do
 * redirect da credencial não gastam a frase sem que a pessoa a veja. `jaTem`: recarregou depois de gerar.
 */
export function PrimeiraFrase({ destino, jaTem = false }: { destino: string; jaTem?: boolean }) {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoFraseInicial | undefined>(jaTem ? { jaTem } : undefined);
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
        <MostrarFrase frase={estado.frase} seguir={{
            href: async () => {
              await fraseAnotada().catch(() => {}); // o aviso é um extra: não segura o rito
              return destino;
            },
          }} />
        <OfertaDigital />
      </div>
    );
  }

  if (estado) {
    return (
      <div className="space-y-6 text-center">
        <p className="font-leitura text-lg text-pergaminho/95">
          {estado.jaTem ? "Sua frase já foi gerada, e ela só aparece uma vez. Se não anotou, " : "Não consegui gerar sua frase agora: "}
          <Link href="/conta#frase" className="text-ouro underline underline-offset-4">{estado.jaTem ? "gere outra em Minha conta" : "gere em Minha conta"}</Link>.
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

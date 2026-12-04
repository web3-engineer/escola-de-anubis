"use client";

import { useState } from "react";
import { MostrarFrase } from "@/components/rito/MostrarFrase";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { ERRO_CONEXAO } from "@/lib/rito/mensagens";
import { trocarMinhaFrase } from "@/lib/rito/recuperar";

/** Minha conta: gera (ou troca) a frase de recuperação, confirmando a senha atual. */
export function FraseRecuperacao({ geradaEm }: { geradaEm?: string }) {
  const [erro, setErro] = useState<string>();
  const [frase, setFrase] = useState<string>();
  const [enviando, setEnviando] = useState(false);
  const [senha, setSenha] = useState("");
  const [gerada, setGerada] = useState(geradaEm);

  async function gerar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!senha) return setErro("Digite a senha atual.");
    setErro(undefined);
    setEnviando(true);
    let r: Awaited<ReturnType<typeof trocarMinhaFrase>>;
    try {
      r = await trocarMinhaFrase(senha);
    } catch {
      r = { erro: ERRO_CONEXAO };
    }
    setEnviando(false);
    setSenha("");
    if (r.erro || !r.frase) return setErro(r.erro ?? "Não consegui gerar a frase agora. Tente de novo.");
    setFrase(r.frase);
    setGerada(new Date().toISOString());
  }

  const quando = gerada ? new Date(gerada).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : undefined;
  return (
    <div className="space-y-5">
      <p className="text-cinza">{quando ? `Frase gerada em ${quando}.` : "Você ainda não tem uma frase de recuperação."}</p>
      {frase && (
        <>
          <p className="font-leitura text-lg text-pergaminho/95">Anote agora: a frase anterior deixou de valer e esta não aparece de novo.</p>
          <MostrarFrase frase={frase} />
        </>
      )}
      <form onSubmit={gerar} className="space-y-5">
        <div>
          <Rotulo htmlFor="senha-frase">Senha atual</Rotulo>
          <Entrada id="senha-frase" type="password" autoComplete="current-password" maxLength={72} value={senha} onChange={(e) => setSenha(e.target.value)} />
        </div>
        <Erro>{erro}</Erro>
        <Botao type="submit" variante="sutil" disabled={enviando}>
          {enviando ? "Gerando…" : gerada ? "Gerar outra" : "Gerar frase"}
        </Botao>
      </form>
    </div>
  );
}

"use client";

import { useActionState, useState, useTransition } from "react";
import { Botao } from "@/components/ui/Botao";
import { Ajuda, Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import { criarContaAnubis, falarComoAnubis, type EstadoMural } from "@/lib/admin/mural";

/** Qual conta fala como Anúbis: criar uma nova ou usar a de quem está no painel. */
export function ContaAnubis({ euSou, existe }: { euSou: string; existe: boolean }) {
  const [estado, agir, criando] = useActionState<EstadoMural, FormData>(criarContaAnubis, {});
  const [codinome, setCodinome] = useState("anubis");
  const [erro, setErro] = useState<string>();
  const [trocando, iniciar] = useTransition();
  const troca = existe ? " A conta de agora volta a usar o próprio codinome, também no que ela já publicou." : "";
  if (estado.criada) return <Painel><h2 className="font-titulo text-xl text-ouro">Conta Anúbis criada</h2><p className="mt-2 font-leitura text-lg text-pergaminho/95">Saia desta conta e entre com o codinome <strong>{estado.criada}</strong> e a senha que você escolheu. Depois do rito, é aqui que Anúbis publica.</p></Painel>;
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Painel>
        <h2 className="font-titulo text-xl text-ouro">Criar a conta Anúbis</h2>
        <p className="mt-2 font-leitura text-lg text-pergaminho/95">Uma conta só para isso, com senha própria e acesso a este painel.{troca}</p>
        <form action={agir} className="mt-4 space-y-4">
          <div><Rotulo htmlFor="codinome">Codinome para entrar</Rotulo><Entrada id="codinome" name="codinome" value={codinome} onChange={(e) => setCodinome(e.target.value)} required maxLength={24} autoComplete="off" autoCapitalize="none" /><Ajuda>A tribo vê sempre o nome Anúbis.</Ajuda></div>
          <div><Rotulo htmlFor="senha">Senha</Rotulo><Entrada id="senha" name="senha" type="password" required minLength={8} maxLength={72} autoComplete="new-password" /></div>
          <div><Rotulo htmlFor="repetir">Repita a senha</Rotulo><Entrada id="repetir" name="repetir" type="password" required minLength={8} maxLength={72} autoComplete="new-password" /></div>
          <Erro>{estado.erro}</Erro>
          <Botao type="submit" disabled={criando}>{criando ? "Criando…" : "Criar conta"}</Botao>
        </form>
      </Painel>
      <Painel>
        <h2 className="font-titulo text-xl text-ouro">Usar esta conta</h2>
        <p className="mt-2 font-leitura text-lg text-pergaminho/95">Você entrou como <strong>{euSou}</strong>. Esta conta passa a se chamar Anúbis para toda a tribo, com a senha que já tem.{troca}</p>
        <Erro>{erro}</Erro>
        <Botao type="button" variante="sutil" className="mt-4" disabled={trocando} onClick={() => { if (confirm("Esta conta vai aparecer como Anúbis para todos. Continuar?")) iniciar(async () => setErro((await falarComoAnubis()).erro)); }}>{trocando ? "Trocando…" : "Usar esta conta"}</Botao>
      </Painel>
    </div>
  );
}

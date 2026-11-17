"use client";

import { useState } from "react";
import { Botao } from "@/components/ui/Botao";
import { Ajuda, Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

export function FormEntrar({ erroInicial }: { erroInicial?: string }) {
  const [email, setEmail] = useState("");
  const [estado, setEstado] = useState<"parado" | "enviando" | "enviado">("parado");
  const [erro, setErro] = useState(erroInicial);
  const volta = () => `${window.location.origin}/auth/callback`;

  async function linkMagico(e: React.FormEvent) {
    e.preventDefault();
    setErro(undefined);
    setEstado("enviando");
    const { error } = await criarClienteNavegador().auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: volta() } });
    if (error) {
      setErro("Não consegui mandar o link agora. Confira o e-mail e tente de novo.");
      setEstado("parado");
    } else setEstado("enviado");
  }

  async function google() {
    setErro(undefined);
    const { error } = await criarClienteNavegador().auth.signInWithOAuth({ provider: "google", options: { redirectTo: volta() } });
    if (error) setErro("A entrada pelo Google não está disponível agora. Use o e-mail.");
  }

  if (estado === "enviado")
    return (
      <Painel className="text-center">
        <p className="font-titulo text-xl tracking-[0.05em] text-ouro">O chamado foi enviado</p>
        <p className="mt-3 font-leitura text-lg text-pergaminho/85">
          Abra o e-mail que mandamos para <span className="text-pergaminho">{email}</span> e toque no link. Ele vale por uma hora.
        </p>
      </Painel>
    );

  return (
    <Painel>
      <form onSubmit={linkMagico} className="space-y-6">
        <div>
          <Rotulo htmlFor="email">E-mail</Rotulo>
          <Entrada id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" />
          <Ajuda>Mandamos um link de entrada. Sem senha para guardar.</Ajuda>
        </div>
        <Erro>{erro}</Erro>
        <div className="flex flex-col items-center gap-4">
          <Botao type="submit" disabled={estado === "enviando"}>
            {estado === "enviando" ? "Enviando…" : "Receber o link"}
          </Botao>
          <span className="text-sm text-cinza">ou</span>
          <Botao type="button" variante="sutil" onClick={google}>
            Entrar com Google
          </Botao>
        </div>
      </form>
    </Painel>
  );
}

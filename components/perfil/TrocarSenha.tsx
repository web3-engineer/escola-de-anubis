"use client";

import { useState } from "react";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { conferirSenha, emailInterno } from "@/lib/rito/credencial";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

/** Confere a senha atual e grava a nova. Sem e-mail, é o único jeito de trocar (além do admin gerar uma provisória). */
export function TrocarSenha({ codinome }: { codinome: string }) {
  const [erro, setErro] = useState<string>();
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function trocar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const alvo = e.currentTarget;
    const form = new FormData(alvo);
    const atual = String(form.get("atual") ?? "");
    const nova = String(form.get("nova") ?? "");
    setOk(false);
    const problema = conferirSenha(nova, String(form.get("repetir") ?? ""));
    if (problema) return setErro(problema);
    setErro(undefined);
    setEnviando(true);
    const supabase = criarClienteNavegador();
    const conferida = await supabase.auth.signInWithPassword({ email: emailInterno(codinome), password: atual });
    if (conferida.error) {
      setEnviando(false);
      return setErro(conferida.error.status === 429 ? "Muitas tentativas. Espere alguns minutos." : "A senha atual não confere.");
    }
    const { error } = await supabase.auth.updateUser({ password: nova });
    setEnviando(false);
    if (error) return setErro(error.code === "same_password" ? "A nova senha precisa ser diferente da atual." : "Não consegui trocar a senha agora. Tente de novo.");
    alvo.reset();
    setOk(true);
  }

  return (
    <form onSubmit={trocar} className="space-y-5">
      <div>
        <Rotulo htmlFor="atual">Senha atual</Rotulo>
        <Entrada id="atual" name="atual" type="password" required autoComplete="current-password" />
      </div>
      <div>
        <Rotulo htmlFor="nova">Nova senha</Rotulo>
        <Entrada id="nova" name="nova" type="password" required minLength={8} maxLength={72} autoComplete="new-password" />
      </div>
      <div>
        <Rotulo htmlFor="repetir">Repita a nova senha</Rotulo>
        <Entrada id="repetir" name="repetir" type="password" required minLength={8} maxLength={72} autoComplete="new-password" />
      </div>
      <Erro>{erro}</Erro>
      {ok && <p className="text-[0.95rem] text-ouro">Senha trocada.</p>}
      <Botao type="submit" variante="sutil" disabled={enviando}>
        {enviando ? "Trocando…" : "Trocar senha"}
      </Botao>
    </form>
  );
}

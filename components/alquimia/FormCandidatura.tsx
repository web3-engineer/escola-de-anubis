"use client";

import { useActionState } from "react";
import { enviarCandidatura, type EstadoCandidatura } from "@/lib/alquimia/acoes";
import { Botao } from "@/components/ui/Botao";
import { AreaTexto, Erro, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";

export function FormCandidatura() {
  const [estado, agir, enviando] = useActionState<EstadoCandidatura, FormData>(enviarCandidatura, {});
  const v = estado.valores ?? {};
  return (
    <Painel>
      <form action={agir} className="space-y-6">
        <div>
          <Rotulo htmlFor="motivacao">Por que você quer estudar aqui?</Rotulo>
          <AreaTexto id="motivacao" name="motivacao" required minLength={20} maxLength={3000} defaultValue={v.motivacao} />
        </div>
        <fieldset className="space-y-2 font-leitura text-lg text-pergaminho/95">
          <legend className="mb-2 text-pergaminho/95">Salas de interesse</legend>
          <label className="flex gap-3"><input type="checkbox" name="trilhas" value="a" className="accent-[var(--color-brasa)]" /> Sala A: Plantas, Óleos e Essências</label>
          <label className="flex gap-3"><input type="checkbox" name="trilhas" value="b" className="accent-[var(--color-brasa)]" /> Sala B: Substâncias Sagradas e Redução de Danos</label>
        </fieldset>
        <div className="space-y-2 font-leitura text-lg text-pergaminho/95">
          <label className="flex gap-3"><input type="checkbox" name="maior18" defaultChecked={v.maior18 === "on"} className="accent-[var(--color-brasa)]" /> Tenho 18 anos ou mais.</label>
          <label className="flex gap-3"><input type="checkbox" name="termo" defaultChecked={v.termo === "on"} className="accent-[var(--color-brasa)]" /> Li e aceito o Termo da Alquimia acima.</label>
        </div>
        <Erro>{estado.erro}</Erro>
        <div className="text-right">
          <Botao type="submit" disabled={enviando}>{enviando ? "Enviando…" : "Enviar candidatura"}</Botao>
        </div>
      </form>
    </Painel>
  );
}

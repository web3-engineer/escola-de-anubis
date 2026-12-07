"use client";

import { useActionState } from "react";
import { validarConvite, type EstadoForm } from "@/app/rito/acoes";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import { Tracos } from "@/components/rito/Tracos";

export function FormConvite({ portaAberta = false, codigoInicial = "" }: { portaAberta?: boolean; codigoInicial?: string }) {
  const [estado, agir, enviando] = useActionState<EstadoForm, FormData>(validarConvite, {});
  return (
    <Tracos figura="octograma">
      <Painel>
        <form action={agir} className="space-y-7">
          <div>
            <Rotulo htmlFor="codigo">Código do convite{portaAberta && " (opcional por enquanto)"}</Rotulo>
            <Entrada id="codigo" name="codigo" required={!portaAberta} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ANUBIS-…" defaultValue={estado.valores?.codigo ?? codigoInicial} className="font-titulo tracking-[0.12em] uppercase" />
            {portaAberta && <p className="mt-2 font-leitura text-base text-pergaminho/95 italic">A porta está aberta para os primeiros da casa: sem convite, deixe em branco.</p>}
          </div>
          <div className="space-y-3 font-leitura text-lg text-pergaminho/95">
            <label className="flex items-start gap-3">
              <input type="checkbox" name="maior18" defaultChecked={estado.valores?.maior18 === "on"} className="mt-1.5 accent-[var(--color-brasa)]" />
              <span>Tenho 18 anos ou mais.</span>
            </label>
            <label className="flex items-start gap-3">
              <input type="checkbox" name="termos" defaultChecked={estado.valores?.termos === "on"} className="mt-1.5 accent-[var(--color-brasa)]" />
              <span>
                Aceito os princípios da Escola: respeito às tradições, nada de promessa de cura, e o que é íntimo continua meu (nascimento e
                conversas com o Oráculo só eu vejo).
              </span>
            </label>
          </div>
          <Erro>{estado.erro}</Erro>
          <div className="text-center">
            <Botao type="submit" disabled={enviando}>
              {enviando ? "Conferindo…" : "Atravessar"}
            </Botao>
          </div>
        </form>
      </Painel>
    </Tracos>
  );
}

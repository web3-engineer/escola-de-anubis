"use client";

import { useActionState } from "react";
import { atualizarDadosAfiliado } from "@/lib/afiliados/acoes";
import type { EstadoForm } from "@/lib/afiliados/validar";
import { CamposFiscais, CartaoFormal, ErroFormal, valoresDe, type ValoresFiscais } from "./CamposFiscais";

export function FormDadosAfiliado({ inicial }: { inicial: ValoresFiscais }) {
  const [estado, agir, enviando] = useActionState<EstadoForm, FormData>(atualizarDadosAfiliado, {});
  const valores = valoresDe(estado.campos, inicial);
  return (
    <CartaoFormal>
      <form action={agir} className="space-y-5">
        <CamposFiscais key={JSON.stringify(valores)} valores={valores} />
        <ErroFormal>{estado.erro}</ErroFormal>
        {estado.ok && <p role="status" className="rounded-md border border-[#2e7d4f]/40 bg-[#eaf5ee] px-3 py-2 text-[0.95rem] text-[#1f5c38]">{estado.ok}</p>}
        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-md bg-[#1d1f23] px-5 py-3 text-[1rem] font-semibold text-white transition-colors hover:bg-[#33363c] disabled:cursor-wait disabled:opacity-60"
        >
          {enviando ? "Salvando…" : "Salvar dados"}
        </button>
      </form>
    </CartaoFormal>
  );
}

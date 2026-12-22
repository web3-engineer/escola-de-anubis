"use client";

import Link from "next/link";
import { useActionState } from "react";
import { entrarNoPrograma } from "@/lib/afiliados/acoes";
import type { EstadoForm } from "@/lib/afiliados/validar";
import { CamposFiscais, CartaoFormal, ErroFormal, VAZIO, valoresDe, type ValoresFiscais } from "./CamposFiscais";

export function FormCadastro({ inicial = VAZIO, estadoInicial = {} }: { inicial?: ValoresFiscais; estadoInicial?: EstadoForm }) {
  const [estado, agir, enviando] = useActionState<EstadoForm, FormData>(entrarNoPrograma, estadoInicial);
  const valores = valoresDe(estado.campos, inicial);
  return (
    <CartaoFormal>
      <form action={agir} className="space-y-5">
        {/* A chave remonta os campos com o que a pessoa digitou quando a ação devolve um erro. */}
        <CamposFiscais key={JSON.stringify(valores)} valores={valores} />
        <div className="space-y-3 border-t border-[#d8d3c6] pt-4 text-[0.98rem] leading-snug">
          <label className="flex items-start gap-3">
            <input type="checkbox" name="termos" required defaultChecked={estado.campos?.termos === "on"} className="mt-1 h-4 w-4 shrink-0 accent-[#6b5a2e]" />
            <span>
              Li e aceito os{" "}
              <Link href="/afiliados/termos" target="_blank" className="font-semibold text-[#6b4f12] underline underline-offset-2">Termos do Programa de Afiliados</Link>.
            </span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="dados" required defaultChecked={estado.campos?.dados === "on"} className="mt-1 h-4 w-4 shrink-0 accent-[#6b5a2e]" />
            <span>Autorizo a Escola a guardar meu nome completo, CPF e chave Pix para pagar comissões e cumprir obrigações fiscais.</span>
          </label>
        </div>
        <ErroFormal>{estado.erro}</ErroFormal>
        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-md bg-[#1d1f23] px-5 py-3 text-[1rem] font-semibold text-white transition-colors hover:bg-[#33363c] disabled:cursor-wait disabled:opacity-60"
        >
          {enviando ? "Enviando…" : "Concluir cadastro"}
        </button>
        <p className="text-[0.88rem] leading-snug text-[#5c5a55]">
          Só a administração da Escola vê estes dados. Você pode corrigi-los em Perfil › Afiliado e sair do programa quando quiser.
        </p>
      </form>
    </CartaoFormal>
  );
}

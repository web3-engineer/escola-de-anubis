"use client";

import { useActionState } from "react";
import { salvarConfigAfiliados } from "@/lib/afiliados/admin";
import type { EstadoForm } from "@/lib/afiliados/validar";

const campo = "mt-1 w-full rounded-lg border border-bronze/40 bg-carvao/70 px-3 py-2 text-pergaminho focus:border-ouro";

/** Porcentagem da comissão e mínimo para pagar. */
export function ConfigAfiliados({ porcentagem, minimo }: { porcentagem: number; minimo: string }) {
  const [estado, acao, pendente] = useActionState<EstadoForm, FormData>(salvarConfigAfiliados, {});
  return (
    <form action={acao} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm text-ouro">
          Porcentagem da comissão (%)
          <input name="porcentagem" inputMode="numeric" defaultValue={porcentagem} required className={campo} disabled={pendente} />
        </label>
        <label className="block text-sm text-ouro">
          Mínimo para pagar (R$)
          <input name="minimo" inputMode="decimal" defaultValue={minimo} required className={campo} disabled={pendente} />
        </label>
      </div>
      <p className="text-sm text-cinza">A porcentagem vale para as vendas registradas depois de salvar. Vendas já registradas mantêm a porcentagem da época.</p>
      <button type="submit" disabled={pendente} className="rounded-lg border border-ouro/60 px-5 py-2 font-titulo text-ouro hover:bg-ouro/10 disabled:opacity-50">
        {pendente ? "Salvando…" : "Salvar"}
      </button>
      {estado.erro && <p role="alert" className="text-sm text-red-300">{estado.erro}</p>}
      {estado.ok && <p role="status" className="text-sm text-pergaminho">{estado.ok}</p>}
    </form>
  );
}

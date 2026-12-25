"use client";
import { useState, useTransition } from "react";
import { definirAvisosLoja } from "@/lib/avisos/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";

export function AvisosLoja({ ativo: inicial, temInscricao }: { ativo: boolean; temInscricao: boolean }) {
  const [ativo, setAtivo] = useState(inicial);
  const [mensagem, setMensagem] = useState("");
  const [pendente, iniciar] = useTransition();
  return <div className="mt-5 border-t border-bronze/25 pt-5">
    <label className="flex items-start gap-3 font-leitura text-lg text-pergaminho/95">
      <input type="checkbox" checked={ativo} disabled={pendente} className="mt-1 accent-[var(--color-brasa)]" onChange={(e) => {
        const valor = e.target.checked;
        const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone;
        iniciar(async () => {
          const resultado = await chamarServidor(() => definirAvisosLoja(valor, fuso));
          if (resultado.ok && resultado.valor.ok) { setAtivo(valor); setMensagem(valor ? "Sugestões ativadas." : "Sugestões desativadas."); }
          else setMensagem(resultado.ok ? resultado.valor.erro ?? "Não foi possível salvar." : resultado.erro);
        });
      }} />
      <span>Recomendações da semana</span>
    </label>
    <p className="mt-2 text-sm text-cinza">Uma descoberta por semana, fora do horário de silêncio. Você pode desligar quando quiser.</p>
    {!temInscricao && <p className="mt-2 text-sm text-cinza">Por enquanto, as sugestões aparecem no sino. Para recebê-las no aparelho, ative as notificações acima.</p>}
    {mensagem && <p role="status" className="mt-2 text-sm text-ouro">{mensagem}</p>}
  </div>;
}

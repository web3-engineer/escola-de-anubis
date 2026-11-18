"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Botao } from "@/components/ui/Botao";
import { desligarAvisos, salvarPreferencias } from "@/lib/avisos/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";
import { PedirAvisos } from "./PedirAvisos";

export type PreferenciasAvisos = { lembreteAtivo: boolean; lembreteHora: string; ceuAtivo: boolean };

/** Ajustes dos avisos em /perfil: ligar o lembrete, escolher a hora (fora do silêncio) e desligar tudo. */
export function AjustesAvisos({ prefs, temInscricao }: { prefs: PreferenciasAvisos | null; temInscricao: boolean }) {
  const router = useRouter();
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string }>();
  const [pendente, iniciar] = useTransition();

  if (!prefs || !prefs.lembreteAtivo) {
    return (
      <div className="space-y-3">
        <p className="font-leitura text-lg text-pergaminho/95">O lembrete avisa de manhã, às 09:00, que o ritual do dia está pronto. Nada de madrugada: o silêncio vai das 22:00 às 08:00.</p>
        <PedirAvisos rotulo="Ligar o lembrete do ritual" />
      </div>
    );
  }

  async function desligarTudo() {
    if (!window.confirm("Desligar todos os avisos e remover os aparelhos inscritos?")) return;
    iniciar(async () => {
      // Melhor esforço: cancela também a inscrição deste navegador.
      const registro = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
      await (await registro?.pushManager.getSubscription())?.unsubscribe().catch(() => false);
      const c = await chamarServidor(() => desligarAvisos());
      const ok = c.ok && c.valor.ok;
      setAviso({ ok, texto: ok ? "Avisos desligados." : c.ok ? "Não consegui desligar agora." : c.erro });
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        iniciar(async () => {
          const c = await chamarServidor(() => salvarPreferencias(dados));
          const ok = c.ok && c.valor.ok;
          setAviso({ ok, texto: ok ? "Guardado." : !c.ok ? c.erro : (c.valor.erro ?? "Não consegui salvar.") });
          if (ok) router.refresh();
        });
      }}
      className="space-y-4"
    >
      <label className="flex items-center gap-3 font-leitura text-lg text-pergaminho/95">
        <input type="checkbox" name="lembrete_ativo" defaultChecked className="accent-[var(--color-brasa)]" />
        Lembrete do ritual
      </label>
      <label className="flex items-center gap-3 font-leitura text-lg text-pergaminho/95">
        Hora
        <input type="time" name="lembrete_hora" defaultValue={prefs.lembreteHora} required className="border border-bronze/40 bg-noite/60 px-2 py-1 text-pergaminho" />
      </label>
      <p className="text-sm text-cinza">Silêncio das 22:00 às 08:00: nada é enviado nesse intervalo, e a hora do lembrete não pode cair nele.</p>
      <label className="flex items-center gap-3 font-leitura text-lg text-pergaminho/95">
        <input type="checkbox" name="ceu_ativo" defaultChecked={prefs.ceuAtivo} className="accent-[var(--color-brasa)]" />
        Avisos do céu (Lua nova, Lua cheia, eclipses)
      </label>
      <p className="text-sm text-cinza">Os avisos do céu ainda estão sendo preparados; a sua escolha fica guardada.</p>

      {!temInscricao && (
        <div className="border-t border-bronze/25 pt-4">
          <p className="mb-2 text-sm text-cinza">Este aparelho ainda não recebe notificações; por enquanto o lembrete aparece só no sino.</p>
          <PedirAvisos rotulo="Receber também no celular" />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 pt-2">
        <Botao type="submit" variante="sutil" disabled={pendente}>
          Salvar
        </Botao>
        <button type="button" onClick={desligarTudo} disabled={pendente} className="text-sm text-cinza underline-offset-4 hover:text-brasa hover:underline disabled:opacity-50">
          Desligar tudo
        </button>
        {aviso && (
          <span role={aviso.ok ? "status" : "alert"} className={`text-sm ${aviso.ok ? "text-ouro" : "text-brasa"}`}>
            {aviso.texto}
          </span>
        )}
      </div>
    </form>
  );
}

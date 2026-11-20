"use client";

import { useState } from "react";
import { useDiaLocal } from "@/components/mesa/useDiaLocal";
import { Botao } from "@/components/ui/Botao";
import { ligarLembrete } from "@/lib/avisos/acoes";
import { urlBase64ParaBytes, type InscricaoCliente } from "@/lib/avisos/validar";

type Estado = { tipo: "parado" } | { tipo: "pedindo" } | { tipo: "pronto"; canal: "push" | "caixa"; nota?: string } | { tipo: "erro"; mensagem: string };

const AVISO_CAIXA = "O lembrete aparece no sino da Escola. No iPhone, para receber no celular, instale a Escola na tela inicial (Compartilhar → Adicionar à Tela de Início) e ligue de novo.";

/** Tenta inscrever este aparelho no push. Devolve null quando não dá (sem suporte, sem service worker, permissão negada). */
async function inscreverNoPush(): Promise<{ inscricao: InscricaoCliente | null; motivo?: string }> {
  const chave = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!chave || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return { inscricao: null };
  const registro = await navigator.serviceWorker.getRegistration();
  if (!registro) return { inscricao: null };
  const permissao = await Notification.requestPermission(); // sempre por clique, nunca ao abrir a página
  if (permissao !== "granted") return { inscricao: null, motivo: "As notificações deste navegador estão bloqueadas, então o lembrete fica só no sino." };
  const sub = (await registro.pushManager.getSubscription()) ?? (await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ParaBytes(chave) as BufferSource }));
  const j = sub.toJSON();
  if (!j.endpoint || !j.keys?.p256dh || !j.keys?.auth) return { inscricao: null };
  return { inscricao: { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth } };
}

/**
 * Botão "Lembrar-me amanhã". Pede a permissão de push só quando a pessoa toca (e só depois do primeiro ritual,
 * que é onde ele aparece). Sem suporte ou sem permissão, liga o lembrete só na caixa de avisos e explica.
 */
export function PedirAvisos({ rotulo = "Lembrar-me amanhã" }: { rotulo?: string }) {
  const local = useDiaLocal();
  const [estado, setEstado] = useState<Estado>({ tipo: "parado" });

  async function ligar() {
    if (!local) return;
    setEstado({ tipo: "pedindo" });
    try {
      const { inscricao, motivo } = await inscreverNoPush().catch(() => ({ inscricao: null, motivo: undefined }));
      const r = await ligarLembrete(local.fuso, inscricao);
      if (!r.ok) return setEstado({ tipo: "erro", mensagem: r.erro ?? "Não consegui ligar o lembrete." });
      setEstado({ tipo: "pronto", canal: r.canal, nota: r.erro ?? motivo });
    } catch {
      setEstado({ tipo: "erro", mensagem: "Não consegui ligar o lembrete agora." });
    }
  }

  if (estado.tipo === "pronto") {
    return (
      <p role="status" className="font-leitura text-lg text-pergaminho/95">
        {estado.canal === "push" ? "Pronto: você será lembrado de manhã, às 09:00 (muda em Perfil)." : `Lembrete ligado às 09:00 (muda em Perfil). ${estado.nota ?? AVISO_CAIXA}`}
      </p>
    );
  }
  return (
    <div>
      <Botao type="button" variante="sutil" onClick={ligar} disabled={!local || estado.tipo === "pedindo"}>
        {rotulo}
      </Botao>
      {estado.tipo === "erro" && (
        <p role="alert" className="mt-2 text-sm text-brasa">
          {estado.mensagem}
        </p>
      )}
    </div>
  );
}

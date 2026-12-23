"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { aoReceber } from "@/lib/mensagens/aoVivo";
import { juntar, type Mensagem } from "@/lib/mensagens/tipos";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

const REPETIR_DIGITANDO_MS = 2500;
const PARAR_DIGITANDO_MS = 4000;

/**
 * A conversa viva: junta o que veio com a página ao que chega, avisa que foi vista e troca o sinal "digitando"
 * por um canal que só as duas pessoas ouvem (nada disso é guardado).
 */
export function useConversa(id: string | null, eu: string, iniciais: Mensagem[], vistaInicial: string | null) {
  const router = useRouter();
  const [novas, setNovas] = useState<Mensagem[]>([]);
  const [desfeitas, setDesfeitas] = useState<string[]>([]);
  const [digitando, setDigitando] = useState(false);
  const [vistaAoVivo, setVistaAoVivo] = useState<string | null>(null);
  const canal = useRef<ReturnType<ReturnType<typeof criarClienteNavegador>["channel"]> | null>(null);
  const parar = useRef<ReturnType<typeof setTimeout>>(undefined);
  const ultimoSinal = useRef(0);

  const sinalizar = useCallback((event: "digitando" | "vista" | "aceita") => {
    if (canal.current?.state === "joined") void canal.current.send({ type: "broadcast", event, payload: {} });
  }, []);

  const marcarVista = useCallback(async () => {
    if (!id || document.visibilityState !== "visible") return;
    const { error } = await criarClienteNavegador().rpc("conversa_vista", { p_conversa: id });
    if (error) return;
    sinalizar("vista");
    router.refresh();
  }, [id, router, sinalizar]);

  useEffect(() => aoReceber((n) => {
    if (n.tipo === "desfeita") return setDesfeitas((d) => [...d, n.id]);
    if (n.mensagem.conversa_id !== id) return;
    setNovas((l) => juntar(l, [n.mensagem]));
    if (n.mensagem.autor !== eu) {
      setDigitando(false);
      void marcarVista();
    }
  }), [id, eu, marcarVista]);

  useEffect(() => {
    if (!id) return;
    const sb = criarClienteNavegador();
    let vivo = true;
    void sb.auth.getSession().then(async ({ data }) => {
      if (!vivo || !data.session) return;
      await sb.realtime.setAuth(data.session.access_token);
      if (!vivo) return;
      canal.current = sb
        .channel(`conversa:${id}`, { config: { private: true } })
        .on("broadcast", { event: "digitando" }, () => {
          setDigitando(true);
          clearTimeout(parar.current);
          parar.current = setTimeout(() => setDigitando(false), PARAR_DIGITANDO_MS);
        })
        .on("broadcast", { event: "vista" }, () => setVistaAoVivo(new Date().toISOString()))
        .on("broadcast", { event: "aceita" }, () => router.refresh())
        .subscribe();
    });
    void marcarVista();
    const aoVoltar = () => void marcarVista();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      vivo = false;
      clearTimeout(parar.current);
      document.removeEventListener("visibilitychange", aoVoltar);
      if (canal.current) void sb.removeChannel(canal.current);
      canal.current = null;
    };
  }, [id, router, marcarVista]);

  const vista = [vistaInicial, vistaAoVivo].filter((v): v is string => v !== null).sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1) ?? null;
  return {
    mensagens: juntar(iniciais, novas).filter((m) => !desfeitas.includes(m.id)),
    vista,
    digitando,
    acrescentar: (l: Mensagem[]) => setNovas((n) => juntar(n, l)),
    tirar: (mid: string) => setDesfeitas((d) => [...d, mid]),
    aceitou: () => sinalizar("aceita"),
    avisarDigitando: () => {
      const agora = performance.now();
      if (agora - ultimoSinal.current < REPETIR_DIGITANDO_MS) return;
      ultimoSinal.current = agora;
      sinalizar("digitando");
    },
  };
}

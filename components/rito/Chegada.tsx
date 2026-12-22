"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { depoisDeEntrar } from "@/app/rito/acoes";
import { Abertura } from "@/components/rito/Abertura";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { acabouDeChegar, marcarChegada } from "@/lib/rito/chegada";

/**
 * Montada assim que a senha ou a digital conferem, em todo login: a Escola se abre enquanto o destino é buscado, e a
 * pessoa segue quando os dois terminam. Com menos movimento, só segue. `aoFalhar`: o servidor não reconheceu a sessão;
 * a tela escura precisa sair para a pessoa tentar de novo.
 */
export function Entrando({ aoFalhar }: { aoFalhar: () => void }) {
  const router = useRouter();
  const calmo = useMenosMovimento();
  const destino = useRef<Promise<string>>(null);
  const seguir = useRef(async () => {});
  const falhar = useRef(aoFalhar);
  useEffect(() => {
    falhar.current = aoFalhar;
  }, [aoFalhar]);
  useEffect(() => {
    // Se a resposta se perder, a página inicial sabe para onde mandar quem já está dentro.
    const d = (destino.current ??= depoisDeEntrar().catch(() => "/"));
    void d.then((url) => router.prefetch(url));
    seguir.current = async () => {
      const url = await d;
      if (url === "/rito/entrar") return falhar.current();
      if (!calmo) marcarChegada();
      router.replace(url);
      router.refresh();
    };
    if (calmo) void seguir.current();
  }, [router, calmo]);
  if (calmo) return null;
  return <Abertura entrada aoTerminar={() => void seguir.current()} />;
}

/** O escuro da entrada se desfaz sobre a primeira página de dentro. */
export function VeuDaChegada() {
  const [veu, setVeu] = useState(acabouDeChegar);
  // Pelo relógio, e não pelo fim da animação: aconteça o que acontecer com o estilo, a tela escura sai.
  useEffect(() => {
    if (!veu) return;
    const t = setTimeout(() => setVeu(false), 1600);
    return () => clearTimeout(t);
  }, [veu]);
  if (!veu) return null;
  return <div aria-hidden className="tela-acende pointer-events-none fixed inset-0 z-[90] bg-noite" />;
}

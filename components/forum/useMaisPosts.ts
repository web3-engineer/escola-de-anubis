"use client";

import { useEffect, useRef, useState } from "react";
import { maisPosts } from "@/lib/forum/acoes";
import { LEVA, type FiltroFeed, type PostVisto } from "@/lib/forum/tipos";
import { chamarServidor } from "@/lib/ritual/chamar";

/** O feed que continua: junta o que veio com a página ao que chega quando a pessoa se aproxima do fim. */
export function useMaisPosts(iniciais: PostVisto[], filtro: FiltroFeed) {
  const [extras, setExtras] = useState<PostVisto[]>([]);
  const [apagados, setApagados] = useState<string[]>([]);
  const [acabou, setAcabou] = useState(iniciais.length < LEVA);
  const [erro, setErro] = useState(false);
  const fim = useRef<HTMLDivElement>(null);
  const buscando = useRef(false);
  const naPagina = new Set(iniciais.map((p) => p.id));
  const posts = [...iniciais, ...extras.filter((p) => !naPagina.has(p.id))].filter((p) => !apagados.includes(p.id));
  const ultimo = (extras.at(-1) ?? iniciais.at(-1))?.criado_em;
  const { espaco, aba, autor, tema } = filtro;

  async function buscar() {
    if (buscando.current || !ultimo) return;
    buscando.current = true;
    setErro(false);
    const r = await chamarServidor(() => maisPosts({ espaco, aba, autor, tema }, ultimo));
    buscando.current = false;
    if (!r.ok) return setErro(true);
    setExtras((e) => [...e, ...r.valor.filter((p) => !e.some((x) => x.id === p.id))]);
    if (r.valor.length < LEVA) setAcabou(true);
  }
  const buscarAgora = useRef(buscar);
  useEffect(() => { buscarAgora.current = buscar; });
  useEffect(() => {
    const alvo = fim.current;
    if (!alvo || acabou || erro || typeof IntersectionObserver === "undefined") return;
    const vista = new IntersectionObserver(([e]) => { if (e?.isIntersecting) void buscarAgora.current(); }, { rootMargin: "900px 0px" });
    vista.observe(alvo);
    return () => vista.disconnect();
    // Depois de cada leva, observa de novo: numa tela alta o fim pode continuar à vista.
  }, [acabou, erro, extras.length]);

  return { posts, acabou, erro, fim, tentar: () => void buscar(), tirar: (id: string) => setApagados((a) => [...a, id]) };
}

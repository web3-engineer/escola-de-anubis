"use client";

import { useRef, useState } from "react";
import { reencodarSemExif } from "@/lib/forum/imagem";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

export const MAX_FOTOS = 4;
export type FotoNova = { path: string; previa: string; proporcao: number | null };

/** Prepara (sem GPS nem dados da câmera) e sobe as fotos de uma publicação. */
export function useFotos(userId: string) {
  const [fotos, setFotos] = useState<FotoNova[]>([]);
  const [subindo, setSubindo] = useState(false);
  const [erro, setErro] = useState<string>();
  const entrada = useRef<HTMLInputElement>(null);

  async function anexar(arquivos: Iterable<File> | null) {
    const lista = [...(arquivos ?? [])].filter((a) => a.type.startsWith("image/"));
    if (!lista.length || subindo) return;
    const vagas = MAX_FOTOS - fotos.length;
    setErro(lista.length > vagas ? `Cabem até ${MAX_FOTOS} fotos: ficaram só as primeiras.` : undefined);
    setSubindo(true);
    const sb = criarClienteNavegador();
    for (const arquivo of lista.slice(0, vagas)) {
      try {
        const blob = await reencodarSemExif(arquivo);
        const medida = await createImageBitmap(blob);
        const proporcao = Math.min(5, Math.max(0.2, Number((medida.width / medida.height).toFixed(4))));
        medida.close?.();
        const path = `${userId}/${crypto.randomUUID()}.jpg`;
        const { error } = await sb.storage.from("fotos").upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        setFotos((f) => [...f, { path, previa: URL.createObjectURL(blob), proporcao }]);
      } catch {
        setErro("Uma das fotos não subiu. Tente outra.");
      }
    }
    setSubindo(false);
    if (entrada.current) entrada.current.value = "";
  }

  async function remover(path: string) {
    const sai = fotos.find((f) => f.path === path);
    if (sai) URL.revokeObjectURL(sai.previa);
    setFotos((f) => f.filter((x) => x.path !== path));
    await criarClienteNavegador().storage.from("fotos").remove([path]);
  }

  return { fotos, subindo, erro, entrada, anexar, remover };
}

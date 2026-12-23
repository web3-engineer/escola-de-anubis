"use client";

import { useEffect, useRef, useState } from "react";
import { reencodarSemExif } from "@/lib/forum/imagem";
import { MAX_PECAS, type Anexo } from "@/lib/forum/tipos";
import { desistirDaMidia, duracaoLocal, enviarMidia, FalhaEnvio } from "@/lib/midia/enviar";
import { REGRAS, tipoDoArquivo, type MidiaPronta, type TipoMidia } from "@/lib/midia/regras";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

export type AnexoNovo = {
  chave: string;
  tipo: "foto" | TipoMidia;
  /** O próprio arquivo do aparelho, para a pessoa ver enquanto sobe. */
  previa: string;
  estado: "subindo" | "preparando" | "pronto" | "falhou";
  /** De 0 a 1. */
  parte: number;
  erro?: string;
  proporcao: number | null;
  caminho?: string;
  midiaId?: string;
  midia?: MidiaPronta;
};

/** As fotos, os vídeos e o áudio de uma publicação: prepara, sobe e acompanha cada um. */
export function useAnexos(userId: string) {
  const [itens, setItens] = useState<AnexoNovo[]>([]);
  const [erro, setErro] = useState<string>();
  const paradas = useRef(new Map<string, AbortController>());
  const mudar = (chave: string, m: Partial<AnexoNovo>) => setItens((l) => l.map((i) => (i.chave === chave ? { ...i, ...m } : i)));
  const ocupado = itens.some((i) => i.estado === "subindo" || i.estado === "preparando");
  const pecas = itens.filter((i) => i.tipo !== "audio");
  const audio = itens.find((i) => i.tipo === "audio");

  useEffect(() => { const p = paradas.current; return () => { for (const c of p.values()) c.abort(); }; }, []);
  useEffect(() => {
    if (!ocupado) return;
    const segurar = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", segurar);
    return () => removeEventListener("beforeunload", segurar);
  }, [ocupado]);

  async function subirFoto(chave: string, arquivo: File) {
    const blob = await reencodarSemExif(arquivo);
    const medida = await createImageBitmap(blob);
    const proporcao = Math.min(5, Math.max(0.2, Number((medida.width / medida.height).toFixed(4))));
    medida.close?.();
    mudar(chave, { proporcao, parte: 0.5 });
    const caminho = `${userId}/${crypto.randomUUID()}.jpg`;
    const { error } = await criarClienteNavegador().storage.from("fotos").upload(caminho, blob, { contentType: "image/jpeg" });
    if (error) throw error;
    mudar(chave, { caminho, estado: "pronto", parte: 1 });
  }
  async function subirMidia(chave: string, arquivo: Blob, tipo: TipoMidia, previa: string, sinal: AbortSignal) {
    const duracao = await duracaoLocal(previa, tipo);
    if (duracao && duracao > REGRAS[tipo].segundos + 1) throw new FalhaEnvio(`Passa de ${REGRAS[tipo].duracao}. Corte um pedaço e tente de novo.`);
    const midia = await enviarMidia(arquivo, tipo, sinal, {
      aoAbrir: (midiaId) => mudar(chave, { midiaId }),
      aoSubir: (parte) => mudar(chave, { parte }),
      aoPreparar: () => mudar(chave, { estado: "preparando", parte: 1 }),
    });
    mudar(chave, { midia, estado: "pronto", proporcao: midia.proporcao });
  }

  async function anexar(arquivos: Iterable<File> | null) {
    let vagas = MAX_PECAS - pecas.length, temAudio = !!audio;
    let aviso: string | undefined;
    const novos: { item: AnexoNovo; arquivo: File }[] = [];
    for (const arquivo of arquivos ?? []) {
      const tipo = tipoDoArquivo(arquivo);
      if (!tipo) { aviso = "Este tipo de arquivo não entra. Escolha foto, vídeo ou áudio."; continue; }
      if (tipo === "audio" ? temAudio : vagas <= 0) { aviso = tipo === "audio" ? "Cabe um áudio por publicação." : `Cabem até ${MAX_PECAS} fotos ou vídeos.`; continue; }
      if (tipo === "audio") temAudio = true;
      else vagas -= 1;
      novos.push({ arquivo, item: { chave: crypto.randomUUID(), tipo, previa: URL.createObjectURL(arquivo), estado: "subindo", parte: 0, proporcao: null } });
    }
    setErro(aviso);
    setItens((l) => [...l, ...novos.map((n) => n.item)]);
    // Um de cada vez: em rede de celular, vários juntos demoram mais e falham mais.
    for (const { item } of novos) paradas.current.set(item.chave, new AbortController());
    for (const { item, arquivo } of novos) {
      const sinal = paradas.current.get(item.chave)!.signal;
      if (sinal.aborted) continue;
      try {
        if (item.tipo === "foto") await subirFoto(item.chave, arquivo);
        else await subirMidia(item.chave, arquivo, item.tipo, item.previa, sinal);
      } catch (e) {
        if (!sinal.aborted) mudar(item.chave, { estado: "falhou", erro: e instanceof FalhaEnvio ? e.message : item.tipo === "foto" ? "Esta foto não subiu. Tente outra." : "Este arquivo não subiu. Tente de novo." });
      }
    }
  }

  function remover(chave: string) {
    const sai = itens.find((i) => i.chave === chave);
    if (!sai) return;
    paradas.current.get(chave)?.abort();
    paradas.current.delete(chave);
    setItens((l) => l.filter((i) => i.chave !== chave));
    URL.revokeObjectURL(sai.previa);
    if (sai.caminho) void criarClienteNavegador().storage.from("fotos").remove([sai.caminho]);
    if (sai.midiaId) desistirDaMidia(sai.midiaId);
  }

  const prontos = itens.filter((i) => i.estado === "pronto");
  // O áudio vai por último: as fotos e os vídeos ocupam as primeiras posições.
  const anexos: Anexo[] = [...prontos.filter((i) => i.tipo !== "audio"), ...prontos.filter((i) => i.tipo === "audio")].flatMap((i): Anexo[] => (i.midia ? [{ midia: i.midia.id }] : i.caminho ? [{ foto: i.caminho, proporcao: i.proporcao }] : []));
  return { pecas, audio, anexos, ocupado, comFalha: itens.some((i) => i.estado === "falhou"), vazio: itens.length === 0, erro, anexar, remover };
}

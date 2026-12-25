"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { conferirArquivo, extensaoDe } from "@/lib/loja/fotos";
import { MAX_FOTOS } from "@/lib/loja/produto";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

const pequeno = "flex h-9 flex-1 items-center justify-center rounded border border-bronze/40 text-xs text-pergaminho hover:border-ouro disabled:opacity-40";
const caminhoDe = (u: string) => decodeURIComponent(u.split("/storage/v1/object/public/loja/")[1] ?? "");

/** As fotos de um produto, enviadas direto para o bucket "loja". `salvas`: as que já estão no produto gravado. */
export function CampoFotos({ pasta, imagens, setImagens, salvas, enviando, setEnviando }: { pasta: string; imagens: string[]; setImagens: Dispatch<SetStateAction<string[]>>; salvas: string[]; enviando: boolean; setEnviando: (v: boolean) => void }) {
  const [erro, setErro] = useState<string>();
  const lotado = imagens.length >= MAX_FOTOS;

  async function enviar(arquivos: File[]) {
    setErro(undefined);
    const lista = arquivos.slice(0, MAX_FOTOS - imagens.length);
    const problema = lista.map(conferirArquivo).find(Boolean);
    if (problema) return setErro(problema);
    setEnviando(true);
    const loja = criarClienteNavegador().storage.from("loja");
    for (const f of lista) {
      const caminho = `${pasta}/${crypto.randomUUID()}.${extensaoDe(f.type)}`;
      const { error } = await loja.upload(caminho, f, { contentType: f.type });
      if (error) { setErro(`Não consegui enviar ${f.name}. Tente de novo.`); break; }
      const url = loja.getPublicUrl(caminho).data.publicUrl;
      setImagens((a) => [...a, url].slice(0, MAX_FOTOS));
    }
    setEnviando(false);
  }
  function tirar(u: string) {
    setImagens((a) => a.filter((x) => x !== u));
    // Enviada agora e ainda não gravada em nenhum produto: não fica sobrando no armazenamento.
    if (!salvas.includes(u) && caminhoDe(u)) void criarClienteNavegador().storage.from("loja").remove([caminhoDe(u)]);
  }
  const mover = (i: number, d: -1 | 1) => setImagens((a) => { const n = [...a]; [n[i], n[i + d]] = [n[i + d]!, n[i]!]; return n; });

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm text-ouro">Fotos ({imagens.length} de {MAX_FOTOS}). A primeira é a capa.</legend>
      {imagens.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {imagens.map((u, i) => (
            <li key={u} className="w-28 space-y-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt={`Foto ${i + 1}`} className="aspect-square w-28 rounded-lg border border-bronze/40 object-cover" />
              <div className="flex gap-1">
                <button type="button" className={pequeno} onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Mover foto ${i + 1} para antes`}>←</button>
                <button type="button" className={pequeno} onClick={() => mover(i, 1)} disabled={i === imagens.length - 1} aria-label={`Mover foto ${i + 1} para depois`}>→</button>
                <button type="button" className={pequeno} onClick={() => tirar(u)} aria-label={`Tirar foto ${i + 1}`}>✕</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <label className="block text-sm text-pergaminho">Enviar fotos (JPG, WebP ou PNG, até 5 MB)
        <input className="mt-1 block w-full text-sm text-cinza" type="file" accept="image/jpeg,image/webp,image/png" multiple disabled={lotado || enviando} onChange={(e) => { const l = Array.from(e.target.files ?? []); e.target.value = ""; if (l.length) void enviar(l); }} />
      </label>
      {enviando && <p role="status" className="text-sm text-cinza">Enviando fotos…</p>}
      {erro && <p role="alert" className="text-sm text-[#e9a297]">{erro}</p>}
    </fieldset>
  );
}

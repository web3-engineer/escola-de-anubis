"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { Palco } from "@/components/loja/Palco";
import { conferirArquivo } from "@/lib/loja/fotos";
import { MAX_FOTOS } from "@/lib/loja/produto";
import { ehRecorte, MAX_BYTES_RECORTE, nomeDaFoto, prepararRecorte } from "@/lib/loja/recorte";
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
    setEnviando(true);
    const loja = criarClienteNavegador().storage.from("loja");
    for (const f of lista) {
      // Recorte pesado encolhe aqui; o tamanho só se confere no que vai subir.
      const recorte = f.type !== "image/jpeg" && f.size <= MAX_BYTES_RECORTE ? await prepararRecorte(f).catch(() => null) : null;
      const vai = recorte ?? f;
      const problema = conferirArquivo({ type: vai.type, size: vai.size, name: f.name });
      if (problema) { setErro(problema); break; }
      const caminho = `${pasta}/${nomeDaFoto(crypto.randomUUID(), vai.type, recorte !== null)}`;
      const { error } = await loja.upload(caminho, vai, { contentType: vai.type });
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
              <img src={u} alt={`Foto ${i + 1}`} crossOrigin={ehRecorte(u) ? "anonymous" : undefined} className={`aspect-square w-28 rounded-lg border border-bronze/40 ${ehRecorte(u) ? "object-contain p-1.5" : "object-cover"}`} />
              <div className="flex gap-1">
                <button type="button" className={pequeno} onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Mover foto ${i + 1} para antes`}>←</button>
                <button type="button" className={pequeno} onClick={() => mover(i, 1)} disabled={i === imagens.length - 1} aria-label={`Mover foto ${i + 1} para depois`}>→</button>
                <button type="button" className={pequeno} onClick={() => tirar(u)} aria-label={`Tirar foto ${i + 1}`}>✕</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {ehRecorte(imagens[0]) ? (
        <figure>
          <Palco key={imagens[0]} src={imagens[0]} nome="O seu produto" className="h-96 max-w-md rounded-2xl" />
          <figcaption className="mt-2 text-sm text-cinza">É assim que a tribo vai ver.</figcaption>
        </figure>
      ) : (
        <p className="max-w-[60ch] font-leitura text-[1.1rem] leading-snug text-pergaminho/90">Para o produto aparecer de pé no altar, com volume e giro, a capa precisa ser um PNG sem fundo, em alta qualidade.{imagens.length > 0 && " A capa de agora tem fundo, e aparece como foto comum."}</p>
      )}
      <label className="block text-sm text-pergaminho">Enviar fotos (PNG sem fundo de até 30 MB, ou JPG, WebP e PNG comuns de até 5 MB)
        <input className="mt-1 block w-full text-sm text-cinza" type="file" accept="image/jpeg,image/webp,image/png" multiple disabled={lotado || enviando} onChange={(e) => { const l = Array.from(e.target.files ?? []); e.target.value = ""; if (l.length) void enviar(l); }} />
      </label>
      {enviando && <p role="status" className="text-sm text-cinza">Enviando fotos…</p>}
      {erro && <p role="alert" className="text-sm text-[#e9a297]">{erro}</p>}
    </fieldset>
  );
}

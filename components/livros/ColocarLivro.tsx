"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ESTANTES } from "@/lib/biblioteca/estantes";
import { FORMATOS } from "@/lib/livros/tipos";
import { Direito } from "./Direito";
import { EscolherEstante } from "./EscolherEstante";
import { guardarNaEstante, mensagemDaFalha } from "./enviar";

/** Escolher (ou soltar) um arquivo e tê-lo na estante. `escola`: o admin o põe na Biblioteca de todos. */
export function ColocarLivro({ escola = false }: { escola?: boolean }) {
  const router = useRouter();
  const campo = useRef<HTMLInputElement>(null);
  const [andamento, setAndamento] = useState<string | null>(null);
  const [erro, setErro] = useState<string>();
  const [sobre, setSobre] = useState(false);
  const [estante, setEstante] = useState<string>(ESTANTES[0].slug);
  const [direito, setDireito] = useState(!escola);
  const ocupado = andamento !== null;

  async function colocar(arquivo: File | undefined) {
    if (!arquivo || ocupado) return;
    if (!direito) return setErro("Antes, marque que a Escola pode publicar este livro.");
    setErro(undefined);
    try {
      const obra = await guardarNaEstante(arquivo, setAndamento, escola ? { estante } : {});
      router.push(`/biblioteca/textos/${obra}`);
    } catch (e) {
      setErro(mensagemDaFalha(e));
      setAndamento(null);
    } finally {
      if (campo.current) campo.current.value = "";
    }
  }

  return (
    <div
      data-sobre={sobre}
      onDragOver={(e) => { e.preventDefault(); setSobre(true); }}
      onDragLeave={() => setSobre(false)}
      onDrop={(e) => { e.preventDefault(); setSobre(false); void colocar(e.dataTransfer.files[0]); }}
      className="colocar-livro"
    >
      <input ref={campo} type="file" accept={FORMATOS} className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void colocar(e.target.files?.[0])} />
      {escola && (
        <div className="w-full max-w-md space-y-4">
          <EscolherEstante valor={estante} aoMudar={setEstante} />
          <Direito valor={direito} aoMudar={(v) => { setDireito(v); setErro(undefined); }} />
        </div>
      )}
      <button type="button" onClick={() => campo.current?.click()} disabled={ocupado || !direito} className="w-full border border-ouro/70 bg-sangue/35 px-7 py-3.5 font-titulo text-[1rem] tracking-[0.06em] text-ouro transition-colors hover:bg-sangue/60 disabled:opacity-60 sm:w-auto">
        {ocupado ? "Um momento" : "Escolher um arquivo"}
      </button>
      <p role="status" className="font-leitura text-[1.1rem] text-pergaminho/95">{andamento ?? "EPUB, PDF, Word ou texto. No computador, você também pode arrastar o arquivo até aqui."}</p>
      {erro && <p role="alert" className="font-leitura text-[1.1rem] text-[#e9a297]">{erro}</p>}
    </div>
  );
}

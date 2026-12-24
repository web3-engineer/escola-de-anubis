"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconeFoto } from "@/components/forum/Icones";
import { IconeFechar } from "@/components/live/Icones";
import { reencodarSemExif } from "@/lib/forum/imagem";
import { desistirDaMidia, duracaoLocal, enviarMidia, FalhaEnvio } from "@/lib/midia/enviar";
import { tipoDoArquivo } from "@/lib/midia/regras";
import { chamarServidor } from "@/lib/ritual/chamar";
import { publicarStory } from "@/lib/stories/acoes";
import { MAX_LEGENDA, SEGUNDOS_STORY } from "@/lib/stories/tipos";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

type Peca = { tipo: "foto" | "video"; previa: string; estado: "subindo" | "preparando" | "pronta" | "falhou"; parte: number; erro?: string };
const LONGO = "Passa de 1 minuto. Corte um pedaço e tente de novo.";

/** Escolher (ou tirar na hora), ver como fica, escrever por cima e publicar. O arquivo já vai subindo. */
export function NovoStory({ userId, voltar }: { userId: string; voltar: string }) {
  const router = useRouter();
  const [peca, setPeca] = useState<Peca | null>(null);
  const [legenda, setLegenda] = useState("");
  const [erro, setErro] = useState<string>();
  const [publicando, setPublicando] = useState(false);
  /** O que já está no servidor e ainda não foi publicado: sai se a pessoa desistir. */
  const solto = useRef<{ parar: AbortController; previa: string; foto?: string; midia?: string } | null>(null);

  function largar() {
    const s = solto.current;
    solto.current = null;
    if (!s) return;
    s.parar.abort();
    URL.revokeObjectURL(s.previa);
    if (s.foto) void criarClienteNavegador().storage.from("fotos").remove([s.foto]);
    if (s.midia) desistirDaMidia(s.midia);
  }
  useEffect(() => {
    // O React de desenvolvimento desmonta e monta uma vez: só larga se algo foi escolhido.
    const sair = () => largar();
    addEventListener("pagehide", sair);
    return () => { removeEventListener("pagehide", sair); sair(); };
  }, []);

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    largar();
    setErro(undefined);
    const tipo = tipoDoArquivo(arquivo);
    if (tipo !== "foto" && tipo !== "video") { setPeca(null); return setErro("Escolha uma foto ou um vídeo."); }
    const previa = URL.createObjectURL(arquivo);
    const este = { parar: new AbortController(), previa } as NonNullable<typeof solto.current>;
    solto.current = este;
    const vale = () => solto.current === este;
    const mudar = (m: Partial<Peca>) => { if (vale()) setPeca((p) => p && { ...p, ...m }); };
    setPeca({ tipo, previa, estado: "subindo", parte: 0 });
    try {
      if (tipo === "foto") {
        const blob = await reencodarSemExif(arquivo, 1920);
        if (!vale()) return;
        mudar({ parte: 0.5 });
        const caminho = `${userId}/story-${crypto.randomUUID()}.jpg`;
        const sb = criarClienteNavegador();
        const { error } = await sb.storage.from("fotos").upload(caminho, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        if (!vale()) return void sb.storage.from("fotos").remove([caminho]);
        este.foto = caminho;
      } else {
        const dura = await duracaoLocal(previa, "video");
        if (dura && dura > SEGUNDOS_STORY + 0.9) throw new FalhaEnvio(LONGO);
        const midia = await enviarMidia(arquivo, "video", este.parar.signal, { aoAbrir: (id) => { este.midia = id; }, aoSubir: (parte) => mudar({ parte }), aoPreparar: () => mudar({ estado: "preparando", parte: 1 }) });
        if (midia.duracao > SEGUNDOS_STORY + 1) throw new FalhaEnvio(LONGO);
      }
      mudar({ estado: "pronta", parte: 1 });
    } catch (e) {
      if (!este.parar.signal.aborted) mudar({ estado: "falhou", erro: e instanceof FalhaEnvio ? e.message : tipo === "foto" ? "Esta foto não subiu. Tente outra." : "Este vídeo não subiu. Tente de novo." });
    }
  }

  async function publicar() {
    const s = solto.current;
    if (!s || publicando || peca?.estado !== "pronta") return;
    setPublicando(true);
    setErro(undefined);
    const r = await chamarServidor(() => publicarStory(s.foto ? { foto: s.foto } : { midia: s.midia! }, legenda));
    if (!r.ok || r.valor.erro) { setPublicando(false); return setErro(r.ok ? r.valor.erro : r.erro); }
    solto.current = null;
    router.push(voltar);
  }

  const seletor = <input id="story-arquivo" type="file" accept="image/*,video/*" disabled={publicando} onChange={(e) => { void escolher(e.target.files?.[0]); e.target.value = ""; }} className="peer sr-only" />;
  return (
    <main className="story" aria-label="Novo story">
      <div className="story-palco">
        <div className="story-topo"><div className="flex items-center gap-3"><h1 className="flex-1 font-titulo text-lg text-white">Novo story</h1><button type="button" className="story-botao" aria-label="Fechar" onClick={() => router.push(voltar)}><IconeFechar /></button></div></div>
        {!peca ? (
          <div className="story-escolha">
            {seletor}
            <label htmlFor="story-arquivo" className="story-porta"><IconeFoto /><span className="font-titulo text-lg">Foto ou vídeo curto</span><span className="text-[0.95rem] text-white/80">Vídeo de até 1 minuto. Fica no ar por 24 horas.</span></label>
            {erro && <p role="alert" className="story-aviso mt-5">{erro}</p>}
          </div>
        ) : (
          <>
            <div className="story-quadro">
              {peca.tipo === "foto" && <span aria-hidden className="story-fundo" style={{ backgroundImage: `url("${peca.previa}")` }} />}
              {peca.tipo === "foto" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={peca.previa} alt="Como o seu story vai ficar" />
              ) : <video src={peca.previa} autoPlay loop muted playsInline aria-label="Como o seu story vai ficar" />}
            </div>
            <div className="story-pe">
              {peca.estado === "falhou" ? <p role="alert" className="story-aviso">{peca.erro}</p> : peca.estado !== "pronta" && (
                <div className="story-andamento" role="status"><span>{peca.estado === "preparando" ? "Preparando o vídeo…" : `Enviando ${Math.round(peca.parte * 100)}%`}</span><span className="anexo-trilho" data-esperando={peca.estado === "preparando"}><i style={{ width: `${peca.parte * 100}%` }} /></span></div>
              )}
              {erro && <p role="alert" className="story-aviso">{erro}</p>}
              <div className="live-campo flex-none!"><input value={legenda} onChange={(e) => setLegenda(e.target.value)} maxLength={MAX_LEGENDA} placeholder="Escreva algo (opcional)" aria-label="Legenda" /></div>
              <div className="flex gap-2.5">
                {seletor}
                <label htmlFor="story-arquivo" className="live-ficha flex-1 cursor-pointer peer-focus-visible:outline">Trocar</label>
                <button type="button" onClick={() => void publicar()} disabled={peca.estado !== "pronta" || publicando} className="live-ficha flex-[2]" data-forte="true">{publicando ? "Publicando…" : "Publicar story"}</button>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
